// Schermen in HTML: titel, winkel (meters + uitrusting), catalogus en uitslag.
(function () {
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Math.round(n).toLocaleString('nl-NL');
  const fmtVal = (v, unit) => (Number.isInteger(v) ? v : v.toFixed(1).replace('.', ',')) + ' ' + unit;

  const catalogState = { open: false, cat: 'sled', page: 0 };
  let handlers = {}; // { buyMeter, buyItem, equip } uit main.js
  let currentSave = null;

  // Prijs om een meter van stap 'from' naar stap 'to' te brengen.
  const meterCost = (key, from, to) => {
    let c = 0;
    for (let i = from; i < to; i++) c += KH.meters[key].cost(i);
    return c;
  };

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

      this.renderMeters(save);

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

      // Obstakels met hun schade
      $('milestones').innerHTML = 'Obstakels: ' + KH.obstacles.map((o) => {
        const hp = o.hp - (save.damage[o.id] || 0);
        const n = save.timesBroken[o.id] || 0;
        return `<span class="ob-chip">${o.name}: <b>${fmt(hp)}</b> / ${fmt(o.hp)}${n ? ` · ${n}× gesloopt` : ''}</span>`;
      }).join(' ');
      if (catalogState.open) this.renderCatalog();
    },

    // Meters: wijs een vakje aan om te zien wat het kost, klik om tot daar te kopen.
    renderMeters(save) {
      const meters = $('meters');
      meters.innerHTML = '';
      const info = $('meter-info');
      const defaultInfo = 'Wijs een vakje aan om te zien wat het kost. Klik om tot daar te kopen.';
      info.textContent = defaultInfo;
      info.className = 'meter-info';

      for (const key of KH.meterOrder) {
        const m = KH.meters[key];
        const lvl = save.meters[key];
        const row = document.createElement('div');
        row.className = 'meter';
        row.innerHTML = `
          <div class="meter-head"><span class="icon">${m.icon}</span><span class="label">${m.label}</span>
            <span class="meter-val">${fmtVal(m.value(lvl), m.unit)}</span></div>
          <div class="segs"></div>`;
        const segsEl = row.querySelector('.segs');
        const segs = [];
        for (let i = 0; i < m.steps; i++) {
          const seg = document.createElement('span');
          seg.className = 'seg' + (i < lvl ? ' on' : '');
          segs.push(seg);
          segsEl.appendChild(seg);
          if (i < lvl) continue;
          // Aanwijzen: vakjes lvl..i oplichten + prijs tonen
          seg.addEventListener('mouseenter', () => {
            const cost = meterCost(key, lvl, i + 1);
            const ok = save.money >= cost;
            for (let j = lvl; j <= i; j++) segs[j].classList.add(ok ? 'preview' : 'too-much');
            row.querySelector('.meter-val').innerHTML = `${fmtVal(m.value(lvl), m.unit)} → <b>${fmtVal(m.value(i + 1), m.unit)}</b>`;
            info.className = 'meter-info ' + (ok ? 'ok' : 'bad');
            info.innerHTML = `<b>${m.label}</b> — ${m.desc}<br>
              <span class="sum">🪙 ${fmt(save.money)} − ${fmt(cost)} = <b>${fmt(save.money - cost)}</b></span>
              ${ok ? `<span class="hint">klik om ${i + 1 - lvl} stap${i - lvl ? 'pen' : ''} te kopen</span>` : '<span class="hint">te weinig munten</span>'}`;
          });
          seg.addEventListener('mouseleave', () => {
            for (const s of segs) s.classList.remove('preview', 'too-much');
            row.querySelector('.meter-val').textContent = fmtVal(m.value(lvl), m.unit);
            info.className = 'meter-info';
            info.textContent = defaultInfo;
          });
          seg.addEventListener('click', () => {
            const cost = meterCost(key, lvl, i + 1);
            if (save.money >= cost) handlers.buyMeter(key, i + 1, cost);
          });
          seg.classList.add('buyable');
        }
        if (lvl >= m.steps) row.querySelector('.meter-val').textContent = fmtVal(m.value(lvl), m.unit) + ' (vol!)';
        meters.appendChild(row);
      }
    },

    // ---------- catalogus: twee items per opengeslagen pagina ----------
    openCatalog(cat, itemId) {
      catalogState.open = true;
      catalogState.cat = cat;
      const items = KH.catalog[cat].items;
      const idx = itemId ? Math.max(0, items.findIndex((it) => it.id === itemId)) : 0;
      catalogState.page = Math.floor(idx / 2);
      $('catalog').classList.remove('hidden');
      this.renderCatalog();
    },
    closeCatalog() {
      catalogState.open = false;
      $('catalog').classList.add('hidden');
    },
    get catalogOpen() { return catalogState.open; },
    turnPage(dir) {
      const pages = Math.ceil(KH.catalog[catalogState.cat].items.length / 2);
      catalogState.page = (catalogState.page + dir + pages) % pages;
      this.renderCatalog();
    },

    renderCatalog() {
      const save = currentSave;
      const { cat, page } = catalogState;
      const c = KH.catalog[cat];
      const pages = Math.ceil(c.items.length / 2);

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
      $('cat-page').textContent = `bladzijde ${page + 1} / ${pages}`;

      this.renderItemPage($('cat-left'), cat, c.items[page * 2]);
      this.renderItemPage($('cat-right'), cat, c.items[page * 2 + 1]);
    },

    renderItemPage(el, cat, it) {
      el.innerHTML = '';
      if (!it) { el.classList.add('empty'); return; }
      el.classList.remove('empty');
      const save = currentSave;
      const c = KH.catalog[cat];

      const canvas = document.createElement('canvas');
      canvas.className = 'item-pic';
      canvas.dataset.cat = cat;
      canvas.dataset.id = it.id;
      el.appendChild(canvas);

      const name = document.createElement('h2');
      name.textContent = it.name;
      el.appendChild(name);
      const desc = document.createElement('p');
      desc.className = 'cat-desc';
      desc.textContent = it.desc;
      el.appendChild(desc);

      // Eigenschappen als balkjes, vergeleken met de rest van deze categorie
      for (const st of c.stats) {
        const vals = c.items.map((x) => x[st.key]);
        const min = Math.min(...vals), max = Math.max(...vals);
        let score = max === min ? 1 : (it[st.key] - min) / (max - min);
        if (st.better === 'low') score = 1 - score;
        if (cat === 'rocket' && it.thrust === 0) score = 0;
        const row = document.createElement('div');
        row.className = 'stat';
        row.innerHTML = `<span>${st.label}</span><div class="stat-bar"><div style="width:${Math.max(4, score * 100)}%"></div></div>`;
        el.appendChild(row);
      }

      const owned = save.owned[cat].includes(it.id);
      const equipped = save.equipped[cat] === it.id;
      const foot = document.createElement('div');
      foot.className = 'item-foot';
      const status = document.createElement('div');
      status.className = 'cat-status';
      const btn = document.createElement('button');
      if (equipped) {
        status.textContent = '✔ Leeuwtje draagt dit nu';
        btn.textContent = 'Uitgerust';
        btn.disabled = true;
        btn.classList.add('equipped');
      } else if (owned) {
        status.textContent = 'Je hebt dit al';
        btn.textContent = 'Uitrusten';
        btn.onclick = () => handlers.equip(cat, it.id);
      } else {
        status.textContent = it.cost ? `🪙 ${fmt(it.cost)}` : 'Gratis';
        btn.textContent = save.money >= it.cost ? 'Kopen' : 'Te weinig munten';
        btn.disabled = save.money < it.cost;
        btn.onclick = () => handlers.buyItem(cat, it.id);
      }
      foot.appendChild(status);
      foot.appendChild(btn);
      el.appendChild(foot);
    },

    // Plaatjes laten bewegen (vleugels klapperen, vlam flakkert)
    animate(t) {
      if (!currentSave) return;
      if (!$('shop').classList.contains('hidden')) {
        KH.drawLionPreview($('lion-preview'), KH.looks(currentSave), t, false);
      }
      if (catalogState.open) {
        for (const cv of document.querySelectorAll('#catalog .item-pic')) {
          KH.drawItemPreview(cv, cv.dataset.cat, KH.item(cv.dataset.cat, cv.dataset.id).look, t);
        }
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
