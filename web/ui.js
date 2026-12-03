'use strict';
/* Topyekûn — arayüz, girdi, döngü */
const $ = id => document.getElementById(id);
const IN_APP = /TopyekunApp/.test(navigator.userAgent);
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const STANDALONE = !!navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches);
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
};
const ROWS = Math.ceil(N / D.cols), TR = Math.max(0, CN.findIndex(c => c.id === 'TR'));
function flagCss(el, i) {
  el.style.backgroundSize = `${D.cols * 100}% ${ROWS * 100}%`;
  el.style.backgroundPosition = `${(i % D.cols) / (D.cols - 1) * 100}% ${Math.floor(i / D.cols) / (ROWS - 1) * 100}%`;
}
const fmtT = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/* ---- ses ---- */
let AC = null, muted = LS.get('ty_mute', '0') === '1', lastSfx = {}, vibOn = LS.get('ty_vib', '1') === '1';
const VIB = { cap: 25, lost: [40, 50, 40], alarm: 35, boom: 70, win: [30, 60, 30, 60, 80], lose: 120 };
try { Object.assign(OPT, JSON.parse(LS.get('ty_opt', '{}')) || {}); } catch (e) { }
const SFX = {
  click: [[420, 0.05, 'triangle', 0.12]], send: [[520, 0.06, 'triangle', 0.14], [700, 0.07, 'triangle', 0.12]],
  cap: [[523, 0.09, 'square', 0.1], [659, 0.09, 'square', 0.1], [784, 0.16, 'square', 0.1]],
  lost: [[392, 0.11, 'sawtooth', 0.09], [311, 0.11, 'sawtooth', 0.09], [233, 0.2, 'sawtooth', 0.09]],
  pow: [[300, 0.07, 'square', 0.1], [600, 0.12, 'square', 0.1]], alarm: [[700, 0.08, 'square', 0.09], [470, 0.13, 'square', 0.09]], boom: [[110, 0.25, 'sawtooth', 0.2], [70, 0.3, 'square', 0.14]],
  win: [[523, 0.12, 'square', 0.1], [659, 0.12, 'square', 0.1], [784, 0.12, 'square', 0.1], [1047, 0.35, 'square', 0.1]],
  lose: [[330, 0.2, 'sawtooth', 0.1], [262, 0.2, 'sawtooth', 0.1], [196, 0.45, 'sawtooth', 0.1]]
};
function sfx(k) {
  if (G.mode === 'attract') return;
  if (vibOn && VIB[k] && navigator.vibrate) { try { navigator.vibrate(VIB[k]); } catch (e) { } }
  if (muted) return;
  const now = performance.now(); if (now - (lastSfx[k] || 0) < 90) return; lastSfx[k] = now;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    let t = AC.currentTime;
    for (const [f, d, type, vol] of SFX[k]) {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (k === 'boom') o.frequency.exponentialRampToValueAtTime(40, t + d);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02); t += d * 0.85;
    }
  } catch (e) { }
}
function muteLabel() { const t = muted ? 'Ses: Kapalı' : 'Ses: Açık'; $('bMute').textContent = t; $('zMute').textContent = t; $('zMusic').textContent = musicOn ? 'Marş: Açık' : 'Marş: Kapalı'; $('zVib').textContent = vibOn ? 'Titreşim: Açık' : 'Titreşim: Kapalı'; }
/* marş: davul + bas, WebAudio ile üretilir (ses dosyası yok) */
let musicOn = LS.get('ty_music', '0') === '1', musT = 0, musStep = 0, noiseBuf = null;
function musHit(t, kind, f) {
  const g = AC.createGain(); g.connect(AC.destination);
  if (kind === 'k' || kind === 'b') { const o = AC.createOscillator(); o.type = kind === 'k' ? 'sine' : 'triangle'; o.frequency.setValueAtTime(kind === 'k' ? 130 : f, t); if (kind === 'k') o.frequency.exponentialRampToValueAtTime(45, t + 0.14); g.gain.setValueAtTime(kind === 'k' ? 0.3 : 0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + (kind === 'k' ? 0.18 : 0.26)); o.connect(g); o.start(t); o.stop(t + 0.3); return; }
  if (!noiseBuf) { noiseBuf = AC.createBuffer(1, 4410, 44100); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = AC.createBufferSource(), hp = AC.createBiquadFilter(); s.buffer = noiseBuf; hp.type = 'highpass'; hp.frequency.value = 1800;
  g.gain.setValueAtTime(kind === 's' ? 0.13 : 0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + (kind === 's' ? 0.11 : 0.05)); s.connect(hp).connect(g); s.start(t); s.stop(t + 0.12);
}
setInterval(() => {
  if (!musicOn || muted || !AC || AC.state !== 'running') return;
  if (G.mode !== 'play' || G.paused) { musT = 0; return; }
  if (musT < AC.currentTime) { musT = AC.currentTime + 0.06; musStep = 0; }
  while (musT < AC.currentTime + 0.35) {
    const s = musStep % 16, bar = Math.floor(musStep / 16) % 4;
    if (s === 0 || s === 8 || s === 10) musHit(musT, 'k'); if (s === 4 || s === 12) musHit(musT, 's'); if (s === 7 || s === 14 || s === 15 || (bar === 3 && s >= 12)) musHit(musT, 'g');
    if (s % 4 === 0) musHit(musT, 'b', [55, 55, 65.41, 49][bar] * (s === 8 ? 1.5 : 1));
    musT += 60 / 108 / 4; musStep++;
  }
}, 110);
function toggleMusic() { musicOn = !musicOn; LS.set('ty_music', musicOn ? '1' : '0'); try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { } muteLabel(); }
function toggleMute() { muted = !muted; LS.set('ty_mute', muted ? '1' : '0'); muteLabel(); sfx('click'); }

/* ---- ekranlar ---- */
const SCREENS = ['title', 'maps', 'how', 'pause', 'end', 'tech', 'looks', 'states', 'rules', 'ios'];
function show(id) { for (const s of SCREENS) $(s).classList.toggle('show', s === id); }
function toast(txt) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = txt; document.body.appendChild(d); setTimeout(() => d.remove(), 950); }
function uiEvent(html, kind) {
  const f = $('feed'), d = document.createElement('div'); d.className = kind || 'info'; d.innerHTML = html; f.appendChild(d);
  while (f.children.length > 4) f.firstChild.remove();
  setTimeout(() => d.classList.add('out'), 4200); setTimeout(() => d.remove(), 4800);
}
/* kariyer: rütbe ve toplamlar */
const RANKS = [[0, 'Er'], [150, 'Onbaşı'], [400, 'Çavuş'], [900, 'Teğmen'], [1800, 'Yüzbaşı'], [3200, 'Albay'], [5200, 'General'], [8000, 'Mareşal']];
let car = { xp: 0, games: 0, wins: 0, cap: 0, elim: 0 }; try { Object.assign(car, JSON.parse(LS.get('ty_car', '{}')) || {}); } catch (e) { }
const rankOf = xp => { let r = RANKS[0][1], nx = null; for (const [t, n] of RANKS) { if (xp >= t) r = n; else { nx = t; break; } } return [r, nx]; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function rankLine() { const [r, nx] = rankOf(car.xp); $('rank').innerHTML = `Rütbe <b>${r}</b> · ${car.xp} XP${nx ? ` / ${nx}` : ''} · ${car.wins} zafer · ${car.cap} fetih${wins.dunya && (wins.dunya.kolay || wins.dunya.normal || wins.dunya.zor) ? ' · <b>Dünya Fatihi</b>' : ''}`; $('bDaily').textContent = LS.get('ty_daily', '') === today() ? 'Günün Savaşı ✓' : 'Günün Savaşı'; }
function uiWeather() {
  const k = G.wx.k; $('wxo').className = k || ''; $('wx').classList.toggle('hidden', !k);
  if (k) { $('wx').textContent = `${WX[k].n}: ${WX[k].d}`; uiEvent(`<b>${WX[k].n}</b> bastırdı: ${WX[k].d}`, k === 'bereket' ? 'good' : 'info'); }
}
let howFrom = 'title', lastAlarm = 0, lastTap = { hit: -1, t: 0 }, chatAt = 0;
function uiThreat(c) { const now = performance.now(); if (now - lastAlarm > 2500) { lastAlarm = now; sfx('alarm'); } say(c, SAY.hit); }
/* yıldızlar: harita başına kolay / normal / zor zaferleri */
let wins = {}; try { wins = JSON.parse(LS.get('ty_wins', '{}')) || {}; } catch (e) { wins = {}; }
function refreshStars() {
  let tot = 0;
  for (const el of document.querySelectorAll('.stars')) { const w = wins[el.dataset.m] || {}; ['kolay', 'normal', 'zor'].forEach((d, k) => { el.children[k].classList.toggle('on', !!w[d]); if (w[d]) tot++; }); el.children[3].classList.toggle('on', !!w.efsane); el.children[4].textContent = w.t ? 'En iyi ' + fmtT(w.t) : ''; }
  $('foot').textContent = `Aners · Topyekûn 3.4 · ${tot}/${D.maps.length * 3} yıldız`;
}
function showMaps() { refreshStars(); show('maps'); }
function goTitle() {
  startAttract(); camPadB = 0; UIS.sel = -1; UIS.pick = -1; UIS.drag = null; setPower(null);
  $('hud').classList.add('hidden'); $('pick').classList.remove('show'); show('title'); refreshStars(); rankLine(); $('wxo').className = '';
  const s = readSave(); $('bCont').classList.toggle('hidden', !s);
  if (s) $('bCont').textContent = `Devam Et · ${s.n || ''}`;
  fitRect(3250, 650, 5700, 1950, 0, 0, 0);
}
function buildMaps() {
  const grid = $('mapGrid');
  for (const m of D.maps) {
    const b = document.createElement('button'); b.className = 'mcard';
    const c = document.createElement('canvas'); c.width = 400; c.height = 225; b.appendChild(c);
    const info = document.createElement('div'); info.innerHTML = `<b>${m.n}<span>${m.ids.length} ülke</span></b><small>${m.d}</small><em class="stars" data-m="${m.id}" title="Kolay · Normal · Zor zaferleri"><i></i><i></i><i></i><i class="ef" title="Efsane zaferi"></i><span></span></em>`; b.appendChild(info);
    const g = c.getContext('2d'), v = m.view, k = Math.min(400 / (v[2] - v[0]), 225 / (v[3] - v[1])) * 0.96, mem = new Set(m.ids);
    g.fillStyle = SEA; g.fillRect(0, 0, 400, 225);
    g.setTransform(k, 0, 0, k, 200 - (v[0] + v[2]) / 2 * k, 112.5 - (v[1] + v[3]) / 2 * k);
    g.fillStyle = DECOR; g.fill(decorP[2]);
    for (const i of ORDER) { g.fillStyle = mem.has(i) ? CN[i].col : DECOR; g.fill(geo[i].p[2], 'evenodd'); }
    g.strokeStyle = INK; g.lineWidth = 0.8 / k; for (const i of ORDER) if (mem.has(i)) g.stroke(geo[i].p[2]);
    b.onclick = () => { sfx('click'); enterPick(m.id); };
    grid.appendChild(b);
  }
}
let pickDiff = LS.get('ty_diff', 'normal'); if (!DIFFS[pickDiff]) pickDiff = 'normal';
let pickMode = LS.get('ty_mode', 'klasik'); if (!MODES[pickMode]) pickMode = 'klasik';
let accId = LS.get('ty_acc', 'kask'); if (!ACCS.some(a => a.id === accId)) accId = 'kask';
const totalStars = () => { let t = 0; for (const m in wins) for (const d of ['kolay', 'normal', 'zor']) if (wins[m][d]) t++; return t; };
function enterPick(mapId) {
  const m = mapById(mapId); setupMap(m);
  G.mode = 'pick'; G.player = -1; G.diffc = DIFFS.normal;
  UIS.pick = G.inMap[TR] ? TR : m.rec; UIS.sel = -1;
  show(null); $('pick').classList.add('show'); $('pTitle').textContent = `${m.n} — ülkeni seç`;
  pickUpdate();
  const v = m.view, bh = document.querySelector('.pickBox').offsetHeight + 24; camPadB = bh; fitRect(v[0], v[1], v[2], v[3], 0, 50, bh);
  const py = w2sy(G.lab[UIS.pick].y), lim = VH - bh - 36; // seçili ülke kutunun altında kalmasın
  if (py > lim) { cam.y += (py - lim) / cam.s; clampCam(); cc.s = -1; }
}
function pickUpdate() {
  const i = UIS.pick, c = CN[i]; flagCss($('pFlag'), i); $('pName').textContent = c.n;
  const n = Math.max(1, Math.min(5, Math.round((c.p - 0.6) / 1.5 * 4) + 1));
  $('pInfo').innerHTML = `Güç <span class="pips">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= n ? 'on' : ''}"></i>`).join('')}</span> · ${G.adj[i].length} komşu · <b>${TRAIT[G.trait[i]].n}</b> (${TRAIT[G.trait[i]].d})`;
  for (const b of $('pDiff').children) b.classList.toggle('on', b.dataset.d === pickDiff);
  for (const b of $('pMode').children) b.classList.toggle('on', b.dataset.m === pickMode);
  $('pModeInfo').textContent = MODES[pickMode].d;
}
function focusPlayer() {
  const L = G.lab[G.player]; let x0 = L.x, x1 = L.x, y0 = L.y, y1 = L.y;
  for (const n of G.adj[G.player]) { const M = G.lab[n]; if (Math.abs(M.x - L.x) > MW / 2) continue; x0 = Math.min(x0, M.x); x1 = Math.max(x1, M.x); y0 = Math.min(y0, M.y); y1 = Math.max(y1, M.y); }
  fitRect(x0, y0, x1, y1, 110, 70, 110); cam.s = Math.max(0.3, Math.min(1.15, cam.s)); clampCam();
}
function enterPlay() {
  camPadB = 0; show(null); $('pick').classList.remove('show'); $('hud').classList.remove('hidden'); $('feed').innerHTML = '';
  UIS.sel = -1; UIS.pick = -1; UIS.drag = null; setPower(null); cardKey = ''; miniCap = -1; miniMap = null;
  flagCss($('meFlag'), G.player); $('meName').textContent = CN[G.player].n;
  if (sheetN) { buildSprites(); if (ACCS.find(a => a.id === accId).need <= totalStars()) applyAcc(G.player, accId); }
  $('clock').classList.toggle('hidden', G.gmode !== 'sureli'); $('wxo').className = ''; $('wx').classList.add('hidden');
  if (G.zom >= 0) { zombify(G.zom); uiEvent(`<b>${CN[G.zom].n}</b> topraklarında salgın başladı — zombiler geliyor!`, 'bad'); }
  $('bSpeed').textContent = G.speed + '×';
  focusPlayer(); hudAt = 0; domAt = 0; mapDirty = true; G.xpDone = false;
  G.auto = LS.get('ty_auto', '0') === '1'; $('bAuto').classList.toggle('on', G.auto);
  G.autoB = LS.get('ty_autob', '0') === '1'; $('bAutoB').classList.toggle('on', G.autoB);
  G.res = [0, 0.25, 0.5].includes(+LS.get('ty_res', '0.25')) ? +LS.get('ty_res', '0.25') : 0.25; defLabel();
}

/* ---- oyun arayüzü ---- */
const ICON = {
  air: '<svg viewBox="0 0 24 24"><path d="M12 2l2 7 8 4v2l-8-2-.5 6 2.5 2v1l-4-1-4 1v-1l2.5-2-.5-6-8 2v-2l8-4z" fill="#14110d"/></svg>',
  para: '<svg viewBox="0 0 24 24" fill="none" stroke="#14110d" stroke-width="2" stroke-linejoin="round"><path d="M3 11a9 9 0 0118 0z" fill="#3f9c58"/><path d="M3 11l8 7M21 11l-8 7M12 11v7"/><rect x="9.5" y="17.5" width="5" height="4.5" fill="#f6ebcf"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 2l8 3v6c0 5.5-3.5 9.5-8 11-4.500-1.500-8-5.500-8-11V5z" fill="#6fb7e6" stroke="#14110d" stroke-width="2" stroke-linejoin="round"/></svg>',
  sabo: '<svg viewBox="0 0 24 24" stroke="#14110d" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="14.5" r="6.5" fill="#14110d"/><path d="M15 9.5l3-3" fill="none"/><path d="M19 4l1-1.5M20.500 6.500l2 .5M18 3l-.5-2" stroke="#e2472f" fill="none"/></svg>',
  nuke: '<svg viewBox="0 0 24 24" stroke="#14110d" stroke-width="2" stroke-linejoin="round"><path d="M12 2c3 2.500 4.500 6 4.500 10v5h-9v-5C7.500 8 9 4.500 12 2z" fill="#e2472f"/><path d="M7.500 13L4 17v3l3.500-2M16.500 13L20 17v3l-3.500-2M10 20l2 2.500L14 20" fill="#f2b632"/></svg>',
  truce: '<svg viewBox="0 0 24 24" stroke="#14110d" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M6 3v19"/><path d="M6 4h13l-3 4.5 3 4.500H6z" fill="#fff"/></svg>'
};
function buildPowers() {
  const box = $('powers');
  for (const k in POW) {
    const b = document.createElement('button'); b.className = 'pw'; b.dataset.k = k; b.title = `${POW[k].n} — ${POW[k].d}`; b.setAttribute('aria-label', POW[k].n);
    b.innerHTML = ICON[k] + `<span></span><div class="cdm"></div>`;
    b.onclick = () => onPower(k); box.appendChild(b);
  }
}
function setPower(k) {
  UIS.power = k; UIS.hover = -1;
  for (const b of $('powers').children) b.classList.toggle('on', b.dataset.k === k);
  hintRender();
}
function onPower(k) {
  if (G.mode !== 'play' || G.paused || G.fcount[G.player] === 0) return;
  if (UIS.power === k) { setPower(null); return; }
  const sel = UIS.sel, P = POW[k];
  if (sel >= 0 && (P.on === 'own') === (G.owner[sel] === G.player)) { const err = usePower(k, sel); if (err) toast(err); hudAt = 0; return; }
  if (G.cd[k] > G.time) { toast('Henüz hazır değil'); return; }
  if (G.gold[G.player] < powCost(k)) { toast(`Altın yetmiyor (${powCost(k)})`); return; }
  sfx('click'); setPower(k);
}
let tut = +LS.get('ty_tut', '0') || 0, tutT = 0;
const TUT = [
  'Kendi ülkenden bir komşuya <b>sürükle</b> — askerlerin yola çıkar.',
  'Hedeftekinden <b>fazla</b> asker gönderirsen ülke senin olur. Sarı sayılar senin.',
  'Ülkene dokunup <b>Geliştir</b>\'e bas: üretim ve kapasite artar. Altınla alttaki güçleri de kullan.'
];
function tutStep(n) { if (tut === n - 1) { tut = n; tutT = performance.now(); LS.set('ty_tut', String(n)); hintRender(); } }
function hintRender() {
  const h = $('hint'); let txt = '';
  if (UIS.power) txt = `<b>${POW[UIS.power].n}:</b> ${POW[UIS.power].on === 'own' ? 'kendi ülkene' : 'bir düşman ülkeye'} dokun · vazgeçmek için tekrar bas`;
  else if (G.mode === 'play' && G.over === 'lose') txt = 'İzleme modu — menü için duraklat düğmesine bas';
  else if (G.mode === 'play' && tut < 3) txt = TUT[tut];
  h.innerHTML = txt; h.classList.toggle('hidden', !txt);
}
function select(i) { UIS.sel = i; cardKey = ''; hudAt = 0; if (i >= 0) sfx('click'); }
let cardKey = '', hudAt = 0, domAt = 0, misHtml = '';
function cardUpdate() {
  const i = UIS.sel, card = $('card');
  if (i < 0 || G.mode !== 'play') { card.classList.add('hidden'); return; }
  card.classList.remove('hidden');
  const o = G.owner[i], pl = G.player, mine = o === pl, lvl = G.level[i], cap = capOf(i), t = G.troops[i], key = i + ':' + o;
  if (key !== cardKey) {
    cardKey = key; flagCss($('cFlag'), o); $('cName').textContent = CN[i].n; card.style.setProperty('--fc', G.fcol[o]);
    $('cSub').textContent = o === i ? (mine ? 'Başkentin · +%15 savunma' : 'Başkent · +%15 savunma') : (mine ? 'Fethettiğin toprak' : `İşgalci: ${CN[o].n}`);
  }
  $('cTroop').textContent = `${Math.floor(t)} / ${Math.round(cap)}`;
  $('cBar').style.width = Math.min(100, t / cap * 100) + '%';
  $('cLvl').textContent = 'Seviye ' + lvl + (lvl >= 3 ? ' (azami)' : '');
  $('cProd').textContent = '+' + growOf(i).toFixed(1) + ' asker/sn';
  const up = $('cUp'), tip = $('cTip');
  up.classList.toggle('hidden', !mine || lvl >= 3); tip.classList.toggle('hidden', mine);
  $('cGather').classList.toggle('hidden', !mine || !G.adj[i].some(n => G.owner[n] === pl));
  const br = $('cBuild'), bi = $('cBInfo'); br.classList.toggle('hidden', !mine);
  for (const b of br.children) b.classList.toggle('on', +b.dataset.b === G.build[i]);
  bi.textContent = G.build[i] ? `${BUILD[G.build[i]].n}: ${BUILD[G.build[i]].d}` : (mine ? `Yapı kur · ${buildCost(i)} altın` : '');
  if (mine && lvl < 3) { const c = upCost(i); up.textContent = `Geliştir · ${c} altın`; up.disabled = G.gold[pl] < c; }
  $('cSurr').classList.toggle('hidden', mine || !canSurrender(o));
  $('cMass').classList.toggle('hidden', mine || inTruce(pl, o) || !G.adj[i].some(n => G.owner[n] === pl));
  const al = $('cAlly'), ally = G.allies.has(o); al.classList.toggle('hidden', mine || G.teamOn);
  if (!mine && !G.teamOn) al.textContent = ally ? 'İttifakı boz' : `İttifak teklif et · ${allyCost(o)} altın`;
  if (!mine) tip.textContent = G.teamOn && G.team[o] === G.team[pl] ? 'Aynı bloktasınız: birbirinize saldıramazsınız.' : ally ? 'Müttefik: birbirinize saldıramazsınız.' : inTruce(pl, o) ? `Ateşkes: ${Math.ceil(G.truce.get(lk(pl, o)) - G.time)} sn kaldı` : 'Saldırmak için kendi ülkenden buraya sürükle.';
}
function hudTick(now) {
  if (now - hudAt < 200) return; hudAt = now;
  const pl = G.player; let tr = 0;
  for (const i of G.members) if (G.owner[i] === pl) tr += G.troops[i];
  for (const u of G.units) if (u.f === pl) tr += u.v;
  $('hud').classList.toggle('spect', G.fcount[pl] === 0);
  $('sLand').textContent = `${G.fcount[pl]}/${G.members.length}`; $('sTroop').textContent = Math.floor(tr); $('sGold').textContent = Math.floor(G.gold[pl]);
  for (const b of $('powers').children) {
    const k = b.dataset.k, cost = powCost(k, k === 'truce' && UIS.sel >= 0 && G.owner[UIS.sel] !== pl ? UIS.sel : null);
    b.children[1].textContent = cost; b.classList.toggle('poor', G.gold[pl] < cost);
    b.children[2].style.transform = `scaleY(${Math.max(0, Math.min(1, (G.cd[k] - G.time) / POW[k].cd))})`;
  }
  cardUpdate();
  if (tut === 1 && G.stats.cap > 0) tutStep(2);
  if (tut === 2 && now - tutT > 12000) tutStep(3);
  if (now - domAt > 600) {
    domAt = now;
    const top = G.members.filter(f => G.fcount[f] > 0).sort((a, b) => G.fcount[b] - G.fcount[a]).slice(0, 7);
    if (pl >= 0 && G.fcount[pl] > 0 && !top.includes(pl)) top[top.length - 1] = pl;
    if (G.teamOn) { const tc = [0, 0, 0, 0]; for (const f of G.members) tc[G.team[f] - 1] += G.fcount[f]; $('dom').innerHTML = tc.map((n, k) => n ? `<i class="${k === 0 ? 'me' : ''}" style="width:${n / G.members.length * 100}%;background-color:${TEAMC[k]}" title="${TEAMN[k]}: ${n}"></i>` : '').join(''); }
    else $('dom').innerHTML = top.map(f => `<i class="${f === pl ? 'me' : ''}" style="width:${G.fcount[f] / G.members.length * 100}%;background-color:${CN[f].col}" title="${CN[f].n}: ${G.fcount[f]}"></i>`).join('');
    if (G.gmode === 'sureli') $('clock').textContent = fmtT(Math.max(0, TIME_LIMIT - G.time));
    if (G.wx.k) $('wx').textContent = `${WX[G.wx.k].n}: ${WX[G.wx.k].d} · ${Math.max(0, Math.ceil(G.wx.until - G.time))} sn`;
  }
}
function openPause() {
  if (G.mode !== 'play') return;
  G.paused = true; saveGame();
  $('pzInfo').textContent = `${CN[G.player].n} (${TRAIT[G.trait[G.player]].n}: ${TRAIT[G.trait[G.player]].d}) · ${G.map.n} · ${MODES[G.gmode].n} · ${G.diffc.n} · ${fmtT(G.time)}`;
  show('pause');
}
function uiEnd(kind) {
  const c = CN[G.player].n, st = G.stats;
  const good = kind === 'win' || kind === 'dom' || kind === 'timewin';
  if (good) { const w = wins[G.map.id] = wins[G.map.id] || {}; w[G.diff] = 1; if (G.diff === 'efsane') w.zor = 1; if (kind !== 'timewin' && (!w.t || G.time < w.t)) w.t = Math.round(G.time); LS.set('ty_wins', JSON.stringify(wins)); }
  const T = { timewin: ['Süre doldu — kazandın!', `Sekiz dakikanın sonunda en çok toprak ${c} elinde.`], timelose: ['Süre doldu', 'Sekiz dakikanın sonunda bir rakibin senden çok toprağı vardı.'], win: ['Topyekûn zafer!', `Haritada senden başka top kalmadı. ${G.map.n} artık ${c}.`], dom: ['Hâkimiyet senin', 'Haritanın yüzde yetmişi elinde. Burada bırakabilir ya da son topa kadar devam edebilirsin.'], lose: ['Haritadan silindin', `${c} tarihe karıştı. Bir dahaki sefere sınırlarını boş bırakma.`] }[kind];
  if (G.zom >= 0 && kind === 'win' && G.fcount[G.zom] === 0) { T[0] = 'Salgın bitti!'; T[1] = `Zombiler haritadan temizlendi. ${c} dünyayı kurtardı.`; }
  if (G.zom >= 0 && kind === 'lose' && G.fcount[G.player] > 0) { T[0] = 'Dünya zombilere kaldı'; T[1] = 'Salgın haritanın çoğunu yuttu.'; }
  const dm = { kolay: 0.6, normal: 1, zor: 1.6, efsane: 2.4 }[G.diff] || 1, daily = good && G.daily === today() && LS.get('ty_daily', '') !== G.daily;
  const xp = G.xpDone ? 0 : Math.round(st.cap * 10 + st.elim * 15 + (good ? 120 * dm : 0) + (daily ? 150 : 0)), r0 = rankOf(car.xp)[0];
  if (xp) { G.xpDone = true; car.xp += xp; car.games++; car.cap += st.cap; car.elim += st.elim; if (good) car.wins++; LS.set('ty_car', JSON.stringify(car)); }
  if (daily) LS.set('ty_daily', G.daily);
  const r1 = rankOf(car.xp)[0];
  $('eTitle').textContent = T[0]; $('eText').textContent = T[1] + (xp ? ` +${xp} XP${daily ? ' (günün savaşı dahil)' : ''}.` : '') + (r1 !== r0 ? ` Terfi: ${r1}!` : '');
  $('eStats').innerHTML = [[st.cap, 'fethedilen ülke'], [st.lost, 'kaybedilen ülke'], [st.elim, 'silinen devlet'], [fmtT(G.time), 'süre']].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
  // toprak grafiği
  const ch = $('eChart'), cg = ch.getContext('2d'), H = G.hist, n = H.p.length, W = ch.width, Hh = ch.height;
  cg.clearRect(0, 0, W, Hh);
  if (n > 1) {
    const mxv = Math.max(2, ...H.p, ...H.l), X = k => 16 + k / (n - 1) * (W - 32), Y = v => Hh - 14 - v / mxv * (Hh - 30);
    cg.lineJoin = 'round'; cg.lineCap = 'round';
    for (const [arr, col, lw] of [[H.l, '#14110d', 5], [H.p, '#e2472f', 7]]) { cg.strokeStyle = col; cg.lineWidth = lw; cg.beginPath(); arr.forEach((v, k) => k ? cg.lineTo(X(k), Y(v)) : cg.moveTo(X(k), Y(v))); cg.stroke(); }
  }
  ch.classList.toggle('hidden', n < 2); ch.nextElementSibling.classList.toggle('hidden', n < 2);
  if (good) {
    const cf = document.createElement('div'); cf.className = 'confetti'; const cols = ['#e2472f', '#f2b632', '#3f9c58', '#f6ebcf', '#6fb7e6'];
    for (let k = 0; k < 44; k++) { const p = document.createElement('i'); p.style.left = Math.random() * 100 + '%'; p.style.background = cols[k % 5]; p.style.animationDelay = Math.random() * 0.9 + 's'; p.style.transform = `rotate(${Math.random() * 360}deg)`; cf.appendChild(p); }
    document.body.appendChild(cf); setTimeout(() => cf.remove(), 4200);
  }
  const box = $('eBtns'); box.innerHTML = '';
  const btn = (txt, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = txt; b.onclick = fn; box.appendChild(b); };
  const mapId = G.map.id, pl = G.player, df = G.diff, gm = G.gmode;
  if (kind === 'dom') btn('Devam Et', 'red', () => { G.over = null; G.paused = false; show(null); });
  if (kind === 'timelose') btn('Tekrar Dene', 'red', () => { newGame(mapId, pl, df, gm); enterPlay(); hintRender(); });
  if (kind === 'lose') { btn('Tekrar Dene', 'red', () => { newGame(mapId, pl, df, gm); enterPlay(); hintRender(); }); btn('İzle', '', () => { G.paused = false; UIS.sel = -1; show(null); hintRender(); }); }
  if (kind === 'win' || kind === 'timewin') btn('Yeni Savaş', 'red', () => { goTitle(); showMaps(); });
  btn('Paylaş', '', () => {
    const txt = `Topyekûn: ${c} ile ${G.map.n} (${MODES[G.gmode].n}, ${G.diffc.n}) — ${T[0]} ${st.cap} fetih, ${fmtT(G.time)}. https://topyekun.vercel.app`;
    if (navigator.share) navigator.share({ text: txt }).catch(() => { });
    else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => toast('Panoya kopyalandı'), () => toast('Kopyalanamadı'));
    else toast('Paylaşım desteklenmiyor');
  });
  btn('Ana Menü', '', goTitle);
  show('end'); sfx(good ? 'win' : 'lose');
}

