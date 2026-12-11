// Moonlight on Royal Street — 게임 엔진: 화면, 조작, 도시 전환, 사람들, 격투·추격, 이야기 진행
import * as THREE from '../vendor/three.module.js';
import { skyDome, clamp, signTex, toon } from './util.js';
import { ZONES, zoneAt, layout } from './zones.js';
import { buildDetail, buildFar, buildBase } from './world.js';
import { Human, CAST, npcSpec } from './human.js';
import { dialogInit, runDialog, inDialog, speak, speakWord } from './dialog.js';
import { PORTRAITS } from './portrait.js';
import { STEPS, SMALLTALK } from './story.js';
import { music, sfx, duck, audio } from './music.js';

const $ = (s) => document.querySelector(s);
const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- 저장 ----------
const KEY = 'moonlight-nola-1';
const DEF = () => ({ name: '', step: 0, pos: null, aff: { claire: 0, earl: 0 }, notes: {}, words: {}, ko: false, music: true, started: false, ch: '' });
let S = Object.assign(DEF(), (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })());
function save() { if (player && playing) S.pos = [+player.x.toFixed(1), +player.z.toFixed(1), +player.yaw.toFixed(2)]; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

// ---------- 화면 ----------
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouch || devicePixelRatio < 2, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xe7b08e, 140, 820);
const camera = new THREE.PerspectiveCamera(58, 1, 0.3, 2600);
const sky = skyDome(0x4a5aa8, 0xf3a874, 0xe7b08e); scene.add(sky);
scene.add(new THREE.HemisphereLight(0xffe3c8, 0x5a4868, 1.15));
const sun = new THREE.DirectionalLight(0xffcc95, 2.0); sun.position.set(-110, 70, 50); scene.add(sun);
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1.3 ? 66 : 58; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------- 도시: 활성 구역만 자세히, 나머지는 먼 풍경 ----------
const far = {}, detail = {};
let cols = [], curZone = null;
const detailable = (id) => !ZONES[id].lock && (id === 'fq' || id === 'mar');
function zoneDist(id, x, z) { const [x0, x1, z0, z1] = ZONES[id].b; return Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)); }
function rebuildCols() { cols = []; for (const id in detail) cols.push(...detail[id].colliders); }
function ensure(id) { if (detail[id]) return; const d = buildDetail(id); scene.add(d.group); detail[id] = d; far[id].visible = false; rebuildCols(); }
function drop(id) { const d = detail[id]; if (!d) return; scene.remove(d.group); d.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); delete detail[id]; far[id].visible = true; rebuildCols(); }
function stream(force) {
  for (const id in ZONES) { if (!detailable(id)) continue; const d = zoneDist(id, player.x, player.z);
    if (d < 70) { if (!detail[id]) { ensure(id); if (!force) return; } } else if (d > 130) drop(id); }
}

// ---------- 충돌 ----------
let extraCols = [];
function pushOut(x, z, r) {
  for (const list of [cols, extraCols]) for (const c of list) {
    if (x < c[0] - r || x > c[2] + r || z < c[1] - r || z > c[3] + r) continue;
    const cx = clamp(x, c[0], c[2]), cz = clamp(z, c[1], c[3]), dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    if (d2 < 1e-6) { const l = x - c[0], rr = c[2] - x, t = z - c[1], b = c[3] - z, m = Math.min(l, rr, t, b);
      if (m === l) x = c[0] - r; else if (m === rr) x = c[2] + r; else if (m === t) z = c[1] - r; else z = c[3] + r; }
    else { const d = Math.sqrt(d2); x = cx + (dx / d) * r; z = cz + (dz / d) * r; }
  }
  return [x, z];
}
const canStand = (x, z) => { const id = zoneAt(x, z); return !!id && !ZONES[id].lock; };
let lockT = 0;
function moveBody(o, nx, nz, r = 0.4, isPlayer = false) {
  [nx, nz] = pushOut(nx, nz, r);
  if (!canStand(nx, nz)) {
    if (isPlayer && lockT <= 0) { const id = zoneAt(nx, nz); toast(id && ZONES[id].lock ? '🚧 ' + ZONES[id].lock : '더 이상 갈 수 없어요.'); lockT = 3; }
    if (canStand(nx, o.z)) nz = o.z; else if (canStand(o.x, nz)) nx = o.x; else { nx = o.x; nz = o.z; }
  }
  o.x = nx; o.z = nz;
}

// ---------- 플레이어 ----------
const player = { h: new Human(CAST.me), x: 55, z: 100, yaw: 0, hp: 10, max: 10, inv: 0, act: null, actT: 0, hitAt: 0, hitKind: '', dx: 0, dz: 0, run: false, spd: 0 };
scene.add(player.h.root);
let playing = false, inDlg = false, camYaw = 0, camPitch = 0.3, camDist = 6.4, camCur = 6.4, shake = 0, lastDrag = -9;
function teleport(x, z, yaw = 0) { player.x = x; player.z = z; player.yaw = yaw; camYaw = yaw + Math.PI; stream(true); checkZone(true); for (const p of peds) respawnPed(p); }

// ---------- 입력 ----------
const key = {}, joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  key[e.code] = true;
  if (e.code === 'Space') e.preventDefault();
  if (!playing || inDlg || $('#menu').classList.contains('hide') === false) return;
  if (e.code === 'KeyJ' || e.code === 'KeyZ') attack('punch');
  if (e.code === 'KeyK' || e.code === 'KeyX') attack('kick');
  if (e.code === 'KeyL' || e.code === 'KeyC' || e.code === 'Space') attack('dodge');
  if (e.code === 'KeyE' || e.code === 'Enter') talkPress();
  if (e.code === 'Escape' || e.code === 'KeyM') openMenu();
});
addEventListener('keyup', (e) => { key[e.code] = false; });
addEventListener('blur', () => { for (const k in key) key[k] = false; });
const joyEl = $('#joy'), stick = $('#stick');
joyEl.addEventListener('pointerdown', (e) => { if (joy.id !== null) return; joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0; joyEl.setPointerCapture(e.pointerId);
  stick.style.display = 'block'; stick.style.left = e.clientX - 60 + 'px'; stick.style.top = e.clientY - 60 + 'px'; stick.firstElementChild.style.transform = ''; audio(); });
joyEl.addEventListener('pointermove', (e) => { if (e.pointerId !== joy.id) return; let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const d = Math.hypot(dx, dy), m = 48;
  if (d > m) { dx = (dx / d) * m; dy = (dy / d) * m; } joy.x = dx / m; joy.y = -dy / m; stick.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; });
const joyEnd = (e) => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; stick.style.display = 'none'; };
joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
// 화면 끌어서 시점 돌리기
const drag = { id: null, x: 0, y: 0 };
canvas.addEventListener('pointerdown', (e) => { if (drag.id !== null) return; drag.id = e.pointerId; drag.x = e.clientX; drag.y = e.clientY; canvas.setPointerCapture(e.pointerId); audio(); });
canvas.addEventListener('pointermove', (e) => { if (e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  camYaw -= dx * 0.0075; camPitch = clamp(camPitch + dy * 0.004, 0.08, 0.95); lastDrag = clock; });
const dragEnd = (e) => { if (e.pointerId === drag.id) drag.id = null; };
canvas.addEventListener('pointerup', dragEnd); canvas.addEventListener('pointercancel', dragEnd);
canvas.addEventListener('wheel', (e) => { camDist = clamp(camDist + e.deltaY * 0.004, 3.2, 11); }, { passive: true });
const hold = (id, fn) => $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); audio(); fn(); });
hold('#bA', () => attack('punch')); hold('#bB', () => attack('kick')); hold('#bD', () => attack('dodge'));
hold('#bR', () => { player.run = !player.run; $('#bR').classList.toggle('on', player.run); });
$('#talk').addEventListener('click', () => talkPress());
$('#menuB').addEventListener('click', () => openMenu());

