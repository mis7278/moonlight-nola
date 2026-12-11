// 도시(구역) 배치 데이터. 실제 뉴올리언스 지도를 바탕으로 단순화했어요. (1 = 1미터, 북쪽 = -z, 강 = +z)
//  프렌치 쿼터를 가운데 두고 동쪽 마리니, 서쪽 다운타운(커낼 스트리트), 남쪽 미시시피 강변, 북쪽 바이유.
//  경계는 실제로도 넓은 대로·강둑이에요: 에스플러네이드 대로, 커낼 스트리트, 강둑 철길, 램파트 거리.
import { rng, pick } from './util.js';

export const ZONES = {
  fq:    { id: 'fq', name: 'French Quarter', ko: '프렌치 쿼터', b: [-160, 160, -160, 140] },
  mar:   { id: 'mar', name: 'Marigny', ko: '마리니 · 프렌치먼 스트리트', b: [160, 460, -160, 140] },
  cbd:   { id: 'cbd', name: 'Canal St · Downtown', ko: '커낼 스트리트 · 다운타운', b: [-480, -160, -160, 140],
           lock: '커낼 스트리트는 전차 선로 공사 중이에요. 이야기가 진행되면 열려요.' },
  river: { id: 'river', name: 'Riverfront', ko: '미시시피 강변', b: [-480, 460, 140, 360],
           lock: '철길에 긴 화물열차가 멈춰 서 있어요. 이야기가 진행되면 열려요.' },
  bayou: { id: 'bayou', name: 'Bayou St. John', ko: '바이유', b: [-160, 460, -480, -160],
           lock: '램파트 거리에서 퍼레이드 준비로 길을 막았어요. 이야기가 진행되면 열려요.' },
};
// 경계 대로 (두 구역 사이). 활성 구역이 자기 경계의 대로를 통째로 지어서, 넘어가도 똑같이 이어져 보여요.
export const AVENUES = [
  { id: 'esplanade', name: 'Esplanade Ave', axis: 'x', at: 160, w: 26, from: -160, to: 140, median: 'oak' },
  { id: 'canal', name: 'Canal St', axis: 'x', at: -160, w: 34, from: -160, to: 140, median: 'palm' },
  { id: 'rampart', name: 'N Rampart St', axis: 'z', at: -160, w: 24, from: -160, to: 460, median: 'grass' },
  { id: 'levee', name: 'Riverfront', axis: 'z', at: 140, w: 22, from: -160, to: 460, median: 'rail' },
];

export function zoneAt(x, z) { for (const Z of Object.values(ZONES)) { const [x0, x1, z0, z1] = Z.b; if (x >= x0 && x < x1 && z >= z0 && z < z1) return Z.id; } return null; }

const FQ_COLS = [0xf2c6b6, 0xf4d58d, 0xe9a27a, 0xbfe0cf, 0xd8c3e8, 0xf6ead2, 0xd97b66, 0xa9cfe6, 0xf0b5c8, 0xe7c08a];
const MAR_COLS = [0x4fc3c9, 0x9b6bd6, 0xa6d36a, 0xff8c6b, 0xffd35a, 0x6fa8ff, 0xff7fb0, 0x5fd3a0];
const BAY = 3.2;

// 블록 둘레를 따라 건물 줄 세우기
function perimeter(out, r, blk, o) {
  const s = 2.4, [x0, z0, x1, z1] = [blk.x0 + s, blk.z0 + s, blk.x1 - s, blk.z1 - s];
  const D = Math.min(o.depth, (z1 - z0) / 2, (x1 - x0) / 2);
  const row = (a0, a1, mk) => { let a = a0; while (a < a1 - 0.5) { const bays = o.bays[Math.floor(r() * o.bays.length)]; let w = bays * BAY + (o.gap || 0); if (a1 - a - w < BAY * 1.5) w = a1 - a; mk(a, Math.min(a1, a + w - (o.gap && a + w < a1 ? o.gap : 0))); a += w; } };
  const mkB = (bx0, bz0, bx1, bz1, front) => { const fl = o.floors(r); out.push({ x0: bx0, z0: bz0, x1: bx1, z1: bz1, front, floors: fl, col: pick(r, o.cols), style: o.style, bal: o.bal ? r() < o.bal : false, gallery: o.gallery ? r() < o.gallery : false, roof: o.roof }); };
  row(x0, x1, (a, b) => mkB(a, z0, b, z0 + D, 'n'));
  row(x0, x1, (a, b) => mkB(a, z1 - D, b, z1, 's'));
  row(z0 + D, z1 - D, (a, b) => mkB(x0, a, x0 + D, b, 'w'));
  row(z0 + D, z1 - D, (a, b) => mkB(x1 - D, a, x1, b, 'e'));
}

function grid(xs, zs, sw) {
  const blocks = [];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const hx0 = xs[i].w / 2, hx1 = xs[i + 1].w / 2, hz0 = zs[j].w / 2, hz1 = zs[j + 1].w / 2;
    blocks.push({ x0: xs[i].at + hx0, x1: xs[i + 1].at - hx1, z0: zs[j].at + hz0, z1: zs[j + 1].at - hz1, i, j });
  }
  return blocks;
}