/* ---- girdi ---- */
const ptr = new Map(); let gest = null;
function doSend(srcs, target) {
  const pl = G.player; let tot = 0, why = null;
  for (const s of srcs) { const n = send(s, target, UIS.ratio, pl); if (!n) why = why || sendWhy(s, target, pl); tot += n; }
  if (tot) { sfx('send'); tutStep(1); } else toast(why || 'Gönderilemedi');
  return tot;
}
function doGather(c) {
  if (gather(c, G.player, UIS.ratio)) { sfx('send'); tutStep(1); } else toast('Komşu toprağında asker yok');
}
function doMass(c) {
  // komşu bütün topraklardan aynı hedefe saldırı (kendi ülkense toplanma)
  if (c < 0 || G.fcount[G.player] === 0) return;
  if (G.owner[c] === G.player) { doGather(c); return; }
  if (inTruce(G.player, G.owner[c])) { toast('Dost toprağı — saldıramazsın'); return; }
  if (gather(c, G.player, UIS.ratio)) { sfx('send'); tutStep(1); } else toast('Komşu toprağından gönderecek asker yok');
}
function tap(hit) {
  if (G.mode === 'pick') { if (hit >= 0) { UIS.pick = hit; pickUpdate(); sfx('click'); } return; }
  if (G.mode !== 'play') return;
  const pl = G.player;
  if (UIS.power) { if (hit < 0) { setPower(null); return; } const err = usePower(UIS.power, hit); if (err) toast(err); else setPower(null); hudAt = 0; return; }
  if (hit < 0) { select(-1); return; }
  const tnow = performance.now();
  if (G.owner[hit] === pl && lastTap.hit === hit && tnow - lastTap.t < 380) { lastTap.t = 0; UIS.sel = hit; cardKey = ''; doGather(hit); return; }
  lastTap = { hit, t: tnow };
  if (UIS.sel >= 0 && UIS.sel !== hit && G.owner[UIS.sel] === pl && G.owner[hit] !== pl) { if (doSend([UIS.sel], hit)) return; select(hit); return; }
  select(UIS.sel === hit ? -1 : hit);
}
cv.addEventListener('pointerdown', e => {
  if (G.mode !== 'play' && G.mode !== 'pick') return;
  try { cv.setPointerCapture(e.pointerId); } catch (err) { }
  ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptr.size === 2) { const [a, b] = [...ptr.values()]; gest = { mode: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; UIS.drag = null; return; }
  if (ptr.size > 2) return;
  const hit = pickCountry(e.clientX, e.clientY);
  gest = { mode: 'pan', sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, hit, rc: e.button === 2 };
  if (!gest.rc && G.mode === 'play' && !UIS.power && !G.paused && hit >= 0 && G.owner[hit] === G.player) { gest.mode = 'drag'; UIS.drag = { src: [hit], x: e.clientX, y: e.clientY, target: -1, ok: false, moved: false }; }
});
cv.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId);
  if (!p || !gest) { if (e.pointerType === 'mouse' && (G.mode === 'play' || G.mode === 'pick')) { UIS.hover = pickCountry(e.clientX, e.clientY); cv.style.cursor = UIS.hover >= 0 ? 'pointer' : 'grab'; } return; }
  p.x = e.clientX; p.y = e.clientY;
  if (gest.mode === 'pinch') {
    if (ptr.size < 2) return; const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mxn = (a.x + b.x) / 2, myn = (a.y + b.y) / 2;
    zoomAt(mxn, myn, d / gest.d0); cam.x -= (mxn - gest.mx) / cam.s; cam.y -= (myn - gest.my) / cam.s; clampCam();
    gest.d0 = d; gest.mx = mxn; gest.my = myn; return;
  }
  if (!gest.moved && Math.hypot(e.clientX - gest.sx, e.clientY - gest.sy) > 8) gest.moved = true;
  if (gest.mode === 'pan') { if (gest.moved) { cam.x -= (e.clientX - gest.lx) / cam.s; cam.y -= (e.clientY - gest.ly) / cam.s; clampCam(); } gest.lx = e.clientX; gest.ly = e.clientY; }
  else if (gest.mode === 'drag' && UIS.drag) {
    const d = UIS.drag, pl = G.player; d.x = e.clientX; d.y = e.clientY; d.moved = gest.moved;
    const h = pickCountry(e.clientX, e.clientY);
    if (h >= 0 && G.owner[h] === pl && !d.src.includes(h)) d.src.push(h);
    d.target = (h >= 0 && !(d.src.length === 1 && d.src[0] === h)) ? h : -1;
    d.ok = d.target >= 0 && d.src.some(s => s !== d.target && !sendWhy(s, d.target, pl));
  }
});
function pointerEnd(e, cancel) {
  ptr.delete(e.pointerId);
  if (!gest) return;
  if (gest.mode === 'pinch') { if (ptr.size === 1) { const p = [...ptr.values()][0]; gest = { mode: 'pan', sx: p.x, sy: p.y, lx: p.x, ly: p.y, moved: true, hit: -1 }; } else if (ptr.size === 0) gest = null; return; }
  const g = gest, d = UIS.drag; gest = null; UIS.drag = null;
  if (cancel) return;
  if (g.mode === 'drag') { if (d && d.moved) { if (d.target >= 0) doSend(d.src.filter(s => s !== d.target), d.target); } else tap(g.hit); }
  else if (!g.moved) { if (g.rc) { if (G.mode === 'play' && !G.paused) doMass(g.hit); } else tap(g.hit); }
}
cv.addEventListener('pointerup', e => pointerEnd(e, false));
cv.addEventListener('pointercancel', e => pointerEnd(e, true));
cv.addEventListener('wheel', e => { if (G.mode !== 'play' && G.mode !== 'pick') return; e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0016)); }, { passive: false });
cv.addEventListener('contextmenu', e => e.preventDefault());
function setRatio(r) { UIS.ratio = r; for (const b of $('ratio').children) b.classList.toggle('on', +b.dataset.r === r); }
window.addEventListener('keydown', e => {
  if (G.mode !== 'play') return;
  if (e.code === 'Space') { e.preventDefault(); if ($('pause').classList.contains('show')) { show(null); G.paused = false; } else if (!G.over || G.over === 'lose') openPause(); }
  else if (e.key === 'Escape') { if (UIS.power) setPower(null); else select(-1); }
  else if ('1234'.includes(e.key)) setRatio([0.25, 0.5, 0.75, 1]['1234'.indexOf(e.key)]);
  else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
    const k = e.key.toLowerCase(), pw = 'zxcvbn'.indexOf(k);
    if (pw >= 0 && k.length === 1) onPower(Object.keys(POW)[pw]);
    else if (k === 'g' && UIS.sel >= 0) doMass(UIS.sel);
    else if (k === 'u' && UIS.sel >= 0 && G.owner[UIS.sel] === G.player) $('cUp').click();
    else if (k === 'r') $('bTech').click();
    else if (k === '+' || k === '=') zoomAt(VW / 2, VH / 2, 1.25);
    else if (k === '-' || k === '_') zoomAt(VW / 2, VH / 2, 0.8);
  }
});
const held = new Set(), PANK = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] };
window.addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (PANK[k] && !e.ctrlKey && !e.metaKey) held.add(k); if (k === 'f' && !e.ctrlKey && !e.metaKey) toggleFull(); });
window.addEventListener('keyup', e => held.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => held.clear());
function toggleFull() { try { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => { }); } catch (e) { } }
window.TY_back = () => {
  if ($('how').classList.contains('show')) { $('hOk').click(); return true; }
  if ($('tech').classList.contains('show')) { $('tOk').click(); return true; }
  if ($('states').classList.contains('show')) { $('sOk').click(); return true; }
  if ($('rules').classList.contains('show')) { $('rOk').click(); return true; }
  if ($('ios').classList.contains('show')) { $('iOk').click(); return true; }
  if ($('looks').classList.contains('show')) { $('lOk').click(); return true; }
  if ($('pause').classList.contains('show')) { $('zResume').click(); return true; }
  if ($('end').classList.contains('show')) { goTitle(); return true; }
  if (G.mode === 'play') { openPause(); return true; }
  if (G.mode === 'pick') { $('pBack').click(); return true; }
  if ($('maps').classList.contains('show')) { show('title'); return true; }
  return false;
};

