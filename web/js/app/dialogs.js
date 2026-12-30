// dialogs.js -- App's decision dialogs: setup, draft, research, keeps and buys, triggers, attack targets and
// other choices, plus the modal / card-picker machinery they share. setupDecision() opens the one the view asks for.
import { has as tHas, t, tj, tw } from '../i18n.js';
import { actionOptIcons, cardActions, cardDesc, cardEl, cardName, cardOrTitles, cardProd } from '../cards/cards.js';
import { $, h, esc } from '../dom.js';
import { D, AK, trigLater, trigKey, COLONY_NAMES } from '../protocol.js';
import { PCOL, REPLAY, cresName, critName, draftNext, maName, resName, seatOrder, veOptions } from './shared.js';
import { CARDS_LIST_CORPS } from './content.js';
import { asset } from '../assets.js';
import { turChoice, turOrLabel, turSetupParty } from './turmoil_view.js';

export class AppDialogs {
  // "Remove 5 plants from TFMBot (has 7)" / "Remove 2 animals from TFMBot's Small Animals"
  // What the opponent has OF WHAT THIS PLAY TAKES (and nothing else): the
  // attack clause of the card text names the resources / production removed.
  takenBits(a, cd, tgt) {
    if (!cd || !tgt) return [];
    const text = a.k === AK.BLUE ? (cd.actions || [])[a.ai || 0] || '' : cd.description || '';    // (the English rules text: parsed, not shown)
    const clause = (text.match(/\b(remove|decrease|steal|reduce)\b[^.]*/i) || [''])[0];
    const R = { 'M€': 0, megacredit: 0, steel: 1, titanium: 2, plant: 3, energy: 4, heat: 5 };
    const bits = [];
    for (const m of clause.matchAll(/any (M€|steel|titanium|plant|energy|heat) production|(\d+) (M€|steel|titanium|plants?|energy|heat)\b/gi)) {
      if (m[1]) { const r = R[m[1]]; bits.push(t('take.prod', { n: tgt.prod[r], res: resName(r) })); }
      else { const r = R[m[3].replace(/s$/, '')]; bits.push(t('take.res', { n: tgt.res[r], res: resName(r) })); }
    }
    return [...new Set(bits)];
  }
  takenText(a, cd, tgt) {
    const bits = this.takenBits(a, cd, tgt);
    return bits.length ? tw('take.has', { who: esc(this.pname(tgt.id)), list: tj(bits) }, tgt.id === this.view.human) : '';
  }
  stealText(a) {
    if (!a || !a.steal) return t('steal.nothing');
    const tgt = a.atp != null ? this.view.players[a.atp] : null, mine = tgt && tgt.id === this.view.human;
    const who = tgt ? (mine ? t('steal.yourself') : this.pname(tgt.id)) : '';
    const stock = ['megacredits', 'steel', 'titanium', 'plants', 'energy', 'heat'].indexOf(a.steal);
    const has = tgt && stock >= 0 ? t('steal.has', { n: tgt.res[stock] }) : '';
    const from = a.atc != null ? (mine ? t('steal.yourCard', { card: this.db.lname(a.atc) }) : t('steal.theirCard', { who, card: this.db.lname(a.atc) })) : who;
    return t('steal.upTo', { n: a.stealn, res: tHas('rn.' + a.steal) ? t('rn.' + a.steal) : a.steal, from, has });
  }
  // one attack target as a choice: who / which card, and what it loses
  // (a.atk = [kind, res, n, upTo] from the session layer: 1 production steps,
  // 2 stock removal, 3 steal, 4 resources off a card)
  targetText(a) {
    const me = this.view.human, db = this.db, [kind, r0, n0] = a.atk || [0, -1, 0];
    if (a.atp == null && a.rfc == null) return t('atk.skip');
    const RN = ['megacredits', 'steel', 'titanium', 'plants', 'energy', 'heat', 'animal', 'fighter', 'microbe', 'science', 'floater'];
    const r = r0 >= 0 ? r0 : RN.indexOf(a.steal ?? ''), n = a.stealn || n0;
    const vc = a.atc ?? a.rfc;
    if (vc != null) {
      const own = this.view.players.find((pl) => pl.played.includes(vc) || pl.corp === vc);
      const from = own?.id === me ? t('steal.yourCard', { card: db.lname(vc) }) : t('steal.theirCard', { who: this.pname(own ? own.id : a.atp), card: db.lname(vc) });
      const res = r > 5 ? cresName(RN[r], n) : resName(r), has = t('steal.has', { n: own?.cres?.[vc] ?? 0 });
      return a.atk?.[3] ? t('steal.upTo', { n, res, from, has }) : `${from.charAt(0).toLocaleUpperCase()}${from.slice(1)} — −${n} ${res}${has}`;     // Predators / Ants: exactly one
    }
    const pl = this.view.players[a.atp], mine = a.atp === me;
    if (kind === 1) return `${this.pname(a.atp)}${mine ? t('choice.yourselfSuffix') : ''}: ${t('atk.prodLoss', { n, res: resName(r) })} — ${t('take.hasShort', { list: t('take.prod', { n: pl.prod[r], res: resName(r) }) })}`;
    const who = mine ? t('steal.yourself') : this.pname(a.atp);
    if (kind === 3) return t('atk.take', { n, res: resName(r), who, has: pl.res[r] });
    const s = t('steal.upTo', { n, res: resName(r), from: who, has: t('steal.has', { n: pl.res[r] }) });
    // counted after the card's own tiles (Giant Ice Asteroid's oceans feed Arctic Algae)
    return a.rm && a.rm[1] !== Math.min(n, pl.res[r]) ? `${s} — ${t('choice.loses', { n: a.rm[1], res: resName(r) })} ${t('choice.afterTiles')}` : s;
  }
  // the option's picture: what it takes, as the resource's icon with "−n" (a production box when production steps are
  // lost; the card resource's icon when taking from a card), or ✕ for "take nothing" (user: icons, bigger text)
  targetIcon(a) {
    if (a.atp == null && a.rfc == null) return '<span class="tic skip">✕</span>';
    const [kind, r0, n0] = a.atk || [0, -1, 0];
    const RN = ['megacredits', 'steel', 'titanium', 'plants', 'energy', 'heat', 'animal', 'fighter', 'microbe', 'science', 'floater'];
    const r = r0 >= 0 ? r0 : RN.indexOf(a.steal ?? ''), n = a.stealn || n0;
    const file = r >= 0 && r <= 5 ? ['megacredit', 'steel', 'titanium', 'plant', 'power', 'heat'][r] : { 6: 'animal', 8: 'microbe', 9: 'science', 10: 'floater' }[r];
    if (!file) return '';
    return `<span class="tic${kind === 1 ? ' prod' : ''}"><img src="${asset(`res/${file}.png`)}" alt=""><b>−${n}</b></span>`;
  }
  targetModal(groups) {
    const f = this.flow, L = this.legal, me = this.view.human;
    const opts = [...groups.values()].map((idxs) => ({ idxs, a: L[idxs[0]] }));
    const a0 = opts[0].a, cd = a0.card != null ? this.db.get(a0.card) : null;
    if (cd && a0.k === AK.PLAY && this.hr && a0.card === this.hr.card) return this.hrModal(groups, cd);
    const hits = opts.filter((o) => o.a.atp != null || o.a.rfc != null);
    const onCards = hits.every((o) => o.a.atc != null || o.a.rfc != null);
    const upTo = opts.some((o) => o.a.atk?.[3]);
    // the only victim is you (Asteroid Mining Consortium with nobody else holding titanium production)
    const selfOnly = hits.length && hits.every((o) => o.a.atp === me && o.a.rfc == null && o.a.atc == null) && !upTo;
    const note = selfOnly ? t('atk.selfSub', { hit: esc(t('atk.prodLoss', { n: a0.atk[2], res: resName(a0.atk[1]) })) }) : esc(t(upTo ? 'atk.optional' : 'atk.mandatory'));
    this.flowModalOpen = true;
    this.modal((box) => {
      box.appendChild(h('h2', '', `${esc(cd ? cardName(cd) : t('atk.attack'))} — ${esc(t(onCards ? 'choice.t.atc' : 'choice.t.atp'))}`));
      const text = cd ? (a0.k === AK.BLUE ? cardActions(cd)[a0.ai ?? 0] : cardDesc(cd)) || '' : '';
      box.appendChild(h('div', 'sub', `${text ? `<span style="color:var(--faint)">${esc(text)}</span><br>` : ''}${note}`));
      const el = h('div', 'opts tgt'), recOpts = [];
      for (const { idxs, a } of opts) {
        const b = h('button', 'abtn opt', `${this.targetIcon(a)}<span class="nm">${esc(this.targetText(a))}</span>`);
        const vp = a.atp ?? (a.rfc != null ? this.view.players.find((pl) => pl.played.includes(a.rfc) || pl.corp === a.rfc)?.id : null);
        if (vp != null) b.style.borderColor = PCOL[vp];
        b.onclick = () => { f.cands = idxs; f.targetOk = true; this.closeModal(); this.resolve(); };
        recOpts.push({ el: b, idxs });
        el.appendChild(b);
      }
      box.appendChild(el);
      const c = h('button', 'ghost', esc(t('btn.cancel')));
      c.onclick = () => this.cancelFlow();
      const foot = h('div', 'foot'); foot.appendChild(h('div', 'info', '')); foot.appendChild(c); this.flowRecInFoot(foot, recOpts); box.appendChild(foot);
    });
  }
  // [S175] Hired Raiders on tfmbot.com (owner's ruling): "steal UP TO 2 steel or 3 M€" takes what the player has, up to
  // that, from a player who has some -- you too, listed last (your own M€ counts after paying the card) -- and there is
  // no "take nothing". EVERY player gets a row with both steals, each showing what it would take; one that can't be
  // picked is greyed out with the engine's own reason (the worker's tw_hr_targets_json: the function the move list and
  // the executor use, so the dialog can't disagree with them), so with several opponents the player sees why one of
  // them can't be picked. A steal is enabled only when the move list holds it, and its amount is that move's.
  hrModal(groups, cd) {
    const f = this.flow, L = this.legal, me = this.view.human, hr = this.hr;
    const moves = new Map();          // "player:resource" -> that steal's legal moves
    for (const idxs of groups.values()) { const a = L[idxs[0]]; if (a.atp != null && a.steal) moves.set(`${a.atp}:${a.steal}`, idxs); }
    const order = [...this.seatsYouFirst().slice(1), me];
    this.flowModalOpen = true;
    this.modal((box) => {
      box.appendChild(h('h2', '', `${esc(cardName(cd))} — ${esc(t('choice.t.atp'))}`));
      box.appendChild(h('div', 'sub', `<span style="color:var(--faint)">${esc(cardDesc(cd) || '')}</span><br>${esc(t('hr.note'))}`));
      const el = h('div', 'opts tgt hr'), recOpts = [];
      for (const pid of order) {
        const row = hr.p.find((x) => x.id === pid), pl = this.view.players[pid];
        if (!row || !pl) continue;
        const mine = pid === me, r = h('div', 'hrrow');
        r.dataset.p = pid;
        r.style.borderLeftColor = PCOL[pid];
        const has = tj(row.o.map((o) => t('take.res', { n: pl.res[o.r], res: resName(o.r) })));
        r.appendChild(h('div', 'who', `<b style="color:${PCOL[pid]}">${esc(mine ? t('hr.you') : this.pname(pid))}</b><small>${esc(t('take.hasShort', { list: has }))}</small>`));
        for (const o of row.o) {
          const idxs = moves.get(`${pid}:${o.rn}`), n = idxs ? L[idxs[0]].stealn || o.take || o.need : o.need;   // (what this steal takes: the move's amount = the engine's take)
          const label = idxs ? t('hr.steal', { n, res: resName(o.r) }) : this.hrWhy(o, mine);
          const b = h('button', 'abtn opt', `${this.targetIcon({ atp: pid, atk: [3, o.r, n, 0] })}<span class="nm">${esc(label)}</span>`);
          b.dataset.res = o.rn;
          if (idxs) { b.onclick = () => { f.cands = idxs; f.targetOk = true; this.closeModal(); this.resolve(); }; recOpts.push({ el: b, idxs }); }
          else { b.disabled = true; b.title = label; }
          r.appendChild(b);
        }
        el.appendChild(r);
      }
      box.appendChild(el);
      const c = h('button', 'ghost', esc(t('btn.cancel')));
      c.onclick = () => this.cancelFlow();
      const foot = h('div', 'foot'); foot.appendChild(h('div', 'info', '')); foot.appendChild(c); this.flowRecInFoot(foot, recOpts); box.appendChild(foot);
    });
  }
  // why one Hired Raiders steal can't be picked: none of it (yours: none left after paying the card), or protected
  hrWhy(o, mine) {
    if (o.why === 1) return mine && o.r === 0 && o.have + (this.hr?.spent || 0) > 0 ? t('hr.afterPay', { res: resName(0) }) : t('hr.none', { res: resName(o.r) });
    if (o.why === 2) return t('hr.protected', { res: resName(o.r) });
    return t('why.notNow');
  }

