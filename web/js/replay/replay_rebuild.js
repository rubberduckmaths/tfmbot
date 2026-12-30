// replay_rebuild.js -- "What would TFMBot pick?" at a step of a replay (replay.js 💡, worker.js 'rp*' messages).
//
// A replay holds the VIEWS of a game, never engine states, and TFMBot can only be asked about an engine state (the
// session snapshot the bot server searches). So the state is rebuilt: this build's engine deals the same game again
// (the replay's seed, map and seat order), then every recorded step is played into it, in order --
//   - the player's own steps with the answer they sent (step.ans: the worker's answer messages, the same calls);
//   - TFMBot's steps (and a player's step recorded without its answer: "play for me") worked out from what the
//     views show: its move found in its legal list (the next view's last.act), its draft pick, the corporation,
//     preludes and cards of its setup, the cards of its research buy and how it paid (the hand and stock once the
//     research is over), and the choices its nets made inside a move on the server -- a Mars University discard, the
//     cards a look keeps -- stated to this engine (csrc/tw_api.c tw_rp_trig) --
//   and after every step the rebuilt view is checked against the recorded one (viewKey: the board, every player's
//   cards and stocks, the deck, the pending decision). The first difference -- a replay from an older build, whose
//   engine dealt or played differently -- ends the rebuild there: the positions before it can still be asked about,
//   the ones from it on cannot ("not available"). A recording without its seed, begun mid-game (partial), cut by a
//   reload or redacted to one seat cannot be rebuilt at all.
// The rebuild keeps a snapshot every EVERY steps and every step's answer, so the state at any position is one
// restore and at most EVERY - 1 answers away. No DOM: the worker runs it, and so do the node tests.
import { D, AK, trigLater } from '../protocol.js';

export const EVERY = 8;

