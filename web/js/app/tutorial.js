// tutorial.js -- tfmbot.com/tutorial: a guided first game against TFMBot.
//
// Three parts. The INTRO: a few slides on the bare planet (the HUD hidden, then revealed piece by piece as it is
// explained). The OPENING: the setup dialog a section at a time -- the two corporations icon by icon, the four
// preludes, the ten project cards one by one -- with TFMBot's picks explained. The GAME: event-driven -- each mechanic
// is explained once, the first time it shows up (the temperature rose: a pointer at the temperature track, wherever
// the layout put it), and at the player's first decisions TFMBot's suggestion is offered with its reasons.
//
// The tutorial guides; the player decides: it never makes a choice, never moves the camera, never says anything about
// TFMBot's hidden cards. Its game is a fixed deal (TUT_GAME) kept in its own save slot (shared.js SAVE_KEY); its own
// progress (sections done, mechanics seen, tips on/off) is in localStorage 'tfmweb.tut'. Strings: en.json tut.*.
import { TutUI, rectOf } from './tut_ui.js';
import { has as tHas, t, tj, tagName } from '../i18n.js';
import { TAGS, cardName } from '../cards/cards.js';
import { $, h, esc } from '../dom.js';
import { D } from '../protocol.js';
import { FEED_KEY, Q, SAVE_KEY, TUT_KIND, boot, report } from './shared.js';
import { actionReasons, actionWords, amt, cardNote, cardReasons, corpReasons, describeCard, effectPhrases, facts, preludeReasons, prodAmt, skipReason, tagIcon, tt, typeWords } from './tut_advice.js';
import { MECHS } from './tut_mech.js';

// the tutorial's deal (Tharsis, you go first): EcoLine or Helion; Metal-Rich Asteroid, Aquifer Turbines, Smelting
// Plant, Early Settlement; ten varied project cards. Found by scanning seeds for a clear, beginner-friendly opening
// (TUTORIAL_NOTES.md); an engine release that changes the deck can change this deal -- the texts fall back to
// generic ones, but re-check it
export const TUT_GAME = { seed: 1497622583, map: 0, first: 1, corps: ['EcoLine', 'Helion'] };
// the tutorials, variations of one guided game (the same deal; the modes differ):
//   basics    the essentials: Beginner Corporation (42 M-euro, the ten cards free), no preludes -- the setup is answered for
//             the player (the corporation and all ten cards), straight into the game, every rule explained as it comes up
//   full      the full game: the corporation, the starting cards and the preludes chosen, the opening tour (below)
//   colonies  the full game with Colonies (2 players), plus the colony lessons (tut_mech.js col*)
// A new expansion needs its own entry here (and its lessons): TUTORIAL_PLAN.md
export const TUT_KINDS = {
  basics: { modes: { beginner: true, nopre: true } },
  full: { modes: {} },
  colonies: { modes: { colonies: true } },
};
export const TUT_MODES = TUT_KINDS[TUT_KIND || 'full'].modes;
// the tutorial's gentler TFMBot (worker.js softPick / softCap): at a main-turn action it plays, half the time, a random
// one of its search's top 5 moves (moves its own search weighed -- never a random legal move), and it passes once it
// has taken 5 actions in a generation. Measured against the full TFMBot (16 games, TUTORIAL_NOTES.md): it lost all 16,
// by 58 VP on average (80 to 138) -- about the gap between a newcomer and the full TFMBot. Fewer search sims would
// not do it: 16 sims scored 4-6 against 4096 (-9 VP). Its hints to the player stay full strength
export const TUT_BOT = { q: 0.5, cap: 5 };
const STORE = 'tfmweb.tut' + (TUT_KIND && TUT_KIND !== 'full' ? '.' + TUT_KIND : ''), VER = 1;
// is a note's target part of the open dialog itself (the score table): then the dialog doesn't hide it
function inDialog(target) {
  let el = typeof target === 'function' ? target() : typeof target === 'string' ? $(target) : target;
  if (Array.isArray(el)) el = el[0];
  return el instanceof Element && !!el.closest('#modal');
}

const PARTS = ['top', 'tracks', 'players', 'actions', 'hand', 'turnctl', 'status', 'feed', 'odds', 'bot'];

