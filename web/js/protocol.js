// protocol.js -- the ids of the engine session's views (web/wasm; the worker passes views through as JSON):
// D, the kind of decision pending (view.pending.kind); AK, the kind of an action (view.legal[i].k, view.last.act.k).
export const D = { NONE: 0, SETUP: 1, TILE: 2, PRELUDE_PLAY: 3, BONUS: 4, DRAFT: 5, RESEARCH: 6, ACTION: 7, FG: 8, OVER: 9, KEEP: 10, PLAY_PRELUDE: 11, TRIGGER: 12, BUY: 13 };
// World Government Terraforming's four choices come as standard projects 8 + 0..3: temperature, oxygen, an ocean, Venus (ai's TFM_SP_WGT_FIRST)
export const SP_WGT = 8;
export const AK = { PLAY: 0, SP: 1, MS: 2, AW: 3, BLUE: 4, PLANTS: 5, HEAT: 6, PASS: 7, END: 8, TRADE: 9, BUILD_COL: 10, COL_BONUS: 11, SEND: 12, PARTY: 13, TCHOICE: 14 };   // (12-14: Turmoil -- send a delegate, the ruling party's action, a Turmoil decision)
// [Colonies] the tiles' names by id (tfmc colonies.h, locked)
export const COLONY_NAMES = ['Callisto', 'Ceres', 'Enceladus', 'Europa', 'Ganymede', 'Io', 'Luna', 'Miranda', 'Pluto', 'Titan', 'Triton'];
// a trigger choice (view.pending.trig): how many of its card's firings are still to be asked after this one (Research's
// two science tags fire Olympus Conference twice). The session applies the engine's pick for every firing at once, so
// the card's count -- and trig.res -- holds their +1s too until each is asked (owner: 1 showed as 3)
export const trigLater = (tg) => (tg?.order || []).slice((tg?.i ?? 0) + 1).filter((s) => s === tg.src).length;
// which firing a trigger dialog answers: (moves, firing index, source card, card played) -- two firings at one move count differ
export const trigKey = (v) => { const tg = v?.pending?.trig; return tg ? `${v.moves}:${tg.i}:${tg.src}:${tg.card}` : null; };
