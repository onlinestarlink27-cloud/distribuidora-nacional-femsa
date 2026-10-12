import { expect, test } from "bun:test";
import { ADS_CONVERSION, advertisingAllowed, needsConsent } from "../src/lib/ads";

test("WhatsApp handoff reports the provided Google conversion", () => {
  expect(ADS_CONVERSION).toBe("AW-18500661454/jhGTCJHvn5odEM7h5vVE");
});
test("regional notice requires acceptance in regulated and unresolved regions", () => {
  for (const country of ["DE", "GB", "CH", "XX", "T1", null]) {
    expect(needsConsent(country)).toBe(true);
    expect(advertisingAllowed(country)).toBe(false);
    expect(advertisingAllowed(country, true)).toBe(true);
  }
  expect(advertisingAllowed("BR")).toBe(true);
});
test("refusal and opt-out override region and earlier acceptance", () => {
  expect(advertisingAllowed("BR", false)).toBe(false);
  expect(advertisingAllowed("DE", true, true)).toBe(false);
});