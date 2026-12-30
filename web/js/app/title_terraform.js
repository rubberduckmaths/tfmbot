// title_terraform.js -- The title's Mars, terraformed over time: drawn live on large screens (title_mars.js, in a worker ), and rendered to the
// posters / the earlier videos (tools/title_video/terraform).
// One parameter drives the centuries, T in 0..1:
//   - oceans: the low ground floods first (the board's MOLA relief, globe_h.webp): Hellas and Argyre, then the northern
//     lowlands; the sea level is a height quantile, so about a third of the planet is sea at T = 1
//   - green: from the shores inland, broken up by noise, thinning toward the poles
//   - ice: the caps shrink and whiten; the dust darkens a little as the soil gets wetter
//   - clouds: a second shell, thin noise bands that thicken with T
//   - air: the limb's glow goes from dusty orange to blue and gets thicker
//   - cities: seeded clusters (the board's Tharsis cities first, then coasts), each born at its own T and spreading out, with
//     roads between neighbours; grey-tan by day, warm twinkling lights on the night side
// Day and night: the planet turns under a fixed sun from the left, the terminator through the disc, a soft twilight band.
import * as THREE from 'three';
import { asset } from '../assets.js';
import { makeStarfield } from '../board/starfield.js';
import { bakedNebula } from '../board/planet.js';

const NOISE = `
  float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float vnoise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  // [v5] a static triangular dither of +-1 step (per screen pixel, the same every frame): the 8-bit frame's smooth gradients
  // banded, and the video turned the bands into blocks
  float dith(vec2 p) { float a = fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453), b = fract(sin(dot(p, vec2(39.3468, 11.135))) * 24634.6345); return (a + b - 1.0) / 255.0; }
  float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 6; i++) { s += a * vnoise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return s; }
`;

// lon/lat (degrees) -> the map's uv: u = 0.5 at 60 W (these globe textures), v = 0 at the north pole
const uvOf = (lon, lat) => [((0.5 + (lon + 60) / 360) % 1 + 1) % 1, 0.5 - lat / 180];
// the board's named Tharsis places: the first settlements
const FIRST = [[-102, -7], [-90.8, 13.4], [-104.4, 11.9], [-112.8, 0.8], [-120.5, -8.3], [-134, 18.6], [-75, -10]];

