// quality.js -- graphics quality (High / Medium / Low, default Auto) and the
// ?stats overlay.
//
// Levels only thin the decoration: tile icons, owner markers, labels, card
// text and every game fact are drawn the same at all three. What each level
// changes is read where it is used (board3d.js, space_fx.js, board/tiles/,
// cards/card_art.js, app.css via <html data-gfx>):
//   high    the full look
//   medium  pixel ratio <= 1.5, 2048 tile shadow map updated every other
//           frame, fewer Milky Way stars / orbit ships / comets, card art
//           painted when the browser is idle, softer UI blur
//   low     pixel ratio <= 1.25, no terrain cast shadows, 1024 tile shadow
//           map updated only when something moves, a sparse Milky Way, 3 ships,
//           no comets, forests without undergrowth, no mist or birds, no card
//           art, no UI glass blur / sheen
//
// Auto (the default) starts from a device guess (coarse pointer, deviceMemory,
// hardwareConcurrency), then watches the real frames once the board is on
// screen and its shaders are compiled (begin(), called from app/), in 5 s windows (steady.js ): only LASTING slowness --
// three slow windows of four, a slow one having hardly a frame on time -- takes one step down: High, Medium, Low, then Low with fewer
// pixels, then the app offers the 2D map (onSlow). After a calm spell it climbs a step again, up to the device's own level, waiting longer
// after each climb that did not hold. The next visit starts lower only if two visits within the last day ended lower.
// Picking a level in the settings (or ?quality=high|medium|low|auto, not saved) overrides it: a picked level is never lowered, nor its pixels.
//
// ?stats: a small overlay with renderer.info (draw calls, triangles, points,
// programs, geometries, textures), fps and frame times, plus a console note
// whenever a shader program is compiled after start-up (markWarm(), called
// once the prewarms have run): a lazy compile mid-game is a hitch.
import { Memory, Steady } from './steady.js';

export const LEVELS = ['low', 'medium', 'high'];
// [perf, 2026-10-07] the rendering optimisations, each with a switch for tests and comparisons (on for everyone since
// the owner's call, 10-07; ?perfab / ?perfc / ?perfd = 0 turns one off, = 1 on; perf.js's perf-frames reports them):
//   B  board3d.js: the planet's never-seen back left out, the tile shadow map redrawn only when needed; planet.js: the
//      baked nebula
//   C  planet.js: the baked cloud field (CloudField) and the regional relief's gradient (board3d.js bakeGrad)
//   D  board3d.js / batcher.js: the tiles' instanced parts drawn together across the board
const perfFlag = (key) => { try { const q = new URLSearchParams(location.search).get(key); if (q === '1' || q === '0') return q === '1'; } catch { /* no location */ } return true; };
export const PERF_B = perfFlag('perfab');
export const PERF_C = perfFlag('perfc');
export const PERF_D = perfFlag('perfd');
const RANK = { low: 0, medium: 1, high: 2 };
const KEY = 'gfx', OLD_AUTO_KEY = 'gfxAuto';     // (gfxAuto: the old rule's single drop, kept for good: thrown away)
export const SLOW_MS = 28;                  // median frame time that counts as "not smooth"
const WARM_MS = 2500;                // frames right after start are compile / upload hitches: ignored
const CHANGE_MS = 4000;              // frames right after a level change (its shaders, its tiles) likewise

const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* private mode */ } };

