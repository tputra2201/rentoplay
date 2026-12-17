import { expect, test } from "bun:test";
import { DEFAULT_BUSINESS_PROFILE, businessUnitLabel, normalizeBusinessProfile } from "../src/lib/business-profile";
import { applyRecords, LIST_KINDS } from "../src/lib/sync-records";

const demo = { modules: { booking: false, playingCard: false, tvConnect: false }, salesLabels: {} };
const state = () => ({
  ...Object.fromEntries(Object.values(LIST_KINDS).map(key => [key, []])),
  businessProfile: DEFAULT_BUSINESS_PROFILE,
});

test("RentoPlay Demo partial profile gets unit and SALES defaults without enabling disabled modules", () => {
  expect(normalizeBusinessProfile(demo)).toEqual({
    modules: { cafe: true, rental: true, finance: true, booking: false, playingCard: false, tvConnect: false },
    salesLabels: { rental: "RENTAL", fnb: "F&B", addon: "ADDITIONAL RENTAL" },
    unitLabel: "TV",
  });
});

test("Cloud sync accepts partial profiles in both new and legacy settings rows", () => {
  for (const id of ["businessProfile", "app"]) {
    const loaded = applyRecords(state(), [{ kind: "settings", entity_id: id, payload: { businessProfile: demo }, deleted: false }]);
    expect(loaded.businessProfile).toEqual(normalizeBusinessProfile(demo));
    expect(applyRecords(loaded, []).businessProfile).toEqual(loaded.businessProfile);
  }
});

test("valid custom unit and sales labels survive normalization", () => {
  const custom = { ...demo, unitLabel: " Lapangan ", salesLabels: { rental: "SEWA" } };
  expect(normalizeBusinessProfile(custom).unitLabel).toBe("Lapangan");
  expect(normalizeBusinessProfile(custom).salesLabels.rental).toBe("SEWA");
  expect(normalizeBusinessProfile(custom).modules.booking).toBe(false);
});

test("missing or malformed labels cannot crash the unit label reader", () => {
  for (const value of [undefined, null, "", "  ", 12, {}]) {
    expect(businessUnitLabel(value)).toBe("TV");
    expect(normalizeBusinessProfile({ unitLabel: value, modules: null, salesLabels: null }).unitLabel).toBe("TV");
  }
  expect(normalizeBusinessProfile(null)).toEqual(DEFAULT_BUSINESS_PROFILE);
});