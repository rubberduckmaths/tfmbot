// chrome.js -- App's surroundings of the game: the menus and settings, the map chooser, the ?gallery view,
// hints, the win-chance meter and the end-of-game screen.
import { LANGS, fmtNum, getLang, has as tHas, onLangChange, setLang, t, tj } from '../i18n.js';
import { gfx, FPS_MODES } from '../board/quality.js';
import { METER_CAL } from '../meter_cal.js';
import { replayUrl } from '../replay/replay.js';
import { $, h, esc } from '../dom.js';
import { D } from '../protocol.js';
import { MAPS } from './content.js';
import { ANIM_SPEEDS, CARD_SIZES, EXP, FEED_KEY, FONT_SIZES, MODES_KEY, NPLAYERS_KEY, PCOL, PHONE_DRAWER, Q, REPLAY, SAVE_KEY, SEED_Q, SEED_RULES, SMALL_SCREEN, TUTORIAL, boot, maName, modesPref, nPlayersPref, pace, rulesOf, seedParity, anonId, tiedIds } from './shared.js';
import { apiUrl } from '../paths.js';
import { SIMS_KEY } from '../sims.js';
import { asset } from '../assets.js';
import { cardArtOn, setCardArt } from '../cards/card_art.js';
import { calmFestive, festiveSetting, installFestive } from '../festive.js';

// [F109 / METER1, tfmc 045cc58] the meter shows evald's p through training's display calibration, fitted on this site's
// games (Platt per generation bucket, cross-validated by game): the raw p under-read the human, most in the late game
// (a raw 0.50 at gen 10+ was a ~77 % human win). Display only -- the server logs the raw p; refit when the served model
// or evald's sims change (tfmc tools/meter1004/meter_calibration.json)
// [last gen, a, b]: value net tm_s (6dc5957c, REL-1018), per-bucket Platt (tfmc tools/student1/meter 5e9eab00; 5x5 CV MAR
// -0.0163 [-0.0222, -0.0111]). Was, value net S254 (6a5199fd), per-bucket Platt on its re-evaluated tfmbot.com readings (MAR target; tools/mcal6). Flatter
// than v3's line (S254 is overconfident v humans: raw slope 0.73). Held out: 5x5 CV by game over 1,678 games -0.0079 [-0.0125, -0.0038]
// log-loss v the v3 line, temporal -0.0163 [-0.033, -0.0027]; the 48-game pre-registered split alone is inconclusive. Was (v3, MCAL3):
// [[4, -0.157, 1.0049], [7, -0.0212, 1.0106], [9, 0.2611, 1.0404], [Infinity, 0.677, 1.1839]]
// the live critic's (12-24): js/meter_cal.js
// was: [[4, -0.0538, 0.4778], [7, 0.0834, 0.6004], [9, 0.3208, 0.7138], [Infinity, 0.7871, 0.8866]] [MCAL7 10-31] value a4660ea0 (tools/mcal7)
// was (S254): [[4, -0.1081, 0.617], [7, 0.0579, 0.7307], [9, 0.336, 0.8054], [Infinity, 0.7673, 0.9395]]
// was (S102 head, METER1): [[4, -0.063, 1.1935], [7, 0.3454, 1.2237], [9, 0.6444, 1.35], [Infinity, 1.2057, 1.6251]]
export const meterCal = (p, gen) => {
  const [, a, b] = METER_CAL.find(([g]) => gen <= g), q = Math.min(0.995, Math.max(0.005, p));
  return 1 / (1 + Math.exp(-(a + b * Math.log(q / (1 - q)))));
};

export class AppChrome {
  // Settings > Animation speed: live play's waits (sleep), fly-bys, reveal trays, floats and counters
  setAnimSpeed(key) {
    const k = Object.hasOwn(ANIM_SPEEDS, key) ? key : 'normal';
    this.animSpeed = k;
    if (REPLAY != null) return;                       // (a replay has its own speed control)
    pace.anim = pace.scale = ANIM_SPEEDS[k];
    this.uiFx.speed = pace.anim;
    document.documentElement.style.setProperty('--as', String(pace.anim));   // app.css: the #flyer transitions
  }
  // Settings > Text size: scales every UI text (app.css --fs); layout boxes keep their sizes and the text wraps
  // the player panels on a phone held upright: 'row' (side by side, scrolled sideways) or 'stack' (one above the other,
  // full width, scrolled up and down -- the strip keeps its height, so the board doesn't move)
  setPanels(key) {
    this.panels = key === 'stack' ? 'stack' : 'row';
    document.body.classList.toggle('panels-stack', this.panels === 'stack');
  }
  setFontSize(key) {
    const k = Object.hasOwn(FONT_SIZES, key) ? key : 'normal';
    this.fontSize = k;
    document.documentElement.style.setProperty('--fs', String(FONT_SIZES[k]));
    if (this.view && this.db) this.renderAll();
  }
  // Settings > Card size: the hand (app.css --cz: its scale, peek and bar height; the globe refits above it) and,
  // a little less, the cards in dialogs, the zoomed card and the reveal tray (--czm)
  setCardSize(key) {
    const k = Object.hasOwn(CARD_SIZES, key) ? key : 'normal';
    const [hz, dz] = CARD_SIZES[k], st = document.documentElement.style;
    this.cardSize = k; this.cardZoom = hz; this.dlgZoom = dz;
    st.setProperty('--cz', String(hz)); st.setProperty('--czm', String(dz));
    if (this.view) { this.renderHand(); this.layout(); }
  }

  // the worker's finishing on / off: the menu button says what it does now; no decision dialogs meanwhile
  onFinish(m) {
    this.finishing = !!m.on;
    const fin = $('#btn-finish');
    if (fin) { fin.dataset.i18n = this.finishing ? 'menu.finishStop' : 'menu.finish'; fin.textContent = t(fin.dataset.i18n); }
    if (this.finishing) this.closeModal();
    else if (!m.done) this.setupDecision();
  }