// what the device suggests before any frame has been timed
export function deviceGuess() {
  let coarse = false;
  try { coarse = matchMedia('(pointer: coarse)').matches; } catch { /* old browsers */ }
  const mem = navigator.deviceMemory || 0, cores = navigator.hardwareConcurrency || 0;
  if ((mem && mem <= 2) || (cores && cores <= 2)) return 'low';
  if ((mem && mem <= 4) || (cores && cores <= 4)) return 'medium';
  if (coarse && !(mem >= 6 && cores >= 8)) return 'medium';
  return 'high';
}
// [perf, 10-10] what the graphics chip's name says (quality.noteGpu): older Intel graphics (HD Graphics, UHD 6xx) ended
// at Low on every Auto first visit measured (29 of 29), after a 7-28 s benchmark stepping down through High and Medium
// behind the loading screen -- they start at Low (no benchmark). Other integrated chips (Intel UHD without a number or
// UHD 7xx, AMD Radeon Vega / Radeon(TM) Graphics APUs) start no higher than Medium, the benchmark still on. Null: no say
export function weakGpu(name) {
  const g = String(name || '');
  if (!/intel/i.test(g)) return /radeon\(tm\) (vega|graphics)|radeon vega/i.test(g) ? 'medium' : null;
  if (/\bHD Graphics\b|UHD Graphics 6\d\d\b/i.test(g)) return 'low';
  if (/UHD Graphics/i.test(g)) return 'medium';
  return null;
}
// graphics that 3D would only crawl on go straight to the 2D map (app.js, board3d.js): a software renderer (no
// GPU driver in use) and old chips -- Intel's pre-UHD "HD Graphics", GeForce 200-700 and Radeon HD series, old Mali / Adreno
// (newer weak chips start 3D at Low and are offered the 2D map in play if it stays slow: Quality.onSlow)
export function too2d(name) {
  const g = String(name || '');
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(g) || /intel.*\bHD Graphics\b/i.test(g)
    || /GeForce (GTX? )?[2-7]\d\d\b|Radeon HD [2-7]\d{3}\b|Mali-[2-4]\d\d\b|Adreno \(TM\) [2-4]\d\d\b/i.test(g);
}
// the player chose the 3D globe (Settings > Board view, or ?board=3d): never sent to the 2D map on their behalf
export function chose3d() { try { return new URLSearchParams(location.search).get('board') === '3d' || lsGet('boardView') === '3d'; } catch { return false; } }
// a remembered auto level is only used on the same kind of screen
function deviceSig() { return `${screen.width}x${screen.height}@${devicePixelRatio}`; }

class Quality {
  constructor() {
    let q = null;
    try { q = new URLSearchParams(location.search).get('quality'); } catch { /* no location */ }
    this.forced = LEVELS.includes(q) || q === 'auto' ? q : null;          // URL override, never saved
    const saved = lsGet(KEY);
    this.setting = this.forced || (LEVELS.includes(saved) ? saved : 'auto');
    this.listeners = [];
    lsSet(OLD_AUTO_KEY, null);
    this.mem = new Memory('gfxDrops', deviceSig());
    this.steady = new Steady({ slowMs: SLOW_MS });
    this.res = 1;                    // Auto at Low: the share of its pixels drawn (frame)
    this.t0 = performance.now();
    this.started = false;            // begin(): the game is on screen (loading-screen frames say nothing)
    this.level = this.setting === 'auto' ? this.autoStart() : this.setting;
    this.applyDom();
    try { document.addEventListener('visibilitychange', () => { this.skip = true; }); } catch { /* no DOM */ }
    try { this.stats = new URLSearchParams(location.search).has('stats'); } catch { this.stats = false; }
  }
  autoStart() {
    const guess = this.top = deviceGuess();                // (top: how far Auto climbs back)
    const seen = this.forced ? null : this.mem.repeated();
    if (!seen) return guess;
    const lv = LEVELS[Math.max(...seen.slice(-2).map((x) => RANK[x.lv] ?? 2))];   // (the better of the last two)
    this.learned = RANK[lv] < RANK[guess];
    if (!this.learned) return guess;
    this.steady.upWait = 10 * 60e3;                        // (known to be slow: a climb is tried later)
    return lv;
  }
  // the WebGL renderer's name (board3d.js, as soon as it has a context): a software renderer (SwiftShader, llvmpipe,
  // Microsoft Basic Render) gets Low under Auto at once -- before anything is built at a higher level; a weak
  // integrated chip (weakGpu) starts at its level
  noteGpu(name) {
    this.gpu = String(name || '');
    this.software = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(this.gpu);
    // (not for automated browsers: the tests run on SwiftShader and must see the globe)
    let bot = false; try { bot = !!navigator.webdriver; } catch { /* no navigator */ }
    this.prefer2d = too2d(this.gpu) && !chose3d() && !bot;
    if (this.setting !== 'auto' || this.forced) return;
    const w = this.software ? 'low' : weakGpu(this.gpu);
    if (w && RANK[w] < RANK[this.top]) this.top = w;
    if (RANK[this.level] > RANK[this.top]) this.setLevel(this.top);
  }
  // the board is on screen: from here on the frames count
  begin() {
    if (this.started) return;
    this.started = true;
    this.steady.reset(performance.now(), WARM_MS);
    this.note('start', this.setting !== 'auto' ? 'picked' : this.learned && this.level !== this.top ? 'remembered' : this.software ? 'software' : 'guess');
  }
  get rank() { return RANK[this.level]; }
  get high() { return this.level === 'high'; }
  get low() { return this.level === 'low'; }
  // pick a value per level: pick(low, medium, high)
  pick(lo, mid, hi) { return this.level === 'low' ? lo : this.level === 'medium' ? mid : hi; }
  onChange(fn) { this.listeners.push(fn); }

