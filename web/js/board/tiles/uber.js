// uber.js -- one shader program for the tile surfaces that have code of their own.
//
// About twenty tile materials (the lava, the Nuclear Zone's ground and panels, the Mohole's, the Capital's
// marble and squares, the Ecological Zone's, the industrial belts and yards, the Restricted Area's...) each patch
// three.js's standard (or basic) material with a little GLSL of their own (onBeforeCompile). Each patch made a
// whole new program -- ~100 KB of GLSL, the most expensive thing the board compiles. Here those patches are merged
// into ONE program per base material: every kind's code is in it, picked per draw by a uniform (uUberK), so the
// pictures are the kinds' own, bit for bit, and the board compiles one program instead of ~20.
//
// How: each kind's own onBeforeCompile is run once on the base source (the merge is fixed the first time any of
// them is compiled -- tile_art.js makes every kind first, uberKinds), with String.prototype.replace watched to see
// what it inserts at which `#include <...>` line. Its declarations go once into the merged source: functions and
// uniforms shared by name (renamed where two kinds differ), its attributes and varyings onto a few generic vec4
// slots (aU0.., vU0..: the GPU's attribute and varying limits would not hold all of them), its geometry's
// attributes given the generic names too (uberGeo). Its statements inside main() go in `if (uUberK == k) { ... }`,
// locals that one insertion declares and a later one uses lifted to the top of main (renamed per kind). A kind
// whose patch does anything else keeps its own program, as before.
import * as THREE from 'three';
import { nmSources, nmUniformsInto } from '../matnorm.js';

const ANCHOR = /^#include <(\w+)>$/;
const TYPES = 'float|int|bool|uint|vec2|vec3|vec4|ivec2|ivec3|ivec4|mat2|mat3|mat4';
const DECL = new RegExp(`^(const\\s+)?(${TYPES})\\s+([A-Za-z_]\\w*)\\b(?!\\s*\\()`);
const SWZ = { float: '.x', vec2: '.xy', vec3: '.xyz', vec4: '' };

