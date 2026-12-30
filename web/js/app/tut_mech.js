// tut_mech.js -- the tutorial's mechanics (tutorial.js shows each one ONCE, the first time it matters): what sets it
// off (test, on each new view; `dom` ones are polled from the page, e.g. a dialog that opened), and the notes it shows,
// each pointing at the live UI element it is about. Strings: en.json tut.m.*.
import { $, esc } from '../dom.js';
import { t, tj } from '../i18n.js';
import { D, AK } from '../protocol.js';
import { tagIcon, tt } from './tut_advice.js';
import { rectOf } from './tut_ui.js';
import { maName } from './shared.js';

const PHONE = '(max-width: 640px) and (orientation: portrait)';
const phone = () => matchMedia(PHONE).matches;
const pb = (c) => `#players .pb[data-p="${c.human}"]`;
const botPb = (c) => `#players .pb:not([data-p="${c.human}"])`;
const who = (c, pid) => (pid === c.human ? tt('m.you') : esc(c.app.pname(pid)));
const added = (c, type) => (c.v.tiles || []).filter((x) => (type == null || (Array.isArray(type) ? type.includes(x[1]) : x[1] === type)) && !(c.prev?.tiles || []).some((y) => y[0] === x[0]));
// the first element that is on screen: the turn strip's button on phones, the side panel's on desktops
const anyOf = (...sels) => ({ any: sels.map((s) => (typeof s === 'string' ? () => [...document.querySelectorAll(s)].find((e) => rectOf(e)) || null : s)) });
const dialogOpen = () => !$('#modal').classList.contains('hidden') && !$('#modal').classList.contains('peek');
const resEl = (c, r) => () => $(`${pb(c)} .res .rc:nth-child(${r + 1})`);
// a tile is being placed (hexes on offer, the prompt up)
const placing = (c) => c.app.board.highlighted?.size > 0 && !$('#prompt').classList.contains('hidden');
const basic = (c, s) => (c.app.map.spaces[s].b || []).filter((b) => b != null && b <= 5);
// the hexes on offer that are on screen (the globe's far side and off-screen ones don't count)
const shown = (c) => [...(c.app.board.highlighted || [])].filter((s) => rectOf({ hex: s }, c.app));
// (the one nearest the middle of the board's view: an edge hex hides under the prompt or the panels)
const central = (c, list) => { const r = c.app.board.canvas?.getBoundingClientRect?.() || { left: 0, top: 0, width: innerWidth, height: innerHeight }; const mx = r.left + r.width / 2, my = r.top + r.height / 2;
  let best = null, bd = Infinity; for (const s of list) { const p = c.app.board.screenOf(s); if (!p) continue; const d = Math.hypot(p.x - mx, p.y - my); if (d < bd) { bd = d; best = s; } } return best; };
