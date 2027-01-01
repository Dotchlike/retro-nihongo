'use strict';
// SOLO: tower-solo/index.html이 켠다. 한 명만 골라 혼자 오르는 버전
const SOLO = !!window.SOLO;
/* ===== 원통 탑과 나선계단 투영 =====
   s = 계단을 따라 잰 거리(px), a = 발판에서 뜬 높이. 각도 = s / RW.
   카메라 각도만큼 돌린 뒤 x = R·sinθ, 앞뒤 깊이는 K만큼 눌러 y에 더한다. */
const RW = 106, RI = 88, RO = 124, K = .2, DA = Math.PI * 2 / 36, SS = RW * DA, RISE = 3, TAU = Math.PI * 2, YB = 168, HUD = 24;
const BOSS_S = 2440, END = BOSS_S + 230;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], sgn = v => v < 0 ? -1 : 1;
const wrap = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
const hash = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function gh(s) { if (s <= 0) return 0; const u = s / SS, i = Math.floor(u); return RISE * (i + clamp((u - i - .7) / .3, 0, 1)); }
const HTOP = Math.round(gh(BOSS_S)) + 112;
const cam = { s: 0, h: 0, shake: 0 };
let camH = 0, camA = 0, T = 0;
function proj(s, a) { const t = (s - cam.s) / RW; return { x: 128 + Math.round(RW * Math.sin(t)), y: Math.round(YB - K * RW * (1 - Math.cos(t)) - gh(s) + camH - a), front: Math.cos(t) > 0, vis: Math.abs(t) < Math.PI }; }

/* ===== 배경 ===== */
const DECOR = [];
(() => {
  DECOR.push({ s: -34, v: 0, k: 'gate' }, { s: END, v: gh(END), k: 'gate' });
  let n = 0; for (let s = 40; s < END - 60; s += 74, n++) { const k = ['torch', 'window', 'torch', 'banner', 'torch', 'window', 'torch', 'skull'][n % 8]; DECOR.push({ s, v: Math.round(gh(s)) + { torch: 36, window: 34, banner: 34, skull: 40 }[k], k }); }
  DECOR.push({ s: END - 38, v: gh(END) + 30, k: 'torch' }, { s: END + 38, v: gh(END) + 30, k: 'torch' }, { s: -72, v: 34, k: 'torch' }, { s: 4, v: 34, k: 'torch' });
})();
const TEX = { window: texWindow, banner: texBanner, gate: texGate, skull: PROP.skull };
const WCOL = [], SCOL = [];
for (let x = -RI + 1; x < RI; x++) WCOL.push({ x, t: Math.asin(x / RI), z: Math.sqrt(RI * RI - x * x), e: (x / RI) ** 2 });
for (let x = -RO; x <= RO; x++) {
  const zo = Math.sqrt(RO * RO - x * x), zi = Math.abs(x) < RI ? Math.sqrt(RI * RI - x * x) : 0, f = [], b = [];
  for (let z = zi; z < zo; z++) f.push([z, Math.atan2(x, z), Math.hypot(x, z)]); f.push([zo, Math.atan2(x, zo), RO]);
  if (Math.abs(x) >= RI) for (let z = -zo; z < 0; z++) b.push([z, Math.atan2(x, z), Math.hypot(x, z)]);
  SCOL.push({ x, f, b, e: (x / RO) ** 2 });
}
let flare = 0;
function drawSky() {
  const base = camH * .0105, n = SKY.length - 1;
  for (let y = HUD; y < H; y++) { const v = base + (H - y) * .0085 - .4; for (let x = 0; x < W; x++) { if (y > HUD + 6 && x > 46 && x < 210 && camH < HTOP - 200) { x = 209; continue; } fb[y * W + x] = SKY[clamp(Math.floor(v + bay(x, y)), 0, n)]; } }
  // 멀리 있는 것은 탑 앞면과 반대로 흐른다 (카메라가 탑을 도는 시점)
  const pan = Math.round(cam.s * .45);
  if (camH > 90) for (let i = 0; i < 46; i++) { const x = (hash(i, 1) * 512 + pan) % 512 | 0, y = HUD + hash(i, 2) * 200 + camH * .06 | 0; if (y < H && hash(i, 4) < (camH - 90) / 160) px(x, y, (T + i * 13) % 150 < 8 ? CI.D : hash(i, 3) < .3 ? CI.O : CI.M); }
  const my = 74 - Math.round((HTOP - camH) * .05), mx = 24; disc(mx, my, 19, MOON[0]);
  for (const [x, y, r] of [[-6, -5, 4], [5, 3, 5], [-4, 9, 3], [9, -8, 2]]) disc(mx + x, my + y, r, MOON[1]);
  for (let i = 0; i < 9; i++) { const cy = 150 - i * 62 + Math.round(camH * .55), cx = ((i * 197 + pan * 1.4 + T * .05) % 440 | 0) - 60; if (cy < 0 || cy > 260) continue; const c = camH > 230 ? [CI.Z, CI.P] : CLOUD; for (const q of [1, 0]) for (const [x, y, r] of [[0, 0, 8], [13, -4, 10], [27, 0, 8], [-10, 3, 5], [38, 3, 5]]) { const X = cx + x, Y = cy + y - q * 2; for (let j = -r; j <= 3; j++) for (let k = -r; k <= r; k++) if (k * k + j * j <= r * r) px(X + k, Y + j, c[q]); } }
  const hz = Math.round(YB - K * RW - 40) + camH;
  if (camH < 260) for (let x = 0; x < W; x++) { if (x > 40 && x < 216) continue; const u = x - pan, m = hz - 36 - Math.round(camH * .5) - Math.round(18 * Math.sin(u * .03) + 9 * Math.sin(u * .071 + 2)); for (let y = Math.max(HUD, m); y < Math.min(H, hz + 30); y++) px(x, y, HILL); const tr = hz - 8 - Math.round(7 * hash(Math.floor(u / 7), 5)) - 6 + Math.abs(((u % 7) + 7) % 7 - 3) * 3 - Math.round(camH * .1); for (let y = Math.max(HUD, tr); y < Math.min(H, hz + 30); y++) px(x, y, TREE); }
  if (hz < H) { const ca = Math.cos(camA), sa = Math.sin(camA); for (let y = Math.max(HUD, hz); y < H; y++) for (let x = 0; x < W; x++) { const X = x - 128, z = (y - hz) / K - 200, r = Math.hypot(X, z), gx = X * ca + z * sa, gz = z * ca - X * sa; let g = hash(Math.floor(gx / 3), Math.floor(gz / 9)); let c; if (r > RI && r < RO + 6 + g * 6) c = STAIR[g < .16 ? 1 : g > .9 ? 3 : 2]; else c = GRASS[g < .12 ? 0 : g > .93 ? 3 : g > .6 ? 2 : 1]; fb[y * W + x] = c; } }
}
function drawTower() {
  const lights = []; for (const d of DECOR) if (d.k == 'torch') { const t = wrap((d.s - cam.s) / RW); if (Math.cos(t) > -.2) lights.push([t * RI, d.v + 7]); }
  const glow = 30 + Math.sin(T * .23) * 1.5 + Math.sin(T * .37), y0 = YB - K * RW;
  for (const c of WCOL) {
    const X = 128 + c.x, b = y0 + K * c.z, uAbs = (camA + c.t) / DA * 16, near = lights.filter(l => Math.abs(l[0] - c.t * RI) < 40);
    let u = ((uAbs % 576) + 576) % 576;
    for (let y = HUD; y < H; y++) {
      const v = Math.floor(b - y + camH); if (v < 0) break;
      if (v >= HTOP) { const cr = (u % 32) < 20; if (v >= HTOP + 11 || !cr) { const by = y0 - K * c.z - (HTOP - camH); if (y >= by) px(X, y, WALL[bay(X, y) < .5 ? 1 : 2]); continue; } px(X, y, WALL[v == HTOP + 10 ? 6 : u % 32 < 1 || u % 32 > 19 ? 1 : c.e > .6 ? 2 : 4]); continue; }
      const row = v >> 3, uu = u + (row & 1) * 8, bu = Math.floor(uu / 16) % 36, fu = uu % 16;
      let l = 2.1 + hash(bu, row) * .8 - c.e * 1.7 - c.x * .004 + flare;
      if ((v & 7) == 0 || fu < 1) l -= 1.3; else if ((v & 7) == 7) l += .55; else if (hash(bu * 7 + (fu >> 1), v) > .965) l -= .8;
      if (v > HTOP - 5) l += 1.6; else if (v == HTOP - 6) l -= 1.5;
      for (const g of near) { const dx = g[0] - c.t * RI, dy = g[1] - v, q = dx * dx + dy * dy; if (q < glow * glow) l += (1 - Math.sqrt(q) / glow) * 2.7; }
      fb[y * W + X] = WALL[clamp(Math.floor(l + bay(X, y) * .7), 0, 6)];
    }
  }
  for (const d of DECOR) {
    const t = wrap((d.s - cam.s) / RW), cs = Math.cos(t); if (cs < -.1) continue;
    const by = y0 - (d.v - camH); if (by < 0 || by - 40 > H) continue;
    if (d.k == 'torch') { if (cs > .2) spr(PROP.torch[(T >> 3) + (d.s | 0) & 1], 128 + Math.round(RI * Math.sin(t)), Math.round(by + K * RI * cs) + 1); continue; }
    const s = TEX[d.k]; for (const c of WCOL) { const i = Math.floor((c.t - t) * RI + s.w / 2); if (i < 0 || i >= s.w) continue; const top = Math.round(by + K * c.z) - s.h; for (let j = 0; j < s.h; j++) { const q = s.d[j * s.w + i]; if (q && top + j >= HUD) px(128 + c.x, top + j, q); } }
  }
}
function drawStairs(back) {
  const y0 = YB - K * RW, max = (END + 64) / SS;
  for (const c of SCOL) {
    const X = 128 + c.x, A = back ? c.b : c.f; if (X < 0 || X >= W || !A.length) continue;
    for (let n = -1; n <= 1; n++) {
      let py = null, i = 0, u = 0;
      for (const [z, t, r] of A) {
        let th = t; if (back) th = t; u = (camA + th + n * TAU) / DA; i = Math.floor(u); if (u < 0 || u > max) { py = null; continue; }
        const y = Math.round(y0 + K * z - i * RISE + camH), f = u - i;
        let l = 4.3 + hash(i, 9) * .5 - c.e * 1.5 - c.x * .003 - (back ? 1.6 : 0) - (r < RI + 7 ? 1.1 : 0); if (f < .1) l -= 1.4; else if (f > .9) l += .7;
        if (py !== null && y > py + 1) for (let k = py + 1; k < y; k++) if (k >= HUD) px(X, k, STAIR[1]);
        if (y >= HUD && y < H) fb[y * W + X] = STAIR[clamp(Math.floor(l + bay(X, y) * .6), 0, 6)]; py = y;
      }
      if (!back && py !== null) {
        const f = u - i, e = c.e * 1.6 + (c.x > 60 ? .4 : 0), low = Math.round(y0 + K * A[A.length - 1][0] - u * RISE + camH) + 17;
        for (let y = py + 1, k = 0; y < low; y++, k++) { if (y < HUD || y >= H) continue; let l = k == 0 ? 5.4 : k < 4 ? 3.4 : k == 4 ? .6 : 2.3 - (k - 5) * .1; if (k > 0 && k != 4 && (f < .08)) l -= 1.4; if (k > 5 && y == low - 1) l = .2; if (k > 4 && k == 10) l -= .8; fb[y * W + X] = STAIR[clamp(Math.floor(l - e + bay(X, y) * .7), 0, 6)]; }
      }
    }
  }
}

