#!/usr/bin/env python3
"""기사 깃털의 6프레임 흔들림을 궁수 포니테일로 옮겨 sprites/archer-animated.gif를 만든다."""
import pathlib
from PIL import Image
d = pathlib.Path(__file__).resolve().parent.parent / 'sprites'
def frames(n):
    im = Image.open(d / n)
    for i in range(im.n_frames):
        im.seek(i); yield im.convert('RGBA')
base = next(frames('archer-original.gif')); hair = base.getpixel((5, 0)); out = []
for k in frames('knight-original.gif'):
    f = base.copy()
    for y in range(5):
        for x in range(16):
            tie = y == 4 and x in (8, 9)              # 머리끈은 움직이지 않는다
            f.putpixel((x, y), base.getpixel((x, y)) if tie else hair if k.getpixel((x, y))[3] else (0, 0, 0, 0))
    out.append(f)
cols = sorted({p[:3] for f in out for p in f.getdata() if p[3]})
flat = [0, 0, 0] + [v for c in cols for v in c]
def index(f):
    p = Image.new('P', f.size, 0); p.putpalette(flat + [0] * (768 - len(flat)))
    p.putdata([cols.index(q[:3]) + 1 if q[3] else 0 for q in f.getdata()]); return p
g = [index(f) for f in out]
g[0].save(d / 'archer-animated.gif', save_all=True, append_images=g[1:], duration=100, loop=0, transparency=0, disposal=2, optimize=False)
assert out[0].tobytes() == base.tobytes(), '첫 프레임은 원본과 같아야 한다'