function inputVec() {
  let x = joy.x, y = joy.y;
  if (key.KeyW || key.ArrowUp) y += 1; if (key.KeyS || key.ArrowDown) y -= 1; if (key.KeyA || key.ArrowLeft) x -= 1; if (key.KeyD || key.ArrowRight) x += 1;
  const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
  return [x, y];
}

// ---------- 플레이어 행동 ----------
function attack(kind) {
  if (!playing || inDlg) return;
  const P = player;
  if (P.act === 'hit') return;
  if (kind === 'dodge') { if (P.act === 'dodge') return; const [ix, iy] = inputVec(); let dx, dz;
    if (Math.hypot(ix, iy) > 0.2) { const f = [-Math.sin(camYaw), -Math.cos(camYaw)], r = [Math.cos(camYaw), -Math.sin(camYaw)]; dx = f[0] * iy + r[0] * ix; dz = f[1] * iy + r[1] * ix; }
    else { dx = -Math.sin(P.yaw); dz = -Math.cos(P.yaw); }
    const m = Math.hypot(dx, dz) || 1; P.dx = dx / m; P.dz = dz / m; P.act = 'dodge'; P.actT = 0.36; P.inv = 0.45; P.h.state = null; P.h.play('dodge'); sfx('swing'); return; }
  if (P.act && !(P.act === 'punch' && P.actT < 0.14)) return;
  const t = nearestFoe(3.6); if (t) P.yaw = Math.atan2(t.x - P.x, t.z - P.z);
  P.act = kind; P.actT = kind === 'punch' ? 0.32 : 0.5; P.hitAt = kind === 'punch' ? 0.1 : 0.17; P.hitKind = kind;
  P.h.combo = (P.h.combo || 0) + 1; P.h.state = null; P.h.play(kind); sfx('swing');
}
function updatePlayer(dt) {
  const P = player, h = P.h;
  P.inv = Math.max(0, P.inv - dt); lockT -= dt;
  if (P.hitAt > 0) { P.hitAt -= dt; if (P.hitAt <= 0 && fight) fightHit(P.hitKind); }
  let mag = 0;
  if (P.act) {
    P.actT -= dt;
    if (P.act === 'dodge') moveBody(P, P.x + P.dx * 9 * dt, P.z + P.dz * 9 * dt, 0.4, true);
    if (P.act === 'hit') moveBody(P, P.x + P.dx * 3 * dt * Math.max(0, P.actT / 0.35), P.z + P.dz * 3 * dt * Math.max(0, P.actT / 0.35), 0.4, true);
    if (P.actT <= 0) P.act = null;
  } else if (!inDlg) {
    const [ix, iy] = inputVec(); mag = Math.hypot(ix, iy);
    if (mag > 0.08) {
      const f = [-Math.sin(camYaw), -Math.cos(camYaw)], r = [Math.cos(camYaw), -Math.sin(camYaw)];
      const mx = f[0] * iy + r[0] * ix, mz = f[1] * iy + r[1] * ix;
      const running = (P.run || key.ShiftLeft || key.ShiftRight) && !fight;
      const sp = (running ? 7.6 : fight ? 4.6 : 4.2) * Math.min(1, mag * 1.15);
      P.yaw += angDiff(Math.atan2(mx, mz), P.yaw) * Math.min(1, dt * 12);
      moveBody(P, P.x + (mx / mag) * sp * dt, P.z + (mz / mag) * sp * dt, 0.4, true);
      for (const n of Object.values(npcs)) if (!n.gone) { const dx = P.x - n.x, dz = P.z - n.z, d = Math.hypot(dx, dz); if (d < 0.85 && d > 0.01) { P.x = n.x + (dx / d) * 0.85; P.z = n.z + (dz / d) * 0.85; } }
      for (const p of peds) if (p.on) { const dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz); if (d < 0.8 && d > 0.01) { P.x = p.x + (dx / d) * 0.8; P.z = p.z + (dz / d) * 0.8; } }
      h.play(running && mag > 0.5 ? 'run' : 'walk'); P.spd = sp;
      if (iy > 0.4 && Math.abs(ix) < 0.5 && clock - lastDrag > 1.5) camYaw += angDiff(P.yaw + Math.PI, camYaw) * dt * 1.1;
    } else { h.play(fight ? 'guard' : 'idle'); P.spd = 0; }
  } else { h.play('idle'); P.spd = 0; }
  h.update(dt, mag); h.root.position.set(P.x, 0, P.z); h.root.rotation.y = P.yaw;
}

// ---------- 카메라 ----------
const camT = new THREE.Vector3(); let focus = null;
function updateCamera(dt) {
  if (!inDlg) focus = null;
  if (focus) camT.set(camT.x + (focus.x - camT.x) * Math.min(1, dt * 5), 1.35, camT.z + (focus.z - camT.z) * Math.min(1, dt * 5)); else camT.set(player.x, 1.45, player.z);
  const cy = Math.cos(camPitch), dirx = Math.sin(camYaw) * cy, diry = Math.sin(camPitch), dirz = Math.cos(camYaw) * cy;
  let want = focus ? 5.2 : camDist;
  for (let s = 0.8; s < (focus ? 5.2 : camDist); s += 0.35) { const x = camT.x + dirx * s, y = camT.y + diry * s, z = camT.z + dirz * s;
    if (y > 16) break; let hit = false; for (const c of cols) if (x > c[0] - 0.2 && x < c[2] + 0.2 && z > c[1] - 0.2 && z < c[3] + 0.2) { hit = true; break; } if (hit) { want = Math.max(1.6, s - 0.4); break; } }
  camCur += (want - camCur) * Math.min(1, dt * (want < camCur ? 14 : 3));
  camera.position.set(camT.x + dirx * camCur, camT.y + diry * camCur, camT.z + dirz * camCur);
  if (shake > 0) { shake = Math.max(0, shake - dt * 2.5); camera.position.x += (Math.random() - 0.5) * shake * 0.5; camera.position.y += (Math.random() - 0.5) * shake * 0.5; }
  camera.lookAt(camT); sky.position.copy(camera.position);
}

