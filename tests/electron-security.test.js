import { expect, test } from "bun:test";
import security from "../electron/security.cjs";

test("jendela kasir hanya menganggap domain utama sebagai aplikasi", () => {
  expect(security.isAppURL("https://rentoplay.id/dashboard")).toBe(true);
  for (const url of ["https://rentoplay.id.evil.test/", "http://rentoplay.id/", "https://evil.test/?next=https://rentoplay.id", "file:///etc/passwd", "https://user:pass@rentoplay.id/"]) {
    expect(security.isAppURL(url)).toBe(false);
  }
});

test("tautan eksternal tidak membuka protokol lokal atau kode", () => {
  expect(security.isExternalURL("https://example.com/help")).toBe(true);
  for (const url of ["file:///C:/Windows", "javascript:alert(1)", "ms-settings:privacy", "http://example.com", "https://user:pass@example.com", "invalid"]) {
    expect(security.isExternalURL(url)).toBe(false);
  }
});