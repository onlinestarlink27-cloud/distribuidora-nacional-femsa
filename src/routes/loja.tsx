import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { PRODUCT_CATEGORIES, formatPrice, productImage, resolveProductImages, type Product } from "@/lib/products";

import { Button } from "@/components/ui/button";
import { ArrowLeft, ShoppingCart, Plus, Minus, X } from "lucide-react";

export default function Loja() {
  const [products, setProducts] = useState<Product[]>([]);
  const [images, setImages] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [cat, setCat] = useState("Todos");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [phone, setPhone] = useState("");
  const [open, setOpen] = useState(false);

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
    supabase
      .from("site_settings")
      .select("value")
      .eq("key", "whatsapp_phone")
      .maybeSingle()
      .then(({ data }) => data?.value && setPhone(data.value));
    const ch = supabase
      .channel("loja-products")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, load)
      .subscribe();
    const refresh = setInterval(load, 50 * 60 * 1000);
    return () => {
      alive = false;
      clearInterval(refresh);
      supabase.removeChannel(ch);
    };
  }, []);

  const cats = useMemo(() => {
    const used = new Set(products.map((p) => p.category));
    const ordered = PRODUCT_CATEGORIES.filter((c) => used.has(c));
    used.forEach((c) => !ordered.includes(c) && ordered.push(c));
    return ["Todos", ...ordered];
  }, [products]);

  const shown = cat === "Todos" ? products : products.filter((p) => p.category === cat);
  const items = products.filter((p) => cart[p.id]);
  const totalQty = items.reduce((s, p) => s + cart[p.id], 0);
  const total = items.reduce((s, p) => s + (p.price ?? 0) * cart[p.id], 0);

  const add = (id: string, d: number) =>
    setCart((c) => {
      const n = Math.max(0, (c[id] ?? 0) + d);
      const next = { ...c };
      if (n === 0) delete next[id];
      else next[id] = n;
      return next;
    });

  const finish = () => {
    const lines = items.map((p) => `• ${cart[p.id]}x ${p.name}${p.price != null ? ` (${formatPrice(p.price)})` : ""}`);
    if (!phone.replace(/\D/g, "")) { setError("Contato indisponível no momento."); return; }
    const msg = `Olá! Quero fazer este pedido:\n\n${lines.join("\n")}${total > 0 ? `\n\nTotal estimado: ${formatPrice(total)}` : ""}`;
    window.open(`https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  };

  return (
    <main className="min-h-screen bg-muted pb-28">
      <header className="sticky top-0 z-40 bg-primary text-primary-foreground shadow-lg">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" className="text-sm font-bold opacity-90 hover:opacity-100"><ArrowLeft className="inline h-4 w-4" /> Início</Link>
          <h1 className="text-lg font-black uppercase tracking-normal">Loja Coca-Cola</h1>
          <Button onClick={() => setOpen(true)} className="rounded-md bg-primary-foreground/20 px-3 py-1 text-sm font-bold">
            <ShoppingCart /> {totalQty}
          </Button>
        </div>
        <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 pb-3">
          {cats.map((c) => (
            <Button
              key={c}
              onClick={() => setCat(c)}
              className={`whitespace-nowrap rounded-md px-4 py-1.5 text-xs font-bold uppercase transition ${cat === c ? "bg-card text-primary" : "bg-primary-foreground/15 text-primary-foreground"}`}
            >
              {c}
            </Button>
          ))}
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl grid-cols-2 gap-3 px-4 py-6 sm:grid-cols-3 lg:grid-cols-4">
        {error && <p role="alert" className="col-span-full text-destructive">{error}</p>}
        {loading && <p className="col-span-full text-center text-muted-foreground">Carregando produtos...</p>}
        {!loading && shown.length === 0 && <p className="col-span-full text-center text-muted-foreground">Nenhum produto disponível.</p>}
        {shown.map((p) => (
          <article key={p.id} className="flex flex-col overflow-hidden rounded-lg bg-card shadow-sm ring-1 ring-border">
            <div className="aspect-square bg-card">
              <img src={images[p.image_url] ?? productImage(p.image_url)} alt={p.name} loading="lazy" width={768} height={768} className="h-full w-full object-contain" />
            </div>
            <div className="flex flex-1 flex-col p-3">
              <p className="text-primary text-[10px] font-bold uppercase tracking-normal">{p.category}</p>
              <h2 className="mt-0.5 text-sm font-black leading-tight text-foreground">{p.name}</h2>
              {p.description && <p className="mt-1 text-xs text-muted-foreground">{p.description}</p>}
              {p.price != null && <p className="mt-2 text-base font-black text-foreground">{formatPrice(p.price)}</p>}
              <div className="mt-auto pt-3">
                {cart[p.id] ? (
                  <div className="flex items-center justify-between rounded-lg border-2 border-primary px-2 py-1">
                    <Button aria-label={`Diminuir ${p.name}`} variant="ghost" size="icon" onClick={() => add(p.id, -1)} className="px-2 text-lg font-black"><Minus /></Button>
                    <span className="font-black">{cart[p.id]}</span>
                    <Button aria-label={`Aumentar ${p.name}`} variant="ghost" size="icon" onClick={() => add(p.id, 1)} className="px-2 text-lg font-black"><Plus /></Button>
                  </div>
                ) : (
                  <Button onClick={() => add(p.id, 1)} className="w-full bg-primary rounded-lg py-2 text-xs font-black uppercase text-primary-foreground">
                    Adicionar
                  </Button>
                )}
              </div>
            </div>
          </article>
        ))}
      </section>

      {totalQty > 0 && (
        <Button
          onClick={() => setOpen(true)}
          className="bg-primary fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-md items-center justify-between rounded-lg px-5 py-4 text-sm font-black uppercase text-primary-foreground shadow-2xl"
         
        >
          <span>Ver carrinho ({totalQty})</span>
          <span>{total > 0 ? formatPrice(total) : "→"}</span>
        </Button>
      )}

      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-foreground/50 sm:items-center" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label="Seu pedido" className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-lg bg-card p-5 sm:rounded-lg" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black">Seu pedido</h3>
              <Button aria-label="Fechar carrinho" variant="ghost" size="icon" onClick={() => setOpen(false)} className="text-muted-foreground"><X /></Button>
            </div>
            {items.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground">Carrinho vazio.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {items.map((p) => (
                  <li key={p.id} className="flex items-center gap-3">
                    <img src={images[p.image_url] ?? productImage(p.image_url)} alt="" className="h-12 w-12 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1 text-sm font-bold">{p.name}</div>
                    <Button aria-label={`Diminuir ${p.name}`} variant="ghost" size="icon" onClick={() => add(p.id, -1)} className="px-2 font-black"><Minus /></Button>
                    <span className="w-5 text-center font-black">{cart[p.id]}</span>
                    <Button aria-label={`Aumentar ${p.name}`} variant="ghost" size="icon" onClick={() => add(p.id, 1)} className="px-2 font-black"><Plus /></Button>
                  </li>
                ))}
              </ul>
            )}
            {total > 0 && <p className="mt-4 text-right font-black">Total: {formatPrice(total)}</p>}
            <Button
              disabled={items.length === 0}
              onClick={finish}
              className="bg-primary mt-5 h-12 w-full rounded-lg py-4 text-sm font-black uppercase text-primary-foreground disabled:opacity-50"
              
            >
              Finalizar pedido no WhatsApp
            </Button>
          </div>
        </div>
      )}
    </main>
  );
}
