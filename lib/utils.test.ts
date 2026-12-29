import { test } from "node:test";
import assert from "node:assert/strict";
import { getFinalPrice, getCodeDiscountAmount } from "./utils.ts";

test("getFinalPrice", () => {
  assert.equal(getFinalPrice(500_000_000), 500_000_000);
  assert.equal(getFinalPrice(500_000_000, 0), 500_000_000);
  assert.equal(getFinalPrice(500_000_000, 10), 450_000_000);
  assert.equal(getFinalPrice(9_500_000, 15), 8_075_000);
  assert.equal(getFinalPrice(9_999, 33), 7_000); // گرد به نزدیک‌ترین هزار
});

test("getCodeDiscountAmount", () => {
  assert.equal(getCodeDiscountAmount(100_000_000, 10), 10_000_000);
  assert.equal(getCodeDiscountAmount(999, 10), 99); // رو به پایین
});
