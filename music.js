/* Quiz de Natal: música e efeitos, tocados ao vivo pelo browser (sem ficheiros de som).
   Todas as melodias são tradicionais ou estão em domínio público. */
window.MUSICA = (() => {
  "use strict";
  const LS = "quizNatal.som";
  const LEVELS = { alto: 1, baixo: .4, mudo: 0 };
  let level = localStorage.getItem(LS) || "alto";
  if (!(level in LEVELS)) level = "alto";
  let A = null, master, wet, noiseBuf, cur = null, want = null, timer = null, listeners = [];

  function boot(ctx) {
    A = ctx;
    const comp = A.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
    master = A.createGain(); master.gain.value = LEVELS[level];
    master.connect(comp); comp.connect(A.destination);
    noiseBuf = A.createBuffer(1, A.sampleRate, A.sampleRate);
    const n = noiseBuf.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    const ir = A.createBuffer(2, A.sampleRate * 1.6, A.sampleRate); // eco de sala
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
    wet = A.createConvolver(); wet.buffer = ir;
    const wg = A.createGain(); wg.gain.value = .22; wet.connect(wg); wg.connect(master);
  }
  function ctxOn() {
    if (!A) { const K = window.AudioContext || window.webkitAudioContext; if (!K) return false; boot(new K()); }
    if (A.state === "suspended" && A.resume) A.resume().then(() => want && start(want.name, want.opt)).catch(() => {});
    return A.state === "running";
  }

  // ---------- instrumentos ----------
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  function env(out, t, a, d, v, hold = 0) {
    const g = A.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a);
    if (hold) g.gain.setValueAtTime(v, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + d); g.connect(out); return g;
  }
  function osc(type, f, t, end, to, det = 0) { const o = A.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(to); o.start(t); o.stop(end); return o; }
  const lp = (f, to, type = "lowpass") => { const b = A.createBiquadFilter(); b.type = type; b.frequency.value = f; b.connect(to); return b; };
  const INS = {
    sino(o, m, t, d, v) { const f = hz(m), g = env(o, t, .003, 1.1, v), h = env(o, t, .002, .25, v * .35), k = env(o, t, .001, .06, v * .25); g.connect(wet); osc("sine", f, t, t + 1.2, g); osc("sine", f * 4, t, t + .3, h); osc("sine", f * 6.27, t, t + .1, k); },
    celesta(o, m, t, d, v) { const f = hz(m), g = env(o, t, .003, .5, v), h = env(o, t, .002, .18, v * .5); g.connect(wet); osc("triangle", f, t, t + .55, g); osc("sine", f * 3, t, t + .2, h); },
    pizz(o, m, t, d, v) { const f = hz(m), g = env(o, t, .004, .22, v); g.connect(wet); osc("triangle", f, t, t + .3, g); osc("sawtooth", f, t, t + .12, lp(1200, env(o, t, .003, .08, v * .4))); },
    acordeao(o, m, t, d, v) { const f = hz(m), h = Math.max(.03, d * .82), g = env(o, t, .025, .07, v * .5, h), b = lp(2600, g); osc("sawtooth", f, t, t + h + .15, b, -9); osc("sawtooth", f, t, t + h + .15, b, 9); osc("square", f * 2, t, t + h + .15, lp(1800, env(o, t, .03, .06, v * .13, h))); },
    baixo(o, m, t, d, v) { const f = hz(m), g = env(o, t, .006, Math.min(.5, d), v); osc("triangle", f, t, t + .6, g); osc("sine", f, t, t + .6, g); },
    cama(o, m, t, d, v) { const g = env(o, t, .35, .6, v, Math.max(.1, d - .4)), b = lp(900, g), f = hz(m), e = t + d + 1.2; osc("sawtooth", f, t, e, b, -6); osc("sawtooth", f, t, e, b, 6); },
    trombone(o, m, t, d, v) { const g = env(o, t, .05, .15, v, d), b = lp(1100, g), w = osc("sawtooth", hz(m), t, t + d + .3, b); w.frequency.linearRampToValueAtTime(hz(m - .7), t + d + .1); }
  };
  function noise(o, t, d, v, f, type = "highpass") { const s = A.createBufferSource(); s.buffer = noiseBuf; s.connect(lp(f, env(o, t, .002, d, v), type)); s.start(t, Math.random() * .5); s.stop(t + d + .05); }
  const PER = {
    bombo(o, t, v = .5) { const g = env(o, t, .002, .16, v), k = osc("sine", 130, t, t + .2, g); k.frequency.exponentialRampToValueAtTime(45, t + .12); },
    tarola(o, t, v = .16) { noise(o, t, .13, v, 1500); osc("triangle", 190, t, t + .1, env(o, t, .002, .08, v)); },
    prato(o, t, v = .05) { noise(o, t, .05, v, 7500); },
    guizos(o, t, v = .05) { noise(o, t, .09, v, 6200); noise(o, t + .035, .07, v * .6, 8000); },
    timbale(o, t, v = .5) { const g = env(o, t, .003, .5, v), k = osc("sine", 98, t, t + .6, g); k.frequency.exponentialRampToValueAtTime(70, t + .4); noise(o, t, .05, v * .15, 400, "lowpass"); },
    aro(o, t, v = .07) { osc("square", 1700, t, t + .04, env(o, t, .001, .03, v)); }
  };

  // ---------- pautas ----------
  // "E5:2" = nota Mi da 5.ª oitava com 2 tempos; "R" = pausa; acordes: um por compasso (ou dois, com vírgula)
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return 12 * (+m[3] + 1) + N[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0); };
  function mel(txt) { let b = 0; const out = []; for (const x of txt.replace(/\|/g, " ").trim().split(/\s+/)) { const [n, d] = x.split(":"), len = d ? +d : 1; if (n !== "R") out.push([b, midi(n), len]); b += len; } return { notes: out, len: b }; }
  function chord(c) { const m = /^([A-G])([#b]?)(m?)(7?)$/.exec(c); const r = N[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0); return { r, t: [0, m[3] ? 3 : 4, 7].concat(m[4] ? [10] : []) }; }
  const JB = "E5 E5 E5:2 | E5 E5 E5:2 | E5 G5 C5:1.5 D5:.5 | E5:4 | F5 F5 F5:1.5 F5:.5 | F5 E5 E5 E5:.5 E5:.5 | E5 D5 D5 E5 | D5:2 G5:2 | E5 E5 E5:2 | E5 E5 E5:2 | E5 G5 C5:1.5 D5:.5 | E5:4 | F5 F5 F5:1.5 F5:.5 | F5 E5 E5 E5:.5 E5:.5 | G5 G5 F5 D5 | C5:4";
  const JV = "G4 E5 D5 C5 | G4:3 G4:.5 G4:.5 | G4 E5 D5 C5 | A4:4 | A4 F5 E5 D5 | B4:4 | G5 G5 F5 D5 | E5:4 | G4 E5 D5 C5 | G4:4 | G4 E5 D5 C5 | A4:3 A4 | A4 F5 E5 D5 | G5 G5 G5 G5 | A5 G5 F5 D5 | C5:2 G5:2";
  const SONGS = {
    jingle: { b: 4, m: JV + "|" + JB, c: "C C C F F G7 G7 C C C C F F G7 G7 C C C C C F C D7 G7 C C C C F C G7 C" },
    refrao: { b: 4, m: JB, c: "C C C C F C D7 G7 C C C C F C G7 C" },
    deck: { b: 4, m: "G5:1.5 F5:.5 E5 D5 | C5 D5 E5 C5 | D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 | C5 B4 C5:2 | G5:1.5 F5:.5 E5 D5 | C5 D5 E5 C5 | D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 | C5 B4 C5:2 | D5:1.5 E5:.5 F5 D5 | E5:1.5 F5:.5 G5 D5 | E5:.5 F#5:.5 G5 A5:.5 B5:.5 C6 | B5 A5 G5:2 | G5:1.5 F5:.5 E5 D5 | C5 D5 E5 C5 | A5:.5 A5:.5 A5:.5 A5:.5 G5:1.5 F5:.5 | E5 D5 C5:2", c: "C C G7,C G7,C C C G7,C G7,C G7 C,G C,D7 D7,G C C F,C G7,C" },
    wish: { b: 3, m: "R:2 D5 | G5 G5:.5 A5:.5 G5:.5 F#5:.5 | E5 E5 E5 | A5 A5:.5 B5:.5 A5:.5 G5:.5 | F#5 D5 D5 | B5 B5:.5 C6:.5 B5:.5 A5:.5 | G5 E5 D5:.5 D5:.5 | E5 A5 F#5 | G5:2 D5 | G5 G5 G5 | F#5:2 F#5 | G5 F#5 E5 | D5:2 A5 | B5 A5 G5 | D6 D5 D5:.5 D5:.5 | E5 A5 F#5 | G5:3", c: "G G C A7 D B7 Em D7 G G D A7 D G D D7 G" },
    noite: { b: 3, m: "G4:1.5 A4:.5 G4 | E4:3 | G4:1.5 A4:.5 G4 | E4:3 | D5:2 D5 | B4:3 | C5:2 C5 | G4:3 | A4:2 A4 | C5:1.5 B4:.5 A4 | G4:1.5 A4:.5 G4 | E4:3 | A4:2 A4 | C5:1.5 B4:.5 A4 | G4:1.5 A4:.5 G4 | E4:3 | D5:2 D5 | F5:1.5 D5:.5 B4 | C5:3 | E5:3 | C5 G4 E4 | G4:1.5 F4:.5 D4 | C4:3 | R:3", c: "C C C C G7 G7 C C F F C C F F C C G7 G7 C C C G7 C C" },
    sinos: { b: 3, m: "Bb5 A5:.5 Bb5:.5 G5 | ".repeat(8) + "D6 C6:.5 D6:.5 Bb5 | D6 C6:.5 D6:.5 Bb5 | ".repeat(2) + "Bb5 A5:.5 Bb5:.5 G5 | ".repeat(2) + "D5:.5 E5:.5 F#5:.5 G5:.5 A5:.5 Bb5:.5 | C6:.5 Bb5:.5 A5 F#5 |", c: "Gm F Eb D Gm F Eb D Gm F Eb D Gm Eb D7 D7" },
    fada: { b: 2, m: "R:.5 G5:.25 E5:.25 G5:.5 F#5:.5 | D#5:.5 E5:.5 D5:.25 D5:.25 D5:.5 | C#5:.25 C#5:.25 C#5:.5 C5:.25 C5:.25 C5:.5 | B4:.25 E5:.25 C5:.25 E5:.25 B4:1 | R:.5 G5:.25 E5:.25 G5:.5 F#5:.5 | C6:.5 B5:.5 G5:.25 G5:.25 G5:.5 | F#5:.25 F#5:.25 F#5:.5 F5:.25 F5:.25 F5:.5 | E5:.25 G5:.25 F#5:.25 D#5:.25 E5:1", c: "Em Em A7,Am Em Em Em B7 Em" },
    rei: { b: 4, m: "B3:.5 C#4:.5 D4:.5 E4:.5 F#4:.5 D4:.5 F#4 | F4:.5 C#4:.5 F4 E4:.5 C4:.5 E4 | B3:.5 C#4:.5 D4:.5 E4:.5 F#4:.5 D4:.5 F#4:.5 B4:.5 | A4:.5 F#4:.5 D4:.5 F#4:.5 A4:2 | F#4:.5 G#4:.5 A#4:.5 B4:.5 C#5:.5 A#4:.5 C#5 | D5:.5 A#4:.5 D5 C#5:.5 A#4:.5 C#5 | F#4:.5 G#4:.5 A#4:.5 B4:.5 C#5:.5 A#4:.5 C#5 | D5:.5 A#4:.5 D5 C#5:2", c: "Bm Bm Bm D F# F# F# F#" }
  };
  const parsed = {};
  function song(id) { return parsed[id] || (parsed[id] = (() => { const s = SONGS[id], m = mel(s.m); return { b: s.b, len: m.len, notes: m.notes, bars: s.c.split(" ").map(x => x.split(",").map(chord)) }; })()); }

  // ---------- momentos do jogo ----------
  // each(o, k, t, spb, info): toca tudo o que cai no meio tempo k; stage sobe com a tensão
  const TR = {
    espera: { songs: ["jingle", "noite"], bpm: 100, vol: .5, style: "elevador", label: "Espera: Jingle Bells de elevador" },
    regras: { songs: ["deck"], bpm: 116, vol: .5, style: "pizz", label: "Explicação: Deck the Halls" },
    ronda: { songs: ["deck"], bpm: 138, vol: .62, style: "bailarico", label: "Nova ronda: Deck the Halls de bailarico" },
    tensao: { songs: ["sinos"], bpm: 152, vol: .5, style: "tensao", label: "Pergunta: Carol of the Bells" },
    manha: { songs: ["fada"], bpm: 60, vol: .55, style: "manha", label: "Mentiras e votações: Fada do Açúcar" },
    resposta: { songs: ["noite"], bpm: 92, vol: .34, style: "elevador", label: "Resposta: Noite Feliz" },
    podio0: { songs: ["refrao"], bpm: 144, vol: .5, style: "bailarico", label: "Pódio: Jingle Bells de bailarico" },
    podio1: { songs: ["wish"], bpm: 168, vol: .5, style: "bailarico", label: "Pódio: We Wish You a Merry Christmas" },
    corrida: { songs: ["rei"], bpm: 108, vol: .6, style: "corrida", label: "Mímica: Na Gruta do Rei da Montanha, a acelerar" },
    festa: { songs: ["wish", "refrao", "deck"], bpm: 160, vol: .75, style: "bailarico", label: "Vencedor: bailarico completo" }
  };
  function begin(name, opt) {
    const T = TR[name], g = A.createGain();
    g.gain.setValueAtTime(0.0001, A.currentTime); g.gain.linearRampToValueAtTime(T.vol, A.currentTime + (opt.fade ?? .5)); g.connect(master);
    cur = { name, T, g, si: 0, step: 0, next: A.currentTime + .08 + (opt.delay || 0), t0: A.currentTime + (opt.delay || 0), opt, stage: 0 };
  }
  function start(name, opt = {}) {
    stopCur(.35); begin(name, opt);
    if (!timer && !A.startRendering) timer = setInterval(pump, 40);
    pump();
  }
  function stopCur(f) { if (!cur) return; const g = cur.g; cur = null; const t = A.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, f / 3); setTimeout(() => g.disconnect(), 1800); }
  function bpm(c) {
    const e = c.next - c.t0;
    if (c.T.style === "corrida") return c.T.bpm + Math.min(1, e / (c.opt.dur || 30)) * 112;
    if (c.T.style === "tensao") return c.T.bpm * [1, 1.06, 1.28][c.stage];
    return c.T.bpm;
  }
  function pump(until) {
    if (!cur || !A) return;
    const c = cur, lim = until || A.currentTime + (document.hidden ? 1.4 : .18);
    if (!until && c.next < A.currentTime - .3) c.next = A.currentTime + .05; // o separador esteve parado: segue daqui
    while (c.next < lim) {
      const spb = 60 / bpm(c), S = song(c.T.songs[c.si]);
      stepAt(c, S, c.step / 4, c.next, spb);
      c.step++; c.next += spb / 4;
      if (c.step / 4 >= S.len) { c.step = 0; c.si = (c.si + 1) % c.T.songs.length; }
    }
  }
  function stepAt(c, S, b, t, spb) {
    const o = c.g, st = c.T.style, bar = Math.floor(b / S.b), inBar = b - bar * S.b, bc = S.bars[bar % S.bars.length], ch = bc[Math.min(bc.length - 1, Math.floor(inBar / S.b * bc.length))];
    const on = Number.isInteger(b), half = Number.isInteger(b * 2), n = S.notes.filter(x => x[0] === b), root = 36 + ch.r + (ch.r > 7 ? -12 : 0), tri = ch.t.map(x => 60 + ((ch.r + x) % 12));
    const beat = Math.round(inBar);
    if (st === "elevador") {
      for (const [, m, d] of n) INS.sino(o, m + 12, t, d * spb, .24);
      if (inBar === 0) { for (const m of tri) INS.cama(o, m, t, S.b * spb, .035); INS.baixo(o, root + 12, t, spb * 1.4, .28); }
      if (inBar === (S.b === 3 ? 2 : 2.5)) INS.baixo(o, root + 19, t, spb, .2);
      if (S.b === 4 && [0, 1.5, 3].includes(inBar)) PER.aro(o, t, .035);
      if (half) PER.guizos(o, t, on ? .022 : .01);
    } else if (st === "pizz") {
      for (const [, m, d] of n) INS.pizz(o, m, t, d * spb, .34);
      if (on) { if (beat % 2 === 0) INS.pizz(o, (beat ? root + 7 : root) + 12, t, spb, .36); else for (const m of tri) INS.pizz(o, m, t, spb, .1); PER.guizos(o, t, .025); }
    } else if (st === "bailarico") {
      for (const [, m, d] of n) { INS.acordeao(o, m, t, d * spb, .26); INS.sino(o, m + 12, t, d * spb, .07); }
      if (on) {
        const strong = S.b === 3 ? beat === 0 : beat % 2 === 0;
        if (strong) { INS.baixo(o, (beat ? root + 7 : root) + 12, t, spb * .8, .42); PER.bombo(o, t, .42); }
        else { for (const m of tri) INS.acordeao(o, m, t, spb * .32, .09); PER.tarola(o, t, .1); }
      }
      if (half) PER.guizos(o, t, on ? .04 : .022);
    } else if (st === "tensao") {
      const s = c.stage;
      for (const [, m, d] of n) { INS.celesta(o, m, t, d * spb, .2); if (s) INS.pizz(o, m - 12, t, d * spb, .16); if (s === 2) INS.sino(o, m + 12, t, d * spb, .1); }
      if (inBar === 0) { INS.baixo(o, root + 12, t, spb * 2.4, .3); if (s) PER.timbale(o, t, .32); for (const m of tri) INS.cama(o, m, t, S.b * spb, s ? .03 : .018); }
      if (s && on && beat) INS.baixo(o, root + 12, t, spb * .4, .2);
      if (s === 2 && on) { PER.bombo(o, t, .4); PER.aro(o, t, .08); }
      else if (on && beat === 0) PER.aro(o, t, .04);
    } else if (st === "manha") {
      for (const [, m, d] of n) INS.celesta(o, m + 12, t, d * spb, .3);
      if (half) { const k = Math.round(inBar * 2); if (k % 2 === 0) INS.pizz(o, root + 12, t, spb * .4, .34); else for (const m of tri) INS.pizz(o, m, t, spb * .3, .1); }
    } else if (st === "corrida") {
      const p = Math.min(1, (t - c.t0) / (c.opt.dur || 30));
      for (const [, m, d] of n) { INS.pizz(o, m, t, d * spb, .42); if (p > .35) INS.pizz(o, m + 12, t, d * spb, .25); if (p > .65) INS.acordeao(o, m + 12, t, d * spb * .7, .12); }
      if (on) { INS.baixo(o, (beat % 2 ? root + 7 : root) + 12, t, spb * .5, .34); if (p > .35 && beat % 2) PER.tarola(o, t, .06 + p * .06); if (p > .65) PER.bombo(o, t, .4); }
      if (half && p > .5) PER.prato(o, t, .04);
    }
  }

  // ---------- efeitos ----------
  const FX = {
    tcharam(o, t) { [60, 64, 67, 72].forEach(m => INS.acordeao(o, m, t, .1, .2)); [60, 64, 67, 72, 76].forEach(m => { INS.acordeao(o, m, t + .2, .55, .15); INS.sino(o, m + 12, t + .2, 1, .11); }); PER.tarola(o, t, .2); PER.bombo(o, t + .2, .6); noise(o, t + .2, .7, .1, 6000); },
    entrou(o, t) { [79, 84].forEach((m, i) => INS.sino(o, m, t + i * .09, .5, .4)); PER.guizos(o, t, .1); PER.guizos(o, t + .14, .1); },
    respondeu(o, t) { INS.celesta(o, 84, t, .2, .55); },
    ajuda(o, t) { [72, 76, 79, 84].forEach((m, i) => INS.celesta(o, m, t + i * .06, .3, .3)); },
    tique(o, t) { PER.aro(o, t, .4); PER.timbale(o, t, .7); },
    fim(o, t) { INS.acordeao(o, 45, t, .5, .5); INS.acordeao(o, 46, t, .5, .5); },
    vergonha(o, t) { [58, 57, 56, 55].forEach((m, i) => INS.trombone(o, m, t + i * .34, i === 3 ? .95 : .24, .3)); },
    tambores(o, t) { for (let x = .3, g = .24; x < 5.9; x += g, g = Math.max(.05, g * .94)) { PER.timbale(o, t + x, .22 + x * .06); PER.tarola(o, t + x, .02 + x * .02); } [60, 64, 67, 72, 67, 72].forEach((m, i) => { for (const y of [0, 4, 7]) INS.acordeao(o, m + y, t + 6.05 + i * .13, i > 4 ? .8 : .1, .2); }); noise(o, t + 6.05, 1.2, .16, 5000); PER.bombo(o, t + 6.05, .8); },
    suspense(o, t) { for (let x = 0; x < 2.4; x += .055) PER.tarola(o, t + x, .02 + x * .04); FX.tcharam(o, t + 2.5); }
  };
  let fxBus = null;
  function fx(name, delay = 0) { if (!ctxOn()) return; const g = A.createGain(); g.gain.value = .8; g.connect(master); fxBus = g; FX[name](g, A.currentTime + .02 + delay); }
  function cutFx() { if (fxBus && A) { fxBus.gain.setTargetAtTime(0, A.currentTime, .03); fxBus = null; } }

  function play(name, opt = {}) {
    if (!name) { want = null; if (A) stopCur(.35); return; }
    if (cur && cur.name === name && !opt.again) { want = { name, opt }; return; }
    want = { name, opt };
    if (ctxOn()) start(name, opt);
  }
  function setLevel(l) { level = l; localStorage.setItem(LS, l); if (master) master.gain.setTargetAtTime(LEVELS[l], A.currentTime, .05); listeners.forEach(f => f(l)); }
  const cycle = () => setLevel({ alto: "baixo", baixo: "mudo", mudo: "alto" }[level]);
  // os browsers só deixam tocar depois de um clique ou de uma tecla
  for (const e of ["pointerdown", "keydown"]) document.addEventListener(e, () => ctxOn(), true);

  // gravação sem ouvir, só para testes
  async function render(name, secs, stage = 0) {
    const keep = [A, master, wet, noiseBuf, cur, want], O = new OfflineAudioContext(2, 44100 * secs, 44100);
    boot(O); master.gain.value = 1;
    if (FX[name]) { const g = A.createGain(); g.gain.value = .8; g.connect(master); FX[name](g, .02); } else { cur = null; begin(name, { fade: .05 }); cur.stage = stage; pump(secs); }
    const buf = await O.startRendering(); [A, master, wet, noiseBuf, cur, want] = keep; return buf;
  }
  return { play, fx, cutFx, cycle, setLevel, stage: s => { if (cur) cur.stage = s; }, get level() { return level; }, get now() { return cur && cur.name; }, onLevel: f => listeners.push(f), tracks: TR, songs: SONGS, song, render, effects: Object.keys(FX) };
})();
