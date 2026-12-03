'use strict';
/* Topyekûn — çekirdek: durum, simülasyon, yapay zekâ */
const D = window.TY_DATA, CN = D.c, N = CN.length, MW = D.W, MH = D.H;
const DIFFS = {
  kolay: { n: 'Kolay', think: 8, grow: 0.65, margin: 1.5, vs: 0.3, grace: 60, caut: 0.75, multi: 0, capKeep: 0.85 },
  normal: { n: 'Normal', think: 5.5, grow: 0.83, margin: 1.3, vs: 0.5, grace: 35, caut: 0.55, multi: 0.3, capKeep: 0.65 },
  zor: { n: 'Zor', think: 3.6, grow: 1.1, margin: 1.15, vs: 1.3, grace: 10, caut: 0.4, multi: 1 },
  efsane: { n: 'Efsane', think: 2.8, grow: 1.28, margin: 1.08, vs: 1.45, grace: 14, caut: 0.3, multi: 1, capKeep: 0.5 }
};
const HARD = () => G.diff === 'zor' || G.diff === 'efsane';
const GM = [0, 1, 1.5, 2.1], CM = [0, 1, 1.6, 2.4], DEF = [0, 1, 1.15, 1.3], HOME = 1.15;
const BUILD = [null, { n: 'Kale', d: 'Savunma ×1,5 · yaklaşan düşmana ateş eder' }, { n: 'Fabrika', d: 'Üretim ×1,5 · kapasite ×1,25' }, { n: 'Banka', d: 'Bu ülkenin altın geliri ×2,5' }];
const buildCost = i => round5(40 + 20 * CN[i].p);
const growOf = i => (0.3 + 0.42 * CN[i].p) * GM[G.level[i]] * (G.build[i] === 2 ? 1.5 : 1) * (G.trait[G.owner[i]] === 2 ? 1.2 : 1);
const goldOf = i => (0.35 + 0.35 * CN[i].p) * (G.build[i] === 3 ? 2.5 : 1) * (G.trait[G.owner[i]] === 4 ? 1.25 : 1);
const defOf = i => DEF[G.level[i]] * (G.owner[i] === i ? HOME : 1) * (G.build[i] === 1 ? 1.5 : 1) * (G.shield[i] > 0 ? 2.5 : 1) * (G.owner[i] === G.player ? 1 + 0.1 * G.tech.def : 1) * (G.trait[G.owner[i]] === 1 ? 1.25 : 1);
const POW = {
  air: { n: 'Hava saldırısı', d: 'Düşman ülkenin askerini yarıya indirir', cost: 80, cd: 18, on: 'enemy' },
  para: { n: 'Takviye', d: 'Kendi ülkene anında asker indirir', cost: 60, cd: 14, on: 'own' },
  shield: { n: 'Kalkan', d: 'Ülkeni 14 sn boyunca 2,5 kat dayanıklı yapar', cost: 70, cd: 22, on: 'own' },
  truce: { n: 'Ateşkes', d: 'Seçtiğin devletle 50 sn saldırmazlık', cost: 90, cd: 30, on: 'enemy' },
  sabo: { n: 'Sabotaj', d: 'Hedefin üretimini 25 sn durdurur, yapısını yıkar', cost: 110, cd: 35, on: 'enemy' },
  nuke: { n: 'Füze', d: 'Hedefteki askerin %85\'ini ve yapısını yok eder', cost: 220, cd: 60, on: 'enemy' }
};
const ZOMD = { n: 'Zombi', think: 2.4, grow: 1, margin: 1.05, vs: 1.1, grace: 20, caut: 0.05, multi: 1 };
const WX = { kis: { n: 'Kış', d: 'üretim −%40' }, firtina: { n: 'Fırtına', d: 'deniz yolları kapalı' }, bereket: { n: 'Bereket', d: 'üretim +%30' } };
const SAVE_KEY = 'topyekun.save.v1';
let mapDirty = true;
const dirtyC = []; // sahibi değişen ülkeler: harita katmanında yalnızca bunların çevresi yeniden boyanır
const G = { mode: 'idle', player: -1, units: [], fx: [], speed: 1, paused: false };

const mapById = id => D.maps.find(m => m.id === id);
const lk = (a, b) => a < b ? a * 1000 + b : b * 1000 + a;
const capOf = i => (12 + 22 * CN[i].p) * CM[G.level[i]] * (G.build[i] === 2 ? 1.25 : 1) * (G.trait[G.owner[i]] === 3 ? 1.15 : 1);
function round5(v) { return Math.max(5, Math.round(v / 5) * 5); }
const upCost = i => round5((G.level[i] === 1 ? 30 : 80) * (1 + CN[i].p));
// dostluk: aynı blok, ittifak (süresiz) ya da ateşkes (süreli)
const inTruce = (a, b) => (G.teamOn && G.team[a] === G.team[b]) || (G.truce.size > 0 && (G.truce.get(lk(a, b)) || 0) > G.time);
const TECH = {
  log: { n: 'Lojistik', d: 'Birliklerin her seviyede %18 daha hızlı yürür' }, def: { n: 'Tahkimat', d: 'Bütün topraklarının savunması +%10' },
  prod: { n: 'Seferberlik', d: 'Asker üretimi +%10' }, gold: { n: 'Hazine', d: 'Altın geliri +%15' }, art: { n: 'Topçu', d: 'Kale ateşi ve hava saldırısı güçlenir' }
}, TECHC = [80, 180, 320];
const TEAMC = ['#d8382f', '#2f6bcf', '#3a9a55', '#e09a16'], TEAMN = ['Kızıl Blok', 'Mavi Blok', 'Yeşil Blok', 'Turuncu Blok'];
const MODES = { klasik: { n: 'Klasik', d: 'Herkes tek başına. Haritanın %70\'ini al.' }, blok: { n: 'Bloklar', d: 'Harita bloklara bölünür; bloğunla birlikte kazanırsın.' }, sureli: { n: 'Süreli', d: '8 dakika. Süre bitince en çok toprağı olan kazanır.' }, zombi: { n: 'Zombi', d: 'Bir ülkede salgın başlar. Haritayı yutmadan zombileri yok et.' } };
const TIME_LIMIT = 480;
const OPT = { wx: true, ev: true, cap: true, fast: false }; // oyun kuralları (ülke seçerken ayarlanır)
// devlet özellikleri: sahibi olan devletin bütün topraklarına işler
const TRAIT = [null, { n: 'Ada devleti', d: 'Savunma +%25' }, { n: 'Azimli', d: 'Üretim +%20' }, { n: 'Geniş topraklar', d: 'Kapasite +%15' }, { n: 'Tüccar', d: 'Altın +%25' }, { n: 'Savaşçı', d: 'Saldırı gücü +%12' }];
const allyCost = o => round5(60 + 25 * G.fcount[o]);
function powCost(k, target) {
  let c = POW[k].cost * (1 + Math.max(0, G.fcount[G.player] - 1) * 0.06);
  if (k === 'truce' && target != null) c *= 1 + Math.max(0, G.fcount[G.owner[target]] - 1) * 0.12;
  return round5(c);
}

