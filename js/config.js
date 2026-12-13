// Alle instelbare getallen van het spel staan hier, zodat balans bijstellen makkelijk is.
window.KH = window.KH || {};

KH.config = {
  gravity: 13,           // m/s² (zwaarder dan echt: voelt steviger en sneller)
  timeScale: 1.2,        // het spel loopt iets sneller dan de klok
  physicsStep: 1 / 120,  // vaste tijdstap voor de natuurkunde
  basePxPerMeter: 42,    // inzoomniveau als Leeuwtje laag en langzaam vliegt (≈ 20 m schermhoogte)
  minZoom: 0.05,
  lionMeters: 3,         // hoe lang Leeuwtje getekend wordt (m)
  // Welk ontwerp van Leeuwtje: klassiek | knuffel | avonturier | pluizig | schetsboek | houtskool | waterverf | jager | stoer | tiener | piloot (zie ontwerpen.html).
  // Proberen zonder iets aan te passen: index.html?leeuw=knuffel
  lionDesign: new URLSearchParams(location.search).get('leeuw') || 'stoerCartoon',
  lionRadius: 0.95,      // afstand van Leeuwtjes middelpunt tot zijn buik (m)
  rotateSpeed: 2.6,      // rad/s bij indrukken van de pijltjes
  weathervane: 0.15,     // hoe sterk Leeuwtje vanzelf met de wind mee draait (laag = je houdt je hoek vast)
  stallAngle: 0.42,      // rad: boven deze invalshoek neemt de lift af (overtrekken)
  inducedDrag: 0.02,     // extra weerstand als je schuin tegen de wind in hangt
  rampBase: 12,          // hoogte van de bovenkant van het schansblok (m)
  rampKneeRadius: 5,     // straal van de bocht onderaan de wand (m): kort en scherp
  rampCurl: 1.8,         // hoe laat de kom omhoog krult (1 = gelijkmatig, hoger = vlakker en dan steil aan het eind)
  rampRunShare: 0.6,     // het vlakke lengte-deel is zo'n deel van de schanslengte
  rampAngle: 28,         // hoek (graden) van de rand aan het eind = waarmee je van de schans af schiet
  rampEfficiency: 0.6,    // deel van de valsnelheid dat overblijft (wrijving op de schans; de slee helpt)
  rampVisualBoost: 0.7,  // op de schans gaat Leeuwtje zichtbaar tot 70% sneller; loopt af naar 0 bij de rand (afsprongsnelheid blijft gelijk)
  rampRunAccel: 1.5,     // extra versnelling over de schanslengte (Leeuwtje zet zich af)
  body: { bounce: 0.2, friction: 1.1, drag: 0.0022, landKeep: 0.7 }, // Leeuwtje zelf, zonder slee (na de schans); landKeep = hoeveel vaart je houdt bij een harde landing
  shakePx: 16,           // hoeveel pixels het scherm maximaal trilt bij een klap
  stopSpeed: 0.6,        // onder deze snelheid op de grond is de vlucht klaar
  pay: { distance: 0.4, height: 0.8, speed: 0.36 }, // munten per meter / meter / km/u (getoonde km/u)
  speedShown: 0.45,      // getoonde km/u = echte snelheid × 3,6 × dit: het spel voelt vlot, maar de getallen blijven klein
  coinValue: 2,
  saveKey: 'kibos-hemelsprong-v3',
};

// ---------- Meters: stap voor stap upgraden (je kunt meerdere stappen tegelijk kopen) ----------
// value(i) = waarde bij stap i (0 = begin), cost(i) = prijs om van stap i naar i+1 te gaan.
KH.meters = {
  length: {
    label: 'Schanslengte', icon: '📏', steps: 12, unit: 'm',
    desc: 'Een langere schans geeft Leeuwtje meer aanloop, dus meer snelheid bij het opstijgen.',
    value: (i) => 30 + 5 * i, // 12 stappen: 30 → 90 m
    cost: (i) => Math.round(25 * Math.pow(1.55, i)),
  },
  height: {
    label: 'Schanshoogte', icon: '⛰️', steps: 12, unit: 'm',
    desc: 'Hoe hoger de start, hoe harder Leeuwtje naar beneden suist.',
    value: (i) => 15 + (100 / 12) * i, // 15 → 115 m
    cost: (i) => Math.round(30 * Math.pow(1.55, i)),
  },
  fuel: {
    label: 'Brandstof', icon: '⛽', steps: 12, unit: 's',
    desc: 'Hoe lang je raket kan branden.',
    value: (i) => 2 + (10 / 12) * i, // 2 → 12 s
    cost: (i) => Math.round(35 * Math.pow(1.55, i)),
  },
};
KH.meterOrder = ['length', 'height', 'fuel'];

