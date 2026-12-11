// 세계 만들기: 활성 도시는 자세히(텍스처·발코니·간판·충돌), 나머지 도시는 단순한 먼 풍경으로.
// 경계를 넘으면 main.js가 활성 도시를 바꿔요. 먼 풍경과 자세한 모습이 같은 배치 데이터에서 나오므로 자연스럽게 이어져요.
import * as THREE from '../vendor/three.module.js';
import { Geo, facadeAtlas, facadeMat, railTex, signTex, toon, toonGrad, rowV, rng, pick } from './util.js';
import { ZONES, AVENUES, layout } from './zones.js';

const C = (h) => new THREE.Color(h);
const shade = (h, k) => { const c = new THREE.Color(h); c.multiplyScalar(k); return c; };
let M = null;
function mats() {
  if (M) return M;
  const g = toonGrad();
  M = {
    facade: facadeMat(facadeAtlas()),
    solid: new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: g }),
    rail: new THREE.MeshBasicMaterial({ map: railTex(), alphaTest: 0.5, side: THREE.DoubleSide, color: 0x9a92a8 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    far: new THREE.MeshLambertMaterial({ vertexColors: true }),
    leaf: toon(0x4f7f3a), leafDark: toon(0x2f5a35), trunk: toon(0x5b4636), palm: toon(0x5f9a45), lampPost: toon(0x1d1a22),
    lampGlow: new THREE.MeshBasicMaterial({ color: 0xffd58a }), water: new THREE.MeshLambertMaterial({ color: 0x4d6f7d }),
  };
  return M;
}
// 바깥을 향하도록 면 방향을 맞춰 주는 사각형
function q(G, bn, a, b, c, d, col, uv, out) {
  if (out) { const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) { G.quad(bn, a, d, c, b, col, uv ? [uv[0], uv[1], uv[6], uv[7], uv[4], uv[5], uv[2], uv[3]] : undefined); return; } }
  G.quad(bn, a, b, c, d, col, uv);
}
// 바닥 평면 사각형 (위를 향함)
const flat = (G, bn, x0, z0, x1, z1, y, col) => q(G, bn, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col, undefined, [0, 1, 0]);
// 기둥 상자 (중심, 크기)
const post = (G, bn, x, z, w, y0, y1, col) => G.box(bn, x - w / 2, y0, z - w / 2, x + w / 2, y1, z + w / 2, col);

const FRONT = { n: (B) => ({ s: [B.x1, B.z0], e: [B.x0, B.z0], n: [0, -1] }), s: (B) => ({ s: [B.x0, B.z1], e: [B.x1, B.z1], n: [0, 1] }),
  e: (B) => ({ s: [B.x1, B.z1], e: [B.x1, B.z0], n: [1, 0] }), w: (B) => ({ s: [B.x0, B.z0], e: [B.x0, B.z1], n: [-1, 0] }) };
const H0 = 4.2, HF = 3.6;
export const bHeight = (B) => (B.style === 'tower' ? B.floors * 4 : H0 + (B.floors - 1) * HF);

