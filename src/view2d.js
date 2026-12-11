// 2D 화면: 도트 인물(Actor), 소품, 효과, 그리고 한 장면 그리기
import { sheet, SW, SH } from './sprites.js';
import { chunk, CH, PPM, lightsList, textsList } from './render2d.js';

// 3D 시절 코드와 같은 모양(root.position.set / rotation.y / play / update)으로 쓰는 도트 인물
export class Actor {
  constructor(spec) {
    this.spec = spec; this.sheet = sheet(spec); this.state = 'idle'; this.st = 0; this.t = 0; this.ph = 0; this.combo = 0; this.expr = 'neutral';
    const self = this;
    this.root = { actor: self, visible: true, position: { x: 0, z: 0, set(x, y, z) { this.x = x; this.z = z; } }, rotation: { y: 0 } };
  }
  play(s) { if (this.state !== s) { this.state = s; this.st = 0; } }
  setExpr(e) { this.expr = e; }
  update(dt, speed = 0) { this.t += dt; this.st += dt; if (this.state === 'walk' || this.state === 'run') this.ph += dt * (this.state === 'run' ? 11 : 7) * Math.max(0.6, speed); }
  dir() { const y = this.root.rotation.y, dx = Math.sin(y), dz = Math.cos(y); if (Math.abs(dx) > Math.abs(dz) * 1.05) return dx < 0 ? 1 : 2; return dz >= 0 ? 0 : 3; }
  frame() {
    const s = this.state;
    if (s === 'walk' || s === 'run') return [1, 0, 2, 0][Math.floor(this.ph) % 4];
    if (s === 'punch') return this.st < 0.22 ? 3 : 0;
    if (s === 'kick') return this.st < 0.36 ? 4 : 0;
    if (s === 'hit') return 5;
    if (s === 'dodge') return 1;
    if (s === 'down') return 6;
    if (s === 'sing') return 7;
    return 0;
  }
}
// 소품·효과 (위치만 가진 가벼운 물건)
export function mkObj(kind, extra = {}) { return Object.assign({ kind, visible: true, position: { x: 0, z: 0, y: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, rotation: { y: 0 }, userData: {} }, extra); }

// ---------- 소품 그림 (한 번 그려서 재사용) ----------
const propCache = {};
function propImg(kind) {
  if (propCache[kind]) return propCache[kind];
  const c = document.createElement('canvas'), g = c.getContext('2d'); const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  if (kind === 'taxi') { c.width = 40; c.height = 26;
    R(1, 8, 38, 13, '#241a2c'); R(2, 9, 36, 11, '#f2c12e'); R(2, 17, 36, 3, '#c9971a'); R(9, 2, 20, 8, '#241a2c'); R(10, 3, 18, 7, '#f2c12e'); R(11, 4, 7, 5, '#8fb6cf'); R(20, 4, 7, 5, '#8fb6cf');
    R(15, 0, 8, 3, '#ffffff'); R(15, 0, 8, 1, '#241a2c'); for (const x of [6, 28]) { R(x, 19, 7, 6, '#241a2c'); R(x + 2, 21, 3, 2, '#777'); } R(36, 11, 2, 3, '#fff2c0'); R(2, 11, 2, 3, '#e84a3a');
    g.fillStyle = '#241a2c'; for (let x = 4; x < 36; x += 3) g.fillRect(x, 14, 2, 1); }
  if (kind === 'cart') { c.width = 30; c.height = 34;
    g.fillStyle = '#241a2c'; g.beginPath(); g.ellipse(15, 8, 15, 7, 0, 0, 7); g.fill(); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#ff7f9a'; g.beginPath(); g.moveTo(15, 8); g.arc(15, 8, 14, (i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2); g.fill(); }
    R(14, 8, 2, 14, '#ddd'); R(3, 19, 24, 11, '#241a2c'); R(4, 20, 22, 9, '#8a5a3a'); R(4, 20, 22, 2, '#f4ead2'); R(6, 24, 18, 4, '#fff1d6'); g.fillStyle = '#a0522d'; for (let x = 7; x < 23; x += 3) g.fillRect(x, 25, 2, 2);
    R(6, 29, 4, 4, '#241a2c'); R(20, 29, 4, 4, '#241a2c'); }
  propCache[kind] = c; return c;
}

// ---------- 장면 그리기 ----------
const NEON_FONT = '"Avenir Next","Segoe UI",system-ui,sans-serif';
export function render(ctx, W, H, S, cam, objs, opt) {
  // W,H: 캔버스 실제 픽셀, S: 도트 1칸의 크기(정수), cam: 카메라 중심(미터)
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  const cx = cam.x * PPM, cz = cam.z * PPM, left = Math.round(cx * S - W / 2), top = Math.round(cz * S - H / 2);
  const X = (wx) => Math.round(wx * S) - left, Y = (wz) => Math.round(wz * S) - top;
  const c0 = Math.floor(left / S / CH), c1 = Math.floor((left + W) / S / CH), r0 = Math.floor(top / S / CH), r1 = Math.floor((top + H) / S / CH);
  ctx.fillStyle = '#2a3a2a'; ctx.fillRect(0, 0, W, H);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) ctx.drawImage(chunk(0, c, r), c * CH * S - left, r * CH * S - top, CH * S, CH * S);
  // 그림자·바닥 효과
  for (const o of objs) { if (!o.visible) continue; const p = o.position;
    if (o.kind === 'ring') { ctx.globalAlpha = Math.max(0, Math.min(1, o.material ? o.material.opacity : 0.8)); ctx.strokeStyle = '#ff3040'; ctx.lineWidth = S * 1.5; ctx.beginPath(); ctx.ellipse(X(p.x * PPM), Y(p.z * PPM), 9 * S, 4 * S, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    if (o.actor) { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(X(p.x * PPM), Y(p.z * PPM), 6 * S, 2.5 * S, 0, 0, 7); ctx.fill(); }
  }
  // 위아래 순서대로 인물·소품
  const list = objs.filter((o) => o.visible && (o.actor || o.kind === 'prop')).sort((a, b) => a.position.z - b.position.z);
  for (const o of list) {
    const p = o.position, x = X(p.x * PPM), y = Y(p.z * PPM);
    if (o.kind === 'prop') { const im = propImg(o.userData.kind); ctx.drawImage(im, x - (im.width * S) / 2, y - im.height * S + 4 * S, im.width * S, im.height * S); continue; }
    const a = o.actor, f = a.frame(), d = a.dir(), sx = f * SW, sy = d * SH;
    if (f === 6) { ctx.save(); ctx.translate(x, y - 3 * S); ctx.rotate(d === 1 ? -Math.PI / 2 : Math.PI / 2); ctx.drawImage(a.sheet, 0, 0, SW, SH, (-SW / 2) * S, (-SH / 2) * S, SW * S, SH * S); ctx.restore(); continue; }
    const bob = (a.state === 'walk' || a.state === 'run') && f !== 0 ? -S : 0, lunge = a.state === 'punch' || a.state === 'kick' ? 2 : 0, ldx = d === 1 ? -lunge : d === 2 ? lunge : 0, ldy = d === 0 ? lunge : d === 3 ? -lunge : 0;
    if (a.state === 'dodge') ctx.globalAlpha = 0.6;
    ctx.drawImage(a.sheet, sx, sy, SW, SH, x - (SW / 2) * S + ldx * S, y - (SH - 1) * S + bob + ldy * S, SW * S, SH * S);
    ctx.globalAlpha = 1;
    if (a.state === 'sing' && Math.floor(a.t * 2) % 2 === 0) { ctx.fillStyle = '#ffd35a'; ctx.font = `bold ${7 * S}px sans-serif`; ctx.fillText('♪', x + 6 * S, y - (SH + 2) * S + Math.sin(a.t * 3) * 2 * S); }
  }
  for (let r = r0; r <= r1 + 1; r++) for (let c = c0; c <= c1; c++) ctx.drawImage(chunk(1, c, r), c * CH * S - left, r * CH * S - top, CH * S, CH * S);
  // 효과 (반짝임, 목표 표시)
  for (const o of objs) { if (!o.visible) continue; const p = o.position;
    if (o.kind === 'spark') { const k = o.t / 0.22; ctx.globalAlpha = Math.max(0, 1 - k); ctx.fillStyle = '#fff2a0'; const rr = (3 + k * 10) * S, x = X(p.x * PPM), y = Y(p.z * PPM) - 12 * S;
      ctx.beginPath(); for (let i = 0; i < 8; i++) { const an = (i / 8) * Math.PI * 2, rad = i % 2 ? rr * 0.4 : rr; ctx.lineTo(x + Math.cos(an) * rad, y + Math.sin(an) * rad); } ctx.fill(); ctx.globalAlpha = 1; }
    if (o.kind === 'marker') { const x = X(p.x * PPM), y = Y(p.z * PPM) - (o.h || 30) * S + Math.sin(opt.clock * 4) * 2 * S;
      ctx.fillStyle = '#241a2c'; ctx.beginPath(); ctx.moveTo(x - 6 * S, y - 7 * S); ctx.lineTo(x + 6 * S, y - 7 * S); ctx.lineTo(x, y + 2 * S); ctx.fill();
      ctx.fillStyle = '#ffc35a'; ctx.beginPath(); ctx.moveTo(x - 4.5 * S, y - 6 * S); ctx.lineTo(x + 4.5 * S, y - 6 * S); ctx.lineTo(x, y); ctx.fill(); }
  }
  // 저녁 노을빛 + 불빛
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = opt.tint || '#d9c2e6'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter';
  const vx0 = left / S / PPM - 10, vx1 = (left + W) / S / PPM + 10, vz0 = top / S / PPM - 10, vz1 = (top + H) / S / PPM + 10;
  for (const L of lightsList()) { if (L.x < vx0 || L.x > vx1 || L.z < vz0 || L.z > vz1) continue; const x = X(L.x * PPM), y = Y(L.z * PPM), rad = L.r * PPM * S;
    const gr = ctx.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, L.c + '0.38)'); gr.addColorStop(1, L.c + '0)'); ctx.fillStyle = gr; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  ctx.globalCompositeOperation = 'source-over';
  // 간판 글씨 (또렷하게 화면 해상도로)
  for (const T of textsList()) {
    let x, z; if (T.k === 'shop') { x = (T.B.x0 + T.B.x1) / 2; z = T.B.z1 - 2.3; } else { x = T.x; z = T.z; }
    if (x < vx0 || x > vx1 || z < vz0 || z > vz1) continue; const sx = X(x * PPM), sy = Y(z * PPM);
    if (T.k === 'street') { ctx.font = `bold ${3.4 * S}px ${NEON_FONT}`; const w = ctx.measureText(T.t).width + 3 * S; ctx.fillStyle = '#1f4a8a'; ctx.fillRect(sx - w / 2, sy - 22 * S, w, 5 * S); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(T.t, sx, sy - 18.3 * S); ctx.fillStyle = '#1d1a22'; ctx.fillRect(sx - S / 2, sy - 17 * S, S, 17 * S); }
    else if (T.k === 'shop') { ctx.font = `800 ${4.6 * S}px ${NEON_FONT}`; const w = ctx.measureText(T.t).width + 6 * S; ctx.fillStyle = '#2a1840'; ctx.fillRect(sx - w / 2, sy - 4 * S, w, 7 * S); ctx.strokeStyle = '#d8b45a'; ctx.lineWidth = S * 0.6; ctx.strokeRect(sx - w / 2, sy - 4 * S, w, 7 * S); ctx.fillStyle = '#ffd98a'; ctx.textAlign = 'center'; ctx.fillText(T.t, sx, sy + 1.6 * S); }
    else { const on = Math.sin(opt.clock * 2 + x) > -0.92; ctx.font = `800 ${6 * S}px ${NEON_FONT}`; ctx.textAlign = 'center'; const bw = ctx.measureText(T.t).width + 6 * S; ctx.fillStyle = 'rgba(20,12,30,.85)'; ctx.fillRect(sx - bw / 2, sy - 7 * S, bw, 9 * S); ctx.strokeStyle = T.c; ctx.lineWidth = S * 0.7; ctx.strokeRect(sx - bw / 2, sy - 7 * S, bw, 9 * S); ctx.shadowColor = T.c; ctx.shadowBlur = on ? 6 * S : 0; ctx.fillStyle = on ? '#ffffff' : T.c; ctx.fillText(T.t, sx, sy); ctx.fillStyle = T.c; ctx.globalAlpha = 0.6; ctx.fillText(T.t, sx, sy); ctx.globalAlpha = 1; ctx.shadowBlur = 0; }
  }
  ctx.textAlign = 'left';
}
