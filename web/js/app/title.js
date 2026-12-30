// title.js -- /experimental: a traditional full-screen menu system ("a transition out of the current game
// (esc -> menu -> concede or leave game for ai or untimed games) then a new game, settings, etc. type menu system").
//  * the TITLE screen (#title, full screen, not a dialog over the board): Continue (a game is open), Play TFMBot (the last
//    options), New game (the custom form, start.js startCustom), Multiplayer (the create-a-table form), Tutorial,
//    Account & stats, Settings (the settings panel, shown inside the page). First visit: shown over the default deal; a
//    saved game resumes straight into the game as before (never break saves / resume).
//  * the GAME MENU (#gamemenu): Esc or the ⚙ button in a game: Resume, Settings, Account & stats, Leave game (the save
//    stays: the title's Continue brings it back), New game. Esc closes what is open first (a card zoom, a panel, a move
//    being made): only with none of those open does it open the menu.
//  * the MULTIPLAYER form: its fields are final; app.mpCreateTable(opts) receives them (phase 2 wires it).
//
// MpTableOpts -- what app.mpCreateTable(opts) receives (the server validates exactly this shape):
//   { players: 2..5,
//     map: 0 | 1 | 2 | 7 | 'random',
//     modes: { nopre: bool, beginner: bool, colonies: bool },          (Colonies: 2-5 players
//     seats: [{ kind: 'human' },                                       seat 0 = the creator
//             { kind: 'human' } | { kind: 'bot', sims: 4 | 16 | 64 | 256 | 512 }, ...]
//                                                                     length = players; at least one other human
//     timer: { preset: 'standard' | 'fast' | 'relaxed' | 'corr' | 'none' | 'custom',
//              setup?: seconds 30..3600, move?: seconds 15..3600 },  setup / move only with 'custom'
//     visibility: 'public' | 'invite' }
// The presets (the server's): standard 180 s opening selection / 60 s per decision (the default), fast 120 / 60, relaxed
// 300 / 180, corr 24 h per turn (an email when it is yours), none (untimed). A decision includes draft picks and research
// buys; a time-out: TFMBot plays that decision; 3 in a row hand the seat to TFMBot (= a concede).
import { t } from '../i18n.js';
import { $, h, esc } from '../dom.js';
import { D } from '../protocol.js';
import { MAPS } from './content.js';
import { Q, REPLAY, TUTORIAL, modesPref, nPlayersPref } from './shared.js';
import { asset } from '../assets.js';
import { API_BASE } from '../paths.js';
import { Memory, Steady } from '../board/steady.js';
import { trails } from './perf.js';
import { SIMS_DEFAULT, SIMS_KEY, SIMS_OPTIONS, simsOf } from '../sims.js';
import { mountAccount } from './account_view.js';
import { mountLobby } from './lobby_view.js';
import { EXPANSIONS, RULES } from './start.js';
import { calmFestive, festiveTitle } from '../festive.js';

// the live Mars: its worker (the production build's bundle; none in development: title_mars.js runs on the page), the rule (index.html)
const MARS_URL = typeof __MARS_URL__ !== 'undefined' ? new URL(__MARS_URL__, import.meta.url) : null;
const marsWanted = () => !!self.TFM_MARS_OK?.();

// the timer presets (seconds): Standard (the default) 3 min / 1 min
export const MP_TIMERS = [
  { id: 'standard', setup: 180, move: 60 },
  { id: 'fast', setup: 120, move: 60 },
  { id: 'relaxed', setup: 300, move: 180 },
  { id: 'corr', setup: 86400, move: 86400 },
  { id: 'none' },
  { id: 'custom', setup: 180, move: 60 },
];
const MP_SIMS = SIMS_OPTIONS;   // the main site's options (js/sims.js)
const lastMap = () => { try { return +(localStorage.getItem('map') || 0); } catch { return 0; } };
const lastSims = () => { try { return simsOf(localStorage.getItem(SIMS_KEY) || SIMS_DEFAULT); } catch { return SIMS_DEFAULT; } };
const mapOf = (id) => MAPS.find((m) => m.id === id) || MAPS[0];

