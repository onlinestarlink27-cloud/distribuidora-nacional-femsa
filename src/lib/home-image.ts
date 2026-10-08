import { supabase } from "@/integrations/supabase/client";
import { isWebUrl } from "@/lib/store-payments";

export const HOME_IMAGE_KEY = "home_image";
export const HOME_IMAGE_BUCKET = "home-images";

export async function resolveHomeImage(value: string): Promise<string> {
  if (!value) return "";
  if (isWebUrl(value)) return value;
  if (!value.startsWith("storage:")) return "";
  const { data, error } = await supabase.storage.from(HOME_IMAGE_BUCKET).createSignedUrl(value.slice(8), 3600);
  if (error) throw error;
  return data.signedUrl;
}

export async function loadHomeImage() {
  const { data, error } = await supabase.from("site_settings").select("value").eq("key", HOME_IMAGE_KEY).maybeSingle();
  if (error) throw error;
  return { value: data?.value ?? "", url: await resolveHomeImage(data?.value ?? "") };
}