// title_mars.js -- the title's Mars drawn live on a large screen : the scene the
// videos were rendered from (title_terraform.js), at the screen's own resolution, from red Mars to the finished planet over seven turns,
// then turning on. It runs in a worker on an OffscreenCanvas (title.js marsLive), so neither the game loading behind the menu nor the page's
// own work can make it stutter, and it cannot make the page stutter.
//   to it:    { t: 'start', canvas, w, h, dpr, at, urls, force } | { t: 'settled' } the game has loaded | { t: 'size', w, h, dpr } | { t: 'stop' } (-> 'snap', then closed)
//   from it:  { t: 'shown', ... } a picture is there (again) | { t: 'rest', why } the still for now | { t: 'no', why, soft } the still for this visit | { t: 'pace', ms } each window | { t: 'snap', blob, at }
// It starts with the page (index.html), beside the game's own loading , at a modest
// size; once the game has loaded ('settled') it finds its size: what the card draws in ~6 ms at its best (at most 4K). One rule with the board (steady.js): only lasting slowness takes a step down -- fewer pixels, then 30 a
// second -- and a calm spell a step back up. Too slow at the last step: the still, tried again a little later (RETRY), three times in a
// visit. A graphics renderer in software shows the still at once.
import { Steady } from '../board/steady.js';
import { TerraformGlobe } from './title_terraform.js';

const TURN = 18, TURNS = 7, MAX_PX = 3840 * 2160, START_PX = 1920 * 1080, MIN_K = 0.6, RETRY = [6e3, 30e3, 120e3];   // (TURN s a turn, as the videos; MIN_K: pixels per CSS pixel at the least)
const now = () => performance.now(), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SOFT = /swiftshader|llvmpipe|softpipe|software|basic render/i;

