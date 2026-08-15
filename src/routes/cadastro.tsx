import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

type Form = {
  full_name: string;
  phone: string;
  doc: string;
  business_name: string;
  city: string;
  address: string;
};

const EMPTY: Form = { full_name: "", phone: "", doc: "", business_name: "", city: "", address: "" };

const FIELDS: { k: keyof Form; label: string; placeholder: string; required?: boolean; wide?: boolean; numeric?: boolean }[] = [
  { k: "full_name", label: "Seu nome completo", placeholder: "Maria Souza", required: true, wide: true },
  { k: "phone", label: "WhatsApp (com DDD)", placeholder: "83991296874", required: true, numeric: true },
  { k: "doc", label: "CPF, MEI ou CNPJ", placeholder: "000.000.000-00", required: true },
  { k: "business_name", label: "Nome do estabelecimento", placeholder: "Mercearia da Maria", required: true },
  { k: "city", label: "Cidade / Estado", placeholder: "Campina Grande/PB", required: true },
  { k: "address", label: "Endereço do ponto", placeholder: "Rua, número, bairro", required: true, wide: true },
];

export default function Cadastro() {
  const [code] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("u") ?? "";
  });

  const [form, setForm] = useState<Form>(EMPTY);
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [tenantName, setTenantName] = useState<string | null>(null);
  const [phoneWhats, setPhoneWhats] = useState<string>("5583991296874");
  const [apkUrl, setApkUrl] = useState<string | null>(null);
  const [apkVersion, setApkVersion] = useState<string | null>(null);

  const [leadId, setLeadId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const draftCreated = useRef(false);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const downloadFired = useRef(false);

  useEffect(() => {
    document.title = "Cadastro · Programa Coca-Cola";
  }, []);

  // carrega dados do dono do link (ou do site) para telefone + APK
  useEffect(() => {
    let alive = true;
    async function load() {
      if (code) {
        const { data } = await supabase.rpc("get_tenant_public", { _code: code });
        const t = Array.isArray(data) ? data[0] : null;
        if (!alive || !t) return;
        setTenantId(t.id);
        setTenantName(t.name);
        setPhoneWhats(t.phone);
        setApkVersion(t.apk_version ?? null);
        if (t.apk_path) {
          const { data: signed } = await supabase.storage.from("apks").createSignedUrl(t.apk_path, 3600);
          if (alive && signed?.signedUrl) setApkUrl(signed.signedUrl);
        }
        return;
      }
      const { data } = await supabase
        .from("site_settings")
        .select("key,value")
        .in("key", ["whatsapp_phone", "whatsapp_phone_intl", "default_apk_path"]);
      if (!alive || !data) return;
      const map = new Map(data.map((r) => [r.key, r.value]));
      const p = map.get("whatsapp_phone") || map.get("whatsapp_phone_intl");
      if (p) setPhoneWhats(p);
      const path = map.get("default_apk_path");
      if (path) {
        const { data: signed } = await supabase.storage.from("apks").createSignedUrl(path, 3600);
        if (alive && signed?.signedUrl) setApkUrl(signed.signedUrl);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [code]);

  // monitoramento em tempo real: cria um rascunho na 1ª digitação e vai atualizando
  async function syncDraft(next: Form) {
    try {
      if (!draftCreated.current) {
        draftCreated.current = true;
        const id = crypto.randomUUID();
        const { error } = await supabase.from("leads").insert({
          id,
          tenant_id: tenantId,
          tenant_code: code,
          status: "digitando",
          ...next,
        });
        if (error) throw error;
        setLeadId(id);
        return;
      }
      if (!leadId) return;
      await supabase.from("leads").update({ ...next }).eq("id", leadId).eq("status", "digitando");
    } catch {
      /* monitoramento não deve travar o cadastro */
    }
  }

  function change(k: keyof Form, v: string) {
    const next = { ...form, [k]: v };
    setForm(next);
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => syncDraft(next), 600);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const digits = form.phone.replace(/\D/g, "");
    if (form.full_name.trim().length < 3) return setErr("Informe seu nome completo.");
    if (digits.length < 10 || digits.length > 15) return setErr("WhatsApp inválido (com DDD).");
    if (form.doc.replace(/\D/g, "").length < 11) return setErr("CPF/CNPJ inválido.");
    if (!form.business_name.trim()) return setErr("Informe o nome do estabelecimento.");
    if (!form.city.trim()) return setErr("Informe a cidade.");
    if (!form.address.trim()) return setErr("Informe o endereço do ponto.");

    setSaving(true);
    try {
      const payload = {
        full_name: form.full_name.trim().slice(0, 120),
        phone: digits,
        doc: form.doc.trim().slice(0, 40),
        business_name: form.business_name.trim().slice(0, 120),
        city: form.city.trim().slice(0, 90),
        address: form.address.trim().slice(0, 200),
        status: "concluido",
      };
      if (debounce.current) clearTimeout(debounce.current);
      if (leadId) {
        const { error } = await supabase.from("leads").update(payload).eq("id", leadId).eq("status", "digitando");
        if (error) throw error;
      } else {
        const id = crypto.randomUUID();
        const { error } = await supabase
          .from("leads")
          .insert({ id, tenant_id: tenantId, tenant_code: code, ...payload, status: "digitando" });
        if (error) throw error;
        const { error: e2 } = await supabase.from("leads").update({ status: "concluido" }).eq("id", id);
        if (e2) throw e2;
        setLeadId(id);
      }
      setDone(true);
    } catch (e2) {
      setErr((e2 as Error).message || "Não foi possível enviar o cadastro.");
    } finally {
      setSaving(false);
    }
  }

  // após o cadastro, dispara o download do app automaticamente
  useEffect(() => {
    if (!done || !apkUrl || downloadFired.current) return;
    downloadFired.current = true;
    const t = setTimeout(() => {
      const a = document.createElement("a");
      a.href = apkUrl;
      a.download = "";
      document.body.appendChild(a);
      a.click();
      a.remove();
    }, 1200);
    return () => clearTimeout(t);
  }, [done, apkUrl]);

  const whats = `https://wa.me/${phoneWhats}?text=${encodeURIComponent(
    `Olá! Acabei de fazer meu cadastro no programa Coca-Cola. Meu nome é ${form.full_name || "..."}.`,
  )}`;

  if (done) {
    return (
      <div className="panel-dark px-4 py-14">
        <div className="panel-blob b1" />
        <div className="panel-blob b2" />
        <div className="panel-card accent-emerald panel-in mx-auto max-w-lg text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-500/15 text-emerald-300">
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="panel-title mt-4 text-2xl">Cadastro realizado com sucesso!</h1>
          <p className="panel-muted mt-2 text-sm">
            Recebemos seus dados{tenantName ? ` e o consultor ${tenantName} já foi avisado` : ""}. Agora baixe o
            aplicativo para acompanhar seu pedido.
          </p>
          <div className="mt-6 space-y-3">
            {apkUrl ? (
              <a href={apkUrl} download className="panel-btn w-full">
                Baixar o aplicativo{apkVersion ? ` v${apkVersion}` : ""}
              </a>
            ) : (
              <p className="panel-alert bad">O aplicativo ainda não foi disponibilizado. Fale com o consultor.</p>
            )}
            <a href={whats} target="_blank" rel="noopener noreferrer" className="panel-btn-ghost w-full">
              Falar no WhatsApp
            </a>
            <Link to="/" className="panel-btn-ghost w-full">
              Voltar ao site
            </Link>
          </div>
          {apkUrl && (
            <p className="panel-muted mt-4 text-xs">
              O download começa automaticamente. Se não iniciar, toque no botão acima.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="panel-dark px-4 py-10">
      <div className="panel-blob b1" />
      <div className="panel-blob b2" />
      <div className="mx-auto max-w-2xl">
        <div className="mb-4 flex items-center justify-between">
          <Link to="/" className="panel-btn-ghost">
            ← Voltar
          </Link>
          {tenantName && <span className="panel-badge on">Consultor: {tenantName}</span>}
        </div>

        <div className="panel-card accent-red panel-in">
          <h1 className="panel-title text-2xl">Cadastro do cliente</h1>
          <p className="panel-muted mt-2 text-sm">
            Preencha seus dados para solicitar os equipamentos. Ao finalizar, você baixa o aplicativo na hora.
          </p>

          <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <div key={f.k} className={f.wide ? "sm:col-span-2" : ""}>
                <label className="panel-label" htmlFor={`f-${f.k}`}>{f.label}</label>
                <input
                  id={`f-${f.k}`}
                  className="panel-input"
                  required={f.required}
                  inputMode={f.numeric ? "numeric" : undefined}
                  maxLength={200}
                  placeholder={f.placeholder}
                  value={form[f.k]}
                  onChange={(e) => change(f.k, e.target.value)}
                />
              </div>
            ))}

            {err && <div className="panel-alert bad sm:col-span-2">{err}</div>}

            <div className="sm:col-span-2">
              <button disabled={saving} className="panel-btn w-full">
                {saving ? "Enviando..." : "Finalizar cadastro"}
              </button>
              <p className="panel-muted mt-3 text-center text-xs">
                Seus dados são usados apenas para o atendimento do programa.
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
