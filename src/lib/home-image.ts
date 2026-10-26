import { supabase } from "@/integrations/supabase/client";
import { isWebUrl } from "@/lib/store-payments";
import { selectedHomeValues } from "../../supabase/functions/home-image-url/selected-path";

export const HOME_IMAGE_KEY = "home_image";
export const HOME_IMAGE_BUCKET = "home-images";
export type HomePhoto = { value: string; url: string };

export async function resolveHomePhotos(value: string): Promise<HomePhoto[]> {
  const values = selectedHomeValues(value);
  if (!values.some(photo => photo.startsWith("storage:"))) {
    return values.map(photo => ({ value: photo, url: isWebUrl(photo) ? photo : "" }));
  }
  const { data, error } = await supabase.functions.invoke("home-image-url", { body: {} });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  if (data?.value !== value) throw new Error("As fotos foram atualizadas. Tente novamente.");
  if (Array.isArray(data.images)) return data.images.filter((photo: HomePhoto) => typeof photo?.value === "string" && typeof photo?.url === "string");
  return [{ value, url: typeof data?.url === "string" ? data.url : "" }];
}

export async function resolveHomeImage(value: string): Promise<string> {
  return (await resolveHomePhotos(value))[0]?.url ?? "";
}

export async function loadHomeImage() {
  const { data, error } = await supabase.from("site_settings").select("value").eq("key", HOME_IMAGE_KEY).maybeSingle();
  if (error) throw error;
  const value = data?.value ?? "";
  const images = await resolveHomePhotos(value);
  return { value, url: images[0]?.url ?? "", images };
}