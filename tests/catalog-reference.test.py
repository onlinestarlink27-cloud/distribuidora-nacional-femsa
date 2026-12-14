"""Validate the saved reference catalog without freezing admin-editable live data."""
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class CatalogReferenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.reference = json.loads((ROOT / "src/lib/catalog-reference.json").read_text())

    def test_every_referenced_product_has_a_unique_name(self):
        names = [item["name"] for item in self.reference]
        self.assertEqual(len(names), len(set(names)))
        for name in names:
            self.assertTrue(name.strip())

    def test_reference_rows_keep_their_catalog_fields(self):
        for item in self.reference:
            with self.subTest(product=item.get("name")):
                self.assertTrue(item["category"].strip())
                self.assertIn("description", item)
                self.assertIsInstance(item["existing"], bool)
                self.assertTrue(item["image_url"].startswith("asset:"))

    def test_reference_photos_have_local_asset_pointers(self):
        for item in self.reference:
            if item["existing"]:
                continue
            with self.subTest(product=item["name"]):
                key = item["image_url"].removeprefix("asset:")
                self.assertTrue(key)
                self.assertTrue((ROOT / f"src/assets/catalog/{key}.jpg.asset.json").is_file())


if __name__ == "__main__":
    unittest.main()