// ---------- 자세한 건물 ----------
function building(G, B, extra) {
  const col = C(B.col), H = bHeight(B), rows = { fq: [0, 1], mar: [2, 2], club: [3, 1] }[B.style] || [0, 1];
  const sides = ['n', 's', 'e', 'w'];
  for (const sd of sides) {
    const f = FRONT[sd](B), len = Math.hypot(f.e[0] - f.s[0], f.e[1] - f.s[1]), u = len / 3.2;
    for (let k = 0; k < B.floors; k++) {
      const y0 = k === 0 ? 0 : H0 + (k - 1) * HF, y1 = k === 0 ? H0 : y0 + HF, [v0, v1] = rowV(k === 0 ? rows[0] : rows[1]);
      G.quad('facade', [f.s[0], y0, f.s[1]], [f.e[0], y0, f.e[1]], [f.e[0], y1, f.e[1]], [f.s[0], y1, f.s[1]], col, [0, v0, u, v0, u, v1, 0, v1]);
    }
  }
  const f = FRONT[B.front](B), ax = f.e[0] - f.s[0], az = f.e[1] - f.s[1], len = Math.hypot(ax, az), dx = ax / len, dz = az / len, nx = f.n[0], nz = f.n[1];
  if (B.roof === 'gable') {
    const o = 0.45, rc = shade(B.style === 'mar' ? 0x5a4a5e : 0x6d5a52, 1);
    if (B.front === 'n' || B.front === 's') { const xm = (B.x0 + B.x1) / 2, R = H + (B.x1 - B.x0) * 0.38;
      q(G, 'solid', [B.x0 - o, H, B.z0 - o], [B.x0 - o, H, B.z1 + o], [xm, R, B.z1 + o], [xm, R, B.z0 - o], rc, undefined, [-1, 1, 0]);
      q(G, 'solid', [B.x1 + o, H, B.z1 + o], [B.x1 + o, H, B.z0 - o], [xm, R, B.z0 - o], [xm, R, B.z1 + o], rc, undefined, [1, 1, 0]);
      G.tri('solid', [B.x1, H, B.z0], [B.x0, H, B.z0], [xm, R, B.z0], col); G.tri('solid', [B.x0, H, B.z1], [B.x1, H, B.z1], [xm, R, B.z1], col);
    } else { const zm = (B.z0 + B.z1) / 2, R = H + (B.z1 - B.z0) * 0.38;
      q(G, 'solid', [B.x1 + o, H, B.z0 - o], [B.x0 - o, H, B.z0 - o], [B.x0 - o, R, zm], [B.x1 + o, R, zm], rc, undefined, [0, 1, -1]);
      q(G, 'solid', [B.x0 - o, H, B.z1 + o], [B.x1 + o, H, B.z1 + o], [B.x1 + o, R, zm], [B.x0 - o, R, zm], rc, undefined, [0, 1, 1]);
      G.tri('solid', [B.x1, H, B.z1], [B.x1, H, B.z0], [B.x1, R, zm], col); G.tri('solid', [B.x0, H, B.z0], [B.x0, H, B.z1], [B.x0, R, zm], col); }
    // 현관 계단과 기둥
    const p0 = [f.s[0] + nx * 1.6, f.s[1] + nz * 1.6], p1 = [f.e[0] + nx * 1.6, f.e[1] + nz * 1.6];
    G.box('solid', Math.min(f.s[0], p1[0]), 0, Math.min(f.s[1], p1[1]), Math.max(f.s[0], p1[0]), 0.55, Math.max(f.s[1], p1[1]), C(0xe8e0d4));
    for (const t of [0.08, 0.92]) post(G, 'solid', f.s[0] + ax * t + nx * 1.4, f.s[1] + az * t + nz * 1.4, 0.22, 0.55, H, C(0xf6f2ea));
    G.box('solid', Math.min(p0[0], f.e[0]) - 0.01, H - 0.4, Math.min(p0[1], f.e[1]) - 0.01, Math.max(p0[0], f.e[0]) + 0.01, H, Math.max(p0[1], f.e[1]) + 0.01, C(0xf6f2ea), 'tbnsew');
  } else {
    flat(G, 'solid', B.x0, B.z0, B.x1, B.z1, H, shade(0x6d5a52, 1));
    // 처마 장식(코니스)
    const cc = C(0xf3ecdc), o = 0.35;
    const a = [f.s[0] + nx * o, f.s[1] + nz * o], b = [f.e[0] + nx * o, f.e[1] + nz * o];
    G.box('solid', Math.min(f.s[0], b[0]) - 0.01, H - 0.5, Math.min(f.s[1], b[1]) - 0.01, Math.max(f.s[0], b[0]) + 0.01, H + 0.25, Math.max(f.s[1], b[1]) + 0.01, cc);
  }
  // 발코니 / 갤러리
  if (B.bal && B.floors >= 2) {
    for (let k = 1; k < B.floors; k++) {
      const y = H0 + (k - 1) * HF, dep = k === 1 && B.gallery ? 3.0 : 1.15;
      const s = f.s, e = f.e, so = [s[0] + nx * dep, s[1] + nz * dep], eo = [e[0] + nx * dep, e[1] + nz * dep];
      const xa = Math.min(s[0], e[0], so[0], eo[0]), xb = Math.max(s[0], e[0], so[0], eo[0]), za = Math.min(s[1], e[1], so[1], eo[1]), zb = Math.max(s[1], e[1], so[1], eo[1]);
      G.box('solid', xa, y - 0.18, za, xb, y, zb, C(0x3a3440), 'tbnsew');
      const ru = len / 1.6;
      G.quad('rail', [so[0], y, so[1]], [eo[0], y, eo[1]], [eo[0], y + 1.05, eo[1]], [so[0], y + 1.05, so[1]], C(0xffffff), [0, 0, ru, 0, ru, 1, 0, 1]);
      G.quad('rail', [s[0], y, s[1]], [so[0], y, so[1]], [so[0], y + 1.05, so[1]], [s[0], y + 1.05, s[1]], C(0xffffff), [0, 0, dep / 1.6, 0, dep / 1.6, 1, 0, 1]);
      G.quad('rail', [eo[0], y, eo[1]], [e[0], y, e[1]], [e[0], y + 1.05, e[1]], [eo[0], y + 1.05, eo[1]], C(0xffffff), [0, 0, dep / 1.6, 0, dep / 1.6, 1, 0, 1]);
      if (dep > 2) for (let t = 0; t <= len; t += 3.2) { const px = so[0] + dx * Math.min(t, len - 0.1), pz = so[1] + dz * Math.min(t, len - 0.1); post(G, 'solid', px - nx * 0.1, pz - nz * 0.1, 0.16, 0, y, C(0x2a2530)); }
      // 화분 (꽃과 고사리)
      const rr = rng(B.x0 * 7 + B.z0 * 13 + k);
      for (let t = 0.6; t < len - 0.6; t += 1.6) if (rr() < 0.4) { const px = so[0] + dx * t - nx * 0.2, pz = so[1] + dz * t - nz * 0.2; G.box('solid', px - 0.3, y + 1.0, pz - 0.15, px + 0.3, y + 1.35, pz + 0.15, C(rr() < 0.5 ? 0x4e8a3e : 0xe86a8a)); }
    }
  }
  // 간판
  if (B.sign || B.neon) extra.push({ B, f, len, dx, dz, H });
}
function signMesh(o) {
  const { B, f, len, dx, dz } = o, nx = f.n[0], nz = f.n[1];
  if (B.sign) {
    const w = Math.min(len - 0.8, 5.2), m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: signTex(B.sign, { bg: '#2a1b3d', fg: '#ffd27a', size: 50 }) }));
    m.position.set((f.s[0] + f.e[0]) / 2 + nx * 0.08, H0 - 0.55, (f.s[1] + f.e[1]) / 2 + nz * 0.08); m.rotation.y = Math.atan2(nx, nz); return [m];
  }
  const cols = ['#ff5fa2', '#5fe3ff', '#ffd35f', '#b38bff', '#7dff9a'], c = cols[(B.neon.length + Math.round(B.x0)) % cols.length];
  const tex = signTex(B.neon, { bg: '#140c1c', fg: c, glow: true, size: B.neon.length > 10 ? 40 : 56 });
  const g = new THREE.Group(), w = 2.8, h = 0.75;
  for (const side of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })); m.rotation.y = side; m.position.z = side ? -0.02 : 0.02; g.add(m); }
  // 벽에서 튀어나온 세로 간판: 길을 따라 걷는 사람이 양쪽에서 읽어요
  g.position.set(f.s[0] + dx * 1.0 + nx * 1.6, H0 + 0.9, f.s[1] + dz * 1.0 + nz * 1.6);
  g.rotation.y = Math.atan2(dx, dz);
  return [g];
}

