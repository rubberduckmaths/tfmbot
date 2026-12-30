// tut_advice.js -- the tutorial's words about cards and moves: what a card does, in plain language, and why TFMBot's
// suggestion makes sense here. TFMBot's search picks the move (the worker's hint); this file only explains it, from
// the card's rules and the state of the game -- the stage of the game, production against points, requirements, cost,
// tags shared with the corporation. Calm and modest: reasons, never superlatives. Strings: en.json tut.*.
import { t, has as tHas, tj, tagName } from '../i18n.js';
import { TAGS, cardActions, cardEffects, cardName, cardProd } from '../cards/cards.js';
import { esc } from '../dom.js';
import { AK, SP_WGT } from '../protocol.js';
import { maName, maSlot, resName, spName } from './shared.js';
import { asset, assetHtml } from '../assets.js';
import { reqMetX } from './xview.js';

// (a tutorial text can show the game's icons: src="assets/..." in the language bundles, given their hashed URLs here)
export const tt = (key, p) => assetHtml(t('tut.' + key, p));
const RK = ['megacredits', 'steel', 'titanium', 'plants', 'energy', 'heat'];
// 0..5 the standard resources; 6.. resources that live on cards (the engine's ids: cards.js GAIN_ICON)
const RES_IMG = ['megacredit', 'steel', 'titanium', 'plant', 'power', 'heat', 'animal', 'wild', 'microbe', 'science', 'floater'];
const CRES = { 6: 'animal', 8: 'microbe', 9: 'science', 10: 'floater' };
export const resIcon = (r) => `<img class="ti" src="${asset(`res/${RES_IMG[r] || 'wild'}.png`)}" alt="">`;
export const tagIcon = (g) => `<img class="ti" src="${asset(`tags/${g}.png`)}" alt="">`;
const signed = (n) => (n > 0 ? '+' : '−') + Math.abs(n);
// "36 M€", "3 plants" with the resource's icon
// (a resource's name by count: "1 plant", "3 plants"; tut.resn.<r>)
export const resN = (r, n) => (r > 5 ? t('cres.' + (CRES[r] || 'resource'), { n }) : tHas('tut.resn.' + r) ? t('tut.resn.' + r, { n }) : resName(r));
export const amt = (r, n) => `<span class="tut-chip">${resIcon(r)}${n} ${esc(resN(r, n))}</span>`;
export const prodAmt = (r, n) => `<span class="tut-chip">${resIcon(r)}${typeof n === 'number' ? signed(n) : '+X'}</span>`;

// a card's facts, normalized from the engine data + rules text (cards.js / data/cards.json)
export function facts(card) {
  const pr = cardProd(card) || {};
  const prod = RK.map((k, r) => [r, pr[k]]).filter(([, n]) => n != null);
  const stock = RK.map((k, r) => [r, card.stock?.[k]]).filter(([, n]) => typeof n === 'number' && n !== 0);
  const g = card.global || {};
  return {
    card, type: card.type, cost: card.cost, tags: (card.tags || []).map((i) => TAGS[i]),
    prod, prodUp: prod.some(([, n]) => typeof n !== 'number' || n > 0), prodDown: prod.filter(([, n]) => typeof n === 'number' && n < 0),
    stock, temp: g.temperature || 0, oxy: g.oxygen || 0, ocean: card.ocean ? card.ocean.count || 1 : 0,
    city: !!card.city, greenery: !!card.greenery, draw: typeof card.draw === 'number' ? card.draw : card.draw ? card.draw.keep ?? card.draw.count ?? 1 : 0, tr: typeof card.tr === 'number' ? card.tr : 0,
    vp: card.hasvp && card.vp ? card.vp : 0, vpVar: !!(card.hasvp && !card.vp) || !!card.vpText,
    req: card.req || [], actions: cardActions(card), effects: cardEffects(card), atk: card.atk || [], rmv: card.rmv || [],
  };
}

