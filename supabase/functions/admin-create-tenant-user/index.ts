import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) {
      return json({ error: "Missing bearer token" }, 401);
    }
    const jwt = authHeader.slice(7);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify caller identity + admin role using service client
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    const { data: userData, error: userErr } = await admin.auth.getUser(jwt);
    if (userErr || !userData.user) return json({ error: "Invalid session" }, 401);

    const { data: roles } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", userData.user.id);
    const isAdmin = !!roles?.some((r: { role: string }) => r.role === "admin");
    if (!isAdmin) return json({ error: "Not authorized" }, 403);

    const body = await req.json().catch(() => ({}));
    const {
      email,
      password,
      name,
      phone,
      code,
      apk_version,
      apk_path,
      active,
    } = body ?? {};

    if (
      typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof password !== "string" || password.length < 6 ||
      typeof name !== "string" || !name.trim() ||
      typeof phone !== "string" || phone.replace(/\D/g, "").length < 7 ||
      typeof code !== "string" || !/^[a-z0-9]{3,32}$/.test(code)
    ) {
      return json({ error: "Dados inválidos (email, senha ≥6, nome, telefone, código)" }, 400);
    }

    // Create auth user (email confirmed so client can log in immediately)
    const { data: created, error: cErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (cErr || !created.user) {
      const msg = cErr?.message ?? "Erro ao criar conta";
      return json({ error: /already/i.test(msg) ? "Este email já está em uso." : msg }, 400);
    }

    const ownerId = created.user.id;

    const { data: tenant, error: tErr } = await admin
      .from("tenants")
      .insert({
        name: name.trim(),
        phone: phone.replace(/\D/g, ""),
        code,
        apk_version: apk_version || null,
        apk_path: apk_path || null,
        active: active !== false,
        owner_user_id: ownerId,
      })
      .select()
      .single();

    if (tErr) {
      // rollback the auth user
      await admin.auth.admin.deleteUser(ownerId);
      return json({ error: tErr.message }, 400);
    }

    return json({ tenant, user: { id: ownerId, email } }, 200);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});

function json(data: unknown, status: number) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
