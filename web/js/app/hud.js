// hud.js -- App's always-on screen: the global parameter tracks, the player boards, a player's tableau,
// the action panel and turn rows, the status line and toasts, and layout() (the globe's insets).
import { t, tagName, tj, tw } from '../i18n.js';
import { CARD_RES_ICON, RES, TAGS, cardActions, cardEl, cardName, cardTags } from '../cards/cards.js';
import { $, h, esc } from '../dom.js';
import { D, AK } from '../protocol.js';
import { SP } from './content.js';
import { PCOL, PHONE_DRAWER, PMARK_MS, REPLAY, STACK_N, TB_VIEWS, cresName, critName, lsPick, maName, pace, resName, seatOrder, spName, tiedIds } from './shared.js';
import { asset } from '../assets.js';
import { closeColonyView, openColonyView, refreshColonyView } from './colony_view.js';
import { openTurmoil, partyName, refreshTurmoil } from './turmoil_view.js';
import { hatOn } from '../festive.js';

// the phone columns' track colours (app.css .gside --tc): a colour per step, between stops [position 0..1, '#rrggbb']
const TRACK_RAMP = {
  '#t-temp': [[0, '#4a2bd4'], [3 / 18, '#3158f0'], [6 / 18, '#2398ee'], [8 / 18, '#2fc6ec'], [9 / 18, '#bfeef0'], [10 / 18, '#f7e47a'], [12 / 18, '#fbbf32'], [14 / 18, '#ff8a2a'], [16 / 18, '#f5532b'], [1, '#e0242f']],
  '#t-oxy': [[0, '#1f9c72'], [0.5, '#3cc86c'], [1, '#b4f062']],
};
const rampAt = (stops, x) => {
  let j = 1; while (j < stops.length - 1 && stops[j][0] < x) j++;
  const [p0, c0] = stops[j - 1], [p1, c1] = stops[j], f = Math.max(0, Math.min(1, (x - p0) / (p1 - p0 || 1)));
  const ch = (c, i) => parseInt(c.slice(1 + 2 * i, 3 + 2 * i), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(ch(c0, i) + (ch(c1, i) - ch(c0, i)) * f).toString(16).padStart(2, '0')).join('');
};