// a requirement in words ("the temperature is −16 °C or warmer")
export function reqWords(q) {
  const tmp = (x) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x)} °C`;
  if ('temperature' in q) return tt(q.max ? 'req.tempMax' : 'req.tempMin', { t: tmp(q.temperature) });
  if ('oxygen' in q) return tt(q.max ? 'req.oxyMax' : 'req.oxyMin', { n: q.oxygen });
  if ('oceans' in q) return tt(q.max ? 'req.oceansMax' : 'req.oceansMin', { n: q.oceans });
  if ('tag' in q) return tt('req.tag', { n: q.count || 1, tag: tagName(q.tag) });
  if ('production' in q) return tt('req.prod', { res: t('req.res.' + q.production) });
  if ('greeneries' in q) return tt('req.greeneries', { n: q.count });
  if ('cities' in q) return tt('req.cities', { n: q.count });
  if ('colonies' in q) return tt(q.max ? 'req.coloniesMax' : 'req.colonies', { n: q.colonies });
  // Venus Next / Turmoil
  if ('venus' in q) return tt(q.max ? 'req.venusMax' : 'req.venusMin', { n: q.venus });
  if ('floaters' in q) return tt('req.floaters', { n: q.floaters });
  if ('tr' in q) return tt('req.tr', { n: q.tr });
  if ('party' in q) return tt('req.party', { party: t('party.' + q.party) });
  if ('chairman' in q) return tt(q.chairman === 'neutral' ? 'req.chairmanNeutral' : 'req.chairman');
  if ('partyLeader' in q) return tt('req.partyLeader', { n: q.partyLeader });
  return '';
}
// is a requirement met in this view (null: can't tell)
export function reqMet(q, v) {
  const me = v.players[v.human], mx = q.max, cmp = (a, b) => (mx ? a <= b : a >= b);
  if ('temperature' in q) return cmp(v.temp, q.temperature);
  if ('oxygen' in q) return cmp(v.oxy, q.oxygen);
  if ('oceans' in q) return cmp(v.oceans, q.oceans);
  if ('tag' in q) { const i = TAGS.indexOf(q.tag); return i >= 0 ? me.tags[i] >= (q.count || 1) : null; }
  return reqMetX(q, v, null) ?? null;      // Venus Next / Turmoil kinds (xview.js; no card data here: a floater count can't be told)
}

// what a card does, in short plain phrases: ["+2 M€ production", "place an ocean tile", ...]
// (the order the eye wants: what it does to the planet first, then production, then one-time gains and costs)
export function effectPhrases(f) {
  const out = [];
  if (f.temp) out.push(tt('fx.temp', { n: f.temp }));
  if (f.oxy) out.push(tt('fx.oxy', { n: f.oxy }));
  if (f.ocean) out.push(tt('fx.ocean', { n: f.ocean }));
  if (f.city) out.push(tt('fx.city'));
  if (f.greenery) out.push(tt('fx.greenery'));
  if (f.tr) out.push(tt('fx.tr', { n: f.tr }));
  for (const [r, n] of f.prod) out.push(tt(typeof n === 'number' && n < 0 ? 'fx.prodDown' : 'fx.prodUp', { x: prodAmt(r, n), res: esc(t('tut.resp.' + r)) }));
  const gain = f.stock.filter(([, n]) => n > 0), pay = f.stock.filter(([, n]) => n < 0);
  if (gain.length) out.push(tt('fx.gain', { x: tj(gain.map(([r, n]) => amt(r, n))) }));
  if (pay.length) out.push(tt('fx.pay', { x: tj(pay.map(([r, n]) => amt(r, -n))) }));
  if (f.draw) out.push(tt('fx.draw', { n: f.draw }));
  // (an either/or removal -- Virus: 2 animals OR 5 plants -- is said with "or")
  if (f.rmv.length) { const plain = f.rmv.filter((x) => !x[2]).map(([r, n]) => amt(r, n)), alts = f.rmv.filter((x) => x[2]).map(([r, n]) => amt(r, n)); out.push(tt('fx.rmv', { x: tj([...plain, ...(alts.length ? [alts.join(tt('or'))] : [])]) })); }
  if (f.atk.length) out.push(tt('fx.atk', { x: tj(f.atk.map(([r, n]) => `${prodAmt(r, -n)} ${esc(t('tut.resp.' + r))}`)) }));
  return out;
}

// the card's type, said the way the colours on the table say it
export const typeWords = (type) => tt(['type.corp', 'type.green', 'type.blue', 'type.red', 'type.prelude'][type] || 'type.green');

// "Sponsors": cost, tags, type, what it does, requirement, VP -- the card tour's body
export function describeCard(card, v) {
  const f = facts(card), parts = [];
  const shown = f.type === 3 && !f.tags.includes('event') ? [...f.tags, 'event'] : f.tags;   // (an event's event tag: on its face too, cards.js cardTags)
  const tags = shown.length ? tj(shown.map((g) => `${tagIcon(g)} ${esc(tagName(g))}`)) : tt('card.noTags');
  parts.push(`<p>${tt('card.costLine', { cost: f.cost, tags })}</p>`);
  const fx = effectPhrases(f);
  if (fx.length) parts.push(`<p>${tt('card.does', { list: tj(fx) })}</p>`);
  for (const a of f.actions) parts.push(`<p><b>${esc(t('card.action'))}</b> ${esc(a)}</p>`);
  for (const e of f.effects) parts.push(`<p><b>${esc(t('card.effect'))}</b> ${esc(e)}</p>`);
  if (f.req.length) {
    const words = tj(f.req.map(reqWords).filter(Boolean)), ok = v ? f.req.every((q) => reqMet(q, v) !== false) : true;
    parts.push(`<p>${tt(f.req.some((q) => q.max) ? 'card.reqMax' : 'card.req', { req: words })}${ok ? '' : ' ' + tt('card.reqNotYet')}</p>`);
  }
  if (f.vp) parts.push(`<p>${f.vp > 0 ? tt('card.vp', { n: f.vp }) : tt('card.vpNeg', { n: -f.vp })}</p>`);
  else if (f.vpVar) parts.push(`<p>${tt('card.vpVar')}</p>`);
  return parts.join('');
}

// a curated line for a card, when there is one (tut.cn.<English name>)
export function cardNote(card) {
  const k = 'tut.cn.' + card.name;
  return tHas(k) ? t(k) : '';
}

// ---------------------------------------------------------------- why TFMBot likes a move
// stage of the game from the global parameters: 0 (start) .. 1 (terraformed)
export function progress(v) {
  return ((v.temp + 30) / 38 + v.oxy / 14 + v.oceans / 9) / 3;
}
export function stage(v) {
  const p = progress(v);
  return v.gen <= 3 && p < 0.35 ? 'early' : p > 0.7 || v.gen >= 9 ? 'late' : 'mid';
}

// reasons a card is a good play now (most telling first; at most `max`)
export function cardReasons(card, v, db, max = 2) {
  const f = facts(card), st = stage(v), me = v.players[v.human], R = [];
  const corp = me.corp >= 0 ? db.get(me.corp) : null;
  const curated = 'tut.why.card.' + card.name;
  if (tHas(curated)) R.push(t(curated));
  if (f.prodUp && !f.vp && st === 'early') R.push(tt('why.prodEarly'));
  else if (f.prodUp && st === 'mid') R.push(tt('why.prodMid'));
  if (f.temp || f.oxy || f.ocean || f.tr > 0) {
    const n = (f.temp || 0) + (f.oxy || 0) + (f.ocean || 0) + Math.max(0, f.tr || 0);
    R.push(tt(st === 'late' ? 'why.trLate' : 'why.tr', { n }));
  }
  if (f.ocean) R.push(tt('why.ocean'));
  if (f.city) R.push(tt('why.city'));
  if (f.greenery) R.push(tt('why.greenery'));
  if (f.vp > 0) R.push(tt(st === 'late' ? 'why.vpLate' : 'why.vp', { n: f.vp }));
  else if (f.vpVar && card.res != null && card.res >= 0 && st !== 'late') R.push(tt('why.vpGrow'));
  if (f.stock.some(([r, n]) => r === 0 && n > (card.cost || 0))) R.push(tt('why.cash'));
  if (f.rmv.length || f.atk.length) R.push(tt('why.attack'));
  if (f.req.some((q) => q.max)) R.push(tt('why.window'));
  if (f.actions.length) R.push(tt('why.action'));
  else if (f.effects.length) R.push(tt('why.effect'));
  if (f.draw) R.push(tt('why.draw'));
  if (corp && f.tags.some((g) => (corp.tags || []).map((i) => TAGS[i]).includes(g))) R.push(tt('why.corpTag', { corp: esc(cardName(corp)) }));
  // a tag you already collect (milestones, awards and many cards count them); not for events (their tags don't stay)
  const mine = card.type !== 3 ? f.tags.filter((g) => g !== 'event' && g !== 'wild' && (me.tags?.[TAGS.indexOf(g)] || 0) >= 2) : [];
  if (mine.length) R.push(tt('why.tagSet', { n: me.tags[TAGS.indexOf(mine[0])], tag: esc(tagName(mine[0])) }));
  if (!R.length && (card.cost || 0) <= 8) R.push(tt('why.cheap'));
  if (!R.length) R.push(tt('why.generic'));
  return [...new Set(R)].slice(0, max);
}

// reasons for one legal action (view.legal[i]) -- the 💡 / "What would TFMBot do?" explanation
export function actionReasons(a, v, db, legal) {
  const st = stage(v), me = v.players[v.human];
  switch (a.k) {
    case AK.PLAY: return cardReasons(db.get(a.card), v, db);
    case AK.SP: return a.sp >= SP_WGT ? [] : [tt('why.sp.' + a.sp, { n: me.res[0] }) , st === 'late' ? tt('why.spLate') : ''].filter(Boolean);
    case AK.PLANTS: return [tt('why.plants')];
    case AK.HEAT: return [tt('why.heat')];
    case AK.MS: return [tt('why.ms')];
    case AK.AW: {
      // the award's standings now: your count against TFMBot's
      const w = (v.aw || [])[maSlot(a.ma, v)], mine = w?.v?.[v.human] ?? 0, theirs = Math.max(0, ...(w?.v || []).filter((x, p) => p !== v.human));
      return [tt('why.aw'), tt(mine > theirs ? 'why.awLead' : mine === theirs ? 'why.awTie' : 'why.awBehind', { a: mine, b: theirs })];
    }
    case AK.BLUE: { const c = db.get(a.card), k = 'tut.why.blue.' + c.name; return [tHas(k) ? t(k) : tt('why.blue', { card: esc(cardName(c)) })]; }
    case AK.PASS: {
      // why not play something: nothing playable, or nothing worth it -- and the money comes back as income
      const plays = (legal || []).filter((x) => x.k === AK.PLAY).length, inHand = (me.hand || []).length;
      const R = [tt(inHand && !plays ? 'why.passNoPlay' : st === 'late' ? 'why.passLate' : 'why.pass')];
      if (st !== 'late') R.push(tt('why.passIncome', { n: me.tr + me.prod[0] }));
      return R;
    }
    case AK.END: return [tt('why.end')];
    default: return [];
  }
}
// the action itself in a few words ("play Sponsors", "the Greenery standard project")
export function actionWords(a, v, db) {
  switch (a.k) {
    case AK.PLAY: return tt('act.play', { card: esc(db.lname(a.card)) });
    case AK.SP: return a.sp >= SP_WGT ? esc(t(`wgt.${a.sp - SP_WGT}`)) : tt('act.sp', { sp: esc(spName(a.sp)) });
    case AK.PLANTS: return tt('act.plants');
    case AK.HEAT: return tt('act.heat');
    case AK.MS: return tt('act.ms', { ms: esc(maName(v.ms[maSlot(a.ma, v)]?.name || '')) });
    case AK.AW: return tt('act.aw', { aw: esc(maName(v.aw[maSlot(a.ma, v)]?.name || '')) });
    case AK.BLUE: return tt('act.blue', { card: esc(db.lname(a.card)) });
    case AK.PASS: return tt('act.pass');
    case AK.END: return tt('act.end');
    default: return '';
  }
}

// ---------------------------------------------------------------- the opening
export function corpReasons(corpId, other, me, db) {
  const c = db.get(corpId), R = [];
  const k = 'tut.why.corp.' + c.name;
  if (tHas(k)) R.push(t(k));
  // (no "N of your project cards suit it": the corporation is chosen BEFORE the project cards are shown -- user)
  if (other != null) {
    const o = db.get(other);
    if ((c.mc0 || 0) < (o.mc0 || 0)) R.push(tt('why.corpLessMoney', { corp: esc(cardName(c)), n: o.mc0 - c.mc0, other: esc(cardName(o)) }));
  }
  return R;
}
export function preludeReasons(id, db) {
  const c = db.get(id), k = 'tut.why.pre.' + c.name;
  if (tHas(k)) return t(k);
  const f = facts(c), fx = effectPhrases(f);
  return fx.length ? tt('why.preGeneric', { list: tj(fx) }) : '';
}
export function skipReason(id, v, db) {
  const c = db.get(id), k = 'tut.skip.' + c.name;
  if (tHas(k)) return t(k);
  const f = facts(c);
  if (f.req.some((q) => !q.max && reqMet(q, v) === false)) return tt('skip.req', { req: tj(f.req.map(reqWords).filter(Boolean)) });
  if ((c.cost || 0) >= 20 && !f.prodUp) return tt('skip.pricey');
  return tt('skip.generic');
}