function setupMap(m) {
  G.map = m; G.members = m.ids.slice(); G.inMap = new Uint8Array(N);
  for (const i of m.ids) G.inMap[i] = 1;
  G.lab = CN.map((c, i) => (m.label && m.label[i]) ? { x: m.label[i][0], y: m.label[i][1] } : { x: c.x, y: c.y });
  G.adj = CN.map(() => []); G.seaL = new Set();
  const add = (a, b, sea) => {
    if (!G.inMap[a] || !G.inMap[b] || a === b) return;
    if (!G.adj[a].includes(b)) G.adj[a].push(b);
    if (!G.adj[b].includes(a)) G.adj[b].push(a);
    if (sea) G.seaL.add(lk(a, b));
  };
  for (const i of m.ids) { for (const j of CN[i].nb) add(i, j, false); for (const j of CN[i].sea) add(i, j, true); }
  for (const [a, b] of m.x) add(a, b, true);
  G.owner = new Int16Array(N).fill(-1); G.troops = new Float32Array(N); G.level = new Uint8Array(N);
  G.shield = new Float32Array(N); G.hit = new Float32Array(N); G.mood = new Float32Array(N);
  G.gold = new Float32Array(N); G.fcount = new Int16Array(N); G.aiT = new Float32Array(N); G.idle = new Uint8Array(N);
  G.truce = new Map(); G.units = []; G.fx = []; G.time = 0; G.over = null; G.domShown = false;
  G.leader = -1; G.leaderShare = 0; G.tick = 0; G.saveT = 0; G.clashT = 0; G.capN = 0; G.threat = new Float32Array(N); G.sayT = 0;
  G.team = new Int8Array(N); G.teamOn = false; G.gmode = 'klasik'; G.tech = { log: 0, def: 0, prod: 0, gold: 0, art: 0 }; G.allies = new Set(); G.pEnemy = new Float32Array(N); G.dipCd = new Float32Array(N); G.betray = 0; G.fcol = CN.map(c => c.col); G.zom = -1; G.sabo = new Float32Array(N); G.wx = { k: null, until: 0 }; G.wxT = 60 + Math.random() * 40; G.daily = '';
  G.trait = new Uint8Array(N); for (const i of m.ids) G.trait[i] = G.adj[i].every(n => G.seaL.has(lk(i, n))) ? 1 : CN[i].p < 0.95 ? 2 : CN[i].p >= 1.6 ? 3 : (i % 2 ? 4 : 5);
  G.build = new Uint8Array(N); G.fortT = new Float32Array(N); G.evT = 50 + Math.random() * 30; G.hist = { p: [], l: [] }; G.histT = 0; G.autoT = 0; G.auto = false; G.autoB = false; G.res = 0; G.defT = new Float32Array(N);
  G.cd = { air: 0, para: 0, shield: 0, truce: 0, sabo: 0, nuke: 0 };
  G.stats = { cap: 0, lost: 0, sent: 0, elim: 0 };
  for (const i of m.ids) { G.owner[i] = i; G.troops[i] = 6 + 6 * CN[i].p; G.level[i] = 1; G.fcount[i] = 1; G.aiT[i] = 5 + Math.random() * 9; }
  mapDirty = true;
}

function makeTeams() {
  // dengeli bloklar: harita uzun ekseni boyunca eşit sayıda ülkelik şeritlere bölünür
  const m = G.members, T = m.length <= 22 ? 2 : m.length <= 60 ? 3 : 4, v = G.map.view, ax = (v[2] - v[0]) >= (v[3] - v[1]) ? 'x' : 'y';
  const ord = m.slice().sort((a, b) => G.lab[a][ax] - G.lab[b][ax]);
  ord.forEach((i, k) => { G.team[i] = Math.min(T, Math.floor(k * T / ord.length) + 1); });
  const pt = G.team[G.player];
  if (pt !== 1) for (const i of m) G.team[i] = G.team[i] === pt ? 1 : G.team[i] === 1 ? pt : G.team[i];
  G.teamOn = true;
  const K = [1, 0.86, 1.1, 0.93, 1.04];
  for (const i of m) { const n = parseInt(TEAMC[G.team[i] - 1].slice(1), 16), k = K[i % 5], c = v => Math.max(0, Math.min(255, Math.round(v * k))); G.fcol[i] = `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`; }
}
function setZombie(z) { G.zom = z; G.fcol[z] = '#6a8f2a'; }
function newGame(mapId, player, diff, gmode) {
  setupMap(mapById(mapId));
  G.player = player; G.diff = diff; G.diffc = DIFFS[diff]; G.mode = 'play'; G.paused = false; G.speed = 1;
  if (diff === 'kolay') G.troops[player] += 6;
  G.gold[player] = 40;
  G.gmode = MODES[gmode] ? gmode : 'klasik';
  if (G.gmode === 'blok') makeTeams();
  if (G.gmode === 'zombi') {
    // salgın oyuncudan uzak bir ülkede başlar
    const P = G.lab[player], far = G.members.filter(i => i !== player && !G.adj[player].includes(i)).sort((a, b) => ((G.lab[b].x - P.x) ** 2 + (G.lab[b].y - P.y) ** 2) - ((G.lab[a].x - P.x) ** 2 + (G.lab[a].y - P.y) ** 2));
    const pool = far.slice(0, Math.max(1, Math.ceil(far.length / 2))), big = pool.filter(i => CN[i].p >= 1), pick = big.length ? big : pool;
    const z = pick[Math.floor(Math.random() * pick.length)];
    if (z != null) { setZombie(z); G.level[z] = 2; G.troops[z] = 50 + capOf(z); }
  }
}
function startAttract() {
  setupMap(mapById('dunya'));
  G.player = -1; G.diff = 'normal'; G.diffc = DIFFS.normal; G.mode = 'attract'; G.paused = false; G.speed = 1.6;
}

