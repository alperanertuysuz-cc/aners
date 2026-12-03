from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':1280,'height':720})
    pg.on('console', lambda m: errs.append(m.text) if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(6000); pg.screenshot(path='shots/v12-title.png')
    pg.click('#bNew'); pg.wait_for_timeout(300); pg.screenshot(path='shots/v12-maps.png')
    pg.evaluate("enterPick('avrupa')"); pg.click('#pGo'); pg.wait_for_timeout(700)
    pl = pg.evaluate('G.player')
    # iki komşuyu oyuncuya ver, toplanmayı dene
    pg.evaluate('''(()=>{const pl=G.player; const ns=G.adj[pl].slice(0,3); for(const n of ns){ const o=G.owner[n]; G.fcount[o]--; G.owner[n]=pl; G.fcount[pl]++; G.troops[n]=30; } mapDirty=true; window.__ns=ns; })()''')
    L = pg.evaluate('(()=>{const L=G.lab[G.player];return [w2sx(L.x),w2sy(L.y)]})()')
    t0 = pg.evaluate('G.units.length')
    pg.mouse.click(*L); pg.wait_for_timeout(120); pg.mouse.click(*L); pg.wait_for_timeout(500)
    print('double-tap gather units:', pg.evaluate('G.units.filter(u=>u.f===G.player).length'), 'sel', pg.evaluate('UIS.sel===G.player'), 'gather btn hidden', pg.evaluate("document.getElementById('cGather').classList.contains('hidden')"))
    pg.wait_for_timeout(600); pg.screenshot(path='shots/v12-gather.png')
    # çarpışma: düşman komşudan bize saldırı + bizden karşı birlik
    r = pg.evaluate('''(()=>{const pl=G.player; const e=G.adj[pl].find(n=>G.owner[n]!==pl); G.troops[e]=60; G.troops[pl]=60; const a=send(e,pl,0.5,G.owner[e]); const b=send(pl,e,0.5,pl); window.__e=e; return [a,b,CN[e].n]; })()''')
    print('sent enemy/us:', r)
    pg.wait_for_timeout(450); print('threat on player:', round(pg.evaluate('G.threat[G.player]'),1)); pg.screenshot(path='shots/v12-threat.png')
    pg.wait_for_timeout(1800); print('after clash units on edge:', pg.evaluate('G.units.filter(u=>(u.path[0]===G.player&&u.path[1]===__e)||(u.path[0]===__e&&u.path[1]===G.player)).length'), 'clash stat', pg.evaluate('G.stats.clash'))
    # mini harita + ekran dışı tehdit oku
    pg.evaluate("cam.s=1.2; cam.x=G.lab[__ns[0]].x+900; clampCam(); G.troops[__e]=80; send(__e,G.player,0.6,G.owner[__e])"); pg.wait_for_timeout(700)
    print('mini shown:', pg.evaluate("!document.getElementById('miniBox').classList.contains('hidden')"))
    pg.screenshot(path='shots/v12-mini.png')
    bx = pg.eval_on_selector('#mini', 'e=>{const r=e.getBoundingClientRect();return [r.left+r.width*0.3,r.top+r.height*0.5]}')
    cx0 = pg.evaluate('cam.x'); pg.mouse.click(*bx); pg.wait_for_timeout(200); print('mini click moved cam:', round(cx0), '->', round(pg.evaluate('cam.x')))
    # yıldız kaydı
    pg.evaluate("G.stats.cap=5; endGame('win')"); pg.wait_for_timeout(300); print('wins', pg.evaluate("localStorage.getItem('ty_wins')"))
    pg.click('#eBtns .btn.red'); pg.wait_for_timeout(300); pg.screenshot(path='shots/v12-stars.png'); print('foot', pg.inner_text('#foot'))
    b.close()
print('ERRORS', errs)
