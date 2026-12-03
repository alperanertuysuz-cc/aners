'use strict';
/* Topyekûn — çekirdek: durum, simülasyon, yapay zekâ */
const D = window.TY_DATA, CN = D.c, N = CN.length, MW = D.W, MH = D.H;
const DIFFS = {
  kolay: { n: 'Kolay', think: 8, grow: 0.65, margin: 1.5, vs: 0.3, grace: 60, caut: 0.75, multi: 0 },
  normal: { n: 'Normal', think: 5.5, grow: 0.85, margin: 1.3, vs: 0.6, grace: 35, caut: 0.55, multi: 0.3 },
  zor: { n: 'Zor', think: 3.6, grow: 1.1, margin: 1.15, vs: 1.3, grace: 10, caut: 0.4, multi: 1 }
};
const GM = [0, 1, 1.5, 2.1], CM = [0, 1, 1.6, 2.4], DEF = [0, 1, 1.15, 1.3], HOME = 1.15;
const growOf = i => (0.3 + 0.42 * CN[i].p) * GM[G.level[i]];
const goldOf = i => 0.35 + 0.35 * CN[i].p;
const defOf = i => DEF[G.level[i]] * (G.owner[i] === i ? HOME : 1) * (G.shield[i] > 0 ? 2.5 : 1);
const POW = {
  air: { n: 'Hava saldırısı', d: 'Düşman ülkenin askerini yarıya indirir', cost: 80, cd: 18, on: 'enemy' },
  para: { n: 'Takviye', d: 'Kendi ülkene anında asker indirir', cost: 60, cd: 14, on: 'own' },
  shield: { n: 'Kalkan', d: 'Ülkeni 14 sn boyunca 2,5 kat dayanıklı yapar', cost: 70, cd: 22, on: 'own' },
  truce: { n: 'Ateşkes', d: 'Seçtiğin devletle 50 sn saldırmazlık', cost: 90, cd: 30, on: 'enemy' }
};
const SAVE_KEY = 'topyekun.save.v1';
let mapDirty = true;
const dirtyC = []; // sahibi değişen ülkeler: harita katmanında yalnızca bunların çevresi yeniden boyanır
const G = { mode: 'idle', player: -1, units: [], fx: [], speed: 1, paused: false };

const mapById = id => D.maps.find(m => m.id === id);
const lk = (a, b) => a < b ? a * 1000 + b : b * 1000 + a;
const capOf = i => (12 + 22 * CN[i].p) * CM[G.level[i]];
const round5 = v => Math.max(5, Math.round(v / 5) * 5);
const upCost = i => round5((G.level[i] === 1 ? 30 : 80) * (1 + CN[i].p));
const inTruce = (a, b) => G.truce.size > 0 && (G.truce.get(lk(a, b)) || 0) > G.time;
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
  G.cd = { air: 0, para: 0, shield: 0, truce: 0 };
  G.stats = { cap: 0, lost: 0, sent: 0, elim: 0 };
  for (const i of m.ids) { G.owner[i] = i; G.troops[i] = 6 + 6 * CN[i].p; G.level[i] = 1; G.fcount[i] = 1; G.aiT[i] = 5 + Math.random() * 9; }
  mapDirty = true;
}

function newGame(mapId, player, diff) {
  setupMap(mapById(mapId));
  G.player = player; G.diff = diff; G.diffc = DIFFS[diff]; G.mode = 'play'; G.paused = false; G.speed = 1;
  if (diff === 'kolay') G.troops[player] += 6;
  G.gold[player] = 40;
}
function startAttract() {
  setupMap(mapById('dunya'));
  G.player = -1; G.diff = 'normal'; G.diffc = DIFFS.normal; G.mode = 'attract'; G.paused = false; G.speed = 1.6;
}

