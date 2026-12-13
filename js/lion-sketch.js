// Leeuwontwerpen in een handgetekende schetsstijl: wiebelige potloodlijnen die
// een paar keer over elkaar gaan, arcering als schaduw en zachte, gedempte kleuren.
// De lijnen "koken" een beetje (wisselen 6× per seconde), zoals bij tekenfilms op papier.
// Zelfde ontwerp-eenheden als lion.js: neus naar rechts, buik op y = 0, lengte ± 56.
(function () {
  const P = KH.lionParts;

  // Vaste toevalsgetallen, zodat een tekening niet bij elk frame anders is
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

  function ellipsePts(x, y, rx, ry, rot = 0, n = 20) {
    const pts = [], c = Math.cos(rot), s = Math.sin(rot);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, ex = Math.cos(a) * rx, ey = Math.sin(a) * ry;
      pts.push([x + ex * c - ey * s, y + ex * s + ey * c]);
    }
    return pts;
  }
  // Wolkige/piekerige rand (manen): afwisselend binnen- en buitenstraal
  function tuftPts(x, y, rIn, rOut, n, from = 0, to = Math.PI * 2) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = from + (i / n) * (to - from);
      const r = i % 2 ? rIn : rOut;
      pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.95]);
    }
    return pts;
  }

  // Hoekige stijl: rechte lijnstukken in plaats van rondingen (en minder punten)
  let pathSharp = false;
  function path(ctx, pts, closed) {
    if (pathSharp) {
      const step = pts.length > 14 ? 2 : 1;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i += step) i ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1]);
      if (!closed) ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
      if (closed) ctx.closePath();
      return;
    }
    const n = pts.length;
    ctx.beginPath();
    if (closed) {
      const m0 = mid(pts[n - 1], pts[0]);
      ctx.moveTo(m0[0], m0[1]);
      for (let i = 0; i < n; i++) { const m = mid(pts[i], pts[(i + 1) % n]); ctx.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
    } else {
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < n - 1; i++) { const m = mid(pts[i], pts[i + 1]); ctx.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
      ctx.lineTo(pts[n - 1][0], pts[n - 1][1]);
    }
  }
  const jitter = (pts, r, j) => pts.map(([x, y]) => [x + (r() - 0.5) * j, y + (r() - 0.5) * j]);

  // Eén getekende vorm: vulling, daarna een paar wiebelige potloodlijnen.
  // st: { ink, lw, j, passes, fillShift, fillAlpha }
  // st: { ink, lw, j, passes, fillShift, fillAlpha, sharp, paper, dust }
  function shape(ctx, S, pts, fill, { closed = true, lw, ink, j, passes } = {}) {
    const st = S.style;
    lw = lw ?? st.lw; ink = ink ?? st.ink; j = j ?? st.j; passes = passes ?? st.passes;
    pathSharp = !!st.sharp;
    if (fill && closed) {
      const [dx, dy] = st.fillShift || [0, 0];
      const fp = jitter(pts.map(([x, y]) => [x + dx, y + dy]), S.r, j * 0.6);
      ctx.save();
      ctx.globalAlpha = st.fillAlpha ?? 1;
      if (st.paper) {
        // uitgeknipt papier: witte rand en een zachte schaduw eronder
        ctx.shadowColor = 'rgba(40,25,10,0.35)'; ctx.shadowBlur = 2.5; ctx.shadowOffsetX = 0.8; ctx.shadowOffsetY = 1.2;
        path(ctx, fp, true); ctx.strokeStyle = '#fbf6ea'; ctx.lineWidth = lw * 3.2; ctx.lineJoin = 'round'; ctx.stroke();
        ctx.shadowColor = 'transparent';
      }
      path(ctx, fp, true);
      ctx.fillStyle = fill; ctx.fill();
      if (st.paper) {
        // papiervezels: korte lichte en donkere streepjes
        ctx.clip();
        const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const n = Math.round((x1 - x0) * (y1 - y0) / 14);
        const fr = rng(Math.round(x0 * 7 + y0 * 13));
        ctx.lineWidth = 0.35;
        for (let i = 0; i < n; i++) {
          const x = x0 + fr() * (x1 - x0), y = y0 + fr() * (y1 - y0), a = fr() * Math.PI;
          ctx.strokeStyle = fr() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(60,40,20,0.14)';
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 1.6, y + Math.sin(a) * 1.6); ctx.stroke();
        }
      }
      ctx.restore();
    }
    if (!ink) { pathSharp = false; return; }
    ctx.strokeStyle = ink; ctx.lineCap = st.sharp ? 'butt' : 'round'; ctx.lineJoin = st.sharp ? 'miter' : 'round';
    for (let k = 0; k < passes; k++) {
      ctx.lineWidth = lw * (k ? 0.6 : 1);
      ctx.globalAlpha = k ? 0.5 : 0.95;
      let q = jitter(pts, S.r, j * (k ? 1.6 : 1));
      // tweede lijn schiet een stukje door, zoals een potlood dat niet precies sluit
      if (closed && k) { path(ctx, q.concat([q[0], q[1], q[2]]), false); }
      else path(ctx, q, closed);
      ctx.stroke();
    }
    if (st.dust) {
      // houtskoolstof: een vage veeg langs de lijn en losse korreltjes
      ctx.globalAlpha = 0.07; ctx.lineWidth = lw * 5;
      path(ctx, jitter(pts, S.r, j * 2), closed); ctx.stroke();
      ctx.globalAlpha = 0.45; ctx.fillStyle = ink;
      for (const [x, y] of pts) {
        if (S.r() < 0.55) continue;
        const ox = (S.r() - 0.5) * 5, oy = (S.r() - 0.2) * 5;
        ctx.beginPath(); ctx.arc(x + ox, y + oy, 0.25 + S.r() * 0.4, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    pathSharp = false;
  }

  // Arcering binnen een vorm, alleen onder een bepaalde hoogte (schaduwkant)
  function hatch(ctx, S, pts, fromY, { gap = 2.6, alpha = 0.35, ink } = {}) {
    ink = ink || S.style.ink || '#2b2118';
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs) - 30, x1 = Math.max(...xs) + 4, y1 = Math.max(...ys) + 2;
    ctx.save();
    pathSharp = !!S.style.sharp;
    path(ctx, pts, true); ctx.clip();
    pathSharp = false;
    ctx.beginPath(); ctx.rect(x0, fromY, x1 - x0 + 30, y1 - fromY); ctx.clip();
    if (S.style.cel) {
      // cartoon: één egale schaduwvlak in plaats van streepjes
      ctx.fillStyle = 'rgba(90,40,10,0.22)'; ctx.fillRect(x0, fromY, x1 - x0 + 30, y1 - fromY);
      ctx.restore();
      return;
    }
    ctx.strokeStyle = ink; ctx.globalAlpha = alpha; ctx.lineWidth = 0.6; ctx.lineCap = 'round';
    const h = y1 - fromY;
    for (let x = x0; x < x1; x += gap) {
      const o = (S.r() - 0.5) * 1.2;
      ctx.beginPath(); ctx.moveTo(x + o, y1); ctx.lineTo(x + o + h * 0.7, fromY); ctx.stroke();
    }
    ctx.restore();
  }

  function line(ctx, S, pts, lw) { shape(ctx, S, pts, null, { closed: false, lw }); }

  // ---------- gedeelde leeuwvorm; elk ontwerp kiest kleuren, lijn en extra's ----------
  function sketchLion(ctx, o, d) {
    const t = o.t || 0;
    const S = { r: rng(d.seed * 97 + (Math.floor(t * 6) % 3)), style: d.style };
    const C = d.colors;

    P.drawWings(ctx, o.wings, t, true);

    // staart met pluim
    const wag = Math.sin(t * 5) * 3;
    line(ctx, S, [[-19, -14], [-27, -13], [-33, -17], [-36, -24 + wag]], d.style.lw * 1.6);
    ctx.save(); ctx.globalAlpha = 1;
    shape(ctx, S, d.maneType === 'tuft' ? tuftPts(-37, -27 + wag, 3, 5.5, 10) : ellipsePts(-37, -27 + wag, 4.5, 4.5), C.mane);
    ctx.restore();

    // achterpootjes
    shape(ctx, S, ellipsePts(-14, -4, 6.5, 4, 0.1, 12), C.furDark);
    shape(ctx, S, ellipsePts(-6, -3, 6.5, 4, 0.05, 12), C.fur);

    P.drawSled(ctx, o.sled);

    // lijf met arcering aan de onderkant
    const body = ellipsePts(0, -14, d.body[0], d.body[1], -0.04, 22);
    shape(ctx, S, body, C.fur);
    if (C.cream) shape(ctx, S, ellipsePts(4, -8, d.body[0] * 0.6, 4.6, 0, 14), C.cream, { ink: null });
    hatch(ctx, S, body, -10, { alpha: d.hatch });

    P.drawRocket(ctx, o.rocket, o.boosting, t);

    // voorpootje
    shape(ctx, S, ellipsePts(15, -3, 6.5, 4, -0.05, 12), C.fur);

    // sjaal
    if (d.scarf) {
      const fl = Math.sin(t * 13) * 3;
      shape(ctx, S, [[10, -27], [0, -29 + fl * 0.5], [-10, -31 + fl], [-17, -34 + fl * 1.5], [-15, -27 + fl], [-6, -24], [4, -22], [10, -22]], d.scarf);
    }

    // hoofd
    const hx = 22, hy = -29;
    const mane = d.maneType === 'tuft' ? tuftPts(hx - 2, hy, d.mane[0], d.mane[1], 22) : ellipsePts(hx - 2, hy, d.mane[1], d.mane[1] * 0.95, 0, 18);
    shape(ctx, S, mane, C.mane);
    if (d.maneType === 'scruffy') {
      // losse haarplukken langs de rand
      // losse, gebogen plukjes in de manenkleur
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * 0.55 + (i / 8) * Math.PI * 1.25;
        const r1 = d.mane[1] - 2, r2 = d.mane[1] + 2.5 + S.r() * 1.5;
        const c = Math.cos(a), s2 = Math.sin(a), cx = hx - 2;
        shape(ctx, S, [
          [cx + Math.cos(a - 0.18) * r1, hy + Math.sin(a - 0.18) * r1],
          [cx + Math.cos(a + 0.12) * r2, hy + Math.sin(a + 0.12) * r2],
          [cx + Math.cos(a + 0.18) * r1, hy + Math.sin(a + 0.18) * r1],
        ], C.mane, { lw: d.style.lw * 0.7, passes: 1 });
      }
    }
    for (const [ex, ey] of [[hx - 8, hy - 11], [hx + 4, hy - 12.5]]) {
      shape(ctx, S, ellipsePts(ex, ey, 4.2, 4.2, 0, 10), C.fur);
      shape(ctx, S, ellipsePts(ex, ey + 0.5, 2, 2, 0, 8), C.ear, { ink: null });
    }
    const head = ellipsePts(hx, hy, 12, 11, 0, 20);
    shape(ctx, S, head, C.fur);
    hatch(ctx, S, head, hy + 5, { alpha: d.hatch * 0.8 });
    shape(ctx, S, ellipsePts(hx + 7, hy + 4.5, 7, 5, 0, 14), C.cream || C.fur, { lw: d.style.lw * 0.7 });

    // ogen: groot en wit met een klein pupilletje
    const eyeY = hy - 3;
    for (const [ex, sc] of [[hx + 2, 1], [hx + 9.5, 0.9]]) {
      if (o.crashed) {
        line(ctx, S, [[ex - 2.3, eyeY - 2.3], [ex + 2.3, eyeY + 2.3]], d.style.lw);
        line(ctx, S, [[ex + 2.3, eyeY - 2.3], [ex - 2.3, eyeY + 2.3]], d.style.lw);
        continue;
      }
      const big = o.fast ? 1.15 : 1;
      shape(ctx, S, ellipsePts(ex, eyeY, 3.4 * sc * big, 4.3 * sc * big, 0, 12), '#fbf7ee', { lw: d.style.lw * 0.8 });
      ctx.fillStyle = d.style.ink || '#2b2118';
      ctx.beginPath(); ctx.arc(ex + 1.1, eyeY + 0.4, 1.5 * sc, 0, Math.PI * 2); ctx.fill();
    }
    // wenkbrauwen
    line(ctx, S, [[hx - 1, eyeY - 6], [hx + 2, eyeY - 7], [hx + 4.5, eyeY - 6.3]], d.style.lw * 0.8);
    line(ctx, S, [[hx + 7.5, eyeY - 6.3], [hx + 10, eyeY - 7], [hx + 12, eyeY - 6]], d.style.lw * 0.8);

    // neus en mond
    shape(ctx, S, [[hx + 11.5, hy + 1.2], [hx + 15.5, hy + 1.2], [hx + 13.5, hy + 3.6]], C.nose, { lw: d.style.lw * 0.7 });
    if (o.boosting || o.crashed) shape(ctx, S, ellipsePts(hx + 12, hy + 8, 2.2, 2.6, 0, 10), '#7a2b2b', { lw: d.style.lw * 0.7 });
    else line(ctx, S, [[hx + 13.5, hy + 3.6], [hx + 13, hy + 6.5], [hx + 10.5, hy + 7.5], [hx + 8.5, hy + 6.5]], d.style.lw * 0.8);

    // vliegbril op het voorhoofd
    if (d.goggles) {
      line(ctx, S, [[hx - 11, hy - 6], [hx - 4, hy - 9], [hx + 4, hy - 10]], d.style.lw * 2);
      for (const gx of [hx + 1, hx + 8]) {
        shape(ctx, S, ellipsePts(gx, hy - 10, 3.4, 3.2, 0, 10), d.goggles, { lw: d.style.lw });
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(gx - 1, hy - 11, 0.9, 0, Math.PI * 2); ctx.fill();
      }
    }
    // leren muts
    if (d.cap) {
      const cap = [[hx - 12, hy - 1], [hx - 12, hy - 8], [hx - 7, hy - 13], [hx, hy - 14.5], [hx + 7, hy - 13], [hx + 11, hy - 11], [hx + 4, hy - 11], [hx - 4, hy - 9], [hx - 8, hy - 3]];
      shape(ctx, S, cap, d.cap);
      shape(ctx, S, ellipsePts(hx - 10, hy + 2, 3, 5.5, 0.2, 10), d.cap);
    }

    P.drawWings(ctx, o.wings, t, false);
  }

  const designs = {
    schetsboek: {
      name: 'Schetsboek',
      desc: 'Dunne potloodlijnen die twee keer over elkaar gaan, arcering als schaduw, zachte okerkleuren en een vliegbril.',
      seed: 1, maneType: 'tuft', mane: [13, 18], body: [22, 12], hatch: 0.35,
      goggles: '#9cc7d6',
      style: { ink: '#2f241a', lw: 1.3, j: 1.3, passes: 2 },
      colors: { fur: '#e2bd7f', furDark: '#c99d5c', cream: '#f3e6c6', mane: '#a8683a', ear: '#d99a86', nose: '#4a2c20' },
    },
    houtskool: {
      name: 'Houtskool',
      desc: 'Dikke, ruwe lijnen in drie lagen, warrige manen met losse plukken, iets grijzere kleuren en een rode sjaal.',
      seed: 2, maneType: 'scruffy', mane: [14, 17], body: [23, 12.5], hatch: 0.45,
      scarf: '#b9473a',
      style: { ink: '#1f1a17', lw: 2.1, j: 2, passes: 3 },
      colors: { fur: '#d2b58a', furDark: '#b0956c', cream: '#e8dcc4', mane: '#7c5a3e', ear: '#c99486', nose: '#2a1d16' },
    },
    waterverf: {
      name: 'Inkt & waterverf',
      desc: 'Eén strakke inktlijn met kleur die er net naast valt, zoals waterverf. Warm oranje, een leren muts en een sjaal.',
      seed: 3, maneType: 'tuft', mane: [14, 18.5], body: [21, 12], hatch: 0.18,
      cap: '#7a4a2a', scarf: '#d9a441',
      style: { ink: '#3a2a20', lw: 1.1, j: 0.9, passes: 1, fillShift: [1.6, -1.2], fillAlpha: 0.85 },
      colors: { fur: '#f0a95a', furDark: '#d98b45', cream: '#fbe2bd', mane: '#c0552b', ear: '#f0a89a', nose: '#5a2e22' },
    },
  };

  // Tekenhulpjes ook beschikbaar voor andere schetsontwerpen (lion-sketch2.js)
  KH.sketchKit = { rng, shape, line, hatch, ellipsePts, tuftPts };

  for (const [key, d] of Object.entries(designs)) {
    KH.lionDesigns[key] = { name: d.name, desc: d.desc, draw: (ctx, o) => sketchLion(ctx, o, d) };
  }
})();
