import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { PanelThemeSwitch, usePanelTheme } from "@/components/panel-theme";
import { getTenantPublicUrl } from "@/lib/public-url";

type Tenant = {
  id: string;
  code: string;
  name: string;
  phone: string;
  apk_path: string | null;
  apk_version: string | null;
  active: boolean;
};

function Blobs() {
  return (
    <>
      <div className="panel-blob b1" />
      <div className="panel-blob b2" />
      <div className="panel-blob b3" />
    </>
  );
}

export default function Painel() {
  const navigate = useNavigate();
  const { theme, setTheme, themeClass } = usePanelTheme();
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<null | { userId: string; email: string }>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginErr, setLoginErr] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  const [fPhone, setFPhone] = useState("");
  const [fVersion, setFVersion] = useState("");
  const [fApkFile, setFApkFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.title = "Meu Painel";
    const m = document.createElement("meta");
    m.name = "robots";
    m.content = "noindex,nofollow";
    document.head.appendChild(m);
    return () => m.remove();
  }, []);

  async function load() {
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      setSession(null);
      setTenant(null);
      setReady(true);
      return;
    }
    setSession({ userId: data.session.user.id, email: data.session.user.email ?? "" });
    const { data: rows } = await supabase
      .from("tenants")
      .select("*")
      .eq("owner_user_id", data.session.user.id)
      .maybeSingle();
    if (!rows) {
      setNotFound(true);
      setTenant(null);
    } else {
      setNotFound(false);
      setTenant(rows as Tenant);
      setFPhone((rows as Tenant).phone);
      setFVersion((rows as Tenant).apk_version ?? "");
    }
    setReady(true);
  }

  useEffect(() => {
    load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => load());
    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginErr(null);
    setLoginLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setLoginErr(/invalid login credentials/i.test(error.message) ? "Email ou senha incorretos." : error.message);
    } else {
      setPassword("");
    }
    setLoginLoading(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!tenant) return;
    setErr(null);
    setMsg(null);
    setSaving(true);
    try {
      const digits = fPhone.replace(/\D/g, "");
      if (digits.length < 7 || digits.length > 15) throw new Error("Telefone inválido (7 a 15 dígitos).");

      let apkPath: string | undefined;
      if (fApkFile) {
        const cleanName = fApkFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `tenants/${tenant.id}/${Date.now()}_${cleanName}`;
        const { error: upErr } = await supabase.storage
          .from("apks")
          .upload(path, fApkFile, { upsert: false, contentType: "application/vnd.android.package-archive" });
        if (upErr) throw upErr;
        apkPath = path;
      }

      const { error } = await supabase
        .from("tenants")
        .update({
          phone: digits,
          apk_version: fVersion.trim() || null,
          ...(apkPath ? { apk_path: apkPath } : {}),
        })
        .eq("id", tenant.id);
      if (error) throw error;

      const link = getTenantPublicUrl(tenant.code);
      setMsg(`Dados atualizados! Seu link público: ${link}`);
      setFApkFile(null);
      if (fileRef.current) fileRef.current.value = "";
      await load();
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (!ready) {
    return (
      <div className={`panel-dark ${themeClass} flex items-center justify-center`}>
        <Blobs />
        <p className="panel-muted text-sm">Carregando…</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className={`panel-dark ${themeClass} px-4 py-16`}>
        <Blobs />
        <div className="panel-card accent-violet panel-in mx-auto max-w-md">
          <div className="flex items-center justify-between">
            <h1 className="panel-title text-2xl">Meu Painel</h1>
            <div className="flex items-center gap-2">
              <PanelThemeSwitch theme={theme} onChange={setTheme} />
              <button type="button" onClick={() => navigate({ to: "/" })} className="panel-btn-ghost">
                ← Site
              </button>
            </div>
          </div>
          <p className="panel-muted mt-2 text-sm">Entre com o email e senha que o administrador criou para você.</p>
          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="panel-label">Email</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="panel-input" />
            </div>
            <div>
              <label className="panel-label">Senha</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="panel-input"
              />
            </div>
            {loginErr && <div className="panel-alert bad">{loginErr}</div>}
            <button disabled={loginLoading} className="panel-btn w-full">
              {loginLoading ? "Aguarde..." : "Entrar"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (notFound || !tenant) {
    return (
      <div className={`panel-dark ${themeClass} flex items-center justify-center px-4`}>
        <Blobs />
        <div className="panel-card accent-amber panel-in max-w-md text-center">
          <h1 className="panel-title text-2xl">Sem painel vinculado</h1>
          <p className="panel-muted mt-2 text-sm">
            A conta <b className="text-zinc-100">{session.email}</b> não está vinculada a nenhum link. Fale com o
            administrador.
          </p>
          <button onClick={handleLogout} className="panel-btn mt-5">
            Sair
          </button>
        </div>
      </div>
    );
  }

  const link = getTenantPublicUrl(tenant.code);
  return (
    <div className={`panel-dark ${themeClass}`}>
      <Blobs />
      <header className="sticky top-0 z-30 border-b border-white/10 bg-black/50 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-violet-700 text-lg font-black text-white shadow-lg shadow-violet-900/50">
              {tenant.name.charAt(0).toUpperCase()}
            </span>
            <div>
              <h1 className="panel-title text-lg leading-none">Meu Painel</h1>
              <p className="panel-muted mt-1 text-[11px]">{session.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <PanelThemeSwitch theme={theme} onChange={setTheme} />
            <button onClick={handleLogout} className="panel-btn-ghost danger">
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-5 py-8">
        <section className="panel-card accent-emerald panel-in">
          <div className="flex items-start justify-between gap-3">
            <p className="panel-label mb-0">Seu link público</p>
            <span className={`panel-badge ${tenant.active ? "on" : "off"}`}>
              {tenant.active ? "Ativo" : "Inativo"}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <a
              href={link}
              target="_blank"
              rel="noreferrer"
              className="break-all font-mono text-sm text-emerald-300 underline decoration-emerald-500/40 underline-offset-4"
            >
              {link}
            </a>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(link);
                setMsg("Link copiado!");
              }}
              className="panel-btn-ghost"
            >
              Copiar
            </button>
          </div>
          <p className="panel-muted mt-3 text-xs">
            Empresa: <b className="text-zinc-200">{tenant.name}</b>
          </p>
        </section>

        {msg && <div className="panel-alert ok">{msg}</div>}
        {err && <div className="panel-alert bad">{err}</div>}

        <section className="panel-card accent-red panel-in">
          <h2 className="panel-title text-lg">Editar meus dados</h2>
          <p className="panel-muted mt-1 text-xs">Atualize seu WhatsApp e o APK que seus clientes vão baixar.</p>
          <form onSubmit={save} className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="panel-label">Telefone WhatsApp (só dígitos, com DDI)</label>
              <input
                required
                inputMode="numeric"
                value={fPhone}
                onChange={(e) => setFPhone(e.target.value)}
                className="panel-input font-mono"
                placeholder="5583991296874"
              />
            </div>
            <div>
              <label className="panel-label">APK (arquivo .apk)</label>
              <input
                ref={fileRef}
                type="file"
                accept=".apk,application/vnd.android.package-archive"
                onChange={(e) => setFApkFile(e.target.files?.[0] ?? null)}
                className="panel-input"
              />
              {tenant.apk_path && !fApkFile && (
                <p className="panel-muted mt-1 text-xs">Atual: {tenant.apk_path.split("/").pop()}</p>
              )}
            </div>
            <div>
              <label className="panel-label">Versão do APK (opcional)</label>
              <input
                value={fVersion}
                onChange={(e) => setFVersion(e.target.value)}
                className="panel-input"
                placeholder="1.0.0"
              />
            </div>
            <div className="sm:col-span-2">
              <button disabled={saving} className="panel-btn">
                {saving ? "Salvando..." : "Salvar alterações"}
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
