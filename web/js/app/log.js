// log.js -- App's game log: a sentence per move (what it did, what it cost, what it revealed), the feed
// under the player boards and the full ☰ log, and the short texts that name a legal action.
import { has as tHas, isEnglish, t, tj, tw } from '../i18n.js';
import { cardName, cardOrTitles } from '../cards/cards.js';
import { $, h, esc } from '../dom.js';
import { D, AK, COLONY_NAMES, SP_WGT } from '../protocol.js';
import { ATTACK_RE, SP } from './content.js';
import { evOf } from './turmoil_view.js';
const TUR_PARTIES = ['mars-first', 'scientists', 'unity', 'greens', 'reds', 'kelvinists'];   // (Turmoil: turmoil_view.js PARTIES)
import { FEED_KEY, PCOL, REPLAY, cresName, maName, maSlot, report, resName, signed, spName, spaceName } from './shared.js';

export class AppLog {
  // ---------------------------------------------------------------- log
  // where a space is, for people: its name if it has one, else "row 4, hex 3" (rows 1-9 from the top, hexes from
  // the left within the row; kind 2 = the off-board colonies) -- the engine's space ids mean nothing to a player
  rowCol(s) {
    const m = this.map;
    if (!m?.spaces?.[s]) return null;
    if (m._rc?.key !== m.key) {
      const board = m.spaces.filter((x) => x.kind !== 2), ys = [...new Set(board.map((x) => x.y))].sort((a, b) => a - b);
      const rc = {};
      for (const [r, y] of ys.entries()) board.filter((x) => x.y === y).sort((a, b) => a.x - b.x).forEach((x, c) => { rc[x.i] = [r + 1, c + 1]; });
      m._rc = { key: m.key, rc };
    }
    return m._rc.rc[s] || null;
  }
  spaceWhere(s) {
    const sp = this.map?.spaces?.[s];
    if (sp?.name) return spaceName(sp.name);
    const rc = this.rowCol(s);
    return rc ? t('hex.rc', { r: rc[0], c: rc[1] }) : t('act.hex', { n: s });
  }

