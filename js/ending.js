// Eindfilmpje: speelt één keer per spel, de eerste keer dat je het IJspaleis sloopt (op de maan is er een eigen filmpje: moonfilm.js).
// Leeuwtje vliegt terug naar de Leeuwenrots. De grote leeuwen staan beneden met hun verrekijkers te kijken,
// schrikken zich een hoedje en juichen dan voor hem: leeuwen kunnen wél vliegen!
// Daarna nog een stukje bij de puinhoop van het IJspaleis: de hyena van de Zwarte Markt pikt er de bouwtekeningen
// (vanaf nu te koop op de Zwarte Markt, zie KH.bonusShop en KH.marketUnlocked).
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
  // tweede stuk: de puinhoop van het IJspaleis (S2 = begin; de tijden in HY tellen vanaf S2)
  const S2 = 13.2;
  const HY = { peek: 2.2, grab: 4.6, duck: 7.2, run: 7.8 };
  const LINES = [
    [2.4, 'De grote leeuwen laten bijna hun verrekijkers vallen…'],
    [5.0, '"Leeuwen kunnen wél vliegen!"'],
    [8.8, 'Leeuwtje is de eerste vliegende leeuw van de hele savanne!'],
    [S2 + 0.2, 'Maar intussen, bij de puinhoop van het IJspaleis…'],
    [S2 + HY.grab + 0.2, '"Hehehe… bouwtekeningen van een reuzenschans en een monstertank! Die zijn wat waard."'],
    [S2 + 8.4, 'Hé! Waar gaat die hyena met die tekeningen naartoe?'],
    [S2 + 12.4, 'Einde! …of toch niet?'],
  ];
  const END = S2 + 17;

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

  // ---------- tweede stuk: de hyena pikt de bouwtekeningen uit de puinhoop van het IJspaleis ----------
  // De hyena is dezelfde als op de Zwarte Markt (het plaatje uit index.html). Hij komt achter een stuk muur
  // omhoog, kijkt of niemand hem ziet, pakt de opgerolde tekeningen in zijn bek en sluipt weg.
  let hyenaImg = null;
  function hyenaPic() {
    if (hyenaImg) return hyenaImg;
    const svg = document.querySelector('#market .mk-hyena');
    hyenaImg = new Image();
    if (svg) {
      const src = svg.outerHTML.replace('<svg', svg.outerHTML.includes('xmlns=') ? '<svg' : '<svg xmlns="http://www.w3.org/2000/svg"');
      hyenaImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
    }
    return hyenaImg;
  }
  let palaceR = null; // tekent het kapotte IJspaleis (draw.js)
  const WALL = { x0: 520, x1: 790, top: 486, base: 619 }; // het stuk muur waar de hyena achter zit
  const HYW = 200, HYH = 250, HYX = 655; // plaatje van de hyena: breedte, hoogte, midden
  const easeIO = (u) => ease(Math.max(0, Math.min(1, u)));

  // opgerolde bouwtekening: blauw papier met witte lijntjes en een rood touwtje
  function blueprintRoll(ctx, x, y, rot, glow) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    if (glow > 0) { // glinstering: kijk, hier ligt iets!
      ctx.fillStyle = `rgba(255,250,200,${glow})`;
      for (const [sx, sy, r] of [[-30, -22, 9], [34, -16, 6]]) {
        ctx.beginPath(); ctx.moveTo(sx, sy - r); ctx.lineTo(sx + r * 0.25, sy); ctx.lineTo(sx, sy + r); ctx.lineTo(sx - r * 0.25, sy); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(sx - r, sy); ctx.lineTo(sx, sy + r * 0.25); ctx.lineTo(sx + r, sy); ctx.lineTo(sx, sy - r * 0.25); ctx.closePath(); ctx.fill();
      }
    }
    ctx.lineWidth = 3; ctx.strokeStyle = '#14223e';
    ctx.fillStyle = '#2f62b8'; ctx.beginPath(); ctx.roundRect(-46, -11, 92, 22, 4); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.5;
    for (const lx of [-30, -14, 10, 26]) { ctx.beginPath(); ctx.moveTo(lx, -8); ctx.lineTo(lx + 4, 8); ctx.stroke(); }
    ctx.fillStyle = '#e8eef8'; ctx.strokeStyle = '#14223e'; ctx.lineWidth = 2.5;
    for (const ex of [-46, 46]) { ctx.beginPath(); ctx.ellipse(ex, 0, 5, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = '#c8302a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-4, -11); ctx.lineTo(-4, 11); ctx.stroke();
    ctx.restore();
  }

  function drawScene2(ctx, W, H, t) {
    const k = t - S2;
    const s = Math.max(W / VW, H / VH) * 1.2; // iets ingezoomd op de muur, en hoger in beeld (onderaan komt het tekstbriefje)
    ctx.save();
    ctx.translate(W / 2, H * 0.42); ctx.scale(s, s); ctx.translate(-760, -500);
    // avondlucht met sterretjes
    const sky = ctx.createLinearGradient(0, 0, 0, 600);
    sky.addColorStop(0, '#1b2150'); sky.addColorStop(0.7, '#5a5a9a'); sky.addColorStop(1, '#b58fb8');
    ctx.fillStyle = sky; ctx.fillRect(-200, -200, VW + 400, 800);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(255,255,240,${0.4 + 0.5 * Math.abs(Math.sin(t * 1.5 + i))})`;
      ctx.fillRect(hash(i + 50) * VW, hash(i + 90) * 380, 2.5, 2.5);
    }
    // zee
    ctx.fillStyle = '#1f3b5c'; ctx.fillRect(-200, 600, VW + 400, 500);
    ctx.strokeStyle = 'rgba(160,200,240,0.25)'; ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) { const y = 625 + i * 24, x = ((hash(i + 3) * VW + t * 20 * (i % 2 ? 1 : -1)) % (VW + 200)) - 100; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 80, y); ctx.stroke(); }
    // de ijsschots met de brokken van het paleis
    if (!palaceR && KH.Renderer) palaceR = Object.create(KH.Renderer.prototype);
    if (palaceR) { palaceR.ctx = ctx; palaceR.drawIcePalace(800, 640, 700, 520, 1, true); }
    // rechts nog een stomp van een toren
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#5a8fb0'; ctx.lineWidth = 5;
    ctx.fillStyle = '#dff1fa';
    ctx.beginPath(); ctx.moveTo(900, 619); ctx.lineTo(900, 450); ctx.lineTo(930, 470); ctx.lineTo(955, 430); ctx.lineTo(985, 462); ctx.lineTo(1010, 445); ctx.lineTo(1010, 619); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#a9d8ef'; ctx.fillRect(968, 466, 30, 150);

    // de hyena: omhoog, rondkijken, pakken, weer weg
    const up = easeIO((k - HY.peek) / 0.8) - easeIO((k - HY.duck) / 0.5);
    const hyTop = 560 - up * 235;
    const look = k > HY.peek + 0.8 && k < HY.grab ? Math.sin((k - HY.peek - 0.8) * 3.2) : 0; // links, rechts kijken
    const held = k >= HY.grab;
    const grabU = easeIO((k - HY.grab) / 0.35);
    const mouth = [HYX + look * 14, hyTop + HYH * 0.54];
    ctx.save();
    ctx.beginPath(); ctx.rect(WALL.x0 - 40, -200, WALL.x1 - WALL.x0 + 80, WALL.base + 200 - 20); ctx.clip(); // onder de muur blijft hij verstopt
    const img = hyenaPic();
    if (up > 0.01 && img.complete && img.naturalWidth) {
      ctx.save(); ctx.translate(HYX + look * 14, hyTop + HYH); ctx.rotate(look * 0.06);
      ctx.drawImage(img, -HYW / 2, -HYH, HYW, HYH);
      ctx.restore();
    }
    if (held && up > 0.01) blueprintRoll(ctx, lerp(735, mouth[0], grabU), lerp(474, mouth[1], grabU), lerp(0.05, -0.08, grabU), 0);
    ctx.restore();
    // het stuk muur, ervóór
    ctx.fillStyle = '#dff1fa'; ctx.strokeStyle = '#5a8fb0'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(WALL.x0, WALL.base); ctx.lineTo(WALL.x0, WALL.top + 22); ctx.lineTo(560, WALL.top); ctx.lineTo(610, WALL.top + 14);
    ctx.lineTo(670, WALL.top - 6); ctx.lineTo(730, WALL.top + 10); ctx.lineTo(WALL.x1, WALL.top + 2); ctx.lineTo(WALL.x1, WALL.base); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(90,143,176,0.35)'; ctx.lineWidth = 2.5;
    for (let r = 1; r < 4; r++) { const y = WALL.base - r * 30; ctx.beginPath(); ctx.moveTo(WALL.x0, y); ctx.lineTo(WALL.x1, y); ctx.stroke(); }
    // de tekeningen liggen eerst bovenop de muur en glinsteren
    if (!held) blueprintRoll(ctx, 735, 474, 0.05, 0.5 + 0.5 * Math.sin(t * 5));
    // wegsluipen: sneeuwwolkjes die naar rechts gaan, en een gniffel
    if (k > HY.run) {
      const r = k - HY.run;
      for (let i = 0; i < 7; i++) {
        const age = r - i * 0.22;
        if (age < 0 || age > 1.4) continue;
        const px = WALL.x1 + 20 + i * 90, py = 612 - age * 20;
        ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - age / 1.4)})`;
        ctx.beginPath(); ctx.arc(px, py, 14 + age * 18, 0, Math.PI * 2); ctx.fill();
      }
      if (r < 3) {
        ctx.font = 'bold 40px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.lineWidth = 6; ctx.strokeStyle = '#1b2150'; ctx.fillStyle = '#f5c03b';
        const tx = WALL.x1 + 60 + r * 220, ty = 540 - Math.abs(Math.sin(r * 9)) * 14;
        ctx.globalAlpha = Math.min(1, (3 - r) * 2);
        ctx.strokeText(KH.t('hihihi!'), tx, ty); ctx.fillText(KH.t('hihihi!'), tx, ty);
        ctx.globalAlpha = 1;
      }
    }
    // dwarrelende sneeuw
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) {
      const y = ((t * (30 + hash(i + 11) * 40) + hash(i + 4) * 900) % 920) - 10;
      const x = hash(i) * VW + Math.sin(t + i) * 15;
      ctx.beginPath(); ctx.arc(x, y, 2 + hash(i + 2) * 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    if (k < 0.6) { ctx.fillStyle = `rgba(0,0,0,${1 - ease(k / 0.6)})`; ctx.fillRect(0, 0, W, H); }
  }

  // het hele eindfilmpje: eerst de Leeuwenrots, dan (na een overgang naar zwart) de puinhoop van het IJspaleis
  function drawEnding(ctx, W, H, t, looks) {
    if (t >= S2) { drawScene2(ctx, W, H, t); return; }
    drawScene(ctx, W, H, t, looks);
    if (t > S2 - 0.5) { ctx.fillStyle = `rgba(0,0,0,${ease((t - S2 + 0.5) / 0.5)})`; ctx.fillRect(0, 0, W, H); }
  }

  // ---------- afspelen (ook gebruikt door het maanfilmpje, moonfilm.js) ----------
  // film = { lines: [[t, tekst of () => tekst]], end, draw(ctx, W, H, t, looks), cues: [[t, fn]] }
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
          const txt = LINES[line][1]; // tekst, of een functie (een zin met iets dat pas tijdens het filmpje bekend is)
          textEl.textContent = typeof txt === 'function' ? txt() : KH.t(txt);
          note.classList.add('show');
        }
      }
      if (t >= END) { finish(); return; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  const sfx = (name) => () => KH.sfx && KH.sfx.play(name);
  const ENDING = { lines: LINES, end: END, draw: drawEnding, cues: [[SHOCK, sfx('huh')], [CHEER, sfx('juich')], [S2 + HY.grab, sfx('hihi')], [S2 + HY.run, sfx('hihi')]] };
  KH.playFilm = playFilm;
  KH.ending = { play: (save, onDone) => playFilm(ENDING, save, onDone), get playing() { return !!run && !run.done; } };
})();
