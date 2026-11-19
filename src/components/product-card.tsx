import { BadgeCheck, Check, Clock, Truck, CreditCard, Minus, Package, Plus, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UNAVAILABLE_MESSAGE, formatPrice, isProductAvailable, productImage, type Product } from "@/lib/products";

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
  const units = Number(description.match(/(\d+)\s*(latas|garrafas|unidades|un\b|long ?necks|pets?)/i)?.[1] ?? 0);
  const unitPrice = available && units > 1 && p.price ? formatPrice(p.price / units) : "";

  return <article data-in-cart={inCart || undefined} className="product-card @container group relative flex flex-col overflow-hidden rounded-2xl bg-card">
    <div className="product-stage relative aspect-[4/4.2] overflow-hidden">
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
      <span className="product-chip absolute left-2.5 top-2.5 max-w-[calc(100%-4.5rem)] truncate sm:left-3 sm:top-3">{p.category}</span>
      {!available && <span className="absolute right-2.5 top-2.5 rounded-full bg-foreground px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-background sm:right-3 sm:top-3">Indisponível</span>}
      {inCart && <span className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold text-primary-foreground shadow-md sm:right-3 sm:top-3"><Check className="h-3 w-3" strokeWidth={3} />{qty}<span className="hidden @[200px]:inline"> no pedido</span></span>}
    </div>

    <div className="flex flex-1 flex-col px-3.5 pb-3.5 pt-3 sm:px-4 sm:pb-4">
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] font-semibold">
        {available ? <span className="inline-flex items-center gap-1 text-success"><BadgeCheck className="h-3.5 w-3.5" />Disponível</span> : <span className="text-muted-foreground">Sem estoque</span>}
        <span className="hidden truncate text-muted-foreground @[200px]:inline">Cód. {p.id.slice(0, 6).toUpperCase()}</span>
      </div>
      <h3 className="line-clamp-2 min-h-10 break-words text-[14px] font-extrabold leading-5 tracking-tight text-card-foreground sm:text-[15px]" title={p.name}>{p.name}</h3>
      {description && <p className="mt-2 inline-flex max-w-full items-center gap-1.5 self-start rounded-md bg-muted px-2 py-1 text-[11px] font-medium leading-4 text-muted-foreground" title={description}><Package className="h-3.5 w-3.5 shrink-0 text-primary" /><span className="truncate">{description}</span></p>}

      <div className="mt-auto pt-3">
        {available ? <>
          <div className="mb-3 border-t border-dashed border-border pt-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Preço do fardo</p>
            <p className="mt-0.5 flex items-start leading-none text-card-foreground" aria-label={formatPrice(p.price)}>
              <span className="mr-1 mt-1 text-xs font-bold text-muted-foreground">{currency}</span>
              <span className="text-[26px] font-black tracking-tight sm:text-[30px]">{whole}</span>
              {cents && <span className="mt-0.5 text-sm font-black sm:text-base">,{cents}</span>}
            </p>
            {unitPrice && <p className="mt-1 text-[11px] text-muted-foreground"><strong className="font-bold text-card-foreground">{unitPrice}</strong><span className="hidden @[220px]:inline"> por unidade · {units} un.</span><span className="@[220px]:hidden">/un.</span></p>}
            <p className="mt-1.5 hidden items-center gap-1 text-[11px] @[220px]:flex font-medium text-muted-foreground"><Truck className="h-3.5 w-3.5 text-primary" />Entrega pela distribuidora</p>
          </div>
          <div className="flex gap-2">
            {inCart
              ? <div className="flex h-10 min-w-0 flex-1 items-center justify-between rounded-lg bg-primary text-primary-foreground shadow-sm">
                  <Button aria-label={`Diminuir ${p.name}`} size="icon" variant="ghost" className="h-10 w-10 rounded-lg text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground" onClick={() => onChange(-1)}><Minus /></Button>
                  <span className="text-sm font-black tabular-nums" aria-live="polite">{qty}</span>
                  <Button aria-label={`Aumentar ${p.name}`} size="icon" variant="ghost" className="h-10 w-10 rounded-lg text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground" onClick={() => onChange(1)}><Plus /></Button>
                </div>
              : <Button onClick={() => onChange(1)} className="h-10 min-w-0 flex-1 rounded-lg px-2 text-xs font-bold shadow-sm hover:bg-primary-hover sm:text-sm"><ShoppingCart />Adicionar</Button>}
            <Button variant="outline" aria-label={`Pagar ${p.name}`} title="Pagar" onClick={onPay} className="h-10 w-10 shrink-0 rounded-lg border-border px-0 text-xs font-bold text-card-foreground hover:border-primary hover:bg-card hover:text-primary @[230px]:w-auto @[230px]:px-3"><CreditCard /><span className="hidden @[230px]:inline">Pagar</span></Button>
          </div>
        </> : <div className="flex items-center gap-2 rounded-lg border border-dashed border-border bg-muted px-3 py-2.5 text-xs font-semibold leading-4 text-muted-foreground"><Clock className="h-4 w-4 shrink-0" />{UNAVAILABLE_MESSAGE}</div>}
      </div>
    </div>
  </article>;
}
