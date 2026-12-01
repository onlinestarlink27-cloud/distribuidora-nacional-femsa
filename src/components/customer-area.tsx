import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { emptyPayments, loadStorePayments, type StorePayments } from "@/lib/store-payments";
import { ArrowLeft, CalendarClock, CalendarCheck, Check, ChevronDown, CircleDollarSign, Clock, MessageSquareText, Package, PackageCheck, Receipt, RefreshCw, ShoppingBag, Store, Truck, X, CreditCard, Copy, Barcode, ArrowUpRight, MessageCircle, QrCode, Award, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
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
  const hasPayments = !!payments && !!(payments.pixKey || payments.pixCode || payments.paymentUrl || payments.boletoUrl);
  const digits = phone.replace(/\D/g, "");
  const receiptMsg = `Olá! Segue o comprovante de pagamento do pedido nº ${order.order_number}, no valor de ${formatPrice(order.total)}.`;
  return <Dialog open onOpenChange={o => { if (!o) onClose(); }}>
    <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl p-0">
      <div className="bg-primary px-5 py-5 text-primary-foreground">
        <DialogTitle className="text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground/80">Pagar pedido #{order.order_number}</DialogTitle>
        <p className="mt-1 text-3xl font-black tracking-tight">{formatPrice(order.total)}</p>
        <DialogDescription className="mt-1 text-sm text-primary-foreground/85">{order.item_count} {order.item_count === 1 ? "fardo" : "fardos"} · {order.items.length} {order.items.length === 1 ? "produto" : "produtos"}</DialogDescription>
      </div>
      <div className="space-y-3 px-5 py-5">
        {!payments && !error && <div className="h-24 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {payments && !hasPayments && <p className="text-sm text-muted-foreground">Os dados de pagamento ainda não estão disponíveis. Fale com a distribuidora pelo WhatsApp.</p>}
        {payments?.pixCode && <div className="rounded-xl border border-border p-3">
          <div className="flex items-center justify-between gap-2"><strong className="flex items-center gap-2 text-sm"><QrCode className="h-4 w-4 text-primary" />Pix copia e cola</strong><Button size="sm" onClick={() => copy(payments.pixCode, "code")}><Copy />{copied === "code" ? "Copiado" : "Copiar código"}</Button></div>
          <p className="mt-2 max-h-16 overflow-y-auto break-all text-xs text-muted-foreground">{payments.pixCode}</p>
          <p className="mt-1 text-xs text-muted-foreground">Cole no aplicativo do seu banco e confira o valor de {formatPrice(order.total)}.</p>
        </div>}
        {payments?.pixKey && <div className="rounded-xl border border-border p-3">
          <div className="flex items-center justify-between gap-2"><strong className="text-sm">Chave Pix</strong><Button size="sm" variant="outline" onClick={() => copy(payments.pixKey, "key")}><Copy />{copied === "key" ? "Copiado" : "Copiar chave"}</Button></div>
          <p className="mt-2 break-all text-sm font-semibold">{payments.pixKey}</p>
          {payments.beneficiary && <p className="mt-1 text-xs text-muted-foreground">Beneficiário: {payments.beneficiary}</p>}
        </div>}
        {payments?.paymentUrl && <Button asChild variant="outline" className="w-full"><a href={payments.paymentUrl} target="_blank" rel="noopener noreferrer"><CreditCard />Pagar com cartão / link<ArrowUpRight /></a></Button>}
        {payments?.boletoUrl && <Button asChild variant="outline" className="w-full"><a href={payments.boletoUrl} target="_blank" rel="noopener noreferrer"><Barcode />Abrir boleto<ArrowUpRight /></a></Button>}
        {payments?.instructions && <p className="whitespace-pre-wrap break-words rounded-lg bg-muted px-3 py-2 text-sm">{payments.instructions}</p>}
        {copyError && <p role="alert" className="text-sm text-destructive">{copyError}</p>}
        <p className="text-xs leading-5 text-muted-foreground">Depois de pagar, envie o comprovante. A distribuidora confirma e o pedido aparece como <strong>Pago</strong> aqui.</p>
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
      {canPayOrder(order) && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/5 px-3 py-3">
        <div><p className="text-xs font-semibold text-muted-foreground">Valor a pagar</p><p className="text-lg font-black">{formatPrice(order.total)}</p></div>
        <Button onClick={onPay} className="h-11 flex-1 rounded-full px-5 font-bold shadow-md sm:flex-none"><CreditCard />Pagar pedido</Button>
      </div>}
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
      {order.items.length > 3 && <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="mt-2 flex items-center gap-1 text-xs font-semibold text-primary">{open ? "Mostrar menos" : `Ver todos os ${order.items.length} produtos`}<ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} /></button>}
      <dl className="mt-4 space-y-1.5 text-sm">
        <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd className="tabular-nums">{formatPrice(order.total)}</dd></div>
        <div className="flex justify-between"><dt className="text-muted-foreground">Entrega</dt><dd>A combinar</dd></div>
        <div className="flex items-baseline justify-between border-t border-dashed border-border pt-2"><dt className="font-bold">Total</dt><dd className="text-xl font-black tabular-nums">{formatPrice(order.total)}</dd></div>
      </dl>
    </div>
  </article>;
}

