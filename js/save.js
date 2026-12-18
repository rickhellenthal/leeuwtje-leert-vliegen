// Spelvoortgang: opslaan in de browser (localStorage).
KH.newSave = function () {
  const meters = {};
  for (const key of KH.meterOrder) meters[key] = 0;
  const owned = {}, equipped = {};
  for (const cat of KH.catalogOrder) {
    const first = KH.catalog[cat].items[0].id;
    owned[cat] = [first];
    equipped[cat] = first;
  }
  return {
    money: 0,
    day: 1,
    meters,
    owned,
    equipped,
    damage: {},          // id van obstakel → opgelopen schade (blijft over dagen heen staan)
    timesBroken: {},     // id van obstakel → hoe vaak gesloopt
    seen: {},            // id van obstakel → al eens tegengekomen (in de buurt van de wijzer geweest)
    extra: {},           // extra ladingvakjes (Zwarte Markt): soort ('charm' / 'boom') → id van de lading
    records: { distance: 0, height: 0, speed: 0, duration: 0, earned: 0, stars: 0 }, // earned: meeste munten in één vlucht, stars: meeste sterren in één vlucht (2.9.0)
    milestones: {},      // 'afstand-2' → dag waarop behaald
    medals: {},          // id van medaille → dag waarop behaald
    moon: 0,             // maanmunten (van medailles) voor de Zwarte Markt
    moonScale: 50,       // maanmunten zijn 50× zoveel waard geworden (oude spellen worden bij het laden omgerekend)
    moonRate: 2,         // medailles geven sinds versie 2 meer maanmunten (oude spellen krijgen het verschil erbij)
    bonus: {},           // id van Zwarte-Markt-upgrade → niveau
    rampAngle: null,     // eigen schanshoek (graden) met de Schansmachine; null = standaard (0° = recht vooruit)
    rampAngleV: 2,       // vroeger betekende rampAngle 0 'standaard'; oude spellen worden bij het laden omgezet
    songs: ['basic'],    // vliegliedjes (Zwarte Markt) die je hebt
    song: 'basic',       // welk liedje speelt tijdens het vliegen
    totalCoins: 0,
    combos: {},          // id van raketcombo → dag waarop je er voor het eerst mee vloog
    animals: {},         // soort dier → dag waarop het je voor het eerst hielp
    ending: null,        // dag waarop je het eindfilmpje zag (null = nog niet)
    films: {},           // welke filmpjes je al zag: ijspaleis / maan / vulkaan → dag
    board: null,         // ranglijst (js/leaderboard.js): null = doet niet mee, anders { id, name, sent, queue }
    boardNoteHidden: false, // briefje "wil je meedoen met de ranglijsten?" op het vliegplan weggeklikt
    darkSeen: false,        // al eens bij schemer of nacht gevlogen (dan hangt het briefje over dag en nacht op het vliegplan)
    darkNoteHidden: false,  // dat briefje weggeklikt
    marketNew: [],       // net vrijgekomen op de Zwarte Markt (glinstert de eerstvolgende keer dat je de markt opent)
    stars: 0,            // sterren (hoog in de lucht gevangen) voor de kledingkast
    wardrobe: { owned: [], hat: 'geenhoed', neck: 'geensjaal', suit: 'geenpak', trail: 'wit', kept: [] }, // kledingkast (js/wardrobe.js); wat 0 sterren kost heb je altijd
                         // kept: vrijgespeelde spullen die je houdt, ook nu de grens verder ligt (2.11.0, zie hieronder bij het laden)
  };
};

// Drie opslagplekken. Plek 1 gebruikt de oude sleutel, zodat een bestaand spel daar gewoon staat.
KH.saveSlots = 3;
KH.slotKey = (slot) => (slot <= 1 ? KH.config.saveKey : `${KH.config.saveKey}-slot${slot}`);
KH.slotExists = (slot) => { try { return !!localStorage.getItem(KH.slotKey(slot)); } catch (e) { return false; } };
KH.deleteSlot = (slot) => { try { localStorage.removeItem(KH.slotKey(slot)); } catch (e) { /* niets */ } };

