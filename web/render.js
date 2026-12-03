'use strict';
/* Topyekûn — çizim */
const cv = document.getElementById('cv'), cx = cv.getContext('2d');
const mapCv = document.createElement('canvas'), mx = mapCv.getContext('2d');
const hx = document.createElement('canvas').getContext('2d');
let VW = 0, VH = 0, DPR = 1, lastMapMs = 0, lastMapAt = 0;
const cam = { x: MW / 2, y: MH / 2, s: 0.1 }, cc = { x: -1, y: -1, s: -1 };
const INK = '#14110d', SEA = '#16364d', DECOR = '#2b495d', DECOR_D = '#132b3b', PAPER = '#f6ebcf';
const FD = '"Paytone One",Nunito,sans-serif';
const UIS = { sel: -1, pick: -1, drag: null, power: null, ratio: 0.5, hover: -1 };

function mkPath(rings, p) {
  for (const r of rings) { p.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) p.lineTo(r[i], r[i + 1]); p.closePath(); }
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); return `rgb(${(n >> 16) * k | 0},${((n >> 8) & 255) * k | 0},${(n & 255) * k | 0})`; }
const geo = CN.map(c => {
  const path = new Path2D(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const poly of c.g) {
    mkPath(poly, path);
    const r = poly[0]; for (let i = 0; i < r.length; i += 2) { if (r[i] < x0) x0 = r[i]; if (r[i] > x1) x1 = r[i]; if (r[i + 1] < y0) y0 = r[i + 1]; if (r[i + 1] > y1) y1 = r[i + 1]; }
  }
  c.dark = shade(c.col, 0.5);
  return { path, bb: [x0, y0, x1, y1] };
});
const decorPath = new Path2D(); mkPath(D.decor, decorPath);

