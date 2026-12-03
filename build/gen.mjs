// Topyekûn — harita verisi + bayrak atlası üretici
import fs from 'fs';
import { createRequire } from 'module';
import * as topojson from 'topojson-client';
import * as tsimp from 'topojson-simplify';
import polylabel from 'polylabel';
import { geoArea } from 'd3-geo';
import sharp from 'sharp';
const require = createRequire(import.meta.url);
const isoC = require('i18n-iso-countries');
isoC.registerLocale(require('i18n-iso-countries/langs/tr.json'));
const OUT = process.argv[2] || '../web';
const W = 8000, LAT_TOP = 84, LAT_BOT = -58;
const rad = d => d * Math.PI / 180;
const mill = lat => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * rad(lat)));
const MT = mill(LAT_TOP), K = W / (2 * Math.PI);
const H = Math.round((MT - mill(LAT_BOT)) * K);
const proj = ([lon, lat]) => [
  Math.round((lon + 180) / 360 * W),
  Math.round((MT - mill(Math.max(LAT_BOT, Math.min(LAT_TOP, lat)))) * K)
];

const t110 = require('world-atlas/countries-110m.json');
let topo = require('world-atlas/countries-50m.json');
const roster = new Set(t110.objects.countries.geometries.map(g => g.id).filter(Boolean));
const geomsRaw = topo.objects.countries.geometries;
const nbRaw = topojson.neighbors(geomsRaw);

topo = tsimp.presimplify(topo);
topo = tsimp.simplify(topo, tsimp.quantile(topo, +(process.env.Q || 0.3)));
const feats = topojson.feature(topo, topo.objects.countries).features;

const NAME_FIX = {
  US: 'ABD', GB: 'Birleşik Krallık', CD: 'D. Kongo', CG: 'Kongo', CF: 'Orta Afrika', AE: 'BAE',
  DO: 'Dominik Cum.', BA: 'Bosna Hersek', CZ: 'Çekya', MK: 'K. Makedonya', KP: 'Kuzey Kore', KR: 'Güney Kore',
  TT: 'Trinidad', PG: 'Papua Yeni Gine', GQ: 'Ekvator Ginesi', SS: 'Güney Sudan', EH: 'Batı Sahra',
  FK: 'Falkland', TF: 'Fransız Güney Top.', NC: 'Yeni Kaledonya', BN: 'Brunei', LA: 'Laos', SY: 'Suriye',
  IR: 'İran', RU: 'Rusya', MD: 'Moldova', TZ: 'Tanzanya', VE: 'Venezuela', BO: 'Bolivya', VN: 'Vietnam',
  PS: 'Filistin', TW: 'Tayvan', CI: 'Fildişi Sahili', SZ: 'Esvatini', TL: 'Doğu Timor', XK: 'Kosova',
  GW: 'Gine-Bissau', CY: 'Kıbrıs', MM: 'Myanmar', BY: 'Belarus', SA: 'Suudi Arabistan', ZA: 'Güney Afrika', NZ: 'Yeni Zelanda', TR: 'Türkiye'
};

