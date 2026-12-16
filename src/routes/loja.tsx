import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { PRODUCT_CATEGORIES, formatPrice, isProductAvailable, productImage, resolveProductImages, type Product } from "@/lib/products";
import { emptyPayments, loadStorePayments } from "@/lib/store-payments";
import { CATALOG_IMAGE_KEY, loadHomeImage } from "@/lib/home-image";
import CatalogBanner from "@/components/catalog-banner";
import headerLogo from "@/assets/loja/juntos-header-logo.png.asset.json";
import benefitsImage from "@/assets/beneficios-juntos.jpeg.asset.json";
import marcaCoca from "@/assets/loja/marca-coca-cola.jpg.asset.json";
import marcaFanta from "@/assets/loja/marca-fanta.jpg.asset.json";
import marcaSprite from "@/assets/loja/marca-sprite.jpg.asset.json";
import marcaKuat from "@/assets/loja/marca-kuat.jpg.asset.json";
import marcaSchweppes from "@/assets/loja/marca-schweppes.jpg.asset.json";
import marcaDelValle from "@/assets/loja/marca-del-valle.jpg.asset.json";
import marcaAguas from "@/assets/loja/marca-aguas.jpg.asset.json";
import tileCervejas from "@/assets/loja/categoria-cervejas.jpg.asset.json";
import tileChas from "@/assets/loja/categoria-chas.jpg.asset.json";
import tileIsotonicos from "@/assets/loja/categoria-isotonicos.jpg.asset.json";
import tileEnergeticos from "@/assets/loja/categoria-energeticos.jpg.asset.json";
import juntosLogo from "@/assets/juntos-plus.png.asset.json";
import bottlesPhoto from "@/assets/merchant-bottles-detail.jpg.asset.json";
import ProductCard from "@/components/product-card";
import StoreAccessGate from "@/components/store-access-gate";
import { clearStoreSession, landingView, type StoreView } from "@/lib/store-access";
import { loadCustomerArea, loadCustomerImages, placeStoreOrder } from "@/lib/store-orders";
import { isOpenOrder } from "@/lib/order-summary";
import { ACTIVATION_MINIMUM, isFirstPurchase, orderGate } from "@/lib/activation";
import CustomerArea from "@/components/customer-area";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ArrowLeft, ArrowUpRight, ShoppingCart, Plus, Minus, Search, Copy, CreditCard, Barcode, MessageCircle, Package, Trash2, UserRound, ShieldCheck, Handshake, BadgeCheck, Headset, Gift, House, Box, CircleHelp, ChevronDown, ChevronLeft, ChevronRight, LogOut, Star, ArrowRight } from "lucide-react";

const BRANDS = [
  { label: "Coca-Cola", img: marcaCoca.url, re: /coca/i },
  { label: "Fanta", img: marcaFanta.url, re: /fanta/i },
  { label: "Sprite", img: marcaSprite.url, re: /sprite/i },
  { label: "Kuat", img: marcaKuat.url, re: /kuat/i },
  { label: "Schweppes", img: marcaSchweppes.url, re: /schweppes/i },
  { label: "del Valle", img: marcaDelValle.url, re: /del ?valle/i },
  { label: "Águas e Hidratantes", img: marcaAguas.url, re: /água|agua|crystal|powerade|aquarius|hidrat/i },
];

/** Fundo de cada botão de categoria, no mesmo estilo das artes de marca. */
const CATEGORY_TILE_BG: Record<string, string> = {
  "Cervejas": "from-[#f6b21b] to-[#8a4b08]",
  "Chás": "from-[#3fae4a] to-[#12572a]",
  "Isotônicos": "from-[#28a8e8] to-[#0b4a75]",
  "Energéticos": "from-[#9ad317] to-[#20360a]",
  "Equipamentos": "from-[#8d99a6] to-[#2b3440]",
  "Material de divulgação": "from-[#ee2b36] to-[#7c0c14]",
};

/** Categorias cuja foto é uma cena real: ocupa o quadrinho inteiro, sem mesclar com o fundo. */
const CATEGORY_TILE_COVER = new Set(["Equipamentos", "Material de divulgação"]);

