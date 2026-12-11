// 도트 캐릭터: 인물 설계도(색·머리 모양)로 16x24 픽셀 걷기 그림을 코드로 그려요 (4방향 x 3동작 + 특수 동작)
//  방향: 0 아래(정면) 1 왼쪽 2 오른쪽 3 위(뒷모습) · 동작: 0 서기 1·2 걸음 3 주먹 4 발차기 5 맞음 6 쓰러짐 7 노래
export const SW = 18, SH = 27; // 테두리 여유 포함
const OUT = [36, 26, 44, 255];
const hex = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255, 255];
const shade = (c, k) => [Math.round(c[0] * k), Math.round(c[1] * k), Math.round(c[2] * k), 255];
const cache = new Map();

function blank() { return { d: new Uint8ClampedArray(SW * SH * 4) }; }
function put(b, x, y, c) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= SW || y >= SH || !c) return; const i = (y * SW + x) * 4; b.d[i] = c[0]; b.d[i + 1] = c[1]; b.d[i + 2] = c[2]; b.d[i + 3] = c[3]; }
function rect(b, x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(b, x, y, c); }
function ell(b, cx, cy, rx, ry, c) { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy <= 1) put(b, x, y, c); } }
function outline(b) {
  const a = (x, y) => (x < 0 || y < 0 || x >= SW || y >= SH ? 0 : b.d[(y * SW + x) * 4 + 3]); const add = [];
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) add.push([x, y]);
  for (const [x, y] of add) put(b, x, y, OUT);
}
function mirror(b) { const o = blank(); for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) for (let k = 0; k < 4; k++) o.d[(y * SW + (SW - 1 - x)) * 4 + k] = b.d[(y * SW + x) * 4 + k]; return o; }

