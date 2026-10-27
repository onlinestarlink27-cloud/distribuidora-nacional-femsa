import { expect, test } from "bun:test";
import { selectedGalleryKey, selectedHomePath, selectedHomeValues } from "./selected-path";

test("catalog photos use an independent allowlisted setting", () => {
  expect(selectedGalleryKey("catalog_images")).toBe("catalog_images");
  expect(selectedGalleryKey("home_image")).toBe("home_image");
  expect(selectedGalleryKey("default_apk_path")).toBe("home_image");
  expect(selectedGalleryKey("storage:home/secret.jpg")).toBe("home_image");
});

test("only selected home photo paths may be signed", () => {
  expect(selectedHomePath("storage:home/1b22e4cf-5ebc-4bee-8415-141f60ebb811.jpg")).toBe("home/1b22e4cf-5ebc-4bee-8415-141f60ebb811.jpg");
  expect(selectedHomePath("storage:home/../private.jpg")).toBeNull();
  expect(selectedHomePath("storage:tenants/abc.apk")).toBeNull();
  expect(selectedHomePath("https://example.com/photo.jpg")).toBeNull();
});

test("carousel keeps the main photo and all additional photos in order", () => {
  expect(selectedHomeValues('["storage:home/abc.jpg","https://example.com/second.jpg","storage:home/def.png"]')).toEqual(["storage:home/abc.jpg", "https://example.com/second.jpg", "storage:home/def.png"]);
});

test("legacy main photo and original photo remain compatible", () => {
  expect(selectedHomeValues("storage:home/abc.jpg")).toEqual(["storage:home/abc.jpg"]);
  expect(selectedHomeValues('["","storage:home/def.png"]')).toEqual(["", "storage:home/def.png"]);
});

test("malformed galleries and non-photo storage paths cannot be signed", () => {
  expect(selectedHomeValues('["photo",12]')).toEqual([""]);
  expect(selectedHomeValues("[invalid")).toEqual([""]);
  for (const value of selectedHomeValues('["storage:home/abc.jpg","storage:tenants/secret.apk","storage:home/../secret.jpg"]')) {
    if (value !== "storage:home/abc.jpg") expect(selectedHomePath(value)).toBeNull();
  }
});