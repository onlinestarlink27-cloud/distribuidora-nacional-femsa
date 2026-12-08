import { useEffect, useState } from "react";
import { Download, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requestComodato } from "@/lib/comodato";

export default function ComodatoDownload() {
  const [available, setAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { requestComodato().then(data => setAvailable(data.available)).catch(e => setError(e.message)).finally(() => setLoading(false)); }, []);
  async function download() {
    setBusy(true); setError("");
    try {
      const data = await requestComodato(true);
      if (!data.available || !data.url) { setAvailable(false); throw new Error("O aplicativo ainda não está disponível."); }
      window.location.assign(data.url);
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível baixar o aplicativo."); }
    finally { setBusy(false); }
  }
  return <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-border py-5">
    <div className="flex min-w-0 items-center gap-3"><span className="metric-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"><Smartphone className="h-5 w-5" /></span><div><h2 className="text-base font-black">Comodato</h2><p className="text-xs text-muted-foreground">{loading ? "Consultando aplicativo…" : available ? "Aplicativo para Android" : "Aplicativo ainda não disponibilizado"}</p></div></div>
    <Button onClick={download} disabled={loading || busy || (!available && !error)} className="h-12 w-full gap-2 px-5 font-bold sm:w-auto"><Download />{busy ? "Preparando download…" : "Validação Comodato"}</Button>
    {error && <p role="alert" className="w-full text-sm text-destructive">{error}</p>}
  </div>;
}