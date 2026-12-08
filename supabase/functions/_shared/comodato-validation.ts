export const COMODATO_APK_KEY = "comodato_apk_path";
export const MAX_APK_BYTES = 150 * 1024 * 1024;

export function validateApk(name: string, size: number) {
  if (!name.toLowerCase().endsWith(".apk")) throw new Error("Selecione um arquivo .apk para Android.");
  if (size <= 0) throw new Error("O arquivo está vazio.");
  if (size > MAX_APK_BYTES) throw new Error("Envie um APK de até 150 MB.");
}

export function isComodatoPath(path: unknown): path is string {
  return typeof path === "string" && /^comodato\/[a-z0-9-]+\.apk$/i.test(path);
}