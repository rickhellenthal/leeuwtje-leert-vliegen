// Eén vlucht: schans, natuurkunde in de lucht, landen, oppakken en obstakels.
// Positie (x, y) is Leeuwtjes MIDDELPUNT: daar draait hij ook omheen.
(function () {
  const C = KH.config;
  const R = C.lionRadius; // middelpunt → buik
  const rand = (a, b) => a + Math.random() * (b - a);
  const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sfx = (name, arg) => KH.sfx && KH.sfx.play(name, arg); // geluidseffecten (js/sfx.js)
  // Meldingen als je voor het eerst in een vlucht zo hoog komt (hoort bij de hoogtebanden in draw.js)
  const ALTITUDE_MSGS = [[2000, KH.t('Hoger dan de vliegtuigen!')], [2600, KH.t('Je bent in de ruimte!')]];

  // Spoor per raket (look.type), passend bij hoe hij eruitziet (gear-ink.js).
  // n = deeltjes per keer, speed = [min, max] m/s naar achteren, spread = spreiding in radialen,
  // life = levensduur in s, size = [min, max], g = zwaartekracht (negatief = stijgt op),
  // ring = bubbeltje (randje), square = snippertje, grow = wordt groter terwijl hij vervaagt.
  const fire = { speed: [10, 14], spread: 0.3, life: 0.45, size: [0.25, 0.5], g: -2, colors: ['#ffb02e', '#ff5a1f'] };
  const EXHAUST = {
    fire,
    coconut: fire,
    bamboo: fire,
    turbofan: { ...fire, speed: [14, 18], spread: 0.15, colors: ['#ffb02e', '#ff5a1f', '#fff1c0'] },
    firework: { ...fire, n: 2, spread: 0.45, colors: ['#ffb02e', '#ff5a1f', '#fff3a0', '#ffffff'] },
    boiler: { ...fire, n: 2, colors: ['#ffb02e', '#ff5a1f', 'rgba(235,235,235,0.85)'] },
    bottle: { speed: [6, 10], spread: 0.45, life: 0.9, size: [0.15, 0.4], g: -3, ring: true, colors: ['rgba(230,200,255,0.9)', 'rgba(255,255,255,0.9)', 'rgba(200,240,255,0.9)'] },
    kettle: { speed: [5, 8], spread: 0.3, life: 0.9, size: [0.3, 0.5], g: -3, grow: 1.6, colors: ['rgba(255,255,255,0.85)', 'rgba(235,240,245,0.8)'] },
    comet: { speed: [8, 13], spread: 0.25, life: 0.8, size: [0.15, 0.35], g: 0, colors: ['#9fd8f0', '#e4f6ff', '#5ab0d8', '#ffffff'] },
    balloon: { speed: [6, 9], spread: 0.4, life: 0.5, size: [0.2, 0.35], g: 0, grow: 1.2, colors: ['rgba(255,255,255,0.7)'] },
    extinguisher: { n: 2, speed: [7, 11], spread: 0.35, life: 0.9, size: [0.35, 0.6], g: 2, grow: 1.4, colors: ['#ffffff', 'rgba(245,250,255,0.95)', '#e8eef2'] },
    volcano: { n: 2, speed: [9, 13], spread: 0.4, life: 0.8, size: [0.25, 0.5], g: 8, colors: ['#ff7a1a', '#e0482f', '#ffd23f', '#3a2a22'] },
    afterburner: { n: 2, speed: [16, 22], spread: 0.12, life: 0.4, size: [0.25, 0.5], g: 0, colors: ['#fff6d0', '#ffb02e', 'rgba(130,140,255,0.85)'] },
    crackers: { n: 2, speed: [6, 11], spread: 0.7, life: 0.9, size: [0.2, 0.35], g: 6, square: true, colors: ['#d7362b', '#3f9a4a', '#3a7ad9', '#8a5ac8', '#f5c03b'] },
    peas: { n: 2, speed: [8, 12], spread: 0.5, life: 0.7, size: [0.2, 0.4], g: 6, colors: ['#a5d65a', '#7cb342', '#fff2a8'] },
    popcorn: { n: 2, speed: [6, 11], spread: 0.7, life: 1, size: [0.25, 0.45], g: 9, colors: ['#fff3c4', '#fff3c4', '#f5c03b'] },
    boxer: { speed: [6, 10], spread: 0.6, life: 0.5, size: [0.2, 0.4], g: 0, colors: ['#fff2a8', '#ffffff'] },
    cannon: { n: 2, speed: [6, 12], spread: 0.35, life: 0.9, size: [0.3, 0.6], g: -1.5, grow: 1, colors: ['#6a6560', '#8e8a83', '#ffb02e', '#ff5a1f'] },
    plasma: { n: 2, speed: [12, 18], spread: 0.5, life: 0.35, size: [0.12, 0.28], g: 0, colors: ['#aef0ff', '#ffffff', '#5ac8ff'] },
    omegaHold: { speed: [16, 20], spread: 0.1, life: 0.4, size: [0.2, 0.4], g: 0, colors: ['#38f2ff', '#aefaff', '#ffffff'] },
    omegaOne: { n: 2, speed: [12, 18], spread: 0.35, life: 0.5, size: [0.2, 0.4], g: 0, colors: ['#ffd23f', '#fff6c0', '#ffffff'] },
    omegaShots: { n: 2, speed: [12, 18], spread: 0.35, life: 0.45, size: [0.2, 0.4], g: 0, colors: ['#38f2ff', '#ff3ad8', '#ffffff'] },
    // maanspullen: een bijna doorzichtige lichtroze landerstraal, de brullende vuurzuil van de Saturnus, witte stootjes van de toren
    moonEngine: { speed: [12, 16], spread: 0.18, life: 0.45, size: [0.2, 0.4], g: 0, grow: 1.2, colors: ['rgba(255,190,150,0.75)', 'rgba(255,230,210,0.7)', 'rgba(255,255,255,0.6)'] },
    saturn: { n: 2, speed: [13, 19], spread: 0.2, life: 0.6, size: [0.3, 0.55], g: -1, grow: 1.3, colors: ['#ffd23f', '#ff8a1f', '#fff1c0', 'rgba(90,85,80,0.8)'] },
    escapeTower: { n: 2, speed: [9, 14], spread: 0.55, life: 0.6, size: [0.25, 0.5], g: 0, grow: 1.5, colors: ['rgba(255,255,255,0.9)', 'rgba(230,232,236,0.9)', '#ffb02e'] },
  };

  // Schans als één grote savanneberg: het HOOGTE-deel gaat loodrecht langs de wand naar beneden,
  // dan een korte scherpe bocht, dan het LENGTE-deel als kom die aan het eind omhoog krult
  // tot een scherpe rand. H = schanshoogte, L = schanslengte (uit de meters).
  function buildRamp(H, L, angleDeg = C.rampAngle) {
    const a = (angleDeg * Math.PI) / 180;   // afzethoek van het schansje aan het eind
    const r = Math.min(C.rampKneeRadius, H * 0.45); // straal van de bocht onderaan de wand
    const run = L * C.rampRunShare;            // lengte van de kom
    // Wijst de rand omlaag (Schansmachine), dan zakt de kom naar het eind toe: het blok komt dan zoveel
    // hoger te liggen dat de rand nog minstens 3 m boven de grond zit.
    let sink = 0, sy = 0;
    for (let i = 1, n = 200; i <= n; i++) { sy += Math.sin(a * Math.pow((i - 0.5) / n, C.rampCurl)) * (run / n); sink = Math.min(sink, sy); }
    const base = Math.max(C.rampBase, 3 - sink);  // hoogte van de bovenkant van het blok
    const step = 0.5;
    const points = [];
    let length = 0;
    const add = (x, y) => {
      const p = points[points.length - 1];
      if (p) length += Math.hypot(x - p.x, y - p.y);
      points.push({ x, y, s: length });
    };
    const top = base + 5 + H;                  // vaste totale hoogte: een zachtere bocht maakt de schans niet hoger
    // 0) de vlakke bovenkant van de rots (even breed als de toren), met een ronde rand naar de wand.
    //    Leeuwtje begint rampStartFlat meter voor de rand en glijdt er rustig af.
    const topW = 16 + H * 0.12;              // breedte van de rotstoren (ook in draw.js gebruikt)
    const rc = Math.min(C.rampTopRadius, H * 0.35);
    const flat = Math.max(C.rampStartFlat, topW * 0.85 - rc);
    const nFlat = Math.max(2, Math.ceil(flat / step));
    for (let i = 0; i <= nFlat; i++) add(-rc - flat + (flat * i) / nFlat, top);
    const nEdge = 16;
    for (let i = 1; i <= nEdge; i++) {
      const th = ((Math.PI / 2) * i) / nEdge;
      add(-rc + rc * Math.sin(th), top - rc + rc * Math.cos(th));
    }
    // 1) hoogte-deel: recht naar beneden
    const wall = Math.max(0, top - rc - (base + r)); // recht stuk tussen de twee bochten
    const nDrop = Math.max(1, Math.ceil(wall / step));
    for (let i = 1; i <= nDrop; i++) add(0, top - rc - (wall * i) / nDrop);
    const dropEndIndex = points.length - 1;
    // 2) bocht van recht omlaag naar vlak (kwartcirkel, middelpunt rechts)
    const nKnee = Math.max(6, Math.ceil((r * Math.PI) / 2 / (step * 0.5)));
    for (let i = 1; i <= nKnee; i++) {
      const th = ((Math.PI / 2) * i) / nKnee;
      add(r - r * Math.cos(th), base + r - r * Math.sin(th));
    }
    const kneeIndex = points.length - 1;
    // 3) lengte-deel: een kom die eerst vlak ligt en aan het eind steeds steiler omhoog krult
    //    tot de afzethoek (zoals een rodelbaan). De hoek groeit als u^rampCurl.
    const ds = step * 0.5;
    const nRun = Math.max(8, Math.ceil(run / ds));
    let x = r, y = base;
    for (let i = 1; i <= nRun; i++) {
      const u = (i - 0.5) / nRun;
      const th = a * Math.pow(u, C.rampCurl);
      x += Math.cos(th) * (run / nRun);
      y += Math.sin(th) * (run / nRun);
      add(x, y);
    }
    // schuif alles zo dat het afzetpunt op x = 0 ligt
    const endX = points[points.length - 1].x;
    for (const p of points) p.x -= endX;
    return { points, length, height: H, lengthM: L, angle: a, startX: points[0].x, wallX: -endX, topW, startS: flat - C.rampStartFlat, top, kneeIndex, dropEndIndex, base, endY: points[points.length - 1].y };
  }

  class Flight {
    constructor(save, phase = 'ramp') {
      this.save = save;
      this.ramp = buildRamp(KH.meterValue(save, 'height'), KH.meterValue(save, 'length'), KH.rampAngleOf(save));
      this.sled = KH.gear(save, 'sled');
      this.wings = KH.gear(save, 'wings');
      // topsnelheid van de vlieger in m/s (de catalogus noemt getoonde km/u); daarboven zit je in het rood
      this.topSpeed = (this.wings.top || 100) / (3.6 * C.speedShown);
      this.rocket = KH.gear(save, 'rocket');
      this.payload = KH.gear(save, 'payload');
      // extra vakjes van de Zwarte Markt: een gelukspakje dat vanzelf werkt en een springlading die vanzelf afgaat
      this.extraCharm = KH.extraPayload(save, 'charm');
      this.extraBoom = KH.extraPayload(save, 'boom');
      // Dubbele lont (Zwarte Markt): elke springlading krijgt er één extra
      const lont = KH.hasBonus(save, 'lont') ? 1 : 0;
      this.extraBoomLeft = this.extraBoom ? (this.extraBoom.count || 0) + lont : 0;
      this.looks = KH.looks(save);
      // Zwarte-Markt-upgrades (permanent)
      const B = (id) => KH.bonusPct(save, id); // 0 / 0,05 / 0,10 / 0,15
      this.bonus = { geluk: B('geluk'), vacht: B('vacht'), stroomlijn: B('stroomlijn'), tank: B('tank'), magneet: B('magneet'), kop: B('kop'),
        honing: B('honing'), peper: B('peper'), staart: B('staart') };
      this.fuelMax = KH.meterValue(save, 'fuel') * (1 + this.bonus.tank);
      this.fuel = this.fuelMax;
      // Raketsoort: hold (vasthouden) | toggle (aan/uit) | oneshot (één keer aan, tot leeg) | shots (vier knallen)
      this.rocketKind = this.rocket.kind || 'hold';
      this.rocketOn = false;          // toggle en oneshot: brandt hij?
      this.shotsLeft = this.rocket.shots || 0;
      this.shotFuel = 0;              // knallers: brandstof van de knal die nu brandt
      // Lading: hoeveel stuks er nog over zijn (afwerpen en trucjes)
      this.payloadLeft = (this.payload.count || 0) + (this.payload.kind === 'boom' ? lont : 0);
      this.drops = [];                // vallende lading
      // Toetsen pas tellen als ze eerst losgelaten zijn (je start de vlucht ook met spatie)
      this.boostHeld = true;
      this.payloadHeld = true;
      this.phase = phase; // idle | ramp | air | done
      this.rampS = this.ramp.startS;  // een paar meter voor de rand van de bovenkant
      this.rampT = 0;
      this.placeOnRamp(this.rampS);
      this.vx = 0; this.vy = 0;
      this.onGround = false;
      this.boosting = false;
      this.crashed = false;
      this.stuck = null;              // vast in een obstakel (na een botsing die hem niet sloopte), in de grond of ingegraven (of op de maan)
      this.moonX = null;              // midden van de maan (x): wordt gekozen zodra je hoog genoeg komt (KH.moonBottom)
      this.pile = 0;                  // zandhoop die hij voor zich uit schuift (m), als hij over de grond boost
      this.mounds = [];               // achtergelaten zandhopen: { x, size }
      this.cracks = [];               // kraken in de grond van aardbevingen: { x, len (m), seed }
      this.medalToasts = [];          // net behaalde medailles, rechtsboven in beeld (opslaan gebeurt pas bij de uitslag)
      this.medalCheckT = 0;
      this.time = 0;
      this.groundTime = 0;
      this.stats = { maxX: 0, maxY: 0, maxSpeed: 0, coins: 0, stars: 0, balloons: 0, birds: 0, broken: [], blown: [], damage: {}, airTime: 0, payloadCoins: 0, payloadHits: 0, shotsUsed: 0, maxImpact: 0, backX: 0, dug: false, maxDepth: 0, seabed: false,
        // extraatjes (js/extras.js): dieren die hielpen, stunts, gluurleeuwen, het geheime grotje en de raketcombo
        animals: {}, stunts: 0, stuntCoins: 0, maxSaltos: 0, cave: false, combo: null };
      this.combo = KH.comboFor(save); // raket en vlieger die bij elkaar passen: wat extra duw en een eigen spoor
      this.brokenAt = {}; // wanneer elk obstakel gesloopt werd (voor de levensbalk)
      this.pickups = [];
      this.generatedTo = 30;
      this.particles = [];
      this.messages = []; // korte teksten in beeld
      this.shake = 0;
    }

    get speed() { return Math.hypot(this.vx, this.vy); }
    get height() { return Math.max(0, this.y - R); } // hoogte van de buik boven de grond
    // werkt dit gelukspakje-effect (gewone lading of het extra vakje)?
    // (het Omega-kristal telt als elk gelukspakje tegelijk, de maanvlag als gouden buidel + gouden veer)
    hasCharm(fx) {
      const has = (it) => !!it && (it.effect === fx || (it.kind === 'charm' && it.effect === 'omega')
        || (it.effect === 'maan' && (fx === 'coins4' || fx === 'float'))); // maanvlag: muntjes ×4 en beter zweven
      return has(this.payload) || has(this.extraCharm);
    }

    // Zet Leeuwtje op de schans op afstand s; zijn middelpunt ligt R boven de baan (loodrecht).
    placeOnRamp(s) {
      const pts = this.ramp.points;
      let i = 1;
      while (i < pts.length - 1 && pts[i].s < s) i++;
      const p = pts[i - 1], q = pts[i];
      const f = Math.min(1, (s - p.s) / Math.max(1e-6, q.s - p.s));
      const a = Math.atan2(q.y - p.y, q.x - p.x);
      this.angle = a;
      this.x = p.x + (q.x - p.x) * f - Math.sin(a) * R;
      this.y = p.y + (q.y - p.y) * f + Math.cos(a) * R;
      this.rampY = p.y + (q.y - p.y) * f;
    }

    step(dt, input) {
      this.time += dt;
      if (this.phase === 'ramp') this.stepRamp(dt);
      else if (this.phase === 'air') { this.stepAir(dt, input); this.checkMedals(dt); }
      this.stepParticles(dt);
      this.stepDrops(dt);
      this.stepLooseSled(dt);
      this.stepLooseNet(dt);
      this.shake = Math.max(0, this.shake - dt * 3);
      for (const m of this.messages) m.life -= dt;
      this.messages = this.messages.filter((m) => m.life > 0);
    }

    stepRamp(dt) {
      // Snelheid uit valhoogte (iets afgeremd door wrijving, slee helpt) plus aanloop over de lengte.
      // De slee bepaalt alleen hoe hard je de schans af gaat.
      const eff = C.rampEfficiency;
      // snelheid uit de diepste val tot nu toe: omhoog over het lengte-deel kost geen snelheid
      this.rampMinY = Math.min(this.rampMinY ?? this.ramp.top, this.rampY);
      const drop = Math.max(0, this.ramp.top - this.rampMinY);
      // bovenaan: rustig op gang komen (een zacht duwtje dat in ruim een seconde opbouwt)
      this.rampT = (this.rampT || 0) + dt;
      const nudge = C.rampStartPush * Math.min(1, this.rampT / 1.2);
      const run = Math.max(0, this.rampS - this.ramp.startS);
      // Extra schanslengte telt los op (niet onder de wortel), zodat hij ook bij een hoge schans echt helpt.
      // Je bouwt hem op terwijl je door de kom glijdt, zodat de snelheid geleidelijk oploopt.
      const kneeS = this.ramp.points[this.ramp.kneeIndex].s;
      const inKom = Math.min(1, Math.max(0, (this.rampS - kneeS) / (this.ramp.length - kneeS)));
      const extraLength = Math.max(0, this.ramp.lengthM - KH.meters.length.value(0));
      const lengthBoost = C.rampLengthBoost * extraLength * inKom;
      const v = (Math.sqrt(2 * C.gravity * drop * eff * eff + 2 * C.rampRunAccel * run) + lengthBoost + nudge) * (this.sled.boost || 1) * (1 + this.bonus.vacht);
      // Op de schans schuift Leeuwtje zichtbaar wat sneller op dan zijn echte snelheid (vlotter gevoel);
      // dat extraatje loopt af naar 0 bij de rand, zodat de overgang naar de vlucht soepel is.
      const visual = 1 + C.rampVisualBoost * (1 - this.rampS / this.ramp.length) * Math.min(1, drop / 4); // pas als hij echt valt
      this.rampS += v * dt * visual;
      if (this.rampS >= this.ramp.length) {
        this.placeOnRamp(this.ramp.length);
        // springers: de veer schiet je aan het eind van de schans omhoog (hop = extra vaart omhoog, m/s)
        const hop = this.sled.hop || 0;
        const a = this.ramp.angle;
        sfx(hop > 0 ? 'boing' : 'lanceer');
        if (hop > 0) { this.messages.push({ text: KH.t('Boing!'), life: 0.9, big: hop >= 20 }); this.spawnSparkle(this.x, this.y - R, '#ffffff', 8 + Math.round(hop / 2)); }
        this.vx = v * Math.cos(a); this.vy = v * Math.sin(a) + hop;
        this.angle = Math.atan2(this.vy, this.vx); // neus mee met je nieuwe vliegrichting
        this.phase = 'air';
        // Van de schans af: de slee vliegt weg, Leeuwtje gaat alleen verder
        if (this.looks.sled && this.looks.sled.type !== 'none') {
          this.looseSled = { look: this.looks.sled, x: this.x, y: this.y - 0.4, vx: this.vx * 0.55, vy: this.vy * 0.4 - 3, angle: a, spin: -2.5, life: 6 };
          this.looks = { ...this.looks, sled: { type: 'none' } };
        }
        return;
      }
      this.placeOnRamp(this.rampS);
      this.vx = v * Math.cos(this.angle); this.vy = v * Math.sin(this.angle);
      this.stats.maxSpeed = Math.max(this.stats.maxSpeed, v);
    }

    stepAir(dt, input) {
      // vast in een obstakel: niks beweegt meer, na een tel of twee is de vlucht voorbij
      if (this.stuck) {
        this.vx = 0; this.vy = 0; this.boosting = false;
        // op de maan: rustig omdraaien, met je voeten tegen de maan (ondersteboven)
        if (this.stuck.side === 'moon') this.angle = wrapAngle(this.angle + wrapAngle(Math.PI - this.angle) * Math.min(1, 3 * dt));
        if (this.time - this.stuck.time > (this.stuck.side === 'moon' ? 3.5 : 2.2)) this.phase = 'done';
        return;
      }
      // De maan: zodra je 2000 m hoog bent en nog stijgt, hangt hij boven het punt waar je ongeveer het hoogst komt.
      if (this.moonX == null && this.y > 2000 && this.vy > 0) this.moonX = this.x + this.vx * (this.vy / C.gravity);
      if (this.moonX != null) {
        const gap = KH.moonBottom(this.moonX, this.x) - (this.y + R);
        if (gap < 700 && !this.moonSaid) { this.moonSaid = true; this.messages.push({ text: KH.t('Daar is de maan!'), life: 2.5, big: true }); }
        // Vlak bij de maan trekt de maan je naar zich toe (in de laatste meters sterker dan de aarde):
        // wie hem bijna haalt, komt er dus altijd. Te veel vaart wordt afgeremd, maar nooit tot stilstand.
        if (gap < 250) {
          const near = 1 - gap / 250;
          this.vy += C.gravity * 1.6 * near * dt;
          const maxV = 14 + gap * 0.8;
          const v = Math.hypot(this.vx, this.vy);
          if (this.vy > 0 && v > maxV) { this.vx *= maxV / v; this.vy *= maxV / v; }
        }
      }
      if (this.moonX != null && this.y + R >= KH.moonBottom(this.moonX, this.x)) {
        this.y = KH.moonBottom(this.moonX, this.x) - R;
        this.vx = 0; this.vy = 0; this.boosting = false;
        this.stuck = { side: 'moon', time: this.time }; // (hij draait daarna rustig om, zie hierboven)
        this.stats.moon = true;
        sfx('maan');
        this.shake = Math.max(this.shake, 0.2); // zachte landing: maar een klein schokje
        this.messages.push({ text: KH.t('Geland op de maan!'), life: 3.5, big: true });
        return;
      }
      if (this.height > 0.3) this.stats.airTime += dt; // vluchtduur: alleen echt in de lucht
      const g = C.gravity;
      const avx = this.vx; // snelheid tegen de lucht in (er is geen wind)
      let speed = Math.hypot(avx, this.vy);
      const phi = Math.atan2(this.vy, avx);
      const canControl = !this.crashed;

      // Kantelen: Leeuwtje heeft massa, dus het draaien komt op gang en loopt weer uit.
      // Je hoek blijft staan waar je hem zet (als een zweefvliegtuig).
      const turn = canControl ? (input.noseUp ? 1 : input.noseDown ? -1 : 0) : 0;
      this.pitchRate = this.pitchRate || 0;
      this.pitchRate += (turn * C.rotateSpeed * (1 + this.bonus.staart) - this.pitchRate) * Math.min(1, (turn ? C.rotateAccel : C.rotateDamp) * dt);
      this.angle += this.pitchRate * dt;
      if (!turn && speed > 1) this.angle += wrapAngle(phi - this.angle) * C.weathervane * dt;
      // Bij vaart duwt de luchtstroom je neus terug als je loslaat: verder dan de overtrekhoek van je
      // vliegrichting af blijft hij niet staan. Houd je de pijltjes vast, dan draai je gewoon door (ook over de kop).
      if (!turn && this.phase === 'air' && !this.onGround && speed > 12 && this.wings.look.type !== 'none') {
        const off = wrapAngle(this.angle - phi), lim = C.stallAngle * 0.95;
        if (Math.abs(off) > lim) {
          const grip = Math.min(1, (speed - 12) / 30);
          this.angle -= Math.sign(off) * (Math.abs(off) - lim) * Math.min(1, 4 * grip * dt);
        }
      }
      if (this.onGround && !this.boosting) { this.pitchRate = 0; this.angle += wrapAngle(0 - this.angle) * 6 * dt; }
      this.angle = wrapAngle(this.angle);

      let ax = 0, ay = -g;
      // gelukspakjes die de hele vlucht werken
      if (this.hasCharm('float')) ay *= 0.9;                               // gouden veer: valt minder hard
      // turbosnoepje: een paar tellen een flinke duw vooruit
      if (this.turboT > 0) {
        this.turboT -= dt;
        ax += Math.cos(this.angle) * 35;
        ay += Math.sin(this.angle) * 35;
        if (Math.random() < 0.6) this.spawnSparkle(this.x - Math.cos(this.angle) * 2, this.y - Math.sin(this.angle) * 2, Math.random() < 0.5 ? '#ff6fb5' : '#7fd0e8', 1);
      }

      // Lift loodrecht op de bewegingsrichting: neus iets omhoog = zweven,
      // te ver omhoog = overtrekken (lift valt weg).
      const aoa = wrapAngle(this.angle - phi);
      this.aoa = aoa;
      if (speed > 0.5 && !this.inWater) { // onder water geen lift of luchtweerstand (zie stepWater)
        const abs = Math.abs(aoa);
        let cl;
        if (abs < C.stallAngle) cl = Math.sin(2 * aoa);
        else cl = Math.sign(aoa) * Math.sin(2 * C.stallAngle) * Math.max(0, 1 - (abs - C.stallAngle) / 0.7);
        const wl = this.wings.lift * (this.wings.look.type === 'none' ? 1 : C.liftScale * (1 + this.bonus.honing)); // vliegers dragen echt (honing: nog beter)
        // dunne lucht: hoog in de lucht draagt je vlieger steeds minder, dus langzaam zak je vanzelf weer.
        // Eerst de dunne lucht, dan pas de grens: wie hard gaat heeft ook hoog genoeg lift om een duik op te vangen.
        const thin = 1 / (1 + (this.height / C.thinAirHeight) ** 2);
        const rawLift = wl * speed * speed * cl * thin;
        // begrensd: een vlieger buigt je baan, maar rukt je niet ineens de lucht in
        const lift = Math.sign(rawLift) * Math.min(Math.abs(rawLift), C.maxLoad * g * thin ** C.thinLoadPow);
        ax += (-this.vy / speed) * lift;
        ay += (avx / speed) * lift;

        // Luchtweerstand tegen de bewegingsrichting in.
        // Gewone weerstand: licht onder de topsnelheid van je vlieger, in het rood groeit hij hard.
        const over = speed / this.topSpeed;
        // duiken: hoe steiler omlaag, hoe minder weerstand (recht omlaag kom je flink boven je topsnelheid)
        const dive = Math.max(0, -this.vy / speed) ** 2;
        const cruise = C.cruiseDrag * (1 - C.diveCruiseCut * dive);
        // een brandende eenmaler duwt je ver het rood in (stepRocket komt hierna: boosting is van de vorige stap, dat is prima)
      const oneshot = this.boosting && this.rocketKind === 'oneshot' ? 1 - C.oneshotOverCut : 1;
      const parasite = (C.body.drag + this.wings.drag) * (over <= 1 ? cruise : cruise + C.overDrag * (1 - C.diveOverCut * dive) * oneshot * (over * over - 1));
        // Weerstand van de schuine vlieger hoort bij de lift die hij echt geeft (ook als die begrensd is).
        const liftShare = rawLift ? lift / rawLift : 1;
        const sinA = Math.sin(aoa);
        const induced = C.inducedDrag * sinA * sinA * (0.3 + wl * 25) * liftShare * liftShare;
        const stall = abs > C.stallAngle ? C.stallDrag * (abs - C.stallAngle) : 0; // overtrokken = flink afremmen
        // schuin of dwars in de wind (oversturen) remt hard, maar begrensd: je remt flink af, je staat niet ineens stil
        const keep = 1 - this.bonus.stroomlijn;
        const drag = parasite * keep * speed * speed + Math.min((induced + stall) * keep * speed * speed, C.stallMaxBrake);
        ax -= (avx / speed) * drag;
        ay -= (this.vy / speed) * drag;
      }

      // Raket
      this.stepRocket(dt, input, canControl);
      if (this.boosting) {
        const th = this.rocket.thrust * (1 + this.bonus.peper) * (this.combo ? 1 + KH.comboBoost : 1);
        ax += Math.cos(this.angle) * th;
        ay += Math.sin(this.angle) * th;
        if (Math.random() < (this.rocketKind === 'shots' ? 1 : 0.7)) this.spawnFlame();
        if (this.combo) this.comboBoosting();
      }
      // Lading gebruiken (Shift of E)
      const payPress = input.payload && !this.payloadHeld;
      this.payloadHeld = input.payload;
      if (payPress && canControl) this.usePayload();

      const prevX = this.x, prevY = this.y;
      this.vx += ax * dt;
      this.vy += ay * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      // Zee: je kunt erin duiken. Hoe harder je erin gaat, hoe dieper je komt.
      this.onGround = false;
      const wasInWater = this.inWater;
      this.inWater = !!KH.zoneAt(this.x).sea && this.y < R;
      if (this.inWater) {
        this.stepWater(dt, wasInWater);
      } else if (this.y <= R) {
      // Grond (buik raakt de grond als het middelpunt op hoogte R zit)
        this.y = R;
        if (this.vy < -4) {
          // klap op de grond: het scherm trilt, harder bij een hardere landing
          const impact = -this.vy;
          this.shake = Math.max(this.shake, Math.min(1, 0.25 + impact / 35));
          this.vy = -this.vy * C.body.bounce;
          this.vx *= C.body.landKeep;
          this.spawnDust(8);
          sfx('stuiter', Math.min(1, impact / 30));
          this.quake(impact);
          if (this.stuck) return;
        } else {
          this.vy = Math.max(0, this.vy);
          this.onGround = true;
          // over de grond schuiven: je duwt een zandhoop voor je uit. Hoe harder je gaat, hoe sneller hij groeit,
          // en hoe groter hij is, hoe harder hij remt. Is hij zo groot als het maar kan, dan heb je jezelf ingegraven.
          if (Math.abs(this.vx) > 0.5) {
            this.pile = Math.min(C.pileMax, this.pile + Math.abs(this.vx) * dt * C.pileGrow);
            this.pileDir = Math.sign(this.vx);
            if (Math.random() < Math.min(1, Math.abs(this.vx) / 15)) this.spawnSand(this.x + this.pileDir * (R + this.pile * 0.5), this.pile, this.vx);
            if (this.pile >= C.pileMax) {
              this.y = R * 0.35;
              this.vx = 0; this.vy = 0; this.pitchRate = 0;
              this.stuck = { side: 'dig', time: this.time };
              this.crashed = true;
              this.stats.dug = true;
              this.spawnDust(30);
              this.messages.push({ text: KH.t('Ingegraven!'), life: 3, big: true });
              sfx('ingegraven');
              return;
            }
          }
          if (this.pile > 0) this.vx -= Math.sign(this.vx) * Math.min(Math.abs(this.vx), this.pile * C.pileDrag * dt);
          const decel = C.body.friction * g * dt;
          if (Math.abs(this.vx) <= decel) this.vx = 0;
          else this.vx -= Math.sign(this.vx) * decel;
          if (Math.abs(this.vx) > 3 && Math.random() < 0.3) this.spawnDust(1);
        }
      }

      if (this.pile > 0 && this.height > 0.6) {
        this.mounds.push({ x: this.x + (this.pileDir || 1) * R * 0.9, size: this.pile, dir: this.pileDir || 1 });
        this.pile = 0;
      }

      // parachute: valsnelheid begrenzen zolang hij open is
      if (this.chuteT > 0) {
        this.chuteT -= dt;
        if (this.vy < -2.5) this.vy += (-2.5 - this.vy) * Math.min(1, 8 * dt);
        this.vx *= 1 - 0.15 * dt;
      }

      this.checkObstacles(prevX, prevY);
      this.stepGiantGeyser();
      this.generatePickups();
      this.collectPickups();
      this.trackStats();

      // Klaar als Leeuwtje stil ligt
      speed = this.speed;
      if ((this.onGround || (this.inWater && this.y > -R)) && speed < C.stopSpeed && !this.boosting) {
        this.groundTime += dt;
        if (this.groundTime > 0.6) this.phase = 'done';
      } else {
        this.groundTime = 0;
      }
      // Op de grond boosten zonder dat je vooruitkomt (neus de grond in, of de raket duwt bijna niets):
      // na anderhalve tel is de vlucht ook klaar, je hoeft dan niet je hele tank leeg te branden.
      if (this.onGround && this.boosting && speed < 1.2) {
        this.boostStuckTime = (this.boostStuckTime || 0) + dt;
        if (this.boostStuckTime > 1.5) { this.boosting = false; this.phase = 'done'; }
      } else {
        this.boostStuckTime = 0;
      }
    }

    // Raket bedienen met spatie, per soort anders. Zet this.boosting en verbruikt brandstof.
    stepRocket(dt, input, canControl) {
      const rk = this.rocket;
      const press = input.boost && !this.boostHeld;
      this.boostHeld = input.boost;
      this.boosting = false;
      if (!(rk.thrust > 0) || !canControl) {
        this.rocketOn = false; this.boostSound = false;
        if (!(rk.thrust > 0) && canControl) this.stepPuff(dt, press);
        return;
      }
      switch (this.rocketKind) {
        case 'toggle':
          if (press && this.fuel > 0) {
            this.rocketOn = !this.rocketOn;
            this.messages.push({ text: this.rocketOn ? KH.t('Aan!') : KH.t('Uit'), life: 0.7 });
          }
          this.boosting = this.rocketOn && this.fuel > 0;
          break;
        case 'oneshot':
          if (press && !this.rocketOn && this.fuel > 0) {
            this.rocketOn = true;
            this.messages.push({ text: KH.t('Daar gaat-ie!'), life: 1 });
          }
          this.boosting = this.rocketOn && this.fuel > 0;
          break;
        case 'shots': {
          const per = this.fuelMax / rk.shots;
          if (press && this.shotFuel <= 0 && this.shotsLeft > 0) {
            this.shotsLeft--;
            this.stats.shotsUsed++;
            this.shotFuel = per;
            this.shake = Math.max(this.shake, 0.45);
            this.messages.push({ text: KH.t('PANG!'), life: 0.6, big: true });
            sfx('pang');
          }
          this.boosting = this.shotFuel > 0;
          if (this.boosting) this.shotFuel = Math.max(0, this.shotFuel - dt * rk.burn);
          this.fuel = this.shotsLeft * per + this.shotFuel;
          return;
        }
        default:
          this.boosting = input.boost && this.fuel > 0;
      }
      if (this.boosting && !this.boostSound) sfx('raketAan'); // raket gaat aan: fwoesj
      this.boostSound = this.boosting;
      if (this.boosting) this.fuel = Math.max(0, this.fuel - dt * rk.burn);
      if (this.fuel <= 0) this.rocketOn = false;
    }

    // ---- lading ----
    usePayload() {
      const p = this.payload;
      if (this.payloadLeft <= 0) return;
      if (p.kind === 'drop') {
        this.payloadLeft--;
        sfx('los');
        this.drops.push({ x: this.x - 0.6, y: this.y - 0.9, vx: this.vx * 0.9, vy: Math.min(this.vy, 0) - 1, fromH: this.height, spin: rand(-6, 6), angle: 0 });
        // laatste eruit: het lege netje laat ook los en dwarrelt naar beneden
        if (this.payloadLeft === 0) this.looseNet = { x: this.x, y: this.y - 0.9, vx: this.vx * 0.85, vy: Math.min(this.vy, 0) - 0.5, angle: this.angle, spin: rand(-4, 4), life: 6 };
      } else if (p.kind === 'trick') {
        this.payloadLeft--;
        if (p.effect === 'jump') {
          this.vy = Math.max(this.vy, 0) + (p.jump || 22);
          this.onGround = false;
          this.y = Math.max(this.y, R + 0.05);
          this.spawnDust(10);
          this.messages.push({ text: KH.t('Boing!'), life: 1.2, big: true });
          sfx('boing');
        } else if (p.effect === 'gust') {
          const sp = this.speed || 1;
          const dirX = this.speed > 1 ? this.vx / sp : 1, dirY = this.speed > 1 ? this.vy / sp : 0;
          this.vx += dirX * 22; this.vy += dirY * 22 + 4;
          for (let i = 0; i < 18; i++) this.particles.push({ x: this.x - 3 + rand(-1, 1), y: this.y + rand(-2, 2), vx: this.vx + rand(4, 14), vy: rand(-2, 2), life: rand(0.3, 0.7), maxLife: 0.7, size: rand(0.15, 0.3), color: '#ffffff', g: 0 });
          this.messages.push({ text: KH.t('Wiiiieeesj!'), life: 1.2, big: true });
          sfx('windstoot');
        } else if (p.effect === 'chute') {
          this.chuteT = 4; // een paar tellen langzaam vallen
          this.messages.push({ text: KH.t('Parachute open!'), life: 1.2, big: true });
          sfx('parachute');
        } else if (p.effect === 'turbo') {
          this.turboT = 2.5; // een paar tellen extra duw
          this.messages.push({ text: KH.t('Turbo!'), life: 1.2, big: true });
          sfx('turbo');
        }
      }
    }

    // Vallende lading: raakt de grond (munten, meer bij hogere val) of een obstakel (schade)
    stepDrops(dt) {
      if (!this.drops.length) return;
      const p = this.payload;
      for (const d of this.drops) {
        d.vy -= C.gravity * dt;
        d.vx *= 1 - 0.05 * dt;
        const prevX = d.x;
        d.x += d.vx * dt; d.y += d.vy * dt;
        d.angle += d.spin * dt;
        for (const ob of KH.obstacles) {
          if (d.done || this.isBroken(ob)) continue;
          const front = ob.x - ob.width / 2, back = ob.x + ob.width / 2;
          if (d.y < KH.obstacleTop(ob, clamp(d.x, front, back)) && ((prevX < front && d.x >= front) || (d.x >= front && d.x <= back))) {
            d.done = true;
            this.stats.payloadHits++;
            const dmg = Math.round(p.dmg * (1 + this.bonus.kop));
            const left = this.obstacleHp(ob);
            this.lastHit = { id: ob.id, time: this.time, first: !this.stats.damage[ob.id] };
            this.stats.damage[ob.id] = (this.stats.damage[ob.id] || 0) + Math.min(dmg, left);
            this.shake = Math.max(this.shake, 0.6);
            this.spawnSplat(d, 16);
            if (dmg >= left) {
              this.stats.broken.push(ob.id);
              this.brokenAt[ob.id] = this.time;
              this.spawnDebris(ob);
              this.messages.push({ text: KH.t('Voltreffer! {naam} gesloopt! +{n}', { naam: ob.name, n: ob.bonus }), life: 3, big: true });
              sfx('gesloopt');
            } else {
              this.messages.push({ text: KH.t('Voltreffer! −{n}', { n: dmg }), life: 1.6, big: true });
              sfx('botsing');
            }
          }
        }
        if (!d.done && d.y <= 0.3) {
          d.done = true;
          const DP = C.dropPay, hh = Math.max(0, d.fromH);
          const coins = Math.floor((hh <= DP.full ? hh : DP.full * (hh / DP.full) ** DP.exp) * p.pay);
          this.stats.payloadCoins += coins;
          this.spawnSplat(d, 10);
          sfx('plof');
          if (coins > 0) this.messages.push({ text: KH.t('Plof! +{n}', { n: coins }), life: 1.2 });
        }
      }
      this.drops = this.drops.filter((d) => !d.done);
    }

    // Klap op het land: hoe harder recht naar beneden, hoe zwaarder de aardbeving.
    // In de zee: opwaartse kracht (je drijft weer naar boven) en flinke waterweerstand, die je afremt.
    // De weerstand groeit gewoon mee met je snelheid, dus hoe harder je erin knalt, hoe dieper je komt.
    stepWater(dt, wasInWater) {
      const W = C.sea, g = C.gravity;
      if (!wasInWater) {
        const hit = -this.vy;
        this.spawnSparkle(this.x, 0.4, '#d8f1fb', 10 + Math.min(30, Math.round(hit)));
        if (hit > 4) {
          sfx('plons');
          this.shake = Math.max(this.shake, Math.min(0.8, hit / 60));
          if (!this.splashed) { this.splashed = true; this.messages.push({ text: KH.t('Plons!'), life: 1.2, big: true }); }
        }
      }
      const sub = Math.min(1, Math.max(0, (R - this.y) / (2 * R))); // hoe ver hij onder water zit (0 = buik raakt het water)
      this.vy += g * W.buoyancy * sub * dt;
      const surf = this.y > -2 * R ? 0.8 : 0; // aan de oppervlakte: golfjes dempen het dobberen
      const keep = Math.max(0, 1 - W.drag * Math.max(sub, surf) * dt);
      this.vx *= keep; this.vy *= keep;
      // drijvend aan de oppervlakte: rustig rechtop komen
      if (this.speed < 3 && this.y > -R && !this.boosting) { this.pitchRate = 0; this.angle += wrapAngle(0 - this.angle) * 2 * dt; }
      // zeebodem
      if (this.y < -W.depth + R) {
        this.y = -W.depth + R;
        if (this.vy < 0) { this.vy = -this.vy * 0.2; this.vx *= 0.8; this.spawnSparkle(this.x, this.y - R, '#e8d6a0', 12); }
        if (!this.stats.seabed) { this.stats.seabed = true; sfx('zeebodem'); this.messages.push({ text: KH.t('De zeebodem!'), life: 2, big: true }); }
      }
      // diepte bijhouden en bij het keerpunt laten zien hoe diep je kwam
      const depth = -this.y;
      if (depth > this.stats.maxDepth) this.stats.maxDepth = depth;
      if (this.diveDown && this.vy >= 0 && depth > 3) this.messages.push({ text: KH.t('{n} m diep!', { n: Math.round(depth) }), life: 2, big: true });
      this.diveDown = this.vy < 0;
      if (sub > 0.6 && Math.random() < 0.25 + Math.min(0.6, this.speed / 30)) this.spawnBubble();
    }
    spawnBubble() {
      this.particles.push({ x: this.x + rand(-0.6, 0.6), y: this.y + rand(-0.3, 0.6), vx: rand(-0.5, 0.5), vy: rand(1, 2.5), life: rand(0.8, 1.6), maxLife: 1.6, size: rand(0.12, 0.3), color: 'rgba(225,245,255,0.8)', g: -2 });
    }

    quake(impact) {
      this.stats.maxImpact = Math.max(this.stats.maxImpact, impact);
      const kmh = KH.kmh(impact);
      let q = -1;
      KH.quakes.forEach((t, i) => { if (kmh >= t.kmh) q = i; });
      if (q < 0) return;
      this.shake = 1;
      sfx('beving', q);
      this.spawnDust(12 + q * 14);
      // een krak in de grond, groter naarmate je harder neerkwam
      this.cracks.push({ x: this.x, len: 1.5 + (kmh - KH.quakes[0].kmh) * 0.1, seed: Math.random() * 1000 });
      // echt hard: Leeuwtje boort zich de grond in en zit vast
      if (kmh >= KH.groundStuckKmh) {
        this.y = R * 0.6;
        this.vx = 0; this.vy = 0; this.pitchRate = 0;
        this.stuck = { side: 'ground', time: this.time };
        this.crashed = true;
        this.messages.push({ text: KH.t('Vastgeplant in de grond!'), life: 3, big: true });
        sfx('vast');
        return;
      }
      this.messages.push({ text: KH.quakes[q].text, life: 1.6 + q * 0.4, big: true });
    }

    trackStats() {
      const s = this.stats;
      // nieuwe omgeving bereikt? even melden
      const z = KH.zoneAt(this.x);
      if (z !== this.zone) {
        if (this.zone) { this.messages.push({ text: `${z.name}!`, life: 2.5, big: true }); sfx('plek'); }
        this.zone = z;
      }
      s.maxX = Math.max(s.maxX, this.x);
      // achteruit vliegen: hoe ver je achter de rand van de schans (x = 0) komt
      if (-this.x > s.backX) {
        if (s.backX < 15 && -this.x >= 15) this.messages.push({ text: KH.t('Achteruit?!'), life: 1.4, big: true });
        s.backX = -this.x;
      }
      // hoogterecords onderweg even melden (één keer per vlucht)
      for (const [h, text] of ALTITUDE_MSGS) {
        if (s.maxY < h && this.height >= h) { this.messages.push({ text, life: 2.5, big: true }); sfx('plek'); }
      }
      s.maxY = Math.max(s.maxY, this.height);
      s.maxSpeed = Math.max(s.maxSpeed, this.speed);
      this.stepExtras(C.physicsStep); // gluurleeuwen, grotje, dieren en stunts (js/extras.js)
    }

    // Medailles die je tijdens de vlucht haalt meteen laten zien (dezelfde check als bij de uitslag)
    checkMedals(dt) {
      this.medalCheckT -= dt;
      if (this.medalCheckT > 0) return;
      this.medalCheckT = 0.25;
      let res;
      for (const m of KH.medals) {
        if (this.save.medals[m.id] || this.medalToasts.some((t) => t.medal === m)) continue;
        res = res || this.results();
        if (m.check({ res, stats: this.stats, save: this.save })) { this.medalToasts.push({ medal: m, time: this.time }); sfx('medaille'); }
      }
    }

    // ---- obstakels ----
    obstacleHp(ob) {
      return Math.max(0, ob.hp - (this.save.damage[ob.id] || 0) - (this.stats.damage[ob.id] || 0));
    }
    isBroken(ob) { return this.stats.broken.includes(ob.id); }

    // De Reuzengeiser (id 'trol'): vlieg je door zijn straal terwijl hij spuit, dan schiet hij je omhoog. Eén keer per
    // vlucht. Gesloopt spuit hij gewoon door, maar dan uit een lage puinhoop (zie drawGiantGeyser in draw.js).
    stepGiantGeyser() {
      if (this.geyserDone || this.crashed) return;
      const ob = KH.obstacles.find((o) => o.id === 'trol'), G = KH.giantGeyser;
      if (Math.abs(this.x - ob.x) > ob.width * G.width / 2 + R) return;
      const jet = KH.geyserJet(this.time);
      if (jet < 0.2) return;
      const base = ob.height * (this.isBroken(ob) ? 0.12 : 0.93);
      if (this.y - R > base + G.height * jet || this.y + R < base) return;
      this.geyserDone = true;
      this.vy = Math.max(this.vy, 0) + G.push * jet;
      this.messages.push({ text: KH.t('Reuzengeiser! Wiiii!'), life: 2.5, big: true });
      sfx('spuit');
      this.spawnSparkle(this.x, this.y - R, '#bfe8fb', 30);
    }

    // Botsen kan van drie kanten: links (vooruit erin), rechts (achteruit erin) en van boven (erop duiken).
    checkObstacles(prevX, prevY) {
      const h = this.height, prevH = Math.max(0, prevY - R);
      for (const ob of KH.obstacles) {
        if (this.isBroken(ob)) continue;
        const front = ob.x - ob.width / 2, back = ob.x + ob.width / 2;
        const top = (x) => KH.obstacleTop(ob, clamp(x, front, back)); // de bovenrand: plat, of volgens ob.top
        let side = null, wallX = null;
        if (prevX < front && this.x >= front && h < top(front)) side = 'left';
        else if (prevX > back && this.x <= back && h < top(back)) side = 'right';
        else if (this.x >= front && this.x <= back && h < top(this.x) && prevH >= top(prevX)) {
          // van boven erin, of (bij een bovenrand met torens) van opzij tegen een muur die hoger opsteekt
          side = top(this.x) - h > Math.abs(this.y - prevY) + 1.5 ? (this.x >= prevX ? 'left' : 'right') : 'top';
          if (side !== 'top') wallX = prevX;
        }
        if (side) {
          // raakpunt (wereld): waar Leeuwtje het obstakel raakt
          const hitX = wallX != null ? wallX : side === 'left' ? front : side === 'right' ? back : this.x;
          const hitY = side === 'top' ? top(this.x) : this.y;
          let dmg = Math.round(KH.impactDamage(this.speed) * (1 + this.bonus.kop));
          // springlading: er gaat er één af en dat geeft een flinke extra klap (eerst de gewone lading, daarna die
          // uit de Knalriem). Is het obstakel dan nog niet stuk (je zou blijven hangen), dan gaan de andere er ook
          // af, één voor één, tot het stuk is of je ladingen op zijn.
          const left = this.obstacleHp(ob);
          let boom = null, booms = 0;
          do {
            const b = this.payload.kind === 'boom' && this.payloadLeft > 0 ? this.payload : this.extraBoomLeft > 0 ? this.extraBoom : null;
            if (!b) break;
            if (b === this.payload) this.payloadLeft--; else this.extraBoomLeft--;
            dmg += Math.round(b.blast * (1 + this.bonus.kop));
            boom = b; booms++;
          } while (dmg < left);
          if (boom) {
            for (let i = 0; i < Math.min(booms, 4); i++) this.spawnBlast(hitX + rand(-1.5, 1.5) * i, hitY + rand(-1, 1.5) * i);
            this.messages.push({ text: booms > 1 ? KH.t('KABOEM ×{n}!', { n: booms }) : KH.t('KABOEM!'), life: 1.4, big: true });
            sfx('kaboem');
          }
          this.lastHit = { id: ob.id, time: this.time, first: !this.stats.damage[ob.id] };
          this.stats.damage[ob.id] = (this.stats.damage[ob.id] || 0) + Math.min(dmg, left);
          this.shake = 1;
          if (dmg >= left) {
            this.stats.broken.push(ob.id);
            this.brokenAt[ob.id] = this.time;
            this.vx *= 0.7; this.vy *= 0.7;
            this.spawnDebris(ob);
            if (boom) this.stats.blown.push(ob.id);
            this.messages.push({ text: boom ? KH.t('Springlading! {naam} opgeblazen! +{n}', { naam: ob.name, n: ob.bonus }) : KH.t('{naam} gesloopt! +{n}', { naam: ob.name, n: ob.bonus }), life: 3, big: true });
            sfx('gesloopt');
          } else {
            // niet stuk: Leeuwtje knalt erin en blijft er met zijn kop in vastzitten
            if (side === 'top') this.y = hitY + R; else this.x = hitX;
            this.vx = 0; this.vy = 0; this.pitchRate = 0;
            this.stuck = { id: ob.id, time: this.time, side };
            // bovenrand volgens de tekening: we weten al waar de zichtbare rand zit (anders zoekt draw.js hem op)
            if (ob.top && side === 'top') this.stuck.dx = ob.height - hitY;
            else if (wallX != null) this.stuck.dx = side === 'left' ? wallX - front : back - wallX;
            this.crashed = true;
            this.messages.push({ text: KH.t('Boem! {de} {naam} heeft schade', { de: KH.lidwoord(ob), naam: ob.name }), life: 4, big: true });
            sfx('botsing');
            this.spawnDebris(ob, 12);
            this.spawnDust(20, hitX);
          }
        }
      }
    }

    // ---- muntjes, ballonnen en vogels: per stuk van 60 m vóór Leeuwtje ----
    generatePickups() {
      const ahead = this.x + 500 + this.speed * 4;
      while (this.generatedTo < ahead) {
        const x0 = this.generatedTo;
        const chunk = 60;
        const maxH = Math.min(450, 14 + x0 * 0.12);
        const lucky = this.hasCharm('luck'); // klavertje vier: meer en grotere rijtjes munten
        if (Math.random() < (lucky ? 0.95 : 0.65)) {
          const h = rand(3, maxH);
          const n = 5 + Math.floor(Math.random() * 4) + (lucky ? 3 : 0);
          const cx = x0 + rand(10, 40);
          for (let i = 0; i < n; i++) {
            const t = i / (n - 1) - 0.5;
            this.pickups.push({ type: 'coin', x: cx + t * 22, y: h + (0.25 - t * t) * 12, taken: false });
          }
        }
        if (Math.random() < (this.hasCharm('balloons') ? 0.32 : 0.18)) this.pickups.push({ type: 'balloon', x: x0 + rand(0, chunk), y: rand(4, maxH), taken: false, hue: Math.floor(rand(0, 360)) });
        if (x0 > 80 && Math.random() < (this.hasCharm('birds') ? 0.34 : 0.12)) this.pickups.push({ type: 'birds', x: x0 + rand(0, chunk), y: rand(6, maxH), taken: false });
        this.generatedTo += chunk;
      }
      this.generateStars();
      this.generateAnimals(); // dieren onderweg (js/extras.js)
      if (this.pickups.length > 400) this.pickups = this.pickups.filter((p) => p.x > this.x - 200);
    }

    // ---- sterren: hoog in de lucht (C.stars.minH … maxH) ----
    // Per stuk afgelegde weg een groepje (hoe verder je kunt kijken, hoe verder uit elkaar: zo staan er ongeveer evenveel
    // in beeld, hard of zacht). Ze komen altijd net buiten beeld in je vliegrichting, op je pad (met wat zwaartekracht),
    // boven of onder je pad: je moet sturen om ze te vangen. Zie je ze nooit uit het niets verschijnen.
    generateStars() {
      const S = C.stars;
      const last = this.starLast;
      this.starLast = { x: this.x, y: this.y };
      if (this.phase !== 'air' || this.crashed || this.inWater || !last) return;
      const h = this.height;
      if (h < S.minH - 150 || h > S.maxH + 50) return;
      const v = this.view || { x0: this.x - 60, x1: this.x + 60, y0: this.y - 40, y1: this.y + 40 }; // (zonder tekenaar)
      const vw = v.x1 - v.x0, vh = v.y1 - v.y0;
      this.starPath = (this.starPath || 0) + Math.hypot(this.x - last.x, this.y - last.y);
      if (this.starGap == null) this.starGap = Math.max(S.minGap, vw * rand(S.gap[0], S.gap[1])) * 0.5; // de eerste wat eerder
      const sp = this.speed;
      if (this.starPath < this.starGap || sp < 0.5) return; // (stilstaan: dan is er geen vliegrichting om ze in te leggen)
      this.starPath = 0;
      this.starGap = Math.max(S.minGap, vw * rand(S.gap[0], S.gap[1]));
      const dx = this.vx / sp, dy = this.vy / sp;
      // hoe ver langs je vliegrichting tot de rand van het beeld (+ een marge)
      let tEdge = Infinity;
      if (dx > 0.01) tEdge = Math.min(tEdge, (v.x1 - this.x) / dx); else if (dx < -0.01) tEdge = Math.min(tEdge, (v.x0 - this.x) / dx);
      if (dy > 0.01) tEdge = Math.min(tEdge, (v.y1 - this.y) / dy); else if (dy < -0.01) tEdge = Math.min(tEdge, (v.y0 - this.y) / dy);
      if (!Number.isFinite(tEdge)) return;
      const n = S.group[0] + Math.floor(Math.random() * (S.group[1] - S.group[0] + 1));
      const step = 5 + sp * 0.08; // afstand tussen de sterren van één groepje, op een rijtje in je vliegrichting
      // boven of onder je pad (dwars op de vliegrichting), nooit er recht op: rechtdoor vliegen is niet genoeg, je moet sturen
      const side = (Math.random() < 0.5 ? -1 : 1) * rand(S.spread[0], S.spread[1]) * vh;
      const inView = (x, y) => x > v.x0 - 4 && x < v.x1 + 4 && y > v.y0 - 4 && y < v.y1 + 4;
      const place = (D) => {
        const T = D / Math.max(sp, S.sagSpeed), sag = 0.25 * C.gravity * T * T; // je pad zakt een beetje door (bij heel langzaam vliegen niet eindeloos)
        const cx = this.x + dx * D - dy * side, cy = this.y + dy * D + dx * side - sag;
        return Array.from({ length: n }, (_, i) => {
          const t = i - (n - 1) / 2;
          return [cx + dx * t * step, cy + dy * t * step + Math.sin(i * 1.7) * 1.5];
        });
      };
      // net buiten beeld; staat er toch een in beeld (door het doorzakken of opzij), dan nog wat verder weg
      let D = Math.max(0, tEdge) + step * (n / 2) + 8, pts = place(D);
      for (let k = 0; k < 8 && pts.some(([x, y]) => inView(x, y)); k++) pts = place((D += vw * 0.15));
      if (pts.some(([x, y]) => inView(x, y))) return;
      if (pts.some(([, y]) => y - R < S.minH || y > S.maxH)) return; // alleen in de sterrenstrook
      const big = Math.random() < S.big;
      pts.forEach(([x, y], i) => this.pickups.push({ type: 'star', x, y, taken: false, big: big && i === Math.floor(n / 2), spin: rand(0, 6) }));
    }

    // Vangbereik = Leeuwtjes deel (groeit mee als hij groter getekend wordt dan echt, zie lionMag in draw.js)
    // + hoe groot het muntje/de ballon/de zwerm op het scherm staat (die hebben uitgezoomd een minimale maat in pixels).
    collectPickups() {
      const mag = Math.max(1, this.lionMag || 1), s = this.viewS || C.basePxPerMeter;
      const reach = { star: [2.2, Math.max(9 / s, 1.6)], coin: [1.5, Math.max(4 / s, 1.1)], balloon: [2.0, Math.max(7 / s, 1.8)], birds: [2.6, Math.max(5 / s, 1.2)] };
      for (const p of this.pickups) {
        if (p.taken) continue;
        const [lion, own] = reach[p.type];
        const r = (lion * mag + own) * (1 + this.bonus.magneet);
        if (Math.abs(p.x - this.x) > r + 1 || Math.abs(p.y - this.y) > r + 1) continue;
        if (Math.hypot(p.x - this.x, p.y - this.y) > r) continue;
        p.taken = true;
        if (p.type === 'star') {
          const v = p.big ? C.stars.bigValue : 1;
          this.stats.stars += v;
          sfx('ster', p.big);
          this.spawnSparkle(p.x, p.y, '#fff3a8', p.big ? 16 : 8);
          if (p.big) this.messages.push({ text: KH.t('Grote ster! +{n}', { n: v }), life: 1.2 });
        } else if (p.type === 'coin') {
          this.stats.coins++;
          sfx('munt');
          this.spawnSparkle(p.x, p.y, '#ffd23f', 6);
        } else if (p.type === 'balloon') {
          this.stats.balloons++;
          sfx('ballon');
          this.vy = Math.max(this.vy, 0) + (this.hasCharm('balloons') ? 26 : 16);
          this.spawnSparkle(p.x, p.y, `hsl(${p.hue},80%,60%)`, 12);
          this.messages.push({ text: KH.t('Plop! Omhoog!'), life: 1.2 });
        } else if (p.type === 'birds') {
          this.stats.birds++;
          sfx('vogels');
          const sp = this.speed || 1;
          this.vx += (this.vx / sp) * 12;
          this.vy += (this.vy / sp) * 12 + 3;
          this.spawnSparkle(p.x, p.y, '#ffffff', 10);
          this.messages.push({ text: KH.t('Vogelzetje!'), life: 1.2 });
        }
      }
    }

    // ---- deeltjes ----
    // De weggevlogen slee: valt, stuitert een beetje en schuift uit
    // Het lege netje van de afwerplading: valt licht (veel luchtweerstand) en blijft op de grond liggen
    stepLooseNet(dt) {
      const n = this.looseNet;
      if (!n) return;
      n.vy -= C.gravity * 0.6 * dt;
      const keep = Math.max(0, 1 - 0.9 * dt);
      n.vx *= keep; n.vy *= keep;
      n.x += n.vx * dt; n.y += n.vy * dt;
      n.angle += n.spin * dt;
      if (n.y < 0.2) { n.y = 0.2; n.vx *= Math.max(0, 1 - 5 * dt); n.vy = 0; n.spin = 0; }
    }

    stepLooseSled(dt) {
      const sl = this.looseSled;
      if (!sl) return;
      sl.vy -= C.gravity * dt;
      sl.vx *= 1 - 0.25 * dt;
      sl.x += sl.vx * dt; sl.y += sl.vy * dt;
      sl.angle += sl.spin * dt;
      if (sl.y < 0.3) {
        sl.y = 0.3;
        if (sl.vy < -3) { sl.vy = -sl.vy * 0.3; sl.spin *= -0.6; }
        else { sl.vy = 0; sl.spin = 0; sl.angle *= 0.85; sl.vx *= Math.max(0, 1 - 4 * dt); }
      }
    }

    stepParticles(dt) {
      for (const p of this.particles) {
        p.vy -= (p.g ?? 9.8) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y < 0 && p.ground) { p.y = 0; p.vy *= -0.3; p.vx *= 0.7; }
        p.life -= dt;
      }
      this.particles = this.particles.filter((p) => p.life > 0);
    }
    // Geen raket? Dan heeft Leeuwtje nog een paar luchtpufjes (spatie): elk een klein duwtje vooruit.
    stepPuff(dt, press) {
      if (this.puffsLeft == null) this.puffsLeft = C.puffs.count;
      this.puffWait = Math.max(0, (this.puffWait || 0) - dt);
      if (!press || this.phase !== 'air' || this.onGround || this.inWater) return;
      if (this.puffsLeft <= 0) {
        if (!this.puffEmptySaid) { this.puffEmptySaid = true; this.messages.push({ text: KH.t('Op! Geen pufjes meer.'), life: 1.2 }); }
        return;
      }
      if (this.puffWait > 0) return;
      this.puffsLeft--;
      this.puffWait = C.puffs.wait;
      this.stats.puffs = (this.stats.puffs || 0) + 1;
      this.vx += Math.cos(this.angle) * C.puffs.push;
      this.vy += Math.sin(this.angle) * C.puffs.push;
      this.shake = Math.max(this.shake, 0.1);
      sfx('pufje');
      this.messages.push({ text: this.puffsLeft ? KH.t('Pff! (nog {n})', { n: this.puffsLeft }) : KH.t('Pfffff! (de laatste)'), life: 1 });
      // wit wolkje lucht achter Leeuwtje, dat uitwaaiert en vervaagt
      const back = this.angle + Math.PI;
      const bx = this.x + Math.cos(back) * 1.1, by = this.y + Math.sin(back) * 1.1;
      for (let i = 0; i < 12; i++) {
        const a = back + rand(-0.6, 0.6), v = rand(2, 6);
        this.particles.push({
          x: bx + rand(-0.3, 0.3), y: by + rand(-0.3, 0.3), vx: this.vx * 0.3 + Math.cos(a) * v, vy: this.vy * 0.3 + Math.sin(a) * v,
          life: rand(0.4, 0.9), maxLife: 0.9, size: rand(0.4, 0.9), color: ['#ffffff', '#eaf6fc', '#d4ecf7'][i % 3], g: 0, grow: 2,
        });
      }
    }
    // Spoor achter de raket: elk soort raket spuit iets anders uit (zie EXHAUST)
    spawnFlame() {
      const ex = EXHAUST[this.looks.rocket && this.looks.rocket.type] || EXHAUST.fire;
      const back = this.angle + Math.PI;
      // achterkant van de raket op Leeuwtjes rug
      const ox = Math.cos(this.angle) * -1.6 + Math.cos(this.angle + Math.PI / 2) * 0.8;
      const oy = Math.sin(this.angle) * -1.6 + Math.sin(this.angle + Math.PI / 2) * 0.8;
      const n = ex.n || 1;
      for (let i = 0; i < n; i++) {
        const a = back + rand(-ex.spread, ex.spread), v = rand(ex.speed[0], ex.speed[1]);
        this.particles.push({
          x: this.x + ox, y: this.y + oy,
          vx: this.vx * 0.5 + Math.cos(a) * v,
          vy: this.vy * 0.5 + Math.sin(a) * v,
          life: rand(ex.life * 0.45, ex.life), maxLife: ex.life, size: rand(ex.size[0], ex.size[1]),
          color: ex.colors[Math.floor(Math.random() * ex.colors.length)], g: ex.g,
          ring: ex.ring, square: ex.square, grow: ex.grow,
        });
      }
    }
    spawnSplat(d, n) {
      const col = { coconut: ['#7a4e2a', '#f4efe2'], melon: ['#e0482f', '#3f8a3a'], peanut: ['#d8b071', '#a07a40'],
        pineapple: ['#f5c03b', '#4f8a2a'], egg: ['#fbf3dc', '#f5c03b'], pumpkin: ['#e8781f', '#f5c03b'], omega: ['#38f2ff', '#ff3ad8'], moonrock: ['#9a9aa0', '#c9c9ce'] }[this.looks.payload.fruit] || ['#888', '#aaa'];
      for (let i = 0; i < n; i++) {
        const a = rand(0.2, Math.PI - 0.2), v = rand(3, 9);
        this.particles.push({ x: d.x, y: Math.max(0.3, d.y), vx: Math.cos(a) * v + d.vx * 0.2, vy: Math.sin(a) * v, life: rand(0.5, 1), maxLife: 1, size: rand(0.2, 0.45), color: col[i % 2], g: 12, ground: true, square: true });
      }
    }
    spawnDust(n, atX = this.x) {
      for (let i = 0; i < n; i++) {
        this.particles.push({
          x: atX + rand(-0.5, 0.5), y: 0.2, vx: this.vx * 0.2 + rand(-3, 3), vy: rand(1, 5),
          life: rand(0.4, 0.9), maxLife: 0.9, size: rand(0.3, 0.7), color: '#d9c08a', g: 6,
        });
      }
    }
    // zand dat over de top van de zandhoop vooruit spat (alsof je er hard doorheen ploegt)
    spawnSand(x, h, vx) {
      const n = 1 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) {
        this.particles.push({
          x: x + rand(-0.3, 0.3), y: h * 0.9 + 0.2, vx: vx * rand(0.5, 1.1), vy: rand(1.5, 4) + Math.abs(vx) * 0.08,
          life: rand(0.3, 0.7), maxLife: 0.7, size: rand(0.12, 0.3), color: Math.random() < 0.5 ? '#d9b46a' : '#c99a4c', g: 14,
        });
      }
    }
    spawnSparkle(x, y, color, n) {
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2), v = rand(2, 7);
        this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.3, 0.6), maxLife: 0.6, size: rand(0.15, 0.35), color, g: 0 });
      }
    }
    // ontploffing van een springlading: vuurbal, vonken en rook
    spawnBlast(x, y) {
      this.shake = 1;
      for (let i = 0; i < 46; i++) {
        const a = rand(0, Math.PI * 2), v = rand(3, 16), smoke = i % 3 === 0;
        this.particles.push({
          x: x + rand(-0.5, 0.5), y: Math.max(0.5, y + rand(-0.5, 0.5)), vx: Math.cos(a) * v * (smoke ? 0.4 : 1), vy: Math.sin(a) * v * (smoke ? 0.4 : 1) + (smoke ? 2 : 0),
          life: rand(0.4, smoke ? 1.6 : 0.9), maxLife: smoke ? 1.6 : 0.9, size: smoke ? rand(1, 2.2) : rand(0.3, 0.9),
          color: smoke ? '#5a5550' : ['#ffd23f', '#ff8a1f', '#e0482f', '#fff3c4'][i % 4], g: smoke ? -1 : 3,
        });
      }
    }
    spawnDebris(ob, n = 40) {
      const color = { baobab: ['#8a5a35', '#6d8f3a', '#a7774e'], termiet: ['#b8763f', '#8a5228', '#d09060'], palm: ['#8a6238', '#4f8a2a', '#6b4226'],
        vuurtoren: ['#d7362b', '#f4efe2', '#7d776e'], piratenschip: ['#7a4a26', '#f1e6cc', '#2a2a2e'],
        ijsberg: ['#f4fbff', '#bfe4f5', '#8fcbe6'], ijspaleis: ['#e4f4fc', '#a9d8ef', '#ffffff'],
        basalt: ['#3b3d42', '#5b5e66', '#2c2e33'], trol: ['#efe7d2', '#d6804a', '#5cc6d3'] }[ob.id] || ['#8e8a83', '#6f6b65', '#a9a49b'];
      const big = n >= 40;
      for (let i = 0; i < n; i++) {
        this.particles.push({
          x: ob.x - ob.width / 2 + (big ? rand(0, ob.width) : rand(0, 2)), y: big ? rand(0, ob.height) : this.y + rand(-1, 1),
          vx: big ? this.vx * rand(0.3, 0.9) + rand(-4, 4) : rand(-6, -1), vy: rand(-2, 10),
          life: rand(1.5, 3), maxLife: 3, size: rand(0.6, big ? 2 : 1), color: color[i % 3], g: 9.8, ground: true, square: true,
        });
      }
    }

    // Uitbetaling na de vlucht
    results() {
      const s = this.stats;
      const P = C.pay;
      const distance = Math.max(0, Math.floor(s.maxX));
      const height = Math.floor(s.maxY);
      const kmh = Math.floor(KH.kmh(s.maxSpeed));
      const lines = [
        { label: KH.t('Afstand'), value: distance, unit: 'm', key: 'distance', amount: Math.floor(distance * P.distance) },
        { label: KH.t('Hoogte'), value: height, unit: 'm', key: 'height', amount: Math.floor(height * P.height) },
        { label: KH.t('Vluchtduur'), value: Math.floor(s.airTime), unit: 's', key: 'duration', amount: Math.floor(Math.floor(s.airTime) * P.duration) },
        { label: KH.t('Topsnelheid'), value: kmh, unit: KH.t('km/u'), key: 'speed', amount: Math.floor(kmh * P.speed) },
        { label: KH.t('Muntjes'), value: s.coins, unit: '', key: 'coins', amount: s.coins * C.coinValue * (this.hasCharm('coins4') ? 4 : this.hasCharm('coins') ? 2 : 1) },
      ];
      if (s.payloadCoins > 0) lines.push({ label: KH.t('Afgeworpen lading'), amount: s.payloadCoins });
      if (s.apeCoins > 0) lines.push({ label: KH.t('Ruilhandel met de aap'), amount: s.apeCoins });
      if (s.stuntCoins > 0) lines.push({ label: KH.t('Stunts ({n}×)', { n: s.stunts }), amount: s.stuntCoins });
      for (const id of s.broken) {
        const ob = KH.obstacles.find((o) => o.id === id);
        lines.push({ label: s.blown.includes(id) ? KH.t('{naam} opgeblazen met je springlading!', { naam: ob.name }) : KH.t('{naam} gesloopt!', { naam: ob.name }), amount: ob.bonus });
      }
      if (this.bonus.geluk) {
        const base = lines.reduce((t, l) => t + l.amount, 0);
        const pct = Math.round(this.bonus.geluk * 100);
        lines.push({ label: KH.t('🐾 Gouden pootje +{n}%', { n: pct }), amount: Math.floor((base * pct) / 100) });
      }
      const total = lines.reduce((t, l) => t + l.amount, 0);
      const duration = Math.floor(s.airTime);
      return { lines, total, distance, height, kmh, duration, crashed: this.crashed, stuckIn: this.stuck && this.stuck.side, moon: !!this.stats.moon };
    }
  }

  KH.Flight = Flight;
})();
