// perf.js -- how the first 30 s after the board is shown run on the player's own machine (once per page load).
// The main thread's long tasks (PerformanceObserver 'longtask': Chrome / Edge / Opera; not Safari / Firefox) from the
// moment the loading screen goes: count, total and longest, with the time it took to get there, the GPU (WebGL's
// unmasked renderer string, where the browser gives it), whether it compiles shaders in parallel, the quality level
// and whether any shader program was built after the board was shown (there should be none: board3d.js warmAll).
// Sent with report() as kind 'perf-reveal' -- one fixed detail, so at most one per page -- and only when the board
// was slow to use: a task over 250 ms or over 1 s of them in all.
//
// With it, where the time to the board went (phases): ms since the page started loading at which -- the browser's own
// timings: the page arrived (html) and was parsed (dom); the scripts' downloads were done (js: the last one; jsKB:
// bytes over the wire); the map textures arrived (texGet). The app's marks ('tfm:<name>', the first of each):
// main.js ran (main: the scripts parsed and run), the UI language (lang), the 3D board built (gl0 -> gl: the WebGL
// context, the scene, the first programs queued), the worker started (worker), its engine downloaded (wasmGet0 ->
// wasmGet) and compiled + instantiated (wasm), the game asked for (init) and set up (engine), the engine's data
// (static) and first view (view) here, the map textures in (tex) and baked (terrain), the shader warm-up (board3d.js
// warmAll: warm -> bench -> warmTiles -> warmScene -> warmDone; the tiles from setMap where it can), the board shown
// (reveal), the bot's first reply (bot).
import { report } from './shared.js';
import { PERF_B, PERF_C, PERF_D, gfx } from '../board/quality.js';

const WINDOW_MS = 30000;
let started = false;
// a load phase's moment (the first one counts); at = ms on this page's clock, else now
export function mark(name, at) {
  try { if (!performance.getEntriesByName('tfm:' + name, 'mark').length) performance.mark('tfm:' + name, at != null ? { startTime: at } : undefined); } catch { /* no User Timing */ }
}
// the worker's phases (worker.js: wall-clock ms) on this page's clock
export function workerMarks(m) {
  for (const [k, v] of Object.entries(m || {})) if (Number.isFinite(v)) mark(k, Math.max(0, v - performance.timeOrigin));
}
function phases() {
  const P = {};
  try {
    const nav = performance.getEntriesByType('navigation')[0];
    if (nav) { P.html = nav.responseEnd; P.dom = nav.domInteractive; }
    let js = 0, kb = 0, tex = 0;
    for (const e of performance.getEntriesByType('resource')) {
      if (/\.m?js(\?|$)/.test(e.name)) { js = Math.max(js, e.responseEnd); kb += (e.transferSize || 0) / 1024; }
      else if (/\.webp(\?|$)/.test(e.name)) tex = Math.max(tex, e.responseEnd);
    }
    Object.assign(P, { js, jsKB: kb, texGet: tex });
    for (const e of performance.getEntriesByType('mark')) { const k = e.name.slice(4); if (e.name.startsWith('tfm:') && !(k in P)) P[k] = e.startTime; }
  } catch { /* no timings */ }
  for (const k in P) P[k] = Math.round(P[k]);
  return P;
}
// steady-state frame times on the player's own machine: 30 s after the board is shown, the next 60 s of frames (the
// page's own rAF cadence: what the player sees), once a page, 3D only; 'perf-frames' (anomalies.jsonl, never a watch
// event: tools/watch/watch_live.py). Hidden-tab time is not counted (a hidden page's frames stop)
// (fps / med: the rAF cadence = the screen's refresh; drawFps: the board's drawn frames under the frame cap, fpsMode at hz)
// what Auto did with the graphics in this visit, and the title's Mars likewise (quality.js note, title.js marsLive): sent when the page is
// left, if anything is new -- did a computer start low, drop, come back? (12-24; nothing about the player, as the frame reports)
export const trails = { mars: null };
const sent = {};
const sendTrail = () => {
  for (const [kind, tr] of [['gfx-path', gfx.trail], ['mars-path', trails.mars]]) {
    if (!tr?.length || sent[kind] === tr.length + ':' + tr[tr.length - 1][0]) continue;
    sent[kind] = tr.length + ':' + tr[tr.length - 1][0];
    report(kind, tr.map((x) => x.slice(1, 4).join(' ')).join(' > ').slice(0, 300), { trail: tr, setting: gfx.setting, top: gfx.top, gpu: gfx.gpu || null, onPage: Math.round(performance.now() / 1000),
      dpr: devicePixelRatio, w: innerWidth, h: innerHeight, cores: navigator.hardwareConcurrency || null, mem: navigator.deviceMemory || null });
  }
};
try { document.addEventListener('visibilitychange', () => { if (document.hidden) sendTrail(); }); addEventListener('pagehide', sendTrail); } catch { /* no DOM */ }