/* ===== 상태 ===== */
let mode = 'title', mt = 0, menu = 0, two = false, ctl = 0, ctl2 = -1, score = 0, best = 0, enc = 0, fight = null, wave = 0, goT = 0, fade = 0, stop = 0, paused = false, shownFoe = null, shownT = 0, banner = null, credits = 0, playT = 0, rockI = 0, nearGate = 0;
try { best = +localStorage.getItem(SOLO ? 'tower-solo-best' : 'tower-best') || 0; } catch (e) { }
let heroes = [], foes = [], shots = [], fx = [], items = [], boss = null;
const ROCKS = [650, 980, 1300, 1620, 1690, 1960, 2030, 2290, 2350];
const ENC = [
  { s: 190, w: [['goblin', 'goblin'], ['goblin', 'goblin', 'goblin']] },
  { s: 500, w: [['goblin', 'goblin'], ['bat', 'bat', 'goblin'], ['bat', 'bat']] },
  { s: 820, w: [['bones', 'bones'], ['goblin', 'bones', 'goblin'], ['bones', 'bones']] },
  { s: 1140, w: [['mage', 'goblin', 'goblin'], ['bat', 'bat', 'mage'], ['bones', 'goblin', 'mage']] },
  { s: 1460, w: [['goblin', 'goblin'], ['ogre'], ['goblin', 'goblin', 'bones']] },
  { s: 1800, w: [['bones', 'mage', 'bones'], ['bat', 'bat', 'bat'], ['bones', 'mage']] },
  { s: 2140, w: [['ogre', 'bones'], ['mage', 'goblin', 'goblin'], ['ogre', 'bat', 'bat']] },
  { s: BOSS_S, boss: 1 }
];
if (SOLO) for (const e of ENC) if (e.w) e.w = e.w.map(w => w.slice(0, 2));
const FT = {
  goblin: { n: '고블린', hp: 10, sp: .72, rg: 22, wind: 24, rec: 34, dmg: 1, w: 7, h: 15, sc: 100, wp: 'club' },
  bones: { n: '해골 검사', hp: 18, sp: .52, rg: 26, wind: 26, rec: 40, dmg: 1, w: 7, h: 15, sc: 200, wp: 'sabre' },
  mage: { n: '암흑 술사', hp: 13, sp: .5, rg: 96, wind: 46, rec: 70, dmg: 1, w: 7, h: 16, sc: 300, wp: 'staff' },
  bat: { n: '흡혈박쥐', hp: 4, sp: .9, rg: 60, wind: 20, rec: 40, dmg: 1, w: 7, h: 9, sc: 150 },
  ogre: { n: '오우거', hp: 74, sp: .42, rg: 38, wind: 44, rec: 60, dmg: 2, w: 10, h: 23, sc: 1000, wp: 'maul' }
};
if (!SOLO) for (const k in FT) FT[k].hp = Math.round(FT[k].hp * 1.35); // 셋이 함께 싸우는 만큼 적도 튼튼하게
const HN = { knight: '기사', archer: '궁수', pyro: '술사' }, TEAM = ['knight', 'archer', 'pyro'], MAXHP = SOLO ? 12 : 8;
const human = h => h == heroes[ctl] || two && h == heroes[ctl2];
function mkHero(k, s) { return { k, s, a: 0, va: 0, vs: 0, f: 1, st: 'walk', t: 0, hp: MAXHP, sp: 50, inv: 0, walk: 0, moving: 0, combo: 0, chg: 0, hits: null, buf: 0, ai: { t: 0 }, down: 0 }; }
function addFx(o) { fx.push(Object.assign({ t: 0, vs: 0, va: 0, g: 0 }, o)); }
function burst(s, a, n, cs, v = 1.6) { for (let i = 0; i < n; i++) addFx({ k: 'dot', s, a, vs: rnd(-v, v), va: rnd(-v * .3, v * 1.3), g: .09, life: rnd(12, 30), c: pick(cs) }); }
function say(s, a, txt, c = CI.D) { addFx({ k: 'txt', s, a, va: .4, life: 40, txt, c }); }
function spawn(k, side, i = 0) { const d = FT[k], f = { k, d, s: cam.s + side * (196 + i * 26), a: k == 'bat' ? rnd(38, 56) : 0, va: 0, vs: 0, f: -side, st: 'walk', t: 0, hp: d.hp, cd: rnd(30, 90), flash: 0, walk: rnd(0, 40) | 0, ph: rnd(0, 6), tgt: null }; foes.push(f); return f; }
function pots() { items = items.filter(i => i.k != 'pot'); for (let i = 0; i < ENC.length; i++) { const b = i ? ENC[i - 1].s : 0, m = (b + ENC[i].s) / 2; if (ENC[i].s >= cam.s) items.push({ k: 'pot', s: m - 40, a: 0, va: 0, c: pick(['apple', 'coin']) }, { k: 'pot', s: m + 60, a: 0, va: 0, c: i == ENC.length - 1 ? 'meat' : pick(['meat', 'potion', 'apple']) }); } }
function newGame() { mode = 'play'; mt = 0; ctl = 0; ctl2 = two ? 1 : -1; score = 0; enc = 0; fight = null; credits = 0; playT = 0; rockI = 0; cam.s = 0; cam.h = 0; heroes = (SOLO ? [TEAM[sel]] : TEAM).map((k, i) => mkHero(k, -62 - i * 18)); foes = []; shots = []; fx = []; items = []; boss = null; pots(); goT = 150; fade = 30; nearGate = 0; banner = { t: 0, a: '제1막', b: '달을 찌르는 탑' }; Snd.music('climb'); }
function retry() { credits++; score = 0; foes = []; shots = []; fx = []; boss = null; fight = null; heroes.forEach((h, i) => Object.assign(h, mkHero(h.k, cam.s - 20 - i * 24))); mode = 'play'; mt = 0; fade = 30; Snd.music('climb'); }

/* ===== 전투 판정 ===== */
function targets() { const r = foes.filter(f => f.st != 'dead'); return r; }
function spark(s, a, big) { addFx({ k: 'spark', s, a, life: big ? 12 : 8, big }); }
function hitFoe(f, dmg, dir, o = {}) {
  if (f.st == 'dead') return false;
  if (f.k == 'bones' && o.arrow && !o.pierce && f.f == -dir && f.st == 'walk' && Math.random() < .5) { Snd.play('guard'); say(f.s, 20, '막음', CI.O); return false; }
  f.hp -= dmg; f.flash = 5; shownFoe = f; shownT = 120; spark(f.s - dir * 3, f.a + (o.a || 9), o.heavy); Snd.play('hit');
  if (f.hp <= 0) { f.st = 'dead'; f.t = 0; f.vs = dir * (o.heavy ? 2.4 : 1.5); f.va = 1.9; score += f.d.sc; say(f.s, f.d.h + 6, '' + f.d.sc, CI.A); Snd.play('die'); burst(f.s, f.a + 8, 10, f.k == 'bones' ? [CI.D, CI.N] : [CI.Q, CI.T, CI.D]); if (Math.random() < .3 || f.k == 'ogre') items.push({ k: f.k == 'ogre' ? 'meat' : pick(['coin', 'coin', 'apple', 'potion']), s: f.s, a: 8, va: 1.6 }); }
  else if (f.k != 'ogre' || o.heavy && f.st != 'atk' && Math.random() < .5) { f.st = 'hurt'; f.t = 0; f.vs = dir * (o.heavy ? 2.6 : 1.1); if (f.k != 'bat' && o.heavy) f.va = 1.6; }
  return true;
}
function area(h, s0, s1, a0, a1, dmg, o = {}) { // 세계좌표 s0<s1 범위 안의 모든 것을 한 번씩 때린다
  let n = 0; const dir = o.dir || h.f;
  for (const f of targets()) if (!h.hits.has(f) && f.s + f.d.w > s0 && f.s - f.d.w < s1 && f.a < a1 && f.a + f.d.h > a0) { h.hits.add(f); if (hitFoe(f, dmg, o.both ? sgn(f.s - h.s) : dir, o)) n++; }
  if (boss && boss.hittable()) for (const b of boss.boxes()) if (!h.hits.has(boss) && b.s + b.r > s0 && b.s - b.r < s1 && b.a - b.r < a1 && b.a + b.r > a0) { h.hits.add(boss); boss.hurt(dmg * b.m, clamp((s0 + s1) / 2, b.s - b.r, b.s + b.r), b.a); n++; }
  for (const q of shots) if (q.bad && q.s > s0 - 4 && q.s < s1 + 4 && q.a < a1 && q.a > a0 - 6 && q.k != 'flame') { if (q.k == 'rock') { if (h.hits.has(q)) continue; h.hits.add(q); burst(q.s, q.a + 6, 14, [CI.M, CI.N, CI.P]); score += 50; n++; } else burst(q.s, q.a, 6, [CI.S, CI.T]); q.dead = 1; Snd.play('hit'); }
  for (const i of items) if (i.k == 'pot' && i.s > s0 - 4 && i.s < s1 + 4 && a0 < 11) { breakPot(i); n++; }
  if (n) { h.sp = Math.min(100, h.sp + 4 * n); stop = Math.max(stop, o.heavy ? 7 : 4); if (o.heavy) cam.shake = 7; }
  return n;
}
function breakPot(i) { i.k = i.c; i.va = 2; i.a = 6; burst(i.s, 6, 12, [CI.W, CI.a, CI.U]); Snd.play('hit'); }
function hurtHero(h, dmg, dir, o = {}) {
  if (h.inv > 0 || h.st == 'dead' || h.st == 'roll' || h.st == 'special' || mode != 'play') return false;
  if (h.st == 'guard' && h.f == -dir) { h.vs = dir * 1.6; Snd.play('guard'); spark(h.s + h.f * 10, 9); h.sp = Math.min(100, h.sp + 5); return 'guard'; }
  h.hp -= dmg; h.inv = 70; h.vs = dir * 1.9; h.va = 1.5; h.st = 'hurt'; h.t = 0; h.chg = 0; Snd.play('hurt'); burst(h.s, 9, 6, [CI.Q, CI.D]); cam.shake = Math.max(cam.shake, 4);
  if (h.hp <= 0) { h.hp = 0; h.st = 'dead'; h.t = 0; h.va = 2.6; const o2 = heroes.find(x => x != h && x.st != 'dead'), free = heroes.findIndex(x => x.st != 'dead' && !human(x)); if (free >= 0 && human(h)) { if (heroes[ctl] == h) ctl = free; else ctl2 = free; say(heroes[free].s, 26, '교대!', CI.A); } if (!o2) { mode = 'over'; mt = 0; Snd.music(null); } }
  return true;
}
const alive = () => heroes.filter(h => h.st != 'dead');
const nearest = (s, l) => l.reduce((b, h) => !b || Math.abs(h.s - s) < Math.abs(b.s - s) ? h : b, null);

/* ===== 기사 모션표: [프레임, 검 방향, 손x, 손y, 잔상꼬리, 잔상머리] ===== */
const SW = [
  { k: [[6, 6, -4, 6], [2, 4, 1, 9, 140, 80], [2, 2, 5, 9, 140, 38], [2, 0, 7, 7, 130, -4], [9, 15, 7, 5, 100, -27]], hit: [7, 13], dmg: 4, next: 13 },
  { k: [[4, 15, 6, 4], [2, 0, 7, 6, -27, 4], [2, 2, 6, 8, -27, 50], [2, 4, 3, 10, -27, 95], [10, 6, -2, 10, 20, 140]], hit: [5, 11], dmg: 4, next: 12 },
  { k: [[10, 6, -3, 11], [2, 4, 1, 13, 150, 85], [2, 2, 5, 12, 150, 40], [2, 0, 8, 7, 150, 0], [17, 15, 8, 5, 120, -27]], hit: [11, 18], dmg: 9, next: 99, heavy: 1 }
];
const swLen = m => m.k.reduce((n, q) => n + q[0], 0);
function swKey(m, t) { let n = 0; for (const q of m.k) { if (t < n + q[0]) return [q, (t - n) / q[0]]; n += q[0]; } return [m.k[m.k.length - 1], 1]; }

