from playwright.sync_api import sync_playwright
errs=[]
FF = '''(maxT)=>{ const pl=G.player; let bt=0; const bot={think:1.5,margin:1.12,vs:1,grace:0,caut:0.5};
  while(G.time<maxT && !G.over){ step(0.05); if(G.fcount[pl]>0&&G.time>=bt){bt=G.time+bot.think; G.gold[pl]+=5; G.troops[pl]+=3; aiThink(pl,bot); G.aiT[pl]=1e9;} }
  return {over:G.over,time:G.time|0,lands:G.fcount[pl],n:G.members.length}; }'''
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width':1280,'height':720})
    pg.on('console', lambda m: errs.append(m.text) if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(1200)
    pg.evaluate("enterPick('ortadogu')"); pg.click('#pDiff button[data-d=kolay]'); pg.click('#pGo'); pg.wait_for_timeout(500)
    # güç kullanımı (arayüzden)
    pg.evaluate('G.gold[G.player]=1000')
    L = pg.evaluate('(()=>{const L=G.lab[G.player];return [w2sx(L.x),w2sy(L.y)]})()')
    t0 = pg.evaluate('G.troops[G.player]')
    pg.click('.pw[data-k=para]'); pg.wait_for_timeout(200); print('power mode', pg.evaluate('UIS.power'), '| hint:', pg.inner_text('#hint'))
    pg.mouse.click(*L); pg.wait_for_timeout(300); print('takviye', round(t0), '->', round(pg.evaluate('G.troops[G.player]')), 'cd', pg.evaluate('G.cd.para>G.time'))
    pg.mouse.click(*L); pg.wait_for_timeout(300); print('selected', pg.evaluate('UIS.sel===G.player'))
    pg.click('#cUp'); pg.wait_for_timeout(200); print('level', pg.evaluate('G.level[G.player]'))
    pg.click('.pw[data-k=shield]'); pg.wait_for_timeout(200); print('shield', pg.evaluate('G.shield[G.player]>0'))
    E = pg.evaluate('(()=>{const n=G.adj[G.player][0];const L=G.lab[n];return [w2sx(L.x),w2sy(L.y),n]})()')
    pg.keyboard.press('Escape'); pg.click('.pw[data-k=air]'); pg.mouse.click(E[0],E[1]); pg.wait_for_timeout(1700)
    print('air fx/after', pg.evaluate(f'G.troops[{E[2]}]'))
    pg.click('.pw[data-k=truce]'); pg.mouse.click(E[0],E[1]); pg.wait_for_timeout(300); print('truce', pg.evaluate(f'inTruce(G.player,G.owner[{E[2]}])'))
    pg.screenshot(path='shots/e2e-powers.png')
    # tap-tap saldırı ateşkes varken reddedilmeli
    pg.mouse.click(*L); pg.mouse.click(E[0],E[1]); pg.wait_for_timeout(200); print('units after truce attack', pg.evaluate('G.units.filter(u=>u.f===G.player).length'))
    r = pg.evaluate(FF, 3000); print('fast-forward', r); pg.wait_for_timeout(400)
    print('end shown', pg.evaluate("document.getElementById('end').classList.contains('show')"), pg.inner_text('#eTitle'))
    pg.screenshot(path='shots/e2e-end.png')
    if r['over']=='dom':
        pg.click('#eBtns .btn.red'); pg.wait_for_timeout(200)
        r = pg.evaluate(FF, 6000); print('after continue', r); pg.wait_for_timeout(300); print(pg.inner_text('#eTitle'))
        pg.screenshot(path='shots/e2e-win.png')
    # yenilgi akışı
    pg.evaluate("goTitle()"); pg.evaluate("enterPick('avrupa')"); pg.click('#pDiff button[data-d=zor]'); pg.click('#pGo'); pg.wait_for_timeout(300)
    r = pg.evaluate('''()=>{ while(G.time<4000 && !G.over){ step(0.05); G.troops[G.player]=Math.min(G.troops[G.player],3);} return {over:G.over,time:G.time|0}; }'''); print('lose run', r)
    pg.wait_for_timeout(300); print(pg.inner_text('#eTitle')); pg.screenshot(path='shots/e2e-lose.png')
    pg.click('#eBtns .btn:nth-child(2)'); pg.wait_for_timeout(1500); print('spectate paused', pg.evaluate('G.paused'), '| hint:', pg.inner_text('#hint'))
    pg.screenshot(path='shots/e2e-watch.png')
    b.close()
print('ERRORS', errs)
