import { expect, test } from "bun:test";
import { rentalPackageSnapshot } from "../src/lib/rental-package";
import { rentalTotal, sessionBill, refreshSessionPaymentStatus } from "../src/lib/billing-store";

const packages = [{ id: "ps5-3h", name: "Paket 3 jam PS5", durationMin: 180, price: 40000, active: true }];
const session = {
  mode: "prepaid", startAt: 1, durationMin: 180, rate: 15000, orders: [],
  customerName: "Umum", customerPhone: "", member: false, notes: "", bonusMin: 0,
  ...rentalPackageSnapshot(packages, "ps5-3h", 180),
};
const cfg = { consoleDiscounts: {}, menu: [], promotions: [], addonRentals: [], cardDiscountPercent: 0, cardMemberDiscountPercent: 0 };

test("paket PS5 180 menit Rp40.000 tidak memakai tarif Rp45.000", () => {
  expect(rentalTotal(session, 1000)).toBe(40000);
  expect(sessionBill(session, 1000, "PS5", cfg, { member: false, card: false }).total).toBe(40000);
});

test("tambahan 60 menit tarif PS5 Rp15.000 menghasilkan Rp55.000 dan membuka sisa tagihan", () => {
  const changed = { ...session, durationMin: 240, paidAt: 1, historyId: "nota-paket", settlements: [{ id: "paid", at: 1, payment: "Cash", amount: 40000, amountPaid: 40000, change: 0 }] };
  expect(rentalTotal(changed, 1000)).toBe(55000);
  const refreshed = refreshSessionPaymentStatus(changed, "PS5", cfg, 1000);
  expect(refreshed.paidAt).toBeUndefined();
  expect(refreshed.historyId).toBe("nota-paket");
  expect(refreshed.settlements).toEqual(changed.settlements);
});

test("tambahan 30 menit proporsional Rp7.500, bonus tidak menambah biaya", () => {
  expect(rentalTotal({ ...session, durationMin: 210, bonusMin: 60 }, 1000)).toBe(47500);
  expect(rentalTotal({ ...session, bonusMin: 60 }, 1000)).toBe(40000);
});

test("ubah harga paket atau nonaktifkan paket tidak mengubah snapshot sesi berjalan", () => {
  const changed = [{ ...packages[0], price: 50000, active: false }];
  expect(rentalPackageSnapshot(changed, "ps5-3h", 180)).toEqual({});
  expect(rentalTotal(JSON.parse(JSON.stringify(session)), 1000)).toBe(40000);
});

test("durasi manual, paket hilang dan sesi lama memakai tarif per jam", () => {
  expect(rentalPackageSnapshot(packages, "ps5-3h", 240)).toEqual({});
  expect(rentalPackageSnapshot(packages, "missing", 180)).toEqual({});
  expect(rentalTotal({ ...session, packagePrice: undefined }, 1000)).toBe(45000);
});

test("paket bawaan tanpa harga khusus tetap tarif konsol, bukan gratis", () => {
  const fallback = rentalPackageSnapshot([{ ...packages[0], price: 0 }], "ps5-3h", 180);
  expect(fallback).toEqual({});
  const noPrice = { ...session, packagePrice: undefined, ...fallback };
  expect(rentalTotal(noPrice, 1000)).toBe(45000);
  expect(rentalTotal({ ...noPrice, durationMin: 240 }, 1000)).toBe(60000);
  expect(sessionBill(noPrice, 1000, "PS5", cfg, { member: false, card: false }).total).toBe(45000);
  expect(rentalTotal({ ...session, packagePrice: 0 }, 1000)).toBe(45000);
  expect(rentalTotal({ ...session, mode: "open" }, 3600001)).toBe(15000);
});