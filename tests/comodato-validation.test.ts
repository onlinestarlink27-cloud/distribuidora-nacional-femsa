import { test, expect } from "bun:test";
import { isComodatoPath, validateApk, MAX_APK_BYTES } from "../supabase/functions/_shared/comodato-validation";

test("Comodato accepts Android APK files only", () => {
  expect(() => validateApk("app.apk", 100)).not.toThrow();
  expect(() => validateApk("app.exe", 100)).toThrow();
});
test("APK size is limited to 150 MB and cannot be empty", () => {
  expect(MAX_APK_BYTES).toBe(157286400);
  expect(() => validateApk("app.apk", MAX_APK_BYTES)).not.toThrow();
  expect(() => validateApk("app.apk", MAX_APK_BYTES + 1)).toThrow();
  expect(() => validateApk("app.apk", 0)).toThrow();
});
test("Only the independent Comodato APK folder is signable", () => {
  expect(isComodatoPath("comodato/abc-123.apk")).toBe(true);
  for (const path of ["_home/app.apk", "tenants/a/app.apk", "comodato/../app.apk", "comodato/app.exe", "https://example.com/app.apk", null]) expect(isComodatoPath(path)).toBe(false);
});