// Alle instelbare getallen van het spel staan hier, zodat balans bijstellen makkelijk is.
window.KH = window.KH || {};

// Versienummer, rechtsonder op het titelscherm en in de werkplaats. Ophogen bij elke update en in CHANGELOG.md zetten:
// 2.3.0 → 2.4.0 bij nieuwe dingen, 2.3.0 → 2.3.1 bij alleen reparaties.
KH.version = '2.15.1';

KH.config = {
  gravity: 13,           // m/s² (zwaarder dan echt: voelt steviger en sneller)
  timeScale: 1.2,        // het spel loopt iets sneller dan de klok
  physicsStep: 1 / 120,  // vaste tijdstap voor de natuurkunde
  basePxPerMeter: 42,    // inzoomniveau als Leeuwtje laag en langzaam vliegt (≈ 20 m schermhoogte)
  // Uitzoomen bij hoogte en snelheid. Niet te ver: Leeuwtje blijft op het scherm even groot, dus als
  // de wereld te klein wordt lijkt het alsof je langzaam gaat (zelfs op 400 km/u).
  minZoom: 0.085,        // verder dan dit zoomt de camera nooit uit (× basePxPerMeter)
  // Hoogte zoomt uit, maar steeds minder: boven ± 150 m zoomt hoogte niet verder uit. Anders wordt de wereld
  // hoog in de lucht zo klein dat de wolken traag langs (de even grote) Leeuwtje kruipen en het voelt alsof je stilstaat.
  zoomHeight: 63,        // hoe snel hoogte uitzoomt: hoogte-deel = zoomHeightMax × (1 − e^(−hoogte/zoomHeight))
  zoomHeightMax: 1.5,    // hoogte zoomt hooguit zoveel uit: zoom = 1 / (1 + hoogte-deel + snelheid/zoomSpeed)
  zoomSpeed: 85,         // hoe sterk snelheid (m/s) uitzoomt (hoger = minder)
  lookAheadX: 0.2,       // camera kijkt vooruit: Leeuwtje staat bij horizontaal vliegen zoveel (× schermbreedte) links van het midden
  lookAheadY: 0.2,       // idem omhoog/omlaag bij klimmen en duiken (× schermhoogte)
  lionMeters: 3,         // hoe lang Leeuwtje getekend wordt (m)
  lionMinScreen: 0.12,   // uitgezoomd blijft Leeuwtje minstens zo lang (deel van de schermhoogte): goed te zien, ook op een groot scherm
  lionFastShrink: 0.3,   // heel hard gaan (± 350 km/u): Leeuwtje wordt tot zoveel kleiner op het scherm
  lionDesign: 'stoerCartoon', // Leeuwtjes tekenstijl (lion-sketch2.js); 'klassiek' (lion.js) is de reserve
  lionRadius: 0.95,      // afstand van Leeuwtjes middelpunt tot zijn buik (m)
  rotateSpeed: 1.6,      // rad/s: hoe snel Leeuwtje hooguit kantelt met de pijltjes
  rotateAccel: 4,        // hoe vlot hij op draaisnelheid komt (laag = zwaarder, draait met aanloop)
  rotateDamp: 5,         // hoe vlot het draaien uitloopt als je loslaat
  pivotToWing: 0.5,      // draaipunt in de lucht: 0 = Leeuwtjes middelpunt, 1 = midden van de vlieger
  weathervane: 0.15,     // hoe sterk Leeuwtje vanzelf met de wind mee draait (laag = je houdt je hoek vast)
  liftScale: 2.6,        // lift van vliegers × dit (de getallen in de catalogus blijven vergelijkbaar)
  thinLoadPow: 0.5,      // in dunne lucht mag de lift ook minder hoog zijn (grens × dunheid^dit): genoeg om een duik op te vangen, niet om eindeloos door te zweven
  maxLoad: 2,            // lift trekt hooguit zoveel × de zwaartekracht: geen plotselinge zwiepen omhoog
  stallAngle: 0.42,      // rad: boven deze invalshoek neemt de lift af (overtrekken)
  inducedDrag: 0.02,     // extra weerstand als je schuin tegen de wind in hangt
  stallDrag: 0.01,       // extra weerstand per radiaal voorbij de overtrekhoek (je remt hard af)
  stallMaxBrake: 90,     // (m/s²) zo hard remmen schuin hangen en overtrekken hooguit af: snel, maar niet ineens stil
  cruiseDrag: 0.5,       // onder de topsnelheid van je vlieger: zoveel × de gewone luchtweerstand (je houdt je vaart)
  moonHeight: 5000,      // (m) daar hangt de onderkant van de maan: alleen met de Omega-supernova kom je er
  moonRadius: 6000,      // (m) de maan is reusachtig: van onderen zie je hem als een grijze, gebolde hemel
  thinAirHeight: 900,    // dunne lucht: op deze hoogte (m) geeft je vlieger nog de helft van zijn lift, op 2× zo hoog een vijfde
  // Duiken: hoe steiler je omlaag gaat, hoe minder luchtweerstand (× 1 − dit × steilte²). Recht omlaag kom je
  // zo flink boven de topsnelheid van je vlieger, schuin omlaag een beetje, en vlak vliegen verandert niet.
  diveCruiseCut: 0.5,    // van de gewone weerstand
  diveOverCut: 0.85,     // van de extra weerstand boven de topsnelheid
  oneshotOverCut: 0.65,  // zolang een eenmaler brandt: zoveel minder weerstand in het rood (boven de topsnelheid van je vlieger). Niet te stoppen, maar wel de hoogste topsnelheid
  // Geen raket: Leeuwtje kan een paar keer een luchtpufje geven (spatie), elk een klein duwtje vooruit
  puffs: { count: 3, push: 6, wait: 0.5 },
  // Sterren: hangen hoog in de lucht (tussen minH en maxH boven de grond), in groepjes op je pad.
  // Daarmee koop je outfits en sporen in de kledingkast (js/wardrobe.js). Puur voor de looks.
  // group = sterren per groepje, every = seconden tussen groepjes, lead = zoveel seconden vóór je uit,
  // spread = [min, max] hoe ver boven of onder je pad (deel van de beeldhoogte; nooit er recht op, je moet sturen), big = kans op een grote ster (bigValue waard)
  // sterren: een groepje per stuk afgelegde weg (gap: zoveel keer de breedte van het beeld, zodat er altijd ongeveer
  // evenveel in beeld zijn, minstens minGap m), net buiten beeld in je vliegrichting. Hoe hard je vliegt maakt niet uit
  // (sagSpeed: onder die snelheid rekenen we het doorzakken van je pad niet verder door, anders liggen ze diep onder je).
  stars: { minH: 300, maxH: 2500, group: [3, 5], gap: [0.45, 0.8], minGap: 50, sagSpeed: 10, spread: [0.12, 0.3], big: 0.15, bigValue: 5 },
  // dag, schemer en nacht volgens de echte klok (js/daynight.js): schemer vanaf dusk, nacht vanaf night tot dawn[0],
  // 's ochtends schemer tot dawn[1]. Uren als kommagetal (7.5 = half acht); blend = zoveel uur loopt het zacht in elkaar over.
  daylight: { dusk: 19, night: 21, dawn: [6, 7.5], blend: 0.25 },
  overDrag: 1.5,         // boven de topsnelheid (in het rood): weerstand groeit hard mee met (v/top)² − 1
  rampBase: 12,          // hoogte van de bovenkant van het schansblok (m)
  rampStartFlat: 3,      // Leeuwtje begint zoveel meter voor de rand van de vlakke bovenkant
  rampTopRadius: 7,      // straal (m) van de ronde rand tussen de bovenkant en de wand (zacht afgerond)
  rampStartPush: 1,      // zacht duwtje (m/s) waarmee hij bovenaan op gang komt
  rampKneeRadius: 12,    // straal van de bocht onderaan de wand (m): een zachte bocht (de schans wordt er niet hoger van)
  rampCurl: 1.8,         // hoe laat de kom omhoog krult (1 = gelijkmatig, hoger = vlakker en dan steil aan het eind)
  rampRunShare: 0.6,     // het vlakke lengte-deel is zo'n deel van de schanslengte
  rampAngle: 28,         // hoek (graden) van de rand aan het eind = waarmee je van de schans af schiet
  rampEfficiency: 0.6,    // deel van de valsnelheid dat overblijft (wrijving op de schans; de slee helpt)
  rampVisualBoost: 0.7,  // op de schans gaat Leeuwtje zichtbaar tot 70% sneller; loopt af naar 0 bij de rand (afsprongsnelheid blijft gelijk)
  rampRunAccel: 1.5,     // extra versnelling over de schanslengte (Leeuwtje zet zich af)
  rampLengthBoost: 0.3,  // (m/s) extra afsprongsnelheid per meter schanslengte boven de beginlengte, los opgeteld (niet onder de wortel), opgebouwd over de kom
  body: { bounce: 0.2, friction: 1.1, drag: 0.0022, landKeep: 0.7 }, // Leeuwtje zelf, zonder slee (na de schans); landKeep = hoeveel vaart je houdt bij een harde landing
  shakePx: 16,           // hoeveel pixels het scherm maximaal trilt bij een klap
  pileGrow: 0.06,        // zandhoop: zoveel meter hoger per meter die je over de grond schuift
  pileMax: 3,            // zo hoog (m) en je hebt jezelf ingegraven
  pileDrag: 9,           // remming van de zandhoop: hoogte × dit (m/s²)
  sea: { buoyancy: 3, drag: 2.6, depth: 150 }, // zee: opwaartse kracht (× zwaartekracht als hij helemaal onder is), waterweerstand (per seconde), diepte tot de bodem (m)
  stopSpeed: 0.6,        // onder deze snelheid op de grond is de vlucht klaar
  // afgeworpen lading: munten = hoogte × pay van de lading. Tot full m telt de hoogte helemaal, daarboven steeds minder
  // 600 m telt als 362, 2500 m als 895, 5000 m als 1390 (4 Omega-bollen vanaf 4250 m: ± 15.000). Anders werd hoog gooien (Omega) veel te veel geld.
  dropPay: { full: 150, exp: 0.635 },
  pay: { distance: 0.45, height: 0.6, speed: 0.6, duration: 6 }, // munten per meter / meter / km/u (getoonde km/u) / seconde in de lucht; eerste sprong ± 50 munten
  speedShown: 0.45,      // getoonde km/u = echte snelheid × 3,6 × dit: het spel voelt vlot, maar de getallen blijven klein
  coinValue: 2,
  saveKey: 'leeuwtje-leert-vliegen-v3',
};

// Mooie ronde prijzen: altijd 1, 1,5, 2, 2,5, 3, 3,5, 4, 5, 6 of 7,5 × een macht van 10.
// Meters worden zo: 10, 20, 35, 60, 100, 200, 400, 750, 1.500, 2.500, 5.000, 7.500
KH.nicePrice = (x) => {
  const p = Math.pow(10, Math.floor(Math.log10(x)));
  const m = [1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7.5, 10];
  let best = m[0];
  for (const v of m) if (Math.abs(x / p - v) < Math.abs(x / p - best)) best = v;
  return Math.round(best * p);
};

// ---------- Meters: stap voor stap upgraden (je kunt meerdere stappen tegelijk kopen) ----------
// value(i) = waarde bij stap i (0 = begin), cost(i) = prijs om van stap i naar i+1 te gaan.
// Prijzen lopen van de eerste prijs naar 10.000 voor de laatste stap. In het begin gaat het snel omhoog
// (15 → 60 → 200 → 500), aan het eind rustig (… 6.000 → 7.500 → 10.000).
KH.meterLastCost = 10000;
KH.meterCurve = 2.3; // hoger = goedkoper begin, lager = vlakker
KH.meterCost = (first, steps) => (i) => KH.nicePrice(first + (KH.meterLastCost - first) * Math.pow(i / (steps - 1), KH.meterCurve));
// Bouwtekeningen (Zwarte Markt): daarna heeft elke meter 'extra' stappen meer, die verder gaan dan het gewone
// maximum en flink duurder zijn (ongeveer 12.500 → 50.000 per stap).
KH.meterExtraCost = (cost, steps) => (i) => (i < steps ? cost(i) : KH.nicePrice(KH.meterLastCost + 40000 * Math.pow((i - steps + 1) / 6, 1.5)));
KH.meters = {
  length: {
    label: 'Schanslengte', icon: '📏', steps: 12, extra: 6, unit: 'm',
    desc: 'Een langere schans geeft Leeuwtje meer aanloop, dus meer snelheid bij het opstijgen.',
    value: (i) => 30 + 5 * i, // 12 stappen: 30 → 90 m (met bouwtekeningen tot 120 m)
    cost: KH.meterExtraCost(KH.meterCost(15, 12), 12), // 15 → 10.000
  },
  height: {
    label: 'Schanshoogte', icon: '⛰️', steps: 12, extra: 6, unit: 'm',
    desc: 'Hoe hoger de start, hoe harder Leeuwtje naar beneden suist.',
    value: (i) => 15 + (100 / 12) * i, // 15 → 115 m (met bouwtekeningen tot 165 m)
    cost: KH.meterExtraCost(KH.meterCost(18, 12), 12),
  },
  fuel: {
    label: 'Brandstof', icon: '⛽', steps: 12, extra: 6, unit: 's',
    desc: 'Hoe lang je raket kan branden.',
    value: (i) => (i <= 12 ? 2 + (10 / 12) * i : 12 + 1.25 * (i - 12)), // 2 → 12 s (met bouwtekeningen tot 19,5 s)
    cost: KH.meterExtraCost(KH.meterCost(22, 12), 12),
  },
};
// Hoeveel stappen een meter in dit spel heeft (met de Bouwtekeningen meer)
KH.meterSteps = (save, key) => KH.meters[key].steps + (KH.hasBonus(save, 'bouwtekening') ? KH.meters[key].extra || 0 : 0);
KH.meterOrder = ['length', 'height', 'fuel'];

