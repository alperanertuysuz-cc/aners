/* The page. The poster at the top is the extension's own: its pages, type fitting, inks, seek bar and page turns (@ext/press, @ext/lyrics),
   driven by a clock instead of YouTube Music. Below it: printing of the still posters, and the header's colours. */
import { $, $$, clamp, calm, debounce, esc } from '@ext/core/util.js';
import { on, emit } from '@ext/core/bus.js';
import { Loop } from '@ext/core/loop.js';
import { Player } from '@ext/player/ytm.js';
import { Words } from '@ext/lyrics/song.js';
import { parseLRC, buildLines, findChorus } from '@ext/lyrics/lrc.js';
import { Tone } from '@ext/data/tone.js';
import { Book } from '@ext/press/book.js';
import { Sheet } from '@ext/press/sheet.js';
import { Bar } from '@ext/press/bar.js';
import { paginate } from '@ext/press/pages.js';
import { fit } from '@ext/press/fit.js';
import { dye } from '@ext/press/dye.js';
import { icon } from '@ext/view/icons.js';
import { SONGS } from './data.js';

const root = document.documentElement, hero = $('.hero'), head = $('.head'), dock = $('.dock'), pp = $('.pp');
root.classList.add('js');

/* ---- the header: printed in the colours of whatever lies under it ---- */
const secs = $$('.sec'); let tops = [], under = -1, heroPair = null, tick = false;
function measure() {
  for (const s of [hero, ...secs]) s.style.setProperty('--stick', Math.min(0, innerHeight - s.offsetHeight) + 'px');     // a long page stops when its end is reached; the next is laid over it
  const y = scrollY; tops = $$('.mark').map(m => m.getBoundingClientRect().top + y); look();
}
function look() {
  tick = false;
  const y = scrollY; let k = 0; for (let i = 0; i < tops.length; i++) if (tops[i] <= y + 32) k = i + 1;
  Player.hold(document.hidden || y > innerHeight * 0.92);
  if (k === under) return;
  under = k; head.classList.toggle('solid', k > 0);
  if (k) dye(head, JSON.parse(secs[k - 1].dataset.pair)); else if (heroPair) dye(head, heroPair);
}
addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(look); } }, { passive: true });
document.addEventListener('visibilitychange', look);

/* ---- the live poster ---- */
Tone.init();
on('track', t => Tone.use(t));
Words.init(); Book.init();
const sheet = new Sheet($('.live'), { shown: () => !Player.held, most: 4, name: 'hero', room: (W, H) => (W < 760 ? { t: 76, r: 20, b: dock.offsetHeight + 14, l: 20 } : { t: 78, r: 56, b: dock.offsetHeight + 14, l: 56 }) });
hero.addEventListener('wheel', e => e.stopPropagation(), { capture: true, passive: true });      // in the extension the wheel leafs through the song; here it scrolls the page
let dyeT = 0;
sheet.onPage = (p, pair, wait) => { heroPair = pair; clearTimeout(dyeT); dyeT = setTimeout(() => { dye(dock, pair); if (under <= 0) dye(head, pair); }, wait); };
new Bar($('.bar'), $('.tip'), () => true);
let said = 0;
Loop.add('clock', now => { if (now - said > 90) { said = now; emit('time'); } if (Player.time >= Player.duration - 0.05) Player.seek(0); }, () => Player.playing);
on('state', () => { pp.innerHTML = icon(Player.want ? 'pause' : 'play'); pp.setAttribute('aria-label', Player.want ? 'Örneği durdur' : 'Örneği oynat'); });
pp.addEventListener('click', () => (Player.want ? Player.pause() : Player.play()));
const picks = $$('.pick button');
function choose(id, go) {
  const s = SONGS.find(x => x.id === id);
  picks.forEach(b => b.setAttribute('aria-pressed', b.dataset.song === id));
  $('.song b').textContent = s.title; $('.song span').textContent = s.artist;
  Player.load(s, s.from || 0); if (go) Player.play();
}
picks.forEach(b => b.addEventListener('click', () => { if (Player.track.key !== b.dataset.song) choose(b.dataset.song, !calm()); }));

