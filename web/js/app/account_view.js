// account_view.js -- the title's Account & stats page (title.js titleScreen('account')): sign in / create an account / reset
// the password, and, signed in, the player's statistics, game history and account settings.
// it was a
// page of its own (account/index.html, now gone: /account redirects here, the emails' #verify= / #reset= links too); it is
// a title page like the others now -- the same backdrop, headings and panels, Done / Esc / the browser's Back to the menu.
// English only, as the page was. The server API is unchanged (server_acct.mjs: api/account/*).
import { syncSettings, localSettings } from './settings_sync.js';
import { esc } from '../dom.js';

const MAPS = { 0: 'Tharsis', 1: 'Hellas', 2: 'Elysium', 7: 'Vastitas Borealis' };
const pct = (a, n) => (n ? Math.round((100 * a) / n) + '%' : '—');
const HIST_HEAD = '<thead><tr><th scope="col">Date</th><th scope="col">Map</th><th scope="col" class="num">Players</th><th scope="col" class="num">Bot sims</th><th scope="col">Corporation</th><th scope="col">Result</th><th scope="col" class="num">Your VP</th><th scope="col" class="num">Others</th><th scope="col" class="num">Gens</th><th scope="col" class="num">Rating</th><th scope="col">Replay</th></tr></thead>';

