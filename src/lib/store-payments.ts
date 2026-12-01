import { supabase } from "@/integrations/supabase/client";

export const emptyPayments = { pixKey: "", beneficiary: "", pixCode: "", paymentUrl: "", boletoUrl: "", boletoCode: "", instructions: "" };
export type StorePayments = typeof emptyPayments;
export const PAYMENT_SETTINGS_KEY = "store_payment_settings";

export function isWebUrl(value: string) {
  try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:"; }
  catch { return false; }
}

export async function loadStorePayments(): Promise<StorePayments> {
  const { data, error } = await supabase.from("site_settings").select("value").eq("key", PAYMENT_SETTINGS_KEY).maybeSingle();
  if (error) throw error;
  if (!data?.value) return { ...emptyPayments };
  const parsed = JSON.parse(data.value);
  const settings = { ...emptyPayments };
  for (const key of Object.keys(settings) as (keyof StorePayments)[]) {
    if (typeof parsed?.[key] === "string") settings[key] = parsed[key];
  }
  settings.paymentUrl = ""; settings.pixKey = ""; settings.beneficiary = "";
  if (settings.boletoUrl && !isWebUrl(settings.boletoUrl)) settings.boletoUrl = "";
  return settings;
}