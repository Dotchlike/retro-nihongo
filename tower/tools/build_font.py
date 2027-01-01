#!/usr/bin/env python3
"""게임에 실제로 쓰는 글자만 Galmuri BDF에서 뽑아 font.js를 만든다.
사용법: python3 build_font.py <npm galmuri 패키지의 dist 폴더>"""
import json, pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent
dist = pathlib.Path(sys.argv[1])
need = set(map(chr, range(32, 127))) | {c for f in ('game.js', 'art.js', 'select.js') for c in (root / f).read_text('utf8') if '가' <= c <= '힣' or c in '▶◀▲▼♥…·×'}

def bdf(path):
    out, asc = {}, 0
    code = None
    lines = iter(path.read_text('utf8').splitlines())
    for l in lines:
        k, _, v = l.partition(' ')
        if k == 'FONT_ASCENT': asc = int(v)
        elif k == 'ENCODING': code = int(v)
        elif k == 'DWIDTH': adv = int(v.split()[0])
        elif k == 'BBX': bw, bh, bx, by = map(int, v.split())
        elif k == 'BITMAP':
            rows = [next(lines).strip() for _ in range(bh)]
            if code > 0 and chr(code) in need: out[chr(code)] = [adv, bx, by, bw, ''.join(rows)]
    return {'a': asc, 'g': out}

fonts = {'S': bdf(dist / 'Galmuri9.bdf'), 'B': bdf(dist / 'Galmuri11-Bold.bdf')}
print({k: (len(v['g']), v['a'], sorted(need - set(v['g']))) for k, v in fonts.items()})
(root / 'font.js').write_text('/* Galmuri (c) Lee Minseo, SIL Open Font License 1.1 - https://quiple.dev/galmuri - 사용 글자만 추린 비트맵 */\nconst FONT = ' + json.dumps(fonts, ensure_ascii=False, separators=(',', ':')) + ';\n', 'utf8')
