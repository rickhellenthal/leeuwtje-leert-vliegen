// Muziek: vier liedjes, live gemaakt met Web Audio (geen geluidsbestanden nodig).
//  - titel: het thema van Leeuwtje, warm en hoopvol (ook tijdens de intro)
//  - werkplaats: vrolijk en knus, kalimba, marimba, bongo's en een fluitje
//  - markt: geheimzinnig in de grot, pizzicato-bas, druppels en een sluipend melodietje
//  - boetiek: de Wolkenboetiek (kledingkast), luchtig en chic met Rhodes, contrabas en brushes
//  - maan: bij het maanfilmpje; zwevend en ruimtelijk, met een theremin die het wijsje van Leeuwtje speelt
//  - vlucht: één liedje met vier lagen die erbij komen naarmate Leeuwtje harder gaat
//    (0 = zweven, 1 = vaart, 2 = snel, 3 = raketsnel), zoals in Learn to Fly
//  - nog zes vliegliedjes in een ander genre, met dezelfde lagen per snelheid, maar elk met een eigen tempo,
//    groove, drumstel en hoofdinstrument dat al op niveau 0 te horen is:
//    vlucht-rock (140 bpm, gedempte powerchords), vlucht-surf (165 bpm, twanggitaar met veel galm, tomdrums),
//    vlucht-funk (104 bpm, slapbas en wah-gitaar), vlucht-techno (130 bpm, vier bassdrums en een acid-lijn),
//    vlucht-hiphop (88 bpm, stoffige pianoloop met plaatgekraak) en vlucht-smooth (92 bpm, Rhodes, contrabas, brushes).
//    Die koop je in de Zwarte Markt; main.js kiest welk vliegliedje er speelt.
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
    if (!AC) return;
    // 'playback': een grotere geluidsbuffer. Iets meer vertraging (onhoorbaar bij dit spel), maar veel minder
    // haperen en kraken als de computer het even druk heeft (de standaard is een piepklein buffertje van ± 10 ms).
    let ac;
    try { ac = new AC({ latencyHint: 'playback' }); } catch (e) { ac = new AC(); }
    build(ac);
    // valt het geluid onverwacht stil (overbelast, ander geluidsapparaat), dan zelf weer aanzetten
    ac.addEventListener('statechange', () => { if (ac.state !== 'running' && ac.state !== 'closed' && !document.hidden && !rendering) ac.resume().catch(() => {}); });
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
  // ruis die rondloopt: voor geluiden die langer duren dan een halve seconde (bekkens, brushes, plaatgekraak)
  const noiseLoop = (t, end) => {
    const s = ctx.createBufferSource();
    s.buffer = noise; s.loop = true; s.start(t, Math.random() * 1.5); s.stop(end);
    return s;
  };

  // Bouwstenen voor de drumstellen van de extra vliegliedjes. Elk genre heeft zijn eigen instellingen (zie de
  // instrumenten rockKick, kick909, boomKick enz.); opt van de partij mag daar nog iets aan veranderen.
  // bassdrum: o.hi -> o.lo = toonhoogte die snel zakt (in o.drop s), o.hold = even vol blijven, o.dec = uitklinken,
  // o.click = tikje van het vel, o.lp = alles dof maken (alsof je hem door de muur hoort)
  function kickDrum(t, v, out, o, opt) {
    if (opt) o = Object.assign({}, o, opt);
    let dst = out;
    if (o.lp) { dst = filt('lowpass', o.lp, 0.7); dst.connect(out); }
    const g = amp(dst);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.peak * v, t + 0.003);
    g.gain.setValueAtTime(o.peak * v, t + 0.003 + o.hold); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dec);
    const b = osc('sine', o.hi, t, t + o.dec + 0.02); b.frequency.exponentialRampToValueAtTime(o.lo, t + o.drop); b.connect(g);
    if (o.click) {
      const c = amp(dst); hit(c, t, o.click * v, 0.015);
      const hp = filt('highpass', 2000); hp.connect(c); noiseSrc(t, t + 0.025).connect(hp);
    }
  }
  // snare: ruis door een bandfilter (o.bp, o.q, o.dec), o.body = de toon van het vel (o.tone),
  // o.room = een staartje van de ruimte eromheen
  function snareDrum(t, v, out, o, opt) {
    if (opt) o = Object.assign({}, o, opt);
    const end = t + Math.max(o.dec, o.room ? 0.45 : 0) + 0.03;
    const n = noiseSrc(t, end);
    const bp = filt('bandpass', o.bp, o.q); n.connect(bp);
    const g = amp(out); hit(g, t, o.peak * v, o.dec); bp.connect(g);
    if (o.body) {
      const g2 = amp(out); hit(g2, t, o.body * v, o.bodyDec);
      const b = osc('triangle', o.tone * 1.3, t, t + o.bodyDec + 0.02); b.frequency.exponentialRampToValueAtTime(o.tone, t + 0.04); b.connect(g2);
    }
    if (o.room) {
      const lp = filt('lowpass', 2800); n.connect(lp);
      const g3 = amp(out); lp.connect(g3);
      g3.gain.setValueAtTime(0, t); g3.gain.linearRampToValueAtTime(o.room * v, t + 0.015); g3.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    }
  }
  // bekken/hihat: hoge ruis (o.hp, eventueel o.lp), o.dec = uitklinken, o.metal = twee metalige blokgolven erbij (rond o.base Hz)
  function metal(t, v, out, o, opt) {
    if (opt) o = Object.assign({}, o, opt);
    const end = t + o.dec + 0.03;
    const hp = filt('highpass', o.hp);
    const g = amp(out);
    if (o.lp) { const lp = filt('lowpass', o.lp); hp.connect(lp); lp.connect(g); } else hp.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.peak * v, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dec);
    (o.dec > 0.4 ? noiseLoop : noiseSrc)(t, end).connect(hp);
    if (o.metal) {
      const mg = ctx.createGain(); mg.gain.value = o.metal; mg.connect(hp);
      for (const r of [1, 1.4826]) osc('square', o.base * r, t, end).connect(mg);
    }
  }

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
    theremin(t, f, d, v, out) { // ouderwets ruimtegeluid: zuivere toon die de noot in glijdt, met een brede triller
      const g = amp(out); hold(g, t, 0.15 * v, 0.12, d * 0.95, 0.35);
      const o = osc('sine', f * 0.94, t, t + d + 0.5);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.14);
      const lfo = osc('sine', 6.2, t, t + d + 0.5), lg = ctx.createGain();
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.013, t + 0.3);
      lfo.connect(lg); lg.connect(o.frequency);
      o.connect(g);
      const g2 = amp(out); hold(g2, t, 0.03 * v, 0.12, d * 0.95, 0.35);
      const o2 = osc('triangle', f * 2, t, t + d + 0.5); lg.connect(o2.frequency); o2.connect(g2);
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
    // ---- voor de extra vliegliedjes ----
    guitar(t, f, d, v, out) { // vervormde gitaar: twee zaagtanden door een overstuurde versterker
      const lp = filt('lowpass', 2600, 0.7);
      const g = amp(out); hold(g, t, 0.06 * v, 0.005, d * 0.9, 0.08);
      lp.connect(g);
      const ws = ctx.createWaveShaper(); ws.curve = drive(); ws.connect(lp);
      for (const c of [-7, 7]) { const o = osc('sawtooth', f, t, t + d + 0.15); o.detune.value = c; o.connect(ws); }
    },
    twang(t, f, d, v, out) { // surfgitaar: helder getokkeld, klinkt lang na (veel galm erbij in het liedje)
      const lp = filt('lowpass', 1200, 2);
      lp.frequency.setValueAtTime(4200, t); lp.frequency.exponentialRampToValueAtTime(1100, t + 0.3);
      const g = amp(out); hit(g, t, 0.2 * v, 0.7);
      lp.connect(g);
      osc('triangle', f, t, t + 0.75).connect(lp);
      osc('sawtooth', f * 1.002, t, t + 0.75).connect(lp);
    },
    clav(t, f, d, v, out) { // clavinet: kort, nasaal tikje
      const hp = filt('highpass', 350);
      const lp = filt('lowpass', 1500, 3);
      lp.frequency.setValueAtTime(5000, t); lp.frequency.exponentialRampToValueAtTime(1300, t + 0.09);
      const g = amp(out); hit(g, t, 0.12 * v, 0.16);
      hp.connect(lp); lp.connect(g);
      osc('square', f, t, t + 0.2).connect(hp);
      osc('sawtooth', f * 2, t, t + 0.2).connect(hp);
    },
    slap(t, f, d, v, out) { // slapbas: harde klik bovenin, dan een dikke toon
      const lp = filt('lowpass', 350, 2);
      lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(380, t + 0.09);
      const g = amp(out); hold(g, t, 0.36 * v, 0.003, Math.min(d, 0.25) * 0.8, 0.06);
      lp.connect(g);
      osc('sawtooth', f, t, t + d + 0.1).connect(lp);
      osc('triangle', f, t, t + d + 0.1).connect(lp);
      const g2 = amp(out); hold(g2, t, 0.25 * v, 0.003, Math.min(d, 0.25) * 0.8, 0.06);
      osc('sine', f, t, t + d + 0.1).connect(g2);
    },
    acid(t, f, d, v, out, opt) { // acid-synth: zaagtand door een piepend filter dat dichtklapt
      const top = (opt && opt.cutoff) || 2400;
      const lp = filt('lowpass', 300, 13);
      lp.frequency.setValueAtTime(top, t); lp.frequency.exponentialRampToValueAtTime(260, t + 0.16);
      const g = amp(out); hold(g, t, 0.1 * v, 0.004, d * 0.8, 0.03);
      lp.connect(g);
      osc('sawtooth', f, t, t + d + 0.08).connect(lp);
    },
    epiano(t, f, d, v, out) { // elektrische piano: zachte FM-toon met een belletje erop
      const g = amp(out);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.14 * v, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.05 * v, t + Math.max(0.3, d)); g.gain.linearRampToValueAtTime(0, t + Math.max(0.3, d) + 0.25);
      const c = osc('sine', f, t, t + d + 0.6);
      const m = osc('sine', f, t, t + d + 0.6), mg = ctx.createGain();
      mg.gain.setValueAtTime(f * 1.4, t); mg.gain.exponentialRampToValueAtTime(f * 0.15, t + 0.5);
      m.connect(mg); mg.connect(c.frequency);
      c.connect(g);
      const g2 = amp(out); hit(g2, t, 0.025 * v, 0.1);
      osc('sine', f * 7, t, t + 0.15).connect(g2);
    },
    sax(t, f, d, v, out) { // saxofoonachtig: rond en een beetje hees, vibrato dat later inzet
      const bp = filt('bandpass', Math.min(1800, f * 3), 0.9);
      const lp = filt('lowpass', 2200);
      const g = amp(out); hold(g, t, 0.16 * v, 0.05, d * 0.92, 0.12);
      bp.connect(lp); lp.connect(g);
      const lfo = osc('sine', 5, t, t + d + 0.3), lg = ctx.createGain();
      lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + 0.2); lg.gain.linearRampToValueAtTime(18, t + 0.5);
      lfo.connect(lg);
      for (const [w, c] of [['sawtooth', -4], ['square', 4]]) {
        const o = osc(w, f, t, t + d + 0.25); o.detune.value = c; lg.connect(o.detune); o.connect(bp);
      }
      const g2 = amp(out); hold(g2, t, 0.1 * v, 0.05, d * 0.92, 0.12);
      osc('sine', f, t, t + d + 0.25).connect(g2);
    },

    // ---- rock ----
    power(t, f, d, v, out, opt) { // powerchord op een overstuurde gitaar: grondtoon, kwint en octaaf in één keer.
      // Korte noot (een achtste) = afgedempt met de handpalm (palm mute, 'tsjoek'), langere noot = laat hem doorklinken.
      // opt.drive = hoe vies de versterker staat, opt.cutoff = hoe helder
      const o = opt || {}, mute = d < 0.26;
      const lp = filt('lowpass', o.cutoff || 2700, 0.9);
      if (mute) { lp.frequency.setValueAtTime(Math.min(1800, o.cutoff || 1800), t); lp.frequency.exponentialRampToValueAtTime(420, t + 0.09); }
      const g = amp(out);
      if (mute) hit(g, t, 0.075 * v, 0.2); else hold(g, t, 0.07 * v, 0.004, d * 0.92, 0.1);
      const ws = ctx.createWaveShaper(); ws.curve = drive(o.drive || 6); ws.connect(lp); lp.connect(g);
      const pre = ctx.createGain(); pre.gain.value = 0.6; pre.connect(ws);
      const end = t + (mute ? 0.22 : d + 0.15);
      for (const [r, c] of [[1, -6], [1.4983, 5], [2, 3]]) { const x = osc('sawtooth', f * r, t, end); x.detune.value = c; x.connect(pre); }
    },
    leadGtr(t, f, d, v, out) { // sologitaar: zingend vervormd, buigt de noot even aan en krijgt daarna vibrato
      const lp = filt('lowpass', 3200, 1.2);
      const g = amp(out); hold(g, t, 0.05 * v, 0.008, d * 0.95, 0.12);
      const ws = ctx.createWaveShaper(); ws.curve = drive(10); ws.connect(lp); lp.connect(g);
      const lfo = osc('sine', 5.8, t, t + d + 0.25), lg = ctx.createGain();
      lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + 0.18); lg.gain.linearRampToValueAtTime(22, t + 0.45);
      lfo.connect(lg);
      for (const c of [-5, 5]) {
        const x = osc('sawtooth', f, t, t + d + 0.25);
        x.detune.setValueAtTime(c - 70, t); x.detune.linearRampToValueAtTime(c, t + 0.07);
        lg.connect(x.detune); x.connect(ws);
      }
    },
    pickBass(t, f, d, v, out, opt) { // elektrische bas met plectrum: fel tikje bovenin, dan rond (rock en surf)
      const lp = filt('lowpass', 400, 1.5);
      lp.frequency.setValueAtTime((opt && opt.bright) || 2200, t); lp.frequency.exponentialRampToValueAtTime(380, t + 0.15);
      const g = amp(out); hold(g, t, 0.3 * v, 0.004, d * 0.85, 0.05);
      lp.connect(g);
      osc('sawtooth', f, t, t + d + 0.1).connect(lp);
      osc('sine', f, t, t + d + 0.1).connect(g);
    },
    rockKick(t, f, d, v, out, opt) { kickDrum(t, v, out, { hi: 140, lo: 50, drop: 0.07, hold: 0.02, dec: 0.32, peak: 0.95, click: 0.35 }, opt); },
    rockSnare(t, f, d, v, out, opt) { snareDrum(t, v, out, { peak: 0.42, bp: 1900, q: 0.6, dec: 0.22, body: 0.4, tone: 185, bodyDec: 0.12, room: 0.09 }, opt); },
    rockRide(t, f, d, v, out, opt) { metal(t, v, out, { hp: 4500, dec: 0.32, peak: 0.06, metal: 0.5, base: 520 }, opt); },
    rockCrash(t, f, d, v, out, opt) { metal(t, v, out, { hp: 3500, dec: 1.5, peak: 0.13, metal: 0.35, base: 380 }, opt); },

    // ---- surf ----
    surfGtr(t, f, d, v, out) { // surfgitaar: fel getokkeld met een 'twang' (de toon schiet even omhoog); de veergalm komt van het liedje
      const lp = filt('lowpass', 1800, 1.5);
      lp.frequency.setValueAtTime(6000, t); lp.frequency.exponentialRampToValueAtTime(1600, t + 0.12);
      const hp = filt('highpass', 180); hp.connect(lp);
      const dec = Math.min(0.9, 0.12 + d * 1.5);
      const g = amp(out); hit(g, t, 0.15 * v, dec); lp.connect(g);
      for (const [w, c] of [['sawtooth', 0], ['square', 6]]) {
        const x = osc(w, f * 1.012, t, t + dec + 0.05); x.frequency.exponentialRampToValueAtTime(f, t + 0.03); x.detune.value = c; x.connect(hp);
      }
    },
    organ(t, f, d, v, out) { // combo-orgeltje: nasale blokgolf met een zuiver octaaf erboven, kort aangeslagen
      const lp = filt('lowpass', 2600);
      const g = amp(out); hold(g, t, 0.05 * v, 0.006, d * 0.8, 0.05); lp.connect(g);
      osc('square', f, t, t + d + 0.1).connect(lp);
      osc('sine', f * 2, t, t + d + 0.1).connect(g);
    },
    floorTom(t, f, d, v, out) { // lage tom (het hart van de surf-drums): diepe bom met een beetje vel-ruis
      const g = amp(out); hit(g, t, 0.55 * v, 0.32);
      const x = osc('sine', f * 1.5, t, t + 0.34); x.frequency.exponentialRampToValueAtTime(f, t + 0.05); x.connect(g);
      const g2 = amp(out); hit(g2, t, 0.12 * v, 0.06);
      const lp = filt('lowpass', 900); lp.connect(g2); noiseSrc(t, t + 0.08).connect(lp);
    },
    surfKick(t, f, d, v, out, opt) { kickDrum(t, v, out, { hi: 110, lo: 55, drop: 0.05, hold: 0, dec: 0.22, peak: 0.8, click: 0.1 }, opt); },
    surfSnare(t, f, d, v, out, opt) { snareDrum(t, v, out, { peak: 0.38, bp: 2800, q: 0.8, dec: 0.15, body: 0.28, tone: 230, bodyDec: 0.07, room: 0.06 }, opt); },
    surfRide(t, f, d, v, out, opt) { metal(t, v, out, { hp: 3800, dec: 0.55, peak: 0.06, metal: 0.25, base: 610 }, opt); },

    // ---- funk ----
    funkBass(t, f, d, v, out) { // slapbas: duim op de lage noten (dik), 'pop' op de hoge noten (fel),
      // 'x'/'X' (zonder toonhoogte) = dode spooknoot, alleen een gedempt tikje
      if (!f) {
        const g = amp(out); hit(g, t, 0.3 * v, 0.045);
        const bp = filt('bandpass', 900, 1.2); bp.connect(g); noiseSrc(t, t + 0.06).connect(bp);
        const g2 = amp(out); hit(g2, t, 0.2 * v, 0.05); osc('triangle', 90, t, t + 0.06).connect(g2);
        return;
      }
      const pop = f > 140, len = Math.min(d, 0.3);
      const lp = filt('lowpass', 300, pop ? 3 : 2);
      lp.frequency.setValueAtTime(pop ? 5000 : 2500, t); lp.frequency.exponentialRampToValueAtTime(pop ? 900 : 350, t + (pop ? 0.12 : 0.08));
      const g = amp(out); hold(g, t, 0.34 * v, 0.003, len * 0.85, 0.04); lp.connect(g);
      osc('sawtooth', f, t, t + len + 0.08).connect(lp);
      const g2 = amp(out); hold(g2, t, (pop ? 0.12 : 0.3) * v, 0.003, len * 0.85, 0.04);
      osc('sine', f, t, t + len + 0.08).connect(g2);
    },
    wahGtr(t, f, d, v, out, opt) { // wah-gitaar: akkoord (opt.iv = afstanden boven de grondtoon) door een bandfilter dat openzwiept.
      // Eén stapje = gedempte krats, langer = het akkoord klinkt even. De stand van het wah-pedaal schuift mee met de tijd.
      const iv = (opt && opt.iv) || [0, 4, 10, 14], mute = d < 0.2, len = mute ? 0.045 : Math.min(d, 0.35);
      const w = 0.5 + 0.5 * Math.sin(t * 4.3);
      const bp = filt('bandpass', 500, 4);
      bp.frequency.setValueAtTime(450 + 600 * w, t); bp.frequency.exponentialRampToValueAtTime(1500 + 1300 * w, t + len);
      const g = amp(out); hold(g, t, (mute ? 0.2 : 0.16) * v, 0.003, len, mute ? 0.02 : 0.06); bp.connect(g);
      for (const i of iv) osc('sawtooth', f * 2 ** (i / 12), t, t + len + 0.08).connect(bp);
      if (mute) { const ng = ctx.createGain(); ng.gain.value = 0.8; ng.connect(bp); noiseSrc(t, t + 0.05).connect(ng); }
    },
    brass(t, f, d, v, out) { // blazers: zaagtanden met een filter dat snel openblaast, kort en pittig
      const len = Math.min(d, 0.5);
      const lp = filt('lowpass', 600, 1.5);
      lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(3800, t + 0.03); lp.frequency.exponentialRampToValueAtTime(1500, t + 0.2);
      const g = amp(out); hold(g, t, 0.07 * v, 0.015, len * 0.85, 0.06); lp.connect(g);
      for (const c of [-9, 0, 9]) { const x = osc(c ? 'sawtooth' : 'square', f, t, t + len + 0.1); x.detune.value = c; x.connect(lp); }
    },
    funkKick(t, f, d, v, out, opt) { kickDrum(t, v, out, { hi: 120, lo: 52, drop: 0.04, hold: 0, dec: 0.17, peak: 0.95, click: 0.25 }, opt); },
    funkSnare(t, f, d, v, out, opt) { snareDrum(t, v, out, { peak: 0.45, bp: 3300, q: 0.9, dec: 0.11, body: 0.32, tone: 250, bodyDec: 0.05 }, opt); },
    funkHat(t, f, d, v, out, opt) { metal(t, v, out, { hp: 9500, dec: 0.035, peak: 0.14 }, opt); },

    // ---- techno ----
    seq303(t, f, d, v, out, opt) { // acid-bas (zoals een TB-303): golf door een resonerend filter dat dichtklapt.
      // opt.cut = hoe ver het filter openklapt, opt.res = hoeveel het piept, opt.wave = golfvorm.
      // De filterstand draait heel langzaam mee met de tijd, zodat dezelfde lijn steeds een tikje anders klinkt.
      const o = opt || {};
      const top = (o.cut || 1500) * (0.55 + 0.45 * Math.sin(t * 0.37)) + 150;
      const lp = filt('lowpass', 200, o.res || 4);
      lp.frequency.setValueAtTime(top, t); lp.frequency.exponentialRampToValueAtTime(Math.min(top, 170), t + 0.14);
      const g = amp(out); hold(g, t, 0.16 * v, 0.003, d * 0.75, 0.03); lp.connect(g);
      osc(o.wave || 'sawtooth', f, t, t + d + 0.06).connect(lp);
    },
    rumble(t, f, d, v, out) { // techno-gerommel: laag, gruizig gebrom tussen de bassdrums door
      const lp = filt('lowpass', 140, 1);
      const g = amp(out); lp.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.4 * v, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.15, d));
      const ws = ctx.createWaveShaper(); ws.curve = drive(4); ws.connect(lp);
      osc('sine', f, t, t + d + 0.05).connect(ws);
      const ng = ctx.createGain(); ng.gain.value = 0.5; ng.connect(ws); noiseSrc(t, t + d + 0.05).connect(ng);
    },
    stab(t, f, d, v, out, opt) { // techno-stab: kort akkoord (opt.iv) van zaagtanden, het filter klapt meteen dicht
      const iv = (opt && opt.iv) || [0, 3, 7, 10];
      const lp = filt('lowpass', 600, 3);
      lp.frequency.setValueAtTime((opt && opt.cut) || 3500, t); lp.frequency.exponentialRampToValueAtTime(400, t + 0.2);
      const g = amp(out); hit(g, t, 0.08 * v, 0.3); lp.connect(g);
      for (const i of iv) { const x = osc('sawtooth', f * 2 ** (i / 12), t, t + 0.32); x.detune.value = i % 2 ? 7 : -7; x.connect(lp); }
    },
    kick909(t, f, d, v, out, opt) { kickDrum(t, v, out, { hi: 240, lo: 47, drop: 0.08, hold: 0.05, dec: 0.7, peak: 1, click: 0.22 }, opt); },
    snare909(t, f, d, v, out, opt) { snareDrum(t, v, out, { peak: 0.32, bp: 4200, q: 0.5, dec: 0.2, body: 0.3, tone: 195, bodyDec: 0.07 }, opt); },
    hat909(t, f, d, v, out, opt) { metal(t, v, out, { hp: 7500, dec: 0.05, peak: 0.09, metal: 0.4, base: 820 }, opt); },

    // ---- hiphop ----
    dustKeys(t, f, d, v, out) { // 'sample' van een oude elektrische piano: dof, een tikje vals en jankend als een oude plaat
      const end = t + Math.max(0.3, d) + 0.15;
      const lp = filt('lowpass', 1500, 0.8);
      const g = amp(out); lp.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.15 * v, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.05 * v, t + Math.max(0.3, d)); g.gain.linearRampToValueAtTime(0, end);
      const c = osc('sine', f, t, end); c.detune.value = 14 * Math.sin(t * 2.1) + 6;
      const m = osc('sine', f, t, end), mg = ctx.createGain();
      mg.gain.setValueAtTime(f * 1.1, t); mg.gain.exponentialRampToValueAtTime(f * 0.2, t + 0.4);
      m.connect(mg); mg.connect(c.frequency);
      c.connect(lp);
    },
    crackle(t, f, d, v, out) { // vinylgekraak: zacht geruis plus losse tikjes en plopjes; één 'X' per maat is genoeg
      const end = t + Math.max(0.2, d);
      const n = noiseLoop(t, end + 0.02);
      const bp = filt('bandpass', 2500, 0.5); n.connect(bp);
      const hiss = amp(out); bp.connect(hiss);
      hiss.gain.setValueAtTime(0, t); hiss.gain.linearRampToValueAtTime(0.012 * v, t + 0.05);
      hiss.gain.setValueAtTime(0.012 * v, end - 0.05); hiss.gain.linearRampToValueAtTime(0, end);
      const hp = filt('highpass', 1800); n.connect(hp);
      const cg = amp(out); hp.connect(cg);
      for (let tc = t + Math.random() * 0.1; tc < end - 0.02; tc += 0.02 + Math.random() * 0.15) {
        cg.gain.setValueAtTime((Math.random() < 0.1 ? 0.5 : 0.05 + Math.random() * 0.2) * v, tc);
        cg.gain.exponentialRampToValueAtTime(0.0001, tc + 0.002 + Math.random() * 0.004);
      }
    },
    scratch(t, f, d, v, out) { // DJ-scratch: de plaat heen en terug, de toon glijdt op en neer en de fader hakt hem in stukjes
      const len = Math.max(0.12, d), f0 = f || 400;
      const x = osc('sawtooth', f0, t, t + len + 0.02);
      const bp = filt('bandpass', f0 * 2, 2.5); bp.frequency.setValueAtTime(f0 * 2, t);
      for (const [p, m] of [[0.3, 2.6], [0.55, 0.7], [0.8, 2], [1, 0.6]]) {
        x.frequency.linearRampToValueAtTime(f0 * m, t + p * len); bp.frequency.linearRampToValueAtTime(f0 * 2 * m, t + p * len);
      }
      x.connect(bp);
      const ng = ctx.createGain(); ng.gain.value = 0.6; ng.connect(bp); noiseSrc(t, t + len + 0.02).connect(ng);
      const g = amp(out); bp.connect(g);
      g.gain.setValueAtTime(0, t);
      for (const [a, b] of [[0, 0.22], [0.3, 0.5], [0.58, 0.75], [0.82, 1]]) {
        g.gain.setValueAtTime(0.22 * v, t + a * len); g.gain.setValueAtTime(0, t + b * len);
      }
    },
    boomKick(t, f, d, v, out, opt) { kickDrum(t, v, out, { hi: 105, lo: 42, drop: 0.1, hold: 0.03, dec: 0.5, peak: 1, click: 0.06, lp: 1200 }, opt); },
    dustSnare(t, f, d, v, out, opt) { // dikke boom-bap-snare met wat gekraak erin, alsof hij van een oude plaat komt
      snareDrum(t, v, out, { peak: 0.5, bp: 1700, q: 0.5, dec: 0.25, body: 0.45, tone: 170, bodyDec: 0.14, room: 0.04 }, opt);
      const hp = filt('highpass', 3000), cg = amp(out); hp.connect(cg); noiseSrc(t, t + 0.18).connect(hp);
      let tc = t;
      for (let k = 0; k < 7; k++) {
        tc += 0.006 + Math.random() * 0.018;
        cg.gain.setValueAtTime((0.1 + Math.random() * 0.2) * v, tc); cg.gain.exponentialRampToValueAtTime(0.0001, tc + 0.004);
      }
    },
    dustHat(t, f, d, v, out, opt) { metal(t, v, out, { hp: 5500, lp: 9000, dec: 0.045, peak: 0.12 }, opt); },

    // ---- smooth jazz ----
    rhodes(t, f, d, v, out) { // Rhodes-piano: warme klokkende toon, een glazen tikje en een zacht golvend volume (tremolo)
      const end = t + Math.max(0.4, d) + 0.45;
      const trem = ctx.createGain(); trem.gain.value = 1; trem.connect(out);
      const lfo = osc('sine', 4.2, t, end), lg = ctx.createGain(); lg.gain.value = 0.22; lfo.connect(lg); lg.connect(trem.gain);
      const g = amp(trem);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13 * v, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.045 * v, t + Math.max(0.4, d)); g.gain.linearRampToValueAtTime(0, end);
      const c = osc('sine', f, t, end);
      const m = osc('sine', f, t, end), mg = ctx.createGain();
      mg.gain.setValueAtTime(f * 0.9, t); mg.gain.exponentialRampToValueAtTime(f * 0.08, t + 0.6);
      m.connect(mg); mg.connect(c.frequency);
      c.connect(g);
      const g2 = amp(out); hit(g2, t, 0.03 * v, 0.25);
      osc('sine', f * 4, t, t + 0.27).connect(g2);
    },
    upright(t, f, d, v, out) { // zachte contrabas: ronde toon, zachte aanzet en hij glijdt een heel klein beetje naar de noot
      const end = t + Math.max(0.1, d) + 0.1;
      const lp = filt('lowpass', 650, 0.8);
      const g = amp(out); lp.connect(g);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.42 * v, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.2 * v, t + Math.max(0.05, d * 0.9)); g.gain.linearRampToValueAtTime(0, end);
      const x = osc('triangle', f * 0.985, t, end); x.frequency.exponentialRampToValueAtTime(f, t + 0.05); x.connect(lp);
      osc('sine', f, t, end).connect(lp);
    },
    brush(t, f, d, v, out) { // brushes op de snare: lange noot = ronddraaiende veeg (zwelt aan en af), korte noot = tikje
      const n = noiseLoop(t, t + d + 0.2);
      const bp = filt('bandpass', 3000, 0.6); n.connect(bp);
      const g = amp(out); bp.connect(g);
      if (d > 0.3) {
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06 * v, t + d * 0.45);
        g.gain.linearRampToValueAtTime(0.025 * v, t + d * 0.85); g.gain.linearRampToValueAtTime(0, t + d + 0.1);
        bp.frequency.setValueAtTime(2200, t); bp.frequency.linearRampToValueAtTime(4200, t + d * 0.5); bp.frequency.linearRampToValueAtTime(2600, t + d);
      } else hit(g, t, 0.2 * v, 0.13);
    },
    jazzRide(t, f, d, v, out, opt) { metal(t, v, out, { hp: 4000, dec: 0.7, peak: 0.045, metal: 0.45, base: 470 }, opt); },
    jazzKick(t, f, d, v, out, opt) { kickDrum(t, v, out, { hi: 80, lo: 48, drop: 0.06, hold: 0, dec: 0.25, peak: 0.6, click: 0 }, opt); },
  };
  // overstuurcurve voor de gitaar (per hardheid k één keer gemaakt; hoe groter k, hoe vuiler)
  const driveCurves = {};
  function drive(k = 6) {
    if (driveCurves[k]) return driveCurves[k];
    const c = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
    return (driveCurves[k] = c);
  }

  // ---------- de liedjes ----------
  // Elk liedje: tempo, aantal maten, echo-tijd (in tellen), volume (gain) en partijen. Een partij: instrument, patroon,
  // volume, galm (rev) en echo, transpose (tr, halve tonen), toonhoogte voor slagwerk (pitch) en
  // lv = volume per snelheidsniveau [0,1,2,3] (alleen voor de vlucht).
  const arp = (chords, shape) => chords.map((c) => shape.map((i) => c[i]).join(' ')).join(' | ');
  // tweede stem: elke noot van een patroon een terts lager binnen de toonladder (scale = namen, bv. ['E', 'F#', ...])
  const midiOf = (n) => { const m = /^([A-G])([#b]?)(-?\d)$/.exec(n); return (+m[3] + 1) * 12 + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
  const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const third = (src, scale) => {
    const pcs = scale.map((s) => midiOf(s + '4') % 12);
    return src.replace(/[A-G][#b]?-?\d/g, (n) => {
      const mi = midiOf(n), i = pcs.indexOf(mi % 12);
      if (i < 0) return n; // geen toon van de toonladder: laten staan
      const pc = pcs[(i + pcs.length - 2) % pcs.length];
      let t = mi - 1;
      while (t % 12 !== pc) t--;
      return NAMES[t % 12] + (Math.floor(t / 12) - 1);
    });
  };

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

    // Wolkenboetiek (kledingkast): luchtig en chic, als een Frans terrasje in de wolken. Swingende achtsten,
    // Rhodes-akkoorden, een contrabas die rustig wandelt, brushes, en een fluitje met een speeldoos-belletje.
    boetiek: (() => {
      const ch = ['F3+A3+C4+E4', 'D3+F3+A3+C4', 'G3+Bb3+D4+F4', 'C3+E3+G3+Bb3', 'F3+A3+C4+E4', 'A3+C4+E4+G4', 'Bb3+D4+F4+A4', 'C3+E3+G3+Bb3'];
      return {
        bpm: 104, bars: 8, echoBeats: 0.75, gain: 1.1,
        parts: [
          { inst: 'rhodes', vol: 0.7, rev: 0.35, pat: ch.map((c) => `. . . ${c} - - . . . . . ${c} - - - .`).join(' | ') },
          { inst: 'upright', vol: 1, rev: 0.1, pat: [
            'F2 - - - A2 - - - C3 - - - A2 - - -', 'D2 - - - F2 - - - A2 - - - F2 - - -',
            'G2 - - - Bb2 - - - D3 - - - B2 - - -', 'C3 - - - E2 - - - G2 - - - E2 - - -',
            'F2 - - - A2 - - - C3 - - - E3 - - -', 'A2 - - - C3 - - - E3 - - - C#3 - - -',
            'Bb2 - - - D3 - - - F3 - - - D3 - - -', 'C3 - - - Bb2 - - - G2 - - - E2 - - -'].join(' | ') },
          { inst: 'flute', vol: 0.8, rev: 0.45, echo: 0.1, pat: [
            'A5 - - G5 F5 - - - C5 - - - F5 - G5 -', 'A5 - - - - - - - . . . . . . . .',
            'Bb5 - - A5 G5 - - - D5 - - - G5 - A5 -', 'Bb5 - - - G5 - - - E5 - - - . . . .',
            'A5 - - G5 F5 - - - C6 - - - A5 - F5 -', 'E5 - - - G5 - - - C#5 - - - E5 - - -',
            'D5 - - F5 A5 - - - D6 - - - C6 - A5 -', 'G5 - - - - - - - . . . . . . . .'].join(' | ') },
          { inst: 'bell', vol: 0.4, rev: 0.6, echo: 0.3, pat: '. . . . . . . . . . . . F6 . . . | _ | . . . . . . . . . . . . D6 . . . | _ | . . . . . . . . . . . . A6 . . . | _ | . . . . . . . . . . . . C7 . . . | _' },
          { inst: 'brush', vol: 0.8, pat: 'x - - - x . . x x - - - x . . x' },
          { inst: 'tick', vol: 0.5, pitch: 2400, rev: 0.2, pat: 'X . . x X . . x X . . x X . . x' },
          { inst: 'kick', vol: 0.35, pat: 'X . . . . . . . X . . . . . . .' },
        ],
      };
    })(),

    // Maanfilmpje: zwevend, in G-lydisch (die verhoogde vierde, de C#, klinkt als gewichtloos zweven).
    // Een theremin speelt het wijsje van Leeuwtje (familie van het titelliedje), belletjes twinkelen als sterren.
    maan: (() => {
      const ch = [
        ['B3', 'D4', 'F#4', 'G4'], ['A3', 'C#4', 'E4', 'G4'], ['B3', 'D4', 'E4', 'G4'], ['B3', 'C4', 'E4', 'G4'],
        ['A3', 'C4', 'E4', 'G4'], ['A3', 'B3', 'D4', 'F#4'], ['B3', 'C4', 'E4', 'G4'], ['A3', 'D4', 'F#4', 'A4'],
      ];
      const roots = ['G1', 'G1', 'E1', 'C2', 'A1', 'B1', 'C2', 'D2'];
      return {
        bpm: 72, bars: 8, echoBeats: 0.75, gain: 1.2,
        parts: [
          { inst: 'pad', vol: 1.2, rev: 0.7, opt: { cutoff: 1100, attack: 1.2, wave: 'triangle' }, pat: ch.map((c) => c.slice(0, 3).join('+')).join(' | ') },
          { inst: 'subBass', vol: 0.8, rev: 0.2, pat: roots.map((r) => `${r} - - - - - - - - - - - - - - -`).join(' | ') },
          { inst: 'bell', vol: 0.4, rev: 0.6, echo: 0.45, tr: 12, pat: ch.map((c) => `${c[0]} . . ${c[2]} . . ${c[3]} . . . ${c[1]} . ${c[2]} . . .`).join(' | ') },
          { inst: 'theremin', vol: 1.1, rev: 0.6, echo: 0.2, pat: [
            'G5 - - - B5 - D6 - - - - - C6 - B5 -', 'A5 - - - - - - - F#5 - G5 - A5 - - -',
            'B5 - - - E6 - - - D6 - B5 - G5 - - -', 'B5 - - - - - - - - - - - . . . .',
            'G5 - - - B5 - D6 - - - - - G6 - F#6 -', 'E6 - - - D6 - - - A5 - - - D6 - - -',
            'E6 - - - D6 - C6 - B5 - - - A5 - - -', 'A5 - - - - - - - - - - - . . . .'].join(' | ') },
          { inst: 'drip', vol: 0.6, rev: 0.5, echo: 0.6, pat: '. . . . . . . . . . . . . . D6 . | _ | . . . . . . A6 . . . . . . . . . | _' },
          { inst: 'kick', vol: 0.3, pat: '_ | _ | ' + rep('X . . . . . . . X . . . . . . .', 6) },
        ],
      };
    })(),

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

    // ---------- extra vliegliedjes (te koop in de Zwarte Markt) ----------
    // Dezelfde vier lagen als 'vlucht' (lv = [zweven, vaart, snel, raketsnel]), maar elk liedje is al vanaf
    // niveau 0 meteen herkenbaar: een eigen tempo, groove, drumstel en hoofdinstrument (geen zachte pad eronder).

    // Rock in e-klein, 140 bpm, rechte achtsten. De kern is een riff van powerchords op een vervormde gitaar,
    // grotendeels afgedempt (palm mute) met af en toe een akkoord dat doorklinkt. Die riff speelt al op niveau 0.
    'vlucht-rock': (() => {
      const riff = [
        'E2 E2 E2 E2 G2 - A2 -', 'E2 E2 E2 E2 D3 - B2 -', 'E2 E2 E2 E2 G2 - A2 -', 'C3 - - - B2 - - -',
        'E2 E2 E2 E2 G2 - A2 -', 'E2 E2 E2 E2 D3 - B2 -', 'C3 C3 C3 C3 D3 D3 D3 D3', 'B2 B2 B2 B2 B2 - D3 -'].join(' | ');
      const lead = [
        'B4 - - - D5 - E5 - - - D5 - B4 - A4 -', 'G4 - - - A4 - B4 - - - - - - - . .',
        'B4 - - - D5 - E5 - G5 - - - F#5 - E5 -', 'D5 - - - - - B4 - - - - - - - . .',
        'E5 - - - G5 - A5 - B5 - - - A5 - G5 -', 'A5 - - - G5 - E5 - D5 - - - B4 - D5 -',
        'E5 - G5 - E5 - D5 - C5 - D5 - E5 - G5 -', 'F#5 - - - - - - - E5 - - - - - - -'].join(' | ');
      return {
        bpm: 140, bars: 8, echoBeats: 0.75, gain: 0.6,
        parts: [
          // niveau 0: zweven, de riff al te horen maar zachter en minder vervormd, bassdrum op 1 en 3 en de ride
          { inst: 'power', vol: 6, rev: 0.15, lv: [1, 0, 0, 0], opt: { drive: 3, cutoff: 1600 }, pat: riff },
          { inst: 'rockKick', vol: 1.75, lv: [1, 0, 0, 0], pat: 'X . . . X . . .' },
          { inst: 'rockRide', vol: 1.2, rev: 0.15, lv: [1, 0, 0, 0], pat: 'X . x . X . x .' },
          // niveau 1: vaart, de gitaar vol vervormd en de rockbeat: bassdrum, snare op 2 en 4, ride in achtsten, crash op maat 1
          { inst: 'power', vol: 6.5, rev: 0.15, lv: [0, 1, 1, 1], opt: { drive: 8 }, pat: riff },
          { inst: 'rockKick', vol: 1, lv: [0, 1, 1, 0], pat: 'X . . . X X . . | X . . . X X . X' },
          { inst: 'rockSnare', vol: 1, rev: 0.2, lv: [0, 1, 1, 1], pat: '. . X . . . X . | . . X . . . X . | . . X . . . X . | . . X . . . X X' },
          { inst: 'rockRide', vol: 0.9, rev: 0.15, lv: [0, 1, 1, 1], pat: 'X x X x X x X x' },
          { inst: 'rockCrash', vol: 1, rev: 0.2, lv: [0, 1, 1, 0], pat: 'X . . . . . . . | _ | _ | _ | _ | _ | _ | _' },
          // niveau 2: snel, de bas speelt de riff mee (een octaaf lager) en de sologitaar komt erbij
          { inst: 'pickBass', vol: 1, lv: [0, 0, 1, 1], tr: -12, pat: riff },
          { inst: 'leadGtr', vol: 1, rev: 0.3, echo: 0.2, lv: [0, 0, 1, 1], pat: lead },
          // niveau 3: raketsnel, dubbele bassdrum, crash om de twee maten, een tweede sologitaar een terts lager en een tomroffel
          { inst: 'rockKick', vol: 0.85, lv: [0, 0, 0, 1], pat: 'X x X x X x X x X x X x X x X x' },
          { inst: 'rockCrash', vol: 1, rev: 0.2, lv: [0, 0, 0, 1], pat: 'X . . . . . . . | _' },
          { inst: 'leadGtr', vol: 0.7, rev: 0.3, echo: 0.2, lv: [0, 0, 0, 1], pat: third(lead, ['E', 'F#', 'G', 'A', 'B', 'C', 'D']) },
          { inst: 'tom', vol: 0.8, rev: 0.2, lv: [0, 0, 0, 1], pat: '_ | _ | _ | _ | _ | _ | _ | . . . . . . . . E3 E3 D3 D3 B2 B2 G2 G2' },
        ],
      };
    })(),

    // Surfrock in a-klein (harmonisch mineur, met die oosterse gis), 165 bpm. Een felle twanggitaar met heel
    // veel veergalm en echo, en de surf-drums: de lage tom in achtsten, snare op 2 en 4 en een spetterende ride.
    'vlucht-surf': (() => {
      const ch = [['A3', 'C4', 'E4'], ['A3', 'C4', 'E4'], ['D4', 'F4', 'A4'], ['E4', 'G#4', 'B4'], ['A3', 'C4', 'E4'], ['F3', 'A3', 'C4'], ['E3', 'G#3', 'B3'], ['E3', 'G#3', 'B3']];
      const roots = ['A1', 'A1', 'D2', 'E2', 'A1', 'F1', 'E2', 'E2'];
      const fifth = { A1: 'E2', D2: 'A2', E2: 'B2', F1: 'C2' };
      // galopperende bas: een achtste en twee zestienden, steeds weer
      const gallop = roots.map((r) => { const f = fifth[r]; return `${r} - ${r} ${r} ${r} - ${r} ${r} ${f} - ${f} ${f} ${r} - ${r} ${r}`; }).join(' | ');
      // los getokkeld gitaarlijntje op de lage snaren
      const line = [
        'A2 . . . E3 . A3 .', 'G#3 . . . E3 . C3 .', 'D3 . . . F3 . A3 .', 'G#3 . . . B3 . E3 .',
        'A3 . . . C4 . E4 .', 'F3 . . . A3 . C4 .', 'E3 . . . G#3 . B3 .', 'D4 . C4 . B3 . G#3 .'].join(' | ');
      // tremolo: elke kwartnoot vier keer snel achter elkaar getokkeld
      const trem = (bars) => bars.map((b) => b.split(' ').map((n) => `${n} ${n} ${n} ${n}`).join(' ')).join(' | ');
      const lead = trem([
        'A4 C5 E5 A5', 'G#5 F5 E5 D5', 'F5 F5 D5 A4', 'G#4 B4 D5 E5',
        'C5 E5 A5 C6', 'B5 A5 F5 C5', 'E5 G#5 B5 D6', 'C6 B5 G#5 E5']);
      return {
        bpm: 165, bars: 8, echoBeats: 0.5, gain: 0.85,
        parts: [
          // niveau 0: zweven, de twanggitaar tokkelt een los lijntje over de bonkende lage tom
          { inst: 'surfGtr', vol: 2, rev: 1.1, echo: 0.6, lv: [1, 0.6, 0, 0], pat: line },
          { inst: 'floorTom', vol: 1, pitch: 98, rev: 0.25, lv: [2.2, 0.9, 0.9, 0.9], pat: 'X x x x X x x x' },
          // niveau 1: vaart, galopperende bas, snare op 2 en 4, bassdrum en de spetterende ride
          { inst: 'pickBass', vol: 0.9, lv: [0, 1, 1, 1], opt: { bright: 1500 }, pat: gallop },
          { inst: 'surfSnare', vol: 1, rev: 0.45, lv: [0, 1, 1, 1], pat: '. . X . . . X .' },
          { inst: 'surfKick', vol: 1, lv: [0, 1, 1, 1], pat: 'X . . . X . . .' },
          { inst: 'surfRide', vol: 0.9, rev: 0.3, lv: [0, 1, 1, 1], pat: 'X . x . X . x .' },
          // niveau 2: snel, het trillende surfmelodietje (tremolo)
          { inst: 'surfGtr', vol: 0.85, rev: 0.7, echo: 0.25, lv: [0, 0, 1, 1], pat: lead },
          // niveau 3: raketsnel, een lage tweede gitaar mee, orgelakkoordjes op de tegentel, crash en tomroffel
          { inst: 'surfGtr', vol: 0.6, rev: 0.6, lv: [0, 0, 0, 1], tr: -12, pat: lead },
          { inst: 'organ', vol: 1, rev: 0.4, lv: [0, 0, 0, 1], pat: ch.map((c) => { const s = c.join('+'); return `. ${s} . ${s} . ${s} . ${s}`; }).join(' | ') },
          { inst: 'rockCrash', vol: 0.8, rev: 0.3, lv: [0, 0, 0, 1], pat: 'X . . . . . . . | _ | _ | _' },
          { inst: 'floorTom', vol: 0.9, rev: 0.3, lv: [0, 0, 0, 1], pat: '_ | _ | _ | . . . . . . . . . . . . E3 D3 C3 A2 | _ | _ | _ | E3 E3 E3 E3 D3 D3 D3 D3 C3 C3 C3 C3 A2 A2 A2 A2' },
        ],
      };
    })(),

    // Funk op één akkoord (E9), 104 bpm, alles in zestienden. Een slapbas vol spooknootjes en octaafpops en een
    // wah-gitaar die krast, al vanaf niveau 0. Strak droog drumstel, en blazers die erin knallen.
    'vlucht-funk': (() => {
      const A = 'E2 . x E2 x E3 x . E2 x . G2 x A2 E3 x', B = 'E2 . x x E3 . x E2 . E2 x D3 x E3 x B1';
      const C = 'E2 . x E2 x E3 x . E2 x . G2 G#2 A2 B2 x', D = 'E2 . x E2 x E3 x D3 . E3 x D3 B2 x G2 G#2';
      const W1 = 'x . x X - x . x x . X - . x x x', W2 = '. x . X - . x x . x X - x . x .';
      const st = 'G#4+D5+F#5';
      const H1 = `. . . . . . . . . . ${st} . . ${st} - .`, H2 = 'B4+E5+A5 - . . . . . . . . . . . . . .';
      const H4 = `. . . . . . ${st} . ${st} . . . A4+D5+G5 - - .`;
      return {
        bpm: 104, bars: 8, echoBeats: 0.75, gain: 1.1,
        parts: [
          // niveau 0: zweven, slapbas en wah-gitaar met een zacht hihatje
          { inst: 'funkBass', vol: 1, lv: [1, 1, 1, 1], pat: [A, B, A, C, A, B, A, D].join(' | ') },
          { inst: 'wahGtr', vol: 1, pitch: 164.81, rev: 0.1, lv: [1, 1, 1, 0.9], opt: { iv: [0, 4, 10, 14] }, pat: [W1, W2].join(' | ') },
          { inst: 'funkHat', vol: 1, lv: [0.6, 1, 1, 1], pat: 'X x x x X x . x X x x x X x . x' },
          // niveau 1: vaart, droge bassdrum, snare op 2 en 4 met spookslagjes en open hihat op de 'en'
          { inst: 'funkKick', vol: 1, lv: [0, 1, 1, 1], pat: 'X . . . . . . X . . X . . . . . | X . . x . . . X . . X . . . x .' },
          { inst: 'funkSnare', vol: 1, rev: 0.1, lv: [0, 1, 1, 1], pat: '. . . . X . . . . . . . X . . .' },
          { inst: 'funkSnare', vol: 0.4, lv: [0, 1, 1, 1], pat: '. . x . . . . x . x . . . . x . | . x . . . . x . . x . x . . . x' },
          { inst: 'funkHat', vol: 1, lv: [0, 1, 1, 1], opt: { hp: 7000, dec: 0.22 }, pat: '. . . . . . X . . . . . . . X .' },
          // niveau 2: snel, de blazers knallen akkoordjes
          { inst: 'brass', vol: 1, rev: 0.25, lv: [0, 0, 1, 1], pat: rep([H1, H2, H1, H4].join(' | '), 2) },
          // niveau 3: raketsnel, een blazersriedel, handklap, crash en een tomroffel
          { inst: 'brass', vol: 1.2, rev: 0.25, echo: 0.1, lv: [0, 0, 0, 1], pat: '_ | . . B4 . D5 E5 . . G5 . E5 . D5 . B4 - | _ | _ | _ | . . B4 . D5 E5 . . G5 . A5 . B5 - - - | _ | _' },
          { inst: 'clap', vol: 0.9, rev: 0.2, lv: [0, 0, 0, 1], pat: '. . . . X . . . . . . . X . . .' },
          { inst: 'rockCrash', vol: 0.8, rev: 0.2, lv: [0, 0, 0, 1], pat: 'X . . . . . . . . . . . . . . . | _ | _ | _' },
          { inst: 'tom', vol: 0.75, lv: [0, 0, 0, 1], pat: '_ | _ | _ | _ | _ | _ | _ | . . . . . . . . . . E3 E3 C3 . A2 A2' },
        ],
      };
    })(),

    // Techno in a, 130 bpm: vier bassdrums per maat vanaf niveau 0 (dan nog dof, alsof je hem door de muur hoort),
    // open hihat op de tegentel en één hypnotiserend baslijntje dat steeds herhaalt. Bijna geen akkoorden, geen melodie.
    'vlucht-techno': (() => {
      const S = 'A1 . A1 A2 . A1 . G2 A1 . A1 C2 . A1 E2 .', S8 = 'A1 . A1 A2 . A1 . G2 A1 . C2 A2 . G2 E2 D2';
      const seq = rep(S, 3) + ' | ' + S8;
      const Q = 'A2 A2 A3 . C3 A2 . A3 G2 . A2 . E3 . A3 A2', Q8 = 'A2 A2 A3 . C3 A2 . A3 G2 . A2 C4 . A3 G3 E3';
      const acid = rep(Q, 3) + ' | ' + Q8;
      const four = 'X . . . X . . . X . . . X . . .';
      return {
        bpm: 130, bars: 8, echoBeats: 0.75, gain: 0.8,
        parts: [
          // niveau 0: zweven, gedempte bassdrum, het donkere baslijntje, gerommel en een zachte open hihat
          { inst: 'kick909', vol: 0.8, lv: [1, 0, 0, 0], opt: { lp: 180 }, pat: four },
          { inst: 'seq303', vol: 1, lv: [1, 1, 0.8, 0.7], opt: { wave: 'square', cut: 500, res: 3 }, pat: seq },
          { inst: 'rumble', vol: 1, rev: 0.3, lv: [0.7, 1, 1, 1], pat: '. . A1 - . . A1 - . . A1 - . . A1 -' },
          { inst: 'hat909', vol: 1, lv: [0.5, 1, 1, 1], opt: { dec: 0.2 }, pat: '. . X . . . X . . . X . . . X .' },
          // niveau 1: vaart, de bassdrum gaat helemaal open
          { inst: 'kick909', vol: 1, lv: [0, 1, 1, 1], pat: four },
          // niveau 2: snel, de piepende acid-lijn en handklappen op 2 en 4
          { inst: 'seq303', vol: 1, rev: 0.1, echo: 0.15, lv: [0, 0, 1, 0], opt: { cut: 1600, res: 14 }, pat: acid },
          { inst: 'clap', vol: 1, rev: 0.3, lv: [0, 0, 1, 1], pat: '. . . . X . . . . . . . X . . .' },
          // niveau 3: raketsnel, het filter wijd open, gesloten hihat in zestienden, stabakkoord, crash en een snareroffel
          { inst: 'seq303', vol: 0.9, rev: 0.1, echo: 0.2, lv: [0, 0, 0, 1], opt: { cut: 4500, res: 14 }, pat: acid },
          { inst: 'hat909', vol: 1, lv: [0, 0, 0, 1], pat: 'x x . x X x . x x x . x X x . x' },
          { inst: 'stab', vol: 1, rev: 0.35, echo: 0.3, lv: [0, 0, 0, 1], opt: { iv: [0, 3, 7, 10] }, pat: '. . . A3 . . A3 . . . . . . . . . | . . . A3 . . A3 . . . . A3 . . . .' },
          { inst: 'rockCrash', vol: 0.7, rev: 0.3, lv: [0, 0, 0, 1], pat: 'X . . . . . . . . . . . . . . . | _ | _ | _ | _ | _ | _ | _' },
          { inst: 'snare909', vol: 0.9, lv: [0, 0, 0, 1], pat: '_ | _ | _ | _ | _ | _ | _ | . . . . x . x . x x x x X X X X' },
        ],
      };
    })(),

    // Hiphop in d-klein, boom-bap op 88 bpm. Elke maat heeft 12 stapjes (3 per tel), zodat alles 'swingt'.
    // De kern is een stoffig 'sample' van een oude elektrische piano met plaatgekraak, al vanaf niveau 0.
    'vlucht-hiphop': (() => {
      const vc = ['F3+A3+C4+E4', 'F3+Bb3+D4+A4', 'F3+A3+C4+E4', 'F3+Bb3+D4+A4', 'F3+A3+C4+E4', 'F3+Bb3+D4+A4', 'F3+A3+D4', 'G3+C#4+E4'];
      const bass = [
        'D2 - - - - . . . D2 - F2 -', 'G1 - - - - . . . G1 - A1 Bb1', 'D2 - - - - . . . D2 - F2 -', 'G1 - - - - . . . Bb1 - C2 -',
        'D2 - - - - . . . D2 - F2 -', 'G1 - - - - . . . G1 - A1 Bb1', 'Bb1 - - - - . . . Bb1 - D2 -', 'A1 - - - - . . . A1 - C#2 E2'].join(' | ');
      const melody = [
        '. . A5 - - - F5 - - . . .', 'G5 - - - - - . . . . . .', '. . A5 - - C6 - - A5 - - -', 'G5 - - - - - . . . . . .',
        '. . D6 - - - C6 - - A5 - -', 'Bb5 - - - - - . . . . . .', '. . A5 - - - F5 - - D5 - -', 'E5 - - - - - . . . . . .'].join(' | ');
      return {
        bpm: 88, bars: 8, echoBeats: 0.75, gain: 0.6,
        parts: [
          // niveau 0: zweven, de stoffige pianoloop met plaatgekraak en een zachte bassdrum om op mee te knikken
          { inst: 'dustKeys', vol: 1.6, rev: 0.2, lv: [1.4, 0.8, 0.8, 0.8], pat: vc.map((c) => `${c} - - - . ${c} - - . . ${c} -`).join(' | ') },
          { inst: 'crackle', vol: 1.5, lv: [1, 1, 1, 1], pat: 'X' },
          { inst: 'boomKick', vol: 1.6, lv: [1, 0, 0, 0], opt: { lp: 300 }, pat: 'X . . . . . X . . . . .' },
          // niveau 1: vaart, de 'boom' (zware bassdrum), de 'bap' (dikke snare op 2 en 4), swingende hihat en een ronde bas
          { inst: 'boomKick', vol: 1, lv: [0, 1, 1, 1], pat: 'X . . . . X X . . . . . | X . . . . . . . X . X .' },
          { inst: 'dustSnare', vol: 1, rev: 0.15, lv: [0, 1, 1, 1], pat: '. . . X . . . . . X . .' },
          { inst: 'dustHat', vol: 1, lv: [0, 1, 1, 1], pat: 'X . x X . x X . x X . x' },
          { inst: 'bass', vol: 1, lv: [0, 1, 1, 1], pat: bass },
          // niveau 2: snel, een loom fluitmelodietje dat steeds wat te laat begint
          { inst: 'flute', vol: 1, rev: 0.45, echo: 0.2, lv: [0, 0, 1, 1], pat: melody },
          // niveau 3: raketsnel, de DJ scratcht aan het eind van elke vier maten, shaker en extra bassdrums
          { inst: 'scratch', vol: 1, pitch: 380, rev: 0.1, lv: [0, 0, 0, 1], pat: '_ | _ | _ | . . . . . . X - . X X - | _ | _ | _ | . . . . . . X . X - X -' },
          { inst: 'shaker', vol: 1, lv: [0, 0, 0, 1], pat: 'x . x X . x x . x X . x' },
          { inst: 'boomKick', vol: 0.7, lv: [0, 0, 0, 1], pat: '. . . . . . . . x . . . | . . . . . x . . . . . x' },
        ],
      };
    })(),

    // Smooth jazz in F-groot, 92 bpm met swingende achtsten (12 stapjes per maat). Rhodes-piano met jazzakkoorden
    // (II-V-I), een zachte contrabas die wandelt en brushes, al vanaf niveau 0. Later een saxofoon.
    'vlucht-smooth': (() => {
      // Gm9, C13, Fmaj9, Dm9, Gm9, C13, Bbmaj9, C9sus (de grondtoon speelt de bas)
      const vc = ['F3+Bb3+D4+A4', 'E3+Bb3+D4+A4', 'E3+A3+C4+G4', 'F3+A3+C4+E4', 'F3+Bb3+D4+A4', 'E3+Bb3+D4+A4', 'A3+D4+F4+C5', 'Bb3+D4+F4+G4'];
      const walk = [
        'G2 - - A2 - - Bb2 - - B2 - -', 'C3 - - Bb2 - - G2 - - E2 - -', 'F2 - - G2 - - A2 - - C#3 - -', 'D3 - - C3 - - A2 - - F#2 - -',
        'G2 - - Bb2 - - D3 - - Db3 - -', 'C3 - - A2 - - G2 - - B1 - -', 'Bb1 - - D2 - - F2 - - A2 - -', 'C2 - - E2 - - G2 - - F#2 - -'].join(' | ');
      const sax = [
        'D5 - - - - - . . F5 G5 - A5', 'Bb5 - - A5 - - G5 - - E5 - -', 'F5 - - - - - - - . C5 D5 E5', 'F5 - - - - - D5 - - A4 - -',
        'Bb4 - - D5 - - F5 - - A5 - -', 'G5 - - - - - E5 - D5 C5 - -', 'D5 - - - - - C5 - - A4 - -', 'G4 - - - - - - - - . . .'].join(' | ');
      return {
        bpm: 92, bars: 8, echoBeats: 0.75, gain: 0.72,
        parts: [
          // niveau 0: zweven, lange Rhodes-akkoorden, de wandelende bas en brushes die rondjes vegen op de snare
          { inst: 'rhodes', vol: 1, rev: 0.4, lv: [1, 0, 0, 0], pat: vc.map((c) => `${c} - - - - - - - - - - -`).join(' | ') },
          { inst: 'upright', vol: 1, rev: 0.1, lv: [1, 1, 1, 1], pat: walk },
          { inst: 'brush', vol: 1, rev: 0.2, lv: [1, 1, 1, 1], pat: 'x - - - - - x - - - - -' },
          { inst: 'brush', vol: 0.8, rev: 0.2, lv: [0.6, 1, 1, 1], pat: '. . . X . . . . . X . .' },
          // niveau 1: vaart, de piano speelt ritmischer, de ride swingt, een zachte bassdrum en een rimklik op 4
          { inst: 'rhodes', vol: 1, rev: 0.35, lv: [0, 1, 1, 0.9], pat: vc.map((c) => `${c} - - . . ${c} - - - . . .`).join(' | ') },
          { inst: 'jazzRide', vol: 1, rev: 0.2, lv: [0, 1, 1, 1], pat: 'X . . x . x X . . x . x' },
          { inst: 'jazzKick', vol: 1, lv: [0, 1, 1, 1], pat: 'x . . . . . x . . . . .' },
          { inst: 'tick', vol: 0.7, pitch: 1700, rev: 0.2, lv: [0, 1, 1, 1], pat: '. . . . . . . . . X . .' },
          // niveau 2: snel, de saxofoon speelt de melodie
          { inst: 'sax', vol: 1, rev: 0.45, echo: 0.15, lv: [0, 0, 1, 1], pat: sax },
          // niveau 3: raketsnel, een tweede sax een terts lager en hoge pianotoontjes
          { inst: 'sax', vol: 0.7, rev: 0.45, echo: 0.15, lv: [0, 0, 0, 1], pat: third(sax, ['F', 'G', 'A', 'Bb', 'C', 'D', 'E']) },
          { inst: 'rhodes', vol: 0.6, rev: 0.5, echo: 0.3, lv: [0, 0, 0, 1], tr: 12, pat: vc.map((c) => { const n = c.split('+'); return `. . . ${n[3]} . . ${n[2]} . . ${n[1]} . .`; }).join(' | ') },
        ],
      };
    })(),
  };
  for (const tr of Object.values(TRACKS)) for (const p of tr.parts) p.bars = pat(p.pat);

  // ---------- afspelen ----------
  let current = null; // { name, def, bus, parts, bar, next }
  const fading = [];
  let level = 0, isPaused = false, rendering = false;

  // Wisselen van liedje: het oude faadt uit (FADE_OUT s), het nieuwe begint pas na START_DELAY s en faadt
  // dan zacht in (FADE_IN s). Zo lopen ze niet over elkaar heen en hoeft de geluidskaart niet alles tegelijk te doen.
  const FADE_OUT = 0.7, START_DELAY = 0.45, FADE_IN = 1.2;
  function start(name, delay = 0.1, fadeIn = 0.8) {
    const def = TRACKS[name];
    const bus = ctx.createGain();
    const t0 = ctx.currentTime + delay;
    bus.gain.setValueAtTime(0, ctx.currentTime);
    bus.gain.setValueAtTime(0, t0);
    bus.gain.linearRampToValueAtTime(def.gain || 1, t0 + fadeIn);
    bus.connect(master);
    // echo-tijd zacht verschuiven (een sprong in de echo klinkt als een tik of een jankje in de staart van het oude liedje)
    echo.delayTime.cancelScheduledValues(ctx.currentTime);
    echo.delayTime.setTargetAtTime(Math.min(2, (60 / def.bpm) * def.echoBeats), t0, 0.08);
    const parts = def.parts.map((p) => {
      const g = ctx.createGain();
      g.gain.value = p.vol * (p.lv ? p.lv[level] : 1);
      g.connect(bus);
      if (p.rev) { const s = ctx.createGain(); s.gain.value = p.rev; g.connect(s); s.connect(revIn); }
      if (p.echo) { const s = ctx.createGain(); s.gain.value = p.echo; g.connect(s); s.connect(echoIn); }
      return { p, g };
    });
    return { name, def, bus, parts, bar: 0, next: t0 };
  }
  function stop(tr) {
    const t = ctx.currentTime;
    tr.bus.gain.cancelScheduledValues(t);
    tr.bus.gain.setValueAtTime(tr.bus.gain.value, t);
    tr.bus.gain.linearRampToValueAtTime(0, t + FADE_OUT);
    tr.stopAt = t + FADE_OUT + 0.1;
    tr.stopped = true; // er worden geen nieuwe maten meer voor ingepland
    fading.push(tr);
  }
  // De noten van één partij in één maat inplannen (alleen die vanaf 'from', als dat gegeven is)
  function schedulePart(p, g, bar, start, barDur, from = 0) {
    for (const e of p.bars[bar % p.bars.length]) {
      const t = start + e.p * barDur, d = e.d * barDur;
      if (t < from) continue;
      const v = e.t === 'x' ? 0.6 : 1;
      try {
        if (e.t === 'x' || e.t === 'X') INST[p.inst](t, p.pitch || 0, d, v, g, p.opt);
        else for (const n of e.t.split('+')) INST[p.inst](t, freq(n, p.tr || 0), d, 0.85, g, p.opt);
      } catch (err) { console.warn('Muziek: noot overgeslagen', p.inst, e.t, err); } // één foute noot mag de muziek niet stilzetten
    }
  }
  function scheduleBar(tr) {
    const barDur = (60 / tr.def.bpm) * 4;
    const skipped = [];
    for (const part of tr.parts) {
      const { p, g } = part;
      // laag die nu stil staat (lv = 0 op dit snelheidsniveau en zijn volume is al weg): niet inplannen.
      // Anders maken we per maat honderden onhoorbare geluidjes en raakt de geluidskaart overbelast.
      if (p.lv && !p.lv[level] && g.gain.value < 0.001) { skipped.push(part); continue; }
      schedulePart(p, g, tr.bar, tr.next, barDur);
    }
    // onthouden welke lagen in deze maat zijn overgeslagen: gaat de snelheid omhoog, dan komen ze er
    // meteen bij (de rest van de maat), in plaats van pas bij de volgende maat (dat kon seconden duren)
    tr.recent = (tr.recent || []).filter((b) => b.end > ctx.currentTime);
    tr.recent.push({ bar: tr.bar, start: tr.next, end: tr.next + barDur, barDur, skipped });
    tr.next += barDur;
    tr.bar = (tr.bar + 1) % tr.def.bars;
  }
  // nieuwe laag erbij: de al ingeplande maten alsnog aanvullen met de noten die nog moeten komen
  function catchUp(tr) {
    const from = ctx.currentTime + 0.03;
    for (const b of tr.recent || []) {
      if (b.end <= from) continue;
      b.skipped = b.skipped.filter(({ p, g }) => {
        if (!p.lv[level]) return true;
        schedulePart(p, g, b.bar, b.start, b.barDur, from);
        return false;
      });
    }
  }
  let resumeTry = 0;
  function tick() {
    if (!ctx || rendering) return;
    if (ctx.state !== 'running') {
      // stilgevallen terwijl het tabblad gewoon open is: af en toe proberen hem weer aan te zetten
      if (ctx.state === 'suspended' && !document.hidden && everUnlocked && performance.now() - resumeTry > 1000) { resumeTry = performance.now(); ctx.resume().catch(() => {}); }
      return;
    }
    const now = ctx.currentTime;
    if (current) {
      if (current.next < now - 0.2) current.next = now + 0.05; // achtergeraakt (tab op de achtergrond): opnieuw aansluiten
      // hooguit één maat per keer inplannen (behalve als we achterlopen), zodat het werk verspreid wordt over de tijd
      if (current.next < now + 1.2) scheduleBar(current);
      while (current.next < now + 0.3) scheduleBar(current);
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
    if (louder) catchUp(current);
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
  let everUnlocked = false; // pas na de eerste klik/toets mag de browser geluid maken
  const unlock = () => { init(); everUnlocked = true; if (ctx && ctx.state === 'suspended' && !document.hidden) ctx.resume(); };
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
    // quick = meteen beginnen en vlot infaden (voorproefje in de Zwarte Markt), anders eerst een korte pauze
    update({ track, level: lvl = 0, paused = false, quick = false }) {
      if (!ctx || rendering) return;
      if (!current || current.name !== track) {
        const had = !!current;
        if (current) stop(current);
        current = track ? (had && !quick ? start(track, START_DELAY, FADE_IN) : start(track, 0.05, quick ? 0.35 : 0.8)) : null;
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
