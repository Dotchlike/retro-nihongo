'use strict';
/* 256x240 인덱스 컬러 프레임버퍼와 도트 그림. 모든 그리기는 정수 좌표라 어떤 요소도 반픽셀에 걸리지 않는다. */
const W = 256, H = 240;
const fb = new Uint8Array(W * H);
const pal = [0], palHex = ['000000'];
function col(hex) { let i = palHex.indexOf(hex, 1); if (i < 0) { i = palHex.push(hex) - 1; pal[i] = (255 << 24 | parseInt(hex.slice(4), 16) << 16 | parseInt(hex.slice(2, 4), 16) << 8 | parseInt(hex.slice(0, 2), 16)) >>> 0; } return i; }

// A~P: 원본 GIF에서 그대로 뽑은 색
const KEY = {
  A: 'fee761', B: '3e8948', C: 'ead4aa', D: 'ffffff', E: '0099db', F: 'ff7684', G: '265c42', H: '63c74d', I: 'e4a672', J: '193c3e',
  K: '124e89', L: '181425', M: '5a6988', N: '8b9bb4', O: 'c6d4e9', P: '3a4466',
  Q: 'e43b44', R: 'a22633', S: 'f77622', T: 'feae34', U: '733e39', V: '3e2731', W: 'b86f50', X: '68386c', Y: 'b55088', Z: '262b44',
  a: 'be4a2f', b: '2ce8f5', g: '3fa39b', h: '1f6b6e', i: '6fd0b8', k: '6b1427'
};
const CI = {}; for (const k in KEY) CI[k] = col(KEY[k]);
const BLACK = col('0b0912');
const WALL = ['140f1f', '1e172d', '2a203c', '392c4d', '4c3b60', '665076', '8a6d86'].map(col);
const STAIR = ['1d1220', '36222b', '56363a', '7c5047', 'a87257', 'd09c70', 'f0cc98'].map(col);
const SKY = ['d9785a', 'b0526a', '7a3d74', '4c3270', '302a5a', '1f2046', '141535', '0e0e26'].map(col);
const GRASS = ['12202c', '182c33', '21403c', '2f5a45'].map(col);
const HILL = col('54305f'), TREE = col('1b1b38'), CLOUD = [col('8a5583'), col('c08a95')], MOON = [col('f6ecc4'), col('ddcba0')];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16;

function px(x, y, c) { if (x >= 0 && x < W && y >= 0 && y < H) fb[y * W + x] = c; }
function rect(x, y, w, h, c) { for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) fb[j * W + i] = c; }
function disc(cx, cy, r, c) { const q = r * r + r * .8; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= q) px(cx + x, cy + y, c); }
function line(x0, y0, x1, y1, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) px(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c); }
function poly(p, c) {
  let a = 1e9, b = -1e9; for (const q of p) { a = Math.min(a, q[1]); b = Math.max(b, q[1]); }
  for (let y = Math.floor(a); y <= b; y++) {
    const xs = []; for (let i = 0; i < p.length; i++) { const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length], Y = y + .5; if ((y0 <= Y) != (y1 <= Y)) xs.push(x0 + (Y - y0) * (x1 - x0) / (y1 - y0)); }
    xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) px(x, y, c);
  }
}
function S(txt) { const r = txt.trim().split(/\s+/), w = Math.max(...r.map(v => v.length)), d = new Uint8Array(w * r.length); r.forEach((v, y) => { for (let x = 0; x < v.length; x++) if (v[x] != '.') d[y * w + x] = CI[v[x]]; }); return { w, h: r.length, d }; }
// x: 중심, y: 발밑(마지막 줄 바로 아래). r0~r1 줄만 그릴 수 있다.
function spr(s, x, y, f = 1, flash = 0, r0 = 0, r1 = s.h) {
  const l = x - (s.w >> 1), rr = l + s.w - 1; y -= s.h;
  for (let j = r0; j < r1; j++) for (let i = 0; i < s.w; i++) { const c = s.d[j * s.w + i]; if (c) px(f > 0 ? l + i : rr - i, y + j, flash || c); }
}

