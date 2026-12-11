// 등장인물 설계도 (색, 머리 모양) — 도트 캐릭터와 3D 캐릭터가 같이 써요
// ---------- 등장인물 설계도 ----------
export const CAST = {
  me: { skin: 0xf1c9a5, hair: 0x18141c, hairStyle: 'short', eye: 0x3a2618, top: 0x3d5a80, bottom: 0x2c2f3a, shoes: 0xf2f2f2 },
  claire: { female: true, skin: 0xf0cdb4, hair: 0xa8744c, hairStyle: 'long', eye: 0x8fae3a, top: 0xe8a93a, dress: true, shoes: 0x6b2f2a, earrings: 0xffd36a, sleeve: false, scale: 0.96 },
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
