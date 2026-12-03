'use strict';
/* Topyekûn — çizim (v1.1: ayrı harita katmanı, parça boyama, LOD, sprite yazılar) */
const cv = document.getElementById('cv'), cx = cv.getContext('2d');
const mapCv = document.getElementById('mapcv'), mx = mapCv.getContext('2d', { alpha: false });
const hx = document.createElement('canvas').getContext('2d');
let VW = 0, VH = 0, DPR = 1, MDPR = 1, QL = 0, OX = 0, OY = 0, lastMapAt = 0, lastPatchAt = 0, camMovedAt = 0, mapTf = '';
const OS = 0.15; // harita katmanı ekrandan %15 taşar: küçük kaydırmalarda yeniden boyama gerekmez
const QD = [2, 1.5, 1.15], QM = [1.5, 1.25, 1];
let camPadB = 0; // alt panel kadar fazladan aşağı kaydırma payı (ülke seçimi ekranı)
const cam = { x: MW / 2, y: MH / 2, s: 0.1 }, cc = { x: -1, y: -1, s: -1 }, pc = { x: -1, y: -1, s: -1 };
const INK = '#14110d', DECOR_D = '#132b3b', PAPER = '#f6ebcf';
const THEMES = {
  okyanus: { n: 'Okyanus', sea: '#16364d', decor: '#2b495d', shadow: '#0c2130', grid: 'rgba(255,255,255,.05)', link: 'rgba(246,235,207,.34)', coast: 'rgba(150,205,240,.17)' },
  gece: { n: 'Gece', sea: '#080c18', decor: '#182033', shadow: '#020308', grid: 'rgba(120,180,255,.08)', link: 'rgba(160,200,255,.4)', coast: 'rgba(80,140,255,.2)' },
  kagit: { n: 'Kâğıt', sea: '#d8c8a2', decor: '#bfae89', shadow: '#84745a', grid: 'rgba(20,17,13,.09)', link: 'rgba(20,17,13,.45)', coast: 'rgba(255,252,240,.5)' }
};
let SEA = '#16364d', DECOR = '#2b495d', SHADOW = '#0c2130', GRIDC = THEMES.okyanus.grid, LINKC = THEMES.okyanus.link, COASTC = THEMES.okyanus.coast;
function setTheme(id) {
  const t = THEMES[id] || THEMES.okyanus; SEA = t.sea; DECOR = t.decor; SHADOW = t.shadow; GRIDC = t.grid; LINKC = t.link; COASTC = t.coast;
  document.documentElement.style.setProperty('--sea', t.sea); document.body.style.background = t.sea; mapDirty = true; cc.s = -1;
}
const FD = '"Paytone One",Nunito,sans-serif';
const UIS = { sel: -1, pick: -1, drag: null, power: null, ratio: 0.5, hover: -1 };

/* ---- geometri: tam çözünürlük + iki sade seviye (ızgaraya oturtma, ortak sınırlar su geçirmez kalır) ---- */
const LOD_TOL = [0, 3, 8];
function mkPath(rings, p, tol) {
  let n = 0;
  for (const r of rings) {
    if (!tol) { p.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) p.lineTo(r[i], r[i + 1]); p.closePath(); n++; continue; }
    const o = []; let lx = NaN, ly = NaN;
    for (let i = 0; i < r.length; i += 2) { const x = Math.round(r[i] / tol) * tol, y = Math.round(r[i + 1] / tol) * tol; if (x !== lx || y !== ly) { o.push(x, y); lx = x; ly = y; } }
    if (o.length >= 4 && o[0] === o[o.length - 2] && o[1] === o[o.length - 1]) o.length -= 2;
    if (o.length < 6) continue;
    p.moveTo(o[0], o[1]); for (let i = 2; i < o.length; i += 2) p.lineTo(o[i], o[i + 1]); p.closePath(); n++;
  }
  return n;
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); return `rgb(${(n >> 16) * k | 0},${((n >> 8) & 255) * k | 0},${(n & 255) * k | 0})`; }
const geo = CN.map(c => {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const p = [];
  for (const tol of LOD_TOL) { const path = new Path2D(); let n = 0; for (const poly of c.g) n += mkPath(poly, path, tol); p.push(n ? path : p[0]); }
  for (const poly of c.g) { const r = poly[0]; for (let i = 0; i < r.length; i += 2) { if (r[i] < x0) x0 = r[i]; if (r[i] > x1) x1 = r[i]; if (r[i + 1] < y0) y0 = r[i + 1]; if (r[i + 1] > y1) y1 = r[i + 1]; } }
  c.dark = shade(c.col, 0.5);
  return { p, bb: [x0, y0, x1, y1] };
});
const decorP = LOD_TOL.map(tol => { const p = new Path2D(); mkPath(D.decor, p, tol); return p; });
// büyükten küçüğe çizim: iç içe ülkeler (Lesoto gibi) her zaman üstte kalır
const ORDER = [...Array(N).keys()].sort((a, b) => { const A = geo[a].bb, B = geo[b].bb; return (B[2] - B[0]) * (B[3] - B[1]) - (A[2] - A[0]) * (A[3] - A[1]); });
const landP = LOD_TOL.map(tol => { const p = new Path2D(); mkPath(D.decor, p, tol); for (const c of CN) for (const poly of c.g) mkPath(poly, p, tol); return p; });
const lodOf = s => s >= 0.5 ? 0 : s >= 0.2 ? 1 : 2;

