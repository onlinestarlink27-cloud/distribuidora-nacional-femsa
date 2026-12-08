import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { PRODUCT_CATEGORIES, formatPrice, isProductAvailable, productImage, resolveProductImages, type Product } from "@/lib/products";
import { emptyPayments, loadStorePayments } from "@/lib/store-payments";
import { CATALOG_IMAGE_KEY, loadHomeImage } from "@/lib/home-image";
import HomePhotoCarousel from "@/components/home-photo-carousel";
import catalogBanner from "@/assets/catalog-banner.png.asset.json";
import ProductCard from "@/components/product-card";
import StoreAccessGate from "@/components/store-access-gate";
import { landingView, type StoreView } from "@/lib/store-access";
import { loadCustomerArea, loadCustomerImages, placeStoreOrder } from "@/lib/store-orders";
import { isOpenOrder } from "@/lib/order-summary";
import { ACTIVATION_MINIMUM, isFirstPurchase, orderGate } from "@/lib/activation";
import CustomerArea from "@/components/customer-area";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ArrowLeft, ArrowUpRight, ShoppingCart, Plus, Minus, Search, Copy, CreditCard, Barcode, MessageCircle, Package, Trash2, UserRound, ChevronRight, Receipt, ShieldCheck } from "lucide-react";

export default function Loja() {
  return <StoreAccessGate>{justEntered => <StoreCatalog initialView={landingView(justEntered)} />}</StoreAccessGate>;
}