function updHero(h, i) {
  h.t++; if (h.inv > 0) h.inv--; if (h.buf > 0) h.buf--; if (i.aP) h.buf = 9;
  const ground = h.a <= 0 && h.va <= 0; h.moving = 0;
  const free = h.st == 'walk';
  if (free) {
    const d = (i.r ? 1 : 0) - (i.l ? 1 : 0);
    if (d) { h.f = d; h.s += d * (h.k == 'knight' ? 1.12 : 1.25); h.moving = 1; h.walk++; }
    if (i.bP && ground) { h.va = 3.15; h.a = .1; Snd.play('jump'); }
    if (i.sP && ground) { if (h.sp >= 50) { h.sp -= 50; h.st = 'special'; h.t = 0; h.hits = new Set(); Snd.play('special'); } else if (human(h)) { say(h.s, 24, '기력 부족', CI.b); } }
    else if (SOLO && i.wP && ground || !SOLO && i.dP && ground && h.k == 'archer') { h.st = 'roll'; h.t = 0; h.vs = -h.f * 2.9; if (d) h.vs = d * 2.9; Snd.play('roll'); }
    else if (i.dP && ground && h.k != 'knight') { h.st = h.k == 'pyro' ? 'burst' : 'kick'; h.t = 0; h.hits = new Set(); Snd.play(h.k == 'pyro' ? 'fire' : 'swing'); }
    else if (i.d && ground && h.k == 'knight') { h.st = 'guard'; h.t = 0; }
    else if (h.buf) { h.buf = 0; h.t = 0; h.up = i.u; h.chg = 0; h.hits = new Set(); if (h.k == 'knight') { h.st = 'atk'; h.combo = 0; Snd.play('swing'); } else h.st = h.k == 'pyro' ? 'cast' : 'bow'; }
  } else if (h.st == 'atk') {
    const m = SW[h.combo], t = h.t;
    if (t == 3 && ground) h.vs = h.f * (h.combo == 2 ? 2.2 : 1.2); if (h.combo == 2 && t == 3 && ground) { h.va = 1.7; h.a = .1; }
    if (t >= m.hit[0] && t <= m.hit[1]) area(h, h.f > 0 ? h.s - 4 : h.s - 46, h.f > 0 ? h.s + 46 : h.s + 4, h.a - 8, h.a + (t < m.hit[0] + 3 || h.combo == 1 ? 46 : 26), m.dmg, { heavy: m.heavy });
    if (m.heavy && t == 16) { cam.shake = 8; Snd.play('big'); for (let k = 0; k < 12; k++) addFx({ k: 'dot', s: h.s + h.f * rnd(24, 44), a: 1, vs: rnd(-1, 1), va: rnd(.8, 2.4), g: .1, life: rnd(12, 26), c: pick([STAIR[5], STAIR[4], STAIR[3]]) }); }
    if (h.buf && t >= m.next && ground) { h.buf = 0; h.t = 0; h.combo++; h.hits = new Set(); if (i.l) h.f = -1; if (i.r) h.f = 1; Snd.play('swing'); }
    else if (t >= swLen(m)) h.st = 'walk';
  } else if (h.st == 'bow') {
    const d = (i.r ? 1 : 0) - (i.l ? 1 : 0); h.up = i.u; if (d && h.t > 10) h.f = d; if (d && !ground) h.s += d;
    if (i.a || h.t < 8) { h.chg = h.t; if (h.t == 38) Snd.play('charge'); if (h.t > 38 && T % 4 == 0) addFx({ k: 'dot', s: h.s + rnd(-9, 9), a: h.a + rnd(2, 16), va: .5, life: 12, c: CI.b }); }
    else { const big = h.chg >= 38, u = h.up ? .707 : 0; shots.push({ k: 'arrow', own: h, s: h.s + h.f * 9, a: h.a + 6 + (u ? 5 : 0), vs: h.f * (big ? 5 : 3.9) * (u || 1), va: u * (big ? 5 : 3.9), dmg: big ? 8 : 2.5, pierce: big, life: 60, up: h.up, hits: new Set() }); Snd.play('bow'); h.st = 'loose'; h.t = 0; }
  } else if (h.st == 'loose') { if (h.t > (h.chg >= 38 ? 14 : 7)) h.st = 'walk'; }
  else if (h.st == 'cast') {
    const d = (i.r ? 1 : 0) - (i.l ? 1 : 0); h.up = i.u; if (d) { h.f = d; if (!ground) h.s += d; }
    if (i.a || h.t < 11) { h.chg = h.t; if (h.t == 46) Snd.play('charge'); }
    else { const big = h.chg >= 46, u = h.up ? .707 : 0, v = big ? 2.5 : 3.1; let aim = null;
      if (u) { const t = nearest(h.s, targets().filter(f => f.a > 14 && Math.abs(f.s - h.s) < 110)); if (t) { const dx = t.s - h.s, dy = t.a + t.d.h / 2 - h.a - 18, n = Math.hypot(dx, dy) || 1; if (Math.abs(dx) > 3) h.f = sgn(dx); aim = { s: h.s, a: h.a + 18, up: 1, vs: dx / n * v || .01, va: dy / n * v }; } } // ↑: 떠 있는 적을 바로 겨눈다
      shots.push(Object.assign({ k: big ? 'orb' : 'bolt', own: h, s: h.s + h.f * 11, a: h.a + (big ? 11 : 8) + (u ? 5 : 0), vs: h.f * v * (u || 1), va: u * v, dmg: big ? 11 : 3, boom: big ? 27 : 9, life: big ? 62 : 36, hits: new Set() }, aim)); Snd.play('fire'); h.st = 'casted'; h.t = 0; }
  } else if (h.st == 'casted') { if (h.t > (h.chg >= 46 ? 18 : 10)) h.st = 'walk'; }
  else if (h.st == 'burst') { if (h.t > 5 && h.t < 16) area(h, h.s - 32, h.s + 32, h.a - 6, h.a + 50, 3, { both: 1, heavy: 1 }); if (h.t > 36) h.st = 'walk'; }
  else if (h.st == 'kick') { if (h.t > 4 && h.t < 11) area(h, h.f > 0 ? h.s - 4 : h.s - 24, h.f > 0 ? h.s + 24 : h.s + 4, h.a - 6, h.a + 18, 2.5, { heavy: 1 }); if (h.t > 22) h.st = 'walk'; }
  else if (h.st == 'guard') { if (i.l) h.f = -1; if (i.r) h.f = 1; if (!i.d) h.st = 'walk'; if (h.buf) { h.buf = 0; h.st = 'atk'; h.combo = 1; h.t = 0; h.hits = new Set(); Snd.play('swing'); } }
  else if (h.st == 'roll') { h.vs *= .97; if (h.t > 20) h.st = 'walk'; }
  else if (h.st == 'special') {
    if (h.k == 'knight') { const d = (i.r ? 1 : 0) - (i.l ? 1 : 0); h.s += d * .9; if (h.t % 12 == 1) { h.hits = new Set(); Snd.play('swing'); } area(h, h.s - 46, h.s + 46, h.a - 6, h.a + 24, 3.5, { both: 1, heavy: h.t > 58 }); if (h.t > 66) h.st = 'walk'; }
    else if (h.k == 'pyro') { if (h.t >= 16 && h.t < 70 && h.t % 9 == 7) { const l = targets().filter(f => Math.abs(f.s - cam.s) < 112), q = l.length && Math.random() < .75 ? pick(l).s : boss && boss.hittable() ? boss.s + rnd(-14, 14) : cam.s + rnd(-85, 85); shots.push({ k: 'meteor', own: h, s: q - h.f * 62, a: 128, vs: h.f * 2.1, va: -4.1, dmg: 7, boom: 24, life: 60, hits: new Set() }); Snd.play('fire'); } if (h.t > 76) h.st = 'walk'; }
    else { if (h.t >= 16 && h.t < 70 && h.t % 3 == 0) { const l = targets(), q = l.length && Math.random() < .65 ? pick(l).s : boss && boss.hittable() ? boss.s + rnd(-24, 18) : cam.s + rnd(-90, 90); shots.push({ k: 'rain', own: h, s: q + rnd(-14, 14), a: 150, vs: 0, va: -5, dmg: 3, life: 60, hits: new Set() }); if (h.t % 6 == 0) Snd.play('bow'); } if (h.t > 74) h.st = 'walk'; }
  } else if (h.st == 'hurt') { if (h.t > 22 && ground) h.st = 'walk'; }
  else if (h.st == 'dead') { if (h.t < 60 && h.t > 20) h.vs *= .8; }
  h.s += h.vs; h.vs *= ground ? .82 : .95; if (Math.abs(h.vs) < .05) h.vs = 0;
  if (h.a > 0 || h.va > 0) { h.a += h.va; h.va -= .155; if (h.a <= 0) { h.a = 0; h.va = 0; } }
  h.s = clamp(h.s, Math.max(-100, cam.s - 106), Math.min(cam.s + (fight ? 106 : 120), END + 40));
}

/* ===== 동료 AI ===== */
function aiInput(h, lead) {
  const i = { l: 0, r: 0, u: 0, d: 0, a: 0, aP: 0, bP: 0, dP: 0, sP: 0 }, m = h.ai; m.t++;
  if (h.st == 'dead') return i; const go = d => { if (d > 0) i.r = 1; else i.l = 1; };
  const rock = shots.find(q => q.k == 'rock' && Math.abs(q.s - h.s) < 34 && (q.s - h.s) * q.vs < 0); if (rock) { if (h.k == 'knight') { h.f = sgn(rock.s - h.s); i.aP = i.a = 1; } else i.bP = 1; return i; }
  let l = targets().filter(f => Math.abs(f.s - cam.s) < 125).map(f => ({ s: f.s, a: f.a, f })); if (boss && boss.hittable()) l.push(...boss.boxes().map(b => ({ s: b.s, a: b.a - 6, b })));
  const t = nearest(h.s, l);
  if (!t) { const d = lead.s - lead.f * 24 * (1 + heroes.filter(x => !human(x)).indexOf(h)) - h.s; if (h.st == 'bow' || h.st == 'cast') return i; if (Math.abs(d) > (m.mv ? 5 : 20)) { m.mv = 1; go(d); } else { m.mv = 0; if (h.f != lead.f && h.st == 'walk') h.f = lead.f; } return i; }
  const d = t.s - h.s, ad = Math.abs(d), danger = foes.some(f => f.st == 'wind' && f.k != 'mage' && Math.abs(f.s - h.s) < f.d.rg + 10 && f.t > f.d.wind - 14) || shots.some(q => q.bad && Math.abs(q.s - h.s) < 24 && (q.s - h.s) * q.vs < 0);
  if (h.k == 'knight') {
    if (danger && m.t % 40 < 26) { i.d = 1; if (h.st == 'walk') h.f = sgn(d); return i; }
    if (h.sp >= 50 && l.filter(q => Math.abs(q.s - h.s) < 44 && q.a < 20).length > 2) { i.sP = 1; return i; }
    if (ad > 30) go(d); else if (h.f != sgn(d) && h.st == 'walk') go(d); else if (t.a < 40 && m.t % 20 == 0 && m.t % 190 < 110) i.aP = i.a = 1;
  } else if (h.k == 'pyro') {
    if (h.st == 'cast') { i.u = t.a > 14; if (h.t < (m.hold || 11)) i.a = 1; return i; }
    if (danger && ad < 34 && m.t % 50 < 20) { i.dP = 1; return i; }
    if (h.sp >= 50 && (l.length > 3 || boss && m.t % 300 == 0)) { i.sP = 1; return i; }
    const room = Math.abs(h.s - sgn(d) * 20 - cam.s) < 96; if (ad < 34 && room && m.t % 90 < 45) go(-d); else if (ad > 82) go(d); else if (h.f != sgn(d)) go(d); else if (m.t % 52 == 0) { i.aP = i.a = 1; m.hold = ad > 44 && Math.random() < .4 ? 52 : 11; }
  } else {
    if (danger && m.t % 30 < 16) { i.dP = 1; h.f = sgn(d); return i; }
    if (h.st == 'bow') { i.u = t.a > 22 && ad < 70; if (h.t < (m.hold || 8)) i.a = 1; return i; }
    if (h.sp >= 50 && (l.length > 3 || boss && m.t % 300 == 0)) { i.sP = 1; return i; }
    const room = Math.abs(h.s - sgn(d) * 20 - cam.s) < 96; if (ad < 44 && room && m.t % 90 < 50) go(-d); else if (ad > 120) go(d); else if (h.f != sgn(d)) go(d); else if (m.t % 40 == 0) { i.aP = i.a = 1; m.hold = Math.random() < .25 ? 44 : 9; }
  }
  return i;
}