// ---------- Catalogus: losse spullen om te kopen en te kiezen ----------
// look = hoe het getekend wordt (zie lion.js). Het eerste item heb je al.
KH.catalog = {
  sled: {
    label: 'Sleeën', icon: '🛷',
    stats: [
      { key: 'boost', label: 'Snelheid', better: 'high' },
    ],
    items: [
      { id: 'buik', name: 'Alleen je buik', cost: 0, boost: 1.0,
        desc: 'Gewoon op je buik de schans af. Het schuurt een beetje.', look: { type: 'none' } },
      { id: 'schildpad', name: 'Schildpadschild', cost: 120, boost: 1.07,
        desc: 'Geleend van een oude schildpad. Hij wil hem wel terug.', look: { type: 'shell', color: '#5c7a35', spot: '#7d9c48' } },
      { id: 'schors', name: 'Boomschors-slee', cost: 280, boost: 1.13,
        desc: 'Glad van onderen: je glijdt al iets sneller de schans af.', look: { type: 'board', color: '#7b5a3a', dark: '#4f3823', curl: false } },
      { id: 'houten', name: 'Houten slee', cost: 560, boost: 1.2,
        desc: 'Een echte slee, met een krulletje voorop.', look: { type: 'board', color: '#b0793f', dark: '#7d532a', curl: true } },
      { id: 'kussen', name: 'Zoefkussen', cost: 1300, boost: 1.27,
        desc: 'Een glimmend kussen dat lekker over het hout zoeft.', look: { type: 'cushion', color: '#f08bb0', dark: '#c45b85' } },
      { id: 'race', name: 'Raceslee', cost: 2000, boost: 1.36,
        desc: 'Rood, snel en gestroomlijnd.', look: { type: 'board', color: '#d7362b', dark: '#8f1f18', curl: true, stripe: '#ffffff' } },
      { id: 'raketslee', name: 'Raketslee', cost: 5200, boost: 1.5,
        desc: 'Glanzend metaal met vinnen. De snelste slee van de savanne.', look: { type: 'board', color: '#b9c3cc', dark: '#5d6670', curl: true, stripe: '#ffffff', fin: '#d7362b' } },
    ],
  },
  wings: {
    label: 'Vliegers', icon: '🪁',
    stats: [
      { key: 'lift', label: 'Zweven', better: 'high' },
      { key: 'drag', label: 'Snelheid', better: 'low' },
    ],
    items: [
      { id: 'geen', name: 'Geen vlieger', cost: 0, lift: 0.006, drag: 0,
        desc: 'Leeuwtje spreidt zijn pootjes. Dat helpt… een heel klein beetje.', look: { type: 'none' } },
      { id: 'bladeren', name: 'Bladervlieger', cost: 140, lift: 0.016, drag: 0.0003,
        desc: 'Een groot blad strak over twee stokjes gespannen. Je eerste echte vlieger!', look: { type: 'glider', skin: 'leaf', len: 52, color: '#69a03a', dark: '#3e6020' } },
      { id: 'palmblad', name: 'Palmbladvlieger', cost: 400, lift: 0.022, drag: 0.0008,
        desc: 'Lange palmbladeren over een frame. Veel lift, maar de rafelige randen remmen.', look: { type: 'glider', skin: 'palm', len: 60, color: '#5aa83f', dark: '#2f6420' } },
      { id: 'veren', name: 'Verenvlieger', cost: 840, lift: 0.028, drag: 0.0003,
        desc: 'Bedekt met zachte witte veren, mooi gestroomlijnd.', look: { type: 'glider', skin: 'feather', len: 64, color: '#fbf8f2', dark: '#bdb4a6' } },
      { id: 'vlinder', name: 'Vlindervlieger', cost: 1600, lift: 0.04, drag: 0.0016,
        desc: 'Beschilderd als een reuzenvlinder. Enorm veel lift, maar je gaat er niet hard mee.', look: { type: 'glider', skin: 'butterfly', len: 72, color: '#f28c28', c2: '#3a2a1a' } },
      { id: 'doek', name: 'Zweefvlieger', cost: 2800, lift: 0.038, drag: 0.0004,
        desc: 'Gestreept zeildoek op een licht frame, met een staartje. Zweeft en is snel.', look: { type: 'glider', skin: 'stripes', len: 80, color: '#e0482f', c1: '#e0482f', c2: '#f5c03b', dark: '#a8321f', tail: true, frame: '#8d99a6' } },
      { id: 'gier', name: 'Giervlieger', cost: 6000, lift: 0.044, drag: 0.0005,
        desc: 'Een enorme vlieger met echte gierenveren. De beste zwever van de savanne.', look: { type: 'glider', skin: 'vulture', len: 90, color: '#5a3d27', dark: '#3a2616', light: '#efe3cf', tail: true } },
    ],
  },
  rocket: {
    label: 'Raketten', icon: '🚀',
    stats: [
      { key: 'thrust', label: 'Kracht', better: 'high' },
      { key: 'burn', label: 'Zuinigheid', better: 'low' },
    ],
    items: [
      { id: 'geen', name: 'Geen raket', cost: 0, thrust: 0, burn: 1,
        desc: 'Nog geen raket. Brandstof heb je dan ook niet nodig.', look: { type: 'none' } },
      { id: 'kokosnoot', name: 'Kokosnootraket', cost: 300, thrust: 14, burn: 1,
        desc: 'Een uitgeholde kokosnoot vol bruispoeder.', look: { type: 'coconut' } },
      { id: 'bamboe', name: 'Bamboeraket', cost: 640, thrust: 11, burn: 0.55,
        desc: 'Niet zo sterk, maar heel zuinig: je brandstof gaat bijna twee keer zo lang mee.', look: { type: 'bamboo' } },
      { id: 'vuurwerk', name: 'Vuurwerkpakket', cost: 1400, thrust: 24, burn: 1.2,
        desc: 'Drie vuurpijlen aan elkaar geknoopt. Sssst… BOEM!', look: { type: 'firework' } },
      { id: 'bruis', name: 'Bruisbesraket', cost: 2600, thrust: 36, burn: 2,
        desc: 'Superkrachtig, maar slurpt je brandstof in een paar tellen op.', look: { type: 'bottle', color: '#7b3fb8' } },
      { id: 'straal', name: 'Straalmotor', cost: 4400, thrust: 30, burn: 1,
        desc: 'Een echte straalmotor. Sterk en betrouwbaar.', look: { type: 'tube', color: '#8d99a6', tip: '#333', len: 30 } },
      { id: 'komeet', name: 'Komeetmotor', cost: 10000, thrust: 40, burn: 1,
        desc: 'Zo snel als een vallende ster.', look: { type: 'tube', color: '#3a4fb8', tip: '#ffd23f', len: 34 } },
    ],
  },
};
KH.catalogOrder = ['sled', 'wings', 'rocket'];

