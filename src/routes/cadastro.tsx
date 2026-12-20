import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowLeft, LoaderCircle, MapPin, X } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import cadastroSuccess from "@/assets/cadastro-em-analise.jpeg.asset.json";
import cadastroArtwork from "@/assets/cadastro-estabelecimento.jpeg.asset.json";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { registrationPassword, registrationDocument } from "@/lib/registration-login";
import { approvedCustomerCode } from "@/lib/registration-progress";

type Form = {
  full_name: string;
  phone: string;
  doc: string;
  business_name: string;
  city: string;
  address: string;
};

const EMPTY: Form = { full_name: "", phone: "", doc: "", business_name: "", city: "", address: "" };

const FIELDS: { k: keyof Form; label: string; placeholder: string; top: number; right?: boolean; wide?: boolean; numeric?: boolean }[] = [
  { k: "business_name", label: "Nome do Estabelecimento", placeholder: "Ex: Mercadinho Souza", top: 38.5 },
  { k: "phone", label: "WhatsApp (com DDD)", placeholder: "(11) 98765-4321", top: 45.7, numeric: true },
  { k: "doc", label: "CPF, MEI ou CNPJ", placeholder: "000.000.000-00", top: 52.25 },
  { k: "full_name", label: "Nome do Responsável", placeholder: "Seu nome completo", top: 59.25 },
  { k: "city", label: "Cidade / Estado", placeholder: "Informe sua cidade / estado", top: 45.7, right: true },
  { k: "address", label: "Endereço do Ponto", placeholder: "Rua, número, bairro", top: 65.5, wide: true },
];
// Faixas horizontais da arte de análise, cortadas só em fundo liso; os espaços entre elas
// recebem a cor do próprio fundo para a arte preencher telas compridas sem distorcer.
const SUCCESS_SLICES: [number, number][] = [[0, 48.6], [48.6, 82.1], [82.1, 94.4], [94.4, 100]];
const SUCCESS_GAPS = ["#e7e7ef", "#f7f6fb", "#f7f6fb"];
const CATEGORIES = ["Adega", "Padaria", "Mercearia", "Supermercado", "Outros"];