/* ===== 적 ===== */
function updFoe(f) {
  const d = f.d; f.t++; f.walk++; if (f.flash > 0) f.flash--; if (f.cd > 0) f.cd--;
  if (f.st == 'dead') { f.s += f.vs; f.a = Math.max(0, f.a + f.va); f.va -= .14; if (f.a <= 0) f.vs *= .8; f.gone = f.t > 46; return; }
  f.s += f.vs; f.vs *= .86;
  const L = alive(); if (!f.tgt || f.tgt.st == 'dead' || f.walk % 120 == 0) f.tgt = L.length ? Math.random() < .3 ? pick(L) : nearest(f.s, L) : null; const h = f.tgt; if (!h) { return; }
  const ds = h.s - f.s, ad = Math.abs(ds), on = Math.abs(f.s - cam.s) < 112;
  if (f.k == 'bat') {
    if (f.st == 'hurt') { if (f.t > 16) f.st = 'walk'; return; }
    if (f.st == 'walk') { f.f = sgn(ds); const goal = 34 + Math.sin(f.walk * .06 + f.ph) * 9; f.a += clamp(goal - f.a, -.7, .7); f.s += clamp(ds + Math.sin(f.walk * .021 + f.ph) * 60, -d.sp, d.sp); if (!f.cd && ad < d.rg && on && (!SOLO || !foes.some(o => o != f && (o.st == 'wind' || o.st == 'atk')))) { f.st = 'wind'; f.t = 0; } }
    else if (f.st == 'wind') { f.a += .5; if (f.t > d.wind) { f.st = 'atk'; f.t = 0; f.dv = clamp(ds / 26, -2.4, 2.4); f.da = (f.a - 7) / 26; f.hit = 0; Snd.play('roll'); } }
    else if (f.st == 'atk') { f.s += f.dv; f.a += f.t < 26 ? -f.da : f.da * .8; f.a = Math.max(3, f.a); bite(f, 9, 0); if (f.t > 56) { f.st = 'walk'; f.cd = rnd(60, 130); } } return;
  }
  if (f.a > 0 || f.va > 0) { f.a += f.va; f.va -= .16; if (f.a <= 0) { f.a = 0; f.va = 0; } }
  if (f.st == 'hurt') { if (f.t > 20) { f.st = 'walk'; f.cd = Math.max(f.cd, 16); } return; }
  if (f.st == 'walk') {
    f.f = sgn(ds); let v = 0; const crowd = foes.filter(o => o != f && (o.st == 'wind' || o.st == 'atk')).length;
    if (f.k == 'mage') v = ad > 88 || !on ? 1 : ad < 50 && Math.abs(f.s - f.f * 12 - cam.s) < 104 ? -1 : 0; else v = ad > d.rg - 4 || !on ? 1 : ad < 12 ? -.6 : 0;
    if (f.cd > 40 && ad < 46 && f.k != 'mage' && f.k != 'ogre') v = -.4;
    f.s += f.f * v * d.sp; f.mv = v; for (const o of foes) if (o != f && o.st != 'dead' && o.k != 'bat' && Math.abs(o.s - f.s) < 13) f.s += o.s > f.s || o.s == f.s && foes.indexOf(o) > foes.indexOf(f) ? -.4 : .4;
    if (!f.cd && ad < d.rg + 2 && on && crowd < (SOLO ? 1 : 2)) { f.st = 'wind'; f.t = 0; }
  } else if (f.st == 'wind') { if (f.t == 1) f.f = sgn(ds); if (f.t > d.wind) { f.st = 'atk'; f.t = 0; f.hit = 0; if (f.k == 'mage') { shots.push({ k: 'fire', dark: 1, bad: 1, s: f.s + f.f * 10, a: 13, vs: f.f * 1.5, va: clamp((h.a + 7 - 13) / Math.max(30, ad) * 1.5, -.5, .5), life: 170, dmg: 1 }); Snd.play('fire'); } else { Snd.play(f.k == 'ogre' ? 'big' : 'swing'); if (f.k != 'ogre') f.vs = f.f * 1.6; } } }
  else if (f.st == 'atk') { if (f.k != 'mage' && f.t > 1 && f.t < 9) bite(f, f.d.rg + 2, 1); if (f.k == 'ogre' && f.t == 5) { cam.shake = 8; burst(f.s + f.f * 28, 1, 12, [STAIR[5], STAIR[4]]); } if (f.t > 10 + d.rec) { f.st = 'walk'; f.cd = rnd(30, 90); } }
}
function bite(f, r, front) { for (const h of alive()) { const q = (h.s - f.s) * (front ? f.f : 1); if (q > (front ? -4 : -r) && q < r + 4 && h.a < f.a + (f.k == 'ogre' ? 20 : 15) && h.a + 15 > f.a) { if (f.hit) continue; const v = hurtHero(h, f.d.dmg, sgn(h.s - f.s)); if (v) f.hit = 1; if (v == 'guard' && f.k != 'ogre' && f.k != 'bat') { f.st = 'hurt'; f.t = -14; f.vs = -f.f * 1.8; } } } }

/* ===== 붉은 용 ===== */
class Dragon {
  constructor() { this.hp = this.max = SOLO ? 180 : 470; this.d = { n: '붉은 용 이그니스' }; this.side = 1; this.off = RW * Math.PI; this.a = 92; this.st = 'enter'; this.t = 0; this.flash = 0; this.hx = -34; this.ha = 46; this.jaw = 0; this.last = ''; this.ph = 0; this.s = 0; }
  get f() { return -this.side; }
  hittable() { return this.st != 'enter' && this.st != 'die' && this.st != 'fly'; }
  boxes() { return [{ s: this.s + this.f * 0 + this.hx, a: this.ha, r: 12, m: 1.5 }, { s: this.s, a: this.a, r: 21, m: 1 }]; }
  hurt(d, s, a) { this.hp -= d; this.flash = 4; shownFoe = this; shownT = 200; spark(s, a, d > 6); Snd.play('hit'); if (this.hp <= 0 && this.st != 'die') { this.st = 'die'; this.t = 0; score += 10000; shots = []; foes.forEach(f => { if (f.st != 'dead') hitFoe(f, 99, 1); }); Snd.play('roar'); Snd.music(null); stop = 24; } }
  head(x, a, v = .09) { this.hx += (x - this.hx) * v; this.ha += (a - this.ha) * v; }
  update() {
    const f = this.f; this.t++; this.ph++; if (this.flash > 0) this.flash--; const t = this.t, rage = this.hp < this.max * .5; const h = nearest(this.s, alive()) || heroes[0]; let jaw = 0;
    const rx = f * (34 + Math.sin(this.ph * .04) * 5), ra = 44 + Math.sin(this.ph * .055) * 5;
    if (this.st == 'enter') { this.off = RW * Math.PI + (88 - RW * Math.PI) * Math.min(1, t / 130); this.a = 92 - 60 * clamp((t - 90) / 70, 0, 1); this.head(rx, this.a + 16, .2); if (t > 165 && t < 230) { jaw = 1; if (t == 170) { Snd.play('roar'); cam.shake = 40; } } if (t > 250) this.go('idle'); }
    else if (this.st == 'idle') { this.a += (31 + Math.sin(this.ph * .07) * 3 - this.a) * .08; this.head(rx, ra); if (t > (rage ? 34 : 64) + (SOLO ? 36 : 0)) { const c = ['bite', 'breath', 'balls', 'bite', 'fly'].filter(q => q != this.last); this.last = pick(c); this.go(this.last); } }
    else if (this.st == 'bite') { if (t < 34) { this.head(f * 14, 64, .14); this.tx = clamp(h.s - this.s, f > 0 ? 26 : -108, f > 0 ? 108 : -26); jaw = t > 12; } else if (t < 78) { this.head(this.tx, 11, .3); jaw = t < 42; if (t == 36) Snd.play('swing'); if (t == 42) { cam.shake = 7; Snd.play('big'); } if (t > 36 && t < 48) this.touch(13); } else { this.head(rx, ra); if (t > 100) { if (rage && !this.again && Math.random() < .6) { this.again = 1; this.go('bite'); } else { this.again = 0; this.go('idle'); } } } }
    else if (this.st == 'breath') { if (t < 44) { this.head(f * 20, 56, .12); jaw = 0; if (t % 3 == 0) addFx({ k: 'dot', s: this.s + this.hx + rnd(-26, 26), a: this.ha + rnd(-20, 20), vs: 0, va: 0, life: 10, c: pick([CI.S, CI.T]) }); } else if (t < 122) { jaw = 1; const q = (t - 44) / 78; this.head(f * 34, 40, .1); if (t % 5 == 0) { const goal = 36 + q * 130, hs = this.s + this.hx + f * 12, n = 22; shots.push({ k: 'breath', bad: 1, s: hs, a: this.ha - 4, vs: (this.s + f * goal - hs) / n, va: -(this.ha - 4) / n, life: 40, dmg: 1 }); if (t % 10 == 0) Snd.play('fire'); } } else if (t > 150) this.go('idle'); }
    else if (this.st == 'balls') { const n = rage ? 5 : 3; this.head(f * 30, 48, .12); if (t > 30) { const k = (t - 30) % 26; jaw = k < 12; if (k == 6) { const hs = this.s + this.hx + f * 12, D = Math.max(30, Math.abs(h.s - hs)), sp = rage ? 1.9 : 1.6; shots.push({ k: 'fire', bad: 1, s: hs, a: this.ha - 4, vs: sgn(h.s - hs) * sp, va: -(this.ha - 11) / D * sp, life: 180, dmg: 1 }); Snd.play('fire'); } if (t > 30 + 26 * n) this.go('idle'); } }
    else if (this.st == 'fly') { // 탑 뒤로 돌아 반대편에서 나타난다
      this.head(f * 30, this.a + 16, .2); const n = 170, q = t / n; if (t < 24) this.a += 1.5; else if (t > n - 30) this.a += (31 - this.a) * .08; const from = 88 * this.side, sweep = this.side * (TAU * RW - 176); this.off = from + sweep * clamp((t - 14) / (n - 30), 0, 1);
      if (t > 50 && t < 130 && t % (rage ? 11 : 16) == 0) { const s = clamp(h.s + rnd(-34, 34), cam.s - 100, cam.s + 100); shots.push({ k: 'fall', bad: 1, s, a: 150, vs: 0, va: 0, wait: 26, life: 200, dmg: 1 }); }
      if (t >= n) { this.side *= -1; this.off = 88 * this.side; this.hx = this.f * 30; this.go('idle'); } if (t == 6) Snd.play('roar'); }
    else if (this.st == 'die') { if (t % 7 == 0 && t < 190) { spark(this.s + rnd(-26, 26), this.a + rnd(-20, 20), 1); burst(this.s + rnd(-20, 20), this.a, 6, [CI.S, CI.T, CI.D]); Snd.play(t % 21 == 0 ? 'big' : 'hit'); cam.shake = 5; } this.flash = t % 8 < 2 ? 2 : 0; if (t > 60) this.a -= .012 * (t - 60); this.head(f * 30, this.a - 10 + Math.max(0, 40 - t), .1); jaw = 1; if (this.a < -170) { boss = null; fight = null; enc++; goT = 9999; heroes.forEach(revive); Snd.music('title'); } }
    if (this.st != 'fly' && this.st != 'enter') this.off = 88 * this.side + Math.sin(this.ph * .03) * 3; this.s = cam.s + this.off; this.jaw += ((jaw ? 5 : 0) - this.jaw) * .4;
  }
  go(s) { this.st = s; this.t = 0; }
  touch(r) { for (const h of alive()) if (Math.abs(h.s - this.s - this.hx) < r + 6 && h.a < this.ha + r && h.a + 15 > this.ha - r) hurtHero(h, 2, this.f); }
  draw(front) {
    const p = this.at(0, this.a); if (p.front != front) return; const fl = this.flash ? CI.D : 0, f = this.f, X = p.x, Y = p.y, C = c => fl || CI[c], w = Math.sin(this.ph * (this.st == 'fly' || this.st == 'enter' ? .2 : .11)), up = Math.round(w * 17);
    const wing = (ox, dark) => { const x = X + ox - f * 2, y = Y - 12, P = [[x, y + 6], [x - f * 12, y - 16 - up], [x - f * 27, y - 25 - up], [x - f * 50, y - 14 - Math.round(up * 1.4)], [x - f * 41, y - 4 - up], [x - f * 38, y + 9 - Math.round(up * .6)], [x - f * 27, y + 3 - (up >> 1)], [x - f * 21, y + 15 - (up >> 2)], [x - f * 11, y + 9]]; poly(P, C(dark ? 'k' : 'R')); for (const i of [3, 5, 7]) line(P[1][0], P[1][1], P[i][0], P[i][1], C(dark ? 'L' : 'k')); for (const [a, b] of [[0, 1], [1, 2], [2, 3]]) { line(P[a][0], P[a][1], P[b][0], P[b][1], C(dark ? 'R' : 'S')); line(P[a][0], P[a][1] + 1, P[b][0], P[b][1] + 1, C(dark ? 'k' : 'Q')); } for (let i = 3; i < 8; i++) line(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], C('L')); };
    const chain = (pts, r0, r1, belly) => { const n = pts.length; pts.forEach((q, i) => disc(q[0], q[1], Math.round(r0 + (r1 - r0) * i / (n - 1)) + 1, C('L'))); pts.forEach((q, i) => { const r = Math.round(r0 + (r1 - r0) * i / (n - 1)); disc(q[0], q[1], r, C('R')); disc(q[0], q[1] - 1, r - 1, C('Q')); if (belly && r > 2) disc(q[0] + f * (r - 2), q[1] + 2, 1, C(i & 1 ? 'T' : 'S')); }); };
    wing(f * 7, 1);
    chain(Array.from({ length: 11 }, (_, i) => [X - f * Math.round(6 + i * 3.6), Y + 10 + Math.round(i * 1.5 + Math.sin(this.ph * .07 - i * .5) * i * .5)]), 7, 1);
    for (let y = -20; y <= 20; y++) for (let x = -16; x <= 16; x++) { const q = (x / 15.5) ** 2 + (y / 19) ** 2; if (q > 1) continue; let c = q > .87 ? 'L' : x > 3 - Math.abs(y) * .1 ? ((y + 20) % 5 == 0 ? 'a' : x > 10 ? 'S' : 'T') : (y < -8 && x < 2 ? 'S' : 'Q'); if (c == 'Q') { if (bay(x + 32, y + 32) < (y + 6) / 22) c = 'R'; if ((x * 2 + (y >> 1) * 3 + 99) % 7 == 0 && y & 1) c = 'R'; } if (c == 'S' && x < 3 && bay(x + 32, y + 32) > .4) c = 'Q'; px(X + f * x, Y + y, C(c)); }
    for (const [x, d] of [[-7, 0], [6, 1]]) { const lx = X + f * x, ly = Y + 17 + d; disc(lx, ly, 6, C('L')); disc(lx, ly, 5, C('R')); disc(lx + f, ly - 1, 3, C('Q')); for (let i = -1; i < 3; i++) { rect(lx + f * i * 3 - 1, ly + 5, 3, 3, C('L')); px(lx + f * i * 3, ly + 5, C('C')); px(lx + f * i * 3, ly + 6, C('D')); } }
    wing(0, 0);
    const hp = this.at(this.hx, this.ha), nx = X + f * 7, ny = Y - 13, bx = hp.x - f * 9, by = hp.y + 2, cx = nx + f * 3, cy = Math.min(ny, by) - 15, N = 13 + Math.max(0, Math.hypot(bx - nx, by - ny) - 40 >> 2);
    chain(Array.from({ length: N }, (_, i) => { const t = i / (N - 1), a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t; return [Math.round(nx * a + cx * b + bx * c), Math.round(ny * a + cy * b + by * c)]; }), 8, 5, 1);
    const j = Math.round(this.jaw), hx = hp.x + f * 3, hy = hp.y + 9; if (j > 1) rect(hx - 8 + (f < 0 ? -4 : 2), hy - 2, 18, j + 1, fl || CI.k); spr(DJAW, hx - f, hy + 4 + j, f, fl); spr(DHEAD, hx, hy, f, fl); if (this.st == 'breath' && this.t < 44 && T % 6 < 3) px(hx + f * 11, hy - 6, CI.A);
  }
  at(ds, a) { const p = proj(this.s, 0), t = (this.s + ds - cam.s) / RW, off = Math.cos((this.s - cam.s) / RW); return { x: 128 + Math.round(RW * Math.sin(t)), y: Math.round(YB - K * RW * (1 - Math.cos(t)) - (this.st == 'fly' || this.st == 'enter' ? 0 : gh(this.s + ds) - camH) - a), front: off > 0 }; }
}
function revive(h) { if (h.st == 'dead') { Object.assign(h, { st: 'walk', hp: 4, a: 0, va: 0, vs: 0, inv: 90 }); say(h.s, 24, '부활!', CI.H); } }