// ---------- 이야기 속 인물·소품 ----------
const npcs = {}, props = {};
const EXPR = { smile: 'happy', smile2: 'happy', laugh: 'happy', happy: 'happy', blush: 'happy', worried: 'sad', sad: 'sad', angry: 'angry', surprised: 'surprised', hurt: 'hurt' };
function addNpc(id, key, x, z, yaw = 0, anim = 'idle') {
  removeNpc(id); const h = new Human(typeof key === 'string' ? CAST[key] : key); scene.add(h.root);
  const n = npcs[id] = { id, key, h, x, z, yaw, anim, walk: null, follow: false, talkT: 0 }; h.play(anim); return n;
}
function removeNpc(id) { const n = npcs[id]; if (!n) return; scene.remove(n.h.root); delete npcs[id]; }
function makeProp(kind) {
  const g = new THREE.Group();
  if (kind === 'taxi') {
    const y = toon(0xf2c12e), dk = toon(0x23212a), gl = toon(0x8fb6cf);
    const add = (geo, m, x, yy, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, yy, z); g.add(o); return o; };
    add(new THREE.BoxGeometry(4.4, 0.75, 1.85), y, 0, 0.72, 0); add(new THREE.BoxGeometry(2.3, 0.62, 1.7), gl, -0.15, 1.4, 0); add(new THREE.BoxGeometry(2.1, 0.08, 1.72), y, -0.15, 1.74, 0);
    for (const sx of [-1.35, 1.35]) for (const sz of [-0.88, 0.88]) { const w = add(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 14), dk, sx, 0.36, sz); w.rotation.x = Math.PI / 2; }
    const sg = add(new THREE.BoxGeometry(0.7, 0.26, 0.24), toon(0xffffff), -0.15, 1.92, 0); void sg;
    const tm = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.22), new THREE.MeshBasicMaterial({ map: signTex('TAXI', { bg: '#ffffff', fg: '#222', size: 72 }), side: THREE.DoubleSide })); tm.position.set(-0.15, 1.92, 0.125); g.add(tm);
    const tm2 = tm.clone(); tm2.position.z = -0.125; g.add(tm2);
    for (const sz of [-0.6, 0.6]) add(new THREE.BoxGeometry(0.05, 0.16, 0.3), new THREE.MeshBasicMaterial({ color: 0xfff2c0 }), 2.21, 0.82, sz);
    g.userData.box = [2.3, 1.05];
  }
  if (kind === 'cart') {
    const add = (geo, m, x, yy, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, yy, z); g.add(o); return o; };
    add(new THREE.BoxGeometry(1.7, 0.8, 0.9), toon(0x8a5a3a), 0, 0.75, 0); add(new THREE.BoxGeometry(1.75, 0.08, 0.95), toon(0xf4ead2), 0, 1.18, 0);
    for (const sx of [-0.6, 0.6]) { const w = add(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 12), toon(0x2a2530), sx, 0.3, 0.5); w.rotation.x = Math.PI / 2; }
    add(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), toon(0xdddddd), 0, 1.9, 0);
    const um = add(new THREE.ConeGeometry(1.3, 0.55, 8, 1, true), toon(0xff7f9a, { side: THREE.DoubleSide }), 0, 2.75, 0); void um;
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.36), new THREE.MeshBasicMaterial({ map: signTex('PRALINES', { bg: '#fff1d6', fg: '#a0522d', size: 64 }), side: THREE.DoubleSide })); sm.position.set(0, 0.8, 0.46); g.add(sm);
    g.userData.box = [0.95, 0.55];
  }
  return g;
}
function addProp(id, kind, x, z, yaw = 0) { removeProp(id); const g = makeProp(kind); g.position.set(x, 0, z); g.rotation.y = yaw; scene.add(g); props[id] = { g, kind, x, z, yaw, vx: 0 }; propCols(); }
function removeProp(id) { const p = props[id]; if (!p) return; scene.remove(p.g); delete props[id]; propCols(); }
function propCols() { extraCols = []; for (const p of Object.values(props)) { const [a, b] = p.g.userData.box || [1, 1]; const rot = Math.abs(Math.sin(p.yaw)) > 0.7; const hx = rot ? b : a, hz = rot ? a : b; extraCols.push([p.g.position.x - hx, p.g.position.z - hz, p.g.position.x + hx, p.g.position.z + hz]); } }
function residents() { if (!npcs.odette) { addProp('cart', 'cart', 37, 95.6, 0); addNpc('odette', 'odette', 38.6, 96.6, Math.PI); } }
function clearStory() { for (const id of Object.keys(npcs)) removeNpc(id); for (const id of Object.keys(props)) removeProp(id); clearFoes(); endChase(); }
function updateNpcs(dt) {
  for (const n of Object.values(npcs)) {
    if (chase && chase.n === n) continue;
    const h = n.h; let sp = 0;
    if (n.follow) { const dx = player.x - n.x, dz = player.z - n.z, d = Math.hypot(dx, dz);
      if (d > 30) { n.x = player.x - Math.sin(player.yaw) * 2; n.z = player.z - Math.cos(player.yaw) * 2; }
      else if (d > 2.3) { sp = Math.min(Math.max(player.spd, 3.5) * (d > 5 ? 1.15 : 1), d * 3); n.yaw = Math.atan2(dx, dz); moveBody(n, n.x + (dx / d) * sp * dt, n.z + (dz / d) * sp * dt, 0.35); } }
    else if (n.walk) { const dx = n.walk.x - n.x, dz = n.walk.z - n.z, d = Math.hypot(dx, dz);
      if (d < 0.3) { if (n.walk.rm) { removeNpc(n.id); if (n.walk.drive && props.taxi) props.taxi.vx = 0.01; continue; } n.walk = null; if (!inDlg) n.yaw = Math.atan2(player.x - n.x, player.z - n.z); }
      else { sp = n.walk.sp || 2.2; n.yaw += angDiff(Math.atan2(dx, dz), n.yaw) * Math.min(1, dt * 8); n.x += (dx / d) * Math.min(d, sp * dt); n.z += (dz / d) * Math.min(d, sp * dt); } }
    if (sp > 0) h.play(sp > 5 ? 'run' : 'walk');
    else if (n.talkT > 0) { n.talkT -= dt; if (!['sing', 'down'].includes(n.anim)) h.play('talk'); }
    else h.play(n.anim);
    h.update(dt, sp / 4); h.root.position.set(n.x, 0, n.z); h.root.rotation.y = n.yaw;
  }
  for (const [id, p] of Object.entries(props)) if (p.vx) { p.vx = Math.min(12, p.vx + dt * 5); p.g.position.x -= p.vx * dt; if (p.g.position.x < p.x - 160) removeProp(id); else if (p.vx > 0.5) propCols(); }
}

// ---------- 지나가는 사람들 ----------
const peds = [];
const NPED = isTouch ? 12 : 18;
const NAMES_F = ['Jasmine', 'Tanya', 'Marie', 'Beth', 'Keisha', 'Lucy'], NAMES_M = ['Andre', 'Mike', 'Darnell', 'Joe', 'Tyler', 'Marcus'];
function initPeds() { for (let i = 0; i < NPED; i++) { const spec = npcSpec(1000 + i * 77); const h = new Human(spec); scene.add(h.root); h.root.visible = false;
  peds.push({ h, spec, on: false, x: 0, z: 0, ax: 'z', a0: 0, a1: 0, dir: 1, sp: 1.3, wait: 0, talk: false, name: (spec.female ? NAMES_F : NAMES_M)[i % 6] }); } }
