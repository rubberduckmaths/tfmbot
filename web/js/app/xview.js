// xview.js -- the Venus Next / Turmoil state the client reads from the engine's view, kept in ONE place.
//
// The engine does not print any of this yet (11-10): every field name below is an ASSUMPTION to settle with the engine
// lane, and this file is the only place to change when the real names are known. Until then the fields are absent: Venus
// reads as 0 %, there is no Turmoil state, and a requirement that needs it answers null ("can't tell": the card is
// neither lit nor refused on that ground).
//
//   view.venus                    the Venus track in percent, 0..30 (steps of 2)
//   view.turmoil.ruling           index of the ruling party in PARTIES (cards.js), -1 none
//   view.turmoil.chairman         the Chairman: a player index, -1 the neutral Chairman
//   view.turmoil.parties[i]       { leader: player index or -1 (neutral / none), delegates: [count per player index] }
//                                 (delegates count the leader too, as tm-app's "2 delegates there" does)
//   players[].tags[12]            Venus tags (TAGS in cards.js: 'venus' is index 12, appended after 'wild')
//   players[].tr, players[].cres  as today (cres: {card id: resources on it}; floaters = the cards whose res is 10)
import { CARD_RES_ICON, PARTIES } from '../cards/cards.js';

export const venusLevel = (v) => v?.venus ?? 0;
export const turmoilOf = (v) => v?.turmoil || null;

// is one of the Venus Next / Turmoil requirement kinds met? (undefined: not one of them; null: can't tell from the view)
export function reqMetX(q, v, db) {
  const me = v.players[v.human];
  if ('venus' in q) {
    // Morning Star Inc.: "Your Venus requirements are +/- 2 steps" (a step is 2 %)
    const slack = db && db.name(me.corp) === 'Morning Star Inc.' ? 4 : 0, have = venusLevel(v);
    return q.max ? have - slack <= q.venus : have + slack >= q.venus;
  }
  if ('tr' in q) return me.tr >= q.tr;
  if ('floaters' in q) {
    if (!db) return null;
    let n = 0;
    for (const [id, k] of Object.entries(me.cres || {})) if (CARD_RES_ICON[db.get(+id)?.res] === 'floater') n += k;
    return n >= q.floaters;
  }
  if ('party' in q || 'chairman' in q || 'partyLeader' in q) {
    const tu = turmoilOf(v);
    if (!tu) return null;
    if ('party' in q) {
      const i = PARTIES.indexOf(q.party);
      return i < 0 ? null : tu.ruling === i || (tu.parties?.[i]?.delegates?.[v.human] || 0) >= 2;
    }
    if ('chairman' in q) return q.chairman === 'neutral' ? tu.chairman === -1 : tu.chairman === v.human;
    return (tu.parties || []).filter((p) => p.leader === v.human).length >= q.partyLeader;
  }
  return undefined;
}
