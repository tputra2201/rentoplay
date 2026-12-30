const path = require('node:path');
const { requireIp } = require('./lg-policy.cjs');
const { createLgClient, wakeTv } = require('./lg-client.cjs');
const { createScreenServer } = require('./tv-screen.cjs');
const { createAlarms } = require('./tv-alarms.cjs');
function createTvService({ directory, safeStorage, error }) {
  const lg = createLgClient({ directory: path.join(directory, 'lg'), safeStorage });
  const screen = createScreenServer(); let targets = [];
  const displayRevision = new Map();
  const byIp = ip => { requireIp(ip); const target = targets.find(t => t.ip === ip); if (!target) throw new Error('Simpan koneksi TV pada Station toko aktif dahulu.'); return target; };
  async function android(ip, data, endpoint) {
    const response = await fetch(`http://${requireIp(ip)}:8765/${endpoint || (data.action ? 'control' : 'notify')}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: AbortSignal.timeout(10000), redirect: 'error' });
    if (!response.ok) throw new Error('TV Companion menolak perintah.');
    return response.json();
  }
  async function send(target, data, current = () => true) {
    if (!current()) return { ok: true };
    const revision = displayRevision.get(target.ip) ?? 0;
    const isCurrent = () => current() && (displayRevision.get(target.ip) ?? 0) === revision;
    if (target.protocol !== 'lg') return android(target.ip, data);
    if (data.block) { const url = await screen.urlFor(target, data); if (!isCurrent()) return { ok: true }; return lg.run(target, 'browser', { url, isCurrent }); }
    return lg.run(target, 'toast', { ...data, isCurrent });
  }
  async function dismiss(target) {
    displayRevision.set(target.ip, (displayRevision.get(target.ip) ?? 0) + 1);
    const result = target.protocol === 'lg' ? await lg.run(target, 'releaseSplash') : await android(target.ip, {}, 'dismiss');
    screen.clear(target.ip); return result;
  }
  const alarms = createAlarms({ send, error });
  function parse(json) { if (typeof json !== 'string' || json.length > 2500000) throw new Error('Data perintah TV tidak valid.'); return JSON.parse(json); }
  async function invoke(method, args) {
    if (!Array.isArray(args) || args.length > 4) throw new Error('Perintah TV tidak valid.');
    if (method === 'targets') {
      const data = parse(args[0]);
      if (!Array.isArray(data.targets) || data.targets.length > 100 || typeof data.scope !== 'string' || data.scope.length > 100) throw new Error('Daftar TV tidak valid.');
      const next = data.targets.map(t => {
        if (typeof t.id !== 'string' || t.id.length > 200 || !['android', 'lg'].includes(t.protocol)) throw new Error('Station TV tidak valid.');
        return { id: t.id, scope: data.scope, ip: requireIp(t.ip), protocol: t.protocol, mac: String(t.mac || ''), returnInput: String(t.returnInput || 'HDMI_1'), token: String(t.token || '') };
      });
      if (new Set(next.map(t => t.ip)).size !== next.length) throw new Error('IP TV harus berbeda untuk setiap Station.');
      alarms.reconcile(next);
      for (const old of targets) if (!next.some(t => t.scope === old.scope && t.ip === old.ip)) { screen.clear(old.ip); displayRevision.set(old.ip, (displayRevision.get(old.ip) ?? 0) + 1); }
      targets = next; return { ok: true };
    }
    if (method === 'request') {
      const ip = requireIp(args[0]); const data = parse(args[1]);
      if (data.protocol !== 'lg') return android(ip, data);
      if (!data.scope || typeof data.scope !== 'string' || data.scope.length > 100 || typeof data.stationId !== 'string') throw new Error('Pilih toko dan Station dahulu.');
      const target = { ip, scope: data.scope, id: data.stationId, protocol: 'lg', mac: data.mac, returnInput: data.returnInput };
      if (data.action === 'wake') return wakeTv(target.mac, ip);
      if (data.action === 'notify') return send(target, data);
      if (data.action === 'releaseSplash') return dismiss(target);
      return lg.run(target, data.action, data);
    }
    if (method === 'wake') return wakeTv(args[0], args[1]);
    if (method === 'schedule') {
      const target = byIp(args[1]); const data = parse(args[2]);
      if (typeof args[0] !== 'string' || !args[0].startsWith(`${target.scope}:`)) throw new Error('Jadwal bukan milik toko aktif.');
      alarms.schedule(args[0], target, data); return { ok: true };
    }
    if (method === 'cancel') { alarms.cancel(args[0]); return { ok: true }; }
    if (method === 'dismiss') return dismiss(byIp(args[0]));
    if (method === 'notify') return send(byIp(args[0]), parse(args[1]));
    throw new Error('Perintah TV tidak dikenali.');
  }
  return { invoke, close: () => { alarms.clear(); screen.close(); } };
}
module.exports = { createTvService };
