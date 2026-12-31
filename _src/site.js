/* The site behaves like a song in AnersM. Every poster is a page of it, scrolling is the playhead, and "çal" lets the page
   play itself: it turns on the beat of a tune made in the browser, through the extension's own chain of filters. */
import { $, $$, clamp, calm, debounce, esc } from '@ext/core/util.js';
import { fit } from '@ext/press/fit.js';
import { dye } from '@ext/press/dye.js';
import { icon } from '@ext/view/icons.js';
import { Tune, BEAT } from './tune.js';
import { KEYS } from './keys.js';

const root = document.documentElement, book = $('.book'), leaves = $$('.leaf'), secs = $$('.sec'), head = $('.head'), deck = $('.deck'), bar = $('.bar'), pp = $('.pp'), where = $('.where');
const pairs = leaves.map(l => JSON.parse(l.dataset.pair)), secPairs = secs.map(s => JSON.parse(s.dataset.pair)), beats = leaves.map(l => +l.dataset.beats);
const all = [...leaves, ...secs], names = all.map(l => l.dataset.name);
let vh = 0, S = [], end = 0, tops = [], cur = -1, at = -1, tick = false;

/* ---- type that fills its page ---- */
const words = leaves.map(() => []);
function setType(el, k) {
  const lines = el.dataset.set.split('|'), probe = document.createElement('div');
  probe.className = 'probe'; probe.innerHTML = `<span class="pg">\u00a0</span>${lines.map(l => `<div class="pl">${l.split(' ').map(w => `<span>${esc(w)}</span>`).join('')}</div>`).join('')}`;
  el.textContent = ''; el.style.paddingBottom = 0; el.appendChild(probe);
  return () => {
    const m = $$('.pl', probe).map(l => Array.from(l.children, x => x.getBoundingClientRect().width)), gap = $('.pg', probe).getBoundingClientRect().width, W = el.clientWidth, H = el.clientHeight;
    const opt = { most: +el.dataset.most || 3, max: H * 0.86 }, tail = f => f.rows[f.rows.length - 1].size * 0.17;          // room for the tails of g, y, ş under the last row
    let f = fit(m, gap, W * 0.995, H, opt); f = fit(m, gap, W * 0.995, H - tail(f), opt);
    return () => {
      el.style.paddingBottom = tail(f) + 'px'; el.innerHTML = f.rows.map(r => `<div class="row" style="font-size:${r.size.toFixed(2)}px">${lines[r.line].split(' ').slice(r.from, r.to + 1).map(w => `<span class="w">${esc(w)}</span>`).join(' ')}</div>`).join('');
      let n = 0; words[k] = $$('.w', el).map(e => { const a = n; n += e.textContent.length + 1; return { e, a, b: n }; }); words[k].total = n; words[k].was = -1;
    };
  };
}
/** Ink the words of page k up to p (0…1), as they are sung. */
function ink(k, p) {
  const list = words[k]; if (!list.length) return;
  const c = p * list.total; if (Math.abs(c - list.was) < 0.02) return; list.was = c;
  for (const w of list) { const on = c >= w.b, now = !on && c > w.a; w.e.className = 'w' + (on ? ' on' : now ? ' at' : ''); if (now) w.e.style.setProperty('--p', ((c - w.a) / (w.b - w.a) * 109 - 9).toFixed(1)); }
}