// The parts of a view that a rebuilt game must reproduce exactly. Leaves out what is derived (milestone / award
// standings, tags, VP breakdowns) and what only says how the move list looks (its size, a move's fz / atk notes),
// so an engine release that changes a list's presentation, not the game, does not stop older replays
export function viewKey(v) {
  const pd = v.pending || {}, L = v.last || {};
  return JSON.stringify([
    v.gen, v.phase, v.active, v.an, v.passed, v.first, v.human, v.map, v.deck, v.discard, v.temp, v.oxy, v.oceans, v.stage, v.moves,
    v.tiles, v.claims, v.order, (v.ms || []).map((m) => m.owner), (v.aw || []).map((w) => w.funder), v.bought ?? null, v.fizzle ?? null,
    (v.players || []).map((p) => [p.corp, p.tr, p.res, p.prod, p.hand, p.played, p.events, p.preludes, p.cres, p.act]),
    [pd.kind, pd.player, pd.cards ?? null, pd.tile ?? null, pd.spaces ?? null, pd.keep ?? null],
    [L.kind, L.player, L.card, L.space], // (the expansions' own state, 12-24: without it two moves that differ only there -- a delegate to one party or another -- were the same move, and Turmoil
    // games went off a few steps later. State only: what the page is told besides -- names, incomes, discounts -- came later than some recordings)
    v.tur ? [v.tur.ruling, v.tur.dominant, v.tur.chairman, (v.tur.parties || []).map((x) => [x.leader, x.d]), v.tur.reserve, v.tur.cur, v.tur.com, v.tur.dis] : 0,
    v.col ? [(v.col.tiles || []).map((x) => [x.id, x.active, x.track, x.visitor, x.owners]), (v.col.pl || []).map((x) => [x.fleet, x.used])] : 0, v.ven ? [v.ven.scale, v.ven.cities] : 0,
  ]);
}
// a trigger choice the player is asked (Olympus Conference, Viral Enhancers): the session already applied the engine's
// pick, its +1 resource, and the page shows -- and so records -- the count from before the choice (app.js preChoice,
// since f5a10cb; with the same card's firings still to come taken off too since the owner's two-tag report -- older
// recordings took off this one only). The engine's view as such a recording shows it, to check against: [] when
// there is nothing to take off. (By the trigger's effect, as the page goes by the card: 12 Olympus Conference: on the
// card itself; 11 Viral Enhancers: on the card played; 9 Mars University: no resource.)
export function preChoice(v) {
  const pd = v?.pending, tg = pd?.trig;
  if (!tg || pd.kind !== D.TRIGGER || pd.player !== v.human) return [];
  const card = tg.e === 12 ? tg.src : tg.e === 11 ? tg.card : null, p = v.players?.[v.human];
  if (card == null || !(p?.cres?.[card] > 0)) return [];
  const off = (k) => { const players = v.players.slice(); players[v.human] = { ...p, cres: { ...p.cres, [card]: Math.max(0, p.cres[card] - k) } }; return { ...v, players }; };
  const later = trigLater(tg);
  return later ? [off(1 + later), off(1)] : [off(1)];
}
// the rebuild engine's rules (tw_api tw_rp_compat): bit 1, the bot-only list filters off (S176, S187: moves a recorded
// bot made before them); bit 2, tm-app's Hired Raiders rule for a game recorded before tfmbot.com's strict one (S175b,
// live 2026-10-04 01:49Z: its bot could still target itself or take nothing)
export const HR_STRICT_SINCE = '2026-10-04T01:49';
// [S234] Viral Enhancers' choice + the card-play trigger order went on then: a game recorded before rebuilds without (bit 4)
export const S234_SINCE = '2026-10-11T02:23';
// [S227] a setup Ecology Experts / Eccentric Sponsor with no playable card fizzles (+15 M-euro): a game recorded before
// rebuilds with the old setup (bit 8). S227_SINCE = the moment this went live (set at deploy)
export const S227_SINCE = '2026-10-11T17:51';
// [S245] a deck reshuffle seeded from the game's secret (tw_api tw_reshuffle_salt_of): a game recorded before rebuilds its
// reshuffles the old way (bit 16). S245_SINCE = the moment this went live (set at deploy)
export const S245_SINCE = '2026-10-11T23:04';
// [OLYMPUS-ORDER] the player's Olympus Conference / Mars University prompts come before a look-and-keep (Invention Contest): a
// game recorded before asked the keep first (bit 32). KEEP_ORDER_SINCE = the moment this went live (set at deploy)
export const KEEP_ORDER_SINCE = '2026-10-15T00:31';
// [S259] CEO's Favorite Project playable with no card holding a resource (BGA): a game recorded before rebuilds
// with tm-app's rule, no untargeted play (bit 64). CEO_SINCE = the moment this went live (set at deploy)
export const CEO_SINCE = '2026-10-16T20:40';
// [F198] the card-rule fixes (tw_api TW_F198_MASK): a game recorded before rebuilds at mask 0 (bit 128). F198_SINCE = the
// moment the mask went nonzero -- SET AT DEPLOY (until then the mask is 0 and the bit changes nothing)
export const F198_SINCE = '2026-11-11T16:33';
// [Turmoil] the party of a delegate bonus space (Vastitas Borealis) is the placing player's choice: a game recorded before
// rebuilds with the old automatic one, the dominant party (bit 256). TURASK_SINCE = the moment this went live (set at deploy)
export const TURASK_SINCE = '2026-11-13T17:51';
// [Turmoil] a set-up tile on a delegate bonus space asks the party first: a game recorded before rebuilds without the
// question (bit 512). TURSETUP_SINCE = the moment this went live (set at deploy)
export const TURSETUP_SINCE = '2026-11-13T20:10';
// [F201] the reserve-metal legal rule (fix bit 0x400): a game recorded before rebuilds without that bit (bit 1024). The date is the main
// site's; /experimental had the rule from 11-13 (engine 8d12ee3e): its few games of 11-13 .. 11-19 go on under SWITCH_BITS
export const F201_SINCE = '2026-11-19T03:10';
// [SETUPBUD1] the set-up purchase is paid from the corporation's own M-euro (PhoboLog keeps at most 7): a game recorded
// before rebuilds with the rule off (bit 2048; its bot could keep 8-9 and start below 0). Not a switch bit: the set-up is a
// game's first decision, and the rule off accepts everything the rule on does. SETUPBUD_SINCE = set at deploy
export const SETUPBUD_SINCE = '2026-12-07T03:27';
// [COLFA1] Aridor's / Poseidon's first action (add a colony tile / build a colony) is offered: a game recorded before
// rebuilds with it skipped, as it was (bit 4096). COLFA_SINCE = set at deploy
export const COLFA_SINCE = '2026-12-20T13:59';
// [ALLMODES1] bots are asked for World Government Terraforming, Turmoil's choices and the party of a tile's delegate: a game recorded before
// rebuilds with the engine's fixed rules (bit 8192). BOTASK_SINCE = SET AT DEPLOY
export const BOTASK_SINCE = '2026-12-25T06:02';
// the rule bits a game can cross while it is played (begun before the switch, played on after it): S234 (4), S259 (64), F198 (128), the bonus delegate (256), COLFA1 (4096)
const SWITCH_BITS = 4 | 64 | 128 | 256 | 1024 | 4096 | 8192;   // (+ COLFA1: a game saved between its set-up and its first turn)
export const rebuildMode = (created) => { const c = typeof created === 'string' && created ? created : ''; return 1 | (c && c < HR_STRICT_SINCE ? 2 : 0) | (c && c < S234_SINCE ? 4 : 0) | (c && c < S227_SINCE ? 8 : 0) | (c && c < S245_SINCE ? 16 : 0) | (c && c < KEEP_ORDER_SINCE ? 32 : 0) | (c && c < CEO_SINCE ? 64 : 0) | (c && c < F198_SINCE ? 128 : 0) | (c && c < TURASK_SINCE ? 256 : 0) | (c && c < TURSETUP_SINCE ? 512 : 0) | (c && c < F201_SINCE ? 1024 : 0) | (c && c < SETUPBUD_SINCE ? 2048 : 0) | (c && c < COLFA_SINCE ? 4096 : 0) | (c && c < BOTASK_SINCE ? 8192 : 0); };
// where two views first differ (a mismatch report): the first top-level part of viewKey that is not equal
const KEY_PARTS = ['gen', 'phase', 'active', 'an', 'passed', 'first', 'human', 'map', 'deck', 'discard', 'temp', 'oxy', 'oceans', 'stage', 'moves',
  'tiles', 'claims', 'order', 'ms', 'aw', 'bought', 'fizzle', 'players', 'pending', 'last', 'tur', 'col', 'ven'];
