import { expect, test } from "bun:test";
import { selectedHomePath } from "./selected-path";

test("only selected home photo paths may be signed", () => {
  expect(selectedHomePath("storage:home/1b22e4cf-5ebc-4bee-8415-141f60ebb811.jpg")).toBe("home/1b22e4cf-5ebc-4bee-8415-141f60ebb811.jpg");
  expect(selectedHomePath("storage:home/../private.jpg")).toBeNull();
  expect(selectedHomePath("storage:tenants/abc.apk")).toBeNull();
  expect(selectedHomePath("https://example.com/photo.jpg")).toBeNull();
});