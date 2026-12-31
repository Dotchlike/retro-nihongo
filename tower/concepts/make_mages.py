#!/usr/bin/env python3
"""마법사 시안 3종. 기사·궁수의 규칙(16x16, 머리 위만 6프레임으로 흔들림, 100ms)을 따른다.
사용법: python3 make_mages.py <Galmuri11.ttf>"""
import math, pathlib, sys
from PIL import Image, ImageDraw, ImageFont
D = pathlib.Path(__file__).resolve().parent
KEY = dict(A='fee761', C='ead4aa', D='ffffff', E='0099db', F='ff7684', I='e4a672', K='124e89', L='181425', N='8b9bb4', O='c6d4e9', P='3a4466',
           Q='e43b44', R='a22633', S='f77622', T='feae34', U='733e39', V='3e2731', W='b86f50', X='68386c', Z='262b44', b='2ce8f5')
RGB = {k: tuple(bytes.fromhex(v)) + (255,) for k, v in KEY.items()}
TIP = [t.split() for t in (
 '...QQQ.......... ..QQQQQQ........ ..Q..QQQQQ...... .....QQQQQQ..... ....RTTTTTTR....',
 '....QQQ......... ...QQQQQ........ ..QQ.QQQQQ...... .....QQQQQQ..... ....RTTTTTTR....',
 '....QQQQ........ ...QQQQQQ....... ...Q.QQQQQ...... .....QQQQQQ..... ....RTTTTTTR....',
 '....QQQQ........ ...QQ.QQQ....... ...QQ.QQQQ...... .....QQQQQQ..... ....RTTTTTTR....',
 '...QQQQ......... .QQQQQQQ........ .Q...QQQQQ...... .....QQQQQQ..... ....RTTTTTTR....',
 '..QQQ........... .QQQQQQQ........ .....QQQQQ...... .....QQQQQQ..... ....RTTTTTTR....')]
BLUE = [[r.translate(str.maketrans('QR', 'EK')) for r in t] for t in TIP]
def plume():  # 불꽃 머리는 기사 깃털 실루엣을 그대로 쓴다
    im = Image.open(D.parent / 'sprites/knight-original.gif'); out = []
    for f in range(6):
        im.seek(f); a = im.convert('RGBA'); g = lambda x, y: 0 <= x < 16 and 0 <= y < 5 and a.getpixel((x, y))[3] > 0; t = []
        for y in range(5):
            t.append(''.join('.' if not g(x, y) else 'A' if y > 0 and g(x-1, y) and g(x+1, y) and g(x, y-1) and x > 6 else 'T' if g(x-1, y) and g(x+1, y) and x > 5 else 'S' if x > 3 else 'Q' for x in range(16)))
        out.append(t)
    return out
M = {
 'star': (TIP, '.RQQQQQQQQQQQQR. ..RRRRRRRRRRRR.. ....ODDDCCDDDO.. ....ODDCDCCDDO.. ....ODCCXCCXCO.. ....ODCFCCCCFO.. ....RRQQQQQQQR.. ...RCRQTQQQTQCR. ...RIRQQTTTQQIR. ...RRQQQQQQQQRR. .....VU....VU...'),
 'ice': (BLUE, '.KEEEEEEEEEEEEK. ..KKKKKKKKKKKK.. ....OCCCCCCCCO.. ....ODDDCCDDDO.. ....ODCCLCCLCD.. ....ODDDIIDDDD.. ....KODDDDDDDK.. ...KCKODDDDDKCK. ...KIKEODDDEKIK. ...KKEEEODEEEKK. .....VU....VU...'),
 'fire': (plume(), '......STTTTS.... .....STAATTTS... ....QSTTIITTSS.. ....QSTIDIIDSS.. ....SIIIRIIRIS.. ....SSIFIIIIFS.. ....XXZZZZZZZX.. ...XIXZTZZZTZIX. ...XWXZZTTTZZWX. ...XXZZZZZZZZXX. .....VU....VU...')}
def put(im, x, y, c):
    if 0 <= x < im.width and 0 <= y < im.height: im.putpixel((x, y), RGB[c])
STILL = [(0, 0), (0, 0)]; STEP = [[(1, 0), (-1, 0)], [(0, 0), (0, 1)], [(-1, 0), (1, 0)], [(0, 1), (0, 0)]]
def body(im, k, f, x, y, hx=0, hy=0, bob=0, legs=STILL):  # x: 왼쪽, y: 발밑
    tip, low = M[k]; rows = tip[f % 6] + low.split()
    for (dx, up), c in zip(legs, (5, 11)):
        for j in range(-bob - 1, 1):
            if up and j > -1: continue
            for i in (0, 1): put(im, x + c + i + dx, y - 1 + j, rows[15][c + i])
    for r0, r1, ox, oy in ((11, 15, 0, 0), (0, 11, hx, hy)):
        for r in range(r0, r1):
            for i, c in enumerate(rows[r]):
                if c != '.': put(im, x + i + ox, y - 16 + r - bob + oy, c)
