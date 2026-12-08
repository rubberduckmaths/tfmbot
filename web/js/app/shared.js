// shared.js -- what the App modules share: URL options and settings, player colours, the animation
// pacing (pace / sleep / dur), display-name helpers, the anomaly report and the loading screen.
import { has as tHas, isEnglish, t, tName } from '../i18n.js';
import { bootMessages } from './bootmsgs.js';
import { $ } from '../dom.js';
import { CRIT } from './content.js';

// player colours by ROLE: the human is always blue, TFMBot always orange
export const BLUE = '#3fb6ff', ORANGE = '#ff6a3d';
export const PCOL = [BLUE, ORANGE];     // (reordered in place when the human takes the second seat: present)

export const Q = new URLSearchParams(location.search);
// where the action panel is a drawer behind the Actions button (phones held upright: app.css @media, #actions-toggle)
export const PHONE_DRAWER = '(max-width: 640px) and (orientation: portrait)';
// small screens (the phone layout's range): no win-chance meter there -- neither the meter nor its evaluator request (user)
export const SMALL_SCREEN = '(max-width: 899px), (max-height: 559px)';
export const FAST = Q.has('fast');
// ?replay=<id>: watch a recorded game (replay/replay.js); no game worker, nothing saved
export const REPLAY = Q.has('replay') ? (Q.get('replay') || '') : null;
// /tutorial (server.mjs: a 302 to ?tutorial): the guided game (app/tutorial.js). Its game, its log and its replay
// recording are kept apart from your own game's (SAVE_KEY, FEED_KEY, replay.js), so it never touches a game in progress
export const TUTORIAL = Q.has('tutorial') && REPLAY == null;
export const SAVE_KEY = TUTORIAL ? 'tfmweb.tutsave' : 'tfmweb.save';
export const FEED_KEY = TUTORIAL ? 'tfmweb.tutfeed' : 'tfmweb.feed';
// ?seed=<n>: a reproducible new game -- the same seed, map and seat deal the same opening hands (&map=, &first=1|0;
// without first the seat follows the seed, so a bare ?seed= link is reproducible too). 64-bit: decimal (0 .. 2^64-1)
// or hex ("0x1f2e...", or hex digits with a letter in them); kept as a canonical decimal STRING (BigInt-safe: JS
// numbers are exact only up to 2^53). Seeds below 2^32 deal the same games as they always did
export const parseSeed = (s) => {
  s = String(s ?? '').trim();
  let b = null;
  try {
    if (/^\d{1,20}$/.test(s)) b = BigInt(s);
    else if (/^0x[0-9a-f]{1,16}$/i.test(s)) b = BigInt(s);
    else if (/^[0-9a-f]{1,16}$/i.test(s) && /[a-f]/i.test(s)) b = BigInt('0x' + s);
  } catch { b = null; }
  return b != null && b < 1n << 64n ? b.toString() : null;
};
export const SEED_Q = parseSeed(Q.get('seed'));
export const seedParity = (s) => Number(BigInt(s) & 1n);
export const FIRST_Q = Q.get('first') === '1' ? 1 : Q.get('first') === '0' ? 0 : SEED_Q != null ? seedParity(SEED_Q) : null;
// Settings > Tiles: the standard tileset (the default: grown forests, the classic skyline -- Domed Crater, Tharsis Republic and
// the special tiles keep their looks) or the varied one (a look per placing card, forests by terraforming stage); ?tiles= overrides
export const VARIED_TILES = (() => { const q = Q.get('tiles'); if (q === 'varied' || q === 'standard') return q === 'varied'; if (Q.has('gallery')) return true; try { return localStorage.getItem('tileset') === 'varied'; } catch { return false; } })();
// Settings > Board view: the flat 2D map (board/board2d.js) or the 3D globe; ?board=2d|3d overrides for this page. Until the
// player picks one: phones get the 2D map (touch-first, small screen), everything else the globe. (A browser that cannot
// create a WebGL2 context gets the 2D map whatever this says: App's constructor)
// [owner 10-24] a device that asks for reduced motion or higher contrast gets the still 2D map too (the globe turns, its tiles
// animate). Not remembered as a choice: it follows the device setting, and Settings > Board view overrides it
const mq = (q) => { try { return matchMedia(q).matches; } catch { return false; } };
export const A11Y_2D = mq('(prefers-reduced-motion: reduce)') || mq('(forced-colors: active)') || mq('(prefers-contrast: more)');
export const BOARD_2D_PREF = (() => { const q = Q.get('board'); if (q === '2d' || q === '3d') return q === '2d'; let s = null; try { s = localStorage.getItem('boardView'); } catch {} if (s === '2d' || s === '3d') return s === '2d'; return A11Y_2D || (matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) <= 600); })();
// the 2D map came from the device's accessibility settings alone (the note says so once)
export const A11Y_2D_ONLY = (() => { if (!A11Y_2D || Q.get('board')) return false; let s = null; try { s = localStorage.getItem('boardView'); } catch {} return s !== '2d' && s !== '3d' && !(mq('(pointer: coarse)') && Math.min(innerWidth, innerHeight) <= 600); })();
// Settings > Animation speed: live play's waits, fly-bys, reveal trays and counters
// run at this fraction of their normal time (0: instant). A replay keeps its own speed control (pace.scale there)
export const ANIM_SPEEDS = { slow: 1.6, normal: 1, fast: 0.6, vfast: 0.35, instant: 0 };
export const lsPick = (key, table, dflt) => { let s = null; try { s = localStorage.getItem(key); } catch {} return s != null && Object.hasOwn(table, s) ? s : dflt; };
// Settings > Card size: the hand's cards [hand scale, dialog / zoom / reveal scale]
// Settings > Text size (owner): every UI text size in app.css is calc(Npx * var(--fs)); the cards' own text follows
// Card size instead (a bigger font would overflow the card faces)
export const FONT_SIZES = { small: 0.9, normal: 1, large: 1.12, xl: 1.25 };
export const CARD_SIZES = { xs: [0.68, 0.8], small: [0.82, 0.9], normal: [1, 1], large: [1.2, 1.12], xl: [1.42, 1.25] };
// the tableau's view: full cards, a stack per column showing each card's top strip, or a dense list of
// names (to see it all at once) -- the header's switch, remembered
export const TB_VIEWS = { cards: 'tab.viewCards', stack: 'tab.viewStack', names: 'tab.viewNames' };
export const STACK_N = 6;   // cards per stacked column (a colour with more gets more, balanced, columns)
// animation waits. pace (replays): scale = 1 / playback speed; flush() ends every wait in
// flight at once (a seek finishes the step being shown without showing it); epoch counts flushes.
// Live play: scale = anim, the animation speed setting
export const pace = { scale: 1, skip: false, epoch: 0, wake: new Set(), anim: REPLAY == null ? ANIM_SPEEDS[lsPick('animSpeed', ANIM_SPEEDS, 'normal')] : 1 };
pace.scale = pace.anim;
// a CSS / Web Animations duration at the live animation speed (?fast keeps its own timings)
export const dur = (ms) => (FAST ? ms : ms * pace.anim);
export const sleep = (ms) => new Promise((r) => {
  if (pace.skip) return r();
  const done = () => { pace.wake.delete(done); clearTimeout(id); r(); };
  const id = setTimeout(done, FAST ? ms * 0.02 : ms * pace.scale);
  pace.wake.add(done);
});
pace.sleep = sleep;
pace.flush = () => { pace.skip = true; pace.epoch++; for (const f of [...pace.wake]) f(); };
// shown names (the English ones stay the keys the game logic compares)
export const spName = (i) => t(`sp.${i}.name`);
export const maName = (n) => tName('ma.', n);                  // milestone / award
export const critName = (c) => (tHas('crit.' + c) ? t('crit.' + c) : CRIT[c] || c);
export const spaceName = (n) => tName('space.', n);
export const resName = (r) => t('res.' + r);                   // 0..5: M€ steel titanium plants energy heat
export const cresName = (key, n) => t('cres.' + key, { n });   // a card resource word, by count
// Viral Enhancers' either / or (dialogs.js triggerModal, replay_dec.js): 1 resource on the card just played, or 1 plant
// -- each with the count it changes ("Tardigrades — 0 microbes now → 1 (+1)" / "4 plants now → 5 (+1)"). The plant line
// used to read "take the resource back off {card}" (the engine's default had added it): read as the plant costing the
// card's resource (owner, 10-09). now = the card's count with this firing's resource on it; plants = the player's now
export const veOptions = (played, pn, now, plants) => {
  const RN = { 6: 'animal', 7: 'fighter', 8: 'microbe', 9: 'science', 10: 'floater' }, r = RN[played?.res] || 'resource';
  return [[t('ve.add', { card: pn }), `${pn} — ${t('choice.resAdd', { n: now - 1, res: cresName(r, now - 1), d: 1, m: now })}`],
    [t('ve.plant'), t('choice.resAdd', { n: plants, res: resName(3), d: 1, m: plants + 1 })]];
};
export const signed = (d) => `${d > 0 ? '+' : '−'}${Math.abs(d)}`;
// status lines the worker sends, by their English text
export const WORKER_MSG = { 'TFMBot is unreachable — retrying…': 'status.unreachable', 'TFMBot is considering your options…': 'status.considering', 'TFMBot is thinking…': 'status.thinking' };

