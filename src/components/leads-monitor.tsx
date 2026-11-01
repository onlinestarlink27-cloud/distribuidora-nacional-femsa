import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Camera, Download, RefreshCw, Trash2, X } from "lucide-react";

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
};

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
  const [photoView, setPhotoView] = useState<{ url: string; name: string } | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  async function viewPhoto(lead: Lead) {
    if (!lead.facade_photo_path) return;
    setPhotoError(null);
    const { data, error } = await supabase.storage.from("lead-photos").createSignedUrl(lead.facade_photo_path, 300);
    if (error || !data) { setPhotoError("Não foi possível abrir a foto. Tente novamente."); return; }
    setPhotoView({ url: data.signedUrl, name: lead.business_name || lead.full_name });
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

  function exportTxt() {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const stamp = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const esc = (s: string) => (s || "—").replace(/\r?\n/g, " ");
    const lines: string[] = [
      "========================================",
      "  CLIENTES CADASTRADOS",
      `  Exportado em: ${stamp}`,
      `  Total: ${leads.length}  |  Preenchendo: ${typing}  |  Concluídos: ${done}`,
      "========================================",
      "",
    ];
    leads.forEach((l, i) => {
      lines.push(`#${i + 1}`);
      lines.push(`Situacao:        ${l.status === "concluido" ? "concluido" : "digitando"}`);
      lines.push(`Nome:            ${esc(l.full_name)}`);
      lines.push(`WhatsApp:        ${esc(l.phone)}`);
      lines.push(`Doc:             ${esc(l.doc)}`);
      lines.push(`Estabelecimento: ${esc(l.business_name)}`);
      lines.push(`Cidade:          ${esc(l.city)}`);
      lines.push(`Endereco:        ${esc(l.address)}`);
      if (showCode) lines.push(`Link (codigo):   ${esc(l.tenant_code || "site")}`);
      lines.push(`Criado em:       ${new Date(l.created_at).toLocaleString("pt-BR")}`);
      lines.push(`Atualizado em:   ${new Date(l.updated_at).toLocaleString("pt-BR")}`);
      lines.push("----------------------------------------");
      lines.push("");
    });
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const scope = tenantId ? `usuario-${tenantId.slice(0, 8)}` : "todos";
    a.href = url;
    a.download = `clientes-${scope}-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function remove(id: string) {
    if (!confirm("Excluir este cadastro?")) return;
    const lead = leads.find(item => item.id === id);
    if (lead?.facade_photo_path) {
      const { error } = await supabase.storage.from("lead-photos").remove([lead.facade_photo_path]);
      if (error) { setPhotoError("Não foi possível excluir a foto. Tente novamente."); return; }
    }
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
        <div className="mt-5 min-w-0 divide-y divide-border">
          {leads.map((l) => (
            <article key={l.id} aria-label={`Cadastro de ${l.full_name || "cliente"}`} className="min-w-0 py-6 first:pt-0">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 basis-48">
                  <h3 className="whitespace-pre-wrap break-words text-lg font-bold text-foreground [overflow-wrap:anywhere]">{l.full_name || "Nome não informado"}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">Atualizado há {timeAgo(l.updated_at)}</p>
                </div>
                <span className={`panel-badge ${l.status === "concluido" ? "on" : "live"}`}>
                  {l.status === "concluido" ? "concluído" : "digitando"}
                </span>
                {canDelete && <Button variant="outline" size="sm" onClick={() => remove(l.id)} className="panel-btn-ghost danger" aria-label={`Excluir cadastro de ${l.full_name || "cliente"}`}><Trash2 /> Excluir</Button>}
              </div>
              <dl className="grid min-w-0 grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2">
                <div className="min-w-0">
                  <dt className="mb-1 text-xs font-semibold text-muted-foreground">WhatsApp</dt>
                  <dd className="break-words text-sm text-foreground [overflow-wrap:anywhere]">{l.phone ? <a href={`https://wa.me/${l.phone.length > 11 ? l.phone : `55${l.phone}`}`} target="_blank" rel="noreferrer" className="font-mono underline underline-offset-4">{l.phone}</a> : "Não informado"}</dd>
                </div>
                {[
                  { label: "CPF / CNPJ", value: l.doc },
                  { label: "Estabelecimento", value: l.business_name },
                  { label: "Cidade / Estado", value: l.city },
                  { label: "Endereço completo", value: l.address, wide: true },
                  ...(showCode ? [{ label: "Link de origem (código)", value: l.tenant_code || "site" }] : []),
                  { label: "Cadastro criado em", value: new Date(l.created_at).toLocaleString("pt-BR") },
                  { label: "Última atualização", value: new Date(l.updated_at).toLocaleString("pt-BR") },
                ].map(field => <div key={field.label} className={`min-w-0 ${field.wide ? "md:col-span-2" : ""}`}>
                  <dt className="mb-1 text-xs font-semibold text-muted-foreground">{field.label}</dt>
                  <dd className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground [overflow-wrap:anywhere]">{field.value || "Não informado"}</dd>
                </div>)}
                <div className="min-w-0">
                  <dt className="mb-2 text-xs font-semibold text-muted-foreground">Foto da frente do estabelecimento</dt>
                  <dd>{l.facade_photo_path ? <Button type="button" size="sm" variant="outline" className="panel-btn-ghost" onClick={() => viewPhoto(l)}><Camera /> Ver foto</Button> : <span className="text-sm text-muted-foreground">Não enviada</span>}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      )}
      {photoError && <p role="alert" className="mt-3 text-sm text-destructive">{photoError}</p>}
      {photoView && (
        <div role="dialog" aria-modal="true" aria-label="Foto da fachada" className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/70 p-4" onClick={() => setPhotoView(null)}>
          <div className="w-full max-w-3xl rounded-lg bg-background p-4 text-foreground" onClick={e => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between gap-3"><h3 className="font-semibold">{photoView.name}</h3><Button size="icon" variant="ghost" aria-label="Fechar foto" onClick={() => setPhotoView(null)}><X /></Button></div>
            <img src={photoView.url} alt={`Fachada de ${photoView.name}`} className="max-h-[75dvh] w-full object-contain" />
          </div>
        </div>
      )}
    </section>
  );
}
