export function selectedGalleryKey(value: unknown): "home_image" | "catalog_images" {
  return value === "catalog_images" ? "catalog_images" : "home_image";
}

export function selectedHomePath(value: string): string | null {
  if (!value.startsWith("storage:")) return null;
  const path = value.slice(8);
  return /^home\/[0-9a-f-]+\.(jpg|png|webp)$/i.test(path) ? path : null;
}

// Empty first value preserves the site's original main photo.
export function selectedHomeValues(value: string): string[] {
  if (!value.startsWith("[")) return [value];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed) || !parsed.every(item => typeof item === "string")) return [""];
    return parsed.length ? [...new Set(parsed)] : [""];
  } catch { return [""]; }
}