/* ---------- 주인공: 원본 도트 ---------- */
// 기사 깃털 6프레임 = 궁수 포니테일 6프레임. 0번 프레임의 실루엣이 두 GIF에서 똑같아서 같은 움직임을 그대로 옮겼다.
const PLUME = [
`.....KKKKK...... ....KKKKKKK..... .K..KKKKKKK..... .KKKKK.KKK...... ..KKK...KK......`,
`......KKKKK..... .....KKKKKKK.... ....KKKKKKKK.... ...KKK.KKKK..... ..KK....KK......`,
`....KKKKKK...... ...KKKKKKKK..... ...KKKKKKKK..... ..KKK..KKKK..... ..K.....KK......`,
`...KKKKKK....... ..KKKKKKKK...... ..KK..KKKK...... ..K....KKK...... ...K....KK......`,
`...KKKKK........ ..KKKKKKKK...... .K..KKKKKKK..... ......KKKKK..... ........KK......`,
`.....KKKKK...... ....KKKKKKK..... .KKKKKKKKKK..... ...KKK.KKKK..... ........KK......`];
const ponytail = t => { const r = t.replace(/K/g, 'A').split(' '); r[4] = r[4].slice(0, 8) + 'BB' + r[4].slice(10); return r.join(' '); };
const KBODY = `......LLLLLL.... .....LMNODONL... ....LPMMMMMMML.. ....LPMLMLMLML.. ....LPMLMLMLML.. ....LPMNMNMNML.. ...LLLLLLLLLLL.. ..LNLPMNODONMLL. ..LMLPMMMMMMMLL. ..LL.LLLLLLLLLL. .....LP....LP...`;
const ABODY = `......AAAAAA.... .....AAAACAAA... ...AAAAACCCAAAA. ....AAACDCCDAA.. ....ACCCECCECA.. ....AACFCCCCFA.. ....GGBBBBBBBG.. ...GCGBHCCCHBCG. ...GIGBJJJJJBIG. ...GGICBBBBICGG. .....JG....JG...`;
// 불꽃 술사: 깃털 실루엣을 불꽃색으로 칠한다
const blaze = t => { const r = t.split(' '), g = (x, y) => r[y] && r[y][x] == 'K'; return r.map((q, y) => [...q].map((c, x) => c != 'K' ? '.' : y && x > 6 && g(x - 1, y) && g(x + 1, y) && g(x, y - 1) ? 'A' : x > 5 && g(x - 1, y) && g(x + 1, y) ? 'T' : x > 3 ? 'S' : 'Q').join('')).join(' '); };
const PBODY = `......STTTTS.... .....STAATTTS... ....QSTTIITTSS.. ....QSTIDIIDSS.. ....SIIIRIIRIS.. ....SSIFIIIIFS.. ....XXZZZZZZZX.. ...XIXZTZZZTZIX. ...XWXZZTTTZZWX. ...XXZZZZZZZZXX. .....VU....VU...`;
const HERO = {
  pyro: { fr: PLUME.map(p => S(blaze(p) + ' ' + PBODY)), neck: 11, feet: [5, 11] },
  knight: { fr: PLUME.map(p => S(p + ' ' + KBODY)), neck: 11, feet: [5, 11] },
  archer: { fr: PLUME.map(p => S(ponytail(p) + ' ' + ABODY)), neck: 11, feet: [5, 11] }
};

