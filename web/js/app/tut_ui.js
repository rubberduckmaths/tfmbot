// tut_ui.js -- the tutorial's overlay (tutorial.js drives it): a pointer bubble anchored to a live UI element or a
// board hex, a ring around that element, and a centred slide card for the intro. The bubble re-finds its target every
// frame (the HUD re-renders its panels on every view, a phone moves the trackers beside Mars, dialogs redraw), so it
// follows the element wherever it is and whatever replaced it; it sits on the side with room, never over the target.
import { $, h, esc } from '../dom.js';
import { t } from '../i18n.js';

const MARGIN = 10, GAP = 14;
const coarse = () => matchMedia('(pointer: coarse)').matches;
const phone = () => innerWidth <= 640;

// a note's target -> a DOMRect (null: none / not on screen)
//   'selector' | Element | () => Element | DOMRect | {x,y,w,h} | { hex: space } | [targets] (the union)
export function rectOf(target, app) {
  if (target == null) return null;
  if (target.any) { for (const x of target.any) { const r = rectOf(x, app); if (r) return r; } return null; }   // the first that is on screen
  if (Array.isArray(target)) {
    const rs = target.map((x) => rectOf(x, app)).filter(Boolean);
    if (!rs.length) return null;
    const l = Math.min(...rs.map((r) => r.left)), tp = Math.min(...rs.map((r) => r.top));
    const r = Math.max(...rs.map((x) => x.right)), b = Math.max(...rs.map((x) => x.bottom));
    return new DOMRect(l, tp, r - l, b - tp);
  }
  if (typeof target === 'function') return rectOf(target(), app);
  if (typeof target === 'string') return rectOf(document.querySelector(target), app);
  if (target instanceof Element) {
    if (!target.isConnected) return null;
    const st = getComputedStyle(target);
    if (st.display === 'none' || st.visibility === 'hidden') return null;
    const r = target.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return null;
    if (r.bottom < 4 || r.top > innerHeight - 4 || r.right < 4 || r.left > innerWidth - 4) return null;   // (a closed drawer, off screen)
    if (+st.opacity === 0) return null;
    // clipped by a scrolling ancestor (a card scrolled out of the setup dialog): only the visible part counts
    let vis = r;
    for (let p = target.parentElement; p && p !== document.body; p = p.parentElement) {
      const ps = getComputedStyle(p);
      if (!/(auto|scroll|hidden)/.test(ps.overflow + ps.overflowY + ps.overflowX)) continue;
      const pr = p.getBoundingClientRect();
      const l = Math.max(vis.left, pr.left), tp = Math.max(vis.top, pr.top), rr = Math.min(vis.right, pr.right), b = Math.min(vis.bottom, pr.bottom);
      if (rr - l < 2 || b - tp < 2) return null;
      vis = new DOMRect(l, tp, rr - l, b - tp);
    }
    return vis;
  }
  if (target instanceof DOMRect) return target;
  if (target.hex != null) {
    const b = app?.board, p = b?.screenOf?.(target.hex);
    if (!p || !isFinite(p.x)) return null;
    // the globe: a hex on the far side projects onto the screen too -- it only counts while it faces the camera
    if (b.camera && b.cells?.[target.hex]?.center) {
      const c = b.cells[target.hex].center, cam = b.camera.position;
      const len = Math.hypot(c.x, c.y, c.z) * Math.hypot(cam.x, cam.y, cam.z) || 1;
      if ((c.x * cam.x + c.y * cam.y + c.z * cam.z) / len < 0.25) return null;
    }
    if (p.x < 0 || p.y < 0 || p.x > innerWidth || p.y > innerHeight) return null;
    const s = target.r || 22;
    return new DOMRect(p.x - s, p.y - s, 2 * s, 2 * s);
  }
  if (target.x != null && target.w != null) return new DOMRect(target.x, target.y, target.w, target.h);
  return null;
}

// the first element a target names (for "is it inside the dialog?"); null for a hex or a rectangle
function elOf(target) {
  if (target == null) return null;
  if (target.any) { for (const x of target.any) { const e = elOf(x); if (e && rectOf(e)) return e; } return null; }
  if (Array.isArray(target)) return elOf(target[0]);
  if (typeof target === 'function') return elOf(target());
  if (typeof target === 'string') return document.querySelector(target);
  return target instanceof Element ? target : null;
}

