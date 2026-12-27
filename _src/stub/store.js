export const settings = { paper: 'cover', leaf: 'stanza', base: 'navy', accent: 'song', theme: false, lyrScale: 1, lyrMotion: 'live', translate: false };
export const about = (keys, fn) => (ch, name) => { if (name !== 'settings' || !ch || keys.split(' ').some(k => ch.has(k))) fn(ch); };
export const BASES = { song: 'Şarkıdan', navy: 'Lacivert', coal: 'Kömür', wine: 'Bordo', forest: 'Orman', plum: 'Mürdüm' };
export const Offsets = { get: async () => 0, put() {} };
export const OwnLyrics = { get: async () => null };
