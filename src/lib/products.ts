import coca from "@/assets/p-coca.jpg";
import fanta from "@/assets/p-fanta.jpg";
import sprite from "@/assets/p-sprite.jpg";
import water from "@/assets/p-water.jpg";
import banner from "@/assets/bar-coca.jpg";
import kitMadeira from "@/assets/kit-coca-madeira.jpg";
import kit from "@/assets/kit-coca.jpg";
import { supabase } from "@/integrations/supabase/client";
export { UNAVAILABLE_MESSAGE, isProductAvailable } from "./product-availability";

const catalogAssets = import.meta.glob<{ default: { url: string } }>("../assets/catalog/*.asset.json", { eager: true });
const catalogImages = Object.fromEntries(Object.entries(catalogAssets).map(([path, asset]) => [path.split("/").pop()?.replace(".jpg.asset.json", ""), asset.default.url]));

const ASSETS: Record<string, string> = {
  ...catalogImages,
  coca,
  fanta,
  sprite,
  water,
  banner,
  kit,
  kitmadeira: kitMadeira,
  freezer: "/__l5e/assets-v1/69fe09bc-fdfc-4e96-af63-3435e2f8f931/freezer.jpg",
};

export const PRODUCT_CATEGORIES = [
  "Refrigerantes",
  "Sucos e Águas",
  "Chás",
  "Isotônicos",
  "Energéticos",
  "Cervejas",
  "Equipamentos",
  "Material de divulgação",
];

export type Product = {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number | null;
  image_url: string;
  sort_order: number;
  active: boolean;
  units_per_pack?: number | null;
};

export function packUnits(p: Pick<Product, "description" | "units_per_pack">): number {
  if (p.units_per_pack && p.units_per_pack > 0) return p.units_per_pack;
  return Number(p.description?.match(/(\d+)\s*(latas|garrafas|unidades|un\b|long ?necks|pets?)/i)?.[1] ?? 0);
}

export function productImage(url: string): string {
  if (!url) return coca;
  if (url.startsWith("storage:")) return coca;
  if (url.startsWith("asset:")) return ASSETS[url.slice(6)] ?? coca;
  return url;
}

export function formatPrice(p: number | null) {
  if (p == null) return "";
  return Number(p).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export async function resolveProductImages(products: Product[]) {
  const paths = [...new Set(products.map(p => p.image_url).filter(url => url.startsWith("storage:")).map(url => url.slice(8)))];
  if (!paths.length) return {} as Record<string, string>;
  const { data, error } = await supabase.storage.from("product-images").createSignedUrls(paths, 3600);
  if (error) throw error;
  const resolved: Record<string, string> = {};
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) resolved[`storage:${item.path}`] = item.signedUrl;
  }
  return resolved;
}
