// Leeuwontwerpen ronde 2: de gestrekte "superheld"-houding van Avonturier in de
// handgetekende schetsstijl. Minder kinderachtig: kleinere, vastberaden ogen,
// langere snuit, en elk ontwerp heeft eigen verhoudingen (lijf, hoofd, poten, manen).
// Zelfde ontwerp-eenheden als lion.js: neus naar rechts, buik rond y = 0.
(function () {
  const { rng, shape, line, hatch, ellipsePts, tuftPts } = KH.sketchKit;
  const P = KH.lionParts;

  function heroLion(ctx, o, d) {
    const t = o.t || 0;
    const S = { r: rng(d.seed * 131 + (Math.floor(t * 6) % 3)), style: d.style };
    const C = d.colors, pr = d.prop, lw = d.style.lw;
    // Ruimtepak (Apollo-stijl) zodra Leeuwtje een maanspul draagt: wit pak met laarzen en handschoenen,
    // een rugzak, een embleem en altijd de glazen helm op. Kop, manen en staart blijven gewoon Leeuwtje.
    // Kledingkast (js/wardrobe.js, KH.wardrobe in config.js): o.outfit = { hat, neck, suit }. Het ruimtepak daaruit
    // is hetzelfde pak als bij de maanspullen; de andere pakjes kleuren lijf en poten en krijgen een patroon.
    const out = o.outfit || {};
    const wear = out.suit && !out.suit.space && out.suit.fur ? out.suit : null;
    const suit = !!o.suit || !!(out.suit && out.suit.space) || [o.sled, o.wings, o.rocket, o.payload].some((l) => l && l.moon) || (o.payloads || []).some((p) => p && p.look && p.look.moon);
    const B = suit ? { ...C, fur: '#f4f4f0', furDark: '#d6d9de', cream: '#e6e8ec' }
      : wear ? { ...C, fur: wear.fur, furDark: wear.furDark, cream: wear.cream } : C; // kleuren van lijf en poten
    const GLOVE = '#8d99a6';
    // wapperen: een golf die van de nek naar achteren loopt, harder als je hard gaat (u = 0 bij de nek … 1 aan het eind).
    // In de vlucht geeft draw.js o.wind (0 = stil … 1 = topsnelheid) en o.flap (de fase van de golf, die zelf
    // bijhoudt hoe snel hij gaat: met t × snelheid zou de golf verspringen als je snelheid verandert).
    // Zonder o.wind (spiegel, filmpjes, plaatjes): rustig, of flink met o.fast.
    const flapK = o.wind != null ? 0.2 + 1.6 * o.wind : o.fast ? 1.5 : 1;
    const flapPh = o.flap != null ? o.flap : t * (o.fast ? 17 : 12);
    const wave = (u, ph = 0) => Math.sin(flapPh - u * 5.5 + ph) * (0.6 + u * 4.2) * flapK;

    // verhoudingen
    const bx = -2, bodyL = pr.bodyL, bodyH = pr.bodyH;
    const by = -3 - bodyH;
    const hr = pr.head;
    const hx = bx + bodyL * 0.78 + pr.neck + hr * 0.45;
    const hy = by - bodyH * 0.55 - hr * 0.35 - pr.neck * 0.5;

    P.drawWings(ctx, o.wings, t, true);

    // staart: lang en golvend, met een piekerige pluim
    const wag = Math.sin(t * 5) * 3;
    const tx = bx - bodyL * 0.92, tEnd = tx - pr.tail;
    line(ctx, S, [[tx, by - 1], [tx - pr.tail * 0.35, by - 3], [tx - pr.tail * 0.7, by + 1 + wag * 0.5], [tEnd, by - 1 + wag]], lw * 1.5);
    shape(ctx, S, tuftPts(tEnd - 2, by - 1 + wag, 2.5, 5.5, 10), C.mane);

    // achterpoten, naar achteren gestrekt
    const backX = bx - bodyL * 0.72, legY = by + bodyH * 0.62;
    shape(ctx, S, ellipsePts(backX - pr.leg * 0.4, legY - 1, pr.leg, pr.legW, 0.12, 12), B.furDark);
    shape(ctx, S, ellipsePts(backX, legY + 0.6, pr.leg, pr.legW, 0.06, 12), B.fur);
    if (suit) { // laarzen
      shape(ctx, S, ellipsePts(backX - pr.leg * 1.15, legY - 1.6, pr.leg * 0.38, pr.legW * 0.95, 0.12, 10), GLOVE, { lw: lw * 0.8 });
      shape(ctx, S, ellipsePts(backX - pr.leg * 0.75, legY + 0.4, pr.leg * 0.38, pr.legW * 0.95, 0.06, 10), GLOVE, { lw: lw * 0.8 });
    }

    // sjaal of cape achter het lijf (uit de kledingkast; zonder kledingkast de rode sjaal van het ontwerp)
    const neck = out.neck || (d.scarf ? { scarf: d.scarf } : null);
    if (neck && neck.cape && !suit) drawCape(ctx, S, neck, { hx, hy, hr, bx, by, bodyL, bodyH, lw, wave, t });
    else if (neck && neck.scarf && !suit) drawScarf(ctx, S, neck, { hx, hy, hr, bx, bodyL, lw, wave, t });

    // lijf
    const body = ellipsePts(bx, by, bodyL, bodyH, -0.03, 24);
    shape(ctx, S, body, B.fur);
    if (B.cream) shape(ctx, S, ellipsePts(bx + 4, by + bodyH * 0.45, bodyL * 0.62, bodyH * 0.38, 0, 14), B.cream, { ink: null });
    hatch(ctx, S, body, by + bodyH * 0.25, { alpha: d.hatch });
    if (wear && wear.pattern && !suit) drawSuitPattern(ctx, S, wear, body, { bx, by, bodyL, bodyH, lw, t });
    if (suit) {
      // naden en een blauwe streep over het pak, een embleem met een maantje op de schouder
      line(ctx, S, [[bx - bodyL * 0.45, by - bodyH * 0.9], [bx - bodyL * 0.5, by + bodyH * 0.85]], lw * 0.5);
      ctx.save(); ctx.beginPath(); body.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
      ctx.fillStyle = '#2e4a8a'; ctx.fillRect(bx - bodyL, by + bodyH * 0.18, bodyL * 2, 1.6);
      ctx.restore();
      const px = bx + bodyL * 0.42, py = by - bodyH * 0.25;
      shape(ctx, S, ellipsePts(px, py, 3.4, 3.4, 0, 12), '#2e4a8a', { lw: lw * 0.6 });
      ctx.fillStyle = '#f4f4f0'; ctx.beginPath(); ctx.arc(px + 0.4, py, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2e4a8a'; ctx.beginPath(); ctx.arc(px + 1.3, py - 0.6, 1.8, 0, Math.PI * 2); ctx.fill();
      // rugzak met zuurstof (onder de raket)
      const pk = [[bx - bodyL * 0.75, by - bodyH * 0.55], [bx - bodyL * 0.72, by - bodyH - 5.5], [bx + bodyL * 0.05, by - bodyH - 6.5], [bx + bodyL * 0.08, by - bodyH * 0.75]];
      shape(ctx, S, pk, '#e6e8ec', { lw: lw * 0.9 });
      line(ctx, S, [[bx - bodyL * 0.55, by - bodyH - 3.5], [bx - bodyL * 0.15, by - bodyH - 4]], lw * 0.5);
      ctx.fillStyle = '#d7362b'; ctx.beginPath(); ctx.arc(bx - bodyL * 0.6, by - bodyH - 1.2, 1, 0, Math.PI * 2); ctx.fill();
    }
    // spierlijntje bij de schouder
    line(ctx, S, [[bx + bodyL * 0.35, by - bodyH * 0.3], [bx + bodyL * 0.48, by + bodyH * 0.1], [bx + bodyL * 0.45, by + bodyH * 0.5]], lw * 0.6);

    P.drawRocket(ctx, o.rocket, o.boosting, t);

    // voorpoten, vooruit gestoken
    const frontX = bx + bodyL * 0.85 + pr.leg * 0.35;
    shape(ctx, S, ellipsePts(frontX - 2, legY - 2.2, pr.leg, pr.legW, -0.1, 12), B.furDark);
    shape(ctx, S, ellipsePts(frontX + 1, legY + 0.4, pr.leg, pr.legW, -0.04, 12), B.fur);
    if (suit) { // handschoenen
      shape(ctx, S, ellipsePts(frontX - 2 + pr.leg * 0.75, legY - 2.4, pr.leg * 0.36, pr.legW * 0.95, -0.1, 10), GLOVE, { lw: lw * 0.8 });
      shape(ctx, S, ellipsePts(frontX + 1 + pr.leg * 0.75, legY + 0.3, pr.leg * 0.36, pr.legW * 0.95, -0.04, 10), GLOVE, { lw: lw * 0.8 });
    } else line(ctx, S, [[frontX + pr.leg * 0.75, legY - 0.6], [frontX + pr.leg * 0.95, legY + 0.6]], lw * 0.5);

    // slee over de voetjes heen, met de onderkant op de baan
    P.drawRidingSled(ctx, o.sled);

    // manen: piekerig, open naar het gezicht
    const mx = hx - hr * 0.25;
    const mane = tuftPts(mx, hy, pr.mane[0], pr.mane[1], pr.spikes, Math.PI * 0.3, Math.PI * 1.75);
    mane.push([mx + hr * 0.3, hy + hr * 0.4]);
    shape(ctx, S, mane, C.mane);
    hatch(ctx, S, mane, hy + 2, { alpha: d.hatch * 0.8 });

    // oren (onder een muts niet te zien)
    if (!d.cap) {
      for (const [ex, ey] of [[hx - hr * 0.5, hy - hr * 0.88], [hx + hr * 0.15, hy - hr * 0.98]]) {
        shape(ctx, S, ellipsePts(ex, ey, pr.ear, pr.ear * 1.1, 0, 10), C.fur);
        shape(ctx, S, ellipsePts(ex, ey + 0.4, pr.ear * 0.5, pr.ear * 0.6, 0, 8), C.ear, { ink: null });
      }
    }

    // kop en snuit
    const head = ellipsePts(hx, hy, hr, hr * 0.9, 0, 20);
    shape(ctx, S, head, C.fur);
    hatch(ctx, S, head, hy + hr * 0.45, { alpha: d.hatch * 0.8 });
    // kuifje manen bovenop de kop (jonge leeuw)
    if (pr.forelock) {
      shape(ctx, S, [[hx - hr * 0.7, hy - hr * 0.55], [hx - hr * 0.55, hy - hr * 1.3], [hx - hr * 0.25, hy - hr * 0.95], [hx - hr * 0.05, hy - hr * 1.4],
        [hx + hr * 0.15, hy - hr * 0.9], [hx + hr * 0.4, hy - hr * 1.15], [hx + hr * 0.35, hy - hr * 0.7], [hx - hr * 0.2, hy - hr * 0.6]], C.mane, { lw: lw * 0.8 });
    }
    const sx = hx + hr * 0.5, sy = hy + hr * 0.32;
    shape(ctx, S, ellipsePts(sx + pr.snout * 0.35, sy, pr.snout, hr * 0.42, 0.05, 14), C.cream || C.fur, { lw: lw * 0.7 });

    // ogen: klein en vastberaden, met een zware wenkbrauw
    const e1 = [hx + hr * 0.15, hy - hr * 0.2], e2 = [hx + hr * 0.68, hy - hr * 0.25];
    for (const [[ex, ey], sc] of [[e1, 1], [e2, 0.85]]) {
      const es = pr.eye * sc;
      if (o.crashed) {
        line(ctx, S, [[ex - es, ey - es], [ex + es, ey + es]], lw);
        line(ctx, S, [[ex + es, ey - es], [ex - es, ey + es]], lw);
        continue;
      }
      const open = o.fast ? 1.25 : 1;
      shape(ctx, S, ellipsePts(ex, ey, es * 1.2, es * 0.9 * open, 0, 10), '#fbf7ee', { lw: lw * 0.6 });
      ctx.fillStyle = d.style.ink || '#2b2118';
      ctx.beginPath(); ctx.arc(ex + es * 0.35, ey + es * 0.1, es * 0.55, 0, Math.PI * 2); ctx.fill();
      // schuine wenkbrauw: omlaag richting de neus (blij, o.happy: een opgetrokken boogje)
      if (o.happy) line(ctx, S, [[ex - es * 1.3, ey - es * 1.5], [ex, ey - es * 2.1], [ex + es * 1.3, ey - es * 1.7]], lw * 1.0);
      else line(ctx, S, [[ex - es * 1.5, ey - es * 1.6], [ex + es * 1.4, ey - es * 0.9]], lw * 1.1);
    }

    // neus en mond
    const nx = sx + pr.snout * 1.15, ny = sy - hr * 0.22;
    shape(ctx, S, [[nx - 2.2, ny - 1], [nx + 1.6, ny - 1], [nx - 0.2, ny + 1.8]], C.nose, { lw: lw * 0.6 });
    if (o.happy && !o.crashed) { // grote lach
      shape(ctx, S, [[nx - 0.2, ny + 2.8], [nx - pr.snout * 0.3, ny + 6.2], [nx - pr.snout * 0.75, ny + 6.6], [nx - pr.snout * 1.1, ny + 3.4]], '#6e2626', { lw: lw * 0.6 });
    } else if (o.boosting || o.crashed) {
      shape(ctx, S, [[nx - 1, ny + 3.5], [nx - pr.snout * 0.9, ny + 3], [nx - pr.snout * 0.6, ny + 6.5], [nx - 1.5, ny + 6]], '#6e2626', { lw: lw * 0.6 });
    } else {
      line(ctx, S, [[nx - 0.2, ny + 1.8], [nx - 0.6, ny + 4], [nx - pr.snout * 0.7, ny + 4.6]], lw * 0.7);
    }
    // snorharen-puntjes
    ctx.fillStyle = d.style.ink || '#2b2118';
    for (const [dx, dy] of [[-3, 2.5], [-4.6, 3.4], [-3.4, 4.4]]) { ctx.beginPath(); ctx.arc(nx + dx, ny + dy, 0.35, 0, Math.PI * 2); ctx.fill(); }

    // leren pilotenmuts met oorflap
    if (d.cap) {
      const cap = [];
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI * 1.02 + (i / 10) * Math.PI * 0.9;
        cap.push([hx + Math.cos(a) * (hr + 1.2), hy - 1 + Math.sin(a) * (hr * 0.95 + 1)]);
      }
      cap.push([hx + hr * 0.5, hy - hr * 0.55], [hx - hr * 0.2, hy - hr * 0.45], [hx - hr * 0.65, hy + hr * 0.1]);
      shape(ctx, S, cap, d.cap);
      shape(ctx, S, ellipsePts(hx - hr * 0.78, hy + hr * 0.25, 2.8, hr * 0.45, 0.2, 10), d.cap);
      line(ctx, S, [[hx - hr * 0.1, hy - hr * 1.02], [hx - hr * 0.2, hy - hr * 0.5]], lw * 0.5);
    }
    // vliegbril: normaal op het voorhoofd; o.goggles (0..1) schuift hem over de ogen (hard vliegen, tegen de wind)
    if (d.goggles && !suit) {
      const g = Math.max(0, Math.min(1, o.goggles || 0));
      const mix = (a, b) => a + (b - a) * g;
      const gy = hy - hr * (d.cap ? 0.78 : 0.62);
      // glazen: van het voorhoofd naar precies over de ogen, en iets groter
      const lenses = [[hx + hr * 0.15, gy, 2.9, e1, 1], [hx + hr * 0.7, gy, 2.9, e2, 0.85]]
        .map(([fx, fy, r, [ex, ey], sc]) => [mix(fx, ex), mix(fy, ey), mix(r, pr.eye * sc * 1.75)]);
      const [l1, l2] = lenses;
      // bandje achter om de kop, naar het eerste glas
      line(ctx, S, [[hx - hr * 0.95, mix(gy + 2.5, l1[1] + 1.5)], [hx - hr * 0.3, mix(gy + 0.5, l1[1] + 0.3)], [l1[0] - l1[2] * 0.9, l1[1]]], lw * 1.8);
      if (g > 0.5) line(ctx, S, [[l1[0] + l1[2] * 0.9, l1[1]], [l2[0] - l2[2] * 0.9, l2[1]]], lw * 1.2); // neusbruggetje
      // op de ogen wordt het glas doorzichtig, zodat je zijn ogen erachter ziet
      const [cr, cg, cb] = [1, 3, 5].map((i) => parseInt(d.goggles.slice(i, i + 2), 16));
      const fill = `rgba(${cr},${cg},${cb},${mix(1, 0.45)})`;
      for (const [gx, gyy, r] of lenses) {
        shape(ctx, S, ellipsePts(gx, gyy, r, r * 0.93, 0, 12), fill, { lw });
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(gx - r * 0.32, gyy - r * 0.32, r * 0.28, 0, Math.PI * 2); ctx.fill();
      }
    }

    // ruimtehelm: een glazen bol om de kop met een metalen kraag. o.helmet (0..1): hij zakt van boven over de kop
    if (o.helmet > 0 || suit) {
      const h = suit ? 1 : Math.max(0, Math.min(1, o.helmet));
      const drop = -(1 - h) * hr * 2.6; // nog boven de kop, en zakt er dan op
      const cx = hx + hr * 0.2, cy = hy - hr * 0.05 + drop, r = hr * 1.62;
      // kraag om de nek
      shape(ctx, S, ellipsePts(cx - r * 0.2, cy + r * 0.86, r * 0.62, r * 0.17, -0.12, 16), '#c9d1db', { lw: lw * 0.9 });
      line(ctx, S, [[cx - r * 0.7, cy + r * 0.88], [cx + r * 0.25, cy + r * 0.78]], lw * 0.5);
      // glas: lichtblauw en doorzichtig, met een witte glans
      shape(ctx, S, ellipsePts(cx, cy, r, r * 0.94, 0, 26), 'rgba(185,225,255,0.28)', { lw: lw * 1.1 });
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = lw * 1.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, Math.PI * 1.12, Math.PI * 1.42); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx - r * 0.5, cy - r * 0.18, lw * 0.9, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
      if (suit) { // opgeklapt goud zonnevizier bovenin de helm
        ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, r - lw * 0.6, r * 0.94 - lw * 0.6, 0, 0, Math.PI * 2); ctx.clip();
        const g = ctx.createLinearGradient(cx, cy - r, cx, cy - r * 0.45);
        g.addColorStop(0, 'rgba(232,180,58,0.85)'); g.addColorStop(1, 'rgba(255,224,138,0.55)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx + r * 0.1, cy - r * 0.98, r * 1.05, r * 0.55, 0.08, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        line(ctx, S, [[cx - r * 0.78, cy - r * 0.5], [cx + r * 0.2, cy - r * 0.5], [cx + r * 0.86, cy - r * 0.32]], lw * 0.6);
      }
    }

    if (neck && neck.medals && !suit) drawScarfMedal(ctx, S, { hx, hy, hr, lw, t });
    P.drawWings(ctx, o.wings, t, false);
    // hoedje uit de kledingkast, als laatste: anders verdwijnt het achter een vlieger die voor de kop hangt
    // (niet onder de ruimtehelm of in het ruimtepak)
    if (out.hat && out.hat.hat && !suit && !(o.helmet > 0.3)) drawOutfitHat(ctx, S, out.hat.hat, hx, hy, hr, lw, t);
  }

  // ---------- kledingkast (js/wardrobe.js) ----------
  const STAR = (ctx, x, y, r, color) => {
    ctx.fillStyle = color; ctx.beginPath();
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
  };
  const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const fillPoly = (ctx, pts, color) => { ctx.fillStyle = color; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };

  // Een wapperend lint vanaf (x0, y0) naar achteren: boven- en onderrand, golvend met wave(u)
  function ribbon(x0, y0, L, w0, w1, rise, ph, wave, n = 14) {
    const top = [], bot = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = x0 - u * L, y = y0 - u * rise + wave(u, ph), w = w0 + (w1 - w0) * u;
      top.push([x, y - w / 2]); bot.push([x, y + w / 2]);
    }
    return { top, bot, poly: top.concat(bot.slice().reverse()) };
  }

  // Sjaal: om de nek geknoopt, twee lange slierten die golvend naar achteren wapperen
  function drawScarf(ctx, S, it, g) {
    const nx = g.hx - g.hr * 0.6, ny = g.hy + g.hr * 0.55;
    const L = g.bodyL * 2.3 + 16;
    const color = (k, n) => (it.rainbow ? `hsl(${Math.round((k / n) * 300)},85%,58%)` : it.medals ? it.medals[Math.floor(k / 2) % it.medals.length]
      : it.stripes && k % 2 ? it.stripes : it.scarf);
    for (const [len, ph, dy, w0, rise] of [[L * 0.75, 1.4, 3, 6, 6], [L, 0, -1, 7.5, 12]]) { // achterste (kortere) sliert eerst
      const r = ribbon(nx + 2, ny + dy, len, w0, w0 * 0.8, rise, ph, (u, ph2) => g.wave(u, ph2) * 1.25);
      shape(ctx, S, r.poly, it.scarf);
      if (it.stripes || it.rainbow || it.medals) {
        const n = r.top.length - 1;
        for (let k = 0; k < n; k++) {
          if (!it.rainbow && !(k % 2)) continue; // (medaillesjaal: blauw met om en om brons, zilver, goud, platina)
          fillPoly(ctx, [r.top[k], r.top[k + 1], r.bot[k + 1], r.bot[k]], color(k, n));
        }
        shape(ctx, S, r.poly, null, { lw: g.lw * 0.9 });
      }
      // franjes aan het eind
      const e1 = r.top[r.top.length - 1], e2 = r.bot[r.bot.length - 1];
      for (let k = 0; k <= 3; k++) { const [x, y] = lerp(e1, e2, k / 3); line(ctx, S, [[x, y], [x - 2.5, y + g.wave(1, ph + k) * 0.15]], g.lw * 0.5); }
    }
    // knoop
    shape(ctx, S, ellipsePts(nx + 3, ny + 1, 4, 3.4, 0, 10), it.rainbow ? '#f5c03b' : it.scarf, { lw: g.lw * 0.8 });
  }

  // Medaillesjaal: een gouden medaille aan twee lintjes onder de kin, die zachtjes mee slingert.
  // Na de kop getekend, anders verdwijnt hij achter de manen.
  function drawScarfMedal(ctx, S, g) {
    const sw = Math.sin(g.t * 6) * 1.2, tx = g.hx - g.hr * 0.15, ty = g.hy + g.hr * 0.78;
    const mx = tx + 1 + sw, my = ty + 9;
    line(ctx, S, [[tx - 3, ty], [mx - 1.5, my - 4]], g.lw * 0.7);
    line(ctx, S, [[tx + 3, ty], [mx + 1.5, my - 4]], g.lw * 0.7);
    shape(ctx, S, ellipsePts(mx, my, 4.8, 4.8, 0, 14), '#f5c03b', { lw: g.lw * 0.8 });
    STAR(ctx, mx, my, 2.7, '#fff4b8');
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(mx - 2, my - 2, 0.9, 0, Math.PI * 2); ctx.fill();
  }

  // Cape: aan de schouders vast, waait in een brede golvende baan achter Leeuwtje aan
  function drawCape(ctx, S, it, g) {
    const nx = g.hx - g.hr * 0.55, ny = g.hy + g.hr * 0.5;
    const L = g.bodyL * 2.2 + 20, n = 16;
    const top = [], bot = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, open = Math.min(1, u / 0.35); // bij de nek bij elkaar, daarna wijd open
      const ripple = Math.sin(g.t * 15 - u * 13) * 2.2 * u; // kleine rimpels in de stof
      top.push([nx + 2 - u * L, ny - 4 - u * 6 + g.wave(u) * 1.1]);
      bot.push([nx - 2 - u * L * 1.04, ny + 4 + open * g.bodyH * 1.05 + u * 4 + g.wave(u, 0.9) * 1.3 + ripple]);
    }
    // gekartelde achterkant: de punten van de stof die het hardst wapperen
    const tail = [];
    for (let k = 1; k < 4; k++) {
      const [x, y] = lerp(bot[n], top[n], k / 4);
      tail.push([x - 3 - (k % 2 ? 4 : 0) - Math.sin(g.t * 17 + k) * 2, y]);
    }
    if (it.collar) shape(ctx, S, [[nx + 3, ny - 3], [nx + 1, ny - 15], [nx - 4, ny - 9], [nx - 8, ny - 13], [nx - 7, ny - 2]], it.cape, { lw: g.lw * 0.8 });
    const poly = top.concat(tail.slice().reverse(), bot.slice().reverse());
    shape(ctx, S, poly, it.cape);
    // plooien: een paar donkere strepen in de lengte
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = g.lw * 0.7;
    for (const k of [0.35, 0.65]) { ctx.beginPath(); for (let i = 3; i <= n - 1; i++) { const [x, y] = lerp(top[i], bot[i], k); i === 3 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
    // binnenkant: zie je onderaan, waar de cape omkrult
    if (it.lining) {
      const inner = bot.map((b, i) => lerp(b, top[i], 0.16 + 0.06 * Math.sin(g.t * 9 - i * 0.5)));
      fillPoly(ctx, bot.slice(3).concat(inner.slice(3).reverse()), it.lining);
    }
    if (it.trim) fillPoly(ctx, top.concat(top.map((p, i) => lerp(p, bot[i], 0.1)).reverse()), it.trim);
    if (it.ermine) { // witte bontrand met zwarte puntjes
      const band = top.map((p, i) => lerp(p, bot[i], 0.22));
      fillPoly(ctx, top.concat(band.slice().reverse()), '#fbf8f0');
      ctx.fillStyle = '#1d1814';
      for (let i = 1; i < n; i += 2) { const [x, y] = lerp(top[i], band[i], 0.5); ctx.beginPath(); ctx.arc(x, y, 0.8, 0, Math.PI * 2); ctx.fill(); }
    }
    if (it.dots) for (const [i, k] of [[3, 0.45], [5, 0.75], [7, 0.3], [9, 0.6], [11, 0.4], [12, 0.8]]) {
      const [x, y] = lerp(top[i], bot[i], k);
      STAR(ctx, x, y, 2.2, it.dots);
    }
    shape(ctx, S, poly, null, { lw: g.lw * 0.9 });
  }

  // Patroon op een pakje, binnen het lijf
  function drawSuitPattern(ctx, S, it, body, g) {
    const { bx, by, bodyL, bodyH, lw } = g;
    ctx.save();
    ctx.beginPath(); body.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
    const top = by - bodyH, bot = by + bodyH;
    if (it.pattern === 'zebra' || it.pattern === 'tiger') {
      const tiger = it.pattern === 'tiger';
      ctx.fillStyle = '#1d1814';
      for (let k = 0; k < 7; k++) {
        const x = bx - bodyL * 0.85 + k * bodyL * 0.3, w = tiger ? 1.6 : 2.6, end = tiger ? by + bodyH * 0.1 : bot;
        ctx.beginPath();
        ctx.moveTo(x - w, top); ctx.quadraticCurveTo(x + 3, (top + end) / 2, x - 1, end);
        ctx.lineTo(x + (tiger ? 0 : 2), end); ctx.quadraticCurveTo(x + 3 + w * 1.5, (top + end) / 2, x + w, top);
        ctx.closePath(); ctx.fill();
      }
    } else if (it.pattern === 'pyjama') {
      for (let k = 0; k < 14; k++) {
        const x = bx - bodyL + 4 + (k % 7) * bodyL * 0.3 + (k >= 7 ? 3 : 0), y = by - bodyH * 0.45 + Math.floor(k / 7) * bodyH * 0.75;
        if (k % 3 === 0) STAR(ctx, x, y, 1.8, '#ffffff');
        else { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(x, y, 0.9, 0, Math.PI * 2); ctx.fill(); }
      }
    } else if (it.pattern === 'diver') {
      ctx.fillStyle = '#2f74c0';
      ctx.fillRect(bx - bodyL, by - bodyH * 0.15, bodyL * 2, 2.4);
      ctx.fillStyle = '#f5c03b';
      ctx.fillRect(bx - bodyL, by - bodyH * 0.15 + 2.4, bodyL * 2, 0.8);
      line(ctx, S, [[bx - bodyL * 0.6, top + 2], [bx + bodyL * 0.3, top + 1.5]], lw * 0.5); // rits
    } else if (it.pattern === 'hero') {
      ctx.fillStyle = '#ffc928';
      ctx.fillRect(bx - bodyL * 0.32, top, 3.2, bodyH * 2); // riem
      ctx.fillStyle = '#d7362b';
      ctx.fillRect(bx - bodyL, top, bodyL * 0.68, bodyH * 2); // rode broek
    } else if (it.pattern === 'armor') {
      ctx.strokeStyle = 'rgba(60,66,76,0.75)'; ctx.lineWidth = lw * 0.6;
      for (let k = 1; k < 5; k++) { const x = bx - bodyL + k * bodyL * 0.42; ctx.beginPath(); ctx.moveTo(x, top); ctx.quadraticCurveTo(x + 3, by, x, bot); ctx.stroke(); }
      ctx.fillStyle = '#5a626e';
      for (let k = 1; k < 5; k++) for (const yy of [by - bodyH * 0.55, by + bodyH * 0.35]) { ctx.beginPath(); ctx.arc(bx - bodyL + k * bodyL * 0.42 + 1.6, yy, 0.8, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.ellipse(bx - 2, by - bodyH * 0.55, bodyL * 0.6, 1.6, -0.05, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    if (it.pattern === 'hero') { // embleem op de borst: geel rondje met een rode ster
      const ex = bx + bodyL * 0.5, ey = by - bodyH * 0.15;
      shape(ctx, S, ellipsePts(ex, ey, 4.2, 4.2, 0, 12), '#ffc928', { lw: lw * 0.6 });
      STAR(ctx, ex, ey + 0.3, 3, '#d7362b');
    }
  }

  // Hoedjes, bovenop de kop (een beetje groter dan de kop vraagt: klein en hoog in de lucht zie je ze anders nauwelijks)
  function drawOutfitHat(ctx, S, hat, hx, hy, hr, lw, t) {
    const top = hy - hr * 0.95; // bovenkant van de kop
    ctx.save(); ctx.translate(hx, top + 3); ctx.scale(1.35, 1.35); ctx.translate(-hx, -(top + 3));
    if (hat === 'party') {
      const bx = hx - hr * 0.1, w = hr * 0.55;
      const pts = [[bx - w, top + 2.5], [bx - 3, top - hr * 1.35], [bx + w, top + 1]];
      shape(ctx, S, pts, '#3fa7e0');
      ctx.save(); ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
      ctx.fillStyle = '#ffd23f';
      for (let k = 0; k < 4; k++) { const yy = top - hr * 0.25 - k * hr * 0.3; ctx.beginPath(); ctx.moveTo(bx - w, yy + 2.5); ctx.lineTo(bx + w, yy - 1.5); ctx.lineTo(bx + w, yy + 0.5); ctx.lineTo(bx - w, yy + 4.5); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      shape(ctx, S, [[bx - 3 - 2.4, top - hr * 1.35], [bx - 3, top - hr * 1.35 - 2.6], [bx - 3 + 2.4, top - hr * 1.35], [bx - 3, top - hr * 1.35 + 2.6]], '#ff5a8a', { lw: lw * 0.7 });
    } else if (hat === 'crown') {
      const bx = hx - hr * 0.05, w = hr * 0.62, h = hr * 0.75, y0 = top + 3;
      shape(ctx, S, [[bx - w, y0], [bx - w - 1, y0 - h], [bx - w * 0.5, y0 - h * 0.55], [bx, y0 - h * 1.15], [bx + w * 0.5, y0 - h * 0.55], [bx + w + 1, y0 - h], [bx + w, y0]], '#ffc928');
      ctx.fillStyle = '#d7362b'; ctx.beginPath(); ctx.arc(bx, y0 - h * 0.3, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.arc(bx - w * 0.55, y0 - h * 0.25, 0.9, 0, Math.PI * 2); ctx.fill();
    } else if (hat === 'pirate') {
      const bx = hx - hr * 0.1, w = hr * 1.05, y0 = top + 4;
      shape(ctx, S, [[bx - w, y0], [bx - w * 0.75, y0 - hr * 0.55], [bx - w * 0.2, y0 - hr * 0.95], [bx + w * 0.35, y0 - hr * 0.85], [bx + w * 0.85, y0 - hr * 0.4], [bx + w, y0 + 0.5], [bx, y0 - 2]], '#1d1d22');
      ctx.fillStyle = '#f4efe2'; ctx.beginPath(); ctx.arc(bx, y0 - hr * 0.5, 2.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1d1d22'; ctx.beginPath(); ctx.arc(bx - 0.8, y0 - hr * 0.52, 0.5, 0, Math.PI * 2); ctx.arc(bx + 0.8, y0 - hr * 0.52, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffc928'; ctx.lineWidth = lw * 0.6;
      ctx.beginPath(); ctx.moveTo(bx - w * 0.95, y0 - 0.5); ctx.quadraticCurveTo(bx, y0 - 3, bx + w * 0.95, y0); ctx.stroke();
    } else if (hat === 'cap') {
      const y0 = top + 3.5;
      shape(ctx, S, [[hx + hr * 0.55, y0 + 1], [hx + hr * 1.25, y0 + 2], [hx + hr * 1.2, y0 + 3.6], [hx + hr * 0.5, y0 + 3]], '#a8221a', { lw: lw * 0.8 }); // klep
      shape(ctx, S, ellipsePts(hx - hr * 0.05, y0, hr * 0.68, hr * 0.62, 0, 16).filter(([, y]) => y <= y0 + 0.5).concat([[hx + hr * 0.6, y0 + 1.5], [hx - hr * 0.7, y0 + 1.5]]), '#d7362b');
      ctx.fillStyle = '#a8221a'; ctx.beginPath(); ctx.arc(hx - hr * 0.05, y0 - hr * 0.6, 1.2, 0, Math.PI * 2); ctx.fill();
    } else if (hat === 'flowers') {
      const cols = ['#ff7fb0', '#ffd23f', '#fbf7ee', '#ff9a3c', '#c58aff', '#ff7fb0'];
      for (let k = 0; k < 6; k++) {
        const a = Math.PI * (1.12 + k * 0.15), fx = hx + Math.cos(a) * hr * 0.9, fy = hy - 1 + Math.sin(a) * hr * 0.92;
        ctx.fillStyle = '#4f8a2a'; ctx.beginPath(); ctx.ellipse(fx + 2, fy + 1.5, 2, 1, 0.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = cols[k];
        for (let q = 0; q < 5; q++) { const b = (q / 5) * Math.PI * 2 + k; ctx.beginPath(); ctx.arc(fx + Math.cos(b) * 1.7, fy + Math.sin(b) * 1.7, 1.4, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = k % 2 ? '#ffd23f' : '#e0482f'; ctx.beginPath(); ctx.arc(fx, fy, 0.9, 0, Math.PI * 2); ctx.fill();
      }
    } else if (hat === 'cowboy') {
      const y0 = top + 2.5;
      shape(ctx, S, [[hx - hr * 0.55, y0], [hx - hr * 0.6, y0 - hr * 0.75], [hx - hr * 0.2, y0 - hr * 0.62], [hx + hr * 0.05, y0 - hr * 0.5], [hx + hr * 0.3, y0 - hr * 0.62], [hx + hr * 0.55, y0 - hr * 0.78], [hx + hr * 0.55, y0]], '#9a6a35');
      ctx.fillStyle = '#4a2c14'; ctx.fillRect(hx - hr * 0.56, y0 - 3, hr * 1.12, 2.2);
      shape(ctx, S, [[hx - hr * 1.3, y0 - 2.5], [hx - hr * 0.6, y0 + 0.8], [hx + hr * 0.6, y0 + 0.8], [hx + hr * 1.3, y0 - 2], [hx + hr * 0.9, y0 + 2.6], [hx - hr * 0.9, y0 + 2.8]], '#9a6a35', { lw: lw * 0.9 });
    } else if (hat === 'tophat') {
      const y0 = top + 2.5, w = hr * 0.5;
      shape(ctx, S, [[hx - w, y0], [hx - w - 0.8, y0 - hr * 1.2], [hx + w + 0.8, y0 - hr * 1.2], [hx + w, y0]], '#1d1d22');
      ctx.fillStyle = '#c22a1c'; ctx.fillRect(hx - w - 0.2, y0 - hr * 0.42, w * 2 + 0.4, 2.6);
      shape(ctx, S, ellipsePts(hx, y0 + 0.6, hr * 0.92, 1.9, 0, 14), '#1d1d22', { lw: lw * 0.8 });
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(hx - w + 1.2, y0 - hr * 1.12, 1.2, hr * 0.6);
    } else if (hat === 'viking') {
      const y0 = top + 3.5;
      for (const sx of [-1, 1]) { // hoorns
        shape(ctx, S, [[hx + sx * hr * 0.55, y0 - 1], [hx + sx * hr * 1.05, y0 - hr * 0.35], [hx + sx * hr * 1.2, y0 - hr * 1.05], [hx + sx * hr * 0.95, y0 - hr * 0.5], [hx + sx * hr * 0.5, y0 - hr * 0.3]], '#f4ead2', { lw: lw * 0.8 });
      }
      shape(ctx, S, ellipsePts(hx, y0, hr * 0.78, hr * 0.68, 0, 18).filter(([, y]) => y <= y0 + 0.5).concat([[hx + hr * 0.78, y0 + 1], [hx - hr * 0.78, y0 + 1]]), '#9aa2ad');
      ctx.fillStyle = '#c9a050'; ctx.fillRect(hx - hr * 0.8, y0 - 1.8, hr * 1.6, 2.6);
      ctx.fillStyle = '#6a5a30';
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.arc(hx + k * hr * 0.32, y0 - 0.5, 0.6, 0, Math.PI * 2); ctx.fill(); }
    } else if (hat === 'wizard') {
      const y0 = top + 3, sway = Math.sin(t * 3) * 1.5;
      const cone = [[hx - hr * 0.6, y0], [hx - hr * 0.3, y0 - hr * 0.9], [hx - hr * 0.55 + sway * 0.5, y0 - hr * 1.5], [hx - hr * 1.0 + sway, y0 - hr * 1.75], [hx - hr * 0.2, y0 - hr * 1.2], [hx + hr * 0.15, y0 - hr * 0.7], [hx + hr * 0.6, y0]];
      shape(ctx, S, cone, '#3a3aa0');
      STAR(ctx, hx - hr * 0.1, y0 - hr * 0.45, 1.8, '#ffe27a');
      STAR(ctx, hx - hr * 0.42, y0 - hr * 1.05, 1.3, '#ffe27a');
      ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(hx + hr * 0.25, y0 - hr * 0.2, 0.7, 0, Math.PI * 2); ctx.fill();
      shape(ctx, S, ellipsePts(hx, y0 + 0.4, hr * 0.95, 1.8, 0, 14), '#3a3aa0', { lw: lw * 0.8 });
    }
    ctx.restore();
  }

  // Stoer: hoge, dikke romp (bodyH), groot hoofd, korte poten
  const STOER = { bodyL: 23, bodyH: 15.5, head: 13.5, neck: 0, snout: 7, leg: 6.5, legW: 4.3, tail: 14, mane: [16, 25], spikes: 21, ear: 3.8, eye: 2.2 };
  const designs = {
    stoerCartoon: {
      name: 'Stoer — cartoon',
      desc: 'Meer tekenfilm: één dikke, strakke lijn, vollere kleuren, egale schaduwvlakken en iets grotere ogen.',
      seed: 18, hatch: 0.4, goggles: '#7fd0e8', scarf: '#d7362b',
      prop: { ...STOER, eye: 2.5 },
      style: { ink: '#1d140e', lw: 1.9, j: 0.35, passes: 1, cel: true },
      colors: { fur: '#efb661', furDark: '#d69540', cream: '#fbe6c0', mane: '#8a3d1c', ear: '#f0a28e', nose: '#2a1810' },
    },
  };

  for (const [key, d] of Object.entries(designs)) {
    KH.lionDesigns[key] = { name: d.name, desc: d.desc, draw: (ctx, o) => heroLion(ctx, o, d) };
  }
})();
