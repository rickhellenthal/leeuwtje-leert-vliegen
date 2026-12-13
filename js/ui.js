// Schermen in HTML: titel, winkel en uitslag.
(function () {
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => n.toLocaleString('nl-NL');

  KH.ui = {
    show(name) {
      for (const id of ['title', 'shop', 'results']) $(id).classList.toggle('hidden', id !== name);
    },
    hideAll() { this.show(null); },

    renderShop(save, onBuy) {
      $('shop-money').textContent = fmt(save.money);
      $('shop-day').textContent = save.day;
      $('rec-distance').textContent = fmt(Math.floor(save.records.distance)) + ' m';
      $('rec-height').textContent = fmt(Math.floor(save.records.height)) + ' m';
      $('rec-speed').textContent = fmt(Math.floor(save.records.speed * 3.6)) + ' km/u';

      const list = $('upgrades');
      list.innerHTML = '';
      for (const key of KH.upgradeOrder) {
        const up = KH.upgrades[key];
        const lvl = save.levels[key];
        const cur = up.levels[lvl];
        const next = up.levels[lvl + 1];
        const card = document.createElement('div');
        card.className = 'card';
        const pips = up.levels.map((_, i) => `<span class="pip ${i <= lvl ? 'on' : ''}"></span>`).join('');
        card.innerHTML = `
          <div class="card-head"><span class="icon">${up.icon}</span><span class="label">${up.label}</span></div>
          <div class="pips">${pips}</div>
          <div class="current">Nu: <b>${cur.name}</b></div>
          <div class="desc">${up.desc}</div>
        `;
        const btn = document.createElement('button');
        if (next) {
          btn.innerHTML = `${next.name}<br><span class="price">🪙 ${fmt(next.cost)}</span>`;
          btn.disabled = save.money < next.cost;
          btn.onclick = () => onBuy(key);
        } else {
          btn.textContent = 'Maximaal!';
          btn.disabled = true;
          btn.classList.add('maxed');
        }
        card.appendChild(btn);
        list.appendChild(card);
      }

      const status = KH.obstacles.map((o) => `${save.broken[o.id] ? '✅' : '⬜'} ${o.name}`).join('  ·  ');
      $('milestones').textContent = status;
    },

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

  function pickCheer(d) {
    if (d < 30) return 'Een klein sprongetje!';
    if (d < 150) return 'Kibo vloog!';
    if (d < 500) return 'Wat een vlucht!';
    if (d < 1500) return 'Kibo is een echte vlieger!';
    return 'De hele savanne kijkt omhoog!';
  }
})();
