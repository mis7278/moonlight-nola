// 공용 도구: 난수, 기하 묶음(건물 수백 채를 메시 몇 개로 합쳐 그리기), 코드로 그린 텍스처, 만화풍 재질
import * as THREE from '../vendor/three.module.js';

export function rng(seed) { let s = 0; for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) | 0; s = s >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
export const pick = (r, a) => a[Math.floor(r() * a.length)];
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- 만화풍 음영 ----------
let grad = null;
export function toonGrad() {
  if (grad) return grad;
  const d = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  grad = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true; return grad;
}
export const toon = (color, extra = {}) => new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: toonGrad() }, extra));

// 벽 색(정점 색) 위에 텍스처의 불투명한 부분(창문·덧문)만 덮어 그리는 재질
export function facadeMat(map) {
  const m = new THREE.MeshToonMaterial({ map, vertexColors: true, gradientMap: toonGrad() });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '')
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor; vec4 tcx = texture2D( map, vMapUv ); diffuseColor.rgb = mix( diffuseColor.rgb, tcx.rgb, tcx.a );');
  };
  return m;
}

// ---------- 기하 묶음 ----------
export class Geo {
  constructor() { this.b = {}; }
  bucket(n) { return this.b[n] || (this.b[n] = { p: [], n: [], u: [], c: [] }); }
  // 사각형 하나(정점 4개, 반시계 = 앞면)
  quad(bn, a, b, c, d, col, uv = [0, 0, 1, 0, 1, 1, 0, 1]) {
    const B = this.bucket(bn);
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const P = [a, b, c, a, c, d], U = [[uv[0], uv[1]], [uv[2], uv[3]], [uv[4], uv[5]], [uv[0], uv[1]], [uv[4], uv[5]], [uv[6], uv[7]]];
    for (let i = 0; i < 6; i++) { B.p.push(...P[i]); B.n.push(nx, ny, nz); B.u.push(...U[i]); B.c.push(col.r, col.g, col.b); }
  }
  tri(bn, a, b, c, col) {
    const B = this.bucket(bn);
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
    const l = Math.hypot(nx, ny, nz) || 1;
    for (const p of [a, b, c]) { B.p.push(...p); B.n.push(nx / l, ny / l, nz / l); B.u.push(0, 0); B.c.push(col.r, col.g, col.b); }
  }
  // 상자 (faces: 그릴 면 문자열 'tbnsew')
  box(bn, x0, y0, z0, x1, y1, z1, col, faces = 'tnsew') {
    if (faces.includes('t')) this.quad(bn, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col);
    if (faces.includes('b')) this.quad(bn, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col);
    if (faces.includes('s')) this.quad(bn, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col);
    if (faces.includes('n')) this.quad(bn, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col);
    if (faces.includes('e')) this.quad(bn, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col);
    if (faces.includes('w')) this.quad(bn, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col);
  }
  build(mats) {
    const g = new THREE.Group();
    for (const [n, B] of Object.entries(this.b)) {
      if (!B.p.length || !mats[n]) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, mats[n]); m.matrixAutoUpdate = false; m.name = n; g.add(m);
    }
    return g;
  }
}

