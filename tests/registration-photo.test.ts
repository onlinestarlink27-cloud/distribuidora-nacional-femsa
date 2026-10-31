import { expect, test } from "bun:test";
import { MAX_PHOTO_SIZE, photoExtension } from "../supabase/functions/registration-photo/validation";

test("facade attachments accept photos, not HTML or executable files", () => {
  expect(photoExtension(new Uint8Array([255,216,255,224]))).toBe("jpg");
  expect(photoExtension(new Uint8Array([137,80,78,71,13,10,26,10]))).toBe("png");
  expect(photoExtension(new TextEncoder().encode("RIFF1234WEBP"))).toBe("webp");
  expect(photoExtension(new TextEncoder().encode("<svg onload='alert(1)'>"))).toBeNull();
  expect(photoExtension(new TextEncoder().encode("MZ executable"))).toBeNull();
});
test("facade upload is limited to five megabytes", () => {
  expect(MAX_PHOTO_SIZE).toBe(5242880);
});