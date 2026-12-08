import { useEffect, useState } from "react";
import { Download, FileUp, Smartphone, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { COMODATO_APK_KEY, validateApk } from "../../supabase/functions/_shared/comodato-validation";

export default function ComodatoManager() {
  const [path, setPath] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function load() {
    const { data, error } = await supabase.from("site_settings").select("value").eq("key", COMODATO_APK_KEY).maybeSingle();
    if (error) setError("Não foi possível carregar o APK salvo.");
    else setPath(data?.value ?? "");
    setBusy(false);
  }
  useEffect(() => { void load(); }, []);
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) return;
    const form = e.currentTarget;
    setBusy(true); setError(""); setMessage("");
    let uploaded = "";
    try {
      validateApk(file.name, file.size);
      const header = new Uint8Array(await file.slice(0, 4).arrayBuffer());
      if (header[0] !== 0x50 || header[1] !== 0x4b || header[2] !== 0x03 || header[3] !== 0x04) throw new Error("O arquivo não tem o formato de um APK. Selecione o aplicativo original.");
      const next = `comodato/${crypto.randomUUID()}.apk`;
      const { error: uploadError } = await supabase.storage.from("apks").upload(next, file, { contentType: "application/vnd.android.package-archive" });
      if (uploadError) throw new Error("Não foi possível enviar o APK. Confira sua conexão e tente novamente.");
      uploaded = next;
      const { error: saveError } = await supabase.from("site_settings").upsert({ key: COMODATO_APK_KEY, value: next });
      if (saveError) throw new Error("Não foi possível salvar o APK no painel.");
      const previous = path; setPath(next); uploaded = ""; setFile(null); form.reset();
      setMessage("APK salvo. O botão Validação Comodato já está disponível para os clientes.");
      if (previous) await supabase.storage.from("apks").remove([previous]);
    } catch (e) {
      if (uploaded) await supabase.storage.from("apks").remove([uploaded]);
      setError(e instanceof Error ? e.message : "Não foi possível salvar o APK.");
    } finally { setBusy(false); }
  }
  async function remove() {
    if (!window.confirm("Remover o APK de Comodato? Os clientes não poderão baixá-lo até você enviar outro.")) return;
    setBusy(true); setError(""); setMessage("");
    const { error } = await supabase.from("site_settings").upsert({ key: COMODATO_APK_KEY, value: "" });
    if (error) setError("Não foi possível remover o APK.");
    else { await supabase.storage.from("apks").remove([path]); setPath(""); setMessage("APK removido."); }
    setBusy(false);
  }
  async function download() {
    setError("");
    const { data, error } = await supabase.storage.from("apks").createSignedUrl(path, 120, { download: "validacao-comodato.apk" });
    if (error || !data) setError("Não foi possível baixar o arquivo.");
    else window.location.assign(data.signedUrl);
  }
  return <section className="space-y-5">
    <h2 className="panel-title flex items-center gap-2 text-xl"><Smartphone />Validação Comodato</h2>
    {error && <p role="alert" className="panel-alert bad">{error}</p>}
    {message && <p role="status" className="panel-alert ok">{message}</p>}
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
      <div><h3 className="panel-title">Aplicativo do cliente · Android</h3><p className="panel-muted mt-1 text-sm">{path ? "APK disponível para os clientes" : "Nenhum APK enviado"}</p></div>
      {path && <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy} onClick={download}><Download />Baixar APK atual</Button><Button variant="destructive" disabled={busy} onClick={remove}><Trash2 />Remover APK</Button></div>}
    </div>
    <form onSubmit={save} className="space-y-4">
      <div><label htmlFor="comodato-apk" className="panel-label">{path ? "Substituir APK" : "Enviar APK"}</label><input id="comodato-apk" type="file" accept=".apk,application/vnd.android.package-archive" disabled={busy} onChange={e => setFile(e.target.files?.[0] ?? null)} className="panel-input" /><p className="panel-muted mt-2 text-xs">Arquivo .apk · até 150 MB</p></div>
      <Button type="submit" disabled={busy || !file}><FileUp />{busy ? "Aguarde…" : "Salvar APK de Comodato"}</Button>
    </form>
  </section>;
}