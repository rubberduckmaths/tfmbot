// app.js -- App, the UI controller. The engine runs in a worker (worker.js); App renders the views it
// sends, animates the difference between consecutive views and turns the player's clicks into answers.
// The class is split by topic across this folder (mixins); this file holds the message loop: saves,
// the worker's messages, and present(), which shows each new view.
import { Audio } from '../audio/audio.js';
import { Board3D, MAP_KEYS, MAP_LABELS } from '../board/board3d.js';
import { Board2D } from '../board/board2d.js';
import { UiFx } from './ui_fx.js';
import { WORKER_URL, apiUrl } from '../paths.js';
import { Recorder, ReplayViewer } from '../replay/replay.js';
import { t } from '../i18n.js';
import { SIMS_DEFAULT, SIMS_KEY, SIMS_OPTIONS, simsOf } from '../sims.js';
import CARD_TEXT from '../../data/cards.json' with { type: 'json' };
import { CardDB } from '../cards/cards.js';
import { prewarmStrike } from '../board/impact.js';
import { EventsFx } from '../board/events_fx.js';
import { chose3d, gfx } from '../board/quality.js';
import { watchReveal, watchFrames, mark, workerMarks } from './perf.js';
import { moonStateOf } from '../board/moons.js';
import { $, h, esc } from '../dom.js';
import { D, trigLater, trigKey } from '../protocol.js';
import { THARSIS_NAMES } from './content.js';
import { ANIM_SPEEDS, auto2dMem, BLUE, ORANGE, A11Y_2D_ONLY, BOARD_2D_PREF, CARD_SIZES, EXP, FAST, FONT_SIZES, FEED_KEY, FIRST_Q, PCOL, Q, REPLAY, RES_BEAT, SAVE_KEY, SEED_Q, SEED_RULES, TUTORIAL, VARIED_TILES, WORKER_MSG, boot, lsPick, modesPref, nPlayersPref, pace, playerColors, report, rulesOf, sleep, anonId } from './shared.js';
import { Tutorial, TUT_BOT, TUT_GAME, TUT_MODES } from './tutorial.js';
import { mixin } from '../mixin.js';
import { AppAnim } from './anim.js';
import { AppHud } from './hud.js';
import { AppHand } from './hand.js';
import { AppLog } from './log.js';
import { AppDialogs } from './dialogs.js';
import { AppFlows } from './flows.js';
import { AppChrome } from './chrome.js';
import { AppStart } from './start.js';
import { AppTitle } from './title.js';
import { installKeyNav } from './keynav.js';

// bytes -> base64 (a report's game snapshot, so a refused move can be reproduced)
const b64 = (u) => { if (!u) return null; let bin = ''; for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(bin); };

// the engine can't run without WebAssembly: the loading screen says so and why (boot.noWasm)
const WASM_OFF = /Wasm code generation disallowed|WebAssembly (is )?(not allowed|disabled)/i;
function showNoWasm() {
  boot.gone = true; clearInterval(boot.timer);
  const msg = $('.boot-msg');
  if (msg) { msg.textContent = t('boot.noWasm'); msg.style.cssText = 'white-space: normal; max-width: 420px; margin: 0 auto; line-height: 1.5; color: #ffd08a'; }
  $('.boot-bar')?.remove();
}

