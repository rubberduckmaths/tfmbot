// nuclear.js -- TileArt mixin: the Nuclear Zone, a test site out on the flats (a glassed ground zero, subsidence
// craters, a drill tower over the next shaft), and the nr* shader-driven helpers it shares with the Restricted Area.
import { gfx } from '../quality.js';
import * as THREE from 'three';
import { mergeGeometries } from '../../../vendor/BufferGeometryUtils.js';
import { BALL, BOX, Kit, TAU, _c, _c2, _n, _v, clamp01, dish, fbm2, hexCorner, smooth } from './kit.js';
import { adoptUber } from './uber.js';

export class NuclearArt {
  // Nuclear Zone: a terraforming test site -- deep shots set off to warm the planet, a civil engineering
  // project, not a weapons range -- laid out like a real one (Yucca Flat): nothing on it moves.
  // Ground zero of the first (tower) shot is a shallow crater, its floor fused into a crust of dark green
  // glass (nucGroundMat: glass cells with pale fractures and a sheen), blast rays scorched out over the
  // cracked rust hardpan; the four footings of the shot tower still stand there, the legs buckled, a stone
  // marker beside them. Round it, the subsidence craters of the underground shots since -- bowls of broken
  // ground where the surface slumped into the cavity, ringed with concentric tension cracks. Over the next
  // shaft stands the emplacement tower (a lattice derrick, the device canister hanging in it over the
  // casing collar, a red warning light on its crown), its doghouse, cable reels and casing rack beside it,
  // and the cables run out to the recording trailers. Cable runs go in to zero from the instrument bunker
  // (sloped concrete, a viewing slit, a camera mast, a telemetry dish) and from the control bunker set back
  // under its earth berm; instrument stations and a gauge line stand round zero. A barbed-wire fence with
  // DANGER signs runs round it all, a guard shack and a boom where the graded road comes in, the rad-safe
  // trailer just inside. The test shot itself plays once, on placement (anim_jobs.js).
  nuclear(ctx) {
    const r = this.env.srand(ctx.space * 37 + 3), cx = -0.04, cz = -0.05, CR = 0.21, low = gfx.low, hi = gfx.pick(false, false, true);
    ctx.wall(0x33251d);
    const conc = 0x9a958c, concD = 0x6e6a64, steel = 0x6a7078, rust = 0x4a3528, rustD = 0x2e2420, cable = 0x141414;
    // ---- the layout (board units: x right, z toward the viewer)
    const SUB = [[0.235, -0.275, 0.075], [-0.33, -0.17, 0.058], [-0.075, -0.365, 0.04], [0.0, 0.285, 0.036]];   // subsidence craters [x, z, radius]
    const RX = 0.13, RZ = 0.22;                                         // the emplacement tower over the next shaft
    const IB = [0.32, -0.12], CB = [-0.37, 0.06];                       // the instrument bunker, the control bunker (set back)
    const face = ([x, z]) => Math.atan2(cx - x, cz - z);                // yaw facing zero
    const L2W = (x, z, th, lx, lz) => [x + lx * Math.cos(th) + lz * Math.sin(th), z - lx * Math.sin(th) + lz * Math.cos(th)];
    const ROADS = [                                                     // graded tracks: the access road in through the gate, its spurs
      [[0.07, 0.64], [0.075, 0.44], [0.09, 0.33], [0.11, 0.285]],
      [[0.075, 0.42], [-0.05, 0.34], [-0.16, 0.2], [-0.29, 0.115]],
      [[0.13, 0.168], [0.22, 0.1], [0.285, 0.07]],
    ];
    const ibF = L2W(IB[0], IB[1], face(IB), 0, 0.045), cbF = L2W(CB[0], CB[1], face(CB), 0, 0.05);
    const stations = [-1.0, -0.2, 0.45].map((a) => [cx + Math.cos(a) * 0.25, cz + Math.sin(a) * 0.25]);
    const CABLES = [                                                    // cable runs lying in shallow trenches
      [ibF, stations[1], [cx + 0.07, cz - 0.004]],                      // the instrument bunker's trunk in to zero
      [stations[0], [ibF[0] - 0.04, ibF[1] - 0.012], ibF], [stations[2], [ibF[0] - 0.03, ibF[1] + 0.03], ibF],
      [cbF, [-0.2, 0.02], [cx - 0.07, cz + 0.02]],                     // the control bunker's, in to zero
      [[RX + 0.035, RZ - 0.04], [0.2, 0.135], [0.292, 0.045]],         // the shaft's cables out to the recording trailers
    ];
    const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp01(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), Math.sign(dx * (z - a[1]) - dz * (x - a[0])) || 1]; };
    const lineD = (x, z, lines) => { let best = 9, sg = 1; for (const L of lines) for (let i = 0; i + 1 < L.length; i++) { const [d, s] = segD(x, z, L[i], L[i + 1]); if (d < best) { best = d; sg = s; } } return [best, sg]; };
    const road = (x, z) => lineD(x, z, ROADS)[0], trench = (x, z) => lineD(x, z, CABLES)[0];
    const subAt = (x, z) => { let best = SUB[0], bd = Infinity; for (const c of SUB) { const d = Math.hypot(x - c[0], z - c[1]) / c[2]; if (d < bd) { bd = d; best = c; } } return [best, bd]; };
    const rays = []; for (let i = 0; i < 13; i++) rays.push([r() * TAU, 0.12 + r() * 0.16, 1.8 + r() * 1.4]);
    const hf = (x, z) => {
      const d = Math.hypot(x - cx, z - cz) / CR, e = smooth(0, 0.06, this.edgeDist(x, z));
      let h = -0.03 * clamp01(1 - d * d) + 0.014 * Math.exp(-(((d - 1) / 0.3) ** 2)) * e + 0.004 * (fbm2(x * 30, z * 30, 3) - 0.5) - 0.003 * smooth(0.006, 0.002, trench(x, z)) * smooth(1, 1.15, d);
      for (const [sx, sz, R] of SUB) {                                  // the subsidence bowls: a flat broken floor, steep slumped walls, the faintest lip
        const s = Math.hypot(x - sx, z - sz) / R;
        h += (-R * 0.4 * smooth(1.06, 0.55, s) * (1 + 0.15 * (fbm2(x * 60 + sx * 9, z * 60, 2) - 0.5)) + R * 0.035 * Math.exp(-(((s - 1.14) / 0.14) ** 2))) * e;
      }
      return h * (d < 1 ? 1 : e);
    };
    const scorchAt = (x, z) => {
      const d = Math.hypot(x - cx, z - cz) / CR, a = Math.atan2(z - cz, x - cx);
      let ray = 0; for (const [ra, w, L] of rays) { const da = Math.abs(((a - ra + Math.PI) % TAU + TAU) % TAU - Math.PI); ray = Math.max(ray, clamp01(1 - da / (w * 0.35)) * clamp01((L - d) / 0.9)); }
      return clamp01(clamp01(1.25 - d * 0.45) * 0.8 + ray * 0.7);
    };
    const cf = (x, z) => {
      const d = Math.hypot(x - cx, z - cz) / CR, n = fbm2(x * 22 + 5, z * 22, 4);
      _c.setRGB(0.56 + n * 0.1, 0.38 + n * 0.07, 0.26 + n * 0.05);                                          // rust ground
      _c.lerp(_c2.setRGB(0.13, 0.09, 0.07), scorchAt(x, z));                                             // scorched
      _c.lerp(_c2.setRGB(0.4 + n * 0.1, 0.31 + n * 0.06, 0.24 + n * 0.05), Math.exp(-(((d - 1.1) / 0.28) ** 2)) * 0.5);   // the churned ejecta on the rim
      const [, sd] = subAt(x, z);                                                                          // the slumped floors: paler, broken-up alluvium
      _c.lerp(_c2.setRGB(0.6 + n * 0.08, 0.47 + n * 0.05, 0.37 + n * 0.04), 0.45 * smooth(0.95, 0.5, sd));
      _c.multiplyScalar((1 - 0.14 * Math.exp(-(((sd - 1.18) / 0.18) ** 2))) * (1 - 0.25 * smooth(0.5, 0.8, sd) * smooth(1.1, 0.92, sd)));   // the slumped walls, a dusky ring of cracked ground round each
      if (d > 1) _c.multiplyScalar(1 - 0.35 * smooth(0.0045, 0.0015, trench(x, z)));                          // the cable trenches
      return _c;
    };
    { // the ground: vertex colours, per-pixel detail from aNuc = (x, z from zero, scorch, 0) and aSub = (offset from the nearest
      // subsidence crater in its radii, 1 near one / 0 away, signed distance from the nearest road's centre line) (nucGroundMat)
      const geo = this.ground(hf, cf, { sub: gfx.pick(24, 34, 44) }), P = geo.attributes.position, A = new Float32Array(P.count * 4), S = new Float32Array(P.count * 4);
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), z = P.getZ(i), [c, sd] = subAt(x, z), [rd, sg] = lineD(x, z, ROADS);
        A[i * 4] = x - cx; A[i * 4 + 1] = z - cz; A[i * 4 + 2] = scorchAt(x, z);
        const near = sd < 2.4, f = near ? 1 : 3 / sd;
        S[i * 4] = (x - c[0]) / c[2] * f; S[i * 4 + 1] = (z - c[1]) / c[2] * f; S[i * 4 + 2] = near ? 1 : 0; S[i * 4 + 3] = Math.min(rd, 0.08) * sg;
      }
      geo.setAttribute('aNuc', new THREE.BufferAttribute(A, 4)); geo.setAttribute('aSub', new THREE.BufferAttribute(S, 4));
      this.groundMeshGeo(ctx, geo, { mat: this.nucGroundMat() });
    }
    const K = new Kit(), N = new Kit(), sign = this.nucSignMat();
    const pad = (x, z, w, d, ry = 0, col = conc, key = 'nrConc') => {   // a slab bedded level into the ground: returns its top
      let y0 = 9, y1 = -9; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) { const [px, pz] = L2W(x, z, ry, u * w / 2, v * d / 2), h = hf(px, pz); y0 = Math.min(y0, h); y1 = Math.max(y1, h); }
      K.box(key, col, x, y0 - 0.004, z, w, y1 - y0 + 0.006, d, ry);
      return y1 + 0.002;
    };
    // a warning sign on its post(s), facing yaw ry: a DANGER board with the trefoil
    const warn = (x, z, ry, s = 1, legs = 1, h = 0.03) => {
      const y = hf(x, z), W = 0.028 * s, H = 0.021 * s, bx = -Math.sin(ry) * 0.0012, bz = -Math.cos(ry) * 0.0012;
      for (const o of legs > 1 ? [-0.36, 0.36] : [0]) { const [px, pz] = L2W(x, z, ry, o * W, -0.0022); K.cyl('metal', 0x8a8e94, px, y - 0.003, pz, 0.0011 * s, 0.0011 * s, h + H * 0.5 + 0.003, 4); }
      K.add(sign, new THREE.PlaneGeometry(W, H), 0xffffff, [x, y + h, z], [0, ry, 0], 1, { uv: true });
      K.add('std', BOX, 0x8c8a84, [x + bx, y + h, z + bz], [0, ry, 0], [W * 1.02, H * 1.02, 0.0012]);   // its back
    };
    const flasher = (x, y, z, ph, s = 1) => {                           // a red warning light: a short flash every second and a bit
      K.cyl('metal', 0x2a2c30, x, y - 0.0045 * s, z, 0.0042 * s, 0.0042 * s, 0.003 * s, 8);
      this.nrLampAdd(N, BALL, 0xff2a1a, [x, y, z], [0, 0, 0], [0.004 * s, 0.0036 * s, 0.004 * s], -0.8, ph);
    };

    // ---- ground zero of the tower shot: a few flung shards of glass, the tower's four footings, the legs buckled, melted and drooping
    const TB = 0.038, mids = [];
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz], li) => {
      const fx = cx + sx * TB, fz = cz + sz * TB, fy = hf(fx, fz), ca = Math.atan2(sz, sx);
      K.box('nrConc', concD, fx, fy - 0.006, fz, 0.026, 0.018, 0.026);
      if (!low) K.box('metal', rustD, fx, fy + 0.012, fz, 0.012, 0.002, 0.012);                    // the base plate, its bolts sheared
      const stub = li === 2, h1 = stub ? 0.016 : 0.03 + r() * 0.03;
      const a = [fx, fy + 0.012, fz], b = [fx - sx * 0.006 + (r() - 0.5) * 0.01, fy + 0.012 + h1, fz - sz * 0.006 + (r() - 0.5) * 0.01];
      this.strut(K, 'metal', rust, a, b, 0.0048, 6);
      mids.push([a[0] + (b[0] - a[0]) * 0.5, a[1] + (b[1] - a[1]) * 0.5, a[2] + (b[2] - a[2]) * 0.5]);
      if (stub) { const gx = fx + sx * 0.03, gz = fz + sz * 0.012; K.add('metal', BOX, rustD, [gx, hf(gx, gz) + 0.004, gz], [0.3, ca + 0.9, 0.2], [0.046, 0.0075, 0.0075]); return; }
      const da = ca + (li % 2 ? 1 : -1) * (1.1 + r() * 0.5), out = 0.02 + r() * 0.016, c = [b[0] + Math.cos(da) * out, b[1] - 0.004 - r() * 0.012, b[2] + Math.sin(da) * out];
      this.strut(K, 'metal', rustD, b, c, 0.004, 6);
      K.add('metal', BALL, rust, b, [0, 0, 0], 0.0052);
      if (!low) { const e = [c[0] + Math.cos(da + 0.9) * 0.008, Math.max(hf(c[0], c[2]) + 0.004, c[1] - 0.016), c[2] + Math.sin(da + 0.9) * 0.008]; this.strut(K, 'metal', rustD, c, e, 0.0028, 5); K.add('metal', BALL, rustD, c, [0, 0, 0], 0.0036); }
    });
    this.strut(K, 'metal', rust, mids[0], mids[1], 0.002, 5);
    if (!low) { const [m0, m3] = [mids[0], mids[3]]; this.strut(K, 'metal', rustD, m3, [m3[0] + (m0[0] - m3[0]) * 0.55, m3[1] - 0.008, m3[2] + (m0[2] - m3[2]) * 0.55], 0.002, 5); }
    for (let i = 0; i < 2; i++) { const a = r() * TAU, x = cx + Math.cos(a) * 0.012, z = cz + Math.sin(a) * 0.012; K.add('metal', BOX, i ? rust : rustD, [x, hf(x, z) + 0.004, z], [(r() - 0.5) * 0.3, r() * 3, (r() - 0.5) * 0.3], [0.05 + r() * 0.02, 0.006, 0.006]); }
    K.add('metal', BOX, rustD, [cx + 0.055, hf(cx + 0.055, cz - 0.035) + 0.003, cz - 0.035], [0.25, r() * 3, 0.18], [0.03, 0.003, 0.022]);
    { const ox = cx + 0.082, oz = cz + 0.052, oy = hf(ox, oz);                              // the marker: a dark stone on a plinth
      K.box('nrConc', concD, ox, oy - 0.004, oz, 0.03, 0.008, 0.03);
      K.add('std', new THREE.CylinderGeometry(0.0085, 0.0125, 0.05, 4, 1).rotateY(Math.PI / 4).translate(0, 0.025, 0), 0x46403b, [ox, oy + 0.004, oz], [0, 0.4, 0]);
      K.add('std', new THREE.ConeGeometry(0.0085, 0.01, 4).rotateY(Math.PI / 4).translate(0, 0.005, 0), 0x3a3531, [ox, oy + 0.054, oz], [0, 0.4, 0]); }
    { const mx = 0.09, mz = 0.07, my = hf(mx, mz), aw = Math.atan2(mz - cz, mx - cx), ux = Math.cos(aw), uz = Math.sin(aw);   // a blast-bent instrument mast
      const p1 = [mx + ux * 0.012, my + 0.055, mz + uz * 0.012], p2 = [p1[0] + ux * 0.04, p1[1] - 0.012, p1[2] + uz * 0.04];
      K.box('nrConc', concD, mx, my - 0.003, mz, 0.018, 0.008, 0.018);
      this.strut(K, 'metal', 0x5c5854, [mx, my, mz], p1, 0.003, 6); this.strut(K, 'metal', 0x4a4642, p1, p2, 0.0024, 6);
      K.add('metal', BALL, 0x5c5854, p1, [0, 0, 0], 0.0034);
      if (!low) K.box('std', 0x2e3236, p2[0], p2[1] - 0.012, p2[2], 0.01, 0.01, 0.01, r()); }

    // ---- the emplacement tower over the next shaft: a tapering lattice derrick on its rig floor, the device canister
    // hanging in it on the hoist line over the casing collar, a crown block and a red light on top, guyed out
    { const ty = 0.35, py = pad(RX, RZ, 0.09, 0.09, ty), TH = 0.2, b0 = 0.03, b1 = 0.009, fy = py + 0.005;
      K.box('metal', 0x4c5056, RX, py, RZ, 0.07, 0.005, 0.07, ty);                                // the rig floor
      K.cyl('metal', 0x3a3e44, RX, py + 0.004, RZ, 0.011, 0.011, 0.006, 14);                      // the casing collar
      const lv = hi ? [0, 0.028, 0.056, 0.084, 0.11, 0.135, 0.158, 0.18, TH] : [0, 0.045, 0.09, 0.135, 0.18, TH];
      const at = (j, h) => { const s = b0 + (b1 - b0) * h / TH, [u, v] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][j % 4]; const [x, z] = L2W(RX, RZ, ty, u * s, v * s); return [x, fy + h, z]; };
      for (let j = 0; j < 4; j++) this.strut(K, 'metal', 0x9a8a5a, at(j, 0), at(j, TH), 0.0022, 5);   // the legs (galvanised, gone dull)
      lv.forEach((h, i) => {
        if (i) for (let j = 0; j < 4; j++) this.strut(K, 'metal', 0x8a7c54, at(j, h), at(j + 1, h), 0.0011, 4);   // girts
        if (i && !low) for (let j = 0; j < 4; j++) {                                              // X braces in every bay
          this.strut(K, 'metal', 0x7a6e4c, at(j, lv[i - 1]), at(j + 1, h), 0.0007, 3);
          if (hi) this.strut(K, 'metal', 0x7a6e4c, at(j + 1, lv[i - 1]), at(j, h), 0.0007, 3);
        }
      });
      K.box('metal', 0x5a5e64, RX, fy + TH, RZ, 0.026, 0.006, 0.026, ty);                           // the crown block, its sheave
      K.add('metal', new THREE.CylinderGeometry(0.007, 0.007, 0.003, 12).rotateX(Math.PI / 2), 0x2a2c30, [RX, fy + TH + 0.01, RZ], [0, ty, 0]);
      if (!low) K.box('metal', 0x5a5e64, RX, fy + 0.1, RZ, 0.034, 0.002, 0.034, ty);               // a working platform halfway up
      flasher(RX, fy + TH + 0.02, RZ, 0.2, 1.1);
      this.strut(K, 'metal', 0x222222, [RX, fy + 0.07, RZ], [RX, fy + TH, RZ], 0.0007, 3);            // the hoist line, the canister on it
      K.cyl('metal', 0xc9c6bc, RX, fy + 0.018, RZ, 0.0075, 0.0075, 0.052, 12);
      K.cyl('metal', 0xf2c21c, RX, fy + 0.058, RZ, 0.0077, 0.0077, 0.004, 12);
      K.add('metal', new THREE.SphereGeometry(0.0075, 12, 6, 0, TAU, 0, Math.PI / 2), 0xc9c6bc, [RX, fy + 0.07, RZ]);
      if (!low) for (let j = 0; j < 4; j++) {                                                     // guy lines out to deadmen
        const [ax, az] = L2W(RX, RZ, ty, [-1, 1, 1, -1][j] * 0.085, [-1, -1, 1, 1][j] * 0.085), ay = hf(ax, az);
        this.strut(K, 'metal', 0x6a6a6a, at(j, 0.15), [ax, ay + 0.002, az], 0.0005, 3);
        K.box('nrConc', concD, ax, ay - 0.002, az, 0.008, 0.004, 0.008);
      }
      // the doghouse (the driller's shack), the cable reels, the casing rack
      { const [dx, dz] = L2W(RX, RZ, ty, -0.065, 0.0), dy = pad(dx, dz, 0.04, 0.03, ty, concD);
        K.box('nrPanel', 0xd6d2c6, dx, dy, dz, 0.034, 0.02, 0.024, ty);
        K.box('std', 0x5a5e64, dx, dy + 0.02, dz, 0.037, 0.002, 0.027, ty);
        const [wx, wz] = L2W(dx, dz, ty, 0.004, 0.0122); K.box('glow', 0xbfe0ea, wx, dy + 0.009, wz, 0.012, 0.006, 0.0008, ty);
        const [ex, ez] = L2W(dx, dz, ty, -0.009, 0.0122); K.box('std', 0x4a4e54, ex, dy, ez, 0.008, 0.015, 0.0008, ty); }
      for (const [u, v] of [[0.065, -0.03], [0.068, 0.005]]) {
        const [qx, qz] = L2W(RX, RZ, ty, u, v), qy = hf(qx, qz);
        K.box('std', 0x5a4634, qx, qy - 0.002, qz, 0.03, 0.004, 0.02, ty);                         // the skid
        K.add('std', new THREE.CylinderGeometry(0.0095, 0.0095, 0.012, 14).rotateX(Math.PI / 2), cable, [qx, qy + 0.017, qz], [0, ty, 0]);
        for (const s of [-1, 1]) { const [fx2, fz2] = L2W(qx, qz, ty, 0, s * 0.007); K.add('std', new THREE.CylinderGeometry(0.0145, 0.0145, 0.0018, 16).rotateX(Math.PI / 2), 0x7a5a3a, [fx2, qy + 0.017, fz2], [0, ty, 0]); }
      }
      { const [qx, qz] = L2W(RX, RZ, ty, -0.075, -0.06), qy = hf(qx, qz);                            // casing pipe on two sleepers
        for (const s of [-1, 1]) { const [sx, sz] = L2W(qx, qz, ty, s * 0.022, 0); K.box('std', 0x5a4634, sx, qy - 0.002, sz, 0.005, 0.005, 0.03, ty); }
        for (let i = 0; i < (low ? 3 : 6); i++) { const row = i < 4 ? 0 : 1, k = row ? i - 4 + 0.5 : i - 1.5, [px, pz] = L2W(qx, qz, ty, 0, k * 0.0082); K.add('metal', new THREE.CylinderGeometry(0.004, 0.004, 0.068, 8).rotateZ(Math.PI / 2), i % 3 ? 0x6e5a48 : 0x7a7e84, [px, qy + 0.0072 + row * 0.0072, pz], [0, ty, 0]); } }
    }
    // ---- the recording trailers the shaft's cables run to: white vans in a row, a generator, an antenna
    for (let i = 0; i < 3; i++) {
      const tx = 0.305 + i * 0.026, tz = 0.035 - i * 0.004, ty = 0.08, y = pad(tx, tz, 0.022, 0.056, ty, 0x7a756e);
      K.box('nrPanel', 0xe6e3da, tx, y + 0.005, tz, 0.019, 0.017, 0.052, ty);
      K.box('std', 0x8a8e94, tx, y + 0.022, tz, 0.019, 0.0015, 0.052, ty);
      for (const v of [-0.012, 0.004]) { const [wx, wz] = L2W(tx, tz, ty, 0.0098, v); K.box('glow', 0xbfe0ea, wx, y + 0.013, wz, 0.0008, 0.005, 0.009, ty); }
      for (const s of [-1, 1]) { const [wx, wz] = L2W(tx, tz, ty, s * 0.0095, -0.014); K.add('std', new THREE.CylinderGeometry(0.005, 0.005, 0.003, 10).rotateZ(Math.PI / 2), 0x1e1e1e, [wx, y + 0.005, wz], [0, ty, 0]); }
      if (!low) { const [hx, hz] = L2W(tx, tz, ty, 0, -0.034); K.box('metal', 0x3a3e44, hx, y + 0.002, hz, 0.003, 0.003, 0.018, ty); }
    }
    { const gx = 0.39, gz = 0.075, gy = pad(gx, gz, 0.022, 0.016), ax = 0.39, az = -0.012, ay = hf(ax, az);
      K.box('nrPanel', 0x7a8a6a, gx, gy, gz, 0.018, 0.012, 0.013, 0.08);
      K.cyl('metal', 0x2a2a2a, gx + 0.005, gy + 0.012, gz, 0.0012, 0.0012, 0.008, 5);
      K.cyl('metal', steel, ax, ay, az, 0.0013, 0.0011, 0.075, 5);                                // the antenna mast
      K.add('metal', BOX, 0xd8d6d0, [ax, ay + 0.072, az], [0, 0.3, 0], [0.018, 0.0012, 0.0012]); }

    // ---- the bunkers, each facing zero: low sloped concrete (formwork lines, tie holes), an earth berm heaped over the back.
    // The instrument bunker has a lit viewing slit, a camera mast and a telemetry dish; the control bunker, set back, a
    // blast door, a periscope hood and its radio mast
    for (const [bi, [bx, bz]] of [IB, CB].entries()) {
      const th = face([bx, bz]), y0 = hf(bx, bz) - 0.004, ctl = bi === 1;
      const [ex, ez] = L2W(bx, bz, th, 0, -0.03); K.add('std', BALL, 0x8a6246, [ex, hf(ex, ez) - 0.004, ez], [0, th, 0], [ctl ? 0.085 : 0.07, ctl ? 0.024 : 0.017, ctl ? 0.045 : 0.03]);
      K.add('nrConc', new THREE.CylinderGeometry(0.036, 0.05, 0.034, 4, 1).rotateY(Math.PI / 4), conc, [bx, y0 + 0.017, bz], [0, th, 0], [1.25, 1, 0.8]);
      K.box('nrConc', concD, bx, y0 + 0.034, bz, 0.058, 0.004, 0.038, th);
      if (!ctl) { const [sx, sz] = L2W(bx, bz, th, 0, 0.0245); K.box('glow', 0x8fc4cc, sx, y0 + 0.014, sz, 0.05, 0.0045, 0.003, th); }
      else {
        const [sx, sz] = L2W(bx, bz, th, -0.012, 0.0262); K.box('metal', 0x4a4e52, sx, y0 + 0.003, sz, 0.016, 0.018, 0.003, th);   // the blast door
        const [wx, wz] = L2W(bx, bz, th, 0.015, 0.0245); K.box('glow', 0x8fc4cc, wx, y0 + 0.017, wz, 0.018, 0.004, 0.003, th);
        const [px, pz] = L2W(bx, bz, th, 0.01, 0.004); K.box('nrConc', concD, px, y0 + 0.036, pz, 0.012, 0.01, 0.01, th);   // the periscope hood
        const [qx, qz] = L2W(bx, bz, th, 0.01, 0.0095); K.box('glow', 0x8fc4cc, qx, y0 + 0.04, qz, 0.008, 0.0025, 0.0008, th);
      }
      const [vx, vz] = L2W(bx, bz, th, ctl ? -0.02 : 0.016, -0.008); K.cyl('metal', steel, vx, y0 + 0.034, vz, 0.0028, 0.0028, 0.016, 6);
      K.add('metal', new THREE.CylinderGeometry(0.0045, 0.0045, 0.002, 8), 0x4a4e52, [vx, y0 + 0.051, vz]);
      const [dx, dz] = L2W(bx, bz, th, ctl ? 0.03 : -0.018, -0.006);
      if (ctl) {                                                        // the radio mast, guyed
        const my = hf(dx, dz); K.cyl('metal', 0xb8bcc2, dx, my, dz, 0.0016, 0.0012, 0.11, 5);
        for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + th; this.strut(K, 'metal', 0x7a7a7a, [dx, my + 0.08, dz], [dx + Math.cos(a) * 0.03, hf(dx + Math.cos(a) * 0.03, dz + Math.sin(a) * 0.03), dz + Math.sin(a) * 0.03], 0.0004, 3); }
        flasher(dx, my + 0.114, dz, 0.65, 0.7);
      } else { K.cyl('metal', steel, dx, y0 + 0.038, dz, 0.0022, 0.0022, 0.02, 6); K.add('std2', dish(0.017, 0.006, 16), 0xe4e6e8, [dx, y0 + 0.062, dz], [-0.9, th + Math.PI, 0]); }
    }
    { const [bx, bz] = IB, th = face(IB), [mx, mz] = L2W(bx, bz, th, 0.062, 0.004), my = hf(mx, mz);   // the camera mast, trained on zero
      K.cyl('metal', steel, mx, my, mz, 0.0032, 0.0022, 0.09, 6);
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.3; this.strut(K, 'metal', steel, [mx + Math.cos(a) * 0.022, my, mz + Math.sin(a) * 0.022], [mx, my + 0.045, mz], 0.0011, 4); }
      K.box('std', 0x2e3236, mx, my + 0.09, mz, 0.013, 0.013, 0.022, th);
      const [lx, lz] = L2W(mx, mz, th, 0, 0.013); K.add('std', new THREE.CylinderGeometry(0.005, 0.005, 0.006, 10).rotateX(Math.PI / 2), 0x14161a, [lx, my + 0.0965, lz], [0, th, 0]); }

    // ---- the cable runs: two or three heavy cables lying side by side along each trench
    for (const L of CABLES) {
      const n = low ? 1 : hi ? 3 : 2;
      for (let k = 0; k < n; k++) {
        let prev = null;
        for (let i = 0; i + 1 < L.length; i++) {
          const [a, b] = [L[i], L[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(len / 0.022)), nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len, o = (k - (n - 1) / 2) * 0.0024;
          for (let j = i ? 1 : 0; j <= m; j++) {
            const x = a[0] + (b[0] - a[0]) * j / m + nx * o, z = a[1] + (b[1] - a[1]) * j / m + nz * o, p = [x, hf(x, z) + 0.0012, z];
            if (prev) this.strut(K, 'std', cable, prev, p, 0.0012, 5);
            prev = p;
          }
        }
      }
    }
    // the instrument stations round zero (a concrete pad, a steel instrument box, a sensor mast), and a gauge line of stakes
    for (const [i, [x, z]] of stations.entries()) {
      const a = Math.atan2(z - cz, x - cx), y = pad(x, z, 0.024, 0.024, -a);
      K.box('metal', 0x8a9096, x, y, z, 0.014, 0.011, 0.012, -a);
      K.box('std', 0xf2c21c, x, y + 0.011, z, 0.0142, 0.0015, 0.0122, -a);
      if (!low) { const [mx, mz] = L2W(x, z, -a, -0.009, 0.007); K.cyl('metal', 0xb8bcc2, mx, y, mz, 0.0011, 0.0009, 0.04 + i * 0.006, 4); K.add('std', BALL, 0xeceae4, [mx, y + 0.043 + i * 0.006, mz], [0, 0, 0], [0.003, 0.002, 0.003]); }
    }
    if (!low) for (let i = 0; i < 5; i++) {
      const d = 0.15 + i * 0.022, x = cx + Math.cos(1.75) * d, z = cz + Math.sin(1.75) * d, y = hf(x, z);
      K.cyl('std', 0x8a6e4a, x, y - 0.002, z, 0.0012, 0.0012, 0.016 + (i % 2) * 0.004, 4);
      K.box('metal', 0x9aa0a6, x, y + 0.012 + (i % 2) * 0.004, z, 0.004, 0.004, 0.003, 1.75);
    }

    // ---- the perimeter: a barbed-wire fence on steel posts round the site, DANGER signs facing out, a gap where the road comes in
    { const FR = this.HEX_R * 0.885, cs = [0, 1, 2, 3, 4, 5].map((k) => hexCorner(k, FR)), strands = low ? [0.026] : hi ? [0.012, 0.021, 0.03] : [0.016, 0.028];
      const gateC = [0.075, cs[3][1] + (cs[4][1] - cs[3][1]) * (0.075 - cs[3][0]) / (cs[4][0] - cs[3][0])];   // where the road crosses the front right run
      for (let k = 0; k < 6; k++) {
        const [a, b] = [cs[k], cs[(k + 1) % 6]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(len / 0.042), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        const ox = mx / Math.hypot(mx, mz), oz = mz / Math.hypot(mx, mz), ry = Math.atan2(ox, oz);
        let prev = null, run = 0;
        for (let i = 0; i <= n; i++) {
          const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
          if (road(x, z) < 0.03 || this.env.inClearing(x, z, 0.01)) { prev = null; continue; }
          const y = hf(x, z), corner = i === 0 || i === n;
          K.cyl('metal', 0x5a5e62, x, y - 0.003, z, corner ? 0.0018 : 0.0011, corner ? 0.0018 : 0.0011, 0.037, 4);
          if (prev) for (const h of strands) this.strut(K, 'metal', 0x6a6c70, [prev[0], prev[1] + h, prev[2]], [x, y + h, z], 0.00045, 3);
          if (!corner && run++ % (low ? 6 : 3) === 1) warn(x + ox * 0.0025, z + oz * 0.0025, ry, 0.75, 1, 0.022);
          prev = [x, y, z];
        }
      }
      // the gate: the road comes in between two heavy posts, a striped boom down across it, the big sign beside it, the guard shack inside
      const [gx, gz] = gateC, gy = hf(gx, gz);
      for (const s of [-1, 1]) K.cyl('metal', 0x5a5e62, gx + s * 0.03, gy - 0.003, gz - s * 0.017, 0.0026, 0.0026, 0.042, 6);
      { const px = gx + 0.032, pz = gz - 0.02, py = hf(px, pz), ba = Math.atan2(0.017, 0.03);
        K.box('std', 0x3a3a3a, px, py - 0.002, pz, 0.008, 0.024, 0.008, -ba);
        for (let k = 0; k < 6; k++) { const u = -0.006 - k * 0.0095; K.add('std', BOX, k % 2 ? 0xd82020 : 0xf2f2ee, [px + Math.cos(ba) * u, py + 0.019, pz - Math.sin(ba) * u], [0, ba, 0], [0.0095, 0.003, 0.003]); }
        flasher(px, py + 0.027, pz, 0.7, 0.75); }
      warn(0.028, 0.44, 0, 1.5, 2, 0.026);                             // the big sign inside, facing the road in
      { const sx = 0.13, sz = 0.392, sy = pad(sx, sz, 0.03, 0.026, -0.52);
        K.box('nrPanel', 0xd8d4c8, sx, sy, sz, 0.024, 0.02, 0.02, -0.52);
        K.box('std', 0x5a5e64, sx, sy + 0.02, sz, 0.028, 0.002, 0.024, -0.52);
        for (const s of [-1, 1]) { const [wx, wz] = L2W(sx, sz, -0.52, s * 0.0121, 0.002); K.box('glow', 0xbfe0ea, wx, sy + 0.011, wz, 0.0008, 0.006, 0.014, -0.52); } }
      { const tx = -0.06, tz = 0.39, ty = -0.52, y = pad(tx, tz, 0.078, 0.028, ty, 0x7a756e);      // the rad-safe (decontamination) trailer
        K.box('nrPanel', 0xe8e6e0, tx, y + 0.005, tz, 0.072, 0.022, 0.022, ty);
        K.box('std', 0xf2c21c, tx, y + 0.019, tz, 0.0725, 0.004, 0.0225, ty);
        for (const s of [-1, 1]) { const [wx, wz] = L2W(tx, tz, ty, s * 0.022, 0.0113); K.add('std', new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 10).rotateX(Math.PI / 2), 0x1e1e1e, [wx, y + 0.005, wz], [0, ty, 0]); }
        const [dx, dz] = L2W(tx, tz, ty, 0.012, 0.0112); K.box('std', 0x5a6068, dx, y + 0.006, dz, 0.012, 0.015, 0.0008, ty);
        const [fx, fz] = L2W(tx, tz, ty, -0.012, 0.0113); K.add('trefoil', new THREE.PlaneGeometry(0.012, 0.012), 0xffffff, [fx, y + 0.014, fz], [0, ty, 0], 1, { uv: true });
        const [qx, qz] = L2W(tx, tz, ty, 0.012, -0.03), qy = hf(qx, qz);                     // its water tank
        K.add('nrPanel', new THREE.CylinderGeometry(0.009, 0.009, 0.03, 12).rotateZ(Math.PI / 2), 0xdcd8cc, [qx, qy + 0.009, qz], [0, ty, 0]); }
    }

    // ---- scattered debris near zero: scorched rocks, twisted girder ends (off the structures, the roads and the craters)
    const busy = [[IB[0], IB[1], 0.08], [CB[0], CB[1], 0.09], [RX, RZ, 0.12], [0.33, 0.03, 0.06], [0.09, 0.07, 0.03], [cx + 0.082, cz + 0.052, 0.03], ...stations.map(([x, z]) => [x, z, 0.025])];
    for (let i = 0; i < (low ? 6 : 14); i++) {
      const a = r() * TAU, d = 0.1 + r() * 0.24, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (this.edgeDist(x, z) < 0.03 || this.env.inClearing(x, z, 0.01) || busy.some(([bx, bz, rr]) => Math.hypot(x - bx, z - bz) < rr) || trench(x, z) < 0.01 || road(x, z) < 0.025 || subAt(x, z)[1] < 1.3) continue;
      if (r() < 0.55) K.add('std', BALL, 0x3e322a, [x, hf(x, z) + 0.0015, z], [r(), r(), r()], [0.004 + r() * 0.006, 0.0035, 0.004 + r() * 0.005]);
      else K.add('metal', BOX, r() < 0.5 ? rust : 0x4a4540, [x, hf(x, z) + 0.002, z], [(r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.4], [0.018 + r() * 0.02, 0.004, 0.004]);
    }
    for (const [k, L] of K.by) if (typeof k === 'string' && k.startsWith('nr')) { N.by.set(k, L); K.by.delete(k); }   // (the panelled / concrete buildings, the lamps: nrEmit)
    this.emit(K, ctx);
    this.nrEmit(N, ctx);
    this.emblem(ctx, 'nuclear_zone', -0.22, 0.24, 0.26, 0.28);
  }
  // the fence and gate signs: a white board, a red DANGER band, the trefoil on yellow and lines of small print
  nucSignMat() {
    if (this.mats.nucSign) return this.mats.nucSign;
    const t = this.canvas('nucSign', 128, 96, (g, w, h) => {
      g.fillStyle = '#ece8dc'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#c4161c'; g.fillRect(5, 5, w - 10, 30);
      g.fillStyle = '#ffffff'; g.font = 'bold 25px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DANGER', w / 2, 21);
      g.fillStyle = '#f2c61e'; g.beginPath(); g.arc(30, 64, 22, 0, TAU); g.fill();
      g.fillStyle = '#161616'; g.beginPath(); g.arc(30, 64, 3.5, 0, TAU); g.fill();
      for (let i = 0; i < 3; i++) { const a0 = -Math.PI / 2 + i * TAU / 3 - 0.5, a1 = a0 + 1.0; g.beginPath(); g.moveTo(30 + Math.cos(a0) * 6, 64 + Math.sin(a0) * 6); g.arc(30, 64, 19, a0, a1); g.arc(30, 64, 6, a1, a0, true); g.fill(); }
      for (const [y, L] of [[48, 58], [60, 50], [72, 56], [84, 40]]) g.fillRect(62, y, L, 6);
      g.strokeStyle = '#161616'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
    });
    return this.mats.nucSign = this.own(new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }), 0.35);
  }
  // the Nuclear Zone's ground (vertex colours + aNuc = x, z from zero, scorch; aSub = the nearest subsidence crater's
  // offset in its radii, near flag, road distance): grit everywhere; fine radial blast striations over the scorch;
  // polygon cracks in the hardpan out on the flats; the graded roads, compacted and rutted; the subsidence craters'
  // rubbly floors and concentric tension cracks round their rims; and zero's fused crust -- cells of dark bottle-green
  // glass with pale fractures, each cell tilted a little so the sheen breaks up. Nothing in it moves. Every detail
  // fades out where it would be under a pixel.
  nucGroundMat() {
    if (this.mats.nucGround) return this.mats.nucGround;
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aNuc; attribute vec4 aSub; varying vec4 vNuc; varying vec4 vSub;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvNuc = aNuc; vSub = aSub;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vNuc; varying vec4 vSub;
float nuH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nuN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(nuH(i), nuH(i + vec2(1.0, 0.0)), f.x), mix(nuH(i + vec2(0.0, 1.0)), nuH(i + vec2(1.0, 1.0)), f.x), f.y); }
vec3 nuVor(vec2 x) {
  vec2 n = floor(x), f = fract(x); float F1 = 8.0, F2 = 8.0; vec2 id = n;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)), o = vec2(nuH(n + g), nuH(n + g + 17.31)), rr = g + o * 0.85 - f; float d = dot(rr, rr);
    if (d < F1) { F2 = F1; F1 = d; id = n + g; } else if (d < F2) F2 = d;
  }
  return vec3(sqrt(F2) - sqrt(F1), nuH(id + 3.1), nuH(id + 7.7));
}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
float nuGlass = 0.0; vec2 nuTilt = vec2(0.0);
{
  vec2 p = vNuc.xy; float r = length(p), d = r / 0.21, ang = atan(p.y, p.x);
  float px = length(fwidth(p)), fine = clamp(1.0 - px * 260.0, 0.0, 1.0), mid = clamp(1.0 - px * 70.0, 0.0, 1.0);
  vec3 col = diffuseColor.rgb;
  col *= 0.93 + 0.14 * nuN(p * 900.0) * fine + 0.12 * (nuN(p * 120.0) - 0.5);
  float stri = nuN(vec2(ang * 110.0, r * 16.0));
  col *= 1.0 - vNuc.z * 0.3 * smoothstep(0.45, 0.85, stri) * mid;
  vec3 v = nuVor(p * 64.0 + vec2(nuN(p * 30.0), nuN(p * 30.0 + 5.0)) * 0.8);
  float fl = smoothstep(0.62, 0.9, d), patchy = smoothstep(0.3, 0.7, nuN(p * 14.0 + 9.0));
  col *= 1.0 - 0.24 * (1.0 - smoothstep(0.012, 0.05, v.x)) * fl * patchy * mid;
  col *= 1.0 + 0.08 * (v.y - 0.5) * fl * patchy;
  // the graded roads: compacted and paler, two wheel ruts, a little gravel
  float rw = abs(vSub.w), band = 1.0 - smoothstep(0.013, 0.019, rw);
  float rut = (1.0 - smoothstep(0.0014, 0.0036, abs(rw - 0.0068))) * band;
  col = mix(col, col * vec3(1.1, 1.07, 1.04) + vec3(0.03, 0.025, 0.02), band * 0.6);
  col *= (1.0 - 0.2 * rut * mid) * (1.0 - 0.1 * band * smoothstep(0.6, 0.8, nuN(p * 700.0)) * fine);
  // the subsidence craters: blocky rubble on the slumped floor, broken concentric tension cracks round the rim
  if (vSub.z > 0.999) {
    vec2 q = vSub.xy; float sd = length(q), sa = atan(q.y, q.x);
    vec3 sv = nuVor(q * 7.0);
    float flo = 1.0 - smoothstep(0.6, 0.85, sd);
    col *= 1.0 - flo * (0.16 * (1.0 - smoothstep(0.03, 0.1, sv.x)) * mid - 0.1 * (sv.y - 0.5));
    float rr = sd * 7.5 + (nuN(vec2(sa * 2.5, sd * 3.0)) - 0.5) * 0.8, fw = fwidth(rr);
    float arc = smoothstep(0.38, 0.55, nuN(vec2(sa * 4.0 + floor(rr) * 7.1, floor(rr) * 3.3)));
    float crk = (1.0 - smoothstep(0.09, 0.09 + fw * 1.2, abs(fract(rr) - 0.5))) * arc * clamp(1.0 - fw * 1.5, 0.0, 1.0);
    col *= 1.0 - 0.5 * crk * smoothstep(0.82, 0.95, sd) * (1.0 - smoothstep(1.35, 1.6, sd));
    col *= 1.0 - 0.18 * smoothstep(0.75, 0.95, sd) * (1.0 - smoothstep(0.95, 1.1, sd));     // the scarp's broken face
  }
  float gl = 1.0 - smoothstep(0.36, 0.52, d + (nuN(p * 26.0) - 0.5) * 0.3);
  if (gl > 0.001) {
    vec3 g = nuVor(p * 120.0);
    float fr = (1.0 - smoothstep(0.012, 0.05, g.x)) * mid;
    vec3 gc = mix(vec3(0.028, 0.04, 0.032), vec3(0.06, 0.085, 0.055), g.y * g.y) * (0.88 + 0.24 * nuN(p * 420.0));
    gc = mix(gc, vec3(0.13, 0.15, 0.115), fr * 0.35);
    col = mix(col, gc, gl);
    nuGlass = gl * (1.0 - fr * 0.85);
    nuTilt = (vec2(g.y, g.z) - 0.5) * 0.3 * gl * mid;
  }
  diffuseColor.rgb = col;
}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.42, nuGlass);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.15, nuGlass);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + vec3(nuTilt, 0.0));');
    };
    m.customProgramCacheKey = () => 'nucGround2';
    adoptUber(m);                                   // (one program for all of these: uber.js)
    this.own(m, 0.7);
    return this.mats.nucGround = m;
  }

  // ---------------------------------------------------------------- Nuclear Zone / Restricted Area parts
  // Everything that moves on these two tiles moves in the vertex / fragment shader off the shared
  // clock -- no per-frame CPU work, one draw per kind per tile:
  //   nrSpin  lit parts turning, or sweeping back and forth, about their own vertical axis (radar
  //        dishes, searchlight heads). nrSpinAdd tags a part with its pivot (board units) and aSpin =
  //        (rad/s, phase, sweep half-angle -- 0: all the way round, tilt); nrEmit drapes the pivot and
  //        its radial axis with the part (a turn about the radial keeps a thing on the globe exactly)
  //   nrLamp  unlit lamps: rotating beacons (a hot lobe going round: aLamp = (dir x, dir z, rad/s, phase),
  //        dir from the lamp's centre) and flashers (aLamp.z < 0: a flash every 1/|z| s at phase w -- the
  //        Nuclear Zone's red warning lights)
  //   nrPanel / nrConc  the buildings' sheet metal and concrete (static; per-pixel detail)
  nrSpinAdd(K, key, geo, color, t, r, s, piv, spin) {
    K.add(key, geo, color, t, r, s);
    const L = K.by.get(key), g = L[L.length - 1], n = g.attributes.position.count, P = new Float32Array(n * 3), S = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { P[i * 3] = piv[0]; P[i * 3 + 1] = piv[1]; P[i * 3 + 2] = piv[2]; S[i * 4] = spin[0]; S[i * 4 + 1] = spin[1] || 0; S[i * 4 + 2] = spin[2] || 0; S[i * 4 + 3] = spin[3] || 0; }
    g.setAttribute('aPiv', new THREE.BufferAttribute(P, 3)); g.setAttribute('aSpin', new THREE.BufferAttribute(S, 4));
    return g;
  }
  // a lamp part centred at t: rate > 0 a rotating beacon (rad/s), rate < 0 a flasher (flashes/s), ph its phase
  nrLampAdd(K, geo, color, t, r, s, rate, ph) {
    K.add('nrLamp', geo, color, t, r, s);
    const L = K.by.get('nrLamp'), g = L[L.length - 1], P = g.attributes.position, A = new Float32Array(P.count * 4);
    for (let i = 0; i < P.count; i++) { A[i * 4] = P.getX(i) - t[0]; A[i * 4 + 1] = P.getZ(i) - t[2]; A[i * 4 + 2] = rate; A[i * 4 + 3] = ph; }
    g.setAttribute('aLamp', new THREE.BufferAttribute(A, 4));
    return g;
  }
  // the nr* kits' meshes: merged, pivots and axes draped, in their shared materials (no cast shadows: they move)
  nrEmit(K, ctx) {
    const cell = ctx.cell, k = this.kOf(cell), out = [];
    for (const [key, list] of K.by) {
      if (!list.length) continue;
      const geo = mergeGeometries(list);
      if (!geo) { console.warn('tile_art: merge failed', key); continue; }
      if (key === 'nrPanel' || key === 'nrConc') { geo.setAttribute('aBp', geo.attributes.position.clone()); geo.setAttribute('aBn', geo.attributes.normal.clone()); }   // (board-space position / normal for the panel lines)
      const Pv = geo.attributes.aPiv;
      if (Pv) {
        const n = Pv.count, piv = new Float32Array(n * 3), ax = new Float32Array(n * 3);
        let lx = NaN, ly = NaN, lz = NaN;
        for (let i = 0; i < n; i++) {
          const x = Pv.getX(i), y = Pv.getY(i), z = Pv.getZ(i);
          if (x !== lx || y !== ly || z !== lz) { _v.copy(cell.proj(x, z, ctx.H + y * k)).sub(cell.center); _n.copy(cell.proj(x, z, 1)).sub(cell.proj(x, z, 0)).normalize(); lx = x; ly = y; lz = z; }
          piv[i * 3] = _v.x; piv[i * 3 + 1] = _v.y; piv[i * 3 + 2] = _v.z; ax[i * 3] = _n.x; ax[i * 3 + 1] = _n.y; ax[i * 3 + 2] = _n.z;
        }
        geo.setAttribute('aPiv', new THREE.BufferAttribute(piv, 3)); geo.setAttribute('aAx', new THREE.BufferAttribute(ax, 3));
      }
      this.drape(geo, cell, ctx.H);
      const m = new THREE.Mesh(geo, this.nrMat(key));
      if (key === 'nrSpin') m.receiveShadow = true;
      if (key === 'nrPanel' || key === 'nrConc') m.castShadow = m.receiveShadow = true;
      ctx.g.add(m); out.push(m);
    }
    return out;
  }
  nrMat(key) {
    if (this.mats[key]) return this.mats[key];
    const SPIN = `attribute vec3 aPiv; attribute vec3 aAx; attribute vec4 aSpin; uniform float uTime;
vec3 nrRot(vec3 v, vec3 k, float a) { float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }
float nrAng() { return aSpin.z > 0.0 ? aSpin.z * sin(uTime * aSpin.x + aSpin.y) : uTime * aSpin.x + aSpin.y; }`;
    let m;
    if (key === 'nrSpin') {
      m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.45 });
      m.onBeforeCompile = (s) => {
        s.uniforms.uTime = this.time;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SPIN)
          .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = nrRot(objectNormal, aAx, nrAng());')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = aPiv + nrRot(transformed - aPiv, aAx, nrAng());');
      };
    } else if (key === 'nrLamp') {
      m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
      m.onBeforeCompile = (s) => {
        s.uniforms.uTime = this.time;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aLamp; varying vec4 vLamp;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp = aLamp;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec4 vLamp;')
          .replace('#include <color_fragment>', `#include <color_fragment>
{
  float b;
  if (vLamp.z > 0.0) { float a = uTime * vLamp.z + vLamp.w, l = length(vLamp.xy); float c = l > 1e-6 ? dot(vLamp.xy / l, vec2(cos(a), -sin(a))) : 0.0; b = 0.28 + 1.9 * pow(max(c, 0.0), 4.0); }
  else { float f = fract(uTime * -vLamp.z - vLamp.w); b = 0.16 + 1.5 * exp(-f * 16.0); }
  diffuseColor.rgb *= b;
}`);
      };
    } else if (key === 'nrPanel' || key === 'nrConc') {
      // buildings: per-pixel detail in board space (triplanar on the board-space normal) -- nrPanel: sheet-metal
      // panel seams and rivet rows, streaky grime; nrConc: formwork lifts, tie holes, weathering. Both darken
      // toward the ground; every line fades out where it would be under a pixel
      const conc = key === 'nrConc';
      m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: conc ? 0.9 : 0.6, metalness: conc ? 0.02 : 0.15 });
      m.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aBp; attribute vec3 aBn; varying vec3 vBp; varying vec3 vBn;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBp = aBp; vBn = aBn;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vBp; varying vec3 vBn;
