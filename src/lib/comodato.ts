import { supabase } from "@/integrations/supabase/client";
import { getStoreSession } from "@/lib/store-access";

export async function requestComodato(download = false): Promise<{ available: boolean; url?: string }> {
  const token = getStoreSession();
  if (!token) throw new Error("Seu acesso expirou. Entre novamente com seu código.");
  const { data, error } = await supabase.functions.invoke("comodato-apk", { body: { token, download } });
  if (error || !data) throw new Error("Não foi possível consultar o aplicativo. Tente novamente.");
  return data;
}