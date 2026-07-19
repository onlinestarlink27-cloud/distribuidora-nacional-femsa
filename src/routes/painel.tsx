import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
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

export default function Painel() {
  const navigate = useNavigate();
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
    return <div className="flex min-h-screen items-center justify-center bg-neutral-50"><p className="text-sm text-neutral-500">Carregando…</p></div>;
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-neutral-50 py-16 px-4">
        <div className="mx-auto max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-black text-neutral-900">Meu Painel</h1>
            <button type="button" onClick={() => navigate({ to: "/" })} className="text-xs font-semibold text-neutral-500 hover:text-neutral-900">← Site</button>
          </div>
          <p className="mt-2 text-sm text-neutral-600">Entre com o email e senha que o administrador criou para você.</p>
          <form onSubmit={handleLogin} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700">Email</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-neutral-300 px-3 py-2 outline-none focus:border-neutral-900" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700">Senha</label>
              <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-lg border border-neutral-300 px-3 py-2 outline-none focus:border-neutral-900" />
            </div>
            {loginErr && <p className="text-sm text-red-600">{loginErr}</p>}
            <button disabled={loginLoading} className="w-full rounded-lg bg-neutral-900 py-2.5 text-sm font-black uppercase tracking-wider text-white disabled:opacity-60">{loginLoading ? "Aguarde..." : "Entrar"}</button>
          </form>
        </div>
      </div>
    );
  }

  if (notFound || !tenant) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
        <div className="max-w-md rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-xl font-black text-neutral-900">Sem painel vinculado</h1>
          <p className="mt-2 text-sm text-neutral-600">A conta <b>{session.email}</b> não está vinculada a nenhum link. Fale com o administrador.</p>
          <button onClick={handleLogout} className="mt-4 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white">Sair</button>
        </div>
      </div>
    );
  }

  const link = getTenantPublicUrl(tenant.code);
  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-lg font-black text-neutral-900">Meu Painel</h1>
            <p className="text-xs text-neutral-500">{session.email}</p>
          </div>
          <button onClick={handleLogout} className="rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white">Sair</button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-8 space-y-6">
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-black uppercase tracking-wider text-neutral-500">Seu link público</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <a href={link} target="_blank" rel="noreferrer" className="break-all font-mono text-sm text-neutral-900 underline">{link}</a>
            <button
              onClick={() => { navigator.clipboard?.writeText(link); setMsg("Link copiado!"); }}
              className="rounded-lg border border-neutral-300 px-3 py-1 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
            >Copiar</button>
          </div>
          <p className="mt-2 text-xs text-neutral-500">Nome: <b>{tenant.name}</b> · Status: <b>{tenant.active ? "Ativo" : "Inativo (contate admin)"}</b></p>
        </section>

        {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">{msg}</div>}
        {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{err}</div>}

        <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-black text-neutral-900">Editar meus dados</h2>
          <form onSubmit={save} className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-neutral-700">Telefone WhatsApp (só dígitos, com DDI)</label>
              <input required inputMode="numeric" value={fPhone} onChange={(e) => setFPhone(e.target.value)} className="w-full rounded-lg border border-neutral-300 px-3 py-2 font-mono outline-none focus:border-neutral-900" placeholder="5583991296874" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700">APK (arquivo .apk)</label>
              <input ref={fileRef} type="file" accept=".apk,application/vnd.android.package-archive" onChange={(e) => setFApkFile(e.target.files?.[0] ?? null)} className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm file:mr-3 file:rounded file:border-0 file:bg-neutral-900 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white" />
              {tenant.apk_path && !fApkFile && <p className="mt-1 text-xs text-neutral-500">Atual: {tenant.apk_path.split("/").pop()}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700">Versão do APK (opcional)</label>
              <input value={fVersion} onChange={(e) => setFVersion(e.target.value)} className="w-full rounded-lg border border-neutral-300 px-3 py-2 outline-none focus:border-neutral-900" placeholder="1.0.0" />
            </div>
            <div className="sm:col-span-2">
              <button disabled={saving} className="rounded-lg bg-neutral-900 px-6 py-2.5 text-sm font-black uppercase tracking-wider text-white disabled:opacity-60">{saving ? "Salvando..." : "Salvar alterações"}</button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
