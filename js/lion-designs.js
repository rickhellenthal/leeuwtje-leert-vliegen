// Extra ontwerpen voor Leeuwtje, om te vergelijken (zie ontwerpen.html).
// Elk ontwerp tekent in dezelfde ontwerp-eenheden als lion.js: neus naar rechts,
// buik op y = 0, middelpunt rond (4, -18), lengte ± 56. De spullen (slee, vlieger,
// raket) komen uit KH.lionParts, zodat ze bij elk ontwerp op dezelfde plek zitten.
(function () {
  const P = KH.lionParts;
  const { ellipse } = P;

  function blob(ctx, x, y, rx, ry, fill, stroke, lw = 2.2, rot = 0) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }

  function eyes(ctx, x1, x2, y, r, o, ink) {
    const big = o.fast || o.crashed ? 1.15 : 1;
    if (o.crashed) {
      ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      for (const ex of [x1, x2]) { ctx.beginPath(); ctx.moveTo(ex - 2.5, y - 2.5); ctx.lineTo(ex + 2.5, y + 2.5); ctx.moveTo(ex + 2.5, y - 2.5); ctx.lineTo(ex - 2.5, y + 2.5); ctx.stroke(); }
      return;
    }
    for (const [ex, rr] of [[x1, r], [x2, r * 0.9]]) {
      blob(ctx, ex, y, rr * big, rr * 1.15 * big, '#fff', ink, 1.2);
      ctx.fillStyle = ink; ellipse(ctx, ex + rr * 0.3, y + 0.3, rr * 0.6, rr * 0.7);
      ctx.fillStyle = '#fff'; ellipse(ctx, ex + rr * 0.5, y - rr * 0.3, rr * 0.25, rr * 0.25);
    }
  }

  // ---------- Ontwerp 2: Knuffel ----------
  // Groot rond hoofd, klein lijfje, dikke donkere lijnen. Schattig en goed leesbaar als hij klein is.
  KH.lionDesigns.knuffel = {
    name: 'Knuffel',
    desc: 'Groot rond hoofd, klein lijfje en dikke lijnen. Schattig en ook goed te zien als hij klein in beeld is.',
    draw(ctx, o) {
      const t = o.t || 0, L = '#4a2a12';
      const FUR = '#f0b04a', CREAM = '#fbe3b0', MANE = '#c4642a';
      P.drawWings(ctx, o.wings, t, true);
      // staart
      const wag = Math.sin(t * 5) * 3;
      ctx.strokeStyle = L; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-18, -14); ctx.quadraticCurveTo(-32, -12, -34, -24 + wag); ctx.stroke();
      ctx.strokeStyle = FUR; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-18, -14); ctx.quadraticCurveTo(-32, -12, -34, -24 + wag); ctx.stroke();
      blob(ctx, -35, -27 + wag, 5, 5, MANE, L);
      // pootjes
      for (const x of [-12, 12]) blob(ctx, x, -3, 6, 4.5, FUR, L);
      P.drawSled(ctx, o.sled);
      // lijfje
      blob(ctx, 0, -13, 20, 12, FUR, L, 2.4);
      ctx.fillStyle = CREAM; ellipse(ctx, 2, -8, 12, 5);
      P.drawRocket(ctx, o.rocket, o.boosting, t);
      // groot hoofd met wolkige manen
      const hx = 20, hy = -30;
      ctx.fillStyle = MANE; ctx.strokeStyle = L; ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * Math.PI * 2, a2 = ((i + 0.5) / 12) * Math.PI * 2;
        const r1 = 18, r2 = 21;
        if (i === 0) ctx.moveTo(hx + Math.cos(a) * r1, hy + Math.sin(a) * r1);
        ctx.quadraticCurveTo(hx + Math.cos(a2) * r2 * 1.08, hy + Math.sin(a2) * r2 * 1.08, hx + Math.cos(a + Math.PI / 6) * r1, hy + Math.sin(a + Math.PI / 6) * r1);
      }
      ctx.fill(); ctx.stroke();
      for (const [ex, ey] of [[hx - 9, hy - 14], [hx + 8, hy - 15]]) { blob(ctx, ex, ey, 5, 5, FUR, L); ctx.fillStyle = '#f1b8a0'; ellipse(ctx, ex, ey, 2.6, 2.6); }
      blob(ctx, hx, hy, 15, 14, FUR, L, 2.4);
      blob(ctx, hx + 7, hy + 6, 8, 6, CREAM, null);
      ctx.fillStyle = 'rgba(240,110,90,0.4)'; ellipse(ctx, hx - 5, hy + 5, 3.5, 2.4); ellipse(ctx, hx + 14, hy + 4, 2.4, 2);
      eyes(ctx, hx + 1, hx + 10, hy - 2, 4.2, o, L);
      // neusje + mond
      ctx.fillStyle = L; ellipse(ctx, hx + 13, hy + 3, 2.6, 1.8);
      ctx.strokeStyle = L; ctx.lineWidth = 1.4;
      if (o.boosting || o.crashed) { ctx.fillStyle = '#8a2b2b'; blob(ctx, hx + 11, hy + 9, 2.4, 2.8, '#8a2b2b', L, 1.2); }
      else { ctx.beginPath(); ctx.moveTo(hx + 13, hy + 5); ctx.quadraticCurveTo(hx + 11, hy + 9, hx + 8, hy + 7.5); ctx.stroke(); }
      // vliegbril
      ctx.fillStyle = '#5b3a20'; ctx.fillRect(hx - 13, hy - 11, 26, 3);
      P.goggles(ctx, hx - 1, hy - 10);
      // sjaal
      const fl = Math.sin(t * 14) * 3;
      ctx.fillStyle = '#d7362b'; ctx.strokeStyle = L; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(8, -20); ctx.quadraticCurveTo(-4, -22 + fl, -14, -26 + fl * 1.4); ctx.lineTo(-11, -19 + fl); ctx.quadraticCurveTo(-2, -16, 8, -15); ctx.closePath(); ctx.fill(); ctx.stroke();
      P.drawWings(ctx, o.wings, t, false);
    },
  };

  // ---------- Ontwerp 3: Avonturier ----------
  // Slanker en langer, gestrekt als een superheld, voorpootjes naar voren, piekerige manen en een leren muts.
  KH.lionDesigns.avonturier = {
    name: 'Avonturier',
    desc: 'Slank en gestrekt als een superheld, voorpootjes vooruit, stoere piekmanen en een leren pilotenmuts.',
    draw(ctx, o) {
      const t = o.t || 0, L = '#3a2412';
      const FUR = '#d99a45', DARK = '#b37a30', CREAM = '#f3d6a0', MANE = '#8a3f1a';
      P.drawWings(ctx, o.wings, t, true);
      // lange staart
      const wag = Math.sin(t * 5) * 4;
      ctx.strokeStyle = FUR; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-24, -15); ctx.bezierCurveTo(-36, -12, -44, -18, -50, -14 + wag); ctx.stroke();
      ctx.fillStyle = MANE;
      ctx.beginPath(); ctx.moveTo(-48, -14 + wag); ctx.lineTo(-56, -18 + wag); ctx.lineTo(-54, -11 + wag); ctx.lineTo(-58, -8 + wag); ctx.lineTo(-49, -10 + wag); ctx.fill();
      // achterpootjes naar achteren gestrekt
      ctx.fillStyle = DARK; ellipse(ctx, -26, -6, 8, 3.5, 0.15);
      ctx.fillStyle = FUR; ellipse(ctx, -22, -5, 8, 3.5, 0.1);
      P.drawSled(ctx, o.sled);
      // slank lijf
      ctx.fillStyle = FUR; ellipse(ctx, -2, -13, 25, 10);
      ctx.fillStyle = CREAM; ellipse(ctx, 0, -8, 17, 4.5);
      // voorpootjes vooruit
      ctx.fillStyle = DARK; ellipse(ctx, 30, -9, 7, 3.2, -0.1);
      ctx.fillStyle = FUR; ellipse(ctx, 32, -6, 7, 3.2, -0.05);
      P.drawRocket(ctx, o.rocket, o.boosting, t);
      // lange sjaal als een cape
      const fl = Math.sin(t * 12) * 4;
      ctx.fillStyle = '#e8e2d2';
      ctx.beginPath(); ctx.moveTo(12, -24); ctx.bezierCurveTo(-2, -28 + fl, -18, -24 - fl, -30, -30 + fl); ctx.lineTo(-27, -23 + fl); ctx.bezierCurveTo(-14, -18, 0, -19, 12, -18); ctx.fill();
      // hoofd met piekmanen
      const hx = 24, hy = -24;
      ctx.fillStyle = MANE;
      ctx.beginPath();
      for (let i = 0; i < 14; i++) {
        const a = Math.PI * 0.35 + (i / 13) * Math.PI * 1.5;
        const r = i % 2 ? 13 : 20;
        const px = hx - 3 + Math.cos(a) * r, py = hy + Math.sin(a) * r * 0.9;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = FUR; ellipse(ctx, hx, hy, 12.5, 11);
      ctx.fillStyle = CREAM; ellipse(ctx, hx + 8, hy + 4, 8, 5.5);
      eyes(ctx, hx + 2, hx + 9.5, hy - 2.5, 3.4, o, L);
      // wenkbrauw: vastberaden
      ctx.strokeStyle = L; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(hx - 1, hy - 7.5); ctx.lineTo(hx + 5, hy - 6.5); ctx.moveTo(hx + 7.5, hy - 6.5); ctx.lineTo(hx + 12, hy - 7.5); ctx.stroke();
      ctx.fillStyle = '#4a2416';
      ctx.beginPath(); ctx.moveTo(hx + 13, hy + 1); ctx.lineTo(hx + 18, hy + 1); ctx.lineTo(hx + 15.5, hy + 4); ctx.fill();
      if (o.boosting || o.crashed) { ctx.fillStyle = '#7a2b2b'; ellipse(ctx, hx + 13, hy + 7.5, 2.2, 2.2); }
      else { ctx.strokeStyle = '#4a2416'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(hx + 15.5, hy + 4); ctx.quadraticCurveTo(hx + 14, hy + 8, hx + 10, hy + 7); ctx.stroke(); }
      // leren pilotenmuts met oorflap en bril
      ctx.fillStyle = '#6b4022';
      ctx.beginPath(); ctx.arc(hx - 1, hy - 1, 13.5, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); ctx.fill();
      ellipse(ctx, hx - 10, hy + 3, 3.5, 7, 0.2);
      ctx.strokeStyle = '#4a2a12'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(hx - 3, hy - 14); ctx.lineTo(hx - 4, hy - 3); ctx.stroke();
      P.goggles(ctx, hx + 1, hy - 11);
      P.drawWings(ctx, o.wings, t, false);
    },
  };

  // ---------- Ontwerp 4: Pluizig ----------
  // Zachte schaduwen in plaats van lijnen, een wolk van krullende manen, bolle wangen en een kuifje.
  KH.lionDesigns.pluizig = {
    name: 'Pluizig',
    desc: 'Zachte schaduwen in plaats van lijnen, een wolk van krullende manen, bolle wangen en een kuifje.',
    draw(ctx, o) {
      const t = o.t || 0, INK = '#3a2412';
      const grad = (x, y, r, c1, c2) => { const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, c1); g.addColorStop(1, c2); return g; };
      P.drawWings(ctx, o.wings, t, true);
      // staart met pluim
      const wag = Math.sin(t * 5) * 4;
      ctx.strokeStyle = '#e3a548'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-22, -15); ctx.quadraticCurveTo(-36, -14, -39, -26 + wag); ctx.stroke();
      ctx.fillStyle = '#a9562a';
      for (const [dx, dy] of [[0, 0], [-3, -3], [2, -4], [-1, -6]]) ellipse(ctx, -40 + dx, -28 + wag + dy, 3.5, 3.5);
      // pootjes
      ctx.fillStyle = '#c98a32'; ellipse(ctx, -13, -3, 6, 4); ellipse(ctx, 12, -3, 6, 4);
      ctx.fillStyle = '#eaa94c'; ellipse(ctx, -7, -2, 6, 4); ellipse(ctx, 18, -2, 6, 4);
      P.drawSled(ctx, o.sled);
      // lijf met zachte schaduw
      ctx.fillStyle = grad(0, -14, 26, '#f9cd7a', '#d8923a'); ellipse(ctx, 0, -14, 24, 13);
      ctx.fillStyle = grad(3, -8, 16, '#fff2d2', '#f0d29a'); ellipse(ctx, 3, -8, 15, 6);
      P.drawRocket(ctx, o.rocket, o.boosting, t);
      // groen sjaaltje
      const fl = Math.sin(t * 14) * 3;
      ctx.fillStyle = '#3f9a6a';
      ctx.beginPath(); ctx.moveTo(10, -28); ctx.quadraticCurveTo(-4, -30 + fl, -14, -34 + fl * 1.5); ctx.lineTo(-12, -28 + fl); ctx.quadraticCurveTo(-2, -24, 10, -22); ctx.fill();
      // krullende manen
      const hx = 24, hy = -27;
      for (let ring = 0; ring < 2; ring++) {
        const n = ring ? 10 : 14, rr = ring ? 12 : 15.5, size = ring ? 5 : 6;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + ring * 0.3;
          const x = hx + Math.cos(a) * rr, y = hy + Math.sin(a) * rr * 0.95;
          ctx.fillStyle = grad(x, y, size, ring ? '#d4733a' : '#c15f2c', ring ? '#a64e22' : '#8f421c');
          ellipse(ctx, x, y, size, size);
        }
      }
      // oortjes
      for (const [ex, ey] of [[hx - 9, hy - 13], [hx + 6, hy - 15]]) { ctx.fillStyle = '#eaa94c'; ellipse(ctx, ex, ey, 5, 5); ctx.fillStyle = '#f2bca6'; ellipse(ctx, ex, ey, 2.8, 2.8); }
      // kop, wangen, kuifje
      ctx.fillStyle = grad(hx, hy, 15, '#fbd283', '#e09a40'); ellipse(ctx, hx, hy, 14, 13);
      ctx.fillStyle = grad(hx + 8, hy + 5, 9, '#fff4da', '#f1d39c'); ellipse(ctx, hx + 8, hy + 5, 8.5, 6.5);
      ctx.fillStyle = 'rgba(245,120,100,0.45)'; ellipse(ctx, hx - 3, hy + 5, 4, 3);
      ctx.fillStyle = '#a9562a';
      ctx.beginPath(); ctx.moveTo(hx - 4, hy - 12); ctx.quadraticCurveTo(hx - 2, hy - 22, hx + 6, hy - 19); ctx.quadraticCurveTo(hx, hy - 17, hx + 2, hy - 12); ctx.fill();
      eyes(ctx, hx + 2, hx + 10, hy - 2, 4, o, INK);
      // sproetjes
      ctx.fillStyle = 'rgba(150,80,30,0.6)';
      for (const [dx, dy] of [[4, 5], [6, 7], [3, 7.5]]) ellipse(ctx, hx + dx, hy + dy, 0.7, 0.7);
      ctx.fillStyle = '#5a2e1e';
      ctx.beginPath(); ctx.moveTo(hx + 12, hy + 2); ctx.lineTo(hx + 17, hy + 2); ctx.lineTo(hx + 14.5, hy + 5); ctx.fill();
      if (o.boosting || o.crashed) { ctx.fillStyle = '#7a2b2b'; ellipse(ctx, hx + 13.5, hy + 8.5, 2.2, 2.6); }
      else { ctx.strokeStyle = '#5a2e1e'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(hx + 14.5, hy + 5); ctx.quadraticCurveTo(hx + 13, hy + 9, hx + 10, hy + 8); ctx.stroke(); }
      P.drawWings(ctx, o.wings, t, false);
    },
  };
})();
