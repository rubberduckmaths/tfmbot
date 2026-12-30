// mp_client.js -- a multiplayer game in the page (./?mp=<game id>): the game runs on the server (server_mp.mjs),
// so the app's worker is replaced by this stand-in, which speaks the same messages (worker.js protocol) over the network:
// the server's per-seat views arrive on an event stream, the player's answers and the placement / payment questions go to
// its API. The whole game UI is the single-player one. No undo, hint or "bot plays my move" here (other people are at
// the table): those answer as "not available". Plus a strip with the players, their clocks, and Concede / Claim the win.
import { t } from '../i18n.js';
import { esc } from '../dom.js';

const ordinal = (n) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);
const fmt = (s) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
export class MpWorker {
  constructor(id) {
    this.id = id; this.onmessage = null; this.csrf = null; this.meta = null; this.first = true; this.req = 0;
    document.documentElement.classList.add('mp');
    fetch('api/account/me', { credentials: 'same-origin' }).then((r) => r.json()).then((j) => { this.csrf = j.csrf || null; if (!j.user) location.href = './lobby'; }).catch(() => {});
  }
  emit(m) { setTimeout(() => this.onmessage?.({ data: m }), 0); }
  terminate() { this.es?.close(); }
  api(path, body) {
    const opt = body ? { method: 'POST', headers: { 'content-type': 'application/json', ...(this.csrf ? { 'x-csrf': this.csrf } : {}) }, body: JSON.stringify(body) } : {};
    return fetch(`api/mp/game/${encodeURIComponent(this.id)}/${path}`, { credentials: 'same-origin', ...opt }).then(async (r) => ({ status: r.status, ...(await r.json().catch(() => ({}))) }));
  }
  postMessage(m) {
    switch (m.t) {
      case 'init': return this.connect();
      case 'answer': {
        const { t: _t, at, ...ans } = m;
        this.api('answer', { m: ans, at }).then((r) => { if (!r.ok) { this.emit({ t: 'stale' }); if (r.rc) this.toast(t('mp.refused')); } }).catch(() => this.emit({ t: 'stale' }));
        return;
      }
      case 'payopts':
        this.api(`payopts?idx=${m.idx | 0}&at=${m.at ?? ''}`).then((r) => this.emit({ t: 'payopts', idx: m.idx, ...(r.opts ? { opts: r.opts } : { stale: true }) })).catch(() => this.emit({ t: 'payopts', idx: m.idx, stale: true }));
        return;
      case 'place': {
        const q = encodeURIComponent(JSON.stringify({ idx: m.idx, idxs: m.idxs, pay: m.pay, picks: m.picks }));
        this.api(`place?q=${q}&at=${m.at ?? ''}`).then((r) => this.emit({ t: 'place', req: m.req, ...(r.stale ? { stale: true } : r) })).catch(() => this.emit({ t: 'place', req: m.req, stale: true }));
        return;
      }
      // TFMBot's recommendation: only at a table that allows it (meta.hints), through the server (POST .../hint)
      case 'hint':
        if (!this.meta?.hints) return this.emit({ t: 'hint', idx: -1, think: null });
        this.api('hint', { op: m.op === 'sellhint' ? 'sellhint' : 'hint' }).then((r) => this.emit({ t: 'hint', idx: Number.isInteger(r.idx) ? r.idx : -1, think: r.think ?? null }))
          .catch(() => this.emit({ t: 'hint', idx: -1, think: null }));
        return;
      case 'buyhint': return this.emit({ t: 'buyhint', yes: null });
      case 'undo': case 'confirm': case 'autoplay': case 'finish': return this.toast(t('mp.noUndo'));
      case 'new': location.href = './lobby'; return;
      default: return;                                       // (settings, shown, save, static: nothing to do here)
    }
  }
  timed() { return !!this.meta && this.meta.timer?.preset !== 'none' && this.meta.timer?.preset !== 'corr'; }
  // the in-game menu's hooks (title.js) -- a timed game: Concede; an untimed one: Leave game; both: Propose
  // abandoning. (Set once the app exists: this stand-in is made, and connects, while the app is still being built)
  hook() {
    const a = window.app;
    if (!a || a.mpGame === this.id) return;
    a.mpGame = this.id; a.mpConcede = () => this.act('concede'); a.mpLeave = () => this.act('leave');
    a.mpAbandon = () => this.act('abandon:propose'); a.mpTimed = () => this.timed(); a.mpRunning = () => this.meta?.status === 'running';
  }
  connect() {
    this.hook(); setTimeout(() => this.hook(), 0);
    this.es = new EventSource(`api/mp/game/${encodeURIComponent(this.id)}/stream`);
    this.es.addEventListener('static', (e) => this.emit(JSON.parse(e.data)));
    this.es.addEventListener('view', (e) => {
      const v = JSON.parse(e.data);
      if (this.first) { this.first = false; this.emit({ t: 'progress', frac: 1, msg: 'ready' }); this.emit({ ...v, fresh: true }); }
      else this.emit(v);
    });
    this.es.addEventListener('mp', (e) => { this.meta = JSON.parse(e.data); this.meta.at = Date.now(); document.documentElement.classList.toggle('mp-hints', !!this.meta.hints); this.strip(); });
    this.es.onerror = () => { if (this.es.readyState === 2) this.toast(t('mp.lost')); };
    clearInterval(this.tick); this.tick = setInterval(() => this.strip(), 1000);
  }
  toast(msg) { window.app?.toast?.(msg); }
  // the players, whose decision it is and the time left (out of time: Boot; booted: the kick countdown); a proposal to abandon;
  // Concede (timed) or Leave for now (untimed); at the end the results (people only, the conceded in order, the
  // rating changes) and, for the last player in a game the others conceded, Continue against TFMBot
  strip() {
    const m = this.meta;
    if (!m) return;
    this.hook();
    let el = document.getElementById('mpstrip');
    if (!el) {
      el = document.createElement('div'); el.id = 'mpstrip'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', t('mp.players'));
      document.body.appendChild(el);
      el.addEventListener('click', (e) => { const b = e.target.closest('button[data-mp]'); if (b) this.act(b.dataset.mp); });
    }
    const gone = (Date.now() - m.at) / 1000;
    const name = (p) => m.seats.find((s) => s.p === p)?.name || '?';
    const me = m.seats.find((s) => s.p === m.me);
    const running = m.status === 'running', active = me && !me.conceded;
    const seats = m.seats.map((s) => {
      const c = m.clocks[s.p], left = c ? Math.max(0, Math.round(c.left - gone)) : null, boot = s.boot != null ? Math.max(0, Math.round(s.boot - gone)) : null;
      const st = s.conceded ? (s.kicked ? t('mp.kicked') : t('mp.concededN', { n: ordinal(s.concede_n) })) : s.kind === 'bot' ? 'TFMBot' : boot != null ? t('mp.kickIn', { s: boot })
        : s.over ? t('mp.outOfTime') : s.left ? t('mp.away') : s.online ? '' : t('mp.offline');
      const bootBtn = running && active && s.p !== m.me && s.over && boot == null && !s.conceded ? ` <button data-mp="boot:${s.p}" class="mpboot">${esc(t('mp.boot'))}</button>` : '';
      return `<span class="mps${c ? ' on' : ''}${(left != null && left <= 10) || s.over ? ' low' : ''}"><b>${esc(s.name)}${s.p === m.me ? ` (${esc(t('mp.you'))})` : ''}</b>${st ? ` <small>${esc(st)}</small>` : ''}${left != null ? ` <i>${fmt(left)}</i>` : ''}${bootBtn}</span>`;
    }).join('');
    let btns = '';
    if (m.status === 'finished' || m.status === 'abandoned') {
      btns = `<span class="mpres">${this.result(m)}</span>` + (m.result?.cont === m.me ? `<button data-mp="continue" class="primary">${esc(t('mp.continue'))}</button>` : '') + `<a href="./lobby">${esc(t('mp.toLobby'))}</a>`;
    } else if (m.status === 'continued') {
      btns = `<span class="mpres">${esc(t('mp.practice'))}</span><a href="./lobby">${esc(t('mp.toLobby'))}</a>`;
    } else if (!active) {
      btns = `<a href="./lobby">${esc(t('mp.toLobby'))}</a>`;
    } else {
      const me0 = m.seats.find((s) => s.p === m.me);
      if (me0?.boot != null) btns += `<span class="mpwarn">${esc(t('mp.moveNow', { s: Math.max(0, Math.round(me0.boot - gone)) }))}</span>`;
      else if (me0?.over) btns += `<span class="mpwarn">${esc(t('mp.youOver'))}</span>`;
      const ab = m.abandon;
      if (ab) btns += ab.yes.includes(m.me) ? `<span class="mpab">${esc(t('mp.abandonWait'))}</span>${ab.by === m.me ? `<button data-mp="abandon:withdraw">${esc(t('mp.abandonWithdraw'))}</button>` : ''}`
        : `<span class="mpab">${esc(t('mp.abandonAsk', { who: name(ab.by) }))}</span><button data-mp="abandon:accept" class="primary">${esc(t('mp.accept'))}</button><button data-mp="abandon:decline">${esc(t('mp.decline'))}</button>`;
      else if (m.abandonNo && Date.now() - m.abandonNo.at < 60000) btns += `<span class="mpab">${esc(t('mp.abandonDeclined', { who: name(m.abandonNo.by) }))}</span>`;
      btns += this.timed() ? `<button data-mp="concede">${esc(t('mp.concede'))}</button>` : `<button data-mp="leave">${esc(t('mp.leave'))}</button>`;
    }
    el.innerHTML = `<div class="mpseats">${seats}</div><div class="mpbtns">${btns}</div>`;
  }
  // the results line: who won (or abandoned), then every player ranked -- score, "(conceded 1st)", rating change; TFMBot not ranked
  result(m) {
    const r = m.result; if (!r) return esc(t('mp.over'));
    if (r.abandoned) return esc(t('mp.abandoned'));
    const nm = (p) => m.seats.find((s) => s.p === p)?.name || '?';
    const head = r.tie ? t('mp.tie') : r.early ? t('mp.wonByConcession', { who: nm(r.ranked[0]) }) : t('mp.won', { who: nm(r.ranked[0]) });
    const rows = r.ranked.map((p, i) => {
      const c = r.conceded?.[p], d = r.elo?.[p];
      const sub = c ? ` <small>(${esc(c.kicked ? t('mp.kicked') : t('mp.concededN', { n: ordinal(c.n) }))})</small>` : '';
      return `<span class="mprow">${i + 1}. <b>${esc(nm(p))}</b> ${r.vp?.[p] ?? ''} VP${sub}${d != null ? ` <i class="${d >= 0 ? 'up' : 'down'}">${d > 0 ? '+' : ''}${d}</i>` : ''}</span>`;
    }).join('');
    const bots = (r.bots || []).map((p) => `<span class="mprow bot">${esc(nm(p))} ${r.vp?.[p] ?? ''} VP <small>(${esc(t('mp.notRanked'))})</small></span>`).join('');
    return `<b>${esc(head)}</b> ${rows}${bots}`;
  }
  async act(op) {
    if (op === 'concede' && !confirm(t('mp.concedeAsk'))) return;
    if (op === 'leave') { await this.api('leave', {}); location.href = './lobby'; return; }
    let body = {};
    if (op.startsWith('boot:')) { body = { p: +op.slice(5) }; op = 'boot'; }
    else if (op.startsWith('abandon:')) { body = { act: op.slice(8) }; if (body.act === 'propose' && !confirm(t('mp.abandonPropose'))) return; op = 'abandon'; }
    const r = await this.api(op, body);
    if (r.error) this.toast(r.error);
  }
}
