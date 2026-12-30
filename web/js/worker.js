// worker.js -- hosts the WASM engine (engine + session only, ~60 KB gzipped).
// TFMBot itself runs on the bot server (/api/bot, native code): the worker sends
// the session snapshot and restores the snapshot that comes back.
//
// The C session (compiled into web/wasm/) is one POD struct; undo = restoring a byte
// snapshot of it, and the same bytes are what travels to the bot server
// (layout checked with tw_layout_hash on both sides).
//
// Commit model (the UI never talks to the engine directly):
//   - every human answer is preceded by a snapshot on the undo stack;
//   - an answer that REVEALS information commits at once: one that took cards
//     off the deck (cards drawn, looked at or revealed, research dealt, a
//     reshuffle) or the prelude deck (Valley Trust), and every setup / draft /
//     research answer (a secret choice: the opponent's shows after it). A move
//     that only puts cards on the discard pile (Sell patents) stays undoable,
//     and so does the buy / keep after a look (Business Network, Business
//     Contacts...): its undo goes back to the same choice, never before the look;
//   - when the next decision belongs to the bot during the action /
//     final-greenery phase, the turn is HELD ("awaiting confirm") until
//     the human confirms, so the whole turn can still be undone;
//   - bot decisions are always committed.
import createModule from '../wasm/tfmweb.mjs';
import { D, AK, trigKey } from './protocol.js';
import { migrateSave, migrateUndo } from './save_migrate.js';
import { ReplayRebuild, dealGame } from './replay/replay_rebuild.js';

let M, api;
let undoStack = [];
let prePlay = null;        // the position before your last move (the hint at a Viral Enhancers prompt asks about the play itself)
let awaitingConfirm = false;
let confirmWhat = '';             // 'preludes': the hold after your preludes (else your turn)
let settings = { sims: 1024, apiBase: '../api/bot' };   // (the page sends js/sims.js SIMS_DEFAULT at init)
let log = [];            // decision log for the server (training/review data)
let gameMeta = {};
let busy = false;
let hinting = false, deferredAnswer = null;   // (an answer that came while a hint was being worked out: applied after it)
let layout = 0;
let staticMap = -1;      // the map the client has static data for
// which game the engine holds: a New game made while a server request was out (TFMBot's move, a hint) must not get
// that request's answer -- the old game's next position was restored over the new deal, its map with it (a player + 3
// map-mismatch reports, 10-03/04: the board drawn for the chosen map, the engine still on the old one)
let gameNo = 0;
let finishing = false;   // "Finish the game for me" (a player): TFMBot answers each of the human's decisions to the end
let shownSeq = -1;       // the last view the page has shown (its 'shown' acks): finishing's next move waits for it
// replays (replay.js Recorder records the views): every view carries a sequence
// number, and each undo snapshot the number of the first view after it, so an
// undo can say exactly which recorded views it took back (dropFrom)
let seq = 0;
const mark = (snap) => { snap.seq = seq; return snap; };
const MAPS = { 0: 'tharsis', 1: 'hellas', 2: 'elysium', 7: 'vastitas' };   // the maps the bot plays
const mapOk = (m) => (m in MAPS ? +m : 0);
// the client needs the cards + THIS map's spaces/milestones/awards before the first view of a game on it
// (keyed by the map AND Venus Next: a Venus game's static has the sixth milestone / award, Hoverlord / Venuphile. By the map
// alone, a Venus game begun on the map of the game before it kept that game's five-milestone static -- its replay recording
// then started over at the first reload, where the static came fresh, and the viewer could not check its views)
function sendStatic(map) {
  const key = map + (api.venOn() ? 1000 : 0);
  if (key === staticMap) return;
  staticMap = key;
  post({ t: 'static', data: JSON.parse(api.stat(map)), map });
}
const curMap = () => JSON.parse(api.view()).map;

const post = (m) => self.postMessage(m);
// load phases for the page's performance report (app/perf.js workerMarks), wall-clock ms: this script started, the
// engine's download, compiled and instantiated, the game set up
const wall = () => performance.timeOrigin + performance.now();
const T = { worker: wall() };
// the engine is fetched and compiled from the start -- while the page still builds the board -- not on 'init'
const engineP = loadEngine();
engineP.catch(() => {});                       // (reported where it is awaited)

function wrap() {
  const c = (n, r, a) => M.cwrap(n, r, a);
  api = {
    newGame64: c('tw_new_game64', null, ['number', 'number', 'number', 'number']),   // (seed low word, high word, human first, map)
    newGameN: c('tw_new_game_n', null, ['number', 'number', 'number', 'number', 'number']),   // (seed low, high, players, human's turn-order position, map)
    setModes: c('tw_set_modes', null, ['number', 'number']),
    setDeal: (() => { try { return M._tw_set_deal ? c('tw_set_deal', null, ['number']) : () => {}; } catch { return () => {}; } })(),   // [DEAL2] how a seed of 2^32 or more is dealt with expansions / without Preludes: 2 = the whole seed, 1 = as before
    setBanPrecorps: (() => { try { return c('tw_set_ban_precorps', null, ['number']); } catch { return () => {}; } })(),   // no Prelude corporations dealt
    setColonies: (() => { try { return c('tw_set_colonies', null, ['number']); } catch { return () => {}; } })(),
    setVenus: (() => { try { return c('tw_set_venus', null, ['number']); } catch { return () => {}; } })(),
    setTurmoil: (() => { try { return c('tw_set_turmoil', null, ['number']); } catch { return () => {}; } })(),   // [Turmoil] the next new game   // [Venus Next] the next new game   // [Colonies] the next new game
    venOn: (() => { try { return c('tw_venus_on', 'number', []); } catch { return () => 0; } })(),   // (the game in the engine is a Venus Next game)
    colOn: (() => { try { return c('tw_col_on', 'number', []); } catch { return () => 0; } })(),
    // (a game with Venus or Turmoil on: the bot server plays it with the expansion netset -- server.mjs BOT_MODELS_VT)
    vtOn: (() => { try { const a = c('tw_venus_on', 'number', []), b = c('tw_turmoil_on', 'number', []); return () => (a() || b() ? 1 : 0); } catch { return () => 0; } })(),   // (Beginner Corporation for all, no preludes) for the next new game
    view: c('tw_view_json', 'string', []),
    legal: c('tw_legal_json', 'string', []),
    stat: c('tw_static_json', 'string', ['number']),
    kind: c('tw_pending_kind', 'number', []),
    player: c('tw_pending_player', 'number', []),
    human: c('tw_human', 'number', []),
    deckN: c('tw_deck_n', 'number', []),
    discN: c('tw_discard_n', 'number', []),
    ansSpace: c('tw_answer_space', 'number', ['number']),
    ansCard: c('tw_answer_card', 'number', ['number']),
    ansAction: c('tw_answer_action', 'number', ['number']),
    sessPtr: c('tw_session_ptr', 'number', []),
    sessSize: c('tw_session_size', 'number', []),
    restored: c('tw_session_restored', null, []),
    refreshLegal: c('tw_refresh_legal', null, []),
    payOpts: c('tw_pay_options', 'string', ['number']),
    ansPay: c('tw_answer_action_pay', 'number', ['number', 'number', 'number', 'number', 'number']),
    layout: c('tw_layout_hash', 'number', []),
    inner: c('tw_layout_inner', 'number', []),
    placeBegin: c('tw_place_begin', 'string', ['number', 'number', 'number', 'number', 'number', 'number', 'number']),
    placePick: c('tw_place_pick', 'string', ['number']),
    placeAnswer: c('tw_place_answer', 'number', []),
    // [FXLOG1] the steps botd reported for a move it applied (rows of 8 ints), loaded after the snapshot's restore
    fxSet: (rows) => { try { M.ccall('tw_fx_set', null, ['array', 'number'], [new Uint8Array(Int32Array.from(rows.flat()).buffer), rows.length]); } catch {} },
    hrTargets: c('tw_hr_targets_json', 'string', ['number']),
  };
}