// ---------- Catalogus: losse spullen om te kopen en te kiezen ----------
// look = hoe het getekend wordt (zie lion.js). Het eerste item heb je al.
KH.catalog = {
  // Sleeën in twee soorten: glijders (harder van de schans) en springers (schieten je aan het eind omhoog).
  sled: {
    label: 'Sleeën', icon: '🛷',
    sections: [
      { key: 'glide', one: 'Glijder', label: 'Glijders', icon: '⛷️', color: '#d0612d', how: 'Harder van de schans', own: ['boost'],
        desc: 'Gladde sleeën. Hoe beter de slee, hoe harder je van de schans zoeft: je begint je vlucht met veel meer vaart.' },
      { key: 'hop', one: 'Springer', label: 'Springers', icon: '🐸', color: '#3f8a4f', how: 'Schiet je omhoog', own: ['hop'],
        desc: 'Sleeën met een veer eronder. Aan het eind van de schans schiet de veer je omhoog: je vliegt meteen hoog de lucht in.' },
    ],
    stats: [
      { key: 'boost', label: 'Snelheid', better: 'high' },
      { key: 'hop', label: 'Sprong', better: 'high' },
    ],
    items: [
      { id: 'buik', name: 'Alleen je buik', cost: 0, boost: 1.0, hop: 0,
        desc: 'Gewoon op je buik de schans af. Het schuurt een beetje.', look: { type: 'none' } },
      // ---- glijders ----
      { id: 'schildpad', kind: 'glide', name: 'Schildpadschild', cost: 40, boost: 1.15, hop: 0,
        desc: 'Geleend van een oude schildpad. Hij wil hem wel terug.', look: { type: 'shell', color: '#5c7a35', spot: '#7d9c48' } },
      { id: 'schors', kind: 'glide', name: 'Boomschors-slee', cost: 100, boost: 1.3, hop: 0,
        desc: 'Glad van onderen: je glijdt al iets sneller de schans af.', look: { type: 'board', color: '#7b5a3a', dark: '#4f3823', curl: false } },
      { id: 'houten', kind: 'glide', name: 'Houten slee', cost: 250, boost: 1.5, hop: 0,
        desc: 'Een echte slee, met een krulletje voorop.', look: { type: 'board', color: '#b0793f', dark: '#7d532a', curl: true } },
      { id: 'kussen', kind: 'glide', name: 'Zoefkussen', cost: 600, boost: 1.75, hop: 0,
        desc: 'Een glimmend kussen dat lekker over het hout zoeft.', look: { type: 'cushion', color: '#f08bb0', dark: '#c45b85' } },
      { id: 'race', kind: 'glide', name: 'Raceslee', cost: 1500, boost: 2.0, hop: 0,
        desc: 'Rood, snel en gestroomlijnd.', look: { type: 'board', color: '#d7362b', dark: '#8f1f18', curl: true, stripe: '#ffffff' } },
      { id: 'raketslee', kind: 'glide', name: 'Raketslee', cost: 3500, boost: 2.4, hop: 0,
        desc: 'Glanzend metaal met vinnen. De snelste slee van de savanne.', look: { type: 'board', color: '#b9c3cc', dark: '#5d6670', curl: true, stripe: '#ffffff', fin: '#d7362b' } },
      // ---- springers (hop = hoeveel vaart omhoog (m/s) de veer je aan het eind van de schans geeft) ----
      { id: 'wip', kind: 'hop', name: 'Wipplankje', cost: 75, boost: 1.03, hop: 6,
        desc: 'Een plankje op een veertje. Wip!', look: { type: 'board', color: '#c9a070', dark: '#8a6a40', curl: false, spring: '#c9ced4' } },
      { id: 'lelieblad', kind: 'hop', name: 'Lelieblad', cost: 200, boost: 1.06, hop: 10,
        desc: 'Een groot waterlelieblad, geleend van de kikkers.', look: { type: 'cushion', color: '#5aa83f', dark: '#3e7a2a', spring: '#c9ced4' } },
      { id: 'kikker', kind: 'hop', name: 'Kikkerslee', cost: 500, boost: 1.1, hop: 14,
        desc: 'Springt als een kikker van de rand. Kwaak!', look: { type: 'board', color: '#3f9a4a', dark: '#26622c', curl: true, spring: '#c9ced4' } },
      { id: 'kangoeroe', kind: 'hop', name: 'Kangoeroeslee', cost: 1200, boost: 1.15, hop: 19,
        desc: 'Met de sprongkracht van een kangoeroe.', look: { type: 'board', color: '#c9823a', dark: '#8a5320', curl: true, stripe: '#f3e2cf', spring: '#c9ced4' } },
      { id: 'veerplank', kind: 'hop', name: 'Verenplank', cost: 3000, boost: 1.2, hop: 25,
        desc: 'Een metalen plank op dikke veren. BOING!', look: { type: 'board', color: '#8d99a6', dark: '#4e5660', curl: true, stripe: '#3a7ad9', spring: '#f5c03b' } },
      { id: 'lanceer', kind: 'hop', name: 'Lanceerslee', cost: 7500, boost: 1.25, hop: 32,
        desc: 'Een echte lanceerinstallatie onder je buik. Recht de lucht in!', look: { type: 'board', color: '#3a4fb8', dark: '#1f2c70', curl: true, stripe: '#ffd23f', fin: '#ffd23f', spring: '#e0482f' } },
    ],
  },
  // Vliegers in twee soorten: zwevers (veel lift, wat meer weerstand) en snelvliegers
  // (weinig lift, maar gestroomlijnd: drag < 0 maakt Leeuwtje zelf gladder).
  wings: {
    label: 'Vliegers', icon: '🪁',
    sections: [
      { key: 'glide', one: 'Zwever', label: 'Zwevers', icon: '☁️', color: '#4f8fc0', own: ['lift'],
        desc: 'Grote, bolle vliegers met veel lift. Je blijft lang hangen, ook als je langzaam gaat, maar ze remmen wat af.' },
      { key: 'speed', one: 'Snelvlieger', label: 'Snelvliegers', icon: '💨', color: '#d0612d', own: ['top'],
        desc: 'Smalle, scherpe vliegers. Weinig lift, maar Leeuwtje snijdt door de lucht en houdt zijn vaart. Top met een raket!' },
    ],
    stats: [
      { key: 'lift', label: 'Zweven', better: 'high' },
      { key: 'top', label: 'Snelheid', better: 'high' }, // topsnelheid: daarboven remt de lucht je hard af
    ],
    items: [
      { id: 'geen', name: 'Geen vlieger', cost: 0, lift: 0.006, drag: 0, top: 60,
        desc: 'Leeuwtje spreidt zijn pootjes. Dat helpt… een heel klein beetje.', look: { type: 'none' } },
      // ---- zwevers: elke volgende is op alles minstens zo goed ----
      { id: 'bladeren', kind: 'glide', name: 'Blad', cost: 50, lift: 0.018, drag: 0.001, top: 53,
        desc: 'Een groot blad strak over twee stokjes gespannen. Je eerste echte vlieger!', look: { type: 'glider', shape: 'leaf', skin: 'leaf', len: 52, color: '#69a03a', dark: '#3e6020' } },
      { id: 'palmblad', kind: 'glide', name: 'Palmblad', cost: 100, lift: 0.020, drag: 0.00095, top: 57,
        desc: 'Lange palmbladeren over een frame. Meer lift dan een gewoon blad.', look: { type: 'glider', shape: 'palm', skin: 'palm', len: 58, color: '#5aa83f', dark: '#2f6420' } },
      { id: 'krant', kind: 'glide', name: 'Krantendoos', cost: 200, lift: 0.022, drag: 0.0009, top: 60,
        desc: 'Een doosvlieger van oude kranten, netjes gevouwen en geplakt. Je kunt er onderweg nog in lezen.', look: { type: 'glider', shape: 'box', skin: 'paper', len: 62, color: '#ece7d8', dark: '#8a8578' } },
      { id: 'vlinder', kind: 'glide', name: 'Vlinder', cost: 400, lift: 0.026, drag: 0.0009, top: 70,
        desc: 'Beschilderd als een reuzenvlinder. Fladdert rustig door de lucht.', look: { type: 'glider', shape: 'butterfly', skin: 'butterfly', len: 68, color: '#f28c28', c2: '#3a2a1a' } },
      { id: 'libel', kind: 'glide', name: 'Paraplu', cost: 750, lift: 0.031, drag: 0.0008, top: 80,
        desc: 'Een grote paraplu met een krulhandvat. Houdt je droog én in de lucht.', look: { type: 'glider', shape: 'umbrella', skin: 'umbrella', len: 72, color: '#5ab0d8', light: '#f4eefc', dark: '#1f3a5a', c2: '#8a5a3a' } },
      { id: 'doek', kind: 'glide', name: 'Zeilboog', cost: 1500, lift: 0.036, drag: 0.0008, top: 95,
        desc: 'Een grote boog van gestreept zeildoek aan dunne lijntjes. Hangt als een wolk in de lucht.', look: { type: 'glider', shape: 'parafoil', skin: 'stripes', len: 78, color: '#e0482f', c1: '#e0482f', c2: '#f5c03b', dark: '#a8321f', tail: true, frame: '#8d99a6' } },
      { id: 'zijde', kind: 'glide', name: 'Zijden zeshoek', cost: 2500, lift: 0.042, drag: 0.0007, top: 110,
        desc: 'Een zeshoek van paarse zijde met wapperende linten. Je zweeft bijna vanzelf.', look: { type: 'glider', shape: 'rokkaku', skin: 'silk', len: 82, color: '#8a5ac8', c1: '#8a5ac8', c2: '#f4eefc', dark: '#5a3a8a', tail: true, frame: '#5a3a8a' } },
      { id: 'pelikaan', kind: 'glide', name: 'Wolk', cost: 4000, lift: 0.049, drag: 0.0007, top: 125,
        desc: 'Een echte wolk aan een touwtje. Zachter zweven kan niet.', look: { type: 'glider', shape: 'cloud', skin: 'cloud', len: 86, color: '#fbfbf7', dark: '#b8c4d0' } },
      { id: 'gier', kind: 'glide', name: 'Vliegend tapijt', cost: 7500, lift: 0.057, drag: 0.0006, top: 140,
        desc: 'Een vliegend tapijt uit een sprookje. Golft rustig mee en blijft urenlang hangen.', look: { type: 'glider', shape: 'carpet', skin: 'carpet', len: 92, color: '#b23a48', dark: '#6a1f2a', light: '#2a6f8a', c2: '#f5c03b' } },
      { id: 'albatros', kind: 'glide', name: 'Zeppelin', cost: 15000, lift: 0.066, drag: 0.0006, top: 160,
        desc: 'Een zilveren luchtschip met een gondeltje eronder. De grootste zwever die er is.', look: { type: 'glider', shape: 'zeppelin', skin: 'zeppelin', len: 100, color: '#c9ced4', dark: '#6e7680', c2: '#d7362b', tail: true } },
      // ---- snelvliegers: elke stap ± 9% minder luchtweerstand (en een hogere topsnelheid) ----
      { id: 'riet', kind: 'speed', name: 'Rietpijl', cost: 75, lift: 0.008, drag: -0.0001, top: 80,
        desc: 'Een smal ruitje van gevlochten riet. Weinig lift, maar je zoeft er lekker mee.', look: { type: 'glider', shape: 'diamond', dart: true, skin: 'reed', len: 44, color: '#d8c27a', dark: '#9c8442' } },
      { id: 'bamboepijl', kind: 'speed', name: 'Bamboepijl', cost: 150, lift: 0.009, drag: -0.0003, top: 95,
        desc: 'Latjes van gespleten bamboe in de vorm van een papieren vliegtuigje. Iets gladder dan riet.', look: { type: 'glider', shape: 'plane', dart: true, skin: 'bamboo', len: 48, color: '#b8c25a', dark: '#6d8f3a' } },
      { id: 'veren', kind: 'speed', name: 'Verenpijl', cost: 300, lift: 0.01, drag: -0.0005, top: 110,
        desc: 'Eén reusachtige witte veer, strak naar achteren gekamd. Mooi gestroomlijnd.', look: { type: 'glider', shape: 'feather', dart: true, skin: 'feather', len: 52, color: '#fbf8f2', dark: '#bdb4a6' } },
      { id: 'mus', kind: 'speed', name: 'Haai', cost: 600, lift: 0.011, drag: -0.0006, top: 130,
        desc: 'Een haai met een grote rugvin. Snijdt door de lucht zoals door het water.', look: { type: 'glider', shape: 'shark', dart: true, skin: 'shark', len: 55, color: '#7d8ea0', dark: '#4e5c6c', light: '#eef2f4', tail: true } },
      { id: 'zwaluw', kind: 'speed', name: 'Zwaluw', cost: 1000, lift: 0.012, drag: -0.0008, top: 150,
        desc: 'Donkerblauw met een gespleten staart, net als een zwaluw. Scheert razendsnel door de lucht.', look: { type: 'glider', shape: 'swallow', dart: true, skin: 'swallow', len: 58, color: '#27407a', dark: '#152548', light: '#f3e2cf', tail: true } },
      { id: 'spreeuw', kind: 'speed', name: 'Bliksemschicht', cost: 2000, lift: 0.013, drag: -0.0009, top: 180,
        desc: 'Een gele bliksemschicht. Zzzap! Weg is Leeuwtje.', look: { type: 'glider', shape: 'bolt', dart: true, skin: 'bolt', len: 60, color: '#ffd23f', dark: '#c98a10', tail: true } },
      { id: 'valk', kind: 'speed', name: 'Potlood', cost: 3500, lift: 0.014, drag: -0.001, top: 210,
        desc: 'Een reuzenpotlood, vlijmscherp geslepen. Met een raket erbij ben je niet te houden.', look: { type: 'glider', shape: 'pencil', dart: true, skin: 'pencil', len: 62, color: '#ffd23f', dark: '#c98a10', tail: true } },
      { id: 'havik', kind: 'speed', name: 'Zwaard', cost: 6000, lift: 0.015, drag: -0.0011, top: 250,
        desc: 'Een glimmend zwaard met een gouden gevest. Snijdt door de wind.', look: { type: 'glider', shape: 'sword', dart: true, skin: 'sword', len: 66, color: '#d8dee4', dark: '#8d99a6', light: '#f5c03b', tail: true } },
      { id: 'gierzwaluw', kind: 'speed', name: 'Schaduwflits', cost: 10000, lift: 0.016, drag: -0.0012, top: 300,
        desc: 'Een pikzwarte pijlpunt met een vlammenstreep en gloeiende punten. Je ziet hem alleen nog als een flits voorbij schieten.', look: { type: 'glider', shape: 'boomerang', dart: true, skin: 'boomerang', len: 70, color: '#2a2a30', dark: '#141418', light: '#ff7a1a', c2: '#ffd23f', tail: true, frame: '#3a3a40' } },
      { id: 'slechtvalk', kind: 'speed', name: 'Straaljager', cost: 20000, lift: 0.017, drag: -0.0013, top: 360,
        desc: 'Een echte straaljager met een cockpit. Sneller kan niet.', look: { type: 'glider', shape: 'jet', dart: true, skin: 'jet', len: 74, color: '#4a5a78', dark: '#26304a', light: '#f2efe6', c2: '#d7362b', tail: true, frame: '#5d6670' } },
    ],
  },
  // Raketten in drie soorten (kind): hoe je ze bedient met spatie.
  rocket: {
    label: 'Raketten', icon: '🚀',
    sections: [
      { key: 'hold', own: ['thrust'], one: 'Doorbrander', label: 'Doorbranders', icon: '🔥', color: '#d0612d', how: 'Spatie ingedrukt houden',
        desc: 'Houd spatie ingedrukt: hij brandt zolang je drukt. Loslaten is uit. Zo verdeel je je brandstof zelf.' },
      { key: 'oneshot', own: ['thrust'], one: 'Eenmaler', label: 'Eenmalers', icon: '💥', color: '#b8322a', how: 'Eén tik: brandt tot hij leeg is',
        desc: 'Tik op spatie en hij gaat af… en stopt pas als alles op is. Zolang hij brandt schiet je ver het rood in: niets gaat zo hard. Maar stoppen kan niet!' },
      { key: 'shots', own: ['thrust'], one: 'Knaller', label: 'Knallers', icon: '🎆', color: '#6a46a8', how: 'Elke tik: één knal',
        desc: 'Je brandstof zit in losse ladingen (vier, vijf of zes). Elke tik op spatie geeft één korte, keiharde duw. Tip: wacht met de volgende knal tot je wat vaart kwijt bent, anders remt de lucht je meteen weer af.' },
    ],
    stats: [
      { key: 'thrust', label: 'Kracht', better: 'high' },  // hoe hard hij duwt
      { key: 'push', label: 'Totale duw', better: 'high' }, // wat een volle tank echt oplevert; vergelijkt alle raketten met elkaar (KH.pushEfficiency)
    ],
    items: [
      { id: 'geen', name: 'Geen raket', cost: 0, thrust: 0, burn: 1,
        desc: 'Nog geen raket. Brandstof heb je dan ook niet nodig.', look: { type: 'none' } },
      // ---- doorbranders ----
      { id: 'limo', kind: 'hold', name: 'Limonaderaket', cost: 50, thrust: 6, burn: 1.6,
        desc: 'Een fles prik, flink geschud. Duim eraf en het spuit zolang je drukt!', look: { type: 'bottle', color: '#3f9a4a', label: 'LIM' } },
      { id: 'kokosnoot', kind: 'hold', name: 'Kokosnootraket', cost: 100, thrust: 7, burn: 1.4,
        desc: 'Een uitgeholde kokosnoot vol bruispoeder. Sterker dan limonade.', look: { type: 'coconut' } },
      { id: 'bamboe', kind: 'hold', name: 'Bamboeraket', cost: 200, thrust: 9, burn: 1.2,
        desc: 'Licht en hol: iets sterker dan een kokosnoot, en je brandstof gaat langer mee.', look: { type: 'bamboo' } },
      { id: 'ketel', kind: 'hold', name: 'Fluitketel', cost: 400, thrust: 16, burn: 0.85,
        desc: 'Een fluitende theeketel die stoom naar achteren blaast. Sterker en zuiniger dan bamboe.', look: { type: 'kettle', color: '#d7362b' } },
      { id: 'stoom', kind: 'hold', name: 'Stoomtrommel', cost: 1000, thrust: 21, burn: 0.8,
        desc: 'Een koperen stoomketel met een schoorsteentje. Puft je flink vooruit.', look: { type: 'boiler', color: '#c9823a' } },
      { id: 'straal', kind: 'hold', name: 'Straalmotor', cost: 2500, thrust: 28, burn: 0.75,
        desc: 'Een echte straalmotor met een ronddraaiende schoepen-waaier voorin. Sterk en betrouwbaar.', look: { type: 'turbofan', color: '#c9ced4', dark: '#6e7680' } },
      { id: 'komeet', kind: 'hold', name: 'Komeetmotor', cost: 6000, thrust: 38, burn: 0.7,
        desc: 'Een brok ijs uit de ruimte met een blauwe staart. Zo snel als een vallende ster.', look: { type: 'comet' } },
      // ---- eenmalers ----
      { id: 'ballon', kind: 'oneshot', name: 'Ballonraket', cost: 250, thrust: 9, burn: 0.9,
        desc: 'Een reuzenballon. Laat los en… pfrrrrrt! Hij blaast je vooruit tot hij leeg is.', look: { type: 'balloon', color: '#e0482f' } },
      { id: 'bruis', kind: 'oneshot', name: 'Brandblusser', cost: 600, thrust: 22, burn: 0.65,
        desc: 'Hendel in en… PSSSSJJ! Een wolk schuim spuit je vooruit, tot hij helemaal leeg is.', look: { type: 'extinguisher', color: '#d7362b' } },
      { id: 'vuurpijl', kind: 'oneshot', name: 'Vuurpijl', cost: 1000, thrust: 30, burn: 0.65,
        desc: 'Eén dikke vuurpijl. Aansteken en… fssssjt! Niet meer te stoppen.', look: { type: 'firework', n: 1 } },
      { id: 'vuurwerk', kind: 'oneshot', name: 'Vuurwerkpakket', cost: 2000, thrust: 39, burn: 0.65,
        desc: 'Drie vuurpijlen aan elkaar geknoopt. Eén keer aansteken en… sssst… BOEM, tot ze op zijn!', look: { type: 'firework' } },
      { id: 'vulkaan', kind: 'oneshot', name: 'Vulkaanraket', cost: 4000, thrust: 52, burn: 0.65,
        desc: 'Een echte kleine vulkaan op je rug. Eén keer aan en hij spuwt lava tot hij leeg is.', look: { type: 'volcano' } },
      { id: 'zon', kind: 'oneshot', name: 'Zonnevlam', cost: 10000, thrust: 71, burn: 0.65,
        desc: 'Een gloeiende straalmotor met naverbrander. De vlam is zo heet als de zon. Het felste wat er is.', look: { type: 'afterburner' } },
      // ---- knallers ----
      { id: 'klapper', kind: 'shots', name: 'Knalbonbons', cost: 200, thrust: 18, burn: 2.2, shots: 4,
        desc: 'Vier feestbonbons. Elke tik trek je er één open: PATS!', look: { type: 'crackers' } },
      { id: 'erwt', kind: 'shots', name: 'Knalerwten', cost: 500, thrust: 37, burn: 1.6, shots: 4,
        desc: 'Een peul met vier knalerwten. Elke tik: PANG! Een korte, harde duw vooruit.', look: { type: 'peas' } },
      { id: 'popcorn', kind: 'shots', name: 'Popcornknallers', cost: 1000, thrust: 48, burn: 1.5, shots: 5,
        desc: 'Een bak vol maïs die openploft. Pop, pop, pop, pop, POP!', look: { type: 'popcorn' } },
      { id: 'donder', kind: 'shots', name: 'Boksveer', cost: 2500, thrust: 64, burn: 1.4, shots: 5,
        desc: 'Een duveltje-uit-een-doosje met een bokshandschoen. Elke tik: BAM! Hij stoot je vooruit. Vijf keer.', look: { type: 'boxer', color: '#3a7ad9' } },
      { id: 'kogel', kind: 'shots', name: 'Kanonskogels', cost: 5000, thrust: 81, burn: 1.4, shots: 5,
        desc: 'Een piratenkanon op je rug. Elke tik: KABOEM!', look: { type: 'cannon' } },
      { id: 'onweer', kind: 'shots', name: 'Bliksembol', cost: 10000, thrust: 100, burn: 1.3, shots: 6,
        desc: 'Een teslaspoel met een bol vol bliksem. Zes knallen zo hard als de donder, met een flits erbij.', look: { type: 'plasma' } },
    ],
  },
  // Lading: het vierde vak. Doet iets leuks. Shift (of E) = lading gebruiken.
  payload: {
    label: 'Lading', icon: '🎒',
    sections: [
      { key: 'drop', one: 'Afwerpen', label: 'Afwerpen', icon: '🥥', color: '#7a5a2a', how: 'Shift of E: laten vallen',
        desc: 'Laat ze vallen voor munten: hoe hoger, hoe meer. Raak je een obstakel, dan krijgt dat een klap!' },
      { key: 'charm', one: 'Gelukspakje', label: 'Gelukspakjes', icon: '🍀', color: '#3f8a4f', how: 'Werkt vanzelf',
        desc: 'Gaan mee in je rugzak en helpen je vanzelf een handje.' },
      { key: 'trick', one: 'Trucje', label: 'Trucjes', icon: '🎩', color: '#6a46a8', how: 'Shift of E op het goede moment',
        desc: 'Bewaar ze voor het goede moment en druk dan op Shift.' },
      { key: 'boom', one: 'Springlading', label: 'Springladingen', icon: '💣', color: '#b8322a', how: 'Ontploft vanzelf bij een botsing',
        desc: 'Knal je tegen een obstakel, dan gaat er één af: KABOEM! Dat geeft het obstakel een flinke extra klap.' },
    ],
    stats: [
      { key: 'power', label: 'Effect', better: 'high' },
    ],
    items: [
      { id: 'geen', name: 'Geen lading', cost: 0, power: 0,
        desc: 'Lekker licht: niks mee.', look: { type: 'none' } },
      // ---- afwerpen (count = aantal, pay = munten per meter valhoogte, dmg = schade op een obstakel) ----
      // Duurder is altijd beter: alles bij elkaar meer munten (count × pay) én meer schade (count × dmg).
      { id: 'kokos', kind: 'drop', name: 'Kokosnoten', cost: 75, power: 2, count: 3, pay: 0.4, dmg: 150,
        does: 'Drie noten om te laten vallen.', desc: 'Drie kokosnoten in een netje.', look: { type: 'net', fruit: 'coconut' } },
      { id: 'pinda', kind: 'drop', name: 'Zak pinda\'s', cost: 400, power: 3, count: 6, pay: 0.35, dmg: 80,
        does: 'Zes kleine zakjes: lekker vaak laten vallen.', desc: 'Klein en licht, dus je kunt er veel laten vallen.', look: { type: 'net', fruit: 'peanut' } },
      { id: 'ananas', kind: 'drop', name: 'Ananassen', cost: 750, power: 4, count: 3, pay: 0.9, dmg: 250,
        does: 'Drie stekelige ananassen. Meer munten dan noten.', desc: 'Au, die stekels! Obstakels vinden het ook niet leuk.', look: { type: 'net', fruit: 'pineapple' } },
      { id: 'meloen', kind: 'drop', name: 'Watermeloenen', cost: 1500, power: 6, count: 2, pay: 1.8, dmg: 500,
        does: 'Twee zware meloenen: veel munten en een harde klap.', desc: 'SPLETS! Ze slaan obstakels aan gort.', look: { type: 'net', fruit: 'melon' } },
      { id: 'ei', kind: 'drop', name: 'Struisvogeleieren', cost: 3000, power: 7, count: 4, pay: 1.2, dmg: 350,
        does: 'Vier reuzeneieren. Veel munten per ei.', desc: 'Geleend van een struisvogel. Niet vertellen.', look: { type: 'net', fruit: 'egg' } },
      { id: 'pompoen', kind: 'drop', name: 'Reuzenpompoen', cost: 6000, power: 9, count: 1, pay: 7, dmg: 2000,
        does: 'Eén loodzware pompoen. Superveel munten en een enorme klap.', desc: 'De grootste pompoen van de savanne. Mik goed!', look: { type: 'net', fruit: 'pumpkin' } },
      // ---- gelukspakjes ----
      { id: 'buidel', kind: 'charm', name: 'Muntenbuidel', cost: 100, power: 3, effect: 'coins',
        does: 'Muntjes zijn dubbel zoveel waard.', desc: 'Een buideltje waar munten in verdubbelen.', look: { type: 'purse' } },
      { id: 'fluit', kind: 'charm', name: 'Vogelfluitje', cost: 500, power: 4, effect: 'birds',
        does: 'Veel meer vogels die je een zetje geven.', desc: 'Fluit en de vogels komen.', look: { type: 'whistle' } },
      { id: 'pomp', kind: 'charm', name: 'Ballonpomp', cost: 1000, power: 5, effect: 'balloons',
        does: 'Meer ballonnen, en ze duwen je harder omhoog.', desc: 'Pomp, pomp, pomp… plop!', look: { type: 'pump' } },
      { id: 'klaver', kind: 'charm', name: 'Klavertje vier', cost: 2000, power: 6, effect: 'luck',
        does: 'Veel meer muntjes in de lucht.', desc: 'Brengt geluk: overal zweven ineens muntjes.', look: { type: 'clover' } },
      { id: 'schatkist', kind: 'charm', name: 'Gouden buidel', cost: 3000, power: 7, effect: 'coins4',
        does: 'Muntjes zijn vier keer zoveel waard.', desc: 'Een buideltje van puur goud. Elk muntje dat erin valt, wordt er vier.', look: { type: 'purse', color: '#c9932a', label: '×4' } },
      { id: 'goudveer', kind: 'charm', name: 'Gouden veer', cost: 7500, power: 9, effect: 'float',
        does: 'Leeuwtje valt minder hard: alles zweeft beter.', desc: 'Een veer van een gouden vogel. Je voelt je zo licht als lucht.', look: { type: 'goldfeather' } },
      // ---- trucjes ----
      { id: 'veer', kind: 'trick', name: 'Springveer', cost: 300, power: 3, count: 1, effect: 'jump', jump: 22,
        does: 'Eén grote sprong omhoog, ook vanaf de grond.', desc: 'Boing!', look: { type: 'spring' } },
      { id: 'parachute', kind: 'trick', name: 'Parachute', cost: 600, power: 4, count: 1, effect: 'chute',
        does: 'Even heel langzaam vallen.', desc: 'Klapt open en houdt je een paar tellen hoog.', look: { type: 'chute' } },
      { id: 'windzak', kind: 'trick', name: 'Windzak', cost: 1500, power: 5, count: 1, effect: 'gust',
        does: 'Eén windvlaag die je vooruit blaast.', desc: 'Een zak vol opgevangen storm.', look: { type: 'windbag' } },
      { id: 'snoep', kind: 'trick', name: 'Turbosnoepje', cost: 2500, power: 6, count: 1, effect: 'turbo',
        does: 'Een paar tellen supersnel.', desc: 'Eén hapje en Leeuwtje schiet ervandoor.', look: { type: 'candy' } },
      { id: 'dubbelveer', kind: 'trick', name: 'Dubbele veer', cost: 4000, power: 7, count: 2, effect: 'jump', jump: 24,
        does: 'Twee grote sprongen omhoog.', desc: 'Boing… BOING!', look: { type: 'spring', n: 2, color: '#3a7ad9' } },
      { id: 'superveer', kind: 'trick', name: 'Superveer', cost: 7500, power: 9, count: 3, effect: 'jump', jump: 28,
        does: 'Drie enorme sprongen omhoog.', desc: 'De sterkste veer die er is.', look: { type: 'spring', n: 3, color: '#f5c03b' } },
      // ---- springladingen (count = aantal, blast = extra schade op het obstakel waar je tegenaan knalt) ----
      { id: 'rotjes', kind: 'boom', name: 'Rotjes', cost: 300, power: 3, count: 2, blast: 150,
        does: 'Twee bosjes rotjes: bij elke botsing eentje erbij.', desc: 'Klein, maar ze knallen lekker.', look: { type: 'boom', style: 'rotje' } },
      { id: 'kruitvat', kind: 'boom', name: 'Kruitvaatje', cost: 1000, power: 5, count: 1, blast: 500,
        does: 'Eén vaatje buskruit: één flinke knal.', desc: 'Een houten vaatje vol zwart poeder. Niet mee roken.', look: { type: 'boom', style: 'vat' } },
      { id: 'dynamiet', kind: 'boom', name: 'Dynamiet', cost: 2500, power: 6, count: 2, blast: 700,
        does: 'Twee bundels dynamiet: twee keer een harde klap.', desc: 'Rode staven met een lang lontje. BOEM!', look: { type: 'boom', style: 'dynamiet' } },
      { id: 'springkist', kind: 'boom', name: 'Springstofkist', cost: 5000, power: 8, count: 1, blast: 2000,
        does: 'Eén zware kist: een enorme ontploffing.', desc: 'Op de kist staat GEVAAR. Dat klopt.', look: { type: 'boom', style: 'kist' } },
      { id: 'kanonbom', kind: 'boom', name: 'Kanonsbommen', cost: 10000, power: 9, count: 2, blast: 2500,
        does: 'Twee ronde bommen: twee megaknallen.', desc: 'Zwart, rond en met een sissend lontje. Zelfs een vuurtoren schrikt ervan.', look: { type: 'boom', style: 'bom' } },
    ],
  },
};
// Totale duw van een raket: kracht × hoe lang een tank meegaat. Bij gelijke prijs is die per soort ongeveer gelijk;
// het verschil zit in hoe je hem gebruikt (vasthouden, één keer aan, of losse knallen).
// ---------- Omega: de allerbeste spullen, één per soort. Pas te koop als je de Omega-catalogus hebt (Zwarte Markt). ----------
// Ze hangen achteraan hun soort in de catalogus. look.omega = hypertechnologisch getekend (gear-ink.js).
KH.omegaItems = {
  sled: [
    { id: 'omegaglijder', kind: 'glide', name: 'Omega-zweefplank', cost: 15000, boost: 2.9, hop: 0,
      desc: 'Een zwevende plank op twee straalkussens. Raakt de schans niet eens: je schiet eraf als een komeet.', look: { type: 'omega', omega: true, style: 'glide' } },
    { id: 'omegaspringer', kind: 'hop', name: 'Omega-katapult', cost: 20000, boost: 1.35, hop: 40,
      desc: 'Twee magnetische zuigers vol opgeslagen energie. Aan de rand: KLANG, je wordt de lucht in geschoten.', look: { type: 'omega', omega: true, style: 'hop' } },
  ],
  wings: [
    { id: 'omegazwever', kind: 'glide', name: 'Omega-zonnezeil', cost: 40000, lift: 0.078, drag: 0.0005, top: 185,
      desc: 'Een zeil van gloeiend licht tussen titanium ribben. Draagt je alsof de lucht van stroop is.', look: { type: 'glider', omega: true, shape: 'omegaGlide', skin: 'omega', len: 96, frame: '#3a4366', tail: true } },
    { id: 'omegasnel', kind: 'speed', name: 'Omega-straalpijl', cost: 50000, lift: 0.018, drag: -0.0015, top: 430,
      desc: 'Een naald van zwart titanium met neonranden. Breekt de geluidsmuur zonder er iets van te merken.', look: { type: 'glider', omega: true, shape: 'omegaSpeed', dart: true, skin: 'omega', len: 76, frame: '#3a4366', tail: true } },
  ],
  rocket: [
    { id: 'omegareactor', kind: 'hold', name: 'Omega-reactor', cost: 20000, thrust: 54, burn: 0.62,
      desc: 'Een kernfusiereactor met een gloeiende kern. Spuit een blauwe plasmastraal zolang je drukt, en is superzuinig.', look: { type: 'omegaHold', omega: true } },
    { id: 'omeganova', kind: 'oneshot', name: 'Omega-supernova', cost: 30000, thrust: 95, burn: 0.62,
      desc: 'Een gevangen sterretje in een kooi. Eén tik en hij ontploft naar achteren, tot de ster op is.', look: { type: 'omegaOne', omega: true } },
    { id: 'omegapuls', kind: 'shots', name: 'Omega-pulskanon', cost: 30000, thrust: 130, burn: 1.2, shots: 6,
      desc: 'Een railkanon met zes geladen cellen. Elke tik: een schokgolf die je vooruit lanceert.', look: { type: 'omegaShots', omega: true } },
  ],
  payload: [
    { id: 'omegabollen', kind: 'drop', name: 'Omega-bollen', cost: 15000, power: 10, count: 3, pay: 3, dmg: 2000,
      does: 'Drie gloeiende energiebollen: heel veel munten en een gigantische klap.', desc: 'Bollen vol gevangen bliksem. Niet schudden.', look: { type: 'net', fruit: 'omega', omega: true } },
    { id: 'omegakristal', kind: 'charm', name: 'Omega-kristal', cost: 20000, power: 10, effect: 'omega',
      does: 'Alles tegelijk: muntjes vier keer zoveel waard, meer muntjes, vogels en ballonnen, en je zweeft beter.', desc: 'Een zwevend kristal dat alle geluk van de wereld opzuigt.', look: { type: 'omegaCharm', omega: true } },
    { id: 'omegasprong', kind: 'trick', name: 'Omega-sprongschijf', cost: 20000, power: 10, count: 4, effect: 'jump', jump: 32,
      does: 'Vier gigantische sprongen omhoog, ook vanaf de grond.', desc: 'Een antizwaartekrachtschijf. Druk en de aarde duwt je weg.', look: { type: 'omegaTrick', omega: true } },
    { id: 'omegabom', kind: 'boom', name: 'Omega-implosiebom', cost: 25000, power: 10, count: 3, blast: 3500,
      does: 'Drie implosiebommen: bij elke botsing een verwoestende klap.', desc: 'Zuigt eerst alles naar binnen… en dan KABLAM.', look: { type: 'omegaBoom', omega: true } },
  ],
};
// ---------- Maanspullen: geheim, in Apollo-stijl. Je ziet ze pas in de catalogus als je één keer op de maan bent geland ----------
// (medaille 'maan'). Beter dan de gewone spullen, minder goed dan Omega. Draag je er één, dan heeft Leeuwtje een ruimtepak aan.
// look.moon = getekend in js/moon-gear.js. Ze staan in de catalogus tussen de gewone spullen en de Omega-spullen.
KH.moonItems = {
  sled: [
    { id: 'maanwagen', kind: 'glide', name: 'Maanwagentje', cost: 9000, boost: 2.65, hop: 0,
      desc: 'Een opvouwbaar karretje met gaaswielen en een schotelantenne, zoals de astronauten over de maan reden.', look: { type: 'rover', moon: true } },
    { id: 'maanlander', kind: 'hop', name: 'Maanlander', cost: 12000, boost: 1.3, hop: 36,
      desc: 'Het onderstel van een echte maanlander: goudfolie en vier verende poten. Aan de rand: veren en wegwezen!', look: { type: 'lander', moon: true } },
  ],
  wings: [
    { id: 'maanparachute', kind: 'glide', name: 'Landingsparachutes', cost: 25000, lift: 0.072, drag: 0.00055, top: 172,
      desc: 'Drie rood-witte parachutes, net als bij een ruimtecapsule die terugkomt. Je zakt heel, heel rustig.', look: { type: 'glider', moon: true, shape: 'moonChutes', skin: 'apollo', len: 98, frame: '#8d99a6' } },
    { id: 'maancapsule', kind: 'speed', name: 'Ruimtecapsule', cost: 30000, lift: 0.0175, drag: -0.0014, top: 395,
      desc: 'Een kegelvormige capsule met een hitteschild. Gemaakt om door de dampkring te suizen.', look: { type: 'glider', moon: true, shape: 'moonCapsule', dart: true, skin: 'apollo', len: 74, frame: '#8d99a6', tail: true } },
  ],
  rocket: [
    { id: 'landermotor', kind: 'hold', name: 'Maanlandermotor', cost: 14000, thrust: 46, burn: 0.66,
      desc: 'De motor waarmee je zachtjes op de maan landt. In goudfolie gewikkeld en lekker zuinig.', look: { type: 'moonEngine', moon: true } },
    { id: 'saturnus', kind: 'oneshot', name: 'Saturnusraket', cost: 22000, thrust: 82, burn: 0.63,
      desc: 'Een witte reuzenraket met zwarte blokjes. Eén keer aan en hij brult tot hij leeg is.', look: { type: 'saturn', moon: true } },
    { id: 'redtoren', kind: 'shots', name: 'Ontsnappingstoren', cost: 22000, thrust: 115, burn: 1.25, shots: 6,
      desc: 'Het torentje bovenop een maanraket, met schuine straalpijpjes. Elke tik: WHOESJ, een stoot vooruit.', look: { type: 'escapeTower', moon: true } },
  ],
  payload: [
    { id: 'maanstenen', kind: 'drop', name: 'Maanstenen', cost: 10000, power: 10, count: 3, pay: 2.4, dmg: 1200,
      does: 'Drie zware maanstenen: veel munten en een flinke klap.', desc: 'Echte stenen van de maan, vol kratertjes. Zwaarder dan ze eruitzien.', look: { type: 'net', fruit: 'moonrock', moon: true } },
    { id: 'maanvlag', kind: 'charm', name: 'Maanvlag', cost: 12000, power: 10, effect: 'maan',
      does: 'Muntjes zijn vier keer zoveel waard, en je zweeft beter, alsof er minder zwaartekracht is.', desc: 'Een vlaggetje met een leeuwenpootje erop. Leeuwtje was hier!', look: { type: 'moonFlag', moon: true } },
    { id: 'maanlaarzen', kind: 'trick', name: 'Maanlaarzen', cost: 12000, power: 10, count: 3, effect: 'jump', jump: 30,
      does: 'Drie reuzensprongen omhoog, ook vanaf de grond.', desc: 'Dikke laarzen met ribbelzolen. Hop… hoooop… zoals op de maan.', look: { type: 'moonBoots', moon: true } },
    { id: 'brandstoftank', kind: 'boom', name: 'Brandstoftanks', cost: 15000, power: 10, count: 2, blast: 3000,
      does: 'Twee oude raket-tanks: bij elke botsing een gigantische klap.', desc: 'Afgeworpen rakettrappen, nog met een restje brandstof. Pas op!', look: { type: 'moonTank', moon: true } },
  ],
};
for (const [cat, list] of Object.entries(KH.moonItems)) for (const it of list) KH.catalog[cat].items.push({ ...it, moon: true });
// Maanspullen zie je pas als je één keer op de maan bent geland (ook in oude spellen: de medaille staat in je save)
KH.moonUnlocked = (save) => !!(save && save.medals && save.medals.maan);
for (const [cat, list] of Object.entries(KH.omegaItems)) for (const it of list) KH.catalog[cat].items.push({ ...it, omega: true });
// Hoeveel van de duw je echt gebruikt (gemeten met gesimuleerde vluchten): boven de topsnelheid van je vlieger remt de
// lucht je hard af. Een doorbrander kun je doseren; knallers bijna (wacht tussen de knallen); een eenmaler brandt
// in één keer door en jaagt je ver boven je topsnelheid, dus daar gaat een groot deel verloren. Daarom zijn eenmalers zuiniger.
KH.pushEfficiency = { hold: 1, shots: 0.85, oneshot: 0.6 };
for (const it of KH.catalog.rocket.items) it.push = it.thrust ? Math.round((it.thrust / it.burn) * (KH.pushEfficiency[it.kind] || 1)) : 0;
// Bij welke soort (sectie) hoort een item? Items zonder soort (zoals "geen") staan in de eerste.
KH.sections = (cat) => {
  const c = KH.catalog[cat];
  if (!c.sections) c._oneSection = c._oneSection || [{ key: null, label: c.label }]; // altijd hetzelfde object
  return c.sections || c._oneSection;
};
KH.sectionOf = (cat, it) => {
  const secs = KH.sections(cat);
  return secs.find((s) => s.key === it.kind) || secs[0];
};
KH.catalogOrder = ['sled', 'wings', 'rocket', 'payload'];