export class TutUI {
  constructor(app) {
    this.app = app;
    this.layer = h('div', 'tut-layer off'); this.layer.id = 'tut';
    this.shade = this.layer.appendChild(h('div', 'tut-shade'));
    this.ring = this.layer.appendChild(h('div', 'tut-ring'));
    this.bub = this.layer.appendChild(h('div', 'tut-bub'));
    this.bub.setAttribute('role', 'dialog');
    this.bub.setAttribute('aria-live', 'polite');   // (screen readers read each new tip)
    this.arrow = this.layer.appendChild(h('div', 'tut-arrow'));   // (beside the bubble, not in it: the bubble may scroll)
    document.body.appendChild(this.layer);
    this.note = null;
    this.raf = 0;
    this.last = '';
    // keys while a bubble is up: Enter / -> next, <- back, Esc hides it (caught before the game's own keys)
    addEventListener('keydown', (e) => {
      if (!this.note || this.layer.classList.contains('off') || this.away) return;
      if (e.target.closest?.('input, textarea, select')) return;
      // (keys go to the tip only while nothing else has the focus -- a focused game button keeps its Enter)
      const ae = document.activeElement;
      if (ae && ae !== document.body && !this.bub.contains(ae)) return;
      const k = e.key;
      if ((k === 'Enter' || k === 'ArrowRight') && this.btnNext && !this.btnNext.disabled && !this.btnNext.hidden) { e.preventDefault(); e.stopImmediatePropagation(); this.btnNext.click(); }
      else if (k === 'ArrowLeft' && this.btnBack) { e.preventDefault(); e.stopImmediatePropagation(); this.btnBack.click(); }
      else if (k === 'Escape' && this.note.esc !== false) { e.stopImmediatePropagation(); this.onEsc?.(); }
    }, true);
    addEventListener('resize', () => this.place(true));
  }