  // the settings menu: 'auto' | 'high' | 'medium' | 'low' (saved)
  choose(setting) {
    if (setting !== 'auto' && !LEVELS.includes(setting)) return;
    this.setting = setting;
    this.forced = null;
    lsSet(KEY, setting === 'auto' ? null : setting);
    const res = this.res;
    this.res = 1; this.mem.put([]); this.learned = false; this.steady = new Steady({ slowMs: SLOW_MS }); this.steady.reset(performance.now(), CHANGE_MS);
    const lv = setting === 'auto' ? this.top || deviceGuess() : setting;
    if (lv !== this.level) this.setLevel(lv); else if (res !== 1) this.tell();
    this.note('chose', setting);
  }
  setLevel(lv) {
    if (lv === this.level) return;
    this.level = lv;
    this.applyDom();
    this.tell();
  }
  tell() { for (const f of this.listeners) { try { f(this.level); } catch (e) { console.warn('gfx listener', e); } } }
  applyDom() { try { document.documentElement.dataset.gfx = this.level; } catch { /* no DOM */ } }

  // every rendered frame (board3d.js frame()): ms since the previous one, less what the frame cap waited
  frame(now, ms) {
    if (this.stats) this.statFrame(now, ms);
    if (!this.started) { if (now - this.t0 > 30000) this.begin(); return; }   // (in case nobody calls begin)
    const S = this.steady;
    if (document.hidden || this.skip) { this.skip = false; S.skip(now); return; }   // back from a hidden tab: the window over again
    const w = S.push(now, ms);
    if (!w) return;
    if (w.lasting) {
      // (what is only decoration goes first, for the rest of the visit: the holidays' falling snow, festive.js -- it costs nobody a level)
      if (this.relief?.()) { this.note('decor off', w.med); S.reset(now, CHANGE_MS); return; }
      if (this.setting === 'auto' && this.lower(w.med)) { S.down(now, CHANGE_MS); this.lowAt = now; return; }
      // slow at the floor -- Low with the fewest pixels, or the level the player picked: the app offers the 2D map
      // (onSlow, once a visit). A picked level stays as it is
      if (!this.slowSaid) { this.slowSaid = true; this.note('offer2d', w.med); try { this.onSlow?.(w.med); } catch (e) { console.warn('onSlow', e); } }
      S.reset(now);
    } else if (w.climb && this.setting === 'auto' && this.higher()) { S.climb(now, CHANGE_MS); this.upAt = now; }
    // remembered for this device (steady.js Memory: used once it happened in two visits): a step down that has stood for a minute;
    // forgotten once this visit has been back up for three
    if (this.lowAt && now - this.lowAt > 60e3) { this.lowAt = 0; this.mem.note({ lv: this.level }); }
    if (this.upAt && now - this.upAt > 180e3) { this.upAt = 0; if (this.level === this.top) this.mem.clear(); else this.mem.note({ lv: this.level }); }
  }
  // what Auto did in this visit, for the reports (perf.js): [s since the page opened, what, level, share of the pixels, why]
  note(what, why = '') { (this.trail ||= []).push([Math.round(performance.now() / 1000), what, this.level, +this.res.toFixed(2), typeof why === 'number' ? Math.round(why) + ' ms' : why]); if (this.trail.length > 40) this.trail.splice(1, 1); }
  // Auto, one step down / up: the level, then at Low the pixels. False: there is none left
  lower(med) {
    if (this.level !== 'low') { const to = LEVELS[this.rank - 1]; console.info(`[gfx] auto: lastingly slow (${med.toFixed(1)} ms) -> ${to}`); this.setLevel(to); this.note('down', med); return true; }
    if (this.res < 0.6) return false;
    this.res *= 0.75; console.info(`[gfx] auto: still slow (${med.toFixed(1)} ms) -> ${Math.round(100 * this.res)} % of the pixels`); this.tell(); this.note('down', med);
    return true;
  }
  higher() {
    if (this.level === 'low' && this.res < 1) { this.res = this.res > 0.7 ? 1 : this.res / 0.75; this.tell(); this.note('up'); return true; }
    if (RANK[this.level] >= RANK[this.top]) return false;
    const to = LEVELS[this.rank + 1]; console.info('[gfx] auto: calm for a while -> ' + to); this.setLevel(to); this.note('up');
    return true;
  }

