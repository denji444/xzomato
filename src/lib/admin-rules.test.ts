import assert from "node:assert/strict";
import test from "node:test";
import { wouldRemoveLastActiveAdmin } from "@/lib/admin-rules";

test("admin account changes preserve at least one active admin", () => {
  const activeAdmin = { role: "admin" as const, isActive: true };
  assert.equal(wouldRemoveLastActiveAdmin(activeAdmin, { isActive: false }, 1), true);
  assert.equal(wouldRemoveLastActiveAdmin(activeAdmin, { role: "customer" }, 1), true);
  assert.equal(wouldRemoveLastActiveAdmin(activeAdmin, { isActive: false }, 2), false);
  assert.equal(wouldRemoveLastActiveAdmin({ role: "customer", isActive: true }, { isActive: false }, 1), false);
});
