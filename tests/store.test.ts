import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { istanbulDay, slots } from "../src/lib/types";
import { advanceOrder, allOrders, availability, claimPaymentSms, createOrder, db, deleteOrder, finishPaymentSms, products, trackOrder, updateInventory } from "../src/lib/store";
process.env.DATABASE_PATH = ":memory:";
function order(overrides: Record<string, unknown> = {}) {
  return { requestKey: randomUUID(), items: [{ productId: "pembe-sabah", quantity: 1 }],
    name: "Deniz Yılmaz", phone: "05321234567", address: "Abbasağa Mahallesi, Şair Nedim Sokak 12",
    district: "Beşiktaş", date: istanbulDay(1), slot: slots[0], note: "İyi ki varsın!", ...overrides };
}
test("catalog, checkout, immutable price and idempotency", () => {
  assert.equal(products().length, 20);
  assert.ok(products().every(p => p.stock === 100));
  const before = products()[0].stock;
  const input = order();
  const code = createOrder(input);
  assert.match(code, /^FL-[A-F0-9]{12}$/);
  assert.equal(createOrder(input), code);
  assert.equal(products()[0].stock, before - 1);
  assert.equal(allOrders()[0].total, 1450);
  assert.equal(allOrders()[0].note, "İyi ki varsın!");
  const tracking = trackOrder(code.toLowerCase());
  assert.equal(tracking.status, "Alındı");
  assert.equal("phone" in tracking, false);
  assert.equal("address" in tracking, false);
});
test("reject invalid input and unavailable stock without partial writes", () => {
  const before = allOrders().length;
  assert.throws(() => createOrder(order({ phone: "123" })));
  assert.throws(() => createOrder(order({ date: istanbulDay() })));
  assert.throws(() => createOrder(order({ items: [{ productId: "pembe-sabah", quantity: 10 }, { productId: "missing", quantity: 1 }] })));
  assert.equal(allOrders().length, before);
  updateInventory("mum", { stock: 0, active: true });
  assert.throws(() => createOrder(order({ items: [{ productId: "mum", quantity: 1 }] })));
  updateInventory("mum", { stock: 5, active: false });
  assert.equal(products().some(p => p.id === "mum"), false);
  assert.throws(() => createOrder(order({ items: [{ productId: "mum", quantity: 1 }] })));
});
test("status transitions require current state and record history", () => {
  const code = createOrder(order());
  assert.throws(() => advanceOrder(code, "Kuryede"));
  advanceOrder(code, "Alındı");
  advanceOrder(code, "Hazırlanıyor");
  advanceOrder(code, "Kuryede");
  assert.equal(trackOrder(code).history.length, 4);
  assert.equal(trackOrder(code).status, "Teslim Edildi");
  assert.throws(() => advanceOrder(code, "Teslim Edildi"));
});
test("delivery capacity is enforced atomically", () => {
  const date = istanbulDay(2);
  for (let i = 0; i < 8; i++) createOrder(order({ date, items: [{ productId: "lale-mevsimi", quantity: 1 }] }));
  assert.equal(availability(date)[0].remaining, 0);
  assert.throws(() => createOrder(order({ date, items: [{ productId: "lale-mevsimi", quantity: 1 }] })));
  assert.equal(availability(date)[1].remaining, 8);
});
test("inventory validation and missing tracking", () => {
  assert.throws(() => updateInventory("mum", { stock: -1, active: true }));
  assert.throws(() => updateInventory("unknown", { stock: 1, active: true }));
  assert.throws(() => trackOrder("FL-NOTFOUND"));
});
test("deletion removes tracking and optionally restores stock once", () => {
  const before = products()[0].stock;
  const code = createOrder(order());
  assert.throws(() => deleteOrder({ code, expected: "Hazırlanıyor", restoreStock: true }));
  assert.equal(products()[0].stock, before - 1);
  deleteOrder({ code, expected: "Alındı", restoreStock: true });
  assert.equal(products()[0].stock, before);
  assert.throws(() => trackOrder(code));
  assert.throws(() => deleteOrder({ code, expected: "Alındı", restoreStock: true }));
  assert.equal(products()[0].stock, before);
});
test("payment is recorded once and SMS retries are guarded", () => {
  const code = createOrder(order());
  assert.equal(claimPaymentSms(code, true), "05321234567");
  assert.throws(() => claimPaymentSms(code, true));
  finishPaymentSms(code, "unconfigured", null);
  assert.equal(allOrders().find(o => o.code === code)?.payment?.smsStatus, "unconfigured");
  claimPaymentSms(code, false);
  finishPaymentSms(code, "accepted", "123");
  assert.throws(() => claimPaymentSms(code, false));
  deleteOrder({ code, expected: "Alındı", restoreStock: true });
  db().close();
});