function StoreCatalog({ initialView }: { initialView: StoreView }) {
  const [catalogPhotos, setCatalogPhotos] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const gallery = await loadHomeImage(CATALOG_IMAGE_KEY);
        if (alive) setCatalogPhotos(gallery.images.map(photo => photo.url || catalogBanner.url));
      } catch { /* Preserve the original catalog photo if refresh fails. */ }
    };
    void load();
    const channel = supabase.channel("catalog-gallery").on("postgres_changes", { event: "*", schema: "public", table: "site_settings", filter: `key=eq.${CATALOG_IMAGE_KEY}` }, load).subscribe();
    const timer = window.setInterval(load, 45 * 60 * 1000);
    return () => { alive = false; window.clearInterval(timer); void supabase.removeChannel(channel); };
  }, []);
  const [products, setProducts] = useState<Product[]>([]);
  const [images, setImages] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [cat, setCat] = useState("Todos");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("catalog");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [phone, setPhone] = useState("");
  const [open, setOpen] = useState(false);
  const [payments, setPayments] = useState({ ...emptyPayments });
  const [paymentError, setPaymentError] = useState("");
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [view, setView] = useState<"catalog" | "account">(initialView);
  const [placing, setPlacing] = useState(false);
  const [account, setAccount] = useState<{ name: string; open: number; orders: number; validated: boolean; first: boolean } | null>(null);
  useEffect(() => {
    let alive = true;
    loadCustomerArea().then(a => { if (alive && a) setAccount({ name: a.customer_name, open: a.orders.filter(isOpenOrder).length, orders: a.orders.length, validated: a.comodato_validated, first: isFirstPurchase(a.orders) }); }).catch(() => { /* Button still works without the summary. */ });
    return () => { alive = false; };
  }, [view]);
  useEffect(() => { if (initialView === "account") window.scrollTo({ top: 0 }); }, [initialView]);
  const [photo, setPhoto] = useState("");
  useEffect(() => { loadCustomerImages().then(i => setPhoto(i.photo)).catch(() => undefined); }, []);
  const firstName = account?.name.trim().split(/\s+/)[0] ?? "";
  const initials = account?.name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? "").join("") || "";
  const openAccount = () => { setView("account"); window.scrollTo({ top: 0 }); };

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const { data, error } = await supabase.from("products").select("*").eq("active", true).order("sort_order");
      if (!alive) return;
      if (error) { setError("Não foi possível carregar os produtos."); setLoading(false); return; }
      const rows = (data as Product[]) ?? [];
      setProducts(rows); setError(""); setLoading(false);
      try { const resolved = await resolveProductImages(rows); if (alive) setImages(resolved); }
      catch { if (alive) setError("Algumas fotos não carregaram. Tente atualizar a página."); }
    };
    load();
    supabase.from("site_settings").select("value").eq("key", "whatsapp_phone").maybeSingle().then(({ data }) => { if (alive && data?.value) setPhone(data.value); });
    const ch = supabase.channel("loja-products").on("postgres_changes", { event: "*", schema: "public", table: "products" }, load).subscribe();
    const refresh = setInterval(load, 50 * 60 * 1000);
    return () => { alive = false; clearInterval(refresh); supabase.removeChannel(ch); };
  }, []);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setPaymentError(""); setCopied(false); setCopiedCode(false); setPayments({ ...emptyPayments });
    loadStorePayments().then(data => { if (alive) setPayments(data); }).catch(() => { if (alive) setPaymentError("Não foi possível consultar os pagamentos. Confirme pelo WhatsApp."); });
    return () => { alive = false; };
  }, [open]);

  const cats = useMemo(() => {
    const used = new Set(products.map(p => p.category));
    return ["Todos", ...PRODUCT_CATEGORIES.filter(c => used.has(c)), ...[...used].filter(c => !PRODUCT_CATEGORIES.includes(c))];
  }, [products]);
  const shown = useMemo(() => {
    const rows = products.filter(p => (cat === "Todos" || p.category === cat) && `${p.name} ${p.description}`.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR").trim()));
    if (sort === "name") rows.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    if (sort === "price") rows.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    return rows;
  }, [products, cat, search, sort]);
  const items = products.filter(p => cart[p.id]);
  const totalQty = items.reduce((s, p) => s + cart[p.id], 0);
  const total = items.reduce((s, p) => s + (p.price ?? 0) * cart[p.id], 0);
  const needsQuote = items.some(p => p.price == null);
  const canPay = items.length > 0 && !needsQuote && total > 0;
  const hasPayments = payments.pixCode || payments.boletoUrl || payments.boletoCode;
  const add = (id: string, delta: number) => setCart(c => {
    const product = products.find(p => p.id === id);
    if (product && !isProductAvailable(product)) return c;
    const next = { ...c }; const n = Math.max(0, (c[id] ?? 0) + delta);
    if (n === 0) delete next[id]; else next[id] = n;
    return next;
  });
  const payProduct = (id: string) => {
    const product = products.find(p => p.id === id);
    if (product && !isProductAvailable(product)) return;
    setCart(c => ({ ...c, [id]: c[id] || 1 }));
    setOpen(true);
  };
  const gate = account ? orderGate({ validated: account.validated, firstPurchase: account.first, total }) : "ok";
  const gateMessage = gate === "comodato_pending" ? "Para liberar as compras, valide primeiro seu comodato na Área do comerciante."
    : gate === "below_minimum" ? `Sua primeira compra é a compra de ativação: o pedido precisa ter no mínimo ${formatPrice(ACTIVATION_MINIMUM)}. Faltam ${formatPrice(ACTIVATION_MINIMUM - total)}.` : "";
  const finish = async () => {
    if (!items.length || placing) return;
    if (gate !== "ok") { setPaymentError(gateMessage); return; }
    if (!phone.replace(/\D/g, "")) { setPaymentError("Contato indisponível no momento."); return; }
    setPlacing(true); setPaymentError("");
    let order: { order_number: number; total: number };
    try { order = await placeStoreOrder(items.map(p => ({ product_id: p.id, quantity: cart[p.id] }))); }
    catch (e) { setPaymentError(e instanceof Error ? e.message : "Não foi possível registrar o pedido."); setPlacing(false); return; }
    const lines = items.map(p => `• ${cart[p.id]}x ${p.name}${p.price != null ? ` (${formatPrice(p.price)})` : " (a consultar)"}`);
    const msg = `Olá! Quero confirmar o pedido nº ${order.order_number}:\n\n${lines.join("\n")}${total > 0 ? `\n\n${needsQuote ? "Subtotal dos itens com preço" : "Total dos produtos"}: ${formatPrice(total)}` : ""}\n\nQuero confirmar disponibilidade, entrega e pagamento.`;
    const destination = `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`;
    setCart({}); setOpen(false); setPlacing(false);
    window.location.assign(destination);
  };
  async function copyPix() {
    try { await navigator.clipboard.writeText(payments.pixKey); setCopied(true); }
    catch { setPaymentError("Não foi possível copiar. Selecione e copie a chave Pix abaixo."); }
  }
  const [copiedBoleto, setCopiedBoleto] = useState(false);
  async function copyBoleto() {
    try { await navigator.clipboard.writeText(payments.boletoCode); setCopiedBoleto(true); } catch { /* ignore */ }
  }
  async function copyPixCode() {
    try { await navigator.clipboard.writeText(payments.pixCode); setCopiedCode(true); }
    catch { setPaymentError("Não foi possível copiar. Selecione e copie o código Pix abaixo."); }
  }

  return <main className="min-h-screen bg-muted pb-28">
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4 sm:px-8">
        <Link to="/" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">Voltar ao início</span></Link>
        <span className="whitespace-nowrap text-base font-black text-primary sm:text-lg">Coca-Cola <span className="hidden font-normal text-foreground min-[440px]:inline">| Loja</span></span>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Minha conta e meus pedidos" aria-pressed={view === "account"} onClick={() => { if (view === "account") { setView("catalog"); window.scrollTo({ top: 0 }); } else openAccount(); }} className={`account-pill ${view === "account" ? "account-pill-active" : ""}`}>
            <span aria-hidden className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-foreground text-xs font-black text-primary">
              {photo ? <img src={photo} alt="" className="h-full w-full rounded-full object-cover" /> : initials || <UserRound className="h-4 w-4" />}
              {account && account.open > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-bold text-background">{account.open}</span>}
            </span>
            <span className="flex flex-col text-left leading-tight">
              <span className="hidden whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.12em] text-primary-foreground/80 sm:block">{firstName ? `Olá, ${firstName}` : "Minha conta"}</span>
              <span className="whitespace-nowrap text-sm font-black">Meus pedidos</span>
            </span>
          </button>
          <Button variant="outline" aria-label={`Abrir carrinho, ${totalQty} itens`} onClick={() => setOpen(true)}><ShoppingCart /><span>{totalQty}</span></Button>
        </div>
      </div>
    </header>
    {view === "account" ? <CustomerArea onBack={() => { setView("catalog"); window.scrollTo({ top: 0 }); }} /> : <>
    <section className="bg-foreground text-background">
      <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6">
        <HomePhotoCarousel photos={catalogPhotos} fallback={catalogBanner.url} label="Fotos do catálogo" full />
        <h1 className="sr-only">Loja Coca-Cola</h1>
      </div>
    </section>
    <div className="sticky top-0 z-30 border-b border-border bg-card">
      <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-5 py-3 sm:px-8">
        {cats.map(c => <Button key={c} variant={cat === c ? "default" : "outline"} aria-pressed={cat === c} onClick={() => setCat(c)} size="sm" className={`shrink-0 rounded-full px-4 text-xs font-semibold ${cat === c ? "shadow-sm" : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:bg-card hover:text-primary"}`}>{c}</Button>)}
      </div>
    </div>
    <section className="mx-auto max-w-7xl px-5 py-6 sm:px-8">
      <button type="button" onClick={openAccount} className="account-banner group mb-6">
        <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm"><Receipt className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1 text-left">
          <span className="block text-sm font-black sm:text-base">Área do comerciante{firstName ? ` · ${firstName}` : ""}</span>
          <span className="block text-xs text-muted-foreground sm:text-sm">{account && account.orders > 0 ? `${account.orders} ${account.orders === 1 ? "pedido" : "pedidos"}${account.open ? ` · ${account.open} em andamento` : ""} — veja compras, entregas e quanto já gastou.` : "Veja tudo o que você comprou, as datas de entrega e quanto já gastou."}</span>
        </span>
        <span className="hidden shrink-0 items-center gap-1 rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground sm:inline-flex">Ver meus pedidos<ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></span>
        <ChevronRight className="h-5 w-5 shrink-0 text-primary sm:hidden" />
      </button>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div><h2 className="text-xl font-bold">{cat === "Todos" ? "Nosso catálogo" : cat}</h2><p className="mt-1 text-xs text-muted-foreground">{loading ? "Carregando..." : `${shown.length} produtos`}</p></div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <div className="relative min-w-0 flex-1 sm:w-64"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><input aria-label="Buscar produtos" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar produtos" className="h-10 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring" /></div>
          <select aria-label="Ordenar produtos" value={sort} onChange={e => setSort(e.target.value)} className="h-10 rounded-md border border-input bg-card px-2 text-xs"><option value="catalog">Ordem do catálogo</option><option value="name">Nome A–Z</option><option value="price">Menor preço</option></select>
        </div>
      </div>
      {error && <p role="alert" className="mb-4 text-destructive">{error}</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:gap-6">
        {loading && Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-border motion-reduce:animate-none" />)}
        {!loading && shown.length === 0 && <div className="col-span-full py-16 text-center text-muted-foreground"><Package className="mx-auto mb-3 h-8 w-8" />Nenhum produto encontrado.</div>}
      </div>
      {!loading && cats.filter(c => c !== "Todos").map(c => {
        const group = shown.filter(p => p.category === c);
        if (!group.length) return null;
        return <div key={c} className="mt-8 first:mt-0">
          <h3 className="mb-4 flex items-center gap-3 border-b-2 border-primary pb-2 text-lg font-black uppercase tracking-wide">{c}<span className="text-xs font-semibold normal-case text-muted-foreground">{group.length} produtos</span></h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:gap-6">
            {group.map(p => <ProductCard key={p.id} product={p} image={images[p.image_url] ?? productImage(p.image_url)} qty={cart[p.id] ?? 0} onChange={delta => add(p.id, delta)} onPay={() => payProduct(p.id)} />)}
          </div>
        </div>;
      })}
    </section>
    </>}
    {totalQty > 0 && <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card px-5 py-3 shadow-lg"><div className="mx-auto flex max-w-7xl items-center justify-between gap-3"><div><p className="text-xs text-muted-foreground">{totalQty} {totalQty === 1 ? "item" : "itens"} no pedido</p><p className="font-black">{total > 0 ? formatPrice(total) : "Sob consulta"}{needsQuote && total > 0 && <span className="ml-2 text-xs font-normal text-muted-foreground">+ itens a consultar</span>}</p></div><Button onClick={() => setOpen(true)} className="h-11"><ShoppingCart />Ver pedido<ArrowUpRight /></Button></div></div>}
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-lg p-5 sm:p-6">
        <DialogTitle className="text-xl font-black tracking-normal">Seu pedido</DialogTitle>
        <DialogDescription>{totalQty} {totalQty === 1 ? "item selecionado" : "itens selecionados"}</DialogDescription>
        {items.length === 0 ? <p className="py-8 text-center text-muted-foreground">Seu carrinho está vazio.</p> : <>
          <ul className="divide-y divide-border">{items.map(p => <li key={p.id} className="flex flex-wrap items-center gap-3 py-3"><img src={images[p.image_url] ?? productImage(p.image_url)} alt="" className="h-14 w-14 rounded-md object-contain" /><div className="min-w-0 flex-1"><p className="break-words text-sm font-semibold">{p.name}</p><p className="mt-1 text-xs text-muted-foreground">{p.price == null ? "Sob consulta" : formatPrice(p.price * cart[p.id])}</p></div><div className="flex items-center"><Button aria-label={`Diminuir ${p.name}`} size="icon" variant="ghost" onClick={() => add(p.id, -1)}><Minus /></Button><span className="w-6 text-center text-sm font-bold">{cart[p.id]}</span><Button aria-label={`Aumentar ${p.name}`} size="icon" variant="ghost" onClick={() => add(p.id, 1)}><Plus /></Button><Button aria-label={`Remover ${p.name}`} size="icon" variant="ghost" onClick={() => add(p.id, -cart[p.id])}><Trash2 className="text-muted-foreground" /></Button></div></li>)}</ul>
          <div className="border-t border-border pt-4"><div className="flex justify-between gap-3 font-bold"><span>{needsQuote ? "Subtotal informado" : "Total dos produtos"}</span><span>{total > 0 ? formatPrice(total) : "Sob consulta"}</span></div><p className="mt-2 text-xs text-muted-foreground">Confirme disponibilidade e valor da entrega antes de pagar.{needsQuote && " Há produtos com preço sob consulta."}</p></div>
          {canPay && hasPayments && <section className="space-y-3 border-t border-border pt-4"><h3 className="flex items-center gap-2 font-bold"><CreditCard className="h-4 w-4" />Formas de pagamento</h3>
            {payments.pixCode && <div className="border-l-2 border-primary pl-3"><div className="flex items-center justify-between"><strong className="text-sm">Pix copia e cola</strong><Button size="sm" variant="outline" onClick={copyPixCode}><Copy />{copiedCode ? "Copiado" : "Copiar código"}</Button></div><p className="mt-2 max-h-20 overflow-y-auto break-all text-xs text-muted-foreground">{payments.pixCode}</p><p className="mt-1 text-xs text-muted-foreground">Cole no aplicativo do seu banco para pagar.</p></div>}
            {payments.boletoCode && <div className="rounded-xl border border-border p-3"><div className="flex items-center justify-between gap-2"><strong className="flex items-center gap-2 text-sm"><Barcode className="h-4 w-4 text-primary" />Código do boleto</strong><Button size="sm" variant="outline" onClick={copyBoleto}><Copy />{copiedBoleto ? "Copiado" : "Copiar código"}</Button></div><p className="mt-2 break-all font-mono text-xs">{payments.boletoCode}</p><p className="mt-1 text-xs text-muted-foreground">Cole no aplicativo do seu banco, na opção pagar boleto.</p></div>}
            {payments.boletoUrl && <Button asChild variant="outline" className="w-full"><a href={payments.boletoUrl} target="_blank" rel="noopener noreferrer"><Barcode />Abrir boleto<ArrowUpRight /></a></Button>}
            <p className="text-xs leading-5 text-muted-foreground">Confira o beneficiário e o valor antes de pagar. O site não confirma o pagamento automaticamente. Envie seu pedido e comprovante pelo WhatsApp.</p>
            {payments.instructions && <p className="whitespace-pre-wrap break-words text-sm">{payments.instructions}</p>}
          </section>}
          {!paymentError && (!canPay || !hasPayments) && <p className="text-xs text-muted-foreground">{needsQuote ? "Confirme o preço pelo WhatsApp para receber os dados de pagamento." : "Solicite os dados de pagamento pelo WhatsApp."}</p>}
          {(paymentError || gateMessage) && <p role="alert" className="text-sm text-destructive">{paymentError || gateMessage}</p>}
          {gate === "comodato_pending" && <Button type="button" variant="outline" className="h-11 w-full" onClick={() => { setOpen(false); openAccount(); }}><ShieldCheck />Validar meu comodato</Button>}
          <Button onClick={finish} disabled={placing || gate !== "ok"} className="h-11 w-full"><MessageCircle />{placing ? "Registrando pedido…" : canPay && hasPayments ? "Enviar pedido e comprovante" : "Confirmar pedido no WhatsApp"}</Button>
        </>}
      </DialogContent>
    </Dialog>
  </main>;
}
