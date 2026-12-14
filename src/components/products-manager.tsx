import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { packUnits, PRODUCT_CATEGORIES, formatPrice, isProductAvailable, productImage, resolveProductImages, type Product } from "@/lib/products";

import { Button } from "@/components/ui/button";
import { isWebUrl } from "@/lib/store-payments";
import { Pencil, Eye, EyeOff, Trash2 } from "lucide-react";

const empty = { id: "", name: "", category: PRODUCT_CATEGORIES[0], description: "", price: "", image_url: "", sort_order: "0", active: true, units: "" };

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
    setF({ id: p.id, name: p.name, category: p.category, description: p.description, price: isProductAvailable(p) ? String(p.price) : "", image_url: p.image_url, sort_order: String(p.sort_order), active: p.active, units: p.units_per_pack ? String(p.units_per_pack) : "" });
    setFile(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr(""); setMsg("");
    try {
      if (!f.name.trim()) throw new Error("Informe o nome do produto.");
      const parsedPrice = f.price.trim() === "" ? null : Number(f.price.replace(",", "."));
      if (parsedPrice !== null && (!Number.isFinite(parsedPrice) || parsedPrice <= 0)) throw new Error("Informe um preço maior que zero ou deixe vazio para indisponível.");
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
      const units = f.units.trim() === "" ? packUnits({ description: f.description, units_per_pack: null }) || null : Math.floor(Number(f.units));
      if (units !== null && (!Number.isFinite(units) || units < 1)) throw new Error("Informe quantas unidades vêm no fardo (1 ou mais).");
      const row = { units_per_pack: units, name: f.name.trim(), category: f.category, description: f.description.trim(), price, image_url, sort_order: Number(f.sort_order) || 0, active: f.active };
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

  const [q, setQ] = useState("");
  const [cat, setCat] = useState("Todas");
  const [onlyNoPrice, setOnlyNoPrice] = useState(false);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const cats = [...PRODUCT_CATEGORIES, ...new Set(list.map(p => p.category).filter(c => !PRODUCT_CATEGORIES.includes(c)))];
  const savePrice = async (p: Product) => {
    const raw = (prices[p.id] ?? "").trim();
    const price = raw === "" ? null : Number(raw.includes(",") ? raw.replace(/\./g, "").replace(",", ".") : raw);
    if (price !== null && (!Number.isFinite(price) || price <= 0)) { setErr(`Preço inválido em ${p.name}: informe um valor maior que zero ou deixe vazio.`); return; }
    setErr(""); setMsg("");
    const { error } = await supabase.from("products").update({ price }).eq("id", p.id);
    if (error) { setErr(error.message); return; }
    setMsg(`Preço de ${p.name} salvo!`);
    setPrices(({ [p.id]: _, ...rest }) => rest);
    load();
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
          <div><label htmlFor="product-price" className="panel-label">Preço (R$) — deixe vazio para indisponível</label><input id="product-price" inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} className="panel-input" placeholder="Ex: 39,90" /></div>
          <div><label htmlFor="product-units" className="panel-label">Unidades por fardo (preço por unidade)</label><input id="product-units" type="number" min={1} value={f.units} onChange={(e) => setF({ ...f, units: e.target.value })} className="panel-input" placeholder="Ex: 12" /></div>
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="panel-title text-lg">Produtos ({list.length}) · <span className="text-sm font-semibold text-muted-foreground">{list.filter(p => !isProductAvailable(p)).length} sem preço</span></h2>
          <div className="flex flex-wrap gap-2">
            <input aria-label="Buscar produto" placeholder="Buscar produto…" value={q} onChange={e => setQ(e.target.value)} className="panel-input w-48" />
            <label className="flex items-center gap-2 text-sm text-primary-foreground"><input type="checkbox" checked={onlyNoPrice} onChange={e => setOnlyNoPrice(e.target.checked)} className="h-4 w-4 accent-red-600" />Só sem preço</label>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {["Todas", ...cats].map(c => <button key={c} type="button" onClick={() => setCat(c)} className={`rounded-full border px-3 py-1 text-xs font-bold ${cat === c ? "border-primary bg-primary text-primary-foreground" : "border-border text-primary-foreground hover:bg-muted"}`}>{c} ({c === "Todas" ? list.length : list.filter(p => p.category === c).length})</button>)}
        </div>
        <div className="mt-4 space-y-6">
          {cats.filter(c => cat === "Todas" || c === cat).map(c => {
            const items = list.filter(p => p.category === c && (!onlyNoPrice || !isProductAvailable(p)) && p.name.toLowerCase().includes(q.toLowerCase()));
            if (!items.length) return null;
            return <div key={c}>
              <h3 className="mb-2 flex items-center justify-between border-b border-border pb-1 text-sm font-black uppercase tracking-wider text-primary-foreground">{c}<span className="text-xs font-semibold normal-case text-muted-foreground">{items.length} itens · {items.filter(p => !isProductAvailable(p)).length} sem preço</span></h3>
              <div className="space-y-2">{items.map(p => (
                <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/10 p-2">
                  <img src={images[p.image_url] ?? productImage(p.image_url)} alt="" className="h-14 w-14 rounded-lg bg-card object-contain" />
                  <div className="min-w-[140px] flex-1">
                    <p className="text-sm font-bold text-primary-foreground">{p.name} {!p.active && <span className="text-xs text-muted-foreground">(oculto)</span>}</p>
                    <p className="panel-muted text-xs">{p.description && !p.description.startsWith("Embalagem da referência") ? p.description : "Sem descrição"}</p>
                    <p className={`mt-0.5 text-xs font-bold ${!isProductAvailable(p) ? "text-warning" : "text-success"}`}>{!isProductAvailable(p) ? "Sem preço — indisponível na loja" : `À venda · ${formatPrice(p.price)}`}</p>
                  </div>
                  <form onSubmit={e => { e.preventDefault(); void savePrice(p); }} className="flex items-center gap-1">
                    <span className="text-xs text-muted-foreground">R$</span>
                    <input aria-label={`Preço de ${p.name}`} inputMode="decimal" placeholder="39,90" value={prices[p.id] ?? (isProductAvailable(p) ? String(p.price).replace(".", ",") : "")} onChange={e => setPrices({ ...prices, [p.id]: e.target.value })} className="panel-input w-24" />
                    <Button type="submit" size="sm" className="panel-btn">Salvar</Button>
                  </form>
                  <Button aria-label={`Editar ${p.name}`} title="Editar" size="icon" variant="ghost" onClick={() => edit(p)} className="panel-btn-ghost"><Pencil /></Button>
                  <Button aria-label={`${p.active ? "Ocultar" : "Mostrar"} ${p.name}`} title={p.active ? "Ocultar" : "Mostrar"} size="icon" variant="ghost" onClick={() => toggle(p)} className="panel-btn-ghost">{p.active ? <Eye /> : <EyeOff />}</Button>
                  <Button aria-label={`Excluir ${p.name}`} title="Excluir" size="icon" variant="ghost" onClick={() => remove(p)} className="panel-btn-ghost danger"><Trash2 /></Button>
                </div>
              ))}</div>
            </div>;
          })}
        </div>
      </section>
    </div>
  );
}
