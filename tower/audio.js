'use strict';
/* 펄스 2 + 삼각파 1 + 노이즈 1 구성의 칩튠. 곡은 이 게임용으로 새로 썼다. */
const Snd = (() => {
  let ac, out, noise, waves = {}, song = null, step = 0, next = 0, muted = false;
  try { muted = localStorage.getItem('tower-mute') == '1'; } catch (e) { }
  const N = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const hz = n => { const m = /^([A-G]#?)(\d)$/.exec(n); return 440 * 2 ** ((N[m[1]] + (+m[2] + 1) * 12 - 69) / 12); };
  const arr = s => s.trim().split(/[\s|]+/);
  const CH = { Dm: ['D', 'F', 'A'], F: ['F', 'A', 'C'], Bb: ['A#', 'D', 'F'], C: ['C', 'E', 'G'], A: ['A', 'C#', 'E'], Gm: ['G', 'A#', 'D'], Em: ['E', 'G', 'B'], G: ['G', 'B', 'D'], Am: ['A', 'C', 'E'], B: ['B', 'D#', 'F#'], D: ['D', 'F#', 'A'], CM: ['C', 'E', 'G'] };
  const SONGS = {
    title: { bpm: 96, drum: '', chords: 'Dm Bb F C Dm Bb Gm A', lead: arr(`D5 - - - F5 - E5 - | D5 - - - A#4 - - - | A4 - - - C5 - D5 - | E5 - - - C5 - - - | D5 - - - F5 - A5 - | G5 - F5 - D5 - - - | G5 - F5 - E5 - D5 - | C#5 - - - - - . .`) },
    climb: { bpm: 138, drum: 'k.h.s.hhk.k.s.h.', chords: 'Dm Dm Bb F Gm Dm A A Dm C Bb F Gm Bb A Dm', lead: arr(`D5 - A4 D5 F5 - E5 D5 | A5 - - G5 F5 - E5 - | F5 - D5 F5 A#5 - A5 G5 | A5 - - - F5 - C5 - | A#4 - D5 G5 F5 - D#5 D5 | F5 - E5 D5 A4 - - - | C#5 - E5 - G5 - F5 E5 | A5 - - - . A4 C#5 E5 | F5 - - E5 D5 - A4 - | E5 - - D5 C5 - G4 - | D5 - - C5 A#4 - F4 A#4 | C5 - A4 - F4 - A4 C5 | D5 - A#4 D5 G5 - F5 D5 | F5 - D5 F5 A#5 - A5 F5 | E5 - A5 - C#5 - E5 - | D5 - - - - - . .`) },
    fight: { bpm: 160, drum: 'k.hhs.hkk.hks.hs', chords: 'Dm Dm Bb C Dm Dm Bb A', lead: arr(`D5 D5 . D5 F5 - D5 A4 | D5 D5 . F5 G5 F5 E5 D5 | F5 - D5 A#4 F5 - G5 F5 | E5 - C5 G4 E5 - F5 G5 | A5 A5 . A5 G5 - F5 E5 | D5 E5 F5 G5 A5 - D5 - | A#5 - A5 G5 F5 - D5 F5 | E5 - C#5 - A4 C#5 E5 G5`) },
    boss: { bpm: 174, drum: 'k.k.s.hkk.k.s.ss', chords: 'Em Em C D Em Em Am B Em G D Am C B Em B', lead: arr(`E5 . E5 G5 . E5 B5 A5 | G5 F#5 E5 . D#5 E5 F#5 - | G5 . G5 C6 . B5 G5 E5 | F#5 - A5 - D6 - C6 A5 | B5 . B5 E6 . B5 G5 E5 | B4 E5 G5 B5 A5 - G5 F#5 | E5 - A5 - C6 - B5 A5 | B5 - F#5 - D#5 - B4 - | E5 - - - G5 - B5 - | D6 - - B5 G5 - - - | F#5 - - - A5 - D6 - | C6 - B5 A5 E5 - - - | G5 - E5 G5 C6 - B5 A5 | F#5 - D#5 F#5 B5 - A5 F#5 | G5 - E5 - B4 E5 G5 B5 | D#6 - B5 - F#5 A5 B5 -`) },
    end: { bpm: 104, drum: '', chords: 'F C Dm Bb F C Bb F', lead: arr(`A5 - - G5 F5 - C5 - | E5 - - F5 G5 - - - | F5 - - E5 D5 - A4 - | D5 - - F5 A#5 - - - | A5 - - G5 F5 - A5 - | G5 - - F5 E5 - C5 - | D5 - F5 - G5 - E5 - | F5 - - - - - . .`) }
  };
  function init() {
    if (ac) { if (ac.state != 'running') ac.resume().catch(() => { }); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { ac = new A(); } catch (e) { ac = null; return; } ac.resume().catch(() => { });
    out = ac.createGain(); out.gain.value = muted ? 0 : .5; out.connect(ac.destination);
    for (const d of [.125, .25, .5]) { const n = 32, r = new Float32Array(n), i = new Float32Array(n); for (let k = 1; k < n; k++) { r[k] = Math.sin(2 * Math.PI * k * d) / (k * Math.PI) * 2; i[k] = (1 - Math.cos(2 * Math.PI * k * d)) / (k * Math.PI) * 2; } waves[d] = ac.createPeriodicWave(r, i); }
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const b = noise.getChannelData(0); let v = 0; for (let i = 0; i < b.length; i++) { if (i % 3 == 0) v = Math.random() * 2 - 1; b[i] = v; }
    next = ac.currentTime + .05;
  }
  function tone(f, t, d, vol, duty, f2) { const o = ac.createOscillator(), g = ac.createGain(); if (duty) o.setPeriodicWave(waves[duty]); else o.type = 'triangle'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol * .8, t + d * .5); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); }
  function hiss(t, d, vol, rate = 1) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = noise; s.loop = true; s.playbackRate.value = rate; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
  function tick() {
    if (!ac || ac.state != 'running' || !song) return; const s = SONGS[song], e = 30 / s.bpm / 2; // 16분음표
    if (next < ac.currentTime - .3) next = ac.currentTime + .03;
    while (next < ac.currentTime + .12) {
      const ch = s.chords.split(' '), bar = (step >> 4) % ch.length, c = CH[ch[bar]], q = step & 15;
      if (!(q & 1)) { const i = bar * 8 + (q >> 1), n = s.lead[i % s.lead.length]; if (n != '-' && n != '.') { let l = 1; while (s.lead[i + l] == '-') l++; tone(hz(n), next, e * 2 * l * .92, .13, .25); }
        if (s.drum || q % 4 == 0) tone(hz(c[0] + (q % 8 == 6 ? 3 : 2)), next, e * (s.drum ? 1.6 : 3.6), .3, 0); }
      tone(hz(c[[0, 1, 2, 1][q & 3]] + (q & 4 ? 5 : 4)), next, e * .8, .035, .125);
      const d = s.drum[q]; if (d == 'k') { tone(150, next, .09, .35, 0, 45); } else if (d == 's') hiss(next, .11, .13, .8); else if (d == 'h') hiss(next, .03, .06, 2.5);
      next += e; step++;
    }
  }
  const FX = {
    swing: t => hiss(t, .16, .22, .5), big: t => { hiss(t, .35, .4, .3); tone(110, t, .3, .4, 0, 30); }, bow: t => { tone(900, t, .07, .12, .125, 300); hiss(t, .05, .08, 3); }, charge: t => { tone(660, t, .06, .12, .5); tone(990, t + .06, .1, .12, .5); },
    hit: t => { hiss(t, .1, .3, .7); tone(240, t, .08, .18, .5, 80); }, hurt: t => tone(420, t, .22, .22, .25, 90), guard: t => { tone(1400, t, .05, .16, .125); tone(2100, t + .02, .12, .1, .125); }, jump: t => tone(220, t, .13, .12, .5, 520),
    die: t => { tone(500, t, .25, .16, .5, 60); hiss(t, .25, .2, .5); }, item: t => { tone(780, t, .06, .13, .5); tone(1170, t + .06, .12, .13, .5); }, coin: t => { tone(988, t, .05, .12, .5); tone(1319, t + .05, .16, .12, .5); }, fire: t => { hiss(t, .3, .2, .35); tone(180, t, .25, .12, .25, 90); },
    special: t => { for (let i = 0; i < 6; i++) tone(330 * 2 ** (i / 4), t + i * .04, .08, .13, .25); }, alert: t => { tone(700, t, .1, .15, .25); tone(700, t + .15, .1, .15, .25); }, go: t => { tone(660, t, .08, .13, .5); tone(880, t + .1, .14, .13, .5); },
    roar: t => { tone(150, t, .9, .4, .25, 50); hiss(t, 1, .4, .18); tone(97, t, 1, .3, .5, 38); }, start: t => { ['D5', 'F5', 'A5', 'D6'].forEach((n, i) => tone(hz(n), t + i * .08, .14, .15, .25)); }, swap: t => { tone(520, t, .05, .12, .5); tone(780, t + .05, .07, .12, .5); }, roll: t => tone(300, t, .15, .1, .125, 160)
  };
  return { init, tick, play(n) { if (ac && ac.state == 'running' && !muted) FX[n](ac.currentTime); }, music(n) { if (song != n) { song = n; step = 0; if (ac) next = ac.currentTime + .05; } }, toggle() { muted = !muted; if (out) out.gain.value = muted ? 0 : .5; try { localStorage.setItem('tower-mute', muted ? '1' : '0'); } catch (e) { } return muted; }, get muted() { return muted; }, suspend() { if (ac) ac.suspend(); }, resume() { if (ac) ac.resume().catch(() => { }); } };
})();