/* ---- birlik hareketi ---- */
function bfsPath(src, dst, f) {
  if (src === dst) return null;
  const prev = new Int16Array(N).fill(-2), storm = G.wx.k === 'firtina'; prev[src] = -1; const q = [src];
  for (let h = 0; h < q.length; h++) {
    const u = q[h];
    for (const v of G.adj[u]) {
      if (prev[v] !== -2 || (storm && G.seaL.has(lk(u, v)))) continue;
      prev[v] = u;
      if (v === dst) { const p = [v]; let w = u; while (w !== -1) { p.push(w); w = prev[w]; } return p.reverse(); }
      if (G.owner[v] === f) q.push(v);
    }
  }
  return null;
}
function setSeg(u) {
  const a = G.lab[u.path[u.seg]], b = G.lab[u.path[u.seg + 1]];
  let dx = b.x - a.x; const dy = b.y - a.y;
  if (dx > MW / 2) dx -= MW; else if (dx < -MW / 2) dx += MW;
  const len = Math.hypot(dx, dy) || 1;
  u.ax = a.x; u.ay = a.y; u.dx = dx; u.dy = dy; u.nx = -dy / len; u.ny = dx / len;
  u.dur = Math.max(0.9, Math.min(7, len / 120)) / (u.f === G.player ? 1 + 0.18 * G.tech.log : 1);
}
function sendWhy(src, dst, f) {
  if (G.owner[src] !== f) return 'Bu ülke senin değil';
  if (G.owner[dst] !== f && inTruce(f, G.owner[dst])) return (G.teamOn && G.team[f] === G.team[G.owner[dst]]) || G.allies.has(G.owner[dst]) ? 'Dost toprağı — saldıramazsın' : 'Ateşkes var';
  if (Math.floor(G.troops[src]) < 2) return 'Yeterli asker yok';
  if (f === G.player && G.res > 0 && Math.floor(G.troops[src] - capOf(src) * G.res) < 1) return 'Yalnızca yedek kaldı — gönderecek fazlası yok';
  if (!bfsPath(src, dst, f)) return 'Oraya yol yok';
  return null;
}
function send(src, dst, ratio, f) {
  if (src === dst || G.owner[src] !== f) return 0;
  if (G.owner[dst] !== f && inTruce(f, G.owner[dst])) return 0;
  let n = Math.floor(G.troops[src] * ratio);
  if (f === G.player && G.res > 0) n = Math.min(n, Math.floor(G.troops[src] - capOf(src) * G.res)); // savunma yedeği evde kalır
  if (n < 1) return 0;
  const path = bfsPath(src, dst, f);
  if (!path) return 0;
  G.troops[src] -= n;
  const k = Math.min(10, n), v = n / k;
  for (let i = 0; i < k; i++) {
    const u = { f, v, path, seg: 0, t: -i * 0.11, side: (i % 2 ? 1 : -1) * (0.35 + (i % 3) * 0.3), ph: Math.random() * 6 };
    setSeg(u); G.units.push(u);
  }
  G.mood[src] = 1.4;
  if (f === G.player) { G.stats.sent += n; if (G.owner[dst] !== f) G.pEnemy[G.owner[dst]] = G.time + 40; }
  return n;
}
function capture(c, f, rem) {
  const prev = G.owner[c];
  G.owner[c] = f; G.troops[c] = Math.max(1, rem); G.level[c] = Math.max(1, G.level[c] - 1); G.shield[c] = 0; G.build[c] = 0;
  { let nf = 0; for (const e of G.fx) if (e.k === 'flash') nf++; if ((f === G.player || prev === G.player) && nf < 3) G.fx.push({ k: 'flash', c, t: 0, dur: 0.5 }); } // parlama pahalı: aynı anda birkaç taneyle sınırlı
  G.fcount[prev]--; G.fcount[f]++; G.capN++; if (prev === G.player) mapDirty = true; else dirtyC.push(c);
  if (f === G.player || prev === G.player || Math.random() < 0.3) say(c, f === G.player || Math.random() < 0.7 ? SAY.cap : SAY.capAi);
  const L = G.lab[c];
  G.fx.push({ k: 'ring', x: L.x, y: L.y, t: 0, dur: 0.7, col: CN[f].col });
  if (f === G.player) { G.stats.cap++; uiEvent(`<b>${CN[c].n}</b> artık senin!`, 'good'); sfx('cap'); }
  else if (prev === G.player) { G.stats.lost++; uiEvent(`<b>${CN[f].n}</b>, ${CN[c].n} topraklarını aldı!`, 'bad'); sfx('lost'); }
  if (c === prev && f === G.player) G.stats.capitals = (G.stats.capitals || 0) + 1;
  if (OPT.cap && c === prev && G.fcount[prev] > 0) {
    // başkent düştü: kalan topraklardaki ordunun yarısı dağılır
    const keep = prev === G.player ? (G.diffc.capKeep || 0.5) : 0.5; // oyuncuya zorluk düzeyine göre daha hafif
    for (const i of G.members) if (G.owner[i] === prev) { G.troops[i] *= keep; G.hit[i] = 0.4; }
    if (G.mode === 'play' && (prev === G.player || f === G.player || G.fcount[prev] >= 4)) uiEvent(`<b>${CN[prev].n}</b> başkenti düştü — ordusu dağılıyor!`, prev === G.player ? 'bad' : f === G.player ? 'good' : 'info');
  }
  if (G.fcount[prev] === 0) {
    if (f === G.player) G.stats.elim++;
    if (G.mode === 'play' && prev !== G.player) uiEvent(`<b>${CN[prev].n}</b> haritadan silindi <i>(${CN[f].n})</i>`, f === G.player ? 'good' : 'info');
  }
}
function arrive(u, c) {
  const o = G.owner[c];
  if (o === u.f || inTruce(o, u.f)) { G.troops[c] += u.v; return; } // dosta varan birlik takviye olur
  const def = defOf(c);
  G.troops[c] -= u.v * (G.trait[u.f] === 5 ? 1.12 : 1) / def; G.hit[c] = 0.3;
  if (G.troops[c] < 0) capture(c, u.f, -G.troops[c] * def);
}
function upgrade(c, f) {
  if (G.owner[c] !== f || G.level[c] >= 3) return false;
  const cost = upCost(c);
  if (G.gold[f] < cost) return false;
  G.gold[f] -= cost; G.level[c]++;
  if (f === G.player) say(c, SAY.up);
  const L = G.lab[c]; G.fx.push({ k: 'ring', x: L.x, y: L.y, t: 0, dur: 0.6, col: '#f2b632' });
  return true;
}
function build(c, f, type) {
  if (G.owner[c] !== f || G.build[c] === type || !BUILD[type]) return false;
  const cost = buildCost(c);
  if (G.gold[f] < cost) return false;
  G.gold[f] -= cost; G.build[c] = type;
  const L = G.lab[c]; G.fx.push({ k: 'ring', x: L.x, y: L.y, t: 0, dur: 0.6, col: '#f2b632' });
  if (f === G.player) { say(c, [BUILD[type].n + ' hazır!']); G.stats.built = (G.stats.built || 0) + 1; }
  return true;
}
function airstrike(f, c) {
  let from = null, bd = 1e12; const T = G.lab[c];
  for (const i of G.members) if (G.owner[i] === f) { const L = G.lab[i], d = (L.x - T.x) ** 2 + (L.y - T.y) ** 2; if (d < bd) { bd = d; from = L; } }
  if (!from) from = { x: T.x - 300, y: T.y - 200 };
  G.fx.push({
    k: 'plane', ax: from.x, ay: from.y, x: T.x, y: T.y, t: 0, dur: 1.1, col: CN[f].col, done() {
      if (G.owner[c] === f) return;
      G.troops[c] = Math.max(0, G.troops[c] * (f === G.player ? 0.5 - 0.1 * G.tech.art : 0.5) - 3); G.hit[c] = 0.5;
      G.fx.push({ k: 'boom', x: T.x, y: T.y, t: 0, dur: 0.55 });
      if (f === G.player || G.owner[c] === G.player) sfx('boom');
    }
  });
}
function usePower(k, c) {
  const P = POW[k], f = G.player;
  if (G.cd[k] > G.time) return 'Henüz hazır değil';
  if (!G.inMap[c]) return 'Geçersiz hedef';
  const own = G.owner[c] === f;
  if (P.on === 'own' && !own) return 'Kendi ülkeni seç';
  if (P.on === 'enemy' && own) return 'Bir düşman ülke seç';
  const cost = powCost(k, c);
  if (G.gold[f] < cost) return `Altın yetmiyor (${cost})`;
  if (k === 'truce' && G.owner[c] === G.zom) return 'Zombilerle anlaşılmaz';
  if (k === 'truce' && inTruce(f, G.owner[c])) return 'Zaten ateşkes var';
  G.gold[f] -= cost; G.cd[k] = G.time + P.cd;
  const L = G.lab[c];
  if (k === 'air') airstrike(f, c);
  else if (k === 'para') { const n = Math.round(12 + capOf(c) * 0.35); G.troops[c] += n; G.fx.push({ k: 'text', x: L.x, y: L.y, t: 0, dur: 1, txt: '+' + n, col: '#9be37a' }); G.fx.push({ k: 'ring', x: L.x, y: L.y, t: 0, dur: 0.6, col: '#9be37a' }); }
  else if (k === 'shield') { G.shield[c] = 14; say(c, SAY.shield); }
  else if (k === 'sabo') { G.sabo[c] = G.time + 25; G.build[c] = 0; G.hit[c] = 0.5; say(c, ['Kim yaptı bunu?!', 'Fabrikada yangın!']); G.fx.push({ k: 'boom', x: L.x, y: L.y, t: 0, dur: 0.5 }); }
  else if (k === 'nuke') {
    G.fx.push({ k: 'plane', ax: G.lab[f].x, ay: G.lab[f].y, x: L.x, y: L.y, t: 0, dur: 0.9, col: '#e2472f', done() {
      if (G.owner[c] !== f) { G.troops[c] *= 0.15; G.build[c] = 0; G.hit[c] = 0.6; }
      for (let j = 0; j < 3; j++) G.fx.push({ k: 'boom', x: L.x + (j - 1) * 14, y: L.y + (j % 2) * 10, t: -j * 0.08, dur: 0.75 });
      G.fx.push({ k: 'ring', x: L.x, y: L.y, t: 0, dur: 1, col: '#ffd35c' }); sfx('boom'); say(c, ['...', 'Bu haksızlık!']);
    } });
  }
  else if (k === 'truce') { const o = G.owner[c]; G.truce.set(lk(f, o), G.time + 50); say(c, SAY.truce); uiEvent(`<b>${CN[o].n}</b> ile 50 sn ateşkes`, 'info'); }
  sfx('pow');
  return null;
}