  // Recent games (a player: no way back to a finished game's replay): the last 20 finished games on this device, with
  // their replay links -- kept in localStorage when the replay upload returns its id. Over them, the all-time totals
  // (stats())
  rememberGame(id, v) {
    if (REPLAY != null || !id) return;
    try {
      const list = JSON.parse(localStorage.getItem('tfmweb.recent') || '[]').filter((g) => g.id !== id);
      const me = v.players[v.human], bot = v.players.find((p) => p.id !== v.human);
      const rec = { id, ts: Date.now(), map: MAPS.find((m) => m.id === v.map)?.key || '', you: me?.vp?.total, bot: bot?.vp?.total, won: v.winner === v.human && !v.tie, ...(v.tie && tiedIds(v).includes(v.human) ? { draw: 1 } : {}),
        corps: [me?.corp, bot?.corp].map((c) => (c != null && c >= 0 ? this.db.name(c) : '')), gen: v.gen };
      list.unshift(rec);
      localStorage.setItem('tfmweb.recent', JSON.stringify(list.slice(0, 20)));
      const s = this.stats(); this.tally(s, rec); this.saveStats(s);
    } catch {}
  }
  // All-time totals on this device (a player: Recent games keeps only 20, and abandoned games should count): 'tfmweb.stats'
  // = { v: 1, since, n, won, sc / you / bot (scored games, VP sums), ab, maps: { key: [n, won] }, ids }. A finished
  // game counts once, when its replay is kept (rememberGame; ids: the last 50 counted); an abandoned one when a new
  // game is started over it after generation 1 (newGame). The first time: the Recent games already kept count, from
  // the oldest
  stats() {
    let s = null; try { s = JSON.parse(localStorage.getItem('tfmweb.stats') || 'null'); } catch {}
    if (s?.v === 1) return s;
    s = { v: 1, since: Date.now(), n: 0, won: 0, sc: 0, you: 0, bot: 0, ab: 0, maps: {}, ids: [] };
    let list = []; try { list = JSON.parse(localStorage.getItem('tfmweb.recent') || '[]'); } catch {}
    for (const g of list.slice().reverse()) this.tally(s, g);
    return s;
  }
  tally(s, g) {
    if (!g?.id || s.ids.includes(g.id)) return;
    s.ids = [g.id, ...s.ids].slice(0, 50);
    s.n++; if (g.won) s.won++; if (g.draw) s.draw = (s.draw || 0) + 1;
    if (g.you != null && g.bot != null) { s.sc++; s.you += g.you; s.bot += g.bot; }
    const m = (s.maps[g.map || '?'] ||= [0, 0]); m[0]++; if (g.won) m[1]++;
    if (g.ts) s.since = Math.min(s.since, g.ts);
  }
  saveStats(s) { try { localStorage.setItem('tfmweb.stats', JSON.stringify(s)); } catch {} }
  recentGames() {
    let list = []; try { list = JSON.parse(localStorage.getItem('tfmweb.recent') || '[]'); } catch {}
    this.menuModal((box) => {
      box.appendChild(h('h2', '', esc(t('recent.title'))));
      box.appendChild(h('div', 'sub', esc(t(list.length ? 'recent.sub' : 'recent.empty'))));
      const s = this.stats(), pct = (a, n) => (n ? Math.round(100 * a / n) : 0), lang = document.documentElement.lang || undefined;
      if (s.n || s.ab) {
        const maps = Object.entries(s.maps).filter(([k]) => k !== '?').sort((a, b) => b[1][0] - a[1][0]).map(([k, [n, w]]) => `${esc(t(`map.${k}.name`))} ${w}/${n}`).join(' · ');
        box.appendChild(h('div', 'rstats', `<b>${esc(t('recent.stats', { n: s.n, won: s.won, pct: pct(s.won, s.n), lost: s.n - s.won - (s.draw || 0), ab: s.ab }) + (s.draw ? ` · ${t('recent.draws', { n: s.draw })}` : ''))}</b>`
          + (s.sc ? `<br>${esc(t('recent.avg', { you: Math.round(s.you / s.sc), bot: Math.round(s.bot / s.sc) }))}` : '')
          + (maps ? `<br>${maps}` : '')
          + `<br><small>${esc(t('recent.since', { date: new Date(s.since).toLocaleDateString(lang, { dateStyle: 'medium' }) }))}</small>`));
      }
      const rows = h('div', 'recent');
      for (const g of list) {
        const url = replayUrl(g.id), when = new Date(g.ts).toLocaleString(document.documentElement.lang || undefined, { dateStyle: 'medium', timeStyle: 'short' });
        const card = (n) => (n ? esc(this.db.byName.get(n) ? this.db.lname(this.db.byName.get(n).id) : n) : '?');
        const r = h('div', 'rg', `<div class="rg-t"><b class="${g.won ? 'won' : g.draw ? 'draw' : 'lost'}">${esc(t(g.won ? 'recent.won' : g.draw ? 'recent.draw' : 'recent.lost'))}</b> ${g.you ?? '?'}–${g.bot ?? '?'} · ${esc(g.map ? t(`map.${g.map}.name`) : '')} · ${esc(t('recent.gen', { n: g.gen ?? '?' }))}<br><small>${card(g.corps?.[0])} ${esc(t('recent.vs'))} ${card(g.corps?.[1])} · ${esc(when)}</small></div>`);
        const w = h('button', 'primary', esc(t('rp.watch'))); w.onclick = () => { this.windDownMusic(); window.open(url, '_blank', 'noopener'); };
        const c = h('button', 'ghost', esc(t('rp.copy')));
        c.onclick = () => (navigator.clipboard?.writeText(url) || Promise.reject()).then(() => this.toast(t('rp.copied'), '#7dffb0'), () => prompt('', url));
        r.append(w, c); rows.appendChild(r);
      }
      box.appendChild(rows);
      const foot = h('div', 'foot'); foot.appendChild(h('div', 'info', ''));
      const close = h('button', 'ghost', esc(t('btn.close'))); close.onclick = () => this.closeMenuModal();
      foot.appendChild(close); box.appendChild(foot);
    });
  }
  // ?gallery: every tile type on the board, no game -- for judging the art
  gallery() {
    boot.finish(); $('#boot')?.classList.add('gone'); setTimeout(() => $('#boot')?.remove(), 1500);
    const types = [0, 1, 2, 3, 4, 7, 10, 11, 12, 13, 14, 15, 16, 17];
    const spaces = [22, 23, 24, 25, 26, 30, 31, 32, 33, 34, 35, 39, 40, 41];
    // ?gallery=<layout>&stage=early|mid|late: the tile-art debug layouts (board/tiles/tile_art.js galleryTiles)
    const art = Q.get('gallery') && this.board.tileArt?.galleryTiles(Q.get('gallery'), Q.get('stage'));
    this.board.syncTiles(art || types.map((t, i) => [spaces[i], t, i % 2]), false);
    window.galleryReady = true;
    gfx.begin();
  }
  // The win-chance meter: the server's evaluator (api/eval) gives a calibrated win probability for
  // your side -- the bot's value network's win estimate, averaged over 8 guesses of the bot's hidden cards -- at
  // one fixed moment, the start of each of your turns. It is not read off the bot's move search: that
  // blends win and margin, takes the best move's optimistic score and resamples hidden cards every
  // move, so it jumps around.
  // Settings > "Win chance": the choice kept in 'odds' (the older phones-only 'phoneOdds' opt-in carries over), else on by
  // default on desktop and off on phones. this.oddsOn, read once (not 'showOdds': that's the meter's draw method)
  oddsPref() {
    if (this.oddsOn == null) {
      let so = null; try { so = localStorage.getItem('odds') ?? (localStorage.getItem('phoneOdds') === '1' ? '1' : null); } catch {}
      this.oddsOn = so != null ? so === '1' : !matchMedia(SMALL_SCREEN).matches;
    }
    return this.oddsOn;
  }
  evalIfTurnStart() {
    if (REPLAY != null) return;
    // Settings > "Win chance" off: no meter and no request (a player: one setting, on by default on desktop and off on
    // phones -- where it is a plain "62%" in the top bar -- and anyone can switch it, on any device)
    // (a multiplayer game -- html.mp -- against people: no estimated win chance -- the browser holds only its own view, and the
    // table's recommendations option is about recommendations)
    if (!this.oddsPref() || document.documentElement.classList.contains('mp')) { $('#odds')?.remove(); return; }
    const v = this.view;
    if (!v || !this.lastSaveBytes || (this.queue && this.queue.length) || v.stage !== 2) return;
    // (nor without Prelude or with the Beginner Corporation: its calibration is from standard games. At a turn's start both players' preludes are out)
    if (v.players.length !== 2 || v.col || v.ven || v.tur || (v.pending.kind === D.ACTION && v.players.every((p) => !p.preludes?.length)) || v.players.some((p) => p.corp === 0)) { $('#odds')?.remove(); return; }   // (no win estimate we trust in these modes yet)
    if (v.pending.kind !== D.ACTION || v.pending.player !== v.human || v.an !== 0) return;
    const key = `${v.gen}:${v.moves}`;
    if (this.evalKey === key) return;
    this.evalKey = key;
    // (g, mv: which game and move, so the server's meter log can be joined with the game's result -- calibration)
    fetch(apiUrl(`eval?pid=${v.human}&g=${encodeURIComponent(this.recorder?.gid || '')}&mv=${v.moves}&a=${anonId() || ''}&bs=${this.game?.sims || ''}`), { method: 'POST', body: this.lastSaveBytes, headers: { 'content-type': 'application/octet-stream' } })
      .then((r) => (r.ok ? r.json() : null)).then((r) => { if (r && !r.err && this.evalKey === key) this.showOdds(r.p, r.sd, v.gen, r); }).catch(() => {});
  }
  showOdds(p, sd, gen, r) {
    // [tfmc S204] when the game is about to end, evald works the result out from final scoring (r.pf: the remaining
    // options played out to the final score over guesses of the hidden cards, already calibrated): shown as is
    const v = this.view, raw = Math.max(0, Math.min(1, p)), fin = r?.pf != null;
    // (3+ players: the max^n root's own win share, uncalibrated -- meterCal is fitted on 2-player games)
    const multi = v.players.length > 2, cal = (x, g) => (multi ? Math.max(0, Math.min(1, x)) : meterCal(x, g));
    const pYou = fin ? Math.max(0, Math.min(1, r.pf)) : cal(raw, gen);
    // the ▲/▼ change only between two readings from generation 2 on (gen 1 swings a lot); two value-net readings both
    // read through THIS generation's calibration, so entering a new bucket is no swing; with a final-scoring reading on
    // either side, the two shown values
    const prev = this.oddsGen >= 2 && gen >= 2 && this.oddsRaw != null ? (fin || this.oddsFin ? this.odds : cal(this.oddsRaw, gen)) : null;
    this.odds = pYou; this.oddsRaw = raw; this.oddsGen = gen; this.oddsFin = fin;
    // (kept with the generation for the end-of-game chart: winChart)
    const hg = (this.history || []).find((x) => x.gen === gen); if (hg) hg.w = Math.round(pYou * 1000) / 1000;
    let el = $('#odds');
    if (!el) { el = h('div', 'odds'); el.id = 'odds'; $('#top').insertBefore(el, $('#top .spacer')); }
    el.title = fin ? t('odds.titleFinal') : t('odds.title', { sd: Math.round(((cal(raw + (sd || 0), gen) - cal(raw - (sd || 0), gen)) / 2) * 100) });
    const d = prev != null ? Math.round((pYou - prev) * 100) : 0;
    const delta = d ? `<small style="color:${d > 0 ? '#7dffb0' : '#ff9b9b'}">${d > 0 ? '▲' : '▼'}${Math.abs(d)}</small>` : '';
    el.innerHTML = `<span class="ol">${esc(t('odds.label'))}</span><div class="ob"><div style="width:${Math.round(pYou * 100)}%;background:${PCOL[v.human]}"></div><div style="flex:1;background:${multi ? '#5a5f6e' : PCOL[1 - v.human]}"></div></div><b>${Math.round(pYou * 100)}%</b>${delta}`;
  }