  // [S164] a corporation's first action may be skipped by passing: the generation ends for you and the first action
  // stays available at your next turn. Every first-action dialog / prompt gets this button when the list offers Pass
  passFirstBtn(cls = 'ghost') {
    const b = h('button', cls, esc(t('fa.pass')));
    b.title = t('fa.passTitle');
    b.onclick = () => { this.closeModal(); this.board.clearHighlight(); $('#prompt').classList.add('hidden'); this.flow = null; this.startFlow('pass'); };
    return b;
  }
  // Vitor's first action: fund one award free -- front and centre
  freeAwardModal(keys, canPass) {
    const v = this.view;
    this.flowModalOpen = true;
    this.modal((box) => {
      box.appendChild(h('h2', '', esc(t('vitor.title'))));
      box.appendChild(h('div', 'sub', esc(t('vitor.sub'))));
      const row = h('div', 'opts awpick'), recOpts = [], ent = this.entries();
      v.aw.forEach((w, i) => {
        const key = 'aw:' + (v.map * 5 + i);
        if (!keys.includes(key)) return;
        const vals = this.seatsYouFirst().map((p) => `<span style="color:${PCOL[p]}">${esc(this.pname(p))} ${w.v[p]}</span>`).join(' · ');
        const b = h('button', 'abtn opt', `<span class="nm">${esc(maName(w.name))}</span><small>${esc(critName(w.crit))}</small><small>${vals}</small>`);
        b.onclick = () => { this.closeModal(); this.startFlow(key); };
        row.appendChild(b); recOpts.push({ el: b, idxs: ent.get(key) || [] });
      });
      box.appendChild(row);
      const foot = h('div', 'foot'); foot.appendChild(h('div', 'info', '')); if (canPass) foot.appendChild(this.passFirstBtn()); this.flowRecInFoot(foot, recOpts); box.appendChild(foot);
    });
  }

  // A corporation's first action in generation 1 (it uses one of the turn's two actions): Inventrix draws
  // 3 cards; Valley Trust plays 1 of the 3 preludes it drew (one it can't play is discarded for 15 M€)
  firstActionModal(keys, canPass) {
    const v = this.view, me = v.players[v.human], L = this.legal, ent = this.entries();
    const ids = keys.filter((k) => k.startsWith('card:')).map((k) => +k.slice(5));
    this.forced = true;
    if (ids.length === 1 && ids[0] === me.corp) {
      // what the corporation's own first action does (a player: Aridor's read "draw 3 cards", Inventrix's)
      const [sub, btn] = { Inventrix: ['fa.inventrix', 'fa.draw'], Aridor: ['fa.aridor', 'fa.aridorGo'], Poseidon: ['fa.poseidon', 'fa.poseidonGo'], Celestic: ['fa.celestic', 'fa.celesticGo'] }[this.db.name(me.corp)] || ['fa.generic', 'fa.go'];
      this.flowModalOpen = true;
      return this.modal((box) => {
        box.appendChild(h('h2', '', esc(t('fa.title', { card: this.db.lname(me.corp) }))));
        box.appendChild(h('div', 'sub', esc(t(sub))));
        const foot = h('div', 'foot'); foot.appendChild(h('div', 'info', ''));
        const go = h('button', 'primary', esc(t(btn))); go.onclick = () => { this.closeModal(); this.startFlow('card:' + me.corp); };
        if (canPass) foot.append(this.passFirstBtn());
        foot.append(go); box.appendChild(foot);
      });
    }
    const fz = new Set(ids.filter((c) => (ent.get('card:' + c) || []).some((i) => L[i].fz)));
    this.infoFn = (sel) => [...sel].filter((c) => fz.has(c)).map((c) => esc(t('vt.fizzle', { card: this.db.lname(c) }))).join('');
    this.okFn = null;
    this.footFn = (foot) => { if (canPass) foot.appendChild(this.passFirstBtn()); this.flowRecInFoot(foot, [...document.querySelectorAll('#modal .cards > [data-id]')].map((el) => ({ el, idxs: ent.get('card:' + el.dataset.id) || [] }))); };
    return this.pickModal(esc(t('vt.title')), esc(t('vt.sub')), ids, 1, 1, (sel) => this.startFlow('card:' + sel[0]));
  }

