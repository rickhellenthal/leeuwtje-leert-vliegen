// Leeuwtje: een babyleeuwtje dat wil leren vliegen, in een eigen cartoonstijl.
// Getekend in "ontwerp-eenheden" (Leeuwtje is ± 56 eenheden lang), neus naar rechts.
// drawLionFigure tekent met de buik op y = 0; het MIDDELPUNT ligt op (CX, CY).
// Spullen en uiterlijk worden getekend aan de hand van hun "look" uit de catalogus (config.js).
(function () {
  const CX = 4, CY = -18; // middelpunt van Leeuwtje in ontwerp-eenheden (draaipunt)
  const INK = '#3a2412';
  const DEFAULT_SKIN = { fur: '#e8a94a', furDark: '#c98a32', cream: '#f6dca6', mane: '#b9652a', scarf: '#d7362b', hat: 'goggles' };

  function ellipse(ctx, x, y, rx, ry, rot = 0) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill();
  }

  // ---------- sleeën ----------
  function drawSled(ctx, look) {
    if (!look || look.type === 'none') return;
    if (look.type === 'shell') {
      ctx.fillStyle = look.color;
      ctx.beginPath(); ctx.ellipse(0, 1, 26, 8, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = look.spot;
      for (const x of [-14, 0, 14]) ellipse(ctx, x, 3, 5, 3);
      return;
    }
    if (look.type === 'cushion') {
      ctx.fillStyle = look.dark;
      ellipse(ctx, 0, 4, 28, 7);
      ctx.fillStyle = look.color;
      ellipse(ctx, 0, 2, 27, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ellipse(ctx, -8, 0, 10, 2);
      ctx.fillStyle = look.dark;
      for (const x of [-18, 0, 18]) ellipse(ctx, x, 3, 1.5, 1.5);
      return;
    }
    // board
    ctx.strokeStyle = look.dark; ctx.lineWidth = 3;
    if (look.curl) {
      ctx.fillStyle = look.dark;
      ctx.fillRect(-26, 4, 54, 3);
      ctx.beginPath(); ctx.arc(28, 1, 6, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    }
    ctx.fillStyle = look.color;
    ctx.beginPath(); ctx.roundRect(-24, -1, 48, 5, 2); ctx.fill();
    if (!look.curl) { // ruwe schors
      ctx.strokeStyle = look.dark; ctx.lineWidth = 1;
      ctx.beginPath(); for (let x = -20; x < 22; x += 7) { ctx.moveTo(x, 0); ctx.lineTo(x + 4, 3); } ctx.stroke();
    }
    if (look.stripe) { ctx.fillStyle = look.stripe; ctx.fillRect(-10, 0, 14, 2); }
    if (look.fin) {
      ctx.fillStyle = look.fin;
      ctx.beginPath(); ctx.moveTo(-24, -1); ctx.lineTo(-32, -8); ctx.lineTo(-20, -1); ctx.fill();
    }
  }

  // ---------- vliegers ----------
  function drawWings(ctx, look, t, back) {
    if (!look || look.type === 'none') return;
    if (look.type === 'sail' && back) return;
    const flap = look.type === 'sail' ? 0 : Math.sin(t * 6) * 0.08;
    ctx.save();
    ctx.translate(-2, -24);
    ctx.rotate(-0.35 + flap + (back ? -0.25 : 0));
    if (back) ctx.globalAlpha = 0.7;

    switch (look.type) {
      case 'leaf':
        ctx.fillStyle = look.color;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-18, -26, -44, -18); ctx.quadraticCurveTo(-24, -4, 0, 0); ctx.fill();
        ctx.strokeStyle = look.dark; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-20, -14, -42, -18); ctx.stroke();
        break;
      case 'palm': {
        ctx.strokeStyle = look.dark; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-24, -22, -52, -18); ctx.stroke();
        ctx.strokeStyle = look.color; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 1; i < 10; i++) {
          const f = i / 10;
          const px = -52 * f, py = -22 * Math.sin(f * Math.PI * 0.8) - 4 * f;
          ctx.moveTo(px, py); ctx.lineTo(px - 6, py - 9);
          ctx.moveTo(px, py); ctx.lineTo(px - 7, py + 5);
        }
        ctx.stroke();
        break;
      }
      case 'feather':
        ctx.fillStyle = look.color;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-10, -30, -48, -26);
        for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(-44 + i * 8, -14 + i * 2, -40 + i * 9, -16 + i * 3.5);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = look.edge; ctx.lineWidth = 1; ctx.stroke();
        break;
      case 'butterfly':
        ctx.fillStyle = look.c2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-10, -50, -50, -46, -40, -18); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-24, -4, -36, 4, -26, 10); ctx.closePath(); ctx.fill();
        ctx.fillStyle = look.c1;
        ctx.beginPath(); ctx.moveTo(-2, -3); ctx.bezierCurveTo(-11, -44, -44, -42, -36, -19); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-3, 0); ctx.bezierCurveTo(-22, -2, -32, 3, -25, 7); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff';
        for (const [x, y] of [[-30, -30], [-22, -36], [-36, -22]]) ellipse(ctx, x, y, 2.2, 2.2);
        break;
      case 'sail': {
        ctx.restore(); ctx.save();
        ctx.translate(0, -30);
        ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(-6, -14); ctx.moveTo(0, 8); ctx.lineTo(10, -14); ctx.stroke();
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(30, -12);
        ctx.quadraticCurveTo(-8, -40, -56, -24);
        ctx.quadraticCurveTo(-14, -22, 30, -12);
        ctx.closePath();
        ctx.clip();
        for (let i = 0; i < 9; i++) {
          ctx.fillStyle = i % 2 ? look.c2 : look.c1;
          ctx.fillRect(-56 + i * 10, -45, 10, 40);
        }
        ctx.restore();
        ctx.strokeStyle = '#8a2a1a'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(30, -12); ctx.quadraticCurveTo(-8, -40, -56, -24); ctx.stroke();
        break;
      }
      case 'big':
        ctx.fillStyle = look.color;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-16, -34, -50, -30);
        for (let i = 0; i < 6; i++) { ctx.lineTo(-62 + i * 6, -22 + i * 2.5); ctx.lineTo(-48 + i * 7, -22 + i * 3.5); }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = look.light;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8, -18, -22, -22); ctx.quadraticCurveTo(-14, -8, 0, 0); ctx.fill();
        break;
    }
    ctx.restore();
  }

  // ---------- raketten ----------
  function flame(ctx, x, size, t) {
    const fl = size + Math.sin(t * 40) * 4;
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath(); ctx.moveTo(x, -5); ctx.lineTo(x - fl, 0); ctx.lineTo(x, 5); ctx.fill();
    ctx.fillStyle = '#ffe066';
    ctx.beginPath(); ctx.moveTo(x, -3); ctx.lineTo(x - fl * 0.55, 0); ctx.lineTo(x, 3); ctx.fill();
  }

  // Raket getekend rond (0,0); drawRocket zet hem op Leeuwtjes rug.
  function rocketShape(ctx, look, boosting, t) {
    switch (look.type) {
      case 'coconut':
        if (boosting) flame(ctx, -10, 16, t);
        ctx.fillStyle = '#7a4e2a'; ellipse(ctx, 0, 0, 11, 8);
        ctx.strokeStyle = '#5a3818'; ctx.lineWidth = 1;
        ctx.beginPath(); for (let i = 0; i < 4; i++) { ctx.moveTo(-6 + i * 4, -7); ctx.lineTo(-4 + i * 4, 7); } ctx.stroke();
        ctx.fillStyle = '#3a2412'; ellipse(ctx, 9, -2, 1.3, 1.3); ellipse(ctx, 9, 2, 1.3, 1.3);
        break;
      case 'bamboo':
        if (boosting) flame(ctx, -14, 12, t);
        ctx.fillStyle = '#b8c25a';
        ctx.beginPath(); ctx.roundRect(-14, -4.5, 30, 9, 3); ctx.fill();
        ctx.fillStyle = '#8a9440';
        for (const x of [-6, 4]) ctx.fillRect(x, -4.5, 2, 9);
        ctx.fillStyle = '#6d8f3a';
        ctx.beginPath(); ctx.moveTo(10, -4); ctx.quadraticCurveTo(16, -14, 22, -10); ctx.quadraticCurveTo(16, -8, 10, -4); ctx.fill();
        break;
      case 'firework': {
        const cols = ['#d93a3a', '#3a7ad9', '#f5c03b'];
        for (let i = 0; i < 3; i++) {
          ctx.save(); ctx.translate(0, (i - 1) * 6);
          if (boosting) flame(ctx, -12, 12 + i * 3, t + i);
          ctx.fillStyle = cols[i];
          ctx.fillRect(-12, -3, 22, 6);
          ctx.fillStyle = '#fff'; ctx.fillRect(-3, -3, 3, 6);
          ctx.fillStyle = '#333';
          ctx.beginPath(); ctx.moveTo(10, -3); ctx.lineTo(15, 0); ctx.lineTo(10, 3); ctx.fill();
          ctx.restore();
        }
        break;
      }
      case 'bottle':
        if (boosting) {
          ctx.fillStyle = 'rgba(230,200,255,0.9)';
          for (let i = 0; i < 5; i++) ellipse(ctx, -16 - i * 5 - Math.sin(t * 30 + i) * 2, Math.sin(t * 20 + i * 2) * 3, 3 + i * 0.6, 3 + i * 0.6);
        }
        ctx.fillStyle = look.color;
        ctx.beginPath(); ctx.roundRect(-14, -6.5, 22, 13, 5); ctx.fill();
        ctx.fillRect(8, -3, 7, 6);
        ctx.fillStyle = '#fff'; ctx.fillRect(-8, -3, 10, 6);
        ctx.fillStyle = look.color; ctx.font = 'bold 5px sans-serif'; ctx.fillText('BB', -6, 2);
        break;
      case 'tube': {
        const len = look.len;
        if (boosting) flame(ctx, -len / 2, 16 + len * 0.3, t);
        ctx.fillStyle = look.color;
        ctx.beginPath(); ctx.roundRect(-len / 2, -5.5, len, 11, 5); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(-2, -5.5, 3, 11);
        ctx.fillStyle = look.tip;
        ctx.beginPath(); ctx.moveTo(len / 2, -5.5); ctx.lineTo(len / 2 + 6, 0); ctx.lineTo(len / 2, 5.5); ctx.fill();
        break;
      }
    }
  }

  function drawRocket(ctx, look, boosting, t) {
    if (!look || look.type === 'none') return;
    ctx.save();
    ctx.translate(-8, -32);
    rocketShape(ctx, look, boosting, t);
    ctx.fillStyle = '#4a3020'; // riempje
    ctx.fillRect(4, -5.5, 3, 18);
    ctx.restore();
  }

  // ---------- hoofddeksels ----------
  function drawHat(ctx, sk, hx, hy) {
    if (sk.hat === 'goggles') {
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(hx - 12, hy - 11, 24, 3);
      goggles(ctx, hx, hy - 10);
    } else if (sk.hat === 'cap') {
      ctx.fillStyle = '#7a4b26';
      ctx.beginPath(); ctx.arc(hx, hy - 2, 15, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill();
      ellipse(ctx, hx - 12, hy + 2, 4, 8, 0.2); // oorflap
      ctx.strokeStyle = '#5a361a'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(hx - 2, hy - 17); ctx.lineTo(hx - 3, hy - 4); ctx.stroke();
      goggles(ctx, hx + 2, hy - 13);
    } else if (sk.hat === 'flower') {
      const fx = hx + 7, fy = hy - 15;
      ctx.fillStyle = '#ff7fb0';
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ellipse(ctx, fx + Math.cos(a) * 4, fy + Math.sin(a) * 4, 3.4, 3.4); }
      ctx.fillStyle = '#ffd23f'; ellipse(ctx, fx, fy, 2.6, 2.6);
    } else if (sk.hat === 'helmet') {
      ctx.fillStyle = '#e03a2f';
      ctx.beginPath(); ctx.arc(hx + 1, hy - 1, 15.5, Math.PI * 0.95, Math.PI * 2.02); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(hx - 13, hy - 9, 27, 3);
      ctx.fillStyle = 'rgba(120,200,240,0.65)';
      ctx.beginPath(); ctx.moveTo(hx + 2, hy - 6); ctx.quadraticCurveTo(hx + 18, hy - 8, hx + 17, hy + 1); ctx.lineTo(hx + 2, hy + 1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ellipse(ctx, hx - 5, hy - 10, 4, 2, -0.3);
    }
  }
  function goggles(ctx, x, y) {
    ctx.fillStyle = '#4a3020';
    ellipse(ctx, x - 1, y, 4.5, 4); ellipse(ctx, x + 8, y - 0.5, 4.5, 4);
    ctx.fillStyle = '#9fd8ef';
    ellipse(ctx, x - 1, y, 3, 2.6); ellipse(ctx, x + 8, y - 0.5, 3, 2.6);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ellipse(ctx, x - 2, y - 1, 1, 0.8); ellipse(ctx, x + 7, y - 1.5, 1, 0.8);
  }

  // Gedeelde onderdelen, zodat elk leeuwontwerp dezelfde spullen kan dragen.
  KH.lionParts = { ellipse, drawSled, drawWings, drawRocket, rocketShape, goggles }; // gear-ink.js vervangt sleeën, vliegers en raketten

  // Ontwerp van Leeuwtje: KH.config.lionDesign (stoerCartoon uit lion-sketch2.js, klassiek hieronder als reserve).
  KH.lionDesigns = KH.lionDesigns || {};

  // o: { t, sled, wings, rocket (looks), boosting, fast, crashed }
  KH.drawLionFigure = function (ctx, o) {
    const design = KH.lionDesigns[KH.config.lionDesign] || KH.lionDesigns.klassiek;
    design.draw(ctx, o);
    // lading hangt onder de buik (alleen als hij meegegeven is: in de lucht)
    if (o.payloads && KH.lionParts.drawPayloads) KH.lionParts.drawPayloads(ctx, o.payloads, o.t || 0);
    else if (o.payload && KH.lionParts.drawPayload) KH.lionParts.drawPayload(ctx, o.payload, o.t || 0, o.payloadLeft);
    if (o.chuteOpen && KH.lionParts.drawChuteOpen) KH.lionParts.drawChuteOpen(ctx, o.t || 0);
  };

  // Ontwerp 1: het huidige Leeuwtje
  KH.lionDesigns.klassiek = { name: 'Klassiek', desc: 'Het huidige Leeuwtje: rond lijf, kleine manenkrans, vliegbril en sjaal.', draw(ctx, o) {
    const t = o.t || 0;
    const sk = o.skin || DEFAULT_SKIN;
    drawWings(ctx, o.wings, t, true);

    // staart
    const wag = Math.sin(t * 5) * 4;
    ctx.strokeStyle = sk.fur; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22, -16); ctx.quadraticCurveTo(-36, -14, -40, -26 + wag); ctx.stroke();
    ctx.fillStyle = sk.mane; ellipse(ctx, -41, -28 + wag, 4.5, 5.5, 0.3);

    // pootjes (ingetrokken)
    ctx.fillStyle = sk.furDark;
    ellipse(ctx, -14, -3, 6, 4); ellipse(ctx, 12, -3, 6, 4);
    ctx.fillStyle = sk.fur;
    ellipse(ctx, -8, -2, 6, 4); ellipse(ctx, 18, -2, 6, 4);

    drawSled(ctx, o.sled);

    // lijf
    ctx.fillStyle = sk.fur; ellipse(ctx, 0, -14, 24, 13);
    ctx.fillStyle = sk.cream; ellipse(ctx, 3, -8, 15, 6);

    drawRocket(ctx, o.rocket, o.boosting, t);

    // sjaaltje dat wappert
    const flutter = Math.sin(t * 14) * 3;
    ctx.fillStyle = sk.scarf;
    ctx.beginPath(); ctx.moveTo(10, -28); ctx.quadraticCurveTo(-4, -30 + flutter, -14, -34 + flutter * 1.5);
    ctx.lineTo(-12, -28 + flutter); ctx.quadraticCurveTo(-2, -24, 10, -22); ctx.fill();
    ctx.beginPath(); ctx.roundRect(8, -29, 12, 8, 3); ctx.fill();

    // hoofd: kleine manenkrans (hij is nog jong)
    const hx = 24, hy = -27;
    ctx.fillStyle = sk.mane;
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      ellipse(ctx, hx + Math.cos(a) * 13, hy + Math.sin(a) * 12, 5.5, 5.5);
    }
    ctx.fillStyle = sk.fur; ellipse(ctx, hx - 9, hy - 12, 5.5, 5.5); ellipse(ctx, hx + 6, hy - 14, 5.5, 5.5);
    ctx.fillStyle = '#e9b8a0'; ellipse(ctx, hx - 9, hy - 12, 3, 3); ellipse(ctx, hx + 6, hy - 14, 3, 3);
    ctx.fillStyle = sk.fur; ellipse(ctx, hx, hy, 14, 13);
    ctx.fillStyle = sk.cream; ellipse(ctx, hx + 8, hy + 5, 8, 6);
    ctx.fillStyle = 'rgba(240,120,100,0.35)'; ellipse(ctx, hx - 3, hy + 5, 3.5, 2.5);

    // ogen (wijder open als hij snel gaat of botst)
    const big = o.fast || o.crashed ? 1.2 : 1;
    ctx.fillStyle = '#fff';
    ellipse(ctx, hx + 2, hy - 2, 4 * big, 4.5 * big); ellipse(ctx, hx + 10, hy - 2, 3.6 * big, 4.2 * big);
    ctx.fillStyle = INK;
    if (o.crashed) {
      ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
      for (const ex of [hx + 2, hx + 10]) {
        ctx.beginPath(); ctx.moveTo(ex - 2, hy - 4); ctx.lineTo(ex + 2, hy); ctx.moveTo(ex + 2, hy - 4); ctx.lineTo(ex - 2, hy); ctx.stroke();
      }
    } else {
      ellipse(ctx, hx + 3.2, hy - 1.5, 2.3, 2.7); ellipse(ctx, hx + 11, hy - 1.5, 2.1, 2.5);
      ctx.fillStyle = '#fff'; ellipse(ctx, hx + 3.8, hy - 2.6, 0.9, 0.9); ellipse(ctx, hx + 11.6, hy - 2.6, 0.8, 0.8);
    }
    ctx.fillStyle = '#5a2e1e';
    ctx.beginPath(); ctx.moveTo(hx + 12, hy + 2); ctx.lineTo(hx + 17, hy + 2); ctx.lineTo(hx + 14.5, hy + 5); ctx.fill();
    ctx.strokeStyle = '#5a2e1e'; ctx.lineWidth = 1.1;
    if (o.boosting || o.crashed) {
      ctx.fillStyle = '#7a2b2b'; ellipse(ctx, hx + 13.5, hy + 8.5, 2.2, 2.6);
    } else {
      ctx.beginPath(); ctx.moveTo(hx + 14.5, hy + 5); ctx.quadraticCurveTo(hx + 13, hy + 9, hx + 10, hy + 8); ctx.stroke();
    }

    drawHat(ctx, sk, hx, hy);
    drawWings(ctx, o.wings, t, false);
  } };

  // Tekent Leeuwtje met zijn middelpunt op de huidige oorsprong (draaipunt in het midden).
  KH.drawLionCentered = function (ctx, o) {
    ctx.save();
    ctx.translate(-CX, -CY);
    KH.drawLionFigure(ctx, o);
    ctx.restore();
  };

  function fitCanvas(canvas) {
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }

  // Leeuwtje in een los canvas (winkel).
  KH.drawLionPreview = function (canvas, looks, t = 0, boosting = false) {
    const { ctx, w, h } = fitCanvas(canvas);
    // breedte: Leeuwtje zelf, plus de (grote) vlieger naar achteren
    const P = KH.lionParts, wl = looks && looks.wings && looks.wings.type !== 'none' ? looks.wings : null;
    const left = wl ? Math.min(-76, P.wingX(8 - wl.len - (wl.tail ? 16 : 0), wl) - 6) : -76;
    const right = wl ? Math.max(64, P.wingX(8, wl) + 6) : 64;
    // hoogte: standaard y = -71 … 19, hoger als de vlieger erboven uitsteekt
    const top = wl && P.wingTop ? Math.min(-71, P.wingTop(wl) - 4) : -71, bottom = 19;
    const k = Math.min(w / (right - left), h / (bottom - top));
    ctx.save();
    ctx.translate(w / 2 - ((left + right) / 2) * k, h / 2 - ((top + bottom) / 2) * k);
    ctx.scale(k, k);
    KH.drawLionFigure(ctx, { t, ...looks, boosting });
    ctx.restore();
  };

  // Alleen het item zelf (catalogus). Box = [midden x, midden y, breedte, hoogte] in ontwerp-eenheden.
  KH.drawItemPreview = function (canvas, cat, look, t = 0) {
    const { ctx, w, h } = fitCanvas(canvas);
    if (cat !== 'skin' && (!look || look.type === 'none')) {
      ctx.fillStyle = '#c9b48f';
      ctx.font = `${Math.round(h * 0.35)}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('—', w / 2, h / 2);
      return;
    }
    let box, draw;
    if (cat === 'sled') { box = [2, 2, 70, 24]; draw = () => KH.lionParts.drawSled(ctx, look); }
    else if (cat === 'rocket') { box = [-10, 0, 70, 30]; draw = () => KH.lionParts.rocketShape(ctx, look, true, t); }
    else if (cat === 'payload') { box = [0, -2, 36, 30]; draw = () => KH.lionParts.payloadShape(ctx, look, t); }
    else if (cat === 'wings') {
      // vlieger: alleen de vleugel (met staartje), passend in het plaatje
      const P = KH.lionParts, span = (look.len || 60) + (look.tail ? 16 : 0);
      const x0 = P.wingX(8 - span, look), x1 = P.wingX(8, look);
      const top = P.wingTop ? Math.min(-70, P.wingTop(look) - 3) : -70, bottom = -34;
      box = [(x0 + x1) / 2, (top + bottom) / 2, x1 - x0 + 12, bottom - top];
      draw = () => KH.lionParts.drawWings(ctx, look, 0, false);
    } else { box = [2, -22, 100, 60]; draw = () => KH.drawLionFigure(ctx, { t }); }
    const k = Math.min(w / box[2], h / box[3]) * 0.85;
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(k, k);
    ctx.translate(-box[0], -box[1]);
    draw();
    ctx.restore();
  };
})();