// ---- ülkeleri topla
const C = [];              // oynanabilir
const decor = [];          // oynanamaz kara parçaları
const idxOfGeom = new Map();
function ringArea(r) { let a = 0; for (let i = 0, n = r.length; i < n; i++) { const p = r[i], q = r[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a / 2); }
function projRing(r) {
  const out = []; let lx = null, ly = null, mn = 999, mxl = -999;
  for (const pt of r) { if (pt[0] < mn) mn = pt[0]; if (pt[0] > mxl) mxl = pt[0]; }
  const wrap = mxl - mn > 180;
  for (const pt0 of r) { const pt = wrap && pt0[0] < 0 ? [180, pt0[1]] : pt0; const [x, y] = proj(pt); if (x !== lx || y !== ly) { out.push([x, y]); lx = x; ly = y; } }
  if (out.length > 1 && out[0][0] === out[out.length - 1][0] && out[0][1] === out[out.length - 1][1]) out.pop();
  return out;
}
function polysOf(f) {
  const g = f.geometry; if (!g) return [];
  const mp = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  const res = [];
  for (const poly of mp) {
    if (poly[0].every(p => p[1] < -60)) continue; // Antarktika parçaları
    const rings = poly.map(projRing).filter(r => r.length >= 3);
    if (!rings.length) continue;
    res.push({ rings, area: ringArea(rings[0]), geo: poly[0] });
  }
  return res;
}
const MIN_POLY = 14, MIN_HOLE = 40;
feats.forEach((f, gi) => {
  const nm = f.properties.name;
  let a2 = f.id ? isoC.numericToAlpha2(f.id) : null;
  if (nm === 'Kosovo') a2 = 'XK';
  if (nm === 'Antarctica') return;
  let polys = polysOf(f);
  if (!polys.length) return;
  polys.sort((a, b) => b.area - a.area);
  const keep = polys.filter((p, i) => i === 0 || p.area >= MIN_POLY);
  const playable = (a2 && a2 !== 'TF' && (roster.has(f.id) || a2 === 'XK'));
  if (nm === 'Somaliland') { idxOfGeom.set(gi, 'SO'); f._merge = 'SO'; f._keep = keep; return; }
  if (!playable) { for (const p of keep) if (p.area >= 10) decor.push(p.rings[0]); return; }
  idxOfGeom.set(gi, a2);
  C.push({ id: a2, gi, name: NAME_FIX[a2] || isoC.getName(a2, 'tr') || nm, en: nm, polys: keep, km2: geoArea(f) * 6371 * 6371 });
});
const byId = new Map(C.map((c, i) => [c.id, i]));
feats.forEach(f => { if (f._merge) { const c = C[byId.get(f._merge)]; c.polys.push(...f._keep); c.polys.sort((a, b) => b.area - a.area); } });

// ---- etiket noktası, güç, bbox
for (const c of C) {
  const main = c.polys[0];
  const pl = polylabel(main.rings, 1);
  c.x = Math.round(pl[0]); c.y = Math.round(pl[1]); c.ir = Math.round(pl.distance);
  c.p = +Math.max(0.6, Math.min(2.1, 0.6 + Math.log10(Math.max(c.km2, 1e4) / 1e4) * 0.46)).toFixed(2);
  for (const p of c.polys) p.rings = p.rings.filter((r, i) => i === 0 || ringArea(r) >= MIN_HOLE);
}

// ---- kara komşulukları
const land = C.map(() => new Set());
geomsRaw.forEach((g, gi) => {
  const a = idxOfGeom.get(gi); if (!a) return;
  for (const nj of nbRaw[gi]) { const b = idxOfGeom.get(nj); if (b && b !== a) { land[byId.get(a)].add(byId.get(b)); land[byId.get(b)].add(byId.get(a)); } }
});
const cut = (a, b) => { const i = byId.get(a), j = byId.get(b); if (i == null || j == null) return; land[i].delete(j); land[j].delete(i); };
cut('FR', 'BR'); cut('FR', 'SR');

// ---- deniz bağlantıları (en yakın kıyı mesafesi, iki aşamalı)
const FR_BOX = q => q[0] > -10 && q[0] < 12 && q[1] > 40 && q[1] < 52;
const full = C.map(c => {
  const pts = []; for (const p of c.polys) for (const q of p.geo) { if (c.id === 'FR' && !FR_BOX(q)) continue; pts.push(q); }
  return pts.map(([lo, la]) => [rad(lo), rad(la), Math.cos(rad(la)), lo, la]);
});
const coarse = full.map(pts => { const step = Math.max(1, Math.ceil(pts.length / 90)); return pts.filter((_, i) => i % step === 0); });
const N = C.length;
function minD(A, B) {
  let best = 9, pa = null, pb = null;
  for (const a of A) for (const b of B) {
    const s1 = Math.sin((b[1] - a[1]) / 2), s2 = Math.sin((b[0] - a[0]) / 2);
    const h = s1 * s1 + a[2] * b[2] * s2 * s2; if (h < best) { best = h; pa = a; pb = b; }
  }
  return [2 * 6371 * Math.asin(Math.sqrt(best)), pa, pb];
}
const dist = Array.from({ length: N }, () => new Float32Array(N));
const close = new Map();
for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
  let r = minD(coarse[i], coarse[j]);
  if (r[0] < 1200) { r = minD(full[i], full[j]); close.set(i * 1000 + j, r); }
  dist[i][j] = dist[j][i] = r[0];
}
function pip(x, y, ring) { let ins = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins; } return ins; }
function overLand(i, j) {
  const r = close.get(i * 1000 + j); if (!r) return false;
  const A = proj([r[1][3], r[1][4]]), B = proj([r[2][3], r[2][4]]);
  if (Math.abs(A[0] - B[0]) > W / 2) return false;
  for (const t of [0.2, 0.35, 0.5, 0.65, 0.8]) {
    const x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t;
    for (let k = 0; k < N; k++) { if (k === i || k === j) continue; for (const p of C[k].polys) if (pip(x, y, p.rings[0])) return true; }
  }
  return false;
}
const sea = C.map(() => new Set());
const link = (i, j) => { if (i === j || land[i].has(j)) return; sea[i].add(j); sea[j].add(i); };
const DENY = new Set(['NG-GH', 'GH-NG']);
for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
  if (land[i].has(j)) continue;
  if (dist[i][j] < 3) { land[i].add(j); land[j].add(i); continue; }
  if (dist[i][j] < 170 && !DENY.has(C[i].id + '-' + C[j].id) && !overLand(i, j)) link(i, j);
}
for (const pr of ['AU-NZ', 'US-CU', 'MX-CU', 'ID-AU', 'ID-PH', 'CN-KR']) { const [a, b] = pr.split('-').map(x => byId.get(x)); if (a != null && b != null) link(a, b); }
const deg = i => land[i].size + sea[i].size;
for (let i = 0; i < N; i++) {
  const order = [...Array(N).keys()].filter(j => j !== i).sort((a, b) => dist[i][a] - dist[i][b]);
  if (land[i].size) continue;
  for (const j of order) { const d = deg(i); if (d >= 2 || (d >= 1 && dist[i][j] > 1000) || dist[i][j] > 4500) break; link(i, j); }
}
function components(members, extra) {
  const set = new Set(members), seen = new Set(), comps = [];
  for (const s of members) {
    if (seen.has(s)) continue; const comp = [], st = [s]; seen.add(s);
    while (st.length) { const u = st.pop(); comp.push(u); for (const v of [...land[u], ...sea[u], ...(extra.get(u) || [])]) if (set.has(v) && !seen.has(v)) { seen.add(v); st.push(v); } }
    comps.push(comp);
  }
  return comps;
}
function connect(members, apply) {
  const extra = new Map(); const add = (a, b) => { (extra.get(a) || extra.set(a, new Set()).get(a)).add(b); (extra.get(b) || extra.set(b, new Set()).get(b)).add(a); };
  for (;;) {
    const comps = components(members, extra); if (comps.length < 2) break;
    comps.sort((a, b) => a.length - b.length);
    const small = new Set(comps[0]); let best = [1e9, -1, -1];
    for (const a of comps[0]) for (const b of members) if (!small.has(b) && dist[a][b] < best[0]) best = [dist[a][b], a, b];
    add(best[1], best[2]); apply && apply(best[1], best[2]);
  }
  return extra;
}
connect([...Array(N).keys()], link);