// Obstakels: x-positie (m), hoogte (m), breedte (m), levenspunten en bonus.
// Elke botsing doet schade (meer snelheid = meer schade); de schade blijft over de dagen heen staan.
// Kapot = bonus en je vliegt erdoorheen. De volgende dag staat er weer een nieuwe.
// Je kunt er ook gewoon overheen vliegen.
KH.obstacles = [
  { id: 'termiet', name: 'Termietenheuvel', x: 600, height: 30, width: 16, hp: 500, bonus: 250 },
  { id: 'baobab', name: 'Reuzenbaobab', x: 1300, height: 45, width: 22, hp: 1000, bonus: 500 },
  { id: 'rotsmuur', name: 'Rotsmuur', x: 2200, height: 110, width: 40, hp: 2500, bonus: 1200 },
  { id: 'palm', name: 'Reuzenpalm', x: 3600, height: 80, width: 14, hp: 4000, bonus: 2000 },
  { id: 'vuurtoren', name: 'Vuurtoren', x: 5500, height: 160, width: 26, hp: 8000, bonus: 4000 },
  // voorbij de vuurtoren, op zee: alleen met de beste spullen (en schade die over de dagen blijft staan)
  { id: 'piratenschip', name: 'Piratenschip', het: true, x: 7500, height: 75, width: 46, hp: 12000, bonus: 6000 },
  // IJsberg en IJspaleis zijn torenhoog (eerst 100 en 110 m): je vloog er te makkelijk overheen
  { id: 'ijsberg', name: 'IJsberg', x: 9000, height: 300, width: 150, hp: 18000, bonus: 9000 },
  { id: 'ijspaleis', name: 'IJspaleis', het: true, x: 11500, height: 400, width: 260, hp: 26000, bonus: 13000 },
  // Geheime obstakels (secret) achter het IJspaleis. Ze staan er altijd, maar komen pas op het vliegplan als je alle
  // gewone obstakels een keer gesloopt hebt én dit obstakel al eens tegengekomen bent (KH.obstacleOnPlan in save.js).
  // Basaltkolom en Reuzengeiser staan op de geiservlakte, de Lavavulkaan in het lavaland.
  // Sinds 2.11.0 verder weg (eerst 13.800, 15.800 en 18.300 m): na het IJspaleis eerst een flink stuk geiservlakte.
  // De Reuzengeiser heet nog 'trol' (dat was eerst een Slapende trol): zo blijven schade en medaille in oude spellen staan.
  { id: 'basalt', name: 'Basaltkolom', secret: true, x: 15000, height: 210, width: 130, hp: 34000, bonus: 17000 },
  { id: 'trol', name: 'Reuzengeiser', secret: true, x: 17500, height: 170, width: 200, hp: 45000, bonus: 22000 },
  { id: 'vulkaan', name: 'Lavavulkaan', secret: true, x: 20500, height: 520, width: 460, hp: 60000, bonus: 30000 },
];
// Bovenrand die de tekening volgt (zonder: een platte rechthoek van ob.height). top = [[u, v], …]: u = plek t.o.v.
// het midden in breedtes (−0,5 = voorkant), v = hoogte in delen van ob.height. Zo bots je niet tegen lege lucht
// boven een lage muur of een schuine ijshelling, en kun je tussen de torens van het IJspaleis door.
{
  const berg = KH.obstacles.find((o) => o.id === 'ijsberg');
  // dezelfde punten als de tekening (drawIceberg in draw.js)
  berg.top = [[-0.62, 0], [-0.58, 0.32], [-0.46, 0.5], [-0.34, 0.56], [-0.24, 0.82], [-0.08, 0.9], [0.02, 1.0], [0.14, 0.86], [0.26, 0.88], [0.36, 0.62], [0.5, 0.55], [0.6, 0.3], [0.66, 0]];
  // het IJspaleis (drawIcePalace): muur met kantelen, links een torentje met spits, in het midden de hoge toren
  // met spits, rechts een torentje met kantelen. De spitsen zijn zo hoog als een deel van de breedte, vandaar r.
  const pal = KH.obstacles.find((o) => o.id === 'ijspaleis'), r = pal.width / pal.height, b = 0.04;
  const wall = b + 0.32 + 0.048 * r, e = 0.0001;
  pal.top = [[-0.544, b + 0.6], [-0.42, b + 0.6 + 0.26 * r], [-0.296, b + 0.6], [-0.296 + e, wall], [-0.149, wall], [-0.149 + e, b + 0.74],
    [0, Math.min(1, b + 0.74 + 0.312 * r)], [0.149 - e, b + 0.74], [0.149, wall], [0.32 - e, wall], [0.32, b + 0.52 + 0.036 * r], [0.52, b + 0.52 + 0.036 * r]];
  // Basaltkolom (drawBasalt): zeshoekige zuilen naast elkaar, als orgelpijpen. Zuil: [midden, breedte, hoogte] in
  // delen van de breedte en hoogte van het obstakel. De bovenrand loopt trapsgewijs over de zuilen.
  KH.basaltColumns = [0.34, 0.52, 0.7, 0.9, 1, 0.82, 0.6, 0.42].map((v, i) => [-0.42 + i * 0.12, 0.12, v]);
  {
    const top = [], e = 0.0001;
    for (const [c, w, v] of KH.basaltColumns) top.push([c - w / 2 + e, v], [c + w / 2, v]);
    KH.obstacles.find((o) => o.id === 'basalt').top = top;
  }
  // Reuzengeiser (drawGiantGeyser): een kalkheuvel met trapjes (terrassen met warme badjes), bovenop een krater.
  // [u, v] zoals hierboven; de bovenrand en de tekening gebruiken dezelfde punten.
  KH.geyserTop = [[-0.5, 0], [-0.44, 0.22], [-0.36, 0.25], [-0.31, 0.48], [-0.23, 0.51], [-0.18, 0.74], [-0.11, 0.77], [-0.07, 1],
    [-0.04, 0.93], [0.04, 0.93], [0.07, 1], [0.11, 0.77], [0.18, 0.74], [0.23, 0.51], [0.31, 0.48], [0.36, 0.25], [0.44, 0.22], [0.5, 0]];
  KH.obstacles.find((o) => o.id === 'trol').top = KH.geyserTop;
  // Lavavulkaan (drawLavaVolcano): een brede kegel met een kratertje bovenop
  KH.obstacles.find((o) => o.id === 'vulkaan').top = [[-0.5, 0], [-0.3, 0.42], [-0.1, 0.94], [-0.06, 1], [-0.03, 0.9], [0.03, 0.9],
    [0.06, 1], [0.1, 0.94], [0.3, 0.42], [0.5, 0]];
}
// De Reuzengeiser spuit om de zoveel tellen (period) een hoge straal water uit zijn krater, een tijdje lang (erupt).
// Vlieg je door de straal, dan schiet hij je omhoog (push, × hoe hard hij spuit), één keer per vlucht.
// height = hoe hoog de straal boven de krater komt (m), width = hoe breed (deel van de breedte van de geiser).
KH.giantGeyser = { period: 7, erupt: 2.8, height: 260, width: 0.15, push: 40 };
// hoe hard de Reuzengeiser spuit op tijdstip t (s in de vlucht): 0 = stil, 1 = op zijn hoogst
KH.geyserJet = (t) => {
  const G = KH.giantGeyser, ph = ((t % G.period) + G.period) % G.period;
  if (ph >= G.erupt) return 0;
  const u = ph / G.erupt;
  return Math.max(0, Math.min(1, u / 0.15, (1 - u) / 0.3));
};
// hoe hoog obstakel ob is op plek x (m)
KH.obstacleTop = (ob, x) => {
  const p = ob.top;
  if (!p) return ob.height;
  const u = (x - ob.x) / ob.width;
  if (u <= p[0][0]) return p[0][1] * ob.height;
  for (let i = 1; i < p.length; i++) {
    if (u <= p[i][0]) {
      const [u0, v0] = p[i - 1], [u1, v1] = p[i];
      return (v0 + ((u - u0) / (u1 - u0)) * (v1 - v0)) * ob.height;
    }
  }
  return p[p.length - 1][1] * ob.height;
};
// ---------- Extraatjes (js/extras.js) ----------
// Dieren onderweg: in welk gebied (zone-key), kans per stuk van 120 m, en wat ze doen.
KH.animals = {
  giraf: { zones: ['savanne'], chance: 0.22, text: 'Kopje van de giraf!' },
  olifant: { zones: ['oase'], chance: 0.3, text: 'Olifantendouche!' },
  flamingo: { zones: ['oase'], chance: 0.3, text: 'Flamingo\'s!' },
  dolfijn: { zones: ['zee'], chance: 0.35, text: 'Dolfijnenduwtje!' },
  walvis: { zones: ['zee', 'ijs'], chance: 0.22, text: 'Walvisfontein!' },
  neushoorn: { zones: ['savanne'], chance: 0.15, text: 'Neushoornduw!' },
  aap: { zones: ['savanne', 'oase'], chance: 0.15, text: 'Apenslinger!' },
  pinguin: { zones: ['ijs'], chance: 0.3, text: 'Pinguïnglijbaan!' },
  zeehond: { zones: ['ijs'], chance: 0.3, text: 'Zeehondenkopje!' },
};
// Hoe vol het met dieren staat op plek x (deel van de stukken van 120 m waar er één mag staan). Op de ijszee
// iets minder, en voorbij het IJspaleis steeds minder: daar kon je anders van dier naar dier eeuwig blijven vliegen.
KH.animalDensity = (x) => {
  if (x < 8000) return 1;
  if (x < 11700) return 0.6;
  return Math.max(0.06, 0.25 - ((x - 11700) / 6000) * 0.19); // 25% vlak achter het paleis, 6% vanaf 17,7 km
};
// welke soorten dieren je in deze vlucht hielpen
KH.animalKinds = (stats) => Object.keys(stats.animals || {});
// Raketcombo's: een raket en een vlieger die bij elkaar passen. Iets meer duw en een eigen spoor.
// shape = vorm van het spoor (extras.js), colors = kleuren, g = zwaartekracht op het spoor, grow = groeit (rook).
KH.comboBoost = 0.1;
KH.combos = [
  { id: 'vlinderprik', name: 'Vlinderprik', rocket: 'limo', wings: 'vlinder', shape: 'heart', colors: ['#ff8fc8', '#ffd23f', '#b58cff'] },
  { id: 'tropen', name: 'Tropenstorm', rocket: 'kokosnoot', wings: 'palmblad', shape: 'leaf', colors: ['#4f8a2a', '#7cc443', '#ff5a8a'] },
  { id: 'bamboebos', name: 'Bamboebos', rocket: 'bamboe', wings: 'bamboepijl', shape: 'leaf', colors: ['#7cb342', '#b8c25a', '#5d8f2a'] },
  { id: 'moestuin', name: 'Moestuin', rocket: 'erwt', wings: 'bladeren', shape: 'leaf', colors: ['#7cb342', '#a5d65a', '#e0482f'] },
  { id: 'regenbui', name: 'Regenbui', rocket: 'ketel', wings: 'libel', shape: 'drop', colors: ['#5ab0d8', '#9fd8f0', '#3f86c0'], g: 9 },
  { id: 'bioscoop', name: 'Bioscoop', rocket: 'popcorn', wings: 'krant', shape: 'star', colors: ['#fff3c4', '#ffd23f', '#ffffff'] },
  { id: 'kermis', name: 'Kermis', rocket: 'ballon', wings: 'gier', shape: 'star', colors: ['#d7362b', '#3a7ad9', '#f5c03b', '#8a5ac8', '#3f9a4a'] },
  { id: 'stoomzeppelin', name: 'Stoomzeppelin', rocket: 'stoom', wings: 'albatros', colors: ['rgba(255,255,255,0.9)', 'rgba(232,232,232,0.9)'], grow: 2.2, size: [0.5, 0.9], g: -2 },
  { id: 'luchtshow', name: 'Luchtshow', rocket: 'straal', wings: 'slechtvalk', colors: ['#d7362b', '#ffffff', '#3a7ad9'], grow: 1.8, size: [0.4, 0.6], g: 0 },
  { id: 'piraat', name: 'Piratenaanval', rocket: 'kogel', wings: 'havik', shape: 'coin', colors: ['#ffd23f', '#f2c53d'], g: 6 },
  { id: 'vuurregen', name: 'Vuurregen', rocket: 'vuurwerk', wings: 'gierzwaluw', shape: 'star', colors: ['#ffd23f', '#ff7a1a', '#fff3a0'], g: 5 },
  { id: 'sneeuwstorm', name: 'Sneeuwstorm', rocket: 'komeet', wings: 'pelikaan', shape: 'flake', colors: ['#ffffff', '#e4f6ff'] },
  { id: 'onweersbui', name: 'Onweersbui', rocket: 'onweer', wings: 'spreeuw', shape: 'bolt', colors: ['#fff36a', '#ffffff'] },
];
KH.comboFor = (save) => KH.combos.find((k) => save.equipped.rocket === k.rocket && save.equipped.wings === k.wings) || null;
// Stunts: munten per stunt (een salto in een reeks levert per keer meer op)
KH.stunts = { salto: 40, rakelings: 100, grasmaaier: 75, ondersteboven: 60, scheervlucht: 120, walvisdouche: 150, maansalto: 300 };

