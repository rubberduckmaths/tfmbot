// flows.js -- App's action flows: a move from its first click to the answer sent, narrowing the legal moves
// one choice at a time (hexes on the board, targets, options), then payment.
import { has as tHas, t, tj } from '../i18n.js';
import { cardDesc, cardName, cardOrTitles } from '../cards/cards.js';
import { $, h, esc } from '../dom.js';
import { AK, D, COLONY_NAMES } from '../protocol.js';
import { PCOL, cresName, report, resName, spName } from './shared.js';
import { asset } from '../assets.js';

export class AppFlows {
  // ---------------------------------------------------------------- action flows
  sellFlow() {
    const ent = this.entries();
    const ids = [...ent.keys()].filter((k) => k.startsWith('sell:')).map((k) => +k.slice(5));
    this.infoFn = (sel) => t('sell.info', { n: sel.size, gain: `<b style="color:#7dffb0">+${sel.size} M€</b>` });
    this.okFn = null;
    this.nextRecOp = 'sellhint';                      // TFMBot picks: the cards it sees no future in (the bot server's sell hint)
    this.pickAll = true;                              // (a Select all / Clear toggle: a player)
    this.pickModal(esc(spName(0)), esc(t('sell.sub')), ids, 1, ids.length, (sel) => this.answer({ a: 'sell', cards: sel }), null, true, true);
  }

  // auto: the client opened this flow itself (the final greenery), so even a single legal hex waits for the player's tap
  startFlow(key, auto = false) {
    // End turn / Pass right after an Undo tap: the bottom bar re-centres as Undo changes the buttons ("Confirm turn"
    // goes, "End turn" becomes "Pass generation"), so a quick second tap meant for Undo can land on them -- a phone
    // player passed a generation that way. Ignore it within a second and say how to pass on purpose.
    if ((key === 'pass' || key === 'end') && Date.now() - (this.lastUndoAt || 0) < 1000) { this.toast(t(key === 'pass' ? 'toast.tapAgainPass' : 'toast.tapAgainEnd')); return; }
    if ($('#actions').classList.contains('open')) { $('#actions').classList.remove('open'); const tog = $('#actions-toggle'); if (tog) tog.textContent = t('btn.actions'); }
    const ent = this.entries();
    const idxs = ent.get(key);
    if (!idxs) return;
    // "Ask before passing" (the ⚙ menu, default off; a player: a pass went in by accident when going fast): a pass that
    // ends your generation asks once first. (The final greenery's Done is not a pass of the generation.)
    if (key === 'pass' && !auto && this.view?.pending?.kind === D.ACTION && !this.passAsked) {
      let ask = false; try { ask = localStorage.getItem('confirmPass') === '1'; } catch {}
      if (ask) {
        this.closeModal();
        this.modal((box) => {
          box.appendChild(h('h2', '', esc(t('pass.askTitle'))));
          box.appendChild(h('div', 'sub', esc(t('pass.askSub'))));
          const foot = h('div', 'foot'); foot.appendChild(h('div', 'info', ''));
          const c = h('button', 'ghost', esc(t('btn.cancel'))); c.onclick = () => this.closeModal();
          const ok = h('button', 'primary', esc(t('act.passGen')));
          ok.onclick = () => { this.closeModal(); this.passAsked = true; try { this.startFlow('pass'); } finally { this.passAsked = false; } };
          foot.append(c, ok); box.appendChild(foot);
        });
        return;
      }
    }
    // starting a move of their own is the player moving on: a public reveal still up closes (it would only hide while
    // a tile is placed and come back afterwards)
    if (this.stickyTray?.isConnected && !this.stickyTray.dataset.out) { this.stickyTray.dataset.why = 'dismiss'; this.stickyTray.__then = null; this.stickyTray.__out?.(); }
    this.closeModal();
    this.flow = { key, cands: idxs.slice(), auto, legal: this.legal };   // (its indexes are into THIS move list)
    this.audio.tick();
    this.resolve();
  }

  // does this move open the pay dialog (metal, Helion heat, card resources)?
  // Helion holding heat: heat pays as M€ for anything that costs M€ -- standard projects, milestones and awards
  // too -- so every such move asks how to pay (a player wanted an end-game City paid all in heat; it went M€)
  helionHeatPays(a) {
    const me = this.view.players[this.view.human];
    if (!a || a.free || !(me.res[5] > 0) || this.db.name(me.corp) !== 'Helion') return false;
    return (a.k === AK.SP && a.sp !== 0) || a.k === AK.MS || a.k === AK.AW || a.k === AK.PLAY || a.bpay != null;
  }
  needsPayDialog(a) {
    if (this.helionHeatPays(a)) return true;
    if (!a || (!a.pay && a.bpay == null) || a.k === AK.SP) return false;
    const me = this.view.players[this.view.human];
    const cd = a.card != null ? this.db.get(a.card) : null;
    if (a.bpay != null) return (a.bpay < 2 && me.res[a.bpay === 0 ? 1 : 2] > 0) || (me.res[5] > 0 && this.db.name(me.corp) === 'Helion');   // card action paid with steel / titanium (Aquifer Pumping, Water Import From Europa)
    return !!((a.k === AK.PLAY && ((me.res[1] > 0 && cd?.tags.includes(0)) || (me.res[2] > 0 && cd?.tags.includes(1)))) || (me.res[5] > 0 && this.db.name(me.corp) === 'Helion') || a.pay?.crp?.length);
  }
  payChosen(idx, o) {
    const f = this.flow;
    if (f?.payFirst) { f.paid = o; f.payFirst = false; this.closeModal(); return this.resolve(); }
    this.finishMove(idx, o);
  }

