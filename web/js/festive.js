// festive.js -- the holiday look (no falling snow in
// front of anything): lights hang under the top bar, the panels carry snow (not the title's buttons),
// TFMBot wears a hat, the trees on greenery tiles are Christmas trees (tile_meshes.js forest, board2d.js greenery; model_kit.js the forest floor).
// Only from 20 December to 1 January (the player's own calendar), off with one switch in the settings, and nothing of it takes a click or lies
// over a card, a panel or a dialog: the snow is behind the whole interface. ?festive=1 / 0: tests.
// The snow is three tiled pictures moved by the compositor alone (no script per frame, no canvas): a slow page drops no frame for it, and it
// stops on Low graphics, for players who ask for less motion, and while the page is hidden (the browser's own rule for CSS animations).
import { t } from './i18n.js';
import { h, esc } from './dom.js';

const KEY = 'festive', Q = typeof location === 'undefined' ? '0' : new URLSearchParams(location.search).get('festive');
const inSeason = (d = new Date()) => (d.getMonth() === 11 && d.getDate() >= 20) || (d.getMonth() === 0 && d.getDate() === 1);
const off = () => { try { return localStorage.getItem(KEY) === '0'; } catch { return false; } };
export const SEASON = Q === '1' || (Q !== '0' && inSeason());
export const FESTIVE = SEASON && (Q === '1' || !off());          // (read once: the 3D trees are built with it)

const uri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
// a tile of flakes, the same every time (no random picture between visits), none cut at an edge
function flakes(size, n, r0, r1, seed, blur) {
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; let c = '';
  for (let i = 0; i < n; i++) {
    const R = r0 + (r1 - r0) * r(), m = R * 2 + 2, x = (m + r() * (size - 2 * m)).toFixed(1), y = (m + r() * (size - 2 * m)).toFixed(1), o = (0.55 + r() * 0.45).toFixed(2);
    if (R > 2.6 && !blur) { const b = (R * 0.42).toFixed(1), e = (R * 0.68).toFixed(1); let p = ''; for (let k = 0; k < 6; k++) p += `<path d="M0 0V-${R.toFixed(1)}M0-${e}l${b}-${(R * 0.26).toFixed(1)}M0-${e}l-${b}-${(R * 0.26).toFixed(1)}" transform="rotate(${k * 60})"/>`;   // a six-armed flake
      c += `<g transform="translate(${x} ${y}) rotate(${(r() * 60).toFixed(0)})" stroke="#fff" stroke-width="${(R * 0.2).toFixed(2)}" stroke-linecap="round" fill="none" opacity="${o}">${p}</g>`; }
    else c += `<circle cx="${x}" cy="${y}" r="${R.toFixed(2)}" opacity="${o}"/>`;
  }
  return uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><g fill="#fff"${blur ? ' filter="url(#b)"' : ''}>${blur ? `<filter id="b"><feGaussianBlur stdDeviation="${blur}"/></filter>` : ''}${c}</g></svg>`);
}
const HAT = '<svg class="fx-hat" viewBox="0 0 64 52" aria-hidden="true"><path d="M8 40C10 20 24 5 40 6c9 .6 15 7 18 17-6-4-10-4-13-2 5 6 8 12 9 19z" fill="#d3222f"/><path d="M8 40C10 20 24 5 40 6 27 12 21 24 20 40z" fill="#a8141f"/><rect x="3" y="36" width="55" height="13" rx="6.5" fill="#fbfdff"/><circle cx="58" cy="25" r="6" fill="#fff"/></svg>';

// the string of lights: a sagging wire and five colours, one picture per colour group so each group can glow on its own
const W = 210, bulbs = ['#ff4d4d', '#ffd34d', '#5be37d', '#5ab4ff', '#ff8ae2'];
const lights = (pick) => { let s = ''; bulbs.forEach((c, i) => { if (!pick(i)) return; const x = 21 + i * 42, u = (x % 105) / 105, y = 2 + 26 * u * (1 - u);
  s += `<g transform="translate(${x} ${(y + 1).toFixed(1)})"><circle cx="0" cy="8" r="9" fill="${c}" opacity=".28"/><rect x="-1.8" y="0" width="3.6" height="3.4" rx="1" fill="#24422c"/><path d="M0 3C3.4 5 4 8 0 13.4-4 8-3.4 5 0 3z" fill="${c}"/><path d="M-1 6c-.6 1.2-.6 2.4-.2 3.4" stroke="#fff" stroke-width=".9" opacity=".8" fill="none"/></g>`; });
  return uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="24" viewBox="0 0 ${W} 24">${s}</svg>`); };
