import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { MAX_PHOTO_SIZE, photoExtension } from "./validation.ts";

// Public capability endpoint: an unguessable draft token authorizes one attachment.
Deno.serve(async (req) => {
  const reply = (body: object, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Método não permitido." }, 405);
  if (Number(req.headers.get("content-length")) > MAX_PHOTO_SIZE + 16384) return reply({ error: "A foto deve ter até 5 MB." }, 413);
  try {
    const body = await req.formData();
    const id = body.get("lead_id");
    const token = body.get("upload_token");
    const file = body.get("photo");
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (typeof id !== "string" || !uuid.test(id) || typeof token !== "string" || !uuid.test(token) || !(file instanceof File)) return reply({ error: "Foto inválida." }, 400);
    if (!file.size || file.size > MAX_PHOTO_SIZE) return reply({ error: "A foto deve ter até 5 MB." }, 400);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const extension = photoExtension(bytes);
    if (!extension) return reply({ error: "Envie uma foto JPG, PNG ou WebP." }, 400);
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) return reply({ error: "Serviço indisponível." }, 503);
    const client = createClient(url, key, { auth: { persistSession: false } });
    const { data: lead, error } = await client.from("leads").select("id,facade_photo_path").eq("id", id).eq("photo_upload_token", token).eq("status", "digitando").gt("created_at", new Date(Date.now() - 24 * 3600000).toISOString()).maybeSingle();
    if (error || !lead) return reply({ error: "Cadastro indisponível. Reabra o cadastro e tente novamente." }, 403);
    if (lead.facade_photo_path) return reply({ path: lead.facade_photo_path });
    const path = `${id}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await client.storage.from("lead-photos").upload(path, bytes, { contentType: extension === "jpg" ? "image/jpeg" : `image/${extension}`, upsert: false });
    if (uploadError) return reply({ error: "Não foi possível enviar a foto. Tente novamente." }, 503);
    const { data: updated, error: updateError } = await client.from("leads").update({ facade_photo_path: path }).eq("id", id).eq("photo_upload_token", token).eq("status", "digitando").is("facade_photo_path", null).select("id").maybeSingle();
    if (updateError || !updated) {
      await client.storage.from("lead-photos").remove([path]);
      return reply({ error: "Não foi possível anexar a foto. Tente novamente." }, 409);
    }
    return reply({ path });
  } catch {
    return reply({ error: "Não foi possível enviar a foto. Tente novamente." }, 400);
  }
});