// [S172] a move's secondary hexes (a card's 2nd / 3rd ocean, a bonus ocean), asked one at a time: the engine's next
// hex to choose after legal move idx (with the payment chosen, if any) and the hexes picked so far, replayed from the
// start each time (the move being placed is not part of the session: nothing to undo or save).
// -> { done: 1 } | { err } | { n, slot, pre, left, cand: [...] } (+ at: how many picks were taken before an error)
function placeAfter(idx, pay, picks) {
  const p = pay || {};
  let r = JSON.parse(api.placeBegin(idx, pay ? 1 : 0, p.mc || 0, p.steel || 0, p.ti || 0, p.heat || 0, p.k || 0));
  for (let i = 0; i < (picks || []).length && !r.err; i++) {
    if (r.done) return { err: -4, at: i };                   // (more hexes than the move takes)
    r = JSON.parse(api.placePick(picks[i]));
    if (r.err) r.at = i;
  }
  return r;
}

function withU16(arr, fn) {
  const p = M._malloc(Math.max(2, arr.length * 2));
  for (let i = 0; i < arr.length; i++) M.HEAPU8.set([arr[i] & 255, arr[i] >> 8], p + i * 2);
  try { return fn(p); } finally { M._free(p); }
}
const ansSetup = (corp, p0, p1, buys) => withU16(buys, (p) => M.ccall('tw_answer_setup', 'number', ['number', 'number', 'number', 'number', 'number'], [corp, p0, p1, p, buys.length]));
const ansSell = (cards) => withU16(cards, (p) => M.ccall('tw_answer_sell', 'number', ['number', 'number'], [p, cards.length]));
const ansKeep = (cards) => withU16(cards, (p) => M.ccall('tw_answer_keep', 'number', ['number', 'number'], [p, cards.length]));
const ansResearch = (cards) => withU16(cards, (p) => M.ccall('tw_answer_research', 'number', ['number', 'number'], [p, cards.length]));
// [S174] Helion's research buy paid partly or wholly with heat (heat: how much of the cost; the rest in M€)
const ansResearchHeat = (cards, heat) => withU16(cards, (p) => M.ccall('tw_answer_research_heat', 'number', ['number', 'number', 'number'], [p, cards.length, heat]));

// one of the human's answers (the 'answer' message; a replay's rebuild plays the recorded ones the same way) -> rc
function applyAnswer(m) {
  if (m.a === 'setup') return ansSetup(m.corp, m.pre[0] ?? -1, m.pre[1] ?? -1, m.buys);   // (no preludes: -1, -1)
  if (m.a === 'space') return api.ansSpace(m.space);
  if (m.a === 'card') return api.ansCard(m.card);
  if (m.a === 'research') return m.heat != null ? ansResearchHeat(m.cards, m.heat) : ansResearch(m.cards);
  if (m.a === 'action') return api.ansAction(m.idx);
  if (m.a === 'sell') return ansSell(m.cards);
  if (m.a === 'keep') return ansKeep(m.cards);
  if (m.a === 'buy') return M.ccall('tw_answer_buy', 'number', ['number'], [m.yes ? 1 : 0]);
  if (m.a === 'trigger') return M.ccall('tw_answer_trigger', 'number', ['number', 'number'], [m.opt, m.card ?? -1]);
  if (m.a === 'pay') return M.ccall('tw_answer_action_pay2', 'number', ['number', 'number', 'number', 'number', 'number', 'number'], [m.idx, m.pay.mc, m.pay.steel, m.pay.ti, m.pay.heat, m.pay.k || 0]);
  if (m.a === 'place') { const r = placeAfter(m.idx, m.pay, m.picks); return r.done ? api.placeAnswer() : (r.err || -7); }   // (every hex chosen, or refused)
  return -99;
}

function snapshot() {
  const p = api.sessPtr(), n = api.sessSize();
  return M.HEAPU8.slice(p, p + n);
}
function restore(bytes) {
  // the session struct only ever grows at the END: an older, shorter save
  // restores with the new tail zeroed
  M.HEAPU8.fill(0, api.sessPtr(), api.sessPtr() + api.sessSize());
  M.HEAPU8.set(bytes, api.sessPtr());
  api.restored();
}