// Wijzer naar het volgende obstakel en zijn levensbalk verschijnen pas binnen zoveel meter.
KH.obstacleNear = 400;
// Lidwoord voor in een zin: 'De' of 'Het' (Piratenschip en IJspaleis zijn het-woorden)
KH.lidwoord = (ob) => (ob.het ? 'Het' : 'De');

// Omgevingen: hoe verder je vliegt, hoe anders het landschap (vanaf x meter).
KH.zones = [
  { key: 'savanne', from: -Infinity, name: 'De savanne' },
  { key: 'oase', from: 2700, name: 'De oase' },
  { key: 'zee', from: 4600, name: 'De zee', sea: true },
  // voorbij het Piratenschip: ijskoud water met ijsschotsen, hier staan de IJsberg en het IJspaleis
  { key: 'ijs', from: 8000, name: 'De ijszee', sea: true },
  // voorbij het IJspaleis weer land: dampende geisers op zwarte lavasteen met mos, en daarna het gloeiende lavaland
  { key: 'geiser', from: 12300, name: 'De geiservlakte' },
  { key: 'lava', from: 19000, name: 'Het lavaland' }, // eerst 16.600 m (2.11.0: obstakels verder weg)
];
// Luchtkleur per gebied: elk stuk wereld een iets andere lucht. top/bottom = kleur boven en bij de horizon (laag vliegen),
// topHigh/bottomHigh = hoog in de lucht. Bij een grens lopen ze over SKY_BLEND meter zacht in elkaar over.
KH.skies = [
  { from: -Infinity, top: [84, 170, 230], bottom: [255, 214, 150], topHigh: [30, 60, 140], bottomHigh: [120, 170, 230] }, // savanne: warm geel
  { from: 2700, top: [72, 158, 214], bottom: [255, 186, 160], topHigh: [40, 52, 128], bottomHigh: [160, 150, 220] },     // oase: zalmroze horizon
  { from: 4600, top: [56, 174, 226], bottom: [196, 236, 238], topHigh: [22, 70, 150], bottomHigh: [104, 186, 236] },     // zee: fris en blauwgroen
  { from: 8000, top: [150, 208, 242], bottom: [236, 249, 255], topHigh: [62, 104, 172], bottomHigh: [186, 222, 248] },    // ijszee: heel lichtblauw en ijzig
  { from: 12300, top: [112, 150, 168], bottom: [214, 222, 214], topHigh: [44, 62, 104], bottomHigh: [150, 168, 196] },    // geiservlakte: grijsgroen en wazig van de stoom
  { from: 19000, top: [128, 34, 30], bottom: [255, 128, 64], topHigh: [62, 16, 26], bottomHigh: [196, 72, 52] },          // lavaland: rode lucht, oranje gloed bij de horizon
];
KH.skyBlend = 500;
// lucht op plek x: [top, bottom, topHigh, bottomHigh], elk [r, g, b]
KH.skyAt = (x) => {
  const B = KH.skyBlend;
  let i = 0; // het gebied waar je in zit, of waar je al naartoe aan het overlopen bent
  while (i + 1 < KH.skies.length && x >= KH.skies[i + 1].from - B) i++;
  const cur = KH.skies[i], prev = KH.skies[i - 1];
  const t = prev && x < cur.from ? (x - (cur.from - B)) / B : 1;
  return ['top', 'bottom', 'topHigh', 'bottomHigh'].map((k) => cur[k].map((v, j) => (prev ? prev[k][j] + (v - prev[k][j]) * t : v)));
};
KH.zoneAt = (x) => { let z = KH.zones[0]; for (const zz of KH.zones) if (x >= zz.from) z = zz; return z; };
// Aardbevingen: hoe hard (getoonde km/u, recht naar beneden) je de grond raakt. Elke klap levert een medaille op.
KH.dives = [25, 70, 130]; // dieptes (m) voor de duikmedailles. Goud (eerst 140, net te moeilijk): met een sterke eenmaler die je bij het water afsteekt (hij blijft onder water duwen)
KH.groundStuckKmh = 160; // zo hard (getoonde km/u) recht naar beneden: Leeuwtje zit vast in de grond
KH.quakes = [
  { kmh: 60, text: 'Bonk! Een bevinkje!' },
  { kmh: 100, text: 'Aardbeving!' },
  { kmh: 135, text: 'MEGA-AARDBEVING!' },
];
// Schade bij een botsing groeit met de DERDE macht van de (getoonde) snelheid: twee keer zo hard = acht keer zoveel schade.
// Langzaam ertegenaan doet bijna niets, met volle vaart erin knallen sloopt de eerste obstakels in één klap.
// Op 100 km/u: 500 schade (de Termietenheuvel in één klap, de halve Baobab).
// In één klap slopen vanaf ± 100 km/u (Termietenheuvel), 126 (Baobab), 171 (Rotsmuur), 200 (Palm), 252 (Vuurtoren),
// 288 (Piratenschip), 330 (IJsberg) en 373 km/u (IJspaleis).
KH.damageAt100 = 500;
KH.impactDamage = (v) => KH.damageAt100 * (KH.kmh(v) / 100) ** 3;
// Snelheid (m/s) → getoonde km/u
// hoogte (m) van de onderkant van de maan boven x, als het midden van de maan op moonX ligt
KH.moonBottom = (moonX, x) => {
  const { moonHeight: h, moonRadius: r } = KH.config, dx = x - moonX;
  return Math.abs(dx) >= r ? Infinity : h + r - Math.sqrt(r * r - dx * dx);
};
KH.kmh = (v) => v * 3.6 * KH.config.speedShown;

