// replay_annot.js -- "Annotate" in the replay bar: TFMBot reviews every decision the player made in the game
// (server: /api/replay/<id>/annot -> tools/annot_job.mjs; computed once per replay and kept with it, never again) and
// the decisions furthest from its own choice, in win chance, are marked on the timeline: the first 5, then the next 5
// on each press, 20 at most -- all at once when there are fewer than 20. A move TFMBot preferred that the player made
// later in the same generation is not marked (only the order differed: tools/annot_job.mjs). A marker shows what TFMBot would have done instead; the player's turn there is one tap
// away (the step before the move), with the 💡 for TFMBot's whole ranking.
import { t } from '../i18n.js';
import { $, h, esc } from '../dom.js';
import { apiUrl } from '../paths.js';
import { D } from '../protocol.js';

const BATCH = 5, CAP = 20;

export class ReplayAnnot {
  constructor(rp) { this.rp = rp; this.data = null; this.shown = 0; this.marks = []; }
  button() {
    const b = h('button', 'rpb annot', '🔎');
    b.dataset.a = 'annot'; b.title = t('rp.annot.title');
    b.disabled = !this.rp.r.full;                         // (one seat of a game: never rebuilt; a reload's cut: up to it)
    this.btn = b;
    return b;
  }
  url(redo) { return apiUrl(`replay/${encodeURIComponent(this.rp.id)}/annot${redo ? '?redo=1' : ''}`); }
  // redo: a new review of a replay whose stored notes an earlier TFMBot made (chip(), below)
  async press(redo) {
    this.rp.pause();                                      // (owner: the replay stops while its review is asked for)
    if (this.data && !redo) return this.more();
    if (this.busy) return;
    this.busy = true;
    try {
      let j = await this.ask('POST', redo);
      if (j?.top) return this.got(j);
      if (j?.why === 'mode') return this.noMode();
      // not there yet: a popup that says it takes a while, with the job's progress, until it is done
      const A = this.rp.app;
      A.modal((box) => {
        box.classList.add('annotbox');
        box.appendChild(h('h2', '', esc(t('rp.annot.title'))));
        box.appendChild(h('div', 'sub', esc(t('rp.annot.body'))));
        this.pbar = h('div', 'annotbar', '<i></i>');
        this.ptext = h('div', 'annottext', '');
        box.append(this.pbar, this.ptext);
        const foot = h('div', 'foot'); foot.appendChild(h('div', 'info', ''));
        const c = h('button', 'ghost', esc(t('btn.close'))); c.onclick = () => { this.stop = true; A.closeModal(); };
        foot.appendChild(c); box.appendChild(foot);
      });
      this.stop = false;
      for (;;) {
        this.progress(j);
        if (!j || j.state === 'failed' || j.state === 'none' || this.stop) break;
        await new Promise((r) => setTimeout(r, 2000));
        j = await this.ask('GET', redo);
        if (j?.top) { A.closeModal(); return this.got(j); }
        if (j?.why === 'mode') { A.closeModal(); return this.noMode(); }
      }
      if (j?.state === 'failed' || j?.state === 'none' || !j) this.progress({ state: 'failed' });
    } finally { this.busy = false; }
  }
  // no new notes in a mode the new AI does not play yet (stored ones of an earlier TFMBot stay)
  noMode() { this.chipBtn?.remove(); if (!this.data) { this.btn.disabled = true; this.btn.title = t('rp.modeNA'); } this.rp.app.toast(t('rp.modeNA')); }
  // notes an earlier TFMBot made: a label above the bar, and a new review by the current one
  chip() {
    this.chipEl?.remove(); this.chipEl = this.chipBtn = null;
    if (!this.data || this.data.engine === 'l2s' || this.data.engine === 'x') return;
    const c = this.chipEl = h('div', 'rpold', `<span>${esc(t('rp.annot.old'))}</span>`);
    const b = this.chipBtn = h('button', 'ghost', esc(t('rp.annot.redo')));
    b.type = 'button'; b.onclick = (e) => { e.stopPropagation(); this.press(true); };
    c.appendChild(b);
    $('#rpbar')?.appendChild(c);
    this.chipPlace();
  }
  chipPlace() { if (this.chipEl) this.chipEl.style.bottom = `calc(100% + ${6 + (innerWidth < 900 ? 15 : 20) * Math.max(0, ...this.marks.map((o) => o.lvl))}px)`; }   // (over the stacked markers)
  async ask(method, redo) {
    try { const r = await fetch(this.url(redo), { method }); return r.ok || r.status === 429 || r.status === 503 ? await r.json() : null; } catch { return null; }
  }
  progress(j) {
    if (!this.ptext) return;
    const s = j?.state, frac = s === 'running' && j.total ? j.done / j.total : 0;
    this.pbar.firstChild.style.width = `${Math.round(frac * 100)}%`;
    this.ptext.textContent = s === 'queued' ? t('rp.annot.queued', { n: j.pos || 1 })
      : s === 'running' ? (j.total ? t('rp.annot.progress', { done: j.done, total: j.total }) : t('rp.annot.rebuild'))
      : s === 'failed' ? t('rp.annot.failed') : '';
  }
  got(j) {
    // (a pick where the player chose what TFMBot would have is no mark: reviews saved before the job dropped them carry a few,
    // each the noise between two identical positions' searches -- anonymous feedback 10-19, "AI Central v AI Central")
    const same = (a, b) => JSON.stringify([].concat(a ?? []).slice().sort()) === JSON.stringify([].concat(b ?? []).slice().sort());
    if (Array.isArray(j?.top)) j.top = j.top.filter((x) => !(x.bestOpt != null && x.humanOpt != null && same(x.bestOpt, x.humanOpt) && same(x.bestBuys, x.humanBuys ?? x.bestBuys)));
    // (a new review replaces the earlier one's marks as a whole: never the two in one view)
    for (const m of this.marks) m.el.remove();
    this.marks = []; this.shown = 0; this.btn.classList.remove('done');
    this.data = j;
    if (!j.top?.length) { this.rp.app.toast(t('rp.annot.none')); this.btn.disabled = true; return this.chip(); }
    this.more();
  }
  // the next batch of markers (5), up to all of them (20 at most); fewer than 20 in all: all of them at once
  more() {
    const top = this.data.top.slice(0, CAP), from = this.shown, to = top.length < CAP ? top.length : Math.min(top.length, from + BATCH);
    if (from >= to) return;
    for (let k = from; k < to; k++) this.mark(top[k], k + 1);
    this.shown = to;
    this.chip();
    this.rp.decPlace?.();                                 // (an open dialog step stops above the stacked markers)
    this.rp.app.toast(t('rp.annot.shown', { a: from + 1, b: to, n: top.length }));
    if (this.shown >= top.length) { this.btn.title = t('rp.annot.all', { n: top.length }); this.btn.classList.add('done'); }
    else this.btn.title = t('rp.annot.more', { n: Math.min(BATCH, top.length - this.shown) });
  }
  // the markers shown so far, placed again (replay.js barTicks rebuilt the layer: a seat switch moves the steps)
  redraw() {
    if (!this.data) return;
    this.marks = [];
    this.data.top.slice(0, this.shown).forEach((x, k) => this.mark(x, k + 1));
    this.chipPlace();
    this.rp.decPlace?.();
  }
  // what TFMBot preferred at that decision, in words (the app's own move texts)
  words(x) {
    const A = this.rp.app, pct = (v) => Math.round((v || 0) * 100);
    // (a mode without win chances: each choice with how likely TFMBot was to take it)
    if (x.pref) {
      const pick = x.bestOpt !== undefined, W = (act, o, buys, vs) => (pick ? this.optText(x, o, buys, vs) : act ? A.actText(act) : '?');
      const s = (v) => (pct(v) < 1 ? '< 1 %' : `${pct(v)} %`);
      return { pick: true, pref: true, gen: x.gen, gain: null, best: `${W(x.best, x.bestOpt, x.bestBuys, x.humanBuys)} · ${s(x.shareBest)}`, you: `${W(x.human, x.humanOpt, x.humanBuys, x.bestBuys)} · ${s(x.shareHuman)}` };
    }
    if (x.bestOpt !== undefined) {
      return { pick: true, best: this.optText(x, x.bestOpt, x.bestBuys, x.humanBuys), you: this.optText(x, x.humanOpt, x.humanBuys, x.bestBuys), gen: x.gen, gain: pct(x.score) };
    }
    const best = x.best ? A.actText(x.best) : '?', you = x.human ? A.actText(x.human) : '?';
    return { best, you, gen: x.gen, share: pct(x.shareBest), gain: pct(x.score) };
  }
  // "this mark is wrong because..." (a player): the feedback form, opened with the mark said at the top of the text and
  // attached (app.fbContext: the replay, the step, both moves), for the player's own argument
  fbButton(x, rank) {
    const b = h('button', 'ghost rp-fbk', `✉ ${esc(t('fb.title'))}`);
    b.onclick = (e) => {
      e.stopPropagation();
      const A = this.rp.app, w = this.words(x), ta = $('#fb-text');
      A.fbContext = { replay: this.rp.id, step: x.step, rank, gen: x.gen, kind: x.kind, best: w.best, you: w.you, gain: w.gain, score: x.score };
      $('#hintbox')?.remove();
      $('#feedback')?.classList.remove('hidden');
      if (ta) { ta.value = `🔎 ${t('rp.annot.head', { r: rank, g: x.gen })} · ${this.rp.id}\n${t('rp.dec.bot', { list: w.best })} · ${t('rp.annot.you', { act: w.you })}\n\n`; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
    };
    return b;
  }
  inDialog(x, lines, rank) {
    const rp = this.rp, box = rp.decBox;
    box.querySelectorAll('.rp-annl').forEach((e) => e.remove());
    box.querySelector('.foot .info')?.insertAdjacentHTML('beforeend', `<div class="rp-annl">${lines.join('<br>')}</div>`);
    box.querySelector('.rp-annl')?.appendChild(this.fbButton(x, rank));
    if (x.bestOpt == null) return;
    const g = x.kind === D.SETUP ? [[x.bestOpt[0]], x.bestOpt.slice(1), x.bestBuys || []] : [[].concat(x.bestOpt)];
    g.forEach((ids, k) => rp.decMark(box.querySelector(`.cards[data-g="${k}"]`), ids, true));
  }
  // a pick ([S181b] draft / research / setup / tile: no move to show) in words: the card, the kept cards, corporation ·
  // preludes · the cards bought (naming the ones the other side did not buy), the hex
  optText(x, o, buys, vs) {
    const A = this.rp.app, names = (ids) => ids.map((c) => A.db.lname(c)).join(t('list.sep'));
    if (o == null) return '?';
    if (x.kind === D.TILE) return A.spaceWhere(o);
    if (x.kind === D.SETUP) {
      const own = (buys || []).filter((c) => !(vs || []).includes(c));
      return [names([o[0]]), names(o.slice(1).filter((c) => c >= 0)), t('rv.nCards', { n: (buys || []).length }) + (own.length ? ` (${names(own)})` : '')].join(' · ');
    }
    if (Array.isArray(o)) return o.length ? names(o) : t('rv.nCards', { n: 0 });
    return names([o]);
  }
  mark(x, rank) {
    // the decision itself: the position before the move (x.step: the recorded view the move made), its dialog step when
    // the replay shows one (replay.js pos(i, 1): setup, draft, research...)
    const rp = this.rp, pos = rp.pos ? rp.pos(Math.max(0, x.step - 1), 1) : Math.max(0, x.step - 1);
    const span = Math.max(1, rp.N - 1), w = this.words(x);
    const m = h('button', 'rpann', String(rank));
    m.type = 'button';
    m.style.left = `${(pos / span) * 100}%`;
    m.title = (w.pick ? [t('rp.annot.head', { r: rank, g: w.gen }), t('rp.dec.bot', { list: w.best }), t('rp.annot.you', { act: w.you }), ...(w.pref ? [] : [t('rp.annot.gain', w)])].join(' · ')
      : t('rp.annot.mark', w)) + (x.playedGen ? ' ' + t('rp.annot.later', { g: x.playedGen }) : '');
    if (x.playedGen) m.classList.add('later');
    m.onclick = async (e) => {
      e.stopPropagation();
      await rp.seek(pos, false);                          // (paused: playing on would close the box at the next move)
      const head = `🔎 ${esc(t('rp.annot.head', { r: rank, g: w.gen }))}`, gain = (w.pref ? '' : esc(t('rp.annot.gain', { gain: w.gain }))) + (x.playedGen ? `${w.pref ? '' : '<br>'}${esc(t('rp.annot.later', { g: x.playedGen }))}` : '');
      const bot = esc(w.pick ? t('rp.dec.bot', { list: w.best }) : t('rp.annot.bot', { act: w.best, share: w.share })), you = esc(t('rp.annot.you', { act: w.you }));
      // a dialog step (draft, research, setup): said in the dialog's foot, TFMBot's cards tagged in it (a box over the
      // board would sit behind the dialog)
      if (rp.decBox?.isConnected && rp.decI === rp.tv()) return this.inDialog(x, [head, bot, you, gain].filter(Boolean), rank);
      rp.hintBox(head, [`<div class="hbrow"><span>${bot}</span></div>`, `<div class="hbrow rp-you"><span>${you}</span></div>`], gain);
      $('#hintbox')?.appendChild(this.fbButton(x, rank));
    };
    // decisions a few moves apart would sit on one another: a marker stacks above the ones it would overlap
    const wpx = rp.ticks?.clientWidth || 600, px = (pos / span) * wpx;
    const lvl = this.marks.filter((o) => Math.abs(o.px - px) < 20).reduce((n, o) => Math.max(n, o.lvl + 1), 0);
    m.style.bottom = `${(innerWidth < 900 ? 12 : 14) + lvl * (innerWidth < 900 ? 15 : 20)}px`;
    rp.ticks?.appendChild(m);
    this.marks.push({ el: m, px, lvl });
  }
}