/* ---- top sprite'ları (3 boy) ---- */
const SPR = 72, SR = 30, MIP = [72, 36, 18], flagsImg = new Image();
let sheetN = null, sheetA = null;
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
    const out = [c];
    for (let l = 1; l < MIP.length; l++) {
      const d = document.createElement('canvas'); d.width = c.width * MIP[l] / SPR; d.height = c.height * MIP[l] / SPR;
      const dg = d.getContext('2d'); dg.imageSmoothingQuality = 'high'; dg.drawImage(out[l - 1], 0, 0, d.width, d.height); out.push(d);
    }
    return out;
  };
  sheetN = mk(false); sheetA = mk(true);
}
let badgeCv = null, crownCv = null;
(function buildBadges() {
  const S = 32, c = document.createElement('canvas'); c.width = S * 3; c.height = S; const g = c.getContext('2d'), cols = ['#9aa9b5', '#e8843a', '#f2b632'];
  for (let k = 0; k < 3; k++) {
    const x = k * S + S / 2, y = S / 2;
    g.beginPath(); g.arc(x, y, 13.5, 0, 7); g.fillStyle = cols[k]; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.fillStyle = INK;
    if (k === 0) { g.fillRect(x - 7, y - 3, 14, 9); g.fillRect(x - 7, y - 7.5, 3.6, 5); g.fillRect(x - 1.8, y - 7.5, 3.6, 5); g.fillRect(x + 3.4, y - 7.5, 3.6, 5); }
    else if (k === 1) { g.beginPath(); g.moveTo(x - 8, y + 6); g.lineTo(x - 8, y - 1); g.lineTo(x - 3, y - 5); g.lineTo(x - 3, y - 1); g.lineTo(x + 2, y - 5); g.lineTo(x + 2, y - 1); g.lineTo(x + 4, y - 1); g.lineTo(x + 4, y - 8); g.lineTo(x + 8, y - 8); g.lineTo(x + 8, y + 6); g.closePath(); g.fill(); }
    else { g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.lineWidth = 2.6; g.stroke(); g.fillRect(x - 1.3, y - 4, 2.6, 8); }
  }
  badgeCv = c;
  const k = document.createElement('canvas'); k.width = 44; k.height = 32; const h = k.getContext('2d');
  h.beginPath(); h.moveTo(5, 28); h.lineTo(5, 9); h.lineTo(14, 18); h.lineTo(22, 5); h.lineTo(30, 18); h.lineTo(39, 9); h.lineTo(39, 28); h.closePath();
  h.fillStyle = '#f2b632'; h.fill(); h.lineWidth = 3.5; h.lineJoin = 'round'; h.strokeStyle = INK; h.stroke();
  crownCv = k;
})();
/* ---- aksesuarlar: oyuncunun topuna çizilir, yıldızlarla açılır ---- */
const ACCS = [
  { id: 'yok', n: 'Sade', need: 0 }, { id: 'kask', n: 'Kask', need: 0 }, { id: 'gozluk', n: 'Güneş gözlüğü', need: 2 },
  { id: 'korsan', n: 'Korsan bandı', need: 4 }, { id: 'bandana', n: 'Bandana', need: 7 }, { id: 'altin', n: 'Altın kask', need: 10 }
];
function drawAcc(g, id, x, y, R) {
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = R * 0.1;
  if (id === 'kask' || id === 'altin') {
    g.beginPath(); g.arc(x, y, R + 1, Math.PI * 1.12, Math.PI * 1.88); g.lineTo(x + R * 1.04, y - R * 0.4); g.lineTo(x - R * 1.04, y - R * 0.4); g.closePath();
    g.fillStyle = id === 'altin' ? '#f2b632' : '#5d7a43'; g.fill(); g.stroke();
    g.fillStyle = id === 'altin' ? '#fff3c4' : '#f2b632'; g.beginPath(); g.arc(x, y - R * 0.7, R * 0.11, 0, 7); g.fill();
  } else if (id === 'gozluk') {
    g.fillStyle = INK;
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * R * 0.34, y - R * 0.12, R * 0.29, R * 0.23, 0, 0, 7); g.fill(); }
    g.beginPath(); g.moveTo(x - R * 0.1, y - R * 0.16); g.lineTo(x + R * 0.1, y - R * 0.16); g.moveTo(x - R * 0.62, y - R * 0.18); g.lineTo(x - R * 0.95, y - R * 0.3); g.moveTo(x + R * 0.62, y - R * 0.18); g.lineTo(x + R * 0.95, y - R * 0.3); g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = R * 0.06; g.beginPath(); g.moveTo(x - R * 0.46, y - R * 0.2); g.lineTo(x - R * 0.36, y - R * 0.26); g.moveTo(x + R * 0.22, y - R * 0.2); g.lineTo(x + R * 0.32, y - R * 0.26); g.stroke();
  } else if (id === 'korsan') {
    g.beginPath(); g.moveTo(x - R * 0.9, y - R * 0.5); g.lineTo(x + R * 0.97, y - R * 0.2); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.ellipse(x + R * 0.33, y - R * 0.12, R * 0.27, R * 0.3, 0, 0, 7); g.fill();
  } else if (id === 'bandana') {
    g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
    g.fillStyle = '#e2472f'; g.fillRect(x - R, y - R * 0.78, 2 * R, R * 0.32);
    g.beginPath(); g.moveTo(x - R, y - R * 0.78); g.lineTo(x + R, y - R * 0.78); g.moveTo(x - R, y - R * 0.46); g.lineTo(x + R, y - R * 0.46); g.lineWidth = R * 0.08; g.stroke();
    g.fillStyle = '#fff'; for (const k of [-0.5, 0, 0.5]) { g.beginPath(); g.arc(x + k * R, y - R * 0.62, R * 0.05, 0, 7); g.fill(); }
  }
  g.restore();
}
function zombify(f) {
  if (!sheetN) return;
  const col = f % D.cols, row = Math.floor(f / D.cols), x = col * SPR + SPR / 2, y = row * SPR + SPR / 2;
  for (const sh of [sheetN, sheetA]) {
    const g = sh[0].getContext('2d'); g.clearRect(col * SPR, row * SPR, SPR, SPR);
    g.beginPath(); g.arc(x, y, SR, 0, 7); g.fillStyle = '#7fa53a'; g.fill();
    g.fillStyle = '#5f8327'; for (const [dx, dy, r] of [[-12, 12, 7], [14, 6, 5], [2, -18, 6], [-17, -8, 4]]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); }
    g.lineWidth = 4; g.strokeStyle = INK; g.beginPath(); g.arc(x, y, SR, 0, 7); g.stroke();
    g.lineWidth = 4.5; g.lineCap = 'round';
    for (const s of [-1, 1]) { const ex = x + s * 10, ey = y - 4; g.beginPath(); g.moveTo(ex - 5, ey - 6); g.lineTo(ex + 5, ey + 6); g.moveTo(ex + 5, ey - 6); g.lineTo(ex - 5, ey + 6); g.stroke(); }
    g.lineWidth = 3.5; g.beginPath(); g.moveTo(x - 10, y + 14); g.lineTo(x - 4, y + 10); g.lineTo(x + 2, y + 14); g.lineTo(x + 9, y + 10); g.stroke();
    for (let l = 1; l < MIP.length; l++) { const S = MIP[l], P = MIP[l - 1], dg = sh[l].getContext('2d'); dg.clearRect(col * S, row * S, S, S); dg.drawImage(sh[l - 1], col * P, row * P, P, P, col * S, row * S, S, S); }
  }
}
function applyAcc(f, id) {
  if (!sheetN || !id || id === 'yok') return;
  const col = f % D.cols, row = Math.floor(f / D.cols);
  for (const sh of [sheetN, sheetA]) {
    drawAcc(sh[0].getContext('2d'), id, col * SPR + SPR / 2, row * SPR + SPR / 2, SR);
    for (let l = 1; l < MIP.length; l++) { const S = MIP[l], P = MIP[l - 1], dg = sh[l].getContext('2d'); dg.clearRect(col * S, row * S, S, S); dg.drawImage(sh[l - 1], col * P, row * P, P, P, col * S, row * S, S, S); }
  }
}
function blitBall(g, angry, f, x, y, r) {
  const need = r * 2.4 * DPR, l = need > 42 ? 0 : need > 21 ? 1 : 2, S = MIP[l], k = r * 1.2;
  g.drawImage((angry ? sheetA : sheetN)[l], (f % D.cols) * S, Math.floor(f / D.cols) * S, S, S, x - k, y - k, 2 * k, 2 * k);
}

