// Tekenhulpjes in een handgetekende stijl: lijnen met een beetje wiebel, arcering als schaduw.
// De lijnen "koken" een beetje (wisselen 6× per seconde), zoals bij tekenfilms op papier.
// Zelfde ontwerp-eenheden als lion.js: neus naar rechts, buik op y = 0, lengte ± 56.
(function () {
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

  // Tekenhulpjes voor Leeuwtje (lion-sketch2.js) en zijn spullen (gear-ink.js)
  KH.sketchKit = { rng, shape, line, hatch, ellipsePts, tuftPts };
})();
