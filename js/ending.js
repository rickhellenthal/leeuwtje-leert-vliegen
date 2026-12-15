// Eindfilmpje: speelt één keer per spel, de eerste keer dat je het IJspaleis sloopt (op de maan is er een eigen filmpje: moonfilm.js).
// Leeuwtje vliegt terug naar de Leeuwenrots. De grote leeuwen staan beneden met hun verrekijkers te kijken,
// schrikken zich een hoedje en juichen dan voor hem: leeuwen kunnen wél vliegen!
// Klik / spatie / Enter: naar de volgende zin. Esc slaat het over.
(function () {
  const D = KH.intro.decor;
  const { VW, VH, HORIZON, LEDGE, LION_K, ease } = D;
  const lerp = (a, b, u) => a + (b - a) * u;
  const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  // Tijdlijn (seconden)
  const FLY = [0.6, 4.0];   // Leeuwtje vliegt in een boog naar de rand van de rots
  const SHOCK = 2.3;        // de grote leeuwen zien hem en schrikken
  const CHEER = 4.6;        // … en gaan juichen (met confetti)
  const LINES = [
    [2.4, 'De grote leeuwen laten bijna hun verrekijkers vallen…'],
    [5.0, '"Leeuwen kunnen wél vliegen!"'],
    [8.8, 'Leeuwtje is de eerste vliegende leeuw van de hele savanne!'],
    [12.8, 'Einde! …of vlieg gewoon lekker verder.'],
  ];
  const END = 17;

  // de grote leeuwen beneden op de vlakte, naar de rots gekeerd
  const BIG = [
    { x: 880, y: 712, k: 1.55, seed: 1 },
    { x: 1050, y: 742, k: 1.75, seed: 2, mane: '#5a2a14' },
    { x: 1230, y: 702, k: 1.45, seed: 3, mane: '#9a5a22' },
  ];

  // Leeuwtjes vlucht: een boog van rechtsboven naar de rotsrand (kubische Bézier)
  const P = [[1900, 40], [1320, -120], [800, 120], [LEDGE.x, LEDGE.y]];
  const bez = (u, i) => (1 - u) ** 3 * P[0][i] + 3 * (1 - u) ** 2 * u * P[1][i] + 3 * (1 - u) * u * u * P[2][i] + u ** 3 * P[3][i];
  const bezD = (u, i) => 3 * (1 - u) ** 2 * (P[1][i] - P[0][i]) + 6 * (1 - u) * u * (P[2][i] - P[1][i]) + 3 * u * u * (P[3][i] - P[2][i]);

  function bigLions(ctx, t) {
    const pose = t < SHOCK ? 'peek' : t < CHEER ? 'shock' : 'cheer';
    for (const b of BIG) {
      ctx.save();
      ctx.translate(b.x, b.y);
      // schaduw
      ctx.fillStyle = 'rgba(60,30,10,0.25)'; ctx.beginPath(); ctx.ellipse(0, 2, 60 * b.k, 9 * b.k, 0, 0, Math.PI * 2); ctx.fill();
      ctx.scale(-b.k, b.k); // kijkt naar links, naar de rots
      // bij het gluren kijken ze schuin omhoog, de lucht in
      if (pose === 'peek') ctx.rotate(-0.08);
      KH.drawBigLion(ctx, { t: t + b.seed, pose, seed: b.seed, mane: b.mane });
      ctx.restore();
      if (pose === 'shock') {
        ctx.font = `bold ${Math.round(46 * b.k)}px system-ui, sans-serif`; ctx.textAlign = 'center';
        ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.fillStyle = '#d7362b';
        const y = b.y - 215 * b.k - Math.abs(Math.sin(t * 10)) * 8;
        ctx.strokeText('!', b.x - 20 * b.k, y); ctx.fillText('!', b.x - 20 * b.k, y);
      }
    }
  }

  function lion(ctx, t, looks) {
    const u = ease((t - FLY[0]) / (FLY[1] - FLY[0]));
    ctx.save();
    if (t < FLY[1]) {
      if (t < FLY[0]) { ctx.restore(); return; }
      // vliegend: neus in de vliegrichting (naar links, dus gespiegeld)
      const x = bez(u, 0), y = bez(u, 1), dx = bezD(u, 0), dy = bezD(u, 1);
      ctx.translate(x, y - 40);
      ctx.scale(-LION_K, LION_K);
      ctx.rotate(Math.atan2(dy, -dx) * 0.7);
      KH.drawLionFigure(ctx, { t, goggles: 1, wings: looks.wings, rocket: looks.rocket, boosting: u < 0.75, fast: true });
    } else {
      // geland op de rand, draait zich om naar de grote leeuwen en springt van blijdschap
      const since = t - FLY[1];
      const hop = since > 1.2 ? Math.abs(Math.sin(since * 6)) * 14 : Math.max(0, 1 - since * 4) * 10;
      ctx.translate(LEDGE.x, LEDGE.y - hop);
      ctx.scale(LION_K, LION_K);
      KH.drawLionFigure(ctx, { t, goggles: since < 1.5 ? 1 - since / 1.5 : 0, wings: looks.wings });
    }
    ctx.restore();
  }

  // confetti die van boven naar beneden dwarrelt
  function confetti(ctx, t) {
    if (t < CHEER) return;
    const k = t - CHEER;
    const cols = ['#d7362b', '#3a7ad9', '#f5c03b', '#3f9a4a', '#8a5ac8', '#ff8fc8'];
    for (let i = 0; i < 160; i++) {
      const sp = 90 + hash(i + 7) * 120;
      const fall = k * sp - hash(i + 3) * 900; // elk snippertje begint op een ander moment bovenaan
      if (fall < 0) continue;
      const y = (fall % 1100) - 60;
      const x = hash(i) * (VW + 200) - 100 + Math.sin(t * 2 + i) * 20;
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * (2 + hash(i + 9) * 4) + i);
      ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(-5, -3, 10, 6);
      ctx.restore();
    }
  }

  // camera: rustig een beetje inzoomen
  const SHOT_A = { cx: 820, cy: 470, h: 880 }, SHOT_B = { cx: 780, cy: 500, h: 760 };
  function drawScene(ctx, W, H, t, looks) {
    const u = ease(t / 12);
    const cam = { cx: lerp(SHOT_A.cx, SHOT_B.cx, u), cy: lerp(SHOT_A.cy, SHOT_B.cy, u), h: lerp(SHOT_A.h, SHOT_B.h, u) };
    const s = Math.max(H / cam.h, W / (cam.h * VW / VH));
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(s, s);
    ctx.translate(-cam.cx, -cam.cy);
    D.sky(ctx);
    D.clouds(ctx, t);
    D.farHills(ctx, t);
    D.plain(ctx, t);
    D.giraffe(ctx, t, 1340, HORIZON + 22, 0.9);
    D.acacia(ctx, t, 1460, HORIZON + 60, 1.2, 22);
    D.birds(ctx, t);
    D.rock(ctx, t);
    bigLions(ctx, t);
    lion(ctx, t, looks);
    confetti(ctx, t);
    ctx.restore();
    if (t < 0.8) { ctx.fillStyle = `rgba(0,0,0,${1 - ease(t / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  }

  // ---------- afspelen (ook gebruikt door het maanfilmpje, moonfilm.js) ----------
  // film = { lines: [[t, tekst]], end, draw(ctx, W, H, t, looks), cues: [[t, fn]] }
  let run = null;
  function build() {
    let el = document.getElementById('ending');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'ending';
    el.className = 'overlay hidden';
    el.innerHTML = `<canvas id="ending-canvas"></canvas>
      <div class="ending-note paper" id="ending-note"><p class="hand" id="ending-text"></p></div>
      <div class="intro-skip"><span class="keys-only">${KH.t('klik of spatie: verder · Esc: overslaan')}</span><span class="touch-only">${KH.t('tik: verder')}</span></div>`;
    document.body.appendChild(el);
    return el;
  }

  function playFilm(film, save, onDone) {
    const { lines: LINES, end: END, draw, cues = [] } = film;
    const el = build();
    const canvas = document.getElementById('ending-canvas');
    const note = document.getElementById('ending-note');
    const textEl = document.getElementById('ending-text');
    const ctx = canvas.getContext('2d');
    const looks = KH.looks(save);
    textEl.textContent = '';
    note.classList.remove('show');
    el.classList.remove('hidden', 'leaving');
    const start = performance.now();
    run = { t: 0, offset: 0, line: -1, done: false, cued: new Set() };

    const size = () => {
      const dpr = window.devicePixelRatio || 1, w = window.innerWidth, h = window.innerHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return [w, h];
    };
    function finish() {
      if (run.done) return;
      run.done = true;
      window.removeEventListener('keydown', onKey, true);
      el.removeEventListener('click', next);
      el.classList.add('leaving');
      const me = run;
      onDone && onDone();
      // pas verbergen als er intussen geen volgend filmpje is begonnen (eindfilmpje + maanfilmpje na elkaar)
      setTimeout(() => { if (run === me) el.classList.add('hidden'); }, 700);
    }
    // naar de volgende zin springen; na de laatste zin: klaar
    function next() {
      if (run.done) return;
      const nxt = LINES.find(([at]) => at > run.t + 0.05);
      if (nxt) run.offset += nxt[0] - run.t;
      else finish();
    }
    function onKey(e) {
      if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); }
      else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); e.stopPropagation(); next(); }
    }
    window.addEventListener('keydown', onKey, true);
    el.addEventListener('click', next);

    function frame(now) {
      if (run.done) return;
      run.t = (now - start) / 1000 + run.offset;
      const t = run.t;
      const [w, h] = size();
      draw(ctx, w, h, t, looks);
      cues.forEach(([at, fn], i) => { if (t >= at && !run.cued.has(i)) { run.cued.add(i); fn(); } });
      let line = -1;
      LINES.forEach(([at], i) => { if (t >= at) line = i; });
      if (line !== run.line) {
        run.line = line;
        if (line >= 0) {
          note.classList.remove('show'); void note.offsetWidth;
          textEl.textContent = KH.t(LINES[line][1]);
          note.classList.add('show');
        }
      }
      if (t >= END) { finish(); return; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  const sfx = (name) => () => KH.sfx && KH.sfx.play(name);
  const ENDING = { lines: LINES, end: END, draw: drawScene, cues: [[SHOCK, sfx('huh')], [CHEER, sfx('juich')]] };
  KH.playFilm = playFilm;
  KH.ending = { play: (save, onDone) => playFilm(ENDING, save, onDone), get playing() { return !!run && !run.done; } };
})();
