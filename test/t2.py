import sys
from playwright.sync_api import sync_playwright
url = 'http://localhost:8765/index.html'
errs = []
def flow(pg, tag, mapn):
    pg.on('console', lambda m: errs.append(tag+': '+m.text) if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: errs.append(tag+' PAGEERR '+str(e)))
    pg.goto(url); pg.wait_for_timeout(1800); pg.screenshot(path=f'shots/{tag}-1title.png')
    pg.click('#bNew'); pg.wait_for_timeout(300); pg.screenshot(path=f'shots/{tag}-2maps.png')
    pg.click(f'.mcard:nth-child({mapn})'); pg.wait_for_timeout(500); pg.screenshot(path=f'shots/{tag}-3pick.png')
    pg.click('#pGo'); pg.wait_for_timeout(1200)
    L = pg.evaluate('(()=>{const L=G.lab[G.player];return [w2sx(L.x),w2sy(L.y)]})()')
    pg.mouse.click(*L); pg.wait_for_timeout(500); pg.screenshot(path=f'shots/{tag}-4play.png')
    pg.evaluate('G.speed=3'); pg.wait_for_timeout(9000); pg.screenshot(path=f'shots/{tag}-5later.png')
    pg.click('#bPause'); pg.wait_for_timeout(300); pg.screenshot(path=f'shots/{tag}-6pause.png')
with sync_playwright() as p:
    b = p.chromium.launch()
    c1 = b.new_context(viewport={'width':844,'height':390}, device_scale_factor=2, has_touch=True, is_mobile=True)
    flow(c1.new_page(), 'land', 2)
    c2 = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    flow(c2.new_page(), 'port', 1)
    b.close()
print('ERRORS', errs)