/* ---- düğmeler ---- */
$('bNew').onclick = () => { sfx('click'); showMaps(); };
/* araştırma */
function renderTech() {
  $('tGold').textContent = Math.floor(G.gold[G.player]);
  $('techList').innerHTML = Object.keys(TECH).map(k => { const l = G.tech[k], t = TECH[k]; return `<div class="trow"><div><b>${t.n}</b> <span class="pips">${[1, 2, 3].map(n => `<i class="${n <= l ? 'on' : ''}"></i>`).join('')}</span><small>${t.d}</small></div><button class="btn sm gold" data-t="${k}" ${l >= 3 || G.gold[G.player] < TECHC[l] ? 'disabled' : ''}>${l >= 3 ? 'Tamam' : TECHC[l] + ' altın'}</button></div>`; }).join('');
}
$('bTech').onclick = () => { if (G.mode !== 'play' || G.fcount[G.player] === 0 || G.over) return; G.paused = true; renderTech(); show('tech'); };
$('techList').onclick = e => { const k = e.target.dataset.t; if (k && research(k)) { sfx('pow'); renderTech(); hudAt = 0; } };
$('tOk').onclick = () => { show(null); G.paused = false; };
/* görünüm */
function renderLooks() {
  const st = totalStars(), grid = $('lookGrid'); $('lStars').textContent = st; grid.innerHTML = '';
  for (const a of ACCS) {
    const b = document.createElement('button'), c = document.createElement('canvas'), ok = a.need <= st; c.width = c.height = 144;
    const g = c.getContext('2d'); g.save(); g.beginPath(); g.arc(72, 72, 60, 0, 7); g.clip(); g.drawImage(flagsImg, (TR % D.cols) * D.cell, Math.floor(TR / D.cols) * D.cell, D.cell, D.cell, 12, 12, 120, 120); g.restore();
    g.lineWidth = 8; g.strokeStyle = INK; g.beginPath(); g.arc(72, 72, 60, 0, 7); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(72 + s * 20, 65, 12, 16, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 5; g.stroke(); }
    drawAcc(g, a.id, 72, 72, 60);
    b.className = (a.id === accId ? 'on ' : '') + (ok ? '' : 'lock'); b.appendChild(c); b.appendChild(document.createTextNode(ok ? a.n : `${a.n} · ${a.need} yıldız`));
    b.onclick = () => { if (!ok) { toast(`${a.need} yıldız gerekli`); return; } accId = a.id; LS.set('ty_acc', accId); sfx('click'); renderLooks(); };
    grid.appendChild(b);
  }
}
$('bLooks').onclick = () => { renderLooks(); themeUi(); show('looks'); };
$('lOk').onclick = () => show('title');
$('cMass').onclick = () => doMass(UIS.sel);
$('zFull').onclick = toggleFull;
if (IN_APP || (IS_IOS && !document.documentElement.requestFullscreen)) $('zFull').classList.add('hidden');
$('cSurr').onclick = () => { const i = UIS.sel; if (i >= 0 && demandSurrender(G.owner[i])) { sfx('cap'); hudAt = 0; cardKey = ''; } };
let themeId = LS.get('ty_theme', 'okyanus'); if (!THEMES[themeId]) themeId = 'okyanus';
function themeUi() { for (const b of $('themeSeg').children) b.classList.toggle('on', b.dataset.t === themeId); }
$('themeSeg').onclick = e => { const t = e.target.dataset.t; if (t) { themeId = t; LS.set('ty_theme', t); setTheme(t); themeUi(); sfx('click'); } };
$('bDaily').onclick = () => {
  // tarihten türetilen sabit kurulum: herkes için aynı gün aynı savaş
  const d = new Date(), seed = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate(), m = D.maps[1 + seed % (D.maps.length - 1)];
  const pl = m.ids[(seed * 7) % m.ids.length], df = ['normal', 'zor', 'normal'][seed % 3], gm = ['klasik', 'zombi', 'sureli', 'blok'][seed % 4];
  newGame(m.id, pl, df, gm); G.daily = today(); sfx('pow'); enterPlay(); hintRender();
  uiEvent(`Günün Savaşı: <b>${CN[pl].n}</b> · ${m.n} · ${MODES[gm].n} · ${DIFFS[df].n}`, 'info');
};
$('cAlly').onclick = () => { const i = UIS.sel; if (i < 0) return; const o = G.owner[i]; if (o === G.player) return; if (G.allies.has(o)) breakAlly(o, false); else { const err = proposeAlly(o); if (err) toast(err); } hudAt = 0; };
/* devletler paneli */
function renderStates() {
  const pl = G.player, tr = new Float32Array(N);
  for (const i of G.members) tr[G.owner[i]] += G.troops[i];
  const fs = G.members.filter(f => G.fcount[f] > 0).sort((a, b) => G.fcount[b] - G.fcount[a] || tr[b] - tr[a]).slice(0, 14);
  if (G.fcount[pl] > 0 && !fs.includes(pl)) fs[fs.length - 1] = pl;
  const box = $('stList'); box.innerHTML = '';
  fs.forEach((f, k) => {
    const b = document.createElement('button'); b.className = 'srow';
    const rel = f === pl ? ['Sen', 'g'] : (G.teamOn && G.team[f] === G.team[pl]) ? ['Blok', 'b'] : G.allies.has(f) ? ['Müttefik', 'b'] : inTruce(pl, f) ? ['Ateşkes', ''] : ['Düşman', ''];
    b.innerHTML = `<i class="n">${k + 1}</i><i class="fl"></i><span>${CN[f].n} <small style="opacity:.6">· ${TRAIT[G.trait[f]].n}</small></span><b>${G.fcount[f]} ülke · ${Math.floor(tr[f])} asker</b><em class="${rel[1]}">${rel[0]}</em>`;
    flagCss(b.children[1], f);
    b.onclick = () => { let best = -1; for (const i of G.members) if (G.owner[i] === f && (best < 0 || G.troops[i] > G.troops[best])) best = i; show(null); G.paused = false; if (best >= 0) { const L = G.lab[best]; cam.x = L.x; cam.y = L.y; cam.s = Math.max(cam.s, 0.55); clampCam(); select(best); } };
    box.appendChild(b);
  });
}
$('dom').onclick = () => { if (G.mode !== 'play' || G.over) return; G.paused = true; renderStates(); show('states'); };
$('sOk').onclick = () => { show(null); G.paused = false; };
$('zMusic').onclick = toggleMusic;
function defLabel() { const b = $('bDef'); b.textContent = G.res ? `Savunma %${G.res * 100}` : 'Savunma kapalı'; b.classList.toggle('on', G.res > 0); }
$('bDef').onclick = () => { G.res = G.res === 0 ? 0.25 : G.res === 0.25 ? 0.5 : 0; LS.set('ty_res', String(G.res)); defLabel(); sfx('click'); toast(G.res ? `Her ülkede %${G.res * 100} yedek kalır` : 'Savunma yedeği kapalı'); };
$('bAutoB').onclick = () => { G.autoB = !G.autoB; LS.set('ty_autob', G.autoB ? '1' : '0'); $('bAutoB').classList.toggle('on', G.autoB); sfx('click'); toast(G.autoB ? 'Oto imar açık' : 'Oto imar kapalı'); };
$('zVib').onclick = () => { vibOn = !vibOn; LS.set('ty_vib', vibOn ? '1' : '0'); muteLabel(); if (vibOn && navigator.vibrate) { try { navigator.vibrate(30); } catch (e) { } } };
const RULES = { wx: ['Hava olayları', 'Kış, fırtına ve bereket'], ev: ['Dünya olayları', 'Gönüllü akını, altın damarı, salgın'], cap: ['Başkent kuralı', 'Başkenti düşen devletin ordusu dağılır'], fast: ['Hızlı üretim', 'Herkes %60 daha hızlı asker üretir'] };
function renderRules() { $('ruleList').innerHTML = Object.keys(RULES).map(k => `<button data-k="${k}"><span>${RULES[k][0]}<small>${RULES[k][1]}</small></span><em class="${OPT[k] ? 'on' : ''}">${OPT[k] ? 'Açık' : 'Kapalı'}</em></button>`).join(''); }
$('pRules').onclick = () => { renderRules(); show('rules'); };
$('ruleList').onclick = e => { const b = e.target.closest('button'); if (!b) return; OPT[b.dataset.k] = !OPT[b.dataset.k]; LS.set('ty_opt', JSON.stringify(OPT)); sfx('click'); renderRules(); };
$('rOk').onclick = () => show(null);
$('bAuto').onclick = () => { G.auto = !G.auto; LS.set('ty_auto', G.auto ? '1' : '0'); $('bAuto').classList.toggle('on', G.auto); sfx('click'); toast(G.auto ? 'Oto sevk açık' : 'Oto sevk kapalı'); };
$('cBuild').onclick = e => { const t = +e.target.dataset.b; if (!t || UIS.sel < 0) return; if (G.build[UIS.sel] === t) return; if (build(UIS.sel, G.player, t)) { sfx('pow'); hudAt = 0; } else toast(`Altın yetmiyor (${buildCost(UIS.sel)})`); };
$('cGather').onclick = () => { if (UIS.sel >= 0 && G.owner[UIS.sel] === G.player) doGather(UIS.sel); };
$('bCont').onclick = () => { const s = readSave(); if (s && loadGame(s)) { sfx('click'); enterPlay(); hintRender(); } else { clearSave(); goTitle(); toast('Kayıt açılamadı'); } };
$('bHow').onclick = () => { howFrom = 'title'; show('how'); };
$('zHow').onclick = () => { howFrom = 'pause'; show('how'); };
$('hOk').onclick = () => show(howFrom);
$('bMute').onclick = toggleMute; $('zMute').onclick = toggleMute;
$('mBack').onclick = () => show('title');
$('pBack').onclick = () => { goTitle(); showMaps(); };
$('pRand').onclick = () => { UIS.pick = G.members[Math.floor(Math.random() * G.members.length)]; pickUpdate(); sfx('click'); const L = G.lab[UIS.pick]; if (cam.s > minScale() * 1.2) { cam.x = L.x; cam.y = L.y; clampCam(); } };
$('pDiff').onclick = e => { const d = e.target.dataset.d; if (d) { pickDiff = d; LS.set('ty_diff', d); pickUpdate(); sfx('click'); } };
$('pGo').onclick = () => { if (UIS.pick < 0) return; newGame(G.map.id, UIS.pick, pickDiff, pickMode); sfx('pow'); enterPlay(); hintRender(); uiEvent(G.teamOn ? `<b>${CN[G.player].n}</b> ${TEAMN[0]} saflarında. Mavi bayraklı toplar dostun.` : G.gmode === 'sureli' ? `<b>${CN[G.player].n}</b>: 8 dakikan var!` : `<b>${CN[G.player].n}</b> savaşa girdi. Bol şans!`, 'info'); };
$('pMode').onclick = e => { const m = e.target.dataset.m; if (m) { pickMode = m; LS.set('ty_mode', m); pickUpdate(); sfx('click'); } };
$('bSpeed').onclick = () => { G.speed = G.speed >= 3 ? 1 : G.speed + 1; $('bSpeed').textContent = G.speed + '×'; sfx('click'); };
$('bPause').onclick = () => openPause();
$('zResume').onclick = () => { show(null); G.paused = false; };
$('zRestart').onclick = () => { newGame(G.map.id, G.player, G.diff, G.gmode); enterPlay(); hintRender(); };
$('zQuit').onclick = () => { saveGame(); goTitle(); };
$('ratio').onclick = e => { const r = +e.target.dataset.r; if (r) { setRatio(r); sfx('click'); } };
$('cUp').onclick = () => { if (UIS.sel >= 0 && upgrade(UIS.sel, G.player)) { sfx('pow'); hudAt = 0; if (tut === 2) tutStep(3); } else toast('Altın yetmiyor'); };
document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play' && !G.paused && !G.over) openPause(); });