// 성당 (세 첨탑)
function cathedral(G, extra, x, z, far) {
  const W = C(0xf4f1ea), D = C(0x34303c), bn = far ? 'far' : 'solid';
  G.box(bn, x - 12, 0, z - 26, x + 12, 16, z, W);
  G.box(bn, x - 3, 0, z - 4, x + 3, 27, z + 1, W); G.box(bn, x - 12, 0, z - 4, x - 7, 22, z + 1, W); G.box(bn, x + 7, 0, z - 4, x + 12, 22, z + 1, W);
  const sp = (cx, cz, y0, h, r) => { const pts = [[cx - r, cz + r], [cx + r, cz + r], [cx + r, cz - r], [cx - r, cz - r]];
    for (let i = 0; i < 4; i++) { const a = pts[i], b = pts[(i + 1) % 4]; G.tri(bn, [a[0], y0, a[1]], [b[0], y0, b[1]], [cx, y0 + h, cz], D); } };
  sp(x, z - 1.5, 27, 15, 3); sp(x - 9.5, z - 1.5, 22, 9, 2.5); sp(x + 9.5, z - 1.5, 22, 9, 2.5);
  if (!far) { // 정문 아치와 시계
    for (const dxp of [-9.5, 0, 9.5]) G.box('solid', x + dxp - 1.3, 0, z + 1, x + dxp + 1.3, dxp ? 4.2 : 5.5, z + 1.08, D, 's');
    G.box('solid', x - 1.2, 17.5, z + 1, x + 1.2, 19.9, z + 1.08, C(0x1d1a22), 's');
    G.box('solid', x - 12.4, 15.8, z - 26.4, x + 12.4, 16.6, z + 0.4, C(0xd9d2c4));
  }
}