// Obstakels: x-positie (m), hoogte (m), breedte (m), levenspunten en bonus.
// Elke botsing doet schade (meer snelheid = meer schade); de schade blijft over de dagen heen staan.
// Kapot = bonus en je vliegt erdoorheen. De volgende dag staat er weer een nieuwe.
// Je kunt er ook gewoon overheen vliegen.
KH.obstacles = [
  { id: 'baobab', name: 'Reuzenbaobab', x: 300, height: 45, width: 22, hp: 500, bonus: 400 },
  { id: 'rotsmuur', name: 'Rotsmuur', x: 1200, height: 110, width: 40, hp: 2500, bonus: 2000 },
];
KH.damagePerKmh = 1; // schade per km/u (echte snelheid, niet de getoonde) bij een botsing
// Snelheid (m/s) → getoonde km/u
KH.kmh = (v) => v * 3.6 * KH.config.speedShown;

// ---------- Mijlpalen: doelen per vlucht, met een beloning in munten ----------
// Haal je in één vlucht het doel, dan krijg je de beloning (eenmalig).
KH.milestones = [
  { key: 'distance', label: 'Afstand', unit: 'm', verb: 'ver', goals: [100, 250, 500, 1000, 2000, 3500, 5000] },
  { key: 'height', label: 'Hoogte', unit: 'm', verb: 'hoog', goals: [10, 25, 50, 100, 200, 350, 500] },
  { key: 'speed', label: 'Snelheid', unit: 'km/u', verb: 'snel', goals: [25, 45, 70, 100, 130, 160, 200] },
  { key: 'duration', label: 'Vluchtduur', unit: 's', verb: 'lang in de lucht', goals: [5, 10, 20, 30, 45, 60, 90] },
];
KH.milestoneReward = (i) => Math.round(30 * Math.pow(1.9, i)); // 30, 57, 108, 206, 391, 743, 1411

