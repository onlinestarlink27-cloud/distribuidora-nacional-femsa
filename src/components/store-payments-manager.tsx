import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Save, CreditCard } from "lucide-react";
import { emptyPayments, isWebUrl, loadStorePayments, PAYMENT_SETTINGS_KEY } from "@/lib/store-payments";

export default function StorePaymentsManager() {
  const [settings, setSettings] = useState({ ...emptyPayments });
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    loadStorePayments().then(data => { setSettings(data); setLoaded(true); }).catch(() => setError("Não foi possível carregar os pagamentos. Reabra esta aba para tentar novamente.")).finally(() => setLoading(false));
  }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const next = Object.fromEntries(Object.entries(settings).map(([key, value]) => [key, value.trim()]));
      for (const url of [next.paymentUrl, next.boletoUrl]) {
        if (url && !isWebUrl(url)) throw new Error("Informe links completos, começando com https:// ou http://.");
      }
      if (next.pixKey && !next.beneficiary) throw new Error("Informe o nome do beneficiário do Pix.");
      const { error } = await supabase.from("site_settings").upsert({ key: PAYMENT_SETTINGS_KEY, value: JSON.stringify(next) }, { onConflict: "key" });
      if (error) throw error;
      setMessage("Meios de pagamento salvos!");
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  }
  return <section className="panel-card accent-emerald panel-in">
    <h2 className="panel-title flex items-center gap-2 text-lg"><CreditCard /> Pagamentos da loja</h2>
    <p className="panel-muted mt-2 text-sm">Dados públicos para seus clientes. Pix e boleto precisam de sua conferência; links externos recebem na conta cadastrada no serviço de pagamento. Não coloque senhas ou dados de acesso bancário.</p>
    {error && <p role="alert" className="panel-alert bad mt-3">{error}</p>}
    {message && <p role="status" className="panel-alert ok mt-3">{message}</p>}
    <form onSubmit={save} className="mt-4 grid gap-4 sm:grid-cols-2">
      <div><label htmlFor="pix-key" className="panel-label">Chave Pix</label><input id="pix-key" className="panel-input" value={settings.pixKey} onChange={e => setSettings({ ...settings, pixKey: e.target.value })} /></div>
      <div><label htmlFor="pix-beneficiary" className="panel-label">Beneficiário do Pix</label><input id="pix-beneficiary" className="panel-input" value={settings.beneficiary} onChange={e => setSettings({ ...settings, beneficiary: e.target.value })} /></div>
      <div className="sm:col-span-2"><label htmlFor="pix-code" className="panel-label">Código Pix copia e cola (opcional)</label><textarea id="pix-code" rows={3} maxLength={1000} className="panel-input" placeholder="Cole aqui o código copia e cola gerado no seu banco" value={settings.pixCode} onChange={e => setSettings({ ...settings, pixCode: e.target.value })} /></div>
      <div><label htmlFor="payment-url" className="panel-label">Link de pagamento</label><input id="payment-url" type="url" className="panel-input" placeholder="https://" value={settings.paymentUrl} onChange={e => setSettings({ ...settings, paymentUrl: e.target.value })} /></div>
      <div><label htmlFor="boleto-url" className="panel-label">Link para emitir ou consultar boleto</label><input id="boleto-url" type="url" className="panel-input" placeholder="https://" value={settings.boletoUrl} onChange={e => setSettings({ ...settings, boletoUrl: e.target.value })} /></div>
      <p className="panel-muted text-xs sm:col-span-2">Use um link que emita o boleto correto para cada compra, não um boleto fixo reutilizado para vários pedidos.</p>
      <div className="sm:col-span-2"><label htmlFor="payment-instructions" className="panel-label">Orientações de pagamento (opcional)</label><textarea id="payment-instructions" rows={3} maxLength={2000} className="panel-input" value={settings.instructions} onChange={e => setSettings({ ...settings, instructions: e.target.value })} /></div>
      <Button type="submit" disabled={busy || loading || !loaded} className="panel-btn sm:col-span-2"><Save />{busy ? "Salvando..." : loading ? "Carregando..." : "Salvar pagamentos"}</Button>
    </form>
  </section>;
}