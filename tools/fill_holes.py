# 2단계: art/src/<who>(배경 지운 원본)의 몸 안쪽 반투명 구멍을 메우고 art/<who>/*.webp로 저장, src/art-index.js 갱신
#  python fill_holes.py claire 2005   (art/src는 덮어쓰지 않음 → 여러 번 돌려도 같은 결과)
import sys, os, glob, json
from PIL import Image, ImageDraw, ImageFilter, ImageChops
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
who, seed = sys.argv[1], sys.argv[2]
os.makedirs(os.path.join(ROOT, 'art', who), exist_ok=True)
for f in glob.glob(os.path.join(ROOT, 'art', 'src', who, '*.png')):
  a = Image.open(f).convert('RGBA').getchannel('A')
  org = Image.open(os.path.join(ROOT, 'art', 'cand', f'{who}_{seed}_expr', os.path.basename(f))).convert('RGB').resize(a.size, Image.LANCZOS)
  m = a.point(lambda v: 255 if v > 40 else 0).convert('L')
  # 바깥과 이어진 투명 영역 = 배경. 나머지(인물 윤곽 안쪽) = inside
  w, h = m.size; pad = Image.new('L', (w + 2, h + 2), 0); pad.paste(m, (1, 1))
  ImageDraw.floodfill(pad, (0, 0), 128)
  inside = pad.crop((1, 1, w + 1, h + 1)).point(lambda v: 0 if v == 128 else 255).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
  # 원래 흰 배경색인 곳(머리카락 사이 틈)은 메우지 않음: 밝고(가장 어두운 채널 > 228) 색이 거의 없는 픽셀
  r, g, b = org.split(); lo = ImageChops.darker(ImageChops.darker(r, g), b); hi = ImageChops.lighter(ImageChops.lighter(r, g), b)
  bgish = Image.eval(lo, lambda v: 255 if v > 228 else 0)
  bgish = ImageChops.multiply(bgish, Image.eval(ImageChops.subtract(hi, lo), lambda v: 255 if v < 22 else 0))
  # 머리카락 틈은 작은 조각 여러 개, 밝은 피부(가슴·이마)는 큰 덩어리 → 큰 덩어리는 배경 아님
  import numpy as np
  from scipy import ndimage
  lab, n = ndimage.label(np.array(bgish) > 0); sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
  amean = ndimage.mean(np.array(a, float), lab, range(1, n + 1))  # 배경 제거 AI가 이미 투명 쪽으로 본 곳만
  keep = np.zeros(n + 1, bool); keep[1:] = (sizes < 2500) & (amean < 140)
  bgish = Image.fromarray((keep[lab] * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3))
  core = ImageChops.subtract(inside.filter(ImageFilter.MinFilter(5)), bgish).filter(ImageFilter.GaussianBlur(1.5))
  alpha = ImageChops.lighter(a, core)
  out = org.convert('RGBA'); out.putalpha(alpha)
  out.save(os.path.join(ROOT, 'art', who, os.path.basename(f)[:-4] + '.webp'), quality=86, method=6); print('fixed', os.path.basename(f), flush=True)
art = {d: sorted(x[:-5] for x in os.listdir(os.path.join(ROOT, 'art', d)) if x.endswith('.webp')) for d in sorted(os.listdir(os.path.join(ROOT, 'art'))) if d not in ('cand', 'src') and os.path.isdir(os.path.join(ROOT, 'art', d))}
open(os.path.join(ROOT, 'src', 'art-index.js'), 'w', encoding='utf-8').write('// 자동 생성 (tools/fill_holes.py)\nexport const ART = ' + json.dumps(art) + ';\n')
print('index', art)