// Spullen die uit de winkel zijn gehaald: wie ze had, krijgt zijn geld terug.
KH.retiredItems = { payload: { kompas: 3500 } }; // Windkompas: te sterk (gratis afstand bij elke lange zweefvlucht)
// Niveaus van de Zwarte Markt die er niet meer zijn (prijs in maanmunten van niveau 4, 5, …): wie ze had, krijgt ze terug.
KH.retiredBonusLevels = { tank: [400, 600, 800] }; // Geheime tank ging per ongeluk tot niveau 6, nu weer tot 3

// Oude id → nieuwe id (de geheime obstakels achter het IJspaleis en hun medailles kregen een ander uiterlijk)
KH.renamedObstacles = { sneeuwpop: 'basalt', mammoet: 'trol', ijsvulkaan: 'vulkaan' };
KH.renamedMedals = { sneeuwpopsloper: 'basaltbreker', mammoetbevrijder: 'trollenwekker' };

KH.loadSave = function (slot = 1) {
  try {
    const raw = localStorage.getItem(KH.slotKey(slot));
    if (!raw) return KH.newSave();
    // Vul ontbrekende velden aan, zodat oude saves blijven werken als er iets bijkomt.
    const fresh = KH.newSave();
    const data = JSON.parse(raw);
    // oude spellen: maanmunten waren 1/2/3 per medaille, nu 50/100/150 (en de Zwarte Markt rekent mee)
    if (!data.moonScale) { data.moon = (data.moon || 0) * 50; data.moonScale = 50; }
    // medailles geven nu meer maanmunten: wat je al had, levert alsnog het verschil op
    if (!data.moonRate) {
      for (const id of Object.keys(data.medals || {})) {
        const m = KH.medals.find((x) => x.id === id);
        if (m) data.moon = (data.moon || 0) + KH.medalTiers[m.tier].points - KH.oldMedalPoints[m.tier];
      }
      data.moonRate = 2;
    }
    // Op de maan geland maar geen medaille 'maan' (en dus geen maanspullen)? Dat gebeurde als de pagina dichtging
    // tijdens het filmpje: dat werd al opgeslagen, de medaille pas bij de uitslag erna. Vóór het maanfilmpje
    // speelde bij een maanlanding het eindfilmpje (save.ending), dus zonder gesloopt IJspaleis was dat de maan.
    data.medals = data.medals || {};
    if (!data.medals.maan) {
      const films = data.films || {};
      const palace = (data.timesBroken && data.timesBroken.ijspaleis) || data.medals.paleisbreker;
      const height = (data.records && data.records.height) || 0;
      if (films.maan || (data.ending && !palace) || height >= KH.config.moonHeight - 50) {
        data.medals.maan = films.maan || data.ending || data.day || 1;
        data.moon = (data.moon || 0) + KH.medalTiers.goud.points;
      }
    }
    // De geheime obstakels achter het IJspaleis hadden eerst andere namen (sneeuwpop, mammoet, ijsvulkaan):
    // wat je daarvan al had (gezien, schade, gesloopt, medailles), komt op de nieuwe naam te staan.
    for (const [from, to] of Object.entries(KH.renamedObstacles)) {
      for (const k of ['seen', 'damage', 'timesBroken']) {
        const o = data[k];
        if (o && o[from] != null) { o[to] = (o[to] || 0) + o[from]; delete o[from]; }
      }
    }
    for (const [from, to] of Object.entries(KH.renamedMedals)) {
      if (data.medals[from] != null) { if (data.medals[to] == null) data.medals[to] = data.medals[from]; delete data.medals[from]; }
    }
    // oude spellen: rampAngle 0 betekende 'standaard'; nu is 0° een echte keuze (recht vooruit)
    if (!data.rampAngleV) { if (!data.rampAngle) data.rampAngle = null; data.rampAngleV = 2; }
    for (const [cat, items] of Object.entries(KH.retiredItems)) {
      const owned = (data.owned && data.owned[cat]) || [];
      for (const [id, refund] of Object.entries(items)) {
        if (!owned.includes(id)) continue;
        data.owned[cat] = owned.filter((o) => o !== id);
        data.money = (data.money || 0) + refund;
        if (data.equipped && data.equipped[cat] === id) data.equipped[cat] = fresh.equipped[cat];
      }
    }
    for (const [id, prices] of Object.entries(KH.retiredBonusLevels)) {
      const b = KH.bonusShop.find((x) => x.id === id);
      const lvl = data.bonus && data.bonus[id];
      if (!b || !lvl || lvl <= b.cost.length) continue;
      data.moon = (data.moon || 0) + prices.slice(0, lvl - b.cost.length).reduce((a, c) => a + c, 0);
      data.bonus[id] = b.cost.length;
    }
    // 2.11.0: het lavaland (en daarmee het Lavaspoor) schoof op van 16.600 naar 19.000 m. Wie al verder dan de oude grens
    // kwam, houdt het spoor (unlockWas). Spellen van vóór 2.11.0 hebben nog geen wardrobe.kept: dan één keer nakijken.
    if (!data.wardrobe || !data.wardrobe.kept) {
      const far = (data.records && data.records.distance) || 0;
      data.wardrobe = { ...data.wardrobe, kept: KH.wardrobe.trails.filter((it) => it.unlockWas != null && far >= it.unlockWas).map((it) => it.id) };
    }
    // 2.13.0: nieuwe spellen beginnen zonder sjaal. Wie al speelde had altijd de rode sjaal om (ook als er nog
    // niets gekozen was): die houdt hem om.
    if (!data.wardrobe || !data.wardrobe.neck) data.wardrobe = { ...data.wardrobe, neck: 'rodesjaal' };
    return {
      ...fresh, ...data,
      meters: { ...fresh.meters, ...data.meters },
      owned: { ...fresh.owned, ...data.owned },
      equipped: { ...fresh.equipped, ...data.equipped },
      records: { ...fresh.records, ...data.records },
      wardrobe: { ...fresh.wardrobe, ...data.wardrobe },
      damage: { ...data.damage },
      timesBroken: { ...data.timesBroken },
      seen: { ...data.seen },
      extra: { ...data.extra },
      milestones: { ...data.milestones },
      medals: { ...data.medals },
      bonus: { ...data.bonus },
      combos: { ...data.combos },
      animals: { ...data.animals },
      films: { ...data.films },
    };
  } catch (e) {
    console.warn('Opslag kon niet geladen worden', e);
    return KH.newSave();
  }
};

