/* What the extension's spectrum needs to know, answered by the demo (ses.js) instead of by YouTube Music. */
export const Player = { playing: false, ad: false };
export const Graph = { ctx: null, shelf: null };
export const Sound = { gains: [0, 0, 0, 0, 0], tap: null, tapBins: null, listen() { return this.tap; }, unlisten() {}, setBand() {} };
