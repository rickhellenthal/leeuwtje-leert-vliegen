// Schermen in HTML: titel, winkel (meters + uitrusting), catalogus en uitslag.
(function () {
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Math.round(n).toLocaleString('nl-NL');

  const catalogState = { open: false, cat: 'sled', page: 0 };
  let handlers = {}; // { buyMeter, buyItem, equip } uit main.js
  let currentSave = null;

  // Prijs om een meter van stap 'from' naar stap 'to' te brengen.
  const meterCost = (key, from, to) => {
    let c = 0;
    for (let i = from; i < to; i++) c += KH.meters[key].cost(i);
    return c;
  };

  // Stat-balkjes: een omlijnd balkje met 10 vakjes; het slechtste item vult er 1, het beste 10
  function statBars(cat, it) {
    if (!it || it.look.type === 'none') return ''; // niets uitgerust (geen raket, geen vlieger, alleen je buik): geen balkjes
    const c = KH.catalog[cat];
    let html = '';
    for (const st of c.stats) {
      const vals = c.items.map((x) => x[st.key]);
      const min = Math.min(...vals), max = Math.max(...vals);
      let score = max === min ? 1 : (it[st.key] - min) / (max - min);
      if (st.better === 'low') score = 1 - score;
      const filled = 1 + Math.round(score * 9);
      let cells = '';
      for (let b = 0; b < 10; b++) cells += `<i class="${b < filled ? 'on' : ''}"></i>`;
      html += `<div class="stat"><span>${st.label}</span><div class="stat-bar" style="--fill:${filled}">${cells}</div></div>`;
    }
    return html;
  }

  // Uitleg per soort uitrusting (voor het uitlegpapiertje)
  const CAT_HINT = {
    sled: 'Hiermee glijdt Leeuwtje de schans af. Een betere slee gaat sneller. Zodra je van de schans af bent, vliegt de slee weg.',
    wings: 'Hiermee zweeft Leeuwtje. Zweven houdt je langer in de lucht; snelheid betekent minder luchtweerstand.',
    rocket: 'Houd spatie ingedrukt voor je raket. Kracht is hoe hard hij duwt, zuinigheid hoe lang je brandstof meegaat.',
  };

  // Uitlegpapiertje: schuift van onderen in beeld bij alles met data-hint
  let hintTimer = null;
  function setupHints() {
    const shop = $('shop'), paper = $('hint-paper');
    shop.addEventListener('mouseover', (e) => {
      const el = e.target.closest('[data-hint]');
      if (!el) return;
      clearTimeout(hintTimer);
      const title = el.dataset.hintTitle || '';
      const itemName = el.dataset.hintItemName || '';
      if ($('hint-title').textContent === title && $('hint-text').textContent === el.dataset.hint &&
          $('hint-item-name').textContent === itemName && paper.classList.contains('show')) return;
      const wasShown = paper.classList.contains('show');
      $('hint-title').textContent = title;
      $('hint-text').textContent = el.dataset.hint;
      // apart gekleurd vakje met het uitgeruste item (naam + beschrijving)
      $('hint-item-name').textContent = itemName;
      $('hint-item-text').textContent = el.dataset.hintItem || '';
      $('hint-item').style.display = itemName ? '' : 'none';
      // hoogte soepel laten meegroeien/krimpen met de tekst
      const cs = getComputedStyle(paper);
      // vaste hoogte (minder verspringen); alleen hoger als de tekst echt niet past
      const minH = parseFloat(cs.minHeight) || 0;
      const h = Math.max(minH, $('hint-inner').offsetHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom));
      if (!wasShown) { paper.style.transition = 'none'; paper.style.height = h + 'px'; void paper.offsetHeight; paper.style.transition = ''; }
      else {
        paper.style.height = h + 'px';
        $('hint-inner').animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
      }
      paper.classList.add('show');
    });
    shop.addEventListener('mouseout', (e) => {
      const from = e.target.closest('[data-hint]');
      const to = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-hint]');
      if (!from || from === to) return;
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => paper.classList.remove('show'), 140);
    });
  }

  // Pagina omslaan: het oude blad draait om de rug, daarna valt het nieuwe blad neer.
  let flip = null;
  function clonePage(el) {
    const c = el.cloneNode(true);
    c.removeAttribute('id');
    c.classList.add('flip-sheet');
    c.style.left = el.offsetLeft + 'px';
    c.style.top = el.offsetTop + 'px';
    c.style.width = el.offsetWidth + 'px';
    c.style.height = el.offsetHeight + 'px';
    return c;
  }
  function pageFlip(dir, render) {
    if (flip) flip.finish();
    const pages = document.querySelector('#catalog .book-pages');
    const L = $('cat-left'), R = $('cat-right');
    const oldL = clonePage(L), oldR = clonePage(R);
    render();
    const newL = clonePage(L), newR = clonePage(R);
    // vooruit: rechterblad draait naar links; achteruit: linkerblad draait naar rechts
    const lift = dir > 0 ? oldR : oldL;   // het blad dat omslaat (voorkant)
    const cover = dir > 0 ? oldL : oldR;  // blijft liggen tot het nieuwe blad landt
    const land = dir > 0 ? newL : newR;   // achterkant van het omslaande blad
    lift.style.transformOrigin = dir > 0 ? 'left center' : 'right center';
    land.style.transformOrigin = dir > 0 ? 'right center' : 'left center';
    land.style.visibility = 'hidden';
    pages.append(cover, lift, land);
    const sign = dir > 0 ? -1 : 1;
    const half = 210;
    const a1 = lift.animate([
      { transform: 'rotateY(0deg)', filter: 'brightness(1)' },
      { transform: `rotateY(${sign * 90}deg)`, filter: 'brightness(0.8)' },
    ], { duration: half, easing: 'ease-in', fill: 'forwards' });
    let done = false;
    const cleanup = () => { if (done) return; done = true; cover.remove(); lift.remove(); land.remove(); flip = null; };
    a1.onfinish = () => {
      if (done) return; // vangnet heeft al opgeruimd
      lift.style.visibility = 'hidden';
      land.style.visibility = 'visible';
      const a2 = land.animate([
        { transform: `rotateY(${-sign * 90}deg)`, filter: 'brightness(0.8)' },
        { transform: 'rotateY(0deg)', filter: 'brightness(1)' },
      ], { duration: half, easing: 'ease-out', fill: 'forwards' });
      a2.onfinish = cleanup;
      if (flip) flip.anim = a2;
    };
    // vangnet: ook als de animatie-signalen niet komen (bijv. verborgen tabblad), altijd opruimen
    const safety = setTimeout(cleanup, half * 2 + 200);
    flip = { anim: a1, finish: () => { clearTimeout(safety); cleanup(); } };
  }

  // Getekende icoontjes voor de mijlpalen (eigen ontwerp, inktlijnen)
  const MS_ICON = {
    distance: '<path d="M3 34h34"/><path d="M5 32 Q17 2 30 27" stroke-dasharray="3 3"/><path d="M31 34V16l7 3.5-7 3.5"/>',
    height: '<path d="M2 35 L14 15 L21 24 L26 18 L38 35Z"/><path d="M31 13V2M27 6l4-4 4 4"/>',
    speed: '<path d="M5 30 A15 15 0 1 1 35 30"/><path d="M20 30 L29 16"/><circle cx="20" cy="30" r="2.2"/><path d="M9 21l2 1M20 15v2M31 21l-2 1"/>',
    duration: '<circle cx="20" cy="23" r="13"/><path d="M20 23V14M20 23l6 4M16 5h8M20 5v5"/>',
  };
  const msIcon = (key) => `<svg viewBox="0 0 40 40" class="ms-icon" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${MS_ICON[key]}</svg>`;
  const boardState = { open: false };
  const popState = { medals: false, market: false };

  // Een overlay "op tafel gooien" en weer weghalen (zelfde animatie als het klembord)
  function throwIn(id) {
    const el = $(id);
    clearTimeout(el._t);
    el.classList.remove('hidden', 'thrown', 'closing');
    void el.offsetWidth;
    el.classList.add('thrown');
  }
  function throwOut(id, stillOpen) {
    const el = $(id);
    el.classList.remove('thrown');
    el.classList.add('closing');
    clearTimeout(el._t);
    el._t = setTimeout(() => {
      if (stillOpen()) return;
      el.classList.remove('closing');
      el.classList.add('hidden');
    }, 380);
  }

  // Wat de hyena van de Zwarte Markt fluistert
  const MARKET_QUOTES = [
    'Psst… jij daar. Ik heb spulletjes die je nergens anders vindt. Alleen voor maanmunten.',
    'Niet zo hard praten. De grote leeuwen hoeven dit niet te weten.',
    'Alles is eerlijk verkregen. Min of meer. Vraag maar niet verder.',
    'Maanmunten? Die krijg je voor medailles. Ik ruil ze graag. Hehehe.',
    'Eenmaal gekocht, voor altijd van jou. Geen garantie. Geen bonnetje.',
  ];

  KH.ui = {
    show(name) {
      for (const id of ['title', 'shop', 'results']) $(id).classList.toggle('hidden', id !== name);
      if (name !== 'shop') {
        this.closeCatalog();
        if (boardState.open) this.closeBoard();
        if (popState.medals) this.closeMedals();
        if (popState.market) this.closeMarket();
      }
    },
    hideAll() { this.show(null); },

    setHandlers(h) { handlers = h; },

    // ---------- winkel ----------
    renderShop(save) {
      currentSave = save;
      $('shop-money').textContent = fmt(save.money);
      $('shop-day').textContent = save.day;
      $('rec-distance').textContent = fmt(save.records.distance) + ' m';
      $('rec-height').textContent = fmt(save.records.height) + ' m';
      $('rec-speed').textContent = fmt(KH.kmh(save.records.speed)) + ' km/u';
      $('shop-moon-n').textContent = fmt(save.moon || 0);
      $('shop-moon').style.display = save.moon > 0 || Object.keys(save.medals || {}).length ? '' : 'none';
      if (popState.market) this.renderMarket();
      this.clearSum();
      this.renderMeters(save);

      // Uitrusting: 2×2 vakken met plaatje, naam en stats; klik om de catalogus te openen.
      // Het vierde vak is (nog) leeg.
      const slots = $('slots');
      slots.innerHTML = '';
      for (const cat of [...KH.catalogOrder, null]) {
        const box = document.createElement('div');
        box.className = 'slot';
        if (!cat) {
          box.classList.add('empty');
          box.dataset.hintTitle = 'Nog leeg';
          box.dataset.hint = 'Hier is nog plek. Misschien bedenkt Leeuwtje hier later nog iets voor.';
          slots.appendChild(box);
          continue;
        }
        const c = KH.catalog[cat];
        const it = KH.gear(save, cat);
        box.dataset.hintTitle = c.label;
        box.dataset.hint = `${CAT_HINT[cat]} Klik om de catalogus te openen.`;
        box.dataset.hintItemName = it.name;
        box.dataset.hintItem = it.desc;
        box.innerHTML = `<canvas class="item-pic slot-pic" data-cat="${cat}" data-id="${it.id}"></canvas>
          <div class="slot-body"><span class="slot-cat">${c.label}</span><b>${it.name}</b>${statBars(cat, it)}</div>`;
        box.onclick = () => this.openCatalog(cat);
        slots.appendChild(box);
      }
      if (catalogState.open) this.renderCatalog();
    },

    // Rekensom rechtsboven: geld − prijs = wat overblijft
    showSum(cost) {
      const rest = currentSave.money - cost;
      $('sum-cost').textContent = `− ${fmt(cost)}`;
      $('sum-rest').textContent = `= ${fmt(rest)}`;
      $('sum-rest').classList.toggle('neg', rest < 0);
      $('sum-cost').parentElement.classList.add('active');
    },
    clearSum() {
      // De tekst blijft staan zodat hij rustig kan uitfaden
      $('sum-cost').parentElement.classList.remove('active');
    },

    // Compacte meters: naam links, vakjes rechts. Wijs een vakje aan voor de prijs,
    // klik om tot daar te kopen (meerdere stappen tegelijk).
    renderMeters(save) {
      $('meters').innerHTML = '';
      $('meters-bottom').innerHTML = '';
      for (const key of KH.meterOrder) {
        const m = KH.meters[key];
        const lvl = save.meters[key];
        const row = document.createElement('div');
        row.className = 'meter';
        row.dataset.hintTitle = m.label;
        row.dataset.hint = m.desc + ' Wijs een vakje aan voor de prijs en klik om tot daar te kopen.';
        row.innerHTML = `<span class="meter-name">${m.icon} ${m.label}</span><div class="segs"></div>`;
        const segsEl = row.querySelector('.segs');
        // zelfde balkje als de attributen: de gekochte stappen lopen van rood naar groen
        segsEl.style.setProperty('--fill', lvl);
        segsEl.style.setProperty('--steps', m.steps);
        const segs = [];
        for (let i = 0; i < m.steps; i++) {
          const seg = document.createElement('span');
          seg.className = 'seg' + (i < lvl ? ' on' : '');
          segs.push(seg);
          segsEl.appendChild(seg);
          if (i < lvl) continue;
          seg.classList.add('buyable');
          seg.addEventListener('mouseenter', () => {
            // Groen zolang je het nog kunt betalen, rood vanaf het eerste vakje dat te duur is
            for (let j = lvl; j <= i; j++) {
              const ok = meterCost(key, lvl, j + 1) <= save.money;
              segs[j].classList.add(ok ? 'preview' : 'too-much');
            }
            this.showSum(meterCost(key, lvl, i + 1));
          });
          seg.addEventListener('mouseleave', () => {
            for (const s of segs) s.classList.remove('preview', 'too-much');
            this.clearSum();
          });
          seg.addEventListener('click', () => {
            const cost = meterCost(key, lvl, i + 1);
            if (save.money >= cost) handlers.buyMeter(key, i + 1, cost);
          });
        }
        $(key === 'fuel' ? 'meters-bottom' : 'meters').appendChild(row);
      }
    },

    // ---------- hoofdmenu: kies een spel ----------
    renderSlots(onPick) {
      const box = $('save-slots');
      box.innerHTML = '';
      for (let n = 1; n <= KH.saveSlots; n++) {
        const exists = KH.slotExists(n);
        const card = document.createElement('div');
        card.className = 'save-slot' + (exists ? '' : ' empty');
        card.style.setProperty('--tilt', `${(n - 2) * 0.8}deg`);
        if (exists) {
          const sv = KH.loadSave(n);
          const when = sv.savedAt ? new Date(sv.savedAt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }) : '';
          const done = Object.keys(sv.milestones || {}).length;
          card.innerHTML = `<b>Spel ${n}</b>
            <span class="slot-day">dag ${sv.day}</span>
            <span>🪙 ${fmt(sv.money)}</span>
            <span>🏆 ${fmt(Math.floor(sv.records.distance))} m ver</span>
            <span>🏅 ${done} ${done === 1 ? "mijlpaal" : "mijlpalen"}</span>
            <small>${when ? 'opgeslagen ' + when : ''}</small>
            <button class="slot-delete" title="Dit spel wissen">wissen</button>`;
          card.querySelector('.slot-delete').onclick = (e) => {
            e.stopPropagation();
            if (!confirm(`Spel ${n} (dag ${sv.day}) helemaal wissen? Dit kan niet ongedaan worden.`)) return;
            KH.deleteSlot(n);
            this.renderSlots(onPick);
          };
        } else {
          card.innerHTML = `<b>Spel ${n}</b><span class="slot-new">+</span><span>Nieuw spel</span>`;
        }
        card.onclick = () => onPick(n);
        box.appendChild(card);
      }
    },

    // ---------- mijlpalen: klembord ----------
    get boardOpen() { return boardState.open; },
    openBoard() {
      boardState.open = true;
      $('hint-paper').classList.remove('show');
      this.renderBoard();
      const el = $('board');
      clearTimeout(this._boardTimer);
      el.classList.remove('hidden', 'thrown', 'closing');
      void el.offsetWidth;
      el.classList.add('thrown');
    },
    closeBoard() {
      boardState.open = false;
      const el = $('board');
      el.classList.remove('thrown');
      el.classList.add('closing');
      clearTimeout(this._boardTimer);
      this._boardTimer = setTimeout(() => {
        if (boardState.open) return;
        el.classList.remove('closing');
        el.classList.add('hidden');
      }, 380);
    },
    renderBoard() {
      const save = currentSave;
      const grid = $('board-grid');
      grid.innerHTML = '';
      let done = 0, total = 0;
      for (const m of KH.milestones) {
        const label = document.createElement('div');
        label.className = 'ms-label';
        label.innerHTML = `${msIcon(m.key)}<span>${m.label}</span>`;
        grid.appendChild(label);
        m.goals.forEach((goal, i) => {
          total++;
          const got = save.milestones[`${m.key}-${i}`];
          if (got) done++;
          const tile = document.createElement('div');
          tile.className = 'ms-tile' + (got ? ' done' : '');
          tile.style.setProperty('--tilt', `${((i * 7 + m.goals.length) % 5 - 2) * 0.6}deg`);
          tile.title = got
            ? `Gehaald op dag ${got}: ${goal} ${m.unit} ${m.verb}`
            : `Vlieg in één vlucht ${goal} ${m.unit} ${m.verb} voor 🪙 ${fmt(KH.milestoneReward(i))}`;
          tile.innerHTML = `${msIcon(m.key)}<b>${fmt(goal)} ${m.unit}</b><small>${got ? 'dag ' + got : '🪙 ' + fmt(KH.milestoneReward(i))}</small>${got ? '<i class="ms-check">✔</i>' : ''}`;
          grid.appendChild(tile);
        });
      }
      $('board-sub').textContent = `${done} van de ${total} gehaald`;
    },

    // ---------- medailles: vitrinekistje ----------
    get medalsOpen() { return popState.medals; },
    openMedals() {
      popState.medals = true;
      $('hint-paper').classList.remove('show');
      this.renderMedals();
      throwIn('medals');
    },
    closeMedals() { popState.medals = false; throwOut('medals', () => popState.medals); },
    renderMedals() {
      const save = currentSave;
      const grid = $('medal-grid');
      grid.innerHTML = '';
      let got = 0;
      for (const m of KH.medals) {
        const day = save.medals[m.id];
        if (day) got++;
        const tier = KH.medalTiers[m.tier];
        const el = document.createElement('div');
        el.className = `medal ${m.tier}` + (day ? ' got' : '');
        el.title = day ? `Behaald op dag ${day}` : 'Nog niet behaald';
        el.innerHTML = `<div class="medal-disc"><span class="medal-ribbon"></span><span class="medal-face">${day ? m.icon : '?'}</span></div>
          <b>${m.name}</b><small>${m.desc}</small><em>${tier.label} · 🌙 ${tier.points}</em>`;
        grid.appendChild(el);
      }
      $('medal-sub').textContent = `${got} van de ${KH.medals.length} · 🌙 ${fmt(save.moon || 0)} maanmunten`;
    },

    // ---------- Zwarte Markt ----------
    get marketOpen() { return popState.market; },
    openMarket() {
      popState.market = true;
      $('hint-paper').classList.remove('show');
      $('market-quote').textContent = MARKET_QUOTES[Math.floor(Math.random() * MARKET_QUOTES.length)];
      this.renderMarket();
      throwIn('market');
    },
    closeMarket() { popState.market = false; throwOut('market', () => popState.market); },
    renderMarket() {
      const save = currentSave;
      $('market-moon').textContent = fmt(save.moon || 0);
      const grid = $('market-grid');
      grid.innerHTML = '';
      KH.bonusShop.forEach((b, i) => {
        const lvl = KH.bonusLevel(save, b.id), max = b.cost.length;
        const cost = b.cost[lvl];
        const el = document.createElement('div');
        el.className = 'market-item' + (lvl >= max ? ' sold' : '');
        el.style.setProperty('--tilt', `${((i * 5) % 7 - 3) * 0.7}deg`);
        let pips = '';
        for (let k = 0; k < max; k++) pips += `<i class="${k < lvl ? 'on' : ''}"></i>`;
        el.innerHTML = `<span class="market-icon">${b.icon}</span><b>${b.name}</b><p>${b.desc}</p>
          <div class="market-pips" title="${b.per} per niveau">${pips}</div>`;
        const btn = document.createElement('button');
        btn.className = 'market-buy';
        if (lvl >= max) { btn.textContent = 'Uitverkocht'; btn.disabled = true; }
        else {
          btn.textContent = `🌙 ${cost}`;
          btn.disabled = (save.moon || 0) < cost;
          btn.title = btn.disabled ? 'Niet genoeg maanmunten' : `Kopen: ${b.per}`;
          btn.onclick = () => {
            if (!handlers.buyBonus(b.id)) return;
            $('market-quote').textContent = ['Hehehe. Goede keus.', 'Niks tegen niemand zeggen, hè?', 'Pak aan. En je hebt mij nooit gezien.'][lvl % 3];
          };
        }
        el.appendChild(btn);
        grid.appendChild(el);
      });
    },

    // ---------- catalogus: één soort, vier items per opengeslagen boek ----------
    openCatalog(cat) {
      catalogState.open = true;
      catalogState.cat = cat;
      const items = KH.catalog[cat].items;
      const idx = Math.max(0, items.findIndex((it) => it.id === currentSave.equipped[cat]));
      catalogState.page = Math.floor(idx / 4);
      // het boekje wordt op tafel gegooid (animatie opnieuw starten)
      $('hint-paper').classList.remove('show');
      const el = $('catalog');
      clearTimeout(this._closeTimer);
      el.classList.remove('hidden', 'thrown', 'closing');
      void el.offsetWidth;
      el.classList.add('thrown');
      this.renderCatalog();
    },
    closeCatalog() {
      catalogState.open = false;
      // het boekje wordt van tafel geschoven; daarna pas verbergen
      const el = $('catalog');
      el.classList.remove('thrown');
      el.classList.add('closing');
      clearTimeout(this._closeTimer);
      this._closeTimer = setTimeout(() => {
        if (catalogState.open) return; // intussen weer geopend
        el.classList.remove('closing');
        el.classList.add('hidden');
      }, 380);
    },
    get catalogOpen() { return catalogState.open; },
    turnPage(dir) {
      const pages = Math.ceil(KH.catalog[catalogState.cat].items.length / 4);
      if (pages < 2) return;
      const next = catalogState.page + dir;
      if (next < 0 || next >= pages) return; // niet rondlopen: eerste en laatste pagina blijven duidelijk
      catalogState.page = next;
      pageFlip(dir, () => this.renderCatalog());
    },

    renderCatalog() {
      const save = currentSave;
      const { cat, page } = catalogState;
      const c = KH.catalog[cat];
      const pages = Math.ceil(c.items.length / 4);
      $('cat-prev').style.visibility = page > 0 ? 'visible' : 'hidden';
      $('cat-next').style.visibility = page < pages - 1 ? 'visible' : 'hidden';
      const items = c.items.slice(page * 4, page * 4 + 4);
      [[$('cat-left'), items.slice(0, 2)], [$('cat-right'), items.slice(2, 4)]].forEach(([el, pair], side) => {
        el.innerHTML = '';
        // titel van de catalogus bovenaan elke bladzijde, met paginanummer
        const head = document.createElement('div');
        head.className = 'page-head';
        head.innerHTML = `<span>${side === 0 ? c.label : ''}</span><small>blz. ${page * 2 + side + 1}</small>`; // titel alleen links
        el.appendChild(head);
        for (const it of pair) el.appendChild(this.itemCard(cat, it));
      });
    },

    itemCard(cat, it) {
      const save = currentSave;
      const c = KH.catalog[cat];
      const card = document.createElement('div');
      card.className = 'item-card';
      const owned = save.owned[cat].includes(it.id);
      const equipped = save.equipped[cat] === it.id;
      if (equipped) card.classList.add('is-equipped');
      if (!owned && save.money < it.cost) card.classList.add('too-expensive');

      const canvas = document.createElement('canvas');
      canvas.className = 'item-pic';
      canvas.dataset.cat = cat;
      canvas.dataset.id = it.id;
      card.appendChild(canvas);

      const body = document.createElement('div');
      body.className = 'item-body';
      body.innerHTML = `<h3>${it.name}</h3>`;
      body.innerHTML += statBars(cat, it);
      const foot = document.createElement('div');
      foot.className = 'item-foot';
      const btn = document.createElement('button');
      if (equipped) {
        foot.innerHTML = '<span class="cat-status">✔ Uitgerust</span>';
      } else if (owned) {
        foot.innerHTML = '<span class="cat-status">In bezit</span>';
        btn.textContent = 'Uitrusten';
        btn.onclick = () => handlers.equip(cat, it.id);
        foot.appendChild(btn);
      } else {
        foot.innerHTML = `<span class="cat-price">🪙 ${fmt(it.cost)}</span>`;
        btn.textContent = save.money >= it.cost ? 'Kopen' : 'Te duur';
        btn.disabled = save.money < it.cost;
        btn.onclick = () => handlers.buyItem(cat, it.id);
        foot.appendChild(btn);
      }
      body.appendChild(foot);
      if (!owned && save.money < it.cost) {
        // schuin rood stempel over de hele kaart
        const stamp = document.createElement('span');
        stamp.className = 'too-much-stamp';
        stamp.textContent = 'Te duur';
        card.appendChild(stamp);
      }
      card.title = it.desc;
      card.appendChild(body);
      return card;
    },

    // Plaatjes in de catalogus laten bewegen (vleugels klapperen, vlam flakkert)
    animate(t) {
      if (!currentSave) return;
      const sel = catalogState.open ? '#catalog .item-pic' : '#shop:not(.hidden) .slot-pic';
      for (const cv of document.querySelectorAll(sel)) {
        KH.drawItemPreview(cv, cv.dataset.cat, KH.item(cv.dataset.cat, cv.dataset.id).look, t);
      }
    },

    // ---------- uitslag ----------
    // Uitslag: rij voor rij optellen (waarde + balkje, dan de munten), daarna pas het totaal.
    renderResults(res, save, newRecords, newMedals = []) {
      $('res-day').textContent = save.day;
      $('res-title').textContent = res.crashed ? 'Au! Leeuwtje botste…' : pickCheer(res.distance);
      const lines = $('res-lines');
      lines.innerHTML = '';
      $('res-ms-lines').innerHTML = '';
      const steps = [];
      const hasMs = res.lines.some((l) => l.milestone);
      $('res-milestones').style.display = hasMs ? '' : 'none';
      for (const l of res.lines) {
        const row = document.createElement('div');
        row.className = 'res-line' + (l.key ? ' bar-' + l.key : '');
        const hasValue = l.value !== undefined;
        // balkje: hoe dicht je bij je record zit
        // (snelheid staat in het record als m/s, de regel toont km/u)
        const recVal = l.key === 'speed' ? KH.kmh(save.records.speed || 0) : save.records[l.key] || 0;
        const rec = l.key === 'coins' ? Math.max(l.value, 10) : Math.max(1, recVal, l.value);
        row.innerHTML = hasValue
          ? `<span class="res-label">${l.label}</span><span class="res-bar"><i></i><b class="res-val">0</b></span><span class="res-coins">🪙 0</span>`
          : `<span class="res-label res-wide">${l.label}</span><span class="res-coins">🪙 0</span>`;
        (l.milestone ? $('res-ms-lines') : lines).appendChild(row);
        steps.push({ row, value: l.value || 0, unit: l.unit || '', fill: hasValue ? Math.min(1, l.value / rec) : 0, amount: l.amount, hasValue });
      }
      $('res-total').textContent = '🪙 0';
      $('res-total-row').classList.remove('shown');
      // nieuwe records op een eigen papiertje rechts; andere meldingen (schade) onder het totaal
      const recs = newRecords.filter((r) => r.startsWith('Nieuw record: ')).map((r) => r.replace('Nieuw record: ', ''));
      const notes = newRecords.filter((r) => !r.startsWith('Nieuw record: '));
      $('res-record-list').innerHTML = recs.map((r) => `<div class="record">🏆 ${r[0].toUpperCase() + r.slice(1)}</div>`).join('');
      $('res-records').classList.toggle('has', recs.length > 0);
      $('res-records').classList.remove('shown');
      $('res-notes').innerHTML = notes.map((r) => `<div class="record">${r}</div>`).join('');
      // nieuwe medailles op een eigen briefje onder de records
      $('res-medal-list').innerHTML = newMedals.map((m) =>
        `<div class="res-medal ${m.tier}"><span class="medal-face">${m.icon}</span><span><b>${m.name}</b><small>${m.desc}</small></span><em>+🌙 ${KH.medalTiers[m.tier].points}</em></div>`).join('');
      $('res-medals').classList.toggle('has', newMedals.length > 0);
      $('res-medals').classList.remove('shown');
      $('res-notes').classList.remove('shown');
      $('btn-continue').classList.remove('shown');
      this.playResults(steps, res.total);
    },
    playResults(steps, total) {
      cancelAnimationFrame(this._resRaf);
      const ROW = 650, GAP = 120;
      const t0 = performance.now() + 250;
      const end = t0 + steps.length * (ROW + GAP);
      const ease = (x) => 1 - Math.pow(1 - x, 3);
      const set = (st, k) => {
        if (st.hasValue) {
          st.row.querySelector('.res-val').textContent = `${fmt(Math.round(st.value * k))} ${st.unit}`.trim();
          st.row.querySelector('.res-bar i').style.width = `${st.fill * k * 100}%`;
        }
        st.row.querySelector('.res-coins').textContent = `🪙 ${fmt(Math.round(st.amount * k))}`;
      };
      const tick = (now) => {
        steps.forEach((st, i) => {
          const start = t0 + i * (ROW + GAP);
          if (now < start) return;
          st.row.classList.add('shown');
          set(st, ease(Math.min(1, (now - start) / ROW)));
        });
        if (now >= end) {
          this.finishResults(total);
          return;
        }
        this._resRaf = requestAnimationFrame(tick);
      };
      this._resSteps = steps;
      this._resDone = false;
      this._resRaf = requestAnimationFrame(tick);
      // vangnet als het tabblad op de achtergrond staat
      clearTimeout(this._resTimer);
      this._resTimer = setTimeout(() => this.finishResults(total), end - performance.now() + 400);
      this._resTotal = total;
    },
    // Alles meteen laten zien (ook als je tussendoor op een toets drukt)
    finishResults(total = this._resTotal) {
      if (this._resDone) return;
      this._resDone = true;
      cancelAnimationFrame(this._resRaf);
      clearTimeout(this._resTimer);
      for (const st of this._resSteps || []) {
        st.row.classList.add('shown');
        if (st.hasValue) {
          st.row.querySelector('.res-val').textContent = `${fmt(st.value)} ${st.unit}`.trim();
          st.row.querySelector('.res-bar i').style.width = `${st.fill * 100}%`;
        }
        st.row.querySelector('.res-coins').textContent = `🪙 ${fmt(st.amount)}`;
      }
      const row = $('res-total-row');
      row.classList.add('shown');
      // het totaal telt nog even snel op: de verrassing
      const el = $('res-total');
      const t0 = performance.now();
      const run = (now) => {
        const k = Math.min(1, (now - t0) / 700);
        el.textContent = `🪙 ${fmt(Math.round(total * (1 - Math.pow(1 - k, 3))))}`;
        if (k < 1) this._resRaf = requestAnimationFrame(run);
        else row.animate([{ transform: 'scale(1.12) rotate(-1deg)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
      };
      this._resRaf = requestAnimationFrame(run);
      setTimeout(() => { el.textContent = `🪙 ${fmt(total)}`; }, 900);
      $('res-records').classList.add('shown');
      $('res-medals').classList.add('shown');
      $('res-notes').classList.add('shown');
      $('btn-continue').classList.add('shown');
    },
    get resultsDone() { return this._resDone !== false; },
  };

  $('cat-close').onclick = () => KH.ui.closeCatalog();
  $('btn-milestones').onclick = () => KH.ui.openBoard();
  $('board-close').onclick = () => KH.ui.closeBoard();
  $('btn-medals').onclick = () => KH.ui.openMedals();
  $('medals-close').onclick = () => KH.ui.closeMedals();
  $('medals').addEventListener('click', (e) => { if (e.target.id === 'medals') KH.ui.closeMedals(); });
  $('btn-market').onclick = () => KH.ui.openMarket();
  $('market-close').onclick = () => KH.ui.closeMarket();
  $('market').addEventListener('click', (e) => { if (e.target.id === 'market') KH.ui.closeMarket(); });
  $('board').addEventListener('click', (e) => { if (e.target.id === 'board') KH.ui.closeBoard(); });
  setupHints();
  $('cat-prev').onclick = () => KH.ui.turnPage(-1);
  $('cat-next').onclick = () => KH.ui.turnPage(1);
  $('catalog').addEventListener('click', (e) => { if (e.target.id === 'catalog') KH.ui.closeCatalog(); });

  function pickCheer(d) {
    if (d < 30) return 'Een klein sprongetje!';
    if (d < 150) return 'Leeuwtje vloog!';
    if (d < 500) return 'Wat een vlucht!';
    if (d < 1500) return 'Leeuwtje is een echte vlieger!';
    return 'De hele savanne kijkt omhoog!';
  }
})();
