// turmoil_view.js -- [Turmoil, /experimental] the Turmoil panel (#turview) and the Turmoil step's decisions.
//   openTurmoil(app)   the panel: the six parties (their delegates by owner, the leader, which is dominant / ruling, what its
//                      bonus and its policy are), the chairman, your reserve and influence, the three global events (distant,
//                      coming, current), and -- on your turn -- Send a delegate (free from the lobby once a generation, else
//                      5 M€) and the ruling party's action. Opened by the top bar's Turmoil chip and the action strip.
//   turChoice(app)     a decision the Turmoil step owes you (an event: place / remove an ocean, gain resources, Corrosive
//                      Rain, a card for the floaters, a discard; a delegate bonus space's party): asked at once (dialogs.js
//                      setupDecision), a single possible answer given without asking.
//   turOrLabel(...)    the words of a Turmoil choice a card play carries (a party; Banned Delegate's delegate; a resource).
// The view's block: view.tur (tw_api.c): ruling, dominant, chairman, parties[{ leader, d[6] }], reserve[6], free, pol, inf[],
// cur / com / dis (event ids, -1 none), step, pend { kind, arg, count, player }.
import { t } from '../i18n.js';
import { $, h, esc } from '../dom.js';
import { AK, D } from '../protocol.js';
import { PCOL, resName } from './shared.js';
import EVENTS from '../../data/global_events.json' with { type: 'json' };

export const PARTIES = ['mars-first', 'scientists', 'unity', 'greens', 'reds', 'kelvinists'];
const PARTY_COL = ['#c8683c', '#cfd3dc', '#4f86e0', '#5db24f', '#d54040', '#8f74d6'];
export const partyName = (q) => t('party.' + (PARTIES[q] || PARTIES[0]));
const NEUTRAL = 5;
const ownerName = (app, w) => (w === NEUTRAL ? t('tur.neutral') : app.pname(w));
const ownerCol = (w) => (w === NEUTRAL ? '#aab2bd' : PCOL[w]);
export const evOf = (id) => EVENTS.find((e) => e.id === id) || null;

let cur = null;   // the open panel: { app, opener }
const root = () => document.getElementById('turview');

export function closeTurmoil() {
  const el = root();
  if (el) { el.classList.add('hidden'); el.innerHTML = ''; }
  const back = cur?.opener; cur = null;
  if (back && document.contains(back) && back.offsetParent !== null) back.focus({ preventScroll: true });
}
export function turmoilOpen() { const el = root(); return !!el && !el.classList.contains('hidden'); }
export function openTurmoil(app) {
  if (!app.view?.tur) return;
  let el = root();
  if (!el) {
    el = h('div', 'hidden'); el.id = 'turview'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t('tur.title'));
    document.body.appendChild(el);
    el.addEventListener('click', (e) => { if (e.target === el) closeTurmoil(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && turmoilOpen()) { e.preventDefault(); e.stopImmediatePropagation(); closeTurmoil(); } }, true);
  }
  cur = { app, opener: document.activeElement };
  el.classList.remove('hidden');
  render();
  el.querySelector('.tv-close')?.focus({ preventScroll: true });
}
// (a new view while the panel is open: drawn again; a game without Turmoil: closed)
export function refreshTurmoil(app) { if (cur && turmoilOpen()) { cur.app = app; if (app.view?.tur) render(); else closeTurmoil(); } }

