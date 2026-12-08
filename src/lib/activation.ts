import type { OrderStatus } from "@/lib/order-summary";

/** Minimum value of the customer's first order (the activation purchase), in reais. */
export const ACTIVATION_MINIMUM = 200;

export type OrderGate = "comodato_pending" | "below_minimum" | "ok";

/** True while the customer has not placed any order that was not cancelled. */
export function isFirstPurchase(orders: { status: OrderStatus }[]) {
  return !orders.some(o => o.status !== "cancelado");
}

/** Decides whether an order total may be sent: comodato first, then the R$ 200 activation minimum. */
export function orderGate(input: { validated: boolean; firstPurchase: boolean; total: number }): OrderGate {
  if (!input.validated) return "comodato_pending";
  if (input.firstPurchase && input.total < ACTIVATION_MINIMUM) return "below_minimum";
  return "ok";
}