function respawnPed(p) {
  const L = curZone && detail[curZone] ? layout(curZone) : null; p.on = false; p.h.root.visible = false;
  if (!L || !L.xs) return;
  for (let k = 0; k < 14; k++) {
    const alongX = Math.random() < 0.5, list = alongX ? L.zs : L.xs, other = alongX ? L.xs : L.zs;
    const s = list[1 + Math.floor(Math.random() * (list.length - 2))]; const side = Math.random() < 0.5 ? -1 : 1, off = s.at + side * (s.w / 2 + 1.15);
    const a0 = other[0].at + other[0].w / 2 + 2, a1 = other[other.length - 1].at - other[other.length - 1].w / 2 - 2, a = a0 + Math.random() * (a1 - a0);
    const x = alongX ? a : off, z = alongX ? off : a, d = Math.hypot(x - player.x, z - player.z);
    if (d < 14 || d > 75 || !canStand(x, z)) continue;
    Object.assign(p, { on: true, x, z, ax: alongX ? 'x' : 'z', a0, a1, dir: Math.random() < 0.5 ? -1 : 1, sp: 1.1 + Math.random() * 0.5, wait: 0, talk: false });
    p.h.root.visible = true; return;
  }
}
function updatePeds(dt) {
  for (const p of peds) {
    if (!p.on) { if (Math.random() < dt * 0.5) respawnPed(p); continue; }
    const d = Math.hypot(p.x - player.x, p.z - player.z);
    if (d > 90) { respawnPed(p); continue; }
    let moving = false;
    if (p.talk) { p.h.root.rotation.y = Math.atan2(player.x - p.x, player.z - p.z); }
    else if (p.wait > 0) p.wait -= dt;
    else {
      const k = p.ax === 'x' ? 'x' : 'z'; let nv = p[k] + p.dir * p.sp * dt;
      const fx = p.ax === 'x' ? p.dir : 0, fz = p.ax === 'z' ? p.dir : 0;
      const ahead = (player.x - p.x) * fx + (player.z - p.z) * fz;
      if (d < 1.6 && ahead > 0) { p.wait = 0.6; }
      else { if (nv < p.a0 || nv > p.a1 || Math.random() < dt * 0.02) { p.dir *= -1; p.wait = 1 + Math.random() * 2; nv = clamp(nv, p.a0, p.a1); }
        const nx = k === 'x' ? nv : p.x, nz = k === 'z' ? nv : p.z;
        if (canStand(nx, nz)) { p.x = nx; p.z = nz; moving = true; } else { p.dir *= -1; } }
      p.h.root.rotation.y = Math.atan2(fx, fz);
    }
    p.h.play(moving ? 'walk' : p.talk ? 'talk' : 'idle'); if (d < 60) p.h.update(dt, 0.55);
    p.h.root.position.set(p.x, 0, p.z);
  }
}

// ---------- 추격 ----------
const CHASE_PATH = [[41, 75], [27, 72], [20, 69], [20, 45], [-40, 45], [-40, -10], [-100, -10], [-100, -65], [-100, -100]];
let chase = null;
function startChase(res) {
  const th = npcs.thief || addNpc('thief', 'thug3', 46, 77, -Math.PI / 2);
  chase = { n: th, i: 0, res, t: 0, hint: 0 }; th.walk = null; player.run = true; $('#bR').classList.add('on');
  setObj('클레어의 가방을 되찾자!', '🏃 달리기를 켜고 후드 쓴 남자를 쫓아가요');
}
function endChase() { chase = null; if (!fight) $('#bars').innerHTML = ''; }
function updateChase(dt) {
  if (!chase || inDlg) return; const c = chase, n = c.n; c.t += dt;
  const gap = Math.hypot(n.x - player.x, n.z - player.z);
  if (c.i < CHASE_PATH.length) {
    const [tx, tz] = CHASE_PATH[c.i], dx = tx - n.x, dz = tz - n.z, d = Math.hypot(dx, dz);
    const sp = c.t < 0.6 ? 0 : gap < 6 ? 7.4 : gap > 24 ? 5.6 : 6.9;
    if (d < 0.6) c.i++; else { n.x += (dx / d) * Math.min(d, sp * dt); n.z += (dz / d) * Math.min(d, sp * dt); n.yaw = Math.atan2(dx, dz); }
    n.h.play(sp ? 'run' : 'idle'); n.h.update(dt, 1.1);
  } else { n.yaw = Math.atan2(player.x - n.x, player.z - n.z); n.h.play('guard'); n.h.update(dt, 0); }
  n.h.root.position.set(n.x, 0, n.z); n.h.root.rotation.y = n.yaw;
  const pct = clamp(1 - (gap - 2) / 40, 0, 1) * 100;
  $('#bars').innerHTML = `<div class="bar chase"><i style="width:${pct}%"></i><span>🏃 거리 ${Math.round(gap)}m</span></div>`;
  if (gap > 16 && !player.run && !(key.ShiftLeft || key.ShiftRight) && (c.hint -= dt) < 0) { toast('🏃 달리기 버튼을 켜요! (PC: Shift)'); c.hint = 4; }
  if (gap < 2.2) { sfx('hit'); shake = 0.6; n.anim = 'guard'; const res = c.res; endChase(); res(); return; }
  if (gap > 44) { // 놓침: 조금 뒤에서 다시
    toast('놓쳤어요! 조금 뒤에서 다시 쫓아가요 🏃');
    const k = Math.max(0, c.i - 1), [px, pz] = CHASE_PATH[k], [qx, qz] = c.i < CHASE_PATH.length ? CHASE_PATH[c.i] : CHASE_PATH[k];
    const L = Math.hypot(qx - px, qz - pz) || 1; n.x = px; n.z = pz; c.t = 0;
    teleport(px - ((qx - px) / L) * 12, pz - ((qz - pz) / L) * 12, Math.atan2(qx - px, qz - pz));
  }
}

