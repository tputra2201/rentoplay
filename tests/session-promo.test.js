import { expect, test } from "bun:test";
import {
  applyPromoToSession,
  paidTotal,
  promoApplicationAllowed,
  refreshSessionPaymentStatus,
  sessionBill,
} from "../src/lib/billing-store";

const holibite = {
  id: "promo-holibite",
  name: "HOLIBITE",
  type: "fixed",
  value: 0,
  minSpend: 0,
  maxDiscount: 0,
  startsAt: 0,
  endsAt: Number.MAX_SAFE_INTEGER,
  active: true,
  auto: false,
  kind: "bonusHours",
  payHours: 1,
  bonusHours: 1,
};

const cfg = {
  consoleDiscounts: {},
  menu: [],
  promotions: [holibite],
  cardDiscountPercent: 0,
  cardMemberDiscountPercent: 0,
  addonRentals: [],
};

const settlement = {
  id: "dp-madrid",
  at: 1,
  payment: "QRIS",
  amount: 80000,
  amountPaid: 80000,
  change: 0,
  source: "booking-dp",
};

const madridSession = (extra = {}) => ({
  mode: "prepaid",
  startAt: 1,
  durationMin: 120,
  rate: 40000,
  orders: [],
  customerName: "Fardhan",
  customerPhone: "",
  member: false,
  packageName: "120 Menit VIP",
  notes: "",
  bonusMin: 0,
  historyId: "madrid-paid-1",
  paidAt: 1,
  settlements: [settlement],
  ...extra,
});

const totalOf = (session) => sessionBill(session, 1000, "VIP", cfg, { member: false, card: false }).total;

test("kasus MADRID: pesanan F&B Rp128.000 membuka kembali sisa Rp128.000 tanpa mengganti nota atau DP", () => {
  const session = madridSession({ orders: [{ id: "fnb", name: "Pesanan kafe", price: 128000, qty: 1 }] });
  expect(totalOf(session)).toBe(208000);
  const refreshed = refreshSessionPaymentStatus(session, "VIP", cfg, 1000);
  expect(refreshed.paidAt).toBeUndefined();
  expect(refreshed.historyId).toBe("madrid-paid-1");
  expect(refreshed.settlements).toEqual([settlement]);
  expect(paidTotal(refreshed)).toBe(80000);
  expect(totalOf(refreshed) - paidTotal(refreshed)).toBe(128000);
});

test("tambah waktu berbayar pada sesi lunas membuka selisih tagihan baru", () => {
  const paidRental = madridSession({ settlements: [{ ...settlement, amount: 80000, amountPaid: 80000 }] });
  expect(totalOf(paidRental)).toBe(80000);
  const refreshed = refreshSessionPaymentStatus({ ...paidRental, durationMin: 180 }, "VIP", cfg, 1000);
  expect(totalOf(refreshed)).toBe(120000);
  expect(refreshed.paidAt).toBeUndefined();
});

test("Additional Rental berbayar pada sesi lunas membuka selisih tagihan baru", () => {
  const session = madridSession({
    addons: [{ id: "switch", addonId: "switch", name: "Nintendo Switch", price: 20000, mode: "once", qty: 1 }],
  });
  const refreshed = refreshSessionPaymentStatus(session, "VIP", cfg, 1000);
  expect(totalOf(refreshed)).toBe(100000);
  expect(refreshed.paidAt).toBeUndefined();
});

test("HOLIBITE tetap dapat diberikan pada sesi dengan paidAt lama dan menambah 60 menit tanpa mengubah pembayaran", () => {
  const session = madridSession({ orders: [{ id: "fnb", name: "Pesanan kafe", price: 128000, qty: 1 }] });
  expect(promoApplicationAllowed(holibite, 208000, 208000, 80000)).toBe(true);
  const withPromo = applyPromoToSession(session, holibite);
  expect(withPromo.bonusMin).toBe(60);
  expect(withPromo.promoIds).toEqual(["promo-holibite"]);
  expect(paidTotal(withPromo)).toBe(80000);
  const refreshed = refreshSessionPaymentStatus(withPromo, "VIP", cfg, 1000);
  expect(refreshed.paidAt).toBeUndefined();
});

test("diskon boleh memotong sisa tagihan tetapi tidak boleh membuat pembayaran lama berlebih", () => {
  const tenPercent = { ...holibite, id: "diskon-10", kind: "discount", type: "percent", value: 10 };
  const tooLarge = { ...holibite, id: "diskon-200rb", kind: "discount", type: "fixed", value: 200000 };
  expect(promoApplicationAllowed(tenPercent, 208000, 187200, 80000)).toBe(true);
  expect(promoApplicationAllowed(tooLarge, 208000, 8000, 80000)).toBe(false);
});

test("diskon ditolak saat sudah lunas, sedangkan bonus jam tetap boleh selama sesi aktif", () => {
  const discount = { ...holibite, id: "diskon", kind: "discount", type: "fixed", value: 10000 };
  expect(promoApplicationAllowed(discount, 80000, 70000, 80000)).toBe(false);
  expect(promoApplicationAllowed(holibite, 80000, 80000, 80000)).toBe(true);
  const stillPaid = refreshSessionPaymentStatus(madridSession(), "VIP", cfg, 1000);
  expect(stillPaid.paidAt).toBe(1);
});
