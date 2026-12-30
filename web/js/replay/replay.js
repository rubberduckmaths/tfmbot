// replay.js -- game replays: the recorder (live play) and the viewer (?replay=<id>).
//
// RECORDING. A replay is the ordered list of the views the human saw after
// each COMMITTED step -- states, never a re-simulation, so rewinds and card
// draws cannot diverge and a replay stays valid across engine releases. The
// recorder takes a copy of every 'view' message as it arrives from the worker
// (whole: both players' hands, packs and draws -- the file is uploaded only once
// the game is over, and the viewer shows it from either player's seat, redacted
// to what that player could see; recordings begun before that are redacted to the
// human's view at recording time and play from the human's seat only), drops consecutive duplicates, and on an undo drops
// exactly the views the undo took back (the worker tags each view with a
// sequence number and each undo with the first number it took back). Steps are
// kept as JSON diffs against the view before, and mirrored step by step into
// IndexedDB so a reload (a deploy reloads every open game) carries on the same
// recording; a reload that restored a different position than the last one
// recorded is marked as a cut. Thinking time is never recorded. At game over
// the replay is gzipped (CompressionStream) and posted once to /api/replay.
//
// PARTIAL RECORDINGS. A game whose recording was lost (or whose engine build
// changed mid-game) is recorded from the point this page first saw it; the upload says partial: true and the
// viewer starts there, with a note.
//
// VIEWING. ?replay=<id> boots the app without a game worker: the replay's own
// static data (cards + map) builds the board, and its views go through the
// same present() live play uses, so tiles land, cards fly, counters tick and
// the log fills. On top: a caption per move, each decision the watched player
// made in a dialog as a step of its own -- that dialog, what was offered, the
// choice lit, TFMBot's pick on request (replay_dec.js) --, the hexes on offer
// before a placement, a banner for milestones / awards, the victim of an attack
// marked, measured pacing, and a transport bar (previous / play / next, a
// scrubber with generation ticks, a speed control; keys: space, ←/→,
// shift+←/→). The bar counts steps (this.P: a view, or a view's decision
// dialog), not views. A seek renders the target step directly, after finishing
// (without showing) any step in flight.
import { ReplayAnnot } from './replay_annot.js';
import { REPLAY_FMT, REPLAY_VERSION, jdiff, jequal, redact, decodeViews, checkReplay, vhash, staticMatches, sanitizeReplay, gameOf } from './replay_codec.js';
import { ReplayDecisions } from './replay_dec.js';
import { mixin } from '../mixin.js';
import { t, tName, tj, has as tHas } from '../i18n.js';
import { moonStateOf } from '../board/moons.js';
import { WORKER_URL, apiUrl } from '../paths.js';
import { $, h, esc } from '../dom.js';
import { D } from '../protocol.js';
import { viewKey } from './replay_rebuild.js';
import { TUTORIAL } from '../app/shared.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
export const REPLAY_ID = /^(?:\d{4}[0-9A-Za-z]{10}|L[0-9A-Za-z]{13})$/;      // (L...: a game of the bot ladder)
export const replayUrl = (id) => new URL(`./?replay=${id}`, location.href.split('?')[0]).href;
const buildId = () => (document.querySelector('script[type=module]')?.src.match(/\/v\/([0-9a-f]{6,})\//) || [])[1] || 'dev';
const MAX_STEPS = 8000, MAX_BYTES = 24e6;          // in-memory bound (a real game is ~300 steps, ~150 KB)

// ---------------------------------------------------------------- IndexedDB
// one recording at a time: store 'steps' (key = step index), store 'meta' (key 'cur')
const store = {
  open() {
    if (this.p) return this.p;
    this.p = new Promise((res) => {
      try {
        const r = indexedDB.open(TUTORIAL ? 'tfmweb-replay-tut' : self.TFM_EXP ? 'tfmweb-replay-exp' : 'tfmweb-replay', 1);   // (the tutorial's game records apart: one recording per store; /experimental's too)
        r.onupgradeneeded = () => { r.result.createObjectStore('steps'); r.result.createObjectStore('meta'); };
        r.onsuccess = () => res(r.result);
        r.onerror = r.onblocked = () => res(null);
      } catch { res(null); }
    });
    return this.p;
  },
  async run(mode, fn) {
    const db = await this.open();
    if (!db) return null;
    return new Promise((res) => {
      try {
        const tx = db.transaction(['steps', 'meta'], mode);
        const out = fn(tx.objectStore('steps'), tx.objectStore('meta'));
        tx.oncomplete = () => res(out && 'result' in out ? out.result : out ?? true);
        tx.onerror = tx.onabort = () => res(null);
      } catch { res(null); }
    });
  },
  async load() {
    const db = await this.open();
    if (!db) return null;
    return new Promise((res) => {
      try {
        const tx = db.transaction(['steps', 'meta'], 'readonly'), out = {};
        tx.objectStore('meta').get('cur').onsuccess = (e) => { out.meta = e.target.result; };
        tx.objectStore('steps').getAll().onsuccess = (e) => { out.steps = e.target.result; };
        tx.oncomplete = () => res(out);
        tx.onerror = tx.onabort = () => res(null);
      } catch { res(null); }
    });
  },
  reset(meta) { return this.run('readwrite', (s, m) => { s.clear(); m.put(meta, 'cur'); }); },
  meta(meta) { return this.run('readwrite', (s, m) => { m.put(meta, 'cur'); }); },
  put(i, step) { return this.run('readwrite', (s) => { s.put(step, i); }); },
  truncate(n) { return this.run('readwrite', (s) => { s.delete(IDBKeyRange.lowerBound(n)); }); },
};

// ---------------------------------------------------------------- recorder
const isStart = (v) => v.stage === 0 && v.gen <= 1 && !(v.tiles || []).length;

export class Recorder {
  constructor(app) {
    this.app = app;
    this.chain = Promise.resolve();
    this.gid = null;
    this.static = null;
    this.clear();
  }
  clear() {
    this.steps = []; this.views = []; this.seqs = [];
    this.partial = false; this.truncated = false; this.dead = false; this.bytes = 0;
    this.pendingAns = null; this.checkRestore = false; this.upP = null; this.full = true; this.game = null;
    // (and the previous game's replay id: kept, a reload during the NEXT game restored it as that game's, so it was
    // never uploaded and its game-over / Recent games link opened the old replay -- a player)
    this.uploaded = null;
    this.result = new Promise((res, rej) => { this._res = res; this._rej = rej; });
    this.result.catch(() => {});
  }
  onStatic(data) { this.static = data; this.hs = vhash(data); }
  // every 'view' message from the worker, in arrival order (before present() shows it)
  onView(m) {
    if (!this.static || !m.view) return;
    let v;
    try { v = clone(m.view); } catch (e) { console.warn('replay: view not recorded', e); return; }
    const rec = { v, gid: m.gid || 'legacy', seq: m.seq, who: m.step?.who, kind: m.step?.kind, dropFrom: m.dropFrom, rematch: !!m.rematch, over: !!m.over || v.pending?.kind === D.OVER, fresh: !!m.fresh, game: m.game };
    this.chain = this.chain.then(() => this.handle(rec)).catch((e) => console.warn('replay recorder', e));
  }
  // the human's answer (what was chosen: setup picks, research buys...), for the next human step
  noteAnswer(msg) {
    let a = null;
    try { a = clone(msg); } catch {}
    this.chain = this.chain.then(() => { this.pendingAns = a; });
  }
  async handle(rec) {
    if (rec.gid !== this.gid) await this.begin(rec);
    // the deal (seed, seat order): the viewer rebuilds the game from it to ask TFMBot about a position (💡)
    // (started: when the game began -- a rebuild picks its rules by it, replay_rebuild.js rebuildMode)
    const g = gameOf(rec.game);   // (gameOf keeps only the deal's fields: seed, seat, start, the game's options)
    if (g && (!this.game || (!this.game.started && g.started))) { this.game = g; this.saveMeta(); }
    if (!this.full) rec.v = redact(this.app.mask(rec.v));   // (a recording begun redacted stays redacted)
    if (rec.dropFrom != null) {
      const i = this.seqs.findIndex((q) => q != null && q >= rec.dropFrom);
      if (i >= 0) this.truncate(i);
    }
    if (rec.who !== 'human') this.pendingAns = null;
    // an undo back to a position from before a reload (the saved undo history): its mark is gone, so the position
    // is looked up among the recorded views, like a reload's
    if (rec.rematch) this.checkRestore = true;
    if (this.checkRestore) {
      // a reload: the restored position should be one we recorded (normally the last)
      this.checkRestore = false;
      // (the same position, by its state: an update may add view fields -- 10-05, the discounts on offered cards cut
      // every game reloaded in a draft, which then lost its 💡 and 🔎: a player)
      for (let k = this.views.length - 1; k >= Math.max(0, this.views.length - 80); k--) {
        if (!jequal(this.views[k], rec.v) && viewKey(this.views[k]) !== viewKey(rec.v)) continue;
        if (k + 1 < this.views.length) this.truncate(k + 1);
        this.seqs[k] = rec.seq;
        if (rec.over) this.finish();
        return;
      }
      rec.cut = true;
      this.partial = true;
      this.saveMeta();
    }
    const last = this.views[this.views.length - 1];
    if (last && !rec.cut && jequal(last, rec.v)) { if (rec.over) this.finish(); return; }
    this.append(rec);
    if (rec.over) this.finish();
  }
  async begin(rec) {
    this.gid = rec.gid;
    this.clear();
    const saved = rec.fresh ? null : await store.load();
    if (saved?.meta?.gid === rec.gid && saved.meta.hs === this.hs && saved.steps?.length && !saved.meta.dead) {
      this.steps = saved.steps;
      this.views = decodeViews(this.steps);
      this.seqs = [];
      this.partial = !!saved.meta.partial; this.truncated = !!saved.meta.truncated; this.full = !!saved.meta.full;
      this.game = gameOf(saved.meta.game);
      this.bytes = this.steps.reduce((n, s) => n + JSON.stringify(s).length, 0);
      this.checkRestore = true;
      if (saved.meta.uploaded) { this.uploaded = saved.meta.uploaded; this.upP = Promise.resolve(saved.meta.uploaded); this._res(saved.meta.uploaded); }
      return;
    }
    this.partial = !isStart(rec.v);
    await store.reset(this.meta());
  }
  meta() { return { gid: this.gid, hs: this.hs, partial: this.partial, truncated: this.truncated, dead: this.dead, full: this.full, uploaded: this.uploaded || null, ...(this.game ? { game: this.game } : {}) }; }
  saveMeta() { store.meta(this.meta()); }
  truncate(n) {
    this.steps.length = Math.min(this.steps.length, n); this.views.length = this.steps.length; this.seqs.length = Math.min(this.seqs.length, n);
    this.bytes = this.steps.reduce((s, x) => s + JSON.stringify(x).length, 0);
    store.truncate(n);
  }
  append(rec) {
    if (this.dead) return;
    const i = this.steps.length, prev = this.views[i - 1];
    const st = {};
    if (rec.who) st.who = rec.who;
    if (rec.kind != null) st.kind = rec.kind;
    if (rec.who === 'human' && this.pendingAns) st.ans = this.pendingAns;
    this.pendingAns = null;
    if (!prev || rec.cut) st.v = rec.v; else st.d = jdiff(prev, rec.v);
    if (rec.cut) st.cut = 1;
    const size = JSON.stringify(st).length;
    if (this.steps.length >= MAX_STEPS || this.bytes + size > MAX_BYTES) { this.truncated = true; this.dead = true; this.saveMeta(); return; }
    this.bytes += size;
    this.steps.push(st); this.views.push(rec.v); this.seqs[i] = rec.seq;
    store.put(i, st);
  }
  finish() {
    if (this.upP) return;
    // (the answer belongs to the game that was recorded: when a new game had begun before the upload came back, its id
    // became the NEW game's -- that game was then never uploaded and its own link opened the old replay; 12-10)
    const gid = this.gid;
    this.upP = this.upload().then((id) => { if (this.gid !== gid) return id; this.uploaded = id; this.saveMeta(); this._res(id); return id; },
      (e) => { console.warn('replay upload:', e.message || e); if (this.gid === gid) this._rej(e); });
  }
  payload() {
    const last = this.views[this.views.length - 1];
    return {
      fmt: REPLAY_FMT, v: REPLAY_VERSION, build: buildId(), created: new Date().toISOString(),
      partial: this.partial, truncated: this.truncated, human: last.human, map: last.map, ...(this.full ? { full: 1 } : {}), ...(this.game ? { game: this.game } : {}),
      result: { winner: last.winner, tie: last.tie, gen: last.gen, vp: last.players.map((p) => p.vp.total) },
      static: this.static, steps: this.steps,
    };
  }
  async upload() {
    if (this.steps.length < 2 || !this.static) throw new Error('nothing recorded');   // (one position is not a replay)
    const json = JSON.stringify(this.payload());
    let body = json, type = 'application/json';
    try {
      if (typeof CompressionStream === 'function') { body = await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(); type = 'application/octet-stream'; }
    } catch { body = json; type = 'application/json'; }
    for (let attempt = 0; attempt < 4; attempt++) {
      let r = null;
      try { r = await fetch(new URL('api/replay', location.href), { method: 'POST', headers: { 'content-type': type }, body }); } catch {}
      if (r?.ok) { const j = await r.json().catch(() => null); if (typeof j?.id === 'string' && REPLAY_ID.test(j.id)) return j.id; }
      if (r && r.status >= 400 && r.status < 500 && r.status !== 429) throw new Error('replay rejected ' + r.status);
      await new Promise((res) => setTimeout(res, 1500 * (attempt + 1)));
    }
    throw new Error('replay upload failed');
  }
}

// ---------------------------------------------------------------- viewer
const SPEEDS = [0.5, 1, 2, 4];
// the decisions TFMBot gives a hint for (csrc/tw_api.c tw_hint): a tile's hex, a look-then-buy and the order of the
// preludes have none
const HINT_KINDS = [D.SETUP, D.DRAFT, D.RESEARCH, D.ACTION, D.FG, D.PRELUDE_PLAY, D.KEEP, D.TRIGGER, D.BONUS, D.PLAY_PRELUDE, D.TILE];

// this build's cards + one map, from its own engine in a worker of its own (only the
// 'static' request: no game, no bot, nothing saved) -> {data, map}
function localStatic(map, venus = false) {
  return new Promise((res, rej) => {
    let w;
    try { w = new Worker(WORKER_URL, { type: 'module' }); } catch (e) { return rej(e); }
    const done = (f, x) => { clearTimeout(timer); w.terminate(); f(x); };
    const timer = setTimeout(() => done(rej, new Error('engine timeout')), 120000);
    w.onmessage = (e) => { const m = e.data; if (m?.t === 'static') done(res, m); else if (m?.t === 'error') done(rej, new Error(m.msg)); };
    w.onerror = (e) => done(rej, new Error(e.message || 'engine failed to load'));
    w.postMessage({ t: 'static', map: Number.isInteger(map) ? map : -1, ...(venus ? { venus: 1 } : {}) });
  });
}

export class ReplayViewer {
  // hooks: { bootDone() } -- dismisses the loading screen (app.js owns it)
  constructor(app, id, hooks = {}) {
    this.app = app; this.id = id; this.hooks = hooks;
    this.i = 0; this.target = 0; this.playing = false; this.epoch = 0;
    this.lock = Promise.resolve(); this.running = 0;
    this.hints = new Map(); this.hintAt = null;          // (💡: the answers by position, the one being asked)
    let sp = 1; try { sp = +localStorage.getItem('replaySpeed') || 1; } catch {}
    this.speed = SPEEDS.includes(sp) ? sp : 1;
  }
  get pace() { return this.app.pace; }
  sleep(ms) { return this.pace.sleep(ms); }

  async boot() {
    const A = this.app;
    document.body.classList.add('replay');
    let r = null;
    try {
      if (!REPLAY_ID.test(this.id)) throw Object.assign(new Error('bad id'), { nf: true });
      const res = await fetch(new URL('api/replay/' + encodeURIComponent(this.id), location.href));
      if (res.status === 404) throw Object.assign(new Error('not found'), { nf: true });
      if (!res.ok) throw new Error('http ' + res.status);
      r = await res.json();
    } catch (e) { return this.fail(e.nf ? 'rp.err.notFound' : 'rp.err.load'); }
    // A replay file is untrusted (anyone can upload one). The board is drawn with this
    // build's own cards and map (its engine: localStatic), never the file's; every view is
    // rebuilt through a strict schema (replay_codec.js sanitizeReplay) before anything shows it
    const bad = checkReplay(r);
    if (bad) return this.fail(bad);
    const mapId = r.steps[0].v.map;
    let local;
    // (a Venus Next game: its static has the sixth milestone / award)
    try { local = await localStatic(mapId, !!r.steps[0].v?.ven); } catch (e) { console.info('replay: engine', e?.message || e); return this.fail('rp.err.load'); }
    if (local.map !== mapId) return this.fail('rp.err.format');
    if (!staticMatches(r.static, local.data)) return this.fail('rp.err.version');
    let rp;
    try { rp = sanitizeReplay(r, local.data, mapId); } catch (e) { console.info(e?.message || e); return this.fail(e?.key || 'rp.err.format'); }
    this.r = { partial: rp.partial, full: rp.full, game: rp.game, created: typeof r.created === 'string' ? r.created.slice(0, 32) : '' }; this.steps = rp.steps; this.NV = rp.views.length;
    // whose seat the replay is watched from: a whole recording (rp.full) can be watched from either
    // player's, each view redacted to what that player could see; an older one only from the human's
    this.raw = rp.views; this.human0 = rp.views[0].human;
    const pv = new URLSearchParams(location.search).get('pov'), pov = pv ? +pv : NaN;   // (no ?pov: the player's own seat -- +null was seat 0)
    this.setSeat(rp.full && Number.isInteger(pov) && rp.views[0].players[pov] ? pov : this.human0);
    window.tfmReplay = this;                                  // (tests)
    A.onMsg({ t: 'static', data: local.data, map: mapId });
    for (let k = 0; k < 600 && !(A.db && A.map); k++) await new Promise((res) => setTimeout(res, 20));
    if (!(A.db && A.map)) return this.fail('rp.err.load');
    this.pace.scale = 1 / this.speed;
    A.botReady = true;
    try {
      await A.present({ t: 'view', view: clone(this.views[0]) });   // the first view: the board, the boot screen's end
      this.positions();
      this.precompute();
      this.buildBar();
      this.bindKeys();
      this.caption(0, false);
      this.updateBar();
      A.layout();
    } catch (e) { console.info('replay: cannot show', e?.message || e); return this.fail('rp.err.format'); }
    this.ready = true;
    // (playing starts 1.6 s after the board is on screen: the loading screen can stay up a while for the shaders, app.js)
    const go = () => { const b = document.getElementById('boot'); if (b && !b.classList.contains('gone')) return setTimeout(go, 250); setTimeout(() => { if (!this.touched) this.play(); }, 1600); };
    if (!new URLSearchParams(location.search).has('paused')) go();
  }

  fail(key) {
    this.hooks.bootDone?.();
    const box = h('div', 'panel rp-err');
    box.innerHTML = `<h2>${esc(t(key))}</h2><p>${esc(t('rp.err.sub'))}</p>`;
    const b = h('button', 'primary', esc(t('rp.play')));
    b.onclick = () => { location.href = location.href.split('?')[0]; };
    box.appendChild(b);
    $('#ui').appendChild(box);
    this.failed = key;
    window.tfmReplay = this;
  }

  // The replay's steps (this.P, what the bar counts): every recorded view [i, 0], and after a view that asks the
  // watched player a decision live play asks in a dialog, that dialog [i, 1] (replay_dec.js). this.at[i]: the step of
  // view i. Rebuilt with the seat: the other player's decisions are secret
  positions() {
    const P = [], at = [];
    for (let i = 0; i < this.NV; i++) { at[i] = P.length; P.push([i, 0]); if (this.decAt(i)) P.push([i, 1]); }
    this.P = P; this.at = at; this.N = P.length;
  }
  // the step of view i (d: its decision's dialog, if it has one); the view on screen (tests); the view of the target
  pos(i, d = 0) { const k = this.at[i]; return d && this.P[k + 1]?.[0] === i ? k + 1 : k; }
  get vi() { return this.P?.[this.i]?.[0] ?? 0; }
  tv() { return this.P[this.target][0]; }

  // One pass over the whole game with live play's own log code (no DOM): the
  // feed after every view, and each view's caption (by view; the generation starts as steps)
  precompute() {
    const A = this.app, V = this.views, keep = A.view;
    A.rpCollect = true;
    A.feedItems = []; A.prevLogView = null; A.heldRevealLog = null;
    this.feedLen = [0]; this.held = [null]; this.heldRv = [[]]; this.caps = [this.startCaption()];
    const gens = [0];
    let heldRv = [];
    try {
      for (let i = 1; i < this.NV; i++) {
        const a = V[i - 1], b = V[i], st = this.steps[i], step = this.stepOf(i);
        A.view = b;
        if (b.gen !== a.gen) gens.push(i);
        if (!st.cut) {
          step.effects = A.effectsOf(a, b);
          const note = A.attackNote(a, b);
          if (note) step.effects = (step.effects ? step.effects + ' · ' : '') + note;
          A.logStep(b, step);
          if (b.reveal && b.moves !== a.moves && b.stage === 0 && b.reveal.player !== b.human) heldRv = [...heldRv, { reveal: b.reveal, last: b.last, human: b.human }];
          if (b.stage !== 0) heldRv = [];
        } else { A.prevLogView = b; heldRv = []; }
        this.feedLen[i] = A.feedItems.length; this.held[i] = A.heldRevealLog; this.heldRv[i] = heldRv;
        this.caps[i] = this.captionOf(a, b, st, step, i);
      }
    } finally {
      A.rpCollect = false;
      A.view = keep;
    }
    this.gens = gens.map((i) => this.at[i]);
    this.items = A.feedItems;
    A.feedItems = [];
    A.prevLogView = V[0];
  }
  stepOf(i) {
    const st = this.steps[i], a = this.views[i - 1], flip = this.seat !== this.human0;
    // ('human' = the seat watched from; with 3-5 players another seat's own decisions are told by whose they are)
    const who = st.who && flip ? (a.players.length > 2 ? (a.pending.player === this.seat ? 'human' : 'bot') : { human: 'bot', bot: 'human' }[st.who]) : st.who;
    return { who: who || (a.pending.player === a.human ? 'human' : 'bot'), kind: st.kind ?? a.pending.kind };
  }
  // the human's recorded answer at step i (only theirs is recorded: from the other seat, none)
  ansOf(i) { return (this.seat === this.human0 && this.steps[i].ans) || {}; }
  // the views as the player in `seat` saw them
  setSeat(seat) {
    this.seat = seat;
    const A = this.app;
    this.views = this.raw.map((v) => redact(A.mask(clone({ ...v, human: seat }))));   // (always: a no-op on an older, already redacted recording)
  }
  // watch from the other seat: the same view, redrawn (captions, log and decision steps rebuilt for it; a decision
  // dialog of the seat left becomes its view)
  switchSeat() {
    if (!this.ready || !this.r.full) return;
    const playing = this.playing;
    this.pause();
    this.abort();
    return this.run(() => {
      this.pace.skip = false;
      this.cleanup();
      const [vi, d] = this.P[this.target];
      const ids = this.views[0].players.map((p) => p.id); this.setSeat(ids[(ids.indexOf(this.seat) + 1) % ids.length]);   // (round the table)
      this.positions();
      this.precompute();
      this.feed(0, true);              // (the log starts over for this seat: the render below appended onto the other seat's)
      this.target = this.pos(vi, d);
      this.barTicks();
      this.render(this.target);
      try { const u = new URL(location.href); u.searchParams.set('pov', this.seat); history.replaceState(null, '', u); } catch {}
    }).then(() => { if (playing) this.play(); });
  }
  startCaption() {
    const A = this.app, key = A.map?.key, v = this.views[0];
    const map = key && tHas(`map.${key}.name`) ? t(`map.${key}.name`) : key || '';
    return { html: esc(t(this.r.partial || !(v.stage === 0 && v.gen <= 1) ? 'rp.startPartial' : 'rp.start', { map, n: v.gen })), sub: '', c: '#c9ced8' };
  }
  captionOf(a, b, st, step, i) {
    const A = this.app;
    if (st.cut) return { html: esc(t('rp.cut')), sub: '', c: '#c9ced8' };
    const p = b.last?.player ?? -1, you = p === b.human, who = A.pname(p);
    let main = A.describe(b, a) || '';
    // a tile decision: say which tile ("You placed a greenery at row 4, hex 3")
    if (a.pending.kind === D.TILE && b.last?.kind === D.TILE && ['city', 'greenery', 'ocean'][a.pending.tile] && b.last.space >= 0) {
      main = t('rp.placed', { who: `<b style="color:${A.pcolor(p)}">${esc(who)}</b>`, tile: esc(t('tilew.' + ['city', 'greenery', 'ocean'][a.pending.tile])), at: t('log.at', { space: esc(A.spaceWhere(b.last.space)) }) });
    }
    if (a.pending.kind === D.RESEARCH && a.pending.player === a.human && you) main = t('rp.bought', { who: `<b style="color:${A.pcolor(p)}">${esc(who)}</b>`, n: this.chosenOf(i).chosen.length });
    const sub = [A.revealText(b), step.effects].filter(Boolean).join('<br>');
    return { html: main || esc(t('rp.move')), sub, c: p >= 0 ? A.pcolor(p) : '#c9ced8' };
  }

  // what the human was offered at step i, and what they chose
  chosenOf(i) {
    const a = this.views[i - 1], b = this.views[i], me = a.human, pd = a.pending, ans = this.ansOf(i);
    // setup and research are SIMULTANEOUS: every player's choice is applied together after the last one, so the hand
    // at a player's own step can still lack what they bought. Read it where the phase resolves (a player: the replay
    // said TFMBot bought 0 at a research where it bought 2) -- the replay stays in step with what really happened
    let rv = b;
    if (pd.kind === D.SETUP || pd.kind === D.RESEARCH) { let k = i; while (k < this.NV - 1 && this.views[k].pending.kind === pd.kind && this.views[k].gen === a.gen) k++; rv = this.views[k]; }
    const hand = rv.players[me].hand;
    const inHand = (ids) => { const left = hand.slice(); return ids.filter((c) => { const j = left.indexOf(c); if (j < 0) return false; left.splice(j, 1); return true; }); };
    switch (pd.kind) {
      case D.DRAFT: return { offered: pd.cards || [], chosen: [ans.card ?? b.last.card].filter((c) => c != null && c >= 0) };
      case D.RESEARCH: return { offered: pd.cards || [], chosen: ans.cards || inHand(pd.cards || []) };
      case D.KEEP: return { offered: pd.cards || [], chosen: ans.cards || inHand(pd.cards || []) };
      case D.PLAY_PRELUDE: case D.BONUS: return { offered: pd.cards || [], chosen: [ans.card ?? b.last.card].filter((c) => c != null && c >= 0) };
      case D.BUY: return { offered: pd.buy ? [pd.buy.card] : [], chosen: b.last.bought && pd.buy ? [pd.buy.card] : [] };
      case D.SETUP: {
        const P = a.players[me];
        let pre = ans.pre;
        if (!pre) {                                          // (recorded without the answer): the preludes that turn up later
          const seen = new Set();
          for (let k = i; k < Math.min(this.NV, i + 60); k++) {
            const v = this.views[k];
            v.players[me].preludes.forEach((c) => seen.add(c));
            if (v.pending.player === me && v.pending.kind === D.PLAY_PRELUDE) (v.pending.cards || []).forEach((c) => seen.add(c));
            if (v.fizzle >= 0) seen.add(v.fizzle);
          }
          pre = (P.dpre || []).filter((c) => seen.has(c));
        }
        return { groups: [
          { label: t('tab.corp'), offered: P.dcorps || [], chosen: [ans.corp ?? rv.players[me].corp] },
          { label: t('tab.preludes'), offered: P.dpre || [], chosen: pre },
          { label: t('rp.projects'), offered: P.dproj || [], chosen: ans.buys || inHand(P.dproj || []) },
        ], chosen: ans.buys || inHand(P.dproj || []) };
      }
    }
    return { offered: [], chosen: [] };
  }

  // ------------------------------------------------------------ transport
  run(fn) {
    const p = this.lock.then(async () => { this.running++; try { return await fn(); } finally { this.running--; } });
    this.lock = p.catch((e) => { console.warn('replay', e); });
    return p;
  }
  // finish the step in flight at once (its sleeps return immediately; the target is rendered after)
  abort() { this.epoch++; this.pace.flush(); }
  seek(to, keepPlaying = true) {
    if (!this.ready) return;
    to = Math.max(0, Math.min(this.N - 1, to | 0));
    this.touched = true;
    if (!keepPlaying) this.pause();
    this.target = to;
    this.abort();
    this.updateBar();
    return this.run(() => {
      this.pace.skip = false;
      if (this.target !== to) return;                    // a later seek is queued: it renders
      this.cleanup();
      this.render(to);
    });
  }
  next() {
    if (!this.ready) return;
    this.touched = true;
    this.pause();
    if (this.target >= this.N - 1) return;
    const to = ++this.target;
    if (this.running) this.abort();
    this.updateBar();
    return this.run(() => this.stepTo(to));
  }
  prev() { if (this.ready) this.seek(this.target - 1, false); }
  genStart(i) { let s = 0; for (const g of this.gens) if (g <= i) s = g; return s; }
  prevGen() { const s = this.genStart(this.target); this.seek(this.target > s ? s : this.genStart(s - 1)); }
  nextGen() { const n = this.gens.find((g) => g > this.target); this.seek(n ?? this.N - 1); }
  toggle() { this.playing ? this.pause() : this.play(); }
  pause() { if (this.playing) { this.playing = false; this.updateBar(); } }
  async play() {
    if (!this.ready || this.playing) return;
    this.touched = true;
    // (at the end it stays at the end -- the owner: replays never loop; "Watch again" on the end screen, Home or the
    // scrubber go back to the start. Play at the last step used to start over: the scrubber let go at the end while
    // playing, Space, a seat switch -- the replay looped)
    if (this.target >= this.N - 1) { this.updateBar(); return; }
    this.playing = true;
    this.updateBar();
    while (this.playing && this.target < this.N - 1) {
      const to = ++this.target;
      this.updateBar();
      await this.run(() => this.stepTo(to));
    }
    this.playing = false;
    this.updateBar();
  }
  setSpeed(s) {
    this.speed = s;
    this.pace.scale = 1 / s;
    try { localStorage.setItem('replaySpeed', String(s)); } catch {}
    this.updateBar();
  }

  // one animated step `to` (from the step before it): a decision's dialog opening over its view, or the next view
  async stepTo(to) {
    this.pace.skip = false;
    const ep = this.epoch;
    if (this.i !== to - 1) { this.cleanup(); this.render(to - 1); }
    const [vi, d] = this.P[to], fromDec = this.P[to - 1][1];
    const done = () => { if (ep === this.epoch) return false; this.pace.skip = false; this.cleanup(); this.render(to); return true; };
    if (d) {
      // (nothing else moves: the view is the one already drawn)
      this.i = to;
      this.caption(to, true);
      await this.decision(vi, true);
      if (done()) return;
      await this.sleep(this.decMs(vi) * 0.6);
      done();
      return;
    }
    const A = this.app, a = this.views[vi - 1], b = this.views[vi], st = this.steps[vi];
    if (st.cut) { this.cleanup(); this.render(to); return; }
    this.i = to;
    this.caption(to, true);
    if (fromDec) this.decClose(); else await this.offer(vi);    // (the dialog answered: it closes as the answer plays)
    if (done()) return;
    A.feedItems = this.items.slice(0, this.feedLen[vi - 1]);
    A.prevLogView = a; A.heldRevealLog = this.held[vi - 1]; A.heldReveals = this.heldRv[vi - 1].slice();
    const last = to === this.N - 1;
    await A.present({ t: 'view', view: clone(b), step: this.stepOf(vi), over: last && b.pending.kind === D.OVER, rpAnimated: true });
    if (done()) return;
    // (the live log writes the step's line when its animation starts -- app.js logChain, after present returns): wait
    // for it, or the sync below rebuilt the log with that line and the late write added it a second time
    await (A.logChain || Promise.resolve());
    if (done()) return;
    this.syncFeed(vi);
    this.highlight(a, b);
    await this.dwell(a, b, to);
    done();
  }

  // step k, drawn directly: no animation, nothing left over from before (a decision step: its view, and its dialog)
  render(k) {
    const [i, d] = this.P[k];
    const A = this.app, V = this.views, v = clone(V[i]);
    A.uiFx.quiet = true;
    A.tileSrc = {}; A.preludeSrc = null; A.savedLog = null;
    const hist = [];
    let prev = null;
    for (let k = 0; k <= i; k++) {
      const x = k === i ? v : V[k];
      A.noteTileSources(prev, x, k === 0);
      if (x.stage === 2 && (!hist.length || hist[hist.length - 1].gen !== x.gen)) hist.push({ gen: x.gen, vp: x.players.map((p) => p.vp.total) });
      else if (hist.length) hist[hist.length - 1].vp = x.players.map((p) => p.vp.total);
      prev = x;
    }
    A.history = hist;
    A.view = v; A.legal = null; A.awaitingConfirm = false; A.canUndo = false; A.flow = null;
    A.board.syncTiles(v.tiles, false);
    A.board.setGlobals(v.temp, v.oxy, v.oceans); A.audio.setTerraform(v.temp, v.oxy, v.oceans);
    A.renderAll();
    A.board.setMoonState(moonStateOf(v, A.db, A.map), false);
    A.board.spaceCards?.setState(v, A.db, false);
    A.board.syncClaims?.(v.claims || []);
    finishTweens(A.board);
    this.settleBoard();
    this.feed(i);
    A.prevLogView = V[i]; A.heldRevealLog = this.held[i]; A.heldReveals = this.heldRv[i].slice();
    this.i = k;
    this.caption(k, false);
    if (d) this.decision(i, false);
    this.updateBar();
  }
  // the globe settles into the drawn view at once: the night-side city lights (a slow fade in
  // board/board3d.js) and the forests re-dressed for a new stage (board/tiles/, one per frame, animated)
  // are run to their end over the next frames, while nothing else is playing
  settleBoard() {
    const B = this.app.board, cu = B.pmat?.uniforms?.uCities;
    if (!Array.isArray(B.tweens)) return;
    if (cu) cu.value = Math.min(1, (this.app.view.tiles || []).filter(([, ty]) => ty === 2 || ty === 3).length / 10);
    const ep = this.epoch;
    let n = 0;
    const f = () => {
      if (ep !== this.epoch || this.running || n++ > 120) return;
      finishTweens(B);
      if (B.tileArt?.regrowQ?.size || B.tweens.length || n < 3) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }
  // the feed / log as they were after step i (appended when going forward, rebuilt otherwise)
  feed(i, rebuild = false) {
    const A = this.app, n = this.feedLen[i], cur = A.feedItems || [];
    A.rpBulk = true;
    try {
      if (!rebuild && cur.length <= n && cur.every((x, k) => x === this.items[k])) {
        for (let k = cur.length; k < n; k++) { cur.push(this.items[k]); A.addFeedItem(this.items[k], false); }
        A.feedItems = cur;
      } else {
        A.feedItems = this.items.slice(0, n);
        $('#log-list').innerHTML = ''; A.feedEl().innerHTML = '';
        for (const it of A.feedItems) A.addFeedItem(it, false);
      }
    } finally { A.rpBulk = false; }
  }
  // after an animated step: the live log code wrote the same lines; keep the precomputed ones (a rebuild if they differ)
  syncFeed(i) {
    const A = this.app;
    if ((A.feedItems || []).length !== this.feedLen[i]) this.feed(i, true); else A.feedItems = this.items.slice(0, this.feedLen[i]);
  }
  cleanup() {
    const A = this.app;
    $('#flyer')?.replaceChildren();
    A.stickyTray = null;
    $('#toast')?.classList.remove('show');
    this.decClose(); A.closeZoom?.();                 // (any dialog: a decision's, the score screen)
    A.board.clearHighlight(); A.board.clearPicked?.();
    $('#prompt')?.classList.add('hidden');
    $('#hintbox')?.remove();
    document.querySelectorAll('.rp-victim, .rp-hl').forEach((e) => e.classList.remove('rp-victim', 'rp-hl'));
    finishTweens(A.board);
    A.board.fxGen = (A.board.fxGen || 0) + 1;         // (board/board2d.js: delayed effects of the step in flight are dropped)
    const svg = A.board.svg;
    if (svg && document.getAnimations) for (const an of document.getAnimations()) { const tg = an.effect?.target; if (tg && svg.contains(tg)) { try { an.finish(); } catch { an.cancel(); } } }
  }

  // ------------------------------------------------------------ highlights
  // before the step: the hexes on offer before the watched player's placement (what they were offered in a dialog --
  // the setup, a draft, a research... -- is a step of its own before this one: replay_dec.js)
  async offer(i) {
    const A = this.app, a = this.views[i - 1], pd = a.pending;
    if (pd.player !== a.human || pd.kind !== D.TILE || pd.party || !(pd.spaces || []).length) return;
    A.board.highlight(pd.spaces, () => {}, ['city', 'greenery', 'ocean'][pd.tile] || 'special');
    await this.sleep(1100);
    A.board.clearHighlight();
  }
  // after the step: milestones / awards, the victim of an attack, the placed tiles once more
  highlight(a, b) {
    const A = this.app, ep = this.epoch;
    const banner = (html, color) => {
      const el = h('div', 'rp-banner', html);
      el.style.setProperty('--pc', color);
      $('#flyer').appendChild(el);
      el.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.06)', opacity: 1, offset: 0.15 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.8 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }],
        { duration: 2600 * this.pace.scale, easing: 'ease-out', fill: 'both' }).finished.then(() => el.remove(), () => el.remove());
    };
    b.ms.forEach((m, k) => {
      if (m.owner < 0 || a.ms[k].owner >= 0) return;
      banner(`<small>${esc(t('rp.msClaimed', { who: A.pname(m.owner) }))}</small><b>🏆 ${esc(tName('ma.', m.name))}</b>`, A.pcolor(m.owner));
      $('#mss')?.children[k]?.classList.add('rp-hl');
    });
    b.aw.forEach((w, k) => {
      if (w.funder < 0 || a.aw[k].funder >= 0) return;
      banner(`<small>${esc(t('rp.awFunded', { who: A.pname(w.funder) }))}</small><b>🎖 ${esc(tName('ma.', w.name))}</b>`, A.pcolor(w.funder));
      $('#aws')?.children[k]?.classList.add('rp-hl');
    });
    // the victim: whoever the move targeted, if they lost something
    const act = b.last?.act || {}, vic = act.atp;
    if (vic != null && vic >= 0 && vic !== b.last.player && b.players[vic] && a.players[vic]) {
      const pa = a.players[vic], pb = b.players[vic];
      const lost = pb.res.some((x, r) => x < pa.res[r]) || pb.prod.some((x, r) => x < pa.prod[r]) || Object.keys(pa.cres || {}).some((c) => (pb.cres?.[c] ?? 0) < pa.cres[c]);
      if (lost) { const el = $(`.pb[data-p="${vic}"]`); if (el) { el.classList.remove('rp-victim'); void el.offsetWidth; el.classList.add('rp-victim'); } }
    }
    const placed = b.tiles.filter(([s, ty, o]) => !a.tiles.some(([s2, t2, o2]) => s2 === s && t2 === ty && o2 === o)).map(([s]) => s);
    if (placed.length) {
      const who = b.last?.player ?? -1, col = parseInt((who >= 0 ? A.pcolor(who) : '#ffffff').slice(1), 16);
      A.board.ensureVisible?.(placed[0]);
      setTimeout(() => { if (ep === this.epoch) placed.forEach((s) => A.board.flashSpace(s, col)); }, 900 * this.pace.scale);
    }
  }
  // how long step `at` (from view a to b) stays before the next one (1× speed; the speed control scales it)
  async dwell(a, b, at) {
    const k = a.pending.kind, human = a.pending.player === a.human;
    let ms = { [D.ACTION]: 1300, [D.FG]: 1300, [D.PRELUDE_PLAY]: 1300, [D.TILE]: 1000, [D.SETUP]: 1400, [D.DRAFT]: human ? 600 : 450, [D.RESEARCH]: 900 }[k] ?? 900;
    if (b.reveal && b.moves !== a.moves) ms += 1100;                    // cards drawn / revealed: time to read them
    if (b.gen !== a.gen) ms += 1600;                                     // a new generation
    if (b.ms.some((m, x) => m.owner >= 0 && a.ms[x].owner < 0) || b.aw.some((w, x) => w.funder >= 0 && a.aw[x].funder < 0)) ms += 1400;
    if (this.app.stickyTray) {                                           // a public reveal stays up a while, then goes
      await this.sleep(2800);
      this.app.stickyTray?.__out?.();
    }
    await this.sleep(ms);
    for (const s of document.querySelectorAll('#flyer .rvtray.sticky')) s.remove();   // (a fizzled prelude's note)
    if (at === this.N - 1) this.pause();
  }

  // ------------------------------------------------------------ "What would TFMBot pick?" (💡)
  // At a decision of the player who played TFMBot, watched from their seat (TFMBot's own moves are what it picked; from
  // its seat the player's cards are hidden): the game is rebuilt up to that position in this build's engine -- a
  // worker of its own (replay_rebuild.js), on the first press, with its progress; after that any position is a
  // snapshot and a few answers away -- and the bot server is asked for its hint there, as the live 💡 asks (server.mjs
  // op=rphint). Its top picks show with their shares as in a game (moves that read the same merged; no ▶ Play), with
  // what was played there under them, the matching pick marked. A replay this engine cannot rebuild (recorded before
  // replays carried their deal and not matched with its game log; made by an engine that played differently; cut by a
  // reload) says so. Nothing moves the camera. At a decision's own step (its dialog: replay_dec.js) the answer is
  // marked in the dialog -- its "✨ TFMBot's pick" button asks the same -- instead of in the hint box.
  // Hints are by view (i); hintable(k) is by step
  hintableV(i) {
    const v = this.views?.[i];
    return !!v && this.r.full && this.seat === this.human0 && i < this.NV - 1 && v.pending.player === v.human && HINT_KINDS.includes(v.pending.kind);
  }
  hintable(k) { return !!this.P?.[k] && this.hintableV(this.P[k][0]); }
  async hint() {
    if (!this.ready || !this.hintable(this.target) || this.hintAt != null) return;
    const i = this.tv();
    this.touched = true;
    this.pause();
    const known = this.hints.get(i);
    if (known) return this.showRpHint(i, known);
    this.hintAt = i;
    this.updateBar();
    const note = (txt) => { if (this.tv() !== i) return; if (this.decI === i) this.decNote(txt); else this.hintBox(`💡 ${esc(txt)}`, [], ''); };
    try {
      note(t('rec.thinking'));
      const rb = await this.rebuild((f) => note(`${t('rec.thinking')} ${Math.round(f * 100)}%`));
      const m = i <= rb.ok ? await this.rpAsk(i) : { i, err: 'na', why: rb.why };
      if (!m.err || m.err === 'na' || m.err === 'mode') this.hints.set(i, m);
      if (this.tv() === i) this.showRpHint(i, m);
    } finally {
      this.hintAt = null;
      this.updateBar();
    }
  }
  // the replay's game rebuilt in the hint worker (once) -> { ok: the last position rebuilt, why }
  rebuild(onProgress) {
    this.rbProgress = onProgress;
    if (this.rbP) return this.rbP;
    this.rbP = (async () => {
      const r = this.r;
      if (!r.full) return { ok: -1, why: 'not a whole recording' };
      let g = r.game;
      if (!g) {
        // (recorded before replays carried their deal: the server may know it from the game's log)
        let res = null;
        try { res = await fetch(new URL(`api/replay/${encodeURIComponent(this.id)}/game`, location.href)); } catch {}
        if (!res) { this.rbP = null; return { ok: -1, why: 'offline' }; }
        g = res.ok ? gameOf(await res.json().catch(() => null)) : null;
      }
      if (!g) return { ok: -1, why: 'no seed' };
      return this.rpPost({ t: 'rpInit', apiBase: apiUrl('bot'), rp: { views: this.raw, steps: this.steps, ...gameOf(g), partial: r.partial, full: r.full, created: r.created } }, 'rpReady', null, { ok: -1, why: 'engine' });
    })();
    return this.rbP;
  }
  rpAsk(i) { return this.rpPost({ t: 'rpHint', i }, 'rpHint', i, { i, err: 'net' }); }
  // a message to the hint worker and its answer (fail: the answer if the worker breaks)
  rpPost(msg, kind, i, fail) {
    if (!this.rw) {
      let w;
      try { w = new Worker(WORKER_URL, { type: 'module' }); } catch (e) { return Promise.resolve(fail); }
      const rw = this.rw = { w, wait: [] };
      const failAll = () => { for (const x of rw.wait.splice(0)) x.res(x.fail); };
      w.onmessage = (e) => {
        const m = e.data;
        if (m?.t === 'rpProgress') return this.rbProgress?.(m.frac);
        if (m?.t === 'error') { console.info('replay hints:', m.msg); return failAll(); }
        const k = rw.wait.findIndex((x) => x.kind === m?.t && (m.t !== 'rpHint' || x.i === m.i));
        if (k >= 0) rw.wait.splice(k, 1)[0].res(m);
      };
      w.onerror = (e) => { console.info('replay hints: engine', e.message || e); failAll(); };
    }
    return new Promise((res) => { this.rw.wait.push({ kind, i, res, fail }); this.rw.w.postMessage(msg); });
  }
  // why a position has no advice, in words, from where the rebuild stopped: a reload's gap, a recording begun mid-game
  // (its first view isn't the deal), or a game this engine plays differently (an older version)
  naText(why) {
    const w = String(why || '');
    return t(/cut here/.test(w) ? 'rp.hintCut' : /^deal/.test(w) ? 'rp.hintPartial' : 'rp.hintNA');
  }
  // the hint box (live play's #hintbox): a title, rows, a footnote; it stays until the replay moves (cleanup) or a tap
  hintBox(title, rows, foot) {
    let hb = $('#hintbox');
    if (!hb) { hb = h('div', 'panel hintbox'); hb.id = 'hintbox'; $('#ui').appendChild(hb); hb.onclick = () => hb.remove(); }
    clearTimeout(this.app.hbT);
    hb.classList.add('rp-hint');
    hb.innerHTML = `<b>${title}</b>${rows.length ? `<div class="hb">${rows.join('')}</div>` : ''}${foot ? `<small>${foot}</small>` : ''}`;
    this.app.hintCloseBtn?.(hb);
    return hb;
  }
  showRpHint(i, m) {
    if (this.decI === i) return this.decHint(i, m);
    const A = this.app, db = A.db, v = this.views[i], nx = this.views[i + 1], k = v.pending.kind, th = m.think;
    const tileAt = k === D.TILE ? th?.tile?.pick ?? (m.rc >= 0 ? v.pending.spaces?.[m.rc] : null) : null;
    if (m.err || !(th?.setup || th?.pick || th?.top?.length || m.act || tileAt != null)) {
      const msg = m.err === 'version' ? t('toast.reloadManual') : m.err === 'busy' || m.err === 'net' ? t('rp.hintLater') : m.err === 'mode' ? t('rp.modeNA') : this.naText(m.why);
      this.hintBox(`💡 ${esc(msg)}`, [], '');
      return;
    }
    const row = (html, cls = '') => `<div class="hbrow ${cls}"><span>${html}</span></div>`;
    // card names, the ones the player chose too underlined
    const names = (ids, chosen = []) => (ids.length ? ids.map((c) => `<span${chosen.includes(c) ? ' class="rp-same"' : ''}>${esc(db.lname(c))}</span>`).join(esc(t('list.sep'))) : '—');
    const played = this.chosenOf(i + 1);
    let title, rows = [], foot = '';
    if (th?.setup) {
      const g = played.groups || [];
      title = esc(t('rec.pick'));
      rows = [[t('tab.corp'), [th.setup.corp], g[0]?.chosen], [t('tab.preludes'), (th.setup.pre || []).filter((c) => c >= 0), g[1]?.chosen], [t('rp.projects'), th.setup.buys, g[2]?.chosen]]
        .map(([label, ids, ch]) => row(`<i>${esc(label)}</i>${names(ids, ch)}`));
    } else if (k === D.TILE) {
      // a tile: TFMBot's hex, named and flashed (what was played is the caption below)
      title = esc(t('rec.pick'));
      rows = [row(esc(A.spaceWhere(tileAt)))];
      A.board.flashSpace?.(tileAt, 0xfff27a);
    } else if (th?.pick && k !== D.PRELUDE_PLAY) {
      title = esc(t('rec.pick'));
      if (k === D.TRIGGER) {
        const tg = v.pending.trig || {}, src = db.get(tg.src)?.name;
        rows = [row(esc(src === 'Mars University' ? (th.opt === 1 && th.pick.length ? t('mu.info', { card: db.lname(th.pick[0]) }) : t('mu.keep'))
          : src === 'Olympus Conference' ? t(th.opt === 1 ? 'oc.draw' : 'oc.add') : th.opt === 1 ? t('ve.plant') : t('ve.add', { card: db.lname(tg.card) })))];
      } else rows = [row(names(th.pick, played.chosen))];
    } else {
      // a move: TFMBot's top picks by search share, those that read the same as one row (live play's showHint)
      const top = th?.top || [], merged = [];
      for (const x of top) {
        const text = A.actText(x.act), r = merged.find((y) => y.text === text);
        if (r) r.visits += x.visits; else merged.push({ text, visits: x.visits });
      }
      const you = nx?.last?.act && nx.last.player === v.human ? A.actText(nx.last.act) : null;
      const best = m.act || top[0]?.act || (th?.pick ? { k: 0, card: th.pick[0] } : null);
      title = esc(t('hint.would', { act: A.actText(best) }));
      if (merged.length > 1) {
        rows = merged.slice(0, 3).map(({ text, visits }) => row(`${esc(text)} · ${Math.round((100 * visits) / th.total)}%`, text === you ? 'rp-you' : ''));
        foot = esc(t('hint.footer'));
      }
      // the hexes of its pick flash (actText says where); the view stays where the player put it
      const fa = top[0]?.act || m.act;
      if (fa) for (const s of [fa.space, ...(fa.xs || []), fa.bocean, fa.bocean2]) if (s != null && s >= 0) A.board.flashSpace?.(s, 0xfff27a);
    }
    // what was played here: the next step's caption (and the cards chosen)
    const cap = this.steps[i + 1]?.cut ? null : this.caps[i + 1];
    if (cap) {
      const pre = k === D.SETUP ? played.groups?.[1]?.chosen || [] : [];
      const extra = k === D.SETUP ? ` · ${names(pre)} · ${esc(t('rv.nCards', { n: (played.chosen || []).length }))}`
        : (k === D.RESEARCH || k === D.KEEP) && played.chosen?.length ? `: ${names(played.chosen)}` : '';
      rows.push(`<div class="hbrow rp-played" style="--pc:${cap.c}"><span>${A.uiFx.decorateLog(cap.html, db)}${extra}</span></div>`);
    }
    this.hintBox(title, rows, foot);
  }

  // ------------------------------------------------------------ chrome
  // step k's caption: the move that led to its view (a decision's dialog says what it is itself: none)
  caption(k, animate) {
    const el = this.capEl || (this.capEl = Object.assign(h('div', ''), { id: 'rp-cap' }));
    if (!el.isConnected) $('#ui').appendChild(el);
    const [i, d] = this.P?.[k] || [0, 0];
    el.style.display = d ? 'none' : '';
    if (d) return;
    const c = this.caps[i] || this.startCaption(), fx = this.app.uiFx;
    el.style.setProperty('--pc', c.c);
    el.innerHTML = `<span class="rpc-dot"></span><div class="rpc-body"><div class="rpc-main">${fx.decorateLog(c.html, this.app.db)}</div>${c.sub ? `<div class="rpc-sub">${fx.decorateLog(c.sub, this.app.db)}</div>` : ''}</div>`;
    if (animate) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  }
  buildBar() {
    const bar = h('div', '');
    bar.id = 'rpbar';
    const btn = (a, txt, title) => { const b = h('button', 'rpb', txt); b.dataset.a = a; b.title = title; return b; };
    this.bPrev = btn('prev', '⏮', t('rp.prevTitle'));
    this.bPlay = btn('play', '▶', t('rp.playTitle'));
    this.bNext = btn('next', '⏭', t('rp.nextTitle'));
    this.bSpeed = btn('speed', '1×', t('rp.speedTitle'));
    this.bSeat = btn('seat', '', this.r.full ? t('rp.povTitle') : t('rp.povOld'));
    this.bSeat.classList.add('seat');
    this.bSeat.disabled = !this.r.full;
    this.bHint = btn('hint', '💡', t(this.r.full ? 'rp.hintTitle' : 'rp.hintNA'));   // (one seat of a game: never rebuilt)
    this.bHint.classList.add('hint');
    this.annot = new ReplayAnnot(this);                 // (🔎 Annotate: replay_annot.js)
    this.bAnnot = this.annot.button();
    this.bPlay.classList.add('play');
    const sc = h('div', 'rps');
    this.range = h('input', '');
    Object.assign(this.range, { type: 'range', min: 0, max: this.N - 1, step: 1, value: 0 });
    this.range.setAttribute('aria-label', t('rp.scrub'));
    this.ticks = h('div', 'rpticks');
    this.barTicks();
    sc.append(this.ticks, this.range);
    this.read = h('span', 'rpread', '');
    bar.append(this.bPrev, this.bPlay, this.bNext, sc, this.read, this.bHint, this.bAnnot, this.bSpeed, this.bSeat);
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-a]');
      if (!b) return;
      this.app.audio.tick?.();
      ({ prev: () => this.prev(), play: () => this.toggle(), next: () => this.next(), speed: () => this.setSpeed(SPEEDS[(SPEEDS.indexOf(this.speed) + 1) % SPEEDS.length]), seat: () => this.switchSeat(), annot: () => this.annot.press(), hint: () => this.hint() })[b.dataset.a]();
      b.blur();
    });
    this.range.addEventListener('input', () => {
      this.scrubTo = +this.range.value;
      this.target = this.scrubTo; this.updateBar(true);
      if (!this.scrubRaf) this.scrubRaf = requestAnimationFrame(() => { this.scrubRaf = 0; this.seek(this.scrubTo); });
    });
    // dragging the scrubber pauses playback; letting go resumes it
    this.range.addEventListener('pointerdown', () => { this.scrubPlaying = this.playing || this.scrubPlaying; this.pause(); });
    this.range.addEventListener('change', () => { this.range.blur(); if (this.scrubPlaying) { this.scrubPlaying = false; this.lock.then(() => this.play()); } });
    $('#ui').appendChild(bar);
    this.bar = bar;
  }
  // the scrubber's length and generation ticks (by step: they move when a seat switch changes the decision steps)
  barTicks() {
    const span = Math.max(1, this.N - 1);
    this.range.max = this.N - 1;
    this.ticks.replaceChildren();
    this.gens.forEach((g) => {
      if (!g) return;
      const tk = h('span', 'rptick', `<i>${this.views[this.P[g][0]].gen}</i>`);
      tk.style.left = `${(g / span) * 100}%`;
      this.ticks.appendChild(tk);
    });
    this.annot?.redraw();                               // (the 🔎 markers live in the same layer: replay_annot.js)
  }
  updateBar(fromScrub) {
    if (!this.bar) return;
    const i = this.target, v = this.views[this.P[i][0]];
    this.bPlay.textContent = this.playing ? '⏸' : '▶';
    this.bPlay.title = t(this.playing ? 'rp.pauseTitle' : 'rp.playTitle');
    this.bSpeed.textContent = `${this.speed}×`;
    this.bSeat.innerHTML = `👁 <span style="color:${this.app.pcolor(this.seat)}">${esc(this.app.pname(this.seat))}</span>`;
    this.bPrev.disabled = i <= 0; this.bNext.disabled = i >= this.N - 1;
    this.bHint.disabled = !this.hintable(i);
    this.bHint.classList.toggle('busy', this.hintAt != null && this.hintAt === this.P[i][0]);
    if (!fromScrub) this.range.value = String(i);
    this.range.style.setProperty('--pct', `${(i / Math.max(1, this.N - 1)) * 100}%`);
    this.read.textContent = t('rp.readout', { g: v.gen, i, n: this.N - 1 });
  }
  bindKeys() {
    addEventListener('keydown', (e) => {
      if (!this.ready || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest?.('textarea, select, input:not([type=range])')) return;
      if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); this.toggle(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); e.shiftKey ? this.prevGen() : this.prev(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); e.shiftKey ? this.nextGen() : this.next(); }
      else if (e.key === 'Home') { e.preventDefault(); this.seek(0, false); }
      else if (e.key === 'End') { e.preventDefault(); this.seek(this.N - 1, false); }
    }, true);
    addEventListener('resize', () => this.decPlace());
  }
  // the end of the game (from its score screen)
  restart() { this.app.closeModal(); this.seek(0).then(() => this.play()); }
}
mixin(ReplayViewer, ReplayDecisions);

// board/board3d.js animates with its own tween list: run every one to its end (a seek shows the final state)
function finishTweens(board) {
  if (!Array.isArray(board?.tweens)) return;
  for (let guard = 0; guard < 6 && board.tweens.length; guard++) {
    const list = board.tweens; board.tweens = [];
    for (const tw of list) { try { tw.fn(1); tw.done?.(); } catch {} }
  }
}