/* ---- yolda çarpışma, tehdit takibi, toplanma, konuşma ---- */
const SAY = {
  cap: ['Burası artık benim!', 'Bayrağı diktim!', 'Fethettim!', 'Kolay oldu.', 'Harita güzelleşti.'],
  capAi: ['Teşekkürler, alıyorum.', 'Yeni toprak!', 'Büyüyorum!'],
  hit: ['Hey!', 'Sınırıma dokunma!', 'Geliyorlar!', 'Yardım edin!', 'Bu ne cüret!'],
  up: ['Güçlendim!', 'Fabrikalar çalışıyor.', 'Yeni kışla hazır.'],
  shield: ['Gelin de görelim.', 'Kalkanlar havada!'], truce: ['Barış... şimdilik.', 'Peki, el sıkışalım.'],
  gather: ['Toplanın!', 'Herkes buraya!'],
  idle: ['Sıkıldım.', 'Komşum bana bakıyor...', 'Asker topluyorum.', 'Kimse saldırmasın lütfen.', 'Bugün hava güzel.', 'Plan yapıyorum.', 'Sınır sakin.', 'Biraz büyüsem mi?', 'Çay demledim.', 'Harita dar geliyor.']
};
function say(c, lines) {
  if (G.mode !== 'play' && G.mode !== 'attract') return;
  let n = 0;
  for (const e of G.fx) if (e.k === 'say') { if (e.c === c) return; n++; }
  if (n >= 5) return;
  G.fx.push({ k: 'say', c, txt: lines[Math.floor(Math.random() * lines.length)], t: 0, dur: 2.1, x: 0, y: 0 });
}
function clash() {
  const us = G.units, pl = G.player, th = G.threat; let had = 0;
  if (pl >= 0) { for (const i of G.members) { if (th[i] > 0) had++; th[i] = 0; } }
  if (!us.length) return;
  const by = new Map(); let dead = false;
  for (const u of us) {
    if (pl >= 0 && u.f !== pl) { const tg = u.path[u.path.length - 1]; if (G.owner[tg] === pl) { if (th[tg] === 0 && u.t >= 0 && !u.warned) { u.warned = 1; G.pEnemy[u.f] = G.time + 40; uiThreat(tg); } th[tg] += u.v; } }
    if (u.t < 0) continue;
    const nx = u.path[u.seg + 1], pu0 = u.t / u.dur;
    if (G.build[nx] === 1 && G.owner[nx] !== u.f && G.fortT[nx] <= G.time && pu0 > 0.4 && !inTruce(u.f, G.owner[nx])) {
      // kale ateşi
      G.fortT[nx] = G.time + 0.9; u.v -= G.owner[nx] === G.player ? 2 + G.tech.art : 2; dead = true;
      if (G.fx.length < 80) G.fx.push({ k: 'shot', x: G.lab[nx].x, y: G.lab[nx].y, x2: u.ax + u.dx * pu0, y2: u.ay + u.dy * pu0, t: 0, dur: 0.22 });
      if (u.v <= 0) continue;
    }
    const k = u.path[u.seg] * 1000 + u.path[u.seg + 1]; let l = by.get(k); if (!l) by.set(k, l = []); l.push(u);
  }
  // oto savunma: saldırı altındaki ülkeye, tehdit altında olmayan komşu topraklar takviye yollar
  if (pl >= 0 && G.res > 0) for (const c of G.members) {
    if (th[c] <= 0 || G.owner[c] !== pl || G.defT[c] > G.time || th[c] < G.troops[c] * defOf(c) * 0.8) continue;
    G.defT[c] = G.time + 4;
    for (const n of G.adj[c]) if (G.owner[n] === pl && th[n] <= 0) send(n, c, 0.5, pl);
  }
  for (const [k, A] of by) {
    const a = Math.floor(k / 1000), b = k % 1000; if (a > b) continue;
    const B = by.get(b * 1000 + a); if (!B) continue;
    for (const u of A) {
      if (u.v <= 0) continue; const pu = u.t / u.dur;
      for (const w of B) {
        if (w.v <= 0 || w.f === u.f || pu + w.t / w.dur < 1 || inTruce(u.f, w.f)) continue;
        const m = Math.min(u.v, w.v); u.v -= m; w.v -= m; dead = true;
        if (G.fx.length < 70) G.fx.push({ k: 'spark', x: u.ax + u.dx * pu, y: u.ay + u.dy * pu, t: 0, dur: 0.35 });
        if (u.f === pl || w.f === pl) G.stats.clash = (G.stats.clash || 0) + m;
        if (u.v <= 0) break;
      }
    }
  }
  if (dead) for (let k = us.length - 1; k >= 0; k--) if (us[k].v <= 1e-6) { us[k] = us[us.length - 1]; us.pop(); }
}
function gather(c, f, ratio) {
  let tot = 0;
  for (const n of G.adj[c]) if (G.owner[n] === f) tot += send(n, c, ratio, f);
  if (tot && G.owner[c] === f) say(c, SAY.gather);
  return tot;
}

