"""Verify supplied pack prices against the live storefront; run with python3."""
import asyncio
import re
import unicodedata
from pathlib import Path
from playwright.async_api import async_playwright

# Expected pack totals and quantities supplied on October 10, 2026.
EXPECTED = '''Coca-Cola Lata 350ml|39.50|12
Coca-Cola 600ml|58.50|12
Coca-Cola 1L|31.00|6
Coca-Cola 2L|57.25|6
Coca-Cola Zero 2L|57.50|6
Fanta Laranja 2L|48.00|6
Fanta Uva 2L|48.00|6
Fanta Guaraná 2L|48.00|6
Sprite 2L|48.00|6
Kuat Guaraná 2L|36.00|6
Schweppes Citrus 350ml|33.60|12
Coca-Cola Original 200ml PET|20.40|12
Coca-Cola Zero Açúcar 350ml Lata|39.50|12
Coca-Cola Zero Açúcar 600ml PET|58.50|12
Coca-Cola Original 220ml Lata|24.00|12
Sprite Original 350ml Lata|32.40|12
Fanta Uva 350ml Lata|30.00|12
Fanta Guaraná 200ml PET|20.40|12
Sprite Zero Açúcar 350ml Lata|32.40|12
Fanta Laranja 350ml Lata|30.00|12
Fanta Guaraná 350ml Lata|30.00|12
Fanta Uva 200ml PET|20.40|12
Fanta Laranja 200ml PET|20.40|12
Fanta Laranja Zero 350ml Lata|30.00|12
Schweppes Água Tônica Zero Açúcar 350ml Lata|33.60|12
Sprite Zero Açúcar 2L PET|39.00|6
Fanta Laranja 600ml PET|48.00|12
Schweppes Água Tônica Original 350ml Lata|33.60|12
Sprite Lemon Fresh 1,5L PET|36.00|6
Kuat Zero Açúcar 2L PET|36.00|6
Fanta Guaraná 1,5L PET|33.00|6
Schweppes Citrus 1,5L PET|36.00|6
Fanta Laranja Zero 2L PET|48.00|6
Fanta Uva 600ml PET|48.00|12
Sprite Lemon Fresh 510ml PET|19.20|6
Guaraná Charrua 2L PET|30.00|6
Del Valle 1L|33.00|6
Água Crystal 500ml|14.40|12
Crystal Sem Gás 1,5L PET|12.00|6
Del Valle Néctar Uva 290ml Lata|28.80|12
Del Valle Néctar Pêssego 290ml Lata|28.80|12
Crystal Com Gás 1,5L PET|13.80|6
Crystal Saborizada Limão 510ml PET|12.00|6
Del Valle Frut Uva 1,5L PET|30.00|6
Del Valle Néctar Pêssego 1L|33.00|6
Del Valle Néctar Laranja 1L|33.00|6
Del Valle 100% Uva 1L|48.00|6
Del Valle Frut Limão 1,5L PET|30.00|6
Del Valle Frut Uva 450ml PET|19.20|6
Del Valle Néctar Abacaxi 1L|33.00|6
Del Valle 100% Laranja 1L|48.00|6
Powerade 500ml|21.60|6
Powerade Tangerina 500ml PET|21.60|6
Powerade Frutas Tropicais 500ml PET|21.60|6
Powerade Laranja 500ml PET|21.60|6
Powerade Uva 500ml PET|21.60|6
Powerade Limão 500ml PET|21.60|6
Monster Energy 473ml|46.80|6
Monster Ultra Fiesta Mango 473ml Lata|46.80|6
Monster Ultra 473ml Lata|46.80|6
Monster Pipeline Punch 473ml Lata|46.80|6
Monster Absolutely Zero 473ml Lata|46.80|6
Monster Juice Mango Loco 473ml Lata|46.80|6
Matte Leão Natural 300ml PET|13.80|6
Matte Leão Limão 300ml PET|13.80|6
Matte Leão Limão 1,5L PET|30.00|6
Matte Leão Natural 1,5L PET|30.00|6
Matte Leão Limão Com Gás 290ml Lata|16.20|6
Estrella Galicia 350ml Lata|42.00|12
Eisenbahn Pilsen Puro Malte 350ml Lata|38.40|12
Eisenbahn Pilsen Puro Malte 355ml Long Neck|27.00|6
Sol Premium 330ml Long Neck|24.00|6
Kaiser Lager 350ml Lata|27.60|12'''

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page(viewport={"width":1280,"height":1800})
        async with page.expect_response(lambda r: '/rest/v1/products?' in r.url and r.request.method == 'GET') as response:
            await page.goto('http://localhost:8080/loja')
        products = await (await response.value).json()
        by_name = {r['name']:r for r in products}
        for line in EXPECTED.splitlines():
            name, price, units = line.split('|')
            product = by_name[name]
            assert float(product['price']) == float(price), name
            assert re.search(r'(?:Fardo|Caixa) com '+units+r'\b', product['description'], re.I), name
        assert by_name['Fanta Guaraná Zero 350ml Lata']['price'] is None
        await page.get_by_role('heading', name='Coca-Cola Lata 350ml',exact=True).wait_for()
        article = page.locator('article').filter(has=page.get_by_role('heading',name='Coca-Cola Lata 350ml',exact=True))
        await article.get_by_role('button',name='Adicionar',exact=True).click()
        await article.get_by_role('button',name='Aumentar Coca-Cola Lata 350ml',exact=True).click()
        await page.get_by_role('button',name='Ver pedido').click()
        dialog=page.get_by_role('dialog')
        await dialog.wait_for()
        total = await dialog.inner_text()
        assert '79,00' in total, total
        await dialog.screenshot(path='/tmp/browser/catalog-prices/order.png')
        print('PASS: 73 pack prices and quantities; unlisted price unchanged; two packs total R$ 79,00.')
        await browser.close()

if __name__ == '__main__':
    asyncio.run(main())
