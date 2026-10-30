import { afterEach, expect, mock, test } from "bun:test";

let result: { data: string | boolean | null; error: null } = { data: null, error: null };
const values = new Map<string, string>();
mock.module("@/integrations/supabase/client", () => ({ supabase: { rpc: async () => result } }));
Object.defineProperty(globalThis, "sessionStorage", { value: {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => values.set(key, value),
  removeItem: (key: string) => values.delete(key),
} });
const { openStoreAccess, checkStoreAccess } = await import("../src/lib/store-access");
afterEach(() => { values.clear(); result = { data: null, error: null }; });

test("a customer without an admin-generated code cannot enter the store", async () => {
  expect(await checkStoreAccess()).toBe(false);
  await expect(openStoreAccess("INVALID-CODE")).rejects.toThrow();
  expect(values.size).toBe(0);
});
test("a server-validated customer code allows the store session", async () => {
  result = { data: "d52f7c38-e7c4-49b5-9d94-7a87deab0d2c", error: null };
  await openStoreAccess("VALID-CODE");
  result = { data: true, error: null };
  expect(await checkStoreAccess()).toBe(true);
});
test("deactivating a code invalidates the previous customer session", async () => {
  values.set("store-access-session", "d52f7c38-e7c4-49b5-9d94-7a87deab0d2c");
  result = { data: false, error: null };
  expect(await checkStoreAccess()).toBe(false);
  expect(values.size).toBe(0);
});