// ---------- 나무와 가로등 (인스턴스) ----------
function instanced(geo, mat, list, fn) { const m = new THREE.InstancedMesh(geo, mat, list.length); const o = new THREE.Object3D();
  list.forEach((t, i) => { fn(o, t); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); return m; }
function trees(list, g) {
  const M = mats();
  const oaks = list.filter((t) => t.kind === 'oak'), palms = list.filter((t) => t.kind === 'palm'), cyp = list.filter((t) => t.kind === 'cypress');
  if (oaks.length) {
    g.add(instanced(new THREE.CylinderGeometry(0.35, 0.55, 4, 7), M.trunk, oaks, (o, t) => { o.position.set(t.x, 2 * t.s, t.z); o.scale.setScalar(t.s); }));
    const blob = new THREE.IcosahedronGeometry(2.6, 1);
    const parts = []; oaks.forEach((t) => { for (const [ox, oy, oz, s] of [[0, 5.2, 0, 1], [1.8, 4.6, 0.6, 0.75], [-1.7, 4.7, -0.5, 0.8], [0.3, 4.5, 1.8, 0.7], [-0.4, 4.4, -1.8, 0.7]]) parts.push({ x: t.x + ox * t.s, y: oy * t.s, z: t.z + oz * t.s, s: s * t.s }); });
    g.add(instanced(blob, M.leaf, parts, (o, p) => { o.position.set(p.x, p.y, p.z); o.scale.set(p.s * 1.1, p.s * 0.8, p.s * 1.1); }));
  }
  if (palms.length) {
    g.add(instanced(new THREE.CylinderGeometry(0.22, 0.35, 9, 6), M.trunk, palms, (o, t) => { o.position.set(t.x, 4.5 * t.s, t.z); o.scale.setScalar(t.s); }));
    const leaf = new THREE.ConeGeometry(0.6, 4, 4); leaf.translate(0, 2, 0); leaf.rotateX(Math.PI / 2.3);
    const ls = []; palms.forEach((t) => { for (let i = 0; i < 7; i++) ls.push({ t, a: i / 7 * Math.PI * 2 }); });
    g.add(instanced(leaf, M.palm, ls, (o, p) => { o.position.set(p.t.x, 9 * p.t.s, p.t.z); o.rotation.set(0, p.a, 0); o.scale.setScalar(p.t.s); }));
  }
  if (cyp.length) {
    g.add(instanced(new THREE.ConeGeometry(2.2, 12, 7), M.leafDark, cyp, (o, t) => { o.position.set(t.x, 6 * t.s + 1.5, t.z); o.scale.setScalar(t.s); }));
    g.add(instanced(new THREE.CylinderGeometry(0.4, 1.1, 3, 6), M.trunk, cyp, (o, t) => { o.position.set(t.x, 1.5, t.z); o.scale.setScalar(t.s); }));
  }
}
function lamps(list, g) {
  const M = mats(); if (!list.length) return;
  g.add(instanced(new THREE.CylinderGeometry(0.07, 0.1, 3.6, 6), M.lampPost, list, (o, [x, z]) => { o.position.set(x, 1.8, z); }));
  g.add(instanced(new THREE.BoxGeometry(0.38, 0.55, 0.38), M.lampGlow, list, (o, [x, z]) => { o.position.set(x, 3.75, z); }));
}

// ---------- 바닥: 인도, 공원, 대로 ----------
function ground(G, L, g, extra) {
  const side = C(0xc9b9a4), curb = C(0xa89884), grass = C(0x6f9a4d), path = C(0xd9c9a8);
  for (const b of L.blocks) {
    flat(G, 'solid', b.x0, b.z0, b.x1, b.z1, 0.14, b.kind === 'park' ? grass : side);
    q(G, 'solid', [b.x0, 0, b.z1], [b.x1, 0, b.z1], [b.x1, 0.14, b.z1], [b.x0, 0.14, b.z1], curb, undefined, [0, 0, 1]);
    q(G, 'solid', [b.x1, 0, b.z0], [b.x0, 0, b.z0], [b.x0, 0.14, b.z0], [b.x1, 0.14, b.z0], curb, undefined, [0, 0, -1]);
    q(G, 'solid', [b.x1, 0, b.z1], [b.x1, 0, b.z0], [b.x1, 0.14, b.z0], [b.x1, 0.14, b.z1], curb, undefined, [1, 0, 0]);
    q(G, 'solid', [b.x0, 0, b.z0], [b.x0, 0, b.z1], [b.x0, 0.14, b.z1], [b.x0, 0.14, b.z0], curb, undefined, [-1, 0, 0]);
    if (b.kind === 'park') {
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
      flat(G, 'solid', cx - 1.6, b.z0 + 2, cx + 1.6, b.z1 - 2, 0.16, path); flat(G, 'solid', b.x0 + 2, cz - 1.6, b.x1 - 2, cz + 1.6, 0.16, path);
      flat(G, 'solid', cx - 7, cz - 7, cx + 7, cz + 7, 0.17, path);
      // 낮은 철 울타리 (가운데 문 틈은 비움)
      const fc = C(0x1d1a22), fy = 1.1;
      for (const [a0, a1] of [[b.x0 + 1, cx - 2.5], [cx + 2.5, b.x1 - 1]]) { G.box('solid', a0, 0.14, b.z0 + 0.9, a1, fy, b.z0 + 1.0, fc, 'tnsew'); G.box('solid', a0, 0.14, b.z1 - 1.0, a1, fy, b.z1 - 0.9, fc, 'tnsew'); }
      for (const [a0, a1] of [[b.z0 + 1, cz - 2.5], [cz + 2.5, b.z1 - 1]]) { G.box('solid', b.x0 + 0.9, 0.14, a0, b.x0 + 1.0, fy, a1, fc, 'tnsew'); G.box('solid', b.x1 - 1.0, 0.14, a0, b.x1 - 0.9, fy, a1, fc, 'tnsew'); }
      // 벤치
      for (const [x, z] of [[cx - 10, cz - 3], [cx + 10, cz + 3], [cx - 3, cz + 10], [cx + 3, cz - 10]]) G.box('solid', x - 1, 0.15, z - 0.3, x + 1, 0.6, z + 0.3, C(0x6b4a33));
    }
  }
}
function avenues(G, g, zid) {
  const L = layout(zid), [bx0, bx1, bz0, bz1] = ZONES[zid].b;
  const list = [];
  for (const A of AVENUES) {
    const onEdge = A.axis === 'x' ? (A.at === bx0 || A.at === bx1) : (A.at === bz0 || A.at === bz1);
    if (!onEdge) continue;
    const other = A.axis === 'x' ? (A.at === bx0 ? zoneAtSide(zid, 'w') : zoneAtSide(zid, 'e')) : (A.at === bz0 ? 'bayou' : 'river');
    const a0 = A.axis === 'x' ? bz0 : bx0, a1 = A.axis === 'x' ? bz1 : bx1;
    const mw = A.median === 'rail' ? 10 : 7;
    const rect = A.axis === 'x' ? [A.at - mw / 2, a0, A.at + mw / 2, a1] : [a0, A.at - mw / 2, a1, A.at + mw / 2];
    const mc = A.median === 'rail' ? C(0x8a7d6c) : A.median === 'palm' ? C(0x9b9384) : C(0x6f9a4d);
    flat(G, 'solid', rect[0], rect[1], rect[2], rect[3], 0.12, mc);
    const rr = rng(A.id + zid);
    if (A.median === 'oak') for (let t = a0 + 8; t < a1 - 4; t += 16) list.push({ x: A.at + (rr() - 0.5), z: t, s: 1.25, kind: 'oak' });
    if (A.median === 'palm') { for (let t = a0 + 6; t < a1; t += 18) list.push({ x: A.at - 2.5, z: t, s: 1.1, kind: 'palm' });
      for (const off of [-1.6, 0.4, 1.4, 3.4]) G.box('solid', A.at + off - 0.06, 0.12, a0, A.at + off + 0.06, 0.22, a1, C(0x6a6670), 't'); }
    if (A.median === 'rail') { for (const off of [-1.9, -0.4, 0.9, 2.4]) G.box('solid', a0, 0.12, A.at + off - 0.06, a1, 0.24, A.at + off + 0.06, C(0x5f5a66), 't');
      for (let t = a0; t < a1; t += 1.2) G.box('solid', t, 0.12, A.at - 2.6, t + 0.4, 0.16, A.at + 3.1, C(0x4a3b30), 't'); }
    if (A.median === 'grass') for (let t = a0 + 10; t < a1; t += 22) list.push({ x: t, z: A.at, s: 1.0, kind: 'oak' });
    // 잠긴 쪽에는 자연스러운 장벽
    if (other && ZONES[other] && ZONES[other].lock) list.push({ barrier: A, other });
  }
  return list;
}
function zoneAtSide(zid, side) { const [x0, x1, z0, z1] = ZONES[zid].b, x = side === 'w' ? x0 - 5 : x1 + 5, z = (z0 + z1) / 2;
  for (const Z of Object.values(ZONES)) { const [a0, a1, c0, c1] = Z.b; if (x >= a0 && x < a1 && z >= c0 && z < c1) return Z.id; } return null; }

function barrier(G, A, extra) {
  if (A.median === 'rail') { // 멈춰 선 화물열차
    const cols = [0x8b3a2f, 0x3f5d7a, 0x6b6b3a, 0x7a4f2a, 0x4a4a52];
    for (let t = -175, i = 0; t < 475; t += 15.5, i++) { const c = C(cols[i % cols.length]);
      G.box('solid', t, 0.9, A.at - 1.6, t + 14.5, 4.6, A.at + 1.6, c); G.box('solid', t + 0.5, 0.25, A.at - 1.2, t + 14, 0.9, A.at + 1.2, C(0x222026));
      G.box('solid', t + 5.5, 1.2, A.at - 1.62, t + 9, 4.2, A.at - 1.6, shade(cols[i % cols.length], 0.7), 'n'); }
  } else if (A.median === 'palm') { // 전차 선로 공사 펜스
    for (let t = -158; t < 140; t += 2.2) { const c = C(Math.floor(t / 2.2) % 2 ? 0xff7a2a : 0xf4f1ea); G.box('solid', A.at - 0.15, 0.12, t, A.at + 0.15, 1.2, t + 2, c); }
  } else { // 퍼레이드 바리케이드
    for (let t = -158; t < 460; t += 2.6) { G.box('solid', t, 0.6, A.at - 0.1, t + 2.4, 1.1, A.at + 0.1, C(0x2f5fbf)); post(G, 'solid', t + 0.2, A.at, 0.1, 0.12, 1.1, C(0x2f5fbf)); post(G, 'solid', t + 2.2, A.at, 0.1, 0.12, 1.1, C(0x2f5fbf)); }
  }
}

// ---------- 활성 도시 만들기 ----------
export function buildDetail(zid) {
  const L = layout(zid), G = new Geo(), g = new THREE.Group(), extra = [];
  ground(G, L, g, extra);
  for (const B of L.buildings) building(G, B, extra);
  for (const lm of L.landmarks) {
    if (lm.type === 'cathedral') cathedral(G, extra, lm.x, lm.z, false);
    if (lm.type === 'square' || lm.type === 'gazebo') { // 동상 / 정자
      const x = lm.type === 'square' ? 50 : lm.x, z = lm.type === 'square' ? 72 : lm.z;
      if (lm.type === 'square') { post(G, 'solid', x, z, 4, 0.15, 3.2, C(0xd8d2c6)); G.box('solid', x - 1.4, 3.2, z - 0.5, x + 1.4, 4.6, z + 0.5, C(0x2f4a3f)); post(G, 'solid', x, z, 0.7, 4.6, 6.4, C(0x2f4a3f)); post(G, 'solid', x, z, 0.5, 6.4, 7.0, C(0x2f4a3f)); }
      else { post(G, 'solid', x, z, 6, 0.15, 0.6, C(0xf4f1ea)); for (const [ox, oz] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]]) post(G, 'solid', x + ox, z + oz, 0.25, 0.6, 3.6, C(0xf4f1ea));
        const pts = [[x - 3.3, z + 3.3], [x + 3.3, z + 3.3], [x + 3.3, z - 3.3], [x - 3.3, z - 3.3]]; for (let i = 0; i < 4; i++) { const a = pts[i], b = pts[(i + 1) % 4]; G.tri('solid', [a[0], 3.6, a[1]], [b[0], 3.6, b[1]], [x, 5.4, z], C(0x4a6f8f)); } }
    }
  }
  const av = avenues(G, g, zid);
  for (const a of av) if (a.barrier) barrier(G, a.barrier, extra);
  const M = mats();
  g.add(G.build({ facade: M.facade, solid: M.solid, rail: M.rail }));
  trees(L.trees.concat(av.filter((a) => !a.barrier)), g);
  lamps(L.lamps, g);
  for (const e of extra) signMesh(e).forEach((m) => g.add(m));
  // 거리 이름 표지판
  for (const [x, z, t] of L.signs) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: signTex(t, { bg: '#1f4a8a', fg: '#ffffff', size: 40 }), side: THREE.DoubleSide }));
    m.position.set(x + 6.2, 3.1, z + 6.2); m.rotation.y = Math.PI / 4; g.add(m); post(G, 'solid', x + 6.2, z + 6.2, 0.1, 0, 3, C(0x1d1a22)); }
  // 충돌: 블록 + 잠긴 경계
  const col = L.colliders.slice();
  return { group: g, colliders: col, layout: L };
}

