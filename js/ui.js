// Schermen in HTML: titel, winkel (meters + uitrusting), catalogus en uitslag.
(function () {
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Math.round(n).toLocaleString('nl-NL');
  const fmtVal = (v, unit) => (Number.isInteger(v) ? v : v.toFixed(1).replace('.', ',')) + ' ' + unit;

  const catalogState = { open: false, cat: 'sled', index: 0 };
  let handlers = {}; // { buyMeter, buyItem, equip } uit main.js
  let currentSave = null;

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

      // Meters
      const meters = $('meters');
      meters.innerHTML = '';
      for (const key of KH.meterOrder) {
        const m = KH.meters[key];
        const lvl = save.meters[key];
        const row = document.createElement('div');
        row.className = 'meter';
        const segs = Array.from({ length: m.steps }, (_, i) => `<span class="seg ${i < lvl ? 'on' : ''}"></span>`).join('');
        const now = fmtVal(m.value(lvl), m.unit);
        const next = lvl < m.steps ? ` → <b>${fmtVal(m.value(lvl + 1), m.unit)}</b>` : '';
        row.innerHTML = `
          <div class="meter-head"><span class="icon">${m.icon}</span><span class="label">${m.label}</span>
            <span class="meter-val">${now}${next}</span></div>
          <div class="meter-row"><div class="segs">${segs}</div></div>
          <div class="meter-desc">${m.desc}</div>`;
        const btn = document.createElement('button');
        btn.className = 'plus';
        if (lvl < m.steps) {
          const cost = m.cost(lvl);
          btn.innerHTML = `+ <span class="price">🪙 ${fmt(cost)}</span>`;
          btn.disabled = save.money < cost;
          btn.onclick = () => handlers.buyMeter(key);
        } else {
          btn.textContent = 'Vol!';
          btn.disabled = true;
          btn.classList.add('maxed');
        }
        row.querySelector('.meter-row').appendChild(btn);
        meters.appendChild(row);
      }

      // Uitrusting
      const slots = $('slots');
      slots.innerHTML = '';
      for (const cat of KH.catalogOrder) {
        const c = KH.catalog[cat];
        const it = KH.gear(save, cat);
        const owned = save.owned[cat].length;
        const row = document.createElement('button');
        row.className = 'slot';
        row.innerHTML = `<span class="icon">${c.icon}</span>
          <span class="slot-text"><span class="slot-cat">${c.label} <small>(${owned}/${c.items.length})</small></span><b>${it.name}</b></span>
          <span class="slot-go">wissel ▶</span>`;
        row.onclick = () => this.openCatalog(cat, save.equipped[cat]);
        slots.appendChild(row);
      }
      $('btn-catalog').onclick = () => this.openCatalog(catalogState.cat);

      $('milestones').textContent = KH.obstacles.map((o) => `${save.broken[o.id] ? '✅' : '⬜'} ${o.name}`).join('  ·  ');
      if (catalogState.open) this.renderCatalog();
    },

    // ---------- catalogus ----------
    openCatalog(cat, itemId) {
      catalogState.open = true;
      catalogState.cat = cat;
      const items = KH.catalog[cat].items;
      const idx = itemId ? items.findIndex((it) => it.id === itemId) : 0;
      catalogState.index = Math.max(0, idx);
      $('catalog').classList.remove('hidden');
      this.renderCatalog();
    },
    closeCatalog() {
      catalogState.open = false;
      $('catalog').classList.add('hidden');
    },
    get catalogOpen() { return catalogState.open; },
    turnPage(dir) {
      const n = KH.catalog[catalogState.cat].items.length;
      catalogState.index = (catalogState.index + dir + n) % n;
      this.renderCatalog();
    },

    renderCatalog() {
      const save = currentSave;
      const { cat, index } = catalogState;
      const c = KH.catalog[cat];
      const it = c.items[index];

      const tabs = $('cat-tabs');
      tabs.innerHTML = '';
      for (const key of KH.catalogOrder) {
        const b = document.createElement('button');
        b.className = 'tab' + (key === cat ? ' active' : '');
        b.textContent = `${KH.catalog[key].icon} ${KH.catalog[key].label}`;
        b.onclick = () => this.openCatalog(key, save.equipped[key]);
        tabs.appendChild(b);
      }

      $('cat-money').textContent = fmt(save.money);
      $('cat-page').textContent = `${index + 1} / ${c.items.length}`;
      $('cat-name').textContent = it.name;
      $('cat-desc').textContent = it.desc;

      // Eigenschappen als balkjes, vergeleken met de rest van deze categorie
      const stats = $('cat-stats');
      stats.innerHTML = '';
      for (const st of c.stats) {
        const vals = c.items.map((x) => x[st.key]);
        const min = Math.min(...vals), max = Math.max(...vals);
        let score = max === min ? 1 : (it[st.key] - min) / (max - min);
        if (st.better === 'low') score = 1 - score;
        if (cat === 'rocket' && it.thrust === 0) score = 0;
        const row = document.createElement('div');
        row.className = 'stat';
        row.innerHTML = `<span>${st.label}</span><div class="stat-bar"><div style="width:${Math.max(4, score * 100)}%"></div></div>`;
        stats.appendChild(row);
      }

      const owned = save.owned[cat].includes(it.id);
      const equipped = save.equipped[cat] === it.id;
      const btn = $('cat-action');
      btn.classList.remove('equipped');
      if (equipped) {
        $('cat-status').textContent = '✔ Kibo draagt dit nu';
        btn.textContent = 'Uitgerust';
        btn.disabled = true;
        btn.classList.add('equipped');
      } else if (owned) {
        $('cat-status').textContent = 'Je hebt dit al';
        btn.textContent = 'Uitrusten';
        btn.disabled = false;
        btn.onclick = () => handlers.equip(cat, it.id);
      } else {
        $('cat-status').textContent = `Prijs: 🪙 ${fmt(it.cost)}`;
        btn.textContent = save.money >= it.cost ? 'Kopen & uitrusten' : 'Te weinig munten';
        btn.disabled = save.money < it.cost;
        btn.onclick = () => handlers.buyItem(cat, it.id);
      }
    },

    // Previews laten bewegen (vleugels klapperen, vlam flakkert)
    animate(t) {
      if (!currentSave) return;
      if (!$('shop').classList.contains('hidden')) {
        KH.drawKiboPreview($('kibo-preview'), KH.looks(currentSave), t, false);
      }
      if (catalogState.open) {
        const it = KH.catalog[catalogState.cat].items[catalogState.index];
        const looks = { ...KH.looks(currentSave), [catalogState.cat]: it.look };
        KH.drawKiboPreview($('cat-preview'), looks, t, catalogState.cat === 'rocket');
      }
    },

    // ---------- uitslag ----------
    renderResults(res, save, newRecords) {
      $('res-day').textContent = save.day;
      $('res-title').textContent = res.crashed ? 'Au! Kibo botste…' : pickCheer(res.distance);
      const lines = $('res-lines');
      lines.innerHTML = '';
      for (const l of res.lines) {
        const row = document.createElement('div');
        row.className = 'res-line';
        row.innerHTML = `<span>${l.label}</span><span>+🪙 ${fmt(l.amount)}</span>`;
        lines.appendChild(row);
      }
      $('res-total').textContent = '🪙 ' + fmt(res.total);
      $('res-records').innerHTML = newRecords.map((r) => `<div class="record">🏆 Nieuw record: ${r}</div>`).join('');
    },
  };

  $('cat-close').onclick = () => KH.ui.closeCatalog();
  $('cat-prev').onclick = () => KH.ui.turnPage(-1);
  $('cat-next').onclick = () => KH.ui.turnPage(1);
  $('catalog').addEventListener('click', (e) => { if (e.target.id === 'catalog') KH.ui.closeCatalog(); });

  function pickCheer(d) {
    if (d < 30) return 'Een klein sprongetje!';
    if (d < 150) return 'Kibo vloog!';
    if (d < 500) return 'Wat een vlucht!';
    if (d < 1500) return 'Kibo is een echte vlieger!';
    return 'De hele savanne kijkt omhoog!';
  }
})();
