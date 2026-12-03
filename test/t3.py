from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width':1400,'height':800})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(1200)
    for i,n in [(1,'dunya'),(2,'avrupa'),(5,'afrika')]:
        pg.evaluate(f"enterPick('{n}')"); pg.wait_for_timeout(500); pg.screenshot(path=f'shots/col-{n}.png')
    b.close()
print(errs)