const bonusHex = (c) => central(c, shown(c).filter((s) => basic(c, s).length));
const adjHex = (c) => { const oceans = new Set(c.v.tiles.filter((x) => x[1] === 0).map((x) => x[0])); return central(c, shown(c).filter((s) => (c.app.map.spaces[s].adj || []).some((n) => oceans.has(n)))); };
// your own action turn (the turn's tips show only then: never in the draft or research)
const myAction = (c) => { const v = c.app.view; return !!v && v.stage === 2 && v.pending.player === v.human && v.pending.kind === D.ACTION; };
// the feed line of the move a tip is about (log.js: data-m), else that player's board
const moveLine = (c) => anyOf(() => $(`#feed .fi[data-m="${c.v.moves}"]`), () => $(`#players .pb[data-p="${c.v.last.player}"]`));
// a conversion (plants -> greenery, heat -> temperature) you can make now: its button where it is on screen, else what
// shows it (phones: "Show actions" when the action rows are folded away, the Actions drawer)
const legalK = (c, k) => c.dec === D.ACTION && !c.app.flow && (c.app.legal || []).some((a) => a.k === k);
const convNote = (k, title, body) => {
  const btn = [...document.querySelectorAll(`#turnacts [data-k="${k}"], #turnbox [data-k="${k}"]`)].find((e) => rectOf(e));
  const tog = !btn && ['#btn-acts', '#actions-toggle'].map((x) => $(x)).find((e) => e && rectOf(e));
  return [{ title, body: body + (tog ? `<p>${tt('m.conv.where', { btn: `<b>${esc(tog.textContent.trim())}</b>` })}</p>` : ''),
    target: anyOf(`#turnacts [data-k="${k}"]`, `#turnbox [data-k="${k}"]`, '#btn-acts', '#actions-toggle') }];
};
// the milestones -- and right after the first milestone tip, the awards: how they differ
// (the side panel scrolled to show the block whole -- a panel, never the camera; phones: the drawer stays shut, the chip is pointed at)
const inView = (sel) => () => { const e = $(sel); if (e && !phone() && rectOf(e)) e.scrollIntoView({ block: 'nearest' }); };
const msNote = () => ({ title: tt('m.msaw.title'), body: tt(phone() ? 'm.msaw.bodyPhone' : 'm.msaw.body'), target: anyOf('#ms-blk', '#turnsp .drawerlink'), onShow: inView('#ms-blk') });
const awNote = (T) => ({ title: tt('m.aw.title'), body: tt('m.aw.body'), target: anyOf('#aw-blk', '#turnsp .drawerlink'),
  onShow: () => { T.st.seen.award = 1; T.save(); inView('#aw-blk')(); } });
const thenAwards = (T, notes) => (T.st.seen.award ? notes : [...notes, awNote(T)]);
// a card's "?" (wild) tag on screen: in your hand, a dialog, a zoomed card, a tableau -- or one in play on a board
const WILD = ['#hand', '#modal', '#zoom', '#tableau'].map((x) => `${x} .card .ctags img[alt="wild"]`).join(', ');
const wildEl = () => [...document.querySelectorAll(WILD)].find((e) => rectOf(e)) || [...document.querySelectorAll('#players .pb .tags .tg:not(.zero) img[src$="/wild.png"]')].find((e) => rectOf(e)) || null;
// "2 plants, 1 card"
const bonusList = (c, s) => { const n = {}; for (const b of basic(c, s)) n[b] = (n[b] || 0) + 1; return tj(Object.entries(n).map(([b, k]) => esc(tt('bonusn.' + b, { n: k })))); };

