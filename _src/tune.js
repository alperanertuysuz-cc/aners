/* The tune of the site: four bars at 84 bpm, made here in three layers. The page decides how many of them play (cover: keys; verse: + drums; refrain: + tune).
   Everything goes through the chain that AnersM itself uses (@ext/audio/chain.js). */
import { buildChain, setChain, EQ_PRESETS, FX_PRESETS } from '@ext/audio/chain.js';
export const BEAT = 60 / 84;
async function layers(sr) {
  const len = 16 * BEAT, hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const render = write => { const ctx = new OfflineAudioContext(2, Math.round(len * sr), sr), bus = ctx.createGain(); bus.gain.value = 0.9; bus.connect(ctx.destination); write(ctx, bus); return ctx.startRendering(); };
  const tone = (ctx, bus, m, t, dur, type, level, pan) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner(); o.type = type; o.frequency.value = hz(m); p.pan.value = pan;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(p); p.connect(bus); o.start(t); o.stop(t + dur + 0.02);
  };
  const chords = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 64]], bass = [45, 41, 36, 43];
  return Promise.all([
    render((c, bus) => chords.forEach((ch, b) => {
      const t0 = b * 4 * BEAT;
      for (const [at, d] of [[0, 2.4], [2.5, 1.3]]) ch.forEach((m, i) => { tone(c, bus, m, t0 + at * BEAT + i * 0.014, d * BEAT, 'triangle', 0.085, (i - 1.5) * 0.5); tone(c, bus, m + 12, t0 + at * BEAT + i * 0.014, d * BEAT * 0.5, 'sine', 0.028, (1.5 - i) * 0.5); });
      for (const [at, d] of [[0, 1.4], [1.5, 0.45], [2, 1.7]]) tone(c, bus, bass[b], t0 + at * BEAT, d * BEAT, 'sine', 0.34, 0);
    })),
    render((c, bus) => {
      const nb = c.createBuffer(1, sr, sr), nd = nb.getChannelData(0); let seed = 7; for (let i = 0; i < sr; i++) { seed = (seed * 16807) % 2147483647; nd[i] = seed / 2147483647 * 2 - 1; }
      const hit = (t, dur, level, type, f0, pan) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = nb; f.type = type; f.frequency.value = f0; p.pan.value = pan; g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(p); p.connect(bus); s.start(t, (t * 0.37) % 0.5); s.stop(t + dur + 0.02); };
      const kick = t => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.11); g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.32); };
      for (let b = 0; b < 4; b++) { const t0 = b * 4 * BEAT; for (const at of [0, 2, 2.75]) kick(t0 + at * BEAT); for (const at of [1, 3]) hit(t0 + at * BEAT, 0.16, 0.16, 'bandpass', 1900, 0.1); for (let k = 0; k < 8; k++) hit(t0 + k * 0.5 * BEAT, 0.05, k % 2 ? 0.035 : 0.06, 'highpass', 7500, k % 2 ? 0.45 : -0.45); }
    }),
    render((c, bus) => { for (const [m, at] of [[76, 0], [72, 1], [71, 1.5], [67, 2.5], [69, 4], [72, 5], [76, 6.5], [74, 8], [71, 9], [67, 10.5], [69, 12], [71, 13], [74, 13.5], [72, 14.5]]) { tone(c, bus, m, at * BEAT, 0.9 * BEAT, 'sine', 0.08, 0.3); tone(c, bus, m + 12, at * BEAT, 0.5 * BEAT, 'triangle', 0.022, -0.3); } })
  ]);
}
let ctx, chain, bufs, gates, src = [], an, bins, level = 0, master;
const FLOOR = [-70, -74, -80, -90, -95], EDGES = [20, 140, 480, 1800, 6000, 16000];
export const Tune = {
  playing: false, busy: false, gains: [0, 0, 0, 0, 0], eq: 'flat', fx: 'off', onFrame: null,
  get time() { return ctx ? ctx.currentTime : 0; },
  async start() {
    this.busy = true;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
        bufs = await layers(ctx.sampleRate); chain = buildChain(ctx); master = ctx.createGain(); an = ctx.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0.6; an.minDecibels = -96; an.maxDecibels = -18; bins = new Uint8Array(an.frequencyBinCount);
        gates = bufs.map(() => { const g = ctx.createGain(); g.gain.value = 0; g.connect(chain.input); return g; }); chain.output.connect(master); chain.output.connect(an); master.connect(ctx.destination);
      }
      await ctx.resume(); clearTimeout(this.off); src.forEach(s => { try { s.stop(); } catch (e) { /* over */ } });
      const t = ctx.currentTime + 0.05; master.gain.cancelScheduledValues(0); master.gain.setValueAtTime(1, t);
      src = bufs.map((b, i) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(gates[i]); s.start(t); return s; });
      this.playing = true; this.apply(true); this.page(level, true); this.frame();
    } finally { this.busy = false; }
  },
  stop(fade = 0.12) { if (!this.playing) return; this.playing = false; master.gain.setTargetAtTime(0, ctx.currentTime, fade / 3); const old = src; src = []; this.off = setTimeout(() => { old.forEach(s => { try { s.stop(); } catch (e) { /* over */ } }); this.apply(); }, fade * 1000 + 60); this.onFrame?.([0, 0, 0, 0, 0]); },
  page(n, now) { level = n; if (!this.playing) return; [1, n > 0 ? (n > 1 ? 1 : 0.7) : 0, n > 1 ? 1 : 0].forEach((v, i) => (now ? gates[i].gain.setValueAtTime(v, ctx.currentTime) : gates[i].gain.setTargetAtTime(v, ctx.currentTime, 0.09))); },
  apply(now) {
    if (!chain) return; const f = FX_PRESETS[this.fx][1];
    setChain(ctx, chain, { gains: this.gains, width: f.width, lofi: f.lofi, reverb: f.reverb, night: false, pan8d: f.pan8d, off: false, playing: this.playing }, now);
    src.forEach(s => s.playbackRate.setTargetAtTime(f.speed, ctx.currentTime, 0.08));
  },
  setEq(k) { this.eq = k; this.gains = EQ_PRESETS[k][1].slice(); this.apply(); }, setFx(k) { this.fx = k; this.apply(); },
  setBand(i, g) { if (this.gains[i] === g) return; this.gains = this.gains.slice(); this.gains[i] = g; this.eq = ''; this.apply(); },
  frame() {
    if (!this.playing) return;
    an.getByteFrequencyData(bins); const hz = ctx.sampleRate / an.fftSize;
    this.onFrame?.(EDGES.slice(1).map((hi, i) => { let m = 0; for (let k = Math.max(1, Math.round(EDGES[i] / hz)); k <= hi / hz && k < bins.length; k++) if (bins[k] > m) m = bins[k]; return Math.min(1, Math.max(0, (m / 255 * 78 - 96 - FLOOR[i]) / 52)); }));
    requestAnimationFrame(() => this.frame());
  }
};
