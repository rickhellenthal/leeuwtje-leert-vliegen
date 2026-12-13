// Spelverloop: titel → winkel → vlucht → uitslag → winkel …
(function () {
  const C = KH.config;
  const renderer = new KH.Renderer(document.getElementById('game'));
  // Het gekozen spel (opslagplek) en of er iets is veranderd sinds de laatste keer opslaan
  let slot = null;
  let save = KH.newSave(); // tot je een spel kiest: alleen voor de schans op de achtergrond
  let unsaved = false;
  const markUnsaved = () => { unsaved = true; KH.ui.setSaveState(false); };

  // Testhulp: index.html?geld=5000 geeft extra munten aan het gekozen spel.
  const bonus = Number(new URLSearchParams(location.search).get('geld'));

  function openSlot(n) {
    slot = n;
    save = KH.loadSave(n);
    if (bonus > 0) save.money += bonus;
    if (!KH.slotExists(n)) KH.storeSave(save, n); // nieuw spel: meteen een plekje reserveren
    unsaved = bonus > 0;
    KH.ui.setSaveState(!unsaved);
    goShop();
  }
  function saveGame() {
    if (!slot) return;
    if (KH.storeSave(save, slot)) { unsaved = false; KH.ui.setSaveState(true, true); }
  }
  function goMenu() {
    if (unsaved && !confirm('Je hebt nog niet opgeslagen. Toch naar het hoofdmenu? Wat je sinds het opslaan deed, ben je dan kwijt.')) return;
    slot = null;
    unsaved = false;
    showTitle();
  }
  function showTitle() {
    state = 'title';
    KH.ui.renderSlots(openSlot);
    KH.ui.show('title');
  }
  // Niet per ongeluk het tabblad sluiten met een niet-opgeslagen spel
  window.addEventListener('beforeunload', (e) => { if (unsaved) { e.preventDefault(); e.returnValue = ''; } });

  let state = 'title';
  let flight = new KH.Flight(save, 'idle');
  renderer.updateCamera(flight, 0, true);

  function goShop() {
    state = 'shop';
    flight = new KH.Flight(save, 'idle');
    renderer.updateCamera(flight, 0, true);
    KH.ui.renderShop(save);
    KH.ui.show('shop');
  }

  // Na een aankoop: opslaan en de winkel (en catalogus) opnieuw tekenen.
  function refresh() {
    markUnsaved();
    flight = new KH.Flight(save, 'idle'); // schans in de achtergrond groeit mee
    renderer.updateCamera(flight, 0, true);
    KH.ui.renderShop(save);
  }

  KH.ui.setHandlers({
    // Meerdere stappen tegelijk: van het huidige niveau tot 'toLevel'.
    buyMeter(key, toLevel) {
      const m = KH.meters[key];
      const lvl = save.meters[key];
      toLevel = Math.min(toLevel, m.steps);
      let cost = 0;
      for (let i = lvl; i < toLevel; i++) cost += m.cost(i);
      if (toLevel <= lvl || save.money < cost) return;
      save.money -= cost;
      save.meters[key] = toLevel;
      refresh();
    },
    buyItem(cat, id) {
      const it = KH.item(cat, id);
      if (save.owned[cat].includes(id) || save.money < it.cost) return;
      save.money -= it.cost;
      save.owned[cat].push(id);
      save.equipped[cat] = id;
      refresh();
    },
    equip(cat, id) {
      if (!save.owned[cat].includes(id)) return;
      save.equipped[cat] = id;
      refresh();
    },
  });

  function launch() {
    state = 'flight';
    KH.ui.hideAll();
    flight = new KH.Flight(save, 'ramp');
    renderer.updateCamera(flight, 0, true);
  }

  function finishFlight() {
    state = 'results';
    const res = flight.results();
    const newRecords = [];
    const r = save.records;
    // Een record melden we pas als er al een vorig record was (dag 1 is altijd een record).
    const check = (key, value, text) => {
      if (value > r[key] + 0.5 && r[key] > 0) newRecords.push('Nieuw record: ' + text);
      r[key] = Math.max(r[key], value);
    };
    check('distance', res.distance, `afstand ${res.distance} m`);
    check('height', flight.stats.maxY, `hoogte ${res.height} m`);
    check('speed', flight.stats.maxSpeed, `snelheid ${res.kmh} km/u`);
    // Schade blijft staan over de dagen heen. Gesloopt? Dan staat er morgen een nieuwe (heel).
    for (const ob of KH.obstacles) {
      if (flight.stats.broken.includes(ob.id)) {
        save.damage[ob.id] = 0;
        save.timesBroken[ob.id] = (save.timesBroken[ob.id] || 0) + 1;
      } else if (flight.stats.damage[ob.id]) {
        save.damage[ob.id] = (save.damage[ob.id] || 0) + flight.stats.damage[ob.id];
        newRecords.push(`De ${ob.name} heeft schade — die blijft staan!`);
      }
    }
    r.duration = Math.max(r.duration || 0, res.duration);
    // Mijlpalen: elk gehaald doel levert eenmalig munten op
    const value = { distance: res.distance, height: res.height, speed: res.kmh, duration: res.duration };
    for (const m of KH.milestones) {
      m.goals.forEach((goal, i) => {
        const id = `${m.key}-${i}`;
        if (save.milestones[id] || value[m.key] < goal) return;
        save.milestones[id] = save.day;
        const reward = KH.milestoneReward(i);
        res.lines.push({ label: `🏅 Mijlpaal: ${goal} ${m.unit} ${m.verb}!`, amount: reward });
        res.total += reward;
      });
    }
    save.money += res.total;
    save.totalCoins += flight.stats.coins;
    KH.ui.renderResults(res, save, newRecords);
    save.day++;
    markUnsaved();
    KH.ui.show('results');
  }

  document.getElementById('btn-launch').onclick = launch;
  document.getElementById('btn-continue').onclick = goShop;
  document.getElementById('btn-save').onclick = saveGame;
  document.getElementById('btn-menu').onclick = goMenu;
  window.addEventListener('keydown', (e) => {
    // Spatie in de werkplaats = altijd "Klaar?": meteen vliegen (ook met de catalogus of mijlpalen open)
    if (state === 'shop' && e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      launch(); // sluit ook de catalogus en de mijlpalen
      return;
    }
    if (KH.ui.boardOpen) {
      if (e.code === 'Escape') KH.ui.closeBoard();
      return;
    }
    if (KH.ui.catalogOpen) {
      if (e.code === 'ArrowLeft') KH.ui.turnPage(-1);
      else if (e.code === 'ArrowRight') KH.ui.turnPage(1);
      else if (e.code === 'Escape') KH.ui.closeCatalog();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS' && slot) { e.preventDefault(); saveGame(); return; }
    if (e.code !== 'Enter' && e.code !== 'Space') return;
    if (state === 'shop' && e.code === 'Enter') launch();
    else if (state === 'results') goShop();
  });

  // Hoofdlus: vaste natuurkundestap, tekenen zo vaak als de browser wil.
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (state === 'flight') {
      acc += dt * C.timeScale;
      while (acc >= C.physicsStep) {
        flight.step(C.physicsStep, KH.input);
        acc -= C.physicsStep;
      }
      if (flight.phase === 'done') finishFlight();
    } else {
      flight.time += dt;
    }
    renderer.updateCamera(flight, dt);
    renderer.render(flight, save, state === 'flight');
    if (state === 'shop') KH.ui.animate(now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Handig om in de console mee te testen.
  KH.debug = { get save() { return save; }, get flight() { return flight; }, get slot() { return slot; }, launch, goShop, openSlot, goMenu };
  showTitle();
})();