export function viewDiff(a, b) {
  const x = JSON.parse(viewKey(a)), y = JSON.parse(viewKey(b));
  for (let i = 0; i < KEY_PARTS.length; i++) if (JSON.stringify(x[i]) !== JSON.stringify(y[i])) return `${KEY_PARTS[i]}: ${JSON.stringify(x[i]).slice(0, 160)} vs ${JSON.stringify(y[i]).slice(0, 160)}`;
  return '';
}

// a move as the engine lists it, by what it does (the keys a replay keeps: replay_codec.js sanitizeReplay's action)
const ACT_KEYS = ['k', 'card', 'sp', 'ma', 'space', 'xs', 'bocean', 'bocean2', 'or', 'rtc', 'rtc2', 'atp', 'steal', 'stealn', 'atc', 'pss', 'disc', 'ai', 'spend', 'rfc', 'buy', 'var', 'pt', 'free', 'burn', 'vp'];
const HEX_KEYS = new Set(['space', 'xs', 'bocean', 'bocean2']);
const payKey = (p) => (p ? [p.mc || 0, p.steel || 0, p.ti || 0, p.heat || 0, (p.crp || []).map((c) => [c.card, c.res, c.n, c.v])] : [0, 0, 0, 0, []]);
// [Colonies] a trade's tile, payment kind and track steps, a colony's tile, Market Manipulation's tracks, a bonus's player
// (tw_api action_json): without them every trade is one move. col: false -- a recording whose moves lack them
const COL_KEYS = ['tile', 'tpay', 'steps', 'mup', 'mdown', 'bp'];
export function actKey(a, { hexes = true, pay = true, col = true } = {}) {
  return JSON.stringify([...ACT_KEYS.map((k) => (!hexes && HEX_KEYS.has(k) ? null : a?.[k] ?? null)), pay ? payKey(a?.pay) : null, col ? COL_KEYS.map((k) => a?.[k] ?? null) : null]);
}
const hexesOf = (a) => [a.space, ...(a.xs || []), a.bocean, a.bocean2].filter((s) => s != null && s >= 0);
// a payment as the worker's 'pay' answer takes it (k: the first card resource spent)
const payAns = (p) => { const c = (p?.crp || []).find((x) => x.v > 0 && x.n > 0); return { mc: p?.mc || 0, steel: p?.steel || 0, ti: p?.ti || 0, heat: p?.heat || 0, k: c ? c.n : 0 }; };

// cards in `after` that `before` did not have (as many times as they were added), in `after`'s order
function added(before, after) {
  const left = (before || []).slice();
  return (after || []).filter((c) => { const j = left.indexOf(c); if (j >= 0) { left.splice(j, 1); return false; } return true; });
}