// problems worth a human look go to the server's anomaly log
const reported = new Set();
// crawlers that execute the page (Bingbot, link previews, '(compatible; ...)' agents) file no anomaly reports
const CRAWLER = /bot|crawl|spider|slurp|preview|headless|compatible;|PTST\/|Lighthouse/i.test(navigator.userAgent || '');   // (PTST: WebPageTest's agent, no GPU)
export function report(kind, detail, extra = {}) {
  if (REPLAY != null) return;                          // (a replay re-shows a finished game: nothing new to report)
  if (CRAWLER) return;                                 // (search / preview bots run the app without a GPU or a full POST: noise)
  const key = kind + ':' + String(detail).slice(0, 120);
  if (reported.has(key)) return;
  reported.add(key);
  try { fetch(new URL('api/report', location.href), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, detail: String(detail).slice(0, 2000), build: document.querySelector('script[type=module]')?.src, ...extra }) }).catch(() => {}); } catch {}
}

// The loading screen: a bar that moves smoothly from the first frame -- a CSS drift over the usual load time (app.css
// .bb-d, the curve below), and the real milestones (set) gliding a second fill ahead when a load runs faster -- and a
// rotating line of whimsy. Both fills are compositor animations: they keep moving while shaders compile
const bootDrift = (s) => 0.03 + 0.92 * (1 - Math.exp(-s / 4.2));   // (= app.css @keyframes bootdrift)
export const boot = {
  floor: 0.03, done: false,
  // what the bar shows now: the drift (from the page's start) or the milestones, whichever is further
  get frac() { return Math.max(this.floor, bootDrift(performance.now() / 1000)); },
  set(f) {
    if (f <= this.floor || this.gone) return;
    this.floor = f;
    const el = $('.boot-bar .bb-f');
    if (el) el.style.transform = `scaleX(${Math.min(1, f).toFixed(3)})`;
    if (f >= 1) { const d = $('.boot-bar .bb-d'); if (d) d.style.animationPlayState = 'paused'; }
  },
  start() {
    if (this.gone) return;               // (stopped before it began: e.g. no WebAssembly, app.js says why)
    const msg = $('.boot-msg');
    const lines = bootMessages(TUTORIAL);
    const tb = $('.boot-tut');           // (the tutorial's loading screen: its badge and subtitle in the player's language)
    if (tb && TUTORIAL) { tb.hidden = false; tb.querySelector('b').textContent = t('tut.menu'); tb.querySelector('span').textContent = t('tut.boot.sub'); }
    const order = lines.map((m, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => lines[i]);
    let i = 0;
    if (msg && (!msg.textContent.trim() || msg.textContent.trim() === '…' || !isEnglish())) msg.textContent = order[0];     // the page already picked a first line (English only)
    // a new line every ~5 s. The text is swapped FIRST and then faded in by a CSS animation
    // (compositor-driven): a fade-out -> setTimeout -> swap would leave the line invisible for
    // seconds whenever shader compiles block the main thread
    this.timer = setInterval(() => {
      if (!msg || this.gone) return clearInterval(this.timer);
      msg.textContent = order[++i % order.length];
      msg.classList.remove('in'); void msg.offsetWidth; msg.classList.add('in');
    }, 5200);
  },
  finish() { this.set(1); setTimeout(() => { this.gone = true; clearInterval(this.timer); }, 1200); },
};

export const RES_BEAT = 1000;      // (1500, then 1250, were each ~0.25 s too slow: user, 10-03 / 10-04) ms from a move's card fly-by / cost float to its resource counters changing (so the change is seen)
export const PMARK_MS = 8000;      // how long a production change's badge lingers on the player's production box

// an anonymous player id: 128 random bits made once per browser (localStorage), nothing derived from the device or the
// person -- sent with the game log, the win-meter readings and the game-start line, so returning players' games can be
// told from new players' (the live win-rate tracker, tfmc LIVEWR; owner 10-11). Private mode / blocked storage: null
export function anonId() {
  try {
    let a = localStorage.getItem('tfmweb.anon');
    if (!/^[0-9a-f]{32}$/.test(a || '')) {
      a = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
      localStorage.setItem('tfmweb.anon', a);
    }
    return a;
  } catch { return null; }
}

// [10-15] the engine's tie (v.tie): the best players are level on points AND M€ (the rules' tie-break) -- a shared result; its
// winner is only the first of them by seat. Every player in it (else just the winner)
export function tiedIds(v) {
  const w = v.players?.[v.winner];
  if (!v.tie || !w) return [v.winner];
  return v.players.filter((p) => p.vp?.total === w.vp?.total && p.res?.[0] === w.res?.[0]).map((p) => p.id);
}
