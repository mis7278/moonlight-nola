# 대화 일러스트 만들기: 무료 오픈소스 그림 AI (Animagine XL 4.0, 이 PC의 그래픽카드에서 실행)
#  python gen_art.py base claire 8        → 기본 그림 후보 8장 (art/cand/claire_s<시드>.png)
#  python gen_art.py expr claire <시드> x0,y0,x1,y1   → 같은 그림에서 얼굴만 다시 그려 표정 만들기
import sys, os, torch
from diffusers import StableDiffusionXLPipeline, StableDiffusionXLInpaintPipeline, EulerAncestralDiscreteScheduler
from PIL import Image, ImageDraw, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL = 'D:/GameDev/tools/sdmodels/animagine-xl-4.0-opt.safetensors'
Q = 'masterpiece, high score, great score, absurdres'
NEG = 'lowres, bad anatomy, bad hands, text, error, missing finger, extra digits, fewer digits, cropped, worst quality, low quality, low score, bad score, average score, signature, watermark, username, blurry, nsfw, multiple views, 3d'
CHAR = {
  'claire': '1girl, solo, young woman, white woman, fair skin, light freckles, green eyes, long eyelashes, long wavy auburn hair, loose waves, gold hoop earrings, yellow sundress, sleeveless, bare shoulders, thin necklace, jazz singer, gentle smile, looking at viewer, upper body, facing viewer, soft lighting, simple background, white background',
}
EXPR = {
  'neutral': 'calm expression, closed mouth, looking at viewer',
  'smile': 'gentle smile, closed mouth, looking at viewer',
  'happy': 'happy, open mouth smile, bright eyes, looking at viewer',
  'blush': 'blush, shy smile, embarrassed, looking away slightly',
  'sad': 'sad, frown, downcast eyes, teary eyes',
  'surprised': 'surprised, wide eyes, open mouth',
  'angry': 'angry, furrowed brows, frown, glaring',
  'worried': 'worried, furrowed brows, concerned, slight frown',
}
os.makedirs(os.path.join(ROOT, 'art', 'cand'), exist_ok=True)
def pipe_base():
  p = StableDiffusionXLPipeline.from_single_file(MODEL, torch_dtype=torch.float16, use_safetensors=True)
  p.scheduler = EulerAncestralDiscreteScheduler.from_config(p.scheduler.config)
  p.to('cuda'); p.vae.enable_slicing(); return p
mode, who = sys.argv[1], sys.argv[2]
if mode == 'base':
  n = int(sys.argv[3]) if len(sys.argv) > 3 else 6; start = int(sys.argv[4]) if len(sys.argv) > 4 else 1000
  p = pipe_base()
  for s in range(start, start + n):
    img = p(prompt=CHAR[who] + ', ' + Q, negative_prompt=NEG, width=832, height=1216, num_inference_steps=28, guidance_scale=5.0, generator=torch.Generator('cuda').manual_seed(s)).images[0]
    img.save(os.path.join(ROOT, 'art', 'cand', f'{who}_s{s}.png')); print('saved', s, flush=True)
elif mode == 'expr':
  seed = int(sys.argv[3]); box = [int(v) for v in sys.argv[4].split(',')]
  base = Image.open(os.path.join(ROOT, 'art', 'cand', f'{who}_s{seed}.png')).convert('RGB')
  p = StableDiffusionXLInpaintPipeline.from_pipe(pipe_base())
  m = Image.new('L', base.size, 0); ImageDraw.Draw(m).ellipse(box, fill=255); m = m.filter(ImageFilter.GaussianBlur(14))
  out = os.path.join(ROOT, 'art', 'cand', f'{who}_{seed}_expr'); os.makedirs(out, exist_ok=True)
  for e, t in EXPR.items():
    pr = CHAR[who].replace('gentle smile, looking at viewer', t) + ', ' + Q
    img = p(prompt=pr, negative_prompt=NEG, image=base, mask_image=m, width=base.width, height=base.height, strength=0.62, num_inference_steps=30, guidance_scale=5.0, generator=torch.Generator('cuda').manual_seed(seed)).images[0]
    img.save(os.path.join(out, f'{e}.png')); print('expr', e, flush=True)
