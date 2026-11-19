import { expect, test } from "bun:test";
import { customerTier } from "../src/lib/order-summary";
test("below R$ 1.000 is Bronze", () => expect(customerTier(999.99).name).toBe("Bronze"));
test("from R$ 1.000 is Prata", () => expect(customerTier(1000).name).toBe("Prata"));
test("from R$ 5.000 is Ouro", () => expect(customerTier(5000).name).toBe("Ouro"));