/* ---- mini harita ---- */
const mini = $('mini'), mg = mini.getContext('2d'), miniBox = $('miniBox'), miniV = $('miniV');
let miniK = 0, miniCap = -1, miniOn = false, miniMap = null, miniW = 0, miniAt = 0, miniVs = '';
function miniUpdate(now) {
  const v = G.map.view, vw = v[2] - v[0], vh = v[3] - v[1], frac = (VW / cam.s) * (VH / cam.s) / (vw * vh);
  const on = miniOn ? frac < 0.6 : frac < 0.45;
  if (on !== miniOn) { miniOn = on; miniBox.classList.toggle('hidden', !on); }
  if (!on) return;
  if (miniMap !== G.map || miniW !== VW) {
    let k = Math.min(140, Math.max(92, VW * 0.2)) / vw; if (vh * k > 112) k = 112 / vh;
    miniK = k; mini.width = Math.round(vw * k * 2); mini.height = Math.round(vh * k * 2); mini.style.width = vw * k + 'px'; mini.style.height = vh * k + 'px';
    miniMap = G.map; miniW = VW; miniCap = -1; miniVs = '';
  }
  const k = miniK;
  if (miniCap !== G.capN && now - miniAt > 700) {
    miniCap = G.capN; miniAt = now; const pl = G.player;
    mg.setTransform(2 * k, 0, 0, 2 * k, -v[0] * 2 * k, -v[1] * 2 * k);
    mg.fillStyle = SEA; mg.fillRect(v[0], v[1], vw, vh); mg.fillStyle = DECOR; mg.fill(decorP[2]);
    for (const i of ORDER) { const o = G.owner[i]; mg.fillStyle = o < 0 ? DECOR : G.fcol[o]; mg.fill(geo[i].p[2], 'evenodd'); }
    mg.strokeStyle = '#fff'; mg.lineWidth = 1.1 / k; mg.lineJoin = 'bevel';
    for (const i of G.members) if (G.owner[i] === pl) mg.stroke(geo[i].p[2]);
  }
  const l = Math.max(0, (s2wx(0) - v[0]) * k), t = Math.max(0, (s2wy(0) - v[1]) * k), r = Math.min(vw * k, (s2wx(VW) - v[0]) * k), b = Math.min(vh * k, (s2wy(VH) - v[1]) * k);
  const st = `${l | 0},${t | 0},${r | 0},${b | 0}`;
  if (st !== miniVs) { miniVs = st; miniV.style.left = l + 'px'; miniV.style.top = t + 'px'; miniV.style.width = Math.max(4, r - l - 4) + 'px'; miniV.style.height = Math.max(4, b - t - 4) + 'px'; }
}
function miniGo(e) {
  if (e.type === 'pointermove' && !e.buttons && e.pointerType === 'mouse') return;
  const rc = mini.getBoundingClientRect(), v = G.map.view;
  cam.x = v[0] + (e.clientX - rc.left) / miniK; cam.y = v[1] + (e.clientY - rc.top) / miniK; clampCam(); e.preventDefault();
}
miniBox.addEventListener('pointerdown', e => { try { miniBox.setPointerCapture(e.pointerId); } catch (err) { } miniGo(e); });
miniBox.addEventListener('pointermove', e => { if (e.pressure > 0 || e.buttons) miniGo(e); });
function chatter(now) {
  if (now < chatAt || G.paused) return; chatAt = now + 3500 + Math.random() * 4500;
  for (let k = 0; k < 14; k++) {
    const i = G.members[Math.floor(Math.random() * G.members.length)], P = G.lab[i], x = w2sx(P.x), y = w2sy(P.y);
    if (x > 40 && x < VW - 40 && y > 90 && y < VH - 60 && ballR(i) >= 12) { say(i, SAY.idle); return; }
  }
}