  // Resolve one dimension at a time until a single legal action remains.
  resolve() {
    const f = this.flow;
    if (!f) return;
    if (!this.legal || f.legal !== this.legal) return this.cancelFlow();   // the turn moved on under the flow (a new view, a slow pay dialog, a stale tap): its indexes point into a list that is gone
    const L = this.legal;
    f.oceans ||= [];               // the oceans this move has placed so far, in the engine's order (the hex tooltip's +2)
    // pay FIRST (rules: you pay, then the card's effects -- tiles and their bonuses -- happen), so a placement can't
    // look like it funds the card; what is left after paying also decides the hexes a tile grants (the Hellas pole
    // hex's 6 M€ ocean)
    if (!f.payAsked) {
      const a0 = L[f.cands[0]];
      const placesTile = f.cands.some((i) => L[i].space != null);
      if (this.needsPayDialog(a0) && placesTile) { f.payAsked = true; f.payFirst = true; this.askPayOpts(f.cands[0]); return; }
    }
    // [S172] the move list holds each move's PRIMARY choices; its other hexes come from the engine one at a time
    // ('stage', right after the move's own hex): a card's next ocean (Giant Ice Asteroid: 2 of 3, 3 of 3), a bonus ocean
    // (the 0 °C step, the Hellas pole hex's paid ocean, both in one move). Every legal set, any hex first (a player: the old
    // list had only some sets, and some hexes only ever as a second ocean)
    const dims = ['tile', 'mup', 'mdown', 'tpay', 'steps', 'card', 'space', 'stage', 'or', 'ai', 'spend', 'var', 'buy', 'atp', 'atc', 'steal', 'rtc', 'rtc2', 'rfc', 'pt', 'pss', 'free', 'burn', 'disc', 'pay'];   // (tile .. steps, card: [Colonies]; disc: the card a play discards -- Sponsored Academies, one play per other card in hand; it went to the first)
    for (const d of dims) {
      // (a claim, an award, a sale, Pass / End turn place nothing: no need to ask)
      if (d === 'stage') {
        if (f.staged || this.placesNothing(L[f.cands[0]])) continue;
        // the first of the remaining moves stands for all only if they all place alike: a blue card's two actions
        // (GHG Producing Bacteria: add a microbe / raise the temperature -- to 0 °C, with its bonus ocean) do not, so
        // the hexes wait until the move is chosen (resolve runs again then). a player: the raise went out without its
        // ocean, "move refused (-7)"
        const sig = f.cands.join();
        if (f.cands.length > 1 && f.stageSig !== sig) {
          return this.askPlace({ idxs: f.cands, picks: f.picks || [] }, (r) => {
            const k = (x) => JSON.stringify([!!x?.done, x?.slot ?? null, x?.pre ?? null, x?.cand || null, x?.err ?? null]);
            f.stageSig = sig; f.stageSame = new Set((r.each || [null]).map(k)).size === 1; this.resolve();
          });
        }
        if (f.cands.length > 1 && !f.stageSame) continue;
        return this.stagePlace();
      }
      const vals = new Map();
      for (const i of f.cands) { const key = JSON.stringify(L[i][d] ?? null); if (!vals.has(key)) vals.set(key, []); vals.get(key).push(i); }
      if (d === 'space' && f.spaceHex == null && vals.size === 1 && JSON.parse([...vals.keys()][0]) != null && !f.auto) this.noteSpace(JSON.parse([...vals.keys()][0]));
      // the 0 °C bonus ocean that the engine places BEFORE the card's own tile (Nuclear Zone, Lava Flows: the tile
      // collects its +2) is asked first (a player: asking the tile first read as tile-first). The engine's first hex for
      // each tile hex says so (pre); the Hellas pole hex's own ocean comes after its tile, as the engine places it
      if (d === 'space' && vals.size > 1 && f.bo1 == null && f.cands.every((i) => L[i].k === AK.PLAY)) {
        if (!f.prev) {
          const reps = [...vals.entries()].map(([k, idxs]) => [JSON.parse(k), idxs[0]]).filter(([s]) => s != null);
          return this.askPlace({ idxs: reps.map(([, i]) => i), picks: [] }, (r) => { f.prev = new Map(reps.map(([s], j) => [s, r.each?.[j] || {}])); this.resolve(); });
        }
        const pv = [...f.prev.values()];
        if (pv.length && pv.every((r) => r.slot === 1 && r.pre)) {
          const union = [...new Set(pv.flatMap((r) => r.cand || []))];
          this.prompt(t('prompt.where', { what: esc(t('what.bonusOcean')) }), this.forced ? null : () => this.cancelFlow());
          this.board.highlight(union, (s) => {
            if (this.flow !== f) return;                  // (a tap from a flow that a new view already replaced)
            f.bo1 = s; f.picks = [s]; f.oceans.push(s);
            f.cands = f.cands.filter((i) => (f.prev.get(L[i].space)?.cand || []).includes(s));
            this.board.markPicked(s, 'ocean'); this.board.clearHighlight(); $('#prompt').classList.add('hidden'); this.resolve();
          }, 'ocean');
          this.placing = 'bonus ocean';
          return;
        }
      }
      // an attack (remove / steal / decrease production): the victim is always
      // chosen explicitly, even a single one, with what it loses -- and "take
      // nothing" where the card says "up to" (the session layer adds that move)
      if (d === 'atp' && !f.targetOk && f.cands.some((i) => L[i].atk)) {
        // Robotic Workforce: first which card to copy, then -- for a "decrease any production" box -- whom
        if (!f.cands.every((i) => L[i].atk)) {
          const rv = new Map();
          for (const i of f.cands) { const k = JSON.stringify(L[i].rtc ?? null); if (!rv.has(k)) rv.set(k, []); rv.get(k).push(i); }
          if (rv.size > 1) return this.choiceModal('rtc', rv);
        }
        const groups = new Map();
        for (const i of f.cands) { const a = L[i], key = JSON.stringify([a.atp ?? null, a.atc ?? null, a.steal ?? null, a.stealn ?? null, a.rfc ?? null]); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i); }
        const g0 = L[[...groups.values()][0][0]];
        if (groups.size > 1 || g0.atp != null || g0.rfc != null) return this.targetModal(groups);
        f.targetOk = true;          // nobody holds anything it could take: nothing to choose
      }
      // a choice the card offers that has only ONE legal answer here (the only card to put the animal on, one branch of
      // an either/or left) is still shown, as a one-button confirmation, never applied silently (a player; hard rule)
      // ([AUDIT1] a card play's colony too -- the tile Aridor adds, Ice Moon Colony's colony: with one tile left it went in unasked)
      if (vals.size === 1 && !f['ok_' + d] && ((d === 'rtc' || d === 'rtc2' || d === 'disc' || (d === 'tile' && L[f.cands[0]].k === AK.PLAY)) ? JSON.parse([...vals.keys()][0]) != null
        : d === 'or' && L[f.cands[0]].card != null && cardOrTitles(this.db.get(L[f.cands[0]].card))?.length > 1)) {
        f['ok_' + d] = true;
        let ask = true; try { ask = localStorage.getItem('confirm1') !== '0'; } catch {}
        if (ask) return this.choiceModal(d, vals);
        // the setting is off: apply it, but say what was chosen (a player: make it visible)
        const a0 = L[f.cands[0]], cd = a0.card != null ? this.db.get(a0.card) : null, v0 = JSON.parse([...vals.keys()][0]);
        const what = d === 'or' ? cardOrTitles(cd)?.[v0] : d === 'disc' ? t('choice.discard', { card: this.db.lname(v0[0]) }) : d === 'tile' ? `→ ${COLONY_NAMES[v0] || '?'}` : `→ ${this.db.lname(v0)}`;
        if (what) this.toast(`${cd ? cardName(cd) + ': ' : ''}${what}`);
      }
      if (vals.size <= 1 && !(f.auto && d === 'space' && JSON.parse([...vals.keys()][0]) != null)) continue;
      if (d === 'buy') { f.cands = vals.get('0') || vals.get('null') || [...vals.values()][0]; continue; }
      if (d === 'atp' && f.cands.every((i) => L[i].atc != null)) continue;      // the victim card names its owner
      // Virus-style cards: first WHAT to remove (plants vs animals), then from which card
      if (d === 'atc' && new Set(f.cands.map((i) => L[i].steal ?? null)).size > 1) continue;
      if (d === 'space') {
        const spaces = [...vals.keys()].map((k) => JSON.parse(k)).filter((s) => s != null);
        const a0 = L[f.cands[0]];
        const cd = a0.card != null ? this.db.get(a0.card) : null;
        const what = this.tileWhat(a0);
        const me0 = this.view.players[this.view.human];
        const tharsis = this.forced && what === 'city' && this.db.name(me0.corp) === 'Tharsis Republic';
        const whatL = cd && what === `${esc(cd.name)} tile` ? t('what.cardTile', { card: esc(cardName(cd)) }) : esc(t({ greenery: 'what.greenery', ocean: 'what.ocean', city: 'what.city' }[what] || 'what.tile'));
        // a card that places more oceans after this one (Giant Ice Asteroid): "Place ocean 1 of 3"
        const pv0 = f.prev && f.bo1 == null ? [...f.prev.values()][0] : null;
        const more = what === 'ocean' && pv0?.slot === 2 && pv0.left > 0 ? pv0.left : 0;
        this.prompt(tharsis ? t('prompt.tharsis', { card: esc(this.db.lname(me0.corp)) }) : more ? t('prompt.placeN', { what: esc(t('what.ocean')), i: f.oceans.length + 1, n: f.oceans.length + 1 + more, card: cd ? ` — ${esc(cardName(cd))}` : '' }) : t('prompt.where', { what: whatL }), this.forced ? null : () => this.cancelFlow());
        // (the tap is the player's choice: an auto-started flow must not ask for the same single hex again)
        this.board.highlight(spaces, (s) => { if (this.flow !== f) return; f.cands = vals.get(JSON.stringify(s)); f.auto = false; this.noteSpace(s); this.board.clearHighlight(); $('#prompt').classList.add('hidden'); this.resolve(); }, what.includes('city') ? 'city' : what.includes('greenery') ? 'greenery' : what.includes('ocean') ? 'ocean' : 'special');
        this.placing = what;
        return;
      }
      f['ok_' + d] = true;        // (chosen from several: no single-answer confirmation for this dimension afterwards)
      this.choiceModal(d, vals);
      return;
    }
    // one action left
    const a = L[f.cands[0]];
    // it hits the opponent: say so and let the player confirm
    // an attack always asks -- including when the only legal target is YOU
    // (Asteroid Mining Consortium with nobody else holding titanium production)
    const atkCard = a.card != null ? this.db.get(a.card) : null;
    const selfHit = a.atp === this.view.human && !!(atkCard?.atk?.length);
    if (a.atp != null && (a.atp !== this.view.human || selfHit) && !f.targetOk) {
      const tgt = this.view.players[a.atp], cd = atkCard;
      if (selfHit) {
        const hit = esc(tj(cd.atk.map(([r, n]) => t('atk.prodLoss', { n, res: resName(r) }))));
        this.flowModalOpen = true;
        this.modal((box) => {
          box.appendChild(h('h2', '', `${esc(cardName(cd))} → <span style="color:${PCOL[a.atp]}">${esc(t('atk.yourself'))}</span>`));
          box.appendChild(h('div', 'sub', `${t('atk.selfSub', { hit })}<br><span style="color:var(--faint)">${esc(cardDesc(cd))}</span>`));
          const foot = h('div', 'foot'); foot.appendChild(h('div', 'info', ''));
          const c = h('button', 'ghost', esc(t('btn.cancel'))); c.onclick = () => this.cancelFlow();
          const ok = h('button', 'primary', esc(t('btn.playAnyway'))); ok.onclick = () => { f.targetOk = true; this.closeModal(); this.resolve(); };
          foot.append(c, ok); box.appendChild(foot);
        });
        return;
      }
      const what = a.steal ? esc(t('atk.take', { n: a.stealn, res: tHas('rn.' + a.steal) ? t('rn.' + a.steal) : a.steal, who: this.pname(tgt.id), has: tgt.res[['megacredits', 'steel', 'titanium', 'plants', 'energy', 'heat'].indexOf(a.steal)] })) : esc(cd ? cardDesc(cd) || t('atk.targets') : t('atk.targets'));
      this.flowModalOpen = true;
      this.modal((box) => {
        box.appendChild(h('h2', '', `${esc(cd ? cardName(cd) : t('atk.attack'))} → <span style="color:${PCOL[a.atp]}">${esc(this.pname(tgt.id))}</span>`));
        const takes = a.steal ? '' : this.takenText(a, cd, tgt);
        box.appendChild(h('div', 'sub', `${what}${takes ? `<br><span style="color:var(--faint)">${takes}</span>` : ''}`));
        const foot = h('div', 'foot'); foot.appendChild(h('div', 'info', ''));
        const c = h('button', 'ghost', esc(t('btn.cancel'))); c.onclick = () => this.cancelFlow();
        const ok = h('button', 'primary', esc(t('btn.play'))); ok.onclick = () => { f.targetOk = true; this.closeModal(); this.resolve(); };
        foot.append(c, ok); box.appendChild(foot);
      });
      return;
    }
    const me = this.view.players[this.view.human];
    const cd = a.card != null ? this.db.get(a.card) : null;
    const canMetal = (a.bpay != null && ((a.bpay < 2 && me.res[a.bpay === 0 ? 1 : 2] > 0) || (me.res[5] > 0 && this.db.name(me.corp) === 'Helion'))) || a.pay && ((a.k === AK.PLAY && ((me.res[1] > 0 && cd?.tags.includes(0)) || (me.res[2] > 0 && cd?.tags.includes(1)))) || (me.res[5] > 0 && this.db.name(me.corp) === 'Helion'));   // steel/titanium only pay for playing a card
    const canCardRes = !!(a.pay?.crp?.length);          // microbes / floaters that can pay
    if (f.paid) return this.finishMove(f.cands[0], f.paid);    // paid before placing
    if (f.payAsked) return this.finishMove(f.cands[0], null);
    if (((canMetal || canCardRes) && a.k !== AK.SP) || this.helionHeatPays(a)) return this.askPayOpts(f.cands[0]);
    this.finishMove(f.cands[0], null);
  }

  placesNothing(a) { return a.k === AK.MS || a.k === AK.AW || a.k === AK.PASS || a.k === AK.END || (a.k === AK.SP && a.sp === 0); }
  // what a move's own hex holds (the prompt's words, the ghost tile)
  tileWhat(a0) {
    if (!a0) return 'tile';
    const cd = a0.card != null ? this.db.get(a0.card) : null;
    return a0.k === AK.PLANTS || (a0.k === AK.SP && a0.sp === 4) ? 'greenery' : a0.k === AK.SP && a0.sp === 3 ? 'ocean' : a0.k === AK.SP && a0.sp === 5 ? 'city'
      : cd?.city ? 'city' : cd?.greenery ? 'greenery' : cd?.ocean ? 'ocean' : cd ? `${esc(cd.name)} tile` : 'tile';
  }
  // the move's own hex is chosen (tapped, or the only one): an ocean there counts for the next hexes' +2
  noteSpace(s) {
    const f = this.flow;
    if (!f || f.spaceHex != null) return;
    // (anomaly 10-05 12:22Z, "can't access property card, t is undefined": a move index the list no longer has)
    const a = this.legal?.[f.cands?.[0]];
    if (!a) return;
    f.spaceHex = s; f.spaceKind = this.tileWhat(a);
    if (f.spaceKind === 'ocean') (f.oceans ||= []).push(s);
  }

  // ---- [S172] the move's other hexes, one at a time, from the engine (worker 'place' -> tw_place_*) ----------------
  // ask the worker about legal move msg.idx (or each of msg.idxs) with the payment chosen and the hexes picked so far;
  // fn gets the reply unless the flow has moved on
  askPlace(msg, fn) {
    const f = this.flow, req = (this.placeReq = (this.placeReq || 0) + 1);
    this.placeWait = { req, fn, f };
    this.worker.postMessage({ t: 'place', req, pay: f.paid || null, at: this.view?.moves, ...msg });
  }
  onPlace(m) {
    const w = this.placeWait;
    if (!w || m.req !== w.req || this.flow !== w.f) return;           // (a reply for a flow since cancelled or replaced)
    this.placeWait = null;
    if (m.stale) return this.cancelFlow();                             // (the worker had already left the position)
    w.fn(m);
  }
  // the next hex of the move (the first of the remaining moves stands for all: their targets / options change nothing
  // about the hexes; the final move is checked again in finishMove)
  stagePlace() {
    const f = this.flow;
    f.picks ||= [];
    this.askPlace({ idx: f.cands[0], picks: f.picks }, (r) => {
      if (r.done) { f.staged = true; f.stageIdx = f.cands[0]; f.stagePay = JSON.stringify(f.paid || null); return this.resolve(); }
      if (r.err) {
        report('place-refused', 'the engine refused a staged hex', { r, card: this.legal?.[f.cands[0]]?.card, picks: f.picks });
        this.toast(t('prompt.placeAgain'));
        return this.cancelFlow();
      }
      this.placePrompt(r);
    });
  }
  placePrompt(r) {
    const f = this.flow, a0 = this.legal[f.cands[0]], cd = a0.card != null ? this.db.get(a0.card) : null;
    // a GRANTED ocean (slot 1 / 3: the 0 °C step, the Hellas pole hex's paid ocean) is "the bonus ocean"; the card's own
    // next ocean (slot 2) is counted: "Place ocean 2 of 3"
    const label = r.slot !== 2 ? t('prompt.where', { what: esc(t('what.bonusOcean')) })
      : t('prompt.placeN', { what: esc(t('what.ocean')), i: f.oceans.length + 1, n: f.oceans.length + r.left, card: cd ? ` — ${esc(cardName(cd))}` : '' });
    this.prompt(label, this.forced ? null : () => this.cancelFlow());
    if (f.spaceHex != null && !f.spaceMarked) { f.spaceMarked = true; this.board.markPicked(f.spaceHex, ['city', 'greenery', 'ocean'].includes(f.spaceKind) ? f.spaceKind : 'special'); }
    // (even one candidate waits for the player's tap: never placed for them)
    this.board.highlight(r.cand, (s) => {
      f.picks.push(s); f.oceans.push(s);
      this.board.markPicked(s, 'ocean'); this.board.clearHighlight(); $('#prompt').classList.add('hidden'); this.stagePlace();
    }, 'ocean');
    this.placing = r.slot !== 2 ? 'bonus ocean' : 'ocean';
  }
  // the move, complete: with its staged hexes (checked again when the move or payment finally chosen differs from the
  // one they were asked for), else a plain or paid answer
  finishMove(idx, pay) {
    const f = this.flow;
    const plain = () => { this.flow = null; return pay ? this.answer({ a: 'pay', idx, pay }) : this.answer({ a: 'action', idx }); };
    if (!f?.picks?.length) {
      // (a move whose hexes were never asked -- staged for another candidate, or not at all -- is checked first: if it
      // places something after all, its hexes are asked now rather than the engine refusing the move)
      if (!f || this.placesNothing(this.legal[idx]) || (f.staged && f.stageIdx === idx && f.stagePay === JSON.stringify(pay || null))) return plain();
      return this.askPlace({ idx, pay: pay || null, picks: [] }, (r) => {
        if (r.done) return plain();
        if (r.err || !r.cand) { report('place-refused', 'the engine refused a staged hex', { r, card: this.legal?.[idx]?.card }); this.toast(t('prompt.placeAgain')); return this.cancelFlow(); }
        report('place-late', 'a move reached its answer with hexes never asked', { card: this.legal?.[idx]?.card, k: this.legal?.[idx]?.k });
        f.cands = [idx]; f.staged = false; f.picks = []; if (pay) { f.paid = pay; f.payAsked = true; }
        this.placePrompt(r);
      });
    }
    const send = () => this.answer({ a: 'place', idx, ...(pay ? { pay } : {}), picks: f.picks.slice() });   // (no pay key without one: the replay schema)
    if (f.stageIdx === idx && f.stagePay === JSON.stringify(pay || null)) return send();
    f.paid = pay || f.paid;
    this.askPlace({ idx, pay: pay || null, picks: f.picks }, (r) => {
      if (r.done) return send();
      report('place-recheck', 'the hexes picked do not complete the move finally chosen', { r, card: this.legal?.[idx]?.card, picks: f.picks });
      this.toast(t('prompt.placeAgain'));
      this.cancelFlow();
    });
  }

  // the worker's payment options for legal move idx; the reply is matched to the very move asked about
  askPayOpts(idx) {
    this.flow.payIdx = idx; this.flow.payAct = JSON.stringify(this.legal[idx]);
    this.worker.postMessage({ t: 'payopts', idx, at: this.view?.moves });
  }
  payModal(idx, po) {
    if (!this.flow || this.flow.payIdx !== idx || !this.legal?.[idx]) return;
    if (!po || po.stale) { this.cancelFlow(); return; }   // the worker had already left the position this was asked for
    // the move list changed while the options were on their way (a new view): idx may now be another move --
    // never answer it; the player starts the move again
    if (JSON.stringify(this.legal[idx]) !== this.flow.payAct) {
      report('pay-stale', 'the legal list changed under a pending payment', { k: this.legal[idx].k, was: this.flow.payAct?.slice(0, 200) });
      this.cancelFlow();
      return;
    }
    const opts = po.opts || [];
    const a = this.legal[idx], canon = a.pay || {};
    // cross-check: the executor's full price must be the printed cost less the engine's discounts
    if (po.base >= 0 && po.cost !== Math.max(0, po.base - po.disc)) report('pay-cost-mismatch', `${this.db.name(a.card)}: executor min ${po.cost}, printed ${po.base} - discount ${po.disc}`);
    if (!opts.length) report('pay-no-options', `${this.db.name(a.card)}: no payment option passed the executor`, { po, k: a.k, pay: a.pay, idx, snapshot: this.snapB64() });   // (the position, to reproduce it)
    if (opts.length <= 1) {
      // only one way to pay although the player holds metal the card can use and more M€ than it takes: a player saw
      // this (Cupola City, 19 M€ + 2 steel, straight to the hex) and it doesn't reproduce here -- send the position
      // (only when another split really exists: one metal fewer with the M€ to cover it, or one more where M€ was spent)
      const me0 = this.view.players[this.view.human], hv0 = po.have || {}, o0 = opts[0] || {}, mc0 = me0?.res?.[0] ?? 0;
      const sv0 = me0?.steelv ?? 2, tv0 = me0?.tiv ?? 3;
      const other = (o0.steel > 0 && mc0 >= o0.mc + sv0) || (o0.ti > 0 && mc0 >= o0.mc + tv0) || (o0.mc >= sv0 && (hv0.steel || 0) > (o0.steel || 0)) || (o0.mc >= tv0 && (hv0.ti || 0) > (o0.ti || 0));
      if (opts.length === 1 && po.cost > 0 && other) report('pay-single-option', `${this.db.name(a.card)}: one way to pay with ${me0.res[0]} M€ / ${hv0.steel || 0} steel / ${hv0.ti || 0} ti`, { po, k: a.k, pay: a.pay, idx, snapshot: this.snapB64() });
      // the one way to pay spends metal, heat or card resources: said in a note, not asked (a player
      // missed the choice for Nitrogen-Rich Asteroid -- 7 titanium was the only way with 2 M€)
      const o1 = opts[0];
      if (opts.length === 1 && (o1.steel || o1.ti || o1.heat || o1.k)) {
        const pr = [o1.mc ? `${o1.mc} M€` : '', o1.steel ? t('take.res', { n: o1.steel, res: resName(1) }) : '', o1.ti ? t('take.res', { n: o1.ti, res: resName(2) }) : '',
          o1.heat ? t('take.res', { n: o1.heat, res: resName(5) }) : '', o1.k && po.src ? t('choice.crpFrom', { n: o1.k, res: cresName(po.src.res, o1.k), card: this.db.lname(po.src.card) }) : ''].filter(Boolean);
        this.toast(t('pay.only', { card: this.db.lname(a.card), pay: tj(pr) }));
      }
      if (this.flow?.payFirst) { this.flow.payFirst = false; this.flow.paid = opts[0] || null; return this.resolve(); }
      return this.finishMove(idx, opts[0] || null);
    }
    this.payDialog({ title: t('pay.title', { cost: po.cost, card: this.db.lname(a.card) }), po, opts, canon, pick: (o) => this.payChosen(idx, o), cancel: () => this.cancelFlow() });
  }
  // the payment dialog: the quick choices and Custom amounts. po: { cost, have: {mc, steel, ti, heat, k}, base, disc, src },
  // opts: every split the engine accepts, canon: the suggested one (the engine's own: what TFMBot pays); pick(o) / cancel().
  // A card's payment (payModal) and Helion's research buy with heat (dialogs.js researchModal, S174)
  payDialog({ title, po, opts, canon, pick, cancel }) {
    const me = this.view.players[this.view.human];
    const src = po.src;                              // card resources that can pay (Psychrophiles microbes...)
    const RICON = { microbe: 'microbe', floater: 'floater', animal: 'animal', science: 'science' };
    const val = { mc: 1, steel: me.steelv ?? 2, ti: me.tiv ?? 3, heat: 1, k: src?.v || 0 };
    const worthOf = (o) => o.mc + o.steel * val.steel + o.ti * val.ti + o.heat + (o.k || 0) * val.k;
    const canonK = (canon.crp || []).reduce((n, c) => n + (c.n || 0), 0);
    const same = (o) => o.mc === (canon.mc || 0) && o.steel === (canon.steel || 0) && o.ti === (canon.ti || 0) && o.heat === (canon.heat || 0) && (o.k || 0) === canonK;
    opts.sort((x, y) => (y.mc - x.mc) || ((x.steel + x.ti + (x.k || 0)) - (y.steel + y.ti + (y.k || 0))));
    const icon = { mc: 'megacredit', steel: 'steel', ti: 'titanium', heat: 'heat', k: RICON[src?.res] || 'microbe' };
    this.flowModalOpen = true;
    this.modal((box) => {
      box.appendChild(h('h2', '', esc(title)));
      const why = po.base >= 0 && po.disc ? t('pay.why', { base: po.base, disc: po.disc, cost: po.cost }) : '';
      const metals = tj([(po.have?.steel ? t('pay.steelWorth', { n: val.steel }) : ''), (po.have?.ti ? t('pay.tiWorth', { n: val.ti }) : ''), (src ? t('pay.resWorth', { res: tHas('cres.' + src.res) ? cresName(src.res, 2) : src.res, card: this.db.lname(src.card), n: val.k }) : '')].filter(Boolean));
      box.appendChild(h('div', 'sub', `${why}${metals ? esc(metals[0].toLocaleUpperCase() + metals.slice(1)) + '. ' : ''}${esc(t('pay.choose'))}`));
      // three ways to pay: the suggested one (the engine's own rule, which is what TFMBot pays), keeping the other
      // resources (the most M€) and spending them (the least M€). Every other split: Custom amounts, below
      // the quick choices, as players think about paying (at most three): the suggested one, M€ only, then "as much of X
      // as it takes, the rest in M€" for each resource that can pay -- metal first, then card resources, then heat.
      // Every other mix: Custom amounts, below
      const maxOf = (key) => {
        const has = opts.filter((o) => (o[key] || 0) > 0);
        const pure = has.filter((o) => ['steel', 'ti', 'heat', 'k'].every((r) => r === key || !(o[r] || 0)));
        // (no split of that resource and M€ alone -- 1 microbe and too little M€ for the rest: Greenhouses 4 = 1 steel
        // + 1 microbe -- the split that spends the most of it, mixed: else it was only under Custom amounts)
        return (pure.length ? pure : has).sort((x, y) => (y[key] - x[key]) || (x.mc - y.mc))[0];
      };
      // (card resources the suggestion leaves unused -- metal covered the card -- come first among the rest: a player looked
      // for Psychrophiles' microbes there and found only steel splits)
      const order = src && !canonK ? ['k', 'steel', 'ti', 'heat'] : ['steel', 'ti', 'k', 'heat'];
      const shown = [opts.find(same), opts[0], ...order.map(maxOf)].filter((o, i, all) => o && all.indexOf(o) === i).slice(0, 3);
      const row = h('div', 'payopts');
      for (const o of shown) {
        const parts = [];
        if (o.mc) parts.push(`<span class="pp"><img src="${asset('res/megacredit.png')}">${o.mc}</span>`);
        if (o.steel) parts.push(`<span class="pp"><img src="${asset('res/steel.png')}">${o.steel}</span>`);
        if (o.ti) parts.push(`<span class="pp"><img src="${asset('res/titanium.png')}">${o.ti}</span>`);
        if (o.heat) parts.push(`<span class="pp"><img src="${asset('res/heat.png')}">${o.heat}</span>`);
        if (o.k) parts.push(`<span class="pp"><img src="${asset(`res/${icon.k}.png`)}">${o.k}</span>`);
        if (!parts.length) parts.push(`<span class="pp">${esc(t('pay.free'))}</span>`);
        const worth = worthOf(o);
        const b = h('button', 'abtn opt' + (same(o) ? ' rec' : ''), parts.join('') + `<small>${same(o) ? esc(t('pay.suggested')) : ''}${esc(t('pay.worth', { n: worth }))}${worth > po.cost ? ` (${esc(t('pay.overpays', { n: worth - po.cost }))})` : ''}</small>`);
        b.onclick = () => pick(o);
        row.appendChild(b);
      }
      box.appendChild(row);
      // or set the amounts yourself; the engine checks them when you pay
      const hv = po.have || {};
      const keys = ['steel', 'ti', 'heat', 'k'].filter((k) => hv[k] > 0);
      const cur = { mc: 0, steel: 0, ti: 0, heat: 0, k: 0, ...(opts.find(same) || opts[0]) };
      const custom = h('div', 'paycustom');
      const payBtn = h('button', 'primary', esc(t('btn.pay')));
      const status = h('span', 'pcs', '');
      const refresh = () => {
        custom.querySelectorAll('[data-k]').forEach((e) => { e.textContent = cur[e.dataset.k]; });
        const worth = worthOf(cur);
        const short = po.cost - worth;
        status.innerHTML = short > 0 ? `<b style="color:#ff8a8a">${esc(t('pay.short', { n: short }))}</b>` : worth > po.cost ? `${esc(t('pay.worth', { n: worth }))} · <span style="color:#ffc46b">${esc(t('pay.overpays', { n: worth - po.cost }))}</span>` : `${esc(t('pay.worth', { n: worth }))} ✓`;
        payBtn.disabled = short > 0 || cur.mc > (hv.mc ?? 0);
      };
      const autoMc = () => { cur.mc = Math.max(0, po.cost - (worthOf(cur) - cur.mc)); };
      custom.appendChild(h('div', 'pch', esc(t('pay.custom'))));
      for (const k of ['mc', ...keys]) {
        const cell = h('div', 'pcell', `<img src="${asset(`res/${icon[k]}.png`)}" alt="" title="${esc(k === 'k' ? this.db.lname(src.card) : resName({ mc: 0, steel: 1, ti: 2, heat: 5 }[k]))}">`);
        const dn = h('button', 'ghost', '−'), up = h('button', 'ghost', '+');
        const max = k === 'mc' ? hv.mc : hv[k];
        dn.onclick = () => { if (cur[k] > 0) { cur[k]--; if (k !== 'mc') autoMc(); refresh(); } };
        up.onclick = () => { if (cur[k] < max) { cur[k]++; if (k !== 'mc') autoMc(); refresh(); } };
        const n = h('span', 'pn', ''); n.dataset.k = k;
        cell.append(dn, n, up, h('small', '', `/ ${max}`));
        custom.appendChild(cell);
      }
      payBtn.onclick = () => pick({ mc: cur.mc, steel: cur.steel, ti: cur.ti, heat: cur.heat, k: cur.k });
      custom.append(status, payBtn);
      box.appendChild(custom);
      refresh();
      const foot = h('div', 'foot'); foot.appendChild(h('div', 'info', ''));
      const c = h('button', 'ghost', esc(t('btn.cancel'))); c.onclick = () => cancel(); foot.appendChild(c);
      box.appendChild(foot);
    });
  }

  cancelFlow() {
    if (this.view && this.fgAuto === this.view.moves) this.fgSkip = this.view.moves;   // declined the auto-started final greenery
    this.flow = null; this.placeWait = null; this.board.clearHighlight(); this.board.clearPicked(); $('#prompt').classList.add('hidden'); this.closeModal(); this.setupDecision();
  }
}
