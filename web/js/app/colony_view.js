// colony_view.js -- [Colonies, /experimental] the big view of one colony tile (#colview): its picture, the whole
// trade track (what every step pays, where the marker is, the steps colonies hold it above), the colony bonus every owner
// gets on each trade, the three colony slots (build bonus, owner), the trade fleet parked there, and the Trade / Build
// buttons when that move is legal now. Opened from the Colonies panel (hud.js renderColonies: the tile's name / track);
// Esc, the ✕, Close or a press on the backdrop close it, and the focus goes back to what opened it.
import { t, tw } from '../i18n.js';
import { h, esc } from '../dom.js';
import { asset } from '../assets.js';
import { artSlug } from '../cards/art/slug.js';
import { PCOL, cresName } from './shared.js';

const MAN = (typeof self !== 'undefined' && self.TFM_ASSETS) || null;
const RI = ['megacredit', 'steel', 'titanium', 'plant', 'power', 'heat'];
const CRI = { 6: 'animal', 8: 'microbe', 10: 'floater', 7: 'wild' };
// the picture's stand-in until web/assets/colonyart/<slug>.webp exists (and behind it while it loads): a lit globe in the
// moon's own colours [lit, shadow]
const GLOBE = {
  Callisto: ['#9aa4b8', '#2b3242'], Ceres: ['#b49a7c', '#3a2c22'], Enceladus: ['#e8f4ff', '#5a7390'], Europa: ['#e9dcc4', '#6b5440'],
  Ganymede: ['#b9b2a2', '#3c3a36'], Io: ['#f2d45a', '#8a4a1c'], Luna: ['#d6d6d6', '#3e3e44'], Miranda: ['#c6ccd2', '#4a525c'],
  Pluto: ['#e8cfb0', '#6e4a3a'], Titan: ['#f0a948', '#6a3a12'], Triton: ['#f2c9c4', '#5d6f86'],
};

// the picture of a colony tile, or null when the build has none (a file not in the asset manifest)
export function colonyArtUrl(name) {
  const p = `colonyart/${artSlug(name)}.webp`;
  if (MAN && !MAN[p]) return null;
  return asset(p);
}

// a benefit [op, res, qty] (colonies.h TFM_CB_*) as an icon + number; prod: drawn in a production frame
function benefitIcon(op, res, qty, cr) {
  const icon = op === 1 || op === 2 ? `res/${RI[res] || 'megacredit'}.png` : op === 3 ? `res/${CRI[cr] || CRI[res] || 'wild'}.png`
    : op === 6 ? 'tiles/ocean.png' : 'res/card.png';
  const n = op === 6 ? '' : op === 5 ? '1' : String(qty);
  return `<span class="cv-ic${op === 1 ? ' prod' : ''}${op === 5 ? ' dd' : ''}"><img src="${asset(icon)}" alt="">${n ? `<b>${esc(n)}</b>` : ''}</span>`;
}

let cur = null;   // the open view: { app, id, opener, sig }

const root = () => document.getElementById('colview');
export const colViewOpen = () => { const el = root(); return !!el && !el.classList.contains('hidden'); };

// (a key while it is open: Esc closes it, Tab stays inside, and no other key reaches the game's shortcuts. Added at import,
// before the app's own listeners (title.js: Esc opens the game menu), so this one runs first)
addEventListener('keydown', (e) => {
  if (!colViewOpen()) return;
  const over = (s) => { const el = document.querySelector(s); return el && !el.classList.contains('hidden'); };
  if (over('#gamemenu') || over('#title')) return;   // (the game menu / title opened over it: theirs)
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeColonyView(); return; }
  if (e.key === 'Tab') {
    const f = [...root().querySelectorAll('button:not(:disabled)')].filter((b) => b.offsetParent !== null);
    if (f.length) {
      const i = f.indexOf(document.activeElement);
      if (i < 0) { e.preventDefault(); f[0].focus(); }
      else if (e.shiftKey && i === 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  }
  e.stopImmediatePropagation();   // (Enter / Space still press the focused button: their default actions are kept)
}, true);

// (a press inside it is its own: not an "outside" press for the phone's Actions drawer behind it, chrome.js -- which would
// close the drawer and swallow the press -- nor for the board)
addEventListener('pointerdown', (e) => { if (colViewOpen() && e.target.closest?.('#colview')) e.stopImmediatePropagation(); }, true);

export function openColonyView(app, id, opener) {
  const tl = app.view?.col?.tiles?.find((x) => x.id === id);
  if (!tl) return;
  let el = root();
  if (!el) { el = h('div', 'hidden'); el.id = 'colview'; document.body.appendChild(el); }
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'cv-h');
  el.onclick = (e) => { if (e.target === el) closeColonyView(); };   // (the dim backdrop)
  cur = { app, id, opener: opener || document.activeElement, sig: '' };
  draw(true);
  el.classList.remove('hidden');
  el.querySelector('.cv-x')?.focus({ preventScroll: true });
}

