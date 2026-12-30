// lobby_view.js -- the title's Multiplayer page (title.js titleScreen('lobby')): your games, invitations, your tables and the
// public ones; creating a table (seats: players or TFMBots, board, rules, time, who can join); a table (its seats, its link,
// inviting a friend, start / join / leave); friends.
// it was a page of
// its own (lobby/index.html, now gone: /lobby redirects here, a table's link -- lobby#t=<id> -- too); a title page like the
// others now: the same backdrop, headings and panels, Done / Esc / the browser's Back to the menu. It shares the account page's
// form styles (account_view.js: .acct). English only, as the page was. The server API is unchanged (server_mp.mjs: api/mp/*).
import { esc } from '../dom.js';
import { SIMS_OPTIONS } from '../sims.js';

const MAPS = { 0: 'Tharsis', 1: 'Hellas', 2: 'Elysium', 7: 'Vastitas Borealis' };
const TIMERS = { standard: 'Standard (3 min / 1 min)', fast: 'Fast (2 min / 1 min)', relaxed: 'Relaxed (5 min / 3 min)', corr: 'Correspondence (24 h)', none: 'Untimed' };
const timerText = (t) => (t.preset === 'custom' ? `Custom (${Math.round(t.setup / 60)} min / ${t.move} s)` : TIMERS[t.preset] || 'Standard');
const optsText = (o) => [MAPS[o.map] || '?', `${o.players} players`, o.modes?.nopre ? 'no Prelude' : 'Prelude', o.modes?.colonies ? 'Colonies' : '', o.modes?.venus ? 'Venus Next' : '', o.modes?.turmoil ? 'Turmoil' : '', o.modes?.beginner ? 'Beginner corporations' : '', o.modes?.noprecorp ? 'no Prelude corporations' : '', o.hints ? 'TFMBot recommendations allowed' : '', o.players >= 3 ? (o.botConceded ? 'TFMBot plays for conceded players' : 'conceded players skipped') : '', timerText(o.timer || {})].filter(Boolean).join(' · ');

