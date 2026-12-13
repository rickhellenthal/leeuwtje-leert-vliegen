// Spelverloop: titel → winkel → vlucht → uitslag → winkel …
(function () {
  const C = KH.config;
  const renderer = new KH.Renderer(document.getElementById('game'));
  let save = KH.loadSave();

  // Testhulp: index.html?geld=5000 geeft extra munten.
  const bonus = Number(new URLSearchParams(location.search).get('geld'));
  if (bonus > 0) { save.money += bonus; KH.storeSave(save); }

  let state = 'title';
  let flight = new KH.Flight(save, 'idle');
  renderer.updateCamera(flight, 0, true);

  function goShop() {
    state = 'shop';
    flight = new KH.Flight(save, 'idle');
    renderer.updateCamera(flight, 0, true);
    KH.ui.renderShop(save, buy);
    KH.ui.show('shop');
  }

  function buy(key) {
    const next = KH.upgrades[key].levels[save.levels[key] + 1];
    if (!next || save.money < next.cost) return;
    save.money -= next.cost;
    save.levels[key]++;
    KH.storeSave(save);
    goShop();
  }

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
      if (value > r[key] + 0.5 && r[key] > 0) newRecords.push(text);
      r[key] = Math.max(r[key], value);
    };
    check('distance', res.distance, `afstand ${res.distance} m`);
    check('height', flight.stats.maxY, `hoogte ${res.height} m`);
    check('speed', flight.stats.maxSpeed, `snelheid ${res.kmh} km/u`);
    for (const id of flight.stats.broken) save.broken[id] = true;
    save.money += res.total;
    save.totalCoins += flight.stats.coins;
    KH.ui.renderResults(res, save, newRecords);
    save.day++;
    KH.storeSave(save);
    KH.ui.show('results');
  }

  document.getElementById('btn-start').onclick = goShop;
  document.getElementById('btn-launch').onclick = launch;
  document.getElementById('btn-continue').onclick = goShop;
  document.getElementById('btn-reset').onclick = () => {
    if (!confirm('Weet je zeker dat je opnieuw wilt beginnen? Al je voortgang gaat verloren.')) return;
    save = KH.newSave();
    KH.storeSave(save);
    goShop();
  };
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Enter' && e.code !== 'Space') return;
    if (state === 'title') goShop();
    else if (state === 'shop' && e.code === 'Enter') launch();
    else if (state === 'results') goShop();
  });

  // Hoofdlus: vaste natuurkundestap, tekenen zo vaak als de browser wil.
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (state === 'flight') {
      acc += dt;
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
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Handig om in de console mee te testen.
  KH.debug = { get save() { return save; }, get flight() { return flight; }, launch, goShop };
})();
