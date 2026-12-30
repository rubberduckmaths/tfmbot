// E2E: headless browser plays the HUMAN seat through the real UI, randomly,
// against TFMBot until the game ends. Usage: node tools/e2e.mjs [sims] [maxMinutes]
import { chromium } from 'playwright-core';
import zlib from 'zlib';
import { execSync } from 'child_process';
import { redact, vhash, decodeViews } from '../web/js/replay/replay_codec.js';
const sims = process.argv[2] || 64, maxMin = +(process.argv[3] || 30);
// REPLAY_CHECK=1: every view the game showed is captured; at game over the uploaded replay
// (/api/replay) must hold exactly the committed ones (undone steps dropped), hash for hash
const REPLAY_CHECK = !!process.env.REPLAY_CHECK;
// RELOAD_GEN=n: reload the page once at generation n (the saved game and its recording carry on);
// RELOAD_CLEAR=1 also wipes the recording first (a game that was running before replays shipped: partial)
// WANT="Business Contacts,Invention Contest": draft / buy / play these whenever offered (look-and-keep choices)
const RELOAD_GEN = +(process.env.RELOAD_GEN || 0), WANT = (process.env.WANT || '').split(',').filter(Boolean);
let reloaded = false, shownBefore = [];
// SWAP_CMD='...': at generation RELOAD_GEN, with a move of yours that can be undone, this command replaces the server by another build (the main site
// becoming /experimental's). SWAP=reload (default): the page is loaded again; SWAP=409: nothing is done, the next request is refused and the page has to
// save and load itself. Then: the same position, Undo still there, pressed once: the position before your move; the game is played on to its end
const SWAP_CMD = process.env.SWAP_CMD || ''; let swapped = null;
const pos = (v) => JSON.stringify({ gen: v.gen, phase: v.phase, temp: v.temp, oxy: v.oxy, oceans: v.oceans, tiles: v.tiles, order: v.order, pl: v.players.map((p) => [p.res, p.prod, p.tr, p.hand, p.played, p.events, p.cres, p.vp?.total]), pend: [v.pending.kind, v.pending.player] });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const VP = process.env.VIEWPORT ? process.env.VIEWPORT.split('x').map(Number) : [1440, 900];
const page = await browser.newPage({ viewport: { width: VP[0], height: VP[1] }, ...(process.env.MOBILE ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
// the answers sent, by kind (place: a move whose hexes were picked one at a time, S172; placeHexes: how many)
await page.addInitScript(() => {
  window.__ans = {};
  let app;
  Object.defineProperty(window, 'app', { configurable: true, get: () => app, set: (a) => {
    app = a;
    const answer = a.answer.bind(a);
    a.answer = (m) => { window.__ans[m.a] = (window.__ans[m.a] || 0) + 1; if (m.a === 'place') window.__ans.placeHexes = (window.__ans.placeHexes || 0) + (m.picks || []).length; return answer(m); };
  } });
});
if (REPLAY_CHECK) await page.addInitScript(() => {
  window.__shown = [];
  let app;
  const prev = Object.getOwnPropertyDescriptor(window, 'app');
  Object.defineProperty(window, 'app', { configurable: true, get: () => app, set: (a) => {
    app = a; prev?.set?.(a);
    const present = a.present.bind(a);
    a.present = async (m) => { const r = await present(m); window.__shown.push({ view: JSON.parse(JSON.stringify(a.view)), undone: !!m.undone }); return r; };
  } });
});
page.setDefaultTimeout(300000); page.setDefaultNavigationTimeout(300000);   // SwiftShader: load + shader prewarm can pass 30 s
const errs = [];
page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
// (which request failed, when, and in what game: "503" alone says nothing)
page.context().on('response', async (r) => { if (r.status() < 400) return; const pg = r.frame()?.page?.() || page; const g = await pg.evaluate(() => { const v = window.app?.view; return v ? `gen ${v.gen} move ${v.moves} pending ${v.pending?.kind}, ${v.players.length} players${v.col ? ' colonies' : ''}${v.ven ? ' venus' : ''}${v.tur ? ' turmoil' : ''}${v.players.every((p) => !(p.preludes || []).length) ? ' no preludes' : ''}` : 'no game yet'; }).catch(() => '?');
  console.log(`HTTP ${r.status()} ${r.request().method()} ${new URL(r.url()).pathname} | page ${new URL(pg.url()).search || '/'} | ${g}`); });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
// LANG_UI=de etc.: play through the UI in that language (?lang=); BOARD=2d: the flat map (?board=2d), its hexes clicked with the mouse
const URL0 = `${process.env.URL || 'http://127.0.0.1:8080/'}?fast&new&sims=${sims}&map=${process.env.MAP || 0}${process.env.LANG_UI ? '&lang=' + process.env.LANG_UI : ''}${process.env.BOARD ? '&board=' + process.env.BOARD : ''}${process.env.PLAYERS ? '&players=' + process.env.PLAYERS : ''}`;   // (PLAYERS: /experimental's 3-5 player tables)
// (MODES='{"colonies":true}': the page's own remembered choice. Under /experimental its storage carries the prefix 'exp.' (index.html), set by the page's
// script AFTER this one: without the prefix the choice was never seen, and 12-24's "expansion" games were base games. Hence also the check below)
const ASK = process.env.MODES ? JSON.parse(process.env.MODES) : {}, PFX = /^\/experimental(\/|$)/.test(new URL(URL0).pathname) ? 'exp.' : '';
if (process.env.MODES) await page.addInitScript(([k, m]) => { try { localStorage.setItem(k, m); } catch {} }, [PFX + 'modes', process.env.MODES]);
// what is really being played, read from the running game itself; anything but what was asked for = stop
const modesOf = () => page.evaluate(() => { const v = window.app.view; return { players: v.players.length, colonies: !!v.col, venus: !!v.ven, turmoil: !!v.tur, nopre: v.players.every((p) => !(p.preludes || []).length), beginner: v.players.every((p) => p.corp === 0) }; });
async function checkModes() { const m = await modesOf(), bad = [['colonies'], ['venus'], ['turmoil'], ['nopre'], ['beginner']].map(([k]) => k).filter((k) => !!ASK[k] !== m[k]); if (process.env.PLAYERS && m.players !== +process.env.PLAYERS) bad.push('players');
  console.log('PLAYING', JSON.stringify(m), bad.length ? 'NOT WHAT WAS ASKED FOR: ' + bad.join(', ') : '= as asked'); if (bad.length) { console.log('MODES FAIL'); process.exit(3); } }
await page.goto(URL0);
const t0 = Date.now();
const covers = {};
let checked = false;
let acts = 0, hexClicks = 0, hexApi = 0, undos = 0, stuck = 0, lastSig = '';
const stats = {};
while (Date.now() - t0 < maxMin * 60e3) {
  await page.waitForTimeout(150);
  const st = await page.evaluate(() => {
    const a = window.app; if (!a || !a.view) return null;
    const v = a.view;
    return { k: v.pending.kind, p: v.pending.player, human: v.human, gen: v.gen, confirm: a.awaitingConfirm, presenting: a.presenting, q: a.queue.length, flow: !!a.flow, modal: !document.querySelector('#modal').classList.contains('hidden'), hl: [...a.board.highlighted], canUndo: a.canUndo, moves: v.moves, vp: v.players.map((p) => p.vp.total) };
  }).catch(() => null);   // (null: the page is loading itself again)
  if (!st) continue;
  if (!checked && st.k === 7) { checked = true; await checkModes(); }
  if (st.k === 9) {
    await checkModes();
    console.log('GAME OVER gen', st.gen, 'vp', st.vp, 'human', st.human);
    // the game-over screen: the game's seed and its two links (chrome.js seedEnd)
    const se = await page.waitForFunction(() => document.querySelectorAll('#modal:not(.hidden) .seedend a[href*="seed="]').length === 2, null, { timeout: 30000 }).then(() => true, () => false);
    console.log(se ? 'SEED LINKS ok' : 'SEED LINKS FAIL'); if (!se) process.exitCode = 1;
    console.log('WIN CHART points', await page.evaluate(() => document.querySelectorAll('#modal .winchart circle').length));   // (info: desktop, the meter's readings)
    if (REPLAY_CHECK) await replayCheck(); break;
  }
  if (st.presenting || st.q) continue;
  // a public reveal tray (Experimental Forest...) holds the player's next decision until dismissed
  if (await page.evaluate(() => { const b = document.querySelector('#flyer .rvtray.sticky .rvdismiss'); if (b && !b.closest('.rvtray').dataset.out) { b.click(); return true; } return false; })) continue;
  if (SWAP_CMD && !swapped && st.gen >= RELOAD_GEN && st.p === st.human && st.canUndo && !st.confirm && !st.modal && !st.flow) {
    swapped = { before: pos(await page.evaluate(() => window.app.view)), build: await page.evaluate(() => document.querySelector('script[type=module][src]')?.src || '') }; reloaded = true;
    if (REPLAY_CHECK) shownBefore = await page.evaluate(() => window.__shown);
    console.log('SWAP at gen', st.gen, 'moves', st.moves, execSync(SWAP_CMD).toString().trim().slice(-200));
    if (process.env.SWAP === '409') { const nav = page.waitForNavigation({ timeout: 120000 }).then(() => true, () => false); await page.evaluate(() => window.app.askHint ? window.app.askHint() : document.querySelector('#btn-hint')?.click()); console.log('SWAP the page loaded itself again:', await nav); }
    else await page.goto(URL0.replace('&new', ''));
    await page.waitForFunction(() => window.app && window.app.view && !window.app.presenting, null, { timeout: 240000 }); await page.waitForTimeout(3000);
    const now = await page.evaluate(() => ({ v: window.app.view, undo: window.app.canUndo, build: document.querySelector('script[type=module][src]')?.src || '' })), same = pos(now.v) === swapped.before;
    console.log('SWAP same position', same, '| undo there', now.undo, '| another build', now.build !== swapped.build); if (!same || !now.undo) { process.exitCode = 1; if (!same) console.log('  was', swapped.before.slice(0, 600), '\n  now', pos(now.v).slice(0, 600)); }
    if (now.undo) { await page.evaluate(() => document.querySelector('#btn-undo')?.click()); await page.waitForTimeout(3000); const u = pos(await page.evaluate(() => window.app.view)); console.log('SWAP undo pressed: another position', u !== swapped.before, '| still your move', await page.evaluate(() => window.app.view.pending.player === window.app.view.human)); if (u === swapped.before) process.exitCode = 1; undos++; }
    continue;
  }
  if (RELOAD_GEN && !reloaded && st.gen >= RELOAD_GEN && st.p === st.human && !st.confirm && !st.modal && !st.flow) {
    reloaded = true;
    if (REPLAY_CHECK) shownBefore = await page.evaluate(() => window.__shown);
    if (process.env.RELOAD_CLEAR) await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('tfmweb-replay', 1); r.onsuccess = () => { const tx = r.result.transaction(['steps', 'meta'], 'readwrite'); tx.objectStore('steps').clear(); tx.objectStore('meta').clear(); tx.oncomplete = tx.onerror = () => res(); }; r.onerror = () => res(); }));
    console.log('RELOAD at gen', st.gen, process.env.RELOAD_CLEAR ? '(recording wiped)' : '');
    await page.goto(URL0.replace('&new', ''));
    await page.waitForFunction(() => window.app && window.app.view, null, { timeout: 240000 });
    continue;
  }
  const sig = JSON.stringify([st.k, st.p, st.moves, st.confirm, st.flow, st.modal, st.hl.length]);
  if (sig === lastSig) { if (++stuck > 400) { console.log('STUCK', sig); break; } } else { stuck = 0; lastSig = sig; }
  if (st.confirm) {
    // DOM clicks: playwright's actionability wait ("stable") trips on the bar's re-layout at SwiftShader frame rates
    const dom = (sel) => page.evaluate((s) => document.querySelector(s)?.click(), sel);
    if (st.canUndo && Math.random() < +(process.env.UNDO || 0.15)) { undos++; await dom('#btn-undo'); }
    else await dom('#btn-confirm');
    continue;
  }
  if (st.p !== st.human) continue;
  stats[st.k] = (stats[st.k] || 0) + 1;
  // an open board pick
  if (st.hl.length) {
    // 2D map: a real mouse click on the hex's centre, when nothing covers it (the pick must map exactly)
    const s = st.hl[Math.floor(Math.random() * st.hl.length)];
    const hit = process.env.BOARD === '2d' && await page.evaluate((s) => { const p = window.app.board.screenOf(s), e = p && document.elementFromPoint(p.x, p.y); return e?.closest('#board2d') ? { p } : { cover: e && `${e.closest('[id]')?.id || ''} .${e.className?.baseVal ?? e.className}` }; }, s);
    const at = hit?.p;
    if (hit?.cover) (covers[hit.cover] = (covers[hit.cover] || 0) + 1);
    if (at) { hexClicks++; await page.mouse.click(at.x, at.y); await page.waitForTimeout(60); if (await page.evaluate((s) => window.app.board.highlighted.has(s), s)) { const v = await page.evaluate(() => window.app.view.moves); console.log('hex click did not pick', s, v); } }
    else { if (process.env.BOARD === '2d') hexApi++; await page.evaluate((s) => window.app.board.onPick(s), s); }
    continue;
  }
  if (st.modal) {
    // modal: choices or card picks
    const done = await page.evaluate((W) => {
      const m = document.querySelector('#modal');
      const wanted = (row) => [...(row?.children || [])].filter((c) => W.includes(window.app.db.get(+c.dataset.id)?.name));
      const opts = [...m.querySelectorAll('.opt')];
      if (opts.length) { opts[Math.floor(Math.random() * opts.length)].click(); return 'opt'; }
      const rows = [...m.querySelectorAll('.cards')];
      const v = window.app.view;
      if (v.pending.kind === 1) {
        // (the set-up dialog's own rows: s-corp / s-pre / s-proj. No preludes in the game = no such row; the dialog is drawn again at every click)
        const row = (k) => document.querySelector(`#modal .cards.${k}`) || [...document.querySelectorAll(`#modal .${k}`)].map((x) => (x.classList.contains('cards') ? x : x.querySelector('.cards'))).find(Boolean), one = (r) => r && r.children[Math.floor(Math.random() * r.children.length)]?.click();
        one(row('s-corp')); if (row('s-pre')) { const n = row('s-pre').children.length, a = Math.floor(Math.random() * n); row('s-pre').children[a].click(); row('s-pre').children[(a + 1) % n].click(); }
        for (const k of [0, 1]) row('s-proj')?.children[k]?.click(); wanted(row('s-proj')).forEach((c) => c.click());
      } else if (v.pending.kind === 10) {
        [...rows[0].children].slice(0, v.pending.keep).forEach((c) => c.click());
      } else if (rows.length && rows[0].children.length) {
        const cs = [...rows[0].children], w = wanted(rows[0]);
        (w.length ? w[0] : cs[Math.floor(Math.random() * cs.length)]).click();
      }
      const ok = [...document.querySelectorAll('#modal button.primary')][0];
      if (ok && !ok.disabled) { ok.click(); return 'ok'; }
      return 'none';
    }, WANT);
    if (done === 'none') { await page.evaluate(() => { const b = [...document.querySelectorAll('#modal button:not(.peekbtn)')].filter((x) => !x.disabled).pop(); b && b.click(); }); }
    continue;
  }
  if (st.k === 7 || st.k === 8) {
    if (st.flow) continue;
    await page.evaluate((W) => {
      const a = window.app; const keys = [...a.entries().keys()];
      const want = keys.filter((k) => k.startsWith('card:') && W.includes(a.db.get(+k.slice(5))?.name));
      if (want.length) return a.startFlow(want[0]);
      // prefer real moves over pass so games progress like games
      const pool = keys.filter((k) => k !== 'pass' || Math.random() < 0.08);
      const k = (pool.length ? pool : keys)[Math.floor(Math.random() * (pool.length || keys.length))];
      a.startFlow(k);
    }, WANT);
    acts++;
  }
}
async function replayCheck() {
  const id = await page.evaluate(() => Promise.race([window.app.recorder.result, new Promise((r) => setTimeout(() => r('timeout'), 30000))]).catch((e) => 'ERR ' + e.message));
  if (!/^\d{4}[0-9A-Za-z]{10}$/.test(id)) { console.log('REPLAY FAIL: no upload:', id); process.exitCode = 1; return; }
  const base = process.env.URL || 'http://127.0.0.1:8080/';
  const res = await fetch(new URL('api/replay/' + id, base));
  const r = await res.json();
  const views = decodeViews(r.steps);
  // the expected list, built independently: the views shown, minus consecutive repeats, and an
  // undo takes the list back to the last copy of the view it restored
  const shown = [...shownBefore, ...(reloaded ? [{ reload: true }] : []), ...await page.evaluate(() => window.__shown)];
  const exp = [];
  let afterReload = false;
  for (const s of shown) {
    if (s.reload) { afterReload = true; if (process.env.RELOAD_CLEAR) exp.length = 0; continue; }
    const hsh = vhash(redact(s.view));
    // after a reload: the restored position continues the recording from where it matches (else a cut)
    if (afterReload) { afterReload = false; const k = exp.lastIndexOf(hsh); if (k >= 0) exp.length = k + 1; else exp.push(hsh); continue; }
    if (s.undone) { const k = exp.lastIndexOf(hsh); if (k >= 0) { exp.length = k + 1; continue; } }
    if (exp[exp.length - 1] !== hsh) exp.push(hsh);
  }
  // a whole recording (r.full) holds both seats' secrets: compare what the viewer shows from the human's seat
  // (app.js mask + redact; secret-only changes collapse into one step there)
  const blank = (v, list) => (list || []).map((x) => ({ ...x, v: x.v.map((n, p) => (p === v.human ? n : x.crit === 'tr' ? 20 : 0)) }));   // (app.js mask)
  const mask = (v) => (v.stage !== 0 ? v : { ...v, temp: -30, oxy: 0, discard: 0, ms: blank(v, v.ms), aw: blank(v, v.aw), players: v.players.map((p) => p.id === v.human ? p : { ...p, corp: -1, preludes: [], played: [], hand: [], res: [0, 0, 0, 0, 0, 0], prod: [0, 0, 0, 0, 0, 0], tags: p.tags.map(() => 0), cres: {}, events: [], tr: 20, vp: { ...p.vp, total: 20, cards: 0 } }) });
  const full = r.full === 1 || views.some((v) => v.players.some((p) => p.id !== v.human && p.hand.some((c) => c >= 0)));
  const got = full ? views.map((v) => vhash(redact(mask(JSON.parse(JSON.stringify(v)))))).filter((x, i, a) => !i || x !== a[i - 1]) : views.map(vhash);
  if (!full) console.log('REPLAY: not a whole recording (full) -- only the human seat can be watched');
  let bad = got.length === exp.length ? -1 : Math.min(got.length, exp.length);
  for (let i = 0; i < Math.min(got.length, exp.length); i++) if (got[i] !== exp[i]) { bad = i; break; }
  const gz = zlib.gzipSync(JSON.stringify(r)).length;
  console.log(`REPLAY ${id}: ${r.steps.length} steps, ${shown.length} views shown, partial=${r.partial}, full=${full} (flag ${r.full}), ${(gz / 1024).toFixed(1)} KB gz, human ${r.human}`);
  const keeps = views.filter((v, i) => i && views[i - 1].pending.kind === 10 && views[i - 1].pending.player === views[i - 1].human).length;
  console.log(`  human look-and-keep choices: ${keeps}; research buys: ${views.filter((v, i) => i && views[i - 1].pending.kind === 6 && views[i - 1].pending.player === views[i - 1].human).length}; reloaded: ${reloaded}`);
  if (reloaded && !!process.env.RELOAD_CLEAR !== !!r.partial) { console.log('REPLAY CHECK FAIL: partial flag', r.partial); process.exitCode = 1; }
  console.log(bad < 0 ? 'REPLAY CHECK OK: every recorded view equals the view the game showed' : `REPLAY CHECK FAIL at step ${bad} (got ${got.length}, expected ${exp.length})`);
  if (bad >= 0) {                                      // (which fields differ there: the replay's step against the view shown)
    const flat = (x, k = '', o = {}) => { if (x && typeof x === 'object') for (const q in x) flat(x[q], k ? k + '.' + q : q, o); else o[k] = x; return o; };
    const G = views.map((v) => redact(mask(JSON.parse(JSON.stringify(v))))).filter((v, i, a) => !i || vhash(v) !== vhash(a[i - 1])), X = shown.filter((x) => x.view).map((x) => redact(x.view)), d = (a, b) => { const p = flat(a), q = flat(b); return [...new Set([...Object.keys(p), ...Object.keys(q)])].filter((k) => p[k] !== q[k]).slice(0, 8).map((k) => `${k}: ${p[k]} | ${q[k]}`); };
    const j = X.findIndex((x) => vhash(x) === exp[bad]); console.log('  replay step v shown:', JSON.stringify(d(G[bad], X[j]))); console.log('  shown v the one before it:', JSON.stringify(d(X[j], X[j - 1]))); console.log('  last act', JSON.stringify(X[j]?.last).slice(0, 200), 'undone', !!shown[j]?.undone);
  }
  if (bad >= 0) process.exitCode = 1;
  console.log('REPLAY_ID=' + id);
}
console.log('answers by kind', JSON.stringify(await page.evaluate(() => window.__ans).catch(() => null)));
console.log('human actions', acts, 'hex clicks', hexClicks, 'covered picks (API)', hexApi, JSON.stringify(covers), 'undos', undos, 'decisions by kind', JSON.stringify(stats), 'minutes', ((Date.now() - t0) / 60e3).toFixed(1));
console.log([...new Set(errs)].filter((e) => !e.includes('GPU stall') && !e.includes('THREE.Clock')).slice(0, 30).join('\n'));
await page.screenshot({ path: 'build/e2e_end.png' });
await browser.close();