// ---------- Medailles: bijzondere prestaties, eenmalig, leveren maanmunten op ----------
// check(c) krijgt { res, stats, save } na een vlucht (res = uitslag, stats = vluchtgegevens).
// Brons = 1 maanmunt, zilver = 2, goud = 3.
KH.medalTiers = { brons: { points: 1, label: 'Brons' }, zilver: { points: 2, label: 'Zilver' }, goud: { points: 3, label: 'Goud' } };
KH.medals = [
  { id: 'eerste', tier: 'brons', icon: '🐾', name: 'Eerste sprong', desc: 'Maak je allereerste vlucht.', check: () => true },
  { id: 'ballon', tier: 'brons', icon: '🎈', name: 'Ballonvaarder', desc: 'Pak een ballon.', check: (c) => c.stats.balloons >= 1 },
  { id: 'vogels', tier: 'brons', icon: '🐦', name: 'Vogelvriend', desc: 'Vlieg door een zwerm vogels.', check: (c) => c.stats.birds >= 1 },
  { id: 'spaarpot', tier: 'brons', icon: '🪙', name: 'Spaarpot', desc: 'Pak 20 muntjes in één vlucht.', check: (c) => c.stats.coins >= 20 },
  { id: 'slee', tier: 'brons', icon: '🛷', name: 'Eigen slee', desc: 'Koop je eerste slee.', check: (c) => c.save.owned.sled.length > 1 },
  { id: 'volhouder', tier: 'brons', icon: '📅', name: 'Volhouder', desc: 'Vlieg 10 dagen.', check: (c) => c.save.day >= 10 },
  { id: 'boomsloper', tier: 'zilver', icon: '🌳', name: 'Boomsloper', desc: 'Sloop de Reuzenbaobab.', check: (c) => c.stats.broken.includes('baobab') },
  { id: 'zweven', tier: 'zilver', icon: '⏱️', name: 'Zweefkampioen', desc: 'Blijf 20 seconden in de lucht.', check: (c) => c.res.duration >= 20 },
  { id: 'ballonnen', tier: 'zilver', icon: '🎪', name: 'Ballonnenkoning', desc: 'Pak 5 ballonnen in één vlucht.', check: (c) => c.stats.balloons >= 5 },
  { id: 'puur', tier: 'zilver', icon: '🦁', name: 'Puur talent', desc: 'Vlieg 300 m ver zonder raket.', check: (c) => c.res.distance >= 300 && c.save.equipped.rocket === 'geen' },
  { id: 'wolken', tier: 'zilver', icon: '☁️', name: 'Wolkenkrabber', desc: 'Kom 100 m hoog.', check: (c) => c.res.height >= 100 },
  { id: 'goudzoeker', tier: 'zilver', icon: '💰', name: 'Goudzoeker', desc: 'Pak 60 muntjes in één vlucht.', check: (c) => c.stats.coins >= 60 },
  { id: 'rotsbreker', tier: 'goud', icon: '🪨', name: 'Rotsbreker', desc: 'Sloop de Rotsmuur.', check: (c) => c.stats.broken.includes('rotsmuur') },
  { id: 'horizon', tier: 'goud', icon: '🌅', name: 'Over de horizon', desc: 'Vlieg 2000 m ver.', check: (c) => c.res.distance >= 2000 },
  { id: 'komeet', tier: 'goud', icon: '☄️', name: 'Komeet', desc: 'Haal 150 km/u.', check: (c) => c.res.kmh >= 150 },
  { id: 'ruimte', tier: 'goud', icon: '🚀', name: 'Ruimtevaarder', desc: 'Kom 300 m hoog.', check: (c) => c.res.height >= 300 },
  { id: 'verzamelaar', tier: 'goud', icon: '🪁', name: 'Verzamelaar', desc: 'Heb alle vliegers.', check: (c) => c.save.owned.wings.length >= KH.catalog.wings.items.length },
];

// ---------- Zwarte Markt: permanente upgrades voor maanmunten ----------
// cost[i] = prijs voor niveau i+1. Het effect staat bij elk item; flight.js leest de niveaus.
KH.bonusShop = [
  { id: 'geluk', icon: '🐾', name: 'Gouden pootje', desc: 'Een gelukspootje. Elke vlucht levert 8% meer munten op.', per: '+8% munten', cost: [2, 3, 4], pct: 8 },
  { id: 'vacht', icon: '🧴', name: 'Glimvet', desc: 'Smeer je vacht in en je zoeft 5% harder van de schans.', per: '+5% schanssnelheid', cost: [1, 2, 3] },
  { id: 'stroomlijn', icon: '💨', name: 'Gekamde manen', desc: 'Manen strak naar achteren: 10% minder luchtweerstand.', per: '−10% luchtweerstand', cost: [2, 3, 4] },
  { id: 'tank', icon: '🛢️', name: 'Geheime tank', desc: 'Een extra tankje, verstopt onder je sjaal: 1,5 s meer brandstof.', per: '+1,5 s brandstof', cost: [1, 2, 3] },
  { id: 'magneet', icon: '🧲', name: 'Muntmagneet', desc: 'Muntjes, ballonnen en vogels pak je al van verder weg.', per: '+50% pakafstand', cost: [2, 3] },
  { id: 'kop', icon: '⛑️', name: 'IJzeren helm', desc: 'Obstakels krijgen 50% meer schade als je ertegenaan knalt.', per: '+50% schade', cost: [2, 3] },
];
KH.bonusLevel = (save, id) => (save.bonus && save.bonus[id]) || 0;
