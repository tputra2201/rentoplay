const { isIP } = require('node:net');
function privateIp(ip) {
  if (typeof ip !== 'string' || isIP(ip) !== 4) return false;
  const [a, b, , d] = ip.split('.').map(Number);
  return d !== 0 && d !== 255 && (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168));
}
function requireIp(ip) { if (!privateIp(ip)) throw new Error('Gunakan IP lokal TV (10.x, 172.16–31.x, atau 192.168.x).'); return ip; }
function macPacket(mac) {
  if (typeof mac !== 'string' || !/^([0-9a-f]{2}[:-]){5}[0-9a-f]{2}$/i.test(mac)) throw new Error('Isi MAC TV yang valid untuk menyalakan TV.');
  const bytes = Buffer.from(mac.replace(/[:-]/g, ''), 'hex');
  return Buffer.concat([Buffer.alloc(6, 255), ...Array.from({ length: 16 }, () => bytes)]);
}
function escapeHtml(text) { return String(text ?? '').slice(0, 2000).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function alarmStages(plan, now) {
  if (!plan || !Number.isFinite(plan.endMs) || plan.endMs > now + 7 * 86400000 || plan.endMs < now - 600000 || !Array.isArray(plan.stages) || plan.stages.length > 8) throw new Error('Jadwal TV tidak valid atau sudah terlalu lama.');
  return plan.stages.map(stage => {
    if (!Number.isFinite(stage.sec) || stage.sec < 0 || stage.sec > 86400) throw new Error('Menit pengingat tidak valid.');
    return { ...stage, at: plan.endMs - stage.sec * 1000 };
  }).filter(stage => stage.sec === 0 || stage.at >= now).sort((a, b) => a.at - b.at);
}
module.exports = { privateIp, requireIp, macPacket, escapeHtml, alarmStages };
