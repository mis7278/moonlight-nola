# 1단계: 표정 그림의 배경을 지움 → art/src/<who>/*.png. 다음에 fill_holes.py로 구멍 메우고 webp로 저장: python cut_art.py claire 2005
#  art/cand/<who>_<seed>_expr/*.png → art/<who>/*.png (투명 배경, 높이 900), src/art-index.js 갱신
import sys, os, glob, json
from PIL import Image
from rembg import remove, new_session
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
who, seed = sys.argv[1], sys.argv[2]
src = os.path.join(ROOT, 'art', 'cand', f'{who}_{seed}_expr')
out = os.path.join(ROOT, 'art', 'src', who); os.makedirs(out, exist_ok=True)
ses = new_session('isnet-anime')
for f in sorted(glob.glob(os.path.join(src, '*.png'))):
  im = remove(Image.open(f).convert('RGB'), session=ses)
  h = 900; im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
  im.save(os.path.join(out, os.path.basename(f)), optimize=True); print('cut', os.path.basename(f), flush=True)
art = {}
for d in sorted(os.listdir(os.path.join(ROOT, 'art'))):
  p = os.path.join(ROOT, 'art', d)
  if d not in ('cand', 'src') and os.path.isdir(p): art[d] = sorted(x[:-5] for x in os.listdir(p) if x.endswith('.webp'))
with open(os.path.join(ROOT, 'src', 'art-index.js'), 'w', encoding='utf-8') as fp:
  fp.write('// 자동 생성 (tools/cut_art.py)\nexport const ART = ' + json.dumps(art) + ';\n')
print('index', art)