// Protected Habitats' badge on a player's plants (renderPlayers): a shield
const SHIELD_SVG = '<svg viewBox="0 0 16 18" aria-hidden="true"><path d="M8 1 14.6 3.6V8.6C14.6 12.6 11.7 15.7 8 17 4.3 15.7 1.4 12.6 1.4 8.6V3.6Z" fill="#2f9e55" stroke="#dfffe6" stroke-width="1.4" stroke-linejoin="round"/><path d="M5 9.2 7.2 11.4 11.2 6.9" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// [a player 10-16] the persistent "you pay N M€ less" sources (their rules text; the engine's get_card_discount): card -> [N, the tag
// it applies to, or 'all' for every card you play]. One-time discounts (Indentured Workers, Eccentric Sponsor) are not listed
const HUD_DISCOUNTS = {
  'Anti-Gravity Technology': [2, 'all'], 'Earth Catapult': [2, 'all'], 'Research Outpost': [1, 'all'],
  'Earth Office': [3, 'earth'], Teractor: [3, 'earth'], 'Space Station': [2, 'space'], 'Mass Converter': [2, 'space'],
  'Quantum Extractor': [2, 'space'], Shuttles: [2, 'space'], 'Cheung Shing MARS': [2, 'building'],
  'Valley Trust': [2, 'science'], Thorgate: [3, 'power'],
};
// [a player 10-16] the persistent "you pay N M€ less" sources (their rules text; the engine's get_card_discount): card -> [N, the tag
// it applies to, or 'all' for every card you play]. One-time discounts (Indentured Workers, Eccentric Sponsor) are not listed

export class AppHud {
  // rows: optional [{ html, play }] -- each row gets a "Play" button (the hint's moves, made through the normal flow)
  toastLong(title, body, rows) {
    let hb = $('#hintbox');
    if (!hb) { hb = h('div', 'panel hintbox'); hb.id = 'hintbox'; $('#ui').appendChild(hb); hb.onclick = () => hb.remove(); }
    hb.innerHTML = `<b>${title}</b><div class="hb">${rows ? '' : body}</div><small>${esc(t('hint.footer'))}</small>`;
    this.hintCloseBtn(hb);
    if (rows) {
      const box = hb.querySelector('.hb');
      rows.forEach((r) => {
        const row = h('div', 'hbrow', `<span>${r.html}</span>`);
        if (r.play) { const b = h('button', 'ghost hbplay', esc(t('hint.play'))); b.onclick = (e) => { e.stopPropagation(); hb.remove(); r.play(); }; row.appendChild(b); }
        box.appendChild(row);
      });
    }
    clearTimeout(this.hbT); this.hbT = setTimeout(() => hb.remove(), rows ? 20000 : 9000);
  }

  // the hint box's explicit ✕ (a player: "tap anywhere to close" wasn't found); a tap in the box and the timeout still
  // close it too. Shared with the replay's hint box (replay.js hintBox)
  hintCloseBtn(hb) {
    const x = h('button', 'hbclose', '✕');
    x.type = 'button'; x.title = t('btn.close'); x.setAttribute('aria-label', t('btn.close'));
    x.onclick = (e) => { e.stopPropagation(); clearTimeout(this.hbT); hb.remove(); };
    hb.prepend(x);
  }

  // the hover tip of a piece of scenery (board3d.js skyHover: Soletta), styled like the hex tip; its
  // card's localized name. null hides it
  skyTip(name, x, y) {
    let tip = $('#skytip');
    if (!name) { if (tip) tip.style.display = 'none'; return; }
    if (!tip) { tip = h('div', 'panel'); tip.id = 'skytip'; tip.style.cssText = 'position:absolute;pointer-events:none;padding:6px 9px;font-size:12px;z-index:45;max-width:280px'; $('#ui').appendChild(tip); }
    const card = this.db?.byName.get(name);
    tip.innerHTML = `<b>${esc(card ? cardName(card) : name)}</b>`;
    tip.style.display = 'block';
    tip.style.left = Math.min(innerWidth - 160, x + 14) + 'px';
    tip.style.top = (y + 14) + 'px';
  }
  // the seats in display order: you first, then the others in seat order (standings, hover texts)
  seatsYouFirst() {
    const v = this.view, n = v?.players?.length || 2, me = v?.human ?? 0;
    return [me, ...Array.from({ length: n }, (_, i) => i).filter((i) => i !== me)];
  }
  toast(msg, color) {
    const t = $('#toast');
    t.textContent = msg; t.style.color = color || '#fff';
    t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  }

  // ---------------------------------------------------------------- rendering
  renderAll() {
    const v = this.view;
    if (!v) return;
    $('#gen').textContent = v.gen;
    $('#gen-ph').textContent = t('top.genN', { n: v.gen });   // (phones: "Gen 7" -- a bare number didn't read as the generation: user)
    this.renderTracks(v);
    $('#deckn').textContent = v.deck;
    $('#discn').textContent = `/ ${v.discard}`;
    this.renderPlayers();
    this.renderActions();
    this.renderHand();
    this.renderTurnCtl();
    this.renderStatus();
  }

  // Stepped tracks: one cell per step, bonus steps marked with their reward.
  buildTracks() {
    if (this.tracksBuilt) return;
    this.tracksBuilt = true;
    const mk = (sel, vals, bonus, label) => {
      const box = $(sel + ' .cells');
      vals.forEach((val, k) => {
        const c = h('div', 'c');
        c.dataset.v = val;
        c.style.setProperty('--k', k);
        if (TRACK_RAMP[sel]) c.style.setProperty('--tc', rampAt(TRACK_RAMP[sel], k / (vals.length - 1)));
        const b = bonus[val];
        if (b) { const i = b.ocean ? h('span', 'bn ocean') : h('img', 'bn' + (b.prod ? ' prod' : '')); if (!b.ocean) i.src = b.img; c.appendChild(i); c.classList.add('bonus'); }
        // the phone columns' bonus badge (app.css .gside .bb; hidden elsewhere): the reward's icon + "+1" beside the step,
        // joined to it, dimmed and ticked once the track is past it; a tap names it (touch screens have no tooltip)
        if (b) {
          c.appendChild(h('span', 'bb' + (b.prod ? ' prod' : b.ocean ? ' ocean' : ''), `${b.ocean ? '<i></i>' : `<img src="${b.img}" alt="">`}<b>+1</b>`));
          c.onclick = () => this.toast(c.title);
        }
        if (label && label(val)) { c.classList.add('major'); c.dataset.l = label(val); }
        const what = sel === '#t-temp' ? val + ' °C' : sel === '#t-oxy' ? val + ' % O₂' : t('track.ocean', { n: val });
        c.title = b ? t('track.bonus', { what, bonus: t(b.t) }) : what;
        box.appendChild(c);
      });
    };
    const temps = []; for (let t = -28; t <= 8; t += 2) temps.push(t);
    mk('#t-temp', temps, { [-24]: { img: asset('res/heat.png'), prod: 1, t: 'track.heatProd' }, [-20]: { img: asset('res/heat.png'), prod: 1, t: 'track.heatProd' }, 0: { ocean: 1, t: 'track.placeOcean' } }, (x) => (x % 10 === 0 || x === 8 ? (x > 0 ? '+' : '') + x : ''));
    const oxy = []; for (let o = 1; o <= 14; o++) oxy.push(o);
    mk('#t-oxy', oxy, { 8: { img: asset('temperature.png'), t: 'track.raiseTemp' } }, (o) => (o % 2 === 0 ? String(o) : ''));
    mk('#t-ocean', [1, 2, 3, 4, 5, 6, 7, 8, 9], {}, null);
  }
  // phones held upright: the global parameters leave the top bar for two slim columns either side of the board, as
  // on the printed board -- oxygen (+ the ocean count) up the left, the thermometer up the right. The same track
  // elements are moved (not copied), so renderTracks / the bump animations keep working; layout() places the columns
  placeTracks(on) {
    let L = $('#gside-l'), R = $('#gside-r');
    if (!L) {
      if (!on) return null;
      L = h('div', 'gside'); L.id = 'gside-l';
      R = h('div', 'gside'); R.id = 'gside-r';
      $('#top').after(L, R);
    }
    const oxy = $('#t-oxy');
    if (on && oxy.parentNode !== L) { L.append(oxy, $('#t-ocean')); R.append($('#t-temp')); }
    if (!on && oxy.parentNode === L) $('#top .deck').before($('#t-temp'), oxy, $('#t-ocean'));
    L.classList.toggle('hidden', !on); R.classList.toggle('hidden', !on);
    return on ? { L, R } : null;
  }
  renderTracks(v) {
    this.buildTracks();
    const set = (sel, cur, txt) => {
      $(sel + ' .val').textContent = txt;
      let last = null;
      $(sel + ' .cells').querySelectorAll('.c').forEach((c) => { const on = +c.dataset.v <= cur; c.classList.toggle('on', on); c.classList.remove('cur'); if (on) last = c; });
      if (last) last.classList.add('cur');
    };
    const mx = { temp: v.temp >= 8, oxy: v.oxy >= 14, ocean: v.oceans >= 9 };
    set('#t-temp', v.temp, `${v.temp > 0 ? '+' : ''}${v.temp}°${mx.temp ? ' ✓' : ''}`);
    set('#t-oxy', v.oxy, `${v.oxy}%${mx.oxy ? ' ✓' : ''}`);
    set('#t-ocean', v.oceans, `${v.oceans}/9${mx.ocean ? ' ✓' : ''}`);
    for (const k of ['temp', 'oxy', 'ocean']) $('#t-' + k).classList.toggle('maxed', mx[k]);
    // [Turmoil] the ruling party and your influence: a chip that opens the Turmoil panel (turmoil_view.js)
    let tc = $('#t-tur');
    if (v.tur && !tc) {
      tc = h('button', 'trk turchip', '<span class="tur-ico" aria-hidden="true">⚖</span><b class="val"></b>'); tc.type = 'button'; tc.id = 't-tur';
      tc.onclick = () => openTurmoil(this);
      $('#t-ocean').after(tc);
    }
    if (!v.tur && tc) tc.remove();
    if (v.tur && tc) {
      tc.querySelector('.val').textContent = partyName(v.tur.ruling);
      tc.title = t('tur.chipTitle', { ruling: partyName(v.tur.ruling), dominant: partyName(v.tur.dominant), n: v.tur.inf?.[v.human] ?? 0 });
      tc.setAttribute('aria-label', tc.title);
    }
    // [Venus Next] the Venus track (0 to 30 % in steps of 2 %; 8 %: draw a card, 16 %: +1 TR): a compact meter after the oceans.
    // It does not count toward the end of the game
    let vt = $('#t-venus');
    if (v.ven && !vt) {
      vt = h('div', 'trk', '<span class="ti venus-ico" aria-hidden="true">♀</span><div class="vbar"><i></i><u style="left:26.67%"></u><u style="left:53.33%"></u></div><b class="val"></b>');
      vt.id = 't-venus'; vt.title = t('top.venusTitle');
      $('#t-ocean').after(vt);
    }
    if (!v.ven && vt) vt.remove();
    // (the 2D map draws the four cities off Mars in a group beside the board: board2d.js setVenus)
    this.board.setVenus?.(v.ven ? (v.ven.cities?.length ? v.ven.cities : [-1, -1, -1, -1]) : null, [0, 1, 2, 3].map((i) => t('ven.city.' + i)));
    this.board.onVenusCity = (i) => { const o = this.view?.ven?.cities?.[i]; this.toast(o >= 0 ? t('ven.cityOf', { city: t('ven.city.' + i), who: this.pname(o) }) : t('ven.city.' + i)); };
    if (v.ven && vt) {
      vt.querySelector('.vbar i').style.width = `${Math.round((100 * v.ven.scale) / 30)}%`;
      vt.querySelector('.val').textContent = `${v.ven.scale}%${v.ven.scale >= 30 ? ' ✓' : ''}`;
      vt.classList.toggle('maxed', v.ven.scale >= 30);
      // the four cities off the board (Luna Metropolis, Dawn City, Stratopolis, Maxwell Base) and who built them: in the
      // meter's tooltip, and named on a tap (the 2D map draws them: board2d.js setVenus; the globe not yet)
      const built = (v.ven.cities || []).map((o, i) => (o >= 0 ? t('ven.cityOf', { city: t('ven.city.' + i), who: this.pname(o) }) : null)).filter(Boolean);
      vt.title = t('top.venusTitle') + (built.length ? ' ' + built.join(' · ') : '');
      vt.onclick = () => this.toast(`${t('ven.track', { n: v.ven.scale })}${built.length ? ' · ' + built.join(' · ') : ''}`);
    }
    const done = mx.temp && mx.oxy && mx.ocean;
    $('#top').classList.toggle('tfdone', done);
    let ban = $('#tf-done');
    if (done && !ban) { ban = h('div', 'tfdone-b', t('top.tfDone')); ban.id = 'tf-done'; ban.title = t('top.tfDone'); $('#top .deck').before(ban); }
    if (!done && ban) ban.remove();
  }

  renderPlayers() {
    this.hidePop?.();
    this.pbPops = new Map();                           // (a chip's popover text, by id: bindPop)
    const pop = (html) => { const id = this.pbPops.size; this.pbPops.set(id, html); return id; };
    const v = this.view, box = $('#players');
    // the panels are rebuilt; the feed below them is NOT touched: taking it out of the page and back in restarted
    // every entry's fade-in and lost its scroll, so the whole log flickered on each update (a player's report)
    const feed = $('#feed');
    for (const old of [...box.children]) if (old !== feed) old.remove();
    // the human first
    const order = seatOrder(v);                         // (you, then the others in turn order after you)
    for (const pid of order) {
      const p = v.players[pid];
      const el = h('div', 'pb');
      el.dataset.p = pid;
      el.style.setProperty('--pc', PCOL[pid]);
      const active = (v.phase === 2 || v.phase === 4) && v.active === pid && v.pending.kind !== D.OVER;
      const passed = (v.passed >> pid) & 1;
      if (active) el.classList.add('active');
      if (passed && v.phase === 2) el.classList.add('passed');
      const corp = p.corp >= 0 ? this.db.lname(p.corp) : t('pb.choosing');
      const first = v.first === pid ? `<span class="badge first" title="${esc(t('pb.firstTitle'))}"><img src="${asset('first-player.png')}" alt="">${esc(t('pb.first'))}</span>` : '';
      // only what is this player's own (whose action, who passed) -- the game phase is in the status bar
      let state = '';
      if (v.phase === 2 && passed) state = `<span class="badge st">${esc(t('pb.passed'))}</span>`;
      else if (v.phase === 2 && active) state = `<span class="badge st on" title="${esc(t('pb.actionOf', { n: Math.min(2, v.an + 1) }))}">●${Math.min(2, v.an + 1)}/2</span>`;
      else if (v.phase === 4 && active) state = `<span class="badge st on" title="${esc(t('pb.finalGreeneryOn'))}">●<img class="hx" src="${asset('tiles/greenery.png')}" alt=""></span>`;
      // Protected Habitats in play: a shield on the plants cell -- its owner's plants, animals and microbes can't be
      // removed by opponents (a player). A tap names it (touch screens have no tooltip)
      const guard = this.protectedText(pid);
      const res = p.res.map((x, r) => {
        const pr = p.prod[r];
        const extra = r === 1 ? ` <b>×${p.steelv}</b>` : r === 2 ? ` <b>×${p.tiv}</b>` : '';
        const pm = this.prodMarks?.[pid + ':' + r], age = pm ? performance.now() - pm.t : Infinity;
        const mark = pm && pm.d && age >= 0 && age < PMARK_MS ? `<span class="pmark${pm.d < 0 ? ' neg' : ''}" style="animation-delay:${(-age).toFixed(0)}ms">${pm.d > 0 ? '+' : '−'}${Math.abs(pm.d)}</span>` : '';
        const tip = t('pb.resTitle', { res: resName(r), n: x, p: (pr >= 0 ? '+' : '') + pr }) + (r === 3 && guard ? '\n' + guard : '');
        const shield = r === 3 && guard ? `<span class="shield" title="${esc(guard)}" role="img" aria-label="${esc(guard)}">${SHIELD_SVG}</span>` : '';
        return `<div class="rc${shield ? ' guarded' : ''}" title="${esc(tip)}"><img src="${asset(`res/${RES[r]}.png`)}" alt="">${shield}<span class="amt">${x}</span><span class="pr${pr < 0 ? ' neg' : ''}${mark ? ' pchg' : ''}"><span class="pbx">${pr >= 0 ? '+' : ''}${pr}</span>${extra}${mark}</span></div>`;
      }).join('');
      // the event slot counts EVENTS PLAYED (what awards/milestones and players
      // read), not event tags; an event's other tags never count
      const tagN = (i) => (TAGS[i] === 'event' ? (p.events || []).length : p.tags[i]);
      // discounts: [card, N, tag|'all'] of the player's played cards (the corporation included), each card once
      const discs = [...new Set(p.played)].map((c) => { const d = HUD_DISCOUNTS[this.db.name(c)]; return d ? [c, ...d] : null; }).filter(Boolean);
      const discLines = (list) => list.map(([c, n]) => `<div class="pl"><span>${esc(cardName(this.db.get(c)))}</span><b>−${n} M€</b></div>`).join('');
      const discOf = (tag) => discs.filter((d) => d[2] === tag), sumOf = (list) => list.reduce((a, d) => a + d[1], 0);
      const allD = discOf('all');
      // (only the counts the engine sends: a game without Venus Next has 12, and no Venus slot)
      const tags = TAGS.slice(0, p.tags.length).map((g, i) => {
        const dl = discOf(g), dtip = dl.length ? pop(`<h4>${esc(t('pb.popDiscTag', { tag: tagName(g), n: sumOf(dl) }))}</h4>${discLines(dl)}`) : null;
        return `<span class="tg${tagN(i) || dl.length ? '' : ' zero'}" ${dtip != null ? `data-pop="${dtip}" role="button" tabindex="0" aria-label="${esc(t('pb.popDiscTag', { tag: tagName(g), n: sumOf(dl) }))}"` : `title="${esc(g === 'event' ? t('pb.eventsPlayed') : tagName(g))}"`}><img src="${asset(`tags/${g}.png`)}" alt="">${tagN(i)}${dl.length ? `<span class="dsc">−${sumOf(dl)}</span>` : ''}</span>`;
      }).join('');
      const cardsInHand = p.hand.length;
      // at a glance, for both seats (a player): card actions not used yet this generation (the same cards as the
      // player's own action buttons), and each card's resource pile -- the card named in the tooltip
      const actCards = [...new Set([...(p.corp >= 0 && this.db.get(p.corp)?.nact ? [p.corp] : []), ...p.played.filter((c) => (this.db.get(c)?.actions || []).length || this.db.get(c)?.nact)])];
      const actsLeft = actCards.filter((c) => !p.act.includes(c)).length;
      // hover (a tap on a phone) a chip for the detail, one window each (a player): every action card and whether it was used
      // this generation; every card holding a resource; the discount cards played
      const actLines = actCards.map((c) => `<div class="pl${p.act.includes(c) ? ' used' : ''}"><span>${esc(cardName(this.db.get(c)))}</span><b>${esc(t(p.act.includes(c) ? 'pb.popUsed' : 'pb.popReady'))}</b></div>`).join('');
      const actsChip = actCards.length ? `<span class="fc acts${actsLeft ? '' : ' none'}" data-pop="${pop(`<h4>${esc(t('pb.actsLeft', { n: actsLeft, of: actCards.length }))}</h4>${actLines}`)}" role="button" tabindex="0" aria-label="${esc(t('pb.actsLeft', { n: actsLeft, of: actCards.length }))}">⚡<b>${actsLeft}</b></span>` : '';
      const handChip = `<span class="fc" ${allD.length ? `data-pop="${pop(`<h4>${esc(t('pb.popDiscAll', { n: sumOf(allD) }))}</h4>${discLines(allD)}`)}" role="button" tabindex="0" aria-label="${esc(t('pb.inHand'))}"` : `title="${esc(t('pb.inHand'))}"`}><img src="${asset('res/card.png')}" alt=""><b>${cardsInHand}</b>${allD.length ? `<span class="dsc">−${sumOf(allD)}</span>` : ''}</span>`;
      const pileList = Object.entries(p.cres || {}).map(([id, n]) => [+id, n]).filter(([id, n]) => n > 0 && CARD_RES_ICON[this.db.get(id)?.res]);
      const pileKinds = {};                            // a window per resource kind: every card holding that kind, with its count
      for (const [id, n] of pileList) { const r = CARD_RES_ICON[this.db.get(id).res]; (pileKinds[r] ||= []).push([id, n]); }
      const pileId = {};
      for (const [r, list] of Object.entries(pileKinds)) { const tot = list.reduce((a, [, n]) => a + n, 0); pileId[r] = pop(`<h4>${esc(`${tot} ${cresName(r === 'wild' ? 'resource' : r, tot)}`)}</h4>${list.map(([id, n]) => `<div class="pl"><span>${esc(cardName(this.db.get(id)))}</span><b>${n}</b></div>`).join('')}`); }
      const piles = pileList.map(([id, n]) => { const r = CARD_RES_ICON[this.db.get(id).res]; return `<span class="pile" data-pop="${pileId[r]}" role="button" tabindex="0" aria-label="${esc(`${cardName(this.db.get(id))}: ${n} ${cresName(r === 'wild' ? 'resource' : r, n)}`)}"><img src="${asset(`res/${r}.png`)}" alt=""><b>${n}</b></span>`; }).join('');
      el.innerHTML = `
        <div class="hd"><span class="nm" style="color:${PCOL[pid]}">${esc(this.pname(pid))}</span>${first}${this.pname(pid) === corp ? '' : `<span class="corp" title="${esc(corp)}">${esc(corp)}</span>`}
          <span class="badge tr" title="${esc(t('pb.trTitle'))}"><img src="${asset('res/tr.png')}" alt="">${esc(t('pb.tr', { n: p.tr }))}</span><span class="badge vp" title="${esc(t('pb.vpTitle'))}">${esc(t('pb.vp', { n: p.vp.total }))}</span>${state}</div>
        <div class="res">${res}</div>
        <div class="tags">${tags}</div>
        <div class="foot">${handChip}<span class="fc" title="${esc(t('pb.cities'))}"><img class="hx" src="${asset('tiles/city.png')}" alt=""><b>${p.cities}</b></span><span class="fc" title="${esc(t('pb.greeneries'))}"><img class="hx" src="${asset('tiles/greenery.png')}" alt=""><b>${p.greens}</b></span>${actsChip}</div>${piles ? `<div class="piles">${piles}</div>` : ''}`;
      if (pid !== v.human && !this.replay?.on) hatOn(el.querySelector('.hd .nm'));   // (festive.js: the holidays only)
      const sh = el.querySelector('.rc .shield');
      if (sh) sh.addEventListener('click', (e) => { e.stopPropagation(); this.toast(guard, '#9be7a8'); });   // (not the board's tableau toggle)
      this.uiFx.panel(el, pid, p);
      this.bindPop(el);
      this.bindPeek(el, pid);
      box.insertBefore(el, feed);                    // (null: at the end)
    }
    if (feed && feed.parentNode !== box) box.appendChild(feed);
  }

  // Protected Habitats (its rule: "Opponents may not remove your plants, animals or microbes"): the line said about
  // player pid if they have it in play, else ''. (During setup app.js mask() empties the opponent's tableau: no shield)
  protectedText(pid) {
    const ph = this.db.byName.get('Protected Habitats'), p = this.view.players[pid];
    if (!ph || !p || !p.played.includes(ph.id)) return '';
    return pid === this.view.human ? t('pb.protected', { card: this.db.lname(ph.id) }) : t('pb.protectedOf', { card: this.db.lname(ph.id), who: this.pname(pid) });
  }

  // [a player 10-16] a chip's window (data-pop = its id in this.pbPops): hover on a mouse, a tap on a touch screen (tap again or
  // anywhere else to close); the press never reaches the panel's own handler, so it does not open the tableau
  bindPop(el) {
    el.addEventListener('mouseover', (e) => { const c = e.target.closest?.('[data-pop]'); if (c && el.contains(c) && !this.popTouch) this.showPop(c); });
    el.addEventListener('mouseout', (e) => { const c = e.target.closest?.('[data-pop]'); if (c && !c.contains(e.relatedTarget) && !this.popTouch) this.hidePop(); });
    el.addEventListener('click', (e) => {
      const c = e.target.closest?.('[data-pop]');
      if (!c || !el.contains(c)) return;
      e.stopPropagation();
      if (this.popChip === c && this.popTouch) { this.hidePop(); return; }
      this.popTouch = e.detail === 0 || e.pointerType === 'touch' || matchMedia('(pointer: coarse)').matches;
      this.showPop(c);
    }, true);
    el.addEventListener('keydown', (e) => { const c = e.target.closest?.('[data-pop]'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.popTouch = true; this.popChip === c ? this.hidePop() : this.showPop(c); } });
  }
  showPop(chip) {
    const html = this.pbPops?.get(+chip.dataset.pop);
    if (!html) return;
    let box = $('#pbpop');
    if (!box) {
      box = h('div', 'pbpop'); box.id = 'pbpop'; box.setAttribute('role', 'tooltip');
      document.body.appendChild(box);
      document.addEventListener('pointerdown', (e) => { if (this.popTouch && !e.target.closest?.('[data-pop], #pbpop')) this.hidePop(); }, true);
    }
    box.innerHTML = html; box.style.display = 'block'; this.popChip = chip;
    const r = chip.getBoundingClientRect(), w = box.offsetWidth, hh = box.offsetHeight;
    let x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8), y = r.bottom + 6;
    if (y + hh > innerHeight - 8) y = Math.max(8, r.top - hh - 6);
    box.style.left = `${x}px`; box.style.top = `${y}px`;
  }
  hidePop() { const b = $('#pbpop'); if (b) b.style.display = 'none'; this.popChip = null; this.popTouch = false; }

  bindPeek(el, pid) {
    let t = null, touchAt = -1e9;
    // (a tap also sends the compatibility mouse events, mouseenter among them -- a MouseEvent: no pointerType -- so a tap on
    // the Protected Habitats shield opened the tableau a beat after its toast: a mouse-over right after a touch is no hover)
    el.addEventListener('mouseenter', (e) => { if (e.pointerType === 'touch' || performance.now() - touchAt < 1000) return; t = setTimeout(() => { if (!el.querySelector('[data-pop]:hover')) this.showTableau(pid, false); }, 250); });
    el.addEventListener('mouseover', (e) => { if (e.target.closest?.('[data-pop]')) clearTimeout(t); });   // (a chip's own window, not the tableau: bindPop)
    el.addEventListener('mouseleave', () => { clearTimeout(t); setTimeout(() => { if (!$('#tableau:hover') && !$('#tableau').classList.contains('over')) this.hideTableau(); }, 120); });
    el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { touchAt = performance.now(); if (e.target.closest?.('[data-pop]')) return; t = setTimeout(() => this.showTableau(pid, false), 320); } });
    el.addEventListener('pointerup', () => clearTimeout(t));
    el.addEventListener('pointercancel', () => clearTimeout(t));
    el.addEventListener('click', () => { this.audio.tick(); this.tableauPid === pid && !$('#tableau').classList.contains('hidden') ? this.hideTableau() : this.showTableau(pid, false); });
  }

  // over: true = opened from a dialog (the draft / research pick: dialogs.js tableauPeeks) -- drawn OVER the dialog,
  // which stays as it is underneath, and closed only by the ✕, Esc or a press outside (no close on mouse-out);
  // false = from a player board; left out (a redraw: the view switch, a language change) = as it was
  showTableau(pid, over) {
    // (a panel of the game before: the menu closing over it is a mouse-over, and its timer ends in the next game, which may
    // have fewer players -- a page error 12-27)
    const p = this.view?.players?.[pid], tb = $('#tableau');
    if (!p) { this.tableauPid = null; this.hideTableau(); return; }
    this.tableauPid = pid;
    if (over != null) tb.classList.toggle('over', !!over);
    tb.innerHTML = '';
    // an explicit close: a press inside the panel never closes it (on phones that press is how you scroll it)
    const x = tb.appendChild(h('button', 'tbclose', '✕'));
    x.type = 'button'; x.title = t('btn.close'); x.setAttribute('aria-label', t('btn.close'));
    x.onclick = (e) => { e.stopPropagation(); this.audio.tick(); this.hideTableau(); };
    const vp = p.vp;
    const mode = (this.tbView ||= lsPick('tableauView', TB_VIEWS, 'cards'));
    tb.dataset.view = mode;
    const hd2 = tb.appendChild(h('h2', '', `<span style="color:${PCOL[pid]}">${esc(this.pname(pid))}</span> <small>${p.corp >= 0 && this.db.lname(p.corp) !== this.pname(pid) ? esc(this.db.lname(p.corp)) + ' · ' : ''}${esc(t('pb.tr', { n: p.tr }))} · ${esc(t('pb.vp', { n: vp.total }))}</small>`));
    // the view switch (Cards / Stacked / Names): every player's tableau, remembered
    const sw = hd2.appendChild(h('span', 'tbview', Object.entries(TB_VIEWS).map(([k, key]) => `<button type="button" data-v="${k}" class="${k === mode ? 'on' : ''}" aria-pressed="${k === mode}">${esc(t(key))}</button>`).join('')));
    sw.setAttribute('role', 'group');
    sw.title = t('tab.viewTip');
    sw.onclick = (e) => {
      const b = e.target.closest('button[data-v]');
      if (!b || b.dataset.v === this.tbView) return;
      e.stopPropagation();
      this.audio.tick();
      this.tbView = b.dataset.v;
      try { localStorage.setItem('tableauView', this.tbView); } catch {}
      this.showTableau(pid);
    };
    // the VP breakdown reads as points ("Milestones: 5 VP", not "Milestones 5" -- a count it isn't)
    tb.appendChild(h('div', 'vpb', ['tr', 'cards', 'green', 'city', 'ms', 'aw', ...(vp.tur != null ? ['tur'] : [])].map((k) => `<span>${esc(t('vp.' + k))}: <b>${esc(t('pb.vp', { n: vp[k] }))}</b></span>`).join('')));
    // the player's tags in play (phones hide them on the boards): the board's own tag row
    const tagN = (i) => (TAGS[i] === 'event' ? (p.events || []).length : p.tags[i]);
    tb.appendChild(h('div', 'tags tbtags', TAGS.slice(0, p.tags.length).map((g, i) => `<span class="tg${tagN(i) ? '' : ' zero'}" title="${esc(g === 'event' ? t('pb.eventsPlayed') : tagName(g))}"><img src="${asset(`tags/${g}.png`)}" alt="">${tagN(i)}</span>`).join('')));
    const resOf = (c) => p.cres[c.id] ?? (c.res >= 0 && c.res != null && c.type === 2 ? 0 : undefined);
    const cardOf = (id) => { const c = this.db.get(id); return cardEl(c, { resCount: resOf(c), used: p.act.includes(id), vpNow: p.cvp?.[id], onClick: (card) => this.zoomCard(card) }); };
    // Names: one line per card -- its colour, name, tags, resources on it, printed VP, "used"
    const nameRow = (id) => {
      const c = this.db.get(id), res = resOf(c), r = h('div', `tbn t${c.type}`);
      r.innerHTML = `<span class="nm">${esc(cardName(c))}</span><span class="ntags">${cardTags(c).map((g) => `<img src="${asset(`tags/${TAGS[g]}.png`)}" alt="" title="${esc(tagName(TAGS[g]))}">`).join('')}</span>`
        + (res != null ? `<span class="nres"><img src="${asset(`res/${CARD_RES_ICON[c.res] || 'wild'}.png`)}" alt="">${res}</span>` : '')
        + (c.hasvp && c.vp ? `<span class="nvp" title="${esc(t('card.vp'))}">${c.vp}</span>` : p.cvp?.[id] != null ? `<span class="nvp" title="${esc(t('card.vp'))}">${p.cvp[id]}</span>` : '')
        + (p.act.includes(id) ? `<span class="nused">${esc(t('card.used'))}</span>` : '');
      r.title = cardName(c) === c.name ? c.name : `${cardName(c)} · ${c.name}`;
      r.onclick = (e) => { e.stopPropagation(); this.zoomCard(c); };
      return r;
    };
    let wrap = null;   // Stacked / Names: the colours sit side by side in one box
    const sect = (title, ids, opts = {}) => {
      if (!ids.length) return;
      const hd = h('div', 'sect', `${title} (${ids.length})`);
      if (opts.color) hd.style.color = opts.color;
      if (mode === 'stack') {
        // each colour: columns of overlapping cards, only the top strip (cost, tags, name, resources, used) showing
        wrap ||= tb.appendChild(h('div', 'tbstacks'));
        const grp = wrap.appendChild(h('div', 'stkgrp'));
        grp.appendChild(hd);
        const cols = grp.appendChild(h('div', 'stkcols'));
        const per = Math.ceil(ids.length / Math.ceil(ids.length / STACK_N));
        for (let i = 0; i < ids.length; i += per) {
          const col = cols.appendChild(h('div', 'stk'));
          for (const id of ids.slice(i, i + per)) col.appendChild(cardOf(id));
        }
        return;
      }
      if (mode === 'names') {
        wrap ||= tb.appendChild(h('div', 'tbnames'));
        const grp = wrap.appendChild(h('div', 'ngrp'));
        grp.appendChild(hd);
        for (const id of ids) grp.appendChild(nameRow(id));
        return;
      }
      tb.appendChild(hd);
      const g = h('div', 'grid' + (opts.row ? ' row' : ''));
      for (const id of ids) g.appendChild(cardOf(id));
      tb.appendChild(g);
    };
    const blue = p.played.filter((c) => this.db.get(c).type === 2 && c !== p.corp);
    const hasAct = (c) => (this.db.get(c).actions || []).length > 0 || this.db.get(c).nact;
    // one row per card colour (each row scrolls sideways)
    sect(t('tab.corp'), p.corp >= 0 ? [p.corp] : [], { row: true, color: '#c9ced8' });
    sect(t('tab.preludes'), p.preludes, { row: true, color: '#e29ac8' });
    sect(t('tab.blue'), [...blue.filter(hasAct), ...blue.filter((c) => !hasAct(c))], { row: true, color: '#6cb6ff' });
    sect(t('tab.green'), p.played.filter((c) => this.db.get(c).type === 1), { row: true, color: '#7fdc8a' });
    sect(t('tab.red'), p.events, { row: true, color: '#ff8a7a' });
    if (pid === this.view.human && p.hand.length) sect(t('tab.hand'), p.hand);
    if (!tb.querySelector('.grid, .stk, .tbn')) tb.appendChild(h('div', 'sect', t('tab.none')));
    // Protected Habitats: its owner's animal / microbe counts get the plants' shield too (app.css #tableau.guarded)
    tb.classList.toggle('guarded', !!this.protectedText(pid));
    tb.classList.remove('hidden');
    tb.onmouseleave = (e) => { if (e.buttons || tb.classList.contains('over')) return; this.hideTableau(); };   // (not while dragging a row's scrollbar)
    // a mouse wheel scrolls a card row sideways (otherwise only trackpads / shift+wheel can)
    tb.querySelectorAll('.grid.row').forEach((row) => row.addEventListener('wheel', (e) => {
      if (row.scrollWidth <= row.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      row.scrollLeft += document.documentElement.dir === 'rtl' ? -e.deltaY : e.deltaY; e.preventDefault();   // (RTL rows start at the right: scrollLeft runs 0 .. negative)
    }, { passive: false }));
    // a press outside it closes it (the player boards keep their own toggle; a zoomed card stays open over it).
    // Inside, nothing closes it but the ✕: on a phone every scroll starts as a press on the panel
    if (!this.tableauOutside) {
      this.tableauOutside = (e) => {
        if ($('#tableau').classList.contains('hidden')) return;
        if (e.target.closest('#tableau') || e.target.closest('.pb') || e.target.closest('#zoom, .zoom') || e.target.closest('.tbpeek')) return;   // (.tbpeek: a dialog's tableau button toggles it itself)
        this.hideTableau();
      };
      document.addEventListener('pointerdown', this.tableauOutside, true);
    }
  }

  // legal entries grouped by what the player clicks first
  entries() {
    const m = new Map();
    (this.legal || []).forEach((a, i) => {
      let key;
      switch (a.k) {
        case AK.PLAY: key = 'card:' + a.card; break;
        case AK.SP: key = a.sp === 0 ? 'sell:' + a.disc[0] : 'sp:' + a.sp; break;
        case AK.MS: key = 'ms:' + a.ma; break;
        case AK.AW: key = 'aw:' + a.ma; break;
        case AK.BLUE: key = 'blue:' + a.card; break;
        case AK.PLANTS: key = 'plants'; break;
        case AK.HEAT: key = 'heat'; break;
        case AK.PASS: key = 'pass'; break;
        case AK.END: key = 'end'; break;
        case AK.TRADE: key = 'trade:' + a.tile; break;
        case AK.BUILD_COL: key = 'bcol:' + a.tile; break;
        case AK.COL_BONUS: key = 'cbonus'; break;
        // [Turmoil] a delegate to a party, the ruling party's action, an answer to a Turmoil decision
        case AK.SEND: key = 'deleg:' + a.party; break;
        case AK.PARTY: key = 'pact'; break;
        case AK.TCHOICE: key = 'tch'; break;
        default: key = 'k' + a.k;
      }
      if (!m.has(key)) m.set(key, []);
      m.get(key).push(i);
    });
    // [Turmoil] a party's free delegate (the lobby's, once a generation) stands in for its paid one
    for (const [key, idxs] of m) if (key.startsWith('deleg:')) { const free = idxs.filter((x) => this.legal[x].or === 0); if (free.length && free.length < idxs.length) m.set(key, free); }
    return m;
  }

  // open the Actions drawer (phones) scrolled to one of its sections
  openDrawerAt(sel) {
    const a = $('#actions');
    a.classList.add('open');
    const tog = $('#actions-toggle'); if (tog) tog.textContent = t('btn.closeDrawer');
    const blk = $(sel);
    if (blk) setTimeout(() => a.scrollTo({ top: blk.offsetTop - 6, behavior: 'smooth' }), 60);
  }

  // [Colonies, /experimental] the tiles in play: name, track (the trade income it gives now), colonies (owner colours, in build
  // order, up to 3), the trade fleet parked there; Trade and Build buttons when that move is legal now. A colony bonus you owe
  // (after a trade) opens its choice at once
  // a colony benefit [op, res, qty] in words (tfmc colonies.h TFM_CB_*: 1 production, 2 resources, 3 resources on a card, 4 draw
  // cards, 5 draw and discard one, 6 an ocean)
  colBenefit(op, res, qty, cardRes) {
    const CR = { 6: 'animal', 8: 'microbe', 10: 'floater', 7: 'wild' };
    switch (op) {
      case 1: return t('col.gProd', { n: qty, res: resName(res, qty) });
      case 2: return t('col.gRes', { n: qty, res: resName(res, qty) });
      case 3: return t('col.gCard', { n: qty, res: cresName(CR[cardRes] || 'resource', qty) });
      case 4: return t('col.gDraw', { n: qty });
      case 5: return t('col.gDrawDiscard', { n: qty });
      case 6: return t('col.gOcean');
      default: return '';
    }
  }
  colGives(tl) {
    if (!tl.tr) return '';
    if (!tl.active) return `<span>${esc(t('col.inactive', { res: cresName({ 6: 'animal', 8: 'microbe', 10: 'floater' }[tl.cr] || 'resource', 2) }))}</span>`;
    const tr = this.colBenefit(tl.tr[0], tl.tr[1][tl.track], tl.tr[2][tl.track], tl.cr);
    const nb = Math.min(tl.owners.length, 2), bd = tl.owners.length < 3 ? this.colBenefit(tl.b[0], tl.b[1], tl.b[2 + nb], tl.cr) : '';
    const cb = this.colBenefit(tl.cb[0], tl.cb[1], tl.cb[2], tl.cr);
    return [tr && `<span>${esc(t('col.tradeNow', { what: tr }))}</span>`, cb && `<span>${esc(t('col.ownerBonus', { what: cb }))}</span>`,
      bd && `<span>${esc(t('col.buildGives', { what: bd }))}</span>`].filter(Boolean).join('');
  }

  // the whole trade track of a colony tile: what each step pays, the current step lit, the steps the track cannot fall below
  // (your colonies) dimmed. [op, res[7], qty[7]] as colBenefit reads them
  colTrackCells(tl) {
    const RI = ['megacredit', 'steel', 'titanium', 'plant', 'power', 'heat'], CRI = { 6: 'animal', 8: 'microbe', 10: 'floater' };
    return Array.from({ length: 7 }, (_, k) => {
      const op = tl.tr[0], res = tl.tr[1][k], q = tl.tr[2][k];
      const icon = op === 1 || op === 2 ? RI[res] : op === 3 ? CRI[tl.cr] || 'wild' : 'card';
      const tip = `${t('col.stepN', { n: k })}: ${this.colBenefit(op, res, q, tl.cr)}`;
      return `<span class="tk${k === tl.track ? ' on' : ''}${k < tl.owners.length ? ' floor' : ''}${op === 1 ? ' pr' : ''}" title="${esc(tip)}"><b>${q}</b><img src="${asset(`res/${icon}.png`)}" alt=""></span>`;
    }).join('');
  }

  renderColonies(ent) {
    const v = this.view, cb = v.col, blk = $('#col-blk');
    if (!blk) return;
    blk.classList.toggle('hidden', !cb);
    if (!cb) { closeColonyView(true); return; }
    const fl = cb.pl.map((p, i) => `<span style="color:${PCOL[i]}">${esc(this.pname(i))} ${p.fleet - p.used}/${p.fleet}</span>`).join(' · ');
    $('#colfleet').innerHTML = `${esc(t('col.fleets'))} ${fl}<br><span class="cprice">${esc(t('col.price'))}</span>`;
    this.colEnt = ent;   // (the big view's Trade / Build buttons: colony_view.js)
    const box = $('#cols'); box.innerHTML = '';
    for (const tl of cb.tiles) {
      const row = h('div', 'colt' + (tl.active ? '' : ' off'));
      const track = this.colTrackCells(tl);
      const owners = tl.owners.map((o) => `<b class="cdot" style="background:${PCOL[o]}" title="${esc(this.pname(o))}"></b>`).join('');
      const visit = tl.visitor >= 0 ? `<span class="cvis" style="color:${PCOL[tl.visitor]}" title="${esc(tw('col.visitor', { who: this.pname(tl.visitor) }, this.isYou(tl.visitor)))}">⛴</span>` : '';
      // (the name: a button that opens the tile's big view, colony_view.js; a press on the row's track does the same)
      row.innerHTML = `<button type="button" class="cnm" data-col="${tl.id}" aria-label="${esc(t('col.viewOpen', { col: tl.name }))}" title="${esc(t('col.viewOpen', { col: tl.name }))}">${esc(tl.name)}<span class="cvo" aria-hidden="true">⤢</span></button>${owners}${visit}<span class="ctrack" title="${esc(t('col.track', { n: tl.track }))}">${track}</span>`;
      row.onclick = (e) => { if (e.target.closest('.cbtns')) return; this.audio.tick(); openColonyView(this, tl.id, row.querySelector('.cnm')); };
      // what it gives: trading now (at the track), its colony owners on every trade, building there
      const give = this.colGives(tl);
      if (give) row.insertAdjacentHTML('beforeend', `<div class="cgive">${give}</div>`);
      const bt = h('span', 'cbtns');
      for (const [key, label] of [['trade:' + tl.id, 'col.trade'], ['bcol:' + tl.id, 'col.build']]) {
        if (!ent.has(key)) continue;
        const b = h('button', 'ghost cact', esc(t(label)));
        b.dataset.k = key; b.title = t(label + 'Title', { col: tl.name });
        b.setAttribute('aria-label', `${t(label)}: ${tl.name}`);
        b.onclick = () => { this.audio.tick(); this.startFlow(key); };
        bt.appendChild(b);
      }
      row.appendChild(bt);
      row.setAttribute('aria-label', `${tl.name}. ${t('col.track', { n: tl.track })}. ${t('col.colonies', { n: tl.owners.length })}`);
      box.appendChild(row);
    }
    refreshColonyView();
    refreshTurmoil(this);
    // (a colony bonus to answer is asked by setupDecision: colBonusModal)
  }

  renderActions() {
    const v = this.view, ent = this.myTurn() && (v.pending.kind === D.ACTION || v.pending.kind === D.FG) ? this.entries() : new Map();
    // turn box
    const tb = $('#turnbox');
    const pk = v.pending.kind;
    let who, sub = '';
    if (pk === D.OVER) { who = esc(t('turn.gameOver')); sub = esc(v.tie ? (tiedIds(v).includes(v.human) ? t('turn.draw') : t('turn.wins', { who: tj(tiedIds(v).map((i) => this.pname(i))) })) : v.winner === v.human ? t('turn.youWin') : t('turn.wins', { who: this.pname(v.winner) })); }
    else if (this.awaitingConfirm) { who = esc(t(this.confirmWhat === 'preludes' ? 'turn.confirmPre' : 'turn.confirm')); sub = esc(t('turn.confirmSub')); }
    else if (v.pending.player === v.human) { who = '<span style="color:' + PCOL[v.human] + '">' + esc(t('turn.yours')) + '</span>'; sub = this.decisionText(); }
    else { who = `<span style="color:${PCOL[v.pending.player] || '#fff'}">${esc(this.pname(v.pending.player))}</span>`; sub = esc(t(this.botThinking ? 'turn.thinking' : 'turn.toMove')); }
    tb.innerHTML = `<div class="who">${who}</div><div class="sub">${sub}</div><div class="row"></div>`;
    const row = tb.querySelector('.row');
    const btn = (label, key, cls = 'ghost') => { if (!ent.has(key)) return; const b = h('button', cls, label); b.dataset.k = key; b.onclick = () => this.startFlow(key); row.appendChild(b); };
    // [Venus Next] World Government Terraforming (after production, the first player): one global parameter, for nobody
    if (this.wgtDue()) for (let i = 0; i < 4; i++) btn(esc(t(`wgt.${i}`)), 'sp:' + (8 + i), 'primary');
    btn(esc(t('act.plants')), 'plants');
    btn(esc(t('act.heat')), 'heat');
    btn(esc(t('act.endTurn')), 'end');
    btn(esc(t(pk === D.FG ? 'act.done' : 'act.passGen')), 'pass');
    // the one thing to do next, lit the same way in both places
    tb.classList.toggle('confirm', !!this.awaitingConfirm);
    if (this.awaitingConfirm) { const b = h('button', 'primary confirmbtn', esc(t(this.confirmWhat === 'preludes' ? 'btn.confirmPre' : 'btn.confirmTurn'))); b.onclick = () => $('#btn-confirm').click(); row.appendChild(b); }
    if (!row.children.length) row.remove();

    // standard projects
    // [Turmoil] Reds ruling: a TR step costs 3 M€ more -- shown on the projects that raise a parameter still open
    // (Asteroid, Aquifer, Greenery, Air Scrapping) and on the two conversions; the engine charges it with the action
    const redsOn = v.tur?.ruling === 4;
    const redsSp = (i) => redsOn && ((i === 2 && v.temp < 8) || (i === 3 && v.oceans < 9) || (i === 4 && v.oxy < 14) || (i === 7 && v.ven && v.ven.scale < 30));
    const spCost = (i, cost) => (typeof cost === 'number' ? `${cost}${redsSp(i) ? ` <b class="redstax" title="${esc(t('tur.redsTax'))}">+3</b>` : ''} M€` : esc(t('sp.0.cost')));
    this.spCostHtml = spCost;
    const sps = $('#sps'); sps.innerHTML = '';
    SP.forEach((sp, i) => {
      const key = i === 0 ? null : 'sp:' + i;
      const enabled = i === 0 ? [...ent.keys()].some((k) => k.startsWith('sell:')) : ent.has(key);
      const b = h('button', 'abtn', `<span class="nm">${esc(spName(i))}<span class="prog">${esc(t(`sp.${i}.what`))}</span></span><span class="cost">${spCost(i, sp.cost)}</span>`);
      b.disabled = !enabled; b.dataset.k = 'sp:' + i;   // (data-k: what the tutorial points at)
      b.onclick = () => (i === 0 ? this.sellFlow() : this.startFlow(key));
      sps.appendChild(b);
    });
    // [Colonies] Build Colony is a standard project too (17 M€): one button; the tile is asked when more than one allows it
    if (v.col) {
      const b = h('button', 'abtn', `<span class="nm">${esc(spName(6))}<span class="prog">${esc(t('sp.6.what'))}</span></span><span class="cost">17 M€</span>`);
      b.disabled = ![...ent.keys()].some((k) => k.startsWith('bcol:')); b.dataset.k = 'sp:6';
      b.onclick = () => this.buildColFlow();
      sps.appendChild(b);
    }
    // [Venus Next] Air Scrapping (15 M€): raise Venus one step
    if (v.ven) {
      const b = h('button', 'abtn', `<span class="nm">${esc(spName(7))}<span class="prog">${esc(t('sp.7.what'))}</span></span><span class="cost">${spCost(7, 15)}</span>`);
      b.disabled = !ent.has('sp:7'); b.dataset.k = 'sp:7';
      b.onclick = () => this.startFlow('sp:7');
      sps.appendChild(b);
    }
    // blue actions
    const blues = $('#blues'); blues.innerHTML = '';
    const me = v.players[v.human];
    const actCards = [...new Set([...(me.corp >= 0 && this.db.get(me.corp).nact ? [me.corp] : []), ...me.played.filter((c) => (this.db.get(c).actions || []).length || this.db.get(c).nact)])];
    for (const c of actCards) {
      const card = this.db.get(c);
      const used = me.act.includes(c);
      // cards that collect resources show how many they hold (GHG Bacteria, Regolith Eaters, NRB, Psychrophiles...)
      const RICON = { 6: 'animal', 8: 'microbe', 9: 'science', 10: 'floater', 7: 'wild', 11: 'camp' };
      const held = card.res != null && card.res >= 0 && RICON[card.res] ? `<span class="resbadge" title="${esc(t('blue.onCard', { n: me.cres[c] ?? 0 }))}"><img src="${asset(`res/${RICON[card.res]}.png`)}" alt="">${me.cres[c] ?? 0}</span>` : '';
      const b = h('button', 'abtn', `<span class="nm">${esc(cardName(card))}<span class="prog">${esc(cardActions(card)[0] || t('blue.action'))}</span></span>${held}<span class="cost">${used ? esc(t('blue.used')) : ''}</span>`);
      b.disabled = !ent.has('blue:' + c); b.dataset.k = 'blue:' + c;
      b.onclick = () => this.startFlow('blue:' + c);
      blues.appendChild(b);
    }
    $('#blue-blk').classList.toggle('hidden', !actCards.length);
    this.renderColonies(ent);
    // the same actions in the turn row, so an unused card action is never forgotten:
    // one button per action card not yet used this generation, lit when it is legal now
    // three rows: card actions + conversions + claimable milestones / standard projects / undo + confirm + turn enders
    const strip = $('#turnacts'), spRow = $('#turnsp'), endRow = $('#turnend'), msRow = $('#turnms');
    strip.innerHTML = ''; spRow.innerHTML = ''; endRow.innerHTML = ''; msRow.innerHTML = '';
    const chip = (label, enabled, onclick, cls = 'ghost cact', title = '', into = strip) => {
      const b = h('button', cls, label); b.disabled = !enabled; b.title = title;
      b.onclick = () => { this.audio.tick(); onclick(); }; into.appendChild(b); return b;
    };
    const inAction = pk === D.ACTION || pk === D.FG;
    // [Venus Next] World Government Terraforming: its four choices lead the strip (phones: the turn box is in the drawer)
    if (this.wgtDue()) for (let i = 0; i < 4; i++) { const key = 'sp:' + (8 + i); if (ent.has(key)) chip(esc(t(`wgt.${i}`)), true, () => this.startFlow(key), 'primary cact wgt').dataset.k = key; }
    // [Turmoil] a delegate to send (the panel picks the party), the ruling party's action
    if (v.tur && [...ent.keys()].some((k) => k.startsWith('deleg:'))) chip(`⚖ ${esc(t('tur.chipSend'))}`, true, () => openTurmoil(this), 'ghost cact', t('tur.title')).dataset.k = 'deleg';
    if (v.tur && ent.has('pact')) chip(esc(t('tur.policyAct', { text: t('tur.polAct.' + v.tur.ruling) })), true, () => this.startFlow('pact'), 'ghost cact').dataset.k = 'pact';
    const redsConv = (on) => (on ? ` <b class="redstax" title="${esc(t('tur.redsTax'))}">+3 M€</b>` : '');
    if (ent.has('plants')) chip(esc(t('chip.plants', { n: this.db.name(me.corp) === 'EcoLine' ? 7 : 8 })) + redsConv(v.tur?.ruling === 4 && v.oxy < 14), true, () => this.startFlow('plants')).dataset.k = 'plants';
    if (ent.has('heat')) chip(esc(t('chip.heat')) + redsConv(v.tur?.ruling === 4 && v.temp < 8), true, () => this.startFlow('heat')).dataset.k = 'heat';
    if (pk !== D.OVER) for (const c of actCards) {
      if (me.act.includes(c)) continue;
      const card = this.db.get(c);
      chip(`⚡ ${esc(cardName(card))}`, ent.has('blue:' + c), () => this.startFlow('blue:' + c), 'ghost cact', cardActions(card)[0] || t('blue.action')).dataset.k = 'blue:' + c;
    }
    // the standard projects and the turn enders, while it is anyone's action phase
    let spMenu = null;
    if (inAction) {
      const spItems = SP.map((sp, i) => {
        const key = i === 0 ? null : 'sp:' + i;
        const enabled = i === 0 ? [...ent.keys()].some((k) => k.startsWith('sell:')) : ent.has(key);
        return { i, sp, enabled, go: () => (i === 0 ? this.sellFlow() : this.startFlow(key)) };
      });
      if (v.col) spItems.push({ i: 6, sp: { cost: 17 }, enabled: [...ent.keys()].some((k) => k.startsWith('bcol:')), go: () => this.buildColFlow() });
      if (v.ven) spItems.push({ i: 7, sp: { cost: 15 }, enabled: ent.has('sp:7'), go: () => this.startFlow('sp:7') });
      // one chip that opens a picker of the six (phones first: the milestones / awards chips then fit without scrolling;
      // then everywhere -- user: a row of six was a lot to read)
      spMenu = chip(`${esc(t('panel.sp'))} ▸`, spItems.some((x) => x.enabled), () => (this.spPickItems ? this.closeSpPick() : this.openSpPick(spMenu, spItems)), 'ghost cact sp spmenu', t('panel.sp'), spRow);
      if (this.spPickItems && !spMenu.disabled) this.openSpPick(spMenu, spItems);   // (re-rendered while open: refresh it)
      // milestones you can claim right now (only those), on the card actions' row: one row fewer to read -- FIRST in it, the
      // left end being the one in view (they came after every card action, often off the screen's edge)
      v.ms.forEach((m, i) => {
        const key = 'ms:' + (v.map * 5 + i);
        if (ent.has(key)) chip(`🏆 ${esc(maName(m.name))} <span class="cost">8</span>`, true, () => this.startFlow(key), 'ghost cact ms', t('chip.claimTitle', { ms: maName(m.name) }), strip).dataset.k = key;
      });
      strip.prepend(...strip.querySelectorAll('button.ms'));
      if (ent.has('end')) chip(esc(t('act.endTurn')), true, () => this.startFlow('end'), 'ghost cact turn', '', endRow).dataset.k = 'end';
      if (ent.has('pass')) chip(esc(t(pk === D.FG ? 'act.done' : 'act.passGenShort')), true, () => this.startFlow('pass'), 'ghost cact turn', t('act.passTitle'), endRow).dataset.k = 'pass';
    }
    if (!spMenu || spMenu.disabled) this.closeSpPick();
    // phones: milestones and awards live in the Actions drawer, which isn't obvious -- ONE chip at the end of the
    // standard projects row opens the drawer at them (also outside the action phase: the draft, research). A chip for
    // each looked like two buttons doing the same thing: the drawer usually shows both sections at once (a player)
    if (pk !== D.OVER && matchMedia(PHONE_DRAWER).matches)
      chip(`🏆 ${esc(t('panel.ms'))} · 🏅 ${esc(t('panel.aw'))} ▸`, true, () => this.openDrawerAt('#ms-blk'), 'ghost cact drawerlink', '', spRow);
    strip.classList.toggle('hidden', !strip.children.length);
    spRow.classList.toggle('hidden', !spRow.children.length);
    msRow.classList.toggle('hidden', !msRow.children.length);
    // "Hide actions" (on a small screen a long list of card actions covers the board): the action
    // rows fold away until shown again; remembered
    const nActs = [strip, spRow, msRow].reduce((n, r) => n + r.children.length, 0), ba = $('#btn-acts');
    let hid = false; try { hid = localStorage.getItem('actsHidden') === '1'; } catch {}
    document.body.classList.toggle('acts-hidden', hid);
    ba.classList.toggle('hidden', !nActs);
    ba.textContent = hid ? t('act.showActs', { n: nActs }) : t('act.hideActs');
    ba.onclick = () => { this.audio.tick(); try { localStorage.setItem('actsHidden', hid ? '0' : '1'); } catch {} this.renderActions(); };
    // milestones
    const mss = $('#mss'); mss.innerHTML = '';
    v.ms.forEach((m, i) => {
      const key = 'ms:' + (v.map * 5 + i);
      // (you first, then the others -- seat order put "you" left in some games and right in others: a player)
      const vals = this.seatsYouFirst().map((p) => [m.v[p], p]).map(([x, p]) => `<span style="color:${PCOL[p]}" class="${x >= m.thr ? 'lead' : ''}">${x}</span>`).join('');
      const b = h('button', 'abtn' + (m.owner >= 0 ? ' claimed' : ''), `<span class="nm">${esc(maName(m.name))}<span class="prog">${esc(critName(m.crit))} ≥ ${m.thr}</span></span><span class="mini">${vals}</span>`);
      b.dataset.k = key;
      if (m.owner >= 0) b.style.setProperty('--oc', PCOL[m.owner]);
      // the full text (the row truncates it): name, criterion, everyone's count, status -- a tooltip, and a tap on
      // one you can't claim shows it (touch screens have no hover; a disabled button shows no tooltip everywhere)
      const full = `${maName(m.name)} — ${critName(m.crit)} ≥ ${m.thr}\n${this.seatsYouFirst().map((p) => `${this.pname(p)}: ${m.v[p]}`).join(' · ')}\n`
        + (m.owner >= 0 ? t('ms.claimedBy', { who: this.pname(m.owner) }) : t(v.msn >= 3 ? 'ms.allClaimed' : 'ms.claimFor'));
      b.title = full;
      if (!ent.has(key)) b.classList.add('off');
      // grey only what you can't claim: you don't meet it yet, or the three are claimed (claimable ones read in
      // white even off your turn, claimed ones in full too); a click still claims only when it's a legal move now
      if (m.owner < 0 && !(m.v[v.human] >= m.thr && v.msn < 3)) b.classList.add('dim');
      b.onclick = () => (ent.has(key) ? this.startFlow(key) : this.toast(full.replace(/\n/g, ' · ')));
      mss.appendChild(b);
    });
    // awards
    const awCost = [8, 14, 20][v.awn] ?? '—';
    $('#awcost').textContent = v.awn < 3 ? t('aw.cost', { n: awCost }) : t('aw.allFunded');
    const aws = $('#aws'); aws.innerHTML = '';
    // awards show the CURRENT standings (user decision 10-02): each player's count now, the leader(s) lit whenever
    // someone leads, funded ones in the funder's colour -- no projected counts, no faded names
    v.aw.forEach((w, i) => {
      const key = 'aw:' + (v.map * 5 + i);
      const best = Math.max(...w.v);
      const vals = this.seatsYouFirst().map((p) => [w.v[p], p]).map(([x, p]) => `<span style="color:${PCOL[p]}" class="${x === best && best > 0 ? 'lead' : ''}">${x}</span>`).join('');
      const b = h('button', 'abtn' + (w.funder >= 0 ? ' claimed' : ''), `<span class="nm">${esc(maName(w.name))}<span class="prog">${esc(critName(w.crit))}</span></span><span class="mini">${vals}</span>`);
      b.dataset.k = key;
      if (w.funder >= 0) b.style.setProperty('--oc', PCOL[w.funder]);
      const full = `${maName(w.name)} — ${critName(w.crit)}\n${this.seatsYouFirst().map((p) => `${this.pname(p)}: ${w.v[p]}`).join(' · ')}\n`
        + (w.funder >= 0 ? t('aw.fundedBy', { who: this.pname(w.funder) }) : t('aw.fundFor', { n: awCost }));
      b.title = full;
      if (!ent.has(key)) b.classList.add('off');
      b.onclick = () => (ent.has(key) ? this.startFlow(key) : this.toast(full.replace(/\n/g, ' · ')));
      aws.appendChild(b);
    });
  }

  // the standard projects picker above the "Standard projects ▸" chip; a pick starts the same flow as the side panel's
  // buttons (sellFlow / startFlow). Closes on a pick, on Escape, or on a press outside it -- which does nothing else (eatPress)
  // Build Colony from the standard projects: straight to the one tile that allows it, else a pick of the tiles
  buildColFlow() {
    const ent = this.entries(), tiles = (this.view.col?.tiles || []).filter((tl) => ent.has('bcol:' + tl.id));
    if (tiles.length === 1) { this.startFlow('bcol:' + tiles[0].id); return; }
    if (!tiles.length) return;
    this.closeModal();
    this.modal((box) => {
      box.appendChild(h('h2', '', esc(t('col.buildPick'))));
      box.appendChild(h('div', 'sub', esc(t('col.buildPickSub'))));
      const list = h('div', 'colpick');
      for (const tl of tiles) {
        const give = this.colBenefit(tl.b[0], tl.b[1], tl.b[2 + Math.min(tl.owners.length, 2)], tl.cr);
        const b = h('button', 'ghost', `<b>${esc(tl.name)}</b><small>${esc(give)}</small>`);
        b.onclick = () => { this.closeModal(); this.startFlow('bcol:' + tl.id); };
        list.appendChild(b);
      }
      box.appendChild(list);
      const foot = h('div', 'foot'); foot.appendChild(h('div', 'info', ''));
      const c = h('button', 'ghost', esc(t('btn.cancel'))); c.onclick = () => this.closeModal();
      foot.appendChild(c); box.appendChild(foot);
    });
  }

  openSpPick(anchor, items) {
    let p = $('#sppick');
    if (!p) {
      p = h('div', 'panel sppick'); p.id = 'sppick'; $('#ui').appendChild(p);
      this.spPickOut = (e) => { if (!e.target.closest?.('#sppick, .spmenu')) { this.closeSpPick(); this.eatPress(e); } };
      this.spPickKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); this.closeSpPick(); } };
      addEventListener('pointerdown', this.spPickOut, true);
      addEventListener('keydown', this.spPickKey, true);
    }
    this.spPickItems = items;
    anchor.classList.add('on');
    p.innerHTML = `<div class="hd">${esc(t('panel.sp'))}</div>`;
    for (const { i, sp, enabled, go } of items) {
      const b = h('button', 'ghost spi', `<span class="nm">${esc(spName(i))}<small>${esc(t(`sp.${i}.what`))}</small></span><span class="cost">${this.spCostHtml ? this.spCostHtml(i, sp.cost) : typeof sp.cost === 'number' ? sp.cost + ' M€' : esc(t('sp.0.cost'))}</span>`);
      b.dataset.sp = i; b.disabled = !enabled;
      b.onclick = () => { this.audio.tick(); this.closeSpPick(); go(); };
      p.appendChild(b);
    }
    // just above the chip, kept on screen
    const r = anchor.getBoundingClientRect();
    p.style.bottom = Math.max(8, innerHeight - r.top + 6) + 'px';
    p.style.maxHeight = Math.max(120, r.top - 14) + 'px';
    p.style.left = Math.max(8, Math.min(r.left, innerWidth - p.offsetWidth - 8)) + 'px';
  }

  closeSpPick() {
    if (!this.spPickItems && !$('#sppick')) return;
    this.spPickItems = null;
    $('#sppick')?.remove();
    document.querySelectorAll('.spmenu.on').forEach((b) => b.classList.remove('on'));
    removeEventListener('pointerdown', this.spPickOut, true);
    removeEventListener('keydown', this.spPickKey, true);
  }

  // [Venus Next] is the pending decision the World Government's (the view's ven.due, the human first player's to make)?
  wgtDue() { const v = this.view; return !!(v?.ven?.due && v.pending.kind === D.ACTION && v.pending.player === v.human); }
  decisionText() {
    const v = this.view, k = v.pending.kind;
    if (this.wgtDue()) return t('dec.wgt');
    if (v.tur?.pend && v.pending.kind === D.ACTION && v.pending.player === v.human) return t(v.tur.pend.kind === 7 ? 'dec.turBonus' : 'dec.tur');   // [Turmoil] a global event's decision; a delegate bonus space's party
    const key = { [D.SETUP]: 'dec.setup', [D.TILE]: 'dec.tile', [D.PRELUDE_PLAY]: 'dec.preludePlay', [D.BONUS]: 'dec.bonus', [D.DRAFT]: 'dec.draft', [D.RESEARCH]: 'dec.research',
      [D.ACTION]: 'dec.action', [D.FG]: 'dec.fg', [D.KEEP]: 'dec.keep', [D.TRIGGER]: 'dec.trigger', [D.BUY]: 'dec.buy', [D.PLAY_PRELUDE]: 'dec.playPrelude' }[k];
    return key ? t(key, { tile: t('tilew.' + ['city', 'greenery', 'ocean'][v.pending.tile]), n: v.an + 1 }) : '';
  }

  renderTurnCtl() {
    $('#btn-undo').disabled = !this.canUndo || this.botThinking;
    $('#btn-confirm').classList.toggle('hidden', !this.awaitingConfirm);
    $('#btn-confirm').textContent = t(this.confirmWhat === 'preludes' ? 'btn.confirmPre' : 'btn.confirmTurn');
    const sk = $('#btn-skip'), can = this.canSkipGen();
    sk.classList.toggle('hidden', !can);
    if (can) { const v = this.view, last = v.temp >= 8 && v.oxy >= 14 && v.oceans >= 9; sk.disabled = this.skipTo != null; sk.textContent = last ? '⏭' : '⏭ ' + t('gen.banner', { n: v.gen + 1 }); }   // (the last generation: no next one to name)
    $('#btn-hint').classList.toggle('hidden', !(this.myTurn() && [D.ACTION, D.FG, D.TILE].includes(this.view.pending.kind)));
  }

  // "Skip to the next generation": you have passed and the others still play -- their moves show at once, without their animations and
  // sounds (the log keeps every line). They still think as long as ever: only the showing is skipped. app.js present() ends it
  canSkipGen() {
    const v = this.view;
    return !!v && REPLAY == null && !this.tut && !this.finishing && !this.awaitingConfirm && v.stage === 2 && v.phase === 2 && !!((v.passed >> v.human) & 1)
      && v.pending.kind !== D.OVER && v.pending.player !== v.human;
  }
  skipGen() {
    if (this.skipTo != null || !this.canSkipGen()) return;
    this.skipTo = this.view.gen;
    this.audio.tick();
    pace.flush();
    this.renderTurnCtl();
  }
  endSkip() { if (this.skipTo == null) return; this.skipTo = null; pace.skip = false; }

  // the turn status in the top bar, short -- "Action 1 of 2", "Confirm your turn", "TFMBot to move", "Draft"... -- where
  // "Terraforming complete" shows, which takes the spot once it's there (user: the long instruction is easy to work out,
  // and the board keeps its room; a tap on it says it in full: chrome.js). The #status line over the board (app.css: hidden)
  // still holds the long text. Called with every status change (app.js setStatus)
  renderTopStatus(txt, busy) {
    const el = $('#tstat-text'), v = this.view;
    if (!el) return;
    let s = txt;
    if (v && this.botThinking) s = this.thinkText || t('status.thinking');
    else if (v && !this.fatalMsg) {
      if (v.pending.kind === D.OVER) s = t('turn.gameOver');
      else if (this.awaitingConfirm) s = t(this.confirmWhat === 'preludes' ? 'turn.confirmPre' : 'turn.confirm');
      else if (v.pending.player === v.human) s = this.shortDecision();
      else s = t(this.botReady ? 'status.toMove' : 'status.botLoading', { who: this.pname(v.pending.player) });
    }
    el.textContent = s;
    // (the dot: busy while the bot has the move -- from the state, not the caller: a bot move's log line is set as the
    // status when its fly-by lands, by when it may be your move again)
    $('#tstat').classList.toggle('think', v && !this.fatalMsg ? !!this.botThinking || (v.pending.kind !== D.OVER && v.pending.player !== v.human && !this.awaitingConfirm) : !!busy);
  }
  // the short name of the decision in front of you (the long one: decisionText)
  shortDecision() {
    const v = this.view, k = v.pending.kind;
    if (this.wgtDue()) return t('pb.wgt');
    if (v.tur?.pend && k === D.ACTION && v.pending.player === v.human) return t(v.tur.pend.kind === 7 ? 'pb.turBonus' : 'pb.tur');
    if (k === D.ACTION) return t('pb.actionOf', { n: Math.min(2, v.an + 1) }).replace(/^●\s*/, '');   // ("● action 1 of 2": app.css capitalizes it)
    const key = { [D.SETUP]: 'pb.setup', [D.DRAFT]: 'pb.draft', [D.RESEARCH]: 'pb.research', [D.FG]: 'pb.finalGreenery' }[k];
    return key ? t(key) : this.decisionText();
  }

  renderStatus() {
    const v = this.view;
    if (!v) return;
    if (this.botThinking) return this.setStatus(t('status.thinking'), true);
    if (v.pending.kind === D.OVER) return this.setStatus(t('turn.gameOver'), false);
    if (this.awaitingConfirm) return this.setStatus(t('status.confirm'), false);
    if (v.pending.player === v.human) return this.setStatus(this.decisionText(), false);
    this.setStatus(t(this.botReady ? 'status.toMove' : 'status.botLoading', { who: this.pname(v.pending.player) }), true);
  }

  layout() {
    const r = (sel) => $(sel).getBoundingClientRect();
    // the canvas fills the VISIBLE viewport: app.css's 100vh is a phone's tallest viewport (URL
    // bar hidden), taller than the HUD's box while the bar shows -> a stretched, off-centre globe
    const gl = this.board.canvas || $('#gl');
    gl.style.height = CSS.supports?.('height', '100dvh') ? '100dvh' : innerHeight + 'px';
    const portrait = innerWidth <= 640 && innerHeight > innerWidth;
    // insets: how far the panels reach into the canvas, from the canvas's own edges; a phone
    // held sideways centres the globe between the panels exactly (no overlap with the hand)
    // the turn controls (undo / confirm row + one strip of standard projects / actions) sit just above the
    // hand: reserve that band too, so a centred globe is centred in the space you can see (not low, its
    // bottom behind the strip). A fixed band (not the live strip) so the globe doesn't jump per turn
    const g = gl.getBoundingClientRect(), ctlH = $('#turnctl .ctl')?.getBoundingClientRect().height || 40;
    const band = innerHeight <= 500 ? 0 : portrait ? 4 + ctlH + 36 : 14 + ctlH + 44;
    // (the boards' bottom edge, for what sits just under them on phones held upright: app.css --pl-b)
    if (portrait) document.documentElement.style.setProperty('--pl-b', Math.round(r('#players').bottom) + 'px');
    const ins = portrait ? { l: 0, r: 0, t: r('#players').bottom - g.top, b: g.bottom - r('#handbar').top + band }
      : { l: r('#players').right - g.left, r: g.right - r('#actions').left, t: r('#top').bottom - g.top, b: g.bottom - r('#handbar').top + band };
    // the parameter columns (phones held upright): from under the player boards down to above the turn strips (undo
    // row + up to two action strips: a fixed reserve, so they don't jump per turn); the board fits between them
    const side = this.placeTracks(matchMedia(PHONE_DRAWER).matches);
    // the 2D map draws the parameters round the board (board2d.js setRim): all three, or with the phone
    // columns only the ocean row
    this.board.setRim?.(side ? 'oceans' : innerHeight <= 500 ? 'side' : 'full');
    if (side) {
      // (just under the boards: the status is in the top bar now -- a replay keeps room for its caption)
      const top = r('#players').bottom + (REPLAY != null ? 40 : 6);
      // down to just above the hand: app.css .gside bottom (CSS, not a measured height: that went stale when the hand
      // emptied and refilled or a phone's toolbars came and went, and the columns ran down behind the cards)
      for (const el of [side.L, side.R]) el.style.top = top + 'px';
      ins.l = Math.max(ins.l, side.L.getBoundingClientRect().right - g.left + 2);
      ins.r = Math.max(ins.r, g.right - side.R.getBoundingClientRect().left + 2);
    }
    this.board.setInsets(ins);
    // a short free area (a phone held sideways): the hand and HUDs hide part
    // of the globe, so allow a wider turn to bring the board's edges into view
    const ctl = this.board.controls;
    if (ctl) {
      const freeH = g.height - ins.t - ins.b;
      const tight = Math.max(0, Math.min(1, (520 - freeH) / 300));
      ctl.aFar = 0.38 + 0.2 * tight;           // board edge is ~0.87 rad from its centre
      ctl.aNear = 0.85 + 0.1 * tight;
      ctl.slideFrac = 0.09 + 0.08 * tight;
      ctl.clamp(); ctl.update();
    }
  }
}
