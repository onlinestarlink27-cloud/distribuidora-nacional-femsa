import { Check, CreditCard, Minus, Package, Plus, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UNAVAILABLE_MESSAGE, formatPrice, isProductAvailable, productImage, type Product } from "@/lib/products";

type Props = {
  product: Product;
  image: string;
  qty: number;
  onChange: (delta: number) => void;
  onPay: () => void;
};

export default function ProductCard({ product: p, image, qty, onChange, onPay }: Props) {
  const available = isProductAvailable(p);
  const fallback = productImage("");
  // Internal placeholder note from the imported reference catalog; not useful to buyers.
  const description = p.description?.startsWith("Embalagem da referência enviada") ? "" : p.description;
  const [currency, ...amount] = formatPrice(p.price).split(/\s/);

  return <article className="product-card group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card">
    <div className="product-stage relative aspect-square overflow-hidden">
      <img
        src={image}
        alt={p.name}
        loading="lazy"
        width={768}
        height={768}
        onError={e => { if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback; }}
        className={`h-full w-full object-contain p-4 mix-blend-multiply transition-transform duration-500 group-hover:scale-[1.06] motion-reduce:transform-none sm:p-6 ${available ? "" : "opacity-55 grayscale-[40%]"}`}
      />
      {!available && <span className="absolute right-2.5 top-2.5 rounded-full bg-foreground/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-background sm:right-3 sm:top-3">Indisponível</span>}
      {available && qty > 0 && <span className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold text-primary-foreground shadow-md sm:right-3 sm:top-3"><Check className="h-3 w-3" />{qty} no pedido</span>}
    </div>

    <div className="flex flex-1 flex-col gap-1.5 border-t border-border p-3 sm:p-4">
      <p className="truncate text-[10px] font-bold uppercase tracking-[0.12em] text-primary">{p.category}</p>
      <h3 className="line-clamp-2 min-h-10 break-words text-sm font-bold leading-5 text-card-foreground sm:text-[15px]" title={p.name}>{p.name}</h3>
      {description && <p className="flex items-start gap-1.5 text-xs leading-4 text-muted-foreground" title={description}><Package className="mt-px h-3.5 w-3.5 shrink-0 text-primary/70" /><span className="line-clamp-2">{description}</span></p>}

      <div className="mt-auto pt-2">
        {available ? <>
          <div className="mb-3 flex items-baseline gap-1">
            <span className="text-xs font-semibold text-muted-foreground">{currency}</span>
            <span className="text-xl font-black tracking-tight text-card-foreground sm:text-2xl">{amount.join(" ")}</span>
          </div>
          {qty > 0
            ? <div className="flex h-10 items-center justify-between rounded-lg bg-primary/10 ring-1 ring-primary/40">
                <Button aria-label={`Diminuir ${p.name}`} size="icon" variant="ghost" className="h-10 w-10 text-primary hover:bg-primary/15 hover:text-primary" onClick={() => onChange(-1)}><Minus /></Button>
                <span className="text-sm font-black text-primary" aria-live="polite">{qty}</span>
                <Button aria-label={`Aumentar ${p.name}`} size="icon" variant="ghost" className="h-10 w-10 text-primary hover:bg-primary/15 hover:text-primary" onClick={() => onChange(1)}><Plus /></Button>
              </div>
            : <Button onClick={() => onChange(1)} className="h-10 w-full rounded-lg text-xs font-bold shadow-sm sm:text-sm"><ShoppingCart />Adicionar</Button>}
          <Button variant="ghost" className="mt-1.5 h-9 w-full rounded-lg text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-primary sm:text-sm" aria-label={`Pagar ${p.name}`} onClick={onPay}><CreditCard />Pagar</Button>
        </> : <div className="rounded-lg border border-dashed border-border bg-muted/60 px-3 py-3 text-center text-xs font-semibold leading-4 text-muted-foreground">{UNAVAILABLE_MESSAGE}</div>}
      </div>
    </div>
  </article>;
}
