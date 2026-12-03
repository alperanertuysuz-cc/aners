from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':1280,'height':720})
    pg.on('console', lambda m: errs.append(m.text) if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(1500)
    pg.click('#bNew'); pg.wait_for_timeout(400); print('map cards', pg.evaluate("document.querySelectorAll('.mcard').length")); pg.screenshot(path='shots/v31-maps.png', full_page=False)
    for m in ['balkan','akdeniz','guneyamerika','uzakdogu']:
        pg.evaluate(f"enterPick('{m}')"); pg.wait_for_timeout(350); pg.screenshot(path=f'shots/v31-{m}.png')
        print(m, pg.evaluate('G.members.length'), 'isolated:', pg.evaluate('G.members.filter(i=>!G.adj[i].length).map(i=>CN[i].n)'))
    pg.evaluate("enterPick('balkan')"); pg.click('#pRules'); pg.wait_for_timeout(200); pg.click('#ruleList button[data-k=fast]'); pg.click('#ruleList button[data-k=wx]'); pg.wait_for_timeout(100); print('OPT', pg.evaluate('JSON.stringify(OPT)')); pg.screenshot(path='shots/v31-rules.png'); pg.click('#rOk')
    pg.click('#pMode button[data-m=klasik]'); pg.click('#pGo'); pg.wait_for_timeout(600)
    pg.click('#bAutoB'); pg.evaluate('G.gold[G.player]=400; G.aiT.fill(1e9)'); pg.wait_for_timeout(2600); print('autoB build/level:', pg.evaluate('[G.build[G.player], G.level[G.player], Math.round(G.gold[G.player])]'))
    pg.evaluate("G.time=200; endGame('win')"); pg.wait_for_timeout(300); print('wins', pg.evaluate("localStorage.getItem('ty_wins')"), '| btns:', pg.evaluate("[...document.querySelectorAll('#eBtns .btn')].map(b=>b.textContent)"))
    pg.click('#eBtns .btn:nth-child(2)'); pg.wait_for_timeout(1100)
    pg.click('#eBtns .btn:first-child'); pg.wait_for_timeout(400); print('best label:', pg.evaluate("document.querySelector('.stars[data-m=balkan] span').textContent"))
    pg.evaluate("OPT.fast=false; OPT.wx=true; localStorage.setItem('ty_opt', JSON.stringify(OPT))")
    b.close()
print('ERRORS', errs)
