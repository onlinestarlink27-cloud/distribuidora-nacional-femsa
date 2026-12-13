import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { emptyPayments, loadStorePayments, type StorePayments } from "@/lib/store-payments";
import { ShieldCheck, ArrowLeft, CalendarClock, CalendarCheck, Check, ChevronDown, ChevronRight, CircleDollarSign, Clock, MessageSquareText, Package, PackageCheck, Receipt, RefreshCw, ShoppingBag, Store, Truck, X, ArrowUpRight, MessageCircle, Award, Wifi, LockKeyhole, CreditCard, Copy, Barcode, QrCode } from "lucide-react";
import merchantBottles from "@/assets/merchant-bottles-detail.jpg.asset.json";
import merchantCan from "@/assets/merchant-can-detail.jpg.asset.json";
import merchantSupport from "@/assets/merchant-support-detail.jpg.asset.json";
import cokeLogo from "@/assets/merchant-brand.jpg.asset.json";
import whatsappGlyph from "@/assets/whatsapp-glyph-white-crop.png.asset.json";
import { Button } from "@/components/ui/button";
import ComodatoDownload from "@/components/comodato-download";
import { ACTIVATION_MINIMUM, isFirstPurchase } from "@/lib/activation";
import { formatPrice } from "@/lib/products";
import { loadCustomerArea, loadCustomerImages, type CustomerArea as Area, type CustomerOrder } from "@/lib/store-orders";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL, canPayOrder, customerTier, formatDateTime, formatDay, isOpenOrder, summarizeOrders, type OrderStatus } from "@/lib/order-summary";

const STEPS: { status: OrderStatus; label: string; icon: typeof Check }[] = [
  { status: "recebido", label: "Recebido", icon: Receipt },
  { status: "confirmado", label: "Confirmado", icon: Check },
  { status: "em_entrega", label: "Em entrega", icon: Truck },
  { status: "entregue", label: "Entregue", icon: PackageCheck },
];
const FILTERS = [
  { id: "all", label: "Todos" },
  { id: "open", label: "Em andamento" },
  { id: "delivered", label: "Entregues" },
  { id: "cancelled", label: "Cancelados" },
] as const;
type Filter = (typeof FILTERS)[number]["id"];
const TIERS = [
  { name: "Bronze", range: "até R$ 1 mil" },
  { name: "Prata", range: "R$ 1 mil a 5 mil" },
  { name: "Ouro", range: "acima de R$ 5 mil" },
];

function upperFirst(t: string) { return t.charAt(0).toUpperCase() + t.slice(1); }

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? "").join("") || "C";
}

function StatusBadge({ status }: { status: OrderStatus }) {
  const tone = status === "entregue" ? "order-badge-success" : status === "cancelado" ? "order-badge-muted" : status === "em_entrega" ? "order-badge-primary" : "order-badge-warning";
  return <span className={`order-badge ${tone}`}>{ORDER_STATUS_LABEL[status]}</span>;
}