// ---------- 구역별 배치 ----------
const cache = {};
export function layout(id) {
  if (cache[id]) return cache[id];
  const r = rng(id), L = { id, streets: [], blocks: [], buildings: [], trees: [], lamps: [], colliders: [], spots: {}, landmarks: [], signs: [] };
  if (id === 'fq') {
    const xs = [{ at: -160, w: 34 }, { at: -100, w: 10, n: 'Conti St' }, { at: -40, w: 10, n: 'Toulouse St' }, { at: 20, w: 10, n: 'St Peter St' }, { at: 80, w: 10, n: 'St Ann St' }, { at: 125, w: 10, n: 'Ursulines Ave' }, { at: 160, w: 26 }];
    const zs = [{ at: -160, w: 24 }, { at: -115, w: 10, n: 'Dauphine St' }, { at: -65, w: 10, n: 'Bourbon St' }, { at: -10, w: 10, n: 'Royal St' }, { at: 45, w: 10, n: 'Chartres St' }, { at: 100, w: 12, n: 'Decatur St' }, { at: 140, w: 22 }];
    L.xs = xs; L.zs = zs;
    for (const b of grid(xs, zs)) {
      L.blocks.push(b);
      if (b.x0 > 20 && b.x1 < 80 && b.z0 > 45 && b.z1 < 100) { b.kind = 'park'; continue; }  // 잭슨 광장
      if (b.x0 > 20 && b.x1 < 80 && b.z0 > -10 && b.z1 < 45) { b.kind = 'cathedral'; L.colliders.push([b.x0 + 2.4, b.z0 + 2.4, b.x1 - 2.4, b.z1 - 2.4]); continue; }
      b.kind = 'build';
      perimeter(L.buildings, r, b, { depth: 13, bays: [2, 2, 3, 3, 4], floors: (r) => (r() < 0.25 ? 2 : r() < 0.85 ? 3 : 4), cols: FQ_COLS, style: 'fq', bal: 0.8, gallery: b.j >= 2 ? 0.35 : 0.15, roof: 'flat' });
      L.colliders.push([b.x0 + 2.4, b.z0 + 2.4, b.x1 - 2.4, b.z1 - 2.4]);
    }
    // 레코드 가게: 로열 스트리트 북쪽 블록, 남쪽(로열 쪽)을 바라보는 건물
    const shop = L.buildings.find((B) => B.front === 's' && B.z1 > -18 && B.z1 < -16 && B.x0 <= -6 && B.x1 >= -4);
    if (shop) Object.assign(shop, { sign: 'MOONLIGHT RECORDS', col: 0x6b4fa0, bal: true, gallery: false, floors: 3, special: 'shop' });
    L.spots.shopDoor = shop ? [(shop.x0 + shop.x1) / 2, shop.z1 + 1.6] : [-5, -15];
    // 버번 스트리트는 밤거리: 간판이 많은 건물
    L.buildings.filter((B) => (B.front === 's' && Math.abs(B.z1 - (-70)) < 1) || (B.front === 'n' && Math.abs(B.z0 - (-60)) < 1)).forEach((B, i) => { if (i % 3 === 0) B.neon = pick(r, ['JAZZ', 'BLUES', 'OYSTERS', 'LIVE MUSIC', 'PRALINES', 'GUMBO']); });
    L.landmarks.push({ type: 'cathedral', x: 50, z: 40 }, { type: 'square', x0: 25, z0: 50, x1: 75, z1: 95 });
    L.spots.taxi = [52, 112]; L.spots.square = [50, 72]; L.spots.statue = [50, 72];
    L.spots.alleyEnd = [-130, -88];
    for (const x of [-130, -70, -10, 50, 102, 142]) for (const z of [-137, -90, -37, 18, 72, 120]) if (!(x === 50 && z === 72)) L.lamps.push([x + 6, z - 3]);
    for (const [x, z] of [[30, 55], [70, 55], [30, 90], [70, 90], [40, 60], [60, 85]]) L.trees.push({ x, z, s: 1.1, kind: 'oak' });
    L.colliders.push([47.5, 69.5, 52.5, 74.5]);
    L.signs = [[-40, -10, 'Royal St · Toulouse St'], [20, -65, 'Bourbon St · St Peter St'], [20, 45, 'Chartres St · St Peter St'], [80, 100, 'Decatur St · St Ann St'], [-100, -65, 'Bourbon St · Conti St']];
  }
  if (id === 'mar') {
    // 실제처럼 프렌치먼 스트리트는 강과 수직(남북)으로 뻗은 음악 거리
    const xs = [{ at: 160, w: 26 }, { at: 225, w: 10, n: 'Kerlerec St' }, { at: 295, w: 12, n: 'Frenchmen St' }, { at: 365, w: 10, n: 'Marigny St' }, { at: 425, w: 12, n: 'Elysian Fields Ave' }, { at: 460, w: 2 }];
    const zs = [{ at: -160, w: 24 }, { at: -95, w: 10, n: 'Dauphine St' }, { at: -20, w: 10, n: 'Royal St' }, { at: 55, w: 10, n: 'Chartres St' }, { at: 140, w: 22 }];
    L.xs = xs; L.zs = zs;
    for (const b of grid(xs, zs)) {
      L.blocks.push(b);
      if (b.i === 2 && b.j === 1) { b.kind = 'park'; continue; }  // 워싱턴 스퀘어
      b.kind = 'build';
      const fren = b.i === 1 || b.i === 2;
      perimeter(L.buildings, r, b, { depth: fren ? 13 : 14, bays: fren ? [3, 4] : [2, 2, 3], gap: fren ? 0 : 1.6, floors: (r) => (fren ? (r() < 0.6 ? 2 : 1) : 1), cols: MAR_COLS, style: fren ? 'club' : 'mar', bal: fren ? 0.5 : 0, gallery: fren ? 0.3 : 0, roof: fren ? 'flat' : 'gable' });
      L.colliders.push([b.x0 + 2.4, b.z0 + 2.4, b.x1 - 2.4, b.z1 - 2.4]);
    }
    // 프렌치먼 스트리트 양쪽 클럽
    const clubs = L.buildings.filter((B) => (B.front === 'e' && Math.abs(B.x1 - 286.6) < 1) || (B.front === 'w' && Math.abs(B.x0 - 303.4) < 1));
    clubs.forEach((B, i) => { B.neon = ['THE BLUE HERON', 'SATCHMO HALL', 'LA CIGALE', 'BAMBOULA ROOM', 'THE RED DOOR', 'CAFE CREOLE', 'MAGNOLIA', 'BLUE BAYOU'][i % 8]; });
    const heron = clubs.find((B) => B.neon === 'THE BLUE HERON');
    if (heron) { Object.assign(heron, { special: 'heron', col: 0x2d5d8f, floors: 2 }); L.spots.heron = [heron.front === 'e' ? heron.x1 + 1.6 : heron.x0 - 1.6, (heron.z0 + heron.z1) / 2]; }
    else L.spots.heron = [295, -20];
    const P = L.blocks.find((b) => b.kind === 'park');
    for (let k = 0; k < 7; k++) L.trees.push({ x: P.x0 + 6 + r() * (P.x1 - P.x0 - 12), z: P.z0 + 6 + r() * (P.z1 - P.z0 - 12), s: 1 + r() * 0.3, kind: 'oak' });
    L.landmarks.push({ type: 'gazebo', x: (P.x0 + P.x1) / 2, z: (P.z0 + P.z1) / 2 });
    L.colliders.push([(P.x0 + P.x1) / 2 - 3, (P.z0 + P.z1) / 2 - 3, (P.x0 + P.x1) / 2 + 3, (P.z0 + P.z1) / 2 + 3]);
    for (const x of [192, 262, 332, 397]) for (const z of [-128, -58, 18, 98]) L.lamps.push([x, z]);
    L.signs = [[295, -20, 'Frenchmen St · Royal St'], [295, 55, 'Frenchmen St · Chartres St']];
  }
  if (id === 'cbd') {
    // 먼 풍경 전용: 높은 빌딩 숲
    for (let k = 0; k < 46; k++) { const x = -470 + r() * 280, z = -150 + r() * 280; const w = 18 + r() * 22, d = 18 + r() * 22, h = 30 + r() * r() * 170;
      L.buildings.push({ x0: x, z0: z, x1: x + w, z1: z + d, floors: Math.round(h / 4), col: pick(r, [0x7f95b3, 0x9fb3c8, 0x5c6f8f, 0xb7a58f, 0x8aa0a8, 0x6d7f99]), style: 'tower', roof: 'flat' }); }
    for (let z = -150; z < 140; z += 18) L.trees.push({ x: -160, z, s: 1.2, kind: 'palm' });
  }
  if (id === 'river') {
    L.landmarks.push({ type: 'river' }, { type: 'steamboat', x: 40, z: 230 }, { type: 'bridge', x: -420, z: 300 }, { type: 'ship', x: 300, z: 280 }, { type: 'ship', x: -250, z: 320 });
    for (let x = -150; x < 450; x += 60) L.buildings.push({ x0: x, z0: 158, x1: x + 40, z1: 175, floors: 2, col: 0x8d8a83, style: 'shed', roof: 'flat' });
  }
  if (id === 'bayou') {
    L.landmarks.push({ type: 'swamp', x0: -150, z0: -470, x1: 450, z1: -200 });
    for (let k = 0; k < 120; k++) L.trees.push({ x: -150 + r() * 600, z: -470 + r() * 290, s: 0.8 + r() * 0.8, kind: r() < 0.7 ? 'cypress' : 'oak' });
    for (let k = 0; k < 22; k++) { const x = -150 + r() * 600, z = -200 + r() * 35; L.buildings.push({ x0: x, z0: z, x1: x + 9, z1: z + 14, floors: 1, col: pick(r, MAR_COLS), style: 'mar', roof: 'gable' }); }
  }
  cache[id] = L; return L;
}
