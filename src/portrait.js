// 대화 초상화: 애니메이션풍 상반신을 SVG로 그려요 (이미지 파일 없음, 데이터 0)
const P = {
  claire: { name: 'Claire', female: true, skin: '#f3d3bd', shade: '#d9ab90', hair: '#a8744c', hairHi: '#d6a679', style: 'long', eye: '#8fae3a', cloth: '#eaa83a', cloth2: '#b97d1c', neck: 'v', earrings: '#ffd36a', lips: '#b04857' },
  earl: { name: 'Earl', elder: true, skin: '#5d3a27', shade: '#452a1c', hair: '#ebe8e2', hairHi: '#ffffff', style: 'short', eye: '#5a3a22', cloth: '#e6dac6', cloth2: '#6b2f3a', vest: true, beard: '#ebe8e2', hat: '#3a2f2a', lips: '#6a3a30' },
  vincent: { name: 'Vincent', skin: '#f0cfb4', shade: '#d6a98a', hair: '#4a3120', hairHi: '#7a5536', style: 'slick', eye: '#3f7a64', cloth: '#2a2a33', cloth2: '#1b1b22', suit: true, tie: '#8a1f2a', lips: '#b0705f', stubble: true },
  thug: { name: 'Thug', skin: '#d9a77f', shade: '#b9855f', hair: '#2a2a2a', hairHi: '#444', style: 'cap', cap: '#2b2b2b', eye: '#3a2a1a', cloth: '#5a6a3a', cloth2: '#3e4a28', hood: true, lips: '#a0604f', scar: true },
  luis: { name: 'Luis', skin: '#c8916a', shade: '#a8714c', hair: '#1c1410', hairHi: '#3a2a20', style: 'short', eye: '#3a2618', cloth: '#f2e3b5', cloth2: '#c9b98a', mustache: '#1c1410', lips: '#9a5a48' },
  odette: { name: 'Ms. Odette', female: true, elder: true, skin: '#6a4430', shade: '#4f3022', hair: '#d9d5cd', hairHi: '#ffffff', style: 'bob', eye: '#4a2f1f', cloth: '#6f9fd8', cloth2: '#4f7fb8', neck: 'round', earrings: '#e8e8f0', lips: '#8a4a48', glasses: true },
};
export const PORTRAITS = P;