// The game's options a rebuild deals with (the worker's newGame): { players (2-5), pos (the human's place in the first
// generation's turn order), beginner, nopre, colonies, noprecorp }. A replay recorded since it carried them says so
// (rp: replay_codec.js gameOf); else they are read from its first view v0 -- the seats, the human's place in the turn
// order, the Colonies board, the human's dealt corporations (one: Beginner Corporation) and preludes (none: no preludes).
// No Prelude corporations cannot be seen in the view: unrecorded, both are tried (dealKey picks). -> the candidates, in order
export function dealOpts(rp, v0) {
  const n = rp.players > 2 ? rp.players : Math.max(2, Math.min(5, v0?.players?.length || 2));
  const ord = Array.isArray(v0?.order) ? v0.order : [];
  const at = ord.indexOf(v0?.human);
  const pos = n > 2 ? (Number.isInteger(rp.pos) ? rp.pos : at >= 0 ? at : 0) : rp.first ? 0 : 1;
  const me = v0?.players?.find?.((p) => p.id === v0.human) || v0?.players?.[v0?.human] || {};
  const beginner = rp.beginner ? 1 : Array.isArray(me.dcorps) && me.dcorps.length === 1 ? 1 : 0;
  const nopre = rp.nopre ? 1 : Array.isArray(me.dpre) && me.dpre.length === 0 && Array.isArray(me.dcorps) && me.dcorps.length > 0 ? 1 : 0;
  const colonies = rp.colonies || v0?.col ? 1 : 0;
  const venus = rp.venus || v0?.ven ? 1 : 0;                  // (Venus Next: recorded, or the view's Venus block)
  const nowgt = venus && (rp.nowgt || v0?.ven?.wgt === 0) ? 1 : 0;   // (without World Government Terraforming: recorded, or the view's ven.wgt)
  const turmoil = rp.turmoil || v0?.tur ? 1 : 0;              // (Turmoil: recorded, or the view's Turmoil block)
  const base = { players: n, pos, beginner, nopre, colonies, venus, nowgt, turmoil, deal2: rp.deal2 ? 1 : 0 };
  const L = rp.noprecorp ? [{ ...base, noprecorp: 1 }] : beginner ? [{ ...base, noprecorp: 0 }] : [{ ...base, noprecorp: 0 }, { ...base, noprecorp: 1 }];
  // [DEAL2] a seed of 2^32 or more with an expansion or without Preludes has two deals (tw_api.c tw_set_deal); the recording says which: that one first,
  // then the other, should a mark be missing
  let wide = false; try { wide = BigInt(rp.seed) >= 1n << 32n; } catch {}
  return wide && (colonies || venus || turmoil || nopre) ? [...L, ...L.map((o) => ({ ...o, deal2: o.deal2 ? 0 : 1 }))] : L;
}
// the deal as the view shows it beyond viewKey (which leaves the setup's offers out): every seat's dealt corporations,
// preludes and projects (a whole recording keeps the bots' too), the Colonies board
export function dealKey(v) {
  return JSON.stringify([(v?.players || []).map((p) => [p.dcorps ?? null, p.dpre ?? null, p.dproj ?? null]), !!v?.col, !!v?.ven, !!v?.tur]);
}
// deal a new game with its options (opts: dealOpts) through the engine's calls f = { setModes, setBanPrecorps, setColonies,
// newGameN, newGame64 } -- each guarded: an engine without one (the main site's: no modes, no Colonies, 2 players only)
// deals the default, and the deal check catches the difference. The options are set every time (they persist in the engine)
export function dealGame(f, seed, first, map, opts = {}) {
  const s = BigInt(seed), lo = Number(s & 0xffffffffn), hi = Number(s >> 32n);
  const n = opts.players > 2 ? opts.players : 2;
  try { f.setModes?.(opts.beginner ? 1 : 0, opts.nopre ? 1 : 0); } catch {}
  try { f.setBanPrecorps?.(opts.noprecorp ? 1 : 0); } catch {}
  try { f.setColonies?.(opts.colonies ? 1 : 0); } catch {}
  try { f.setVenus?.(opts.venus ? (opts.nowgt ? 2 : 1) : 0); } catch {}
  try { f.setTurmoil?.(opts.turmoil ? 1 : 0); } catch {}
  try { f.setDeal?.(opts.deal2 ? 2 : 1); } catch {}
  if (n > 2 || f.newGameN) {
    try { f.newGameN(lo, hi, n, n > 2 ? opts.pos ?? 0 : first ? 0 : 1, map); return; } catch (e) { if (n > 2) throw e; }
  }
  f.newGame64(lo, hi, first, map);
}

export class ReplayRebuild {
  // E: the engine --
  //   newGame(seed: decimal string, humanFirst: 0|1, map, mode, opts: dealOpts)   view() -> view object   legal() -> the legal list
  //   answer(ans) -> rc (the worker's answer messages)     place(idx, pay, picks) -> the next hex ({done} | {err} | {cand})
  //   snapshot() -> bytes   restore(bytes)   trig(cards | null, nmu) -> tw_rp_trig   bonusOcean(space) -> tw_rp_bonus_ocean
  //   rpPass() -> tw_rp_pass (a TFMBot PASS after its turn's first action: RPFIX2)
  // rp: { views (whole, unredacted), steps ([{who, kind, ans, cut}]), seed, first (1: the human seat moved first),
  //       started, the game's options when recorded (players, pos, beginner, nopre, colonies, noprecorp), partial, full }
  constructor(E, rp) {
    this.E = E; this.rp = rp;
    this.V = rp.views; this.S = rp.steps; this.N = this.V.length;
    this.off = 0;                          // 1: the recording begins after TFMBot's setup (older builds): the engine's
                                           // own first view is position -1, and the views are indexed one on (V, S, ans)
    this.snaps = []; this.ans = [];
    this.ok = -1;                          // the last position whose state was rebuilt (and checked)
    this.why = '';                         // why the rebuild stopped before the end
  }

