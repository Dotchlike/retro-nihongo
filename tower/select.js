'use strict';
/* ===== 캐릭터 선택창 (홀로 버전) =====
   전신은 16x16을 확대한 것이 아니라 1픽셀 단위로 새로 그린다. 부위마다 윤곽선을 둘러 겹친다.
   머리 위 장식만은 원본 6프레임을 Scale3x로 키워 게임 속 흔들림과 똑같이 맞춘다. */
const PW = 190, PH = 150, PX = 86, PY = 138, lay = new Uint8Array(PW * PH), tmp = new Uint8Array(PW * PH);
const dot = (x, y, c) => { x += PX; y += PY; if (x > 0 && x < PW - 1 && y > 0 && y < PH - 1) tmp[y * PW + x] = c; };
const ink = (c, ...a) => typeof c == 'function' ? CI[c(...a)] : CI[c];
function oval(cx, cy, rx, ry, c) { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const u = x / (rx + .4), v = y / (ry + .4); if (u * u + v * v <= 1) dot(cx + x, cy + y, ink(c, cx + x, cy + y, u, v)); } }
function shape(p, c) { let a = 1e9, b = -1e9; for (const q of p) { a = Math.min(a, q[1]); b = Math.max(b, q[1]); } for (let y = Math.floor(a); y < b; y++) { const xs = []; p.forEach(([x0, y0], i) => { const [x1, y1] = p[(i + 1) % p.length], Y = y + .5; if (y0 <= Y != y1 <= Y) xs.push(x0 + (Y - y0) * (x1 - x0) / (y1 - y0)); }); xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) { const l = Math.round(xs[i]), r = Math.round(xs[i + 1]); for (let x = l; x < r; x++) dot(x, y, ink(c, x, y, (x - l + .5) / (r - l) * 2 - 1, (y - a) / (b - a) * 2 - 1)); } } }
const box = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, ink(c, x + i, y + j, 0, 0)); };
function limb(x0, y0, x1, y1, r, c) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) || 1; for (let i = 0; i <= n; i++) oval(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), r, r, c); }
function part(fn, line = 'L') { tmp.fill(0); fn(); const o = line && CI[line]; for (let i = PW; i < tmp.length - PW; i++) { if (tmp[i]) lay[i] = tmp[i]; else if (o && (tmp[i - 1] || tmp[i + 1] || tmp[i - PW] || tmp[i + PW])) lay[i] = o; } }
const round = r => (x, y, u, v) => r[Math.max(0, Math.min(r.length - 1, Math.floor((u * .3 - v * .62 + .62) / 1.3 * r.length)))]; // 어두움 -> 밝음, 빛은 오른쪽 위
const tube = r => (x, y, u) => r[u < -.55 ? 0 : u < .05 ? 1 : u < .5 ? r.length - 1 : 1];
const STEEL = ['P', 'M', 'M', 'N', 'O'], SKIN = ['I', 'C', 'C', 'C'], TAN = ['W', 'I', 'I', 'I'], LEAF = ['G', 'B', 'B', 'H'], BOOT = ['V', 'U', 'W'], NIGHT = ['L', 'Z', 'Z', 'P'], PLUM = ['k', 'X', 'X', 'Y'];
function scale3(d, w, h) { const o = new Uint8Array(w * h * 9), at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const A = at(x - 1, y - 1), B = at(x, y - 1), C = at(x + 1, y - 1), D = at(x - 1, y), E = at(x, y), F = at(x + 1, y), G = at(x - 1, y + 1), J = at(x, y + 1), I = at(x + 1, y + 1); let q = Array(9).fill(E); if (B != J && D != F) q = [D == B ? D : E, D == B && E != C || B == F && E != A ? B : E, B == F ? F : E, D == B && E != G || D == J && E != A ? D : E, E, B == F && E != I || J == F && E != C ? F : E, D == J ? D : E, D == J && E != I || J == F && E != G ? J : E, J == F ? F : E]; q.forEach((v, i) => o[(y * 3 + (i / 3 | 0)) * w * 3 + x * 3 + i % 3] = v); } return { w: w * 3, h: h * 3, d: o }; }
const CREST = {};
for (const k of ['knight', 'archer', 'pyro']) CREST[k] = HERO[k].fr.map(f => { const s = scale3(f.d.slice(0, 16 * 5), 16, 5), c = s.d.slice(), at = (x, y) => x < 0 || y < 0 || x >= s.w || y >= s.h ? 0 : c[y * s.w + x]; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (at(x, y) && k != 'pyro' && at(x, y) != CI.B) { const up = !at(x, y - 1) || !at(x, y - 2), dn = !at(x, y + 1) || !at(x, y + 2), hi = k == 'knight' ? CI.E : CI.D, lo = k == 'knight' ? CI.Z : CI.T; if (up && x > 18 && x < 30) s.d[y * s.w + x] = hi; else if (dn || !at(x - 1, y)) s.d[y * s.w + x] = lo; } return s; });
const crest = (k, f, x, y) => part(() => { const s = CREST[k][f]; for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const c = s.d[j * s.w + i]; if (c) dot(x + i - 24, y + j - 15, c); } }, k == 'pyro' ? 'R' : 'L');
const FLAME3 = PROP.flame.map(s => scale3(s.d, s.w, s.h)), WISP3 = PROP.wisp.map(s => scale3(s.d, s.w, s.h));
const stampP = (s, x, y) => part(() => { for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const c = s.d[j * s.w + i]; if (c) dot(x + i - (s.w >> 1), y + j - s.h, c); } }, 0);
BLADES.huge = { len: 84, half: 7, grip: 13, guard: 14, c: ['D', 'O', 'N', 'M'], hilt: 'T', wrap: 'U', out: 'L', tip: 14, big: 1 };
const bigSword = (k, x, y) => part(() => { const s = blade('huge', k); for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const c = s.d[j * s.w + i]; if (c) dot(x + i - s.R, y + j - s.R, c); } }, 0);

