// A small bot for the TFMBot ladder (Node 18+, no packages): random legal moves.   node example_bot.mjs https://tfmbot.com my-bot 1.0
// The key of the first sign-up is kept in my-bot.key: do not lose it.
import fs from 'fs';
const [, , SITE, NAME, VERSION] = process.argv, KEYFILE = `${NAME}.key`; let token = null;
async function call(path, data) {
  const r = await fetch(`${SITE}/api/ladder/${path}`, { method: data ? 'POST' : 'GET', headers: { 'user-agent': `${NAME}/${VERSION}`, 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: data && JSON.stringify(data), signal: AbortSignal.timeout(60000) });
  const j = await r.json(); if (r.status === 401) token = null; if (!r.ok) throw new Error(`${r.status} ${j.error}`); return j;
}
async function signIn() {
  const key = fs.existsSync(KEYFILE) ? fs.readFileSync(KEYFILE, 'utf8').trim() : undefined;
  const r = await call('hello', { name: NAME, version: VERSION, key, games: 4, modes: { players: [2, 3, 4, 5], expansions: ['colonies', 'venus', 'turmoil'], prelude: [true, false] } });
  if (r.key) fs.writeFileSync(KEYFILE, r.key); token = r.token;
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function think(e) {                               // e.choices: complete answers; e.legal: the moves of a turn; e.example: an answer that is always legal
  if (e.legal) { const l = e.legal.map((m, i) => i).filter((i) => e.legal[i].k !== 7 || e.legal.length === 1 || Math.random() < 0.1); return { a: 'action', idx: l.length ? pick(l) : e.example.idx }; }
  return e.choices ? pick(e.choices) : e.example;
}
for (;;) {
  try {
    if (!token) await signIn();
    let e = await call('next');
    while (e.type === 'move') e = await call('move', { game: e.game, n: e.n, answer: think(e), wait: true });
    if (e.type && e.type !== 'wait') console.log(JSON.stringify(e)); else if (e.error) console.log(e.error);
  } catch (x) { console.log(x.message); await new Promise((r) => setTimeout(r, 3000)); }
}