/* ---- where we are ---- */
function measure() {
  vh = window.innerHeight; let y = 0; S = beats.map(b => { const a = y; y += Math.round(vh * (b > 4 ? 0.95 : 0.62)); return a; }); end = y;
  book.style.height = end + vh + 'px';
  jobs = $$('.set').map(el => setType(el, leaves.indexOf(el.closest('.leaf')))).map(read => read()); jobs.forEach(write => write());
  tops = secs.map(s => s.offsetTop + s.offsetParent.offsetTop); at = -1; paint(true);
}
let jobs;
const span = i => (S[i + 1] ?? end) - S[i];
const tint = [0, 0];
/** The bar and the header change colour when the edge of the paper passes them. */
function tone(el, n, pair, wait) { clearTimeout(tint[n]); if (wait) tint[n] = setTimeout(() => dye(el, pair), wait); else dye(el, pair); }
function lay(i, instant) {
  const down = i < cur; if (i === cur) return;
  const cut = instant || calm(); book.classList.toggle('instant', cut);
  leaves.forEach((l, n) => l.classList.toggle('laid', n <= i));
  tone(head, 0, pairs[i], cut ? 0 : down ? 230 : 560); tone(deck, 1, pairs[i], cut ? 0 : down ? 560 : 230);
  cur = i; Tune.page(leaves[i].hasAttribute('data-chorus') ? 2 : i ? 1 : 0); if (cut) requestAnimationFrame(() => book.offsetWidth && book.classList.remove('instant'));
}
let under = [-2, -2], opened = 0;
function paint(instant) {
  tick = false;
  const y = Math.max(0, window.scrollY); let i = 0; while (i < S.length - 1 && S[i + 1] <= y + 1) i++;
  const was = cur; lay(i, instant);
  const p = clamp((y - S[i]) / span(i), 0, 1), still = calm();
  for (let n = Math.min(i, was < 0 ? i : was); n < i; n++) ink(n, 1);
  ink(i, still ? 1 : i === 0 ? Math.max(opened, p * 1.6) : clamp(p * 1.45 + 0.04, 0, 1));
  for (let n = i + 1; n <= was; n++) if (!still) setTimeout(() => cur < n && ink(n, 0), 900);
  // the notes at the back slide over the book
  const f = ty => { let k = -1; for (let n = 0; n < tops.length; n++) if (tops[n] <= y + ty) k = n; return k; }, h = f(32), d = f(vh - 36);
  if (h !== under[0]) { under[0] = h; head.classList.toggle('solid', h >= 0); tone(head, 0, h < 0 ? pairs[i] : secPairs[h], 0); }
  if (d !== under[1]) { under[1] = d; deck.classList.toggle('solid', d >= 0); tone(deck, 1, d < 0 ? pairs[i] : secPairs[d], 0); }
  // the bar
  const mid = f(vh * 0.5), k = mid < 0 ? i : leaves.length + mid, bottom = root.scrollHeight - vh;
  cells.forEach((c, n) => { const v = n < k ? 1 : n > k ? 0 : mid < 0 ? p : clamp((y + vh * 0.5 - tops[mid]) / ((tops[mid + 1] ?? bottom + vh * 0.5) - tops[mid]), 0, 1); if (c.v !== v) { c.v = v; c.style.setProperty('--p', v.toFixed(4)); } });
  if (k !== at) { at = k; where.textContent = names[k]; bar.setAttribute('aria-valuenow', k + 1); bar.setAttribute('aria-valuetext', names[k]); }
}
addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(() => paint()); } }, { passive: true });

/* ---- the bar is the way around ---- */
bar.innerHTML = all.map((l, n) => `<i class="${l.hasAttribute('data-chorus') ? 'c' : ''}${n === leaves.length ? ' gap' : ''}" style="--n:${n < leaves.length ? beats[n] : 5}"><b></b></i>`).join('');
const cells = $$('i', bar); bar.setAttribute('aria-valuemax', all.length);
const yOf = n => (n < leaves.length ? S[n] + (n ? 2 : 0) : tops[n - leaves.length]);
const go = y => { scrollTo({ top: y, behavior: 'instant' }); paint(); };
function pick(x) { for (let n = 0; n < cells.length; n++) { const r = cells[n].getBoundingClientRect(); if (x <= r.right + 2) return n; } return cells.length - 1; }
let drag = false;
bar.addEventListener('pointerdown', e => { if (e.button) return; drag = true; bar.setPointerCapture(e.pointerId); ride(false); go(yOf(pick(e.clientX))); });
bar.addEventListener('pointermove', e => { const n = pick(e.clientX); if (drag) { if (n !== at) go(yOf(n)); } else if (e.pointerType === 'mouse') where.textContent = names[n]; });
for (const t of ['pointerup', 'pointercancel']) bar.addEventListener(t, () => { drag = false; });
bar.addEventListener('pointerleave', () => { where.textContent = names[at]; });
bar.addEventListener('keydown', e => { const n = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, Home: 0, End: all.length - 1 }[e.key]; if (n === undefined) return; e.preventDefault(); ride(false); go(yOf(clamp(n, 0, all.length - 1))); });
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const n = all.findIndex(l => l.id === a.hash.slice(1)); if (n < 0) return;
  e.preventDefault(); ride(false); history.replaceState(null, '', a.hash); go(yOf(n)); const t = $('h1,h2', all[n]); if (e.detail === 0 && t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
});
/* A page that is not laid yet still holds its links: the focus lays it. */
document.addEventListener('focusin', e => { const l = e.target.closest('.leaf'); if (!l || drag) return; const n = leaves.indexOf(l); if ((n !== cur || scrollY >= tops[0] - vh / 2) && e.target.matches(':focus-visible')) go(yOf(n)); });