// ---- haritalar
const L = s => s.split(' ').filter(x => byId.has(x));
const EU = L('IS IE GB PT ES FR BE NL LU DE CH AT IT DK NO SE FI EE LV LT PL CZ SK HU SI HR BA RS ME XK AL MK GR BG RO MD UA BY RU TR CY GE AM AZ');
const ME = L('TR CY SY LB IL PS JO IQ IR KW SA QA AE OM YE EG GE AM AZ');
const AS = L('RU CN MN KZ UZ TM KG TJ AF PK IN NP BT BD LK MM TH LA VN KH MY ID PH TW KP KR JP BN TL IR');
const lonlat = c => { const lon = c.x / W * 360 - 180; return lon; };
const nonAf = new Set([...EU, ...ME, ...AS]); nonAf.delete('EG');
const latOf = c => { const m = MT - c.y / K; return (Math.atan(Math.exp(m / 1.25)) - Math.PI / 4) / 0.4 * 180 / Math.PI; };
const AF = C.filter(c => { const lo = lonlat(c), la = latOf(c); return lo > -20 && lo < 53 && la > -36 && la < 38 && !nonAf.has(c.id); }).map(c => c.id);
const AM = C.filter(c => lonlat(c) < -30 && lonlat(c) > -172).map(c => c.id);
const box = (lo0, la0, lo1, la1) => { const a = proj([lo0, la1]), b = proj([lo1, la0]); return [a[0], a[1], b[0], b[1]]; };
const maps = [
  { id: 'dunya', n: 'Dünya', d: 'Bütün ülkeler, tek harita. Uzun ve kaotik.', ids: C.map(c => c.id), view: [0, 0, W, H], rec: 'TR' },
  { id: 'avrupa', n: 'Avrupa', d: 'Sıkışık sınırlar, çok komşu, bol ihanet.', ids: EU, view: box(-26, 33, 53, 72), label: { RU: proj([41, 56.5]) }, rec: 'TR' },
  { id: 'ortadogu', n: 'Orta Doğu', d: 'Kısa ve sert. İlk oyun için ideal.', ids: ME, view: box(23, 10, 65, 45), rec: 'TR' },
  { id: 'asya', n: 'Asya', d: 'Devler arasında büyümeye çalış.', ids: AS, view: box(42, -12, 152, 74), rec: 'JP' },
  { id: 'afrika', n: 'Afrika', d: 'Elli küsur ülke, her yönden cephe.', ids: AF, view: box(-21, -37, 54, 39), rec: 'EG' },
  { id: 'amerika', n: 'Amerika', d: 'Kuzeyden güneye tek hat.', ids: AM, view: box(-172, -57, -28, 78), rec: 'BR' },
  { id: 'balkan', n: 'Balkanlar', d: 'Küçük devletler, bitmeyen kavga.', ids: L('TR GR BG RO RS HR BA ME XK AL MK SI HU MD CY'), view: box(12, 33.5, 46, 49), rec: 'TR' },
  { id: 'akdeniz', n: 'Akdeniz', d: 'Üç kıta, tek deniz.', ids: L('PT ES FR IT SI HR BA ME AL GR TR CY SY LB IL PS EG LY TN DZ MA'), view: box(-12, 19, 45, 48), rec: 'TR' },
  { id: 'guneyamerika', n: 'Güney Amerika', d: 'Dev Brezilya ve komşuları.', ids: L('AR BO BR CL CO EC GY PY PE SR UY VE FK TT'), view: box(-84, -57, -32, 14), rec: 'BR' },
  { id: 'uzakdogu', n: 'Uzak Doğu', d: 'Adalar, yarımadalar ve dev Çin.', ids: L('CN MN KP KR JP TW PH VN LA KH TH MM'), view: box(90, 3, 150, 54), rec: 'JP' }
];
for (const m of maps) {
  const mem = m.ids.map(id => byId.get(id));
  const extra = connect(mem, null); m.x = [];
  for (const [a, s] of extra) for (const b of s) if (a < b) m.x.push([a, b]);
  m.ids = mem;
  if (m.label) { const o = {}; for (const k in m.label) o[byId.get(k)] = m.label[k]; m.label = o; }
  m.rec = byId.get(m.rec);
}

