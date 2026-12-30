// music_player.js -- the game's music: the rendered pieces of music_score.js, streamed one after another through
// recorded_track.js. Terraforming picks them (setTerraform: barren pieces early, green ones late, the rest throughout,
// by weight), never one of the last four again; a piece that cannot be played is left out from then on. Nothing
// streams before the board is shown (the loading screen gone): the game's own files come first.
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export class MusicPlayer {
  // T: the pieces (music_score.js TRACKS); rec: the RecordedTrack that streams them (its onEnd calls ended())
  constructor(T, rec) {
    this.T = T; this.rec = rec;
    this.running = false; this._cur = null; this._tf = 0; this._hist = []; this._skip = new Set(); this._t = null;
  }
  get current() { return this._cur; }
  // the first piece to play: one that was playing on the page before this one, from where it was
  goOn(name, at) { if (this.T[name] && at > 0) this._next = { name, at }; }
  start() {
    if (this.running) return;
    this.running = true;
    this._whenShown(() => { if (!this.running || this._cur) return; const n = this._next; this._next = null; if (n) this._play(n.name, 0.1, n.at); else this._play(this._pick(), 0.3); });
  }
  // silence within ~1 s (or `fade` s)
  stop(fade) {
    clearTimeout(this._t); this._t = null;
    this.running = false; this._cur = null;
    this.rec.stop(fade);
  }
  setTerraform(tf) { this._tf = clamp(tf, 0, 1); }
  // the piece is over (failed: it could not be played -- network, format -- so it is left out from now on)
  ended(name, failed) {
    if (failed) this._skip.add(name);
    if (this._cur !== name) return;
    this._cur = null;
    if (this.running) this._play(this._pick(), failed ? 0.5 : 2);
  }
  // another piece now (by terraforming if name is omitted / unknown)
  nextTrack(name) { if (this.running) this._play(this.T[name] ? name : this._pick(), 0.3); }

  _whenShown(fn) {
    const boot = typeof document !== 'undefined' && document.getElementById('boot');
    if (!boot || boot.classList.contains('gone')) fn();
    else this._t = setTimeout(() => this._whenShown(fn), 500);
  }
  _pick() {
    const tf = this._tf, el = [];
    for (const [n, d] of Object.entries(this.T)) {
      if (this._skip.has(n)) continue;
      const w = (d.w ?? 1) * (d.stage === 'green' ? (tf < 0.3 ? 0 : 0.3 + 3 * tf) : d.stage === 'barren' ? 0.3 + 3 * (1 - tf) : 1);   // ('any': its own w, no boost
      if (w > 0) el.push([n, w]);
    }
    // the last pieces are not repeated: up to 4, but always leaving at least 2 to choose from (with 7 pieces, 5 are
    // eligible early in the game: a 4-piece window left one, a fixed rotation); then anything but the last one
    const recent = this._hist.slice(this._hist.length - Math.min(4, Math.max(0, el.length - 2)));
    let opts = el.filter(([n]) => !recent.includes(n));
    if (!opts.length) opts = el.filter(([n]) => n !== this._hist[this._hist.length - 1]);
    if (!opts.length) opts = el;
    if (!opts.length) return null;
    let s = 0; for (const o of opts) s += o[1];
    let r = Math.random() * s; for (const o of opts) if ((r -= o[1]) <= 0) return o[0];
    return opts[0][0];
  }
  _play(name, delay, at = 0) {
    if (!name) { this._cur = null; return; }
    this._cur = name;
    this._hist.push(name); if (this._hist.length > 4) this._hist.shift();
    this.rec.play(name, this.T[name].rec, delay, at);
  }
}