/* ---- yapay zekâ ---- */
function aiThink(f, dOv) {
  const d = dOv || (f === G.zom ? ZOMD : G.diffc), mine = [];
  for (const i of G.members) if (G.owner[i] === f) mine.push(i);
  if (!mine.length) { G.aiT[f] = 1e9; return; }
  G.aiT[f] = G.time + d.think * (0.7 + Math.random() * 0.6) / (1 + Math.min(mine.length, 14) * 0.1);
  const grace = G.time < d.grace, margin = Math.max(1.04, d.margin - G.idle[f] * 0.05), caut = (d.caut || 0.5) * Math.max(0.25, 1 - G.idle[f] * 0.15);
  let best = null, bs = 0, strong = -1, st = 0;
  for (const c of mine) {
    const t = G.troops[c]; if (t < 6) continue;
    let th1 = 0, th2 = 0, thN = -1;
    for (const n of G.adj[c]) { const o = G.owner[n]; if (o === f || inTruce(f, o)) continue; const v = G.troops[n]; if (v > th1) { th2 = th1; th1 = v; thN = n; } else if (v > th2) th2 = v; }
    for (const n of G.adj[c]) {
      const o = G.owner[n];
      if (o === f || inTruce(f, o)) continue;
      if (o === G.player && grace) continue;
      const need = G.troops[n] * defOf(n) + 3;
      if (G.troops[n] > st) { st = G.troops[n]; strong = n; }
      if (t * 0.85 < need * margin) continue;
      if (t - Math.min(t * 0.85, need * 1.3) < (n === thN ? th2 : th1) * caut) continue;
      let sc = (CN[n].p + 0.5) / (need + 6) * (0.75 + Math.random() * 0.5);
      if (o === G.leader && G.leaderShare > 0.3) sc *= 1.7;
      if (o === G.player) sc *= d.vs;
      if (G.pEnemy[o] > G.time && G.allies.has(f)) sc *= 2.2; // müttefik: oyuncunun düşmanına yüklen
      if (sc > bs) { bs = sc; best = [c, n, Math.min(0.85, Math.max(0.5, need * 1.3 / t))]; }
    }
  }
  if (best) { G.idle[f] = 0; send(best[0], best[1], best[2], f); return; }
  if (d.multi && mine.length > 1 && Math.random() < d.multi) {
    // ortak saldırı: tek ülkenin gücü yetmiyorsa hedefe komşu bütün toprakları birlikte gönder
    let bt = -1, bsc = 0; const seen = new Set();
    for (const c of mine) for (const n of G.adj[c]) {
      const o = G.owner[n];
      if (o === f || seen.has(n)) continue; seen.add(n);
      if (inTruce(f, o) || (o === G.player && grace)) continue;
      let sum = 0, cnt = 0;
      for (const m of G.adj[n]) if (G.owner[m] === f && G.troops[m] >= 6) { sum += G.troops[m] * 0.8; cnt++; }
      if (cnt < 2) continue;
      const need = G.troops[n] * defOf(n) + 3;
      if (sum < need * margin * 1.1) continue;
      let sc = (CN[n].p + 0.5) / (need + 6) * (0.75 + Math.random() * 0.5);
      if (o === G.leader && G.leaderShare > 0.3) sc *= 1.7;
      if (o === G.player) sc *= d.vs;
      if (G.pEnemy[o] > G.time && G.allies.has(f)) sc *= 2.2;
      if (sc > bsc) { bsc = sc; bt = n; }
    }
    if (bt >= 0) { G.idle[f] = 0; for (const m of G.adj[bt]) if (G.owner[m] === f && G.troops[m] >= 6) send(m, bt, 0.8, f); return; }
  }
  if (G.idle[f] < 6) G.idle[f]++;
  if (mine.length > 1) {
    const front = new Map(), q = [];
    for (const c of mine) if (G.adj[c].some(n => G.owner[n] !== f)) { front.set(c, 0); q.push(c); }
    for (let h = 0; h < q.length; h++) { const c = q[h]; for (const n of G.adj[c]) if (G.owner[n] === f && !front.has(n)) { front.set(n, front.get(c) + 1); q.push(n); } }
    let src = -1, sv = 0;
    for (const c of mine) { const fd = front.get(c) || 0; if (fd > 0 && G.troops[c] > capOf(c) * 0.5 && G.troops[c] > sv) { sv = G.troops[c]; src = c; } }
    if (src >= 0) {
      let to = -1, bd = 99;
      for (const n of G.adj[src]) if (G.owner[n] === f && front.has(n) && front.get(n) < bd) { bd = front.get(n); to = n; }
      if (to >= 0) { send(src, to, 0.85, f); return; }
    }
  }
  if (Math.random() < 0.5) {
    let bc = -1, bv = 0, bt = 0;
    for (const c of mine) if (!G.build[c]) {
      const border = G.adj[c].some(n => G.owner[n] !== f), v = CN[c].p * (border ? 1.2 : 1) * (0.7 + Math.random() * 0.6);
      if (v > bv) { bv = v; bc = c; bt = border ? (Math.random() < 0.6 ? 1 : 2) : (Math.random() < 0.7 ? 2 : 3); }
    }
    if (bc >= 0 && G.gold[f] >= buildCost(bc)) { build(bc, f, bt); return; }
  }
  let up = -1, uv = 0;
  for (const c of mine) if (G.level[c] < 3) { const v = CN[c].p * (G.adj[c].some(n => G.owner[n] !== f) ? 1.3 : 1); if (v > uv) { uv = v; up = c; } }
  if (up >= 0 && G.gold[f] >= upCost(up) && Math.random() < 0.6) { upgrade(up, f); return; }
  if (HARD() && strong >= 0 && G.owner[strong] === G.player && !grace && G.gold[f] >= 420 && Math.random() < 0.35) { G.gold[f] -= 300; G.sabo[strong] = G.time + 20; G.build[strong] = 0; G.hit[strong] = 0.5; say(strong, ['Sabotaj!', 'Kim yaptı bunu?!']); uiEvent(`<b>${CN[f].n}</b>, ${CN[strong].n} topraklarında sabotaj yaptı!`, 'bad'); return; }
  if (HARD() && strong >= 0 && G.gold[f] >= 240 && !(G.owner[strong] === G.player && grace) && Math.random() < 0.5) { G.gold[f] -= 160; airstrike(f, strong); }
}