// ---- bayrak atlası + renkler
const CELL = 80, COLS = 16, ROWS = Math.ceil(N / COLS);
const comps = [], palettes = [];
for (let i = 0; i < N; i++) {
  const c = C[i];
  let f = `node_modules/flag-icons/flags/1x1/${c.id.toLowerCase()}.svg`;
  if (!fs.existsSync(f)) { console.warn('bayrak yok', c.id); f = 'node_modules/flag-icons/flags/1x1/un.svg'; }
  const png = await sharp(f, { density: 300 }).resize(CELL, CELL).png().toBuffer();
  comps.push({ input: png, left: (i % COLS) * CELL, top: Math.floor(i / COLS) * CELL });
  const { data } = await sharp(png).resize(20, 20).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const hist = new Map();
  for (let k = 0; k < data.length; k += 3) { const key = (data[k] >> 5) << 6 | (data[k + 1] >> 5) << 3 | (data[k + 2] >> 5); const e = hist.get(key) || [0, 0, 0, 0]; e[0]++; e[1] += data[k]; e[2] += data[k + 1]; e[3] += data[k + 2]; hist.set(key, e); }
  palettes.push([...hist.values()].sort((a, b) => b[0] - a[0]).slice(0, 5).map(e => ({ w: e[0] / 400, rgb: [e[1] / e[0], e[2] / e[0], e[3] / e[0]] })));
}
await sharp({ create: { width: COLS * CELL, height: ROWS * CELL, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).webp({ quality: 88 }).toFile(`${OUT}/flags.webp`);

function rgb2hsl([r, g, b]) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; }
function hsl2rgb([h, s, l]) { const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; }
const isAch = rgb => { const mx = Math.max(...rgb), mn = Math.min(...rgb), l = (mx + mn) / 510; return (mx - mn) / 255 < 0.16 || l > 0.88 || l < 0.12; };
const tone = rgb => { let [h, s, l] = rgb2hsl(rgb); if (isAch(rgb)) { s = 0.14; h = 0.09; l = l > 0.6 ? 0.78 : 0.3; } else { s = Math.min(0.72, Math.max(0.42, s)); l = Math.min(0.64, Math.max(0.4, l)); } return hsl2rgb([h, s, l]); };
const cd = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const col = new Array(N).fill(null);
col[byId.get('US')] = [58, 92, 162];
const order = [...Array(N).keys()].sort((a, b) => (C[b].id === 'TR') - (C[a].id === 'TR') || C[b].km2 - C[a].km2);
for (const i of order) {
  if (col[i]) continue;
  const cands = [];
  for (const pz of palettes[i]) { if (pz.w < 0.07 && cands.length) continue; const base = tone(pz.rgb); const ach = isAch(pz.rgb) ? 0.4 : 1; pz.w = Math.min(pz.w, 0.6) * ach; cands.push({ rgb: base, w: pz.w }); const hs = rgb2hsl(base); for (const dl of [-0.11, 0.1]) cands.push({ rgb: hsl2rgb([hs[0], hs[1], Math.max(0.3, Math.min(0.72, hs[2] + dl))]), w: pz.w * 0.6 }); }
  for (const cnd of cands.slice()) { const hs = rgb2hsl(cnd.rgb); if (hs[1] < 0.2) continue; for (const dh of [-0.035, 0.035]) cands.push({ rgb: hsl2rgb([(hs[0] + dh + 1) % 1, hs[1], hs[2]]), w: cnd.w * 0.5 }); }
  const nb = [...land[i], ...sea[i]].filter(j => col[j]);
  let best = null, bs = -1;
  for (const cnd of cands) { const md = nb.length ? Math.min(...nb.map(j => cd(cnd.rgb, col[j]))) : 200; const sc = Math.min(md, 70) + cnd.w * 75; if (sc > bs) { bs = sc; best = cnd.rgb; } }
  col[i] = best;
}
const hex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

// ---- yaz
let verts = 0;
const out = {
  W, H, cell: CELL, cols: COLS,
  c: C.map((c, i) => ({
    id: c.id, n: c.name, col: hex(col[i]), p: c.p, x: c.x, y: c.y, r: c.ir,
    g: c.polys.map(p => p.rings.map(r => { verts += r.length; return r.flat(); })),
    nb: [...land[i]].sort((a, b) => a - b), sea: [...sea[i]].sort((a, b) => a - b)
  })),
  decor: decor.map(r => { verts += r.length; return r.flat(); }),
  maps
};
fs.writeFileSync(`${OUT}/data.js`, 'window.TY_DATA=' + JSON.stringify(out) + ';');
console.log('ülke', N, 'köşe', verts, 'H', H, 'data.js', (fs.statSync(`${OUT}/data.js`).size / 1024 | 0) + 'KB', 'flags', (fs.statSync(`${OUT}/flags.webp`).size / 1024 | 0) + 'KB');
if (process.env.DEBUG) {
  console.log(C.map(c => `${c.id}:${c.name}(${c.p})`).join(' | '));
  for (const m of maps) console.log(m.id, m.ids.length, 'ek bağ:', m.x.map(([a, b]) => C[a].id + '-' + C[b].id).join(' '));
  const show = id => { const i = byId.get(id); console.log(id, 'kara:', [...land[i]].map(j => C[j].id).join(','), 'deniz:', [...sea[i]].map(j => C[j].id).join(',')); };
  ['TR', 'GB', 'JP', 'AU', 'NZ', 'IS', 'US', 'CY', 'IT', 'FR', 'ID', 'MG', 'GL', 'RU'].forEach(show);
  console.log('deniz bağı toplam', sea.reduce((s, x) => s + x.size, 0) / 2);
}
if (process.env.DEBUG) { const o = []; for (let i = 0; i < N; i++) for (const j of sea[i]) if (i < j) o.push(C[i].id + '-' + C[j].id + '(' + Math.round(dist[i][j]) + ')'); console.log(o.join(' ')); }
