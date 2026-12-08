// matnorm.js -- fewer shader programs, the same picture. three.js builds one program per combination of a built-in
// material's features (vertex colours, a map, an emissive map, an environment map, normals, flat shading, tone
// mapping...): the board's standard / basic / points materials came to ~45 programs (~100 KB of GLSL each for the
// standard ones) for a handful of looks. Each standard / basic material here:
//   - gets the features it lacks in a form that changes nothing on screen -- white vertex colours, a 1x1 white map and
//     emissive map, the shared environment at intensity 0, unused normals for unlit ones;
//   - has three switches turned into uniforms of one shared patch (normPatch) instead of #defines: whether it uses the
//     mesh's vertex colours (uNmVC: a mesh's own colours that its material ignores multiply by white), flat shading
//     (uNmFlat: the face normal from the derivatives, as three.js's FLAT_SHADED) and tone mapping (uNmTM).
//   - opaque ones are drawn without blending (as three.js draws them anyway) and set their alpha to 1 by a uniform
//     (uNmOpq) instead of the OPAQUE define, so see-through and opaque share a program.
// So they share a few programs; what still splits them: double-sided / back faces, instancing, alpha test. Instanced
// meshes get white instance colours where they have none; a two-sided geometry (twoSided) stands in for a
// double-sided material where that is simpler. The merged tile surfaces (uber.js) get the same switches; other custom
// (onBeforeCompile) materials and ShaderMaterials are left alone.
//
// When: as a mesh or points object gets its geometry and material (the setters below) -- before the renderer ever
// sees it. (Not at draw time: an attribute added then is skipped by three.js's vertex-array cache for good.) The
// switches stay switches: setting vertexColors / flatShading / toneMapped on a normalized material later (a cloned
// flag's vertexColors = false) moves its uniform, never its program; a clone carries the material's own values
// (userData.nm) and is normalized in turn.
import * as THREE from 'three';
import { UBER, uberOf } from './tiles/uber.js';

export const WHITE = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
WHITE.needsUpdate = true;
let ENV = null;
export const setEnv = (t) => { ENV = t; };
const PLAIN = THREE.Material.prototype.onBeforeCompile;
const own = (a) => a && !a.__nm;                    // (an attribute the geometry came with, not one added here)

// ---------------------------------------------------------------- the switches
// [property, uniform, the value a normalized material's program is built with]
const SW = [['vertexColors', 'vc', true], ['flatShading', 'flat', false], ['toneMapped', 'tm', true]];
const NMU = new WeakMap();                          // normalized material -> { vc, flat, tm }: its uniform objects
const SLOT = {};
for (const [prop, k] of SW) {
  const slot = SLOT[k] = Symbol(prop);
  Object.defineProperty(THREE.Material.prototype, prop, {
    configurable: true,
    get() { return this[slot]; },
    set(v) {
      const U = NMU.get(this);
      if (!U) { this[slot] = v; return; }
      const x = v ? 1 : 0;                          // (normalized: its program stays, the uniform follows)
      if (U[k].value !== x) { U[k].value = x; (this.userData.nm ||= { vc: U.vc.value, flat: U.flat.value, tm: U.tm.value, opq: U.opq.value })[k] = x; }
    },
  });
}
// a normalized material's uniform objects (made from its userData.nm if it was never seen here: a clone whose hooks
// were copied by hand and that has not been drawn on a mesh yet)
export function nmUniforms(m) {
  let U = NMU.get(m);
  if (!U) {
    const v = m.userData?.nm || { vc: 1, flat: 0, tm: 1 };
    NMU.set(m, U = { vc: { value: v.vc }, flat: { value: v.flat }, tm: { value: v.tm }, opq: { value: v.opq ?? 0 } });
  }
  return U;
}
export function nmUniformsInto(m, uniforms) {
  const U = nmUniforms(m);
  uniforms.uNmVC = U.vc; uniforms.uNmTM = U.tm; uniforms.uNmFlat = U.flat; uniforms.uNmOpq = U.opq;
}
// the switches in a standard / basic material's source (uber.js: its merged source too). (Each uniform in one stage
// only: a uniform in both must have the same precision in both, and the fragment stage's may be lower.)
const COLOR_V = (() => {
  const c = THREE.ShaderChunk.color_vertex, a = 'vColor *= color;', b = 'vColor.rgb *= color;';
  if (!c.includes(a) || !c.includes(b)) throw new Error('matnorm: color_vertex');
  return c.replace(a, 'vColor *= mix( vec4( 1.0 ), color, uNmVC );').replace(b, 'vColor.rgb *= mix( vec3( 1.0 ), color, uNmVC );');
})();
export function nmSources(vs, fs) {
  const rep = (s, a, b) => { if (!s.includes(a)) throw new Error('matnorm: ' + a); return s.split(a).join(b); };
  const lit = fs.includes('#include <normal_fragment_begin>');
  vs = rep(vs, '#include <common>', '#include <common>\nuniform float uNmVC;');
  vs = rep(vs, '#include <color_vertex>', COLOR_V);
  fs = rep(fs, '#include <common>', '#include <common>\nuniform float uNmTM, uNmOpq;' + (lit ? '\nuniform float uNmFlat;' : ''));
  fs = rep(fs, '#include <tonemapping_fragment>', 'if ( uNmTM > 0.5 ) {\n#include <tonemapping_fragment>\n}');
  // (an opaque one: alpha 1, as three.js's OPAQUE -- its canvas pixels stay opaque)
  fs = rep(fs, '#include <opaque_fragment>', 'if ( uNmOpq > 0.5 ) diffuseColor.a = 1.0;\n#include <opaque_fragment>');
  if (lit) fs = rep(fs, '#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif ( uNmFlat > 0.5 ) { normal = normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ); nonPerturbedNormal = normal; }');
  return { vs, fs };
}
const SRC = new Map();                              // (base source -> patched: built once)
function normPatch(s) {
  nmUniformsInto(this, s.uniforms);
  const k = s.vertexShader + '\u0000' + s.fragmentShader;
  let r = SRC.get(k);
  if (!r) SRC.set(k, r = nmSources(s.vertexShader, s.fragmentShader));
  s.vertexShader = r.vs; s.fragmentShader = r.fs;
}
const normKey = () => 'nm1';

