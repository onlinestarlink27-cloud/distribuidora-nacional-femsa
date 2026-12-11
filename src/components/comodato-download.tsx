import { useEffect, useState } from "react";
import merchantPhone from "@/assets/merchant-phone-detail.jpg.asset.json";
import { Download, ShieldCheck } from "lucide-react";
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
  const status = loading ? "Consultando aplicativo…" : available ? "" : "Aplicativo ainda não disponibilizado";

  return <section className="premium-panel mt-6 overflow-hidden rounded-3xl border border-border">
    <div className="merchant-comodato-header flex flex-wrap items-center justify-between gap-4 px-5 py-5">
      <img src={merchantPhone.url} alt="" aria-hidden className="merchant-comodato-photo" />
      <div className="flex min-w-0 items-center gap-3">
        <span className="metric-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"><ShieldCheck className="h-5 w-5" /></span>
        <div className="min-w-0">
          <h2 className="text-base font-black uppercase tracking-wide">Validar meu comodato</h2>
          {status && <p className="text-xs text-muted-foreground">{status}</p>}
        </div>
      </div>
      <Button onClick={download} disabled={loading || busy || (!available && !error)} className="comodato-cta h-12 w-full gap-2 border-0 px-5 text-sm font-black uppercase tracking-wide sm:w-auto">
        <Download />{busy ? "Preparando download…" : "Validar meu comodato"}
      </Button>
    </div>
    <div className="border-t border-border px-5 py-5">
      <p className="action-tag">Etapa obrigatória</p>
      <h3 className="mt-2 text-sm font-black uppercase tracking-[0.12em] text-gold">Validação do comodato – Juntos+</h3>
      <p className="mt-3 text-sm leading-6">Para liberar seu acesso às compras e aos benefícios exclusivos do Grupo Juntos+, é necessário realizar primeiro a validação do seu cadastro de comodato.</p>
      <p className="mt-3 text-sm leading-6">📲 Clique no botão de validação, siga as instruções apresentadas e conclua todas as etapas solicitadas.</p>
      <p className="mt-3 text-sm leading-6">Após a validação, seu acesso estará habilitado conforme a aprovação do cadastro.</p>
      <p className="mt-4 rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm font-semibold leading-6">Atenção: A validação é uma etapa obrigatória para dar continuidade ao processo e liberar o acesso às funcionalidades do programa Juntos+.</p>
    </div>
    {error && <p role="alert" className="border-t border-border px-5 py-3 text-sm text-destructive">{error}</p>}
  </section>;
}
