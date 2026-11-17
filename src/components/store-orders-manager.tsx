import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ChevronDown, ClipboardList, RefreshCw, Save, Trash2 } from "lucide-react";
import { formatPrice } from "@/lib/products";
import { ORDER_STATUSES, ORDER_STATUS_LABEL, formatDateTime, isOpenOrder, summarizeOrders, type OrderStatus, type PaymentStatus } from "@/lib/order-summary";

type Item = { product_name: string; unit_price: number; quantity: number; line_total: number };
type Order = {
  id: string; order_number: number; code_id: string; status: OrderStatus; payment_status: PaymentStatus; total: number; item_count: number;
  delivery_date: string | null; delivered_at: string | null; admin_note: string; created_at: string;
  store_access_codes: { customer_name: string; code: string } | null; store_order_items: Item[];
};
type Draft = { status: OrderStatus; payment_status: PaymentStatus; delivery_date: string; admin_note: string };

export default function StoreOrdersManager() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [customer, setCustomer] = useState("all");
  const [filter, setFilter] = useState<"open" | "all">("open");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    setError("");
    const { data, error } = await supabase.from("store_orders")
      .select("id,order_number,code_id,status,payment_status,total,item_count,delivery_date,delivered_at,admin_note,created_at,store_access_codes(customer_name,code),store_order_items(product_name,unit_price,quantity,line_total)")
      .order("created_at", { ascending: false });
    if (error) { setError("Não foi possível carregar os pedidos."); return; }
    const rows = (data ?? []) as unknown as Order[];
    setOrders(rows);
    setDrafts(Object.fromEntries(rows.map(o => [o.id, { status: o.status, payment_status: o.payment_status, delivery_date: o.delivery_date ?? "", admin_note: o.admin_note }])));
  }
  useEffect(() => { void load(); }, []);

  const customers = useMemo(() => {
    const map = new Map<string, string>();
    orders.forEach(o => map.set(o.code_id, o.store_access_codes?.customer_name ?? "Cliente"));
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
  }, [orders]);
  const scoped = orders.filter(o => customer === "all" || o.code_id === customer);
  const stats = summarizeOrders(scoped);
  const shown = scoped.filter(o => filter === "all" || isOpenOrder(o));

  function edit(id: string, patch: Partial<Draft>) { setDrafts(d => ({ ...d, [id]: { ...d[id], ...patch } })); }
  async function save(o: Order) {
    const d = drafts[o.id]; setBusy(o.id); setError(""); setMessage("");
    const { error } = await supabase.from("store_orders").update({ status: d.status, payment_status: d.payment_status, delivery_date: d.delivery_date || null, admin_note: d.admin_note.slice(0, 500) }).eq("id", o.id);
    setBusy(null);
    if (error) { setError("Não foi possível salvar o pedido."); return; }
    setMessage(`Pedido #${o.order_number} atualizado. O cliente já vê na área dele.`); await load();
  }
  async function remove(o: Order) {
    if (!confirm(`Excluir o pedido #${o.order_number}? Ele some também da área do cliente.`)) return;
    setBusy(o.id);
    const { error } = await supabase.from("store_orders").delete().eq("id", o.id);
    setBusy(null);
    if (error) setError("Não foi possível excluir o pedido."); else await load();
  }

  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="panel-title flex items-center gap-2 text-xl"><ClipboardList />Pedidos dos clientes</h2>
      <Button variant="outline" size="icon" onClick={load} aria-label="Atualizar pedidos"><RefreshCw /></Button>
    </div>
    {error && <p role="alert" className="panel-alert bad">{error}</p>}
    {message && <p role="status" className="panel-alert ok">{message}</p>}

    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {[["Total vendido", formatPrice(stats.totalSpent)], ["Pedidos", String(stats.orderCount)], ["Em andamento", String(stats.openCount)], ["Entregues", String(stats.deliveredCount)]].map(([l, v]) =>
        <div key={l} className="panel-card accent-red"><p className="panel-label mb-0">{l}</p><p className="panel-title mt-1 text-xl">{v}</p></div>)}
    </div>

    <div className="flex flex-wrap gap-3">
      <div className="min-w-0 flex-1"><label className="panel-label" htmlFor="orders-customer">Cliente</label>
        <select id="orders-customer" className="panel-input" value={customer} onChange={e => setCustomer(e.target.value)}>
          <option value="all">Todos os clientes</option>
          {customers.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select></div>
      <div><label className="panel-label" htmlFor="orders-filter">Mostrar</label>
        <select id="orders-filter" className="panel-input" value={filter} onChange={e => setFilter(e.target.value as "open" | "all")}>
          <option value="open">Em andamento</option><option value="all">Todos</option>
        </select></div>
    </div>

    {shown.length === 0 && <p className="panel-muted py-8 text-center text-sm">Nenhum pedido {filter === "open" ? "em andamento" : "registrado"}.</p>}
    <ul className="space-y-3">{shown.map(o => {
      const d = drafts[o.id]; if (!d) return null;
      const changed = d.status !== o.status || d.payment_status !== o.payment_status || d.delivery_date !== (o.delivery_date ?? "") || d.admin_note !== o.admin_note;
      return <li key={o.id} className="panel-card accent-sky">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0"><p className="panel-title text-lg">#{o.order_number} · {o.store_access_codes?.customer_name ?? "Cliente"}</p>
            <p className="panel-muted text-xs">{formatDateTime(o.created_at)} · {o.item_count} fardos · <b>{formatPrice(o.total)}</b></p></div>
          <button type="button" className="panel-btn-ghost" aria-expanded={expanded === o.id} onClick={() => setExpanded(x => x === o.id ? null : o.id)}>Itens <ChevronDown className={`inline h-4 w-4 ${expanded === o.id ? "rotate-180" : ""}`} /></button>
        </div>
        {expanded === o.id && <ul className="mt-3 space-y-1 text-sm">{o.store_order_items.map((it, i) => <li key={i} className="flex justify-between gap-3"><span className="break-words">{it.quantity}x {it.product_name}</span><span className="panel-muted shrink-0">{formatPrice(it.line_total)}</span></li>)}</ul>}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div><label className="panel-label" htmlFor={`st-${o.id}`}>Situação</label><select id={`st-${o.id}`} className="panel-input" value={d.status} onChange={e => edit(o.id, { status: e.target.value as OrderStatus })}>{ORDER_STATUSES.map(s => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}</select></div>
          <div><label className="panel-label" htmlFor={`pay-${o.id}`}>Pagamento</label><select id={`pay-${o.id}`} className="panel-input" value={d.payment_status} onChange={e => edit(o.id, { payment_status: e.target.value as PaymentStatus })}><option value="pendente">Pendente</option><option value="pago">Pago</option></select></div>
          <div><label className="panel-label" htmlFor={`dt-${o.id}`}>Data da entrega</label><input id={`dt-${o.id}`} type="date" className="panel-input" value={d.delivery_date} onChange={e => edit(o.id, { delivery_date: e.target.value })} /></div>
        </div>
        <div className="mt-3"><label className="panel-label" htmlFor={`nt-${o.id}`}>Recado para o cliente (opcional)</label><textarea id={`nt-${o.id}`} rows={2} maxLength={500} className="panel-input" value={d.admin_note} onChange={e => edit(o.id, { admin_note: e.target.value })} /></div>
        <div className="mt-3 flex flex-wrap justify-end gap-2">
          <Button variant="destructive" size="sm" disabled={busy === o.id} onClick={() => remove(o)}><Trash2 />Excluir</Button>
          <Button size="sm" disabled={!changed || busy === o.id} onClick={() => save(o)}><Save />{busy === o.id ? "Salvando…" : "Salvar"}</Button>
        </div>
      </li>;
    })}</ul>
  </section>;
}