KH.storeSave = function (save, slot = 1) {
  try {
    save.savedAt = Date.now();
    localStorage.setItem(KH.slotKey(slot), JSON.stringify(save));
    return true;
  } catch (e) {
    console.warn('Opslaan mislukt', e);
    return false;
  }
};

// Helpers
// Extra lading in een vakje van de Zwarte Markt (gelukspakje of springlading), of null.
// Alleen als je het vakje hebt, de lading bezit en hem niet al als gewone lading meeneemt.
KH.extraPayload = (save, kind) => {
  const slot = KH.extraSlots.find((s) => s.kind === kind);
  const id = save.extra && save.extra[kind];
  if (!slot || !id || !KH.hasBonus(save, slot.bonus) || !save.owned.payload.includes(id) || save.equipped.payload === id) return null;
  const it = KH.catalog.payload.items.find((i) => i.id === id);
  return it && it.kind === kind ? it : null;
};
// Een obstakel heb je 'tegengekomen' zodra de wijzer ernaar verscheen (binnen KH.obstacleNear meter).
// Oude saves: wie al zo ver vloog, of het obstakel raakte, heeft hem ook gezien.
KH.obstacleReached = (ob, x) => x >= ob.x - ob.width / 2 - KH.obstacleNear;
KH.obstacleSeen = (save, ob) => !!((save.seen && save.seen[ob.id]) || (save.timesBroken && save.timesBroken[ob.id]) ||
  (save.damage && save.damage[ob.id]) || KH.obstacleReached(ob, (save.records && save.records.distance) || 0));
// Op het vliegplan: gewone obstakels altijd. Een geheim obstakel pas als je alle gewone obstakels minstens één keer
// gesloopt hebt én dit geheime obstakel al eens tegengekomen bent (of je hebt hem toch al gesloopt).
KH.allPlainBroken = (save) => KH.obstacles.every((o) => o.secret || (save.timesBroken && save.timesBroken[o.id]));
KH.obstacleOnPlan = (save, ob) => !ob.secret || !!(save.timesBroken && save.timesBroken[ob.id]) ||
  (KH.allPlainBroken(save) && KH.obstacleSeen(save, ob));