export class AppTitle {
  installTitle() {
    if (REPLAY != null) return;                 // (a replay keeps its own controls: ⚙ is its menu)
    // the ⚙ button opens the game menu (its Settings opens the settings panel as before)
    const mb = $('#btn-menu');
    // each title page (new game, settings,
    // tutorials...) is a history entry of its own: the browser's Back returns to the title's menu (titleScreen). (A reload on
    // one, or Back from another page to one: app.js opens the title on that page again)
    addEventListener('popstate', (e) => {
      if (this.titleOpen()) this.titleScreen(e.state?.tfmTitle || 'home', this.titleFirstRun, true);
      else if (this.gmOpen() && !e.state?.tfmMenu) this.closeGameMenu(false, true);   // (the in-game menu: Back closes it)
    });
    // an emailed link (#verify=…, #reset=…) or a table's link (#t=…) opened in a tab already on the site: that page, with it
    addEventListener('hashchange', () => {
      const k = /^#verify=/.test(location.hash) ? 'home' : /^#reset=/.test(location.hash) ? 'account' : /^#t=[A-Za-z0-9]+$/.test(location.hash) ? 'lobby' : null;
      if (!k || document.documentElement.classList.contains('mp')) return;
      if (k === 'home') this.verifyToken = location.hash.slice(8); else if (k === 'account') this.acctHash = location.hash; else this.lobbyHash = location.hash;
      try { history.replaceState(history.state, '', location.pathname + location.search); } catch {}
      this.titleScreen(k, this.titleOpen() ? this.titleFirstRun : false);
    });
    if (mb && !TUTORIAL) mb.onclick = () => (this.gmOpen() ? this.closeGameMenu() : this.openGameMenu());
    addEventListener('keydown', (e) => {
      if (this.titleOpen()) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.titleEsc(); }
        else if (e.key === '?' || e.key === 'h' || ((e.ctrlKey || e.metaKey) && e.key === 'z')) e.stopImmediatePropagation();   // (the game's keys sleep)
        return;
      }
      if (this.gmOpen()) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.closeGameMenu(); }
        else if (e.key === '?' || e.key === 'h' || ((e.ctrlKey || e.metaKey) && e.key === 'z')) e.stopImmediatePropagation();
        return;
      }
      if (e.key !== 'Escape' || TUTORIAL || e.defaultPrevented) return;
      // Esc closes what is open first (chrome.js: the zoom, the tableau, help; a move being made); the menu only when none is
      const open = (s) => { const el = $(s); return el && !el.classList.contains('hidden'); };
      if (this.flow || open('#zoom') || open('#tableau') || open('#help') || open('#menu') || open('#feedback') || $('#sppick') || $('#log.open')) return;
      if ($('#modal')?.dataset.menu === '1') return;   // (a menu dialog: Recent games...)
      e.preventDefault(); e.stopImmediatePropagation();
      this.openGameMenu();
    }, true);
  }
  titleOpen() { const el = $('#title'); return !!el && !el.classList.contains('hidden'); }
  gmOpen() { const el = $('#gamemenu'); return !!el && !el.classList.contains('hidden'); }
  // a game is open behind the title (the first visit's default deal is not one: nothing was chosen yet)
  hasGame() { return !this.titleFirstRun && (!!this.view || !!this.titleSaved); }

  // ---- the title screen ---------------------------------------------------------------------------------------------
  titleScreen(view = 'home', firstRun = false, fromHistory = false) {
    const el = $('#title');
    if (!el) return;
    // a page opened from the in-game menu (Settings, Account & stats, New game): every way back to the title's
    // menu -- its Back, Esc, the browser's Back -- returns to the game instead
    if (view === 'home' && this.titleFromGame && this.titleOpen() && this.hasGame()) { this.titleFromGame = false; this.titleContinue(); return; }
    if (!fromHistory) {
      const sub = !!history.state?.tfmTitle || !!history.state?.tfmMenu;   // (a page opened from the in-game menu takes the menu's entry)
      if (view === 'home' && sub && this.titleOpen()) { this.titleFirstRun = firstRun; history.back(); return; }   // (its popstate draws the menu)
      if (view !== 'home') try { history[sub ? 'replaceState' : 'pushState']({ tfmTitle: view }, ''); } catch {}
    }
    this.closeGameMenu(true);
    this.settingsOut();
    if (!this.titleOpen()) this.titleOpener = document.activeElement;
    this.titleFirstRun = firstRun;
    this.choosingMap = true; this.mapFirstRun = firstRun; this.startView = view;   // (chrome.js: a language change draws it again)
    el.classList.remove('hidden');
    el.dataset.view = view;
    document.body.classList.add('title-open');
    if (this.board) this.board.covered = true;       // (board3d.js frame: the globe is not rendered behind the title)
    try { localStorage.setItem('tfmweb.atTitle', '1'); } catch {}   // (the next visit opens the title again: app.js)
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'title-h');
    // the backdrop (titleBackdrop) is made once per opening: moving between the title's pages keeps it playing where it is
    let bd = el.querySelector('.t-bd');
    if (!bd) { el.innerHTML = ''; bd = h('div', 't-bd'); bd.setAttribute('aria-hidden', 'true'); el.appendChild(bd); this.titleBackdrop(bd); this.titleMusic(el); }
    el.querySelector('.t-wrap')?.remove();
    const wrap = h('div', 't-wrap' + (view === 'home' ? ' t-home' : ' t-page'));
    el.appendChild(wrap);
    if (view === 'home') this.titleHome(wrap, firstRun);
    else if (view === 'new') this.titleNew(wrap, firstRun);
    else if (view === 'mp') this.titleMp(wrap, firstRun);
    else if (view === 'settings') this.titleSettings(wrap, firstRun);
    else if (view === 'tut') this.titleTut(wrap, firstRun);
    else if (view === 'account') this.titleAccount(wrap, firstRun);
    else if (view === 'lobby') this.titleLobby(wrap, firstRun);
    festiveTitle(el);                              // (the holidays: snow, lights, a hat)
    el.scrollTop = 0;
    setTimeout(() => (wrap.querySelector('.t-first') || wrap.querySelector('button, input, select, a[href]'))?.focus({ preventScroll: true }), 0);
  }
  // the menu has the game's music : the same
  // player, so a game started from here goes on with the piece that is playing. A browser that lets the page play starts it by itself
  // (audio.js autoStart), any other at the first click or key; ♫ in the corner turns it off and on, as the game's top bar does
  titleMusic(el) {
    const b = h('button', 'icon t-music', '♫');
    b.type = 'button'; b.title = t('top.music'); b.setAttribute('aria-label', t('top.music'));
    const show = () => { b.classList.toggle('off', !this.audio.musicOn); b.setAttribute('aria-pressed', String(!!this.audio.musicOn)); $('#btn-music')?.classList.toggle('off', !this.audio.musicOn); };
    // (the page's first click, on ♫ itself: it has just started the music -- not off again)
    b.onclick = () => { this.audio.unlock(); if (!(this.audio.musicOn && performance.now() - this.audio.unlockedAt < 1000)) this.audio.toggleMusic(); show(); };
    show(); el.appendChild(b);
    this.audio.autoStart();
  }
  // the backdrop: Mars. A still from the first paint, everywhere . On a large screen it comes alive once the game has loaded : red Mars, terraformed over seven turns, drawn live by
  // title_mars.js in a worker, starting exactly on its still; everywhere else the still of the finished planet.
  // (marsWanted: index.html draws the first still by the same rule)
  titleBackdrop(bd) {
    const live = marsWanted(), snap = live && this.marsSnap;
    bd.innerHTML = `<img class="t-video" alt="" src="${snap ? snap.url : asset(live ? 'title/mars_tl_poster.jpg' : 'title/mars_poster.jpg')}"><div class="t-bg"></div>`;
    if (live) this.marsLive(bd, snap ? snap.at : 0);
    else if (self.TFM_MARS) { self.TFM_MARS.w.terminate(); self.TFM_MARS = null; }
  }
  marsLive(bd, at) {
    const here = () => bd.isConnected;
    // what it did, for the reports (perf.js); a visit it could not run in is remembered for a day, used from the second on (index.html)
    const mem = new Memory('marsVisits'), trail = trails.mars = [], note = (what, k = 0, why = '') => { if (trail.length < 40) trail.push([Math.round(performance.now() / 1000), what, k, why]); };
    // not on this computer: before it was ever seen, the finished planet's still fades in over the red one; later the picture just stands still
    const still = (m) => {
      note('no', 0, m.why); console.info('[title] the still Mars:', m.why);
      mem.note(); if (m.soft) try { localStorage.setItem('marsSoft', String(Date.now())); } catch {}
      if (c.classList.contains('on')) return;
      this.marsSnap = null; setTimeout(end, 900);
      const old = bd.querySelector('img.t-video'), im = h('img', 't-video t-turn'); im.alt = ''; im.src = asset('title/mars_poster.jpg');
      im.onload = () => { if (!old?.isConnected) return; old.after(im); requestAnimationFrame(() => im.classList.add('on')); };
    };
    // (index.html started one with the page: taken over with what it has said so far; else a new one)
    const pre = at ? null : self.TFM_MARS; self.TFM_MARS = null;
    const c = pre?.c || h('canvas', 't-video t-turn'), dim = () => ({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio || 1 }), abs = (p) => new URL(asset(p), location.href).href;
    bd.insertBefore(c, bd.querySelector('.t-bg'));
    let w = pre?.w || null, run = null;
    const send = (m, tr) => (w ? w.postMessage(m, tr || []) : run?.message(m)), onSize = () => send({ t: 'size', ...dim() });
    const end = () => { removeEventListener('resize', onSize); w?.terminate(); c.remove(); if (this.mars === mars) this.mars = null; };
    const on = (m) => {
      if (m.t === 'shown') { mars.info = m; c.classList.add('on'); if (m.measured) { note('shown', m.k, m.ms + ' ms ' + m.fps); clearTimeout(mars.fine); mars.fine = setTimeout(() => { if (this.mars === mars && !mars.rests) mem.clear(); }, 60e3); mars.rests = false; } }
      else if (m.t === 'pace') { mars.pace = m; if (m.what) note(m.what, m.k, m.why || ''); if (m.what === 'down' && calmFestive()) note('decor off', m.k); }
      else if (m.t === 'rest') { mars.rests = true; note('rest', 0, m.why); }
      else if (m.t === 'no') { if (here()) still(m); else end(); }
      else if (m.t === 'snap') { if (this.marsSnap) URL.revokeObjectURL(this.marsSnap.url); this.marsSnap = m.blob ? { url: URL.createObjectURL(m.blob), at: m.at } : null; end(); }
    };
    const mars = this.mars = { stop: () => { send({ t: 'stop' }); setTimeout(end, 3000); } };
    if (pre) { w.onmessage = (e) => on(e.data); pre.q.forEach(on); } else {
      const start = { t: 'start', at, ...dim(), urls: { map: abs('maps/tharsis/globe.webp'), h: abs('maps/tharsis/globe_h.webp') }, force: Q.get('mars') === 'force' };
      if (MARS_URL) {
        try { w = new Worker(MARS_URL, { type: 'module' }); } catch (e) { return on({ t: 'no', why: 'no worker' }); }
        w.onmessage = (e) => on(e.data);
        const off = c.transferControlToOffscreen(); send({ ...start, canvas: off }, [off]);
      } else import('./title_mars.js').then(({ LiveMars }) => { run = new LiveMars({ ...start, canvas: c }, on); });   // (development: no bundle, on the page)
    }
    if (w) w.onerror = (e) => on({ t: 'no', why: e.message || 'worker' });
    addEventListener('resize', onSize);
    // the game has loaded: the card is free, the planet finds its size
    const loaded = () => { const bt = document.getElementById('boot'); return document.readyState === 'complete' && !!this.view && (!bt || bt.classList.contains('gone')); };
    const t0 = Date.now(), wait = setInterval(() => { if (!here() || this.mars !== mars) clearInterval(wait); else if (loaded() || Date.now() - t0 > 30000) { clearInterval(wait); setTimeout(() => { send({ t: 'settled' }); watch(); }, 1500); } }, 100);
    // the page's own pictures (the menu, its buttons) while the planet turns: lastingly slow, and it takes a step down too
    const watch = () => {
      const S = new Steady({ slowMs: 40, win: 3000 }); let last = performance.now(); S.reset(last, 3000);
      const step = (t) => { if (!here() || this.mars !== mars) return; const ms = t - last; last = t; if (ms > 1000 || document.hidden || mars.rests) S.skip(t); else if (S.push(t, ms)?.lasting) { if (calmFestive()) note('decor off'); else send({ t: 'ease' }); S.reset(t, 3000); } requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
  }
  closeTitle() {
    const el = $('#title');
    if (!el) return;
    this.settingsOut();
    this.mars?.stop();                                 // (its last picture and its place: the still of the next time)
    el.classList.add('hidden'); el.innerHTML = '';
    this.titleFromGame = false;
    if (history.state?.tfmTitle) history.back();       // (off the title page's history entry: popstate, the title closed, does nothing)
    if (this.board) { this.board.covered = false; this.board.shadowDirty = true; }
    document.body.classList.remove('title-open', 'boot-under-title'); document.documentElement.classList.remove('title-pre');   // (the loading screen again, if the game is not ready yet)
    try { localStorage.removeItem('tfmweb.atTitle'); } catch {}
    this.choosingMap = false;
    const back = this.titleOpener; this.titleOpener = null;
    if (back && document.contains(back) && back.offsetParent !== null) back.focus({ preventScroll: true });
  }
  titleEsc() {
    const v = $('#title')?.dataset.view;
    if (v && v !== 'home') this.titleScreen('home', this.titleFirstRun);
    else if (this.hasGame()) this.titleContinue();
  }
  titleContinue() {
    this.closeTitle();
    this.whenView(() => { if (!this.flow && this.view?.pending?.kind !== D.OVER) this.setupDecision?.(); });
  }
  // (the title is shown before the engine and the board are up -- app.js titleEarly: a game picked meanwhile starts once the first
  // view is in, the loading screen showing its progress until then)
  whenView(go) { if (this.view) go(); else (this.onFirstView ||= []).push(go); }
  titleHead(wrap, title, sub) {
    wrap.appendChild(h('h1', 't-h', esc(title))).id = 'title-h';
    if (sub) wrap.appendChild(h('p', 't-sub', esc(sub)));
  }
  titleHome(wrap, firstRun) {
    const brand = h('div', 't-brand');
    brand.innerHTML = `<h1 id="title-h">TFMBot</h1><p>${esc(t('title.tagline'))}</p>`;
    wrap.appendChild(brand);
    if (this.titleNote) wrap.appendChild(h('p', 't-notice' + (this.titleNote.ok ? ' ok' : ''), esc(this.titleNote.text))).setAttribute('role', 'status');
    if (this.verifyToken) { const tok = this.verifyToken; this.verifyToken = null; this.titleVerify(tok, firstRun); }
    const nav = h('nav', 't-menu'); nav.setAttribute('aria-label', t('title.menu'));
    const item = (cls, label, sub, go, k) => {
      const b = h('button', 't-item ' + cls, `<b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`);
      b.type = 'button'; if (k) b.dataset.k = k;
      b.onclick = () => { this.audio.tick(); go(); };
      nav.appendChild(b);
      return b;
    };
    const game = this.hasGame();
    if (game) {
      // (before the engine is up -- the title shown at once -- the saved game's generation from its VP history)
      const v = this.view, over = v?.pending?.kind === D.OVER, gen = v?.gen ?? this.titleSaved?.gen;
      item('t-first t-cont', t(over ? 'title.backToGame' : 'title.continue'), over ? t('title.gameOverSub') : gen ? t('title.continueSub', { gen }) : t('title.continueSaved'), () => this.titleContinue(), 'cont');
    }
    // Play: the quick game -- a random map, 2 players, Prelude (no Colonies,
    // no other rules); New game has every choice
    const play = item((game ? '' : 't-first ') + 't-play', t('start.play'), t('title.quickSub') + (game ? ` — ${t('title.replaces')}` : ''), () => { this.closeTitle(); this.whenView(() => this.quickGame()); }, 'play');
    play.classList.add('primary');
    item('', t('title.newGame'), t('start.customDesc'), () => this.titleScreen('new', firstRun), 'new');
    // the lobby (lobby browser, friends, invites, tables: app.openLobby, the server's page); without it, the create-a-table form
    item('', t('start.mp'), t('start.mpDesc'), () => (typeof this.openLobby === 'function' ? this.openLobby() : this.titleScreen('mp', firstRun)), 'mp');
    item('', t('start.bots'), t('start.botsDesc'), () => { location.href = new URL('../bots', API_BASE).href; }, 'bots');      // (a page of its own, without the 3D: bots/index.html)
    item('', t('start.tutorial'), t('start.tutorialDesc'), () => this.titleScreen('tut', firstRun), 'tut');
    item('', t('start.account'), t('start.accountDesc'), () => this.titleScreen('account', firstRun), 'acct');
    item('', t('title.settings'), t('title.settingsDesc'), () => this.titleScreen('settings', firstRun), 'set');
    wrap.appendChild(nav);
    wrap.appendChild(h('p', 't-note', esc(t('start.noAccount'))));
    wrap.appendChild(h('div', 't-foot mapfoot', t('foot.html')));
    // (index.html's menu, drawn before the app was up, gives way to this one: a choice made on it is carried out now)
    self.TFM_TITLE_APP = true;
    const pick = self.TFM_TITLE_PICK; self.TFM_TITLE_PICK = null;
    if (pick) setTimeout(() => nav.querySelector(`.t-item[data-k="${pick}"]`)?.click(), 0);
  }
  quickGame() {
    this.choosingMap = false;
    this.newGame(MAPS[Math.floor(Math.random() * MAPS.length)].id, null, null, { players: 2, modes: { beginner: false, nopre: false, colonies: false, venus: false, turmoil: false, noprecorp: false } });
  }
  // the sign-up email's link: confirmed here, signed in, on the menu -- a line at its top says so
  async titleVerify(token, firstRun) {
    let r = {};
    try { r = await (await fetch('api/account/verify', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token }) })).json(); } catch { r = { msg: 'No connection: open the link again.' }; }
    this.titleNote = r.ok ? { ok: true, text: `Email confirmed: you are signed in as ${r.user?.name || 'you'}. Your games and statistics are under Account & stats.` } : { ok: false, text: r.msg || 'That link has expired or was already used.' };
    try { localStorage.removeItem('tfmweb.acctCache'); } catch {}
    if ($('#title')?.dataset.view === 'home' && this.titleOpen()) this.titleScreen('home', firstRun, true);
  }
  titleNew(wrap, firstRun) {
    const inGame = this.hasGame() && this.view?.pending?.kind !== D.OVER;
    const box = h('div', 't-form');
    wrap.appendChild(box);
    this.startCustom(box, firstRun, () => this.titleScreen('home', firstRun), (id) => { this.closeTitle(); this.whenView(() => this.startGame(firstRun, id, true)); });
    if (inGame) box.querySelector('.sub')?.insertAdjacentHTML('afterend', `<p class="t-warn">${esc(t('maps.abandon'))}</p>`);
    const foot = box.querySelector(':scope > .foot');
    if (foot) { foot.classList.add('t-actions'); wrap.appendChild(foot); }   // (the page's bar, where every title page has it)
  }
  // every title page's bar: at the
  // foot of the page, in the same place on all of them (app.css .t-page); Back on the left (leaves without doing anything: the
  // settings apply as they change), a page's proceed button -- start, create, join -- on the right (.t-go)
  titleBar(wrap, firstRun, cls = '', onBack = null) {
    const bar = h('div', 't-actions');
    const back = h('button', 'ghost t-back' + (cls ? ' ' + cls : ''), esc(t('start.back'))); back.type = 'button';
    back.onclick = () => { this.audio.tick(); if (!onBack?.()) this.titleScreen('home', firstRun); };
    bar.appendChild(back);
    wrap.appendChild(bar);
    return bar;
  }
  // the settings: the game's own panel (#menu), shown inside the page while this view is up, back in its place after
  // the title's own settings page:
  // every setting in sight, in four groups -- no tabs, none of the in-game actions (new game, recent games, bot plays my move:
  // the game menu has those). The controls are the live ones (chrome.js builds them and their handlers), moved here while the
  // page is open and put back in the panel after (settingsOut), so a change applies at once, exactly as from the panel
  titleSettings(wrap, firstRun) {
    this.titleHead(wrap, t('title.settings'), t('title.settingsDesc'));
    const GROUPS = [
      ['set.play', 'set.playDesc', ['set-sims', 'set-autoconf', 'set-confirm1', 'set-confirmpass']],
      ['set.display', 'set.displayDesc', ['set-board', 'set-gfx', 'set-fps', 'set-tiles', 'set-cards', 'set-font', 'set-panels', 'set-anim', 'set-odds', 'set-cardart', 'set-festive']],
      ['set.sound', 'set.soundDesc', ['set-music', 'set-sfx']],
      ['set.lang', 'set.langDesc', ['set-lang']],
    ];
    this.setMoved = [];
    const grid = h('div', 't-sets');
    for (const [key, desc, ids] of GROUPS) {
      const sec = h('section', 't-set');
      sec.appendChild(h('h2', '', esc(t(key))));
      sec.appendChild(h('p', 't-setdesc', esc(t(desc))));
      for (const id of ids) {
        const lab = document.getElementById(id)?.closest('label');
        if (!lab || lab.classList.contains('hidden')) continue;
        this.setMoved.push({ el: lab, parent: lab.parentNode, next: lab.nextSibling });
        lab.classList.add('t-row', lab.querySelector('input[type=checkbox]') ? 't-check' : 't-field');
        sec.appendChild(lab);
      }
      if (sec.querySelector('label')) grid.appendChild(sec);
    }
    wrap.appendChild(grid);
    this.titleBar(wrap, firstRun, 't-first');
  }
  // the tutorials: variations of one guided game (tutorial.js TUT_KINDS); each expansion will add its own
  // Account & stats: a title page like the others (account_view.js; was a page of its own). this.acctHash: the
  // address's #verify= / #reset= ... the visit came with (app.js: /account redirects to ./?account, the fragment kept)
  // Multiplayer: the lobby as a title page (lobby_view.js; was a page of its own). this.lobbyHash: a table's
  // link (#t=<id>) the visit came with (app.js: /lobby redirects to ./?lobby, the fragment kept)
  titleLobby(wrap, firstRun) {
    this.titleHead(wrap, t('start.mp'), t('start.mpDesc'));
    const box = h('div', 'acct lobby');
    wrap.appendChild(box);
    // (the lobby puts its own proceed button in the bar -- Create table, Start game, Join -- and Back leaves a table for the list)
    const bar = this.titleBar(wrap, firstRun, '', () => lobby.back());
    const lobby = mountLobby(box, this, this.lobbyHash || '', { bar, backBtn: bar.querySelector('.t-back') });
    this.lobbyHash = '';
  }
  titleAccount(wrap, firstRun) {
    this.titleHead(wrap, t('start.account'), t('start.accountDesc'));
    const box = h('div', 'acct');
    wrap.appendChild(box);
    mountAccount(box, this, this.acctHash || '');
    this.acctHash = '';
    this.titleBar(wrap, firstRun);
  }
  titleTut(wrap, firstRun) {
    this.titleHead(wrap, t('tutm.title'), t('tutm.sub'));
    const nav = h('nav', 't-menu'); nav.setAttribute('aria-label', t('tutm.title'));
    for (const [k, cls] of [['basics', 't-first primary'], ['full', ''], ['colonies', '']]) {
      const b = h('button', 't-item ' + cls, `<b>${esc(t('tutm.' + k))}</b><small>${esc(t('tutm.' + k + 'Desc'))}</small>`);
      b.type = 'button';
      b.onclick = () => { this.audio.tick(); location.href = `./?tutorial=${k}`; };
      nav.appendChild(b);
    }
    wrap.appendChild(nav);
    wrap.appendChild(h('p', 't-note', esc(t('tutm.more'))));
    this.titleBar(wrap, firstRun);
  }
  settingsOut() {
    const moved = this.setMoved;
    if (!moved) return;
    this.setMoved = null;
    for (const m of moved.reverse()) {
      m.el.classList.remove('t-row', 't-check', 't-field');
      m.parent.insertBefore(m.el, m.next && m.next.parentNode === m.parent ? m.next : null);
    }
  }

  // ---- multiplayer: create a table (the fields are final; app.mpCreateTable wires them in phase 2) --------------------
  titleMp(wrap, firstRun) {
    this.titleHead(wrap, t('mp.title'), t('mp.sub'));
    const md = modesPref();
    let n = 2;
    const form = h('form', 'startform t-form mpform');
    form.onsubmit = (e) => e.preventDefault();
    const group = (key, sub) => { const f = h('fieldset', 'sgroup'); f.appendChild(h('legend', '', esc(t(key)))); if (sub) f.appendChild(h('p', 'sdesc', esc(t(sub)))); form.appendChild(f); return f; };
    // players and seats
    const gs = group('mp.seats', 'mp.seatsDesc');
    const np = h('div', 'nplayers sradio');
    np.setAttribute('role', 'radiogroup'); np.setAttribute('aria-label', t('start.players'));
    const seatsBox = h('div', 'mpseats');
    const seats = [{ kind: 'human' }, { kind: 'human' }, { kind: 'bot', sims: SIMS_DEFAULT }, { kind: 'bot', sims: SIMS_DEFAULT }, { kind: 'bot', sims: SIMS_DEFAULT }];
    const drawSeats = () => {
      seatsBox.innerHTML = '';
      for (let i = 0; i < n; i++) {
        const s = seats[i], row = h('div', 'mpseat');
        const id = `mps${i}`;
        if (i === 0) row.innerHTML = `<span class="mpn">${esc(t('mp.seatN', { n: 1 }))}</span><span class="mpyou">${esc(t('mp.you'))}</span>`;
        else {
          row.innerHTML = `<label class="mpn" for="${id}">${esc(t('mp.seatN', { n: i + 1 }))}</label><select id="${id}"><option value="human"${s.kind === 'human' ? ' selected' : ''}>${esc(t('mp.human'))}</option><option value="bot"${s.kind === 'bot' ? ' selected' : ''}>${esc(t('mp.bot'))}</option></select>`
            + `<label class="mpsims${s.kind === 'bot' ? '' : ' hidden'}"><span>${esc(t('mp.botStrength'))}</span><select>${MP_SIMS.map((x) => `<option value="${x}"${x === s.sims ? ' selected' : ''}>${x === 128 ? esc(t('menu.simsQuick')) : x === 4096 ? esc(t('menu.simsServed')) : x === 8192 ? esc(t('menu.simsSlow')) : x}</option>`).join('')}</select></label>`;
          const [kind, sims] = row.querySelectorAll('select');
          kind.onchange = () => { s.kind = kind.value; row.querySelector('.mpsims').classList.toggle('hidden', s.kind !== 'bot'); };
          sims.onchange = () => { s.sims = +sims.value; };
        }
        seatsBox.appendChild(row);
      }
    };
    for (let k = 2; k <= 5; k++) {
      const lb = h('label', 'np' + (k === n ? ' on' : ''), `<input type="radio" name="mpnp" value="${k}"${k === n ? ' checked' : ''}><span>${k}</span>`);
      lb.querySelector('input').onchange = () => { n = k; np.querySelectorAll('.np').forEach((x) => x.classList.toggle('on', x === lb)); drawSeats(); syncOpts(); };
      np.appendChild(lb);
    }
    gs.appendChild(np); gs.appendChild(seatsBox); drawSeats();
    // board
    const gb = group('start.board', 'start.boardDesc');
    const ml = h('label', 'srow', `<span>${esc(t('mp.board'))}</span>`);
    const msel = h('select', '');
    msel.innerHTML = [...MAPS.map((m) => `<option value="${m.id}"${m.id === lastMap() ? ' selected' : ''}>${esc(t(`map.${m.key}.name`))}</option>`), `<option value="-1">${esc(t('map.random.name'))}</option>`].join('');
    ml.appendChild(msel); gb.appendChild(ml);
    // expansions and rules (the same table as single player)
    const opts = [];
    const optList = (key, sub, list) => {
      const g = group(key, sub);
      for (const o of list) {
        const lb = h('label', 'sopt' + (o.soon ? ' soon' : ''));
        lb.innerHTML = `<input type="checkbox"${!o.soon && (o.invert ? !md[o.pref] : !!md[o.pref]) ? ' checked' : ''}${o.soon ? ' disabled' : ''}><span class="sot"><b>${esc(t(`start.x.${o.id}`))}</b><small>${esc(t(`start.x.${o.id}Desc`))}</small><em class="why"></em></span>`;
        opts.push({ o, cb: lb.querySelector('input'), lb });
        g.appendChild(lb);
      }
    };
    optList('start.expansions', 'start.expansionsDesc', EXPANSIONS);
    optList('start.rules', 'start.rulesDesc', RULES.filter((o) => !o.single));
    const syncOpts = () => {
      for (const { o, cb, lb } of opts) {
        const off = o.soon || (o.maxPlayers && n > o.maxPlayers);
        cb.disabled = !!off; lb.classList.toggle('off', !!off);
        lb.querySelector('.why').textContent = o.soon ? t('start.later') : off ? t(`start.x.${o.id}Why`, { n: o.maxPlayers }) : '';
      }
    };
    syncOpts();
    // visibility
    const gv = group('mp.visibility', 'mp.visibilityDesc');
    for (const v of ['public', 'invite']) gv.appendChild(h('label', 'sopt', `<input type="radio" name="mpvis" value="${v}"${v === 'public' ? ' checked' : ''}><span class="sot"><b>${esc(t(`mp.vis.${v}`))}</b><small>${esc(t(`mp.vis.${v}Desc`))}</small></span>`));
    // timers
    const gt = group('mp.timer', 'mp.timerDesc');
    const tl = h('div', 'mptimers');
    for (const p of MP_TIMERS) {
      const lb = h('label', 'sopt', `<input type="radio" name="mptimer" value="${p.id}"${p.id === 'standard' ? ' checked' : ''}><span class="sot"><b>${esc(t(`mp.t.${p.id}`))}</b><small>${esc(t(`mp.t.${p.id}Desc`))}</small></span>`);
      tl.appendChild(lb);
    }
    gt.appendChild(tl);
    const custom = h('div', 'mpcustom hidden');
    custom.innerHTML = `<label class="srow"><span>${esc(t('mp.customOpen'))}</span><input type="number" id="mp-open" min="0.5" max="60" step="0.5" value="3" inputmode="decimal"></label>`
      + `<label class="srow"><span>${esc(t('mp.customMove'))}</span><input type="number" id="mp-move" min="15" max="3600" step="5" value="60" inputmode="numeric"></label>`;
    gt.appendChild(custom);
    tl.addEventListener('change', () => custom.classList.toggle('hidden', form.querySelector('input[name=mptimer]:checked')?.value !== 'custom'));
    gt.appendChild(h('p', 'sdesc', esc(t('mp.timeoutRule'))));
    gt.appendChild(h('p', 'sdesc', esc(t('mp.claimWin'))));
    wrap.appendChild(form);
    const msg = h('p', 't-msg'); msg.setAttribute('role', 'status'); msg.setAttribute('aria-live', 'polite');
    const foot = h('div', 't-actions');
    const back = h('button', 'ghost t-back', esc(t('start.back'))); back.type = 'button';
    back.onclick = () => { this.audio.tick(); this.titleScreen('home', firstRun); };
    const go = h('button', 'primary t-go', esc(t('mp.create'))); go.type = 'button';
    go.onclick = () => {
      this.audio.tick();
      const preset = form.querySelector('input[name=mptimer]:checked')?.value || 'standard';
      const timer = { preset };
      if (preset === 'custom') {
        timer.setup = Math.round(Math.max(30, Math.min(3600, (+$('#mp-open').value || 3) * 60)));
        timer.move = Math.round(Math.max(15, Math.min(3600, +$('#mp-move').value || 60)));
      }
      const on = (id) => { const x = opts.find((q) => q.o.id === id); return x ? !!x.cb.checked && !x.cb.disabled : false; };
      const seatList = seats.slice(0, n).map((st, i) => (i === 0 || st.kind !== 'bot' ? { kind: 'human' } : { kind: 'bot', sims: st.sims }));
      if (!seatList.slice(1).some((st) => st.kind === 'human')) { msg.textContent = t('mp.needHuman'); return; }
      const opt = {
        players: n, map: +msel.value < 0 ? 'random' : +msel.value,
        modes: { nopre: !on('prelude'), beginner: on('beginner'), colonies: on('colonies'), venus: on('venus'), turmoil: on('turmoil'), noprecorp: on('noprecorp') },
        seats: seatList, timer,
        visibility: form.querySelector('input[name=mpvis]:checked')?.value === 'invite' ? 'invite' : 'public',
      };
      if (typeof this.mpCreateTable === 'function') this.mpCreateTable(opt);
      else msg.textContent = t('mp.soon');
    };
    foot.append(back, go);
    wrap.appendChild(msg);
    wrap.appendChild(foot);
  }

  // ---- the in-game menu ------------------------------------------------------------------------------------------------
  openGameMenu() {
    const el = $('#gamemenu');
    if (!el || this.titleOpen()) return;
    $('#menu')?.classList.add('hidden');
    this.gmOpener = document.activeElement;
    el.classList.remove('hidden');
    // the browser's Back closes the menu (a history entry of its own), not the site
    try { if (!history.state?.tfmMenu) history.pushState({ tfmMenu: 1 }, ''); } catch {}
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'gm-h');
    const over = this.view?.pending?.kind === D.OVER;
    el.innerHTML = '';
    const box = h('div', 'gm-box');
    box.appendChild(h('h2', '', esc(t('gm.title')))).id = 'gm-h';
    const b = (cls, label, sub, go) => {
      const x = h('button', 'gm-item ' + cls, `<b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`);
      x.type = 'button';
      x.onclick = () => { this.audio.tick(); go(); };
      box.appendChild(x);
      return x;
    };
    b('primary gm-first', t('gm.resume'), '', () => this.closeGameMenu());
    // the title's settings page over the game;
    // its Back / Esc return to the game. (A multiplayer game's page has no title: the settings panel there, as before)
    b('', t('title.settings'), '', () => {
      if (document.documentElement.classList.contains('mp')) { this.closeGameMenu(true); $('#menu').classList.remove('hidden'); setTimeout(() => $('#menu').querySelector('button, select, input')?.focus(), 0); return; }
      this.fromGame('settings');
    });
    // (a multiplayer game's page has no title of its own to come back to: the account page there is a visit of its own)
    b('', t('start.account'), '', () => (document.documentElement.classList.contains('mp') ? (location.href = './account') : this.fromGame('account')));
    // a multiplayer game: a timed one -- Concede; an untimed one -- Leave game (it waits in the lobby); both: Propose abandoning
    if (typeof this.mpConcede === 'function' && this.mpGame) {
      if (this.mpRunning?.() !== false) {
        if (this.mpTimed?.()) b('danger', t('gm.concede'), t('gm.concedeDesc'), () => { this.closeGameMenu(true); this.mpConcede(); });
        else b('', t('gm.leaveMp'), t('gm.leaveMpDesc'), () => { this.closeGameMenu(true); this.mpLeave(); });
        b('', t('gm.abandon'), t('gm.abandonDesc'), () => { this.closeGameMenu(true); this.mpAbandon(); });
      }
    }
    else b('', t('gm.leave'), t(over ? 'gm.leaveOverDesc' : 'gm.leaveDesc'), () => { this.titleFromGame = false; this.titleScreen('home', false); });
    b('', t('title.newGame'), t(over ? 'start.customDesc' : 'maps.abandon'), () => this.fromGame('new'));
    el.appendChild(box);
    el.onclick = (e) => { if (e.target === el) this.closeGameMenu(); };   // (a click on the dim backdrop: resume)
    box.querySelector('.gm-first')?.focus({ preventScroll: true });
  }
  // a title page opened from this menu: its way back leads to the game (titleScreen), not the title's menu
  fromGame(view) { this.titleFromGame = true; this.titleScreen(view, false); }
  closeGameMenu(quiet = false, fromHistory = false) {
    const el = $('#gamemenu');
    if (!el || el.classList.contains('hidden')) return;
    el.classList.add('hidden'); el.innerHTML = '';
    if (!fromHistory && history.state?.tfmMenu) try { history.back(); } catch {}   // (off the menu's entry: its popstate finds it closed)
    const back = this.gmOpener; this.gmOpener = null;
    if (!quiet && back && document.contains(back) && back.offsetParent !== null) back.focus({ preventScroll: true });
  }
}