/* ===== 투사체·아이템 ===== */
function boom(q) { // 술사의 불은 닿은 자리에서 터져 범위 안을 모두 때린다
  if (q.dead) return; q.dead = 1; const h = q.own, keep = h.hits, R = q.boom; h.hits = new Set(); addFx({ k: 'boom', s: q.s, a: Math.max(2, q.a), r: R, life: R > 12 ? 18 : 10 });
  area(h, q.s - R, q.s + R, q.a - R, q.a + R, q.dmg, { dir: sgn(q.vs), heavy: R > 12, a: 9 }); h.hits = keep; if (R > 12) { cam.shake = 6; Snd.play('big'); burst(q.s, Math.max(4, q.a), 14, [CI.S, CI.T, CI.Q], 2.2); }
}
function updShot(q) {
  if (q.wait > 0) { q.wait--; if (!q.wait) q.va = -3.4; return; }
  q.s += q.vs; q.a += q.va; if (--q.life < 0) q.dead = 1;
  if (!q.bad && q.boom) {
    if (q.k != 'meteor') { // 술사의 불은 앞쪽 가까운 적의 높이로 휘어 날아간다
      const t = nearest(q.s, targets().filter(f => (f.s - q.s) * q.vs > 0 && Math.abs(f.s - q.s) < 100 && (!q.up || f.a > 14)));
      if (t) { const want = (t.a + t.d.h / 2 - q.a) / Math.max(3, Math.abs(t.s - q.s) / Math.abs(q.vs)); q.va = clamp(q.va + clamp(want - q.va, -.4, .4), -2.8, 2.8); }
    }
    if (q.k == 'meteor' ? q.a <= 3 : q.a < 1 || q.life < 1 || targets().some(f => Math.abs(f.s - q.s) < f.d.w + 5 && q.a > f.a - 5 && q.a < f.a + f.d.h + 4) || boss && boss.hittable() && boss.boxes().some(b => Math.hypot(b.s - q.s, b.a - q.a) < b.r + 3) || items.some(i => i.k == 'pot' && Math.abs(i.s - q.s) < 8 && q.a < 13) || shots.some(e => e.bad && !e.dead && (e.k == 'fire' || e.k == 'rock') && Math.abs(e.s - q.s) < 10 && Math.abs(e.a + 3 - q.a) < 10)) boom(q);
    if (q.k != 'bolt') addFx({ k: 'dot', s: q.s - q.vs * 3 + rnd(-4, 4), a: q.a + rnd(-4, 6), va: .3, life: 14, c: pick([CI.S, CI.Q, CI.T]) }); return;
  }
  if (!q.bad) {
    if (q.a < 0) { q.dead = 1; addFx({ k: 'dot', s: q.s, a: 1, va: 1, g: .1, life: 10, c: CI.W }); return; } if (Math.abs(q.s - cam.s) > 180 || q.a > 170) q.dead = 1;
    const hit = o => { q.hits.add(o); q.own.sp = Math.min(100, q.own.sp + 3); if (!q.pierce) q.dead = 1; }, dir = sgn(q.vs || 1);
    for (const f of targets()) if (!q.dead && !q.hits.has(f) && Math.abs(f.s - q.s) < f.d.w + 4 && q.a > f.a - 2 && q.a < f.a + f.d.h + 2) { hit(f); hitFoe(f, q.dmg, dir, { arrow: 1, pierce: q.pierce || q.k == 'rain', heavy: q.pierce, a: clamp(q.a - f.a, 4, 18) }); }
    if (boss && boss.hittable() && !q.hits.has(boss) && !q.dead) for (const b of boss.boxes()) if (Math.hypot(b.s - q.s, b.a - q.a) < b.r + 2) { hit(boss); boss.hurt(q.dmg * b.m, q.s, q.a); break; }
    for (const e of shots) if (e.bad && !q.dead && (e.k == 'fire' || q.pierce && e.k == 'rock') && Math.abs(e.s - q.s) < 9 && Math.abs(e.a + 3 - q.a) < 8) { e.dead = 1; if (!q.pierce) q.dead = 1; burst(e.s, e.a + 4, 7, [CI.S, CI.T, CI.D]); Snd.play('hit'); }
    for (const i of items) if (i.k == 'pot' && !q.dead && Math.abs(i.s - q.s) < 8 && q.a < 12) { breakPot(i); if (!q.pierce) q.dead = 1; }
    return;
  }
  const r = q.k == 'rock' ? 8 : q.k == 'flame' ? 5 : 5;
  if (q.k == 'rock') { q.a += q.vy = (q.vy || 0) - .15; if (q.a <= 0) { q.a = 0; q.vy = q.vy < -.8 ? -q.vy * .45 : 0; } if (q.s < cam.s - 175) q.dead = 1; if (T % 9 == 0) addFx({ k: 'dot', s: q.s + 5, a: 1, va: .5, vs: .4, life: 12, c: STAIR[5] }); }
  if ((q.k == 'breath' || q.k == 'fall') && q.a <= 2) { q.dead = 1; shots.push({ k: 'flame', bad: 1, s: q.s, a: 0, vs: 0, va: 0, life: q.k == 'fall' ? 46 : 34, dmg: 1 }); if (q.k == 'fall') Snd.play('fire'); return; }
  if (q.k == 'fire' && q.a < 3) { q.dead = 1; burst(q.s, 3, 6, [CI.S, CI.T]); return; }
  for (const h of alive()) if (Math.abs(h.s - q.s) < r + 5 && h.a < q.a + r + (q.k == 'rock' ? 5 : 2) && h.a + 14 > q.a - r + 4) { const dir = q.vs ? sgn(q.vs) : sgn(h.s - q.s) * (h.st == 'guard' ? 0 : 1) || -h.f, v = hurtHero(h, q.dmg, h.st == 'guard' && !q.vs ? -h.f : dir); if (v && q.k != 'flame' && q.k != 'breath') { q.dead = 1; burst(q.s, q.a + 4, 10, q.k == 'rock' ? [CI.M, CI.N] : [CI.S, CI.T]); } }
}
function updItem(i) { if (i.a > 0 || i.va > 0) { i.a += i.va; i.va -= .14; if (i.a <= 0) { i.a = 0; i.va = i.va < -1 ? -i.va * .4 : 0; } } i.t = (i.t || 0) + 1; if (i.k == 'pot' || i.t < 16) return; for (const h of alive()) if (Math.abs(h.s - i.s) < 11 && h.a < 14) { i.dead = 1; const g = { meat: [4, '체력 회복', CI.H], apple: [2, '체력 회복', CI.H], potion: [0, '기력 회복', CI.b], coin: [0, '500', CI.A] }[i.k]; h.hp = Math.min(MAXHP, h.hp + g[0]); if (i.k == 'potion') h.sp = Math.min(100, h.sp + 60); if (i.k == 'coin') score += 500; say(i.s, 18, g[1], g[2]); Snd.play(i.k == 'coin' ? 'coin' : 'item'); return; } }

/* ===== 진행 ===== */
const I0 = { l: 0, r: 0, u: 0, d: 0, a: 0, aP: 0, bP: 0, dP: 0, sP: 0, wP: 0 };
function tickPlay(p1, p2) {
  playT++; const lead = heroes[ctl];
  if (!SOLO && !nearGate) [p1, p2].forEach((p, n) => { if (!p.wP || n && !two) return; const c = n ? ctl2 : ctl; for (let j = 1; j < heroes.length; j++) { const k = (c + j) % heroes.length, o = heroes[k]; if (o.st == 'dead' || human(o)) continue; if (n) ctl2 = k; else ctl = k; say(o.s, 26, HN[o.k], CI.A); Snd.play('swap'); break; } });
  if (nearGate) { nearGate++; heroes.forEach((h, k) => { const d = END + k * 14 - 7 - h.s; updHero(h, Object.assign({}, I0, Math.abs(d) > 2 ? { [d > 0 ? 'r' : 'l']: 1 } : {})); }); if (nearGate > 120) fade = -(nearGate - 120); if (nearGate > 155) { mode = 'end'; mt = 0; fade = 30; if (score > best) { best = score; try { localStorage.setItem(SOLO ? 'tower-solo-best' : 'tower-best', best); } catch (e) { } } Snd.music('end'); } }
  else heroes.forEach((h, k) => updHero(h, k == ctl ? p1 : two && k == ctl2 ? p2 : aiInput(h, lead)));
  foes.forEach(updFoe); if (boss) boss.update(); shots.forEach(updShot); items.forEach(updItem);
  foes = foes.filter(f => !f.gone); shots = shots.filter(q => !q.dead); items = items.filter(i => !i.dead);
  // 카메라: 평소에는 앞사람을 따라 탑을 돌고, 적과 만나면 그 자리에 멈춘다
  const e = ENC[enc], L = alive(), front = L.length ? two ? Math.min(...(L.filter(human).length ? L.filter(human) : L).map(h => h.s)) + 40 : heroes[ctl].s : cam.s;
  if (!fight) {
    const lim = e ? e.s : END, goal = Math.min(front + 14, lim); if (goal > cam.s) cam.s += Math.min(goal - cam.s, Math.max(.4, (goal - cam.s) * .09 + .5));
    if (goT > 0) goT--;
    if (e && cam.s >= e.s - .5) { cam.s = e.s; fight = e; wave = 0; goT = 0; if (e.boss) { boss = new Dragon(); boss.off = RW * Math.PI; boss.s = cam.s + boss.off; banner = { t: 0, a: '경고', b: '붉은 용 이그니스', warn: 1 }; Snd.music('boss'); Snd.play('alert'); } else { sendWave(); banner = { t: 0, a: '적과 조우!', warn: 1, short: 1 }; Snd.play('alert'); Snd.music('fight'); } }
    if (rockI < ROCKS.length && cam.s > ROCKS[rockI] - 20) { rockI++; shots.push({ k: 'rock', bad: 1, s: cam.s + 190, a: 0, vs: -1.75, va: 0, life: 400, dmg: 1 }); }
    if (!e && !nearGate && heroes[ctl].s > END - 8 && heroes[ctl].a <= 0) nearGate = 1;
  } else if (!fight.boss && targets().length <= (wave < fight.w.length ? SOLO ? 2 - fight.w[wave].length : 1 : 0)) {
    if (wave < fight.w.length) sendWave(); else { fight = null; enc++; goT = 260; Snd.play('go'); Snd.music('climb'); heroes.forEach(revive); }
  }
}
function sendWave() { const l = fight.w[wave++]; l.forEach((k, i) => spawn(k, i % 3 == 1 ? -1 : 1, i >> 1)); }

