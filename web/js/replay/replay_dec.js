// replay_dec.js -- a replay's decision steps (mixed into ReplayViewer, replay.js). The dialog live play asked the
// watched player's choice in (app/dialogs.js: the setup -- corporation, preludes, project cards --, a draft pick, a
// research buy, a look-and-keep, a card to buy, which prelude first, Valley Trust's bonus prelude, a trigger's
// either / or) is a step of its own, between the view that asks it and the step that answers it: the same dialog,
// read-only, with what was offered, the player's choice lit, and "✨ TFMBot's pick" (the replay's 💡: replay.js
// hint) marked in it (owner: "people want to see what the bot thought to do"). All of it comes from the recorded
// views -- the decision pending in a view, the answer from the next ones (replay.js chosenOf) -- so every replay has
// these steps, older ones too, with nothing new in the file. Only the watched seat's decisions: the other player's
// offers are secret (its picks show as before, once revealed). A hex (the board lights the hexes on offer), a move and
// the choices inside one (target, payment, either / or) and Eccentric Sponsor's card play stay ordinary steps: the
// move list they are picked from is not recorded.
import { cardEl, cardName, cardDesc } from '../cards/cards.js';
import { t, has as tHas } from '../i18n.js';
import { $, h, esc } from '../dom.js';
import { D } from '../protocol.js';
import { resName, veOptions } from '../app/shared.js';

export const DEC_KINDS = [D.SETUP, D.DRAFT, D.RESEARCH, D.KEEP, D.BUY, D.PLAY_PRELUDE, D.BONUS, D.TRIGGER];
// how long a decision's dialog stays at 1x; the choice lights up after DEC_LIT of it
const DEC_MS = { [D.SETUP]: 3800, [D.DRAFT]: 1800, [D.RESEARCH]: 2400, [D.KEEP]: 2000 }, DEC_LIT = 0.4;
const TRIG = { VE: 1, OC: 2, MU: 3 };

export class ReplayDecisions {
  // does view i open a decision step? The watched seat's decision of a DEC_KINDS kind, answered by the next step (not
  // a reload's cut), with something to show
  decAt(i) {
    const v = this.views[i], pd = v.pending, db = this.app.db;
    if (i >= this.NV - 1 || this.steps[i + 1].cut || pd.player !== v.human || !DEC_KINDS.includes(pd.kind)) return false;
    if (pd.kind === D.SETUP) return (v.players[v.human].dcorps || []).some((c) => db.get(c));
    if (pd.kind === D.BUY) return !!(pd.buy && db.get(pd.buy.card));
    if (pd.kind === D.TRIGGER) return !!(pd.trig && db.get(pd.trig.src) && db.get(pd.trig.card));
    return (pd.cards || []).some((c) => db.get(c));
  }
  decMs(i) { return DEC_MS[this.views[i].pending.kind] ?? 1600; }
  trigKind(tg) { const n = this.app.db.get(tg.src)?.name; return n === 'Olympus Conference' ? TRIG.OC : n === 'Mars University' ? TRIG.MU : TRIG.VE; }