// ---------- 코드로 그린 텍스처 ----------
// 외벽 무늬 아틀라스: 가로 1칸 = 창문 한 칸(3.2m), 세로 4줄 = 층 종류
//  0: 프렌치 쿼터 1층 상점(아치 문)  1: 프렌치 쿼터 위층(긴 프렌치 도어와 덧문)  2: 마리니 샷건 하우스  3: 클럽 1층(밝은 유리창)
export const ROWS = 4;
export function rowV(r) { const pad = 3 / 1024; return [1 - (r + 1) / ROWS + pad, 1 - r / ROWS - pad]; }
export function facadeAtlas() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const g = c.getContext('2d');
  const R = (k) => k * 256;
  // 0: 1층 상점
  let y = R(0);
  g.fillStyle = 'rgba(40,25,20,.55)'; g.fillRect(0, y + 236, 256, 20);
  g.fillStyle = '#f3ecdc'; arch(g, 64, y + 52, 128, 190); g.fill();
  g.fillStyle = '#2a1f2b'; arch(g, 76, y + 64, 104, 178); g.fill();
  g.fillStyle = 'rgba(255,214,140,.9)'; arch(g, 84, y + 72, 88, 90); g.fill();
  g.strokeStyle = '#f3ecdc'; g.lineWidth = 4; g.beginPath(); g.moveTo(128, y + 72); g.lineTo(128, y + 242); g.moveTo(84, y + 140); g.lineTo(172, y + 140); g.stroke();
  // 1: 위층 프렌치 도어 + 덧문
  y = R(1);
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(0, y + 6, 256, 10);
  g.fillStyle = '#f3ecdc'; g.fillRect(82, y + 40, 92, 206);
  g.fillStyle = '#26303a'; g.fillRect(90, y + 48, 76, 198);
  g.fillStyle = 'rgba(160,200,220,.5)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) g.fillRect(94 + j * 37, y + 54 + i * 46, 32, 40);
  for (const sx of [44, 176]) { g.fillStyle = '#2e5e4f'; g.fillRect(sx, y + 44, 36, 202); g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 18; i++) g.fillRect(sx + 3, y + 52 + i * 11, 30, 3); }
  // 2: 마리니 샷건 하우스 (창 + 나무 판자)
  y = R(2);
  g.fillStyle = 'rgba(0,0,0,.13)'; for (let i = 0; i < 26; i++) g.fillRect(0, y + i * 10, 256, 2);
  g.fillStyle = '#fbf6ea'; g.fillRect(80, y + 54, 96, 150);
  g.fillStyle = '#2b2f3c'; g.fillRect(88, y + 62, 80, 134);
  g.fillStyle = 'rgba(255,220,160,.55)'; g.fillRect(92, y + 66, 72, 60);
  for (const sx of [40, 180]) { g.fillStyle = '#f4f0e6'; g.fillRect(sx, y + 56, 36, 146); g.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 12; i++) g.fillRect(sx + 3, y + 62 + i * 11, 30, 3); }
  // 3: 클럽 1층
  y = R(3);
  g.fillStyle = 'rgba(25,15,20,.95)'; g.fillRect(16, y + 40, 224, 200);
  const gr = g.createLinearGradient(0, y + 50, 0, y + 230); gr.addColorStop(0, '#ffcf7a'); gr.addColorStop(1, '#ff8a5a');
  g.fillStyle = gr; g.fillRect(26, y + 50, 204, 150);
  g.fillStyle = 'rgba(40,20,30,.85)'; for (let i = 0; i < 5; i++) g.fillRect(36 + i * 42, y + 130, 16, 70);
  g.fillStyle = 'rgba(25,15,20,1)'; g.fillRect(16, y + 238, 224, 18);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function arch(g, x, y, w, h) { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); }

// 철제 레이스 난간 (투명 부분은 잘라 냄)
export function railTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  g.strokeStyle = g.fillStyle = '#1c1a22'; g.fillRect(0, 0, 256, 6); g.fillRect(0, 58, 256, 6);
  g.lineWidth = 3; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 16 + 8, 6); g.lineTo(i * 16 + 8, 58); g.stroke(); }
  g.lineWidth = 2.5; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(i * 32 + 16, 32, 10, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(i * 32 + 16, 32, 4, 0, Math.PI * 2); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

// 글자 간판 (캔버스 → 텍스처)
export function signTex(text, opt = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = opt.bg || '#2a1b3d'; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = opt.fg || '#ffd27a'; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112);
  g.fillStyle = opt.fg || '#ffd27a'; g.font = `800 ${opt.size || 54}px Georgia, "Times New Roman", serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (opt.glow) { g.shadowColor = opt.fg; g.shadowBlur = 18; }
  g.fillText(text, 256, 68, 480);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// 하늘 (저녁노을 그라데이션)
export function skyDome(top, mid, bottom) {
  const geo = new THREE.SphereGeometry(1800, 24, 12);
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, mid: { value: new THREE.Color(mid) }, bot: { value: new THREE.Color(bottom) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = h > 0.08 ? mix(mid, top, smoothstep(0.08, 0.6, h)) : mix(bot, mid, smoothstep(-0.05, 0.08, h)); gl_FragColor = vec4(c,1.0); }' });
  const m = new THREE.Mesh(geo, mat); m.renderOrder = -10; m.frustumCulled = false; return m;
}
