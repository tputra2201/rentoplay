import { expect, test } from "bun:test";
import {
  businessProfilePatchForRole,
  canEditStoreModules,
  canViewStoreModules,
} from "../src/lib/store-module-access";

test("only Installer can edit store modules", () => {
  expect(canEditStoreModules("installer")).toBe(true);
  expect(canEditStoreModules("manager")).toBe(false);
  expect(canEditStoreModules("admin")).toBe(false);
  expect(canEditStoreModules("kasir")).toBe(false);
});

test("Manager and legacy Admin can view modules; cashiers cannot", () => {
  expect(canViewStoreModules("installer")).toBe(true);
  expect(canViewStoreModules("manager")).toBe(true);
  expect(canViewStoreModules("admin")).toBe(true);
  expect(canViewStoreModules("kasir")).toBe(false);
  expect(canViewStoreModules(null)).toBe(false);
});

test("Manager module changes are stripped while unit label and SALES labels remain editable", () => {
  const patch = {
    modules: { booking: true, playingCard: true },
    unitLabel: "Meja",
    salesLabels: { rental: "SEWA" },
  };
  expect(businessProfilePatchForRole(patch, "manager")).toEqual({
    unitLabel: "Meja",
    salesLabels: { rental: "SEWA" },
  });
});

test("Installer module changes are preserved", () => {
  const patch = { modules: { booking: false }, unitLabel: "TV" };
  expect(businessProfilePatchForRole(patch, "installer")).toEqual(patch);
});

test("profile edits without module changes are untouched for Manager", () => {
  const patch = { unitLabel: "Ruangan" };
  expect(businessProfilePatchForRole(patch, "manager")).toEqual(patch);
});
