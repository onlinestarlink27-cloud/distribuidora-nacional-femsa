export type Priced = { price: number | null };

// A product with no price configured by the admin cannot be ordered.
export function isProductAvailable(p: Priced): boolean {
  return p.price != null;
}

export const UNAVAILABLE_MESSAGE = "Produto indisponível no momento";
