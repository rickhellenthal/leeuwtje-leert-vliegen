// Maanspullen in Apollo-stijl (gegevens: KH.moonItems in config.js): wit en zilver, goudfolie, zwarte blokjes
// en rood-witte parachutes. Zelfde inktstijl en maten als de andere spullen (gear-ink.js levert de tekenhulpjes).
(function () {
  const P = KH.lionParts;
  const { pen, shape, line, hatch, ellipsePts, sharp, quad, rrect, inkStroke, shade, shine, flat, poly, curve, part, dot, strokes, inside, glow, glowBall, wingPair, KITES } = P.ink;
  const AP = {
    white: '#f4f4f0', silver: '#c9ced4', steel: '#8d99a6', dark: '#3a3f48', black: '#1d1d22',
    gold: '#e8b43a', goldDark: '#b07a14', goldLight: '#ffe08a', red: '#d7362b', orange: '#e8781f',
  };
  const now = (t) => t || performance.now() / 1000;

  // goudfolie: een verloop met kreukellijntjes erin
  function foil(ctx, x0, y0, x1, y1) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, AP.goldLight); g.addColorStop(0.35, AP.gold); g.addColorStop(0.7, AP.goldDark); g.addColorStop(1, AP.gold);
    return g;
  }
  function crinkle(ctx, x0, y0, x1, y1, seed = 1) {
    const segs = [];
    for (let i = 0; i < 7; i++) {
      const u = ((i * 0.37 + seed * 0.21) % 1), v = ((i * 0.61 + seed * 0.13) % 1);
      const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * v;
      segs.push([[x - 2, y - 1], [x, y + 0.8], [x + 2.2, y - 0.4]]);
    }
    strokes(ctx, 0.45, 'rgba(120,70,0,0.55)', segs);
    strokes(ctx, 0.35, 'rgba(255,250,220,0.7)', segs.map((s) => s.map(([x, y]) => [x + 0.4, y - 0.6])));
  }
  // een klein zwart-wit blokjespatroon (zoals op een Saturnusraket)
  function rollPattern(ctx, x0, x1, y0, y1, cols = 4) {
    const w = (x1 - x0) / cols, h = (y1 - y0) / 2;
    ctx.fillStyle = AP.black;
    for (let c = 0; c < cols; c++) for (let r = 0; r < 2; r++) if ((c + r) % 2 === 0) ctx.fillRect(x0 + c * w, y0 + r * h, w, h);
  }

  // ================= sleeën (onder Leeuwtjes buik, y = 0 is de buik) =================
  function sledDepth(look) { return look.type === 'lander' ? 17 : 11.5; }

  function sled(ctx, look) {
    const t = now(), S = pen(look.type === 'lander' ? 81 : 82);
    if (look.type === 'lander') { // onderstel van een maanlander: goudfolie en vier verende poten
      const bob = Math.sin(t * 4) * 0.5;
      // achterste poten (dunner, achter de bak)
      for (const [x0, x1] of [[-11, -20], [11, 20]]) inkStroke(ctx, [[x0, 4], [x1, 14.5 + bob]], 1.1, AP.steel);
      // voorste poten met een veerpoot ertussen
      for (const [x0, x1, s] of [[-15, -25, -1], [15, 25, 1]]) {
        inkStroke(ctx, [[x0, 2], [x1, 15.3 + bob]], 1.6, AP.silver);
        inkStroke(ctx, [[x0 - s * 3, 7.5], [x1 - s * 1.5, 13 + bob]], 0.9, AP.steel);
        shape(ctx, S, ellipsePts(x1, 15.8 + bob, 3.6, 1.2, 0, 12), AP.silver, { lw: 0.9 }); // voetschoteltje
      }
      // de bak: achthoekig, in goudfolie
      const box = poly([-19, -1.5], [-16, -3.5], [16, -3.5], [19, -1.5], [19, 6.5], [16, 8.5], [-16, 8.5], [-19, 6.5]);
      part(ctx, S, box, foil(ctx, -19, -3, 19, 8), { pattern: () => {
        crinkle(ctx, -18, -3, 18, 8, 3);
        ctx.fillStyle = 'rgba(80,40,0,0.18)'; ctx.fillRect(-19, 4.5, 38, 4);
        strokes(ctx, 0.5, 'rgba(90,50,0,0.6)', [[[-7, -3.5], [-7, 8.5]], [[7, -3.5], [7, 8.5]]]);
      } });
      // ladder bij de voorste poot en een zwart rand bovenop
      strokes(ctx, 0.6, AP.dark, [[[20.5, 2], [23, 12]], [[22.4, 2], [24.9, 12]], [[21, 4.6], [23, 4.6]], [[21.6, 7.2], [23.6, 7.2]], [[22.2, 9.8], [24.2, 9.8]]]);
      shape(ctx, S, rrect(-18, -4.4, 36, 1.6, 0.6), AP.dark, { lw: 0.8 });
      return;
    }
    // maanwagentje: zilveren onderstel met gaaswielen, spatborden en een schotelantenne
    for (const x of [-15, 14]) {
      const wy = 6.5, r = 5;
      const wheel = ellipsePts(x, wy, r, r, 0, 18);
      part(ctx, S, wheel, '#6a6e76', { pattern: () => {
        // gaas: een raster van schuine lijntjes en een loopvlak van chevrons
        const segs = [];
        for (let k = -6; k <= 6; k += 1.6) segs.push([[x + k - 4, wy - 5], [x + k + 4, wy + 5]], [[x + k + 4, wy - 5], [x + k - 4, wy + 5]]);
        strokes(ctx, 0.35, 'rgba(220,224,230,0.7)', segs);
        const spin = -t * 3;
        const ch = [];
        for (let i = 0; i < 10; i++) { const a = spin + (i / 10) * Math.PI * 2; ch.push([[x + Math.cos(a) * (r - 1.2), wy + Math.sin(a) * (r - 1.2)], [x + Math.cos(a + 0.18) * r, wy + Math.sin(a + 0.18) * r]]); }
        strokes(ctx, 0.9, AP.steel, ch);
      } });
      shape(ctx, S, ellipsePts(x, wy, 1.3, 1.3, 0, 8), AP.silver, { lw: 0.7 });
      // spatbord
      shape(ctx, S, flat([sharp([x - 6.5, 3.6]), ...quad([x - 6.5, 3.6], [x, -2.4], [x + 6.5, 3.6], 8), sharp([x + 6.5, 3.6]), sharp([x + 5.6, 3.9]), ...quad([x + 5.6, 3.9], [x, -0.8], [x - 5.6, 3.9], 8), sharp([x - 5.6, 3.9])]), AP.orange, { lw: 0.8 });
    }
    // onderstel
    const deck = rrect(-24, -2, 46, 4.2, 1.2);
    part(ctx, S, deck, AP.silver, { shadeY: 1, pattern: () => {
      ctx.fillStyle = AP.steel; ctx.fillRect(-24, 0.6, 46, 1.6);
      strokes(ctx, 0.4, AP.dark, [[[-10, -2], [-10, 2.2]], [[2, -2], [2, 2.2]]]);
    } });
    // goudfolie kastje achterop met de schotelantenne erop
    part(ctx, S, rrect(-23, -6.5, 8, 4.6, 0.8), foil(ctx, -23, -6.5, -15, -2), { pattern: () => crinkle(ctx, -23, -6.5, -15, -2, 5) });
    inkStroke(ctx, [[-19, -6.5], [-19.5, -14]], 0.8, AP.steel);
    const dish = flat([sharp([-25.5, -17.5]), ...quad([-25.5, -17.5], [-21.5, -12], [-14.5, -15.5], 8), sharp([-14.5, -15.5])]);
    shape(ctx, S, dish, AP.white, { lw: 0.9 });
    strokes(ctx, 0.4, AP.steel, [[[-20.5, -14.5], [-23.5, -16.8]], [[-20.5, -14.5], [-17.5, -15.6]]]);
    dot(ctx, -20.2, -14.6, 0.8, AP.dark);
    // neusje voorop met een lampje
    shape(ctx, S, poly([22, -2], [25, -0.5], [25, 1.6], [22, 2.2]), AP.steel, { lw: 0.8 });
    dot(ctx, 24.6, 0.4, 0.7, '#fff6c0');
  }

  // ================= raketten (rond (0,0), neus naar rechts, straal naar links) =================
  function rocket(ctx, look, boosting, t) {
    t = now(t);
    const S = pen(look.type.length * 19, t), p = 0.5 + 0.5 * Math.sin(t * 9);
    if (look.type === 'moonEngine') { // maanlandermotor: goudfolie bak met een grote straalbel
      if (boosting) { // bijna doorzichtige, lichtroze straal (zo zag die eruit in het luchtledige)
        const L = 26 + Math.sin(t * 40) * 2;
        for (const [h, c, l] of [[7.5, 'rgba(255,170,140,0.28)', 1], [5, 'rgba(255,215,190,0.5)', 0.8], [2, 'rgba(255,255,255,0.8)', 0.55]]) {
          ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-18, -h * 0.6); ctx.quadraticCurveTo(-18 - L * l * 0.4, -h, -18 - L * l, 0); ctx.quadraticCurveTo(-18 - L * l * 0.4, h, -18, h * 0.6); ctx.fill();
        }
      }
      // straalbel
      const bell = flat([sharp([-9, -3]), ...quad([-9, -3], [-13, -3.6], [-18.5, -7], 6), sharp([-18.5, -7]), sharp([-18.5, 7]), ...quad([-18.5, 7], [-13, 3.6], [-9, 3], 6), sharp([-9, 3])]);
      part(ctx, S, bell, AP.dark, { pattern: () => {
        const g = ctx.createLinearGradient(-18, 0, -9, 0);
        g.addColorStop(0, '#5a5e68'); g.addColorStop(1, '#22252c');
        ctx.fillStyle = g; ctx.fillRect(-19, -8, 10, 16);
        strokes(ctx, 0.4, 'rgba(255,255,255,0.25)', [[[-17, -5.5], [-10, -2.6]]]);
      } });
      if (boosting) glowBall(ctx, -18, 0, 5 + p, 'rgba(255,230,210,0.8)', 'rgba(255,170,140,0)');
      // bak in goudfolie, met een zwart-zilver bovenpaneel
      const box = poly([-10, -7], [12, -7], [15, -4], [15, 4], [12, 7], [-10, 7]);
      part(ctx, S, box, foil(ctx, -10, -7, 15, 7), { pattern: () => {
        crinkle(ctx, -9, -6, 14, 6, 7);
        ctx.fillStyle = AP.dark; ctx.fillRect(-10, -7, 25, 2.6);
        ctx.fillStyle = AP.silver; ctx.fillRect(-10, -4.4, 25, 0.8);
      } });
      // stuurstraaltjes: een kruisje van vier pijpjes op de neus
      part(ctx, S, rrect(14, -2.2, 4.5, 4.4, 1), AP.silver, { lw: 0.8 });
      strokes(ctx, 0.9, AP.dark, [[[16.2, -2.2], [16.2, -4.6]], [[16.2, 2.2], [16.2, 4.6]], [[18.5, 0], [20.6, 0]]]);
      return;
    }
    if (look.type === 'saturn') { // Saturnusraket: wit met zwarte blokjes, vinnen en een vuurzuil
      if (boosting) {
        const L = 40 + Math.sin(t * 45) * 4;
        for (const [h, c, l] of [[9, 'rgba(255,120,30,0.6)', 1], [6.5, '#ffb02e', 0.85], [3.6, '#fff1c0', 0.6], [1.6, '#ffffff', 0.35]]) {
          ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-17, -h * 0.7); ctx.quadraticCurveTo(-17 - L * l * 0.45, -h * 1.15, -17 - L * l, 0); ctx.quadraticCurveTo(-17 - L * l * 0.45, h * 1.15, -17, h * 0.7); ctx.fill();
        }
      }
      // drie straalbellen achteraan
      for (const y of [-3.4, 0, 3.4]) shape(ctx, S, poly([-15, y - 1.2], [-18.6, y - 2.1], [-18.6, y + 2.1], [-15, y + 1.2]), AP.dark, { lw: 0.7 });
      // vinnen
      for (const s of [-1, 1]) shape(ctx, S, poly([-15, s * 5.5], [-18, s * 10], [-13.5, s * 10], [-9, s * 5.5]), AP.black, { lw: 0.9 });
      // romp met trappen: onderste trap wit met blokjes, dan een zwarte ring, dan de bovenste trap
      const body = rrect(-15.5, -5.5, 30, 11, 1);
      part(ctx, S, body, AP.white, { shadeY: 2.5, pattern: () => {
        rollPattern(ctx, -13, -5, -5.5, 5.5, 4);
        ctx.fillStyle = AP.black; ctx.fillRect(-1.5, -5.5, 1.6, 11); ctx.fillRect(8.5, -5.5, 1.2, 11);
        rollPattern(ctx, 1.6, 5.6, -5.5, 5.5, 2);
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(-15, -4.4, 29, 1.4);
      } });
      // capsule en het spitse ontsnappingstorentje voorop
      shape(ctx, S, poly([14.5, -5.5], [20.5, -2.6], [20.5, 2.6], [14.5, 5.5]), AP.silver, { lw: 1 });
      inkStroke(ctx, [[20.5, 0], [26.5, 0]], 0.8, AP.red);
      shape(ctx, S, poly([25.5, -0.9], [28.5, 0], [25.5, 0.9]), AP.red, { lw: 0.7 });
      return;
    }
    // escapeTower: rood vakwerktorentje met bovenop een raketje met vier schuine straalpijpjes
    if (boosting) {
      const k = (t * 4) % 1;
      for (const s of [-1, 1]) {
        const ax = 5, ay = s * 4.2, a = Math.PI + s * -0.55;
        const L = 14 + Math.sin(t * 50 + s) * 2;
        const ex = ax + Math.cos(a) * L, ey = ay + Math.sin(a) * L;
        ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.moveTo(ax, ay - 1.6); ctx.lineTo(ex, ey); ctx.lineTo(ax, ay + 1.6); ctx.fill();
        ctx.fillStyle = '#fff1c0'; ctx.beginPath(); ctx.moveTo(ax, ay - 0.7); ctx.lineTo(ax + (ex - ax) * 0.6, ay + (ey - ay) * 0.6); ctx.lineTo(ax, ay + 0.7); ctx.fill();
        shape(ctx, S, ellipsePts(ex + Math.cos(a) * k * 6, ey + Math.sin(a) * k * 6, 2 + k * 3, 2 + k * 3, 0, 9), `rgba(255,255,255,${0.9 - k * 0.7})`, { lw: 0.6 });
      }
    }
    // vakwerk
    const x0 = -16, x1 = 2, h = 4;
    const truss = [[[x0, -h - 1], [x1, -h + 0.5]], [[x0, h + 1], [x1, h - 0.5]]];
    for (let i = 0; i < 4; i++) {
      const a = x0 + (i / 4) * (x1 - x0), b = x0 + ((i + 1) / 4) * (x1 - x0);
      truss.push([[a, i % 2 ? h : -h], [b, i % 2 ? -h : h]], [[a, -h], [a, h]]);
    }
    strokes(ctx, 2.4, '#1d140e', truss);
    strokes(ctx, 1.2, AP.orange, truss);
    // raketje
    const body = rrect(2, -3.6, 14, 7.2, 1);
    part(ctx, S, body, AP.white, { shadeY: 2, pattern: () => { ctx.fillStyle = AP.black; ctx.fillRect(8.5, -3.6, 1.4, 7.2); } });
    for (const s of [-1, 1]) shape(ctx, S, poly([3.2, s * 3.2], [5.6, s * 3.2], [4.6, s * 5.6], [2.2, s * 5.4]), AP.dark, { lw: 0.7 });
    shape(ctx, S, flat([sharp([16, -3.6]), ...quad([16, -3.6], [21.5, -2.6], [23.5, 0], 6), ...quad([23.5, 0], [21.5, 2.6], [16, 3.6], 6), sharp([16, 3.6])]), AP.white, { lw: 1 });
    shape(ctx, S, ellipsePts(24, 0, 1.2, 1.2, 0, 8), AP.dark, { lw: 0.6 });
    shape(ctx, S, poly([15, -3.6], [17, -6.4], [18.2, -6.4], [17.6, -3.6]), AP.red, { lw: 0.6 }); // stuurvinnetje
  }

  // ================= lading (rond (0,0)) =================
  // een maansteen met kratertjes
  function rock(ctx, x, y, r) {
    const S = pen(57);
    const pts = [];
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, rr = r * (0.86 + 0.18 * Math.sin(i * 2.7 + x)); pts.push([x + Math.cos(a) * rr * 1.08, y + Math.sin(a) * rr * 0.9]); }
    shape(ctx, S, pts, '#b4b4ba');
    shade(ctx, S, pts, y + 2.2);
    for (const [dx, dy, cr] of [[-1.6, -1.2, 1.3], [1.8, 0.6, 0.9], [-0.2, 2, 0.7]]) {
      shape(ctx, S, ellipsePts(x + dx, y + dy, cr, cr * 0.8, 0, 8), '#8a8a92', { lw: 0.4 });
      strokes(ctx, 0.4, 'rgba(255,255,255,0.6)', [[[x + dx - cr * 0.6, y + dy - cr * 0.7], [x + dx + cr * 0.5, y + dy - cr * 0.75]]]);
    }
  }

  function payload(ctx, look, t, n) {
    t = now(t);
    const S = pen(look.type.length * 23, t);
    if (look.type === 'moonFlag') { // vlaggetje met een leeuwenpootje, met een stang bovenlangs (er waait geen wind op de maan)
      inkStroke(ctx, [[-7, 11], [-7, -12]], 1, AP.silver);
      inkStroke(ctx, [[-7, -11], [8, -11]], 0.7, AP.silver);
      const ripple = (u) => Math.sin(u * 7 + t * 2) * 0.5;
      const top = [], bottom = [];
      for (let i = 0; i <= 6; i++) { const u = i / 6, x = -7 + u * 15; top.push([x, -11 + ripple(u)]); bottom.push([x, -1 + ripple(u) * 1.4 + u * 0.6]); }
      const flag = flat([sharp(top[0]), ...top.slice(1, -1), sharp(top[6]), sharp(bottom[6]), ...bottom.slice(1, -1).reverse(), sharp(bottom[0])]);
      part(ctx, S, flag, AP.white, { lw: 0.9, pattern: () => {
        ctx.fillStyle = '#2e4a8a'; ctx.fillRect(-7, -11, 15, 2); ctx.fillRect(-7, -2.6, 15, 2.4);
        // leeuwenpootje
        ctx.fillStyle = AP.gold;
        ctx.beginPath(); ctx.ellipse(0.5, -5.2, 2.2, 1.7, 0, 0, Math.PI * 2); ctx.fill();
        for (const [dx, dy] of [[-2, -7.4], [-0.4, -8.3], [1.4, -8.3], [3, -7.4]]) { ctx.beginPath(); ctx.arc(0.5 + dx * 0.9 - 0.1, dy + 0.2, 0.75, 0, Math.PI * 2); ctx.fill(); }
      } });
      shape(ctx, S, ellipsePts(-7, 11.5, 3.5, 1, 0, 10), '#9a9aa0', { lw: 0.7 }); // hoopje maanstof
      return;
    }
    if (look.type === 'moonBoots') { // twee dikke maanlaarzen met ribbelzolen; n = hoeveel sprongen er nog zijn
      const k = n ?? 3;
      for (const [ox, sc] of [[-5, 0.92], [4.5, 1]]) {
        const boot = flat([sharp([ox - 4, -9]), sharp([ox + 2.5, -9]), [ox + 3, -3], [ox + 8, -1.4], ...quad([ox + 8, -1.4], [ox + 9.5, 1], [ox + 8, 3], 4), sharp([ox + 8, 3]), sharp([ox - 4.6, 3]), [ox - 4.8, -3]]).map(([x, y]) => [ox + (x - ox) * sc, y * sc]);
        part(ctx, S, boot, AP.white, { shadeY: 0, pattern: () => {
          ctx.fillStyle = AP.silver; ctx.fillRect(ox - 6, -9.5, 10, 2.2);
          ctx.fillStyle = '#2e4a8a'; ctx.fillRect(ox - 6, -4.5 * sc, 16, 1.2);
        } });
        const sole = rrect(ox - 5 * sc, 3 * sc - 0.2, 13.5 * sc, 2.6, 1);
        part(ctx, S, sole, '#5a5e68', { lw: 0.9, pattern: () => strokes(ctx, 0.5, '#2a2c32', [0, 1, 2, 3, 4, 5].map((i) => [[ox - 4 * sc + i * 2.2, 3 * sc], [ox - 4 * sc + i * 2.2, 3 * sc + 2.4]])) });
      }
      for (let i = 0; i < 3; i++) dot(ctx, -3 + i * 3, 9.5, 0.9, i < k ? AP.gold : '#6a6a70');
      return;
    }
    if (look.type === 'moonTank') { // oude raket-tanks: witte cilinders met een zwarte band en een straalbelletje
      const it = KH.catalog.payload.items.find((i) => i.look === look);
      const k = n ?? (it && it.count) ?? 2;
      for (let j = 0; j < k; j++) {
        const ox = (j - (k - 1) / 2) * 13;
        shape(ctx, S, poly([ox - 2, 7.5], [ox - 3, 10], [ox + 3, 10], [ox + 2, 7.5]), AP.dark, { lw: 0.7 });
        const tank = flat([sharp([ox - 5, 7.5]), sharp([ox - 5, -3]), ...quad([ox - 5, -3], [ox, -9.5], [ox + 5, -3], 8), sharp([ox + 5, 7.5])]);
        part(ctx, S, tank, AP.white, { shadeY: 3, pattern: () => {
          ctx.fillStyle = AP.black; ctx.fillRect(ox - 5, 1, 10, 2.2);
          rollPattern(ctx, ox - 5, ox + 5, 4.2, 7.5, 2);
          ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(ox - 3.8, -4, 1.3, 10);
        } });
        // knipperend waarschuwingslampje
        dot(ctx, ox, -7.6, 0.9, Math.sin(t * 8 + j * 2) > 0 ? AP.red : '#5a2a28');
      }
      return;
    }
  }

  // ================= vliegers (zijaanzicht, neus naar rechts; X(u): u = 0 voorkant, u = 1 achterkant) =================
  // drie rood-witte landingsparachutes naast elkaar, met lijntjes naar een zilveren stang
  KITES.moonChutes = { top: 34, draw(ctx, S, look, K) {
    const { X, Y } = K, t = now(K.t);
    const domes = [[0.18, 0, 1], [0.5, -3, 1.08], [0.82, 0.5, 0.96]];
    const L = K.L;
    // eerst de lijntjes (achter de koepels)
    const lines = [];
    for (const [u, dy, sc] of domes) {
      const cx = X(u), w = L * 0.17 * sc, bob = Math.sin(t * 2 + u * 6) * 0.8, by = Y - 18 + dy + bob;
      for (const f of [-1, -0.45, 0.45, 1]) lines.push([[cx + f * w, by], [cx + f * w * 0.18, Y + 0.5]]);
    }
    strokes(ctx, 0.5, 'rgba(60,50,40,0.85)', lines);
    for (const [u, dy, sc] of domes) {
      const cx = X(u), w = L * 0.17 * sc, h = 14 * sc, bob = Math.sin(t * 2 + u * 6) * 0.8, by = Y - 18 + dy + bob;
      const dome = flat([sharp([cx - w, by]), ...quad([cx - w, by], [cx - w * 1.05, by - h * 1.35], [cx, by - h * 1.3], 7), ...quad([cx, by - h * 1.3], [cx + w * 1.05, by - h * 1.35], [cx + w, by], 7), sharp([cx + w, by]),
        ...quad([cx + w, by], [cx + w * 0.5, by - 2.2], [cx, by - 0.6], 4), ...quad([cx, by - 0.6], [cx - w * 0.5, by - 2.2], [cx - w, by], 4)]);
      part(ctx, S, dome, AP.white, { shadeY: by - 3, pattern: () => {
        // rode en witte banen (zoals de echte capsule-parachutes)
        ctx.fillStyle = AP.red;
        for (let i = -3; i <= 3; i += 2) {
          ctx.beginPath(); ctx.moveTo(cx + (i / 4) * w * 0.25, by - h * 1.35); ctx.lineTo(cx + ((i - 0.5) / 4) * w * 1.15, by + 1); ctx.lineTo(cx + ((i + 0.5) / 4) * w * 1.15, by + 1); ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(cx - w, by - h * 0.62, w * 2, 1.4);
      } });
    }
    part(ctx, S, rrect(X(0.97), Y - 0.4, X(0.03) - X(0.97), 2.6, 1.2), AP.silver, { lw: 1 });
  } };

  // ruimtecapsule: kegel met raampjes voorop, een zilveren dienstmodule erachter, een straalbel en kleine vinnetjes
  KITES.moonCapsule = { top: 15, draw(ctx, S, look, K) {
    const { X, Y } = K, t = now(K.t);
    const wings = wingPair(ctx, S, K, { u0: 0.5, u1: 0.8, h: 11, color: AP.silver, far: AP.steel, lines: 'rgba(29,29,34,0.5)' });
    wings.far();
    // straalbel achteraan, met een zacht gloeiend randje
    shape(ctx, S, poly([X(0.97), Y - 2.4], [X(1.1), Y - 5.2], [X(1.1), Y + 4.2], [X(0.97), Y + 1.4]), AP.dark, { lw: 0.9 });
    glowBall(ctx, X(1.11), Y - 0.5, 3 + Math.sin(t * 12) * 0.6, 'rgba(255,220,190,0.85)', 'rgba(255,170,140,0)');
    // dienstmodule: zilveren cilinder met radiatorstrepen
    const sm = rrect(X(0.97), Y - 5.5, X(0.46) - X(0.97), 9.5, 1);
    part(ctx, S, sm, AP.silver, { shadeY: Y + 1.5, pattern: () => {
      const segs = [];
      for (let u = 0.52; u < 0.95; u += 0.06) segs.push([[X(u), Y - 5.5], [X(u), Y + 4]]);
      strokes(ctx, 0.5, 'rgba(90,100,115,0.7)', segs);
      ctx.fillStyle = AP.white; ctx.fillRect(X(0.75), Y - 2.6, X(0.62) - X(0.75), 3.4);
    } });
    // hitteschild (bronskleurig randje) en de kegel
    shape(ctx, S, rrect(X(0.47), Y - 6.4, X(0.43) - X(0.47), 11.4, 0.8), '#9a6a3a', { lw: 0.9 });
    const cone = poly([X(0.44), Y - 6.6], [X(0.2), Y - 2.6], [X(0.17), Y - 1], [X(0.2), Y + 0.6], [X(0.44), Y + 5.2]);
    part(ctx, S, cone, AP.white, { shadeY: Y + 1, pattern: () => {
      ctx.fillStyle = 'rgba(141,153,166,0.5)'; ctx.fillRect(X(0.44), Y - 1, X(0.17) - X(0.44), 1);
    } });
    for (const [u, dy] of [[0.36, -3.6], [0.28, -2.6]]) shape(ctx, S, ellipsePts(X(u), Y + dy, 1.2, 0.9, 0, 8), '#2e4a8a', { lw: 0.6 });
    // koppelpin voorop
    inkStroke(ctx, [[X(0.17), Y - 0.2], [X(0.06), Y - 0.2]], 0.7, AP.steel);
    wings.near();
  } };

  KH.moonGear = { sled, sledDepth, rocket, rock, payload };
})();
