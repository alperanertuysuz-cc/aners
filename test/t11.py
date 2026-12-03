from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':1280,'height':720})
    pg.on('console', lambda m: errs.append(m.text) if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(1500)
    print('rank:', pg.inner_text('#rank'), '| daily btn:', pg.inner_text('#bDaily'), '| mis el:', pg.evaluate("!!document.getElementById('mis')"))
    pg.screenshot(path='shots/v30-title.png')
    pg.click('#bLooks'); pg.click('#themeSeg button[data-t=kagit]'); pg.wait_for_timeout(400); pg.click('#lOk')
    pg.evaluate("enterPick('avrupa')"); pg.click('#pMode button[data-m=zombi]'); pg.wait_for_timeout(200); pg.click('#pGo'); pg.wait_for_timeout(900)
    print('zombi:', pg.evaluate('G.zom>=0 ? CN[G.zom].n : null'), 'col', pg.evaluate('G.fcol[G.zom]'), 'powers', pg.evaluate("document.querySelectorAll('.pw').length"))
    pg.evaluate("(()=>{const L=G.lab[G.zom]; cam.x=L.x; cam.y=L.y; cam.s=0.8; clampCam(); G.speed=3;})()"); pg.wait_for_timeout(6000); pg.screenshot(path='shots/v30-zombi-kagit.png')
    print('zombie lands after 18s:', pg.evaluate('G.fcount[G.zom]'))
    # güçler
    pg.evaluate('G.speed=1; G.gold[G.player]=3000; G.aiT.fill(1e9)')
    r = pg.evaluate('''(()=>{const c=G.members.find(i=>G.owner[i]!==G.player&&G.owner[i]!==G.zom); G.troops[c]=40; G.build[c]=2; const e1=usePower('sabo',c); const b1=G.build[c], sb=G.sabo[c]>G.time; const e2=usePower('nuke',c); window.__c=c; return [e1,b1,sb,e2]; })()'''); pg.wait_for_timeout(1600)
    print('sabo/nuke:', r, 'troops after nuke', round(pg.evaluate('G.troops[__c]'),1))
    # hava
    pg.evaluate("G.wxT=0"); pg.wait_for_timeout(900); print('weather:', pg.evaluate('G.wx.k'), '| banner:', pg.inner_text('#wx'), '| overlay:', pg.evaluate("document.getElementById('wxo').className"))
    pg.evaluate("G.wx.k='firtina'; uiWeather()"); print('storm blocks sea path TR->CY:', pg.evaluate("(()=>{const a=CN.findIndex(c=>c.id==='TR'),b=CN.findIndex(c=>c.id==='CY');return bfsPath(a,b,a)})()"))
    pg.wait_for_timeout(300); pg.screenshot(path='shots/v30-storm.png'); pg.evaluate("G.wx.k=null; uiWeather()")
    # teslim
    r = pg.evaluate('''(()=>{const pl=G.player; let n=0; for(const i of G.members){ if(G.owner[i]!==pl && G.owner[i]!==G.zom && n<5){ const o=G.owner[i]; if(G.fcount[o]===1){ G.fcount[o]--; G.owner[i]=pl; G.fcount[pl]++; G.troops[i]=60; n++; } } } mapDirty=true; const v=G.members.find(i=>G.owner[i]!==pl&&G.owner[i]!==G.zom&&G.fcount[G.owner[i]]<=2); G.troops[v]=3; window.__v=v; return [canSurrender(G.owner[v]), G.fcount[pl]]; })()''')
    L = pg.evaluate('(()=>{const L=G.lab[__v]; cam.x=L.x; cam.y=L.y; clampCam(); return [w2sx(L.x),w2sy(L.y)]})()'); pg.wait_for_timeout(300); pg.mouse.click(*L); pg.wait_for_timeout(400)
    print('canSurrender/lands:', r, '| btn hidden:', pg.evaluate("document.getElementById('cSurr').classList.contains('hidden')")); pg.click('#cSurr'); pg.wait_for_timeout(300); print('after surrender owner is player:', pg.evaluate('G.owner[__v]===G.player'))
    pg.evaluate("G.stats.cap=6; endGame('win')"); pg.wait_for_timeout(400); print('end:', pg.inner_text('#eTitle'), '|', pg.inner_text('#eText')[-40:]); print('career', pg.evaluate("localStorage.getItem('ty_car')"))
    pg.click('#eBtns .btn:last-child'); pg.wait_for_timeout(300); print('rank:', pg.inner_text('#rank'))
    pg.click('#bDaily'); pg.wait_for_timeout(800); print('daily:', pg.evaluate('[G.map.n, CN[G.player].n, G.gmode, G.diff, G.daily]')); pg.evaluate("endGame('win')"); pg.wait_for_timeout(300); print('daily end:', pg.inner_text('#eText')[-45:], '| stored', pg.evaluate("localStorage.getItem('ty_daily')"))
    b.close()
print('ERRORS', errs)
