// 잔잔한 로파이 재즈 루프 (코드로 연주, 파일 0바이트): Gm9 – C13 – Fmaj9 – Dm9
let ac = null, out = null, timer = null, nextT = 0, beat = 0, on = false, noiseBuf = null;
export function audio() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0.9; out.connect(ac.destination); } catch (e) { return null; } }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
export function master() { audio(); return out; }
function noise() { if (noiseBuf) return noiseBuf; const n = ac.sampleRate * 0.5; noiseBuf = ac.createBuffer(1, n, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return noiseBuf; }
const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
const CH = [[43, [58, 62, 65, 69]], [36, [58, 64, 69, 74]], [41, [57, 64, 67, 72]], [38, [57, 60, 65, 69]]];
const BPM = 74, SP = 60 / BPM;
let bus = null;
function note(t, f, d, type, v, lp) {
  const o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter();
  o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = lp;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
  o.connect(fl); fl.connect(g); g.connect(bus); o.start(t); o.stop(t + d + 0.05);
}
function hat(t, v) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise(); f.type = 'highpass'; f.frequency.value = 6500;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.09); s.connect(f); f.connect(g); g.connect(bus); s.start(t); s.stop(t + 0.1); }
function sched() {
  while (nextT < ac.currentTime + 0.35) {
    const bar = Math.floor(beat / 4) % 4, b = beat % 4, [root, ch] = CH[bar], sw = b % 2 ? SP * 0.12 : 0, t = nextT + sw;
    if (b === 0) ch.forEach((m, i) => note(t + i * 0.012, mf(m), SP * 3.4, 'triangle', 0.05, 1600));
    if (b === 2 && Math.random() < 0.6) ch.slice(1).forEach((m) => note(t + SP * 0.5, mf(m), SP * 1.2, 'triangle', 0.03, 1400));
    note(t, mf(root + (b === 2 ? 7 : b === 3 ? 5 : 0)), SP * 0.9, 'sine', 0.11, 600);
    hat(t, b % 2 ? 0.05 : 0.025); hat(t + SP * 0.66, 0.018);
    if (b === 1 && Math.random() < 0.35) note(t + SP * 0.5, mf(ch[3] + 12), SP * 0.6, 'sine', 0.025, 3000);
    nextT += SP; beat++;
  }
}
export function music(want) {
  on = want; if (!audio()) return;
  if (!bus) { bus = ac.createGain(); bus.gain.value = 0; bus.connect(out); }
  bus.gain.cancelScheduledValues(ac.currentTime); bus.gain.linearRampToValueAtTime(want ? 0.5 : 0, ac.currentTime + 1.2);
  if (want && !timer) { nextT = ac.currentTime + 0.1; timer = setInterval(sched, 120); }
  if (!want && timer) { setTimeout(() => { if (!on) { clearInterval(timer); timer = null; } }, 1300); }
}
export function duck(d) { if (bus && on) bus.gain.linearRampToValueAtTime(d ? 0.18 : 0.5, ac.currentTime + 0.4); }
// 효과음
export function sfx(kind) {
  if (!audio()) return; const t = ac.currentTime;
  const tn = (f, d, type = 'sine', v = 0.15, f2 = 0, dt = 0) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + dt); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dt + d);
    g.gain.setValueAtTime(v, t + dt); g.gain.exponentialRampToValueAtTime(0.0008, t + dt + d); o.connect(g); g.connect(out); o.start(t + dt); o.stop(t + dt + d + 0.02); };
  const nz = (d, v, f, type = 'bandpass') => { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise(); fl.type = type; fl.frequency.value = f;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(fl); fl.connect(g); g.connect(out); s.start(t); s.stop(t + d); };
  if (kind === 'ok') { tn(660, 0.12, 'triangle', 0.14); tn(990, 0.2, 'triangle', 0.14, 0, 0.09); }
  else if (kind === 'bad') tn(240, 0.25, 'square', 0.05, 150);
  else if (kind === 'hit') { nz(0.12, 0.5, 900); tn(140, 0.12, 'sine', 0.35, 60); }
  else if (kind === 'hurt') { nz(0.15, 0.4, 500); tn(200, 0.18, 'sawtooth', 0.08, 90); }
  else if (kind === 'swing') nz(0.12, 0.12, 2400);
  else if (kind === 'heart') { tn(880, 0.15, 'sine', 0.1); tn(1320, 0.25, 'sine', 0.1, 0, 0.1); }
  else if (kind === 'zone') { tn(523, 0.3, 'triangle', 0.08); tn(659, 0.3, 'triangle', 0.08, 0, 0.12); tn(784, 0.5, 'triangle', 0.08, 0, 0.24); }
}