  // "TFMBot's pick" inside a choice made in the middle of a move (attack target, either/or option, which card...):
  // the hint search (the same advice as the bar's 💡) for the whole move, then the option holding the bot's move is
  // lit up -- or, when the bot would do something else entirely, the dialog says what. opts: [{ el, idxs }]
  flowRecInFoot(foot, opts) {
    const rb = h('button', 'ghost bot-aid', esc(t('rec.pick')));
    rb.title = t('rec.flowTitle');
    const info = foot.querySelector('.info');
    rb.onclick = () => {
      rb.disabled = true; rb.textContent = t('rec.thinking');
      this.recFlow = { el: rb, fn: (idx) => {
        rb.disabled = false; rb.textContent = t('rec.pick');
        const hit = opts.find((o) => o.idxs.includes(idx));
        opts.forEach((o) => { o.el.style.outline = o === hit ? '2px solid #fff27a' : ''; o.el.style.outlineOffset = o === hit ? '1px' : ''; });
        if (!hit && info && idx >= 0 && this.legal?.[idx]) info.textContent = t('rec.elsewhere', { act: this.actText(this.legal[idx]) });
      } };
      this.worker.postMessage({ t: 'hint' });
    };
    foot.insertBefore(rb, foot.children[1] || null);
  }

  // An Undo button inside a decision dialog that follows your own move (a trigger choice, a buy, a keep): the dialog
  // covers the screen, so the bar's Undo can't be reached -- a player couldn't take back a play that raised a
  // Viral Enhancers choice. Takes back the move that opened it, like the bar's button.
  // Insulation's "any number of steps" (owner: like the payment's custom amounts, not a button per step): a number to
  // type or step with − / +, an All shortcut, then Play. TFMBot's pick fills the number in
  stepsModal(vals) {
    const f = this.flow, db = this.db, a0 = this.legal[f.cands[0]];
    const by = new Map([...vals].map(([k, idxs]) => [JSON.parse(k), idxs]).filter(([x]) => x != null));
    const xs = [...by.keys()].sort((x, y) => x - y), min = xs[0], max = xs[xs.length - 1];
    const src = a0.card != null ? db.get(a0.card) : null;
    let cur = min;
    this.flowModalOpen = true;
    this.modal((box) => {
      box.appendChild(h('h2', '', esc(t('choice.t.pss'))));
      box.appendChild(h('div', 'sub', src ? esc(cardName(src)) + (cardDesc(src) ? ' — ' + esc(cardDesc(src)) : '') : ''));
      const row = h('div', 'paycustom steps');
      const dn = h('button', 'ghost', '−'), up = h('button', 'ghost', '+'), all = h('button', 'ghost', esc(t('steps.all', { n: max })));
      const inp = h('input', 'pn');
      Object.assign(inp, { type: 'number', min, max, step: 1, inputMode: 'numeric' });
      const go = h('button', 'primary', esc(t('btn.play')));
      const set = (x) => { cur = Math.max(min, Math.min(max, Math.round(+x) || min)); inp.value = cur; go.disabled = !by.has(cur); };
      dn.onclick = () => set(cur - 1); up.onclick = () => set(cur + 1); all.onclick = () => set(max);
      inp.oninput = () => { const x = Math.round(+inp.value); go.disabled = !by.has(x); if (by.has(x)) cur = x; };
      inp.onchange = () => set(inp.value);
      inp.onkeydown = (e) => { if (e.key === 'Enter' && !go.disabled) go.click(); };
      go.onclick = () => { if (!by.has(cur)) return; f.cands = by.get(cur); f.ok_pss = true; this.closeModal(); this.resolve(); };
      row.append(dn, inp, up, h('small', '', `/ ${max}`), all, go);
      box.appendChild(row);
      set(min);
      const foot = h('div', 'foot'), info = h('div', 'info', '');
      foot.appendChild(info);
      const rb = h('button', 'ghost bot-aid', esc(t('rec.pick')));
      rb.title = t('rec.flowTitle');
      rb.onclick = () => {
        rb.disabled = true; rb.textContent = t('rec.thinking');
        this.recFlow = { el: rb, fn: (idx) => {
          rb.disabled = false; rb.textContent = t('rec.pick');
          const x = [...by].find(([, ids]) => ids.includes(idx))?.[0];
          if (x != null) { set(x); inp.style.outline = '2px solid #fff27a'; } else if (idx >= 0 && this.legal?.[idx]) info.textContent = t('rec.elsewhere', { act: this.actText(this.legal[idx]) });
        } };
        this.worker.postMessage({ t: 'hint' });
      };
      const c = h('button', 'ghost', esc(t('btn.cancel'))); c.onclick = () => this.cancelFlow();
      foot.append(rb, c);
      box.appendChild(foot);
      // (ready to type on a keyboard; a phone keeps its on-screen keyboard down until the field is tapped)
      if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => { try { inp.focus({ preventScroll: true }); inp.select(); } catch {} }, 50);
    });
  }

  undoInFoot(foot) {
    if (!this.canUndo) return;
    const b = h('button', 'ghost', esc(t('btn.undo')));
    b.onclick = () => { this.closeModal(); $('#btn-undo').click(); };
    foot.appendChild(b);
  }

  // ---------------------------------------------------------------- decisions
  setupDecision() {
    if (this.choosingMap) return;             // the map menu stays up until a map is picked
    if (this.tut?.holdSetup()) return;        // the tutorial's opening slides come first (tutorial.js)
    const v = this.view;
    this.board.clearHighlight();
    $('#prompt').classList.add('hidden');
    if (REPLAY != null) return;               // a replay shows what was offered and chosen (replay/replay.js), never a live prompt
    if (v.pending.player !== v.human || this.awaitingConfirm || this.finishing) { if (!this.flowModalOpen) this.closeModal(); return; }   // (finishing: TFMBot answers, no dialog)
    // a public reveal (Experimental Forest, Acquired Space Agency...) stays up until the player dismisses it: their next
    // decision -- a tile to place, the next prelude, a dialog -- waits for that, so the revealed cards can be read first
    // (user: the greenery placement hid them straight away). The button then says what it does: "Continue"
    const st = this.stickyTray;
    if (st?.isConnected && !st.dataset.out) {
      st.__then = () => this.setupDecision();
      const b = st.querySelector('.rvdismiss'); if (b) b.textContent = t('btn.continueReveal');
      return;
    }
    switch (v.pending.kind) {
      case D.SETUP: return this.setupModal();
      case D.TILE: return this.tilePrompt();
      case D.PRELUDE_PLAY: return this.preludePlayModal();
      case D.BONUS: this.infoFn = null; this.okFn = null; return this.pickModal(esc(t('vt.title')), esc(t('vt.sub')), v.pending.cards, 1, 1, (sel) => this.answer({ a: 'card', card: sel[0] }), null, true);
      case D.DRAFT: return this.draftModal();
      case D.RESEARCH: return this.researchModal();
      case D.PLAY_PRELUDE: {
        this.infoFn = null; this.okFn = null;
        const n = v.pending.cards.length;
        return this.pickModal(esc(t(n > 1 ? 'pp.title' : 'pp.titleLast')), esc(t(n > 1 ? 'pp.sub' : 'pp.subLast')), v.pending.cards, 1, 1, (sel) => this.answer({ a: 'card', card: sel[0] }), null, true);   // (✨ TFMBot's pick)
      }
      case D.KEEP: {
        const k = v.pending.keep;
        this.footFn = (foot) => this.undoInFoot(foot);
        this.infoFn = (sel) => esc(t('keep.info', { n: sel.size, k }));
        this.okFn = (sel) => sel.size === k;
        return this.pickModal(esc(t('keep.title', { n: k })), esc(t('keep.sub', { card: this.db.lname(v.pending.ksrc ?? v.last.card) })), v.pending.cards, k, k, (sel) => this.answer({ a: 'keep', cards: sel }), null, true);
      }
      case D.TRIGGER: return this.triggerModal();
      case D.BUY: {
        const b = v.pending.buy, src = this.db.lname(b.src);
        this.flowModalOpen = true;
        return this.modal((box) => {
          box.appendChild(h('h2', '', esc(t('buy.title', { card: src }))));
          box.appendChild(h('div', 'sub', esc(t(b.can ? 'buy.sub' : 'buy.cant'))));
          const row = h('div', 'cards'); row.appendChild(cardEl(this.db.get(b.card), { big: true, discount: this.discOf(b.card) })); box.appendChild(row);
          const foot = h('div', 'foot'); foot.appendChild(h('div', 'info', ''));
          const no = h('button', 'ghost', esc(t('btn.discard'))); no.onclick = () => this.answer({ a: 'buy', yes: 0 });
          const yes = h('button', 'primary', esc(t('buy.btn'))); yes.disabled = !b.can; yes.onclick = () => this.answer({ a: 'buy', yes: 1 });
          this.undoInFoot(foot);
          // TFMBot's pick: buy or discard, the better of the two outcomes by the evaluator (worker.js buyhint; a player)
          if (b.can) {
            const rb = h('button', 'ghost bot-aid', esc(t('rec.pick'))); rb.title = t('rec.flowTitle');
            rb.onclick = () => {
              rb.disabled = true; rb.textContent = t('rec.thinking');
              this.buyRec = (pick) => {
                rb.disabled = false; rb.textContent = t('rec.pick');
                for (const [el, v] of [[yes, 1], [no, 0]]) { el.style.outline = pick === v ? '2px solid #fff27a' : ''; el.style.outlineOffset = pick === v ? '1px' : ''; }
              };
              this.worker.postMessage({ t: 'buyhint' });
            };
            foot.appendChild(rb);
          }
          foot.append(no, yes); box.appendChild(foot);
        });
      }
      case D.ACTION: case D.FG: {
        this.closeModal();
        // [Colonies] a colony's bonus to answer (a Pluto colony's discard, a Titan / Enceladus / Miranda colony's card to
        // add to): it is the only move, and it is asked here -- a flow started elsewhere was closed by this very step,
        // leaving nothing to do
        if (this.legal?.length && this.legal.every((a) => a.k === AK.COL_BONUS)) return this.colBonusModal();
        // [Turmoil] a decision the Turmoil step owes (an event's ocean, resources, discard...): asked the same way
        if (this.legal?.length && this.legal.every((a) => a.k === AK.TCHOICE)) return turChoice(this);
        // a forced move (Tharsis Republic's first city, ...): no menu, go
        // straight to it
        const keys = [...this.entries().keys()], L = this.legal || [];
        // [S164] the first-action lists may also offer Pass (last): the detectors look at the rest
        const nk = keys.filter((k) => k !== 'pass'), La = L.filter((a) => a.k !== AK.PASS), canPass = nk.length < keys.length;
        this.forcedPass = false;
        if (v.pending.kind === D.ACTION && nk.length && nk.every((k) => k.startsWith('aw:'))) return this.freeAwardModal(nk, canPass);
        // a corporation's first action (Inventrix / Valley Trust): the only move, still the player's own tap
        if (v.pending.kind === D.ACTION && La.length && La.every((a) => a.k === AK.PLAY && a.free) && !this.flow) return this.firstActionModal(nk, canPass);
        // Valley Trust's Eccentric Sponsor / Ecology Experts: the card play it grants (no end turn, no pass)
        if (v.pending.kind === D.ACTION && L.length && L.every((a) => a.k === AK.PLAY && !a.free) && !this.flow) return this.preludePlayModal();
        // a corporation's FREE first action that is the only move besides Pass (Tharsis Republic's first city) goes
        // straight to its board pick, which still waits for the player's tap. Nothing else is ever started for the
        // player: with [sell the last card, pass] the sale used to start and answer by itself (a player, c0081c2)
        if (v.pending.kind === D.ACTION && nk.length === 1 && La.length && La.every((a) => a.free) && !this.flow) { this.forced = true; this.forcedPass = canPass; this.startFlow(nk[0]); }
        // final greenery: straight to the board (Cancel on the prompt skips it)
        if (v.pending.kind === D.FG && keys.includes('plants') && !this.flow && this.fgSkip !== v.moves) { this.fgAuto = v.moves; this.startFlow('plants', true); }
        // nothing to place (too few plants, or no legal hex): there is no choice, so no "Done" to press (user request)
        if (v.pending.kind === D.FG && !keys.includes('plants') && keys.includes('pass') && !this.flow && this.fgNone !== v.moves) { this.fgNone = v.moves; this.startFlow('pass'); }
        return;
      }
    }
  }

  // A tag trigger with a real choice (the engine applied the default: the
  // first button). Olympus Conference / Mars University / Viral Enhancers.
  triggerModal() {
    const v = this.view, tg = v.pending.trig, db = this.db;
    const src = db.get(tg.src), played = db.get(tg.card), E = { VE: 1, OC: 2, MU: 3 };
    const kind = src.name === 'Olympus Conference' ? E.OC : src.name === 'Mars University' ? E.MU : E.VE;
    // (tk: the firing this dialog answers -- Olympus Conference then Mars University on one science tag come at the same
    // move count, so a second tap on the first dialog's Draw reached the second as a discard with no card: anomaly 11-13 00:26Z, iPad)
    const tk = trigKey(v);
    const of = tg.n > 1 ? ` <span style="color:var(--faint)">${esc(t('trig.of', { i: tg.i + 1, n: tg.n }))}</span>` : '';
    const sn = cardName(src), pn = cardName(played);
    if (kind === E.MU) {
      const me = v.players[v.human];
      this.infoFn = (sel) => esc(sel.size ? t('mu.info', { card: db.lname([...sel][0]) }) : t('mu.pick'));
      this.okFn = () => true;
      // the no-swap choice, said outright (not a cancel: the card is already played);
      // lit up when TFMBot's pick is to keep the hand -- only while no card is selected: once you pick one to
      // discard, the lit button read as "keep" still being chosen (a player's report)
      // [OLYMPUS-ORDER] a look-and-keep still to come (Invention Contest): the swap now, or after the look's pick
      // (tg.defer). TFMBot's own order is the look first (its pick: opt 2)
      let later = false;
      this.footFn = (foot, sel, recd) => {
        const lit = 'outline:2px solid #fff27a;outline-offset:1px';
        const kb = h('button', 'ghost', esc(t('mu.keep')));
        if (recd && !recd.length && !sel.size && !later) kb.style.cssText = lit;
        kb.onclick = () => { this.infoFn = this.okFn = null; this.answer({ a: 'trigger', opt: 0, tk }); };
        foot.appendChild(kb);
        if (tg.defer) {
          const lb = h('button', 'ghost', esc(t('mu.later', { card: cardName(db.get(tg.look)) })));
          if (later && !sel.size) lb.style.cssText = lit;
          lb.onclick = () => { this.infoFn = this.okFn = null; this.answer({ a: 'trigger', opt: 2, tk }); };
          foot.appendChild(lb);
        }
        this.undoInFoot(foot);
      };
      this.pickModal(`${esc(sn)}${of}`, esc(t('mu.sub', { card: pn })), me.hand, 0, 1,
        (sel) => this.answer(sel.length ? { a: 'trigger', opt: 1, card: sel[0], tk } : { a: 'trigger', opt: 0, tk }), (box) => this.trigOrderNote(box, tg), 'mu.recKeep');
      if (tg.defer) {
        const apply = this.applyPickRec;
        this.applyPickRec = (pick, think) => {
          later = think?.opt === 2;
          if (later) { this.toast(t('mu.recLater', { card: cardName(db.get(tg.look)) }), '#fff27a'); return apply([], { ...think, quiet: 1 }, true); }
          return apply(pick, think);
        };
      }
      return;
    }
    // tg.res already includes the resource this trigger added, and those of the same card's firings still to come
    // (trigLater: two science tags); say where the card ends up after THIS choice
    const now = tg.res - trigLater(tg);
    const opts = kind === E.OC
      ? [[t('oc.add'), t('oc.addSub', { card: sn, n: now })], [t('oc.draw'), t('oc.drawSub', { card: sn, n: now - 2 })]]
      : veOptions(played, pn, now, v.players[v.human].res[3]);
    this.flowModalOpen = true;
    this.modal((box) => {
      box.appendChild(h('h2', '', `${esc(sn)}${of}`));
      box.appendChild(h('div', 'sub', esc(t('trig.by', { card: pn, text: cardDesc(src) }))));
      this.trigOrderNote(box, tg);
      const row = h('div', 'opts'), btns = [];
      opts.forEach(([title, sub], opt) => {
        const b = h('button', 'abtn opt', `<span class="nm">${esc(title)}</span><small>${esc(sub)}</small>`);
        b.onclick = () => this.answer({ a: 'trigger', opt, tk });
        row.appendChild(b); btns.push(b);
      });
      box.appendChild(row);
      // TFMBot's pick: the bot's own trigger rule, lit up -- the choice stays the player's
      const foot = h('div', 'foot'); foot.appendChild(h('div', 'info', ''));
      const rb = h('button', 'ghost bot-aid', esc(t('rec.pick')));
      rb.title = t('rec.pickTitle');
      rb.onclick = () => { this.recPending = true; rb.disabled = true; rb.textContent = t('rec.thinking'); this.worker.postMessage({ t: 'hint' }); };
      foot.appendChild(rb); this.undoInFoot(foot); box.appendChild(foot);
      this.applyPickRec = (pick, think) => {
        this.recPending = false; rb.disabled = false; rb.textContent = t('rec.pick');
        const o = think?.opt;
        btns.forEach((b, i) => { b.style.outline = i === o ? '2px solid #fff27a' : ''; b.style.outlineOffset = i === o ? '1px' : ''; });
      };
    });
  }

  // several triggers fired together: the order they are offered in is the player's choice made for them -- say it
  trigOrderNote(box, tg) {
    const ids = tg?.order || [];
    // [OLYMPUS-ORDER] the look-and-keep still to come: after the draws, before Mars University (unless it goes first)
    if (tg?.look != null && tg.look >= 0) {
      const at = ids.findIndex((c) => this.db.get(c)?.name === 'Mars University'), lk = t('trig.look', { card: cardName(this.db.get(tg.look)) });
      const names = ids.map((c) => cardName(this.db.get(c)));
      names.splice(at < 0 ? names.length : at, 0, lk);
      box.appendChild(h('div', 'sub', `<b>${esc(t('trig.order', { list: names.join(' → ') }))}</b>${at >= 0 ? esc(' ' + t('trig.orderLater')) : ''}`));
      return;
    }
    if (new Set(ids).size < 2) return;
    const names = ids.map((c) => cardName(this.db.get(c)));
    const why = ids.some((c) => this.db.get(c)?.name === 'Mars University') ? ' ' + t('trig.orderWhy') : '';
    box.appendChild(h('div', 'sub', `<b>${esc(t('trig.order', { list: names.join(' → ') }))}</b>${esc(why)}`));
  }

  tilePrompt() {
    const v = this.view;
    if (v.pending.party) return turSetupParty(this);   // ([Turmoil] the party of the delegate the held tile's hex grants)
    const kind = ['city', 'greenery', 'ocean'][v.pending.tile];
    // (the ocean a tile on the Hellas South Pole grants, before that tile goes down)
    this.prompt(v.pending.bo != null ? t('prompt.where', { what: esc(t('what.bonusOcean')) }) : t('prompt.place', { tile: esc(t('tilew.' + kind)) }));
    // (cleared at the pick, as in-game placements do: left on until the next decision, a public reveal tray that
    // hides while a tile is placed -- Experimental Forest's -- stayed hidden through the bot's setup moves: user)
    this.board.highlight(v.pending.spaces, (s) => { this.board.clearHighlight(); $('#prompt').classList.add('hidden'); this.answer({ a: 'space', space: s }); }, kind);
    this.placing = kind;
  }

  prompt(html, cancel) {
    const p = $('#prompt');
    p.innerHTML = `<span>${html}</span>`;
    if (cancel) { const b = h('button', 'ghost', esc(t('btn.cancel'))); b.onclick = cancel; p.appendChild(b); }
    if (!cancel && this.forced && this.forcedPass) p.appendChild(this.passFirstBtn());     // (Tharsis' first city: Pass instead)
    p.classList.remove('hidden');
  }

  // a dialog opened from the menu (Recent games, the map menu) over the decision at hand: the decision's dialog -- what
  // was picked in it, and its "see the board" state -- is set aside and comes back as it was when this one closes
  // (a player: Recent games took the starting-hand selection with it). A new view meanwhile: the decision is shown afresh
  menuModal(build) {
    const m = $('#modal'), open = !m.classList.contains('hidden') && m.childNodes.length > 0;
    // (a menu dialog drawn again -- the map menu after a language change -- keeps what it set aside)
    if (m.dataset.menu !== '1') this.menuKept = open ? { nodes: [...m.childNodes], cls: m.className, flow: this.flowModalOpen, moves: this.view?.moves, born: m.__born } : null;
    this.flowModalOpen = true;
    this.inMenu = true;
    try { return this.modal(build); } finally { this.inMenu = false; m.dataset.menu = '1'; }
  }
  closeMenuModal() {
    const k = this.menuKept, m = $('#modal');
    this.menuKept = null; delete m.dataset.menu;
    if (k && this.view?.moves === k.moves) { m.replaceChildren(...k.nodes); m.className = k.cls; m.__born = k.born; this.flowModalOpen = k.flow; return; }
    this.closeModal();
    this.setupDecision();
  }
  modal(build) {
    const m = $('#modal');
    if (!this.inMenu) { this.menuKept = null; delete m.dataset.menu; }   // (a dialog that replaces a menu one: nothing to bring back)
    // a click whose press began before this dialog existed belongs to whatever opened it: a tap on a hex finishes on
    // pointerup, the next choice opens right under the finger, and phone browsers then deliver that same tap's click
    // to the new dialog's first button (a player: Imported Hydrogen took "Gain 3 plants" with no choice seen)
    if (!m.__tapGuard) {
      m.__tapGuard = true;
      document.addEventListener('pointerdown', () => { m.__down = performance.now(); }, true);
      m.addEventListener('click', (e) => { if (e.detail && !(m.__down > m.__born)) { e.stopPropagation(); e.preventDefault(); } }, true);   // (detail 0: Enter / Space on a focused button)
    }
    m.__born = performance.now();
    m.innerHTML = '';
    m.classList.remove('peek', 'gameover');
    const box = h('div', 'box');
    m.appendChild(box);
    build(box);
    // the sticky bottom row gets its own backing only while the dialog scrolls (content passing under it); otherwise it
    // is part of the frosted dialog -- on the game-over screen its empty left half read as a stray black box
    const scrolls = () => box.classList.toggle('scrolls', box.scrollHeight > box.clientHeight + 2);
    scrolls();
    try { const mo = new MutationObserver(scrolls); mo.observe(box, { childList: true, subtree: true }); new ResizeObserver(scrolls).observe(box); } catch {}
    // hide the dialog to study the board / hand; a big button up top brings it back
    const title = () => box.querySelector('h2')?.textContent?.trim() || t('peek.yourChoice');   // read late: some dialogs fill in after this
    const pk = h('button', 'ghost peekbtn', esc(t('peek.hide')));
    pk.title = t('peek.title');
    // it sits in the dialog's bottom row, just left of the confirm button (dialogs
    // that redraw their contents get it back); while hidden it's the big
    // "Back to …" button up top
    const place = () => {
      if (m.classList.contains('peek')) {
        if (pk.parentNode !== m) m.appendChild(pk);
        // phones: just above the turn controls (Undo / Actions and the milestones / awards chips), whatever rows show;
        // a replay hides those: above its bar (its decision dialogs, its score screen -- the button was off the top)
        const tc = $('#rpbar') || $('#turnctl');
        if (tc && matchMedia('(max-width: 899px), (max-height: 559px)').matches) pk.style.bottom = `${Math.round(innerHeight - tc.getBoundingClientRect().top + 8)}px`;
        else pk.style.bottom = '';
        return;
      }
      pk.style.bottom = '';
      const foot = [...box.querySelectorAll('.foot')].pop();
      if (!foot) { if (pk.parentNode !== m) m.appendChild(pk); return; }
      const primary = [...foot.querySelectorAll('button.primary')].pop();
      if (pk.parentNode !== foot || (primary && pk.nextSibling !== primary)) foot.insertBefore(pk, primary || null);
    };
    pk.onclick = (e) => { e.stopPropagation(); const on = m.classList.toggle('peek'); pk.textContent = on ? t('peek.back', { title: title() }) : t('peek.hide'); place(); };
    new MutationObserver(place).observe(box, { childList: true, subtree: true });
    place();
    m.classList.remove('hidden');
    return box;
  }

  // the player's discount on a card offered or drafted in the decision at hand (the session's pdisc / drdisc / buy.disc,
  // as hdisc for the hand): the draft, research, keep and buy screens show what the card would cost them (a player)
  discOf(id) {
    const v = this.view, pd = v?.pending;
    if (!pd || pd.player !== v.human) return 0;
    let k = (pd.cards || []).indexOf(id);
    if (k >= 0) return pd.pdisc?.[k] || 0;
    k = (pd.drafted || []).indexOf(id);
    if (k >= 0) return pd.drdisc?.[k] || 0;
    return pd.buy?.card === id ? pd.buy.disc?.[0] || 0 : 0;   // (Inventors' Guild / Business Network's card: a player)
  }
  cardRow(box, ids, cls, sel, onToggle, opts = {}) {
    const row = h('div', 'cards');
    for (const id of ids) {
      const el = cardEl(this.db.get(id), { big: !!opts.big, discount: this.discOf(id) });
      if (!opts.big) el.style.cssText += 'width:150px;height:212px;font-size:10.5px';
      el.classList.toggle('on', sel.has(id));
      el.addEventListener('click', () => { onToggle(id); this.audio.card(); });
      el.addEventListener('contextmenu', (e) => { e.preventDefault(); this.zoomCard(this.db.get(id)); });
      row.appendChild(el);
    }
    box.appendChild(row);
    return row;
  }

  setupModal() {
    const v = this.view, me = v.players[v.human];
    // one corporation dealt (Beginner Corporation for everyone): already chosen, and it
    // keeps all 10 cards free; no preludes dealt: none to choose. Beginner without preludes has nothing to choose at all:
    // the setup goes straight on
    const npre = (me.dpre || []).length, one = (me.dcorps || []).length === 1 ? me.dcorps[0] : null;
    const beginner = one != null && this.db.name(one) === 'Beginner Corporation';
    if (beginner && !npre) return this.answer({ a: 'setup', corp: one, pre: [], buys: [...(me.dproj || [])] });
    const st = { corp: one, pre: new Set(), buy: new Set(beginner ? me.dproj || [] : []) };
    const box = this.modal(() => {});
    const draw = () => {
      box.innerHTML = '';
      // the map, named here too (a Random map was only visible by hiding the dialog)
      const mapName = this.map?.key && tHas(`map.${this.map.key}.name`) ? t(`map.${this.map.key}.name`) : '';
      box.appendChild(h('h2', '', `${esc(t('setup.title'))}${mapName ? ` <span class="mapbadge">🗺 ${esc(mapName)}</span>` : ''}`));
      box.appendChild(h('div', 'sub', `${esc(t(beginner ? 'setup.subBeginner' : npre ? 'setup.sub' : 'setup.subNoPre'))} <a class="cardslist" href="${esc(this.cardsListUrl(me))}" target="_blank" rel="noopener">${esc(t('setup.cardsList'))}</a>`));
      // (each section's heading and row carry s-corp / s-pre / s-proj: the tutorial shows them one at a time)
      box.appendChild(h('div', 'sect s-corp', esc(t('setup.corp'))));
      this.cardRow(box, me.dcorps, '', new Set([st.corp]), (id) => { st.corp = id; draw(); }, {}).classList.add('s-corp');
      if (npre) {
        box.appendChild(h('div', 'sect s-pre', esc(t('setup.pre'))));
        this.cardRow(box, me.dpre, '', st.pre, (id) => { st.pre.has(id) ? st.pre.delete(id) : st.pre.size < 2 && st.pre.add(id); draw(); }).classList.add('s-pre');
      }
      box.appendChild(h('div', 'sect s-proj', esc(t(beginner ? 'setup.projBeginner' : 'setup.proj'))));
      this.cardRow(box, me.dproj, '', st.buy, (id) => { if (beginner) return; st.buy.has(id) ? st.buy.delete(id) : st.buy.add(id); draw(); }).classList.add('s-proj');
      const mc0 = st.corp != null ? this.db.get(st.corp).mc0 : null;
      // the chosen preludes' own fixed M€ (Donation +21, Business Empire -6...: the engine's "imc") count too
      const pmc = [...st.pre].reduce((n, id) => n + (this.db.get(id).imc || 0), 0);
      // (a card's price by the corporation chosen: Polyphemos 5 M€, TerraLabs Research 1 M€)
      const cn = st.corp != null ? this.db.name(st.corp) : '', price = cn === 'Polyphemos' ? 5 : cn === 'TerraLabs Research' ? 1 : 3;
      const spent = beginner ? 0 : st.buy.size * price;
      const left = mc0 != null ? mc0 + pmc - spent : null;
      const mcTxt = pmc ? `${mc0} ${pmc > 0 ? '+' : '−'} ${Math.abs(pmc)}` : mc0;
      const foot = h('div', 'foot');
      foot.appendChild(h('div', 'info', st.corp == null ? esc(t('setup.chooseCorp')) : t(npre ? 'setup.info' : 'setup.infoNoPre', { corp: esc(this.db.lname(st.corp)), mc: mcTxt, spent, left: `<b style="color:${left < 0 ? '#ff6b6b' : '#7dffb0'}">${left} M€</b>`, n: st.pre.size })));
      // newcomers: TFMBot fills in the picks it would make (they stay editable)
      const rec = h('button', 'ghost bot-aid', esc(t(this.recPending ? 'status.thinking' : 'setup.rec')));
      rec.title = t('setup.recTitle');
      rec.disabled = !!this.recPending;
      rec.onclick = () => { this.recPending = true; draw(); this.worker.postMessage({ t: 'hint' }); };
      foot.appendChild(rec);
      const ok = h('button', 'primary', esc(t('setup.confirm')));
      ok.disabled = st.corp == null || st.pre.size !== Math.min(2, npre) || mc0 - spent < 0;   // (cards are bought from the corporation's M€, before any prelude is played)
      ok.onclick = () => this.answer({ a: 'setup', corp: st.corp, pre: [...st.pre], buys: [...st.buy] });
      foot.appendChild(ok);
      box.appendChild(foot);
      this.tut?.onSetupDraw(box, st);
    };
    this.setupSt = st; this.setupDraw = () => draw();
    this.applySetupRec = (r) => {
      this.recPending = false;
      if (r) {
        const has = (arr, id) => (arr || []).includes(id);
        if (has(me.dcorps, r.corp)) st.corp = r.corp;
        st.pre = new Set((r.pre || []).filter((id) => has(me.dpre, id)));
        st.buy = new Set(beginner ? me.dproj || [] : (r.buys || []).filter((id) => has(me.dproj, id)));
        this.toast(t('setup.recToast'));
      }
      draw();
    };
    draw();
  }

  // the dealt starting hand as a ssimeonoff cards-list link, the format players share hands in
  cardsListUrl(me) {
    const norm = (s) => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const toks = [];
    for (const id of me.dcorps || []) {
      const i = CARDS_LIST_CORPS.findIndex((n) => norm(n) === norm(this.db.name(id)));
      if (i >= 0) toks.push(`CORP${String(i).padStart(2, '0')}`);
    }
    for (const id of [...(me.dpre || []), ...(me.dproj || [])]) { const n = this.db.get(id)?.cardNumber; if (n) toks.push(/^\d+$/.test(n) ? n.padStart(3, '0') : n); }   // (the site's projects are 3 digits: 088)
    return `https://ssimeonoff.github.io/cards-list#${toks.join('#')}`;
  }

  pickModal(title, sub, ids, min, max, done, extra, rec = false, cancel = false) {
    const recOp = this.nextRecOp || 'hint'; this.nextRecOp = null;     // (Sell patents asks the bot its own question)
    const sel = new Set((this.pickPre || []).filter((id) => ids.includes(id))); this.pickPre = null;   // (one-shot: a selection to start from -- back from the research pay dialog)
    // one-shot, like infoFn/okFn: extra foot buttons for this dialog only; gets
    // (foot, sel, recd) -- recd = TFMBot's pick once asked for (an empty pick = "none")
    const footFn = this.footFn; this.footFn = null;
    const headFn = this.headFn; this.headFn = null;      // (one-shot too: a row on the title line -- the draft's tableau buttons)
    const pickAll = this.pickAll; this.pickAll = null;   // (one-shot: a Select all / Clear toggle -- Sell patents, a player)
    let recd = null, lastTap = null, rather = null;      // (rather: [NEWAI] the sell hint -- the move TFMBot would make instead of selling)
    const box = this.modal(() => {});
    const draw = () => {
      box.innerHTML = '';
      if (headFn) headFn(box);
      box.appendChild(h('h2', '', title));
      box.appendChild(h('div', 'sub', sub));
      if (rather) box.appendChild(h('div', 'sub rather', esc(t('rec.elsewhere', { act: this.actText(rather) }))));
      this.cardRow(box, ids, '', sel, (id) => {
        // a one-card pick (the draft...): double-click / double-tap a card to pick it at once (no confirm needed)
        const now = performance.now();
        if (min === 1 && max === 1 && lastTap?.id === id && now - lastTap.t < 450 && (!this.okFn || this.okFn(new Set([id])))) { lastTap = null; this.infoFn = this.okFn = null; done([id]); return; }
        lastTap = { id, t: now };
        if (sel.has(id)) sel.delete(id);
        else { if (max === 1) sel.clear(); if (sel.size < max) sel.add(id); }
        draw();
      });
      if (extra) extra(box, sel);
      const foot = h('div', 'foot');
      const info = h('div', 'info', '');
      foot.appendChild(info);
      if (this.infoFn) info.innerHTML = this.infoFn(sel);
      if (footFn) footFn(foot, sel, recd);
      if (rec) {                                    // draft / research / triggers / keeps: the bot's own nets pick
        const rb = h('button', 'ghost bot-aid', esc(this.recPending ? t('rec.thinking') : t('rec.pick')));
        rb.title = t('rec.pickTitle'); rb.disabled = !!this.recPending;
        rb.onclick = () => { this.recPending = true; draw(); this.worker.postMessage({ t: 'hint', op: recOp }); };
        foot.appendChild(rb);
      }
      if (pickAll && max > 1) {
        const every = sel.size >= Math.min(max, ids.length);
        const ab = h('button', 'ghost', esc(t(every ? 'pick.none' : 'pick.all')));
        ab.onclick = () => { sel.clear(); if (!every) for (const id of ids) if (sel.size < max) sel.add(id); draw(); };
        foot.appendChild(ab);
      }
      if (cancel) {                                 // a move you only started (Sell patents): back out, nothing done
        const cb = h('button', 'ghost', esc(t('btn.cancel')));
        cb.onclick = () => { this.infoFn = this.okFn = null; this.closeModal(); };
        foot.appendChild(cb);
      }
      const ok = h('button', 'primary', esc(t('btn.confirm')));
      ok.disabled = sel.size < min || (this.okFn && !this.okFn(sel));
      ok.onclick = () => { this.infoFn = this.okFn = null; done([...sel]); };
      foot.appendChild(ok);
      box.appendChild(foot);
    };
    this.applyPickRec = rec ? (pick, think, quiet) => { this.recPending = false; if (pick) { recd = pick; rather = think?.other || null; sel.clear(); for (const id of pick) if (ids.includes(id) && sel.size < max) sel.add(id); if (!sel.size && typeof rec === 'string' && !quiet) this.toast(t(rec), '#fff27a'); } draw(); } : null;
    draw();
  }

  // The draft / research dialogs cover the player boards, so the tableaus could only be seen by giving up the pick
  // (a player): a button per player on the dialog's title line opens that player's tableau OVER the dialog (hud.js
  // showTableau(pid, true)); its ✕, Esc or a press outside closes it and the pick is still there as it was. The
  // tableau shows this.view, so app.js mask() still hides everything secret during setup (these come after it)
  tableauPeeks(box) {
    const v = this.view, row = h('div', 'tbpeeks');
    for (const pid of seatOrder(v)) {
      const b = h('button', 'ghost tbpeek', `<span aria-hidden="true">👁</span> ${esc(this.pname(pid))}`);
      b.type = 'button';
      b.style.setProperty('--pc', PCOL[pid]);
      b.title = pid === v.human ? t('tb.peekMine') : t('tb.peekTheirs', { who: this.pname(pid) });
      // (the page closes an open tableau on any press outside it: this button opens / closes it itself)
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      b.onclick = (e) => {
        e.stopPropagation(); this.audio.tick();
        const open = !$('#tableau').classList.contains('hidden') && this.tableauPid === pid;
        if (open) this.hideTableau(); else this.showTableau(pid, true);
      };
      row.appendChild(b);
    }
    box.appendChild(row);
  }

  draftModal() {
    const v = this.view;
    this.infoFn = null; this.okFn = null;
    this.headFn = (box) => this.tableauPeeks(box);
    this.pickModal(esc(t('draft.title', { n: v.gen })), (v.players.length > 2 && draftNext(v) != null ? esc(t('draft.subTo', { who: this.pname(draftNext(v)) })) : esc(t('draft.sub'))), v.pending.cards, 1, 1,
      (sel) => this.answer({ a: 'card', card: sel[0] }),
      (box) => {
        if (!v.pending.drafted?.length) return;
        // the pick and the cards drafted so far side by side whenever both fit (owner: the third draft's 2 + 2 cards
        // stacked into one narrow column with room to spare); a narrow screen still stacks them
        const pick = box.lastElementChild, wrap = h('div', 'draftwrap'), col = h('div', ''), mine = h('div', '');
        pick.replaceWith(wrap);
        col.append(h('div', 'sect', esc(t('choice.choose'))), pick);
        mine.appendChild(h('div', 'sect', esc(t('draft.sofar'))));
        const row = this.cardRow(mine, v.pending.drafted, '', new Set(), () => {});
        row.style.opacity = '.75';
        wrap.append(col, mine);
      }, true);
  }

  researchModal() {
    const v = this.view, me = v.players[v.human];
    // [S174 / F107] Helion pays research with heat too (tm-app: the buy is capped at (M€ + heat) / 3, and with heat in
    // stock the player chooses how to split it): what research may spend comes from the engine (pending.spend), and
    // the engine's own split for k cards (pending.rheat[k]) is what the info line shows and the pay dialog suggests
    const mc = me.res[0], heat = me.res[5], spend = v.pending.spend ?? mc, withHeat = spend > mc;
    const price = v.pending.price ?? 3;         // (Polyphemos 5, TerraLabs Research 1: the engine's)
    const heatW = (n) => t('take.res', { n, res: resName(5) });
    this.infoFn = (sel) => {
      const cost = sel.size * price, left = (withHeat ? spend : mc) - cost, col = left < 0 ? '#ff6b6b' : '#7dffb0';
      if (!withHeat) return `${mc} M€ − ${cost} = <b style="color:${col}">${left} M€</b>`;
      const h0 = v.pending.rheat?.[sel.size];
      const split = cost && h0 >= 0 ? ` · ${esc(t('log.paid', { list: [cost - h0 ? `${cost - h0} M€` : '', h0 ? heatW(h0) : ''].filter(Boolean).join(' + ') }))}` : '';
      return `${mc} M€ + ${esc(heatW(heat))} − ${cost} = <b style="color:${col}">${left}</b>${split}`;
    };
    this.okFn = (sel) => sel.size * price <= spend;
    this.headFn = (box) => this.tableauPeeks(box);
    this.pickModal(esc(t('research.title', { n: v.gen })), esc(t('research.sub')), v.pending.cards, 0, 4,
      (sel) => (withHeat && sel.length ? this.researchPay(sel) : this.answer({ a: 'research', cards: sel })), null, true);
  }
  // [S174] Helion buying research cards with heat in stock: how to pay, in the pay dialog every other Helion payment
  // uses -- the engine's own split suggested, the most M€, the most heat, or any amounts in between (the rest is M€)
  researchPay(sel) {
    const v = this.view, me = v.players[v.human], mc = me.res[0], heat = me.res[5], cost = sel.length * (v.pending.price ?? 3);
    const lo = Math.max(0, cost - mc), hi = Math.min(cost, heat);
    const opts = [];
    for (let x = lo; x <= hi; x++) opts.push({ mc: cost - x, steel: 0, ti: 0, heat: x, k: 0 });
    const h0 = v.pending.rheat?.[sel.length];
    const canon = h0 >= lo && h0 <= hi ? { mc: cost - h0, heat: h0 } : opts[0] || {};
    const at = v.moves;
    const send = (o) => { if (this.view?.moves !== at) return; this.answer({ a: 'research', cards: sel, heat: Math.max(lo, Math.min(hi, o?.heat || 0)) }); };
    if (opts.length <= 1) return send(opts[0]);
    this.payDialog({ title: t('pay.title', { cost, card: t('rv.nCards', { n: sel.length }) }), po: { cost, base: -1, disc: 0, have: { mc, steel: 0, ti: 0, heat, k: 0 } },
      opts, canon, pick: send, cancel: () => { this.closeModal(); this.pickPre = sel; this.researchModal(); } });
  }

  preludePlayModal() {
    const ent = this.entries();
    const ids = [...ent.keys()].filter((k) => k.startsWith('card:')).map((k) => +k.slice(5));
    this.pickModal(esc(t('ppc.title')), esc(t('ppc.sub')), ids, 1, 1, (sel) => this.startFlow('card:' + sel[0]), null, true);
  }

  // a colony bonus that needs a choice: the card to discard (Pluto: drawn 1, now discard 1), else the card that gets the
  // tile's resources -- no Cancel, it is not optional
  colBonusModal() {
    const v = this.view, L = this.legal, pd = v.col?.pend?.[0] || [], col = COLONY_NAMES[pd[2]] || '';
    this.flow = null; this.forced = true;
    if (L.every((a) => a.card != null)) {
      this.infoFn = null; this.okFn = null;
      const cards = [...new Set(L.map((a) => a.card))];
      return this.pickModal(esc(t('col.discardTitle', { col })), esc(t('col.discardSub', { col })), cards, 1, 1, (sel) => {
        const i = L.findIndex((a) => a.card === sel[0]);
        if (i >= 0) this.answer({ a: 'action', idx: i });
      });
    }
    this.startFlow('cbonus');
  }

  choiceModal(dim, vals) {
    if (dim === 'pss') return this.stepsModal(vals);
    const f = this.flow, L = this.legal, db = this.db;
    const a0 = L[f.cands[0]];
    // Robotic Workforce's target is the building card whose production box it copies (not a resource target)
    const rw = dim === 'rtc' && a0.card != null && /robotic workforce/i.test(db.name(a0.card));
    const label = (d, v) => {
      if (v == null) return t(d === 'atp' ? 'choice.nobody' : d === 'rtc' || d === 'rfc' ? 'choice.noCard' : 'choice.none');
      switch (d) {
        case 'pay': { const p = []; if (v.mc) p.push(`${v.mc} M€`); if (v.steel) p.push(t('take.res', { n: v.steel, res: resName(1) })); if (v.ti) p.push(t('take.res', { n: v.ti, res: resName(2) })); if (v.heat) p.push(t('take.res', { n: v.heat, res: resName(5) })); (v.crp || []).forEach((c) => p.push(t('choice.crpFrom', { n: c.n, res: tHas('cres.' + c.res) ? cresName(c.res, c.n) : c.res, card: db.lname(c.card) }))); return p.join(' + ') || t('pay.free'); }
        case 'atp': {
          // a stock removal counted after the card's own tiles (Giant Ice Asteroid's oceans feed Arctic Algae): say what it really takes
          const av = f.cands.map((i) => L[i]).find((x) => x.atp === v && x.rm);
          if (av && v !== this.view.human) {
            const [r, n] = av.rm, pl = this.view.players[v];
            return `${this.pname(v)} — ${t('choice.loses', { n, res: resName(r) })}${n > pl.res[r] ? ' ' + t('choice.afterTiles') : ''}`;
          }
          // only what THIS card takes (Flooding: M€; Heat Trappers: heat production...)
          const pl = this.view.players[v], cd0 = a0.card != null ? db.get(a0.card) : null;
          const bits = this.takenBits(a0, cd0, pl), has = bits.length ? t('take.hasShort', { list: tj(bits) }) : '';
          return `${this.pname(v)}${v === this.view.human ? t('choice.yourselfSuffix') : ''}${has ? ' — ' + has : ''}`;
        }
        case 'atc': {
          const own = this.view.players.find((pl) => pl.played.includes(v) || pl.corp === v);
          const n = own?.cres?.[v];
          return `${db.lname(v)} — ${own ? (own.id === this.view.human ? t('choice.yours') : t('choice.theirs', { who: this.pname(own.id) })) : ''}${n != null ? t('choice.onIt', { n }) : ''}`;
        }
        case 'rtc': case 'rtc2': case 'rfc': {
          // "Decomposers — 3 microbes now" (whose card, and how many it holds)
          const own = this.view.players.find((pl) => pl.played.includes(v) || pl.corp === v);
          if (rw) {   // "Mine — production: +1 steel"
            const K = ['megacredits', 'steel', 'titanium', 'plants', 'energy', 'heat'];
            let pr = cardProd(db.get(v));
            // (Mining Rights / Mining Area: their box is the metal their tile's hex gave -- the engine's copy, titanium where a
            // hex gives both -- whatever the static rules list)
            const tt = { 'Mining Rights': 16, 'Mining Area': 17 }[db.name(v)];
            if (tt && own) {
              const tl = (this.view.tiles || []).find(([, ty, ow]) => ty === tt && ow === own.id), b = (tl && this.map?.spaces[tl[0]]?.b) || [];
              pr = b.includes(1) ? { titanium: 1 } : b.includes(0) ? { steel: 1 } : pr;
            }
            pr ||= {};
            const parts = K.flatMap((k, i) => (k in pr ? [`${typeof pr[k] === 'number' ? (pr[k] > 0 ? '+' : '') + pr[k] : '+X'} ${resName(i)}`] : []));
            return `${db.lname(v)}${parts.length ? ' — ' + t('choice.prodBox', { list: tj(parts) }) : ''}`;
          }
          const n = own?.cres?.[v] ?? 0;
          const RN = { 6: 'animal', 8: 'microbe', 9: 'science', 10: 'floater', 7: 'fighter' };
          const r = RN[db.get(v)?.res] || 'resource';
          const whose = own && own.id !== this.view.human ? t('choice.whose', { who: this.pname(own.id) }) : '';
          // what this play adds there (Imported Hydrogen: 3 microbes), from the card's rules for the option chosen:
          // the count alone ("1 microbe now") read as the amount being added (a player's report)
          const g = dim === 'rtc' ? (db.get(a0.card)?.gain || []).find(([gr, , opt, on]) => on && RN[gr] === r && (!opt || a0.or == null || opt === a0.or + 1)) : null;
          if (g) return `${db.lname(v)}${whose} — ${t('choice.resAdd', { n, res: cresName(r, n), d: g[1], m: n + g[1] })}`;
          return `${db.lname(v)}${whose} — ${t('choice.resNow', { n, res: cresName(r, n) })}`;
        }
        case 'or': return turOrLabel(this, a0, v) || (a0.card != null && cardOrTitles(db.get(a0.card))[v]) || t('choice.option', { n: v + 1 });
        case 'ai': return t('choice.action', { n: v + 1, text: cardActions(db.get(a0.card))[v] || '' });
        case 'buy': return t(v ? 'choice.yesBuy' : 'choice.no');
        case 'spend': {
          const sc = db.get(a0.card).sc?.[a0.ai ?? 0]?.[v];
          return sc ? t('choice.spend', { n: sc[1], res: this.anyResName(sc[0], sc[1]) }) : t('choice.option', { n: v + 1 });
        }
        case 'var': return String(v);
        // ([AUDIT1] Robinson Industries' tied lowest productions: the button read the engine's word, "megacredits")
        case 'pt': { const i = ['megacredits', 'steel', 'titanium', 'plants', 'energy', 'heat'].indexOf(v); return i >= 0 ? resName(i) : String(v); }
        // [Colonies] a tile (a colony from a card: Ice Moon, Trading Colony...; Market Manipulation's tracks), a trade's payment,
        // the track steps before a trade, the card a colony bonus discards
        case 'tile': case 'mup': case 'mdown': return (d === 'mup' ? '▲ ' : d === 'mdown' ? '▼ ' : '') + (COLONY_NAMES[v] || '?');
        case 'tpay': return t(['col.payEnergy', 'col.payTi', 'col.payMc', 'col.payFloater'][v] || 'choice.none');
        case 'steps': return v < 0 ? t('col.stepsAll') : t('col.steps', { n: v });
        case 'card': return db.lname(v);
        case 'disc': return db.lname(v[0]);   // (Sponsored Academies: the card it discards)
        case 'xs': return tj(v.map((s) => this.spaceWhere(s)));
        default: return typeof v === 'object' ? JSON.stringify(v) : String(v);
      }
    };
    this.flowModalOpen = true;
    this.modal((box) => {
      const src = a0.card != null ? db.get(a0.card) : null;
      const tk = rw ? 'choice.t.rtcCopy' : dim === 'tile' && a0.free && a0.card != null && db.name(a0.card) === 'Aridor' ? 'choice.t.tileAdd' : 'choice.t.' + dim;
      const cb = a0.k === AK.COL_BONUS, col = cb ? COLONY_NAMES[this.view.col?.pend?.[0]?.[2]] || '' : '';
      box.appendChild(h('h2', '', esc(cb ? t('col.addTitle', { col }) : rw || tHas(tk) ? t(tk) : t('choice.choose'))));   // (t falls back to English)
      const rule = dim === 'ai' && actionOptIcons(src, 0) ? cardActions(src)[0] : src ? cardDesc(src) : '';   // (its action sentence, where the buttons show icons)
      box.appendChild(h('div', 'sub', cb ? esc(t('col.addSub', { col })) : src ? esc(cardName(src)) + (rule ? ' — ' + esc(rule) : '') : ''));
      const opts = h('div', 'opts'), recOpts = [];
      for (const [k, idxs] of vals) {
        const v = JSON.parse(k);
        const ic = dim === 'ai' ? actionOptIcons(src, v) : '';   // (one sentence for both actions: this one's icons)
        const b = h('button', 'abtn opt', `<span class="nm">${ic ? esc(t('choice.action', { n: v + 1, text: '\u0001' })).replace('\u0001', ic) : esc(dim === 'steal' ? this.stealText(L[idxs[0]]) : label(dim, v))}</span>`);
        if (dim === 'atp' && v != null) b.style.borderColor = PCOL[v];
        b.onclick = () => { f.cands = idxs; this.closeModal(); this.resolve(); };
        opts.appendChild(b); recOpts.push({ el: b, idxs });
      }
      const c = h('button', 'ghost', esc(t('btn.cancel')));
      c.onclick = () => this.cancelFlow();
      box.appendChild(opts);
      const foot = h('div', 'foot'); foot.appendChild(h('div', 'info', '')); if (!cb) foot.appendChild(c); this.flowRecInFoot(foot, recOpts); box.appendChild(foot);
    });
  }
}
