// 대화: 초상화 + 영어 대사(원어민 음성) + 한국어 도움 + 영어 선택지 + 듣기 확인
import { portraitSVG, PORTRAITS } from './portrait.js';
import { lookup, norm, PHRASES } from './dict.js';
let ART = {}; import('./art-index.js').then((m) => { ART = m.ART; }).catch(() => {});
const ALIAS = { smile2: 'smile', laugh: 'happy', smirk: 'smile', hurt: 'sad' };

const $ = (s) => document.querySelector(s);
let G = null;  // main.js가 넘겨주는 게임 상태 접근자
export function dialogInit(api) { G = api; }

// ---------- 음성 ----------
// 1순위: 미리 만든 AI 음성 파일 (audio/, 무료 오픈소스 Kokoro로 생성) · 2순위: 기기의 음성 합성(가장 자연스러운 목소리 골라서)
let voices = [];
function loadV() { try { voices = speechSynthesis.getVoices().filter((v) => /^en[-_]US/i.test(v.lang)); } catch (e) {} }
try { loadV(); speechSynthesis.onvoiceschanged = loadV; } catch (e) {}
const FEMALE = ['Ava', 'Zoe', 'Samantha', 'Allison', 'Susan', 'Nicky', 'Joelle', 'Jenny', 'Aria', 'Michelle', 'Google US English', 'Zira'];
const MALE = ['Evan', 'Nathan', 'Aaron', 'Tom', 'Alex', 'Guy', 'Davis', 'Christopher', 'Eric', 'Fred', 'Mark', 'David'];
const VOICE = { claire: ['f', 1.08, 1], odette: ['f', 0.95, 0.92], earl: ['m', 0.72, 0.88], vincent: ['m', 0.95, 0.98], thug: ['m', 0.78, 1.05], luis: ['m', 1.0, 1.0], me: ['m', 1.0, 1], npc: ['f', 1.0, 1], npcm: ['m', 1, 1] };
const GOOD = /Premium|Enhanced|Natural|Neural|Online/i;  // 고품질 음성 (아이폰: 설정에서 받은 '향상된' 음성, 엣지: Natural 음성)
function pickVoice(g) {
  const list = g === 'f' ? FEMALE : MALE, byName = (arr) => { for (const n of list) { const v = arr.find((v) => v.name.includes(n)); if (v) return v; } return null; };
  const good = voices.filter((v) => GOOD.test(v.name));
  return byName(good) || good[0] || byName(voices) || voices[0] || null;
}
function tts(text, who, slow) {
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); const [g, pitch, rate] = VOICE[who] || VOICE.npc; const v = pickVoice(g);
    u.lang = 'en-US'; u.pitch = v && GOOD.test(v.name) ? 1 : pitch; u.rate = (slow ? 0.62 : 0.94) * rate; if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) {}
}
export const hash = (s) => { let x = 0x811c9dc5; for (const c of s) { x ^= c.codePointAt(0); x = Math.imul(x, 16777619) >>> 0; } return x.toString(16).padStart(8, '0'); };
const aud = new Audio(); aud.preload = 'auto'; aud.preservesPitch = aud.webkitPreservesPitch = aud.mozPreservesPitch = true;
let unlocked = false;  // 아이폰: 첫 터치 때 한 번 소리를 열어 둬야 나중에 자동 재생이 돼요
addEventListener('pointerdown', () => { if (unlocked) return; unlocked = true; aud.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; aud.play().catch(() => {}); }, { capture: true });
let token = 0;
function playFile(url, rate, fallback) {
  const my = ++token; try { speechSynthesis.cancel(); } catch (e) {}
  aud.pause(); aud.onerror = () => { if (my === token) fallback(); }; aud.src = url; aud.playbackRate = rate; aud.defaultPlaybackRate = rate;
  const p = aud.play(); if (p && p.catch) p.catch((e) => { if (my === token && e && e.name !== 'AbortError') fallback(); });
}
export function stopVoice() { token++; aud.pause(); try { speechSynthesis.cancel(); } catch (e) {} }
export function speak(text, who = 'npc', slow = false) {
  const key = hash(who + '|' + text);
  if (AUDIO.lines.has(key)) playFile('audio/l/' + key + '.mp3', slow ? 0.72 : 1, () => tts(text, who, slow));
  else { stopVoice(); tts(text, who, slow); }
}
export function speakWord(w) {
  const key = hash('w|' + w);
  if (AUDIO.words.has(key)) playFile('audio/w/' + key + '.mp3', 0.9, () => tts(w, 'npc', true)); else { stopVoice(); tts(w, 'npc', true); }
}
const AUDIO = { lines: new Set(), words: new Set() };
import('./audio-index.js').then((m) => { AUDIO.lines = m.LINES; AUDIO.words = m.WORDS; }).catch(() => {});
const vkey = (line) => (line.s && VOICE[line.s] ? line.s : line.g === 'm' ? 'npcm' : 'npc');