  // ---------------------------------------------------------------- ?stats
  statFrame(now, ms) {
    const s = this.st ||= { ring: new Float32Array(120), n: 0, next: 0, el: null, progs: 0, cpu: {} };
    s.ring[s.n++ % s.ring.length] = ms;
    const progs = this.renderer?.info.programs?.length || 0;
    if (this.warmAt != null && s.n > this.warmAt && progs > s.progs) {
      const fresh = this.renderer.info.programs.slice(s.progs);
      console.info('[gfx] program compiled after warm-up:', fresh.map((p) => p.name || p.cacheKey?.slice(0, 60)).join(' | '));
    }
    if (this.renderer) s.progs = progs;
    if (now < s.next || !this.renderer) return;
    s.next = now + 500;
    const r = this.renderer, info = r.info, cnt = Math.min(s.n, s.ring.length);
    const arr = Array.from(s.ring.subarray(0, cnt));
    const med = median(arr), fps = cnt ? 1000 / (arr.reduce((a, b) => a + b, 0) / cnt) : 0;
    const cpu = Object.entries(s.cpu).map(([k, v]) => `${k} ${v.toFixed(2)}`).join('  ');
    if (!s.el) {
      s.el = document.createElement('div');
      s.el.id = 'gfx-stats';
      s.el.style.cssText = 'position:fixed;left:6px;bottom:6px;z-index:9999;pointer-events:none;font:11px/1.35 ui-monospace,monospace;color:#cfe;background:rgba(0,0,0,.66);padding:4px 7px;border-radius:5px;white-space:pre';
      document.body.appendChild(s.el);
    }
    const k = (x) => (x >= 1e6 ? (x / 1e6).toFixed(2) + 'M' : x >= 1e3 ? (x / 1e3).toFixed(1) + 'k' : String(x));
    s.el.textContent = `${this.setting === 'auto' ? 'auto→' : ''}${this.level}  ${fps.toFixed(0)} fps  ${med.toFixed(1)} ms  pr ${r.getPixelRatio().toFixed(2)}\n`
      + `calls ${info.render.calls}  tris ${k(info.render.triangles)}  pts ${k(info.render.points)}  lines ${info.render.lines}\n`
      + `prog ${progs}  geo ${info.memory.geometries}  tex ${info.memory.textures}` + (cpu ? `\ncpu ms  ${cpu}` : '');
  }
  // start-up is over (the prewarms ran): later program compiles are reported (?stats)
  markWarm() { this.warmAt = (this.st?.n || 0) + 3; }
  // ?stats: time a part of the frame (exponentially smoothed ms)
  cpu(name, ms) { if (this.st) this.st.cpu[name] = (this.st.cpu[name] ?? ms) * 0.9 + ms * 0.1; }
}

