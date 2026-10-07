import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { PRODUCT_CATEGORIES, formatPrice, productImage, type Product } from "@/lib/products";

const RED = "#E30613";

export default function Loja() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [cat, setCat] = useState("Todos");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [phone, setPhone] = useState("5583991296874");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const load = () =>
      supabase
        .from("products")
        .select("*")
        .eq("active", true)
        .order("sort_order")
        .then(({ data }) => {
          setProducts((data as Product[]) ?? []);
          setLoading(false);
        });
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
    return () => {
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
    const msg = `Olá! Quero fazer este pedido:\n\n${lines.join("\n")}${total > 0 ? `\n\nTotal estimado: ${formatPrice(total)}` : ""}`;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  return (
    <main className="min-h-screen bg-neutral-50 pb-28">
      <header className="sticky top-0 z-40 text-white shadow-lg" style={{ backgroundColor: RED }}>
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" className="text-sm font-bold opacity-90 hover:opacity-100">← Início</Link>
          <h1 className="text-lg font-black uppercase tracking-wider">Loja Coca-Cola</h1>
          <button onClick={() => setOpen(true)} className="rounded-full bg-white/20 px-3 py-1 text-sm font-bold">
            🛒 {totalQty}
          </button>
        </div>
        <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 pb-3">
          {cats.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold uppercase transition ${cat === c ? "bg-white text-red-600" : "bg-white/15 text-white"}`}
            >
              {c}
            </button>
          ))}
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl grid-cols-2 gap-3 px-4 py-6 sm:grid-cols-3 lg:grid-cols-4">
        {loading && <p className="col-span-full text-center text-neutral-500">Carregando produtos...</p>}
        {!loading && shown.length === 0 && <p className="col-span-full text-center text-neutral-500">Nenhum produto disponível.</p>}
        {shown.map((p) => (
          <article key={p.id} className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-neutral-200">
            <div className="aspect-square bg-white">
              <img src={productImage(p.image_url)} alt={p.name} loading="lazy" className="h-full w-full object-cover" />
            </div>
            <div className="flex flex-1 flex-col p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: RED }}>{p.category}</p>
              <h2 className="mt-0.5 text-sm font-black leading-tight text-neutral-900">{p.name}</h2>
              {p.description && <p className="mt-1 text-xs text-neutral-500">{p.description}</p>}
              {p.price != null && <p className="mt-2 text-base font-black text-neutral-900">{formatPrice(p.price)}</p>}
              <div className="mt-auto pt-3">
                {cart[p.id] ? (
                  <div className="flex items-center justify-between rounded-xl border-2 px-2 py-1" style={{ borderColor: RED }}>
                    <button onClick={() => add(p.id, -1)} className="px-2 text-lg font-black" style={{ color: RED }}>−</button>
                    <span className="font-black">{cart[p.id]}</span>
                    <button onClick={() => add(p.id, 1)} className="px-2 text-lg font-black" style={{ color: RED }}>+</button>
                  </div>
                ) : (
                  <button onClick={() => add(p.id, 1)} className="w-full rounded-xl py-2 text-xs font-black uppercase text-white" style={{ backgroundColor: RED }}>
                    Adicionar
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </section>

      {totalQty > 0 && (
        <button
          onClick={() => setOpen(true)}
          className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-md items-center justify-between rounded-xl px-5 py-4 text-sm font-black uppercase text-white shadow-2xl"
          style={{ backgroundColor: RED }}
        >
          <span>Ver carrinho ({totalQty})</span>
          <span>{total > 0 ? formatPrice(total) : "→"}</span>
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 sm:items-center" onClick={() => setOpen(false)}>
          <div className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black">Seu pedido</h3>
              <button onClick={() => setOpen(false)} className="text-neutral-500">✕</button>
            </div>
            {items.length === 0 ? (
              <p className="py-6 text-center text-neutral-500">Carrinho vazio.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {items.map((p) => (
                  <li key={p.id} className="flex items-center gap-3">
                    <img src={productImage(p.image_url)} alt="" className="h-12 w-12 rounded-lg object-cover" />
                    <div className="flex-1 text-sm font-bold">{p.name}</div>
                    <button onClick={() => add(p.id, -1)} className="px-2 font-black" style={{ color: RED }}>−</button>
                    <span className="w-5 text-center font-black">{cart[p.id]}</span>
                    <button onClick={() => add(p.id, 1)} className="px-2 font-black" style={{ color: RED }}>+</button>
                  </li>
                ))}
              </ul>
            )}
            {total > 0 && <p className="mt-4 text-right font-black">Total: {formatPrice(total)}</p>}
            <button
              disabled={items.length === 0}
              onClick={finish}
              className="mt-5 w-full rounded-xl py-4 text-sm font-black uppercase text-white disabled:opacity-50"
              style={{ backgroundColor: "#25D366" }}
            >
              Finalizar pedido no WhatsApp
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