/* ===== 인물 그리기 ===== */
function body(m, img, x, y, f, o) { // 원본 도트를 머리/몸통/발로 나눠 1픽셀씩 움직인다
  const bot = img.h - 1, fl = o.flash || 0, bob = o.bob || 0, L = o.legs, w = img.w, at = i => f > 0 ? x - (w >> 1) + i : x + (w >> 1) - 1 - i;
  if (m.feet.length && L) m.feet.forEach((c, k) => { const [dx, up] = L[k]; for (let j = -bob - 1; j <= 0; j++) { if (j > -up && up) continue; for (let i = 0; i < 2; i++) { const q = img.d[bot * w + c + i]; if (q) px(at(c + i + dx), y - 1 + j, fl || q); } } });
  spr(img, x, y - bob, f, fl, m.neck, L && m.feet.length ? bot : img.h); spr(img, x + f * (o.hx || 0), y - bob + (o.hy || 0), f, fl, 0, m.neck);
}
const STEP = [[[1, 0], [-1, 0]], [[0, 0], [0, 1]], [[-1, 0], [1, 0]], [[0, 1], [0, 0]]], STILL = [[0, 0], [0, 0]], AIR = [[-1, 0], [1, 0]];
function shade(x, y, r) { for (let i = -r; i <= r; i++) for (let j = 0; j < 2; j++) if (Math.abs(i) < r - j) { const X = x + i, Y = y - j; if (X < 0 || X >= W || Y < 0 || Y >= H) continue; const k = STAIR.indexOf(fb[Y * W + X]); if (k > 0) fb[Y * W + X] = STAIR[Math.max(0, k - 2)]; } }
function drawHero(h, front) {
  const p = proj(h.s, h.a); if (!p.vis || p.front != front) return; const g = proj(h.s, 0), f = h.f, m = HERO[h.k], ground = h.a <= 0; shade(g.x, g.y, 7);
  if (h.inv > 0 && h.st != 'hurt' && h.st != 'dead' && T & 2) return;
  let x = p.x, y = p.y + 1; const wk = h.walk >> 2 & 3, o = { legs: STILL, bob: 0, hx: 0, hy: 0 }, img = m.fr[(T / 6 | 0) % 6];
  if (h.moving && ground) { o.legs = STEP[wk]; o.bob = wk & 1; } if (!ground) { o.legs = AIR; o.bob = 1; }
  if (h.st == 'dead') { if (h.t < 26) { o.hx = -1; o.flash = h.t < 4 ? CI.D : 0; body(m, img, x, y, f, o); } else lying(img, x, y, f, h.t > 50 && T % 40 < 3); return; }
  if (h.st == 'hurt') { o.hx = -2; o.hy = 1; o.legs = AIR; o.flash = h.t < 4 ? CI.D : 0; }
  if (h.st == 'roll') { const q = Math.min(3, h.t / 6 | 0); if (h.k == 'knight') drawBlade('great', sgn(h.vs) * f > 0 ? 6 - q * 4 : 6 + q * 4, x, y - 8, f); tumble(img, x, y, sgn(h.vs) * f, f, q); return; }
  if (h.k == 'pyro') { drawPyro(h, img, x, y, f, o); return; }
  if (h.st == 'kick') { o.hx = -2; o.legs = [[0, 0], [0, 1]]; const n = h.t > 4 && h.t < 13; if (n) { o.bob = 1; rect(f > 0 ? x + 3 : x - 13, y - 5, 10, 3, CI.B); rect(f > 0 ? x + 12 : x - 14, y - 7, 3, 5, CI.J); if (h.t < 10) crescent(x, y - 4, 14, 23, -50, 25, f, h.t / 14); } bowBack(x - f * 2, y, f); body(m, img, x, y, f, o); return; }
  if (h.k == 'knight') {
    if (h.st == 'atk') {
      const M = SW[h.combo], [q, z] = swKey(M, h.t), i = M.k.indexOf(q); if (i == 0) { o.hx = -1; o.legs = [[-1, 0], [0, 0]]; } else { o.hx = 2; o.hy = 1; o.legs = [[-2, 0], [2, 0]]; }
      const gx = x + f * q[2], gy = y - 1 - q[3]; if (i == 0) drawBlade('great', q[1], gx, gy, f); body(m, img, x + (i ? f : 0), y, f, o);
      if (q.length > 4 && (i < 4 || z < .7)) crescent(x + f * 3, y - 8, 19, 41, q[4], q[5], f, i == 4 ? z : 0); if (i) drawBlade('great', q[1], gx, gy, f); hand(gx, gy, h.k); return;
    }
    if (h.st == 'special') {
      const k = Math.floor(h.t / 3) % 8, D = [0, 1, 4, 7, 8, 9, 12, 15][k], sq = [1, .8, 0, .8, 1, .8, 0, .8][k]; const behind = k >= 1 && k <= 3, ff = k < 3 || k > 6 ? 1 : -1, dir = sq == 0 ? 4 : k < 2 || k > 6 ? 0 : 8;
      ring(x, y - 7, 42, 10, h.t, 0); if (behind) drawBlade('great', dir == 4 ? 3 : dir, x, y - 8, 1); o.legs = AIR; o.bob = 1; body(m, img, x, y, ff, o); if (!behind) drawBlade('great', dir == 4 ? 15 : dir, x + ff * 4, y - 6, 1); ring(x, y - 7, 42, 10, h.t, 1); return;
    }
    if (h.st == 'guard') { o.hy = 1; o.legs = [[-1, 0], [1, 0]]; body(m, img, x, y, f, o); drawBlade('great', 4, x + f * 9, y - 5, f); hand(x + f * 9, y - 5, h.k); return; }
    const by = o.bob; drawBlade('great', ground ? 5 : 6, x - f * 5, y - 4 - by, f); body(m, img, x, y, f, o); hand(x - f * 6, y - 4 - by, h.k); return;
  }
  if (h.st == 'bow' || h.st == 'loose' || h.st == 'special') {
    const up = h.up || h.st == 'special', pull = h.st == 'bow' ? Math.min(5, h.t >> 1) : 0; o.hx = h.st == 'loose' ? -1 : 0; o.legs = ground ? [[-1, 0], [1, 0]] : AIR; body(m, img, x, y, f, o);
    const bx = x + f * 4, by = y - 7 - (up ? 4 : 0); if (h.st == 'special' && h.t < 16) for (let i = 0; i < 10; i++) { const a = i * .63 + h.t * .2, r = 22 - h.t; px(x + Math.round(Math.cos(a) * r), y - 9 + Math.round(Math.sin(a) * r * .5), i & 1 ? CI.b : CI.D); }
    const n = bow(bx, by, f, up, pull); if (h.st == 'bow' && h.t > 2) { if (up) spr(PROP.arrowUp, n[0] + f * 4, n[1] + 2, f); else spr(h.chg >= 38 && T & 2 ? PROP.arrowC : PROP.arrow, n[0] + f * 6, n[1] + 2, f); }
    hand(n[0], n[1], h.k); hand(up ? bx + f * 7 : bx + f * 10, up ? by - 7 : by, h.k); return;
  }
  if (h.moving || !ground) o.hx = 0; bowBack(x, y - o.bob, f); body(m, img, x, y, f, o);
}
function fireball(x, y, r) { disc(x, y, r + 1, CI.Q); disc(x, y, r, CI.S); if (r > 1) disc(x + 1, y, r - 2, CI.T); if (r > 3) disc(x + 1, y, r - 4, CI.A); if (r > 6) disc(x + 2, y - 1, r - 7, CI.D); for (let i = 0; i < 5; i++) { const a = i * 1.26 + (T >> 2); px(x + Math.round(Math.cos(a) * (r + 2)), y + Math.round(Math.sin(a) * (r + 2)), i & 1 ? CI.S : CI.Q); } }
function drawPyro(h, img, x, y, f, o) {
  const m = HERO.pyro, t = h.t, wisp = (X, Y, n) => spr(PROP.wisp[((T / 6 | 0) + n) % 3], X, Y);
  if (h.st == 'cast') { const r = Math.min(9, 1 + (t >> 2) - (t >> 4)), full = t >= 46; o.hx = -1; o.legs = [[-1, 0], [0, 0]]; body(m, img, x, y, f, o); if (t > 14) fireball(x, y - 21 - r, full && T & 4 ? 10 : r); else spr(PROP.wisp[T >> 1 & 1], x + f * 8, y - 5); return; }
  if (h.st == 'casted') { o.hx = 2; o.hy = 1; o.legs = [[-1, 0], [1, 0]]; body(m, img, x, y, f, o); rect(f > 0 ? x + 6 : x - 9, y - 6, 3, 2, CI.X); rect(f > 0 ? x + 9 : x - 11, y - 6, 2, 2, CI.I); return; }
  if (h.st == 'burst') { const r = t < 6 ? 0 : Math.min(32, (t - 5) * 4); o.hy = t < 6 ? 1 : 0; o.bob = t > 5 && t < 20 ? 1 : 0; const fl = z => { if (r && t < 24) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, s = Math.sin(a); if (s > 0 == z && (t < 18 || i & 1)) spr(PROP.flame[(T >> 2) + i & 1], x + Math.round(Math.cos(a) * r), y + Math.round(s * r * .22)); } if (z && r && t < 20) for (let i = 0; i < 5; i++) spr(PROP.flame[(T >> 2) + i & 1], x + [-9, 9, -4, 5, 0][i], y - 14 - Math.round(r * .3) - i * 5); }; fl(false); body(m, img, x, y, f, o); fl(true); return; }
  if (h.st == 'special') { o.bob = 2 + (t >> 3 & 1); o.legs = AIR; o.hy = -1; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * .12; if (Math.sin(a) < 0) wisp(x + Math.round(Math.cos(a) * 17), y - 6 + Math.round(Math.sin(a) * 5), i); } body(m, img, x, y, f, o); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * .12; if (Math.sin(a) >= 0) wisp(x + Math.round(Math.cos(a) * 17), y - 6 + Math.round(Math.sin(a) * 5), i); } return; }
  body(m, img, x, y, f, o); if (h.st != 'hurt') { wisp(x - 11, y - 5 - o.bob, 0); wisp(x + 10, y - 5 - o.bob, 2); }
}
function bowBack(x, y, f) { for (let a = -70; a <= 70; a += 4) { const r = a * Math.PI / 180, X = x - f * (1 + Math.round(Math.cos(r) * 9)), Y = y - 6 - Math.round(Math.sin(r) * 9); px(X, Y, CI.W); px(X - f, Y, CI.V); } }
function hand(x, y, k) { const c = k == 'knight' ? ['N', 'M', 'L'] : ['C', 'I', 'G']; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j) px(x + i, y + j, CI[c[2]]); px(x, y, CI[c[0]]); px(x - 1, y, CI[c[0]]); px(x, y + 1, CI[c[1]]); px(x - 1, y + 1, CI[c[1]]); }
function lying(img, x, y, f, blink) { if (blink) return; for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const c = img.d[i * img.w + j]; if (c) px(x + f * (8 - i), y - 1 - (f, 13 - j < 0 ? 0 : 13 - j), c); } }
function tumble(img, x, y, d, f, q) { for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const c = img.d[j * 16 + i]; if (!c) continue; let a = i - 8, b = j - 8; for (let k = 0; k < (d > 0 ? q : 4 - q) % 4; k++) [a, b] = [-b - 1, a]; px(x + f * a - (f < 0 ? 1 : 0), y - 8 + b, c); } }
function ring(x, y, rx, ry, t, front) { for (let i = 0; i < 200; i++) { const a = i / 200 * TAU, z = Math.sin(a); if (z > 0 != !!front) continue; const ph = ((a / TAU + t / 24) % 1 + 1) % 1; if (ph < .35) continue; for (let r = 0; r < 4; r++) { if (r > (ph - .35) * 7) continue; px(x + Math.round(Math.cos(a) * (rx - r * 2)), y + Math.round(z * (ry - r * .7)), [CI.D, CI.O, CI.O, CI.N][r]); } } }
function drawFoe(f, front) {
  const p = proj(f.s, f.a); if (!p.vis || p.front != front) return; const m = FOE[f.k], g = proj(f.s, 0), fl = f.flash > 1 ? CI.D : 0, d = f.d; let x = p.x, y = p.y + 1; shade(g.x, g.y, f.k == 'ogre' ? 12 : f.k == 'bat' ? 5 : 7);
  if (f.st == 'dead') { if (f.t > 24 && f.t & 2) return; if (f.k == 'bat' || f.k == 'ogre' || f.t < 8) spr(m.fr[0], x, y, f.f, f.t < 5 ? CI.D : 0); else lying(m.fr[0], x, y, f.f); return; }
  if (f.k == 'bat') { spr(m.fr[f.st == 'atk' ? 1 : (f.walk >> 3) & 1], x, y, f.f, fl); if (f.st == 'wind' && T & 4) mark(x, y - 14); return; }
  const wk = f.walk >> 3 & 3, mv = f.st == 'walk' && f.mv, o = { legs: mv ? STEP[wk] : STILL, bob: mv ? wk & 1 : 0, flash: fl, hx: 0, hy: 0 }, w = f.st == 'wind', a = f.st == 'atk'; let k = f.k == 'mage' ? 4 : f.k == 'ogre' ? 5 : 3, gx = d.w - 1, gy = 4;
  if (f.k == 'mage') { gx = 8; gy = 5; o.bob = f.walk >> 4 & 1; } if (f.k == 'ogre') { gx = 11; gy = 7; }
  if (w) { o.hx = -1; k = f.k == 'mage' ? 3 : 6; gx -= f.k == 'mage' ? 0 : 5; gy += 5; if (f.t < 14 ? T & 2 : 1) mark(x, y - d.h - 5); if (f.k == 'mage') { const r = 1 + (f.t >> 4); disc(x + f.f * 15, y - 19, r + (T >> 1 & 1), CI.S); disc(x + f.f * 15, y - 19, r - 1, CI.A); } }
  if (a) { o.hx = 2; o.hy = 1; k = f.k == 'mage' ? 1 : f.t < 3 ? 2 : f.t < 5 ? 0 : 15; gx += 1; o.legs = [[-1, 0], [1, 0]]; }
  if (f.st == 'hurt') { o.hx = -2; o.hy = 1; k = 12 - 6; }
  gy += o.bob; const back = w && f.k != 'mage'; if (back) drawBlade(d.wp, k, x + f.f * gx, y - 1 - gy, f.f, fl); body(m, m.fr[0], x, y, f.f, o); if (a && f.k != 'mage' && f.t < 9) crescent(x + f.f * 4, y - gy - 1, f.k == 'ogre' ? 18 : 12, d.rg - (f.k == 'ogre' ? 4 : 2), 120, f.t < 3 ? 45 : f.t < 5 ? 0 : -27, f.f, f.t / 12); if (!back) drawBlade(d.wp, k, x + f.f * gx, y - 1 - gy, f.f, fl);
}
function mark(x, y) { rect(x - 2, y - 8, 4, 10, CI.L); rect(x - 1, y - 7, 2, 5, CI.Q); rect(x - 1, y - 1, 2, 2 - 1, CI.Q); }
function drawShot(q, front) {
  const p = proj(q.s, q.a); if (!p.vis || p.front != front) return; const { x, y } = p, f = sgn(q.vs);
  if (q.k == 'arrow') { if (q.up) spr(PROP.arrowUp, x, y + 4, f); else spr(q.pierce ? PROP.arrowC : PROP.arrow, x, y + 2, f); if (q.pierce) for (let i = 1; i < 5; i++) px(x - f * (6 + i * 3), y + (T + i) % 3 - 1 + (q.up ? i * 3 : 0), i & 1 ? CI.b : CI.E); }
  else if (q.k == 'bolt') spr(PROP.bolt[T >> 2 & 1], x, y + 3, f); else if (q.k == 'orb' || q.k == 'meteor') { for (let i = 1; i < 4; i++) disc(x - Math.round(q.vs * i * 2.6), y + Math.round(q.va * i * 2.6) + (T + i) % 3 - 1, 7 - i * 2, i & 1 ? CI.Q : CI.S); fireball(x, y, q.k == 'orb' ? 9 : 6); }
  else if (q.k == 'rain') spr(PROP.arrowDn, x, y + 1); else if (q.k == 'flame') { if (q.life > 10 || q.life & 2) spr(PROP.flame[T >> 2 & 1], x, y + 1); }
  else if (q.k == 'fall' && q.wait) { const g = proj(q.s, 0); if (T & 4) { line(g.x - 6, g.y, g.x + 6, g.y, CI.Q); line(g.x - 4, g.y - 1, g.x + 4, g.y - 1, CI.S); } }
  else if (q.k == 'rock') { shade(p.x, proj(q.s, 0).y, 8); const a = -q.s / 8; disc(x, y - 7, 8, CI.L); disc(x, y - 7, 7, CI.M); disc(x - 1, y - 8, 5, CI.N); for (let i = 0; i < 4; i++) { const b = a + i * 1.57; rect(x - 1 + Math.round(Math.cos(b) * 4), y - 8 + Math.round(Math.sin(b) * 4), 2, 2, CI.P); } }
  else { spr(PROP[q.k == 'breath' || q.k == 'fall' ? 'fire' : q.dark ? 'dark' : 'drake'][T >> 2 & 1], x, y + 4, f); if (T % 3 == 0) addFx({ k: 'dot', s: q.s, a: q.a + rnd(-2, 3), life: 12, va: .2, c: pick(q.dark ? [CI.X, CI.Y] : [CI.R, CI.Q]) }); }
}
function drawFx(e) {
  const p = proj(e.s, e.a); if (!p.front) return;
  if (e.k == 'dot') px(p.x, p.y, e.c); else if (e.k == 'txt') text(e.txt, clamp(p.x - (textW(e.txt) >> 1), 2, W - 2 - textW(e.txt)), p.y - 10, e.c);
  else if (e.k == 'boom') { const z = e.t / e.life, r = Math.round(e.r * .8 * Math.min(1, .35 + z * 1.6)); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j) / (r || 1); if (d > 1 || d < z * 1.3 - .45 || z > .5 && bay(p.x + i, p.y + j) < z * 1.6 - .8) continue; px(p.x + i, p.y + j, d > .85 ? CI.Q : d > .62 ? CI.S : d > .35 || z > .35 ? CI.T : z < .2 ? CI.D : CI.A); } }
  else { const r = (e.big ? 6 : 4) + (e.t >> 1), n = e.t >> 1; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(p.x + dx * n, p.y + dy * n, p.x + dx * r, p.y + dy * r, CI.D); const q = r * .7 | 0, z = n * .7 | 0; for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) line(p.x + dx * z, p.y + dy * z, p.x + dx * q, p.y + dy * q, CI.T); if (e.t < 4) disc(p.x, p.y, e.big ? 4 : 2, CI.D); }
}

