import { expect, test } from "bun:test";
import { summarizeOrders, type OrderSummaryInput } from "../src/lib/order-summary";

const o = (status: OrderSummaryInput["status"], total: number, delivery_date: string | null = null, created_at = "2026-11-10T10:00:00Z"): OrderSummaryInput => ({ status, total, delivery_date, created_at });

test("cancelled orders do not count toward the customer's total spent", () => {
  const s = summarizeOrders([o("entregue", 79), o("cancelado", 500), o("recebido", 21)], "2026-11-17");
  expect(s.totalSpent).toBe(100);
  expect(s.orderCount).toBe(2);
});
test("next delivery is the earliest upcoming date of an order not yet delivered", () => {
  const s = summarizeOrders([o("confirmado", 10, "2026-11-25"), o("em_entrega", 10, "2026-11-19"), o("entregue", 10, "2026-11-18"), o("recebido", 10, "2026-11-10")], "2026-11-17");
  expect(s.nextDelivery?.delivery_date).toBe("2026-11-19");
});
test("delivered and cancelled orders are not in progress", () => {
  const s = summarizeOrders([o("entregue", 1), o("cancelado", 1), o("recebido", 1), o("em_entrega", 1)]);
  expect(s.openCount).toBe(2);
  expect(s.deliveredCount).toBe(1);
});
test("the Pay button shows only for unpaid, non-cancelled orders with a total", async () => {
  const { canPayOrder } = await import("../src/lib/order-summary");
  expect(canPayOrder({ status: "recebido", payment_status: "pendente", total: 387.75 })).toBe(true);
  expect(canPayOrder({ status: "recebido", payment_status: "pago", total: 387.75 })).toBe(false);
  expect(canPayOrder({ status: "cancelado", payment_status: "pendente", total: 387.75 })).toBe(false);
});
