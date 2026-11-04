"""Check referenced additions against the public catalog, preserving existing prices."""
import json
import unittest
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parents[1]

class CatalogReferenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        config = dict(line.split('=', 1) for line in (ROOT / '.env').read_text().splitlines() if '=' in line and not line.startswith('#'))
        url = config['VITE_SUPABASE_URL'].strip('"\'')
        key = config['VITE_SUPABASE_PUBLISHABLE_KEY'].strip('"\'')
        response = requests.get(url + '/rest/v1/products', params={'select': '*', 'active': 'eq.true'}, headers={'apikey': key}, timeout=30)
        response.raise_for_status()
        cls.products = response.json()
        cls.reference = json.loads((ROOT / 'src/lib/catalog-reference.json').read_text())

    def test_every_referenced_product_is_present_once(self):
        for item in self.reference:
            with self.subTest(product=item['name']):
                matches = [p for p in self.products if p['name'] == item['name']]
                self.assertEqual(len(matches), 1)

    def test_new_products_have_no_invented_price_and_keep_reference_photo(self):
        by_name = {p['name']: p for p in self.products}
        for item in self.reference:
            if item['existing']:
                continue
            with self.subTest(product=item['name']):
                product = by_name[item['name']]
                self.assertIsNone(product['price'])
                self.assertEqual(product['image_url'], item['image_url'])
                key = item['image_url'].removeprefix('asset:')
                self.assertTrue((ROOT / f'src/assets/catalog/{key}.jpg.asset.json').is_file())

    def test_supplied_pack_prices_are_unchanged(self):
        from importlib.util import spec_from_file_location, module_from_spec
        spec = spec_from_file_location('catalog_prices', ROOT / 'tests/catalog-prices.test.py')
        module = module_from_spec(spec)
        spec.loader.exec_module(module)
        by_name = {p['name']: p for p in self.products}
        for row in module.EXPECTED.splitlines():
            name, price, units = row.split('|')
            with self.subTest(product=name):
                self.assertEqual(float(by_name[name]['price']), float(price))
                self.assertRegex(by_name[name]['description'], rf'(?:Fardo|Caixa) com {units}\b')

if __name__ == '__main__':
    unittest.main()