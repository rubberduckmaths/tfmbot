// save_migrate.js -- saved games from older engine layouts, re-laid out byte for byte so they load into this build.
// Each step maps one layout to the next; a save is walked through every step after its own layout, up to the
// layout of the engine that loads it (never past it: a step for a newer engine leaves this build's saves alone).
// Layouts are measured from wasm32 builds of the commits named (sizeof / offsetof of TwSession, TfmState, TfmPlayer).

// tfmc a650976 (S163, tfm-web 864d77f): TfmPlayer grew 1208 -> 1216 bytes -- Valley Trust's drawn bonus preludes
// (bonus_preludes_n + bonus_preludes[3]) right after `flags`, its first 1203 bytes unchanged -- in both game states
// the session holds: su.st at 0 and play_tmp (83896 -> 83936). 5 player slots each. The new fields start zeroed:
// "no first action pending", which is what every pre-S163 game had (its first actions ran through pending_first).
const S162 = { sess: 93184, states: [0, 83896], state: 7192, psize: 1208 };
const S163 = { sess: 93264, states: [0, 83936], state: 7232, psize: 1216 };
export const S163_INNER = 292224969;      // tw_layout_inner() of the S163 layout (its saves carry it as meta.inner)
const PKEEP = 1203, MAXP = 5;

function s162to163(old) {
  const out = new Uint8Array(S163.sess);
  let o = 0, n = 0;                                     // read / write positions
  const copy = (len) => { out.set(old.subarray(o, o + len), n); o += len; n += len; };
  for (let k = 0; k < 2; k++) {
    copy(S162.states[k] - o);                           // everything up to this game state
    for (let p = 0; p < MAXP; p++) {
      out.set(old.subarray(o, o + PKEEP), n);           // the player as it was; the new tail stays zero
      o += S162.psize; n += S163.psize;
    }
    copy(S162.state - MAXP * S162.psize);               // the rest of the state (board, deck, globals...)
  }
  copy(S162.sess - o);
  if (o !== S162.sess || n !== S163.sess) throw new Error('s163 migration: bad layout walk');
  return out;
}

// tfmc exp-colonies dd2ab132 (Colonies on REL-1020, /experimental; tools/colonies1/TFMWEB_NOTES.md, MIG.json): the Colonies
// engine re-lays the session out (93728 -> 94984 bytes): TfmPlayer grows (card resource slots 19 -> 31, card bitsets 5 -> 6 words),
// the deck / discard caps grow (224 -> 264), TfmState gains its 144-byte colonies block (all zero = Colonies off), in both
// game states and the knowledge block. The table was generated from full leaf dumps of both builds: [new offset,
// old offset, length]; every other byte is zero. Checked on 93 saves (state, view and legal identical at load and 6 steps on)
// and its test vector (tools/colonies1/migvec). Older, shorter saves are zero-filled to the old size first (as ever).
export const EXP_COL_INNER = 1811041521;   // tw_layout_inner() of the Colonies layout (0x6bf24cf1)
const COL_OLD = 93728, COL_NEW = 94984;
const COL_SEGS = [[0,0,933],[945,933,19],[976,952,23],[1011,975,1],[1016,976,40],[1064,1016,40],[1112,1056,154],[1272,1216,933],[2217,2149,19],[2248,2168,23],[2283,2191,1],[2288,2192,40],[2336,2232,40],[2384,2272,154],[2544,2432,933],[3489,3365,19],[3520,3384,23],[3555,3407,1],[3560,3408,40],[3608,3448,40],[3656,3488,154],[3816,3648,933],[4761,4581,19],[4792,4600,23],[4827,4623,1],[4832,4624,40],[4880,4664,40],[4928,4704,154],[5088,4864,933],[6033,5797,19],[6064,5816,23],[6099,5839,1],[6104,5840,40],[6152,5880,40],[6200,5920,154],[6360,6080,684],[7124,6764,448],[7652,7212,20],[7816,7232,25],[7842,7258,105],[7948,7364,45],[7994,7410,71],[8072,7488,2587],[10660,10076,73777],[84438,83854,55],[84496,83912,22],[84520,83936,933],[85465,84869,19],[85496,84888,23],[85531,84911,1],[85536,84912,40],[85584,84952,40],[85632,84992,154],[85792,85152,933],[86737,86085,19],[86768,86104,23],[86803,86127,1],[86808,86128,40],[86856,86168,40],[86904,86208,154],[87064,86368,933],[88009,87301,19],[88040,87320,23],[88075,87343,1],[88080,87344,40],[88128,87384,40],[88176,87424,154],[88336,87584,933],[89281,88517,19],[89312,88536,23],[89347,88559,1],[89352,88560,40],[89400,88600,40],[89448,88640,154],[89608,88800,933],[90553,89733,19],[90584,89752,23],[90619,89775,1],[90624,89776,40],[90672,89816,40],[90720,89856,154],[90880,90016,684],[91644,90700,448],[92172,91148,20],[92336,91168,3],[92340,91172,69],[92410,91242,55],[92466,91298,45],[92512,91344,286],[92800,91632,58],[92860,91692,1554],[94416,93248,22],[94440,93272,40],[94488,93312,40],[94536,93352,40],[94584,93392,40],[94632,93432,40],[94680,93472,40],[94728,93512,40],[94776,93552,40],[94824,93592,40],[94872,93632,40],[94920,93672,40],[94968,93712,12]];
function s163toCol(old) {
  const src = new Uint8Array(COL_OLD); src.set(old.subarray(0, Math.min(old.byteLength, COL_OLD)));
  const out = new Uint8Array(COL_NEW);
  for (const [n, o, len] of COL_SEGS) out.set(src.subarray(o, o + len), n);
  return out;
}

