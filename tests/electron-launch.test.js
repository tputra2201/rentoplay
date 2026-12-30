import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import security from "../electron/security.cjs";
import path from "node:path";

async function launch(singleInstance = true) {
  const events = new Map();
  const windows = [];
  const external = [];
  const permissions = {};
  let quit = false;
  class Window {
    constructor(options) {
      this.options = options;
      this.events = new Map();
      this.webContents = {
        on: (name, handler) => this.events.set(name, handler),
        setWindowOpenHandler: (handler) => { this.openWindow = handler; },
      };
      windows.push(this);
    }
    loadURL(url) { this.url = url; return Promise.resolve(); }
    on(name, handler) { this.events.set(name, handler); }
    isMinimized() { return true; }
    restore() { this.restored = true; }
    show() { this.shown = true; }
    focus() { this.focused = true; }
  }
  const electron = {
    app: {
      setName() {}, requestSingleInstanceLock: () => singleInstance,
      on: (name, handler) => events.set(name, handler),
      whenReady: () => Promise.resolve(), quit: () => { quit = true; }, getVersion: () => "1.0.0",
      getPath: () => "/tmp/rentoplay-launch-test",
    },
    BrowserWindow: Window,
    ipcMain: { handle: (name, handler) => events.set(name, handler) }, safeStorage: {}, powerSaveBlocker: { start: () => 1, stop() {} },
    Menu: { buildFromTemplate: (menu) => menu, setApplicationMenu() {} },
    dialog: { showMessageBox: () => Promise.resolve() },
    shell: { openExternal: (url) => { external.push(url); return Promise.resolve(); } },
    session: { fromPartition: (partition) => {
      permissions.partition = partition;
      return {
        setPermissionRequestHandler: (handler) => { permissions.request = handler; },
        setPermissionCheckHandler: (handler) => { permissions.check = handler; },
      };
    } },
  };
  runInNewContext(readFileSync(new URL("../electron/main.cjs", import.meta.url), "utf8"), {
    require: (name) => name === "electron" ? electron : name === "node:path" ? path : name === "./tv-service.cjs" ? { createTvService: () => ({ close() {}, invoke: async () => ({ ok: true }) }) } : security, URL, __dirname: "/dev-server/electron",
  });
  await Promise.resolve();
  return { windows, events, permissions, external, quit };
}

test("Windows membuka situs terbit dengan profil tetap tanpa akses Node", async () => {
  const { windows, permissions } = await launch();
  expect(windows).toHaveLength(1);
  expect(windows[0].url).toBe("https://rentoplay.id/");
  expect(windows[0].options.webPreferences).toMatchObject({
    partition: "persist:rentoplay-cashier", sandbox: true, contextIsolation: true,
    nodeIntegration: false, webSecurity: true, backgroundThrottling: false,
  });
  expect(permissions.partition).toBe("persist:rentoplay-cashier");
  expect(permissions.check()).toBe(false);
});

test("tautan luar ditolak di jendela kasir dan diarahkan ke browser", async () => {
  const { windows, external } = await launch();
  let prevented = false;
  windows[0].events.get("will-navigate")({ preventDefault: () => { prevented = true; } }, "https://example.com/");
  expect(prevented).toBe(true);
  expect(external).toEqual(["https://example.com/"]);
  expect(windows[0].openWindow({ url: "file:///C:/Windows" })).toEqual({ action: "deny" });
  expect(windows[0].openWindow({ url: "https://rentoplay.id/laporan" }).action).toBe("allow");
});

test("menjalankan lagi memulihkan jendela yang sama", async () => {
  const { windows, events } = await launch();
  events.get("second-instance")();
  expect(windows).toHaveLength(1);
  expect(windows[0].restored).toBe(true);
  expect(windows[0].focused).toBe(true);
  const second = await launch(false);
  expect(second.quit).toBe(true);
  expect(second.windows).toHaveLength(0);
});

test("kontrol native menolak subframe dan jendela selain kasir utama", async () => {
  const { windows, events } = await launch();
  const contents = windows[0].webContents;
  contents.mainFrame = { url: "https://rentoplay.id/station" };
  const invoke = events.get("rentoplay:tv");
  expect(await invoke({ sender: contents, senderFrame: contents.mainFrame }, "targets", [])).toEqual({ ok: true });
  await expect(invoke({ sender: contents, senderFrame: { url: "https://rentoplay.id/station" } }, "wake", [])).rejects.toThrow();
  await expect(invoke({ sender: {}, senderFrame: contents.mainFrame }, "wake", [])).rejects.toThrow();
  contents.mainFrame.url = "https://evil.example";
  await expect(invoke({ sender: contents, senderFrame: contents.mainFrame }, "wake", [])).rejects.toThrow();
});