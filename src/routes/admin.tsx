import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

// Static admin identity — the real secret is the password, stored in Supabase Auth.
// First login bootstraps the account (auto-confirm email is enabled).
const ADMIN_EMAIL = "admin@distribuidora.local";

export default function Admin() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Set page title / noindex
  useEffect(() => {
    document.title = "Painel Admin";
    const m = document.createElement("meta");
    m.name = "robots";
    m.content = "noindex,nofollow";
    document.head.appendChild(m);
    return () => {
      m.remove();
    };
  }, []);

  // Check current session + load current phone
  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      const isAuthed = !!data.session;
      setAuthed(isAuthed);
      const { data: rows } = await supabase
        .from("site_settings")
        .select("key,value")
        .in("key", ["whatsapp_phone", "whatsapp_phone_intl"]);
      const map = new Map((rows ?? []).map((r) => [r.key, r.value]));
      setPhone(map.get("whatsapp_phone") || map.get("whatsapp_phone_intl") || "5583991296874");
      setReady(true);
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setAuthed(!!session);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function onLogin(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setLoading(true);
    try {
      // Try sign-in first
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: ADMIN_EMAIL,
        password,
      });
      if (signInErr) {
        // Bootstrap: first-ever login creates the admin account
        const { error: signUpErr } = await supabase.auth.signUp({
          email: ADMIN_EMAIL,
          password,
        });
        if (signUpErr) {
          setErr("Senha incorreta");
          return;
        }
        // Ensure we have a session after signUp (in case auto-confirm inserts one)
        const { data: after } = await supabase.auth.getSession();
        if (!after.session) {
          const { error: retryErr } = await supabase.auth.signInWithPassword({
            email: ADMIN_EMAIL,
            password,
          });
          if (retryErr) {
            setErr("Não foi possível entrar. Tente novamente.");
            return;
          }
        }
      }
      setPassword("");
      setAuthed(true);
    } catch (error) {
      setErr((error as Error).message || "Erro ao entrar");
    } finally {
      setLoading(false);
    }
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setLoading(true);
    try {
      const digits = phone.replace(/\D/g, "");
      if (digits.length < 7 || digits.length > 15) {
        setErr("Número inválido (7 a 15 dígitos)");
        return;
      }
      const now = new Date().toISOString();
      const { error } = await supabase
        .from("site_settings")
        .upsert(
          [
            { key: "whatsapp_phone", value: digits, updated_at: now },
            { key: "whatsapp_phone_intl", value: "", updated_at: now },
          ],
          { onConflict: "key" },
        );
      if (error) throw error;
      setPhone(digits);
      setMsg(`Salvo. Número ativo: ${digits}`);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function onLogout() {
    await supabase.auth.signOut();
    setAuthed(false);
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <p className="text-sm text-neutral-500">Carregando…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 py-16 px-4">
      <div className="mx-auto max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-black text-neutral-900">Painel Admin</h1>
          <button
            type="button"
            onClick={() => navigate({ to: "/" })}
            className="text-xs font-semibold text-neutral-500 hover:text-neutral-900"
          >
            ← Voltar ao site
          </button>
        </div>
        <p className="mt-1 text-sm text-neutral-500">Alterar número do WhatsApp do site.</p>

        {!authed ? (
          <form onSubmit={onLogin} className="mt-6 space-y-3">
            <label className="block text-sm font-semibold text-neutral-700">Senha</label>
            <input
              type="password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 outline-none focus:border-neutral-900"
              minLength={6}
              required
            />
            <p className="text-xs text-neutral-500">
              Primeiro acesso: a senha que você digitar será cadastrada como a senha do admin.
            </p>
            {err && <p className="text-sm text-red-600">{err}</p>}
            <button
              disabled={loading}
              className="w-full rounded-lg bg-neutral-900 py-2.5 text-sm font-black uppercase tracking-wider text-white disabled:opacity-60"
            >
              {loading ? "Entrando..." : "Entrar"}
            </button>
          </form>
        ) : (
          <form onSubmit={onSave} className="mt-6 space-y-3">
            <label className="block text-sm font-semibold text-neutral-700">
              Número do WhatsApp (com DDI, só dígitos)
            </label>
            <input
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="5583991296874"
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 font-mono outline-none focus:border-neutral-900"
            />
            <p className="text-xs text-neutral-500">
              Brasil: 55 + DDD + número (ex: 5583991296874). Colômbia: 57 + número (ex: 573002943839).
              Este é o número que aparece em todos os botões do site.
            </p>
            {msg && <p className="text-sm text-green-700">{msg}</p>}
            {err && <p className="text-sm text-red-600">{err}</p>}
            <div className="flex gap-2 pt-2">
              <button
                disabled={loading}
                className="flex-1 rounded-lg bg-neutral-900 py-2.5 text-sm font-black uppercase tracking-wider text-white disabled:opacity-60"
              >
                {loading ? "Salvando..." : "Salvar"}
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="rounded-lg border border-neutral-300 px-4 text-sm font-semibold text-neutral-700"
              >
                Sair
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}