  // the whole game, step by step; onProgress(frac) now and then (await-able: the worker yields to its messages)
  async run(onProgress) {
    const { E, rp } = this;
    // (a partial recording too: one begun mid-game fails the deal check below; one cut by a reload rebuilds up to the cut)
    if (!rp.full || !/^\d{1,20}$/.test(String(rp.seed ?? '')) || !(rp.first === 0 || rp.first === 1)) { this.why = 'no-seed'; return this; }
    try {
      this.own = new Set();
      // [TRADETURN] not by the date: the game says it itself (view.rb bit 0, tw_api.c rulebits); a view without it = started before, rebuilt as it was (bit 16384)
      this.mode = rebuildMode(rp.started || rp.created) | (this.V[0]?.rb & 1 ? 0 : 16384); this.switchAt = Infinity;   // (the game's start; created = its upload)
      // (the game's options: recorded, or read from the first view -- dealOpts; of the candidates, the one that deals
      // the recorded view, else the first)
      const cands = dealOpts(rp, this.V[0]);
      let v0 = null, pick = -1;
      for (let k = 0; k < cands.length && pick < 0; k++) {
        E.newGame(String(rp.seed), rp.first, this.V[0].map, this.mode, cands[k]);
        v0 = E.view();
        if (dealKey(v0) === dealKey(this.V[0])) pick = k;
      }
      if (pick < 0) { pick = 0; if (cands.length > 1) { E.newGame(String(rp.seed), rp.first, this.V[0].map, this.mode, cands[0]); v0 = E.view(); } }
      this.opts = cands[pick];
      if (viewKey(v0) !== viewKey(this.V[0])) {
        // a recording whose first view came after TFMBot's setup (the bot moved before the page showed the game): the
        // engine's own first view goes before it, and TFMBot's setup is a step like the others
        if (!(v0.moves === 0 && this.V[0].moves === 1 && this.V[0].stage === 0 && v0.pending.player !== v0.human)) { this.why = 'deal: ' + viewDiff(v0, this.V[0]); return this; }
        this.V = [v0, ...this.V]; this.S = [{}, { who: 'bot' }, ...this.S.slice(1)]; this.off = 1; this.N++;
      }
    } catch (e) { this.why = 'engine: ' + (e?.message || e); return this; }
    this.snaps[0] = E.snapshot();
    this.ok = this.off ? -1 : 0;
    for (let i = 1; i < this.N; i++) {
      let r;
      try { r = this.step(i); } catch (e) { r = 'engine: ' + (e?.message || e); }
      // a game begun under older rules (S234, S259's CEO's Favorite Project) and played on after the switch (a reload, or simply
      // a long game: 2610yFkG71ybpO played an untargeted CEO after the S259 deploy): this step and the rest under the new rules,
      // if that makes it match
      if (r && (this.mode & SWITCH_BITS) && this.switchAt === Infinity && E.mode && i > this.off) {
        this.switchAt = i;
        let r2 = 'x';
        if (this.stateAt(i - 1 - this.off)) { E.mode(this.mode & ~SWITCH_BITS); try { r2 = this.step(i); } catch (e) { r2 = 'engine: ' + (e?.message || e); } }
        if (!r2) r = '';
        else { this.switchAt = Infinity; E.mode(this.mode); }
      }
      // [RPFIX3] the wider move list the rebuild uses (bit 1: moves the game itself no longer offers since S187) can ask what the game never
      // asked -- a prelude's card play with nothing playable (Ecology Experts, Eccentric Sponsor) is skipped there: this step by the game's own list
      if (r && (this.mode & 1) && E.mode && i > this.off && this.stateAt(i - 1 - this.off)) {
        const md = i >= this.switchAt ? this.mode & ~SWITCH_BITS : this.mode;
        this.own.add(i); E.mode(md & ~1);
        let r2 = 'x'; try { r2 = this.step(i); } catch (e) { r2 = 'engine: ' + (e?.message || e); }
        E.mode(md);
        if (!r2) r = ''; else this.own.delete(i);
      }
      if (r) { this.why = i <= this.off ? 'deal: ' + r : `step ${i - this.off}: ${r}`; break; }
      this.ok = i - this.off;
      if (i % EVERY === 0) this.snaps[i / EVERY] = E.snapshot();
      if (onProgress && i % 25 === 0) await onProgress(i / this.N);
    }
    return this;
  }

