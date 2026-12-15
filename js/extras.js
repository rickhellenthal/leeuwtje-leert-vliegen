// Extraatjes in de wereld (gegevens in config.js):
//  - een geheim grotje met een schatkistje onder de rand van de schans (vlieg laag terug tegen de rots)
//  - dieren onderweg die je een zetje geven (KH.animals); de aap pikt ook stiekem een stuk lading (en betaalt ervoor)
//  - raketcombo's: een raket en een vlieger die bij elkaar passen, met een eigen spoor (KH.combos)
//  - stunts: salto's, rakelings over een obstakel, grasmaaien, ondersteboven vliegen, scheervlucht over zee,
//    walvisdouche ondersteboven en een salto vlak onder de maan (KH.stunts)
// Vult Flight (flight.js) en Renderer (draw.js) aan; KH.drawBigLion gebruikt ook het eindfilmpje (ending.js).
(function () {
  const C = KH.config;
  const R = C.lionRadius;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const sfx = (name, arg) => KH.sfx && KH.sfx.play(name, arg);
  const INK = '#2a1d14';
  const { rng, shape, line, hatch, ellipsePts, tuftPts } = KH.sketchKit;

  // Het geheime grotje: een gat aan de voet van de rots, net achter de voorkant onder de schansrand (x = 0).
  const CAVE = { x: -3.9, w: 2.6, h: 2.2, zoneL: -8, zoneR: -1.2, high: 3.2 };

  // ================= de grote leeuw (ook voor het eindfilmpje) =================
  // Getekend in ontwerp-eenheden: ± 120 hoog, oorsprong op de grond tussen zijn poten, kijkt naar rechts.
  // pose: 'peek' (gluurt door zijn verrekijker), 'shock' (schrikt: mond open, poten omhoog), 'cheer' (juicht en klapt)
  const BIG_STYLE = { ink: '#1d140e', lw: 2.4, j: 0.4, passes: 1, cel: true };
  const BIG = { fur: '#d9a24f', furDark: '#b98232', cream: '#f4ddb0', mane: '#7a3418', nose: '#2a1810', ear: '#e59a86' };
  // een poot of arm als langwerpig ovaal van (x0, y0) naar (x1, y1)
  const limb = (x0, y0, x1, y1, w) => ellipsePts((x0 + x1) / 2, (y0 + y1) / 2, Math.hypot(x1 - x0, y1 - y0) / 2 + w * 0.4, w, Math.atan2(y1 - y0, x1 - x0), 14);
  function binoculars(ctx, S, x, y, k) {
    for (const dx of [0, 9 * k]) {
      shape(ctx, S, [[x + dx - 3.5 * k, y - 4 * k], [x + dx + 6 * k, y - 4.8 * k], [x + dx + 6 * k, y + 4 * k], [x + dx - 3.5 * k, y + 3.6 * k]], '#3a3f46', { lw: 1.6 });
      shape(ctx, S, ellipsePts(x + dx + 6 * k, y - 0.4 * k, 1.8 * k, 4.2 * k, 0, 10), '#9fd8f0', { lw: 1.2 });
    }
  }
  KH.drawBigLion = function (ctx, o) {
    const t = o.t || 0, pose = o.pose || 'peek';
    const col = { ...BIG, ...(o.mane ? { mane: o.mane } : {}) };
    const S = { r: rng((o.seed || 1) * 71 + (Math.floor(t * 6) % 3)), style: BIG_STYLE };
    const lw = BIG_STYLE.lw;
    const hop = pose === 'cheer' ? -Math.abs(Math.sin(t * 7 + (o.seed || 0))) * 7 : 0;
    ctx.save();
    ctx.translate(0, hop);
    // staart
    const sw = Math.sin(t * 2.5 + (o.seed || 0)) * 4;
    line(ctx, S, [[-24, -10], [-40, -6], [-50, -14 + sw], [-52, -26 + sw]], lw * 1.6);
    shape(ctx, S, tuftPts(-52, -28 + sw, 3, 7, 10), col.mane);
    // achterlijf (hij zit)
    const haunch = ellipsePts(-8, -24, 26, 24, 0, 22);
    shape(ctx, S, haunch, col.fur);
    hatch(ctx, S, haunch, -14, { alpha: 0.3 });
    shape(ctx, S, ellipsePts(-4, -5, 15, 6, 0, 12), col.furDark);
    // borst, rechtop
    const chest = ellipsePts(12, -48, 17, 30, 0.12, 22);
    shape(ctx, S, chest, col.fur);
    shape(ctx, S, ellipsePts(18, -44, 9, 20, 0.12, 14), col.cream, { ink: null });
    // voorpoten op de grond
    for (const x of [10, 22]) {
      shape(ctx, S, limb(x, -40, x + 1, -4, 5.5), col.fur);
      shape(ctx, S, ellipsePts(x + 3, -3, 7, 3.6, 0, 10), col.fur);
    }
    const hx = 20, hy = -88;
    // manen, oren, kop, snuit
    const mane = tuftPts(hx - 3, hy + 2, 21, 31, 24);
    shape(ctx, S, mane, col.mane);
    hatch(ctx, S, mane, hy + 8, { alpha: 0.3 });
    for (const [ex, ey] of [[hx - 9, hy - 13], [hx + 7, hy - 15]]) {
      shape(ctx, S, ellipsePts(ex, ey, 4.5, 5, 0, 10), col.fur);
      shape(ctx, S, ellipsePts(ex, ey + 0.6, 2.2, 2.6, 0, 8), col.ear, { ink: null });
    }
    shape(ctx, S, ellipsePts(hx, hy, 15, 14, 0, 20), col.fur);
    shape(ctx, S, ellipsePts(hx + 9, hy + 6, 8.5, 6.5, 0.05, 14), col.cream, { lw: lw * 0.7 });
    shape(ctx, S, [[hx + 13, hy + 1], [hx + 18, hy + 1], [hx + 15.5, hy + 4.5]], col.nose, { lw: lw * 0.6 });
    const e1 = [hx + 3, hy - 4], e2 = [hx + 12, hy - 5];
    if (pose === 'peek') {
      // verrekijker voor de ogen, met de pootjes eronder
      shape(ctx, S, limb(14, -66, hx + 3, hy + 9, 5), col.fur);
      shape(ctx, S, limb(26, -64, hx + 13, hy + 9, 5), col.fur);
      binoculars(ctx, S, hx + 1, hy - 4, 1);
      shape(ctx, S, ellipsePts(hx + 4, hy + 6, 4, 3.4, 0, 10), col.fur);
      shape(ctx, S, ellipsePts(hx + 14, hy + 6, 4, 3.4, 0, 10), col.fur);
      line(ctx, S, [[hx + 9, hy + 9], [hx + 11, hy + 11.5], [hx + 15, hy + 11]], lw * 0.7); // stiekem glimlachje
    } else {
      const shock = pose === 'shock';
      if (shock) {
        // ogen wagenwijd open, wenkbrauwen hoog, mond open: "HUH?!"
        for (const [ex, ey] of [e1, e2]) {
          shape(ctx, S, ellipsePts(ex, ey, 4, 4.4, 0, 12), '#fbf7ee', { lw: lw * 0.6 });
          ctx.fillStyle = BIG_STYLE.ink; ctx.beginPath(); ctx.arc(ex + 0.6, ey - 0.6, 1.5, 0, TAU); ctx.fill();
          line(ctx, S, [[ex - 4, ey - 8], [ex + 3, ey - 9.5]], lw);
        }
        shape(ctx, S, ellipsePts(hx + 12, hy + 12, 3.4, 4.6, 0, 12), '#6e2626', { lw: lw * 0.7 });
        // verrekijker bungelt aan zijn riempje op zijn borst
        line(ctx, S, [[hx - 4, hy + 10], [14, -58], [hx + 10, hy + 12]], lw * 0.5);
        binoculars(ctx, S, 10, -58, 0.7);
        // poten verbaasd omhoog
        shape(ctx, S, limb(8, -64, -8, -98, 5), col.fur);
        shape(ctx, S, limb(26, -64, 44, -96, 5), col.fur);
        shape(ctx, S, ellipsePts(-9, -101, 4.5, 4.5, 0, 10), col.fur);
        shape(ctx, S, ellipsePts(45, -99, 4.5, 4.5, 0, 10), col.fur);
      } else {
        // juichen: ogen dicht van plezier, grote lach, in zijn poten klappen
        for (const [ex, ey] of [e1, e2]) line(ctx, S, [[ex - 3, ey + 1], [ex, ey - 2], [ex + 3, ey + 1]], lw);
        shape(ctx, S, [[hx + 5, hy + 9], [hx + 18, hy + 9], [hx + 16, hy + 15], [hx + 11, hy + 17], [hx + 7, hy + 14]], '#6e2626', { lw: lw * 0.7 });
        shape(ctx, S, ellipsePts(hx + 11.5, hy + 14.5, 3, 1.6, 0, 8), '#e0726a', { ink: null });
        const clap = Math.abs(Math.sin(t * 9 + (o.seed || 0)));
        const ax = 40, ay = -70;
        shape(ctx, S, limb(10, -64, ax - 2 - clap * 7, ay, 5), col.fur);
        shape(ctx, S, limb(26, -62, ax + 2 + clap * 7, ay + 2, 5), col.fur);
        shape(ctx, S, ellipsePts(ax - 2 - clap * 7, ay, 4.5, 5, 0, 10), col.fur);
        shape(ctx, S, ellipsePts(ax + 2 + clap * 7, ay + 2, 4.5, 5, 0, 10), col.fur);
      }
    }
    ctx.restore();
  };

  // ================= vlucht =================
  const F = KH.Flight.prototype;

  // elke natuurkundestap, vanuit trackStats (flight.js)
  F.stepExtras = function (dt) {
    if (!this.ex) this.ex = { seenAt: {}, spin: 0, lastAngle: this.angle, chain: 0, lastSalto: -9, skim: {}, lowT: 0, mowed: false, upT: 0, upside: false, seaT: 0, skimmed: false };
    this.stepCave();
    this.stepAnimals();
    this.stepStunts(dt);
  };

  F.stepCave = function () {
    if (this.stats.cave || (this.save.medals && this.save.medals.schatkist)) return;
    if (this.vx > -0.5 || this.x < CAVE.zoneL || this.x > CAVE.zoneR || this.height > CAVE.high) return;
    this.stats.cave = true;
    this.messages.push({ text: KH.t('Een geheim grotje!'), life: 2.2, big: true });
    this.messages.push({ text: KH.t('Er staat een schatkistje vol maanmunten!'), life: 3.5 });
    this.spawnSparkle(CAVE.x, 0.6, '#ffd23f', 30);
    this.spawnSparkle(CAVE.x, 0.6, '#fff3c4', 14);
    sfx('schat');
  };

  // Dieren worden net als muntjes vlak voor Leeuwtje neergezet, per stuk van 120 m (hooguit één per stuk).
  F.generateAnimals = function () {
    if (this.animalsTo == null) { this.animalsTo = 120; this.animals = []; }
    const ahead = this.x + 600 + this.speed * 4;
    const kinds = Object.entries(KH.animals);
    while (this.animalsTo < ahead) {
      const x = this.animalsTo + rand(15, 105);
      this.animalsTo += 120;
      const zone = KH.zoneAt(x);
      if (KH.zoneAt(x - 15) !== zone || KH.zoneAt(x + 15) !== zone) continue; // niet op de grens van land en zee
      if (KH.obstacles.some((o) => Math.abs(o.x - x) < o.width / 2 + 30)) continue;
      if (Math.random() > KH.animalDensity(x)) continue; // verder weg staan er minder dieren
      const start = Math.floor(Math.random() * kinds.length);
      for (let k = 0; k < kinds.length; k++) {
        const [kind, a] = kinds[(start + k) % kinds.length];
        if (!a.zones.includes(zone.key) || Math.random() > a.chance) continue;
        const y = kind === 'flamingo' ? rand(8, Math.min(60, 14 + x * 0.12)) : 0;
        this.animals.push({ kind, x, y, seed: Math.random() * 100, helped: false, hitT: null });
        break;
      }
    }
    if (this.animals.length > 60) this.animals = this.animals.filter((a) => a.x > this.x - 300);
  };

  // waar de waterstraal van een olifant of walvis staat (x) en hoe hoog hij komt
  const spout = (a) => (a.kind === 'olifant' ? { x: a.x + 2.7, top: 22 } : { x: a.x + 1.4, top: 18 });
  const giraffeHead = (a) => ({ x: a.x + 2.4, y: 7.6 });
  // de springende dolfijn: elke paar tellen een sprong over 8 m; geeft (x, y, richting) of null als hij onder water zit
  const dolphinAt = (a, t) => {
    const u = (t * 0.38 + a.seed) % 1;
    if (u > 0.55) return null;
    const v = u / 0.55;
    return { x: a.x - 4 + 8 * v, y: Math.sin(Math.PI * v) * 4 - 0.4, ang: Math.atan2(Math.cos(Math.PI * v) * 4 * Math.PI, 8) };
  };

  F.stepAnimals = function () {
    if (!this.animals) return;
    const reach = 1 + this.bonus.magneet;
    for (const a of this.animals) {
      if (a.helped || Math.abs(a.x - this.x) > 40) continue;
      let hit = false;
      if (a.kind === 'giraf') {
        const h = giraffeHead(a);
        hit = Math.hypot(this.x - h.x, this.y - h.y) < 3.2 * reach;
        if (hit) { this.vy = Math.max(this.vy, 0) + 20; this.vx += 3; sfx('boing'); }
      } else if (a.kind === 'olifant' || a.kind === 'walvis') {
        const sp = spout(a);
        hit = Math.abs(this.x - sp.x) < 2.4 * reach && this.y - R < sp.top && this.y > -R;
        if (hit) {
          const upside = Math.abs(wrapAngle(this.angle)) > 2.3; // op je kop door de straal: een douche!
          this.vy = Math.max(this.vy, 0) + 22; sfx('spuit'); this.spawnSparkle(this.x, this.y - R, '#bfe8fb', 18);
          if (upside && a.kind === 'walvis') this.stunt(KH.t('Walvisdouche ondersteboven!'), KH.stunts.walvisdouche);
        }
      } else if (a.kind === 'flamingo') {
        hit = Math.hypot(this.x - a.x, this.y - a.y) < (3.7 * Math.max(1, this.lionMag || 1) + 1.3) * reach; // groeit mee met Leeuwtje (draw.js)
        if (hit) {
          const sp = this.speed || 1;
          this.vx += (this.vx / sp) * 10; this.vy += (this.vy / sp) * 10 + 6;
          sfx('vogels'); this.spawnSparkle(a.x, a.y, '#ff8fb5', 14);
        }
      } else if (a.kind === 'neushoorn') {
        // hij stormt op je af en zet je met zijn hoorn een flink eind vooruit
        hit = Math.abs(this.x - (a.x + 2)) < 3.4 * reach && this.y - R < 3.2 && this.y > -R;
        if (hit) { this.vx += this.vx >= 0 ? 14 : -14; this.vy = Math.max(this.vy, 0) + 10; sfx('stuiter', 0.7); this.spawnDust(14); }
      } else if (a.kind === 'aap') {
        // de aap zwaait je omhoog aan zijn arm; heb je lading om te laten vallen, dan pikt hij er stiekem één (en betaalt)
        hit = Math.abs(this.x - a.x) < 3.2 * reach && this.y - R < 5 && this.y > -R;
        if (hit) {
          this.vy = Math.max(this.vy, 0) + 14; this.vx += this.vx >= 0 ? 4 : -4;
          sfx('boing');
          const p = this.payload;
          if (p.kind === 'drop' && this.payloadLeft > 0) {
            this.payloadLeft--;
            if (this.payloadLeft === 0) this.looseNet = { x: this.x, y: this.y - 0.9, vx: this.vx * 0.85, vy: Math.min(this.vy, 0) - 0.5, angle: this.angle, spin: rand(-4, 4), life: 6 };
            const coins = Math.round(10 + (p.pay || 0) * 30);
            this.stats.apeCoins = (this.stats.apeCoins || 0) + coins;
            a.stole = true;
            this.messages.push({ text: KH.t('De aap pikt stiekem wat lading… en betaalt! +{n}', { n: coins }), life: 2.6 });
            sfx('munt');
          }
        }
      } else if (a.kind === 'pinguin') {
        // buik op het ijs en zoeeef: hij neemt je mee op zijn glijbaan, plat vooruit
        hit = Math.abs(this.x - a.x) < 3.2 * reach && this.y - R < 3 && this.y > -R;
        if (hit) { this.vx += this.vx >= 0 ? 16 : -16; this.vy = Math.max(this.vy, 0) + 5; sfx('dolfijn'); this.spawnSparkle(this.x, 0.4, '#e4f6ff', 16); }
      } else if (a.kind === 'zeehond') {
        // kopt je als een bal recht omhoog
        hit = Math.abs(this.x - (a.x + 1.4)) < 2.8 * reach && this.y - R < 4.2 && this.y > -R;
        if (hit) { this.vy = Math.max(this.vy, 0) + 24; this.vx += this.vx >= 0 ? 2 : -2; sfx('boing'); this.spawnSparkle(a.x + 1.4, 2.6, '#ffffff', 12); }
      } else if (a.kind === 'dolfijn') {
        hit = Math.abs(this.x - a.x) < 5 * reach && this.y < 5 && this.y > -6;
        if (hit) { this.vx += this.vx >= 0 ? 9 : -9; this.vy = Math.max(this.vy, 0) + 16; sfx('dolfijn'); this.spawnSparkle(this.x, 0.4, '#d8f1fb', 16); }
      }
      if (!hit) continue;
      a.helped = true;
      a.hitT = this.time;
      this.onGround = false;
      this.stats.animals[a.kind] = (this.stats.animals[a.kind] || 0) + 1;
      this.messages.push({ text: KH.t(KH.animals[a.kind].text), life: 1.6, big: true });
    }
  };

  // Een stunt: munten erbij, een grote tekst en een vrolijk geluidje
  F.stunt = function (text, coins) {
    this.stats.stunts++;
    this.stats.stuntCoins += coins;
    this.messages.push({ text: `${text} +${coins}`, life: 1.8, big: true });
    this.spawnSparkle(this.x, this.y, '#ffd23f', 12);
    sfx('stunt');
  };

  F.stepStunts = function (dt) {
    const ex = this.ex, s = this.stats, h = this.height;
    const free = !this.stuck && !this.inWater && !this.onGround;
    // salto: helemaal rond draaien in de lucht. Vlak achter elkaar = een reeks (dubbel, driedubbel …)
    if (free && h > 2.5) {
      ex.spin += wrapAngle(this.angle - ex.lastAngle);
      if (Math.abs(ex.spin) >= TAU) {
        const dir = Math.sign(ex.spin);
        ex.spin -= dir * TAU;
        ex.chain = this.time - ex.lastSalto < 5.5 ? ex.chain + 1 : 1; // een salto duurt ± 4 s
        ex.lastSalto = this.time;
        s.maxSaltos = Math.max(s.maxSaltos, ex.chain);
        // vlak onder de maan (de maan is zo groot dat je er niet omheen kunt: dan maar een rondje eronder)
        const nearMoon = this.moonX != null && KH.moonBottom(this.moonX, this.x) - (this.y + R) < 400;
        const text = ex.chain === 1 ? (dir > 0 ? KH.t('Salto achterover!') : KH.t('Salto voorover!'))
          : ex.chain === 2 ? KH.t('Dubbele salto!') : ex.chain === 3 ? KH.t('DRIEDUBBELE SALTO!') : KH.t('SALTOKONING ×{n}!', { n: ex.chain });
        if (nearMoon && !s.moonSalto) { s.moonSalto = true; this.stunt(KH.t('Rondje onder de maan!'), KH.stunts.maansalto); }
        else this.stunt(text, KH.stunts.salto * ex.chain);
      }
    } else ex.spin = 0;
    ex.lastAngle = this.angle;
    // rakelings: vlak over de top van een obstakel scheren (minder dan 4 m ertussen) en er heelhuids voorbij komen
    for (const ob of KH.obstacles) {
      if (this.isBroken(ob)) continue;
      const front = ob.x - ob.width / 2, back = ob.x + ob.width / 2;
      const top = this.x >= front && this.x <= back ? KH.obstacleTop(ob, this.x) : 0;
      if (top && h > top && h - top < 4) ex.skim[ob.id] = ex.skim[ob.id] || 1;
      if (ex.skim[ob.id] === 1 && this.x > back && !this.stuck) {
        ex.skim[ob.id] = 2;
        this.stunt(KH.t('Rakelings!'), KH.stunts.rakelings);
      }
    }
    // grasmaaier: een tel lang supersnel vlak boven de grond (of het water) scheren
    if (free && h > 0.05 && h < 1.6 && KH.kmh(this.speed) >= 120) ex.lowT += dt; else ex.lowT = 0;
    if (!ex.mowed && ex.lowT >= 1) {
      ex.mowed = true;
      this.stunt(KH.zoneAt(this.x).sea ? KH.t('Golfscheerder!') : KH.t('Grasmaaier!'), KH.stunts.grasmaaier);
    }
    // scheervlucht: 4 tellen lang vlak boven zee scheren (hooguit 3 m), zonder het water te raken
    if (free && KH.zoneAt(this.x).sea && h > 0.05 && h < 3) ex.seaT += dt; else ex.seaT = 0;
    if (!ex.skimmed && ex.seaT >= 4) {
      ex.skimmed = true;
      this.stunt(KH.t('Scheervlucht!'), KH.stunts.scheervlucht);
    }
    // ondersteboven: twee tellen op je kop vliegen
    if (free && h > 6 && Math.abs(wrapAngle(this.angle)) > 2.5) ex.upT += dt; else ex.upT = 0;
    if (!ex.upside && ex.upT >= 2) {
      ex.upside = true;
      this.stunt(KH.t('Ondersteboven!'), KH.stunts.ondersteboven);
    }
  };

  // Raketcombo: de eerste keer dat je raket brandt melden, en een eigen spoor erbij
  F.comboBoosting = function () {
    const k = this.combo;
    if (!this.comboSaid) {
      this.comboSaid = true;
      this.stats.combo = k.id;
      this.messages.push({ text: KH.t('Combo: {naam}!', { naam: k.name }), life: 2.2, big: true });
      sfx('combo');
    }
    if (Math.random() > 0.6) return;
    const back = this.angle + Math.PI + rand(-0.5, 0.5), v = rand(5, 9);
    const ox = Math.cos(this.angle) * -1.6 + Math.cos(this.angle + Math.PI / 2) * 0.8;
    const oy = Math.sin(this.angle) * -1.6 + Math.sin(this.angle + Math.PI / 2) * 0.8;
    const size = k.size || [0.25, 0.45];
    const life = k.shape ? rand(0.8, 1.4) : rand(0.6, 1.1);
    this.particles.push({
      x: this.x + ox, y: this.y + oy, vx: this.vx * 0.4 + Math.cos(back) * v, vy: this.vy * 0.4 + Math.sin(back) * v,
      life, maxLife: life, size: rand(size[0], size[1]), color: k.colors[Math.floor(Math.random() * k.colors.length)],
      g: k.g ?? 0.5, grow: k.grow, shape: k.shape, rot: rand(0, TAU), spin: k.shape === 'drop' || k.shape === 'bolt' ? 0 : rand(-5, 5),
    });
  };

  // ================= tekenen =================
  const D = KH.Renderer.prototype;
  const pen = (seed, t) => ({ r: rng(seed * 97 + (Math.floor(t * 6) % 3)), style: { ink: INK, lw: 2.2, j: 0.35, passes: 1, cel: true } });

  // zichtbaar stukje wereld (m)
  D.viewX = function (margin = 0) {
    const s = this.cam.s;
    return [this.cam.x - this.W / 2 / s - margin, this.cam.x + this.W / 2 / s + margin];
  };

  // Het geheime grotje: een donker gat aan de voet van de rots met een schatkistje erin dat af en toe glimt
  D.drawCave = function (f) {
    const ctx = this.ctx, s = this.cam.s;
    const [xL, xR] = this.viewX(3);
    if (CAVE.x < xL || CAVE.x > xR || s < 2) return;
    const gy = this.sy(0), X = this.sx(CAVE.x), w = (CAVE.w / 2) * s, h = CAVE.h * s;
    const found = f.stats.cave || (f.save && f.save.medals && f.save.medals.schatkist);
    const t = f.time;
    // het gat
    ctx.beginPath(); ctx.moveTo(X - w, gy); ctx.bezierCurveTo(X - w, gy - h * 1.2, X + w, gy - h * 1.2, X + w, gy); ctx.closePath();
    ctx.fillStyle = '#2b140a'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = this.inkW * 0.8; ctx.stroke();
    // het kistje
    const cw = 0.62 * s, ch = 0.45 * s, cy = gy - ch;
    if (found) { // open en leeg, met nog wat goudglans
      const glow = ctx.createRadialGradient(X, cy, 1, X, cy, w * 1.1);
      glow.addColorStop(0, 'rgba(255,214,90,0.55)'); glow.addColorStop(1, 'rgba(255,214,90,0)');
      ctx.fillStyle = glow; ctx.fillRect(X - w, gy - h, w * 2, h);
    }
    ctx.fillStyle = '#7a4a22'; ctx.fillRect(X - cw, cy, cw * 2, ch);
    ctx.fillStyle = '#c9a14a'; ctx.fillRect(X - cw, cy + ch * 0.35, cw * 2, ch * 0.16);
    ctx.strokeStyle = '#1d140e'; ctx.lineWidth = Math.max(1, this.inkW * 0.5); ctx.strokeRect(X - cw, cy, cw * 2, ch);
    ctx.fillStyle = '#8a5a2c';
    ctx.beginPath();
    if (found) { ctx.moveTo(X - cw, cy); ctx.lineTo(X - cw * 0.85, cy - ch * 0.9); ctx.lineTo(X + cw * 1.05, cy - ch * 0.9); ctx.lineTo(X + cw, cy); }
    else { ctx.moveTo(X - cw, cy); ctx.quadraticCurveTo(X, cy - ch * 0.9, X + cw, cy); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // nog niet gevonden: af en toe een fonkelend sterretje (de hint)
    const tw = (t * 0.45) % 1;
    if (!found && tw < 0.18) {
      const k = Math.sin((tw / 0.18) * Math.PI), r = (0.3 + 0.45 * k) * s;
      const sx = X + cw * 0.5, sy = cy - ch * 0.2;
      ctx.fillStyle = `rgba(255,240,160,${k})`;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? r * 0.25 : r; ctx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); }
      ctx.fill();
    }
  };

  // ---------- dieren ----------
  D.drawAnimals = function (f) {
    if (!f.animals || !f.animals.length) return;
    const ctx = this.ctx, s = this.cam.s;
    const [xL, xR] = this.viewX(30);
    for (const a of f.animals) {
      if (a.x < xL || a.x > xR) continue;
      const age = a.hitT != null ? f.time - a.hitT : -1;
      ctx.save();
      if (a.kind === 'flamingo') { this.drawFlamingos(a, f.time); ctx.restore(); continue; }
      ctx.translate(this.sx(a.x), this.sy(0));
      ctx.scale(s, -s); // vanaf hier: meters, y omhoog
      ctx.lineWidth = this.inkW / s; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (a.kind === 'giraf') this.drawGiraffe(a, f.time, age);
      else if (a.kind === 'olifant') this.drawElephant(a, f.time);
      else if (a.kind === 'walvis') this.drawWhale(a, f.time);
      else if (a.kind === 'dolfijn') this.drawDolphin(a, f.time);
      else if (a.kind === 'neushoorn') this.drawRhino(a, f.time, age);
      else if (a.kind === 'aap') this.drawMonkey(a, f.time, age);
      else if (a.kind === 'pinguin') this.drawPenguin(a, f.time, age);
      else if (a.kind === 'zeehond') this.drawSeal(a, f.time, age);
      ctx.restore();
    }
  };
  const ell = (ctx, x, y, rx, ry, rot, fill) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); };
  const poly = (ctx, pts, fill) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); };

  D.drawGiraffe = function (a, t, age) {
    const ctx = this.ctx;
    const step = Math.sin(t * 2 + a.seed) * 0.15;
    // kopje geven: de nek zwiept even omhoog
    const nod = age >= 0 && age < 0.7 ? Math.sin((age / 0.7) * Math.PI) * 0.5 : Math.sin(t * 1.3 + a.seed) * 0.06;
    const body = '#e8b04a', spot = '#a0602a';
    for (const [x, d] of [[-1.3, 1], [-0.7, -1], [0.9, -1], [1.4, 1]]) {
      ctx.beginPath(); ctx.moveTo(x, 3); ctx.lineTo(x + step * d, 0); ctx.strokeStyle = INK; ctx.lineWidth = 0.34; ctx.stroke();
      ctx.strokeStyle = body; ctx.lineWidth = 0.22; ctx.stroke();
    }
    ctx.strokeStyle = INK; ctx.lineWidth = this.inkW / this.cam.s;
    // staart
    ctx.beginPath(); ctx.moveTo(-1.8, 3.6); ctx.quadraticCurveTo(-2.3, 3, -2.2, 2.4); ctx.stroke();
    ell(ctx, 0, 3.4, 1.9, 0.85, 0, body);
    // nek en kop (draaien om de schouder)
    ctx.save(); ctx.translate(1.3, 3.8); ctx.rotate(-nod);
    poly(ctx, [[-0.45, -0.2], [0.3, -0.1], [1.25, 3.7], [0.75, 3.85]], body);
    ell(ctx, 1.15, 3.8, 0.65, 0.33, -0.35, body);
    ctx.beginPath(); ctx.moveTo(0.85, 4.05); ctx.lineTo(0.8, 4.45); ctx.moveTo(1.05, 4.05); ctx.lineTo(1.05, 4.45); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(1.25, 3.9, 0.07, 0, TAU); ctx.fill();
    ctx.fillStyle = spot;
    for (const [x, y] of [[0, 0.7], [0.35, 1.6], [0.6, 2.5], [0.85, 3.2]]) { ctx.beginPath(); ctx.ellipse(x, y, 0.13, 0.17, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
    ctx.fillStyle = spot;
    for (const [x, y] of [[-1.1, 3.5], [-0.4, 3.2], [0.3, 3.6], [0.9, 3.2], [-0.8, 3.9]]) { ctx.beginPath(); ctx.ellipse(x, y, 0.22, 0.17, 0.3, 0, TAU); ctx.fill(); }
  };

  // waterstraal van een olifant of walvis: van (x, y0) tot top (m), met druppels die er bovenuit vallen
  D.drawSpout = function (x, y0, top, t, seed) {
    const ctx = this.ctx;
    const h = top * (0.9 + 0.1 * Math.sin(t * 3 + seed));
    const g = ctx.createLinearGradient(0, y0, 0, h);
    g.addColorStop(0, 'rgba(150,215,245,0.85)'); g.addColorStop(1, 'rgba(210,240,255,0.35)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 0.3, y0);
    for (let k = 0; k <= 10; k++) { const y = y0 + ((h - y0) * k) / 10; ctx.lineTo(x - 0.35 - k * 0.05 + Math.sin(t * 8 + k) * 0.12, y); }
    for (let k = 10; k >= 0; k--) { const y = y0 + ((h - y0) * k) / 10; ctx.lineTo(x + 0.35 + k * 0.05 + Math.sin(t * 7 + k * 1.3) * 0.12, y); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(220,244,255,0.9)';
    for (let i = 0; i < 10; i++) {
      const u = (t * 0.8 + i / 10) % 1, side = i % 2 ? 1 : -1;
      ctx.beginPath(); ctx.arc(x + side * (0.4 + u * 2.6), h - u * u * 6, 0.22, 0, TAU); ctx.fill();
    }
  };

  D.drawElephant = function (a, t) {
    const ctx = this.ctx, grey = '#9aa3ad', dark = '#7d8690';
    for (const x of [-1.4, -0.6, 0.6, 1.3]) poly(ctx, [[x - 0.32, 0], [x + 0.32, 0], [x + 0.32, 1.4], [x - 0.32, 1.4]], x < 0 ? dark : grey);
    ctx.beginPath(); ctx.moveTo(-2.1, 2.4); ctx.quadraticCurveTo(-2.6, 1.8, -2.4, 1.3); ctx.stroke(); // staartje
    ell(ctx, 0, 2.2, 2.3, 1.5, 0, grey);
    // slurf omhoog
    ctx.beginPath(); ctx.moveTo(2.4, 2.3); ctx.quadraticCurveTo(3.2, 2.4, 2.9, 3.6); ctx.lineTo(2.55, 4.3);
    ctx.lineWidth = 0.55; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 0.4; ctx.strokeStyle = grey; ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = this.inkW / this.cam.s;
    ell(ctx, 1.9, 2.8, 1.0, 0.95, 0, grey);
    ell(ctx, 1.45, 2.75, 0.65, 0.85, 0.2, dark);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(2.3, 3.05, 0.08, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fbf7ee'; ctx.beginPath(); ctx.moveTo(2.4, 2.25); ctx.lineTo(2.9, 2.0); ctx.lineTo(2.45, 2.45); ctx.fill(); // slagtand
    const sp = spout(a);
    this.drawSpout(sp.x - a.x, 4.4, sp.top, t, a.seed);
  };

  D.drawWhale = function (a, t) {
    const ctx = this.ctx, blue = '#3a5a80';
    const bob = Math.sin(t * 1.4 + a.seed) * 0.15;
    ctx.save();
    ctx.beginPath(); ctx.rect(-8, -0.1, 16, 6); ctx.clip(); // alleen de rug boven water
    ell(ctx, 0, -0.4 + bob, 5, 1.7, 0, blue);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(3.2, 0.5 + bob, 0.1, 0, TAU); ctx.fill();
    ctx.restore();
    // staart steekt omhoog
    poly(ctx, [[-4.6, 0], [-5.4, 1.1 + bob], [-6.4, 1.7 + bob], [-5.6, 1.0 + bob], [-6.1, 0.4 + bob], [-5.0, 0.6 + bob]], blue);
    const sp = spout(a);
    this.drawSpout(sp.x - a.x, 1.2 + bob, sp.top, t, a.seed);
  };

  D.drawDolphin = function (a, t) {
    const ctx = this.ctx, d = dolphinAt(a, t);
    if (!d) { // onder water: alleen een paar golfjes waar hij weer opduikt
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.arc(-4, 0, 0.6, 0, Math.PI); ctx.stroke();
      return;
    }
    ctx.save(); ctx.translate(d.x - a.x, d.y); ctx.rotate(d.ang);
    poly(ctx, [[-1.5, 0], [-2.0, 0.45], [-2.0, -0.45]], '#5f8cb4'); // staart
    ell(ctx, 0, 0, 1.5, 0.45, 0, '#6f9cc4');
    ctx.fillStyle = '#dbe9f3'; ctx.beginPath(); ctx.ellipse(0.2, -0.18, 1.1, 0.2, 0, 0, TAU); ctx.fill();
    poly(ctx, [[-0.2, 0.4], [0.2, 0.95], [0.45, 0.4]], '#5f8cb4'); // rugvin
    poly(ctx, [[1.4, 0.1], [2.0, -0.05], [1.4, -0.2]], '#6f9cc4'); // snuitje
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(1.05, 0.12, 0.07, 0, TAU); ctx.fill();
    ctx.restore();
  };

  // neushoorn: grijs en stevig, kop omlaag met de hoorn vooruit; na de duw tilt hij zijn kop even op
  D.drawRhino = function (a, t, age) {
    const ctx = this.ctx, grey = '#8f8a84', dark = '#726d67';
    const trot = Math.sin(t * 5 + a.seed) * 0.12;
    const toss = age >= 0 && age < 0.6 ? Math.sin((age / 0.6) * Math.PI) * 0.5 : 0;
    for (const [x, d] of [[-1.3, 1], [-0.6, -1], [0.8, -1], [1.4, 1]]) poly(ctx, [[x - 0.3 + trot * d, 0], [x + 0.3 + trot * d, 0], [x + 0.3, 1.3], [x - 0.3, 1.3]], d > 0 ? grey : dark);
    ctx.beginPath(); ctx.moveTo(-2.1, 1.9); ctx.quadraticCurveTo(-2.5, 1.5, -2.35, 1.1); ctx.stroke(); // staartje
    ell(ctx, 0, 1.9, 2.2, 1.1, 0, grey);
    ctx.save(); ctx.translate(1.9, 2.0); ctx.rotate(toss);
    poly(ctx, [[-0.3, 0.6], [1.5, 0.1], [1.6, -0.6], [-0.2, -0.6]], grey); // kop
    poly(ctx, [[1.15, 0.0], [1.9, 1.0], [1.45, -0.05]], '#efe6d2'); // grote hoorn
    poly(ctx, [[0.6, 0.25], [0.85, 0.75], [0.85, 0.2]], '#efe6d2'); // kleine hoorn
    poly(ctx, [[-0.05, 0.55], [0.15, 1.0], [0.3, 0.5]], grey); // oor
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0.55, 0.05, 0.07, 0, TAU); ctx.fill();
    ctx.restore();
  };

  // aapje op een boomstronk, met zijn lange arm omhoog; heeft hij lading gepikt, dan houdt hij die blij omhoog
  D.drawMonkey = function (a, t, age) {
    const ctx = this.ctx, brown = '#8a5a34', face = '#e7c49a';
    poly(ctx, [[-0.7, 0], [0.7, 0], [0.6, 1.1], [-0.6, 1.1]], '#7a4a22'); // stronk
    ell(ctx, 0, 1.1, 0.6, 0.15, 0, '#c9a06a');
    const swing = age >= 0 && age < 0.8 ? Math.sin((age / 0.8) * Math.PI) * 0.9 : Math.sin(t * 2 + a.seed) * 0.25;
    ctx.beginPath(); ctx.moveTo(-0.4, 1.5); ctx.bezierCurveTo(-1.3, 1.4, -1.4, 2.4, -0.9, 2.6); ctx.lineWidth = 0.14; ctx.stroke(); // staart
    ctx.lineWidth = this.inkW / this.cam.s;
    ell(ctx, 0, 1.75, 0.5, 0.6, 0, brown);
    // arm omhoog (zwaait)
    ctx.save(); ctx.translate(0.3, 2.1); ctx.rotate(-0.3 + swing);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0.2, 1.4); ctx.strokeStyle = INK; ctx.lineWidth = 0.3; ctx.stroke(); ctx.strokeStyle = brown; ctx.lineWidth = 0.18; ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = this.inkW / this.cam.s;
    if (a.stole) ell(ctx, 0.25, 1.6, 0.32, 0.32, 0, '#f5c03b'); // de buit
    ctx.restore();
    ell(ctx, 0.1, 2.6, 0.45, 0.42, 0, brown);
    ell(ctx, -0.35, 2.7, 0.16, 0.16, 0, face); ell(ctx, 0.55, 2.7, 0.16, 0.16, 0, face); // oren
    ell(ctx, 0.2, 2.5, 0.28, 0.24, 0, face);
    ctx.fillStyle = INK;
    for (const x of [0.05, 0.35]) { ctx.beginPath(); ctx.arc(x, 2.62, 0.05, 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.arc(0.2, 2.42, 0.1, Math.PI * 1.1, Math.PI * 1.9, true); ctx.stroke(); // lachje
  };

  // een ijsschotsje op het water (voor de pinguïn en de zeehond)
  D.drawFloe = function (w, t, seed) {
    const bob = Math.sin(t * 1.3 + seed) * 0.06;
    poly(this.ctx, [[-w, -0.3 + bob], [-w * 0.9, 0.25 + bob], [w * 0.85, 0.3 + bob], [w, -0.3 + bob]], '#eef9ff');
    return bob;
  };

  // pinguïn die op zijn buik over zijn schotsje glijdt, heen en weer
  D.drawPenguin = function (a, t, age) {
    const ctx = this.ctx;
    const bob = this.drawFloe(2.4, t, a.seed);
    const slide = Math.sin(t * 1.6 + a.seed) * 1.2;
    const flap = Math.sin(t * 12) * 0.25;
    ctx.save(); ctx.translate(slide, 0.65 + bob);
    if (age >= 0 && age < 1) ctx.rotate(Math.sin((age / 1) * Math.PI) * 0.4); // wipt even op van blijdschap
    ell(ctx, 0, 0, 1.0, 0.38, 0, '#22262c'); // rug
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0.1, -0.12, 0.8, 0.2, 0, 0, TAU); ctx.fill(); // buik
    poly(ctx, [[-0.1, 0.1], [-0.6, 0.45 + flap], [-0.3, 0.05]], '#22262c'); // vleugeltje
    poly(ctx, [[-0.95, 0], [-1.35, 0.25], [-1.35, -0.2]], '#f5a623'); // pootjes
    ell(ctx, 1.05, 0.12, 0.36, 0.32, 0, '#22262c'); // kop
    poly(ctx, [[1.35, 0.1], [1.7, 0.02], [1.35, -0.05]], '#f5a623'); // snavel
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(1.15, 0.2, 0.09, 0, TAU); ctx.fill();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(1.17, 0.2, 0.045, 0, TAU); ctx.fill();
    ctx.restore();
  };

  // zeehond op een schots met een bal op zijn neus; na het kopje vliegt de bal even omhoog
  D.drawSeal = function (a, t, age) {
    const ctx = this.ctx;
    const bob = this.drawFloe(2.2, t, a.seed);
    ctx.save(); ctx.translate(0, 0.3 + bob);
    poly(ctx, [[-1.8, 0.05], [-2.3, 0.4], [-2.2, -0.05]], '#6c7a86'); // staartvinnen
    ctx.beginPath(); ctx.moveTo(-1.9, 0.0); ctx.quadraticCurveTo(-0.4, 0.1, 0.6, 0.6); ctx.quadraticCurveTo(1.3, 1.4, 1.2, 2.0);
    ctx.lineTo(1.75, 2.0); ctx.quadraticCurveTo(1.7, 0.8, 0.8, 0.0); ctx.closePath();
    ctx.fillStyle = '#7f8d99'; ctx.fill(); ctx.stroke();
    ell(ctx, 1.45, 2.15, 0.42, 0.36, 0, '#7f8d99'); // kop
    ell(ctx, 1.85, 2.05, 0.2, 0.14, 0, '#9aa8b3'); // snuit
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(1.5, 2.3, 0.06, 0, TAU); ctx.fill();
    poly(ctx, [[0.5, 0.35], [0.9, 0.0], [0.3, 0.05]], '#6c7a86'); // voorflipper
    const up = age >= 0 && age < 1.4 ? Math.sin((age / 1.4) * Math.PI) * 4 : 0;
    const bx = 1.9, by = 2.75 + up + Math.abs(Math.sin(t * 3 + a.seed)) * 0.12;
    ell(ctx, bx, by, 0.32, 0.32, 0, '#e0482f');
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(bx, by, 0.32, 0.1, t * 2, 0, TAU); ctx.fill();
    ctx.restore();
  };

  // flamingozwerm in de lucht: roze vogeltjes met lange pootjes, zoals de vogelzwermen
  D.drawFlamingos = function (a, t) {
    if (a.helped && t - a.hitT > 1.5) return;
    const ctx = this.ctx, s = this.cam.s;
    const x = this.sx(a.x), y = this.sy(a.y);
    if (x < -60 || x > this.W + 60 || y < -60 || y > this.H + 60) return;
    const r = Math.max(6, 1.3 * s);
    const away = a.helped ? (t - a.hitT) * r * 8 : 0; // na het zetje vliegen ze weg
    ctx.lineCap = 'round';
    for (let k = 0; k < 5; k++) {
      const bx = x + (k - 2) * r * 1.9 + Math.sin(k * 7) * r * 0.4 + away, by = y + Math.abs(k - 2) * r * 0.7 - away * 0.4;
      const flap = Math.sin(t * 9 + k) * r * 0.6;
      ctx.strokeStyle = '#d7577f'; ctx.lineWidth = Math.max(1, r * 0.12);
      ctx.beginPath(); ctx.moveTo(bx - r * 0.5, by); ctx.lineTo(bx - r * 1.6, by + r * 0.15); ctx.stroke(); // pootjes
      ctx.strokeStyle = '#ff8fb5'; ctx.lineWidth = Math.max(1.5, r * 0.2);
      ctx.beginPath(); ctx.moveTo(bx + r * 0.5, by); ctx.quadraticCurveTo(bx + r * 0.9, by - r * 0.6, bx + r * 1.2, by - r * 0.2); ctx.stroke(); // nek
      ctx.fillStyle = '#ff8fb5'; ctx.beginPath(); ctx.ellipse(bx, by, r * 0.6, r * 0.28, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(bx - r * 0.3, by); ctx.quadraticCurveTo(bx, by - r * 0.5 - flap, bx + r * 0.3, by); ctx.fill(); // vleugel
      ctx.fillStyle = '#2a1d14'; ctx.beginPath(); ctx.arc(bx + r * 1.25, by - r * 0.15, Math.max(1, r * 0.1), 0, TAU); ctx.fill(); // snaveltje
    }
  };

  // ---------- spoor van een raketcombo ----------
  D.drawShapeParticle = function (p, x, y, r) {
    const ctx = this.ctx;
    const age = (p.maxLife || 1) - p.life;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((p.rot || 0) + (p.spin || 0) * age);
    ctx.fillStyle = p.color; ctx.strokeStyle = p.color;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    switch (p.shape) {
      case 'heart':
        ctx.moveTo(0, r * 0.9);
        ctx.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.6, -r * 1.2, 0, -r * 0.35);
        ctx.bezierCurveTo(r * 0.6, -r * 1.2, r * 1.5, -r * 0.1, 0, r * 0.9);
        ctx.fill(); break;
      case 'leaf':
        ctx.ellipse(0, 0, r * 1.3, r * 0.55, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = Math.max(1, r * 0.12);
        ctx.beginPath(); ctx.moveTo(-r * 1.1, 0); ctx.lineTo(r * 1.1, 0); ctx.stroke(); break;
      case 'drop':
        ctx.moveTo(0, -r * 1.4); ctx.quadraticCurveTo(r * 0.9, 0, r * 0.7, r * 0.35); ctx.arc(0, r * 0.35, r * 0.7, 0, Math.PI); ctx.quadraticCurveTo(-r * 0.9, 0, 0, -r * 1.4);
        ctx.fill(); break;
      case 'flake':
        ctx.lineWidth = Math.max(1, r * 0.28);
        for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; ctx.moveTo(Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2); ctx.lineTo(-Math.cos(a) * r * 1.2, -Math.sin(a) * r * 1.2); }
        ctx.stroke(); break;
      case 'star':
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * TAU, rr = i % 2 ? r * 0.5 : r * 1.25; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        ctx.closePath(); ctx.fill(); break;
      case 'coin':
        ctx.ellipse(0, 0, Math.max(1, r * Math.abs(Math.cos(age * 9))), r, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#a07010'; ctx.lineWidth = Math.max(1, r * 0.2); ctx.stroke(); break;
      case 'bolt':
        ctx.lineWidth = Math.max(1.5, r * 0.35);
        ctx.moveTo(-r * 0.3, -r * 1.3); ctx.lineTo(r * 0.35, -r * 0.2); ctx.lineTo(-r * 0.25, 0.1 * r); ctx.lineTo(r * 0.4, r * 1.3);
        ctx.stroke(); break;
      default:
        ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };
})();
