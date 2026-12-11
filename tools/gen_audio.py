# 대사·단어 음성 만들기: 무료 오픈소스 AI 음성 Kokoro (D:/GameDev/tools/tts-env 에서 실행)
#   python gen_audio.py  →  audio/l/*.mp3 (문장), audio/w/*.mp3 (단어), src/audio-index.js
import json, os, re, sys, soundfile as sf
from kokoro_onnx import Kokoro
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
K = Kokoro("D:/GameDev/tools/kokoro/kokoro-v1.0.int8.onnx", "D:/GameDev/tools/kokoro/voices-v1.0.bin")
VOICE = {  # 인물별 목소리, 속도
  'claire': ('af_heart', 1.0), 'odette': ('af_sarah', 0.92), 'earl': ('am_onyx', 0.9), 'vincent': ('bm_george', 0.95),
  'luis': ('am_puck', 1.02), 'thug': ('am_fenrir', 1.0), 'me': ('am_liam', 0.97), 'npc': ('af_bella', 1.0), 'npcm': ('am_eric', 1.0),
}
WORD_VOICE = ('af_heart', 0.9)
SAY = [(r'St\. Peter', 'Saint Peter'), (r'\bbeignets\b', 'ben-yays'), (r'\bpraline\b', 'prah-leen'), (r'Laissez les bons temps rouler', 'Lay-zay lay bon tom roo-lay'),
       (r'\bHm\.', 'Hmm.'), (r'♪', ''), (r'—', ', '), (r'\bDoyun\b', 'Doh-yoon'), (r'\bBatiste\b', 'Bah-teest'), (r'\bMarchand\b', 'Mar-shawn'), (r'\bDecatur\b', 'Dee-kay-ter'),
       (r'\bcafé\b', 'ca-fay'), (r"\by'all\b", 'yall'), (r"\bY'all\b", 'Yall')]
def spoken(t):
  for a, b in SAY: t = re.sub(a, b, t)
  return re.sub(r'\s+', ' ', t).strip(' ,')
def h(s):  # main.js / dialog.js 와 같은 FNV-1a 해시
  x = 0x811c9dc5
  for c in s: x ^= ord(c); x = (x * 16777619) & 0xffffffff
  return format(x, '08x')
def save(text, voice, speed, path):
  if os.path.exists(path): return
  s, sr = K.create(spoken(text), voice=voice, speed=speed, lang='en-us')
  sf.write(path, s, sr, format='MP3', bitrate_mode='VARIABLE', compression_level=0.6)
data = json.load(open(os.path.join(ROOT, 'tools', 'lines.json'), encoding='utf-8'))
os.makedirs(os.path.join(ROOT, 'audio', 'l'), exist_ok=True); os.makedirs(os.path.join(ROOT, 'audio', 'w'), exist_ok=True)
L, W = [], []
ONLY = sys.argv[1] if len(sys.argv) > 1 else 'all'
for i, ln in enumerate(data['lines']):
  key = h(ln['who'] + '|' + ln['text']); v, sp = VOICE.get(ln['who'], VOICE['npc'])
  if ONLY != 'words': save(ln['text'], v, sp, os.path.join(ROOT, 'audio', 'l', key + '.mp3'))
  L.append(key)
  if i % 20 == 0: print('line', i, flush=True)
for i, w in enumerate(data['words']):
  key = h('w|' + w)
  if ONLY != 'lines': save(w, *WORD_VOICE, os.path.join(ROOT, 'audio', 'w', key + '.mp3'))
  W.append(key)
  if i % 50 == 0: print('word', i, flush=True)
open(os.path.join(ROOT, 'src', 'audio-index.js'), 'w', encoding='utf-8').write(
  '// 미리 만든 AI 음성 목록 (tools/gen_audio.py가 자동 생성)\nexport const LINES = new Set(' + json.dumps(sorted(set(L))) + ');\nexport const WORDS = new Set(' + json.dumps(sorted(set(W))) + ');\n')
json.dump(['audio/l/%s.mp3' % k for k in sorted(set(L))] + ['audio/w/%s.mp3' % k for k in sorted(set(W))], open(os.path.join(ROOT, 'audio', 'list.json'), 'w'))
print('done', len(L), len(W))
