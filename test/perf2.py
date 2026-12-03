import sys, json
from playwright.sync_api import sync_playwright
RATE=6
INST = '''()=>{ window.__p={f:[],d:[],st:[]}; const od=draw, os=step;
  window.draw=function(n){const t=performance.now(); od(n); __p.d.push(performance.now()-t);};
  window.step=function(h){const t=performance.now(); os(h); __p.st.push(performance.now()-t);};
  let l=performance.now(); (function r(n){ __p.f.push(n-l); l=n; requestAnimationFrame(r); })(l); }'''
RESET='()=>{__p.f.length=0;__p.d.length=0;__p.st.length=0;}'
STAT='''()=>{ const s=a=>{ if(!a.length) return null; const b=a.slice().sort((x,y)=>x-y); return {n:a.length, avg:+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1), p95:+b[Math.floor(b.length*0.95)].toFixed(1), sum:+(a.reduce((x,y)=>x+y,0)).toFixed(0)}; };
  return {frame:s(__p.f), draw:s(__p.d), step:s(__p.st), units:G.units.length, QL}; }'''
def measure(pg,label,ms=4000):
    pg.evaluate(RESET); pg.wait_for_timeout(ms); print(label.ljust(30), json.dumps(pg.evaluate(STAT)))
with sync_playwright() as p:
    b=p.chromium.launch()
    c=b.new_context(viewport={'width':844,'height':390}, device_scale_factor=3, has_touch=True, is_mobile=True)
    pg=c.new_page(); cdp=c.new_cdp_session(pg)
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("enterPick('dunya')"); pg.click('#pGo'); pg.wait_for_timeout(500)
    pg.evaluate("cam.s=0.05; clampCam(); G.speed=3"); pg.wait_for_timeout(9000)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': RATE}); pg.evaluate(INST); pg.wait_for_timeout(3000)
    measure(pg,'busy baseline')
    pg.evaluate("window.__rm=renderMap; window.renderMap=function(n,R){ if(R) return; __rm(n); }"); measure(pg,'no patches')
    pg.evaluate("window.__bb=blitBall; window.blitBall=function(){}; window.__dn=drawNum; window.drawNum=function(){}"); measure(pg,'no patches, no sprites')
    pg.evaluate("G.paused=true"); measure(pg,'paused (no sim), nothing')
    pg.evaluate("window.blitBall=__bb; window.drawNum=__dn"); measure(pg,'paused, sprites on')
    b.close()
