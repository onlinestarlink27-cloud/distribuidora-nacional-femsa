import { expect, test } from "bun:test";
import { UNAVAILABLE_MESSAGE, isProductAvailable } from "../src/lib/product-availability";

test("a product with a positive price can be ordered", () => {
  expect(isProductAvailable({ price: 12.5 })).toBe(true);
});
test("a product without a positive price is not orderable", () => {
  expect(isProductAvailable({ price: null })).toBe(false);
  expect(isProductAvailable({ price: 0 })).toBe(false);
  expect(isProductAvailable({ price: -1 })).toBe(false);
});
test("the unavailable notice is the one shown to the customer", () => {
  expect(UNAVAILABLE_MESSAGE).toBe("Produto indisponível no momento");
});
