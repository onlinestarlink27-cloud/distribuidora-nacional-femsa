export type OrderStatus = "recebido" | "confirmado" | "em_entrega" | "entregue" | "cancelado";
export type PaymentStatus = "pendente" | "pago";

export const ORDER_STATUSES: OrderStatus[] = ["recebido", "confirmado", "em_entrega", "entregue", "cancelado"];
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  recebido: "Pedido recebido",
  confirmado: "Confirmado",
  em_entrega: "Saiu para entrega",
  entregue: "Entregue",
  cancelado: "Cancelado",
};
export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = { pendente: "Pagamento pendente", pago: "Pago" };

export type OrderSummaryInput = { status: OrderStatus; total: number; delivery_date: string | null; created_at: string };

/** Today's date as YYYY-MM-DD in the customer's local time. */
export function localToday(now = new Date()) {
  const y = now.getFullYear(), m = String(now.getMonth() + 1).padStart(2, "0"), d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** An order can be paid from the customer area while it is not cancelled and not yet marked as paid. */
export function canPayOrder(o: { status: OrderStatus; payment_status: PaymentStatus; total: number }) {
  return o.status !== "cancelado" && o.payment_status !== "pago" && Number(o.total) > 0;
}

export function isOpenOrder(o: { status: OrderStatus }) {
  return o.status !== "entregue" && o.status !== "cancelado";
}

/** Totals shown in the customer area. Cancelled orders never count as spending. */
export function summarizeOrders<T extends OrderSummaryInput>(orders: T[], today = localToday()) {
  const valid = orders.filter(o => o.status !== "cancelado");
  const totalSpent = valid.reduce((s, o) => s + Number(o.total || 0), 0);
  const nextDelivery = orders
    .filter(o => isOpenOrder(o) && o.delivery_date && o.delivery_date >= today)
    .sort((a, b) => a.delivery_date!.localeCompare(b.delivery_date!))[0] ?? null;
  const lastOrder = [...valid].sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null;
  return {
    totalSpent,
    orderCount: valid.length,
    openCount: orders.filter(isOpenOrder).length,
    deliveredCount: orders.filter(o => o.status === "entregue").length,
    averageTicket: valid.length ? totalSpent / valid.length : 0,
    nextDelivery,
    lastOrder,
  };
}

/** Formats a date-only value (YYYY-MM-DD) without timezone shifts. */
export function formatDay(day: string | null, opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short", year: "numeric" }) {
  if (!day) return "";
  const [y, m, d] = day.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("pt-BR", opts);
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export type CustomerTier = { name: "Bronze" | "Prata" | "Ouro"; next: number | null; progress: number };
/** Nível do lojista pelo total comprado: Bronze < R$ 1.000, Prata < R$ 5.000, Ouro acima. */
export function customerTier(total: number): CustomerTier {
  if (total >= 5000) return { name: "Ouro", next: null, progress: 1 };
  if (total >= 1000) return { name: "Prata", next: 5000, progress: (total - 1000) / 4000 };
  return { name: "Bronze", next: 1000, progress: Math.max(0, total) / 1000 };
}