const MARKUP = `
  <p id="ac-loading" class="t-sub">Loading…</p>
  <section id="ac-auth" class="t-set ac-narrow hidden" aria-labelledby="ac-auth-h">
    <h2 id="ac-auth-h">Your TFMBot account</h2>
    <p class="t-setdesc">You don't need an account to play against TFMBot. An account keeps every game you finish, your statistics and your rating, on any device, and is needed for multiplayer.</p>
    <div class="ac-tabs" role="tablist" aria-label="Account">
      <button role="tab" id="ac-t-login" type="button" aria-controls="ac-f-login" aria-selected="true">Sign in</button>
      <button role="tab" id="ac-t-signup" type="button" aria-controls="ac-f-signup" aria-selected="false" tabindex="-1">Create account</button>
      <button role="tab" id="ac-t-forgot" type="button" aria-controls="ac-f-forgot" aria-selected="false" tabindex="-1">Forgot password</button>
    </div>
    <form id="ac-f-login" role="tabpanel" aria-labelledby="ac-t-login" novalidate>
      <label for="li-email">Email</label><input id="li-email" type="email" autocomplete="email" required>
      <label for="li-pw">Password</label><input id="li-pw" type="password" autocomplete="current-password" required>
      <div class="ac-row"><button class="primary" type="submit">Sign in</button></div>
    </form>
    <form id="ac-f-signup" role="tabpanel" aria-labelledby="ac-t-signup" class="hidden" novalidate>
      <label for="su-name">Display name (3–20 letters, digits, spaces, _ - .)</label><input id="su-name" type="text" autocomplete="nickname" maxlength="20" required>
      <label for="su-email">Email</label><input id="su-email" type="email" autocomplete="email" required>
      <label for="su-pw">Password (at least 10 characters)</label><input id="su-pw" type="password" autocomplete="new-password" minlength="10" required>
      <p class="ac-note">We email you a link to confirm the address. Your email is never shown to anyone.</p>
      <div class="ac-row"><button class="primary" type="submit">Create account</button></div>
    </form>
    <form id="ac-f-forgot" role="tabpanel" aria-labelledby="ac-t-forgot" class="hidden" novalidate>
      <label for="fo-email">Email</label><input id="fo-email" type="email" autocomplete="email" required>
      <div class="ac-row"><button class="primary" type="submit">Email me a reset link</button></div>
    </form>
    <form id="ac-f-reset" class="hidden" novalidate>
      <h3>Choose a new password</h3>
      <label for="re-pw">New password (at least 10 characters)</label><input id="re-pw" type="password" autocomplete="new-password" minlength="10" required>
      <div class="ac-row"><button class="primary" type="submit">Set password and sign in</button></div>
    </form>
    <div id="ac-auth-msg" class="ac-msg" role="status" aria-live="polite"></div>
  </section>
  <section id="ac-me" class="hidden">
    <div class="ac-who">
      <h2 id="ac-me-name"></h2>
      <div class="ac-row">
        <button id="ac-b-import" class="ghost" type="button">Add the games played in this browser</button>
        <button id="ac-l-settings" class="ghost" type="button">Account settings</button>
      </div>
    </div>
    <div id="ac-import-msg" class="ac-msg" role="status" aria-live="polite"></div>
    <div class="ac-cards" id="ac-headline"></div>
    <div id="ac-empty" class="t-set hidden"><p class="t-setdesc">No finished games against TFMBot yet. Every game you finish against TFMBot while signed in is added here, with its replay. Games you played in this browser before signing up can be added with the button above.</p></div>
    <div class="t-set hidden" id="ac-mp-panel"><h2>Multiplayer</h2><div class="ac-cards" id="ac-mp-head"></div><div class="ac-tablewrap" id="ac-mp-hist"></div><p class="ac-note">Played against other players from <a href="./lobby">the lobby</a>. The rating here is between players only, and the server checks every move.</p></div>
    <div id="ac-stats-body">
      <div class="t-sets">
        <div class="t-set"><h2>Rating against TFMBot</h2><div id="ac-elo-chart" role="img" aria-label="Rating over time"></div><p class="ac-note">Each TFMBot strength counts as a fixed opponent. Games against TFMBot run in your browser, so this rating is for you; ratings from multiplayer games are checked by the server.</p></div>
        <div class="t-set"><h2>Where your points come from</h2><p class="t-setdesc">Average per game.</p><div id="ac-vpb"></div></div>
        <div class="t-set"><h2>By TFMBot strength</h2><p class="t-setdesc">Its search sims.</p><div class="ac-tablewrap" id="ac-by-sims"></div></div>
        <div class="t-set"><h2>By map</h2><div class="ac-tablewrap" id="ac-by-map"></div></div>
        <div class="t-set"><h2>By number of players</h2><div class="ac-tablewrap" id="ac-by-players"></div></div>
        <div class="t-set"><h2>Colonies</h2><div class="ac-tablewrap" id="ac-by-colonies"></div></div>
        <div class="t-set"><h2>Your corporations</h2><div class="ac-tablewrap" id="ac-by-corp"></div></div>
        <div class="t-set"><h2>By month</h2><div class="ac-tablewrap" id="ac-by-month"></div><h2 class="ac-h2b">Milestones you claimed</h2><div class="ac-tablewrap" id="ac-ms"></div></div>
      </div>
      <div class="t-set ac-wide"><h2>Game history</h2><div class="ac-tablewrap" id="ac-history"></div><div class="ac-row"><button id="ac-b-more" class="ghost hidden" type="button">Show more</button></div></div>
    </div>
    <div class="t-set ac-wide" id="ac-settings" tabindex="-1">
      <h2>Account settings</h2>
      <p class="t-setdesc" id="ac-me-email"></p>
      <details><summary>Change display name</summary>
        <form id="ac-f-name" novalidate><p class="ac-note" id="ac-name-rule">You can change your display name once a month.</p><label for="nm">New name</label><input id="nm" type="text" maxlength="20" required><div class="ac-row"><button class="ghost" type="submit">Save name</button></div></form></details>
      <details><summary>Change email</summary>
        <form id="ac-f-email" novalidate><label for="em">New email</label><input id="em" type="email" autocomplete="email" required>
        <label for="em-pw">Your password</label><input id="em-pw" type="password" autocomplete="current-password" required>
        <div class="ac-row"><button class="ghost" type="submit">Send a confirmation link</button></div></form></details>
      <details><summary>Change password</summary>
        <form id="ac-f-pw" novalidate><label for="pw-old">Current password</label><input id="pw-old" type="password" autocomplete="current-password" required>
        <label for="pw-new">New password (at least 10 characters)</label><input id="pw-new" type="password" autocomplete="new-password" minlength="10" required>
        <div class="ac-row"><button class="ghost" type="submit">Change password</button></div><p class="ac-note">This signs you out everywhere else.</p></form></details>
      <details><summary>Delete account</summary>
        <form id="ac-f-del" novalidate><p class="ac-note">Your email, password, games and statistics are removed for good.</p>
        <label for="del-pw">Your password</label><input id="del-pw" type="password" autocomplete="current-password" required>
        <div class="ac-row"><button type="submit" class="ac-danger">Delete my account</button></div></form></details>
      <div class="ac-row"><button id="ac-b-out" class="ghost" type="button">Sign out</button><button id="ac-b-outall" class="ghost" type="button">Sign out everywhere</button></div>
      <div id="ac-set-msg" class="ac-msg" role="status" aria-live="polite"></div>
    </div>
  </section>`;