const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, '');
const word = (name) => new RegExp(`(?<![.\\w])${name}(?!\\w)`, 'g');
// top-level pieces of a GLSL snippet: statements ending in ';', blocks / functions ending in '}', '#' lines
function pieces(src) {
  const out = []; let cur = '', d = 0;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (d === 0 && c === '#' && !cur.trim()) { const e = src.indexOf('\n', i); const j = e < 0 ? src.length : e; out.push(src.slice(i, j).trim()); i = j; cur = ''; continue; }
    cur += c;
    if (c === '(' || c === '{' || c === '[') d++;
    else if (c === ')' || c === '}' || c === ']') { d--; if (d === 0 && c === '}') { out.push(cur.trim()); cur = ''; } }
    else if (c === ';' && d === 0) { out.push(cur.trim()); cur = ''; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter(Boolean);
}
// split a declarator list at its top-level commas
function declarators(s) {
  const out = []; let cur = '', d = 0;
  for (const c of s) { if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; if (c === ',' && d === 0) { out.push(cur.trim()); cur = ''; } else cur += c; }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
const BLANK = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
BLANK.needsUpdate = true;
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };

export class Uber {
  constructor(name, lib) {
    this.name = name;          // 'standard' | 'basic'
    this.lib = lib;            // three.js ShaderLib entry: { vertexShader, fragmentShader }
    this.kinds = new Map();    // key -> { key, patch, mat }
    this.orig = new WeakMap(); // material -> its own onBeforeCompile
    this.frozen = null;
    this.makeAll = null;       // () => make one material of every kind (tile_art.js)
    this.solo = new Set();     // kinds left with their own program
  }
  // a tile material with its own onBeforeCompile becomes one kind of the merged material
  adopt(m, key) {
    const own = m.onBeforeCompile, U = this;
    this.orig.set(m, own);
    m.userData.uberKey = key;
    if (!this.kinds.has(key) && !this.frozen) this.kinds.set(key, { key, patch: own, mat: m });
    m.onBeforeCompile = function (s, r) { U.patch(this, s, r); };
    m.customProgramCacheKey = () => U.cacheKey(key);
    return m;
  }
  merged(key) { this.freeze(); return this.index.has(key); }
  cacheKey(key) { return this.merged(key) ? `uber:${this.name}:${this.frozen.hash}` : `solo:${key}`; }
  patch(m, s, r) {
    this.freeze();
    const key = m.userData.uberKey, own = this.orig.get(m) || this.kinds.get(key)?.patch;
    nmUniformsInto(m, s.uniforms);                 // (matnorm.js: vertex colours, flat shading, tone mapping as uniforms)
    if (!this.index.has(key)) {
      own?.call(m, s, r);
      try { const n = nmSources(s.vertexShader, s.fragmentShader); s.vertexShader = n.vs; s.fragmentShader = n.fs; } catch (e) { console.warn('uber: solo', key, e); }
      return;
    }
    // its uniforms: its own patch, run on empty sources
    own?.call(m, { vertexShader: '', fragmentShader: '', uniforms: s.uniforms, defines: s.defines || {} }, r);
    s.uniforms.uUberK = { value: this.index.get(key) };
    // the other kinds' textures: a blank one (a sampler left unset reads unit 0 -- an error where a cube map is
    // bound there, and that draw is dropped)
    for (const [n, t] of this.frozen.uniforms) if (t === 'sampler2D' && !s.uniforms[n]) s.uniforms[n] = { value: BLANK };
    s.vertexShader = this.frozen.vs;
    s.fragmentShader = this.frozen.fs;
  }
  // A plain material of the base kind (no code of its own: matnorm.js, basic ones) as kind 0 of the merged program --
  // every kind's code skipped, the base material's own picture -- so where it is drawn like the merged kinds (opaque,
  // front faces) the two share one program. (plainHook / plainKey: one function each, shared, and recognizable)
  plain(m) {
    const U = this;
    this.plainHook ||= function (s) {
      U.freeze();
      nmUniformsInto(this, s.uniforms);
      s.uniforms.uUberK = { value: 0 };
      for (const [n, t] of U.frozen.uniforms) if (t === 'sampler2D' && !s.uniforms[n]) s.uniforms[n] = { value: BLANK };
      s.vertexShader = U.frozen.vs;
      s.fragmentShader = U.frozen.fs;
    };
    this.plainKey ||= () => { U.freeze(); return `uber:${U.name}:${U.frozen.hash}`; };
    m.onBeforeCompile = this.plainHook;
    m.customProgramCacheKey = this.plainKey;
    return m;
  }
  // a geometry drawn with a merged kind: its own attributes also under the generic names
  geo(g, key) {
    const K = this.frozen && this.byKey.get(key);
    if (!g || !K || g.__uber === key) return;
    g.__uber = key;
    // each as a vec4 of floats (a shorter one widened: what the shader reads of it is the same) -- every kind the same
    // vertex layout, so drivers build one pipeline for the merged program, not one per kind
    for (const [from, to] of K.attrMap) {
      const a = g.attributes[from];
      if (!a) continue;
      let w = a;
      if (a.itemSize !== 4 || !(a.array instanceof Float32Array) || a.normalized) {
        const n = a.count, d = new Float32Array(n * 4);
        for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) d[i * 4 + c] = c < a.itemSize ? a.getComponent(i, c) : c === 3 ? 1 : 0;
        w = new THREE.BufferAttribute(d, 4);
      }
      if (g.attributes[to] !== w) g.setAttribute(to, w);
    }
  }

  // ---------------------------------------------------------------- the merge (once)
  freeze() {
    if (this.frozen) return;
    try { this.makeAll?.(); } catch (e) { console.warn('uber: making the kinds', e); }
    this.index = new Map(); this.byKey = new Map();
    const lib = this.lib, kinds = [];
    let id = 0;
    for (const k of [...this.kinds.values()].sort((a, b) => (a.key < b.key ? -1 : 1))) {     // (a stable order: the same source on every load)
      try { const K = this.analyse(k, ++id); if (K) kinds.push(K); else this.solo.add(k.key); } catch (e) { console.warn('uber: kind', k.key, e); this.solo.add(k.key); }
    }
    // shared uniforms: one declaration per name
    const uniforms = new Map();
    for (const K of kinds) for (const stage of ['v', 'f']) for (const it of K[stage].items) {
      if (it.kind !== 'uniform') continue;
      const u = uniforms.get(it.name); if (u && u !== it.type) throw new Error(`uber: uniform ${it.name} ${u} / ${it.type}`);
      uniforms.set(it.name, it.type);
    }
    // shared functions / consts: one copy of what two kinds declare the same -- compared as they will be written
    // (a function that reads a kind's attribute or varying reads that kind's slot; one that calls a renamed function
    // calls that kind's copy); a name two kinds use for different code is renamed for the later one, until none is
    const globalsV = new Map(), globalsF = new Map();
    for (let changed = true; changed;) {
      changed = false;
      for (const G of [globalsV, globalsF]) G.clear();
      for (const K of kinds) for (const stage of ['v', 'f']) {
        const G = stage === 'v' ? globalsV : globalsF;
        for (const it of K[stage].items) {
          if (it.kind === 'uniform') continue;
          const name = K.global.get(it.name) || it.name, text = this.apply(K, it.text, false), have = G.get(name);
          if (have === undefined) G.set(name, { text });
          else if (have.text !== text) { K.global.set(it.name, `${it.name}_u${K.id}`); changed = true; }
        }
      }
    }
    // every text of each kind gets its names fixed: global renames, attribute / varying aliases, its lifted locals
    for (const K of kinds) this.finish(K);
    const nA = Math.max(0, ...kinds.map((K) => K.attrs.length)), nV = Math.max(0, ...kinds.map((K) => K.vars.length));
    const decl = (stage) => [
      'uniform int uUberK;',
      // (a kind's code reads vColor; a variant built for a material without vertex colours still has to compile)
      ...(stage === 'f' ? ['#if !defined( USE_COLOR ) && !defined( USE_COLOR_ALPHA )', '#define vColor vec3( 1.0 )', '#endif'] : []),
      ...[...uniforms].map(([n, t]) => `uniform ${t} ${n};`),
      ...(stage === 'v' ? Array.from({ length: nA }, (_, i) => `attribute vec4 aU${i};`) : []),
      ...Array.from({ length: nV }, (_, i) => `varying vec4 vU${i};`),
      ...[...(stage === 'v' ? globalsV : globalsF).values()].map((g) => g.text),
    ].join('\n');
    const build = (stage) => {
      const src = stage === 'v' ? lib.vertexShader : lib.fragmentShader;
      const lines = src.split('\n'), out = [];
      let inMain = false;
      for (const line of lines) {
        const t = line.trim();
        if (/^void\s+main\s*\(\s*\)\s*\{/.test(t)) {
          inMain = true; out.push(line);
          for (const K of kinds) for (const h of K[stage].hoist) out.push(h);
          continue;
        }
        const m = t.match(ANCHOR);
        if (!m) { out.push(line); continue; }
        const A = m[1];
        if (!inMain) {
          for (const K of kinds) if (K[stage].at.get(A)?.before) out.push(K[stage].at.get(A).before);
          out.push(line);
          if (A === 'common') out.push(decl(stage));
          for (const K of kinds) if (K[stage].at.get(A)?.after) out.push(K[stage].at.get(A).after);
          continue;
        }
        const chain = (part) => {
          const ks = kinds.filter((K) => K[stage].at.get(A)?.[part]);
          if (!ks.length) return null;
          return ks.map((K, i) => `${i ? 'else ' : ''}if (uUberK == ${K.id}) {\n${K[stage].at.get(A)[part]}\n}`).join('\n');
        };
        const b = chain('before'), a = chain('after'), rp = chain('replace');
        if (b) out.push(b);
        out.push(rp ? `${rp}\nelse {\n${line}\n}` : line);
        if (a) out.push(a);
      }
      return out.join('\n');
    };
    const { vs, fs } = nmSources(build('v'), build('f'));   // (the switches: matnorm.js)
    for (const K of kinds) { this.index.set(K.key, K.id); this.byKey.set(K.key, K); }
    this.frozen = { vs, fs, uniforms, hash: hash(vs + '\u0000' + fs), kinds: kinds.map((K) => K.key) };
  }
  // a kind's names in one of its texts: global renames, attribute / varying aliases, and (in main) its lifted locals
  apply(K, text, inMain) {
    let s = text;
    for (const [from, to] of K.global) s = s.replace(word(from), to);
    if (inMain) for (const [from, to] of K.local) s = s.replace(word(from), to);
    for (const [from, to] of K.alias) s = s.replace(word(from), to);
    return s;
  }
  finish(K) {
    for (const stage of ['v', 'f']) {
      for (const at of K[stage].at.values()) for (const part of ['before', 'after', 'replace']) at[part] = at[part] && this.apply(K, at[part], true);
      K[stage].hoist = K[stage].hoist.map((h) => this.apply(K, h, true));
    }
  }
  // one kind: what its patch inserts where, parsed
  analyse(k, id) {
    const lib = this.lib, rec = [], R = String.prototype.replace;
    const probe = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: {}, defines: {} };
    String.prototype.replace = function (a, b) {
      if (typeof a === 'string' && typeof b === 'string' && ANCHOR.test(a)) rec.push({ stage: String(this).includes('#include <project_vertex>') ? 'v' : 'f', A: a.match(ANCHOR)[1], a, b });
      return R.apply(this, arguments);
    };
    try { k.patch.call(k.mat, probe, null); } finally { String.prototype.replace = R; }
    // the records must explain the patch exactly (else: its own program)
    const K = { key: k.key, id, global: new Map(), local: new Map(), alias: new Map(), attrs: [], vars: [], attrMap: new Map(), v: { at: new Map(), items: [], hoist: [] }, f: { at: new Map(), items: [], hoist: [] } };
    for (const stage of ['v', 'f']) {
      let s = stage === 'v' ? lib.vertexShader : lib.fragmentShader;
      for (const r of rec.filter((x) => x.stage === stage)) {
        const at = K[stage].at.get(r.A) || { before: '', after: '', replace: '' };
        const i = r.b.indexOf(r.a);
        if (i < 0) { if (at.replace) return null; at.replace = r.b; }
        else { at.before = at.before + r.b.slice(0, i); at.after = r.b.slice(i + r.a.length) + at.after; }
        K[stage].at.set(r.A, at);
        s = R.call(s, r.a, r.b);
      }
      if (s !== (stage === 'v' ? probe.vertexShader : probe.fragmentShader)) return null;
    }
    // global insertions: declarations; main insertions: statements
    const mainAt = (stage) => { const src = stage === 'v' ? lib.vertexShader : lib.fragmentShader, m = src.indexOf('void main()'); return (A) => src.indexOf(`#include <${A}>`) > m; };
    for (const stage of ['v', 'f']) {
      const inMain = mainAt(stage);
      for (const [A, at] of K[stage].at) {
        for (const part of ['before', 'after', 'replace']) at[part] = stripComments(at[part]).trim();
        if (inMain(A)) continue;
        for (const part of ['before', 'after', 'replace']) {
          if (!at[part]) continue;
          if (part === 'replace') return null;
          const kept = [];
          for (const p of pieces(at[part])) {
            if (p.startsWith('#')) return null;                            // (a #define of its own: not merged)
            let m;
            if ((m = p.match(/^(attribute|varying|uniform)\s+(?:highp\s+|mediump\s+|lowp\s+)?(\w+)\s+([\s\S]+);$/))) {
              for (const name of declarators(m[3])) {
                if (!/^\w+$/.test(name)) return null;
                if (m[1] === 'attribute') { if (!K.attrs.some((x) => x.name === name)) K.attrs.push({ name, type: m[2] }); }
                else if (m[1] === 'varying') { if (!K.vars.some((x) => x.name === name)) K.vars.push({ name, type: m[2] }); }
                else K[stage].items.push({ kind: 'uniform', name, type: m[2] });
              }
            } else if ((m = p.match(/^(?:const\s+)?\w+\s+(\w+)\s*(\(|=|;|\[)/))) {
              K[stage].items.push({ kind: m[2] === '(' ? 'func' : 'const', name: m[1], text: p.endsWith('}') || p.endsWith(';') ? p : p + ';' });
            } else kept.push(p);
          }
          if (kept.length) return null;
          at[part] = '';
        }
      }
    }
    // attributes / varyings onto the generic vec4 slots
    if (K.attrs.length > 4 || K.vars.length > 3) return null;
    for (const [list, pre, map] of [[K.attrs, 'aU', true], [K.vars, 'vU', false]]) list.forEach((x, i) => {
      if (!(x.type in SWZ)) throw new Error(`uber: ${x.name} ${x.type}`);
      K.alias.set(x.name, `${pre}${i}${SWZ[x.type]}`);
      if (map) K.attrMap.set(x.name, `${pre}${i}`);
    });
    // main insertions: locals declared at their top level are lifted to the top of main (renamed for this kind)
    for (const stage of ['v', 'f']) {
      const inMain = mainAt(stage), locals = new Map();
      for (const [A, at] of K[stage].at) if (inMain(A)) for (const part of ['before', 'after', 'replace']) {
        if (!at[part]) continue;
        at[part] = pieces(at[part]).map((p) => {
          const m = p.match(DECL);
          if (!m || p.startsWith('return')) return p;
          const body = p.replace(/;$/, '').replace(/^(const\s+)?\w+\s+/, '');
          if (m[1]) { for (const d of declarators(body)) locals.set(d.split('=')[0].trim(), null); K[stage].hoist.push(p.endsWith(';') ? p : p + ';'); return ''; }
          const out = [];
          for (const d of declarators(body)) {
            const eq = d.indexOf('='), name = (eq < 0 ? d : d.slice(0, eq)).trim();
            if (!/^\w+$/.test(name)) throw new Error(`uber: local ${d}`);
            locals.set(name, m[2]);
            K[stage].hoist.push(`${m[2]} ${name};`);
            if (eq >= 0) out.push(`${name} = ${d.slice(eq + 1).trim()};`);
          }
          return out.join(' ');
        }).join('\n');
      }
      for (const name of locals.keys()) K.local.set(name, `u${id}_${name}`);
    }
    return K;
  }
}

export const UBER = { standard: new Uber('standard', THREE.ShaderLib.standard), basic: new Uber('basic', THREE.ShaderLib.basic) };
// a tile material that patches its shader (onBeforeCompile + customProgramCacheKey set): one kind of the merged one
export function adoptUber(m) {
  if (typeof location !== 'undefined' && /[?&](nomerge|nouber)\b/.test(location.search)) return m;   // (side-by-side checks: matnorm.js)
  const U = m.isMeshPhysicalMaterial ? null : m.isMeshStandardMaterial ? UBER.standard : m.isMeshBasicMaterial ? UBER.basic : null;
  return U ? U.adopt(m, m.customProgramCacheKey()) : m;
}
export const uberOf = (m) => (m.userData?.uberKey ? (m.isMeshStandardMaterial ? UBER.standard : UBER.basic) : null);