// ---------- 대화 진행 ----------
const fill = (s) => String(s).replace(/\{me\}/g, G ? G.name() : 'Doyun');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let cur = null;

export function inDialog() { return !!cur; }
export function runDialog(script) {
  return new Promise((res) => { cur = { s: script, k: 0, res, last: null, miss: new Set() }; $('#por').innerHTML = ''; $('#por').dataset.k = ''; $('#dlg').classList.remove('hide'); G.onDialog(true); step(); });
}
function end() { const c = cur; cur = null; $('#dlg').classList.add('hide'); stopVoice(); closeWord(); G.onDialog(false); c.res(); }
function setPortrait(id, e) {
  const p = $('#por');
  if (!id || !PORTRAITS[id]) { p.innerHTML = ''; return; }
  const key = id + e; if (p.dataset.k === key) return; p.dataset.k = key;
  p.classList.add('pop');
  const list = ART[id]; // AI로 그린 일러스트가 있으면 그걸, 없으면 코드로 그린 그림
  if (list && list.length) { const ex = list.includes(e) ? e : list.includes(ALIAS[e]) ? ALIAS[e] : list.includes('smile') && /smile|happy|laugh|blush/.test(e || '') ? 'smile' : list.includes('neutral') ? 'neutral' : list[0];
    p.innerHTML = `<img src="art/${id}/${ex}.webp" alt="" draggable="false">`; }
  else p.innerHTML = portraitSVG(id, e || 'neutral');
  requestAnimationFrame(() => p.classList.remove('pop'));
}
function show(line) {
  cur.last = line;
  const who = line.s, nm = who === 'me' ? G.name() : who ? (line.name || (PORTRAITS[who] && PORTRAITS[who].name) || who) : '';
  $('#nm').textContent = nm; $('#nm').parentElement.style.display = nm ? '' : 'none';
  const en = fill(line.en || '');
  const el = $('#line'); el.className = line.nar ? '' : 'en'; el.style.filter = line.hide ? 'blur(8px)' : ''; if (line.nar) el.textContent = fill(line.nar); else wordsHTML(el, en);
  el.style.fontStyle = line.nar ? 'italic' : ''; el.style.fontSize = line.nar ? '16px' : '';
  const ko = $('#ko'); ko.textContent = fill(line.ko || ''); ko.classList.toggle('hide', !(G.koAlways() && line.ko && !line.hide));
  $('#tSay').style.display = $('#tSlow').style.display = line.nar ? 'none' : '';
  $('#tKo').style.display = line.ko && !line.nar ? '' : 'none';
  if (!line.nar && who !== 'me') setPortrait(line.p || who, line.e); else if (line.nar) setPortrait(null);
  if (G.onLine) G.onLine(line);
  if (en && !line.nar) speak(en, vkey(line));
  if (!line.nar && !line.hide && en && line.learn !== false) G.learn(line.en, line.ko, false, vkey(line));
}
function step() {
  if (!cur) return; closeWord();
  const n = cur.s[cur.k];
  $('#ch').innerHTML = ''; $('#why').textContent = ''; const nx = $('#next'); nx.classList.add('hide');
  if (!n) return end();
  if (n.fn) { cur.k++; const r = n.fn(G); if (r && r.then) r.then(step); else step(); return; }
  if (n.aff) { cur.k++; for (const [k, v] of Object.entries(n.aff)) G.affect(k, v); return step(); }
  if (n.ch && !n.q) return choose(n);
  if (n.q) return quiz(n);
  show(n.me ? { s: 'me', en: n.me, ko: n.ko } : n);
  cur.k++;
  nx.classList.remove('hide'); nx.textContent = cur.s[cur.k] ? '계속 ▸' : '닫기';
  nx.onclick = step;
}
function choose(n) {
  const opts = n.ch.slice().sort(() => Math.random() - 0.5), box = $('#ch');
  if (n.p) setPortrait(n.p, n.e);
  if (!cur.last) { $('#line').textContent = ''; $('#nm').parentElement.style.display = 'none'; $('#ko').classList.add('hide'); ['#tSay', '#tSlow', '#tKo'].forEach((k) => ($(k).style.display = 'none')); }
  if (n.prompt) { $('#line').textContent = n.prompt; $('#line').className = ''; $('#line').style.filter = ''; $('#nm').parentElement.style.display = 'none'; }
  box.innerHTML = `<div style="font-size:12.5px;color:#cdbfe3;font-weight:700">💬 뭐라고 대답할까요?</div>` + opts.map((o, i) => `<button class="op en" data-i="${i}">${esc(fill(o.en))}<small class="hide">${esc(fill(o.ko || ''))}</small></button>`).join('');
  if (G.koAlways()) box.querySelectorAll('small').forEach((s) => s.classList.remove('hide'));
  box.onclick = (e) => {
    const b = e.target.closest('.op'); if (!b) return; const o = opts[+b.dataset.i];
    if (!o.ok) {
      cur.miss.add(cur.k); b.classList.add('no'); G.sfx('bad');
      if (o.aff) for (const [k, v] of Object.entries(o.aff)) G.affect(k, v); else if (n.who) G.affect(n.who, -1);
      $('#why').textContent = '💡 ' + (o.why || '다시 골라 봐요.');
      if (o.re) { const keep = box.innerHTML; show(o.re); $('#ch').innerHTML = keep; $('#ch').onclick = box.onclick; $('#ch').querySelectorAll('.op').forEach((x, i) => { if (opts[i] && x.classList.contains('no')) {} }); }
      return;
    }
    G.sfx('ok'); if (o.aff) for (const [k, v] of Object.entries(o.aff)) G.affect(k, v);
    G.learn(o.en, o.ko, cur.miss.has(cur.k), 'me');
    box.innerHTML = ''; $('#why').textContent = '';
    cur.k++;
    show({ s: 'me', en: o.en, ko: o.ko, learn: false });
    if (o.then) cur.s.splice(cur.k, 0, ...o.then);
    const nx = $('#next'); nx.classList.remove('hide'); nx.textContent = '계속 ▸'; nx.onclick = step;
  };
}
function quiz(n) {
  const prev = cur.last, opts = n.ch.slice().sort(() => Math.random() - 0.5), box = $('#ch');
  box.innerHTML = `<div style="font-size:13px;color:#ffd27a;font-weight:800">🎧 ${esc(n.q)}</div>` + opts.map((o, i) => `<button class="op" data-i="${i}">${esc(o[0])}</button>`).join('');
  box.onclick = (e) => {
    const b = e.target.closest('.op'); if (!b) return; const o = opts[+b.dataset.i];
    if (!o[1]) { b.classList.add('no'); G.sfx('bad'); $('#why').textContent = '💡 ' + (o[2] || '다시 들어 봐요.'); cur.miss.add(cur.k); if (n.who) G.affect(n.who, -1); return; }
    G.sfx('ok'); $('#line').style.filter = ''; if (prev && G.koAlways()) $('#ko').classList.remove('hide');
    if (prev) G.learn(prev.en, prev.ko, cur.miss.has(cur.k), vkey(prev));
    box.innerHTML = '<div style="color:#7dffb0;font-weight:800">✔ 정확히 알아들었어요!</div>'; cur.k++;
    const nx = $('#next'); nx.classList.remove('hide'); nx.textContent = '계속 ▸'; nx.onclick = step;
  };
}
// 도구 버튼
$('#tSay').onclick = () => { if (cur && cur.last) speak(fill(cur.last.en), vkey(cur.last)); };
$('#tSlow').onclick = () => { if (cur && cur.last) speak(fill(cur.last.en), vkey(cur.last), true); };
$('#tKo').onclick = () => { if (!cur || !cur.last || cur.last.hide && $('#line').style.filter) { if (cur && cur.last && cur.last.hide) G.toast('듣기 문제는 먼저 귀로 맞혀 봐요 🎧'); return; } $('#ko').classList.toggle('hide'); document.querySelectorAll('#ch small').forEach((s) => s.classList.remove('hide')); };