// ---------- 격투 ----------
let fight = null;
const ringGeo = new THREE.RingGeometry(0.55, 0.85, 28);
function startFight(res) {
  const P = player, list = [];
  const th = npcs.thief; let sx = P.x + 3, sz = P.z; if (th) { sx = th.x; sz = th.z; delete npcs.thief; }
  const mk = (key, x, z, hp, h0) => { const h = h0 || new Human(CAST[key]); if (!h0) scene.add(h.root); const e = { h, key, x, z, yaw: 0, hp, max: hp, st: 'move', t: 0, cd: 0.8 + list.length * 0.9, side: list.length % 2 ? 1 : -1 };
    [e.x, e.z] = pushOut(x, z, 0.4); if (!canStand(e.x, e.z)) { e.x = P.x + 2; e.z = P.z + 2; }
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xff3040, transparent: true, opacity: 0.8, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring); e.ring = ring; list.push(e); };
  const ax = sx - P.x, az = sz - P.z, al = Math.hypot(ax, az) || 1;
  mk('thug3', sx, sz, 4, th && th.h);
  mk('thug1', sx + (ax / al) * 4 + (az / al) * 2.5, sz + (az / al) * 4 - (ax / al) * 2.5, 4);
  mk('thug2', sx + (ax / al) * 4 - (az / al) * 2.5, sz + (az / al) * 4 + (ax / al) * 2.5, 6);
  P.hp = P.max; fight = { en: list, res, tok: null, done: false };
  player.run = false; $('#bR').classList.remove('on');
  setObj('건달 3명을 물리치자!', '👊 주먹 · 🦵 발차기 · 빨간 원이 보이면 💨 회피');
}
function nearestFoe(r) { if (!fight) return null; let best = null, bd = r; for (const e of fight.en) if (e.hp > 0) { const d = Math.hypot(e.x - player.x, e.z - player.z); if (d < bd) { bd = d; best = e; } } return best; }
function fightHit(kind) {
  const P = player, range = kind === 'kick' ? 2.3 : 1.95, dmg = kind === 'kick' ? 2 : 1; let any = false;
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
  for (const e of fight.en) { if (e.hp <= 0) continue; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz); if (d > range || (dx * fx + dz * fz) / (d || 1) < 0.25) continue;
    any = true; e.hp -= dmg; e.h.setExpr('hurt'); const kb = kind === 'kick' ? 1.8 : 0.5;
    moveBody(e, e.x + (dx / (d || 1)) * kb, e.z + (dz / (d || 1)) * kb, 0.4);
    if (fight.tok === e) fight.tok = null; e.ring.visible = false;
    if (e.hp <= 0) { e.st = 'down'; e.h.state = null; e.h.play('down'); }
    else { e.st = 'stun'; e.t = kind === 'kick' ? 0.75 : 0.42; e.h.state = null; e.h.play('hit'); }
    spark(e.x, 1.3, e.z); }
  if (any) { sfx('hit'); shake = kind === 'kick' ? 0.5 : 0.3; flash('rgba(255,255,255,.18)'); }
}
function hurtPlayer(e) {
  const P = player; if (P.inv > 0) return;
  P.hp -= 1; P.inv = 0.7; P.act = 'hit'; P.actT = 0.35; P.h.state = null; P.h.play('hit'); P.h.setExpr('hurt'); setTimeout(() => P.h.setExpr('neutral'), 600);
  const dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz) || 1; P.dx = dx / d; P.dz = dz / d;
  sfx('hurt'); shake = 0.5; flash('rgba(255,40,60,.32)');
  if (P.hp <= 0) { // 다시 일어나기
    toast('쓰러졌어요… 숨 고르고 다시! 💪'); P.hp = P.max;
    for (const f of fight.en) { f.hp = f.max; f.st = 'stun'; f.t = 1.4; f.h.state = null; f.h.play('idle'); f.h.setExpr('neutral'); const a = Math.atan2(f.x - P.x, f.z - P.z); f.x = P.x + Math.sin(a) * 5; f.z = P.z + Math.cos(a) * 5; [f.x, f.z] = pushOut(f.x, f.z, 0.4); }
    fight.tok = null;
  }
}
function updateFight(dt) {
  if (!fight) return; const P = player, F = fight;
  const alive = F.en.filter((e) => e.hp > 0);
  $('#bars').innerHTML = `<div class="bar"><i style="width:${(P.hp / P.max) * 100}%"></i><span>❤ ${P.hp} / ${P.max}</span></div><div style="font-size:12px;font-weight:800;text-shadow:0 1px 3px #000">남은 상대 ${alive.length}명</div>`;
  if (!alive.length && !F.done) { F.done = true; setTimeout(() => { $('#bars').innerHTML = ''; sfx('ok'); const r = F.res; F.res = null; r && r(); }, 1300); }
  for (const e of F.en) {
    const dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz) || 0.01;
    e.t -= dt; e.cd -= dt; let sp = 0;
    if (inDlg) { /* 대화 중에는 멈춤 */ }
    else if (e.st === 'down') { /* 쓰러짐 */ }
    else if (e.st === 'stun') { if (e.t <= 0) { e.st = 'move'; e.h.setExpr('angry'); } }
    else if (e.st === 'wind') { e.yaw = Math.atan2(dx, dz); e.ring.visible = true; e.ring.material.opacity = 0.45 + Math.sin(clock * 30) * 0.35;
      if (e.t <= 0) { e.st = 'atk'; e.t = 0.3; e.hitDone = false; e.h.state = null; e.h.combo = (e.h.combo || 0) + 1; e.h.play('punch'); e.ring.visible = false; } }
    else if (e.st === 'atk') { if (!e.hitDone && e.t < 0.2) { e.hitDone = true; if (d < 2.05) hurtPlayer(e); }
      if (e.t <= 0) { e.st = 'move'; e.cd = 1.2 + Math.random() * 1.3; if (F.tok === e) F.tok = null; } }
    else { // 다가가거나 둘레를 돌기
      e.yaw = Math.atan2(dx, dz); e.h.setExpr('angry');
      const mine = F.tok === e || (!F.tok && e.cd <= 0);
      if (mine) { if (d > 1.55) sp = 3.4; else if (e.cd <= 0) { F.tok = e; e.st = 'wind'; e.t = 0.62; e.h.state = null; e.h.play('guard'); } }
      else { const want = 3.6; if (d > want + 0.6) sp = 3.0; else if (d < want - 0.6) sp = -2.0; }
      let mx = (dx / d) * sp, mz = (dz / d) * sp;
      if (!mine) { mx += (-dz / d) * e.side * 1.1; mz += (dx / d) * e.side * 1.1; if (Math.random() < dt * 0.4) e.side *= -1; }
      if (mx || mz) moveBody(e, e.x + mx * dt, e.z + mz * dt, 0.4);
      for (const o of F.en) if (o !== e && o.hp > 0) { const ox = e.x - o.x, oz = e.z - o.z, od = Math.hypot(ox, oz); if (od < 1.1 && od > 0.01) { e.x += (ox / od) * (1.1 - od) * 0.5; e.z += (oz / od) * (1.1 - od) * 0.5; } }
      e.h.play(Math.hypot(mx, mz) > 0.3 ? 'walk' : 'guard');
    }
    e.h.update(dt, Math.abs(sp) / 3); e.h.root.position.set(e.x, 0, e.z); e.h.root.rotation.y = e.yaw; e.ring.position.set(e.x, 0.06, e.z);
  }
}
function clearFoes() { if (!fight) return; for (const e of fight.en) { scene.remove(e.ring); if (e.hp > 0 || true) { // 도망가게
    const id = 'foe' + Math.random().toString(36).slice(2, 6); npcs[id] = { id, key: e.key, h: e.h, x: e.x, z: e.z, yaw: e.yaw, anim: 'idle', walk: { x: e.x + (e.x - player.x) * 8, z: e.z + (e.z - player.z) * 8, rm: true, sp: 5.5 }, follow: false, talkT: 0 }; e.h.setExpr('hurt'); } }
  fight = null; $('#bars').innerHTML = ''; }
// 맞을 때 반짝
const sparks = [];
function spark(x, y, z) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.25), new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true })); m.position.set(x, y, z); scene.add(m); sparks.push({ m, t: 0 }); }
function updateSparks(dt) { for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.t += dt; s.m.scale.setScalar(1 + s.t * 10); s.m.material.opacity = Math.max(0, 1 - s.t * 5); s.m.rotation.y += dt * 9; if (s.t > 0.22) { scene.remove(s.m); s.m.geometry.dispose(); sparks.splice(i, 1); } } }
let flashT = 0; function flash(c) { $('#fx').style.background = c; flashT = 0.12; }

// ---------- 목표 표시 ----------
const marker = new THREE.Group();
const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), new THREE.MeshBasicMaterial({ color: 0xffc35a })); gem.scale.y = 1.5;
const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 70, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, fog: false }));
beam.position.y = 35; marker.add(gem, beam); scene.add(marker);
function targetPos() {
  if (fight || chase) return null; const st = STEPS[S.step]; if (!st) return null;
  if (st.talk && npcs[st.talk]) return [npcs[st.talk].x, npcs[st.talk].z, 2.6];
  const t = st.at ? st.at(G) : null; return t ? [t[0], t[1], 3.4] : null;
}