  // the engine at position i (0 .. ok): the state the recorded view i shows, its decision pending. false = not rebuilt
  stateAt(i) {
    if (!(i >= 0 && i <= this.ok)) return false;
    const x = i + this.off, k = Math.floor(x / EVERY);
    this.E.restore(this.snaps[k]);
    // (the rules switch inside a resumed game; a step made by the game's own list: own)
    const base = (j) => (j >= this.switchAt ? this.mode & ~SWITCH_BITS : this.mode), modeAt = (j) => (this.own.has(j) ? base(j) & ~1 : base(j));
    let md = null; const set = (m) => { if (this.E.mode && m !== md && (md != null || this.switchAt !== Infinity || this.own.size)) this.E.mode(m); md = m; };
    for (let j = k * EVERY + 1; j <= x; j++) {
      set(modeAt(j));
      if (this.apply(this.ans[j]) !== 0) { set(base(x)); return false; }
    }
    set(base(x));
    return true;
  }

  // one answer t = { ans, trig?, bo? } (trig: TFMBot's trigger choices inside its move, bo: its setup tile's bonus
  // ocean -- what its nets chose on the server, stated for this engine: csrc/tw_api.c tw_rp_trig / tw_rp_bonus_ocean)
  apply(t) {
    const E = this.E;
    if (t.noop) return 0;                              // (a reload that restored the same position: replay_rebuild step)
    if (t.trig) E.trig([...t.trig.mu, ...t.trig.keep], t.trig.mu.length);
    const bo = t.bo ?? t.ans?.bo;                      // ([RPFIX1] a TFMBot move's own bonus ocean: tw_answer_action)
    if (bo != null) E.bonusOcean(bo);
    try { return t.ans?.a === 'rppass' ? (E.rpPass ? E.rpPass() : -99) : E.answer(t.ans); } finally { if (t.trig) E.trig(null, 0); }
  }

  // play recorded step i into the engine (at position i - 1); '' = done and checked, else why not
  step(i) {
    const { E, V } = this, st = this.S[i] || {}, a = V[i - 1], b = V[i];
    if (st.cut) {
      // a reload: the view recorded after it, when it is this same position (the restored game -- the page's view may
      // carry fields an update added: a player, 2610PV7cG0YSaV), is crossed with no answer; otherwise the rebuild ends here
      const v = E.view();
      if ([v, ...preChoice(v)].some((x) => viewKey(x) === viewKey(b))) { this.ans[i] = { noop: 1 }; return ''; }
      return 'the recording was cut here';
    }
    // a view recorded with no step behind it (no who) that shows the same position -- the page's own fields changed, e.g.
    // the move effects (fx) dropped after their animation: 11 of /experimental's replays 11-11 -- is crossed with no answer
    if (!st.who && !st.ans && viewKey(a) === viewKey(b)) { this.ans[i] = { noop: 1 }; return ''; }
    const human = a.pending.player === a.human;
    const tries = [];
    if (human && st.ans) tries.push({ ans: st.ans });
    const derived = this.derive(i);
    if (human) tries.push(...derived);
    // [RPFIX1] a player's move with no recorded answer may be "play for me" (TFMBot answered it, and chose its triggers
    // as for its own moves): after the player's own tries, TFMBot's trigger choices too
    if (!human || !st.ans) {
      // TFMBot's trigger choices: the cards it kept from a look (in the order they reached its hand), the cards
      // that left its hand other than by the move itself -- a Mars University discard, maybe of a card the move had
      // just drawn -- or none of those
      const p = a.pending.player, act = b.last?.act || {}, rv = b.reveal?.player === p ? b.reveal : null;
      const keep = rv ? b.players[p].hand.filter((c) => rv.cards.some(([x, d]) => x === c && d === p)) : [];
      const held = [...a.players[p].hand, ...(rv ? rv.cards.map(([c]) => c) : [])];
      const gone = added(b.players[p].hand, held).filter((c) => c !== act.card && !(act.disc || []).includes(c));
      // (and as a last resort none at all: the engine's rules-0 choices, the bot server's own fallback)
      const trigs = [{ mu: gone, keep }, ...(gone.length ? [{ mu: [], keep }] : []), ...(human ? [] : [null])];
      for (const t of derived) for (const trig of trigs) tries.push(trig ? { ...t, trig } : t);
    }
    if (!tries.length) return `no answer for decision kind ${a.pending.kind}`;
    const snap = tries.length > 1 ? E.snapshot() : null;
    let last = '';
    for (const t of tries) {
      const rc = this.apply(t);
      const v = rc === 0 ? E.view() : null;
      // [RPFIX3 12-24] two hexes in the move's own order (loose, reorder): the engine names the listed one first, the recording the other;
      // both tiles are the same, so the move's own order is what the view should say
      if (v && t.ans.reorder && v.last && hexesOf(b.last?.act || {}).includes(v.last.space)) v.last.space = b.last.space;
      if (v && [v, ...preChoice(v)].some((x) => viewKey(x) === viewKey(b))) { this.ans[i] = t; return ''; }
      last = rc !== 0 ? `${t.ans.a} refused (${rc})` : viewDiff(v, b);
      if (snap) E.restore(snap);
    }
    return last;
  }

