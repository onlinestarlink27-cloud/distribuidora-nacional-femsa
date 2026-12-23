import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Camera, Download, FileDown, RefreshCw, Trash2, X } from "lucide-react";

export type Lead = {
  id: string;
  tenant_id: string | null;
  tenant_code: string;
  full_name: string;
  phone: string;
  doc: string;
  business_name: string;
  city: string;
  address: string;
  status: string;
  created_at: string;
  updated_at: string;
  facade_photo_path?: string | null;
  approved_at?: string | null;
  category?: string;
};

function slug(s: string) {
  const clean = (s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return clean || "cliente";
}

function timeAgo(iso: string) {
  const s = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}min`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

export default function LeadsMonitor({ tenantId, showCode = false }: { tenantId?: string | null; showCode?: boolean }) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const [canDelete, setCanDelete] = useState(!tenantId);
  const [openPhoto, setOpenPhoto] = useState<{ id: string; url: string } | null>(null);
  const [photoError, setPhotoError] = useState<{ id: string; message: string } | null>(null);
  const [approving, setApproving] = useState<string | null>(null);
  const [approvalMessage, setApprovalMessage] = useState("");
  async function approve(lead: Lead) {
    setApproving(lead.id);
    const { data, error } = await supabase.rpc("approve_registration", { _id: lead.id });
    setApprovalMessage(error ? "Não foi possível aprovar o cadastro. Tente novamente." : `Cadastro aprovado. Código do cliente: ${data}`);
    setApproving(null);
    if (!error) await load();
  }

  const photoBoxRef = useRef<HTMLDivElement | null>(null);

  const scrollPhotoIntoView = useCallback(() => {
    photoBoxRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);


  async function togglePhoto(lead: Lead) {
    if (!lead.facade_photo_path) return;
    if (openPhoto?.id === lead.id) { setOpenPhoto(null); return; }
    setPhotoError(null);
    const { data, error } = await supabase.storage.from("lead-photos").createSignedUrl(lead.facade_photo_path, 300);
    if (error || !data) { setPhotoError({ id: lead.id, message: "Não foi possível abrir a foto. Tente novamente." }); return; }
    setOpenPhoto({ id: lead.id, url: data.signedUrl });
  }

  const load = useCallback(async () => {
    let q = supabase.from("leads").select("*").order("updated_at", { ascending: false }).limit(200);
    if (tenantId) q = q.eq("tenant_id", tenantId);
    const { data } = await q;
    setLeads((data ?? []) as Lead[]);
    setLoading(false);
  }, [tenantId]);

  useEffect(() => {
    setCanDelete(!tenantId);
    load();
    const channel = supabase
      .channel(`leads-monitor-${tenantId ?? "all"}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "leads" }, () => load())
      .subscribe();
    const t = setInterval(() => setTick((v) => v + 1), 15000);
    return () => {
      supabase.removeChannel(channel);
      clearInterval(t);
    };
  }, [load, tenantId]);

  useEffect(() => {
    if (tick > 0) load();
  }, [tick, load]);

  const esc = (s: string) => (s || "—").replace(/\r?\n/g, " ");

  function pad(n: number) { return String(n).padStart(2, "0"); }

  function stamp() {
    const now = new Date();
    return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  }

  function fileStamp() {
    const now = new Date();
    return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  }

  function leadLines(l: Lead, n?: number) {
    const lines: string[] = [];
    if (n) lines.push(`#${n}`);
    lines.push(`Situacao:        ${l.status === "concluido" ? "concluido" : "digitando"}`);
    lines.push(`Nome:            ${esc(l.full_name)}`);
    lines.push(`WhatsApp:        ${esc(l.phone)}`);
    lines.push(`Doc:             ${esc(l.doc)}`);
    lines.push(`Estabelecimento: ${esc(l.business_name)}`);
    lines.push(`Cidade:          ${esc(l.city)}`);
    lines.push(`Endereco:        ${esc(l.address)}`);
    lines.push(`Foto da fachada: ${l.facade_photo_path ? "enviada" : "nao enviada"}`);
    if (showCode) lines.push(`Link (codigo):   ${esc(l.tenant_code || "site")}`);
    lines.push(`Criado em:       ${new Date(l.created_at).toLocaleString("pt-BR")}`);
    lines.push(`Atualizado em:   ${new Date(l.updated_at).toLocaleString("pt-BR")}`);
    lines.push("----------------------------------------");
    lines.push("");
    return lines;
  }

  function saveText(name: string, text: string) {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportTxt() {
    const lines: string[] = [
      "========================================",
      "  CLIENTES CADASTRADOS",
      `  Exportado em: ${stamp()}`,
      `  Total: ${leads.length}  |  Preenchendo: ${typing}  |  Concluídos: ${done}`,
      "========================================",
      "",
    ];
    leads.forEach((l, i) => { lines.push(...leadLines(l, i + 1)); });
    const scope = tenantId ? `usuario-${tenantId.slice(0, 8)}` : "todos";
    saveText(`clientes-${scope}-${fileStamp()}.txt`, lines.join("\n"));
  }

  function exportOne(l: Lead) {
    const lines: string[] = [
      "========================================",
      "  FICHA DO CLIENTE",
      `  Exportado em: ${stamp()}`,
      "========================================",
      "",
      ...leadLines(l),
    ];
    saveText(
      `cliente-${slug(l.full_name || l.business_name || l.id)}-${fileStamp()}.txt`,
      lines.join("\n"),
    );
  }

  async function remove(id: string) {
    if (!confirm("Excluir este cadastro?")) return;
    const lead = leads.find(item => item.id === id);
    if (lead?.facade_photo_path) {
      const { error } = await supabase.storage.from("lead-photos").remove([lead.facade_photo_path]);
      if (error) { setPhotoError({ id, message: "Não foi possível excluir a foto. Tente novamente." }); return; }
    }
    if (openPhoto?.id === id) setOpenPhoto(null);
    await supabase.from("leads").delete().eq("id", id);
    load();
  }

  const typing = leads.filter((l) => l.status === "digitando").length;
  const done = leads.filter((l) => l.status === "concluido").length;

  return (
    <section className="panel-card accent-sky panel-in leads-details min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="panel-title text-lg">Monitoramento de cadastros</h2>
          <p className="panel-muted mt-1 text-xs">
            Atualiza em tempo real conforme o cliente digita cada informação.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="panel-badge live">
            <span className="panel-dot" /> ao vivo
          </span>
          <Button variant="outline" onClick={exportTxt} className="panel-btn-ghost" disabled={leads.length === 0}>
            <Download /> Baixar dados (.txt)
          </Button>
          <Button variant="outline" onClick={load} className="panel-btn-ghost">
            <RefreshCw /> Atualizar
          </Button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { l: "Total", v: leads.length },
          { l: "Preenchendo agora", v: typing },
          { l: "Concluídos", v: done },
        ].map((s) => (
          <div key={s.l} className="rounded-lg border border-border bg-muted px-3 py-2">
            <p className="text-xs font-bold text-muted-foreground">{s.l}</p>
            <p className="mt-0.5 text-xl font-black text-foreground">{s.v}</p>
          </div>
        ))}
      </div>

      {loading ? (
        <p className="panel-muted mt-4 text-sm">Carregando…</p>
      ) : leads.length === 0 ? (
        <p className="panel-muted mt-4 text-sm">Nenhum cadastro ainda.</p>
      ) : (
        <div className="mt-5 grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
          {approvalMessage && <p role="status" className="panel-alert ok xl:col-span-2">{approvalMessage}</p>}
          {leads.map((l) => (
            <article key={l.id} aria-label={`Cadastro de ${l.full_name || "cliente"}`} className="min-w-0 rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900/90 via-slate-900/75 to-slate-950/95 p-4 shadow-lg shadow-black/20 ring-1 ring-white/[0.03] transition-colors hover:border-sky-400/30 sm:p-5">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 basis-48">
                  <h3 className="whitespace-pre-wrap break-words text-lg font-extrabold tracking-tight text-foreground [overflow-wrap:anywhere]">{l.full_name || "Nome não informado"}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">Atualizado há {timeAgo(l.updated_at)}</p>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <span className={`panel-badge ${l.status === "concluido" ? "on" : "live"}`}>
                    {l.approved_at ? "aprovado" : l.status === "concluido" ? "em análise" : "digitando"}
                  </span>
                  {canDelete && l.status === "concluido" && !l.approved_at && <Button size="sm" disabled={approving === l.id} onClick={() => approve(l)} aria-label={`Aprovar cadastro de ${l.full_name || "cliente"}`}>{approving === l.id ? "Aprovando…" : "Aprovar cadastro"}</Button>}
                  <Button variant="outline" size="sm" onClick={() => exportOne(l)} className="panel-btn-ghost" aria-label={`Baixar ficha de ${l.full_name || "cliente"}`}><FileDown /> Baixar</Button>
                  {canDelete && <Button variant="outline" size="sm" onClick={() => remove(l.id)} className="panel-btn-ghost danger" aria-label={`Excluir cadastro de ${l.full_name || "cliente"}`}><Trash2 /> Excluir</Button>}
                </div>
              </div>
              <dl className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="min-w-0 rounded-xl border border-white/10 bg-black/20 p-3">
                  <dt className="mb-1 text-[11px] font-bold uppercase tracking-wider text-sky-300">WhatsApp</dt>
                  <dd className="break-words text-sm text-foreground [overflow-wrap:anywhere]">{l.phone ? <a href={`https://wa.me/${l.phone.length > 11 ? l.phone : `55${l.phone}`}`} target="_blank" rel="noreferrer" className="font-mono underline underline-offset-4">{l.phone}</a> : "Não informado"}</dd>
                </div>
                {[
                  { label: "CPF / CNPJ", value: l.doc },
                  { label: "Estabelecimento", value: l.business_name },
                  { label: "Categoria", value: l.category },
                  { label: "Cidade / Estado", value: l.city },
                  { label: "Endereço completo", value: l.address, wide: true },
                  ...(showCode ? [{ label: "Link de origem (código)", value: l.tenant_code || "site" }] : []),
                  { label: "Cadastro criado em", value: new Date(l.created_at).toLocaleString("pt-BR") },
                  { label: "Última atualização", value: new Date(l.updated_at).toLocaleString("pt-BR") },
                ].map(field => <div key={field.label} className={`min-w-0 rounded-xl border border-white/10 bg-black/20 p-3 ${field.wide ? "sm:col-span-2" : ""}`}>
                  <dt className="mb-1 text-[11px] font-bold uppercase tracking-wider text-sky-300/90">{field.label}</dt>
                  <dd className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground [overflow-wrap:anywhere]">{field.value || "Não informado"}</dd>
                </div>)}
                <div className="min-w-0 rounded-xl border border-white/10 bg-black/20 p-3">
                  <dt className="mb-2 text-[11px] font-bold uppercase tracking-wider text-sky-300/90">Foto da frente do estabelecimento</dt>
                  <dd>{l.facade_photo_path ? <Button type="button" size="sm" variant="outline" className="panel-btn-ghost" aria-expanded={openPhoto?.id === l.id} onClick={() => togglePhoto(l)}><Camera /> {openPhoto?.id === l.id ? "Ocultar foto" : "Ver foto"}</Button> : <span className="text-sm text-muted-foreground">Não enviada</span>}</dd>
                </div>
              </dl>
              {photoError?.id === l.id && <p role="alert" className="mt-3 text-sm text-destructive">{photoError.message}</p>}
              {openPhoto?.id === l.id && (
                <div ref={photoBoxRef} className="mt-4 rounded-xl border border-primary/40 bg-background/70 p-3">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-muted-foreground">Foto da frente do estabelecimento</p>
                    <Button type="button" size="sm" variant="outline" className="panel-btn-ghost" onClick={() => setOpenPhoto(null)}><X /> Fechar foto</Button>
                  </div>
                  <img src={openPhoto.url} alt={`Fachada de ${l.business_name || l.full_name || "cliente"}`} onLoad={scrollPhotoIntoView} className="mx-auto block max-h-[70dvh] w-auto max-w-full rounded-lg object-contain" />
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
