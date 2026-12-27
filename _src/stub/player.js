/* A player without sound: a clock that runs, stops and jumps, and says so on the extension's own event bus. */
import { emit } from '@ext/core/bus.js';
export const artAt = (url, px) => (px < 200 ? 'https://kapak/' + url.replace(/^.*\/|\.webp$/g, '') : url);
export const Player = {
  track: null, ad: false, duration: 0, want: false, held: false, t: 0, at: 0, muted: true,
  get playing() { return this.want && !this.held; },
  get time() { return Math.min(this.duration, this.playing ? this.t + (performance.now() - this.at) / 1000 : this.t); },
  async waitDuration() { return this.duration; },
  mark() { this.t = this.time; this.at = performance.now(); },
  change(p) { this.mark(); Object.assign(this, p); this.at = performance.now(); emit('state'); },
  play() { this.change({ want: true }); }, pause() { this.change({ want: false }); },
  /** The page is elsewhere: the clock waits, the button keeps saying what you chose. */
  hold(v) { if (v !== this.held) this.change({ held: v }); },
  seek(t) { this.t = Math.max(0, Math.min(this.duration, t)); this.at = performance.now(); emit('time'); emit('seek'); },
  load(s, from) { this.t = from; this.at = performance.now(); this.duration = s.duration; this.track = { key: s.id, title: s.title, artist: s.artist, album: s.album, art: s.art }; emit('track', this.track); emit('duration'); }
};
