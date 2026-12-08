import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { BadgeCheck, Copy, ImagePlus, KeyRound, RefreshCw, Trash2, UserRound } from "lucide-react";

type AccessCode = { id: string; customer_name: string; code: string; active: boolean; photo_path: string | null; background_path: string | null; comodato_validated_at: string | null };
type Slot = "photo_path" | "background_path";
async function signed(path: string | null | undefined) {
  if (!path) return "";
  const { data } = await supabase.storage.from("customer-photos").createSignedUrl(path, 3600);
  return data?.signedUrl ?? "";
}
function ext(f: File) { return (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "jpg"; }
export default function StoreCodesManager() {
  const [codes, setCodes] = useState<AccessCode[]>([]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function load() {
    const { data, error } = await supabase.from("store_access_codes").select("id,customer_name,code,active,photo_path,background_path,comodato_validated_at").order("created_at", { ascending: false });
    if (error) { setError("Não foi possível carregar os códigos."); return; }
    setCodes(data ?? []);
    const entries = await Promise.all((data ?? []).flatMap(c => [[`${c.id}:p`, c.photo_path], [`${c.id}:b`, c.background_path]] as [string, string | null][]).map(async ([k, p]) => [k, await signed(p)] as const));
    setPreviews(Object.fromEntries(entries) as Record<string, string>);
    const { data: g } = await supabase.from("site_settings").select("value").eq("key", "customer_area_background").maybeSingle();
    setGlobalBg(g?.value ?? ""); setGlobalPreview(await signed(g?.value));
  }
  useEffect(() => { void load(); }, []);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [globalBg, setGlobalBg] = useState("");
  const [globalPreview, setGlobalPreview] = useState("");
  async function upload(file: File, folder: string) {
    if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) throw new Error("Envie uma imagem de até 8 MB.");
    const path = `${folder}/${crypto.randomUUID()}.${ext(file)}`;
    const { error } = await supabase.storage.from("customer-photos").upload(path, file, { contentType: file.type });
    if (error) throw error;
    return path;
  }
  async function setSlot(c: AccessCode, slot: Slot, file: File | null) {
    setBusy(true); setError(""); setMessage("");
    try {
      const path = file ? await upload(file, c.id) : null;
      const { error } = await supabase.from("store_access_codes").update(slot === "photo_path" ? { photo_path: path } : { background_path: path }).eq("id", c.id);
      if (error) throw error;
      if (c[slot]) await supabase.storage.from("customer-photos").remove([c[slot] as string]);
      setMessage(file ? "Foto salva!" : "Foto removida."); await load();
    } catch (e) { setError(e instanceof Error && e.message.includes("8 MB") ? e.message : "Não foi possível salvar a foto."); }
    finally { setBusy(false); }
  }
  async function setGlobal(file: File | null) {
    setBusy(true); setError(""); setMessage("");
    try {
      const path = file ? await upload(file, "fundo") : "";
      const { error } = await supabase.from("site_settings").upsert({ key: "customer_area_background", value: path });
      if (error) throw error;
      if (globalBg) await supabase.storage.from("customer-photos").remove([globalBg]);
      setMessage(file ? "Fundo salvo!" : "Fundo removido."); await load();
    } catch { setError("Não foi possível salvar o fundo."); }
    finally { setBusy(false); }
  }
  const pick = (label: string, onFile: (f: File) => void) => <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-semibold hover:bg-muted">
    <ImagePlus className="h-4 w-4" />{label}<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onFile(f); }} /></label>;
  async function generate(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const { data, error } = await supabase.rpc("generate_store_access_code", { customer_name: name });
      if (error) throw error;
      setMessage(`Código gerado: ${data}`); setName(""); await load();
    } catch { setError("Não foi possível gerar o código. Confira seu acesso administrativo e tente novamente."); }
    finally { setBusy(false); }
  }
  async function toggle(c: AccessCode) {
    setBusy(true); setError("");
    const { error } = await supabase.from("store_access_codes").update({ active: !c.active }).eq("id", c.id);
    if (error) setError("Não foi possível alterar o código."); else await load();
    setBusy(false);
  }
  async function toggleComodato(c: AccessCode) {
    const validating = !c.comodato_validated_at;
    if (!validating && !window.confirm(`Tirar a validação do comodato de ${c.customer_name}? As compras dele ficam bloqueadas de novo.`)) return;
    setBusy(true); setError(""); setMessage("");
    const { error } = await supabase.from("store_access_codes").update({ comodato_validated_at: validating ? new Date().toISOString() : null }).eq("id", c.id);
    if (error) setError("Não foi possível alterar a validação do comodato.");
    else { setMessage(validating ? `Comodato de ${c.customer_name} validado. A validação sumiu da área dele e a compra de ativação (mínimo R$ 200,00) está liberada.` : "Validação removida."); await load(); }
    setBusy(false);
  }
  async function remove(c: AccessCode) {
    if (!window.confirm(`Excluir o código de ${c.customer_name}? Os pedidos desse cliente também serão apagados e ele não consegue mais entrar na loja.`)) return;
    setBusy(true); setError(""); setMessage("");
    const { error } = await supabase.from("store_access_codes").delete().eq("id", c.id);
    if (error) setError("Não foi possível excluir o código.");
    else {
      const files = [c.photo_path, c.background_path].filter(Boolean) as string[];
      if (files.length) await supabase.storage.from("customer-photos").remove(files);
      setMessage("Código excluído."); await load();
    }
    setBusy(false);
  }
  async function copy(code: string) {
    try { await navigator.clipboard.writeText(code); setMessage("Código copiado!"); }
    catch { setError("Não foi possível copiar. Selecione o código e copie manualmente."); }
  }
  return <section className="space-y-5">
    <h2 className="panel-title flex items-center gap-2 text-xl"><KeyRound />Códigos de compra</h2>
    {error && <p role="alert" className="panel-alert bad">{error}</p>}
    {message && <p role="status" className="panel-alert ok">{message}</p>}
    <form onSubmit={generate} className="flex flex-wrap items-end gap-3">
      <div className="min-w-0 flex-1"><label className="panel-label" htmlFor="code-customer-name">Nome do cliente</label><input id="code-customer-name" required maxLength={120} value={name} onChange={e => setName(e.target.value)} className="panel-input" /></div>
      <Button disabled={busy} type="submit"><KeyRound />{busy ? "Aguarde…" : "Gerar código"}</Button>
      <Button type="button" variant="outline" onClick={load} aria-label="Atualizar códigos" size="icon"><RefreshCw /></Button>
    </form>
    <div className="rounded-xl border border-border p-4">
      <p className="panel-title">Fundo da área do cliente</p>
      <p className="panel-muted mt-1 text-xs">Foto que aparece atrás do topo vermelho para todos os clientes (cada cliente pode ter um fundo próprio abaixo).</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <div className="h-16 w-32 overflow-hidden rounded-lg bg-primary">{globalPreview && <img src={globalPreview} alt="Fundo atual" className="h-full w-full object-cover" />}</div>
        {pick(globalBg ? "Trocar fundo" : "Enviar fundo", f => void setGlobal(f))}
        {globalBg && <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setGlobal(null)}><Trash2 />Remover</Button>}
      </div>
    </div>
    <ul className="divide-y divide-border">{codes.map(c => <li key={c.id} className="flex flex-wrap items-center gap-3 py-4">
      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">{previews[`${c.id}:p`] ? <img src={previews[`${c.id}:p`]} alt={`Foto de ${c.customer_name}`} className="h-full w-full object-cover" /> : <UserRound className="text-muted-foreground" />}</div>
      <div className="min-w-0 flex-1"><p className="panel-title break-words">{c.customer_name}</p><p className="mt-1 break-all font-mono text-sm">{c.code}</p><p className="panel-muted mt-1 text-xs">{c.active ? "Ativo" : "Desativado"} · {c.comodato_validated_at ? "Comodato validado" : "Comodato pendente"}{c.background_path ? " · fundo próprio" : ""}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {pick(c.photo_path ? "Trocar foto do cliente" : "Enviar foto do cliente", f => void setSlot(c, "photo_path", f))}
          {c.photo_path && <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => setSlot(c, "photo_path", null)}><Trash2 />Foto</Button>}
          {pick(c.background_path ? "Trocar fundo" : "Fundo próprio", f => void setSlot(c, "background_path", f))}
          {c.background_path && <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => setSlot(c, "background_path", null)}><Trash2 />Fundo</Button>}
        </div></div>
      <Button variant="outline" size="icon" aria-label={`Copiar código de ${c.customer_name}`} onClick={() => copy(c.code)}><Copy /></Button>
      <Button variant={c.comodato_validated_at ? "outline" : "default"} disabled={busy} aria-label={`${c.comodato_validated_at ? "Desfazer validação do comodato de" : "Validar comodato de"} ${c.customer_name}`} onClick={() => toggleComodato(c)}><BadgeCheck />{c.comodato_validated_at ? "Desfazer validação" : "Validar comodato"}</Button>
      <Button variant={c.active ? "destructive" : "default"} disabled={busy} onClick={() => toggle(c)}>{c.active ? "Desativar" : "Ativar"}</Button>
      <Button variant="destructive" disabled={busy} aria-label={`Excluir código de ${c.customer_name}`} onClick={() => remove(c)}><Trash2 />Excluir</Button>
    </li>)}</ul>
  </section>;
}