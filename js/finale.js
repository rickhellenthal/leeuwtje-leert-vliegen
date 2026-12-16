// Finalefilmpje: speelt één keer per spel, de eerste keer dat je de Lavavulkaan sloopt (het verste obstakel).
// Drie stukjes:
//   1. Het lavaland: Leeuwtje knalt dwars door de Lavavulkaan heen. KRAKA-BOEM!
//   2. Thuis bij de Leeuwenrots: iedereen heeft Leeuwtje zien vliegen, en nu springen er overal leeuwen met
//      vliegers van de rots. De grote leeuwen juichen.
//   3. Boven de wolken: een hele zwerm leeuwen vliegt met Leeuwtje mee. Wie komt het allerverst? Staan er spelers op
//      de ranglijst, dan zijn dat zij (met hun naam en spullen), en vliegt nummer één nog net vóór je uit.
// Daarna zie je in het spel zelf de andere spelers meevliegen en hun vlaggen langs de route (js/rivals.js).
// Afspelen, doorklikken en overslaan gaat net als bij het eindfilmpje (KH.playFilm in ending.js).
(function () {
  const D = KH.intro.decor;
  const { VW, VH, LEDGE, LION_K, ease } = D;
  const lerp = (a, b, u) => a + (b - a) * u;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const TAU = Math.PI * 2;
  const fmt = (n) => Math.round(n).toLocaleString(KH.locale);

  // Tijdlijn (seconden)
  const BOOM = 1.5;          // Leeuwtje knalt door de vulkaan
  const SB = 7.6;            // begin stukje 2: de Leeuwenrots
  const SC = SB + 8.6;       // begin stukje 3: boven de wolken
  const SURGE = 9.6;         // (vanaf SC) Leeuwtje geeft gas: de anderen raken achter
  const END = SC + 18;

  // wie vliegen er mee in stukje 3? Bij het afspelen ingevuld (de ranglijst wordt dan opgehaald).
  let crowd = [], leader = null, iAmFirst = false;

  const LINES = [
    [0.3, 'Diep in het lavaland…'],
    [BOOM + 0.2, 'KRAKA-BOEM! De Lavavulkaan ligt in duizend stukken!'],
    [4.4, 'Zo ver was nog nooit een leeuw gekomen…'],
    [SB + 0.3, 'Maar thuis op de savanne zat intussen niemand stil…'],
    [SB + 3.8, 'Iedereen had Leeuwtje zien vliegen. En nu wil iedereen het!'],
    [SC + 0.4, 'Overal vliegen nu leeuwen. En ze willen allemaal maar één ding weten…'],
    [SC + 4.2, '"Wie komt het allerverst?"'],
    [SC + 7.6, () => (iAmFirst ? KH.t('Jij staat op nummer één van de ranglijst! Maar de anderen zitten je op de hielen…')
      : leader ? KH.t('Nu staat {naam} op nummer één van de ranglijst: {afstand} m ver!', { naam: leader.name, afstand: fmt(leader.value) })
        : KH.t('Wie het verst komt, staat op nummer één van de ranglijst.'))],
    [SC + 11.2, 'Vlieg zo ver als je kunt en word nummer één!'],
    [SC + 14.4, 'Einde? Nee hoor. De grote race begint pas!'],
  ];

  // een leeuw in het decor tekenen: (x, y) = zijn middelpunt, k = grootte (× LION_K), a = kanteling (neus omhoog = +)
  function lionAt(ctx, x, y, k, a, o) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(LION_K * k, LION_K * k);
    ctx.rotate(-a);
    KH.drawLionCentered(ctx, o);
    ctx.restore();
  }
  function label(ctx, x, y, text, col, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 26px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width + 24;
    ctx.fillStyle = 'rgba(30,20,10,0.7)';
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 17, w, 34, 17); ctx.fill();
    ctx.fillStyle = col; ctx.fillText(text, x, y + 1);
    ctx.restore();
  }
  // camera: het decor (VW × VH) vult het scherm, met (cx, cy) in het midden
  function camera(ctx, W, H, cx, cy, zoom = 1) {
    const s = Math.max(W / VW, H / VH) * zoom;
    ctx.translate(W / 2, H * 0.45); ctx.scale(s, s); ctx.translate(-cx, -cy);
  }
  const fade = (ctx, W, H, a) => { if (a > 0) { ctx.fillStyle = `rgba(0,0,0,${clamp(a, 0, 1)})`; ctx.fillRect(0, 0, W, H); } };

  // ---------- 1. het lavaland ----------
  let volR = null; // tekent de Lavavulkaan (draw.js)
  const VOL = { x: 840, gy: 660, w: 620, h: 540 };
  // Leeuwtjes vlucht: van links laag, dwars door de vulkaan, schuin omhoog het beeld uit
  const PATH = [[-260, 520, 0.4], [VOL.x - 60, VOL.gy - VOL.h * 0.55, BOOM], [1900, -140, 3.6]];
  function pathAt(t) {
    const [a, b, c] = PATH;
    const seg = t < b[2] ? [a, b] : [b, c];
    const u = clamp((t - seg[0][2]) / (seg[1][2] - seg[0][2]), 0, 1);
    return [lerp(seg[0][0], seg[1][0], u), lerp(seg[0][1], seg[1][1], u), Math.atan2(-(seg[1][1] - seg[0][1]), seg[1][0] - seg[0][0])];
  }
  function drawLava(ctx, W, H, t, looks) {
    const shake = t < BOOM ? clamp((t - 0.3) / (BOOM - 0.3), 0, 1) * 7 : Math.max(0, 1 - (t - BOOM) / 1.2) * 22;
    ctx.save();
    camera(ctx, W, H, 800 + (hash(Math.floor(t * 30)) - 0.5) * shake, 430 + (hash(Math.floor(t * 30) + 7) - 0.5) * shake);
    // rode avondlucht
    const sky = ctx.createLinearGradient(0, -200, 0, VOL.gy);
    sky.addColorStop(0, '#3e0f1a'); sky.addColorStop(0.6, '#8a2420'); sky.addColorStop(1, '#ff8a40');
    ctx.fillStyle = sky; ctx.fillRect(-400, -400, VW + 800, VOL.gy + 400);
    // verre bergen
    ctx.fillStyle = '#4a1a1c';
    ctx.beginPath(); ctx.moveTo(-400, VOL.gy);
    for (let x = -400; x <= VW + 400; x += 80) ctx.lineTo(x, VOL.gy - 90 - 60 * hash(x * 0.013 + 4));
    ctx.lineTo(VW + 400, VOL.gy); ctx.closePath(); ctx.fill();
    // de vulkaan: heel tot de klap, daarna een puinhoop
    if (!volR && KH.Renderer) volR = Object.create(KH.Renderer.prototype);
    if (volR) { volR.ctx = ctx; volR.drawLavaVolcano(VOL.x, VOL.gy, VOL.w, VOL.h, 1, t >= BOOM); }
    // zwarte lavasteen met gloeiende scheuren
    ctx.fillStyle = '#1c1414'; ctx.fillRect(-400, VOL.gy, VW + 800, 500);
    ctx.strokeStyle = `rgba(255,${120 + Math.round(60 * Math.sin(t * 3))},40,0.9)`; ctx.lineWidth = 4;
    for (let i = 0; i < 9; i++) {
      const x = hash(i + 20) * (VW + 400) - 200, y = VOL.gy + 30 + hash(i + 40) * 160;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40, y + 12); ctx.lineTo(x + 70, y + 4); ctx.lineTo(x + 110, y + 18); ctx.stroke();
    }
    // brokken en lavaklodders die na de klap wegvliegen
    if (t >= BOOM) {
      const k = t - BOOM;
      for (let i = 0; i < 26; i++) {
        const a = -Math.PI * (0.1 + 0.8 * hash(i + 3)), v = 380 + hash(i + 9) * 520;
        const x = VOL.x + Math.cos(a) * v * k, y = VOL.gy - VOL.h * 0.5 - Math.sin(-a) * v * k + 420 * k * k;
        if (y > VOL.gy + 40) continue;
        const r = 7 + hash(i + 11) * 16;
        ctx.save(); ctx.translate(x, y); ctx.rotate(k * (3 + i));
        ctx.fillStyle = i % 3 ? '#2b2322' : `rgba(255,${150 + (i * 7) % 80},40,1)`;
        ctx.beginPath(); ctx.moveTo(-r, -r * 0.4); ctx.lineTo(-r * 0.2, -r); ctx.lineTo(r, -r * 0.3); ctx.lineTo(r * 0.6, r * 0.8); ctx.lineTo(-r * 0.7, r * 0.6); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      // rookwolken die opstijgen
      for (let i = 0; i < 10; i++) {
        const u = clamp((k - i * 0.12) / 4, 0, 1);
        if (u <= 0) continue;
        const x = VOL.x + (hash(i + 30) - 0.5) * 500 * (0.4 + u), y = VOL.gy - 60 - u * 420;
        ctx.fillStyle = `rgba(60,48,48,${0.55 * (1 - u)})`;
        ctx.beginPath(); ctx.arc(x, y, 50 + u * 120, 0, TAU); ctx.fill();
      }
    }
    // vonkjes die opstijgen
    for (let i = 0; i < 40; i++) {
      const y = VOL.gy - ((t * (40 + hash(i + 5) * 60) + hash(i) * 700) % 700);
      const x = hash(i + 15) * VW + Math.sin(t * 2 + i) * 18;
      ctx.fillStyle = `rgba(255,${170 + (i * 13) % 80},60,${0.4 + 0.5 * hash(i + 2)})`;
      ctx.fillRect(x, y, 3, 3);
    }
    // Leeuwtje
    if (t > PATH[0][2] && t < PATH[2][2]) {
      const [x, y, a] = pathAt(t);
      lionAt(ctx, x, y, 1.1, a * 0.8, { t, ...looks, boosting: true, fast: true });
    }
    ctx.restore();
    // witte flits bij de klap
    if (t >= BOOM && t < BOOM + 0.6) { ctx.fillStyle = `rgba(255,240,210,${1 - (t - BOOM) / 0.6})`; ctx.fillRect(0, 0, W, H); }
    fade(ctx, W, H, 1 - t / 0.6);
    fade(ctx, W, H, (t - (SB - 0.6)) / 0.6);
  }

  // ---------- 2. de Leeuwenrots: overal leeuwen met vliegers ----------
  const FLYERS = 9;
  function drawRock(ctx, W, H, t) {
    const k = t - SB;
    ctx.save();
    camera(ctx, W, H, lerp(820, 900, ease(k / 8)), lerp(420, 360, ease(k / 8)), 0.95);
    D.sky(ctx);
    D.clouds(ctx, t);
    D.farHills(ctx, t);
    D.plain(ctx, t);
    D.acacia(ctx, t, 1460, D.HORIZON + 60, 1.2, 22);
    D.rock(ctx, t);
    // de grote leeuwen beneden juichen mee
    for (const b of [{ x: 900, y: 712, k: 1.5, seed: 1 }, { x: 1080, y: 742, k: 1.7, seed: 2, mane: '#5a2a14' }, { x: 1250, y: 702, k: 1.4, seed: 3, mane: '#9a5a22' }]) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.scale(-b.k, b.k); ctx.rotate(-0.1);
      KH.drawBigLion(ctx, { t: t + b.seed, pose: 'cheer', seed: b.seed, mane: b.mane });
      ctx.restore();
    }
    // jonge leeuwen springen één voor één van de rots en zweven het beeld uit
    for (let i = 0; i < FLYERS; i++) {
      const tau = k - (0.6 + i * 0.75);
      if (tau < 0 || tau > 6) continue;
      const v = 300 + (i % 3) * 50, lift = 55 + (i % 4) * 18;
      const x = LEDGE.x - 20 + v * tau, y = LEDGE.y - 30 - lift * tau - 12 * tau * tau + Math.sin(tau * 1.8 + i) * 18 + Math.max(0, 0.4 - tau) * 60;
      const a = Math.atan2(lift + 24 * tau, v) * 0.7 + Math.sin(tau * 1.8 + i) * 0.05;
      lionAt(ctx, x, y, 0.75 + (i % 3) * 0.08, a, { t: t + i, ...looksFor(i), fast: true });
    }
    ctx.restore();
    fade(ctx, W, H, 1 - k / 0.6);
    fade(ctx, W, H, (t - (SC - 0.6)) / 0.6);
  }

  // spullen van leeuw nummer i: van de ranglijst als die er is, anders iets dat bij een verzonnen naam hoort
  const looksCache = {};
  function looksFor(i) {
    const who = crowd[i] || null; // meer leeuwen dan spelers: de rest krijgt eigen spullen
    const key = who ? who.name : 'leeuw' + i;
    return looksCache[key] || (looksCache[key] = KH.rivalLooks(key, who && who.kit, !who));
  }

  // ---------- 3. boven de wolken: de grote race ----------
  // plek van elke leeuw (decor-pixels) ten opzichte van Leeuwtje; de leider vliegt vóór hem uit
  const RACE = [[-260, -150], [-420, 90], [-150, 170], [-560, -60], [-340, 250], [-690, 150], [-500, -230]];
  function cloudPuff(ctx, x, y, r, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU); ctx.arc(x + r * 0.9, y + r * 0.2, r * 0.75, 0, TAU); ctx.arc(x - r * 0.9, y + r * 0.25, r * 0.7, 0, TAU);
    ctx.fill();
  }
  function drawRace(ctx, W, H, t, looks) {
    const k = t - SC;
    ctx.save();
    camera(ctx, W, H, 800, 450);
    // zonsonderganglucht
    const sky = ctx.createLinearGradient(0, -200, 0, 900);
    sky.addColorStop(0, '#24306e'); sky.addColorStop(0.5, '#c0607a'); sky.addColorStop(0.85, '#ffb066'); sky.addColorStop(1, '#ffe0a0');
    ctx.fillStyle = sky; ctx.fillRect(-400, -400, VW + 800, 1700);
    const sun = ctx.createRadialGradient(1250, 700, 10, 1250, 700, 260);
    sun.addColorStop(0, 'rgba(255,250,220,1)'); sun.addColorStop(0.25, 'rgba(255,220,150,0.9)'); sun.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(1250, 700, 260, 0, TAU); ctx.fill();
    // hoge sliertwolkjes (langzaam) en de wolkenzee onderin (snel): je vliegt hard
    for (let i = 0; i < 6; i++) {
      const x = ((hash(i + 1) * 2400 - k * 90) % 2400 + 2400) % 2400 - 400;
      cloudPuff(ctx, x, 80 + hash(i + 8) * 200, 30 + hash(i + 3) * 20, 'rgba(255,230,230,0.35)');
    }
    const speed = k > SURGE ? 700 + (k - SURGE) * 140 : 520;
    const sea = (row, y, r, col, sp) => {
      for (let i = 0; i < 12; i++) {
        const x = (((i * 230 + row * 97) - k * sp) % 2760 + 2760) % 2760 - 480;
        cloudPuff(ctx, x, y + hash(i + row * 13) * 30, r * (0.8 + hash(i + row) * 0.5), col);
      }
    };
    sea(0, 760, 70, '#f4c9b8', speed * 0.6);
    sea(1, 840, 90, '#fbe2d4', speed);
    ctx.fillStyle = '#fbe2d4'; ctx.fillRect(-400, 880, VW + 800, 600);
    // windstreepjes
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const x = (((hash(i + 60) * 2000) - k * speed * 1.6) % 2000 + 2000) % 2000 - 200, y = hash(i + 70) * 700;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 90, y); ctx.stroke();
    }

    const me = [700 + Math.sin(k * 0.8) * 20, 440 + Math.sin(k * 1.1) * 16];
    // de anderen: eerst komen ze van achteren aanvliegen, dan vliegen ze naast je; als jij gas geeft raken ze achter.
    // De leider (nummer één, als jij dat niet bent) blijft vóór je uit.
    const n = Math.min(RACE.length, Math.max(5, crowd.length));
    const drawn = [];
    for (let i = 0; i < n; i++) {
      const who = crowd[i] || null;
      const lead = !iAmFirst && leader && who === leader;
      let [dx, dy] = lead ? [330, -120] : RACE[i];
      const come = ease((k - 0.3 - i * 0.25) / 3.2);
      let x = me[0] + dx - (1 - come) * 1400 + Math.sin(k * 0.6 + i * 1.7) * 40;
      const y = me[1] + dy + Math.cos(k * 0.7 + i) * 22;
      if (k > SURGE && !lead) x -= Math.pow(k - SURGE, 1.5) * (90 + i * 25); // Leeuwtje gaat ervandoor
      if (lead) x += k > SURGE ? Math.sin((k - SURGE) * 0.8) * 30 : 0; // … maar de leider houdt hem voor
      if (x < -400) continue;
      drawn.push([x, y, who, lead]);
      lionAt(ctx, x, y, 0.8, 0.08 + Math.sin(k + i) * 0.05, { t: t + i, ...looksFor(i), fast: true, boosting: lead && k > SURGE });
    }
    lionAt(ctx, me[0], me[1], 1, 0.1 + Math.sin(k * 0.8 + 1) * 0.05, { t, ...looks, fast: true, boosting: k > SURGE });
    // namen boven de leeuwen van de ranglijst
    for (const [x, y, who, lead] of drawn) {
      if (!who) continue;
      label(ctx, x, y - 120, `${who.rank}. ${who.name}`, lead || who.rank === 1 ? '#f5c03b' : '#fff6e0', clamp((k - 2) / 1, 0, 1));
    }
    if (iAmFirst) label(ctx, me[0], me[1] - 140, KH.t('1. Jij!'), '#f5c03b', clamp((k - 6.5) / 1, 0, 1));
    ctx.restore();
    fade(ctx, W, H, 1 - k / 0.6);
    fade(ctx, W, H, (t - (END - 1.2)) / 1.2);
  }

  function draw(ctx, W, H, t, looks) {
    if (t < SB) drawLava(ctx, W, H, t, looks);
    else if (t < SC) drawRock(ctx, W, H, t);
    else drawRace(ctx, W, H, t, looks);
  }

  // Wie er meevliegen: de spelers van de ranglijst (zonder jezelf), de beste eerst. Komt de ranglijst pas binnen
  // als het filmpje al loopt, dan doen ze vanaf dat moment mee.
  function setCrowd(save) {
    const R = KH.rivals;
    const others = R ? R.others(save || {}) : [];
    crowd = others.slice(0, RACE.length);
    iAmFirst = !!(R && save && R.myRank(save) === 1);
    leader = iAmFirst ? null : crowd[0] || null;
  }

  const sfx = (name) => () => KH.sfx && KH.sfx.play(name);
  const FILM = { lines: LINES, end: END, draw, cues: [[0.4, sfx('beving')], [BOOM, sfx('kaboem')], [BOOM + 0.15, sfx('gesloopt')], [SB + 1.2, sfx('juich')], [SC + 4.2, sfx('vogels')], [SC + SURGE, sfx('raketAan')]] };
  let playing = false;
  KH.finale = {
    play(save, onDone) {
      playing = true;
      setCrowd(save);
      if (KH.rivals && KH.board && KH.board.enabled) KH.rivals.refresh().then(() => { if (playing) setCrowd(save); });
      KH.playFilm(FILM, save, () => { playing = false; onDone && onDone(); });
    },
    get playing() { return playing; },
  };
})();
