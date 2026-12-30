// keynav.js -- playing with the keyboard, and names for screen readers.
//
// Each row of the game is ONE Tab stop (a roving tabindex): your hand, the action bars above it (card actions, standard
// projects, milestones, the turn buttons), the side panel's lists, and each player's board (its header, resources and
// production, tags, and the chips under them). Inside a row: Left / Right move, 1-9 (0 = 10) jump to the item in that
// slot, Home / End to the ends, Enter or Space use it (a player's header opens their tableau). Up goes from the hand
// through the action bars above it, Down comes back. A "Skip to your hand" link is the page's first Tab stop. Placing a
// tile: the candidate spaces from the keyboard (placeStart). Dialogs: the focus goes in, Tab stays in, and comes back.
// Moves are announced through the status line (aria-live). Mouse and touch play is unchanged: nothing here runs until a
// key is pressed.
import { t, onLangChange } from '../i18n.js';
import { cardName } from '../cards/cards.js';

// bottom to top: Up walks this list forward from the hand, Down backward
const STACK = ['#hand', '#turnctl .ctl', '#turnms', '#turnsp', '#turnacts'];
// the side panel's lists: rows too (Tab reaches each), not part of the Up / Down stack
// (#tableau: a player's played cards, while it is open)
const SIDE = ['#turnbox .row', '#sps', '#cols', '#blues', '#mss', '#aws', '#tableau'];
const FIXED = [...STACK, ...SIDE];
const PB = '#players > .pb';
const PB_ITEMS = ':scope > .hd, .res > .rc, .tags > .tg:not(.zero), .foot > .fc, .foot .pile';

const isPb = (row) => row.matches?.(PB);
const candidates = (row) => [...row.querySelectorAll(row.id === 'hand' ? ':scope > .card' : isPb(row) ? PB_ITEMS : row.id === 'tableau' ? 'button, .card' : 'button')];
const itemsOf = (row) => candidates(row).filter((e) => !e.disabled && !e.closest('.hidden') && e.offsetParent !== null);
const allRows = () => [...FIXED.map((s) => document.querySelector(s)).filter(Boolean), ...document.querySelectorAll(PB)];
const keyOf = (row) => (isPb(row) ? 'pb' + row.dataset.p : FIXED.find((s) => document.querySelector(s) === row));
const rowByKey = (k) => (k?.startsWith('pb') ? document.querySelector(`${PB}[data-p="${k.slice(2)}"]`) : k ? document.querySelector(k) : null);
const rowOf = (el) => allRows().find((r) => r.contains(el)) || null;
const typing = (e) => e.target?.closest?.('input, textarea, select, [contenteditable="true"], #modal, #zoom, #feedback, #menu, #kb-board, #title, #gamemenu');
const flat = (s) => (s || '').replace(/\n+/g, '. ').replace(/\s+/g, ' ').trim();