// ---- the bot server -----------------------------------------------------------
function b64bytes(s) { const bin = atob(s); const b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b; }
// the engine build (production bundles only): the server asks an outdated tab to reload
const WASM_HASH = typeof __WASM_HASH__ !== 'undefined' ? __WASM_HASH__ : '';
// pre: the position before the play, in front of the pending one (op prehint: a Viral Enhancers prompt, server botd op 7)
async function botCall(op, pre = null) {
  for (let attempt = 0; ; attempt++) {
    try {
      const r = await fetch(`${settings.apiBase}?op=${op}&sims=${settings.sims}${api.colOn() ? '&col=1' : ''}${api.vtOn() || gameMeta.venus || gameMeta.turmoil ? '&vt=1' : ''}`, {
        method: 'POST', body: pre ? new Blob([pre, snapshot()]) : snapshot(), headers: { 'content-type': 'application/octet-stream', 'x-tw-layout': String(layout), ...(WASM_HASH ? { 'x-tw-wasm': WASM_HASH } : {}) },
      });
      if (r.status === 409) {
        // a new build was deployed: save the game and let the page reload
        // itself onto the new engine (older saves restore into newer builds)
        autosave();
        post({ t: 'reload' });
        return new Promise(() => {});
      }
      if (!r.ok) throw new Error('bot server ' + r.status);
      return await r.json();
    } catch (e) {
      if (e.fatal || attempt >= 5) throw e;
      post({ t: 'thinking', on: true, msg: 'TFMBot is unreachable — retrying…' });
      await new Promise((res) => setTimeout(res, 1000 * (attempt + 1)));
    }
  }
}

// ---- replay hints (replay.js 💡) ---------------------------------------------------------
let rpb = null;            // the replay's game rebuilt (ReplayRebuild), in this worker of its own
// the engine as replay_rebuild.js drives it
const rpEngine = {
  // (the rebuild's engine only: games recorded before S187 keep the bot's own-production moves -- tw_api tw_rp_compat)
  // (opts: the game's options -- replay_rebuild.js dealGame; each call guarded: an engine without it deals the default)
  newGame(seed, first, map, mode = 1, opts) {
    try { M.ccall('tw_rp_compat', null, ['number'], [mode]); } catch {}
    dealGame({ setModes: (b, n) => api.setModes(b, n), setDeal: (x) => api.setDeal(x), setBanPrecorps: (x) => api.setBanPrecorps(x), setColonies: (x) => api.setColonies(x), setVenus: (x) => api.setVenus(x), setTurmoil: (x) => api.setTurmoil(x), newGameN: (...a) => api.newGameN(...a), newGame64: (...a) => api.newGame64(...a) }, seed, first, map, opts);
  },
  mode: (m) => { try { M.ccall('tw_rp_compat', null, ['number'], [m]); M.ccall('tw_refresh_legal', null, [], []); } catch {} },   // (the rules switch inside a resumed game; the pending list made again under them: S259 adds a move)
  view: () => JSON.parse(api.view()),
  legal: () => JSON.parse(api.legal()),
  answer: (m) => applyAnswer(m),
  place: placeAfter,
  snapshot: () => snapshot(),
  restore: (b) => restore(b),
  trig: (cards, nmu) => (cards ? withU16(cards, (p) => M.ccall('tw_rp_trig', null, ['number', 'number', 'number'], [p, cards.length, nmu])) : M.ccall('tw_rp_trig', null, ['number', 'number', 'number'], [0, -1, 0])),
  bonusOcean: (s) => M.ccall('tw_rp_bonus_ocean', null, ['number'], [s]),
  rpPass: () => M.ccall('tw_rp_pass', 'number', [], []),
};
// the bot server's hint for a rebuilt position: op=rphint (server.mjs: a per-client limit, sims capped, behind the
// live games' requests). Never reloads the page (a 409 says this page's engine is older than the server's)
async function rpCall(bytes) {
  for (let attempt = 0; ; attempt++) {
    let r = null;
    try {
      r = await fetch(`${settings.apiBase}?op=rphint&sims=2048`, {
        method: 'POST', body: bytes, headers: { 'content-type': 'application/octet-stream', 'x-tw-layout': String(layout), ...(WASM_HASH ? { 'x-tw-wasm': WASM_HASH } : {}) },
      });
    } catch {}
    if (r?.ok) return await r.json();
    if (r?.status === 409) throw Object.assign(new Error('engine version'), { code: 'version' });
    const later = r?.status === 429 || r?.status === 503;         // (the per-client limit, or the queue for replays is full)
    if (later || attempt >= 1) throw Object.assign(new Error('bot server ' + (r?.status ?? 'unreachable')), { code: later ? 'busy' : 'net' });
    await new Promise((res) => setTimeout(res, 1500));
  }
}

function state(extra = {}) {
  const view = JSON.parse(api.view());
  const k = view.pending.kind, pl = view.pending.player;
  const humanTurn = pl === view.human && k !== D.OVER && k !== D.NONE;
  return {
    t: 'view', view, seq: seq++, gid: gameMeta.started ? `${gameMeta.seed}:${gameMeta.started}` : 'legacy',
    game: { seed: gameMeta.seed64 ?? (gameMeta.seed != null ? String(gameMeta.seed) : null), map: gameMeta.mapId, first: gameMeta.humanFirst, ...(gameMeta.players > 2 ? { players: gameMeta.players, pos: gameMeta.pos } : {}), ...(gameMeta.beginner ? { beginner: 1 } : {}), ...(gameMeta.noPreludes ? { nopre: 1 } : {}), ...(gameMeta.colonies ? { colonies: 1 } : {}), ...(gameMeta.venus ? { venus: 1 } : {}), ...(gameMeta.nowgt ? { nowgt: 1 } : {}), ...(gameMeta.turmoil ? { turmoil: 1 } : {}), ...(gameMeta.noprecorp ? { noprecorp: 1 } : {}), ...(gameMeta.deal2 ? { deal2: 1 } : {}), sims: gameMeta.sims ?? null, ...(gameMeta.started ? { started: gameMeta.started } : {}), ...(gameMeta.chosen ? { chosen: 1 } : {}) },   // (started: replays pick their rules by it -- replay_rebuild.js rebuildMode)   // (the menu's reproducible ?seed= link)
    legal: humanTurn && (k === D.ACTION || k === D.FG || k === D.PRELUDE_PLAY) ? JSON.parse(api.legal()) : null,
    // [S175] Hired Raiders in your hand at your action: who can be stolen from and why not (the engine's reasons)
    hr: humanTurn && k === D.ACTION ? JSON.parse(api.hrTargets(-1)) : null,
    canUndo: undoStack.length > 0, undoN: undoStack.length, awaitingConfirm, confirmWhat: awaitingConfirm ? confirmWhat : '', ...extra,
  };
}

