export const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
export function photoExtension(bytes: Uint8Array): string | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if ([137,80,78,71,13,10,26,10].every((v, i) => bytes[i] === v)) return "png";
  if (String.fromCharCode(...bytes.slice(0,4)) === "RIFF" && String.fromCharCode(...bytes.slice(8,12)) === "WEBP") return "webp";
  return null;
}