def stamp(im, rows, cx, cy):
    rows = rows.split()
    for j, r in enumerate(rows):
        for i, c in enumerate(r):
            if c != '.': put(im, cx - len(r) // 2 + i, cy - len(rows) // 2 + j, c)
def disc(im, cx, cy, r, c):
    for j in range(-r, r + 1):
        for i in range(-r, r + 1):
            if i*i + j*j <= r*r + r * .8: put(im, cx + i, cy + j, c)
STAR = '.....L..... ....LAL.... ....LAL.... .LLLAALLLL. LTAAADAAATL .LTAADAATL. ..LTAAATL.. ..LTATATL.. .LTTL.LTTL. .LLL...LLL.'
BOOK = ['.LLLLL.LLLLL. LODDDDLDDDDOL LDNNNDLDNNNDL LDDDDDLDbbDDL LDNNNDLDbbDDL LDDDDDLDDDDDL LODDDOLODDDOL LKKKKKLKKKKKL .LLLLLLLLLLL.',
        '.LLLLL.LLLLL. LODDDDLDDDDOL LDNNNDDDNNNDL LDDDDOLDbbDDL LDNNNOLDbbDDL LDDDDDLDDDDDL LODDDOLODDDOL LKKKKKLKKKKKL .LLLLLLLLLLL.']
def staff(im, x, y0, y1, tilt=0):
    for y in range(y0, y1):
        o = round(tilt * (y1 - y) / 8)
        for i, c in enumerate('LWUL'): put(im, x + i + o, y, c)
    stamp(im, STAR, x + 2 + round(tilt * (y1 - y0) / 8), y0 - 4)
def ball(im, x, y, r, t):
    disc(im, x, y, r + 1, 'Q'); disc(im, x, y, r, 'S'); disc(im, x + 1, y, max(0, r - 2), 'T'); disc(im, x + 1, y, max(0, r - 4), 'A')
    for i in range(5): a = i * 1.26 + t; put(im, x + round(math.cos(a) * (r + 2)), y + round(math.sin(a) * (r + 2)), 'QS'[i % 2])
def cell(k, act, t, w, y=52):
    im = Image.new('RGBA', (w, 56)); x = 12; walk = act == 'walk'; c = act == 'cast'; h = {}
    if walk: h = dict(legs=STEP[t % 4], bob=t % 2)
    if c: h = dict(hx=-1, legs=[(-1, 0), (0, 0)]) if t < 5 else dict(hx=1, hy=1, legs=[(-1, 0), (1, 0)]) if t < 9 else {}
    b = h.get('bob', 0)
    if k == 'star':  # 키보다 큰 별 지팡이 -> 번개
        if not c: staff(im, 5, 27 - b, 51 - b)
        body(im, k, t, x, y, **h)
        if not c: disc(im, 7, 45 - b, 1, 'C')
        elif t < 5: staff(im, 9, 19 - t // 2, 43); disc(im, 11, 41, 1, 'C')
        else: staff(im, 27, 27, 50, 1 if t < 9 else 0); disc(im, 29 + (t < 9), 44, 1, 'C')
        if c and 2 <= t < 5:
            for i in range(6): a = i * 1.05 + t; put(im, 11 + round(math.cos(a) * (11 - t)), 14 + round(math.sin(a) * (11 - t)), 'AD'[i % 2])
        if c and 5 <= t < 9:
            for n, bx in enumerate((60, 78, 96)):
                if not n <= t - 5 <= n + 1: continue
                px, zig = bx, [4, -5, 5, -4, 3, 0]
                for s in range(6):
                    nx = bx + zig[s]
                    for q in range(9):
                        X, Y = round(px + (nx - px) * q / 9), s * 9 + q
                        if Y >= y: break
                        for i, col in enumerate('TADAT'): put(im, X + i - 2, Y, col)
                    px = nx
                for i in range(-8, 9): put(im, bx + i, y - 1 - (abs(i) % 3 == 0) * (3 - abs(i) // 4), 'A' if i % 2 else 'D')
    elif k == 'ice':  # 떠 있는 큰 마도서 -> 땅에서 솟는 얼음
        body(im, k, t, x, y, **h); f = [0, 0, -1, -1, 0, 0][t % 6]; up = (min(t, 4) if t < 5 else 2 if t < 9 else 0) if c else 0
        stamp(im, BOOK[(t // (1 if c and t < 9 else 3)) % 2], 35, 40 + f - up - b)
        if c and t < 9:
            for i in range(5): put(im, 30 + i * 3, 32 - up - (t * 2 + i * 5) % 11, 'bD'[i % 2])
        if c and t >= 5:
            for n, (bx, H) in enumerate(((56, 13), (72, 20), (91, 29))):
                a = t - 5 - n
                if a < 0: continue
                hh = [H // 2, H, H, H, H - 3, H // 2, 3][min(a, 6)]
                for sx, sh in ((-5, hh * 3 // 5), (5, hh // 2), (0, hh)):
                    for j in range(sh):
                        r = min(3, j // 4)
                        for i in range(-r - 1, r + 2):
                            put(im, bx + sx + i, y - sh + j, 'K' if abs(i) == r + 1 else 'D' if i < 0 and j < sh * .7 else 'b' if i <= 0 else 'E')
    else:  # 무기 없이 몸이 무기 -> 몸집만 한 불덩이
        if c and t < 5: ball(im, 19, 27 - t * 2, 2 + t * 2, t)
        body(im, k, t, x, y, **h)
        if not c:
            for s, X in ((0, 9), (1, 30)):
                g = (t + s * 2) % 3; Y = 46 - b
                for j, r in enumerate(('.Q.', 'QS.', 'QSQ', 'STS', 'STS', '.A.') if g else ('..Q', '.SQ', 'QSS', 'STS', 'STS', '.A.')):
                    for i, col in enumerate(r):
                        if col != '.': put(im, X + i - 1, Y - 5 + j - (g == 1), col)
        elif 5 <= t < 10:
            X = 42 + (t - 5) * 15
            for i in range(1, 5): disc(im, X - i * 7, 40 + (i + t) % 3 - 1, max(0, 6 - i * 2), 'QSQS'[i - 1])
            ball(im, X, 40, 9, t)
    return im
font = ImageFont.truetype(sys.argv[1], 12)
def label(im, x, y, s, c):
    d = ImageDraw.Draw(im); d.fontmode = '1'; d.text((x, y), s, font=font, fill=RGB[c])
def save(fr, p, scale=1):
    fr = [f.resize((f.width * scale, f.height * scale), 0) for f in fr]; cols = sorted({q for f in fr for _, q in f.getcolors(1 << 20)}); clear = any(q[3] == 0 for q in cols)
    pal = [q for q in cols if q[3]]; ix = {q: i + 1 for i, q in enumerate(pal)}; flat = [0, 0, 0] + [v for q in pal for v in q[:3]]; g = []
    for f in fr:
        q = Image.new('P', f.size); q.putpalette(flat + [0] * (768 - len(flat))); s = f.load(); o = q.load()
        for y in range(f.height):
            for x in range(f.width): o[x, y] = ix.get(s[x, y], 0)
        g.append(q)
    kw = dict(transparency=0, disposal=2) if clear else {}
    g[0].save(p, save_all=True, append_images=g[1:], duration=100, loop=0, optimize=False, **kw)
NAMES = dict(star='별 마법사: 별 지팡이와 번개', ice='얼음 현자: 떠다니는 마도서', fire='불꽃 술사: 타오르는 머리')
orig = {n: Image.open(D.parent / f'sprites/{n}.gif') for n in ('knight-original', 'archer-animated')}
sheet = []
for t in range(12):
    s = Image.new('RGBA', (212, 264), (42, 32, 60, 255))
    for n, k in enumerate(M):
        y = 2 + n * 72; label(s, 6, y, NAMES[k], 'A'); ImageDraw.Draw(s).rectangle((0, y + 67, 212, y + 68), fill=(86, 54, 58, 255))
        for act, x, w in (('idle', 2, 48), ('walk', 50, 48), ('cast', 98, 112)):
            c = cell(k, act, t, w); s.alpha_composite(c, (x, y + 15))
    label(s, 6, 218, '기사·궁수와 나란히', 'O')
    for i, n in enumerate(orig): orig[n].seek(t % 6); s.alpha_composite(orig[n].convert('RGBA'), (22 + i * 32, 240))
    for i, k in enumerate(M): body(s, k, t, 86 + i * 32, 256)
    sheet.append(s)
save(sheet, D / 'mage-ideas.gif', 4)
for k in M:
    fr = []
    for t in range(6): f = Image.new('RGBA', (16, 16)); body(f, k, t, 0, 16); fr.append(f)
    save(fr, D / f'mage-{k}.gif')
if len(sys.argv) > 2:
    o = Image.new('RGBA', (212 * 4, 264 * 2))
    for i, t in enumerate((0, 1, 3, 4, 5, 6, 7, 9)): o.paste(sheet[t], (i % 4 * 212, i // 4 * 264))
    o.resize((o.width * 2, o.height * 2), 0).save(sys.argv[2])
