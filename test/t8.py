from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':1280,'height':720})
    pg.on('console', lambda m: errs.append(m.text) if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("enterPick('avrupa')"); pg.click('#pGo'); pg.wait_for_timeout(600)
    pg.evaluate('''(()=>{const pl=G.player; const ns=G.adj[pl].slice(0,3); for(const n of ns){ const o=G.owner[n]; G.fcount[o]--; G.owner[n]=pl; G.fcount[pl]++; G.troops[n]=20; } G.gold[pl]=500; mapDirty=true; window.__ns=ns; G.aiT.fill(1e9); })()''')
    L = pg.evaluate('(()=>{const L=G.lab[G.player];return [w2sx(L.x),w2sy(L.y)]})()')
    pg.mouse.click(*L); pg.wait_for_timeout(500)
    pg.click('#cBuild button[data-b="1"]'); pg.wait_for_timeout(300)
    print('build:', pg.evaluate('G.build[G.player]'), '| info:', pg.inner_text('#cBInfo'), '| def', round(pg.evaluate('defOf(G.player)'),2))
    # kale ateşi: düşman saldırısı
    r = pg.evaluate('''(()=>{const pl=G.player; const e=G.adj[pl].find(n=>G.owner[n]!==pl); window.__e=e; G.troops[e]=40; G.troops[pl]=60; return send(e,pl,0.5,G.owner[e]); })()''')
    pg.wait_for_timeout(1500); pg.screenshot(path='shots/v13-fort.png'); pg.wait_for_timeout(6500)
    print('enemy sent', r, '-> player troops', round(pg.evaluate('G.troops[G.player]')), '(60 + growth - less than 20/def)')
    # oto sevk
    pg.click('#bAuto'); pg.wait_for_timeout(200)
    pg.evaluate('''(()=>{const pl=G.player; // iç bölge: komşuların tümü bizde olan bir toprak yarat
      const c=__ns[0]; for(const n of G.adj[c]) if(G.owner[n]!==pl){ const o=G.owner[n]; G.fcount[o]--; G.owner[n]=pl; G.fcount[pl]++; G.troops[n]=5; } G.troops[c]=capOf(c); mapDirty=true; window.__c=c; })()''')
    t0 = pg.evaluate('G.troops[__c]'); pg.wait_for_timeout(1800); print('auto route: interior', round(t0), '->', round(pg.evaluate('G.troops[__c]')), 'auto', pg.evaluate('G.auto'))
    pg.screenshot(path='shots/v13-play.png')
    # dünya olayı
    print('evT/time before', pg.evaluate('[G.evT,G.time,G.paused,G.over]')); pg.evaluate('worldEvent();worldEvent();worldEvent()'); pg.wait_for_timeout(300); print('event feed:', pg.inner_text('#feed').replace('\n',' | ')[-160:])
    # başkent: düşman başkentini al
    r = pg.evaluate('''(()=>{const pl=G.player; let v=-1; for(const f of G.members){ if(f!==pl&&G.owner[f]===f&&G.adj[f].some(n=>G.owner[n]===pl)){v=f;break;} } const o=v; const ex=G.members.find(i=>G.owner[i]!==pl&&G.owner[i]!==o&&i!==v); G.fcount[G.owner[ex]]--; G.owner[ex]=o; G.fcount[o]++; G.troops[ex]=40; const src=G.adj[v].find(n=>G.owner[n]===pl); G.troops[src]=200; G.troops[v]=3; send(src,v,1,pl); window.__ex=ex; return CN[v].n; })()''')
    pg.wait_for_timeout(8000); print('capital of', r, 'fell -> its other land troops', round(pg.evaluate('G.troops[__ex]')), '(was 40)')
    # kayıt/yükleme yapı korunuyor mu
    pg.evaluate('saveGame()'); print('save has builds', pg.evaluate("JSON.parse(localStorage.getItem('topyekun.save.v1')).b.filter(x=>x).length"))
    pg.evaluate("for(let i=0;i<40;i++){G.hist.p.push(i/2|0);G.hist.l.push(3+(i%7));} endGame('dom')"); pg.wait_for_timeout(500); pg.screenshot(path='shots/v13-end.png')
    b.close()
print('ERRORS', errs)
