import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { isComodatoPath, COMODATO_APK_KEY } from "../../../supabase/functions/_shared/comodato-validation.ts";

Deno.serve(async (req) => {
  const reply = (body: object, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Método não permitido." }, 405);
  try {
    const body = await req.json();
    if (typeof body?.token !== "string" || !/^[0-9a-f-]{36}$/i.test(body.token)) return reply({ error: "Acesso inválido." }, 401);
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) return reply({ error: "Serviço indisponível." }, 503);
    const client = createClient(url, key, { auth: { persistSession: false } });
    const { data: codeId, error: sessionError } = await client.rpc("store_session_code", { access_token: body.token });
    if (sessionError || !codeId) return reply({ error: "Acesso expirado." }, 401);
    const { data, error } = await client.from("site_settings").select("value").eq("key", COMODATO_APK_KEY).maybeSingle();
    if (error) return reply({ error: "Não foi possível consultar o aplicativo." }, 503);
    if (!isComodatoPath(data?.value)) return reply({ available: false });
    // The caller can never select a file: only the admin-configured APK is signed.
    const { data: signed, error: signError } = await client.storage.from("apks").createSignedUrl(data.value, 120, { download: "validacao-comodato.apk" });
    if (signError || !signed?.signedUrl) return reply({ error: "Aplicativo indisponível. Avise a distribuidora." }, 503);
    return reply(body.download === true ? { available: true, url: signed.signedUrl } : { available: true });
  } catch { return reply({ error: "Não foi possível carregar o aplicativo." }, 503); }
});