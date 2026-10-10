import { supabase } from "@/integrations/supabase/client";
import { isWebUrl } from "@/lib/store-payments";

export const HOME_IMAGE_KEY = "home_image";
export const HOME_IMAGE_BUCKET = "home-images";

export async function resolveHomeImage(value: string): Promise<string> {
  if (!value) return "";
  if (isWebUrl(value)) return value;
  if (!value.startsWith("storage:")) return "";
  const { data, error } = await supabase.functions.invoke("home-image-url", { body: {} });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data?.value === value && typeof data?.url === "string" ? data.url : "";
}

export async function loadHomeImage() {
  const { data, error } = await supabase.from("site_settings").select("value").eq("key", HOME_IMAGE_KEY).maybeSingle();
  if (error) throw error;
  return { value: data?.value ?? "", url: await resolveHomeImage(data?.value ?? "") };
}