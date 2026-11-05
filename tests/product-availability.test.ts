import { expect, test } from "bun:test";
import { UNAVAILABLE_MESSAGE, isProductAvailable } from "../src/lib/product-availability";

test("a product with a price can be ordered", () => {
  expect(isProductAvailable({ price: 12.5 })).toBe(true);
  expect(isProductAvailable({ price: 0 })).toBe(true);
});
test("a product without a price is not orderable", () => {
  expect(isProductAvailable({ price: null })).toBe(false);
});
test("the unavailable notice is the one shown to the customer", () => {
  expect(UNAVAILABLE_MESSAGE).toBe("Produto indisponível no momento");
});