const dots = (app, d, leader) => {
  let out = '', led = false;
  for (let w = 0; w < 6; w++) for (let i = 0; i < (d[w] || 0); i++) {
    const isL = !led && leader === w; if (isL) led = true;
    out += `<i class="tv-dot${isL ? ' lead' : ''}" style="--c:${ownerCol(w)}" title="${esc(ownerName(app, w))}${isL ? ' — ' + esc(t('tur.leader')) : ''}"></i>`;
  }
  return out || `<span class="tv-none">${esc(t('tur.noDelegates'))}</span>`;
};
function eventCard(slot, id) {
  const e = id >= 0 ? evOf(id) : null;
  return `<div class="tv-ev ${slot}"><span class="tv-evslot">${esc(t('tur.ev.' + slot))}</span>${e
    ? `<b>${esc(e.name)}</b><p>${esc(e.text)}</p><small>${esc(t('tur.evDelegates', { a: t('party.' + e.revealed), b: t('party.' + e.current) }))}</small>`
    : `<p class="tv-none">${esc(t('tur.evNone'))}</p>`}</div>`;
}
function render() {
  const el = root(), app = cur.app, v = app.view, tu = v.tur, me = v.human;
  const myAct = v.pending.kind === D.ACTION && v.pending.player === me && !tu.pend && !app.botThinking;
  const ent = myAct ? app.entries() : new Map(), L = app.legal || [];
  const box = h('div', 'tv-box');
  const chair = tu.chairman;
  box.innerHTML = `<div class="tv-head"><h2>${esc(t('tur.title'))}</h2><button type="button" class="ghost tv-close" aria-label="${esc(t('btn.close'))}">✕</button></div>
    <div class="tv-facts">
      <span><small>${esc(t('tur.ruling'))}</small><b style="color:${PARTY_COL[tu.ruling]}">${esc(partyName(tu.ruling))}</b></span>
      <span><small>${esc(t('tur.dominant'))}</small><b style="color:${PARTY_COL[tu.dominant]}">${esc(partyName(tu.dominant))}</b></span>
      <span><small>${esc(t('tur.chairman'))}</small><b style="color:${ownerCol(chair)}">${esc(ownerName(app, chair))}</b></span>
      <span><small>${esc(t('tur.yourInfluence'))}</small><b>${tu.inf?.[me] ?? 0}</b></span>
      <span><small>${esc(t('tur.yourReserve'))}</small><b>${tu.reserve?.[me] ?? 0}</b></span>
    </div>
    <p class="tv-rule">${esc(t('tur.policyNow', { party: partyName(tu.ruling), text: t('tur.pol.' + tu.ruling) }))}</p>`;
  const list = h('div', 'tv-parties');
  tu.parties.forEach((pt, q) => {
    const row = h('div', 'tv-party' + (q === tu.ruling ? ' ruling' : '') + (q === tu.dominant ? ' dominant' : ''));
    row.style.setProperty('--pc', PARTY_COL[q]);
    const n = pt.d.reduce((a, b) => a + b, 0);
    row.innerHTML = `<div class="tv-pname"><b>${esc(partyName(q))}</b>${q === tu.ruling ? `<em class="r">${esc(t('tur.ruling'))}</em>` : ''}${q === tu.dominant ? `<em class="d">${esc(t('tur.dominant'))}</em>` : ''}
        <span class="tv-n">${esc(t('tur.delegatesN', { n }))}</span></div>
      <div class="tv-dots">${dots(app, pt.d, pt.leader)}</div>
      <div class="tv-text"><span>${esc(t('tur.bonusIs', { text: t('tur.bonus.' + q) }))}</span><span>${esc(t('tur.policyIs', { text: t('tur.pol.' + q) }))}</span></div>`;
    const acts = h('div', 'tv-acts');
    const key = 'deleg:' + q;
    if (ent.has(key)) {
      const free = L[ent.get(key)[0]]?.or === 0;
      const b = h('button', free ? 'primary' : 'ghost', esc(t(free ? 'tur.sendFree' : 'tur.sendPaid'))); b.type = 'button';
      b.onclick = () => { closeTurmoil(); app.startFlow(key); };
      acts.appendChild(b);
    }
    if (q === tu.ruling && ent.has('pact')) {
      const b = h('button', 'ghost', esc(t('tur.policyAct', { text: t('tur.polAct.' + q) }))); b.type = 'button';
      b.onclick = () => { closeTurmoil(); app.startFlow('pact'); };
      acts.appendChild(b);
    }
    if (acts.children.length) row.appendChild(acts);
    list.appendChild(row);
  });
  box.appendChild(list);
  box.appendChild(h('h3', 'tv-h3', esc(t('tur.events'))));
  box.appendChild(h('div', 'tv-events', eventCard('dis', tu.dis) + eventCard('com', tu.com) + eventCard('cur', tu.cur)));
  box.appendChild(h('p', 'tv-help', esc(t('tur.help'))));
  el.innerHTML = ''; el.appendChild(box);
  box.querySelector('.tv-close').onclick = () => closeTurmoil();
}

