// Alle instelbare getallen van het spel staan hier, zodat balans bijstellen makkelijk is.
window.KH = window.KH || {};

KH.config = {
  gravity: 9.8,          // m/s²
  physicsStep: 1 / 120,  // vaste tijdstap voor de natuurkunde
  basePxPerMeter: 42,    // inzoomniveau als Leeuwtje laag en langzaam vliegt (≈ 20 m schermhoogte)
  minZoom: 0.05,
  lionMeters: 3,         // hoe lang Leeuwtje getekend wordt (m)
  lionRadius: 0.95,      // afstand van Leeuwtjes middelpunt tot zijn buik (m)
  rotateSpeed: 2.6,      // rad/s bij indrukken van de pijltjes
  weathervane: 0.15,     // hoe sterk Leeuwtje vanzelf met de wind mee draait (laag = je houdt je hoek vast)
  stallAngle: 0.42,      // rad: boven deze invalshoek neemt de lift af (overtrekken)
  inducedDrag: 0.02,     // extra weerstand als je schuin tegen de wind in hangt
  rampLip: 2,            // hoogte van het uiteinde van de schans (m)
  rampAngle: 24,         // hoek (graden) waarmee je van de schans af schiet
  rampRunAccel: 4,       // extra versnelling over de schanslengte (Leeuwtje zet zich af)
  stopSpeed: 0.6,        // onder deze snelheid op de grond is de vlucht klaar
  pay: { distance: 1, height: 2, speed: 0.4 }, // munten per meter / meter / km/u
  coinValue: 5,
  saveKey: 'kibos-hemelsprong-v3',
};

// ---------- Meters: stap voor stap upgraden (je kunt meerdere stappen tegelijk kopen) ----------
// value(i) = waarde bij stap i (0 = begin), cost(i) = prijs om van stap i naar i+1 te gaan.
KH.meters = {
  length: {
    label: 'Schanslengte', icon: '📏', steps: 10, unit: 'm',
    desc: 'Een langere schans geeft Leeuwtje meer aanloop, dus meer snelheid bij het opstijgen.',
    value: (i) => 30 + 15 * i,
    cost: (i) => Math.round(20 * Math.pow(1.5, i)),
  },
  height: {
    label: 'Schanshoogte', icon: '⛰️', steps: 10, unit: 'm',
    desc: 'Hoe hoger de start, hoe harder Leeuwtje naar beneden suist.',
    value: (i) => 15 + 10 * i,
    cost: (i) => Math.round(25 * Math.pow(1.5, i)),
  },
  fuel: {
    label: 'Brandstof', icon: '🎃', steps: 10, unit: 's',
    desc: 'Hoe lang je raket kan branden.',
    value: (i) => 2 + 1 * i,
    cost: (i) => Math.round(30 * Math.pow(1.5, i)),
  },
};
KH.meterOrder = ['length', 'height', 'fuel'];

