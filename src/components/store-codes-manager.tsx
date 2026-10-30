import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Copy, KeyRound, RefreshCw } from "lucide-react";

type AccessCode = { id: string; customer_name: string; code: string; active: boolean };
export default function StoreCodesManager() {
  const [codes, setCodes] = useState<AccessCode[]>([]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function load() {
    const { data, error } = await supabase.from("store_access_codes").select("id,customer_name,code,active").order("created_at", { ascending: false });
    if (error) { setError("Não foi possível carregar os códigos."); return; }
    setCodes(data ?? []);
  }
  useEffect(() => { void load(); }, []);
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
    <ul className="divide-y divide-border">{codes.map(c => <li key={c.id} className="flex flex-wrap items-center gap-3 py-4">
      <div className="min-w-0 flex-1"><p className="panel-title break-words">{c.customer_name}</p><p className="mt-1 break-all font-mono text-sm">{c.code}</p><p className="panel-muted mt-1 text-xs">{c.active ? "Ativo" : "Desativado"}</p></div>
      <Button variant="outline" size="icon" aria-label={`Copiar código de ${c.customer_name}`} onClick={() => copy(c.code)}><Copy /></Button>
      <Button variant={c.active ? "destructive" : "default"} disabled={busy} onClick={() => toggle(c)}>{c.active ? "Desativar" : "Ativar"}</Button>
    </li>)}</ul>
  </section>;
}