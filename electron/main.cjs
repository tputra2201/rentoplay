const { app, BrowserWindow, Menu, dialog, shell, session } = require("electron");
const { APP_URL, isAppURL, isExternalURL } = require("./security.cjs");

// Keep this name/partition stable: it owns the cashier's session and offline queues.
app.setName("RenToPlay");
let mainWindow;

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
        detail: "Kasir menggunakan rentoplay.id. Kontrol TV LG belum tersedia pada versi ini. Internet diperlukan untuk membuka aplikasi dan sinkronisasi. Gunakan Backup di aplikasi untuk mengekspor data toko.",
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
    const cashierSession = session.fromPartition("persist:rentoplay-cashier");
    cashierSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
    cashierSession.setPermissionCheckHandler(() => false);
    createWindow();
  });
}