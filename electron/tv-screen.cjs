const http = require('node:http');
const crypto = require('node:crypto');
const os = require('node:os');
const { escapeHtml } = require('./lg-policy.cjs');
function screenHtml(data) {
  return `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RenToPlay — Waktu Habis</title><style>html,body{margin:0;min-height:100%;background:#000;color:#fff;font-family:Arial,sans-serif}main{height:100vh;display:flex;align-items:center;justify-content:center;flex-direction:column;text-align:center;box-sizing:border-box;padding:5vw}small{color:#f59e0b;font-size:3vw}h1{font-size:8vw;margin:3vw 0}p{font-size:3vw;line-height:1.5;white-space:pre-wrap;max-width:85vw}</style><main><small>RenToPlay</small><h1>${escapeHtml(data.title || 'WAKTU HABIS')}</h1><p>${escapeHtml(data.message || 'Silakan hubungi kasir untuk melanjutkan permainan.')}</p></main></html>`;
}
function createScreenServer({ port = 18765, host = '0.0.0.0', interfaces = () => Object.values(os.networkInterfaces()).flat().filter(Boolean) } = {}) {
  const screens = new Map(); let start;
  const server = http.createServer((req, res) => {
    const entry = screens.get(req.url);
    const remote = req.socket.remoteAddress?.replace(/^::ffff:/, '');
    if (req.method !== 'GET' || !entry || entry.ip !== remote) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'", 'X-Content-Type-Options': 'nosniff' });
    res.end(screenHtml(entry));
  });
  async function urlFor(target, data) {
    start ??= new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, host, resolve); });
    await start;
    const toNumber = address => address.split('.').reduce((n, part) => ((n << 8) | Number(part)) >>> 0, 0);
    const nic = interfaces().find(n => n.family === 'IPv4' && !n.internal && ((toNumber(n.address) & toNumber(n.netmask)) >>> 0) === ((toNumber(target.ip) & toNumber(n.netmask)) >>> 0));
    if (!nic) throw new Error('Tidak ditemukan jaringan PC yang satu jaringan dengan TV.');
    for (const [key, entry] of screens) if (entry.ip === target.ip) screens.delete(key);
    const key = `/screen/${crypto.randomBytes(24).toString('hex')}`;
    if (screens.size >= 100) screens.delete(screens.keys().next().value);
    screens.set(key, { ip: target.ip, title: data.title, message: data.message });
    return `http://${nic.address}:${server.address().port}${key}`;
  }
  return { urlFor, clear: ip => { for (const [key, value] of screens) if (!ip || value.ip === ip) screens.delete(key); }, close: () => server.close() };
}
module.exports = { createScreenServer, screenHtml };
