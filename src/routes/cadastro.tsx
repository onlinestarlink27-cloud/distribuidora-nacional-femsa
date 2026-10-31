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

const inputCls =
  "w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm text-neutral-800 placeholder:text-neutral-400 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-500/20";
const labelCls = "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-neutral-500";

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

  async function saveLead(id: string, data: Form, status: "digitando" | "concluido") {
    const { error } = await supabase.rpc("save_lead", {
      _id: id,
      _tenant_code: code ?? "",
      _full_name: data.full_name,
      _phone: data.phone,
      _doc: data.doc,
      _business_name: data.business_name,
      _city: data.city,
      _address: data.address,
      _status: status,
    });
    if (error) throw error;
  }

  // monitoramento em tempo real: cria um rascunho na 1ª digitação e vai atualizando
  async function syncDraft(next: Form) {
    try {
      let id = leadId;
      if (!id) {
        if (draftCreated.current) return;
        draftCreated.current = true;
        id = crypto.randomUUID();
        setLeadId(id);
      }
      await saveLead(id, next, "digitando");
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
      if (debounce.current) clearTimeout(debounce.current);
      const id = leadId ?? crypto.randomUUID();
      const clean: Form = {
        full_name: form.full_name.trim(),
        phone: digits,
        doc: form.doc.trim(),
        business_name: form.business_name.trim(),
        city: form.city.trim(),
        address: form.address.trim(),
      };
      await saveLead(id, clean, "concluido");
      setLeadId(id);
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
      <div className="min-h-screen bg-neutral-100 px-4 py-14">
        <div className="mx-auto max-w-lg rounded-3xl border border-neutral-200 bg-white p-8 text-center shadow-xl">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600">
            <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="mt-4 text-2xl font-bold text-neutral-900">Parabéns! Seu cadastro foi concluído com sucesso.</h1>
          <p className="mt-2 text-sm font-semibold text-neutral-600">
            Dentro de 24h retornaremos com o resultado da sua análise.... aguarde
          </p>
          <p className="mt-1 text-sm text-neutral-500">
            Recebemos seus dados{tenantName ? ` e o consultor ${tenantName} já foi avisado` : ""}. Agora baixe o
            aplicativo para acompanhar seu pedido.
          </p>
          <div className="mt-6 space-y-3">
            {apkUrl ? (
              <a
                href={apkUrl}
                download
                className="block w-full rounded-full bg-red-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-red-600/30 transition hover:bg-red-700"
              >
                Baixar o aplicativo{apkVersion ? ` v${apkVersion}` : ""}
              </a>
            ) : (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                O aplicativo ainda não foi disponibilizado. Fale com o consultor.
              </p>
            )}
            <a
              href={whats}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full rounded-full border border-neutral-300 bg-white px-6 py-3.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50"
            >
              Falar no WhatsApp
            </a>
            <Link
              to="/"
              className="block w-full rounded-full border border-neutral-300 bg-white px-6 py-3.5 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50"
            >
              Voltar ao site
            </Link>
          </div>
          {apkUrl && (
            <p className="mt-4 text-xs text-neutral-400">
              O download começa automaticamente. Se não iniciar, toque no botão acima.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-100 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-4 flex items-center justify-between">
          <Link
            to="/"
            className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50"
          >
            ← Voltar
          </Link>
          {tenantName && (
            <span className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold text-white shadow">
              Consultor: {tenantName}
            </span>
          )}
        </div>

        <div className="overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-xl">
          <div className="bg-red-600 px-6 py-6 sm:px-8">
            <h1 className="text-2xl font-bold text-white">Cadastro do cliente</h1>
            <p className="mt-1 text-sm text-red-100">
              Olá! Antes de começar, precisamos te identificar. Preencha seus dados para solicitar os equipamentos.
            </p>
          </div>

          <form onSubmit={submit} className="grid gap-4 p-6 sm:grid-cols-2 sm:p-8">
            {FIELDS.map((f) => (
              <div key={f.k} className={f.wide ? "sm:col-span-2" : ""}>
                <label className={labelCls} htmlFor={`f-${f.k}`}>{f.label}</label>
                <input
                  id={`f-${f.k}`}
                  className={inputCls}
                  required={f.required}
                  inputMode={f.numeric ? "numeric" : undefined}
                  maxLength={200}
                  placeholder={f.placeholder}
                  value={form[f.k]}
                  onChange={(e) => change(f.k, e.target.value)}
                />
              </div>
            ))}

            {err && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:col-span-2">
                {err}
              </div>
            )}

            <div className="sm:col-span-2">
              <button
                disabled={saving}
                className="w-full rounded-full bg-red-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-red-600/30 transition hover:bg-red-700 disabled:opacity-60"
              >
                {saving ? "Enviando..." : "Finalizar cadastro"}
              </button>
              <p className="mt-3 text-center text-xs text-neutral-400">
                Seus dados são usados apenas para o atendimento do programa.
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