// The undo history is part of the save: a reopened game can still take back the moves of the turn in progress
// (a player's request, 12-06), and a turn that was waiting for Confirm waits again instead of going through. Only the
// newest UNDO_KEEP snapshots travel (undoN = the whole depth, for the page's log marks); the usual rule holds --
// the history is emptied whenever hidden cards are revealed, so a save never lets a look be taken back.
const UNDO_KEEP = 10;
function autosave() {
  post({ t: 'save', bytes: snapshot(), meta: gameMeta, log, undo: undoStack.slice(-UNDO_KEEP), undoN: undoStack.length,
    held: awaitingConfirm ? (confirmWhat || 'turn') : '' });
}
// The tutorial's gentler TFMBot: settings.soften = { q, cap }. At a main-turn action it plays, with probability q, a
// random one of its search's top moves (all of them candidates its own search weighed: never a random legal move),
// and once it has taken `cap` main-turn actions in a generation it passes. Measured against the full TFMBot in
// TUTORIAL_NOTES.md. softPick: a legal index or null (the search's own move); softCap: the PASS index or null
let softGen = -1, softActs = 0;
const softKey = (a) => JSON.stringify({ ...a, fz: undefined });
function softPick(k, think) {
  const s = settings.soften, top = think?.top;
  if (!s || k !== D.ACTION || !top || top.length < 2 || !(Math.random() < (s.q || 0))) return null;
  const j = Math.floor(Math.random() * top.length);
  if (!j) return null;
  const want = softKey(top[j].act), idx = JSON.parse(api.legal()).findIndex((a) => softKey(a) === want);
  return idx >= 0 ? idx : null;
}
function softCap(k) {
  const s = settings.soften;
  if (!s || k !== D.ACTION) return null;
  const gen = JSON.parse(api.view()).gen;
  if (gen !== softGen) { softGen = gen; softActs = 0; }
  if (softActs < (s.cap ?? 99)) return null;
  const idx = JSON.parse(api.legal()).findIndex((a) => a.k === AK.PASS);
  return idx >= 0 ? idx : null;
}
function logDecision(who, kind, payload) { log.push({ who, kind, ...payload }); }

// Run bot decisions until the human must act (or the game ends).
async function runBot() {
  if (busy) return;
  busy = true;
  try {
    for (;;) {
      const k = api.kind(), p = api.player();
      if (k === D.OVER) {
        if (finishing) { finishing = false; post({ t: 'finish', on: false, done: true }); }
        post(state({ over: true }));
        // (once per finished game: a finished game restored by a reload runs through here again, and so does the last
        // move taken back and made again -- 1,131 of the main site's 8,547 game-log lines were such copies. Posted again
        // only when the end is another one: `logged` = the moves made and the final scores, and it travels with the save)
        { const fin = JSON.parse(api.view()), key = fin.moves + ':' + fin.players.map((q) => q.vp.total).join('-');
          if (gameMeta.logged !== key) { post({ t: 'gamelog', meta: gameMeta, log, final: fin }); gameMeta.logged = key; } }
        break;
      }
      if (p === api.human() || k === D.NONE || awaitingConfirm) break;
      post({ t: 'thinking', on: true, kind: k });
      const t0 = performance.now();
      const pre = (k === D.ACTION || k === D.FG || k === D.PRELUDE_PLAY) ? JSON.parse(api.view()).pending.n : undefined;
      let r;
      const g = gameNo;
      // the tutorial's gentler TFMBot (settings.soften): past its action cap it passes; otherwise the server's search
      // moves, and now and then one of its other top moves is played instead -- here, on the position it was asked about
      const cap = softCap(k);
      if (cap != null && api.ansAction(cap) === 0) r = { rc: 0, soft: 'cap', think: null };
      else {
        try { r = await botCall('step'); } catch (e) { if (g !== gameNo) continue; post({ t: 'error', msg: String(e.message || e), sticky: true }); break; }
        if (g !== gameNo) continue;                    // (asked about the game New game replaced: the new one's turn now)
        if (r.rc !== 0 || !r.snap) { post({ t: 'error', msg: 'bot step failed rc=' + r.rc + ' kind=' + k }); break; }
        const alt = softPick(k, r.think);
        if (alt != null && api.ansAction(alt) === 0) r.soft = 'pick';
        else { restore(b64bytes(r.snap)); if (Array.isArray(r.fx)) api.fxSet(r.fx); }
      }
      if (settings.soften && k === D.ACTION) softActs++;
      if (r.legal_ok === 0) post({ t: 'warn', msg: 'engine cross-check mismatch (reported)' });
      const dt = performance.now() - t0;
      const v = JSON.parse(api.view());
      if (r.think?.sm) gameMeta.scoreModeBot = (gameMeta.scoreModeBot || 0) + 1;   // [S206-BOT] bot decisions played for score (lost)
      logDecision('bot', k, { last: v.last, ms: Math.round(dt), server_ms: r.ms, n: pre, think: r.think, ...(r.soft ? { soft: r.soft } : {}) });
      undoStack = []; // bot moves are committed
      post({ ...state(), step: { who: 'bot', kind: k, ms: dt, think: r.think } });
    }
  } finally {
    busy = false;
    post({ t: 'thinking', on: false });
    autosave();
    finishNext();
  }
}

