export function selectedHomePath(value: string): string | null {
  if (!value.startsWith("storage:")) return null;
  const path = value.slice(8);
  return /^home\/[0-9a-f-]+\.(jpg|png|webp)$/i.test(path) ? path : null;
}