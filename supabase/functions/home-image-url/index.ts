import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { selectedHomePath } from "./selected-path.ts";

// Public endpoint: accepts no file path and signs only the admin-selected photo.
Deno.serve(async (req) => {
  const reply = (body: object, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Método não permitido." }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) return reply({ error: "Serviço indisponível." }, 503);
    const client = createClient(url, key, { auth: { persistSession: false } });
    const { data, error } = await client.from("site_settings").select("value").eq("key", "home_image").maybeSingle();
    if (error) return reply({ error: "Não foi possível consultar a foto." }, 503);
    const value = data?.value ?? "";
    if (!value.startsWith("storage:")) return reply({ url: "", value });
    const path = selectedHomePath(value);
    if (!path) return reply({ error: "Foto inválida." }, 400);
    const signed = await client.storage.from("home-images").createSignedUrl(path, 3600);
    if (signed.error) return reply({ error: "Não foi possível carregar a foto." }, 503);
    return reply({ url: signed.data.signedUrl, value });
  } catch {
    return reply({ error: "Não foi possível carregar a foto." }, 503);
  }
});