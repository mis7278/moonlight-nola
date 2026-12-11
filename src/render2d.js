// 2D 도트 도시 그리기: 지도 데이터(zones.js)를 위에서 내려다본 픽셀 그림으로.
//  1미터 = 8픽셀. 남쪽을 보는 건물은 정면(3/4 시점)이 보이고, 나머지는 지붕과 얇은 벽면.
//  화면에 보이는 부분만 256px 조각으로 그려 두고 재사용해요 (폰 메모리 절약).
import { ZONES, AVENUES, layout } from './zones.js';
import { rng, pick } from './rand.js';

export const PPM = 8, CH = 256;
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
function mix(c, k) { const r = Math.min(255, Math.round(((c >> 16) & 255) * k)), g = Math.min(255, Math.round(((c >> 8) & 255) * k)), b = Math.min(255, Math.round((c & 255) * k)); return `rgb(${r},${g},${b})`; }
const P = { asphalt: '#4a4550', asphalt2: '#524c58', walk: '#b8a48e', walk2: '#a8937e', brick: '#9c6a58', brick2: '#8a5a4a', curb: '#cfc2b0', grass: '#5f8f45', grass2: '#6fa050', grass3: '#4f7d3a',
  path: '#d6c49e', iron: '#1d1a22', water: '#3d6a7e', water2: '#4f7f92', glassD: '#2b3446', glass: '#3e4f66', wood: '#4a3226', outline: '#241a2c', roof: ['#8d7b6d', '#97887a', '#7f7068', '#a08f7c'], slate: '#4c5566' };
const OVER_DY = 0; // 위층 그림 오프셋