  // the settings in two tabs (a player: the menu was cluttered): Game (how TFMBot and your turns play) and Display
  // (graphics, board, cards, animation, sound, language); the actions (new game, recent games, tutorial...) on top
  menuTabs() {
    const menu = $('#menu');
    if (!menu || menu.querySelector('.mtabs')) return;
    const lab = (id) => document.getElementById(id)?.closest('label');
    const game = ['set-sims', 'set-autoconf', 'set-confirm1', 'set-confirmpass'].map(lab).filter(Boolean);
    const disp = ['set-gfx', 'set-board', 'set-tiles', 'set-cards', 'set-font', 'set-panels', 'set-odds', 'set-cardart', 'set-anim', 'set-music', 'set-sfx', 'set-lang'].map(lab).filter(Boolean);
    let at = menu.querySelector('h3');
    for (const el of [$('#btn-new')?.closest('.row'), menu.querySelector('.seedrow'), $('#btn-tutorial'), $('#menu-feedback')]) if (el) { at.after(el); at = el; }
    const bar = h('div', 'mtabs', `<button type="button" data-tab="game" data-i18n="menu.tabGame">${esc(t('menu.tabGame'))}</button><button type="button" data-tab="display" data-i18n="menu.tabDisplay">${esc(t('menu.tabDisplay'))}</button>`);
    const pane = (k, els) => { const p = h('div', 'mpane', ''); p.dataset.tab = k; els.forEach((e) => p.appendChild(e)); return p; };
    const pg = pane('game', game), pd = pane('display', disp);
    at.after(bar); bar.after(pg); pg.after(pd);
    const show = (k) => { for (const b of bar.children) b.classList.toggle('on', b.dataset.tab === k); pg.hidden = k !== 'game'; pd.hidden = k !== 'display'; try { localStorage.setItem('menuTab', k); } catch {} };
    bar.onclick = (e) => { const b = e.target.closest('button[data-tab]'); if (b) show(b.dataset.tab); };
    let k0 = 'game'; try { k0 = localStorage.getItem('menuTab') === 'display' ? 'display' : 'game'; } catch {}
    show(k0);
  }

  // a tile to place (setup tiles, bonus oceans, a card's tile): TFMBot's hex -- think.tile.pick, else the rc's place in
  // pending.spaces -- flashes and is named; the placement stays the player's (tile hints too)
  showTileHint(idx, think) {
    const sps = this.view?.pending?.spaces || [], s = think?.tile?.pick ?? (idx >= 0 ? sps[idx] : null);
    if (s == null || s < 0 || !sps.includes(s)) return;
    this.board.flashSpace(s, 0xfff27a);
    this.board.ensureVisible(s);
    this.toast(`${t('rec.pick')}: ${this.spaceWhere(s)}`, '#fff27a');
  }

  showHint(idx, think) {
    if (idx < 0 || !this.legal) return;
    const a = this.legal[idx];
    let txt = this.actText(a);
    if (think?.top?.length > 1) {
      // each suggestion can be played from here: its legal move, through the normal flow (payment, targets, confirm)
      const L = this.legal, key = (x) => JSON.stringify({ ...x, fz: undefined });   // (fz rides only on the live move list)
      // suggestions that READ the same are one row with their shares added: Business Network's buy and discard
      // variants both say "use Business Network" -- you choose that after seeing the card (a player: listed twice)
      const merged = [];
      for (const x of think.top) {
        const text = this.actText(x.act), m = merged.find((r) => r.text === text);
        if (m) m.visits += x.visits; else merged.push({ text, visits: x.visits, x });
      }
      const rows = merged.slice(0, 3).map(({ text, visits, x }) => {
        // (hi: the move in your own list -- the hint searches the bot's list, whose moves carry the hexes it would pick)
        const j = x.hi ?? L.findIndex((y) => key(y) === key(x.act));
        return { html: `${esc(text)} · ${Math.round(100 * visits / think.total)}%`,
          play: j >= 0 ? () => { if (this.legal !== L || !this.myTurn()) return; this.closeModal(); this.flow = { key: 'hint', cands: [j], auto: false, legal: L }; this.resolve(); } : null };
      });
      this.toastLong(esc(t('hint.would', { act: txt })), '', rows);
    }
    // (actText already says where; the other hexes the bot would pick -- a card's next oceans, a bonus ocean -- flash too)
    const top = think?.top?.[0]?.hi === idx ? think.top[0].act : a;
    for (const s of [top.space, ...(top.xs || []), top.bocean, top.bocean2]) if (s != null) this.board.flashSpace(s, 0xfff27a);
    if (a.space != null) this.board.ensureVisible(a.space);
    if (!(think?.top?.length > 1)) this.toast(t('hint.would', { act: txt }), '#fff27a');
    this.renderStatus();
  }

