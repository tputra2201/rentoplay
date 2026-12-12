import { expect, test } from "bun:test";
import { applyAutoFnbBonus, fnbBonusEligible } from "../src/lib/billing-store";

const promo = {
  id: "p-fnb", name: "FNB100", type: "fixed", value: 0, minSpend: 100000, maxDiscount: 0,
  startsAt: 0, endsAt: Number.MAX_SAFE_INTEGER, active: true, auto: true,
  kind: "fnbBonus", bonusHours: 1,
};
const session = (orders) => ({ orders, bonusMin: 0, promoIds: [] });
const line = (price, qty) => ({ id: `o${price}`, name: "x", price, qty });

test("belanja F&B di bawah minimal tidak dapat bonus", () => {
  const s = session([line(45000, 2)]);
  expect(fnbBonusEligible(promo, s)).toBe(false);
  expect(applyAutoFnbBonus(s, [promo], Date.now()).bonusMin).toBe(0);
});

test("belanja F&B mencapai minimal dapat bonus 1 jam sekali saja", () => {
  const once = applyAutoFnbBonus(session([line(50000, 2)]), [promo], Date.now());
  expect(once.bonusMin).toBe(60);
  const twice = applyAutoFnbBonus({ ...once, orders: [...once.orders, line(80000, 1)] }, [promo], Date.now());
  expect(twice.bonusMin).toBe(60);
});

test("menu hadiah gratis tidak dihitung sebagai belanja", () => {
  expect(fnbBonusEligible(promo, session([line(90000, 1), line(0, 5)]))).toBe(false);
});
