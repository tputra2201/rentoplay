import { test, expect } from 'bun:test';
import { EventEmitter } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createLgClient } from '../electron/lg-client.cjs';
import { privateIp, macPacket, alarmStages } from '../electron/lg-policy.cjs';
import { createAlarms } from '../electron/tv-alarms.cjs';
import { screenHtml, createScreenServer } from '../electron/tv-screen.cjs';

test('kontrol hanya menerima IP LAN dan paket nyala berisi MAC 16 kali', () => {
  expect(privateIp('192.168.1.15')).toBe(true);
  for (const ip of ['127.0.0.1', '169.254.169.254', '8.8.8.8', 'localhost', '192.168.1.255', '192.168.1.4:3000']) expect(privateIp(ip)).toBe(false);
  const packet = macPacket('aa:bb:cc:dd:ee:ff');
  expect(packet.length).toBe(102); expect(packet.subarray(0, 6).toString('hex')).toBe('ffffffffffff');
  for (let i = 0; i < 16; i++) expect(packet.subarray(6 + i * 6, 12 + i * 6).toString('hex')).toBe('aabbccddeeff');
  expect(() => macPacket('salah')).toThrow();
});
test('pengingat 10/5/2 menit dan habis tepat terhadap akhir sesi', () => {
  const stages = alarmStages({ endMs: 3600000, stages: [600, 300, 120, 0].map(sec => ({ sec })) }, 0);
  expect(stages.map(s => s.at)).toEqual([3000000, 3300000, 3480000, 3600000]);
  expect(alarmStages({ endMs: 3600000, stages: [{ sec: 600 }, { sec: 0 }] }, 3100000).map(s => s.sec)).toEqual([0]);
});
test('tambah waktu mengganti alarm lama; pergantian toko membatalkan alarm', async () => {
  const tasks = []; const sends = []; const errors = []; let clock = 0;
  const alarms = createAlarms({ send: async (target, data) => sends.push([target.id, data.sec, data.block]), error: e => errors.push(e), now: () => clock,
    later: (fn, delay) => { const t = { fn, delay }; tasks.push(t); return t; }, stop: t => { t.stopped = true; } });
  const target = { id: 'tv1', scope: 'DT', ip: '192.168.1.15', protocol: 'lg' };
  alarms.schedule('DT:tv1:0', target, { endMs: 180000, stages: [{ sec: 120 }, { sec: 0 }], block: true });
  const old = [...tasks];
  alarms.schedule('DT:tv1:0', target, { endMs: 3780000, stages: [{ sec: 120 }, { sec: 0 }], block: true });
  expect(old.every(t => t.stopped)).toBe(true);
  for (const t of old) t.fn(); await Promise.resolve(); expect(sends).toEqual([]);
  clock = 3780000; tasks.at(-1).fn(); await Promise.resolve();
  expect(sends).toEqual([['tv1', 0, true]]);
  alarms.reconcile([{ ...target, scope: 'TS' }]);
  expect(tasks.slice(2).every(t => t.stopped)).toBe(true); expect(errors).toEqual([]);
});
test('akhir sesi membatalkan seluruh alarm tertunda', async () => {
  const tasks = []; const sends = [];
  const alarms = createAlarms({ send: async (...a) => sends.push(a), error() {}, now: () => 0, later: fn => { tasks.push(fn); return fn; }, stop() {} });
  alarms.schedule('DT:tv1', { id: 'tv1' }, { endMs: 1000, stages: [{ sec: 0 }], block: true });
  alarms.cancel('DT:tv1'); tasks[0](); await Promise.resolve(); expect(sends).toEqual([]);
});
test('layar habis meng-escape pesan dan tidak berisi kode kasir', () => {
  const html = screenHtml({ title: 'WAKTU HABIS', message: '<script>alert("x")</script>' });
  expect(html).toContain('WAKTU HABIS'); expect(html).not.toContain('<script>'); expect(html).toContain('&lt;script&gt;');
});
test('halaman LAN hanya melayani token dan IP TV yang tepat; release menutup akses', async () => {
  const server = createScreenServer({ port: 0, host: '127.0.0.1', interfaces: () => [{ family: 'IPv4', address: '127.0.0.1', netmask: '255.0.0.0', internal: false }] });
  try {
    const url = await server.urlFor({ ip: '127.0.0.1' }, { title: 'WAKTU HABIS', message: 'Hubungi kasir' });
    const response = await fetch(url); expect(response.status).toBe(200); expect(await response.text()).toContain('Hubungi kasir');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect((await fetch(url, { method: 'POST' })).status).toBe(404);
    expect((await fetch(new URL('/screen/tebakan', url))).status).toBe(404);
    const other = await server.urlFor({ ip: '127.0.0.2' }, { title: 'TV lainnya' });
    expect((await fetch(other)).status).toBe(404);
    server.clear('127.0.0.1'); expect((await fetch(url)).status).toBe(404);
  } finally { server.close(); }
});
test('alarm yang dibatalkan setelah callback mulai tidak mengirim perintah lama', async () => {
  const tasks = []; const sends = [];
  const alarms = createAlarms({ send: async (...a) => sends.push(a), error() {}, now: () => 0, later: fn => { tasks.push(fn); return fn; }, stop() {} });
  alarms.schedule('DT:tv1', { id: 'tv1' }, { endMs: 1000, stages: [{ sec: 0 }], block: true });
  tasks[0](); alarms.cancel('DT:tv1'); await Promise.resolve(); expect(sends).toEqual([]);
});
test('pairing per-store dan perintah LG menggunakan protokol nyata', async () => {
  const directory = mkdtempSync(path.join(tmpdir(), 'rentoplay-lg-test-')); const calls = [];
  const safeStorage = { isEncryptionAvailable: () => true, encryptString: value => Buffer.from(`encrypted:${value}`), decryptString: value => value.toString().replace('encrypted:', '') };
  const factory = options => {
    expect(options.secure).toBe(true); expect(options.verifyCert).toBe('tofu');
    const tv = new EventEmitter(); tv.disconnect = () => {};
    tv.request = (uri, data, cb) => { calls.push([uri, data]); cb(null, uri.endsWith('getExternalInputList') ? { devices: [{ id: 'HDMI_2', label: 'PS5' }] } : uri.endsWith('getVolume') ? { volume: 25 } : { returnValue: true }); };
    queueMicrotask(() => { if (!options.clientKey) options.saveKey('test-pairing-key', () => {}); tv.emit('connect'); });
    return tv;
  };
  try {
    const lg = createLgClient({ directory, safeStorage, factory }); const target = { scope: 'DT', ip: '192.168.1.15', returnInput: 'HDMI_2' };
    await expect(lg.run(target, 'status')).rejects.toThrow('Pairing');
    expect(await lg.run(target, 'pair')).toEqual({ ok: true });
    expect(await lg.run(target, 'status')).toMatchObject({ volume: 25, inputs: [{ id: 'HDMI_2', label: 'PS5' }] });
    await lg.run(target, 'standby'); await lg.run(target, 'toast', { message: 'Sisa 10 menit' });
    await lg.run(target, 'browser', { url: 'http://192.168.1.2:18765/screen/test' }); await lg.run(target, 'releaseSplash');
    expect(calls.map(c => c[0])).toContain('ssap://system/turnOff');
    expect(calls).toContainEqual(['ssap://tv/switchInput', { inputId: 'HDMI_2' }]);
    expect(calls).toContainEqual(['ssap://system.launcher/open', { target: 'http://192.168.1.2:18765/screen/test' }]);
    await expect(lg.run({ ...target, scope: 'TS' }, 'status')).rejects.toThrow('Pairing');
    await expect(lg.run(target, 'input', { inputId: 'HDMI_GUESS' })).rejects.toThrow('Pilih HDMI');
    const before = calls.length;
    await lg.run(target, 'browser', { url: 'http://192.168.1.2:18765/screen/old', isCurrent: () => false });
    expect(calls.length).toBe(before);
  } finally { rmSync(directory, { recursive: true, force: true }); }
});