export class Tutorial {
  constructor(app) {
    this.app = app;
    this.ui = new TutUI(app);
    this.ui.onEsc = () => this.escKey?.();
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch {}
    // no tutorial game to resume (the last one was finished, or there never was one): the tutorial starts over -- tips on or
    // off as the player left them (app.js loadSave reads the same save the same way)
    let resumable = false;
    try { const g = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); resumable = !!(g && !g.over); } catch {}
    if (!s || s.v !== VER || Q.has('new') || !resumable) s = { v: VER, sec: 'intro', seen: {}, off: !!(s && s.v === VER && s.off && !Q.has('new')), coach: 0 };
    // (Restart tutorial: ?tutorial&new -- the address goes back to /?tutorial, so a reload carries on instead of starting over)
    if (Q.has('new')) try { const u = new URL(location.href); u.searchParams.delete('new'); history.replaceState(null, '', u.href.replace('tutorial=', 'tutorial')); } catch {}
    this.st = s;
    this.busy = false;
    this.queue = [];
    document.body.classList.add('tutorial');
    if (!s.off && s.sec === 'intro') this.focus(PARTS);
    this.menu();
    this.timer = setInterval(() => this.poll(), 350);
  }
  save() { try { localStorage.setItem(STORE, JSON.stringify(this.st)); } catch {} }
  get on() { return !this.st.off; }

  // hide these parts of the HUD (the rest shows); tut.css
  focus(hide) { for (const p of PARTS) document.body.classList.toggle('tut-h-' + p, hide.includes(p)); }
  reveal(...parts) { for (const p of parts) document.body.classList.remove('tut-h-' + p); }

  // ---------------------------------------------------------------- App hooks
  holdSetup() { return this.on && this.st.sec === 'intro'; }
  // TFMBot's answer to a question the tutorial asked (worker {t:'hint'}): taken here, not shown by the App -- also one
  // that arrives after the tutorial stopped waiting (the App would apply a late setup answer to the dialog's picks)
  takeHint(m) {
    if (!this.hintOut) return false;
    this.hintOut--;
    const f = this.hintCb; this.hintCb = null; clearTimeout(this.hintT);
    f?.(m);
    return true;
  }
  // the worker drops a question while it is busy (TFMBot moving, another hint): asked once it is free
  askHint(cb) {
    this.hintCb = cb;
    clearTimeout(this.hintT);
    const t0 = performance.now();
    const send = () => {
      if (this.hintCb !== cb) return;
      if (this.app.botThinking && performance.now() - t0 < 30000) { setTimeout(send, 250); return; }
      this.hintOut = (this.hintOut || 0) + 1;
      this.app.worker.postMessage({ t: 'hint' });
      this.hintT = setTimeout(() => { if (this.hintCb === cb) { this.hintCb = null; cb(null); } }, 25000);
    };
    send();
  }
  leave() { location.href = location.pathname; }                         // the real game (your own save, untouched)
  // the tutorial from the very beginning: its own progress, save and feed cleared (shared.js: in the tutorial SAVE_KEY / FEED_KEY
  // are the tutorial's own -- your real game's save is never touched), the same deal again, the intro first
  restart() { try { for (const k of [STORE, SAVE_KEY, FEED_KEY]) localStorage.removeItem(k); } catch {} location.href = location.pathname + `?tutorial=${TUT_KIND || 'full'}&new`; }

  onView(prev, v, m) {
    if (!this.on) return;
    if (!prev || m.fresh) return this.begin(v);
    if (this.st.sec === 'opening' && v.pending.kind !== D.SETUP) this.openingDone();
    if (this.st.sec === 'game' || this.st.sec === 'done') this.detect(prev, v, m);
    // your first action: the action panel, the turn strip and the hand are there whatever the tips do (a tip only
    // ever explains them -- it never holds back a control the player needs)
    if (v.pending.kind === D.ACTION && v.pending.player === v.human) this.reveal('actions', 'turnctl', 'hand');
    this.pump();
  }
  begin(v) {
    // the curated texts were written for this deal: an engine release that deals something else is worth a look (the full tutorial only:
    // Colonies' own corporations change the deal of the same seed, and the basics one has the Beginner Corporation)
    const me = v.players[v.human];
    if (v.pending.kind === D.SETUP && (TUT_KIND || 'full') === 'full' && me?.dcorps?.length && me.dcorps.map((id) => this.app.db.name(id)).join() !== TUT_GAME.corps.join()) report('tutorial-deal', `seed ${TUT_GAME.seed} now deals ${me.dcorps.map((id) => this.app.db.name(id)).join(' / ')}`);
    // a restored tutorial game carries on where it was; a new one starts with the slides
    if (v.stage !== 0 || v.pending.kind !== D.SETUP) { if (this.st.sec === 'intro' || this.st.sec === 'opening') { this.st.sec = 'game'; this.save(); } }
    if (this.st.sec === 'intro') {
      const go = () => (boot.gone ? setTimeout(() => this.intro(), 700) : setTimeout(go, 300));
      go();
    } else if (this.st.sec === 'opening') this.focus(['actions', 'turnctl', 'odds', 'hand']);
    else this.focus([]);
    this.pump();
  }
  onSetupDraw(box) {
    if (!this.on || this.st.sec !== 'opening') return;
    if (!this.openingRun) { this.openingRun = true; setTimeout(() => this.opening(), 50); }
    if (this.setupCls) for (const c of ['tut-only-corp', 'tut-only-pre', 'tut-hold-foot']) box.classList.toggle(c, this.setupCls.includes(c));
    this.markRec(box);
  }
  // TFMBot's picks get a small "✨ TFMBot" tag in the setup dialog (only those of the section being explained; app.css .tut-rec)
  setRec(ids) { this.recIds = new Set(ids || []); this.markRec($('#modal .box')); }
  markRec(box) { if (box) for (const el of box.querySelectorAll('.cards > .card')) el.classList.toggle('tut-rec', !!this.recIds?.has(+el.dataset.id)); }
  setSetupCls(...cls) { this.setupCls = cls; const box = $('#modal .box'); if (box) for (const c of ['tut-only-corp', 'tut-only-pre', 'tut-hold-foot']) box.classList.toggle(c, cls.includes(c)); }

  poll() {
    if (!this.app.view) return;
    if (this.on && (this.st.sec === 'game' || this.st.sec === 'done')) this.detectDom();
    this.pump();
    this.release();
  }

  // ---------------------------------------------------------------- the note runner
  // one note: resolves 'next' | 'back' | 'skip' | 'off' | 'stale'
  showNote(n, o = {}) {
    return new Promise((resolve) => {
      let done = false, wt = 0;
      const fin = (r) => { if (done) return; done = true; clearInterval(wt); this.escKey = null; try { n.onLeave?.(r); } catch {} resolve(r); };
      try { n.onShow?.(); } catch {}
      const note = { ...n };
      this.curNote = n;
      if (o.skip && n.skip !== false) note.skip = { label: o.skip, fn: () => fin('skip') }; else delete note.skip;
      if (n.end !== false) note.end = { label: tt('ui.endTips'), fn: () => this.endTips(fin) }; else delete note.end;
      const handlers = { next: () => fin('next') };
      if (o.back && n.back !== false) handlers.back = () => fin('back');
      this.ui.show(note, handlers);
      if (this.st.sec === 'game' && n.title && n.body && !n.noLog) {
        const log = (this.st.log ||= []);
        if (!log.some((x) => x.t === n.title)) { log.push({ t: n.title, b: n.body }); if (log.length > 80) log.shift(); this.save(); }
      }
      this.escKey = () => { if (!n.wait) fin('next'); else this.ui.setVisible(false); };
      {
        wt = setInterval(() => {
          if (n.alive && !n.alive()) return fin('stale');
          // stepped aside for a dialog (tut_ui.js) while a tip about that dialog is waiting: that one first, this one later
          if (o.preempt && this.ui.away && this.queue.some((q) => q.mech.live && (() => { try { return q.mech.test(this.ctx(q.c.prev, this.app.view, q.c.m)); } catch { return false; } })())) return fin('preempt');
          if (n.wait && n.wait()) { clearInterval(wt); setTimeout(() => fin('next'), n.waitDelay ?? 450); }
        }, 150);
      }
    });
  }
  // notes in order with Back / Next; 'done' | 'skip' | 'off'
  async seq(notes, o = {}) {
    this.busy = true;
    const hist = [];
    let i = 0, res = 'done';
    try {
      while (i < notes.length) {
        if (!this.on) { res = 'off'; break; }
        if (o.alive && !o.alive()) { res = 'gone'; break; }
        const n = typeof notes[i] === 'function' ? notes[i]() : notes[i];
        if (!n) { i++; continue; }
        if (o.label && !n.label) n.label = typeof o.label === 'function' ? o.label(i, notes.length) : o.label;
        if (o.alive) { const a0 = n.alive; n.alive = () => o.alive() && (!a0 || a0()); }
        const r = await this.showNote(n, { back: hist.length > 0 && o.back !== false, skip: o.skip, preempt: o.preempt });
        if (r === 'back') { i = hist.pop(); continue; }
        if (r === 'skip' || r === 'off' || r === 'preempt') { res = r; break; }
        if (r === 'stale' && o.stopStale) { res = 'stale'; this.seqAt = i; break; }   // (the rest, later: pump)
        hist.push(i); i++;
      }
    } finally { this.busy = false; this.curNote = null; this.ui.hide(); setTimeout(() => this.release(), 0); }
    return res;
  }
  // "End tips": asked once, in the bubble
  endTips(fin) {
    this.ui.show({ title: tt('ui.endTitle'), body: tt('ui.endBody'), target: null, end: false, actions: [
      { label: esc(tt('ui.endKeep')), cls: 'ghost', fn: () => { this.ui.hide(); fin('stale'); } },
      { label: esc(tt('ui.endYes')), cls: 'primary', fn: () => { this.setOff(true); fin('off'); } },
    ] }, {});
  }
  setOff(off) {
    this.st.off = off; this.save();
    if (off) { this.queue = []; this.ui.hide(); this.focus([]); setTimeout(() => this.release(), 0); const box = $('#modal .box'); box?.classList.remove('tut-only-corp', 'tut-only-pre', 'tut-hold-foot'); this.setupCls = []; if (this.st.sec === 'intro') { this.st.sec = 'opening'; this.save(); this.app.setupDecision(); } }
    const cb = $('#set-tut'); if (cb) cb.checked = !off;
  }

  // ---------------------------------------------------------------- menu
  menu() {
    const nb = $('#btn-new');
    if (nb) nb.textContent = tt('playReal');
    const row = nb?.parentElement;
    if (row) {
      const rs = h('button', 'ghost', esc(tt('restart')));
      rs.onclick = () => this.restart();
      row.insertBefore(rs, nb);
    }
    // the tips shown so far, to read again (a panel like Help's)
    const tl = h('button', 'ghost', esc(tt('tipsSoFar')));
    tl.onclick = () => { $('#menu').classList.add('hidden'); this.tipsPanel(); };
    $('#menu-feedback')?.before(tl);
    const lab = h('label', '', `<input type="checkbox" id="set-tut"> <span>${esc(tt('menuTips'))}</span>`);
    $('#set-autoconf')?.closest('label')?.before(lab);
    const cb = $('#set-tut'); cb.checked = this.on;
    cb.onchange = () => {
      this.setOff(!cb.checked);
      if (!cb.checked) return;
      // back on: the opening tour restarts on the open setup dialog; in the game, the next mechanic that shows up is explained
      if (this.st.sec === 'opening' && this.app.view?.pending.kind === D.SETUP) { this.openingRun = false; this.app.setupDraw?.(); }
      if (this.st.sec === 'game') this.reveal(...PARTS);
      this.pump();
    };
  }

  tipsPanel() {
    let p = $('#tutlog');
    if (!p) { p = h('div', 'panel hidden'); p.id = 'tutlog'; $('#ui').appendChild(p); }
    const log = this.st.log || [];
    p.innerHTML = `<h3><span>${esc(tt('tipsSoFar'))}</span> <button class="x" type="button">✕</button></h3>`
      + (log.length ? log.slice().reverse().map((x) => `<details><summary>${x.t}</summary><div class="tut-body">${x.b}</div></details>`).join('') : `<p>${esc(tt('tipsNone'))}</p>`);
    p.querySelector('.x').onclick = () => p.classList.add('hidden');
    p.classList.remove('hidden');
  }

  // ---------------------------------------------------------------- intro
  async intro() {
    const app = this.app, me = () => `#players .pb[data-p="${app.view.human}"]`;
    const bot = () => `#players .pb:not([data-p="${app.view.human}"])`;
    const flat = !!app.board.flat;
    const notes = [
      { title: tt('intro.welcome.title'), body: tt('intro.welcome.body'), target: null, next: tt('ui.begin'), dim: true, place: 'low', wide: true },
      { title: tt('intro.planet.title'), body: tt(flat ? 'intro.planet.body2d' : 'intro.planet.body'), target: null, place: 'low' },
      { title: tt('intro.goal.title'), body: tt('intro.goal.body'), target: null, place: 'low', onShow: () => this.reveal('tracks') },
      { title: tt('intro.temp.title'), body: tt('intro.temp.body'), target: '#t-temp', onShow: () => this.reveal('tracks') },
      { title: tt('intro.oxy.title'), body: tt('intro.oxy.body'), target: '#t-oxy' },
      { title: tt('intro.ocean.title'), body: tt('intro.ocean.body'), target: '#t-ocean' },
      { title: tt('intro.gen.title'), body: tt('intro.gen.body'), target: '#top .gen', onShow: () => this.reveal('top') },
      { title: tt('intro.tr.title'), body: tt('intro.tr.body'), target: () => $(`${me()} .badge.tr`), onShow: () => { this.reveal('players'); document.body.classList.add('tut-h-bot'); } },
      { title: tt('intro.res.title'), body: tt('intro.res.body'), target: () => $(`${me()} .res`) },
      { title: tt('intro.vp.title'), body: tt('intro.vp.body'), target: () => $(`${me()} .badge.vp`) },
      { title: tt('intro.bot.title'), body: tt('intro.bot.body'), target: bot, onShow: () => this.reveal('bot', 'feed') },
      { title: tt('intro.go.title'), body: tt('intro.go.body'), target: null, next: tt('ui.letsGo'), place: 'low' },
    ];
    if (TUT_KIND === 'basics') notes[notes.length - 1] = { title: tt('intro.go.title'), body: tt('intro.goBasics.body'), target: null, next: tt('ui.letsGo'), place: 'low' };
    const r = await this.seq(notes, { skip: tt('ui.skipIntro'), label: (i, n) => tt('intro.label', { i: i + 1, n }) });
    if (r === 'off') return;
    // the essentials: no setup choices -- Beginner Corporation and all ten cards, answered here, then the game
    if (TUT_KIND === 'basics' && app.view?.pending.kind === D.SETUP) {
      const v = app.view, me = v.players[v.human];
      this.st.sec = 'game'; this.save();
      this.focus(['actions', 'turnctl', 'odds', 'hand']);
      app.worker.postMessage({ t: 'answer', a: 'setup', corp: me.dcorps[0], pre: [], buys: (me.dproj || []).slice(), at: v.moves });
      return;
    }
    this.st.sec = 'opening'; this.save();
    this.focus(['actions', 'turnctl', 'odds', 'hand']);
    app.setupDecision();
  }

  // ---------------------------------------------------------------- opening (the setup dialog)
  cardSel(id) { return `#modal .box .cards > .card[data-id="${id}"]`; }
  // cards with their "✨ TFMBot" tags above them (app.css .tut-rec): a bubble pointing at them keeps off the tags
  withTags(target) { return () => { const r = rectOf(typeof target === 'function' ? target() : target, this.app); return r ? new DOMRect(r.left, r.top - 23, r.width, r.height + 23) : null; }; }
  inCard(id, sel) { return () => $(`${this.cardSel(id)} ${sel}`); }
  scrollTo(id) {
    const el = $(this.cardSel(id));
    if (el) el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }
  async opening() {
    const app = this.app, v = app.view, me = v.players[v.human], db = app.db;
    // TFMBot's own picks for this deal, asked up front (the setup net answers at once)
    this.rec = undefined;
    this.askHint((m) => { this.rec = m?.think?.setup || null; });
    this.setSetupCls('tut-only-corp', 'tut-hold-foot');
    const st = () => app.setupSt;
    const [c0, c1] = me.dcorps;
    const inSetup = () => this.app.view?.pending.kind === D.SETUP && this.st.sec === 'opening';

    // --- corporations
    const corpNotes = (id, other, firstCorp) => {
      const c = db.get(id), f = facts(c), N = [];
      const name = esc(cardName(c));
      N.push({ title: name, body: `<p>${tHas('tut.story.' + c.name) ? tt('story.' + c.name) : tt('story.generic', { corp: name })}</p>`, target: this.cardSel(id), place: 'bottom', onShow: () => this.scrollTo(id), pad: 4 });
      N.push({ title: tt('op.mc.title'), body: tt('op.mc.body', { n: c.mc0, corp: name, x: amt(0, c.mc0) }), target: this.inCard(id, '.fxi.mc0'), avoid: this.cardSel(id), place: 'bottom', pad: 4 });
      const tagd = f.tags.map((g) => (tHas('tut.tagd.' + g) ? `<p>${tagIcon(g)} ${tt('tagd.' + g)}</p>` : '')).join('');
      if (f.tags.length) N.push({ title: tt(firstCorp ? 'op.tags.title' : 'op.tags.title2'), body: tt(firstCorp ? 'op.tags.body' : 'op.tags.body2', { list: tj(f.tags.map((g) => `${tagIcon(g)} <b>${esc(tagName(g))}</b>`)), corp: name }) + tagd, target: this.inCard(id, '.ctags'), avoid: this.cardSel(id), place: 'bottom', pad: 4 });
      if (f.prod.length) N.push({ title: tt('op.prod.title'), body: tt(firstCorp ? 'op.prod.body' : 'op.prod.body2', { list: tj(f.prod.map(([r, n]) => prodAmt(r, n) + ' ' + esc(t('res.' + r)))) }) + f.prod.map(([r]) => (tHas('tut.resd.' + r) ? `<p>${tt('resd.' + r)}</p>` : '')).join(''), target: this.inCard(id, '.prodbox'), avoid: this.cardSel(id), place: 'bottom', pad: 4 });
      const stock = f.stock.filter(([r]) => r !== 0);
      if (stock.length) N.push({ title: tt('op.stock.title'), body: tt('op.stock.body', { list: tj(stock.map(([r, n]) => amt(r, n))) }), target: () => [...document.querySelectorAll(`${this.cardSel(id)} .icons .fxi`)], avoid: this.cardSel(id), place: 'bottom', pad: 4 });
      for (const k of [...f.effects.map((x) => ['effect', x]), ...f.actions.map((x) => ['action', x])]) {
        const fxEl = () => [...document.querySelectorAll(`${this.cardSel(id)} .fx`)];
        const extra = tHas('tut.op.fx.' + c.name) ? `<p>${tt('op.fx.' + c.name)}</p>` : '';
        N.push({ title: tt(k[0] === 'effect' ? 'op.effect.title' : 'op.action.title'), body: tt(k[0] === 'effect' ? 'op.effect.body' : 'op.action.body', { text: esc(k[1]) }) + extra, target: fxEl, avoid: this.cardSel(id), place: 'bottom', pad: 4 });
      }
      return N;
    };
    // TFMBot's choice and its reasons (read), then a small note while the player picks (the cards stay free to tap)
    const corpRec = () => {
      const rc = this.rec?.corp;
      if (rc == null || !me.dcorps.includes(rc)) return null;
      const why = corpReasons(rc, me.dcorps.find((x) => x !== rc), me, db);
      this.setRec([rc]);
      return { title: tt('op.corpRec.title'), body: `<p>${tt('op.corpPick.rec', { corp: `<b>${esc(db.lname(rc))}</b>` })}</p>${why.length ? `<div class="tut-why">${why.map((x) => `<p>${x}</p>`).join('')}</div>` : ''}`,
        target: this.cardSel(rc), avoid: this.withTags(this.cardSel(rc)), place: 'bottom', pad: 4, noRing: true };   // (no ring: a ringed card reads as selected -- the ✨ tag marks it)
    };
    const pickCorp = () => ({ title: tt('op.corpPick.title'), body: `<p>${tt('op.corpPick.body')}</p>`, cls: 'compact', target: this.withTags(() => [...document.querySelectorAll('#modal .box .cards.s-corp > .card')]), place: 'top', pad: 2,   // (the ring round the cards and their ✨ tags, not across them)
      wait: () => st()?.corp != null, waitText: tt('op.corpPick.wait'), noNext: true });
    let r = await this.seq([
      { title: tt('op.corp.title'), body: tt('op.corp.body'), target: () => [...document.querySelectorAll('#modal .box .cards.s-corp > .card')], pad: 6 },
      ...corpNotes(c0, c1, true), ...corpNotes(c1, c0, false),
      () => (this.rec === undefined ? { title: tt('op.thinking'), body: '', target: null, wait: () => this.rec !== undefined, noNext: true, back: false, waitDelay: 0 } : null),
      corpRec, pickCorp,
    ], { skip: tt('ui.skipOpening'), label: tt('op.corpLabel'), alive: inSetup });
    if (r !== 'done') return this.openingSkipped(r);

    // --- preludes
    this.setSetupCls('tut-only-pre', 'tut-hold-foot');
    // each prelude; before it, the icons it shows for the first time (a production box, a global parameter, a tile, a
    // one-time gain or cost) pointed at on the card itself
    const seenIcon = new Set(), preNotes = [];
    const icons = (id, kind) => () => [...document.querySelectorAll(`${this.cardSel(id)} .icons .fxi`)].filter((e) => (kind === 'glob' ? e.classList.contains('glob') : kind === 'tile' ? !!e.querySelector('img.hex') : !e.classList.contains('glob') && !e.classList.contains('tr') && !e.querySelector('img.hex') && (kind === 'pay') === e.textContent.trim().startsWith('-')));
    const anat = (id, kind, title, body) => { if (seenIcon.has(kind)) return; seenIcon.add(kind); preNotes.push({ title: tt(title), body, target: kind === 'prod' ? this.inCard(id, '.prodbox') : icons(id, kind), avoid: this.cardSel(id), place: 'top', pad: 4, onShow: () => this.scrollTo(id) }); };
    me.dpre.forEach((id) => {
      const c = db.get(id), f = facts(c), name = esc(cardName(c));
      if (f.prod.length) anat(id, 'prod', 'op.panat.prod.title', tt('op.panat.prod.body', { list: tj(f.prod.map(([r, n]) => prodAmt(r, n) + ' ' + esc(t('tut.resp.' + r)))) }));
      if (f.temp || f.oxy) anat(id, 'glob', 'op.panat.glob.title', tt('op.panat.glob.body', { what: tj([f.temp ? tt('fx.temp', { n: f.temp }) : '', f.oxy ? tt('fx.oxy', { n: f.oxy }) : ''].filter(Boolean)), n: (f.temp || 0) + (f.oxy || 0) }));
      if (f.ocean || f.city || f.greenery) anat(id, 'tile', 'op.panat.tile.title', tt('op.panat.tile.body', { what: tt(f.ocean ? 'fx.ocean' : f.city ? 'fx.city' : 'fx.greenery', { n: f.ocean || 1 }) }));
      const gain = f.stock.filter(([, n]) => n > 0), pay = f.stock.filter(([, n]) => n < 0);
      if (gain.length) anat(id, 'gain', 'op.panat.gain.title', tt('op.panat.gain.body', { list: tj(gain.map(([r, n]) => amt(r, n))) }));
      if (pay.length) anat(id, 'pay', 'op.panat.pay.title', tt('op.panat.pay.body', { list: tj(pay.map(([r, n]) => amt(r, -n))) }));
      preNotes.push(() => {
        const fx = effectPhrases(f), note = tHas('tut.pre.' + c.name) ? `<p>${tt('pre.' + c.name)}</p>` : '';
        const tags = f.tags.length ? ` ${tt('op.preTags', { list: tj(f.tags.map((g) => `${tagIcon(g)} ${esc(tagName(g))}`)) })}` : '';
        return { title: name, body: `<p>${tt('op.preDoes', { list: tj(fx) })}${tags}</p>${note}`, target: this.cardSel(id), place: 'top', onShow: () => this.scrollTo(id), pad: 4 };
      });
    });
    const preRec = () => {
      const rp = (this.rec?.pre || []).filter((x) => me.dpre.includes(x));
      if (rp.length !== 2) return null;
      const why = rp.map((x) => preludeReasons(x, db)).filter(Boolean);
      this.setRec(rp);
      return { title: tt('op.preRec.title'), body: `<p>${tt('op.prePick.rec', { a: `<b>${esc(db.lname(rp[0]))}</b>`, b: `<b>${esc(db.lname(rp[1]))}</b>` })}</p>${why.length ? `<div class="tut-why">${why.map((x) => `<p>${x}</p>`).join('')}</div>` : ''}`,
        target: () => rp.map((x) => $(this.cardSel(x))).filter(Boolean), avoid: this.withTags(() => rp.map((x) => $(this.cardSel(x))).filter(Boolean)), place: 'top', pad: 4, noRing: true };
    };
    const pickPre = () => ({ title: tt('op.prePick.title'), body: `<p>${tt('op.prePick.body')}</p>`, cls: 'compact', target: this.withTags(() => [...document.querySelectorAll('#modal .box .cards.s-pre > .card')]), place: 'top', pad: 2,   // (the ring round the cards and their ✨ tags, not across them)
      wait: () => st()?.pre?.size === 2, waitText: tt('op.prePick.wait'), noNext: true });
    r = await this.seq([
      { title: tt('op.pre.title'), body: tt('op.pre.body'), target: () => [...document.querySelectorAll('#modal .box .cards.s-pre > .card')], pad: 6, onShow: () => $('#modal .box .sect.s-pre')?.scrollIntoView({ block: 'start', behavior: 'smooth' }) },
      ...preNotes, preRec, pickPre,
    ], { skip: tt('ui.skipOpening'), label: tt('op.preLabel'), alive: inSetup });
    if (r !== 'done') return this.openingSkipped(r);

    // --- project cards
    this.setSetupCls('tut-hold-foot');
    r = await this.seq([
      { title: tt('op.proj.title'), body: tt('op.proj.body'), target: () => [...document.querySelectorAll('#modal .box .cards.s-proj > .card')], pad: 6, onShow: () => $('#modal .box .sect.s-proj')?.scrollIntoView({ block: 'start', behavior: 'smooth' }) },
    ], { skip: tt('ui.skipOpening'), label: tt('op.projLabel'), alive: inSetup });
    if (r !== 'done') return this.openingSkipped(r);
    // the cards one by one; the first card of each kind also shows its anatomy (cost, tags, requirement, VP...)
    const seenKind = new Set();
    const tour = [];
    me.dproj.forEach((id, i) => {
      const c = db.get(id), f = facts(c);
      const anat = [];
      if (!seenKind.has('cost')) { seenKind.add('cost'); anat.push({ title: tt('op.anat.cost.title'), body: tt('op.anat.cost.body', { n: c.cost }), target: this.inCard(id, '.cost'), avoid: this.cardSel(id), place: 'bottom', pad: 4, onShow: () => this.scrollTo(id) }); }
      if (f.tags.length && !seenKind.has('tags')) { seenKind.add('tags'); anat.push({ title: tt('op.anat.tags.title'), body: tt('op.anat.tags.body', { list: tj(f.tags.map((g) => `${tagIcon(g)} <b>${esc(tagName(g))}</b>`)) }) + f.tags.map((g) => (tHas('tut.tagd.' + g) ? `<p>${tagIcon(g)} ${tt('tagd.' + g)}</p>` : '')).join(''), target: this.inCard(id, '.ctags'), avoid: this.cardSel(id), place: 'bottom', pad: 4 }); }
      if (f.req.length && !seenKind.has('req')) { seenKind.add('req'); anat.push({ title: tt('op.anat.req.title'), body: tt('op.anat.req.body'), target: this.inCard(id, '.reqs'), avoid: this.cardSel(id), place: 'bottom', pad: 4, onShow: () => this.scrollTo(id) }); }
      if (f.vp > 0 && !seenKind.has('vp')) { seenKind.add('vp'); anat.push({ title: tt('op.anat.vp.title'), body: tt('op.anat.vp.body', { n: f.vp }), target: this.inCard(id, '.vp'), avoid: this.cardSel(id), place: 'bottom', pad: 4, onShow: () => this.scrollTo(id) }); }
      const kind = ['', 'green', 'blue', 'red'][c.type];
      // (a red card: its title and its event tag, which the text names)
      if (kind && !seenKind.has(kind)) { seenKind.add(kind); anat.push({ title: tt('op.anat.' + kind + '.title'), body: tt('op.anat.' + kind + '.body', { icon: tagIcon('event') }), target: kind === 'red' ? [this.inCard(id, '.title'), this.inCard(id, '.ctags img[alt="event"]')] : this.inCard(id, '.title'), avoid: this.cardSel(id), place: 'bottom', pad: 4, onShow: () => this.scrollTo(id) }); }
      tour.push(...anat);
      tour.push(() => {
        const note = cardNote(c);
        return { title: `${esc(cardName(c))} <small class="tut-type">· ${esc(typeWords(c.type))}</small>`, body: describeCard(c, app.view) + (note ? `<div class="tut-why"><p>${note}</p></div>` : ''),
          target: this.cardSel(id), place: 'bottom', onShow: () => this.scrollTo(id), pad: 4, label: tt('op.cardLabel', { i: i + 1, n: me.dproj.length }) };
      });
    });
    r = await this.seq(tour, { skip: tt('ui.skipCards'), label: tt('op.projLabel'), alive: inSetup });
    if (r === 'off') return this.openingSkipped(r);
    // what TFMBot would buy, and why; then the player picks
    const pickBuy = () => {
      const rb = (this.rec?.buys || []).filter((x) => me.dproj.includes(x));
      const skipped = me.dproj.filter((x) => !rb.includes(x));
      const reasons = rb.slice(0, 3).map((x) => `<b>${esc(db.lname(x))}</b>: ${cardReasons(db.get(x), app.view, db, 1)[0]}`);
      const skips = skipped.slice(0, 3).map((x) => `<b>${esc(db.lname(x))}</b>: ${skipReason(x, app.view, db)}`);
      if (!this.rec) return null;
      this.setRec(rb);
      return { title: tt('op.buyRec.title'), wide: true,
        body: `<p>${tt('op.buyPick.rec', { n: rb.length, list: tj(rb.map((x) => esc(db.lname(x)))) })}</p><div class="tut-why"><p>${tt('op.buyPick.whyBuy')}</p><ul>${reasons.map((x) => `<li>${x}</li>`).join('')}</ul>${skips.length ? `<p>${tt('op.buyPick.whySkip')}</p><ul>${skips.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}</div>`,
        target: () => [...document.querySelectorAll('#modal .box .cards.s-proj > .card.tut-rec')], avoid: this.withTags(() => [...document.querySelectorAll('#modal .box .cards.s-proj > .card.tut-rec')]), place: 'top', pad: 6, noRing: true };
    };
    const pickBuyNow = () => ({ title: tt('op.buyPick.title'), body: tt('op.buyPick.body'), cls: 'compact', target: () => $('#modal .box .foot .info'), place: 'top', pad: 4, next: tt('op.buyPick.done') });
    const money = () => {
      const s = st(), c = s?.corp != null ? db.get(s.corp) : null;
      if (!c) return null;
      const pmc = [...(s.pre || [])].reduce((n, id) => n + (db.get(id).imc || 0), 0), left = c.mc0 + pmc - s.buy.size * 3;
      return { title: tt('op.money.title'), body: tt(left < 0 ? 'op.money.short' : 'op.money.body', { mc: c.mc0, corp: esc(cardName(c)), n: s.buy.size, spent: s.buy.size * 3, left, pre: pmc ? tt('op.money.pre', { n: pmc > 0 ? '+' + pmc : '−' + Math.abs(pmc) }) : '' }),
        target: () => $('#modal .box .foot .info'), pad: 4, onShow: () => this.setSetupCls() };
    };
    r = await this.seq([
      () => (this.rec === undefined ? { title: tt('op.thinking'), body: '', target: null, wait: () => this.rec !== undefined, noNext: true, back: false, waitDelay: 0 } : null),
      pickBuy, pickBuyNow, money,
      { title: tt('op.confirm.title'), body: tt('op.confirm.body'), target: () => [...document.querySelectorAll('#modal .box .foot button.primary')].pop(), pad: 4, onShow: () => this.setSetupCls(), wait: () => this.app.view?.pending.kind !== D.SETUP || this.st.sec !== 'opening', noNext: true, waitText: tt('op.confirm.wait') },
    ], { label: tt('op.projLabel'), alive: () => inSetup() || this.st.sec === 'game' });
    if (r === 'off') return this.openingSkipped(r);
  }
  // the rest of the opening skipped: the whole dialog, one note on what to do
  async openingSkipped(r) {
    this.setSetupCls();
    if (r === 'off' || r === 'gone' || this.st.sec !== 'opening') return;
    await this.seq([{ title: tt('op.skipped.title'), body: tt('op.skipped.body'), target: () => [...document.querySelectorAll('#modal .box .foot button')].find((b) => /✨/.test(b.textContent)) || null, pad: 4,
      wait: () => this.app.view?.pending.kind !== D.SETUP, noNext: true, waitText: tt('op.confirm.wait') }]);
  }
  openingDone() {
    if (this.st.sec !== 'opening') return;
    this.st.sec = 'game'; this.save();
    this.setSetupCls(); this.recIds = null;
    this.focus(['actions', 'odds']);           // the action panel waits for the first turn's explanation
  }

  // ---------------------------------------------------------------- the game: mechanics, once each
  ctx(prev, v, m) {
    const app = this.app, me = v.players[v.human], pm = prev ? prev.players[v.human] : null;
    return { app, prev, v, m, me, pm, db: app.db, human: v.human, mine: (pid) => pid === v.human, tut: this,
      dec: v.pending.player === v.human && !app.awaitingConfirm ? v.pending.kind : -1 };
  }
  // A tip about something that HAPPENED (a move, the tiles it placed, a parameter it raised...) belongs to that move
  // (q.at = view.moves): it shows while that move is the one on screen, and the game waits for it -- App.pump asks
  // holdsViews() before presenting the next view, release() lets it go on once the tips are dismissed. One that can't
  // show at that moment (your own tip is up, a dialog covers its target, past the pace) is DROPPED, not seen: it fires
  // on the mechanic's next occurrence (owner: tips must never point at a later move). Tips about YOUR decision (live)
  // never hold the game: they show while the decision stands and close once it is gone.
  detect(prev, v, m) {
    const c = this.ctx(prev, v, m);
    if (v.pending.kind === D.OVER) this.queue = this.queue.filter((q) => q.id === 'gameOver');   // (the game is over: only the score is news)
    this.queue = this.queue.filter((q) => q.mech.live || q.at === v.moves);   // (an earlier move's tips that never showed: dropped)
    for (const mech of MECHS) {
      if (this.st.seen[mech.id] || mech.dom || !mech.test) continue;
      if (this.queue.some((q) => q.id === mech.id)) continue;
      let hit = false;
      try { hit = mech.test(c); } catch (e) { console.warn('tutorial', mech.id, e); }
      if (hit) this.queue.push({ id: mech.id, mech, c, at: v.moves, prio: mech.prio || 0 });
    }
  }
  detectDom() {
    const v = this.app.view;
    const c = this.ctx(this.lastView || v, v, {});
    for (const mech of MECHS) {
      if (!mech.dom || this.st.seen[mech.id] || this.queue.some((q) => q.id === mech.id)) continue;
      let hit = false;
      try { hit = mech.test(c); } catch (e) { console.warn('tutorial', mech.id, e); }
      if (hit) this.queue.push({ id: mech.id, mech, c, at: v.moves, prio: mech.prio || 0 });
    }
  }
  // the game waits (App.pump): a tip about the move on screen is up, or about to be
  holdsViews() {
    if (!this.on || (this.st.sec !== 'game' && this.st.sec !== 'done') || !boot.gone) return false;
    if (this.syncUp) return true;
    // (your decision's tip is up and still about something: the move's own tips can't show now -- dropped, the game goes on)
    if (this.busy && this.curNote && (!this.curNote.alive || this.curNote.alive())) return false;
    const at = this.app.view?.moves;
    return this.queue.some((q) => this.aboutMove(q) && q.at === at);
  }
  // a tip about a move (what happened) -- not about your decision (live ones, and TFMBot's suggestion)
  aboutMove(q) { return !q.mech.live && !q.mech.decision; }
  release() { if (this.app.queue?.length && !this.app.presenting && !this.holdsViews()) this.app.pump(); }
  async pump() {
    if (this.busy || !this.on || !this.queue.length || !boot.gone || this.pumping) return;
    if (this.st.sec !== 'game' && this.st.sec !== 'done') return;
    if (this.app.presenting && this.queue.every((q) => !q.mech.now)) return;      // (a move still being presented: wait)
    const at = this.app.view?.moves;
    this.queue = this.queue.filter((q) => q.mech.live || q.at === at);
    // the move's own tips wait for its fly-bys to land (they explain what landed) -- at most a few seconds
    if (this.queue.some((q) => this.aboutMove(q)) && this.app.flyN > 0) {
      this.flyWait ||= performance.now();
      if (performance.now() - this.flyWait < 6000) return;
    }
    this.flyWait = 0;
    // a note about the board (a hex) can't show under a dialog; the move's own tips go first (then the decision's), the
    // most important first; and a pace: at most 6 tips per position (the move's other tips are then dropped, your
    // decision's wait for your next move)
    const dialogUp = !$('#modal').classList.contains('hidden') && !$('#modal').classList.contains('peek');
    if (this.budget?.at !== at) this.budget = { at, n: 0 };
    const paced = (q) => this.budget.n < 6 || q.prio >= 60 || q.mech.free;
    const drop = (q) => { const i = this.queue.indexOf(q); if (i >= 0) this.queue.splice(i, 1); };
    for (const q of this.queue.filter((x) => this.aboutMove(x) && ((x.mech.board && dialogUp) || !paced(x)))) drop(q);
    const ready = this.queue.filter((q) => !(q.mech.board && dialogUp) && paced(q));
    if (!ready.length) return;
    this.pumping = true;
    let sync = false;
    try {
      ready.sort((a, b) => (this.aboutMove(a) ? 0 : 1) - (this.aboutMove(b) ? 0 : 1) || b.prio - a.prio);
      // the first that still applies: (a note about something that happened speaks of the view it happened in; a note
      // about the decision in front of you, of the view now -- still there? a note about a choice already made is dropped,
      // and can come back the next time it applies; your turn's tips resumed later wait for your turn)
      let q = null, c = null, notes = [], still = null;
      for (const cand of ready) {
        const cNow = () => this.ctx(cand.c.prev, this.app.view, cand.c.m);
        const st = () => { try { return !!cand.mech.test(cNow()); } catch { return false; } };
        if (this.st.seen[cand.id] && !cand.mech.repeat && !cand.resume) { drop(cand); continue; }
        if (cand.mech.live && !st()) { if (!cand.resume) drop(cand); continue; }
        const cc = cand.mech.live ? cNow() : cand.c;
        if (cand.mech.valid && !cand.mech.valid(cc)) { drop(cand); continue; }
        let ns = [];
        try { ns = cand.mech.notes(cc, this) || []; } catch (e) { console.warn('tutorial', cand.id, e); }
        if (cand.from) ns = ns.slice(cand.from);
        if (!ns.length) { drop(cand); continue; }
        // what it points at is under a dialog (a phone's full-screen draft over your resources): not now -- dropped
        if (this.aboutMove(cand) && dialogUp && typeof ns[0] !== 'function' && !inDialog(ns[0].target)) { drop(cand); continue; }
        q = cand; c = cc; notes = ns; still = st; break;
      }
      if (!q) return;
      drop(q);
      if (q.mech.live && !q.mech.stay) notes = notes.map((n) => (typeof n === 'function' ? () => { const x = n(); if (x) { const a0 = x.alive; x.alive = () => still() && (!a0 || a0()); } return x; } : { ...n, alive: n.alive ? () => still() && n.alive() : still }));
      // the move's tips: only while it is the move on screen (the game is held meanwhile)
      if (!q.mech.live) {
        const mine = () => this.app.view?.moves === q.at;
        notes = notes.map((n) => (typeof n === 'function' ? () => { const x = n(); if (x) { const a0 = x.alive; x.alive = () => mine() && (!a0 || a0()); } return x; } : { ...n, alive: n.alive ? () => mine() && n.alive() : mine }));
        sync = this.syncUp = this.aboutMove(q);
      }
      if (!q.mech.repeat) { this.st.seen[q.id] = 1; this.save(); }
      if (!q.mech.free) this.budget.n += notes.length;   // (free: TFMBot's suggestion at your turn never waits behind the tips)
      try { q.mech.onStart?.(c, this); } catch {}
      const r = await this.seq(notes, { label: q.mech.label ? tt(q.mech.label) : tt('game.label'), skip: notes.length > 1 ? tt('ui.skipTopic') : null, preempt: !q.mech.live, stopStale: !!q.mech.turnOnly });
      // stepped aside for a dialog that has a tip of its own: dropped (next occurrence)
      if (r === 'preempt') { delete this.st.seen[q.id]; this.save(); }
      // your turn's tips, interrupted by the end of your turn: the rest at your next action turn (never in the draft)
      if (r === 'stale' && q.mech.turnOnly) this.queue.push({ ...q, from: (q.from || 0) + (this.seqAt || 0), resume: true });
    } finally {
      this.pumping = false;
      if (sync) this.syncUp = false;
      setTimeout(() => { this.pump(); this.release(); }, 300);
    }
  }
  // the end of a generation (anim.js: once the move that ended it -- the last pass -- has landed, before the production
  // phase plays out): explained once, the game held until Next
  async genHold(a, b) {
    if (!this.on || this.st.seen.production || (this.st.sec !== 'game' && this.st.sec !== 'done') || a.stage !== 2 || !boot.gone) return;
    for (let i = 0; i < 20 && this.busy; i++) await new Promise((r) => setTimeout(r, 150));   // (your last tip closing)
    if (this.busy || !this.on) return;
    this.st.seen.production = 1; this.save();
    const me = `#players .pb[data-p="${b.human}"]`;
    this.queue = this.queue.filter((q) => q.mech.live);
    await this.seq([
      { title: tt('m.prod.title', { n: a.gen }), body: tt('m.prod.body', { n: a.gen }), target: () => $(`${me} .res`) },
      { title: tt('m.gen.title', { n: b.gen }), body: tt('m.gen.body'), target: '#top .gen' },
    ], { label: tt('game.label'), skip: tt('ui.skipTopic') });
  }

  // ---------------------------------------------------------------- TFMBot's suggestions, explained
  // where a legal action is on screen (the hand card, the standard project / milestone button, the turn's chips)
  actionTarget(a) {
    const vis = (sel) => () => [...document.querySelectorAll(sel)].find((e) => rectOf(e, this.app)) || null;   // (on screen: not in the closed phone drawer)
    switch (a.k) {
      case 0: return vis(`#hand .card[data-id="${a.card}"]`);
      case 1: return { any: [vis(`#turnsp [data-k="sp:${a.sp}"]`), vis(`#sps [data-k="sp:${a.sp}"]`), vis(`#sppick [data-sp="${a.sp}"]`), vis('#turnsp .spmenu')] };   // (phones: the Standard projects chip, or its open picker)
      case 2: return { any: [vis(`[data-k="ms:${a.ma}"]`), vis('#turnsp .drawerlink')] };
      case 3: return { any: [vis(`[data-k="aw:${a.ma}"]`), vis('#turnsp .drawerlink')] };
      case 4: return vis(`[data-k="blue:${a.card}"]`);
      case 5: return vis('[data-k="plants"]');
      case 6: return vis('[data-k="heat"]');
      case 7: return vis('[data-k="pass"]');
      case 8: return vis('[data-k="end"]');
      default: return null;
    }
  }
  // your move, early in the game: TFMBot's suggestion on request (asked, then pointed at and explained)
  coachNote(c) {
    const app = this.app, at = c.v.moves;
    this.sugg = null;
    // the very first time, TFMBot's suggestion comes unasked (a newcomer's first turn: where to even start?)
    const first = !(this.st.coach > 0);
    const ask = (done) => this.askHint((m) => { const a = m && m.idx >= 0 && app.legal?.[m.idx]; this.sugg = a ? { a, at, think: m.think } : false; done?.(); });
    if (first) ask();
    return [
      first ? { noLog: true, title: tt('m.coach.title'), body: tt('m.coach.asking'), target: { any: ['#turnbox', '#tstat', '#status'] }, wait: () => this.sugg !== null, waitDelay: 0, waitText: tt('m.coach.thinking'), noNext: true, back: false,
        alive: () => app.view?.moves === at && !app.flow } :
      { noLog: true, title: tt('m.coach.title'), body: tt('m.coach.body'), target: { any: ['#turnbox', '#tstat', '#status'] }, next: tt('m.coach.self'),
        alive: () => app.view?.moves === at && !app.flow,
        actions: [{ label: esc(tt('m.coach.ask')), cls: 'ghost', fn: (btn, hd) => {
          btn.disabled = true; btn.textContent = tt('m.coach.thinking');
          ask(() => { if (app.view?.moves === at) hd.next(); });
        } }] },
      () => {
        const s = this.sugg;
        if (!s || app.view?.moves !== s.at) return null;
        const why = actionReasons(s.a, app.view, app.db, app.legal).filter(Boolean);
        // a close call (its search split between two moves): said, modestly -- the runner-up is one of YOUR options
        const top = s.think?.top || [], alt = top[1] && top[0] && top[1].visits >= 0.6 * top[0].visits && JSON.stringify(top[1].act) !== JSON.stringify(top[0].act) ? actionWords(top[1].act, app.view, app.db) : '';
        if (alt) why.push(`<span class="tut-dim">${tt('m.sugg.close', { alt: `<b>${alt}</b>` })}</span>`);
        return { noLog: true, title: tt('m.sugg.title'), body: `<p>${tt('m.sugg.rec', { act: `<b>${actionWords(s.a, app.view, app.db)}</b>` })}</p>${why.length ? `<div class="tut-why">${why.map((x) => `<p>${x}</p>`).join('')}</div>` : ''}<p class="tut-dim">${tt('m.sugg.yours')}</p>`,
          target: this.actionTarget(s.a), alive: () => app.view?.moves === s.at, next: tt('ui.gotIt') };
      },
    ];
  }
  // the draft / research: TFMBot's pick on request, pointed at in the dialog with its reasons (research: the cards it
  // would buy -- maybe none)
  pickNote(c, kind = 'draft') {
    const app = this.app, at = c.v.moves, buy = kind === 'research';
    this.sugg = null;
    return [
      { noLog: true, title: tt('m.pick.title'), body: tt(buy ? 'm.pick.bodyBuy' : 'm.pick.body'), cls: 'compact', target: () => $('#modal .box .cards'), place: 'top', next: tt('m.coach.self'), alive: () => app.view?.moves === at,
        actions: [{ label: esc(tt(buy ? 'm.pick.askBuy' : 'm.pick.ask')), cls: 'ghost', fn: (btn, hd) => {
          btn.disabled = true; btn.textContent = tt('m.coach.thinking');
          this.askHint((m) => { const p = m?.think?.pick; this.sugg = p ? { pick: p, at } : null; if (app.view?.moves === at) hd.next(); });
        } }] },
      () => {
        const s = this.sugg;
        if (!s || app.view?.moves !== s.at) return null;
        const ids = s.pick.filter((id) => (app.view.pending.cards || []).includes(id));
        const sel = (id) => $(`#modal .box .cards > .card[data-id="${id}"]`);
        if (!ids.length) return { noLog: true, title: tt('m.sugg.title'), body: `<p>${tt('m.pick.none')}</p><p class="tut-dim">${tt('m.sugg.yours')}</p>`, target: () => $('#modal .box .cards'), place: 'top', alive: () => app.view?.moves === s.at, next: tt('ui.gotIt') };
        const why = buy ? ids.slice(0, 3).map((id) => `<p><b>${esc(app.db.lname(id))}</b>: ${cardReasons(app.db.get(id), app.view, app.db, 1)[0]}</p>`) : cardReasons(app.db.get(ids[0]), app.view, app.db, 2).map((x) => `<p>${x}</p>`);
        const rec = buy ? tt('m.pick.recBuy', { n: ids.length, list: tj(ids.map((id) => `<b>${esc(app.db.lname(id))}</b>`)) }) : tt('m.pick.rec', { card: `<b>${esc(app.db.lname(ids[0]))}</b>` });
        // (marked with the small ✨ TFMBot tag, not a ring: a ringed card reads as selected -- as in the setup dialog)
        const recEls = () => (buy ? ids : ids.slice(0, 1)).map(sel).filter(Boolean);
        const mark = (on) => { for (const e of document.querySelectorAll('#modal .box .cards > .card.tut-rec')) e.classList.remove('tut-rec'); if (on) for (const e of recEls()) e.classList.add('tut-rec'); };
        return { noLog: true, title: tt('m.sugg.title'), body: `<p>${rec}</p><div class="tut-why">${why.join('')}</div><p class="tut-dim">${tt('m.sugg.yours')}</p>`,
          target: recEls, avoid: this.withTags(recEls), noRing: true, onShow: () => mark(true), onLeave: () => mark(false), place: 'top', alive: () => app.view?.moves === s.at, next: tt('ui.gotIt') };
      },
    ];
  }
  // the final score, row by row
  scoreNotes(c) {
    const v = c.v, row = (r) => () => $(`#modal td[data-r="${r}"]`)?.parentElement;
    const win = v.winner === v.human;
    return [
      { title: tt(win ? 'm.over.win' : 'm.over.lose'), body: tt('m.over.body'), target: () => $('#modal table') },
      { title: tt('m.over.tr.title'), body: tt('m.over.tr.body'), target: row('tr') },
      { title: tt('m.over.cards.title'), body: tt('m.over.cards.body'), target: row('cards') },
      { title: tt('m.over.tiles.title'), body: tt('m.over.tiles.body'), target: [row('green'), row('city')] },
      { title: tt('m.over.ma.title'), body: tt('m.over.ma.body'), target: [row('ms'), row('aw')] },
      { title: tt('m.over.end.title'), body: tt('m.over.end.body'), target: null, next: tt('ui.close'),
        actions: [{ label: esc(tt('again')), cls: 'ghost', fn: () => this.restart() }, { label: esc(tt('playReal')), cls: 'primary', fn: () => this.leave() }] },
    ];
  }
}