// ---------- 이야기 진행 ----------
let stepBusy = false;
function setObj(o, s, c) { $('#objC').textContent = c || S.ch || ''; $('#objO').textContent = o; $('#objS').textContent = s || ''; $('#objS').style.display = s ? '' : 'none'; }
function enterStep(i, fromLoad) {
  S.step = i; const st = STEPS[i];
  if (fromLoad) clearStory(); else clearFoes();
  if (!st) return;
  if (st.ch) S.ch = st.ch;
  if (fromLoad && st.spawn && (!S.pos || i === 0)) teleport(...st.spawn);
  st.setup && st.setup(G); residents();
  setObj(st.obj, st.sub); save();
}
function runStep() {
  if (stepBusy) return; const st = STEPS[S.step]; if (!st || !st.run) return;
  stepBusy = true; $('#talk').classList.add('hide');
  Promise.resolve(st.run(G)).then(() => { stepBusy = false; enterStep(S.step + 1); }).catch((e) => { console.error(e); stepBusy = false; });
}
function checkStep() {
  if (stepBusy || inDlg || !playing) return; const st = STEPS[S.step]; if (!st || !st.auto) return;
  const t = st.at ? st.at(G) : null;
  if (!t) { runStep(); return; }
  if (Math.hypot(t[0] - player.x, t[1] - player.z) < (st.r || 3)) runStep();
}
let talkTarget = null;
function updateTalk() {
  talkTarget = null; const T = $('#talk');
  if (!playing || inDlg || stepBusy || fight || chase) { T.classList.add('hide'); return; }
  const st = STEPS[S.step];
  if (st && st.talk && npcs[st.talk] && Math.hypot(npcs[st.talk].x - player.x, npcs[st.talk].z - player.z) < 2.8) {
    talkTarget = { story: true }; const n = PORTRAITS[npcs[st.talk].key]; T.textContent = '💬 ' + (n ? n.name : '말 걸기'); }
  else { let best = null, bd = 2.3; for (const p of peds) if (p.on) { const d = Math.hypot(p.x - player.x, p.z - player.z); if (d < bd) { bd = d; best = p; } }
    if (best) { talkTarget = { ped: best }; T.textContent = '💬 말 걸기'; } }
  T.classList.toggle('hide', !talkTarget);
}
async function talkPress() {
  if (!talkTarget || inDlg || stepBusy) return;
  if (talkTarget.story) return runStep();
  const p = talkTarget.ped; p.talk = true; player.yaw = Math.atan2(p.x - player.x, p.z - player.z);
  const pick = SMALLTALK[Math.floor(Math.random() * SMALLTALK.length)], g = p.spec.female ? 'f' : 'm';
  await runDialog(pick.map((l) => (l.ch ? l : Object.assign({ s: 'npc', name: p.name, g }, l))));
  p.talk = false; p.wait = 1.5;
}

// ---------- 화면 위 표시들 ----------
let toastT = 0;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2600); }
function chapterCard(a, b) {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;z-index:45;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(12,6,20,.7);transition:opacity .6s;pointer-events:none';
  d.innerHTML = `<div style="font-size:15px;color:#cdbfe3;font-weight:700">${a}</div><div style="font-size:clamp(24px,5vw,40px);font-weight:800;color:#ffc35a;margin-top:6px;text-shadow:0 0 20px rgba(255,180,80,.5)">${b}</div>`;
  document.body.appendChild(d); sfx('zone'); setTimeout(() => (d.style.opacity = 0), 2600); setTimeout(() => d.remove(), 3300);
}
function checkZone(silent) {
  const z = zoneAt(player.x, player.z); if (!z || z === curZone) return;
  const prev = curZone; curZone = z; const Z = ZONES[z];
  $('#zoneName').textContent = Z.name;
  if (!silent && prev) { toast(`📍 ${Z.name} · ${Z.ko}`); sfx('zone'); for (const p of peds) respawnPed(p); }
}
function setHud(on) { for (const s of ['#obj', '#menuB', '#mm', '#zoneName', '#btns']) $(s).classList.toggle('hide', !on); if (!on) $('#talk').classList.add('hide'); joyEl.style.display = on ? '' : 'none'; }

// 미니맵 (북쪽이 위)
const mm = $('#mm'), mx = mm.getContext('2d');
function drawMap() {
  const W = 236, sc = 1.1, P = player; mx.fillStyle = '#4a4352'; mx.fillRect(0, 0, W, W);
  const X = (x) => W / 2 + (x - P.x) * sc, Z = (z) => W / 2 + (z - P.z) * sc;
  mx.fillStyle = '#4d7f95'; mx.fillRect(0, Z(176), W, W);
  for (const id of ['fq', 'mar']) for (const b of layout(id).blocks) { mx.fillStyle = b.kind === 'park' ? '#6f9a4d' : '#cbb79b'; mx.fillRect(X(b.x0), Z(b.z0), (b.x1 - b.x0) * sc, (b.z1 - b.z0) * sc); }
  for (const Z0 of Object.values(ZONES)) if (Z0.lock) { const [x0, x1, z0, z1] = Z0.b; mx.fillStyle = 'rgba(20,10,30,.45)'; mx.fillRect(X(x0), Z(z0), (x1 - x0) * sc, (z1 - z0) * sc); }
  for (const n of Object.values(npcs)) { mx.fillStyle = n.key === 'claire' ? '#ff6f91' : '#ffffff'; mx.beginPath(); mx.arc(X(n.x), Z(n.z), 3, 0, 7); mx.fill(); }
  if (fight) for (const e of fight.en) if (e.hp > 0) { mx.fillStyle = '#ff3040'; mx.beginPath(); mx.arc(X(e.x), Z(e.z), 4, 0, 7); mx.fill(); }
  const t = targetPos(); if (t) { let tx = X(t[0]), tz = Z(t[1]); const out = tx < 10 || tx > W - 10 || tz < 10 || tz > W - 10; tx = clamp(tx, 10, W - 10); tz = clamp(tz, 10, W - 10);
    mx.fillStyle = '#ffc35a'; mx.font = (out ? 18 : 22) + 'px sans-serif'; mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.fillText('★', tx, tz); }
  mx.save(); mx.translate(W / 2, W / 2); mx.rotate(-P.yaw + Math.PI); mx.fillStyle = '#5ad1ff'; mx.strokeStyle = '#fff'; mx.lineWidth = 2;
  mx.beginPath(); mx.moveTo(0, -9); mx.lineTo(7, 7); mx.lineTo(0, 3); mx.lineTo(-7, 7); mx.closePath(); mx.fill(); mx.stroke(); mx.restore();
  mx.fillStyle = 'rgba(255,255,255,.8)'; mx.font = 'bold 15px sans-serif'; mx.textAlign = 'center'; mx.fillText('N', W / 2, 14);
}