// 한 장 그리기 (dir 0/1/3, 오른쪽은 왼쪽을 뒤집어서)
function draw(sp, dir, act) {
  const b = blank(), C = sp.C, X = 1; // X: 테두리 여유
  const step = act === 1 ? 1 : act === 2 ? -1 : 0, bob = act === 1 || act === 2 ? 1 : 0, Y = 1 + (act === 5 ? 1 : 0);
  const side = dir === 1;
  // 다리
  const legY = 19 + Y, legH = 3;
  if (!side) { const lA = step > 0 ? -1 : 0, lB = step < 0 ? -1 : 0;
    if (act === 4) { rect(b, X + 5, legY, X + 7, legY + legH, C.bot); rect(b, X + 5, legY + legH + 1, X + 7, legY + legH + 1, C.shoe); rect(b, X + 9, legY - 2, X + 13, legY, C.bot); rect(b, X + 14, legY - 2, X + 15, legY, C.shoe); }
    else { rect(b, X + 5, legY, X + 7, legY + legH + lA, C.leg); rect(b, X + 5, legY + legH + 1 + lA, X + 7, legY + legH + 1 + lA, C.shoe);
      rect(b, X + 9, legY, X + 11, legY + legH + lB, C.leg); rect(b, X + 9, legY + legH + 1 + lB, X + 11, legY + legH + 1 + lB, C.shoe); } }
  else { if (act === 4) { rect(b, X + 7, legY, X + 9, legY + legH, C.leg); rect(b, X + 6, legY + legH + 1, X + 9, legY + legH + 1, C.shoe); rect(b, X + 1, legY - 2, X + 6, legY, C.leg); rect(b, X + 0, legY - 2, X + 1, legY, C.shoe); }
    else { const f = step * 2; rect(b, X + 7 + f, legY, X + 9 + f, legY + legH, C.leg); rect(b, X + 6 + f, legY + legH + 1, X + 9 + f, legY + legH + 1, C.shoe);
      if (step) { rect(b, X + 7 - f, legY, X + 9 - f, legY + legH, shade(C.leg, 0.8)); rect(b, X + 6 - f, legY + legH + 1, X + 9 - f, legY + legH + 1, shade(C.shoe, 0.8)); } } }
  // 몸통
  const by = 12 + Y + bob * 0;
  if (!side) { rect(b, X + 4, by, X + 12, by + 7, C.top); rect(b, X + 4, by + 6, X + 12, by + 7, shade(C.top, 0.85));
    if (sp.dress) { rect(b, X + 3, by + 5, X + 13, by + 8, C.top); rect(b, X + 3, by + 8, X + 13, by + 8, shade(C.top, 0.8)); }
    if (sp.vest) { rect(b, X + 4, by, X + 6, by + 6, C.vest); rect(b, X + 10, by, X + 12, by + 6, C.vest); }
    if (sp.tie && dir === 0) rect(b, X + 8, by, X + 8, by + 4, C.tie);
    if (sp.neckline && dir === 0) { put(b, X + 7, by, C.skin); put(b, X + 8, by, C.skin); put(b, X + 9, by, C.skin); put(b, X + 8, by + 1, C.skin); }
    // 팔
    const aL = act === 3 ? -3 : step, aR = act === 3 ? 0 : -step, arm = sp.sleeve === false ? C.skin : C.top;
    if (act === 7) { rect(b, X + 2, by + 1, X + 3, by + 5, arm); rect(b, X + 13, by, X + 14, by + 2, arm); put(b, X + 13, by - 1, C.skin); put(b, X + 12, by - 2, [40, 40, 44, 255]); }
    else { rect(b, X + 2, by + 1 + Math.max(0, aL), X + 3, by + 5 + aL, arm); put(b, X + 2, by + 6 + aL, C.skin); put(b, X + 3, by + 6 + aL, C.skin);
      rect(b, X + 13, by + 1 + Math.max(0, aR), X + 14, by + 5 + aR, arm); put(b, X + 13, by + 6 + aR, C.skin); put(b, X + 14, by + 6 + aR, C.skin); }
    if (act === 3 && dir === 0) { rect(b, X + 7, by + 3, X + 9, by + 5, C.skin); }
  } else { rect(b, X + 5, by, X + 11, by + 7, C.top); rect(b, X + 5, by + 6, X + 11, by + 7, shade(C.top, 0.85));
    if (sp.dress) rect(b, X + 4, by + 5, X + 12, by + 8, C.top);
    if (sp.vest) rect(b, X + 5, by, X + 7, by + 6, C.vest);
    const arm = sp.sleeve === false ? C.skin : C.top;
    if (act === 3) { rect(b, X + 1, by + 2, X + 6, by + 3, arm); rect(b, X + 0, by + 2, X + 1, by + 3, C.skin); }
    else if (act === 7) { rect(b, X + 4, by + 1, X + 6, by + 2, arm); rect(b, X + 3, by - 1, X + 4, by + 1, C.skin); put(b, X + 3, by - 2, [40, 40, 44, 255]); }
    else { const s = step; rect(b, X + 7 - s, by + 1, X + 9 - s, by + 5, arm); rect(b, X + 7 - s, by + 6, X + 8 - s, by + 6, C.skin); } }
  // 머리
  const hy = 1 + Y + (bob ? 0 : 0), hx = X + 8, hc = hy + 6;
  const H = C.hair, Hd = shade(C.hair, 0.78), Hl = shade(C.hair, 1.25), st = sp.hairStyle;
  // 뒷머리(긴 머리)
  if (st === 'long' || st === 'curly') { if (dir === 3) ell(b, hx, hc + 4, st === 'curly' ? 8.2 : 6.4, st === 'curly' ? 7 : 8, Hd); else if (!side) { for (const k of [-1, 1]) ell(b, hx + k * (st === 'curly' ? 6.5 : 5), hc + 3, st === 'curly' ? 3.6 : 2.6, st === 'curly' ? 5.5 : 6, Hd); } else ell(b, hx + 3, hc + 3, 5, 6.5, Hd); }
  if (st === 'bob') ell(b, hx + (side ? 1 : 0), hc + 2, 6.8, 5.6, Hd);
  // 얼굴
  if (side) ell(b, hx - 0.5, hc, 5.6, 5.6, C.skin); else ell(b, hx, hc, 6, 5.8, C.skin);
  // 머리카락 윗부분
  if (st !== 'bald') {
    if (dir === 3) ell(b, hx, hc - 0.5, 6.4, 6.2, H);
    else if (st === 'curly') { ell(b, hx, hc - 4.2, 7.4, 3.2, H); for (const [ox, oy] of [[-8.3, 0], [8.3, 0], [-8.6, 3.5], [8.6, 3.5], [-6, -4.5], [6, -4.5], [0, -6.5], [-3, -6], [3, -6]]) ell(b, hx + ox + (side ? 1.5 : 0), hc + oy - 1, 2.2, 2.2, (ox + oy) % 2 ? H : Hl); rect(b, hx - 3, hc - 2, hx + 2, hc - 2, H); if (!side) { put(b, hx - 3, hc - 5, Hl); put(b, hx + 2, hc - 6, Hl); } }
    else { ell(b, hx + (side ? 1 : 0), hc - 3.2, 6.3, 3.6, H);
      if (!side) { rect(b, hx - 6, hc - 3, hx - 5, hc + (st === 'short' || st === 'slick' || st === 'cap' ? 0 : 3), H); rect(b, hx + 5, hc - 3, hx + 6, hc + (st === 'short' || st === 'slick' || st === 'cap' ? 0 : 3), H);
        if (st === 'slick') { put(b, hx - 1, hc - 2, Hl); put(b, hx, hc - 2, Hl); } else rect(b, hx - 4, hc - 2, hx + 2, hc - 2, H); put(b, hx - 2, hc - 5, Hl); put(b, hx + 1, hc - 5, Hl); }
      else { rect(b, hx + 1, hc - 3, hx + 5, hc + (st === 'long' || st === 'bob' ? 4 : 1), H); put(b, hx + 3, hc - 5, Hl); } }
    if (st === 'ponytail') { if (dir === 3) ell(b, hx, hc + 5, 2, 3, H); else if (side) ell(b, hx + 6, hc + 1, 2, 3, H); else { put(b, hx + 6, hc + 1, H); put(b, hx + 7, hc + 2, H); } }
  }
  if (st === 'cap' || sp.hat) { const hc2 = sp.hatCol || C.hair; ell(b, hx + (side ? 0.5 : 0), hc - 3.4, 6.2, 3.4, hc2);
    if (sp.hat === 'fedora') { rect(b, hx - 8, hc - 2, hx + 8, hc - 2, hc2); rect(b, hx - 5, hc - 3, hx + 5, hc - 3, [150, 40, 40, 255]); }
    else if (dir === 0) rect(b, hx - 5, hc - 1, hx + 5, hc - 1, shade(hc2, 0.8)); else if (side) rect(b, hx - 7, hc - 1, hx - 2, hc - 1, shade(hc2, 0.8)); }
  // 얼굴 이목구비
  if (dir === 0) {
    const ey = hc + 1, eC = C.eyeDark, closed = act === 6;
    for (const ex of [hx - 3, hx + 2]) { if (closed) rect(b, ex, ey + 1, ex + 1, ey + 1, eC); else { rect(b, ex, ey, ex + 1, ey + 1, eC); put(b, ex + (sp.female ? 1 : 0), ey, sp.female ? [255, 255, 255, 255] : C.eye); } }
    if (sp.female) { put(b, hx - 4, ey + 2, [240, 130, 140, 255]); put(b, hx + 4, ey + 2, [240, 130, 140, 255]); }
    if (sp.beard) { rect(b, hx - 3, hc + 3, hx + 3, hc + 5, C.beard); put(b, hx, hc + 3, C.skin); }
    if (sp.mustache) rect(b, hx - 2, hc + 3, hx + 1, hc + 3, C.beard);
    if (sp.glasses) { rect(b, hx - 4, ey - 1, hx - 1, ey - 1, [80, 80, 110, 255]); rect(b, hx + 1, ey - 1, hx + 4, ey - 1, [80, 80, 110, 255]); }
    if (act === 7) put(b, hx, hc + 3, [160, 50, 60, 255]);
    if (sp.earrings) { put(b, hx - 6, hc + 3, C.ear); put(b, hx + 6, hc + 3, C.ear); }
  } else if (side) {
    put(b, hx - 4, hc + 1, C.eyeDark); put(b, hx - 4, hc + 2, C.eyeDark); if (sp.female) put(b, hx - 3, hc + 3, [240, 130, 140, 255]);
    if (sp.beard) rect(b, hx - 5, hc + 3, hx - 1, hc + 5, C.beard);
    if (sp.earrings) put(b, hx + 1, hc + 3, C.ear);
  }
  outline(b);
  return b;
}
function specColors(sp) {
  return { skin: hex(sp.skin), hair: hex(sp.hair), top: hex(sp.top), bot: hex(sp.bottom || sp.top), leg: hex(sp.dress ? sp.skin : sp.bottom || 0x2c2f3a), shoe: hex(sp.shoes || 0x2a2530),
    vest: hex(sp.vest || 0), tie: hex(sp.tie || 0), eye: hex(sp.eye || 0x3a2618), eyeDark: [30, 22, 34, 255], beard: hex(sp.beard || 0xdddddd), ear: hex(sp.earrings || 0xffd36a) };
}
// 인물 한 명의 그림판 (가로: 동작 8칸, 세로: 방향 4줄)
export function sheet(sp) {
  const key = JSON.stringify(sp); if (cache.has(key)) return cache.get(key);
  const s = Object.assign({}, sp); s.C = specColors(sp); if (s.hatCol) s.hatCol = hex(s.hatCol);
  const cv = document.createElement('canvas'); cv.width = SW * 8; cv.height = SH * 4; const g = cv.getContext('2d');
  for (let a = 0; a < 8; a++) for (const dir of [0, 1, 3]) {
    let b = draw(s, dir, a === 6 ? 0 : a), row = dir === 3 ? 3 : dir;
    const im = new ImageData(b.d, SW, SH); g.putImageData(im, a * SW, row * SH);
    if (dir === 1) { const m = mirror(b); g.putImageData(new ImageData(m.d, SW, SH), a * SW, 2 * SH); }
  }
  cache.set(key, cv); return cv;
}
