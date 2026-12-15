// Kledingkast: de Wolkenboetiek van Madame Pauw. Outfits en sporen kopen met sterren (die vang je hoog in de lucht,
// zie generateStars in flight.js). Alles is alleen om te zien. De spullen staan in KH.wardrobe (config.js),
// getekend worden ze in lion-sketch2.js (hoedjes, sjaals, capes, pakjes) en draw.js (sporen).
// In de save: stars (aantal) en wardrobe = { owned: [ids], hat, neck, suit, trail } (wat 0 sterren kost heb je altijd).
//
// Werkt met muis en vinger hetzelfde: aantikken = passen (Leeuwtje laat het zien in de spiegel), dan Koop of Aantrekken.
(function () {
  const $ = (id) => document.getElementById(id);
  const sfx = (name) => KH.sfx && KH.sfx.play(name);
  const fmt = (n) => Math.round(n).toLocaleString(KH.locale);

  function fit(canvas) {
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }
  // Leeuwtje in een vak: box = [links, boven, rechts, onder] in ontwerp-eenheden
  function drawLionIn(ctx, w, h, box, o) {
    const [l, t, r, b] = box;
    const k = Math.min(w / (r - l), h / (b - t));
    ctx.save();
    ctx.translate(w / 2 - ((l + r) / 2) * k, h / 2 - ((t + b) / 2) * k);
    ctx.scale(k, k);
    KH.drawLionFigure(ctx, o);
    ctx.restore();
  }
  // een spoor als golvende streep (x0..x1 op hoogte y), met de tijd mee bewegend
  // een spoor als golvende streep (x0..x1 op hoogte y), met de tijd mee bewegend (getekend zoals in de vlucht: KH.trailPaint)
  function drawTrailLine(ctx, tr, x0, x1, y, amp, t, width) {
    const n = 40, shift = Math.floor(t * 12); // het patroon schuift mee naar achteren, zoals in de lucht
    let prev = null;
    ctx.save();
    ctx.shadowColor = 'rgba(30,60,110,0.45)'; ctx.shadowBlur = Math.max(2, width * 0.8); // witte sporen (stoom, ijs) blijven zo te zien op de lichte lucht
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = x0 + (x1 - x0) * u, yy = y + Math.sin(u * Math.PI * 2.2 - t * 4) * amp * (0.3 + u * 0.7);
      if (prev) KH.trailPaint(ctx, tr, prev[0], prev[1], x, yy, shift - i, 0.15 + 0.85 * (1 - u), width, u, t - u * 0.6);
      prev = [x, yy];
    }
    ctx.restore();
  }

  const BOX_FULL = [-62, -86, 48, 14], BOX_HEAD = [-2, -92, 52, -12];

  // Wat Madame Pauw zegt
  const SAY = {
    hello: ['Bonjour, chéri! Welkom in de Wolkenboetiek.', 'Ah, mijn favoriete vlieger! Kom binnen, kom binnen.', 'Welkom! Alles hier is gemaakt van wolken en sterrenstof.'],
    howto: ['Hier betaal je met sterren, schat. Die vang je hoog in de lucht, tussen 300 en 2500 meter.'],
    try: ['Oh là là! Dat staat je geweldig.', 'Magnifique! Kijk eens in de spiegel.', 'Heel chic, heel chic.', 'Prachtig! Zo vliegt een ster.', 'Ooh, dat is helemaal jouw kleur.'],
    poor: ['Nog {n} sterren, chéri. Vlieg hoger en vang er meer!', 'Bijna! Nog {n} sterren en het is van jou.'],
    buy: ['Merci! Draag het met trots.', 'Een uitstekende keus. Je wordt de mooiste vlieger van de savanne!', 'Verkocht! Laat de wolken maar jaloers zijn.'],
    wear: ['Mooi zo. Klaar om te schitteren!', 'Perfect. Ik zou zelf zo de lucht in gaan.'],
    on: ['Dat heb je al aan, schat. Het staat je prachtig.'],
  };
  const pick = (list, vars) => KH.t(list[Math.floor(Math.random() * list.length)], vars);

  KH.wardrobeUI = {
    isOpen: false,
    _tab: 'hats',

    open(save, persist) {
      this._save = save;
      this._persist = persist;
      save.wardrobe = save.wardrobe || {};
      save.wardrobe.owned = save.wardrobe.owned || [];
      this.isOpen = true;
      this._sel = null; // wat je nu past (een item uit de huidige soort), null = wat je aan hebt
      this.render();
      this.say(pick(SAY.hello) + ' ' + ((save.stars || 0) < 10 ? KH.t(SAY.howto[0]) : ''));
      const el = $('wardrobe');
      sfx('papierIn');
      clearTimeout(el._t);
      el.classList.remove('hidden', 'thrown', 'closing');
      void el.offsetWidth;
      el.classList.add('thrown');
      cancelAnimationFrame(this._raf);
      const loop = (now) => { if (!this.isOpen) return; this.drawMirror(now / 1000); this._raf = requestAnimationFrame(loop); };
      this._raf = requestAnimationFrame(loop);
    },
    close() {
      if (!this.isOpen) return;
      this.isOpen = false;
      cancelAnimationFrame(this._raf);
      clearTimeout(this._sayT);
      const el = $('wardrobe');
      sfx('papierUit');
      el.classList.remove('thrown');
      el.classList.add('closing');
      clearTimeout(el._t);
      el._t = setTimeout(() => {
        if (this.isOpen) return;
        el.classList.remove('closing');
        el.classList.add('hidden');
      }, 380);
    },

    say(text) {
      const b = $('bq-bubble');
      b.textContent = text;
      b.classList.remove('quiet');
      clearTimeout(this._sayT);
      this._sayT = setTimeout(() => b.classList.add('quiet'), 7000); // eerst wegfaden, de tekst blijft erin staan
    },
    happy() {
      const p = document.querySelector('.bq-peacock');
      p.classList.remove('happy'); void p.getBoundingClientRect(); p.classList.add('happy');
    },

    section() { return KH.wardrobe.sections.find((s) => s.key === this._tab); },
    worn(key) { return KH.wardrobeItem(this._save, key); },
    // wat de spiegel laat zien: je eigen spullen, met wat je nu past erin
    trying() {
      const o = { hat: this.worn('hats'), neck: this.worn('necks'), suit: this.worn('suits'), trail: this.worn('trails') };
      if (this._sel) o[{ hats: 'hat', necks: 'neck', suits: 'suit', trails: 'trail' }[this._tab]] = this._sel;
      return o;
    },

    render() {
      const save = this._save;
      $('ward-stars').textContent = fmt(save.stars || 0);
      const tabs = $('ward-tabs');
      tabs.innerHTML = '';
      for (const sec of KH.wardrobe.sections) {
        const b = document.createElement('button');
        b.className = 'bq-tab' + (sec.key === this._tab ? ' on' : '');
        b.textContent = `${sec.icon} ${sec.name}`;
        b.onclick = () => { if (sec.key === this._tab) return; this._tab = sec.key; this._sel = null; sfx('blad'); this.render(); };
        tabs.appendChild(b);
      }
      const grid = $('ward-grid');
      grid.innerHTML = '';
      const key = this._tab;
      const sel = this._sel || this.worn(key);
      // nog niet vrijgespeeld (KH.wardrobeUnlocked): hangt nog niet in het rek
      for (const it of KH.wardrobe[key].filter((x) => KH.wardrobeUnlocked(save, x))) {
        const owned = KH.wardrobeOwns(save, it);
        const worn = this.worn(key) === it;
        const btn = document.createElement('button');
        btn.className = 'bq-item' + (it === sel ? ' sel' : '') + (worn ? ' worn' : '');
        btn.setAttribute('aria-label', it.name);
        const box = document.createElement('div');
        box.className = 'bq-tagbox';
        const cv = document.createElement('canvas');
        const name = document.createElement('span');
        name.className = 'bq-name' + (it.name.length > 11 ? ' long' : '');
        name.textContent = it.name;
        const price = document.createElement('span');
        price.className = 'bq-price' + (owned ? ' mine' : (save.stars || 0) < it.cost ? ' poor' : '');
        price.textContent = worn ? KH.t('aan') : owned ? KH.t('van jou') : `⭐ ${fmt(it.cost)}`;
        box.append(cv, name, price);
        btn.appendChild(box);
        btn.onclick = () => this.tryOn(it, btn);
        grid.appendChild(btn);
        requestAnimationFrame(() => {
          this.drawItem(cv, key, it);
          // te lange naam (smal kaartje): lettertje kleiner tot het woord past, liever dan midden in een woord afbreken
          let px = parseFloat(getComputedStyle(name).fontSize);
          while (px > 8 && name.scrollWidth > name.clientWidth + 0.5) name.style.fontSize = `${(px -= 0.5)}px`;
        });
      }
      this.renderCard();
    },

    drawItem(cv, key, it) {
      const { ctx, w, h } = fit(cv);
      if (key === 'trails') {
        const sky = ctx.createLinearGradient(0, 8, 0, h - 8);
        sky.addColorStop(0, '#5f9fd6'); sky.addColorStop(1, '#a9d2f0'); // iets donkerder blauw: dan zie je ook de witte sporen
        ctx.fillStyle = sky; ctx.beginPath(); ctx.roundRect(4, 8, w - 8, h - 16, 8); ctx.fill();
        drawTrailLine(ctx, it, 10, w - 10, h / 2, h * 0.18, 0.5, 4);
        return;
      }
      const o = { outfit: { hat: key === 'hats' ? it : null, neck: key === 'necks' ? it : KH.wardrobe.necks[0], suit: key === 'suits' ? it : null }, happy: true, t: 0.3 };
      drawLionIn(ctx, w, h, key === 'hats' ? BOX_HEAD : BOX_FULL, o);
    },

    // aangetikt: in de spiegel passen, en het kaartje laten zien
    tryOn(it, btn) {
      this._sel = it;
      for (const b of document.querySelectorAll('.bq-item')) b.classList.toggle('sel', b === btn);
      btn.classList.remove('swing'); void btn.offsetWidth; btn.classList.add('swing');
      sfx('blad');
      const save = this._save, owned = KH.wardrobeOwns(save, it);
      if (this.worn(this._tab) === it) this.say(pick(SAY.on));
      else if (!owned && (save.stars || 0) < it.cost) this.say(pick(SAY.poor, { n: fmt(it.cost - (save.stars || 0)) }));
      else this.say(pick(SAY.try));
      this.renderCard();
    },

    renderCard() {
      const save = this._save, key = this._tab, slot = this.section().slot;
      const it = this._sel || this.worn(key);
      const owned = KH.wardrobeOwns(save, it);
      const worn = this.worn(key) === it;
      const card = $('bq-card');
      card.innerHTML = '';
      const h = document.createElement('h3'); h.textContent = it.name;
      const p = document.createElement('p'); p.textContent = it.desc;
      const btns = document.createElement('div'); btns.className = 'bq-btns';
      if (worn) {
        const b = document.createElement('button'); b.className = 'bq-on'; b.disabled = true; b.textContent = KH.t('Aan ✓'); btns.appendChild(b);
      } else if (owned) {
        const b = document.createElement('button'); b.className = 'bq-wear'; b.textContent = KH.t('Aantrekken');
        b.onclick = () => this.wear(it, slot); btns.appendChild(b);
      } else {
        const poor = (save.stars || 0) < it.cost;
        if (poor) { const n = document.createElement('span'); n.className = 'bq-need'; n.textContent = KH.t('Nog {n} sterren nodig', { n: fmt(it.cost - (save.stars || 0)) }); btns.appendChild(n); }
        const b = document.createElement('button'); b.className = 'bq-buy'; b.textContent = KH.t('Koop ⭐ {n}', { n: fmt(it.cost) }); b.disabled = poor;
        b.onclick = () => this.buy(it, slot); btns.appendChild(b);
      }
      card.append(h, btns, p);
      $('bq-plate').textContent = this._sel && !worn ? KH.t('Even passen: {naam}', { naam: it.name }) : KH.t('Zo zie je eruit');
    },

    buy(it, slot) {
      const save = this._save;
      if ((save.stars || 0) < it.cost || KH.wardrobeOwns(save, it)) return;
      save.stars -= it.cost;
      save.wardrobe.owned.push(it.id);
      sfx('kopen');
      const w = $('ward-stars').parentElement; w.classList.remove('bump'); void w.offsetWidth; w.classList.add('bump');
      this.happy();
      this.say(pick(SAY.buy));
      this.wear(it, slot, true);
    },
    wear(it, slot, quiet) {
      this._save.wardrobe[slot] = it.id;
      this._sel = null;
      if (!quiet) { sfx('aantrekken'); this.say(pick(SAY.wear)); this.happy(); }
      if (this._persist) this._persist();
      this.render();
    },

    // de spiegel: Leeuwtje zweeft een beetje op en neer en alles wappert (fast = flink wapperen, zoals in de wind)
    drawMirror(t) {
      const cv = $('bq-mirror-canvas');
      if (!cv || !cv.clientWidth) return;
      const { ctx, w, h } = fit(cv);
      const o = this.trying();
      // het spoor erachter, van de vlieger weg naar links
      drawTrailLine(ctx, o.trail, w * 0.38, -w * 0.05, h * 0.42, h * 0.05, t, Math.max(3, w * 0.018));
      ctx.save();
      ctx.translate(0, Math.sin(t * 1.6) * h * 0.015);
      drawLionIn(ctx, w, h * 0.92, [-66, -96, 54, 18], { t, outfit: { hat: o.hat, neck: o.neck, suit: o.suit }, fast: true, happy: true });
      ctx.restore();
      // glans over het spiegelglas
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0.15, 'rgba(255,255,255,0)'); g.addColorStop(0.25, 'rgba(255,255,255,0.35)'); g.addColorStop(0.32, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    },
  };

  window.addEventListener('DOMContentLoaded', () => {
    $('ward-close').onclick = () => KH.wardrobeUI.close();
  });
})();