export class App {
  constructor() {
    // the engine worker first: its script and the engine download and start while the board is built below (its
    // messages wait for this constructor to finish, so the handlers set further down are in place)
    // (a replay needs no game worker: the recorded views carry the game; postMessage goes nowhere)
    // a browser with WebAssembly switched off (iPhone / Mac Lockdown Mode, Edge's enhanced security, a work policy) can't
    // run the game engine: the loading screen says so and why, instead of an engine-error report (anomaly 23:15Z)
    const noWasm = REPLAY == null && typeof WebAssembly !== 'object';
    if (noWasm) showNoWasm();
    // (the engine worker: index.html's, started before the app script had loaded, else a new one)
    this.worker = REPLAY != null || noWasm ? { postMessage() {}, terminate() {} } : self.TFM_WORKER || new Worker(WORKER_URL, { type: 'module' });
    self.TFM_WORKER = null;
    this.audio = new Audio();
    // no WebGL2 (a blocklisted GPU, a driver without it): the 2D map instead of a dead page, and a note
    // saying why (shown once the loading screen is gone)
    this.map2d = BOARD_2D_PREF;
    if (!this.map2d) {
      // (no separate WebGL2 probe first: three.js throws without a context just the same, and a context is not free --
      // over a second on a software renderer)
      let why = null;
      mark('gl0');
      try { this.board = new Board3D($('#gl')); } catch (e) { if (e?.prefer2d) this.auto2d = true; else why = String(e?.message || e); }
      mark('gl');
      if (why) { this.map2d = true; this.webglFailed = true; report('webgl-fallback', why, { ua: navigator.userAgent }); }
      // graphics 3D would only crawl on (quality.js too2d: a software renderer, an old chip): the 2D map, and a note saying
      // why and how to come back (after two such visits in a day no 3D context is even made: shared.js auto2dMem. Not for good: a strong
      // computer whose graphics driver has crashed shows up as a software renderer too)
      else if (this.auto2d) { this.map2d = true; auto2dMem.note(); report('auto-2d', gfx.gpu || '?', { ua: navigator.userAgent }); }
      else if (this.board?.webglRetry) report('webgl-retry', this.board.webglRetry, { ua: navigator.userAgent });
    }
    if (this.map2d) document.getElementById('boot-2d')?.remove();      // (the loading screen's "Play on the 2D map": already there)
    // a graphics level change compiling its extra shaders (board3d.js levelWarm): a short notice over the held board
    if (this.board) this.board.onBusy = (on) => {
      const el = $('#gfxbusy');
      if (!on) return el?.remove();
      if (el) return;
      const n = h('div', '', `${esc(t('menu.gfx'))}…`);
      n.id = 'gfxbusy';
      n.style.cssText = 'position:fixed;left:50%;top:45%;transform:translate(-50%,-50%);z-index:80;padding:10px 18px;border-radius:12px;background:rgba(10,12,20,.85);color:#e8ecf5;font:600 15px var(--fb, Inter, sans-serif);pointer-events:none';
      document.body.appendChild(n);
    };
    this.board ||= new Board2D($('#gl'));
    this.board.variedTiles = VARIED_TILES;
    if (this.board.flat) this.eventsFx = { prewarm() {}, onDiff() {} };   // (launches / arcs / planet pulses are globe scenery)
    this.uiFx = new UiFx({ fast: FAST });            // counters, card flights, production, score screen (ui_fx.js)
    boot.set(0.18);                                           // the 3D scene is built (~1.4 s: the milestones sit on the drift's curve, shared.js)
    this.pace = pace;
    this.setAnimSpeed(lsPick('animSpeed', ANIM_SPEEDS, 'normal'));
    this.setCardSize(lsPick('cardSize', CARD_SIZES, 'normal'));
    this.setFontSize(lsPick('fontSize', FONT_SIZES, 'normal'));
    this.setPanels(lsPick("panels", { row: 1, stack: 1 }, "row"));
    this.worker.onmessage = (e) => this.onMsg(e.data);
    // a card named in the log (feed or full log) opens it large
    document.addEventListener('click', (e) => {
      const chip = e.target.closest?.('#feed .lc[data-card], #log-list .lc[data-card], #rp-cap .lc[data-card]');
      if (!chip || !this.db) return;
      const card = this.db.get(+chip.dataset.card);
      if (card) { e.stopPropagation(); this.zoomCard(card); }
    });
    this.worker.onerror = (e) => {
      // an Event with no message = the worker script failed to LOAD. That happens to a page left
      // open across a deploy (its versioned v/<hash>/ bundle is gone): reload onto the current
      // build -- the game is autosaved -- at most once per minute so it can never loop
      const what = e.message || `${e.type || 'error'}${e.filename ? ` ${e.filename}:${e.lineno}` : ''} (worker failed to load)`;
      // a browser whose workers can't be modules (Firefox before 114, older Tor Browser) runs the engine script as a
      // classic one and fails on its first import: the loading screen says the browser is too old -- nothing to report
      if (/import\.meta may only appear in a module|import declarations may only appear|Cannot use import statement outside a module/i.test(e.message || '')) {
        boot.gone = true; clearInterval(boot.timer);
        const msg = $('.boot-msg');
        if (msg) { msg.textContent = t('boot.oldBrowser'); msg.style.cssText = 'white-space: normal; max-width: 420px; margin: 0 auto; line-height: 1.5; color: #ffd08a'; }
        $('.boot-bar')?.remove();
        return;
      }
      report('worker-error', what, { stale: !e.message });
      if (!e.message) {
        let last = 0; try { last = +sessionStorage.getItem('tfm.staleReload') || 0; } catch {}
        if (Date.now() - last > 60000) {
          try { sessionStorage.setItem('tfm.staleReload', String(Date.now())); } catch {}
          this.toast?.('Updating to the latest version…');
          setTimeout(() => location.reload(), 1200);
          return;
        }
      }
      this.fatal('Worker error: ' + what);
    };
    // (index.html's worker: what went wrong before this was listening, once the app is set up)
    const early = self.TFM_WERR || []; self.TFM_WERR = null;
    if (early.length) setTimeout(() => { for (const e of early) this.worker.onerror(e); }, 0);
    this.queue = [];
    this.presenting = false;
    this.view = null;
    this.legal = null;
    this.flow = null;         // active action-resolution flow
    this.sel = new Set();
    this.bindChrome();
    installKeyNav(this);       // (keyboard rows, labels, the skip link: keynav.js)
    this.bindHandPan();
    this.bindStripPan();
    if (TUTORIAL) this.tut = new Tutorial(this);      // the guided game (tutorial.js): its own save slot, its own fixed deal
    if (EXP) this.installTitle();                    // the full-screen title and the game menu (title.js; Esc / ⚙)
    const saved = Q.has('new') || REPLAY != null ? null : this.loadSave();
    this.tileSrc = saved?.src || {}; this.savedLog = saved?.log || [];   // which card placed each city (noteTileSources)
    // the end-of-game VP graph's per-generation points come with the save: a reload (or a deploy's) mid-game used to
    // start it over, so the graph began at the reload's generation (a player: only the last 2 generations)
    this.history = Array.isArray(saved?.hist) ? saved.hist.filter((x) => x && x.gen > 0 && Array.isArray(x.vp)) : [];
    if (saved) this.lastSaveBytes = new Uint8Array(saved.bytes.slice(0));   // the win-chance meter can evaluate right after a reload
    this.resumed = !!saved;
    if (saved?.fm?.length) this.feedMarks = saved.fm.slice();   // (an undo after the reload cuts the log back too)
    // a ?seed= link opened over a game in progress: that game is restored, and the link asks before replacing it (seedOffer)
    this.seedOffer = SEED_Q != null && !TUTORIAL && !!saved;
    this.firstRunPending = !saved && !Q.has('new') && !Q.has('map') && !Q.has('gallery') && REPLAY == null && !TUTORIAL && SEED_Q == null;   // first visit: offer the map menu
    if (!saved && REPLAY == null) try { localStorage.removeItem(FEED_KEY); } catch {}
    // the title at once when the visit begins there (a first visit, or a game left for the title): no loading
    // screen in front of it -- the engine and the board load behind; closing the title shows the loading screen if they still are
    let atTitle0 = false; try { atTitle0 = localStorage.getItem('tfmweb.atTitle') === '1'; } catch {}
    // (./?account, ./?lobby -- /account and /lobby redirect there, the emails' links and the tables' links too: that title page, the
    // fragment -- a token, a table -- with it)
    const acctQ = EXP && (Q.has('account') ? 'account' : Q.has('lobby') ? 'lobby' : null);
    // ./#verify=<token> (and
    // older emails' /account#verify=): the title's menu, which confirms it (title.js titleVerify)
    const verifyQ = EXP && /^#verify=[A-Za-z0-9_-]+$/.test(location.hash) && REPLAY == null && !TUTORIAL;
    this.titleEarly = EXP && typeof this.titleScreen === 'function' && REPLAY == null && !TUTORIAL && SEED_Q == null && !Q.has('new') && !Q.has('map')
      && !Q.has('gallery') && !document.documentElement.classList.contains('mp') && (!saved || atTitle0 || acctQ || verifyQ);
    if (this.titleEarly) {
      this.titleSaved = saved ? { gen: this.history.length ? Math.max(...this.history.map((x) => x.gen)) : null } : null;
      this.firstRunPending = false;
      document.body.classList.add('boot-under-title');
      if (verifyQ) { this.verifyToken = location.hash.slice(8); try { history.replaceState(null, '', location.pathname); } catch {} }
      else if (acctQ) { if (acctQ === 'account') this.acctHash = location.hash; else this.lobbyHash = location.hash; try { history.replaceState(null, '', location.pathname); } catch {} }
      this.titleScreen(verifyQ ? 'home' : acctQ || history.state?.tfmTitle || 'home', !saved);   // (a reload on a title page: that page)
    } else {
      if (history.state?.tfmTitle || history.state?.tfmMenu) try { history.replaceState(null, ''); } catch {}   // (a title page's / the in-game menu's entry, neither shown: no page any more)
      // (index.html's still of the title, put up for a visit it judged would begin there: not this one after all)
      if (document.documentElement.classList.contains('title-pre')) { document.documentElement.classList.remove('title-pre'); const el = $('#title'); if (el) { el.classList.add('hidden'); el.innerHTML = ''; } }
      if (EXP && REPLAY == null && !TUTORIAL && !document.documentElement.classList.contains('mp')) try { localStorage.removeItem('tfmweb.atTitle'); } catch {}   // (a link into a game: that game is where the next visit returns)
    }
    // the main site's strength setting (js/sims.js) on every mode here: 4 .. 512, old saved values ignored
    const sims = simsOf(Q.get('sims') || localStorage.getItem(SIMS_KEY) || SIMS_DEFAULT);
    $('#set-sims').innerHTML = SIMS_OPTIONS.map((n) => `<option value="${n}">${n}${n === SIMS_DEFAULT ? ` · ${esc(t('menu.simsDefault'))}` : ''}</option>`).join('');
    $('#set-sims').value = String(sims);
    $('#set-autoconf').checked = localStorage.getItem('autoConfirm') === '1';
    this.showThink = false;                         // (TFMBot's search is never shown in the log -- the option is gone)
    try { localStorage.removeItem('showThink'); } catch {}
    // ?map=N (0 Tharsis, 1 Hellas, 2 Elysium, 7 Vastitas Borealis) for a NEW game; a saved game keeps its own map
    const map = TUTORIAL ? TUT_GAME.map : Q.has('map') ? +Q.get('map') : +(localStorage.getItem('map') || 0);
    // the deal: the tutorial's fixed one, a ?seed= link's, else a random seed (worker.js newGame)
    const deal = TUTORIAL ? { seed: TUT_GAME.seed, humanFirst: TUT_GAME.first } : SEED_Q != null && !this.seedOffer ? { seed: SEED_Q, humanFirst: FIRST_Q } : {};
    if (REPLAY != null) {
      // (the loading screen goes once the board is ready -- every shader compiled: present() -- or at once on a failure)
      this.replay = new ReplayViewer(this, REPLAY, { bootDone: () => Promise.resolve(this.boardReady).finally(() => { boot.finish(); setTimeout(() => { $('#boot')?.classList.add('gone'); setTimeout(() => $('#boot')?.remove(), 1500); }, 450); }) });
      this.replay.boot();
    } else {
      this.recorder = new Recorder(this);             // the replay of this game (uploaded at the end)
      this.worker.postMessage({ t: 'init', settings: { sims, map, players: TUTORIAL || deal.seed != null ? 2 : nPlayersPref(), modes: TUTORIAL ? TUT_MODES : deal.seed != null ? SEED_RULES : modesPref(), autoConfirm: $('#set-autoconf').checked, apiBase: apiUrl('bot'), ...(TUTORIAL ? { tutorial: 1, soften: TUT_BOT } : {}) }, restore: saved, ...deal });
      // (a ?seed= link's game, started: the link leaves the address bar -- a reload resumes this game instead of offering
      // to replace it with itself)
      if (deal.seed != null && !TUTORIAL) try { const u = new URL(location.href); ['seed', 'first', 'rules'].forEach((k) => u.searchParams.delete(k)); history.replaceState(null, '', u.href); } catch {}
    }
    this.layout();
    // (the hand too: its spacing and whether it fits between the side columns -- hand.js renderHand, body.handnarrow)
    addEventListener('resize', () => { this.layout(); if (this.view && REPLAY == null) this.renderHand(); });
    // re-fit whenever the visible area or a panel's size changes (a phone's URL bar, a rotation
    // -- iOS reports the new size late --, the players strip growing): stale insets = off-centre globe
    const relayout = () => { cancelAnimationFrame(this.layoutRaf); this.layoutRaf = requestAnimationFrame(() => this.layout()); };
    addEventListener('orientationchange', () => { relayout(); setTimeout(relayout, 350); });
    window.visualViewport?.addEventListener('resize', relayout);
    if (window.ResizeObserver) { const ro = new ResizeObserver(relayout); for (const s of ['#players', '#handbar', '#top', '#actions']) if ($(s)) ro.observe($(s)); }
    // the 2D map offered when the globe stays slow in play at its lowest level (quality.js onSlow, two slow
    // windows running): switching is permanent (Settings > Board view comes back); "Keep 3D" is remembered. Not to automated
    // browsers (the tests' SwiftShader is slow by design)
    const note2d = (title, body, buttons) => {
      const show = () => {
        if (!boot.gone) return setTimeout(show, 400);
        const nb = h('div', 'panel hintbox', `<b>${esc(title)}</b><div class="hb">${esc(body)}</div>`);
        const row = h('div', 'row'); for (const b of buttons) row.appendChild(b); nb.appendChild(row);
        nb.id = 'swnote'; nb.style.zIndex = '70'; nb.onclick = () => nb.remove();
        $('#ui').appendChild(nb);
      };
      setTimeout(show, 400);
    };
    const go2d = this.go2d = (keep = true) => {      // (keep: the player's choice; else for this visit only)
      if (keep) try { localStorage.setItem('boardView', '2d'); } catch {}
      this.toast(t('toast.boardView'));
      const u = new URL(location.href); u.searchParams.delete('board'); u.searchParams.delete('new'); if (!keep) u.searchParams.set('board', '2d');
      setTimeout(() => location.replace(u.href), 400);
    };
    let slowNo = null; try { slowNo = localStorage.getItem('slow2dNo'); } catch {}
    if (!this.map2d && !navigator.webdriver && !slowNo) gfx.onSlow = (med) => {
      const keep = h('button', 'ghost', esc(t('sw.keep'))), go = h('button', 'primary', esc(t('sw.switch')));
      keep.onclick = () => { try { localStorage.setItem('slow2dNo', '1'); } catch {} };
      go.onclick = (e) => { e.stopPropagation(); go2d(); };
      report('slow-3d', `median ${Math.round(med)} ms at ${gfx.level}`, { gpu: gfx.gpu || '?' });
      note2d(t('slow2d.title'), t('slow2d.body', { fps: Math.max(1, Math.round(1000 / med)) }), [keep, go]);
    };
    // the 2D map chosen for this device's graphics (above): said once
    let a2dSeen = null; try { a2dSeen = localStorage.getItem('auto2dNote'); } catch {}
    if (this.auto2d && !a2dSeen) {
      try { localStorage.setItem('auto2dNote', '1'); } catch {}
      const ok = h('button', 'primary', esc(t('btn.ok')));
      note2d(t('auto2d.title'), t('auto2d.body'), [ok]);
    }
    // the 2D map chosen for the device's accessibility settings (shared.js A11Y_2D): said once
    let a11ySeen = null; try { a11ySeen = localStorage.getItem('a11y2dNote'); } catch {}
    if (A11Y_2D_ONLY && this.map2d && !a11ySeen && !TUTORIAL && REPLAY == null) {
      try { localStorage.setItem('a11y2dNote', '1'); } catch {}
      note2d(t('a11y2d.title'), t('a11y2d.body'), [h('button', 'primary', esc(t('btn.ok')))]);
    }
    // (the globe took over 20 s to prepare, above: said once, on the 2D map it reloaded to)
    let a2dSlow = null; try { a2dSlow = sessionStorage.getItem('auto2dSlow'); } catch {}
    if (this.map2d && a2dSlow) {
      try { sessionStorage.removeItem('auto2dSlow'); } catch {}
      note2d(t('auto2d.title'), t('auto2d.body'), [h('button', 'primary', esc(t('btn.ok')))]);
    }
    if (this.webglFailed) {
      // why the board is flat: said once the loading screen is gone, until dismissed (or 20 s)
      const note = () => {
        if (!boot.gone) return setTimeout(note, 400);
        const nb = h('div', 'panel hintbox', `<b>${esc(t('webgl.title'))}</b><div class="hb">${esc(t('webgl.body'))}</div>`);
        const ok = h('button', 'ghost', esc(t('btn.ok'))); nb.appendChild(ok);
        nb.id = 'webglnote'; nb.style.zIndex = '70'; nb.onclick = () => nb.remove();   // (over the setup dialog of a new game)
        $('#ui').appendChild(nb);
        setTimeout(() => nb.remove(), 20000);
      };
      setTimeout(note, 400);
    }
  }