/* ---- ana adım ---- */
function step(dt) {
  G.time += dt;
  const ai = G.diffc.grow, pl = G.player, wxg = (G.wx.k === 'kis' ? 0.6 : G.wx.k === 'bereket' ? 1.3 : 1) * (OPT.fast ? 1.6 : 1);
  for (const i of G.members) {
    const o = G.owner[i], cap = capOf(i);
    if (G.troops[i] < cap) G.troops[i] = Math.min(cap, G.troops[i] + growOf(i) * (o === pl ? 1 + 0.1 * G.tech.prod : o === G.zom ? ai * 1.5 : ai) * wxg * (G.sabo[i] > G.time ? 0 : 1) * dt);
    G.gold[o] += goldOf(i) * (o === pl ? 1 + 0.15 * G.tech.gold : 1) * dt;
    if (G.shield[i] > 0) G.shield[i] -= dt;
    if (G.hit[i] > 0) G.hit[i] -= dt;
    if (G.mood[i] > 0) G.mood[i] -= dt;
  }
  const us = G.units;
  for (let k = us.length - 1; k >= 0; k--) {
    const u = us[k]; u.t += dt;
    if (u.t < u.dur) continue;
    const node = u.path[u.seg + 1];
    if (u.seg + 2 >= u.path.length || G.owner[node] !== u.f) { arrive(u, node); us[k] = us[us.length - 1]; us.pop(); }
    else { const carry = u.t - u.dur; u.seg++; setSeg(u); u.t = carry; }
  }
  const fx = G.fx;
  for (let k = fx.length - 1; k >= 0; k--) { const e = fx[k]; e.t += dt; if (e.t >= e.dur) { fx.splice(k, 1); e.done && e.done(); } }
  G.clashT -= dt;
  if (G.clashT <= 0) { G.clashT = 0.1; clash(); }
  for (const f of G.members) if (f !== pl && G.aiT[f] <= G.time) aiThink(f);
  G.tick -= dt;
  if (G.tick <= 0) { G.tick = 0.5; slowTick(); }
}
function slowTick() {
  let ld = -1, lc = 0;
  for (const f of G.members) if (G.fcount[f] > lc) { lc = G.fcount[f]; ld = f; }
  const share = lc / G.members.length;
  if (G.mode === 'play' && ld === G.player && share > 0.3 && G.leaderShare <= 0.3) uiEvent('Çok büyüdün — <b>dünya sana karşı birleşiyor!</b>', 'bad');
  G.leader = ld; G.leaderShare = share;
  if (G.truce.size) for (const [k, v] of G.truce) if (v <= G.time) G.truce.delete(k);
  if (G.mode === 'attract') { if (share > 0.6 || G.time > 600) startAttract(); return; }
  if (G.mode !== 'play' || G.over) return;
  if (G.wx.k && G.time >= G.wx.until) { G.wx.k = null; uiWeather(); }
  if (OPT.wx && !G.wx.k && G.time >= G.wxT) { G.wxT = G.time + 80 + Math.random() * 45; G.wx.k = ['kis', 'firtina', 'bereket'][Math.floor(Math.random() * 3)]; G.wx.until = G.time + 28; uiWeather(); }
  const pc = G.fcount[G.player]; let pt = pc;
  if (!G.teamOn && G.zom < 0 && G.gmode !== 'sureli' && pc < G.members.length && pc / G.members.length >= 0.85) {
    // oyun sonu: haritanın %85'i alınınca kalanlar teslim olur
    for (const i of G.members) if (G.owner[i] !== G.player) capture(i, G.player, G.troops[i]);
    uiEvent('Kalan devletler <b>teslim oldu</b> — harita senin!', 'good'); return;
  }
  if (G.zom >= 0 && pc > 0) { if (G.fcount[G.zom] === 0) { endGame('win'); return; } if (G.fcount[G.zom] / G.members.length >= 0.7) { endGame('lose'); return; } }
  if (G.teamOn) { pt = 0; for (const f of G.members) if (G.team[f] === 1) pt += G.fcount[f]; }
  if (G.allies.size) {
    for (const o of [...G.allies]) if (G.fcount[o] === 0) G.allies.delete(o);
    if (ld === G.player && share > 0.45) for (const o of [...G.allies]) breakAlly(o, true);
  }
  if (G.gmode === 'sureli' && G.time >= TIME_LIMIT && pc > 0) { let best = 0; for (const f of G.members) if (f !== G.player && G.fcount[f] > best) best = G.fcount[f]; endGame(pc >= best ? 'timewin' : 'timelose'); return; }
  if (pc === 0 && !G.units.some(u => u.f === G.player)) endGame('lose');
  else if (pt === G.members.length) endGame('win');
  else if (!G.domShown && pt / G.members.length >= 0.7) { G.domShown = true; endGame('dom'); }
  G.autoT -= 0.5;
  if (G.autoT <= 0) { G.autoT = 1; if (G.auto) autoRoute(); if (G.autoB) autoBuild(); }
  G.histT -= 0.5;
  if (G.histT <= 0) { G.histT = 4; let mx2 = 0; for (const f of G.members) if (f !== G.player && G.fcount[f] > mx2) mx2 = G.fcount[f]; G.hist.p.push(pc); G.hist.l.push(mx2); }
  if (OPT.ev && G.time >= G.evT) worldEvent();
  G.saveT -= 0.5;
  if (G.saveT <= 0) { G.saveT = 8; saveGame(); }
}
// oto sevk: cepheye komşu olmayan topraklar dolunca askerini en yakın cepheye doğru yollar
function autoRoute() {
  const f = G.player, mine = [], front = new Map(), q = [];
  for (const i of G.members) if (G.owner[i] === f) mine.push(i);
  if (mine.length < 2) return;
  for (const c of mine) if (G.adj[c].some(n => G.owner[n] !== f && !inTruce(f, G.owner[n]))) { front.set(c, 0); q.push(c); }
  if (!q.length) return;
  for (let h = 0; h < q.length; h++) { const c = q[h]; for (const n of G.adj[c]) if (G.owner[n] === f && !front.has(n)) { front.set(n, front.get(c) + 1); q.push(n); } }
  for (const c of mine) {
    const fd = front.get(c); if (!fd || G.troops[c] < capOf(c) * 0.7) continue;
    let to = -1, bd = fd, bt = -1;
    for (const n of G.adj[c]) if (G.owner[n] === f && front.has(n)) { const d = front.get(n); if (d < bd || (d === bd && d < fd && G.threat[n] > bt)) { bd = d; to = n; bt = G.threat[n]; } }
    if (to >= 0) send(c, to, 0.8, f);
  }
}
// oto imar: altın biriktikçe sınıra kale, içeriye fabrika kurar, sonra seviye atlatır (60 altın yedek bırakır)
function autoBuild() {
  const f = G.player, gold = G.gold[f] - 60; if (gold < 45) return;
  let bc = -1, bv = 0, bt = 0, up = -1, uv = 0;
  for (const c of G.members) {
    if (G.owner[c] !== f) continue;
    const border = G.adj[c].some(n => G.owner[n] !== f && !inTruce(f, G.owner[n])), v = CN[c].p * (border ? 1.3 : 1);
    if (!G.build[c] && v > bv) { bv = v; bc = c; bt = border ? 1 : 2; }
    if (G.level[c] < 3 && v > uv) { uv = v; up = c; }
  }
  if (bc >= 0 && gold >= buildCost(bc)) build(bc, f, bt);
  else if (bc < 0 && up >= 0 && gold >= upCost(up)) upgrade(up, f);
}
function worldEvent() {
  G.evT = G.time + 55 + Math.random() * 40;
  const alive = G.members.filter(i => G.fcount[G.owner[i]] > 0), pl = G.player, r = Math.random();
  const mineL = alive.filter(i => G.owner[i] === pl), c = (Math.random() < 0.4 && mineL.length) ? mineL[Math.floor(Math.random() * mineL.length)] : alive[Math.floor(Math.random() * alive.length)];
  const o = G.owner[c], L = G.lab[c], kind = o === pl ? '' : 'info';
  if (r < 0.4) { const n = Math.round(12 + capOf(c) * 0.3); G.troops[c] += n; say(c, ['Gönüllüler geldi!']); G.fx.push({ k: 'text', x: L.x, y: L.y, t: 0, dur: 1.2, txt: '+' + n, col: '#9be37a' }); uiEvent(`Gönüllü akını: <b>${CN[c].n}</b> +${n} asker`, kind || 'good'); }
  else if (r < 0.75) { const n = round5(50 + 12 * Math.sqrt(G.fcount[o])); G.gold[o] += n; say(c, ['Altın bulduk!']); G.fx.push({ k: 'ring', x: L.x, y: L.y, t: 0, dur: 0.8, col: '#f2b632' }); uiEvent(`Altın damarı: <b>${CN[o].n}</b> +${n} altın <i>(${CN[c].n})</i>`, kind || 'good'); }
  else { const n = Math.max(1, Math.round(G.troops[c] * 0.35)); G.troops[c] -= n; G.hit[c] = 0.5; say(c, ['Hapşu!']); G.fx.push({ k: 'text', x: L.x, y: L.y, t: 0, dur: 1.2, txt: '−' + n, col: '#ff8f78' }); uiEvent(`Salgın: <b>${CN[c].n}</b> −${n} asker`, kind || 'bad'); }
}
function research(k) {
  const l = G.tech[k]; if (l >= 3 || G.gold[G.player] < TECHC[l]) return false;
  G.gold[G.player] -= TECHC[l]; G.tech[k]++; G.stats.tech = (G.stats.tech || 0) + 1; return true;
}
function sayF(f, lines) { for (const i of G.members) if (G.owner[i] === f) { say(i, lines); return; } }
function proposeAlly(o) {
  const pl = G.player;
  if (o === G.zom) return 'Zombilerle anlaşılmaz';
  if (G.teamOn) return 'Blok modunda ittifaklar sabit';
  if (G.allies.has(o)) return 'Zaten müttefiksiniz';
  if (G.allies.size >= 2) return 'En fazla iki müttefik';
  if (G.dipCd[o] > G.time) return 'Az önce sordun, biraz bekle';
  const cost = allyCost(o);
  if (G.gold[pl] < cost) return `Altın yetmiyor (${cost})`;
  G.dipCd[o] = G.time + 25;
  let p = 0.6;
  if (G.leader === pl && G.leaderShare > 0.3) p = 0.05; else if (G.fcount[o] > G.fcount[pl] * 2) p = 0.25;
  p *= Math.pow(0.5, G.betray);
  if (Math.random() > p) { sayF(o, ['Hayır!', 'İşime gelmez.', 'Sana güvenmiyorum.']); uiEvent(`<b>${CN[o].n}</b> ittifak teklifini reddetti`, 'bad'); return null; }
  G.gold[pl] -= cost; G.allies.add(o); G.truce.set(lk(pl, o), Infinity);
  sayF(o, ['Dostuz!', 'Omuz omuza!']); uiEvent(`<b>${CN[o].n}</b> artık müttefikin`, 'good'); sfx('pow');
  return null;
}
function canSurrender(o) {
  const pl = G.player; if (o === pl || o === G.zom || G.teamOn || G.fcount[o] === 0 || G.fcount[o] > 2 || G.allies.has(o) || G.fcount[pl] < 4) return false;
  let a = 0, b = 0; for (const i of G.members) { if (G.owner[i] === o) a += G.troops[i]; else if (G.owner[i] === pl) b += G.troops[i]; }
  return b > a * 3;
}
function demandSurrender(o) {
  if (!canSurrender(o)) return false;
  for (const i of G.members) if (G.owner[i] === o) capture(i, G.player, G.troops[i]);
  uiEvent(`<b>${CN[o].n}</b> teslim oldu`, 'good'); return true;
}
function breakAlly(o, byThem) {
  G.allies.delete(o); G.truce.delete(lk(G.player, o)); if (!byThem) G.betray++;
  uiEvent(byThem ? `<b>${CN[o].n}</b> ittifakı bozdu — fazla büyüdün!` : `<b>${CN[o].n}</b> ile ittifakı bozdun`, 'bad'); sayF(o, byThem ? ['Fazla büyüdün!'] : ['Hain!']);
}
function endGame(kind) {
  G.over = kind; G.paused = true;
  if (kind !== 'dom') clearSave(); else saveGame();
  uiEnd(kind);
}

