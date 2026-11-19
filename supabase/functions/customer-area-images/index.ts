import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

// Signs only the photos chosen by the admin for the customer behind a valid store session.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE = /^[a-z0-9][a-z0-9/_.-]{0,200}$/i;
Deno.serve(async (req) => {
  const reply = (body: object, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Método não permitido." }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const token = typeof body?.token === "string" ? body.token : "";
    if (!UUID.test(token)) return reply({ error: "Acesso inválido." }, 400);
    const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { data: codeId } = await client.rpc("store_session_code", { access_token: token });
    if (!codeId) return reply({ error: "Acesso expirado." }, 401);
    const [{ data: c }, { data: s }] = await Promise.all([
      client.from("store_access_codes").select("photo_path,background_path").eq("id", codeId).maybeSingle(),
      client.from("site_settings").select("value").eq("key", "customer_area_background").maybeSingle(),
    ]);
    const sign = async (p?: string | null) => {
      if (!p || !SAFE.test(p) || p.includes("..")) return "";
      const r = await client.storage.from("customer-photos").createSignedUrl(p, 3600);
      return r.data?.signedUrl ?? "";
    };
    const [photo, background] = await Promise.all([sign(c?.photo_path), sign(c?.background_path || s?.value)]);
    return reply({ photo, background });
  } catch { return reply({ error: "Não foi possível carregar as fotos." }, 503); }
});