/* ---- döngü ---- */
let lastT = performance.now(), emaDt = 16, slowN = 0;
function loop(now) {
  const raw = now - lastT, dt = Math.min(0.05, raw / 1000); lastT = now;
  // uyarlanır kalite: kare süresi uzun süre yüksek kalırsa çözünürlüğü bir kademe düşür
  if (raw < 250 && !document.hidden) { emaDt += (raw - emaDt) * 0.06; if (emaDt > 27 && QL < 2) { if (++slowN > 90) { QL++; slowN = 0; emaDt = 16; resize(); } } else slowN = 0; }
  if ((G.mode === 'play' || G.mode === 'attract') && !G.paused) { let rem = dt * G.speed; while (rem > 1e-5) { const h = Math.min(0.05, rem); step(h); rem -= h; } }
  if (held.size && (G.mode === 'play' || G.mode === 'pick') && !$('pause').classList.contains('show')) { let dx = 0, dy = 0; for (const k of held) { dx += PANK[k][0]; dy += PANK[k][1]; } cam.x += dx * 620 * dt / cam.s; cam.y += dy * 620 * dt / cam.s; clampCam(); }
  draw(now);
  if (G.mode === 'play') { hudTick(now); miniUpdate(now); chatter(now); } else { if (miniOn) { miniOn = false; miniBox.classList.add('hidden'); } if (G.mode === 'attract') chatter(now); }
  requestAnimationFrame(loop);
}
flagsImg.onload = () => { buildSprites(); };
flagsImg.src = 'flags.webp';
window.addEventListener('resize', resize);
flagCss($('oball'), TR); buildMaps(); buildPowers(); muteLabel();
if (IN_APP || IS_IOS) $('bApk').classList.add('hidden');
if (IN_APP || STANDALONE) $('bIos').classList.add('hidden');
$('bIos').onclick = () => show('ios'); $('iOk').onclick = () => show('title');
// iOS Safari: çift dokunuş/kıstırma yakınlaştırmasını ve ses kilidini ele al
document.addEventListener('gesturestart', e => e.preventDefault());
window.addEventListener('pointerdown', () => { if (AC && AC.state === 'suspended') AC.resume(); }, { passive: true });
// harita üstüne hafif kâğıt dokusu
(() => { try { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), im = g.createImageData(96, 96); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() < 0.5 ? 255 : 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 5 + Math.random() * 13; } g.putImageData(im, 0, 0); $('vg').style.backgroundImage = `radial-gradient(ellipse at 50% 50%,rgba(6,16,24,0) 45%,rgba(6,16,24,.42) 100%),url(${c.toDataURL()})`; } catch (e) { } })();
if ((navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4 && (window.devicePixelRatio || 1) >= 2)) QL = 1;
setTheme(themeId); resize(); goTitle();
if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('16px "Paytone One"'), document.fonts.load('800 11px Nunito')]).then(() => buildText()).catch(() => { });
requestAnimationFrame(loop);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