/* ---- birlik hareketi ---- */
function bfsPath(src, dst, f) {
  if (src === dst) return null;
  const prev = new Int16Array(N).fill(-2); prev[src] = -1; const q = [src];
  for (let h = 0; h < q.length; h++) {
    const u = q[h];
    for (const v of G.adj[u]) {
      if (prev[v] !== -2) continue;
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
  u.dur = Math.max(0.9, Math.min(7, len / 120));
}
function sendWhy(src, dst, f) {
  if (G.owner[src] !== f) return 'Bu ülke senin değil';
  if (G.owner[dst] !== f && inTruce(f, G.owner[dst])) return 'Ateşkes var';
  if (Math.floor(G.troops[src]) < 2) return 'Yeterli asker yok';
  if (!bfsPath(src, dst, f)) return 'Oraya yol yok';
  return null;
}
function send(src, dst, ratio, f) {
  if (src === dst || G.owner[src] !== f) return 0;
  if (G.owner[dst] !== f && inTruce(f, G.owner[dst])) return 0;
  const n = Math.floor(G.troops[src] * ratio);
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
  if (f === G.player) G.stats.sent += n;
  return n;
}
function capture(c, f, rem) {
  const prev = G.owner[c];
  G.owner[c] = f; G.troops[c] = Math.max(1, rem); G.level[c] = Math.max(1, G.level[c] - 1); G.shield[c] = 0;
  G.fcount[prev]--; G.fcount[f]++; G.capN++; if (prev === G.player) mapDirty = true; else dirtyC.push(c);
  if (f === G.player || prev === G.player || Math.random() < 0.3) say(c, f === G.player || Math.random() < 0.7 ? SAY.cap : SAY.capAi);
  const L = G.lab[c];
  G.fx.push({ k: 'ring', x: L.x, y: L.y, t: 0, dur: 0.7, col: CN[f].col });
  if (f === G.player) { G.stats.cap++; uiEvent(`<b>${CN[c].n}</b> artık senin!`, 'good'); sfx('cap'); }
  else if (prev === G.player) { G.stats.lost++; uiEvent(`<b>${CN[f].n}</b>, ${CN[c].n} topraklarını aldı!`, 'bad'); sfx('lost'); }
  if (G.fcount[prev] === 0) {
    if (f === G.player) G.stats.elim++;
    if (G.mode === 'play' && prev !== G.player) uiEvent(`<b>${CN[prev].n}</b> haritadan silindi <i>(${CN[f].n})</i>`, f === G.player ? 'good' : 'info');
  }
}
function arrive(u, c) {
  const o = G.owner[c];
  if (o === u.f) { G.troops[c] += u.v; return; }
  const def = defOf(c);
  G.troops[c] -= u.v / def; G.hit[c] = 0.3;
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
function airstrike(f, c) {
  let from = null, bd = 1e12; const T = G.lab[c];
  for (const i of G.members) if (G.owner[i] === f) { const L = G.lab[i], d = (L.x - T.x) ** 2 + (L.y - T.y) ** 2; if (d < bd) { bd = d; from = L; } }
  if (!from) from = { x: T.x - 300, y: T.y - 200 };
  G.fx.push({
    k: 'plane', ax: from.x, ay: from.y, x: T.x, y: T.y, t: 0, dur: 1.1, col: CN[f].col, done() {
      if (G.owner[c] === f) return;
      G.troops[c] = Math.max(0, G.troops[c] * 0.5 - 3); G.hit[c] = 0.5;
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
  if (k === 'truce' && inTruce(f, G.owner[c])) return 'Zaten ateşkes var';
  G.gold[f] -= cost; G.cd[k] = G.time + P.cd;
  const L = G.lab[c];
  if (k === 'air') airstrike(f, c);
  else if (k === 'para') { const n = Math.round(12 + capOf(c) * 0.35); G.troops[c] += n; G.fx.push({ k: 'text', x: L.x, y: L.y, t: 0, dur: 1, txt: '+' + n, col: '#9be37a' }); G.fx.push({ k: 'ring', x: L.x, y: L.y, t: 0, dur: 0.6, col: '#9be37a' }); }
  else if (k === 'shield') { G.shield[c] = 14; say(c, SAY.shield); }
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
  const by = new Map();
  for (const u of us) {
    if (pl >= 0 && u.f !== pl) { const tg = u.path[u.path.length - 1]; if (G.owner[tg] === pl) { if (th[tg] === 0 && u.t >= 0 && !u.warned) { u.warned = 1; uiThreat(tg); } th[tg] += u.v; } }
    if (u.t < 0) continue;
    const k = u.path[u.seg] * 1000 + u.path[u.seg + 1]; let l = by.get(k); if (!l) by.set(k, l = []); l.push(u);
  }
  let dead = false;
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
  if (tot) say(c, SAY.gather);
  return tot;
}

/* ---- yapay zekâ ---- */
function aiThink(f, dOv) {
  const d = dOv || G.diffc, mine = [];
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
  let up = -1, uv = 0;
  for (const c of mine) if (G.level[c] < 3) { const v = CN[c].p * (G.adj[c].some(n => G.owner[n] !== f) ? 1.3 : 1); if (v > uv) { uv = v; up = c; } }
  if (up >= 0 && G.gold[f] >= upCost(up) && Math.random() < 0.6) { upgrade(up, f); return; }
  if (G.diff === 'zor' && strong >= 0 && G.gold[f] >= 240 && !(G.owner[strong] === G.player && grace) && Math.random() < 0.5) { G.gold[f] -= 160; airstrike(f, strong); }
}

/* ---- ana adım ---- */
function step(dt) {
  G.time += dt;
  const ai = G.diffc.grow, pl = G.player;
  for (const i of G.members) {
    const o = G.owner[i], cap = capOf(i);
    if (G.troops[i] < cap) G.troops[i] = Math.min(cap, G.troops[i] + growOf(i) * (o === pl ? 1 : ai) * dt);
    G.gold[o] += goldOf(i) * dt;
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
  const pc = G.fcount[G.player];
  if (pc === 0 && !G.units.some(u => u.f === G.player)) endGame('lose');
  else if (pc === G.members.length) endGame('win');
  else if (!G.domShown && pc / G.members.length >= 0.7) { G.domShown = true; endGame('dom'); }
  G.saveT -= 0.5;
  if (G.saveT <= 0) { G.saveT = 8; saveGame(); }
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
      v: 1, map: G.map.id, player: G.player, diff: G.diff, time: Math.round(G.time), dom: G.domShown,
      o: m.map(i => G.owner[i]), t: m.map(i => Math.round((G.troops[i] + pend[i]) * 10) / 10), l: m.map(i => G.level[i]), gold, stats: G.stats, n: CN[G.player].n
    }));
  } catch (e) { /* depolama kapalı olabilir */ }
}
function readSave() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return s && s.v === 1 && mapById(s.map) ? s : null; } catch (e) { return null; } }
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
function loadGame(s) {
  const m = mapById(s.map);
  if (!m || s.o.length !== m.ids.length) return false;
  newGame(s.map, s.player, s.diff);
  G.fcount.fill(0);
  m.ids.forEach((i, k) => { G.owner[i] = s.o[k]; G.troops[i] = s.t[k]; G.level[i] = s.l[k] || 1; G.fcount[s.o[k]]++; });
  G.gold.fill(0); for (const f in s.gold) G.gold[+f] = s.gold[f];
  G.time = s.time || 0; G.stats = s.stats || G.stats; G.domShown = !!s.dom;
  for (const i of m.ids) G.aiT[i] = G.time + 2 + Math.random() * 5;
  mapDirty = true;
  return G.fcount[G.player] > 0;
}