  // pv: the view before the move, when known (the turn's action count: an END after one action is a skipped second action)
  describe(v, pv) {
    const L = v.last, p = L.player, a = L.act, db = this.db;
    const who = `<b style="color:${PCOL[p]}">${esc(this.pname(p))}</b>`;
    const card = (id) => `<b>${esc(db.lname(id))}</b>`;
    const sp = (s) => (s >= 0 && this.map.spaces[s]) ? t('log.at', { space: esc(this.spaceWhere(s)) }) : '';
    const t = (k, q) => tw(k, q, this.isYou(p, v));            // (the log's sentences: "you" forms where a language has them)
    switch (L.kind) {
      case D.SETUP: return v.stage === 0 && p !== v.human ? t('log.chosenCorp', { who }) : t('log.chose', { who, card: card(L.card) });
      case D.TILE: return t('log.placedTile', { who, at: sp(L.space) });
      case D.BONUS: return t('log.bonusPrelude', { who, card: card(L.card) });
      case D.DRAFT: return p === v.human ? t('log.drafted', { who, card: card(L.card) }) : t('log.draftedHidden', { who });
      case D.RESEARCH: return t('log.research', { who });
      case D.KEEP: return t('log.keep', { who });
      case D.BUY: {
        const mine = L.player === this.view.human && L.bcard >= 0;
        return t(L.bought ? 'log.bought' : 'log.discarded', { who, card: mine ? card(L.bcard) : esc(t('log.theCard')), src: card(L.card) });
      }
      case D.TRIGGER: {
        const src = this.db.name(L.card), alt = L.topt;
        const nm2 = esc(this.db.lname(L.card));
        if (src === 'Olympus Conference') return t(alt ? 'log.ocDraw' : 'log.ocAdd', { who, card: nm2 });
        if (src === 'Mars University' && alt === 2) return t('log.muLater', { who, card: nm2 });
        if (src === 'Mars University') return alt ? t('log.muUsed', { who, card: nm2, what: L.tdisc >= 0 && L.player === this.view.human ? esc(this.db.lname(L.tdisc)) : esc(t('log.aCard')) }) : t('log.muKept', { who, card: nm2 });
        if (src === 'Viral Enhancers') return t(alt ? 'log.vePlant' : 'log.veAdd', { who, card: nm2 });
        return t('log.resolved', { who, card: nm2 });
      }
      case D.PLAY_PRELUDE: return t('log.playedPrelude', { who, card: card(L.card) });
      case D.PRELUDE_PLAY:
      case D.ACTION:
      case D.FG:
        switch (a.k) {
          case AK.PLAY: {
            // a corporation's first action: Inventrix's draw, Valley Trust's bonus prelude (or its fizzle)
            if (a.free && a.card === v.players[p].corp) return t('log.faDraw', { who, card: card(a.card) });
            if (a.free && v.fizzle === a.card) return t('log.faFizzle', { who, card: card(a.card) });
            if (a.free) return t('log.bonusPrelude', { who, card: card(a.card) }) + (a.space != null ? sp(a.space) : '');
            // the card it targets: Robotic Workforce's copied building, where resources went...
            const tgt = a.rtc != null ? (/robotic workforce/i.test(db.name(a.card)) ? t('log.copying', { card: card(a.rtc) }) : ` → ${card(a.rtc)}`) : '';
            // a 0 °C bonus ocean is placed before the card's tile: say so, in that order (a player, Nuclear Zone); the Hellas pole
            // hex's ocean comes after the tile: said after it (placeOrder: the engine's order; both bonus oceans of one move)
            const bon = (s) => ` (${esc(t('what.bonusOcean'))}${sp(s)})`;
            const where = this.placeOrder(a).filter((s) => s >= 0 && (s === a.space || s === a.bocean || s === a.bocean2)).map((s) => (s === a.space ? sp(s) : bon(s))).join('');
            // [S234] the bot's Viral Enhancers choice rides on its play (yours is its own prompt)
            const ve = a.vp ? ` · ${t('log.vePlant', { who, card: esc(cardName(db.byAnyName('Viral Enhancers'))) })}${a.vp > 1 ? ` ×${a.vp}` : ''}` : '';
            return t('log.played', { who, card: card(a.card), extra: `${tgt}${where}${this.paidText(a)}` }) + ve;
          }
          // (a corporation's free first city -- Tharsis Republic -- comes as a free City project: say what it is)
          case AK.SP: if (a.sp >= SP_WGT) return t('log.wgt', { who, what: esc(t(`wgt.${a.sp - SP_WGT}`)), extra: a.space != null ? sp(a.space) : '' });   // (World Government Terraforming: also 'free')
            if (a.free) return t('log.firstCity', { who, card: card(v.players[p].corp), extra: a.space != null ? sp(a.space) : '' });
            return a.sp === 0 ? t('log.sold', { who, card: p === v.human ? card(a.disc[0]) : esc(t('log.aPatent')) }) : t('log.sp', { who, sp: esc(spName(a.sp)), extra: `${a.space != null ? sp(a.space) : ''}${this.paidText(a)}` });
          case AK.MS: return t('log.claimed', { who, ms: esc(maName(v.ms[maSlot(a.ma, v)].name)), extra: this.paidText(a) });
          case AK.AW: return t('log.funded', { who, aw: esc(maName(v.aw[maSlot(a.ma, v)].name)), extra: this.paidText(a) });
          case AK.BLUE:
            // Business Network / Inventors' Guild in one move (the bot's): what became of the card it looked at
            // (bought or not). Yours has its own buy step (log.bought / log.discarded)
            if (a.buy != null && !(v.pending.kind === D.BUY && v.pending.player === p)) return t(a.buy ? 'log.lookBought' : 'log.lookDiscarded', { who, card: card(a.card) });
            return t('log.used', { who, card: card(a.card) });
          case AK.PLANTS: return t('log.planted', { who, at: sp(a.space) });
          case AK.HEAT: return t('log.heat', { who });
          case AK.PASS: return t('log.passed', { who });
          // ending the turn after one action: "skipped their second action" -- it shows the stall (a player)
          case AK.END: return t(pv?.an === 1 && pv.pending?.player === p ? 'log.skip2' : 'log.ended', { who });
          case AK.TRADE: return t('log.colTrade', { who, col: esc(COLONY_NAMES[a.tile] || '?'), extra: this.paidText(a) });
          case AK.BUILD_COL: return t('log.colBuild', { who, col: esc(COLONY_NAMES[a.tile] || '?'), extra: this.paidText(a) });
          case AK.COL_BONUS: return t('log.colBonus', { who: `<b style="color:${PCOL[a.bp ?? p]}">${esc(this.pname(a.bp ?? p))}</b>` });
          // [Turmoil]
          case AK.SEND: return t(a.or === 0 ? 'log.delegateFree' : 'log.delegate', { who, party: esc(t('party.' + TUR_PARTIES[a.party])), extra: this.paidText(a) });
          case AK.PARTY: return t('log.partyAct', { who, party: esc(t('party.' + TUR_PARTIES[a.party])), extra: this.paidText(a) });
          case AK.TCHOICE:
            // (a delegate bonus space's party, Vastitas Borealis: the answer names it)
            if (pv?.tur?.pend?.kind === 7 && a.or != null) return t('log.delegateBonus', { who, party: esc(t('party.' + TUR_PARTIES[a.or])) });
            return t('log.turChoice', { who: `<b style="color:${PCOL[a.bp ?? p]}">${esc(this.pname(a.bp ?? p))}</b>` });
        }
    }
    return '';
  }
  // A "remove/decrease ... any player" play that changed nothing for the
  // opponent: say why (protected / nothing to take); report it if neither.
  attackNote(a, b) {
    const L = b.last, act = L.act || {};
    if (!(act.k === AK.PLAY || act.k === AK.BLUE) || act.card == null) return '';
    const cd = this.db.get(act.card), text = act.k === AK.BLUE ? (cd.actions || [])[act.ai || 0] || '' : cd.description || '';
    if (!ATTACK_RE.test(text)) return '';
    // the attacked player: the move's target, else (2 players) the one opponent; 3+ players with no target named: no note
    const victim = b.players.find((p) => act.atp != null && act.atp !== L.player ? p.id === act.atp : p.id !== L.player);
    if (!victim || (b.players.length > 2 && act.atp == null)) return '';
    const was = a.players[victim.id], nm0 = esc(this.pname(victim.id));
    const changed = victim.res.some((x, r) => x !== was.res[r]) || victim.prod.some((x, r) => x !== was.prod[r]) || JSON.stringify(victim.cres) !== JSON.stringify(was.cres);
    // aimed at the mover itself (nobody else had that production; "decrease ANY" is mandatory): the card's −1 and its
    // own +1 cancel in the production line, so without this the play looks like it did nothing (a player, Power
    // Supply Consortium on the bot itself)
    if (act.atp === L.player && act.atk) {
      const r = act.atk[1], n = act.atk[2] || 1, own = (cd.ip || []).find((x) => x[0] === r), self = esc(this.pname(L.player));
      const loss = t('atk.prodLoss', { n, res: resName(r) });
      const gain = own ? ', ' + t('atk.prodLoss', { n: own[1], res: resName(r) }).replace('−' + own[1], '+' + own[1]) : '';
      const none = was.prod[r] <= (r === 0 ? -5 : 0) ? tw('atk.nothing', { who: nm0 }, this.isYou(victim.id, b)) + ' · ' : '';
      return `<span style="color:var(--faint)">${none}${self}: ${esc(loss)}${esc(gain)}</span>`;
    }
    if (changed || act.atp === L.player) return '';
    const nm = esc(this.pname(victim.id)), note = (x) => `<span style="color:var(--faint)">${x}</span>`;
    const prot = this.db.byName.get('Protected Habitats')?.id;
    if (victim.played.includes(prot) && /plant|animal|microbe/i.test(text)) return note(tw('atk.protected', { who: nm, card: esc(this.db.lname(prot)) }, this.isYou(victim.id, b)));
    // Arctic Algae: the card's own oceans gave the victim plants back (+2 each), which can cancel the removal exactly
    const algae = this.db.byName.get('Arctic Algae')?.id;
    if (victim.played.includes(algae) && b.oceans > a.oceans && /plant/i.test(text)) return note(tw('atk.offset', { who: nm, card: esc(this.db.lname(algae)) }, this.isYou(victim.id, b)));
    // what the card would take, and whether the victim had any of it
    const R = { 'M€': 0, megacredit: 0, steel: 1, titanium: 2, plant: 3, energy: 4, heat: 5 };
    // only what the attack clause takes ("gain 2 titanium" is not taken)
    const clause = (text.match(/\b(remove|decrease|steal|reduce)\b[^.]*/i) || [''])[0];
    const hits = [...clause.matchAll(/any (M€|steel|titanium|plant|energy|heat) production|(\d+) (M€|steel|titanium|plants?|energy|heat)\b/gi)];
    const empty = hits.length && hits.every((m) => (m[1] ? was.prod[R[m[1]]] <= (m[1] === 'M€' ? -5 : 0) : was.res[R[m[3].replace(/s$/, '')]] <= 0));
    if (empty) return note(tw('atk.nothing', { who: nm }, this.isYou(victim.id, b)));
    if (act.atp == null && act.atk?.[3]) return '';     // "up to": the player chose to take nothing
    report('attack-no-effect', `${cd.name}: no effect on the opponent and no visible reason`, { victim: { res: was.res, prod: was.prod }, act });
    return note(t('atk.noEffect', { who: nm }));
  }