// ---------- 먼 풍경 ----------
export function buildFar(zid) {
  const L = layout(zid), G = new Geo(), g = new THREE.Group();
  for (const b of L.blocks) flat(G, 'far', b.x0, b.z0, b.x1, b.z1, 0.1, b.kind === 'park' ? C(0x6f9a4d) : C(0xb9aa96));
  for (const B of L.buildings) {
    const H = bHeight(B), c = C(B.col);
    G.box('far', B.x0, 0, B.z0, B.x1, H, B.z1, c, 'nsew');
    if (B.roof === 'gable') { const xm = (B.x0 + B.x1) / 2, R = H + (B.x1 - B.x0) * 0.38, rc = C(0x5a4a5e);
      q(G, 'far', [B.x0, H, B.z0], [B.x0, H, B.z1], [xm, R, B.z1], [xm, R, B.z0], rc, undefined, [-1, 1, 0]); q(G, 'far', [B.x1, H, B.z1], [B.x1, H, B.z0], [xm, R, B.z0], [xm, R, B.z1], rc, undefined, [1, 1, 0]); }
    else flat(G, 'far', B.x0, B.z0, B.x1, B.z1, H, B.style === 'tower' ? shade(B.col, 0.8) : C(0x6d5a52));
    if (B.style === 'tower') for (let y = 6; y < H - 2; y += 4) { G.box('far', B.x0 - 0.05, y, B.z0 - 0.05, B.x1 + 0.05, y + 1.2, B.z1 + 0.05, shade(B.col, 0.62), 'nsew'); }
    if (B.style === 'fq' && B.floors >= 2 && B.bal) { const f = FRONT[B.front](B), nx = f.n[0], nz = f.n[1];
      for (let k = 1; k < B.floors; k++) { const y = H0 + (k - 1) * HF; const so = [f.s[0] + nx * 1.1, f.s[1] + nz * 1.1];
        G.box('far', Math.min(f.e[0], so[0]), y, Math.min(f.e[1], so[1]), Math.max(f.e[0], so[0]), y + 1.0, Math.max(f.e[1], so[1]), C(0x2a2530), 'nsew'); } }
  }
  for (const lm of L.landmarks) {
    if (lm.type === 'cathedral') cathedral(G, null, lm.x, lm.z, true);
    if (lm.type === 'steamboat') { const { x, z } = lm, W = C(0xf4f1ea);
      G.box('far', x - 30, 0, z - 7, x + 30, 5, z + 7, W); G.box('far', x - 24, 5, z - 6, x + 22, 9, z + 6, W); G.box('far', x - 16, 9, z - 5, x + 12, 12.5, z + 5, W);
      G.box('far', x + 30, 0.5, z - 6, x + 38, 9, z + 6, C(0xc23b2f)); for (const ox of [-6, 2]) G.box('far', x + ox - 0.8, 12.5, z - 0.8, x + ox + 0.8, 24, z + 0.8, C(0x1d1a22));
      G.box('far', x - 30, 5, z - 7.2, x + 30, 5.6, z + 7.2, C(0xc23b2f)); }
    if (lm.type === 'ship') { const { x, z } = lm; G.box('far', x - 45, 0, z - 9, x + 45, 9, z + 9, C(0x3d4f6a)); G.box('far', x + 20, 9, z - 7, x + 38, 22, z + 7, C(0xf4f1ea)); G.box('far', x - 30, 9, z - 7, x + 10, 13, z + 7, C(0xc0623a)); }
    if (lm.type === 'bridge') { const { x, z } = lm, gc = C(0x4f6a5a);
      G.box('far', x - 380, 48, z - 9, x + 380, 52, z + 9, gc);
      for (const tx of [-120, 120]) { G.box('far', x + tx - 4, 0, z - 9, x + tx + 4, 110, z - 6, gc); G.box('far', x + tx - 4, 0, z + 6, x + tx + 4, 110, z + 9, gc); }
      for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const a = x + s * (120 + i * 26), b = x + s * (120 + (i + 1) * 26), ya = 110 - i * 6.2, yb = 110 - (i + 1) * 6.2;
        for (const zz of [z - 9, z + 7]) q(G, 'far', [a, ya, zz], [b, yb, zz], [b, yb + 3, zz], [a, ya + 3, zz], gc, undefined, [0, 0, zz < z ? -1 : 1]); } }
  }
  if (L.trees.length) for (const t of L.trees) { // 단순한 나무 덩어리
    const c = C(t.kind === 'cypress' ? 0x2f5a35 : t.kind === 'palm' ? 0x5f9a45 : 0x4f7f3a), h = t.kind === 'cypress' ? 14 : t.kind === 'palm' ? 10 : 7, r = t.kind === 'cypress' ? 2.2 : 3.2;
    const top = [t.x, h * t.s, t.z], pts = [[t.x - r, t.z], [t.x, t.z - r], [t.x + r, t.z], [t.x, t.z + r]], y = (t.kind === 'oak' ? 3.4 : 2) * t.s;
    for (let i = 0; i < 4; i++) { const a = pts[i], b = pts[(i + 1) % 4]; G.tri('far', [a[0], y, a[1]], [b[0], y, b[1]], top, c); G.tri('far', [b[0], y, b[1]], [a[0], y, a[1]], [t.x, y - 1.5, t.z], c); }
  }
  g.add(G.build({ far: mats().far }));
  return g;
}

