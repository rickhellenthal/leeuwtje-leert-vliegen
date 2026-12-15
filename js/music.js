// Muziek: vier liedjes, live gemaakt met Web Audio (geen geluidsbestanden nodig).
//  - titel: het thema van Leeuwtje, warm en hoopvol (ook tijdens de intro)
//  - werkplaats: vrolijk en knus, kalimba, marimba, bongo's en een fluitje
//  - markt: geheimzinnig in de grot, pizzicato-bas, druppels en een sluipend melodietje
//  - vlucht: één liedje met vier lagen die erbij komen naarmate Leeuwtje harder gaat
//    (0 = zweven, 1 = vaart, 2 = snel, 3 = raketsnel), zoals in Learn to Fly
// main.js roept elke frame KH.music.update({ track, level, paused }) aan; de rest gaat vanzelf.
// M = muziek aan/uit (wordt onthouden).
(function () {
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const freq = (n, tr = 0) => {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(n);
    const midi = (+m[3] + 1) * 12 + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + tr;
    return 440 * 2 ** ((midi - 69) / 12);
  };

  // Patroon: maten gescheiden door '|', elke maat een rij stapjes. '.' = stil, '-' = vorige noot aanhouden,
  // 'x'/'X' = slag (zacht/hard), 'C4+E4' = akkoord, '_' = een hele maat stil.
  function pat(src) {
    return src.split('|').map((b) => {
      b = b.trim();
      if (b === '_' || b === '') return [];
      const tk = b.split(/\s+/), n = tk.length, out = [];
      tk.forEach((t, i) => {
        if (t === '.' || t === '-') return;
        let len = 1;
        while (tk[i + len] === '-') len++;
        out.push({ p: i / n, d: len / n, t });
      });
      return out;
    });
  }
  const rep = (s, n) => Array(n).fill(s).join(' | ');

  let ctx = null, master, filter, revIn, echoIn, echo, noise, out;
  let muted = localStorage.getItem('kh-muted') === '1';
  const VOLUME = 0.55;

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) build(new AC());
  }
  // alle vaste onderdelen (galm, echo, ruis) op een audiocontext bouwen
  function build(ac) {
    ctx = ac;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    comp.connect(ctx.destination);
    out = comp; // hier komen ook de geluidseffecten (js/sfx.js) binnen, langs het pauzefilter heen
    filter = ctx.createBiquadFilter(); // gaat dicht in de pauze
    filter.type = 'lowpass'; filter.frequency.value = 18000;
    filter.connect(comp);
    master = ctx.createGain();
    master.gain.value = muted ? 0 : VOLUME;
    master.connect(filter);
    // nagalm: zelfgemaakte galm van ruis die uitsterft
    const rev = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 2.4);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.5;
    }
    rev.buffer = ir;
    revIn = ctx.createGain(); revIn.gain.value = 0.5;
    revIn.connect(rev); rev.connect(master);
    // echo (in de grot)
    echo = ctx.createDelay(2);
    const fb = ctx.createGain(); fb.gain.value = 0.38;
    const ef = ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 2200;
    echoIn = ctx.createGain();
    echoIn.connect(echo); echo.connect(ef); ef.connect(fb); fb.connect(echo); ef.connect(master);
    // ruis voor slagwerk
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }

  // ---------- instrumenten ----------
  const osc = (type, f, t, end) => {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f, t);
    o.start(t); o.stop(end);
    return o;
  };
  const amp = (out) => { const g = ctx.createGain(); g.gain.value = 0; g.connect(out); return g; };
  // klap: snel aan, dan exponentieel weg
  const hit = (g, t, peak, decay) => {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  };
  // aanhouden: aanzwellen, vasthouden, loslaten
  const hold = (g, t, peak, a, dur, r) => {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + Math.max(a, dur));
    g.gain.linearRampToValueAtTime(0, t + Math.max(a, dur) + r);
  };
  const noiseSrc = (t, end) => {
    const s = ctx.createBufferSource();
    s.buffer = noise; s.start(t, Math.random() * 1.5); s.stop(end);
    return s;
  };
  const filt = (type, f, q = 1) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };

  const INST = {
    kalimba(t, f, d, v, out) {
      const g = amp(out); hit(g, t, 0.42 * v, 1.3);
      osc('sine', f, t, t + 1.4).connect(g);
      const g2 = amp(out); hit(g2, t, 0.1 * v, 0.12);
      osc('sine', f * 5.4, t, t + 0.2).connect(g2);
    },
    marimba(t, f, d, v, out) {
      const g = amp(out); hit(g, t, 0.35 * v, 0.55);
      osc('sine', f, t, t + 0.6).connect(g);
      const g2 = amp(out); hit(g2, t, 0.12 * v, 0.07);
      osc('sine', f * 4, t, t + 0.1).connect(g2);
    },
    bass(t, f, d, v, out) {
      const g = amp(out); hold(g, t, 0.45 * v, 0.01, d * 0.85, 0.08);
      osc('triangle', f, t, t + d + 0.2).connect(g);
      osc('sine', f, t, t + d + 0.2).connect(g);
    },
    flute(t, f, d, v, out) {
      const g = amp(out); hold(g, t, 0.16 * v, 0.07, d * 0.92, 0.15);
      const o = osc('sine', f, t, t + d + 0.3);
      const lfo = osc('sine', 5.2, t, t + d + 0.3), lg = ctx.createGain();
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.008, t + 0.35);
      lfo.connect(lg); lg.connect(o.frequency);
      o.connect(g);
      const g2 = amp(out); hold(g2, t, 0.035 * v, 0.07, d * 0.92, 0.15);
      osc('triangle', f * 2, t, t + d + 0.3).connect(g2);
    },
    pizz(t, f, d, v, out) {
      const env = amp(out); hit(env, t, 0.4 * v, 0.32);
      const f2 = filt('lowpass', 1400); f2.connect(env);
      osc('triangle', f, t, t + 0.4).connect(f2);
      osc('sawtooth', f, t, t + 0.4).connect(f2);
    },
    pluck(t, f, d, v, out) {
      const lp = filt('lowpass', 400, 3);
      lp.frequency.setValueAtTime(4500, t); lp.frequency.exponentialRampToValueAtTime(500, t + 0.18);
      const g = amp(out); hit(g, t, 0.22 * v, 0.28);
      lp.connect(g);
      osc('sawtooth', f, t, t + 0.3).connect(lp);
      osc('square', f * 1.003, t, t + 0.3).connect(lp);
    },
    synthBass(t, f, d, v, out) {
      const lp = filt('lowpass', 300, 4);
      lp.frequency.setValueAtTime(1400, t); lp.frequency.exponentialRampToValueAtTime(260, t + 0.12);
      const g = amp(out); hold(g, t, 0.38 * v, 0.005, d * 0.7, 0.04);
      lp.connect(g);
      osc('sawtooth', f, t, t + d + 0.1).connect(lp);
      osc('square', f / 2, t, t + d + 0.1).connect(lp);
    },
    subBass(t, f, d, v, out) {
      const g = amp(out); hold(g, t, 0.45 * v, 0.15, d * 0.9, 0.3);
      osc('sine', f, t, t + d + 0.4).connect(g);
      const g2 = amp(out); hold(g2, t, 0.12 * v, 0.15, d * 0.9, 0.3);
      osc('triangle', f * 2, t, t + d + 0.4).connect(g2);
    },
    pad(t, f, d, v, out, opt) {
      const lp = filt('lowpass', (opt && opt.cutoff) || 1300);
      const g = amp(out); hold(g, t, 0.07 * v, (opt && opt.attack) || 0.35, d, 0.7);
      lp.connect(g);
      for (const c of [-8, 8]) { const o = osc((opt && opt.wave) || 'sawtooth', f, t, t + d + 0.9); o.detune.value = c; o.connect(lp); }
    },
    lead(t, f, d, v, out) {
      const lp = filt('lowpass', 2800, 2);
      const g = amp(out); hold(g, t, 0.13 * v, 0.01, d * 0.9, 0.1);
      lp.connect(g);
      const lfo = osc('sine', 5.5, t, t + d + 0.2), lg = ctx.createGain();
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(14, t + 0.3);
      lfo.connect(lg);
      for (const [w, c] of [['square', -5], ['sawtooth', 5]]) {
        const o = osc(w, f, t, t + d + 0.2); o.detune.value = c; lg.connect(o.detune); o.connect(lp);
      }
    },
    bell(t, f, d, v, out) {
      const g = amp(out); hit(g, t, 0.2 * v, 1.6);
      const c = osc('sine', f, t, t + 1.7);
      const m = osc('sine', f * 3.5, t, t + 1.7), mg = ctx.createGain();
      mg.gain.setValueAtTime(f * 2.2, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 0.6);
      m.connect(mg); mg.connect(c.frequency);
      c.connect(g);
    },
    // ---- slagwerk (f wordt genegeerd tenzij het een toonhoogte heeft) ----
    kick(t, f, d, v, out) {
      const g = amp(out); hit(g, t, 0.9 * v, 0.38);
      const o = osc('sine', 150, t, t + 0.4);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      o.connect(g);
    },
    snare(t, f, d, v, out) {
      const g = amp(out); hit(g, t, 0.35 * v, 0.17);
      const bp = filt('bandpass', 1900, 0.8); bp.connect(g);
      noiseSrc(t, t + 0.2).connect(bp);
      const g2 = amp(out); hit(g2, t, 0.25 * v, 0.08);
      osc('triangle', 190, t, t + 0.1).connect(g2);
    },
    hat(t, f, d, v, out) {
      const g = amp(out); hit(g, t, 0.13 * v, 0.045);
      const hp = filt('highpass', 8000); hp.connect(g);
      noiseSrc(t, t + 0.06).connect(hp);
    },
    shaker(t, f, d, v, out) {
      const g = amp(out);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.08 * v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      const hp = filt('bandpass', 6500, 1.2); hp.connect(g);
      noiseSrc(t, t + 0.1).connect(hp);
    },
    clap(t, f, d, v, out) { // drie snelle tikjes ruis = handklap
      const bp = filt('bandpass', 1300, 1.2);
      const g = amp(out); bp.connect(g);
      g.gain.setValueAtTime(0, t);
      for (const k of [0, 0.011, 0.022]) { g.gain.setValueAtTime(0.32 * v, t + k); g.gain.exponentialRampToValueAtTime(0.03 * v, t + k + 0.01); }
      g.gain.setValueAtTime(0.3 * v, t + 0.033); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      noiseSrc(t, t + 0.22).connect(bp);
    },
    ohat(t, f, d, v, out) {
      const g = amp(out); hit(g, t, 0.1 * v, 0.28);
      const hp = filt('highpass', 7000); hp.connect(g);
      noiseSrc(t, t + 0.3).connect(hp);
    },
    crash(t, f, d, v, out) {
      const g = amp(out); hit(g, t, 0.16 * v, 1.6);
      const hp = filt('highpass', 5000); hp.connect(g);
      noiseSrc(t, t + 1.7).connect(hp);
    },
    tom(t, f, d, v, out) {
      const g = amp(out); hit(g, t, 0.5 * v, 0.3);
      const o = osc('sine', f, t, t + 0.32); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.25); o.connect(g);
    },
    bongo(t, f, d, v, out) {
      const g = amp(out); hit(g, t, 0.32 * v, 0.16);
      const o = osc('sine', f * 1.3, t, t + 0.18); o.frequency.exponentialRampToValueAtTime(f, t + 0.03); o.connect(g);
    },
    tick(t, f, d, v, out) {
      const g = amp(out); hit(g, t, 0.14 * v, 0.05);
      const bp = filt('bandpass', f, 6); bp.connect(g);
      osc('square', f, t, t + 0.06).connect(bp);
    },
    drip(t, f, d, v, out) {
      const g = amp(out); hit(g, t, 0.16 * v, 0.2);
      const o = osc('sine', f, t, t + 0.22); o.frequency.exponentialRampToValueAtTime(f * 2.1, t + 0.07); o.connect(g);
    },
  };

  // ---------- de liedjes ----------
  // Elk liedje: tempo, aantal maten, echo-tijd (in tellen), volume (gain) en partijen. Een partij: instrument, patroon,
  // volume, galm (rev) en echo, transpose (tr, halve tonen), toonhoogte voor slagwerk (pitch) en
  // lv = volume per snelheidsniveau [0,1,2,3] (alleen voor de vlucht).
  const arp = (chords, shape) => chords.map((c) => shape.map((i) => c[i]).join(' ')).join(' | ');

  const TRACKS = {
    // Titelscherm (en de intro): het thema van Leeuwtje, warm en hoopvol in C-groot. Het wijsje is
    // familie van de vliegmelodie (die staat in a-klein), zodat het spel één herkenbaar deuntje heeft.
    titel: (() => {
      const ch = [
        ['C4', 'E4', 'G4', 'C5'], ['B3', 'D4', 'G4', 'B4'], ['A3', 'C4', 'E4', 'A4'], ['A3', 'C4', 'F4', 'A4'],
        ['C4', 'E4', 'G4', 'C5'], ['B3', 'D4', 'G4', 'B4'], ['A3', 'C4', 'F4', 'A4'], ['B3', 'D4', 'G4', 'B4'],
        ['A3', 'C4', 'E4', 'A4'], ['A3', 'C4', 'F4', 'A4'], ['G3', 'C4', 'E4', 'G4'], ['G3', 'B3', 'D4', 'G4'],
        ['A3', 'C4', 'E4', 'A4'], ['A3', 'C4', 'F4', 'A4'], ['A3', 'D4', 'F4', 'A4'], ['G3', 'B3', 'D4', 'G4'],
      ];
      const roots = ['C2', 'G2', 'A2', 'F2', 'C2', 'G2', 'F2', 'G2', 'A2', 'F2', 'C2', 'G2', 'A2', 'F2', 'D2', 'G2'];
      const fifth = (r) => r.replace(/^([A-G])/, (n) => ({ C: 'G', G: 'D', A: 'E', F: 'C', D: 'A' })[n]).replace(/\d/, (d) => (/^[CD]/.test(r) ? d : +d + 1));
      return {
        bpm: 92, bars: 16, echoBeats: 0.75, gain: 0.8,
        parts: [
          { inst: 'pad', vol: 1, rev: 0.55, opt: { cutoff: 1500, attack: 0.6 }, pat: ch.map((c) => c.slice(0, 3).join('+')).join(' | ') },
          { inst: 'bass', vol: 0.85, rev: 0.15, pat: roots.map((r) => `${r} - - - - - ${fifth(r)} - - - - - ${r} - - -`).join(' | ') },
          { inst: 'kalimba', vol: 0.55, rev: 0.4, echo: 0.15, pat: arp(ch, [0, 1, 2, 1, 3, 2, 1, 2]) },
          { inst: 'flute', vol: 1.1, rev: 0.5, echo: 0.12, pat: [
            'C5 - - - E5 - G5 - - - - - F5 - E5 -', 'D5 - - - - - - - B4 - C5 - D5 - - -',
            'E5 - - - A5 - - - G5 - E5 - C5 - - -', 'D5 - - - - - - - - - - - . . . .',
            'C5 - - - E5 - G5 - - - - - C6 - B5 -', 'A5 - - - G5 - - - D5 - - - G5 - - -',
            'A5 - - - G5 - F5 - E5 - - - D5 - - -', 'D5 - - - - - - - - - - - . . . .',
            'E5 - - - C5 - - - E5 - A5 - - - - -', 'A5 - G5 - F5 - - - C5 - - - - - - -',
            'G5 - - - E5 - - - G5 - C6 - - - - -', 'B5 - A5 - G5 - - - D5 - - - - - - -',
            'C6 - - - B5 - A5 - - - E5 - - - - -', 'F5 - - - A5 - - - C6 - - - A5 - - -',
            'G5 - - - F5 - - - E5 - - - D5 - - -', 'D5 - - - - - - - G5 - - - B4 - - -'].join(' | ') },
          { inst: 'bell', vol: 0.45, rev: 0.6, echo: 0.3, pat: '_ | _ | _ | _ | _ | _ | _ | _ | E6 . . . | _ | G6 . . . | _ | A6 . . . | _ | B5 . . . | D6 . . .' },
          { inst: 'shaker', vol: 0.6, pat: 'x . X . x . X . x . X . x . X .' },
          { inst: 'bongo', vol: 0.7, pitch: 200, rev: 0.2, pat: 'X . . . . . . . . . X . . . . . | X . . . . . . . . . X . . . x .' },
          { inst: 'kick', vol: 0.45, pat: '_ | _ | _ | _ | _ | _ | _ | _ | ' + rep('X . . . . . . . X . . . . . . .', 8) },
        ],
      };
    })(),

    werkplaats: {
      bpm: 100, bars: 16, echoBeats: 0.75,
      parts: [
        { inst: 'bass', vol: 0.9, rev: 0.1, pat: rep([
          'F2 . . F2 C3 . A2 .', 'A2 . . A2 E3 . C3 .', 'Bb2 . . Bb2 F3 . D3 .', 'C3 . . C3 G2 . E2 .',
          'F2 . . F2 C3 . A2 .', 'D3 . . D3 A2 . F2 .', 'Bb2 . F2 . C3 . G2 .', 'F2 . C3 . F2 . . .'].join(' | '), 2) },
        { inst: 'marimba', vol: 0.55, rev: 0.25, pat: [
          '. A4+C5 . A4+C5 . A4+C5 . A4+C5', '. C5+E5 . C5+E5 . C5+E5 . C5+E5', '. Bb4+D5 . Bb4+D5 . Bb4+D5 . Bb4+D5', '. G4+E5 . G4+E5 . G4+E5 . G4+E5',
          '. A4+C5 . A4+C5 . A4+C5 . A4+C5', '. A4+D5 . A4+D5 . A4+D5 . A4+D5', '. Bb4+D5 . Bb4+D5 . G4+C5 . G4+E5', '. A4+C5 . A4+C5 . A4+C5 . .'].join(' | ') },
        { inst: 'kalimba', vol: 1, rev: 0.35, echo: 0.12, pat: [
          'C5 . A4 . C5 . D5 . F5 - - . D5 . C5 .', 'E5 - - . C5 . A4 . C5 - - . . . . .',
          'D5 . Bb4 . D5 . F5 . G5 - - . F5 . D5 .', 'E5 - - . G5 - - . E5 . D5 . C5 - - .',
          'C5 . A4 . C5 . D5 . F5 - - . A5 . G5 .', 'F5 - - . D5 . A4 . D5 . F5 . A5 - - .',
          'G5 . F5 . D5 . F5 . E5 . D5 . C5 . E5 .', 'F5 - - - - - - . . . . . . . . .',
          // tweede keer: wat losser, het fluitje neemt het over
          'C5 . . . F5 . . . A5 . . . G5 . . .', 'E5 . . . C5 . . . A4 . . . . . . .',
          'D5 . . . F5 . . . Bb5 . . . A5 . . .', 'G5 . . . E5 . . . C5 . . . . . . .',
          'C5 . . . F5 . . . A5 . . . C6 . . .', 'A5 . . . F5 . . . D5 . . . . . . .',
          'D5 . F5 . Bb5 . . . C6 . . . G5 . E5 .', 'F5 . C5 . A4 . C5 . F5 - - . . . . .'].join(' | ') },
        { inst: 'flute', vol: 0.9, rev: 0.45, pat: '_ | _ | _ | _ | _ | _ | _ | _ | ' + [
          'A5 - - - - - - - G5 - - - F5 - - -', 'E5 - - - - - - - - - - - . . . .',
          'F5 - - - - - - - D5 - - - F5 - - -', 'G5 - - - - - - - - - - - . . . .',
          'A5 - - - - - - - C6 - - - A5 - - -', 'F5 - - - - - - - - - - - . . . .',
          'D5 - - - F5 - - - E5 - - - G5 - - -', 'F5 - - - - - - - - - - - . . . .'].join(' | ') },
        { inst: 'shaker', vol: 1, pat: 'X . x x X . x x X . x x X . x x' },
        { inst: 'bongo', vol: 0.8, pitch: 330, rev: 0.15, pat: '. . . x . . x . . . . x . x . .' },
        { inst: 'bongo', vol: 0.9, pitch: 220, rev: 0.15, pat: 'X . . . . . . . X . . . . . . . | X . . . . . . . X . . X . . x .' },
      ],
    },

    markt: {
      bpm: 88, bars: 16, echoBeats: 0.75, gain: 1.9,
      parts: [
        { inst: 'pizz', vol: 0.9, rev: 0.25, pat: rep([
          'D2 . F2 . A2 . F2 .', 'D2 . A2 . D3 . C#3 .', 'G2 . Bb2 . D3 . Bb2 .', 'A2 . C#3 . E3 . C#3 .',
          'D2 . F2 . A2 . F2 .', 'Bb1 . D2 . F2 . D2 .', 'Eb2 . G2 . Bb2 . G2 .', 'A1 . C#2 . E2 . G2 .'].join(' | '), 2) },
        { inst: 'pad', vol: 0.8, rev: 0.6, opt: { cutoff: 700, attack: 0.8, wave: 'triangle' }, pat: rep([
          'D3+F3+A3', 'D3+F3+A3', 'D3+G3+Bb3', 'C#3+E3+A3', 'D3+F3+A3', 'D3+F3+Bb3', 'Eb3+G3+Bb3', 'C#3+E3+G3'].join(' | '), 2) },
        { inst: 'pizz', vol: 0.75, rev: 0.4, echo: 0.3, tr: 12, pat: [
          'D4 . . F4 . . A4 . G#4 . A4 . . . . .', '. . . D5 . C#5 . D5 . . A4 . . . . .',
          'Bb4 . . A4 . . G4 . F4 . G4 . . . . .', 'E4 . . . C#4 . E4 . A4 - - . . . . .',
          'D4 . . F4 . . A4 . D5 . F5 . . . . .', 'F5 . E5 . D5 . . . Bb4 . . . . . . .',
          'G4 . Bb4 . Eb5 . . . D5 . Bb4 . G4 . . .', 'C#5 . . . E5 . . . A4 . G4 . E4 . C#4 .'].join(' | ') + ' | _ | _ | _ | _ | _ | _ | _ | _' },
        // tweede keer: hetzelfde wijsje op een speeldoos-belletje
        { inst: 'bell', vol: 0.6, rev: 0.5, echo: 0.35, pat: '_ | _ | _ | _ | _ | _ | _ | _ | ' + [
          'D5 . . F5 . . A5 . G#5 . A5 . . . . .', '. . . D6 . C#6 . D6 . . A5 . . . . .',
          'Bb5 . . A5 . . G5 . F5 . G5 . . . . .', 'E5 . . . C#5 . E5 . A5 - - . . . . .',
          'D5 . . F5 . . A5 . D6 . F6 . . . . .', 'F6 . E6 . D6 . . . Bb5 . . . . . . .',
          'G5 . Bb5 . Eb6 . . . D6 . Bb5 . G5 . . .', 'C#6 . . . E6 . . . A5 . G5 . E5 . C#5 .'].join(' | ') },
        { inst: 'drip', vol: 0.9, rev: 0.5, echo: 0.6, pat: '. . . . . . . . . . . A5 . . . . | _ | . . . . . . D6 . . . . . . . . . | _ | . . . . . . . . . . . . . F5 . . | _ | _ | . . . A5 . . . . . . . . . . . .' },
        { inst: 'tick', vol: 1, pitch: 1800, rev: 0.2, pat: 'X . . . x . . . X . . . x . . .' },
        { inst: 'tick', vol: 0.8, pitch: 1200, rev: 0.2, pat: '. . x . . . x . . . x . . . x x' },
        { inst: 'tom', vol: 0.5, pitch: 90, rev: 0.4, pat: 'x . . . . . . . . . . . . . . . | x . . . . . . . . . . . x . . .' },
      ],
    },

    vlucht: (() => {
      const ch = [
        ['A3', 'C4', 'E4', 'A4'], ['F3', 'A3', 'C4', 'F4'], ['G3', 'C4', 'E4', 'G4'], ['G3', 'B3', 'D4', 'G4'],
        ['A3', 'C4', 'E4', 'A4'], ['F3', 'A3', 'C4', 'F4'], ['G3', 'B3', 'D4', 'G4'], ['G#3', 'B3', 'E4', 'G#4'],
      ];
      const roots = ['A1', 'F1', 'C2', 'G1', 'A1', 'F1', 'G1', 'E1'];
      const up = (n) => n.replace(/\d/, (d) => +d + 1);
      const lead = [
        'A4 - C5 - E5 - - - D5 - C5 - B4 - C5 -', 'A4 - - - - - - - F4 - G4 - A4 - C5 -',
        'G4 - - - E5 - - - D5 - C5 - D5 - E5 -', 'D5 - - - - - - - B4 - - - G4 - B4 -',
        'A4 - C5 - E5 - - - A5 - - - G5 - E5 -', 'F5 - - - E5 - D5 - C5 - - - A4 - C5 -',
        'D5 - - - G5 - - - F5 - E5 - D5 - B4 -', 'E5 - - - - - - - G#5 - - - B5 - - -'].join(' | ');
      return {
        bpm: 132, bars: 8, echoBeats: 0.75, gain: 0.85,
        parts: [
          // niveau 0: zweven (en altijd een beetje eronder)
          { inst: 'pad', vol: 1, rev: 0.5, lv: [1, 0.75, 0.55, 0.45], pat: ch.map((c) => c.slice(0, 3).join('+')).join(' | ') },
          { inst: 'subBass', vol: 0.9, lv: [1, 0, 0, 0], pat: roots.map(up).join(' | ') },
          { inst: 'bell', vol: 0.8, rev: 0.4, echo: 0.25, lv: [1, 0.6, 0.3, 0.2], tr: 12, pat: arp(ch, [2, 1, 0, 1]) },
          { inst: 'hat', vol: 0.6, lv: [0.6, 1, 0, 0], pat: '. . x . . . x . . . x . . . x .' },
          // niveau 1: vaart
          { inst: 'synthBass', vol: 0.9, lv: [0, 1, 1, 1], pat: roots.map((r) => `${r} ${up(r)} ${r} ${up(r)} ${r} ${up(r)} ${r} ${up(r)}`).join(' | ') },
          { inst: 'pluck', vol: 0.9, rev: 0.25, echo: 0.15, lv: [0, 1, 0.9, 0.8], tr: 12, pat: arp(ch, [0, 1, 2, 3, 2, 1, 0, 1, 0, 1, 2, 3, 2, 1, 0, 1]) },
          { inst: 'kick', vol: 1, lv: [0, 1, 0, 0], pat: 'X . . . . . . . X . . x . . . .' },
          // niveau 2: snel
          { inst: 'kick', vol: 1, lv: [0, 0, 1, 0], pat: 'X . . . X . . . X . . . X . . .' },
          { inst: 'snare', vol: 1, rev: 0.2, lv: [0, 0, 1, 1], pat: '. . . . X . . . . . . . X . . .' },
          { inst: 'hat', vol: 1, lv: [0, 0, 1, 1], pat: 'x x X x x x X x x x X x x x X x' },
          { inst: 'lead', vol: 1, rev: 0.3, echo: 0.2, lv: [0, 0, 1, 1], pat: lead },
          // niveau 3: raketsnel
          { inst: 'lead', vol: 0.6, rev: 0.3, echo: 0.2, lv: [0, 0, 0, 1], tr: 12, pat: lead },
          { inst: 'pluck', vol: 0.6, rev: 0.3, lv: [0, 0, 0, 1], tr: 24, pat: arp(ch, [3, 2, 1, 2, 3, 2, 1, 2]) },
          { inst: 'crash', vol: 1, rev: 0.3, lv: [0, 0, 0, 1], pat: 'X . . . | _ | _ | _' },
          { inst: 'snare', vol: 0.7, lv: [0, 0, 0, 1], pat: '_ | _ | _ | _ | _ | _ | _ | . . . . . . . . . . . . x x X X' },
          // extra drums bij raketsnel: drukkere bassdrum, handklap, open hihat, spookslagjes en tom-roffels
          { inst: 'kick', vol: 1.05, lv: [0, 0, 0, 1], pat: 'X . . x X . . . X . x . X . . x | X . . x X . . . X . x . X . x x' },
          { inst: 'clap', vol: 1, rev: 0.25, lv: [0, 0, 0, 1], pat: '. . . . X . . . . . . . X . . x' },
          { inst: 'ohat', vol: 1, lv: [0, 0, 0, 1], pat: '. . X . . . X . . . X . . . X .' },
          { inst: 'snare', vol: 0.35, lv: [0, 0, 0, 1], pat: '. . . x . x . . . x . . . . . x | . x . . . x . x . . . x . . . .' },
          { inst: 'shaker', vol: 1.3, lv: [0, 0, 0, 1], pat: 'x x X x x x X x x x X x x x X x' },
          { inst: 'tom', vol: 0.8, lv: [0, 0, 0, 1], pat: '_ | . . . . . . . . . . . . C4 A3 F3 D3 | _ | . . . . . . . . A3 . F3 . D3 . A2 . | _ | . . . . . . . . . . . . C4 A3 F3 D3 | _ | C4 . A3 . F3 . D3 . C4 C4 A3 A3 F3 F3 D3 D3' },
        ],
      };
    })(),
  };
  for (const tr of Object.values(TRACKS)) for (const p of tr.parts) p.bars = pat(p.pat);

  // ---------- afspelen ----------
  let current = null; // { name, def, bus, parts, bar, next }
  const fading = [];
  let level = 0, isPaused = false, rendering = false;

  function start(name) {
    const def = TRACKS[name];
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(def.gain || 1, ctx.currentTime + 0.8);
    bus.connect(master);
    echo.delayTime.setValueAtTime(Math.min(2, (60 / def.bpm) * def.echoBeats), ctx.currentTime);
    const parts = def.parts.map((p) => {
      const g = ctx.createGain();
      g.gain.value = p.vol * (p.lv ? p.lv[level] : 1);
      g.connect(bus);
      if (p.rev) { const s = ctx.createGain(); s.gain.value = p.rev; g.connect(s); s.connect(revIn); }
      if (p.echo) { const s = ctx.createGain(); s.gain.value = p.echo; g.connect(s); s.connect(echoIn); }
      return { p, g };
    });
    return { name, def, bus, parts, bar: 0, next: ctx.currentTime + 0.1 };
  }
  function stop(tr) {
    const t = ctx.currentTime;
    tr.bus.gain.cancelScheduledValues(t);
    tr.bus.gain.setValueAtTime(tr.bus.gain.value, t);
    tr.bus.gain.linearRampToValueAtTime(0, t + 1);
    tr.stopAt = t + 1.1;
    fading.push(tr);
  }
  function scheduleBar(tr) {
    const barDur = (60 / tr.def.bpm) * 4;
    for (const { p, g } of tr.parts) {
      for (const e of p.bars[tr.bar % p.bars.length]) {
        const t = tr.next + e.p * barDur, d = e.d * barDur;
        const v = e.t === 'x' ? 0.6 : 1;
        if (e.t === 'x' || e.t === 'X') INST[p.inst](t, p.pitch || 0, d, v, g, p.opt);
        else for (const n of e.t.split('+')) INST[p.inst](t, freq(n, p.tr || 0), d, 0.85, g, p.opt);
      }
    }
    tr.next += barDur;
    tr.bar = (tr.bar + 1) % tr.def.bars;
  }
  function tick() {
    if (!ctx || rendering || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (current) {
      if (current.next < now - 0.2) current.next = now + 0.05; // achtergeraakt (tab op de achtergrond): opnieuw aansluiten
      while (current.next < now + 1.2) scheduleBar(current);
    }
    for (let i = fading.length - 1; i >= 0; i--) {
      if (now > fading[i].stopAt) { fading[i].bus.disconnect(); fading.splice(i, 1); }
    }
  }
  setInterval(tick, 80);

  // Snelheidsniveau met wat speling, zodat het niet heen en weer springt rond een grens
  function setLevel(n) {
    if (n === level) return;
    const louder = n > level;
    level = n;
    if (!current || !current.def.parts.some((p) => p.lv)) return;
    const t = ctx.currentTime;
    for (const { p, g } of current.parts) {
      if (!p.lv) continue;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(p.vol * p.lv[n], t + (louder ? 0.35 : 1.2)); // erbij: vlot, eraf: rustig
    }
  }

  function setPaused(p) {
    if (p === isPaused || !ctx) return;
    isPaused = p;
    const t = ctx.currentTime;
    filter.frequency.cancelScheduledValues(t);
    filter.frequency.setTargetAtTime(p ? 650 : 18000, t, 0.15);
  }

  function applyMute() {
    if (master) master.gain.setTargetAtTime(muted ? 0 : VOLUME, ctx.currentTime, 0.08);
    const b = document.getElementById('btn-music');
    if (b) { b.textContent = muted ? '🔇' : '🎵'; b.title = muted ? KH.t('Muziek aan (M)') : KH.t('Muziek uit (M)'); b.classList.toggle('off', muted); }
  }

  // Browsers laten pas geluid toe na een klik of toets
  const unlock = () => { init(); if (ctx && ctx.state === 'suspended' && !document.hidden) ctx.resume(); };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });

  // Voor de geluidseffecten (js/sfx.js): dezelfde audiocontext, uitgang en ruis
  KH.audio = {
    get ready() { return !!ctx && !rendering && ctx.state === 'running'; },
    get ctx() { return ctx; },
    get out() { return out; },
    get noise() { return noise; },
    unlock,
  };

  KH.music = {
    TRACKS,
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      localStorage.setItem('kh-muted', muted ? '1' : '0');
      applyMute();
    },
    // Elke frame: welk liedje, hoe snel (0–3), en pauze?
    update({ track, level: lvl = 0, paused = false }) {
      if (!ctx || rendering) return;
      if (!current || current.name !== track) {
        if (current) stop(current);
        current = track ? start(track) : null;
      }
      if (track) setLevel(lvl);
      setPaused(paused);
    },
    get level() { return level; },
    get track() { return current && current.name; },
    get state() { return ctx ? ctx.state : 'geen geluid (nog niet geklikt)'; },
    // Testhulp: een liedje (op een snelheidsniveau) offline opnemen, bv. om naar een WAV te schrijven.
    async render(track, lvl = 0, bars = 8) {
      rendering = true;
      const saved = { ctx, master, filter, revIn, echoIn, echo, noise, out, level };
      const def = TRACKS[track], secs = (60 / def.bpm) * 4 * bars + 2.5;
      const off = new OfflineAudioContext(2, Math.ceil(secs * 44100), 44100);
      build(off);
      master.gain.value = VOLUME;
      level = lvl;
      const tr = start(track);
      for (let i = 0; i < bars; i++) scheduleBar(tr);
      const buf = await off.startRendering();
      ({ ctx, master, filter, revIn, echoIn, echo, noise, out, level } = saved);
      rendering = false;
      return buf;
    },
  };

  // knopje rechtsboven + toets M
  window.addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('button');
    b.id = 'btn-music';
    b.className = 'sound-btn';
    b.onclick = (e) => { e.stopPropagation(); unlock(); KH.music.toggle(); b.blur(); };
    document.body.appendChild(b);
    applyMute();
  });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM' && !e.repeat && !(e.target instanceof HTMLInputElement)) { unlock(); KH.music.toggle(); }
  });
})();
