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
    const c = KH.catalog[cat];
    let html = '';
    for (const st of c.stats) {
      const vals = c.items.map((x) => x[st.key]);
      const min = Math.min(...vals), max = Math.max(...vals);
      let score = max === min ? 1 : (it[st.key] - min) / (max - min);
      if (st.better === 'low') score = 1 - score;
      const filled = cat === 'rocket' && it.thrust === 0 ? 0 : 1 + Math.round(score * 9);
      let cells = '';
      for (let b = 0; b < 10; b++) cells += `<i class="${b < filled ? 'on' : ''}"></i>`;
      html += `<div class="stat"><span>${st.label}</span><div class="stat-bar" style="--fill:${filled}">${cells}</div></div>`;
    }
    return html;
  }

  KH.ui = {
    show(name) {
      for (const id of ['title', 'shop', 'results']) $(id).classList.toggle('hidden', id !== name);
      if (name !== 'shop') this.closeCatalog();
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
      $('rec-speed').textContent = fmt(save.records.speed * 3.6) + ' km/u';
      this.clearSum();
      this.renderMeters(save);

      // Uitrusting: 2×2 vakken met plaatje, naam en stats; klik om de catalogus te openen.
      // Het vierde vak is (nog) leeg.
      const slots = $('slots');
      slots.innerHTML = '';
      for (const cat of [...KH.catalogOrder, null]) {
        const box = document.createElement('div');
        box.className = 'slot';
        if (!cat) { box.classList.add('empty'); slots.appendChild(box); continue; }
        const c = KH.catalog[cat];
        const it = KH.gear(save, cat);
        box.title = `${c.label}: klik om de catalogus te openen`;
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
        row.title = m.desc;
        row.innerHTML = `<span class="meter-name">${m.icon} ${m.label}</span><div class="segs"></div>`;
        const segsEl = row.querySelector('.segs');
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

    // ---------- catalogus: één soort, vier items per opengeslagen boek ----------
    openCatalog(cat) {
      catalogState.open = true;
      catalogState.cat = cat;
      const items = KH.catalog[cat].items;
      const idx = Math.max(0, items.findIndex((it) => it.id === currentSave.equipped[cat]));
      catalogState.page = Math.floor(idx / 4);
      $('catalog').classList.remove('hidden');
      this.renderCatalog();
    },
    closeCatalog() {
      catalogState.open = false;
      $('catalog').classList.add('hidden');
    },
    get catalogOpen() { return catalogState.open; },
    turnPage(dir) {
      const pages = Math.ceil(KH.catalog[catalogState.cat].items.length / 4);
      catalogState.page = (catalogState.page + dir + pages) % pages;
      this.renderCatalog();
    },

    renderCatalog() {
      const save = currentSave;
      const { cat, page } = catalogState;
      const c = KH.catalog[cat];
      const pages = Math.ceil(c.items.length / 4);
      $('cat-title').textContent = c.label;
      $('cat-money').textContent = fmt(save.money);
      $('cat-prev').style.visibility = pages > 1 ? 'visible' : 'hidden';
      $('cat-next').style.visibility = pages > 1 ? 'visible' : 'hidden';
      const items = c.items.slice(page * 4, page * 4 + 4);
      for (const [el, pair] of [[$('cat-left'), items.slice(0, 2)], [$('cat-right'), items.slice(2, 4)]]) {
        el.innerHTML = '';
        for (const it of pair) el.appendChild(this.itemCard(cat, it));
      }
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
    renderResults(res, save, newRecords) {
      $('res-day').textContent = save.day;
      $('res-title').textContent = res.crashed ? 'Au! Leeuwtje botste…' : pickCheer(res.distance);
      const lines = $('res-lines');
      lines.innerHTML = '';
      for (const l of res.lines) {
        const row = document.createElement('div');
        row.className = 'res-line';
        row.innerHTML = `<span>${l.label}</span><span>+🪙 ${fmt(l.amount)}</span>`;
        lines.appendChild(row);
      }
      $('res-total').textContent = '🪙 ' + fmt(res.total);
      $('res-records').innerHTML = newRecords.map((r) => `<div class="record">🏆 ${r}</div>`).join('');
    },
  };

  $('cat-close').onclick = () => KH.ui.closeCatalog();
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