function normMat(m, g) {
  m.__nm = false;
  const uber = !!m.userData?.uberKey;
  if (m.isShaderMaterial || m.isMeshPhysicalMaterial || (m.onBeforeCompile !== PLAIN && m.onBeforeCompile !== normPatch && m.onBeforeCompile !== UBER.basic.plainHook && !uber)) return;
  const std = !!m.isMeshStandardMaterial, basic = !!m.isMeshBasicMaterial, pts = !!m.isPointsMaterial;
  if (!std && !basic && !pts) return;
  if (pts) {
    // vertex colours: white ones where the points have none -- not when they have colours of their own that this
    // material ignores
    if (!m.vertexColors && !own(g?.attributes.color)) m.vertexColors = true;
  } else {
    // the switches: the material's own values (a clone: its original's) into uniforms, its program's fixed
    const v = m.userData.nm ||= { vc: m.vertexColors ? 1 : 0, flat: m.flatShading ? 1 : 0, tm: m.toneMapped === false ? 0 : 1, opq: !m.transparent && m.blending === THREE.NormalBlending && !m.alphaToCoverage ? 1 : 0 };
    for (const [, k, fixed] of SW) m[SLOT[k]] = fixed;
    NMU.set(m, { vc: { value: v.vc }, flat: { value: v.flat }, tm: { value: v.tm }, opq: { value: v.opq ?? 0 } });
    // opaque ones without blending -- as three.js draws them anyway -- so they share the see-through ones' program
    // (their alpha 1 as before: uNmOpq does what the OPAQUE define did)
    if (v.opq && m.blending === THREE.NormalBlending) m.blending = THREE.NoBlending;
    if (!m.map) m.map = WHITE;
    if (std) {
      if (!m.emissiveMap) m.emissiveMap = WHITE;
      if (!m.envMap && ENV) { m.envMap = ENV; m.envMapIntensity = 0; }
    }
    // (basic ones: kind 0 of the merged basic program, uber.js -- the same picture, one program fewer)
    if (!uber) { if (basic) UBER.basic.plain(m); else { m.onBeforeCompile = normPatch; m.customProgramCacheKey = normKey; } }
  }
  m.__nm = true;
  m.needsUpdate = true;
}
// a geometry drawn with a normalized material: white colours, zero uvs where it has none (the vertex count kept); for
// an unlit material (basic, points) zero normals too -- three.js builds programs apart by whether a mesh has normals
// (and a lit one without them gets flat shading: zero normals there too when the material is flat-shaded anyway)
function normGeo(g, unlit) {
  const n = g?.attributes.position?.count;
  if (!n) return;
  const c = g.attributes.color, u = g.attributes.uv, nm = g.attributes.normal;
  const add = (name, k, fill) => { const a = new THREE.BufferAttribute(new Float32Array(n * k).fill(fill), k); a.__nm = true; g.setAttribute(name, a); };
  if ((unlit === true || unlit === 'flat') && (!nm || (nm.__nm && nm.count < n))) add('normal', 3, 0);
  if (!c || (c.__nm && c.count < n)) add('color', 3, 1);
  if (!u || (u.__nm && u.count < n)) add('uv', 2, 0);
}
export function normObject(o) {
  const ms = o.material;
  if (!ms || !o.geometry || !(o.isMesh || o.isPoints)) return;
  for (const m of Array.isArray(ms) ? ms : [ms]) {
    if (!m) continue;
    if (m.__nm === undefined) normMat(m, o.geometry);
    if (m.__nm) normGeo(o.geometry, !m.isMeshStandardMaterial || (m.userData.nm?.flat ? 'flat' : false));
    const U = uberOf(m);
    if (U) { U.freeze(); U.geo(o.geometry, m.userData.uberKey); }   // (its attributes under the merged program's names)
  }
}
// ?nomerge: none of this (and no merged tile surfaces, uber.js) -- the stock programs, for side-by-side checks
export const NOMERGE = typeof location !== 'undefined' && /[?&]nomerge\b/.test(location.search);
// meshes and points: normalized as they get a geometry and a material (the constructor's assignments too)
if (!NOMERGE) for (const C of [THREE.Mesh, THREE.Points]) for (const k of ['geometry', 'material']) {
  const slot = Symbol(k);
  Object.defineProperty(C.prototype, k, {
    configurable: true,
    get() { return this[slot]; },
    set(v) { this[slot] = v; if (v && this.geometry && this.material) normObject(this); },
  });
}
// instanced meshes: white instance colours where they have none (flagged __nm: settlements.js brighten() leaves
// those alone), so all of them share the instance-colour programs; setColorAt makes them the mesh's own
if (!NOMERGE) {
  const slot = Symbol('instanceColor'), P = THREE.InstancedMesh.prototype, setColorAt = P.setColorAt;
  Object.defineProperty(P, 'instanceColor', {
    configurable: true,
    get() {
      let a = this[slot];
      if (a === null && this.instanceMatrix) { a = this[slot] = new THREE.InstancedBufferAttribute(new Float32Array(this.instanceMatrix.count * 3).fill(1), 3); a.__nm = true; }
      return a;
    },
    set(v) { this[slot] = v; },
  });
  P.setColorAt = function (i, c) { const a = this.instanceColor; if (a?.__nm) a.__nm = false; return setColorAt.call(this, i, c); };
}
// A geometry drawn from both sides by a front-side material: every triangle also the other way round, with its normal
// turned -- what a double-sided material draws (three.js turns a back face's normal), without a double-sided program
export function twoSided(g) {
  const out = new THREE.BufferGeometry(), A = g.attributes, n = A.position.count;
  for (const [k, a] of Object.entries(A)) {
    const s = a.array, d = new s.constructor(s.length * 2);
    d.set(s); d.set(s, s.length);
    if (k === 'normal') for (let i = s.length; i < d.length; i++) d[i] = -d[i];
    out.setAttribute(k, new THREE.BufferAttribute(d, a.itemSize, a.normalized));
  }
  const ix = g.index ? g.index.array : Array.from({ length: n }, (_, i) => i), m = ix.length, I = new Uint32Array(m * 2);
  I.set(ix);
  for (let i = 0; i < m; i += 3) { I[m + i] = ix[i] + n; I[m + i + 1] = ix[i + 2] + n; I[m + i + 2] = ix[i + 1] + n; }
  out.setIndex(new THREE.BufferAttribute(I, 1));
  out.userData = { ...g.userData };
  return out;
}
// a geometry whose position buffer is replaced: the attributes added here follow its size (before it is drawn again)
const setAttr = THREE.BufferGeometry.prototype.setAttribute;
THREE.BufferGeometry.prototype.setAttribute = function (name, a) {
  const r = setAttr.call(this, name, a);
  if (name === 'position' && a) for (const k of ['color', 'uv', 'normal']) {
    const o = this.attributes[k];
    if (o?.__nm && o.count < a.count) { const b = new THREE.BufferAttribute(new Float32Array(a.count * o.itemSize).fill(k === 'color' ? 1 : 0), o.itemSize); b.__nm = true; setAttr.call(this, k, b); }
  }
  return r;
};
