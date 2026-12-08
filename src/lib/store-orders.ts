import { supabase } from "@/integrations/supabase/client";
import { getStoreSession } from "@/lib/store-access";
import type { OrderStatus, PaymentStatus } from "@/lib/order-summary";

export type CustomerOrderItem = { product_name: string; category: string; unit_price: number; quantity: number; line_total: number };
export type CustomerOrder = {
  id: string; order_number: number; status: OrderStatus; payment_status: PaymentStatus; total: number; item_count: number;
  delivery_date: string | null; delivered_at: string | null; note: string; created_at: string; items: CustomerOrderItem[];
};
export type CustomerArea = { customer_name: string; customer_since: string; comodato_validated: boolean; orders: CustomerOrder[] };

export async function placeStoreOrder(items: { product_id: string; quantity: number }[]) {
  const token = getStoreSession();
  if (!token) throw new Error("Seu acesso expirou. Entre novamente na loja.");
  const { data, error } = await supabase.rpc("place_store_order", { access_token: token, items });
  if (error) {
    if (error.message.includes("Acesso expirado")) throw new Error("Seu código foi desativado ou seu acesso expirou. Entre novamente na loja.");
    if (error.message.includes("Comodato pendente")) throw new Error("Valide seu comodato na Área do comerciante para liberar as compras.");
    if (error.message.includes("Compra de ativação")) throw new Error("Sua primeira compra é a compra de ativação: o pedido precisa ter no mínimo R$ 200,00.");
    if (error.message.includes("indisponível")) throw new Error("Um produto do pedido ficou indisponível. Atualize a página e confira o carrinho.");
    throw new Error("Não foi possível registrar o pedido. Tente novamente.");
  }
  return data as { id: string; order_number: number; total: number };
}

export async function loadCustomerArea() {
  const token = getStoreSession();
  if (!token) return null;
  const { data, error } = await supabase.rpc("get_store_customer_area", { access_token: token });
  if (error) throw new Error("Não foi possível carregar sua conta. Tente novamente.");
  return (data as CustomerArea | null) ?? null;
}

export async function loadCustomerImages(): Promise<{ photo: string; background: string }> {
  const token = getStoreSession();
  if (!token) return { photo: "", background: "" };
  const { data, error } = await supabase.functions.invoke("customer-area-images", { body: { token } });
  if (error || !data) return { photo: "", background: "" };
  return { photo: data.photo ?? "", background: data.background ?? "" };
}