// ---------- Mijlpalen: doelen per vlucht, met een beloning in munten ----------
// Haal je in één vlucht het doel, dan krijg je de beloning (eenmalig).
KH.milestones = [
  // de laatste drie per rij zijn voor de echte doorzetters (op zee, hoog in de dunne lucht, met de beste spullen)
  { key: 'distance', label: 'Afstand', unit: 'm', verb: 'ver', goals: [400, 800, 1500, 2500, 4000, 6000, 8000, 9500, 11500, 13500] },
  { key: 'height', label: 'Hoogte', unit: 'm', verb: 'hoog', goals: [40, 80, 150, 250, 400, 600, 800, 1000, 1250, 1500] },
  { key: 'speed', label: 'Snelheid', unit: 'km/u', verb: 'snel', goals: [80, 110, 140, 170, 200, 240, 280, 320, 360, 400] },
  { key: 'duration', label: 'Vluchtduur', unit: 's', verb: 'lang in de lucht', goals: [15, 25, 40, 60, 80, 100, 130, 160, 200, 240] },
];
// 10, 20, 35, 60, 100, 200, 400 … en de lastige drie flink meer: 1.000, 3.500, 10.000
KH.priceStep = 1.95; // elke mijlpaal ± 1,95× zoveel munten: 10, 20, 40, 75 … 1.000, 2.000, 4.000
KH.milestoneReward = (i) => KH.nicePrice(10 * Math.pow(KH.priceStep, i));

