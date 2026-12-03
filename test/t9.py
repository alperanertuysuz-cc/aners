from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':1280,'height':720})
    pg.on('console', lambda m: errs.append(m.text) if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("localStorage.setItem('ty_wins', JSON.stringify({avrupa:{kolay:1,normal:1},ortadogu:{kolay:1,normal:1,zor:1}})); location.reload()"); pg.wait_for_timeout(1500)
    pg.click('#bLooks'); pg.wait_for_timeout(300); pg.click('#lookGrid button:nth-child(4)'); pg.wait_for_timeout(200); pg.screenshot(path='shots/v20-looks.png')
    print('acc', pg.evaluate('accId'), 'stars', pg.inner_text('#lStars')); pg.click('#lookGrid button:nth-child(6)'); pg.wait_for_timeout(950); print('locked stays', pg.evaluate('accId')); pg.click('#lOk')
    # Bloklar
    pg.evaluate("enterPick('avrupa')"); pg.click('#pMode button[data-m=blok]'); pg.wait_for_timeout(300); pg.screenshot(path='shots/v20-pick.png'); pg.click('#pGo'); pg.wait_for_timeout(900)
    print('mode', pg.evaluate('G.gmode'), 'teamOn', pg.evaluate('G.teamOn'), 'teams', pg.evaluate('(()=>{const c={};for(const i of G.members)c[G.team[i]]=(c[G.team[i]]||0)+1;return c})()'))
    mate = pg.evaluate('(()=>{const pl=G.player;const n=G.adj[pl].find(n=>G.team[n]===1);const e=G.adj[pl].find(n=>G.team[n]!==1);return [n,e, n!=null?sendWhy(pl,n,pl):null, e!=null?sendWhy(pl,e,pl):null]})()'); print('mate/enemy sendWhy', mate)
    pg.evaluate('G.speed=3'); pg.wait_for_timeout(9000); pg.evaluate("cam.s=0.01;clampCam()"); pg.wait_for_timeout(500); pg.screenshot(path='shots/v20-blok.png')
    print('dom segs', pg.evaluate("document.getElementById('dom').children.length"), 'ally btn hidden', pg.evaluate("document.getElementById('cAlly').classList.contains('hidden')"))
    # Klasik: ittifak + araştırma
    pg.evaluate("goTitle()"); pg.evaluate("enterPick('ortadogu')"); pg.click('#pMode button[data-m=klasik]'); pg.click('#pGo'); pg.wait_for_timeout(600)
    pg.evaluate('G.gold[G.player]=2000; G.aiT.fill(1e9)')
    E = pg.evaluate('(()=>{const n=G.adj[G.player][0];const L=G.lab[n];return [w2sx(L.x),w2sy(L.y),n]})()')
    pg.mouse.click(E[0],E[1]); pg.wait_for_timeout(300); print('ally btn:', pg.inner_text('#cAlly'))
    ok=False
    for k in range(12):
        pg.evaluate(f'G.dipCd.fill(0)'); pg.click('#cAlly'); pg.wait_for_timeout(120)
        if pg.evaluate(f'G.allies.has(G.owner[{E[2]}])'): ok=True; break
    print('alliance accepted after tries:', k+1, ok, '| btn:', pg.inner_text('#cAlly'), '| tip:', pg.inner_text('#cTip'), '| sendWhy:', pg.evaluate(f'sendWhy(G.player,{E[2]},G.player)'))
    pg.click('#bTech'); pg.wait_for_timeout(300); pg.click('#techList button[data-t=log]'); pg.click('#techList button[data-t=art]'); pg.wait_for_timeout(200); pg.screenshot(path='shots/v20-tech.png')
    print('tech', pg.evaluate('JSON.stringify(G.tech)'), 'paused', pg.evaluate('G.paused')); pg.click('#tOk'); pg.wait_for_timeout(200)
    pg.evaluate('saveGame()'); sv = pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('topyekun.save.v1'));return [s.gm,s.tech.log,s.al.length]})()"); print('save gm/tech/allies', sv)
    pg.click('#cAlly'); pg.wait_for_timeout(200); print('after break allies', pg.evaluate('G.allies.size'), 'betray', pg.evaluate('G.betray'))
    pg.screenshot(path='shots/v20-klasik.png')
    # Süreli
    pg.evaluate("goTitle()"); pg.evaluate("enterPick('ortadogu')"); pg.click('#pMode button[data-m=sureli]'); pg.click('#pGo'); pg.wait_for_timeout(700)
    print('clock', pg.inner_text('#clock'), 'visible', pg.evaluate("!document.getElementById('clock').classList.contains('hidden')"))
    pg.evaluate('G.aiT.fill(1e9); G.time=TIME_LIMIT-1'); pg.wait_for_timeout(1800); print('timed end:', pg.evaluate('G.over'), '|', pg.inner_text('#eTitle')); pg.screenshot(path='shots/v20-time.png')
    b.close()
print('ERRORS', errs)