  gameOver() {
    if (this.stickyTray) this.stickyTray.dataset.why = "gameover"; this.stickyTray?.__out?.();          // a public reveal still up (Search For Life...) would be left behind the score screen
    const v = this.view;
    this.audio.fanfare();
    this.modal((box) => {
      // the score screen doesn't block the page: the top bar's buttons (menu, music, log...) and the board stay usable around it
      // (a player: at the end of a game nothing at the top right could be clicked until Hide)
      $('#modal').classList.add('gameover');
      // [10-15] a true tie -- the same points AND the same M€ (the rules' tie-break): a shared result, not a win for the first seat
      const tied = tiedIds(v), win = v.winner === v.human && !v.tie;
      box.appendChild(h('h2', '', esc(v.tie ? (tied.includes(v.human) ? t('go.draw') : t('go.drawOthers', { who: tj(tied.map((i) => this.pname(i))) })) : win ? t('go.youBeat') : t('turn.wins', { who: this.pname(v.winner) }))));
      const rows = ['total', 'tr', 'cards', 'green', 'city', 'ms', 'aw'];
      let tb = '<table style="border-collapse:collapse;font-size:14px;margin:8px 0 14px">';
      tb += '<tr><td></td>' + v.players.map((p) => `<th data-p="${p.id}" style="padding:4px 14px;color:${PCOL[p.id]}">${esc(this.pname(p.id))}</th>`).join('') + '</tr>';
      for (const r of rows) tb += `<tr><td style="color:#9aa3b5;padding:3px 10px 3px 0">${esc(t('go.' + r))}</td>` + v.players.map((p) => `<td data-p="${p.id}" data-r="${r}" data-v="${p.vp[r]}" style="text-align:center;font-family:var(--fd);font-size:${r === 'total' ? 22 : 16}px;font-weight:700">${p.vp[r]}</td>`).join('') + '</tr>';
      box.insertAdjacentHTML('beforeend', tb + '</table>');
      setTimeout(() => this.uiFx.gameOver(box, tied), 0);   // tallies count up, the winner lights up (ui_fx.js)
      box.insertAdjacentHTML('beforeend', this.vpChart());
      box.insertAdjacentHTML('beforeend', this.winChart());
      if (REPLAY != null) {
        // the end of a replay: watch it again, or play
        box.appendChild(h('div', 'sub', esc(t('rp.endSub', { n: v.gen }))));
        // its deal, when the replay recorded it: the same two links as a game's own end -- they open the game page (a player)
        const rg = this.replay?.r?.game, se = rg?.seed != null ? this.seedEnd({ ...rg, map: v.map }, false) : null;
        if (se) box.appendChild(se);
        const foot = h('div', 'foot');
        foot.appendChild(h('div', 'info', ''));
        const again = h('button', 'ghost', esc(t('rp.again'))); again.onclick = () => this.replay.restart();
        const b = h('button', 'primary', esc(t('rp.play'))); b.onclick = () => { location.href = location.href.split('?')[0]; };
        foot.append(again, b);   // (the dialog's own Hide shows the board, with a way back)
        box.appendChild(foot);
        return;
      }
      box.appendChild(h('div', 'sub', esc(t('go.sub', { n: v.gen }))));
      // the replay of this game: its link once uploaded (replay/replay.js Recorder)
      const rl = h('div', 'rplink', `<span class="rpl-wait">${esc(t('rp.saving'))}</span>`);
      box.appendChild(rl);
      (this.recorder?.result || Promise.reject(new Error('no recorder'))).then((id) => {
        const url = replayUrl(id);
        this.rememberGame(id, v);
        rl.innerHTML = '';
        const watch = h('a', 'primary rpl-watch', esc(t('rp.watch')));
        watch.href = url; watch.target = '_blank'; watch.rel = 'noopener';
        watch.addEventListener('click', () => this.windDownMusic());
        const copy = h('button', 'ghost', esc(t('rp.copy')));
        copy.onclick = () => {
          const done = () => this.toast(t('rp.copied'), '#7dffb0');
          (navigator.clipboard?.writeText(url) || Promise.reject()).then(done, () => { const i = rl.querySelector('input'); i?.select(); try { document.execCommand('copy'); done(); } catch {} });
        };
        const inp = h('input', 'rpl-url'); inp.readOnly = true; inp.value = url; inp.onclick = () => inp.select();
        rl.append(watch, copy, inp, h('div', 'rpl-note', esc(t('recent.note'))));
      }, () => { rl.innerHTML = `<small class="rpl-fail">${esc(t('rp.unavailable'))}</small>`; });
      const se = this.seedEnd(); if (se) box.appendChild(se);
      const foot = h('div', 'foot');
      foot.appendChild(h('div', 'info', ''));
      // (the tutorial's end: on to a real game -- or the tutorial again, from the start)
      if (TUTORIAL) { const ag = h('button', 'ghost', esc(t('tut.again'))); ag.onclick = () => this.tut.restart(); foot.append(ag); }
      const b = h('button', 'primary', esc(t(TUTORIAL ? 'tut.playReal' : 'btn.newGame')));
      b.onclick = () => (TUTORIAL ? this.tut.leave() : this.mapChooser());
      foot.append(b);   // (the dialog's own Hide shows the board, with a way back)
      box.appendChild(foot);
    });
  }

  // VP by generation for both players (SVG line chart)
  vpChart() {
    const hs = this.history || [];
    if (hs.length < 2) return '';
    const W = 420, H = 150, P = 26;
    const gens = hs.map((x) => x.gen), maxV = Math.max(10, ...hs.flatMap((x) => x.vp));
    const X = (g) => P + (g - gens[0]) / Math.max(1, gens[gens.length - 1] - gens[0]) * (W - P * 1.5);
    const Y = (v) => H - P + 4 - v / maxV * (H - P - 10);
    let svg = `<svg class="vpchart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`;
    for (let t = 0; t <= maxV; t += maxV > 100 ? 25 : 10) svg += `<line x1="${P}" x2="${W - 4}" y1="${Y(t)}" y2="${Y(t)}" stroke="#ffffff14"/><text x="${P - 4}" y="${Y(t) + 3}" text-anchor="end">${t}</text>`;
    for (const g of gens) svg += `<text x="${X(g)}" y="${H - 6}" text-anchor="middle">${g}</text>`;
    this.view.players.forEach((p) => {
      const pts = hs.map((x) => `${X(x.gen).toFixed(1)},${Y(x.vp[p.id]).toFixed(1)}`).join(' ');
      svg += `<polyline points="${pts}" fill="none" stroke="${PCOL[p.id]}" stroke-width="2.5" stroke-linejoin="round"/>`;
      const last = hs[hs.length - 1];
      svg += `<circle cx="${X(last.gen)}" cy="${Y(last.vp[p.id])}" r="3.5" fill="${PCOL[p.id]}"/>`;
    });
    return svg + `<text x="${W - 4}" y="12" text-anchor="end">${esc(t('go.chart'))}</text></svg>`;
  }

  // your win chance by generation (site feedback: "a predicted win rate over time graph"): the meter's reading at the
  // start of your turn each generation (showOdds -- desktop, or phones with the setting on); from 2 readings on
  winChart() {
    const hs = (this.history || []).filter((x) => typeof x.w === 'number');
    if (hs.length < 2) return '';
    const W = 420, H = 120, P = 26, v = this.view;
    const gens = hs.map((x) => x.gen);
    const X = (g) => P + (g - gens[0]) / Math.max(1, gens[gens.length - 1] - gens[0]) * (W - P * 1.5);
    const Y = (p) => H - P + 4 - p * (H - P - 10);
    let svg = `<svg class="vpchart winchart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`;
    for (const p of [0, 0.5, 1]) svg += `<line x1="${P}" x2="${W - 4}" y1="${Y(p)}" y2="${Y(p)}" stroke="${p === 0.5 ? '#ffffff38' : '#ffffff14'}"${p === 0.5 ? ' stroke-dasharray="4 4"' : ''}/><text x="${P - 4}" y="${Y(p) + 3}" text-anchor="end">${Math.round(p * 100)}%</text>`;
    for (const g of gens) svg += `<text x="${X(g)}" y="${H - 6}" text-anchor="middle">${g}</text>`;
    const col = PCOL[v.human], pts = hs.map((x) => `${X(x.gen).toFixed(1)},${Y(x.w).toFixed(1)}`).join(' ');
    svg += `<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round"/>`;
    for (const x of hs) svg += `<circle cx="${X(x.gen).toFixed(1)}" cy="${Y(x.w).toFixed(1)}" r="3" fill="${col}"><title>${x.gen}: ${Math.round(x.w * 100)}%</title></circle>`;
    return svg + `<text x="${W - 4}" y="12" text-anchor="end">${esc(t('go.winChart'))}</text></svg>`;
  }