// ---------- Medailles: bijzondere prestaties, eenmalig, leveren maanmunten op ----------
// check(c) krijgt { res, stats, save } na een vlucht (res = uitslag, stats = vluchtgegevens).
// anytime: de check kijkt alleen naar de save (c = { save }), dus je krijgt hem ook meteen in de werkplaats (na een aankoop).
// Maanmunten per medaille (de Zwarte Markt rekent in dezelfde maat: het goedkoopste spul kost 100).
// Was 50 / 100 / 150; oude spellen krijgen het verschil erbij voor de medailles die ze al hadden (save.js, moonRate).
KH.medalTiers = { brons: { points: 100, label: 'Brons' }, zilver: { points: 200, label: 'Zilver' }, goud: { points: 300, label: 'Goud' },
  platina: { points: 500, label: 'Platina' } };
KH.tierOrder = { brons: 0, zilver: 1, goud: 2, platina: 3 };
KH.oldMedalPoints = { brons: 50, zilver: 100, goud: 150 };
// chain: medailles voor dezelfde uitdaging (steeds lastiger) hangen in de vitrine op één stapel, de beste bovenop
KH.medals = [
  { id: 'eerste', tier: 'brons', icon: '🐾', name: 'Eerste sprong', desc: 'Maak je allereerste vlucht.', check: () => true },
  { id: 'ballon', chain: 'ballon', tier: 'brons', icon: '🎈', name: 'Ballonvaarder', desc: 'Pak een ballon.', check: (c) => c.stats.balloons >= 1 },
  { id: 'vogels', chain: 'vogel', tier: 'brons', icon: '🐦', name: 'Vogelvriend', desc: 'Vlieg door een zwerm vogels.', check: (c) => c.stats.birds >= 1 },
  { id: 'spaarpot', chain: 'munt', tier: 'brons', icon: '🪙', name: 'Spaarpot', desc: 'Pak 20 muntjes in één vlucht.', check: (c) => c.stats.coins >= 20 },
  { id: 'slee', anytime: true, tier: 'brons', icon: '🛷', name: 'Eigen slee', desc: 'Koop je eerste slee.', check: (c) => c.save.owned.sled.length > 1 },
  { id: 'volhouder', chain: 'dag', tier: 'brons', icon: '📅', name: 'Volhouder', desc: 'Vlieg 10 dagen.', check: (c) => c.save.day >= 10 },
  { id: 'volhouder2', chain: 'dag', tier: 'zilver', icon: '🗓️', name: 'Doorzetter', desc: 'Vlieg 30 dagen.', check: (c) => c.save.day >= 30 },
  { id: 'volhouder3', chain: 'dag', tier: 'goud', icon: '🏅', name: 'Taaie leeuw', desc: 'Vlieg 50 dagen.', check: (c) => c.save.day >= 50 },
  { id: 'vogels2', chain: 'vogel', tier: 'zilver', icon: '🕊️', name: 'Zwermvlieger', desc: 'Vlieg door 3 zwermen vogels in één vlucht.', check: (c) => c.stats.birds >= 3 },
  { id: 'vogels3', chain: 'vogel', tier: 'goud', icon: '🦅', name: 'Koning van de lucht', desc: 'Vlieg door 6 zwermen vogels in één vlucht.', check: (c) => c.stats.birds >= 6 },
  { id: 'rijkaard', anytime: true, tier: 'zilver', icon: '🤑', name: 'Rijkaard', desc: 'Heb 10.000 muntjes tegelijk in je spaarpot.', check: (c) => c.save.money >= 10000 },
  { id: 'termietsloper', tier: 'brons', secret: true, icon: '🐜', name: 'Termietenschrik', desc: 'Sloop de Termietenheuvel.', check: (c) => c.stats.broken.includes('termiet') },
  { id: 'dubbelsloper', tier: 'zilver', icon: '💥', name: 'Dubbelsloper', desc: 'Sloop twee obstakels in één vlucht.', check: (c) => c.stats.broken.length >= 2 },
  { id: 'boomsloper', tier: 'zilver', secret: true, icon: '🌳', name: 'Boomsloper', desc: 'Sloop de Reuzenbaobab.', check: (c) => c.stats.broken.includes('baobab') },
  { id: 'zweven1', chain: 'duur', tier: 'brons', icon: '⏲️', name: 'Luchtluier', desc: 'Blijf 30 seconden in de lucht.', check: (c) => c.res.duration >= 30 },
  { id: 'zweven', chain: 'duur', tier: 'zilver', icon: '⏱️', name: 'Zweefkampioen', desc: 'Blijf 60 seconden in de lucht.', check: (c) => c.res.duration >= 60 },
  { id: 'zweven3', chain: 'duur', tier: 'goud', icon: '🌤️', name: 'Eeuwige zweever', desc: 'Blijf 3 minuten (180 seconden) in de lucht.', check: (c) => c.res.duration >= 180 },
  { id: 'ballonnen', chain: 'ballon', tier: 'zilver', icon: '🎪', name: 'Ballonnenkoning', desc: 'Pak 5 ballonnen in één vlucht.', check: (c) => c.stats.balloons >= 5 },
  { id: 'ballonnen3', chain: 'ballon', tier: 'goud', icon: '🎉', name: 'Ballonnenkeizer', desc: 'Pak 10 ballonnen in één vlucht.', check: (c) => c.stats.balloons >= 10 },
  { id: 'puur', tier: 'zilver', icon: '🦁', name: 'Puur talent', desc: 'Vlieg 500 m ver zonder raket.', check: (c) => c.res.distance >= 500 && c.save.equipped.rocket === 'geen' },
  { id: 'hoog1', chain: 'hoog', tier: 'brons', icon: '🪁', name: 'Vliegeraar', desc: 'Kom 150 m hoog.', check: (c) => c.res.height >= 150 },
  { id: 'wolken', chain: 'hoog', tier: 'zilver', icon: '☁️', name: 'Wolkenkrabber', desc: 'Kom 600 m hoog.', check: (c) => c.res.height >= 600 },
  { id: 'goudzoeker', chain: 'munt', tier: 'zilver', icon: '💰', name: 'Goudzoeker', desc: 'Pak 60 muntjes in één vlucht.', check: (c) => c.stats.coins >= 60 },
  { id: 'schatjager', chain: 'munt', tier: 'goud', icon: '👑', name: 'Schatjager', desc: 'Pak 150 muntjes in één vlucht.', check: (c) => c.stats.coins >= 150 },
  { id: 'kaper', tier: 'goud', secret: true, icon: '🏴‍☠️', name: 'Schrik der zeeën', desc: 'Sloop het Piratenschip.', check: (c) => c.stats.broken.includes('piratenschip') },
  { id: 'ijsbreker', tier: 'goud', secret: true, icon: '🧊', name: 'IJsbreker', desc: 'Sloop de IJsberg.', check: (c) => c.stats.broken.includes('ijsberg') },
  { id: 'paleisbreker', tier: 'goud', secret: true, icon: '🏰', name: 'Paleisbreker', desc: 'Sloop het IJspaleis.', check: (c) => c.stats.broken.includes('ijspaleis') },
  { id: 'rotsbreker', tier: 'goud', secret: true, icon: '🪨', name: 'Rotsbreker', desc: 'Sloop de Rotsmuur.', check: (c) => c.stats.broken.includes('rotsmuur') },
  { id: 'ver1', chain: 'ver', tier: 'brons', icon: '🦒', name: 'Savannereiziger', desc: 'Vlieg 1000 m ver.', check: (c) => c.res.distance >= 1000 },
  { id: 'ver2', chain: 'ver', tier: 'zilver', icon: '🧭', name: 'Verre vlieger', desc: 'Vlieg 2500 m ver.', check: (c) => c.res.distance >= 2500 },
  { id: 'palmsloper', tier: 'goud', secret: true, icon: '🌴', name: 'Palmenplukker', desc: 'Sloop de Reuzenpalm.', check: (c) => c.stats.broken.includes('palm') },
  { id: 'vuurtorensloper', tier: 'goud', secret: true, icon: '🗼', name: 'Lichtuit', desc: 'Sloop de Vuurtoren.', check: (c) => c.stats.broken.includes('vuurtoren') },
  { id: 'horizon', chain: 'ver', tier: 'goud', icon: '🌅', name: 'Over de horizon', desc: 'Vlieg 5000 m ver: helemaal tot aan de zee.', check: (c) => c.res.distance >= 5000 },
  { id: 'snel1', chain: 'snel', tier: 'brons', icon: '🐆', name: 'Jachtluipaard', desc: 'Haal 120 km/u.', check: (c) => c.res.kmh >= 120 },
  { id: 'snel', chain: 'snel', tier: 'zilver', icon: '💨', name: 'Snelheidsduivel', desc: 'Haal 200 km/u.', check: (c) => c.res.kmh >= 200 },
  { id: 'komeet', chain: 'snel', tier: 'goud', icon: '☄️', name: 'Komeet', desc: 'Haal 300 km/u.', check: (c) => c.res.kmh >= 300 },
  { id: 'ruimte', chain: 'hoog', tier: 'goud', icon: '✈️', name: 'Hoogvlieger', desc: 'Kom 2000 m hoog: hoger dan de vliegtuigen!', check: (c) => c.res.height >= 2000 },
  { id: 'voltreffer', tier: 'zilver', icon: '🎯', name: 'Voltreffer', desc: 'Raak een obstakel met je lading.', check: (c) => c.stats.payloadHits >= 1 },
  { id: 'knaller', tier: 'brons', icon: '🎆', name: 'Knaller', desc: 'Gebruik alle knallen van een knaller in één vlucht.', check: (c) => c.stats.shotsUsed >= 4 && c.stats.shotsUsed >= (KH.gear(c.save, 'rocket').shots || 4) },
  { id: 'beving1', chain: 'beving', tier: 'brons', icon: '💥', name: 'Bevinkje', desc: `Raak de grond met ${KH.quakes[0].kmh} km/u recht naar beneden.`, check: (c) => KH.kmh(c.stats.maxImpact) >= KH.quakes[0].kmh },
  { id: 'beving2', chain: 'beving', tier: 'zilver', icon: '🌋', name: 'Aardbeving', desc: `Raak de grond met ${KH.quakes[1].kmh} km/u recht naar beneden.`, check: (c) => KH.kmh(c.stats.maxImpact) >= KH.quakes[1].kmh },
  { id: 'beving3', chain: 'beving', tier: 'goud', icon: '🌍', name: 'Mega-aardbeving', desc: `Raak de grond met ${KH.quakes[2].kmh} km/u recht naar beneden.`, check: (c) => KH.kmh(c.stats.maxImpact) >= KH.quakes[2].kmh },
  { id: 'achteruit1', chain: 'achteruit', tier: 'brons', icon: '↩️', name: 'Verkeerde kant op', desc: 'Vlieg 1 km achteruit, de verkeerde kant van de savanne in.', check: (c) => c.stats.backX >= 1000 },
  { id: 'achteruit2', chain: 'achteruit', tier: 'zilver', icon: '🔄', name: 'Omkeerder', desc: 'Vlieg 2 km achteruit. Waar ga jij heen?!', check: (c) => c.stats.backX >= 2000 },
  { id: 'achteruit3', chain: 'achteruit', tier: 'goud', icon: '🪃', name: 'Boemerang', desc: 'Vlieg 4 km achteruit: helemaal de verkeerde kant op, en dat expres.', check: (c) => c.stats.backX >= 4000 },
  { id: 'duik1', chain: 'duik', tier: 'brons', icon: '🤿', name: 'Snorkelaar', desc: `Duik ${KH.dives[0]} m diep in de zee.`, check: (c) => c.stats.maxDepth >= KH.dives[0] },
  { id: 'duik2', chain: 'duik', tier: 'zilver', icon: '🐠', name: 'Diepzeeduiker', desc: `Duik ${KH.dives[1]} m diep in de zee.`, check: (c) => c.stats.maxDepth >= KH.dives[1] },
  { id: 'duik3', chain: 'duik', tier: 'goud', icon: '🐙', name: 'Zeebodemknaller', desc: `Duik ${KH.dives[2]} m diep in de zee.`, check: (c) => c.stats.maxDepth >= KH.dives[2] },
  { id: 'maan', tier: 'goud', secret: true, icon: '🌕', name: 'Maanlander', desc: 'Vlieg 5000 m hoog en land op de maan.', check: (c) => c.stats.moon },
  { id: 'mol', tier: 'goud', secret: true, icon: '🕳️', name: 'Mol', desc: 'Graaf jezelf in: boost over de grond tot je vastzit in je eigen zandhoop.', check: (c) => c.stats.dug },
  // ---- extraatjes (js/extras.js) ----
  { id: 'schatkist', tier: 'goud', secret: true, icon: '🗝️', name: 'Schatzoeker', desc: 'Vind het geheime grotje in de Leeuwenrots: vlieg laag terug, tegen de voet van de rots.', check: (c) => c.stats.cave },
  { id: 'dier1', chain: 'dier', tier: 'brons', icon: '🦒', name: 'Dierenvriend', desc: 'Laat je helpen door een dier: een giraf, neushoorn, aap, olifant, flamingo, dolfijn, walvis, pinguïn of zeehond.', check: (c) => KH.animalKinds(c.stats).length >= 1 },
  { id: 'dier2', chain: 'dier', tier: 'zilver', icon: '🐘', name: 'Safari', desc: 'Laat je in één vlucht door 3 verschillende dieren helpen.', check: (c) => KH.animalKinds(c.stats).length >= 3 },
  { id: 'dier3', chain: 'dier', tier: 'goud', icon: '🐋', name: 'Dierentuin', desc: `Laat je door alle ${Object.keys(KH.animals).length} dieren helpen (mag in verschillende vluchten).`, check: (c) => Object.keys(KH.animals).every((k) => (c.save.animals || {})[k] || KH.animalKinds(c.stats).includes(k)) },
  { id: 'salto1', chain: 'stunt', tier: 'brons', icon: '🤸', name: 'Salto!', desc: 'Maak een salto in de lucht: draai helemaal rond.', check: (c) => (c.stats.maxSaltos || 0) >= 1 },
  { id: 'stunt5', chain: 'stunt', tier: 'zilver', icon: '🎪', name: 'Stuntleeuw', desc: 'Doe 5 stunts in één vlucht (salto\'s, rakelings, grasmaaien, ondersteboven, scheervlucht …).', check: (c) => (c.stats.stunts || 0) >= 5 },
  { id: 'salto3', chain: 'stunt', tier: 'goud', icon: '🌀', name: 'Driedubbele salto', desc: 'Maak drie salto\'s vlak achter elkaar.', check: (c) => (c.stats.maxSaltos || 0) >= 3 },
  { id: 'maansalto', tier: 'goud', secret: true, icon: '🌙', name: 'Maanacrobaat', desc: 'Maak een salto vlak onder de maan.', check: (c) => !!c.stats.moonSalto },
  { id: 'combo1', chain: 'combo', tier: 'brons', icon: '✨', name: 'Combomaker', desc: 'Vlieg met een raket en een vlieger die bij elkaar passen (een combo).', check: (c) => !!c.stats.combo },
  { id: 'combo2', chain: 'combo', tier: 'goud', icon: '🌈', name: 'Combokoning', desc: 'Vlieg met alle combo\'s (mag in verschillende vluchten).', check: (c) => KH.combos.every((k) => (c.save.combos || {})[k.id] || c.stats.combo === k.id) },
  { id: 'einde', tier: 'goud', secret: true, icon: '🎬', name: 'Leeuwen kunnen vliegen!', desc: 'Sloop het IJspaleis en laat de grote leeuwen zien dat leeuwen wél kunnen vliegen.', check: (c) => !!c.save.ending },
  // ---- geheime obstakels achter het IJspaleis: de medaille is pas te zien (als ❓) zodra het obstakel op het vliegplan staat ----
  { id: 'basaltbreker', tier: 'goud', secret: true, obstacle: 'basalt', icon: '🪨', name: 'Zuilenbreker', desc: 'Sloop de Basaltkolom.', check: (c) => c.stats.broken.includes('basalt') },
  { id: 'trollenwekker', tier: 'goud', secret: true, obstacle: 'trol', icon: '⛲', name: 'Geiserkraker', desc: 'Sloop de kalkheuvel van de Reuzengeiser.', check: (c) => c.stats.broken.includes('trol') },
  { id: 'vulkaantemmer', tier: 'goud', secret: true, obstacle: 'vulkaan', icon: '🌋', name: 'Vulkaantemmer', desc: 'Sloop de Lavavulkaan.', check: (c) => c.stats.broken.includes('vulkaan') },
  // ---- platina: bovenop een stapel (of los). Niet te zien in het medaillekistje tot je hem hebt ----
  { id: 'ballon4', chain: 'ballon', tier: 'platina', icon: '🎠', name: 'Ballonnenkermis', desc: 'Pak 20 ballonnen in één vlucht.', check: (c) => c.stats.balloons >= 20 },
  { id: 'vogels4', chain: 'vogel', tier: 'platina', icon: '🪶', name: 'Vogelkoning', desc: 'Vlieg door 12 zwermen vogels in één vlucht.', check: (c) => c.stats.birds >= 12 },
  { id: 'munt4', chain: 'munt', tier: 'platina', icon: '💎', name: 'Drakenschat', desc: 'Pak 300 muntjes in één vlucht.', check: (c) => c.stats.coins >= 300 },
  { id: 'volhouder4', chain: 'dag', tier: 'platina', icon: '🎂', name: 'Honderd dagen', desc: 'Vlieg 100 dagen.', check: (c) => c.save.day >= 100 },
  { id: 'zweven4', chain: 'duur', tier: 'platina', icon: '🪐', name: 'Wolkenbewoner', desc: 'Blijf 5 minuten (300 seconden) in de lucht.', check: (c) => c.res.duration >= 300 },
  { id: 'hoog4', chain: 'hoog', tier: 'platina', icon: '🛰️', name: 'Satelliet', desc: 'Kom 4000 m hoog.', check: (c) => c.res.height >= 4000 },
  { id: 'ver4', chain: 'ver', tier: 'platina', icon: '🗺️', name: 'Ontdekkingsreiziger', desc: 'Vlieg 15.000 m ver: tot op de geiservlakte, ver voorbij het IJspaleis.', check: (c) => c.res.distance >= 15000 },
  { id: 'snel4', chain: 'snel', tier: 'platina', icon: '🚀', name: 'Lichtflits', desc: 'Haal 500 km/u.', check: (c) => c.res.kmh >= 500 },
  { id: 'beving4', chain: 'beving', tier: 'platina', icon: '🪨', name: 'Meteoriet', desc: `Raak de grond met ${KH.groundStuckKmh} km/u recht naar beneden.`, check: (c) => KH.kmh(c.stats.maxImpact) >= KH.groundStuckKmh },
  { id: 'achteruit4', chain: 'achteruit', tier: 'platina', icon: '🌀', name: 'Wereldomkeerder', desc: 'Vlieg 8 km achteruit.', check: (c) => c.stats.backX >= 8000 },
  { id: 'dier4', chain: 'dier', tier: 'platina', icon: '🦁', name: 'Ark van Leeuwtje', desc: 'Laat je in één vlucht door 6 verschillende dieren helpen.', check: (c) => KH.animalKinds(c.stats).length >= 6 },
  { id: 'stunt4', chain: 'stunt', tier: 'platina', icon: '🎭', name: 'Circusleeuw', desc: 'Doe 15 stunts in één vlucht.', check: (c) => (c.stats.stunts || 0) >= 15 },
  { id: 'sloper4', tier: 'platina', icon: '🔨', name: 'Grote schoonmaak', desc: 'Sloop 4 obstakels in één vlucht.', check: (c) => c.stats.broken.length >= 4 },
];
// Verzamelmedailles: koop alle spullen van één soort (zilver) of van een hele categorie (goud). Omega- en maanspullen tellen niet mee.
// Elke verzamelmedaille heeft een eigen plek in het medaillekistje (geen stapel).
KH.ownsAll = (save, cat, kind) => KH.catalog[cat].items.every((it) => it.omega || it.moon || !it.kind || (kind && it.kind !== kind) || save.owned[cat].includes(it.id));
{
  const gold = {
    sled: { id: 'sleeverzamelaar', icon: '🏂', name: 'Sleeënverzamelaar', what: 'sleeën' },
    wings: { id: 'verzamelaar', icon: '🪁', name: 'Vliegerverzamelaar', what: 'vliegers' }, // (id van de oude medaille "Verzamelaar")
    rocket: { id: 'raketverzamelaar', icon: '🎇', name: 'Raketverzamelaar', what: 'raketten' },
    payload: { id: 'ladingverzamelaar', icon: '🎒', name: 'Ladingverzamelaar', what: 'lading' },
  };
  for (const cat of ['sled', 'wings', 'rocket', 'payload']) {
    for (const sec of KH.catalog[cat].sections) {
      const what = cat === 'payload' && sec.key === 'drop' ? 'afwerpspullen' : sec.label.toLowerCase();
      KH.medals.push({ id: `verzamel-${cat}-${sec.key}`, anytime: true, tier: 'zilver', icon: sec.icon, name: `Alle ${what}`,
        desc: `Koop alle ${what}.`, check: (c) => KH.ownsAll(c.save, cat, sec.key) });
    }
    const g = gold[cat];
    KH.medals.push({ id: g.id, anytime: true, tier: 'goud', icon: g.icon, name: g.name, desc: `Koop alle ${g.what}.`, check: (c) => KH.ownsAll(c.save, cat) });
  }
}