function Tracker({ status }: { status: OrderStatus }) {
  if (status === "cancelado") return <div className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-xs font-semibold text-muted-foreground"><X className="h-4 w-4" />Este pedido foi cancelado e não entra no seu total.</div>;
  const current = STEPS.findIndex(s => s.status === status);
  return <ol className="grid grid-cols-4" aria-label={`Andamento: ${ORDER_STATUS_LABEL[status]}`}>
    {STEPS.map((s, i) => {
      const done = i <= current; const Icon = s.icon;
      return <li key={s.status} className="relative flex flex-col items-center text-center">
        {i > 0 && <span aria-hidden className={`absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${i <= current ? "bg-primary" : "bg-border"}`} />}
        <span className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 ${done ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground"} ${i === current ? "ring-4 ring-primary/15" : ""}`}><Icon className="h-4 w-4" /></span>
        <span className={`mt-1.5 text-[10px] font-semibold leading-3 sm:text-xs ${done ? "text-card-foreground" : "text-muted-foreground"}`}>{s.label}</span>
      </li>;
    })}
  </ol>;
}

function DeliveryLine({ order }: { order: CustomerOrder }) {
  if (order.status === "entregue") return <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm"><CalendarCheck className="h-4 w-4 text-success" /><span className="text-muted-foreground">Entregue em</span><strong>{order.delivery_date ? formatDay(order.delivery_date, { day: "2-digit", month: "long", year: "numeric" }) : order.delivered_at ? formatDateTime(order.delivered_at) : ""}</strong></p>;
  if (order.status === "cancelado") return null;
  if (order.delivery_date) return <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm"><CalendarClock className="h-4 w-4 text-primary" /><span className="text-muted-foreground">Entrega prevista</span><strong>{upperFirst(formatDay(order.delivery_date, { weekday: "long", day: "2-digit", month: "long" }))}</strong></p>;
  return <p className="flex items-center gap-2 text-sm text-muted-foreground"><Clock className="h-4 w-4" />Data de entrega a definir pela distribuidora</p>;
}

function PayOrderDialog({ order, payments, phone, error, onClose }: { order: CustomerOrder; payments: StorePayments | null; phone: string; error: string; onClose: () => void }) {
  const [copied, setCopied] = useState("");
  const [copyError, setCopyError] = useState("");
  async function copy(value: string, which: string) {
    try { await navigator.clipboard.writeText(value); setCopied(which); setCopyError(""); }
    catch { setCopyError("Não foi possível copiar. Selecione o texto e copie manualmente."); }
  }
  const hasPayments = !!payments && !!(payments.pixCode || payments.boletoUrl || payments.boletoCode);
  const digits = phone.replace(/\D/g, "");
  const receiptMsg = `Olá! Segue o comprovante de pagamento do pedido nº ${order.order_number}, no valor de ${formatPrice(order.total)}.`;
  return <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl p-0">
      <div className="bg-primary px-5 py-5 text-primary-foreground">
        <DialogTitle className="text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground/80">Pagar pedido #{order.order_number}</DialogTitle>
        <p className="mt-1 text-3xl font-black tracking-tight">{formatPrice(order.total)}</p>
        <DialogDescription className="mt-1 text-sm text-primary-foreground/85">{order.item_count} {order.item_count === 1 ? "fardo" : "fardos"} · {order.items.length} {order.items.length === 1 ? "produto" : "produtos"}</DialogDescription>
      </div>
      <div className="space-y-3 px-5 py-5">
        {!payments && !error && <div className="h-24 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {payments && !hasPayments && <p className="rounded-xl border border-border px-3 py-2 text-sm text-muted-foreground">A distribuidora ainda não cadastrou as formas de pagamento. Solicite os dados pelo WhatsApp.</p>}
        {payments?.pixCode && <div className="rounded-xl border border-border p-3">
          <div className="flex items-center justify-between gap-2"><strong className="flex items-center gap-2 text-sm"><QrCode className="h-4 w-4 text-primary" />Pix copia e cola</strong><Button size="sm" onClick={() => copy(payments.pixCode, "code")}><Copy />{copied === "code" ? "Copiado" : "Copiar código"}</Button></div>
          <p className="mt-2 max-h-20 overflow-y-auto break-all text-xs text-muted-foreground">{payments.pixCode}</p>
          <p className="mt-1 text-xs text-muted-foreground">Cole no aplicativo do seu banco e confira o valor de {formatPrice(order.total)}.</p>
        </div>}
        {payments?.boletoCode && <div className="rounded-xl border border-border p-3"><div className="flex items-center justify-between gap-2"><strong className="flex items-center gap-2 text-sm"><Barcode className="h-4 w-4 text-primary" />Código do boleto</strong><Button size="sm" variant="outline" onClick={() => copy(payments.boletoCode, "boleto")}><Copy />{copied === "boleto" ? "Copiado" : "Copiar código"}</Button></div><p className="mt-2 break-all font-mono text-xs">{payments.boletoCode}</p><p className="mt-1 text-xs text-muted-foreground">Cole no aplicativo do seu banco, na opção pagar boleto.</p></div>}
        {payments?.boletoUrl && <Button asChild variant="outline" className="w-full"><a href={payments.boletoUrl} target="_blank" rel="noopener noreferrer"><Barcode />Abrir boleto<ArrowUpRight /></a></Button>}
        {payments?.instructions && <p className="whitespace-pre-wrap break-words rounded-lg bg-muted px-3 py-2 text-sm">{payments.instructions}</p>}
        {copyError && <p role="alert" className="text-sm text-destructive">{copyError}</p>}
        <p className="text-xs leading-5 text-muted-foreground">Confira o beneficiário e o valor antes de pagar. O site não confirma o pagamento automaticamente. Depois de pagar, envie o comprovante para a distribuidora confirmar.</p>
        {digits && <Button asChild className="h-11 w-full"><a href={`https://wa.me/${digits}?text=${encodeURIComponent(receiptMsg)}`} target="_blank" rel="noopener noreferrer"><MessageCircle />Enviar comprovante no WhatsApp</a></Button>}
      </div>
    </DialogContent>
  </Dialog>;
}

function OrderCard({ order, onPay }: { order: CustomerOrder; onPay: () => void }) {
  const [open, setOpen] = useState(false);
  return <article className="order-card relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
    <span aria-hidden className={`absolute inset-y-0 left-0 w-1 ${order.status === "entregue" ? "bg-success" : order.status === "cancelado" ? "bg-border" : "bg-primary"}`} />
    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Pedido</p>
        <h3 className="text-lg font-black tracking-tight">#{order.order_number}</h3>
        <p className="text-xs text-muted-foreground">{formatDateTime(order.created_at)}</p>
      </div>
      <div className="flex flex-col items-end gap-1.5">
        <StatusBadge status={order.status} />
        {order.status !== "cancelado" && <span className={`order-badge ${order.payment_status === "pago" ? "order-badge-success" : "order-badge-outline"}`}>{PAYMENT_STATUS_LABEL[order.payment_status]}</span>}
      </div>
    </header>
    <div className="space-y-4 px-4 py-4 sm:px-5">
      <Tracker status={order.status} />
      <DeliveryLine order={order} />
      {order.note && <p className="flex gap-2 rounded-lg border-l-2 border-primary bg-muted px-3 py-2 text-sm"><MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span className="whitespace-pre-wrap break-words"><span className="font-semibold">Recado da distribuidora: </span>{order.note}</span></p>}
    </div>
    <div className="border-t border-border px-4 py-4 sm:px-5">
      <div className="mb-2 flex items-center justify-between"><p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Itens do pedido</p><p className="text-xs text-muted-foreground">{order.item_count} {order.item_count === 1 ? "fardo" : "fardos"} · {order.items.length} {order.items.length === 1 ? "produto" : "produtos"}</p></div>
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
        {(open ? order.items : order.items.slice(0, 3)).map((it, i) => <li key={i} className="flex items-center gap-3 bg-card px-3 py-2.5 text-sm">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Package className="h-4 w-4" /></span>
          <div className="min-w-0 flex-1"><p className="truncate font-semibold leading-5">{it.product_name}</p><p className="text-xs text-muted-foreground">{it.quantity}x {formatPrice(it.unit_price)}{it.category ? ` · ${it.category}` : ""}</p></div>
          <span className="shrink-0 font-bold tabular-nums">{formatPrice(it.line_total)}</span>
        </li>)}
      </ul>
      {order.items.length > 3 && <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-full border border-primary/35 bg-primary/10 px-3 py-2 text-xs font-black text-primary">{open ? "Mostrar menos produtos" : `Ver todos os ${order.items.length} produtos`}<ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} /></button>}
      <dl className="mt-4 space-y-1.5 text-sm">
        <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd className="tabular-nums">{formatPrice(order.total)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted-foreground">Entrega</dt><dd>A combinar</dd></div>
        <div className="flex items-baseline justify-between border-t border-dashed border-border pt-2"><dt className="font-bold">Total</dt><dd className="text-xl font-black tabular-nums">{formatPrice(order.total)}</dd></div>
      </dl>
      {canPayOrder(order) && <Button onClick={onPay} aria-label={`Pagar pedido ${order.order_number}, ${formatPrice(order.total)}`} className="customer-primary-button mt-4 h-12 w-full rounded-xl px-5 text-sm font-black uppercase tracking-wide"><CreditCard />Pagar pedido<ChevronRight /></Button>}
    </div>
  </article>;
}

export default function CustomerArea({ onBack }: { onBack: () => void }) {
  const [area, setArea] = useState<Area | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [phone, setPhone] = useState("");
  const [paying, setPaying] = useState<CustomerOrder | null>(null);
  const [payments, setPayments] = useState<StorePayments | null>(null);
  const [payError, setPayError] = useState("");

  function openPay(order: CustomerOrder) {
    setPaying(order);
    if (payments) return;
    setPayError("");
    loadStorePayments().then(setPayments).catch(() => { setPayments({ ...emptyPayments }); setPayError("Não foi possível carregar os dados de pagamento. Tente novamente."); });
  }

  async function load() {
    setLoading(true); setError("");
    try {
      const data = await loadCustomerArea();
      if (!data) setError("Seu acesso expirou. Volte e entre novamente com seu código.");
      setArea(data);
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível carregar sua conta."); }
    finally { setLoading(false); }
  }
  const [images, setImages] = useState({ photo: "", background: "" });
  useEffect(() => {
    void load(); loadCustomerImages().then(setImages).catch(() => undefined);
    supabase.from("site_settings").select("value").eq("key", "whatsapp_phone").maybeSingle().then(({ data }) => { if (data?.value) setPhone(data.value); });
  }, []);

  const orders = area?.orders ?? [];
  const stats = useMemo(() => summarizeOrders(orders), [orders]);
  const shown = orders.filter(o => filter === "all" || (filter === "open" ? isOpenOrder(o) : filter === "delivered" ? o.status === "entregue" : o.status === "cancelado"));
  const since = area ? new Date(area.customer_since).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }) : "";

  const tier = customerTier(stats.totalSpent);
  const months = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      const total = orders.filter(o => o.status !== "cancelado" && new Date(o.created_at).getFullYear() === d.getFullYear() && new Date(o.created_at).getMonth() === d.getMonth()).reduce((t, o) => t + Number(o.total || 0), 0);
      return { label: d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""), total };
    });
  }, [orders]);
  const peak = Math.max(1, ...months.map(m => m.total));

  const firstName = area?.customer_name.trim().split(/\s+/)[0] ?? "";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  const memberSince = area ? new Date(area.customer_since).toLocaleDateString("pt-BR", { month: "2-digit", year: "2-digit" }) : "";
  const cardNumber = String(stats.lastOrder ? (stats.lastOrder as CustomerOrder).order_number : 0).padStart(4, "0");
  const tierIndex = TIERS.findIndex(t => t.name === tier.name);
  const supportDigits = phone.replace(/\D/g, "");

  return <div className="customer-dark merchant-reference pb-12">
    <header className="merchant-brandbar">
      <div className="merchant-width flex flex-wrap items-center justify-between gap-4 py-4">
        <div className="flex items-center gap-4"><img src={cokeLogo.url} alt="Coca-Cola" className="merchant-coke-logo" /><span className="merchant-brand-divider" /><span className="merchant-juntos">Juntos<span>+</span></span><span className="merchant-brand-caption hidden md:block">Mais vantagens<br />para o seu comércio</span></div>
        <span className="merchant-account-label"><Store className="h-5 w-5" /><span><strong>Olá, {firstName || "lojista"}</strong><small>Área do comerciante</small></span></span>
      </div>
    </header>
    <nav className="merchant-nav" aria-label="Área do cliente"><div className="merchant-width flex gap-2 overflow-x-auto py-2">
      <Button size="sm" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}><Store />Minha conta</Button>
      <Button size="sm" variant="ghost" onClick={() => document.getElementById("merchant-summary")?.scrollIntoView({ behavior: "smooth" })}><Award />Meu nível</Button>
      <Button size="sm" variant="ghost" onClick={() => document.getElementById("merchant-history")?.scrollIntoView({ behavior: "smooth" })}><Receipt />Meus pedidos</Button>
      <Button size="sm" variant="ghost" onClick={onBack}><ShoppingBag />Catálogo</Button>
    </div></nav>
    <section className="merchant-welcome">
      <img src={images.background || merchantBottles.url} onError={event => { if (event.currentTarget.getAttribute("src") !== merchantBottles.url) event.currentTarget.src = merchantBottles.url; }} alt="" aria-hidden className={images.background ? "merchant-welcome-custom" : "merchant-welcome-bottles"} />
      <div className="merchant-width merchant-welcome-inner">
        <div className="flex min-w-0 items-center gap-4">
          <span className="merchant-avatar">{images.photo ? <img src={images.photo} alt="" /> : area ? initials(area.customer_name) : <Store />}</span>
          <div className="min-w-0"><p className="merchant-hello">Olá, associado!</p><h1>{area?.customer_name ?? (loading ? "Carregando…" : "Minha conta")}</h1><span className="merchant-active"><Check className="h-4 w-4" />{area?.comodato_validated ? "Comodato validado" : "Cadastro ativo"}</span></div>
        </div>
        <div className="merchant-welcome-slogan"><span className="merchant-juntos">Juntos<span>+</span></span><p>Firmes com você,<br />sempre!</p></div>
      </div>
    </section>
    <div className="merchant-width pt-5">
      <div id="merchant-summary" className="merchant-section-heading flex flex-wrap items-center justify-between gap-3"><h2>Resumo da sua conta</h2><Button variant="outline" size="sm" onClick={load} aria-label="Atualizar meus pedidos"><RefreshCw className={loading ? "animate-spin motion-reduce:animate-none" : ""} />Atualizar dados</Button></div>
      <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
        <div className="premium-panel merchant-purchase-panel rounded-lg border border-border p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground"><CircleDollarSign className="h-4 w-4 text-gold" />Total em compras</p>
              <p className="mt-2 text-4xl font-black tracking-tight tabular-nums sm:text-5xl">{formatPrice(stats.totalSpent)}</p>
              <p className="mt-1 text-xs text-muted-foreground">{stats.orderCount ? `Ticket médio ${formatPrice(stats.averageTicket)} · ${stats.orderCount} ${stats.orderCount === 1 ? "pedido" : "pedidos"}` : "Seu histórico começa no primeiro pedido"}</p>
            </div>
            <span className="shrink-0 whitespace-nowrap rounded-full border border-border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">6 meses</span>
          </div>
          <div aria-label="Compras dos últimos 6 meses" className="mt-5 flex h-24 items-end gap-2 border-b border-dashed border-border pb-1">{months.map(m => <div key={m.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            {m.total > 0 && <span className="text-[9px] font-bold tabular-nums text-gold">{Math.round(m.total).toLocaleString("pt-BR")}</span>}
            <span className="spark-bar w-full" style={{ height: `${Math.max(6, (m.total / peak) * 64)}px`, opacity: m.total ? 1 : 0.22 }} title={`${m.label}: ${formatPrice(m.total)}`} />
          </div>)}</div>
          <div className="mt-1.5 flex gap-2">{months.map(m => <span key={m.label} className="flex-1 text-center text-[10px] font-semibold uppercase text-muted-foreground">{m.label}</span>)}</div>
        </div>

        <div className="premium-panel merchant-tier-panel flex flex-col rounded-lg border border-border p-5 sm:p-6">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground"><Award className="h-4 w-4 text-gold" />Sua jornada de lojista</p>
          <p className="mt-2 text-2xl font-black tracking-tight">Nível {tier.name}</p>
          <p className="text-xs text-muted-foreground">{tier.next ? `Faltam ${formatPrice(tier.next - stats.totalSpent)} em compras para o próximo nível` : "Você está no nível mais alto"}</p>
          <ol className="relative mt-6 grid grid-cols-3" aria-label="Níveis do lojista">
            <span aria-hidden className="absolute left-[16.66%] right-[16.66%] top-5 h-1 rounded-full bg-muted" />
            <span aria-hidden className="tier-track-fill absolute left-[16.66%] top-5 h-1 rounded-full" style={{ width: `${(Math.min(2, tierIndex + (tier.next ? tier.progress : 0)) / 2) * 66.66}%` }} />
            {TIERS.map((t, i) => <li key={t.name} className="relative flex flex-col items-center text-center">
              <span className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full ${i <= tierIndex ? `tier-${t.name.toLowerCase()} shadow-lg` : "border border-border bg-card text-muted-foreground"} ${i === tierIndex ? "ring-4 ring-gold/25" : ""}`}><Award className="h-5 w-5" /></span>
              <span className={`mt-2 text-xs font-black ${i === tierIndex ? "text-gold" : i < tierIndex ? "" : "text-muted-foreground"}`}>{t.name}</span>
              <span className="text-[10px] text-muted-foreground">{t.range}</span>
            </li>)}
          </ol>
          <div className="mt-auto pt-6"><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="tier-track-fill h-full rounded-full" style={{ width: `${Math.round(tier.progress * 100)}%` }} /></div>
            <div className="mt-1.5 flex justify-between text-[10px] font-semibold text-muted-foreground"><span>{formatPrice(stats.totalSpent)}</span><span>{tier.next ? formatPrice(tier.next) : "Máximo"}</span></div></div>
        </div>
      </div>

      {area && !area.comodato_validated && <ComodatoDownload />}
      {area && area.comodato_validated && isFirstPurchase(orders) && <section className="premium-panel mt-6 overflow-hidden rounded-3xl border border-border px-5 py-5" aria-labelledby="activation-title">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="metric-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"><ShieldCheck className="h-5 w-5" /></span>
            <div className="min-w-0">
              <p className="action-tag">Comodato validado</p>
              <h2 id="activation-title" className="mt-1 text-base font-black uppercase tracking-wide">Compras liberadas</h2>
              <p className="mt-1 text-sm text-muted-foreground">Sua primeira compra é a compra de ativação: pedido de no mínimo {formatPrice(ACTIVATION_MINIMUM)}.</p>
            </div>
          </div>
          <Button className="customer-primary-button pay-strip h-12 w-full gap-2 border-0 px-5 text-sm font-black uppercase tracking-wide sm:w-auto" onClick={onBack}><ShoppingBag />Fazer compra de ativação<ChevronRight /></Button>
        </div>
      </section>}

      {area && <div className="mt-8">
        <div className="merchant-section-heading"><h2>Acesso rápido</h2></div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <QuickAction image={merchantCan.url} number="01" icon={ShoppingBag} title="Fazer novo pedido" text="Escolha os produtos e monte sua compra no catálogo." cta="Abrir catálogo" onClick={onBack} />
          <QuickAction image={merchantSupport.url} number="02" icon={MessageCircle} iconSrc={whatsappGlyph.url} title="Falar com a distribuidora" text="Tire dúvidas sobre pedidos, entrega e pagamento." cta="Chamar no WhatsApp" href={supportDigits ? `https://wa.me/${supportDigits}?text=${encodeURIComponent(`Olá! Sou ${area.customer_name} e preciso de ajuda com meus pedidos.`)}` : undefined} />
        </div>
      </div>}

      <div id="merchant-history" className="merchant-section-heading mt-8 flex flex-wrap items-end justify-between gap-3">
        <div><h2>Histórico de pedidos</h2><p className="text-xs text-muted-foreground">Acompanhe o andamento, a entrega e o valor de cada compra.</p></div>
        <div className="w-full sm:w-auto">
          
          <div className="flex w-full gap-1 overflow-x-auto rounded-full border border-border bg-card p-1 sm:w-auto" role="tablist" aria-label="Filtrar pedidos">
          {FILTERS.map(f => <Button variant="ghost" size="sm" key={f.id} role="tab" aria-selected={filter === f.id} onClick={() => setFilter(f.id)} className={`flex-1 shrink-0 whitespace-nowrap rounded-full px-2.5 py-1.5 sm:flex-none sm:px-3 text-xs font-semibold transition-colors ${filter === f.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-primary"}`}>{f.label}</Button>)}
          </div>
        </div>
      </div>

      {error && <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-card px-4 py-3 text-sm text-destructive">{error}</p>}
      <div className="mt-4 space-y-4">
        {loading && !area && Array.from({ length: 2 }, (_, i) => <div key={i} className="h-56 animate-pulse rounded-2xl bg-border motion-reduce:animate-none" />)}
        {!loading && area && shown.length === 0 && <div className="premium-panel rounded-3xl border border-border px-5 py-10 text-center sm:px-8">
          <span className="metric-icon mx-auto flex h-14 w-14 items-center justify-center rounded-2xl"><Package className="h-7 w-7" /></span>
          <p className="mt-4 text-lg font-black">{orders.length ? "Nenhum pedido neste filtro." : "Seu primeiro pedido começa aqui"}</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{orders.length ? "Escolha outro filtro para ver seus pedidos." : "Em poucos passos você compra direto da distribuidora e acompanha tudo por aqui."}</p>
          {!orders.length && <>
            <Button className="customer-primary-button mt-4 h-13 rounded-xl px-7 text-base font-black" onClick={onBack}><ShoppingBag />Fazer meu primeiro pedido<ChevronRight /></Button>
          </>}
        </div>}
        {shown.map(o => <OrderCard key={o.id} order={o} onPay={() => openPay(o)} />)}
      </div>
    </div>
    {paying && <PayOrderDialog order={paying} payments={payments} phone={phone} error={payError} onClose={() => setPaying(null)} />}
    <footer className="merchant-footer merchant-width mt-8 flex flex-wrap items-center justify-between gap-5 py-5"><div className="flex items-center gap-4"><img src={cokeLogo.url} alt="Coca-Cola" className="merchant-coke-logo" /><span className="merchant-juntos">Juntos<span>+</span></span></div><span className="flex items-center gap-2 text-xs"><ShieldCheck className="h-6 w-6" />Acesso protegido</span><span className="flex items-center gap-2 text-xs"><Store className="h-6 w-6" />Parceria com seu comércio</span></footer>
  </div>;
}

function QuickAction({ image, number, icon: Icon, iconSrc, title, text, cta, onClick, href, hot }: { image?: string; number: string; icon: typeof Check; iconSrc?: string; title: string; text: string; cta: string; onClick?: () => void; href?: string; hot?: boolean }) {
  const clickable = !!(onClick || href);
  const body = <>
    {image && <img src={image} alt="" aria-hidden className="merchant-action-photo" />}
    <span className="quick-action-top flex items-start justify-between gap-3">
      <span className={`quick-action-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${hot ? "bg-primary-foreground text-primary" : "metric-icon"}`}>{iconSrc ? <img src={iconSrc} alt="" aria-hidden="true" className="h-9 w-9 object-contain" /> : <Icon className="h-5 w-5" />}</span>
      <span className="flex items-center gap-2"><span className="quick-action-number">{number}</span>{clickable && <span className="quick-action-arrow"><ArrowUpRight className="h-4 w-4" /></span>}</span>
    </span>
    <span className="mt-4 block min-w-0 flex-1 text-left">
      <span className="block text-base font-black leading-5 tracking-tight">{title}</span>
      <span className={`mt-1.5 block min-h-8 text-xs leading-4 ${hot ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{text}</span>
    </span>
    <span className={`quick-action-footer mt-4 flex items-center justify-between gap-2 border-t pt-3 ${hot ? "border-primary-foreground/20" : "border-border"}`}>
      
      {clickable ? <span className="action-cta">{cta}<ChevronRight className="h-3.5 w-3.5" /></span> : <span className="inline-flex items-center gap-1 text-xs font-black text-success"><Check className="h-3.5 w-3.5" />{cta}</span>}
    </span>
  </>;
  const cls = `quick-action ${clickable ? "" : "quick-action-static"} flex flex-col rounded-2xl border p-4 ${hot ? "quick-action-hot border-transparent text-primary-foreground" : "border-border bg-card"}`;
  const label = clickable ? `${cta} — ${title}. ${text}` : `${title}. ${text}`;
  if (href) return <Button asChild variant="ghost" className={cls}><a href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>{body}</a></Button>;
  return onClick ? <Button variant="ghost" type="button" onClick={onClick} className={cls} aria-label={label}>{body}</Button> : <div className={cls}>{body}</div>;
}