/* ---- still posters: the same type setting, once ---- */
function setType(el, lines, most) {
  const html = `<span class="pg">\u00a0</span>${lines.map(l => `<div class="pl">${l.split(/\s+/).map(w => `<span>${esc(w)}</span>`).join('')}</div>`).join('')}`, probe = document.createElement('div');
  probe.className = 'probe'; probe.innerHTML = html; el.appendChild(probe);
  return () => {
    const m = $$('.pl', probe).map(l => Array.from(l.children, x => x.getBoundingClientRect().width)), gap = $('.pg', probe).getBoundingClientRect().width, cs = getComputedStyle(el), px = k => parseFloat(cs[k]);
    const W = el.clientWidth - px('paddingLeft') - px('paddingRight'), H = el.clientHeight - px('paddingTop') - px('paddingBottom'), f = fit(m, gap, W, H, { most, max: H * 0.8 });
    return () => { el.innerHTML = f.rows.map(r => `<div class="row" style="font-size:${r.size.toFixed(2)}px">${esc(lines[r.line].split(/\s+/).slice(r.from, r.to + 1).join(' '))}</div>`).join(''); };
  };
}
function print() {                                                     // written, read, written: three passes over all of them
  const jobs = $$('[data-set]').map(el => { el.textContent = ''; return setType(el, el.dataset.set.split('|'), +el.dataset.most || 3); });
  jobs.map(read => read()).forEach(write => write());
}
/** A whole song, page by page. */
function wall() {
  const box = $('.wall'), s = SONGS.find(x => x.id === box.dataset.song), lines = buildLines(parseLRC(s.lrc), s.duration), pages = paginate(lines, s.plain, findChorus(lines), s.duration);
  box.innerHTML = pages.map(p => (p.type === 'words' ? `<li class="mini up" data-set="${esc(lines.slice(p.a, p.b + 1).map(l => l.text).join('|'))}"></li>` : `<li class="mini up pic"><b class="fill" data-set="${esc(s.title.replace(/ /g, '|'))}" data-most="1"></b><img src="${s.art}" alt="" width="900" height="900" loading="lazy"></li>`)).join('');
  [...box.children].forEach((el, i) => dye(el, s.colours.inks[pages[i].chorus ? 'chorus' : 'verse']));
}

/* ---- paper laid down as it comes into view ---- */
const io = 'IntersectionObserver' in window && !calm() ? new IntersectionObserver(es => { let k = 0; for (const e of es) if (e.isIntersecting) { e.target.style.transitionDelay = Math.min(k++, 6) * 70 + 'ms'; e.target.classList.add('in'); io.unobserve(e.target); } }, { rootMargin: '0px 0px -8% 0px' }) : null;

/* A page that is covered still holds its links: the focus brings it back. */
document.addEventListener('focusin', e => {
  const s = e.target.closest('.sec,.hero'); if (!s || !e.target.matches(':focus-visible')) return;
  const base = s === hero ? 0 : tops[secs.indexOf(s)], y = base + e.target.getBoundingClientRect().top - s.getBoundingClientRect().top;
  if (y < scrollY + 70 || y > scrollY + innerHeight - 70) scrollTo({ top: Math.max(0, y - innerHeight * 0.4), behavior: 'instant' });
});

/* ---- small things ---- */
const copy = async (b, text, done) => { const was = b.textContent; try { await navigator.clipboard.writeText(text); b.textContent = done; } catch (e) { b.textContent = text; return; } setTimeout(() => { b.textContent = was; }, 2200); };
$('#copy').addEventListener('click', e => copy(e.currentTarget, 'chrome://extensions', 'Kopyalandı'));
$$('.send').forEach(b => b.addEventListener('click', () => { const url = 'https://anersm.vercel.app/'; if (navigator.share) navigator.share({ title: 'AnersM', url }).catch(() => {}); else copy(b, url, 'Bağlantı kopyalandı'); }));
$$('[data-dl]').forEach(a => a.addEventListener('click', () => { $$('.dl-msg').forEach(p => { p.textContent = 'İndirme başladı. Sırada: zip\'i kalıcı bir klasöre çıkar.'; }); }));

const ready = document.fonts ? Promise.race([Promise.all([document.fonts.load('600 100px "AnersM Serif"', 'Ağış'), document.fonts.load('400 16px "AnersM Sans"', 'Ağış')]), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();
ready.then(() => {
  wall(); print(); measure();
  if (io) $$('.up').forEach(el => io.observe(el)); else $$('.up').forEach(el => el.classList.add('in'));
  choose('anersm', !calm()); emit('state');
  root.classList.add('ready');
  document.fonts?.ready.then(() => { print(); measure(); emit('fonts'); });
  let w = innerWidth, h = innerHeight;
  addEventListener('resize', debounce(() => { if (innerWidth !== w) { w = innerWidth; print(); } measure(); if (innerWidth === w || innerHeight !== h) { h = innerHeight; emit('fonts'); } }, 120), { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(debounce(measure, 80)).observe($('main'));
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
});
