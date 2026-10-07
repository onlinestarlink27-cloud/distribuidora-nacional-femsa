import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PRODUCT_CATEGORIES, formatPrice, productImage, type Product } from "@/lib/products";

const empty = { id: "", name: "", category: PRODUCT_CATEGORIES[0], description: "", price: "", image_url: "", sort_order: "0", active: true };

export default function ProductsManager() {
  const [list, setList] = useState<Product[]>([]);
  const [f, setF] = useState(empty);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = () =>
    supabase.from("products").select("*").order("sort_order").then(({ data }) => setList((data as Product[]) ?? []));

  useEffect(() => {
    load();
    const ch = supabase
      .channel("admin-products")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, []);

  const edit = (p: Product) => {
    setF({ id: p.id, name: p.name, category: p.category, description: p.description, price: p.price == null ? "" : String(p.price), image_url: p.image_url, sort_order: String(p.sort_order), active: p.active });
    setFile(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr(""); setMsg("");
    try {
      let image_url = f.image_url;
      if (file) {
        const ext = file.name.split(".").pop() || "jpg";
        const path = `${crypto.randomUUID()}.${ext}`;
        const up = await supabase.storage.from("product-images").upload(path, file, { contentType: file.type });
        if (up.error) throw up.error;
        const s = await supabase.storage.from("product-images").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
        if (s.error) throw s.error;
        image_url = s.data.signedUrl;
      }
      const price = f.price.trim() === "" ? null : Number(f.price.replace(",", "."));
      const row = { name: f.name.trim(), category: f.category, description: f.description.trim(), price, image_url, sort_order: Number(f.sort_order) || 0, active: f.active };
      const res = f.id ? await supabase.from("products").update(row).eq("id", f.id) : await supabase.from("products").insert(row);
      if (res.error) throw res.error;
      setMsg(f.id ? "Produto atualizado!" : "Produto criado!");
      setF(empty); setFile(null); load();
    } catch (e: any) {
      setErr(e.message ?? "Erro ao salvar");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (p: Product) => {
    await supabase.from("products").update({ active: !p.active }).eq("id", p.id);
    load();
  };
  const remove = async (p: Product) => {
    if (!confirm(`Excluir "${p.name}"?`)) return;
    await supabase.from("products").delete().eq("id", p.id);
    load();
  };

  return (
    <div className="space-y-6">
      <section className="panel-card accent-red panel-in">
        <h2 className="panel-title text-lg">{f.id ? "Editar produto" : "Novo produto"}</h2>
        <p className="panel-muted mt-1 text-xs">Os produtos aparecem na página "Começar a comprar" (/loja).</p>
        {msg && <div className="panel-alert ok mt-3">{msg}</div>}
        {err && <div className="panel-alert bad mt-3">{err}</div>}
        <form onSubmit={save} className="mt-4 grid gap-3 sm:grid-cols-2">
          <div><label className="panel-label">Nome</label><input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="panel-input" /></div>
          <div>
            <label className="panel-label">Categoria</label>
            <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className="panel-input">
              {PRODUCT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2"><label className="panel-label">Descrição</label><input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className="panel-input" /></div>
          <div><label className="panel-label">Preço (R$) — deixe vazio para ocultar</label><input inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} className="panel-input" placeholder="Ex: 39,90" /></div>
          <div><label className="panel-label">Ordem de exibição</label><input type="number" value={f.sort_order} onChange={(e) => setF({ ...f, sort_order: e.target.value })} className="panel-input" /></div>
          <div className="sm:col-span-2">
            <label className="panel-label">Foto</label>
            <div className="flex items-center gap-3">
              <img src={file ? URL.createObjectURL(file) : productImage(f.image_url)} alt="" className="h-16 w-16 rounded-lg object-cover" />
              <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="panel-input" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-zinc-300">
            <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} className="h-4 w-4 accent-red-600" />
            Visível na loja
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <button disabled={busy} className="panel-btn">{busy ? "Salvando..." : f.id ? "Salvar alterações" : "Adicionar produto"}</button>
            {f.id && <button type="button" onClick={() => { setF(empty); setFile(null); }} className="panel-btn-ghost">Cancelar</button>}
          </div>
        </form>
      </section>

      <section className="panel-card accent-sky panel-in">
        <h2 className="panel-title text-lg">Produtos ({list.length})</h2>
        <div className="mt-4 space-y-2">
          {list.map((p) => (
            <div key={p.id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-2">
              <img src={productImage(p.image_url)} alt="" className="h-12 w-12 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-zinc-100">{p.name} {!p.active && <span className="text-xs text-amber-400">(oculto)</span>}</p>
                <p className="panel-muted text-xs">{p.category}{p.price != null ? ` · ${formatPrice(p.price)}` : ""}</p>
              </div>
              <button onClick={() => edit(p)} className="panel-btn-ghost">Editar</button>
              <button onClick={() => toggle(p)} className="panel-btn-ghost">{p.active ? "Ocultar" : "Mostrar"}</button>
              <button onClick={() => remove(p)} className="panel-btn-ghost danger">Excluir</button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