// ---------- Zwarte Markt: permanente upgrades voor maanmunten ----------
// cost[i] = prijs voor niveau i+1 (in maanmunten). Elke upgrade bouwt rustig op: niveau 1/2/3 = 5% / 10% / 15% (totaal).
// what = waarop het effect werkt; sign = '+' of '−'. flight.js leest het effect met KH.bonusPct.
KH.bonusSteps = [0, 5, 10, 15];
KH.bonusShop = [
  { id: 'geluk', icon: '🐾', name: 'Gouden pootje', desc: 'Een gelukspootje: elke vlucht levert meer munten op.', what: 'munten', sign: '+', cost: [150, 250, 400] },
  { id: 'vacht', icon: '🧴', name: 'Glimvet', desc: 'Smeer je vacht in en je zoeft harder van de schans.', what: 'schanssnelheid', sign: '+', cost: [100, 150, 250] },
  { id: 'stroomlijn', icon: '💨', name: 'Gekamde manen', desc: 'Manen strak naar achteren: minder luchtweerstand.', what: 'luchtweerstand', sign: '−', cost: [150, 250, 350] },
  { id: 'tank', icon: '🛢️', name: 'Geheime tank', desc: 'Een extra tankje, verstopt onder je sjaal: meer brandstof.', what: 'brandstof', sign: '+', cost: [100, 200, 250] },
  { id: 'magneet', icon: '🧲', name: 'Muntmagneet', desc: 'Muntjes, ballonnen en vogels pak je al van verder weg.', what: 'pakafstand', sign: '+', cost: [150, 200, 300] },
  { id: 'kop', icon: '⛑️', name: 'IJzeren helm', desc: 'Obstakels krijgen meer schade als je ertegenaan knalt.', what: 'schade', sign: '+', cost: [150, 250, 350] },
  { id: 'honing', icon: '🍯', name: 'Wilde honing', desc: 'Plakkerige honing op je vlieger: hij draagt je beter, dus je zweeft langer.', what: 'lift', sign: '+', cost: [200, 300, 450] },
  { id: 'peper', icon: '🌶️', name: 'Vuurpeper', desc: 'Eén hapje en je raket spuwt vuur: hij duwt harder.', what: 'raketkracht', sign: '+', cost: [200, 300, 450] },
  { id: 'staart', icon: '🌀', name: 'Kronkelstaart', desc: 'Een getrainde staart: je kantelt sneller in de lucht.', what: 'draaisnelheid', sign: '+', cost: [100, 150, 200] },
  { id: 'lont', kind: 'unlock', icon: '🧨', name: 'Dubbele lont', cost: [400],
    desc: 'Een extra lont aan elke springlading: van elke springlading die je meeneemt krijg je er één extra.',
    owned: 'Elke springlading heeft er nu één extra.' },
  // Eenmalige spullen (kind: 'unlock'): één keer kopen, daarna van jou.
  { id: 'schanshoek', kind: 'unlock', icon: '📐', name: 'Schansmachine', cost: [250],
    desc: 'Een machine met een slinger onder het laatste stukje van je schans: zelf kiezen hoe schuin je eraf schiet. Omhoog, recht vooruit, of zelfs omlaag.',
    owned: 'Klik erop om de hoek van je schans aan te passen.' },
  { id: 'info', kind: 'unlock', icon: '🔍', name: 'Spiekbril', cost: [150],
    desc: 'Laat stiekeme weetjes zien tijdens het vliegen: hoe vaak je een obstakel al gesloopt hebt, hoe ver het nog is tot je record, en de levenspunten van een obstakel.',
    owned: 'Je ziet nu alle weetjes tijdens het vliegen.' },
  // Bovenste plankje (shelf: 'top'): de nieuwste eenmalige spullen
  { id: 'omega', kind: 'unlock', shelf: 'top', icon: 'Ω', name: 'Omega-catalogus', cost: [1000],
    desc: 'Een geheime catalogus uit de toekomst. Daarin staat van elke soort uitrusting een Omega-versie: het allerbeste wat er bestaat.',
    owned: 'In elke catalogus staat nu achteraan elke soort een Omega-versie te koop.' },
  // Extra vakjes: naast je gewone lading (die je met Shift gebruikt) nog iets dat vanzelf werkt
  { id: 'extrageluk', kind: 'unlock', shelf: 'top', icon: '🍀', name: 'Geluksvakje', cost: [350],
    desc: 'Een geheim vakje in je rugzak: naast je gewone lading neem je voortaan ook altijd een gelukspakje mee.',
    owned: 'Kies je extra gelukspakje op het briefje onder je werkplaats.' },
  // needs: 'ijspaleis' = pas te koop als je het IJspaleis hebt gesloopt (in het eindfilmpje pikt de hyena ze daar; KH.marketUnlocked)
  { id: 'bouwtekening', kind: 'unlock', shelf: 'top', icon: '📜', name: 'Bouwtekeningen', cost: [1000], needs: 'ijspaleis',
    desc: 'Opgerolde tekeningen van een ingenieur die het allemaal nét iets groter durfde: een reuzenschans en een monstertank. Daarmee kun je schanslengte, schanshoogte en brandstof nog 6 stappen verder kopen.',
    owned: 'In je werkplaats kun je schans en brandstof nu 6 stappen verder kopen.' },
  { id: 'extraknal', kind: 'unlock', shelf: 'top', icon: '💣', name: 'Knalriem', cost: [300],
    desc: 'Een riem om je buik voor een springlading: naast je gewone lading neem je voortaan ook altijd een springlading mee.',
    owned: 'Kies je extra springlading op het briefje onder je werkplaats.' },
];
// Vliegmuziek: boekjes op de onderste plank van de Zwarte Markt. Basic heb je al; de rest kost elk een paar maanmunten.
// track = liedje in js/music.js (TRACKS); kies je er een, dan speelt dat tijdens het vliegen.
KH.songCost = 10;
KH.songs = [
  { id: 'basic', name: 'Basic', color: '#f7e02a', track: 'vlucht', cost: 0, desc: 'Het oude vertrouwde vliegdeuntje. Dat ken je wel.' },
  { id: 'rock', name: 'Rock', color: '#5f6166', track: 'vlucht-rock', desc: 'Gitaren, harde drums. Voor leeuwen met lef.' },
  { id: 'surf', name: 'Surf', color: '#2ad3f0', track: 'vlucht-surf', desc: 'Twangende gitaar met veel galm. Voelt als golven pakken, maar dan in de lucht.' },
  { id: 'funk', name: 'Funk', color: '#e23ee6', track: 'vlucht-funk', desc: 'Een bas die je pootjes laat wiebelen. Groovy, vriend.' },
  { id: 'techno', name: 'Techno', color: '#35e04a', track: 'vlucht-techno', desc: 'Boem boem boem. Uit een geheime grotdisco.' },
  { id: 'hiphop', name: 'Hip-hop', color: '#ff9a1f', track: 'vlucht-hiphop', desc: 'Een stoere beat om rustig op te knikken terwijl je zweeft.' },
  { id: 'smooth', name: 'Smooth', color: '#3f6fe8', track: 'vlucht-smooth', desc: 'Zachte jazz. Héél ontspannen vliegen.' },
];
for (const s of KH.songs) if (s.cost == null) s.cost = KH.songCost;
KH.song = (save) => KH.songs.find((s) => s.id === save.song) || KH.songs[0];
// Welk Zwarte-Markt-spul geeft welk extra ladingvakje (soort lading → id van het spul)
KH.extraSlots = [{ kind: 'charm', bonus: 'extrageluk', label: 'Extra gelukspakje' }, { kind: 'boom', bonus: 'extraknal', label: 'Extra springlading' }];
// Schanshoek met de Schansmachine: tussen deze grenzen (graden; negatief = de rand wijst omlaag).
// Zonder machine geldt config.rampAngle.
KH.rampAngleRange = [-25, 75];
// Nooit hoger dan het aantal niveaus dat te koop is (oude saves kunnen de Geheime tank nog op niveau 4–6 hebben).
KH.bonusLevel = (save, id) => {
  const lvl = (save.bonus && save.bonus[id]) || 0;
  const b = KH.bonusShop.find((x) => x.id === id);
  return b ? Math.min(lvl, b.cost.length) : lvl;
};
// effect als fractie: 0, 0.05, 0.10 of 0.15
KH.bonusPct = (save, id) => KH.bonusSteps[Math.min(KH.bonusSteps.length - 1, KH.bonusLevel(save, id))] / 100;
KH.hasBonus = (save, id) => KH.bonusLevel(save, id) > 0;
// Hoek van de schansrand (graden): eigen keuze als je de Schansmachine hebt, anders de standaard.
// (0° is ook een keuze: recht vooruit. Geen eigen keuze = null.)
KH.rampAngleOf = (save) => (KH.hasBonus(save, 'schanshoek') && typeof save.rampAngle === 'number' ? save.rampAngle : KH.config.rampAngle);

