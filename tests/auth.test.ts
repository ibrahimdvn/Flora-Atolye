import { test } from "node:test";
import assert from "node:assert/strict";
import { authorized, login } from "../src/lib/auth";
test("signed sessions reject bad passwords and tampering", () => {
  process.env.ADMIN_PASSWORD = "test-password";
  process.env.SESSION_SECRET = "test-secret-at-least-32-characters-long";
  assert.throws(() => login("wrong"));
  const token = login("test-password");
  assert.equal(authorized(token), true);
  assert.equal(authorized(token + "x"), false);
  assert.equal(authorized("123.abc.fake"), false);
  assert.equal(authorized(), false);
});
