// start.js -- /experimental's start page (now drawn by title.js, the full-screen title): one screen with the big choices (Play TFMBot with the last
// options, a custom game, the tutorial, multiplayer, account & stats) and the custom-game form. Single player needs no
// account. The form's expansions come from ONE table (EXPANSIONS): a new expansion is one entry there plus its strings.
// The main site keeps its map chooser (chrome.js mapChooser); this replaces it on /experimental only.
import { t } from '../i18n.js';
import { $, h, esc } from '../dom.js';
import { D } from '../protocol.js';
import { MAPS } from './content.js';
import { MODES_KEY, NPLAYERS_KEY, modesPref, nPlayersPref } from './shared.js';
import { asset } from '../assets.js';
import { SIMS_DEFAULT, SIMS_KEY, SIMS_OPTIONS, simsOf } from '../sims.js';

// The expansions and optional rules a game can be dealt with. One entry each:
//   id       the entry's own name (strings: start.x.<id>, start.x.<id>Desc, start.x.<id>Why)
//   pref     the key in the remembered modes (shared.js modesPref / MODES_KEY) -- the worker reads these
//   invert   the pref means the opposite (nopre: "no preludes"; the box reads "Prelude")
//   maxPlayers   greyed (with the Why line) above this many players
//   soon     not playable yet: shown greyed as "coming later" (the engine has no such option today)
//   needs    only with that other entry ticked: greyed (with the Why line) without it
//   single   single player only (the multiplayer table form leaves it out)
export const EXPANSIONS = [
  { id: 'prelude', pref: 'nopre', invert: true },
  { id: 'colonies', pref: 'colonies' },   // (2-5 players)
  { id: 'venus', pref: 'venus' },         // (Venus Next on /experimental; with or without Colonies)
  { id: 'turmoil', pref: 'turmoil' },     // (Venus, Turmoil and Colonies in any combination)
];
// optional rules (the same shape; never "soon")
export const RULES = [
  { id: 'beginner', pref: 'beginner' },
  { id: 'noprecorp', pref: 'noprecorp' },
  // Venus Next's World Government Terraforming step: ticked = played (the default); unticked = the rulebook's
  // longer game (modes.nowgt -> the worker's tw_set_venus(2)). TFMBot has not trained without the step
  { id: 'wgt', pref: 'nowgt', invert: true, needs: 'venus', single: true },
];
// the bot strengths offered (the menu's #set-sims values; plain labels, no Elo
const SIMS = SIMS_OPTIONS;   // the main site's options (js/sims.js)
const simsLabel = (n) => (n === SIMS_DEFAULT ? `${n} · ${t('menu.simsDefault')}` : String(n));
const lastMap = () => { try { return +(localStorage.getItem('map') || 0); } catch { return 0; } };
const lastSims = () => { try { return simsOf(localStorage.getItem(SIMS_KEY) || SIMS_DEFAULT); } catch { return SIMS_DEFAULT; } };
const mapOf = (id) => MAPS.find((m) => m.id === id) || MAPS[0];
const optOn = (o, md) => (o.invert ? !md[o.pref] : !!md[o.pref]);
const optAllowed = (o, n) => !o.soon && !(o.maxPlayers && n > o.maxPlayers);

export class AppStart {
  // the start page is the full-screen title (title.js): view 'main' = the title (first visit) or the New game
  // page (New game in a game: the abandon note); 'custom' = the New game page; title views ('home' | 'new' | 'mp' |
  // 'settings') as they are (chrome.js draws the same view again after a language change)
  startScreen(firstRun = false, view = 'main') {
    const tv = view === 'main' ? (firstRun ? 'home' : 'new') : view === 'custom' ? 'new' : view;
    return this.titleScreen(tv, firstRun);
  }

  // start the game the options now describe: the first visit keeps the game already dealt when it is that same game
  startGame(firstRun, mapId, changed = false) {
    this.choosingMap = false;
    if (firstRun && !changed && mapId === (this.view?.map ?? 0) && (this.view?.players.length ?? 2) === nPlayersPref()) {
      try { localStorage.setItem('map', String(mapId)); } catch {}
      this.closeModal(); this.setupDecision();
    } else this.newGame(mapId);
  }

