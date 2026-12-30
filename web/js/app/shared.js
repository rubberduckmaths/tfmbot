// shared.js -- what the App modules share: URL options and settings, player colours, the animation
// pacing (pace / sleep / dur), display-name helpers, the anomaly report and the loading screen.
import { has as tHas, isEnglish, t, tName } from '../i18n.js';
import { bootMessages } from './bootmsgs.js';
import { $ } from '../dom.js';
import { CRIT } from './content.js';
import { Memory } from '../board/steady.js';

// player colours by ROLE: the human is always blue, TFMBot always orange; at 3-5 players (/experimental) the other bots,
// by seat after the human's (the engine names them TFMBot 2.. in the same order: tw_api.c tw_new_game_n)
export const BLUE = '#3fb6ff', ORANGE = '#ff6a3d';
export const BOT_COLS = [ORANGE, '#ffd23f', '#c77dff', '#ff5fa2'];
export const PCOL = [BLUE, ORANGE];     // (filled in place for the game's seats: seatColors, app.js present)
export const seatColors = (human, n) => Array.from({ length: n }, (_, p) => p === human ? BLUE : BOT_COLS[(p - human + n) % n - 1]);
// 3-5 players: once the corporations are revealed, each player wears their corporation's own colour -- what the
// corporation stands for (EcoLine's leaves, Helion's sun, Mining Guild's copper, Tharsis Republic's Mars rust, Point Luna's
// Moon, Thorgate's energy purple...), one per corporation, every pair of primaries clearly apart (CIELAB distance >= 23) and
// light enough for the dark UI. Each has a secondary from the same story (Cheung Shing's gold, Helion's heat, Point Luna's
// Earth...): in a game where two primaries come out a little close, the fewest secondaries that put every pair >= CLOSE apart
// (else the most apart). Before the reveal, by seat (seatColors)
export const CORP_COLORS = {
  'Beginner Corporation': ['#a8a8a8', '#cfe0ff'], 'Cheung Shing MARS': ['#e8203f', '#f5c542'], CrediCor: ['#1fc7a2', '#9d7bff'],
  EcoLine: ['#5ad04a', '#c2e84a'], Helion: ['#ffe14a', '#ff5a36'], 'Interplanetary Cinematics': ['#ff4fb5', '#ffd166'],
  Inventrix: ['#3fd9f0', '#fff07a'], 'Mining Guild': ['#c27a3a', '#8fa3b8'], PhoboLog: ['#c9b8f5', '#e6c84c'],
  'Point Luna': ['#f3f5fa', '#4f9dff'], 'Robinson Industries': ['#7b8db0', '#4fb3a9'], 'Saturn Systems': ['#e8c98a', '#7fd6ff'],
  Teractor: ['#5a6dff', '#3fc46e'], 'Tharsis Republic': ['#ff7a30', '#d93a2b'], Thorgate: ['#b85cff', '#f7f06a'],
  'United Nations Mars Initiative': ['#5fb3ff', '#9fc14a'], 'Valley Trust': ['#ff9bb0', '#2aa7a0'], Vitor: ['#ffab45', '#e86bff'],
};
const CLOSE = 30;
const lab = (hex) => {
  const f = (c) => (c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92), [r, g, b] = [1, 3, 5].map((i) => f(parseInt(hex.slice(i, i + 2), 16) / 255));
  const t = (x) => (x > 0.008856 ? Math.cbrt(x) : 7.787 * x + 16 / 116);
  const X = t((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047), Y = t(r * 0.2126 + g * 0.7152 + b * 0.0722), Z = t((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
};
export function pickCorpColors(pairs) {          // pairs: [[primary, secondary], ...] -> a colour each
  const n = pairs.length, L = pairs.map((pr) => pr.map(lab));
  let best = null;
  for (let m = 0; m < 1 << n; m++) {
    let min = Infinity, sec = 0;
    for (let i = 0; i < n; i++) { sec += (m >> i) & 1; for (let j = i + 1; j < n; j++) min = Math.min(min, Math.hypot(...[0, 1, 2].map((k) => L[i][(m >> i) & 1][k] - L[j][(m >> j) & 1][k]))); }
    const sc = [min >= CLOSE ? 1 : 0, -sec, min];
    if (!best || sc[0] > best.sc[0] || (sc[0] === best.sc[0] && (sc[1] > best.sc[1] || (sc[1] === best.sc[1] && sc[2] > best.sc[2])))) best = { m, sc };
  }
  return pairs.map((pr, i) => pr[(best.m >> i) & 1]);
}
// the players as the boards list them: you first, then the others in turn order after you (the seats' cycle --
// the first-player marker moves round it each generation, the cycle stays)
export function seatOrder(v) {
  const o = (v.order || []).length === v.players.length ? v.order : v.players.map((p) => p.id), k = o.indexOf(v.human);
  return k < 0 ? o.slice() : [...o.slice(k), ...o.slice(0, k)];
}
// the draft: packs pass one way round the seats in even generations, the other way in odd ones (tw_api research_step) --
// who your pack goes to this generation
export function draftNext(v) {
  const o = v.order || [], k = o.indexOf(v.human), n = o.length;
  return k < 0 || n < 2 ? null : o[(((k + (v.gen % 2 === 0 ? 1 : -1)) % n) + n) % n];
}
export function playerColors(v, nameOf) {
  const n = v.players.length, seat = seatColors(v.human, n);
  if (n < 3 || !v.players.every((p) => p.corp >= 0)) return seat;
  return pickCorpColors(v.players.map((p, i) => CORP_COLORS[nameOf(p.corp)] || [seat[i], seat[i]]));
}
// tfmbot.com/experimental: 3-5 players (index.html keeps its storage apart: every key under "exp.")
// AT_EXP: served under /experimental (its own storage, index.html). EXP: what that build added over the old main page -- the title, the game
// choice (players, modes), accounts and tables. On at every address since this build is to become the main site's too
export const AT_EXP = !!self.TFM_EXP, EXP = true;
export const NPLAYERS_KEY = 'players';
// (?players=N: this page's games -- a link to a 4- or 5-player table; else the picker's choice, remembered)
// /experimental game modes, remembered: everyone on Beginner Corporation; no preludes
export const MODES_KEY = 'modes';
export const modesPref = () => { if (!EXP) return {}; try { const m = JSON.parse(localStorage.getItem(MODES_KEY) || '{}'); return { beginner: !!m.beginner, nopre: !!m.nopre, colonies: !!m.colonies, venus: !!m.venus, nowgt: !!m.nowgt, turmoil: !!m.turmoil, noprecorp: !!m.noprecorp }; } catch { return {}; } };
export const nPlayersPref = () => { if (!EXP) return 2; const d = AT_EXP ? 3 : 2; let n = +(Q.get('players') || 0); if (!n) try { n = +(localStorage.getItem(NPLAYERS_KEY) || d); } catch {} return n >= 2 && n <= 5 ? n : d; };   // (a first game on the main site: 2 players, as ever)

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
// which tutorial (tutorial.js TUT_KINDS): basics / full / colonies; a bare ?tutorial is the full game's (older links)
export const TUT_KIND = TUTORIAL ? (['basics', 'full', 'colonies'].includes(Q.get('tutorial')) ? Q.get('tutorial') : 'full') : null;
const TUT_SFX = TUT_KIND && TUT_KIND !== 'full' ? '.' + TUT_KIND : '';   // (each tutorial its own save; the full one keeps the old keys)
export const SAVE_KEY = TUTORIAL ? 'tfmweb.tutsave' + TUT_SFX : 'tfmweb.save';
export const FEED_KEY = TUTORIAL ? 'tfmweb.tutfeed' + TUT_SFX : 'tfmweb.feed';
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
// the rules a seed link was made under (&rules=colonies,venus): the link deals ITS game, whatever this browser played last (12-25). None: the 2-player base game
// (deal2: no rule but how the seed is dealt -- worker.js newGame; it travels with them)
export const RULES = ['beginner', 'nopre', 'colonies', 'venus', 'nowgt', 'turmoil', 'noprecorp', 'deal2'];
export const rulesOf = (g) => Object.fromEntries(RULES.filter((k) => g?.[k]).map((k) => [k, true]));
export const SEED_RULES = (() => { const l = (Q.get('rules') || '').split(','); return rulesOf(Object.fromEntries(l.map((k) => [k, true]))); })();
export const seedParity = (s) => Number(BigInt(s) & 1n);
export const FIRST_Q = Q.get('first') === '1' ? 1 : Q.get('first') === '0' ? 0 : SEED_Q != null ? seedParity(SEED_Q) : null;
// Settings > Tiles: the standard tileset (the default: grown forests, the classic skyline -- Domed Crater, Tharsis Republic and
// the special tiles keep their looks) or the varied one (a look per placing card, forests by terraforming stage); ?tiles= overrides
export const VARIED_TILES = (() => { const q = Q.get('tiles'); if (q === 'varied' || q === 'standard') return q === 'varied'; if (Q.has('gallery')) return true; try { return localStorage.getItem('tileset') === 'varied'; } catch { return false; } })();
// Settings > Board view: the flat 2D map (board/board2d.js) or the 3D globe; ?board=2d|3d overrides for this page. Until the
// player picks one: phones get the 2D map (touch-first, small screen), everything else the globe. (A browser that cannot
// create a WebGL2 context gets the 2D map whatever this says: App's constructor)
// a device that asks for reduced motion or higher contrast gets the still 2D map too (the globe turns, its tiles
// animate). Not remembered as a choice: it follows the device setting, and Settings > Board view overrides it
const mq = (q) => { try { return matchMedia(q).matches; } catch { return false; } };
export const A11Y_2D = mq('(prefers-reduced-motion: reduce)') || mq('(forced-colors: active)') || mq('(prefers-contrast: more)');
// the 2D map the app chose by itself (a globe that took over 20 s to
// prepare, graphics that only crawl: app.js) is for that visit; the next one tries the globe again, unless two visits within a day ended so.
// (once: a "chosen" 2D map that the old rule had written itself -- it left its note's mark -- is no choice)
export const auto2dMem = new Memory('auto2dVisits');
try { if (!localStorage.getItem('gfxRule2')) { localStorage.setItem('gfxRule2', '1'); for (const k of ['auto2dSlow', 'gfxAuto', 'tfmweb.marsStill', 'tfmweb.marsStill2']) localStorage.removeItem(k); if (localStorage.getItem('auto2dNote') && localStorage.getItem('boardView') === '2d') localStorage.removeItem('boardView'); } } catch { /* private mode */ }
export const BOARD_2D_PREF = (() => { const q = Q.get('board'); if (q === '2d' || q === '3d') return q === '2d'; let s = null; try { s = localStorage.getItem('boardView'); } catch {} if (s === '2d' || s === '3d') return s === '2d'; if (auto2dMem.repeated()) return true; return A11Y_2D || (matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) <= 600); })();
// the 2D map came from the device's accessibility settings alone (the note says so once)
export const A11Y_2D_ONLY = (() => { if (!A11Y_2D || Q.get('board')) return false; let s = null; try { s = localStorage.getItem('boardView'); } catch {} return s !== '2d' && s !== '3d' && !(mq('(pointer: coarse)') && Math.min(innerWidth, innerHeight) <= 600); })();
// Settings > Animation speed: live play's waits, fly-bys, reveal trays and counters
// run at this fraction of their normal time (0: instant). A replay keeps its own speed control (pace.scale there)
export const ANIM_SPEEDS = { slow: 1.6, normal: 1, fast: 0.6, vfast: 0.35, instant: 0 };
export const lsPick = (key, table, dflt) => { let s = null; try { s = localStorage.getItem(key); } catch {} return s != null && Object.hasOwn(table, s) ? s : dflt; };
// Settings > Card size: the hand's cards [hand scale, dialog / zoom / reveal scale]
// Settings > Text size: every UI text size in app.css is calc(Npx * var(--fs)); the cards' own text follows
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
// a claim / fund move's slot in the view's ms / aw lists: 0..4 the map's, 5 the Venus Next one (Hoverlord / Venuphile)
export const maSlot = (ma, v) => { const k = ma - (v?.map ?? 0) * 5; return k >= 0 && k <= 5 ? k : ma % 5; };
export const maName = (n) => tName('ma.', n);                  // milestone / award
export const critName = (c) => (tHas('crit.' + c) ? t('crit.' + c) : CRIT[c] || c);
export const spaceName = (n) => tName('space.', n);
export const resName = (r) => t('res.' + r);                   // 0..5: M€ steel titanium plants energy heat
export const cresName = (key, n) => t('cres.' + key, { n });   // a card resource word, by count
// Viral Enhancers' either / or (dialogs.js triggerModal, replay_dec.js): 1 resource on the card just played, or 1 plant
// -- each with the count it changes ("Tardigrades — 0 microbes now → 1 (+1)" / "4 plants now → 5 (+1)"). The plant line
// used to read "take the resource back off {card}" (the engine's default had added it): read as the plant costing the
// card's resource. now = the card's count with this firing's resource on it; plants = the player's now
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
  try { fetch(new URL('api/report', location.href), { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, detail: String(detail).slice(0, 2000), build: document.querySelector('script[type=module]')?.src, ...extra }) }).catch(() => {}); } catch {}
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
// told from new players' (the live win-rate tracker, tfmc LIVEWR. Private mode / blocked storage: null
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