/* ===== 화면 ===== */
function drawWorld() {
  camA = cam.s / RW; const g = gh(cam.s), sm = cam.s / SS * RISE; cam.h += ((cam.s > 0 ? sm : 0) - cam.h) * .2; camH = Math.round(cam.h) + (cam.shake > 0 ? [0, 2, -1, 1][cam.shake & 3] : 0);
  drawSky(); drawStairs(1); if (boss) boss.draw(false); ents(false); drawTower(); drawStairs(0); if (boss) boss.draw(true); ents(true); fx.forEach(drawFx);
}
function ents(front) {
  for (const i of items) { const p = proj(i.s, i.a); if (p.vis && p.front == front) { if (i.t > 0 && i.k == 'pot') shade(p.x, p.y, 6); spr(i.k == 'coin' && T >> 3 & 1 ? PROP.coin2 : PROP[i.k], p.x, p.y + 1 - (i.k == 'pot' ? 0 : (T >> 4 & 1))); } }
  foes.forEach(f => drawFoe(f, front)); const L = heroes.slice(); L.sort((a, b) => human(a) - human(b)); L.forEach(h => drawHero(h, front)); shots.forEach(q => drawShot(q, front));
}
function panel(h, x, on, tag) {
  rect(x, 2, 18, 18, on ? CI.T : CI.P); rect(x + 1, 3, 16, 16, on ? CI.X : CI.Z); const im = HERO[h.k].fr[h.st == 'dead' ? 0 : (T / 6 | 0) % 6]; for (let j = 0; j < 15; j++) for (let i = 0; i < 16; i++) { const c = im.d[j * 16 + i]; if (c) px(x + 1 + i, 4 + j, h.st == 'dead' ? CI.M : c); }
  const pw = SOLO ? 6 : 5; text(HN[h.k], x + 21, 1, on ? CI.A : CI.N, 'S', 0); if (tag) text(tag, x + 43, 1, CI.D, 'S', 0);
  for (let i = 0; i < MAXHP; i++) { rect(x + 21 + i * pw, 14, pw - 1, 4, i < h.hp ? h.hp <= 2 ? (T & 8 ? CI.Q : CI.R) : CI.H : CI.Z); if (i < h.hp && h.hp > 2) rect(x + 21 + i * pw, 14, pw - 1, 1, CI.i); }
  const bw = MAXHP * pw - 1, sw = Math.round(h.sp / 100 * bw), mid = x + 21 + (bw >> 1); rect(x + 21, 19, bw, 2, CI.Z); rect(x + 21, 19, sw, 2, h.sp >= 50 ? CI.b : CI.E); rect(mid, 19, 1, 2, CI.L);
}
function hud() {
  rect(0, 0, W, HUD, BLACK); rect(0, HUD - 1, W, 1, CI.U); heroes.forEach((h, i) => panel(h, 2 + i * 64, human(h), two ? i == ctl ? '1P' : i == ctl2 ? '2P' : '' : ''));
  const sc = String(score).padStart(7, '0'); text(sc, 252 - textW(sc), 0, CI.D, 'S', 0); const ht = Math.max(0, Math.round(cam.h / 3)), t = '높이 ' + ht + 'm'; text(t, 252 - textW(t), 11, CI.T, 'S', 0);
  if (!two && !SOLO && mode == 'play') { const h = heroes[ctl], p = proj(h.s, h.a), y = p.y - 25 + (T >> 4 & 1); rect(p.x - 3, y, 7, 1, CI.L); for (let i = 0; i < 3; i++) { rect(p.x - 2 + i, y + i, 5 - i * 2, 1, CI.A); } }
  if (shownT > 0 && shownFoe) { const f = shownFoe, m = f.max || f.d.hp, w = f.max ? 180 : 84, x = f.max ? 38 : 160, y = 228; text(f.d.n, x, y - 11, CI.D); rect(x - 1, y - 1, w + 2, 7, CI.L); rect(x, y, w, 5, CI.R); const n = Math.max(0, Math.round(w * f.hp / m)); rect(x, y, n, 5, CI.T); rect(x, y, n, 1, CI.A); }
  if (goT > 0 && !fight && goT % 40 > 14 && !nearGate) { const x = 208, y = 96; text('전진', x, y, CI.A, 'B'); for (let i = 0; i < 8; i++) { rect(x + 28 + i, y + i - 1, 1, 16 - i * 2, CI.L); if (i < 6) rect(x + 29 + i, y + 1 + i, 1, 12 - i * 2, CI.T); } }
  if (banner) { const b = banner, lim = b.short ? 60 : 160; { const o = Math.min(1, b.t / 10, (lim - b.t) / 10), h = Math.round((b.b ? 40 : 22) * o); rect(0, 74 - (h >> 1), W, h, BLACK); if (h > 4) { rect(0, 74 - (h >> 1), W, 1, b.warn ? CI.Q : CI.T); rect(0, 74 + (h >> 1) - 1, W, 1, b.warn ? CI.Q : CI.T); } if (o == 1) { if (b.b) { ctext(b.a, 58, b.warn ? (T & 8 ? CI.Q : CI.S) : CI.T, 'S', 0); ctext(b.b, 73, CI.D, 'B', 0); } else ctext(b.a, 67, T & 8 ? CI.A : CI.D, 'B', 0); } } }
}
// 터치 기기에서 게임패드가 없으면 2P 입력 수단이 없으므로 1인 메뉴만 보인다
const solo = () => matchMedia('(pointer:coarse)').matches && !(navigator.getGamepads && [...navigator.getGamepads()].some(Boolean));
const MENU = () => SOLO ? ['시작'] : solo() ? ['1인 플레이'] : ['1인 플레이', '2인 협력'];
function drawTitle() {
  drawWorld(); const L = logo('나선의 탑'); spr(L, 128, 76); ctext(SOLO ? '홀로 오르는 길' : '기사와 궁수와 술사', 82, CI.O, 'B');
  MENU().forEach((s, i) => { const y = (SOLO ? 182 : 188) + i * 15; rect(80, y - 2, 96, 14, menu == i ? CI.R : BLACK); if (menu == i) rect(80, y - 2, 96, 1, CI.S); ctext(s, y, menu == i ? CI.D : CI.N, 'S', 0); if (menu == i && T & 16) text('▶', 84, y, CI.A, 'S', 0); });
  rect(0, 0, W, 14, BLACK); const b = '최고 점수 ' + String(best).padStart(7, '0'); ctext(b, 2, CI.T, 'S', 0); rect(0, 14, W, HUD - 14, BLACK);
}
function overlay(a, l) { for (let y = HUD; y < H; y++) for (let x = 0; x < W; x++) if (x + y & 1) fb[y * W + x] = BLACK; rect(28, 78, 200, 34 + l.length * 14, BLACK); rect(28, 78, 200, 1, CI.T); rect(28, 111 + l.length * 14, 200, 1, CI.T); ctext(a, 87, CI.T, 'B', 0); l.forEach((s, i) => ctext(s, 107 + i * 14, i == l.length - 1 && T & 16 ? CI.A : CI.D, 'S', 0)); }
function drawEnd() {
  for (let y = 0; y < H; y++) { const v = (150 - y) / 26; for (let x = 0; x < W; x++) fb[y * W + x] = y > 176 ? BLACK : SKY[clamp(Math.floor(v + bay(x, y)), 0, 7)]; }
  disc(196, 160, 30, CI.T); disc(196, 160, 26, CI.A); for (let x = 0; x < W; x++) { const m = 150 - Math.round(10 * Math.sin(x * .04) + 6 * Math.sin(x * .09 + 1)); for (let y = m + 14; y < 178; y++) px(x, y, y > m + 30 ? TREE : HILL); }
  rect(0, 178, W, 62, WALL[1]); for (let x = -8; x < W; x += 32) { rect(x, 166, 20, 14, WALL[3]); rect(x, 166, 20, 1, WALL[6]); } for (let y = 180; y < 240; y += 8) { rect(0, y, W, 1, WALL[0]); for (let x = y & 8; x < W; x += 16) rect(x, y, 1, 8, WALL[0]); }
  const i = (T / 6 | 0) % 6; heroes.forEach((h, n) => { const x = 62 + n * 34; if (h.k == 'knight') drawBlade('great', 5, x - 5, 162, 1); if (h.k == 'archer') bowBack(x, 166, 1); spr(HERO[h.k].fr[i], x, 166); if (h.k == 'pyro') { spr(PROP.wisp[i % 3], x - 11, 161); spr(PROP.wisp[(i + 2) % 3], x + 10, 161); } });
  ctext('새벽', 20, CI.A, 'B'); ['용의 불이 꺼지고', SOLO ? HN[heroes[0].k] + ' 홀로 탑 꼭대기에서' : '세 사람은 탑 꼭대기에서', '첫 아침을 맞았다'].forEach((s, k) => { if (mt > 40 + k * 50) ctext(s, 42 + k * 14, CI.D); });
  if (mt > 220) { const s = Math.floor(playT / 60); ctext('점수 ' + score + '   시간 ' + (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'), 200, CI.D, 'S', 0); if (T & 16) ctext('공격 버튼으로 처음 화면', 216, CI.T, 'S', 0); }
}

/* ===== 루프와 입력 ===== */
const keys = {}, touch = {}, latch = {}, prev = [{}, {}];
const MAP1 = { l: ['ArrowLeft'], r: ['ArrowRight'], u: ['ArrowUp'], d: ['ArrowDown'], a: ['KeyZ'], b: ['KeyX'], s: ['KeyC'], w: ['KeyV'] }, MAP2 = { l: ['KeyA'], r: ['KeyD'], u: ['KeyW'], d: ['KeyS'], a: ['KeyF'], b: ['KeyG'], s: ['KeyH'], w: ['KeyR'] };
const ALT = { a: ['KeyJ'], b: ['KeyK', 'Space'], s: ['KeyL'], w: ['KeyI', 'Tab'] };
function read(n) {
  const o = {}, K1 = c => keys[c] || latch[c], pads = navigator.getGamepads ? navigator.getGamepads() : [], p = pads && pads[n];
  for (const k in MAP1) { o[k] = (n ? MAP2 : MAP1)[k].some(K1) ? 1 : 0; if (!n) { if (touch[k] || latch['t' + k]) o[k] = 1; if (!two) { if (MAP2[k].some(K1) || (ALT[k] || []).some(K1)) o[k] = 1; } } }
  if (p) { const b = i => p.buttons[i] && p.buttons[i].pressed; if (b(14) || p.axes[0] < -.4) o.l = 1; if (b(15) || p.axes[0] > .4) o.r = 1; if (b(12) || p.axes[1] < -.5) o.u = 1; if (b(13) || p.axes[1] > .5) o.d = 1; if (b(2)) o.a = 1; if (b(0)) o.b = 1; if (b(3)) o.s = 1; if (b(1)) o.w = 1; }
  const q = prev[n]; for (const k of ['a', 'b', 'd', 's', 'w', 'u', 'l', 'r']) o[k + 'P'] = o[k] && !q[k] ? 1 : 0; prev[n] = Object.assign({}, o); return o;
}
let startP = 0;
function tick() {
  T++; const p1 = read(0), p2 = read(1), st = startP; startP = 0; for (const k in latch) latch[k] = 0; // latch: 한 프레임보다 짧게 눌러도 놓치지 않는다
  Snd.tick(); const ok = p1.aP || p1.bP || st;
  if (paused) { if (st || p1.aP) { paused = false; Snd.resume(); } return; }
  mt++; if (fade > 0) fade--;
  if (mode == 'title') { cam.s += .5; if (cam.s > 1500) cam.s = 60; heroes.forEach((h, i) => { h.s = cam.s + (SOLO ? 4 : 30) - i * 28; h.moving = 1; h.walk++; h.f = 1; }); { const n = MENU().length; if (menu >= n) menu = 0; if (n > 1 && (p1.uP || p1.dP)) { menu = (menu + (p1.dP ? 1 : n - 1)) % n; Snd.play('swap'); } } if (ok && mt > 20) { two = !SOLO && menu == 1; Snd.play('start'); if (SOLO) enterSelect(); else newGame(); } }
  else if (mode == 'select') tickSelect(p1, p1.aP || st);
  else if (mode == 'play') { if (st) { paused = true; Snd.suspend(); return; } if (cam.shake > 0) cam.shake--; if (shownT > 0) shownT--; if (banner && ++banner.t > (banner.short ? 60 : 160)) banner = null; if (stop > 0) { stop--; [p1, p2].forEach((p, i) => { const h = heroes[i ? ctl2 : ctl]; if (h && p.aP) h.buf = 9; }); } else tickPlay(p1, p2); }
  else if (mode == 'over') { heroes.forEach(h => updHero(h, I0)); if (mt > 50 && ok) retry(); else if (mt > 50 && p1.wP) toTitle(); }
  else if (mode == 'end') { if (mt > 230 && ok) toTitle(); }
  if (!stop) { fx.forEach(e => { e.t++; e.s += e.vs; e.a += e.va; e.va -= e.g; }); fx = fx.filter(e => e.t < e.life); }
}
function toTitle() { mode = 'title'; mt = 0; fade = 30; two = false; cam.s = 60; cam.h = 0; ctl = 0; ctl2 = -1; heroes = (SOLO ? [TEAM[sel]] : TEAM).map(k => mkHero(k, 0)); foes = []; shots = []; items = []; fx = []; boss = null; fight = null; banner = null; Snd.music('title'); }
function draw() {
  if (mode == 'title') drawTitle(); else if (mode == 'select') drawSelect(); else if (mode == 'end') drawEnd(); else { drawWorld(); hud(); if (mode == 'over' && mt > 50) overlay('쓰러졌다…', ['점수가 0이 되고 이 층부터 다시', SOLO ? '구르기: 처음 화면' : '교대: 처음 화면', '공격: 이어하기']); if (paused) overlay('일시정지', ['공격 버튼으로 계속']); }
  const v = fade < 0 ? -fade / 30 : fade / 30; if (v > 0) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bay(x, y) < v) fb[y * W + x] = BLACK;
}
toTitle();
const cv = document.getElementById('screen'), cx = cv.getContext('2d', { alpha: false }), img = cx.createImageData(W, H), out32 = new Uint32Array(img.data.buffer);
function flush() { for (let i = 0; i < fb.length; i++) out32[i] = pal[fb[i]] || 0xff000000; cx.putImageData(img, 0, 0); }
// 물리 픽셀 기준 정수배로만 확대하고, 캔버스 위치도 물리 픽셀에 맞춘다
const stage = document.getElementById('stage');
function fit() { const d = window.devicePixelRatio || 1, r = stage.getBoundingClientRect(), n = Math.max(1, Math.floor(Math.min(r.width * d / W, r.height * d / H) + .001)); cv.style.width = W * n / d + 'px'; cv.style.height = H * n / d + 'px'; cv.style.left = Math.round((r.left + (r.width - W * n / d) / 2) * d) / d - r.left + 'px'; cv.style.top = Math.round((r.top + (r.height - H * n / d) / 2) * d) / d - r.top + 'px'; }
addEventListener('resize', fit); new ResizeObserver(fit).observe(stage); fit();
let last = 0, acc = 0, auto = true;
function loop(t) { requestAnimationFrame(loop); if (!auto) return; const dt = Math.min(100, t - last); last = t; acc += dt; let n = 0; while (acc >= 1000 / 60 - .5) { acc -= 1000 / 60; tick(); n++; } if (acc < 0) acc = 0; if (n) { draw(); flush(); } }
requestAnimationFrame(loop);
const USED = new Set([...Object.values(MAP1), ...Object.values(MAP2), ...Object.values(ALT)].flat());
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; Snd.init(); if (e.code == 'Enter' || e.code == 'KeyP' || e.code == 'Escape') { if (!e.repeat) startP = 1; e.preventDefault(); } else if (e.code == 'KeyM') { if (!e.repeat) mute(); } else if (USED.has(e.code)) { keys[e.code] = 1; if (!e.repeat) latch[e.code] = 1; e.preventDefault(); } });
addEventListener('keyup', e => { keys[e.code] = 0; });
function halt() { for (const k in keys) keys[k] = 0; for (const k in touch) touch[k] = 0; if (mode == 'play' && !paused) { paused = true; Snd.suspend(); } }
addEventListener('blur', halt); document.addEventListener('visibilitychange', () => { if (document.hidden) { halt(); Snd.suspend(); } else if (!paused) Snd.resume(); });
const mb = document.getElementById('mute'); function mute() { mb.textContent = Snd.toggle() ? '소리 켜기' : '소리 끄기'; } mb.textContent = Snd.muted ? '소리 켜기' : '소리 끄기';
mb.addEventListener('click', () => { Snd.init(); mute(); mb.blur(); }); document.getElementById('start').addEventListener('click', e => { Snd.init(); startP = 1; e.currentTarget.blur(); });
cv.addEventListener('pointerdown', e => { Snd.init(); window.focus(); if (mode == 'title') { const r = cv.getBoundingClientRect(), y = (e.clientY - r.top) / r.height * H; const y0 = SOLO ? 180 : 186, i = Math.floor((y - y0) / 15); if (i >= 0 && i < MENU().length) { menu = i; startP = 1; } } else if (mode == 'select') { const r = cv.getBoundingClientRect(); tapSelect((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H); } else if (paused || mode == 'over' || mode == 'end') startP = 1; });
for (const b of document.querySelectorAll('[data-k]')) { const k = b.dataset.k, on = e => { e.preventDefault(); Snd.init(); touch[k] = latch['t' + k] = 1; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (_) { } }, off = () => { touch[k] = 0; b.classList.remove('on'); }; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off); }
const pad = document.getElementById('pad'); { const dirs = ['l', 'r', 'u', 'd'], set = e => { const r = pad.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const m = Math.hypot(x, y) > .18; touch.l = m && x < -.3 ? 1 : 0; touch.r = m && x > .3 ? 1 : 0; touch.u = m && y < -.42 ? 1 : 0; touch.d = m && y > .42 ? 1 : 0; pad.dataset.on = dirs.filter(k => touch[k]).join(''); }, clr = () => { dirs.forEach(k => touch[k] = 0); pad.dataset.on = ''; };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); Snd.init(); try { pad.setPointerCapture(e.pointerId); } catch (_) { } set(e); }); pad.addEventListener('pointermove', e => { if (e.buttons || e.pointerType == 'touch') set(e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, clr); }
document.addEventListener('contextmenu', e => { if (e.target.closest('#pads,#stage')) e.preventDefault(); });
