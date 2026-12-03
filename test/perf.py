import sys, json
from playwright.sync_api import sync_playwright
RATE = float(sys.argv[1]) if len(sys.argv)>1 else 6
INST = '''()=>{ if(window.__p) return; window.__p={f:[],d:[],m:[]}; const od=draw, om=renderMap; window.__full=0; window.__patch=0;
  window.draw=function(n){const t=performance.now(); od(n); __p.d.push(performance.now()-t);};
  window.renderMap=function(n){const t=performance.now(); om(n); __p.m.push(performance.now()-t); __full++;}; const orp=repaint; window.repaint=function(c){orp(c); __patch++;};
  let l=performance.now(); (function r(n){ __p.f.push(n-l); l=n; requestAnimationFrame(r); })(l); }'''
RESET = '()=>{__p.f.length=0;__p.d.length=0;__p.m.length=0;}'
STAT = '''()=>{ const s=a=>{ if(!a.length) return null; const b=a.slice().sort((x,y)=>x-y); return {n:a.length, avg:+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1), p95:+b[Math.floor(b.length*0.95)].toFixed(1)}; };
  return {frame:s(__p.f), draw:s(__p.d), map:s(__p.m), units:G.units.length, full:__full, patch:__patch, QL:QL}; }'''
def measure(pg, label, ms=4000):
    pg.evaluate(RESET); pg.wait_for_timeout(ms); print(label.ljust(34), json.dumps(pg.evaluate(STAT)))
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(viewport={'width':844,'height':390}, device_scale_factor=3, has_touch=True, is_mobile=True)
    pg = c.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    cdp = c.new_cdp_session(pg); 
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(1500)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': RATE})
    pg.evaluate(INST)
    measure(pg, 'title (attract)')
    pg.evaluate("enterPick('dunya')"); pg.wait_for_timeout(300); pg.click('#pGo'); pg.wait_for_timeout(600)
    measure(pg, 'world start (zoom on player)')
    pg.evaluate("cam.s=0.05; clampCam()"); measure(pg, 'world zoomed out')
    pg.evaluate("G.speed=3"); pg.wait_for_timeout(12000); measure(pg, 'world zoomed out, 3x, busy')
    # pan gesture
    pg.evaluate(RESET)
    pg.evaluate("(()=>{let i=0; const t=setInterval(()=>{cam.x+=12; cam.y+=3; clampCam(); if(++i>120)clearInterval(t)},16)})()"); pg.wait_for_timeout(2500); print('panning'.ljust(34), json.dumps(pg.evaluate(STAT)))
    pg.evaluate("focusPlayer()"); measure(pg, 'zoomed on player, 3x, busy')
    b.close(); print('ERR', errs)
