// starfield.js -- a sky of stars that looks like one: brightness on a steep power law
// (many faint, a few bright), colours from the stars' temperatures (blue-white to orange), each a soft round glow (the brightest
// with a faint cross flare), and a slow, gentle twinkle, each star at its own rate. One draw call, all in the shaders: the cost
// is a few thousand points. Used by the title screen's Mars (app/title_globe.js) and the game's sky (board3d.js).
//   const stars = makeStarfield({ n, rMin, rMax }); scene.add(stars); ... stars.userData.tick(seconds)
import * as THREE from 'three';

// star colours by temperature (approximate blackbody, sRGB): O/B blue-white, A white, F/G yellow-white, K orange, M red-orange
const TINTS = [[0.66, 0.75, 1.0], [0.8, 0.86, 1.0], [1.0, 1.0, 1.0], [1.0, 0.96, 0.88], [1.0, 0.87, 0.7], [1.0, 0.74, 0.52]];
const TINT_P = [0.03, 0.1, 0.22, 0.3, 0.25, 0.1];     // (how common each is among the visible stars)

export function makeStarfield({ n = 4000, rMin = 400, rMax = 600, size = 1, seed = 7, dir = null } = {}) {
  let s = seed >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), mag = new Float32Array(n), ph = new Float32Array(n * 2);
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    // a direction on the sphere (or within dir's hemisphere: the title camera only sees one side)
    const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - u * u);
    v.set(r * Math.cos(a), r * Math.sin(a), u);
    if (dir && v.dot(dir) < 0) v.negate();
    v.multiplyScalar(rMin + rnd() * (rMax - rMin));
    pos.set([v.x, v.y, v.z], i * 3);
    let k = 0, x = rnd();
    while (k < TINTS.length - 1 && x > TINT_P[k]) { x -= TINT_P[k]; k++; }
    const t = TINTS[k];
    col.set(t, i * 3);
    // brightness: most stars near the limit, a few bright ones (a power law)
    mag[i] = Math.pow(rnd(), 3.2);
    ph.set([rnd() * Math.PI * 2, 0.6 + rnd() * 2.2], i * 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aMag', new THREE.BufferAttribute(mag, 1));
  g.setAttribute('aPh', new THREE.BufferAttribute(ph, 2));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: (Math.min(2, devicePixelRatio || 1)) * size }, uLoop: { value: 0 } },
    vertexShader: `
      attribute vec3 aCol; attribute float aMag; attribute vec2 aPh;
      uniform float uTime; uniform float uScale; uniform float uLoop;
      varying vec3 vCol; varying float vB; varying float vFlare;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        // twinkle: two slow sines at the star's own rates; stronger on the faint ones, gentle on the bright
        // (uLoop > 0, a rendered loop of that many seconds: every rate a whole number of cycles in it, so the loop is seamless)
        float w1 = aPh.y, w2 = aPh.y * 0.37;
        if (uLoop > 0.0) { float c = 6.2831853 / uLoop; w1 = max(1.0, floor(w1 / c)) * c; w2 = max(1.0, floor(w2 / c)) * c; }
        float tw = 0.5 + 0.5 * sin(uTime * w1 + aPh.x) * sin(uTime * w2 + aPh.x * 1.7);
        float amp = mix(0.55, 0.18, aMag);
        vB = (0.42 + 0.58 * aMag) * (1.0 - amp * tw);
        vCol = aCol;
        vFlare = smoothstep(0.7, 0.95, aMag);
        gl_PointSize = uScale * (3.0 + 7.0 * aMag + 9.0 * vFlare);
      }`,
    fragmentShader: `
      varying vec3 vCol; varying float vB; varying float vFlare;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float r2 = dot(p, p);
        if (r2 > 1.0) discard;
        float core = exp(-r2 * 18.0), halo = exp(-r2 * 4.0) * 0.28;
        float cross = vFlare * (exp(-abs(p.x) * 26.0) + exp(-abs(p.y) * 26.0)) * (1.0 - r2) * 0.45;
        float a = (core + halo + cross) * vB;
        gl_FragColor = vec4(mix(vCol, vec3(1.0), core * 0.6) * a, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  pts.userData.tick = (sec) => { mat.uniforms.uTime.value = sec; };
  pts.userData.loop = (sec) => { mat.uniforms.uLoop.value = sec; };
  return pts;
}
