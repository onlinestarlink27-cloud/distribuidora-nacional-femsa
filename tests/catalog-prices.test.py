"""Verify storefront pack display and cart with deterministic supplied price fixtures."""
import asyncio
import re
import json
from uuid import uuid5, NAMESPACE_URL
from pathlib import Path
from playwright.async_api import async_playwright, expect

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
        output = Path('/tmp/browser/catalog-prices')
        output.mkdir(parents=True, exist_ok=True)
        page.on('pageerror', lambda e: print('PAGEERROR:', e))
        page.on('console', lambda m: print('CONSOLE ERROR:', m.text) if m.type == 'error' else None)
        # Historical prices are fixtures, not assertions against admin-editable live data.
        fixture = []
        for index, line in enumerate(EXPECTED.splitlines()):
            name, price, units = line.split('|')
            fixture.append(dict(id=str(uuid5(NAMESPACE_URL, name)), name=name, price=float(price), description=f'Fardo com {units} unidades', category='Refrigerantes', active=True, sort_order=index, image_url=''))
        fixture.append(dict(id=str(uuid5(NAMESPACE_URL, 'unavailable')), name='Fanta Guaraná Zero 350ml Lata', price=None, description='Fardo com 12 unidades', category='Refrigerantes', active=True, sort_order=999, image_url=''))
        await page.route('**/rest/v1/products?*', lambda r: r.fulfill(content_type='application/json', body=json.dumps(fixture)))
        await page.route('**/rest/v1/rpc/check_store_access', lambda r: r.fulfill(content_type='application/json', body='true'))
        await page.route('**/rest/v1/rpc/get_store_customer_area', lambda r: r.fulfill(content_type='application/json', body='null'))
        await page.route('**/functions/v1/customer-area-images', lambda r: r.fulfill(content_type='application/json', body='{}'))
        await page.goto('http://localhost:8080/', wait_until='domcontentloaded')
        await page.evaluate("sessionStorage.setItem('store-access-session', 'catalog-price-test')")
        try:
            async with page.expect_response(lambda r: '/rest/v1/products?' in r.url and r.request.method == 'GET') as response:
                await page.goto('http://localhost:8080/loja', wait_until='domcontentloaded')
            products = await (await response.value).json()
            assert len(products) == len(EXPECTED.splitlines()) + 1
            for line in EXPECTED.splitlines():
                name, price, units = line.split('|')
                card = page.locator('article').filter(has=page.get_by_role('heading', name=name, exact=True))
                await expect(card.get_by_text(f'Fardo com {units} unidades', exact=True)).to_be_attached()
                displayed_price = 'R$ ' + f'{float(price):.2f}'.replace('.', ',')
                await expect(card.get_by_label(displayed_price, exact=True)).to_be_attached()
            unavailable = page.locator('article').filter(has=page.get_by_role('heading', name='Fanta Guaraná Zero 350ml Lata', exact=True))
            await expect(unavailable.get_by_text('Produto indisponível no momento', exact=True)).to_be_attached()
            await expect(unavailable.get_by_role('button')).to_have_count(0)
            await expect(page.get_by_role('heading', name='Coca-Cola Lata 350ml',exact=True)).to_be_visible()
            article = page.locator('article').filter(has=page.get_by_role('heading',name='Coca-Cola Lata 350ml',exact=True))
            await article.get_by_role('button',name=re.compile(r'^Adicionar(?: ao carrinho)?$')).click()
            await article.get_by_role('button',name='Aumentar Coca-Cola Lata 350ml',exact=True).click()
            await page.get_by_role('button',name='Ver pedido',exact=True).click()
            dialog=page.get_by_role('dialog')
            await expect(dialog).to_be_visible()
            total = await dialog.inner_text()
            assert '79,00' in total, total
            await dialog.screenshot(path='/tmp/browser/catalog-prices/order.png')
            print('PASS: supplied pack price fixtures displayed; unavailable item blocked; two packs total R$ 79,00.')
        except Exception:
            print(await page.locator('body').aria_snapshot())
            await page.screenshot(path=str(output / 'failure.png'))
            raise
        finally:
            await browser.close()

if __name__ == '__main__':
    asyncio.run(main())