// Staat een medaille in het medaillekistje? Wat je hebt altijd. Platina pas als je hem hebt; de medaille van een
// geheim obstakel (als ❓) pas als dat obstakel op het vliegplan staat.
KH.medalVisible = (save, m) => {
  if (save.medals[m.id]) return true;
  if (m.tier === 'platina') return false;
  if (m.obstacle) return KH.obstacleOnPlan(save, KH.obstacles.find((o) => o.id === m.obstacle));
  return true;
};
KH.item = (cat, id) => KH.catalog[cat].items.find((it) => it.id === id) || KH.catalog[cat].items[0];
KH.gear = (save, cat) => KH.item(cat, save.equipped[cat]);
KH.meterValue = (save, key) => KH.meters[key].value(save.meters[key]);
KH.looks = (save) => ({
  sled: KH.gear(save, 'sled').look,
  wings: KH.gear(save, 'wings').look,
  rocket: KH.gear(save, 'rocket').look,
  payload: KH.gear(save, 'payload').look,
  outfit: KH.outfitOf(save),
  trail: KH.trailOf(save),
});
// gekozen spullen uit de kledingkast (oude spellen hebben nog geen kledingkast: dan het standaard)
KH.wardrobeItem = (save, key) => {
  const sec = KH.wardrobe.sections.find((x) => x.key === key), list = KH.wardrobe[key];
  const id = save.wardrobe && save.wardrobe[sec.slot];
  const it = list.find((x) => x.id === id);
  return it && KH.wardrobeUnlocked(save, it) ? it : list[0]; // nog niet vrijgespeeld telt niet als aan
};
// IJspaleis ooit gesloopt? (timesBroken, en voor heel oude spellen de medailles)
KH.palaceBroken = (save) => !!((save.timesBroken && save.timesBroken.ijspaleis) || (save.medals && (save.medals.paleisbreker || save.medals.einde)));
// Ligt dit spul al op de Zwarte Markt? (b.needs in KH.bonusShop; wat je al gekocht had blijft altijd van jou)
KH.marketUnlocked = (save, b) => !b.needs || KH.hasBonus(save, b.id) || (b.needs === 'ijspaleis' && KH.palaceBroken(save));
// vrij te spelen spullen (it.unlock, zie KH.wardrobe.trails): pas van jou als je ver genoeg kwam, de medaille(s) hebt
// of ooit op het podium van de ranglijst stond
KH.wardrobeUnlocked = (save, it) => !it.unlock
  || !!(save.wardrobe && save.wardrobe.kept && save.wardrobe.kept.includes(it.id)) // al vrijgespeeld vóór de grens verschoof
  || (it.unlock.distance != null && ((save.records && save.records.distance) || 0) >= it.unlock.distance)
  || (it.unlock.medal != null && !!(save.medals && save.medals[it.unlock.medal]))
  || (!!it.unlock.allMedals && KH.medals.every((m) => save.medals && save.medals[m.id]))
  || (it.unlock.podium != null && save.podium != null && save.podium <= it.unlock.podium); // ooit in de top 3 (leaderboard.js)
// Alle spullen die je vrij moet spelen (sporen, de Medaillesjaal …)
KH.wardrobeLockable = () => KH.wardrobe.sections.flatMap((sec) => KH.wardrobe[sec.key].filter((it) => it.unlock));
// Net vrijgespeeld: onthouden (wardrobe.kept), zodat het van jou blijft, ook als er later bijvoorbeeld een medaille bijkomt
KH.keepUnlocked = (save, list) => list.filter((it) => {
  if (!KH.wardrobeUnlocked(save, it)) return false;
  save.wardrobe = save.wardrobe || {};
  save.wardrobe.kept = save.wardrobe.kept || [];
  if (!save.wardrobe.kept.includes(it.id)) save.wardrobe.kept.push(it.id);
  return true;
});
KH.wardrobeOwns = (save, it) => KH.wardrobeUnlocked(save, it) && (it.cost === 0 || !!(save.wardrobe && (save.wardrobe.owned || []).includes(it.id)));
KH.outfitOf = (save) => ({ hat: KH.wardrobeItem(save, 'hats'), neck: KH.wardrobeItem(save, 'necks'), suit: KH.wardrobeItem(save, 'suits') });
KH.trailOf = (save) => KH.wardrobeItem(save, 'trails');
