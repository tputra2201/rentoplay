const { app, BrowserWindow, Menu, dialog, shell, session, ipcMain, safeStorage, powerSaveBlocker } = require("electron");
const path = require("node:path");
const { createTvService } = require("./tv-service.cjs");
const { APP_URL, isAppURL, isExternalURL } = require("./security.cjs");

// Keep this name/partition stable: it owns the cashier's session and offline queues.
app.setName("RenToPlay");
let mainWindow;
let tvService;
let powerBlocker;

function openExternal(url) {
  if (isExternalURL(url)) shell.openExternal(url).catch(() => {});
}

function createWindow() {
  mainWindow = new BrowserWindow({
    title: "RenToPlay — Kasir",
    width: 1280,
    height: 900,
    minWidth: 900,
    minHeight: 650,
    backgroundColor: "#ffffff",
    webPreferences: {
      partition: "persist:rentoplay-cashier",
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      backgroundThrottling: false,
      preload: path.join(__dirname, "preload.cjs"),
    },
  });

  mainWindow.webContents.on("did-fail-load", (_event, code, _description, _url, isMainFrame) => {
    if (!isMainFrame || code === -3) return;
    dialog.showMessageBox(mainWindow, {
      type: "warning",
      title: "RenToPlay belum dapat dibuka",
      message: "Periksa sambungan internet lalu pilih Aplikasi → Muat ulang.",
      detail: "Data lokal tidak dihapus. Jangan gunakan browser lain untuk melanjutkan transaksi yang belum tersinkron dari aplikasi ini.",
      buttons: ["Tutup pesan"],
    }).catch(() => {});
  });

  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (!isAppURL(url)) {
      event.preventDefault();
      openExternal(url);
    }
  });
  mainWindow.webContents.on("will-redirect", (event, url) => {
    if (!isAppURL(url)) {
      event.preventDefault();
      openExternal(url);
    }
  });
  mainWindow.webContents.on("will-attach-webview", (event) => event.preventDefault());
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    // Permit trusted app previews/printing and blobs only from this origin.
    if (isAppURL(url) || url.startsWith(`blob:${new URL(APP_URL).origin}/`) || url === "about:blank") {
      return { action: "allow", overrideBrowserWindowOptions: {
        webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, partition: "persist:rentoplay-cashier" },
      } };
    }
    openExternal(url);
    return { action: "deny" };
  });

  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: "Aplikasi", submenu: [
      { label: "Muat ulang", accelerator: "CmdOrCtrl+R", click: () => mainWindow?.loadURL(APP_URL).catch(() => {}) },
      { type: "separator" },
      { label: "Keluar", role: "quit" },
    ] },
    { label: "Edit", submenu: [
      { label: "Urungkan", role: "undo" }, { label: "Ulangi", role: "redo" },
      { type: "separator" }, { label: "Potong", role: "cut" },
      { label: "Salin", role: "copy" }, { label: "Tempel", role: "paste" },
      { label: "Pilih semua", role: "selectAll" },
    ] },
    { label: "Tampilan", submenu: [
      { label: "Perbesar", role: "zoomIn" }, { label: "Perkecil", role: "zoomOut" },
      { label: "Ukuran asli", role: "resetZoom" }, { type: "separator" },
      { label: "Layar penuh", role: "togglefullscreen" },
    ] },
    { label: "Bantuan", submenu: [
      { label: "Tentang RenToPlay Windows", click: () => dialog.showMessageBox(mainWindow, {
        type: "info", title: "RenToPlay Windows", message: `RenToPlay Windows ${app.getVersion()}`,
        detail: "Kontrol LG: pilih LG webOS pada detail Station, lakukan pairing, lalu uji nyala/standby, pengingat dan layar habis. PC dan TV harus satu jaringan; PC dan aplikasi harus tetap hidup. Dukungan LG perlu diuji di cabang. Internet diperlukan untuk membuka kasir dan sinkronisasi.",
      }) },
    ] },
  ]));
  mainWindow.on("closed", () => { mainWindow = undefined; });
  mainWindow.loadURL(APP_URL).catch(() => {});
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow?.isMinimized()) mainWindow.restore();
    mainWindow?.show();
    mainWindow?.focus();
  });
  app.on("window-all-closed", () => app.quit());
  app.whenReady().then(() => {
    tvService = createTvService({ directory: path.join(app.getPath("userData"), "tv-control"), safeStorage, error: message => mainWindow && !mainWindow.isDestroyed() && mainWindow.webContents.send("rentoplay:tv-error", message) });
    ipcMain.handle("rentoplay:tv", async (event, method, args) => {
      if (!mainWindow || event.sender !== mainWindow.webContents || event.senderFrame !== mainWindow.webContents.mainFrame || !isAppURL(event.senderFrame.url)) throw new Error("Kontrol TV hanya dari jendela kasir utama.");
      try { return await tvService.invoke(method, args); }
      catch (error) { if (method === "request" || method === "wake") return { ok: false, error: error.message }; throw new Error(error.message); }
    });
    powerBlocker = powerSaveBlocker.start("prevent-app-suspension");
    const cashierSession = session.fromPartition("persist:rentoplay-cashier");
    cashierSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
    cashierSession.setPermissionCheckHandler(() => false);
    createWindow();
  });
  app.on("before-quit", () => { tvService?.close(); if (powerBlocker !== undefined) powerSaveBlocker.stop(powerBlocker); });
}