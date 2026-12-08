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

// tfmc exp-c1 (Colonies C1 milestone a, 86610804; tools/expc1/TFMWEB_NOTES.md): TfmState gained its last member, the
// 144-byte colonies block `col` (7232 -> 7376), in both game states: su.st at 0 and play_tmp (83936 -> 84080).
// All zero = colonies off, exactly (the engine reads none of it unless col.on). S163-layout saves are 93264..93720
// bytes (S188h's knowledge and F137's auto_buy were appended at the end); their tail after play_tmp moves by +288.
const COL = 144, ST = 7232, TMP = 83936;              // the block; old sizeof(TfmState); old offset of play_tmp
export const C1_INNER = 4223422009;       // tw_layout_inner() of the exp-c1 layout (0xfbbc4e39)

function s163toC1(old) {
  const out = new Uint8Array(old.byteLength + 2 * COL);
  out.set(old.subarray(0, ST), 0);                      // su.st; its colonies block stays zero
  out.set(old.subarray(ST, TMP), ST + COL);             // the rest of TfmSetup .. up to play_tmp: +144
  out.set(old.subarray(TMP, TMP + ST), TMP + COL);      // play_tmp; its colonies block stays zero
  out.set(old.subarray(TMP + ST), TMP + ST + 2 * COL);  // play_saved_phase .. the session end: +288
  return out;
}

// from (meta.inner; null = pre-S163, which saved none) -> to
const STEPS = [
  { from: null, to: S163_INNER, ok: (b) => b.byteLength === S162.sess, run: s162to163, tag: 's163' },
  { from: S163_INNER, to: C1_INNER, ok: (b) => b.byteLength >= S163.sess, run: s163toC1, tag: 'c1' },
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
