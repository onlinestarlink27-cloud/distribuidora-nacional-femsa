import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { getCustomerPanelUrl, getPublicOrigin, getTenantPublicUrl } from "@/lib/public-url";
import LeadsMonitor from "@/components/leads-monitor";
import ProductsManager from "@/components/products-manager";
import StorePaymentsManager from "@/components/store-payments-manager";
import { Button } from "@/components/ui/button";
import StoreCodesManager from "@/components/store-codes-manager";
import ComodatoManager from "@/components/comodato-manager";
import StoreOrdersManager from "@/components/store-orders-manager";
import HomeImageManager from "@/components/home-image-manager";
import { CATALOG_IMAGE_KEY } from "@/lib/home-image";
import catalogBanner from "@/assets/catalog-banner.png.asset.json";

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

const ACCENTS = ["accent-red", "accent-amber", "accent-violet", "accent-emerald", "accent-sky"];

function randomCode(len = 6) {
  const chars = "abcdefghijkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function Blobs() {
  return (
    <>
      <div className="panel-blob b1" />
      <div className="panel-blob b2" />
      <div className="panel-blob b3" />
    </>
  );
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
  const [leadCounts, setLeadCounts] = useState<Record<string, number>>({});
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

  // global home settings (APK padrão + telefone)
  const [defaultApkPath, setDefaultApkPath] = useState<string>("");
  const [defaultApkFile, setDefaultApkFile] = useState<File | null>(null);
  const [savingDefaultApk, setSavingDefaultApk] = useState(false);
  const defaultApkRef = useRef<HTMLInputElement>(null);
  const [homePhone, setHomePhone] = useState<string>("");
  const [savingHomePhone, setSavingHomePhone] = useState(false);
  const [defaultApkUrl, setDefaultApkUrl] = useState<string>("");
  const [savingDefaultApkUrl, setSavingDefaultApkUrl] = useState(false);

  // sidebar view
  type View = "home" | "create" | "monitor" | "users" | "user" | "products" | "codes" | "orders" | "payments" | "photos" | "comodato";
  const [view, setView] = useState<View>("users");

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

  async function loadLeadCounts() {
    const { data, error } = await supabase.from("leads").select("tenant_id");
    if (error) return;
    const counts: Record<string, number> = {};
    for (const l of data ?? []) {
      if (l.tenant_id) {
        counts[l.tenant_id] = (counts[l.tenant_id] || 0) + 1;
      }
    }
    setLeadCounts(counts);
  }

  async function loadDefaultApk() {
    const { data } = await supabase
      .from("site_settings")
      .select("key,value")
      .in("key", ["default_apk_path", "whatsapp_phone", "default_apk_url"]);
    const map = new Map((data ?? []).map((r) => [r.key, r.value]));
    setDefaultApkPath(map.get("default_apk_path") ?? "");
    setHomePhone(map.get("whatsapp_phone") ?? "");
    setDefaultApkUrl(map.get("default_apk_url") ?? "");
  }

  async function saveDefaultApkUrl(e: React.FormEvent) {
    e.preventDefault();
    setSavingDefaultApkUrl(true);
    setErr(null);
    setMsg(null);
    try {
      const url = defaultApkUrl.trim();
      if (url && !/^https?:\/\//i.test(url)) throw new Error("URL inválida (use http:// ou https://).");
      const { error } = await supabase
        .from("site_settings")
        .upsert({ key: "default_apk_url", value: url }, { onConflict: "key" });
      if (error) throw error;
      setMsg(url ? "Link de download salvo. Após o cadastro o cliente vai direto pra ele." : "Link de download removido.");
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setSavingDefaultApkUrl(false);
    }
  }

  async function saveHomePhone(e: React.FormEvent) {
    e.preventDefault();
    setSavingHomePhone(true);
    setErr(null);
    setMsg(null);
    try {
      const digits = homePhone.replace(/\D/g, "");
      if (digits.length < 7 || digits.length > 15) throw new Error("Telefone inválido (7 a 15 dígitos).");
      const { error } = await supabase
        .from("site_settings")
        .upsert({ key: "whatsapp_phone", value: digits }, { onConflict: "key" });
      if (error) throw error;
      setHomePhone(digits);
      setMsg("Telefone da home atualizado.");
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setSavingHomePhone(false);
    }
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
    loadLeadCounts();
    loadDefaultApk();

    const channel = supabase
      .channel("admin-dashboard")
      .on("postgres_changes", { event: "*", schema: "public", table: "tenants" }, () => {
        loadTenants();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "leads" }, () => {
        loadLeadCounts();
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
    setView("user");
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
        if (error) {
          let detail = error.message;
          try {
            const ctx = (error as { context?: Response }).context;
            if (ctx && typeof ctx.json === "function") {
              const b = await ctx.json();
              if (b?.error) detail = b.error;
            }
          } catch { /* ignore */ }
          throw new Error(detail);
        }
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
      <div className={`panel-dark flex items-center justify-center`}>
        <Blobs />
        <p className="panel-muted text-sm">Carregando…</p>
      </div>
    );
  }

  // Not signed in
  if (!session) {
    return (
      <div className={`panel-dark px-4 py-16`}>
        <Blobs />
        <div className="panel-card accent-red panel-in mx-auto max-w-md">
          <div className="flex items-center justify-between">
            <h1 className="panel-title text-2xl">Painel Admin</h1>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => navigate({ to: "/" })} className="panel-btn-ghost">
                ← Site
              </button>
            </div>
          </div>
          <p className="panel-muted mt-2 text-sm">Acesso restrito à administração.</p>
          <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-black/30 p-1">
            <button
              onClick={() => setMode("signin")}
              className={`rounded-lg py-2 text-xs font-black uppercase tracking-wider transition ${mode === "signin" ? "bg-gradient-to-br from-rose-500 to-red-700 text-white shadow-lg shadow-red-900/40" : "panel-muted"}`}
            >
              Entrar
            </button>
            <button
              onClick={() => setMode("signup")}
              className={`rounded-lg py-2 text-xs font-black uppercase tracking-wider transition ${mode === "signup" ? "bg-gradient-to-br from-rose-500 to-red-700 text-white shadow-lg shadow-red-900/40" : "panel-muted"}`}
            >
              Cadastrar
            </button>
          </div>
          <form onSubmit={handleAuth} className="mt-5 space-y-4">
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
      <div className={`panel-dark flex items-center justify-center px-4`}>
        <Blobs />
        <div className="panel-card accent-amber panel-in max-w-md text-center">
          <h1 className="panel-title text-2xl">Sem permissão</h1>
          <p className="panel-muted mt-2 text-sm">
            A conta <b className="text-zinc-100">{session.email}</b> não tem acesso administrativo.
          </p>
          <button onClick={handleLogout} className="panel-btn mt-5">
            Sair
          </button>
        </div>
      </div>
    );
  }

  // Admin dashboard — sidebar layout
  const NavBtn = ({ id, label, count, icon }: { id: View; label: string; count?: number; icon: string }) => (
    <Button
      type="button"
      variant="ghost"
      onClick={() => {
        setView(id);
        if (id === "create") resetForm();
      }}
      className={`panel-nav-btn h-auto justify-start whitespace-normal ${view === id ? "active" : ""}`}
      aria-current={view === id ? "page" : undefined}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ico">
        <path d={icon} />
      </svg>
      <span>{label}</span>
      {typeof count === "number" && <span className="count">{count}</span>}
    </Button>
  );

  const renderCreateForm = (mode: "create" | "edit") => (
    <form onSubmit={saveTenant} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="panel-label">Nome</label>
        <input required value={fName} onChange={(e) => setFName(e.target.value)} className="panel-input" placeholder="Ex: Distribuidora Zona Sul" />
      </div>
      <div>
        <label className="panel-label">Telefone WhatsApp (com DDI)</label>
        <input required inputMode="numeric" value={fPhone} onChange={(e) => setFPhone(e.target.value)} className="panel-input font-mono" placeholder="5583991296874" />
      </div>
      <div>
        <label className="panel-label">Código do link</label>
        <div className="flex items-stretch overflow-hidden rounded-xl border border-white/10 bg-black/35">
          <span className="panel-muted inline-flex items-center whitespace-nowrap px-3 text-[11px]">{baseOrigin}/u/</span>
          <input value={fCode} onChange={(e) => setFCode(e.target.value)} className="panel-input rounded-none border-0 border-l border-white/10 font-mono" placeholder="auto" />
        </div>
      </div>
      <div>
        <label className="panel-label">APK (arquivo .apk)</label>
        <input ref={fileRef} type="file" accept=".apk,application/vnd.android.package-archive" onChange={(e) => setFApkFile(e.target.files?.[0] ?? null)} className="panel-input" />
        {editing?.apk_path && !fApkFile && (
          <p className="panel-muted mt-1 text-xs">Atual: {editing.apk_path.split("/").pop()} (selecione outro para substituir)</p>
        )}
      </div>
      <div>
        <label className="panel-label">Versão do APK (opcional)</label>
        <input value={fVersion} onChange={(e) => setFVersion(e.target.value)} className="panel-input" placeholder="1.0.0" />
      </div>
      {mode === "create" && (
        <>
          <div className="rounded-xl border border-sky-400/25 bg-sky-400/10 p-3 sm:col-span-2">
            <p className="text-[11px] font-black uppercase tracking-wider text-sky-300">Conta de login do cliente</p>
            <p className="mt-1 text-xs text-sky-100/80">Cria uma conta para o cliente acessar <b>/painel</b>.</p>
          </div>
          <div>
            <label className="panel-label">Email do cliente</label>
            <input required type="email" value={fEmail} onChange={(e) => setFEmail(e.target.value)} className="panel-input" placeholder="cliente@email.com" />
          </div>
          <div>
            <label className="panel-label">Senha inicial (mín. 6)</label>
            <input required minLength={6} type="text" value={fPassword} onChange={(e) => setFPassword(e.target.value)} className="panel-input font-mono" placeholder="ex: cliente123" />
          </div>
        </>
      )}
      <div className="flex items-center gap-2 sm:col-span-2">
        <input id="active" type="checkbox" checked={fActive} onChange={(e) => setFActive(e.target.checked)} className="h-4 w-4 accent-red-600" />
        <label htmlFor="active" className="text-sm text-zinc-300">Ativo (link acessível ao público)</label>
      </div>
      <div className="flex gap-2 sm:col-span-2">
        <button disabled={saving} className="panel-btn">
          {saving ? "Salvando..." : mode === "edit" ? "Salvar alterações" : "Criar usuário"}
        </button>
        {mode === "edit" && (
          <button type="button" onClick={() => { resetForm(); setView("users"); }} className="panel-btn-ghost">
            Cancelar
          </button>
        )}
      </div>
    </form>
  );

  return (
    <div className="panel-dark">
      <Blobs />
      <div className="panel-shell">
        <aside className="panel-sidebar">
          <div className="brand">
            <span className="brand-badge">A</span>
            <div>
              <h1 className="panel-title text-base leading-none">Painel Admin</h1>
              <p className="panel-muted mt-1 text-[10px] truncate max-w-[160px]">{session.email}</p>
            </div>
          </div>

          <div className="panel-nav-section">Gestão</div>
          <NavBtn id="photos" label="Fotos dos carrosséis" icon="M3 5h18v14H3zM8 11a2 2 0 100-4 2 2 0 000 4zM21 15l-5-5L5 19" />
          <NavBtn id="products" label="Produtos da loja" icon="M3 3h2l3 12h11l3-9H6M9 21h.01M19 21h.01" />
          <NavBtn id="orders" label="Pedidos dos clientes" icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2M9 14l2 2 4-4" />
          <NavBtn id="payments" label="Pagamentos" icon="M3 5h18v14H3zM3 9h18M7 15h4" />
          <NavBtn id="comodato" label="Validação Comodato" icon="M7 2h10v20H7zM11 18h2M12 6v8M9 11l3 3 3-3" />
          <NavBtn id="codes" label="Códigos de compra" icon="M7 14a5 5 0 1 1 4-4l10 0v4h-3v3h-3v-3h-4" />
          <NavBtn id="create" label="Criar usuário" icon="M12 5v14M5 12h14" />
          <NavBtn id="monitor" label="Monitoramento" icon="M3 12l4-4 4 6 5-9 5 7" />
          <NavBtn id="users" label="Usuários criados" count={tenants.length} icon="M17 21v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />

          <div className="panel-nav-section">Configurações</div>
          <NavBtn id="home" label="Tela inicial" icon="M3 12l9-9 9 9v9a2 2 0 01-2 2h-4v-6H10v6H6a2 2 0 01-2-2z" />

          <div className="mt-auto space-y-2 pt-4">
            <button onClick={() => navigate({ to: "/" })} className="panel-btn-ghost w-full">Ir para o site</button>
            <button onClick={handleLogout} className="panel-btn-ghost danger w-full">Sair</button>
          </div>
        </aside>

        <div className="panel-content">
          <main className="mx-auto max-w-6xl space-y-6 px-5 py-8">
            <header className="panel-command-header panel-in">
              <div className="panel-command-copy">
                <span className="panel-command-kicker"><span className="panel-dot" /> CENTRAL DE OPERAÇÕES</span>
                <h2 className="panel-command-title">Painel de <em>controle</em></h2>
                <p>Gestão da plataforma em tempo real. Acesso administrativo seguro.</p>
              </div>
              <div className="panel-command-stats">
                <div className="panel-command-stat"><span>USUÁRIOS</span><strong>{tenants.length}</strong></div>
                <div className="panel-command-stat"><span>LINKS ATIVOS</span><strong>{tenants.filter((t) => t.active).length}</strong></div>
                <div className="panel-command-stat"><span>CADASTROS</span><strong>{Object.values(leadCounts).reduce((sum, count) => sum + count, 0)}</strong></div>
              </div>
            </header>
            {msg && <div className="panel-alert ok">{msg}</div>}
            {err && <div className="panel-alert bad">{err}</div>}

            {createdInfo && (
              <div className="panel-card accent-sky panel-in">
                <p className="panel-label mb-0">Credenciais do novo usuário</p>
                <p className="panel-muted mt-2 text-sm">Envie estes dados. O cliente acessa em <b className="text-zinc-100">{customerPanelUrl}</b>.</p>
                <div className="mt-3 space-y-1 rounded-xl border border-white/10 bg-black/40 p-3 font-mono text-xs">
                  <p><b className="panel-muted">Email:</b> {createdInfo.email}</p>
                  <p><b className="panel-muted">Senha:</b> {createdInfo.password}</p>
                  <p className="break-all"><b className="panel-muted">Link público:</b> {createdInfo.link}</p>
                  <p className="break-all"><b className="panel-muted">Login do cliente:</b> {customerPanelUrl}</p>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(`Link: ${createdInfo.link}\nPainel: ${customerPanelUrl}\nEmail: ${createdInfo.email}\nSenha: ${createdInfo.password}`);
                      setMsg("Credenciais copiadas!");
                    }}
                    className="panel-btn-ghost"
                  >
                    Copiar tudo
                  </button>
                  <button onClick={() => setCreatedInfo(null)} className="panel-btn-ghost">Fechar</button>
                </div>
              </div>
            )}

            {view === "products" && <ProductsManager />}
            {view === "photos" && (
              <div className="space-y-8">
                <div>
                  <h2 className="panel-title text-xl">1. Fotos do site (página inicial)</h2>
                  <p className="panel-muted mb-3 mt-1 text-sm">Essas fotos aparecem no carrossel da primeira página do site.</p>
                  <HomeImageManager />
                </div>
                <div>
                  <h2 className="panel-title text-xl">2. Fotos do catálogo (loja)</h2>
                  <p className="panel-muted mb-3 mt-1 text-sm">Essas fotos aparecem no carrossel do topo do catálogo da loja.</p>
                  <HomeImageManager galleryKey={CATALOG_IMAGE_KEY} title="Fotos do catálogo" fallback={catalogBanner.url} />
                </div>
              </div>
            )}
            {view === "payments" && <StorePaymentsManager />}
            {view === "comodato" && <ComodatoManager />}
            {view === "codes" && <StoreCodesManager />}
            {view === "orders" && <StoreOrdersManager />}
            {view === "home" && (
              <>
                <section className="panel-card accent-amber panel-in">
                  <h2 className="panel-title text-lg">Telefone WhatsApp da home</h2>
                  <p className="panel-muted mt-1 text-xs">Usado no botão flutuante e nos CTAs de WhatsApp na página inicial (/).</p>
                  <form onSubmit={saveHomePhone} className="mt-4 flex flex-wrap items-end gap-3">
                    <div className="min-w-[260px] flex-1">
                      <label className="panel-label">WhatsApp (só dígitos, com DDI)</label>
                      <input required inputMode="numeric" value={homePhone} onChange={(e) => setHomePhone(e.target.value)} className="panel-input font-mono" placeholder="5583991296874" />
                    </div>
                    <button disabled={savingHomePhone} className="panel-btn">
                      {savingHomePhone ? "Salvando..." : "Salvar telefone"}
                    </button>
                  </form>
                </section>

                <section className="panel-card accent-violet panel-in">
                  <h2 className="panel-title text-lg">Link de download do aplicativo</h2>
                  <p className="panel-muted mt-1 text-xs">Cole aqui o link da sua tela de download. Ao terminar o cadastro, o cliente é levado direto para esse link, e o botão <strong>Baixar o aplicativo</strong> também abre ele.</p>
                  <form onSubmit={saveDefaultApkUrl} className="mt-4 flex flex-wrap items-end gap-3">
                    <div className="min-w-[280px] flex-1">
                      <label className="panel-label">URL do APK</label>
                      <input type="url" value={defaultApkUrl} onChange={(e) => setDefaultApkUrl(e.target.value)} className="panel-input font-mono" placeholder="https://exemplo.com/app.apk" />
                    </div>
                    <button disabled={savingDefaultApkUrl} className="panel-btn">
                      {savingDefaultApkUrl ? "Salvando..." : "Salvar link"}
                    </button>
                  </form>
                  {defaultApkUrl && (
                    <p className="mt-2 text-xs text-violet-300 break-all">Atual: <span className="font-mono">{defaultApkUrl}</span></p>
                  )}
                </section>

                <section className="panel-card accent-emerald panel-in">
                  <h2 className="panel-title text-lg">APK padrão da home (arquivo)</h2>
                  <p className="panel-muted mt-1 text-xs">Alternativa: envie o arquivo .apk. Só é usado quando o link acima estiver vazio.</p>
                  {defaultApkPath ? (
                    <p className="mt-2 text-xs text-emerald-300">Atual: <span className="font-mono">{defaultApkPath.split("/").pop()}</span></p>
                  ) : (
                    <p className="panel-muted mt-2 text-xs">Nenhum APK configurado ainda.</p>
                  )}
                  <form onSubmit={saveDefaultApk} className="mt-4 flex flex-wrap items-center gap-3">
                    <input ref={defaultApkRef} type="file" accept=".apk,application/vnd.android.package-archive" onChange={(e) => setDefaultApkFile(e.target.files?.[0] ?? null)} className="panel-input max-w-sm" />
                    <button disabled={!defaultApkFile || savingDefaultApk} className="panel-btn">
                      {savingDefaultApk ? "Enviando..." : "Salvar APK padrão"}
                    </button>
                  </form>
                </section>
              </>
            )}

            {view === "create" && (
              <section className="panel-card accent-red panel-in">
                <h2 className="panel-title text-lg">Criar novo usuário</h2>
                <p className="panel-muted mt-1 text-xs">Cadastre uma empresa/cliente com link exclusivo, APK próprio e conta de acesso.</p>
                <div className="mt-4">{renderCreateForm("create")}</div>
              </section>
            )}

            {view === "monitor" && (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  {[
                    { label: "Usuários", value: tenants.length, cls: "accent-red" },
                    { label: "Links ativos", value: tenants.filter((t) => t.active).length, cls: "accent-emerald" },
                    { label: "Com APK", value: tenants.filter((t) => t.apk_path).length, cls: "accent-violet" },
                  ].map((s, i) => (
                    <div key={s.label} className={`panel-card ${s.cls} panel-in`} style={{ animationDelay: `${i * 70}ms` }}>
                      <p className="panel-label mb-0">{s.label}</p>
                      <p className="panel-title mt-2 text-4xl">{s.value}</p>
                    </div>
                  ))}
                </div>
                <LeadsMonitor showCode />
              </>
            )}

            {view === "users" && (
              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="panel-title text-lg">Usuários criados ({tenants.length})</h2>
                  <button onClick={loadTenants} className="panel-btn-ghost">Atualizar</button>
                </div>
                {loadingList ? (
                  <p className="panel-muted text-sm">Carregando…</p>
                ) : tenants.length === 0 ? (
                  <div className="panel-card accent-violet">
                    <p className="panel-muted text-sm">Nenhum usuário criado ainda.</p>
                    <button onClick={() => { resetForm(); setView("create"); }} className="panel-btn mt-3">Criar o primeiro</button>
                  </div>
                ) : (
                  <ul className="grid gap-4 lg:grid-cols-2">
                    {tenants.map((t, i) => {
                      const link = getTenantPublicUrl(t.code);
                      return (
                        <li
                          key={t.id}
                          className={`panel-card panel-in ${ACCENTS[i % ACCENTS.length]} cursor-pointer`}
                          style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
                          onClick={() => startEdit(t)}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="panel-title truncate text-base">{t.name}</p>
                              <p className="mt-1 break-all font-mono text-xs text-zinc-400">{link}</p>
                            </div>
                            <span className={`panel-badge ${t.active ? "on" : "off"}`}>{t.active ? "Ativo" : "Inativo"}</span>
                          </div>
                          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                            <div className="rounded-lg border border-white/10 bg-black/30 px-3 py-2">
                              <p className="panel-label mb-0">WhatsApp</p>
                              <p className="mt-1 font-mono text-zinc-200">{t.phone}</p>
                            </div>
                            <div className="rounded-lg border border-white/10 bg-black/30 px-3 py-2">
                              <p className="panel-label mb-0">APK</p>
                              <p className="mt-1 truncate text-zinc-200">
                                {t.apk_path ? (<>{t.apk_path.split("/").pop()}{t.apk_version ? ` (v${t.apk_version})` : ""}</>) : (<span className="panel-muted">nenhum</span>)}
                              </p>
                            </div>
                            <div className="rounded-lg border border-white/10 bg-black/30 px-3 py-2">
                              <p className="panel-label mb-0">Clientes</p>
                              <p className="mt-1 font-black text-zinc-200">{leadCounts[t.id] ?? 0}</p>
                            </div>
                          </div>
                          <div className="mt-4 flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
                            <button onClick={() => startEdit(t)} className="panel-btn">Abrir painel</button>
                            <button onClick={() => copyLink(t.code)} className="panel-btn-ghost">Copiar link</button>
                            <a href={link} target="_blank" rel="noreferrer" className="panel-btn-ghost">Abrir link</a>
                            <button onClick={() => toggleActive(t)} className="panel-btn-ghost">{t.active ? "Desativar" : "Ativar"}</button>
                            <button onClick={() => removeTenant(t)} className="panel-btn-ghost danger">Excluir</button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            )}

            {view === "user" && editing && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="panel-muted text-xs">
                      <button onClick={() => { resetForm(); setView("users"); }} className="underline">← Usuários</button>
                    </p>
                    <h2 className="panel-title mt-1 text-2xl">{editing.name}</h2>
                    <p className="mt-1 break-all font-mono text-xs text-zinc-400">{getTenantPublicUrl(editing.code)}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => copyLink(editing.code)} className="panel-btn-ghost">Copiar link</button>
                    <a href={getTenantPublicUrl(editing.code)} target="_blank" rel="noreferrer" className="panel-btn-ghost">Abrir</a>
                    <button onClick={() => removeTenant(editing)} className="panel-btn-ghost danger">Excluir</button>
                  </div>
                </div>

                <section className="panel-card accent-red panel-in">
                  <h3 className="panel-title text-lg">Editar dados do usuário</h3>
                  <div className="mt-4">{renderCreateForm("edit")}</div>
                </section>

                <LeadsMonitor tenantId={editing.id} />
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
