// Spelverloop: titel → winkel → vlucht → uitslag → winkel …
(function () {
  const C = KH.config;
  const sfx = (name, arg) => KH.sfx && KH.sfx.play(name, arg); // geluidseffecten (js/sfx.js)
  const renderer = new KH.Renderer(document.getElementById('game'));
  // Het gekozen spel (opslagplek) en of er iets is veranderd sinds de laatste keer opslaan
  let slot = null;
  let save = KH.newSave(); // tot je een spel kiest: alleen voor de schans op de achtergrond
  // Automatisch opslaan na elke aankoop en elke vlucht
  const autoSave = () => { if (slot) KH.storeSave(save, slot); };
  // Ranglijst (js/leaderboard.js): na het versturen opslaan, maar alleen als dit spel nog open is
  const boardPersist = (s) => () => { if (s === save && slot) autoSave(); };

  function openSlot(n) {
    const isNew = !KH.slotExists(n);
    slot = n;
    save = KH.loadSave(n);
    autoSave(); // nieuw spel: meteen een plekje reserveren
    // records die vorige keer niet verstuurd konden worden; daarna kijken of je op het podium staat (podiumsporen)
    { const s = save; KH.board.sync(s, boardPersist(s)).then(() => KH.board.checkPodium(s, boardPersist(s))); }
    // Nieuw spel: eerst het filmpje van Leeuwtje op de rots (index.html?intro=0 slaat het over)
    if (isNew && new URLSearchParams(location.search).get('intro') !== '0') playIntro();
    else goShop();
  }
  function playIntro() {
    state = 'intro';
    KH.ui.hideAll();
    // Na het filmpje meteen de eerste vlucht in, de werkplaats komt daarna
    KH.intro.play(() => { KH.input.keys.clear(); launch(); });
  }
  function goMenu() {
    autoSave();
    slot = null;
    showTitle();
  }
  function showTitle() {
    state = 'title';
    KH.ui.renderSlots(openSlot);
    KH.ui.show('title');
  }

  let state = 'title';
  // Net van de uitslag in de werkplaats? Dan even geen spatie/Enter, zodat wie na de uitslag op spatie blijft rammen
  // niet zonder het te zien door de werkplaats heen schiet (klikken werkt meteen). Op het vliegplan start spatie meteen.
  let keysLockedUntil = 0;
  const lockKeys = (ms) => { keysLockedUntil = performance.now() + ms; };
  const keysLocked = () => performance.now() < keysLockedUntil;
  let flight = new KH.Flight(save, 'idle');
  renderer.updateCamera(flight, 0, true);

  // Medailles die alleen van je spullen/spaarpot afhangen (anytime in config.js, zoals de verzamelmedailles):
  // die krijg je meteen in de werkplaats, niet pas na je volgende vlucht. Kaartje rechtsboven, net als tijdens het vliegen.
  function shopMedals() {
    const lockedBefore = KH.wardrobeLockable().filter((it) => !KH.wardrobeUnlocked(save, it));
    const got = [];
    for (const m of KH.medals) {
      if (!m.anytime || save.medals[m.id] || !m.check({ save })) continue;
      save.medals[m.id] = save.day;
      save.moon += KH.medalTiers[m.tier].points;
      got.push(m);
    }
    if (got.length) {
      setTimeout(() => sfx('medaille'), 250); // na het kassageluidje
      // net de laatste medaille gehaald? Dan hangt er iets nieuws in de Wolkenboetiek
      for (const it of KH.keepUnlocked(save, lockedBefore)) got.push({ tier: 'platina', icon: '🔓', name: it.name, kind: KH.t('VRIJGESPEELD · WOLKENBOETIEK') });
      KH.ui.medalToasts(got);
    }
  }

  function goShop(fromResults = false) {
    state = 'shop';
    if (fromResults) lockKeys(1500);
    shopMedals(); // oude spellen die al aan een verzamelmedaille voldoen
    autoSave();
    flight = new KH.Flight(save, 'idle');
    renderer.updateCamera(flight, 0, true);
    if (KH.raceKnown(save)) KH.rivals.refresh(); // wie er straks voorbij de vulkaan meevliegen (js/rivals.js)
    KH.ui.renderShop(save);
    KH.ui.show('shop');
  }

  // Na een aankoop: opslaan en de winkel (en catalogus) opnieuw tekenen.
  function refresh() {
    shopMedals();
    autoSave();
    flight = new KH.Flight(save, 'idle'); // schans in de achtergrond groeit mee
    renderer.updateCamera(flight, 0, true);
    KH.ui.renderShop(save);
  }

  // Testhulp, typ in de console van de browser (F12): KH.geef(10000, 5) = 10.000 munten en 5 maanmunten erbij.
  // Werkt alleen in de werkplaats van een geopend spel; het wordt meteen opgeslagen.
  KH.geef = (munten = 0, maan = 0) => {
    if (state !== 'shop') return KH.t('Open eerst een spel (in de werkplaats).');
    save.money += munten;
    save.moon = (save.moon || 0) + maan;
    refresh();
    return `🪙 ${save.money.toLocaleString(KH.locale)} · 🌙 ${save.moon}`;
  };

  KH.ui.setHandlers({
    // het briefje "wil je meedoen met de ranglijsten?" op het vliegplan voorgoed weghalen (voor dit spel)
    hideBoardNote() { save.boardNoteHidden = true; autoSave(); },
    // en het briefje over dag en nacht (js/daynight.js)
    hideDarkNote() { save.darkNoteHidden = true; autoSave(); },
    // Meerdere stappen tegelijk: van het huidige niveau tot 'toLevel'.
    buyMeter(key, toLevel) {
      const m = KH.meters[key];
      const lvl = save.meters[key];
      toLevel = Math.min(toLevel, KH.meterSteps(save, key));
      let cost = 0;
      for (let i = lvl; i < toLevel; i++) cost += m.cost(i);
      if (toLevel <= lvl) return;
      if (save.money < cost) return sfx('nee');
      sfx('kopen');
      save.money -= cost;
      save.meters[key] = toLevel;
      refresh();
    },
    // asExtra: gekocht via het bonusbriefje → meteen in het extra vakje in plaats van als gewone lading
    buyItem(cat, id, asExtra) {
      const it = KH.item(cat, id);
      if (save.owned[cat].includes(id)) return;
      if (save.money < it.cost) return sfx('nee');
      sfx('kopen');
      save.money -= it.cost;
      save.owned[cat].push(id);
      if (asExtra) save.extra[it.kind] = id;
      else save.equipped[cat] = id;
      refresh();
    },
    // Zwarte Markt geopend: wat er nieuw was heeft nu geglinsterd
    marketSeen() { save.marketNew = []; autoSave(); },
    // Zwarte Markt: volgend niveau van een permanente upgrade kopen met maanmunten
    buyBonus(id) {
      const b = KH.bonusShop.find((x) => x.id === id);
      const lvl = KH.bonusLevel(save, id);
      if (!b || lvl >= b.cost.length || !KH.marketUnlocked(save, b)) return false;
      if (save.moon < b.cost[lvl]) { sfx('nee'); return false; }
      sfx('maankopen');
      save.moon -= b.cost[lvl];
      save.bonus[id] = lvl + 1;
      refresh();
      return true;
    },
    // Zwarte Markt: een vliegliedje kopen (maanmunten) of kiezen
    buySong(id) {
      const song = KH.songs.find((x) => x.id === id);
      if (!song || save.songs.includes(id)) return false;
      if (save.moon < song.cost) { sfx('nee'); return false; }
      sfx('maankopen');
      save.moon -= song.cost;
      save.songs.push(id);
      save.song = id;
      refresh();
      return true;
    },
    pickSong(id) {
      if (!save.songs.includes(id)) return;
      save.song = id;
      refresh();
    },
    // Schansmachine: eigen hoek van de schansrand
    setRampAngle(deg) {
      if (!KH.hasBonus(save, 'schanshoek')) return;
      save.rampAngle = deg;
      autoSave();
      flight = new KH.Flight(save, 'idle'); // schans in de achtergrond verandert mee
      renderer.updateCamera(flight, 0, true);
    },
    equip(cat, id) {
      if (!save.owned[cat].includes(id)) return;
      sfx('aantrekken');
      save.equipped[cat] = id;
      // als gewone lading meenemen haalt hem uit een extra vakje (je hebt er maar één van)
      if (cat === 'payload') for (const k of Object.keys(save.extra)) if (save.extra[k] === id) save.extra[k] = null;
      refresh();
    },
    // extra ladingvakje (Zwarte Markt) vullen of leegmaken (id = null)
    equipExtra(kind, id) {
      if (id && !save.owned.payload.includes(id)) return;
      sfx(id ? 'aantrekken' : 'uittrekken');
      save.extra[kind] = id;
      if (id && save.equipped.payload === id) save.equipped.payload = KH.catalog.payload.items[0].id;
      refresh();
    },
  });

  // Klaar? Eerst het vliegplan: welke dag, welke obstakels. Spatie (of de knop) en je gaat.
  function openPlan() {
    state = 'plan';
    sfx('papierIn');
    KH.ui.renderPlan(save);
    KH.ui.show('plan');
  }
  // dag en nacht aan- of uitgezet (knop rechtsboven): het briefje op het vliegplan meteen bijwerken
  KH.dayNight.onChange = () => { if (state === 'plan') KH.ui.renderPlan(save); };
  function backToShop() {
    state = 'shop';
    sfx('papierUit');
    KH.ui.show('shop');
  }

  function launch() {
    state = 'flight';
    sfx('go');
    KH.ui.hideAll();
    flight = new KH.Flight(save, 'ramp');
    renderer.updateCamera(flight, 0, true);
  }

  // Pauze: Esc tijdens het vliegen zet alles stil. Verder vliegen, of terug naar de werkplaats
  // (dan telt de vlucht niet mee: geen munten, geen dag voorbij).
  function pause() {
    state = 'paused';
    sfx('pauze');
    KH.input.keys.clear(); // losgelaten toetsen niet blijven vasthouden
    document.getElementById('pause').classList.remove('hidden', 'confirm');
  }
  function resume() {
    sfx('verder');
    document.getElementById('pause').classList.add('hidden');
    KH.input.keys.clear();
    last = performance.now();
    state = 'flight';
  }
  // Terug naar de werkplaats vraagt eerst: weet je het zeker?
  const askQuit = () => document.getElementById('pause').classList.add('confirm');
  const quitAsked = () => document.getElementById('pause').classList.contains('confirm');
  function quitFlight() {
    document.getElementById('pause').classList.add('hidden');
    document.getElementById('pause').classList.remove('confirm');
    goShop();
  }
  document.getElementById('btn-resume').onclick = resume;
  document.getElementById('btn-quit').onclick = askQuit;
  document.getElementById('btn-quit-yes').onclick = quitFlight;
  document.getElementById('btn-quit-no').onclick = resume;

  // Filmpjes na de vlucht, elk één keer per spel: het eindfilmpje (IJspaleis gesloopt), het maanfilmpje (op de maan geland)
  // en het finalefilmpje (Lavavulkaan gesloopt).
  // save.films onthoudt welke je al zag; save.ending blijft de dag van het eindfilmpje (voor de medaille).
  const FILMS = {
    ijspaleis: { due: (f) => f.stats.broken.includes('ijspaleis'), play: (cb) => KH.ending.play(save, cb), seen: () => { if (!save.ending) save.ending = save.day; } },
    maan: { due: (f) => f.stats.moon, play: (cb) => KH.moonFilm.play(save, cb), seen: () => {} },
    // de finale (js/finale.js): daarna vliegen de andere spelers van de ranglijst met je mee (js/rivals.js)
    vulkaan: { due: (f) => f.stats.broken.includes('vulkaan'), play: (cb) => KH.finale.play(save, cb), seen: () => {} },
  };
  const filmsDue = (f) => Object.keys(FILMS).filter((k) => !save.films[k] && FILMS[k].due(f));
  function playEnding(list = ['ijspaleis']) {
    state = 'ending';
    // (niet hier al opslaan: dat gebeurt bij de uitslag, samen met de medailles. Gaat de pagina tijdens het
    // filmpje dicht, dan zie je het de volgende keer gewoon opnieuw en krijg je alsnog je medaille.)
    for (const k of list) { save.films[k] = save.day; FILMS[k].seen(); }
    KH.input.keys.clear();
    const next = (i) => {
      if (i >= list.length) { KH.input.keys.clear(); finishFlight(); return; }
      FILMS[list[i]].play(() => setTimeout(() => next(i + 1), i + 1 < list.length ? 700 : 0));
    };
    next(0);
  }

  function finishFlight() {
    state = 'results';
    const res = flight.results();
    const newRecords = [];
    // cosmetica die je vrijspeelt door ergens te komen of medailles te halen (unlock): welke had je nog niet?
    const lockedBefore = KH.wardrobeLockable().filter((it) => !KH.wardrobeUnlocked(save, it));
    const marketBefore = KH.bonusShop.filter((b) => !KH.marketUnlocked(save, b)); // en wat lag nog niet op de Zwarte Markt?
    const r = save.records;
    // Een record melden we pas als er al een vorig record was (dag 1 is altijd een record).
    const check = (key, value, text) => {
      if (value > r[key] + 0.5 && r[key] > 0) newRecords.push(KH.t('Nieuw record: {wat}', { wat: text }));
      r[key] = Math.max(r[key], value);
    };
    check('distance', res.distance, KH.t('afstand {n} m', { n: res.distance }));
    check('height', flight.stats.maxY, KH.t('hoogte {n} m', { n: res.height }));
    check('speed', flight.stats.maxSpeed, KH.t('snelheid {n} km/u', { n: res.kmh }));
    // Schade blijft staan over de dagen heen. Gesloopt? Dan staat er morgen een nieuwe (heel).
    const secretBefore = KH.obstacles.filter((o) => o.secret && KH.obstacleOnPlan(save, o));
    for (const ob of KH.obstacles) {
      if (KH.obstacleReached(ob, flight.stats.maxX || 0)) save.seen[ob.id] = 1; // tegengekomen: voortaan op het vliegplan
      if (flight.stats.broken.includes(ob.id)) {
        save.damage[ob.id] = 0;
        save.timesBroken[ob.id] = (save.timesBroken[ob.id] || 0) + 1;
      } else if (flight.stats.damage[ob.id]) {
        save.damage[ob.id] = (save.damage[ob.id] || 0) + flight.stats.damage[ob.id];
        newRecords.push(KH.t('{de} {naam} heeft schade — die blijft staan!', { de: KH.lidwoord(ob), naam: ob.name }));
      }
    }
    // net op het vliegplan gekomen: een geheim obstakel (alle gewone gesloopt en deze al eens gezien)
    for (const ob of KH.obstacles) {
      if (ob.secret && !secretBefore.includes(ob) && KH.obstacleOnPlan(save, ob)) {
        newRecords.push(KH.t('🤫 Geheim obstakel ontdekt: {de} {naam}! Hij staat nu op je vliegplan.', { de: KH.lidwoord(ob).toLowerCase(), naam: ob.name }));
      }
    }
    check('duration', res.duration, KH.t('vluchtduur {n} s', { n: res.duration }));
    // Mijlpalen: elk gehaald doel levert eenmalig munten op
    const value = { distance: res.distance, height: res.height, speed: res.kmh, duration: res.duration };
    for (const m of KH.milestones) {
      m.goals.forEach((goal, i) => {
        const id = `${m.key}-${i}`;
        if (save.milestones[id] || value[m.key] < goal) return;
        save.milestones[id] = save.day;
        const reward = KH.milestoneReward(i);
        res.lines.push({ label: `${goal} ${m.unit} ${m.verb}`, amount: reward, milestone: true });
        res.total += reward;
      });
    }
    save.money += res.total;
    save.totalCoins += flight.stats.coins;
    // records voor de ranglijst: meeste munten (alles van deze vlucht, mijlpalen erbij) en meeste sterren in één vlucht
    check('earned', res.total, KH.t('{n} munten in één vlucht', { n: res.total.toLocaleString(KH.locale) }));
    check('stars', flight.stats.stars, KH.t('{n} sterren in één vlucht', { n: flight.stats.stars }));
    // sterren (hoog in de lucht gevangen) voor de kledingkast
    if (flight.stats.stars > 0) {
      save.stars = (save.stars || 0) + flight.stats.stars;
      // een eigen regel in de uitslag (geen munten: het totaal blijft gelijk), na de gewone regels en vóór de mijlpalen
      const at = res.lines.findIndex((l) => l.milestone);
      res.lines.splice(at < 0 ? res.lines.length : at, 0, { label: KH.t('Sterren gevangen'), amount: 0, stars: flight.stats.stars });
    }
    // raketcombo's en dieren die je hielpen onthouden (voor de medailles Combokoning en Dierentuin)
    if (flight.stats.combo && !save.combos[flight.stats.combo]) save.combos[flight.stats.combo] = save.day;
    for (const k of KH.animalKinds(flight.stats)) if (!save.animals[k]) save.animals[k] = save.day;
    // Medailles: eenmalige prestaties, leveren maanmunten op voor de Zwarte Markt
    const newMedals = [];
    for (const m of KH.medals) {
      if (save.medals[m.id] || !m.check({ res, stats: flight.stats, save })) continue;
      save.medals[m.id] = save.day;
      save.moon += KH.medalTiers[m.tier].points;
      newMedals.push(m);
    }
    // net voor het eerst op de maan: vanaf nu staan de maanspullen in de catalogus
    if (newMedals.some((m) => m.id === 'maan')) newRecords.push(KH.t('🌙 Geheim ontdekt: in elke catalogus staan nu maanspullen!'));
    for (const b of marketBefore.filter((x) => KH.marketUnlocked(save, x))) {
      newRecords.push(KH.t('🌙 Nieuw op de Zwarte Markt: {naam}! De hyena heeft ze uit het IJspaleis gepikt.', { naam: b.name }));
      save.marketNew = [...(save.marketNew || []), b.id];
    }
    for (const it of KH.keepUnlocked(save, lockedBefore)) {
      newRecords.push(KH.t('🔓 Nieuwe cosmetica vrijgespeeld: {naam}! Het hangt nu te koop in de Wolkenboetiek.', { naam: it.name }));
    }
    // nieuwe records klaarzetten voor de ranglijst (als dit spel meedoet), met de gegevens van deze vlucht erbij
    KH.board.note(save, KH.version, KH.board.flightData(flight, res));
    KH.ui.renderResults(res, save, newRecords, newMedals);
    save.day++;
    autoSave();
    { const s = save; KH.board.sync(s, boardPersist(s)).then(() => KH.board.checkPodium(s, boardPersist(s))); }
    sfx('papierIn'); // het uitslagbriefje schuift in beeld
    KH.ui.show('results');
  }

  document.getElementById('btn-launch').onclick = openPlan;
  document.getElementById('plan-go').onclick = launch;
  document.getElementById('plan-back').onclick = backToShop;
  // Verder op de uitslag: animatie afmaken → (records/mijlpalen bekijken) → naar de werkplaats
  function resultsNext() {
    if (!KH.ui.resultsDone) KH.ui.finishResults();
    else if (KH.ui.resultsStage === 'lines') KH.ui.showExtras();
    else if (KH.ui.resultsCanLeave) goShop(true);
  }
  document.getElementById('btn-continue').onclick = resultsNext;
  // Klikken op het scorebord werkt net als spatie: animatie afmaken → records/mijlpalen → werkplaats
  document.getElementById('results').addEventListener('click', (e) => {
    if (state !== 'results' || e.target.closest('button')) return; // knoppen doen hun eigen ding
    resultsNext();
  });
  document.getElementById('btn-menu').onclick = goMenu;
  // na kopen/aantrekken in de boutique: opslaan, en Leeuwtje op de schans in de werkplaats meteen in zijn nieuwe kleren
  document.getElementById('btn-wardrobe').onclick = () => KH.wardrobeUI.open(save, () => {
    autoSave();
    if (state === 'shop') flight.looks = KH.looks(save);
  });
  // Ranglijst: vanaf het titelscherm alleen kijken, in de werkplaats ook meedoen
  if (KH.board.enabled) {
    for (const id of ['btn-ranking', 'btn-ranking-title']) document.getElementById(id).classList.remove('hidden');
    document.getElementById('btn-ranking').onclick = () => KH.board.open(save, boardPersist(save));
    document.getElementById('btn-ranking-title').onclick = () => KH.board.open(null);
  }
  window.addEventListener('keydown', (e) => {
    if (state === 'intro' || state === 'ending') return; // de intro en het eindfilmpje luisteren zelf naar toetsen
    if (state === 'flight' && e.code === 'Escape') { e.preventDefault(); pause(); return; }
    if (state === 'paused') {
      // bij de vraag 'weet je het zeker?' sluit alleen Esc (= nee, verder vliegen); spatie/Enter doen niets per ongeluk
      if (quitAsked()) { if (e.code === 'Escape' && !e.repeat) { e.preventDefault(); resume(); } return; }
      if ((e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); resume(); }
      return;
    }
    // Vliegplan: spatie/Enter = vliegen, Esc = terug naar de werkplaats
    if (state === 'plan') {
      if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); if (!keysLocked()) launch(); }
      else if (e.code === 'Escape') backToShop();
      return;
    }
    const popup = KH.ui.boardOpen || KH.ui.medalsOpen || KH.ui.marketOpen || KH.ui.catalogOpen || KH.board.isOpen || KH.wardrobeUI.isOpen;
    // Spatie in de werkplaats = "Klaar?" (naar het vliegplan), maar niet als er nog iets open ligt
    if (state === 'shop' && e.code === 'Space') {
      e.preventDefault();
      if (!popup && !e.repeat && !keysLocked()) openPlan();
      return;
    }
    if (KH.board.isOpen) {
      if (e.code === 'Escape') KH.board.close();
      return;
    }
    if (KH.wardrobeUI.isOpen) {
      if (e.code === 'Escape') KH.wardrobeUI.close();
      return;
    }
    if (KH.ui.boardOpen) {
      if (e.code === 'Escape') KH.ui.closeBoard();
      return;
    }
    if (KH.ui.medalsOpen) {
      if (e.code === 'Escape') KH.ui.closeMedals();
      return;
    }
    if (KH.ui.marketOpen) {
      if (e.code === 'Escape') { if (KH.ui.angleDeskOpen) KH.ui.closeAngleDesk(); else KH.ui.closeMarket(); }
      return;
    }
    if (KH.ui.catalogOpen) {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') KH.ui.turnPage(-1);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') KH.ui.turnPage(1);
      else if (e.code === 'Escape') KH.ui.closeCatalog();
      return;
    }
    if (e.code !== 'Enter' && e.code !== 'Space') return;
    if (state === 'shop' && e.code === 'Enter') { if (!keysLocked()) openPlan(); }
    else if (state === 'results') {
      // eerst de optel-animatie afmaken, dan records/mijlpalen, en pas dan naar de werkplaats
      if (!e.repeat) resultsNext();
    }
  });

  // Muziek: titelscherm en intro = titelmuziek, vliegen = vliegmuziek (harder = meer lagen), Zwarte Markt open = grotmuziek, verder de werkplaats.
  // Snelheidsniveaus in getoonde km/u; omlaag pas een stukje onder de grens, zodat het niet heen en weer springt.
  const MUSIC_KMH = [125, 200, 300]; // vaart, snel, raketsnel
  let musicLevel = 0;
  function updateMusic() {
    const flying = state === 'flight' || state === 'paused';
    let track = state === 'ending' && KH.moonFilm.playing ? 'maan' : state === 'title' || state === 'intro' || state === 'ending' ? 'titel' : 'werkplaats';
    if (flying) { track = KH.song(save).track; if (!KH.music.TRACKS[track]) track = 'vlucht'; } // gekozen liedje (Zwarte Markt)
    else if (state === 'shop' && KH.wardrobeUI.isOpen) track = 'boetiek'; // Wolkenboetiek (kledingkast)
    else if (state === 'shop' && KH.ui.marketOpen) {
      track = 'markt';
      // boekje op de liedjesplank aangewezen: voorproefje van dat vliegliedje (op 'snel', zodat je alle lagen hoort)
      const song = KH.ui.songPreview && KH.songs.find((x) => x.id === KH.ui.songPreview);
      if (song && KH.music.TRACKS[song.track]) track = song.track;
    }
    if (flying && flight.phase !== 'idle') { // ook al op de schans: de muziek bouwt op
      const kmh = KH.kmh(flight.speed);
      while (musicLevel < 3 && kmh >= MUSIC_KMH[musicLevel]) musicLevel++;
      while (musicLevel > 0 && kmh < MUSIC_KMH[musicLevel - 1] * 0.8) musicLevel--;
    } else musicLevel = KH.ui.songPreview && state === 'shop' ? 2 : 0;
    KH.music.update({ track, level: musicLevel, paused: state === 'paused', quick: !!KH.ui.songPreview && state === 'shop' }); // voorproefje: meteen beginnen
    // doorlopende geluidjes: raket, en glijden over de schans of de grond
    if (state === 'flight' && KH.sfx) {
      const kmh = KH.kmh(flight.speed);
      const sliding = (flight.phase === 'ramp' || (flight.onGround && !flight.stuck)) && kmh > 1;
      KH.sfx.loops({
        raket: flight.boosting,
        glij: sliding ? 0.3 + 0.7 * Math.min(1, kmh / 60) : 0,
      });
    } else if (KH.sfx) KH.sfx.loops();
  }

  // Hoofdlus: vaste natuurkundestap, tekenen zo vaak als de browser wil.
  let last = performance.now();
  let acc = 0;
  let prev = null; // stand van Leeuwtje bij de vorige natuurkundestap
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (state === 'flight') {
      acc += dt * C.timeScale;
      while (acc >= C.physicsStep) {
        prev = { x: flight.x, y: flight.y, angle: flight.angle };
        flight.step(C.physicsStep, KH.input);
        acc -= C.physicsStep;
      }
      if (flight.phase === 'done') {
        // De eerste keer het IJspaleis gesloopt of op de maan geland: eerst het filmpje, dan de uitslag
        const due = filmsDue(flight);
        if (due.length) playEnding(due);
        else finishFlight();
      }
    } else if (state !== 'paused') { // in de pauze staat alles stil
      flight.time += dt;
      prev = null;
    }
    // Vloeiend beeld: teken Leeuwtje tussen de vorige en de huidige natuurkundestap in.
    // (Anders schuift hij per beeldje afwisselend 2 en 3 stapjes op en lijkt hij te schokken.)
    const real = { x: flight.x, y: flight.y, angle: flight.angle };
    if (prev && (state === 'flight' || state === 'paused')) {
      const a = acc / C.physicsStep;
      const da = Math.atan2(Math.sin(real.angle - prev.angle), Math.cos(real.angle - prev.angle));
      flight.x = prev.x + (real.x - prev.x) * a;
      flight.y = prev.y + (real.y - prev.y) * a;
      flight.angle = prev.angle + da * a;
    }
    // Zolang de Zwarte Markt het hele scherm bedekt, hoeft het spel eronder niet getekend te worden
    const covered = state === 'intro' || state === 'ending' || (KH.ui.marketCovering && KH.ui.marketCovering());
    renderer.updateCamera(flight, dt);
    // Een tekenfoutje mag nooit het hele spel stilzetten (dan komt de volgende frame nooit): melden en doorgaan
    if (!covered) {
      try { renderer.render(flight, save, state === 'flight' || state === 'paused'); }
      catch (e) { if (!frame.warned) { frame.warned = true; console.error(e); } }
    }
    flight.x = real.x; flight.y = real.y; flight.angle = real.angle;
    if (state === 'shop') KH.ui.animate(now / 1000);
    document.body.classList.toggle('flying', state === 'flight'); // aanraakknoppen alleen tijdens het vliegen (js/touch.js)
    // taalknopje (js/lang.js) weg tijdens het filmpje en de vlucht: wisselen laadt opnieuw en zou die afbreken
    document.body.classList.toggle('no-lang', state === 'intro' || state === 'ending' || state === 'flight' || state === 'paused');
    // raketknop alleen met een raket; ladingknop alleen met lading die je zelf loslaat, zolang er nog iets in zit
    // (zonder raket: dezelfde knop voor de luchtpufjes, zolang je er nog hebt)
    const puffing = !(flight.rocket.thrust > 0);
    document.body.classList.toggle('pad-rocket', !puffing || (flight.puffsLeft == null ? KH.config.puffs.count : flight.puffsLeft) > 0);
    const spaceBtn = document.querySelector('#touch-pad .tp-btn[data-code="Space"]');
    if (spaceBtn && spaceBtn.textContent !== (puffing ? '💨' : '🚀')) spaceBtn.textContent = puffing ? '💨' : '🚀';
    document.body.classList.toggle('pad-payload', (flight.payload.kind === 'drop' || flight.payload.kind === 'trick') && flight.payloadLeft > 0);
    updateMusic();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Handig om in de console mee te testen.
  KH.debug = { get save() { return save; }, get flight() { return flight; }, get slot() { return slot; }, get state() { return state; }, renderer, launch, playEnding, openPlan, goShop, openSlot, goMenu, playIntro };
  showTitle();
  // index.html?einde=1 (eindfilmpje), ?einde=maan (maanfilmpje) of ?einde=vulkaan (finale): alleen het filmpje bekijken
  // (verandert niets aan een spel), daarna terug naar de titel
  const watch = new URLSearchParams(location.search).get('einde');
  if (watch === '1' || watch === 'maan' || watch === 'vulkaan') {
    state = 'ending';
    KH.ui.hideAll();
    ({ maan: KH.moonFilm, vulkaan: KH.finale }[watch] || KH.ending).play(save, () => { KH.input.keys.clear(); showTitle(); });
  }
  // Net van taal gewisseld vanuit de werkplaats (js/lang.js)? Dan hetzelfde spel meteen weer openen.
  const reopen = Number(sessionStorage.getItem('kh-reopen'));
  sessionStorage.removeItem('kh-reopen');
  if (reopen && KH.slotExists(reopen)) openSlot(reopen);
})();
