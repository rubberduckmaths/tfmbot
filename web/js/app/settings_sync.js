// settings_sync.js -- a signed-in player's settings live on the account; localStorage is this
// browser's copy of them.
//  * the account wins: at each page load (and on signing in) the account's settings are written into localStorage and the
//    ones the page already shows are applied through their own Settings controls (as if picked there)
//  * a setting this browser has that the account does not yet hold goes up to it (a new account, or one made before this:
//    the browser's explicit choices come across; sign-up also sends them, for a link confirmed elsewhere)
//  * while signed in, every change to one of these keys (whichever code makes it) goes up too, coalesced
// Graphics quality and the frame cap ('gfx', 'gfxAuto', 'fps') stay per browser: they fit the device, not the player.
// Signed out, nothing here does anything: localStorage alone, as before.
export const SYNCED = ['sims2', 'autoConfirm', 'confirm1', 'confirmPass', 'boardView', 'tileset', 'cardSize', 'fontSize', 'panels',
  'odds', 'cardArt', 'animSpeed', 'musicOn', 'musicVol', 'sfxVol', 'lang', 'map', 'players', 'modes', 'replaySpeed', 'tableauView', 'actsHidden'];
const SET = new Set(SYNCED);

// the Settings controls that apply a key live (value -> the control's state, then its own change/input handler runs).
// 'boardView' rebuilds the page: it takes effect at the next load. The rest are read when next used.
const CONTROLS = {
  sims2: ['#set-sims', 'value', 'change'], tileset: ['#set-tiles', 'value', 'change'], cardSize: ['#set-cards', 'value', 'change'],
  fontSize: ['#set-font', 'value', 'change'], panels: ['#set-panels', 'value', 'change'], animSpeed: ['#set-anim', 'value', 'change'],
  lang: ['#set-lang', 'value', 'change'], musicVol: ['#set-music', 'value', 'input'], sfxVol: ['#set-sfx', 'value', 'input'],
  autoConfirm: ['#set-autoconf', (v) => v === '1', 'change'], confirm1: ['#set-confirm1', (v) => v !== '0', 'change'],
  confirmPass: ['#set-confirmpass', (v) => v === '1', 'change'], odds: ['#set-odds', (v) => v === '1', 'change'],
  cardArt: ['#set-cardart', (v) => v === '1', 'change'],
};

let csrf = null, applying = false, timer = 0;
const pend = { set: {}, del: new Set() };
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
// the keys changed here and not yet on the account, kept across a reload (a change made just before leaving must not be undone
// by the next page's account copy): ['key', ...]
const PEND = 'tfmweb.setPend';
const pendKeys = () => { try { const a = JSON.parse(lsGet(PEND) || '[]'); return Array.isArray(a) ? a.filter((k) => SET.has(k)) : []; } catch { return []; } };
let rawSet = null, rawRm = null;   // (the unhooked writers: the pending list is not a setting)
const savePend = (keys) => { try { if (keys.length) rawSet.call(localStorage, PEND, JSON.stringify(keys)); else rawRm.call(localStorage, PEND); } catch {} };
export const localSettings = () => { const o = {}; for (const k of SYNCED) { const v = lsGet(k); if (v != null) o[k] = v; } return o; };

async function post(body) {
  try {
    const r = await fetch('api/account/settings', { method: 'POST', credentials: 'same-origin', keepalive: true, headers: { 'content-type': 'application/json', 'x-csrf': csrf }, body: JSON.stringify(body) });
    return r.ok;
  } catch { return false; }
}
async function flush() {
  timer = 0;
  if (!csrf) return;
  const set = pend.set, del = [...pend.del], keys = [...Object.keys(set), ...del];
  pend.set = {}; pend.del = new Set();
  if (!keys.length) return;
  if (await post({ set, del })) { const left = pendKeys().filter((k) => !keys.includes(k) || k in pend.set || pend.del.has(k)); savePend(left); }
}
function queue(k, v) {
  if (!csrf || applying || !SET.has(k)) return;
  if (v == null) { pend.del.add(k); delete pend.set[k]; } else { pend.set[k] = String(v); pend.del.delete(k); }
  const pk = pendKeys(); if (!pk.includes(k)) savePend([...pk, k]);
  clearTimeout(timer); timer = setTimeout(flush, 1500);   // (a dragged volume slider: one request)
}
addEventListener('pagehide', () => { if (timer) { clearTimeout(timer); flush(); } });

// every write to a synced key, whichever module makes it. On /experimental `localStorage` is index.html's plain wrapper object
// (its keys prefixed: the main site shares the origin), hooked in place; a real Storage is hooked on its prototype (assigning
// localStorage.setItem there would store an item called "setItem")
try {
  const real = typeof Storage !== 'undefined' && localStorage instanceof Storage, P = real ? Storage.prototype : localStorage;
  const set0 = P.setItem, rm0 = P.removeItem;
  rawSet = set0; rawRm = rm0;
  P.setItem = function (k, v) { set0.call(this, k, v); if (!real || this === localStorage) queue(String(k), String(v)); };
  P.removeItem = function (k) { rm0.call(this, k); if (!real || this === localStorage) queue(String(k), null); };
} catch { /* no storage: nothing to sync */ }

function apply(k, v) {
  const c = CONTROLS[k], el = c && document.querySelector(c[0]);
  if (!el) return;
  if (typeof c[1] === 'function') { const on = c[1](v); if (el.checked === on) return; el.checked = on; }
  else { if (el.value === v) return; el.value = v; if (el.value !== v) return; }   // (an option this page does not offer: left)
  el.dispatchEvent(new Event(c[2]));
}

// who is signed in, then the account's settings in, this browser's extra ones up. me: an /api/account/me answer already in hand
export async function syncSettings(me) {
  try { me ||= await (await fetch('api/account/me', { credentials: 'same-origin' })).json(); } catch { return; }
  if (!me?.user) { csrf = null; savePend([]); return; }   // (signed out: nothing waits for an account)
  csrf = me.csrf || null;
  const acct = me.settings && typeof me.settings === 'object' ? me.settings : {}, local = localSettings(), up = {}, del = [];
  const mine = new Set(pendKeys());   // (changed here, not yet sent: this browser's value wins for these)
  for (const [k, v] of Object.entries(local)) if (!(k in acct) || (mine.has(k) && acct[k] !== v)) up[k] = v;
  for (const k of mine) if (!(k in local) && k in acct) del.push(k);
  applying = true;
  try {
    for (const k of SYNCED) {
      const v = acct[k];
      if (typeof v !== 'string' || v === local[k] || mine.has(k)) continue;
      try { localStorage.setItem(k, v); } catch {}
      try { apply(k, v); } catch {}
    }
  } finally { applying = false; }
  if ((Object.keys(up).length || del.length) && csrf) { if (await post({ set: up, del })) savePend([]); }
  else if (mine.size) savePend([]);
}