  // the answers that may have made step i, from the views (TFMBot's steps; a player's without a recorded answer):
  // [{ ans, bo? }]
  derive(i) {
    const V = this.V, a = V[i - 1], b = V[i], p = a.pending.player, pd = a.pending, L = b.last || {};
    if (pd.kind === D.TILE) {
      if (pd.party) return [0, 1, 2, 3, 4, 5].map((s) => ({ ans: { a: 'space', space: s } }));   // ([Turmoil] the held tile's delegate party)
      if (L.player !== p || L.kind !== D.TILE) {
        // (the player's tile on a hex that grants an ocean: that ocean is asked next, and the tile's hex is the one
        // the next step names)
        const nx = V[i + 1];
        return b.pending.kind === D.TILE && b.pending.player === p && nx?.last?.kind === D.TILE && nx.last.player === p ? [{ ans: { a: 'space', space: nx.last.space } }] : [];
      }
      // (a setup tile on a hex that grants an ocean: where that ocean went)
      const bo = b.tiles.filter(([s]) => s !== L.space && !a.tiles.some(([s2]) => s2 === s)).map(([s]) => s);
      return [{ ans: { a: 'space', space: L.space } }, ...bo.map((s) => ({ ans: { a: 'space', space: L.space }, bo: s }))];
    }
    return this.deriveAns(i).map((ans) => ({ ans }));
  }
  deriveAns(i) {
    const V = this.V, a = V[i - 1], b = V[i], p = a.pending.player, pd = a.pending, L = b.last || {};
    const mine = L.player === p;
    switch (pd.kind) {
      case D.SETUP: {
        // (no preludes dealt -- the no-preludes mode: none to choose)
        const nodeal = Array.isArray(a.players[p].dpre) && !a.players[p].dpre.length;
        const pre = nodeal ? [] : this.preludesOf(p, i), P = b.players[p], deal = a.players[p].dproj || [];
        if (!pre || !mine) return [];
        return [{ a: 'setup', corp: P.corp, pre, buys: P.hand.filter((c) => deal.includes(c)) }];
      }
      case D.DRAFT: case D.BONUS: case D.PLAY_PRELUDE: return mine && L.card >= 0 ? [{ a: 'card', card: L.card }] : [];
      case D.RESEARCH: {
        // (with the heat it paid, as the research's end shows it: Helion's split -- before S174 always M€ -- else the
        // engine's own)
        const k = this.keptOf(p, i);
        return k ? [...(k.heat != null ? [{ a: 'research', cards: k.cards, heat: k.heat }] : []), { a: 'research', cards: k.cards }] : [];
      }
      // (the offered cards in the hand after it: the engine's default -- the first K -- is in the hand already at the
      // prompt, so the cards added then missed every default card kept, and a player keeping the default refused)
      case D.KEEP: return mine ? [{ a: 'keep', cards: (pd.cards || []).filter((c) => b.players[p].hand.includes(c)) }] : [];
      case D.BUY: return mine && L.bought != null ? [{ a: 'buy', yes: L.bought ? 1 : 0 }] : [];
      case D.TRIGGER: return mine && L.topt != null ? [{ a: 'trigger', opt: L.topt, ...(L.topt && L.tdisc >= 0 ? { card: L.tdisc } : {}) }] : [];
      case D.ACTION: case D.FG: case D.PRELUDE_PLAY: return mine && L.act ? this.moveAnswers(L.act) : [];
    }
    return [];
  }