export class LiveMars {
  constructor(m, post) {
    this.post = post; this.css = [m.w, m.h, m.dpr]; this.at = m.at || 0; this.fps = 60; this.over = false; this.force = !!m.force;
    this.canvas = m.canvas; this.k = Math.min(this.most(), Math.max(MIN_K, Math.sqrt(START_PX / (m.w * m.h)))); this.settled = new Promise((r) => { this.settle = r; }); this.gaps = [];
    this.px();
    this.g = new TerraformGlobe(m.canvas, { live: true, force: m.force, urls: m.urls, cover: [0.78, 0.5] });
    this.run().catch((e) => this.no(String(e?.message || e)));
  }
  most() { return Math.min(this.css[2] || 1, 2, Math.sqrt(MAX_PX / (this.css[0] * this.css[1]))); }
  px() { this.canvas.width = Math.max(2, Math.round(this.css[0] * this.k)); this.canvas.height = Math.max(2, Math.round(this.css[1] * this.k)); }
  size(m) { this.css = [m.w, m.h, m.dpr]; this.k = Math.min(this.k, this.most()); if (this.kTop) this.kTop = Math.min(this.kTop, this.most()); this.steady?.reset(now(), 1500); this.fit(); }
  fit() { this.px(); this.g.resize(); this.draw(); }
  no(why, soft = false) { if (this.over) return; this.over = true; this.post({ t: 'no', why, soft }); }
  // the clock: the terraforming once, then the finished planet's turn over and over (its clouds and stars come round with it)
  time() { const end = TURN * TURNS; return this.at < end + TURN ? this.at : end + ((this.at - end) % TURN); }
  draw() { this.g.frame3(this.time(), TURN); }
  // one picture, waited for, ms: the best of n -- what the card can do; the others say what it was busy with
  cost(n = 5) {
    const gl = this.g.renderer.getContext(), b = new Uint8Array(4); let best = 1e9;
    for (let i = 0; i < n; i++) { const t = now(); this.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); best = Math.min(best, now() - t); }
    return best;
  }
  async run() {
    const T = this.T = { made: Math.round(now()) };
    const gl = this.g.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!this.force && SOFT.test(String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))) return this.no('software', true);
    await this.g.ready(); T.built = Math.round(now()); Object.assign(T, this.g.T);
    if (this.over) return;
    this.g.frame3(this.time(), TURN); this.cost(1); T.first = Math.round(now());   // (compiles; its time says nothing)
    if (this.cost(2) < 80 || this.force) this.show(0);
    await this.settled;
    for (let i = 0; !this.over; i++) {
      const c = this.measure();
      if (c <= 22 || this.force) { this.measured = true; this.show(c); return; }
      if (this.going) this.rest(`${c.toFixed(0)} ms a picture`);
      if (i >= RETRY.length) return this.no(`${c.toFixed(0)} ms a picture, ${i + 1} tries`);
      await wait(RETRY[i]);
    }
  }
  // the size the card can do at its best
  measure() {
    this.k = this.most(); this.fps = 60; this.fit(); this.cost(1);
    let c = this.cost();
    const min = Math.min(MIN_K, this.k);
    for (let i = 0; i < 3 && c > 6.5 && this.k > min; i++) { this.k = Math.max(min, this.k * Math.max(0.5, Math.sqrt(5.5 / c))); this.fit(); this.cost(1); c = this.cost(); }
    if (c > 12) this.fps = 30;
    this.kTop = this.k; this.fpsTop = this.fps;
    return c;
  }
  show(c) {
    this.resting = false; this.draw();
    this.info = { ms: +c.toFixed(1), k: +this.k.toFixed(2), fps: this.fps, px: `${this.canvas.width}x${this.canvas.height}`, measured: !!this.measured, gaps: this.gaps, T: this.T };
    if (!this.going) { this.going = true; this.loop(); }
    this.steady = new Steady({ slowMs: this.fps === 30 ? 46 : 28, win: 3000, up: 60e3, upMax: 600e3 }); this.steady.reset(now(), 1500);
    this.post({ t: 'shown', ...this.info });
  }
  rest(why) { if (this.resting) return; this.resting = true; this.post({ t: 'rest', why }); }
  // a step down / up (false: none left)
  lower() {
    if (this.k > MIN_K + 0.01) { this.k = Math.max(MIN_K, this.k * 0.75); this.fit(); } else if (this.fps === 60) { this.fps = 30; this.steady.slowMs = 46; } else return false;
    return true;
  }
  higher() {
    if (this.fps < this.fpsTop) { this.fps = 60; this.steady.slowMs = 28; } else if (this.k < this.kTop - 0.01) { this.k = Math.min(this.kTop, this.k / 0.75); this.fit(); } else return false;
    return true;
  }
  // lastingly slow (here, or the page itself while the planet turns: title.js 'ease'): a step down; at the last one the picture stands still
  // for a while, then goes on from there
  tooSlow(why) {
    if (!this.measured || this.resting || this.over || this.force) return;
    if (this.lower()) { this.steady.down(now(), 1500); this.post({ t: 'pace', what: 'down', why, k: +this.k.toFixed(2), fps: this.fps }); return; }
    this.tries = (this.tries || 0) + 1;
    if (this.tries > RETRY.length) return this.no(`${why}, ${this.tries} tries`);
    this.rest(why); wait(RETRY[this.tries - 1]).then(() => { if (!this.over) this.show(0); });
  }
  loop() {
    const raf = self.requestAnimationFrame ? (f) => self.requestAnimationFrame(f) : (f) => setTimeout(() => f(now()), 16);
    let last = now();
    const tick = () => {
      if (this.over) return;
      const t = now(), dt = t - last;
      if (dt >= (this.fps === 30 ? 30 : 0) && !this.resting) {
        last = t; if (!this.measured && dt > 34) this.gaps.push(Math.round(dt));
        this.at += Math.min(dt, 100) / 1000;                     // (a hidden page draws nothing: the planet waits)
        this.draw();
        const S = this.steady;
        if (dt > 1000) S?.skip(t);
        else if (this.measured && !this.force) {
          const w = S.push(t, dt);
          if (w) {
            if (w.lasting) this.tooSlow(`${w.med.toFixed(0)} ms`);
            else if (w.climb && this.higher()) { S.climb(t, 1500); this.post({ t: 'pace', what: 'up', ms: +w.med.toFixed(1), k: +this.k.toFixed(2), fps: this.fps }); }
            else this.post({ t: 'pace', ms: +w.med.toFixed(1), k: +this.k.toFixed(2), fps: this.fps, at: this.at });
          }
        }
      } else if (this.resting) last = t;
      raf(tick);
    };
    raf(tick);
  }
  async stop() {
    this.over = true;
    let blob = null;
    try { this.draw(); blob = this.canvas.convertToBlob ? await this.canvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 }) : await new Promise((r) => this.canvas.toBlob(r, 'image/jpeg', 0.9)); } catch {}
    try { this.g.renderer.dispose(); this.g.renderer.forceContextLoss(); } catch {}
    this.post({ t: 'snap', blob, at: this.at });
  }
  message(m) { if (m.t === 'size') { if (!this.over && this.info) this.size(m); else this.css = [m.w, m.h, m.dpr]; } else if (m.t === 'settled') this.settle(); else if (m.t === 'ease') this.tooSlow('the page stutters'); else if (m.t === 'stop') this.stop(); }
}

// as a worker
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  let live = null;
  self.onmessage = (e) => {
    const m = e.data;
    if (m.t === 'start') { self.devicePixelRatio ??= 1; try {   // (starfield.js reads it: the stars as on the stills, drawn at 1)
        live = new LiveMars(m, (x) => self.postMessage(x)); } catch (err) { self.postMessage({ t: 'no', why: String(err?.message || err) }); } } else live?.message(m);
  };
}