export function installKeyNav(app) {
  const last = new Map();               // row key -> index of the item that was current
  let kb = false;                       // the keyboard was used (focus only moves on its own then)

  const label = () => {
    // icon buttons: their tooltip is their name
    for (const b of document.querySelectorAll('#top button.icon, #btn-hint')) if (b.title) b.setAttribute('aria-label', b.title);
    // milestones / awards / chips: the tooltip holds everything the row truncates (name, criterion, everyone's count, status)
    for (const b of document.querySelectorAll('#mss button, #aws button, #turnacts button, #turnsp button, #turnend button'))
      if (b.title) b.setAttribute('aria-label', `${flat(b.innerText)}. ${flat(b.title)}`);
    // hand cards: name, cost, playable now or not, and their text
    for (const el of document.querySelectorAll('#hand > .card')) {
      const card = app.db?.get(+el.dataset.id);
      if (!card) continue;
      const state = el.classList.contains('pick') ? t('kb.playable') : el.classList.contains('dim') ? t('kb.notPlayable') : '';
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', [cardName(card), t('kb.cost', { n: card.cost ?? 0 }), state, flat(el.querySelector('.desc')?.innerText)].filter(Boolean).join('. '));
    }
    // a tableau's played cards: name and text
    for (const el of document.querySelectorAll('#tableau .card')) {
      const card = app.db?.get(+el.dataset.id);
      if (!card) continue;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', [cardName(card), flat(el.querySelector('.desc')?.innerText)].filter(Boolean).join('. '));
    }
    // player boards: a group per player; each part read with its tooltip (resources: amount and production; tags; chips)
    for (const pb of document.querySelectorAll(PB)) {
      const name = flat(pb.querySelector('.hd .nm')?.innerText);
      pb.setAttribute('role', 'group');
      pb.setAttribute('aria-label', t('kb.board', { who: name }));
      const hd = pb.querySelector(':scope > .hd');
      if (hd) {
        const bits = [...hd.querySelectorAll('.nm, .badge.first, .corp, .badge')].map((b) => flat(b.getAttribute('title') && !b.classList.contains('corp') && !b.classList.contains('nm') ? `${b.innerText} (${b.getAttribute('title')})` : b.innerText));
        hd.setAttribute('role', 'button');
        hd.setAttribute('aria-label', `${[...new Set(bits.filter(Boolean))].join('. ')}. ${t('kb.openTableau')}`);
      }
      for (const el of pb.querySelectorAll('.res > .rc')) if (el.title) el.setAttribute('aria-label', flat(el.title));
      for (const el of pb.querySelectorAll('.tags > .tg, .foot > .fc, .foot .pile')) {
        if (el.getAttribute('role') === 'button') continue;          // (a chip with a details window: named already)
        const tip = el.getAttribute('title'), n = flat(el.innerText);
        if (tip) el.setAttribute('aria-label', n && !tip.includes(n) ? `${flat(tip)}: ${n}` : flat(tip));
      }
    }
  };

  // one item per row in the Tab order: the current one (or the first)
  const rove = () => {
    for (const row of allRows()) {
      candidates(row).forEach((e) => e.setAttribute('tabindex', '-1'));
      const items = itemsOf(row);
      if (!items.length) continue;
      items[Math.min(last.get(keyOf(row)) ?? 0, items.length - 1)].setAttribute('tabindex', '0');
    }
  };

  const go = (row, i) => {
    const items = itemsOf(row); if (!items.length) return false;
    const k = Math.max(0, Math.min(items.length - 1, i));
    last.set(keyOf(row), k);
    rove();
    items[k].focus();
    items[k].scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    return true;
  };

  // the next row up / down the stack that has something to use
  const step = (row, dir) => {
    const at = STACK.findIndex((s) => document.querySelector(s) === row);
    if (at < 0) return false;
    for (let j = at + dir; j >= 0 && j < STACK.length; j += dir) {
      const r = document.querySelector(STACK[j]);
      if (r && itemsOf(r).length) return go(r, last.get(STACK[j]) ?? 0);
    }
    return false;
  };

  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
    const k = e.key;
    const nav = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Tab'].includes(k) || /^[0-9]$/.test(k);
    if (!nav) return;
    kb = true;
    if (k === 'Tab') return;                               // (the browser's own; the rows are single stops)
    const cur = document.activeElement;
    let row = cur && rowOf(cur);
    if (/^[0-9]$/.test(k)) {
      // the item in that slot of the current row; outside any row: of the hand
      if (!row) row = document.querySelector('#hand');
      const n = k === '0' ? 9 : +k - 1;
      if (row && n < itemsOf(row).length) { e.preventDefault(); go(row, n); }
      return;
    }
    if (!row) return;                                      // (arrows elsewhere: the page's own -- the board pans, a list scrolls)
    const items = itemsOf(row), i = Math.max(0, items.indexOf(cur));
    let done = false;
    if (k === 'ArrowLeft') done = go(row, i - 1);
    else if (k === 'ArrowRight') done = go(row, i + 1);
    else if (k === 'Home') done = go(row, 0);
    else if (k === 'End') done = go(row, items.length - 1);
    else if (k === 'ArrowUp') done = step(row, +1);
    else if (k === 'ArrowDown') done = step(row, -1);
    if (done) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  // a hand card or a player's header (divs) used from the keyboard: Enter / Space act as a click does
  const clickOnEnter = (sel) => (e) => {
    const c = e.target.closest?.(sel);
    if (c && e.target === c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); c.click(); }
  };
  document.querySelector('#hand')?.addEventListener('keydown', clickOnEnter('.card'));
  document.querySelector('#players')?.addEventListener('keydown', clickOnEnter('.pb > .hd'));
  document.querySelector('#tableau')?.addEventListener('keydown', clickOnEnter('.card'));

  // rows are rebuilt on every view: keep the labels, the single Tab stops and, for a keyboard player, the focus
  let focusedKey = null, focusedId = null, focusedIdx = 0;
  const idOf = (e) => e.dataset?.id || e.dataset?.k || e.title || null;
  document.addEventListener('focusin', (e) => {
    if (e.target.id === 'kb-board' || e.target.closest?.('#modal, #zoom')) return;   // (the row to come back to stays the one before)
    const row = rowOf(e.target);
    focusedKey = row ? keyOf(row) : null;
    focusedId = idOf(e.target);
    if (row) { focusedIdx = Math.max(0, itemsOf(row).indexOf(e.target)); last.set(focusedKey, focusedIdx); }
  });
  let queued = false;
  const refresh = () => {
    queued = false;
    label(); rove();
    if (!kb || !focusedKey || openDialog() || placing) return;
    if (document.activeElement && document.activeElement !== document.body && document.contains(document.activeElement)) return;
    // the focused item was rebuilt away: the same card / action again, else the same slot, else the hand
    const row = rowByKey(focusedKey);
    const items = row ? itemsOf(row) : [];
    const same = items.findIndex((e) => idOf(e) === focusedId);
    if (items.length) go(row, same >= 0 ? same : Math.min(focusedIdx, items.length - 1));
    else { const hand = document.querySelector('#hand'); if (hand && itemsOf(hand).length) go(hand, 0); }
  };
  const mo = new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(refresh); } });
  for (const sel of ['#hand', '#turnctl', '#actions', '#players', '#tableau']) { const n = document.querySelector(sel); if (n) mo.observe(n, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'class', 'title'] }); }

  // ---- what is said: a live region (the board's spaces, a dialog's title)
  const say = (() => {
    const r = document.createElement('div');
    r.id = 'kb-say'; r.className = 'sr-only'; r.setAttribute('aria-live', 'polite'); r.setAttribute('role', 'status');
    document.body.appendChild(r);
    return (text) => { r.textContent = ''; requestAnimationFrame(() => { r.textContent = text; }); };
  })();

  // ---- placing a tile: the candidate spaces, from the keyboard (both boards: the 2D map and the globe)
  // While a tile is being placed, an invisible "board" control is a Tab stop and takes the focus: Left / Right go to the
  // previous / next candidate (row by row), Up / Down to the nearest one in the row above / below, Home / End and 1-9 as in a
  // row, Enter or Space place the tile there. Each space is shown as the mouse shows it (the tile over it, its tooltip) and
  // read out: its name, row and column, and what it gives you.
  const bp = document.createElement('div');
  bp.id = 'kb-board'; bp.className = 'sr-only'; bp.tabIndex = -1;
  bp.setAttribute('role', 'application'); bp.setAttribute('aria-roledescription', t('kb.mapRole'));
  document.querySelector('#ui')?.appendChild(bp);
  let placing = false, cands = [], ci = 0, wrapped = null;
  const rc = (s) => app.rowCol?.(s) || [99, s];          // (off-Mars spaces -- Phobos, Ganymede -- after the map's rows)
  const showSpace = (s) => {
    const b = app.board;
    if (!b) return;
    if (b.setHover) b.setHover(s); else { b.hoverSpace = s; b.showGhost?.(s); }
    let text = '';
    try {
      app.hexTip?.(-1, { clientX: 0, clientY: 0 });       // (makes the tooltip box)
      const tip = document.querySelector('#hextip'), at = b.screenOf?.(s) || { x: innerWidth / 2, y: innerHeight / 2 };
      if (tip && app.hexTipShow) { app.hexTipShow(tip, s, at.x, at.y); text = flat(tip.innerText); }
    } catch {}
    const where = t('kb.spaceOf', { i: ci + 1, n: cands.length });
    bp.setAttribute('aria-label', `${text}. ${where}`);
    say(`${text}. ${where}`);
  };
  const placeStart = () => {
    const b = app.board;
    cands = [...(b?.highlighted || [])].sort((x, y) => { const a = rc(x), c = rc(y); return a[0] - c[0] || a[1] - c[1]; });
    if (!cands.length) return placeEnd();
    placing = true; ci = 0;
    bp.tabIndex = 0;
    if (kb) { bp.focus(); say(t('kb.placeStart', { n: cands.length })); setTimeout(() => placing && showSpace(cands[ci]), 350); }
  };
  const placeEnd = () => {
    if (!placing) return;
    placing = false; cands = [];
    bp.tabIndex = -1;
    const tip = document.querySelector('#hextip'); if (tip) tip.style.display = 'none';
    if (document.activeElement === bp) {
      bp.blur();
      // back to the row the placing began from; none (it began outside the rows): the hand, else the action bars
      requestAnimationFrame(() => {
        refresh();
        if (!kb || openDialog() || placing || (document.activeElement && document.activeElement !== document.body)) return;
        const hand = document.querySelector('#hand');
        if (!(hand && go(hand, 0))) step(hand, +1);
      });
    }
  };
  const wrapBoard = () => {
    const b = app.board;
    if (!b || b === wrapped || !b.highlight) return;
    wrapped = b;
    const hl = b.highlight.bind(b), cl = b.clearHighlight.bind(b);
    b.highlight = (...a) => { const r = hl(...a); placeStart(); return r; };
    b.clearHighlight = (...a) => { const r = cl(...a); placeEnd(); return r; };
  };
  wrapBoard();
  setInterval(wrapBoard, 1500);                            // (the board can be replaced: the switch to the 2D map)
  bp.addEventListener('focus', () => { if (placing && cands.length) showSpace(cands[ci]); });
  bp.addEventListener('keydown', (e) => {
    if (!placing || !cands.length) return;
    const k = e.key, n = cands.length;
    const moveTo = (j) => { ci = (j + n) % n; showSpace(cands[ci]); };
    const vert = (dir) => {
      const [r0, c0] = rc(cands[ci]);
      let best = -1, bd = Infinity;
      for (let j = 0; j < n; j++) {
        const [r, c] = rc(cands[j]);
        if (dir * (r - r0) <= 0) continue;
        const d = Math.abs(r - r0) * 100 + Math.abs(c - c0);
        if (d < bd) { bd = d; best = j; }
      }
      if (best >= 0) moveTo(best);
    };
    let done = true;
    if (k === 'ArrowRight') moveTo(ci + 1);
    else if (k === 'ArrowLeft') moveTo(ci - 1);
    else if (k === 'ArrowDown') vert(+1);
    else if (k === 'ArrowUp') vert(-1);
    else if (k === 'Home') moveTo(0);
    else if (k === 'End') moveTo(n - 1);
    else if (/^[0-9]$/.test(k)) { const j = k === '0' ? 9 : +k - 1; if (j < n) moveTo(j); }
    else if (k === 'Enter' || k === ' ') { const s = cands[ci], b = app.board; if (b?.onPick && b.highlighted?.has(s)) b.onPick(s); }
    else done = false;
    if (done) { e.preventDefault(); e.stopPropagation(); }
  });

  // ---- dialogs: the focus goes in when one opens (from the keyboard), Tab stays inside, and comes back when it closes
  const DIALOGS = ['#title', '#gamemenu', '#zoom', '#modal'];   // (top first: a card can be opened over a dialog; the title / game menu over all)
  const PANELS = ['#tableau', '#help', '#log', '#menu', '#feedback'];
  // (a position: fixed element -- the title, the game menu -- has no offsetParent: its own box says it is shown)
  const shown = (el) => el && !el.classList.contains('hidden') && (el.offsetParent !== null || (getComputedStyle(el).position === 'fixed' && el.getClientRects().length > 0));
  const openDialog = () => DIALOGS.map((s) => document.querySelector(s)).find(shown) || null;
  const focusables = (root) => [...root.querySelectorAll('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"]), .card[role="button"]')]
    .filter((e) => !e.disabled && e.offsetParent !== null);
  const opener = new Map();
  const onShow = (el) => {
    opener.set(el, document.activeElement);
    if (DIALOGS.includes('#' + el.id)) { el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); }
    if (!kb) return;
    // a choice's main button first, else the first thing to use (the tableau: its first card)
    setTimeout(() => {
      if (!shown(el)) return;
      const f = focusables(el);
      const first = (el.id === 'tableau' ? f.find((e) => e.classList.contains('card')) : null) || f.find((e) => e.classList.contains('primary')) || f[0];
      first?.focus();
      const title = el.querySelector('h2, h3, .ttl, .title');
      if (title && el.id !== 'tableau') say(flat(title.innerText));
    }, 60);
  };
  const onHide = (el) => {
    const back = opener.get(el); opener.delete(el);
    if (!kb) return;
    if (back && document.contains(back) && back.offsetParent !== null) back.focus();
    else requestAnimationFrame(refresh);
  };
  for (const sel of [...DIALOGS, ...PANELS]) {
    const el = document.querySelector(sel); if (!el) continue;
    let was = shown(el);
    new MutationObserver(() => { const now = shown(el); if (now !== was) { was = now; (now ? onShow : onHide)(el); } })
      .observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
  }
  // Tab and Shift+Tab cycle inside the open dialog
  addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const d = openDialog(); if (!d) return;
    const f = focusables(d); if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    if (i < 0) { e.preventDefault(); f[0].focus(); return; }
    if (e.shiftKey && i === 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  }, true);

  // the first Tab stop: straight to the hand (screen readers list it as a link)
  const skip = document.createElement('a');
  skip.href = '#hand'; skip.className = 'skiplink'; skip.textContent = t('kb.skipHand');
  skip.onclick = (e) => { e.preventDefault(); kb = true; const hand = document.querySelector('#hand'); if (!(hand && go(hand, 0))) step(hand, +1); };
  document.querySelector('#ui')?.prepend(skip);

  // what just happened, read out: the status line (TFMBot's moves, whose turn it is)
  const st = document.querySelector('#status-text');
  if (st) { st.setAttribute('aria-live', 'polite'); st.setAttribute('role', 'status'); }
  document.querySelector('#hand')?.setAttribute('aria-label', t('kb.hand'));
  document.querySelector('#turnctl')?.setAttribute('aria-label', t('kb.actionBars'));

  onLangChange(() => { skip.textContent = t('kb.skipHand'); document.querySelector('#hand')?.setAttribute('aria-label', t('kb.hand')); refresh(); });
  refresh();
}