// ---------- 단어 누르면 뜻 보기 ----------
function wordsHTML(el, text) {
  el.innerHTML = text.split(/(\s+)/).map((t) => (/\S/.test(t) && /[A-Za-z]/.test(t) ? `<span class="w">${esc(t)}</span>` : esc(t))).join('');
  el.dataset.text = text;
}
let selW = null;
function closeWord() { $('#wpop').classList.add('hide'); if (selW) selW.classList.remove('sel'); selW = null; }
$('#line').addEventListener('click', (e) => {
  const w = e.target.closest('.w'); if (!w) return; e.stopPropagation();
  if ($('#line').style.filter) { G.toast('듣기 문제는 먼저 귀로 맞혀 봐요 🎧'); return; }
  if (selW === w) return closeWord();
  if (selW) selW.classList.remove('sel'); selW = w; w.classList.add('sel');
  const [k, d] = lookup(w.textContent);
  // 이 단어가 들어간 표현 찾기
  const spans = [...$('#line').querySelectorAll('.w')], idx = spans.indexOf(w), toks = spans.map((s) => norm(s.textContent));
  const found = [];
  for (const [ph, m] of PHRASES) { const pw = ph.split(' ');
    for (let i = 0; i + pw.length <= toks.length; i++) if (pw.every((x, j) => toks[i + j] === x) && idx >= i && idx < i + pw.length) { found.push([ph, m]); break; } }
  const big = found.sort((a, b) => b[0].length - a[0].length).slice(0, 2);
  const saved = G.hasWord && G.hasWord(k);
  $('#wpop').innerHTML = `<div class="wh"><b class="en">${esc(k)}</b><button class="tl" id="wSay">🔊</button><button class="tl" id="wSave">${saved ? '⭐ 저장됨' : '☆ 단어장'}</button><button class="tl" id="wX">✕</button></div>` +
    (d ? `<div class="wm"><i>${esc(d[0])}</i> ${esc(d[1])}</div>${d[2] ? `<div class="wn">💡 ${esc(d[2])}</div>` : ''}` : `<div class="wm">사전에 아직 없는 단어예요.</div>`) +
    big.map(([ph, m]) => `<div class="wp"><b class="en">“${esc(ph)}”</b> ${esc(m)}</div>`).join('');
  $('#wpop').classList.remove('hide');
  speakWord(k);
  $('#wSay').onclick = () => speakWord(k);
  $('#wX').onclick = closeWord;
  $('#wSave').onclick = () => { if (!G.saveWord) return; G.saveWord(k, d ? d[1] : '', big[0] ? big[0][0] + ' = ' + big[0][1] : '', $('#line').dataset.text); $('#wSave').textContent = '⭐ 저장됨'; G.sfx('ok'); };
});