  fatal(msg) { console.error(msg); this.fatalMsg = msg; this.setStatus(msg, false); }

  // ---------------------------------------------------------------- persistence
  loadSave() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!s || s.over) return null;
      const dec = (b64) => { const bin = atob(b64); const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); return bytes.buffer; };
      // (undo: the worker's undo history, held: a turn waiting for Confirm, fm: the log marks of those undo steps)
      let undo = []; try { undo = Array.isArray(s.undo) ? s.undo.map(dec) : []; } catch { undo = []; }
      return { bytes: dec(s.b64), meta: s.meta, log: s.log, src: s.src, hist: s.hist, undo, held: undo.length ? s.held || '' : '', fm: Array.isArray(s.fm) ? s.fm.slice(0, undo.length) : [] };
    } catch { return null; }
  }
  save(m) {
    this.lastSaveBytes = m.bytes;
    this.evalIfTurnStart();
    try {
      const CH = 0x8000;
      const enc = (b) => { let bin = ''; for (let i = 0; i < b.length; i += CH) bin += String.fromCharCode.apply(null, b.subarray(i, i + CH)); return btoa(bin); };
      const base = { b64: enc(m.bytes), meta: m.meta, log: m.log.slice(-400), src: this.tileSrc, hist: this.history || [], over: this.view?.pending.kind === D.OVER };
      // the undo history with the game (worker autosave): its snapshots, whether the turn waits for Confirm, and the
      // log lengths an undo cuts back to (feedMarks, for the snapshots kept). No room for it: the game alone is saved
      const un = Array.isArray(m.undo) ? m.undo : [], depth = m.undoN || 0;
      let full = null;
      if (un.length) try { full = JSON.stringify({ ...base, undo: un.map(enc), held: m.held || '', fm: (this.feedMarks || []).slice(Math.max(0, depth - un.length), depth) }); } catch { full = null; }
      try { localStorage.setItem(SAVE_KEY, full || JSON.stringify(base)); }
      catch (e) { if (!full) throw e; localStorage.setItem(SAVE_KEY, JSON.stringify(base)); }
    } catch (e) { console.warn('save failed', e); }
  }

  // ---------------------------------------------------------------- worker msgs
  onMsg(m) {
    switch (m.t) {
      case 'static':
        boot.set(0.3);                                          // the engine is up (~1.5 s)
        mark('static');
        this.recorder?.onStatic(m.data);
        Promise.resolve(CARD_TEXT).then((text) => {
          this.db = new CardDB(m.data.cards, text);
          this.map = m.data.map;
          // the rules data merges space names across maps; use the real Tharsis ones
          if (this.map.key === 'tharsis') for (const sp of this.map.spaces) sp.name = THARSIS_NAMES[sp.i] || '';
          else {
            const labels = MAP_LABELS[+Object.entries(MAP_KEYS).find(([, v]) => v === this.map.key)?.[0]] || {};
            for (const sp of this.map.spaces) if (sp.kind !== 2) sp.name = labels[sp.i] || '';
          }
          mark('setMap0'); this.board.setMap(this.map); mark('setMap1');   // (perf-load: the map's board, built on the main thread)
          this.board.onHover = (s, e) => this.hexTip(s, e);
          this.board.onInspect = (s, e) => this.hexTip(s, e, true);
          this.board.onSkyTip = (name, x, y) => this.skyTip(name, x, y);
          if (Q.has('gallery')) return this.gallery();
          this.pump();
        });
        break;
      case 'view': mark('view'); if (Q.has('gallery')) break;
        // (after New game: the old game's views still on their way are dropped until the new deal's first one)
        if (this.awaitFresh && !m.fresh) break; if (m.fresh) this.awaitFresh = false;
        this.preChoice(m.view); if (m.game) this.game = m.game; if (m.oldSave) { this.resumed = false; this.lastSaveBytes = null; setTimeout(() => this.toast(t('toast.oldSave')), 4000); } this.recorder?.onView(m); this.queue.push(m); this.pump(); break;
      case 'progress': this.progress(m); break;
      case 'timing': workerMarks(m.marks); break;     // (the worker's load phases: app/perf.js)
      case 'thinking': this.thinking(m); break;
      case 'finish': this.onFinish(m); break;                     // (chrome.js: "Finish the game for me" on / off)
      // (a ✨ pick asked inside a dialog the player has since left -- e.g. on to the payment step -- is dropped: it used to
      // fall through to the 💡 toast "TFMBot would play..." (user, Giant Ice Asteroid); that toast is only for a 💡 asked
      // in this very position)
      case 'hint': if (this.tut?.takeHint(m)) break; if (this.recFlow) { const rf = this.recFlow; this.recFlow = null; if (rf.el.isConnected) rf.fn(m.idx, m.think); break; } if (m.think?.pick) { this.applyPickRec?.(m.think.pick, m.think); break; } if (m.think?.setup || this.recPending) { this.applySetupRec?.(m.think?.setup); this.applyPickRec?.(null); break; } if (this.hintAsked === this.view?.moves) { if (this.view.pending.kind === D.TILE) this.showTileHint(m.idx, m.think); else this.showHint(m.idx, m.think); } break;
      case 'payopts': this.payModal(m.idx, m.stale ? { stale: true } : m.opts); break;
      case 'place': this.onPlace(m); break;                       // [S172] the next hex of a move being placed (flows.js)
      case 'save': this.save(m); break;
      case 'reload': {
        // the bot server runs a newer engine (409): reload onto it -- at most once a minute, so a client that keeps
        // getting the old page back (a crawler with its own cache: one every 2 s, 10-02) can't loop
        let last = 0; try { last = +sessionStorage.getItem('tfm.staleReload') || 0; } catch {}
        if (Date.now() - last > 60000) {
          try { sessionStorage.setItem('tfm.staleReload', String(Date.now())); } catch {}
          this.toast(t('toast.reloading')); setTimeout(() => location.reload(), 900);
        } else this.toast(t('toast.reloadManual'), '#ff8a8a');
        break;
      }
      // (the board the game ended on: 3D or the 2D map, and the 3D quality level -- how many games are played in each; owner)
      case 'gamelog': m.meta = { ...m.meta, board: this.board?.flat ? '2d' : '3d', gfx: this.board.flat ? null : gfx.level, anon: anonId() };
        fetch('api/gamelog', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(m) }).catch(() => {}); break;
      case 'stale': this.answerSent = false; this.recorder?.noteAnswer(null); break;   // an answer to a position already left: dropped
      case 'buyhint': this.buyRec?.(m.yes); this.buyRec = null; break;   // (the buy dialog's TFMBot's pick: 1 buy, 0 discard, null none)
      case 'anomaly': report(m.kind, m.detail, { ...(m.data || {}), answer: this.lastAnswer, view: this.view && { gen: this.view.gen, pending: this.view.pending, moves: this.view.moves }, modal: document.querySelector('#modal:not(.hidden) h2')?.textContent || null }); break;   // (the worker's: e.g. a dialog left from the previous decision)
      case 'error': if (WASM_OFF.test(m.msg)) { showNoWasm(); break; }   // WebAssembly there but compiling it refused (Chrome's V8 optimizer setting / a work policy; anomaly 11-09 20:53Z)
        this.answerSent = false; this.endSkip(); console.warn(m.msg); if (this.recPending) { this.applySetupRec?.(null); this.applyPickRec?.(null); } report('engine-error', m.msg, { ...(m.engine ? { engine: m.engine } : {}), answer: this.lastAnswer, snapshot: b64(this.lastSaveBytes), view: this.view && { gen: this.view.gen, pending: this.view.pending, moves: this.view.moves } }); this.toast(m.msg.slice(0, 80), '#ff8a8a'); break;
      case 'warn': console.warn(m.msg); break;
    }
  }

  progress(m) {
    boot.set(0.2 + Math.min(1, m.frac) * 0.22);             // the bot's nets loading: up to the game being ready (~2.5 s, 42 %)
    if (m.frac >= 1) { this.botReady = true; if (this.view) this.renderStatus(); }
    else if (this.view) this.setStatus(t('status.loadingBot', { pct: Math.round(m.frac * 100) }), true);
  }

  thinking(m) {
    this.botThinking = m.on;
    if (!m.on) mark('bot');                                     // (the first bot reply: app/perf.js)
    if (m.on) this.thinkText = m.msg ? (WORKER_MSG[m.msg] ? t(WORKER_MSG[m.msg]) : m.msg) : t('status.thinking');   // (also the top bar's: hud.js renderTopStatus)
    if (m.on) this.setStatus(this.thinkText, true);
    else if (!this.presenting) this.renderStatus();
  }

  async pump() {
    if (this.presenting || !this.db) return;
    this.presenting = true;
    try {
      while (this.queue.length) {
        // the tutorial is explaining the move on screen (tutorial.js holdsViews): the next one waits until its tips are
        // dismissed -- they never point at a later move (tutorial.js release() calls pump again). A new game / an undo
        // never waits
        const nx = this.queue[0];
        if (!nx.fresh && !nx.undone && this.view && this.tut?.holdsViews()) break;
        const m = this.queue.shift();
        await this.present(m);
        // the worker paces "Finish the game for me" by these acks: while finishing, a move counts as shown once its fly-bys end
        if (m.seq != null) { if (this.finishing) await this.fxDrained(); this.worker.postMessage({ t: 'shown', seq: m.seq }); }
      }
    } finally { this.presenting = false; }
  }

  // ---------------------------------------------------------------- presenting
  // Setup choices are simultaneous and secret: until the human has chosen,
  // show the opponent as still choosing (the engine applies the bot's pick
  // first so the human never waits on it).
  mask(v) {
    if (v.stage !== 0) return v;
    v.players = v.players.map((p) => p.id === v.human ? p : { ...p, corp: -1, preludes: [], played: [], hand: [], res: [0, 0, 0, 0, 0, 0], prod: [0, 0, 0, 0, 0, 0], tags: p.tags.map(() => 0), cres: {}, events: [], tr: 20, vp: { ...p.vp, total: 20, cards: 0 } });
    // (preludes resolve in turn order once both have chosen, so the globals
    // are still at their start values here; pinned for safety)
    v.temp = -30; v.oxy = 0;
    // their milestone / award standings (productions, tags, cards in hand...) and the discard pile (the cards they did
    // not buy) would give their secret choices away: shown as for a seat that has chosen nothing yet
    const blank = (list) => (list || []).map((x) => ({ ...x, v: x.v.map((n, p) => (p === v.human ? n : x.crit === 'tr' ? 20 : 0)) }));
    v.ms = blank(v.ms); v.aw = blank(v.aw);
    v.discard = 0;
    return v;
  }

  async present(m) {
    // the end of a generation (production, the next research) waits for the last move's fly-bys and counters to finish:
    // the bot's last card used to be still flying while the production poured in
    const ep = this.gameEpoch;
    if (this.view && !m.fresh && !m.undone && m.view.gen !== this.view.gen) await this.fxDrained();
    if (ep !== this.gameEpoch) return;                // (New game while it waited: the old game's view is not shown)
    if (this.skipTo != null && (m.fresh || m.undone || m.over || m.view.gen !== this.skipTo || m.view.phase !== 2 || m.view.pending.player === m.view.human)) this.endSkip();
    const skipped = this.skipTo != null;              // (hud.js skipGen: this move without its animations and sounds)
    const prev = this.view, v = this.mask(m.view);
    if (v.stage !== 0) this.postStart(v);          // (the game-start line, once both corporations are known)
    this.view = v;
    // the board drawn must be the engine's map: a player saw Elysium drawn while the legal ocean hexes were another
    // map's (a player, 10-03; not reproduced). If they ever differ, report it with the game and redraw the engine's map
    const drawnId = this.map ? +Object.entries(MAP_KEYS).find(([, k]) => k === this.map.key)?.[0] : null;
    if (REPLAY == null && v.map != null && drawnId != null && drawnId !== v.map && this.mapFixFor !== v.map) {
      this.mapFixFor = v.map;
      report('map-mismatch', `drawn ${this.map.key} (${drawnId}) vs engine ${v.map}`, { moves: v.moves, stage: v.stage, pk: v.pending?.kind, snapshot: this.snapB64() });
      this.worker.postMessage({ t: 'static', map: v.map, fix: 1 });
    }
    this.noteTileSources(prev, v, m.fresh);
    this.history ||= [];
    // (points of a later generation than this one belong to an undone generation or to another game: Niya's VP chart
    // ran gens 1-10 of an earlier game, then this one's -- the lines doubled back. 10-25)
    if (v.stage === 2) while (this.history.length && this.history[this.history.length - 1].gen > v.gen) this.history.pop();
    if (v.stage === 2 && (!this.history.length || this.history[this.history.length - 1].gen !== v.gen)) this.history.push({ gen: v.gen, vp: v.players.map((p) => p.vp.total) });
    else if (this.history.length) this.history[this.history.length - 1].vp = v.players.map((p) => p.vp.total);
    this.legal = m.legal;
    // a half-made move from the position before is dead: its indexes are into the old list (resolve() drops it too,
    // but only when it runs again -- a flow nothing resolves stayed open and hid the next decision: a Pluto colony's
    // discard, then the turn's second action showed nothing to do
    if (this.flow && this.flow.legal !== m.legal) {
      this.flow = null; this.placeWait = null; this.board.clearHighlight(); this.board.clearPicked();
      if (this.flowModalOpen) this.closeModal();
    }
    this.hr = m.hr || null;                           // [S175] Hired Raiders' targets and reasons (worker: tw_hr_targets_json)
    this.answerSent = false;                          // a new game state: answers are accepted again
    this.canUndo = m.canUndo;
    // undo also takes the undone moves out of the log: feedMarks[d] = the log
    // length when the answer that took the worker's undo stack from depth d to
    // d+1 was sent; marks the worker can no longer undo to are dropped
    if (m.undoN != null) {
      this.feedMarks ||= [];
      if (m.undone && this.feedMarks[m.undoN] != null) this.truncateFeed(this.feedMarks[m.undoN]);
      this.feedMarks.length = Math.min(this.feedMarks.length, m.undoN);
      this.undoN = m.undoN;
    }
    this.awaitingConfirm = m.awaitingConfirm; this.confirmWhat = m.confirmWhat || '';
    const first = !prev || m.fresh;
    this.uiFx.quiet = first || !!m.undone || skipped;            // counters jump (no ticking) on a load, a new game or an undo
    // a move's resource changes show a beat AFTER its card flies / its cost rises off the board
    // (at the same moment, the eye misses the numbers changing); a new generation's production pours at once
    // a move's resource changes wait for its animations, then tick -- the generation's production too (the pass that
    // ends it: the counters used to jump at once while the production was still pouring in; a player's request)
    const holdRes = !first && !m.undone && !skipped && v.moves !== prev.moves;
    if (holdRes) this.uiFx.hold();
    if (holdRes && this.tut && v.gen !== prev.gen) this.uiFx.freeze = true;   // (the tutorial's end-of-generation tip comes first: tutorial.js genHold)
    // the players' colours: by seat, then (3-5 players) by corporation once they are revealed (shared.js playerColors)
    const pcols = playerColors(v, (c) => this.db?.name(c));
    if (first || pcols.join() !== PCOL.join()) {
      PCOL.splice(0, PCOL.length, ...pcols);
      this.board.playerColors = PCOL.map((c) => parseInt(c.slice(1), 16));
    }
    if (first) {
      // The loading screen stays up for the map's terrain, then for EVERY shader the game can draw at this graphics
      // level (board/board3d.js warmAll: the scene with everything hidden in it, every tile type and look at every game
      // stage, strikes, launches, flags...; built in parallel where the browser can, else a few per task -- the bar and
      // the lines keep moving -- and drawn once). Nothing compiles once the board is shown (owner: "a lot of lag when
      // the board is displayed but shaders still loading"). A level change later compiles that level's extras behind a
      // short indicator (board3d.js applyQuality).
      this.boardReady = Promise.resolve(this.board.terrainReady).catch(() => {}).then(async () => {
        if (!boot.gone && this.board.warmAll) {
          const f0 = boot.frac;
          (this.eventsFx ||= new EventsFx(this.board)).prewarm(); prewarmStrike(this.board);   // (in the scene / queued: warmAll takes them)
          // graphics that take over 20 s to prepare the globe's shaders (one first visit took 112 s): the 2D
          // map instead, for this visit (two such visits in a day: for the day) -- the game is saved, the page reloads on the 2D map and says why once. Not when the
          // player chose 3D, not in automated browsers
          let slowMs = null; try { slowMs = +new URLSearchParams(location.search).get('slowload') || null; } catch {}   // (tests: ?slowload=<ms>)
          // (the time the page is on screen: a tab left in the background while loading is not a slow device)
          let seen = 0;
          const slowLoad = !chose3d() && (!navigator.webdriver || slowMs) ? setInterval(() => {
            if (document.hidden || (seen += 250) < (slowMs || 20000)) return;
            clearInterval(slowLoad);
            report('auto-2d', 'slow 3D load', { why: 'slow-load', ms: Math.round(performance.now()), seen, level: gfx.level, gpu: gfx.gpu || '?' });
            auto2dMem.note(); try { sessionStorage.setItem('auto2dSlow', '1'); } catch {}
            this.worker?.postMessage({ t: 'save' });   // (saved first: the reload carries the game on, a new deal included)
            this.go2d?.(false);
          }, 250) : null;
          await this.board.warmAll((f) => boot.set(f0 + (0.97 - f0) * f)).catch((e) => console.warn('warm-up', e));
          clearInterval(slowLoad);
        }
        boot.finish();
        setTimeout(() => {
          $('#boot')?.classList.add('gone'); setTimeout(() => $('#boot')?.remove(), 1500);
          watchReveal(this.board.flat ? null : this.board); watchFrames(this.board.flat ? null : this.board);
          gfx.begin(); gfx.markWarm();
        }, this.board.warmAll ? 150 : 450);          // (the bar's last few percent: the 3D warm-up leaves it at 97%)
      });
      mark('tiles0'); this.board.syncTiles(v.tiles, false); mark('tiles1');   // (perf-load: the first view's tiles)
      setTimeout(() => prewarmStrike(this.board), 1500);      // asteroid shaders compiled before the first strike
      setTimeout(() => (this.eventsFx ||= new EventsFx(this.board)).prewarm(), 1700);   // launches, arcs, planet pulses (events_fx.js)
      this.board.setGlobals(v.temp, v.oxy, v.oceans); this.audio.setTerraform(v.temp, v.oxy, v.oceans);
      if (m.fresh) { $('#log-list').innerHTML = ''; this.feedEl().innerHTML = ''; this.feedItems = []; try { localStorage.removeItem(FEED_KEY); } catch {} this.closeModal(); this.history = [];
        this.heldRevealLog = null; this.heldReveals = []; this.prevLogView = null; try { localStorage.removeItem(FEED_KEY + '.held'); } catch {} }   // (an abandoned game's held setup reveal must not surface in the next one)
      else if (this.resumed) {
        this.restoreFeed();
        // (a game resumed at the set-up choice: the log's next step compares with this view, and TFMBot's held set-up
        // draw comes back from storage -- both were lost on a reload: the bot's corporation row and its draw never showed)
        this.prevLogView ||= v;
        if (v.stage === 0 && !this.heldRevealLog) try { this.heldRevealLog = localStorage.getItem(FEED_KEY + '.held') || null; } catch {}
      }
    }
    this.renderAll();
    if (first) this.layout();
    // (a multiplayer game -- html.mp, app/mp_client.js -- never opens the single-player start page)
    if (first && this.firstRunPending && !document.documentElement.classList.contains('mp')) { this.firstRunPending = false; setTimeout(() => this.mapChooser(true), 350); }
    // (the title shown before the engine was up: what was picked there meanwhile -- Continue, a new game -- runs now: title.js whenView)
    if (first && this.onFirstView) { const go = this.onFirstView; this.onFirstView = null; for (const f of go) setTimeout(f, 0); }
    if (first && this.seedOffer) { this.seedOffer = false; setTimeout(() => this.seedOfferModal(), 600); }
    const ad = !first && !m.undone && !skipped ? await this.animateDiff(prev, v, m.step) : null, land = ad?.land || null;
    if (holdRes) {
      // ... as its fly-by lands, or RES_BEAT after the move's own animations; in move order
      // (only when a counter really changed: a move that changes none -- a draft pick -- used to hold the player's next
      // dialog for the beat anyway, ~1.9 s per draft round: user)
      this.uiFx.freeze = false;
      const snap = this.uiFx.take();
      if (snap.size) { const beat = land || sleep(FAST || pace.skip ? 0 : RES_BEAT); this.resChain = Promise.all([this.resChain, beat]).then(() => this.uiFx.tickTo(snap)); }   // (sleep scales it: pace.scale)
    }
    if (v.fizzle != null && v.fizzle >= 0 && v.moves !== prev?.moves && !first && !m.undone && v.last.player === v.human) this.showFizzle(v.fizzle);
    if (m.undone || skipped) { this.board.syncTiles(v.tiles, false); this.board.setGlobals(v.temp, v.oxy, v.oceans); this.audio.setTerraform(v.temp, v.oxy, v.oceans); }
    if (m.undone) this.toast(t('toast.undone'));
    // the moons follow the Jovian cards and the Ganymede tile (eased in once the play has landed)
    this.board.setMoonState(moonStateOf(v, this.db, this.map), !first && !m.undone && !skipped);
    this.board.spaceCards?.setState(v, this.db, !first && !m.undone && !skipped);   // space cards' scenery round Mars (space_cards.js)
    if (m.step && prev && !m.undone) {
      m.step.effects = this.fxText(v) ?? this.effectsOf(prev, v);   // [FXLOG1] the engine's steps when it gives them
      const note = this.attackNote(prev, v);
      if (note) m.step.effects = (m.step.effects ? m.step.effects + ' · ' : '') + note;
      // the attacked player: the move's target (3+ players: one of several), else the one opponent
      const atp = v.last.act?.atp, victim = v.players.find((p) => atp != null && atp !== v.last.player ? p.id === atp : v.players.length === 2 && p.id !== v.last.player);
      const vn = victim && this.pname(victim.id);
      if (victim && m.step.effects && m.step.effects.includes(`${esc(vn)}</b> −`)) this.toast(m.step.effects.replace(/<[^>]+>/g, '').split(' · ').find((x) => x.startsWith(vn)), PCOL[victim.id]);
    }
    // the log line of a move appears as its animation starts: fly-bys queue behind each other, so a bot move's line
    // used to show while an earlier move was still flying ("the log races ahead": user). Chained, so lines keep move order
    if (m.fresh || first) this.logChain = null;
    if (m.step) { const st = ad?.start, step = m.step; this.logChain = (this.logChain || Promise.resolve()).then(() => st).then(() => this.logStep(v, step)).catch(() => {}); }
    this.renderAll();
    // a dialog of yours after other moves (the next generation's draft, research, a prelude pick...; the final score)
    // waits for those moves' fly-bys and counters to finish -- they queue and never hold the game up, so without
    // this the draft would open over TFMBot's last moves still flying. Your normal turns don't wait, nor does a
    // dialog that follows your own move (Business Contacts' keep, a trigger...) unless fly-bys are still up
    if (REPLAY == null && !first && !m.undone && (m.over || (v.pending.player === v.human && v.pending.kind !== D.ACTION && v.pending.kind !== D.OVER))
      && (m.step?.who === 'bot' || this.flyN > 0)) await this.fxDrained();
    this.setupDecision();
    if (m.over) this.gameOver();
    this.board.syncClaims?.(this.view?.claims || []);          // Land Claim reservations
    setTimeout(() => this.evalIfTurnStart(), 0);
    this.tut?.onView(prev, v, m);                              // the tutorial's pointers (tutorial.js): what this move showed for the first time
  }

  bump(sel) { const el = $(sel); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

  pcolor(p) { return PCOL[p] || '#ffffff'; }
  // the engine names the human seat "You": shown in the UI language
  // the grammatical 'you' (the log's and toasts' second-person forms): the human, whichever seat a replay is watched from
  snapB64() { return b64(this.lastSaveBytes); }   // the current game, for a report that needs reproducing
  // the game-start line (the server's starts-<day>.jsonl): once per game, the first view past setup (both corporations
  // known), never for a replay or the tutorial; a reload of the same game sends nothing (tfmc LIVEWR: abandonment =
  // starts minus finished games
  postStart(v) {
    const g = this.recorder?.gid;
    if (REPLAY != null || TUTORIAL || !g || this.startPosted === g) return;
    this.startPosted = g;
    let done = [];
    try { done = JSON.parse(localStorage.getItem('tfmweb.starts') || '[]'); } catch {}
    if (!Array.isArray(done) || done.includes(g)) return;
    try { localStorage.setItem('tfmweb.starts', JSON.stringify([...done, g].slice(-30))); } catch {}
    const build = document.querySelector('meta[name="tfmbot-build"]')?.content || null;
    fetch('api/gamestart', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ g, map: v.map, sims: this.game?.sims ?? null,
      anon: anonId(), human: v.human, corps: v.players.map((pl) => pl.corp), rules: Object.keys(rulesOf(this.game)), board: this.board?.flat ? '2d' : '3d', build }) }).catch(() => {});
  }
  isYou(p, v = this.view) { return v?.players[p]?.name === 'You'; }
  // (a replay can be watched from the other seat: the human stays 'You'.) 3-5 players: a bot is called by its corporation
  // once the corporations are revealed -- after the setup selection, yours included (mask: -1 till then) -- before that its
  // engine name, TFMBot 1..
  pname(p) {
    const pl = this.view?.players[p];
    if (!pl) return '?';
    if (pl.name === 'You') return t('player.you');
    return this.view.players.length > 2 && pl.corp >= 0 ? this.db.lname(pl.corp) : pl.name;
  }
  hideTableau() { $('#tableau').classList.add('hidden'); }

  myTurn() { const v = this.view; return v && v.pending.player === v.human && !this.awaitingConfirm; }
  setStatus(txt, busy) { $('#status-text').textContent = txt; $('#status').classList.toggle('think', !!busy); this.renderTopStatus(txt, busy); }

  // a trigger choice still to make (Olympus Conference, Viral Enhancers): the session already applied the engine's
  // pick (its +1 resource) and offers the alternative, so the cards showed the +1 before the question (a player). Until
  // the choice is made, the view shows the count from before it; the +1 (or the spend) then animates with the answer.
  // The firings of the same card still to come are applied too (two science tags: +2), so they come off as well.
  // (The dialog's own texts say where each choice ends up, from pending.trig.res.)
  preChoice(v) {
    const pd = v?.pending, tg = pd?.trig;
    if (!tg || pd.kind !== D.TRIGGER || pd.player !== v.human) return;
    const name = this.db?.get(tg.src)?.name;
    const card = name === 'Olympus Conference' ? tg.src : name === 'Mars University' ? null : tg.card;
    const cres = v.players?.[v.human]?.cres;
    if (card != null && cres && cres[card] > 0) cres[card] = Math.max(0, cres[card] - 1 - trigLater(tg));
  }
  answer(msg) {
    // an answer of the wrong kind for the decision on screen -- a second tap on a prelude that was already played while
    // its tile waits (anomaly 10-06 06:50Z, Android: "card answer at decision kind 2"; the move count doesn't change, so
    // the 'at' guard can't tell) -- is ignored here, before anything closes or moves; the worker's own check stays
    const FITS = { card: [D.PLAY_PRELUDE, D.BONUS, D.DRAFT], space: [D.TILE] }, pk = this.view?.pending?.kind;
    if (FITS[msg?.a] && pk != null && !FITS[msg.a].includes(pk)) return;
    // a trigger answer from a dialog for an earlier firing at the same move count (see triggerModal)
    let tk = null;
    if (msg?.a === 'trigger' && 'tk' in msg) { if (msg.tk !== trigKey(this.view)) return; ({ tk } = msg); const { tk: _, ...m } = msg; msg = m; }
    this.lastAnswer = { msg, legalN: this.legal?.length ?? null, moves: this.view?.moves };   // (an engine-error report says what was refused)
    this.flow = null;
    this.forced = false; this.forcedPass = false;
    this.closeModal();
    this.board.clearHighlight();
    $('#prompt').classList.add('hidden');
    this.audio.tick();
    (this.feedMarks ||= [])[this.undoN || 0] = (this.feedItems || []).length;   // for undo (see present)
    if (!this.answerSent) this.recorder?.noteAnswer(msg);
    // one answer per game state: a double click / double tap sent a second answer with an index
    // into the previous legal list ("move refused (-1)"); the next view re-opens the gate
    if (this.answerSent) return;
    this.answerSent = true;
    clearTimeout(this.answerT); this.answerT = setTimeout(() => { this.answerSent = false; }, 2500);   // never a lock-out if no view follows
    // (at: the position it answers -- the worker drops it if the game has moved on: a second tap after a slow view)
    this.worker.postMessage({ t: 'answer', ...msg, at: this.view?.moves, ...(tk != null ? { tk } : {}) });
  }
  closeModal() { $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; delete $('#modal').dataset.menu; this.menuKept = null; this.flowModalOpen = false; }
  closeZoom() { $('#zoom').classList.add('hidden'); }
}
mixin(App, AppAnim, AppHud, AppHand, AppLog, AppDialogs, AppFlows, AppChrome, AppStart, AppTitle);