// mount the page into `box` (the title page's wrap). hash: the address's fragment the visit came with (#verify=…, #reset=…,
// #signup, #forgot, #settings: the emails' links and the game's own); app: card names (app.db, once the engine is up)
export function mountAccount(box, app, hash = '') {
  box.insertAdjacentHTML('beforeend', MARKUP);
  const $ = (s) => box.querySelector(s);
  let csrf = null, me = null, histOff = 0, resetTok = null;
  const anon = (() => { try { const a = localStorage.getItem('tfmweb.anon'); return /^[0-9a-f]{32}$/.test(a || '') ? a : null; } catch { return null; } })();
  // (the corporations' names: sent with the stats -- no waiting for the game engine -- else the game's own card list)
  const CORPS = {};
  const cardName = (id) => (id < 0 || id == null ? '—' : CORPS[id] || (app.db ? app.db.lname(id) : `#${id}`));
  // the last stats this browser
  // saw are shown at once, then the fresh ones replace them (stale-while-revalidate); per browser, the player's own; cleared on
  // signing out
  const CACHE = 'tfmweb.acctCache';
  const cache = (v) => { try { if (v) localStorage.setItem(CACHE, JSON.stringify(v)); else localStorage.removeItem(CACHE); } catch {} };
  const cached = () => { try { return JSON.parse(localStorage.getItem(CACHE) || 'null'); } catch { return null; } };
  const alive = () => box.isConnected;
  async function api(op, body) {
    const opt = body ? { method: 'POST', headers: { 'content-type': 'application/json', ...(csrf ? { 'x-csrf': csrf } : {}) }, body: JSON.stringify(body), credentials: 'same-origin' } : { credentials: 'same-origin' };
    let r;
    try { r = await fetch('api/account/' + op, opt); } catch { return { error: 'net', msg: 'No connection: try again.' }; }
    const j = await r.json().catch(() => ({}));
    if (r.status === 429) return { error: 'rate', msg: j.error && j.error.length > 12 ? j.error : 'Too many tries: wait a little and try again.' };
    return r.ok ? j : { error: j.error || r.status, msg: j.msg || j.error || 'Something went wrong.' };
  }
  const say = (el, text, ok) => { const m = $(el); if (!m) return; m.textContent = text || ''; m.className = 'ac-msg ' + (ok ? 'ok' : 'err'); };
  // tabs (keyboard: arrows move between them)
  const tabs = ['login', 'signup', 'forgot'];
  const showTab = (t, focus) => {
    for (const x of tabs) { const b = $('#ac-t-' + x); b.setAttribute('aria-selected', String(x === t)); b.tabIndex = x === t ? 0 : -1; $('#ac-f-' + x).classList.toggle('hidden', x !== t); }
    $('#ac-f-reset').classList.add('hidden'); say('#ac-auth-msg', '');
    if (focus) $('#ac-t-' + t).focus();
  };
  tabs.forEach((t, i) => {
    $('#ac-t-' + t).onclick = () => showTab(t);
    $('#ac-t-' + t).onkeydown = (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); showTab(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length], true); } };
  });
  const busy = async (form, fn) => { const b = form.querySelector('button[type=submit]'); b.disabled = true; try { await fn(); } finally { b.disabled = false; } };
  const onForm = (id, fn) => { $(id).onsubmit = (e) => { e.preventDefault(); busy(e.target, fn); }; };
  onForm('#ac-f-login', async () => {
    const r = await api('login', { email: $('#li-email').value, password: $('#li-pw').value, anon });
    if (r.error) return say('#ac-auth-msg', r.msg);
    csrf = r.csrf; $('#li-pw').value = ''; await boot();
  });
  onForm('#ac-f-signup', async () => {
    const r = await api('signup', { name: $('#su-name').value, email: $('#su-email').value, password: $('#su-pw').value, anon, settings: localSettings() });
    if (r.error) return say('#ac-auth-msg', r.msg);
    $('#su-pw').value = '';
    say('#ac-auth-msg', 'Check your email: we have sent a link to confirm the address (look in spam too). The link signs you in.', true);
  });
  onForm('#ac-f-forgot', async () => {
    const r = await api('forgot', { email: $('#fo-email').value });
    if (r.error) return say('#ac-auth-msg', r.msg);
    say('#ac-auth-msg', 'If that address has an account, a reset link is on its way. It works for 30 minutes.', true);
  });
  onForm('#ac-f-reset', async () => {
    const r = await api('reset', { token: resetTok, password: $('#re-pw').value });
    if (r.error) return say('#ac-auth-msg', r.msg);
    csrf = r.csrf; $('#re-pw').value = ''; await boot();
  });
  // account settings
  onForm('#ac-f-name', async () => { const r = await api('name', { name: $('#nm').value }); if (r.error) return say('#ac-set-msg', r.msg); say('#ac-set-msg', 'Name saved.', true); await boot(); });
  onForm('#ac-f-email', async () => { const r = await api('email', { email: $('#em').value, password: $('#em-pw').value }); $('#em-pw').value = ''; if (r.error) return say('#ac-set-msg', r.msg); say('#ac-set-msg', 'Check the new address for a confirmation link.', true); });
  onForm('#ac-f-pw', async () => { const r = await api('password', { old: $('#pw-old').value, password: $('#pw-new').value }); $('#pw-old').value = $('#pw-new').value = ''; if (r.error) return say('#ac-set-msg', r.msg); csrf = r.csrf; say('#ac-set-msg', 'Password changed. Other devices are signed out.', true); });
  $('#ac-f-del').onsubmit = (e) => { e.preventDefault(); if (!confirm('Delete your account, games and statistics for good?')) return; busy(e.target, async () => { const r = await api('delete', { password: $('#del-pw').value }); $('#del-pw').value = ''; if (r.error) return say('#ac-set-msg', r.msg); csrf = null; await boot(); say('#ac-auth-msg', 'Your account was deleted.', true); }); };
  $('#ac-b-out').onclick = async () => { await api('logout', {}); csrf = null; cache(null); await boot(); };
  $('#ac-b-outall').onclick = async () => { await api('logout_all', {}); csrf = null; cache(null); await boot(); };
  $('#ac-l-settings').onclick = () => { const s = $('#ac-settings'); s.scrollIntoView({ behavior: 'smooth', block: 'start' }); s.focus({ preventScroll: true }); };
  $('#ac-b-import').onclick = async () => {
    if (!anon) return say('#ac-import-msg', 'This browser has no earlier games on record.');
    const r = await api('import', { anon });
    if (r.error) return say('#ac-import-msg', r.msg);
    say('#ac-import-msg', r.done ? 'This browser’s games were already added.' : 'Looking for this browser’s earlier games… the page refreshes in a moment.', true);
    if (!r.done) setTimeout(() => alive() && loadStats(), 8000);
  };
  // ---- stats ----
  const aggTable = (rows, label, fmtKey) => {
    if (!rows.length) return '<p class="ac-note">No games yet.</p>';
    return `<table><thead><tr><th scope="col">${esc(label)}</th><th scope="col" class="num">Games</th><th scope="col" class="num">Won</th><th scope="col" class="num">Win rate</th><th scope="col" class="num">Avg VP</th><th scope="col" class="num">Avg margin</th></tr></thead><tbody>${
      rows.map((r) => `<tr><td>${esc(fmtKey(r.k))}</td><td class="num">${r.n}</td><td class="num">${r.w}</td><td class="num">${pct(r.w + r.t / 2, r.n)}</td><td class="num">${r.vp}</td><td class="num ${r.margin >= 0 ? 'win' : 'loss'}">${r.margin > 0 ? '+' : ''}${r.margin}</td></tr>`).join('')}</tbody></table>`;
  };
  const eloChart = (pts) => {
    const el = $('#ac-elo-chart');
    if (pts.length < 2) { el.innerHTML = '<p class="ac-note">The chart starts after two games.</p>'; return; }
    const W = 520, H = 180, P = 32;
    const ys = pts.map((p) => p[1]), lo = Math.min(...ys) - 10, hi = Math.max(...ys) + 10;
    const x = (i) => P + ((W - P - 8) * i) / (pts.length - 1), y = (v) => H - 20 - ((H - 30) * (v - lo)) / (hi - lo || 1);
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[1]).toFixed(1)}`).join('');
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" preserveAspectRatio="none" aria-hidden="true"><line x1="${P}" x2="${W - 8}" y1="${y(1200)}" y2="${y(1200)}" stroke="#2b3b4a" stroke-dasharray="4 4"/><path d="${d}" fill="none" stroke="#ffb36b" stroke-width="2"/>
      <text x="2" y="${y(hi - 10) + 4}">${hi - 10}</text><text x="2" y="${y(lo + 10) + 4}">${lo + 10}</text><text x="${P}" y="${H - 4}">game 1</text><text x="${W - 60}" y="${H - 4}">game ${pts.length}</text></svg>`;
    el.setAttribute('aria-label', `Rating over ${pts.length} games: from ${pts[0][1]} to ${pts[pts.length - 1][1]}, peak ${Math.max(...ys)}`);
  };
  const histRows = (gs) => gs.map((g) => {
    const res = g.tie && g.rank === 1 ? 'Tie' : g.rank === 1 ? 'Won' : g.scores.length > 2 ? `#${g.rank}` : 'Lost';
    const opp = g.scores.map((v, i) => (i === g.seat ? null : v)).filter((v) => v != null).join(' / ');
    return `<tr><td>${esc(new Date(g.at).toLocaleDateString())}</td><td>${esc(MAPS[g.map] || '?')}${g.colonies ? ' · Colonies' : ''}</td><td class="num">${g.np}</td><td class="num">${g.sims ?? '—'}</td><td>${esc(cardName(g.corps[g.seat]))}</td>
      <td class="${res === 'Won' ? 'win' : res === 'Tie' ? '' : 'loss'}">${res}</td><td class="num">${g.vp}</td><td class="num">${esc(opp)}</td><td class="num">${g.gens ?? ''}</td>
      <td class="num">${g.elo_d == null ? '' : (g.elo_d > 0 ? '+' : '') + g.elo_d}</td><td>${g.replay ? `<a href="./?replay=${encodeURIComponent(g.replay)}">Replay</a>` : ''}</td></tr>`;
  }).join('');
  const stat = ([v, l]) => `<div class="ac-stat"><b>${esc(v)}</b><span>${esc(l)}</span></div>`;
  // the stats and the first page of the game history, fetched together (or the cached copy's)
  async function loadStats(pre) {
    const [s, g] = pre || await Promise.all([api('stats'), api('games?offset=0&limit=50')]);
    if (!s || s.error || !alive()) return;
    Object.assign(CORPS, s.names || {});
    const t = s.totals, u = s.user;
    $('#ac-empty').classList.toggle('hidden', t.games > 0);
    $('#ac-stats-body').classList.toggle('hidden', t.games === 0);
    $('#ac-headline').innerHTML = [
      [u.elo_bot, 'Rating vs TFMBot'], [t.peak_elo, 'Peak rating'], [t.games, 'Games finished'], [pct(t.wins + t.ties / 2, t.games), `Win rate (${t.wins} won, ${t.ties} tied)`],
      [t.avg_vp, 'Average VP'], [t.best_vp, 'Best score'], [(t.avg_margin > 0 ? '+' : '') + t.avg_margin, 'Average margin vs the best bot'],
      [t.streak, `Current win streak (best ${t.best_streak})`], [t.avg_gens, 'Average generations'], [t.avg_tr, 'Average final TR'], [t.avg_cards, 'Cards played per game'],
    ].map(stat).join('');
    eloChart(s.elo_history);
    const vb = s.vpb, tot = Object.values(vb).reduce((a, b) => a + b, 0) || 1, NAMES = { tr: 'Terraform rating', cards: 'Cards', green: 'Greeneries', city: 'Cities', ms: 'Milestones', aw: 'Awards' };
    $('#ac-vpb').innerHTML = `<table><tbody>${Object.keys(NAMES).map((k) => `<tr><td>${NAMES[k]}</td><td class="num">${vb[k]}</td><td style="width:50%"><span class="ac-bar" style="width:${Math.round((100 * vb[k]) / tot)}%"></span></td></tr>`).join('')}</tbody></table>`;
    $('#ac-by-sims').innerHTML = aggTable(s.by_sims.sort((a, b) => a.k - b.k), 'Sims', (k) => k);
    $('#ac-by-map').innerHTML = aggTable(s.by_map, 'Map', (k) => MAPS[k] || k);
    $('#ac-by-players').innerHTML = aggTable(s.by_players.sort((a, b) => a.k - b.k), 'Players', (k) => k);
    $('#ac-by-colonies').innerHTML = aggTable(s.by_colonies, 'Colonies', (k) => (k ? 'With Colonies' : 'Without'));
    $('#ac-by-corp').innerHTML = aggTable(s.by_corp.slice(0, 25), 'Corporation', cardName);
    $('#ac-by-month').innerHTML = aggTable(s.by_month.sort((a, b) => (a.k < b.k ? 1 : -1)), 'Month', (k) => k);
    $('#ac-ms').innerHTML = s.milestones.length ? `<table><tbody>${s.milestones.map((m) => `<tr><td>${esc(m.k)}</td><td class="num">${m.n}</td></tr>`).join('')}</tbody></table>` : '<p class="ac-note">None yet.</p>';
    const mp = s.mp || { games: 0, wins: 0, elo: 1200, recent: [] };
    $('#ac-mp-panel').classList.toggle('hidden', !mp.games);
    $('#ac-mp-head').innerHTML = [[mp.elo, 'Rating vs players'], [mp.games, 'Multiplayer games'], [pct(mp.wins, mp.games), `Win rate (${mp.wins} won)`]].map(stat).join('');
    $('#ac-mp-hist').innerHTML = mp.recent.length ? `<table>${HIST_HEAD.replace('Bot sims', 'Bots')}<tbody>${histRows(mp.recent)}</tbody></table>` : '<p class="ac-note">No multiplayer games yet.</p>';
    histOff = 0; $('#ac-history').innerHTML = `<table>${HIST_HEAD}<tbody id="ac-hist-body"></tbody></table>`;
    if (g) showHistory(g); else await moreHistory();
  }
  const moreHistory = async () => showHistory(await api(`games?offset=${histOff}&limit=50`));
  function showHistory(r) {
    if (!r || r.error || !alive()) return;
    Object.assign(CORPS, r.names || {});
    $('#ac-hist-body').insertAdjacentHTML('beforeend', histRows(r.games));
    histOff += r.games.length;
    $('#ac-b-more').classList.toggle('hidden', histOff >= r.total);
  }
  $('#ac-b-more').onclick = moreHistory;
  // who is signed in, then the stats and the history together -- all three at once when this browser was signed in before (a
  // cached copy: no requests a signed-out visitor would only have refused)
  async function boot() {
    const pre = !!cached();
    const [r, s0, g0] = await Promise.all([api('me'), pre && api('stats'), pre && api('games?offset=0&limit=50')]);
    if (!alive()) return;
    if (r.error) { if (!me) $('#ac-loading').textContent = r.msg; return; }   // (offline: the cached copy, if any, stays)
    if (r.csrf) csrf = r.csrf;
    syncSettings(r);   // (signed in or out just now: the account's settings in, this browser's extra ones up)
    showMe(r.user || null);
    if (!me) { cache(null); return; }
    const [s, g] = s0 && !s0.error ? [s0, g0] : await Promise.all([api('stats'), api('games?offset=0&limit=50')]);
    if (!alive()) return;
    if (!s.error) cache({ me, s, g: g.error ? null : g });
    await loadStats([s, g.error ? null : g]);
  }
  function showMe(u) {
    me = u;
    $('#ac-loading').classList.add('hidden');
    $('#ac-auth').classList.toggle('hidden', !!me);
    $('#ac-me').classList.toggle('hidden', !me);
    if (!me) return;
    $('#ac-me-name').textContent = me.name;
    $('#ac-me-email').textContent = `Signed in as ${me.email}`;
    // (once a month: the date of the next change while it is not yet possible, the form off until then)
    const nx = me.nameNext ? new Date(me.nameNext).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : null;
    $('#ac-name-rule').textContent = nx ? `You can change your display name once a month. Your next change is possible on ${nx}.` : 'You can change your display name once a month: after a change, the next one is possible 30 days later.';
    for (const x of $('#ac-f-name').querySelectorAll('input, button')) x.disabled = !!nx;
  }
  { const c = cached(); if (c?.me && c.s) { showMe(c.me); loadStats([c.s, c.g]); } }
  // the emails' links: #verify=…, #reset=… (the token in the fragment: never sent to a server log), and #forgot, #signup, #settings
  (async () => {
    const [k, v] = String(hash || '').replace(/^#/, '').split('=');
    if (k === 'verify' && v) {
      const r = await api('verify', { token: v });
      if (!r.error) csrf = r.csrf;
      await boot();
      if (r.error) say('#ac-auth-msg', r.msg); else say('#ac-import-msg', 'Email confirmed: welcome! Your earlier games from this browser are being added.', true);
      return;
    }
    await boot();
    if (!alive()) return;
    if (k === 'reset' && v && !me) { resetTok = v; for (const x of tabs) $('#ac-f-' + x).classList.add('hidden'); $('#ac-f-reset').classList.remove('hidden'); $('#re-pw').focus(); }
    else if ((k === 'forgot' || k === 'signup') && !me) showTab(k, true);
    else if (k === 'settings' && me) $('#ac-l-settings').click();
  })();
}
