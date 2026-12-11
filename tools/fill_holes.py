# 2단계: art/src/<who>의 몸 안쪽 반투명 구멍을 메우고 art/<who>/*.webp로 저장, src/art-index.js 갱신: python fill_holes.py claire 2005
import sys, os, glob
from PIL import Image, ImageDraw, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for f in glob.glob(os.path.join(ROOT, 'art', 'src', sys.argv[1], '*.png')):
  im = Image.open(f).convert('RGBA'); a = im.getchannel('A')
  m = a.point(lambda v: 255 if v > 40 else 0).convert('L')
  # 바깥(테두리)과 이어진 투명 영역만 진짜 배경. 사진 테두리 한 바퀴를 칠해 두고 모서리에서 채움
  w, h = m.size; pad = Image.new('L', (w + 2, h + 2), 0); pad.paste(m, (1, 1))
  ImageDraw.floodfill(pad, (0, 0), 128)
  inside = pad.crop((1, 1, w + 1, h + 1)).point(lambda v: 0 if v == 128 else 255).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
  org = Image.open(os.path.join(ROOT, 'art', 'cand', sys.argv[1] + '_' + sys.argv[2] + '_expr', os.path.basename(f))).convert('RGBA').resize(im.size, Image.LANCZOS)
  from PIL import ImageChops
  core = inside.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.5))
  im = org; im.putalpha(ImageChops.lighter(Image.composite(a, inside, m), core))  # 안쪽은 완전 불투명, 가장자리만 부드럽게; 원래 불투명한 곳은 원래 알파(가장자리 부드럽게), 구멍은 255
  im.save(f, optimize=True); print('fixed', os.path.basename(f))
  os.makedirs(os.path.join(ROOT, 'art', sys.argv[1]), exist_ok=True)
  im.save(os.path.join(ROOT, 'art', sys.argv[1], os.path.basename(f)[:-4] + '.webp'), quality=86, method=6)
import json
art = {d: sorted(x[:-5] for x in os.listdir(os.path.join(ROOT, 'art', d)) if x.endswith('.webp')) for d in sorted(os.listdir(os.path.join(ROOT, 'art'))) if d not in ('cand', 'src') and os.path.isdir(os.path.join(ROOT, 'art', d))}
open(os.path.join(ROOT, 'src', 'art-index.js'), 'w', encoding='utf-8').write('// 자동 생성 (tools/fill_holes.py)\nexport const ART = ' + json.dumps(art) + ';\n')
print('index', art)
