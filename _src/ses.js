/* "Ses", to try: the extension's own chain of filters (@ext/audio/chain.js) and its own picture of the sound (@ext/view/spectrum.js),
   fed with a short loop that is made here, in the browser. Loaded when the section comes near. */
import { $, $$ } from '@ext/core/util.js';
import { emit } from '@ext/core/bus.js';
import { buildChain, setChain, EQ_PRESETS, FX_PRESETS } from '@ext/audio/chain.js';
import { Spectrum } from '@ext/view/spectrum.js';
import { icon } from '@ext/view/icons.js';
import { Player, Graph, Sound } from './stub/ses.js';

/* four bars at 84 bpm: keys, bass, drums, a small tune */
async function renderLoop(sr) {
  const beat = 60 / 84, len = 16 * beat, ctx = new OfflineAudioContext(2, Math.ceil(len * sr), sr), bus = ctx.createGain();
  bus.gain.value = 0.9; bus.connect(ctx.destination);
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const tone = (m, t, dur, type, level, pan) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner();
    o.type = type; o.frequency.value = hz(m); p.pan.value = pan;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(p); p.connect(bus); o.start(t); o.stop(t + dur + 0.02);
  };
  const nb = ctx.createBuffer(1, sr, sr), nd = nb.getChannelData(0); let seed = 7;
  for (let i = 0; i < sr; i++) { seed = (seed * 16807) % 2147483647; nd[i] = seed / 2147483647 * 2 - 1; }
  const hit = (t, dur, level, type, freq, pan) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner();
    s.buffer = nb; f.type = type; f.frequency.value = freq; p.pan.value = pan;
    g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(p); p.connect(bus); s.start(t, (t * 0.37) % 0.5); s.stop(t + dur + 0.02);
  };
  const kick = t => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
    g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.32);
  };
  const chords = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 64]], bass = [45, 41, 36, 43];
  const tune = [[76, 0], [72, 1], [71, 1.5], [67, 2.5], [69, 4], [72, 5], [76, 6.5], [74, 8], [71, 9], [67, 10.5], [69, 12], [71, 13], [74, 13.5], [72, 14.5]];
  chords.forEach((ch, b) => {
    const t0 = b * 4 * beat;
    for (const [at, d] of [[0, 2.4], [2.5, 1.3]]) ch.forEach((m, i) => { tone(m, t0 + at * beat + i * 0.014, d * beat, 'triangle', 0.085, (i - 1.5) * 0.5); tone(m + 12, t0 + at * beat + i * 0.014, d * beat * 0.5, 'sine', 0.028, (1.5 - i) * 0.5); });
    for (const [at, d] of [[0, 1.4], [1.5, 0.45], [2, 1.7]]) tone(bass[b], t0 + at * beat, d * beat, 'sine', 0.34, 0);
    for (const at of [0, 2, 2.75]) kick(t0 + at * beat);
    for (const at of [1, 3]) hit(t0 + at * beat, 0.16, 0.16, 'bandpass', 1900, 0.1);
    for (let k = 0; k < 8; k++) hit(t0 + k * 0.5 * beat, 0.05, k % 2 ? 0.035 : 0.06, 'highpass', 7500, k % 2 ? 0.45 : -0.45);
  });
  for (const [m, at] of tune) tone(m, at * beat, 0.9 * beat, 'sine', 0.07, 0.35);
  return ctx.startRendering();
}

const box = $('#demo'), play = $('.dplay', box), orig = $('#orig'), say = $('#dsay'), st = { eq: 'flat', fx: 'off', off: false };
let chain = null, buf = null, src = null, busy = false;
const fx = () => FX_PRESETS[st.fx][1];
function apply(now) {
  if (!chain) return;
  const f = fx();
  setChain(Graph.ctx, chain, { gains: Sound.gains, width: f.width, lofi: f.lofi, reverb: f.reverb, night: false, pan8d: f.pan8d, off: st.off, playing: Player.playing }, now);
  if (src) src.playbackRate.setTargetAtTime(st.off ? 1 : f.speed, Graph.ctx.currentTime, 0.08);
}
function paint(text) {
  play.innerHTML = icon(Player.playing ? 'pause' : 'play') + `<span>${Player.playing ? 'Durdur' : 'Dinle'}</span>`;
  orig.setAttribute('aria-pressed', st.off);
  $$('[data-eq]', box).forEach(b => b.setAttribute('aria-pressed', b.dataset.eq === st.eq)); $$('[data-fx]', box).forEach(b => b.setAttribute('aria-pressed', b.dataset.fx === st.fx));
  say.textContent = text || (st.off ? 'Şimdi şarkının kendi sesi.' : ''); emit('sound');
}
async function toggle() {
  if (busy) return;
  if (Player.playing) { try { src.stop(); } catch (e) { /* stopped */ } src = null; Player.playing = false; apply(); paint(); return; }
  busy = true;
  try {
    if (!Graph.ctx) {
      const ctx = Graph.ctx = new AudioContext(); ctx.resume(); paint('Döngü hazırlanıyor');
      buf = await renderLoop(ctx.sampleRate); chain = buildChain(ctx);
      const an = Sound.tap = ctx.createAnalyser(); an.fftSize = 4096; an.smoothingTimeConstant = 0.78; an.minDecibels = -92; an.maxDecibels = -12; Sound.tapBins = new Uint8Array(an.frequencyBinCount);
      chain.output.connect(an); chain.output.connect(ctx.destination); Graph.shelf = chain.input;
    }
    await Graph.ctx.resume();
    src = Graph.ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(chain.input); src.start();
    Player.playing = true; apply(true); paint();
  } catch (e) { paint('Bu tarayıcıda ses başlatılamadı.'); }
  busy = false;
}
Sound.setBand = (i, v) => { Sound.gains = Sound.gains.slice(); Sound.gains[i] = Math.round(v); st.eq = ''; st.off = false; apply(); paint(); };
box.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b === play) toggle(); else if (b === orig) { st.off = !st.off; apply(); paint(); }
  else if (b.dataset.eq) { st.eq = b.dataset.eq; st.off = false; Sound.gains = EQ_PRESETS[st.eq][1].slice(); apply(); paint(); }
  else if (b.dataset.fx) { st.fx = b.dataset.fx; st.off = false; apply(); paint(); }
});
Spectrum.init(); Spectrum.mount($('canvas', box), box); paint();
addEventListener('resize', () => emit('sound'), { passive: true });