// Kledingkast (js/wardrobe.js): de modezaak in de wolken. Alles te koop voor sterren, alleen om te zien (het vliegen
// verandert er niet door). Vier soorten, los te combineren: een hoedje, een sjaal of cape, een pakje en een spoor.
// Wat 0 sterren kost heb je meteen. Getekend in lion-sketch2.js (hoedjes, sjaals, capes, pakjes) en draw.js (sporen).
KH.wardrobe = {
  sections: [
    { key: 'hats', slot: 'hat', name: 'Hoedjes', icon: '🎩' },
    { key: 'necks', slot: 'neck', name: 'Sjaals & capes', icon: '🧣' },
    { key: 'suits', slot: 'suit', name: 'Pakjes', icon: '👕' },
    { key: 'trails', slot: 'trail', name: 'Sporen', icon: '〰️' },
  ],
  hats: [
    { id: 'geenhoed', name: 'Geen hoedje', cost: 0, desc: 'Gewoon je vliegbril. Ook mooi.', hat: null },
    { id: 'pet', name: 'Pet', cost: 10, desc: 'Een rode pet, met de klep naar voren.', hat: 'cap' },
    { id: 'feestmuts', name: 'Feestmuts', cost: 20, desc: 'Elke vlucht is een feestje.', hat: 'party' },
    { id: 'bloemen', name: 'Bloemenkrans', cost: 30, desc: 'Vers geplukt op de savanne.', hat: 'flowers' },
    { id: 'cowboy', name: 'Cowboyhoed', cost: 45, desc: 'Jiehaa! De wildste vlieger van het westen.', hat: 'cowboy' },
    { id: 'hogehoed', name: 'Hoge hoed', cost: 60, desc: 'Heel deftig. Er zit vast een konijn in.', hat: 'tophat' },
    { id: 'kroon', name: 'Kroontje', cost: 80, desc: 'De koning van de lucht.', hat: 'crown' },
    { id: 'piraat', name: 'Piratenhoed', cost: 100, desc: 'Arrr! Op zoek naar de schat in de wolken.', hat: 'pirate' },
    { id: 'viking', name: 'Vikinghelm', cost: 120, desc: 'Met twee stoere hoorns.', hat: 'viking' },
    { id: 'tovenaar', name: 'Tovenaarshoed', cost: 150, desc: 'Een punthoed vol sterren. Hocus pocus, vliegen maar!', hat: 'wizard' },
  ],
  necks: [
    { id: 'geensjaal', name: 'Geen sjaal', cost: 0, desc: 'Lekker luchtig, met je manen in de wind.' }, // standaard voor nieuwe spellen (2.13.0)
    { id: 'rodesjaal', name: 'Rode sjaal', cost: 0, desc: 'Het sjaaltje van Leeuwtje. Daar begon het mee.', scarf: '#d7362b' },
    { id: 'blauwesjaal', name: 'Blauwe sjaal', cost: 10, desc: 'Net zo warm, maar dan blauw.', scarf: '#2e6ad8' },
    { id: 'goudsjaal', name: 'Gouden sjaal', cost: 25, desc: 'Glimt in de zon.', scarf: '#f5c03b' },
    { id: 'streepsjaal', name: 'Streepjessjaal', cost: 35, desc: 'Rood en wit, zoals een zuurstok.', scarf: '#d7362b', stripes: '#fbf7ee' },
    { id: 'regenboogsjaal', name: 'Regenboogsjaal', cost: 70, desc: 'Alle kleuren tegelijk.', scarf: '#d7362b', rainbow: true },
    { id: 'cape', name: 'Superheldencape', cost: 90, desc: 'Een lange rode cape die achter je aan wappert.', cape: '#c22a1c', lining: '#ffc928' },
    { id: 'riddercape', name: 'Riddercape', cost: 110, desc: 'Blauw met een gouden rand. Voor dappere vliegers.', cape: '#2747a0', lining: '#ffc928', trim: '#ffc928' },
    { id: 'vampiercape', name: 'Vampiercape', cost: 130, desc: 'Zwart van buiten, bloedrood van binnen. Muhaha!', cape: '#1d1820', lining: '#b01c2c', collar: true },
    { id: 'koningsmantel', name: 'Koningsmantel', cost: 200, desc: 'Paars fluweel met een witte bontrand.', cape: '#6a2a9a', lining: '#4a1a70', ermine: true },
    { id: 'sterrencape', name: 'Sterrencape', cost: 300, desc: 'Een cape vol sterren, van de sterren zelf gemaakt.', cape: '#22306a', lining: '#4a5ab0', dots: '#ffe27a' },
    // Vrij te spelen (zie trails): pas te koop als je álle medailles hebt, ook de platina en de geheime.
    { id: 'medaillesjaal', name: 'Medaillesjaal', cost: 750, unlock: { allMedals: true }, desc: 'Gestreept in brons, zilver, goud en platina, met een glimmende medaille aan de knoop. Alleen voor wie álle medailles heeft!', scarf: '#2747a0', medals: ['#cd7f32', '#c9ced6', '#f5c03b', '#bfe8f2'] },
  ],
  suits: [
    { id: 'geenpak', name: 'Gewoon Leeuwtje', cost: 0, desc: 'Je eigen vacht. Die past altijd.' },
    { id: 'pyjama', name: 'Pyjama', cost: 40, desc: 'Lichtblauw met sterretjes. Vliegen in je slaap.', fur: '#a9cff2', furDark: '#7fadde', cream: '#dcefff', pattern: 'pyjama' },
    { id: 'zebrapak', name: 'Zebrapak', cost: 60, desc: 'Wit met zwarte strepen. Niemand ziet dat je een leeuw bent.', fur: '#f4f2ec', furDark: '#d8d4ca', cream: '#ffffff', pattern: 'zebra' },
    { id: 'tijgerpak', name: 'Tijgerpak', cost: 60, desc: 'Een leeuw in een tijgerpak. Grrr!', fur: '#f08a24', furDark: '#c86a14', cream: '#fbe6c0', pattern: 'tiger' },
    { id: 'duikpak', name: 'Duikpak', cost: 90, desc: 'Zwart met blauw. Klaar voor een duik in zee.', fur: '#232a36', furDark: '#151a22', cream: '#2f74c0', pattern: 'diver' },
    { id: 'heldenpak', name: 'Superheldenpak', cost: 140, desc: 'Blauw pak met een ster op je borst. Past bij de cape!', fur: '#2e5ad8', furDark: '#1e3e9a', cream: null, pattern: 'hero' },
    { id: 'harnas', name: 'Ridderharnas', cost: 180, desc: 'Glimmend metaal met klinknageltjes. Rammelt een beetje.', fur: '#c9ced6', furDark: '#98a0ab', cream: '#e6e9ee', pattern: 'armor' },
    { id: 'ruimtepak', name: 'Ruimtepak', cost: 250, desc: 'Een echt ruimtepak met helm. Klaar voor de maan.', space: true },
  ],
  trails: [
    { id: 'wit', name: 'Windsliert', cost: 0, desc: 'Het witte windspoor dat je ziet als je een bocht maakt.', color: '#ffffff' },
    { id: 'goud', name: 'Gouden spoor', cost: 15, desc: 'Een gouden streep door de lucht.', color: '#ffc928' },
    { id: 'roze', name: 'Roze spoor', cost: 15, desc: 'Zacht roze, als suikerspin.', color: '#ff7fbf' },
    { id: 'groen', name: 'Groen spoor', cost: 15, desc: 'Fris groen, als een blad in de wind.', color: '#5fd35a' },
    { id: 'regenboog', name: 'Regenboog', cost: 60, desc: 'Alle kleuren achter elkaar.', rainbow: true },
    { id: 'sterren', name: 'Sterrenspoor', cost: 150, desc: 'Je laat twinkelende sterretjes achter.', color: '#ffe27a', sparkle: true },
    // Vrij te spelen: unlock = { distance: m } (je verste vlucht, save.records.distance) of { medal: id }.
    // Tot dan staan ze niet in de boutique; daarna hangen ze in het rek en koop je ze gewoon met sterren.
    // unlockWas = de grens van vroeger (verschoven omdat het gebied verschoof): wie die al haalde, houdt het (save.js).
    { id: 'water', name: 'Waterspoor', cost: 200, unlock: { distance: 4600 }, desc: 'Een golvende straal zeewater, met druppels die naar beneden spatten.', color: '#2f9be8', water: true },
    { id: 'ijs', name: 'IJsspoor', cost: 300, unlock: { distance: 8000 }, desc: 'Een ijskoude streep vol sneeuwvlokjes.', color: '#a9dcf5', ice: true },
    { id: 'stoom', name: 'Stoomspoor', cost: 400, unlock: { distance: 12300 }, desc: 'Je puft wolkjes stoom, net als een geiser.', color: '#eef3ee', steam: true },
    { id: 'lava', name: 'Lavaspoor', cost: 500, unlock: { distance: 19000 }, unlockWas: 16600, desc: 'Gloeiend heet, met vonkjes die naar beneden druppen.', color: '#ff7a1a', lava: true },
    { id: 'maanstof', name: 'Maanstof', cost: 750, unlock: { medal: 'maan' }, desc: 'Zilver maanstof met kleine maantjes erin.', color: '#d8e2ff', moon: true },
    // Podiumsporen: alleen voor wie ooit in de top 3 van de ranglijst stond (save.podium = beste plek ooit, zie leaderboard.js).
    // unlock.podium = de plek die je minstens gehaald moet hebben: wie ooit eerste stond, mag ook zilver en brons.
    { id: 'podiumbrons', name: 'Bronzen podiumspoor', cost: 250, unlock: { podium: 3 }, desc: 'Glimmend brons vol glinsters, met bronzen medailles die achter je aan dwarrelen. Alleen voor wie ooit in de top 3 van de ranglijst stond!', color: '#cd7f32', medal: 'brons' },
    { id: 'podiumzilver', name: 'Zilveren podiumspoor', cost: 400, unlock: { podium: 2 }, desc: 'Fonkelend zilver met sterretjes en zilveren medailles. Alleen voor wie ooit op plek 1 of 2 van de ranglijst stond!', color: '#c9ced6', medal: 'zilver' },
    { id: 'podiumgoud', name: 'Gouden podiumspoor', cost: 600, unlock: { podium: 1 }, desc: 'Puur goud dat schittert en twinkelt, met gouden medailles erin. Alleen voor wie ooit nummer 1 van de ranglijst was!', color: '#f5c03b', medal: 'goud' },
  ],
};