/* ---------- 적 ---------- */
const FOE = {
  goblin: { neck: 11, feet: [5, 10], fr: [S(`................ .....QQQQQQ..... ....QQQQQQQQ.... ...QQFQQQQQQQ... ...RRRRRRRRRR... GH.HHHHHHHHHH.HG GHHHHHHHHHHHHHHG .GHHHDLHHHDLHHG. ..GHHDLHHHDLHH.. ...GHHHHBHHHHH.. ....GDLDLDLDH... ....UUUUUUUUU... ...HUWWWWWWWUH.. ...HUWTTTTTWUH.. ....UUUUUUUUU... .....LB...LB....`)] },
  bones: { neck: 11, feet: [5, 10], fr: [S(`................ .....DDDDDD..... ....DDDDDDDDD... ...ODDDDDDDDDD.. ...ODLLLDDLLLD.. ...ODLQLDDLQLD.. ...ODLLLDDLLLD.. ...NODDDLDDDDD.. ....NODDDDDDD... .....LDLDLDL.... .....NDNDNDN.... ...NN.DDDDD.NN.. ...DO.LNLNL.OD.. ...ON.DDDDD.NO.. ......LNLNL..... .....DN...DN....`)] },
  mage: { neck: 10, feet: [], fr: [S(`......YYY....... ....YYXXX....... ...YXXXXXX...... ....XXXXXXX..... ...XXXXXXXXX.... .TTTTTTTTTTTTT.. ...LLLLLLLLLL... ...LLTTLLTTLL... ...LLDTLLDTLL... ....LLLLLLLL.... ...XXYYYYYYXX... ..XXXXYYYYXXXX.. ..XCXXYTTYXXCX.. ..XXXXYYYYXXXX.. ...XXXYYYYXXX... ..XXXXXYYXXXXX..`)] },
  bat: { fr: [S(`................ L..L......L..L.. XL.XL....LX.LX.. XXLXXL..LXXLXXL. XXXXXXLLXXXXXXX. .XXXXXXXXXXXXX.. ..X.XXTXXTXX.X.. .....XXXXXX..... .....XDXXDX..... ......X..X...... ................ ................`), S(`................ ................ ................ ....L......L.... ....XL.LL.LX.... ..XXXXXXXXXXXX.. .XXXXXTXXTXXXXX. XXXX.XXXXXX.XXXX XX.X.XDXXDX.X.XX X....X....X....X ................ ................`)] },
  ogre: { neck: 12, feet: [5, 13], fr: [S(`.....T..........T....... ....TTD........DTT...... ....CTTLLLLLLLLTTC...... .....CLggggggggLC....... ....LggggggggiiggL...... ....LhgggggggggggL...... ...LgLLLLgggLLLLggL..... ...LhggDLgggDLgggiL..... ....LhgQLgggQLgggL...... ....LhggghhhggggLL...... ....LhLLLLLLLLLggL...... ....LLDLDDLDDLDgL....... ..LLLLhLLLLLLLhgLLLL.... .LhggggLgggiiggggggiL... LhhgggLgggggiiiggLgggL.. LhhggLhgggggggggggLggL.. LhhggLhggghhggggggLggL.. LhhggLUUUUUUUUUUUULggL.. .LhgLLUTUUTTUUTUUULgL... .LLL.LVVVVVVVVVVVVLLL... .....LVWVVWVVWVVWVL..... .....LhggLLLLLhggL...... .....LhggL...LhggL...... .....LLLLL...LLLLL......`)] }
};
FOE.ogre.feet = [];
/* ---------- 용 ---------- */
const DHEAD = S(`..TT.....T.................. ...CTT...TT................. ....CTTT.CTT................ ......CTTLCTTLLL............ .......CLLQQQQQQLL.......... ......LLQQQQSSQQQQLLL....... .....LQQQLLLQQQSSQQQQLLL.... ....LRQQLDTTLQQQQQSSQQQQLL.. ....LRQQLLTLTQQQQQQQQSLLSQL. ...LRRQQQLLLLQQQQQQQQQQQQQQL ..TLRRRQQQQQQQQQQQQQQQQQQQQL .TTLRRRRQQQRRRRRRRRRRRRRRRL. ...LRRRRRRLDLLDLLDLLDLLDLL.. ....LkRRRLL.D..D..D..D..D...`);
const DJAW = S(`.....LRRRLD..D..D..D..... .....LRRRRLLDLLDLLDLLL... ......LRRRRRRRRRRRRRRL... .......LLkkRRRRRRRRLL.... .........LLLLLLLLLL......`);
/* ---------- 소품 ---------- */
const PROP = {
  pot: S(`...LLLLLL... ..LWWWWWWL.. ...LUUUUL... ..LWWWWWWL.. .LaWWCCWWWL. LUaWWWWWWWWL LUTTUTTUTTUL LUaWWWWWWWWL .LUaaWWWWWL. ..LUUaaaWL.. ...LLLLLL...`),
  meat: S(`....LLLL.... ..LLWWWWLL.. .LWWIIWWWWL. .LWIIWWWWaL. .LWWWWWWaaL. ..LWWWWaaLLL ...LLaaLLCDL .....LL..LDD .........LL.`),
  apple: S(`....LU... ..LLULL.. .LQQUQQL. LQFQQQQRL LQQQQQQRL LQQQQQRRL .LQQQRRL. ..LLLLL..`),
  potion: S(`..LLLL.. ..LUUL.. ...LL... ..LDDL.. .LDbbEL. LDbbbbEL LbbbbEEL .LbEEEL. ..LLLL..`),
  coin: S(`.LLLL. LTAATL LADATL LAATTL LATATL LTTTTL .LLLL.`),
  coin2: S(`..LL.. ..LAL. ..LAL. ..LAL. ..LTL. ..LTL. ..LL..`),
  arrow: S(`N.........L.. NNUUUUUUUUOOL N.........L..`), arrowC: S(`..A......bbb. bAAbbbbbbbDDDD ..A......bbb.`),
  arrowUp: S(`......LOO .....LOOL ......UOL .....U... ....U.... ...U..... NNU...... .NN...... .N.......`), arrowDn: S(`N.N .N. .U. .U. .U. .U. .U. .U. LOL .O.`),
  fire: [S(`...SS... ..STTS.. .STAATS. .SAAAAS. .SAAATS. ..STTS.. ...SS...`), S(`..QSS... .SSTTSQ. .STAATS. QSAAATS. .STAATS. .QSTTSS. ...SSQ..`)],
  // 적의 탄은 술사의 불과 헷갈리지 않게 어두운 테두리와 다른 색을 쓴다
  dark: [S(`..LLLL.. .LXXXXL. LXYYYYXL LXYDDYXL LXYDDYXL LXYYYYXL .LXXXXL. ..LLLL..`), S(`.L.LL.L. .LXYYXL. LXYYYYXL LYYDDYYL LYYDDYYL LXYYYYXL .LXYYXL. .L.LL.L.`)],
  drake: [S(`..LLLL.. .LRRRRL. LRQQQQRL LRQFFQRL LRQFFQRL LRQQQQRL .LRRRRL. ..LLLL..`), S(`.L.LL.L. .LRQQRL. LRQQQQRL LQQFFQQL LQQFFQQL LRQQQQRL .LRQQRL. .L.LL.L.`)],
  bolt: [S(`.Q.SSS... Q.SSTTTS. .QSTAADAS QSSTAADAS .QSSTTTS. ..Q.SSS..`), S(`Q..SSS... .QSSTTTS. QSSTAADAS .QSTAADAS Q.SSTTTS. ...SSSQ..`)],
  wisp: [S(`..Q .SQ QSS STS STS .A.`), S(`.Q. QS. QSQ STS STS .A.`), S(`.Q. .SQ QSQ STS STS .A.`)],
  flame: [S(`....Q.... ...QQ.... ...QSQ... ..QSSQ.Q. .QSTSSQQ. .QSTTTSQ. QSTAATSSQ QSTAAATSQ .QSTATSQ.`), S(`......Q.. .Q...QQ.. .QQ.QSQ.. ..QQSSQ.. .QSSTSQ.. QSTTTSSQ. QSTAATTSQ QSTAAATSQ .QSTATSQ.`)],
  skull: S(`.OOOOO. OODDDOO ODLDLDO OOLDLOO .OOLOO. .OLOLO.`),
  torch: [S(`....Q... ...QS... ..QSSQ.. ..STTS.. .STAATS. .STAATS. ..STTS.. .LUUUUL. ..LWUL.. ..LWUL.. ...LL...`), S(`...Q.... ...SQ.Q. ..QSSQ.. .QSTTS.. .STAATS. .STAATS. ..STTS.. .LUUUUL. ..LWUL.. ..LWUL.. ...LL...`)]
};
const texWindow = S(`....PPPPPP.... ..PPMMMMMMPP.. .PMMZZZZZZMMP. .PMZZKKKKZZMP. PMZZKKLKKKZZMP PMZKKKLKKKKZMP PMZKKKLKKKKZMP PMZKKKLKKKKZMP PMZLLLLLLLLZMP PMZKKKLKKKKZMP PMZKKKLKEKKZMP PMZKKKLKKEKZMP PMZKKKLKKKKZMP PMZLLLLLLLLZMP PMZKKKLKKKKZMP PMZKKKLKKKKZMP PMZKKKLKKKKZMP PNNNNNNNNNNNNP MMMMMMMMMMMMMM`);
const texBanner = S(`TUUUUUUUUUUUUT .RQQQQQQQQQQR. .RQRQQQQQQRQR. .RQQQQTTQQQQR. .RQQQTTTTQQQR. .RQQTTQQTTQQR. .RQQTQTTQTQQR. .RQQTQTTQTQQR. .RQQTTQQTTQQR. .RQQQTTTTQQQR. .RQQQQTTQQQQR. .RQRQQQQQQRQR. .RQQQQQQQQQQR. .RQQQQQQQQQQR. .RQQQQQQQQQQR. .RTTTTTTTTTTR. .RQQQQQQQQQQR. .RRQQQ..QQQRR. ..RRQ....QRR.. ...R......R...`);
const texGate = S(`..........PPPPPPPPPP.......... .......PPPMMNNNNNNMMPPP....... .....PPMMNNPPPPPPPPNNMMPP..... ....PMMNPPPLLLLLLLLPPPNMMP.... ...PMNPPLLLUUUULUUUULLLPPNMP.. ..PMNPLLUUULUUULUUULUUULLPNMP. ..PMPLLUUUULUUULUUULUUUULLPMP. .PMNPLUUUUULUUULUUULUUUUULPNMP .PMPLUUUUUULUUULUUULUUUUUULPMP .PMPLUUUUUULUUULUUULUUUUUULPMP .PMPLLLLLLLLLLLLLLLLLLLLLLLPMP .PMPLTNNNNNNNNNLNNNNNNNNNTLPMP .PMPLLLLLLLLLLLLLLLLLLLLLLLPMP .PMPLUUUUUULUUULUUULUUUUUULPMP .PMPLUUUUUULUUULUUULUUUUUULPMP .PMPLUUUUUULUUULUUULUUUUUULPMP .PMPLUUUUUULUUTLTUULUUUUUULPMP .PMPLUUUUUULUTLLLTULUUUUUULPMP .PMPLUUUUUULUTLLLTULUUUUUULPMP .PMPLUUUUUULUUTLTUULUUUUUULPMP .PMPLUUUUUULUUULUUULUUUUUULPMP .PMPLUUUUUULUUULUUULUUUUUULPMP .PMPLLLLLLLLLLLLLLLLLLLLLLLPMP .PMPLTNNNNNNNNNLNNNNNNNNNTLPMP .PMPLLLLLLLLLLLLLLLLLLLLLLLPMP .PMPLUUUUUULUUULUUULUUUUUULPMP .PMPLUUUUUULUUULUUULUUUUUULPMP .PMPLUUUUUULUUULUUULUUUUUULPMP .PMPLUUUUUULUUULUUULUUUUUULPMP .PMPLUUUUUULUUULUUULUUUUUULPMP PMMPLUUUUUULUUULUUULUUUUUULPMMP PNNPLUUUUUULUUULUUULUUUUUULPNNP`);