// finishing: the human's next decision answered by TFMBot too, a moment after the last (the board shows each move);
// it stops at the game's end, on a refusal or error, on an undo, or when turned off (the menu)
function finishNext() {
  if (!finishing || busy) return;
  const g = gameNo, t0 = Date.now();
  // the board shows each move before the next one is made (a player: after Stop it "played another 4 gens" -- the board was
  // that far behind the engine, so Stop seemed not to work): wait for the page's ack of the last view (15 s at most)
  const go = () => { if (finishing && g === gameNo && !busy && !awaitingConfirm && api.kind() !== D.OVER && api.player() === api.human()) self.onmessage({ data: { t: 'autoplay' } }); };
  const wait = () => { if (!finishing || g !== gameNo) return; if (shownSeq < seq - 1 && Date.now() - t0 < 15000) { setTimeout(wait, 100); return; } setTimeout(go, 400); };
  wait();
}

// Did the answer just applied (to a decision of this kind) show the player anything hidden? The deck is the hidden
// information: a sale or a discard from hand only ADDS to the discard pile and reveals nothing (it can be undone, as
// on BGA: a player). The pile shrinking means a reshuffle into the deck (whose count can then land where it was) --
// except the buy of the card just looked at (Business Network / Inventors' Guild), which takes that one card back
// off the pile; the look itself (a deck draw) committed. Business Contacts / Invention Contest's keep only swaps the
// looked-at cards between the hand and the pile. Setup, draft and research picks are secret simultaneous choices:
// the opponent's picks show after them. Valley Trust's preludes come off the prelude deck (no deck count to watch)
function revealedBy(kind, beforeDeck, beforeDisc) {
  if (kind === D.SETUP || kind === D.DRAFT || kind === D.RESEARCH) return true;
  if (api.deckN() !== beforeDeck) return true;
  if (beforeDisc - api.discN() > (kind === D.BUY ? 1 : 0)) return true;
  return kind !== D.BONUS && api.kind() === D.BONUS && api.player() === api.human();
}

// auto: TFMBot made this decision for the human ("Bot plays my move", finishing): marked so in the game record, so
// the human-play data (training, stats) can leave it out
function afterHumanAnswer(rc, beforeDeck, beforeDisc, kind, auto = false, ans = null) {
  if (rc !== 0) {
    undoStack.pop();
    // (what the engine itself was at when it refused: the decision kind, whose it was and its move list -- the client's
    // own view can already be the next one by the time the report goes out; queue 10-04 "-1 on the only legal move")
    let at = null; try { const v = JSON.parse(api.view()); at = { kind: api.kind(), player: api.player(), human: api.human(), moves: v.moves, nLegal: JSON.parse(api.legal()).length }; } catch {}
    post({ t: 'error', msg: 'move refused (' + rc + ')', engine: at });
    post(state());
    return;
  }
  const revealed = revealedBy(kind, beforeDeck, beforeDisc);
  if (revealed) undoStack = [];
  const k = api.kind(), p = api.player();
  const handsOff = p !== api.human() && k !== D.OVER;
  // hold the hand-over only when the turn ended by itself (second action);
  // an explicit End turn / Pass is already the confirmation, and setup never holds
  const v0 = JSON.parse(api.view());
  const explicit = v0.last && v0.last.act && (v0.last.act.k === AK.PASS || v0.last.act.k === AK.END);
  const mainPhase = (kind === D.ACTION || kind === D.FG || kind === D.KEEP || kind === D.TRIGGER || kind === D.BUY) && v0.stage === 2;
  // your preludes: once the last one has resolved (the game passes to the bot) and nothing was revealed on the way
  // (a draw clears the undo stack), hold for Confirm too, so the second prelude can still be undone (a player's request)
  const preludeDone = kind === D.PLAY_PRELUDE || kind === D.TILE || kind === D.PRELUDE_PLAY;
  awaitingConfirm = handsOff && undoStack.length > 0 && (mainPhase || preludeDone) && !explicit && !settings.autoConfirm && !finishing;
  confirmWhat = awaitingConfirm && preludeDone && !mainPhase ? 'preludes' : '';
  if (!awaitingConfirm && handsOff) undoStack = [];
  const v = JSON.parse(api.view());
  logDecision('human', kind, { last: v.last, ...(auto ? { auto: 1 } : {}), ...(ans ? { ans } : {}) });
  post({ ...state(), step: { who: 'human', kind, revealed } });
  if (!awaitingConfirm) runBot();
  else autosave();
}