/* ---- the site plays itself ---- */
let riding = null;
const beatAt = y => { let b = 0; for (let n = 0; n < S.length; n++) { if (y < S[n] + span(n) || n === S.length - 1) return b + clamp((y - S[n]) / span(n), 0, 1) * beats[n]; b += beats[n]; } return b; };
const yAt = b => { for (let n = 0; n < S.length; n++) { if (b < beats[n]) return S[n] + (b / beats[n]) * span(n); b -= beats[n]; } return end; };
const total = beats.reduce((a, b) => a + b, 0);
function buttons() {
  const on = Tune.playing; pp.innerHTML = icon(on ? 'pause' : 'play'); pp.setAttribute('aria-label', on ? 'Müziği durdur' : 'Siteyi şarkı gibi çal');
  $$('.play-site').forEach(b => { b.textContent = on ? 'Durdur' : 'Siteyi şarkı gibi çal'; }); $$('.play-loop').forEach(b => { b.textContent = on ? 'Durdur' : 'Dinle'; });
}
function ride(on) {
  if (!on) { riding = null; return; }
  const start = scrollY >= end - 4 ? 0 : beatAt(scrollY); if (!start) go(0);
  // pages turn on the beat: start from a whole one
  riding = { from: Math.round(start), t0: Tune.time };
  const step = () => {
    if (!riding || !Tune.playing) return;
    const b = riding.from + (Tune.time - riding.t0) / BEAT;
    if (b >= total) { riding = null; go(end - 1); Tune.stop(2.2); buttons(); return; }
    scrollTo({ top: yAt(b), behavior: 'instant' }); requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
async function toggle(withRide) {
  if (Tune.busy) return;
  if (Tune.playing) { ride(false); Tune.stop(); buttons(); return; }
  try { await Tune.start(); Tune.page(leaves[cur].hasAttribute('data-chorus') ? 2 : cur ? 1 : 0); if (withRide) ride(true); } catch (e) { where.textContent = 'Ses açılamadı'; }
  buttons();
}
pp.addEventListener('click', () => toggle(true)); $$('.play-site').forEach(b => b.addEventListener('click', () => toggle(true))); $$('.play-loop').forEach(b => b.addEventListener('click', () => toggle(false)));
for (const t of ['wheel', 'touchmove']) addEventListener(t, () => ride(false), { passive: true });
addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key) && !e.target.closest('button,[role=slider]')) ride(false); });
document.addEventListener('visibilitychange', () => { if (document.hidden && Tune.playing) { ride(false); Tune.stop(); buttons(); } });