// ---------- 그릴 것 목록 만들기 (한 번만) ----------
let ITEMS = null;
function items() {
  if (ITEMS) return ITEMS;
  const out = { ground: [], build: [], over: [], lights: [], texts: [] };
  for (const id of Object.keys(ZONES)) {
    const Z = ZONES[id], L = layout(id), [x0, x1, z0, z1] = Z.b;
    out.ground.push({ k: 'zone', id, b: [x0, z0, x1, z1] });
    for (const b of L.blocks) out.ground.push({ k: 'block', b: [b.x0, b.z0, b.x1, b.z1], kind: b.kind, zid: id, blk: b });
    for (const B of L.buildings) out.build.push({ k: 'bld', B, zid: id, b: [B.x0, B.z0 - 16, B.x1, B.z1 + 4] });
    for (const lm of L.landmarks) {
      if (lm.type === 'cathedral') { const blk = L.blocks.find((b) => b.kind === 'cathedral'); out.build.push({ k: 'cathedral', blk, b: [blk.x0, blk.z0 - 16, blk.x1, blk.z1] }); }
      if (lm.type === 'square') out.over.push({ k: 'statue', x: 50, z: 72, b: [44, 62, 56, 76] });
      if (lm.type === 'gazebo') out.over.push({ k: 'gazebo', x: lm.x, z: lm.z, b: [lm.x - 5, lm.z - 7, lm.x + 5, lm.z + 5] });
      if (lm.type === 'steamboat') out.build.push({ k: 'steamboat', x: lm.x, z: lm.z, b: [lm.x - 32, lm.z - 26, lm.x + 40, lm.z + 8] });
      if (lm.type === 'ship') out.build.push({ k: 'ship', x: lm.x, z: lm.z, b: [lm.x - 46, lm.z - 16, lm.x + 46, lm.z + 10] });
      if (lm.type === 'bridge') out.over.push({ k: 'bridge', x: lm.x, z: lm.z, b: [lm.x - 400, lm.z - 14, lm.x + 400, lm.z + 12] });
    }
    for (const t of L.trees) { out.ground.push({ k: 'trunk', t, b: [t.x - 1, t.z - 1, t.x + 1, t.z + 1] }); out.over.push({ k: 'tree', t, b: [t.x - 5, t.z - 9, t.x + 5, t.z + 2] }); }
    for (const [x, z] of L.lamps) { out.over.push({ k: 'lamp', x, z, b: [x - 1, z - 4, x + 1, z + 1] }); out.lights.push({ x, z: z - 2.6, r: 7, c: 'rgba(255,200,120,' }); }
    for (const [x, z, t] of L.signs || []) out.texts.push({ k: 'street', x: x + 6.2, z: z + 6.2, t });
    for (const B of L.buildings) {
      if (B.sign) out.texts.push({ k: 'shop', B, t: B.sign });
      if (B.neon) { const c = pick(rng(B.neon + B.x0), ['#ff5fa2', '#5fd4ff', '#ffd35a', '#7dff9a', '#c68bff']); const pos = signPos(B); out.texts.push({ k: 'neon', B, t: B.neon, c, x: pos[0], z: pos[1] }); out.lights.push({ x: pos[0], z: pos[1], r: 6, c: hexA(c) }); }
    }
  }
  // 경계 대로 (가운데 녹지 + 나무/철길/야자수)
  for (const A of AVENUES) {
    const a0 = A.axis === 'x' ? A.from : A.from, a1 = A.to;
    const rect = A.axis === 'x' ? [A.at - 3.5, a0, A.at + 3.5, a1] : [a0, A.at - (A.median === 'rail' ? 5 : 3.5), a1, A.at + (A.median === 'rail' ? 5 : 3.5)];
    out.ground.push({ k: 'median', A, b: rect });
    const r = rng(A.id);
    if (A.median === 'oak') for (let t = a0 + 8; t < a1 - 4; t += 16) { const tr = { x: A.at + (r() - 0.5), z: t, s: 1.25, kind: 'oak' }; out.ground.push({ k: 'trunk', t: tr, b: [tr.x - 1, t - 1, tr.x + 1, t + 1] }); out.over.push({ k: 'tree', t: tr, b: [tr.x - 6, t - 10, tr.x + 6, t + 2] }); }
    if (A.median === 'palm') for (let t = a0 + 6; t < a1; t += 18) { const tr = { x: A.at - 2.5, z: t, s: 1.1, kind: 'palm' }; out.ground.push({ k: 'trunk', t: tr, b: [tr.x - 1, t - 1, tr.x + 1, t + 1] }); out.over.push({ k: 'tree', t: tr, b: [tr.x - 6, t - 12, tr.x + 6, t + 2] }); }
    if (A.median === 'grass') for (let t = a0 + 10; t < a1; t += 22) { const tr = { x: t, z: A.at, s: 1, kind: 'oak' }; out.ground.push({ k: 'trunk', t: tr, b: [t - 1, tr.z - 1, t + 1, tr.z + 1] }); out.over.push({ k: 'tree', t: tr, b: [t - 6, tr.z - 10, t + 6, tr.z + 2] }); }
  }
  // 잠긴 경계의 장벽
  out.build.push({ k: 'train', b: [-480, 132, 470, 144] });
  out.build.push({ k: 'fence', b: [-161, -160, -159, 140] });
  out.build.push({ k: 'barricade', b: [-160, -161, 460, -159] });
  out.build.sort((a, b) => a.b[3] - b.b[3]);
  ITEMS = out; return out;
}
const hexA = (c) => { const n = parseInt(c.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},`; };
function signPos(B) { const f = B.front, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2;
  return f === 's' ? [cx, B.z1 - 4.2] : f === 'n' ? [cx, B.z0 + 0.6] : f === 'e' ? [B.x1 + 2.2, cz] : [B.x0 - 2.2, cz]; }
export const lightsList = () => items().lights;
export const textsList = () => items().texts;

// ---------- 도트 그리기 도구 ----------
let g = null;
const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const px = (m) => Math.round(m * PPM);
function noiseFill(x, y, w, h, base, alt, dens, seed) { R(x, y, w, h, base); const r = rng(seed); const n = Math.floor((w * h) * dens / 6); g.fillStyle = alt; for (let i = 0; i < n; i++) g.fillRect(Math.round(x + r() * w), Math.round(y + r() * h), 1 + (r() < 0.3 ? 1 : 0), 1); }

// ---------- 바닥 ----------
function drawZone(it) {
  const [x0, z0, x1, z1] = it.b.map(px), id = it.id;
  if (id === 'river') { // 강둑 + 강물
    noiseFill(x0, z0, x1 - x0, px(176) - z0, P.grass, P.grass2, 0.25, 'lev'); R(x0, px(140) + 40, x1 - x0, 4, P.grass3);
    noiseFill(x0, px(176), x1 - x0, z1 - px(176), P.water, P.water2, 0.15, 'riv');
    const r = rng('wave'); g.fillStyle = '#8fb4c2'; for (let i = 0; i < (x1 - x0) * (z1 - px(176)) / 900; i++) { const x = x0 + r() * (x1 - x0), y = px(176) + r() * (z1 - px(176)); g.fillRect(Math.round(x), Math.round(y), 4 + Math.round(r() * 5), 1); }
    R(x0, px(176), x1 - x0, 3, '#c9b48a');
    return;
  }
  if (id === 'bayou') { noiseFill(x0, z0, x1 - x0, z1 - z0, '#4d6e4a', '#557a50', 0.3, 'bay'); const r = rng('pond'); for (let i = 0; i < 40; i++) { const cx = x0 + r() * (x1 - x0), cy = z0 + r() * (px(-200) - z0); g.fillStyle = '#3b5d5a'; g.beginPath(); g.ellipse(Math.round(cx), Math.round(cy), 20 + r() * 50, 10 + r() * 25, 0, 0, 7); g.fill(); } return; }
  noiseFill(x0, z0, x1 - x0, z1 - z0, P.asphalt, P.asphalt2, 0.35, 'asp' + id);
}
function drawBlock(it) {
  const [x0, z0, x1, z1] = it.b.map(px), w = x1 - x0, h = z1 - z0, zid = it.zid;
  if (it.kind === 'park') {
    R(x0, z0, w, h, P.curb); noiseFill(x0 + 2, z0 + 2, w - 4, h - 4, P.grass, P.grass2, 0.5, 'pk' + x0);
    const cx = Math.round((x0 + x1) / 2), cz = Math.round((z0 + z1) / 2);
    R(cx - 12, z0 + 6, 24, h - 12, P.path); R(x0 + 6, cz - 12, w - 12, 24, P.path);
    g.fillStyle = P.path; g.beginPath(); g.arc(cx, cz, 60, 0, 7); g.fill(); g.fillStyle = '#e4d6b4'; g.beginPath(); g.arc(cx, cz, 50, 0, 7); g.fill();
    // 쇠 울타리 (가운데 문은 비움)
    g.fillStyle = P.iron;
    for (let x = x0 + 6; x < x1 - 6; x += 3) { if (Math.abs(x - cx) < 20) continue; g.fillRect(x, z0 + 6, 1, 5); g.fillRect(x, z1 - 11, 1, 5); }
    g.fillRect(x0 + 6, z0 + 6, cx - 20 - x0 - 6, 1); g.fillRect(cx + 20, z0 + 6, x1 - 6 - cx - 20, 1); g.fillRect(x0 + 6, z1 - 11, cx - 20 - x0 - 6, 1); g.fillRect(cx + 20, z1 - 11, x1 - 6 - cx - 20, 1);
    for (let y = z0 + 6; y < z1 - 6; y += 3) { if (Math.abs(y - cz) < 20) continue; g.fillRect(x0 + 6, y, 1, 3); g.fillRect(x1 - 7, y, 1, 3); }
    // 벤치
    for (const [bx, bz] of [[cx - 80, cz - 24], [cx + 64, cz + 18], [cx - 24, cz + 70], [cx + 8, cz - 80]]) { R(bx, bz, 16, 5, '#7a5236'); R(bx, bz + 5, 16, 2, '#4a3226'); }
    // 꽃밭
    const r = rng('fl' + x0); for (let i = 0; i < 30; i++) { const fx = x0 + 14 + r() * (w - 28), fy = z0 + 14 + r() * (h - 28); if (Math.abs(fx - cx) < 16 || Math.abs(fy - cz) < 16 || Math.hypot(fx - cx, fy - cz) < 64) continue; g.fillStyle = pick(r, ['#ff8fb0', '#ffd35a', '#ffffff', '#c98bff']); g.fillRect(Math.round(fx), Math.round(fy), 2, 2); }
    return;
  }
  // 인도: 프렌치 쿼터는 붉은 벽돌, 다른 곳은 콘크리트
  const brick = zid === 'fq';
  R(x0, z0, w, h, P.curb);
  if (brick) { R(x0 + 2, z0 + 2, w - 4, h - 4, P.brick); g.fillStyle = P.brick2; for (let y = z0 + 2; y < z1 - 2; y += 3) { g.fillRect(x0 + 2, y, w - 4, 1); for (let x = x0 + 2 + ((y / 3) % 2 ? 0 : 3); x < x1 - 2; x += 6) g.fillRect(x, y, 1, 3); } }
  else noiseFill(x0 + 2, z0 + 2, w - 4, h - 4, P.walk, P.walk2, 0.3, 'sw' + x0 + z0);
  // 블록 안쪽 마당 (건물 사이 빈 곳)
  const ins = px(2.4) + px(13);
  if (w > ins * 2 + 8 && h > ins * 2 + 8) noiseFill(x0 + ins, z0 + ins, w - ins * 2, h - ins * 2, '#6c7d4c', '#5d6d40', 0.4, 'yd' + x0 + z0);
}
function drawMedian(it) {
  const A = it.A, [x0, z0, x1, z1] = it.b.map(px), w = x1 - x0, h = z1 - z0;
  if (A.median === 'rail') { noiseFill(x0, z0, w, h, '#8a7d6c', '#7a6e60', 0.4, 'rl'); g.fillStyle = '#4a3b30'; for (let x = x0; x < x1; x += 6) g.fillRect(x, z0 + 8, 3, h - 16); g.fillStyle = '#9a96a6'; for (const o of [12, 26, 44, 58]) g.fillRect(x0, z0 + o, w, 2); return; }
  if (A.median === 'palm') { noiseFill(x0, z0, w, h, '#9b9384', '#8b8374', 0.3, 'cn'); g.fillStyle = '#6a6670'; for (const o of [10, 25, 33, 48]) g.fillRect(x0 + o, z0, 2, h); g.fillStyle = '#4a3b30'; for (let y = z0; y < z1; y += 7) g.fillRect(x0 + 8, y, 44, 2); return; }
  R(x0, z0, w, h, P.curb); noiseFill(x0 + 2, z0 + 2, w - 4, h - 4, P.grass, P.grass2, 0.5, 'md' + A.id);
}
function drawTrunk(it) { const t = it.t, x = px(t.x), y = px(t.z); R(x - 2, y - 2, 4, 4, '#3a2a20'); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, y + 1, 14 * t.s, 5 * t.s, 0, 0, 7); g.fill(); }

// ---------- 건물 ----------
const FL = (B) => (B.style === 'tower' ? Math.min(14, B.floors) : B.floors);
const facadeH = (B) => (B.style === 'tower' ? 30 + FL(B) * 10 : B.style === 'mar' ? 30 : B.style === 'shed' ? 26 : 8 + FL(B) * 13);
function drawBuilding(it) {
  const B = it.B, x0 = px(B.x0), x1 = px(B.x1), z0 = px(B.z0), z1 = px(B.z1), w = x1 - x0, r = rng('b' + B.x0 + ',' + B.z0);
  const wall = B.col, front = B.front || 's';
  if (B.style === 'tower') { const H = facadeH(B); roofFlat(x0, z0 - H, w, z1 - z0, mix(wall, 0.75), r); facadeTower(B, x0, z1 - H, w, H, r); return; }
  if (front === 's') {
    const H = facadeH(B);
    if (B.roof === 'gable') roofGable(x0, z0, w, z1 - z0 - H, r, true); else roofFlat(x0, z0, w, z1 - z0 - H, pick(r, P.roof), r);
    if (B.style === 'mar') facadeShotgun(B, x0, z1 - H, w, H, r);
    else if (B.style === 'club') facadeClub(B, x0, z1 - H, w, H, r);
    else if (B.style === 'shed') { R(x0, z1 - H, w, H, '#8d8a83'); for (let x = x0 + 4; x < x1 - 20; x += 30) R(x, z1 - 18, 20, 18, '#5a5650'); }
    else facadeFQ(B, x0, z1 - H, w, H, r);
    return;
  }
  // 정면이 안 보이는 건물: 지붕 + 길 쪽 얇은 벽
  if (B.roof === 'gable') roofGable(x0, z0, w, z1 - z0 - 6, r, front === 'n'); else roofFlat(x0, z0, w, z1 - z0 - 6, pick(r, P.roof), r);
  R(x0, z1 - 6, w, 6, mix(wall, 0.72)); R(x0, z1 - 6, w, 1, mix(wall, 0.9));
  if (front === 'e' || front === 'w') { const sw = B.style === 'club' ? 14 : 9; stripSide(B, front === 'e' ? x1 - sw : x0, z0, sw, z1 - z0 - 6, r); }
  if (front === 'n') { R(x0, z0, w, 5, mix(wall, 0.85)); for (let x = x0 + 6; x < x1 - 6; x += 14) R(x, z0 + 1, 5, 3, P.glassD); }
}
function roofFlat(x, y, w, h, c, r) {
  if (h <= 0) return; R(x, y, w, h, c); R(x, y, w, 2, 'rgba(255,255,255,.18)'); R(x, y + h - 1, w, 1, 'rgba(0,0,0,.25)'); R(x, y, 1, h, 'rgba(255,255,255,.12)'); R(x + w - 1, y, 1, h, 'rgba(0,0,0,.2)');
  g.fillStyle = 'rgba(0,0,0,.08)'; for (let yy = y + 4; yy < y + h - 2; yy += 5) g.fillRect(x + 2, yy, w - 4, 1);
  if (w > 30 && h > 20 && r() < 0.7) { const ax = x + 6 + r() * (w - 20), ay = y + 5 + r() * (h - 16); R(ax, ay, 9, 7, '#c9c6c0'); R(ax, ay + 7, 9, 2, '#8a8780'); R(ax + 2, ay + 2, 5, 3, '#9a978f'); }
  if (w > 24 && r() < 0.5) { const cx = x + 3 + r() * (w - 10); R(cx, y + 2, 5, 8, '#8a4a3a'); R(cx, y + 2, 5, 2, '#5a3028'); }
}
function roofGable(x, y, w, h, r, ridgeNS) {
  if (h <= 0) return; const c = pick(r, ['#5a4a5e', '#4f5f6e', '#6a4a3a', '#5e5a50']);
  R(x, y, w, h, c); g.fillStyle = 'rgba(0,0,0,.18)'; for (let yy = y + 2; yy < y + h; yy += 3) g.fillRect(x, yy, w, 1);
  if (ridgeNS) { R(x + Math.floor(w / 2) - 1, y, 2, h, 'rgba(255,255,255,.25)'); R(x, y, Math.floor(w / 2), h, 'rgba(255,255,255,.07)'); } else R(x, y + Math.floor(h / 2), w, 2, 'rgba(255,255,255,.25)');
  R(x, y + h - 1, w, 1, 'rgba(0,0,0,.35)');
}
function shutterWin(x, y, ww, hh, shut, lit) {
  R(x - 3, y, 3, hh, shut); R(x + ww, y, 3, hh, shut); g.fillStyle = 'rgba(0,0,0,.25)'; for (let yy = y + 1; yy < y + hh; yy += 2) { g.fillRect(x - 3, yy, 3, 1); g.fillRect(x + ww, yy, 3, 1); }
  R(x, y, ww, hh, lit ? '#f2c46a' : P.glassD); R(x + Math.floor(ww / 2), y, 1, hh, lit ? '#c8903e' : P.glass); R(x, y - 1, ww, 1, '#e8e0d0');
}
function facadeFQ(B, x, y, w, H, r) {
  const wall = B.col; R(x, y, w, H, hex(wall));
  g.fillStyle = mix(wall, 0.93); for (let i = 0; i < w * H / 40; i++) g.fillRect(Math.round(x + r() * w), Math.round(y + r() * H), 2, 1);
  const shut = pick(r, ['#2f6a4a', '#2f5a6a', '#6a2f3a', '#3a4a2f', '#2f6a4a']), n = Math.max(1, Math.round(w / 25.6)), bw = w / n, f = FL(B);
  // 코니스(맨 위 장식)
  R(x, y, w, 3, mix(wall, 1.12)); R(x, y + 3, w, 1, mix(wall, 0.7));
  for (let k = 0; k < f; k++) {
    const fy = k === 0 ? y + H - 16 : y + 5 + (f - 1 - k) * 13; // 아래층이 k=0
    for (let i = 0; i < n; i++) {
      const cx = Math.round(x + bw * (i + 0.5));
      if (k === 0) { const door = B.special === 'shop' || i % 2 === 0, lit = B.special === 'shop' || B.neon || r() < 0.35;
        R(cx - 5, fy + 2, 10, 14, '#3a2a26'); R(cx - 4, fy + 3, 8, 13, door ? (lit ? '#f0b85a' : P.wood) : P.glassD); g.fillStyle = mix(wall, 1.1); g.fillRect(cx - 5, fy + 1, 10, 1); g.fillRect(cx - 4, fy, 8, 1);
        if (door && !lit) { R(cx, fy + 3, 1, 13, '#2a1c16'); R(cx - 3, fy + 9, 1, 1, '#d8b45a'); } }
      else shutterWin(cx - 3, fy + 1, 6, 10, shut, r() < 0.3);
    }
    if (k >= 1 && B.bal) { // 쇠 레이스 발코니
      const ry = fy + 8; R(x - 1, ry + 4, w + 2, 2, '#3a3440'); g.fillStyle = P.iron; g.fillRect(x - 1, ry - 1, w + 2, 1);
      for (let xx = x; xx < x + w; xx += 2) { g.fillRect(xx, ry, 1, 4); if ((xx / 2) % 2 === 0) g.fillRect(xx, ry + 1, 2, 1); }
      for (let i = 0; i < w / 6; i++) if (r() < 0.45) { g.fillStyle = pick(r, ['#ff6f91', '#ffd35a', '#e84a5f', '#5fbf5a']); g.fillRect(Math.round(x + r() * w), ry - 2, 2, 2); g.fillStyle = '#3f8f3a'; g.fillRect(Math.round(x + r() * w), ry + 4, 1, 2 + Math.round(r() * 3)); g.fillStyle = P.iron; }
    }
  }
  R(x, y + H - 1, w, 1, 'rgba(0,0,0,.3)');
}
function facadeShotgun(B, x, y, w, H, r) {
  const wall = B.col; R(x, y + 8, w, H - 8, hex(wall));
  // 박공(삼각 지붕 앞면)
  g.fillStyle = mix(wall, 0.85); g.beginPath(); g.moveTo(x, y + 8); g.lineTo(x + w / 2, y - 4); g.lineTo(x + w, y + 8); g.fill(); g.fillStyle = '#f4f1ea'; g.fillRect(x, y + 8, w, 2);
  R(x + w / 2 - 3, y + 1, 6, 4, '#f4f1ea');
  const shut = pick(r, ['#2f5a6a', '#ffffff', '#6a2f3a', '#2f6a4a']), n = Math.max(2, Math.round(w / 14));
  for (let i = 0; i < n; i++) { const cx = Math.round(x + (w / n) * (i + 0.5)); if (i === n - 1) { R(cx - 4, y + 13, 8, 15, P.wood); R(cx - 3, y + 14, 6, 5, P.glass); } else shutterWin(cx - 3, y + 13, 6, 13, shut, r() < 0.4); }
  R(x, y + H - 3, w, 3, '#e8e0d0'); g.fillStyle = '#f4f1ea'; for (let xx = x + 1; xx < x + w; xx += Math.max(8, Math.floor(w / 4))) g.fillRect(xx, y + 10, 2, H - 12);
}
function facadeClub(B, x, y, w, H, r) {
  const wall = B.col; R(x, y, w, H, hex(wall)); R(x, y, w, 3, mix(wall, 1.15));
  const f = FL(B); if (f >= 2) for (let i = 0; i < Math.round(w / 20); i++) shutterWin(Math.round(x + 8 + i * 20), y + 6, 6, 9, '#2a2a33', r() < 0.5);
  R(x + 4, y + H - 18, w - 8, 16, '#f2c46a'); g.fillStyle = '#c8903e'; for (let xx = x + 12; xx < x + w - 6; xx += 12) g.fillRect(xx, y + H - 18, 1, 16);
  R(x + 2, y + H - 21, w - 4, 3, B.neon ? '#2a2030' : mix(wall, 0.7));
}
function facadeTower(B, x, y, w, H, r) {
  R(x, y, w, H, hex(B.col)); g.fillStyle = mix(B.col, 0.6);
  for (let yy = y + 6; yy < y + H - 4; yy += 8) for (let xx = x + 3; xx < x + w - 4; xx += 7) g.fillRect(xx, yy, 4, 5);
  g.fillStyle = 'rgba(255,220,140,.9)'; for (let i = 0; i < w * H / 300; i++) g.fillRect(Math.round(x + 3 + Math.floor(r() * (w - 8) / 7) * 7), Math.round(y + 6 + Math.floor(r() * (H - 12) / 8) * 8), 4, 5);
}
function stripSide(B, x, y, w, h, r) { // 옆으로 난 길 쪽 벽면 (살짝 비스듬히 보이는 것처럼)
  const wall = B.col, e = B.front === 'e'; R(x, y, w, h, mix(wall, 0.95)); R(e ? x : x + w - 1, y, 1, h, mix(wall, 0.7));
  const club = B.style === 'club';
  for (let yy = y + 4; yy < y + h - 8; yy += club ? 16 : 13) {
    if (club) { R(x + 2, yy, w - 4, 12, r() < 0.8 ? '#f2c46a' : P.glassD); R(x + 2, yy + 6, w - 4, 1, '#c8903e'); }
    else { R(x + 2, yy, w - 4, 9, r() < 0.25 ? '#f2c46a' : P.glassD); R(e ? x + w - 2 : x, yy, 2, 9, '#2f6a4a'); }
    R(x + 1, yy - 1, w - 2, 1, '#e8e0d0');
  }
  if (club) { const aw = pick(r, ['#c23b4f', '#2f7a6a', '#3a4fa0', '#d88a2a']); for (let yy = y + 2; yy < y + h - 4; yy += 4) R(e ? x + w : x - 4, yy, 4, 2, aw); }
  if (B.bal || B.gallery) { g.fillStyle = P.iron; for (let yy = y + 1; yy < y + h; yy += 2) g.fillRect(e ? x + w : x - 2, yy, 2, 1); }
}
function drawCathedral(it) {
  const b = it.blk, x0 = px(b.x0 + 2.4), x1 = px(b.x1 - 2.4), z0 = px(b.z0 + 2.4), z1 = px(b.z1 - 2.4), w = x1 - x0, H = 120;
  R(x0, z0, w, z1 - z0 - H, P.slate); g.fillStyle = 'rgba(255,255,255,.08)'; for (let y = z0; y < z1 - H; y += 4) g.fillRect(x0, y, w, 1);
  const y = z1 - H; R(x0 + 30, y, w - 60, H, '#efe8dc'); R(x0 + 30, y, w - 60, 2, '#ffffff');
  for (const [cx, tw, th] of [[x0 + 60, 40, 60], [x0 + w / 2, 56, 110], [x1 - 60, 40, 60]]) {
    R(cx - tw / 2, y - th * 0.35, tw, H + th * 0.35, '#f6f1e8'); R(cx - tw / 2, y - th * 0.35, 2, H + th * 0.35, '#ffffff'); R(cx + tw / 2 - 2, y - th * 0.35, 2, H + th * 0.35, '#d8d0c2');
    g.fillStyle = '#2a2d36'; g.beginPath(); g.moveTo(cx - tw / 2 - 2, y - th * 0.35); g.lineTo(cx, y - th * 0.35 - th); g.lineTo(cx + tw / 2 + 2, y - th * 0.35); g.fill();
    R(cx - 1, y - th * 0.35 - th - 8, 2, 9, '#d8b45a'); R(cx - 4, y - th * 0.35 - th - 5, 8, 2, '#d8b45a');
    R(cx - 7, y + H - 34, 14, 34, '#4a3226'); g.fillStyle = '#4a3226'; g.beginPath(); g.arc(cx, y + H - 34, 7, Math.PI, 0); g.fill();
    for (const yy of [y + 14, y + 44]) { R(cx - 5, yy, 10, 16, P.glassD); g.fillStyle = P.glassD; g.beginPath(); g.arc(cx, yy, 5, Math.PI, 0); g.fill(); }
  }
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x0 + w / 2, y - 10, 9, 0, 7); g.fill(); g.fillStyle = '#222'; g.fillRect(x0 + w / 2, y - 16, 1, 7); g.fillRect(x0 + w / 2, y - 10, 5, 1);
}
function drawTrain() {
  const cols = [0x8b3a2f, 0x3f5d7a, 0x6b6b3a, 0x7a4f2a, 0x4a4a52], z = 140;
  for (let t = -475, i = 0; t < 470; t += 15.5, i++) { const c = cols[i % cols.length], x = px(t), y = px(z - 1.6) - 18;
    R(x, y, px(14.5), 14, mix(c, 1.15)); R(x, y + 14, px(14.5), 22, hex(c)); R(x + 40, y + 16, 34, 18, mix(c, 0.75)); R(x, y + 36, px(14.5), 4, '#222026');
    g.fillStyle = 'rgba(255,255,255,.25)'; for (let k = x + 4; k < x + px(14.5) - 4; k += 8) g.fillRect(k, y + 18, 1, 16); }
}
function drawFence() { const x = px(-160); for (let y = px(-158); y < px(140); y += 16) { R(x - 2, y, 4, 15, Math.floor(y / 16) % 2 ? '#ff7a2a' : '#f4f1ea'); R(x - 2, y + 15, 4, 1, '#222'); } for (let y = px(-150); y < px(140); y += 64) { R(x - 6, y, 12, 8, '#ffcf3a'); R(x - 5, y + 2, 10, 1, '#222'); } }
function drawBarricade() { const y = px(-160); for (let x = px(-158); x < px(460); x += 20) { R(x, y - 8, 18, 4, '#2f5fbf'); R(x, y - 6, 18, 1, '#ffffff'); R(x + 1, y - 4, 2, 6, '#2f5fbf'); R(x + 15, y - 4, 2, 6, '#2f5fbf'); } }
function drawSteamboat(it) { const x = px(it.x), y = px(it.z); R(x - 240, y - 20, 480, 40, '#f4f1ea'); R(x - 240, y + 20, 480, 6, '#c23b2f'); R(x - 190, y - 52, 370, 32, '#ffffff'); R(x - 120, y - 80, 220, 28, '#f4f1ea');
  for (let k = x - 180; k < x + 170; k += 14) R(k, y - 46, 8, 12, '#2b3446'); R(x + 240, y - 30, 60, 56, '#c23b2f'); for (const o of [-40, 20]) { R(x + o - 6, y - 170, 12, 90, '#1d1a22'); R(x + o - 10, y - 176, 20, 8, '#d8b45a'); } }
function drawShip(it) { const x = px(it.x), y = px(it.z); R(x - 360, y - 30, 720, 60, '#3d4f6a'); R(x - 360, y + 26, 720, 6, '#a83a2a'); R(x + 160, y - 120, 140, 90, '#f4f1ea'); for (let k = -300; k < 120; k += 70) R(x + k, y - 70, 60, 40, pick(rng(k), ['#c0623a', '#3f7a5a', '#3f5d9a', '#c0a03a'])); }

// ---------- 위층 (사람보다 위에 그리는 것) ----------
function drawTree(it) {
  const t = it.t, x = px(t.x), y = px(t.z), s = t.s, r = rng('t' + t.x + t.z);
  if (t.kind === 'palm') { R(x - 1, y - 40 * s, 3, 40 * s, '#7a5a3a'); g.fillStyle = '#3f7f35'; for (let a = 0; a < 7; a++) { const an = (a / 7) * Math.PI * 2 + 0.3; g.beginPath(); g.ellipse(x + Math.cos(an) * 11 * s, y - 42 * s + Math.sin(an) * 6 * s, 12 * s, 3 * s, an, 0, 7); g.fill(); } g.fillStyle = '#5fa04a'; g.beginPath(); g.arc(x, y - 42 * s, 4, 0, 7); g.fill(); return; }
  if (t.kind === 'cypress') { g.fillStyle = '#2f5a35'; g.beginPath(); g.moveTo(x - 12 * s, y - 4); g.lineTo(x, y - 90 * s); g.lineTo(x + 12 * s, y - 4); g.fill(); g.fillStyle = 'rgba(160,170,150,.5)'; for (let i = 0; i < 6; i++) g.fillRect(Math.round(x - 6 + r() * 12), Math.round(y - 20 - r() * 50 * s), 1, 6); return; }
  R(x - 2, y - 18 * s, 4, 18 * s, '#4a3426');
  const cy = y - 30 * s, rr = 22 * s;
  g.fillStyle = P.outline; for (const [ox, oy, k] of [[0, 0, 1], [-14, 4, 0.7], [14, 4, 0.7], [-8, -10, 0.7], [9, -9, 0.7]]) { g.beginPath(); g.arc(x + ox * s, cy + oy * s, rr * k + 1.5, 0, 7); g.fill(); }
  for (const [ox, oy, k, c] of [[0, 0, 1, '#3f6f32'], [-14, 4, 0.7, '#3a6830'], [14, 4, 0.7, '#3a6830'], [-8, -10, 0.7, '#4f8a3c'], [9, -9, 0.7, '#4f8a3c']]) { g.fillStyle = c; g.beginPath(); g.arc(x + ox * s, cy + oy * s, rr * k, 0, 7); g.fill(); }
  g.fillStyle = '#6aa64a'; for (let i = 0; i < 14; i++) g.fillRect(Math.round(x - rr * 0.8 + r() * rr * 1.4), Math.round(cy - rr * 0.9 + r() * rr), 2, 2);
  g.fillStyle = 'rgba(200,210,190,.55)'; for (let i = 0; i < 5; i++) g.fillRect(Math.round(x - rr + r() * rr * 2), Math.round(cy + r() * rr * 0.6), 1, 4 + Math.round(r() * 5)); // 스페인 이끼
}
function drawLamp(it) { const x = px(it.x), y = px(it.z); R(x - 1, y - 24, 2, 24, P.iron); R(x - 2, y - 2, 4, 2, P.iron); R(x - 4, y - 30, 8, 7, P.iron); R(x - 3, y - 29, 6, 5, '#ffd98a'); R(x - 2, y - 32, 4, 2, P.iron); }
function drawStatue(it) { const x = px(it.x), y = px(it.z); R(x - 14, y - 10, 28, 14, '#d8d2c6'); R(x - 14, y + 4, 28, 3, '#a8a296'); R(x - 10, y - 34, 20, 24, '#2f4a3f'); R(x - 12, y - 30, 6, 10, '#2f4a3f'); R(x + 4, y - 44, 6, 14, '#2f4a3f'); R(x + 5, y - 50, 5, 6, '#2f4a3f'); R(x - 9, y - 32, 2, 8, '#4a6a5f'); }
function drawGazebo(it) { const x = px(it.x), y = px(it.z); R(x - 26, y - 4, 52, 6, '#f4f1ea'); for (const o of [-22, -8, 8, 22]) R(x + o - 1, y - 30, 3, 28, '#f4f1ea'); g.fillStyle = '#4a6f8f'; g.beginPath(); g.moveTo(x - 32, y - 28); g.lineTo(x, y - 52); g.lineTo(x + 32, y - 28); g.fill(); R(x - 32, y - 30, 64, 3, '#f4f1ea'); }
function drawBridge(it) { const x = px(it.x), y = px(it.z); R(x - 3040, y - 60, 6080, 30, '#4f6a5a'); R(x - 3040, y - 30, 6080, 6, '#3a4f44'); for (const o of [-960, 960]) { R(x + o - 20, y - 400, 40, 380, '#4f6a5a'); } }
function drawGallery(B) { // 프렌치 쿼터 갤러리: 인도 위로 튀어나온 2층 베란다 (사람 위로 지나감)
  const x0 = px(B.x0), x1 = px(B.x1), z1 = px(B.z1), H = facadeH(B), y = z1 - H + (FL(B) - 2) * 13 + 5 + 13 + 8; void y;
  const top = z1 - 22, out = 14; R(x0, top - 2, x1 - x0, out, '#5a4f5e'); g.fillStyle = P.iron; g.fillRect(x0, top + out - 2, x1 - x0, 1);
  for (let xx = x0; xx < x1; xx += 2) { g.fillRect(xx, top + out - 1, 1, 5); } g.fillRect(x0, top + out + 4, x1 - x0, 1);
  const n = Math.max(1, Math.round((x1 - x0) / 25.6)); for (let i = 0; i <= n; i++) R(Math.round(x0 + ((x1 - x0) / n) * i) - 1, top + out + 4, 2, 22, P.iron);
}

// ---------- 조각 그리기 ----------
const cache = new Map();
const hit = (b, X0, Z0, X1, Z1) => b[2] >= X0 && b[0] <= X1 && b[3] >= Z0 && b[1] <= Z1;
function makeChunk(layer, cx, cy) {
  const cv = document.createElement('canvas'); cv.width = CH; cv.height = CH; g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  g.translate(-cx * CH, -cy * CH);
  const X0 = (cx * CH) / PPM - 2, Z0 = (cy * CH) / PPM - 2, X1 = ((cx + 1) * CH) / PPM + 2, Z1 = ((cy + 1) * CH) / PPM + 2; const I = items();
  if (layer === 0) {
    g.fillStyle = '#3d5a3c'; g.fillRect(cx * CH, cy * CH, CH, CH);
    for (const it of I.ground) if (hit(it.b, X0, Z0, X1, Z1)) ({ zone: drawZone, block: drawBlock, median: drawMedian, trunk: drawTrunk })[it.k](it);
    for (const it of I.build) if (hit(it.b, X0, Z0, X1, Z1 + 20)) ({ bld: drawBuilding, cathedral: drawCathedral, train: drawTrain, fence: drawFence, barricade: drawBarricade, steamboat: drawSteamboat, ship: drawShip })[it.k](it);
  } else {
    for (const it of I.build) if (it.k === 'bld' && it.B.gallery && it.B.front === 's' && hit(it.b, X0, Z0, X1, Z1 + 6)) drawGallery(it.B);
    for (const it of I.over) if (hit(it.b, X0 - 6, Z0, X1 + 6, Z1 + 14)) ({ tree: drawTree, lamp: drawLamp, statue: drawStatue, gazebo: drawGazebo, bridge: drawBridge })[it.k](it);
  }
  g = null; return cv;
}
export function chunk(layer, cx, cy) {
  const key = layer + ':' + cx + ',' + cy; let c = cache.get(key);
  if (!c) { c = makeChunk(layer, cx, cy); cache.set(key, c); if (cache.size > 120) cache.delete(cache.keys().next().value); }
  else { cache.delete(key); cache.set(key, c); }
  return c;
}
// 이 위치의 그림이 비어 있는지(위층은 투명한 곳이 대부분)
export function precache(layer, cx, cy) { chunk(layer, cx, cy); }
