// recorded_track.js -- the music's pieces (assets/music/score/*.mp4: AAC ~96 kbps, audio only, the index at the front;
// .mp4, not .m4a: Cloudflare caches .mp4), streamed through one <audio> element into the music bus: a phone holds a few
// hundred kB of a piece, not ~45 MB of decoded PCM. music_score.js lists them (TRACKS, `rec`: the file); music_player.js
// picks one, and the next when it ends. Nothing is fetched until a piece is due; a piece that cannot be played
// (network, format) ends at once and is left out from then on.
import { asset } from '../assets.js';

// an element must first play() inside a user gesture (iOS); a 10 ms silent WAV unlocks it without a fetch (not an empty one: Firefox rejects a WAV with no samples as NotSupportedError, 11-09)
const SILENT = 'data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YaAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

export class RecordedTrack {
  // ctx: AudioContext; out: the music bus; onEnd(name, failed): the piece is over (played out, or could not play)
  constructor(ctx, out, onEnd) {
    this.ctx = ctx; this.onEnd = onEnd; this.name = null; this.unlocked = false; this._t = null;
    this.vol = ctx.createGain(); this.vol.gain.value = 0; this.vol.connect(out);
    this.g = ctx.createGain(); this.g.gain.value = 0; this.g.connect(this.vol);
    this.el = new Audio(); this.el.preload = 'none';
    try { ctx.createMediaElementSource(this.el).connect(this.g); } catch (e) { /* no WebAudio routing: stays silent */ }
    this.el.addEventListener('ended', () => { if (this.el.src !== SILENT) this._done(false); });   // (not the unlock's silent clip)
    this.el.addEventListener('error', () => { if (this.name && this.el.src !== SILENT) this._done(true); });
  }
  get current() { return this.name; }
  place() { return this.name && this.el.src !== SILENT && this.el.currentTime > 0 ? { name: this.name, at: Math.round(this.el.currentTime * 10) / 10 } : null; }
  // from a user gesture (Audio.startMusic): lets the element play later, outside one
  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    this.el.src = SILENT;
    const p = this.el.play();
    if (p && p.then) p.then(() => this.el.pause(), () => {});
  }
  setLevel(v, tc = 0.3) {
    const p = this.vol.gain, now = this.ctx.currentTime;
    p.cancelScheduledValues(now); p.setValueAtTime(p.value, now); p.setTargetAtTime(v, now, tc);
  }
  // start the piece in `delay` s (the engine's own track is fading out meanwhile)
  // at: from this second of it
  play(name, file, delay = 0, at = 0) {
    this.stop(0.05);
    this.name = name;
    this._t = setTimeout(() => {
      this._t = null;
      if (this.name !== name) return;
      this.el.src = asset(file);
      if (at > 0) this.el.addEventListener('loadedmetadata', () => { if (this.name === name && at < this.el.duration - 5) this.el.currentTime = at; }, { once: true });
      const now = this.ctx.currentTime, g = this.g.gain;
      g.cancelScheduledValues(now); g.setValueAtTime(0, now); g.linearRampToValueAtTime(1, now + 1);
      const p = this.el.play();
      if (p && p.catch) p.catch((e) => { if (this.name === name) this._done(!e || e.name !== 'NotAllowedError'); });
    }, Math.max(0, delay) * 1000);
  }
  // silence within ~fade s, no onEnd (the caller is stopping the music)
  stop(fade = 0.8) {
    clearTimeout(this._t); this._t = null;
    if (!this.name) return;
    this.name = null;
    const now = this.ctx.currentTime, g = this.g.gain;
    g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + fade);
    setTimeout(() => { if (!this.name) this.el.pause(); }, fade * 1000 + 100);
  }
  _done(failed) {
    const name = this.name;
    if (!name) return;
    if (failed) console.info('[music] piece could not be played (' + name + '): leaving it out');
    this.stop(0.3);
    if (this.onEnd) this.onEnd(name, failed);
  }
}