// tfmc expai1 8d12ee3e (Venus Next on /experimental; the engine also carries Turmoil, off): the session is re-laid
// out again (94984 -> 96720 bytes): TfmPlayer 1272 -> 1352 (card resource slots 31 -> 49, card_res_present a uint64, tag_counts
// 12 -> 14, card bitsets 6 -> 7 words), the deck / discard caps 264 -> 330, the knowledge rows 6 -> 7 words, TfmState gains its
// Venus block (16 bytes) and Turmoil block (144 bytes) after the Colonies block (all zero = off), in both game states. The table is generated from the debug info of both builds (every TwSession leaf by path: tools/venus_mig/, leafdump.py +
// tfmc tools/colonies1/gen_mig.py; a leaf that grew keeps its prefix, little-endian), merged into runs: [new offset, old offset,
// length]; every other byte is zero. Checked by tools/venus_migrate_test.mjs (saves made by the old build: view and legal list
// identical at load and after the same bot steps).
export const EXP_VEN_INNER = 2303756433;   // tw_layout_inner() of the Venus layout
export const EXP_COL_HASH = 2698555001, EXP_VEN_HASH = 4072988257;   // tw_layout_hash(): what the multiplayer server stores with a game
const VEN_OLD = 94984, VEN_NEW = 96720;
const VEN_SEGS = [[0,0,945],[963,945,31],[1016,976,4],[1024,980,31],[1073,1011,1],[1080,1016,48],[1136,1064,48],[1192,1112,12],[1206,1124,142],[1352,1272,945],[2315,2217,31],[2368,2248,4],[2376,2252,31],[2425,2283,1],[2432,2288,48],[2488,2336,48],[2544,2384,12],[2558,2396,142],[2704,2544,945],[3667,3489,31],[3720,3520,4],[3728,3524,31],[3777,3555,1],[3784,3560,48],[3840,3608,48],[3896,3656,12],[3910,3668,142],[4056,3816,945],[5019,4761,31],[5072,4792,4],[5080,4796,31],[5129,4827,1],[5136,4832,48],[5192,4880,48],[5248,4928,12],[5262,4940,142],[5408,5088,945],[6371,6033,31],[6424,6064,4],[6432,6068,31],[6481,6099,1],[6488,6104,48],[6544,6152,48],[6600,6200,12],[6614,6212,142],[6760,6360,764],[7656,7124,528],[8316,7652,164],[8640,7816,77649],[86307,85465,31],[86360,85496,4],[86368,85500,31],[86417,85531,1],[86424,85536,48],[86480,85584,48],[86536,85632,12],[86550,85644,142],[86696,85792,945],[87659,86737,31],[87712,86768,4],[87720,86772,31],[87769,86803,1],[87776,86808,48],[87832,86856,48],[87888,86904,12],[87902,86916,142],[88048,87064,945],[89011,88009,31],[89064,88040,4],[89072,88044,31],[89121,88075,1],[89128,88080,48],[89184,88128,48],[89240,88176,12],[89254,88188,142],[89400,88336,945],[90363,89281,31],[90416,89312,4],[90424,89316,31],[90473,89347,1],[90480,89352,48],[90536,89400,48],[90592,89448,12],[90606,89460,142],[90752,89608,945],[91715,90553,31],[91768,90584,4],[91776,90588,31],[91825,90619,1],[91832,90624,48],[91888,90672,48],[91944,90720,12],[91958,90732,142],[92104,90880,764],[93000,91644,528],[93660,92172,164],[93984,92336,2152],[96144,94488,48],[96200,94536,48],[96256,94584,48],[96312,94632,48],[96368,94680,48],[96424,94728,48],[96480,94776,48],[96536,94824,48],[96592,94872,48],[96648,94920,48],[96704,94968,16]];
export function colToVen(old) {
  const src = new Uint8Array(VEN_OLD); src.set(old.subarray(0, Math.min(old.byteLength, VEN_OLD)));
  const out = new Uint8Array(VEN_NEW);
  for (const [n, o, len] of VEN_SEGS) out.set(src.subarray(o, o + len), n);
  return out;
}