self.onmessage = async (e) => {
  const m = e.data;
  try {
    if (m.t === 'init') {
      Object.assign(settings, m.settings || {});
      T.init = wall();
      await engineP;
      // a save from an older engine layout is migrated first (save_migrate.js: games in progress are never lost);
      // it then restores onto the same inner layout (the session may have grown at its end: tail zeroed). Only a
      // layout with no migration step starts a new game, with a notice
      let mig = null;
      try { mig = m.restore ? migrateSave(new Uint8Array(m.restore.bytes), m.restore.meta || {}, api.inner()) : null; } catch (e) { console.warn('save migration', e); }
      const sameInner = (mig?.meta?.inner >>> 0) === (api.inner() >>> 0);
      // (the tail appends so far: S188h's knowledge, 448 bytes; the new AI's records, 848 bytes -- a window of 2 kB)
      const resumes = !!(mig && sameInner && mig.bytes.byteLength <= api.sessSize() && mig.bytes.byteLength > api.sessSize() - 2048);
      if (resumes) {
        // the saved undo history of an older layout goes the same way (the main site's players, whose build this became): each
        // entry restored once, its pending moves made again by this build, before the game itself
        const inner0 = m.restore.meta?.inner >>> 0, moved = inner0 !== (api.inner() >>> 0);
        const movedUndo = [];
        if (moved) try { for (const b of migrateUndo(m.restore.undo, m.restore.meta || {}, api.inner())) { restore(b); api.refreshLegal(); movedUndo.push(snapshot()); } }
          catch (e) { movedUndo.length = 0; console.warn('undo migration', e); }
        restore(mig.bytes);
        api.refreshLegal();                         // (saved by an older build: its pending moves, made again by this one)
        gameMeta = mig.meta;
        log = m.restore.log || [];
        // the saved undo history: snapshots of exactly this layout, or moved to it above. Their
        // replay marks are gone (seq -1): an undo to one has the recorder look the position up (rematch)
        const sameLayout = (m.restore.meta?.inner >>> 0) === (api.inner() >>> 0) && mig.bytes.byteLength === api.sessSize();
        const ud = moved ? movedUndo : sameLayout && Array.isArray(m.restore.undo) ? m.restore.undo.map((b) => new Uint8Array(b)) : [];
        undoStack = ud.length && ud.every((b) => b.byteLength === api.sessSize()) ? ud.map((b) => { b.seq = -1; return b; }) : [];
        // a turn that was waiting for Confirm (TFMBot has not moved in the save) waits again
        awaitingConfirm = !!m.restore.held && undoStack.length > 0 && api.player() !== api.human() && api.kind() !== D.OVER && !settings.autoConfirm;
        confirmWhat = awaitingConfirm && m.restore.held === 'preludes' ? 'preludes' : '';
        sendStatic(curMap());                       // the saved game's own map
      } else {
        newGame(m.seed, m.map ?? settings.map, m.humanFirst, m.players, m.modes ?? settings.modes);
      }
      T.engine = wall();
      post({ t: 'timing', marks: T });
      post({ t: 'progress', frac: 1, msg: 'ready' });
      // (a save that did not restore -- any reason -- means a new game: fresh, so the page drops the old game's log and VP points)
      post(state(m.restore && !resumes ? { fresh: true, oldSave: true } : {}));
      runBot();
    } else if (m.t === 'static') {
      // (the replay viewer, replay.js localStatic) this build's cards + one map, nothing else
      if (!M) await engineP;
      // (fix: the map-mismatch guard's redraw, app.js present) only the map the engine is on: a guard that saw a view
      // from a game since replaced must not redraw that game's map over the new one
      if (m.fix && mapOk(m.map) !== curMap()) return;
      // (m.venus: the viewer of a Venus Next replay -- the sixth milestone / award, Hoverlord / Venuphile, are in the static
      // of a Venus game only: a throwaway Venus deal first. Only the viewer's own static worker asks: it has no game)
      if (m.venus && !m.fix) { try { api.setVenus(1); api.newGame64(1, 0, 1, mapOk(m.map)); } catch {} }
      staticMap = -1;
      sendStatic(mapOk(m.map));
    } else if (m.t === 'new') {
      newGame(m.seed, m.map ?? settings.map, m.humanFirst, m.players, m.modes ?? settings.modes);
      post(state({ fresh: true }));
      runBot();
    } else if (m.t === 'save') {
      autosave();                                  // (app.js: the page is about to reload -- the slow 3D load's switch to 2D)
    } else if (m.t === 'settings') {
      Object.assign(settings, m.settings);
    } else if (m.t === 'answer') {
      // (an answer made while TFMBot is thinking about a hint for you -- the tutorial's "What would TFMBot buy?", then
      // Buy before it replied -- used to be dropped, leaving the dialog closed and the game stuck: it waits for the hint)
      if (busy) { if (hinting) deferredAnswer = m; return; }
      const kind = api.kind();
      if (api.player() !== api.human()) return;
      // an answer made for an earlier position (a second tap while the next view was still animating in): its
      // index points into a move list that is gone -- drop it rather than refuse it ("move refused (-1)")
      if (m.at != null && JSON.parse(api.view()).moves !== m.at) { post({ t: 'stale' }); return; }
      // a trigger answer for an earlier firing at the same move count (Olympus Conference, then Mars University: anomaly 11-13)
      if (m.a === 'trigger' && m.tk != null && trigKey(JSON.parse(api.view())) !== m.tk) { post({ t: 'stale' }); post(state()); return; }
      // an answer of the wrong KIND for the decision the engine is at -- a dialog from the previous decision still on
      // screen (a prelude picked while Great Aquifer's ocean waited for its hex: "move refused (-1)") -- is stale too:
      // drop it and re-send the state, so the screen shows the real decision again (and say so, to find the dialog)
      const FITS = { card: [D.PLAY_PRELUDE, D.BONUS, D.DRAFT], space: [D.TILE], place: [D.ACTION, D.FG, D.PRELUDE_PLAY] };   // (place: a move with its hexes, S172)
      if (FITS[m.a] && !FITS[m.a].includes(kind)) {
        post({ t: 'anomaly', kind: 'answer-kind', detail: `${m.a} answer at decision kind ${kind}`, data: { a: m.a, kind, at: m.at } });
        post({ t: 'stale' }); post(state()); return;
      }
      const bd = api.deckN(), bc = api.discN();
      undoStack.push(mark(snapshot()));
      if (kind === D.ACTION) prePlay = undoStack[undoStack.length - 1];
      const rc = applyAnswer(m);
      // (the setup answer in full -- corporation, preludes, the cards bought -- so a game's setup can be rebuilt from its log:
      // the bot's later picks depend on it; F163, 10-14)
      afterHumanAnswer(rc, bd, bc, kind, false, m.a === 'setup' ? { corp: m.corp, pre: m.pre, buys: m.buys } : null);
    } else if (m.t === 'payopts') {
      // (asked for an earlier position -- a tap on a move list the game has since left: no options, the flow ends)
      if (m.at != null && JSON.parse(api.view()).moves !== m.at) { post({ t: 'payopts', idx: m.idx, stale: true }); return; }
      post({ t: 'payopts', idx: m.idx, opts: JSON.parse(api.payOpts(m.idx)) });
    } else if (m.t === 'place') {
      // [S172] the next hex of a move being placed; with idxs: the first one for each of several moves (which hexes a
      // bonus ocean asked BEFORE the card's own tile may take, per tile hex). req: the flow's request number
      if (m.at != null && JSON.parse(api.view()).moves !== m.at) { post({ t: 'place', req: m.req, stale: true }); return; }
      if (m.idxs) post({ t: 'place', req: m.req, each: m.idxs.map((i) => placeAfter(i, m.pay, m.picks)) });
      else post({ t: 'place', req: m.req, ...placeAfter(m.idx, m.pay, m.picks) });
    } else if (m.t === 'undo') {
      if (busy || !undoStack.length) return;
      if (finishing) { finishing = false; post({ t: 'finish', on: false }); }
      const snap = undoStack.pop();
      restore(snap);
      awaitingConfirm = false;
      log.push({ who: 'human', kind: 'undo' });
      post({ ...state(), undone: true, ...(snap.seq >= 0 ? { dropFrom: snap.seq } : { rematch: true }) });
      // the save must follow the undo: a turn held for Confirm was saved WITH its moves, so closing the tab after an
      // undo brought the undone card back, played, with nothing left to undo (Discord 12-06, a player)
      autosave();
    } else if (m.t === 'shown') {
      shownSeq = Math.max(shownSeq, +m.seq || 0);      // (the page caught up to this view: finishNext's pace)
    } else if (m.t === 'finish') {
      // "Finish the game for me" on / off (app/chrome.js); from here on the human seat's moves are TFMBot's (the record)
      finishing = !!m.on && api.kind() !== D.OVER;
      if (finishing) {
        gameMeta.finishFrom ??= JSON.parse(api.view()).gen;
        if (awaitingConfirm) { awaitingConfirm = false; undoStack = []; post(state()); runBot(); }
        else finishNext();
      }
      post({ t: 'finish', on: finishing });
    } else if (m.t === 'confirm') {
      if (!awaitingConfirm) return;
      awaitingConfirm = false;
      undoStack = [];
      post(state());
      runBot();
    } else if (m.t === 'hint') {
      if (busy) return;
      busy = true; hinting = true;
      gameMeta.hints = (gameMeta.hints || 0) + 1;       // (the game log says how much help the player took: the win stats can split them out)
      post({ t: 'thinking', on: true, msg: 'TFMBot is considering your options…' });
      const g = gameNo;
      try {
        const r = await (m.op === 'sellhint' ? botCall('sellhint') : prePlay && api.kind() === D.TRIGGER ? botCall('prehint', prePlay) : botCall('hint'));   // (sellhint: the Sell patents dialog's pick)
        if (g === gameNo) post({ t: 'hint', idx: r.rc, think: r.think });
      } catch (err) { if (g === gameNo) post({ t: 'error', msg: String(err.message || err) }); }
      busy = false; hinting = false;
      post({ t: 'thinking', on: false });
      if (g !== gameNo) { deferredAnswer = null; runBot(); return; }   // (a New game meanwhile: its TFMBot was kept waiting)
      if (deferredAnswer) { const d = deferredAnswer; deferredAnswer = null; self.onmessage({ data: d }); }
    } else if (m.t === 'buyhint') {
      // the buy-or-discard choice after a look (Business Network, Inventors' Guild): the bot has no search for it (its
      // own buy is decided inside its action, before the card is seen), so both outcomes are scored by the evaluator
      // (the win-chance meter's) and the better one is TFMBot's pick (a player: no suggestion in that dialog)
      if (busy || api.kind() !== D.BUY || api.player() !== api.human()) { post({ t: 'buyhint', yes: null }); return; }
      busy = true; hinting = true;
      gameMeta.hints = (gameMeta.hints || 0) + 1;
      post({ t: 'thinking', on: true, msg: 'TFMBot is considering your options…' });
      const s0 = snapshot(), p = [], g = gameNo;
      try {
        const h = await botCall('hint').catch(() => null);   // (the bot's own choice for this buy)
        if (g === gameNo && (h?.rc === 0 || h?.rc === 1)) p.push(h.rc, 1 - h.rc);   // (as two outcomes: the pick wins)
        // (its answer or none)
      } catch { /* (no pick: the dialog says nothing) */ } finally { if (g === gameNo) restore(s0); }
      const [pBuy, pDisc] = g === gameNo ? p : [];
      post({ t: 'buyhint', yes: pBuy == null && pDisc == null ? null : pDisc == null || (pBuy != null && pBuy > pDisc) ? 1 : 0 });
      busy = false; hinting = false;
      post({ t: 'thinking', on: false });
      if (g !== gameNo) { deferredAnswer = null; runBot(); return; }
      if (deferredAnswer) { const d = deferredAnswer; deferredAnswer = null; self.onmessage({ data: d }); }
    } else if (m.t === 'autoplay') {
      // let the bot answer the human's pending decision ("play for me" / tests)
      if (busy) return;
      // (a request still queued when the game ended -- finishing's last move: nothing to answer, not a refusal; 10-27 anomaly)
      const k0 = api.kind();
      if (k0 === D.OVER || k0 === D.NONE) { if (finishing) { finishing = false; post({ t: 'finish', on: false, done: k0 === D.OVER }); } post(state(k0 === D.OVER ? { over: true } : {})); return; }
      busy = true;
      gameMeta.autoplays = (gameMeta.autoplays || 0) + 1;
      const kind = api.kind();
      const bd = api.deckN(), bc = api.discN();
      undoStack.push(mark(snapshot()));
      let rc = -1;
      const g = gameNo;
      try {
        const r = await botCall(finishing ? 'finish' : 'auto');   // (finishing: the server plays for score once the game is lost -- tfmc S206)
        if (g !== gameNo) { busy = false; runBot(); return; }
        if (r.rc === 0 && r.snap) { restore(b64bytes(r.snap)); if (Array.isArray(r.fx)) api.fxSet(r.fx); rc = 0; } else rc = r.rc;
      } catch (err) { if (g !== gameNo) { busy = false; runBot(); return; } post({ t: 'error', msg: String(err.message || err) }); }
      busy = false;
      if (rc !== 0 && finishing) { finishing = false; post({ t: 'finish', on: false }); }
      afterHumanAnswer(rc, bd, bc, kind, true);
    } else if (m.t === 'rpInit') {
      // [replay hints] (replay.js 💡, a worker of its own: no game here) the replay's game rebuilt in this engine
      // (replay/replay_rebuild.js), then TFMBot asked about its positions ('rpHint')
      if (!M) await engineP;
      if (m.apiBase) settings.apiBase = m.apiBase;
      rpb = new ReplayRebuild(rpEngine, m.rp);
      await rpb.run(async (frac) => { post({ t: 'rpProgress', frac }); await new Promise((res) => setTimeout(res, 0)); });
      if (rpb.why) console.info('replay hints: rebuilt to position', rpb.ok, '--', rpb.why);
      post({ t: 'rpReady', ok: rpb.ok, why: rpb.why });
    } else if (m.t === 'rpHint') {
      // what TFMBot would pick at position i: the bot server's hint (the live 💡's search, its sims capped there), and
      // the player's own move it points at (r.rc indexes the player's move list)
      const i = m.i;
      if (!rpb || !rpb.stateAt(i)) { post({ t: 'rpHint', i, err: 'na' }); return; }
      const legal = JSON.parse(api.legal());
      try {
        const r = await rpCall(snapshot());
        if (r.rc === -104) { post({ t: 'rpHint', i, err: 'mode' }); return; }     // (a mode the new AI does not play yet)
        post({ t: 'rpHint', i, rc: r.rc, think: r.think, act: r.rc >= 0 ? legal[r.rc] ?? null : null, ms: r.ms });
      } catch (e) { post({ t: 'rpHint', i, err: e.code || 'net' }); }
    }
  } catch (err) {
    post({ t: 'error', msg: String(err && err.stack || err) });
  }
};