  // note: { title, body (HTML), label, target, place, dim, wide, next, back, actions:[{label, fn, cls}], wait, waitText,
  //         skip: {label, fn}, end: {label, fn}, cls, pad }
  show(note, handlers = {}) {
    this.note = note; this.handlers = handlers;
    const b = this.bub;
    b.className = 'tut-bub' + (note.cls ? ' ' + note.cls : '') + (note.target == null ? ' slide' : '') + (note.wide ? ' wide' : '');
    b.innerHTML = '';
    if (note.label) b.appendChild(h('div', 'tut-label', esc(note.label)));
    if (note.title) b.appendChild(h('div', 'tut-title', note.title));
    if (note.body) b.appendChild(h('div', 'tut-body', note.body));
    if (note.extra) { const x = note.extra(); if (x) b.appendChild(x); }
    const foot = b.appendChild(h('div', 'tut-foot'));
    const left = foot.appendChild(h('div', 'tut-fl')), right = foot.appendChild(h('div', 'tut-fr'));
    this.btnBack = null; this.btnNext = null;
    if (note.skip) { const s = h('button', 'tut-link', esc(note.skip.label)); s.onclick = () => note.skip.fn(); left.appendChild(s); }
    if (note.end) { const s = h('button', 'tut-link', esc(note.end.label)); s.onclick = () => note.end.fn(); left.appendChild(s); }
    for (const a of note.actions || []) { const x = h('button', a.cls || 'ghost', a.label); x.onclick = () => a.fn(x, handlers); right.appendChild(x); }
    if (handlers.back) { const bk = h('button', 'ghost tut-back', '‹'); bk.title = t('tut.ui.back'); bk.setAttribute('aria-label', t('tut.ui.back')); bk.onclick = () => handlers.back(); right.appendChild(bk); this.btnBack = bk; }
    if (note.wait) {
      const w = h('span', 'tut-wait', esc(note.waitText || t('tut.ui.yourMove')));
      right.appendChild(w);
    }
    if (handlers.next && !note.noNext) {
      const nx = h('button', 'primary tut-next', esc(note.next || t('tut.ui.next')));
      nx.onclick = () => handlers.next();
      if (note.wait && note.waitHidesNext) nx.hidden = true;
      right.appendChild(nx); this.btnNext = nx;
    }
    this.shade.classList.toggle('on', !!note.dim);
    this.layer.classList.remove('off');
    b.classList.remove('in'); void b.offsetWidth; b.classList.add('in');
    this.last = '';
    this.place(true);
    cancelAnimationFrame(this.raf);
    const loop = () => { this.place(); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  }

  hide() {
    this.note = null;
    this.away = false; this.layer.style.visibility = '';
    cancelAnimationFrame(this.raf); this.raf = 0;
    this.layer.classList.add('off');
    this.shade.classList.remove('on');
    this.ring.style.display = 'none';
  }
  // the whole overlay out of the way for a moment (a dialog the bubble would cover), and back
  setVisible(on) { this.layer.classList.toggle('off', !on || !this.note); }

  place(force) {
    const n = this.note;
    if (!n) return;
    // a dialog or a zoomed card the tip is not about has the player's attention: the tip steps aside until it closes
    if (n.target != null) {
      const el = elOf(n.target), zoom = !$('#zoom')?.classList.contains('hidden'), m = $('#modal');
      const dialog = m && !m.classList.contains('hidden') && !m.classList.contains('peek');
      // (a target not on the page yet -- the score table being built -- is not "elsewhere"; a board hex always is)
      const known = el || n.target.hex != null;
      const away = known && ((zoom && !el?.closest('#zoom')) || (dialog && !el?.closest('#modal') && !n.overDialog));
      if (away !== !!this.away) { this.away = away; this.layer.style.visibility = away ? 'hidden' : ''; force = true; }
      if (away) return;
    } else if (this.away) { this.away = false; this.layer.style.visibility = ''; }
    const vw = innerWidth, vh = innerHeight;
    const tr = n.target != null ? rectOf(n.target, this.app) : null;
    // avoid: a larger area the bubble must not cover either (the whole card, when the pointer is at its cost)
    const av = tr && n.avoid ? rectOf(n.avoid, this.app) : null;
    const box = av ? new DOMRect(Math.min(tr.left, av.left), Math.min(tr.top, av.top), Math.max(tr.right, av.right) - Math.min(tr.left, av.left), Math.max(tr.bottom, av.bottom) - Math.min(tr.top, av.top)) : tr;
    const key = tr ? `${tr.left | 0},${tr.top | 0},${tr.width | 0},${tr.height | 0},${box.left | 0},${box.bottom | 0},${vw},${vh}` : `none,${vw},${vh}`;
    if (!force && key === this.last) return;
    this.last = key;
    const b = this.bub, ring = this.ring, ar = this.arrow;
    // width: a slide is wider; phones use the screen's width
    // (a phone held sideways is short: a wider, shorter bubble)
    // (big screens: a bigger bubble, as the cards in dialogs get bigger there -- app.css @media 1700 / 2400)
    const k = vw >= 2400 && vh >= 1300 ? 1.3 : vw >= 1700 && vh >= 950 ? 1.15 : 1;
    const w = phone() ? vw - 2 * MARGIN : Math.min((n.target == null || n.wide || vh < 500 ? 520 : 380) * k, vw - 2 * MARGIN);
    b.style.width = w + 'px';
    const bh = b.offsetHeight;
    if (!tr) {
      ring.style.display = 'none';
      ar.style.display = 'none';
      // no target (a slide, or the target is off screen): centred -- or low, so the planet stays in view
      const top = n.place === 'low' ? vh - bh - Math.max(MARGIN, vh * 0.06) : n.place === 'high' ? Math.max(MARGIN, vh * 0.08) : (vh - bh) / 2;
      b.style.left = Math.round((vw - w) / 2) + 'px';
      b.style.top = Math.round(Math.max(MARGIN, top)) + 'px';
      return;
    }
    const pad = n.pad ?? 6;
    ring.style.display = n.noRing ? 'none' : 'block';
    ring.style.left = (tr.left - pad) + 'px'; ring.style.top = (tr.top - pad) + 'px';
    ring.style.width = (tr.width + 2 * pad) + 'px'; ring.style.height = (tr.height + 2 * pad) + 'px';
    ring.classList.toggle('round', !!n.round);
    // room on each side of the target
    const room = { bottom: vh - box.bottom - GAP - MARGIN, top: box.top - GAP - MARGIN, right: vw - box.right - GAP - MARGIN, left: box.left - GAP - MARGIN };
    const fits = (s) => (s === 'top' || s === 'bottom' ? room[s] >= bh : room[s] >= w && bh <= vh - 2 * MARGIN);
    const pref = n.place && n.place !== 'auto' ? [n.place] : [];
    const order = [...pref, ...(phone() ? ['bottom', 'top', 'right', 'left'] : ['bottom', 'top', 'right', 'left']).sort((a, c) => {
      // a vertical side when the target is wide, a horizontal one when it is tall
      const sa = (a === 'top' || a === 'bottom' ? room[a] - bh : room[a] - w), sc = (c === 'top' || c === 'bottom' ? room[c] - bh : room[c] - w);
      return sc - sa;
    })];
    let side = order.find(fits);
    let x, y;
    const cx = tr.left + tr.width / 2, cy = tr.top + tr.height / 2;
    if (!side) {
      // nowhere it fits whole (a target that fills the screen): over it, at the screen edge farthest from its centre
      side = cy > vh / 2 ? 'inside-top' : 'inside-bottom';
    }
    if (side === 'bottom' || side === 'top') {
      x = Math.min(Math.max(MARGIN, cx - w / 2), vw - w - MARGIN);
      y = side === 'bottom' ? box.bottom + GAP : box.top - GAP - bh;
    } else if (side === 'right' || side === 'left') {
      x = side === 'right' ? box.right + GAP : box.left - GAP - w;
      y = Math.min(Math.max(MARGIN, cy - bh / 2), vh - bh - MARGIN);
    } else {
      x = Math.min(Math.max(MARGIN, cx - w / 2), vw - w - MARGIN);
      y = side === 'inside-top' ? MARGIN + 4 : vh - bh - MARGIN - 4;
    }
    y = Math.min(Math.max(MARGIN, y), vh - bh - MARGIN);
    b.style.left = Math.round(x) + 'px'; b.style.top = Math.round(y) + 'px';
    // the arrow: on the bubble's edge facing the target, pointing at the target's centre
    ar.style.display = side.startsWith('inside') ? 'none' : 'block';
    ar.className = 'tut-arrow ' + side;
    if (side === 'bottom' || side === 'top') { ar.style.left = (x + Math.min(Math.max(16, cx - x), w - 16) - 7) + 'px'; ar.style.top = (side === 'bottom' ? y - 7 : y + bh - 7) + 'px'; }
    else if (side === 'left' || side === 'right') { ar.style.top = (y + Math.min(Math.max(16, cy - y), bh - 16) - 7) + 'px'; ar.style.left = (side === 'right' ? x - 7 : x + w - 7) + 'px'; }
  }
}