// ---------- 메뉴: 표현 노트 · 복습 · 설정 ----------
let tab = 'notes';
function openMenu() { if (inDlg) return; $('#menu').classList.remove('hide'); renderMenu(); }
$('#mx').onclick = () => $('#menu').classList.add('hide');
function renderMenu() {
  $('#mtabs').innerHTML = [['notes', '📒 표현'], ['words', '⭐ 단어장'], ['review', '🎧 복습'], ['set', '⚙️ 설정']].map(([k, n]) => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('');
  $('#mtabs').onclick = (e) => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; renderMenu(); } };
  const B = $('#mbody'), notes = Object.entries(S.notes).sort((a, b) => b[1].t - a[1].t);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  if (tab === 'notes') {
    B.innerHTML = `<div class="card"><b>💗 클레어 호감 ${S.aff.claire || 0} · 🎺 얼 신뢰 ${S.aff.earl || 0}</b><span>지금까지 들은 문장 ${notes.length}개 · 누르면 다시 들려줘요</span></div>` +
      (notes.length ? notes.map(([en, v]) => `<div class="card" data-en="${esc(en)}" style="cursor:pointer"><b class="en">🔊 ${esc(en.replace(/\{me\}/g, G.name()))}</b><span>${esc((v.ko || '').replace(/\{me\}/g, G.name()))}${v.miss ? ' · ❗틀린 적 있음' : ''}</span></div>`).join('') : '<div class="card"><span>아직 없어요. 사람들과 대화하면 여기에 모여요.</span></div>');
    B.onclick = (e) => { const c = e.target.closest('[data-en]'); if (c) { const v = S.notes[c.dataset.en]; speak(c.dataset.en.replace(/\{me\}/g, G.name()), (v && v.v) || 'npc'); } };
  } else if (tab === 'words') {
    const ws = Object.entries(S.words || {}).sort((a, b) => b[1].t - a[1].t);
    B.innerHTML = `<div class="card"><b>⭐ 내 단어장 ${ws.length}개</b><span>대화 중에 모르는 단어를 누르고 '☆ 단어장'을 누르면 여기 모여요</span></div>` +
      ws.map(([w, v]) => `<div class="card" data-w="${esc(w)}" style="cursor:pointer;position:relative"><b class="en">🔊 ${esc(w)}</b><span>${esc(v.ko)}${v.ph ? '<br>📌 ' + esc(v.ph) : ''}${v.ex ? '<br><i class="en" style="color:#a99cc0">' + esc(v.ex) + '</i>' : ''}</span><button class="x" data-del="${esc(w)}" style="position:absolute;right:8px;top:8px;width:30px;height:30px;font-size:15px">🗑</button></div>`).join('');
    B.onclick = (e) => { const d = e.target.closest('[data-del]'); if (d) { delete S.words[d.dataset.del]; save(); renderMenu(); return; } const c = e.target.closest('[data-w]'); if (c) speakWord(c.dataset.w); };
  } else if (tab === 'review') {
    const pool = notes.filter(([, v]) => v.ko);
    if (pool.length < 4) { B.innerHTML = '<div class="card"><span>대화를 조금 더 하면 복습이 열려요. (문장 4개 이상)</span></div>'; B.onclick = null; return; }
    const w = pool.map(([en, v]) => [en, v, 1 + (v.miss || 0) * 2]), tot = w.reduce((s, x) => s + x[2], 0); let r = Math.random() * tot, q = w[0];
    for (const x of w) { r -= x[2]; if (r <= 0) { q = x; break; } }
    const others = pool.filter((p) => p[0] !== q[0]).sort(() => Math.random() - 0.5).slice(0, 2).map((p) => p[1].ko);
    const opts = [q[1].ko, ...others].sort(() => Math.random() - 0.5), en = q[0].replace(/\{me\}/g, G.name());
    B.innerHTML = `<div class="card"><b>🎧 듣고 뜻을 골라요</b><span>글자는 맞힌 다음에 보여 줘요.</span></div><button class="big alt" id="rvP">🔊 다시 듣기</button><div id="rvO" style="display:grid;gap:7px;margin-top:10px">${opts.map((o, i) => `<button class="op" data-i="${i}">${esc(o.replace(/\{me\}/g, G.name()))}</button>`).join('')}</div><div id="rvR" style="margin-top:8px;font-weight:700"></div>`;
    speak(en); B.onclick = (e) => { if (e.target.id === 'rvP') return speak(en); if (e.target.id === 'rvN') return renderMenu();
      const b = e.target.closest('.op'); if (!b) return; const ok = opts[+b.dataset.i] === q[1].ko;
      if (ok) { sfx('ok'); q[1].miss = Math.max(0, (q[1].miss || 0) - 1); save(); $('#rvR').innerHTML = `<div style="color:#7dffb0">✔ 정답!</div><div class="en" style="font-size:17px;margin-top:4px">${esc(en)}</div><button class="big" id="rvN">다음 ▸</button>`; $('#rvO').style.pointerEvents = 'none'; }
      else { sfx('bad'); b.classList.add('no'); q[1].miss = (q[1].miss || 0) + 1; save(); } };
  } else {
    B.innerHTML = `<label class="card" style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="sKo" ${S.ko ? 'checked' : ''} style="width:22px;height:22px"><div><b>한국어 자막 항상 보기</b><span>끄면 '한국어' 버튼을 눌렀을 때만 보여요 (추천: 끄기)</span></div></label>
      <label class="card" style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="sMu" ${S.music ? 'checked' : ''} style="width:22px;height:22px"><div><b>배경 음악 (재즈)</b><span>코드로 연주하는 잔잔한 음악</span></div></label>
      <div class="card"><b>내 이름</b><input class="fld" id="sNm" maxlength="12" value="${esc(S.name)}"></div>
      <div class="card"><b>조작법</b><span>폰: 왼쪽 아래 끌기 = 이동 · 화면 끌기 = 시점 · 오른쪽 버튼 = 행동<br>PC: WASD 이동 · Shift 달리기 · J 주먹 · K 발차기 · L/Space 회피 · E 말 걸기 · 마우스 끌기 = 시점</span></div>
      <button class="big alt" id="sReset">처음부터 다시 하기</button>`;
    $('#sKo').onchange = (e) => { S.ko = e.target.checked; save(); };
    $('#sMu').onchange = (e) => { S.music = e.target.checked; music(S.music); save(); };
    $('#sNm').onchange = (e) => { S.name = e.target.value.trim().replace(/[^A-Za-z .'-]/g, '') || 'Doyun'; e.target.value = S.name; save(); };
    $('#sReset').onclick = () => { if (confirm('저장한 진행과 표현 노트가 모두 지워져요. 처음부터 할까요?')) { localStorage.removeItem(KEY); location.reload(); } };
    B.onclick = null;
  }
}

// ---------- 대화와 연결 ----------
const G = {
  get player() { return player; }, npcs,
  name: () => S.name || 'Doyun', koAlways: () => S.ko,
  learn(en, ko, missed, v) { if (!en || !ko) return; const n = S.notes[en] || (S.notes[en] = { ko, n: 0, miss: 0 }); n.n++; n.t = Date.now(); if (v) n.v = v; if (missed) n.miss++; },
  saveWord(w, ko, ph, ex) { S.words[w] = { ko, ph, ex, t: Date.now() }; save(); toast('⭐ 단어장에 저장했어요'); },
  hasWord: (w) => !!S.words[w],
  affect(k, v) { S.aff[k] = (S.aff[k] || 0) + v; if (k === 'claire') { toast(v > 0 ? `💗 클레어 호감 +${v}` : `💔 클레어 호감 ${v}`); if (v > 0) sfx('heart'); } else if (k === 'earl' && v > 0) toast(`🎺 얼 아저씨 신뢰 +${v}`); updAff(); save(); },
  sfx, toast,
  onDialog(open) { inDlg = open; if (open && !S.hintW && S.step >= 1) { S.hintW = 1; setTimeout(() => toast('💡 모르는 영어 단어는 눌러 보세요. 뜻과 발음을 알려 줘요!'), 900); } setHud(playing && !open); duck(open); if (open) { joy.x = joy.y = 0; joy.id = null; stick.style.display = 'none'; } else save(); },
  onLine(line) { updAff(line.s); const n = npcs[line.s]; if (n) { n.talkT = 2.2; n.h.setExpr(EXPR[line.e] || 'neutral'); n.yaw = Math.atan2(player.x - n.x, player.z - n.z); } },
  spot: (z, k) => layout(z).spots[k],
  npc: addNpc, removeNpc, prop: addProp,
  face(id) { const n = npcs[id]; if (!n) return; const a = Math.atan2(n.x - player.x, n.z - player.z); player.yaw = a; n.yaw = a + Math.PI;
    // 둘이 마주 보는 옆모습이 보이게: 건물에 덜 막히는 쪽에서 비스듬히
    const mx = (player.x + n.x) / 2, mz = (player.z + n.z) / 2; let best = a + Math.PI + 0.55, bs = -1;
    for (const c of [a + Math.PI / 2 + 0.5, a - Math.PI / 2 - 0.5, a + Math.PI + 0.6, a + Math.PI - 0.6]) { let s = 0; for (let d = 1; d <= 6; d += 0.5) { const x = mx + Math.sin(c) * d, z = mz + Math.cos(c) * d; if (cols.some((k) => x > k[0] - 0.3 && x < k[2] + 0.3 && z > k[1] - 0.3 && z < k[3] + 0.3)) break; s = d; } if (s > bs + 0.01) { bs = s; best = c; } }
    camYaw = best; camPitch = 0.16; focus = { x: mx, z: mz }; },
  anim(id, a) { if (npcs[id]) npcs[id].anim = a; },
  walkTo(id, x, z) { if (npcs[id]) npcs[id].walk = { x, z }; },
  walkAway(id, x, z, drive) { if (npcs[id]) npcs[id].walk = { x, z, rm: true, drive }; },
  follow(id) { for (const n of Object.values(npcs)) n.follow = false; if (id && npcs[id]) npcs[id].follow = true; },
  crowd(pts, lx, lz) { pts.forEach(([x, z], i) => { const n = addNpc('crowd' + i, npcSpec(500 + i * 31), x, z, Math.atan2(lx - x, lz - z)); n.anim = i % 2 ? 'cross' : 'idle'; }); },
  snatch() { addNpc('thief', 'thug3', 47.5, 80.5, -Math.PI / 2, 'run'); const c = npcs.claire; if (c) { c.anim = 'idle'; c.h.setExpr('surprised'); } },
  chase: () => new Promise((res) => startChase(res)),
  fight: () => new Promise((res) => startFight(res)),
  say: (s) => runDialog(s), chapterCard,
};
function updAff(who) { const a = $('#aff'); if (who === 'claire') a.textContent = '♥ ' + (S.aff.claire || 0); else a.textContent = ''; }
dialogInit(G);

// ---------- 타이틀 ----------
function title() {
  const st = STEPS[S.step];
  $('#titleIn').innerHTML = `<h1>Moonlight on Royal Street</h1>
    <div class="sub">영어 한마디 못 하는 내가, 뉴올리언스에서 살아남기</div>
    <p style="font-size:14px;color:#cdbfe3;line-height:1.65;margin:0 0 6px">할아버지가 남긴 재즈 레코드 가게. 가게를 노리는 건달들.<br>그리고 광장에서 노래하는 클레어.<br>모든 대화는 <b style="color:#ffc35a">원어민 영어</b>예요. 막히면 🔊 다시 · 🐢 느리게 · 한국어 버튼.<br>모르는 <b style="color:#ffc35a">단어를 누르면</b> 뜻을 알려 줘요.</p>
    ${S.started ? `<button class="big" id="tCont">▶ 이어하기 <span style="font-weight:600;font-size:13px">· ${st ? st.obj : ''}</span></button>` : ''}
    <label class="lbl">내 이름 (영어로)</label><input class="fld en" id="tName" maxlength="12" value="${S.name || 'Doyun'}">
    <button class="big ${S.started ? 'alt' : ''}" id="tNew">${S.started ? '처음부터 새로 시작' : '▶ 시작하기'}</button>
    <p style="font-size:12px;color:#9d8fb5;margin-top:12px">🎧 이어폰을 끼면 더 좋아요 · 언제든 멈춰도 자동 저장돼요</p>`;
  $('#title').classList.remove('hide');
  const go = (fresh) => {
    audio(); const nm = $('#tName').value.trim().replace(/[^A-Za-z .'-]/g, '') || 'Doyun';
    if (fresh) { const keep = { ko: S.ko, music: S.music, words: S.words || {} }; S = Object.assign(DEF(), keep, { name: nm, started: true }); }
    else S.name = S.name || nm;
    $('#title').classList.add('hide'); playing = true; setHud(true); music(S.music);
    if (!fresh && S.pos) teleport(S.pos[0], S.pos[1], S.pos[2]);
    enterStep(S.step, true);
    if (!fresh && S.step > 0) toast('📍 ' + (ZONES[curZone] ? ZONES[curZone].name : ''));
  };
  $('#tNew').onclick = () => { if (S.started && !confirm('지금까지의 진행이 지워져요. 새로 시작할까요?')) return; go(true); };
  if ($('#tCont')) $('#tCont').onclick = () => go(false);
}

// ---------- 시작 ----------
let clock = 0, last = performance.now(), mapT = 0, streamT = 0, saveT = 0;
async function boot() {
  const lp = $('#loadP');
  lp.textContent = '뉴올리언스 지도를 펼치는 중…'; await wait(30);
  scene.add(buildBase());
  for (const id in ZONES) { far[id] = buildFar(id); scene.add(far[id]); }
  lp.textContent = '프렌치 쿼터를 짓는 중…'; await wait(30);
  const sp = STEPS[0].spawn; if (S.started && S.pos) { player.x = S.pos[0]; player.z = S.pos[1]; player.yaw = S.pos[2]; } else { player.x = sp[0]; player.z = sp[1]; player.yaw = sp[2]; }
  camYaw = player.yaw + Math.PI;
  stream(true); checkZone(true);
  initPeds(); for (const p of peds) respawnPed(p);
  lp.textContent = '거의 다 됐어요…'; await wait(30);
  renderer.compile(scene, camera);
  $('#load').classList.add('fade'); setTimeout(() => $('#load').classList.add('hide'), 400);
  title();
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; clock += dt;
  if (playing) {
    updatePlayer(dt); updateNpcs(dt); updatePeds(dt); updateChase(dt); updateFight(dt); updateSparks(dt);
    if ((streamT -= dt) < 0) { streamT = 0.4; stream(); checkZone(); }
    checkStep(); updateTalk();
    if ((saveT -= dt) < 0) { saveT = 8; if (!inDlg) save(); }
    if ((mapT -= dt) < 0) { mapT = 0.1; drawMap(); }
  } else { camYaw += dt * 0.05; player.h.update(dt, 0); player.h.root.position.set(player.x, 0, player.z); }
  const t = targetPos(); marker.visible = !!t && playing && !inDlg;
  if (t) { marker.position.set(t[0], 0, t[1]); gem.position.y = t[2] + Math.sin(clock * 3) * 0.15; gem.rotation.y += dt * 2; }
  if (flashT > 0 && (flashT -= dt) <= 0) $('#fx').style.background = '';
  updateCamera(dt);
  renderer.render(scene, camera);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); try { speechSynthesis.cancel(); } catch (e) {} } });
window.__nola = { G, player, S: () => S, STEPS, npcs, peds, detail, teleport, enterStep, runStep, get fight() { return fight; }, get chase() { return chase; }, get curZone() { return curZone; } };
boot().then(() => requestAnimationFrame(frame));
