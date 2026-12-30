const { contextBridge, ipcRenderer } = require("electron");
ipcRenderer.on("rentoplay:tv-error", (_event, error) => window.dispatchEvent(new CustomEvent("rentoplay:tv-error", { detail: { error } })));
const notify = (method, args) => ipcRenderer.invoke("rentoplay:tv", method, args).catch(error => {
  window.dispatchEvent(new CustomEvent("rentoplay:tv-error", { detail: { error: error.message.replace(/^Error invoking remote method '[^']+': /, "") } }));
});
contextBridge.exposeInMainWorld("RenToPlayDesktop", { version: "1.1.0" });
contextBridge.exposeInMainWorld("RenToPlayControl", {
  request: (id, ip, json) => ipcRenderer.invoke("rentoplay:tv", "request", [ip, json]).then(
    result => window.dispatchEvent(new CustomEvent("rentoplay:tv-control-result", { detail: { id, result } })),
    () => window.dispatchEvent(new CustomEvent("rentoplay:tv-control-result", { detail: { id, result: { ok: false, error: "Kontrol TV gagal. Periksa IP, pairing, dan jaringan." } } })),
  ),
  wake: (id, mac, ip) => ipcRenderer.invoke("rentoplay:tv", "wake", [mac, ip]).then(
    result => window.dispatchEvent(new CustomEvent("rentoplay:tv-control-result", { detail: { id, result } })),
    () => window.dispatchEvent(new CustomEvent("rentoplay:tv-control-result", { detail: { id, result: { ok: false, error: "Sinyal nyala gagal. Periksa MAC dan jaringan." } } })),
  ),
});
contextBridge.exposeInMainWorld("RenToPlayTV", {
  setTargets: json => notify("targets", [json]),
  scheduleJson: (key, ip, json) => notify("schedule", [key, ip, json]),
  schedule: (key, ip, name, endMs) => notify("schedule", [key, ip, JSON.stringify({ endMs, stages: [10, 5, 2, 0].map(m => ({ sec: m * 60, title: name, message: m ? `Sisa waktu bermain ${m} menit.` : "Waktu bermain habis." })), block: true })]),
  cancel: key => notify("cancel", [key]),
  dismiss: ip => notify("dismiss", [ip]),
  sendNow: (ip, title, message, level) => notify("notify", [ip, JSON.stringify({ title, message, level })]),
  sendJson: (ip, json) => notify("notify", [ip, json]),
});