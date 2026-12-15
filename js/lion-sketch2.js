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
    const suit = !!o.suit || [o.sled, o.wings, o.rocket, o.payload].some((l) => l && l.moon) || (o.payloads || []).some((p) => p && p.look && p.look.moon);
    const B = suit ? { ...C, fur: '#f4f4f0', furDark: '#d6d9de', cream: '#e6e8ec' } : C; // kleuren van lijf en poten
    const GLOVE = '#8d99a6';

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

    // sjaal als een cape achter het lijf
    if (d.scarf && !suit) {
      const fl = Math.sin(t * 12) * 3.5;
      const nx = hx - hr * 0.6, ny = hy + hr * 0.55;
      shape(ctx, S, [[nx + 3, ny - 2], [nx - 10, ny - 4 + fl * 0.4], [nx - 24, ny - 5 + fl], [bx - bodyL - 6, ny - 9 + fl * 1.5],
        [bx - bodyL - 3, ny - 2 + fl], [nx - 22, ny + 1 + fl * 0.5], [nx - 8, ny + 3], [nx + 3, ny + 3]], d.scarf);
    }

    // lijf
    const body = ellipsePts(bx, by, bodyL, bodyH, -0.03, 24);
    shape(ctx, S, body, B.fur);
    if (B.cream) shape(ctx, S, ellipsePts(bx + 4, by + bodyH * 0.45, bodyL * 0.62, bodyH * 0.38, 0, 14), B.cream, { ink: null });
    hatch(ctx, S, body, by + bodyH * 0.25, { alpha: d.hatch });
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

    P.drawWings(ctx, o.wings, t, false);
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