const wire = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="24"><path d="M0 2Q52.5 15 105 2T210 2" transform="scale(1 1)" fill="none" stroke="#1d3a26" stroke-width="1.6"/></svg>`.replace('Q52.5 15 105 2T210 2', 'Q52.5 15 105 2Q157.5 15 210 2'));
// snow lying on an edge: flat below, uneven on top
const cap = uri('<svg xmlns="http://www.w3.org/2000/svg" width="140" height="14" viewBox="0 0 140 14"><path d="M0 4C12 1.5 22 1 35 2.4S58 4.8 70 3.2 95 .8 108 1.8 130 5 140 4V8C136 8 135 10.5 131.500 10.500S127 7.500 122 7.500 116 13 112 13 107.500 8 102 8 95 9.500 90 9.500 84 7 79 7 73 12 69 12 64 7.500 59 7.500 52 9 47 9 41 7 36.500 7 31 13.500 27 13.500 22 8 17 8 11 9.500 7 9.500 3 8 0 8Z" fill="#f4f9ff"/></svg>');

const CSS = `
.fx-snow { position: fixed; inset: 0; overflow: hidden; pointer-events: none; }
.fx-snow i { position: absolute; left: -60px; right: -60px; top: calc(var(--s) * -1); bottom: 0; background: var(--im) 0 0 / var(--s) var(--s); opacity: var(--o); animation: fx-fall var(--d) linear infinite; will-change: transform; }
.fx-snow b { position: absolute; inset: 0; animation: fx-sway var(--w) ease-in-out infinite alternate; }
@keyframes fx-fall { to { transform: translate3d(0, var(--s), 0); } }
@keyframes fx-sway { from { transform: translate3d(-22px, 0, 0); } to { transform: translate3d(22px, 0, 0); } }
.fx-lights { position: absolute; left: 0; right: 0; top: 100%; height: 24px; pointer-events: none; z-index: 1; }
.fx-lights i { position: absolute; inset: 0; background: 0 0 / ${W}px 24px repeat-x; }
.fx-lights i.g1 { animation: fx-glow 2.6s ease-in-out infinite alternate; } .fx-lights i.g2 { animation: fx-glow 2.6s ease-in-out -2.6s infinite alternate; }
@keyframes fx-glow { from { opacity: .62; } to { opacity: 1; } }
#title .fx-lights { position: fixed; top: 0; }
body.festive .pb::after { content: ''; position: absolute; left: 1px; right: 1px; top: -4px; height: 13px; background: ${cap} 0 0 / 140px 13px repeat-x; z-index: 1; pointer-events: none; border-radius: 9px 9px 0 0; }
body.festive .pb:nth-child(even)::after { background-position: -47px 0; }
.fx-hat { position: absolute; pointer-events: none; z-index: 2; }
.pb .nm .fx-hat { width: 1.25em; left: -.62em; top: -.62em; transform: rotate(-16deg); } body.festive .pb .nm.hatted { position: relative; z-index: 2; margin-left: .3em; overflow: visible; }
#title .t-brand h1 .fx-hat { width: .62em; left: -.2em; top: -.34em; transform: rotate(-14deg); } body.festive #title .t-brand h1 { position: relative; display: inline-block; }
body.title-open > .fx-snow { display: none; }   /* (the title has its own; the game's rests under it) */
body.festive-calm .fx-snow, body.festive-calm .fx-lights i { animation: none !important; } body.festive-calm .fx-snow { display: none; }
@media (prefers-reduced-motion: reduce) { .fx-snow { display: none; } .fx-lights i { animation: none !important; opacity: 1 !important; } }
@media (max-width: 820px) { .fx-lights { height: 18px; } .fx-lights i { background-size: ${Math.round(W * 0.75)}px 18px; } }`;

const snow = (k = 1) => { const el = h('div', 'fx-snow'); el.setAttribute('aria-hidden', 'true');
  for (const [s, n, r0, r1, seed, blur, o, d, w] of [[320, 30, 0.9, 1.7, 11, 0, 0.7, 25, 9], [430, 20, 1.8, 3.6, 23, 0, 0.8, 19, 7], [640, 13, 4.2, 7, 41, 0, 0.75, 15, 6]]) {
    const b = h('b'), i = h('i'); b.style.setProperty('--w', `${w}s`); i.style.cssText = `--s:${s}px;--d:${d}s;--o:${(o * k).toFixed(2)};--im:${flakes(s, n, r0, r1, seed, blur)}`; b.appendChild(i); el.appendChild(b); }
  return el; };
const string = () => { const el = h('div', 'fx-lights'); el.setAttribute('aria-hidden', 'true');
  for (const [c, im] of [['', wire], ['g1', lights((i) => i % 2 === 0)], ['g2', lights((i) => i % 2 === 1)]]) { const i = h('i', c); i.style.backgroundImage = im; el.appendChild(i); } return el; };

// the page's own parts, once; calm() = Low graphics: the snow goes, the lights stay still
let slow = false;
// lastingly slow (quality.js relief, title.js): the falling snow goes for the rest of the visit, before any graphics level does. True = it was falling
export function calmFestive() {
  if (!FESTIVE || slow) return false;
  slow = true; const was = !!document.querySelector('.fx-snow') && !document.body.classList.contains('festive-calm'); document.body.classList.add('festive-calm'); return was && !matchMedia('(prefers-reduced-motion: reduce)').matches;
}
export function installFestive({ low = () => false } = {}) {
  if (!FESTIVE || document.body.classList.contains('festive')) return;
  document.body.classList.add('festive');
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  document.querySelector('#top')?.appendChild(string());     // (in front, hanging over the panels)
  const calm = () => document.body.classList.toggle('festive-calm', slow || !!low()); calm(); setInterval(calm, 5000);
}
// TFMBot's hat on its name (hud.js draws the panels again at every change)
export const hatOn = (el) => { if (FESTIVE && el && !el.querySelector('.fx-hat')) { el.classList.add('hatted'); el.insertAdjacentHTML('beforeend', HAT); } };
// the title: snow over its Mars (behind the menu), the lights along the top, the hat on the name
export function festiveTitle(el) {
  if (!FESTIVE || !el) return;
  if (!el.querySelector(':scope > .fx-lights')) el.appendChild(string());
  hatOn(el.querySelector('.t-brand h1'));
}
// the settings row (in season only); the trees and the page are built with it, so a change loads the page again -- the game is saved
export function festiveSetting() {
  if (!SEASON) return null;
  const l = h('label', '', `<input type="checkbox" id="set-festive"> <span data-i18n="menu.festive">${esc(t('menu.festive'))}</span>`), i = l.querySelector('input');
  i.checked = FESTIVE; i.onchange = () => { try { localStorage.setItem(KEY, i.checked ? '1' : '0'); } catch {} const u = new URL(location.href); u.searchParams.delete('festive'); if (u.href !== location.href) location.replace(u.href); else location.reload(); };
  return l;
}