/* ---- top sprite'ları ---- */
const SPR = 72, SR = 30, flagsImg = new Image();
let sheet = null, sheetA = null;
function buildSprites() {
  const rows = Math.ceil(N / D.cols), mk = angry => {
    const c = document.createElement('canvas'); c.width = D.cols * SPR; c.height = rows * SPR;
    const g = c.getContext('2d');
    for (let i = 0; i < N; i++) {
      const fx0 = (i % D.cols) * D.cell, fy0 = Math.floor(i / D.cols) * D.cell;
      const x = (i % D.cols) * SPR + SPR / 2, y = Math.floor(i / D.cols) * SPR + SPR / 2;
      g.save(); g.beginPath(); g.arc(x, y, SR, 0, 7); g.clip();
      if (CN[i].id === 'PL') { g.translate(0, 2 * y); g.scale(1, -1); }
      g.drawImage(flagsImg, fx0, fy0, D.cell, D.cell, x - SR, y - SR, 2 * SR, 2 * SR);
      g.restore(); g.save(); g.beginPath(); g.arc(x, y, SR, 0, 7); g.clip();
      const gr = g.createRadialGradient(x - SR * 0.35, y - SR * 0.4, SR * 0.2, x, y, SR * 1.05);
      gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(0.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.34)');
      g.fillStyle = gr; g.fillRect(x - SR, y - SR, 2 * SR, 2 * SR); g.restore();
      g.lineWidth = 4; g.strokeStyle = INK; g.beginPath(); g.arc(x, y, SR, 0, 7); g.stroke();
      for (const sgn of [-1, 1]) {
        const ex = x + sgn * SR * 0.33, ey = y - SR * 0.12;
        g.beginPath(); g.ellipse(ex, ey, SR * 0.2, SR * 0.27, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2.6; g.stroke();
        if (angry) { g.beginPath(); g.moveTo(ex + sgn * SR * 0.3, ey - SR * 0.36); g.lineTo(ex - sgn * SR * 0.28, ey - SR * 0.08); g.lineWidth = 6.5; g.lineCap = 'round'; g.stroke(); }
      }
    }
    return c;
  };
  sheet = mk(false); sheetA = mk(true);
}
function blitBall(g, sh, f, x, y, r) { const k = r * 1.2; g.drawImage(sh, (f % D.cols) * SPR, Math.floor(f / D.cols) * SPR, SPR, SPR, x - k, y - k, 2 * k, 2 * k); }

/* ---- kamera ---- */
function resize() {
  VW = window.innerWidth; VH = window.innerHeight; DPR = Math.min(window.devicePixelRatio || 1, 2);
  for (const c of [cv, mapCv]) { c.width = Math.round(VW * DPR); c.height = Math.round(VH * DPR); }
  if (G.map) clampCam();
  mapDirty = true;
}
const w2sx = x => (x - cam.x) * cam.s + VW / 2, w2sy = y => (y - cam.y) * cam.s + VH / 2;
const s2wx = x => (x - VW / 2) / cam.s + cam.x, s2wy = y => (y - VH / 2) / cam.s + cam.y;
function minScale() { const v = G.map.view; return Math.min(VW / (v[2] - v[0]), VH / (v[3] - v[1])) * 0.92; }
function clampCam() {
  const v = G.map.view, smin = minScale();
  cam.s = Math.max(smin, Math.min(1.9, cam.s));
  const hw = VW / 2 / cam.s, hh = VH / 2 / cam.s, mw = (v[2] - v[0]) / 2, mh = (v[3] - v[1]) / 2, cxm = (v[0] + v[2]) / 2, cym = (v[1] + v[3]) / 2;
  const rx = Math.max(0, mw - hw * 0.6), ry = Math.max(0, mh - hh * 0.6);
  cam.x = Math.max(cxm - rx, Math.min(cxm + rx, cam.x)); cam.y = Math.max(cym - ry, Math.min(cym + ry, cam.y));
}
function fitRect(x0, y0, x1, y1, pad, top, bottom) {
  const ah = Math.max(80, VH - (top || 0) - (bottom || 0));
  cam.s = Math.min(VW / (x1 - x0 + pad * 2), ah / (y1 - y0 + pad * 2));
  cam.x = (x0 + x1) / 2; cam.y = (y0 + y1) / 2 + ((bottom || 0) - (top || 0)) / 2 / cam.s;
  clampCam();
}
function zoomAt(sx, sy, k) {
  const wx = s2wx(sx), wy = s2wy(sy);
  cam.s = Math.max(minScale(), Math.min(1.9, cam.s * k));
  cam.x = wx - (sx - VW / 2) / cam.s; cam.y = wy - (sy - VH / 2) / cam.s; clampCam();
}
function ballR(i) {
  const rw = Math.max(11, Math.min(44, CN[i].r * 0.8));
  return Math.max(G.owner[i] === G.player || i === UIS.pick ? 9.5 : 7, Math.min(30, rw * cam.s));
}
function pickCountry(sx, sy) {
  let best = -1, bd = 1e9;
  for (const i of G.members) {
    const L = G.lab[i], dx = w2sx(L.x) - sx, dy = w2sy(L.y) - sy, r = ballR(i) + 7, d = dx * dx + dy * dy;
    if (d < r * r && d < bd) { bd = d; best = i; }
  }
  if (best >= 0) return best;
  const wx = s2wx(sx), wy = s2wy(sy);
  for (const i of G.members) {
    const b = geo[i].bb;
    if (wx < b[0] || wx > b[2] || wy < b[1] || wy > b[3]) continue;
    if (hx.isPointInPath(geo[i].path, wx, wy, 'evenodd')) return i;
  }
  return -1;
}

/* ---- harita katmanı ---- */
function worldTf(g) { g.setTransform(DPR * cam.s, 0, 0, DPR * cam.s, DPR * (VW / 2 - cam.x * cam.s), DPR * (VH / 2 - cam.y * cam.s)); }
function renderMap(now) {
  const t0 = performance.now(), g = mx, s = cam.s, lw = 1 / s;
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  g.fillStyle = SEA; g.fillRect(0, 0, VW, VH);
  const X0 = s2wx(0), X1 = s2wx(VW), Y0 = s2wy(0), Y1 = s2wy(VH);
  worldTf(g);
  g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = lw; g.beginPath();
  const GS = MW / 36;
  for (let x = Math.floor(X0 / GS) * GS; x < X1; x += GS) { g.moveTo(x, Y0); g.lineTo(x, Y1); }
  for (let y = Math.floor(Y0 / GS) * GS; y < Y1; y += GS) { g.moveTo(X0, y); g.lineTo(X1, y); }
  g.stroke();
  const vis = [], ex = Math.min(6, 4.5 * lw + 1);
  for (let i = 0; i < N; i++) { const b = geo[i].bb; if (b[2] >= X0 && b[0] <= X1 && b[3] >= Y0 - ex && b[1] <= Y1) vis.push(i); }
  g.save(); g.translate(0, ex);
  g.fillStyle = DECOR_D; g.fill(decorPath);
  for (const i of vis) { const o = G.owner[i]; g.fillStyle = o < 0 ? DECOR_D : CN[o].dark; g.fill(geo[i].path, 'evenodd'); }
  g.restore();
  g.fillStyle = DECOR; g.fill(decorPath);
  g.lineJoin = 'round';
  for (const i of vis) { const o = G.owner[i]; g.fillStyle = o < 0 ? DECOR : CN[o].col; g.fill(geo[i].path, 'evenodd'); }
  g.strokeStyle = 'rgba(12,24,33,.55)'; g.lineWidth = 1 * lw; g.stroke(decorPath);
  const pl = G.player;
  if (pl >= 0) { g.strokeStyle = PAPER; g.lineWidth = 4.2 * lw; for (const i of vis) if (G.owner[i] === pl) g.stroke(geo[i].path); }
  g.strokeStyle = INK; g.lineWidth = 1.25 * lw;
  for (const i of vis) { g.globalAlpha = G.owner[i] < 0 ? 0.35 : 1; g.stroke(geo[i].path); }
  g.globalAlpha = 1;
  if (G.seaL.size) {
    g.setLineDash([7 * lw, 6 * lw]); g.strokeStyle = 'rgba(246,235,207,.34)'; g.lineWidth = 1.6 * lw; g.beginPath();
    for (const k of G.seaL) {
      const a = G.lab[Math.floor(k / 1000)], b = G.lab[k % 1000]; let dx = b.x - a.x;
      if (Math.abs(dx) > MW / 2) { dx += dx > 0 ? -MW : MW; g.moveTo(a.x, a.y); g.lineTo(a.x + dx, b.y); g.moveTo(b.x - dx, a.y); g.lineTo(b.x, b.y); }
      else { g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); }
    }
    g.stroke(); g.setLineDash([]);
  }
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  const vg = g.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.35, VW / 2, VH / 2, Math.hypot(VW, VH) * 0.62);
  vg.addColorStop(0, 'rgba(6,16,24,0)'); vg.addColorStop(1, 'rgba(6,16,24,.42)');
  g.fillStyle = vg; g.fillRect(0, 0, VW, VH);
  cc.x = cam.x; cc.y = cam.y; cc.s = cam.s; mapDirty = false;
  lastMapMs = performance.now() - t0; lastMapAt = now;
}

