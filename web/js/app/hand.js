// hand.js -- App's hand of cards: the fanned row (a swipeable strip on phones), drag-to-play onto the board,
// panning, the zoomed card, why a card cannot be played, and the hex tooltip.
import { TAGS, cardEl, cardName } from '../cards/cards.js';
import { has as tHas, t, tj } from '../i18n.js';
import { $, h, esc } from '../dom.js';
import { D } from '../protocol.js';
import { BONUS_NAME, LORE, TILE_NAME } from './content.js';
import { PCOL, REPLAY, resName, spaceName } from './shared.js';
import { reqWords } from './tut_advice.js';
import { reqMetX } from './xview.js';
const PLAYED_CAP = 128;   // state.h TFM_PLAYED_CAP

export class AppHand {
  // The hand: a tidy row of card headers peeking up from the bottom edge
  // (cost, tags, name, production box readable); hover / tap lifts a card.
  renderHand() {
    const v = this.view, hand = $('#hand');
    this.uiFx.noteHand(hand);                         // where each card sat (a played one flies from there)
    hand.innerHTML = '';
    const me = v.players[v.human];
    const act = this.myTurn() && (v.pending.kind === D.ACTION || v.pending.kind === D.PRELUDE_PLAY);
    const ent = act ? this.entries() : new Map();
    // off your turn (TFMBot's turn, or both your actions used) every card is greyed, but the hand keeps the order it
    // has on your turn -- playable first -- so it doesn't reshuffle between turns. There's no move list of yours
    // then: playability is estimated from the current state (likelyPlayable); your own turn's legal moves decide again
    const est = !act && REPLAY == null && v.stage === 2;
    // while choosing which revealed cards to keep (Business Contacts...), the engine's
    // provisional picks already sit in the hand: hide them until the choice is made
    const pend = v.pending.kind === D.KEEP && v.pending.player === v.human ? [...(v.pending.cards || [])] : [];
    const shown = me.hand.map((c, i) => [c, i]).filter(([c]) => { const j = pend.indexOf(c); if (j < 0) return true; pend.splice(j, 1); return false; });
    const cards = shown.map(([c, i]) => {
      const card = this.db.get(c), disc = (me.hdisc || [])[i] || 0, playable = ent.has('card:' + c);
      return { c, card, playable, lit: act ? playable : est && !!card && this.likelyPlayable(card, disc), disc };
    }).filter((x) => x.card);
    // no cards: the hand bar's strip is given back to the board and the side panels (app.css body.nohand; hud.js refits
    // the globe to #handbar -- a 1440p screen kept ~280 px of empty starfield under them: owner)
    document.body.classList.toggle('nohand', cards.length === 0);
    const shade = ent.size > 0 || est;
    if (shade) cards.sort((x, y) => (y.lit - x.lit) || (x.card.cost - y.card.cost));
    const n = cards.length;
    // narrow portrait: a swipeable strip of non-overlapping cards instead
    const strip = innerWidth <= 640 && innerHeight > innerWidth;
    hand.classList.toggle('strip', strip);
    if (strip) {
      document.body.classList.remove('handnarrow');
      cards.forEach(({ card, playable, lit, disc }) => {
        const el = cardEl(card, { discount: disc, onClick: (cd) => { if (this.dragged || this.handPanned) return; this.audio.tick(); this.zoomCard(cd, REPLAY == null); } });
        if (REPLAY == null) this.bindCardDrag(el, card, playable);
        if (shade && (!lit || !act)) el.classList.add('dim');
        if (lit && act) el.classList.add('pick');
        if (this.handArriving?.has(card.id)) el.classList.add('arriving');   // (a drawn card still flying in: anim.js showReveal)
        el.querySelectorAll('.req').forEach((chip, k) => { const ok = this.reqMet(card.req[k]); if (ok !== null) chip.classList.add(ok ? 'ok' : 'bad'); });
        hand.appendChild(el);
      });
      return;
    }
    const cs = getComputedStyle(hand);
    const hs = (parseFloat(cs.getPropertyValue('--hs')) || 1) * (this.cardZoom || 1);   // (app.css scales the cards by --cz: Settings > Card size)
    const avail = Math.max(200, innerWidth - 24);
    const cw = 118 * hs;
    // spacing never drops below this (headers stay readable); past that the
    // hand becomes a row you pan by resting on its left / right end
    // (a big hand overlaps tighter -- cost and the start of the name still show, and hovering a card lifts it whole --
    // before it turns into a row you pan, where cards are easy to lose track of)
    const minSp = cw * (n > 14 ? 0.46 : 0.72);
    const fitSp = n > 1 ? (avail - cw) / (n - 1) : 0;
    const spacing = n > 1 ? Math.min(cw + 6, Math.max(minSp, fitSp)) : 0;
    const total = (n - 1) * spacing + cw;
    this.handMax = Math.max(0, total - avail);
    this.handScroll = Math.min(this.handScroll || 0, this.handMax);
    const scrolling = this.handMax > 0;
    cards.forEach(({ card, playable, lit, disc }, i) => {
      const el = cardEl(card, { discount: disc, onClick: (cd) => {
        if (this.handPanned || this.dragged) return;
        this.audio.tick();
        // a card you can't play, on your turn: the first tap says why, on the card (user); a second tap opens it large
        const v = this.view, mine = REPLAY == null && v?.pending?.kind === D.ACTION && v.pending.player === v.human && !this.flow;
        if (!playable && mine && !el.__tip) return this.handTip(el, card, disc);
        this.closeHandTip();
        this.zoomCard(cd, REPLAY == null);
      } });
      if (REPLAY == null) this.bindCardDrag(el, card, playable);
      if (shade && (!lit || !act)) el.classList.add('dim');
      if (lit && act) el.classList.add('pick');
      if (this.handArriving?.has(card.id)) el.classList.add('arriving');   // (a drawn card still flying in: anim.js showReveal)
      el.querySelectorAll('.req').forEach((chip, k) => { const ok = this.reqMet(card.req[k]); if (ok !== null) chip.classList.add(ok ? 'ok' : 'bad'); });
      const off = i - (n - 1) / 2;
      if (scrolling) el.style.left = `${12 + i * spacing - (118 - cw) / 2}px`;
      else el.style.left = `calc(50% + ${off * spacing - 59}px)`;
      el.style.setProperty('--rot', scrolling ? '0deg' : `${off * (spacing < cw * 0.6 ? 0.6 : 1.2)}deg`);
      el.style.setProperty('--lift', scrolling ? '0px' : `${Math.abs(off) * Math.abs(off) * 0.25}px`);
      el.style.zIndex = String(10 + i);
      hand.appendChild(el);
    });
    hand.style.transform = scrolling ? `translateX(${-this.handScroll}px)` : '';
    $('#handbar').classList.toggle('scrolls', scrolling);
    // a hand that fits between the side columns (with room for a hovered card's lift): the columns run down to the
    // bottom of the screen beside it (app.css body.handnarrow) -- 3 cards left the log and the milestones ~200 px
    // short of the bottom at 1440p
    const pr = $('#players')?.getBoundingClientRect(), ar = $('#actions')?.getBoundingClientRect(), pad = 0.25 * cw + 16;
    document.body.classList.toggle('handnarrow', !scrolling && n > 0 && !!pr && !!ar && pr.width > 0 && ar.width > 0
      && innerWidth / 2 - total / 2 - pad > pr.right && innerWidth / 2 + total / 2 + pad < ar.left);
    this.updateHandArrows();
    if (n) { const badge = h('div', 'hand-n', esc(t('hand.count', { n }) + (shade ? t('hand.playable', { n: cards.filter((x) => x.lit).length }) : ''))); hand.appendChild(badge); }
  }