export class TerraformGlobe {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.opts = opts;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !opts.live, ...(opts.live ? { failIfMajorPerformanceCaveat: !opts.force } : {}) });
    r.setPixelRatio(1);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.setClearColor(0x07080d, 1);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 2000);
    this.camera.position.set(0, 0, 6.2);
    this.sunDir = new THREE.Vector3(-1, 0.28, 0.0).normalize();
    this.seed = opts.seed ?? 5;
    this.loaded = this.load();
  }
  async load() {
    // (bitmaps, not <img>: a worker has no document. Flipped as three.js flips an image; the heights also unflipped, to be read here)
    const url = this.opts.urls || { map: asset('maps/tharsis/globe.webp'), h: asset('maps/tharsis/globe_h.webp') };
    const blob = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.blob(); }, O = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
    const T = this.T = { start: Math.round(performance.now()) }, m = (n) => { T[n] = Math.round(performance.now()); };
    const [cB, hB] = await Promise.all([blob(url.map), blob(url.h)]); m('files');
    const [cImg, hTexImg, hImg] = await Promise.all([createImageBitmap(cB, { ...O, imageOrientation: 'flipY' }), createImageBitmap(hB, { ...O, imageOrientation: 'flipY' }), createImageBitmap(hB, O)]);
    const colTex = new THREE.Texture(cImg); colTex.flipY = false; colTex.colorSpace = THREE.SRGBColorSpace; colTex.anisotropy = 8; colTex.needsUpdate = true;
    const hTex = new THREE.Texture(hTexImg); hTex.flipY = false; hTex.anisotropy = 8; hTex.needsUpdate = true;
    // the heights on the CPU: the sea level's quantiles (area-weighted: cos latitude) and where cities can go
    const W = hImg.width, H = hImg.height, cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(hImg, 0, 0);
    const hd = cx.getImageData(0, 0, W, H).data, hAt = (x, y) => hd[((Math.min(H - 1, Math.max(0, y)) * W) + ((x % W) + W) % W) * 4] / 255;
    const hist = new Float64Array(256); let tot = 0;
    for (let y = 0; y < H; y++) { const w = Math.cos(((y + 0.5) / H - 0.5) * Math.PI); for (let x = 0; x < W; x++) { hist[hd[(y * W + x) * 4]] += w; tot += w; } }
    this.quant = (q) => { let c = 0; for (let i = 0; i < 256; i++) { c += hist[i]; if (c >= q * tot) return (i + 0.5) / 255; } return 1; };
    this.seaFinal = this.quant(0.34);
    m('pictures'); this.cityTex = this.makeCities(W, H, hAt); m('cities');
    this.build(colTex, hTex, W, H); m('scene');
  }
  // [v4] the settlements. Two textures at twice the height map's resolution, every value born at a time in TURNS (s, the
  // per-point time: -1 = there from the start .. 6), stored as g = (s + 1) / 7:
  //   city:  R night light, G born, B 1 = a cool-white city, A dome (a pressurised habitat: white by day, lit by night)
  //   urban: R built-up density (the day look: grey-tan blocks), G born, B road (a pale line by day; its lights are in city.R)
  // Placement only on ground that is still land at the FINAL sea level, with a margin from the coast (the raw and a blurred
  // height, as the shader's coast is drawn from a blend of both plus a little noise); roads only where the whole path is land.
  // (A DataTexture's row 0 is the BOTTOM of the uv square -- unlike the image maps: v1-v3 drew every city mirrored north-south,
  // which is why lights sat on the sea. The rows are flipped on the way out.)
  makeCities(W, H, hAt) {
    const S = 2, CW = W * S, CH = H * S, N = CW * CH;
    let sd = this.seed >>> 0; const rnd = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    const sea = this.seaFinal, M = 0.03;
    // a blurred height (5 x 5 box, about the shader's mip 2)
    const hb = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let a = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) a += hAt(x + i, y + j); hb[y * W + x] = a / 25; }
    const hbAt = (x, y) => hb[Math.min(H - 1, Math.max(0, y)) * W + ((x % W) + W) % W];
    const dry = (x, y) => { const hx = Math.floor(x / S), hy = Math.floor(y / S); return hAt(hx, hy) >= sea + M && hbAt(hx, hy) >= sea + M; };
    // (a margin of 6 texels round every lit texel: the glow's blur never reaches the coast)
    const land = (x, y) => dry(x, y) && dry(x - 6, y) && dry(x + 6, y) && dry(x, y - 6) && dry(x, y + 6);
    const C = { R: new Float32Array(N), G: new Float32Array(N).fill(1), B: new Uint8Array(N), A: new Float32Array(N) };
    const U = { R: new Float32Array(N), G: new Float32Array(N).fill(1), B: new Float32Array(N) };
    const g = (s) => Math.min(1, Math.max(0, (s + 1) / 7));
    const at = (x, y) => { x = ((Math.round(x) % CW) + CW) % CW; y = Math.round(y); return y < 0 || y >= CH || !land(x, y) ? -1 : y * CW + x; };
    const light = (x, y, v, s, cool) => { const i = at(x, y); if (i < 0) return; if (v > C.R[i]) { C.R[i] = v; C.B[i] = cool ? 255 : 0; } C.G[i] = Math.min(C.G[i], g(s)); };
    const dome = (x, y, s) => { const i = at(x, y); if (i < 0) return; C.A[i] = 1; C.R[i] = Math.max(C.R[i], 0.45); C.G[i] = Math.min(C.G[i], g(s)); };
    const built = (x, y, v, s) => { const i = at(x, y); if (i < 0) return; U.R[i] = Math.max(U.R[i], v); U.G[i] = Math.min(U.G[i], g(s)); };
    const cities = [];
    // one settlement: born at turn s0 (domed when it starts before the air is breathable), grows over the next turns
    const city = (x, y, s0, size, cool) => {
      if (!land(x, y)) return false;
      for (const c of cities) { const dx = Math.min(Math.abs(c.x - x), CW - Math.abs(c.x - x)); if (Math.hypot(dx, c.y - y) < 26) return false; }
      cities.push({ x, y, s0 });
      const sx = 1 / Math.max(0.3, Math.cos((y / CH - 0.5) * Math.PI)), domed = s0 < 2.5;
      // the built-up area: an irregular core district, then satellite districts out along the city's spokes, each spreading
      // from its own centre -- not a disc
      const spokes = [0, 1, 2, 3].map(() => rnd() * Math.PI * 2), rU = 7 + 15 * size;
      const blob = (bx, by, r, sB, grow) => {
        const h1 = rnd() * 6.28, h2 = rnd() * 6.28, R = Math.ceil(r * 1.4);
        for (let j = -R; j <= R; j++) for (let i = -Math.ceil(R * sx); i <= Math.ceil(R * sx); i++) {
          const a = Math.atan2(j, i / sx), edge = r * (1 + 0.28 * Math.sin(3 * a + h1) + 0.16 * Math.sin(5 * a + h2)), d = Math.hypot(i / sx, j) / edge;
          if (d > 1 || rnd() < 0.12 * d) continue;
          built(bx + i, by + j, (1 - d * d) * (0.55 + 0.45 * rnd()), sB + d * grow);
        }
      };
      blob(x, y, rU * 0.5, s0 + (domed ? 0.2 : 0.05), 0.6);
      for (let k = 0, n = 2 + Math.floor(size * 4); k < n; k++) {
        const a = spokes[k % 4] + (rnd() - 0.5) * 0.7, f = 0.35 + 0.65 * rnd();
        blob(x + Math.cos(a) * f * rU * sx, y + Math.sin(a) * f * rU, rU * (0.22 + 0.22 * rnd()), s0 + 0.5 + f * 1.6, 0.5);
      }
      // the domes: one to four bright habitats at the centre, from the start
      if (domed) for (let k = 0, n = 1 + Math.floor(rnd() * 4); k < n; k++) { const a = rnd() * Math.PI * 2, d = k ? 2.5 + rnd() * 2 : 0; const dx = x + Math.cos(a) * d * sx, dy = y + Math.sin(a) * d; dome(dx, dy, s0); dome(dx + 1, dy, s0); dome(dx, dy + 1, s0); dome(dx + 1, dy + 1, s0); }
      // the lights: a tight bright core, then sparse outskirts along a few spokes, lit as the city grows
      for (let k = 0, n = Math.round(16 * size * size); k < n; k++) {
        const a = rnd() * Math.PI * 2, d = Math.pow(rnd(), 1.6) * 3.2 * size;
        light(x + Math.cos(a) * d * sx, y + Math.sin(a) * d, 0.75 + 0.25 * rnd(), s0 + (domed ? 0.8 : 0.05) + rnd() * 0.3, cool);
      }
      for (let k = 0, n = Math.round(34 * size * size); k < n; k++) {
        const a = rnd() < 0.6 ? spokes[k % 4] + (rnd() - 0.5) * 0.5 : rnd() * Math.PI * 2, d = 2.4 * size + Math.pow(rnd(), 0.9) * 7 * size;
        light(x + Math.cos(a) * d * sx, y + Math.sin(a) * d, 0.22 + 0.33 * rnd(), s0 + 0.6 + (d / (9.4 * size)) * 2.2 + rnd() * 0.3, cool);
      }
      return true;
    };
    // turn 0: small domed outposts on the board's Tharsis places, there from the start
    for (const [lon, lat] of FIRST) { const [u, v] = uvOf(lon, lat); city(u * CW, v * CH, -1, 0.7 + rnd() * 0.25, false); }
    // then more and bigger, mostly near (but not on) the coasts, more of them each turn
    let tries = 0;
    while (cities.length < 230 && tries++ < 200000) {
      const x = rnd() * CW, y = CH * (0.5 + (rnd() * 2 - 1) * 0.34), h = hAt(Math.floor(x / S), Math.floor(y / S));
      if (h > sea + 0.09 && rnd() > 0.3) continue;
      const s0 = -0.6 + 6.1 * Math.pow(rnd(), 0.75);
      city(x, y, s0, 0.5 + 0.35 * Math.min(1, (s0 + 1) / 6) + rnd() * 0.45, rnd() < 0.15);
    }
    // roads: each city to its nearest older neighbour -- kept only if every step of the path is land -- built once both exist
    let roads = 0, dropped = 0;
    for (const c of cities) {
      let best = null, bd = 1e9;
      for (const o of cities) { if (o === c || o.s0 > c.s0) continue; const dx = Math.min(Math.abs(o.x - c.x), CW - Math.abs(o.x - c.x)), d = Math.hypot(dx, o.y - c.y); if (d < bd) { bd = d; best = o; } }
      if (!best || bd > 260) continue;
      let dx = best.x - c.x; if (Math.abs(dx) > CW / 2) dx -= Math.sign(dx) * CW;
      const bend = (rnd() - 0.5) * 0.25 * bd, nx = -(best.y - c.y) / bd, ny = dx / bd, n = Math.ceil(bd), pts = [];
      let ok = true;
      for (let k = 0; k <= n && ok; k++) { const f = k / n, b = Math.sin(f * Math.PI) * bend, px = c.x + dx * f + nx * b, py = c.y + (best.y - c.y) * f + ny * b; if (at(px, py) < 0) ok = false; else pts.push([px, py, f]); }
      if (!ok) { dropped++; continue; }
      roads++;
      const sR = Math.max(c.s0, best.s0, 0.5) + 0.5;
      for (const [px, py, f] of pts) {
        const sr = sR + f * 0.4;
        if (rnd() < 0.6) light(px, py, 0.045 + 0.035 * rnd(), sr, false);
        const i = at(px, py); U.B[i] = Math.max(U.B[i], 0.8); U.G[i] = Math.min(U.G[i], g(sr));
      }
    }
    this.cityInfo = { cities: cities.length, outposts: cities.filter((c) => c.s0 < 0).length, roads, dropped };
    const tex = (P, A) => {
      const data = new Uint8Array(N * 4);
      for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
        const i = y * CW + x, o = ((CH - 1 - y) * CW + x) * 4;   // (flipped: row 0 at the bottom)
        data[o] = Math.round(P.R[i] * 255); data[o + 1] = Math.round(P.G[i] * 255); data[o + 2] = A === 'u' ? Math.round(P.B[i] * 255) : P.B[i]; data[o + 3] = A === 'c' ? Math.round(P.A[i] * 255) : 255;
      }
      const t = new THREE.DataTexture(data, CW, CH, THREE.RGBAFormat);
      t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
      return t;
    };
    this.urbanTex = tex(U, 'u');
    this.cityDims = [CW, CH]; this.ncities = cities.length;
    return tex(C, 'c');
  }
  build(colTex, hTex, W, H) {
    const U = this.U = {
      map: { value: colTex }, hmap: { value: hTex }, city: { value: this.cityTex }, urban: { value: this.urbanTex }, dbgW: { value: 0 }, T: { value: 0 }, sun: { value: this.sunDir }, tNow: { value: 0 }, theta: { value: 0 }, camT: { value: new THREE.Vector3(0, 0, 1) }, kVis: { value: 0.2 }, dbgDt: { value: 0 },
      seaLUT: { value: Array.from({ length: 65 }, (_, i) => this.quant(0.34 * Math.pow(i / 64, 1.6))) },
      time: { value: 0 }, loopSec: { value: 30 }, texel: { value: new THREE.Vector2(1 / this.cityDims[0], 1 / this.cityDims[1]) },
      seaF: { value: this.seaFinal }, hTop: { value: this.quant(0.998) },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: `
        varying vec2 vUv; varying vec3 vWN; varying vec3 vWP; varying vec3 vOP;
        void main() { vUv = uv; vOP = position; vWN = normalize(mat3(modelMatrix) * normal); vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `
        uniform sampler2D map, hmap, city, urban; uniform float dbgW; uniform float T, time, loopSec, seaF, hTop, tNow, theta, kVis, dbgDt; uniform vec3 sun, camT; uniform vec2 texel;
        uniform float seaLUT[65];
        varying vec2 vUv; varying vec3 vWN; varying vec3 vWP; varying vec3 vOP;
        ${NOISE}
        vec3 perturb(vec3 p, vec3 n, float dx, float dy) {
          vec3 sx = dFdx(p), sy = dFdy(p), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1);
          return normalize(abs(det) * n - sign(det) * (dx * r1 + dy * r2));
        }
        // each point's world is the one of the last moment it
        // was furthest behind the planet: the far meridian (its turned longitude opposite the camera), crossed once a turn.
        // crossS(t): that crossing before time t, in turns since the start (T = what had happened by then)
        float crossS(float t) {
          float a = atan(vOP.x, vOP.z) + theta + (t - tNow) * 6.2831853 / loopSec - atan(camT.x, camT.z) - 3.14159265;
          return (t - mod(a, 6.2831853) * loopSec / 6.2831853) / loopSec;
        }
        // the sea level for a water progress 0..1 (the area quantiles, seaLUT)
        float seaOf(float x) {
          if (x < 0.004) return -1.0;
          float f = clamp(x, 0.0, 1.0) * 64.0; int i = int(min(floor(f), 63.0));
          return mix(seaLUT[i], seaLUT[i + 1], f - float(i));
        }
        void main() {
          vec3 base = texture2D(map, vUv).rgb;
          float h = texture2D(hmap, vUv).r;
          float lat = vOP.y;                                   // (unit sphere, y up: sin latitude)
          float n1 = fbm(vOP * 7.0), n2 = fbm(vOP * 23.0 + 4.0);
          // this point's time: stepped at its far-side crossing; ground that never goes behind (a band near a pole, the axis
          // being a little toward the camera) changes smoothly instead, the two blended by how far behind the point ever gets
          float cl = sqrt(max(0.0, 1.0 - vOP.y * vOP.y));
          float margin = kVis - (vOP.y * camT.y - cl * length(camT.xz));   // (> 0: hidden at its far-side crossing)
          float wStep = smoothstep(0.0, 0.15, margin);
          float sC = crossS(tNow);
          float s = mix(tNow / loopSec - 0.5, sC, wStep);
          if (dbgDt > 0.0 && wStep > 0.0 && abs(crossS(tNow + dbgDt) - sC) > 1e-3) { gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0); return; }
          // the stages, one a turn: water in the deepest basins, then seas; green on the coasts, then forest and grass;
          // the first city lights, then grown cities and their roads
          float xw = clamp((s - 0.05) / 1.9, 0.0, 1.0);
          float xv = pow(clamp((s - 1.9) / 2.0, 0.0, 1.0), 0.7);
          float sea = seaOf(xw);

          // water: below the sea level, its edge softened a little by noise so the 8-bit relief's steps don't show
          float hb = texture2D(hmap, vUv, 2.0).r;               // (the coast from a blurred height: the flat lowlands' 8-bit steps would show as blocks)
          float hs = mix(h, hb, 0.7) + (n2 - 0.5) * 0.012 + (n1 - 0.5) * 0.01;
          float water = smoothstep(sea + 0.0025, sea - 0.0025, hs);
          float depth = max(0.0, sea - texture2D(hmap, vUv, 3.0).r);   // (from a blurred height: no 8-bit facets in the deep)
          // land: the dust darkens and browns as it gets wetter
          float wet = xw * (1.0 - smoothstep(0.0, 0.18 + 0.2 * xw, h - sea));
          float lum = dot(base, vec3(0.3, 0.55, 0.15));
          vec3 land = mix(base, mix(base, vec3(lum) * vec3(1.05, 0.9, 0.78), 0.45) * 0.8, clamp(0.45 * xw + 0.5 * wet, 0.0, 1.0));
          // the living world by altitude (a smoothed height: no pocks from the craters): lush lowlands and coasts, grass, then
          // ochre steppe; only the highest ground -- the volcanoes, the Tharsis tops -- stays rust and dark rock. The zones climb
          // with T; a gentle large-scale variation, never holes
          float vegT = xv;
          float hv = texture2D(hmap, vUv, 3.0).r;
          float alt = (hv - seaF) / max(0.05, hTop - seaF) + (fbm(vOP * 3.0) - 0.5) * 0.1 + abs(lat) * 0.12;
          float ae = alt / (0.12 + 0.88 * vegT);
          float detail = clamp(lum / 0.1, 0.7, 1.3);         // (the map's own light and dark, kept under the green)
          vec3 vcol = vec3(0.22, 0.15, 0.07);
          vcol = mix(vcol, vec3(0.105, 0.15, 0.055), 1.0 - smoothstep(0.26, 0.5, ae));
          vcol = mix(vcol, vec3(0.04, 0.1, 0.032), 1.0 - smoothstep(0.06, 0.26, ae));
          float cover = vegT * (1.0 - smoothstep(0.46, 0.7, ae)) * (1.0 - smoothstep(0.72, 0.9, abs(lat)));
          // [v5, owner: "as soon as water's appearing ... greenery is appearing too. Specifically near the ocean"] a green strip on
          // the ground just above this point's current sea, from the first water on; it fades as the full vegetation (xv) arrives
          if (sea > -0.5) {
            float above = hv - sea + (fbm(vOP * 11.0) - 0.5) * 0.02;
            float shore = smoothstep(0.0, 0.25, xw) * (1.0 - xv) * (1.0 - smoothstep(0.004, 0.04, above)) * step(-0.01, above)
              * (1.0 - smoothstep(0.72, 0.9, abs(lat)));
            cover = max(cover, shore * 0.85);
          }
          land = mix(land, vcol * detail, clamp(cover, 0.0, 0.94));

          float rock = smoothstep(0.62, 0.85, alt) * xv;
          land = mix(land, land * vec3(0.62, 0.55, 0.52), rock * 0.55);
          float snow = smoothstep(0.965, 1.0, (h - seaF) / max(0.05, hTop - seaF) + (n2 - 0.5) * 0.05) * smoothstep(0.5, 1.0, xv);   // (the summits only: the sharp height)
          snow *= smoothstep(0.5, 0.72, fbm(vOP * 38.0));           // (patchy: the height map clips flat on the highest tops, a full cap read as a white disc)
          land = mix(land, vec3(0.7, 0.72, 0.76) * detail, snow * 0.55);
          // ice: the caps shrink to their cores and whiten
          float capEdge = mix(0.94, 0.975, smoothstep(0.1, 0.8, xw));
          float ice = smoothstep(capEdge, capEdge + 0.03, abs(lat) + (n1 - 0.5) * 0.06) * smoothstep(0.05, 0.4, xw);
          land = mix(land, vec3(0.86, 0.9, 0.95), ice * 0.85);
          // [v4] the settlements at this point's time s (each part on once s has passed its turn), masked by the same water as
          // the sea's: by day grey-tan built-up blocks with a fine mottle and a lighter core, pale roads, white domes early on
          vec4 cy = texture2D(city, vUv), ub = texture2D(urban, vUv);
          float onC = smoothstep(cy.g * 7.0 - 1.0, cy.g * 7.0 - 0.95, s), onU = smoothstep(ub.g * 7.0 - 1.0, ub.g * 7.0 - 0.95, s);
          vec4 cyB = texture2D(city, vUv, 1.6);                 // (a little blur: the haze of light around a city)
          float born = cy.r * onC, glow = cyB.r * smoothstep(cyB.g * 7.0 - 1.0, cyB.g * 7.0 - 0.9, s);
          float urb = ub.r * onU, road = ub.b * onU, domeA = cy.a * onC;
          float present = born + glow + urb + road + domeA;    // (the water check, dbgW: before the mask)
          float dryL = 1.0 - water;
          born *= dryL; glow *= dryL; urb *= dryL; road *= dryL; domeA *= dryL;
          float blk = 0.5 + 0.5 * (fract(sin(dot(floor(vUv / texel / 3.0), vec2(41.3, 289.1))) * 43758.5453) - 0.5);   // (blocks 3 texels across, a gentle mottle: a finer one shimmered as the planet turned and cost the video dearly)
          vec3 urbC = mix(vec3(0.11, 0.098, 0.082), vec3(0.2, 0.18, 0.15), blk) * (1.0 + 0.45 * smoothstep(0.55, 0.95, ub.r));
          land = mix(land, urbC, clamp(urb * 0.9, 0.0, 0.9));
          land = mix(land, vec3(0.3, 0.28, 0.25), clamp(road * 0.35, 0.0, 0.35));
          land = mix(land, vec3(0.8, 0.82, 0.85), clamp(domeA, 0.0, 1.0));
          // (by depth: turquoise shallows along the coasts, a muted blue, the deep basins near black)
          vec3 sea0 = mix(vec3(0.05, 0.135, 0.13), vec3(0.014, 0.042, 0.07), smoothstep(0.0, 0.022, depth));
          sea0 = mix(sea0, vec3(0.004, 0.013, 0.03), smoothstep(0.022, 0.12, depth));
          vec3 alb = mix(land, sea0, water);
          if (dbgW > 0.0 && water > 0.5) { gl_FragColor = present > 0.02 ? vec4(1.0, 0.0, 1.0, 1.0) : vec4(0.0, 0.0, 1.0, 1.0); return; }
          // light: relief on land only (the sea is flat), a soft twilight band at the terminator
          // the relief: central differences on a softened height (mip 1, two texels apart) -- the 8-bit map's steps showed as
          // blocks at grazing light -- carried to screen space through the uv's derivatives
          vec2 e = vec2(2.0 / 2048.0, 2.0 / 1024.0);
          vec2 g = vec2(textureLod(hmap, vUv + vec2(e.x, 0.0), 1.0).r - textureLod(hmap, vUv - vec2(e.x, 0.0), 1.0).r,
                        textureLod(hmap, vUv + vec2(0.0, e.y), 1.0).r - textureLod(hmap, vUv - vec2(0.0, e.y), 1.0).r) / (2.0 * e);
          float hx = dot(g, dFdx(vUv)), hy = dot(g, dFdy(vUv));
          vec3 N = perturb(vWP, normalize(vWN), hx * 0.035 * (1.0 - water), hy * 0.035 * (1.0 - water));
          float ndl = dot(N, sun), ndl0 = dot(normalize(vWN), sun);
          float day = smoothstep(-0.06, 0.2, ndl0);
          float wrap = 0.015 + 0.035 * T;                         // (a thicker air scatters light past the terminator: softer with T)
          vec3 lit = alb * (max((ndl + wrap) / (1.0 + wrap), 0.0) * vec3(1.0, 0.95, 0.88) * 0.95 + 0.0015);
          float tw = smoothstep(-0.12, 0.0, ndl0) * (1.0 - smoothstep(0.0, 0.14, ndl0));
          lit += (alb * 0.5 + 0.02) * tw * mix(vec3(0.25, 0.09, 0.04), vec3(0.06, 0.1, 0.2), T) * 0.1;   // (twilight: blue once the air is thick)
          vec3 V = normalize(cameraPosition - vWP), Hh = normalize(sun + V);
          float nh = max(dot(normalize(vWN), Hh), 0.0);
          lit += domeA * pow(nh, 30.0) * 0.6 * step(0.0, ndl0);   // (the domes' glint)
          lit += water * (pow(nh, 220.0) * 0.1 + pow(nh, 24.0) * 0.012) * vec3(1.0, 0.92, 0.8) * smoothstep(0.0, 0.1, ndl0);
          // (the sea brightening toward the limb: the sky in it)
          float fr = pow(1.0 - max(dot(normalize(vWN), V), 0.0), 4.0);
          lit += water * fr * vec3(0.09, 0.14, 0.22) * smoothstep(-0.02, 0.35, ndl0) * 0.7;
          // cities by night: warm lights, each twinkling on whole cycles of the loop (a seamless loop)
          float night = 1.0 - smoothstep(-0.08, 0.04, ndl0);
          vec2 cell = floor(vUv / texel / 2.0);
          float ph = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
          float k = floor(1.0 + ph * 4.0);
          float twk = 0.92 + 0.08 * sin(6.2831853 * (k * time / loopSec + ph));
          vec3 tint = mix(vec3(1.0, 0.66, 0.3), vec3(0.82, 0.88, 1.0), cy.b);   // (sodium, a few cool white)
          vec3 lights = tint * born * twk * 1.7 + vec3(1.0, 0.6, 0.3) * glow * 0.28;
          lit += lights * night;
          gl_FragColor = vec4(lit, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb += dith(gl_FragCoord.xy);
        }`,
    });
    this.mars = new THREE.Mesh(new THREE.SphereGeometry(1, 256, 192), mat);
    // the clouds: a thin shell, bands of noise that drift on a circle in noise space (back where they started each loop)
    const CU = this.CU = { T: U.T, sun: U.sun, time: U.time, loopSec: U.loopSec, cAmt: { value: 0 }, hmap: U.hmap, seaF: U.seaF };
    const cmat = new THREE.ShaderMaterial({
      uniforms: CU, transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 vOP; varying vec3 vWN; varying vec2 vUv; void main(){ vUv = uv; vOP = position; vWN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform float T, time, loopSec, cAmt, seaF; uniform sampler2D hmap; uniform vec3 sun; varying vec3 vOP; varying vec3 vWN; varying vec2 vUv;
        ${NOISE}
        void main() {
          float a = 6.2831853 * time / loopSec;
          vec3 off = vec3(cos(a), sin(a), cos(a) * 0.5) * 0.3;
          vec3 p = vOP * 2.2;
          // a swirl: the noise bent by itself; bands along the latitudes
          vec3 w = vec3(fbm(p * 1.1 + off), fbm(p * 1.1 + vec3(5.2, 1.3, 2.8) - off), fbm(p * 1.1 + vec3(2.1, 7.7, 4.4) + off.yzx));
          vec3 q = p + (w - 0.5) * 2.4;
          float lat = vOP.y;
          float band = 0.5 + 0.5 * sin(lat * 12.0 + (w.x - 0.5) * 5.0);
          float c = fbm(q * vec3(1.7, 3.4, 1.7)) * 0.78 + band * 0.22;
          float amt = cAmt;   // [v5] from the first water (frame3), not from T
          // (early clouds over the low ground, where the seas form; everywhere by mid-way)
          float low = 1.0 - smoothstep(seaF - 0.06, seaF + 0.1, texture2D(hmap, vUv, 3.0).r);
          float cov = smoothstep(0.56 - 0.08 * amt, 0.8, c) * amt;
          cov *= 1.0 - 0.85 * smoothstep(0.55, 0.92, abs(lat));
          cov *= mix(low, 1.0, smoothstep(0.25, 0.7, amt));
          float ndl = dot(normalize(vWN), sun);
          vec3 col = vec3(1.0, 0.985, 0.97) * (max(ndl, 0.0) * 0.95 + 0.003) + vec3(0.5, 0.35, 0.25) * smoothstep(-0.06, 0.0, ndl) * (1.0 - smoothstep(0.0, 0.08, ndl)) * 0.05;
          gl_FragColor = vec4(col, cov * (0.88 * smoothstep(-0.15, 0.08, ndl) + 0.08));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb += dith(gl_FragCoord.xy);
        }`,
    });
    this.clouds = new THREE.Mesh(new THREE.SphereGeometry(1.008, 192, 144), cmat);
    this.spin = new THREE.Group(); this.spin.add(this.mars, this.clouds);
    this.tilt = new THREE.Group(); this.tilt.rotation.z = 0.44; this.tilt.add(this.spin);
    // the air: the limb's glow, dusty orange to blue, thicker with T
    const AU = this.AU = { c: { value: new THREE.Color('#ff9a66') }, sun: U.sun, k: { value: 0.55 } };
    const atm = new THREE.ShaderMaterial({
      uniforms: AU,
      vertexShader: 'varying vec3 n; varying vec3 wn; void main(){ n = normalize(normalMatrix * normal); wn = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 c; uniform vec3 sun; uniform float k; varying vec3 n; varying vec3 wn; void main(){ float glow = pow(max(0.66 - n.z, 0.0), 4.0) * k; float lit = 0.05 + 0.95 * smoothstep(-0.35, 0.6, dot(-wn, sun)); gl_FragColor = vec4(c, min(1.0, glow * lit)); }',
      side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    this.atm = new THREE.Mesh(new THREE.SphereGeometry(1.1, 96, 72), atm);
    this.globe = new THREE.Group(); this.globe.add(this.tilt, this.atm);
    this.scene.add(this.globe);
    try { this.sky = bakedNebula(this.renderer, 256); this.scene.add(this.sky); } catch { /* stars only */ }
    this.stars = makeStarfield({ n: 7000, rMin: 120, rMax: 170, dir: new THREE.Vector3(0, 0, -1), seed: 11 });
    this.scene.add(this.stars);
    this.resize();
  }
  // as title_globe.js: wide screens Mars large on the right, the menu's side left
  resize() {
    let w = this.canvas.width, h = this.canvas.height, aspect = w / h;
    this.renderer.setSize(w, h, false);
    // live: exactly the stills' 16:9 picture as the page fits it to the screen (app.css .t-video: object-fit cover at 78% 50%), so the
    // planet starts on the still
    if (this.opts.cover) {
      const k = Math.max(w / 16, h / 9), fw = 16 * k, fh = 9 * k;
      const st = this.stars?.material?.uniforms?.uScale; if (st) st.value = (this.star0 ??= st.value) * fh / 1080;   // (points are in canvas pixels: as large in the picture as on the stills)
      aspect = 16 / 9; this.camera.setViewOffset(fw, fh, (fw - w) * this.opts.cover[0], (fh - h) * this.opts.cover[1], w, h);
    }
    this.camera.aspect = aspect; this.camera.updateProjectionMatrix();
    const halfH = Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.position.z, halfW = halfH * aspect;
    if (aspect > 1.15) { const sc = Math.min(halfH * 0.86, halfW * 0.42); this.globe.scale.setScalar(sc); this.globe.position.set(halfW - sc * 1.25, -halfH * 0.04, 0); }
    else { const sc = halfW * 0.62; this.globe.scale.setScalar(sc); this.globe.position.set(halfW - sc * 0.35, halfH - sc * 0.2, 0); }
  }
  // (tools: where a lon/lat (degrees) is on the canvas now, in pixels, and whether it faces the camera)
  screenOf(lon, lat) {
    const [u, v] = uvOf(lon, lat), p = new THREE.Vector3(-Math.cos(2 * Math.PI * u) * Math.sin(Math.PI * v), Math.cos(Math.PI * v), Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * v));
    this.scene.updateMatrixWorld(true);
    const w = this.mars.localToWorld(p.clone()), nrm = w.clone().sub(this.globe.position).normalize(), toCam = this.camera.position.clone().sub(w).normalize(), q = w.clone().project(this.camera);
    return { x: (q.x + 1) / 2 * this.canvas.width, y: (1 - q.y) / 2 * this.canvas.height, facing: nrm.dot(toCam) > 0 };
  }
  ready() { return this.loaded; }
  // one frame: T (the centuries, 0..1), the planet's turn (radians), the clock (s) within a loop of loopSec
  // v3: one frame at absolute time t (s) of a planet turning once every LL s: each point's stage from its last far-side crossing
  // (the shader), the air's T (clouds, glow, twilight) eased over the six and a half stage turns
  frame3(t, LL, dbgDt = 0, fixCam = false) {   // (fixCam: keep the far meridian of the last frame -- the seam check's view from behind)
    const U = this.U, x = Math.min(1, Math.max(0, t / (6.5 * LL))), T = x * x * (3 - 2 * x);
    U.T.value = T; U.time.value = t % LL; U.loopSec.value = LL; U.tNow.value = t; U.dbgDt.value = dbgDt;
    // [v5] the clouds from the first water (turn 0.8) to the v4 end state at 6.5 turns, quick to start
    const xc = Math.min(1, Math.max(0, (t / LL - 0.8) / 5.7)); this.CU.cAmt.value = Math.pow(xc, 0.7) * (1 - 0.3 * xc * (1 - xc));
    this.spin.rotation.y = U.theta.value = -0.6 + (t / LL) * Math.PI * 2;
    // the camera's direction from the planet's centre, in the tilted frame (the spin axis = its y), and the horizon: a point is
    // in view where its normal . that direction > radius / distance
    if (!fixCam) {
    const d = this.camera.position.clone().sub(this.globe.position), dist = d.length(); d.divideScalar(dist);
    const a = this.tilt.rotation.z, c = Math.cos(a), s = Math.sin(a);
    U.camT.value.set(d.x * c + d.y * s, -d.x * s + d.y * c, d.z);
    U.kVis.value = this.globe.scale.x / dist;
    }
    this.AU.c.value.set('#ff9a66').lerp(new THREE.Color('#78b4ff'), Math.min(1, T * 1.1));
    this.AU.k.value = 0.5 + 0.45 * T;
    this.stars.userData.loop(LL); this.stars.userData.tick(t % LL);
    this.renderer.render(this.scene, this.camera);
  }
  frame(T, angle, sec, loopSec) {
    const U = this.U;
    U.T.value = T; U.time.value = sec; U.loopSec.value = loopSec;
    this.spin.rotation.y = -0.6 + angle;

    this.AU.c.value.set('#ff9a66').lerp(new THREE.Color('#78b4ff'), Math.min(1, T * 1.1));
    this.AU.k.value = 0.5 + 0.45 * T;
    this.stars.userData.loop(loopSec); this.stars.userData.tick(sec);
    this.renderer.render(this.scene, this.camera);
  }
}