const MARKUP = `
  <p id="lb-loading" class="t-sub">Loading…</p>
  <section id="lb-signin" class="t-set ac-narrow hidden"><h2>Sign in to play with others</h2><p class="t-setdesc">Multiplayer games need an account with a confirmed email (games against TFMBot never do).</p><div class="ac-row"><button type="button" class="primary" data-go="account">Sign in or create an account</button></div></section>
  <section id="lb-verify" class="t-set ac-narrow hidden"><h2>Confirm your email</h2><p class="t-setdesc">Confirm your email address first: the link is in the email we sent when you signed up.</p><div class="ac-row"><button type="button" class="ghost" data-go="account">Account &amp; stats</button></div></section>
  <div id="lb-app" class="hidden">
    <div class="ac-tabs" role="tablist" aria-label="Multiplayer">
      <button role="tab" type="button" id="lb-t-browse" aria-controls="lb-p-browse" aria-selected="true">Lobby</button>
      <button role="tab" type="button" id="lb-t-create" aria-controls="lb-p-create" aria-selected="false" tabindex="-1">Create a table</button>
      <button role="tab" type="button" id="lb-t-friends" aria-controls="lb-p-friends" aria-selected="false" tabindex="-1">Friends <span id="lb-freq" class="lb-badge turn hidden"></span></button>
    </div>
    <section id="lb-p-browse" role="tabpanel" aria-labelledby="lb-t-browse" class="lb-col">
      <div class="t-sets">
        <div class="t-set" id="lb-sec-games"><h2>Your games</h2><div class="lb-list" id="lb-l-games"></div></div>
        <div class="t-set" id="lb-sec-mine"><h2>Your tables</h2><div class="lb-list" id="lb-l-mine"></div></div>
      </div>
      <div class="t-set hidden" id="lb-sec-inv"><h2>Invitations</h2><div class="lb-list" id="lb-l-inv"></div></div>
      <div class="t-set"><h2>Open tables</h2><p class="t-setdesc">Public tables waiting for players. Invite-only tables are joined with their link.</p><div class="lb-list" id="lb-l-open"></div></div>
    </section>
    <section id="lb-p-create" role="tabpanel" aria-labelledby="lb-t-create" class="hidden">
      <form id="lb-f-create" novalidate>
        <div class="t-sets">
          <div class="t-set"><h2>Players and seats</h2><p class="t-setdesc">Seat 1 is you. Human seats are filled by friends you invite, by your table's link, or (public tables) from the lobby.</p>
            <label class="lb-field"><span>Players</span><select id="lb-np"><option>2</option><option>3</option><option>4</option><option>5</option></select></label>
            <div id="lb-seats"></div></div>
          <div class="t-set"><h2>Board and rules</h2><p class="t-setdesc">The map and the expansions.</p>
            <label class="lb-field"><span>Map</span><select id="lb-map"><option value="0">Tharsis</option><option value="1">Hellas</option><option value="2">Elysium</option><option value="7">Vastitas Borealis</option><option value="random">Random</option></select></label>
            <label class="lb-check"><input type="checkbox" id="lb-pre" checked><span>Prelude</span></label>
            <label class="lb-check"><input type="checkbox" id="lb-col"><span>Colonies</span></label>
            <label class="lb-check"><input type="checkbox" id="lb-ven"><span>Venus Next</span></label>
            <label class="lb-check"><input type="checkbox" id="lb-tur"><span>Turmoil</span></label>
            <label class="lb-check"><input type="checkbox" id="lb-beg"><span>Beginner corporations</span></label>
            <label class="lb-check"><input type="checkbox" id="lb-npc"><span>No Prelude corporations</span></label>
            <label class="lb-check"><input type="checkbox" id="lb-hints"><span>Allow TFMBot's recommendations (any player can ask TFMBot what it would play)</span></label>
            <label class="lb-check" id="lb-botc-row"><input type="checkbox" id="lb-botc"><span>TFMBot plays for players who concede (3+ players; off: their seat is skipped)</span></label></div>
          <div class="t-set"><h2>Time</h2><p class="t-setdesc">When time runs out TFMBot plays that decision; after 3 in a row TFMBot takes the seat (a concession). When every other player has conceded, the last one may claim the win. Untimed games can be left and come back to.</p>
            <label class="lb-field"><span>Time control</span><select id="lb-timer">
              <option value="standard">Standard: 3 min opening, 1 min a decision</option>
              <option value="fast">Fast: 2 min opening, 1 min a decision</option>
              <option value="relaxed">Relaxed: 5 min opening, 3 min a decision</option>
              <option value="corr">Correspondence: 24 hours a decision, email on your turn</option>
              <option value="none">Untimed</option>
              <option value="custom">Custom</option>
            </select></label>
            <div id="lb-custom" class="hidden">
              <label class="lb-field"><span>Opening selection (minutes)</span><input type="text" inputmode="numeric" id="lb-c-setup" value="3" size="4"></label>
              <label class="lb-field"><span>Per decision (seconds)</span><input type="text" inputmode="numeric" id="lb-c-move" value="60" size="4"></label>
            </div>
            <p class="ac-note">Per decision includes draft picks and research buys.</p></div>
          <div class="t-set"><h2>Who can join</h2><p class="t-setdesc">Public tables are listed for everyone; invite-only tables are not.</p>
            <label class="lb-check"><input type="radio" name="lb-vis" value="public" checked><span>Public (listed in the lobby under Open tables)</span></label>
            <label class="lb-check"><input type="radio" name="lb-vis" value="invite"><span>Invite only (not listed: friends you invite, or anyone with the link)</span></label></div>
        </div>
        <div id="lb-c-msg" class="ac-msg" role="status" aria-live="polite"></div>
      </form>
    </section>
    <section id="lb-p-table" class="hidden">
      <div class="t-set">
        <h2 id="lb-tb-title" tabindex="-1">Table</h2>
        <p id="lb-tb-opts" class="t-setdesc"></p>
        <p id="lb-tb-status" class="lb-status hidden" role="status" aria-live="polite"></p>
        <h3>Seats</h3><div class="lb-list" id="lb-tb-seats"></div>
        <p class="ac-note" id="lb-tb-who"></p>
        <h3>Invite</h3>
        <div class="lb-copy"><input type="text" id="lb-tb-link" readonly aria-label="Table link"><button type="button" class="ghost" id="lb-tb-copy">Copy link</button></div>
        <div class="ac-row"><label class="lb-inline" for="lb-tb-friend">A friend</label><select id="lb-tb-friend"></select><button type="button" class="ghost" id="lb-tb-invite">Invite</button></div>
        <div class="ac-row lb-tb-acts"><button type="button" class="ac-danger" id="lb-tb-leave">Leave table</button></div>
        <div id="lb-tb-msg" class="ac-msg" role="status" aria-live="polite"></div>
      </div>
    </section>
    <section id="lb-p-friends" role="tabpanel" aria-labelledby="lb-t-friends" class="hidden">
      <div class="t-set">
        <h2>Friends</h2>
        <form id="lb-f-add" class="ac-row" novalidate><label class="lb-inline" for="lb-fr-name">Add a friend by display name</label><input type="text" id="lb-fr-name" maxlength="20" required><button type="submit" class="ghost">Send request</button></form>
        <div id="lb-fr-msg" class="ac-msg" role="status" aria-live="polite"></div>
        <div id="lb-fr-in-wrap"><h3>Requests to you</h3><div class="lb-list" id="lb-fr-in"></div></div>
        <div id="lb-fr-out-wrap"><h3>Your requests</h3><div class="lb-list" id="lb-fr-out"></div></div>
        <h3>Your friends</h3><div class="lb-list" id="lb-fr-list"></div>
      </div>
    </section>
  </div>`;

