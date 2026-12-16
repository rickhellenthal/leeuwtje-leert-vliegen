// Rivalen: andere spelers van de ranglijst (Verst) in je eigen spel. Het lavaland voorbij de Lavavulkaan is het
// terrein van de grote race (zie het finalefilmpje, js/finale.js):
//   - Vlieg je voorbij de vulkaan, dan komen er altijd een paar andere spelers aanvliegen: nummer één en de twee die
//     net verder kwamen dan jij (ben jij al de verste, dan de twee achter je). Ze vliegen naast je, zodat je ziet
//     of je verder komt dan zij.
//   - Precies op hun record duiken ze met hun kop de grond in (net als Leeuwtje als hij keihard neerkomt).
//     Kom jij daar voorbij, dan zie je "Je bent … voorbij!". Land jij eerder, dan vliegen ze verder en zie je ze weggaan.
//   - Bij het record van elke speler uit de top 10 staat een vlag met zijn plek en naam (alleen voorbij de vulkaan).
// Ze dragen de spullen en outfit van hun record, ook hun lading (kolom kit, sinds 2.10.0). Records van daarvoor
// hebben geen kit: wie zo ver komt, vliegt vast met Omega-spullen. Welke (en de outfit) hangt af van zijn naam. Geen internet of geen ranglijst: dan is er gewoon niemand.
(function () {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const fmt = (n) => Math.round(n).toLocaleString(KH.locale);
  const sfx = (name) => KH.sfx && KH.sfx.play(name);
  // vast getal bij een naam (dezelfde naam = steeds dezelfde spullen)
  const hashStr = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

  const VOLCANO = KH.obstacles.find((o) => o.id === 'vulkaan');
  const JOIN_X = VOLCANO.x + VOLCANO.width / 2 + 150; // hier komen de anderen aanvliegen (gesloopt of eroverheen gevlogen)

  KH.rivalsOn = (save) => !!(save && KH.board && KH.board.enabled);
  // al zo ver geweest (of het finalefilmpje gezien): dan doet de race mee op het vliegplan
  KH.raceKnown = (save) => KH.rivalsOn(save) && !!((save.films && save.films.vulkaan) || ((save.records && save.records.distance) || 0) >= VOLCANO.x);

  // Spullen van een rivaal voor KH.drawLionFigure: uit zijn kit, zonder kit Omega-spullen; de outfit passend bij zijn naam
  // plain: een verzonnen leeuw (in het finalefilmpje), geen speler: gewone vlieger, geen raket en geen lading
  KH.rivalLooks = (name, kit, plain = false) => {
    const h = hashStr(String(name || '').toLowerCase());
    const k = kit || {};
    const gear = (cat, id) => (id && KH.catalog[cat].items.find((it) => it.id === id)) || null;
    // zonder kit: Omega-spullen (KH.omegaItems), steeds dezelfde bij dezelfde naam
    const omega = (cat, n) => { const list = KH.omegaItems[cat]; return gear(cat, list[n % list.length].id); };
    const wear = (key, id, n) => {
      const list = KH.wardrobe[key];
      const free = list.filter((it) => !it.unlock && it.id !== 'ruimtepak'); // geen ruimtehelm op de savanne
      return (id && list.find((it) => it.id === id)) || free[n % free.length];
    };
    if (plain) {
      const gliders = KH.catalog.wings.items.filter((it) => it.look && it.look.type === 'glider' && !it.look.omega && !it.look.moon);
      return { sled: KH.catalog.sled.items[0].look, wings: gliders[h % gliders.length].look, rocket: KH.catalog.rocket.items[0].look,
        outfit: { hat: wear('hats', null, h >>> 4), neck: wear('necks', null, h >>> 9), suit: wear('suits', null, h >>> 14) } };
    }
    // lading: de gewone lading en die uit de extra vakjes, zoals lion.js ze onder de buik hangt
    const loads = kit ? [k.payload, ...(k.extra || [])].map((id) => gear('payload', id)) : [omega('payload', h >>> 19)];
    const payloads = loads.filter((it) => it && it.look)
      .map((it) => ({ look: it.look, belly: it.kind === 'charm' }));
    return {
      sled: (kit ? gear('sled', k.sled) || KH.catalog.sled.items[0] : omega('sled', h)).look,
      wings: (kit ? gear('wings', k.wings) || KH.catalog.wings.items[0] : omega('wings', h >>> 2)).look,
      rocket: (kit ? gear('rocket', k.rocket) || KH.catalog.rocket.items[0] : omega('rocket', h >>> 6)).look,
      payloads: payloads.length ? payloads : null,
      outfit: { hat: wear('hats', k.hat, h >>> 4), neck: wear('necks', k.neck, h >>> 9), suit: wear('suits', k.suit, h >>> 14) },
    };
  };

  const SLOTS = [{ x: -120, y: -100 }, { x: -185, y: 75 }, { x: 95, y: -165 }]; // plek naast Leeuwtje (ontwerp-eenheden)
  const RANK_COL = ['#f5c03b', '#c9ced6', '#cd7f32'];

  const R = KH.rivals = {
    top: null, // de beste afstanden van de ranglijst (laatst opgehaald), met .rank = plek op de ranglijst
    refresh() {
      return KH.board.top('distance', 20).then((rows) => {
        if (rows.length || !R.top) R.top = rows.map((r, i) => ({ ...r, rank: i + 1 }));
        return R.top;
      });
    },
    // iedereen behalve jezelf (namen zijn uniek op de ranglijst)
    others(save) {
      const me = String((save.board && save.board.name) || '').toLowerCase();
      return (R.top || []).filter((r) => String(r.name).toLowerCase() !== me);
    },
    // jouw plek op de ranglijst Verst (als je meedoet en erop staat), anders null
    myRank(save) {
      const me = String((save.board && save.board.name) || '').toLowerCase();
      const r = me && (R.top || []).find((x) => String(x.name).toLowerCase() === me);
      return r ? r.rank : null;
    },
    // wie vliegen er mee? (zie boven) Alleen wie verder kwam dan waar ze aanvliegen.
    pickFor(save) {
      const rows = R.others(save).filter((r) => r.value > JOIN_X + 300);
      const rec = (save.records && save.records.distance) || 0;
      const above = rows.filter((r) => r.value > rec).sort((a, b) => a.value - b.value); // dichtstbij eerst
      const out = [];
      const add = (r) => { if (r && !out.includes(r) && out.length < SLOTS.length) out.push(r); };
      add(rows[0]); add(above[0]); add(above[1]);
      for (const r of rows) add(r);
      return out.sort((a, b) => a.rank - b.rank).map((r, i) => ({ name: r.name, rank: r.rank, value: r.value, looks: KH.rivalLooks(r.name, r.kit), slot: SLOTS[i], seed: i }));
    },
  };

  const D = KH.Renderer.prototype;

  // naambordje boven een rivaal: "2. Chris"
  function tag(ctx, x, y, r, alpha) {
    const label = `${r.rank}. ${r.name}`;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(label).width + 16;
    ctx.fillStyle = 'rgba(30,20,10,0.72)';
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 11, w, 22, 11); ctx.fill();
    ctx.fillStyle = RANK_COL[r.rank - 1] || '#fff6e0';
    ctx.fillText(label, x, y + 1);
    ctx.restore();
  }

  // ---------- vlaggen bij de records (op de grond, net als de afstandsbordjes) ----------
  D.drawRivalFlags = function (f, save) {
    if (!KH.rivalsOn(save) || !R.top) return;
    const ctx = this.ctx, s = this.cam.s;
    const u = clamp(s / KH.config.basePxPerMeter, 0.4, 1);
    const xMin = this.cam.x - this.W / 2 / s - 50, xMax = this.cam.x + this.W / 2 / s + 50;
    const t = performance.now() / 1000;
    for (const r of R.others(save).slice(0, 10)) {
      if (r.value < VOLCANO.x || r.value < xMin || r.value > xMax) continue;
      const x = this.sx(r.value), y = this.sy(0);
      const ph = 190 * u, col = RANK_COL[r.rank - 1] || '#d7362b';
      ctx.fillStyle = '#4a3a2a';
      ctx.fillRect(x - 3 * u, y - ph, 6 * u, ph);
      ctx.fillStyle = '#f5c03b'; ctx.beginPath(); ctx.arc(x, y - ph, 6 * u, 0, Math.PI * 2); ctx.fill();
      // wapperende vlag met de plek erop
      const fw = 70 * u, fh = 46 * u, top = y - ph + 4 * u;
      ctx.fillStyle = col; ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 3 * u, top);
      for (let i = 0; i <= 8; i++) ctx.lineTo(x + 3 * u + (fw * i) / 8, top + Math.sin(t * 5 - i * 0.7) * 4 * u * (i / 8));
      for (let i = 8; i >= 0; i--) ctx.lineTo(x + 3 * u + (fw * i) / 8, top + fh + Math.sin(t * 5 - i * 0.7) * 4 * u * (i / 8));
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = r.rank <= 3 ? '#3a2810' : '#fff';
      ctx.font = `bold ${Math.round(28 * u)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(r.rank), x + 3 * u + fw / 2, top + fh / 2 + Math.sin(t * 5 - 3) * 2 * u);
      // bordje met naam en afstand onder de vlag
      const fs = Math.round(17 * u);
      ctx.font = `bold ${fs}px system-ui, sans-serif`;
      const l1 = r.name, l2 = fmt(r.value) + ' m';
      const bw = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) + 18 * u, bh = fs * 2.6;
      const by = top + fh + 12 * u;
      ctx.fillStyle = 'rgba(255,248,230,0.92)'; ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x - bw / 2, by, bw, bh, 6 * u); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3d2814'; ctx.fillText(l1, x, by + bh * 0.32);
      ctx.font = `${fs}px system-ui, sans-serif`; ctx.fillStyle = '#6b4a2b'; ctx.fillText(l2, x, by + bh * 0.72);
      ctx.textBaseline = 'alphabetic';
    }
  };

  // ---------- rivalen die meevliegen ----------
  // r.mode: 'fly' (naast Leeuwtje) → 'fall' (duikt naar zijn record) → 'stuck' (kop in de grond)
  //         of 'fly' → 'away' (Leeuwtje landde eerder: hij vliegt verder)
  D.drawRivals = function (f, save) {
    if (!KH.rivalsOn(save) || f.phase === 'ramp' || f.phase === 'idle') return;
    // de ranglijst op tijd ophalen (vanaf de werkplaats gebeurt dat al als je zo ver kwam, zie main.js)
    if (!R.top && !f.rivalsAsked && f.x > JOIN_X - 3000) { f.rivalsAsked = true; R.refresh(); }
    if (!f.rivals) {
      if (f.x < JOIN_X || !R.top || f.phase !== 'air') return;
      f.rivals = R.pickFor(save).map((r) => ({ ...r, mode: 'fly', t0: f.time }));
      f.rivalT = f.time;
      if (f.rivals.length) f.messages.push({ text: KH.t('Daar komen de anderen! Wie komt het verst?'), life: 3, big: true });
    }
    if (!f.rivals.length) return;
    const ctx = this.ctx, s = this.cam.s;
    const dt = clamp(f.time - f.rivalT, 0, 0.1); f.rivalT = f.time;
    const k = this.lionScale(f), sc = k * 0.82; // iets kleiner: ze vliegen net wat verder van je af
    const lx = this.sx(f.x), ly = this.sy(f.y);
    const landed = f.phase !== 'air' || f.onGround || !!f.stuck;
    const space = clamp((f.y - 2200) / 400, 0, 1); // de ruimte in gaan ze niet mee
    const wind = Math.sqrt(clamp(KH.kmh(f.speed || 0) / 320, 0, 1));
    const groundY = this.sy(0);
    const flyOn = []; // wie er net verder vliegen omdat Leeuwtje landde
    for (const r of f.rivals) {
      // Leeuwtje komt voorbij zijn record
      if (!r.passed && f.x >= r.value) {
        r.passed = true;
        const text = r.rank === 1 && !R.others(save).some((o) => o.value > r.value)
          ? KH.t('Je bent {naam} voorbij! Niemand kwam ooit zo ver!', { naam: r.name })
          : KH.t('Je bent {naam} voorbij! (nr. {n})', { naam: r.name, n: r.rank });
        f.messages.push({ text, life: 3, big: true });
        sfx(r.rank === 1 ? 'juich' : 'ster');
      }
      let tilt = 0, stuck = false;
      if (r.mode === 'fly') {
        const wx = Math.sin(f.time * 0.7 + r.seed * 2.1) * 18, wy = Math.cos(f.time * 0.5 + r.seed * 1.3) * 12;
        const enter = ease((f.time - r.t0) / 1.8); // ze komen van achteren aanvliegen en halen je in
        r.px = lx + lerp(-this.W * 0.6, (r.slot.x + wx) * k, enter);
        r.py = ly + lerp(this.H * 0.2, (r.slot.y + wy) * k, enter);
        tilt = f.angle * 0.6 + Math.sin(f.time * 0.9 + r.seed) * 0.06;
        // waar hij nu is (wereld-meters)
        const rx = f.x + (r.px - lx) / s, ry = Math.max(0, f.y - (r.py - ly) / s);
        if (enter >= 1 && r.value - rx <= Math.max(30, ry * 0.9)) {
          // bijna bij zijn record: hij duikt omlaag en komt precies daar met zijn kop in de grond
          r.mode = 'fall'; r.fx = rx; r.fy = ry; r.ft = f.time;
          r.fT = clamp((r.value - rx) / Math.max(15, f.vx * 0.9), 0.6, 4);
        } else if (landed) {
          r.mode = 'away'; r.away = 0;
          flyOn.push(r);
        }
      }
      if (r.mode === 'fall') {
        const u = clamp((f.time - r.ft) / r.fT, 0, 1);
        const x = lerp(r.fx, r.value, u), y = r.fy * (1 - u * u); // steeds sneller omlaag
        const dx = (r.value - r.fx) || 1, dy = -2 * r.fy * u;
        tilt = Math.max(-1.35, Math.atan2(dy, dx)); // neus omlaag in de duikrichting
        r.fa = tilt;
        r.px = this.sx(x); r.py = this.sy(y);
        if (u >= 1) {
          r.mode = 'stuck'; r.st = f.time;
          if (Math.abs(this.sx(r.value) - this.W / 2) < this.W) sfx('vast');
        }
      } else if (r.mode === 'stuck') {
        tilt = Math.min(-0.7, r.fa || -1); stuck = true;
      } else if (r.mode === 'away') {
        r.away += dt;
        r.px += (220 + 900 * r.away) * dt; r.py -= (60 + 160 * r.away) * dt;
        tilt = 0.3;
      }
      const alpha = r.mode === 'stuck' ? 1 : 1 - space;
      if (alpha <= 0) continue;
      if (stuck) {
        // kop in de grond, op zijn record: zoals Leeuwtje als hij er keihard in knalt (draw.js, drawLion)
        const gx = this.sx(r.value);
        if (gx < -300 || gx > this.W + 300) continue;
        const hx = 28 * Math.cos(tilt) * sc, hy = -(28 * Math.sin(tilt) + 6) * sc;
        r.px = gx - hx; r.py = groundY + 16 * sc - hy;
        this.drawDent(gx, groundY, sc);
        // stofwolkje net na de klap
        const age = f.time - r.st;
        if (age < 1.2) {
          ctx.fillStyle = `rgba(90,70,60,${0.5 * (1 - age / 1.2)})`;
          for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(gx + (i - 2) * 16 * sc * (0.6 + age), groundY - 6 * sc - age * 20 * sc, (8 + age * 14) * sc, 0, Math.PI * 2); ctx.fill(); }
        }
      } else if (r.px < -300 || r.px > this.W + 300 || r.py < -300 || r.py > this.H + 300) continue;
      ctx.save();
      ctx.globalAlpha = alpha;
      if (stuck) { ctx.beginPath(); ctx.rect(0, 0, this.W, groundY + 2); ctx.clip(); } // wat in de grond zit, zie je niet
      ctx.translate(r.px, r.py);
      ctx.scale(sc, sc);
      ctx.rotate(-tilt);
      KH.drawLionCentered(ctx, {
        t: f.time + r.seed, ...r.looks, payloads: r.looks.payloads,
        fast: !stuck, crashed: stuck, wind: stuck ? 0 : wind, flap: f.time * (5 + 15 * wind) + r.seed,
      });
      ctx.restore();
      if (!stuck || f.time - r.st < 6) tag(ctx, r.px, (stuck ? Math.min(r.py, groundY) - 40 * sc : r.py - 70 * sc), r, alpha);
    }
    // Leeuwtje landde en er vliegen nog anderen verder: één? Dan met naam en afstand, anders "de anderen"
    if (flyOn.length === 1) f.messages.push({ text: KH.t('{naam} vliegt nog verder… ({afstand} m)', { naam: flyOn[0].name, afstand: fmt(flyOn[0].value) }), life: 3 });
    else if (flyOn.length > 1) f.messages.push({ text: KH.t('De anderen vliegen nog verder…'), life: 3 });
  };
})();
