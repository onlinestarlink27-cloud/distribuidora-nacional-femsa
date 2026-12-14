export type Priced = { price: number | null };

// The server only accepts a positive price; zero and empty prices stay unavailable.
export function isProductAvailable(p: Priced): boolean {
  return p.price != null && Number.isFinite(p.price) && p.price > 0;
}

export const UNAVAILABLE_MESSAGE = "Produto indisponível no momento";
