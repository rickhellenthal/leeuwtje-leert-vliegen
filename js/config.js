// Alle instelbare getallen van het spel staan hier, zodat balans bijstellen makkelijk is.
window.KH = window.KH || {};

KH.config = {
  gravity: 9.8,          // m/s²
  physicsStep: 1 / 120,  // vaste tijdstap voor de natuurkunde
  basePxPerMeter: 14,    // inzoomniveau als Kibo laag en langzaam vliegt
  minZoom: 0.12,
  rotateSpeed: 2.4,      // rad/s bij indrukken van de pijltjes
  weathervane: 0.9,      // hoe sterk Kibo vanzelf met de wind mee draait
  stallAngle: 0.42,      // rad: boven deze invalshoek neemt de lift af
  inducedDrag: 0.02,     // extra weerstand als je schuin tegen de wind in hangt
  rampLip: 2,            // hoogte van het uiteinde van de schans (m)
  stopSpeed: 0.6,        // onder deze snelheid op de grond is de vlucht klaar
  pay: { distance: 1, height: 2, speed: 0.4 }, // munten per meter / meter / km/u
  coinValue: 5,
  saveKey: 'kibos-hemelsprong-v1',
};

// Upgrades: niveau 0 heb je vanaf het begin.
KH.upgrades = {
  ramp: {
    label: 'Schans', icon: '🪵',
    desc: 'Een hogere schans geeft meer snelheid bij de lancering.',
    levels: [
      { name: 'Boomstammen', cost: 0, height: 14, angle: 18 },
      { name: 'Rotsschans', cost: 60, height: 24, angle: 22 },
      { name: 'Lange rotsglijbaan', cost: 260, height: 40, angle: 26 },
      { name: 'Reuzenglijbaan', cost: 900, height: 65, angle: 30 },
      { name: 'Olifantenslurf-katapult', cost: 2800, height: 100, angle: 34 },
    ],
  },
  sled: {
    label: 'Slee', icon: '🛷',
    desc: 'Minder wrijving op de grond, verder stuiteren en minder luchtweerstand.',
    levels: [
      { name: 'Alleen je buik', cost: 0, bounce: 0.12, friction: 0.9, drag: 0.0045 },
      { name: 'Schildpadschild', cost: 40, bounce: 0.25, friction: 0.55, drag: 0.0040 },
      { name: 'Houten slee', cost: 180, bounce: 0.35, friction: 0.35, drag: 0.0036 },
      { name: 'Raceslee', cost: 700, bounce: 0.45, friction: 0.18, drag: 0.0031 },
      { name: 'Raketslee', cost: 2200, bounce: 0.55, friction: 0.1, drag: 0.0026 },
    ],
  },
  wings: {
    label: 'Vleugels', icon: '🪶',
    desc: 'Meer lift: kantel de neus iets omhoog om te zweven.',
    levels: [
      { name: 'Geen vleugels', cost: 0, lift: 0.004 },
      { name: 'Grote bladeren', cost: 50, lift: 0.012 },
      { name: 'Verenvleugels', cost: 240, lift: 0.02 },
      { name: 'Zweefvliegerdoek', cost: 850, lift: 0.03 },
      { name: 'Gierenvleugels', cost: 2600, lift: 0.036 },
    ],
  },
  rocket: {
    label: 'Raket', icon: '🚀',
    desc: 'Houd spatie ingedrukt om vooruit te stuwen (in de richting van Kibo\'s neus).',
    levels: [
      { name: 'Geen raket', cost: 0, thrust: 0 },
      { name: 'Kokosnootraket', cost: 120, thrust: 14 },
      { name: 'Vuurwerkpakket', cost: 500, thrust: 24 },
      { name: 'Straalmotor', cost: 1600, thrust: 38 },
      { name: 'Komeetmotor', cost: 4500, thrust: 50 },
    ],
  },
  fuel: {
    label: 'Brandstof', icon: '🎃',
    desc: 'Hoe lang je raket kan branden (alleen nuttig met een raket).',
    levels: [
      { name: 'Kleine kalebas', cost: 0, seconds: 2 },
      { name: 'Grote kalebas', cost: 100, seconds: 3.5 },
      { name: 'Waterzak', cost: 400, seconds: 6 },
      { name: 'Olievat', cost: 1300, seconds: 9 },
      { name: 'Reuzentank', cost: 3500, seconds: 12 },
    ],
  },
};
KH.upgradeOrder = ['ramp', 'sled', 'wings', 'rocket', 'fuel'];

// Mijlpalen: x-positie (m), hoogte (m), benodigde snelheid om te slopen (m/s), bonus.
// Ze zijn zo hoog dat je er (bijna) niet overheen kunt: slopen is de enige weg verder.
KH.obstacles = [
  { id: 'baobab', name: 'Reuzenbaobab', x: 300, height: 600, width: 30, breakSpeed: 30, bonus: 400 },
  { id: 'rotsmuur', name: 'Rotsmuur', x: 1500, height: 3000, width: 40, breakSpeed: 65, bonus: 2500 },
];