  // map: 0 Tharsis, 1 Hellas, 2 Elysium, 7 Vastitas Borealis; omitted = last used
  newGame(map, seed, humanFirst, quick = null) {   // (quick: the title's Play -- its own players and rules, the New game choices kept)
    // a game in progress left for a new one after its first generation: abandoned (the all-time stats)
    const v = this.view;
    if (REPLAY == null && !TUTORIAL && v && v.pending.kind !== D.OVER && v.gen >= 2) { const s = this.stats(); s.ab++; this.saveStats(s); }
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(FEED_KEY);
    if (map != null && !quick) try { localStorage.setItem('map', String(map)); } catch {}
    this.closeModal();
    $('#menu').classList.add('hidden');
    this.queue = [];
    this.gameEpoch = (this.gameEpoch || 0) + 1; this.awaitFresh = true;   // (app.js present / onMsg: the old game's views)
    this.worker.postMessage({ t: 'new', map: map ?? +(localStorage.getItem('map') || 0), players: quick?.players ?? nPlayersPref(), modes: quick?.modes ?? modesPref(), ...(seed != null ? { seed, humanFirst } : {}) });
    if (this.audio.musicOn) this.audio.startMusic();      // (wound down for a replay opened in another tab: back with a new game)
  }
  // a replay opened in a new tab (it has its own music): this tab's music winds down, the player's setting kept
  windDownMusic() { this.audio.stopMusic(2.5); }