/* ---- kare ---- */
function label(g, txt, x, y, size, fill) {
  g.font = `${size}px ${FD}`; g.lineWidth = Math.max(2.5, size * 0.28); g.strokeStyle = INK; g.lineJoin = 'round';
  g.strokeText(txt, x, y); g.fillStyle = fill; g.fillText(txt, x, y);
}
function outline(g, i, col, w) { g.strokeStyle = col; g.lineWidth = w / cam.s; g.stroke(geo[i].path); }
function arrow(g, x0, y0, x1, y1, col) {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy); if (len < 14) return;
  const ux = dx / len, uy = dy / len, hx0 = x1 - ux * 15, hy0 = y1 - uy * 15;
  const mxp = (x0 + x1) / 2 - uy * len * 0.1, myp = (y0 + y1) / 2 + ux * len * 0.1;
  for (const [w, c] of [[11, INK], [6, col]]) {
    g.strokeStyle = c; g.fillStyle = c; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mxp, myp, hx0, hy0); g.stroke();
    const k = w === 11 ? 14 : 10;
    g.beginPath(); g.moveTo(x1 + ux * (k - 9), y1 + uy * (k - 9)); g.lineTo(hx0 - uy * k, hy0 + ux * k); g.lineTo(hx0 + uy * k, hy0 - ux * k); g.closePath(); g.fill();
  }
}
function draw(now) {
  const g = cx, moved = cc.x !== cam.x || cc.y !== cam.y || cc.s !== cam.s;
  if ((mapDirty || moved) && (lastMapMs < 8 || now - lastMapAt > Math.min(170, lastMapMs * 4))) renderMap(now);
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (cc.x === cam.x && cc.y === cam.y && cc.s === cam.s) g.drawImage(mapCv, 0, 0);
  else {
    const k = cam.s / cc.s, tx = (VW / 2) * (1 - k) + (cc.x - cam.x) * cam.s, ty = (VH / 2) * (1 - k) + (cc.y - cam.y) * cam.s;
    g.fillStyle = SEA; g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(mapCv, tx * DPR, ty * DPR, mapCv.width * k, mapCv.height * k);
  }
  if (!sheet || !G.map) return;
  const s = cam.s, pl = G.player, T = now / 1000, dr = UIS.drag;

  // vurgular (dünya uzayı)
  worldTf(g); g.lineJoin = 'round';
  if (G.mode === 'pick' && UIS.pick >= 0) { g.fillStyle = 'rgba(255,255,255,.22)'; g.fill(geo[UIS.pick].path, 'evenodd'); outline(g, UIS.pick, '#fff', 4); }
  if (UIS.sel >= 0 && G.mode === 'play') outline(g, UIS.sel, '#fff', 3.5);
  if (dr && dr.moved) {
    for (const i of dr.src) outline(g, i, '#fff', 3.5);
    if (dr.target >= 0) { g.fillStyle = dr.ok ? 'rgba(255,255,255,.2)' : 'rgba(226,71,47,.3)'; g.fill(geo[dr.target].path, 'evenodd'); outline(g, dr.target, dr.ok ? '#ffe9a6' : '#ff6a4d', 4); }
  }
  if (UIS.power && UIS.hover >= 0) outline(g, UIS.hover, '#f2b632', 4);
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  g.textAlign = 'center'; g.textBaseline = 'middle';

  // efektler (alt)
  for (const e of G.fx) {
    const p = e.t / e.dur, x = w2sx(e.x), y = w2sy(e.y);
    if (e.k === 'ring') { g.globalAlpha = 1 - p; g.strokeStyle = e.col; g.lineWidth = 5 * (1 - p) + 1; g.beginPath(); g.arc(x, y, 12 + p * 46, 0, 7); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 8 + p * 34, 0, 7); g.stroke(); g.globalAlpha = 1; }
    else if (e.k === 'boom') { g.globalAlpha = 1 - p; g.fillStyle = '#ffd35c'; g.beginPath(); g.arc(x, y, 10 + p * 34, 0, 7); g.fill(); g.fillStyle = '#e2472f'; g.beginPath(); g.arc(x, y, 6 + p * 20, 0, 7); g.fill(); g.globalAlpha = 1; }
  }

  // sürükleme okları
  if (dr && dr.moved) {
    let tot = 0, tx = dr.x, ty = dr.y;
    if (dr.target >= 0) { const L = G.lab[dr.target]; tx = w2sx(L.x); ty = w2sy(L.y) - ballR(dr.target) * 0.2; }
    for (const i of dr.src) { if (i === dr.target) continue; const L = G.lab[i]; arrow(g, w2sx(L.x), w2sy(L.y), tx, ty, dr.target >= 0 && !dr.ok ? '#ff6a4d' : PAPER); tot += Math.floor(G.troops[i] * UIS.ratio); }
    if (tot > 0) label(g, (dr.target >= 0 && !dr.ok) ? '✕' : String(tot), dr.x, dr.y - 34, 20, dr.target >= 0 && !dr.ok ? '#ff8f78' : '#ffe9a6');
  }

  // yürüyen birlikler
  const ur = Math.max(4.5, Math.min(11, 13 * s)), lane = Math.min(9, 7 / s), spriteU = ur >= 6.2;
  for (const u of G.units) {
    if (u.t < 0) continue;
    const p = u.t / u.dur; let wx = u.ax + u.dx * p + u.nx * u.side * lane; const wy = u.ay + u.dy * p + u.ny * u.side * lane;
    if (wx < 0) wx += MW; else if (wx >= MW) wx -= MW;
    const x = w2sx(wx), y0 = w2sy(wy);
    if (x < -20 || x > VW + 20 || y0 < -20 || y0 > VH + 20) continue;
    const seaLeg = G.seaL.has(lk(u.path[u.seg], u.path[u.seg + 1]));
    const y = y0 - (seaLeg ? Math.sin(T * 5 + u.ph) * ur * 0.12 : Math.abs(Math.sin(T * 9 + u.ph)) * ur * 0.5);
    if (spriteU) {
      if (seaLeg) { g.fillStyle = '#7a4e2b'; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y + ur * 0.75, ur * 1.25, ur * 0.6, 0, 0, Math.PI); g.closePath(); g.fill(); g.stroke(); }
      blitBall(g, sheetA, u.f, x, y, ur);
    } else { g.fillStyle = CN[u.f].col; g.strokeStyle = INK; g.lineWidth = 1.3; g.beginPath(); g.arc(x, y, ur, 0, 7); g.fill(); g.stroke(); }
  }

  // ülke topları
  const showNames = s >= 0.62 && G.mode !== 'attract';
  for (const i of G.members) {
    const L = G.lab[i]; let x = w2sx(L.x); const y = w2sy(L.y);
    if (x < -50 || x > VW + 50 || y < -50 || y > VH + 60) continue;
    const o = G.owner[i], r = ballR(i), mine = o === pl;
    if (G.hit[i] > 0) x += Math.sin(G.hit[i] * 70) * 2.2;
    if (G.shield[i] > 0) { g.fillStyle = 'rgba(120,200,255,.28)'; g.strokeStyle = '#bfe6ff'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r + 6 + Math.sin(T * 4) * 1.2, 0, 7); g.fill(); g.stroke(); }
    if (i === UIS.sel && G.mode === 'play') { g.strokeStyle = '#fff'; g.lineWidth = 3; g.setLineDash([6, 5]); g.lineDashOffset = -T * 22; g.beginPath(); g.arc(x, y, r + 5, 0, 7); g.stroke(); g.setLineDash([]); }
    if (r < 8.6) { g.fillStyle = CN[o].col; g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, r * 0.8, 0, 7); g.fill(); g.stroke(); if (mine) { g.strokeStyle = PAPER; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r * 0.8 + 2.4, 0, 7); g.stroke(); } }
    else blitBall(g, (G.mood[i] > 0 || G.hit[i] > 0) ? sheetA : sheet, o, x, y - (G.mood[i] > 0 ? Math.abs(Math.sin(G.mood[i] * 9)) * r * 0.18 : 0), r);
    if (G.level[i] > 1 && r >= 8.6) { const n = G.level[i] - 1; for (let k = 0; k < n; k++) { g.fillStyle = '#f2b632'; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.arc(x + (k - (n - 1) / 2) * 8, y - r - 5, 3.2, 0, 7); g.fill(); g.stroke(); } }
    if (pl >= 0 && o !== pl && inTruce(pl, o) && r >= 8.6) { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.rect(x + r * 0.55, y - r - 6, 9, 6.5); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x + r * 0.55, y - r - 6); g.lineTo(x + r * 0.55, y - r + 6); g.stroke(); }
    if (G.mode !== 'pick' && (r >= 10.5 || mine)) label(g, String(Math.floor(G.troops[i])), x, y + r + Math.max(7, r * 0.42), Math.max(10.5, Math.min(17, r * 0.78)), mine ? '#ffe9a6' : '#fff');
    if (showNames && r >= 13.5) { g.font = '800 11px Nunito,sans-serif'; g.lineWidth = 3; g.strokeStyle = 'rgba(20,17,13,.8)'; const ny = y - r - (G.level[i] > 1 ? 15 : 9); g.strokeText(CN[i].n, x, ny); g.fillStyle = PAPER; g.fillText(CN[i].n, x, ny); }
  }

  // efektler (üst)
  for (const e of G.fx) {
    const p = e.t / e.dur;
    if (e.k === 'text') { g.globalAlpha = 1 - p * p; label(g, e.txt, w2sx(e.x), w2sy(e.y) - 22 - p * 30, 18, e.col); g.globalAlpha = 1; }
    else if (e.k === 'plane') {
      const wx = e.ax + (e.x - e.ax) * p, wy = e.ay + (e.y - e.ay) * p - Math.sin(p * Math.PI) * 60;
      const x = w2sx(wx), y = w2sy(wy), ang = Math.atan2((e.y - e.ay) - Math.cos(p * Math.PI) * 60 * Math.PI, e.x - e.ax), k = Math.max(0.8, Math.min(1.6, s * 2.2));
      g.save(); g.translate(x, y); g.rotate(ang); g.scale(k, k);
      g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 2; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(14, 0); g.lineTo(2, -3); g.lineTo(-3, -13); g.lineTo(-7, -13); g.lineTo(-5, -3); g.lineTo(-11, -2.5); g.lineTo(-14, -7); g.lineTo(-16, -7); g.lineTo(-14.5, 0);
      g.lineTo(-16, 7); g.lineTo(-14, 7); g.lineTo(-11, 2.5); g.lineTo(-5, 3); g.lineTo(-7, 13); g.lineTo(-3, 13); g.lineTo(2, 3); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = e.col; g.beginPath(); g.arc(-1, 0, 2.6, 0, 7); g.fill(); g.stroke();
      g.restore();
    }
  }
}
