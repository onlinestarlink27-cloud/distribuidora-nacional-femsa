import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { PRODUCT_CATEGORIES, UNAVAILABLE_MESSAGE, formatPrice, isProductAvailable, productImage, resolveProductImages, type Product } from "@/lib/products";
import { emptyPayments, loadStorePayments } from "@/lib/store-payments";
import { CATALOG_IMAGE_KEY, loadHomeImage } from "@/lib/home-image";
import HomePhotoCarousel from "@/components/home-photo-carousel";
import catalogBanner from "@/assets/catalog-banner.png.asset.json";
import StoreAccessGate from "@/components/store-access-gate";
import { checkStoreAccess } from "@/lib/store-access";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ArrowLeft, ArrowUpRight, ShoppingCart, Plus, Minus, Search, Copy, CreditCard, Barcode, MessageCircle, Package, Trash2 } from "lucide-react";

export default function Loja() {
  return <StoreAccessGate><StoreCatalog /></StoreAccessGate>;
}

function StoreCatalog() {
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
  const hasPayments = payments.pixKey || payments.pixCode || payments.paymentUrl || payments.boletoUrl;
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
  const finish = async () => {
    if (!items.length) return;
    try {
      if (!await checkStoreAccess()) { setPaymentError("Seu código foi desativado ou seu acesso expirou. Entre novamente na loja."); return; }
    } catch { setPaymentError("Não foi possível verificar seu acesso. Tente novamente."); return; }
    if (!phone.replace(/\D/g, "")) { setPaymentError("Contato indisponível no momento."); return; }
    const lines = items.map(p => `• ${cart[p.id]}x ${p.name}${p.price != null ? ` (${formatPrice(p.price)})` : " (a consultar)"}`);
    const msg = `Olá! Quero confirmar este pedido:\n\n${lines.join("\n")}${total > 0 ? `\n\n${needsQuote ? "Subtotal dos itens com preço" : "Total dos produtos"}: ${formatPrice(total)}` : ""}\n\nQuero confirmar disponibilidade, entrega e pagamento.`;
    const destination = `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`;
    window.location.assign(destination);
  };
  async function copyPix() {
    try { await navigator.clipboard.writeText(payments.pixKey); setCopied(true); }
    catch { setPaymentError("Não foi possível copiar. Selecione e copie a chave Pix abaixo."); }
  }
  async function copyPixCode() {
    try { await navigator.clipboard.writeText(payments.pixCode); setCopiedCode(true); }
    catch { setPaymentError("Não foi possível copiar. Selecione e copie o código Pix abaixo."); }
  }

  return <main className="min-h-screen bg-muted pb-28">
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4 sm:px-8">
        <Link to="/" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">Voltar ao início</span></Link>
        <span className="text-lg font-black text-primary">Coca-Cola <span className="font-normal text-foreground">| Loja</span></span>
        <Button variant="outline" aria-label={`Abrir carrinho, ${totalQty} itens`} onClick={() => setOpen(true)}><ShoppingCart /><span>{totalQty}</span></Button>
      </div>
    </header>
    <section className="bg-foreground text-background">
      <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto mb-5 max-w-2xl"><HomePhotoCarousel photos={catalogPhotos} fallback={catalogBanner.url} label="Fotos do catálogo" /></div>
        <p className="mb-3 text-xs font-bold uppercase text-background/65">Bebidas · Equipamentos · Divulgação</p>
        <h1 className="text-3xl font-black sm:text-5xl">Loja Coca-Cola</h1>
        <p className="mt-3 max-w-xl text-sm text-background/80 sm:text-base">Os clássicos da sua geladeira. Tudo para o seu negócio.</p>
      </div>
    </section>
    <div className="sticky top-0 z-30 border-b border-border bg-card">
      <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-5 py-3 sm:px-8">
        {cats.map(c => <Button key={c} variant={cat === c ? "default" : "ghost"} aria-pressed={cat === c} onClick={() => setCat(c)} size="sm" className="shrink-0">{c}</Button>)}
      </div>
    </div>
    <section className="mx-auto max-w-7xl px-5 py-6 sm:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div><h2 className="text-xl font-bold">{cat === "Todos" ? "Nosso catálogo" : cat}</h2><p className="mt-1 text-xs text-muted-foreground">{loading ? "Carregando..." : `${shown.length} produtos`}</p></div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <div className="relative min-w-0 flex-1 sm:w-64"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><input aria-label="Buscar produtos" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar produtos" className="h-10 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring" /></div>
          <select aria-label="Ordenar produtos" value={sort} onChange={e => setSort(e.target.value)} className="h-10 rounded-md border border-input bg-card px-2 text-xs"><option value="catalog">Ordem do catálogo</option><option value="name">Nome A–Z</option><option value="price">Menor preço</option></select>
        </div>
      </div>
      {error && <p role="alert" className="mb-4 text-destructive">{error}</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
        {loading && Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-lg bg-border motion-reduce:animate-none" />)}
        {!loading && shown.length === 0 && <div className="col-span-full py-16 text-center text-muted-foreground"><Package className="mx-auto mb-3 h-8 w-8" />Nenhum produto encontrado.</div>}
        {shown.map(p => <article key={p.id} className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-shadow hover:shadow-lg">
          <div className="aspect-square overflow-hidden bg-card p-3 sm:p-5"><img src={images[p.image_url] ?? productImage(p.image_url)} alt={p.name} loading="lazy" width={768} height={768} onError={e => { if (e.currentTarget.src !== productImage("")) e.currentTarget.src = productImage(""); }} className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none" /></div>
          <div className="flex flex-1 flex-col border-t border-border p-3 sm:p-4">
            <p className="text-[10px] font-semibold uppercase text-primary">{p.category}</p>
            <h3 className="mt-2 min-h-10 break-words text-sm font-bold leading-5 sm:text-base">{p.name}</h3>
            {p.description && <p className="mt-1 text-xs leading-5 text-muted-foreground">{p.description}</p>}
            <div className="mt-auto pt-4">{isProductAvailable(p) ? <>
              <p className="mb-3 text-lg font-black">{formatPrice(p.price)}</p>
              {cart[p.id] ? <div className="flex h-10 items-center justify-between rounded-md border border-primary"><Button aria-label={`Diminuir ${p.name}`} size="icon" variant="ghost" onClick={() => add(p.id, -1)}><Minus /></Button><span className="text-sm font-bold">{cart[p.id]}</span><Button aria-label={`Aumentar ${p.name}`} size="icon" variant="ghost" onClick={() => add(p.id, 1)}><Plus /></Button></div> : <Button onClick={() => add(p.id, 1)} className="h-10 w-full text-xs sm:text-sm"><Plus />Adicionar</Button>}
              <Button variant="outline" className="mt-2 h-10 w-full text-xs sm:text-sm" aria-label={`Pagar ${p.name}`} onClick={() => payProduct(p.id)}><CreditCard />Pagar</Button>
            </> : <p className="mb-3 text-sm font-semibold text-muted-foreground">{UNAVAILABLE_MESSAGE}</p>}</div>
          </div>
        </article>)}
      </div>
    </section>
    {totalQty > 0 && <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card px-5 py-3 shadow-lg"><div className="mx-auto flex max-w-7xl items-center justify-between gap-3"><div><p className="text-xs text-muted-foreground">{totalQty} {totalQty === 1 ? "item" : "itens"} no pedido</p><p className="font-black">{total > 0 ? formatPrice(total) : "Sob consulta"}{needsQuote && total > 0 && <span className="ml-2 text-xs font-normal text-muted-foreground">+ itens a consultar</span>}</p></div><Button onClick={() => setOpen(true)} className="h-11"><ShoppingCart />Ver pedido<ArrowUpRight /></Button></div></div>}
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-lg p-5 sm:p-6">
        <DialogTitle className="text-xl font-black tracking-normal">Seu pedido</DialogTitle>
        <DialogDescription>{totalQty} {totalQty === 1 ? "item selecionado" : "itens selecionados"}</DialogDescription>
        {items.length === 0 ? <p className="py-8 text-center text-muted-foreground">Seu carrinho está vazio.</p> : <>
          <ul className="divide-y divide-border">{items.map(p => <li key={p.id} className="flex flex-wrap items-center gap-3 py-3"><img src={images[p.image_url] ?? productImage(p.image_url)} alt="" className="h-14 w-14 rounded-md object-contain" /><div className="min-w-0 flex-1"><p className="break-words text-sm font-semibold">{p.name}</p><p className="mt-1 text-xs text-muted-foreground">{p.price == null ? "Sob consulta" : formatPrice(p.price * cart[p.id])}</p></div><div className="flex items-center"><Button aria-label={`Diminuir ${p.name}`} size="icon" variant="ghost" onClick={() => add(p.id, -1)}><Minus /></Button><span className="w-6 text-center text-sm font-bold">{cart[p.id]}</span><Button aria-label={`Aumentar ${p.name}`} size="icon" variant="ghost" onClick={() => add(p.id, 1)}><Plus /></Button><Button aria-label={`Remover ${p.name}`} size="icon" variant="ghost" onClick={() => add(p.id, -cart[p.id])}><Trash2 className="text-muted-foreground" /></Button></div></li>)}</ul>
          <div className="border-t border-border pt-4"><div className="flex justify-between gap-3 font-bold"><span>{needsQuote ? "Subtotal informado" : "Total dos produtos"}</span><span>{total > 0 ? formatPrice(total) : "Sob consulta"}</span></div><p className="mt-2 text-xs text-muted-foreground">Confirme disponibilidade e valor da entrega antes de pagar.{needsQuote && " Há produtos com preço sob consulta."}</p></div>
          {canPay && hasPayments && <section className="space-y-3 border-t border-border pt-4"><h3 className="flex items-center gap-2 font-bold"><CreditCard className="h-4 w-4" />Formas de pagamento</h3>
            {payments.pixKey && <div className="border-l-2 border-primary pl-3"><div className="flex items-center justify-between"><strong className="text-sm">Pix</strong><Button size="sm" variant="outline" onClick={copyPix}><Copy />{copied ? "Copiado" : "Copiar chave"}</Button></div><p className="mt-2 break-all text-sm">{payments.pixKey}</p><p className="mt-1 text-xs text-muted-foreground">Beneficiário: {payments.beneficiary}</p></div>}
            {payments.pixCode && <div className="border-l-2 border-primary pl-3"><div className="flex items-center justify-between"><strong className="text-sm">Pix copia e cola</strong><Button size="sm" variant="outline" onClick={copyPixCode}><Copy />{copiedCode ? "Copiado" : "Copiar código"}</Button></div><p className="mt-2 max-h-20 overflow-y-auto break-all text-xs text-muted-foreground">{payments.pixCode}</p><p className="mt-1 text-xs text-muted-foreground">Cole no aplicativo do seu banco para pagar.</p></div>}
            {payments.paymentUrl && <Button asChild variant="outline" className="w-full"><a href={payments.paymentUrl} target="_blank" rel="noopener noreferrer"><CreditCard />Abrir link de pagamento<ArrowUpRight /></a></Button>}
            {payments.boletoUrl && <Button asChild variant="outline" className="w-full"><a href={payments.boletoUrl} target="_blank" rel="noopener noreferrer"><Barcode />Abrir boleto<ArrowUpRight /></a></Button>}
            <p className="text-xs leading-5 text-muted-foreground">Confira o beneficiário e o valor antes de pagar. O site não confirma o pagamento automaticamente. Envie seu pedido e comprovante pelo WhatsApp.</p>
            {payments.instructions && <p className="whitespace-pre-wrap break-words text-sm">{payments.instructions}</p>}
          </section>}
          {!paymentError && (!canPay || !hasPayments) && <p className="text-xs text-muted-foreground">{needsQuote ? "Confirme o preço pelo WhatsApp para receber os dados de pagamento." : "Solicite os dados de pagamento pelo WhatsApp."}</p>}
          {paymentError && <p role="alert" className="text-sm text-destructive">{paymentError}</p>}
          <Button onClick={finish} className="h-11 w-full"><MessageCircle />{canPay && hasPayments ? "Enviar pedido e comprovante" : "Confirmar pedido no WhatsApp"}</Button>
        </>}
      </DialogContent>
    </Dialog>
  </main>;
}