export function watchFrames(board) {
  if (!board || board.flat || watchFrames.on) return;
  watchFrames.on = true;
  const ms = [], lt = { n: 0, ms: 0, max: 0 }, inp = { ids: new Set(), max: 0 }, cpu = [];
  let last = 0, until = 0, po = null, acc = 0, R = null, r0 = null, wrap = null, draw0 = 0;
  const unwrap = () => { if (R && R.render === wrap) R.render = r0; };
  const step = (now) => {
    if (document.hidden) { last = 0; acc = 0; requestAnimationFrame(step); return; }
    if (last && now - last < 1000) { ms.push(now - last); if (acc) cpu.push(acc); }
    last = now; acc = 0;
    if (now < until) { requestAnimationFrame(step); return; }
    try { po?.disconnect(); } catch {}
    unwrap();
    if (ms.length < 60) return;
    const c = cpu.sort((a, b) => a - b), cq = (p) => (c.length ? Math.round(c[Math.min(c.length - 1, Math.floor(p * c.length))] * 10) / 10 : null);
    const s = ms.slice().sort((a, b) => a - b), q = (p) => Math.round(s[Math.min(s.length - 1, Math.floor(p * s.length))] * 10) / 10;
    let gpu = null;
    try { const gl = board.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '').slice(0, 160); } catch {}
    const info = board.renderer.info.render;
    report('perf-frames', 'frame times', { perfB: PERF_B ? 1 : 0, perfC: PERF_C ? 1 : 0, perfD: PERF_D ? 1 : 0, n: s.length, med: q(0.5), p90: q(0.9), p99: q(0.99), fps: Math.round(1000 * s.length / s.reduce((a, b) => a + b, 0)),
      level: gfx.level, setting: gfx.setting, pr: board.renderer.getPixelRatio(), calls: info.calls, tris: info.triangles, gpu,
      fpsMode: gfx.pace.mode, hz: Math.round(gfx.pace.hz), drawFps: Math.round((board.drawN - draw0) / 60),
      mobile: matchMedia('(pointer: coarse)').matches, dpr: devicePixelRatio, w: innerWidth, h: innerHeight, cores: navigator.hardwareConcurrency || null, mem: navigator.deviceMemory || null,
      longN: lt.n, longMs: Math.round(lt.ms), longMax: Math.round(lt.max), inpN: inp.ids.size, inpMax: inp.ids.size ? Math.round(inp.max) : null,
      cpuMed: cq(0.5), cpuP90: cq(0.9) });
  };
  setTimeout(() => {
    until = performance.now() + 60000;
    // the same minute's long tasks and inputs (where the browser has them)
    try {
      po = new PerformanceObserver((l) => {
        for (const e of l.getEntries()) {
          if (e.entryType === 'longtask') { lt.n++; lt.ms += e.duration; lt.max = Math.max(lt.max, e.duration); }
          else if (e.interactionId) { inp.ids.add(e.interactionId); inp.max = Math.max(inp.max, e.duration); }
        }
      });
      try { po.observe({ type: 'longtask' }); } catch {}
      try { po.observe({ type: 'event', durationThreshold: 16 }); } catch {}
    } catch { po = null; }
    // the main thread's time in render() each frame (its bakes' strips included): wrapped for the minute only
    try {
      R = board.renderer; r0 = R.render;
      wrap = function (...a) { const t0 = performance.now(); try { return r0.apply(this, a); } finally { acc += performance.now() - t0; } };
      R.render = wrap;
    } catch { R = null; }
    draw0 = board.drawN || 0;
    requestAnimationFrame(step);
  }, 30000);
}

