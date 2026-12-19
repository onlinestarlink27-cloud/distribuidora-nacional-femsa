import { expect, test } from "bun:test";
import { registrationDocument, registrationPassword, registrationTrackingUrl } from "../src/lib/registration-login";
test("tracking login accepts normalized complete CPF and CNPJ only", () => {
  expect(registrationDocument.parse("123.456.789-01")).toBe("12345678901");
  expect(registrationDocument.parse("12.345.678/0001-90")).toBe("12345678000190");
  expect(registrationDocument.safeParse("123").success).toBe(false);
});
test("tracking password needs eight characters and fits bcrypt byte limit", () => {
  expect(registrationPassword.safeParse("1234567").success).toBe(false);
  expect(registrationPassword.safeParse("segredo123").success).toBe(true);
  expect(registrationPassword.safeParse("á".repeat(37)).success).toBe(false);
});
test("tracking accepts only validated private capability IDs", () => {
  expect(() => registrationTrackingUrl({ id: "invalid", token: "invalid" })).toThrow();
  expect(registrationTrackingUrl({ id: "e55599cc-f679-4a33-8319-508e46950a33", token: "a9809bd2-669b-499d-a3e4-70d262d117e2" })).toBe("/cadastro#cadastro=e55599cc-f679-4a33-8319-508e46950a33&chave=a9809bd2-669b-499d-a3e4-70d262d117e2");
});