export function closeColonyView(quiet = false) {
  const el = root();
  if (!el || el.classList.contains('hidden')) return;
  el.classList.add('hidden'); el.innerHTML = '';
  const c = cur; cur = null;
  if (quiet || !c) return;
  // (the panel redraws its rows: the same tile's opener in the new one)
  const back = c.opener && document.contains(c.opener) ? c.opener : document.querySelector(`#cols .cnm[data-col="${c.id}"]`);
  if (back && back.offsetParent !== null) back.focus({ preventScroll: true });
}

// the game moved on while it is open (hud.js renderColonies): drawn again when what it shows changed
export function refreshColonyView() {
  if (!cur || !colViewOpen()) return;
  if (!cur.app.view?.col?.tiles?.some((x) => x.id === cur.id)) { closeColonyView(true); return; }
  draw(false);
}

function draw(first) {
  const { app, id } = cur, el = root(), v = app.view, tl = v.col.tiles.find((x) => x.id === id);
  const ent = app.colEnt || new Map();
  const acts = [['trade:' + id, 'col.trade'], ['bcol:' + id, 'col.build']].filter(([k]) => ent.has(k));
  const names = [...new Set([...tl.owners, tl.visitor].filter((p) => p >= 0))].map((p) => app.pname(p));
  const sig = JSON.stringify([tl, acts.map((a) => a[0]), names, PCOL.slice(0, v.players.length)]);
  if (!first && sig === cur.sig) return;
  cur.sig = sig;
  const focusKey = el.contains(document.activeElement) ? document.activeElement.dataset.cvf : null;
  const crName = cresName({ 6: 'animal', 8: 'microbe', 10: 'floater' }[tl.cr] || 'resource', 2);
  const n = tl.owners.length;

  // the picture (or its stand-in globe), the name, the state and the trade fleet parked there over it
  const fleet = tl.visitor >= 0 ? `<span class="cv-fleet" style="--pc:${PCOL[tl.visitor]}">⛴ ${esc(tw('col.visitor', { who: app.pname(tl.visitor) }, app.isYou(tl.visitor)))}</span>`
    : `<span class="cv-fleet none">⛴ ${esc(t('col.viewNoFleet'))}</span>`;
  const [lit, dark] = GLOBE[tl.name] || ['#b8c0d0', '#323a4a'];
  const art = colonyArtUrl(tl.name);
  const hero = `<div class="cv-hero" style="--g1:${lit};--g2:${dark}"><span class="cv-globe" aria-hidden="true"></span>
    <div class="cv-ttl"><h2 id="cv-h">${esc(tl.name)}</h2><span class="cv-st${tl.active ? ' on' : ''}">${esc(t(tl.active ? 'col.viewActive' : 'col.viewInactive'))}</span>${fleet}</div>
    <button type="button" class="cv-x" data-cvf="x" aria-label="${esc(t('btn.close'))}" title="${esc(t('btn.close'))}">✕</button></div>`;

  // the trade track: a cell a step
  const steps = Array.from({ length: 7 }, (_, k) => {
    const op = tl.tr[0], res = tl.tr[1][k], q = tl.tr[2][k];
    const what = app.colBenefit(op, res, q, tl.cr);
    const own = k < n ? tl.owners[k] : -1;
    const cls = `cv-step${k === tl.track ? ' on' : ''}${own >= 0 ? ' floor' : ''}`;
    const lab = `${t('col.stepN', { n: k })}: ${what}${k === tl.track ? ` (${t('col.viewNow')})` : ''}${own >= 0 ? `. ${tw('col.viewHeld', { who: app.pname(own) }, app.isYou(own))}` : ''}`;
    return `<li class="${cls}" title="${esc(lab)}" aria-label="${esc(lab)}"><span class="cv-k">${k}</span>${benefitIcon(op, res, q, tl.cr)}
      ${own >= 0 ? `<i class="cv-cube" style="background:${PCOL[own]}"></i>` : ''}${k === tl.track ? `<span class="cv-mk">▲ ${esc(t('col.viewNow'))}</span>` : ''}</li>`;
  }).join('');
  const prodLeg = tl.tr[0] === 1 ? `<span><i class="lg prod"></i>${esc(t('col.viewLegendProd'))}</span>` : '';
  const track = `<section class="cv-sec"><h3>${esc(t('col.viewTrack'))}</h3>
    <div class="cv-sub">${esc(t('col.viewTrackSub'))}</div>
    <ol class="cv-steps">${steps}</ol>
    <div class="cv-leg"><span><i class="lg on"></i>${esc(t('col.viewLegendNow'))}</span><span><i class="lg cube"></i>${esc(t('col.viewLegendFloor'))}</span>${prodLeg}</div></section>`;

  // the colony bonus, and the three slots
  const cbw = app.colBenefit(tl.cb[0], tl.cb[1], tl.cb[2], tl.cr);
  const bonus = `<section class="cv-sec cv-bonus"><h3>${esc(t('col.viewBonus'))}</h3>
    <div class="cv-big">${benefitIcon(tl.cb[0], tl.cb[1], tl.cb[2], tl.cr)}<span>${esc(cbw)}</span></div>
    <div class="cv-sub">${esc(t('col.viewBonusSub'))}</div></section>`;
  const slots = Array.from({ length: 3 }, (_, k) => {
    const what = app.colBenefit(tl.b[0], tl.b[1], tl.b[2 + k], tl.cr), o = k < n ? tl.owners[k] : -1;
    const who = o >= 0 ? `<span class="cv-own" style="--pc:${PCOL[o]}"><i></i>${esc(app.pname(o))}</span>`
      : `<span class="cv-free">${esc(t(k === n && tl.active ? 'col.viewNext' : 'col.viewEmpty'))}</span>`;
    return `<li class="cv-slot${o >= 0 ? ' taken' : ''}${k === n && tl.active ? ' next' : ''}" style="${o >= 0 ? `--pc:${PCOL[o]}` : ''}">
      <span class="cv-k">${esc(t('col.viewSlotN', { n: k + 1 }))}</span>${benefitIcon(tl.b[0], tl.b[1], tl.b[2 + k], tl.cr)}<span class="cv-what">${esc(what)}</span>${who}</li>`;
  }).join('');
  const slotSec = `<section class="cv-sec cv-slots"><h3>${esc(t('col.viewSlots'))}</h3><ol>${slots}</ol>
    <div class="cv-sub">${esc(t('col.viewSlotsSub'))}</div></section>`;

  const off = tl.active ? '' : `<div class="cv-off">${esc(t('col.inactive', { res: crName }))}</div>`;
  const foot = `<div class="cv-foot">${acts.map(([k, l]) => `<button type="button" class="primary" data-k="${esc(k)}" data-cvf="${esc(k)}" title="${esc(t(l + 'Title', { col: tl.name }))}">${esc(t(l))}</button>`).join('')}
    <button type="button" class="ghost cv-close" data-cvf="close">${esc(t('btn.close'))}</button></div>`;

  el.innerHTML = `<div class="cv-box${tl.active ? '' : ' off'}">${hero}<div class="cv-body">${off}${track}<div class="cv-two">${bonus}${slotSec}</div>${foot}</div></div>`;

  // the picture, over the globe once it is there (none in the build, or a failed load: the globe stays)
  if (art) {
    const im = new Image(); im.alt = ''; im.decoding = 'async'; im.className = 'cv-art';
    const hero = el.querySelector('.cv-hero');
    im.onload = () => { if (im.naturalWidth) { im.classList.add('in'); hero.classList.add('art'); } };
    im.onerror = () => im.remove();
    im.src = art;
    hero.querySelector('.cv-globe').after(im);
    if (im.complete && im.naturalWidth) im.onload();   // (already in the browser's memory cache: no fade)
  }
  el.querySelector('.cv-x').onclick = () => closeColonyView();
  el.querySelector('.cv-close').onclick = () => closeColonyView();
  for (const b of el.querySelectorAll('.cv-foot [data-k]')) {
    b.onclick = () => { const k = b.dataset.k; closeColonyView(true); app.audio?.tick(); app.startFlow(k); };
  }
  if (focusKey) (el.querySelector(`[data-cvf="${focusKey}"]`) || el.querySelector('.cv-x')).focus({ preventScroll: true });
}
