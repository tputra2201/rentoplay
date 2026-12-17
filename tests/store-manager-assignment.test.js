import { expect, test } from "bun:test";
import {
  STORE_MANAGER_ROLE,
  storeManagerAssignmentSchema,
} from "../src/lib/store-manager-assignment";

const invitation = {
  action: "assign",
  id: "4a677853-655c-4ca2-aa76-4169d4f93bcf",
  email: "manager@example.com",
  full_name: "Pengelola Cabang",
  redirect_to: "https://rentoplay.id/reset-password",
};

test("store manager invitation defaults to Manager when role is omitted", () => {
  const parsed = storeManagerAssignmentSchema.parse(invitation);
  expect(parsed.role).toBe(STORE_MANAGER_ROLE);
  expect(parsed.role).toBe("manager");
});

test("store manager invitation accepts an explicit Manager role", () => {
  expect(storeManagerAssignmentSchema.parse({ ...invitation, role: "manager" }).role).toBe(
    "manager",
  );
});

test("store manager invitation rejects privileged or cashier roles", () => {
  for (const role of ["installer", "admin", "kasir"]) {
    expect(storeManagerAssignmentSchema.safeParse({ ...invitation, role }).success).toBe(false);
  }
});
