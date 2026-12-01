import { expect, mock, test } from "bun:test";

mock.module("@/integrations/supabase/client", () => ({ supabase: { rpc: async () => ({ data: null, error: null }) } }));
const { landingView } = await import("../src/lib/store-access");

test("a customer who just typed their code lands on their own account page", () => {
  expect(landingView(true)).toBe("account");
});

test("a customer already inside the store keeps the catalog as home", () => {
  expect(landingView(false)).toBe("catalog");
});