function median(a) {
  if (!a.length) return 0;
  const s = Array.from(a).sort((x, y) => x - y);
  return s[s.length >> 1];
}

// frame pacing. The browser calls the 3D loop once per screen refresh (60 Hz up to 144-240 Hz on gaming
// monitors), and the board drew every one of them: a 2080 SUPER ran a late-game board flat out at 144 fps and "cooked".
// The loop now draws on every k-th refresh, k whole so the frames stay evenly spaced:
//   smooth  (default) about 60 fps: 60 Hz -> 60, 120 -> 60, 144 -> 72, 165 -> 82, 240 -> 60; idle (no input for
//           IDLE_MS and nothing moving on the board) about 30: 60 Hz -> 30, 144 -> 36, 165 -> 33
//   saver   about 30 fps, always
//   max     every refresh (the old behaviour)
// (never below the screen's rate where that is already under the target: a 25 fps machine stays at 25, idle or not)
// The refresh rate is read from the loop's own callback spacing (a low percentile: a drawn frame's callback can come a
// refresh late, a skipped one never does); browsers do not tell it otherwise. Settings > Frame rate, or ?fps=smooth|saver|max
// (not saved)
export const FPS_MODES = ['smooth', 'saver', 'max'];
const FPS_KEY = 'fps';
const IDLE_MS = 4000;
class Pacer {
  constructor() {
    let q = null;
    try { q = new URLSearchParams(location.search).get('fps'); } catch { /* no location */ }
    const saved = lsGet(FPS_KEY);
    this.forced = FPS_MODES.includes(q) ? q : null;
    this.mode = this.forced || (FPS_MODES.includes(saved) ? saved : 'smooth');
    this.ring = new Float32Array(64); this.n = 0;
    this.period = 1000 / 60;         // ms between refreshes (estimated)
    this.k = 1; this.kDrawn = 1;     // refreshes per drawn frame: now, and at the last drawn frame
    this.lastTick = 0; this.lastDraw = 0;
    this.input = performance.now();
    try {
      const wake = () => { this.input = performance.now(); };
      for (const ev of ['pointermove', 'pointerdown', 'wheel', 'keydown', 'touchstart']) addEventListener(ev, wake, { capture: true, passive: true });
    } catch { /* no DOM */ }
  }
  choose(mode) { if (!FPS_MODES.includes(mode)) return; this.mode = mode; this.forced = null; lsSet(FPS_KEY, mode === 'smooth' ? null : mode); }
  get hz() { return 1000 / this.period; }
  // every animation-loop callback (board3d.js): true = draw this one. busy: something is moving on the board (tweens)
  tick(now, busy) {
    const raw = now - this.lastTick;
    this.lastTick = now;
    if (raw > 0.5 && raw < 100) {
      this.ring[this.n++ % this.ring.length] = raw;
      if (this.n % 32 === 0) { const s = Array.from(this.ring.subarray(0, Math.min(this.n, this.ring.length))).sort((a, b) => a - b); this.period = s[s.length >> 2]; }
    }
    if (this.mode === 'max') { this.k = 1; }
    else {
      const fps = this.mode === 'saver' || (!busy && now - this.input > IDLE_MS) ? 30 : 60;
      this.k = Math.max(1, Math.floor(this.hz / fps + 0.1));
      if (now - this.lastDraw < (this.k - 0.5) * this.period) return false;
    }
    this.kDrawn = Math.max(this.k, this.kDrawn);
    this.lastDraw = now;
    return true;
  }
  // a drawn frame's interval as the slow checks should see it: the time spent waiting for the cap is not slowness
  // (a 30 fps cap's 33 ms frame is on time). After the call, the next frame starts from the current k
  late(ms) { const w = Math.max(0, this.kDrawn * this.period - 1000 / 60); this.kDrawn = this.k; return ms - w; }
}

export const gfx = new Quality();
gfx.pace = new Pacer();
