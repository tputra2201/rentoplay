const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const dgram = require('node:dgram');
const os = require('node:os');
const { requireIp, macPacket } = require('./lg-policy.cjs');
function createLgClient({ directory, safeStorage, factory }) {
  fs.mkdirSync(directory, { recursive: true });
  const fileFor = (scope, ip) => path.join(directory, crypto.createHash('sha256').update(`${scope}:${ip}`).digest('hex'));
  async function run(target, action, data = {}) {
    requireIp(target.ip);
    if (!target.scope) throw new Error('Pilih toko dahulu sebelum pairing TV.');
    if (!safeStorage.isEncryptionAvailable()) throw new Error('Windows belum menyediakan penyimpanan kunci pairing aman.');
    const base = fileFor(target.scope, target.ip);
    let key = '';
    if (fs.existsSync(base + '.key')) key = safeStorage.decryptString(fs.readFileSync(base + '.key'));
    if (!key && action !== 'pair') throw new Error('Pairing TV LG dahulu melalui Setup Station.');
    return new Promise((resolve, reject) => {
      let tv; let done = false;
      const timer = setTimeout(() => finish(new Error('LG tidak merespons. Pastikan TV menyala dan setujui pairing di layar TV.')), action === 'pair' ? 60000 : 12000);
      const finish = (error, result) => {
        if (done) return; done = true; clearTimeout(timer); tv?.disconnect();
        if (error) reject(error); else resolve(result ?? { ok: true });
      };
      try {
        const make = factory ?? (options => { const module = require('lgtv2'); const LG = module.default ?? module; return new LG(options); });
        tv = make({ host: target.ip, secure: true, port: 3001, verifyCert: 'tofu', certFile: base + '.cert', macFile: base + '.mac', learnMac: false,
          clientKey: key, reconnect: 0, keepalive: false, timeout: 10000, handshakeTimeout: 8000,
          saveKey: (value, cb) => {
            try { const encrypted = safeStorage.encryptString(value); fs.writeFileSync(base + '.tmp', encrypted, { mode: 0o600 }); fs.renameSync(base + '.tmp', base + '.key'); cb(null); }
            catch { cb(new Error('Tidak dapat menyimpan kunci pairing LG.')); }
          },
        });
        tv.on('error', error => finish(new Error(error?.code === 'ECERT' ? 'Identitas TV berubah. Hentikan koneksi dan periksa IP TV di cabang.' : 'Koneksi LG gagal. Periksa IP, izin koneksi LG, dan pairing.')));
        tv.on('connect', async () => {
          const request = (uri, payload = {}) => new Promise((ok, fail) => {
            if (done || (data.isCurrent && !data.isCurrent())) { ok({ returnValue: true, cancelled: true }); return; }
            tv.request(`ssap://${uri}`, payload, (err, result) => err ? fail(new Error('LG menolak perintah. Periksa dukungan/izin TV di cabang.')) : result?.returnValue === false ? fail(new Error('LG tidak menerima perintah.')) : ok(result));
          });
          try {
            if (done) return;
            if (action === 'pair') return finish(null, { ok: true });
            if (action === 'status') {
              const volume = await request('audio/getVolume');
              const inputs = await request('tv/getExternalInputList');
              return finish(null, { ok: true, ...(Number.isFinite(volume?.volume) && volume.volume >= 0 ? { volume: volume.volume } : {}), inputs: (inputs?.devices ?? []).filter(d => typeof d.id === 'string').map(d => ({ id: d.id, label: d.label || d.id })) });
            }
            if (action === 'standby') await request('system/turnOff');
            else if (action === 'volume') {
              if (!Number.isFinite(data.value) || data.value < 0 || data.value > 100) throw new Error('Volume tidak valid.');
              await request('audio/setVolume', { volume: Math.round(data.value) });
            } else if (action === 'input' || action === 'releaseSplash') {
              const id = action === 'input' ? data.inputId : target.returnInput;
              const inputs = await request('tv/getExternalInputList');
              if (!(inputs?.devices ?? []).some(d => d.id === id)) throw new Error('Pilih HDMI saat Release dari input TV yang ditemukan.');
              await request('tv/switchInput', { inputId: id });
            } else if (action === 'toast') await request('system.notifications/createToast', { message: `${String(data.title ?? '').slice(0, 120)}\n${String(data.message ?? '').slice(0, 600)}` });
            else if (action === 'browser') await request('system.launcher/open', { target: data.url });
            else throw new Error('Perintah ini belum didukung untuk LG.');
            finish(null, { ok: true });
          } catch (error) { finish(error); }
        });
      } catch (error) { finish(error); }
    });
  }
  return { run };
}
async function wakeTv(mac, ip) {
  requireIp(ip); const packet = macPacket(mac);
  const interfaces = Object.values(os.networkInterfaces()).flat().filter(Boolean);
  const toNumber = address => address.split('.').reduce((n, part) => ((n << 8) | Number(part)) >>> 0, 0);
  const nic = interfaces.find(n => n.family === 'IPv4' && !n.internal && ((toNumber(n.address) & toNumber(n.netmask)) >>> 0) === ((toNumber(ip) & toNumber(n.netmask)) >>> 0));
  if (!nic) throw new Error('PC dan TV harus berada pada jaringan lokal yang sama.');
  const broadcast = ((toNumber(nic.address) & toNumber(nic.netmask)) | ~toNumber(nic.netmask)) >>> 0;
  const address = [24, 16, 8, 0].map(shift => (broadcast >>> shift) & 255).join('.');
  const socket = dgram.createSocket('udp4');
  try {
    await new Promise((resolve, reject) => { socket.once('error', reject); socket.bind(0, nic.address, resolve); });
    socket.setBroadcast(true);
    for (let i = 0; i < 3; i++) await new Promise((resolve, reject) => socket.send(packet, 9, address, error => error ? reject(error) : resolve()));
    return { ok: true };
  } finally { socket.close(); }
}
module.exports = { createLgClient, wakeTv };
