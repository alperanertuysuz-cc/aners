import sys, json, time
from playwright.sync_api import sync_playwright
url = 'http://localhost:8765/index.html'
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width':1280,'height':720})
    pg.on('console', lambda m: errs.append(m.text) if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto(url); pg.wait_for_timeout(2500)
    pg.screenshot(path='shots/01-title.png')
    pg.click('#bNew'); pg.wait_for_timeout(400); pg.screenshot(path='shots/02-maps.png')
    pg.click('.mcard:nth-child(3)'); pg.wait_for_timeout(600); pg.screenshot(path='shots/03-pick.png')
    pg.click('#pGo'); pg.wait_for_timeout(1500); pg.screenshot(path='shots/04-play.png')
    print('mapMs', pg.evaluate('lastMapMs'), 'player', pg.evaluate('CN[G.player].n'), 'adj', pg.evaluate('G.adj[G.player].map(i=>CN[i].n)'))
    # drag from player to weakest neighbour
    info = pg.evaluate('''(()=>{const L=G.lab[G.player];const n=G.adj[G.player].slice().sort((a,b)=>G.troops[a]-G.troops[b])[0];const M=G.lab[n];return {a:[w2sx(L.x),w2sy(L.y)],b:[w2sx(M.x),w2sy(M.y)],n:CN[n].n}})()''')
    print(info)
    pg.wait_for_timeout(6000)
    pg.mouse.move(*info['a']); pg.mouse.down(); pg.mouse.move((info['a'][0]+info['b'][0])/2,(info['a'][1]+info['b'][1])/2, steps=5); pg.mouse.move(*info['b'], steps=5)
    pg.screenshot(path='shots/05-drag.png'); pg.mouse.up(); pg.wait_for_timeout(700)
    pg.screenshot(path='shots/06-march.png')
    print('units', pg.evaluate('G.units.length'), 'sent', pg.evaluate('G.stats.sent'))
    pg.mouse.click(*info['a']); pg.wait_for_timeout(400); pg.screenshot(path='shots/07-card.png')
    pg.evaluate('G.speed=3'); pg.wait_for_timeout(20000); pg.screenshot(path='shots/08-later.png')
    print('time', pg.evaluate('G.time'), 'alive', pg.evaluate('G.members.filter(f=>G.fcount[f]>0).length'), 'player lands', pg.evaluate('G.fcount[G.player]'), 'over', pg.evaluate('G.over'))
    b.close()
print('ERRORS', errs)