// every 3D load, slow or not ('perf-load', once a page, a few seconds after the board is shown so the bot's first reply
// can land): the time to the board and its phases, whether Auto's loading-screen benchmark ran (bench: each window's
// median frame ms; none = a level known or learned on this device), the level, the GPU -- the startup numbers for all
// loads, where perf-reveal has the slow ones only (startup time is the biggest issue)
function reportLoad(board, toBoard, hidden0) {
  const R = board?.renderer;
  if (!R) return;
  // the main thread's long frames up to the board (Long Animation Frames, Chromium 123+; buffered from the page's start),
  // each with the scripts that ran in it -- where a slow load's time went: some Windows / Direct3D 11 machines without
  // parallel shader compile block 2-3.5 s right after the board is built, which the Mac can't reproduce (10-11)
  const lf = [];
  let lpo = null;
  try {
    if (PerformanceObserver.supportedEntryTypes?.includes('long-animation-frame')) {
      lpo = new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.startTime < toBoard) lf.push(e); });
      lpo.observe({ type: 'long-animation-frame', buffered: true });
    }
  } catch { lpo = null; }
  const loafOf = () => {
    try { lpo?.disconnect(); } catch {}
    if (!lpo) return null;
    const r = (x) => Math.round(x || 0);
    return {
      n: lf.length, ms: r(lf.reduce((s, e) => s + e.duration, 0)),
      top: lf.slice().sort((a, b) => b.duration - a.duration).slice(0, 6).map((e) => ({
        at: r(e.startTime), dur: r(e.duration), block: r(e.blockingDuration), render: e.renderStart ? r(e.startTime + e.duration - e.renderStart) : 0,
        scripts: [...(e.scripts || [])].sort((a, b) => b.duration - a.duration).slice(0, 3).map((s) => ({
          dur: r(s.duration), fn: String(s.sourceFunctionName || '').slice(0, 40), src: String(s.sourceURL || '').split('/').pop().slice(0, 40),
          pos: s.sourceCharPosition ?? null, inv: String(s.invoker || '').slice(0, 60), type: s.invokerType || null, layout: r(s.forcedStyleAndLayoutDuration),
        })),
      })),
    };
  };
  setTimeout(() => {
    let gpu = null, parallel = null;
    try {
      const gl = R.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
      gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '').slice(0, 160);
      parallel = !!gl.getExtension('KHR_parallel_shader_compile');
    } catch {}
    report('perf-load', 'time to the 3D board', {
      toBoard, phases: phases(), bench: board.bench || null, level: gfx.level, setting: gfx.setting, gpu, parallel,
      programs: R.info.programs.length, warm: board.warmed || null, hidden: hidden0 || document.hidden,
      mobile: matchMedia('(pointer: coarse)').matches, dpr: devicePixelRatio, w: innerWidth, h: innerHeight,
      cores: navigator.hardwareConcurrency || null, mem: navigator.deviceMemory || null, loaf: loafOf(),
    });
  }, 5000);
}

export function watchReveal(board) {
  if (started) return;
  started = true;
  const t0 = performance.now(), toBoard = Math.round(t0);       // (ms since the page started loading)
  mark('reveal', t0);
  reportLoad(board, toBoard, document.hidden);
  let po = null;
  const lt = [];
  try {
    if (!PerformanceObserver.supportedEntryTypes?.includes('longtask')) return;
    po = new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.startTime + e.duration >= t0) lt.push(Math.round(e.duration)); });
    po.observe({ type: 'longtask' });
  } catch { return; }
  const R = board?.renderer, progs0 = R?.info.programs.length ?? null;
  let hidden = document.hidden;
  const onVis = () => { if (document.hidden) hidden = true; };
  document.addEventListener('visibilitychange', onVis);
  setTimeout(() => {
    try { po.disconnect(); } catch {}
    document.removeEventListener('visibilitychange', onVis);
    const n = lt.length, total = lt.reduce((s, x) => s + x, 0), max = lt.reduce((m, x) => Math.max(m, x), 0);
    if (!(max > 250 || total > 1000)) return;
    let gpu = null, parallel = null;
    try {
      const gl = R?.getContext();
      if (gl) {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '').slice(0, 160);
        parallel = !!gl.getExtension('KHR_parallel_shader_compile');
      }
    } catch {}
    report('perf-reveal', 'long tasks in the 30 s after the board was shown', {
      n, total, max, top: lt.sort((a, b) => b - a).slice(0, 5), toBoard, board: R ? '3d' : '2d', gpu, parallel,
      level: gfx.level, setting: gfx.setting, programs: progs0, compiledAfter: R && progs0 != null ? R.info.programs.length - progs0 : null,
      warm: board?.warmed || null, hidden, mobile: matchMedia('(pointer: coarse)').matches, dpr: devicePixelRatio, w: innerWidth, h: innerHeight,
      cores: navigator.hardwareConcurrency || null, mem: navigator.deviceMemory || null, phases: phases(),
    });
  }, WINDOW_MS);
}