float nrH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nrN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(nrH(i), nrH(i + vec2(1.0, 0.0)), f.x), mix(nrH(i + vec2(0.0, 1.0)), nrH(i + vec2(1.0, 1.0)), f.x), f.y); }
float nrLine(float u, float w) { float d = abs(fract(u) - 0.5), fw = fwidth(u); return (1.0 - smoothstep(w * 0.5, w * 0.5 + fw, 0.5 - d)) * clamp(1.0 - fw * 3.0, 0.0, 1.0); }`)
          .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 n = abs(normalize(vBn)); vec3 p = vBp;
  vec2 q = n.y > max(n.x, n.z) ? p.xz : n.x > n.z ? vec2(p.z, p.y) : vec2(p.x, p.y);
  bool top = n.y > max(n.x, n.z);
  float c = 1.0;
  ${conc ? `
  float lift = top ? 0.0 : nrLine(q.y / 0.012, 0.1);
  vec2 th = q / vec2(0.016, 0.012) + vec2(0.5, 0.0); vec2 tf = fract(th) - 0.5;
  float tie = top ? 0.0 : (1.0 - smoothstep(0.08, 0.14, length(tf * vec2(1.0, 1.3)))) * clamp(1.0 - fwidth(th.x) * 5.0, 0.0, 1.0);
  float blot = nrN(q * 90.0) * 0.6 + nrN(q * 260.0) * 0.4;
  c *= (1.0 - 0.2 * lift) * (1.0 - 0.35 * tie) * (0.86 + 0.24 * blot);` : `
  float seam = max(nrLine(q.x / 0.022, 0.07), nrLine(q.y / (top ? 0.022 : 0.016), 0.07));
  vec2 rv = vec2(q.x / 0.022 * 6.0, q.y / 0.016); vec2 rf = fract(rv) - 0.5;
  float rivet = top ? 0.0 : (1.0 - smoothstep(0.1, 0.2, length(vec2(rf.x, (fract(q.y / 0.016 + 0.08) - 0.5) * 6.0)))) * clamp(1.0 - fwidth(rv.x) * 4.0, 0.0, 1.0) * 0.5;
  float tint = nrH(floor(q / vec2(0.022, 0.016)));
  c *= (1.0 - 0.28 * seam) * (1.0 - 0.2 * rivet) * (0.93 + 0.1 * tint);`}
  float streak = top ? 0.0 : smoothstep(0.45, 0.95, nrN(vec2(q.x * 170.0, q.y * 9.0)));
  float ground = 1.0 - smoothstep(0.0, 0.03, p.y);
  float fine = nrN(q * 600.0) * clamp(1.0 - fwidth(q.x) * 400.0, 0.0, 1.0);
  c *= (1.0 - 0.18 * streak) * (1.0 - 0.28 * ground) * (0.95 + 0.08 * fine);
  diffuseColor.rgb *= c;
}`);
      };
    } else throw new Error('mat ' + key);
    m.customProgramCacheKey = () => key;
    adoptUber(m);                                   // (one program for all of these: uber.js)
    if (m.isMeshStandardMaterial) this.own(m, 0.8); else m.userData.shared = true;
    return this.mats[key] = m;
  }
}