// mount the page into `box` (the title page's wrap). hash: the address's fragment the visit came with (#t=<table id>: a table's
// link); app: the title (its Account & stats page, for the sign-in buttons)
// ui: the title page's bar (title.js titleBar) -- { bar, backBtn }: the page's proceed buttons go there (Create table, Start game,
// Join this table: on the right), and Back says where it goes; returns { back() }: true when it went back within the page
export function mountLobby(box, app, hash = '', ui = {}) {
  box.insertAdjacentHTML('beforeend', MARKUP);
  const $ = (s) => box.querySelector(s);
  const alive = () => box.isConnected;
  let csrf = null, me = null, friends = { friends: [], incoming: [], outgoing: [] }, tableId = null;
  const timers = [];
  const every = (ms, fn, hiddenToo = false) => { const id = setInterval(() => { if (!alive()) { timers.forEach(clearInterval); return; } if (hiddenToo || !document.hidden) fn(); }, ms); timers.push(id); return id; };
  // a player
  // joining the host's table: a chime (a fuller one when the table is full), the tab's title flashing until the page is looked
  // at, and -- if the browser allows it (asked when the table is made) -- a system notification while the page is hidden
  const title0 = document.title;
  let flash = null;
  const stopFlash = () => { if (flash) { clearInterval(flash); flash = null; document.title = title0; } };
  const alert = (text, full) => {
    try { full ? app.audio?.turn?.() : app.audio?.chime?.(2); } catch {}
    stopFlash();
    let on = false;
    flash = setInterval(() => { if (!alive()) return stopFlash(); on = !on; document.title = on ? `● ${text}` : title0; }, 900);
    const seen = () => { if (!document.hidden && document.hasFocus()) { stopFlash(); removeEventListener('focus', seen); document.removeEventListener('visibilitychange', seen); } };
    addEventListener('focus', seen); document.addEventListener('visibilitychange', seen);
    setTimeout(seen, 4000);
    try { if (document.hidden && 'Notification' in window && Notification.permission === 'granted') new Notification('TFMBot', { body: text, tag: 'tfm-table' }); } catch {}
  };
  let seen0 = null;   // (the players seated at this table last time it was drawn: a new name is a join)
  async function api(path, body) {
    const opt = body ? { method: 'POST', headers: { 'content-type': 'application/json', ...(csrf ? { 'x-csrf': csrf } : {}) }, body: JSON.stringify(body) } : {};
    let r; try { r = await fetch('api/' + path, { credentials: 'same-origin', ...opt }); } catch { return { error: 'No connection: try again.' }; }
    const j = await r.json().catch(() => ({}));
    return r.ok ? j : { error: j.error || 'Something went wrong.', status: r.status };
  }
  const say = (sel, t, good) => { const m = $(sel); if (!m) return; m.textContent = t || ''; m.className = 'ac-msg ' + (good ? 'ok' : 'err'); };
  box.addEventListener('click', (e) => { const g = e.target.closest('[data-go]'); if (g && g.dataset.go === 'account') app.titleScreen('account', app.titleFirstRun); });
  // the bar's proceed buttons
  const goBtn = (id, label) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'primary t-go'; b.id = id; b.textContent = label; return b; };
  const goCreate = goBtn('lb-go-create', 'Create table'), goStart = goBtn('lb-tb-start', 'Start game'), goJoin = goBtn('lb-tb-join', 'Join this table');
  const setBar = (...btns) => {
    if (!ui.bar) return;
    ui.bar.querySelectorAll('.t-go').forEach((x) => x.remove());
    ui.bar.append(...btns.filter(Boolean));
    if (ui.backBtn) ui.backBtn.textContent = tableId ? 'Back to the lobby' : 'Back';
  };
  goCreate.onclick = () => {
    // (a system notification when someone joins while this page is hidden: asked now, on the click, never on its own)
    try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {}); } catch {}
    $('#lb-f-create').requestSubmit();
  };
  // tabs
  const TABS = ['browse', 'create', 'friends'];
  const tab = (t, focus) => {
    for (const x of TABS) { $('#lb-t-' + x).setAttribute('aria-selected', String(x === t)); $('#lb-t-' + x).tabIndex = x === t ? 0 : -1; $('#lb-p-' + x).classList.toggle('hidden', x !== t); }
    $('#lb-p-table').classList.add('hidden'); tableId = null;
    setBar(t === 'create' ? goCreate : null);
    if (focus) $('#lb-t-' + t).focus();
    if (t === 'browse') loadLobby(); if (t === 'friends') loadFriends();
  };
  TABS.forEach((t, i) => { $('#lb-t-' + t).onclick = () => tab(t); $('#lb-t-' + t).onkeydown = (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); tab(TABS[(i + (e.key === 'ArrowRight' ? 1 : 2)) % 3], true); } }; });
  // ---- lobby ----
  const tableItem = (t, extra = '') => {
    const filled = t.seats.filter((s) => !s.open).length;
    return `<div class="lb-item"><div class="lb-what"><b>${esc(t.host || '?')}'s table ${extra}</b><small>${esc(optsText(t.opts))} · ${filled}/${t.seats.length} seats</small></div><div class="ac-row"><button type="button" class="ghost" data-open="${esc(t.id)}">Open</button></div></div>`;
  };
  async function loadLobby() {
    const r = await api('mp/lobby');
    if (r.error || !alive()) return;
    $('#lb-l-games').innerHTML = r.running.length ? r.running.map((g) => `<div class="lb-item"><div class="lb-what"><b>${esc(g.seats.map((s) => s.name + (s.conceded ? ' (conceded)' : '')).join(' · '))}</b><small>${esc(MAPS[g.map] || '')}</small></div><div class="ac-row">${g.yourTurn ? '<span class="lb-badge turn">Your turn</span>' : ''}<a class="lb-play" href="./?mp=${encodeURIComponent(g.id)}">${g.practice ? 'Play on (vs TFMBot)' : 'Play'}</a></div></div>`).join('') : '<p class="ac-note">No games in progress.</p>';
    $('#lb-sec-inv').classList.toggle('hidden', !r.invites.length);
    $('#lb-l-inv').innerHTML = r.invites.map((t) => tableItem(t, `<span class="lb-badge">from ${esc(t.inviter)}</span>`)).join('');
    $('#lb-l-mine').innerHTML = r.mine.length ? r.mine.map((t) => tableItem(t)).join('') : '<p class="ac-note">None open. Create one, or join one below.</p>';
    $('#lb-l-open').innerHTML = r.open.length ? r.open.map((t) => tableItem(t)).join('') : '<p class="ac-note">No public tables right now: create one and invite your friends.</p>';
  }
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) openTable(b.dataset.open); });
  // ---- create ----
  const seatRows = () => {
    const n = +$('#lb-np').value, sb = $('#lb-seats'), old = [...sb.querySelectorAll('select')].map((s) => s.value);
    sb.innerHTML = '<div class="lb-field"><span>Seat 1</span><b>You</b></div>' + Array.from({ length: n - 1 }, (_, i) => `<label class="lb-field"><span>Seat ${i + 2}</span><select aria-label="Seat ${i + 2}">
      <option value="human">A player</option>${SIMS_OPTIONS.map((x) => `<option value="bot:${x}">TFMBot, ${x} sims</option>`).join('')}</select></label>`).join('');
    sb.querySelectorAll('select').forEach((s, i) => { if (old[i]) s.value = old[i]; });
    $('#lb-botc-row').classList.toggle('hidden', n < 3);
  };
  $('#lb-np').onchange = seatRows;
  $('#lb-timer').onchange = () => $('#lb-custom').classList.toggle('hidden', $('#lb-timer').value !== 'custom');
  $('#lb-f-create').onsubmit = async (e) => {
    e.preventDefault();
    const seats = [{ kind: 'human' }, ...[...$('#lb-seats').querySelectorAll('select')].map((s) => (s.value === 'human' ? { kind: 'human' } : { kind: 'bot', sims: +s.value.slice(4) }))];
    if (!seats.slice(1).some((s) => s.kind === 'human')) return say('#lb-c-msg', 'A multiplayer table needs at least one other player (for TFMBot only, start a normal game).');
    const timer = { preset: $('#lb-timer').value }; if (timer.preset === 'custom') { timer.setup = Math.round(+$('#lb-c-setup').value * 60); timer.move = Math.round(+$('#lb-c-move').value); }
    const map = $('#lb-map').value;
    const r = await api('mp/table', { players: +$('#lb-np').value, map: map === 'random' ? 'random' : +map, modes: { nopre: !$('#lb-pre').checked, colonies: $('#lb-col').checked, venus: $('#lb-ven').checked, turmoil: $('#lb-tur').checked, beginner: $('#lb-beg').checked, noprecorp: $('#lb-npc').checked }, hints: $('#lb-hints').checked, botConceded: +$('#lb-np').value >= 3 && $('#lb-botc').checked, seats, timer, visibility: box.querySelector('input[name=lb-vis]:checked').value });
    if (r.error) return say('#lb-c-msg', r.error);
    openTable(r.id);
  };
  // ---- a table ----
  let tablePoll = null;
  async function openTable(id) {
    tableId = id;
    for (const x of TABS) $('#lb-p-' + x).classList.add('hidden');
    $('#lb-p-table').classList.remove('hidden');
    goStart.classList.add('hidden'); goJoin.classList.add('hidden'); setBar(goJoin, goStart);
    $('#lb-tb-link').value = new URL('lobby#t=' + encodeURIComponent(id), location.href.split(/[?#]/)[0]).href;
    await loadFriends();                                      // (the invite list: friends made since the page opened)
    if (!alive()) return;
    $('#lb-tb-friend').innerHTML = friends.friends.length ? friends.friends.map((f) => `<option>${esc(f.name)}</option>`).join('') : '<option value="">(no friends yet)</option>';
    await drawTable();
    seen0 = null;
    clearInterval(tablePoll); tablePoll = every(3000, () => { if (tableId === id) drawTable(); }, true);   // (hidden too: the host hears of a join)
    $('#lb-tb-title')?.focus({ preventScroll: true });
  }
  async function drawTable() {
    const t = await api('mp/table/' + encodeURIComponent(tableId));
    if (!alive()) return;
    if (t.error) { say('#lb-tb-msg', t.error); return; }
    if (t.game && (t.seats.some((s) => s.me))) { location.href = './?mp=' + encodeURIComponent(t.game); return; }
    $('#lb-tb-title').textContent = `${t.host || '?'}'s table`;
    $('#lb-tb-opts').textContent = optsText(t.opts) + (t.opts.visibility === 'public' ? ' · public' : ' · invite only');
    $('#lb-tb-seats').innerHTML = t.seats.map((s) => `<div class="lb-item"><div class="lb-what"><b>Seat ${s.pos + 1}: ${s.open ? '<span class="ac-note">open</span>' : esc(s.name)}${s.me ? ' (you)' : ''}</b></div></div>`).join('');
    const seated = t.seats.some((s) => s.me), full = !t.seats.some((s) => s.open);
    // who sits here now: a name new since the last draw has joined (the host is told: alert)
    const names = t.seats.filter((s) => s.kind === 'human' && s.name && !s.me).map((s) => s.name);
    if (t.hostMe && seen0) { const fresh = names.filter((n) => !seen0.includes(n)); if (fresh.length) alert(`${fresh.join(', ')} joined your table${full ? ': all seats filled' : ''}`, full); }
    seen0 = names;
    // where the table stands, for each
    const st = $('#lb-tb-status');
    const said = t.hostMe ? (full ? 'All seats are filled: start the game when you are ready.' : 'Waiting for players to join… You will hear a chime and the tab will flash when someone does.')
      : seated ? (full ? `Waiting for ${t.host || 'the host'} to start the game…` : `You have joined. Waiting for the other seats to fill, then for ${t.host || 'the host'} to start the game…`) : '';
    st.textContent = said; st.classList.toggle('hidden', !said); st.classList.toggle('ready', !!(t.hostMe && full));
    goStart.classList.toggle('lb-ready', !!(t.hostMe && full));
    goStart.classList.toggle('hidden', !t.hostMe); goStart.disabled = !full;
    goJoin.classList.toggle('hidden', seated || full || t.status !== 'open');
    $('#lb-tb-leave').classList.toggle('hidden', !seated);
    $('#lb-tb-leave').textContent = t.hostMe ? 'Cancel this table' : 'Leave this table';
    $('#lb-tb-who').textContent = t.opts.visibility === 'public' ? 'Public: listed in the lobby under Open tables, so other players can find and join it. You can also invite a friend or share the link.' : 'Invite only: not listed in the lobby. Invite a friend, or share the link: anyone who has it can join.';
    hostMe = !!t.hostMe;
  }
  $('#lb-tb-copy').onclick = async () => { try { await navigator.clipboard.writeText($('#lb-tb-link').value); say('#lb-tb-msg', 'Link copied: anyone who has it can join.', true); } catch { $('#lb-tb-link').select(); } };
  $('#lb-tb-invite').onclick = async () => { const n = $('#lb-tb-friend').value; if (!n) return; const r = await api(`mp/table/${encodeURIComponent(tableId)}/invite`, { name: n }); say('#lb-tb-msg', r.error || `${n} is invited.`, !r.error); };
  goJoin.onclick = async () => { const r = await api(`mp/table/${encodeURIComponent(tableId)}/join`, {}); if (r.error) say('#lb-tb-msg', r.error); drawTable(); };
  let hostMe = false;
  $('#lb-tb-leave').onclick = async () => {
    if (hostMe && !confirm('Cancel this table? It is removed from the lobby and anyone who joined it leaves it.')) return;
    await api(`mp/table/${encodeURIComponent(tableId)}/leave`, {}); tab('browse');
  };
  goStart.onclick = async () => { const r = await api(`mp/table/${encodeURIComponent(tableId)}/start`, {}); if (r.error) return say('#lb-tb-msg', r.error); location.href = './?mp=' + encodeURIComponent(r.game); };
  // ---- friends ----
  const friendRows = (list, btns) => (list.length ? list.map((f) => `<div class="lb-item"><div class="lb-what"><b>${f.online != null ? `<span class="lb-dot${f.online ? ' on' : ''}" aria-hidden="true"></span>` : ''}${esc(f.name)}${f.online ? ' <span class="ac-note">online</span>' : ''}</b></div><div class="ac-row">${btns.map(([op, label]) => `<button type="button" class="ghost" data-fr="${op}" data-name="${esc(f.name)}">${label}</button>`).join('')}</div></div>`).join('') : '<p class="ac-note">None.</p>');
  async function loadFriends() {
    const r = await api('mp/friends'); if (r.error || !alive()) return;
    friends = r;
    $('#lb-fr-in').innerHTML = friendRows(r.incoming, [['accept', 'Accept'], ['remove', 'Decline']]); $('#lb-fr-in-wrap').classList.toggle('hidden', !r.incoming.length);
    $('#lb-fr-out').innerHTML = friendRows(r.outgoing, [['remove', 'Cancel']]); $('#lb-fr-out-wrap').classList.toggle('hidden', !r.outgoing.length);
    $('#lb-fr-list').innerHTML = friendRows(r.friends, [['remove', 'Remove']]);
    $('#lb-freq').textContent = r.incoming.length; $('#lb-freq').classList.toggle('hidden', !r.incoming.length);
  }
  $('#lb-f-add').onsubmit = async (e) => { e.preventDefault(); const r = await api('mp/friends/add', { name: $('#lb-fr-name').value }); if (r.error) return say('#lb-fr-msg', r.error); $('#lb-fr-name').value = ''; say('#lb-fr-msg', 'Request sent: you are friends once they accept.', true); loadFriends(); };
  box.addEventListener('click', async (e) => { const b = e.target.closest('[data-fr]'); if (!b) return; const r = await api('mp/friends/' + b.dataset.fr, { name: b.dataset.name }); if (r.error) say('#lb-fr-msg', r.error); loadFriends(); });
  // ---- start ----
  (async () => {
    const m = await api('account/me');
    if (!alive()) return;
    $('#lb-loading').classList.add('hidden');
    if (!m.user) { $('#lb-signin').classList.remove('hidden'); return; }
    csrf = m.csrf; me = m.user;
    if (!me.verified) { $('#lb-verify').classList.remove('hidden'); return; }
    $('#lb-app').classList.remove('hidden');
    seatRows();
    await loadFriends();
    const h = /^#?t=([A-Za-z0-9]+)$/.exec(String(hash || ''));
    if (h) openTable(h[1]); else loadLobby();
    every(5000, () => { if (!tableId && !$('#lb-p-browse').classList.contains('hidden')) loadLobby(); });
    every(30000, loadFriends);
  })();
  return { openTable: (id) => alive() && me && openTable(id), back: () => { if (!tableId) return false; tab('browse', true); return true; } };
}
