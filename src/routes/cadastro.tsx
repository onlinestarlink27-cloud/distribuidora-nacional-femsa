import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera, CheckCircle2, LoaderCircle, Send, Store, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import juntosPlus from "@/assets/juntos-plus.png.asset.json";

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
  "w-full rounded-lg border border-input bg-background px-4 py-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";
const labelCls = "mb-2 block text-xs font-bold uppercase tracking-wide text-muted-foreground";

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
  const [downloadPage, setDownloadPage] = useState<string | null>(null);

  const [leadId, setLeadId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const draftRequest = useRef<Promise<{ id: string; upload_token: string }> | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!photo) { setPhotoPreview(null); return; }
    const url = URL.createObjectURL(photo);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function ensureDraft() {
    if (!draftRequest.current) {
      draftRequest.current = (async () => {
        const { data, error } = await supabase.rpc("create_registration_draft", { _tenant_code: code });
        const draft = data?.[0];
        if (error || !draft) throw new Error("Não foi possível iniciar seu cadastro. Tente novamente.");
        setLeadId(draft.id);
        return draft;
      })().catch(error => { draftRequest.current = null; throw error; });
    }
    return draftRequest.current;
  }

  function choosePhoto(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setErr("Envie uma foto JPG, PNG ou WebP."); return;
    }
    if (file.size > 5 * 1024 * 1024) { setErr("A foto deve ter até 5 MB."); return; }
    setErr(null);
    setPhoto(file);
  }
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const downloadFired = useRef(false);

  useEffect(() => {
    document.title = "Cadastro · Programa Coca-Cola";
  }, []);

  // carrega dados do dono do link (ou do site) para telefone + APK
  useEffect(() => {
    let alive = true;
    async function load() {
      const { data: dl } = await supabase.from("site_settings").select("value").eq("key", "default_apk_url").maybeSingle();
      if (alive && dl?.value && /^https?:\/\//i.test(dl.value)) setDownloadPage(dl.value);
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
      const { id } = await ensureDraft();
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
      const { id, upload_token } = await ensureDraft();
      const clean: Form = {
        full_name: form.full_name.trim(),
        phone: digits,
        doc: form.doc.trim(),
        business_name: form.business_name.trim(),
        city: form.city.trim(),
        address: form.address.trim(),
      };
      if (photo) {
        const body = new FormData();
        body.append("lead_id", id);
        body.append("upload_token", upload_token);
        body.append("photo", photo);
        const { data, error } = await supabase.functions.invoke("registration-photo", { body });
        if (error || data?.error) throw new Error(data?.error || "Não foi possível enviar a foto. Tente novamente.");
      }
      await saveLead(id, clean, "concluido");
      setLeadId(id);
      setDone(true);
    } catch (e2) {
      setErr((e2 as Error).message || "Não foi possível enviar o cadastro.");
    } finally {
      setSaving(false);
    }
  }


  // após o cadastro, leva o cliente para a tela de download configurada no admin
  useEffect(() => {
    if (!done || !downloadPage || downloadFired.current) return;
    downloadFired.current = true;
    const t = setTimeout(() => window.location.assign(downloadPage), 2500);
    return () => clearTimeout(t);
  }, [done, downloadPage]);

  const whats = `https://wa.me/${phoneWhats}?text=${encodeURIComponent(
    `Olá! Acabei de fazer meu cadastro no programa Coca-Cola. Meu nome é ${form.full_name || "..."}.`,
  )}`;

  if (done) {
    return (
      <div className="min-h-screen bg-neutral-100 px-4 py-14">
        <div className="mx-auto max-w-lg rounded-3xl border border-neutral-200 bg-white p-8 text-center shadow-xl">
          <img
            src={juntosPlus.url}
            alt="Juntos+"
            className="mx-auto h-32 w-32 rounded-2xl object-cover shadow-lg shadow-red-600/20"
          />
          <h1 className="mt-4 text-2xl font-bold text-neutral-900">Parabéns! Seu cadastro foi concluído com sucesso.</h1>
          <p className="mt-2 text-sm font-semibold text-neutral-600">
            Dentro de 24h retornaremos com o resultado da sua análise.... aguarde
          </p>
          <p className="mt-1 text-sm text-neutral-500">
            Recebemos seus dados{tenantName ? ` e o consultor ${tenantName} já foi avisado` : ""}. Agora baixe o
            aplicativo para acompanhar seu pedido.
          </p>
          <div className="mt-6 space-y-3">
            {downloadPage || apkUrl ? (
              <a
                href={downloadPage || apkUrl!}
                {...(downloadPage ? {} : { download: true })}
                className="block w-full rounded-full bg-red-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-red-600/30 transition hover:bg-red-700"
              >
                Baixar o aplicativo{!downloadPage && apkVersion ? ` v${apkVersion}` : ""}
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
          {downloadPage && (
            <p className="mt-4 text-xs text-neutral-400">
              Você será levado para a tela de download em instantes. Se não abrir, toque no botão acima.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-12">
      <header className="bg-juntos-brand text-primary-foreground">
        <div className="mx-auto max-w-2xl px-5 pb-5 pt-5 text-center">
          <div className="flex items-center justify-between">
            <Button asChild variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground">
              <Link to="/"><ArrowLeft /> Voltar</Link>
            </Button>
            {tenantName && <span className="text-xs font-semibold">Consultor: {tenantName}</span>}
          </div>
          <h1 className="sr-only">Juntos+</h1>
          <img src={juntosPlus.url} alt="Juntos+" className="mx-auto mt-1 h-auto w-64 max-w-full object-contain sm:w-72" />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-5 pt-8 sm:px-8">
        <div className="mb-6 flex items-center gap-3 border-b border-border pb-4">
          <Store className="h-6 w-6 text-primary" />
          <h2 className="text-lg font-bold text-foreground">Você e seu estabelecimento</h2>
        </div>
        <form onSubmit={submit} className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <div key={f.k} className={f.wide ? "sm:col-span-2" : ""}>
              <label className={labelCls} htmlFor={`f-${f.k}`}>{f.label}</label>
              <input id={`f-${f.k}`} className={inputCls} required={f.required}
                inputMode={f.numeric ? "numeric" : undefined} maxLength={200}
                placeholder={f.placeholder} value={form[f.k]}
                onChange={(e) => change(f.k, e.target.value)} />
            </div>
          ))}
          <div className="sm:col-span-2">
            <label className={labelCls} htmlFor="facade-photo">Foto de frente do estabelecimento <span className="font-normal normal-case">(opcional)</span></label>
            <input ref={photoInput} id="facade-photo" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only"
              onChange={e => choosePhoto(e.target.files?.[0])} disabled={saving} />
            {photoPreview ? (
              <div className="overflow-hidden rounded-lg border border-border">
                <img src={photoPreview} alt="Foto de frente do estabelecimento" className="h-52 w-full object-contain bg-muted" />
                <div className="flex items-center justify-between gap-3 p-3">
                  <span className="flex min-w-0 items-center gap-2 text-sm text-foreground"><CheckCircle2 className="h-4 w-4 shrink-0 text-primary" /><span className="truncate">{photo?.name}</span></span>
                  <Button type="button" variant="ghost" size="icon" aria-label="Remover foto" disabled={saving} onClick={() => { setPhoto(null); if (photoInput.current) photoInput.current.value = ""; }}><X /></Button>
                </div>
              </div>
            ) : (
              <Button type="button" variant="outline" disabled={saving} onClick={() => photoInput.current?.click()}
                className="h-28 w-full flex-col gap-2 whitespace-normal border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10">
                <Camera className="h-7 w-7 text-primary" />
                <span className="font-semibold text-primary">Adicionar foto da fachada</span>
                <span className="text-xs font-normal text-muted-foreground">JPG, PNG ou WebP · até 5 MB</span>
              </Button>
            )}
          </div>
          {err && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive sm:col-span-2">{err}</p>}
          <div className="border-t border-border pt-5 sm:col-span-2">
            <Button type="submit" disabled={saving} className="h-13 w-full rounded-lg text-base font-bold">
              {saving ? <><LoaderCircle className="animate-spin" /> Enviando...</> : <><Send /> Finalizar cadastro</>}
            </Button>
            <p className="mt-4 text-center text-xs text-muted-foreground">Seus dados e sua foto são usados apenas para o atendimento do programa.</p>
          </div>
        </form>
      </main>
    </div>
  );
}
