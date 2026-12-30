// card_art.js -- the picture of a card, in the empty lower part of the card body. Only where there is room
// (dialogs, reveal trays: CSS shows the slot there, and a container query hides it when the rules text leaves too
// little space); never in the resting hand or the tableau.
//
// The pictures are static files, web/assets/cardart/<slug>.webp (720x360, one per card, by its English name):
// served like every asset at a content-hashed, immutable URL (assets.js), so the CDN and the browser keep them.
// None is part of the game's load: a card's picture is fetched when the card is drawn somewhere its slot is
// displayed (an open dialog or tray: all of its cards at once), or else the first time the slot comes on screen
// (IntersectionObserver), and fades in when it has arrived. They are painted ahead of time by tools/render_card_art.mjs (card_paint.js +
// art/: tool only, not in the bundle).
//
// The picture is an <img> put straight into the slot (not a CSS background, and not a detached Image first): the
// browser itself fetches it, and the slot turns on at its load event. Nothing waits on img.decode() -- on iOS Safari
// that promise sometimes never settles for an image outside the page, which left slots empty for good (
// "may or may not show art ... looks like it gives up"). A dialog draws all its cards again on every pick: a card
// whose picture has loaded once gets it before it is inserted (sync decode, no fade); one still on its way simply
// gets a new <img> of the same URL (one request: the browser shares it). A failed load is tried again, for as long
// as the slot is on the page.
//
// The 3D quality level does not touch them (none on a desktop whose board had stepped down to Low --
// they are still pictures, nothing for the 3D board's frame time).
import { asset } from '../assets.js';
import { artSlug } from './art/slug.js';

const MAN = (typeof self !== 'undefined' && self.TFM_ASSETS) || null;
const AHEAD = 8, BEHIND = 4;                // pictures fetched around one that came on screen (same dialog / tray)
const RETRY_MS = [1000, 3000, 8000, 20000]; // waits before a failed load is tried again (the last one repeats)
const loaded = new Set();                   // picture URLs that have loaded once (the browser holds the file)
let io = null;
function put(slot) {
  if (slot._want) return;
  slot._want = true;
  const url = slot._art, box = slot.firstElementChild, im = document.createElement('img');
  // decoding sync, always: with the default, iOS Safari decodes a picture scrolled into view after it has painted
  // the card and does not always paint again (no pictures after a scroll, a nudge brings them back)
  im.alt = ''; im.draggable = false; im.decoding = 'sync';
  if (loaded.has(url)) { im.src = url; box.replaceChildren(im); slot.classList.add('on'); return; }
  let fails = 0;
  im.onload = () => { loaded.add(url); slot.classList.add('on'); };
  im.onerror = () => {
    if (!slot.isConnected) { slot._want = false; return; }          // (a card drawn again starts over on its new slot)
    setTimeout(() => { if (slot.isConnected) im.src = url + (url.includes('?') ? '&' : '?') + 'r=' + fails; else slot._want = false; }, RETRY_MS[Math.min(fails++, RETRY_MS.length - 1)]);
  };
  im.src = url;
  box.replaceChildren(im);
  if (im.complete && im.naturalWidth) im.onload();                  // (already in the browser's memory cache)
}
// a slot came on screen: its picture, and those of the shown slots around it (document order: the rows below, and a
// few above), so they are there when scrolled to.
function seen(slot) {
  io.unobserve(slot);
  put(slot);
  const all = [...(slot.closest('#modal, .rvs') || document).querySelectorAll('.card .art')], at = all.indexOf(slot);
  const near = (from, step, max) => {
    for (let k = from, n = 0; k >= 0 && k < all.length && n < max; k += step) {
      const s = all[k];
      if (!s._art || s._want || !s.offsetParent) continue;   // (offsetParent: none where the slot is not displayed)
      put(s); n++;
    }
  };
  near(at + 1, 1, AHEAD); near(at - 1, -1, BEHIND);
}
// Settings > Card pictures (off by default -- the pictures made the cards look cluttered; text and icons only).
// The choice is the class card-art on <html> (app.css shows the picture slot only under it); while off nothing is fetched
export const cardArtOn = () => document.documentElement.classList.contains('card-art');
export function setCardArt(on) { document.documentElement.classList.toggle('card-art', !!on); try { localStorage.setItem('cardArt', on ? '1' : '0'); } catch {} }
try { document.documentElement.classList.toggle('card-art', localStorage.getItem('cardArt') === '1'); } catch {}
export function watchArt(slot, card) {
  if (!cardArtOn()) return;
  if (!slot) return;
  const path = `cardart/${artSlug(card.name)}.webp`;
  if (MAN && !MAN[path]) return;            // no picture of this card in the build
  slot._art = asset(path);
  if (loaded.has(slot._art)) return put(slot);                     // (before the card is on the page: shown with it, no fade)
  if (typeof IntersectionObserver === 'undefined') return put(slot);
  io ||= new IntersectionObserver((ents) => { for (const e of ents) if (e.isIntersecting && e.target._art) seen(e.target); });
  io.observe(slot);
  fresh.push(slot);
  // (after layout: the next frame, or a plain timer where frames are held back -- a page the browser treats as hidden or
  // busy runs no animation frames and no observer callbacks, and the pictures must not wait on either)
  if (fresh.length === 1) { requestAnimationFrame(() => setTimeout(openNow, 0)); setTimeout(openNow, 120); }
}
// the cards just drawn, once they are on the page: where the slot is displayed at all (an open dialog, a reveal
// tray -- not the hand or the tableau, whose slots CSS hides), its picture is fetched now, without waiting for
// the observer or a scroll: a dialog's pictures are all there by the time it is scrolled.
const fresh = [];
function openNow() {
  for (const s of fresh.splice(0)) if (s.isConnected && s.offsetParent && !s._want) { io?.unobserve(s); put(s); }
}
