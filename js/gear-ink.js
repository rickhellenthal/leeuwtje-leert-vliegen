// Alle spullen (sleeën, vliegers, raketten) in dezelfde inktstijl als Leeuwtje:
// één dikke, strakke inktlijn om elke vorm, volle kleuren en een egaal schaduwvlak.
// Vervangt de tekenfuncties in KH.lionParts; maten en plekken blijven gelijk aan lion.js.
(function () {
  const { rng, shape, line, hatch, ellipsePts } = KH.sketchKit;
  const P = KH.lionParts;
  const STYLE = { ink: '#1d140e', lw: 1.5, j: 0.3, passes: 1, cel: true };
  const pen = (seed, t = 0) => ({ r: rng(seed * 53 + (Math.floor(t * 6) % 3)), style: STYLE });

  // ---- hulpjes om vormen als puntenlijst te maken ----
  // (de tekenhulp rondt alles af; een dubbel punt geeft een scherpe hoek)
  const sharp = (p) => [p, p];
  function quad(p0, c, p1, n = 8) {
    const pts = [];
    for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t;
      pts.push([u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]]);
    }
    return pts;
  }
  function bez(p0, c1, c2, p1, n = 12) {
    const pts = [];
    for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t;
      pts.push([
        u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
        u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
      ]);
    }
    return pts;
  }
  // rechthoek met afgeronde hoeken (r = hoe rond)
  function rrect(x, y, w, h, r) {
    return [
      [x + r, y], [x + w - r, y], [x + w, y], [x + w, y + r], [x + w, y + h - r], [x + w, y + h],
      [x + w - r, y + h], [x + r, y + h], [x, y + h], [x, y + h - r], [x, y + r], [x, y],
    ];
  }
  // dikke lijn met inktrand (lopers, stokjes)
  function inkStroke(ctx, pts, width, color) {
    const draw = () => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = STYLE.ink; ctx.lineWidth = width + STYLE.lw * 2; draw(); ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = width; draw(); ctx.stroke();
  }
  const shade = (ctx, S, pts, fromY) => hatch(ctx, S, pts, fromY);
  const shine = (ctx, S, pts) => shape(ctx, S, pts, 'rgba(255,255,255,0.45)', { ink: false });

  // ---------- sleeën (onder Leeuwtjes buik, y = 0 is de buik) ----------
  function drawSled(ctx, look) {
    if (!look || look.type === 'none') return;
    const S = pen(look.type.length * 7 + 3);
    if (look.type === 'shell') {
      // schildpadschild: bolle onderkant, platte bovenkant met rand
      const body = flat([sharp([-26, 0]), ...quad([-26, 0], [-24, 12], [0, 10], 8), ...quad([0, 10], [24, 12], [26, 0], 8), sharp([26, 0])]);
      shape(ctx, S, body, look.color);
      shade(ctx, S, body, 5.5);
      for (const [x, y, w] of [[-14, 4, 6], [0, 5, 7], [14, 4, 6]]) {
        shape(ctx, S, ellipsePts(x, y, w, 2.8, 0, 8), look.spot, { lw: 0.9 });
      }
      shape(ctx, S, rrect(-27, -1.5, 54, 3, 1.4), '#8a6a3a', { lw: 1.1 }); // rand
      return;
    }
    if (look.type === 'cushion') {
      const body = ellipsePts(0, 3, 28, 6.5, 0, 22);
      shape(ctx, S, body, look.color);
      shade(ctx, S, body, 5);
      shine(ctx, S, ellipsePts(-8, 0.6, 10, 1.8, 0, 10));
      for (const x of [-16, 0, 16]) shape(ctx, S, ellipsePts(x, 3.2, 1.5, 1.2, 0, 6), look.dark, { lw: 0.7 });
      // kwastjes op de hoeken
      for (const x of [-28, 28]) shape(ctx, S, flat([sharp([x, 2.5]), sharp([x + Math.sign(x) * 4, 0]), sharp([x + Math.sign(x) * 4.5, 5])]), '#ffd23f', { lw: 0.8 });
      return;
    }
    // board: plank, met lopers en een krul als het een echte slee is
    if (look.curl) {
      // steuntjes tussen plank en loper
      for (const x of [-16, 0, 16]) inkStroke(ctx, [[x, 3], [x, 6.5]], 1.4, look.dark);
      const runner = [[-26, 7], [22, 7]];
      for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 - (i / 8) * Math.PI; runner.push([22 + Math.cos(a) * 6, 1 + Math.sin(a) * 6]); }
      runner.push([19, -3]);
      inkStroke(ctx, runner, 2, look.dark);
    }
    const plank = rrect(-24, -1.5, 48, 5.5, 2);
    shape(ctx, S, plank, look.color);
    shade(ctx, S, plank, 2);
    if (!look.curl) { // ruwe schors
      line(ctx, S, [[-19, 0], [-15, 2.5]], 0.7); line(ctx, S, [[-8, 0.5], [-3, 2.8]], 0.7);
      line(ctx, S, [[3, 0], [8, 2.5]], 0.7); line(ctx, S, [[13, 0.5], [18, 2.8]], 0.7);
    }
    if (look.stripe) shape(ctx, S, rrect(-12, -0.4, 16, 2, 0.8), look.stripe, { ink: false });
    if (look.fin) shape(ctx, S, flat([sharp([-23, -1.5]), sharp([-32, -10]), sharp([-27, -10]), sharp([-16, -1.5])]), look.fin);
  }

  // ---------- vliegers: een stijve vleugel op stokjes boven Leeuwtjes rug (zijaanzicht) ----------
  // look: { type: 'glider', skin, len, color, dark, c1, c2, light, tail }
  // Achter het lijf (back = true) komen de stokjes, vóór het lijf de vleugel zelf.
  const GLIDE_Y = -47;      // hoogte van de vleugel boven de buik
  const MOUNT = [[-16, -20], [-3, -21]]; // waar de stokjes op de rug staan
  function wingShape(look) {
    const L = look.len, front = 8, back = front - L;
    const th = 4 + L * 0.055, camber = L * 0.05;
    const up = [], low = [];
    const n = 16;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const x = front - u * L;
      const c = GLIDE_Y - camber * Math.sin(Math.PI * u);
      const f = 2.3 * Math.sqrt(u) * (1 - u) + (u === 0 ? 0 : 0.02);
      up.push([x, c - th * f]);
      low.push([x, c + th * 0.55 * f]);
    }
    return { pts: flat([sharp(up[0]), ...up.slice(1, -1), sharp(up[n]), ...low.slice(1, -1).reverse()]), up, low, front, back, th };
  }
  function clipTo(ctx, pts) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip(); }

  function drawWings(ctx, look, t, back) {
    if (!look || look.type === 'none') return;
    const S = pen((look.skin || 'x').length * 11 + look.len, t);
    const W = wingShape(look);
    const sway = Math.sin(t * 3) * 0.6; // vleugel deint heel licht mee
    ctx.save();
    ctx.translate(0, sway);
    if (back) {
      // stokjes van de rug naar de vleugel (en een staartje bij de grote vliegers)
      const frame = look.frame || '#7a5a3a';
      for (const [mx, my] of MOUNT) inkStroke(ctx, [[mx, my - sway], [mx + 3, GLIDE_Y + 1]], 1.4, frame);
      ctx.restore();
      return;
    }
    if (look.tail) {
      // staartboom met een klein staartvlak achter de vleugel
      const tx = W.back - 10;
      inkStroke(ctx, [[W.back + 8, GLIDE_Y + 1], [tx, GLIDE_Y - 1]], 1.3, look.frame || '#7a5a3a');
      shape(ctx, S, flat([sharp([tx + 5, GLIDE_Y - 1]), sharp([tx - 2, GLIDE_Y - 10]), sharp([tx - 6, GLIDE_Y - 9]), sharp([tx - 3, GLIDE_Y])]), look.dark);
    }
    const pts = W.pts;
    shape(ctx, S, pts, look.color);
    ctx.save();
    clipTo(ctx, pts);
    const L = look.len;
    switch (look.skin) {
      case 'leaf': // groot blad over een stokje: nerf in het midden, zijnerven schuin
        line(ctx, S, W.up.map(([x], i) => [x, (W.up[i][1] + W.low[i][1]) / 2]), 0.9);
        for (let x = W.front - 8; x > W.back + 4; x -= 7) line(ctx, S, [[x, GLIDE_Y - 3], [x - 5, GLIDE_Y - 8]], 0.6);
        break;
      case 'palm': // palmbladeren: veel schuine strepen
        ctx.strokeStyle = look.dark; ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let x = W.front; x > W.back - 10; x -= 3) { ctx.moveTo(x, GLIDE_Y + 4); ctx.lineTo(x - 6, GLIDE_Y - 10); }
        ctx.stroke();
        break;
      case 'feather': // witte veren: rijen schubbetjes
        ctx.strokeStyle = look.dark; ctx.lineWidth = 0.7;
        for (let r = 0; r < 2; r++) {
          ctx.beginPath();
          for (let x = W.front - 4 - r * 3; x > W.back; x -= 6) { ctx.moveTo(x, GLIDE_Y - 2 + r * 3); ctx.arc(x - 3, GLIDE_Y - 2 + r * 3, 3, 0, Math.PI); }
          ctx.stroke();
        }
        break;
      case 'butterfly': // oranje met een zwarte rand en witte stippen
        ctx.fillStyle = look.c2;
        ctx.beginPath(); ctx.rect(W.back - 2, GLIDE_Y - 20, 14, 30); ctx.fill();
        ctx.beginPath(); ctx.rect(W.back - 2, GLIDE_Y + 0.8, L + 4, 6); ctx.fill();
        ctx.strokeStyle = look.c2; ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = W.front - 10; x > W.back + 14; x -= 9) { ctx.moveTo(x, GLIDE_Y + 1); ctx.lineTo(x - 6, GLIDE_Y - 6); }
        ctx.stroke();
        ctx.fillStyle = '#fff';
        for (let x = W.back + 3; x < W.back + 12; x += 4.5) { ctx.beginPath(); ctx.arc(x, GLIDE_Y - 2, 1.2, 0, Math.PI * 2); ctx.fill(); }
        break;
      case 'stripes': // gestreept zeildoek
        for (let i = 0, x = W.back - 4; x < W.front + 4; i++, x += 9) { ctx.fillStyle = i % 2 ? look.c2 : look.c1; ctx.fillRect(x, GLIDE_Y - 20, 9, 30); }
        break;
      case 'vulture': // bruine gierenveren met een lichte voorrand
        ctx.fillStyle = look.light;
        ctx.beginPath(); ctx.rect(W.front - 14, GLIDE_Y - 20, 20, 30); ctx.fill();
        ctx.strokeStyle = look.dark; ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (let x = W.front - 16; x > W.back; x -= 6) { ctx.moveTo(x, GLIDE_Y + 3); ctx.lineTo(x - 7, GLIDE_Y - 5); }
        ctx.stroke();
        break;
    }
    ctx.restore();
    shade(ctx, S, pts, GLIDE_Y + 0.5);
    shine(ctx, S, W.up.slice(2, 10).map(([x, y]) => [x, y + 1.2]).concat(W.up.slice(2, 10).reverse().map(([x, y]) => [x, y + 2.2])));
    shape(ctx, S, pts, null); // inktrand nog een keer over het patroon
    // klemmetjes waar de stokjes de vleugel vasthouden
    for (const [mx] of MOUNT) shape(ctx, S, rrect(mx + 1.5, GLIDE_Y - 0.5, 3.5, 2.6, 0.8), look.frame || '#7a5a3a', { lw: 0.9 });
    ctx.restore();
  }
  // sharp()-paren en losse punten tot één lijst
  function flat(list) {
    const out = [];
    for (const p of list) {
      if (Array.isArray(p[0])) out.push(p[0], p[1]);
      else out.push(p);
    }
    return out;
  }

  // ---------- raketten (rond (0,0), neus naar rechts) ----------
  function flame(ctx, S, x, size, t, y = 0) {
    const fl = size + Math.sin(t * 40) * 4;
    shape(ctx, S, flat([sharp([x, y - 5]), [x - fl * 0.5, y - 4], sharp([x - fl, y]), [x - fl * 0.5, y + 4], sharp([x, y + 5])]), '#ff7a1a', { lw: 1 });
    shape(ctx, S, flat([sharp([x, y - 3]), sharp([x - fl * 0.55, y]), sharp([x, y + 3])]), '#ffe066', { ink: false });
  }

  function rocketShape(ctx, look, boosting, t) {
    const S = pen(look.type.length * 17, t);
    switch (look.type) {
      case 'coconut': {
        if (boosting) flame(ctx, S, -10, 16, t);
        const nut = ellipsePts(0, 0, 11, 8, 0, 18);
        shape(ctx, S, nut, '#7a4e2a');
        shade(ctx, S, nut, 2.5);
        for (let i = 0; i < 4; i++) line(ctx, S, [[-6 + i * 4, -6], [-4 + i * 4, 6]], 0.6);
        for (const [x, y] of [[8.5, -2.5], [8.5, 2.5], [10, 0]]) shape(ctx, S, ellipsePts(x, y, 1.2, 1.2, 0, 6), '#2a1810', { ink: false });
        line(ctx, S, [[-11, 0], [-14, -3], [-16, -1]], 0.8); // lontje
        break;
      }
      case 'bamboo': {
        if (boosting) flame(ctx, S, -14, 12, t);
        const tube = rrect(-14, -4.5, 30, 9, 3);
        shape(ctx, S, tube, '#b8c25a');
        shade(ctx, S, tube, 1.5);
        for (const x of [-6, 4]) line(ctx, S, [[x, -4.5], [x, 4.5]], 1.1);
        shape(ctx, S, flat([sharp([10, -4]), ...quad([10, -4], [16, -14], [22, -10], 5), ...quad([22, -10], [16, -8], [10, -4], 5)]), '#6d8f3a', { lw: 1 });
        break;
      }
      case 'firework': {
        const cols = ['#d93a3a', '#3a7ad9', '#f5c03b'];
        for (let i = 0; i < 3; i++) {
          const y = (i - 1) * 6;
          if (boosting) flame(ctx, S, -12, 12 + i * 3, t + i, y);
          const tube = rrect(-12, y - 3, 22, 6, 1);
          shape(ctx, S, tube, cols[i], { lw: 1.1 });
          shape(ctx, S, rrect(-4, y - 3, 3, 6, 0.5), '#fff', { ink: false });
          shape(ctx, S, flat([sharp([10, y - 3.2]), sharp([16, y]), sharp([10, y + 3.2])]), '#3a3a3a', { lw: 1 });
        }
        break;
      }
      case 'bottle': {
        if (boosting) {
          for (let i = 0; i < 5; i++) {
            const r = 3 + i * 0.6;
            shape(ctx, S, ellipsePts(-16 - i * 5 - Math.sin(t * 30 + i) * 2, Math.sin(t * 20 + i * 2) * 3, r, r, 0, 8), 'rgba(230,200,255,0.9)', { lw: 0.8 });
          }
        }
        const body = flat([[-14, -6.5], [6, -6.5], sharp([8, -3]), sharp([15, -3]), sharp([15, 3]), sharp([8, 3]), [6, 6.5], [-14, 6.5]]);
        shape(ctx, S, body, look.color);
        shade(ctx, S, body, 2);
        shine(ctx, S, rrect(-12, -5, 14, 1.6, 0.8));
        shape(ctx, S, rrect(-9, -3, 11, 6, 1), '#fff', { lw: 0.8 });
        ctx.fillStyle = look.color; ctx.font = 'bold 4.5px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('BB', -3.5, 0.3);
        shape(ctx, S, rrect(15, -2.5, 3, 5, 1), '#c9a070', { lw: 0.9 }); // kurk
        break;
      }
      case 'tube': {
        const len = look.len;
        if (boosting) flame(ctx, S, -len / 2 - 2, 16 + len * 0.3, t);
        // vinnen achteraan
        const finCol = look.tip === '#333' ? '#d7362b' : look.tip;
        for (const k of [-1, 1]) shape(ctx, S, flat([sharp([-len / 2 + 2, 5 * k]), sharp([-len / 2 - 3, 11 * k]), sharp([-len / 2 + 7, 5 * k])]), finCol);
        const body = rrect(-len / 2, -5.5, len, 11, 4);
        shape(ctx, S, body, look.color);
        shade(ctx, S, body, 2);
        shine(ctx, S, rrect(-len / 2 + 3, -4, len - 8, 1.6, 0.8));
        shape(ctx, S, rrect(-2, -5.5, 3, 11, 0.5), '#fff', { lw: 0.8 });
        shape(ctx, S, flat([sharp([len / 2 - 1, -5.5]), [len / 2 + 4, -3], sharp([len / 2 + 7, 0]), [len / 2 + 4, 3], sharp([len / 2 - 1, 5.5])]), look.tip);
        shape(ctx, S, rrect(-len / 2 - 3, -3.5, 3.5, 7, 1), '#555', { lw: 1 }); // uitlaat
        break;
      }
    }
  }

  function drawRocket(ctx, look, boosting, t) {
    if (!look || look.type === 'none') return;
    ctx.save();
    ctx.translate(-8, -32);
    rocketShape(ctx, look, boosting, t);
    shape(ctx, pen(5), rrect(4, -5.5, 3, 18, 1), '#4a3020', { lw: 1 }); // riempje
    ctx.restore();
  }

  Object.assign(P, { drawSled, drawWings, drawRocket, rocketShape });
})();