const face = (y, eye, dark) => { for (const x of [-5, 8]) { box(x, y, 5, 7, 'D'); box(x + 1, y + 1, 4, 6, eye); box(x + 2, y + 3, 2, 3, dark); box(x + 1, y + 1, 2, 2, 'D'); box(x - (x < 0 ? 1 : 0), y - 1, 6, 1, 'L'); } box(-9, y + 8, 4, 2, 'F'); box(13, y + 8, 3, 2, 'F'); };
function knightP(f, b, t) {
  const at = t < 0 ? -1 : t < 9 ? 0 : t < 12 ? 1 : t < 15 ? 2 : t < 18 ? 3 : 4, k = at < 0 ? 5 : [6, 4, 2, 0, 15][at], h = at < 0 ? [-19, -25 + b] : [[-20, -30], [2, -44], [20, -40], [26, -26], [25, -18]][at], lean = at < 1 ? 0 : 3;
  part(() => shape([[-11, -37 + b], [9, -37 + b], [8, -8], [-8 - f % 3, -3], [-22 - [0, 2, 3, 3, 2, 1][f], -4 - f % 2], [-17, -20]], (x, y, u) => u < -.5 ? 'Z' : u < -.3 || u > .2 && u < .4 ? 'Z' : 'K'));
  if (at < 1) bigSword(k, ...h);
  for (const x of [-8, 7]) { part(() => shape([[x - 5, -17], [x + 5, -17], [x + 5, -4], [x - 5, -4]], tube(['P', 'M', 'O']))); part(() => { shape([[x - 6, -5], [x + 5, -5], [x + 8, -1], [x + 8, 1], [x - 6, 1]], (X, y) => y < -3 ? 'N' : 'M'); }); part(() => oval(x + 1, -13, 4, 3, round(STEEL))); }
  part(() => shape([[-12, -37 + b], [13, -37 + b], [11, -23 + b], [12, -13], [-11, -13], [-10, -23 + b]], (x, y, u, v) => v > .5 ? (Math.abs(x - 1) < 5 ? 'E' : x & 4 ? 'P' : 'M') : u < -.5 ? 'P' : u < 0 ? 'M' : u < .45 ? v < -.3 ? 'D' : 'O' : 'N'));
  part(() => { box(-10, -23 + b, 21, 3, 'U'); box(-1, -24 + b, 5, 5, 'T'); box(0, -23 + b, 3, 3, 'V'); });
  const arm = (x0, y0, x1, y1) => { part(() => limb(x0, y0, x1, y1, 4, round(['P', 'M', 'N']))); part(() => oval(x1, y1, 5, 5, round(STEEL))); };
  if (at < 0) arm(18, -31 + b, 20, -18 + b); else { arm(16 + lean, -32 + b, h[0] + 2, h[1] - 1); }
  part(() => oval(17 + lean, -34 + b, 7, 6, round(STEEL)));
  const hy = b, hx = lean; crest('knight', f, hx - 1, -61 + hy);
  part(() => { oval(1 + hx, -49 + hy, 17, 14, (x, y, u, v) => u < -.72 ? 'P' : v < -.45 ? u > .0 && u < .4 ? 'D' : u > -.35 && u < .65 ? 'O' : 'N' : u < -.3 ? 'M' : u > .75 ? 'M' : 'N'); shape([[-16 + hx, -49 + hy], [19 + hx, -49 + hy], [18 + hx, -33 + hy], [-15 + hx, -33 + hy]], (x, y, u) => u < -.72 ? 'P' : u < -.3 ? 'M' : u > .75 ? 'M' : 'N'); });
  part(() => { shape([[-17 + hx, -53 + hy], [20 + hx, -53 + hy], [20 + hx, -49 + hy], [-17 + hx, -49 + hy]], (x, y, u) => u < -.6 ? 'M' : u > 0 && u < .5 ? 'D' : 'O'); });
  part(() => { for (const x of [-6, 0, 6, 12]) { box(x + hx, -46 + hy, 3, 8, 'L'); } }, 0); part(() => { for (const x of [-6, 0, 6, 12]) box(x + hx, -45 + hy, 1, 2, at >= 0 ? 'b' : 'K'); }, 0);
  part(() => { shape([[-16 + hx, -35 + hy], [19 + hx, -35 + hy], [17 + hx, -31 + hy], [-14 + hx, -31 + hy]], (x, y, u) => u < -.5 ? 'P' : u > 0 && u < .5 ? 'O' : 'M'); });
  if (at < 0) { part(() => limb(-16, -32 + b, -18, -24 + b, 4, round(['P', 'M', 'N']))); part(() => oval(-18, -23 + b, 5, 5, round(STEEL))); part(() => oval(-16, -34 + b, 7, 6, round(STEEL))); }
  else { part(() => oval(-15 + lean, -34 + b, 7, 6, round(STEEL))); part(() => limb(-15 + lean, -30 + b, h[0] - 7, h[1] + 3, 4, round(['P', 'M', 'N']))); if (at) bigSword(k, ...h); part(() => oval(h[0], h[1], 5, 5, round(STEEL))); part(() => oval(h[0] - (at > 1 ? 7 : 0), h[1] + (at == 1 ? 7 : 2), 5, 5, round(STEEL))); }
}
function archerP(f, b, t) {
  const draw = t >= 0 && t < 16, shot = t >= 16 && t < 26, pull = draw ? Math.min(20, t * 2) : 0, bx = t < 0 ? 24 : 30, by = t < 0 ? -29 + b : -31 + b;
  part(() => shape([[-23, -45 + b], [-15, -48 + b], [-5, -20], [-13, -17]], tube(['V', 'U', 'W']))); part(() => { for (const [x, y] of [[-25, -52], [-21, -55], [-17, -54]]) { box(x, y + b, 3, 6, 'D'); box(x + 1, y + b + 1, 1, 7, 'Q'); } });
  for (const x of [-7, 6]) { part(() => shape([[x - 4, -20], [x + 4, -20], [x + 4, -9], [x - 4, -9]], tube(['I', 'C', 'C']))); part(() => { shape([[x - 5, -11], [x + 5, -11], [x + 5, -4], [x + 8, -1], [x + 8, 1], [x - 5, 1]], (X, y, u) => y < -8 ? 'W' : u < -.3 ? 'V' : 'U'); }); }
  part(() => shape([[-9, -36 + b], [11, -36 + b], [9, -25 + b], [15, -13], [8, -15], [1, -12], [-6, -15], [-13, -13], [-7, -25 + b]], (x, y, u, v) => v > .55 && y > -16 ? 'G' : u < -.45 ? 'G' : u > .1 && u < .5 ? 'H' : 'B'));
  part(() => { box(-7, -25 + b, 17, 3, 'U'); box(1, -26 + b, 4, 5, 'T'); });
  part(() => shape([[-3, -37 + b], [7, -37 + b], [2, -30 + b]], 'C'), 0);
  const bow = () => { part(() => { for (let a = -74; a <= 74; a++) { const r = a * Math.PI / 180, q = draw ? 27 : 30, X = Math.round(bx - q + 4 + Math.cos(r) * q), Y = Math.round(by + Math.sin(r) * 28); box(X, Y, 3, 2, Math.abs(a) < 13 ? 'T' : a < 0 ? 'W' : 'U'); } }); const tx = Math.round(bx - (draw ? 27 : 30) + 4 + Math.cos(1.29) * 27), ty = 27; part(() => { const nx = tx - pull, wob = shot ? (t & 1 ? 2 : -1) : 0; for (const s of [-1, 1]) for (let i = 0; i <= ty; i++) dot(Math.round(tx + (nx + wob - tx) * (1 - i / ty)), by + s * i, CI.O); }, 0); if (draw) part(() => { const nx = tx - pull; box(nx, by, bx - nx + 12, 1, 'W'); box(nx, by - 1, 6, 3, 'D'); shape([[bx + 11, by - 3], [bx + 18, by + .5], [bx + 11, by + 4]], 'O'); }); };
  const hx = t < 0 ? 0 : 2; part(() => limb(13, -31 + b, bx - 1, by, 3, round(['G', 'B', 'H']))); bow(); part(() => oval(bx + 2, by, 4, 4, round(BOOT)));
  part(() => { oval(-1 + hx, -48 + b, 19, 16, round(['T', 'T', 'A', 'A'])); shape([[-20 + hx, -46 + b], [18 + hx, -46 + b], [20 + hx, -33 + b], [14 + hx, -36 + b], [-14 + hx, -36 + b], [-21 + hx, -31 + b]], (x, y, u) => Math.abs(u) > .8 ? 'T' : 'A'); });
  part(() => { oval(2 + hx, -44 + b, 15, 12, (x, y, u, v) => u < -.75 || v > .8 ? 'I' : 'C'); }, 0);
  part(() => { face(-47 + b, 'E', 'K'); box(3, -36 + b, 4, 1, 'I'); box(4, -35 + b, 2, 1, 'Q'); }, 0);
  part(() => shape([[-18 + hx, -45 + b], [-16 + hx, -58 + b], [0 + hx, -64 + b], [14 + hx, -60 + b], [20 + hx, -50 + b], [20 + hx, -41 + b], [16 + hx, -47 + b], [13 + hx, -51 + b], [7 + hx, -49 + b], [4 + hx, -54 + b], [0 + hx, -48 + b], [-7 + hx, -49 + b], [-11 + hx, -43 + b], [-14 + hx, -36 + b]], (x, y, u, v) => v < -.45 && u > -.1 && u < .55 ? 'D' : v > .1 && u < -.6 ? 'T' : 'A'), 'W');
  crest('archer', f, hx - 3, -62 + b); part(() => { box(hx - 3, -64 + b, 9, 4, 'B'); box(hx - 1, -64 + b, 4, 2, 'H'); });
  const rx = t < 0 ? -15 : draw ? 24 - pull - 4 : -8, ry = t < 0 ? -18 + b : by + 1; part(() => limb(-10, -31 + b, rx, ry - 1, 3, round(['G', 'B', 'H']))); part(() => oval(rx, ry, 4, 4, round(SKIN)));
}
function pyroP(f, b, t) {
  const cast = t >= 0 && t < 20, up = cast ? -16 : t >= 20 ? -6 : 0, n = f % 2, hx = t >= 20 ? 3 : 0;
  part(() => { for (const x of [-7, 7]) shape([[x - 5, -5], [x + 5, -5], [x + 9, -1], [x + 9, 1], [x - 5, 1]], 'U'); });
  part(() => shape([[-10, -36 + b], [12, -36 + b], [11, -22 + b], [19, -4], [9, -2], [1, -4], [-8, -2], [-18, -4], [-9, -22 + b]], (x, y, u, v) => y > -7 ? 'T' : y > -9 ? 'U' : Math.abs(x - 1) < 2 && y > -20 ? 'T' : u < -.55 ? 'L' : u > .15 && u < .5 ? 'P' : 'Z'));
  part(() => { shape([[-10, -25 + b], [12, -25 + b], [12, -20 + b], [-10, -20 + b]], (x, y, u) => u < -.4 ? 'k' : 'X'); box(-2, -26 + b, 7, 7, 'T'); box(0, -24 + b, 3, 3, 'Q'); });
  const arm = (s, x, y) => { part(() => shape([[s * 9 + 1, -36 + b], [s * 14 + 1, -34 + b], [x + s * 5, y + 1], [x - s * 5, y + 7]], (X, Y, u) => u * s > .35 ? 'Y' : u * s < -.5 ? 'k' : 'X')); part(() => limb(x - s * 5, y + 6, x + s * 5, y + 1, 1, 'T'), 0); part(() => oval(x + s, y - 1, 4, 4, round(TAN))); };
  const ly = -24 + b + up, L = [cast ? -19 : -22, ly], R = [t >= 20 ? 27 : cast ? 21 : 24, ly]; arm(-1, ...L); arm(1, ...R);
  part(() => { oval(0 + hx, -47 + b, 19, 16, (x, y, u, v) => v > .3 && u < -.5 ? 'Q' : Math.abs(u) > .75 ? 'S' : 'T'); for (const [x, y, s] of [[-20, -45, -1], [-19, -37, -1], [20, -45, 1], [18, -37, 1]]) shape([[x + hx - s * 7, y + b - 6], [x + hx + s * (3 + n), y + b - 5 + n], [x + hx - s * 6, y + b + 5]], 'S'); }, 'R');
  part(() => oval(2 + hx, -44 + b, 15, 12, (x, y, u, v) => u < -.75 || v > .8 ? 'W' : 'I'), 0);
  part(() => { face(-47 + b, 'Q', 'k'); box(-4, -50 + b, 6, 1, 'U'); box(8, -50 + b, 6, 1, 'U'); box(1, -37 + b, 8, 1, 'V'); box(2, -36 + b, 6, 2, 'D'); box(2, -34 + b, 6, 1, 'V'); }, 0);
  part(() => shape([[-18 + hx, -44 + b], [-16 + hx, -57 + b], [-4 + hx, -64 + b], [10 + hx, -63 + b], [20 + hx, -51 + b], [19 + hx, -41 + b], [15 + hx, -50 + b], [11 + hx, -46 - n + b], [8 + hx, -53 + b], [3 + hx, -48 + n + b], [0 + hx, -54 + b], [-6 + hx, -47 - n + b], [-10 + hx, -50 + b], [-13 + hx, -38 + b]], (x, y, u, v) => v < -.4 && u > -.3 && u < .5 ? 'A' : v > 0 || u < -.7 ? 'S' : 'T'), 'R');
  crest('pyro', f, hx - 3, -60 + b);
  if (t < 0) { stampP(FLAME3[n], L[0] - 1, L[1] - 3); stampP(FLAME3[1 - n], R[0] + 2, R[1] - 3); }
}
const WHO = {
  knight: { n: '기사', p: knightP, s: [5, 2, 2], d: ['거대한 검으로', '막고 크게 벤다'] },
  archer: { n: '궁수', p: archerP, s: [2, 4, 5], d: ['멀리서 꿰뚫고', '붙으면 걷어찬다'] },
  pyro: { n: '불꽃 술사', p: pyroP, s: [4, 3, 3], d: ['불덩이를 키워', '한꺼번에 태운다'] }
};
let sel = 0, selT = 0, selD = 1, sure = -1;
function enterSelect() { mode = 'select'; mt = 0; selT = 0; sure = -1; fade = 20; }
function choose(i, d) { if (sure >= 0) return; i = (i + 3) % 3; if (i == sel) return; selD = d || (i > sel ? 1 : -1); sel = i; selT = 0; Snd.play('swap'); }
function confirmHero() { if (sure < 0 && mt > 12) { sure = 0; } }
function tickSelect(p1, ok) {
  selT++; if (sure >= 0) { const k = TEAM[sel]; if (sure == 9 && k == 'knight') { Snd.play('swing'); Snd.play('big'); } if (sure == 16 && k == 'archer') Snd.play('bow'); if (sure == 20 && k == 'pyro') Snd.play('fire'); if (sure == 1) Snd.play('start'); if (++sure > 46) fade = -(sure - 46) * 2; if (sure > 62) newGame(); return; }
  if (p1.lP) choose(sel - 1, -1); else if (p1.rP) choose(sel + 1, 1); if (p1.bP || p1.wP) { Snd.play('roll'); toTitle(); } else if (ok) confirmHero();
}
function tapSelect(x, y) { if (sure >= 0) return; if (y > 178) { const i = Math.floor((x - 66) / 42); if (i >= 0 && i < 3) { if (i == sel) confirmHero(); else choose(i); } } else if (x < 30) choose(sel - 1, -1); else if (x > 140 && x < 168) choose(sel + 1, 1); else if (x < 140) confirmHero(); }
function drawSelect() {
  const FY = 168, CX = 84, fl = Math.sin(T * .23) * 2 + Math.sin(T * .37) * 1.5;
  for (let y = 0; y < FY; y++) for (let x = 0; x < W; x++) { // 탑 입구의 벽
    const r = y / 12 | 0, u = x + (r & 1) * 13, b = u / 26 | 0, a = Math.hypot((x - CX) / 46, Math.min(0, y - 84) / 58), d1 = Math.hypot(x - 20, y - 62), d2 = Math.hypot(x - 148, y - 62); let l;
    if (a < 1) l = .2 + Math.max(0, (y - 90) / 90) + Math.max(0, .5 - a) * 1.2; else if (a < 1.16) { const k = Math.floor(Math.atan2(y - 84, x - CX) * 5) & 1; l = y < 84 ? 4.2 + k * .5 : 4.2 + (y / 12 & 1) * .5; if (a < 1.03 || a > 1.13) l -= 2; } else { l = 1.6 + hash(b, r) * .8; if (y % 12 == 11 || u % 26 == 25) l -= 1.2; else if (y % 12 == 0) l += .5; }
    l += (a < 1 ? .5 : 1) * (Math.max(0, 1 - d1 / (62 + fl)) + Math.max(0, 1 - d2 / (62 - fl))) * 2.8 - (x > 168 ? 1 : 0); fb[y * W + x] = WALL[clamp(Math.floor(l + bay(x, y) * .7), 0, 6)];
  }
  for (const x of [20, 148]) spr(TORCH3[(T >> 3) + (x & 7) & 1], x, 88);
  for (let y = FY - 12; y < 178; y++) for (let x = 0; x < W; x++) { const k = y - FY + 12, u = Math.floor((x - 128) / (1 + k * .03) / 32 + 20); let l = k == 0 ? 5.2 : k < 15 ? 3.6 + hash(u, 3) * .6 - Math.abs(x - CX) / 75 : k == 15 ? 5.6 : 1.8; if (Math.floor((x - 129) / (1 + k * .03) / 32 + 20) != u) l -= 1.5; fb[y * W + x] = STAIR[clamp(Math.floor(l + bay(x, y) * .6), 0, 6)]; }
  const k = TEAM[sel], w = WHO[k], f = (T / 6 | 0) % 6, slide = Math.round(Math.max(0, 1 - selT / 9) ** 2 * 70) * selD, GY = FY - 1, b = sure < 0 && (T >> 5) & 1, t = sure;
  for (let y = -3; y <= 3; y++) for (let x = -34; x <= 34; x++) if ((x / 34) ** 2 + (y / 3.5) ** 2 < 1) { const X = CX + slide + x, Y = GY + y; if (X >= 0 && X < W) { const q = STAIR.indexOf(fb[Y * W + X]); if (q > 1) fb[Y * W + X] = STAIR[q - 2]; } }
  if (k == 'knight' && t >= 9 && t < 26) crescent(CX + 6, GY - 42, 52, 100, 140, t < 12 ? 90 : t < 15 ? 45 : t < 18 ? 2 : -24, 1, t < 18 ? 0 : (t - 18) / 9);
  lay.fill(0); w.p(f, b, t); for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const c = lay[y * PW + x]; if (c) px(CX + slide + x - PX, GY + y - PY, c); }
  if (k == 'archer' && t >= 16) { const X = CX + 34 + (t - 16) * 14; rect(X, GY - 31, 26, 1, CI.W); rect(X - 2, GY - 32, 7, 3, CI.D); poly([[X + 25, GY - 34], [X + 33, GY - 30.5], [X + 25, GY - 27]], CI.O); for (let i = 1; i < 6; i++) rect(X - i * 11, GY - 31 + (i & 1), 7 - i, 1, CI.b); }
  if (k == 'pyro' && t >= 0) { const r = Math.min(18, 3 + t), X = t < 20 ? CX + 1 : CX + 30 + (t - 20) * 12, Y = t < 20 ? GY - 86 - r : GY - 36; if (t >= 20) for (let i = 1; i < 4; i++) disc(X - i * 15, Y + (T + i) % 3 - 1, 15 - i * 4, i & 1 ? CI.Q : CI.S); fireball(X, Y, r); if (r > 9) { disc(X + 1, Y, r - 7, CI.A); disc(X + 3, Y - 2, r - 11, CI.D); } }
  rect(0, 0, W, 20, BLACK); rect(0, 20, W, 1, CI.U); ctext('누가 오를 것인가', 3, CI.D, 'B', 0);
  // 능력
  rect(170, 34, 82, 118, BLACK); rect(170, 34, 82, 1, CI.T); rect(170, 151, 82, 1, CI.T); text(w.n, 176, 40, CI.A, 'B', 0);
  ['힘', '속도', '사거리'].forEach((s, i) => { const y = 61 + i * 19, n = Math.min(w.s[i], selT / 3 + 1 | 0); text(s, 176, y, CI.O, 'S', 0); for (let j = 0; j < 5; j++) { rect(208 + j * 8, y + 2, 7, 7, j < n ? [CI.Q, CI.H, CI.b][i] : CI.Z); if (j < n) rect(208 + j * 8, y + 2, 7, 1, CI.D); } });
  w.d.forEach((s, i) => text(s, 211 - (textW(s) >> 1), 122 + i * 13, CI.D, 'S', 0));
  if (sure < 0) { const a = T >> 4 & 1; for (let i = 0; i < 6; i++) { rect(10 - a + i, 116 - i, 1, 1 + i * 2, CI.T); rect(160 + a - i, 116 - i, 1, 1 + i * 2, CI.T); } }
  // 아이콘
  rect(0, 178, W, 62, BLACK); rect(0, 178, W, 1, CI.U);
  TEAM.forEach((q, i) => { const on = i == sel, x = 73 + i * 42, y = 183; if (on) { const c = sure >= 0 ? (T & 4 ? CI.D : CI.A) : [CI.S, CI.T, CI.A, CI.T][T >> 3 & 3]; rect(x - 2, y - 2, 30, 30, c); rect(x, y, 26, 26, CI.L); } else rect(x - 1, y - 1, 28, 28, CI.P); rect(x + 1, y + 1, 24, 24, on ? CI.X : CI.Z); const s = HERO[q].fr[on ? f : 0]; spr(s, x + 13, y + 22, 1); });
  ctext(sure >= 0 ? '출발!' : '◀ ▶ 고르기   공격: 결정   점프: 뒤로', 217, sure >= 0 ? CI.A : CI.N, 'S', 0);
}
const TORCH3 = PROP.torch.map(s => scale3(s.d, s.w, s.h));
