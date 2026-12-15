// Intro bij een nieuw spel: Leeuwtje staat boven op de rots en kijkt uit over de savanne.
// Hij zet zijn vliegbril op, legt een papiertje op de grond om een plan te maken, en de camera
// zoomt in op het briefje (dat op de grond ligt): "Een spelletje speciaal voor Finn..." Daarna begint het spel (de werkplaats).
// Klik / spatie / Enter: naar het briefje springen, nog eens = verder. Esc slaat alles over.
(function () {
  const { rng, shape, line, hatch, ellipsePts } = KH.sketchKit;
  const TEXT = KH.t('Een spelletje speciaal voor Finn...');

  // Het decor in "decor-pixels" (1600 × 900); het canvas toont daar een uitsnede van (de camera).
  const VW = 1600, VH = 900;
  const HORIZON = 590;
  const LEDGE = { x: 505, y: 392 };                      // waar Leeuwtje staat (buik op de rotsrand)
  const LION_K = 2.6;                                     // Leeuwtje ± 56 ontwerp-eenheden → ± 145 decor-pixels
  const PAPER = { x: 612, y: 394, w: 46, d: 13 };          // waar het briefje op de rots komt te liggen

  // Tijdlijn (seconden)
  const T = {
    fadeIn: 1.0,
    zoomHead: [3.6, 5.0],   // camera naar Leeuwtje toe
    goggles: [5.2, 5.9],    // bril over de ogen
    paper: [6.6, 8.2],      // briefje dwarrelt op de grond
    zoomPaper: [8.7, 10.0], // camera duikt op het briefje
    note: 9.7,              // briefje op de grond (html) verschijnt
  };
  const TYPE_SPEED = 0.075; // seconden per letter

  const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  const phase = (t, [a, b]) => ease((t - a) / (b - a));
  const lerp = (a, b, u) => a + (b - a) * u;

  // Vaste schetsstijl voor het decor (iets dunnere lijnen dan Leeuwtje)
  const STYLE = { ink: '#2a1d14', lw: 2.2, j: 1.2, passes: 2 };
  const pen = (seed, t) => ({ r: rng(seed * 97 + (Math.floor(t * 6) % 3)), style: STYLE }); // lijnen 'koken' een beetje

  // ---------- decor ----------
  function sky(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
    g.addColorStop(0, '#f3b25e');
    g.addColorStop(0.55, '#f8d38c');
    g.addColorStop(1, '#fcebbf');
    ctx.fillStyle = g; ctx.fillRect(-VW, -VH, VW * 3, HORIZON + VH);
    // zon die net boven de horizon hangt
    const sx = 1180, sy = 470;
    const glow = ctx.createRadialGradient(sx, sy, 40, sx, sy, 380);
    glow.addColorStop(0, 'rgba(255,246,214,0.9)'); glow.addColorStop(1, 'rgba(255,246,214,0)');
    ctx.fillStyle = glow; ctx.fillRect(sx - 400, sy - 400, 800, 800);
    ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(sx, sy, 78, 0, Math.PI * 2); ctx.fill();
  }

  function clouds(ctx, t) {
    ctx.fillStyle = 'rgba(255,250,235,0.75)';
    for (const [x0, y, s] of [[260, 150, 1], [900, 110, 1.3], [1420, 210, 0.9]]) {
      // drijven langzaam naar rechts; op het titelscherm (dat lang open kan staan) komen ze links weer binnen
      const x = ((x0 + t * 6 * s + 300) % (VW + 700)) - 300;
      for (const [dx, dy, r] of [[0, 0, 34], [38, -14, 40], [80, 2, 30], [40, 10, 34]]) {
        ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, r * s * 1.3, r * s * 0.7, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function farHills(ctx, t) {
    const S = pen(3, t);
    const pts = [[-200, HORIZON + 10]];
    for (let x = -200; x <= VW + 200; x += 90) pts.push([x, HORIZON - 30 - 26 * Math.sin(x / 210) - 14 * Math.sin(x / 77)]);
    pts.push([VW + 200, HORIZON + 10]);
    shape(ctx, S, pts, '#d9b07a', { ink: 'rgba(90,60,30,0.35)', lw: 1.5 });
  }

  function plain(ctx, t) {
    const g = ctx.createLinearGradient(0, HORIZON - 10, 0, VH);
    g.addColorStop(0, '#e6bd6a'); g.addColorStop(1, '#c9953f');
    ctx.fillStyle = g; ctx.fillRect(-VW, HORIZON - 12, VW * 3, VH * 2);
    // grassprietjes, die zachtjes meewaaien
    const r = rng(77);
    ctx.strokeStyle = 'rgba(120,80,30,0.45)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 420; i++) {
      const x = r() * (VW + 400) - 200, y = HORIZON + Math.pow(r(), 1.6) * (VH - HORIZON + 40);
      const h = 4 + (y - HORIZON) * 0.06, sway = Math.sin(t * 1.6 + x * 0.02) * h * 0.25;
      ctx.moveTo(x, y); ctx.lineTo(x + sway - h * 0.2, y - h);
      ctx.moveTo(x + 2, y); ctx.lineTo(x + 2 + sway + h * 0.2, y - h * 0.8);
    }
    ctx.stroke();
  }

  // Acacia: dunne stam en een platte, brede kruin
  function acacia(ctx, t, x, y, s, seed) {
    const S = pen(seed, t);
    line(ctx, S, [[x, y], [x - 2 * s, y - 30 * s], [x - 14 * s, y - 52 * s]], 3 * s);
    line(ctx, S, [[x - 2 * s, y - 30 * s], [x + 16 * s, y - 50 * s]], 2.4 * s);
    const crown = [];
    for (let i = 0; i <= 14; i++) {
      const a = Math.PI + (i / 14) * Math.PI;
      crown.push([x + Math.cos(a) * 46 * s, y - 56 * s + Math.sin(a) * 13 * s * (i % 2 ? 1 : 0.8)]);
    }
    crown.push([x + 40 * s, y - 50 * s], [x - 40 * s, y - 50 * s]);
    shape(ctx, S, crown, '#7c8a3c', { lw: 1.6 * Math.min(1, s + 0.3) });
  }

  // Giraf in de verte: een klein silhouet dat langzaam voorbij wandelt
  function giraffe(ctx, t, x, y, s) {
    x += t * 7;
    const step = Math.sin(t * 2.4) * 2 * s;
    ctx.fillStyle = 'rgba(120,78,36,0.8)';
    ctx.beginPath(); ctx.ellipse(x, y - 30 * s, 13 * s, 7 * s, -0.1, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,78,36,0.8)'; ctx.lineCap = 'round';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(x - 9 * s, y - 28 * s); ctx.lineTo(x - 9 * s + step, y);
    ctx.moveTo(x - 4 * s, y - 28 * s); ctx.lineTo(x - 4 * s - step, y);
    ctx.moveTo(x + 6 * s, y - 28 * s); ctx.lineTo(x + 6 * s - step, y);
    ctx.moveTo(x + 10 * s, y - 28 * s); ctx.lineTo(x + 10 * s + step, y);
    ctx.stroke();
    ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.moveTo(x + 10 * s, y - 33 * s); ctx.lineTo(x + 20 * s, y - 62 * s); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x + 23 * s, y - 63 * s, 6 * s, 3.2 * s, 0.3, 0, Math.PI * 2); ctx.fill();
  }

  function birds(ctx, t) {
    ctx.strokeStyle = 'rgba(60,40,25,0.75)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (const [x0, y0, ph] of [[700, 200, 0], [740, 225, 1.3], [780, 190, 2.1]]) {
      const x = x0 + t * 38, y = y0 + Math.sin(t * 0.8 + ph) * 8;
      const f = Math.sin(t * 7 + ph) * 5;
      ctx.beginPath(); ctx.moveTo(x - 10, y - f); ctx.quadraticCurveTo(x - 4, y - 4, x, y); ctx.quadraticCurveTo(x + 4, y - 4, x + 10, y - f); ctx.stroke();
    }
  }

  // De grote rots links, met een overhangende rand waar Leeuwtje op staat
  function rock(ctx, t) {
    const S = pen(11, t);
    const body = [
      [-260, VH + 60], [-260, 300], [-120, 260], [40, 300], [180, 330], [330, 360],
      [470, 386], [600, 392], [690, 398], [712, 410], [680, 428], [600, 446], [560, 480],
      [600, 560], [640, 660], [700, 760], [760, VH + 60],
    ];
    shape(ctx, S, body, '#a8805a', { lw: 2.6 });
    // schaduwkant onder de overhang en langs de rechterflank
    ctx.save();
    ctx.beginPath(); body.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
    ctx.fillStyle = 'rgba(80,45,20,0.28)';
    ctx.beginPath(); ctx.moveTo(712, 410); ctx.lineTo(560, 480); ctx.lineTo(760, VH + 60); ctx.lineTo(420, VH + 60); ctx.lineTo(430, 470); ctx.closePath(); ctx.fill();
    ctx.restore();
    hatch(ctx, S, [[540, 440], [700, 420], [760, VH], [480, VH]], 430, { gap: 7, alpha: 0.25 });
    // barsten en richels
    line(ctx, S, [[120, 380], [200, 420], [230, 500]], 1.8);
    line(ctx, S, [[330, 430], [380, 470], [360, 560], [420, 640]], 1.8);
    line(ctx, S, [[40, 560], [140, 600], [180, 700]], 1.6);
    line(ctx, S, [[480, 420], [560, 430]], 1.4);
    // pluk gras op de rand
    ctx.strokeStyle = '#6b6a2a'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath();
    for (const gx of [250, 262, 274, 410, 420, 668]) {
      const gy = gx < 300 ? 345 : gx < 500 ? 378 : 397, sway = Math.sin(t * 2 + gx) * 2;
      ctx.moveTo(gx, gy); ctx.lineTo(gx - 4 + sway, gy - 14);
      ctx.moveTo(gx, gy); ctx.lineTo(gx + 5 + sway, gy - 12);
    }
    ctx.stroke();
  }

  // Het briefje: dwarrelt van Leeuwtjes poot naar de rots en ligt daar plat (in perspectief).
  // u: 0 = nog in de lucht bij zijn kop, 1 = plat op de grond
  function paper(ctx, t, u) {
    if (u <= 0) return;
    const fall = ease(u);
    const x = lerp(565, PAPER.x, fall) + Math.sin(u * Math.PI * 3) * 22 * (1 - u);
    const y = lerp(345, PAPER.y, fall * fall);
    const tilt = Math.sin(u * Math.PI * 3.5) * 0.6 * (1 - u);
    const flat = lerp(0.9, 0, ease((u - 0.55) / 0.45)); // rechtop → plat
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    const hw = PAPER.w / 2, hd = lerp(PAPER.w * 0.65, PAPER.d, 1 - flat);
    // licht scheef in perspectief: achterrand iets smaller
    const q = [[-hw * 0.86, -hd], [hw * 0.86, -hd - 1], [hw, 0], [-hw, 1]];
    ctx.fillStyle = 'rgba(40,20,5,0.25)';
    if (u >= 1) { ctx.beginPath(); ctx.ellipse(0, 2, hw + 4, 4, 0, 0, Math.PI * 2); ctx.fill(); }
    const S = { r: rng(5 + (Math.floor(t * 6) % 3)), style: { ink: '#3a2a1c', lw: 1.2, j: 0.4, passes: 1, sharp: true } }; // rechte hoeken: een echt papiertje
    shape(ctx, S, q, '#fbf7ec');
    // lijntjes van het schrijfpapier
    ctx.strokeStyle = 'rgba(80,120,170,0.5)'; ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let i = 1; i < 4; i++) { const yy = -hd + (hd * i) / 4; ctx.moveTo(-hw * 0.85, yy); ctx.lineTo(hw * 0.85, yy); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(215,80,70,0.6)';
    ctx.beginPath(); ctx.moveTo(-hw * 0.62, -hd); ctx.lineTo(-hw * 0.68, 0); ctx.stroke();
    ctx.restore();
  }

  function lion(ctx, t, goggles) {
    ctx.save();
    ctx.translate(LEDGE.x, LEDGE.y);
    ctx.scale(LION_K, LION_K);
    // rustig ademhalen
    ctx.translate(0, -Math.sin(t * 2) * 0.4);
    KH.drawLionFigure(ctx, { t, goggles });
    ctx.restore();
  }

  // ---------- camera ----------
  // Uitsnede: midden (cx, cy) en hoeveel decor-pixels er in de hoogte passen (h).
  const SHOTS = {
    wide: { cx: 800, cy: 450, h: 900 },
    wideIn: { cx: 760, cy: 430, h: 800 },
    lion: { cx: 560, cy: 350, h: 300 },
    ground: { cx: 585, cy: 365, h: 260 },
    paper: { cx: PAPER.x, cy: PAPER.y - PAPER.d / 2, h: 34 },
  };
  function camera(t) {
    const mix = (a, b, u) => ({ cx: lerp(a.cx, b.cx, u), cy: lerp(a.cy, b.cy, u), h: Math.exp(lerp(Math.log(a.h), Math.log(b.h), u)) });
    let c = mix(SHOTS.wide, SHOTS.wideIn, ease(t / T.zoomHead[0]));
    c = mix(c, SHOTS.lion, phase(t, T.zoomHead));
    c = mix(c, SHOTS.ground, phase(t, [T.paper[0], T.paper[1] + 0.3]));
    c = mix(c, SHOTS.paper, phase(t, T.zoomPaper));
    return c;
  }

  // Titelscherm: Leeuwtje op de rotsrand met zijn vliegbril al op (still = true). De camera schuift zo dat hij
  // links naast het titelpapier staat (midden in de vrije ruimte links), niet erachter.
  const TITLE_H = 680;      // decor-pixels in de hoogte
  const TITLE_PAPER = 780;  // breedte van het titelpapier op het scherm (± .title-panel)
  function titleShot(W, H) {
    const s = Math.max(H / TITLE_H, W / (TITLE_H * VW / VH));
    const target = Math.max(150, (W - TITLE_PAPER) / 4);        // waar Leeuwtje op het scherm moet staan (x)
    const cx = Math.min(1000, Math.max(560, LEDGE.x + 40 - (target - W / 2) / s)); // binnen het decor blijven
    return { cx, cy: 432, h: TITLE_H };
  }

  function drawScene(ctx, W, H, t, still = false) {
    const cam = still ? titleShot(W, H) : camera(t);
    // altijd het hele scherm vullen: past de breedte niet, dan bepaalt de breedte de schaal
    const s = Math.max(H / cam.h, W / (cam.h * VW / VH));
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(s, s);
    ctx.translate(-cam.cx, -cam.cy);
    sky(ctx);
    clouds(ctx, t);
    farHills(ctx, t);
    plain(ctx, t);
    giraffe(ctx, t, 980, HORIZON + 22, 0.9);
    giraffe(ctx, t, 1040, HORIZON + 30, 0.75);
    acacia(ctx, t, 880, HORIZON + 40, 0.9, 21);
    acacia(ctx, t, 1330, HORIZON + 70, 1.3, 22);
    acacia(ctx, t, 1530, HORIZON + 20, 0.7, 23);
    birds(ctx, t);
    rock(ctx, t);
    lion(ctx, t, still ? 1 : phase(t, T.goggles));
    if (!still) paper(ctx, t, (t - T.paper[0]) / (T.paper[1] - T.paper[0]));
    ctx.restore();
    // zwart → beeld aan het begin
    if (!still && t < T.fadeIn) { ctx.fillStyle = `rgba(0,0,0,${1 - ease(t / T.fadeIn)})`; ctx.fillRect(0, 0, W, H); }
  }

  // ---------- afspelen ----------
  let run = null;

  function play(onDone) {
    const el = document.getElementById('intro');
    const canvas = document.getElementById('intro-canvas');
    const note = document.getElementById('intro-note');
    const textEl = document.getElementById('intro-text');
    const ctx = canvas.getContext('2d');
    textEl.textContent = '';
    note.classList.remove('show');
    el.classList.remove('hidden', 'leaving', 'on-note', 'typed');
    const start = performance.now();
    run = { t: 0, offset: 0, typed: 0, done: false, noteAt: null, typedAt: null };

    function size() {
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth, h = window.innerHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return [w, h];
    }

    function finish() {
      if (run.done) return;
      run.done = true;
      window.removeEventListener('keydown', onKey, true);
      el.removeEventListener('click', onClick);
      el.classList.add('leaving');
      onDone && onDone();
      setTimeout(() => el.classList.add('hidden'), 700);
    }
    // eerst naar het briefje springen, dan de tekst afmaken, dan verder
    function next() {
      if (run.done) return;
      if (run.noteAt == null) run.offset += Math.max(0, T.note - run.t);
      else if (run.typed < TEXT.length) run.typed = TEXT.length;
      else finish();
    }
    function onKey(e) {
      if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); }
      else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); e.stopPropagation(); next(); }
    }
    function onClick() { next(); }
    window.addEventListener('keydown', onKey, true);
    el.addEventListener('click', onClick);

    function frame(now) {
      if (run.done) return;
      run.t = (now - start) / 1000 + run.offset;
      const t = run.t;
      if (t < T.note + 0.6) { const [w, h] = size(); drawScene(ctx, w, h, Math.min(t, T.zoomPaper[1])); }
      if (t >= T.note && run.noteAt == null) {
        run.noteAt = t;
        el.classList.add('on-note');
        note.classList.add('show');
      }
      if (run.noteAt != null) {
        const n = Math.max(run.typed, Math.min(TEXT.length, Math.floor((t - run.noteAt - 0.5) / TYPE_SPEED)));
        if (n !== run.typed || textEl.textContent.length !== n) { run.typed = n; textEl.textContent = TEXT.slice(0, n); }
        if (run.typed >= TEXT.length) {
          if (run.typedAt == null) { run.typedAt = t; el.classList.add('typed'); }
          if (t - run.typedAt > 3.2) { finish(); return; } // even laten staan, dan vanzelf verder
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Achtergrond van het titelscherm: hetzelfde decor, rustig bewegend (wolken, gras, ademhalen).
  // Tekent alleen als het titelscherm open is, en hooguit 30 keer per seconde.
  function titleBackdrop() {
    const canvas = document.getElementById('title-bg');
    const title = document.getElementById('title');
    if (!canvas || !title) return;
    const ctx = canvas.getContext('2d');
    const t0 = performance.now();
    let last = 0;
    function frame(now) {
      requestAnimationFrame(frame);
      if (title.classList.contains('hidden') || now - last < 1000 / 30) return;
      last = now;
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawScene(ctx, w, h, (now - t0) / 1000 + 5, true);
    }
    requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', titleBackdrop);
  else titleBackdrop();

  // het decor deelt hij met het eindfilmpje (js/ending.js)
  const decor = { sky, clouds, farHills, plain, acacia, giraffe, birds, rock, VW, VH, HORIZON, LEDGE, LION_K, ease };
  KH.intro = { play, decor, get playing() { return !!run && !run.done; } };
})();
