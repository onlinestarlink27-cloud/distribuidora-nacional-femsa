import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PRODUCT_CATEGORIES, formatPrice, productImage, resolveProductImages, type Product } from "@/lib/products";

import { Button } from "@/components/ui/button";
import { isWebUrl } from "@/lib/store-payments";
import { Pencil, Eye, EyeOff, Trash2 } from "lucide-react";

const empty = { id: "", name: "", category: PRODUCT_CATEGORIES[0], description: "", price: "", image_url: "", sort_order: "0", active: true };

export default function ProductsManager() {
  const [images, setImages] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState("");
  const [list, setList] = useState<Product[]>([]);
  const [f, setF] = useState(empty);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = async () => {
    const { data, error } = await supabase.from("products").select("*").order("sort_order");
    if (error) { setErr(error.message); return; }
    const rows = (data as Product[]) ?? [];
    setList(rows);
    try { setImages(await resolveProductImages(rows)); } catch { setErr("Erro ao carregar fotos."); }
  };
  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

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
      if (!f.name.trim()) throw new Error("Informe o nome do produto.");
      const parsedPrice = f.price.trim() === "" ? null : Number(f.price.replace(",", "."));
      if (parsedPrice !== null && (!Number.isFinite(parsedPrice) || parsedPrice < 0)) throw new Error("Informe um preço válido, igual ou maior que zero.");
      let image_url = f.image_url;
      if (!file && image_url && !image_url.startsWith("asset:") && !image_url.startsWith("storage:") && !isWebUrl(image_url)) throw new Error("Informe uma URL de imagem começando com https:// ou http://.");
      if (file) {
        if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) throw new Error("Escolha uma imagem de até 10 MB.");
        const ext = file.name.split(".").pop() || "jpg";
        const path = `${crypto.randomUUID()}.${ext}`;
        const up = await supabase.storage.from("product-images").upload(path, file, { contentType: file.type });
        if (up.error) throw up.error;
        image_url = `storage:${path}`;
      }
      const price = f.price.trim() === "" ? null : Number(f.price.replace(",", "."));
      const row = { name: f.name.trim(), category: f.category, description: f.description.trim(), price, image_url, sort_order: Number(f.sort_order) || 0, active: f.active };
      const res = f.id ? await supabase.from("products").update(row).eq("id", f.id) : await supabase.from("products").insert(row);
      if (res.error) throw res.error;
      setMsg(f.id ? "Produto atualizado!" : "Produto criado!");
      setF(empty); setFile(null); load();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Erro ao salvar");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (p: Product) => {
    const { error } = await supabase.from("products").update({ active: !p.active }).eq("id", p.id);
    if (error) { setErr(error.message); return; }
    load();
  };
  const remove = async (p: Product) => {
    if (!confirm(`Excluir "${p.name}"?`)) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (error) { setErr(error.message); return; }
    load();
  };

  return (
    <div className="space-y-6">
      <section className="panel-card accent-red panel-in">
        <h2 className="panel-title text-lg">{f.id ? "Editar produto" : "Novo produto"}</h2>
        {msg && <div className="panel-alert ok mt-3">{msg}</div>}
        {err && <div className="panel-alert bad mt-3">{err}</div>}
        <form onSubmit={save} className="mt-4 grid gap-3 sm:grid-cols-2">
          <div><label htmlFor="product-name" className="panel-label">Nome</label><input id="product-name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="panel-input" /></div>
          <div>
            <label htmlFor="product-category" className="panel-label">Categoria</label>
            <select id="product-category" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className="panel-input">
              {PRODUCT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2"><label htmlFor="product-description" className="panel-label">Descrição</label><input id="product-description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className="panel-input" /></div>
          <div><label htmlFor="product-price" className="panel-label">Preço (R$) — deixe vazio para ocultar</label><input id="product-price" inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} className="panel-input" placeholder="Ex: 39,90" /></div>
          <div><label htmlFor="product-order" className="panel-label">Ordem de exibição</label><input id="product-order" type="number" value={f.sort_order} onChange={(e) => setF({ ...f, sort_order: e.target.value })} className="panel-input" /></div>
          <div className="sm:col-span-2">
             <label htmlFor="product-photo-url" className="panel-label">Link da imagem (URL)</label>
             <input id="product-photo-url" type="url" value={f.image_url.startsWith("asset:") || f.image_url.startsWith("storage:") ? "" : f.image_url} placeholder="https://exemplo.com/foto.jpg" onChange={(e) => { setF({ ...f, image_url: e.target.value }); setFile(null); }} className="panel-input mb-3" />
            <label htmlFor="product-photo" className="panel-label">Foto</label>
            <div className="flex items-center gap-3">
              <img src={preview || images[f.image_url] || productImage(f.image_url)} alt="" className="h-16 w-16 rounded-lg object-cover" />
              <input id="product-photo" key={f.id + msg} type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="panel-input min-w-0" />
            </div>
             <p className="panel-muted mt-2 text-xs">Envie uma foto ou use seu link direto de imagem. Um arquivo escolhido tem prioridade sobre o link.</p>
          </div>
          <label className="flex items-center gap-2 text-sm text-primary-foreground">
            <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} className="h-4 w-4 accent-red-600" />
            Visível na loja
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <Button disabled={busy} className="panel-btn">{busy ? "Salvando..." : f.id ? "Salvar alterações" : "Adicionar produto"}</Button>
            {f.id && <Button type="button" onClick={() => { setF(empty); setFile(null); }} className="panel-btn-ghost">Cancelar</Button>}
          </div>
        </form>
      </section>

      <section className="panel-card accent-sky panel-in">
        <h2 className="panel-title text-lg">Produtos ({list.length})</h2>
        <div className="mt-4 space-y-2">
          {list.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/10 p-2">
              <img src={images[p.image_url] ?? productImage(p.image_url)} alt="" className="h-12 w-12 rounded-lg object-cover" />
              <div className="min-w-[120px] flex-1">
                <p className="truncate text-sm font-bold text-primary-foreground">{p.name} {!p.active && <span className="text-xs text-muted-foreground">(oculto)</span>}</p>
                <p className="panel-muted text-xs">{p.category}{p.price != null ? ` · ${formatPrice(p.price)}` : ""}</p>
              </div>
              <Button aria-label={`Editar ${p.name}`} title="Editar" size="icon" variant="ghost" onClick={() => edit(p)} className="panel-btn-ghost"><Pencil /></Button>
              <Button aria-label={`${p.active ? "Ocultar" : "Mostrar"} ${p.name}`} title={p.active ? "Ocultar" : "Mostrar"} size="icon" variant="ghost" onClick={() => toggle(p)} className="panel-btn-ghost">{p.active ? <Eye /> : <EyeOff />}</Button>
              <Button aria-label={`Excluir ${p.name}`} title="Excluir" size="icon" variant="ghost" onClick={() => remove(p)} className="panel-btn-ghost danger"><Trash2 /></Button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