// ---------- Catalogus: losse spullen om te kopen en te kiezen ----------
// look = hoe het getekend wordt (zie lion.js). Het eerste item heb je al.
KH.catalog = {
  sled: {
    label: 'Sleeën', icon: '🛷',
    stats: [
      { key: 'bounce', label: 'Stuiteren', better: 'high' },
      { key: 'friction', label: 'Glijden', better: 'low' },
      { key: 'drag', label: 'Stroomlijn', better: 'low' },
    ],
    items: [
      { id: 'buik', name: 'Alleen je buik', cost: 0, bounce: 0.12, friction: 0.9, drag: 0.0025,
        desc: 'Gewoon op je buik. Het schuurt een beetje.', look: { type: 'none' } },
      { id: 'schildpad', name: 'Schildpadschild', cost: 60, bounce: 0.25, friction: 0.55, drag: 0.0022,
        desc: 'Geleend van een oude schildpad. Hij wil hem wel terug.', look: { type: 'shell', color: '#5c7a35', spot: '#7d9c48' } },
      { id: 'schors', name: 'Boomschors-slee', cost: 140, bounce: 0.15, friction: 0.38, drag: 0.0023,
        desc: 'Glijdt lekker ver over het gras, maar stuitert nauwelijks.', look: { type: 'board', color: '#7b5a3a', dark: '#4f3823', curl: false } },
      { id: 'houten', name: 'Houten slee', cost: 280, bounce: 0.35, friction: 0.35, drag: 0.0020,
        desc: 'Een echte slee, met een krulletje voorop.', look: { type: 'board', color: '#b0793f', dark: '#7d532a', curl: true } },
      { id: 'kussen', name: 'Stuiterkussen', cost: 650, bounce: 0.68, friction: 0.5, drag: 0.0026,
        desc: 'Boing! Je stuitert heel ver door, maar het kussen remt in de lucht.', look: { type: 'cushion', color: '#f08bb0', dark: '#c45b85' } },
      { id: 'race', name: 'Raceslee', cost: 1000, bounce: 0.45, friction: 0.18, drag: 0.0017,
        desc: 'Rood, snel en gestroomlijnd.', look: { type: 'board', color: '#d7362b', dark: '#8f1f18', curl: true, stripe: '#ffffff' } },
      { id: 'raketslee', name: 'Raketslee', cost: 2600, bounce: 0.55, friction: 0.1, drag: 0.0014,
        desc: 'Glanzend metaal met vinnen. De snelste slee van de savanne.', look: { type: 'board', color: '#b9c3cc', dark: '#5d6670', curl: true, stripe: '#ffffff', fin: '#d7362b' } },
    ],
  },
  wings: {
    label: 'Vliegers', icon: '🪁',
    stats: [
      { key: 'lift', label: 'Zweven', better: 'high' },
      { key: 'drag', label: 'Stroomlijn', better: 'low' },
    ],
    items: [
      { id: 'geen', name: 'Geen vlieger', cost: 0, lift: 0.006, drag: 0,
        desc: 'Leeuwtje spreidt zijn pootjes. Dat helpt… een heel klein beetje.', look: { type: 'none' } },
      { id: 'bladeren', name: 'Grote bladeren', cost: 70, lift: 0.016, drag: 0.0003,
        desc: 'Twee flinke bladeren, met touw vastgemaakt.', look: { type: 'leaf', color: '#69a03a', dark: '#3e6020' } },
      { id: 'palmblad', name: 'Palmbladeren', cost: 200, lift: 0.022, drag: 0.0008,
        desc: 'Veel lift, maar de rafelige randen remmen.', look: { type: 'palm', color: '#4f9a3a', dark: '#2f6420' } },
      { id: 'veren', name: 'Verenvleugels', cost: 420, lift: 0.028, drag: 0.0003,
        desc: 'Zachte witte veren, mooi gestroomlijnd.', look: { type: 'feather', color: '#fbf8f2', edge: '#bdb4a6' } },
      { id: 'vlinder', name: 'Vlindervleugels', cost: 800, lift: 0.04, drag: 0.0016,
        desc: 'Enorm veel lift om te zweven, maar je gaat er niet hard mee.', look: { type: 'butterfly', c1: '#f28c28', c2: '#3a2a1a' } },
      { id: 'doek', name: 'Zweefvliegerdoek', cost: 1400, lift: 0.038, drag: 0.0004,
        desc: 'Een gestreept zeil op een frame. Zweeft en is snel.', look: { type: 'sail', c1: '#e0482f', c2: '#f5c03b' } },
      { id: 'gier', name: 'Gierenvleugels', cost: 3000, lift: 0.044, drag: 0.0005,
        desc: 'Grote, brede vleugels van een gier. De beste zwevers.', look: { type: 'big', color: '#5a3d27', light: '#efe3cf' } },
    ],
  },
  rocket: {
    label: 'Raketten', icon: '🚀',
    stats: [
      { key: 'thrust', label: 'Kracht', better: 'high' },
      { key: 'burn', label: 'Zuinig', better: 'low' },
    ],
    items: [
      { id: 'geen', name: 'Geen raket', cost: 0, thrust: 0, burn: 1,
        desc: 'Nog geen raket. Brandstof heb je dan ook niet nodig.', look: { type: 'none' } },
      { id: 'kokosnoot', name: 'Kokosnootraket', cost: 150, thrust: 14, burn: 1,
        desc: 'Een uitgeholde kokosnoot vol bruispoeder.', look: { type: 'coconut' } },
      { id: 'bamboe', name: 'Bamboeraket', cost: 320, thrust: 11, burn: 0.55,
        desc: 'Niet zo sterk, maar heel zuinig: je brandstof gaat bijna twee keer zo lang mee.', look: { type: 'bamboo' } },
      { id: 'vuurwerk', name: 'Vuurwerkpakket', cost: 700, thrust: 24, burn: 1.2,
        desc: 'Drie vuurpijlen aan elkaar geknoopt. Sssst… BOEM!', look: { type: 'firework' } },
      { id: 'bruis', name: 'Bruisbesraket', cost: 1300, thrust: 36, burn: 2,
        desc: 'Superkrachtig, maar slurpt je brandstof in een paar tellen op.', look: { type: 'bottle', color: '#7b3fb8' } },
      { id: 'straal', name: 'Straalmotor', cost: 2200, thrust: 30, burn: 1,
        desc: 'Een echte straalmotor. Sterk en betrouwbaar.', look: { type: 'tube', color: '#8d99a6', tip: '#333', len: 30 } },
      { id: 'komeet', name: 'Komeetmotor', cost: 5000, thrust: 40, burn: 1,
        desc: 'Zo snel als een vallende ster.', look: { type: 'tube', color: '#3a4fb8', tip: '#ffd23f', len: 34 } },
    ],
  },
  skin: {
    label: 'Uiterlijk', icon: '🦁',
    stats: [],
    items: [
      { id: 'klassiek', name: 'Vliegbril & sjaal', cost: 0,
        desc: 'Leeuwtje zoals hij begon: vliegbril op zijn kop en een rood sjaaltje.',
        look: { fur: '#e8a94a', furDark: '#c98a32', cream: '#f6dca6', mane: '#b9652a', scarf: '#d7362b', hat: 'goggles' } },
      { id: 'piloot', name: 'Pilotenmuts', cost: 150,
        desc: 'Een leren muts met oorflappen, net een echte piloot uit vroeger tijd.',
        look: { fur: '#dd9a3e', furDark: '#b9792a', cream: '#f3d39c', mane: '#8c4a1c', scarf: '#f2efe6', hat: 'cap' } },
      { id: 'sneeuw', name: 'Wit leeuwtje', cost: 300,
        desc: 'Een zeldzaam wit leeuwtje met een blauwe sjaal.',
        look: { fur: '#f1e8d8', furDark: '#d6c8ae', cream: '#fffaf0', mane: '#d8c29a', scarf: '#3a7ad9', hat: 'goggles' } },
      { id: 'bloem', name: 'Bloemetje', cost: 450,
        desc: 'Met een grote bloem achter het oor. Vliegen kan ook vrolijk.',
        look: { fur: '#efb655', furDark: '#cf9338', cream: '#fae3b4', mane: '#d9772f', scarf: '#f08bb0', hat: 'flower' } },
      { id: 'nacht', name: 'Nachtleeuwtje', cost: 700,
        desc: 'Donkere vacht, een zwarte manen en een groene sjaal.',
        look: { fur: '#b07a3c', furDark: '#8a5c2a', cream: '#e3c79a', mane: '#3a2210', scarf: '#3f9a4a', hat: 'goggles' } },
      { id: 'helm', name: 'Raceheld', cost: 1200,
        desc: 'Met een glimmende racehelm. Voor als het echt hard gaat.',
        look: { fur: '#e8a94a', furDark: '#c98a32', cream: '#f6dca6', mane: '#b9652a', scarf: '#f5c03b', hat: 'helmet' } },
    ],
  },
};
KH.catalogOrder = ['sled', 'wings', 'rocket', 'skin'];

// Obstakels: x-positie (m), hoogte (m), breedte (m), levenspunten en bonus.
// Elke botsing doet schade (meer snelheid = meer schade); de schade blijft over de dagen heen staan.
// Kapot = bonus en je vliegt erdoorheen. De volgende dag staat er weer een nieuwe.
// Je kunt er ook gewoon overheen vliegen.
KH.obstacles = [
  { id: 'baobab', name: 'Reuzenbaobab', x: 300, height: 45, width: 22, hp: 500, bonus: 400 },
  { id: 'rotsmuur', name: 'Rotsmuur', x: 1200, height: 110, width: 40, hp: 2500, bonus: 2000 },
];
KH.damagePerKmh = 1; // schade per km/u snelheid bij een botsing
