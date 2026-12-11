// 사람 캐릭터: 도형을 조합한 만화풍 3D + 코드로 그린 얼굴 텍스처. 관절을 숫자로 움직여 동작을 만들어요.
import * as THREE from '../vendor/three.module.js';
import { toon } from './util.js';

const OUT = new THREE.MeshBasicMaterial({ color: 0x1b1428, side: THREE.BackSide });
const faceCache = {};
function hex(c) { return '#' + new THREE.Color(c).getHexString(); }

// ---------- 얼굴 그리기 ----------
export function faceTex(spec, expr = 'neutral') {
  const key = JSON.stringify([spec.eye, spec.female, spec.elder, spec.lash, expr, spec.beard]);
  if (faceCache[key]) return faceCache[key];
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const eyeC = hex(spec.eye || 0x4a2f1f), F = spec.female;
  const eye = (x, side) => {
    const y = 132, w = F ? 30 : 26, h = F ? 38 : 32;
    if (expr === 'happy') { g.strokeStyle = '#1d1420'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(x, y + 8, w * 0.75, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); return; }
    if (expr === 'hurt') { g.strokeStyle = '#1d1420'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - w * 0.7, y - 10 * side * 0); g.lineTo(x + w * 0.7, y + 6); g.moveTo(x - w * 0.7, y + 6); g.lineTo(x + w * 0.7, y - 6); g.stroke(); return; }
    const hh = expr === 'angry' ? h * 0.7 : expr === 'surprised' ? h * 1.1 : h;
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, w, hh, 0, 0, Math.PI * 2); g.fill();
    const gr = g.createLinearGradient(0, y - hh, 0, y + hh); gr.addColorStop(0, '#120c14'); gr.addColorStop(0.55, eyeC); gr.addColorStop(1, '#ffe7b0');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y + 2, w * 0.72, hh * 0.86, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#120c14'; g.beginPath(); g.ellipse(x, y + 2, w * 0.3, hh * 0.38, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - w * 0.28, y - hh * 0.35, w * 0.22, hh * 0.2, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(x + w * 0.3, y + hh * 0.35, w * 0.1, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#1d1420'; g.lineWidth = F ? 7 : 5; g.lineCap = 'round'; g.beginPath(); g.ellipse(x, y, w * 1.02, hh * 1.02, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    if (F) { g.lineWidth = 4; g.beginPath(); g.moveTo(x + side * w * 0.95, y - hh * 0.55); g.lineTo(x + side * w * 1.35, y - hh * 0.95); g.stroke(); }
  };
  eye(84, -1); eye(172, 1);
  // 눈썹
  g.strokeStyle = spec.elder ? '#cfcfcf' : '#2a1c18'; g.lineWidth = F ? 5 : 8; g.lineCap = 'round';
  const bt = expr === 'angry' ? 14 : expr === 'hurt' || expr === 'sad' ? -12 : expr === 'surprised' ? -6 : 0, by = expr === 'surprised' ? 72 : 84;
  g.beginPath(); g.moveTo(56, by - bt * 0.2); g.lineTo(108, by + bt * 0.6); g.moveTo(148, by + bt * 0.6); g.lineTo(200, by - bt * 0.2); g.stroke();
  // 볼 터치
  if (F || expr === 'happy') { g.fillStyle = 'rgba(255,110,120,.28)'; g.beginPath(); g.ellipse(70, 182, 22, 11, 0, 0, Math.PI * 2); g.ellipse(186, 182, 22, 11, 0, 0, Math.PI * 2); g.fill(); }
  // 코와 입
  g.strokeStyle = 'rgba(80,40,30,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(128, 168); g.lineTo(124, 182); g.stroke();
  g.strokeStyle = '#5a1f2a'; g.fillStyle = '#7a2534'; g.lineWidth = 5;
  if (expr === 'happy') { g.beginPath(); g.moveTo(106, 205); g.quadraticCurveTo(128, 232, 150, 205); g.closePath(); g.fill(); }
  else if (expr === 'angry') { g.beginPath(); g.moveTo(108, 214); g.quadraticCurveTo(128, 204, 148, 214); g.stroke(); }
  else if (expr === 'surprised' || expr === 'hurt') { g.beginPath(); g.ellipse(128, 212, 9, 12, 0, 0, Math.PI * 2); g.fill(); }
  else { g.beginPath(); g.moveTo(112, 208); g.quadraticCurveTo(128, 216, 144, 208); g.stroke(); }
  if (spec.elder) { g.strokeStyle = 'rgba(60,30,20,.35)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(52, 150); g.lineTo(60, 162); g.moveTo(204, 150); g.lineTo(196, 162); g.moveTo(98, 194); g.quadraticCurveTo(92, 205, 98, 214); g.moveTo(158, 194); g.quadraticCurveTo(164, 205, 158, 214); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; faceCache[key] = t; return t;
}

