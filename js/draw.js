// Alles tekenen: lucht, savanne, schans, obstakels, dingen in de lucht, Leeuwtje, HUD en meters.
(function () {
  const C = KH.config;
  // Gloed van de raket bij het boosten (drawBoostGlow): [kleur in het midden, kleur aan de rand, sterkte].
  // Raketten die er niet in staan (prik, kokos, ketel, stoomketel, ballon, blusser, erwten, popcorn, bokser) geven geen licht.
  const FIRE = ['255,220,140', '255,140,50'];
  const GLOW = {
    tube: [...FIRE, 1], bamboo: [...FIRE, 0.6], turbofan: [...FIRE, 0.8], firework: [...FIRE, 1], cannon: [...FIRE, 0.7],
    crackers: ['255,235,150', '255,190,70', 0.5],
    volcano: ['255,180,110', '240,70,20', 1.1],
    afterburner: ['255,250,210', '255,170,60', 1.3],
    comet: ['220,240,255', '110,170,255', 0.6],
    plasma: ['230,210,255', '150,110,255', 1],
    omegaHold: ['210,235,255', '70,150,255', 1.1],
    omegaOne: ['255,250,220', '255,200,90', 1.3],
    omegaShots: ['240,200,255', '170,70,255', 1.2],
  };
  const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  // Inktlijnen (zoals Leeuwtje): voor de schans en de muntjes
  const INK = '#2a1d14';

  // Eén stukje spoor (kledingkast, KH.wardrobe.trails) van (x0, y0) naar (x1, y1) in pixels. i = volgnummer van het stukje
  // (voor versiersels om de zoveel), a = doorzichtigheid, w = lijndikte, age = 0 (net getekend) … 1 (bijna weg), tt = tijd.
  // Gebruikt in de vlucht (drawWingTrail) en in de spiegel en op de kaartjes van de boutique (wardrobe.js).
  KH.trailPaint = (ctx, tr, x0, y0, x1, y1, i, a, w, age, tt) => {
    const A = a.toFixed(3);
    const d = Math.max(w, 4.5); // versiersels: niet kleiner dan dit, ook als de lijn dun is (uitgezoomd)
    const hex = tr.color || '#ffffff', rgb = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)).join(',');
    const col = tr.rainbow ? `hsla(${Math.round((tt * 540 + i * 9) % 360)},90%,62%,${A})`
      : tr.lava ? `rgba(255,${Math.round(110 + 70 * (0.5 + 0.5 * Math.sin(tt * 25 + i * 0.9)) * (1 - age))},${Math.round(40 * (1 - age))},${A})`
      : `rgba(${rgb},${A})`;
    ctx.lineCap = 'round';
    if (tr.medal) { KH.medalTrailPaint(ctx, tr, x0, y0, x1, y1, i, a, w, age, tt, d); return; }
    if (!tr.steam) {
      if (tr.lava || tr.moon) { // zachte gloed eronder
        ctx.strokeStyle = tr.lava ? `rgba(255,90,20,${(a * 0.3).toFixed(3)})` : `rgba(170,190,255,${(a * 0.35).toFixed(3)})`;
        ctx.lineWidth = w * 2.6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      }
      ctx.strokeStyle = col; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
    if (tr.sparkle && i % 4 === 0) { // twinkelend sterretje
      const r = d * 0.95 * (0.6 + 0.4 * Math.sin(tt * 40 + i));
      ctx.fillStyle = `rgba(255,243,168,${A})`;
      ctx.beginPath(); ctx.moveTo(x1, y1 - r * 2); ctx.lineTo(x1 + r * 0.5, y1 - r * 0.5); ctx.lineTo(x1 + r * 2, y1); ctx.lineTo(x1 + r * 0.5, y1 + r * 0.5);
      ctx.lineTo(x1, y1 + r * 2); ctx.lineTo(x1 - r * 0.5, y1 + r * 0.5); ctx.lineTo(x1 - r * 2, y1); ctx.lineTo(x1 - r * 0.5, y1 - r * 0.5); ctx.closePath(); ctx.fill();
    }
    if (tr.water) { // glinsterend golfje over de straal heen
      const wv = Math.sin(tt * 14 - i * 0.7) * w * 0.25;
      ctx.strokeStyle = `rgba(200,240,255,${(a * 0.85).toFixed(3)})`; ctx.lineWidth = Math.max(1, w * 0.35);
      ctx.beginPath(); ctx.moveTo(x0, y0 - w * 0.15 + wv); ctx.lineTo(x1, y1 - w * 0.15 + wv); ctx.stroke();
      if (i % 3 === 0) { // druppel die naar beneden valt
        const r = d * 0.7, dx = x1 + Math.sin(i * 1.7) * d * 0.8, dy = y1 + d + age * age * d * 14;
        ctx.fillStyle = `rgba(25,115,210,${A})`;
        ctx.beginPath(); ctx.moveTo(dx, dy - r * 2.2); ctx.quadraticCurveTo(dx + r, dy - r * 0.6, dx + r, dy);
        ctx.arc(dx, dy, r, 0, Math.PI); ctx.quadraticCurveTo(dx - r, dy - r * 0.6, dx, dy - r * 2.2); ctx.fill();
        ctx.fillStyle = `rgba(235,250,255,${A})`; ctx.beginPath(); ctx.arc(dx - r * 0.35, dy - r * 0.2, r * 0.25, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (tr.ice && i % 5 === 0) { // sneeuwvlokje dat ronddraait
      const r = d * 1.5, rot = tt * 2 + i;
      ctx.strokeStyle = `rgba(255,255,255,${A})`; ctx.lineWidth = Math.max(1, d * 0.3);
      ctx.beginPath();
      for (let k = 0; k < 3; k++) { const an = rot + (k * Math.PI) / 3, c = Math.cos(an) * r, sn = Math.sin(an) * r; ctx.moveTo(x1 - c, y1 - sn); ctx.lineTo(x1 + c, y1 + sn); }
      ctx.stroke();
    }
    if (tr.steam && i % 2 === 0) { // wolkjes stoom die groter en vager worden
      const r = d * (1 + age * 3.2);
      ctx.fillStyle = `rgba(240,245,240,${(a * 0.55 * (1 - age * 0.5)).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x1, y1 - age * d * 3, r, 0, Math.PI * 2); ctx.arc(x1 + r * 0.7, y1 - age * d * 3 + r * 0.25, r * 0.7, 0, Math.PI * 2); ctx.fill();
    }
    if (tr.lava && i % 3 === 0) { // vonkje dat naar beneden druppelt
      ctx.fillStyle = `rgba(255,${Math.round(220 - age * 120)},80,${A})`;
      ctx.beginPath(); ctx.arc(x1 + Math.sin(i) * d * 0.6, y1 + age * age * d * 9, d * 0.42, 0, Math.PI * 2); ctx.fill();
    }
    if (tr.moon && i % 5 === 0) { // klein maantje (sikkel)
      const r = d * 1.3;
      ctx.fillStyle = `rgba(255,244,190,${A})`;
      ctx.beginPath(); ctx.arc(x1, y1, r, -Math.PI / 2, Math.PI / 2, false); ctx.ellipse(x1, y1, r * 0.4, r, 0, Math.PI / 2, -Math.PI / 2, true); ctx.fill();
    }
  };

  // Podiumsporen (brons, zilver, goud): een glanzend metalen lint met een glimstreep die erlangs loopt, twinkelende
  // glinsters, dwarrelend glitterstof en om de zoveel stukjes een medaille aan een lintje die rondtolt.
  const MEDAL_TRAIL = {
    //      donker            licht              glans            gloed           lintje
    brons: ['150,82,34', '236,160,92', '255,226,190', '230,130,60', '#b8322a', 0.8],
    zilver: ['128,138,152', '236,240,246', '255,255,255', '190,215,255', '#2e6ad8', 1],
    goud: ['196,130,10', '255,224,90', '255,252,220', '255,200,60', '#c22a1c', 1.25],
  };
  KH.medalTrailPaint = (ctx, tr, x0, y0, x1, y1, i, a, w, age, tt, d) => {
    const [dark, light, shine, glow, ribbon, extra] = MEDAL_TRAIL[tr.medal] || MEDAL_TRAIL.goud;
    const al = (k) => (a * k).toFixed(3);
    const mix = (c1, c2, u) => { const p = c1.split(',').map(Number), q = c2.split(',').map(Number); return p.map((v, k) => Math.round(v + (q[k] - v) * u)).join(','); };
    ctx.lineCap = 'round';
    const line = (col, lw, off = 0) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0 + off); ctx.lineTo(x1, y1 + off); ctx.stroke(); };
    // zachte gloed eronder
    line(`rgba(${glow},${al(0.28 * extra)})`, w * 3);
    // het metaal: een golf van licht die over het lint loopt (glimt als je beweegt)
    const u = 0.5 + 0.5 * Math.sin(tt * 9 - i * 0.55);
    line(`rgba(${mix(dark, light, u)},${al(1)})`, w * 1.15);
    // glimstreep bovenop
    line(`rgba(${shine},${al(0.35 + 0.55 * u * u)})`, Math.max(1, w * 0.32), -w * 0.22);
    // twinkelende glinster (vierpuntige ster die aan- en uitflitst)
    if (i % 3 === 0) {
      const tw = Math.max(0, Math.sin(tt * 18 + i * 2.3));
      if (tw > 0.05) {
        const r = d * (0.6 + 1.1 * tw) * extra, cx = x1 + Math.sin(i * 3.1) * d * 0.9, cy = y1 + Math.cos(i * 2.7) * d * 0.9;
        ctx.fillStyle = `rgba(${shine},${al(tw)})`;
        ctx.beginPath(); ctx.moveTo(cx, cy - r * 2); ctx.quadraticCurveTo(cx, cy, cx + r * 2, cy); ctx.quadraticCurveTo(cx, cy, cx, cy + r * 2);
        ctx.quadraticCurveTo(cx, cy, cx - r * 2, cy); ctx.quadraticCurveTo(cx, cy, cx, cy - r * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx, cy, r * 0.35, 0, Math.PI * 2); ctx.fill();
      }
    }
    // glitterstof dat naar beneden dwarrelt
    if (i % 2 === 1) {
      const gx = x1 + Math.sin(i * 1.9 + tt * 3) * d * (0.6 + age * 1.5), gy = y1 + age * age * d * 10 + Math.cos(i) * d * 0.5;
      const flick = 0.5 + 0.5 * Math.sin(tt * 30 + i * 5);
      ctx.fillStyle = `rgba(${mix(light, shine, flick)},${al(0.9 * (1 - age * 0.6))})`;
      const s = Math.max(1, d * 0.28);
      ctx.fillRect(gx - s / 2, gy - s / 2, s, s);
    }
    // om de 9 stukjes een medaille aan een lintje die rondtolt
    if (i % 9 === 0) {
      const r = d * 1.55, spin = Math.cos(tt * 4 + i), cy = y1 + r * 0.9 + age * d * 2;
      ctx.fillStyle = ribbon;
      ctx.globalAlpha = a;
      ctx.beginPath(); ctx.moveTo(x1 - r * 0.7, y1 - r * 0.6); ctx.lineTo(x1 - r * 0.15, cy - r * 0.6); ctx.lineTo(x1 + r * 0.15, cy - r * 0.6); ctx.lineTo(x1 + r * 0.7, y1 - r * 0.6); ctx.closePath(); ctx.fill();
      const rx = Math.max(r * 0.12, Math.abs(spin) * r);
      ctx.fillStyle = `rgb(${spin > 0 ? light : mix(dark, light, 0.4)})`;
      ctx.beginPath(); ctx.ellipse(x1, cy, rx, r, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgb(${dark})`; ctx.lineWidth = Math.max(1, r * 0.18); ctx.stroke();
      if (spin > 0.35) { // sterretje op de voorkant
        ctx.fillStyle = `rgb(${shine})`;
        ctx.beginPath();
        for (let k = 0; k < 10; k++) { const an = -Math.PI / 2 + (k * Math.PI) / 5, rr = (k % 2 ? 0.22 : 0.52) * r; ctx.lineTo(x1 + Math.cos(an) * rr * spin, cy + Math.sin(an) * rr); }
        ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  };

  // ---------- hoog in de lucht ----------
  const HELMET_ON = 2600, HELMET_OFF = 2400; // (m) ruimtehelm op (tegelijk met 'Je bent in de ruimte!', zie flight.js) / weer af
  const SPACE_FROM = 1500, SPACE_FULL = 2800; // (m) de lucht wordt donker vanaf SPACE_FROM, helemaal ruimte op SPACE_FULL
  // Elke soort: hoogteband (from–to m), vakjes van cell m, kans per vakje, grootte (m) en minimale grootte (px).
  // draw(ctx, px, t, dir, r): getekend rond (0, 0), px = lengte in pixels, dir = kijkrichting (±1), r = toeval 0..1
  const SKY_THINGS = [
    { key: 'zwerm', from: 40, to: 350, cell: 70, chance: 0.28, size: 6, minPx: 26, seed: 1, draw: (ctx, px, t, dir, r) => {
      // V-formatie van vogeltjes die klapperen
      ctx.strokeStyle = 'rgba(40,30,25,0.75)'; ctx.lineWidth = Math.max(1.2, px * 0.035); ctx.lineCap = 'round';
      const n = 5 + Math.floor(r * 4);
      for (let k = 0; k < n; k++) {
        const row = Math.ceil(k / 2), side = k % 2 ? 1 : -1;
        const bx = -dir * row * px * 0.14, by = side * row * px * 0.1;
        const w = px * 0.08, flap = Math.sin(t * 9 + k) * w * 0.6;
        ctx.beginPath(); ctx.moveTo(bx - w, by - flap); ctx.quadraticCurveTo(bx - w * 0.4, by - w * 0.2, bx, by); ctx.quadraticCurveTo(bx + w * 0.4, by - w * 0.2, bx + w, by - flap); ctx.stroke();
      }
    } },
    { key: 'zeppelin', from: 250, to: 1100, cell: 320, chance: 0.3, size: 30, minPx: 70, seed: 2, draw: (ctx, px, t, dir) => {
      ctx.scale(dir, 1);
      const L = px, H = px * 0.3;
      ctx.lineWidth = Math.max(1.5, px * 0.015); ctx.strokeStyle = INK;
      // vinnen achter
      ctx.fillStyle = '#d7362b';
      ctx.beginPath(); ctx.moveTo(-L * 0.38, 0); ctx.lineTo(-L * 0.56, -H * 0.75); ctx.lineTo(-L * 0.47, 0); ctx.lineTo(-L * 0.56, H * 0.75); ctx.closePath(); ctx.fill(); ctx.stroke();
      // ballon
      const g = ctx.createLinearGradient(0, -H / 2, 0, H / 2); g.addColorStop(0, '#f2f0ea'); g.addColorStop(1, '#a9adb3');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, L / 2, H / 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d7362b'; ctx.fillRect(-L * 0.05, -H / 2 + 1, L * 0.1, H - 2);
      // gondeltje
      ctx.fillStyle = '#8a5a35'; ctx.beginPath(); ctx.roundRect(-L * 0.1, H * 0.48, L * 0.2, H * 0.22, 3); ctx.fill(); ctx.stroke();
      // draaiend propellertje
      ctx.fillStyle = INK; const p = Math.abs(Math.sin(t * 20)) * H * 0.25 + 1;
      ctx.fillRect(-L * 0.13, H * 0.59 - p, 2, p * 2);
    } },
    { key: 'vliegtuig', from: 700, to: 2000, cell: 260, chance: 0.3, size: 16, minPx: 46, seed: 3, draw: (ctx, px, t, dir, r) => {
      ctx.scale(dir, 1);
      const L = px;
      // condensstreep naar achteren
      const g = ctx.createLinearGradient(-L * 0.4, 0, -L * 4, 0); g.addColorStop(0, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(-L * 4, -L * 0.04, L * 3.6, L * 0.08);
      ctx.lineWidth = Math.max(1.2, px * 0.025); ctx.strokeStyle = INK;
      const col = ['#3a7ad9', '#e0482f', '#f5c03b'][Math.floor(r * 3)];
      // staart en vleugel
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(-L * 0.4, 0); ctx.lineTo(-L * 0.5, -L * 0.22); ctx.lineTo(-L * 0.36, -L * 0.22); ctx.lineTo(-L * 0.25, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      // romp
      ctx.fillStyle = '#f4efe2'; ctx.beginPath(); ctx.ellipse(0, 0, L * 0.5, L * 0.09, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-L * 0.08, 0); ctx.lineTo(L * 0.1, 0); ctx.lineTo(-L * 0.08, L * 0.28); ctx.lineTo(-L * 0.2, L * 0.28); ctx.closePath(); ctx.fill(); ctx.stroke();
      // raampjes
      ctx.fillStyle = '#5ab0d8';
      for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(L * (0.28 - k * 0.1), -L * 0.02, L * 0.018, 0, Math.PI * 2); ctx.fill(); }
    } },
    { key: 'weerballon', from: 1500, to: 2600, cell: 280, chance: 0.28, size: 9, minPx: 30, seed: 4, draw: (ctx, px, t) => {
      const R = px * 0.35, sway = Math.sin(t * 1.3) * px * 0.04;
      ctx.lineWidth = Math.max(1, px * 0.03); ctx.strokeStyle = INK;
      ctx.beginPath(); ctx.moveTo(0, R * 0.9); ctx.lineTo(sway, px * 0.75); ctx.stroke();
      ctx.fillStyle = '#d97a2b'; ctx.fillRect(sway - px * 0.07, px * 0.75, px * 0.14, px * 0.1); ctx.strokeRect(sway - px * 0.07, px * 0.75, px * 0.14, px * 0.1);
      const g = ctx.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d8dde3');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } },
    { key: 'satelliet', from: 2400, to: 99999, cell: 300, chance: 0.3, size: 12, minPx: 44, seed: 5, draw: (ctx, px, t, dir) => {
      ctx.rotate(t * 0.15 * dir);
      const L = px;
      ctx.lineWidth = Math.max(1.2, px * 0.025); ctx.strokeStyle = INK;
      // zonnepanelen
      ctx.fillStyle = '#2f5fb8';
      for (const sx of [-1, 1]) {
        ctx.fillRect(sx * L * 0.14 + (sx < 0 ? -L * 0.32 : 0), -L * 0.09, L * 0.32, L * 0.18);
        ctx.strokeRect(sx * L * 0.14 + (sx < 0 ? -L * 0.32 : 0), -L * 0.09, L * 0.32, L * 0.18);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1;
      for (let k = 1; k < 4; k++) for (const sx of [-1, 1]) { const x = sx * (L * 0.14 + k * L * 0.08); ctx.beginPath(); ctx.moveTo(x, -L * 0.09); ctx.lineTo(x, L * 0.09); ctx.stroke(); }
      // lijf met schoteltje
      ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.2, px * 0.025);
      ctx.fillStyle = '#e6c25a'; ctx.fillRect(-L * 0.14, -L * 0.12, L * 0.28, L * 0.24); ctx.strokeRect(-L * 0.14, -L * 0.12, L * 0.28, L * 0.24);
      ctx.fillStyle = '#eee'; ctx.beginPath(); ctx.arc(0, -L * 0.2, L * 0.08, 0, Math.PI); ctx.fill(); ctx.stroke();
      // knipperlichtje
      if (Math.sin(t * 4) > 0.6) { ctx.fillStyle = '#ff4040'; ctx.beginPath(); ctx.arc(L * 0.1, L * 0.08, L * 0.03, 0, Math.PI * 2); ctx.fill(); }
    } },
    { key: 'ufo', from: 2600, to: 99999, cell: 600, chance: 0.12, size: 12, minPx: 44, seed: 6, draw: (ctx, px, t) => {
      const L = px; ctx.translate(0, Math.sin(t * 2) * L * 0.06);
      ctx.lineWidth = Math.max(1.2, px * 0.025); ctx.strokeStyle = INK;
      ctx.fillStyle = 'rgba(140,230,255,0.75)'; ctx.beginPath(); ctx.ellipse(0, -L * 0.08, L * 0.2, L * 0.18, 0, Math.PI, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9aa3ad'; ctx.beginPath(); ctx.ellipse(0, 0, L * 0.5, L * 0.12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (let k = 0; k < 5; k++) {
        ctx.fillStyle = Math.sin(t * 6 + k) > 0 ? '#ffe14d' : '#7cc443';
        ctx.beginPath(); ctx.arc(-L * 0.32 + k * L * 0.16, L * 0.02, L * 0.035, 0, Math.PI * 2); ctx.fill();
      }
    } },
  ];

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cam = { x: 0, y: 10, s: C.basePxPerMeter };
      this.ox = 0; this.oy = 0;
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }

    resize() {
      const dpr = window.devicePixelRatio || 1;
      this.W = window.innerWidth; this.H = window.innerHeight;
      this.canvas.width = this.W * dpr; this.canvas.height = this.H * dpr;
      this.canvas.style.width = this.W + 'px'; this.canvas.style.height = this.H + 'px';
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Camera volgt Leeuwtje en zoomt uit bij hoogte en snelheid.
    updateCamera(f, dt, snap = false) {
      // Laag en langzaam: flink ingezoomd. Hoog of snel: uitzoomen zodat je iets ziet aankomen.
      const hTerm = C.zoomHeightMax * (1 - Math.exp(-Math.max(0, f.y - 6) / C.zoomHeight)); // vlakt af met de hoogte
      const zoom = 1 / (1 + hTerm + f.speed / C.zoomSpeed);
      let targetS = C.basePxPerMeter * clamp(zoom, C.minZoom, 1);
      // Op weg naar de maan: de camera zoomt geleidelijk ver uit, zodat de maan als een grote koepel boven
      // je verschijnt en steeds groter wordt. Leeuwtje staat dan onderin beeld, de maan bovenin.
      const mw = this.moonView(f);
      if (mw.w > 0) {
        const fitS = (this.H * 0.72) / (Math.min(mw.gap, 450) + 25); // hooguit ± 450 m vooruit kijken
        targetS = Math.exp(lerp(Math.log(targetS), Math.log(Math.min(targetS, fitS)), mw.w));
      }
      const k = snap ? 1 : 1 - Math.exp(-dt * (this.cam.s > targetS ? 1.2 : 2.5)); // uitzoomen rustig, inzoomen vlot
      this.cam.s = lerp(this.cam.s, targetS, k);
      const s = this.cam.s;
      // Vooruitkijken: de camera schuift op in de vliegrichting, zodat je ziet wat eraan komt.
      // Horizontaal staat Leeuwtje dan links (± 30% van de breedte), bij duiken hoger en bij klimmen lager.
      const sp = f.speed;
      const dirX = sp > 3 ? f.vx / sp : 1, dirY = sp > 3 ? f.vy / sp : 0;
      const aheadX = C.lookAheadX * Math.max(0.3, dirX), aheadY = C.lookAheadY * dirY;
      const targetX = f.x + (this.W * aheadX) / s;
      // nooit onder de grond kijken, behalve als Leeuwtje in de zee duikt: dan gaat de camera mee naar beneden
      const floorY = (this.H * 0.3) / s + Math.min(0, f.y) * 1.5; // onder water zakt de ondergrens snel mee
      let targetY = Math.max(f.y + 1.5 + (this.H * aheadY) / s, floorY);
      if (mw.w > 0) targetY = lerp(targetY, f.y + (this.H * 0.34 * clamp(mw.gap / 400, 0.35, 1)) / s, mw.w); // Leeuwtje onderin, de maan bovenin (vlakbij: iets hoger)
      const kp = snap ? 1 : 1 - Math.exp(-dt * 8);
      this.cam.x = lerp(this.cam.x, targetX, kp);
      this.cam.y = lerp(this.cam.y, targetY, kp);
    }

    // Hoe ver de maan nog boven Leeuwtje hangt (gap, m) en hoe sterk de camera erop richt (w: 0 → 1 tussen 900 en 350 m).
    moonView(f) {
      if (f.moonX == null) return { w: 0, gap: Infinity };
      const gap = Math.max(0, KH.moonBottom(f.moonX, f.x) - f.y);
      if (!isFinite(gap)) return { w: 0, gap };
      const u = clamp((900 - gap) / 550, 0, 1);
      return { w: u * u * (3 - 2 * u), gap };
    }

    // ox/oy: kleine verschuiving als het scherm trilt (landen, botsen)
    sx(x) { return (x - this.cam.x) * this.cam.s + this.W / 2 + this.ox; }
    sy(y) { return this.H / 2 - (y - this.cam.y) * this.cam.s + this.oy; }

    render(f, save, showHud) {
      const ctx = this.ctx;
      const k = (f.shake || 0) ** 2 * C.shakePx;
      this.ox = (Math.random() * 2 - 1) * k;
      this.oy = (Math.random() * 2 - 1) * k;
      this.drawSky();
      this.drawFarHills();
      this.drawClouds();
      this.drawSkyThings();
      this.drawSnow();
      this.drawEmbers();
      this.drawMoon(f);
      this.drawNearHills();
      this.drawGround();
      this.drawQuakeCracks(f);
      this.drawMounds(f);
      this.drawTrees(f);
      this.drawSigns();
      this.drawRivalFlags(f, save); // vlaggen bij de records van andere spelers (js/rivals.js)
      this.drawRock(f);
      this.drawCave(f);     // het geheime grotje onder de rand van de schans (js/extras.js)
      this.drawRamp(f);
      for (const ob of KH.obstacles) { this.drawObstacle(ob, f); this.drawCracks(ob, f); }
      this.drawAnimals(f);  // dieren onderweg (js/extras.js)
      this.drawNightTint(); // schemer en nacht (js/daynight.js)
      // Hoeveel groter Leeuwtje getekend wordt dan echt (uitgezoomd blijft hij goed te zien): daar groeit zijn
      // vangbereik voor muntjes, ballonnen en vogels in flight.js mee, zodat raken klopt met wat je ziet.
      f.lionMag = this.lionScale(f) / ((this.cam.s * C.lionMeters) / 56);
      f.viewS = this.cam.s;
      // wat er in beeld is (wereld-meters), zodat flight.js sterren net buiten beeld kan neerzetten
      const hw = this.W / 2 / this.cam.s, hh = this.H / 2 / this.cam.s;
      f.view = { x0: this.cam.x - hw, x1: this.cam.x + hw, y0: this.cam.y - hh, y1: this.cam.y + hh };
      this.drawPickups(f);
      this.drawParticles(f);
      this.drawSpeedLines(f);
      // Leeuwtje met al zijn spullen (en de andere leeuwen, de losse slee, afgeworpen lading en het zandhoopje) kleuren mee met
      // schemer en nacht: eerst apart tekenen, dan inkleuren (figureTint), dan in het beeld zetten
      const main = this.ctx, tint = this.figureLayer();
      if (tint) this.ctx = tint;
      this.drawLooseSled(f);
      this.drawLooseNet(f);
      this.drawDrops(f);
      this.drawRivals(f, save); // andere spelers die meevliegen (js/rivals.js)
      this.drawLion(f);
      this.drawPile(f); // ook het zandhoopje als je je ingraaft
      if (tint) { this.ctx = main; this.figureTint(tint); main.drawImage(tint.canvas, 0, 0, this.W, this.H); }
      this.drawBoostGlow(f); // de raket geeft licht (na het inkleuren, dus niet donker)
      this.drawWaterTint();
      this.ox = 0; this.oy = 0; // HUD trilt niet mee
      if (showHud) { this.drawHud(f); this.drawGauges(f); }
      ctx.globalAlpha = 1;
    }

    // ---------- achtergrond ----------
    drawSky() {
      const ctx = this.ctx;
      const alt = clamp(this.cam.y / 600, 0, 1);
      // nog hoger: de lucht wordt steeds donkerder, tot je in de zwarte ruimte zit
      const sp = this.spaceAmount();
      const mix = (a, b) => Math.round(lerp(a, b, sp));
      const g = ctx.createLinearGradient(0, 0, 0, this.H);
      // elk gebied heeft zijn eigen lucht (KH.skies); bij een grens loopt die zacht over
      const [top, bot, topH, botH] = KH.skyAt(this.cam.x);
      g.addColorStop(0, `rgb(${mix(lerp(top[0], topH[0], alt), 4)},${mix(lerp(top[1], topH[1], alt), 6)},${mix(lerp(top[2], topH[2], alt), 22)})`);
      g.addColorStop(1, `rgb(${mix(lerp(bot[0], botH[0], alt), 22)},${mix(lerp(bot[1], botH[1], alt), 30)},${mix(lerp(bot[2], botH[2], alt), 70)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.W, this.H);
      // schemer en nacht volgens de echte klok (js/daynight.js); in de ruimte maakt het niet meer uit
      const dl = KH.daylight(), dusk = dl.dusk * (1 - sp), night = dl.night * (1 - sp);
      if (dusk > 0.01) { // avondrood: paars bovenin, oranje bij de horizon
        const d = ctx.createLinearGradient(0, 0, 0, this.H);
        d.addColorStop(0, `rgba(72,48,120,${0.6 * dusk})`); d.addColorStop(0.65, `rgba(214,96,110,${0.45 * dusk})`); d.addColorStop(1, `rgba(255,150,80,${0.6 * dusk})`);
        ctx.fillStyle = d; ctx.fillRect(0, 0, this.W, this.H);
      }
      if (night > 0.01) { // nachtblauw met sterretjes
        const n = ctx.createLinearGradient(0, 0, 0, this.H);
        n.addColorStop(0, `rgba(4,8,30,${0.9 * night})`); n.addColorStop(1, `rgba(24,34,80,${0.85 * night})`);
        ctx.fillStyle = n; ctx.fillRect(0, 0, this.W, this.H);
        const t = performance.now() / 1000, shift = this.cam.x * 0.02;
        for (let i = 0; i < 140; i++) {
          const x = ((hash(i + 300) * (this.W + 400) - shift) % (this.W + 400) + this.W + 400) % (this.W + 400) - 200;
          const y = hash(i + 700) * this.H * 0.8 + this.cam.y * 0.02;
          ctx.fillStyle = `rgba(255,255,235,${night * (0.5 + 0.5 * Math.sin(t * (0.8 + hash(i) * 2) + i))})`;
          ctx.fillRect(x, y, 2 + hash(i + 9) * 1.5, 2 + hash(i + 9) * 1.5);
        }
      }
      if (sp > 0) this.drawSpace(sp);
      // zon: bij schemer laag en oranje, 's nachts weg
      const sunA = 1 - dl.night;
      if (sunA > 0.01) {
        const sunY = this.H * 0.22 + this.cam.y * 0.05 + this.H * 0.4 * dl.dusk;
        ctx.save();
        ctx.globalAlpha = sunA;
        ctx.fillStyle = dl.dusk > 0.01 ? `rgba(255,${Math.round(240 - 90 * dl.dusk)},${Math.round(180 - 120 * dl.dusk)},${0.35 * (1 - sp * 0.8)})` : `rgba(255,240,180,${0.35 * (1 - sp * 0.8)})`; // in de ruimte geen waas om de zon
        ctx.beginPath(); ctx.arc(this.W * 0.78, sunY, 70 + 20 * dl.dusk, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = dl.dusk > 0.01 ? `rgb(255,${Math.round(243 - 90 * dl.dusk)},${Math.round(196 - 140 * dl.dusk)})` : '#fff3c4';
        ctx.beginPath(); ctx.arc(this.W * 0.78, sunY, 42 + 12 * dl.dusk, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      // 's nachts een maansikkel (een andere dan de maan waar je op kunt landen: die staat veel hoger)
      if (night > 0.01) {
        const mx = this.W * 0.2, my = this.H * 0.18;
        ctx.save();
        ctx.globalAlpha = night;
        const glow = ctx.createRadialGradient(mx, my, 10, mx, my, 90);
        glow.addColorStop(0, 'rgba(255,250,220,0.35)'); glow.addColorStop(1, 'rgba(255,250,220,0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(mx, my, 90, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff6d6';
        ctx.beginPath(); ctx.arc(mx, my, 30, 0, Math.PI * 2); ctx.arc(mx + 14, my - 8, 26, 0, Math.PI * 2, true); ctx.fill('evenodd');
        ctx.restore();
      }
    }

    // Gloed van de raketvlam: een warme lichtvlek om de vlam en een zachte schijn over Leeuwtje en de lucht eromheen.
    // Overdag maar een beetje, in de schemer meer, 's nachts het meest (dan licht het echt op).
    // Kleur en sterkte per soort raket (GLOW, bovenaan): stoom, prik en schuim geven geen licht.
    drawBoostGlow(f) {
      const g0 = this.glowAt;
      if (!g0 || f.phase !== 'air') return;
      const dl = KH.daylight(), sp = this.spaceAmount();
      const dark = Math.max(dl.night, sp, 0.6 * dl.dusk);
      const [c0, c1, power] = g0.glow, ctx = this.ctx, t = performance.now() / 1000;
      const a = (0.1 + 0.28 * dark) * power;
      const flick = 1 + 0.03 * Math.sin(t * 7) + 0.02 * Math.sin(t * 11.3); // heel rustig ademen, geen geflikker
      const r = (35 + 75 * dark) * Math.max(0.6, g0.k) * flick * (0.7 + 0.3 * power);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(g0.x, g0.y, 0, g0.x, g0.y, r);
      g.addColorStop(0, `rgba(${c0},${a})`);
      g.addColorStop(0.3, `rgba(${c1},${a * 0.5})`);
      g.addColorStop(1, `rgba(${c1},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(g0.x, g0.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Een lege laag zo groot als het beeld om Leeuwtje op te tekenen, als het schemer of nacht is (anders null)
    figureLayer() {
      const dl = KH.daylight();
      if (dl.dusk <= 0.01 && dl.night <= 0.01) return null;
      const dpr = window.devicePixelRatio || 1, w = Math.round(this.W * dpr), h = Math.round(this.H * dpr);
      if (!this.figCtx) this.figCtx = document.createElement('canvas').getContext('2d');
      const c = this.figCtx;
      if (c.canvas.width !== w || c.canvas.height !== h) { c.canvas.width = w; c.canvas.height = h; }
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      c.clearRect(0, 0, w, h);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      return c;
    }
    // Die laag inkleuren: alleen waar iets getekend is (source-atop), net als de wereld (drawNightTint) maar iets
    // lichter, zodat Leeuwtje goed te zien blijft
    figureTint(c) {
      const dl = KH.daylight(), sp = this.spaceAmount();
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'source-atop';
      if (dl.dusk > 0.01) { c.fillStyle = `rgba(255,120,80,${0.22 * dl.dusk * (1 - sp)})`; c.fillRect(0, 0, c.canvas.width, c.canvas.height); }
      if (dl.night > 0.01) { c.fillStyle = `rgba(16,24,66,${0.5 * dl.night * (1 - sp * 0.8)})`; c.fillRect(0, 0, c.canvas.width, c.canvas.height); }
      c.restore();
    }

    // Schemer en nacht over de hele wereld (na de grond, obstakels en dieren; vóór muntjes, sterren en Leeuwtje,
    // die blijven dus fel; Leeuwtje kleurt apart mee, zie figureTint): alles kleurt mee (multiply). 's Nachts zweven er vuurvliegjes boven de savanne en de oase.
    drawNightTint() {
      const dl = KH.daylight();
      if (dl.dusk <= 0.01 && dl.night <= 0.01) return;
      const ctx = this.ctx, sp = this.spaceAmount();
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      if (dl.dusk > 0.01) { ctx.globalAlpha = 0.6 * dl.dusk * (1 - sp); ctx.fillStyle = 'rgb(255,170,140)'; ctx.fillRect(0, 0, this.W, this.H); }
      if (dl.night > 0.01) { ctx.globalAlpha = dl.night * (1 - sp * 0.8); ctx.fillStyle = 'rgb(96,112,178)'; ctx.fillRect(0, 0, this.W, this.H); }
      ctx.restore();
      if (dl.night <= 0.01) return;
      // savanne en oase het meest, boven de geiservlakte een paar; boven zee, ijs en lava niet
      const land = Math.max(this.zoneAmount('savanne'), this.zoneAmount('oase'), 0.5 * this.zoneAmount('geiser')) * (1 - sp);
      if (land <= 0.01) return;
      const s = this.cam.s, t = performance.now() / 1000;
      const x0 = this.cam.x - this.W / 2 / s, x1 = this.cam.x + this.W / 2 / s;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // twee soorten: hier en daar laag boven het gras, en sporadisch eentje hoger in de lucht (die zweeft langzaam)
      for (const [CELL, chance, low, high, seed] of [[9, 0.3, 1, 7, 0], [35, 0.25, 6, 45, 900]]) {
        if ((x1 - x0) / CELL > 400) continue; // heel ver uitgezoomd: te klein om te zien
        for (let c = Math.floor(x0 / CELL); c <= Math.ceil(x1 / CELL); c++) {
          const n = c + seed;
          if (hash(n * 3.1) > chance) continue;
          const wx = c * CELL + hash(n + 5) * CELL + Math.sin(t * 0.5 + n) * 2;
          const wy = low + hash(n + 11) * (high - low) + Math.sin(t * 0.8 + n * 2) * 1.2;
          const blink = Math.max(0, Math.sin(t * (1.2 + hash(n) * 1.8) + n * 5));
          if (blink < 0.05) continue;
          const x = this.sx(wx), y = this.sy(wy), a = dl.night * land * blink;
          const g = ctx.createRadialGradient(x, y, 0, x, y, 10);
          g.addColorStop(0, `rgba(230,255,140,${0.9 * a})`); g.addColorStop(1, 'rgba(180,255,80,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(255,255,220,${a})`; ctx.fillRect(x - 1, y - 1, 2, 2);
        }
      }
      ctx.restore();
    }

    // Windstrepen bij hoge snelheid: korte witte streepjes die vast in de lucht hangen en langs je flitsen.
    // Hangt af van je echte snelheid (km/u), niet van de zoom: ook hoog in de lucht zie je ze dus.
    drawSpeedLines(f) {
      if (f.phase !== 'air') return;
      const s = this.cam.s, v = f.speed;
      const pxPerSec = v * s, kmh = KH.kmh(v);
      const a = (0.12 + 0.88 * clamp((kmh - 55) / 195, 0, 1)) * 0.45 * clamp((kmh - 50) / 15, 0, 1); // vanaf ± 55 km/u (meteen zichtbaar), helemaal op ± 250 km/u
      if (a <= 0.01) return;
      const ctx = this.ctx;
      const cell = 2 ** Math.round(Math.log2(130 / s)); // ± één streepje per 130 px, vast in de wereld
      const dx = f.vx / v, dy = f.vy / v;
      const len = Math.min(Math.max(pxPerSec * 0.07, kmh * 0.3), 260); // zoveel als je in 70 ms aflegt (uitgezoomd: naar snelheid)
      const xMin = this.cam.x - this.W / 2 / s, xMax = this.cam.x + this.W / 2 / s;
      const yMin = Math.max(1, this.cam.y - this.H / 2 / s), yMax = this.cam.y + this.H / 2 / s;
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.6;
      for (let i = Math.floor(xMin / cell); i <= Math.ceil(xMax / cell); i++) {
        for (let j = Math.floor(yMin / cell); j <= Math.ceil(yMax / cell); j++) {
          const h = hash(i * 12.9 + j * 78.2);
          if (h < 0.55) continue;
          const x = this.sx((i + hash(i * 3.7 + j)) * cell), y = this.sy((j + hash(i + j * 4.1)) * cell);
          ctx.strokeStyle = `rgba(255,255,255,${a * (0.5 + h * 0.5)})`;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - dx * len, y + dy * len); ctx.stroke();
        }
      }
    }

    // Sneeuw in de ijszee: vlokjes die vast in de wereld dwarrelen (zo zie je ze langs flitsen als je hard gaat)
    drawSnow() {
      const ice = this.iceAmount() * (1 - this.spaceAmount());
      if (ice <= 0) return;
      const ctx = this.ctx, s = this.cam.s, t = performance.now() / 1000;
      const cell = 2 ** Math.round(Math.log2(60 / s)); // ± één vlokje per 60 px
      const xMin = this.cam.x - this.W / 2 / s, xMax = this.cam.x + this.W / 2 / s;
      const yMin = this.cam.y - this.H / 2 / s - cell, yMax = this.cam.y + this.H / 2 / s;
      ctx.fillStyle = `rgba(255,255,255,${0.85 * ice})`;
      for (let i = Math.floor(xMin / cell); i <= Math.ceil(xMax / cell); i++) {
        for (let j = Math.floor(yMin / cell); j <= Math.ceil(yMax / cell); j++) {
          const h = hash(i * 31.7 + j * 17.3);
          if (h < 0.5) continue;
          const fall = ((t * (0.6 + h) * 2 + hash(i + j * 9.1) * 10) % 10) / 10; // zakt rustig door zijn vakje
          const wx = (i + hash(i * 2.3 + j)) * cell + Math.sin(t * (0.8 + h) + i) * cell * 0.15;
          const wy = (j + 1 - fall) * cell;
          if (wy < 0.3) continue;
          ctx.beginPath(); ctx.arc(this.sx(wx), this.sy(wy), 1.2 + h * 1.8, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // 0 = niet in dit gebied, 1 = er helemaal in (loopt zacht op en af, net als de lucht)
    zoneAmount(key) {
      const zs = KH.zones, k = zs.findIndex((zz) => zz.key === key), B = KH.skyBlend;
      if (k < 0) return 0;
      const inA = clamp((this.cam.x - (zs[k].from - B)) / B, 0, 1);
      const out = k + 1 < zs.length ? clamp((this.cam.x - (zs[k + 1].from - B)) / B, 0, 1) : 0;
      return Math.max(0, inA - out);
    }
    iceAmount() { return this.zoneAmount('ijs'); }

    // Vonkjes in het lavaland: gloeiende puntjes die vast in de wereld langzaam omhoog dwarrelen
    drawEmbers() {
      const lava = this.zoneAmount('lava') * (1 - this.spaceAmount());
      if (lava <= 0) return;
      const ctx = this.ctx, s = this.cam.s, t = performance.now() / 1000;
      const cell = 2 ** Math.round(Math.log2(80 / s));
      const xMin = this.cam.x - this.W / 2 / s, xMax = this.cam.x + this.W / 2 / s;
      const yMin = this.cam.y - this.H / 2 / s - cell, yMax = this.cam.y + this.H / 2 / s;
      for (let i = Math.floor(xMin / cell); i <= Math.ceil(xMax / cell); i++) {
        for (let j = Math.floor(yMin / cell); j <= Math.ceil(yMax / cell); j++) {
          const h = hash(i * 27.1 + j * 13.9);
          if (h < 0.55) continue;
          const rise = ((t * (0.4 + h) * 1.5 + hash(i + j * 7.7) * 10) % 10) / 10; // stijgt rustig door zijn vakje
          const wx = (i + hash(i * 1.9 + j)) * cell + Math.sin(t * (1 + h) + i) * cell * 0.2;
          const wy = (j + rise) * cell;
          if (wy < 0.3) continue;
          const tw = 0.5 + 0.5 * Math.sin(t * 6 + i * 3 + j);
          ctx.fillStyle = `rgba(255,${150 + Math.round(h * 90)},60,${lava * (0.4 + 0.5 * tw) * (1 - rise * 0.6)})`;
          ctx.beginPath(); ctx.arc(this.sx(wx), this.sy(wy), 1 + h * 1.6, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // 0 = gewone lucht, 1 = de ruimte. Begint op SPACE_FROM meter, helemaal zwart op SPACE_FULL.
    spaceAmount() { return clamp((this.cam.y - SPACE_FROM) / (SPACE_FULL - SPACE_FROM), 0, 1); }

    // Sterren, maan en een ringplaneet. Ze staan heel ver weg, dus ze schuiven maar een klein beetje mee.
    drawSpace(sp) {
      const ctx = this.ctx;
      const t = performance.now() / 1000;
      const TW = 900, TH = 700; // sterrentegel die zich herhaalt
      const offX = ((this.cam.x * 0.04) % TW + TW) % TW, offY = ((-this.cam.y * 0.04) % TH + TH) % TH;
      const starA = clamp((sp - 0.25) / 0.5, 0, 1);
      if (starA > 0) {
        for (let tx = -1; tx * TW - offX < this.W; tx++) {
          for (let ty = -1; ty * TH - offY < this.H; ty++) {
            for (let i = 0; i < 110; i++) {
              const x = tx * TW - offX + hash(i * 1.7) * TW, y = ty * TH - offY + hash(i * 2.9 + 4) * TH;
              if (x < -4 || x > this.W + 4 || y < -4 || y > this.H + 4) continue;
              const big = hash(i * 5.3) > 0.9;
              const tw = 0.6 + 0.4 * Math.sin(t * (1 + hash(i) * 3) + i); // twinkelen
              ctx.fillStyle = `rgba(255,${big ? 240 : 255},${big ? 200 : 255},${starA * tw})`;
              const r = big ? 1.8 : 0.7 + hash(i * 9.1) * 0.8;
              ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
              if (big) { ctx.fillRect(x - r * 2.5, y - 0.4, r * 5, 0.8); ctx.fillRect(x - 0.4, y - r * 2.5, 0.8, r * 5); }
            }
          }
        }
      }
      const pa = clamp((sp - 0.5) / 0.4, 0, 1);
      if (pa <= 0) return;
      ctx.save();
      ctx.globalAlpha = pa;
      // (de maan hangt echt in de wereld, op 5000 m: zie drawMoon)
      // ringplaneet, rechts onder de zon
      const px = ((this.W * 0.62 - this.cam.x * 0.015) % (this.W * 1.5) + this.W * 1.5) % (this.W * 1.5) - this.W * 0.25;
      const py = this.H * 0.58 + (this.cam.y - SPACE_FULL) * 0.03;
      ctx.save(); ctx.translate(px, py); ctx.rotate(-0.35);
      ctx.strokeStyle = '#d9b77a'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(0, 0, 58, 14, 0, Math.PI, Math.PI * 2); ctx.stroke(); // achterkant ring
      ctx.fillStyle = '#e39a5a'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(160,80,40,0.45)'; ctx.fillRect(-29, -6, 58, 5); ctx.fillRect(-27, 6, 54, 4);
      ctx.strokeStyle = '#d9b77a'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(0, 0, 58, 14, 0, 0, Math.PI); ctx.stroke(); // voorkant ring
      ctx.restore();
      ctx.restore();
    }

    // De maan: een reusachtige grijze bol waarvan de onderkant op moonHeight hangt (KH.moonBottom).
    // Van onderen zie je hem als een gebolde hemel vol kraters; je kunt erop landen.
    drawMoon(f) {
      if (f.moonX == null) return;
      const ctx = this.ctx, s = this.cam.s;
      const { moonHeight: mh, moonRadius: mr } = KH.config;
      const yMax = this.cam.y + this.H / 2 / s;
      if (mh - yMax > 2500) return; // (nog) niet in beeld
      const below = Math.max(0, this.moonView(f).gap - 450) * (2500 / 450); // komt rustig op tussen 900 en 450 m
      const cx = this.sx(f.moonX), cy = this.sy(mh + mr), r = mr * s;
      ctx.save();
      ctx.globalAlpha = clamp(1 - below / 2500, 0, 1);
      // gloed eromheen
      ctx.shadowColor = 'rgba(255,250,225,0.7)'; ctx.shadowBlur = 40;
      const g = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.3, r * 0.2, cx, cy, r);
      g.addColorStop(0, '#f4f1e4'); g.addColorStop(0.85, '#dcd6c2'); g.addColorStop(1, '#bdb6a0');
      ctx.fillStyle = g; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, this.inkW);
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0; ctx.stroke();
      // kraters langs de onderkant, vast in de wereld (alleen wat in beeld is)
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
      const xMin = this.cam.x - this.W / 2 / s, xMax = this.cam.x + this.W / 2 / s;
      const cell = 2 ** Math.max(3, Math.round(Math.log2(70 / s / 1.5)) ) ; // ± één krater per 70 px
      for (let i = Math.floor(xMin / cell) - 1; i <= Math.ceil(xMax / cell) + 1; i++) {
        for (let row = 0; row < 3; row++) {
          const h = hash(i * 7.31 + row * 19.7);
          if (h > 0.55) continue;
          const x = (i + hash(i * 3.3 + row)) * cell;
          const bottom = KH.moonBottom(f.moonX, x);
          if (!isFinite(bottom)) continue;
          const cr = cell * (0.12 + hash(i * 5.7 + row * 2) * 0.28);
          const y = bottom + cr * 1.2 + row * cell * 0.9;
          ctx.fillStyle = 'rgba(150,142,120,0.55)';
          ctx.beginPath(); ctx.ellipse(this.sx(x), this.sy(y), cr * s, cr * s * 0.55, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,245,0.45)';
          ctx.beginPath(); ctx.ellipse(this.sx(x), this.sy(y) + cr * s * 0.18, cr * s * 0.8, cr * s * 0.32, 0, 0, Math.PI); ctx.fill();
        }
      }
      ctx.restore();
      this.drawMoonFlag(f);
    }

    // Na de landing zet Leeuwtje naast zich een vlaggetje met een leeuwenkop in de maan
    // (ondersteboven, net als hij: de paal steekt naar beneden, het doek wappert eronder).
    drawMoonFlag(f) {
      if (!f.stuck || f.stuck.side !== 'moon') return;
      const grow = clamp((f.time - f.stuck.time - 0.6) / 0.45, 0, 1);
      if (grow <= 0) return;
      const ctx = this.ctx, s = this.cam.s, k = this.lionScale(f);
      const px = this.sx(f.x) + 100 * k; // rechts naast Leeuwtje, voorbij zijn vlieger
      const py = this.sy(KH.moonBottom(f.moonX, f.x + (100 * k) / s)) - 2 * k; // een stukje in de maan geprikt
      const e = 1 - (1 - grow) ** 3;              // paal schiet erin en staat dan stil
      const L = 64 * k * e, tip = py + L;
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // paal
      ctx.strokeStyle = INK; ctx.lineWidth = 4.2 * k;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, tip); ctx.stroke();
      ctx.strokeStyle = '#d9dde3'; ctx.lineWidth = 2.2 * k;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, tip); ctx.stroke();
      // knopje
      ctx.fillStyle = '#f2c53d'; ctx.strokeStyle = INK; ctx.lineWidth = 1.4 * k;
      ctx.beginPath(); ctx.arc(px, tip, 3.2 * k, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // doek: rolt uit naar rechts en golft zachtjes
      const open = clamp((f.time - f.stuck.time - 1.0) / 0.5, 0, 1);
      if (open > 0) {
        const w = 40 * k * (1 - (1 - open) ** 2), h = 26 * k, t = f.time;
        const y0 = tip - 3 * k - h; // doek tussen y0 en y0 + h, vlak boven het knopje
        const wave = (u) => Math.sin(t * 3.2 - u * 4.5) * 2.4 * k * u;
        ctx.beginPath();
        ctx.moveTo(px, y0);
        for (let i = 1; i <= 10; i++) { const u = i / 10; ctx.lineTo(px + w * u, y0 + wave(u)); }
        for (let i = 10; i >= 0; i--) { const u = i / 10; ctx.lineTo(px + w * u, y0 + h + wave(u)); }
        ctx.closePath();
        ctx.fillStyle = '#e0483a'; ctx.fill();
        ctx.lineWidth = 2 * k; ctx.strokeStyle = INK; ctx.stroke();
        // gouden rand onderaan en de leeuwenkop in het midden
        ctx.fillStyle = 'rgba(255,215,90,0.9)';
        ctx.beginPath();
        for (let i = 0; i <= 10; i++) { const u = i / 10; ctx.lineTo(px + w * u, y0 + h - 4 * k + wave(u)); }
        for (let i = 10; i >= 0; i--) { const u = i / 10; ctx.lineTo(px + w * u, y0 + h - 1.5 * k + wave(u)); }
        ctx.fill();
        if (open > 0.6) {
          ctx.globalAlpha = (open - 0.6) / 0.4;
          ctx.font = `${Math.round(17 * k)}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('🦁', px + w * 0.5, y0 + h * 0.45 + wave(0.5));
        }
      }
      ctx.restore();
    }

    // Dingen die je pas ziet als je hoog komt. Elke soort hangt in zijn eigen hoogteband, vast in de wereld
    // (zoals de wolken), in vakjes van cell meter waarvan een deel iets bevat.
    drawSkyThings() {
      const ctx = this.ctx;
      const s = this.cam.s;
      const t = performance.now() / 1000;
      const xMin = this.cam.x - this.W / 2 / s, xMax = this.cam.x + this.W / 2 / s;
      const yMin = this.cam.y - this.H / 2 / s, yMax = this.cam.y + this.H / 2 / s;
      for (const L of SKY_THINGS) {
        if (yMax < L.from || yMin > L.to) continue;
        const pad = L.size * 1.5;
        const i0 = Math.floor((xMin - pad) / L.cell), i1 = Math.ceil((xMax + pad) / L.cell);
        const j0 = Math.floor((Math.max(yMin, L.from) - pad - L.from) / L.cell), j1 = Math.ceil((Math.min(yMax, L.to) + pad - L.from) / L.cell);
        if ((i1 - i0) * (j1 - j0) > 4000) continue; // veel te ver uitgezoomd: overslaan
        for (let j = Math.max(0, j0); j <= j1; j++) {
          for (let i = i0; i <= i1; i++) {
            const seed = i * 17.3 + j * 31.7 + L.seed;
            if (hash(seed) > L.chance) continue;
            const wx = (i + 0.15 + hash(seed + 1) * 0.7) * L.cell, wy = L.from + (j + 0.15 + hash(seed + 2) * 0.7) * L.cell;
            if (wy > L.to) continue;
            // aan de randen van de band dunnen ze uit (fade), zodat ze niet ineens ophouden
            const edge = Math.min(wy - L.from, L.to - wy) / (L.cell * 0.8);
            const a = clamp(edge, 0, 1);
            if (a <= 0) continue;
            const x = this.sx(wx), y = this.sy(wy);
            const px = Math.max(L.minPx, L.size * s); // grootte in pixels
            if (x < -px * 2 || x > this.W + px * 2 || y < -px || y > this.H + px) continue;
            ctx.save();
            ctx.globalAlpha = a;
            ctx.translate(x, y);
            const dir = hash(seed + 3) < 0.5 ? -1 : 1; // welke kant hij op kijkt
            L.draw(ctx, px, t + hash(seed + 4) * 10, dir, hash(seed + 5));
            ctx.restore();
          }
        }
      }
    }

    // Waar de voet van een heuvellaag op het scherm ligt. Hoe hoger Leeuwtje, hoe verder de horizon
    // onder hem wegzakt (zoals uit een vliegtuig): zo zie je aan de bergen hoe hoog je bent.
    // top = voet bij de grond (deel van H onder het midden), drop = hoeveel hij er hoog bij zakt, a = in hoeveel meter.
    hillBase(top, drop, a) {
      const h = Math.max(0, this.cam.y - 6);
      // nog hoger zakken ze helemaal weg: vanaf ± 700 m beginnen ze te zakken, in de ruimte (± 2200 m) zijn ze uit beeld
      const u = clamp((h - 700) / 1500, 0, 1), away = u * u * (3 - 2 * u);
      const base = this.H / 2 + this.H * (top + drop * (1 - Math.exp(-h / a)) + 0.8 * away);
      return Math.min(base, this.sy(0)); // nooit onder de grond
    }

    // Heuvels met parallax: f = hoeveel pixels ze opzij schuiven per meter die Leeuwtje vliegt (los van de zoom,
    // anders springen ze weg zodra de camera in- of uitzoomt, bv. bij een klap op de grond).
    // zoomPow: hoeveel ze meekrimpen met uitzoomen (0 = altijd even groot, zoals echt verre bergen).
    drawHillLayer(f, base, zoomPow, spacing, maxH, color, seed, snowy) {
      const ctx = this.ctx;
      const s = this.cam.s;
      const ls = Math.pow(s / C.basePxPerMeter, zoomPow) * clamp(this.H / 800, 0.7, 1.2);
      if (base - maxH * ls > this.H) return;
      const off = this.cam.x * f;
      const sp = spacing * ls;
      const i0 = Math.floor((off - sp) / sp), i1 = Math.ceil((off + this.W + sp) / sp);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(i0 * sp - off, this.H + 10);
      for (let i = i0; i <= i1; i++) {
        const x = i * sp - off;
        const h = (0.35 + hash(i + seed) * 0.65) * maxH * ls;
        ctx.lineTo(x - sp * 0.5, base - h * 0.35);
        ctx.lineTo(x, base - h);
      }
      ctx.lineTo(i1 * sp - off, this.H + 10);
      ctx.closePath();
      ctx.fill();
      if (snowy) {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        for (let i = i0; i <= i1; i++) {
          const h = (0.35 + hash(i + seed) * 0.65) * maxH * ls;
          if (h < maxH * ls * 0.85) continue;
          const x = i * sp - off;
          ctx.beginPath();
          ctx.moveTo(x, base - h);
          ctx.lineTo(x - sp * 0.12, base - h + h * 0.18);
          ctx.lineTo(x + sp * 0.12, base - h + h * 0.18);
          ctx.fill();
        }
      }
    }
    drawFarHills() {
      const sp = this.spaceAmount(); // vanuit de ruimte zijn de bergen ver weg en donker
      // in de ijszee worden ze lichtblauwe ijsbergen in de verte, op de geiservlakte grijsgroene bergen, in het lavaland donkerrood
      const mix = [[150, 120, 170, 1], [200, 228, 246, this.iceAmount()], [120, 138, 140, this.zoneAmount('geiser')], [96, 34, 34, this.zoneAmount('lava')]];
      const c = [0, 1, 2].map((j) => mix.reduce((v, m) => lerp(v, m[j], m[3]), 0));
      const col = `rgba(${Math.round(lerp(c[0], 55, sp))},${Math.round(lerp(c[1], 60, sp))},${Math.round(lerp(c[2], 105, sp))},0.55)`;
      this.drawHillLayer(0.6, this.hillBase(0.08, 0.34, 120), 0, 520, 190, col, 10, this.zoneAmount('lava') < 0.5);
    }
    // Heuvels vlakbij: savanne bruin, oase lichte duinen, op zee verdwijnen ze langzaam
    drawNearHills() {
      const x = this.cam.x, z = KH.zones;
      // voorbij de zee weer land: donkere rotsheuvels (geiservlakte), in het lavaland bijna zwart met een rode gloed
      const geiser = this.zoneAmount('geiser'), lava = this.zoneAmount('lava');
      if (geiser + lava > 0) {
        const r = lerp(78, 58, lava), g = lerp(86, 30, lava), b = lerp(78, 30, lava);
        this.drawHillLayer(2.2, this.hillBase(0.2, 0.42, 45), 0, 260, 120, `rgba(${r | 0},${g | 0},${b | 0},${0.75 * Math.min(1, geiser + lava)})`, 50, false);
        return;
      }
      const oase = clamp((x - z[1].from + 200) / 400, 0, 1), zee = clamp((x - z[2].from + 100) / 400, 0, 1);
      if (zee >= 1) return;
      const r = lerp(190, 225, oase), g = lerp(150, 195, oase), b = lerp(90, 130, oase);
      this.drawHillLayer(2.2, this.hillBase(0.2, 0.42, 45), 0, 260, 120, `rgba(${r | 0},${g | 0},${b | 0},${0.75 * (1 - zee)})`, 50, false);
    }

    // Wolken staan vast in de wereld (geen parallax): zo zie je altijd hoe hard je gaat, ook hoog in de lucht.
    // Een raster van vakjes (CLOUD_CELL m) met in een deel ervan een wolk, op elke hoogte vanaf CLOUD_MIN_Y.
    // Uitgezoomd tekenen we alleen elk 2e/4e/… vakje: dezelfde wolken blijven staan, er vallen er alleen wat weg.
    // Wolken op die "grove" vakjes (deelbaar door 2, 4, 8, …) zijn ook groter, dus uitgezoomd zie je de grote.
    drawClouds() {
      const ctx = this.ctx;
      const s = this.cam.s;
      const CELL = 16, MIN_Y = 14;
      const tz = (n) => { if (n === 0) return 12; let z = 0; n = Math.abs(n); while (n % 2 === 0 && z < 12) { n /= 2; z++; } return z; };
      // q = hoeveel keer we moeten halveren voor ± één wolk per 180 px. Niet in sprongen: de wolken die er
      // bij de volgende halvering af gaan (level == base) vervagen al geleidelijk terwijl je uitzoomt.
      const q = clamp(Math.log2(180 / (CELL * s)), 0, 12);
      const base = Math.floor(q), fade = 1 - (q - base);
      const step = 2 ** base;
      const span = CELL * step;
      const xMin = this.cam.x - this.W / 2 / s - 60, xMax = this.cam.x + this.W / 2 / s + 60;
      const yMax = this.cam.y + this.H / 2 / s + 30, yMin = Math.max(MIN_Y, this.cam.y - this.H / 2 / s - 30);
      if (yMax < MIN_Y) return;
      // in het lavaland zijn de wolken grijze rookwolken met een rode gloed
      const lava = this.zoneAmount('lava');
      const cr = Math.round(lerp(255, 120, lava)), cg = Math.round(lerp(255, 88, lava)), cb = Math.round(lerp(255, 84, lava));
      const i0 = Math.floor(xMin / span) * step, i1 = Math.ceil(xMax / span) * step;
      const j0 = Math.floor((yMin - MIN_Y) / span) * step, j1 = Math.ceil((yMax - MIN_Y) / span) * step;
      for (let j = Math.max(0, j0); j <= j1; j += step) {
        for (let i = i0; i <= i1; i += step) {
          const r = hash(i * 7.31 + j * 13.17);
          if (r < 0.8) continue; // ± een op de vijf vakjes
          const wx = (i + hash(i * 3.1 + j * 1.7)) * CELL;
          const wy = MIN_Y + (j + hash(i * 1.3 + j * 5.9)) * CELL;
          const level = Math.min(tz(i), tz(j), 8);
          // laag bij de grond blijven ze klein; de grote wolken hangen hoger
          const sizeM = Math.min((4 + (r - 0.8) * 30) * Math.pow(1.6, level), 4 + wy * 0.25);
          const size = Math.max(3, sizeM * s);
          const x = this.sx(wx), y = this.sy(wy);
          if (x < -size * 2 || x > this.W + size * 2 || y < -size || y > this.H + size) continue;
          const thin = (1 - clamp((wy - 1700) / 800, 0, 1)) * (level > base ? 1 : fade); // richting de ruimte verdwijnen de wolken
          if (thin <= 0) continue;
          ctx.fillStyle = `rgba(${cr},${cg},${cb},${(0.55 + hash(i + j * 3.3) * 0.35) * thin})`;
          ctx.beginPath();
          ctx.ellipse(x, y, size, size * 0.4, 0, 0, Math.PI * 2);
          ctx.ellipse(x - size * 0.45, y + size * 0.05, size * 0.5, size * 0.3, 0, 0, Math.PI * 2);
          ctx.ellipse(x + size * 0.4, y - size * 0.12, size * 0.55, size * 0.35, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Grond per omgeving: savanne (gras), oase (zand), zee (water). Elk stuk tekenen we apart.
    // Kraken in de grond na een aardbeving: zigzagscheuren vanuit het punt waar Leeuwtje neerkwam
    drawQuakeCracks(f) {
      if (!f.cracks || !f.cracks.length) return;
      const ctx = this.ctx, s = this.cam.s, gy = this.sy(0);
      if (gy > this.H + 20) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(45,25,10,0.85)'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const c of f.cracks) {
        if (Math.abs(c.x - this.cam.x) * s > this.W + c.len * s) continue;
        // naar links en naar rechts een scheur, die smaller wordt; plus een paar zijtakjes
        for (const dir of [-1, 1]) {
          const n = 7;
          let px = this.sx(c.x), py = gy;
          ctx.lineWidth = Math.max(1.5, clamp(c.len * 0.02, 0.1, 0.3) * s);
          ctx.beginPath(); ctx.moveTo(px, py);
          for (let i = 1; i <= n; i++) {
            const t = i / n;
            const x = this.sx(c.x + dir * c.len * t), y = gy + (hash(c.seed + i * 7.1 + dir) - 0.3) * Math.min(c.len, 4) * 0.25 * s;
            ctx.lineTo(x, Math.max(gy, y));
            if (i === 3 || i === 5) { // zijtakje naar beneden
              const bx = x + dir * c.len * 0.12 * s, by = gy + c.len * 0.18 * s * (0.6 + hash(c.seed + i));
              ctx.moveTo(x, Math.max(gy, y)); ctx.lineTo(bx, by); ctx.moveTo(x, Math.max(gy, y));
            }
            px = x; py = y;
          }
          ctx.stroke();
        }
        // donkere spleet in het midden
        ctx.fillStyle = 'rgba(30,15,5,0.7)';
        ctx.beginPath(); ctx.ellipse(this.sx(c.x), gy + 1, Math.min(c.len * 0.12, 1.4) * s, Math.max(2, Math.min(c.len * 0.03, 0.35) * s), 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Een opgeschoven zandhoop. x0 = de plek waar hij tegen Leeuwtje aan ligt, h = hoogte (m), dir = kant waar hij
    // naartoe schuift. Steil opgestuwd tegen zijn neus, de top door de tegenwind terug over hem heen geblazen,
    // en naar voren een lange, lage helling. wobble: de hoop is in beweging (de top golft wat).
    sandHeap(x0, h, dir, wobble = 0) {
      const ctx = this.ctx, s = this.cam.s, gy = this.sy(0);
      const t = performance.now() / 1000;
      const w = wobble ? Math.sin(t * 23) * 0.05 * h : 0, w2 = wobble ? Math.sin(t * 17 + 1) * 0.06 * h : 0;
      const P = (u, v) => [this.sx(x0 + dir * u * h), gy - v * h * s];
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.fillStyle = '#d9b46a';
      ctx.strokeStyle = 'rgba(90,60,20,0.65)'; ctx.lineWidth = Math.max(1.5, 0.07 * s);
      ctx.beginPath();
      ctx.moveTo(...P(-0.2, 0));
      ctx.quadraticCurveTo(...P(-0.05, 0.45), ...P(0, 0.8));                 // steile kant tegen Leeuwtje
      ctx.quadraticCurveTo(...P(-0.1, 1.0 + w / h), ...P(-0.3, 0.98 + w2 / h)); // top die terug krult
      ctx.quadraticCurveTo(...P(0.05, 1.18), ...P(0.4, 1.05));
      ctx.quadraticCurveTo(...P(1.0, 0.85), ...P(1.6, 0.4));                 // lange helling naar voren
      ctx.quadraticCurveTo(...P(2.2, 0.05), ...P(2.8, 0));
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // schaduwkant en korrels
      ctx.fillStyle = 'rgba(150,100,40,0.28)';
      ctx.beginPath(); ctx.moveTo(...P(-0.2, 0)); ctx.quadraticCurveTo(...P(-0.05, 0.45), ...P(0, 0.8)); ctx.quadraticCurveTo(...P(0.3, 0.5), ...P(0.5, 0)); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,200,0.45)';
      ctx.beginPath(); ctx.moveTo(...P(0.1, 1.0)); ctx.quadraticCurveTo(...P(0.6, 1.0), ...P(1.2, 0.6)); ctx.quadraticCurveTo(...P(0.6, 0.85), ...P(0.1, 1.0)); ctx.fill();
      ctx.fillStyle = 'rgba(120,80,30,0.45)';
      for (let i = 0; i < 7; i++) { const [px, py] = P(0.2 + hash(i * 3.3) * 1.6, 0.1 + hash(i * 7.7) * 0.5); ctx.fillRect(px, py, Math.max(1.5, 0.06 * s), Math.max(1.5, 0.06 * s)); }
      ctx.restore();
    }
    drawMounds(f) {
      if (!f.mounds) return;
      for (const m of f.mounds) if (Math.abs(m.x - this.cam.x) * this.cam.s < this.W + 200) this.sandHeap(m.x, m.size, m.dir || 1);
    }
    // De zandhoop die Leeuwtje voor zich uit schuift; ingegraven: zijn kop zit in de hoop, staart steekt eruit
    drawPile(f) {
      const dir = f.pileDir || 1;
      if (f.stuck && f.stuck.side === 'dig') { this.sandHeap(f.x + dir * 0.3, C.pileMax * 0.75, dir); return; }
      if (f.pile > 0.05) this.sandHeap(f.x + dir * C.lionRadius * 0.9, f.pile, dir, Math.abs(f.vx) > 1);
    }

    // Zeebodem: zand met wat stenen en wuivend zeewier
    drawSeabed(X0, X1, a, b, bed) {
      const ctx = this.ctx, s = this.cam.s, t = performance.now() / 1000;
      const g = ctx.createLinearGradient(0, bed, 0, bed + 6 * s);
      g.addColorStop(0, '#8f8a62'); g.addColorStop(1, '#3d4a3e');
      ctx.fillStyle = g;
      ctx.fillRect(X0, bed, X1 - X0, this.H - bed);
      const sp = 7;
      for (let i = Math.floor(a / sp); i * sp < b; i++) {
        const h = hash(i * 5.1 + 3);
        const x = this.sx(i * sp + hash(i * 2.3) * sp);
        if (h < 0.35) { // steen
          ctx.fillStyle = '#5a6158';
          ctx.beginPath(); ctx.ellipse(x, bed, (0.6 + h * 2) * s, (0.4 + h) * s, 0, Math.PI, 0); ctx.fill();
        } else if (h > 0.6) { // zeewier
          const len = (2 + (h - 0.6) * 12) * s;
          ctx.strokeStyle = h > 0.8 ? '#3f7d3a' : '#5f8f2e'; ctx.lineWidth = Math.max(1.5, 0.25 * s); ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x, bed);
          const sway = Math.sin(t * 1.3 + i) * 0.25 * len;
          ctx.quadraticCurveTo(x - sway, bed - len * 0.5, x + sway, bed - len);
          ctx.stroke();
        }
      }
    }
    // Onder water: blauwe waas over alles wat onder het wateroppervlak zit (ook over Leeuwtje)
    drawWaterTint() {
      const gy = this.sy(0);
      if (gy > this.H) return;
      const s = this.cam.s, zs = KH.zones;
      this.ctx.fillStyle = 'rgba(30,110,170,0.28)';
      for (let k = 0; k < zs.length; k++) { // alleen boven de zee (voorbij het IJspaleis is weer land)
        if (!zs[k].sea) continue;
        const x0 = Math.max(0, this.sx(zs[k].from)), x1 = Math.min(this.W, k + 1 < zs.length ? this.sx(zs[k + 1].from) : this.W);
        if (x1 > x0) this.ctx.fillRect(x0, Math.max(0, gy + Math.max(1, 0.15 * s)), x1 - x0, this.H);
      }
    }

    drawGround() {
      const ctx = this.ctx;
      const gy = this.sy(0);
      if (gy > this.H) return;
      const s = this.cam.s;
      const xL = this.cam.x - this.W / 2 / s, xR = this.cam.x + this.W / 2 / s;
      const zs = KH.zones;
      const t = performance.now() / 1000;
      for (let k = 0; k < zs.length; k++) {
        const a = Math.max(xL, zs[k].from), b = Math.min(xR, k + 1 < zs.length ? zs[k + 1].from : Infinity);
        if (a >= b) continue;
        const X0 = Math.floor(this.sx(a)), X1 = Math.ceil(this.sx(b));
        const key = zs[k].key, sea = !!zs[k].sea, ice = key === 'ijs';
        // de zee wordt dieper steeds donkerder (vast in de wereld, zodat je dat ziet als je duikt), met een zandbodem
        const bed = this.sy(-C.sea.depth);
        const g = sea ? ctx.createLinearGradient(0, gy, 0, bed) : ctx.createLinearGradient(0, gy, 0, this.H);
        const col = ice ? ['#d6f2fc', '#8fd0ea', '#1d5478'] : sea ? ['#7cc7e8', '#3f93c8', '#0c2c4e'] : key === 'oase' ? ['#f0d898', '#dcb96c', '#b08a45']
          : key === 'geiser' ? ['#7d8a62', '#4f5049', '#2c2b28'] : key === 'lava' ? ['#4a3a36', '#2c2422', '#120c0c'] : ['#d4b65a', '#b8963f', '#8a6a2c'];
        g.addColorStop(0, col[0]); g.addColorStop(sea ? 0.01 : 0.05, col[1]); g.addColorStop(1, col[2]);
        ctx.fillStyle = g;
        ctx.fillRect(X0, gy, X1 - X0, this.H - gy);
        if (sea && bed < this.H) this.drawSeabed(X0, X1, a, b, bed);
        ctx.fillStyle = ice ? '#ffffff' : sea ? '#d8f1fb' : key === 'oase' ? '#f8e6b0' : key === 'geiser' ? '#8fa069' : key === 'lava' ? '#5a4842' : '#e3c86e';
        ctx.fillRect(X0, gy, X1 - X0, Math.max(2, 0.3 * s));
        if (sea) {
          // golfjes
          ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = Math.max(1.5, 0.25 * s);
          const step = 6;
          ctx.beginPath();
          for (let i = Math.floor(a / step); i * step < b; i++) {
            const wx = i * step + Math.sin(t + i) * 1.2;
            const x = this.sx(wx), r = 1.4 * s;
            ctx.moveTo(x - r, gy); ctx.quadraticCurveTo(x, gy - r * 0.8, x + r, gy);
          }
          ctx.stroke();
          continue;
        }
        if (s > 3 && key === 'savanne') {
          // grasplukjes
          ctx.strokeStyle = '#9c7d2c';
          ctx.lineWidth = 1.5;
          const step = 1.2;
          ctx.beginPath();
          for (let i = Math.floor(a / step); i <= Math.ceil(b / step); i++) {
            if (hash(i) < 0.5) continue;
            const x = this.sx(i * step + hash(i + 3) * step);
            const h = (0.3 + hash(i + 9) * 0.5) * s;
            ctx.moveTo(x, gy); ctx.lineTo(x - h * 0.3, gy - h);
            ctx.moveTo(x, gy); ctx.lineTo(x + h * 0.25, gy - h * 0.9);
          }
          ctx.stroke();
        }
        if (key === 'geiser') {
          // warme poeltjes (helderblauw met een randje kalk) en plukjes mos
          const sp = 70;
          for (let i = Math.floor(a / sp); i * sp < b; i++) {
            if (hash(i * 5 + 1) < 0.45) continue;
            const wx = i * sp + hash(i * 3.3) * 30;
            if (wx < zs[k].from + 20 || (k + 1 < zs.length && wx > zs[k + 1].from - 20)) continue;
            if (KH.obstacles.some((o) => Math.abs(o.x - wx) < o.width * 0.7)) continue;
            const w = (6 + hash(i) * 7) * s;
            ctx.fillStyle = '#e8e2cf';
            ctx.beginPath(); ctx.ellipse(this.sx(wx), gy + 0.4 * s, w * 1.15, Math.max(2.5, 0.95 * s), 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#3fb7c9';
            ctx.beginPath(); ctx.ellipse(this.sx(wx), gy + 0.45 * s, w, Math.max(2, 0.7 * s), 0, 0, Math.PI * 2); ctx.fill();
          }
          if (s > 3) {
            ctx.fillStyle = '#8fa069';
            const step = 2.5;
            for (let i = Math.floor(a / step); i <= Math.ceil(b / step); i++) {
              if (hash(i * 1.7) < 0.6) continue;
              const r = (0.3 + hash(i + 2) * 0.4) * s;
              ctx.beginPath(); ctx.ellipse(this.sx(i * step), gy, r * 1.6, r, 0, Math.PI, 0); ctx.fill();
            }
          }
        }
        if (key === 'lava') {
          // gloeiende scheuren in de zwarte grond en hier en daar een plas lava
          const glow = 0.7 + 0.3 * Math.sin(t * 2);
          const sp = 55;
          for (let i = Math.floor(a / sp); i * sp < b; i++) {
            const wx = i * sp + hash(i * 4.1) * 25;
            if (wx < zs[k].from + 10 || (k + 1 < zs.length && wx > zs[k + 1].from - 10)) continue;
            if (KH.obstacles.some((o) => Math.abs(o.x - wx) < o.width * 0.6)) continue;
            if (hash(i * 2.7) < 0.4) {
              const w = (5 + hash(i) * 9) * s;
              ctx.fillStyle = `rgba(255,${110 + Math.round(60 * glow)},30,1)`;
              ctx.beginPath(); ctx.ellipse(this.sx(wx), gy + 0.35 * s, w, Math.max(2, 0.6 * s), 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = 'rgba(255,230,120,0.7)';
              ctx.beginPath(); ctx.ellipse(this.sx(wx) - w * 0.2, gy + 0.3 * s, w * 0.35, Math.max(1, 0.2 * s), 0, 0, Math.PI * 2); ctx.fill();
            } else {
              ctx.strokeStyle = `rgba(255,${90 + Math.round(60 * glow)},30,0.85)`; ctx.lineWidth = Math.max(1, 0.25 * s);
              const x0 = this.sx(wx), d = 0.6 * s;
              ctx.beginPath(); ctx.moveTo(x0, gy + d * 0.5);
              for (let q = 1; q <= 4; q++) ctx.lineTo(x0 + q * 2.2 * s * (hash(i + q) < 0.5 ? 1 : 0.7), gy + d * (0.5 + q * 1.4 + (hash(i * q) - 0.5) * 1.5));
              ctx.stroke();
            }
          }
        }
        if (key === 'oase') {
          // vijvertjes in het zand
          const sp = 90;
          for (let i = Math.floor(a / sp); i * sp < b; i++) {
            if (hash(i * 7 + 2) < 0.5) continue;
            const wx = i * sp + hash(i * 3) * 40;
            if (wx < zs[k].from + 20 || (k + 1 < zs.length && wx > zs[k + 1].from - 20)) continue;
            const w = (8 + hash(i) * 8) * s;
            ctx.fillStyle = '#5ab0d8';
            ctx.beginPath(); ctx.ellipse(this.sx(wx), gy + 0.4 * s, w, Math.max(2, 0.7 * s), 0, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
    }

    // Acacia's zijn reuzen: hoger dan het scherm als je ingezoomd bent.
    drawTrees(f) {
      const ctx = this.ctx;
      const s = this.cam.s;
      const spacing = 80;
      const xMin = this.cam.x - this.W / 2 / s - 30, xMax = this.cam.x + this.W / 2 / s + 30;
      for (let i = Math.floor(xMin / spacing); i <= Math.ceil(xMax / spacing); i++) {
        if (hash(i * 13) < 0.45) continue;
        const wx = i * spacing + hash(i * 17) * spacing * 0.6;
        if (wx > f.ramp.startX - 50 && wx < 20) continue; // niet door de schans heen
        if (KH.obstacles.some((o) => Math.abs(o.x - wx) < o.width + 20)) continue;
        const h = 20 + hash(i * 19) * 12;
        const zone = KH.zoneAt(wx).key;
        if (zone === 'oase') this.drawPalm(this.sx(wx), this.sy(0), h * 0.9 * s, hash(i) < 0.5 ? 1 : -1);
        else if (zone === 'zee') { if (hash(i * 23) < 0.6) this.drawBoat(this.sx(wx), this.sy(0), s, i); }
        else if (zone === 'ijs') { if (hash(i * 23) < 0.75) this.drawFloe(this.sx(wx), this.sy(0), s, i); }
        else if (zone === 'geiser') this.drawGeyser(this.sx(wx), this.sy(0), s, i);
        else if (zone === 'lava') { if (hash(i * 23) < 0.7) this.drawLavaVent(this.sx(wx), this.sy(0), s, i); }
        else this.drawAcacia(this.sx(wx), this.sy(0), h * s);
      }
    }

    // Palmboom (oase): gebogen stam met ringen en een kruin van bladeren
    drawPalm(x, y, h, dir = 1, nuts = true) {
      const ctx = this.ctx;
      const tx = x + dir * h * 0.22, ty = y - h;
      ctx.strokeStyle = '#8a6238'; ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(2, h * 0.07);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + dir * h * 0.02, y - h * 0.6, tx, ty); ctx.stroke();
      ctx.strokeStyle = '#6b4a28'; ctx.lineWidth = Math.max(1, h * 0.012);
      ctx.beginPath();
      for (let k = 1; k < 9; k++) { const u = k / 9, px = x + dir * h * 0.22 * u * u, py = y - h * u; ctx.moveTo(px - h * 0.03, py); ctx.lineTo(px + h * 0.03, py - h * 0.01); }
      ctx.stroke();
      ctx.fillStyle = '#4f8a2a';
      for (let k = 0; k < 7; k++) {
        const a = -Math.PI + (k / 6) * Math.PI;
        const ex = tx + Math.cos(a) * h * 0.38, ey = ty + Math.sin(a) * h * 0.12 + h * 0.08;
        ctx.beginPath(); ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo((tx + ex) / 2, ty - h * 0.14, ex, ey);
        ctx.quadraticCurveTo((tx + ex) / 2, ty - h * 0.04, tx, ty);
        ctx.fill();
      }
      if (nuts) { ctx.fillStyle = '#6b4226'; for (const d of [-1, 1]) { ctx.beginPath(); ctx.arc(tx + d * h * 0.03, ty + h * 0.04, h * 0.03, 0, Math.PI * 2); ctx.fill(); } }
    }

    // Geiser (geiservlakte): een kalkheuveltje met een gat. Om de paar tellen spuit er een hoge straal water uit,
    // daarna dampt hij nog wat na.
    drawGeyser(x, y, s, i) {
      const ctx = this.ctx, t = performance.now() / 1000;
      const w = (3 + hash(i * 5) * 3) * s, h = (1 + hash(i * 7) * 1.2) * s;
      const period = 5 + hash(i * 3) * 5, ph = ((t + hash(i) * 10) % period) / period;
      // straal: snel omhoog, even hoog, dan zakt hij weer in
      const jet = ph < 0.35 ? Math.sin((ph / 0.35) * Math.PI) : 0;
      const top = (14 + hash(i * 9) * 16) * s * jet;
      if (jet > 0.02) {
        const g = ctx.createLinearGradient(0, y - h - top, 0, y - h);
        g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(225,245,250,0.9)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(x - w * 0.15, y - h); ctx.lineTo(x - w * 0.35, y - h - top); ctx.lineTo(x + w * 0.35, y - h - top); ctx.lineTo(x + w * 0.15, y - h); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x + (k - 1) * w * 0.35, y - h - top, w * 0.35 * jet, 0, Math.PI * 2); ctx.fill(); }
      }
      // damp die blijft hangen
      for (let k = 0; k < 3; k++) {
        const u = ((t * 0.25 + k / 3 + hash(i)) % 1);
        ctx.fillStyle = `rgba(240,244,240,${0.35 * (1 - u)})`;
        ctx.beginPath(); ctx.arc(x + Math.sin(u * 4 + k) * w * 0.4, y - h - u * 8 * s, (0.8 + u * 2.2) * s, 0, Math.PI * 2); ctx.fill();
      }
      // kalkheuveltje met een gat
      ctx.fillStyle = '#d9d2bb'; ctx.strokeStyle = '#8f8670'; ctx.lineWidth = Math.max(1, 0.15 * s);
      ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x - w * 0.5, y - h * 1.1, x - w * 0.2, y - h); ctx.lineTo(x + w * 0.2, y - h); ctx.quadraticCurveTo(x + w * 0.5, y - h * 1.1, x + w, y); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3fb7c9';
      ctx.beginPath(); ctx.ellipse(x, y - h, w * 0.2, Math.max(1, h * 0.15), 0, 0, Math.PI * 2); ctx.fill();
    }

    // Lavabron (lavaland): een zwart rotsje waar af en toe gloeiende lavaspetters uit springen, en wat rook
    drawLavaVent(x, y, s, i) {
      const ctx = this.ctx, t = performance.now() / 1000;
      const w = (2.5 + hash(i * 5) * 3) * s, h = (2 + hash(i * 7) * 3) * s;
      const glow = 0.7 + 0.3 * Math.sin(t * 3 + i);
      // rook
      for (let k = 0; k < 3; k++) {
        const u = ((t * 0.2 + k / 3 + hash(i)) % 1);
        ctx.fillStyle = `rgba(60,50,50,${0.35 * (1 - u)})`;
        ctx.beginPath(); ctx.arc(x + u * 5 * s + Math.sin(u * 5 + k) * w * 0.3, y - h - u * 14 * s, (1 + u * 3) * s, 0, Math.PI * 2); ctx.fill();
      }
      // spetters
      for (let k = 0; k < 4; k++) {
        const u = ((t * 0.7 + k / 4 + hash(i * 3)) % 1), dir = hash(i * 11 + k) - 0.5;
        const px = x + dir * 8 * s * u, py = y - h - (Math.sin(u * Math.PI) * (5 + hash(k + i) * 5)) * s;
        ctx.fillStyle = `rgba(255,${150 + Math.round(80 * (1 - u))},40,${1 - u * 0.6})`;
        ctx.beginPath(); ctx.arc(px, py, Math.max(1.2, 0.35 * s), 0, Math.PI * 2); ctx.fill();
      }
      // rotskegeltje met een gloeiende top en een lavastroompje
      ctx.fillStyle = '#2b2322'; ctx.strokeStyle = '#120c0c'; ctx.lineWidth = Math.max(1, 0.15 * s);
      ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x - w * 0.25, y - h); ctx.lineTo(x + w * 0.25, y - h); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = `rgba(255,${110 + Math.round(70 * glow)},30,1)`;
      ctx.beginPath(); ctx.ellipse(x, y - h, w * 0.25, Math.max(1, 0.3 * s), 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(255,${100 + Math.round(60 * glow)},30,0.9)`; ctx.lineWidth = Math.max(1, 0.3 * s);
      ctx.beginPath(); ctx.moveTo(x + w * 0.1, y - h); ctx.quadraticCurveTo(x + w * 0.45, y - h * 0.5, x + w * 0.55, y); ctx.stroke();
    }

    // IJsschots (ijszee): een plat wit stuk ijs dat op het water dobbert, soms met een klein bergje erop
    drawFloe(x, y, s, i) {
      const ctx = this.ctx;
      const bob = Math.sin(performance.now() / 700 + i) * 0.25 * s;
      const w = (5 + hash(i * 5) * 7) * s, h = (0.8 + hash(i * 7) * 0.6) * s, peak = hash(i * 11) < 0.45 ? (3 + hash(i * 13) * 5) * s : 0;
      ctx.fillStyle = '#f4fbff'; ctx.strokeStyle = '#7fb8d6'; ctx.lineWidth = Math.max(1, 0.2 * s);
      ctx.beginPath();
      ctx.moveTo(x - w, y + bob); ctx.lineTo(x - w * 0.85, y - h + bob);
      if (peak) { ctx.lineTo(x - w * 0.35, y - h + bob); ctx.lineTo(x - w * 0.05, y - h - peak + bob); ctx.lineTo(x + w * 0.35, y - h + bob); }
      ctx.lineTo(x + w * 0.9, y - h + bob); ctx.lineTo(x + w, y + bob); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(160,210,236,0.55)'; // schaduwkant
      ctx.fillRect(x - w * 0.85, y - h * 0.35 + bob, w * 1.75, h * 0.35);
    }

    // Zeilbootje op het water
    drawBoat(x, y, s, i) {
      const ctx = this.ctx;
      const bob = Math.sin(performance.now() / 600 + i) * 0.3 * s;
      const w = 6 * s;
      ctx.fillStyle = hash(i) < 0.5 ? '#b8322a' : '#7a5a3a';
      ctx.beginPath(); ctx.moveTo(x - w, y - 1.6 * s + bob); ctx.lineTo(x + w, y - 1.6 * s + bob); ctx.lineTo(x + w * 0.7, y + bob); ctx.lineTo(x - w * 0.7, y + bob); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = Math.max(1, 0.25 * s);
      ctx.beginPath(); ctx.moveTo(x, y - 1.6 * s + bob); ctx.lineTo(x, y - 11 * s + bob); ctx.stroke();
      ctx.fillStyle = '#fbf7ec';
      ctx.beginPath(); ctx.moveTo(x + 0.3 * s, y - 10.5 * s + bob); ctx.lineTo(x + 5 * s, y - 2.5 * s + bob); ctx.lineTo(x + 0.3 * s, y - 2.5 * s + bob); ctx.closePath(); ctx.fill();
    }

    drawAcacia(x, y, h) {
      const ctx = this.ctx;
      ctx.strokeStyle = '#5b3d22';
      ctx.lineWidth = Math.max(2, h * 0.06);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x - h * 0.05, y - h * 0.5, x + h * 0.05, y - h * 0.8);
      ctx.moveTo(x, y - h * 0.45);
      ctx.lineTo(x - h * 0.3, y - h * 0.8);
      ctx.moveTo(x + h * 0.02, y - h * 0.55);
      ctx.lineTo(x + h * 0.35, y - h * 0.82);
      ctx.stroke();
      ctx.fillStyle = '#5f7f2f';
      ctx.beginPath();
      ctx.ellipse(x, y - h * 0.88, h * 0.6, h * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#76983a';
      ctx.beginPath();
      ctx.ellipse(x - h * 0.1, y - h * 0.93, h * 0.4, h * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Afstandsbordjes elke 100 m
    drawSigns() {
      const ctx = this.ctx;
      const s = this.cam.s;
      const step = s < 2 ? 500 : 100;
      const xMin = this.cam.x - this.W / 2 / s, xMax = this.cam.x + this.W / 2 / s;
      const u = clamp(s / C.basePxPerMeter, 0.4, 1); // bordgrootte schaalt mee met zoom
      const fs = Math.round(26 * u);
      ctx.font = `bold ${fs}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      for (let i = Math.max(1, Math.floor(xMin / step)); i <= Math.ceil(xMax / step); i++) {
        const x = this.sx(i * step), y = this.sy(0);
        const ph = 110 * u;
        ctx.fillStyle = '#6b4a2b';
        ctx.fillRect(x - 4 * u, y - ph, 8 * u, ph);
        const label = `${i * step} m`;
        const w = ctx.measureText(label).width + 20 * u;
        ctx.fillStyle = '#c99a5b';
        ctx.fillRect(x - w / 2, y - ph - fs * 1.5, w, fs * 1.6);
        ctx.fillStyle = '#3d2814';
        ctx.fillText(label, x, y - ph - fs * 0.35);
      }
    }

    // ---------- Leeuwenrots en schans ----------
    // De Leeuwenrots is een savanneberg van rode zandsteen: een hoge toren met een loodrechte wand,
    // bovenop een pluk droog gras die over de rand hangt. Daarvoor ligt de kom (lengte-deel) die
    // aan het eind omhoog krult tot een scherpe rand. Over de kom ligt een laag goudgeel gras (drawRamp).
    drawRock(f) {
      const ctx = this.ctx;
      const s = this.cam.s;
      const rp = f.ramp.points;
      const top = f.ramp.top, base = f.ramp.base;
      const wx = f.ramp.wallX;                  // x van de loodrechte wand
      const end = rp[rp.length - 1];
      const tw = f.ramp.topW;                   // breedte van de toren (zie buildRamp)
      const L = wx - tw;                        // linkerkant van de toren
      // linkerflank: onderaan breder, grillig, met een ronde schouder bovenaan
      const outline = [[L - 7, 0]];
      for (let k = 1; k <= 8; k++) {
        const t = k / 9;
        outline.push([L - 7 * (1 - t) * (1 - t) + (hash(k * 3.7) - 0.5) * 2.2, top * 0.9 * t]);
      }
      outline.push([L + tw * 0.04, top * 0.96], [rp[0].x - 1.0, top - 0.6], [rp[0].x - 0.3, top]);
      // langs de wand en de kom
      for (let i = 0; i < rp.length; i += 3) outline.push([rp[i].x, rp[i].y]);
      outline.push([end.x, end.y]);
      // de rand en de voorkant onder de rand
      outline.push([end.x - 0.7, end.y - 1.4], [end.x - 1.6, end.y * 0.7], [end.x - 0.6, end.y * 0.4], [end.x - 2.8, 0]);
      const path = () => { ctx.beginPath(); outline.forEach(([x, y], i) => (i ? ctx.lineTo(this.sx(x), this.sy(y)) : ctx.moveTo(this.sx(x), this.sy(y)))); ctx.closePath(); };

      ctx.fillStyle = '#c06d3e';
      path(); ctx.fill();
      ctx.save(); path(); ctx.clip();
      const x0 = L - 9, x1 = end.x + 3;
      // zandsteenlagen: golvende banden
      ctx.fillStyle = 'rgba(120,48,18,0.14)';
      const bandH = 2.8;
      for (let k = 0; k * bandH < top + 2; k += 2) {
        ctx.beginPath();
        for (let x = x0; x <= x1; x += 2) ctx.lineTo(this.sx(x), this.sy(k * bandH + Math.sin(x * 0.13 + k) * 0.6));
        for (let x = x1; x >= x0; x -= 2) ctx.lineTo(this.sx(x), this.sy((k + 1) * bandH + Math.sin(x * 0.11 + k * 2) * 0.6));
        ctx.closePath(); ctx.fill();
      }
      // licht langs de wand, schaduw onderaan
      const lg = ctx.createLinearGradient(this.sx(wx - 6), 0, this.sx(wx), 0);
      lg.addColorStop(0, 'rgba(255,200,140,0)'); lg.addColorStop(1, 'rgba(255,200,140,0.28)');
      ctx.fillStyle = lg;
      ctx.fillRect(this.sx(wx - 6), this.sy(top + 1), 6 * s, (top + 1 - base) * s);
      const sg = ctx.createLinearGradient(0, this.sy(0), 0, this.sy(Math.min(base, 10)));
      sg.addColorStop(0, 'rgba(70,25,8,0.35)'); sg.addColorStop(1, 'rgba(70,25,8,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(this.sx(x0), this.sy(Math.min(base, 10)), (x1 - x0) * s, Math.min(base, 10) * s);
      // scheurtjes
      ctx.strokeStyle = 'rgba(60,25,10,0.45)'; ctx.lineWidth = Math.max(1, this.inkW * 0.6); ctx.lineCap = 'round';
      ctx.beginPath();
      const crack = (cx, cy, k) => {
        let x = cx, y = cy;
        ctx.moveTo(this.sx(x), this.sy(y));
        for (let j = 0; j < 3; j++) {
          x += (hash(k * 7 + j) - 0.5) * 1.4; y -= 0.6 + hash(k * 11 + j) * 0.9;
          ctx.lineTo(this.sx(x), this.sy(y));
        }
      };
      const nTower = 4 + Math.floor(f.ramp.height / 7);
      for (let k = 0; k < nTower; k++) crack(L + 2 + hash(k * 5.1) * (tw - 4), 3 + hash(k * 9.3) * (top - 6), k);
      const nBase = 2 + Math.floor((end.x - wx) / 9);
      for (let k = 0; k < nBase; k++) crack(wx + 3 + hash(k * 4.3 + 50) * (end.x - wx - 6), 2 + hash(k * 6.7 + 50) * (base - 4), k + 50);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = INK; ctx.lineWidth = this.inkW; ctx.lineJoin = 'round';
      path(); ctx.stroke();

      // keien aan de voet
      for (const [bx, br] of [[L - 6.5, 1.6], [L - 3.8, 1.0], [end.x - 1.2, 1.3], [end.x + 1.0, 0.8]]) {
        ctx.fillStyle = '#b1603a';
        ctx.beginPath(); ctx.ellipse(this.sx(bx), this.sy(br * 0.55), br * s, br * 0.65 * s, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = this.inkW; ctx.stroke();
      }

      // acacia bovenop (het gras over de bovenkant hoort bij de baan, zie drawRamp)
      this.drawAcacia(this.sx(L + tw * 0.4), this.sy(top + 0.15), 9 * s);

      // bordje
      if (s > 4) {
        ctx.fillStyle = '#4a2612';
        ctx.font = `bold ${clamp(s * 0.8, 10, 34)}px 'Segoe Print', 'Comic Sans MS', cursive`;
        ctx.textAlign = 'center';
        ctx.fillText(KH.t('Leeuwenrots'), this.sx(wx - tw * 0.5), this.sy(Math.min(top * 0.45, 8)));
      }
    }

    // Hoe ver een graspluk op plek x (m) naar beneden hangt: puntige plukken met wisselende lengte.
    grassDrip(x, cell = 1.7, maxLen = 2.2) {
      const k0 = Math.floor(x / cell);
      let d = 0;
      for (let k = k0 - 1; k <= k0 + 1; k++) {
        const c = (k + 0.3 + hash(k * 2.3) * 0.4) * cell;
        const len = (0.25 + hash(k * 5.9 + 1) * 0.75) * maxLen;
        const w = cell * 0.42;
        const u = Math.abs(x - c) / w;
        if (u < 1) d = Math.max(d, len * Math.pow(1 - u, 1.4));
      }
      return d;
    }

    // Sprietjes droog gras langs een rand; elke punt heeft een richting (nx, ny) naar buiten.
    grassBlades(list) {
      const ctx = this.ctx;
      const s = this.cam.s;
      if (s < 4) return;
      ctx.strokeStyle = '#a77f27'; ctx.lineWidth = Math.max(1, this.inkW * 0.55); ctx.lineCap = 'round';
      ctx.beginPath();
      list.forEach((p, i) => {
        if (hash(i * 3.1 + p.x) < 0.45) return;
        const h = 0.25 + hash(i * 7.7) * 0.35, lean = (hash(i * 2.9) - 0.5) * 0.5;
        const bx = this.sx(p.x), by = this.sy(p.y);
        ctx.moveTo(bx, by); ctx.lineTo(bx + (p.nx * h + lean * -p.ny * h) * s, by - (p.ny * h + lean * p.nx * h) * s);
      });
      ctx.stroke();
    }

    // dikte van de inktlijn: groeit iets mee met de zoom
    get inkW() { return clamp(this.cam.s * 0.07, 1.6, 3.2); }

    // Lijn met inktrand: eerst dik in inkt, dan smaller in de kleur
    inkLine(draw, width, color) {
      const ctx = this.ctx;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = INK; ctx.lineWidth = width + this.inkW * 2; draw(); ctx.stroke();
      ctx.strokeStyle = color; ctx.lineWidth = width; draw(); ctx.stroke();
    }

    // De baan: een laag goudgeel gras en zand over de kom, opgehoopt tegen de voet van de wand,
    // met plukken die naar beneden hangen. De bovenkant is precies de baan waar Leeuwtje over glijdt.
    drawRamp(f) {
      const ctx = this.ctx;
      const s = this.cam.s;
      const pts = f.ramp.points;
      const i0 = 0;                                       // de hele baan, ook de vlakke bovenkant
      const sStart = pts[i0].s;
      const topE = [], botE = [];
      for (let i = i0; i < pts.length; i++) {
        const p = pts[i], q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)];
        const dx = q.x - o.x, dy = q.y - o.y, d = Math.hypot(dx, dy) || 1;
        const nx = dy / d, ny = -dx / d;                    // naar binnen (de berg in)
        const toEnd = f.ramp.length - p.s;
        const t = 1.2 * Math.min(1, 0.35 + (p.s - sStart) / 1.5, 0.15 + toEnd / 2.5); // laag even dik over de hele baan, puntig bij de rand
        const drip = -ny > 0.75 ? this.grassDrip(p.s) * Math.min(1, (p.s - sStart) / 6, toEnd / 4) : 0;
        topE.push({ x: p.x, y: p.y, nx: -nx, ny: -ny });
        botE.push([p.x + nx * t, p.y + ny * t - drip]);
      }
      ctx.beginPath();
      topE.forEach((p, i) => (i ? ctx.lineTo(this.sx(p.x), this.sy(p.y)) : ctx.moveTo(this.sx(p.x), this.sy(p.y))));
      for (let i = botE.length - 1; i >= 0; i--) ctx.lineTo(this.sx(botE[i][0]), this.sy(botE[i][1]));
      ctx.closePath();
      ctx.fillStyle = '#d9ae48'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = this.inkW; ctx.lineJoin = 'round'; ctx.stroke();
      // lichte bovenkant
      ctx.strokeStyle = '#f2d685'; ctx.lineWidth = Math.max(1.2, 0.28 * s); ctx.lineCap = 'round';
      ctx.beginPath();
      topE.forEach((p, i) => { const x = this.sx(p.x + p.nx * -0.2), y = this.sy(p.y + p.ny * -0.2); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.stroke();
      // donkere grasstreepjes in de laag
      if (s > 5) {
        ctx.strokeStyle = 'rgba(150,105,30,0.55)'; ctx.lineWidth = Math.max(1, this.inkW * 0.5);
        ctx.beginPath();
        for (let i = 6; i < topE.length; i += 7) {
          const p = topE[i];
          const x = p.x - p.nx * 0.6, y = p.y - p.ny * 0.6;
          ctx.moveTo(this.sx(x), this.sy(y)); ctx.lineTo(this.sx(x + 0.35), this.sy(y + 0.25));
        }
        ctx.stroke();
      }
      this.grassBlades(topE.filter((_, i) => i % 3 === 0));
    }

    // ---------- obstakels ----------
    drawObstacle(ob, f) {
      const ctx = this.ctx;
      const s = this.cam.s;
      const broken = f.isBroken(ob);
      const x = this.sx(ob.x), gy = this.sy(0);
      const w = ob.width * s, h = ob.height * s;
      if (x + w < -50 || x - w > this.W + 400) return;

      if (ob.id === 'termiet') return this.drawTermite(x, gy, w, h, s, broken);
      if (ob.id === 'palm') return this.drawBigPalm(x, gy, w, h, s, broken);
      if (ob.id === 'vuurtoren') return this.drawLighthouse(x, gy, w, h, s, broken);
      if (ob.id === 'baobab') return this.drawBaobab(x, gy, w, h, s, broken);
      if (ob.id === 'piratenschip') return this.drawPirateShip(x, gy, w, h, s, broken);
      if (ob.id === 'ijsberg') return this.drawIceberg(x, gy, w, h, s, broken);
      if (ob.id === 'ijspaleis') return this.drawIcePalace(x, gy, w, h, s, broken);
      if (ob.id === 'basalt') return this.drawBasalt(x, gy, w, h, s, broken);
      if (ob.id === 'trol') return this.drawGiantGeyser(x, gy, w, h, s, broken, f ? f.time : performance.now() / 1000);
      if (ob.id === 'vulkaan') return this.drawLavaVolcano(x, gy, w, h, s, broken);
      {
        if (broken) {
          ctx.fillStyle = '#8e8a83';
          for (let k = 0; k < 9; k++) {
            const rx = x + (hash(k) - 0.5) * w * 2.2, rs = (1.5 + hash(k + 4) * 3) * s;
            ctx.beginPath(); ctx.ellipse(rx, gy - rs * 0.4, rs, rs * 0.6, 0, Math.PI, 0); ctx.fill();
          }
          return;
        }
        // Hoge klif van rotsblokken; alleen het stuk dat in beeld is wordt getekend.
        const rowM = 8; // hoogte van één rij blokken in meters
        const top = Math.min(ob.height, this.cam.y + this.H / 2 / s + rowM);
        const bottom = Math.max(0, this.cam.y - this.H / 2 / s - rowM);
        for (let r = Math.floor(bottom / rowM); r * rowM < top; r++) {
          const y0 = this.sy(r * rowM);
          const rh = rowM * s;
          const jag = (hash(r) - 0.5) * w * 0.25;
          for (let c = 0; c < 3; c++) {
            const bw = w / 3;
            const bx = x - w / 2 + jag + c * bw + (r % 2 ? bw * 0.3 : 0);
            ctx.fillStyle = (r + c) % 2 ? '#8e8a83' : '#a29d94';
            ctx.beginPath();
            ctx.roundRect(bx + 1, y0 - rh + 1, bw - 2, rh - 2, Math.min(rh, bw) * 0.25);
            ctx.fill();
          }
        }
      }
    }

    // Reuzenbaobab: dikke flessenstam met een kroon van takken
    drawBaobab(x, gy, w, h, s, broken) {
      const ctx = this.ctx;
      if (broken) {
        ctx.fillStyle = '#8a5a35';
        ctx.fillRect(x - w * 0.3, gy - 2.5 * s, w * 0.6, 2.5 * s);
        ctx.fillStyle = '#a7774e';
        ctx.beginPath(); ctx.ellipse(x, gy - 2.5 * s, w * 0.3, 0.6 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7a4d2c';
        ctx.save(); ctx.translate(x + w * 1.4, gy - 1.6 * s); ctx.rotate(0.05);
        ctx.fillRect(-w * 0.9, -1.6 * s, w * 1.8, 3.2 * s); ctx.restore();
        return;
      }
      // dikke flessenstam
      ctx.fillStyle = '#8a5a35';
      ctx.beginPath();
      ctx.moveTo(x - w * 0.5, gy);
      ctx.bezierCurveTo(x - w * 0.62, gy - h * 0.35, x - w * 0.3, gy - h * 0.6, x - w * 0.22, gy - h * 0.72);
      ctx.lineTo(x + w * 0.22, gy - h * 0.72);
      ctx.bezierCurveTo(x + w * 0.3, gy - h * 0.6, x + w * 0.62, gy - h * 0.35, x + w * 0.5, gy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#6d4427'; ctx.lineWidth = Math.max(1, 0.25 * s);
      ctx.beginPath();
      for (let k = -2; k <= 2; k++) { ctx.moveTo(x + k * w * 0.12, gy - 1); ctx.lineTo(x + k * w * 0.07, gy - h * 0.6); }
      ctx.stroke();
      // takken
      ctx.strokeStyle = '#7a4d2c'; ctx.lineWidth = Math.max(2, 0.8 * s); ctx.lineCap = 'round';
      ctx.beginPath();
      const tips = [[-0.7, 0.95], [-0.35, 1.0], [0, 0.98], [0.35, 1.0], [0.7, 0.93]];
      for (const [tx, ty] of tips) { ctx.moveTo(x + tx * w * 0.3, gy - h * 0.72); ctx.lineTo(x + tx * w, gy - h * ty); }
      ctx.stroke();
      ctx.fillStyle = '#6d8f3a';
      for (const [tx, ty] of tips) { ctx.beginPath(); ctx.ellipse(x + tx * w, gy - h * ty, 2.6 * s, 1.4 * s, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    // puinhoopje na het slopen
    drawRubble(x, gy, w, s, color) {
      const ctx = this.ctx;
      ctx.fillStyle = color;
      for (let k = 0; k < 8; k++) {
        const rx = x + (hash(k + 11) - 0.5) * w * 2, rs = (1.2 + hash(k + 5) * 2.5) * s;
        ctx.beginPath(); ctx.ellipse(rx, gy - rs * 0.4, rs, rs * 0.6, 0, Math.PI, 0); ctx.fill();
      }
    }
    // Termietenheuvel: hoge bobbelige kleitoren met gaatjes
    drawTermite(x, gy, w, h, s, broken) {
      const ctx = this.ctx;
      if (broken) return this.drawRubble(x, gy, w, s, '#b8763f');
      ctx.fillStyle = '#b8763f';
      ctx.beginPath();
      ctx.moveTo(x - w * 0.6, gy);
      for (let k = 0; k <= 8; k++) { const u = k / 8; ctx.lineTo(x - w * 0.6 * (1 - u) * (1 - u * 0.4) - (k % 2) * 0.6 * s, gy - h * u); }
      ctx.lineTo(x + w * 0.08, gy - h * 1.02);
      for (let k = 8; k >= 0; k--) { const u = k / 8; ctx.lineTo(x + w * 0.55 * (1 - u) * (1 - u * 0.3) + (k % 2) * 0.6 * s, gy - h * u); }
      ctx.closePath(); ctx.fill();
      // zijtorentje
      ctx.beginPath(); ctx.moveTo(x + w * 0.15, gy - h * 0.3); ctx.lineTo(x + w * 0.42, gy - h * 0.62); ctx.lineTo(x + w * 0.5, gy - h * 0.3); ctx.fill();
      ctx.fillStyle = '#8a5228';
      for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.ellipse(x + (hash(k) - 0.5) * w * 0.6, gy - h * (0.15 + hash(k + 2) * 0.6), 0.5 * s, 0.8 * s, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = '#9a6030'; ctx.lineWidth = Math.max(1, 0.2 * s);
      ctx.beginPath(); for (let k = 1; k < 6; k++) { const yy = gy - h * k / 6; ctx.moveTo(x - w * 0.3, yy); ctx.lineTo(x + w * 0.1, yy + 0.5 * s); } ctx.stroke();
    }
    // Reuzenpalm in de oase
    drawBigPalm(x, gy, w, h, s, broken) {
      const ctx = this.ctx;
      if (broken) {
        ctx.fillStyle = '#8a6238'; ctx.fillRect(x - w * 0.25, gy - 3 * s, w * 0.5, 3 * s);
        ctx.save(); ctx.translate(x + h * 0.45, gy - 1.2 * s); ctx.fillRect(-h * 0.45, -1.2 * s, h * 0.9, 2.4 * s); ctx.restore();
        return;
      }
      this.drawPalm(x, gy, h, 1, true);
    }
    // Vuurtoren op een rots in zee, rood-wit gestreept, met een draaiend licht
    drawLighthouse(x, gy, w, h, s, broken) {
      const ctx = this.ctx;
      ctx.fillStyle = '#7d776e';
      ctx.beginPath(); ctx.ellipse(x, gy, w * 1.1, 6 * s, 0, Math.PI, 0); ctx.fill();
      if (broken) return this.drawRubble(x, gy - 3 * s, w, s, '#e9e2d4');
      const base = gy - 4 * s, topY = gy - h, wb = w * 0.5, wt = w * 0.3;
      const xAt = (yy, side) => x + side * (wb + (wt - wb) * ((base - yy) / (base - topY)));
      const band = 16 * s;
      for (let k = 0, yy = base; yy > topY + 0.5; k++, yy -= band) {
        const y2 = Math.max(topY, yy - band);
        ctx.fillStyle = k % 2 ? '#d7362b' : '#f4efe2';
        ctx.beginPath(); ctx.moveTo(xAt(yy, -1), yy); ctx.lineTo(xAt(y2, -1), y2); ctx.lineTo(xAt(y2, 1), y2); ctx.lineTo(xAt(yy, 1), yy); ctx.closePath(); ctx.fill();
      }
      // lamphuisje
      ctx.fillStyle = '#3a3a40'; ctx.fillRect(x - wt * 1.3, topY - 1.5 * s, wt * 2.6, 1.5 * s);
      ctx.fillStyle = '#ffe48a'; ctx.fillRect(x - wt * 0.8, topY - 8 * s, wt * 1.6, 6.5 * s);
      ctx.fillStyle = '#d7362b';
      ctx.beginPath(); ctx.moveTo(x - wt, topY - 8 * s); ctx.lineTo(x, topY - 13 * s); ctx.lineTo(x + wt, topY - 8 * s); ctx.closePath(); ctx.fill();
      const a = performance.now() / 700;
      ctx.fillStyle = 'rgba(255,240,160,0.25)';
      ctx.beginPath(); ctx.moveTo(x, topY - 5 * s);
      ctx.lineTo(x + Math.cos(a) * 60 * s, topY - 5 * s - 8 * s); ctx.lineTo(x + Math.cos(a) * 60 * s, topY - 5 * s + 8 * s); ctx.closePath(); ctx.fill();
    }

    // Piratenschip: bolle houten romp met patrijspoorten, twee masten met bolle zeilen en een zwarte vlag
    drawPirateShip(x, gy, w, h, s, broken) {
      const ctx = this.ctx, t = performance.now() / 1000;
      const lw = Math.max(1.5, w * 0.012);
      if (broken) {
        this.drawRubble(x, gy, w * 0.8, s, '#7a4a26');
        ctx.fillStyle = '#f1e6cc'; // een drijvend zeiltje
        ctx.beginPath(); ctx.moveTo(x + w * 0.3, gy); ctx.quadraticCurveTo(x + w * 0.45, gy - w * 0.12, x + w * 0.6, gy); ctx.fill();
        return;
      }
      const bob = Math.sin(t * 1.2) * h * 0.008;
      ctx.save(); ctx.translate(0, bob);
      ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = lw;
      const hullTop = gy - h * 0.24;
      // masten
      ctx.fillStyle = '#5a361a';
      const masts = [[x - w * 0.18, h], [x + w * 0.2, h * 0.86]];
      for (const [mx, mh] of masts) { ctx.fillRect(mx - w * 0.012, gy - mh, w * 0.024, mh - h * 0.2); }
      // zeilen
      for (const [mx, mh] of masts) {
        for (const [y0, y1, sw] of [[0.92, 0.66, 0.2], [0.62, 0.36, 0.24]]) {
          const top = gy - mh * y0, bot = gy - mh * y1 - h * 0.02 * (1 - y1), half = w * sw * (mh / h);
          ctx.fillStyle = '#f1e6cc';
          ctx.beginPath();
          ctx.moveTo(mx - half, top); ctx.lineTo(mx + half, top);
          ctx.quadraticCurveTo(mx + half * 1.25, (top + bot) / 2, mx + half, bot);
          ctx.lineTo(mx - half, bot);
          ctx.quadraticCurveTo(mx - half * 0.75, (top + bot) / 2, mx - half, top);
          ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      }
      // vlag met doodshoofd op de hoogste mast
      const fx = masts[0][0], fy = gy - h;
      const wave = Math.sin(t * 4) * h * 0.01;
      ctx.fillStyle = '#1e1e22';
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx - w * 0.14, fy + wave); ctx.lineTo(fx - w * 0.14, fy + h * 0.09 + wave); ctx.lineTo(fx, fy + h * 0.09); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(fx - w * 0.07, fy + h * 0.04 + wave / 2, h * 0.018, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(fx - w * 0.085, fy + h * 0.065 + wave / 2, w * 0.03, h * 0.006);
      // romp
      ctx.fillStyle = '#7a4a26';
      ctx.beginPath();
      ctx.moveTo(x - w * 0.55, hullTop - h * 0.06);               // hoge achtersteven
      ctx.lineTo(x - w * 0.3, hullTop);
      ctx.lineTo(x + w * 0.38, hullTop);
      ctx.lineTo(x + w * 0.56, hullTop - h * 0.05);               // boeg
      ctx.quadraticCurveTo(x + w * 0.42, gy + h * 0.04, x + w * 0.2, gy + h * 0.05);
      ctx.lineTo(x - w * 0.35, gy + h * 0.05);
      ctx.quadraticCurveTo(x - w * 0.52, gy, x - w * 0.55, hullTop - h * 0.06);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // planken en patrijspoorten
      ctx.strokeStyle = 'rgba(40,20,8,0.5)'; ctx.lineWidth = lw * 0.6;
      for (const k of [0.35, 0.65]) { ctx.beginPath(); ctx.moveTo(x - w * 0.48, hullTop + (gy - hullTop) * k); ctx.lineTo(x + w * 0.48, hullTop + (gy - hullTop) * k); ctx.stroke(); }
      ctx.fillStyle = '#f5d76e'; ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.7;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x - w * 0.3 + i * w * 0.15, hullTop + (gy - hullTop) * 0.5, h * 0.022, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    }

    // IJsberg: grillige witte top boven water en een veel groter blauw stuk eronder (zie je als je duikt)
    drawIceberg(x, gy, w, h, s, broken) {
      const ctx = this.ctx;
      const lw = Math.max(1.5, w * 0.01);
      // het stuk onder water en de pinguïn blijven even groot als bij een ijsberg van 100 m hoog,
      // anders steekt hij door de zeebodem en is de pinguïn een reus (in het vluchtplan is h klein, dan gewoon h)
      const hs = Math.min(h, 100 * s);
      if (broken) {
        for (let k = 0; k < 7; k++) { // drijvende ijsschotsen
          const rx = x + (hash(k + 21) - 0.5) * w * 1.8, rw = w * (0.06 + hash(k + 3) * 0.08);
          ctx.fillStyle = '#f4fbff';
          ctx.beginPath(); ctx.moveTo(rx - rw, gy); ctx.lineTo(rx - rw * 0.6, gy - rw * 0.5); ctx.lineTo(rx + rw * 0.5, gy - rw * 0.6); ctx.lineTo(rx + rw, gy); ctx.closePath(); ctx.fill();
        }
        // de pinguïn is vrij! Hij staat op een schots en zwaait, zijn vlieger weer in de lucht
        const px = x + w * 0.15, fw = hs * 0.09;
        ctx.fillStyle = '#f4fbff';
        ctx.beginPath(); ctx.moveTo(px - fw, gy); ctx.lineTo(px - fw * 0.8, gy - fw * 0.25); ctx.lineTo(px + fw * 0.9, gy - fw * 0.3); ctx.lineTo(px + fw, gy); ctx.closePath(); ctx.fill();
        this.drawPenguin(px, gy - fw * 0.28, hs * 0.07, 'free');
        return;
      }
      // onder water
      ctx.fillStyle = 'rgba(160,215,240,0.45)';
      ctx.beginPath();
      ctx.moveTo(x - w * 0.62, gy);
      ctx.lineTo(x - w * 1.0, gy + hs * 0.5); ctx.lineTo(x - w * 0.7, gy + hs * 1.1); ctx.lineTo(x + w * 0.1, gy + hs * 1.4);
      ctx.lineTo(x + w * 0.95, gy + hs * 0.9); ctx.lineTo(x + w * 0.66, gy);
      ctx.closePath(); ctx.fill();
      // boven water: grillige punten
      const pts = KH.obstacles.find((o) => o.id === 'ijsberg').top; // ook de bovenrand om tegen te botsen (config.js)
      ctx.fillStyle = '#f4fbff'; ctx.strokeStyle = '#5a8fb0'; ctx.lineWidth = lw; ctx.lineJoin = 'round';
      ctx.beginPath(); pts.forEach(([u, v], i) => (i ? ctx.lineTo(x + u * w, gy - v * h) : ctx.moveTo(x + u * w, gy - v * h))); ctx.closePath(); ctx.fill(); ctx.stroke();
      // blauwe schaduwvlakken
      ctx.fillStyle = 'rgba(120,190,225,0.55)';
      ctx.beginPath(); ctx.moveTo(x + w * 0.02, gy - h); ctx.lineTo(x + w * 0.14, gy - h * 0.86); ctx.lineTo(x + w * 0.12, gy - h * 0.3); ctx.lineTo(x + w * 0.04, gy); ctx.lineTo(x - w * 0.1, gy); ctx.lineTo(x - w * 0.02, gy - h * 0.5); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + w * 0.26, gy - h * 0.88); ctx.lineTo(x + w * 0.36, gy - h * 0.62); ctx.lineTo(x + w * 0.5, gy - h * 0.55); ctx.lineTo(x + w * 0.6, gy - h * 0.3); ctx.lineTo(x + w * 0.66, gy); ctx.lineTo(x + w * 0.34, gy); ctx.lineTo(x + w * 0.3, gy - h * 0.4); ctx.closePath(); ctx.fill();
      // glinstering
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.ellipse(x - w * 0.2, gy - h * 0.55, w * 0.02, h * 0.08, 0.3, 0, Math.PI * 2); ctx.fill();
      // een pinguïn met een vlieger die er met zijn kop vooruit in vastzit (net als Leeuwtje soms)
      this.drawPenguin(x - w * 0.485, gy - h * 0.42, hs * 0.07, 'stuck');
    }

    // Pinguïn met een ruitvlieger. (x, y) = 'stuck': het punt in de ijswand waar zijn kop in zit; 'free': waar
    // zijn voetjes staan. u = lengte van zijn lijf in pixels.
    drawPenguin(x, y, u, mode) {
      const ctx = this.ctx, t = performance.now() / 1000;
      const lw = Math.max(1.2, u * 0.06);
      ctx.save();
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const kite = (kx, ky, size, tilt) => {
        ctx.save(); ctx.translate(kx, ky); ctx.rotate(tilt);
        ctx.fillStyle = '#e8483a';
        ctx.beginPath(); ctx.moveTo(0, -size); ctx.lineTo(size * 0.6, 0); ctx.lineTo(0, size * 1.2); ctx.lineTo(-size * 0.6, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f5c03b';
        ctx.beginPath(); ctx.moveTo(0, -size); ctx.lineTo(size * 0.6, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, size * 1.2); ctx.lineTo(-size * 0.6, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(0, -size); ctx.lineTo(size * 0.6, 0); ctx.lineTo(0, size * 1.2); ctx.lineTo(-size * 0.6, 0); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -size); ctx.lineTo(0, size * 1.2); ctx.moveTo(-size * 0.6, 0); ctx.lineTo(size * 0.6, 0); ctx.stroke();
        // staart met strikjes
        ctx.beginPath(); ctx.moveTo(0, size * 1.2);
        for (let i = 1; i <= 4; i++) ctx.lineTo(Math.sin(t * 3 + i) * size * 0.2, size * (1.2 + i * 0.35));
        ctx.stroke();
        ctx.fillStyle = '#4fa3d9';
        for (let i = 1; i <= 3; i++) { const bx = Math.sin(t * 3 + i) * size * 0.2, by = size * (1.2 + i * 0.35); ctx.beginPath(); ctx.moveTo(bx - size * 0.12, by - size * 0.07); ctx.lineTo(bx + size * 0.12, by + size * 0.07); ctx.lineTo(bx + size * 0.12, by - size * 0.07); ctx.lineTo(bx - size * 0.12, by + size * 0.07); ctx.closePath(); ctx.fill(); }
        ctx.restore();
      };
      if (mode === 'stuck') {
        // lijf steekt schuin naar links uit de wand, kop zit in het ijs
        ctx.translate(x, y); ctx.rotate(-0.25);
        const L = u, R2 = u * 0.36;
        // barstjes in het ijs rond zijn kop
        ctx.strokeStyle = 'rgba(70,120,160,0.8)'; ctx.lineWidth = lw;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * 0.55 - 0.3; ctx.moveTo(Math.cos(a) * R2 * 0.8 + R2 * 0.3, Math.sin(a) * R2 * 0.9); ctx.lineTo(Math.cos(a) * R2 * 1.8 + R2 * 0.3, Math.sin(a) * R2 * 2); }
        ctx.stroke();
        // vlieger op zijn rug, half verfrommeld omhoog
        kite(-L * 0.45, -R2 * 1.6, u * 0.42, -0.5);
        ctx.strokeStyle = INK; ctx.lineWidth = lw;
        // lijf: zwart, witte buik onderaan
        ctx.fillStyle = '#26282e';
        ctx.beginPath(); ctx.ellipse(-L * 0.42, 0, L * 0.55, R2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f7f4ec';
        ctx.beginPath(); ctx.ellipse(-L * 0.42, R2 * 0.35, L * 0.42, R2 * 0.58, 0, 0, Math.PI * 2); ctx.fill();
        // vleugeltje dat zwaait
        ctx.fillStyle = '#26282e';
        ctx.save(); ctx.translate(-L * 0.25, -R2 * 0.3); ctx.rotate(-0.6 + Math.sin(t * 9) * 0.35);
        ctx.beginPath(); ctx.ellipse(-L * 0.18, 0, L * 0.22, R2 * 0.28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
        // trappelende pootjes
        ctx.fillStyle = '#f59a2a';
        for (const k of [0, 1]) {
          const kick = Math.sin(t * 10 + k * Math.PI) * R2 * 0.35;
          ctx.beginPath(); ctx.ellipse(-L * 1.02, -R2 * 0.55 + k * R2 * 1.0 + kick, L * 0.16, R2 * 0.22, (k ? 0.35 : -0.35), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        // het ijs om zijn nek: een randje over zijn lijf heen
        ctx.fillStyle = '#e4f3fb';
        ctx.beginPath(); ctx.ellipse(0, 0, R2 * 0.4, R2 * 1.15, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        // vrij: rechtop op een schots, zwaait met een vleugel, vlieger aan een touwtje
        ctx.translate(x, y);
        const H2 = u * 1.1, W2 = u * 0.42;
        const kx = W2 * 2.2, ky = -H2 * 2.4 + Math.sin(t * 1.5) * u * 0.1;
        ctx.strokeStyle = 'rgba(40,30,20,0.7)'; ctx.lineWidth = lw * 0.6;
        ctx.beginPath(); ctx.moveTo(W2 * 0.6, -H2 * 0.55); ctx.quadraticCurveTo(kx * 0.6, ky * 0.4, kx, ky + u * 0.4); ctx.stroke();
        kite(kx, ky, u * 0.42, 0.3);
        ctx.strokeStyle = INK; ctx.lineWidth = lw;
        ctx.fillStyle = '#f59a2a';
        ctx.beginPath(); ctx.ellipse(-W2 * 0.35, -u * 0.04, W2 * 0.35, u * 0.08, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(W2 * 0.35, -u * 0.04, W2 * 0.35, u * 0.08, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#26282e';
        ctx.beginPath(); ctx.ellipse(0, -H2 * 0.5, W2, H2 * 0.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f7f4ec';
        ctx.beginPath(); ctx.ellipse(W2 * 0.15, -H2 * 0.42, W2 * 0.68, H2 * 0.38, 0, 0, Math.PI * 2); ctx.fill();
        // oogjes en snavel
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(W2 * 0.3, -H2 * 0.8, W2 * 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = INK;
        ctx.beginPath(); ctx.arc(W2 * 0.36, -H2 * 0.8, W2 * 0.09, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f59a2a';
        ctx.beginPath(); ctx.moveTo(W2 * 0.7, -H2 * 0.74); ctx.lineTo(W2 * 1.25, -H2 * 0.68); ctx.lineTo(W2 * 0.7, -H2 * 0.62); ctx.closePath(); ctx.fill(); ctx.stroke();
        // zwaaiende vleugel
        ctx.fillStyle = '#26282e';
        ctx.save(); ctx.translate(-W2 * 0.8, -H2 * 0.62); ctx.rotate(-2.2 + Math.sin(t * 6) * 0.5);
        ctx.beginPath(); ctx.ellipse(W2 * 0.5, 0, W2 * 0.55, W2 * 0.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      ctx.restore();
    }

    // IJspaleis op een ijsschots: muren en torens van ijsblokken, sneeuw op de kantelen, ijspegels en ijsblauwe spitsen
    drawIcePalace(x, gy, w, h, s, broken) {
      const ctx = this.ctx, t = performance.now() / 1000;
      const lw = Math.max(1.5, w * 0.01);
      // ijsschots
      ctx.fillStyle = '#eef8fd';
      ctx.beginPath(); ctx.moveTo(x - w * 0.8, gy); ctx.lineTo(x - w * 0.72, gy - h * 0.04); ctx.lineTo(x + w * 0.7, gy - h * 0.05); ctx.lineTo(x + w * 0.82, gy); ctx.closePath(); ctx.fill();
      if (broken) {
        for (let k = 0; k < 9; k++) { // losse ijsblokken
          const bx = x + (hash(k + 31) - 0.5) * w * 1.5, bs = w * (0.05 + hash(k + 7) * 0.06);
          ctx.fillStyle = k % 2 ? '#d7eef9' : '#bfe4f5';
          ctx.save(); ctx.translate(bx, gy - h * 0.04 - bs * 0.4); ctx.rotate((hash(k) - 0.5) * 0.8);
          ctx.fillRect(-bs / 2, -bs / 2, bs, bs * 0.8); ctx.restore();
        }
        return;
      }
      ctx.lineJoin = 'round'; ctx.strokeStyle = '#5a8fb0'; ctx.lineWidth = lw;
      const ice = '#dff1fa', shade = '#a9d8ef', base = gy - h * 0.04;
      const bricks = (x0, y0, bw, bh) => { // voegen tussen de ijsblokken
        ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, bw, bh); ctx.clip();
        ctx.strokeStyle = 'rgba(90,143,176,0.35)'; ctx.lineWidth = lw * 0.6;
        const rowH = h * 0.06, colW = w * 0.08;
        for (let r = 0; r * rowH < bh; r++) {
          const yy = y0 + bh - r * rowH;
          ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 + bw, yy); ctx.stroke();
          for (let xx = x0 + (r % 2 ? colW / 2 : 0); xx < x0 + bw; xx += colW) { ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx, yy - rowH); ctx.stroke(); }
        }
        ctx.restore();
      };
      const icicles = (x0, x1, y, n) => {
        ctx.fillStyle = 'rgba(200,235,250,0.95)';
        for (let i = 0; i < n; i++) {
          const ix = x0 + ((i + 0.5) / n) * (x1 - x0), len = h * (0.025 + hash(i * 3.1 + x0) * 0.04);
          ctx.beginPath(); ctx.moveTo(ix - w * 0.008, y); ctx.lineTo(ix + w * 0.008, y); ctx.lineTo(ix, y + len); ctx.closePath(); ctx.fill();
        }
      };
      const merlons = (x0, x1, y, n) => { // kantelen met een sneeuwlaagje
        const bw = (x1 - x0) / (n * 2 - 1);
        for (let i = 0; i < n; i++) {
          const mx = x0 + i * 2 * bw;
          ctx.fillStyle = ice; ctx.fillRect(mx, y - bw * 0.9, bw, bw * 0.9 + 1); ctx.strokeRect(mx, y - bw * 0.9, bw, bw * 0.9 + 1);
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(mx + bw / 2, y - bw * 0.9, bw * 0.6, bw * 0.22, 0, Math.PI, 0); ctx.fill();
        }
      };
      const tower = (cx, tw, th, roof) => {
        ctx.fillStyle = ice;
        ctx.fillRect(cx - tw / 2, base - th, tw, th); ctx.strokeRect(cx - tw / 2, base - th, tw, th);
        ctx.fillStyle = shade; ctx.fillRect(cx + tw * 0.2, base - th, tw * 0.3, th);
        bricks(cx - tw / 2, base - th, tw, th);
        if (roof) {
          ctx.fillStyle = '#7cc0e3';
          ctx.beginPath(); ctx.moveTo(cx - tw * 0.62, base - th); ctx.lineTo(cx, base - th - tw * 1.3); ctx.lineTo(cx + tw * 0.62, base - th); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.beginPath(); ctx.moveTo(cx - tw * 0.3, base - th); ctx.lineTo(cx, base - th - tw * 1.3); ctx.lineTo(cx - tw * 0.1, base - th); ctx.closePath(); ctx.fill();
          icicles(cx - tw * 0.6, cx + tw * 0.6, base - th, 5);
        } else { merlons(cx - tw / 2, cx + tw / 2, base - th, 3); icicles(cx - tw / 2, cx + tw / 2, base - th, 4); }
        // ronde raampjes met een blauw schijnsel
        for (let k = 1; k <= 2; k++) {
          const wy = base - th * (0.25 + k * 0.25);
          ctx.fillStyle = '#3d7fae'; ctx.beginPath(); ctx.ellipse(cx, wy, tw * 0.1, tw * 0.15, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(190,240,255,0.7)'; ctx.beginPath(); ctx.ellipse(cx - tw * 0.03, wy - tw * 0.04, tw * 0.035, tw * 0.06, 0, 0, Math.PI * 2); ctx.fill();
        }
      };
      // muur met poort
      ctx.fillStyle = ice;
      ctx.fillRect(x - w * 0.45, base - h * 0.32, w * 0.9, h * 0.32); ctx.strokeRect(x - w * 0.45, base - h * 0.32, w * 0.9, h * 0.32);
      bricks(x - w * 0.45, base - h * 0.32, w * 0.9, h * 0.32);
      merlons(x - w * 0.45, x + w * 0.45, base - h * 0.32, 9);
      icicles(x - w * 0.45, x + w * 0.45, base - h * 0.32, 14);
      ctx.fillStyle = '#3d7fae';
      ctx.beginPath(); ctx.moveTo(x - w * 0.07, base); ctx.lineTo(x - w * 0.07, base - h * 0.12); ctx.arc(x, base - h * 0.12, w * 0.07, Math.PI, 0); ctx.lineTo(x + w * 0.07, base); ctx.closePath(); ctx.fill();
      // torens
      tower(x - w * 0.42, w * 0.2, h * 0.6, true);
      tower(x + w * 0.42, w * 0.2, h * 0.52, false);
      tower(x, w * 0.24, h * 0.74, true);
      // vlag met een sneeuwvlok
      const fy = base - h * 0.74 - w * 0.24 * 1.3;
      ctx.strokeStyle = '#4a5560'; ctx.lineWidth = lw * 0.8;
      ctx.beginPath(); ctx.moveTo(x, fy); ctx.lineTo(x, fy - h * 0.12); ctx.stroke();
      const wave = Math.sin(t * 4) * h * 0.01;
      ctx.fillStyle = '#3a6fd1';
      ctx.beginPath(); ctx.moveTo(x, fy - h * 0.12); ctx.lineTo(x + w * 0.13, fy - h * 0.095 + wave); ctx.lineTo(x, fy - h * 0.065); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, lw * 0.5);
      const sx0 = x + w * 0.045, sy0 = fy - h * 0.093 + wave / 2, sr = h * 0.014;
      ctx.beginPath(); for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3; ctx.moveTo(sx0 - Math.cos(a) * sr, sy0 - Math.sin(a) * sr); ctx.lineTo(sx0 + Math.cos(a) * sr, sy0 + Math.sin(a) * sr); } ctx.stroke();
      // glinsteringen
      const tw = 0.5 + 0.5 * Math.sin(t * 2.5);
      ctx.fillStyle = `rgba(255,255,255,${0.5 + tw * 0.5})`;
      for (const [u, v] of [[-0.42, 0.66], [0.05, 0.5], [0.38, 0.3]]) {
        const px = x + u * w, py = base - v * h, r = h * 0.015;
        ctx.beginPath(); ctx.moveTo(px, py - r * 2); ctx.lineTo(px + r * 0.4, py); ctx.lineTo(px, py + r * 2); ctx.lineTo(px - r * 0.4, py); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(px - r * 2, py); ctx.lineTo(px, py + r * 0.4); ctx.lineTo(px + r * 2, py); ctx.lineTo(px, py - r * 0.4); ctx.closePath(); ctx.fill();
      }
    }

    // ---------- geheime obstakels achter het IJspaleis ----------
    // Basaltkolom (geiservlakte): zeshoekige zwarte zuilen naast elkaar, als orgelpijpen (KH.basaltColumns, dezelfde
    // maten als de bovenrand in config.js), met mos onderaan en damp ertussen. Kapot: stompjes en losse brokken.
    drawBasalt(x, gy, w, h, s, broken) {
      const ctx = this.ctx, t = performance.now() / 1000;
      const lw = Math.max(1.2, w * 0.008);
      ctx.lineJoin = 'round';
      const cols = KH.basaltColumns;
      if (broken) {
        cols.forEach(([c, cw], i) => {
          const cx = x + c * w, hw = cw * w / 2, ch = h * (0.06 + hash(i + 3) * 0.08);
          ctx.fillStyle = '#3b3d42'; ctx.strokeStyle = '#1c1d21'; ctx.lineWidth = lw;
          ctx.beginPath(); ctx.rect(cx - hw, gy - ch, hw * 2, ch); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#5b5e66'; ctx.beginPath(); ctx.ellipse(cx, gy - ch, hw, hw * 0.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });
        for (let k = 0; k < 10; k++) { // omgevallen brokken
          const bx = x + (hash(k + 81) - 0.5) * w * 1.6, bl = w * (0.08 + hash(k + 5) * 0.1), bh = w * 0.06;
          ctx.save(); ctx.translate(bx, gy - bh * 0.5); ctx.rotate((hash(k) - 0.5) * 0.5);
          ctx.fillStyle = k % 2 ? '#3b3d42' : '#46494f'; ctx.fillRect(-bl / 2, -bh / 2, bl, bh); ctx.strokeStyle = '#1c1d21'; ctx.lineWidth = lw; ctx.strokeRect(-bl / 2, -bh / 2, bl, bh);
          ctx.restore();
        }
        return;
      }
      // zuilen: voorkant in drie vlakken (zeshoek van opzij), bovenop een schuin zeshoekje
      cols.forEach(([c, cw, v], i) => {
        const cx = x + c * w, hw = cw * w / 2, top = gy - v * h, cap = hw * 0.35;
        const faces = [['#2c2e33', -1, -0.5], ['#45484f', -0.5, 0.5], ['#34363c', 0.5, 1]];
        for (const [col, u0, u1] of faces) {
          ctx.fillStyle = col; ctx.fillRect(cx + u0 * hw, top, (u1 - u0) * hw, gy - top);
        }
        ctx.strokeStyle = '#16171a'; ctx.lineWidth = lw;
        ctx.strokeRect(cx - hw, top, hw * 2, gy - top);
        ctx.beginPath(); ctx.moveTo(cx - hw * 0.5, top); ctx.lineTo(cx - hw * 0.5, gy); ctx.moveTo(cx + hw * 0.5, top); ctx.lineTo(cx + hw * 0.5, gy); ctx.stroke();
        // dwarse breuken, zoals bij echte basaltzuilen
        ctx.strokeStyle = 'rgba(15,15,18,0.6)';
        ctx.beginPath();
        for (let k = 1; k < 6; k++) { const yy = top + (gy - top) * (k / 6 + (hash(i * 7 + k) - 0.5) * 0.06); ctx.moveTo(cx - hw, yy); ctx.lineTo(cx + hw, yy + hw * 0.1); }
        ctx.stroke();
        // bovenkant
        ctx.fillStyle = '#5e626b'; ctx.strokeStyle = '#16171a';
        ctx.beginPath(); ctx.moveTo(cx - hw, top); ctx.lineTo(cx - hw * 0.5, top - cap); ctx.lineTo(cx + hw * 0.5, top - cap); ctx.lineTo(cx + hw, top); ctx.lineTo(cx + hw * 0.5, top + cap * 0.4); ctx.lineTo(cx - hw * 0.5, top + cap * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
        // glans
        ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(cx - hw * 0.4, top + cap, hw * 0.25, gy - top - cap);
      });
      // mos onderaan
      ctx.fillStyle = '#7d8f56';
      for (let k = 0; k < 14; k++) {
        const mx = x + (-0.5 + k / 13) * w, r = w * (0.03 + hash(k + 12) * 0.03);
        ctx.beginPath(); ctx.ellipse(mx, gy, r * 1.4, r, 0, Math.PI, 0); ctx.fill();
      }
      // damp die tussen de zuilen opstijgt
      for (let k = 0; k < 4; k++) {
        const u = (t * 0.12 + k / 4) % 1, px = x + (hash(k + 30) - 0.5) * w * 0.8;
        ctx.fillStyle = `rgba(235,240,236,${0.4 * (1 - u)})`;
        ctx.beginPath(); ctx.arc(px + Math.sin(u * 4 + k) * w * 0.05, gy - h * (0.1 + u * 0.6), w * (0.03 + u * 0.06), 0, Math.PI * 2); ctx.fill();
      }
    }

    // Reuzengeiser (geiservlakte): een kalkheuvel met trapjes zoals bij echte warmwaterbronnen, met turquoise badjes
    // op elk terras en oranje kalkstrepen eronder (KH.geyserTop, dezelfde punten als de bovenrand in config.js).
    // Bovenop een krater: om de zoveel tellen spuit er een torenhoge straal uit (KH.geyserJet). Kapot: een lage
    // puinhoop met een badje, en de geiser spuit gewoon door. t = tijd in de vlucht (zelfde klok als flight.js).
    drawGiantGeyser(x, gy, w, h, s, broken, t) {
      const ctx = this.ctx, G = KH.giantGeyser;
      const ob = KH.obstacles.find((o) => o.id === 'trol'), mh = h / ob.height; // pixels per meter (hoogte)
      const lw = Math.max(1.2, w * 0.006);
      const jet = KH.geyserJet(t);
      const ph = ((t % G.period) + G.period) % G.period, soon = ph > G.period - 1.5; // vlak voor hij spuit: borrelen
      const base = gy - h * (broken ? 0.12 : 0.93); // waar de straal begint
      const P = (u, v) => [x + u * w, gy - v * h];
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (broken) {
        // brokken kalk en een plas warm water waar de heuvel stond
        ctx.fillStyle = '#5cc6d3'; ctx.strokeStyle = '#8f8670'; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.ellipse(x, gy - h * 0.06, w * 0.16, h * 0.05, 0, 0, Math.PI * 2); ctx.fill();
        for (let k = 0; k < 12; k++) {
          const bx = x + (hash(k + 61) - 0.5) * w * 1.3, br = w * (0.04 + hash(k + 23) * 0.05);
          if (Math.abs(bx - x) < w * 0.12) continue;
          ctx.fillStyle = k % 3 === 0 ? '#e0b37a' : k % 2 ? '#e9e1cb' : '#d4c9ab';
          ctx.beginPath(); ctx.ellipse(bx, gy - br * 0.3, br, br * 0.65, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = '#e9e1cb';
        ctx.beginPath(); ctx.moveTo(x - w * 0.18, gy); ctx.quadraticCurveTo(x - w * 0.1, gy - h * 0.13, x - w * 0.05, base);
        ctx.lineTo(x + w * 0.05, base); ctx.quadraticCurveTo(x + w * 0.1, gy - h * 0.13, x + w * 0.18, gy); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        const pts = KH.geyserTop;
        // de heuvel zelf: licht kalkwit, onderaan wat donkerder
        const g = ctx.createLinearGradient(0, gy - h, 0, gy);
        g.addColorStop(0, '#f3ecd9'); g.addColorStop(1, '#cfc2a2');
        ctx.fillStyle = g; ctx.strokeStyle = '#8f8670'; ctx.lineWidth = lw;
        ctx.beginPath(); pts.forEach(([u, v], i) => (i ? ctx.lineTo(...P(u, v)) : ctx.moveTo(...P(u, v)))); ctx.closePath(); ctx.fill(); ctx.stroke();
        // oranje en bruine kalkstrepen die van elk trapje naar beneden lopen
        ctx.save(); ctx.beginPath(); pts.forEach(([u, v], i) => (i ? ctx.lineTo(...P(u, v)) : ctx.moveTo(...P(u, v)))); ctx.closePath(); ctx.clip();
        for (let i = 1; i < pts.length; i++) {
          const [u0, v0] = pts[i - 1], [u1, v1] = pts[i];
          if (Math.abs(v1 - v0) < 0.1 || v0 === 0 || v1 === 0) continue; // alleen de steile stukjes
          const um = (u0 + u1) / 2, vt = Math.max(v0, v1);
          for (let k = 0; k < 4; k++) {
            const su = um + (hash(i * 9 + k) - 0.5) * 0.08, len = 0.12 + hash(i * 5 + k) * 0.14;
            ctx.strokeStyle = k % 2 ? 'rgba(214,128,58,0.55)' : 'rgba(170,110,60,0.45)'; ctx.lineWidth = w * (0.006 + hash(k + i) * 0.008);
            ctx.beginPath(); ctx.moveTo(...P(su, vt - 0.02)); ctx.lineTo(...P(su + (hash(k * 3 + i) - 0.5) * 0.02, vt - len)); ctx.stroke();
          }
        }
        ctx.restore();
        // turquoise badjes op de terrassen (de bijna vlakke stukjes), met een wit randje
        for (let i = 1; i < pts.length; i++) {
          const [u0, v0] = pts[i - 1], [u1, v1] = pts[i];
          if (Math.abs(v1 - v0) > 0.05 || v0 < 0.1 || Math.abs(u0) < 0.05) continue;
          // het badje: een kom water die het hele terras vult, met een wit kalkrandje en een glimlijntje
          const d = 0.07, um = (u0 + u1) / 2;
          ctx.fillStyle = '#5cc6d3'; ctx.strokeStyle = '#f7f3e6'; ctx.lineWidth = lw * 1.4;
          ctx.beginPath(); ctx.moveTo(...P(u0, v0)); ctx.lineTo(...P(u1, v1));
          ctx.quadraticCurveTo(...P(um, (v0 + v1) / 2 - d * 2), ...P(u0, v0)); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = lw;
          ctx.beginPath(); ctx.moveTo(...P(u0 + (u1 - u0) * 0.3, (v0 + v1) / 2 - 0.012)); ctx.lineTo(...P(u0 + (u1 - u0) * 0.6, (v0 + v1) / 2 - 0.012)); ctx.stroke();
        }
        // de krater met warm water
        ctx.fillStyle = '#3fb7c9'; ctx.strokeStyle = '#8f8670'; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.ellipse(x, gy - h * 0.94, w * 0.05, h * 0.025, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // mos onderaan
        ctx.fillStyle = '#7d8f56';
        for (let k = 0; k < 12; k++) {
          const mx = x + (-0.5 + k / 11) * w, r = w * (0.02 + hash(k + 40) * 0.025);
          ctx.beginPath(); ctx.ellipse(mx, gy, r * 1.4, r, 0, Math.PI, 0); ctx.fill();
        }
        // damp boven de badjes
        for (let k = 0; k < 6; k++) {
          const u = (t * 0.15 + k / 6) % 1, su = (hash(k + 50) - 0.5) * 0.7;
          ctx.fillStyle = `rgba(240,244,240,${0.35 * (1 - u)})`;
          ctx.beginPath(); ctx.arc(x + su * w + Math.sin(u * 4 + k) * w * 0.03, gy - KH.obstacleTop(ob, ob.x + su * ob.width) * mh - u * h * 0.25, w * (0.02 + u * 0.04), 0, Math.PI * 2); ctx.fill();
        }
      }
      // borrelen vlak voor hij spuit
      if (soon && !jet) {
        ctx.fillStyle = 'rgba(235,250,252,0.9)';
        for (let k = 0; k < 5; k++) {
          const u = (t * 2.5 + k / 5) % 1;
          ctx.beginPath(); ctx.arc(x + (hash(k + 70) - 0.5) * w * 0.08, base - u * h * 0.08, w * 0.012 * (1 - u * 0.5), 0, Math.PI * 2); ctx.fill();
        }
      }
      // de straal (niet bij het opzoeken van de rand van de tekening: dan zou je in het water vastzitten)
      if (jet > 0.01 && !this.probing) {
        const top = base - G.height * mh * jet, bw = w * G.width / 2, tw = bw * 1.7;
        const jg = ctx.createLinearGradient(0, top, 0, base);
        jg.addColorStop(0, 'rgba(255,255,255,0.45)'); jg.addColorStop(1, 'rgba(220,244,250,0.95)');
        ctx.fillStyle = jg;
        const wob = Math.sin(t * 13) * bw * 0.15;
        ctx.beginPath(); ctx.moveTo(x - bw * 0.6, base); ctx.quadraticCurveTo(x - bw + wob, (base + top) / 2, x - tw, top);
        ctx.lineTo(x + tw, top); ctx.quadraticCurveTo(x + bw - wob, (base + top) / 2, x + bw * 0.6, base); ctx.closePath(); ctx.fill();
        // een witte kern
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.beginPath(); ctx.moveTo(x - bw * 0.2, base); ctx.lineTo(x - bw * 0.35, top + (base - top) * 0.15); ctx.lineTo(x + bw * 0.35, top + (base - top) * 0.15); ctx.lineTo(x + bw * 0.2, base); ctx.closePath(); ctx.fill();
        // schuimkop en druppels die er links en rechts afvallen
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + (k - 2) * tw * 0.45, top + Math.sin(t * 7 + k) * bw * 0.2, tw * (0.45 + hash(k + 3) * 0.25) * jet, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = 'rgba(210,240,250,0.9)';
        for (let k = 0; k < 14; k++) {
          const u = (t * 0.9 + hash(k + 90)) % 1, dir = k % 2 ? 1 : -1;
          const dx = x + dir * (tw + u * w * (0.15 + hash(k) * 0.2)), dy = top + (u * u) * (base - top) * 0.9 - Math.sin(u * Math.PI) * bw;
          ctx.beginPath(); ctx.arc(dx, dy, Math.max(1.2, bw * 0.12 * (1 - u * 0.5)), 0, Math.PI * 2); ctx.fill();
        }
        // dikke stoomwolk rond de voet
        for (let k = 0; k < 4; k++) {
          ctx.fillStyle = `rgba(245,248,246,${0.5 * jet})`;
          ctx.beginPath(); ctx.arc(x + (k - 1.5) * bw * 1.1, base - bw * 0.3, bw * (0.9 + hash(k + 33) * 0.5), 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }

    // Lavavulkaan (lavaland): een brede zwarte kegel (dezelfde bovenrand als om tegen te botsen, config.js) met
    // een gloeiende krater, lavastromen langs de helling en rookwolken. Kapot: een lage hoop puin met lavaplassen.
    drawLavaVolcano(x, gy, w, h, s, broken) {
      const ctx = this.ctx, t = performance.now() / 1000;
      const lw = Math.max(1.5, w * 0.005);
      const ob = KH.obstacles.find((o) => o.id === 'vulkaan');
      const glow = 0.6 + 0.4 * Math.sin(t * 2.3);
      const lavaCol = (a) => `rgba(255,${110 + Math.round(70 * glow)},30,${a})`;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const puff = (px, py, r, a) => {
        ctx.fillStyle = `rgba(70,58,58,${a})`;
        ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.arc(px + r * 0.8, py + r * 0.2, r * 0.7, 0, Math.PI * 2); ctx.arc(px - r * 0.7, py + r * 0.25, r * 0.6, 0, Math.PI * 2); ctx.fill();
      };
      if (broken) {
        ctx.fillStyle = '#2b2322'; ctx.strokeStyle = '#120c0c'; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(x - w * 0.55, gy);
        for (let k = 0; k <= 12; k++) ctx.lineTo(x - w * 0.5 + k * w / 12, gy - h * (0.06 + 0.1 * Math.sin((k / 12) * Math.PI) + hash(k + 90) * 0.05));
        ctx.lineTo(x + w * 0.55, gy); ctx.closePath(); ctx.fill(); ctx.stroke();
        for (let k = 0; k < 5; k++) {
          const px = x + (hash(k + 61) - 0.5) * w * 0.8, u = (t * 0.15 + hash(k)) % 1;
          ctx.fillStyle = lavaCol(0.95);
          ctx.beginPath(); ctx.ellipse(px, gy - h * 0.06, w * 0.04, h * 0.012, 0, 0, Math.PI * 2); ctx.fill();
          puff(px, gy - h * (0.12 + u * 0.2), w * 0.03, 0.5 * (1 - u));
        }
        return;
      }
      const P = ob.top.map(([u, v]) => [x + u * w, gy - v * h]);
      // gloed boven de krater en rook
      const halo = ctx.createRadialGradient(x, gy - h, 0, x, gy - h, w * 0.3);
      halo.addColorStop(0, `rgba(255,160,60,${0.45 * glow})`); halo.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, gy - h, w * 0.3, 0, Math.PI * 2); ctx.fill();
      for (let k = 0; k < 6; k++) {
        const ph = (t * 0.1 + k / 6) % 1;
        puff(x + Math.sin(ph * 5 + k) * w * 0.05 + ph * w * 0.18, gy - h * (1.02 + ph * 0.5), w * (0.035 + ph * 0.07), 0.7 * (1 - ph));
      }
      // berg
      const g = ctx.createLinearGradient(0, gy - h, 0, gy);
      g.addColorStop(0, '#3a2c2a'); g.addColorStop(1, '#1c1414');
      ctx.fillStyle = g; ctx.strokeStyle = '#0c0808'; ctx.lineWidth = lw * 1.5;
      ctx.beginPath(); P.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); ctx.fill(); ctx.stroke();
      // schaduwkant
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.moveTo(P[P.length - 4][0], P[P.length - 4][1]); ctx.lineTo(x + w * 0.5, gy); ctx.lineTo(x + w * 0.12, gy); ctx.closePath(); ctx.fill();
      // lavastromen langs de helling (kronkelend, met een feller midden)
      const flows = [[-0.02, -0.14, -0.22], [0.03, 0.1, 0.24], [-0.04, -0.02, -0.08]];
      for (const [u0, u1, u2] of flows) {
        for (const [wd, a] of [[0.022, 0.95], [0.008, 1]]) {
          ctx.strokeStyle = a === 1 ? `rgba(255,${200 + Math.round(40 * glow)},110,1)` : lavaCol(a); ctx.lineWidth = w * wd;
          ctx.beginPath(); ctx.moveTo(x + u0 * w, gy - h * 0.92);
          ctx.quadraticCurveTo(x + u1 * w, gy - h * 0.55, x + (u1 + u2) / 2 * w, gy - h * 0.3);
          ctx.quadraticCurveTo(x + u2 * w, gy - h * 0.12, x + u2 * w * 1.15, gy);
          ctx.stroke();
        }
      }
      // gloeiende krater
      ctx.fillStyle = lavaCol(1);
      ctx.beginPath(); ctx.moveTo(P[3][0], P[3][1]); ctx.lineTo(P[4][0], P[4][1]); ctx.lineTo(P[5][0], P[5][1]); ctx.lineTo(P[6][0], P[6][1]); ctx.closePath(); ctx.fill();
      // lavaspetters uit de krater
      for (let k = 0; k < 6; k++) {
        const u = (t * 0.5 + k / 6) % 1, dir = hash(k + 5) - 0.5;
        ctx.fillStyle = `rgba(255,${160 + Math.round(70 * (1 - u))},50,${1 - u * 0.5})`;
        ctx.beginPath(); ctx.arc(x + dir * w * 0.25 * u, gy - h * (0.95 + Math.sin(u * Math.PI) * 0.15), Math.max(1.5, w * 0.008), 0, Math.PI * 2); ctx.fill();
      }
      // een paar rotsrichels
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = lw;
      ctx.beginPath();
      for (const [u, v] of [[-0.3, 0.2], [-0.18, 0.4], [0.2, 0.3], [0.3, 0.12], [-0.4, 0.08]]) { ctx.moveTo(x + u * w, gy - v * h); ctx.lineTo(x + (u + 0.06) * w, gy - (v - 0.03) * h); }
      ctx.stroke();
    }

    // ---------- dingen in de lucht ----------
    drawPickups(f) {
      const ctx = this.ctx;
      const s = this.cam.s;
      const t = f.time;
      for (const p of f.pickups) {
        if (p.taken) continue;
        const x = this.sx(p.x), y = this.sy(p.y);
        if (x < -40 || x > this.W + 40 || y < -60 || y > this.H + 40) continue;
        if (p.type === 'star') {
          // ster: geel met een zachte gloed, draait langzaam en twinkelt; de grote is groter en goudkleurig
          const r = Math.max(p.big ? 11 : 7, (p.big ? 2.6 : 1.5) * s);
          const tw = 0.85 + 0.15 * Math.sin(t * 6 + p.spin * 3);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(t * 0.8 + p.spin);
          const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.2);
          glow.addColorStop(0, p.big ? 'rgba(255,214,80,0.55)' : 'rgba(255,245,180,0.45)');
          glow.addColorStop(1, 'rgba(255,245,180,0)');
          ctx.fillStyle = glow;
          ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = (k % 2 ? r * 0.45 : r) * tw;
            ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          ctx.closePath();
          ctx.fillStyle = p.big ? '#ffc928' : '#fff3a8';
          ctx.fill();
          ctx.strokeStyle = p.big ? '#b07a00' : '#d9b03a'; ctx.lineWidth = Math.max(1.2, this.inkW * 0.7); ctx.lineJoin = 'round';
          ctx.stroke();
          ctx.restore();
        } else if (p.type === 'coin') {
          const r = Math.max(4, 1.1 * s);
          const sq = Math.abs(Math.cos(t * 3 + p.x));
          ctx.fillStyle = '#e0a800';
          ctx.beginPath(); ctx.ellipse(x, y, r * (0.3 + 0.7 * sq), r, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.4, this.inkW * 0.8); ctx.stroke();
          ctx.fillStyle = '#ffd23f';
          ctx.beginPath(); ctx.ellipse(x, y, r * (0.3 + 0.7 * sq) * 0.7, r * 0.7, 0, 0, Math.PI * 2); ctx.fill();
        } else if (p.type === 'balloon') {
          const r = Math.max(7, 1.8 * s);
          const bob = Math.sin(t * 2 + p.x) * r * 0.15;
          ctx.strokeStyle = '#555'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(x, y + r * 1.2 + bob); ctx.quadraticCurveTo(x + r * 0.3, y + r * 2, x, y + r * 2.8); ctx.stroke();
          ctx.fillStyle = `hsl(${p.hue},80%,58%)`;
          ctx.beginPath(); ctx.ellipse(x, y + bob, r, r * 1.2, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.4 + bob, r * 0.2, r * 0.35, -0.4, 0, Math.PI * 2); ctx.fill();
        } else if (p.type === 'birds') {
          const r = Math.max(5, 1.2 * s);
          ctx.strokeStyle = '#2d2d2d'; ctx.lineWidth = Math.max(1.5, r * 0.25); ctx.lineCap = 'round';
          ctx.beginPath();
          for (let k = 0; k < 5; k++) {
            const bx = x + (k - 2) * r * 1.6 + Math.sin(k * 7) * r * 0.5;
            const by = y + Math.abs(k - 2) * r * 0.8;
            const flap = Math.sin(t * 10 + k) * r * 0.5;
            ctx.moveTo(bx - r, by - flap); ctx.quadraticCurveTo(bx - r * 0.4, by - r * 0.5, bx, by);
            ctx.quadraticCurveTo(bx + r * 0.4, by - r * 0.5, bx + r, by - flap);
          }
          ctx.stroke();
        }
      }
    }

    drawParticles(f) {
      const ctx = this.ctx;
      const s = this.cam.s;
      for (const p of f.particles) {
        ctx.globalAlpha = clamp(p.life / (p.maxLife || 1), 0, 1);
        ctx.fillStyle = p.color;
        const age = p.grow ? 1 - clamp(p.life / (p.maxLife || 1), 0, 1) : 0;
        const r = Math.max(1.5, p.size * (1 + age * (p.grow || 0)) * s);
        const x = this.sx(p.x), y = this.sy(p.y);
        if (p.shape) this.drawShapeParticle(p, x, y, r); // spoor van een raketcombo (js/extras.js)
        else if (p.ring) { // bubbeltje: doorzichtig met een randje en een glimpje
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.globalAlpha *= 0.35; ctx.fill(); ctx.globalAlpha /= 0.35;
          ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(1, r * 0.25); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.25, 0, Math.PI * 2); ctx.fill();
        } else if (p.square) ctx.fillRect(x - r / 2, y - r / 2, r, r);
        else { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
    }

    // Scheuren in een obstakel naarmate het meer schade heeft
    drawCracks(ob, f) {
      if (f.isBroken(ob)) return;
      const frac = 1 - f.obstacleHp(ob) / ob.hp;
      if (frac <= 0) return;
      const ctx = this.ctx;
      const s = this.cam.s;
      const n = Math.ceil(frac * 8);
      ctx.strokeStyle = 'rgba(30,15,5,0.7)';
      ctx.lineWidth = Math.max(1.2, 0.18 * s);
      ctx.lineCap = 'round';
      // Scheuren aan de voorkant, in het onderste deel (daar raakt Leeuwtje hem)
      for (let i = 0; i < n; i++) {
        let cx = ob.x - ob.width * 0.45;
        let cy = 2 + hash(i * 7 + 1) * ob.height * 0.35;
        ctx.beginPath();
        ctx.moveTo(this.sx(cx), this.sy(cy));
        for (let k = 0; k < 4; k++) {
          cx += ob.width * (0.04 + hash(i * 11 + k) * 0.06);
          cy += (hash(i * 13 + k) - 0.5) * ob.width * 0.15;
          ctx.lineTo(this.sx(cx), this.sy(cy));
        }
        ctx.stroke();
      }
    }

    // ---------- Leeuwtje ----------
    // Wind voor sjaal en cape: wind 0 (stil) … 1 (vanaf 320 km/u), met een wortel zodat je het al bij lage snelheid
    // merkt. flap = fase van de golf: loopt sneller naarmate het harder waait (5 … 20 per seconde), en springt niet.
    windFor(f) {
      const wind = Math.sqrt(clamp(KH.kmh(f.speed || 0) / 320, 0, 1));
      const dt = this.flapT != null && f.time >= this.flapT ? Math.min(0.1, f.time - this.flapT) : 0;
      this.flapT = f.time;
      this.flapPh = (this.flapPh || 0) + dt * (5 + 15 * wind);
      return { wind, flap: this.flapPh };
    }

    // De slee die na de schans wegvliegt (zelfde schaal als Leeuwtje)
    drawLooseSled(f) {
      const sl = f.looseSled;
      if (!sl) return;
      const ctx = this.ctx;
      const k = this.lionScale(f);
      ctx.save();
      ctx.translate(this.sx(sl.x), this.sy(sl.y));
      ctx.rotate(-sl.angle);
      ctx.scale(k, k);
      ctx.translate(-4, 18); // zelfde middelpunt als Leeuwtje (CX, CY)
      KH.lionParts.drawRidingSled(ctx, sl.look); // zelfde plek als onder Leeuwtje, dus geen sprongetje
      ctx.restore();
    }

    // Het lege netje dat loslaat na de laatste afgeworpen lading (zelfde schaal als Leeuwtje)
    drawLooseNet(f) {
      const n = f.looseNet;
      if (!n) return;
      const ctx = this.ctx;
      const k = this.lionScale(f);
      ctx.save();
      ctx.translate(this.sx(n.x), this.sy(n.y));
      ctx.rotate(-n.angle);
      ctx.scale(k, k);
      KH.lionParts.drawLooseNet(ctx);
      ctx.restore();
    }

    // Vallende lading (zelfde schaal als Leeuwtje)
    drawDrops(f) {
      if (!f.drops || !f.drops.length) return;
      const ctx = this.ctx;
      const k = this.lionScale(f) * 1.4; // iets groter dan echt, anders zie je ze amper
      for (const d of f.drops) {
        ctx.save();
        ctx.translate(this.sx(d.x), this.sy(d.y));
        ctx.rotate(-d.angle);
        ctx.scale(k, k);
        KH.lionParts.fruitShape(ctx, f.looks.payload.fruit);
        ctx.restore();
      }
    }

    // Ontwerp-eenheden → pixels voor Leeuwtje (en zijn slee en lading): echte maat, of uitgezoomd
    // minstens lionMinScreen van de schermhoogte, anders wordt hij een stipje. Heel hard gaan: iets kleiner
    // (tot lionFastShrink kleiner vanaf ± 100 km/u, helemaal op ± 350 km/u), dan lijkt de wereld groter en sneller.
    lionScale(f) {
      const fast = f ? clamp((KH.kmh(f.speed) - 100) / 250, 0, 1) : 0;
      const k = Math.max((this.cam.s * C.lionMeters) / 56, (this.H * C.lionMinScreen) / 56);
      return Math.max(k * (1 - C.lionFastShrink * fast), 1.1);
    }

    // Waar de tekening van het obstakel echt begint, gezien vanaf de kant waar Leeuwtje het raakte: één keer apart
    // tekenen en de eerste gekleurde pixel zoeken. side 'left'/'right': in de rij op schermhoogte pos, en dan
    // hoeveel meter dat binnen de raakrand ligt. side 'top': in de kolom op schermbreedte pos, en dan hoeveel meter
    // onder de top van de raakrand.
    visibleEdge(ob, f, side, pos) {
      const c = this.probe || (this.probe = document.createElement('canvas'));
      c.width = this.canvas.width; c.height = this.canvas.height;
      const pctx = c.getContext('2d', { willReadFrequently: true });
      pctx.setTransform(this.ctx.getTransform());
      const main = this.ctx;
      this.ctx = pctx;
      this.probing = true;
      try { this.drawObstacle(ob, f); } finally { this.ctx = main; this.probing = false; }
      const m = pctx.getTransform();
      if (side === 'top') {
        const px = Math.round(m.a * pos + m.e);
        if (px < 0 || px >= c.width) return 0;
        const col = pctx.getImageData(px, 0, 1, c.height).data;
        for (let j = 0; j < c.height; j++) {
          if (col[j * 4 + 3] > 100) return ((j - m.f) / m.d - this.sy(ob.height)) / this.cam.s;
        }
        return 0;
      }
      const py = Math.round(m.d * pos + m.f);
      if (py < 0 || py >= c.height) return 0;
      const row = pctx.getImageData(0, py, c.width, 1).data;
      if (side === 'right') {
        for (let i = c.width - 1; i >= 0; i--) {
          if (row[i * 4 + 3] > 100) return (this.sx(ob.x + ob.width / 2) - (i - m.e) / m.a) / this.cam.s;
        }
        return 0;
      }
      for (let i = 0; i < c.width; i++) {
        if (row[i * 4 + 3] > 100) return ((i - m.e) / m.a - this.sx(ob.x - ob.width / 2)) / this.cam.s;
      }
      return 0;
    }

    // Vastgeknald: een donkere deuk met scheurtjes in het obstakel, waar Leeuwtjes kop in zit
    drawDent(x, y, k) {
      const ctx = this.ctx;
      const r = 14 * k; // ongeveer zo groot als zijn hoofd
      ctx.save();
      ctx.fillStyle = 'rgba(30,18,10,0.55)';
      ctx.beginPath(); ctx.ellipse(x, y, r * 0.8, r, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(30,18,10,0.7)'; ctx.lineWidth = Math.max(1.5, 1.2 * k); ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * 0.55 + (i % 2 ? 0.15 : -0.1);
        const l1 = r * 0.9, l2 = r * (1.6 + (i % 3) * 0.3);
        ctx.moveTo(x + Math.cos(a) * l1 * 0.8, y + Math.sin(a) * l1);
        ctx.lineTo(x + Math.cos(a + 0.12) * l2 * 0.8, y + Math.sin(a + 0.12) * l2);
        ctx.moveTo(x + Math.cos(a + Math.PI) * l1 * 0.8, y + Math.sin(a + Math.PI) * l1);
        ctx.lineTo(x + Math.cos(a + Math.PI - 0.1) * l2 * 0.7, y + Math.sin(a + Math.PI - 0.1) * l2);
      }
      ctx.stroke();
      ctx.restore();
    }

    drawLion(f) {
      const ctx = this.ctx;
      // ontwerp-eenheden → pixels: Leeuwtje is ± 56 eenheden = lionMeters lang, maar nooit kleiner dan lionMinScreen × schermhoogte
      const k = this.lionScale(f);
      // (x, y) = Leeuwtjes middelpunt. Vast in een obstakel: zo neerzetten dat zijn kop er een stukje in steekt
      // (hoe groot hij getekend wordt hangt van het inzoomen af, dus dat rekenen we hier in pixels uit)
      let lx = this.sx(f.x), ly = this.sy(f.y);
      if (f.stuck && (f.stuck.side || 'left') === 'left') {
        const ob = KH.obstacles.find((o) => o.id === f.stuck.id);
        const c = Math.max(0.3, Math.cos(f.angle));
        const headY = ly - (28 * Math.sin(f.angle) + 6) * k;
        // zichtbare voorkant op de hoogte van zijn kop (de tekening is niet overal zo breed als de raakrand)
        if (f.stuck.dx == null) f.stuck.dx = clamp(this.visibleEdge(ob, f, 'left', headY), -ob.width * 0.5, ob.width * 0.5);
        const front = this.sx(ob.x - ob.width / 2 + f.stuck.dx);
        lx = front - 24 * k * c; // neus zit ± 34 eenheden voor zijn middelpunt
        this.drawDent(lx + 28 * k * c, headY, k);
      } else if (f.stuck && f.stuck.side !== 'dig' && f.stuck.side !== 'moon') {
        // van rechts of van boven in een obstakel geknald, of keihard de grond in ('ground')
        const ob = f.stuck.side === 'ground' ? null : KH.obstacles.find((o) => o.id === f.stuck.id);
        const top = f.stuck.side === 'top' || !ob;
        const topH = ob ? ob.height : 0;
        const hx = 28 * Math.cos(f.angle) * k, hy = -(28 * Math.sin(f.angle) + 6) * k; // kop t.o.v. zijn middelpunt (px)
        const nx = top ? 0 : -1, ny = top ? 1 : 0; // richting het obstakel in (scherm)
        // wijst zijn kop het obstakel in, dan steekt de kop erin; anders ligt hij er met zijn lijf tegenaan
        const headIn = (hx * nx + hy * ny) / Math.hypot(hx, hy) > 0.3;
        const edge = (p) => {
          if (!ob) return 0;
          if (f.stuck.dx == null) f.stuck.dx = clamp(this.visibleEdge(ob, f, f.stuck.side, p), 0, top ? ob.height * 0.5 : ob.width * 0.5);
          return f.stuck.dx;
        };
        let cx, cy; // raakpunt op het scherm
        if (top) { cx = lx + (headIn ? hx : 0); cy = this.sy(topH - edge(cx)); }
        else { cy = ly + (headIn ? hy : 0); cx = this.sx(ob.x + ob.width / 2 - edge(cy)); }
        if (headIn) {
          const deep = ob ? 4 : 16; // in een obstakel steekt de kop er een stukje in, in de grond verdwijnt hij erin
          const dx = cx + nx * deep * k, dy = cy + ny * deep * k;
          lx = dx - hx; ly = dy - hy;
          this.drawDent(ob ? dx : cx, ob ? dy : cy, k);
        } else {
          lx = cx - nx * (ob ? 18 : 8) * k; ly = cy - ny * (ob ? 18 : 8) * k; // in de grond zakt hij half weg
          this.drawDent(cx, cy, k);
        }
      }
      ctx.save();
      // vast in de grond: wat onder de grond zit, zie je niet
      if (f.stuck && (f.stuck.side === 'ground' || f.stuck.side === 'dig')) { ctx.beginPath(); ctx.rect(0, 0, this.W, this.sy(0) + 2); ctx.clip(); }
      ctx.translate(lx, ly);
      // Draaipunt: met een vlieger ligt het tussen Leeuwtje en het midden van de vlieger (die hangt boven
      // en achter hem), anders zwaait de grote vlieger in een wijde boog om hem heen. Op de schans draait
      // hij gewoon om zijn middelpunt (dan blijft hij op de baan); na de afsprong schuift het draaipunt
      // in een halve tel naar zijn plek, zodat er niets verspringt.
      const wl = f.looks.wings;
      let pvx = 0, pvy = 0;
      if (wl && wl.type !== 'none') {
        if (this.pivotFlight !== f || f.phase !== 'air') { this.pivotFlight = f; this.pivotSince = f.phase === 'air' ? f.time : null; }
        else if (this.pivotSince == null) this.pivotSince = f.time;
        const blend = this.pivotSince == null ? 0 : clamp((f.time - this.pivotSince) / 0.5, 0, 1);
        const P = KH.lionParts;
        const wingCX = P.wingX ? P.wingX(8 - (wl.len || 60) / 2, wl) : -14; // midden van de vlieger (ontwerp-eenheden)
        const share = C.pivotToWing * blend;
        pvx = (wingCX - 4) * share * k;   // 4, -18 = Leeuwtjes middelpunt (CX, CY in lion.js)
        pvy = (-47 + 18) * share * k;     // -47 = hoogte van de vleugel (GLIDE_Y in gear-ink.js)
      }
      ctx.translate(pvx, pvy);
      ctx.rotate(-f.angle);
      ctx.translate(-pvx, -pvy);
      ctx.scale(k, k);
      // waar de raketvlam zit (ongeveer bij de staart van de raket), voor de gloed (drawBoostGlow)
      if (f.boosting && GLOW[f.looks.rocket && f.looks.rocket.type]) {
        const m = ctx.getTransform(), dpr = window.devicePixelRatio || 1, px = -34, py = -14;
        this.glowAt = { x: (m.a * px + m.c * py + m.e) / dpr, y: (m.b * px + m.d * py + m.f) / dpr, k, glow: GLOW[f.looks.rocket.type] };
      } else this.glowAt = null;
      KH.drawLionCentered(ctx, {
        t: f.time,
        ...f.looks,
        // lading onder de buik: eerst je gewone lading, daarna die uit de extra vakjes (op de schans zit de slee in de weg).
        // Na de vlucht ('done', bv. vast in een obstakel) blijft de lijst staan met wat er nog over is; anders tekent
        // lion.js de gewone lading uit f.looks weer helemaal vol (en leek het of je bommen niet afgingen).
        payloads: f.phase !== 'air' && f.phase !== 'done' ? null : [
          { look: f.looks.payload, left: f.payload.count ? f.payloadLeft : undefined, belly: f.payload.kind === 'charm' },
          f.extraCharm && { look: f.extraCharm.look, belly: true },
          f.extraBoom && { look: f.extraBoom.look, left: f.extraBoomLeft },
        ].filter(Boolean),
        chuteOpen: f.chuteT > 0,
        boosting: f.boosting,
        fast: f.speed > 30,
        ...this.windFor(f), // sjaal en cape wapperen harder naarmate je sneller gaat
        crashed: f.crashed,
        goggles: this.goggleOn(f),
        helmet: this.helmetOn(f),
      });
      ctx.restore();
      this.drawWingTrail(f, lx, ly, pvx, pvy, k);
    }

    // Windsliert achter de punt van je vlieger: alleen in de lucht, en vooral als je een bocht maakt
    // (hoe harder je draait en hoe sneller je gaat, hoe duidelijker). Hij hangt vast in de lucht en vervaagt.
    // Vliegbril: boven 150 km/u zet Leeuwtje hem op (tegen de wind), onder 135 km/u gaat hij weer omhoog.
    // Geeft 0 (op het voorhoofd) .. 1 (over de ogen), met een korte schuifbeweging.
    goggleOn(f) {
      const g = this._goggle && this._goggle.f === f ? this._goggle : (this._goggle = { f, v: 0, on: false, t: f.time });
      const kmh = KH.kmh(f.speed);
      if (kmh > 150 && !f.crashed) g.on = true;
      else if (kmh < 135 || f.crashed) g.on = false;
      const dt = Math.max(0, Math.min(0.1, f.time - g.t));
      g.t = f.time;
      g.v = Math.max(0, Math.min(1, g.v + (g.on ? 1 : -1) * dt / 0.25));
      return g.v * g.v * (3 - 2 * g.v); // zacht in en uit
    }

    // Ruimtehelm: hoog in de lucht (waar het donker wordt) zet Leeuwtje hem op, een stuk lager gaat hij weer af.
    helmetOn(f) {
      const g = this._helmet && this._helmet.f === f ? this._helmet : (this._helmet = { f, v: 0, on: false, t: f.time });
      if (f.height > HELMET_ON) g.on = true;
      else if (f.height < HELMET_OFF) g.on = false;
      const dt = Math.max(0, Math.min(0.1, f.time - g.t));
      g.t = f.time;
      g.v = Math.max(0, Math.min(1, g.v + (g.on ? 1 : -1) * dt / 0.45));
      return g.v * g.v * (3 - 2 * g.v); // zacht in en uit
    }

    drawWingTrail(f, lx, ly, pvx, pvy, k) {
      const wl = f.looks.wings, P = KH.lionParts;
      if (this.trailFlight !== f) { this.trailFlight = f; this.trail = []; this.trailAngle = f.angle; this.trailTime = f.time; this.trailTurn = 0; }
      const dt = f.time - this.trailTime;
      if (dt > 0) {
        const turn = Math.abs(f.angle - this.trailAngle) / dt; // draaisnelheid in radialen per seconde
        this.trailTurn += (turn - this.trailTurn) * Math.min(1, dt * 8);
        this.trailAngle = f.angle; this.trailTime = f.time;
        if (wl && wl.type !== 'none' && P.wingTip && f.phase === 'air' && !f.crashed && !f.stuck) {
          // punt van de vlieger: ontwerp-eenheden → scherm (zelfde stappen als in drawLion) → wereld
          const [dx, dy] = P.wingTip(wl);
          const vx = (dx - 4) * k - pvx, vy = (dy + 18) * k - pvy, c = Math.cos(-f.angle), s = Math.sin(-f.angle);
          const sx = lx + pvx + vx * c - vy * s, sy = ly + pvy + vx * s + vy * c;
          const wx = (sx - this.W / 2 - this.ox) / this.cam.s + this.cam.x, wy = this.cam.y - (sy - this.H / 2 - this.oy) / this.cam.s;
          const fast = clamp((f.speed - 12) / 20, 0, 1);
          // met een eigen spoor uit de kledingkast is hij altijd te zien (zodra je vaart hebt)
          const own = f.looks.trail && f.looks.trail.id !== 'wit' ? 0.6 : 0;
          const a = clamp(Math.max(own, this.trailTurn * 0.8 + Math.max(0, (f.speed - 70) / 80)), 0, 0.85) * fast;
          this.trail.push({ x: wx, y: wy, t: f.time, a, n: (this.trailN = (this.trailN || 0) + 1) });
        }
      }
      const life = 0.8;
      while (this.trail.length && f.time - this.trail[0].t > life) this.trail.shift();
      if (this.trail.length < 2) return;
      const ctx = this.ctx;
      const tr = f.looks.trail || {};
      const w = Math.max(2, (tr.id && tr.id !== 'wit' ? 2.6 : 1.8) * k);
      ctx.save();
      for (let i = 1; i < this.trail.length; i++) {
        const p0 = this.trail[i - 1], p1 = this.trail[i];
        const age = (f.time - p1.t) / life;
        const alpha = Math.min(p0.a, p1.a) * (1 - age);
        if (alpha < 0.02) continue;
        // i telt vanaf het begin van de vlucht (niet vanaf het oudste stukje), anders springen de versiersels mee
        KH.trailPaint(ctx, tr, this.sx(p0.x), this.sy(p0.y), this.sx(p1.x), this.sy(p1.y), p1.n ?? i, alpha, w, age, p1.t);
      }
      ctx.restore();
    }

    // ---------- snelheidsmeter en hoogtemeter (rechtsonder) ----------
    // Afmetingen van het meterpaneel; met een raket komt er links een brandstofbuis bij.
    gaugeLayout(f) {
      // laag en breed: de snelheidsmeter bepaalt de hoogte, hoogtemeter en tank zijn breder
      const size = clamp(Math.min(this.W, this.H) * 0.2, 110, 165);
      const altW = size * 0.6;
      const fuelW = f.rocket.thrust > 0 ? size * 0.27 : 0;
      const fuelGap = fuelW ? fuelW + 14 : 0;
      return { size, altW, fuelW, fuelGap, panelW: size + altW + 36 + fuelGap, panelH: size + 24 };
    }
    gaugeWidth(f) { return this.gaugeLayout(f).panelW + 14; }

    drawGauges(f) {
      const ctx = this.ctx;
      const { size, altW, fuelW, fuelGap, panelW, panelH } = this.gaugeLayout(f);
      const px = this.W - panelW - 14, py = this.H - panelH - 14;
      // uiterlijk en indeling passen bij je vlieger (gauge-themes.js)
      if (this.gaugeThemeOf !== f.wings) { this.gaugeThemeOf = f.wings; this.gaugeTheme = KH.gaugeTheme(f.wings); }
      const th = this.gaugeTheme, now = performance.now() / 1000;

      // paneel met versiering: eerst een dikke rand om de hele vorm, dan de vorm erover (zo blijft alleen de buitenrand over)
      this.gaugePanelPath(px, py, panelW, panelH, th.shape);
      ctx.strokeStyle = th.edge; ctx.lineWidth = 8; ctx.lineJoin = 'round';
      if (th.glow) { ctx.shadowColor = th.ink; ctx.shadowBlur = 12; }
      ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = th.panel; ctx.fill();
      ctx.save(); ctx.clip(); th.drawDeco(ctx, px, py, panelW, panelH, now, th); ctx.restore();
      ctx.lineJoin = 'miter';

      // snelheid: vaste schaal per vlucht, 4/3 × de topsnelheid van je vlieger (afgerond op 50).
      // Zo is alleen het laatste kwart rood, altijd op dezelfde plek.
      if (this.gaugeFlight !== f) { this.gaugeFlight = f; this.gaugeKmh = KH.kmh(f.speed); }
      this.gaugeKmh += (KH.kmh(f.speed) - this.gaugeKmh) * 0.25;
      const sp = { kmh: this.gaugeKmh, max: Math.ceil((KH.kmh(f.topSpeed) * 4) / 3 / 50) * 50 };
      sp.redFrom = clamp(KH.kmh(f.topSpeed) / sp.max, 0, 1);
      const h = f.inWater ? Math.min(0, f.y) : f.height; // onder water: hoe diep (negatief)

      // snelheidsmeter en hoogtemeter naast elkaar; bij swap staat de hoogtemeter links
      const x0 = px + 12 + fuelGap, y0 = py + 12;
      const speedX = th.swap ? x0 + altW + 16 : x0, altX = th.swap ? x0 + 4 : x0 + size + 10;
      const speedo = { dial: this.speedDial, square: this.speedDial, semi: this.speedSemi, bar: this.speedBar, digital: this.speedDigital }[th.speedo] || this.speedDial;
      speedo.call(this, speedX, y0, size, sp, th);
      ctx.shadowBlur = 0;
      const alt = { tape: this.altTape, odo: this.altOdo, column: this.altColumn }[th.alt] || this.altTape;
      alt.call(this, altX, y0, altW, size, h, f, th);
      ctx.shadowBlur = 0;
      ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
      if (fuelW) this.drawFuelGauge(f, px + 12, py + 12, fuelW, size, py + panelH - 1, th.label);
    }

    // Vorm van het meterpaneel (alleen het pad).
    gaugePanelPath(x, y, w, h, shape) {
      const ctx = this.ctx;
      ctx.beginPath();
      if (shape === 'pill') ctx.roundRect(x, y, w, h, 30);
      else if (shape === 'chamfer') { // afgeschuinde hoeken
        const c = 16;
        ctx.moveTo(x + c, y); ctx.lineTo(x + w - c, y); ctx.lineTo(x + w, y + c); ctx.lineTo(x + w, y + h - c);
        ctx.lineTo(x + w - c, y + h); ctx.lineTo(x + c, y + h); ctx.lineTo(x, y + h - c); ctx.lineTo(x, y + c); ctx.closePath();
      } else if (shape === 'cloud') { // bolletjes bovenop en opzij
        ctx.roundRect(x, y, w, h, 24);
        const n = Math.round(w / 34);
        for (let i = 0; i < n; i++) { const bx = x + (i + 0.5) * w / n, br = 14 + (i % 2) * 5; ctx.moveTo(bx + br, y + 4); ctx.arc(bx, y + 4, br, 0, Math.PI * 2); }
        for (const sx of [x + 4, x + w - 4]) { ctx.moveTo(sx + 16, y + h * 0.55); ctx.arc(sx, y + h * 0.55, 16, 0, Math.PI * 2); }
      } else if (shape === 'scallop') { // paraplurand: boogjes aan de onderkant
        const n = Math.round(w / 30), bw = w / n;
        ctx.moveTo(x, y + h); ctx.lineTo(x, y + 14); ctx.arcTo(x, y, x + 14, y, 14); ctx.lineTo(x + w - 14, y); ctx.arcTo(x + w, y, x + w, y + 14, 14); ctx.lineTo(x + w, y + h);
        for (let i = n - 1; i >= 0; i--) ctx.quadraticCurveTo(x + (i + 0.5) * bw, y + h + 14, x + i * bw, y + h);
        ctx.closePath();
      } else ctx.roundRect(x, y, w, h, 18);
    }

    // Rode zone en streepjes met getallen langs een boog (a0 → a1), voor de ronde meters.
    speedScale(cx, cy, r, a0, a1, sp, th, n = 20, every = 4) {
      const ctx = this.ctx;
      if (sp.redFrom < 1) {
        ctx.strokeStyle = th.red; ctx.lineWidth = r * 0.12;
        ctx.beginPath(); ctx.arc(cx, cy, r * 0.74, a0 + (a1 - a0) * sp.redFrom, a1); ctx.stroke();
      }
      ctx.strokeStyle = th.ink; ctx.fillStyle = th.ink;
      if (th.glow) { ctx.shadowColor = th.ink; ctx.shadowBlur = 6; }
      ctx.font = `bold ${Math.round(r * 0.16)}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = 0; i <= n; i++) {
        const a = a0 + (a1 - a0) * (i / n), major = i % every === 0;
        ctx.lineWidth = major ? 2.5 : 1.2;
        const r1 = r * (major ? 0.7 : 0.76), r2 = r * 0.84;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); ctx.stroke();
        if (major) ctx.fillText(String(Math.round((sp.max * i) / n)), cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55);
      }
    }
    // Naald; harder dan de schaal: hij trilt tegen de aanslag.
    speedNeedle(cx, cy, r, a0, a1, sp, th, len = 0.78) {
      const ctx = this.ctx;
      const pegged = sp.kmh > sp.max ? Math.sin(performance.now() / 30) * 0.012 : 0;
      const na = a0 + (a1 - a0) * (clamp(sp.kmh / sp.max, 0, 1) - Math.abs(pegged));
      ctx.strokeStyle = th.needle; ctx.lineWidth = Math.max(3, r * 0.04); ctx.lineCap = 'round';
      if (th.glow) { ctx.shadowColor = th.needle; ctx.shadowBlur = 6; }
      ctx.beginPath(); ctx.moveTo(cx - Math.cos(na) * r * 0.12, cy - Math.sin(na) * r * 0.12); ctx.lineTo(cx + Math.cos(na) * r * len, cy + Math.sin(na) * r * len); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = th.ink; ctx.beginPath(); ctx.arc(cx, cy, r * 0.08, 0, Math.PI * 2); ctx.fill();
    }

    // Klassieke ronde klok (of vierkant met schroefjes bij 'square').
    speedDial(x, y, size, sp, th) {
      const ctx = this.ctx, r = size / 2, cx = x + r, cy = y + r;
      const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25; // van linksonder naar rechtsonder
      if (th.speedo === 'square') {
        ctx.fillStyle = th.rim; ctx.beginPath(); ctx.roundRect(x, y, size, size, size * 0.12); ctx.fill();
        ctx.fillStyle = th.face; ctx.beginPath(); ctx.roundRect(x + r * 0.1, y + r * 0.1, size - r * 0.2, size - r * 0.2, size * 0.08); ctx.fill();
        ctx.fillStyle = th.ink; ctx.strokeStyle = th.face; ctx.lineWidth = 1;
        for (const [sx, sy] of [[x + 6, y + 6], [x + size - 6, y + 6], [x + 6, y + size - 6], [x + size - 6, y + size - 6]]) {
          ctx.beginPath(); ctx.arc(sx, sy, 3, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.moveTo(sx - 2, sy - 2); ctx.lineTo(sx + 2, sy + 2); ctx.stroke();
        }
      } else {
        ctx.fillStyle = th.rim; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = th.face; ctx.beginPath(); ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2); ctx.fill();
      }
      this.speedScale(cx, cy, r, a0, a1, sp, th);
      ctx.font = `bold ${Math.round(r * 0.13)}px system-ui, sans-serif`;
      ctx.fillText(KH.t('km/u'), cx, cy + r * 0.3);
      ctx.font = `bold ${Math.round(r * 0.2)}px system-ui, sans-serif`;
      ctx.fillText(String(Math.round(sp.kmh)), cx, cy + r * 0.56);
      this.speedNeedle(cx, cy, r, a0, a1, sp, th);
    }

    // Halve boog (als een regenboog) met het getal in een vakje eronder.
    speedSemi(x, y, size, sp, th) {
      const ctx = this.ctx, r = size * 0.5, cx = x + r, cy = y + size * 0.64;
      const a0 = Math.PI, a1 = Math.PI * 2;
      ctx.fillStyle = th.rim;
      ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.lineTo(cx + r, cy + r * 0.1); ctx.lineTo(cx - r, cy + r * 0.1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = th.face; ctx.beginPath(); ctx.arc(cx, cy, r * 0.88, a0, a1); ctx.closePath(); ctx.fill();
      this.speedScale(cx, cy, r, a0, a1, sp, th, 10, 2);
      this.speedNeedle(cx, cy, r, a0, a1, sp, th, 0.82);
      // getal in een vakje
      const bw = size * 0.62, bh = size * 0.26, bx = cx - bw / 2, by = cy + r * 0.16;
      ctx.fillStyle = th.rim; ctx.beginPath(); ctx.roundRect(bx - 3, by - 3, bw + 6, bh + 6, 8); ctx.fill();
      ctx.fillStyle = th.face; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 6); ctx.fill();
      ctx.fillStyle = sp.kmh > sp.max * sp.redFrom ? th.needle : th.ink;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      // getal groot, km/u klein erachter; samen altijd binnen het vakje
      const num = String(Math.round(sp.kmh));
      let fs = bh * 0.6;
      const widthAt = (z) => { ctx.font = `bold ${z}px system-ui, sans-serif`; const a = ctx.measureText(num).width; ctx.font = `bold ${z * 0.6}px system-ui, sans-serif`; return a + 3 + ctx.measureText('km/u').width; };
      while (fs > 8 && widthAt(fs) > bw - 12) fs -= 1;
      const tw = widthAt(fs), tx = cx - tw / 2;
      ctx.textAlign = 'left';
      ctx.font = `bold ${fs}px system-ui, sans-serif`;
      const nw = ctx.measureText(num).width;
      ctx.fillText(num, tx, by + bh / 2 + 1);
      ctx.font = `bold ${fs * 0.6}px system-ui, sans-serif`;
      ctx.fillText(KH.t('km/u'), tx + nw + 3, by + bh / 2 + fs * 0.12);
    }

    // Ring van lampjes die oplichten, met een groot getal in het midden.
    speedBar(x, y, size, sp, th) {
      const ctx = this.ctx, r = size / 2, cx = x + r, cy = y + r;
      const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, n = 24;
      ctx.fillStyle = th.rim; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = th.face; ctx.beginPath(); ctx.arc(cx, cy, r * 0.9, 0, Math.PI * 2); ctx.fill();
      const lit = clamp(sp.kmh / sp.max, 0, 1) * n, over = sp.kmh > sp.max && Math.sin(performance.now() / 60) > 0;
      ctx.lineCap = 'butt'; ctx.lineWidth = r * 0.16;
      for (let i = 0; i < n; i++) {
        const s0 = a0 + (a1 - a0) * (i / n) + 0.025, s1 = a0 + (a1 - a0) * ((i + 1) / n) - 0.025;
        const red = (i + 0.5) / n > sp.redFrom, on = i < lit && !(over && red);
        ctx.strokeStyle = red ? th.red : th.ink; ctx.globalAlpha = on ? 1 : 0.15;
        if (on && th.glow) { ctx.shadowColor = red ? th.needle : th.ink; ctx.shadowBlur = 8; }
        ctx.beginPath(); ctx.arc(cx, cy, r * 0.74, s0, s1); ctx.stroke();
        ctx.shadowBlur = 0;
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = sp.kmh > sp.max * sp.redFrom ? th.needle : th.ink;
      if (th.glow) { ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10; }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `bold ${Math.round(r * 0.42)}px ui-monospace, Consolas, monospace`;
      ctx.fillText(String(Math.round(sp.kmh)), cx, cy - r * 0.02);
      ctx.shadowBlur = 0;
      ctx.fillStyle = th.ink;
      ctx.font = `bold ${Math.round(r * 0.14)}px system-ui, sans-serif`;
      ctx.fillText(KH.t('km/u'), cx, cy + r * 0.34);
      ctx.fillText(String(sp.max), cx + r * 0.5, cy + r * 0.66);
      ctx.fillText('0', cx - r * 0.5, cy + r * 0.66);
    }

    // Digitaal schermpje: groot getal en een balk eronder.
    speedDigital(x, y, size, sp, th) {
      const ctx = this.ctx;
      ctx.fillStyle = th.rim; ctx.beginPath(); ctx.roundRect(x, y, size, size, 10); ctx.fill();
      ctx.fillStyle = th.face; ctx.beginPath(); ctx.roundRect(x + 6, y + 6, size - 12, size - 12, 6); ctx.fill();
      // scanlijntjes
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      for (let yy = y + 8; yy < y + size - 8; yy += 3) ctx.fillRect(x + 7, yy, size - 14, 1);
      const red = sp.kmh > sp.max * sp.redFrom;
      ctx.fillStyle = red ? th.needle : th.ink;
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8;
      ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
      ctx.font = `bold ${Math.round(size * 0.3)}px ui-monospace, Consolas, monospace`;
      ctx.fillText(String(Math.round(sp.kmh)).padStart(3, '0'), x + size - 14, y + size * 0.5);
      ctx.shadowBlur = 0;
      ctx.font = `bold ${Math.round(size * 0.09)}px system-ui, sans-serif`;
      ctx.fillStyle = th.ink; ctx.textAlign = 'left';
      ctx.fillText(KH.t('SNELHEID'), x + 14, y + size * 0.18);
      ctx.textAlign = 'right'; ctx.fillText(KH.t('km/u'), x + size - 14, y + size * 0.63);
      // balk met rode zone
      const bx = x + 14, bw = size - 28, by = y + size * 0.72, bh = size * 0.12;
      ctx.strokeStyle = th.ink; ctx.lineWidth = 1.5; ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = th.red; ctx.fillRect(bx + bw * sp.redFrom, by, bw * (1 - sp.redFrom), bh);
      const n = 16, frac = clamp(sp.kmh / sp.max, 0, 1);
      for (let i = 0; i < n * frac; i++) {
        ctx.fillStyle = (i + 0.5) / n > sp.redFrom ? th.needle : th.ink;
        ctx.fillRect(bx + 2 + (bw - 4) * i / n, by + 2, (bw - 4) / n - 2, bh - 4);
      }
      if (sp.kmh > sp.max && Math.sin(performance.now() / 80) > 0) { // te hard: knipperen
        ctx.fillStyle = th.needle; ctx.font = `bold ${Math.round(size * 0.09)}px system-ui, sans-serif`; ctx.textAlign = 'center';
        ctx.fillText(KH.t('MAX!'), x + size / 2, y + size - 6);
      }
    }

    // Hoogtemeter als verschuivende strook.
    altTape(ax, ay, altW, ah, h, f, th) {
      const ctx = this.ctx;
      ctx.fillStyle = th.rim; ctx.beginPath(); ctx.roundRect(ax - 4, ay - 4, altW + 8, ah + 8, 10); ctx.fill();
      ctx.fillStyle = th.face; ctx.beginPath(); ctx.roundRect(ax, ay, altW, ah, 7); ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.roundRect(ax, ay, altW, ah, 7); ctx.clip();
      // schaal: per streepje 'step' meter, groeit mee met de hoogte
      let step = 5; while (h > step * 12 && step < 1000) step *= 2;
      const pxPerM = ah / (step * 6);
      const mid = ay + ah / 2;
      // links in het paneel (swap): streepjes en aanwijzer aan de rechterkant, anders aan de linkerkant
      const R = th.swap, edge = R ? ax + altW : ax, dir = R ? -1 : 1;
      ctx.font = `bold ${Math.round(ah * 0.13)}px system-ui, sans-serif`;
      ctx.textAlign = R ? 'left' : 'right'; ctx.textBaseline = 'middle';
      ctx.fillStyle = th.ink;
      if (th.glow) { ctx.shadowColor = th.ink; ctx.shadowBlur = 6; }
      const first = Math.floor((h - ah / 2 / pxPerM) / step) - 1;
      for (let i = first; i < first + 9; i++) {
        const m = i * step; // loopt gewoon door onder 0 (−5, −10, …)
        const yy = mid - (m - h) * pxPerM;
        ctx.fillRect(R ? edge - altW * 0.25 : edge, yy - 1, altW * 0.25, 2);
        ctx.fillRect(R ? edge - altW * 0.12 : edge, yy - pxPerM * step / 2 - 0.5, altW * 0.12, 1);
        ctx.fillText(String(m), R ? ax + 6 : ax + altW - 6, yy);
      }
      ctx.restore();
      // aanwijzer
      ctx.fillStyle = th.needle;
      ctx.beginPath(); ctx.moveTo(edge - 10 * dir, mid - 8); ctx.lineTo(edge + 6 * dir, mid); ctx.lineTo(edge - 10 * dir, mid + 8); ctx.fill();
    }

    // Hoogtemeter als teller met rollende cijfers (zoals een kilometerteller), met een pijltje: stijgen of dalen.
    altOdo(ax, ay, altW, ah, h, f, th) {
      const ctx = this.ctx;
      ctx.fillStyle = th.rim; ctx.beginPath(); ctx.roundRect(ax - 4, ay - 4, altW + 8, ah + 8, 10); ctx.fill();
      ctx.fillStyle = th.face; ctx.beginPath(); ctx.roundRect(ax, ay, altW, ah, 7); ctx.fill();
      ctx.fillStyle = th.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `bold ${Math.round(ah * 0.09)}px system-ui, sans-serif`;
      ctx.fillText(KH.t('HOOGTE'), ax + altW / 2, ay + ah * 0.12);
      // rollende cijfers
      const n = 4, dw = (altW - 10) / n, dh = ah * 0.26, dx = ax + 5, dy = ay + ah * 0.5 - dh / 2;
      const v = Math.min(9999, Math.abs(h));
      ctx.font = `bold ${Math.round(Math.min(dh * 0.62, dw * 1.15))}px ui-monospace, Consolas, monospace`;
      for (let i = 0; i < n; i++) {
        const place = Math.pow(10, n - 1 - i);
        // het laatste cijfer rolt mee; de andere rollen pas door als alles erachter bijna op 9 staat
        let d = (v / place) % 10;
        if (i < n - 1) { const rest = (v % place) / place; d = Math.floor(d) + (rest > 0.9 ? (rest - 0.9) * 10 : 0); }
        const bx = dx + i * dw;
        ctx.fillStyle = th.ink; ctx.globalAlpha = 0.12; ctx.fillRect(bx + 1, dy, dw - 2, dh); ctx.globalAlpha = 1;
        ctx.save(); ctx.beginPath(); ctx.rect(bx + 1, dy, dw - 2, dh); ctx.clip();
        ctx.fillStyle = th.ink;
        if (th.glow) { ctx.shadowColor = th.ink; ctx.shadowBlur = 6; }
        const base = Math.floor(d), frac = d - base;
        for (let k = -1; k <= 1; k++) ctx.fillText(String((base + k + 10) % 10), bx + dw / 2, dy + dh / 2 + (frac - k) * dh * 0.95);
        ctx.restore();
      }
      ctx.strokeStyle = th.ink; ctx.lineWidth = 1.5; ctx.strokeRect(dx, dy, dw * n, dh);
      ctx.font = `bold ${Math.round(ah * 0.1)}px system-ui, sans-serif`;
      ctx.fillStyle = h < 0 ? '#3a8ad0' : th.ink;
      ctx.fillText(h < 0 ? KH.t('m diep') : KH.t('meter'), ax + altW / 2, dy + dh + ah * 0.1);
      // pijltje: stijgen (omhoog) of dalen (omlaag), groter als het harder gaat
      const vy = clamp(f.vy / 15, -1, 1), cx = ax + altW / 2, cy = ay + ah * 0.86, s = 4 + Math.abs(vy) * 7;
      ctx.fillStyle = vy > 0.05 ? th.ink : vy < -0.05 ? th.needle : th.ink;
      ctx.globalAlpha = Math.abs(vy) > 0.05 ? 1 : 0.3;
      ctx.beginPath();
      if (vy >= 0) { ctx.moveTo(cx, cy - s); ctx.lineTo(cx + s, cy + s * 0.6); ctx.lineTo(cx - s, cy + s * 0.6); }
      else { ctx.moveTo(cx, cy + s); ctx.lineTo(cx + s, cy - s * 0.6); ctx.lineTo(cx - s, cy - s * 0.6); }
      ctx.fill(); ctx.globalAlpha = 1;
    }

    // Hoogtemeter als thermometer: bovenaan groot hoeveel meter, daaronder een buis die volloopt tot de maan.
    altColumn(ax, ay, altW, ah, h, f, th) {
      const ctx = this.ctx;
      ctx.fillStyle = th.rim; ctx.beginPath(); ctx.roundRect(ax - 4, ay - 4, altW + 8, ah + 8, 10); ctx.fill();
      ctx.fillStyle = th.face; ctx.beginPath(); ctx.roundRect(ax, ay, altW, ah, 7); ctx.fill();
      // getal bovenaan
      const under = h < 0, fill = under ? '#3a8ad0' : th.needle;
      ctx.fillStyle = under ? fill : th.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (th.glow) { ctx.shadowColor = th.ink; ctx.shadowBlur = 6; }
      let fs = ah * 0.16;
      const label = Math.round(h) + ' m';
      ctx.font = `bold ${fs}px system-ui, sans-serif`;
      while (fs > 8 && ctx.measureText(label).width > altW - 8) { fs -= 1; ctx.font = `bold ${fs}px system-ui, sans-serif`; }
      ctx.fillText(label, ax + altW / 2, ay + ah * 0.11);
      ctx.shadowBlur = 0;
      ctx.fillStyle = th.ink; ctx.globalAlpha = 0.3; ctx.fillRect(ax + 6, ay + ah * 0.21, altW - 12, 1.5); ctx.globalAlpha = 1;
      // buis en bol
      const tw = altW * 0.2, tx = ax + altW * 0.18, top = ay + ah * 0.28, bulbR = tw * 0.8, bulbY = ay + ah - bulbR - 5, bot = bulbY - bulbR * 0.6;
      const TOPM = KH.config.moonHeight || 5000;
      const toY = (m) => bot - (bot - top) * Math.log(1 + Math.max(0, m) / 5) / Math.log(1 + TOPM / 5);
      ctx.fillStyle = th.ink; ctx.globalAlpha = 0.15;
      ctx.beginPath(); ctx.roundRect(tx, top - 2, tw, bot - top + 4, tw / 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = fill;
      if (th.glow) { ctx.shadowColor = fill; ctx.shadowBlur = 8; }
      const ly = toY(h);
      ctx.beginPath(); ctx.roundRect(tx + tw * 0.2, ly, tw * 0.6, bot - ly + 4, tw * 0.3); ctx.fill();
      ctx.beginPath(); ctx.arc(tx + tw / 2, bulbY, bulbR, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      // streepjes op het glas van de buis (over de vulling heen)
      ctx.fillStyle = th.ink; ctx.globalAlpha = 0.45;
      for (const m of [0, 50, 500, 5000]) ctx.fillRect(tx + 1, toY(m) - 1, tw - 2, 2);
      for (const m of [10, 20, 100, 200, 1000, 2000]) ctx.fillRect(tx + tw * 0.45, toY(m) - 0.5, tw * 0.55 - 1, 1);
      ctx.globalAlpha = 1;
      // schaal: een paar duidelijke getallen
      ctx.fillStyle = th.ink; ctx.textAlign = 'left';
      ctx.font = `bold ${Math.round(ah * 0.1)}px system-ui, sans-serif`;
      for (const m of [0, 50, 500, 5000]) {
        const yy = toY(m);
        ctx.fillRect(tx + tw + 2, yy - 1, 7, 2);
        ctx.fillText(m >= 1000 ? m / 1000 + 'k' : String(m), tx + tw + 12, yy);
      }
      for (const m of [10, 20, 100, 200, 1000, 2000]) ctx.fillRect(tx + tw + 2, toY(m) - 0.5, 4, 1);
      // pijltje bij de buis waar je nu bent
      ctx.fillStyle = fill;
      ctx.beginPath(); ctx.moveTo(tx - 1, ly); ctx.lineTo(tx - 8, ly - 5); ctx.lineTo(tx - 8, ly + 5); ctx.fill();
    }

    // Brandstoftank: een rode metalen tank met dop en een kijkglas waarin je de brandstof ziet staan.
    // Knallers hebben vier losse vakjes in het glas. Onderaan staat hoeveel er nog over is.
    drawFuelGauge(f, x, y, w, h, textY, labelColor) {
      const ctx = this.ctx;
      // kleuren passen bij je raket (gauge-themes.js)
      if (this.tankThemeOf !== f.rocket) { this.tankThemeOf = f.rocket; this.tankTheme = KH.tankTheme(f.rocket); }
      const tk = this.tankTheme, now = performance.now();
      const capH = 10, top = y + capH, bodyH = h - capH, rad = tk.round ? w * 0.6 : w * 0.32;
      // dop en vulhals
      ctx.fillStyle = tk.cap;
      ctx.beginPath(); ctx.roundRect(x + w * 0.3, y - 2, w * 0.4, capH + 4, 3); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x + w * 0.3, y + 1, w * 0.4, 2);
      // tank: metaal met glans
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, tk.body[0]); g.addColorStop(0.25, tk.body[1]); g.addColorStop(0.45, tk.body[2]); g.addColorStop(1, tk.body[3]);
      ctx.fillStyle = g; ctx.strokeStyle = tk.line; ctx.lineWidth = 3;
      if (tk.glow) { ctx.shadowColor = tk.liquid || tk.cells; ctx.shadowBlur = 8 + Math.sin(now / 300) * 4; }
      ctx.beginPath(); ctx.roundRect(x - 3, top, w + 6, bodyH, rad); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      // strepen (popcornbak)
      if (tk.stripes) {
        ctx.save(); ctx.beginPath(); ctx.roundRect(x - 3, top, w + 6, bodyH, rad); ctx.clip();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        for (let i = 0; i < 3; i++) ctx.fillRect(x - 3 + (w + 6) * (i * 2 + 0.5) / 6, top, (w + 6) / 12, bodyH);
        ctx.restore();
      }
      // ribbels boven en onder
      ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2;
      for (const yy of [top + rad * 0.7, top + bodyH - rad * 0.7]) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke(); }
      // klinknagels
      ctx.fillStyle = tk.rivet;
      for (const yy of [top + rad * 0.35, top + bodyH - rad * 0.35]) for (const xx of [x + 3, x + w - 3]) { ctx.beginPath(); ctx.arc(xx, yy, 1.6, 0, Math.PI * 2); ctx.fill(); }
      // kijkglas
      const gx = x + w * 0.24, gw = w * 0.52, gy = top + rad * 0.7 + 6, gh = bodyH - rad * 1.4 - 12;
      ctx.fillStyle = '#c9a14a'; ctx.beginPath(); ctx.roundRect(gx - 3, gy - 3, gw + 6, gh + 6, gw * 0.5); ctx.fill();
      ctx.fillStyle = '#20140c'; ctx.beginPath(); ctx.roundRect(gx, gy, gw, gh, gw * 0.45); ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.roundRect(gx, gy, gw, gh, gw * 0.45); ctx.clip();
      if (f.rocketKind === 'shots') {
        const n = f.rocket.shots, gap = 4, sh = (gh - (n - 1) * gap) / n;
        for (let i = 0; i < n; i++) {
          const yy = gy + gh - (i + 1) * sh - i * gap;
          ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(gx, yy, gw, sh);
          const full = i < f.shotsLeft ? 1 : i === f.shotsLeft && f.shotFuel > 0 ? f.shotFuel / (f.fuelMax / n) : 0;
          if (full > 0) { ctx.fillStyle = tk.cells; ctx.fillRect(gx, yy + sh * (1 - full), gw, sh * full); }
        }
      } else {
        const frac = clamp(f.fuel / f.fuelMax, 0, 1);
        const lvl = gy + gh * (1 - frac);
        ctx.fillStyle = f.boosting ? tk.boost : tk.liquid;
        ctx.fillRect(gx, lvl, gw, gh * frac);
        // golfje bovenop en belletjes als hij brandt (bruisende brandstof bruist altijd een beetje)
        if (frac > 0) {
          ctx.fillStyle = tk.top; ctx.fillRect(gx, lvl, gw, 2);
          if (tk.sparks) { // kruit: twinkelende vonkjes
            for (let k = 0; k < 4; k++) if (Math.sin(now / 90 + k * 2.3) > 0.4) { ctx.fillStyle = '#fff6c0'; ctx.fillRect(gx + gw * (0.2 + 0.2 * k), lvl + gh * frac * ((k * 0.37) % 1), 2, 2); }
          }
          if (f.boosting || tk.fizz) {
            ctx.fillStyle = 'rgba(255,255,255,0.7)';
            const t = now / (f.boosting ? 400 : 1100);
            for (let k = 0; k < 3; k++) { const by = lvl + ((t + k / 3) % 1) * gh * frac; ctx.beginPath(); ctx.arc(gx + gw * (0.3 + 0.2 * k), gy + gh - (by - lvl), 1.5, 0, Math.PI * 2); ctx.fill(); }
          }
        }
        // streepjes per kwart
        ctx.fillStyle = 'rgba(255,246,224,0.55)';
        for (let i = 1; i < 4; i++) ctx.fillRect(gx, gy + gh * i / 4 - 1, gw * 0.4, 2);
      }
      ctx.restore();
      // glans op het glas
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(gx + 2, gy + 6, 2, gh - 12);
      // status onderaan
      const state = f.rocketKind === 'toggle' ? (f.rocketOn && f.fuel > 0 ? KH.t('AAN') : KH.t('uit'))
        : f.rocketKind === 'oneshot' ? (f.rocketOn ? (f.fuel > 0 ? KH.t('brandt') : KH.t('op')) : KH.t('klaar'))
        : f.fuel <= 0 ? KH.t('op') : ''; // knallers: zie je aan de vakjes in het glas; anders zie je het aan de vulling
      ctx.font = `bold ${Math.round(Math.max(10, w * 0.28))}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = labelColor || '#fff6e0';
      ctx.fillText(state, x + w / 2, textY);
    }

    // ---------- volgend obstakel ----------
    // Het obstakel waar je op afgaat (binnen KH.obstacleNear meter).
    hudObstacle(f) {
      if (f.phase !== 'air') return null;
      for (const o of KH.obstacles) {
        if (f.isBroken(o) || o.x + o.width / 2 < f.x) continue;
        return o.x - o.width / 2 - f.x < KH.obstacleNear ? o : null;
      }
      return null;
    }
    // Levensbalk alleen na een klap die het obstakel niet meteen sloopte (of een voltreffer met de lading).
    barObstacle(f) {
      const h = f.lastHit;
      if (!h) return null;
      const ob = KH.obstacles.find((o) => o.id === h.id);
      if (f.isBroken(ob)) return h.first ? null : f.time - f.brokenAt[ob.id] < 2 ? ob : null; // meteen stuk: geen balk
      return f.crashed || f.time - h.time < 4 ? ob : null;
    }

    // Mini-plaatje van een obstakel in een rondje (middelpunt cx, cy, straal r)
    drawObstacleIcon(ob, cx, cy, r) {
      const ctx = this.ctx;
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = '#cfe9f7'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      const gy = cy + r * 0.62, h = r * 1.3, s = h / ob.height;
      const zone = KH.zoneAt(ob.x).key;
      ctx.fillStyle = zone === 'ijs' ? '#8fd0ea' : zone === 'zee' ? '#3f93c8' : zone === 'oase' ? '#dcb96c' : zone === 'geiser' ? '#4f5049' : zone === 'lava' ? '#2c2422' : '#b8963f';
      if (zone === 'lava') { ctx.fillStyle = '#e89070'; ctx.fillRect(cx - r, cy - r, r * 2, gy - cy + r); ctx.fillStyle = '#2c2422'; }
      else if (zone === 'geiser') { ctx.fillStyle = '#c9d4cc'; ctx.fillRect(cx - r, cy - r, r * 2, gy - cy + r); ctx.fillStyle = '#4f5049'; }
      ctx.fillRect(cx - r, gy, r * 2, r);
      if (ob.id === 'baobab') this.drawBaobab(cx, gy, h * 0.62, h, s, false);
      else if (ob.id === 'termiet') this.drawTermite(cx, gy, h * 0.62, h, s, false);
      else if (ob.id === 'palm') this.drawPalm(cx - h * 0.12, gy, h * 0.95, 1, true);
      else if (ob.id === 'vuurtoren') this.drawLighthouse(cx, gy, h * 0.42, h * 0.92, s, false);
      else if (ob.id === 'piratenschip') this.drawPirateShip(cx, gy, h * 1.2, h * 0.9, s, false);
      else if (ob.id === 'ijsberg') this.drawIceberg(cx, gy, h * 1.1, h * 0.85, s, false);
      else if (ob.id === 'ijspaleis') this.drawIcePalace(cx, gy, h * 0.95, h * 0.9, s, false);
      else if (ob.id === 'basalt') this.drawBasalt(cx, gy, h * 0.62, h, s, false);
      else if (ob.id === 'trol') this.drawGiantGeyser(cx, gy, h * 1.2, h * 0.95, s, false, 0.5);
      else if (ob.id === 'vulkaan') this.drawLavaVolcano(cx, gy, h * 1.4, h * 0.8, s, false);
      else {
        // rotsmuur: gestapelde blokken
        const w = h * 1.05, rows = 4, rh = h / rows;
        for (let i = 0; i < rows; i++) {
          for (let c = 0; c < 3; c++) {
            const bw = w / 3, bx = cx - w / 2 + c * bw + (i % 2 ? bw * 0.25 : 0) - bw * 0.12;
            ctx.fillStyle = (i + c) % 2 ? '#8e8a83' : '#a29d94';
            ctx.beginPath(); ctx.roundRect(bx + 1, gy - (i + 1) * rh + 1, bw - 2, rh - 2, rh * 0.25); ctx.fill();
          }
        }
      }
      ctx.restore();
      ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    }

    // Rondje met het volgende obstakel erin. Het schuift langs de rand van het scherm, aan de kant waar het
    // obstakel is, en de punt wijst er altijd naartoe. Staat het obstakel zelf in beeld, dan verdwijnt het rondje.
    drawObstaclePointer(f, ob) {
      const ctx = this.ctx;
      const front = ob.x - ob.width / 2;
      const dist = Math.max(0, front - f.x);
      // dichtstbijzijnde punt van het obstakel, op het scherm
      const tx = this.sx(Math.max(front, Math.min(f.x, ob.x + ob.width / 2))), ty = this.sy(clamp(f.y, 0, ob.height));
      const lx = this.sx(f.x), ly = this.sy(f.y);
      const r = clamp(Math.min(this.W, this.H) * 0.06, 32, 46), tip = r * 1.55;
      // het rondje blijft binnen de schermrand (met wat ruimte voor de punt)
      const m = tip + 10;
      const x0 = m, x1 = this.W - m, y0 = m, y1 = this.H - m;
      const inView = tx > 0 && tx < this.W && ty > 0 && ty < this.H;
      const fade = clamp((KH.obstacleNear - dist) / 60, 0, 1) * (inView ? 0 : 1);
      this.pointerA = lerp(this.pointerA ?? 0, fade, 0.15); // zacht in- en uitfaden
      if (this.pointerA < 0.02) return;
      // van Leeuwtje naar het obstakel: waar raakt die lijn de rand van het vak?
      const dx = tx - lx, dy = ty - ly;
      let k = Infinity;
      if (dx > 0) k = Math.min(k, (x1 - lx) / dx); else if (dx < 0) k = Math.min(k, (x0 - lx) / dx);
      if (dy > 0) k = Math.min(k, (y1 - ly) / dy); else if (dy < 0) k = Math.min(k, (y0 - ly) / dy);
      // Boven of in het obstakel zelf (bv. vlak voor de klap) wijst de lijn nergens heen (dx = dy = 0, k = ∞):
      // dan geen rondje. Anders worden cx/cy NaN, en daar slaat de gloed van de Lavavulkaan op vast (het spel liep vast).
      if (!Number.isFinite(k)) return;
      let cx = clamp(lx + dx * k, x0, x1), cy = clamp(ly + dy * k, y0, y1);
      if (!Number.isFinite(cx) || !Number.isFinite(cy)) return;
      // niet over het meterpaneel (rechtsonder) of de levensbalk (linksonder): dan schuift hij langs de rand omhoog
      const gl = this.gaugeLayout(f);
      if (cx > this.W - gl.panelW - 14 - r && cy > this.H - gl.panelH - 14 - r - 26) cy = this.H - gl.panelH - 14 - r - 26;
      if (this.barObstacle(f) && cx < 500 + r && cy > this.H - 92 - r - 26) cy = this.H - 92 - r - 26;
      const ang = Math.atan2(ty - cy, tx - cx);
      ctx.globalAlpha = this.pointerA;
      // punt
      const side = 0.42;
      ctx.fillStyle = '#d7362b'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * tip, cy + Math.sin(ang) * tip);
      ctx.lineTo(cx + Math.cos(ang + side) * r * 0.92, cy + Math.sin(ang + side) * r * 0.92);
      ctx.lineTo(cx + Math.cos(ang - side) * r * 0.92, cy + Math.sin(ang - side) * r * 0.92);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff6e0';
      ctx.beginPath(); ctx.arc(cx, cy, r + 3, 0, Math.PI * 2); ctx.fill();
      this.drawObstacleIcon(ob, cx, cy, r);
      // afstand: aan de kant waar de punt niet zit
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const text = `${Math.floor(dist)} m`;
      const below = Math.sin(ang) < 0.3;
      const ty2 = below ? cy + r + 14 : cy - r - 14;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.strokeText(text, cx, ty2);
      ctx.fillStyle = '#fff6d0'; ctx.fillText(text, cx, ty2);
      // Spiekbril: hoe vaak je dit obstakel al gesloopt hebt
      if (KH.hasBonus(f.save, 'info')) {
        const n = this.timesBroken(f, ob);
        const t2 = n ? KH.t('al {n}× gesloopt!', { n }) : KH.t('nog nooit gesloopt');
        const ty3 = below ? ty2 + 17 : ty2 - 17;
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.strokeText(t2, cx, ty3);
        ctx.fillStyle = n ? '#ffd35a' : '#e8dcc0'; ctx.fillText(t2, cx, ty3);
      }
      ctx.textBaseline = 'alphabetic';
      ctx.globalAlpha = 1;
    }

    // Net behaalde medaille: kaartje rechtsboven dat binnenschuift, even blijft staan en weer wegschuift.
    // Meerdere tegelijk komen onder elkaar.
    drawMedalToasts(f, top) {
      const ctx = this.ctx;
      const STAY = 4;
      const FACE = { brons: ['#f0b27a', '#b8743a', '#8a5220'], zilver: ['#ffffff', '#c2c8cf', '#8d949c'], goud: ['#fff1a6', '#f2c53d', '#b8860b'], platina: ['#ffffff', '#bfe8f2', '#7a93b8'] };
      let y = top;
      for (const t of f.medalToasts) {
        const age = f.time - t.time;
        if (age > STAY + 0.5) continue;
        const inT = clamp(age / 0.35, 0, 1), outT = clamp((age - STAY) / 0.5, 0, 1);
        const ease = (u) => 1 - Math.pow(1 - u, 3);
        const w = 270, h = 64, pad = 16;
        const x = this.W - pad - w + (1 - ease(inT)) * (w + pad + 10) + ease(outT) * (w + pad + 10);
        ctx.save();
        ctx.globalAlpha = 1 - outT;
        ctx.fillStyle = 'rgba(30,20,10,0.82)';
        ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
        ctx.strokeStyle = FACE[t.medal.tier][1]; ctx.lineWidth = 2.5; ctx.stroke();
        // medaille: rond schijfje met het plaatje erin (glimt even op bij binnenkomst)
        const cx = x + 34, cy = y + h / 2, r = 22;
        const [c1, c2, c3] = FACE[t.medal.tier];
        const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.4, 1, cx, cy, r);
        g.addColorStop(0, c1); g.addColorStop(0.65, c2); g.addColorStop(1, c3);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(cx, cy, r * (1 + 0.15 * Math.sin(clamp(age / 0.6, 0, 1) * Math.PI)), 0, Math.PI * 2); ctx.fill();
        ctx.font = '22px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(t.medal.icon, cx, cy + 1);
        // tekst
        ctx.textAlign = 'left';
        ctx.font = 'bold 12px system-ui, sans-serif'; ctx.fillStyle = c2;
        ctx.fillText(KH.t('MEDAILLE · {soort}', { soort: KH.medalTiers[t.medal.tier].label.toUpperCase() }), x + 66, y + 20);
        ctx.font = 'bold 17px system-ui, sans-serif'; ctx.fillStyle = '#fff6e0';
        ctx.fillText(t.medal.name, x + 66, y + 42, w - 76);
        ctx.restore();
        y += (h + 8) * (1 - ease(outT));
      }
      ctx.textBaseline = 'alphabetic';
    }

    // Grote levensbalk van het obstakel linksonder (zoals in Learn to Fly)
    drawObstacleBar(f, ob) {
      const ctx = this.ctx;
      const broken = f.isBroken(ob);
      const hp = broken ? 0 : f.obstacleHp(ob);
      const frac = hp / ob.hp;
      const pad = 14;
      const maxW = this.W - this.gaugeWidth(f) - pad * 3;
      const panelW = Math.min(470, maxW), panelH = 78;
      if (panelW < 200) return;
      const px = pad, py = this.H - panelH - pad;
      ctx.globalAlpha = broken ? clamp(2 - (f.time - f.brokenAt[ob.id]), 0, 1) : f.crashed ? 1 : clamp(4 - (f.time - f.lastHit.time), 0, 1);
      ctx.fillStyle = '#6b4424';
      ctx.beginPath(); ctx.roundRect(px, py, panelW, panelH, 16); ctx.fill();
      ctx.strokeStyle = '#4a2c14'; ctx.lineWidth = 4; ctx.stroke();
      const r = panelH / 2 - 10;
      this.drawObstacleIcon(ob, px + 12 + r, py + panelH / 2, r);
      const bx = px + 24 + r * 2, bw = panelW - (bx - px) - 14;
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#fff6e0';
      ctx.fillText(ob.name, bx, py + 26);
      // Spiekbril: gesloopt-teller achter de naam
      if (KH.hasBonus(f.save, 'info')) {
        const n = this.timesBroken(f, ob);
        const nameW = ctx.measureText(ob.name).width;
        ctx.font = 'bold 13px system-ui, sans-serif'; ctx.fillStyle = '#ffd35a';
        ctx.fillText(n ? KH.t('· al {n}× gesloopt', { n }) : KH.t('· nog nooit gesloopt'), bx + nameW + 8, py + 26);
        ctx.font = 'bold 17px system-ui, sans-serif';
      }
      ctx.textAlign = 'right'; ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillStyle = broken ? '#7cc443' : '#ffe6b0';
      // levenspunten alleen met de Spiekbril (Zwarte Markt)
      const txt = broken ? KH.t('Gesloopt! +{n}', { n: ob.bonus }) : KH.hasBonus(f.save, 'info') ? `${Math.ceil(hp)} / ${ob.hp}` : '';
      if (txt) ctx.fillText(txt, bx + bw, py + 26);
      // balk
      const by = py + 36, bh = 26;
      ctx.fillStyle = '#c9a14a'; ctx.beginPath(); ctx.roundRect(bx - 3, by - 3, bw + 6, bh + 6, 9); ctx.fill();
      ctx.fillStyle = '#5a2a1a'; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 6); ctx.fill();
      if (frac > 0) {
        ctx.fillStyle = frac > 0.5 ? '#7cc443' : frac > 0.25 ? '#f5c03b' : '#e0482f';
        ctx.beginPath(); ctx.roundRect(bx, by, Math.max(8, bw * frac), bh, 6); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(bx + 4, by + 4, Math.max(0, bw * frac - 8), bh * 0.25);
      }
      ctx.globalAlpha = 1;
    }

    // ---------- HUD ----------
    // hoe vaak dit obstakel al gesloopt is (vóór deze vlucht, plus nu als hij net stuk ging)
    timesBroken(f, ob) {
      const n = (f.save.timesBroken && f.save.timesBroken[ob.id]) || 0;
      return n + (f.brokenAt && f.brokenAt[ob.id] != null ? 1 : 0);
    }

    drawHud(f) {
      const ctx = this.ctx;
      const pad = 16;
      // Alleen de lading; brandstof zit bij de meters rechtsonder, afstand en muntjes zie je pas op de uitslag.
      let hudY = pad;
      // één regeltje per lading: je gewone lading, en wat er in de extra vakjes van de Zwarte Markt zit
      const rows = [];
      const pl = f.payload;
      // op = duidelijk 'op' (niet '0× (bij botsing)': dan leek het of je je springladingen nog had)
      const label = (it, left) => `${KH.sectionOf('payload', it).icon} ${it.name}: ${it.kind === 'charm' ? KH.t('werkt vanzelf') : left === 0 ? KH.t('op') : `${left}× ${it.kind === 'boom' ? KH.t('(bij botsing)') : '(Shift)'}`}`;
      if (pl.kind === 'drop' || pl.kind === 'trick' || pl.kind === 'boom') rows.push({ text: label(pl, f.payloadLeft), on: f.payloadLeft > 0 });
      if (f.extraCharm) rows.push({ text: label(f.extraCharm), on: true });
      if (f.extraBoom) rows.push({ text: label(f.extraBoom, f.extraBoomLeft), on: f.extraBoomLeft > 0 });
      // sterren: zodra je hoog genoeg bent (of er al hebt), zie je hoeveel je deze vlucht gevangen hebt
      if (f.stats.stars > 0 || f.height > KH.config.stars.minH - 60) rows.push({ text: KH.t('⭐ {n} sterren', { n: f.stats.stars }), on: true, star: true });
      ctx.font = 'bold 14px system-ui, sans-serif';
      const w = Math.max(230, ...rows.map((r) => ctx.measureText(r.text).width + 30));
      for (const r of rows) {
        ctx.fillStyle = r.star ? 'rgba(30,40,90,0.6)' : 'rgba(40,25,10,0.55)';
        ctx.beginPath(); ctx.roundRect(pad, hudY, w, 30, 12); ctx.fill();
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillStyle = r.star ? '#fff3a8' : r.on ? '#fff' : '#aaa';
        ctx.fillText(r.text, pad + 12, hudY + 15);
        ctx.textBaseline = 'alphabetic';
        hudY += 36;
      }
      // Rechtsboven staan de knoppen voor dag en nacht, geluid en muziek (42 px breed en hoog, 10 px van de rand en
      // 8 px ertussen): de recordmelding staat links ernaast, op dezelfde hoogte; nieuwe medailles komen onder de knoppen.
      const btnLeft = this.W - 10 - 3 * 42 - 2 * 8;

      // Spiekbril: hoe ver nog tot je afstandsrecord
      const rec = f.save.records.distance;
      if (KH.hasBonus(f.save, 'info') && rec > 0 && f.stats.maxX > 0) {
        const left = Math.ceil(rec - f.stats.maxX);
        const t = left > 0 ? KH.t('🏆 nog {n} m tot je record', { n: left }) : KH.t('🏆 Nieuw record! +{n} m', { n: Math.floor(-left) });
        ctx.font = 'bold 14px system-ui, sans-serif';
        const w = ctx.measureText(t).width + 26;
        ctx.fillStyle = left > 0 ? 'rgba(40,25,10,0.55)' : 'rgba(150,100,0,0.75)';
        const rx = btnLeft - 10 - w, ry = 10 + 21 - 15; // midden op de hoogte van de knoppen
        ctx.beginPath(); ctx.roundRect(rx, ry, w, 30, 12); ctx.fill();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = left > 0 ? '#fff' : '#fff3c0';
        ctx.fillText(t, rx + w / 2, ry + 15);
        ctx.textBaseline = 'alphabetic';
      }

      // Volgend obstakel: wijzer bovenin en levensbalk linksonder
      const next = this.hudObstacle(f);
      if (next) this.drawObstaclePointer(f, next);
      else this.pointerA = 0;
      const hit = this.barObstacle(f);
      if (hit) this.drawObstacleBar(f, hit);

      this.drawMedalToasts(f, 56);

      // versienummer: klein rechtsonder (net als op het titelscherm en in de werkplaats), links naast de meters
      ctx.save();
      ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
      ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 2; ctx.shadowOffsetY = 1;
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillText('v' + KH.version, this.W - this.gaugeLayout(f).panelW - 14 - 8, this.H - 16);
      ctx.restore();

      // Berichten
      ctx.textAlign = 'center';
      f.messages.forEach((m, i) => {
        ctx.globalAlpha = clamp(m.life, 0, 1);
        let size = m.big ? 30 : 22;
        ctx.font = `bold ${size}px system-ui, sans-serif`;
        const w = ctx.measureText(m.text).width;
        if (w > this.W - 30) { size = Math.floor(size * (this.W - 30) / w); ctx.font = `bold ${size}px system-ui, sans-serif`; }
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(60,30,0,0.7)';
        const y = this.H * 0.3 + i * 40;
        ctx.strokeText(m.text, this.W / 2, y);
        ctx.fillStyle = '#fff6d0';
        ctx.fillText(m.text, this.W / 2, y);
      });
      ctx.globalAlpha = 1;

      // Uitleg in de eerste seconden
      if (f.time < 6) {
        ctx.globalAlpha = clamp(6 - f.time, 0, 1);
        ctx.font = '16px system-ui, sans-serif';
        ctx.fillStyle = '#fff';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.4)';
        const vinger = document.body.classList.contains('touch'); // telefoon: de knoppen op het scherm (js/touch.js)
        let tip = vinger ? KH.t('⟲ ⟳ kantelen') : KH.t('← → kantelen');
        if (f.rocket.thrust > 0) tip += vinger ? KH.t('   ·   🚀 raket') : KH.t('   ·   spatie = raket');
        else if (KH.config.puffs.count > 0) tip += vinger ? KH.t('   ·   🚀 pufje') : KH.t('   ·   spatie = pufje'); // zonder raket: luchtpufjes (stepPuff in flight.js)
        if (f.payload.kind === 'drop' || f.payload.kind === 'trick') tip += vinger ? KH.t('   ·   📦 lading') : KH.t('   ·   Shift = lading');
        ctx.strokeText(tip, this.W / 2, this.H - 30);
        ctx.fillText(tip, this.W / 2, this.H - 30);
        ctx.globalAlpha = 1;
      }
    }
  }

  KH.Renderer = Renderer;
  // Los plaatje van een obstakel (voor het vliegplan): een canvasje van size × size pixels.
  KH.obstacleIcon = (ob, size) => {
    const c = document.createElement('canvas');
    const dpr = window.devicePixelRatio || 1;
    c.width = c.height = Math.round(size * dpr);
    c.style.width = c.style.height = size + 'px';
    c.className = 'ob-icon';
    const r = Object.create(Renderer.prototype);
    r.ctx = c.getContext('2d'); r.ctx.scale(dpr, dpr);
    r.cam = { x: 0, y: 0, s: C.basePxPerMeter };
    r.drawObstacleIcon(ob, size / 2, size / 2, size / 2 - 2);
    return c;
  };
})();
