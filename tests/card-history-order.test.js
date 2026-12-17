import { expect, test } from "bun:test";
import { newestCardEntriesFirst } from "../src/lib/card-history";

const entry = (id, createdAt) => ({ id, createdAt });

test("riwayat kartu ditampilkan paling baru dulu", () => {
  const rows = [entry("lama", 1000), entry("baru", 3000), entry("tengah", 2000)];
  expect(newestCardEntriesFirst(rows).map((r) => r.id)).toEqual(["baru", "tengah", "lama"]);
});

test("urutan lama tetap berada di bawah saat waktu sama", () => {
  const rows = [entry("a", 500), entry("b", 500)];
  expect(newestCardEntriesFirst(rows).map((r) => r.id)).toEqual(["a", "b"]);
});

test("daftar asli tidak diubah saat diurutkan", () => {
  const rows = [entry("lama", 1000), entry("baru", 3000)];
  newestCardEntriesFirst(rows);
  expect(rows.map((r) => r.id)).toEqual(["lama", "baru"]);
});

test("daftar kosong dan satu entri tetap aman", () => {
  expect(newestCardEntriesFirst([])).toEqual([]);
  expect(newestCardEntriesFirst([entry("satu", 7)]).map((r) => r.id)).toEqual(["satu"]);
});
