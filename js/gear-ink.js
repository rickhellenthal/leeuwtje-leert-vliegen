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

  // ---------- vliegers (op de rug, naar achteren) ----------
  function drawWings(ctx, look, t, back) {
    if (!look || look.type === 'none') return;
    if (look.type === 'sail' && back) return;
    const S = pen(look.type.length * 11 + (back ? 5 : 0), t);
    const flap = look.type === 'sail' ? 0 : Math.sin(t * 6) * 0.08;
    ctx.save();
    if (look.type === 'sail') ctx.translate(0, -30);
    else {
      ctx.translate(-2, -24);
      ctx.rotate(-0.35 + flap + (back ? -0.25 : 0));
    }
    if (back) ctx.filter = 'brightness(0.78)'; // achterste vleugel iets donkerder

    switch (look.type) {
      case 'leaf': {
        const leaf = [sharp([0, 0]), ...quad([0, 0], [-18, -26], [-44, -18], 10), sharp([-44, -18]), ...quad([-44, -18], [-24, -4], [0, 0], 10)];
        const pts = flat(leaf);
        shape(ctx, S, pts, look.color);
        shade(ctx, S, pts, -12);
        line(ctx, S, [[0, 0], ...quad([0, 0], [-20, -14], [-40, -17], 6)], 1);
        for (const f of [0.3, 0.5, 0.7]) {
          const x = -40 * f, y = -15 * f - 1;
          line(ctx, S, [[x, y], [x - 6, y - 6]], 0.7); line(ctx, S, [[x, y], [x - 6, y + 3]], 0.7);
        }
        // touwtje
        line(ctx, S, [[0, 0], [4, 6]], 0.8);
        break;
      }
      case 'palm': {
        // eerst de blaadjes, dan de steel erover
        for (let i = 1; i < 10; i++) {
          const f = i / 10;
          const px = -52 * f, py = -22 * Math.sin(f * Math.PI * 0.8) - 4 * f;
          for (const [dx, dy] of [[-6, -9], [-7, 5]]) {
            const tip = [px + dx, py + dy];
            const nx = -dy * 0.14, ny = dx * 0.14;
            shape(ctx, S, flat([sharp([px, py]), [px + dx * 0.5 + nx, py + dy * 0.5 + ny], sharp(tip), [px + dx * 0.5 - nx, py + dy * 0.5 - ny]]), look.color, { lw: 0.8 });
          }
        }
        inkStroke(ctx, [[0, 0], ...quad([0, 0], [-24, -22], [-52, -18], 10)], 1.6, look.dark);
        break;
      }
      case 'feather': {
        const pts = [sharp([0, 0]), ...quad([0, 0], [-10, -30], [-48, -26], 10)];
        let prev = [-48, -26];
        for (let i = 0; i < 5; i++) {
          const end = [-40 + i * 9, -16 + i * 3.5];
          pts.push(...quad(prev, [-44 + i * 8, -14 + i * 2], end, 4), sharp(end));
          prev = end;
        }
        const p = flat(pts);
        shape(ctx, S, p, look.color);
        shade(ctx, S, p, -14);
        // schacht en veertjes
        line(ctx, S, [[0, 0], ...quad([0, 0], [-14, -20], [-42, -23], 6)], 0.9);
        for (let i = 0; i < 5; i++) line(ctx, S, [[-12 - i * 6, -13 - i * 1.6], [-16 - i * 6, -6 - i * 1.2]], 0.6);
        break;
      }
      case 'butterfly': {
        const top = flat([sharp([0, 0]), ...bez([0, 0], [-10, -50], [-50, -46], [-40, -18], 14)]);
        const low = flat([sharp([0, 0]), ...bez([0, 0], [-20, -3], [-36, 4], [-27, 13], 10), ...bez([-27, 13], [-18, 18], [-6, 8], [0, 0], 8)]);
        shape(ctx, S, low, look.c2);
        shape(ctx, S, top, look.c2);
        shape(ctx, S, flat([sharp([-3, -3]), ...bez([-3, -3], [-11, -42], [-42, -40], [-35, -19], 12)]), look.c1, { ink: false });
        shape(ctx, S, flat([sharp([-3, 1]), ...bez([-3, 1], [-18, -1], [-31, 5], [-24, 10], 8), ...bez([-24, 10], [-16, 13], [-7, 7], [-3, 1], 6)]), look.c1, { ink: false });
        line(ctx, S, [[-4, -6], [-22, -26]], 0.7); line(ctx, S, [[-6, -4], [-30, -20]], 0.7); // adertjes
        for (const [x, y, r] of [[-30, -32, 2.4], [-22, -38, 2], [-37, -24, 1.8]]) shape(ctx, S, ellipsePts(x, y, r, r, 0, 8), '#fff', { lw: 0.8 });
        break;
      }
      case 'sail': {
        // stokjes naar Leeuwtjes rug
        inkStroke(ctx, [[0, 8], [-6, -14]], 1.2, '#7a5a3a');
        inkStroke(ctx, [[0, 8], [10, -14]], 1.2, '#7a5a3a');
        const sail = flat([sharp([30, -12]), ...quad([30, -12], [-8, -40], [-56, -24], 14), sharp([-56, -24]), ...quad([-56, -24], [-14, -22], [30, -12], 12)]);
        ctx.save();
        ctx.beginPath(); sail.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
        for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? look.c2 : look.c1; ctx.fillRect(-56 + i * 10, -45, 10, 40); }
        ctx.restore();
        shade(ctx, S, sail, -20);
        shape(ctx, S, sail, null);
        line(ctx, S, [[-56, -24], [30, -12]], 1); // dwarsstok
        break;
      }
      case 'big': {
        const pts = [sharp([0, 0]), ...quad([0, 0], [-16, -34], [-50, -30], 10)];
        for (let i = 0; i < 6; i++) pts.push(sharp([-62 + i * 6, -22 + i * 2.5]), sharp([-48 + i * 7, -22 + i * 3.5]));
        const p = flat(pts);
        shape(ctx, S, p, look.color);
        shade(ctx, S, p, -18);
        shape(ctx, S, flat([sharp([0, 0]), ...quad([0, 0], [-8, -18], [-22, -22], 6), ...quad([-22, -22], [-14, -8], [0, 0], 6)]), look.light);
        for (let i = 0; i < 4; i++) line(ctx, S, [[-26 - i * 7, -25 + i], [-34 - i * 6, -19 + i * 2]], 0.7);
        break;
      }
    }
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
