import os
from playwright.sync_api import sync_playwright
errs=[]
px = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
with sync_playwright() as p:
    b = p.chromium.launch(proxy={'server': px} if px else None)
    c = b.new_context(viewport={'width':1280,'height':720}, ignore_https_errors=True)
    pg = c.new_page()
    pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('https://topyekun.vercel.app/', timeout=45000); pg.wait_for_timeout(3000)
    print('title', pg.title(), '| sprites', pg.evaluate('!!sheetN'), '| countries', pg.evaluate('N'))
    pg.click('#bNew'); pg.click('.mcard:nth-child(2)'); pg.wait_for_timeout(400); pg.click('#pGo'); pg.wait_for_timeout(2500)
    print('mode', pg.evaluate('G.mode'), 'player', pg.evaluate('CN[G.player].n'), 'time', round(pg.evaluate('G.time'),1))
    pg.screenshot(path='shots/live-play.png')
    b.close()
print('ERRORS', errs)
