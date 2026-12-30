// steady.js -- is it lastingly slow, or did something else just get in the way? One rule for everything that lowers the graphics by itself
// (quality.js: the board's level, its resolution, the 2D map offer; app/title_mars.js: the title's planet) .
// Frames are judged in windows. A window is slow when its middle frame is over the limit AND even its faster quarter is close to it: a card
// that draws a good part of the frames on time can do the work -- something else (another program on the card, a burst of loading) held up the
// rest. Three slow windows of the last four = lasting. Windows the caller calls noisy (loading, a tab switch, a level change) do not count.
// The way back up: a calm spell (every window on time) of `upWait`, which doubles after each climb that did not hold.
const q = (s, x) => s[Math.min(s.length - 1, Math.floor(x * s.length))];

export class Steady {
  // slowMs: the middle frame time that is not smooth; win: a window (ms); up: the first wait before a climb, upMax: the longest
  constructor({ slowMs = 28, win = 5000, up = 75e3, upMax = 20 * 60e3 } = {}) {
    this.slowMs = slowMs; this.win = win; this.upWait = up; this.upMax = upMax;
    this.climbed = 0; this.reset(0);
  }
  // start over (a noisy moment, a new level): the frames and verdicts so far say nothing about what comes
  reset(now, settle = 0) { this.t = []; this.from = now + settle; this.last = []; this.calm = 0; }
  // the current window only (a tab switch, a hitch of loading)
  skip(now) { this.t = []; this.from = Math.max(this.from, now); }
  // one frame (ms since the one before). Null, or at a window's end { med, p25, p75, slow, clear, lasting, climb }
  push(now, ms) {
    if (now < this.from) return null;
    this.t.push(ms);
    if (now - this.from < this.win || this.t.length < 5) return null;
    const s = this.t.sort((a, b) => a - b), med = q(s, 0.5), p25 = q(s, 0.25), p75 = q(s, 0.75);
    const slow = med > this.slowMs && p25 > this.slowMs * 0.75, clear = p75 <= 21, span = now - this.from;
    this.t = []; this.from = now;
    this.last.push(slow); if (this.last.length > 4) this.last.shift();
    this.calm = clear ? this.calm + span : 0;
    // (a climb just made that turns out too much: one slow window is enough to go back)
    const failed = this.climbed && now - this.climbed < 90e3 && slow;
    const lasting = failed || this.last.filter(Boolean).length >= 3;
    return { med, p25, p75, slow, clear, lasting, climb: this.calm >= this.upWait };
  }
  // the caller went down a step / up a step
  down(now, settle = 0) { if (this.climbed && now - this.climbed < 120e3) this.upWait = Math.min(this.upMax, this.upWait * 2); this.climbed = 0; this.reset(now, settle); }
  climb(now, settle = 0) { this.climbed = now; this.reset(now, settle); }
}

// what went wrong in which visit, kept for a day: something is remembered for this device only once it happened in two separate visits.
// key: the localStorage entry; note(): this visit had it; clear(): this visit came through after all; list(): the visits of the last day
const DAY = 26 * 3600e3, VISIT = Date.now();
export class Memory {
  constructor(key, sig = '') { this.key = key; this.sig = sig; }
  list() { try { const j = JSON.parse(localStorage.getItem(this.key) || 'null'); return j && j.sig === this.sig ? j.v.filter((x) => Date.now() - x.t < DAY) : []; } catch { return []; } }
  put(v) { try { if (v.length) localStorage.setItem(this.key, JSON.stringify({ sig: this.sig, v })); else localStorage.removeItem(this.key); } catch { /* private mode */ } }
  note(x = {}) { this.put([...this.list().filter((y) => y.t !== VISIT), { ...x, t: VISIT }].slice(-4)); }
  clear() { this.put(this.list().filter((y) => y.t !== VISIT)); }
  // the earlier visits (not this one), if there are two at least 10 minutes apart: else null
  repeated() { const v = this.list().filter((y) => y.t !== VISIT); return v.length > 1 && v[v.length - 1].t - v[0].t > 600e3 ? v : null; }
}
