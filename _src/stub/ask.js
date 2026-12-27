/* On the site there is no service worker: the words come with the page, the colours were worked out by the build (same code). */
import { SONGS } from '../data.js';
export const alive = () => true;
export async function ask(msg) {
  if (msg.type === 'lyrics') { const s = SONGS.find(x => x.title === msg.title); return { kind: 'synced', lrc: s.lrc, plain: s.plain, source: 'site' }; }
  if (msg.type === 'palette') return SONGS.find(s => 'https://kapak/' + s.id === msg.url).colours;
  throw new Error('site');
}