  // The dialog of the decision pending in view i, over that view. animate (a step played or stepped into): it opens
  // with nothing chosen and the player's choice lights up a beat later; else (a seek) all at once. A hint TFMBot gave
  // for this decision before is marked again
  async decision(i, animate) {
    const A = this.app, db = A.db, v = this.views[i], pd = v.pending, k = pd.kind, me = v.players[v.human];
    const c = this.chosenOf(i + 1), ep = this.epoch;
    const nm = (id) => esc(db.lname(id));
    const one = c.chosen?.[0];
    let sub = '', info = '', opts = null;          // (shown with the choice: what was chosen, in words)
    const lit = [];                                // [cards row, chosen ids] | [option element]
    const box = A.modal((box) => {
      // the title as live play's; under it whose decision this is, then what they chose (filled in when it lights up).
      // (not in the title: "Hide" names the dialog by its title)
      const head = (title, text) => {
        box.appendChild(h('h2', '', title));
        box.appendChild(h('div', 'sub', `<span class="rp-who" style="--pc:${A.pcolor(v.human)}">${esc(A.pname(v.human))}</span>${text ?? '<span class="rp-dsub"></span>'}`));
      };
      const sect = (label) => box.appendChild(h('div', 'sect', esc(label)));
      const row = (ids, chosen, g = 0) => { const r = this.decRow(box, ids, g); if (chosen) lit.push([r, chosen]); return r; };
      switch (k) {
        case D.SETUP: {
          // the live dialog's three rows (dialogs.js setupModal), the map named as there
          const key = A.map?.key, map = key && tHas(`map.${key}.name`) ? t(`map.${key}.name`) : '';
          head(`${esc(t('setup.title'))}${map ? ` <span class="mapbadge">🗺 ${esc(map)}</span>` : ''}`);
          const g = c.groups || [];
          sect(t('setup.corp')); row(me.dcorps || [], g[0]?.chosen || [], 0);
          sect(t('setup.pre')); row(me.dpre || [], g[1]?.chosen || [], 1);
          sect(t('setup.proj')); row(me.dproj || [], g[2]?.chosen || [], 2);
          sub = t('rp.offer.setup');
          // what the start leaves in M€, as the live dialog's line says it (the preludes' own fixed M€ counted)
          const corp = g[0]?.chosen?.[0], cd = corp != null ? db.get(corp) : null;
          if (cd) {
            const pmc = (g[1]?.chosen || []).reduce((n, id) => n + (db.get(id)?.imc || 0), 0), spent = (g[2]?.chosen || []).length * 3, left = cd.mc0 + pmc - spent;
            info = t('setup.info', { corp: nm(corp), mc: pmc ? `${cd.mc0} ${pmc > 0 ? '+' : '−'} ${Math.abs(pmc)}` : cd.mc0, spent, left: `<b style="color:${left < 0 ? '#ff6b6b' : '#7dffb0'}">${left} M€</b>`, n: (g[1]?.chosen || []).length });
          }
          break;
        }
        case D.DRAFT:
          head(esc(t('draft.title', { n: v.gen })));
          row(pd.cards || [], c.chosen);
          if (pd.drafted?.length) { sect(t('draft.sofar')); row(pd.drafted, null, 9).classList.add('rp-sofar'); }
          sub = t('rp.offer.draft', { card: one != null ? nm(one) : '?' });
          break;
        case D.RESEARCH: {
          head(esc(t('research.title', { n: v.gen })));
          row(pd.cards || [], c.chosen);
          sub = t('rp.offer.research', { n: c.chosen.length, m: c.offered.length });
          // (Helion may pay with heat: the live dialog's line with the heat in it, dialogs.js researchModal)
          const mc = me.res[0], cost = c.chosen.length * 3, heat = (pd.spend ?? mc) > mc, left = (heat ? pd.spend : mc) - cost;
          info = `${mc} M€${heat ? ` + ${esc(t('take.res', { n: me.res[5], res: resName(5) }))}` : ''} − ${cost} = <b style="color:${left < 0 ? '#ff6b6b' : '#7dffb0'}">${left}${heat ? '' : ' M€'}</b>`;
          break;
        }
        case D.KEEP:
          head(esc(t('keep.title', { n: pd.keep })));
          row(pd.cards || [], c.chosen);
          sub = t('rp.offer.keep', { n: c.chosen.length, m: c.offered.length });
          info = esc(t('keep.info', { n: c.chosen.length, k: pd.keep }));
          break;
        case D.PLAY_PRELUDE: case D.BONUS: {
          const n = (pd.cards || []).length;
          head(esc(t(k === D.BONUS ? 'vt.title' : n > 1 ? 'pp.title' : 'pp.titleLast')));
          row(pd.cards || [], c.chosen);
          sub = t(k === D.BONUS ? 'rp.offer.bonus' : 'rp.offer.prelude', { card: one != null ? nm(one) : '?' });
          break;
        }
        case D.BUY: {
          // the card, and the dialog's two answers (dialogs.js D.BUY) with the one taken lit
          const b = pd.buy;
          head(esc(t('buy.title', { card: db.lname(b.src) })));
          row([b.card], c.chosen);
          opts = this.decOpts(box, [esc(t('btn.discard')), esc(t('buy.btn'))]);
          lit.push([opts[c.chosen.length ? 1 : 0]]);
          sub = t(c.chosen.length ? 'rp.offer.buy' : 'rp.offer.noBuy', { card: nm(b.card) });
          break;
        }
        case D.TRIGGER: {
          // dialogs.js triggerModal: Mars University's discard from the hand (or keep it), Olympus Conference's and
          // Viral Enhancers' either / or. The answer: the player's own (recorded), else what the step says was done
          const tg = pd.trig, src = db.get(tg.src), played = db.get(tg.card), tk = this.trigKind(tg), sn = cardName(src), pn = cardName(played);
          const b = this.views[i + 1], ans = this.ansOf(i + 1), L = b.last?.kind === D.TRIGGER && b.last.player === v.human ? b.last : {};
          const opt = ans.a === 'trigger' ? ans.opt : L.topt, disc = ans.a === 'trigger' ? ans.card : L.tdisc;
          head(`${esc(sn)}${tg.n > 1 ? ` <span style="color:var(--faint)">${esc(t('trig.of', { i: tg.i + 1, n: tg.n }))}</span>` : ''}`,
            esc(tk === TRIG.MU ? t('mu.sub', { card: pn }) : t('trig.by', { card: pn, text: cardDesc(src) })));
          A.trigOrderNote(box, tg);
          if (tk === TRIG.MU) {
            const mu = opt === 1 && disc >= 0, later = t('mu.later', { card: tg.look >= 0 ? cardName(db.get(tg.look)) : '' });
            row(me.hand.filter((x) => x >= 0), mu ? [disc] : []);
            opts = this.decOpts(box, [esc(t('mu.keep')), ...(tg.defer ? [esc(later)] : [])]);   // ([OLYMPUS-ORDER] or after the look's pick)
            if (!mu && opt != null) lit.push([opts[opt === 2 && tg.defer ? 1 : 0]]);
            info = opt == null ? '' : esc(mu ? t('mu.info', { card: db.lname(disc) }) : opt === 2 ? later : t('mu.keep'));
          } else {
            const o = tk === TRIG.OC
              ? [[t('oc.add'), t('oc.addSub', { card: sn, n: tg.res })], [t('oc.draw'), t('oc.drawSub', { card: sn, n: tg.res - 2 })]]
              : veOptions(played, pn, tg.res, me.res[3]);
            opts = this.decOpts(box, o.map(([a, s]) => `<span class="nm">${esc(a)}</span><small>${esc(s)}</small>`));
            if (opts[opt]) lit.push([opts[opt]]);
          }
          break;
        }
      }
      // the foot: what was chosen, TFMBot's pick (the replay's 💡, where it can answer), and on to the next step
      const foot = h('div', 'foot');
      foot.appendChild(h('div', 'info', ''));
      if (this.hintableV(i)) {
        const rb = h('button', 'ghost rp-recb', esc(t('rec.pick')));
        rb.title = t('rp.hintTitle');
        rb.onclick = () => { rb.blur(); this.hint(); };
        foot.appendChild(rb);
      }
      const go = h('button', 'primary', esc(t('btn.continueReveal')));
      go.onclick = () => { go.blur(); this.next(); };
      foot.appendChild(go);
      box.appendChild(foot);
    });
    const m = $('#modal');
    m.classList.add('rp-dec');
    this.decI = i; this.decBox = box; this.decOptEls = opts;
    this.decPlace();
    const show = () => {
      for (const [el, ids] of lit) ids ? this.decMark(el, ids, false) : this.decTag(el, false);
      const s = box.querySelector('.rp-dsub');
      if (s) s.innerHTML = sub;
      if (info) box.querySelector('.foot .info').insertAdjacentHTML('afterbegin', `<div class="rp-chl">${info}</div>`);
      const known = this.hints.get(i);
      if (known) this.decHint(i, known);
    };
    if (!animate) return show();
    A.audio.deal?.(Math.min(5, box.querySelectorAll('.rp-ds').length));
    await this.sleep(this.decMs(i) * DEC_LIT);
    if (ep !== this.epoch || this.decBox !== box) return;
    show();
  }
  // a row of offered cards (the live dialogs' .cards row, read-only: a card opens large). g: which row (setup's three)
  decRow(box, ids, g) {
    const A = this.app, r = h('div', 'cards');
    r.dataset.g = g;
    for (const id of ids) {
      const card = A.db.get(id);
      if (!card) continue;
      const slot = h('div', 'rp-ds'), el = cardEl(card);
      el.style.cssText += 'width:150px;height:212px;font-size:10.5px';     // (dialogs.js cardRow's size)
      el.addEventListener('click', () => { A.audio.card?.(); A.zoomCard(card); });
      slot.dataset.id = id;
      slot.append(el, h('div', 'rp-tags', ''));
      r.appendChild(slot);
    }
    box.appendChild(r);
    return r;
  }
  // the answers of a buy / a trigger as the dialog's buttons, read-only -> their elements
  decOpts(box, htmls) {
    const r = h('div', 'opts rp-dopts');
    const els = htmls.map((x) => { const o = h('div', 'abtn opt rp-o', `<span class="rp-ot">${x}</span>`); r.appendChild(o); return o; });
    box.appendChild(r);
    return els;
  }
  // the cards ids in a row lit as the player's choice (bot: TFMBot's pick), each id once
  decMark(row, ids, bot) {
    if (!row) return;
    const cls = bot ? 'rp-bot' : 'rp-ch', slots = [...row.querySelectorAll('.rp-ds')];
    for (const id of ids || []) {
      const s = slots.find((x) => +x.dataset.id === id && !x.classList.contains(cls));
      if (!s) continue;
      if (!bot) s.querySelector('.card').classList.add('on');
      this.decTag(s, bot);
    }
  }
  decTag(el, bot) {
    el.classList.add(bot ? 'rp-bot' : 'rp-ch');
    (el.querySelector('.rp-tags') || el).appendChild(h('b', `rp-tag ${bot ? 'bot' : 'ch'}`, bot ? '✨ TFMBot' : esc(t('rp.chosen'))));
  }
  // TFMBot's answer for the decision whose dialog is open (replay.js hint / showRpHint): its picks marked in the
  // dialog, and said in its foot; or why there is none
  decHint(i, m) {
    const box = this.decBox;
    if (!box?.isConnected || this.decI !== i) return;
    const A = this.app, db = A.db, pd = this.views[i].pending, th = m.think;
    const rb = box.querySelector('.rp-recb');
    if (rb) { rb.disabled = false; rb.textContent = t('rec.pick'); }
    box.querySelectorAll('.rp-tag.bot, .rp-botl').forEach((e) => e.remove());
    box.querySelectorAll('.rp-bot').forEach((e) => e.classList.remove('rp-bot'));
    const say = (html) => box.querySelector('.foot .info')?.insertAdjacentHTML('beforeend', `<div class="rp-botl">${html}</div>`);
    const names = (ids) => ids.map((c) => esc(db.lname(c))).join(esc(t('list.sep')));
    const row = (g) => box.querySelector(`.cards[data-g="${g}"]`);
    const best = m.act || th?.top?.[0]?.act;
    if (m.err || !(th?.setup || th?.pick || best)) {
      say(esc(m.err === 'version' ? t('toast.reloadManual') : m.err === 'busy' || m.err === 'net' ? t('rp.hintLater') : this.naText(m.why)));
      return;
    }
    if (th?.setup) {
      const s = th.setup, pre = s.pre || [], buys = s.buys || [];
      [[s.corp], pre, buys].forEach((ids, g) => this.decMark(row(g), ids, true));
      say(t('rp.dec.bot', { list: [names([s.corp]), names(pre), esc(t('rv.nCards', { n: buys.length }))].join(' · ') }));
    } else if (pd.kind === D.TRIGGER && th?.pick) {
      const opts = this.decOptEls || [];
      if (this.trigKind(pd.trig) === TRIG.MU) {
        const c = th.opt === 1 ? th.pick[0] : null;
        if (c != null) { this.decMark(row(0), [c], true); say(t('rp.dec.bot', { list: esc(t('mu.info', { card: db.lname(c) })) })); }
        else { if (opts[0]) this.decTag(opts[0], true); say(esc(t('mu.recKeep'))); }
      } else if (opts[th.opt]) {
        this.decTag(opts[th.opt], true);
        say(t('rp.dec.bot', { list: opts[th.opt].querySelector('.nm')?.innerHTML || '' }));
      }
    } else if (th?.pick) {
      this.decMark(row(0), th.pick, true);
      say(th.pick.length ? t('rp.dec.bot', { list: names(th.pick) }) : esc(t('rp.dec.botNone')));
    } else {
      // (an answer as a move: its card marked if it is one of these)
      if (best.card != null) this.decMark(row(0), [best.card], true);
      say(esc(t('hint.would', { act: A.actText(best) })));
    }
  }
  // the hint on its way (replay.js hint): its progress on the dialog's button
  decNote(txt) {
    const rb = this.decBox?.querySelector('.rp-recb');
    if (rb) { rb.disabled = true; rb.textContent = txt; }
  }
  // the dialog sits between the top bar and the replay bar, which stays in reach (and so does the board around it)
  decPlace() {
    const m = $('#modal');
    if (!m.classList.contains('rp-dec')) return;
    const top = $('#top')?.getBoundingClientRect().bottom || 0, bar = this.bar?.getBoundingClientRect();
    // (the annotation markers stack above the bar: the dialog stops above them too)
    const edge = Math.min(bar?.top ?? innerHeight, ...[...(this.bar?.querySelectorAll('.rpann, .rpold') || [])].map((e) => e.getBoundingClientRect().top));
    m.style.top = `${Math.round(top)}px`;
    m.style.bottom = bar?.height ? `${Math.max(0, Math.round(innerHeight - edge + 4))}px` : '';
  }
  decClose() {
    const m = $('#modal');
    m.classList.remove('rp-dec');
    m.style.top = m.style.bottom = '';
    this.decI = null; this.decBox = null; this.decOptEls = null;
    this.app.closeModal();
  }
}
