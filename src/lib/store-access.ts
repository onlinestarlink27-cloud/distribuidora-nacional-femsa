import { supabase } from "@/integrations/supabase/client";

const SESSION_KEY = "store-access-session";
export const REMEMBERED_CODE_KEY = "store-customer-code";

export function getStoreSession() {
  return sessionStorage.getItem(SESSION_KEY);
}

export function clearStoreSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

export async function openStoreAccess(code: string) {
  const { data, error } = await supabase.rpc("open_store_access", { customer_code: code.trim() });
  if (error) throw new Error("Não foi possível verificar o código. Tente novamente.");
  if (!data) throw new Error("Código inválido ou desativado. Confira com o responsável pela loja.");
  sessionStorage.setItem(SESSION_KEY, data);
}

export async function checkStoreAccess() {
  const token = getStoreSession();
  if (!token) return false;
  const { data, error } = await supabase.rpc("check_store_access", { access_token: token });
  if (error) throw new Error("Não foi possível verificar seu acesso. Tente novamente.");
  if (!data) clearStoreSession();
  return data === true;
}

export type StoreView = "catalog" | "account";

/** A customer who has just typed their own code lands on their account page. */
export function landingView(justEntered: boolean): StoreView {
  return justEntered ? "account" : "catalog";
}
