import { test, expect } from "bun:test";
import { ACTIVATION_MINIMUM, isFirstPurchase, orderGate } from "../src/lib/activation";

test("Activation purchase minimum is R$ 200", () => { expect(ACTIVATION_MINIMUM).toBe(200); });
test("Orders stay blocked until the comodato is validated", () => {
  expect(orderGate({ validated: false, firstPurchase: true, total: 500 })).toBe("comodato_pending");
});
test("First order after validation needs at least R$ 200", () => {
  expect(orderGate({ validated: true, firstPurchase: true, total: 199.99 })).toBe("below_minimum");
  expect(orderGate({ validated: true, firstPurchase: true, total: 200 })).toBe("ok");
});
test("Later orders have no minimum and cancelled orders do not count", () => {
  expect(orderGate({ validated: true, firstPurchase: false, total: 20 })).toBe("ok");
  expect(isFirstPurchase([{ status: "cancelado" }])).toBe(true);
  expect(isFirstPurchase([{ status: "recebido" }])).toBe(false);
});
