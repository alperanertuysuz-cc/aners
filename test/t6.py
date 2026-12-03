from playwright.sync_api import sync_playwright
errs=[]
DIFF='''()=>{ const w=mapCv.width,h=mapCv.height; const a=mx.getImageData(0,0,w,h).data.slice(); renderMap(performance.now()); const b=mx.getImageData(0,0,w,h).data; let n=0; for(let i=0;i<a.length;i+=4){ if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>40) n++; } return +(n/(w*h)*100).toFixed(3); }'''
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':1280,'height':720})
    pg.on('console', lambda m: errs.append(m.text) if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(2500); pg.screenshot(path='shots/v11-title.png')
    pg.evaluate("enterPick('avrupa')"); pg.wait_for_timeout(400); pg.screenshot(path='shots/v11-pick.png'); pg.click('#pGo'); pg.wait_for_timeout(800)
    pg.evaluate("G.speed=3"); pg.wait_for_timeout(15000)
    pg.screenshot(path='shots/v11-play.png')
    print('repaint vs full diff % (avrupa, zoomed):', pg.evaluate(DIFF))
    pg.evaluate("cam.s=0.01; clampCam()"); pg.wait_for_timeout(15000); pg.screenshot(path='shots/v11-wide.png')
    print('repaint vs full diff % (avrupa, wide):', pg.evaluate(DIFF), 'player lands', pg.evaluate('G.fcount[G.player]'))
    # sürükleyerek kaydırma: hareket sırasında ekran görüntüsü
    pg.mouse.move(900,150); pg.mouse.down(); pg.mouse.move(700,250,steps=6); pg.screenshot(path='shots/v11-pan-mid.png'); pg.mouse.up(); pg.wait_for_timeout(300); pg.screenshot(path='shots/v11-pan-end.png')
    pg.mouse.move(640,360); pg.mouse.wheel(0,-600); pg.wait_for_timeout(40); pg.screenshot(path='shots/v11-zoom-mid.png'); pg.wait_for_timeout(400); pg.screenshot(path='shots/v11-zoom-end.png')
    b.close()
print('ERRORS', errs)