  // a ?seed= link opened while a game of yours is in progress: that game was restored -- start the link's game only if asked
  seedOfferModal() {
    const v = this.view;
    if (!v) return;
    const seed = SEED_Q, map = Q.has('map') ? +Q.get('map') : this.game?.map ?? 0;
    if (seed == null) return;
    const drop = () => { const u = new URL(location.href); ['seed', 'first', 'rules'].forEach((k) => u.searchParams.delete(k)); history.replaceState(null, '', u.href); }, as = { players: 2, modes: SEED_RULES };
    const first = Q.get('first') === '1' ? 1 : Q.get('first') === '0' ? 0 : seedParity(seed);
    if (v.pending.kind === D.OVER) { drop(); this.newGame(map, seed, first, as); return; }   // (a finished game: nothing to keep)
    this.flowModalOpen = true;
    this.modal((box) => {
      box.appendChild(h('h2', '', esc(t('seed.offerTitle', { seed }))));
      box.appendChild(h('div', 'sub', esc(t('seed.offerSub', { n: v.gen }))));
      const foot = h('div', 'foot'); foot.appendChild(h('div', 'info', ''));
      const keep = h('button', 'ghost', esc(t('seed.keep'))); keep.onclick = () => { drop(); this.closeModal(); this.setupDecision(); };
      const go = h('button', 'primary', esc(t('seed.start'))); go.onclick = () => { drop(); this.newGame(map, seed, first, as); };
      foot.append(keep, go); box.appendChild(foot);
    });
  }
  // the deal in the menu: the game's own, or a replay's (finished, so no secret) when it recorded one
  dealOf() {
    if (REPLAY == null) return this.game;
    const rg = this.replay?.r?.game;
    return rg?.seed != null ? { ...rg, map: this.view?.map } : null;
  }
  // the reproducible link of the game being played (the menu's "Copy link"); swap: the same deal from TFMBot's seat
  seedUrl(swap = false, g = this.game) {
    if (!g || g.seed == null || g.players > 2) return null;
    const u = new URL(location.href.split('?')[0]);
    u.searchParams.set('seed', String(g.seed)); u.searchParams.set('map', String(g.map ?? 0)); u.searchParams.set('first', String((g.first ? 1 : 0) ^ (swap ? 1 : 0)));
    const r = Object.keys(rulesOf(g)); if (r.length) u.searchParams.set('rules', r.join());
    return u.href;
  }
  // the end of a game: its seed (64 bits from the browser's CSPRNG: worker.js newGame) and two links that deal it again --
  // from the same seat, or from TFMBot's: then you hold TFMBot's corporations, preludes and cards and its place in the
  // turn order, and TFMBot yours. The seed fixes the deal and the deck: the cards drawn stay the same as long as the
  // plays do (TFMBot's search has randomness of its own; tools/seed_play_test.mjs). A click starts it here; the link
  // itself (another tab, shared) deals the same game through ?seed= (app.js)
  // (g: another deal -- a replay's; here = false: the links only navigate, the page they are on plays no game)
  seedEnd(g = this.game, here = true) {
    if (!g || g.seed == null || TUTORIAL || g.players > 2) return null;   // (3+ players: the links' seat swap is 2-player)
    const el = h('div', 'seedend');
    el.appendChild(h('div', 'se-l', esc(t('seed.label', { seed: g.seed }))));
    for (const swap of [false, true]) {
      const a = h('a', swap ? 'se-swap' : 'se-again', esc(t(swap ? 'go.seedSwap' : 'go.seedAgain')));
      a.href = this.seedUrl(swap, g);
      a.onclick = (e) => {
        if (!here || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;   // (a new tab or window, or a replay page: the link)
        e.preventDefault(); this.audio.tick();
        this.newGame(g.map ?? 0, g.seed, (g.first ? 1 : 0) ^ (swap ? 1 : 0), { players: 2, modes: rulesOf(g) });
      };
      el.appendChild(a);
    }
    el.appendChild(h('div', 'rpl-note', esc(t('go.seedNote'))));
    return el;
  }

  // choose the map for a new game (first start and New game)
  mapChooser(firstRun = false) {
    // /experimental: the start page (start.js) -- the same page again after a language change
    if (EXP) return this.startScreen(firstRun, this.choosingMap ? this.startView || 'main' : 'main');
    let last = 0;
    try { last = +(localStorage.getItem('map') || 0); } catch {}
    const inGame = !firstRun && this.view && this.view.pending.kind !== D.OVER && this.view.stage === 2;
    this.choosingMap = true; this.mapFirstRun = firstRun;
    this.flowModalOpen = true;
    (firstRun ? this.modal : this.menuModal).call(this, (box) => {
      box.classList.add('mapbox');
      box.appendChild(h('h2', '', esc(t(firstRun ? 'maps.titleFirst' : 'maps.title'))));
      box.appendChild(h('div', 'sub', esc(t(inGame ? 'maps.abandon' : EXP ? 'maps.subExp' : 'maps.sub'))));
      // a first visit: the guided tutorial game (app/tutorial.js), one link away
      if (firstRun && !TUTORIAL && !EXP) box.appendChild(h('div', 'tutlink', `<a href="./?tutorial">${esc(t('tut.offer'))}</a>`));
      // /experimental: how many players (you + 1-4 bots), remembered; the map card then starts the game
      if (EXP) {
        const row = h('div', 'nplayers', `<span>${esc(t('exp.players'))}</span>`);
        for (let n = 2; n <= 5; n++) {
          const b = h('button', 'np' + (n === nPlayersPref() ? ' on' : ''), String(n));
          b.onclick = () => { this.audio.tick(); try { localStorage.setItem(NPLAYERS_KEY, String(n)); } catch {} row.querySelectorAll('.np').forEach((x) => x.classList.toggle('on', x === b)); };
          row.appendChild(b);
        }
        row.appendChild(h('small', '', esc(t('exp.playersNote'))));
        box.appendChild(row);
        // game modes: Beginner Corporation for everyone (no setup choices: 42 M€ and the 10 cards, free), and
        // no preludes; remembered, used by the next game the map card starts
        const md = modesPref(), mrow = h('div', 'nplayers modes');
        // (Colonies: only with ?colonies=1)
        for (const [k, key] of [['beginner', 'exp.modeBeginner'], ['nopre', 'exp.modeNoPre'], ['colonies', 'exp.modeColonies']]) {
          const lb = h('label', '', `<input type="checkbox"${md[k] ? ' checked' : ''}> ${esc(t(key))}`);
          lb.querySelector('input').onchange = (e) => { const cur = modesPref(); cur[k] = e.target.checked; try { localStorage.setItem(MODES_KEY, JSON.stringify(cur)); } catch {} };
          mrow.appendChild(lb);
        }
        box.appendChild(mrow);
      }
      const grid = h('div', 'maps');
      for (const m of MAPS) {
        const b = h('button', 'mapcard' + (m.id === last ? ' last' : ''), `
          <div class="mthumb"><img src="${asset(`maps/${m.key}/thumb.jpg`)}" alt="" onerror="this.remove()"><span data-last="${esc(t('map.lastPlayed'))}">${esc(t(`map.${m.key}.name`))}</span></div>
          <div class="mtext"><p>${esc(t(`map.${m.key}.blurb`))}</p>
          <div class="mlist"><b>${esc(t('maps.ms'))}</b> ${m.ms.map((n) => esc(maName(n))).join(' · ')}</div>
          <div class="mlist"><b>${esc(t('maps.aw'))}</b> ${m.aw.map((n) => esc(maName(n))).join(' · ')}</div></div>`);
        // first start: the default game is already dealt on the stored map -- keep it if that's the pick
        b.onclick = () => { this.audio.tick(); this.choosingMap = false; if (firstRun && m.id === (this.view?.map ?? 0) && (this.view?.players.length ?? 2) === nPlayersPref()) { try { localStorage.setItem('map', String(m.id)); } catch {} this.closeModal(); this.setupDecision(); } else this.newGame(m.id); };
        grid.appendChild(b);
      }
      // a surprise: any map, picked at random
      const rb = h('button', 'mapcard random', `
          <div class="mthumb rnd"><b>🎲</b><span>${esc(t('map.random.name'))}</span></div>
          <div class="mtext"><p>${esc(t('map.random.blurb'))}</p></div>`);
      rb.onclick = () => {
        this.audio.tick(); this.choosingMap = false;
        const m = MAPS[Math.floor(Math.random() * MAPS.length)];
        if (firstRun && m.id === (this.view?.map ?? 0) && (this.view?.players.length ?? 2) === nPlayersPref()) { try { localStorage.setItem('map', String(m.id)); } catch {} this.closeModal(); this.setupDecision(); } else this.newGame(m.id);
      };
      grid.appendChild(rb);
      box.appendChild(grid);
      box.appendChild(h('div', 'mapfoot', t('foot.html')));
      if (!firstRun) {
        const foot = h('div', 'foot'); foot.appendChild(h('div', 'info', ''));
        const c = h('button', 'ghost', esc(t('btn.cancel'))); c.onclick = () => { this.choosingMap = false; this.closeMenuModal(); }; foot.appendChild(c);
        box.appendChild(foot);
      }
    });
  }

  // ---------------------------------------------------------------- chrome
  bindChrome() {
    const unlock = () => { this.audio.unlock(); $('#btn-music').classList.toggle('off', !this.audio.musicOn); };
    addEventListener('pointerdown', unlock, { once: false, capture: true });
    addEventListener('keydown', (e) => { if (!e.isTrusted || e.key === 'Escape' || e.ctrlKey || e.metaKey || e.altKey) return; unlock(); }, { capture: true });   // (the menu by keyboard)
    addEventListener('pagehide', () => this.audio.remember());   // (another page of the site goes on with the piece: audio.js)
    try { if (sessionStorage.getItem('tfmweb.piece')) this.audio.autoStart(); } catch {}
    $('#btn-undo').onclick = () => { this.lastUndoAt = Date.now(); this.audio.tick(); this.flow = null; this.board.clearHighlight(); this.worker.postMessage({ t: 'undo' }); };
    $('#btn-confirm').onclick = () => { this.audio.turn(); this.worker.postMessage({ t: 'confirm' }); };
    $('#btn-skip').onclick = () => this.skipGen();
    $('#btn-hint').onclick = () => { this.hintAsked = this.view?.moves; this.worker.postMessage({ t: 'hint' }); };
    // (a hidden list forgets its scroll: it opens at the newest entries -- a player had to scroll down to them)
    $('#btn-log').onclick = () => { if (!$('#log').classList.toggle('hidden')) { const L = $('#log-list'); L.scrollTop = L.scrollHeight; } };
    // the log as a text file (a player's request): one line per entry, as shown, with what TFMBot considered
    $('#log-dl').onclick = () => {
      const v = this.view, lines = [...document.querySelectorAll('#log-list li')].map((li) => li.innerText.replace(/\s*\n\s*/g, ' · ').trim());
      const head = `TFMBot game log -- ${new Date().toISOString().slice(0, 16).replace('T', ' ')}${v ? ` -- ${this.map?.key || ''}, generation ${v.gen}` : ''}\n\n`;
      const a = h('a'); a.href = URL.createObjectURL(new Blob([head + lines.join('\n') + '\n'], { type: 'text/plain' }));
      a.download = `tfmbot-log-${new Date().toISOString().slice(0, 10)}.txt`; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    // (the help panel has no top-bar button any more -- the tutorial replaces it: the ? key and its ✕ still work)
    // free-form feedback -> the server's feedback log, with the current position attached
    $('#btn-feedback').onclick = () => { $('#feedback').classList.toggle('hidden'); if (!$('#feedback').classList.contains('hidden')) $('#fb-text').focus(); };
    $('#menu-feedback').onclick = () => { $('#menu').classList.add('hidden'); $('#feedback').classList.remove('hidden'); $('#fb-text').focus(); };   // (phones: from the settings menu)
    $('#fb-send').onclick = () => {
      const text = $('#fb-text').value.trim(), btn = $('#fb-send');
      if (!text || btn.disabled) return;
      btn.disabled = true;
      const v = this.view;
      const body = { text, contact: $('#fb-contact').value.trim(), lang: getLang(), build: document.querySelector('script[type=module]')?.src,
        screen: `${innerWidth}x${innerHeight}@${devicePixelRatio}`, game: v && { gen: v.gen, map: v.map, pending: v.pending?.kind, moves: v.moves, human: v.human, ...(this.fbContext ? { annot: this.fbContext } : {}) }, save: this.lastSaveBytes && (() => { const u = this.lastSaveBytes; let bin = ''; for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(bin); })() };
      fetch(new URL('api/feedback', location.href), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
        .then((r) => { if (!r.ok) throw new Error(r.status); $('#fb-text').value = ''; this.fbContext = null; $('#feedback').classList.add('hidden'); this.toast(t('fb.thanks'), '#7dffb0'); })
        .catch(() => this.toast(t('fb.failed'), '#ff8a8a'))
        .finally(() => { btn.disabled = false; });
    };
    $('#btn-menu').onclick = () => $('#menu').classList.toggle('hidden');
    $('#btn-music').onclick = () => { this.audio.unlock(); const on = this.audio.toggleMusic(); $('#btn-music').classList.toggle('off', !on); };
    document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => $('#' + b.dataset.close).classList.add('hidden')));
    $('#btn-new').onclick = () => { $('#menu').classList.add('hidden'); REPLAY != null ? (location.href = location.href.split('?')[0]) : TUTORIAL ? this.tut?.leave() : this.mapChooser(); };   // (a replay: back to your own game; the tutorial: on to a real one) -- the menu closes first (user)
    // the guided game (app/tutorial.js; it keeps its own save, so the game in progress is still there afterwards)
    if ($('#btn-tutorial')) { $('#btn-tutorial').classList.toggle('hidden', !!TUTORIAL || REPLAY != null); $('#btn-tutorial').onclick = () => { location.href = './?tutorial'; }; }
    $('#btn-recent') && ($('#btn-recent').onclick = () => { $('#menu').classList.add('hidden'); this.recentGames(); });
    // the game's seed: a link that deals the same opening again (?seed=)
    const sr = h('div', 'seedrow', `<span class="sl"></span><button class="ghost" id="seed-copy">${esc(t('seed.copy'))}</button>`);
    const fine = $('#menu .fine'); if (fine) fine.before(sr); else $('#btn-new').closest('.row').after(sr);   // (under New game when the fine print is gone)
    // (a random seed is a secret while the game is on: it deals the whole game again in another tab, every future draw
    // included -- tfmc F152 H152.3. Shown once the game is over; a seed the player chose (a ?seed= link) is no secret)
    $('#btn-menu').addEventListener('click', () => { const g = this.dealOf(), live = this.view?.pending?.kind !== D.OVER; const hide = !g || g.seed == null || g.players > 2 || (REPLAY == null && live && !g.chosen); sr.classList.toggle('hidden', hide); sr.querySelector('.sl').textContent = hide ? '' : t('seed.label', { seed: g.seed }); });
    $('#seed-copy').onclick = () => {
      const url = this.seedUrl(false, this.dealOf()); if (!url) return;
      const done = () => this.toast(t('seed.copied'), '#7dffb0');
      (navigator.clipboard?.writeText(url) || Promise.reject()).then(done, () => this.toast(url));
    };
    $('#btn-auto').onclick = () => { $('#menu').classList.add('hidden'); this.closeModal(); (this.feedMarks ||= [])[this.undoN || 0] = (this.feedItems || []).length; this.worker.postMessage({ t: 'autoplay' }); };   // (the log mark an undo of this move cuts back to, as app.answer sets it)
    // "Finish the game for me" (a player; owner: a button buried in the settings): asked first, then TFMBot answers every
    // one of your decisions to the end (worker.js finish); the same button stops it. Not in a replay or the tutorial
    const fin = $('#btn-finish');
    if (fin) {
      fin.hidden = REPLAY != null || !!TUTORIAL;
      fin.onclick = () => {
        $('#menu').classList.add('hidden');
        if (this.finishing) { this.worker.postMessage({ t: 'finish', on: false }); return; }
        if (!this.view || this.view.pending.kind === D.OVER) return;
        this.menuModal((box) => {
          box.appendChild(h('h2', '', esc(t('finish.title'))));
          box.appendChild(h('div', 'sub', esc(t('finish.sub'))));
          const foot = h('div', 'foot'); foot.appendChild(h('div', 'info', ''));
          const no = h('button', 'ghost', esc(t('btn.cancel'))); no.onclick = () => this.closeMenuModal();
          const go = h('button', 'primary', esc(t('finish.go'))); go.onclick = () => { this.closeMenuModal(); this.closeModal(); this.worker.postMessage({ t: 'finish', on: true }); };
          foot.append(no, go); box.appendChild(foot);
        });
      };
    }
    $('#set-sims').onchange = (e) => { localStorage.setItem(SIMS_KEY, e.target.value); this.toast(t('toast.sims', { n: fmtNum(+e.target.value) })); this.worker.postMessage({ t: 'settings', settings: { sims: +e.target.value } }); };
    // graphics quality (board/quality.js): Auto shows the level it is on
    const gfxLabel = () => { const o = $('#set-gfx').options[0]; o.textContent = gfx.setting === 'auto' ? t('gfx.autoLevel', { level: tHas('gfx.' + gfx.level) ? t('gfx.' + gfx.level) : gfx.level }) : t('gfx.auto'); $('#set-gfx').value = gfx.setting; };
    this.gfxLabel = gfxLabel;
    gfxLabel();
    gfx.onChange(gfxLabel);
    // language: the picker lists every language in its own name; switching re-renders in place (the game carries on)
    const ls = $('#set-lang');
    if (ls) {
      ls.innerHTML = LANGS.map(([c, n]) => `<option value="${c}" lang="${c}">${esc(n)}</option>`).join('');
      ls.value = getLang();
      ls.onchange = async (e) => { ls.disabled = true; try { await setLang(e.target.value); } finally { ls.disabled = false; ls.value = getLang(); } };
    }
    onLangChange(() => this.relocalize());
    $('#set-gfx').onchange = (e) => { gfx.choose(e.target.value); gfxLabel(); };
    // board view: 3D globe / 2D map (board/board2d.js). Switching reloads the page -- the game is autosaved
    const bv = h('label', '', `<span data-i18n="menu.board">${esc(t('menu.board'))}</span>
      <select id="set-board"><option value="3d" data-i18n="board.3d">${esc(t('board.3d'))}</option><option value="2d" data-i18n="board.2d">${esc(t('board.2d'))}</option></select>`);
    $('#set-gfx').closest('label').after(bv);
    // frame rate (board/quality.js Pacer): the 3D board's frame cap; remembered
    const fr = h('label', '', `<span data-i18n="menu.fps">${esc(t('menu.fps'))}</span>
      <select id="set-fps">${FPS_MODES.map((m) => `<option value="${m}" data-i18n="fps.${m}">${esc(t('fps.' + m))}</option>`).join('')}</select>`);
    $('#set-gfx').closest('label').after(fr);
    $('#set-fps').value = gfx.pace.mode;
    $('#set-fps').onchange = (e) => gfx.pace.choose(e.target.value);
    const tl = h('label', '', `<span data-i18n="menu.tiles">${esc(t('menu.tiles'))}</span>
      <select id="set-tiles"><option value="standard" data-i18n="tiles.standard">${esc(t('tiles.standard'))}</option><option value="varied" data-i18n="tiles.varied">${esc(t('tiles.varied'))}</option></select>`);
    bv.after(tl);
    // card size and animation speed; both remembered
    const opt = (v, k) => `<option value="${v}" data-i18n="${k}">${esc(t(k))}</option>`;
    const cz = h('label', '', `<span data-i18n="menu.cards">${esc(t('menu.cards'))}</span>
      <select id="set-cards">${opt('xs', 'cards.xs')}${opt('small', 'cards.small')}${opt('normal', 'cards.normal')}${opt('large', 'cards.large')}${opt('xl', 'cards.xl')}</select>`);
    tl.after(cz);
    const fz = h('label', '', `<span data-i18n="menu.fontSize">${esc(t('menu.fontSize'))}</span>
      <select id="set-font">${opt('small', 'cards.small')}${opt('normal', 'cards.normal')}${opt('large', 'cards.large')}${opt('xl', 'cards.xl')}</select>`);
    cz.after(fz);
    const pz = h('label', '', `<span data-i18n="menu.panels">${esc(t('menu.panels'))}</span>
      <select id="set-panels">${opt('row', 'panels.row')}${opt('stack', 'panels.stack')}</select>`);
    fz.after(pz);
    // the win chance: on by default on desktop, off on phones (space, and no evaluator request unless asked for); a
    // choice made is kept, on any device ('odds'; the older phones-only 'phoneOdds' opt-in carries over)
    const po = h('label', '', `<input type="checkbox" id="set-odds"> <span data-i18n="menu.odds">${esc(t('menu.odds'))}</span>`);
    pz.after(po);
    const ca = h('label', '', `<input type="checkbox" id="set-cardart"> <span data-i18n="menu.cardArt">${esc(t('menu.cardArt'))}</span>`);
    po.after(ca);
    const fv = festiveSetting(); if (fv) ca.after(fv);      // (the holiday look: in season only)
    installFestive({ low: () => gfx.level === 'low' }); gfx.relief = calmFestive;
    $('#set-cardart').checked = cardArtOn();
    $('#set-cardart').onchange = (e) => setCardArt(e.target.checked);
    this.oddsPref();
    document.body.classList.toggle('show-odds', this.oddsOn);
    $('#set-odds').checked = this.oddsOn;
    $('#set-odds').onchange = (e) => {
      this.oddsOn = e.target.checked;
      try { localStorage.setItem('odds', this.oddsOn ? '1' : '0'); } catch {}
      document.body.classList.toggle('show-odds', this.oddsOn);
      if (this.oddsOn) { this.evalKey = null; this.evalIfTurnStart(); } else $('#odds')?.remove();
    };
    $('#set-panels').value = this.panels || 'row';
    $('#set-panels').onchange = (e) => { try { localStorage.setItem('panels', e.target.value); } catch {} this.setPanels(e.target.value); };
    $('#set-cards').value = this.cardSize;
    $('#set-font').value = this.fontSize;
    $('#set-font').onchange = (e) => { try { localStorage.setItem('fontSize', e.target.value); } catch {} this.setFontSize(e.target.value); };
    $('#set-cards').onchange = (e) => { try { localStorage.setItem('cardSize', e.target.value); } catch {} this.setCardSize(e.target.value); };
    const an = h('label', '', `<span data-i18n="menu.anim">${esc(t('menu.anim'))}</span>
      <select id="set-anim">${opt('slow', 'anim.slow')}${opt('normal', 'anim.normal')}${opt('fast', 'anim.fast')}${opt('vfast', 'anim.vfast')}${opt('instant', 'anim.instant')}</select>`);
    cz.after(an);
    if (REPLAY != null) an.classList.add('hidden');          // (a replay has its own speed control)
    this.menuTabs();
    $('#set-anim').value = this.animSpeed;
    $('#set-anim').onchange = (e) => { try { localStorage.setItem('animSpeed', e.target.value); } catch {} this.setAnimSpeed(e.target.value); };
    if (this.map2d) tl.classList.add('hidden');                // (the globe's tile art)
    $('#set-tiles').value = this.board.variedTiles ? 'varied' : 'standard';
    $('#set-tiles').onchange = (e) => {
      try { localStorage.setItem('tileset', e.target.value); } catch {}
      this.board.variedTiles = e.target.value === 'varied';
      this.board.tileArt?.applyStage(); this.board.tileArt?.refresh();     // (the tiles whose look changes are rebuilt in place)
      this.board.syncBadges?.();
    };
    if (this.map2d) $('#set-gfx').closest('label').classList.add('hidden');   // (graphics quality is the globe's)
    if (this.map2d) fr.classList.add('hidden');                 // (and the frame cap)
    $('#set-board').value = this.map2d ? '2d' : '3d';
    $('#set-board').onchange = (e) => {
      try { localStorage.setItem('boardView', e.target.value); } catch {}
      this.toast(t('toast.boardView'));
      const u = new URL(location.href); u.searchParams.delete('board'); u.searchParams.delete('new');
      setTimeout(() => location.replace(u.href), 400);
    };
    if (this.map2d) { const hg = document.querySelector('[data-i18n-html="help.globe"]'); if (hg) { hg.dataset.i18nHtml = 'help.map2d'; hg.innerHTML = t('help.map2d'); } }
    // one-button confirmations of a choice with a single legal answer (default on); off: applied, with a toast (a player)
    try { $('#set-confirm1').checked = localStorage.getItem('confirm1') !== '0'; } catch {}
    $('#set-confirm1').onchange = (e) => { try { localStorage.setItem('confirm1', e.target.checked ? '1' : '0'); } catch {} };
    // a confirm before passing for the generation (default off; a player: a pass went in by accident when going fast)
    try { $('#set-confirmpass').checked = localStorage.getItem('confirmPass') === '1'; } catch {}
    $('#set-confirmpass').onchange = (e) => { try { localStorage.setItem('confirmPass', e.target.checked ? '1' : '0'); } catch {} };
    $('#set-autoconf').onchange = (e) => { localStorage.setItem('autoConfirm', e.target.checked ? '1' : '0'); this.worker.postMessage({ t: 'settings', settings: { autoConfirm: e.target.checked } }); };
    $('#set-music').value = Math.round(this.audio.musicVol * 100);
    $('#set-sfx').value = Math.round(this.audio.sfxVol * 100);
    $('#set-music').oninput = (e) => this.audio.setMusic(e.target.value / 100);
    $('#set-sfx').oninput = (e) => { this.audio.setSfx(e.target.value / 100); this.audio.tick(); };
    $('#btn-music').classList.toggle('off', !this.audio.musicOn);
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { this.closeZoom(); this.hideTableau(); $('#help').classList.add('hidden'); if (this.flow) this.cancelFlow(); }
      if (e.key === '?') $('#help').classList.toggle('hidden');
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') $('#btn-undo').click();
      if (e.key === 'Enter' && this.awaitingConfirm && !e.target.closest?.('button, a, input, textarea, select, .card')) $('#btn-confirm').click();
      if (e.key === 'h' && !e.ctrlKey) this.board.resetView();
    });
    document.addEventListener('pointerdown', (e) => {
      const tb = $('#tableau');
      if (!tb.classList.contains('hidden') && !tb.contains(e.target) && !e.target.closest('.pb')) this.hideTableau();
    });
    // phone portrait: actions drawer
    const tog = h('button', 'ghost', esc(t('btn.actions')));
    tog.id = 'actions-toggle';                      // (in the turn-control row, beside undo / pass / 💡 -- never over other content)
    tog.onclick = () => { const open = $('#actions').classList.toggle('open'); tog.textContent = t(open ? 'btn.closeDrawer' : 'btn.actions'); };
    $('#turnctl .ctl').insertBefore(tog, $('#btn-hint'));
    // a tap anywhere outside the open drawer closes it (user) -- and does nothing else (eatPress): it can't also play a
    // card, pick a hex or answer a dialog. Taps inside the drawer, and on its toggle, work as before
    this.eatUntil = 0;
    const eat = (e) => {
      if (!(performance.now() <= this.eatUntil)) return;
      if (e.pointerId != null && e.type.startsWith('pointer') && e.pointerId !== this.eatId) return;   // (another finger: its own press)
      e.stopImmediatePropagation();
      if (e.cancelable && !e.type.startsWith('pointer')) e.preventDefault();
      if (e.type === 'pointerup' || e.type === 'pointercancel') this.eatUntil = Math.min(this.eatUntil, performance.now() + 450);   // (its click and emulated mouse events follow at once)
      if (e.type === 'click') this.eatUntil = 0;
    };
    for (const k of ['pointermove', 'pointerup', 'pointercancel', 'pointerover', 'pointerout', 'pointerenter', 'pointerleave', 'mouseover', 'mouseout', 'mouseenter', 'mouseleave', 'mousemove', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu']) addEventListener(k, eat, true);
    addEventListener('pointerdown', (e) => {
      if (!$('#actions').classList.contains('open')) return;
      if (!matchMedia(PHONE_DRAWER).matches) return this.closeDrawer();   // (turned sideways: the panel is no drawer there)
      if (e.target.closest?.('#actions, #actions-toggle')) return;
      this.closeDrawer();
      this.eatPress(e);
    }, true);
    // the top bar's turn status: a tap says it in full (the long text the #status line used to show)
    $('#tstat').onclick = () => this.toast($('#status-text').textContent);
    document.addEventListener('contextmenu', (e) => { if (e.target.closest('#gl')) e.preventDefault(); });
  }

  // the press that closed a popover (the Actions drawer, the standard projects picker: a capturing pointerdown listener) does
  // nothing else -- it, its moves, its release, its click and a touch's emulated mouse events are kept from what is under it
  eatPress(e) {
    e.stopImmediatePropagation(); e.preventDefault();
    this.eatId = e.pointerId; this.eatUntil = performance.now() + 8000;   // (until it is let go)
  }
  closeDrawer() {
    $('#actions').classList.remove('open');
    const tog = $('#actions-toggle'); if (tog) tog.textContent = t('btn.actions');
  }

  // the language changed (i18n.js has already re-applied the static page text): redraw
  // everything built from strings. The game, the open flow and the log carry on (log
  // lines already written stay in the language they were written in).
  relocalize() {
    this.gfxLabel?.();
    this.board.relabel?.();                         // hex names on the globe
    const tog = $('#actions-toggle'); if (tog) tog.textContent = t($('#actions').classList.contains('open') ? 'btn.closeDrawer' : 'btn.actions');
    for (const k of ['temp', 'oxy', 'ocean']) { const c = $(`#t-${k} .cells`); if (c) c.innerHTML = ''; }
    this.tracksBuilt = false;
    $('#tf-done')?.remove();
    $('#odds')?.remove(); this.evalKey = null;
    if (!this.view) return;
    this.renderAll();
    this.evalIfTurnStart();
    if (!$('#tableau').classList.contains('hidden') && this.tableauPid != null) this.showTableau(this.tableauPid);
    if (!$('#zoom').classList.contains('hidden')) this.closeZoom();
    const modalOpen = !$('#modal').classList.contains('hidden');
    if (this.choosingMap) this.mapChooser(this.mapFirstRun);
    else if (modalOpen && this.view.pending.kind === D.OVER) { this.closeModal(); this.gameOver(); }
    else if (!this.flow) this.setupDecision();
    else this.cancelFlow();   // a half-made move starts over in the new language
  }
}