export default function Cadastro() {
  const [code] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("u") ?? "";
  });

  const [form, setForm] = useState<Form>(EMPTY);
  const [category, setCategory] = useState("");
  const [categoryOpen, setCategoryOpen] = useState(false);
  const categoryTrigger = useRef<HTMLButtonElement>(null);
  const categoryOptions = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!categoryOpen) return;
    function dismiss(event: PointerEvent) {
      const target = event.target as Node;
      if (!categoryTrigger.current?.contains(target) && !categoryOptions.current?.contains(target)) setCategoryOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setCategoryOpen(false);
        categoryTrigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [categoryOpen]);
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [tenantName, setTenantName] = useState<string | null>(null);
  const [phoneWhats, setPhoneWhats] = useState<string>("5583991296874");
  const [apkUrl, setApkUrl] = useState<string | null>(null);
  const [apkVersion, setApkVersion] = useState<string | null>(null);
  const [downloadPage, setDownloadPage] = useState<string | null>(null);

  const [leadId, setLeadId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [submittedAt, setSubmittedAt] = useState<Date | null>(null);
  const [progressKey, setProgressKey] = useState<{ id: string; token: string } | null>(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const id = params.get("cadastro"), token = params.get("chave");
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return id && token && uuid.test(id) && uuid.test(token) ? { id, token } : null;
  });
  useEffect(() => {
    if (!progressKey) return;
    let alive = true;
    async function check() {
      if (document.hidden) return;
      const { data, error } = await supabase.rpc("registration_progress", { _id: progressKey!.id, _token: progressKey!.token });
      if (!alive || error || !data) return;
      const progress = data as { business_name: string; full_name: string; phone: string; category: string; submitted_at: string; approved: boolean; customer_code: string | null };
      const customerCode = approvedCustomerCode(progress);
      if (customerCode) {
        window.location.replace(`/loja?area=cliente#codigo=${encodeURIComponent(customerCode)}`);
        return;
      }
      setForm(previous => ({ ...previous, business_name: progress.business_name, full_name: progress.full_name, phone: progress.phone }));
      setCategory(progress.category);
      setSubmittedAt(new Date(progress.submitted_at));
      setDone(true);
    }
    void check();
    const timer = setInterval(check, 15000);
    window.addEventListener("focus", check);
    return () => { alive = false; clearInterval(timer); window.removeEventListener("focus", check); };
  }, [progressKey]);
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
    if (!registrationDocument.safeParse(form.doc).success) return setErr("Informe seu CPF ou CNPJ completo.");
    if (!passwordOpen) { setPasswordOpen(true); return; }
    const validPassword = registrationPassword.safeParse(password);
    if (!validPassword.success) return setErr(validPassword.error.issues[0].message);
    if (password !== confirmPassword) return setErr("As senhas devem ser iguais.");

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
      const { error: finishError } = await supabase.rpc("finish_registration", { _id: id, _token: upload_token, _category: category });
      if (finishError) throw finishError;
      const { error: passwordError } = await supabase.rpc("set_registration_password", { _id: id, _token: upload_token, _password: password });
      if (passwordError) throw passwordError;
      setPassword(""); setConfirmPassword(""); setPasswordOpen(false);
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#cadastro=${id}&chave=${upload_token}`);
      setProgressKey({ id, token: upload_token });
      setLeadId(id);
      setForm(clean);
      setSubmittedAt(new Date());
      setDone(true);
    } catch (e2) {
      setErr((e2 as Error).message || "Não foi possível enviar o cadastro.");
    } finally {
      setSaving(false);
    }
  }


  const whats = `https://wa.me/${phoneWhats}?text=${encodeURIComponent(
    `Olá! Acabei de fazer meu cadastro no programa Coca-Cola. Meu nome é ${form.full_name || "..."}.`,
  )}`;

  if (done) {
    return (
      <main className="cadastro-success-page">
        <div className="cadastro-success-artwork">
          <h1 className="sr-only">Cadastro realizado com sucesso!</h1>
          {SUCCESS_SLICES.map(([from, to], slice) => (
            <Fragment key={from}>
              {slice > 0 && <div className="cadastro-success-gap" style={{ background: SUCCESS_GAPS[slice - 1] }} aria-hidden="true" />}
              <div className="cadastro-success-slice" style={{ "--from": from, "--to": to } as React.CSSProperties}>
                <div className="cadastro-success-canvas">
                  <img src={cadastroSuccess.url} width={768} height={1152} alt={slice === 0 ? "Cadastro realizado com sucesso! Seu cadastro está em análise. Esse processo costuma levar até 1 dia útil." : ""} aria-hidden={slice === 0 ? undefined : true} />
                  {slice === 1 && <dl className="cadastro-success-data">
                    {[
                      ["Estabelecimento", form.business_name],
                      ["Categoria", category || "Não informada"],
                      ["Responsável", form.full_name],
                      ["WhatsApp", form.phone],
                      ["Cadastro realizado em", submittedAt ? `${submittedAt.toLocaleDateString("pt-BR")}, às ${submittedAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : ""],
                    ].map(([label, value], i) => <div key={label} style={{ top: `${53.72 + i * 3.73}%` }}><dt>{label}</dt><dd className={i === 1 ? "cadastro-success-category" : ""}>{value}</dd></div>)}
                  </dl>}
                  {slice === 2 && <>
                    <Link to="/" className="cadastro-success-home" aria-label="Voltar para o início"><span className="sr-only">Voltar para o início</span></Link>
                    <a href={whats} target="_blank" rel="noopener noreferrer" className="cadastro-success-support" aria-label="Falar com o suporte"><span className="sr-only">Falar com o suporte</span></a>
                  </>}
                  {slice === 3 && <a href={whats} target="_blank" rel="noopener noreferrer" className="cadastro-success-contact" aria-label="WhatsApp do suporte">{phoneWhats}</a>}
                </div>
              </div>
            </Fragment>
          ))}
        </div>
      </main>
    );
  }

  return (
    <main className="cadastro-artwork-page">
      <div className="cadastro-artwork-column">
      <form onSubmit={submit} className="cadastro-artwork-form" aria-label="Cadastro do estabelecimento">
        <img src={cadastroArtwork.url} width={1024} height={1536} alt="" className="cadastro-artwork-image" />
        <h1 className="sr-only">Cadastre seu estabelecimento</h1>
        {FIELDS.map(f => <input key={f.k} id={`f-${f.k}`} aria-label={f.label}
          className={`cadastro-artwork-field${f.wide ? " cadastro-artwork-wide" : ""}`}
          style={{ top: `${f.top}%`, left: f.right ? "52.55%" : "8.55%" }}
          required inputMode={f.numeric ? "tel" : undefined} maxLength={200}
          disabled={saving} placeholder={f.placeholder} value={form[f.k]}
          onChange={e => change(f.k, e.target.value)} />)}
        <div className="cadastro-artwork-category-mask" aria-hidden="true" />
        <label htmlFor="f-city" className="cadastro-artwork-city-label"><MapPin aria-hidden="true" /> Cidade / Estado<span>*</span></label>
        <button ref={categoryTrigger} type="button" className="cadastro-artwork-category has-value"
          aria-label="Categoria" aria-expanded={categoryOpen} aria-controls={categoryOpen ? "cadastro-categories" : undefined}
          disabled={saving} onClick={() => setCategoryOpen(open => !open)}>
          <span>{category || "Selecione a categoria"}</span>
        </button>
        {categoryOpen && <div ref={categoryOptions} id="cadastro-categories" className="cadastro-artwork-options" role="group" aria-label="Categorias do estabelecimento">
          {CATEGORIES.map((name, i) => <button key={name} type="button" aria-pressed={category === name}
            aria-label={name} style={{ top: `${i * 20}%` }} disabled={saving}
            onClick={() => { setCategory(name); setCategoryOpen(false); categoryTrigger.current?.focus(); }}><span>{["🍺", "🥖", "🛒", "🛒", "▣"][i]}</span> {name}</button>)}
        </div>}
        <label htmlFor="facade-photo" className="sr-only">Foto de frente do estabelecimento (opcional)</label>
        <input ref={photoInput} id="facade-photo" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only"
          onChange={e => choosePhoto(e.target.files?.[0])} disabled={saving} />
        <button type="button" className="cadastro-artwork-photo" aria-label="Adicionar foto da fachada"
          disabled={saving} onClick={() => photoInput.current?.click()}
          onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (!saving) choosePhoto(e.dataTransfer.files[0]); }}>
          {photoPreview && <img src={photoPreview} alt="Foto de frente do estabelecimento" />}
        </button>
        {photoPreview && <button type="button" className="cadastro-artwork-remove" aria-label="Remover foto" disabled={saving}
          onClick={() => { setPhoto(null); if (photoInput.current) photoInput.current.value = ""; }}><X /></button>}
        <button type="submit" className="cadastro-artwork-submit" aria-label="Finalizar cadastro" disabled={saving}>
          {saving ? <span><LoaderCircle className="animate-spin" /> Enviando...</span> : <span className="sr-only">Finalizar cadastro</span>}
        </button>
      </form>
      {err && <p role="alert" className="cadastro-artwork-error">{err}</p>}
      <Link to="/" className="cadastro-artwork-back" aria-label="Voltar ao site"><ArrowLeft size={18} aria-hidden="true" /></Link>
      </div>
      <Dialog open={passwordOpen} onOpenChange={value => { if (!saving) { setPasswordOpen(value); setErr(null); } }}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogTitle>Crie sua senha de acompanhamento</DialogTitle>
          <DialogDescription>Você entrará por “Já sou cliente” com seu CPF ou CNPJ e esta senha para acompanhar a análise.</DialogDescription>
          <form onSubmit={submit} className="grid gap-4">
            <label className="grid gap-2 text-sm font-medium">Criar senha<input className="h-12 rounded-lg border border-input bg-background px-3" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={password} disabled={saving} onChange={e => setPassword(e.target.value)} /></label>
            <label className="grid gap-2 text-sm font-medium">Confirmar senha<input className="h-12 rounded-lg border border-input bg-background px-3" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={confirmPassword} disabled={saving} onChange={e => setConfirmPassword(e.target.value)} /></label>
            <p className="text-xs text-muted-foreground">Use pelo menos 8 caracteres. Guarde sua senha: não há recuperação por e-mail.</p>
            {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
            <Button type="submit" disabled={saving}>{saving ? "Enviando…" : "Salvar senha e finalizar cadastro"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