function mesh(geo, mat, out, parent, k = 0.06) {
  const m = new THREE.Mesh(geo, mat); parent.add(m);
  if (out) { const o = new THREE.Mesh(geo, OUT); o.scale.setScalar(1 + k); m.add(o); }
  return m;
}
const cap = (r, l) => { const g = new THREE.CapsuleGeometry(r, l, 3, 8); g.translate(0, -l / 2 - r * 0.6, 0); return g; };

export class Human {
  constructor(spec) {
    this.spec = spec; const S = spec.scale || 1;
    const root = this.root = new THREE.Group(); root.userData.human = this;
    const body = this.body = new THREE.Group(); root.add(body); body.scale.setScalar(S);
    const skin = toon(spec.skin), top = toon(spec.top), bot = toon(spec.bottom), shoe = toon(spec.shoes || 0x2a2530), hair = toon(spec.hair);
    const hips = this.hips = new THREE.Group(); hips.position.y = 0.95; body.add(hips);
    const pel = mesh(new THREE.SphereGeometry(0.2, 14, 10), spec.dress ? top : bot, true, hips); pel.scale.set(1.25, 0.8, 0.95);
    const spine = this.spine = new THREE.Group(); hips.add(spine);
    const chestG = new THREE.CapsuleGeometry(0.2, 0.26, 4, 12); chestG.translate(0, 0.3, 0);
    const chest = this.chest = mesh(chestG, top, true, spine); chest.scale.set(spec.female ? 1.08 : 1.22, 1, 0.82);
    if (spec.vest) { const v = mesh(chestG, toon(spec.vest), false, spine); v.scale.set(spec.female ? 1.1 : 1.25, 0.86, 0.86); v.position.y = 0.02; }
    if (spec.tie) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.02), toon(spec.tie)); t.position.set(0, 0.38, 0.17); spine.add(t); }
    if (spec.dress) { const sk = mesh(new THREE.CylinderGeometry(0.22, 0.36, 0.52, 14, 1, true), top, true, hips); sk.position.y = -0.2; sk.material = top.clone(); sk.material.side = THREE.DoubleSide; }
    const neck = mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 8), skin, false, spine); neck.position.y = 0.6;
    const head = this.head = new THREE.Group(); head.position.y = 0.72; spine.add(head);
    const hg = new THREE.SphereGeometry(0.21, 20, 16); hg.scale(1, 1.06, 1); hg.translate(0, 0.17, 0);
    mesh(hg, skin, true, head, 0.05);
    const fg = new THREE.SphereGeometry(0.2125, 22, 16, Math.PI / 2 - 0.95, 1.9, 0.92, 1.25); fg.scale(1, 1.06, 1); fg.translate(0, 0.17, 0);
    this.faceMat = new THREE.MeshToonMaterial({ map: faceTex(spec), transparent: true, alphaTest: 0.02, gradientMap: skin.gradientMap }); this.faceMat.depthWrite = false;
    const face = new THREE.Mesh(fg, this.faceMat); face.renderOrder = 2; head.add(face);
    for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.05, 8, 6), skin, false, head); e.position.set(s * 0.205, 0.16, 0); e.scale.set(0.6, 1, 0.8); }
    this.hair(spec, head, hair);
    // 팔
    this.arm = []; for (const s of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(s * (spec.female ? 0.25 : 0.29), 0.5, 0); spine.add(sh);
      mesh(cap(0.07, 0.2), spec.sleeve === false ? skin : top, true, sh);
      const el = new THREE.Group(); el.position.y = -0.33; sh.add(el);
      mesh(cap(0.058, 0.18), spec.longSleeve ? top : skin, false, el);
      const hand = mesh(new THREE.SphereGeometry(0.07, 10, 8), skin, true, el); hand.position.y = -0.3;
      this.arm.push({ sh, el, s });
    }
    // 다리
    this.leg = []; for (const s of [-1, 1]) {
      const hp = new THREE.Group(); hp.position.set(s * 0.11, -0.02, 0); hips.add(hp);
      mesh(cap(0.09, 0.26), spec.dress ? skin : bot, true, hp);
      const kn = new THREE.Group(); kn.position.y = -0.43; hp.add(kn);
      mesh(cap(0.072, 0.26), spec.dress ? skin : bot, true, kn);
      const sh = mesh(new THREE.BoxGeometry(0.15, 0.11, 0.3), shoe, true, kn); sh.position.set(0, -0.43, 0.05);
      this.leg.push({ hp, kn, s });
    }
    if (spec.earrings) for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.01, 6, 12), new THREE.MeshBasicMaterial({ color: spec.earrings })); r.position.set(s * 0.21, 0.08, 0.01); head.add(r); }
    if (spec.mic) { const m = new THREE.Group(); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.18, 8), toon(0x222222)); const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), toon(0x888888)); b.position.y = 0.1; m.add(h, b); m.position.set(0, -0.36, 0.04); this.arm[1].el.add(m); this.micObj = m; }
    // 그림자
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.03; root.add(sh); this.shadow = sh;
    this.ph = 0; this.t = 0; this.state = 'idle'; this.st = 0; this.expr = 'neutral';
  }
  hair(spec, head, mat) {
    const st = spec.hairStyle, Y = 0.17;
    const capG = (r, t0, t1, p0 = 0, pl = Math.PI * 2) => { const g = new THREE.SphereGeometry(r, 18, 12, p0, pl, t0, t1); g.scale(1, 1.06, 1); g.translate(0, Y, 0); return g; };
    if (st === 'bald') return;
    if (st === 'cap') { mesh(capG(0.228, 0, 1.25), toon(spec.hatCol || 0xb03030), true, head, 0.04);
      const b = mesh(new THREE.BoxGeometry(0.3, 0.03, 0.2), toon(spec.hatCol || 0xb03030), true, head); b.position.set(0, Y + 0.12, 0.2); return; }
    mesh(capG(0.226, 0, st === 'slick' ? 1.15 : 1.05), mat, true, head, 0.04);
    mesh(capG(0.229, 0.6, st === 'short' || st === 'slick' ? 1.3 : 1.9, Math.PI, Math.PI), mat, true, head, 0.04);
    if (st === 'short' || st === 'slick') { // 앞머리 조금
      const f = mesh(capG(0.232, 0.55, 0.35, Math.PI / 2 - 0.9, 1.8), mat, false, head); f.position.z = 0.005; }
    if (st === 'bob' || st === 'ponytail' || st === 'long') {
      const f = mesh(capG(0.234, 0.5, 0.42, Math.PI / 2 - 1.0, 2.0), mat, false, head);
      for (const s of [-1, 1]) { const side = mesh(new THREE.CapsuleGeometry(0.07, st === 'long' ? 0.36 : 0.16, 4, 8), mat, true, head); side.position.set(s * 0.2, st === 'long' ? 0.0 : 0.06, -0.02); }
      if (st === 'ponytail') { const p = mesh(new THREE.CapsuleGeometry(0.075, 0.3, 4, 8), mat, true, head); p.position.set(0, 0.12, -0.26); p.rotation.x = 0.5; }
      if (st === 'long') { const b = mesh(new THREE.CapsuleGeometry(0.17, 0.3, 4, 10), mat, true, head); b.position.set(0, -0.02, -0.1); b.scale.set(1.2, 1, 0.6); }
      void f;
    }
    if (st === 'curly') { // 풍성한 곱슬머리: 작은 공 여러 개
      const pts = [];
      for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI * 2 * 3.1, t = i / 46;
        const yy = 0.36 - t * 0.48, rr = 0.2 + Math.sin(t * Math.PI) * 0.1; const ang = a % (Math.PI * 2);
        if (Math.sin(ang) > 0.55 && yy < 0.25) continue; // 얼굴 앞은 비움
        pts.push([Math.cos(ang) * rr, yy, Math.sin(ang) * rr - 0.04, 0.085 + (i % 3) * 0.012]); }
      const geo = new THREE.IcosahedronGeometry(1, 1);
      const im = new THREE.InstancedMesh(geo, mat, pts.length), om = new THREE.InstancedMesh(geo, OUT, pts.length), o = new THREE.Object3D();
      pts.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.scale.setScalar(p[3]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); o.scale.setScalar(p[3] * 1.12); o.updateMatrix(); om.setMatrixAt(i, o.matrix); });
      head.add(om, im);
    }
    if (spec.beard) { const b = new THREE.SphereGeometry(0.216, 18, 10, Math.PI / 2 - 1.0, 2.0, 1.75, 0.85); b.scale(1, 1.06, 1); b.translate(0, Y, 0); mesh(b, toon(spec.beard), false, head); }
    if (spec.hat === 'fedora') { const hc = toon(spec.hatCol || 0x3a2f2a);
      const cr = mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.17, 14), hc, true, head, 0.04); cr.position.y = Y + 0.24;
      const br = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.025, 18), hc, true, head, 0.03); br.position.y = Y + 0.16;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.202, 0.205, 0.04, 14), toon(0x8a2a2a)); band.position.y = Y + 0.18; head.add(band); }
  }
  setExpr(e) { if (e === this.expr) return; this.expr = e; this.faceMat.map = faceTex(this.spec, e); this.faceMat.needsUpdate = true; }
  play(state) { if (this.state !== state) { this.state = state; this.st = 0; } }
  update(dt, speed = 0) {
    this.t += dt; this.st += dt; const s = this.state, st = this.st, T = this.t;
    const A = this.arm, Lg = this.leg; let bob = 0, lean = 0, twist = 0;
    const set = (o, x = 0, z = 0) => { o.rotation.x = x; o.rotation.z = z; };
    this.root.rotation.x = 0; this.body.position.y = 0; this.body.rotation.x = 0;
    if (s === 'walk' || s === 'run') {
      const run = s === 'run'; this.ph += dt * (run ? 11 : 7.5) * Math.max(0.6, speed);
      const a = Math.sin(this.ph), amp = run ? 0.95 : 0.55;
      Lg.forEach((l, i) => { const v = i ? -a : a; set(l.hp, -v * amp); set(l.kn, Math.max(0, v) * (run ? 1.3 : 0.7)); });
      A.forEach((r, i) => { const v = i ? a : -a; set(r.sh, -v * amp * 0.9, r.s * 0.08); set(r.el, run ? -1.2 : -0.35); });
      bob = Math.abs(Math.cos(this.ph)) * (run ? 0.07 : 0.035); lean = run ? 0.22 : 0.05;
    } else if (s === 'punch') {
      const k = Math.min(1, st / 0.12), back = st > 0.2 ? Math.max(0, 1 - (st - 0.2) / 0.15) : 1, i = this.combo % 2;
      Lg.forEach((l, j) => { set(l.hp, j ? 0.35 : -0.35); set(l.kn, 0.35); });
      A.forEach((r, j) => { if (j === i) { set(r.sh, -1.55 * k * back, 0); set(r.el, -0.15); } else { set(r.sh, -0.9, r.s * 0.2); set(r.el, -1.9); } });
      twist = (i ? -0.45 : 0.45) * k * back; bob = -0.05;
    } else if (s === 'kick') {
      const k = Math.min(1, st / 0.15), back = st > 0.3 ? Math.max(0, 1 - (st - 0.3) / 0.18) : 1;
      set(Lg[1].hp, -1.6 * k * back); set(Lg[1].kn, 0.1); set(Lg[0].hp, 0.15); set(Lg[0].kn, 0.25);
      A.forEach((r) => { set(r.sh, -0.6, r.s * 0.5); set(r.el, -1.6); }); lean = -0.35 * k * back;
    } else if (s === 'dodge') {
      const k = Math.sin(Math.min(1, st / 0.35) * Math.PI); Lg.forEach((l) => { set(l.hp, -1.1 * k); set(l.kn, 1.8 * k); }); A.forEach((r) => { set(r.sh, -1.2 * k, r.s * 0.3); set(r.el, -1.5 * k); });
      lean = 0.7 * k; bob = -0.35 * k;
    } else if (s === 'hit') {
      const k = Math.max(0, 1 - st / 0.35); lean = -0.45 * k; A.forEach((r) => { set(r.sh, 0.4 * k, r.s * 0.6 * k); set(r.el, -0.4); }); Lg.forEach((l) => { set(l.hp, 0); set(l.kn, 0.2 * k); });
    } else if (s === 'down') {
      const k = Math.min(1, st / 0.4); this.body.rotation.x = -Math.PI / 2 * k; this.body.position.y = 0.18 * k; A.forEach((r) => { set(r.sh, -0.3, r.s * 1.2); set(r.el, -0.3); }); Lg.forEach((l, j) => { set(l.hp, j ? 0.2 : -0.2); set(l.kn, 0.4); });
    } else if (s === 'sing') {
      const sw = Math.sin(T * 2.2); set(A[1].sh, -1.15, -0.15); set(A[1].el, -1.75); set(A[0].sh, -0.3 + Math.sin(T * 1.1) * 0.2, -0.5 - sw * 0.1); set(A[0].el, -0.6);
      Lg.forEach((l, j) => { set(l.hp, j ? 0.05 : -0.05); set(l.kn, 0.05 + Math.max(0, sw) * 0.12 * (j ? 1 : 0)); }); twist = sw * 0.12; bob = Math.max(0, sw) * 0.02;
    } else if (s === 'guard') {
      A.forEach((r) => { set(r.sh, -1.2, r.s * 0.25); set(r.el, -2.0); }); Lg.forEach((l, j) => { set(l.hp, j ? 0.3 : -0.3); set(l.kn, 0.4); }); bob = -0.06 + Math.sin(T * 6) * 0.015;
    } else { // 서 있기 (숨쉬기 + 대화 몸짓)
      const br = Math.sin(T * 1.8);
      Lg.forEach((l) => { set(l.hp, 0); set(l.kn, 0); });
      if (s === 'talk') { set(A[0].sh, -0.4 + Math.sin(T * 2.3) * 0.25, -0.15); set(A[0].el, -0.9 + Math.sin(T * 3.1) * 0.3); set(A[1].sh, 0.05, 0.12); set(A[1].el, -0.15); }
      else if (s === 'wave') { set(A[1].sh, -2.6, -0.3); set(A[1].el, -0.4 + Math.sin(T * 9) * 0.4); set(A[0].sh, 0.05, -0.1); set(A[0].el, -0.1); }
      else if (s === 'cross') { A.forEach((r) => { set(r.sh, -0.55, r.s * -0.25); set(r.el, -1.9); }); }
      else A.forEach((r) => { set(r.sh, 0.05 + br * 0.02, r.s * 0.1); set(r.el, -0.12); });
      bob = br * 0.008;
    }
    this.hips.position.y = 0.95 + bob; this.spine.rotation.x = lean; this.spine.rotation.y = twist; this.hips.rotation.y = -twist * 0.4;
    this.head.rotation.x = -lean * 0.5;
  }
}

