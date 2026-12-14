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

  // ---------- vliegers: een stijve vleugel op stokjes boven Leeuwtjes rug (zijaanzicht) ----------
  // look: { type: 'glider', skin, len, color, dark, c1, c2, light, tail }
  // Achter het lijf (back = true) komen de stokjes, vóór het lijf de vleugel zelf.
  const GLIDE_Y = -47;      // hoogte van de vleugel boven de buik
  const MOUNT = [[-16, -20], [-3, -21]]; // waar de stokjes op de rug staan
  const WING_SCALE = 1.6, WING_PIVOT = [-8, GLIDE_Y + 1];
  // schuift de vleugel naar voren, zodat Leeuwtje (met staart) midden onder de vlieger hangt, ook bij de grote
  const wingShift = (look) => (look.len || 60) / 2 - 6 + (look.tail ? 4 : 0);
  function wingShape(look) {
    const L = look.len, front = 8, back = front - L;
    // zwevers: dik en bol; snelvliegers (dart): plat en dun, scherp naar achteren
    let th = look.dart ? 2.2 + L * 0.03 : 4 + L * 0.055;
    let camber = look.dart ? L * 0.012 : L * 0.05;
    const form = look.form;
    if (form === 'thin') { th *= 0.6; camber *= 0.7; }     // lang en dun (albatros)
    if (form === 'crescent') camber = L * 0.1;             // sikkel: sterk gebogen
    if (form === 'box') th *= 0.7;
    const up = [], low = [];
    const n = 16;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const x = front - u * L;
      const c = GLIDE_Y - camber * Math.sin(Math.PI * u);
      const f = look.dart
        ? 2.6 * Math.sqrt(u) * Math.pow(1 - u, 1.6) + (u === 0 ? 0 : 0.02) // dikste punt voorin, lange spitse achterkant
        : 2.3 * Math.sqrt(u) * (1 - u) + (u === 0 ? 0 : 0.02);
      const curl = form === 'curl' ? -Math.max(0, 0.22 - u) * L * 0.35 : 0;          // neus omhoog gekruld
      const sc = form === 'scallop' && u > 0.25 && u < 0.97 && i % 2 ? 2.4 : 0;        // veerpuntjes aan de onderkant
      up.push([x, c - th * f + curl]);
      low.push([x, c + th * 0.55 * f + curl + sc]);
    }
    return { pts: flat([sharp(up[0]), ...up.slice(1, -1), sharp(up[n]), ...low.slice(1, -1).reverse()]), up, low, front, back, th };
  }
  function clipTo(ctx, pts) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip(); }

  // één vleugelvlak met patroon (ook gebruikt voor de bovenste vleugel van een dubbeldekker)
  function wingBody(ctx, S, look, W) {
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
      case 'paper': // krantenpapier: rijtjes tekst en een kopje
        ctx.fillStyle = look.dark;
        ctx.fillRect(W.back + 6, GLIDE_Y - 5, 14, 2.2);
        for (let x = W.back + 4; x < W.front - 4; x += 9) for (let y = -1.5; y < 4; y += 2) ctx.fillRect(x, GLIDE_Y + y, 7, 0.7);
        break;
      case 'reed': // gevlochten riet: kruisjes
        ctx.strokeStyle = look.dark; ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (let x = W.front; x > W.back - 4; x -= 4) { ctx.moveTo(x, GLIDE_Y - 4); ctx.lineTo(x - 3, GLIDE_Y + 3); ctx.moveTo(x - 3, GLIDE_Y - 4); ctx.lineTo(x, GLIDE_Y + 3); }
        ctx.stroke();
        break;
      case 'swallow': // donkerblauw met een lichte buik en een rood vlekje voorop
        ctx.fillStyle = look.light; ctx.fillRect(W.back - 4, GLIDE_Y + 0.3, L + 10, 8);
        ctx.fillStyle = '#c8402a'; ctx.beginPath(); ctx.arc(W.front - 2, GLIDE_Y, 2.4, 0, Math.PI * 2); ctx.fill();
        break;
      case 'falcon': // bruin met donkere dwarsbandjes en een lichte voorrand
        ctx.fillStyle = look.light; ctx.fillRect(W.front - 10, GLIDE_Y - 10, 14, 20);
        ctx.fillStyle = look.dark;
        for (let x = W.front - 14; x > W.back + 2; x -= 7) { ctx.beginPath(); ctx.moveTo(x, GLIDE_Y - 6); ctx.lineTo(x - 3, GLIDE_Y - 6); ctx.lineTo(x - 6, GLIDE_Y + 4); ctx.lineTo(x - 3, GLIDE_Y + 4); ctx.fill(); }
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
    if (look.dart) { // vaartstreepjes achter de snelvlieger
      ctx.strokeStyle = 'rgba(29,20,14,0.35)'; ctx.lineWidth = 0.8; ctx.lineCap = 'round';
      ctx.beginPath();
      for (const [dy, len] of [[-4, 9], [1, 13], [5, 7]]) { const x0 = W.back - 3 - (look.tail ? 10 : 0); ctx.moveTo(x0, GLIDE_Y + dy); ctx.lineTo(x0 - len, GLIDE_Y + dy); }
      ctx.stroke();
    }
  }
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
    // de vlieger zelf groot tekenen (hij moet Leeuwtje kunnen dragen), rond het punt tussen de stokjes
    ctx.translate(WING_PIVOT[0], WING_PIVOT[1]);
    ctx.scale(WING_SCALE, WING_SCALE);
    ctx.translate(-WING_PIVOT[0] + wingShift(look), -WING_PIVOT[1]); // midden boven de rug
    if (look.tail && look.dart) {
      // snelvlieger: korte staartboom met een scherp, schuin vinnetje (zwaluw: gespleten)
      const tx = W.back - 6;
      inkStroke(ctx, [[W.back + 10, GLIDE_Y + 0.5], [tx, GLIDE_Y]], 1.2, look.frame || '#4a3a2a');
      shape(ctx, S, flat([sharp([tx + 6, GLIDE_Y]), sharp([tx - 4, GLIDE_Y - 9]), sharp([tx - 1, GLIDE_Y - 0.5])]), look.dark);
      if (look.skin === 'swallow') shape(ctx, S, flat([sharp([tx + 6, GLIDE_Y + 0.5]), sharp([tx - 5, GLIDE_Y + 6]), sharp([tx - 1, GLIDE_Y + 0.5])]), look.dark);
    } else if (look.tail) {
      // staartboom met een klein staartvlak achter de vleugel
      const tx = W.back - 10;
      inkStroke(ctx, [[W.back + 8, GLIDE_Y + 1], [tx, GLIDE_Y - 1]], 1.3, look.frame || '#7a5a3a');
      shape(ctx, S, flat([sharp([tx + 5, GLIDE_Y - 1]), sharp([tx - 2, GLIDE_Y - 10]), sharp([tx - 6, GLIDE_Y - 9]), sharp([tx - 3, GLIDE_Y])]), look.dark);
    }
    const form = look.form;
    if (form === 'biplane' || form === 'box') {
      // tweede vleugel erboven (dubbeldekker) of een doosvlieger met wandjes
      const up = form === 'box' ? 13 : 12;
      const top = form === 'box' ? look : { ...look, len: Math.round(look.len * 0.78), tail: false };
      const T = wingShape(top);
      const dx = form === 'box' ? 0 : -look.len * 0.06;
      ctx.save(); ctx.translate(dx, -up); wingBody(ctx, S, top, T); ctx.restore();
      if (form === 'box') {
        for (const x of [W.front - 9, W.back + 4]) shape(ctx, S, rrect(x, GLIDE_Y - up - 1, 6, up + 1, 1), look.c2 || look.dark, { lw: 1 });
      } else {
        for (const x of [W.front - 10, W.back + look.len * 0.3]) inkStroke(ctx, [[x, GLIDE_Y - 1], [x + dx, GLIDE_Y - up + 1]], 1.1, look.frame || '#7a5a3a');
      }
    }
    if (form === 'sail') {
      // zeilvlieger: een driehoekig zeil rechtop op de vleugel
      const h = look.len * 0.32;
      const sail = flat([sharp([W.front - 6, GLIDE_Y - 2]), sharp([W.front - look.len * 0.45, GLIDE_Y - 2 - h]), sharp([W.back + 8, GLIDE_Y - 2])]);
      shape(ctx, S, sail, look.c2 || look.light || '#fff');
      shade(ctx, S, sail, GLIDE_Y - 4);
    }
    wingBody(ctx, S, look, W);
    if (form === 'arrow') {
      // pijlpunt voorop
      shape(ctx, S, flat([sharp([W.front - 3, GLIDE_Y - 3]), sharp([W.front + 9, GLIDE_Y - 0.5]), sharp([W.front - 3, GLIDE_Y + 2])]), look.frame || look.dark, { lw: 1 });
    }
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
            shape(ctx, S, ellipsePts(-16 - i * 5 - Math.sin(t * 30 + i) * 2, Math.sin(t * 20 + i * 2) * 3, r, r, 0, 8), 'rgba(230,200,255,0.9)', { lw: 0.8 });
          }
        }
        const body = flat([[-14, -6.5], [6, -6.5], sharp([8, -3]), sharp([15, -3]), sharp([15, 3]), sharp([8, 3]), [6, 6.5], [-14, 6.5]]);
        shape(ctx, S, body, look.color);
        shade(ctx, S, body, 2);
        shine(ctx, S, rrect(-12, -5, 14, 1.6, 0.8));
        shape(ctx, S, rrect(-9, -3, 11, 6, 1), '#fff', { lw: 0.8 });
        ctx.fillStyle = look.color; ctx.font = 'bold 4.5px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `bold ${look.label ? 3.4 : 4.5}px sans-serif`;
        ctx.fillText(look.label || 'BB', -3.5, 0.3);
        shape(ctx, S, rrect(15, -2.5, 3, 5, 1), '#c9a070', { lw: 0.9 }); // kurk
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
      case 'quad': { // vier korte buizen in een blokje
        for (let i = 0; i < 4; i++) {
          const y = (i - 1.5) * 4.6;
          if (boosting && i === Math.floor(t * 8) % 4) flame(ctx, S, -13, 22, t + i, y);
          const tube = rrect(-13, y - 2.2, 22, 4.4, 1.5);
          shape(ctx, S, tube, look.color, { lw: 1 });
          shape(ctx, S, flat([sharp([9, y - 2.2]), sharp([13, y]), sharp([9, y + 2.2])]), look.tip, { lw: 0.9 });
        }
        shape(ctx, S, rrect(-4, -10, 3, 20, 0.6), '#c9a14a', { lw: 0.9 }); // band eromheen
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

  // ---------- lading ----------
  const FRUIT = {
    coconut: { r: 4.2, color: '#7a4e2a' },
    melon: { r: 6, color: '#3f8a3a' },
    peanut: { r: 3.2, color: '#d8b071' },
    pineapple: { r: 4.4, color: '#f5c03b' },
    egg: { r: 4.4, color: '#fbf3dc' },
    pumpkin: { r: 8, color: '#e8781f' },
  };
  const FRUIT_COUNT = { coconut: 3, melon: 2, peanut: 6, pineapple: 3, egg: 4, pumpkin: 1 };
  // één stuk afwerp-lading rond (0,0)
  function fruitShape(ctx, S, fruit, x = 0, y = 0) {
    const f = FRUIT[fruit] || FRUIT.coconut;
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
        shape(ctx, S, bag, '#8a5a2a');
        shade(ctx, S, bag, 3);
        shape(ctx, S, flat([sharp([-6, -5]), sharp([-8, -9]), sharp([0, -6.5]), sharp([8, -9]), sharp([6, -5])]), '#a36c34', { lw: 1 });
        line(ctx, S, [[-6, -5.5], [6, -5.5]], 1.2);
        shape(ctx, S, ellipsePts(0, 2, 3.4, 3.4, 0, 12), '#ffd23f', { lw: 1 });
        ctx.fillStyle = '#a77a00'; ctx.font = 'bold 4px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('×2', 0, 2.3);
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
      case 'compass': {
        shape(ctx, S, ellipsePts(0, 0, 9, 9, 0, 18), '#c9a14a');
        shape(ctx, S, ellipsePts(0, 0, 7, 7, 0, 16), '#fff6e0', { lw: 0.9 });
        const a = Math.sin(t * 2) * 0.3;
        shape(ctx, S, flat([sharp([Math.cos(a) * 6, Math.sin(a) * 6]), sharp([-Math.sin(a) * 1.6, Math.cos(a) * 1.6]), sharp([Math.sin(a) * 1.6, -Math.cos(a) * 1.6])]), '#d7362b', { lw: 0.8 });
        shape(ctx, S, flat([sharp([-Math.cos(a) * 6, -Math.sin(a) * 6]), sharp([-Math.sin(a) * 1.6, Math.cos(a) * 1.6]), sharp([Math.sin(a) * 1.6, -Math.cos(a) * 1.6])]), '#4a5560', { lw: 0.8 });
        shape(ctx, S, rrect(-1.5, -11.5, 3, 3, 1), '#c9a14a', { lw: 0.8 });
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
  // Lading onder Leeuwtjes buik, aan twee touwtjes. left = hoeveel stuks er nog zijn (afwerpen/trucjes).
  function drawPayload(ctx, look, t, left) {
    if (!look || look.type === 'none') return;
    if (left === 0 && look.type !== 'net') return; // trucje is op
    const sway = Math.sin(t * 4) * 1.2;
    const S = pen(9);
    const hy = look.type === 'net' ? 13 : 12;
    line(ctx, S, [[-6, -2], [-3 + sway, hy - 6]], 0.7);
    line(ctx, S, [[6, -2], [3 + sway, hy - 6]], 0.7);
    ctx.save();
    ctx.translate(sway, hy);
    ctx.scale(0.75, 0.75);
    if (look.type === 'net' && left === 0) line(ctx, S, [[-6, -5], [0, 4], [6, -5]], 1); // leeg netje
    else payloadShape(ctx, look, t, look.type === 'net' || look.type === 'spring' || look.type === 'boom' ? left : undefined);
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
  Object.assign(P, { wingX, drawChuteOpen, drawSled, drawWings, drawRocket, rocketShape, drawPayload, payloadShape, fruitShape: (ctx, fruit) => fruitShape(ctx, pen(4), fruit) });
})();