/* ---- sayı ve isim sprite'ları: her karede strokeText yerine drawImage ---- */
const NUM_SIZES = [11, 14, 17], NUM_COLS = ['#ffffff', '#ffe9a6', '#ff8f78'];
let numAtlas = null; const nameCache = new Map();
function buildText() {
  numAtlas = []; nameCache.clear();
  for (const size of NUM_SIZES) for (const col of NUM_COLS) {
    const pad = Math.ceil(size * 0.3), h = Math.ceil(size * 1.5), c = document.createElement('canvas'), g = c.getContext('2d');
    g.font = `${size}px ${FD}`; const w = [], x = []; let tot = 0;
    for (let d = 0; d < 10; d++) { w[d] = Math.ceil(g.measureText(String(d)).width); x[d] = tot; tot += w[d] + pad * 2 + 1; }
    c.width = Math.ceil(tot * DPR); c.height = Math.ceil(h * DPR);
    g.setTransform(DPR, 0, 0, DPR, 0, 0); g.font = `${size}px ${FD}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = Math.max(2.5, size * 0.28); g.strokeStyle = INK; g.fillStyle = col;
    for (let d = 0; d < 10; d++) { g.strokeText(String(d), x[d] + pad, h / 2); g.fillText(String(d), x[d] + pad, h / 2); }
    numAtlas.push({ c, w, x, pad, h });
  }
}
function drawNum(g, n, x, y, si, ci) {
  const A = numAtlas[si * NUM_COLS.length + ci], s = String(n); let tw = 0;
  for (let i = 0; i < s.length; i++) tw += A.w[s.charCodeAt(i) - 48];
  let px = x - tw / 2;
  for (let i = 0; i < s.length; i++) {
    const d = s.charCodeAt(i) - 48, cw = A.w[d] + A.pad * 2;
    g.drawImage(A.c, Math.round(A.x[d] * DPR), 0, Math.round(cw * DPR), A.c.height, px - A.pad, y - A.h / 2, cw, A.h);
    px += A.w[d];
  }
}
function nameSprite(i) {
  let e = nameCache.get(i); if (e) return e;
  const c = document.createElement('canvas'), g = c.getContext('2d'), f = '800 11px Nunito,sans-serif';
  g.font = f; const w = Math.ceil(g.measureText(CN[i].n).width) + 8, h = 18;
  c.width = Math.ceil(w * DPR); c.height = Math.ceil(h * DPR);
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = 3; g.strokeStyle = 'rgba(20,17,13,.8)'; g.strokeText(CN[i].n, w / 2, h / 2); g.fillStyle = PAPER; g.fillText(CN[i].n, w / 2, h / 2);
  e = { c, w, h }; nameCache.set(i, e); return e;
}

/* ---- kamera ---- */
function resize() {
  VW = window.innerWidth; VH = window.innerHeight;
  const dp = window.devicePixelRatio || 1, nd = Math.min(dp, QD[QL]);
  MDPR = Math.min(dp, QM[QL]);
  cv.width = Math.round(VW * nd); cv.height = Math.round(VH * nd);
  OX = Math.round(VW * OS); OY = Math.round(VH * OS);
  mapCv.width = Math.round((VW + 2 * OX) * MDPR); mapCv.height = Math.round((VH + 2 * OY) * MDPR);
  mapCv.style.width = (VW + 2 * OX) + 'px'; mapCv.style.height = (VH + 2 * OY) + 'px'; mapCv.style.left = -OX + 'px'; mapCv.style.top = -OY + 'px';
  if (nd !== DPR || !numAtlas) { DPR = nd; buildText(); }
  if (G.map) clampCam();
  mapDirty = true; cc.s = -1;
}
const w2sx = x => (x - cam.x) * cam.s + VW / 2, w2sy = y => (y - cam.y) * cam.s + VH / 2;
const s2wx = x => (x - VW / 2) / cam.s + cam.x, s2wy = y => (y - VH / 2) / cam.s + cam.y;
function minScale() { const v = G.map.view; return Math.min(VW / (v[2] - v[0]), VH / (v[3] - v[1])) * 0.92; }
function clampCam() {
  const v = G.map.view, smin = minScale();
  cam.s = Math.max(smin, Math.min(1.9, cam.s));
  const hw = VW / 2 / cam.s, hh = VH / 2 / cam.s, mw = (v[2] - v[0]) / 2, mh = (v[3] - v[1]) / 2, cxm = (v[0] + v[2]) / 2, cym = (v[1] + v[3]) / 2;
  const rx = Math.max(0, mw - hw * 0.6), ry = Math.max(0, mh - hh * 0.6);
  cam.x = Math.max(cxm - rx, Math.min(cxm + rx, cam.x)); cam.y = Math.max(cym - ry, Math.min(cym + ry + camPadB / cam.s, cam.y));
}
function fitRect(x0, y0, x1, y1, pad, top, bottom) {
  const ah = Math.max(80, VH - (top || 0) - (bottom || 0));
  cam.s = Math.min(VW / (x1 - x0 + pad * 2), ah / (y1 - y0 + pad * 2));
  cam.x = (x0 + x1) / 2; cam.y = (y0 + y1) / 2 + ((bottom || 0) - (top || 0)) / 2 / cam.s;
  clampCam(); cc.s = -1; // sıçrama: eski katmanı germek yerine hemen yeniden boya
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
    if (hx.isPointInPath(geo[i].p[0], wx, wy, 'evenodd')) return i;
  }
  return -1;
}

/* ---- harita katmanı: tam boyama + el değiştiren ülkeyi tek başına boyama ---- */
function worldTf(g, d) { g.setTransform(d * cam.s, 0, 0, d * cam.s, d * (VW / 2 - cam.x * cam.s), d * (VH / 2 - cam.y * cam.s)); }
function mapTfm(g) { const d = MDPR, s = cam.s; g.setTransform(d * s, 0, 0, d * s, d * (VW / 2 + OX - cam.x * s), d * (VH / 2 + OY - cam.y * s)); }
function renderMap(now) {
  const g = mx, s = cam.s, lw = 1 / s, L = lodOf(s), ex = Math.min(6, 4.5 * lw + 1);
  const X0 = s2wx(-OX), X1 = s2wx(VW + OX), Y0 = s2wy(-OY), Y1 = s2wy(VH + OY);
  mapTfm(g);
  g.fillStyle = SEA; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  g.strokeStyle = GRIDC; g.lineWidth = lw; g.beginPath();
  const GS = MW / 36;
  for (let x = Math.floor(X0 / GS) * GS; x < X1; x += GS) { g.moveTo(x, Y0); g.lineTo(x, Y1); }
  for (let y = Math.floor(Y0 / GS) * GS; y < Y1; y += GS) { g.moveTo(X0, y); g.lineTo(X1, y); }
  g.stroke();
  const vis = [], m = 5 * lw;
  for (const i of ORDER) { const b = geo[i].bb; if (b[2] + m >= X0 && b[0] - m <= X1 && b[3] + m + ex >= Y0 && b[1] - m <= Y1) vis.push(i); }
  const dp = decorP[L];
  g.lineJoin = 'round'; g.strokeStyle = COASTC; g.lineWidth = 13 * lw; g.stroke(landP[2]); // kıyı ışığı: sığ su hissi
  g.save(); g.translate(0, ex); g.fillStyle = SHADOW; g.fill(landP[L]); g.restore();
  g.fillStyle = DECOR; g.fill(dp);
  for (const i of vis) { const o = G.owner[i]; g.fillStyle = o < 0 ? DECOR : G.fcol[o]; g.fill(geo[i].p[L], 'evenodd'); }
  g.lineJoin = 'bevel';
  g.strokeStyle = 'rgba(12,24,33,.55)'; g.lineWidth = lw; g.stroke(dp);
  const pl = G.player;
  if (pl >= 0) { g.strokeStyle = PAPER; g.lineWidth = 4.2 * lw; for (const i of vis) if (G.owner[i] === pl) g.stroke(geo[i].p[L]); }
  g.strokeStyle = INK; g.lineWidth = 1.25 * lw;
  for (const i of vis) { g.globalAlpha = G.owner[i] < 0 ? 0.35 : 1; g.stroke(geo[i].p[L]); }
  g.globalAlpha = 1;
  cc.x = cam.x; cc.y = cam.y; cc.s = cam.s; mapDirty = false; dirtyC.length = 0; lastMapAt = now;
}
// sahibi değişen tek ülke: bütün haritayı değil yalnızca o çokgeni boya
function repaint(c) {
  const g = mx, L = lodOf(cam.s), lw = 1 / cam.s, o = G.owner[c], pl = G.player, ink = [c];
  mapTfm(g); g.lineJoin = 'bevel';
  g.fillStyle = G.fcol[o]; g.fill(geo[c].p[L], 'evenodd');
  if (pl >= 0) {
    g.strokeStyle = PAPER; g.lineWidth = 4.2 * lw;
    if (o === pl) g.stroke(geo[c].p[L]);
    for (const n of CN[c].nb) if (G.owner[n] === pl && n !== c) { g.stroke(geo[n].p[L]); ink.push(n); }
  }
  g.strokeStyle = INK; g.lineWidth = 1.25 * lw;
  for (const i of ink) g.stroke(geo[i].p[L]);
}
function updateMap(now) {
  if (pc.x !== cam.x || pc.y !== cam.y || pc.s !== cam.s) { camMovedAt = now; pc.x = cam.x; pc.y = cam.y; pc.s = cam.s; }
  const moved = cc.x !== cam.x || cc.y !== cam.y || cc.s !== cam.s;
  if (!moved) {
    if (mapDirty) renderMap(now);
    else if (dirtyC.length && now - lastPatchAt > 130 + QL * 120) { for (const c of dirtyC) repaint(c); dirtyC.length = 0; lastPatchAt = now; } // toplu: katman saniyede en çok ~8 kez kirlenir
  } else if (cc.s < 0 || now - camMovedAt > 90) renderMap(now);
  else {
    // hareket sürerken: yalnızca önbellek ekranı kaplamıyorsa ya da fazla büyütüldüyse yeniden boya
    const k = cam.s / cc.s, hw = VW / 2 / cam.s, hh = VH / 2 / cam.s, cw = (VW / 2 + OX) / cc.s, ch = (VH / 2 + OY) / cc.s;
    const exposed = cam.x - hw < cc.x - cw || cam.x + hw > cc.x + cw || cam.y - hh < cc.y - ch || cam.y + hh > cc.y + ch;
    if ((exposed && now - lastMapAt > 200) || (k > 1.9 && now - lastMapAt > 320)) renderMap(now);
  }
  // kamera hareket ederken haritayı yeniden çizmek yerine katmanı kaydır/ölçekle (GPU)
  let tf = '';
  if (cc.x !== cam.x || cc.y !== cam.y || cc.s !== cam.s) {
    const k = cam.s / cc.s, tx = (VW / 2 + OX) * (1 - k) + (cc.x - cam.x) * cam.s, ty = (VH / 2 + OY) * (1 - k) + (cc.y - cam.y) * cam.s;
    tf = `translate(${tx.toFixed(2)}px,${ty.toFixed(2)}px) scale(${k.toFixed(5)})`;
  }
  if (tf !== mapTf) { mapTf = tf; mapCv.style.transform = tf || 'none'; }
}

/* ---- kare ---- */
function label(g, txt, x, y, size, fill) {
  g.font = `${size}px ${FD}`; g.lineWidth = Math.max(2.5, size * 0.28); g.strokeStyle = INK; g.lineJoin = 'round';
  g.strokeText(txt, x, y); g.fillStyle = fill; g.fillText(txt, x, y);
}
function outline(g, i, col, w, L) { g.strokeStyle = col; g.lineWidth = w / cam.s; g.stroke(geo[i].p[L]); }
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
  const g = cx;
  if (G.map) updateMap(now);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  if (!sheetN || !G.map) return;
  const s = cam.s, pl = G.player, T = now / 1000, dr = UIS.drag, L = lodOf(s);

  // deniz yolları + vurgular (dünya uzayı)
  worldTf(g, DPR); g.lineJoin = 'round';
  if (G.seaL.size) {
    const lw = 1 / s, X0 = s2wx(0), X1 = s2wx(VW), Y0 = s2wy(0), Y1 = s2wy(VH);
    g.setLineDash([7 * lw, 6 * lw]); g.strokeStyle = G.wx && G.wx.k === 'firtina' ? 'rgba(226,71,47,.5)' : LINKC; g.lineWidth = 1.6 * lw; g.beginPath();
    for (const k of G.seaL) {
      const a = G.lab[Math.floor(k / 1000)], b = G.lab[k % 1000]; let dx = b.x - a.x;
      if (Math.abs(dx) > MW / 2) { dx += dx > 0 ? -MW : MW; g.moveTo(a.x, a.y); g.lineTo(a.x + dx, b.y); g.moveTo(b.x - dx, a.y); g.lineTo(b.x, b.y); }
      else { if (Math.max(a.x, b.x) < X0 || Math.min(a.x, b.x) > X1 || Math.max(a.y, b.y) < Y0 || Math.min(a.y, b.y) > Y1) continue; g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); }
    }
    g.stroke(); g.setLineDash([]);
  }
  for (const e of G.fx) if (e.k === 'flash') { g.fillStyle = `rgba(255,255,255,${(0.6 * (1 - e.t / e.dur)).toFixed(3)})`; g.fill(geo[e.c].p[L], 'evenodd'); }
  if (G.mode === 'pick' && UIS.pick >= 0) { g.fillStyle = 'rgba(255,255,255,.22)'; g.fill(geo[UIS.pick].p[L], 'evenodd'); outline(g, UIS.pick, '#fff', 4, L); }
  if (UIS.sel >= 0 && G.mode === 'play') outline(g, UIS.sel, '#fff', 3.5, L);
  if (dr && dr.moved) {
    for (const i of dr.src) outline(g, i, '#fff', 3.5, L);
    if (dr.target >= 0) { g.fillStyle = dr.ok ? 'rgba(255,255,255,.2)' : 'rgba(226,71,47,.3)'; g.fill(geo[dr.target].p[L], 'evenodd'); outline(g, dr.target, dr.ok ? '#ffe9a6' : '#ff6a4d', 4, L); }
  }
  if (UIS.power && UIS.hover >= 0) outline(g, UIS.hover, '#f2b632', 4, L);
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  g.textAlign = 'center'; g.textBaseline = 'middle';

  // efektler (alt)
  for (const e of G.fx) {
    const p = e.t / e.dur, x = w2sx(e.x), y = w2sy(e.y);
    if (e.k === 'ring') { g.globalAlpha = 1 - p; g.strokeStyle = e.col; g.lineWidth = 5 * (1 - p) + 1; g.beginPath(); g.arc(x, y, 12 + p * 46, 0, 7); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 8 + p * 34, 0, 7); g.stroke(); g.globalAlpha = 1; }
    else if (e.k === 'shot') { g.globalAlpha = 1 - p; g.strokeStyle = '#fff3c4'; g.lineWidth = 3; g.lineCap = 'round'; const x2 = w2sx(e.x2), y2 = w2sy(e.y2); g.beginPath(); g.moveTo(x + (x2 - x) * p * 0.6, y + (y2 - y) * p * 0.6); g.lineTo(x2, y2); g.stroke(); g.fillStyle = '#ffd35c'; g.beginPath(); g.arc(x2, y2, 3 + p * 6, 0, 7); g.fill(); g.globalAlpha = 1; }
    else if (e.k === 'spark') { const q = 4 + p * 9; g.globalAlpha = 1 - p; g.strokeStyle = '#ffe9a6'; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - q, y - q); g.lineTo(x + q, y + q); g.moveTo(x + q, y - q); g.lineTo(x - q, y + q); g.moveTo(x, y - q * 1.35); g.lineTo(x, y + q * 1.35); g.stroke(); g.globalAlpha = 1; }
    else if (e.k === 'boom') { g.globalAlpha = 1 - p; g.fillStyle = '#ffd35c'; g.beginPath(); g.arc(x, y, 10 + p * 34, 0, 7); g.fill(); g.fillStyle = '#e2472f'; g.beginPath(); g.arc(x, y, 6 + p * 20, 0, 7); g.fill(); g.globalAlpha = 1; }
  }

  // sürükleme okları
  if (dr && dr.moved) {
    let tot = 0, tx = dr.x, ty = dr.y;
    if (dr.target >= 0) { const P = G.lab[dr.target]; tx = w2sx(P.x); ty = w2sy(P.y) - ballR(dr.target) * 0.2; }
    for (const i of dr.src) { if (i === dr.target) continue; const P = G.lab[i]; arrow(g, w2sx(P.x), w2sy(P.y), tx, ty, dr.target >= 0 && !dr.ok ? '#ff6a4d' : PAPER); tot += Math.max(0, Math.min(Math.floor(G.troops[i] * UIS.ratio), G.res > 0 ? Math.floor(G.troops[i] - capOf(i) * G.res) : 1e9)); }
    if (tot > 0) label(g, (dr.target >= 0 && !dr.ok) ? '✕' : String(tot), dr.x, dr.y - 34, 20, dr.target >= 0 && !dr.ok ? '#ff8f78' : '#ffe9a6');
  }

  // yürüyen birlikler
  const ur = Math.max(4.5, Math.min(11, 13 * s)), lane = Math.min(9, 7 / s), boats = ur >= 6.2, thin = G.units.length > 260; // uzak görünümde çok kalabalıksa birliklerin yarısı çizilir
  for (const u of G.units) {
    if (u.t < 0) continue;
    const p = u.t / u.dur; let wx = u.ax + u.dx * p + u.nx * u.side * lane; const wy = u.ay + u.dy * p + u.ny * u.side * lane;
    if (wx < 0) wx += MW; else if (wx >= MW) wx -= MW;
    const x = w2sx(wx), y0 = w2sy(wy);
    if (x < -20 || x > VW + 20 || y0 < -20 || y0 > VH + 20) continue;
    if (!boats) { if (thin && u.ph > 3) continue; blitBall(g, true, u.f, x, y0 - Math.abs(Math.sin(T * 9 + u.ph)) * ur * 0.5, ur); continue; }
    const seaLeg = G.seaL.has(lk(u.path[u.seg], u.path[u.seg + 1]));
    const y = y0 - (seaLeg ? Math.sin(T * 5 + u.ph) * ur * 0.12 : Math.abs(Math.sin(T * 9 + u.ph)) * ur * 0.5);
    if (seaLeg) { g.fillStyle = '#7a4e2b'; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y + ur * 0.75, ur * 1.25, ur * 0.6, 0, 0, Math.PI); g.closePath(); g.fill(); g.stroke(); }
    blitBall(g, true, u.f, x, y, ur);
  }

  // ülke topları
  const showNames = s >= 0.62 && G.mode !== 'attract', nums = G.mode !== 'pick';
  for (const i of G.members) {
    const P = G.lab[i]; let x = w2sx(P.x); const y = w2sy(P.y);
    const o = G.owner[i], mine = o === pl, thr = mine && G.threat[i] > 0.5;
    if (thr && (x < 0 || x > VW || y < 0 || y > VH)) {
      // ekran dışındaki saldırı: kenarda kırmızı ok
      const ex = Math.max(22, Math.min(VW - 22, x)), ey = Math.max(74, Math.min(VH - 96, y)), an = Math.atan2(y - ey, x - ex), q = 11 + Math.sin(T * 9) * 2;
      g.save(); g.translate(ex, ey); g.rotate(an); g.fillStyle = '#e2472f'; g.strokeStyle = INK; g.lineWidth = 2.5; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(q, 0); g.lineTo(-q * 0.7, -q * 0.8); g.lineTo(-q * 0.3, 0); g.lineTo(-q * 0.7, q * 0.8); g.closePath(); g.fill(); g.stroke(); g.restore();
    }
    if (x < -50 || x > VW + 50 || y < -50 || y > VH + 60) continue;
    const r = ballR(i), big = r >= 8.6;
    if (thr) { g.strokeStyle = '#ff5a3c'; g.lineWidth = 3; g.globalAlpha = 0.55 + Math.sin(T * 10) * 0.35; g.beginPath(); g.arc(x, y, r + 7 + Math.sin(T * 10) * 2, 0, 7); g.stroke(); g.globalAlpha = 1; drawNum(g, Math.ceil(G.threat[i]), x, y - r - 13, 1, 2); }
    if (G.hit[i] > 0) x += Math.sin(G.hit[i] * 70) * 2.2;
    if (G.shield[i] > 0) { g.fillStyle = 'rgba(120,200,255,.28)'; g.strokeStyle = '#bfe6ff'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r + 6 + Math.sin(T * 4) * 1.2, 0, 7); g.fill(); g.stroke(); }
    if (i === UIS.sel && G.mode === 'play') { g.strokeStyle = '#fff'; g.lineWidth = 3; g.setLineDash([6, 5]); g.lineDashOffset = -T * 22; g.beginPath(); g.arc(x, y, r + 5, 0, 7); g.stroke(); g.setLineDash([]); }
    if (!big) { blitBall(g, false, o, x, y, r * 0.85); if (mine) { g.strokeStyle = PAPER; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r * 0.85 + 2.4, 0, 7); g.stroke(); } }
    else blitBall(g, G.mood[i] > 0 || G.hit[i] > 0, o, x, y - (G.mood[i] > 0 ? Math.abs(Math.sin(G.mood[i] * 9)) * r * 0.18 : 0), r);
    const crown = big && o === i && G.fcount[o] > 1;
    if (crown) g.drawImage(crownCv, x - r * 0.42, y - r * 1.36, r * 0.84, r * 0.61);
    if (G.build[i] && big) { const bs = Math.max(11, r * 0.66); g.drawImage(badgeCv, (G.build[i] - 1) * 32, 0, 32, 32, x + r * 0.45, y + r * 0.25, bs, bs); }
    if (G.level[i] > 1 && big) { const n = G.level[i] - 1; for (let k = 0; k < n; k++) { g.fillStyle = '#f2b632'; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.arc(x + (k - (n - 1) / 2) * 8, y - r - (crown ? r * 0.4 + 5 : 5), 3.2, 0, 7); g.fill(); g.stroke(); } }
    if (pl >= 0 && o !== pl && big && inTruce(pl, o)) { g.fillStyle = G.teamOn || G.allies.has(o) ? '#6fb7e6' : '#fff'; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.rect(x + r * 0.55, y - r - 6, 9, 6.5); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x + r * 0.55, y - r - 6); g.lineTo(x + r * 0.55, y - r + 6); g.stroke(); }
    if (nums && (r >= 10.5 || mine)) { const fs = r * 0.78; drawNum(g, Math.floor(G.troops[i]), x, y + r + Math.max(7, r * 0.42), fs < 12.5 ? 0 : fs < 15.5 ? 1 : 2, mine ? 1 : 0); }
    if (showNames && r >= 13.5 && !thr) { const e = nameSprite(i); g.drawImage(e.c, x - e.w / 2, y - r - (G.level[i] > 1 ? 15 : 9) - (crown ? r * 0.36 : 0) - e.h / 2, e.w, e.h); }
  }

  // efektler (üst)
  for (const e of G.fx) {
    const p = e.t / e.dur;
    if (e.k === 'text') { g.globalAlpha = 1 - p * p; label(g, e.txt, w2sx(e.x), w2sy(e.y) - 22 - p * 30, 18, e.col); g.globalAlpha = 1; }
    else if (e.k === 'say') {
      const r = ballR(e.c); if (r < 9.5) continue;
      const P = G.lab[e.c], x = w2sx(P.x), yb = w2sy(P.y) - r - 5;
      if (x < 10 || x > VW - 10 || yb < 40 || yb > VH) continue;
      g.font = '800 12px Nunito,sans-serif'; if (!e.w) e.w = g.measureText(e.txt).width + 18;
      const w = e.w, h = 23, bx = x - w / 2, by = yb - h - 7 - Math.min(1, e.t * 5) * 4, q = 8;
      g.globalAlpha = Math.max(0, Math.min(1, e.t * 6, (e.dur - e.t) * 4)); g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 2; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(bx + q, by); g.lineTo(bx + w - q, by); g.quadraticCurveTo(bx + w, by, bx + w, by + q); g.lineTo(bx + w, by + h - q); g.quadraticCurveTo(bx + w, by + h, bx + w - q, by + h);
      g.lineTo(x + 6, by + h); g.lineTo(x, by + h + 7); g.lineTo(x - 4, by + h); g.lineTo(bx + q, by + h); g.quadraticCurveTo(bx, by + h, bx, by + h - q); g.lineTo(bx, by + q); g.quadraticCurveTo(bx, by, bx + q, by); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = INK; g.fillText(e.txt, x, by + h / 2 + 0.5); g.globalAlpha = 1;
    }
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