/* ---- kayıt ---- */
function saveGame() {
  if (G.mode !== 'play' || (G.over && G.over !== 'dom') || G.fcount[G.player] === 0) return;
  try {
    const m = G.members, pend = new Float32Array(N);
    for (const u of G.units) pend[u.path[0]] += G.owner[u.path[0]] === u.f ? u.v : 0;
    const gold = {}; for (const f of m) if (G.fcount[f] > 0) gold[f] = Math.round(G.gold[f]);
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      v: 1, map: G.map.id, player: G.player, diff: G.diff, time: Math.round(G.time), dom: G.domShown, gm: G.gmode, tech: G.tech, zom: G.zom, daily: G.daily, al: [...G.allies], bet: G.betray,
      b: m.map(i => G.build[i]), o: m.map(i => G.owner[i]), t: m.map(i => Math.round((G.troops[i] + pend[i]) * 10) / 10), l: m.map(i => G.level[i]), gold, stats: G.stats, n: CN[G.player].n
    }));
  } catch (e) { /* depolama kapalı olabilir */ }
}
function readSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return s && s.v === 1 && mapById(s.map) ? s : null; } catch (e) { return null; } }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
function loadGame(s) {
  const m = mapById(s.map);
  if (!m || s.o.length !== m.ids.length) return false;
  newGame(s.map, s.player, s.diff, s.gm);
  G.fcount.fill(0);
  m.ids.forEach((i, k) => { G.owner[i] = s.o[k]; G.troops[i] = s.t[k]; G.level[i] = s.l[k] || 1; G.build[i] = (s.b && s.b[k]) || 0; G.fcount[s.o[k]]++; });
  G.gold.fill(0); for (const f in s.gold) G.gold[+f] = s.gold[f];
  G.time = s.time || 0; G.stats = s.stats || G.stats; G.domShown = !!s.dom;
  if (s.tech) Object.assign(G.tech, s.tech);
  if (G.gmode === 'zombi') { G.fcol = CN.map(c => c.col); G.zom = -1; if (s.zom >= 0) setZombie(s.zom); }
  G.daily = s.daily || '';
  G.betray = s.bet || 0; for (const o of (s.al || [])) { G.allies.add(o); G.truce.set(lk(G.player, o), Infinity); }
  for (const i of m.ids) G.aiT[i] = G.time + 2 + Math.random() * 5;
  mapDirty = true;
  return G.fcount[G.player] > 0;
}