async function loadEngine() {
  // the production build renames the binary (CDN-cacheable extension)
  // (a production build serves the engine at a content-hashed URL, relative to this script: tools/build_dist.mjs)
  const WASM = typeof __WASM_URL__ !== 'undefined' ? __WASM_URL__ : null;
  M = await createModule({ locateFile: (f) => new URL(WASM && f.endsWith('.wasm') ? WASM : '../wasm/' + f, import.meta.url).href });
  T.wasm = wall();
  try { const e = performance.getEntriesByType('resource').find((x) => /tfmweb\.wasm/.test(x.name)); if (e) { T.wasmGet0 = performance.timeOrigin + e.startTime; T.wasmGet = performance.timeOrigin + e.responseEnd; } } catch { /* no Resource Timing */ }
  wrap();
  layout = api.layout() >>> 0;
}

// a new game's seed: 64 bits from the browser's CSPRNG, end to end (tw_new_game64 -> the engine's RNG; it was 31 bits
// of Math.random). A ?seed=<n> link and the tutorial pass their own (a decimal string, BigInt-safe): the same seed, map
// and seat deal the same opening hands (the bot's moves come from the server's search, so only the deal repeats)
const randomU32 = () => { try { return self.crypto.getRandomValues(new Uint32Array(1))[0]; } catch { return (Math.random() * 2 ** 32) >>> 0; } };
const randomU64 = () => { let w; try { w = self.crypto.getRandomValues(new Uint32Array(2)); } catch { w = [randomU32(), randomU32()]; } return (BigInt(w[1]) << 32n) | BigInt(w[0]); };
const toSeed = (x) => { try { if (x == null || x === '') return null; const b = BigInt(x); return b >= 0n && b < 1n << 64n ? b : null; } catch { return null; } };
function newGame(seed, map, humanFirst, players, modes) {
  const s = toSeed(seed) ?? randomU64();
  const lo = Number(s & 0xffffffffn), hi = Number(s >> 32n);
  map = mapOk(map ?? 0);
  // 3-5 players (/experimental: settings.players): the human's place in the first generation's turn order, at random
  const n = Math.max(2, Math.min(5, +(players ?? settings.players ?? 2) || 2));
  let pos = null;
  const md = { beginner: modes?.beginner ? 1 : 0, nopre: modes?.nopre ? 1 : 0 };
  try { api.setModes(md.beginner, md.nopre); } catch { /* an engine without modes (the main site's) */ }
  api.setBanPrecorps(modes?.noprecorp ? 1 : 0);
  // [Colonies] 2-5 players
  api.setColonies(modes?.colonies ? 1 : 0);
  // [Venus Next] on /experimental: the Venus cards and track, World Government Terraforming (with or without Colonies)
  // modes.nowgt: Venus Next without the World Government Terraforming step (tw_set_venus 2)
  api.setVenus(modes?.venus ? (modes.nowgt ? 2 : 1) : 0);
  api.setTurmoil(modes?.turmoil ? 1 : 0);   // [Turmoil] parties, delegates, global events (any mix with Venus / Colonies)
  // [DEAL2] a new random game with an expansion or without
  // Preludes is dealt from the whole 64-bit seed, and says so (deal2: its replay, its ?seed= link's rules). A seed that comes without the mark -- an older
  // link, an older replay's "deal it again" -- deals what it always dealt
  const deal2 = (toSeed(seed) == null || !!modes?.deal2) && hi !== 0 && !!(modes?.colonies || modes?.venus || modes?.turmoil || md.nopre);
  api.setDeal(deal2 ? 2 : 1);
  if (n > 2) { pos = randomU32() % n; humanFirst = pos === 0 ? 1 : 0; api.newGameN(lo, hi, n, pos, map); }
  else {
    humanFirst = humanFirst ?? settings.humanFirst ?? (randomU32() & 1);
    humanFirst = humanFirst ? 1 : 0;
    api.newGame64(lo, hi, humanFirst, map);
  }
  gameNo++;
  undoStack = [];
  awaitingConfirm = false;
  finishing = false;
  // meta.seed stays the low 32-bit word as a NUMBER (the game logs' analysis tools key and sort on it); seed64 is the
  // whole seed, a decimal string (the ?seed= link). For a seed below 2^32 the two agree
  gameMeta = { seed: lo, seed64: s.toString(), humanFirst, ...(n > 2 ? { players: n, pos } : {}), ...(md.beginner ? { beginner: 1 } : {}), ...(md.nopre ? { noPreludes: 1 } : {}), ...(modes?.colonies ? { colonies: 1 } : {}), ...(modes?.venus ? { venus: 1 } : {}), ...(modes?.venus && modes?.nowgt ? { nowgt: 1 } : {}), ...(modes?.turmoil ? { turmoil: 1 } : {}), ...(modes?.noprecorp ? { noprecorp: 1 } : {}), ...(deal2 ? { deal2: 1 } : {}), map: MAPS[map], mapId: map, started: new Date().toISOString(), sims: settings.sims, bot: 'server', inner: api.inner() >>> 0, ...(settings.tutorial ? { tutorial: 1 } : {}), ...(toSeed(seed) != null ? { chosen: 1 } : {}) };
  log = [];
  sendStatic(map);
}
