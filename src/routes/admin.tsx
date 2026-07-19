import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { getCustomerPanelUrl, getPublicOrigin, getTenantPublicUrl } from "@/lib/public-url";

type Tenant = {
  id: string;
  code: string;
  name: string;
  phone: string;
  apk_path: string | null;
  apk_version: string | null;
  active: boolean;
  created_at: string;
};

function randomCode(len = 6) {
  const chars = "abcdefghijkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export default function Admin() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<null | { userId: string; email: string }>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // login form
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [loginErr, setLoginErr] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  // dashboard
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // new / edit form
  const [editing, setEditing] = useState<Tenant | null>(null);
  const [fName, setFName] = useState("");
  const [fPhone, setFPhone] = useState("");
  const [fCode, setFCode] = useState("");
  const [fVersion, setFVersion] = useState("");
  const [fApkFile, setFApkFile] = useState<File | null>(null);
  const [fActive, setFActive] = useState(true);
  const [fEmail, setFEmail] = useState("");
  const [fPassword, setFPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [createdInfo, setCreatedInfo] = useState<null | { email: string; password: string; link: string }>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // global default APK for home
  const [defaultApkPath, setDefaultApkPath] = useState<string>("");
  const [defaultApkFile, setDefaultApkFile] = useState<File | null>(null);
  const [savingDefaultApk, setSavingDefaultApk] = useState(false);
  const defaultApkRef = useRef<HTMLInputElement>(null);


  useEffect(() => {
    document.title = "Painel Admin";
    const m = document.createElement("meta");
    m.name = "robots";
    m.content = "noindex,nofollow";
    document.head.appendChild(m);
    return () => m.remove();
  }, []);

  async function loadSessionState() {
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      setSession(null);
      setIsAdmin(false);
      setReady(true);
      return;
    }
    const s = data.session;
    setSession({ userId: s.user.id, email: s.user.email ?? "" });
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", s.user.id);
    setIsAdmin(!!roles?.some((r) => r.role === "admin"));
    setReady(true);
  }

  useEffect(() => {
    loadSessionState();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      loadSessionState();
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function loadTenants() {
    setLoadingList(true);
    const { data, error } = await supabase
      .from("tenants")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) setTenants(data as Tenant[]);
    setLoadingList(false);
  }

  async function loadDefaultApk() {
    const { data } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "default_apk_path")
      .maybeSingle();
    setDefaultApkPath(data?.value ?? "");
  }

  async function saveDefaultApk(e: React.FormEvent) {
    e.preventDefault();
    if (!defaultApkFile) return;
    setSavingDefaultApk(true);
    setErr(null);
    setMsg(null);
    try {
      const cleanName = defaultApkFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `_home/${Date.now()}_${cleanName}`;
      const { error: upErr } = await supabase.storage
        .from("apks")
        .upload(path, defaultApkFile, { upsert: false, contentType: "application/vnd.android.package-archive" });
      if (upErr) throw upErr;
      const { error } = await supabase
        .from("site_settings")
        .update({ value: path })
        .eq("key", "default_apk_path");
      if (error) throw error;
      setDefaultApkFile(null);
      if (defaultApkRef.current) defaultApkRef.current.value = "";
      await loadDefaultApk();
      setMsg("APK padrão da home atualizado.");
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setSavingDefaultApk(false);
    }
  }


  useEffect(() => {
    if (!isAdmin) return;
    loadTenants();
    loadDefaultApk();

    const channel = supabase
      .channel("tenants-admin")
      .on("postgres_changes", { event: "*", schema: "public", table: "tenants" }, () => {
        loadTenants();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAdmin]);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setLoginErr(null);
    setLoginLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/admin" },
        });
        if (error) throw error;
        const { error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
        if (signInErr) throw signInErr;
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      setPassword("");
    } catch (e2) {
      const m2 = (e2 as Error).message || "";
      if (/invalid login credentials/i.test(m2)) setLoginErr("Email ou senha incorretos.");
      else if (/already registered/i.test(m2)) setLoginErr("Este email já existe. Use Entrar.");
      else setLoginErr(m2 || "Erro ao entrar.");
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  function resetForm() {
    setEditing(null);
    setFName("");
    setFPhone("");
    setFCode("");
    setFVersion("");
    setFApkFile(null);
    setFActive(true);
    setFEmail("");
    setFPassword("");
    if (fileRef.current) fileRef.current.value = "";
  }

  function startEdit(t: Tenant) {
    setEditing(t);
    setFName(t.name);
    setFPhone(t.phone);
    setFCode(t.code);
    setFVersion(t.apk_version ?? "");
    setFActive(t.active);
    setFApkFile(null);
    setFEmail("");
    setFPassword("");
    if (fileRef.current) fileRef.current.value = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveTenant(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setCreatedInfo(null);
    setSaving(true);
    try {
      const digits = fPhone.replace(/\D/g, "");
      if (!fName.trim()) throw new Error("Nome obrigatório.");
      if (digits.length < 7 || digits.length > 15) throw new Error("Telefone inválido (7 a 15 dígitos).");
      const code = (fCode.trim() || randomCode()).toLowerCase().replace(/[^a-z0-9]/g, "");
      if (code.length < 3) throw new Error("Código curto demais.");

      let apkPath: string | null | undefined = undefined;
      if (fApkFile) {
        const cleanName = fApkFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `${code}/${Date.now()}_${cleanName}`;
        const { error: upErr } = await supabase.storage
          .from("apks")
          .upload(path, fApkFile, { upsert: false, contentType: "application/vnd.android.package-archive" });
        if (upErr) throw upErr;
        apkPath = path;
      }

      if (editing) {
        const patch = {
          name: fName.trim(),
          phone: digits,
          code,
          apk_version: fVersion.trim() || null,
          active: fActive,
          ...(apkPath !== undefined ? { apk_path: apkPath } : {}),
        };
        const { error } = await supabase.from("tenants").update(patch).eq("id", editing.id);
        if (error) throw error;
        const link = getTenantPublicUrl(code);
        setCreatedInfo({ email: "—", password: "—", link });
        setMsg(`Usuário atualizado. Link público: ${link}`);
      } else {
        // Creating a tenant requires creating an auth user for them — done via edge function
        if (!fEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fEmail.trim())) {
          throw new Error("Email do cliente inválido.");
        }
        if (fPassword.length < 6) throw new Error("Senha deve ter no mínimo 6 caracteres.");

        const { data, error } = await supabase.functions.invoke("admin-create-tenant-user", {
          body: {
            email: fEmail.trim().toLowerCase(),
            password: fPassword,
            name: fName.trim(),
            phone: digits,
            code,
            apk_version: fVersion.trim() || null,
            apk_path: apkPath ?? null,
            active: fActive,
          },
        });
        if (error) throw new Error(error.message);
        if (data && (data as { error?: string }).error) throw new Error((data as { error: string }).error);

        const link = getTenantPublicUrl(code);
        setCreatedInfo({ email: fEmail.trim().toLowerCase(), password: fPassword, link });
        setMsg(`Usuário criado com sucesso.`);
      }
      resetForm();
      await loadTenants();
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setSaving(false);
    }
  }


  async function removeTenant(t: Tenant) {
    if (!confirm(`Excluir "${t.name}"? Esta ação não pode ser desfeita.`)) return;
    setErr(null);
    setMsg(null);
    const { error } = await supabase.from("tenants").delete().eq("id", t.id);
    if (error) {
      setErr(error.message);
    } else {
      setMsg("Usuário excluído.");
      await loadTenants();
    }
  }

  async function toggleActive(t: Tenant) {
    const { error } = await supabase.from("tenants").update({ active: !t.active }).eq("id", t.id);
    if (error) setErr(error.message);
    else loadTenants();
  }

  function copyLink(code: string) {
    const url = getTenantPublicUrl(code);
    navigator.clipboard?.writeText(url);
    setMsg(`Link copiado: ${url}`);
  }

  const baseOrigin = useMemo(() => getPublicOrigin(), []);
  const customerPanelUrl = useMemo(() => getCustomerPanelUrl(), []);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50">
        <p className="text-sm text-neutral-500">Carregando…</p>
      </div>
    );
  }

  // Not signed in
  if (!session) {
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
          <div className="mt-4 flex gap-2 text-xs font-black uppercase tracking-wider">
            <button
              onClick={() => setMode("signin")}
              className={`flex-1 rounded-lg py-2 ${mode === "signin" ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-600"}`}
            >
              Entrar
            </button>
            <button
              onClick={() => setMode("signup")}
              className={`flex-1 rounded-lg py-2 ${mode === "signup" ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-600"}`}
            >
              Cadastrar
            </button>
          </div>
          <form onSubmit={handleAuth} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 outline-none focus:border-neutral-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700">Senha</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 outline-none focus:border-neutral-900"
              />
            </div>
            {loginErr && <p className="text-sm text-red-600">{loginErr}</p>}
            <button
              disabled={loginLoading}
              className="w-full rounded-lg bg-neutral-900 py-2.5 text-sm font-black uppercase tracking-wider text-white disabled:opacity-60"
            >
              {loginLoading ? "Aguarde..." : mode === "signup" ? "Criar conta admin" : "Entrar"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Signed in but not admin
  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
        <div className="max-w-md rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-xl font-black text-neutral-900">Sem permissão</h1>
          <p className="mt-2 text-sm text-neutral-600">
            A conta <b>{session.email}</b> não tem acesso administrativo.
          </p>
          <button
            onClick={handleLogout}
            className="mt-4 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white"
          >
            Sair
          </button>
        </div>
      </div>
    );
  }

  // Admin dashboard
  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-lg font-black text-neutral-900">Painel Admin</h1>
            <p className="text-xs text-neutral-500">{session.email}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => navigate({ to: "/" })}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-700"
            >
              Site
            </button>
            <button
              onClick={handleLogout}
              className="rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {msg && (
          <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
            {msg}
          </div>
        )}
        {err && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
            {err}
          </div>
        )}
        {createdInfo && (
          <div className="mb-4 rounded-lg border-2 border-blue-300 bg-blue-50 p-4">
            <p className="text-sm font-black uppercase tracking-wider text-blue-900">Credenciais do novo usuário</p>
            <p className="mt-2 text-sm text-neutral-800">Envie estes dados para o cliente. Ele acessa em <b>{customerPanelUrl}</b>.</p>
            <div className="mt-3 space-y-1 rounded-lg border border-blue-200 bg-white p-3 font-mono text-xs">
              <p><b>Email:</b> {createdInfo.email}</p>
              <p><b>Senha:</b> {createdInfo.password}</p>
              <p><b>Link público:</b> {createdInfo.link}</p>
              <p><b>Login do cliente:</b> {customerPanelUrl}</p>
            </div>
            <button onClick={() => setCreatedInfo(null)} className="mt-3 text-xs font-semibold text-blue-700 underline">Fechar</button>
          </div>
        )}

        {/* Global APK for home */}
        <section className="mb-6 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-black text-neutral-900">APK padrão da home</h2>
          <p className="mt-1 text-xs text-neutral-500">Usado no botão "Baixar App" da página inicial (/). Cada usuário /u/código continua com o APK próprio.</p>
          {defaultApkPath ? (
            <p className="mt-2 text-xs text-neutral-700">Atual: <span className="font-mono">{defaultApkPath.split("/").pop()}</span></p>
          ) : (
            <p className="mt-2 text-xs text-neutral-400">Nenhum APK configurado ainda.</p>
          )}
          <form onSubmit={saveDefaultApk} className="mt-3 flex flex-wrap items-center gap-3">
            <input
              ref={defaultApkRef}
              type="file"
              accept=".apk,application/vnd.android.package-archive"
              onChange={(e) => setDefaultApkFile(e.target.files?.[0] ?? null)}
              className="rounded-lg border border-neutral-300 px-3 py-2 text-sm file:mr-3 file:rounded file:border-0 file:bg-neutral-900 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"
            />
            <button
              disabled={!defaultApkFile || savingDefaultApk}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-black uppercase tracking-wider text-white disabled:opacity-50"
            >
              {savingDefaultApk ? "Enviando..." : "Salvar APK padrão"}
            </button>
          </form>
        </section>

        {/* Create/Edit form */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-black text-neutral-900">
              {editing ? `Editando: ${editing.name}` : "Criar novo usuário"}
            </h2>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-neutral-500 hover:text-neutral-900"
              >
                Cancelar edição
              </button>
            )}
          </div>

          <form onSubmit={saveTenant} className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-neutral-700">Nome</label>
              <input
                required
                value={fName}
                onChange={(e) => setFName(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 outline-none focus:border-neutral-900"
                placeholder="Ex: Distribuidora Zona Sul"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700">
                Telefone WhatsApp (com DDI, só dígitos)
              </label>
              <input
                required
                inputMode="numeric"
                value={fPhone}
                onChange={(e) => setFPhone(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 font-mono outline-none focus:border-neutral-900"
                placeholder="5583991296874"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700">
                Código do link (opcional — gera automático)
              </label>
              <div className="flex items-stretch">
                <span className="inline-flex items-center rounded-l-lg border border-r-0 border-neutral-300 bg-neutral-50 px-3 text-xs text-neutral-500">
                  {baseOrigin}/u/
                </span>
                <input
                  value={fCode}
                  onChange={(e) => setFCode(e.target.value)}
                  className="w-full rounded-r-lg border border-neutral-300 px-3 py-2 font-mono outline-none focus:border-neutral-900"
                  placeholder="auto"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700">
                APK (arquivo .apk)
              </label>
              <input
                ref={fileRef}
                type="file"
                accept=".apk,application/vnd.android.package-archive"
                onChange={(e) => setFApkFile(e.target.files?.[0] ?? null)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm file:mr-3 file:rounded file:border-0 file:bg-neutral-900 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"
              />
              {editing?.apk_path && !fApkFile && (
                <p className="mt-1 text-xs text-neutral-500">
                  Atual: {editing.apk_path.split("/").pop()} (selecione outro para substituir)
                </p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700">
                Versão do APK (opcional)
              </label>
              <input
                value={fVersion}
                onChange={(e) => setFVersion(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 outline-none focus:border-neutral-900"
                placeholder="1.0.0"
              />
            </div>
            {!editing && (
              <>
                <div className="sm:col-span-2 mt-2 rounded-lg border border-blue-200 bg-blue-50 p-3">
                  <p className="text-xs font-black uppercase tracking-wider text-blue-900">Conta de login do cliente</p>
                  <p className="mt-1 text-xs text-blue-800">Cria uma conta para o cliente acessar o próprio painel em <b>/painel</b> e editar telefone e APK.</p>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">Email do cliente</label>
                  <input
                    required
                    type="email"
                    value={fEmail}
                    onChange={(e) => setFEmail(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 outline-none focus:border-neutral-900"
                    placeholder="cliente@email.com"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">Senha inicial (mín. 6)</label>
                  <input
                    required
                    minLength={6}
                    type="text"
                    value={fPassword}
                    onChange={(e) => setFPassword(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 font-mono outline-none focus:border-neutral-900"
                    placeholder="ex: cliente123"
                  />
                </div>
              </>
            )}
            <div className="flex items-center gap-2 sm:col-span-2">
              <input
                id="active"
                type="checkbox"
                checked={fActive}
                onChange={(e) => setFActive(e.target.checked)}
                className="h-4 w-4"
              />
              <label htmlFor="active" className="text-sm text-neutral-700">
                Ativo (link acessível ao público)
              </label>
            </div>

            <div className="sm:col-span-2 flex gap-2">
              <button
                disabled={saving}
                className="rounded-lg bg-neutral-900 px-6 py-2.5 text-sm font-black uppercase tracking-wider text-white disabled:opacity-60"
              >
                {saving ? "Salvando..." : editing ? "Salvar alterações" : "Criar usuário"}
              </button>
              {editing && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-neutral-300 px-4 text-sm font-semibold text-neutral-700"
                >
                  Novo em vez disso
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Users list */}
        <section className="mt-8 rounded-2xl border border-neutral-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
            <h2 className="text-base font-black text-neutral-900">Usuários ({tenants.length})</h2>
            <button
              onClick={loadTenants}
              className="text-xs font-semibold text-neutral-500 hover:text-neutral-900"
            >
              Atualizar
            </button>
          </div>
          {loadingList ? (
            <p className="p-6 text-sm text-neutral-500">Carregando…</p>
          ) : tenants.length === 0 ? (
            <p className="p-6 text-sm text-neutral-500">Nenhum usuário criado ainda.</p>
          ) : (
            <ul className="divide-y divide-neutral-200">
              {tenants.map((t) => {
                const link = getTenantPublicUrl(t.code);
                return (
                  <li key={t.id} className="grid gap-3 px-6 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-neutral-900">{t.name}</p>
                        {!t.active && (
                          <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-neutral-600">
                            Inativo
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 font-mono text-xs text-neutral-500">{link}</p>
                      <p className="mt-0.5 text-xs text-neutral-500">
                        WhatsApp: {t.phone} · APK:{" "}
                        {t.apk_path ? (
                          <span className="text-neutral-700">
                            {t.apk_path.split("/").pop()}
                            {t.apk_version ? ` (v${t.apk_version})` : ""}
                          </span>
                        ) : (
                          <span className="text-neutral-400">nenhum</span>
                        )}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => copyLink(t.code)}
                        className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                      >
                        Copiar link
                      </button>
                      <a
                        href={link}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                      >
                        Abrir
                      </a>
                      <button
                        onClick={() => toggleActive(t)}
                        className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                      >
                        {t.active ? "Desativar" : "Ativar"}
                      </button>
                      <button
                        onClick={() => startEdit(t)}
                        className="rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => removeTenant(t)}
                        className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Excluir
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
