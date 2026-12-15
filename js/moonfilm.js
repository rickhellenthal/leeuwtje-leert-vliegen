// Maanfilmpje: speelt één keer per spel, de eerste keer dat je op de maan landt.
// Leeuwtje daalt in zijn ruimtepak af naar de maan, maakt een paar trage maansprongen, plant zijn vlag met een
// leeuwenpootje en kijkt naar de aarde. Daar zien de grote leeuwen het door hun verrekijker… en vallen bijna om.
// Afspelen, doorklikken en overslaan gaat net als bij het eindfilmpje (KH.playFilm in ending.js).
(function () {
  const D = KH.intro.decor;
  const { VW, VH, LION_K, ease } = D;
  const lerp = (a, b, u) => a + (b - a) * u;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const INK = '#1d140e';
  const TAU = Math.PI * 2;

  // Tijdlijn (seconden)
  const DESCEND = [0.4, 3.8];        // afdalen met de raket aan
  const HOPS = [5.2, 9.2];           // twee trage maansprongen naar rechts
  const FLAG = 9.6;                  // vlag in de grond
  const VIEW = [12.6, 16.4];         // door de verrekijker: de grote leeuwen op aarde
  const LINES = [
    [1.0, 'Leeuwtje zet de landing in…'],
    [4.2, 'Geland. Op de MAAN!'],
    [6.4, 'Hier ben je zo licht als een veertje: hop… hoooop…'],
    [9.9, 'Een vlag met een leeuwenpootje: Leeuwtje was hier!'],
    [12.8, 'En ver weg, op aarde, vallen de grote leeuwen bijna om…'],
  ];
  const END = 18.5;

  const GROUND = 690;                // hoogte van het maanoppervlak (decor-pixels)
  const LAND_X = 640;
  const HOP_TO = [860, 1060];        // waar de sprongen landen
  const FLAG_X = 1330;

  // ---------- decor ----------
  function sky(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, GROUND);
    g.addColorStop(0, '#05060f'); g.addColorStop(1, '#141a33');
    ctx.fillStyle = g; ctx.fillRect(-400, -400, VW + 800, GROUND + 400);
  }
  function stars(ctx, t) {
    for (let i = 0; i < 150; i++) {
      const x = hash(i) * (VW + 400) - 200, y = hash(i + 50) * (GROUND - 40) - 200;
      const tw = 0.55 + 0.45 * Math.sin(t * (1 + hash(i + 9) * 2) + i);
      const r = 0.8 + hash(i + 3) * 1.8;
      ctx.fillStyle = `rgba(255,255,240,${tw})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
  }
  // de aarde: blauw met groene landjes en witte wolken, de rechterkant in de schaduw
  function earth(ctx, t, x, y, r) {
    ctx.save();
    const glow = ctx.createRadialGradient(x, y, r * 0.9, x, y, r * 1.5);
    glow.addColorStop(0, 'rgba(120,190,255,0.35)'); glow.addColorStop(1, 'rgba(120,190,255,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, r * 1.5, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.save(); ctx.clip();
    ctx.fillStyle = '#2f7fd0'; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    const spin = (t * 6) % (r * 4);
    ctx.fillStyle = '#5aa83f';
    for (const [dx, dy, w, h] of [[-0.5, -0.3, 0.45, 0.32], [0.3, 0.1, 0.35, 0.5], [-0.1, 0.55, 0.3, 0.18], [1.4, -0.2, 0.4, 0.3]]) {
      const cx = x + ((dx * r + spin + r * 2) % (r * 4)) - r * 2;
      ctx.beginPath(); ctx.ellipse(cx, y + dy * r, w * r, h * r, 0.4, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#d8b071';
    ctx.beginPath(); ctx.ellipse(x + ((0.3 * r + spin + r * 2) % (r * 4)) - r * 2 + 0.1 * r, y - 0.05 * r, 0.16 * r, 0.12 * r, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = r * 0.09; ctx.lineCap = 'round';
    for (const [dx, dy, a] of [[-0.2, -0.6, 0.6], [0.4, 0.45, 0.9], [-0.6, 0.2, 0.5]]) {
      ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, r * 0.32, -a, a * 0.6); ctx.stroke();
    }
    const sh = ctx.createLinearGradient(x - r * 0.2, 0, x + r, 0);
    sh.addColorStop(0, 'rgba(5,6,15,0)'); sh.addColorStop(1, 'rgba(5,6,15,0.75)');
    ctx.fillStyle = sh; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  // maanoppervlak: licht gebold, grijs, met kraters en steentjes
  function ground(ctx) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-400, GROUND + 30);
    ctx.quadraticCurveTo(VW / 2, GROUND - 40, VW + 400, GROUND + 30);
    ctx.lineTo(VW + 400, VH + 400); ctx.lineTo(-400, VH + 400); ctx.closePath();
    const g = ctx.createLinearGradient(0, GROUND - 40, 0, VH);
    g.addColorStop(0, '#c9c9cf'); g.addColorStop(1, '#8e8e96');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
    ctx.clip();
    for (const [x, y, w] of [[170, 790, 120], [470, 860, 70], [1010, 820, 150], [1400, 760, 90], [760, 950, 200], [1320, 920, 110], [60, 700, 60], [1520, 700, 70]]) {
      ctx.fillStyle = '#a4a4ac'; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.28, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7e7e88'; ctx.beginPath(); ctx.ellipse(x + w * 0.06, y + w * 0.05, w * 0.82, w * 0.2, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(29,20,14,0.6)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.28, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    }
    ctx.fillStyle = '#9a9aa2';
    for (let i = 0; i < 26; i++) { const x = hash(i + 200) * VW, y = GROUND + 30 + hash(i + 300) * 260; ctx.beginPath(); ctx.ellipse(x, y, 4 + hash(i) * 7, 3 + hash(i) * 4, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  // pootafdrukjes waar Leeuwtje geland is
  function prints(ctx, t) {
    const spots = [LAND_X];
    if (t > hopLand(0)) spots.push(HOP_TO[0]);
    if (t > hopLand(1)) spots.push(HOP_TO[1]);
    ctx.fillStyle = 'rgba(70,70,80,0.45)';
    for (const x of spots) for (const dx of [-34, -14, 14, 34]) { ctx.beginPath(); ctx.ellipse(x + dx, GROUND + 6, 9, 3.5, 0, 0, TAU); ctx.fill(); }
  }
  // stofwolkjes die langzaam uitdijen (op de maan vallen ze heel traag neer)
  function dust(ctx, t, at, x) {
    const k = t - at;
    if (k < 0 || k > 2.4) return;
    for (let i = 0; i < 9; i++) {
      const dir = i < 4.5 ? -1 : 1, sp = 40 + hash(i + at) * 70;
      const px = x + dir * k * sp * (0.6 + hash(i) * 0.6), py = GROUND - Math.sin(Math.min(1, k / 2.4) * Math.PI) * (20 + hash(i + 7) * 40);
      ctx.fillStyle = `rgba(200,200,206,${0.75 * (1 - k / 2.4)})`;
      ctx.beginPath(); ctx.arc(px, py, 10 + k * 14, 0, TAU); ctx.fill();
    }
  }

  // ---------- Leeuwtje ----------
  const hopStart = (i) => lerp(HOPS[0], HOPS[1], i / 2);
  const hopLand = (i) => hopStart(i) + (HOPS[1] - HOPS[0]) / 2 * 0.8;
  function lionPos(t) {
    if (t < DESCEND[1]) {
      const u = ease((t - DESCEND[0]) / (DESCEND[1] - DESCEND[0]));
      return { x: lerp(LAND_X - 260, LAND_X, u), y: lerp(-200, GROUND, u), tilt: lerp(-0.35, 0, u), boosting: t < DESCEND[1] - 0.25, air: true };
    }
    for (let i = 0; i < 2; i++) {
      const a = hopStart(i), b = hopLand(i);
      if (t >= a && t < b) {
        const u = (t - a) / (b - a);
        return { x: lerp(i ? HOP_TO[0] : LAND_X, HOP_TO[i], u), y: GROUND - Math.sin(u * Math.PI) * 170, tilt: lerp(-0.25, 0.2, u), air: true };
      }
    }
    const x = t >= hopLand(1) ? HOP_TO[1] : t >= hopLand(0) ? HOP_TO[0] : LAND_X;
    // na de verrekijker: blije, trage huppeltjes naast zijn vlag
    const joy = t > VIEW[1] ? Math.abs(Math.sin((t - VIEW[1]) * 2.2)) * 70 : 0;
    return { x, y: GROUND - joy, tilt: 0, air: joy > 2 };
  }
  function lion(ctx, t, looks) {
    if (t < DESCEND[0]) return;
    const p = lionPos(t);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(LION_K * 1.45, LION_K * 1.45);
    ctx.rotate(p.tilt);
    // afdalen doet hij met de Maanlandermotor, net als een echte maanlander; daarna doet hij hem af
    KH.drawLionFigure(ctx, { t, suit: true, helmet: 1, happy: true, rocket: t < DESCEND[1] + 0.3 ? KH.item('rocket', 'landermotor').look : undefined, boosting: p.boosting, fast: p.air });
    ctx.restore();
  }
  // vlag met een leeuwenpootje (dezelfde tekening als de Maanvlag uit de catalogus)
  function flag(ctx, t) {
    if (t < FLAG) return;
    const u = ease((t - FLAG) / 0.5);
    const look = KH.item('payload', 'maanvlag').look;
    ctx.save();
    ctx.translate(FLAG_X, GROUND - 66 - (1 - u) * 90);
    ctx.scale(6, 6);
    KH.lionParts.payloadShape(ctx, look, t, undefined);
    ctx.restore();
  }

  // ---------- door de verrekijker: de savanne met de grote leeuwen, die omhoog naar de maan kijken ----------
  function binoculars(ctx, W, H, t) {
    if (t < VIEW[0] || t > VIEW[1]) return;
    const a = Math.min(1, (t - VIEW[0]) / 0.5, (VIEW[1] - t) / 0.5);
    const r = Math.min(W * 0.26, H * 0.42), cx = W / 2, cy = H * 0.46;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(0, 0, W, H);
    ctx.beginPath(); ctx.arc(cx - r * 0.82, cy, r, 0, TAU); ctx.arc(cx + r * 0.82, cy, r, 0, TAU); ctx.clip();
    // savanne-decor, ingezoomd op de vlakte
    const s = (r * 3.1) / 760;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.translate(-1050, -600);
    D.sky(ctx); D.clouds(ctx, t); D.farHills(ctx, t); D.plain(ctx, t);
    const lions = [{ x: 880, y: 712, k: 1.4, seed: 1 }, { x: 1050, y: 742, k: 1.6, seed: 2, mane: '#5a2a14' }, { x: 1220, y: 702, k: 1.3, seed: 3, mane: '#9a5a22' }];
    for (const b of lions) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.k, b.k); ctx.rotate(-0.12);
      KH.drawBigLion(ctx, { t: t + b.seed, pose: 'shock', seed: b.seed, mane: b.mane });
      ctx.restore();
      ctx.font = `bold ${Math.round(46 * b.k)}px system-ui, sans-serif`; ctx.textAlign = 'center';
      ctx.lineWidth = 6; ctx.strokeStyle = '#fff'; ctx.fillStyle = '#d7362b';
      const y = b.y - 215 * b.k - Math.abs(Math.sin(t * 10 + b.seed)) * 8;
      ctx.strokeText('!', b.x + 20 * b.k, y); ctx.fillText('!', b.x + 20 * b.k, y);
    }
    ctx.restore();
    ctx.restore();
    // rand van de verrekijker
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#111'; ctx.lineWidth = 10;
    const th = Math.acos(0.82); // waar de twee glazen elkaar raken: alleen de buitenrand tekenen
    ctx.beginPath(); ctx.arc(cx - r * 0.82, cy, r, th, TAU - th); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + r * 0.82, cy, r, Math.PI + th, Math.PI - th); ctx.stroke();
    ctx.restore();
  }

  // camera: eerst wat hoger (de aarde in beeld), dan rustig mee naar beneden en naar rechts
  function drawScene(ctx, W, H, t, looks) {
    const u = ease(t / 10);
    const cam = { cx: lerp(760, 920, u), cy: lerp(520, 640, ease(t / 4)), h: lerp(940, 860, u) };
    const s = Math.max(H / cam.h, W / (cam.h * VW / VH));
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(s, s);
    ctx.translate(-cam.cx, -cam.cy);
    sky(ctx);
    stars(ctx, t);
    earth(ctx, t, 380, 290, 78);
    ground(ctx);
    prints(ctx, t);
    dust(ctx, t, DESCEND[1], LAND_X);
    dust(ctx, t, hopLand(0), HOP_TO[0]);
    dust(ctx, t, hopLand(1), HOP_TO[1]);
    flag(ctx, t);
    dust(ctx, t, FLAG + 0.3, FLAG_X - 40);
    lion(ctx, t, looks);
    ctx.restore();
    binoculars(ctx, W, H, t);
    if (t < 0.8) { ctx.fillStyle = `rgba(0,0,0,${1 - ease(t / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  }

  const sfx = (name, arg) => () => KH.sfx && KH.sfx.play(name, arg);
  const FILM = {
    lines: LINES, end: END, draw: drawScene,
    cues: [[DESCEND[0], sfx('raketAan')], [DESCEND[1], sfx('stuiter', 0.6)], [hopLand(0), sfx('plof')], [hopLand(1), sfx('plof')],
      [FLAG + 0.3, sfx('plof')], [FLAG + 0.6, sfx('maan')], [VIEW[0] + 0.3, sfx('huh')], [VIEW[1] + 0.2, sfx('juich')]],
  };
  let playing = false; // main.js zet dan het maanmuziekje op
  KH.moonFilm = {
    play: (save, onDone) => { playing = true; KH.playFilm(FILM, save, () => { playing = false; onDone && onDone(); }); },
    get playing() { return playing; },
  };
})();