function eyes(c, e) {
  const F = c.female, out = [];
  const L = 158, R = 242, Y = 238;
  for (const [x, s] of [[L, -1], [R, 1]]) {
    if (e === 'happy' || e === 'laugh') { out.push(`<path d="M${x - 22} ${Y + 4} Q${x} ${Y - 18} ${x + 22} ${Y + 4}" fill="none" stroke="#1d1420" stroke-width="6" stroke-linecap="round"/>`); continue; }
    const h = e === 'angry' || e === 'smirk' ? 16 : e === 'surprised' ? 27 : e === 'sad' || e === 'worried' ? 21 : 23, w = F ? 24 : 21;
    const top = e === 'angry' ? `M${x - w} ${Y - h * 0.3 + (s < 0 ? -2 : 6)} Q${x} ${Y - h - 4} ${x + w} ${Y - h * 0.3 + (s < 0 ? 6 : -2)}` : e === 'sad' || e === 'worried' ? `M${x - w} ${Y - h * 0.45 + (s < 0 ? 4 : -2)} Q${x} ${Y - h - 4} ${x + w} ${Y - h * 0.45 + (s < 0 ? -2 : 4)}` : `M${x - w} ${Y - h * 0.35} Q${x} ${Y - h - 6} ${x + w} ${Y - h * 0.35}`;
    out.push(`<path d="${top} Q${x + w * 0.9} ${Y + h} ${x} ${Y + h} Q${x - w * 0.9} ${Y + h} ${x - w} ${Y - h * 0.35}Z" fill="#fff"/>`);
    out.push(`<clipPath id="ec${s}"><path d="${top} Q${x + w * 0.9} ${Y + h} ${x} ${Y + h} Q${x - w * 0.9} ${Y + h} ${x - w} ${Y - h * 0.35}Z"/></clipPath>`);
    const ir = e === 'surprised' ? 12 : 16;
    out.push(`<g clip-path="url(#ec${s})"><ellipse cx="${x}" cy="${Y + 3}" rx="${ir}" ry="${ir * 1.28}" fill="url(#ir)"/><ellipse cx="${x}" cy="${Y + 4}" rx="${ir * 0.45}" ry="${ir * 0.6}" fill="#120c14"/>
      <ellipse cx="${x - 6}" cy="${Y - 7}" rx="5.5" ry="7" fill="#fff"/><circle cx="${x + 6}" cy="${Y + 11}" r="2.6" fill="#fff" opacity=".85"/></g>`);
    out.push(`<path d="${top}" fill="none" stroke="#1d1420" stroke-width="${F ? 6.5 : 5}" stroke-linecap="round"/>`);
    if (F) out.push(`<path d="M${x + s * w} ${Y - h * 0.4} l${s * 9} -9" stroke="#1d1420" stroke-width="4" stroke-linecap="round"/>`);
    out.push(`<path d="M${x - w * 0.7} ${Y + h - 1} Q${x} ${Y + h + 4} ${x + w * 0.7} ${Y + h - 1}" fill="none" stroke="#1d1420" stroke-width="1.8" opacity=".55"/>`);
  }
  return out.join('');
}
function brows(c, e) {
  const col = c.elder ? '#d8d4cc' : '#2a1a14', w = c.female ? 4.5 : 7.5;
  const t = { angry: 12, smirk: 6, sad: -10, worried: -12, surprised: -6 }[e] || 0, y = e === 'surprised' ? 196 : 204;
  return `<path d="M132 ${y - t * 0.1} Q155 ${y - 10 - t * 0.3} 180 ${y + t * 0.8}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>
          <path d="M268 ${y - (e === 'smirk' ? -6 : t * 0.1)} Q245 ${y - 10 - t * 0.3} 220 ${y + t * 0.8}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
}
function mouth(c, e) {
  const l = c.lips;
  if (e === 'happy' || e === 'laugh' || e === 'smile2') return `<path d="M180 296 Q200 324 220 296 Z" fill="#7a2534" stroke="${l}" stroke-width="3" stroke-linejoin="round"/><path d="M188 306 Q200 316 212 306" fill="#e06a7a"/>`;
  if (e === 'smile' || e === 'blush') return `<path d="M182 298 Q200 312 218 298" fill="none" stroke="${l}" stroke-width="4.5" stroke-linecap="round"/>`;
  if (e === 'smirk') return `<path d="M184 302 Q204 306 220 292" fill="none" stroke="${l}" stroke-width="4.5" stroke-linecap="round"/>`;
  if (e === 'surprised') return `<ellipse cx="200" cy="304" rx="9" ry="12" fill="#7a2534"/>`;
  if (e === 'angry') return `<path d="M184 306 Q200 296 216 306" fill="none" stroke="${l}" stroke-width="4.5" stroke-linecap="round"/>`;
  if (e === 'sad' || e === 'worried') return `<path d="M186 306 Q200 299 214 306" fill="none" stroke="${l}" stroke-width="4" stroke-linecap="round"/>`;
  return `<path d="M186 301 Q200 306 214 301" fill="none" stroke="${l}" stroke-width="4" stroke-linecap="round"/>`;
}
function curls(cx, cy, rx, ry, n, r0, col, hi, seed) {
  let s = '', k = seed;
  for (let i = 0; i < n; i++) { k = (k * 9301 + 49297) % 233280; const a = (i / n) * Math.PI * 2, rr = r0 * (0.8 + (k / 233280) * 0.45);
    const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry; s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="${col}"/>`;
    if (hi && i % 2 === 0) s += `<path d="M${(x - rr * 0.5).toFixed(1)} ${(y - rr * 0.2).toFixed(1)} q${(rr * 0.4).toFixed(1)} ${(-rr * 0.6).toFixed(1)} ${(rr * 0.9).toFixed(1)} ${(-rr * 0.2).toFixed(1)}" fill="none" stroke="${hi}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`; }
  return s;
}
function hairBack(c) {
  if (c.style === 'curly') return `<g>${curls(200, 250, 138, 142, 26, 42, c.hair, null, 7)}${curls(200, 240, 112, 122, 20, 36, c.hair, c.hairHi, 3)}<ellipse cx="200" cy="250" rx="128" ry="142" fill="${c.hair}"/></g>`;
  if (c.style === 'bob') return `<path d="M100 230 Q96 120 200 108 Q304 120 300 230 L304 320 Q250 340 200 330 Q150 340 96 320 Z" fill="${c.hair}"/>`;
  if (c.style === 'long') return `<path d="M104 230 Q96 116 200 104 Q304 116 296 230 Q312 340 322 450 Q290 470 262 440 Q250 380 240 330 L160 330 Q150 380 138 440 Q110 470 78 450 Q88 340 104 230 Z" fill="${c.hair}"/><path d="M96 300 Q90 380 100 440 M304 300 Q310 380 300 440" fill="none" stroke="${c.hairHi}" stroke-width="5" opacity=".5" stroke-linecap="round"/>`;
  if (c.style === 'slick') return `<path d="M116 220 Q110 120 200 104 Q290 120 284 220 L280 250 L120 250 Z" fill="${c.hair}"/>`;
  return `<path d="M118 225 Q114 128 200 116 Q286 128 282 225 L278 240 L122 240 Z" fill="${c.hair}"/>`;
}
function hairFront(c) {
  if (c.style === 'curly') return `${curls(200, 136, 84, 18, 13, 21, c.hair, c.hairHi, 11)}<circle cx="118" cy="200" r="20" fill="${c.hair}"/><circle cx="282" cy="200" r="20" fill="${c.hair}"/>${curls(116, 262, 10, 40, 4, 20, c.hair, c.hairHi, 5)}${curls(284, 262, 10, 40, 4, 20, c.hair, c.hairHi, 9)}`;
  if (c.style === 'bob') return `<path d="M112 232 Q110 140 200 132 Q290 140 288 232 Q270 176 236 168 Q210 196 178 172 Q140 182 112 232 Z" fill="${c.hair}"/><path d="M140 160 Q200 140 262 160" fill="none" stroke="${c.hairHi}" stroke-width="5" opacity=".6" stroke-linecap="round"/>`;
  if (c.style === 'slick') return `<path d="M116 214 Q118 128 200 118 Q284 126 286 214 Q276 160 230 150 Q190 146 160 160 Q130 172 116 214 Z" fill="${c.hair}"/><path d="M150 140 Q200 120 262 146 M160 154 Q210 136 266 164" fill="none" stroke="${c.hairHi}" stroke-width="4" opacity=".7" stroke-linecap="round"/>`;
  if (c.style === 'cap') return `<path d="M112 200 Q114 112 200 106 Q286 112 288 200 Z" fill="${c.cap}"/><path d="M96 196 Q200 172 312 200 Q300 214 200 206 Q110 214 96 196 Z" fill="${c.cap}" stroke="#000" stroke-opacity=".25" stroke-width="2"/><circle cx="200" cy="112" r="6" fill="${c.cap}"/><path d="M118 214 Q120 204 132 202 M282 214 Q280 204 268 202" stroke="${c.hair}" stroke-width="8" stroke-linecap="round"/>`;
  return `<path d="M118 216 Q118 132 200 124 Q282 132 282 216 Q268 170 236 160 Q214 182 190 164 Q162 182 140 172 Q124 186 118 216 Z" fill="${c.hair}"/><path d="M146 150 Q200 132 256 152" fill="none" stroke="${c.hairHi}" stroke-width="4" opacity=".55" stroke-linecap="round"/>`;
}
function body(c) {
  let s = `<path d="M54 520 Q60 420 140 392 Q170 382 200 384 Q230 382 260 392 Q340 420 346 520 Z" fill="${c.cloth}"/>`;
  s += `<path d="M172 330 L172 386 Q200 404 228 386 L228 330 Z" fill="${c.skin}"/><path d="M172 340 Q200 362 228 340 L228 352 Q200 372 172 352 Z" fill="${c.shade}" opacity=".7"/>`;
  if (c.neck === 'v') s += `<path d="M142 394 Q200 470 258 394 Q232 386 200 386 Q168 386 142 394 Z" fill="${c.skin}"/><path d="M140 394 Q200 474 260 394" fill="none" stroke="${c.cloth2}" stroke-width="6"/><path d="M196 452 q4 6 8 0" stroke="#ffd36a" stroke-width="3" fill="none"/>`;
  if (c.neck === 'round') s += `<path d="M160 390 Q200 420 240 390" fill="${c.skin}" stroke="${c.cloth2}" stroke-width="5"/><path d="M150 400 Q200 440 250 400" fill="none" stroke="#f0f0f6" stroke-width="7" stroke-dasharray="2 9" stroke-linecap="round"/>`;
  if (c.vest) s += `<path d="M170 388 L200 420 L230 388 L250 392 L240 520 L160 520 L150 392 Z" fill="${c.cloth}"/><path d="M116 410 L168 392 L196 520 L88 520 Z" fill="${c.cloth2}"/><path d="M284 410 L232 392 L204 520 L312 520 Z" fill="${c.cloth2}"/><circle cx="182" cy="462" r="4" fill="#d8b060"/><circle cx="186" cy="494" r="4" fill="#d8b060"/>`;
  if (c.suit) s += `<path d="M178 388 L200 440 L222 388 Z" fill="#f2f2f2"/><path d="M194 400 L206 400 L210 470 L200 486 L190 470 Z" fill="${c.tie}"/><path d="M140 400 L178 388 L200 470 L150 520 L96 520 Z" fill="${c.cloth2}"/><path d="M260 400 L222 388 L200 470 L250 520 L304 520 Z" fill="${c.cloth2}"/><path d="M262 440 l20 -4 l2 8 l-20 3 Z" fill="#f2f2f2"/>`;
  if (c.hood) s += `<path d="M120 400 Q200 370 280 400 Q260 430 200 432 Q140 430 120 400 Z" fill="${c.cloth2}"/><path d="M186 432 L182 500 M214 432 L218 500" stroke="#ddd" stroke-width="4" stroke-linecap="round"/>`;
  if (!c.vest && !c.suit && !c.hood && !c.neck) s += `<path d="M168 388 L200 418 L232 388" fill="none" stroke="${c.cloth2}" stroke-width="7" stroke-linejoin="round"/><path d="M150 392 L176 386 L168 430 Z M250 392 L224 386 L232 430 Z" fill="${c.cloth2}"/>`;
  return s;
}
function face(c, e) {
  const male = !c.female;
  const shape = male ? 'M120 210 C120 128 280 128 280 210 C280 268 266 300 238 324 Q200 346 162 324 C134 300 120 268 120 210 Z' : 'M122 208 C122 126 278 126 278 208 C278 264 262 298 232 322 Q200 344 168 322 C138 298 122 264 122 208 Z';
  let s = `<ellipse cx="120" cy="240" rx="13" ry="22" fill="${c.shade}"/><ellipse cx="280" cy="240" rx="13" ry="22" fill="${c.shade}"/>`;
  s += `<path d="${shape}" fill="${c.skin}"/>`;
  s += `<path d="M122 214 Q200 196 278 214 L278 196 Q200 174 122 196 Z" fill="${c.shade}" opacity=".35"/>`;
  if (c.stubble) s += `<path d="M150 300 Q200 350 250 300 Q240 336 200 344 Q160 336 150 300 Z" fill="#7a5a48" opacity=".22"/>`;
  s += eyes(c, e) + brows(c, e);
  s += `<path d="M200 262 Q196 278 204 282" fill="none" stroke="${c.shade}" stroke-width="3" stroke-linecap="round"/>`;
  if (c.female || e === 'blush' || e === 'happy') { const o = e === 'blush' ? 0.55 : 0.28;
    s += `<ellipse cx="146" cy="282" rx="20" ry="9" fill="#ff6f7f" opacity="${o}"/><ellipse cx="254" cy="282" rx="20" ry="9" fill="#ff6f7f" opacity="${o}"/>`;
    if (e === 'blush') s += `<path d="M134 280 l6 -6 M146 280 l6 -6 M246 280 l6 -6 M258 280 l6 -6" stroke="#e04a5a" stroke-width="2.5" stroke-linecap="round"/>`; }
  if (c.elder) s += `<path d="M132 262 q6 10 0 18 M268 262 q-6 10 0 18 M176 290 q-6 6 -2 14 M224 290 q6 6 2 14" fill="none" stroke="${c.shade}" stroke-width="2.5" stroke-linecap="round"/>`;
  if (c.mustache) s += `<path d="M172 290 Q200 278 228 290 Q214 298 200 292 Q186 298 172 290 Z" fill="${c.mustache}"/>`;
  s += mouth(c, e);
  if (c.beard) s += `<path d="M134 268 Q138 330 200 350 Q262 330 266 268 Q256 310 226 318 Q200 296 174 318 Q144 310 134 268 Z" fill="${c.beard}"/><path d="M176 292 Q200 282 224 292 Q212 300 200 296 Q188 300 176 292 Z" fill="${c.beard}"/>`;
  if (c.scar) s += `<path d="M252 196 l14 26" stroke="#b06a5a" stroke-width="3" stroke-linecap="round"/>`;
  if (c.glasses) s += `<g fill="none" stroke="#5a4a6a" stroke-width="3.5"><circle cx="158" cy="240" r="27"/><circle cx="242" cy="240" r="27"/><path d="M185 238 Q200 230 215 238"/></g>`;
  if (e === 'sweat' || e === 'worried') s += `<path d="M284 180 q-8 14 0 20 q8 -6 0 -20 Z" fill="#9ad7ff"/>`;
  return s;
}
function hat(c) {
  if (!c.hat) return '';
  return `<path d="M88 176 Q200 148 312 176 Q300 196 200 188 Q100 196 88 176 Z" fill="${c.hat}"/><path d="M134 172 Q136 104 200 98 Q264 104 266 172 Q200 158 134 172 Z" fill="${c.hat}"/><path d="M136 160 Q200 146 264 160 L265 172 Q200 158 135 172 Z" fill="#8a2a2a"/><path d="M180 104 Q200 116 220 104" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="3"/>`;
}

export function portraitSVG(id, expr = 'neutral') {
  const c = P[id] || P.thug;
  return `<svg viewBox="0 0 400 500" xmlns="http://www.w3.org/2000/svg" aria-label="${c.name}">
  <defs><linearGradient id="ir" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140c14"/><stop offset=".55" stop-color="${c.eye}"/><stop offset="1" stop-color="#ffe2a8"/></linearGradient></defs>
  ${hairBack(c)}${body(c)}${face(c, expr)}${hairFront(c)}${hat(c)}
  ${c.earrings ? `<circle cx="112" cy="276" r="10" fill="none" stroke="${c.earrings}" stroke-width="4"/><circle cx="288" cy="276" r="10" fill="none" stroke="${c.earrings}" stroke-width="4"/>` : ''}
  </svg>`;
}