// a set-up tile (a prelude's) chosen for a delegate bonus space: the party, before the tile goes down (tw_api tw_answer_space)
export function turSetupParty(app) {
  const pd = app.view.pending;
  app.board.clearHighlight?.(); $('#prompt')?.classList.add('hidden');
  app.flowModalOpen = true;
  return app.modal((box) => {
    box.appendChild(h('h2', '', esc(t('tur.title'))));
    box.appendChild(h('div', 'sub', esc(t('tur.bonusDelegateSub'))));
    const opts = h('div', 'opts');
    for (const s of pd.spaces || []) {
      const b = h('button', 'abtn opt', `<span class="nm">${esc(partyName(s))}</span>`);
      b.onclick = () => { app.closeModal(); app.answer({ a: 'space', space: s }); };
      opts.appendChild(b);
    }
    box.appendChild(opts);
  });
}

// a decision of the Turmoil step, asked of the player who owes it (the legal list is its answers only)
export function turChoice(app) {
  const v = app.view, L = app.legal || [], pd = v.tur?.pend, db = app.db;
  if (!pd || !L.length) return;
  const ev = pd.kind === 7 ? null : evOf(pd.arg), title = ev ? ev.name : t('tur.title');
  app.flow = null; app.forced = true;
  const give = (i) => { if (i >= 0) app.answer({ a: 'action', idx: i }); };
  // (one possible answer: given without asking -- the event's line in the log says what happened)
  if (L.length === 1) return give(0);
  switch (pd.kind) {
    case 1: case 2: {                             // place an ocean / remove an ocean: a hex
      const spaces = [...new Set(L.map((a) => a.space).filter((s) => s != null))];
      app.closeModal();
      app.prompt(esc(t(pd.kind === 1 ? 'tur.placeOcean' : 'tur.removeOcean', { ev: title })), null);
      app.board.highlight(spaces, (s) => {
        const cl = app.legal || [], i = cl.findIndex((a) => a.k === AK.TCHOICE && a.space === s);
        if (i < 0) return;
        app.board.clearHighlight(); $('#prompt').classList.add('hidden'); give(i);
      }, 'ocean');
      app.placing = 'ocean';
      return;
    }
    case 6: {                                     // discard a card (one per answer)
      app.infoFn = null; app.okFn = null;
      const cards = [...new Set(L.map((a) => a.card).filter((c) => c != null))];
      return app.pickModal(esc(title), esc(t('tur.discardSub', { n: pd.count })), cards, 1, 1, (sel) => give(L.findIndex((a) => a.card === sel[0])));
    }
    default: {                                    // a resource, Corrosive Rain, the card for the floaters, a party
      const label = (a) => (pd.kind === 3 ? resName(a.or) : pd.kind === 4 ? (a.or === 0 ? t('tur.rainMc') : t('tur.rainFloaters', { card: a.rtc != null ? db.lname(a.rtc) : '' }))
        : pd.kind === 5 ? (a.rtc != null ? db.lname(a.rtc) : '?') : pd.kind === 7 ? partyName(a.or) : t('choice.option', { n: (a.or ?? 0) + 1 }));
      const sub = pd.kind === 3 ? t('tur.gainSub', { n: pd.count }) : pd.kind === 5 ? t('tur.floatSub', { n: pd.count }) : pd.kind === 7 ? t('tur.bonusDelegateSub') : '';
      app.flowModalOpen = true;
      return app.modal((box) => {
        box.appendChild(h('h2', '', esc(title)));
        box.appendChild(h('div', 'sub', esc([ev?.text, sub].filter(Boolean).join(' — '))));
        const opts = h('div', 'opts'), seen = new Set();
        L.forEach((a, i) => {
          const lb = label(a); if (seen.has(lb)) return; seen.add(lb);
          const b = h('button', 'abtn opt', `<span class="nm">${esc(lb)}</span>`);
          b.onclick = () => { app.closeModal(); give(i); };
          opts.appendChild(b);
        });
        box.appendChild(opts);
      });
    }
  }
}

// the words of a Turmoil choice carried in a move's "or" (dialogs.js choiceModal): null = not a Turmoil choice
export function turOrLabel(app, a0, v) {
  if (!app.view?.tur || v == null) return null;
  if (a0.k === AK.SEND) return t(v === 0 ? 'tur.sendFree' : 'tur.sendPaid');
  const nm = a0.card != null ? app.db.name(a0.card) : '';
  if (nm === 'Cultural Metropolis' || nm === 'Recruitment' || nm === 'Martian Media Center') return partyName(v);
  if (nm === 'Banned Delegate') return v === 127 ? t('tur.banNone') : t('tur.banOne', { party: partyName(v >> 3), who: ownerName(app, v & 7) });
  if (nm === 'Utopia Invest') return resName(v);
  return null;
}