  // drag a hand card up into the middle of the screen to play it
  bindCardDrag(el, card, playable) {
    let st = null;
    el.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      // the play zone begins once the card has left the hand AND risen 100 px from where it was grabbed (it was a fixed line at
      // 66 % of the screen: ~170-280 px of travel); never below 40 % of the height
      const hb = $('#handbar')?.getBoundingClientRect();
      const zy = Math.max(innerHeight * 0.4, Math.min((hb && hb.height ? hb.top : innerHeight * 0.66) - 12, e.clientY - 100));
      // (the phone strip: a touch decides in its first 10 px whether it lifts the card or pans the strip -- stripPanMove)
      const strip = $('#hand').classList.contains('strip') && e.pointerType !== 'mouse';
      st = { x: e.clientX, y: e.clientY, id: e.pointerId, ghost: null, zy, hist: [{ t: e.timeStamp || performance.now(), y: e.clientY }], strip, mode: null, sl0: $('#hand').scrollLeft, hx: [{ t: e.timeStamp || performance.now(), x: e.clientX }] };
      this.dragged = false;
      // moves are followed from the window: on a slow frame the first (coalesced) move
      // can already be off the card. The hand can also re-render mid-drag (a bot move
      // lands): the drag is finished from the window, whatever happens to this element
      addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    });
    // the ghost is moved once per frame, by transform only (its own compositor layer: no
    // layout, no repaint), to the latest pointer position however the events bunch up
    const paint = () => {
      if (!st?.ghost) return;
      st.raf = 0;
      const dx = st.cx - st.x, dy = st.cy - st.y, zone = st.cy < st.zy;
      st.ghost.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${Math.max(-8, Math.min(8, dx / 30))}deg) scale(${zone ? 1.15 : 1})`;
      if (zone !== st.zone) { st.zone = zone; st.ghost.classList.toggle('armed', zone && playable); st.ghost.classList.toggle('nope', zone && !playable); }
    };
    const move = (e) => {
      if (!st || e.pointerId !== st.id) return;
      if (!e.buttons) return end({ pointerId: e.pointerId, type: 'pointercancel', clientY: innerHeight });   // the release was missed (outside the window)
      const dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (st.strip && !st.ghost) {
        if (!st.mode) {
          if (Math.hypot(dx, dy) < 10) return;
          st.mode = dy < 0 && Math.abs(dy) >= Math.abs(dx) * 0.7 ? 'lift' : 'pan';   // (mostly up -- within ~55 degrees of vertical -- lifts)
        }
        if (st.mode === 'pan') { this.stripPanMove(st, e); return; }
      }
      if (!st.ghost) {
        if (!st.strip && (dy > -14 || Math.abs(dy) < Math.abs(dx))) return;     // must be an upward drag
        try { el.setPointerCapture?.(e.pointerId); } catch {}   // (throws if the pointer was already released)
        const r = el.getBoundingClientRect();
        const g = cardEl(card);
        g.classList.add('dragghost');
        g.style.left = `${r.left + r.width / 2 - 59}px`; g.style.top = `${r.top}px`;
        $('#flyer').appendChild(g);
        st.ghost = g;
        el.classList.add('dragging');
        $('#ui').classList.add('dropping');
        this.dragged = true;
        this.audio.card();
      }
      st.cx = e.clientX; st.cy = e.clientY;
      const now = e.timeStamp || performance.now(); st.hist.push({ t: now, y: e.clientY });   // (the event's own time: a late handler on a busy phone made a fast flick look slow) while (st.hist.length > 2 && now - st.hist[1].t > 120) st.hist.shift();
      this.board.dragAt = performance.now();          // board/board3d.js: no scene renders while a card is moving
      if (!st.raf) st.raf = requestAnimationFrame(paint);
    };
    const end = (e) => {
      if (!st || e.pointerId !== st.id) return;
      if (st.mode === 'pan') { const s = st; st = null; removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); this.stripPanEnd(s, e); return; }
      // a flick: released short of the zone but moving up fast (>= 0.6 px/ms over the last ~0.1 s) after at least 40 px up
      const h0 = st.hist[0], dtF = (e.timeStamp || performance.now()) - h0.t, vy = dtF > 0 ? (e.clientY - h0.y) / dtF : 0;
      const flick = e.type === 'pointerup' && e.clientY - st.y <= -40 && vy <= -0.6;
      const zy = st.zy;
      const g = st.ghost; st = null;
      removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
      if (!g) return;
      this.board.dragAt = 0;
      $('#ui').classList.remove('dropping');
      el.classList.remove('dragging');
      const zone = e.type === 'pointerup' && (e.clientY < zy || flick);
      g.remove();
      document.querySelectorAll('#flyer .dragghost').forEach((x) => x.remove());   // never leave one behind
      if (zone && playable) this.startFlow('card:' + card.id);          // (a tile card then asks for its hex on the board, as a click would)
      else if (zone) { this.audio.bad(); this.toast(this.whyNot(card, true), '#ff9b9b'); }
      setTimeout(() => { this.dragged = false; }, 50);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', (e) => { if (st?.ghost && !el.isConnected) end(Object.assign({}, { pointerId: e.pointerId, type: 'pointercancel', clientY: innerHeight })); });
  }

  // the phone strip is panned here, not by the browser (app.css #hand.strip touch-action none): its own sideways
  // scroll took upward flicks that drifted sideways and cancelled the card's lift. A card gesture decides in its first 10 px
  // (bindCardDrag); a touch on the strip's gaps pans at once (bindStripPan); released with speed, the strip glides on
  stripPanMove(st, e) {
    const hand = $('#hand'), now = e.timeStamp || performance.now();
    hand.scrollLeft = st.sl0 - (e.clientX - st.x);
    st.hx.push({ t: now, x: e.clientX }); while (st.hx.length > 2 && now - st.hx[1].t > 100) st.hx.shift();
    this.handPanned = true;
  }
  stripPanEnd(st, e) {
    const a = st.hx[0], b = st.hx[st.hx.length - 1], dt = b.t - a.t;
    let v = dt > 0 && ((e && e.timeStamp) || performance.now()) - b.t < 80 ? (b.x - a.x) / dt : 0;     // px per ms (+ = the finger went right)
    setTimeout(() => { this.handPanned = false; }, 60);
    if (Math.abs(v) < 0.15) return;
    const hand = $('#hand'), id = (this.stripFlingId = (this.stripFlingId || 0) + 1);
    let last = performance.now();
    const step = (t) => {
      if (id !== this.stripFlingId) return;
      const d = Math.min(50, t - last); last = t;
      hand.scrollLeft -= v * d; v *= Math.pow(0.95, d / 16);
      if (Math.abs(v) > 0.02) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  bindStripPan() {
    const hand = $('#hand');
    hand.addEventListener('pointerdown', (e) => {
      this.stripFlingId = (this.stripFlingId || 0) + 1;           // (any touch stops a glide)
      if (!hand.classList.contains('strip') || e.pointerType === 'mouse' || e.target.closest?.('.card')) return;
      const st = { x: e.clientX, id: e.pointerId, sl0: hand.scrollLeft, hx: [{ t: e.timeStamp || performance.now(), x: e.clientX }] };
      const move = (ev) => { if (ev.pointerId === st.id) this.stripPanMove(st, ev); };
      const end = (ev) => { if (ev.pointerId !== st.id) return; removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); this.stripPanEnd(st, ev); };
      addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    });
  }

  updateHandArrows() {
    const bar = $('#handbar');
    bar.classList.toggle('can-left', this.handMax > 0 && this.handScroll > 1);
    bar.classList.toggle('can-right', this.handMax > 0 && this.handScroll < this.handMax - 1);
  }
  // rest the pointer (or hold a finger) on the hand's left / right end to pan it
  bindHandPan() {
    const EDGE = 110;
    let dir = 0, raf = 0, holdT = 0;
    const inHand = (e) => e.clientY > innerHeight - ($('#handbar').getBoundingClientRect().height || 124) - 30;   // (--hand-h is a calc(): Settings > Card size)
    const zoneDir = (e) => (!this.handMax || !inHand(e)) ? 0 : e.clientX < EDGE ? -1 : e.clientX > innerWidth - EDGE ? 1 : 0;
    let last = 0;
    const step = (t) => {
      if (!dir) { raf = 0; last = 0; return; }
      const dt = last ? Math.min(0.1, (t - last) / 1000) : 0.016;
      last = t;
      const v = this.handScroll + dir * 650 * dt;     // px per second
      this.handScroll = Math.max(0, Math.min(this.handMax, v));
      $('#hand').style.transform = `translateX(${-this.handScroll}px)`;
      this.updateHandArrows();
      this.handPanned = true;
      raf = requestAnimationFrame(step);
    };
    const start = (d) => { dir = d; if (d && !raf) raf = requestAnimationFrame(step); };
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') start(zoneDir(e));
      else if (holdT && !zoneDir(e)) start(0);
    });
    addEventListener('pointerdown', (e) => {
      this.handPanned = false;
      if (e.pointerType === 'mouse') return;
      const d = zoneDir(e);
      if (d) holdT = setTimeout(() => start(d), 220);
    });
    const stop = () => { clearTimeout(holdT); holdT = 0; if (dir) { start(0); setTimeout(() => { this.handPanned = false; }, 60); } };
    addEventListener('pointerup', stop);
    addEventListener('pointercancel', stop);
    document.addEventListener('mouseleave', () => start(0));
    // wheel over the hand also pans it
    $('#handbar').addEventListener('wheel', (e) => {
      if (!this.handMax) return;
      e.preventDefault(); e.stopPropagation();
      this.handScroll = Math.max(0, Math.min(this.handMax, this.handScroll + (e.deltaX || e.deltaY)));
      $('#hand').style.transform = `translateX(${-this.handScroll}px)`;
      this.updateHandArrows();
    }, { passive: false });
  }

  zoomCard(card, fromHand) {
    const z = $('#zoom');
    z.innerHTML = '';
    const me = this.view.players[this.view.human];
    // (the resources on it are its owner's: an opponent's card zoomed from their tableau shows theirs)
    const own = this.view.players.find((q) => q.cres?.[card.id] != null) || me;
    z.appendChild(cardEl(card, { big: true, resCount: own.cres[card.id] }));
    const side = h('div', 'side');
    if (fromHand) {
      const ent = this.entries();
      const key = 'card:' + card.id;
      if (ent.has(key)) {
        const b = h('button', 'primary', esc(t('zoom.play', { card: cardName(card) })));
        b.onclick = () => { this.closeZoom(); this.startFlow(key); };
        side.appendChild(b);
      } else if (this.myTurn() && this.view.pending.kind === D.ACTION) {
        side.appendChild(h('div', 'why', this.whyNot(card)));
      }
      if (ent.has('sell:' + card.id)) {
        const b = h('button', 'ghost', esc(t('zoom.sell')));
        b.onclick = () => { this.closeZoom(); this.answer({ a: 'sell', cards: [card.id] }); };
        side.appendChild(b);
      }
    }
    const close = h('button', 'ghost', esc(t('btn.close')));
    close.onclick = () => this.closeZoom();
    side.appendChild(close);
    z.appendChild(side);
    z.onclick = (e) => { if (e.target === z) this.closeZoom(); };
    z.classList.remove('hidden');
  }

  // is one printed requirement met right now? (null = can't tell from the view)
  reqMet(q) {
    const v = this.view, me = v.players[v.human], mx = q.max;
    const cmp = (have, need) => (mx ? have <= need : have >= need);
    if ('temperature' in q) return cmp(v.temp, q.temperature);
    if ('oxygen' in q) return cmp(v.oxy, q.oxygen);
    if ('oceans' in q) return cmp(v.oceans, q.oceans);
    if ('tag' in q) { const i = TAGS.indexOf(q.tag); return i >= 0 ? me.tags[i] >= (q.count || 1) : null; }
    if ('production' in q) { const i = ['megacredits', 'steel', 'titanium', 'plants', 'energy', 'heat'].indexOf(q.production); return i >= 0 ? me.prod[i] >= 1 : null; }
    if ('greeneries' in q) return me.greens >= q.count;
    // (Colonies: your colonies on the colony tiles; the floaters on your cards)
    if ('colonies' in q) return v.col?.tiles ? cmp(v.col.tiles.reduce((n, tl) => n + (tl.owners || []).filter((o) => o === v.human).length, 0), q.colonies) : null;
    if ('floaters' in q) return Object.entries(me.cres || {}).reduce((n, [id, k]) => n + (this.db.get(+id)?.res === 10 ? k : 0), 0) >= q.floaters;
    return reqMetX(q, v, this.db) ?? null;      // Venus Next / Turmoil kinds (xview.js)
  }

  // why a card can't be played now, in words: its requirements, a production of yours it would take below the floor,
  // a "decrease ANY" production nobody has, then money (after its discount, with the metals / heat that can pay);
  // when none of those is it (no legal hex left...), a plain "not now" rather than a wrong reason
  // could this hand card be played now, were it your turn? (TFMBot's turns: the hand's lit cards) The checks the reason
  // bubble (whyNot) makes: requirements, production that would drop too low, Hired Raiders' targets, and the price
  // against M€ + steel / titanium where they pay + Helion's heat
  likelyPlayable(card, disc = 0) {
    const v = this.view, me = v.players[v.human], floor = (res) => (res === 0 ? -5 : 0);
    if (this.tableauFull(card)) return false;
    if ((card.req || []).some((q) => this.reqMet(q) === false)) return false;
    if ((card.ip || []).some(([res, amt]) => amt < 0 && me.prod[res] + amt < floor(res))) return false;
    if ((card.atk || []).some(([res, n]) => !v.players.some((p) => p.prod[res] - n >= floor(res)))) return false;
    if (this.hr && card.id === this.hr.card && !this.hr.ok) return false;
    const tags = (card.tags || []).map((i) => TAGS[i]), helion = this.db.name(me.corp) === 'Helion';
    const spend = me.res[0] + (tags.includes('building') ? me.res[1] * (me.steelv ?? 2) : 0) + (tags.includes('space') ? me.res[2] * (me.tiv ?? 3) : 0) + (helion ? me.res[5] : 0);
    return spend >= Math.max(0, (card.cost || 0) - (disc || 0));
  }

  // [F220] the engine holds PLAYED_CAP cards in play per player (state.h TFM_PLAYED_CAP; the corporation counts) and lists no further play but events
  tableauFull(card) { return card.type !== 3 && (this.view.players[this.view.human].played || []).length >= PLAYED_CAP; }
  whyNot(card, bare, disc = 0) {
    const v = this.view, me = v.players[v.human];
    const r = [];
    // [F220] a full tableau: the one reason that counts, whatever else is met (events still go: they have their own pile)
    if (this.tableauFull(card)) { const s = t('why.full', { n: PLAYED_CAP }); return bare ? s : t('why.prefix', { list: s }); }
    for (const q of card.req || []) {
      if (this.reqMet(q) !== false) continue;
      const mx = q.max, op = mx ? '≤' : '≥';
      if ('temperature' in q) r.push(t('why.temp', { op, n: q.temperature }));
      else if ('oxygen' in q) r.push(t('why.oxy', { op, n: q.oxygen }));
      else if ('oceans' in q) r.push(t('why.oceans', { op, n: q.oceans }));
      else if ('tag' in q) r.push(t('why.tags', { n: q.count || 1, tag: t('tag.' + q.tag) }));
      else { const w = reqWords(q); if (w) r.push(t('why.needs', { what: w })); }
    }
    const floor = (res) => (res === 0 ? -5 : 0);
    for (const [res, amt] of card.ip || []) if (amt < 0 && me.prod[res] + amt < floor(res)) r.push(t('why.ownProd', { res: resName(res) }));
    for (const [res, n] of card.atk || []) if (!v.players.some((p) => p.prod[res] - n >= floor(res))) r.push(t('why.anyProd', { res: resName(res) }));
    // [S175] tfmbot.com's Hired Raiders: nobody -- you included, after paying the card -- has any M€ or steel to steal
    // (the engine's reasons, tw_hr_targets_json: the same function that left the card out of the move list)
    const hr = this.hr;
    if (hr && card.id === hr.card && !hr.ok) {
      let s = t('why.hr', { a: resName(0), b: resName(1) });
      const own = hr.p.find((x) => x.id === v.human)?.o.find((o) => o.r === 0);
      if (own && hr.spent > 0 && own.why === 1 && own.have + hr.spent > 0) s += ` (${t('hr.afterPay', { res: resName(0) })})`;
      r.push(s);
    }
    if (!r.length) {
      const tags = (card.tags || []).map((i) => TAGS[i]), helion = this.db.name(me.corp) === 'Helion';
      const spend = me.res[0] + (tags.includes('building') ? me.res[1] * (me.steelv ?? 2) : 0) + (tags.includes('space') ? me.res[2] * (me.tiv ?? 3) : 0) + (helion ? me.res[5] : 0);
      const cost = Math.max(0, (card.cost || 0) - (disc || 0));
      r.push(spend < cost ? t('why.cost', { cost, have: me.res[0], extra: (me.res[1] ? t('why.steel', { n: me.res[1] }) : '') + (me.res[2] ? t('why.ti', { n: me.res[2] }) : '') }) : t('why.notNow'));
    }
    return bare ? r.join('; ') : t('why.prefix', { list: r.join('; ') });
  }

  // the reason bubble over a hand card (whyNot), until the next tap elsewhere or a few seconds
  handTip(el, card, disc) {
    this.closeHandTip();
    const tip = h('div', 'handtip', esc(this.whyNot(card, false, disc)));
    $('#flyer').appendChild(tip);
    const r = el.getBoundingClientRect(), w = tip.offsetWidth;
    tip.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
    tip.style.top = `${Math.max(8, r.top - tip.offsetHeight - 10)}px`;
    el.__tip = tip;
    const off = (e) => { if (!el.contains(e.target)) this.closeHandTip(); };
    this.handTipNow = { el, tip, off };
    setTimeout(() => document.addEventListener('pointerdown', off, true), 0);
    this.handTipT = setTimeout(() => this.closeHandTip(), 5000);
    this.audio.bad?.();
  }
  closeHandTip() {
    const x = this.handTipNow;
    if (!x) return;
    this.handTipNow = null; clearTimeout(this.handTipT);
    document.removeEventListener('pointerdown', x.off, true);
    x.tip.remove(); x.el.__tip = null;
  }

  hexTip(s, e, sticky) {
    let tip = $('#hextip');
    if (!tip) { tip = h('div', 'panel'); tip.id = 'hextip'; tip.style.cssText = 'position:absolute;pointer-events:none;padding:6px 9px;font-size:12px;z-index:45;max-width:280px'; $('#ui').appendChild(tip); }
    // a mouse tip waits until the pointer rests on a hex and goes the moment it moves again, so it never trails
    // the cursor across the board in the way of what you're looking at (an inspect tap shows it at once, briefly)
    clearTimeout(this.hexTipT);
    tip.style.display = 'none';
    if (s < 0 || !this.map) return;
    const x = e.clientX, y = e.clientY;
    if (sticky) { this.hexTipShow(tip, s, x, y); this.hexTipT = setTimeout(() => { tip.style.display = 'none'; }, 1800); }
    else this.hexTipT = setTimeout(() => this.hexTipShow(tip, s, x, y), 550);
  }

  hexTipShow(tip, s, x, y) {
    if (!this.map) return;
    const sp = this.map.spaces[s];
    const tile = this.view?.tiles.find((x) => x[0] === s);
    const kind = t('hex.' + sp.kind) + (sp.volc ? t('hex.volcanic') : '');
    const bname = (b) => (BONUS_NAME[b] ? t('bonus.' + b) : null);
    const bonus = tj(sp.b.map(bname).filter(Boolean));
    let gain = '';
    if (this.board.highlighted.has(s)) {
      const parts = sp.b.map(bname).filter(Boolean);
      // (oceans this move already placed count, in the engine's order: a card's second ocean next to its first, the tile
      // beside the 0 °C bonus ocean asked before it -- flows.js keeps them in flow.oceans)
      const picked = new Set((this.flow?.oceans || []).filter((x) => x !== s));
      const oceans = (sp.adj || []).filter((n) => picked.has(n) || this.view.tiles.some((x) => x[0] === n && x[1] === 0)).length;
      if (oceans) parts.push(t('hex.adjOceans', { m: oceans * 2, n: oceans }));
      gain = parts.length ? `<br><span style="color:#7dffb0">${esc(t('hex.gives', { list: parts.join(' + ') }))}</span>` : `<br><span style="color:#9aa3b5">${esc(t('hex.noBonus'))}</span>`;
    }
    const loreKey = 'lore.' + sp.name;
    const lore = sp.name && LORE[sp.name] ? `<div class="lore">${esc(tHas(loreKey) ? t(loreKey) : LORE[sp.name])}</div>` : '';
    const rc = this.rowCol(s), where = rc ? `<br><span style="color:#9aa3b5">${esc(t('hex.rcTitle', { r: rc[0], c: rc[1] }))}</span>` : '';
    // Land Claim: the flag on the hex, said in words (who reserved it, and what that means)
    const claim = !tile && (this.view?.claims || []).find((c) => c[0] === s);
    const lc = claim && this.db.byName.get('Land Claim');
    const claimed = claim ? `<br><span style="color:${PCOL[claim[1]]}">🚩 ${esc(t('hex.claimed', { card: lc ? cardName(lc) : 'Land Claim', who: this.pname(claim[1]) }))}</span>` : '';
    tip.innerHTML = `<b>${esc(sp.name ? spaceName(sp.name) : kind)}</b>${where}${claimed}${gain}${sp.name ? `<br><span style="color:#9aa3b5">${esc(kind)}</span>` : ''}${bonus && !gain ? `<br>${esc(t('hex.bonus', { list: bonus }))}` : ''}${tile ? `<br>${esc(TILE_NAME[tile[1]] ? t('tile.' + tile[1]) : t('hex.tile'))}${tile[2] >= 0 ? ` · <span style="color:${PCOL[tile[2]]}">${esc(this.pname(tile[2]))}</span>` : ''}` : ''}${lore}`;
    tip.style.display = 'block';
    tip.style.left = Math.min(innerWidth - 250, x + 14) + 'px';
    tip.style.top = (y + 14) + 'px';
  }
}
