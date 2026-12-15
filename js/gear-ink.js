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
  // veer onder een springslee (zigzag tussen slee en grond)
  function sledSpring(ctx, look, y0) {
    for (const x of [-12, 10]) {
      const pts = [];
      for (let i = 0; i <= 6; i++) pts.push([x + (i % 2 ? 2.6 : -2.6) * (i > 0 && i < 6 ? 1 : 0), y0 + i * 1.3]);
      inkStroke(ctx, pts, 1.2, look.spring);
    }
    inkStroke(ctx, [[-17, y0 + 8.2], [15, y0 + 8.2]], 1.6, '#555');
  }
  function drawSled(ctx, look) {
    if (!look || look.type === 'none') return;
    if (look.omega) return omegaSled(ctx, look);
    if (look.moon) return KH.moonGear.sled(ctx, look);
    const S = pen(look.type.length * 7 + 3);
    if (look.spring) sledSpring(ctx, look, look.type === 'cushion' ? 7 : look.curl ? 7.5 : 4);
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

  // Hoe diep de slee onder de buik (y = 0) uitsteekt, tot de onderkant van een veer of loper.
  function sledDepth(look) {
    if (!look || look.type === 'none') return 0;
    if (look.omega) return look.style === 'hop' ? 13.6 : 5; // de glijder zweeft, alleen zijn licht raakt de baan
    if (look.moon) return KH.moonGear.sledDepth(look);
    if (look.spring) return (look.type === 'cushion' ? 7 : look.curl ? 7.5 : 4) + 9;
    if (look.type === 'shell') return 11;
    if (look.type === 'cushion') return 9.5;
    return look.curl ? 8 : 4;
  }
  // Slee onder Leeuwtje: zo hoog dat hij over zijn voetjes valt en de onderkant op de buiklijn (= de baan) staat
  function drawRidingSled(ctx, look) {
    const d = sledDepth(look);
    if (!d) return;
    ctx.save();
    ctx.translate(0, -d);
    drawSled(ctx, look);
    ctx.restore();
  }

  // ---------- vliegers: een stijve vleugel op stokjes boven Leeuwtjes rug (zijaanzicht) ----------
  // look: { type: 'glider', shape, skin, len, color, dark, c1, c2, light, tail }
  // Achter het lijf (back = true) komen de stokjes, vóór het lijf de vleugel zelf.
  const GLIDE_Y = -47;      // hoogte van de vleugel boven de buik
  const MOUNT = [[-16, -20], [-3, -21]]; // waar de stokjes op de rug staan
  const WING_SCALE = 1.6, WING_PIVOT = [-8, GLIDE_Y + 1];
  // schuift de vlieger zo, dat zijn midden recht boven Leeuwtjes zwaartepunt (x ≈ -2, midden van het lijf) zit
  const wingShift = (look) => (look.len || 60) / 2 - 12;
  // ---- hulpjes voor de vliegervormen ----
  function clipTo(ctx, pts) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip(); }
  // aaneengesloten bezierbochten: curve(p0, [c1, c2, p1, scherp?], ...)
  function curve(p0, ...segs) {
    const out = [p0];
    for (const [c1, c2, p1, sh] of segs) {
      out.push(...bez(out[out.length - 1], c1, c2, p1, 12));
      if (sh) out.push(p1);
    }
    return out;
  }
  // band rond een middellijn; wa/wb = halve breedte aan elke kant (u = 0..1 langs de lijn)
  // loopt de lijn naar achteren (naar links), dan is kant a de bovenkant
  function ribbon(c, wa, wb = wa) {
    const A = [], B = [], n = c.length - 1;
    for (let i = 0; i <= n; i++) {
      const p = c[Math.max(0, i - 1)], q = c[Math.min(n, i + 1)];
      let tx = q[0] - p[0], ty = q[1] - p[1];
      const d = Math.hypot(tx, ty) || 1; tx /= d; ty /= d;
      const u = i / n, a = wa(u, i), b = wb(u, i);
      A.push([c[i][0] - ty * a, c[i][1] + tx * a]);
      B.push([c[i][0] + ty * b, c[i][1] - tx * b]);
    }
    return [...A, ...B.reverse()];
  }
  const line2 = (p0, p1, n = 12) => Array.from({ length: n + 1 }, (_, i) => [p0[0] + (p1[0] - p0[0]) * i / n, p0[1] + (p1[1] - p0[1]) * i / n]);
  const poly = (...pts) => flat(pts.map(sharp));
  function inside(ctx, pts, fn) { ctx.save(); clipTo(ctx, pts); fn(); ctx.restore(); }
  function dot(ctx, x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  function strokes(ctx, lw, color, segs) {
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const s of segs) s.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
  // vlak met inktrand, schaduw onderin en (optioneel) een patroon erin
  function part(ctx, S, pts, color, { shadeY, pattern, lw } = {}) {
    shape(ctx, S, pts, color, lw ? { lw } : {});
    if (pattern) inside(ctx, pts, pattern);
    if (shadeY != null) shade(ctx, S, pts, shadeY);
    if (pattern) shape(ctx, S, pts, null, lw ? { lw } : {});
  }
  function eye(ctx, x, y, r = 1.3, ring) {
    if (ring) dot(ctx, x, y, r + 0.9, ring);
    dot(ctx, x, y, r, '#1d140e');
    dot(ctx, x + r * 0.35, y - r * 0.35, r * 0.35, '#fff');
  }
  // lat waar de stokjes op Leeuwtjes rug aan vastzitten (voor vliegers die hoog boven de lijn zweven)
  const spar = (ctx, x0, x1, y, color) => inkStroke(ctx, [[x0, y], [x1, y]], 1.2, color || '#7a5a3a');

  // een paar vleugels aan iets dat zelf niet vliegt: de verre vleugel schuin omhoog naar achteren (achter het lijf),
  // de nabije kort omlaag (vóór het lijf). u0/u1 = waar de vleugel aan het lijf vastzit; feathers = veren aan de achterrand.
  function wingPair(ctx, S, { X, Y }, { u0, u1, h = 14, color, far, feathers, lines }) {
    const make = (dir, hh, y0) => {
      const A = [X(u0), Y + y0], T = [X(u0 + 0.34), Y + y0 + dir * hh], T2 = [X(u1 + 0.22), Y + y0 + dir * (hh - 2)], B = [X(u1), Y + y0];
      const pts = [A, A, ...quad(A, [X(u0 + 0.08), Y + y0 + dir * hh * 0.85], T, 6), T];
      if (feathers) {
        const n = 4;
        for (let i = 1; i <= n; i++) {
          const s0 = (i - 1) / n, s = i / n, p0 = [T2[0] + (B[0] - T2[0]) * s0, T2[1] + (B[1] - T2[1]) * s0], p1 = [T2[0] + (B[0] - T2[0]) * s, T2[1] + (B[1] - T2[1]) * s];
          if (i === 1) pts.push(p0, p0);
          pts.push(...quad(p0, [(p0[0] + p1[0]) / 2 - 2.5, (p0[1] + p1[1]) / 2 - dir * 2.5], p1, 4), p1);
        }
      } else pts.push(T2, T2);
      pts.push(B, B);
      return { pts, A, T, T2, B };
    };
    const deco = (w) => () => {
      if (lines) strokes(ctx, 0.6, lines, [0.25, 0.5, 0.75].map((s) => [[w.A[0] + (w.B[0] - w.A[0]) * s, w.A[1]], [w.T[0] + (w.T2[0] - w.T[0]) * s, w.T[1] + (w.T2[1] - w.T[1]) * s]]));
    };
    const back = make(-1, h, -2), front = make(1, 5.5, 0.8);
    return {
      far: () => part(ctx, S, back.pts, far || color, { shadeY: Y - 4, pattern: deco(back) }),
      near: () => part(ctx, S, front.pts, color, { pattern: deco(front) }),
    };
  }

  // ---------- elke vlieger een eigen vorm ----------
  // Zijaanzicht, neus naar rechts. X(u): u = 0 is de voorkant (x = 8), u = 1 de achterkant.
  // top: hoe ver de vorm boven de draaglijn (Y) uitsteekt, voor de plaatjes in de winkel.
  const KITES = {
    // groot blad met een steeltje voorop
    leaf: { top: 16, draw(ctx, S, look, { X, Y }) {
      inkStroke(ctx, [[X(0.03), Y + 0.5], [X(-0.03), Y - 1], [X(-0.05), Y - 4]], 1.3, look.dark);
      const base = [X(0.03), Y + 0.5], tip = [X(1), Y - 8];
      const out = curve(base, [[X(0.2), Y - 17], [X(0.72), Y - 16], tip, true], [[X(0.72), Y + 3], [X(0.3), Y + 6], base, true]);
      const mid = (t) => [base[0] + (tip[0] - base[0]) * t, base[1] + (tip[1] - base[1]) * t - Math.sin(Math.PI * t) * 3.5];
      part(ctx, S, out, look.color, { shadeY: Y - 1, pattern: () => {
        ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(X(1.1), Y - 30, look.len * 1.2, 24 - (Y - mid(0.5)[1]) * 0);
        const veins = [];
        for (let t = 0.16; t < 0.9; t += 0.14) { const [x, y] = mid(t); veins.push([[x, y], [x - 6, y - 8]], [[x, y], [x - 6, y + 6]]); }
        strokes(ctx, 0.8, look.dark, veins);
        strokes(ctx, 1.3, look.dark, [Array.from({ length: 13 }, (_, i) => mid(i / 12))]);
      } });
    } },

    // waaier van palmbladeren met gekartelde randjes, vast aan een kokosnoot
    palm: { top: 21, draw(ctx, S, look, { X, Y, L }) {
      const hub = [X(0.04), Y];
      const fronds = [[0.42, 0.86, look.dark], [0.24, 0.98, look.color], [0.08, 1, look.dark], [-0.05, 0.8, look.color]];
      for (const [a, k, col] of fronds) {
        const len = L * k, c = [];
        for (let i = 0; i <= 22; i++) { const s = i / 22; c.push([hub[0] - Math.cos(a) * s * len, hub[1] - Math.sin(a) * s * len + s * s * 5]); }
        const w = (u, i) => 3.8 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.05)), 0.7) * (i % 2 ? 1.7 : 0.8);
        part(ctx, S, ribbon(c, w, w), col, { lw: 1.2, pattern: () => strokes(ctx, 0.9, 'rgba(29,20,14,0.6)', [c]) });
      }
      part(ctx, S, ellipsePts(hub[0], hub[1], 4, 3.6, 0, 12), '#7a5a3a', { shadeY: hub[1] + 1 });
    } },

    // doosvlieger: twee kranten-doosjes aan vier latten
    box: { top: 17, draw(ctx, S, look, { X, Y }) {
      const top = Y - 13, bot = Y + 3, dx = 4, dy = -3;
      const cells = [[X(1), X(0.7)], [X(0.32), X(0.06)]];
      strokes(ctx, 1.4, '#7a5a3a', [[[cells[0][1], top], [cells[1][0], top]], [[cells[0][1], bot], [cells[1][0], bot]], [[cells[0][1] + dx, top + dy], [cells[1][0] + dx, top + dy]], [[cells[0][1], bot], [cells[1][0], top]]]);
      for (const [x0, x1] of cells) {
        part(ctx, S, poly([x1, top], [x1 + dx, top + dy], [x1 + dx, bot + dy], [x1, bot]), look.dark, { lw: 1.1 });
        part(ctx, S, poly([x0, top], [x0 + dx, top + dy], [x1 + dx, top + dy], [x1, top]), '#d8d2c0', { lw: 1.1 });
        const face = poly([x0, top], [x1, top], [x1, bot], [x0, bot]);
        part(ctx, S, face, look.color, { shadeY: bot - 4, pattern: () => {
          ctx.fillStyle = '#3a342c'; ctx.fillRect(x0 + 2, top + 2, x1 - x0 - 4, 2.4);
          ctx.fillStyle = '#b8b2a2'; ctx.fillRect(x0 + 2, top + 6, 6, 5);
          ctx.fillStyle = look.dark;
          for (let y = top + 6; y < bot - 1; y += 1.8) ctx.fillRect(x0 + (y < top + 11.5 ? 9.5 : 2), y, x1 - x0 - (y < top + 11.5 ? 11.5 : 4), 0.6);
        } });
      }
    } },

    // vlinder: grote voor- en achtervleugel met zwarte rand, witte stippen en voelsprieten
    butterfly: { top: 26, draw(ctx, S, look, { X, Y, L }) {
      const wing = (pts) => {
        const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
        part(ctx, S, pts, look.color, { pattern: () => {
          strokes(ctx, 1, look.c2, pts.filter((_, i) => i % 6 === 3).map((p) => [[X(0.3), Y], p]));
          ctx.strokeStyle = look.c2; ctx.lineWidth = 6; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke();
          pts.forEach(([x, y], i) => { if (i % 3 === 0) dot(ctx, x + (cx - x) * 0.09, y + (cy - y) * 0.09, 0.8, '#fff'); });
        } });
      };
      wing(curve([X(0.42), Y], [[X(0.45), Y - 10], [X(0.58), Y - 15], [X(0.72), Y - 14]], [[X(0.86), Y - 13], [X(1), Y - 6], [X(0.98), Y + 1]], [[X(0.85), Y + 5], [X(0.65), Y + 5], [X(0.42), Y]]));
      wing(curve([X(0.14), Y - 1], [[X(0.1), Y - 14], [X(0.25), Y - 25], [X(0.42), Y - 24]], [[X(0.52), Y - 25], [X(0.64), Y - 23], [X(0.62), Y - 19]], [[X(0.58), Y - 12], [X(0.5), Y - 5], [X(0.46), Y - 1]], [[X(0.3), Y + 1], [X(0.2), Y + 1], [X(0.14), Y - 1]]));
      for (const k of [1, -1]) {
        const end = [X(-0.06), Y - 10 - k * 1.5];
        strokes(ctx, 0.9, look.c2, [curve([X(0.06), Y - 2], [[X(0.04), Y - 6], [X(0.0), Y - 9 - k], end])]);
        dot(ctx, end[0], end[1], 1.2, look.c2);
      }
      part(ctx, S, ellipsePts(X(0.4), Y + 0.5, L * 0.32, 2.3, 0, 16), look.c2, { lw: 1 });
      part(ctx, S, ellipsePts(X(0.06), Y - 0.5, 3, 3, 0, 10), look.c2, { lw: 1 });
    } },

    // matrasvlieger: een gestreepte boog aan dunne lijntjes boven een latje
    parafoil: { top: 24, draw(ctx, S, look, { X, Y, L }) {
      const n = 20, out = [], inn = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n, s = Math.sin(Math.PI * u), x = X(0.02 + 0.96 * u);
        const yo = Y - 5 - 18 * Math.pow(s, 0.8);
        out.push([x, yo]); inn.push([x, yo + 2 + 4.5 * s]);
      }
      spar(ctx, X(0.08), X(0.82), Y, look.frame);
      strokes(ctx, 0.5, '#1d140e', [0.04, 0.22, 0.4, 0.6, 0.78, 0.96].map((u) => [inn[Math.round(u * n)], [X(0.3 + 0.32 * u), Y]]));
      const band = flat([sharp(out[0]), ...out.slice(1, -1), sharp(out[n]), sharp(inn[n]), ...inn.slice(1, -1).reverse(), sharp(inn[0])]);
      part(ctx, S, band, look.c1, { shadeY: Y - 10, pattern: () => {
        for (let i = 0, x = X(1); x < X(0) + 2; i++, x += L / 9) { ctx.fillStyle = i % 2 ? look.c2 : look.c1; ctx.fillRect(x, Y - 30, L / 9, 32); }
        strokes(ctx, 0.6, look.dark, out.filter((_, i) => i % 2).map((p, k) => [p, inn[k * 2 + 1]]));
      } });
    } },

    // zeshoek van zijde met een rond embleem en twee lange, wapperende linten
    rokkaku: { top: 20, draw(ctx, S, look, { X, Y, t }) {
      const cy = Y - 8, Dp = [X(0.86), cy];
      for (const [dy, col] of [[-2, look.c1], [2, look.c2]]) {
        const c = Array.from({ length: 15 }, (_, i) => { const s = i / 14; return [Dp[0] - s * 24, cy + dy + s * dy + Math.sin(s * 7 - t * 9 + dy) * 2.4 * s]; });
        part(ctx, S, ribbon(c, () => 1.1), col, { lw: 0.9 });
      }
      const A = [X(0.02), cy], B = [X(0.2), Y - 19], C = [X(0.68), Y - 19], E = [X(0.68), Y + 3], Fp = [X(0.2), Y + 3];
      const hex = poly(A, B, C, Dp, E, Fp);
      part(ctx, S, hex, look.c1, { shadeY: Y - 1, pattern: () => {
        ctx.strokeStyle = look.c2; ctx.lineWidth = 4; ctx.beginPath(); [A, B, C, Dp, E, Fp].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke();
        strokes(ctx, 0.9, 'rgba(29,20,14,0.45)', [[A, Dp], [B, Fp], [C, E]]);
        const ex = X(0.44);
        dot(ctx, ex, cy, 7, look.c2); dot(ctx, ex + 1.5, cy - 1, 4.5, look.c1); dot(ctx, ex + 2.5, cy - 1.8, 2, look.c2);
      } });
    } },

    // rietruitje met kruislatjes, gevlochten
    diamond: { top: 10, draw(ctx, S, look, { X, Y }) {
      const N = [X(-0.01), Y - 1], T = [X(0.38), Y - 9.5], Bk = [X(1), Y - 2.5], Bt = [X(0.38), Y + 3.5];
      part(ctx, S, poly(N, T, Bk, Bt), look.color, { shadeY: Y, pattern: () => {
        const segs = [];
        for (let x = X(1) - 6; x < X(0) + 6; x += 3.4) segs.push([[x, Y - 12], [x - 6, Y + 5]], [[x - 6, Y - 12], [x, Y + 5]]);
        strokes(ctx, 0.7, look.dark, segs);
        strokes(ctx, 1.3, '#7a5a3a', [[N, Bk], [T, Bt]]);
      } });
    } },

    // papieren vliegtuigje van bamboelatjes
    plane: { top: 13, draw(ctx, S, look, { X, Y }) {
      const N = [X(-0.03), Y - 0.5], W = [X(1), Y - 12.5], R = [X(0.9), Y - 0.5], K = [X(0.96), Y + 4];
      part(ctx, S, poly(N, R, K), look.dark, { lw: 1.1 });
      part(ctx, S, poly(N, W, R), look.color, { pattern: () => {
        const segs = [];
        for (let k = 1; k < 6; k++) { const s = k / 6; segs.push([N, [W[0] + (R[0] - W[0]) * s, W[1] + (R[1] - W[1]) * s]]); }
        strokes(ctx, 0.7, look.dark, segs);
        const nodes = [];
        for (let x = X(0.85); x < X(0.2); x += 9) nodes.push([[x, Y - 13], [x + 2, Y]]);
        strokes(ctx, 1.1, 'rgba(60,80,20,0.55)', nodes);
      } });
    } },

    // één grote veer: spits voorop, schacht steekt achter uit
    feather: { top: 10, draw(ctx, S, look, { X, Y }) {
      const q = [X(-0.02), Y - 2, X(0.5), Y - 6, X(1), Y + 1];
      const at = (t) => { const u = 1 - t; return [u * u * q[0] + 2 * u * t * q[2] + t * t * q[4], u * u * q[1] + 2 * u * t * q[3] + t * t * q[5]]; };
      const c = Array.from({ length: 23 }, (_, i) => at(i / 22 * 0.86));
      const wa = (u, i) => 15 * Math.pow(u, 0.55) * Math.pow(1 - u, 0.35) * (i === 9 || i === 15 ? 0.6 : 1);
      const wb = (u, i) => 7 * Math.pow(u, 0.55) * Math.pow(1 - u, 0.35) * (i === 12 ? 0.55 : 1);
      part(ctx, S, ribbon(c, wa, wb), look.color, { shadeY: Y + 0.5, pattern: () => strokes(ctx, 0.45, look.dark, c.filter((_, i) => i % 3 === 1 && i > 1).flatMap(([x, y]) => [[[x, y], [x + 4, y - 9]], [[x, y], [x + 3, y + 5]]])) });
      inkStroke(ctx, Array.from({ length: 13 }, (_, i) => at(0.05 + i / 12 * 0.95)), 0.6, '#efe6d2');
    } },

    // haai: grote rugvin, halvemaanstaart, witte buik en een glimlach
    shark: { top: 16, draw(ctx, S, look, K) {
      const { X, Y } = K;
      const fins = wingPair(ctx, S, K, { u0: 0.16, u1: 0.36, h: 11, color: look.color, far: look.dark });
      fins.far();
      part(ctx, S, poly([X(0.8), Y - 2], [X(1.02), Y - 13], [X(0.93), Y - 1.5], [X(1.01), Y + 4.5], [X(0.84), Y + 0.5]), look.dark, { lw: 1.1 });
      part(ctx, S, curve([X(0.3), Y - 5], [[X(0.36), Y - 9], [X(0.44), Y - 14], [X(0.5), Y - 16], true], [[X(0.48), Y - 11], [X(0.5), Y - 7], [X(0.56), Y - 4]]), look.color, { shadeY: Y - 8 });
      const c = line2([X(0), Y - 2], [X(0.86), Y - 1.5], 20);
      const w = (k) => (u) => (u < 0.14 ? k * Math.sqrt(Math.max(0, 1 - Math.pow(1 - u / 0.14, 2))) : k * Math.pow(1 - (u - 0.14) / 0.86, 0.85)) + 0.05;
      part(ctx, S, ribbon(c, w(5.2), w(4.4)), look.color, { pattern: () => {
        ctx.fillStyle = look.light; ctx.beginPath(); ctx.ellipse(X(0.35), Y + 3.2, 20, 3.6, 0, 0, Math.PI * 2); ctx.fill();
        strokes(ctx, 0.7, look.dark, [0.2, 0.235, 0.27].map((u) => [[X(u), Y - 4], [X(u) - 1, Y + 1]]));
        strokes(ctx, 0.8, '#1d140e', [[[X(0.03), Y + 0.5], [X(0.08), Y + 1.4], [X(0.13), Y + 0.6]]]);
      } });
      fins.near();
      eye(ctx, X(0.07), Y - 3, 0.9);
    } },

    // zwaluw: sikkelvleugel naar achteren en een lange gespleten staart
    swallow: { top: 16, draw(ctx, S, look, { X, Y }) {
      for (const [dy, end] of [[-1, Y - 7], [0.5, Y + 3.5]]) {
        const c = curve([X(0.52), Y + dy * 0.5], [[X(0.7), Y + dy], [X(0.9), (Y + end) / 2], [X(1.14), end]]);
        part(ctx, S, ribbon(c, (u) => 1.5 * (1 - u) + 0.05), look.dark, { lw: 1 });
      }
      part(ctx, S, ellipsePts(X(0.3), Y - 1, look.len * 0.27, 4, 0, 18), look.color, { pattern: () => {
        ctx.fillStyle = look.light; ctx.beginPath(); ctx.ellipse(X(0.32), Y + 2.6, 13, 3.2, 0, 0, Math.PI * 2); ctx.fill();
        dot(ctx, X(0.07), Y + 0.5, 2.8, '#c8402a');
      } });
      part(ctx, S, poly([X(0.04), Y - 2.2], [X(-0.04), Y - 1], [X(0.04), Y]), '#2a2a2a', { lw: 0.8 });
      eye(ctx, X(0.09), Y - 2.4, 0.9);
      const w = curve([X(0.22), Y - 3], [[X(0.36), Y - 12], [X(0.6), Y - 16], [X(0.94), Y - 13]]);
      part(ctx, S, ribbon(w, (u) => 3 * Math.pow(1 - u, 0.7) + 0.05, (u) => 1.6 * Math.pow(1 - u, 0.8) + 0.05), look.dark, { pattern: () => strokes(ctx, 0.5, 'rgba(255,255,255,0.3)', w.filter((_, i) => i % 3 === 2).map(([x, y]) => [[x, y], [x - 3, y + 2]])) });
    } },

    // bliksemschicht, punt naar voren
    bolt: { top: 19, draw(ctx, S, look, { X, Y }) {
      const m = ([a, b]) => [X(0.1 + 0.85 * (1 - b / 16)), Y - 15 + a * 2];
      spar(ctx, X(0.12), X(0.7), Y + 0.5);
      strokes(ctx, 1.1, '#7a5a3a', [[[X(0.24), Y + 0.5], m([7, 12.2])], [[X(0.6), Y + 0.5], m([8, 6.4])]]);
      const pts = [[6, 0], [0, 9], [4.2, 9], [2, 16.5], [9.3, 6], [5.2, 6], [8, 0]].map(m);
      for (const [a, b, c] of [[[-1, 6], [-3, 4.5], [-2.2, 3]], [[10.5, 9], [12, 8], [12.2, 10]]]) strokes(ctx, 0.9, look.dark, [[m(a), m(b), m(c)]]);
      part(ctx, S, poly(...pts), look.color, { shadeY: Y - 2, pattern: () => {
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); [[6.6, 1.4], [2.2, 8], [3.5, 8]].map(m).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.fill();
      } });
    } },

    // supersnelle boemerang: één dikke, naar achteren geveegde V van koolstof, vlammenstreep en gloeiende punten
    boomerang: { top: 17, draw(ctx, S, look, { X, Y, t }) {
      const F = [X(1), Y - 15], N = [X(0.96), Y + 4], A = [X(-0.03), Y - 4], C = [X(0.32), Y - 4];
      const out = curve(F, [[X(0.62), Y - 14.5], [X(0.1), Y - 12.5], A], [[X(0.1), Y + 3], [X(0.6), Y + 5.5], N, true], [[X(0.62), Y + 0.5], [X(0.42), Y - 2.6], C, true], [[X(0.44), Y - 5.6], [X(0.66), Y - 10.5], F]);
      out.unshift(F);
      const farMid = curve([X(0.06), Y - 6], [[X(0.3), Y - 10.5], [X(0.6), Y - 12], [X(0.92), Y - 13.6]]);
      const nearMid = curve([X(0.06), Y - 2], [[X(0.3), Y + 1.5], [X(0.6), Y + 2.6], [X(0.9), Y + 3.2]]);
      part(ctx, S, out, look.color, { shadeY: Y + 1, pattern: () => {
        ctx.fillStyle = look.dark; ctx.beginPath(); out.forEach(([x, y], i) => { if (y < Y - 4.5 || i === 0) ctx.lineTo(x, y); }); ctx.fill();
        strokes(ctx, 2.2, look.light, [farMid, nearMid]);
        strokes(ctx, 0.7, look.c2, [farMid.map(([x, y]) => [x, y - 0.5]), nearMid.map(([x, y]) => [x, y - 0.5])]);
        strokes(ctx, 0.6, 'rgba(255,255,255,0.3)', [out.slice(1, 14).map(([x, y]) => [x + 0.6, y + 1.2])]);
      } });
      for (const [x, y] of [F, N]) { dot(ctx, x, y, 3.4 + Math.sin(t * 20) * 0.4, 'rgba(255,160,50,0.35)'); dot(ctx, x, y, 1.4, '#ffe9a8'); }
      part(ctx, S, ellipsePts(X(0.07), Y - 4, 2.4, 2.4, 0, 10), look.light, { lw: 0.9, pattern: () => dot(ctx, X(0.07), Y - 4, 1, look.c2) });
    } },

    // straaljager: deltavleugels, staartvin, eendvleugeltjes en een cockpit
    jet: { top: 16, draw(ctx, S, look, { X, Y }) {
      part(ctx, S, poly([X(0.34), Y - 2], [X(0.84), Y - 9.5], [X(0.95), Y - 9], [X(0.92), Y - 2]), look.dark, { lw: 1.1 });
      part(ctx, S, poly([X(0.8), Y - 3], [X(0.98), Y - 15], [X(1.04), Y - 15], [X(1.02), Y - 3]), look.color, { shadeY: Y - 9 });
      const c = line2([X(-0.05), Y - 1], [X(1.02), Y - 1], 24);
      const w = (k) => (u) => (u < 0.24 ? k * Math.pow(u / 0.24, 0.6) : k) + 0.05;
      part(ctx, S, ribbon(c, w(3.3), w(2.7)), look.color, { pattern: () => {
        ctx.fillStyle = look.light; ctx.fillRect(X(1.1), Y, look.len * 1.2, 4);
        ctx.fillStyle = look.c2; ctx.fillRect(X(0.06), Y - 5, 2.5, 8); ctx.fillRect(X(0.9), Y - 5, 3, 8);
        strokes(ctx, 0.6, look.dark, [[[X(0.5), Y - 4], [X(0.5), Y + 2]], [[X(0.7), Y - 4], [X(0.7), Y + 2]]]);
      } });
      part(ctx, S, curve([X(0.12), Y - 3.5], [[X(0.15), Y - 8], [X(0.26), Y - 8], [X(0.32), Y - 3.5]]), '#9fd8f0', { pattern: () => { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(X(0.2), Y - 8, 2, 5); } });
      part(ctx, S, poly([X(0.36), Y + 0.5], [X(0.86), Y + 4.2], [X(0.97), Y + 3], [X(0.94), Y + 0.5]), look.dark, { lw: 1.1 });
      part(ctx, S, poly([X(0.34), Y - 1.5], [X(0.4), Y - 5], [X(0.42), Y - 1.5]), look.dark, { lw: 0.9 });
    } },

    // paraplu: bolle kap met baleinen, gekartelde rand en een krulhandvat
    umbrella: { top: 25, draw(ctx, S, look, { X, Y }) {
      const mx = X(0.5), topY = Y - 21, n = 6, rim = [];
      spar(ctx, X(0.06), X(0.62), Y, look.c2);
      for (let k = 0; k <= n; k++) { const s = k / n; rim.push([X(0.04 + 0.92 * s), Y - 6 + Math.pow(Math.abs(s - 0.5) * 2, 2) * 1.5]); }
      inkStroke(ctx, [[mx, topY], [mx, Y + 1]], 1.2, '#5a4a3a');
      inkStroke(ctx, [[mx, Y + 1], ...quad([mx, Y + 1], [mx + 0.5, Y + 4.5], [mx + 3.5, Y + 3.8], 5), ...quad([mx + 3.5, Y + 3.8], [mx + 5, Y + 3], [mx + 4.5, Y + 1.5], 4)], 1.6, look.c2);
      const arc = [];
      for (let i = 0; i <= 24; i++) { const s = i / 24, x = rim[0][0] + (rim[n][0] - rim[0][0]) * s; arc.push([x, Y - 6 - 15.5 * Math.pow(Math.sin(Math.PI * s), 0.65)]); }
      const pts = [rim[0], rim[0], ...arc.slice(1, -1), rim[n], rim[n]];
      for (let k = n; k > 0; k--) pts.push(...quad(rim[k], [(rim[k][0] + rim[k - 1][0]) / 2, rim[k][1] - 3.5], rim[k - 1], 5).slice(0, -1), rim[k - 1], rim[k - 1]);
      part(ctx, S, pts, look.color, { shadeY: Y - 9, pattern: () => {
        for (let k = 0; k < n; k += 2) { ctx.fillStyle = look.light; ctx.beginPath(); ctx.moveTo(mx, topY); ctx.lineTo(rim[k][0], rim[k][1]); ctx.lineTo(rim[k + 1][0], rim[k + 1][1]); ctx.fill(); }
        strokes(ctx, 0.7, look.dark, rim.map((p) => [[mx, topY], p]));
      } });
      part(ctx, S, poly([mx - 1, topY + 0.5], [mx, topY - 3.5], [mx + 1, topY + 0.5]), '#5a4a3a', { lw: 0.8 });
    } },

    // wolk met een blij gezichtje
    cloud: { top: 26, draw(ctx, S, look, { X, Y, L }) {
      const puffs = [[0.47, -3, L * 0.43, 5.5], [0.12, -5, 6.5, 6], [0.27, -11, 9.5, 9], [0.47, -14, 11, 11], [0.67, -11, 9, 9], [0.84, -6, 7, 6.5]]
        .map(([u, dy, rx, ry]) => ellipsePts(X(u), Y + dy, rx, ry, 0, 18));
      for (const p of puffs) shape(ctx, S, p, look.color, { lw: 2 });
      for (const p of puffs) shape(ctx, S, p, look.color, { ink: false });
      inside(ctx, puffs[0], () => { ctx.fillStyle = 'rgba(120,145,180,0.3)'; ctx.fillRect(X(1.1), Y - 1.5, L * 1.3, 8); });
      shine(ctx, S, ellipsePts(X(0.44), Y - 20, 5, 1.6, -0.15, 10));
      const fx = X(0.22), fy = Y - 6;
      strokes(ctx, 0.9, '#1d140e', [[[fx - 1.5, fy], ...quad([fx - 1.5, fy], [fx, fy - 1.6], [fx + 1.5, fy], 4)], [[fx - 6.5, fy], ...quad([fx - 6.5, fy], [fx - 5, fy - 1.6], [fx - 3.5, fy], 4)], [[fx - 4, fy + 2.5], ...quad([fx - 4, fy + 2.5], [fx - 2.5, fy + 4.5], [fx - 0.5, fy + 2.5], 5)]]);
      dot(ctx, fx + 1.5, fy + 2.5, 1.3, 'rgba(240,120,140,0.45)'); dot(ctx, fx - 7, fy + 2.5, 1.3, 'rgba(240,120,140,0.45)');
    } },

    // vliegend tapijt: golvend, met rand, medaillon en kwastjes
    carpet: { top: 15, draw(ctx, S, look, { X, Y, t }) {
      const n = 18, near = [], far = [];
      for (let i = 0; i <= n; i++) {
        const s = i / n, wv = Math.sin(s * Math.PI * 3 - t * 5) * 1.4;
        near.push([X(0.02 + s * 0.98), Y + 1.5 + wv]); far.push([X(0.02 + s * 0.98) + 7, Y - 11 + wv]);
      }
      for (const [a, b] of [[near[0], far[0]], [near[n], far[n]]]) {
        const tas = [];
        for (let k = 0; k <= 4; k++) { const p = [a[0] + (b[0] - a[0]) * k / 4, a[1] + (b[1] - a[1]) * k / 4]; const dir = a === near[0] ? 1 : -1; tas.push([p, [p[0] + dir * 2.6, p[1] + 0.6]]); }
        strokes(ctx, 1, look.c2, tas);
      }
      const edge = [...near, ...near.slice().reverse().map(([x, y]) => [x, y + 1.8])];
      part(ctx, S, edge, look.dark, { lw: 1 });
      const top = [...near, ...far.slice().reverse()];
      part(ctx, S, top, look.color, { pattern: () => {
        const ring = (k) => [...near.map(([x, y], i) => [x + 1.6 * k + (far[i][0] - x) * 0.18 * k, y + (far[i][1] - y) * 0.18 * k])];
        const ring2 = (k) => [...far.map(([x, y], i) => [x - (x - near[i][0]) * 0.18 * k, y - (y - near[i][1]) * 0.18 * k])];
        strokes(ctx, 1.6, look.c2, [ring(1).slice(1, -1), ring2(1).slice(1, -1)]);
        const m = near[9], f = far[9], cx = (m[0] + f[0]) / 2, cy = (m[1] + f[1]) / 2;
        ctx.fillStyle = look.light; ctx.beginPath(); ctx.moveTo(cx + 12, cy); ctx.lineTo(cx + 2, cy - 4); ctx.lineTo(cx - 12, cy); ctx.lineTo(cx - 2, cy + 4); ctx.fill();
        dot(ctx, cx, cy, 1.6, look.c2);
        for (const i of [4, 14]) { const a = near[i], b = far[i]; const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; ctx.fillStyle = look.c2; ctx.beginPath(); ctx.moveTo(x + 3.5, y); ctx.lineTo(x + 0.5, y - 2); ctx.lineTo(x - 3.5, y); ctx.lineTo(x - 0.5, y + 2); ctx.fill(); }
      } });
    } },

    // zeppelin: zilveren sigaar met vinnen, rode band en een gondel eronder
    zeppelin: { top: 24, draw(ctx, S, look, { X, Y, L }) {
      const cy = Y - 11;
      part(ctx, S, poly([X(0.76), cy - 4], [X(0.94), cy - 13], [X(0.99), cy - 12], [X(0.92), cy - 2]), look.c2, { lw: 1.1 });
      part(ctx, S, poly([X(0.76), cy + 4], [X(0.94), cy + 14], [X(0.99), cy + 13], [X(0.92), cy + 2]), look.c2, { lw: 1.1 });
      inkStroke(ctx, [[X(0.12), Y - 4], [X(0.1), cy + 5]], 1, '#5d6670');
      inkStroke(ctx, [[X(0.28), Y - 4], [X(0.3), cy + 6]], 1, '#5d6670');
      const gon = rrect(X(0.3), Y - 4, L * 0.2, 6, 2.5);
      part(ctx, S, gon, '#8a5a3a', { shadeY: Y, pattern: () => { for (let x = X(0.28); x < X(0.12); x += 3.6) { ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x, Y - 2.6, 2.2, 2); } } });
      const c = line2([X(0.01), cy], [X(0.9), cy], 24);
      const w = (u) => 8.5 * Math.pow(Math.sin(Math.PI * u), 0.5) * (1 - u * 0.3) + 0.05;
      part(ctx, S, ribbon(c, w, w), look.color, { shadeY: cy + 3, pattern: () => {
        ctx.fillStyle = look.c2; ctx.fillRect(X(0.24), cy - 10, 4, 20); ctx.fillRect(X(0.21), cy - 10, 1.2, 20);
        strokes(ctx, 0.6, look.dark, [c.map(([x, y], i) => [x, y - w(i / 24) * 0.5]), c.map(([x, y], i) => [x, y + w(i / 24) * 0.5])]);
        strokes(ctx, 0.5, 'rgba(29,20,14,0.3)', [0.4, 0.5, 0.6, 0.7].map((u) => [[X(u), cy - 10], [X(u), cy + 10]]));
      } });
      part(ctx, S, poly([X(0.78), cy], [X(0.97), cy - 1.5], [X(0.97), cy + 1.5]), look.c2, { lw: 1 });
      shine(ctx, S, ellipsePts(X(0.4), cy - 5, L * 0.22, 1.4, 0, 12));
    } },

    // reuzenpotlood: geslepen punt voorop, gummetje achter
    pencil: { top: 15, draw(ctx, S, look, K) {
      const { X, Y } = K;
      const wings = wingPair(ctx, S, K, { u0: 0.36, u1: 0.6, h: 14, color: '#f7f4ec', far: '#dcd6c6', lines: '#8fb3d9' });
      wings.far();
      const t0 = Y - 5.5, b0 = Y + 3;
      part(ctx, S, rrect(X(1.02), t0, X(0.95) - X(1.02) + 2, b0 - t0, 2), '#f08bb0', { shadeY: Y + 1 });
      part(ctx, S, poly([X(0.95), t0 - 0.4], [X(0.87), t0 - 0.4], [X(0.87), b0 + 0.4], [X(0.95), b0 + 0.4]), '#c9ced4', { shadeY: Y + 1, pattern: () => strokes(ctx, 0.6, '#6e7680', [0.89, 0.91, 0.93].map((u) => [[X(u), t0], [X(u), b0]])) });
      const zig = [];
      for (let k = 0; k <= 4; k++) zig.push([X(0.2) + (k % 2 ? -1.6 : 0), t0 + (b0 - t0) * k / 4]);
      part(ctx, S, poly([X(0.87), t0], ...zig, [X(0.87), b0]), look.color, { shadeY: Y + 0.5, pattern: () => {
        ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(X(0.87), t0, X(0.2) - X(0.87), 2);
        strokes(ctx, 0.6, look.dark, [[[X(0.87), Y - 2.5], [X(0.2), Y - 2.5]], [[X(0.87), Y + 0.5], [X(0.2), Y + 0.5]]]);
      } });
      part(ctx, S, poly(...zig.slice().reverse(), [X(0.06), Y - 0.7]), '#f0c890', { lw: 1.1 });
      part(ctx, S, poly([X(0.095), Y - 2.2], [X(-0.03), Y - 0.9], [X(0.095), Y + 0.6]), '#3a3a3a', { lw: 0.9 });
      wings.near();
    } },

    // zwaard: glimmend lemmet, gouden gevest met een rode steen
    sword: { top: 15, draw(ctx, S, look, K) {
      const { X, Y } = K;
      const wings = wingPair(ctx, S, K, { u0: 0.42, u1: 0.66, h: 15, color: '#fbf8f2', far: '#e4ddcf', feathers: true, lines: 'rgba(29,20,14,0.25)' });
      wings.far();
      part(ctx, S, poly([X(-0.04), Y - 1], [X(0.1), Y - 4], [X(0.7), Y - 4], [X(0.7), Y + 2], [X(0.1), Y + 2]), look.color, { shadeY: Y + 0.2, pattern: () => {
        strokes(ctx, 0.8, look.dark, [[[X(0.14), Y - 1], [X(0.66), Y - 1]]]);
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(X(0.66), Y - 3.6, X(0.14) - X(0.66), 1.2);
      } });
      const g = rrect(X(0.93), Y - 2.6, X(0.73) - X(0.93), 4.2, 1.5);
      part(ctx, S, g, '#6a3a1a', { pattern: () => strokes(ctx, 0.7, '#3a1f0e', [0.76, 0.8, 0.84, 0.88].map((u) => [[X(u), Y - 3], [X(u) - 2, Y + 2]])) });
      part(ctx, S, curve([X(0.7), Y - 11], [[X(0.67), Y - 12], [X(0.66), Y - 10], [X(0.68), Y - 9]], [[X(0.7), Y - 4], [X(0.7), Y + 2], [X(0.68), Y + 3]], [[X(0.66), Y + 4], [X(0.67), Y + 6], [X(0.7), Y + 5], true], [[X(0.75), Y + 3], [X(0.74), Y - 9], [X(0.7), Y - 11]]), look.light, { shadeY: Y });
      part(ctx, S, ellipsePts(X(0.95), Y - 0.5, 3.4, 3.4, 0, 12), look.light, { shadeY: Y + 0.5 });
      dot(ctx, X(0.95), Y - 0.5, 1.5, '#d7362b');
      dot(ctx, X(0.715), Y - 0.8, 1.2, '#d7362b');
      wings.near();
    } },
  };

  function drawWings(ctx, look, t, back) {
    if (!look || look.type === 'none') return;
    const S = pen((look.skin || 'x').length * 11 + look.len, t);
    const sway = Math.sin(t * 3) * 0.6; // vlieger deint heel licht mee
    ctx.save();
    ctx.translate(0, sway);
    if (back) {
      // stokjes van de rug naar de vlieger
      const frame = look.frame || '#7a5a3a';
      for (const [mx, my] of MOUNT) inkStroke(ctx, [[mx, my - sway], [mx + 3, GLIDE_Y + 1]], 1.4, frame);
      ctx.restore();
      return;
    }
    // de vlieger zelf groot tekenen (hij moet Leeuwtje kunnen dragen), rond het punt tussen de stokjes
    ctx.translate(WING_PIVOT[0], WING_PIVOT[1]);
    ctx.scale(WING_SCALE, WING_SCALE);
    ctx.translate(-WING_PIVOT[0] + wingShift(look), -WING_PIVOT[1]); // midden boven de rug
    const L = look.len, K = { L, Y: GLIDE_Y, X: (u) => 8 - u * L, t };
    (KITES[look.shape] || KITES.leaf).draw(ctx, S, look, K);
    // klemmetjes waar de stokjes de vlieger vasthouden (de stokjes eindigen op x = mx + 3 in Leeuwtjes maat)
    for (const [mx] of MOUNT) {
      const cx = (mx + 3 - WING_PIVOT[0]) / WING_SCALE + WING_PIVOT[0] - wingShift(look);
      shape(ctx, S, rrect(cx - 1.6, GLIDE_Y - 0.3, 3.2, 2.4, 0.8), look.frame || '#7a5a3a', { lw: 0.9 });
    }
    ctx.restore();
  }
  // bovenkant van de vlieger (ontwerp-eenheden van Leeuwtje), voor de plaatjes in de winkel
  // achterste punt van de vlieger, voor de windsliert (ontwerp-eenheden van Leeuwtje)
  const wingTip = (look) => [wingX(8 - look.len, look), WING_PIVOT[1] + (GLIDE_Y - ((KITES[look.shape] || KITES.leaf).top) * 0.4 - WING_PIVOT[1]) * WING_SCALE];
  const wingTop = (look) => WING_PIVOT[1] + (GLIDE_Y - ((KITES[look.shape] || KITES.leaf).top) - WING_PIVOT[1]) * WING_SCALE;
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

  // stoomwolkjes (kettle: uit de tuit naar achteren; anders omhoog uit de schoorsteen)
  function steam(ctx, S, x, y, t, back) {
    for (let i = 0; i < 4; i++) {
      const k = (t * 3 + i / 4) % 1, r = 2 + k * 4;
      const px = back ? x - k * 18 : x - k * 10, py = back ? y - k * 5 + Math.sin(t * 9 + i) : y - k * 12;
      shape(ctx, S, ellipsePts(px, py, r, r * 0.85, 0, 9), `rgba(255,255,255,${0.95 - k * 0.6})`, { lw: 0.7 });
    }
  }
  // knal-sterretje achter een knaller
  function burst(ctx, S, x, y, t) {
    const pts = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 4 : 9 + Math.sin(t * 50 + i) * 2; pts.push(sharp([x + Math.cos(a) * r, y + Math.sin(a) * r])); }
    shape(ctx, S, flat(pts), '#fff2a8', { lw: 0.9 });
  }

  function rocketShape(ctx, look, boosting, t) {
    if (look.omega) return omegaRocket(ctx, look, boosting, t);
    if (look.moon) return KH.moonGear.rocket(ctx, look, boosting, t);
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
        const n = look.n || 3;
        for (let i = 0; i < n; i++) {
          const y = (i - (n - 1) / 2) * 6;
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
            shape(ctx, S, ellipsePts(-21 - i * 5 - Math.sin(t * 30 + i) * 2, Math.sin(t * 20 + i * 2) * 3, r, r, 0, 8), 'rgba(230,200,255,0.9)', { lw: 0.8 });
          }
        }
        // fles omgekeerd: hals en dop wijzen naar achteren, daar spuit de prik uit
        ctx.save();
        ctx.scale(-1, 1);
        const body = flat([[-14, -6.5], [6, -6.5], sharp([8, -3]), sharp([15, -3]), sharp([15, 3]), sharp([8, 3]), [6, 6.5], [-14, 6.5]]);
        shape(ctx, S, body, look.color);
        shade(ctx, S, body, 2);
        shine(ctx, S, rrect(-12, -5, 14, 1.6, 0.8));
        shape(ctx, S, rrect(-9, -3, 11, 6, 1), '#fff', { lw: 0.8 });
        shape(ctx, S, rrect(15, -2.5, 3, 5, 1), '#c9a070', { lw: 0.9 }); // dop
        ctx.restore();
        ctx.fillStyle = look.color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `bold ${look.label ? 3.4 : 4.5}px sans-serif`;
        ctx.fillText(look.label || 'BB', 3.5, 0.3);
        break;
      }
      case 'kettle': { // fluitketel: stoom uit de tuit (naar achteren)
        if (boosting) steam(ctx, S, -17, -3, t, true);
        shape(ctx, S, flat([sharp([-8, -2]), sharp([-18, -6]), sharp([-18, -3]), sharp([-8, 2])]), look.color, { lw: 1.1 }); // tuit
        line(ctx, S, [[-7, -8], ...quad([-7, -8], [0, -18], [7, -8], 6)], 1.6); // hengsel
        const body = flat([[-10, 6], ...quad([-10, 6], [-12, -8], [0, -8], 6), ...quad([0, -8], [12, -8], [10, 6], 6)]);
        shape(ctx, S, body, look.color);
        shade(ctx, S, body, 1.5);
        shine(ctx, S, ellipsePts(-4, -3, 3, 1.5, -0.4, 8));
        shape(ctx, S, rrect(-3, -10, 6, 2.5, 1), '#333', { lw: 0.9 }); // dekseltje
        break;
      }
      case 'boiler': { // koperen stoomtrommel met schoorsteentje
        if (boosting) { flame(ctx, S, -15, 12, t); steam(ctx, S, 6, -13, t, false); }
        shape(ctx, S, rrect(3, -13, 5, 7, 0.8), '#4a3a2a', { lw: 1 }); // schoorsteen
        const body = rrect(-15, -6.5, 30, 13, 6);
        shape(ctx, S, body, look.color);
        shade(ctx, S, body, 2);
        shine(ctx, S, rrect(-11, -5, 20, 1.6, 0.8));
        for (const x of [-9, -1, 7]) for (const y of [-4, 4]) shape(ctx, S, ellipsePts(x, y, 0.9, 0.9, 0, 6), '#6d4320', { ink: false });
        shape(ctx, S, ellipsePts(11, 0, 3, 3, 0, 10), '#fff6e0', { lw: 0.9 }); // drukmetertje
        line(ctx, S, [[11, 0], [12.5, -1.8]], 0.7);
        break;
      }
      case 'peas': { // peul met vier knalerwten
        if (boosting) { flame(ctx, S, -16, 22, t); burst(ctx, S, -18, 0, t); }
        const pod = flat([sharp([-16, 0]), ...quad([-16, 0], [0, -12], [17, -1], 10), sharp([18, -1]), ...quad([17, 0], [0, 9], [-16, 0], 10)]);
        shape(ctx, S, pod, look.color || '#7cb342');
        shade(ctx, S, pod, 1);
        for (const x of [-9, -3, 3, 9]) shape(ctx, S, ellipsePts(x, -1.2, 3, 2.8, 0, 10), look.pea || '#a5d65a', { lw: 0.9 });
        line(ctx, S, [[18, -1], [21, -4]], 1); // steeltje
        break;
      }
      case 'turbofan': { // straalmotor: gondel met een draaiende waaier voorin en een uitlaatkegel
        if (boosting) flame(ctx, S, -19, 16, t);
        part(ctx, S, poly([-10, -5], [-18, -3.6], [-18, 3.6], [-10, 5]), look.dark, { lw: 1.1 });
        part(ctx, S, poly([-17.5, -2], [-22, 0], [-17.5, 2]), '#4a5058', { lw: 0.9 });
        const body = flat([sharp([-11, -6]), ...quad([-11, -6], [0, -8.6], [13, -7.6], 6), sharp([13, 7.6]), ...quad([13, 7.6], [0, 8.6], [-11, 6], 6)]);
        part(ctx, S, body, look.color, { shadeY: 2.5, pattern: () => strokes(ctx, 0.6, look.dark, [[[1, -9], [1, 9]], [[-6, -9], [-6, 9]]]) });
        shine(ctx, S, rrect(-8, -6, 18, 1.4, 0.7));
        const fan = ellipsePts(13.5, 0, 2.8, 7.6, 0, 18);
        part(ctx, S, fan, '#3a3f46', { pattern: () => {
          const a0 = boosting ? t * 40 : 0.3, segs = [];
          for (let i = 0; i < 10; i++) { const a = a0 + (i / 10) * Math.PI * 2; segs.push([[13.5, 0], [13.5 + Math.cos(a) * 2.8, Math.sin(a) * 7.6]]); }
          strokes(ctx, 0.9, '#aab3bd', segs);
        } });
        part(ctx, S, ellipsePts(14.6, 0, 1.3, 2, 0, 8), '#e8ecef', { lw: 0.8 });
        break;
      }
      case 'comet': { // brok ruimte-ijs met een blauwe staart (altijd een beetje, met gas heel lang)
        const k = boosting ? 1 : 0.35;
        for (const [dy, len, col] of [[-4, 22, '#5ab0d8'], [4, 20, '#9fd8f0'], [0, 30, '#e4f6ff']]) {
          const L2 = len * k + Math.sin(t * 30 + dy) * 2 * k;
          shape(ctx, S, flat([sharp([-3, dy - 2.6]), [-3 - L2 * 0.5, dy - 1.6], sharp([-3 - L2, dy]), [-3 - L2 * 0.5, dy + 1.6], sharp([-3, dy + 2.6])]), col, { lw: 0.9 });
        }
        const rock = [];
        for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = 9 + Math.sin(i * 2.7) * 1.2 - (i % 3 ? 0 : 0.8); rock.push([3 + Math.cos(a) * r * 1.05, Math.sin(a) * r * 0.9]); }
        part(ctx, S, rock, '#dceef8', { shadeY: 2.5, pattern: () => {
          for (const [x, y, r] of [[0, -3, 2.3], [7, 2, 1.7], [-2, 4, 1.3], [8.5, -4.5, 1.1]]) dot(ctx, x, y, r, 'rgba(60,110,160,0.35)');
        } });
        strokes(ctx, 0.8, '#fff', [[[13, -10], [13, -6]], [[11, -8], [15, -8]], [[-1, -11], [-1, -8.5]], [[-2.2, -9.7], [0.2, -9.7]]]);
        break;
      }
      case 'balloon': { // reuzenballon die leegblaast
        const w = boosting ? Math.sin(t * 35) * 0.8 : 0;
        if (boosting) {
          strokes(ctx, 0.9, 'rgba(29,20,14,0.4)', [0, 1, 2].map((i) => { const y = (i - 1) * 3.5, x0 = -16 - ((t * 60 + i * 7) % 8); return [[x0, y], [x0 - 9, y + Math.sin(t * 40 + i)]]; }));
          for (let i = 0; i < 3; i++) { const k2 = (t * 4 + i / 3) % 1; shape(ctx, S, ellipsePts(-15 - k2 * 12, Math.sin(i * 2.3) * 3, 1.5 + k2 * 2.5, 1.2 + k2 * 2, 0, 8), `rgba(255,255,255,${0.9 - k2 * 0.6})`, { lw: 0.6 }); }
        }
        part(ctx, S, poly([-7, -1.8], [-13, -3], [-13, 3], [-7, 1.8]), look.color, { lw: 1 });
        part(ctx, S, ellipsePts(3, -0.5, 11 + w, 9.5 - w, 0, 22), look.color, { shadeY: 3.5 });
        shine(ctx, S, ellipsePts(7, -5.5, 3.6, 1.8, -0.5, 10));
        break;
      }
      case 'extinguisher': { // brandblusser: schuim uit de slang naar achteren
        if (boosting) for (let i = 0; i < 7; i++) {
          const k2 = (t * 4 + i / 7) % 1, r = 2 + k2 * 4.5;
          shape(ctx, S, ellipsePts(-19 - k2 * 16, -7.5 + k2 * 7 * Math.sin(i * 1.7), r, r * 0.85, 0, 9), `rgba(255,255,255,${0.97 - k2 * 0.5})`, { lw: 0.7 });
        }
        inkStroke(ctx, [[12, -4], ...quad([12, -4], [6, -13], [-8, -10], 8), [-14, -8.5]], 1.4, '#2a2a2a');
        part(ctx, S, poly([-13, -10], [-19, -9.2], [-19, -6.8], [-13, -7]), '#2a2a2a', { lw: 0.9 });
        part(ctx, S, rrect(-13, -5.5, 24, 11, 5), look.color, { shadeY: 2, pattern: () => {
          ctx.fillStyle = '#fff'; ctx.fillRect(-6, -6, 7, 12);
          ctx.fillStyle = look.color; ctx.beginPath(); ctx.moveTo(-2.5, -3); ctx.lineTo(-4.3, 2); ctx.lineTo(-0.7, 2); ctx.fill();
        } });
        shine(ctx, S, rrect(-10, -4, 17, 1.4, 0.7));
        part(ctx, S, rrect(10, -4, 5, 8, 1.5), '#3a3a3a', { lw: 1 });
        part(ctx, S, poly([12, -4], [18, -8.5], [19.2, -7], [14.5, -3.5]), '#c9ced4', { lw: 0.9 });
        part(ctx, S, ellipsePts(16.5, 1, 2.2, 2.2, 0, 10), '#fff6e0', { lw: 0.8 });
        strokes(ctx, 0.6, '#d7362b', [[[16.5, 1], [17.6, -0.2]]]);
        break;
      }
      case 'volcano': { // vulkaantje op z'n kant: krater naar achteren, lava eruit
        if (boosting) {
          flame(ctx, S, -12, 24, t);
          for (let i = 0; i < 4; i++) { const k2 = (t * 3 + i / 4) % 1; part(ctx, S, ellipsePts(-14 - k2 * 20, Math.sin(i * 2.1) * 7 * k2 - 1, 1.5, 1.3, 0, 6), '#3a2a22', { lw: 0.6 }); }
        }
        const cone = flat([sharp([-12, -3.5]), ...quad([-12, -3.5], [2, -5], [11, -10.5], 6), [13.5, -8], [14.2, 0], [13.5, 8], ...quad([11, 10.5], [2, 5], [-12, 3.5], 6).slice(0, -1), sharp([-12, 3.5])]);
        part(ctx, S, cone, '#6a5a4e', { shadeY: 3.5, pattern: () => {
          for (const [x, y, r] of [[4, -5, 1.2], [9, 4, 1.4], [0, 3, 0.9], [11, -3, 1]]) dot(ctx, x, y, r, 'rgba(40,25,15,0.35)');
          strokes(ctx, 1.7, '#ff7a1a', [[[-12, -1], [-6, -2.2], [-2, 0.4], [3, -1.2], [6, -0.2]], [[-12, 1.5], [-8, 3.2], [-4, 2.6]]]);
          strokes(ctx, 0.7, '#ffe066', [[[-12, -1], [-6, -2.2], [-2, 0.4]]]);
        } });
        part(ctx, S, ellipsePts(-12, 0, 1.9, 3.7, 0, 10), '#ffb02e', { lw: 1 });
        dot(ctx, -12, 0, 1.2, '#e0482f');
        break;
      }
      case 'afterburner': { // zonnevlam: titanium straalmotor met naverbrander en schokdiamanten in de vlam
        if (boosting) {
          const L2 = 34 + Math.sin(t * 45) * 3;
          shape(ctx, S, flat([sharp([-15, -5.5]), [-15 - L2 * 0.45, -6.5], sharp([-15 - L2, 0]), [-15 - L2 * 0.45, 6.5], sharp([-15, 5.5])]), 'rgba(110,120,255,0.55)', { lw: 0.8 });
          shape(ctx, S, flat([sharp([-15, -3.5]), [-15 - L2 * 0.4, -3], sharp([-15 - L2 * 0.8, 0]), [-15 - L2 * 0.4, 3], sharp([-15, 3.5])]), '#ffb02e', { ink: false });
          shape(ctx, S, flat([sharp([-15, -2]), sharp([-15 - L2 * 0.55, 0]), sharp([-15, 2])]), '#fff6d0', { ink: false });
          for (let i = 0; i < 4; i++) {
            const x = -21 - i * 6.5 - ((t * 30) % 1) * 0.8, s = 2.2 - i * 0.35;
            ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.moveTo(x + s * 1.4, 0); ctx.lineTo(x, -s); ctx.lineTo(x - s * 1.4, 0); ctx.lineTo(x, s); ctx.fill();
          }
        }
        // straalpijp: blauw-paars aangelopen door de hitte, met bladen
        const heat = ctx.createLinearGradient(-6, 0, -15, 0);
        heat.addColorStop(0, '#c9a14a'); heat.addColorStop(0.45, '#8a5ac8'); heat.addColorStop(1, '#3a5ad9');
        const nozzle = poly([-5, -6.8], [-15, -5.6], [-15, 5.6], [-5, 6.8]);
        part(ctx, S, nozzle, heat, { pattern: () => strokes(ctx, 0.6, 'rgba(20,20,40,0.6)', [-4.5, -2, 0.5, 3, 5.5].map((y) => [[-5, y * 1.2], [-15, y]])) });
        part(ctx, S, ellipsePts(-15, 0, 1.6, 5.4, 0, 12), boosting ? '#fff6d0' : '#ff7a1a', { lw: 0.9 });
        // romp
        const body = flat([sharp([-6, -7.2]), ...quad([-6, -7.2], [5, -9.4], [15, -8], 6), sharp([15, 8]), ...quad([15, 8], [5, 9.4], [-6, 7.2], 6)]);
        part(ctx, S, body, '#3a3f48', { shadeY: 3, pattern: () => {
          ctx.fillStyle = '#d7362b'; ctx.fillRect(0, -10, 2.4, 20);
          ctx.fillStyle = '#ffd23f';
          for (const x of [7, 10]) { ctx.beginPath(); ctx.moveTo(x, -9); ctx.lineTo(x + 2, -9); ctx.lineTo(x + 0.5, 0); ctx.lineTo(x + 2, 9); ctx.lineTo(x, 9); ctx.lineTo(x - 1.5, 0); ctx.fill(); }
          strokes(ctx, 0.5, 'rgba(255,255,255,0.25)', [[[-5, -3], [14, -3.6]], [[-5, 3], [14, 3.6]]]);
        } });
        shine(ctx, S, rrect(-3, -7.4, 16, 1.2, 0.6));
        // inlaat met een gloeiende ring en een spitse neuskegel
        part(ctx, S, ellipsePts(15.4, 0, 2.6, 8, 0, 18), '#1d1f24', { pattern: () => {
          ctx.strokeStyle = boosting ? '#ffb02e' : 'rgba(255,140,40,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(15.4, 0, 1.6, 5.6, 0, 0, Math.PI * 2); ctx.stroke();
        } });
        part(ctx, S, poly([15.5, -2.4], [21, 0], [15.5, 2.4]), '#c9ced4', { lw: 0.9 });
        break;
      }
      case 'crackers': { // vier knalbonbons: elke tik gaat er één open
        const cols = ['#d7362b', '#3f9a4a', '#3a7ad9', '#8a5ac8'];
        const pos = [[-6, -4.4], [7, -4.4], [-6, 4.4], [7, 4.4]];
        if (boosting) { const i = Math.floor(t * 8) % 4; burst(ctx, S, pos[i][0] - 11, pos[i][1], t); }
        pos.forEach(([x, y], i) => {
          for (const k of [-1, 1]) part(ctx, S, poly([x + k * 3.5, y - 1.5], [x + k * 7, y - 3.8], [x + k * 6, y], [x + k * 7, y + 3.8], [x + k * 3.5, y + 1.5]), cols[i], { lw: 0.9 });
          part(ctx, S, rrect(x - 4.5, y - 3, 9, 6, 1.5), cols[i], { lw: 1, pattern: () => {
            ctx.fillStyle = '#f5c03b'; ctx.fillRect(x - 1, y - 3, 2, 6);
            dot(ctx, x - 3, y - 1, 0.6, '#fff'); dot(ctx, x + 2.8, y + 1, 0.6, '#fff');
          } });
        });
        break;
      }
      case 'popcorn': { // bak popcorn op z'n kant, opening naar achteren: elke tik ploft er een handvol uit
        if (boosting) {
          burst(ctx, S, -17, 0, t);
          for (let i = 0; i < 6; i++) { const k2 = (t * 3 + i / 6) % 1; part(ctx, S, ellipsePts(-12 - k2 * 22, Math.sin(i * 2.4) * (2 + k2 * 8), 1.9, 1.6, 0, 7), '#fff3c4', { lw: 0.6 }); }
        }
        ctx.save();
        ctx.rotate(-Math.PI / 2); // een kwartslag naar links: wat boven zat, wijst nu naar achteren
        for (const [x, y, r] of [[-6, -8, 3], [7, -8, 3], [-2, -11.5, 3.3], [3.5, -11, 3.2], [0, -7.5, 3], [-4.5, -6, 2.6], [5, -6, 2.6]]) {
          part(ctx, S, ellipsePts(x, y, r, r * 0.9, 0, 9), '#fff3c4', { lw: 0.9 });
          dot(ctx, x + 0.6, y + 0.8, 0.7, '#f5c03b');
        }
        const tub = poly([-9, -5], [9, -5], [7, 9], [-7, 9]);
        part(ctx, S, tub, '#d7362b', { pattern: () => { ctx.fillStyle = '#fff'; for (let x = -9; x < 10; x += 6) ctx.fillRect(x, -6, 3, 16); ctx.fillStyle = 'rgba(90,40,10,0.22)'; ctx.fillRect(2, -6, 10, 16); } });
        part(ctx, S, rrect(-10, -6.5, 20, 2.6, 1), '#fff', { lw: 0.9 });
        ctx.restore();
        break;
      }
      case 'boxer': { // duveltje-uit-een-doosje: een bokshandschoen op een veer stoot naar achteren
        const ext = boosting ? 9 + Math.max(0, Math.sin(t * 30)) * 6 : 1.5;
        const gx = -4 - ext; // achterkant van de veer
        if (boosting && Math.sin(t * 30) > 0.6) burst(ctx, S, gx - 12, 0, t);
        // veer
        const coil = [[2, 0]];
        for (let i = 1; i < 9; i++) coil.push([2 + (gx - 2) * i / 9, i % 2 ? -3.2 : 3.2]);
        coil.push([gx, 0]);
        inkStroke(ctx, coil, 1.1, '#c9ced4');
        // bokshandschoen (vuist naar achteren)
        part(ctx, S, rrect(gx - 1, -3.2, 4, 6.4, 1.2), '#fff', { lw: 0.9 });
        const glove = flat([[gx - 1, -5.5], ...bez([gx - 1, -5.5], [gx - 6, -7.5], [gx - 12, -6], [gx - 12, 0], 8), ...bez([gx - 12, 0], [gx - 12, 6], [gx - 6, 7], [gx - 1, 5], 8)]);
        part(ctx, S, glove, '#d7362b', { shadeY: 2 });
        part(ctx, S, ellipsePts(gx - 5, 3.6, 3, 2, -0.3, 10), '#d7362b', { lw: 0.9 });
        shine(ctx, S, ellipsePts(gx - 7, -3.5, 2.6, 1.1, -0.3, 8));
        // doos met een open klepje
        part(ctx, S, poly([2, -7], [-3, -12.5], [-1, -13.5], [3.5, -7]), look.color, { lw: 1 });
        part(ctx, S, rrect(2, -7, 13, 14, 1.5), look.color, { shadeY: 3, pattern: () => {
          ctx.fillStyle = '#ffd23f';
          for (const [x, y] of [[5.5, -3.5], [11, 2.5]]) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 1.1 : 2.6; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.fill(); }
          ctx.fillStyle = '#fff'; ctx.fillRect(2, -7, 13, 1.6);
        } });
        part(ctx, S, rrect(14.5, -2, 3.5, 4, 1), '#c9a14a', { lw: 0.8 }); // slingertje
        break;
      }
      case 'cannon': { // piratenkanon op een houten onderstel
        if (boosting) { flame(ctx, S, -17, 20, t, -1); steam(ctx, S, -18, -1, t, true); }
        part(ctx, S, poly([-6, 2], [12, 2], [13, 7], [-4, 7]), '#7a4e2a', { shadeY: 5 });
        part(ctx, S, ellipsePts(-1, 7.5, 3.4, 3.4, 0, 12), '#5a3a20', { lw: 1, pattern: () => strokes(ctx, 0.7, '#3a2410', [[[-4.4, 7.5], [2.4, 7.5]], [[-1, 4.1], [-1, 10.9]]]) });
        dot(ctx, -1, 7.5, 0.9, '#c9a14a');
        const barrel = poly([-16, -4.8], [-13, -4.8], [-13, -3.9], [9, -5.8], [12, -5.1], [13.2, -3], [13.2, 1], [12, 3.1], [9, 3.8], [-13, 1.9], [-13, 2.8], [-16, 2.8]);
        part(ctx, S, barrel, '#2e2e33', { shadeY: 1, pattern: () => strokes(ctx, 1.2, '#55555e', [[[-6, -6], [-6, 4]], [[4, -6], [4, 5]]]) });
        shine(ctx, S, rrect(-10, -4.4, 18, 1.1, 0.5));
        part(ctx, S, ellipsePts(15, -1, 1.9, 1.9, 0, 8), '#2e2e33', { lw: 0.9 });
        strokes(ctx, 0.8, '#7a5a3a', [[[9.5, -5.8], [10.5, -8.5]]]);
        if (boosting || Math.sin(t * 20) > 0) burst(ctx, S, 10.6, -9, t * 0.2);
        break;
      }
      case 'plasma': { // teslaspoel met een gloeiende bliksembol: altijd een beetje knetteren, bij elke knal een flits
        const ox = 7, oy = -1, R = 7.5, pulse = 0.5 + 0.5 * Math.sin(t * 9);
        const zig = (x0, y0, x1, y1, seed, n = 6, amp = 1.8) => {
          const pts = [[x0, y0]];
          for (let j = 1; j < n; j++) { const s = j / n; pts.push([x0 + (x1 - x0) * s + Math.sin(t * 41 + seed * 7.3 + j * 3.1) * amp, y0 + (y1 - y0) * s + Math.cos(t * 37 + seed * 5.1 + j * 2.3) * amp]); }
          pts.push([x1, y1]);
          return pts;
        };
        const bolt = (segs, w) => { strokes(ctx, w + 1.6, 'rgba(90,200,255,0.55)', segs); strokes(ctx, w, '#ffffff', segs); };
        // gloed eromheen
        const halo = ctx.createRadialGradient(ox, oy, R * 0.6, ox, oy, R + 7 + pulse * 2 + (boosting ? 5 : 0));
        halo.addColorStop(0, 'rgba(120,220,255,0.55)'); halo.addColorStop(1, 'rgba(120,220,255,0)');
        ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(ox, oy, R + 14, 0, Math.PI * 2); ctx.fill();
        if (boosting) {
          ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(-8, 0, 13, 0, Math.PI * 2); ctx.fill();
          bolt([zig(-14, -3, -30, -9, 1), zig(-14, 0, -32, 1, 2), zig(-14, 3, -28, 10, 3)], 1);
        }
        // twee polen achter met een boogje ertussen
        for (const y of [-5, 5]) part(ctx, S, poly([-12, y - 1], [-16, y - 0.6], [-16, y + 0.6], [-12, y + 1]), '#8d99a6', { lw: 0.8 });
        bolt([zig(-16, -5, -16, 5, 9, 4, 1.6)], 0.6);
        // spoel: donkere voet, koperen wikkelingen, ring om de bol
        part(ctx, S, rrect(-13, -5.5, 15, 11, 2), '#c9823a', { shadeY: 2.5, pattern: () => {
          strokes(ctx, 0.55, '#7d4f22', Array.from({ length: 12 }, (_, i) => [[-12 + i * 1.2, -6], [-11.4 + i * 1.2, 6]]));
          ctx.fillStyle = 'rgba(255,230,170,0.5)'; ctx.fillRect(-13, -4.5, 15, 1.2);
        } });
        for (const x of [-14.5, 1.5]) part(ctx, S, rrect(x, -7, 2.4, 14, 1), '#2e2e33', { lw: 1 });
        // bol
        const orb = ctx.createRadialGradient(ox - 2, oy - 2, 0.5, ox, oy, R);
        orb.addColorStop(0, '#ffffff'); orb.addColorStop(0.35, '#aef0ff'); orb.addColorStop(0.75, '#3aa8e8'); orb.addColorStop(1, '#1a3a8a');
        part(ctx, S, ellipsePts(ox, oy, R, R, 0, 22), orb, { pattern: () => {
          const segs = [];
          for (let k2 = 0; k2 < 5; k2++) { const a = (k2 / 5) * Math.PI * 2 + t * 3 + Math.sin(t * 7 + k2); segs.push(zig(ox, oy, ox + Math.cos(a) * R, oy + Math.sin(a) * R, k2, 4, 1.2)); }
          strokes(ctx, 0.7, 'rgba(255,255,255,0.9)', segs);
        } });
        // vonken die van de bol af springen
        const out = [];
        for (let k2 = 0; k2 < (boosting ? 4 : 2); k2++) {
          const a = -Math.PI * 0.5 + Math.sin(t * 5.3 + k2 * 2.1) * 1.6 + k2 * 1.3, r1 = R + 5 + Math.sin(t * 23 + k2) * 2;
          out.push(zig(ox + Math.cos(a) * R, oy + Math.sin(a) * R, ox + Math.cos(a) * r1, oy + Math.sin(a) * r1, k2 + 4, 3, 1.2));
        }
        bolt(out, 0.6);
        shine(ctx, S, ellipsePts(ox - 2.6, oy - 3.6, 2.4, 1.1, -0.6, 8));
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

  // ---------- lading ----------
  const FRUIT = {
    coconut: { r: 4.2, color: '#7a4e2a' },
    melon: { r: 6, color: '#3f8a3a' },
    peanut: { r: 3.2, color: '#d8b071' },
    pineapple: { r: 4.4, color: '#f5c03b' },
    egg: { r: 4.4, color: '#fbf3dc' },
    pumpkin: { r: 8, color: '#e8781f' },
    omega: { r: 4.6, color: '#141826' },
    moonrock: { r: 4.8, color: '#9a9aa0' },
  };
  const FRUIT_COUNT = { coconut: 3, melon: 2, peanut: 6, pineapple: 3, egg: 4, pumpkin: 1, omega: 3, moonrock: 3 };
  // één stuk afwerp-lading rond (0,0)
  function fruitShape(ctx, S, fruit, x = 0, y = 0) {
    const f = FRUIT[fruit] || FRUIT.coconut;
    if (fruit === 'omega') return omegaOrb(ctx, x, y, f.r);
    if (fruit === 'moonrock') return KH.moonGear.rock(ctx, x, y, f.r);
    if (fruit === 'melon') {
      const m = ellipsePts(x, y, f.r * 1.15, f.r, 0, 16);
      shape(ctx, S, m, f.color);
      ctx.save(); clipTo(ctx, m); ctx.strokeStyle = '#25591f'; ctx.lineWidth = 1.2;
      ctx.beginPath(); for (const dx of [-4, 0, 4]) { ctx.moveTo(x + dx, y - f.r); ctx.quadraticCurveTo(x + dx * 1.6, y, x + dx, y + f.r); } ctx.stroke(); ctx.restore();
      shape(ctx, S, m, null);
    } else if (fruit === 'pineapple') {
      shape(ctx, S, flat([sharp([x - 2, y - f.r]), sharp([x - 4, y - f.r - 5]), sharp([x, y - f.r - 2]), sharp([x + 4, y - f.r - 5]), sharp([x + 2, y - f.r])]), '#4f8a2a', { lw: 0.9 });
      const a = ellipsePts(x, y, f.r * 0.85, f.r * 1.1, 0, 14);
      shape(ctx, S, a, f.color);
      ctx.save(); clipTo(ctx, a); ctx.strokeStyle = '#a8741a'; ctx.lineWidth = 0.8; ctx.beginPath();
      for (let k = -8; k <= 8; k += 3) { ctx.moveTo(x + k - 5, y - 6); ctx.lineTo(x + k + 5, y + 6); ctx.moveTo(x + k + 5, y - 6); ctx.lineTo(x + k - 5, y + 6); }
      ctx.stroke(); ctx.restore(); shape(ctx, S, a, null);
    } else if (fruit === 'egg') {
      const e = ellipsePts(x, y, f.r * 0.85, f.r * 1.1, 0, 14);
      shape(ctx, S, e, f.color);
      shade(ctx, S, e, y + 1.5);
      for (const [dx, dy] of [[-1.5, -2], [1.5, 1], [-0.5, 2.5]]) shape(ctx, S, ellipsePts(x + dx, y + dy, 0.7, 0.6, 0, 5), '#d8c49a', { ink: false });
    } else if (fruit === 'pumpkin') {
      for (const dx of [-4, 4, 0]) shape(ctx, S, ellipsePts(x + dx, y, f.r * 0.6, f.r * 0.8, 0, 14), dx ? '#d0661a' : f.color, { lw: 1 });
      inkStroke(ctx, [[x, y - f.r * 0.8], [x + 1, y - f.r - 2]], 1.4, '#4f6a2a');
    } else if (fruit === 'peanut') {
      shape(ctx, S, rrect(x - 3.5, y - 3.5, 7, 7, 2.4), '#f2e6cc', { lw: 1 }); // zakje
      ctx.fillStyle = '#a07a40'; ctx.font = 'bold 4px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('P', x, y + 0.3);
    } else {
      const c = ellipsePts(x, y, f.r, f.r * 0.92, 0, 14);
      shape(ctx, S, c, f.color);
      shade(ctx, S, c, y + 1);
      for (const [dx, dy] of [[1.4, -1.2], [2.4, 0.4], [0.6, 0.6]]) shape(ctx, S, ellipsePts(x + dx, y + dy, 0.6, 0.6, 0, 5), '#2a1810', { ink: false });
    }
  }
  // het voorwerp zelf rond (0,0); n = hoeveel stuks er (nog) in het netje zitten
  function payloadShape(ctx, look, t, n) {
    if (look.omega && look.type !== 'net') return omegaPayload(ctx, look, t, n);
    if (look.moon && look.type !== 'net') return KH.moonGear.payload(ctx, look, t, n);
    const S = pen((look.type + (look.fruit || '')).length * 13, t);
    switch (look.type) {
      case 'net': {
        const f = FRUIT[look.fruit] || FRUIT.coconut;
        const count = n ?? (FRUIT_COUNT[look.fruit] || 3);
        const per = look.fruit === 'peanut' ? 3 : look.fruit === 'egg' ? 2 : count; // pinda's en eieren: twee rijtjes
        for (let i = 0; i < count; i++) {
          const row = Math.floor(i / per), col = i % per, inRow = Math.min(per, count - row * per);
          fruitShape(ctx, S, look.fruit, (col - (inRow - 1) / 2) * f.r * 1.9, 2 + row * -f.r * 1.7);
        }
        // netje eromheen
        const w = Math.max(1, Math.min(count, per)) * f.r + 3;
        ctx.strokeStyle = 'rgba(60,40,20,0.75)'; ctx.lineWidth = 0.6;
        ctx.beginPath();
        for (let x = -w; x <= w; x += 2.6) { ctx.moveTo(x, -f.r - 1); ctx.lineTo(x * 0.6, f.r + 3); }
        ctx.stroke();
        line(ctx, S, [[-w, -f.r - 1], [w, -f.r - 1]], 1.1);
        break;
      }
      case 'purse': {
        const bag = flat([[-6, -5], ...quad([-6, -5], [-12, 8], [0, 8], 6), ...quad([0, 8], [12, 8], [6, -5], 6)]);
        shape(ctx, S, bag, look.color || '#8a5a2a');
        shade(ctx, S, bag, 3);
        shape(ctx, S, flat([sharp([-6, -5]), sharp([-8, -9]), sharp([0, -6.5]), sharp([8, -9]), sharp([6, -5])]), '#a36c34', { lw: 1 });
        line(ctx, S, [[-6, -5.5], [6, -5.5]], 1.2);
        shape(ctx, S, ellipsePts(0, 2, 3.4, 3.4, 0, 12), '#ffd23f', { lw: 1 });
        ctx.fillStyle = '#a77a00'; ctx.font = 'bold 4px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(look.label || '×2', 0, 2.3);
        break;
      }
      case 'whistle': {
        line(ctx, S, [[-9, -6], ...quad([-9, -6], [-4, -12], [2, -4], 6)], 0.8); // koordje
        const w = flat([sharp([-6, -3]), sharp([4, -3]), ...quad([4, -3], [11, -3], [10, 3], 5), ...quad([10, 3], [6, 7], [1, 4], 5), sharp([-6, 1])]);
        shape(ctx, S, w, '#f5c03b');
        shade(ctx, S, w, 1.5);
        shape(ctx, S, rrect(-1, -2.4, 3, 2, 0.5), '#2a1810', { ink: false });
        if (Math.sin(t * 4) > 0) for (const [x, y] of [[13, -6], [16, -2]]) line(ctx, S, [[x, y], [x + 3, y - 1.5]], 0.7);
        break;
      }
      case 'pump': {
        // ballon aan een touwtje, met een handpompje
        line(ctx, S, [[4, -2], [8, -8]], 0.7);
        const b = ellipsePts(9, -13, 5, 6, 0.2, 14);
        shape(ctx, S, b, '#e84a8a');
        shine(ctx, S, ellipsePts(7.5, -15, 1.3, 2, 0.3, 8));
        shape(ctx, S, rrect(-5, -6, 6, 13, 1.5), '#3a7ad9');
        shade(ctx, S, rrect(-5, -6, 6, 13, 1.5), 1);
        inkStroke(ctx, [[-2, -6], [-2, -11]], 1.2, '#888');
        inkStroke(ctx, [[-7, -11], [3, -11]], 1.8, '#5a3a20');
        line(ctx, S, [[1, 4], [4, -2]], 0.9);
        break;
      }
      case 'spring': { // één of meer veren naast elkaar
        const k = n ?? look.n ?? 1;
        for (let j = 0; j < k; j++) {
          const ox = (j - (k - 1) / 2) * 11;
          shape(ctx, S, rrect(ox - 5, 5, 10, 3, 1), '#555', { lw: 1 });
          const pts = [];
          for (let i = 0; i <= 40; i++) { const u = i / 40, a = u * Math.PI * 2 * 4.5; pts.push([ox + Math.cos(a) * 4, 5 - u * 12 + Math.sin(a) * 1.1]); }
          inkStroke(ctx, pts, 1.3, '#c9ced4');
          shape(ctx, S, rrect(ox - 5, -10, 10, 3, 1), look.color || '#d7362b', { lw: 1 });
        }
        break;
      }
      case 'clover': { // klavertje vier
        inkStroke(ctx, [[0, 2], [2, 11]], 1.3, '#3f7a2a');
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          shape(ctx, S, ellipsePts(Math.cos(a) * 4.5, Math.sin(a) * 4.5, 4.2, 3.4, a, 10), '#5aa83f', { lw: 1 });
        }
        shape(ctx, S, ellipsePts(0, 0, 1.6, 1.6, 0, 6), '#3f7a2a', { lw: 0.8 });
        break;
      }
      case 'goldfeather': {
        const f = flat([sharp([-12, 6]), ...quad([-12, 6], [-4, -10], [12, -8], 8), sharp([12, -8]), ...quad([12, -8], [2, 4], [-12, 6], 8)]);
        shape(ctx, S, f, '#f5c03b');
        shade(ctx, S, f, 0);
        line(ctx, S, [[-14, 8], ...quad([-14, 8], [0, -2], [11, -7], 6)], 1);
        shine(ctx, S, ellipsePts(0, -4, 4, 1, -0.5, 8));
        break;
      }
      case 'chute': { // opgevouwen parachute in een pakje
        shape(ctx, S, rrect(-8, -7, 16, 14, 3), '#3f8a4f');
        shade(ctx, S, rrect(-8, -7, 16, 14, 3), 2);
        shape(ctx, S, rrect(-3, -9, 6, 3, 1), '#e0482f', { lw: 0.9 }); // trekkoord
        line(ctx, S, [[-8, -1], [8, -1]], 0.8);
        break;
      }
      case 'candy': { // snoepje in een papiertje
        shape(ctx, S, flat([sharp([-6, 0]), sharp([-12, -5]), sharp([-12, 5])]), '#7fd0e8', { lw: 0.9 });
        shape(ctx, S, flat([sharp([6, 0]), sharp([12, -5]), sharp([12, 5])]), '#7fd0e8', { lw: 0.9 });
        const c = ellipsePts(0, 0, 7, 6, 0, 16);
        shape(ctx, S, c, '#ff6fb5');
        ctx.save(); clipTo(ctx, c); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.beginPath();
        for (let k = -10; k <= 10; k += 4) { ctx.moveTo(k - 4, 6); ctx.lineTo(k + 4, -6); } ctx.stroke(); ctx.restore();
        shape(ctx, S, c, null);
        break;
      }
      case 'boom': { // springlading: n = hoeveel er nog zijn (in de winkel: allemaal)
        const it = KH.catalog.payload.items.find((i) => i.look === look);
        const k = n ?? (it && it.count) ?? 1;
        const fuse = (x, y, dx) => { // lontje met een sissend vonkje
          line(ctx, S, [[x, y], ...quad([x, y], [x + dx, y - 5], [x + dx * 1.6, y - 6], 5)], 0.8);
          if (Math.sin(t * 18 + x) > -0.2) shape(ctx, S, ellipsePts(x + dx * 1.6, y - 6.5, 1.3, 1.3, 0, 6), '#ffd23f', { lw: 0.6 });
        };
        for (let j = 0; j < k; j++) {
          const ox = (j - (k - 1) / 2) * (look.style === 'rotje' ? 9 : 12);
          switch (look.style) {
            case 'rotje': // bosje van drie rode knalstaafjes
              for (const dx of [-3, 0, 3]) shape(ctx, S, rrect(ox + dx - 1.4, -5 + Math.abs(dx) * 0.4, 2.8, 11, 0.8), '#d7362b', { lw: 0.9 });
              shape(ctx, S, rrect(ox - 4.6, 0, 9.2, 2, 0.5), '#f5c03b', { lw: 0.7 });
              fuse(ox, -5, 1.5);
              break;
            case 'vat': { // houten vaatje met ijzeren banden
              const v = flat([[ox - 6, -7], ...quad([ox - 6, -7], [ox - 9, 0], [ox - 6, 7], 5), [ox + 6, 7], ...quad([ox + 6, 7], [ox + 9, 0], [ox + 6, -7], 5)]);
              shape(ctx, S, v, '#c58a4c');
              for (const dx of [-3, 3]) line(ctx, S, [[ox + dx, -6.5], [ox + dx, 6.5]], 0.5); // duigen
              for (const y of [-4, 4]) inkStroke(ctx, [[ox - 7.6, y], [ox + 7.6, y]], 1.2, '#4a5560');
              ctx.fillStyle = '#2a1810'; ctx.font = 'bold 4px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('KRUIT', ox, 0.3);
              fuse(ox + 2, -7, 2);
              break;
            }
            case 'dynamiet': // drie staven met tape
              for (const dx of [-3.4, 0, 3.4]) shape(ctx, S, rrect(ox + dx - 1.8, -6, 3.6, 13, 1.2), '#c8302a', { lw: 0.9 });
              shape(ctx, S, rrect(ox - 5.6, -1.5, 11.2, 3, 0.6), '#2e2e33', { lw: 0.7 });
              fuse(ox, -6, -2);
              break;
            case 'kist': { // houten kist met GEVAAR erop
              shape(ctx, S, rrect(ox - 9, -7, 18, 14, 1), '#c99a5a');
              shade(ctx, S, rrect(ox - 9, -7, 18, 14, 1), 3);
              line(ctx, S, [[ox - 9, -2.5], [ox + 9, -2.5]], 0.7);
              shape(ctx, S, flat([sharp([ox, -1]), sharp([ox - 4, 6]), sharp([ox + 4, 6])]), '#f5c03b', { lw: 0.7 });
              ctx.fillStyle = '#2a1810'; ctx.font = 'bold 4.5px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText('!', ox, 3.4); ctx.font = 'bold 3.4px sans-serif'; ctx.fillText('GEVAAR', ox, -4.6);
              break;
            }
            default: { // ronde zwarte bom
              const b = ellipsePts(ox, 1, 6, 6, 0, 16);
              shape(ctx, S, b, '#2e2e33');
              shine(ctx, S, ellipsePts(ox - 2.2, -1.4, 1.4, 2, 0.6, 8));
              shape(ctx, S, rrect(ox - 1.8, -7, 3.6, 2.6, 0.6), '#7d776e', { lw: 0.8 });
              fuse(ox, -7, 2);
            }
          }
        }
        break;
      }
      case 'windbag': {
        const bag = flat([[-4, -6], ...quad([-4, -6], [-14, -4], [-11, 5], 6), ...quad([-11, 5], [0, 12], [11, 5], 6), ...quad([11, 5], [14, -4], [4, -6], 6)]);
        shape(ctx, S, bag, '#9fd3e6');
        shade(ctx, S, bag, 3);
        shape(ctx, S, rrect(-4.5, -9, 9, 3.4, 1), '#b0793f', { lw: 1 }); // knoop
        ctx.strokeStyle = 'rgba(40,90,120,0.7)'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.arc(-2, 1.5, 3, 0, Math.PI * 1.5); ctx.moveTo(4, 3); ctx.arc(4, 1, 2, Math.PI * 0.5, Math.PI * 2); ctx.stroke();
        break;
      }
    }
  }
  // ---------- Omega: hypertechnologische spullen (zwart titanium, neonranden, gloed en een Ω) ----------
  const OM = { body: '#141826', panel: '#262d4a', edge: '#4d5a8c', neon: '#38f2ff', pink: '#ff3ad8', core: '#eafcff' };
  const omNow = (t) => t || performance.now() / 1000;
  // gloed: shadowBlur werkt in schermpixels, dus omrekenen met de huidige schaal
  function glow(ctx, color, units, fn) {
    const m = ctx.getTransform();
    ctx.save();
    ctx.shadowColor = color; ctx.shadowBlur = units * Math.hypot(m.a, m.b);
    fn();
    ctx.restore();
  }
  // neonlijn: gekleurde gloed met een wit hart
  function neon(ctx, segs, w, color = OM.neon, units = 2.5) {
    glow(ctx, color, units, () => strokes(ctx, w, color, segs));
    strokes(ctx, w * 0.35, 'rgba(255,255,255,0.9)', segs);
  }
  function omegaMark(ctx, x, y, size, color = OM.neon) {
    glow(ctx, color, 2.2, () => {
      ctx.fillStyle = color; ctx.font = `bold ${size}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Ω', x, y);
    });
  }
  function glowBall(ctx, x, y, r, inner, outer) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, inner); g.addColorStop(1, outer);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // regenboog-licht van cyaan naar paars naar roze (voor zeilen en kristallen)
  function holo(ctx, x0, y0, x1, y1, a = 0.6) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, `rgba(56,242,255,${a})`); g.addColorStop(0.5, `rgba(140,96,255,${a * 0.85})`); g.addColorStop(1, `rgba(255,58,216,${a})`);
    return g;
  }

  // slee: zwevende plank op straalkussens (glide) of op magnetische zuigers (hop)
  function omegaSled(ctx, look) {
    const t = performance.now() / 1000, S = pen(77), p = 0.5 + 0.5 * Math.sin(t * 6);
    if (look.style === 'hop') {
      for (const x of [-13, 11]) {
        const ext = 1.2 + Math.sin(t * 5 + x) * 0.8;
        part(ctx, S, rrect(x - 3.2, 4, 6.4, 4.2 + ext, 1), OM.panel, { lw: 0.9 });
        part(ctx, S, rrect(x - 1.5, 7.6 + ext, 3, 2.6, 0.6), '#9aa6b8', { lw: 0.8 });
        neon(ctx, [[[x - 3.4, 5.4], [x + 3.4, 5.4]], [[x - 3.4, 7.2], [x + 3.4, 7.2]]], 0.7, OM.pink);
      }
      part(ctx, S, rrect(-19, 11.4, 36, 2.2, 1), OM.body, { lw: 0.9 });
      neon(ctx, [[[-17, 12.5], [15, 12.5]]], 0.5, OM.pink, 2);
    } else {
      for (const x of [-14, 12]) {
        const g = ctx.createRadialGradient(x, 7, 0.4, x, 8.5, 9);
        g.addColorStop(0, 'rgba(210,255,255,0.95)'); g.addColorStop(0.35, `rgba(56,242,255,${0.35 + 0.25 * p})`); g.addColorStop(1, 'rgba(56,242,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, 8.5, 10, 5.5, 0, 0, Math.PI * 2); ctx.fill();
        part(ctx, S, ellipsePts(x, 5, 4.6, 1.9, 0, 12), OM.panel, { lw: 0.9 });
        neon(ctx, [[[x - 3, 6], [x + 3, 6]]], 0.6);
      }
    }
    // dek: zwart titanium met panelen en een scherpe neus
    const deck = poly([-29, 1.5], [-25, -2], [18, -2.6], [27.5, 1.2], [18, 5], [-25, 5]);
    part(ctx, S, deck, OM.body, { pattern: () => {
      ctx.fillStyle = OM.panel; ctx.fillRect(-22, -3, 11, 3.2); ctx.fillRect(-7, -3, 17, 3.2);
      strokes(ctx, 0.4, OM.edge, [[[-11, -3], [-11, 6]], [[-7, -3], [-7, 6]], [[10, -3], [10, 6]]]);
    } });
    const c = look.style === 'hop' ? OM.pink : OM.neon;
    neon(ctx, [[[-26, 1.7], [24, 1.7]]], 0.9, c);
    part(ctx, S, poly([-24, -2], [-33, -11.5], [-29.5, -11.5], [-17, -2]), OM.panel, { lw: 0.9 });
    neon(ctx, [[[-32.5, -11], [-23.5, -2.2]]], 0.6, OM.pink);
    omegaMark(ctx, 1.5, -0.2, 4.2, c);
    glow(ctx, c, 3, () => dot(ctx, 25.5, 1.3, 0.9 + p * 0.4, '#ffffff'));
  }

  // vlieger: zeil van licht tussen titanium ribben
  KITES.omegaGlide = { top: 33, draw(ctx, S, look, K) {
    const { X, Y } = K, t = omNow(K.t);
    // groot gebold zeil: een sikkel van licht
    const out = curve([X(0), Y + 1], [[X(0.04), Y - 28], [X(0.5), Y - 38], [X(1), Y - 22], true], [[X(0.78), Y - 7], [X(0.4), Y - 1], [X(0), Y + 1], true]);
    part(ctx, S, out, holo(ctx, X(0), Y, X(1), Y - 10, 0.62), { pattern: () => {
      // ribben en een lichtgolf die over het zeil loopt
      strokes(ctx, 0.9, 'rgba(20,24,38,0.75)', [0.18, 0.36, 0.54, 0.72, 0.88].map((u) => [[X(u * 0.85 + 0.04), Y + 2], [X(u), Y - 40]]));
      const sx = X(1 - ((t * 0.45) % 1.4) + 0.2);
      const band = ctx.createLinearGradient(sx - 8, 0, sx + 8, 0);
      band.addColorStop(0, 'rgba(255,255,255,0)'); band.addColorStop(0.5, 'rgba(255,255,255,0.55)'); band.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = band; ctx.fillRect(sx - 8, Y - 40, 16, 46);
    } });
    neon(ctx, [out.slice(0, Math.ceil(out.length / 2))], 0.9, OM.neon);
    part(ctx, S, rrect(X(0.97), Y + 0.4, X(0.03) - X(0.97), 2.6, 1.2), OM.body, { lw: 1 });
    neon(ctx, [[[X(0.95), Y + 1.7], [X(0.05), Y + 1.7]]], 0.5, OM.pink, 2);
    omegaMark(ctx, X(0.45), Y - 17, 13);
    for (const [u, dy] of [[0.02, 0], [1, -22]]) glow(ctx, OM.pink, 3, () => dot(ctx, X(u), Y + dy, 1.2, '#ffffff'));
  } };

  // vlieger: zwarte naald met neonranden, delta-vleugels en een gloeiende uitlaat
  KITES.omegaSpeed = { top: 15, draw(ctx, S, look, K) {
    const { X, Y } = K, t = omNow(K.t), p = 0.5 + 0.5 * Math.sin(t * 14);
    const wings = wingPair(ctx, S, K, { u0: 0.42, u1: 0.78, h: 15, color: OM.panel, far: OM.body, lines: 'rgba(56,242,255,0.7)' });
    // uitlaatgloed achteraan
    glowBall(ctx, X(1.06), Y - 1.2, 7 + p * 2, 'rgba(255,255,255,0.95)', 'rgba(255,58,216,0)');
    wings.far();
    part(ctx, S, poly([X(0.8), Y - 4.3], [X(1.03), Y - 14], [X(1.09), Y - 14], [X(1), Y - 4.3]), OM.panel, { lw: 1 });
    neon(ctx, [[[X(0.82), Y - 4.6], [X(1.03), Y - 13.6]]], 0.6, OM.pink);
    const body = poly([X(-0.08), Y - 0.6], [X(0.22), Y - 4.2], [X(0.86), Y - 4.6], [X(1), Y - 5.5], [X(1), Y + 3.2], [X(0.86), Y + 2.6], [X(0.22), Y + 2.6]);
    part(ctx, S, body, OM.body, { pattern: () => {
      ctx.fillStyle = OM.panel; ctx.fillRect(X(0.8), Y - 5, X(0.5) - X(0.8), 3);
      strokes(ctx, 0.4, OM.edge, [[[X(0.5), Y - 5], [X(0.5), Y + 3]], [[X(0.7), Y - 5], [X(0.7), Y + 3]]]);
    } });
    neon(ctx, [[[X(0.02), Y - 0.4], [X(0.95), Y - 0.4]]], 0.7);
    // cockpit met gloeiend vizier
    const v = ellipsePts(X(0.3), Y - 3.6, 4.6, 1.9, 0, 12);
    part(ctx, S, v, holo(ctx, X(0.4), Y - 5, X(0.2), Y - 2, 0.95), { lw: 0.9 });
    omegaMark(ctx, X(0.93), Y - 8.5, 4.6, OM.pink);
    wings.near();
  } };

  // raketten rond (0,0), neus naar rechts, straal naar links
  function omegaRocket(ctx, look, boosting, t) {
    t = omNow(t);
    const S = pen(91, t), p = 0.5 + 0.5 * Math.sin(t * 9);
    if (look.type === 'omegaHold') { // fusiereactor met een blauwe plasmastraal
      if (boosting) {
        const L = 32 + Math.sin(t * 40) * 3;
        const beam = (h, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-16, -h); ctx.lineTo(-16 - L, -h * 0.35); ctx.lineTo(-16 - L, h * 0.35); ctx.lineTo(-16, h); ctx.fill(); };
        glow(ctx, OM.neon, 5, () => beam(5.5, 'rgba(56,242,255,0.45)'));
        beam(3.2, 'rgba(120,250,255,0.85)');
        beam(1.3, '#ffffff');
        for (let i = 0; i < 3; i++) {
          const x = -20 - ((t * 60 + i * 11) % 30);
          ctx.strokeStyle = `rgba(160,250,255,${0.8 - (x + 20) / -40})`; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.ellipse(x, 0, 1.2, 4.5 - ((-x - 20) / 30) * 2, 0, 0, Math.PI * 2); ctx.stroke();
        }
      } else glowBall(ctx, -17, 0, 6, `rgba(56,242,255,${0.4 + 0.3 * p})`, 'rgba(56,242,255,0)');
      part(ctx, S, poly([-11, -5], [-17, -7], [-17, 7], [-11, 5]), OM.panel, { lw: 1 });
      part(ctx, S, rrect(-12, -7.5, 26, 15, 3.2), OM.body, { pattern: () => {
        ctx.fillStyle = OM.panel; ctx.fillRect(-12, -7.5, 26, 3.4);
      } });
      neon(ctx, [[[-7, -7], [-7, 7]], [[9, -7], [9, 7]]], 0.6);
      // venster met de kern
      part(ctx, S, ellipsePts(1, 0.6, 4.4, 4.4, 0, 16), '#0b0d16', { lw: 1 });
      glowBall(ctx, 1, 0.6, 4 + p, '#ffffff', 'rgba(56,242,255,0.15)');
      glow(ctx, OM.neon, 3, () => { ctx.strokeStyle = OM.neon; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.ellipse(1, 0.6, 3, 1.2, t * 4, 0, Math.PI * 2); ctx.stroke(); });
      part(ctx, S, poly([14, -6.6], [23, 0], [14, 6.6]), OM.panel, { lw: 1 });
      neon(ctx, [[[14.5, -6], [22, 0], [14.5, 6]]], 0.6, OM.pink);
      omegaMark(ctx, -2.5, -5.6, 3.4);
      return;
    }
    if (look.type === 'omegaOne') { // gevangen sterretje in een kooi
      const sx = 2, R = 6.5;
      if (boosting) {
        const L = 34 + Math.sin(t * 50) * 4;
        for (const [h, c, l] of [[8, 'rgba(255,58,216,0.45)', 1], [5, 'rgba(255,200,250,0.85)', 0.8], [2.2, '#ffffff', 0.6]]) {
          ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-6, -h); ctx.quadraticCurveTo(-6 - L * l * 0.5, -h * 1.3, -6 - L * l, 0); ctx.quadraticCurveTo(-6 - L * l * 0.5, h * 1.3, -6, h); ctx.fill();
        }
        glow(ctx, OM.pink, 3, () => strokes(ctx, 0.6, '#ffe6fb', Array.from({ length: 6 }, (_, i) => {
          const a = Math.PI + (i - 2.5) * 0.32 + Math.sin(t * 30 + i) * 0.08, r0 = 9, r1 = 18 + ((t * 80 + i * 7) % 14);
          return [[-4 + Math.cos(a) * r0, Math.sin(a) * r0], [-4 + Math.cos(a) * r1, Math.sin(a) * r1]];
        })));
      }
      glowBall(ctx, sx, 0, R + 5 + p * 2 + (boosting ? 4 : 0), 'rgba(255,230,250,0.9)', 'rgba(255,58,216,0)');
      const star = ctx.createRadialGradient(sx - 1.5, -1.5, 0.5, sx, 0, R);
      star.addColorStop(0, '#ffffff'); star.addColorStop(0.45, '#ffe08a'); star.addColorStop(1, '#ff3ad8');
      ctx.fillStyle = star; ctx.beginPath(); ctx.arc(sx, 0, R, 0, Math.PI * 2); ctx.fill();
      // kooi: titanium beugels met neonpunten
      for (const a of [-0.9, 0, 0.9]) {
        const pts = [];
        for (let i = 0; i <= 12; i++) { const b = -Math.PI / 2 + (i / 12) * Math.PI; pts.push([sx + Math.cos(b) * Math.cos(a) * (R + 1.2), Math.sin(b) * (R + 1.2)]); }
        inkStroke(ctx, pts, 1.3, OM.body);
      }
      inkStroke(ctx, ellipsePts(sx, 0, R + 1.2, R + 1.2, 0, 24).concat([[sx + R + 1.2, 0]]), 1.4, OM.body);
      part(ctx, S, poly([-10, -6], [-5, -8], [-5, 8], [-10, 6]), OM.panel, { lw: 1 });
      part(ctx, S, poly([9.5, -3], [18, 0], [9.5, 3]), OM.panel, { lw: 1 });
      neon(ctx, [[[-9.5, -5.6], [-9.5, 5.6]], [[10, -2.6], [17.4, 0], [10, 2.6]]], 0.6, OM.pink);
      for (const [x, y] of [[sx, -R - 1.2], [sx, R + 1.2]]) glow(ctx, OM.neon, 2, () => dot(ctx, x, y, 0.9, OM.neon));
      omegaMark(ctx, -7.5, -10.5, 3.6, OM.pink);
      return;
    }
    // omegaShots: railkanon met zes geladen cellen
    if (boosting) {
      const k = (t * 3) % 1;
      glow(ctx, OM.neon, 4, () => {
        ctx.strokeStyle = `rgba(120,250,255,${1 - k})`; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(-18 - k * 14, 0, 2 + k * 3, 5 + k * 9, 0, 0, Math.PI * 2); ctx.stroke();
      });
      const zz = [[-14, 0]];
      for (let i = 1; i <= 6; i++) zz.push([-14 - i * 4, Math.sin(t * 60 + i * 2.3) * 2]);
      neon(ctx, [zz], 1, OM.neon, 4);
    }
    for (const y of [-7.5, 4.5]) {
      part(ctx, S, rrect(-15, y, 36, 3, 1), OM.panel, { lw: 1 });
      neon(ctx, [[[-14, y + (y < 0 ? 3 : 0)], [20, y + (y < 0 ? 3 : 0)]]], 0.5);
    }
    part(ctx, S, rrect(-10, -4.5, 22, 9, 1.6), OM.body, { lw: 1 });
    for (let i = 0; i < 6; i++) {
      const on = (Math.floor(t * 8) + i) % 6 !== 0;
      ctx.fillStyle = on ? OM.neon : '#1f3340';
      glow(ctx, OM.neon, on ? 2 : 0, () => ctx.fillRect(-8.5 + i * 3.4, -2, 2.3, 4));
    }
    part(ctx, S, curve([21, -7.5], [[26, -7.5], [26, 7.5], [21, 7.5], true]), OM.body, { lw: 1 });
    omegaMark(ctx, 23, 0, 4.2, OM.pink);
  }

  // afwerp-bol: donkere energiebol met een neonring en een gloeiende kern
  function omegaOrb(ctx, x, y, r) {
    const t = performance.now() / 1000;
    glowBall(ctx, x, y, r + 3, 'rgba(56,242,255,0.5)', 'rgba(56,242,255,0)');
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0.3, x, y, r);
    g.addColorStop(0, '#5a6aa8'); g.addColorStop(1, OM.body);
    shape(ctx, pen(41), ellipsePts(x, y, r, r, 0, 16), g, { lw: 1 });
    glowBall(ctx, x, y, r * 0.55, '#ffffff', 'rgba(255,58,216,0.2)');
    glow(ctx, OM.neon, 2, () => { ctx.strokeStyle = OM.neon; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.3, Math.sin(t * 2 + x) * 0.3, 0, Math.PI * 2); ctx.stroke(); });
  }

  // lading: kristal, sprongschijf en implosiebom rond (0,0); n = hoeveel er (nog) zijn
  function omegaPayload(ctx, look, t, n) {
    t = omNow(t);
    const S = pen(63, t), p = 0.5 + 0.5 * Math.sin(t * 5);
    if (look.type === 'omegaCharm') {
      const bob = Math.sin(t * 3) * 1;
      glowBall(ctx, 0, bob, 13, `rgba(160,120,255,${0.35 + 0.2 * p})`, 'rgba(160,120,255,0)');
      const c = poly([0, -11 + bob], [6, -2 + bob], [0, 10 + bob], [-6, -2 + bob]);
      part(ctx, S, c, holo(ctx, -6, -10, 6, 10, 0.9), { lw: 1, pattern: () => {
        strokes(ctx, 0.5, 'rgba(255,255,255,0.75)', [[[0, -11 + bob], [0, 10 + bob]], [[-6, -2 + bob], [6, -2 + bob]], [[-6, -2 + bob], [0, 10 + bob]]]);
      } });
      // ring met een lichtje dat eromheen draait
      const tilt = -0.35, a = t * 3;
      neon(ctx, [ellipsePts(0, bob, 11, 3, tilt, 28).concat([[11 * Math.cos(tilt), bob + 11 * Math.sin(tilt)]])], 0.6, OM.neon, 2);
      const px = Math.cos(a) * 11, py = Math.sin(a) * 3;
      glow(ctx, OM.pink, 3, () => dot(ctx, px * Math.cos(tilt) - py * Math.sin(tilt), bob + px * Math.sin(tilt) + py * Math.cos(tilt), 1.3, '#ffffff'));
      omegaMark(ctx, 0, -2 + bob, 5, '#ffffff');
      return;
    }
    if (look.type === 'omegaTrick') {
      const k = n ?? 4;
      // antizwaartekrachtgolven onder de schijf
      for (let i = 0; i < 3; i++) {
        const s = ((t * 1.2 + i / 3) % 1);
        ctx.strokeStyle = `rgba(56,242,255,${0.7 * (1 - s)})`; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.ellipse(0, 4 + s * 7, 6 + s * 5, 1.4 + s, 0, 0, Math.PI * 2); ctx.stroke();
      }
      part(ctx, S, ellipsePts(0, 1.5, 11, 3.6, 0, 22), OM.body, { lw: 1 });
      part(ctx, S, curve([-6, 0.5], [[-6, -6], [6, -6], [6, 0.5], true]), OM.panel, { lw: 1 });
      shape(ctx, S, ellipsePts(-1.5, -2.6, 2.4, 1, 0, 8), 'rgba(255,255,255,0.4)', { ink: false });
      neon(ctx, [ellipsePts(0, 1.5, 11, 3.6, 0, 26).slice(0, 14)], 0.6, OM.neon, 2);
      for (let i = 0; i < 4; i++) {
        const on = i < k, x = -6 + i * 4;
        glow(ctx, OM.pink, on ? 2 : 0, () => dot(ctx, x, 3.6, 0.9, on ? OM.pink : '#3a2a44'));
      }
      omegaMark(ctx, 0, -2.2, 4, OM.neon);
      return;
    }
    if (look.type === 'omegaBoom') {
      const it = KH.catalog.payload.items.find((i) => i.look === look);
      const k = n ?? (it && it.count) ?? 3;
      for (let j = 0; j < k; j++) {
        const ox = (j - (k - 1) / 2) * 12.5;
        // ringen die naar binnen gezogen worden
        const s = ((t * 1.5 + j * 0.3) % 1);
        ctx.strokeStyle = `rgba(255,58,216,${s})`; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.arc(ox, 1, 6 + (1 - s) * 5, 0, Math.PI * 2); ctx.stroke();
        const g = ctx.createRadialGradient(ox - 2, -1, 0.4, ox, 1, 5.6);
        g.addColorStop(0, '#5a6aa8'); g.addColorStop(1, OM.body);
        shape(ctx, S, ellipsePts(ox, 1, 5.6, 5.6, 0, 16), g, { lw: 1 });
        neon(ctx, [[[ox - 5.4, 1], [ox + 5.4, 1]]], 0.6, OM.pink, 2);
        glowBall(ctx, ox, 1, 2.2 + p * 0.6, '#ffffff', 'rgba(255,58,216,0.3)');
        part(ctx, S, rrect(ox - 1.6, -6.5, 3.2, 2.4, 0.6), OM.panel, { lw: 0.8 });
        glow(ctx, OM.neon, 2, () => dot(ctx, ox, -7.2, 0.8, Math.sin(t * 12 + j) > 0 ? OM.neon : '#1f3340'));
      }
      return;
    }
  }

  // hangt deze lading nog onder Leeuwtje? (een leeg netje blijft hangen; een opgebruikt trucje of springlading niet)
  // op = niet meer tekenen (een leeg netje laat los en valt los naar beneden, zie drawLooseNet)
  const payloadShown = (look, left) => !!look && look.type !== 'none' && left !== 0;
  // Lading onder Leeuwtjes buik, aan twee touwtjes. left = hoeveel stuks er nog zijn (afwerpen/trucjes).
  // dx = opzij geschoven (als er meer ladingen naast elkaar hangen), sc = maat.
  function drawPayload(ctx, look, t, left, dx = 0, sc = 0.75) {
    if (!payloadShown(look, left)) return;
    const sway = Math.sin(t * 4 + dx * 0.3) * 1.2;
    const S = pen(9 + Math.round(dx));
    const hy = look.type === 'net' ? 13 : 12;
    const w = sc / 0.75; // touwtjes iets dichter bij elkaar als de lading kleiner is
    line(ctx, S, [[dx - 6 * w, -2], [dx - 3 * w + sway, hy - 6]], 0.7);
    line(ctx, S, [[dx + 6 * w, -2], [dx + 3 * w + sway, hy - 6]], 0.7);
    ctx.save();
    ctx.translate(dx + sway, hy);
    ctx.scale(sc, sc);
    payloadShape(ctx, look, t, look.type === 'net' || look.type === 'spring' || look.type === 'boom' || look.omega || look.moon ? left : undefined);
    ctx.restore();
  }

  // open parachute boven Leeuwtje (zolang het trucje werkt)
  function drawChuteOpen(ctx, t) {
    const S = pen(31, t);
    const sway = Math.sin(t * 3) * 2;
    for (const x of [-14, 14]) line(ctx, S, [[x * 0.3, -22], [x * 2.2 + sway, -78]], 0.7);
    const dome = flat([sharp([-34 + sway, -76]), ...quad([-34 + sway, -76], [sway, -116], [34 + sway, -76], 14), sharp([34 + sway, -76])]);
    shape(ctx, S, dome, '#3f8a4f');
    ctx.save(); clipTo(ctx, dome); ctx.fillStyle = '#f5c03b';
    for (let x = -30; x < 34; x += 20) ctx.fillRect(x + sway, -120, 10, 50);
    ctx.restore(); shape(ctx, S, dome, null);
  }

  // x-positie van een vleugelpunt na het groter maken
  const wingX = (x, look) => WING_PIVOT[0] + (x + wingShift(look) - WING_PIVOT[0]) * WING_SCALE;
  // Meerdere ladingen (gewone lading en die uit de extra vakjes) naast elkaar onder de buik.
  // list = [{ look, left }]; wat op is hangt er niet meer, de rest schuift naar het midden.
  // Leeg netje met zijn twee touwtjes, los van Leeuwtje (na de laatste afgeworpen lading)
  function drawLooseNet(ctx) {
    const S = pen(9);
    line(ctx, S, [[-6, -6], [-3, -1]], 0.7);
    line(ctx, S, [[6, -6], [3, -1]], 0.7);
    ctx.save();
    ctx.translate(0, 5);
    ctx.scale(0.75, 0.75);
    line(ctx, S, [[-6, -5], [0, 4], [6, -5]], 1);
    ctx.restore();
  }
  // Lading die je niet kunt gebruiken (gelukspoppetjes: buidel, fluitje, klavertje...) hangt niet aan touwtjes
  // maar zit met een riempje op Leeuwtjes buik. dx = opzij geschoven als er twee zijn.
  const BELLY = [4, -10]; // midden van de buik (Leeuwtjes eigen assen)
  function drawBellyCharm(ctx, look, t, dx = 0) {
    const S = pen(13 + Math.round(dx));
    ctx.save();
    ctx.translate(BELLY[0] + dx, BELLY[1]);
    // riem om het lijf (van de rug tot onder de buik)
    shape(ctx, S, [[-1.6, -7], [-2.4, 0], [-1.4, 6.4], [2.2, 6.4], [1.2, 0], [2, -7]], '#6b4428', { lw: 0.7 });
    ctx.translate(0, -0.5);
    ctx.scale(0.5, 0.5);
    payloadShape(ctx, look, t, undefined);
    ctx.restore();
  }
  function drawPayloads(ctx, list, t) {
    const belly = list.filter((p) => p.belly && payloadShown(p.look, p.left));
    belly.forEach((p, i) => drawBellyCharm(ctx, p.look, t, belly.length === 1 ? 0 : (i - 0.5) * 12));
    const shown = list.filter((p) => !p.belly && payloadShown(p.look, p.left));
    const n = shown.length;
    if (!n) return;
    const gap = n === 1 ? 0 : n === 2 ? 16 : 15;
    const sc = n === 1 ? 0.75 : n === 2 ? 0.62 : 0.5;
    shown.forEach((p, i) => drawPayload(ctx, p.look, t, p.left, (i - (n - 1) / 2) * gap, sc));
  }
  // tekenhulpjes voor js/moon-gear.js (de maanspullen)
  P.ink = { pen, STYLE, shape, line, hatch, ellipsePts, sharp, quad, bez, rrect, inkStroke, shade, shine, flat, poly, curve, part, dot, strokes, inside, clipTo, glow, glowBall, wingPair, KITES };
  Object.assign(P, { drawPayloads, drawLooseNet, wingX, wingTop, wingTip, drawChuteOpen, drawSled, drawRidingSled, drawWings, drawRocket, rocketShape, drawPayload, payloadShape, fruitShape: (ctx, fruit) => fruitShape(ctx, pen(4), fruit) });
})();
