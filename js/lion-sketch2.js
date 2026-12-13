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
    shape(ctx, S, ellipsePts(backX - pr.leg * 0.4, legY - 1, pr.leg, pr.legW, 0.12, 12), C.furDark);
    shape(ctx, S, ellipsePts(backX, legY + 0.6, pr.leg, pr.legW, 0.06, 12), C.fur);

    P.drawSled(ctx, o.sled);

    // sjaal als een cape achter het lijf
    if (d.scarf) {
      const fl = Math.sin(t * 12) * 3.5;
      const nx = hx - hr * 0.6, ny = hy + hr * 0.55;
      shape(ctx, S, [[nx + 3, ny - 2], [nx - 10, ny - 4 + fl * 0.4], [nx - 24, ny - 5 + fl], [bx - bodyL - 6, ny - 9 + fl * 1.5],
        [bx - bodyL - 3, ny - 2 + fl], [nx - 22, ny + 1 + fl * 0.5], [nx - 8, ny + 3], [nx + 3, ny + 3]], d.scarf);
    }

    // lijf
    const body = ellipsePts(bx, by, bodyL, bodyH, -0.03, 24);
    shape(ctx, S, body, C.fur);
    if (C.cream) shape(ctx, S, ellipsePts(bx + 4, by + bodyH * 0.45, bodyL * 0.62, bodyH * 0.38, 0, 14), C.cream, { ink: null });
    hatch(ctx, S, body, by + bodyH * 0.25, { alpha: d.hatch });
    // spierlijntje bij de schouder
    line(ctx, S, [[bx + bodyL * 0.35, by - bodyH * 0.3], [bx + bodyL * 0.48, by + bodyH * 0.1], [bx + bodyL * 0.45, by + bodyH * 0.5]], lw * 0.6);

    P.drawRocket(ctx, o.rocket, o.boosting, t);

    // voorpoten, vooruit gestoken
    const frontX = bx + bodyL * 0.85 + pr.leg * 0.35;
    shape(ctx, S, ellipsePts(frontX - 2, legY - 2.2, pr.leg, pr.legW, -0.1, 12), C.furDark);
    shape(ctx, S, ellipsePts(frontX + 1, legY + 0.4, pr.leg, pr.legW, -0.04, 12), C.fur);
    line(ctx, S, [[frontX + pr.leg * 0.75, legY - 0.6], [frontX + pr.leg * 0.95, legY + 0.6]], lw * 0.5);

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
      // schuine wenkbrauw: omlaag richting de neus
      line(ctx, S, [[ex - es * 1.5, ey - es * 1.6], [ex + es * 1.4, ey - es * 0.9]], lw * 1.1);
    }

    // neus en mond
    const nx = sx + pr.snout * 1.15, ny = sy - hr * 0.22;
    shape(ctx, S, [[nx - 2.2, ny - 1], [nx + 1.6, ny - 1], [nx - 0.2, ny + 1.8]], C.nose, { lw: lw * 0.6 });
    if (o.boosting || o.crashed) {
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
    // vliegbril
    if (d.goggles) {
      const gy = hy - hr * (d.cap ? 0.78 : 0.62);
      line(ctx, S, [[hx - hr * 0.95, gy + 2.5], [hx - hr * 0.3, gy + 0.5], [hx + hr * 0.1, gy]], lw * 1.8);
      for (const gx of [hx + hr * 0.15, hx + hr * 0.7]) {
        shape(ctx, S, ellipsePts(gx, gy, 2.9, 2.7, 0, 10), d.goggles, { lw });
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(gx - 0.9, gy - 0.9, 0.8, 0, Math.PI * 2); ctx.fill();
      }
    }

    P.drawWings(ctx, o.wings, t, false);
  }

  const pencil = { ink: '#2f241a', lw: 1.3, j: 1.3, passes: 2 };
  // Stoer: hoge, dikke romp (bodyH), groot hoofd, korte poten
  const STOER = { bodyL: 23, bodyH: 15.5, head: 13.5, neck: 0, snout: 7, leg: 6.5, legW: 4.3, tail: 14, mane: [16, 25], spikes: 21, ear: 3.8, eye: 2.2 };
  const STOER_COLORS = { fur: '#d4ad74', furDark: '#b48d58', cream: '#e9dcc0', mane: '#6e3f22', ear: '#c99486', nose: '#2a1d16' };
  const designs = {
    jager: {
      name: 'Jager',
      desc: 'Lang en slank, kleine kop met lange snuit, lange poten. Schetsboek-lijnen, pilotenmuts, bril en een lichte sjaal.',
      seed: 11, hatch: 0.35, cap: '#7a5236', goggles: '#9cc7d6', scarf: '#ece4d2',
      prop: { bodyL: 27, bodyH: 8.5, head: 10.5, neck: 1, snout: 6.5, leg: 9, legW: 3, tail: 18, mane: [10, 15], spikes: 15, ear: 3.4, eye: 2.2 },
      style: pencil,
      colors: { fur: '#dcb478', furDark: '#c0975a', cream: '#f0e2c2', mane: '#9a5f34', ear: '#d39a86', nose: '#4a2c20' },
    },
    stoer: {
      name: 'Stoer',
      desc: 'Hoog en gespierd: een dikke, hoge romp, groot hoofd met een enorme manenkraag en korte stevige poten. Ruwe houtskoollijnen, bril en een rode sjaal.',
      seed: 12, hatch: 0.42, goggles: '#a9c4c9', scarf: '#a83a2e',
      prop: STOER,
      style: { ink: '#1f1a17', lw: 1.8, j: 1.7, passes: 2 },
      colors: STOER_COLORS,
    },
    stoerHoekig: {
      name: 'Stoer — hoekig',
      desc: 'Dezelfde Stoer, maar met scherpe randen: rechte lijnstukken en harde hoeken, alsof hij met een liniaal is geschetst.',
      seed: 15, hatch: 0.4, goggles: '#a9c4c9', scarf: '#a83a2e',
      prop: STOER,
      style: { ink: '#1f1a17', lw: 1.7, j: 1.2, passes: 2, sharp: true },
      colors: STOER_COLORS,
    },
    stoerPapier: {
      name: 'Stoer — papier',
      desc: 'Uitgeknipt uit papier: elk onderdeel heeft een witte rand, een zachte schaduw en papiervezels in de kleur.',
      seed: 16, hatch: 0.25, goggles: '#a9c4c9', scarf: '#a83a2e',
      prop: STOER,
      style: { ink: '#2a211b', lw: 1.1, j: 0.8, passes: 1, paper: true },
      colors: STOER_COLORS,
    },
    stoerStoffig: {
      name: 'Stoer — stoffig',
      desc: 'Veel houtskoolstof: lijnen in drie lagen, vegen langs de randen en losse korreltjes, alsof je er met je duim overheen bent gegaan.',
      seed: 17, hatch: 0.5, goggles: '#a9c4c9', scarf: '#a83a2e',
      prop: STOER,
      style: { ink: '#1b1714', lw: 1.9, j: 2, passes: 3, dust: true },
      colors: { ...STOER_COLORS, fur: '#ccab7a', furDark: '#a98a5e' },
    },
    stoerCartoon: {
      name: 'Stoer — cartoon',
      desc: 'Meer tekenfilm: één dikke, strakke lijn, vollere kleuren, egale schaduwvlakken en iets grotere ogen.',
      seed: 18, hatch: 0.4, goggles: '#7fd0e8', scarf: '#d7362b',
      prop: { ...STOER, eye: 2.5 },
      style: { ink: '#1d140e', lw: 1.9, j: 0.35, passes: 1, cel: true },
      colors: { fur: '#efb661', furDark: '#d69540', cream: '#fbe6c0', mane: '#8a3d1c', ear: '#f0a28e', nose: '#2a1810' },
    },
    tiener: {
      name: 'Tiener',
      desc: 'Slungelig: lang dun lijf, lange nek, grote oren en nog maar een klein plukje manen. Potloodlijnen en een vliegbril.',
      seed: 13, hatch: 0.3, goggles: '#9cc7d6',
      prop: { bodyL: 26, bodyH: 8, head: 11, neck: 4, snout: 6, leg: 10, legW: 2.7, tail: 20, mane: [10, 15.5], spikes: 13, ear: 4.6, eye: 2.4, forelock: true },
      style: pencil,
      colors: { fur: '#e0b97c', furDark: '#c49d60', cream: '#f2e4c4', mane: '#b06c3a', ear: '#d99a86', nose: '#4a2c20' },
    },
    piloot: {
      name: 'Inkt-piloot',
      desc: 'Gemiddelde bouw met een volle manen, muts en bril en een lange gele sjaal. Eén inktlijn met kleur er net naast, zoals waterverf.',
      seed: 14, hatch: 0.18, cap: '#6e4426', goggles: '#a9d3df', scarf: '#d9a441',
      prop: { bodyL: 24, bodyH: 10, head: 11.5, neck: 1.5, snout: 7, leg: 8, legW: 3.3, tail: 17, mane: [13, 19], spikes: 17, ear: 3.8, eye: 2.2 },
      style: { ink: '#3a2a20', lw: 1.1, j: 0.9, passes: 1, fillShift: [1.6, -1.2], fillAlpha: 0.85 },
      colors: { fur: '#eea75c', furDark: '#d68a47', cream: '#fbe2bd', mane: '#b8502a', ear: '#f0a89a', nose: '#5a2e22' },
    },
  };

  for (const [key, d] of Object.entries(designs)) {
    KH.lionDesigns[key] = { name: d.name, desc: d.desc, draw: (ctx, o) => heroLion(ctx, o, d) };
  }
})();
