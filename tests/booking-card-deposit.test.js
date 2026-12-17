import { expect, test } from "bun:test";
import {
  bookingCardDepositProblem,
  buildBookingCardDeposit,
} from "../src/lib/booking-card-deposit";

const card = {
  id: "card-1",
  cardNumber: "PC-001",
  cardCode: "MEMBER-01",
  customerName: "Budi",
  customerPhone: "0812",
  member: true,
  balance: 100000,
  active: true,
  cardPrice: 10000,
  createdAt: 1,
};

const category = {
  id: "store-dp-account",
  name: "Titipan DP Cabang",
  direction: "in",
  payout: true,
  account: "payin",
  mapFor: "booking-dp",
  group: "DP Reservasi",
  active: true,
};

const booking = {
  id: "booking-1",
  stationId: "tv-1",
  customerName: "Budi",
  customerPhone: "0812",
  startAt: 1000,
  endAt: 2000,
  notes: "",
  status: "confirmed",
  dpAmount: 50000,
  dpPayment: "Playing Card",
};

test("DP Rp50.000 memotong saldo Rp100.000 menjadi Rp50.000 dan membuat satu PAY-IN pada akun mapping toko", () => {
  const result = buildBookingCardDeposit({ booking, card, category, at: 777, actorName: "Kasir 1" });
  expect(result.balanceAfter).toBe(50000);
  expect(result.booking.dpCardNumber).toBe("PC-001");
  expect(result.cardEntry).toMatchObject({ type: "payment", amount: -50000, balanceAfter: 50000, note: "DP reservasi Budi" });
  expect(result.cashEntry).toMatchObject({
    categoryId: "store-dp-account",
    source: "booking-dp",
    account: "payin",
    amount: 50000,
    payment: "Playing Card",
    note: "DP reservasi Budi",
    createdBy: "Kasir 1",
  });
});

test("DP Playing Card ditolak bila shift kasir belum dibuka", () => {
  expect(bookingCardDepositProblem({ shiftOpen: false, card, amount: 50000 })).toBe("shift");
});

test("DP Playing Card wajib memakai kartu yang terdaftar", () => {
  expect(bookingCardDepositProblem({ shiftOpen: true, amount: 50000 })).toBe("missing");
});

test("DP Playing Card ditolak bila kartu diblokir", () => {
  expect(bookingCardDepositProblem({ shiftOpen: true, card: { ...card, active: false }, amount: 50000 })).toBe("blocked");
});

test("DP Rp50.000 ditolak bila saldo hanya Rp49.999", () => {
  expect(bookingCardDepositProblem({ shiftOpen: true, card: { ...card, balance: 49999 }, amount: 50000 })).toBe("balance");
});

test("kartu aktif dengan saldo tepat Rp50.000 dapat membayar DP Rp50.000", () => {
  expect(bookingCardDepositProblem({ shiftOpen: true, card: { ...card, balance: 50000 }, amount: 50000 })).toBeNull();
});
