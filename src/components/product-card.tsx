import { Check, Clock, CreditCard, Minus, Plus, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UNAVAILABLE_MESSAGE, formatPrice, isProductAvailable, productImage, type Product , packUnits } from "@/lib/products";

type Props = {
  product: Product;
  image: string;
  qty: number;
  onChange: (delta: number) => void;
  onPay: () => void;
};

function priceParts(price: number | null) {
  const [currency = "", ...rest] = formatPrice(price).split(/\s/);
  const [whole = "", cents = ""] = rest.join("").split(",");
  return { currency, whole, cents };
}

export default function ProductCard({ product: p, image, qty, onChange, onPay }: Props) {
  const available = isProductAvailable(p);
  const fallback = productImage("");
  // Internal placeholder note from the imported reference catalog; not useful to buyers.
  const description = p.description?.startsWith("Embalagem da referência enviada") ? "" : p.description;
  const { currency, whole, cents } = priceParts(p.price);
  const inCart = available && qty > 0;
  const units = packUnits(p);
  const unitPrice = available && units > 1 && p.price ? formatPrice(p.price / units) : "";

  return <article data-in-cart={inCart || undefined} className="product-card @container group relative flex flex-col overflow-hidden rounded-2xl bg-card">
    <div className="product-stage relative aspect-square overflow-hidden">
      <span aria-hidden className="product-floor" />
      <img
        src={image}
        alt={p.name}
        loading="lazy"
        width={768}
        height={768}
        onError={e => { if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback; }}
        className={`relative h-full w-full object-contain p-5 mix-blend-multiply transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:scale-[1.05] motion-reduce:transform-none sm:p-7 ${available ? "" : "opacity-45 grayscale"}`}
      />
      
      {!available && <span className="absolute right-2.5 top-2.5 rounded-full bg-foreground px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-background sm:right-3 sm:top-3">Indisponível</span>}
      {inCart && <span className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold text-primary-foreground shadow-md sm:right-3 sm:top-3"><Check className="h-3 w-3" strokeWidth={3} />{qty}<span className="hidden @[200px]:inline"> no pedido</span></span>}
    </div>

    <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5 sm:px-3.5 sm:pb-3.5">
      <h3 className="line-clamp-2 break-words text-[14px] font-bold leading-5 text-card-foreground sm:text-[15px]" title={p.name}>{p.name}</h3>
      {description && <p className="mt-0.5 line-clamp-1 text-[12px] font-medium text-muted-foreground" title={description}>{description}</p>}
      <div className="mt-auto pt-2">
        {available ? <>
          <div className="mb-2 flex items-end justify-between gap-2">
            <p className="flex items-start leading-none text-primary" aria-label={formatPrice(p.price)}>
              <span className="mr-0.5 mt-0.5 text-[11px] font-bold">{currency}</span>
              <span className="text-[22px] font-black tracking-tight sm:text-[24px]">{whole}</span>
              {cents && <span className="text-xs font-black">,{cents}</span>}
            </p>
            {unitPrice && <p className="text-right text-[10px] leading-3 text-muted-foreground"><strong className="block text-[11px] text-card-foreground">{unitPrice}</strong>por un. · {units} un.</p>}
          </div>
          <div className="flex gap-1.5">
            {inCart
              ? <div className="flex h-9 min-w-0 flex-1 items-center justify-between rounded-full bg-primary text-primary-foreground shadow-md">
                  <Button aria-label={`Diminuir ${p.name}`} size="icon" variant="ghost" className="h-9 w-9 rounded-full text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground" onClick={() => onChange(-1)}><Minus /></Button>
                  <span className="text-sm font-black tabular-nums" aria-live="polite">{qty}</span>
                  <Button aria-label={`Aumentar ${p.name}`} size="icon" variant="ghost" className="h-9 w-9 rounded-full text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground" onClick={() => onChange(1)}><Plus /></Button>
                </div>
              : <Button onClick={() => onChange(1)} className="product-cart-btn h-9 min-w-0 flex-1 rounded-full px-2 text-[11px] font-bold sm:text-xs"><ShoppingCart /><span>Adicionar<span className="hidden @[210px]:inline"> ao carrinho</span></span></Button>}
            <Button variant="outline" aria-label={`Pagar ${p.name}`} title="Pagar" onClick={onPay} className="h-9 w-9 shrink-0 rounded-full border-border px-0 text-card-foreground hover:border-primary hover:bg-card hover:text-primary"><CreditCard /></Button>
          </div>
        </> : <div className="flex items-center gap-2 rounded-full border border-dashed border-border bg-muted px-3 py-2 text-[11px] font-semibold leading-4 text-muted-foreground"><Clock className="h-4 w-4 shrink-0" />{UNAVAILABLE_MESSAGE}</div>}
      </div>
    </div>
  </article>;
}
