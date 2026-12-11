import { useEffect, useState } from "react";
import merchantPhone from "@/assets/merchant-phone-detail.jpg.asset.json";
import { ArrowRight, Check, Smartphone } from "lucide-react";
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

  return <section className="merchant-comodato-banner mt-6" aria-label="Validar meu comodato">
    <div className="merchant-comodato-header">
      <img src={merchantPhone.url} alt="" aria-hidden className="merchant-comodato-photo" />
      <div className="merchant-comodato-copy">
        <span className="merchant-comodato-check" aria-hidden><Check /></span>
        <div>
          <h2>Validar meu comodato</h2>
          <p>Valide seu comodato no aplicativo para continuar aproveitando todos os benefícios do Juntos+.</p>
          {status && <p className="merchant-comodato-status" role="status">{status}</p>}
        </div>
      </div>
      <Button onClick={download} disabled={loading || busy || (!available && !error)} className="comodato-cta merchant-comodato-button">
        <Smartphone />{busy ? "Preparando download…" : "Validar comodato agora"}<ArrowRight />
      </Button>
    </div>
    <details className="merchant-comodato-details">
      <summary>Validação do comodato – Juntos+</summary>
      <div className="px-5 pb-5">
      <p className="action-tag">Etapa obrigatória</p>
      <h3 className="mt-2 text-sm font-black uppercase tracking-[0.12em] text-gold">Validação do comodato – Juntos+</h3>
      <p className="mt-3 text-sm leading-6">Para liberar seu acesso às compras e aos benefícios exclusivos do Grupo Juntos+, é necessário realizar primeiro a validação do seu cadastro de comodato.</p>
      <p className="mt-3 text-sm leading-6">📲 Clique no botão de validação, siga as instruções apresentadas e conclua todas as etapas solicitadas.</p>
      <p className="mt-3 text-sm leading-6">Após a validação, seu acesso estará habilitado conforme a aprovação do cadastro.</p>
      <p className="mt-4 rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm font-semibold leading-6">Atenção: A validação é uma etapa obrigatória para dar continuidade ao processo e liberar o acesso às funcionalidades do programa Juntos+.</p>
      </div>
    </details>
    {error && <p role="alert" className="border-t border-border px-5 py-3 text-sm text-destructive">{error}</p>}
  </section>;
}