/** Quadrinhos prontos, no mesmo estilo das artes de marca. */
const CATEGORY_TILE_IMG: Record<string, string> = {
  "Cervejas": tileCervejas.url,
  "Chás": tileChas.url,
  "Isotônicos": tileIsotonicos.url,
  "Energéticos": tileEnergeticos.url,
};

export default function Loja() {
  const requestedView: StoreView = new URLSearchParams(window.location.search).get("area") === "cliente" ? "account" : "catalog";
  return <StoreAccessGate>{justEntered => <StoreCatalog initialView={landingView(justEntered) === "account" ? "account" : requestedView} />}</StoreAccessGate>;
}

function StoreCatalog({ initialView }: { initialView: StoreView }) {
  const [catalogPhotos, setCatalogPhotos] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const gallery = await loadHomeImage(CATALOG_IMAGE_KEY);
        if (alive) setCatalogPhotos(gallery.images.map(photo => photo.url));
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
  const [brand, setBrand] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [benefitsOpen, setBenefitsOpen] = useState(false);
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
    const brandRe = BRANDS.find(b => b.label === brand)?.re;
    const rows = products.filter(p => (cat === "Todos" || p.category === cat) && (!brandRe || brandRe.test(p.name)) && `${p.name} ${p.description}`.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR").trim()));
    if (sort === "name") rows.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    if (sort === "price") rows.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    return rows;
  }, [products, cat, brand, search, sort]);
  const items = products.filter(p => cart[p.id]);
  const totalQty = items.reduce((s, p) => s + cart[p.id], 0);
  const total = items.reduce((s, p) => s + (p.price ?? 0) * cart[p.id], 0);
  const needsQuote = items.some(p => !isProductAvailable(p));
  const canPay = items.length > 0 && !needsQuote && total > 0;
  const hasPayments = payments.pixCode || payments.boletoUrl || payments.boletoCode;
  const add = (id: string, delta: number) => setCart(c => {
    const product = products.find(p => p.id === id);
    if (product && !isProductAvailable(product) && delta > 0) return c;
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
    if (needsQuote) { setPaymentError("Um produto do pedido ficou indisponível. Remova-o do carrinho para continuar."); return; }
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

  const goProducts = () => { setView("catalog"); window.setTimeout(() => document.getElementById("produtos")?.scrollIntoView({ behavior: "smooth" }), 60); };
  const showAll = () => { setCat("Todos"); setBrand(""); setSearch(""); goProducts(); };
  const talk = (text = "") => { const n = phone.replace(/\D/g, ""); if (n) window.open(`https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`, "_blank", "noopener"); };
  const logout = () => { clearStoreSession(); window.location.assign("/"); };
  const scrollBrands = (dir: number) => { const el = document.getElementById("marcas"); el?.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: "smooth" }); };
  const navItems: [string, typeof UserRound, () => void, boolean][] = [
    ["Minha conta", House, openAccount, view === "account"],
    ["Catálogo", Box, goProducts, view === "catalog"],
    ["Meus benefícios", Gift, () => setBenefitsOpen(true), benefitsOpen],
    ["Fale conosco", Headset, () => talk(), false],
    ["Ajuda", CircleHelp, () => setHelpOpen(true), false],
  ];

  return <main className="min-h-screen bg-muted pb-28">
    <header className="bg-gradient-to-r from-[#d0101f] via-[#e41e2b] to-[#c8102e] text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
        <Link to="/" aria-label="Voltar ao início" className="min-w-0 shrink"><img src={headerLogo.url} alt="Coca-Cola | Juntos+ — Mais vantagens para o seu comércio" className="h-7 w-auto max-w-full object-contain object-left sm:h-11" /></Link>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <button type="button" aria-label="Minha conta e meus pedidos" aria-pressed={view === "account"} onClick={() => { if (view === "account") { setView("catalog"); window.scrollTo({ top: 0 }); } else openAccount(); }} className="flex items-center gap-2 rounded-full bg-[#9b0a17]/80 py-1 pl-1 pr-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_4px_14px_-4px_rgba(0,0,0,0.5)] ring-1 ring-white/15 transition hover:bg-[#7d0812] sm:pr-3">
            <span aria-hidden className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-xs font-black text-[#c8102e] sm:h-9 sm:w-9">
              {photo ? <img src={photo} alt="" className="h-full w-full rounded-full object-cover" /> : initials || <UserRound className="h-4 w-4" />}
              {account && account.open > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-black px-1 text-[10px] font-bold text-white">{account.open}</span>}
            </span>
            <span className="hidden flex-col text-left leading-tight sm:flex"><span className="whitespace-nowrap text-sm font-bold">{firstName ? `Olá, ${firstName}` : "Minha conta"}</span><span className="text-xs text-white/85">Comerciante</span></span>
            <ChevronDown className="hidden h-4 w-4 sm:block" />
          </button>
          <button type="button" aria-label={`Abrir carrinho, ${totalQty} itens`} onClick={() => setOpen(true)} className="relative flex h-9 items-center gap-1 rounded-full bg-white px-3 text-sm font-black text-[#c8102e] shadow-md transition hover:bg-white/90 sm:h-10"><ShoppingCart className="h-4 w-4" />{totalQty}</button>
          <button type="button" onClick={logout} className="flex h-9 items-center gap-1.5 rounded-full bg-[#9b0a17]/80 px-3 text-sm font-bold ring-1 ring-white/15 transition hover:bg-[#7d0812] sm:h-10 sm:px-4"><span className="hidden sm:inline">Sair</span><LogOut className="h-4 w-4" /><span className="sr-only sm:hidden">Sair</span></button>
        </div>
      </div>
      <nav aria-label="Menu da loja" className="bg-[#141414] text-white">
        <div className="mx-auto flex max-w-7xl justify-between gap-1 overflow-x-auto px-2 py-1.5 text-sm font-semibold sm:px-6">
          {navItems.map(([label, I, go, active]) => <button key={label} type="button" onClick={go} aria-current={active ? "page" : undefined} className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 transition sm:px-5 ${active ? "bg-gradient-to-b from-[#ee2b36] to-[#c8102e] shadow-[0_4px_14px_-4px_rgba(228,30,43,0.8)]" : "hover:bg-white/10"}`}><I className="h-4 w-4 sm:h-5 sm:w-5" />{label}</button>)}
        </div>
      </nav>
    </header>
    {view === "account" ? <CustomerArea onBack={() => { setView("catalog"); window.scrollTo({ top: 0 }); }} /> : <>
    <h1 className="sr-only">Loja Coca-Cola Juntos+</h1>
    <CatalogBanner photos={catalogPhotos} onShop={showAll} />
    <section aria-labelledby="marcas-titulo" className="bg-gradient-to-b from-[#1b1b1b] to-[#0d0d0d] px-2 pb-4 pt-3 sm:px-4">
      <div className="mx-auto max-w-7xl">
        <h2 id="marcas-titulo" className="mb-3 flex items-center gap-2 text-base font-black text-white sm:text-lg"><span className="flex h-9 w-11 items-center justify-center rounded-r-full rounded-l-lg bg-[#e41e2b] shadow-[0_0_16px_rgba(228,30,43,0.6)]"><ShoppingCart className="h-5 w-5" /></span>Navegue por categoria:</h2>
        <div className="relative">
          <button type="button" aria-label="Ver marcas anteriores" onClick={() => scrollBrands(-1)} className="absolute -left-1 top-[40%] z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black shadow hover:bg-white"><ChevronLeft className="h-4 w-4" /></button>
          <div id="marcas" className="flex snap-x gap-2.5 overflow-x-auto scroll-smooth px-7 pb-1 [scrollbar-width:none] sm:gap-3">
            {BRANDS.map(b => <button key={b.label} type="button" aria-pressed={brand === b.label} onClick={() => { setBrand(brand === b.label ? "" : b.label); setCat("Todos"); goProducts(); }} className={`group flex w-[5.6rem] shrink-0 snap-start flex-col overflow-hidden rounded-xl bg-[#2a2a2a] ring-2 transition hover:-translate-y-1 sm:w-[7.4rem] ${brand === b.label ? "ring-[#e41e2b] shadow-[0_0_18px_rgba(228,30,43,0.7)]" : "ring-white/10 hover:ring-white/40"}`}>
              <img src={b.img} alt="" className="aspect-[118/104] w-full object-cover transition group-hover:scale-105" />
              <span className="flex min-h-9 items-center justify-center px-1 py-1.5 text-center text-[11px] font-semibold leading-tight text-white sm:text-[13px]">{b.label}</span>
            </button>)}
            {cats.filter(c => !["Todos", "Refrigerantes", "Sucos e Águas"].includes(c)).map(c => {
              const product = products.find(p => p.category === c);
              if (!product) return null;
              return <button key={c} type="button" aria-pressed={cat === c} onClick={() => { setCat(cat === c ? "Todos" : c); setBrand(""); setSearch(""); goProducts(); }} className={`group flex w-[5.6rem] shrink-0 snap-start flex-col overflow-hidden rounded-xl bg-[#2a2a2a] ring-2 transition hover:-translate-y-1 sm:w-[7.4rem] ${cat === c ? "ring-[#e41e2b] shadow-[0_0_18px_rgba(228,30,43,0.7)]" : "ring-white/10 hover:ring-white/40"}`}>
                <span className={`flex aspect-[118/104] w-full items-center justify-center overflow-hidden bg-gradient-to-b ${CATEGORY_TILE_BG[c] ?? "from-[#ee2b36] to-[#7c0c14]"}`}>
                  {CATEGORY_TILE_IMG[c]
                    ? <img src={CATEGORY_TILE_IMG[c]} alt="" className="h-full w-full object-cover transition group-hover:scale-105" />
                    : <img src={images[product.image_url] || productImage(product.image_url)} alt="" className={`h-full w-full transition group-hover:scale-105 ${CATEGORY_TILE_COVER.has(c) ? "object-cover" : "object-contain p-1 mix-blend-multiply"}`} />}
                </span>
                <span className="flex min-h-9 items-center justify-center px-1 py-1.5 text-center text-[11px] font-semibold leading-tight text-white sm:text-[13px]">{c}</span>
              </button>;
            })}
          </div>
          <button type="button" aria-label="Ver mais marcas" onClick={() => scrollBrands(1)} className="absolute -right-1 top-[40%] z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black shadow hover:bg-white"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
    </section>
    <div className="bg-[#0d0d0d] px-2 pb-3 sm:px-4">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#e41e2b] via-[#c8102e] to-[#8a0a14] py-2 pl-3 pr-2 text-white shadow-[0_6px_20px_-6px_rgba(228,30,43,0.7)] sm:pl-5">
        <h2 className="flex items-center gap-2 text-base font-black sm:text-xl"><Star className="h-5 w-5 fill-white sm:h-6 sm:w-6" />{brand || (cat === "Todos" ? "Produtos em destaque" : cat)}</h2>
        <button type="button" onClick={showAll} className="flex shrink-0 items-center gap-1.5 rounded-full border-2 border-white/90 px-3 py-1.5 text-xs font-bold transition hover:bg-white hover:text-[#c8102e] sm:px-4 sm:text-sm">Ver todos os produtos<ArrowRight className="h-4 w-4" /></button>
      </div>
    </div>
    <div className="sticky top-0 z-30 border-b border-border bg-card">
      <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-5 py-3 sm:px-8">
        {cats.map(c => <Button key={c} variant={cat === c ? "default" : "outline"} aria-pressed={cat === c} onClick={() => { setCat(c); setBrand(""); }} size="sm" className={`shrink-0 rounded-full px-4 text-xs font-semibold ${cat === c ? "shadow-sm" : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:bg-card hover:text-primary"}`}>{c}</Button>)}
      </div>
    </div>
    <section id="produtos" className="mx-auto max-w-7xl scroll-mt-16 px-5 py-6 sm:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div><p className="text-sm font-bold">{brand ? `Marca: ${brand}` : cat === "Todos" ? "Todos os produtos" : cat}</p><p className="mt-1 text-xs text-muted-foreground">{loading ? "Carregando..." : `${shown.length} produtos`}</p></div>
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
    <section className="border-y border-border bg-card"><div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-5 py-6 sm:grid-cols-3 sm:px-8">
      {[[Handshake, "Parceria de confiança", "Distribuidora oficial ao seu lado"], [BadgeCheck, "Produtos de qualidade", "Marcas que seu cliente procura"], [Headset, "Atendimento especializado", "Fale com a gente no WhatsApp"]].map(([Icon, t, d]) => { const I = Icon as typeof Handshake;
        return <div key={t as string} className="flex items-center gap-3"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><I className="h-6 w-6" /></span><div><p className="font-bold">{t as string}</p><p className="text-xs text-muted-foreground">{d as string}</p></div></div>; })}
    </div></section>
    <section className="mx-auto max-w-7xl px-3 py-6 sm:px-8"><div className="relative flex min-h-36 items-center overflow-hidden rounded-2xl bg-gradient-to-r from-[#a50d24] to-[#e41e2b] p-6 text-white shadow-lg">
      <div className="relative z-10 max-w-[60%]"><img src={juntosLogo.url} alt="Juntos+" className="mb-2 h-10 w-auto" /><p className="text-xl font-black sm:text-2xl">Crescendo juntos pelo seu negócio!</p></div>
      <img src={bottlesPhoto.url} alt="" className="absolute inset-y-0 right-0 h-full w-1/2 object-cover opacity-90 [mask-image:linear-gradient(to_right,transparent,black_40%)]" />
    </div></section>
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
          {(paymentError || needsQuote || gateMessage) && <p role="alert" className="text-sm text-destructive">{paymentError || (needsQuote ? "Um produto do pedido ficou indisponível. Remova-o do carrinho para continuar." : gateMessage)}</p>}
          {gate === "comodato_pending" && <Button type="button" variant="outline" className="h-11 w-full" onClick={() => { setOpen(false); openAccount(); }}><ShieldCheck />Validar meu comodato</Button>}
          <Button onClick={finish} disabled={placing || needsQuote || gate !== "ok"} className="h-11 w-full"><MessageCircle />{placing ? "Registrando pedido…" : canPay && hasPayments ? "Enviar pedido e comprovante" : "Confirmar pedido no WhatsApp"}</Button>
        </>}
      </DialogContent>
    </Dialog>
    <Dialog open={benefitsOpen} onOpenChange={setBenefitsOpen}>
      <DialogContent className="w-[calc(100%-1rem)] max-w-[1228px] gap-0 overflow-y-auto border-0 bg-transparent p-0 shadow-none max-h-[94dvh] [&>button]:hidden">
        <DialogTitle className="sr-only">Meus benefícios Juntos+</DialogTitle>
        <DialogDescription className="sr-only">Conheça os benefícios do Juntos+: freezers expositores, mesas com cadeiras, banner promocional e fachada para seu comércio.</DialogDescription>
        <div className="relative">
          <img src={benefitsImage.url} alt="Conheça os benefícios do Juntos+: freezer expositor de 1 porta, freezer expositor de 2 portas, 4 mesas com cadeiras, banner promocional e fachada para seu comércio. Parceria de longo prazo, mais vendas para seu negócio, suporte e acompanhamento e qualidade Coca-Cola no seu comércio. Juntos+, crescendo juntos!" className="block h-auto w-full" />
          <button type="button" aria-label="Fechar benefícios" onClick={() => setBenefitsOpen(false)} className="absolute right-[7.4%] top-[3.5%] h-[7%] w-[5%] min-h-8 min-w-8 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" />
        </div>
      </DialogContent>
    </Dialog>
    <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-2xl p-5 sm:p-6">
        <DialogTitle className="flex items-center gap-2 text-xl font-black"><CircleHelp className="h-5 w-5 text-primary" />Como comprar</DialogTitle>
        <DialogDescription>Passo a passo para fazer seu pedido no Juntos+.</DialogDescription>
        <ol className="space-y-3 text-sm">
          {["Escolha uma marca em “Navegue por categoria” ou veja todos os produtos.", "Toque em “Adicionar ao carrinho” nos produtos que deseja.", "Abra o carrinho e confira os itens e o total.", "Confirme o pedido pelo WhatsApp. Acompanhe tudo em “Minha conta”."].map((t, i) => <li key={i} className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-black text-primary-foreground">{i + 1}</span><span>{t}</span></li>)}
        </ol>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <Button onClick={() => { setHelpOpen(false); showAll(); }}><ShoppingCart />Ver produtos</Button>
          <Button variant="outline" onClick={() => talk("Olá! Preciso de ajuda com a loja Juntos+.")}><Headset />Falar com a gente</Button>
        </div>
      </DialogContent>
    </Dialog>
  </main>;
}