  // The hexes a move placed, in the ENGINE'S order (the float-ups, the adjacent-ocean M€, the log line): a bonus ocean from
  // the card's own temperature raise (Nuclear Zone, Lava Flows near 0 °C) goes down BEFORE the card's tile, so the tile
  // collects its +2; the Hellas pole hex's ocean (bonus 11) right AFTER its tile, and so does the 0 °C ocean a greenery's
  // oxygen step brings. Both granted oceans in one move (S170r: bocean, then bocean2): Nuclear Zone / Lava Flows on the
  // pole hex at -4 / -2 °C place the 0 °C one first, then the tile, then the pole's; a greenery there its tile first
  placeOrder(act) {
    const pole = (this.map?.spaces?.[act.space]?.b || []).includes(11);
    const cd = act.k === AK.PLAY && act.card != null ? this.db?.get(act.card) : null;
    const green = act.k === AK.PLANTS || (act.k === AK.SP && act.sp === 4) || !!cd?.greenery;
    const xs = act.xs || [];
    const seq = act.bocean2 != null ? (pole && !green ? [act.bocean, act.space, ...xs, act.bocean2] : [act.space, ...xs, act.bocean, act.bocean2])
      : pole || green ? [act.space, ...xs, act.bocean] : [act.bocean, act.space, ...xs];
    return seq.filter((s) => s != null);
  }
  // What a move changed, per player (resources, production, TR), with the
  // mover's own payment for the card left out: "TFMBot −3 M€ · You +3 M€".
  // Rebates the move set off on players' cards ("+3 M€ (Media Group)"): the engine applies them silently, so they are
  // worked out here from the card rules. pid -> [[key ('r'+res / 'p'+res), amount, card name]] (user request)
  rebatesOf(a, b) {
    const out = {}, add = (pid, key, n, src) => (out[pid] ||= []).push([key, n, src]);
    const L = b.last || {}, act = L.act || {}, me = L.player, db = this.db;
    const has = (pid, name) => { const p = b.players[pid], id = db.byName.get(name)?.id; return id != null && p && (p.corp === id || p.played.includes(id)); };
    const cd = act.k === AK.PLAY && act.card != null ? db.get(act.card) : null;
    const event = cd?.type === 3, tags = cd?.tags || [];
    if (cd && L.kind !== D.SETUP && me >= 0) {
      if (event && has(me, 'Media Group')) add(me, 'r0', 3, 'Media Group');
      if (event && has(me, 'Interplanetary Cinematics')) add(me, 'r0', 2, 'Interplanetary Cinematics');
      if (event && tags.includes(1) && has(me, 'Optimal Aerobraking')) { add(me, 'r0', 3, 'Optimal Aerobraking'); add(me, 'r5', 3, 'Optimal Aerobraking'); }
      if ((cd.cost || 0) >= 20 && has(me, 'CrediCor')) add(me, 'r0', 4, 'CrediCor');
      if (tags.includes(4)) for (const p of b.players) if (has(p.id, 'Saturn Systems')) add(p.id, 'p0', tags.filter((x) => x === 4).length, 'Saturn Systems');
    }
    if (act.k === AK.SP && act.sp !== 0 && me >= 0) {
      if (has(me, 'Standard Technology')) add(me, 'r0', 3, 'Standard Technology');
      if ((SP[act.sp]?.cost || 0) >= 20 && has(me, 'CrediCor')) add(me, 'r0', 4, 'CrediCor');
    }
    const fresh = b.tiles.filter(([s]) => !a.tiles.some(([s2]) => s2 === s));
    // +2 M€ per ocean next to each new tile, in the engine's order (the bonus ocean first, then the move's hexes):
    // the M€ change then reads "+6 M€ (3 adjacent oceans)" instead of an unexplained +6
    if (me >= 0 && fresh.length && this.map) {
      const oc = new Set(a.tiles.filter(([, ty]) => ty === 0).map(([s]) => s));
      const order = this.placeOrder(act).filter((s) => fresh.some(([s2]) => s2 === s));   // (the engine's order: placeOrder)
      let n = 0;
      for (const s of [...order, ...fresh.map(([s2]) => s2).filter((s2) => !order.includes(s2))]) {
        const S = this.map.spaces[s];
        if (S && S.kind !== 2) n += (S.adj || []).filter((x) => oc.has(x)).length;
        if (fresh.some(([s2, ty]) => s2 === s && ty === 0)) oc.add(s);
      }
      if (n) add(me, 'r0', 2 * n, { adj: n });
    }
    for (const [s, ty, owner] of fresh) {
      const city = ty === 2 || ty === 3, onMars = this.map?.spaces?.[s]?.kind !== 2;
      for (const p of b.players) {
        if (city && has(p.id, 'Rover Construction')) add(p.id, 'r0', 2, 'Rover Construction');
        if (city && has(p.id, 'Immigrant City')) add(p.id, 'p0', 1, 'Immigrant City');
        if (city && onMars && has(p.id, 'Tharsis Republic')) { add(p.id, 'p0', 1, 'Tharsis Republic'); if (owner === p.id) add(p.id, 'r0', 3, 'Tharsis Republic'); }
        if (ty === 0 && has(p.id, 'Arctic Algae')) add(p.id, 'r3', 2, 'Arctic Algae');
      }
    }
    return out;
  }
  // "+5 M€" split into "+3 M€ (Media Group) + 2 M€" where a rebate explains part of the change
  withRebates(reb, key, d, fmt) {
    const mine = (reb || []).filter(([k]) => k === key);
    if (!mine.length || d <= 0) return [fmt(d)];
    const bits = []; let left = d;
    for (const [, n, src] of mine) {
      const k = Math.min(n, left); if (k <= 0) continue;
      bits.push(`${fmt(k)} (${esc(src?.adj ? t('log.adjOceans', { n: src.adj }) : this.db.lname(this.db.byName.get(src)?.id ?? -1) || src)})`); left -= k;
    }
    if (left) bits.push(fmt(left));
    return bits;
  }
  effectsOf(a, b) {
    if (!a || !b || a.gen !== b.gen || b.last.player < 0 || a.phase !== b.phase) return '';
    const reb = this.rebatesOf(a, b);
    const act = b.last.act || {}, pay = act.pay || {};
    const parts = [];
    for (const pb of b.players) {
      const pa = a.players[pb.id]; if (!pa) continue;
      const bits = [];
      pb.res.forEach((x, r) => {
        let d = x - pa.res[r];
        if (pb.id === b.last.player) d += [pay.mc || 0, pay.steel || 0, pay.ti || 0, 0, 0, pay.heat || 0][r];
        if (d) bits.push(...this.withRebates(reb[pb.id], 'r' + r, d, (n) => t('fx.res', { d: signed(n), res: resName(r) })));
      });
      pb.prod.forEach((x, r) => { const d = x - pa.prod[r]; if (d) bits.push(...this.withRebates(reb[pb.id], 'p' + r, d, (n) => t('fx.prod', { d: signed(n), res: resName(r) }))); });
      if (pb.tr !== pa.tr) bits.push(t('fx.tr', { d: signed(pb.tr - pa.tr) }));
      // resources on cards: "+1 microbe on Decomposers (now 4)"
      const CR = { 6: 'animal', 8: 'microbe', 9: 'science', 10: 'floater', 7: 'fighter' };
      for (const id of new Set([...Object.keys(pb.cres || {}), ...Object.keys(pa.cres || {})])) {
        const now = pb.cres?.[id] ?? 0, d = now - (pa.cres?.[id] ?? 0);
        if (!d) continue;
        const r = CR[this.db.get(+id)?.res] || 'resource';
        bits.push(t('fx.cres', { d: signed(d), res: cresName(r, Math.abs(d)), card: esc(this.db.lname(+id)), now, n: Math.abs(d) }));
      }
      if (bits.length) parts.push(`<b style="color:${PCOL[pb.id]}">${esc(this.pname(pb.id))}</b> ${tj(bits)}`);
    }
    // the global parameters, with the track bonuses they crossed (so 8 % oxygen's extra temperature step
    // is logged, not only the TR it gives)
    const deg = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x);
    const bon = (txt, what) => t('track.bonus', { what: txt, bonus: tj(what.map((k) => t(k))) });
    if (b.oxy !== a.oxy) {
      const txt = t('fx.oxy', { a: a.oxy, b: b.oxy });
      parts.push(a.oxy < 8 && b.oxy >= 8 && a.temp < 8 ? bon(txt, ['track.raiseTemp']) : txt);
    }
    if (b.temp !== a.temp) {
      const txt = t('fx.temp', { a: deg(a.temp), b: deg(b.temp) }), got = [];
      for (const [at, k] of [[-24, 'track.heatProd'], [-20, 'track.heatProd'], [0, 'track.placeOcean']]) if (a.temp < at && b.temp >= at) got.push(k);
      parts.push(got.length ? bon(txt, got) : txt);
    }
    if (b.oceans !== a.oceans) parts.push(t('fx.oceans', { a: a.oceans, b: b.oceans }));
    return parts.join(' · ');
  }

  // [FXLOG1] every step of the last move, in the engine's order, grouped by what caused it -- so effects that
  // cancel out still show ("Viral Enhancers: +1 plant · Moss: +1 plant prod, −1 plant"). v.fx rows (tw_api, engine
  // tfmc tools/fxlog1): [kind, src_kind, player, res, aux, delta, src_card, card]. The price is the line's own "paid".
  fxText(v) {
    const F = v.fx;
    if (!Array.isArray(F) || !F.length) return null;
    const STOCK = 0, PROD = 1, TR = 2, CRES = 3, DRAW = 4, DISC = 5, GLOB = 6;
    const S_CARD = 0, S_TRIG = 1, S_TILE = 2, S_SP = 3, S_GB = 4, S_CONV = 5, S_PAY = 6, S_COL = 7;
    const CR = { 6: 'animal', 7: 'fighter', 8: 'microbe', 9: 'science', 10: 'floater', 11: 'camp', 12: 'asteroid' };
    const COL = ['Callisto', 'Ceres', 'Enceladus', 'Europa', 'Ganymede', 'Io', 'Luna', 'Miranda', 'Pluto', 'Titan', 'Triton'];
    const actor = v.last?.player;
    const who = (pl) => `<b style="color:${PCOL[pl]}">${esc(this.pname(pl))}</b>`;
    const srcLabel = (sk, sc, aux) => {
      if ((sk === S_CARD || sk === S_TRIG) && sc >= 0) return esc(this.db.lname(sc));
      if (sk === S_SP) return esc(spName(aux));
      if (sk === S_TILE) return esc(t('fxs.tile'));
      if (sk === S_GB) return esc(t('fxs.track'));
      if (sk === S_CONV) return esc(t('fxs.conv'));
      if (sk === S_COL) return esc(COL[aux] || t('fxs.colony'));
      return '';
    };
    const segs = [];
    const drawnShown = !!(v.reveal && v.reveal.cards?.length);   // (the reveal line already names / counts the draws)
    // the price is the line's own "paid ..." for a card play / project / milestone / award; a card action's spend (Electro
    // Catapult's plant or steel) has no such text: it is listed, under the card, before what it gave
    const payShown = [AK.PLAY, AK.SP, AK.MS, AK.AW].includes(v.last?.act?.k);
    for (let [k, sk, pl, res, aux, d, sc, card] of F) {
      // [Colonies] a trade's fee / a colony's price: a payment with the tile as aux -- listed under the tile
      if (sk === S_PAY && sc < 0 && aux >= 0 && aux < COL.length && [AK.TRADE, AK.BUILD_COL].includes(v.last?.act?.k)) sk = S_COL;
      if ((sk === S_PAY && (payShown || sc < 0)) || (k === DRAW && drawnShown)) continue;
      if (sk === S_PAY) sk = S_CARD;
      const key = `${sk}:${sc}:${sk === S_TILE || sk === S_SP || sk === S_COL ? aux : ''}`;
      let seg = segs[segs.length - 1];
      if (!seg || seg.key !== key) segs.push(seg = { key, label: srcLabel(sk, sc, aux), bits: [] });
      const mine = pl === actor || pl < 0, pre = mine ? '' : `${who(pl)} `;
      // the same step again in this group with the same sign: one sum ("temperature +4 °C, +2 TR"); a gain and a spend stay apart
      const same = seg.bits.find((x) => x.k === 'n' && x.kind === k && x.res === res && x.pl === pl && x.card === card && Math.sign(x.d) === Math.sign(d));
      if (same && k !== GLOB) { same.d += d; continue; }
      if (same && k === GLOB && res !== 2) { same.d += d; continue; }
      if (k === STOCK || k === PROD || k === TR || k === CRES || (k === GLOB && res !== 2)) {
        seg.bits.push({ k: 'n', kind: k, res, pl, card, d, pre });
        continue;
      }
      let txt = '';
      if (k === STOCK) txt = t('fx.res', { d: signed(d), res: resName(res) });
      else if (k === PROD) txt = t('fx.prod', { d: signed(d), res: resName(res) });
      else if (k === TR) txt = t('fx.tr', { d: signed(d) });
      else if (k === CRES) {
        const r = CR[res >= 0 ? res : this.db.get(card)?.res] || 'resource';
        txt = t('fx.cresOn', { d: signed(d), res: cresName(r, Math.abs(d)), card: esc(this.db.lname(card)) });
      } else if (k === DRAW || k === DISC) {
        const last = seg.bits[seg.bits.length - 1];          // one event per card: "drew 2 cards" / "drew Trees, Moss"
        const kk = k === DRAW ? 'draw' : 'disc';
        if (last && last.k === kk && last.pl === pl) { last.n += d; if (card >= 0) last.cards.push(card); continue; }
        seg.bits.push({ k: kk, pl, pre, n: d, cards: card >= 0 ? [card] : [] });
        continue;
      } else if (k === GLOB) {
        txt = res === 0 ? t('fx.gTemp', { d: signed(2 * d) }) : res === 1 ? t('fx.gOxy', { d: signed(d) }) : t('fx.gOcean');
      }
      if (txt) seg.bits.push({ k: 'txt', txt: pre + txt, pl });
    }
    const out = segs.map((g) => {
      // a group that touches two players (Hackers: your +2 M€ prod, their −2 M€ prod, your −1 energy prod) names the
      // player on every step, so no step reads as the other one's
      const pls = new Set(g.bits.map((b) => b.pl).filter((x) => x != null && x >= 0));
      if (pls.size > 1) for (const b of g.bits) if (b.pl != null && b.pl >= 0 && !b.pre) b.pre = `${who(b.pl)} `;
      const bits = g.bits.map((b) => {
        if (b.k === 'txt') return b.txt.startsWith('<b') || !b.pre ? b.txt : b.pre + b.txt;
        if (b.k === 'n') {
          const d = b.d;
          if (b.kind === STOCK) return b.pre + t('fx.res', { d: signed(d), res: resName(b.res) });
          if (b.kind === PROD) return b.pre + t('fx.prod', { d: signed(d), res: resName(b.res) });
          if (b.kind === TR) return b.pre + t('fx.tr', { d: signed(d) });
          if (b.kind === CRES) {
            const r = CR[b.res >= 0 ? b.res : this.db.get(b.card)?.res] || 'resource';
            return b.pre + t('fx.cresOn', { d: signed(d), res: cresName(r, Math.abs(d)), card: esc(this.db.lname(b.card)) });
          }
          return b.res === 0 ? t('fx.gTemp', { d: signed(2 * d) }) : t('fx.gOxy', { d: signed(d) });
        }
        const named = b.cards.length === b.n ? tj(b.cards.map((c) => esc(this.db.lname(c)))) : '';
        return b.pre + (named ? t(b.k === 'draw' ? 'fx.drewCards' : 'fx.discCards', { cards: named })
          : t(b.k === 'draw' ? 'fx.drewN' : 'fx.discN', { n: b.n }));
      });
      return bits.length ? (g.label ? `${g.label}: ${bits.join(', ')}` : bits.join(', ')) : '';
    }).filter(Boolean);
    return out.join(' · ');
  }

  revealText(v) {
    if (!(v.reveal && v.reveal.cards?.length)) return '';
    if (this.lookBuy(v)) return '';                    // (the move's own line says it: "… and bought it")
    // a card that went into ANOTHER player's hand (Sponsored Academies: every opponent draws one; a colony owner's bonus at
    // Pluto) is that player's own line below, and named to that player only.
    // A trade's discards are the colony owners' too
    const R = v.reveal, me = v.human, vis = (d) => d === me || (d < 0 ? R.pub || (R.player === me && v.last?.act?.k !== AK.TRADE) : R.pub && d === R.player);
    const ownCards = R.cards.filter(([, d]) => d < 0 || d === R.player), others = [...new Set(R.cards.map(([, d]) => d).filter((d) => d >= 0 && d !== R.player))];
    // draws the engine's own trigger choices made (TFMBot's Olympus Conference / Mars University: v.eng): their
    // own lines after this one (engLines); this line says the card's own draw only. A card the play drew and Mars University
    // then discarded is the play's draw here and Mars University's discard there
    const eng = R.player !== v.human && v.last?.player === R.player ? v.eng || [] : [];
    const engN = eng.reduce((s, e) => s + e[1], 0), fresh = eng.reduce((s, e) => s + (e[3] || 0), 0);
    let kept = ownCards.filter(([, d]) => d >= 0), disc = ownCards.filter(([, d]) => d < 0);
    if (engN) { kept = ownCards.slice(0, Math.max(0, kept.length - engN + fresh)).map(([c]) => [c, R.player]); disc = disc.slice(fresh); }
    const names = (arr) => {
      const seen = arr.filter(([c, d]) => c >= 0 && vis(d)).map(([c]) => `<b>${esc(this.db.lname(c))}</b>`), hid = arr.length - seen.length;   // (-1: a private draw inside a public reveal)
      return tj([...seen, ...(hid ? [esc(hid === 1 ? t('rv.aCard') : t('rv.nCards', { n: hid }))] : [])]);
    };
    const bits = [];
    // draws a tag trigger made (Point Luna...): "Point Luna: drew …"
    const trg = (R.trig || []).filter(([c, n]) => c >= 0 && n > 0), trgN = trg.reduce((s, [, n]) => s + n, 0);
    const trgName = tj(trg.map(([c]) => esc(this.db.lname(c))));
    if (kept.length && trgN && !R.pub) bits.push(trgN >= kept.length ? t('reveal.from', { src: trgName, what: t('rv.drew', { names: names(kept) }) })
      : `${t('rv.drew', { names: names(kept) })} · ${t('reveal.from', { src: trgName, what: '+' + trgN })}`);
    else if (kept.length) bits.push(t(R.pub ? 'rv.kept' : 'rv.drew', { names: names(kept) }));
    if (disc.length) bits.push(t('rv.discarded', { names: names(disc) }));
    for (const p of others) bits.push(`<b style="color:${PCOL[p]}">${esc(this.pname(p))}</b> ${t('rv.drew', { names: names(R.cards.filter(([, d]) => d === p)) })}`);
    return bits.length ? `<span class="rvlog">${R.pub ? esc(t('rv.revealed')) : ''}${bits.join(' · ')}</span>` : '';
  }
  // TFMBot's play set off its own Olympus Conference / Mars University (the engine chose for it): a line each,
  // in the order they resolve -- after the card's own draw, Olympus Conference's, then Mars University's -- as the
  // player's own answers are logged
  engLines(v) {
    const p = v.last?.player;
    if (!v.eng?.length || p == null || p === v.human) return [];
    const who = `<b style="color:${PCOL[p]}">${esc(this.pname(p))}</b>`, you = this.isYou(p, v), out = [];
    const rank = (c) => (this.db.name(c) === 'Mars University' ? 1 : 0);
    for (const [c, used, fired] of [...v.eng].sort((a, b) => rank(a[0]) - rank(b[0]))) {
      const card = esc(this.db.lname(c)), mu = this.db.name(c) === 'Mars University';
      for (let k = 0; k < fired; k++) {
        if (mu) out.push(k < used ? tw('log.muSwap', { who, card }, you) : tw('log.muKept', { who, card }, you));
        else out.push(tw(k < used ? 'log.ocDraw' : 'log.ocAdd', { who, card }, you));
      }
    }
    return out;
  }
  // the reveal is a look-then-buy card's one card (Business Network, Inventors' Guild: bought or discarded in the same move)
  lookBuy(v) {
    const R = v.reveal, a = v.last?.act;
    return !!(R && a && a.k === AK.BLUE && a.buy != null && R.player === v.last.player && !R.pub && R.cards?.length === 1);
  }
  // The move history: every move, newest first, scrollable back to the start
  // of the game in the feed under the player boards (and oldest-first in the
  // ☰ log). Persisted with the autosave so a reload keeps it.
  pushFeed(t, alt, c, g) {
    const it = { t, alt, c, g };
    (this.feedItems ||= []).push(it);
    this.addFeedItem(it, true);
  }

  logStep(v, step) {
    // research purchases, told only once every player has chosen
    const pv = this.prevLogView; this.prevLogView = v;
    // [Turmoil] the Turmoil step, told once the new generation is there: the event that resolved, the party now ruling and
    // its chairman, the event now current
    if (pv?.tur && v.tur && v.gen > pv.gen) {
      const ev = evOf(pv.tur.cur), now = evOf(v.tur.cur), ch = v.tur.chairman;
      const who = ch === 5 ? esc(t('tur.neutral')) : `<b style="color:${PCOL[ch]}">${esc(this.pname(ch))}</b>`;
      if (ev) this.pushFeed(t('log.turEvent', { name: `<b>${esc(ev.name)}</b>`, text: esc(ev.text) }), '', '#c9a86a', pv.gen);
      this.pushFeed(t('log.turRuling', { party: `<b>${esc(t('party.' + TUR_PARTIES[v.tur.ruling]))}</b>`, who }), now ? esc(t('log.turNext', { name: now.name })) : '', '#c9a86a', pv.gen);
    }
    // the bot's setup, one row per choice, once its choices are no longer secret
    if (pv && pv.stage === 0 && v.stage !== 0) {
      for (const pl of v.players) {
        if (pl.id === v.human) continue;
        const nm = `<b style="color:${PCOL[pl.id]}">${esc(this.pname(pl.id))}</b>`, card = (id) => `<b>${esc(this.db.lname(id))}</b>`;
        if (pl.corp >= 0) this.pushFeed(t('log.chose', { who: nm, card: card(pl.corp) }), '', PCOL[pl.id], v.gen);
        if (this.heldRevealLog) { this.pushFeed(`${nm}: ${this.heldRevealLog}`, '', PCOL[pl.id], v.gen); this.heldRevealLog = null; try { localStorage.removeItem(FEED_KEY + '.held'); } catch {} }
      }
    }
    // the bot's preludes resolve in turn order (one engine step may resolve
    // both): a row per prelude that appeared, except the one this move describes
    if (pv && v.stage !== 0) {
      for (const pl of v.players) {
        if (pl.id === v.human) continue;
        const was = pv.players[pl.id]?.preludes || [];
        const nm = `<b style="color:${PCOL[pl.id]}">${esc(this.pname(pl.id))}</b>`, card = (id) => `<b>${esc(this.db.lname(id))}</b>`;
        for (const pre of pl.preludes) {
          if (was.includes(pre) || (v.last.kind === D.PLAY_PRELUDE && v.last.player === pl.id && v.last.card === pre)) continue;
          this.pushFeed(t('log.playedPrelude', { who: nm, card: card(pre) }), '', PCOL[pl.id], v.gen);
        }
      }
    }
    if (pv && pv.phase === 1 && v.phase !== 1 && v.bought) {
      // [S174] Helion may pay research with heat: "bought 3 cards for 4 M€ + 5 heat" (its heat went down by the research alone)
      const paid = (n, i) => { const hd = (pv.players[i]?.res[5] ?? 0) - (v.players[i]?.res[5] ?? 0); return hd > 0 && hd <= 3 * n ? this.paidText({ pay: { mc: 3 * n - hd, heat: hd } }) : ''; };
      const t2 = t('log.researchAll', { list: v.bought.map((n, i) => tw('log.boughtN', { who: `<b style="color:${PCOL[i]}">${esc(this.pname(i))}</b>`, n }, this.isYou(i, v)) + paid(n, i)).join(' · ') });
      const it2 = { t: t2, alt: '', c: '#8aa', g: v.gen };
      (this.feedItems ||= []).push(it2); this.addFeedItem(it2, true);
    }
    const t1 = this.describe(v, pv);
    if (!t1) return;
    // the draft (a player): your pick's line keeps the pack it came from, and once a pack you passed comes back, the card
    // missing from it is TFMBot's pick. Only cards you have seen, said when you see that pack (the full log only)
    let lo = '', took = '';
    if (v.last.kind === D.DRAFT && v.last.player === v.human && pv?.pending?.kind === D.DRAFT && pv.pending.cards?.includes(v.last.card)) {
      const pack = pv.pending.cards, nm = (id) => `<b>${esc(this.db.lname(id))}</b>`;
      const passed = (this.draftPassed || []).filter((d) => d.g === v.gen);
      if (pack.length > 1) lo = t('log.draftOffered', { list: pack.map(nm).join(', ') });
      const took1 = passed.find((d) => d.cards.length === pack.length + 1 && pack.every((c) => d.cards.includes(c)))?.cards.find((c) => !pack.includes(c));
      const bot = v.players.length === 2 && v.players.find((x) => x.id !== v.human);   // (3+ players: other bots pick in between)
      if (took1 != null && bot) took = t('log.draftBotTook', { who: `<b style="color:${PCOL[bot.id]}">${esc(this.pname(bot.id))}</b>`, card: nm(took1) });
      this.draftPassed = [...passed, { g: v.gen, cards: pack.filter((c) => c !== v.last.card) }];
    }
    // the last pick is dealt, not chosen: of the 2 cards you passed at your second pick, one comes back to you and the
    // other was TFMBot's -- said once your research shows which one you got
    if (v.pending?.kind === D.RESEARCH && v.pending.player === v.human && this.draftPassed?.length) {
      const two = this.draftPassed.find((d) => d.g === v.gen && d.cards.length === 2 && d.cards.filter((c) => v.pending.cards?.includes(c)).length === 1);
      const bot = v.players.length === 2 && v.players.find((x) => x.id !== v.human);
      if (two && bot) {
        const who = `<b style="color:${PCOL[bot.id]}">${esc(this.pname(bot.id))}</b>`, nm = (id) => `<b>${esc(this.db.lname(id))}</b>`;
        took = t('log.draftBotTook', { who, card: nm(two.cards.find((c) => !v.pending.cards.includes(c))) });
        // (a player, 12-10: the log missed the last card you took and the last one given to the opponent) the two cards
        // nobody picks: yours is the one of those two that came back, TFMBot's the single card you passed at your third pick
        took += '<br>' + t('log.draftLastYou', { card: nm(two.cards.find((c) => v.pending.cards.includes(c))) });
        const one = this.draftPassed.find((d) => d.g === v.gen && d.cards.length === 1);
        if (one) took += '<br>' + t('log.draftLastBot', { who, card: nm(one.cards[0]) });
      }
      this.draftPassed = [];
    }
    let alt = '';
    const think = step?.think;
    if (think?.top?.length > 1 && think.total > 0) {
      const alts = tj(think.top.slice(1, 3).map((x) => `${this.actText(x.act, true)} ${Math.round(100 * x.visits / think.total)}%`));
      alt = t('log.think', { pct: Math.round(100 * think.top[0].visits / think.total), alts: esc(alts) });
    }
    // the bot's search stats are kept apart: shown only if the player opts in
    const th = alt; alt = '';
    if (step?.effects) alt = step.effects;
    // what this move revealed / drew, by name where the viewer may see it
    // (the bot's secret setup: held until its choices are shown)
    const rv = this.revealText(v);
    if (rv && v.stage === 0 && v.last.player !== v.human) { this.heldRevealLog = rv; if (REPLAY == null) try { localStorage.setItem(FEED_KEY + '.held', rv); } catch {} }   // (kept across a reload)
    else if (rv) alt = rv + (alt ? `<br>${alt}` : '');
    if (took) alt = alt ? `${alt}<br>${took}` : took;   // (TFMBot's draft pick: in the feed too -- a player missed it there)
    const it = { t: t1, alt, th, ...(lo ? { lo } : {}), c: PCOL[v.last.player] || '#666', g: v.gen, m: v.moves };   // (m: the move -- the tutorial points at its line)
    (this.feedItems ||= []).push(it);
    this.addFeedItem(it, true);
    for (const t2 of this.engLines(v)) { const it2 = { t: t2, alt: '', c: PCOL[v.last.player] || '#666', g: v.gen }; this.feedItems.push(it2); this.addFeedItem(it2, true); }
    if (REPLAY == null) try { localStorage.setItem(FEED_KEY, JSON.stringify(this.feedItems.slice(-4000))); } catch {}
    if (v.last.player !== v.human && v.pending.player !== v.human && !this.rpCollect) this.setStatus(t1.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&'), true);
  }
  feedEl() {
    let feed = $('#feed');
    if (!feed) { feed = h('div', 'feed'); feed.id = 'feed'; $('#players').appendChild(feed); }
    return feed;
  }
  addFeedItem(it, live) {
    if (this.rpCollect) return;                      // (replay/replay.js precompute: the items only)
    const txt = this.uiFx.decorateLog(it.t, this.db);   // inline icons (display only; the stored text is unchanged)
    const alt0 = this.showThink ? it.alt : (it.alt || '').replace(/(<br>)?chose with [^<]*/g, '');   // (feed entries saved by older versions carry the search stats in alt)
    const extra = [alt0, this.showThink ? it.th : ''].filter(Boolean).join('<br>');
    // the full log shows what each move did too ("TFMBot +3 M€ · You −3 M€" for Hired Raiders...)
    const full = [extra, it.lo].filter(Boolean).join('<br>');   // (lo: the full log only -- the draft's offered cards)
    const li = h('li', '', `<small>G${it.g}</small> ${txt}${full ? `<div class="alt">${this.uiFx.decorateLog(full, this.db)}</div>` : ''}`);
    // the open log follows new entries while its reader is at the bottom; one who scrolled up to read keeps the place
    // (scrollTop, not scrollIntoView: that also scrolled the page around it)
    const L = $('#log-list'), follow = live && L.scrollHeight - L.scrollTop - L.clientHeight < 24;
    L.appendChild(li);
    if (follow) L.scrollTop = L.scrollHeight;
    const feed = this.feedEl();
    const item = h('div', 'fi', txt + (extra ? `<div class="alt">${this.uiFx.decorateLog(extra, this.db)}</div>` : ''));
    item.style.borderColor = it.c;
    item.style.setProperty('--pc', it.c);
    if (!live) item.style.animation = 'none';
    const atTop = this.rpBulk || feed.scrollTop < 8;   // (a replay's bulk rebuild reads no layout)
    feed.prepend(item);
    if (!atTop) feed.scrollTop += item.offsetHeight + 3;    // don't yank a reader
    // generation dividers
    const prev = item.nextElementSibling;
    if (prev && prev.dataset.g && +prev.dataset.g !== it.g) item.insertAdjacentHTML('afterend', `<div class="gdiv">${esc(t('gen.banner', { n: prev.dataset.g }))}</div>`);
    item.dataset.g = it.g;
    if (it.m != null) item.dataset.m = it.m;
  }
  truncateFeed(n) {
    if (!this.feedItems || this.feedItems.length <= n) return;
    this.feedItems.length = n;
    $('#log-list').innerHTML = ''; this.feedEl().innerHTML = '';
    for (const it of this.feedItems) this.addFeedItem(it, false);
    try { localStorage.setItem(FEED_KEY, JSON.stringify(this.feedItems.slice(-4000))); } catch {}
  }
  restoreFeed() {
    try { this.feedItems = JSON.parse(localStorage.getItem(FEED_KEY) || '[]'); } catch { this.feedItems = []; }
    for (const it of this.feedItems) this.addFeedItem(it, false);
  }

  // "for 12 M€ + 2 steel + 3 microbes"
  paidText(a) {
    const p = a.pay; if (!p) return '';
    const parts = [];
    if (p.mc) parts.push(`${p.mc} M€`);
    if (p.steel) parts.push(t('take.res', { n: p.steel, res: resName(1) }));
    if (p.ti) parts.push(t('take.res', { n: p.ti, res: resName(2) }));
    if (p.heat) parts.push(t('take.res', { n: p.heat, res: resName(5) }));
    for (const c of p.crp || []) if (c.n) parts.push(`${t('take.res', { n: c.n, res: tHas('cres.' + c.res) ? cresName(c.res, c.n) : c.res })} (${esc(this.db.lname(c.card))})`);
    return ` <span class="paid">${t('log.paid', { list: parts.length ? parts.join(' + ') : t('pay.free') })}</span>`;
  }
  // a resource by the engine's index: 0-5 stock resources, 6+ card resources
  anyResName(i, n = 2) {
    if (i >= 0 && i <= 5) return resName(i);
    return cresName({ 6: 'animal', 7: 'fighter', 8: 'microbe', 9: 'science', 10: 'floater' }[i] || 'resource', n);
  }

  actText(a, hideCards) {
    const db = this.db;
    let s;
    switch (a.k) {
      case AK.PLAY: s = hideCards && a.free ? t('act.bonusPrelude') : t('act.play', { card: db.lname(a.card) }) + (a.disc?.length && !hideCards ? t('act.playDiscard', { card: db.lname(a.disc[0]) }) : ''); break;   // (Sponsored Academies names its discard; the bot's stays hidden)   // (the bot's other two bonus preludes stay hidden)
      // (Tharsis Republic's first action comes as a free City project: owner, the replay analysis called it a standard project.
      // The only corporation with one -- named even where the corporations aren't chosen yet: the replay's marks, drawn at its start)
      case AK.SP: s = a.sp >= SP_WGT ? t(`wgt.${a.sp - SP_WGT}`) : a.free ? t('act.firstCity', { card: cardName(db.byAnyName('Tharsis Republic')) }) : a.sp === 0 ? (hideCards ? t('act.sellN', { n: a.disc.length }) : t('act.sell', { cards: tj(a.disc.map((c) => db.lname(c))) })) : t('act.sp', { sp: spName(a.sp) }); break;
      case AK.MS: s = t('act.claim', { ms: maName(this.view.ms[maSlot(a.ma, this.view)].name) }); break;
      case AK.AW: s = t('act.fund', { aw: maName(this.view.aw[maSlot(a.ma, this.view)].name) }); break;
      case AK.BLUE: s = t('act.use', { card: db.lname(a.card) }); break;
      case AK.PLANTS: s = t('act.plantsGreen'); break;
      case AK.HEAT: s = t('act.heatTemp'); break;
      case AK.PASS: return t('act.pass');
      case AK.END: return t('act.end');
      case AK.TRADE: s = t('act.colTrade', { col: COLONY_NAMES[a.tile] || '?' }); break;
      case AK.BUILD_COL: s = t('act.colBuild', { col: COLONY_NAMES[a.tile] || '?' }); break;
      case AK.COL_BONUS: return t('act.colBonus');
      case AK.SEND: return t('act.delegate', { party: t('party.' + TUR_PARTIES[a.party]) });
      case AK.PARTY: return t('act.partyAct', { party: t('party.' + TUR_PARTIES[a.party]) });
      case AK.TCHOICE: return t('act.turChoice');
      default: return '?';
    }
    // the detail that tells two variants of the same action apart
    const extra = [];
    if (a.spend != null) { const sc = db.get(a.card)?.sc?.[a.ai ?? 0]?.[a.spend]; if (sc) extra.push(t('act.spend', { res: this.anyResName(sc[0]) })); }
    // (a player, 12-19: the review read "TFMBot would pick: use Robinson Industries · You: use Robinson Industries" --
    // WHICH production it raises was never said) the production a card action raises (Robinson Industries: pt)
    if (a.pt != null) { const i = ['megacredits', 'steel', 'titanium', 'plants', 'energy', 'heat'].indexOf(a.pt); if (i >= 0) extra.push(t('take.prod', { n: '+1', res: resName(i) })); }
    if (a.or != null) { const tt = cardOrTitles(db.get(a.card))[a.or]; extra.push(tt ? (isEnglish() ? tt.toLowerCase() : tt) : t('act.option', { n: a.or + 1 })); }
    if (a.space != null) extra.push(t('act.at', { space: this.spaceWhere(a.space) }));
    if (a.rtc != null) extra.push(`→ ${db.lname(a.rtc)}`);
    if (a.atp != null && a.k !== AK.SP) extra.push(t('act.vs', { who: this.pname(a.atp) }));
    return extra.length ? `${s} (${tj(extra)})` : s;
  }
}