export default function CustomerArea({ onBack }: { onBack: () => void }) {
  const [area, setArea] = useState<Area | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [paying, setPaying] = useState<CustomerOrder | null>(null);
  const [payments, setPayments] = useState<StorePayments | null>(null);
  const [payError, setPayError] = useState("");
  const [phone, setPhone] = useState("");
  function openPay(order: CustomerOrder) {
    setPaying(order);
    if (payments) return;
    setPayError("");
    loadStorePayments().then(setPayments).catch(() => { setPayments({ ...emptyPayments }); setPayError("Não foi possível carregar os dados de pagamento. Tente novamente."); });
    supabase.from("site_settings").select("value").eq("key", "whatsapp_phone").maybeSingle().then(({ data }) => { if (data?.value) setPhone(data.value); });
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
  useEffect(() => { void load(); loadCustomerImages().then(setImages).catch(() => undefined); }, []);

  const orders = area?.orders ?? [];
  const stats = useMemo(() => summarizeOrders(orders), [orders]);
  const shown = orders.filter(o => filter === "all" || (filter === "open" ? isOpenOrder(o) : filter === "delivered" ? o.status === "entregue" : o.status === "cancelado"));
  const since = area ? new Date(area.customer_since).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }) : "";

  const toPay = orders.filter(canPayOrder).reduce((t, o) => t + Number(o.total || 0), 0);
  const pending = orders.filter(canPayOrder).length;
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

  return <div className="customer-dark pb-16">
    <section className="customer-hero relative overflow-hidden text-primary-foreground">
      {images.background && <><img src={images.background} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" /><span aria-hidden className="customer-hero-veil absolute inset-0" /></>}
      <div className="relative mx-auto max-w-5xl px-5 pb-20 pt-6 sm:px-8 sm:pb-24 sm:pt-8">
        <div className="mb-6 flex items-center justify-between gap-3">
          <button type="button" onClick={onBack} className="inline-flex items-center gap-2 rounded-full bg-primary-foreground/10 px-3 py-1.5 text-xs font-semibold backdrop-blur hover:bg-primary-foreground/20"><ArrowLeft className="h-4 w-4" />Voltar ao catálogo</button>
          <button type="button" onClick={load} aria-label="Atualizar meus pedidos" className="inline-flex items-center gap-2 rounded-full bg-primary-foreground/10 px-3 py-1.5 text-xs font-semibold backdrop-blur hover:bg-primary-foreground/20"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin motion-reduce:animate-none" : ""}`} /><span className="hidden sm:inline">Atualizar</span></button>
        </div>
        <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
          <div className="flex items-center gap-4">
            <span aria-hidden className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary-foreground text-2xl font-black text-primary shadow-2xl ring-4 ring-primary-foreground/30 sm:h-24 sm:w-24 sm:text-3xl">{images.photo ? <img src={images.photo} alt="" className="h-full w-full object-cover" /> : area ? initials(area.customer_name) : <Store />}<span className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-success text-primary-foreground ring-2 ring-primary-foreground"><Check className="h-3 w-3" strokeWidth={3} /></span></span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary-foreground/75">Área do comerciante</p>
              <h1 className="break-words text-2xl font-black leading-tight tracking-tight sm:text-4xl">{area?.customer_name ?? (loading ? "Carregando…" : "Minha conta")}</h1>
              {area && <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-foreground px-2.5 py-0.5 text-[11px] font-bold text-primary"><Check className="h-3 w-3" strokeWidth={3} />Cliente verificado</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-foreground/15 px-2.5 py-0.5 text-[11px] font-semibold"><CalendarCheck className="h-3 w-3" />Desde {since}</span>
                <span className={`tier-badge tier-${tier.name.toLowerCase()}`}><Award className="h-3 w-3" />Lojista {tier.name}</span>
              </div>}
            </div>
          </div>
          {area && <div className="customer-card relative w-full max-w-[22rem] overflow-hidden rounded-2xl p-5 justify-self-center md:w-[22rem]">
            <span aria-hidden className="customer-card-shine" />
            <div className="relative flex items-start justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[0.22em] text-primary-foreground/70">Cartão do lojista</p><p className="mt-0.5 text-xs font-black">Coca-Cola · FEMSA</p></div><span className={`tier-badge tier-${tier.name.toLowerCase()}`}><Award className="h-3 w-3" />{tier.name}</span></div>
            <div className="relative mt-4 flex items-center gap-3"><span aria-hidden className="customer-chip" /><Wifi aria-hidden className="h-4 w-4 rotate-90 text-primary-foreground/60" /></div>
            <p className="relative mt-3 text-[10px] uppercase tracking-[0.18em] text-primary-foreground/60">Total comprado</p>
            <p className="relative text-3xl font-black tracking-tight">{formatPrice(stats.totalSpent)}</p>
            <div className="relative mt-3"><div className="h-1.5 overflow-hidden rounded-full bg-primary-foreground/15"><div className="h-full rounded-full bg-primary-foreground" style={{ width: `${Math.round(tier.progress * 100)}%` }} /></div>
              <p className="mt-1 text-[10px] text-primary-foreground/65">{tier.next ? `Faltam ${formatPrice(tier.next - stats.totalSpent)} para o próximo nível` : "Nível máximo alcançado"}</p></div>
            <div className="relative mt-3 flex items-end justify-between text-xs"><div className="min-w-0"><p className="font-mono tracking-[0.2em] text-primary-foreground/70">•••• {String(stats.lastOrder ? (stats.lastOrder as CustomerOrder).order_number : 0).padStart(4, "0")}</p><p className="truncate font-bold uppercase tracking-wide">{area.customer_name}</p></div><span className="text-primary-foreground/70">{stats.orderCount} {stats.orderCount === 1 ? "pedido" : "pedidos"}</span></div>
          </div>}
        </div>
      </div>
    </section>

    <div className="relative mx-auto -mt-14 max-w-5xl px-5 sm:-mt-16 sm:px-8">
      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-xl">
        <div className="grid sm:grid-cols-[1.2fr_2fr]">
          <div className="border-b border-border p-5 sm:border-b-0 sm:border-r">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground"><CircleDollarSign className="h-4 w-4 text-primary" />Total em compras</div>
            <p className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{formatPrice(stats.totalSpent)}</p>
            <div aria-label="Compras dos últimos 6 meses" className="mt-3 flex h-14 items-end gap-1.5">{months.map(m => <div key={m.label} className="flex flex-1 flex-col items-center gap-1"><span className="spark-bar w-full rounded-t-md" style={{ height: `${Math.max(6, (m.total / peak) * 40)}px`, opacity: m.total ? 1 : 0.25 }} title={`${m.label}: ${formatPrice(m.total)}`} /><span className="text-[9px] uppercase text-muted-foreground">{m.label}</span></div>)}</div>
            <p className="mt-1 text-xs text-muted-foreground">{stats.orderCount ? `Ticket médio ${formatPrice(stats.averageTicket)}` : "Sem compras ainda"}</p>
            {pending > 0 && <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-primary/10 px-3 py-2.5">
              <div><p className="text-[11px] font-semibold text-primary">A pagar · {pending} {pending === 1 ? "pedido" : "pedidos"}</p><p className="text-base font-black">{formatPrice(toPay)}</p></div>
              <CreditCard className="h-5 w-5 text-primary" />
            </div>}
          </div>
          <div className="grid grid-cols-3 divide-x divide-border">
            <Metric icon={ShoppingBag} label="Pedidos" value={String(stats.orderCount)} hint={`${stats.deliveredCount} ${stats.deliveredCount === 1 ? "entregue" : "entregues"}`} />
            <Metric icon={Clock} label="Em andamento" value={String(stats.openCount)} hint={stats.lastOrder ? `Último ${new Date(stats.lastOrder.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}` : "—"} />
            <Metric icon={Truck} label="Próx. entrega" value={stats.nextDelivery ? formatDay(stats.nextDelivery.delivery_date, { day: "2-digit", month: "short" }) : "—"} hint={stats.nextDelivery ? `Pedido #${(stats.nextDelivery as CustomerOrder).order_number}` : "A definir"} />
          </div>
        </div>
      </div>

      {area && <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <QuickAction icon={ShoppingBag} title="Fazer novo pedido" text="Abra o catálogo com seus preços" onClick={onBack} />
        <QuickAction icon={CreditCard} title={pending ? `Pagar ${formatPrice(toPay)}` : "Pagamentos em dia"} text={pending ? `${pending} ${pending === 1 ? "pedido aguardando" : "pedidos aguardando"}` : "Nenhuma pendência"} onClick={pending ? () => openPay(orders.filter(canPayOrder)[0]) : undefined} hot={pending > 0} />
        <QuickAction icon={Award} title={`Benefícios ${tier.name}`} text={tier.next ? `Faltam ${formatPrice(tier.next - stats.totalSpent)} para subir` : "Você está no topo"} />
      </div>}

      <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-xl font-black tracking-tight">Histórico de pedidos</h2><p className="text-xs text-muted-foreground">Acompanhe o andamento, a entrega e o valor de cada compra.</p></div>
        <div className="flex w-full gap-1 overflow-x-auto rounded-full border border-border bg-card p-1 sm:w-auto" role="tablist" aria-label="Filtrar pedidos">
          {FILTERS.map(f => <button key={f.id} role="tab" aria-selected={filter === f.id} onClick={() => setFilter(f.id)} className={`flex-1 shrink-0 whitespace-nowrap rounded-full px-2.5 py-1.5 sm:flex-none sm:px-3 text-xs font-semibold transition-colors ${filter === f.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-primary"}`}>{f.label}</button>)}
        </div>
      </div>

      {error && <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-card px-4 py-3 text-sm text-destructive">{error}</p>}
      <div className="mt-4 space-y-4">
        {loading && !area && Array.from({ length: 2 }, (_, i) => <div key={i} className="h-56 animate-pulse rounded-2xl bg-border motion-reduce:animate-none" />)}
        {!loading && area && shown.length === 0 && <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <Package className="mx-auto h-10 w-10 text-primary" />
          <p className="mt-3 font-bold">{orders.length ? "Nenhum pedido neste filtro." : "Você ainda não fez nenhum pedido."}</p>
          <p className="mt-1 text-sm text-muted-foreground">Seus pedidos aparecem aqui assim que você confirmar a compra.</p>
          {!orders.length && <Button className="mt-5" onClick={onBack}><ShoppingBag />Fazer meu primeiro pedido</Button>}
        </div>}
        {shown.map(o => <OrderCard key={o.id} order={o} onPay={() => openPay(o)} />)}
      </div>
    </div>
    {paying && <PayOrderDialog order={paying} payments={payments} phone={phone} error={payError} onClose={() => setPaying(null)} />}
  </div>;
}

function Metric({ icon: Icon, label, value, hint }: { icon: typeof Check; label: string; value: string; hint: string }) {
  return <div className="flex flex-col items-center justify-center px-2 py-5 text-center">
    <span className="metric-icon flex h-11 w-11 items-center justify-center rounded-2xl text-primary-foreground"><Icon className="h-5 w-5" /></span>
    <p className="mt-2 text-xl font-black tracking-tight sm:text-2xl">{value}</p>
    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground sm:text-[11px]">{label}</p>
    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{hint}</p>
  </div>;
}

function QuickAction({ icon: Icon, title, text, onClick, hot }: { icon: typeof Check; title: string; text: string; onClick?: () => void; hot?: boolean }) {
  const body = <><span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${hot ? "bg-primary-foreground text-primary" : "metric-icon text-primary-foreground"}`}><Icon className="h-5 w-5" /></span>
    <span className="min-w-0 flex-1 text-left"><span className="block truncate text-sm font-black">{title}</span><span className={`block truncate text-xs ${hot ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{text}</span></span>
    {onClick && <ArrowUpRight className="h-4 w-4 shrink-0 opacity-70" />}</>;
  const cls = `quick-action flex items-center gap-3 rounded-2xl border p-4 ${hot ? "quick-action-hot border-transparent text-primary-foreground" : "border-border bg-card"}`;
  return onClick ? <button type="button" onClick={onClick} className={cls}>{body}</button> : <div className={cls}>{body}</div>;
}
