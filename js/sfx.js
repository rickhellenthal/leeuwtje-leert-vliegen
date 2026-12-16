// Geluidseffecten, live gemaakt met Web Audio (net als de muziek in js/music.js, die de audiocontext levert).
//   KH.sfx.play('munt')            — een los geluidje (zie SFX hieronder voor alle namen)
//   KH.sfx.loops({ raket, glij })   — elke frame: doorlopende geluiden (0 = stil … 1 = vol)
// Het knopje 🔊 rechtsboven zet de effecten aan/uit (wordt onthouden).
(function () {
  const A = KH.audio;
  let muted = localStorage.getItem('kh-sfx-muted') === '1';
  const VOLUME = 0.8;
  let bus = null, busCtx = null;

  // eigen volumeknop, opnieuw gebouwd als de audiocontext nieuw is
  function ready() {
    if (!A.ready) return false;
    if (busCtx !== A.ctx) {
      busCtx = A.ctx;
      bus = A.ctx.createGain();
      bus.gain.value = muted ? 0 : VOLUME;
      bus.connect(A.out);
      loopNodes = null;
    }
    return true;
  }

  // ---------- bouwstenen (t = seconden vanaf nu) ----------
  // toon die van f0 naar f1 glijdt
  function tone(type, f0, f1, dur, vol, t = 0, attack = 0.005) {
    const c = A.ctx, t0 = c.currentTime + t;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(bus);
    o.start(t0); o.stop(t0 + dur + 0.05);
    return o;
  }
  // ruis door een filter dat van f0 naar f1 schuift
  function nz(type, f0, f1, dur, vol, q = 1, t = 0, attack = 0.005) {
    const c = A.ctx, t0 = c.currentTime + t;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = A.noise;
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(bus);
    s.start(t0, Math.random() * 1.5); s.stop(t0 + dur + 0.05);
  }
  const note = (n) => 440 * 2 ** ((n - 69) / 12); // midi-nummer → hertz
  // klein melodietje: noten (midi), stapje (s), klank
  const jingle = (notes, step, vol, type = 'triangle', len = 0.25, t = 0) =>
    notes.forEach((n, i) => n && tone(type, note(n), note(n), i === notes.length - 1 ? len * 2.5 : len, vol, t + i * step));

  // muntjes achter elkaar gaan steeds een toontje hoger (pentatonisch), tot je even niets pakt
  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  let coinRun = 0, coinLast = 0;

  const SFX = {
    // ---- knoppen en papier ----
    klik() { tone('sine', 1100, 700, 0.05, 0.12); nz('highpass', 4000, 4000, 0.02, 0.05); },
    nee() { tone('square', 220, 200, 0.11, 0.05); tone('square', 165, 150, 0.16, 0.05, 0.12); },
    papierIn() { nz('bandpass', 900, 3200, 0.22, 0.22, 0.9, 0, 0.08); nz('lowpass', 500, 200, 0.08, 0.35, 1, 0.2); },
    papierUit() { nz('bandpass', 3200, 900, 0.22, 0.18, 0.9, 0, 0.06); },
    blad() { nz('bandpass', 2600, 1400, 0.16, 0.2, 1.2, 0, 0.04); nz('highpass', 5000, 5000, 0.05, 0.06, 1, 0.1); },
    kopen() { // ka-tsjing!
      nz('highpass', 6000, 6000, 0.05, 0.12);
      tone('triangle', 1318, 1318, 0.5, 0.11, 0.05); tone('triangle', 1760, 1760, 0.6, 0.09, 0.1);
      for (let i = 0; i < 4; i++) tone('sine', 2400 + Math.random() * 1200, 2400, 0.08, 0.05, 0.12 + i * 0.05);
    },
    maankopen() { jingle([81, 85, 88, 93, 97], 0.07, 0.08, 'sine', 0.35); nz('highpass', 7000, 7000, 0.6, 0.04, 1, 0.1, 0.2); },
    aantrekken() { tone('triangle', 660, 660, 0.07, 0.1); tone('triangle', 990, 990, 0.12, 0.1, 0.07); },
    uittrekken() { tone('triangle', 880, 880, 0.07, 0.08); tone('triangle', 587, 587, 0.12, 0.08, 0.07); },
    hoek() { tone('square', 1400, 1400, 0.015, 0.04); },
    pauze() { tone('sine', 660, 440, 0.12, 0.12); },
    verder() { tone('sine', 440, 660, 0.12, 0.12); },

    // ---- vliegen ----
    go() { jingle([72, 76, 79], 0.09, 0.08, 'triangle', 0.12); },
    lanceer() { nz('bandpass', 300, 1800, 0.45, 0.35, 0.8, 0, 0.08); tone('triangle', 220, 520, 0.3, 0.08); },
    boing() { // veer: de toon wiebelt uit
      const c = A.ctx, t0 = c.currentTime;
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle';
      [160, 620, 300, 520, 360, 460, 400].forEach((f, i) => o.frequency.linearRampToValueAtTime(f, t0 + i * 0.07));
      g.gain.setValueAtTime(0.2, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
      o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + 0.55);
    },
    munt() {
      const now = performance.now();
      coinRun = now - coinLast < 450 ? Math.min(PENTA.length - 1, coinRun + 1) : 0;
      coinLast = now;
      const f = note(83 + PENTA[coinRun]);
      tone('square', f, f, 0.06, 0.035); tone('triangle', f * 1.5, f * 1.5, 0.22, 0.08, 0.05);
    },
    ballon() { nz('bandpass', 1500, 600, 0.06, 0.55, 1.5); tone('sine', 300, 1000, 0.3, 0.14, 0.03); },
    vogels() { for (let i = 0; i < 3; i++) tone('sine', 2600 + i * 200, 3600, 0.07, 0.07, i * 0.09); },
    stuiter(k = 0.5) { tone('sine', 130, 50, 0.22, 0.35 * k + 0.1); nz('lowpass', 700, 200, 0.14, 0.3 * k + 0.05); },
    beving(q = 0) {
      tone('sine', 70, 28, 0.9 + q * 0.4, 0.6);
      nz('lowpass', 400, 60, 1.3 + q * 0.5, 0.55, 1, 0, 0.02);
      nz('lowpass', 1500, 200, 0.4, 0.3);
    },
    vast() { SFX.stuiter(1); tone('square', 500, 160, 0.35, 0.05, 0.1); },
    ingegraven() { nz('lowpass', 1600, 250, 0.6, 0.35); SFX.stuiter(0.8); },
    botsing() {
      nz('bandpass', 900, 400, 0.3, 0.55, 0.8);
      tone('square', 220, 55, 0.22, 0.14);
      tone('triangle', 640, 600, 0.12, 0.1);
    },
    gesloopt() {
      SFX.botsing();
      nz('highpass', 3000, 400, 0.8, 0.3, 0.7, 0.05);
      for (let i = 0; i < 6; i++) tone('triangle', 300 + Math.random() * 500, 200, 0.1, 0.08, 0.1 + i * 0.07 + Math.random() * 0.04);
      jingle([72, 76, 79, 84], 0.08, 0.07, 'square', 0.1, 0.35);
    },
    kaboem() { nz('lowpass', 2500, 80, 1.3, 0.9, 0.7, 0, 0.003); tone('sine', 100, 28, 0.7, 0.7); },
    raketAan() { nz('bandpass', 250, 2200, 0.4, 0.35, 0.7, 0, 0.05); tone('sawtooth', 80, 160, 0.3, 0.06); },
    pang() { nz('lowpass', 3500, 150, 0.4, 0.75, 0.7, 0, 0.002); tone('sine', 160, 40, 0.3, 0.55); },
    los() { tone('sine', 900, 300, 0.25, 0.1); },
    ster(big) { // ting! een helder belletje, de grote ster met een sprankeltje erachteraan
      jingle(big ? [88, 93, 100] : [93], 0.06, 0.07, 'sine', big ? 0.18 : 0.12);
      tone('triangle', note(105), note(105), 0.08, 0.025, 0.02);
    },
    pufje() { // pff: een zacht zuchtje lucht, met een klein fluitje erin
      nz('bandpass', 2400, 700, 0.3, 0.35, 0.8, 0, 0.015);
      nz('highpass', 3500, 3500, 0.15, 0.08, 1, 0, 0.01);
      tone('sine', 620, 380, 0.18, 0.04);
    },
    plof() { nz('lowpass', 600, 150, 0.12, 0.35); tone('sine', 220, 90, 0.12, 0.2); },
    windstoot() { nz('bandpass', 500, 2600, 0.7, 0.4, 0.9, 0, 0.1); },
    parachute() { nz('lowpass', 1400, 300, 0.3, 0.35, 1, 0, 0.02); tone('sine', 140, 80, 0.25, 0.22); },
    turbo() { SFX.raketAan(); tone('sawtooth', 250, 1000, 0.45, 0.05); },
    plons() {
      nz('lowpass', 4500, 250, 0.8, 0.55, 0.8, 0, 0.003);
      for (let i = 0; i < 4; i++) tone('sine', 350 + Math.random() * 300, 900 + Math.random() * 400, 0.08, 0.06, 0.15 + i * 0.09);
    },
    zeebodem() { tone('sine', 90, 50, 0.35, 0.3); nz('lowpass', 300, 120, 0.3, 0.2); },
    plek() { jingle([79, 84, 88], 0.09, 0.06, 'sine', 0.3); }, // nieuwe omgeving / heel hoog
    maan() { jingle([84, 88, 91, 96, 100, 103], 0.08, 0.07, 'sine', 0.4); nz('highpass', 7000, 7000, 1, 0.04, 1, 0.1, 0.3); },

    // ---- uitslag ----
    regel() { tone('triangle', 1250, 1250, 0.07, 0.07); },
    tel() { // het totaal telt op: een regentje muntjes
      for (let i = 0; i < 9; i++) { const f = note(84 + PENTA[i]); tone('triangle', f, f, 0.08, 0.05, i * 0.075); }
    },
    fanfare() { jingle([67, 72, 76, 79, 0, 76, 79], 0.11, 0.08, 'square', 0.12); jingle([55, 60, 64, 67, 0, 64, 67], 0.11, 0.05, 'triangle', 0.12); },
    medaille() { jingle([76, 79, 84, 88], 0.09, 0.07, 'triangle', 0.15); jingle([96, 100, 103], 0.06, 0.035, 'sine', 0.3, 0.4); },
    // ---- extraatjes (js/extras.js en js/ending.js) ----
    hihi() { for (let i = 0; i < 4; i++) tone('square', 700 + i * 40, 980 + i * 40, 0.07, 0.04, i * 0.11); }, // gniffelende hyena (eindfilmpje)
    huh() { tone('sawtooth', 180, 360, 0.28, 0.05); tone('triangle', 260, 620, 0.32, 0.12, 0.04); }, // grote leeuw schrikt: "huh?!"
    schat() { jingle([72, 76, 79, 84], 0.08, 0.06, 'triangle', 0.15); jingle([88, 91, 96, 100, 103], 0.07, 0.05, 'sine', 0.35, 0.3); nz('highpass', 7000, 7000, 0.8, 0.05, 1, 0.3, 0.2); },
    stunt() { jingle([79, 83, 86, 91], 0.055, 0.06, 'square', 0.08); },
    combo() { jingle([84, 86, 88, 91, 93, 96], 0.045, 0.05, 'triangle', 0.15); nz('highpass', 6000, 9000, 0.5, 0.05, 1, 0, 0.1); },
    spuit() { nz('bandpass', 700, 2600, 0.55, 0.4, 0.7, 0, 0.04); nz('highpass', 3000, 6000, 0.4, 0.12, 1, 0.1); },
    dolfijn() { for (let i = 0; i < 5; i++) tone('sine', 2600 - i * 60, 1900, 0.045, 0.07, i * 0.055); },
    juich() { // gejuich en geklap van de grote leeuwen
      for (let i = 0; i < 14; i++) nz('bandpass', 1500 + Math.random() * 1500, 1200, 0.05, 0.25, 2, i * 0.11 + Math.random() * 0.05, 0.002);
      nz('bandpass', 900, 1400, 1.6, 0.18, 0.6, 0, 0.3);
      SFX.fanfare();
    },
  };

  // volume per geluidje, zodat beloningen (muntjes, fanfare) net zo goed te horen zijn als klappen
  const GAIN = {
    klik: 0.65, munt: 1.1, vogels: 2.2, ballon: 1.4, medaille: 2.4, plek: 2.2, regel: 2, tel: 1.3, fanfare: 2, // muntjes (munt, tel): wat zachter
    maan: 1.8, raketAan: 1.1, turbo: 1, // raket aan: was 1,8 en 1,6 (te luid)
    ster: 1.6, lanceer: 1.5, go: 1.8, windstoot: 1.6, los: 1.5, aantrekken: 1.4, uittrekken: 1.4,
    papierIn: 1.3, papierUit: 1.2, blad: 1.3, nee: 2, hoek: 1.5, kaboem: 0.8, pang: 0.85,
    huh: 1.8, schat: 2.2, stunt: 2, combo: 1.8, spuit: 1.4, dolfijn: 1.6, juich: 1.6,
  };

  // ---------- doorlopende geluiden: raket, over de schans glijden (geen wind: dat geruis was te veel) ----------
  let loopNodes = null;
  function makeLoops() {
    const c = A.ctx;
    const mk = (type, freq, q) => {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = A.noise; s.loop = true;
      f.type = type; f.frequency.value = freq; f.Q.value = q;
      g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(bus);
      s.start(0, Math.random() * 1.5);
      return { f, g };
    };
    const raket = mk('lowpass', 900, 1);
    // raket: ook een laag gebrom
    const ro = c.createOscillator(), rf = c.createBiquadFilter();
    ro.type = 'sawtooth'; ro.frequency.value = 55; rf.type = 'lowpass'; rf.frequency.value = 220;
    ro.connect(rf); rf.connect(raket.g); ro.start();
    const glij = mk('lowpass', 700, 0.8);
    loopNodes = { raket, glij };
  }
  const setLoop = (n, vol, freq) => {
    const t = A.ctx.currentTime;
    n.g.gain.setTargetAtTime(vol, t, 0.08);
    if (freq) n.f.frequency.setTargetAtTime(freq, t, 0.1);
  };

  function applyMute() {
    if (bus) bus.gain.setTargetAtTime(muted ? 0 : VOLUME, A.ctx.currentTime, 0.05);
    const b = document.getElementById('btn-sfx');
    if (b) { b.textContent = muted ? '🔈' : '🔊'; b.title = muted ? KH.t('Geluidjes aan') : KH.t('Geluidjes uit'); b.classList.toggle('off', muted); }
  }

  KH.sfx = {
    play(name, arg) {
      if (muted || !ready() || !SFX[name]) return;
      const main = bus, g = A.ctx.createGain(); // eigen volumeknopje voor dit ene geluidje
      g.gain.value = GAIN[name] || 1;
      g.connect(main);
      bus = g;
      try { SFX[name](arg); } finally { bus = main; }
    },
    // elke frame: raket (aan/uit), glij (0–1). Zonder argument: alles stil.
    loops({ raket = false, glij = 0 } = {}) {
      if (!ready()) return;
      if (!loopNodes) { if (!raket && !glij) return; makeLoops(); }
      setLoop(loopNodes.raket, raket ? 0.2 : 0); // raket brandt: was 0,45 (te luid)
      setLoop(loopNodes.glij, 0.3 * glij, 300 + 900 * glij);
    },
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      localStorage.setItem('kh-sfx-muted', muted ? '1' : '0');
      applyMute();
    },
    names: Object.keys(SFX),
  };

  // Alles waar je op kunt klikken klikt: knoppen, maar ook kaartjes, vakjes en spullen (alles waar de muis een
  // handje wordt). Niet de geluidsknopjes zelf. Losse acties (kopen, papier, bladeren) hebben daarnaast hun eigen geluid.
  window.addEventListener('click', (e) => {
    for (let el = e.target; el && el !== document.body && el.nodeType === 1; el = el.parentElement) {
      if (el.classList.contains('sound-btn') || el.disabled) return;
      if (el.tagName === 'BUTTON' || getComputedStyle(el).cursor === 'pointer') return KH.sfx.play('klik');
    }
  }, true);

  window.addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('button');
    b.id = 'btn-sfx';
    b.className = 'sound-btn';
    b.onclick = (e) => { e.stopPropagation(); A.unlock(); KH.sfx.toggle(); b.blur(); if (!muted) setTimeout(() => KH.sfx.play('klik'), 30); };
    document.body.appendChild(b);
    applyMute();
  });
})();