// ---------- 항상 보이는 바탕: 땅, 강, 늪 ----------
export function buildBase() {
  const g = new THREE.Group(), M = mats();
  const land = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshLambertMaterial({ color: 0x4a4650 })); land.rotation.x = -Math.PI / 2; land.position.y = -0.02; g.add(land);
  const levee = new THREE.Mesh(new THREE.PlaneGeometry(5000, 22), new THREE.MeshLambertMaterial({ color: 0x6f8f4d })); levee.rotation.x = -Math.PI / 2; levee.position.set(0, 0.01, 165); g.add(levee);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(5000, 1400), M.water); river.rotation.x = -Math.PI / 2; river.position.set(0, -0.6, 176 + 700); g.add(river);
  const sw = new THREE.Mesh(new THREE.PlaneGeometry(700, 300), new THREE.MeshLambertMaterial({ color: 0x3f5a48 })); sw.rotation.x = -Math.PI / 2; sw.position.set(150, 0.02, -340); g.add(sw);
  const farGreen = new THREE.Mesh(new THREE.PlaneGeometry(5000, 2000), new THREE.MeshLambertMaterial({ color: 0x3d5a3c })); farGreen.rotation.x = -Math.PI / 2; farGreen.position.set(0, 0.0, -1490); g.add(farGreen);
  return g;
}