// The main site's layout from 12-19 to 12-25: the S163 session with the bot's own records (632 bytes) appended at 93728. meta.inner is still S163's (it covers the game states only): the length
// tells it apart. The session goes the two steps above; the records are arrays by card id and by seat, and this engine has 398
// cards (7 bitset words) where the main one had 268 (5):  pm_on | kg[cards + 1] | rbuys[5][32] | dp_ep | (to 8) | dp[5][words].
// kg's LAST byte is not a card but the knowledge epoch + 1: it moves to the new last place.
export const MAIN_L2SF = 94360, EXP_L2SF = 97568;
const L2_OLD = { cards: 268, words: 5 }, L2_NEW = { cards: 398, words: 7 };
const l2off = ({ cards, words }) => { const kg = 1, rb = kg + cards + 1, ep = rb + 160, dp = (ep + 1 + 7) & ~7; return { kg, rb, ep, dp, size: dp + 5 * words * 8 }; };
function mainToExp(old) {
  const a = l2off(L2_OLD), b = l2off(L2_NEW), src = old.subarray(COL_OLD), out = new Uint8Array(EXP_L2SF), rec = out.subarray(VEN_NEW);
  if (src.length !== a.size || rec.length !== b.size) throw new Error('main -> exp migration: bad record size');
  out.set(colToVen(s163toCol(old.subarray(0, COL_OLD))), 0);
  rec[0] = src[0];
  rec.set(src.subarray(a.kg, a.kg + L2_OLD.cards), b.kg);
  rec[b.kg + L2_NEW.cards] = src[a.kg + L2_OLD.cards];
  rec.set(src.subarray(a.rb, a.rb + 160), b.rb);
  rec[b.ep] = src[a.ep];
  for (let p = 0; p < 5; p++) rec.set(src.subarray(a.dp + p * L2_OLD.words * 8, a.dp + (p + 1) * L2_OLD.words * 8), b.dp + p * L2_NEW.words * 8);
  return out;
}

// from (meta.inner; null = pre-S163, which saved none) -> to
const STEPS = [
  { from: S163_INNER, to: EXP_VEN_INNER, ok: (b) => b.byteLength === MAIN_L2SF, run: mainToExp, tag: 'main' },
  { from: null, to: S163_INNER, ok: (b) => b.byteLength === S162.sess, run: s162to163, tag: 's163' },
  { from: S163_INNER, to: EXP_COL_INNER, ok: (b) => b.byteLength >= S163.sess && b.byteLength <= COL_OLD, run: s163toCol, tag: 'col' },
  { from: EXP_COL_INNER, to: EXP_VEN_INNER, ok: (b) => b.byteLength === VEN_OLD, run: colToVen, tag: 'ven' },
];

// bytes + meta of a save -> { bytes, meta } in the layout `target` (this engine's tw_layout_inner), or the save
// unchanged when no step leads on from its layout (the worker then sees the inner mismatch and starts a new game)
export function migrateSave(bytes, meta = {}, target = S163_INNER) {
  target >>>= 0;
  for (let guard = 0; guard < STEPS.length; guard++) {
    const at = meta.inner == null ? null : meta.inner >>> 0;
    if (at === target) break;
    const st = STEPS.find((s) => s.from === at && s.ok(bytes));
    if (!st || !STEPS.some((s) => s.to === target)) break;
    bytes = st.run(bytes);
    meta = { ...meta, inner: st.to, migrated: meta.migrated ? meta.migrated + '+' + st.tag : st.tag };
  }
  return { bytes, meta };
}

// the saved undo history (snapshots of the same build as the save): each entry the same way, all or nothing -- [] when one does not
// arrive in this engine's layout (an undo must never restore half a game)
export function migrateUndo(list, meta = {}, target = S163_INNER) {
  const out = [];
  for (const b of Array.isArray(list) ? list : []) {
    const m = migrateSave(new Uint8Array(b), meta, target);
    if ((m.meta.inner >>> 0) !== (target >>> 0)) return [];
    out.push(m.bytes);
  }
  return out;
}