  // a move: its index in the pending player's legal list -- TFMBot's list carries every hex; the player's (S172) only
  // the move, its hexes chosen one at a time (place), its payment chosen apart (pay)
  moveAnswers(act, col = true) {
    const L = this.E.legal(), out = [];
    if (act.k === AK.SP && act.sp === 0 && (act.disc || []).length) return [{ a: 'sell', cards: act.disc.slice() }];
    const full = actKey(act, { col });
    L.forEach((x, idx) => { if (actKey(x, { col }) === full) out.push({ a: 'action', idx }); });
    const bare = actKey(act, { hexes: false, pay: false, col });
    L.forEach((x, idx) => {
      if (actKey(x, { col }) === full || actKey(x, { hexes: false, pay: false, col }) !== bare) return;
      // the hexes the listed move already fixes (its primary space) must be the move's; the others are picked
      if (!['space', 'bocean', 'bocean2'].every((k) => x[k] == null || x[k] === act[k]) || !(x.xs || []).every((s, j) => act.xs?.[j] === s)) return;
      const rest = added(hexesOf(x), hexesOf(act));
      const pay = actKey(x, { hexes: false, col }) === actKey(act, { hexes: false, col }) ? null : payAns(act.pay);
      if (rest.length) { const picks = this.picksFor(idx, pay, rest); if (picks) out.push({ a: 'place', idx, ...(pay ? { pay } : {}), picks }); }
      else if (pay) out.push({ a: 'pay', idx, pay });
    });
    // (none with the Colonies fields: a recording from before the engine listed them -- matched without)
    if (!out.length && col && COL_KEYS.some((k) => act[k] != null || L.some((x) => x[k] != null))) return this.moveAnswers(act, false);
    // [RPFIX1] the new AI's moves (12-19 on) are recorded as its own engine writes them, which differs from the site's list
    // of the same move three ways: a blue card's fixed M-euro cost as a payment (Restricted Area pay {mc: 2}; the list's
    // move has none: the engine pays it, and a separate pay answer is refused), no buy flag (Inventors' Guild; the list's
    // buy 0), and two oceans in its own order (Ice Asteroid space 32, xs [31]; the list's 31, [32]). The list's move that
    // matches up to those is tried too, after the answers above; like every answer, it counts only if the view it makes is
    // the recorded one
    const loose = [], tried = new Set(out.filter((t) => t.a === 'action').map((t) => t.idx));
    const lkey = (a) => actKey({ ...a, buy: null }, { hexes: false, pay: false, col });
    const hexset = (a) => JSON.stringify(hexesOf(a).sort((p, q) => p - q)), lk = lkey(act), hs = hexset(act), pk = JSON.stringify(payKey(act.pay));
    // (a bonus ocean the listed move leaves to the engine -- a heat conversion or standard project reaching 0 C -- is
    // named apart: bo, the rebuild's tw_rp_bonus_ocean, which tw_answer_action takes for a TFMBot move)
    const own = act.bocean != null && act.bocean >= 0 ? hexset({ ...act, bocean: null }) : null;
    L.forEach((x, idx) => {
      if (tried.has(idx) || lkey(x) !== lk) return;
      const bo = hexset(x) === hs ? null : own != null && x.bocean == null && hexset(x) === own ? act.bocean : undefined;
      if (bo === undefined) return;
      if (act.buy != null && x.buy !== act.buy) return;
      if (x.pay && JSON.stringify(payKey(x.pay)) !== pk) return;             // (a listed move without one: the engine's own)
      const reorder = bo == null && JSON.stringify(hexesOf(x)) !== JSON.stringify(hexesOf(act));
      loose.push({ a: 'action', idx, ...(bo != null ? { bo } : {}), ...(reorder ? { reorder: 1 } : {}) });
    });
    // [RPFIX2] the new AI's PASS after its first action in a turn (allowed when it is the better move). The
    // site's list offers PASS only at a turn's start (END_TURN after that); the rebuild plays it through tw_rp_pass
    // (TFMBot seats only), and like every answer it counts only if the next view is the recorded one
    if (act.k === AK.PASS && !L.some((x) => x.k === AK.PASS) && L.some((x) => x.k === AK.END)) loose.push({ a: 'rppass' });
    return [...out.slice(0, 6), ...loose.slice(0, 4)];
  }
  // the hexes of a staged placement, in the order the engine asks them: each one taken from the move's own hexes
  picksFor(idx, pay, hexes) {
    const E = this.E;
    const go = (picks, left) => {
      const r = E.place(idx, pay, picks);
      if (r.done) return left.length ? null : picks;
      if (r.err || !r.cand) return null;
      for (const s of new Set(left)) {
        if (!r.cand.includes(s)) continue;
        const j = left.indexOf(s), got = go([...picks, s], [...left.slice(0, j), ...left.slice(j + 1)]);
        if (got) return got;
      }
      return null;
    };
    return go([], hexes.slice());
  }

  // the two preludes a seat chose at setup, in the order it resolves them: its first prelude decision lists both
  preludesOf(p, i) {
    for (let j = i; j < Math.min(this.N, i + 80); j++) {
      const v = this.V[j], pd = v.pending;
      if (pd.kind === D.PLAY_PRELUDE && pd.player === p && (pd.cards || []).length === 2) return pd.cards.slice();
      if (v.stage === 2) break;
    }
    return null;
  }
  // the cards a seat bought at a research (its pool: the pending decision before step i): they reach its hand when
  // everybody has bought (the research's end), in the order bought -> { cards, heat: the heat it paid with }
  keptOf(p, i) {
    const a = this.V[i - 1], pool = a.pending.cards || [];
    for (let j = i; j < Math.min(this.N, i + 12); j++) {
      const v = this.V[j];
      if (v.phase === 1 && v.gen === a.gen) continue;            // (still the research)
      const got = added(a.players[p].hand, v.players[p].hand).filter((c) => pool.includes(c));
      const heat = a.players[p].res[5] - v.players[p].res[5];
      return v.bought && v.bought[p] !== got.length ? null : { cards: got, heat: heat >= 0 && heat <= 3 * got.length ? heat : null };
    }
    return null;
  }
}
