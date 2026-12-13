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
  pay: { distance: 0.27, height: 0.53, speed: 0.24 }, // munten per meter / meter / km/u (getoonde km/u); eerste sprong ± 30 munten
  speedShown: 0.45,      // getoonde km/u = echte snelheid × 3,6 × dit: het spel voelt vlot, maar de getallen blijven klein
  coinValue: 2,
  saveKey: 'kibos-hemelsprong-v3',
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
// Prijzen lopen op zoals in Learn to Fly 2 (schanslengte daar: 10, 40, 150 … 8.500): elke stap ± 1,85× duurder.
KH.priceStep = 1.85;
KH.meters = {
  length: {
    label: 'Schanslengte', icon: '📏', steps: 12, unit: 'm',
    desc: 'Een langere schans geeft Leeuwtje meer aanloop, dus meer snelheid bij het opstijgen.',
    value: (i) => 30 + 5 * i, // 12 stappen: 30 → 90 m
    cost: (i) => KH.nicePrice(10 * Math.pow(KH.priceStep, i)), // 10 → ± 8.700
  },
  height: {
    label: 'Schanshoogte', icon: '⛰️', steps: 12, unit: 'm',
    desc: 'Hoe hoger de start, hoe harder Leeuwtje naar beneden suist.',
    value: (i) => 15 + (100 / 12) * i, // 15 → 115 m
    cost: (i) => KH.nicePrice(12 * Math.pow(KH.priceStep, i)),
  },
  fuel: {
    label: 'Brandstof', icon: '⛽', steps: 12, unit: 's',
    desc: 'Hoe lang je raket kan branden.',
    value: (i) => 2 + (10 / 12) * i, // 2 → 12 s
    cost: (i) => KH.nicePrice(15 * Math.pow(KH.priceStep, i)),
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
      { id: 'schildpad', name: 'Schildpadschild', cost: 40, boost: 1.07,
        desc: 'Geleend van een oude schildpad. Hij wil hem wel terug.', look: { type: 'shell', color: '#5c7a35', spot: '#7d9c48' } },
      { id: 'schors', name: 'Boomschors-slee', cost: 100, boost: 1.13,
        desc: 'Glad van onderen: je glijdt al iets sneller de schans af.', look: { type: 'board', color: '#7b5a3a', dark: '#4f3823', curl: false } },
      { id: 'houten', name: 'Houten slee', cost: 250, boost: 1.2,
        desc: 'Een echte slee, met een krulletje voorop.', look: { type: 'board', color: '#b0793f', dark: '#7d532a', curl: true } },
      { id: 'kussen', name: 'Zoefkussen', cost: 600, boost: 1.27,
        desc: 'Een glimmend kussen dat lekker over het hout zoeft.', look: { type: 'cushion', color: '#f08bb0', dark: '#c45b85' } },
      { id: 'race', name: 'Raceslee', cost: 1500, boost: 1.36,
        desc: 'Rood, snel en gestroomlijnd.', look: { type: 'board', color: '#d7362b', dark: '#8f1f18', curl: true, stripe: '#ffffff' } },
      { id: 'raketslee', name: 'Raketslee', cost: 3500, boost: 1.5,
        desc: 'Glanzend metaal met vinnen. De snelste slee van de savanne.', look: { type: 'board', color: '#b9c3cc', dark: '#5d6670', curl: true, stripe: '#ffffff', fin: '#d7362b' } },
    ],
  },
  // Vliegers in twee soorten: zwevers (veel lift, wat meer weerstand) en snelvliegers
  // (weinig lift, maar gestroomlijnd: drag < 0 maakt Leeuwtje zelf gladder).
  wings: {
    label: 'Vliegers', icon: '🪁',
    sections: [
      { key: 'glide', one: 'Zwever', label: 'Zwevers', icon: '☁️', color: '#4f8fc0',
        desc: 'Grote, bolle vliegers met veel lift. Je blijft lang hangen, ook als je langzaam gaat, maar ze remmen wat af.' },
      { key: 'speed', one: 'Snelvlieger', label: 'Snelvliegers', icon: '💨', color: '#d0612d',
        desc: 'Smalle, scherpe vliegers. Weinig lift, maar Leeuwtje snijdt door de lucht en houdt zijn vaart. Top met een raket!' },
    ],
    stats: [
      { key: 'lift', label: 'Zweven', better: 'high' },
      { key: 'drag', label: 'Snelheid', better: 'low' },
    ],
    items: [
      { id: 'geen', name: 'Geen vlieger', cost: 0, lift: 0.006, drag: 0,
        desc: 'Leeuwtje spreidt zijn pootjes. Dat helpt… een heel klein beetje.', look: { type: 'none' } },
      // ---- zwevers: elke volgende is op alles minstens zo goed ----
      { id: 'bladeren', kind: 'glide', name: 'Bladervlieger', cost: 50, lift: 0.014, drag: 0.001,
        desc: 'Een groot blad strak over twee stokjes gespannen. Je eerste echte vlieger!', look: { type: 'glider', skin: 'leaf', len: 52, color: '#69a03a', dark: '#3e6020' } },
      { id: 'palmblad', kind: 'glide', name: 'Palmbladvlieger', cost: 100, lift: 0.018, drag: 0.001,
        desc: 'Lange palmbladeren over een frame. Meer lift dan een gewoon blad.', look: { type: 'glider', skin: 'palm', len: 58, color: '#5aa83f', dark: '#2f6420' } },
      { id: 'krant', kind: 'glide', name: 'Krantenvlieger', cost: 200, lift: 0.022, drag: 0.0009,
        desc: 'Oude kranten, netjes gevouwen en geplakt. Je kunt er onderweg nog in lezen.', look: { type: 'glider', skin: 'paper', len: 62, color: '#ece7d8', dark: '#8a8578' } },
      { id: 'vlinder', kind: 'glide', name: 'Vlindervlieger', cost: 400, lift: 0.026, drag: 0.0009,
        desc: 'Beschilderd als een reuzenvlinder. Fladdert rustig door de lucht.', look: { type: 'glider', skin: 'butterfly', len: 68, color: '#f28c28', c2: '#3a2a1a' } },
      { id: 'libel', kind: 'glide', name: 'Libellevlieger', cost: 750, lift: 0.03, drag: 0.0008,
        desc: 'Blauw en doorzichtig als een libel. Hangt stil boven de savanne.', look: { type: 'glider', skin: 'butterfly', len: 72, color: '#5ab0d8', c2: '#1f3a5a' } },
      { id: 'doek', kind: 'glide', name: 'Zweefvlieger', cost: 1500, lift: 0.035, drag: 0.0008,
        desc: 'Gestreept zeildoek op een licht frame, met een staartje. Hangt als een wolk in de lucht.', look: { type: 'glider', skin: 'stripes', len: 78, color: '#e0482f', c1: '#e0482f', c2: '#f5c03b', dark: '#a8321f', tail: true, frame: '#8d99a6' } },
      { id: 'zijde', kind: 'glide', name: 'Zijdevlieger', cost: 2500, lift: 0.04, drag: 0.0007,
        desc: 'Paarse zijde, zo licht als een veertje. Je zweeft bijna vanzelf.', look: { type: 'glider', skin: 'stripes', len: 82, color: '#8a5ac8', c1: '#8a5ac8', c2: '#f4eefc', dark: '#5a3a8a', tail: true, frame: '#8d99a6' } },
      { id: 'pelikaan', kind: 'glide', name: 'Pelikaanvlieger', cost: 4000, lift: 0.045, drag: 0.0007,
        desc: 'Grote witte pelikaanveren. Lang en breed, dus heel veel lift.', look: { type: 'glider', skin: 'feather', len: 86, color: '#f4f1ea', dark: '#a9a297', tail: true } },
      { id: 'gier', kind: 'glide', name: 'Giervlieger', cost: 7500, lift: 0.05, drag: 0.0006,
        desc: 'Een enorme vlieger met echte gierenveren. Cirkelt urenlang rond.', look: { type: 'glider', skin: 'vulture', len: 92, color: '#5a3d27', dark: '#3a2616', light: '#efe3cf', tail: true } },
      { id: 'albatros', kind: 'glide', name: 'Albatrosvlieger', cost: 15000, lift: 0.056, drag: 0.0006,
        desc: 'De grootste zwever die er is. Een albatros vliegt de hele oceaan over zonder te klapperen.', look: { type: 'glider', skin: 'vulture', len: 100, color: '#2e2e33', dark: '#18181c', light: '#fbfbf7', tail: true } },
      // ---- snelvliegers ----
      { id: 'riet', kind: 'speed', name: 'Rietpijl', cost: 75, lift: 0.008, drag: -0.0001,
        desc: 'Een smal pijltje van gevlochten riet. Weinig lift, maar je zoeft er lekker mee.', look: { type: 'glider', dart: true, skin: 'reed', len: 44, color: '#d8c27a', dark: '#9c8442' } },
      { id: 'bamboepijl', kind: 'speed', name: 'Bamboepijl', cost: 150, lift: 0.009, drag: -0.0002,
        desc: 'Dun gespleten bamboe, licht en stevig. Iets gladder dan riet.', look: { type: 'glider', dart: true, skin: 'reed', len: 48, color: '#b8c25a', dark: '#6d8f3a' } },
      { id: 'veren', kind: 'speed', name: 'Verenpijl', cost: 300, lift: 0.01, drag: -0.0003,
        desc: 'Gladde witte veren, strak naar achteren gekamd. Mooi gestroomlijnd.', look: { type: 'glider', dart: true, skin: 'feather', len: 52, color: '#fbf8f2', dark: '#bdb4a6' } },
      { id: 'mus', kind: 'speed', name: 'Musvlieger', cost: 600, lift: 0.011, drag: -0.0004,
        desc: 'Klein en bruin, net als een mus. Wipt vlot door de lucht.', look: { type: 'glider', dart: true, skin: 'swallow', len: 55, color: '#8a6a4a', dark: '#5a4230', light: '#efe3cf', tail: true } },
      { id: 'zwaluw', kind: 'speed', name: 'Zwaluwvlieger', cost: 1000, lift: 0.012, drag: -0.0005,
        desc: 'Donkerblauw met een gespleten staart, net als een zwaluw. Scheert razendsnel door de lucht.', look: { type: 'glider', dart: true, skin: 'swallow', len: 58, color: '#27407a', dark: '#152548', light: '#f3e2cf', tail: true } },
      { id: 'spreeuw', kind: 'speed', name: 'Spreeuwvlieger', cost: 2000, lift: 0.013, drag: -0.0006,
        desc: 'Glanzend groenzwart. Spreeuwen vliegen in zwermen, en dit is de snelste.', look: { type: 'glider', dart: true, skin: 'swallow', len: 60, color: '#2a3a2a', dark: '#141c14', light: '#c8d8a8', tail: true } },
      { id: 'valk', kind: 'speed', name: 'Valkvlieger', cost: 3500, lift: 0.014, drag: -0.0007,
        desc: 'Zo snel als een duikende valk. Met een raket erbij ben je niet te houden.', look: { type: 'glider', dart: true, skin: 'falcon', len: 62, color: '#8a6a4a', dark: '#4e3826', light: '#e9dcc6', tail: true, frame: '#5d6670' } },
      { id: 'havik', kind: 'speed', name: 'Havikvlieger', cost: 6000, lift: 0.015, drag: -0.0008,
        desc: 'Grijs en scherp als een havik. Snijdt door de wind.', look: { type: 'glider', dart: true, skin: 'falcon', len: 66, color: '#6e7680', dark: '#3e444c', light: '#eef0f2', tail: true, frame: '#5d6670' } },
      { id: 'gierzwaluw', kind: 'speed', name: 'Gierzwaluwvlieger', cost: 10000, lift: 0.016, drag: -0.0009,
        desc: 'Gierzwaluwen slapen zelfs in de lucht. Deze landt bijna nooit.', look: { type: 'glider', dart: true, skin: 'swallow', len: 70, color: '#3a3a40', dark: '#1c1c22', light: '#d8d8dc', tail: true } },
      { id: 'slechtvalk', kind: 'speed', name: 'Slechtvalkvlieger', cost: 20000, lift: 0.017, drag: -0.001,
        desc: 'Het snelste dier van de wereld. Sneller kan niet.', look: { type: 'glider', dart: true, skin: 'falcon', len: 74, color: '#4a5a78', dark: '#26304a', light: '#f2efe6', tail: true, frame: '#5d6670' } },
    ],
  },
  // Raketten in drie soorten (kind): hoe je ze bedient met spatie.
  rocket: {
    label: 'Raketten', icon: '🚀',
    sections: [
      { key: 'hold', one: 'Doorbrander', label: 'Doorbranders', icon: '🔥', color: '#d0612d', how: 'Spatie ingedrukt houden',
        desc: 'Houd spatie ingedrukt: hij brandt zolang je drukt. Loslaten is uit. Zo verdeel je je brandstof zelf.' },
      { key: 'oneshot', one: 'Eenmaler', label: 'Eenmalers', icon: '💥', color: '#b8322a', how: 'Eén tik: brandt tot hij leeg is',
        desc: 'Tik op spatie en hij gaat af… en stopt pas als alles op is. Superkrachtig, maar niet te stoppen!' },
      { key: 'shots', one: 'Knaller', label: 'Knallers', icon: '🎆', color: '#6a46a8', how: 'Elke tik: één knal',
        desc: 'Je brandstof zit in losse ladingen (vier, vijf of zes). Elke tik op spatie geeft één korte, keiharde duw.' },
    ],
    stats: [
      { key: 'thrust', label: 'Kracht', better: 'high' },
      { key: 'burn', label: 'Zuinigheid', better: 'low' },
    ],
    items: [
      { id: 'geen', name: 'Geen raket', cost: 0, thrust: 0, burn: 1,
        desc: 'Nog geen raket. Brandstof heb je dan ook niet nodig.', look: { type: 'none' } },
      // ---- doorbranders ----
      { id: 'kokosnoot', kind: 'hold', name: 'Kokosnootraket', cost: 100, thrust: 14, burn: 1,
        desc: 'Een uitgeholde kokosnoot vol bruispoeder.', look: { type: 'coconut' } },
      { id: 'bamboe', kind: 'hold', name: 'Bamboeraket', cost: 200, thrust: 16, burn: 0.9,
        desc: 'Licht en hol: iets sterker dan een kokosnoot, en je brandstof gaat langer mee.', look: { type: 'bamboo' } },
      { id: 'ketel', kind: 'hold', name: 'Fluitketel', cost: 400, thrust: 20, burn: 0.85,
        desc: 'Een fluitende theeketel die stoom naar achteren blaast. Sterker en zuiniger dan bamboe.', look: { type: 'kettle', color: '#d7362b' } },
      { id: 'stoom', kind: 'hold', name: 'Stoomtrommel', cost: 1000, thrust: 26, burn: 0.8,
        desc: 'Een koperen stoomketel met een schoorsteentje. Puft je flink vooruit.', look: { type: 'boiler', color: '#c9823a' } },
      { id: 'straal', kind: 'hold', name: 'Straalmotor', cost: 2500, thrust: 33, burn: 0.75,
        desc: 'Een echte straalmotor. Sterk en betrouwbaar.', look: { type: 'tube', color: '#8d99a6', tip: '#333', len: 30 } },
      { id: 'komeet', kind: 'hold', name: 'Komeetmotor', cost: 7500, thrust: 42, burn: 0.7,
        desc: 'Zo snel als een vallende ster.', look: { type: 'tube', color: '#3a4fb8', tip: '#ffd23f', len: 34 } },
      // ---- eenmalers ----
      { id: 'vuurpijl', kind: 'oneshot', name: 'Vuurpijl', cost: 250, thrust: 22, burn: 2.4,
        desc: 'Eén vuurpijl. Aansteken en… fssssjt! Niet meer te stoppen.', look: { type: 'firework', n: 1 } },
      { id: 'vuurwerk', kind: 'oneshot', name: 'Vuurwerkpakket', cost: 600, thrust: 30, burn: 2.3,
        desc: 'Drie vuurpijlen aan elkaar geknoopt. Eén keer aansteken en… sssst… BOEM, tot ze op zijn!', look: { type: 'firework' } },
      { id: 'limo', kind: 'oneshot', name: 'Limonaderaket', cost: 1000, thrust: 38, burn: 2.2,
        desc: 'Een fles prik, flink geschud. Dop eraf en spuiten maar!', look: { type: 'bottle', color: '#3f9a4a', label: 'LIM' } },
      { id: 'bruis', kind: 'oneshot', name: 'Bruisbesraket', cost: 2000, thrust: 46, burn: 2.1,
        desc: 'Flink schudden, kurk eruit en gaan! Superkrachtig, maar niet meer te stoppen.', look: { type: 'bottle', color: '#7b3fb8' } },
      { id: 'vulkaan', kind: 'oneshot', name: 'Vulkaanraket', cost: 4000, thrust: 58, burn: 2,
        desc: 'Gevuld met heet vulkaanpoeder. Eén keer aan en hij spuwt vuur tot hij leeg is.', look: { type: 'tube', color: '#b8322a', tip: '#ffb02e', len: 32 } },
      { id: 'zon', kind: 'oneshot', name: 'Zonnevlam', cost: 10000, thrust: 75, burn: 1.9,
        desc: 'Een stukje zon in een buis. Het felste wat er is.', look: { type: 'tube', color: '#f5c03b', tip: '#e0482f', len: 36 } },
      // ---- knallers ----
      { id: 'klapper', kind: 'shots', name: 'Klappertjes', cost: 200, thrust: 45, burn: 4, shots: 4,
        desc: 'Een rolletje klappertjes. Vier keer PATS!', look: { type: 'peas', color: '#d7362b', pea: '#f08a7a' } },
      { id: 'erwt', kind: 'shots', name: 'Knalerwten', cost: 500, thrust: 60, burn: 4, shots: 4,
        desc: 'Een peul met vier knalerwten. Elke tik: PANG! Een korte, harde duw vooruit.', look: { type: 'peas' } },
      { id: 'popcorn', kind: 'shots', name: 'Popcornknallers', cost: 1000, thrust: 70, burn: 4, shots: 5,
        desc: 'Vijf maïskolfjes die openploffen. Pop, pop, pop, pop, POP!', look: { type: 'peas', color: '#f5c03b', pea: '#fff3c4' } },
      { id: 'donder', kind: 'shots', name: 'Donderbussen', cost: 2500, thrust: 100, burn: 4, shots: 5,
        desc: 'Dikke buizen naast elkaar. Elke tik laat er één donderen. Vijf keer!', look: { type: 'quad', color: '#4a5560', tip: '#e0482f' } },
      { id: 'kogel', kind: 'shots', name: 'Kanonskogels', cost: 5000, thrust: 120, burn: 4, shots: 5,
        desc: 'Vijf kanonnetjes op je rug. Elke tik: KABOEM!', look: { type: 'quad', color: '#2e2e33', tip: '#c9a14a' } },
      { id: 'onweer', kind: 'shots', name: 'Bliksembussen', cost: 10000, thrust: 140, burn: 4, shots: 6,
        desc: 'Zes knallen zo hard als de donder, met een flits erbij.', look: { type: 'quad', color: '#3a4fb8', tip: '#ffd23f' } },
    ],
  },
  // Lading: het vierde vak. Weegt wat (Leeuwtje wordt zwaarder: lift, weerstand en raket werken minder hard),
  // maar doet iets leuks. Shift (of E) = lading gebruiken.
  payload: {
    label: 'Lading', icon: '🎒',
    note: '⚖️ Let op: lading weegt wat. Hoe zwaarder, hoe minder Leeuwtje zweeft, hoe minder de lucht hem afremt en hoe minder hard je raket duwt. Op elke kaart zie je hoeveel.',
    sections: [
      { key: 'drop', one: 'Afwerpen', label: 'Afwerpen', icon: '🥥', color: '#7a5a2a', how: 'Shift of E: laten vallen',
        desc: 'Druk op Shift (of E) om er één te laten vallen. Hoe hoger je loslaat, hoe meer munten. Raak je een obstakel, dan krijgt dat een flinke klap!' },
      { key: 'charm', one: 'Gelukspakje', label: 'Gelukspakjes', icon: '🍀', color: '#3f8a4f', how: 'Werkt vanzelf',
        desc: 'Gaan gewoon mee in je rugzak en doen vanzelf iets handigs tijdens de vlucht.' },
      { key: 'trick', one: 'Trucje', label: 'Trucjes', icon: '🎩', color: '#6a46a8', how: 'Shift of E: één keer',
        desc: 'Eén keer te gebruiken per vlucht: druk op Shift (of E) op het goede moment.' },
    ],
    stats: [
      { key: 'power', label: 'Effect', better: 'high' },
      { key: 'weight', label: 'Lichtheid', better: 'low' },
    ],
    items: [
      { id: 'geen', name: 'Geen lading', cost: 0, power: 0, weight: 0,
        desc: 'Lekker licht: niks mee.', look: { type: 'none' } },
      // ---- afwerpen ----
      { id: 'kokos', kind: 'drop', name: 'Kokosnoten', cost: 75, power: 3, weight: 0.12, count: 3, pay: 0.4, dmg: 150,
        does: 'Drie noten. Shift: laat er één vallen. 0,4 munt per meter valhoogte (van 50 m = 20 munten). Obstakel: 150 schade.',
        desc: 'Drie kokosnoten in een netje. Laat ze vallen voor munten (of op een obstakel).', look: { type: 'net', fruit: 'coconut' } },
      { id: 'pinda', kind: 'drop', name: 'Zak pinda\'s', cost: 400, power: 5, weight: 0.1, count: 6, pay: 0.5, dmg: 80,
        does: 'Zes zakjes. Shift: laat er één vallen. 0,5 munt per meter valhoogte. Obstakel: 80 schade.',
        desc: 'Zes zakjes pinda\'s. Klein en licht, dus je kunt er lekker veel laten vallen.', look: { type: 'net', fruit: 'peanut' } },
      { id: 'meloen', kind: 'drop', name: 'Watermeloenen', cost: 1000, power: 8, weight: 0.24, count: 2, pay: 1.3, dmg: 500,
        does: 'Twee meloenen. Shift: laat er één vallen. 1,3 munt per meter valhoogte! Obstakel: 500 schade.',
        desc: 'Twee loodzware watermeloenen. SPLETS! Veel munten en ze slaan obstakels aan gort.', look: { type: 'net', fruit: 'melon' } },
      // ---- gelukspakjes ----
      { id: 'buidel', kind: 'charm', name: 'Muntenbuidel', cost: 200, power: 4, weight: 0.05, effect: 'coins',
        does: 'Elk muntje dat je in de lucht pakt is 2× zoveel waard.',
        desc: 'Elk muntje dat je pakt is dubbel zoveel waard.', look: { type: 'purse' } },
      { id: 'fluit', kind: 'charm', name: 'Vogelfluitje', cost: 500, power: 6, weight: 0.02, effect: 'birds',
        does: 'Ongeveer 3× zoveel vogelzwermen, en elke zwerm geeft je een zetje.',
        desc: 'Fluit en de vogels komen: veel meer zwermen die je een zetje geven.', look: { type: 'whistle' } },
      { id: 'pomp', kind: 'charm', name: 'Ballonpomp', cost: 1000, power: 7, weight: 0.08, effect: 'balloons',
        does: 'Bijna 2× zoveel ballonnen, en ze duwen je 60% harder omhoog.',
        desc: 'Meer ballonnen in de lucht, en ze duwen je veel harder omhoog.', look: { type: 'pump' } },
      // ---- trucjes ----
      { id: 'veer', kind: 'trick', name: 'Springveer', cost: 300, power: 5, weight: 0.1, count: 1, effect: 'jump',
        does: 'Shift: één keer een grote sprong omhoog, ook vanaf de grond.',
        desc: 'Boing! Eén keer een grote sprong omhoog. Werkt ook als je al over de grond schuift.', look: { type: 'spring' } },
      { id: 'windzak', kind: 'trick', name: 'Windzak', cost: 1500, power: 8, weight: 0.06, count: 1, effect: 'gust',
        does: 'Shift: één keer een flinke windvlaag die je vooruit blaast.',
        desc: 'Een zak vol opgevangen storm. Open hem en een windvlaag blaast je vooruit.', look: { type: 'windbag' } },
    ],
  },
};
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
  { id: 'baobab', name: 'Reuzenbaobab', x: 300, height: 45, width: 22, hp: 500, bonus: 250 },
  { id: 'rotsmuur', name: 'Rotsmuur', x: 1200, height: 110, width: 40, hp: 2500, bonus: 1200 },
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
KH.milestoneReward = (i) => KH.nicePrice(10 * Math.pow(KH.priceStep, i)); // 10, 19, 35, 65, 120, 220, 400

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
  { id: 'voltreffer', tier: 'zilver', icon: '🎯', name: 'Voltreffer', desc: 'Raak een obstakel met je lading.', check: (c) => c.stats.payloadHits >= 1 },
  { id: 'knaller', tier: 'brons', icon: '🎆', name: 'Knaller', desc: 'Gebruik alle vier de knallen in één vlucht.', check: (c) => c.stats.shotsUsed >= 4 },
  { id: 'verzamelaar', tier: 'goud', icon: '🪁', name: 'Verzamelaar', desc: 'Heb alle vliegers.', check: (c) => c.save.owned.wings.length >= KH.catalog.wings.items.length },
];