/* ---- sound: five columns ---- */
const bands = $$('.band');
function eq() {
  bands.forEach((b, i) => { const g = Tune.gains[i]; b.style.setProperty('--v', 0.5 + g / 12 * 0.36); $('.grip', b).textContent = (g > 0 ? '+' : g < 0 ? '−' : '') + Math.abs(g); b.setAttribute('aria-valuenow', g); b.setAttribute('aria-valuetext', g + ' desibel'); });
  $$('[data-eq]').forEach(b => b.setAttribute('aria-pressed', b.dataset.eq === Tune.eq)); $$('[data-fx]').forEach(b => b.setAttribute('aria-pressed', b.dataset.fx === Tune.fx));
}
const setBand = (i, g) => { Tune.setBand(i, clamp(Math.round(g), -12, 12)); eq(); };
bands.forEach((b, i) => {
  let from = null; const val = y => { const r = b.getBoundingClientRect(); return ((r.bottom - y) / r.height - 0.5) / 0.36 * 12; };
  b.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && !e.target.closest('.grip')) return; from = e.target.closest('.grip') ? val(e.clientY) - Tune.gains[i] : 0; b.setPointerCapture(e.pointerId); if (!from) setBand(i, val(e.clientY)); ride(false); });
  b.addEventListener('pointermove', e => { if (from !== null) setBand(i, val(e.clientY) - from); });
  for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { from = null; });
  b.addEventListener('click', e => { if (e.pointerType === 'touch' && !e.target.closest('.grip')) setBand(i, val(e.clientY)); });
  b.addEventListener('keydown', e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 4, PageDown: -4 }[e.key]; if (d) { e.preventDefault(); ride(false); setBand(i, Tune.gains[i] + d); } });
});
$('.sound').addEventListener('click', e => { const b = e.target.closest('[data-eq],[data-fx]'); if (!b) return; ride(false); if (b.dataset.eq) Tune.setEq(b.dataset.eq); else Tune.setFx(b.dataset.fx); eq(); });
const soundAt = leaves.indexOf($('.sound')), lv = [0, 0, 0, 0, 0];
Tune.onFrame = levels => { if (cur !== soundAt) return; levels.forEach((v, i) => { lv[i] = Math.max(v, lv[i] * 0.88); bands[i].style.setProperty('--l', lv[i].toFixed(3)); }); };

/* ---- keys ---- */
const caps = $$('.caps button'), big = $('.keys .big'), keyAt = leaves.indexOf($('.keys'));
function press(k) { const [, name, text] = KEYS.find(x => x[0] === k); big.textContent = k; $('.what h3').textContent = name; $('.what p').textContent = text; caps.forEach(c => c.setAttribute('aria-pressed', c.dataset.k === k)); }
$('.caps').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { ride(false); press(b.dataset.k); } });
addEventListener('keydown', e => { if (cur !== keyAt || under[1] >= 0 || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLocaleUpperCase('en'); if (KEYS.some(x => x[0] === k)) { ride(false); press(k); } });

/* ---- small things ---- */
const copy = async (b, text, done) => { const was = b.textContent; try { await navigator.clipboard.writeText(text); b.textContent = done; } catch (e) { b.textContent = text; return; } setTimeout(() => { b.textContent = was; }, 2200); };
$('#copy').addEventListener('click', e => copy(e.currentTarget, 'chrome://extensions', 'Kopyalandı'));
$('.send').addEventListener('click', e => { const url = 'https://anersm.vercel.app/'; if (navigator.share) navigator.share({ title: 'AnersM', url }).catch(() => {}); else copy(e.currentTarget, url, 'Bağlantı kopyalandı'); });
$$('[data-dl]').forEach(a => a.addEventListener('click', () => $$('.dl-msg').forEach(p => { p.textContent = 'İndirme başladı. Sırada: zip\'i kalıcı bir klasöre çıkar.'; })));

press('L'); eq(); buttons();
const face = document.fonts ? Promise.race([Promise.all([document.fonts.load('600 100px "AnersM Serif"', 'Ağış'), document.fonts.load('400 16px "AnersM Sans"', 'Ağış')]), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();
measure();
face.then(() => {
  measure(); const n = all.findIndex(l => l.id && l.id === location.hash.slice(1)); if (n > 0) go(yOf(n));
  if (calm()) opened = 1; else { const t0 = performance.now(), run = t => { opened = clamp((t - t0 - 250) / 1900, 0, 1); if (cur === 0) paint(); if (opened < 1) requestAnimationFrame(run); }; requestAnimationFrame(run); }
  document.fonts?.ready.then(measure);
  let w = innerWidth, h = innerHeight;
  addEventListener('resize', debounce(() => {
    if (innerWidth === w && matchMedia('(hover:none)').matches && Math.abs(innerHeight - h) < 160) return;        // a phone's address bar comes and goes
    w = innerWidth; h = innerHeight; const n = at; const inBook = n < leaves.length, k = inBook ? clamp((scrollY - S[n]) / span(n), 0, 0.98) : 0; measure(); go(inBook ? S[n] + k * span(n) + (n ? 1 : 0) : tops[n - leaves.length]);
  }, 140), { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(debounce(() => { tops = secs.map(s => s.offsetTop + s.offsetParent.offsetTop); paint(); }, 90)).observe($('.notes'));
});
