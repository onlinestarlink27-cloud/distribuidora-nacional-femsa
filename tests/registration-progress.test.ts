import { expect, test } from "bun:test";
import { approvedCustomerCode } from "../src/lib/registration-progress";

test("pending registration never opens customer login, even if a code is supplied", () => {
  expect(approvedCustomerCode({ approved: false, customer_code: "ABCDEF0123456789" })).toBeNull();
});
test("approved registration opens login with the generated customer code", () => {
  expect(approvedCustomerCode({ approved: true, customer_code: "ABCDEF0123456789" })).toBe("ABCDEF0123456789");
});
test("approval without a valid generated code does not redirect", () => {
  for (const customer_code of [null, "", "invalid"]) expect(approvedCustomerCode({ approved: true, customer_code })).toBeNull();
});