// ---------- Zwarte Markt: permanente upgrades voor maanmunten ----------
// cost[i] = prijs voor niveau i+1. Elke upgrade bouwt rustig op: niveau 1/2/3 = 5% / 10% / 15% (totaal).
// what = waarop het effect werkt; sign = '+' of '−'. flight.js leest het effect met KH.bonusPct.
KH.bonusSteps = [0, 5, 10, 15];
KH.bonusShop = [
  { id: 'geluk', icon: '🐾', name: 'Gouden pootje', desc: 'Een gelukspootje: elke vlucht levert meer munten op.', what: 'munten', sign: '+', cost: [2, 3, 4] },
  { id: 'vacht', icon: '🧴', name: 'Glimvet', desc: 'Smeer je vacht in en je zoeft harder van de schans.', what: 'schanssnelheid', sign: '+', cost: [1, 2, 3] },
  { id: 'stroomlijn', icon: '💨', name: 'Gekamde manen', desc: 'Manen strak naar achteren: minder luchtweerstand.', what: 'luchtweerstand', sign: '−', cost: [2, 3, 4] },
  { id: 'tank', icon: '🛢️', name: 'Geheime tank', desc: 'Een extra tankje, verstopt onder je sjaal: meer brandstof.', what: 'brandstof', sign: '+', cost: [1, 2, 3] },
  { id: 'magneet', icon: '🧲', name: 'Muntmagneet', desc: 'Muntjes, ballonnen en vogels pak je al van verder weg.', what: 'pakafstand', sign: '+', cost: [2, 3, 4] },
  { id: 'kop', icon: '⛑️', name: 'IJzeren helm', desc: 'Obstakels krijgen meer schade als je ertegenaan knalt.', what: 'schade', sign: '+', cost: [2, 3, 4] },
];
KH.bonusLevel = (save, id) => (save.bonus && save.bonus[id]) || 0;
// effect als fractie: 0, 0.05, 0.10 of 0.15
KH.bonusPct = (save, id) => KH.bonusSteps[Math.min(3, KH.bonusLevel(save, id))] / 100;