// ---------- 등장인물 설계도 ----------
export const CAST = {
  me: { skin: 0xf1c9a5, hair: 0x18141c, hairStyle: 'short', eye: 0x3a2618, top: 0x3d5a80, bottom: 0x2c2f3a, shoes: 0xf2f2f2 },
  claire: { female: true, skin: 0x8a5636, hair: 0x231512, hairStyle: 'curly', eye: 0x9a6420, top: 0xe8a93a, dress: true, shoes: 0x6b2f2a, earrings: 0xffd36a, sleeve: false, scale: 0.96 },
  earl: { elder: true, skin: 0x5a3826, hair: 0xe9e6e0, hairStyle: 'short', beard: 0xe9e6e0, hat: 'fedora', hatCol: 0x3a2f2a, top: 0xe8dcc8, vest: 0x6b2f3a, bottom: 0x3a3440, longSleeve: true },
  vincent: { skin: 0xf0d0b6, hair: 0x4a3120, hairStyle: 'slick', eye: 0x3f6a5a, top: 0x2a2a33, tie: 0x8a1f2a, bottom: 0x2a2a33, longSleeve: true, shoes: 0x111111 },
  thug1: { skin: 0xd9a77f, hair: 0x2a2a2a, hairStyle: 'cap', hatCol: 0x2b2b2b, top: 0x5a6a3a, bottom: 0x2c2c34, eye: 0x332211 },
  thug2: { skin: 0x6b4430, hair: 0x111111, hairStyle: 'short', top: 0x7a2a2a, bottom: 0x24242c, eye: 0x221a12, scale: 1.08 },
  thug3: { skin: 0xf2d2b5, hair: 0xa06a3a, hairStyle: 'short', top: 0x3a4a6a, bottom: 0x3a3440, eye: 0x335577 },
  luis: { skin: 0xc8916a, hair: 0x1c1410, hairStyle: 'short', hat: 'fedora', hatCol: 0x2a2f3a, top: 0xf2e3b5, bottom: 0x3a3440 },
  odette: { female: true, elder: true, skin: 0x6a4430, hair: 0xd8d4cc, hairStyle: 'bob', top: 0x6f9fd8, dress: true, shoes: 0x3a2f2a, sleeve: false },
};
export function npcSpec(seed) {
  const r = (n) => { seed = (seed * 9301 + 49297) % 233280; return Math.floor((seed / 233280) * n); };
  const skins = [0xf1c9a5, 0xd9a77f, 0xb07a55, 0x8a5636, 0x5a3826, 0xf2d2b5], hairs = [0x1c1410, 0x4a3120, 0x8a5a30, 0xd8b060, 0x111111, 0xa04a2a];
  const tops = [0xd9534f, 0x5bc0de, 0xf0ad4e, 0x6f9fd8, 0x9b6bd6, 0x5fd3a0, 0xf4f1ea, 0x2c3e50, 0xe86a8a], f = r(2) === 0;
  return { female: f, skin: skins[r(6)], hair: hairs[r(6)], hairStyle: f ? ['bob', 'ponytail', 'long', 'curly'][r(4)] : ['short', 'short', 'cap', 'slick', 'bald'][r(5)], hatCol: tops[r(9)], top: tops[r(9)], bottom: [0x2c2f3a, 0x3a5a8a, 0x5a4a3a, 0x2a2a2a][r(4)], dress: f && r(3) === 0, eye: [0x3a2618, 0x335577, 0x3f6a5a][r(3)], scale: 0.92 + r(10) * 0.015, sleeve: r(2) === 0 };
}