/* ---------- 무기: 1:0, 2:1, 1:1 기울기만 써서 계단 현상이 고른 16방향 ---------- */
const DIR = [[1, 0], [2, 1], [1, 1], [1, 2], [0, 1], [-1, 2], [-1, 1], [-2, 1], [-1, 0], [-2, -1], [-1, -1], [-1, -2], [0, -1], [1, -2], [1, -1], [2, -1]];
const BLADES = {
  great: { len: 34, half: 3.1, grip: 6, guard: 6, c: ['D', 'O', 'N', 'M'], hilt: 'T', wrap: 'U', out: 'L', tip: 6 },
  club: { len: 11, half: 1.7, grip: 2, guard: 0, c: ['W', 'W', 'U', 'U'], hilt: 'U', wrap: 'U', out: 'V', tip: 1 },
  sabre: { len: 14, half: 1.1, grip: 2, guard: 2, c: ['O', 'O', 'N', 'N'], hilt: 'a', wrap: 'U', out: 'L', tip: 3 },
  maul: { len: 23, half: 3.6, grip: 4, guard: 0, c: ['W', 'a', 'a', 'U'], hilt: 'U', wrap: 'V', out: 'L', tip: 1, thin: 9 },
  staff: { len: 13, half: .6, grip: 5, guard: 0, c: ['W', 'W', 'W', 'W'], hilt: 'U', wrap: 'W', out: 'V', tip: 0, gem: 1 }
};
const bladeCache = {};
function blade(kind, k) {
  k = (k % 16 + 16) % 16; const id = kind + k; if (bladeCache[id]) return bladeCache[id];
  const b = BLADES[kind], R = Math.max(48, b.len + 12), n = R * 2 + 1, d = new Uint8Array(n * n), [vx, vy] = DIR[k], L = Math.hypot(vx, vy), ux = vx / L, uy = -vy / L;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const t = x * ux + y * uy; let w = -x * uy + y * ux; if (k > 4 && k < 13) w = -w; const a = Math.abs(w); let c = 0;
    if (b.gem && Math.hypot(t - b.len, w) < 2.6) c = w < 0 ? 'b' : 'E';
    else if (t >= -b.grip && t < 0 && a <= 1) c = b.wrap;
    else if (b.guard && t < -b.grip && t >= -b.grip - 2.4 && a <= 1.6) c = b.hilt;
    else if (b.guard && t >= 0 && t < 2.4 && a <= b.guard) c = b.hilt;
    else if (t >= 0 && t <= b.len) {
      const h = b.thin && t < b.thin ? 1 : t > b.len - b.tip ? b.half * (b.len - t) / b.tip + .35 : b.half;
      if (a <= h) c = b.c[w < -b.half * .45 ? 0 : w < 0 ? 1 : w < b.half * .55 ? 2 : 3];
    }
    if (c) d[(y + R) * n + x + R] = CI[c];
  }
  const o = CI[b.out], e = d.slice();
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x; if (!d[i] && (d[i - 1] || d[i + 1] || d[i - n] || d[i + n])) e[i] = o; }
  return bladeCache[id] = { w: n, h: n, d: e, R };
}
function drawBlade(kind, k, x, y, f, flash) { const s = blade(kind, k); for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const c = s.d[j * s.w + i]; if (c) px(x + f * (i - s.R), y + j - s.R, flash || c); } }
// 베기 잔상: a0(꼬리) -> a1(머리), 단위는 도
function crescent(x, y, r0, r1, a0, a1, f, fade = 0) {
  const span = a1 - a0; if (Math.abs(span) < 4) return;
  for (let j = -r1; j <= r1; j++) for (let i = -r1; i <= r1; i++) {
    const r = Math.hypot(i, j); if (r > r1 || r < r0) continue;
    let a = Math.atan2(-j, i) * 180 / Math.PI, t = (a - a0) / span; if (t < 0 || t > 1) { t = (a + 360 - a0) / span; if (t < 0 || t > 1) t = (a - 360 - a0) / span; } if (t < 0 || t > 1) continue;
    const inner = r1 - (r1 - r0) * t; if (r < inner) continue; if (t - fade < bay(i + 64, j + 64) * .6) continue;
    const q = (r1 - r) / (r1 - r0); px(x + f * i, y + j, q < .3 ? CI.D : q < .6 ? CI.O : CI.N);
  }
}
function bow(x, y, f, up, pull) {
  const p = (a, r, c) => { a += up ? 45 : 0; a = a * Math.PI / 180; px(x + f * Math.round(Math.cos(a) * r), y - Math.round(Math.sin(a) * r), c); };
  const tip = s => { const a = (s * 62 + (up ? 45 : 0)) * Math.PI / 180; return [x + f * Math.round(Math.cos(a) * 10), y - Math.round(Math.sin(a) * 10)]; };
  const n = 4 - pull, q = up ? Math.PI / 4 : 0, nx = x + f * Math.round(Math.cos(q) * n), ny = y - Math.round(Math.sin(q) * n);
  for (const s of [-1, 1]) { const t = tip(s); line(t[0], t[1], nx, ny, CI.O); }
  for (let a = -66; a <= 66; a += 3) { p(a, 11, CI.V); p(a, 10, Math.abs(a) < 14 ? CI.T : CI.W); }
  return [nx, ny];
}

