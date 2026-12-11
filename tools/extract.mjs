// 게임 대본에서 영어 문장(말하는 사람별)과 단어 목록을 뽑아요 → tools/lines.json
import fs from 'fs';
const { STEPS, SMALLTALK } = await import('../src/story.js');
const NAME = 'Doyun', out = new Map(), words = new Set();
const fill = (s) => s.replace(/\{me\}/g, NAME);
const add = (who, en) => { if (!en) return; const t = fill(en); out.set(who + '|' + t, { who, text: t });
  for (const w of t.replace(/♪/g, '').split(/\s+/)) { const k = w.toLowerCase().replace(/[’]/g, "'").replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '').replace(/^'+|'+$/g, (m) => m); if (k && /[a-z]/.test(k)) words.add(k.replace(/^'(?!em)/, '').replace(/'$/, '')); } };
const walk = (arr, ctx = {}) => { for (const n of arr) {
  if (n.ch && !n.q) for (const o of n.ch) { add('me', o.en); if (o.re) add(o.re.s, o.re.en); if (o.then) walk(o.then, ctx); }
  else if (n.me) add('me', n.me);
  else if (n.en) { if (n.s === 'npc') { add('npc', n.en); add('npcm', n.en); } else add(n.s, n.en); } } };
const G = new Proxy({}, { get: (t, k) => k === 'say' ? (a) => { walk(a); return Promise.resolve(); } : k === 'spot' ? () => [0, 0] : k === 'player' ? { x: 0, z: 0, yaw: 0 } : k === 'npcs' ? {} : k === 'chase' || k === 'fight' ? () => Promise.resolve() : () => {} });
for (const s of STEPS) if (s.run) await s.run(G);
for (const t of SMALLTALK) walk(t.map((l) => (l.ch ? l : Object.assign({ s: 'npc' }, l))));
fs.writeFileSync(new URL('./lines.json', import.meta.url), JSON.stringify({ lines: [...out.values()], words: [...words].sort() }, null, 1));
console.log(out.size, 'lines', words.size, 'words');