export const MECHS = [
  // ---- the start of the game: preludes and tiles
  { id: 'preludePlay', live: true, prio: 60, test: (c) => c.dec === D.PLAY_PRELUDE,
    notes: () => [{ title: tt('m.preludePlay.title'), body: tt('m.preludePlay.body'), target: () => $('#modal .box .cards') }] },
  { id: 'tile', live: true, dom: true, prio: 70, test: (c) => placing(c),
    notes: (c) => {
      const kind = c.app.placing || 'tile';
      const k = kind.includes('ocean') ? 'ocean' : kind.includes('city') ? 'city' : kind.includes('greenery') ? 'greenery' : 'other';
      return [{ title: tt('m.tile.title'), body: `<p>${tt('m.tile.body')}</p><p>${tt('m.tile.' + k)}</p>`, target: '#prompt', alive: () => placing(c) }];
    } },
  // a hex on offer with a printed bonus, on screen: what it gives
  { id: 'hexBonus', live: true, dom: true, prio: 69, test: (c) => placing(c) && bonusHex(c) != null,
    notes: (c) => {
      const s = bonusHex(c);
      if (s == null) return [];
      return [{ title: tt('m.bonus.title'), body: tt('m.bonus.body', { list: bonusList(c, s) }), target: { hex: s, r: 20 }, round: true, alive: () => placing(c) }];
    } },
  // a hex on offer next to an ocean: the 2 M€ adjacency bonus
  { id: 'adj', live: true, dom: true, prio: 68, test: (c) => placing(c) && adjHex(c) != null,
    notes: (c) => {
      const s = adjHex(c);
      if (s == null) return [];
      return [{ title: tt('m.adj.title'), body: tt('m.adj.body'), target: { hex: s, r: 20 }, round: true, alive: () => placing(c) }];
    } },
  // ---- the global parameters (whoever raised them)
  { id: 'ocean', board: true, prio: 50, test: (c) => c.v.oceans > c.prev.oceans,
    notes: (c) => {
      const tile = added(c, 0)[0];
      return [{ title: tt('m.ocean.title'), body: tt('m.ocean.body', { who: who(c, c.v.last.player) }), target: '#t-ocean' },
        ...(tile ? [{ title: tt('m.oceanTile.title'), body: tt('m.oceanTile.body'), target: { hex: tile[0], r: 22 }, round: true }] : [])];
    } },
  { id: 'temp', prio: 49, test: (c) => c.v.temp > c.prev.temp,
    notes: (c) => [{ title: tt('m.temp.title'), body: tt('m.temp.body', { who: who(c, c.v.last.player), t: `${c.v.temp > 0 ? '+' : ''}${c.v.temp}` }), target: '#t-temp' }] },
  { id: 'oxy', prio: 48, test: (c) => c.v.oxy > c.prev.oxy,
    notes: (c) => [{ title: tt('m.oxy.title'), body: tt('m.oxy.body', { who: who(c, c.v.last.player), n: c.v.oxy }), target: '#t-oxy' }] },
  { id: 'tr', prio: 45, test: (c) => c.me.tr > c.pm.tr,
    notes: (c) => [{ title: tt('m.tr.title'), body: tt('m.tr.body', { n: c.me.tr }), target: () => $(`${pb(c)} .badge.tr`) }] },
  { id: 'city', board: true, prio: 47, test: (c) => added(c, [2, 3]).length > 0,
    notes: (c) => { const x = added(c, [2, 3])[0]; return [{ title: tt('m.city.title'), body: tt('m.city.body', { who: who(c, x[2]) }), target: { hex: x[0], r: 22 }, round: true }]; } },
  { id: 'greenery', board: true, prio: 46, test: (c) => added(c, 1).length > 0,
    notes: (c) => { const x = added(c, 1)[0]; return [{ title: tt('m.greenery.title'), body: tt('m.greenery.body', { who: who(c, x[2]) }), target: { hex: x[0], r: 22 }, round: true }]; } },
  { id: 'gotBonus', prio: 44, test: (c) => added(c).some((x) => x[2] === c.human && (c.app.map.spaces[x[0]].b || []).some((b) => b != null && b <= 5)),
    notes: (c) => { const x = added(c).find((y) => y[2] === c.human && (c.app.map.spaces[y[0]].b || []).some((b) => b != null && b <= 5)); const list = tj((c.app.map.spaces[x[0]].b || []).filter((b) => b != null && b <= 5).map((b) => esc(t('bonus.' + b)))); return [{ title: tt('m.gotBonus.title'), body: tt('m.gotBonus.body', { list: bonusList(c, x[0]) || list }), target: () => $(`${pb(c)} .res`) }]; } },

  // ---- your first turn: the action panel, the hand, the turn's end
  // (turnOnly: shown on your own action turn only -- a turn that ends under them closes them, the rest come back at your
  // next action turn, never in the draft or research: owner)
  { id: 'firstTurn', live: true, stay: true, turnOnly: true, prio: 80, test: (c) => c.dec === D.ACTION && c.v.stage === 2 && !c.app.flow,
    onStart: (c, T) => T.reveal('actions', 'turnctl', 'hand'),
    notes: (c, T) => [
      { title: tt('m.turn.title'), body: tt('m.turn.body'), target: anyOf('#turnbox', '#status') },
      { title: tt('m.hand.title'), body: tt('m.hand.body'), target: () => (phone() ? $('#handbar') : $('#hand')), place: 'top' },
      { title: tt('m.sp.title'), body: tt('m.sp.body'), target: anyOf('#sp-blk', '#turnsp .spmenu', '#turnsp') },
      msNote(),
      () => (T.st.seen.award ? null : awNote(T)),     // (a function: the list keeps its length when resumed)
      { title: tt('m.end.title'), body: tt('m.end.body'), target: anyOf('#turnend', '#turnbox .row') },
    ].map((n) => (typeof n === 'function' ? () => { const x = n(); return x && { ...x, alive: () => myAction(c) }; } : { ...n, alive: () => myAction(c) })) },
  // TFMBot's suggestion, offered at your first few turns (then the 💡 button, below)
  // (decision: about your decision -- after the tips about the move that led to it, never holding the game)
  { id: 'coach', repeat: true, free: true, decision: true, prio: 79, test: (c) => c.dec === D.ACTION && c.v.stage === 2 && c.v.an === 0 && (c.tut.st.coach || 0) < 5 && c.v.gen <= 3 && ((c.tut.st.coachGen || {})[c.v.gen] || 0) < 2 && !c.app.flow && c.tut.coachAt !== c.v.moves,
    valid: (c) => c.app.view?.moves === c.v.moves && c.dec === D.ACTION && !c.app.flow && !c.app.awaitingConfirm,   // (still this very decision)
    onStart: (c, T) => { T.st.coach = (T.st.coach || 0) + 1; (T.st.coachGen ||= {})[c.v.gen] = ((T.st.coachGen || {})[c.v.gen] || 0) + 1; T.coachAt = c.v.moves; T.save(); },
    notes: (c, T) => T.coachNote(c) },
  { id: 'hintBtn', live: true, prio: 9, test: (c) => c.dec === D.ACTION && c.v.stage === 2 && ((c.tut.st.coach || 0) >= 5 || c.v.gen > 3) && c.tut.coachAt !== c.v.moves,
    notes: () => [{ title: tt('m.hintBtn.title'), body: tt('m.hintBtn.body'), target: '#btn-hint' }] },
  { id: 'confirm', live: true, free: true, prio: 40, test: (c) => c.app.awaitingConfirm && c.v.stage === 2,
    notes: () => [{ title: tt('m.confirm.title'), body: tt('m.confirm.body'), target: anyOf('#btn-confirm', '#turnbox .confirmbtn'), alive: () => !!document.querySelector('#btn-confirm:not(.hidden)') }] },
  { id: 'confirmPre', live: true, free: true, prio: 40, test: (c) => c.app.awaitingConfirm && c.app.confirmWhat === 'preludes',
    notes: () => [{ title: tt('m.confirmPre.title'), body: tt('m.confirmPre.body'), target: anyOf('#btn-confirm', '#turnbox .confirmbtn'), alive: () => !!document.querySelector('#btn-confirm:not(.hidden)') }] },
  { id: 'botMove', prio: 30, test: (c) => c.m.step?.who === 'bot' && c.v.stage === 2 && c.v.last.kind === D.ACTION,
    notes: (c) => [{ title: tt('m.bot.title'), body: tt(phone() ? 'm.bot.bodyPhone' : 'm.bot.body'), target: { any: [() => $(`#feed .fi[data-m="${c.v.moves}"]`), botPb(c)] } }] },
  { id: 'pay', live: true, dom: true, prio: 90, test: () => !!$('#modal .payopts') && dialogOpen(),
    notes: () => [{ title: tt('m.pay.title'), body: tt('m.pay.body'), target: '#modal .payopts', alive: () => !!$('#modal .payopts') }] },
  { id: 'atkTarget', live: true, dom: true, prio: 90, test: (c) => dialogOpen() && !!$('#modal .opts .opt') && c.dec === D.ACTION && !!c.app.flow && [...document.querySelectorAll('#modal .opts .opt')].some((b) => b.style.borderColor),
    notes: () => [{ title: tt('m.atk.title'), body: tt('m.atk.body'), target: '#modal .opts', alive: () => !!$('#modal .opts') }] },

  // ---- cards in play
  { id: 'tags', prio: 20, test: (c) => c.v.stage === 2 && c.v.last.kind === D.ACTION && c.v.last.player === c.human && c.v.last.act?.k === AK.PLAY && (c.db.get(c.v.last.card)?.tags || []).length > 0 && c.v.last.card >= 0 && c.db.get(c.v.last.card).type !== 3,   // (an event's tags don't stay)
    notes: (c) => [{ title: tt('m.tags.title'), body: tt('m.tags.body'), target: anyOf(() => $(`${pb(c)} .tags`), () => $(`${pb(c)}`)) }] },
  // a card of yours with an ongoing effect (blue, no action): it works by itself from now on
  { id: 'effect', prio: 19, test: (c) => c.v.stage === 2 && c.v.last.kind === D.ACTION && c.v.last.player === c.human && c.v.last.act?.k === AK.PLAY && c.v.last.card >= 0 && (c.db.get(c.v.last.card)?.effects || []).length > 0 && !(c.db.get(c.v.last.card)?.actions || []).length,
    notes: (c) => [{ title: tt('m.effect.title'), body: tt('m.effect.body', { card: `<b>${esc(c.db.lname(c.v.last.card))}</b>` }), target: () => $(`${pb(c)}`) }] },
  { id: 'event', prio: 21, test: (c) => c.v.moves !== c.prev.moves && c.v.last.kind === D.ACTION && c.v.last.act?.k === AK.PLAY && c.db.get(c.v.last.card)?.type === 3,
    notes: (c) => [{ title: tt('m.event.title'), body: tt('m.event.body', { who: who(c, c.v.last.player), card: esc(c.db.lname(c.v.last.card)), icon: tagIcon('event') }), target: moveLine(c) }] },
  { id: 'req', live: true, dom: true, prio: 15, test: (c) => c.dec === D.ACTION && !!$('#hand .card .req.bad') && !c.app.flow,
    notes: () => [{ title: tt('m.req.title'), body: tt('m.req.body'), target: () => $('#hand .card .req.bad')?.closest('.card') }] },
  { id: 'blue', live: true, dom: true, prio: 25, test: (c) => c.dec === D.ACTION && !!document.querySelector('#turnacts [data-k^="blue:"], #blues [data-k^="blue:"]:not(:disabled)'),
    notes: () => [{ title: tt('m.blue.title'), body: tt('m.blue.body'), target: anyOf('#turnacts [data-k^="blue:"]', '#blue-blk') }] },
  { id: 'cres', prio: 22, test: (c) => Object.entries(c.me.cres || {}).some(([id, n]) => n > 0 && id != c.me.corp),
    notes: (c) => [{ title: tt('m.cres.title'), body: tt('m.cres.body'), target: anyOf('#blue-blk .resbadge', () => $(`${pb(c)}`)) }] },
  // the first time you CAN convert (the move is legal at your action turn): before the other tips of that turn (owner:
  // they used to wait behind them, and a turn played meanwhile closed them); polled (dom), so a reloaded game has them too
  { id: 'plants', live: true, dom: true, free: true, prio: 82, test: (c) => legalK(c, AK.PLANTS),
    notes: (c) => convNote('plants', tt('m.plants.title'), tt('m.plants.body', { n: c.db.name(c.me.corp) === 'EcoLine' ? 7 : 8 })) },
  { id: 'heat', live: true, dom: true, free: true, prio: 81, test: (c) => legalK(c, AK.HEAT),
    notes: () => convNote('heat', tt('m.heat.title'), tt('m.heat.body')) },
  { id: 'steel', live: true, prio: 12, test: (c) => c.dec === D.ACTION && c.me.res[1] > 0 && c.me.hand.some((id) => (c.db.get(id).tags || []).includes(0)),
    notes: (c) => [{ title: tt('m.steel.title'), body: tt('m.steel.body', { n: c.me.steelv || 2 }), target: resEl(c, 1) }] },
  { id: 'titanium', live: true, prio: 12, test: (c) => c.dec === D.ACTION && c.me.res[2] > 0 && c.me.hand.some((id) => (c.db.get(id).tags || []).includes(1)),
    notes: (c) => [{ title: tt('m.titanium.title'), body: tt('m.titanium.body', { n: c.me.tiv || 3 }), target: resEl(c, 2) }] },
  { id: 'energy', live: true, prio: 11, test: (c) => c.dec === D.ACTION && c.me.prod[4] > 0 && c.v.gen <= 3,
    notes: (c) => [{ title: tt('m.energy.title'), body: tt('m.energy.body'), target: resEl(c, 4) }] },
  { id: 'attacked', prio: 55, test: (c) => c.v.last.kind === D.ACTION && c.v.last.player !== c.human && c.pm && (c.db.get(c.v.last.card)?.rmv?.length || c.db.get(c.v.last.card)?.atk?.length) && (c.me.res.some((x, r) => x < c.pm.res[r]) || c.me.prod.some((x, r) => x < c.pm.prod[r])) && c.v.stage === 2 && c.v.gen === c.prev.gen,
    notes: (c) => [{ title: tt('m.attacked.title'), body: c.v.last.card >= 0 ? tt('m.attacked.body', { card: `<b>${esc(c.db.lname(c.v.last.card))}</b>` }) : tt('m.attacked.bodyNoCard'), target: () => $(`${pb(c)} .res`) }] },

  // ---- the essentials: your corporation, given rather than chosen
  { id: 'beginnerCorp', prio: 60, test: (c) => c.v.stage === 2 && c.db.name(c.me.corp) === 'Beginner Corporation',
    notes: (c) => [{ title: tt('m.beginner.title'), body: tt('m.beginner.body'), target: () => $(`${pb(c)}`) }] },
  // ---- Colonies (the colonies tutorial; any game with Colonies)
  { id: 'colIntro', live: true, dom: true, prio: 45, test: (c) => !!c.v.col && myAction(c) && !!$('#col-blk:not(.hidden)'),
    notes: () => [{ title: tt('m.colIntro.title'), body: tt('m.colIntro.body'), target: '#col-blk' }] },
  { id: 'colInactive', live: true, dom: true, prio: 34, test: (c) => !!c.v.col && myAction(c) && !!$('#cols .colt.off'),
    notes: () => [{ title: tt('m.colInactive.title'), body: tt('m.colInactive.body'), target: () => $('#cols .colt.off') }] },
  { id: 'colTrade', live: true, dom: true, prio: 44, test: (c) => !!c.v.col && myAction(c) && !!document.querySelector('#cols button[data-k^="trade:"]'),
    notes: () => [{ title: tt('m.colTrade.title'), body: tt('m.colTrade.body'), target: () => document.querySelector('#cols button[data-k^="trade:"]') }] },
  { id: 'colBuild', live: true, dom: true, prio: 43, test: (c) => !!c.v.col && myAction(c) && !!document.querySelector('#cols button[data-k^="bcol:"]'),
    notes: () => [{ title: tt('m.colBuild.title'), body: tt('m.colBuild.body'), target: () => document.querySelector('#cols button[data-k^="bcol:"]') }] },
  { id: 'colTrack', prio: 36, test: (c) => !!c.v.col && !!c.prev?.col && c.v.gen > (c.prev.gen || 0) && c.v.gen >= 2,
    notes: () => [{ title: tt('m.colTrack.title'), body: tt('m.colTrack.body'), target: () => $('#cols .ctrack') }] },
  { id: 'colBonus', live: true, prio: 86, test: (c) => !!c.v.col && (c.app.legal || []).length > 0 && c.app.legal.every((a) => a.k === AK.COL_BONUS) && c.v.pending.player === c.human,
    notes: () => [{ title: tt('m.colBonus.title'), body: tt('m.colBonus.body'), target: () => $('#modal .box') || $('#col-blk') }] },
  { id: 'colBuilt', prio: 35, test: (c) => !!c.v.col && !!c.prev?.col && c.v.col.tiles.some((x, i) => x.owners.length > (c.prev.col.tiles[i]?.owners.length || 0)),
    notes: (c) => { const i = c.v.col.tiles.findIndex((x, k) => x.owners.length > (c.prev.col.tiles[k]?.owners.length || 0)), tl = c.v.col.tiles[i]; const o = tl.owners[tl.owners.length - 1];
      return [{ title: tt('m.colBuilt.title'), body: tt('m.colBuilt.body', { who: who(c, o), tile: esc(tl.name) }), target: () => document.querySelectorAll('#cols .colt')[i] || $('#col-blk') }]; } },

  // ---- the generation's cycle
  // (the end of a generation -- 'production' -- is tutorial.js genHold: before the production phase plays out, the game held)
  { id: 'draft', live: true, prio: 85, test: (c) => c.dec === D.DRAFT,
    notes: (c, T) => [{ title: tt('m.draft.title'), body: tt('m.draft.body'), target: () => $('#modal .box .cards') }, ...T.pickNote(c)] },
  { id: 'research', live: true, prio: 85, test: (c) => c.dec === D.RESEARCH,
    notes: (c, T) => [{ title: tt('m.research.title'), body: tt('m.research.body', { n: c.me.res[0] }), target: () => $('#modal .box .cards') }, ...T.pickNote(c, 'research')] },
  // (the research is over and the actions begin: who starts this generation)
  { id: 'firstPlayer', prio: 40, test: (c) => c.v.gen >= 2 && c.v.stage === 2 && c.v.phase === 2 && c.prev.phase === 1,
    notes: () => [{ title: tt('m.first.title'), body: tt('m.first.body'), target: () => $('#players .badge.first') }] },
  { id: 'botPass', prio: 28, test: (c) => c.v.phase === 2 && !((c.prev.passed >> (1 - c.human)) & 1) && ((c.v.passed >> (1 - c.human)) & 1),
    notes: (c) => [{ title: tt('m.botPass.title'), body: tt('m.botPass.body'), target: () => $(`${botPb(c)} .badge.st`) || $(botPb(c)) }] },
  { id: 'odds', dom: true, prio: 18, onStart: (c, T) => T.reveal('odds'), test: () => { const e = $('#odds'); return !!e && e.getClientRects().length > 0; },   // (phones hide the meter: no tip about it there)
    notes: () => [{ title: tt('m.odds.title'), body: tt('m.odds.body'), target: '#odds', onShow: () => document.body.classList.remove('tut-h-odds') }] },
  // milestones: near (one step to go) -> reached (claim it now) -> claimed; the first of them brings the awards tip
  { id: 'msNear', live: true, prio: 33, test: (c) => c.dec === D.ACTION && (c.v.ms || []).some((m) => m.owner < 0 && m.v[c.human] === m.thr - 1) && c.v.msn < 3,
    notes: (c, T) => { const m = c.v.ms.find((x) => x.owner < 0 && x.v[c.human] === x.thr - 1); return thenAwards(T, [{ title: tt('m.ms.title'), body: tt('m.ms.body', { ms: esc(maName(m.name)) }), target: anyOf('#ms-blk', '#turnsp .drawerlink') }]); } },
  { id: 'msReached', live: true, dom: true, free: true, prio: 83, test: (c) => c.dec === D.ACTION && !c.app.flow && (c.app.legal || []).some((a) => a.k === AK.MS),
    notes: (c, T) => {
      const a = c.app.legal.find((x) => x.k === AK.MS), m = c.v.ms[a.ma - c.v.map * 5] || c.v.ms.find((x) => x.owner < 0 && x.v[c.human] >= x.thr);
      if (!m) return [];
      return thenAwards(T, [{ title: tt('m.msReached.title', { ms: esc(maName(m.name)) }), body: tt('m.msReached.body', { ms: esc(maName(m.name)) }), target: anyOf(`#turnacts [data-k="ms:${a.ma}"]`, `#ms-blk [data-k="ms:${a.ma}"]`, '#turnsp .drawerlink') }]);
    } },
  { id: 'msClaimed', prio: 32, test: (c) => (c.v.ms || []).some((m, i) => m.owner >= 0 && (c.prev.ms?.[i]?.owner ?? -1) < 0),
    notes: (c, T) => { const m = c.v.ms.find((x, i) => x.owner >= 0 && (c.prev.ms?.[i]?.owner ?? -1) < 0); return thenAwards(T, [{ title: tt('m.msClaimed.title'), body: tt('m.msClaimed.body', { who: who(c, m.owner), ms: esc(maName(m.name)) }), target: anyOf('#ms-blk', '#turnsp .drawerlink') }]); } },
  // (awards come right after the first milestone tip; this is the fallback when that never showed: both, in order)
  { id: 'award', prio: 31, test: (c) => (c.v.aw || []).some((w, i) => w.funder >= 0 && (c.prev.aw?.[i]?.funder ?? -1) < 0) || (c.dec === D.ACTION && c.v.gen >= 4 && c.v.awn < 3),
    notes: (c, T) => [msNote(), awNote(T)] },
  // the "?" tag, the first time a card with one is on screen (or one is in play)
  { id: 'wild', live: true, dom: true, free: true, prio: 50, test: () => !!wildEl(),
    notes: () => { const el = wildEl(); return el ? [{ title: tt('m.wild.title'), body: tt('m.wild.body', { icon: tagIcon('wild') }), target: () => (el.isConnected ? el : null), avoid: () => el.closest('.card') || el, alive: () => el.isConnected && !!rectOf(el), pad: 3, round: true }] : []; } },   // (beside the card, not over it)
  { id: 'trigger', live: true, prio: 85, test: (c) => c.dec === D.TRIGGER,
    notes: () => [{ title: tt('m.trigger.title'), body: tt('m.trigger.body'), target: () => $('#modal .box') }] },
  { id: 'keep', live: true, prio: 85, test: (c) => c.dec === D.KEEP || c.dec === D.BUY,
    notes: () => [{ title: tt('m.keep.title'), body: tt('m.keep.body'), target: () => $('#modal .box .cards') }] },

  // ---- the end
  { id: 'tfDone', live: true, dom: true, prio: 96, test: (c) => !!$('#tf-done') && c.v.pending.kind !== D.OVER,
    notes: () => [{ title: tt('m.tfDone.title'), body: tt('m.tfDone.body'), target: '#tf-done' }] },
  { id: 'lastGen', live: true, prio: 69, test: (c) => !$('#tf-done') && c.v.stage === 2 && c.v.pending.kind !== D.OVER && ((c.v.temp >= 8) + (c.v.oxy >= 14) + (c.v.oceans >= 9)) >= 2 && c.v.gen >= 6,
    // (pointing at the parameter still to go, wherever the layout put its track)
    notes: (c) => [{ title: tt('m.lastGen.title'), body: tt('m.lastGen.body'), target: c.v.temp < 8 ? '#t-temp' : c.v.oxy < 14 ? '#t-oxy' : '#t-ocean' }] },
  { id: 'fg', live: true, prio: 95, test: (c) => c.dec === D.FG,
    notes: () => [{ title: tt('m.fg.title'), body: tt('m.fg.body'), target: anyOf('#prompt', '#turnbox') }] },
  { id: 'gameOver', prio: 99, test: (c) => c.v.pending.kind === D.OVER,
    notes: (c, T) => T.scoreNotes(c) },
];