/* ---------- 글자(Galmuri 비트맵) ---------- */
function glyph(font, ch) { const g = FONT[font].g[ch] || FONT[font].g['?']; if (!g.b) { const [w, x, y, bw, hex] = g; g.b = []; const n = bw + 7 >> 3; for (let i = 0; i < hex.length; i += n * 2) g.b.push(parseInt(hex.substr(i, n * 2), 16) >>> 0); g.n = n * 8; } return g; }
function textW(s, font = 'S') { let w = 0; for (const c of s) w += glyph(font, c)[0]; return w; }
function text(s, x, y, c = CI.D, font = 'S', shadow = CI.L) {
  const put = (dx, dy, k) => { let q = x + dx; for (const ch of s) { const g = glyph(font, ch), top = y + dy + FONT[font].a - g[2] - g.b.length; g.b.forEach((r, j) => { for (let i = 0; i < g[3]; i++) if (r >>> (g.n - 1 - i) & 1) px(q + g[1] + i, top + j, k); }); q += g[0]; } };
  if (shadow) { put(1, 0, shadow); put(0, 1, shadow); put(1, 1, shadow); } put(0, 0, c);
}
const ctext = (s, y, c, font, sh) => text(s, W - textW(s, font) >> 1, y, c, font, sh);
// 제목 로고: 비트맵 글자를 Scale3x로 키워 1픽셀 단위 윤곽을 유지한다
let logoSpr;
function logo(s) {
  if (logoSpr) return logoSpr; const w = textW(s, 'B') + 2, h = 16, g = new Uint8Array(w * h);
  const sv = fb.slice(); fb.fill(0); text(s, 1, 1, CI.D, 'B', 0); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = fb[y * W + x] ? 1 : 0; fb.set(sv);
  const at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : g[y * w + x], n = w * 3, m = h * 3, d = new Uint8Array((n + 4) * (m + 5)), Q = n + 4;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const A = at(x - 1, y - 1), B = at(x, y - 1), C = at(x + 1, y - 1), D = at(x - 1, y), E = at(x, y), F = at(x + 1, y), G = at(x - 1, y + 1), Hh = at(x, y + 1), I = at(x + 1, y + 1);
    let o = [E, E, E, E, E, E, E, E, E];
    if (B != Hh && D != F) o = [D == B ? D : E, (D == B && E != C) || (B == F && E != A) ? B : E, B == F ? F : E, (D == B && E != G) || (D == Hh && E != A) ? D : E, E, (B == F && E != I) || (Hh == F && E != C) ? F : E, D == Hh ? D : E, (D == Hh && E != I) || (Hh == F && E != G) ? Hh : E, Hh == F ? F : E];
    o.forEach((v, i) => { if (v) d[(y * 3 + (i / 3 | 0) + 2) * Q + x * 3 + i % 3 + 2] = 1; });
  }
  const e = new Uint8Array(d.length), ramp = [CI.D, CI.A, CI.T, CI.S, CI.Q];
  for (let y = 0; y < m + 5; y++) for (let x = 0; x < Q; x++) {
    if (d[y * Q + x]) { const v = (y - 6) / (m - 12) * 4.4 - .6; e[y * Q + x] = ramp[Math.max(0, Math.min(4, Math.floor(v + bay(x, y))))]; continue; }
    let k = 0; for (let j = -3; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < Q && d[Y * Q + X]) k = 1; } if (k) e[y * Q + x] = CI.L;
  }
  return logoSpr = { w: Q, h: m + 5, d: e };
}