  // the custom-game form: board, players and bot strength, expansions, rules -- each with one line saying what it does
  startCustom(box, firstRun, onBack = null, onGo = null) {
    const md = modesPref();
    let n = nPlayersPref(), map = lastMap(), sims = lastSims();
    box.appendChild(h('h2', '', esc(t('start.custom'))));
    box.appendChild(h('div', 'sub', esc(t('start.customSub'))));
    const form = h('form', 'startform');
    form.onsubmit = (e) => e.preventDefault();
    const group = (key, sub) => { const f = h('fieldset', 'sgroup'); f.appendChild(h('legend', '', esc(t(key)))); if (sub) f.appendChild(h('p', 'sdesc', esc(t(sub)))); form.appendChild(f); return f; };

    // board: the maps (radio cards) + random
    const gb = group('start.board', 'start.boardDesc');
    const grid = h('div', 'maps smaps');
    const mapRadio = (id, key, thumb, blurb) => {
      const lb = h('label', 'mapcard pick' + (id === map ? ' last' : ''));
      lb.innerHTML = `<input type="radio" name="smap" value="${id}"${id === map ? ' checked' : ''}><div class="mthumb${thumb ? '' : ' rnd'}">${thumb ? `<img src="${asset(`maps/${key}/thumb.jpg`)}" alt="" onerror="this.remove()">` : '<b aria-hidden="true">🎲</b>'}<span>${esc(t(`map.${key}.name`))}</span></div><div class="mtext"><p>${esc(blurb)}</p></div>`;
      lb.querySelector('input').onchange = () => { map = id; grid.querySelectorAll('.mapcard').forEach((x) => x.classList.toggle('last', x === lb)); };
      grid.appendChild(lb);
    };
    for (const m of MAPS) mapRadio(m.id, m.key, true, t(`map.${m.key}.blurb`));
    mapRadio(-1, 'random', false, t('map.random.blurb'));
    gb.appendChild(grid);

    // players and bot strength
    const gp = group('start.players', 'start.playersDesc');
    const np = h('div', 'nplayers sradio', '');
    np.setAttribute('role', 'radiogroup'); np.setAttribute('aria-label', t('start.players'));
    for (let k = 2; k <= 5; k++) {
      const lb = h('label', 'np' + (k === n ? ' on' : ''), `<input type="radio" name="snp" value="${k}"${k === n ? ' checked' : ''}><span>${k}</span>`);
      lb.querySelector('input').onchange = () => { n = k; np.querySelectorAll('.np').forEach((x) => x.classList.toggle('on', x === lb)); syncOpts(); };
      np.appendChild(lb);
    }
    gp.appendChild(np);
    const sl = h('label', 'srow', `<span>${esc(t('start.strength'))}</span>`);
    const sel = h('select', '');
    sel.innerHTML = SIMS.map((s) => `<option value="${s}"${s === sims ? ' selected' : ''}>${esc(simsLabel(s))}</option>`).join('');
    sel.onchange = () => { sims = +sel.value; };
    sl.appendChild(sel);
    gp.appendChild(sl);
    const slNote = gp.appendChild(h('p', 'sdesc', esc(t('start.strengthDesc'))));

    // expansions (one table) and optional rules
    const opts = [];
    const optList = (key, sub, list) => {
      const g = group(key, sub);
      for (const o of list) {
        const lb = h('label', 'sopt' + (o.soon ? ' soon' : ''));
        lb.innerHTML = `<input type="checkbox"${!o.soon && optOn(o, md) ? ' checked' : ''}${o.soon ? ' disabled' : ''}><span class="sot"><b>${esc(t(`start.x.${o.id}`))}</b><small>${esc(t(`start.x.${o.id}Desc`))}</small><em class="why"></em></span>`;
        const cb = lb.querySelector('input');
        cb.addEventListener('change', () => syncOpts());   // (an entry that needs another: greyed as that one changes)
        opts.push({ o, cb, lb });
        g.appendChild(lb);
      }
    };
    optList('start.expansions', 'start.expansionsDesc', EXPANSIONS);
    optList('start.rules', 'start.rulesDesc', RULES);
    // greyed with the reason (Colonies above 2 players); the box keeps what was chosen for when it applies again
    const syncOpts = () => {
      for (const { o, cb, lb } of opts) {
        const why = lb.querySelector('.why');
        const off = o.soon || (o.maxPlayers && n > o.maxPlayers) || (o.needs && !opts.find((q) => q.o.id === o.needs)?.cb.checked);
        cb.disabled = !!off; lb.classList.toggle('off', !!off);
        why.textContent = o.soon ? t('start.later') : off ? t(`start.x.${o.id}Why`, { n: o.maxPlayers }) : '';
      }
      // (the number of positions counts in every 2-player game; with more players the server sets it)
      const level = n === 2;
      sl.classList.toggle('hidden', !level); slNote.classList.toggle('hidden', !level);
    };
    syncOpts();
    box.appendChild(form);

    const foot = h('div', 'foot'); foot.appendChild(h('div', 'info', ''));
    const back = h('button', 'ghost t-back', esc(t('start.back'))); back.type = 'button';
    back.onclick = () => { this.audio.tick(); onBack ? onBack() : this.startScreen(firstRun, 'main'); };
    const go = h('button', 'primary t-go', esc(t('start.go'))); go.type = 'button';
    go.onclick = () => {
      this.audio.tick();
      // remember everything the form says (the same keys the menu and the worker read)
      const cur = modesPref();
      for (const { o, cb } of opts) if (!o.soon) cur[o.pref] = o.invert ? !cb.checked : cb.checked;
      try {
        localStorage.setItem(MODES_KEY, JSON.stringify(cur));
        localStorage.setItem(NPLAYERS_KEY, String(n));
      } catch {}
      const ss = $('#set-sims');
      if (ss && +ss.value !== sims) { if (![...ss.options].some((x) => +x.value === sims)) ss.insertAdjacentHTML('afterbegin', `<option value="${sims}">${sims}</option>`); ss.value = String(sims); ss.dispatchEvent(new Event('change')); }
      const id = map < 0 ? MAPS[Math.floor(Math.random() * MAPS.length)].id : map;
      onGo ? onGo(id) : this.startGame(firstRun, id, true);
    };
    foot.prepend(back); foot.append(go);   // (back on the left, go on the right)
    box.appendChild(foot);
    setTimeout(() => form.querySelector('input:checked')?.focus({ preventScroll: true }), 0);
  }
}
