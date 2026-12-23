// Schermen in HTML: titel, winkel (meters + uitrusting), catalogus en uitslag.
(function () {
  const $ = (id) => document.getElementById(id);
  const sfx = (name, arg) => KH.sfx && KH.sfx.play(name, arg); // geluidseffecten (js/sfx.js)
  const fmt = (n) => Math.round(n).toLocaleString(KH.locale);

  const catalogState = { open: false, cat: 'sled', page: 0 };
  let handlers = {}; // { buyMeter, buyItem, equip } uit main.js
  let currentSave = null;

  // Prijs om een meter van stap 'from' naar stap 'to' te brengen.
  const meterCost = (key, from, to) => {
    let c = 0;
    for (let i = from; i < to; i++) c += KH.meters[key].cost(i);
    return c;
  };

  // Stat-balkjes: een omlijnd balkje met 10 vakjes.
  // De eigen stat van een soort (sectie.own, bv. zweven bij zwevers) vergelijkt alleen met dezelfde soort:
  // de beste vult er 10 en elke betere versie minstens één vakje meer, zodat elke upgrade zichtbaar beter is.
  // Andere stats vergelijken met de hele categorie (1–10): zo zie je dat een snelvlieger weinig zweeft.
  function ownFill(pool, key, value) {
    const vals = [...new Set(pool.map((x) => x[key]))].sort((a, b) => a - b);
    const n = vals.length, min = vals[0], max = vals[n - 1];
    const lo = n < 10 ? 2 : 1; // met 10 items heb je alle 10 vakjes nodig om ze uit elkaar te houden
    // waarden lopen in procenten op, dus op een log-schaal krijgt elke stap ongeveer evenveel vakjes erbij
    const fill = vals.map((v) => max === min ? 10
      : lo + Math.round((min > 0 ? Math.log(v / min) / Math.log(max / min) : (v - min) / (max - min)) * (10 - lo)));
    for (let i = 1; i < n; i++) fill[i] = Math.max(fill[i], fill[i - 1] + 1); // elke stap minstens één vakje erbij…
    for (let i = 0; i < n; i++) fill[i] = Math.min(fill[i], 10 - (n - 1 - i)); // …zonder boven de 10 uit te komen
    return fill[vals.indexOf(value)];
  }
  function statBars(cat, it) {
    if (!it || it.look.type === 'none') return ''; // niets uitgerust (geen raket, geen vlieger, alleen je buik): geen balkjes
    const c = KH.catalog[cat];
    const own = (c.sections && KH.sectionOf(cat, it).own) || [];
    let html = '';
    // Omega- en maanspullen tellen niet mee bij het vergelijken: zij zitten er altijd bovenuit
    const normal = c.items.filter((x) => !x.omega && !x.moon);
    for (const st of c.stats) {
      let filled;
      if (own.includes(st.key)) {
        filled = it.omega || it.moon ? 10 : ownFill(normal.filter((x) => x.kind === it.kind), st.key, it[st.key]);
      } else {
        const vals = normal.map((x) => x[st.key]);
        const min = Math.min(...vals), max = Math.max(...vals);
        let score = max === min ? 1 : (it[st.key] - min) / (max - min);
        if (st.better === 'low') score = 1 - score;
        filled = Math.max(1, Math.min(10, 1 + Math.round(score * 9)));
      }
      let cells = '';
      for (let b = 0; b < 10; b++) cells += `<i class="${b < filled ? 'on' : ''}"></i>`;
      // Omega: neonbalk die over de rand heen straalt, met een Ω erachter
      if (it.omega) html += `<div class="stat"><span>${st.label}</span><div class="stat-bar omega${filled >= 10 ? ' full' : ''}" style="--fill:${filled}">${cells}</div><b class="omega-tag">Ω</b></div>`;
      // Maan: zilveren balk met een maantje erachter
      else if (it.moon) html += `<div class="stat"><span>${st.label}</span><div class="stat-bar moon" style="--fill:${filled}">${cells}</div><b class="moon-tag">🌙</b></div>`;
      else html += `<div class="stat"><span>${st.label}</span><div class="stat-bar" style="--fill:${filled}">${cells}</div></div>`;
    }
    return html;
  }

  // Uitleg per soort uitrusting (voor het uitlegpapiertje)
  const CAT_HINT = {
    sled: 'Hiermee glijd je de schans af. Glijders gaan harder, springers wippen je schuiner omhoog. Van de schans af vliegt de slee weg.',
    wings: 'Hiermee zweeft Leeuwtje. Zwevers houden je lang in de lucht; snelvliegers snijden door de lucht en houden je vaart.',
    rocket: 'Je raket bedien je met spatie (op een telefoon: de 🚀-knop). Er zijn drie soorten: doorbranders, eenmalers en knallers. Kracht = hoe hard hij duwt, totale duw = wat je met een volle tank bij elkaar krijgt.',
    payload: 'Iets om mee te nemen. Afwerpen en trucjes met Shift (of E); gelukspakjes werken vanzelf en springladingen ontploffen als je ergens tegenaan knalt.',
  };

  // Een catalogus loopt per soort (sectie): elke soort begint op een eigen opengeslagen boek.
  // spreads = [{ sec, cells (max 4: de uitleg van de soort of een item) }]
  // Op het eerste boek van een soort staat de uitleg op de plek linksboven; daarna alleen items.
  // bladzijden van het boekje dat nu open ligt (via het bonusbriefje: alleen die ene soort)
  function openSpreads() {
    const all = spreadsOf(catalogState.cat);
    return catalogState.only ? all.filter((sp) => sp.sec.key === catalogState.only) : all;
  }
  function spreadsOf(cat) {
    const c = KH.catalog[cat];
    const out = [];
    for (const sec of KH.sections(cat)) {
      // "geen …" staat bij soorten niet als kaart, maar als knopje bovenaan (zie renderCatalog)
      // Omega-spullen staan er pas in als je de Omega-catalogus hebt, maanspullen als je op de maan bent geweest
      const items = c.items.filter((it) => KH.sectionOf(cat, it).key === sec.key && !(c.sections && it.look.type === 'none')
        && (!it.omega || (currentSave && KH.hasBonus(currentSave, 'omega')))
        && (!it.moon || KH.moonUnlocked(currentSave)));
      // de uitleg neemt de hele linkerbladzijde (twee plekken); null = plek die de uitleg al vult
      const cells = c.sections ? ['desc', null, ...items] : items;
      const parts = Math.ceil(cells.length / 4);
      for (let i = 0; i < cells.length; i += 4) out.push({ sec, cells: cells.slice(i, i + 4), part: i / 4, parts });
    }
    return out;
  }
  // Lading in gewone woorden: wat doet hij?
  function payloadInfo(it) {
    if (it.look.type === 'none') return '';
    return `<p class="pl-info">🎯 ${it.does}</p>`;
  }

  // gekleurd labeltje met de soort (alleen bij categorieën met soorten)
  function kindBadge(cat, it) {
    if (!KH.catalog[cat].sections || it.look.type === 'none') return '';
    const sec = KH.sectionOf(cat, it);
    return `<span class="kind-badge" style="--kc:${sec.color}" title="${sec.how || sec.desc}">${sec.icon} ${sec.one || sec.label}</span>`;
  }

  let meterPick = null; // telefoon: welk meter-vakje is aangetikt (zie renderMeters)
  const isTouch = () => document.body.classList.contains('touch'); // telefoon of tablet (js/touch.js)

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
      // telefoon: iets op de onderste helft aangetikt (brandstof)? Dan het briefje bovenaan, niet eroverheen
      const r = el.getBoundingClientRect();
      paper.classList.toggle('at-top', isTouch() && r.top + r.height / 2 > innerHeight / 2);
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
      if (!wasShown) sfx('papierIn'); // briefje schuift van onderen in beeld
      paper.classList.add('show');
      // telefoon: er is geen 'muis eraf', dus het briefje gaat na even lezen vanzelf weer weg
      if (isTouch()) {
        clearTimeout(hintTimer);
        hintTimer = setTimeout(() => { if (paper.classList.contains('show')) sfx('papierUit'); paper.classList.remove('show'); }, 4000);
      }
    });
    shop.addEventListener('mouseout', (e) => {
      const from = e.target.closest('[data-hint]');
      const to = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-hint]');
      if (!from || from === to) return;
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => { if (paper.classList.contains('show')) sfx('papierUit'); paper.classList.remove('show'); }, 140);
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
    sfx('blad');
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
    sfx('papierIn');
    clearTimeout(el._t);
    el.classList.remove('hidden', 'thrown', 'closing');
    void el.offsetWidth;
    el.classList.add('thrown');
  }
  function throwOut(id, stillOpen) {
    const el = $(id);
    sfx('papierUit');
    el.classList.remove('thrown');
    el.classList.add('closing');
    clearTimeout(el._t);
    el._t = setTimeout(() => {
      if (stillOpen()) return;
      el.classList.remove('closing');
      el.classList.add('hidden');
    }, 380);
  }

  // Eigen tekeningen voor spullen op de Zwarte Markt (in plaats van een emoji). Zwart silhouet tot je ze koopt.
  function gearPath(cx, cy, r, teeth, depth) {
    let d = '';
    for (let i = 0; i < teeth * 2; i++) {
      const a0 = (i / (teeth * 2)) * Math.PI * 2, a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2;
      const rr = i % 2 ? r - depth : r;
      d += `${i ? 'L' : 'M'}${(cx + Math.cos(a0) * rr).toFixed(1)} ${(cy + Math.sin(a0) * rr).toFixed(1)} L${(cx + Math.cos(a1) * rr).toFixed(1)} ${(cy + Math.sin(a1) * rr).toFixed(1)} `;
    }
    return d + 'Z';
  }
  const INKC = '#1c140e';
  const MARKET_ART = {
    // Omega-catalogus: zwart boek uit de toekomst met een gloeiende Ω en neonranden
    omega: `<svg viewBox="0 0 110 120" class="mk-art-svg">
      <defs><linearGradient id="omg-holo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#38f2ff"/><stop offset="0.5" stop-color="#8c60ff"/><stop offset="1" stop-color="#ff3ad8"/></linearGradient>
        <filter id="omg-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      <g stroke="${INKC}" stroke-width="3" stroke-linejoin="round">
        <path d="M20 14 L92 8 L98 104 L26 112 Z" fill="#d9dbe6"/>
        <path d="M14 18 L86 12 L92 108 L20 116 Z" fill="#141826"/>
        <path d="M14 18 L22 17 L28 115 L20 116 Z" fill="#262d4a"/>
      </g>
      <g filter="url(#omg-glow)" fill="none" stroke-linecap="round">
        <path d="M32 24 L80 20 L85 100 L37 104 Z" stroke="url(#omg-holo)" stroke-width="2.2"/>
        <text x="58" y="76" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="bold" font-size="44" fill="#38f2ff" stroke="none" transform="rotate(-4 58 62)">Ω</text>
        <path d="M40 90 L78 87" stroke="#ff3ad8" stroke-width="2"/>
      </g></svg>`,
    // Schansmachine: een metalen schansje op een scharnier, een draaispindel eronder,
    // een groot tandwiel met een slinger en een schaalboogje dat de hoek aangeeft.
    schanshoek: `<svg viewBox="0 0 170 120" class="mk-art-svg">
      <g stroke="${INKC}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
        <rect x="6" y="100" width="158" height="14" rx="3" fill="#5a5f68"/>
        <rect x="14" y="104" width="8" height="6" rx="1" fill="#8a9099"/><rect x="148" y="104" width="8" height="6" rx="1" fill="#8a9099"/>
        <path d="M118 30 A70 70 0 0 0 62 98" fill="none" stroke="#c9a14a" stroke-width="5"/>
        <path d="M108 38 l6 6 M96 50 l6 5 M85 64 l7 4 M76 80 l7 3" stroke="#c9a14a" stroke-width="2.5"/>
        <rect x="96" y="56" width="10" height="44" fill="#9aa1aa"/>
        <path d="M96 62 h10 M96 70 h10 M96 78 h10 M96 86 h10 M96 94 h10" stroke-width="2"/>
        <path d="M20 98 L132 44 L140 54 L28 100 Z" fill="#d4d8de"/>
        <path d="M24 96 L132 46" stroke="#ffffff" stroke-width="2" opacity="0.8"/>
        <circle cx="24" cy="98" r="7" fill="#7a8088"/><circle cx="24" cy="98" r="2.5" fill="${INKC}"/>
        <rect x="90" y="48" width="22" height="9" rx="2" fill="#7a8088"/>
        <path d="${gearPath(132, 82, 22, 10, 5)}" fill="#c9862e"/>
        <circle cx="132" cy="82" r="9" fill="#e0a64a"/><circle cx="132" cy="82" r="3" fill="${INKC}"/>
        <path d="M132 82 L158 64" stroke-width="5"/><path d="M132 82 L158 64" stroke="#7a8088" stroke-width="2"/>
        <rect x="153" y="50" width="11" height="17" rx="5" fill="#d7362b"/>
        <path d="M44 26 L60 26 L60 40 L44 40 Z" fill="#fbf3dc"/><path d="M47 37 L57 29 M47 37 L57 37" stroke-width="2"/>
        <path d="M52 40 L52 56 M52 56 L70 76" stroke-width="2" stroke-dasharray="3 4" opacity="0.6"/>
      </g></svg>`,
    // Knalriem: een leren riem in een boog, met een koperen gesp en drie staven dynamiet in lusjes
    extraknal: `<svg viewBox="0 0 160 100" class="mk-art-svg">
      <g stroke="${INKC}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
        <path d="M6 40 Q80 74 154 40 L154 58 Q80 92 6 58 Z" fill="#8a5428"/>
        <path d="M10 46 Q80 79 150 46" fill="none" stroke="#c98a4a" stroke-width="1.6" stroke-dasharray="4 4"/>
        <path d="M10 54 Q80 87 150 54" fill="none" stroke="#5e3416" stroke-width="1.6" stroke-dasharray="4 4"/>
        <path d="M142 44 L158 38 L158 50 L144 56 Z" fill="#6e4020"/>
        <circle cx="150" cy="47" r="1.8" fill="${INKC}"/>
        ${[[30, -11], [56, -5], [128, 10]].map(([x, r]) => `<g transform="rotate(${r} ${x} 60)">
          <path d="M${x} 32 Q${x + 4} 22 ${x + 10} 20" fill="none" stroke-width="2"/>
          <path d="M${x + 9} 16 l2 4 4 1 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -1z" fill="#ffd35a" stroke-width="1.2"/>
          <rect x="${x - 7}" y="32" width="14" height="40" rx="4" fill="#c8322a"/>
          <path d="M${x - 3} 36 L${x - 3} 68" stroke="#f07a5a" stroke-width="2" opacity="0.8"/>
          <rect x="${x - 10}" y="54" width="20" height="9" rx="2" fill="#6e4020"/>
        </g>`).join('')}
        <rect x="76" y="46" width="36" height="32" rx="6" fill="none" stroke="#e0b34a" stroke-width="5"/>
        <rect x="76" y="46" width="36" height="32" rx="6" fill="none"/>
        <path d="M94 51 L94 73" stroke="#e0b34a" stroke-width="4"/>
      </g></svg>`,
    // Gekamde manen: een kam van schildpadkleur
    stroomlijn: `<svg viewBox="0 0 140 70" class="mk-art-svg">
      <g stroke="${INKC}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
        <path d="M8 22 Q8 10 22 10 L126 10 Q134 10 134 18 L134 26 Q134 30 128 30 L14 30 Q8 30 8 22 Z" fill="#b8642a"/>
        <path d="M18 16 Q30 13 40 18 M60 14 Q74 19 86 14 M100 17 Q112 13 124 17" stroke="#7a3a14" stroke-width="2.5" opacity="0.7"/>
        <path d="M14 30 ${Array.from({ length: 22 }, (_, i) => { const x = 16 + i * 5.2; const long = i < 11; return `M${x.toFixed(1)} 30 L${x.toFixed(1)} ${long ? 62 : 56}`; }).join(' ')}" stroke="#b8642a" stroke-width="3.2"/>
        <path d="${Array.from({ length: 22 }, (_, i) => { const x = 16 + i * 5.2; return `M${(x - 1.6).toFixed(1)} 30 L${(x - 1.6).toFixed(1)} ${i < 11 ? 62 : 56}`; }).join(' ')}" stroke="${INKC}" stroke-width="0.9" opacity="0.55"/>
        <path d="M14 30 L128 30" stroke-width="2.5"/>
        <path d="M14 14 Q60 11 120 13" stroke="#ffd2a6" stroke-width="2" opacity="0.6"/>
      </g></svg>`,
    // Glimvet: een potje glimmende gel / haarwax
    vacht: `<svg viewBox="0 0 100 100" class="mk-art-svg">
      <g stroke="${INKC}" stroke-width="3" stroke-linejoin="round">
        <ellipse cx="50" cy="90" rx="38" ry="6" fill="#1a3a6a"/>
        <path d="M12 44 L12 86 Q12 96 50 96 Q88 96 88 86 L88 44 Z" fill="#8fd3f0"/>
        <path d="M16 54 Q50 62 84 54 L84 86 Q84 92 50 92 Q16 92 16 86 Z" fill="#3fa9e0" stroke="none" opacity="0.85"/>
        <path d="M22 58 L22 84" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.7"/>
        <rect x="30" y="62" width="40" height="20" rx="4" fill="#fbf3dc"/>
        <path d="M50 66 l2.4 4.6 5 .8 -3.7 3.4 .9 5 -4.6 -2.4 -4.6 2.4 .9 -5 -3.7 -3.4 5 -.8z" fill="#f5c03b" stroke-width="1.5"/>
        <path d="M8 34 Q8 26 18 26 L82 26 Q92 26 92 34 L92 44 Q92 48 86 48 L14 48 Q8 48 8 44 Z" fill="#2a5fa8"/>
        <path d="M14 32 L86 32" stroke="#6ea0e0" stroke-width="2.5" opacity="0.8"/>
        <path d="M30 22 Q36 12 46 20 Q54 8 64 18" fill="none" stroke="#8fd3f0" stroke-width="3" stroke-linecap="round"/>
      </g></svg>`,
  };

  // Wat de hyena van de Zwarte Markt fluistert
  const MARKET_QUOTES = [
    'Psst… jij daar. Ik heb spulletjes die je nergens anders vindt. Alleen voor maanmunten.',
    'Niet zo hard praten. De grote leeuwen hoeven dit niet te weten.',
    'Alles is eerlijk verkregen. Min of meer. Vraag maar niet verder.',
    'Maanmunten? Die krijg je voor medailles. Ik ruil ze graag. Hehehe.',
    'Eenmaal gekocht, voor altijd van jou. Geen garantie. Geen bonnetje.',
    'Kijken is gratis. Aanraken… ook. Kopen niet.',
    'Nou? Ik heb niet de hele nacht, kleintje.',
    'Hoorde je dat? Nee? Mooi zo.',
  ];
  // Het tekstwolkje van de hyena: hij zegt iets als je binnenkomt, en daarna alleen als je
  // 3 seconden nergens naar wijst. Wijs je een spul aan, dan vertelt hij erover; daarna vervaagt het wolkje.
  const MARKET_IDLE_MS = 3000, MARKET_TALK_MS = 6000;
  const hyena = { fade: null, idle: null, last: -1 };
  const hyenaBubble = () => document.querySelector('#market .mk-bubble');
  function hyenaQuiet() {
    clearTimeout(hyena.fade); clearTimeout(hyena.idle);
    hyenaBubble().classList.add('hush');
  }
  // over 3 seconden weer iets fluisteren (als er dan nog steeds niets aangewezen wordt)
  function hyenaWait() {
    clearTimeout(hyena.idle);
    hyena.idle = setTimeout(() => {
      if (!popState.market) return;
      // aan de tekentafel bezig, of je wijst nog steeds iets aan: even niet storen
      if (KH.ui.angleDeskOpen || document.querySelector('#market .mk-thing:hover, #market .mk-item:focus-visible, #market .mk-bookslot:hover, #market .mk-book:focus-visible')) return hyenaWait();
      hyenaSay(null);
    }, MARKET_IDLE_MS);
  }
  // html = null: een willekeurig zinnetje (nooit twee keer hetzelfde achter elkaar)
  function hyenaSay(html, ms = MARKET_TALK_MS) {
    if (html == null) {
      let i = Math.floor(Math.random() * MARKET_QUOTES.length);
      if (i === hyena.last) i = (i + 1) % MARKET_QUOTES.length;
      hyena.last = i;
      html = KH.t(MARKET_QUOTES[i]);
    }
    clearTimeout(hyena.fade); clearTimeout(hyena.idle);
    $('market-quote').innerHTML = html;
    hyenaBubble().classList.remove('hush');
    // vanzelf weer stil; daarna begint het wachten op de volgende keer
    if (ms) hyena.fade = setTimeout(() => { hyenaBubble().classList.add('hush'); hyenaWait(); }, ms);
  }

  KH.ui = {
    show(name) {
      for (const id of ['title', 'shop', 'plan', 'results']) $(id).classList.toggle('hidden', id !== name);
      // versienummer rechtsonder: alleen op het titelscherm en in de werkplaats
      $('version-nr').textContent = 'v' + KH.version;
      $('version').classList.toggle('hidden', name !== 'title' && name !== 'shop');
      if (KH.board && KH.board.isOpen) KH.board.close();
      if (KH.wardrobeUI && KH.wardrobeUI.isOpen) KH.wardrobeUI.close();
      if (name !== 'shop') {
        this.closeCatalog();
        if (boardState.open) this.closeBoard();
        if (popState.medals) this.closeMedals();
        if (popState.market) this.closeMarket();
      }
    },
    hideAll() { this.show(null); },

    setHandlers(h) { handlers = h; },

    // Net behaalde medailles in de werkplaats: kaartjes rechtsboven (zoals drawMedalToasts tijdens de vlucht)
    medalToasts(medals) {
      let box = $('medal-toasts');
      if (!box) { box = document.createElement('div'); box.id = 'medal-toasts'; document.body.appendChild(box); }
      medals.forEach((m, i) => {
        const el = document.createElement('div');
        el.className = `medal-toast ${m.tier}`;
        el.style.animationDelay = `${i * 0.15}s, ${4 + i * 0.15}s`;
        const face = document.createElement('span'); face.className = 'medal-face'; face.textContent = m.icon;
        const txt = document.createElement('span');
        const kind = document.createElement('small');
        kind.textContent = m.kind || KH.t('MEDAILLE · {soort}', { soort: KH.medalTiers[m.tier].label.toUpperCase() });
        const name = document.createElement('b'); name.textContent = m.name;
        txt.append(kind, name);
        el.append(face, txt);
        box.appendChild(el);
        setTimeout(() => el.remove(), (4.6 + i * 0.15) * 1000);
      });
    },

    // ---------- winkel ----------
    renderShop(save) {
      currentSave = save;
      $('shop-money').textContent = fmt(save.money);
      $('shop-day').textContent = save.day;
      $('rec-distance').textContent = fmt(save.records.distance) + ' m';
      $('rec-height').textContent = fmt(save.records.height) + ' m';
      $('rec-speed').textContent = fmt(KH.kmh(save.records.speed)) + ' ' + KH.t('km/u');
      // wanneer elk record gehaald is (sinds 2.11.0 onthouden, in UTC), in het wolkje in je eigen tijd
      for (const kind of ['distance', 'height', 'speed']) {
        const from = save.recordFrom && save.recordFrom[kind];
        const at = from && from.f && from.f.at;
        $('rec-' + kind).title = at ? KH.t('Gehaald op {tijd}', { tijd: KH.localTime(at) }) : '';
      }
      if (popState.market) this.renderMarket();
      this.clearSum();
      this.renderMeters(save);

      // Uitrusting: 2×2 vakken met plaatje, naam en stats; klik om de catalogus te openen.
      const slots = $('slots');
      slots.innerHTML = '';
      for (const cat of KH.catalogOrder) {
        const box = document.createElement('div');
        box.className = 'slot';
        const c = KH.catalog[cat];
        const it = KH.gear(save, cat);
        const sec = KH.sectionOf(cat, it);
        box.dataset.hintTitle = c.label;
        box.dataset.hint = `${KH.t(CAT_HINT[cat])} ${isTouch() ? KH.t('Tik om de catalogus te openen.') : KH.t('Klik om de catalogus te openen.')}`;
        box.dataset.hintItemName = it.name + (c.sections && it.look.type !== 'none' ? ` · ${sec.label}` : '');
        box.dataset.hintItem = it.desc + (sec.how && it.look.type !== 'none' ? ` (${sec.how}.)` : '')
          + (cat === 'payload' && it.look.type !== 'none' ? ` ${it.does}` : '');
        box.innerHTML = `<canvas class="item-pic slot-pic" data-cat="${cat}" data-id="${it.id}"></canvas>
          <div class="slot-body"><span class="slot-cat">${c.label}</span><b>${it.name}</b>${kindBadge(cat, it)}${cat === 'payload' ? payloadInfo(it) : statBars(cat, it)}</div>`;
        box.onclick = () => this.openCatalog(cat);
        slots.appendChild(box);
      }
      this.renderBonusPaper(save);
      if (catalogState.open) this.renderCatalog();
    },

    // Briefje onder de werkplaats: de extra ladingvakjes van de Zwarte Markt (alleen als je er een hebt)
    renderBonusPaper(save) {
      const el = $('bonus-paper');
      const slots = KH.extraSlots.filter((s) => KH.hasBonus(save, s.bonus));
      el.classList.toggle('hidden', !slots.length);
      $('shop').classList.toggle('no-bonus', !slots.length); // zonder briefje eronder: het grote papier in het midden
      if (!slots.length) return;
      el.innerHTML = `<b class="bonus-title hand">🎒 ${KH.t('Bonusuitrusting')}</b>`;
      for (const s of slots) {
        const it = KH.extraPayload(save, s.kind);
        const sec = KH.catalog.payload.sections.find((x) => x.key === s.kind);
        const row = document.createElement('button');
        row.className = 'bonus-slot' + (it ? '' : ' empty');
        row.innerHTML = (it ? `<canvas class="item-pic slot-pic bonus-pic" data-cat="payload" data-id="${it.id}"></canvas>` : `<span class="bonus-pic bonus-none">${sec.icon}</span>`)
          + `<span><small>${s.label}</small><b>${it ? it.name : KH.t('Nog niks gekozen')}</b></span>`;
        row.title = KH.t('Klik om in de catalogus te kiezen');
        row.onclick = () => this.openCatalog('payload', s.kind);
        el.appendChild(row);
      }
      this.placeBonusPaper();
      requestAnimationFrame(() => this.placeBonusPaper()); // na het opbouwen van de werkplaats nog eens
      if (!this._bonusResize) { this._bonusResize = true; addEventListener('resize', () => this.placeBonusPaper()); }
    },
    // het briefje steekt onder de onderrand van het grote papier uit, rechts
    placeBonusPaper() {
      const el = $('bonus-paper'), panel = document.querySelector('.shop-panel');
      if (!panel || el.classList.contains('hidden')) return;
      const r = panel.getBoundingClientRect();
      el.style.left = `${r.left + r.width * 0.12}px`;
      el.style.top = `${r.bottom - 12}px`;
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

    // telefoon: het gekozen vakje (met Koop/Annuleer) weer loslaten
    cancelMeterPick() {
      if (!meterPick) return;
      meterPick.unpreview();
      meterPick.bar.remove();
      meterPick.row.classList.remove('picking');
      meterPick = null;
    },

    // Compacte meters: naam links, vakjes rechts. Wijs een vakje aan voor de prijs,
    // klik om tot daar te kopen (meerdere stappen tegelijk).
    renderMeters(save) {
      meterPick = null;
      $('meters').innerHTML = '';
      $('meters-bottom').innerHTML = '';
      for (const key of KH.meterOrder) {
        const m = KH.meters[key];
        const lvl = save.meters[key];
        const row = document.createElement('div');
        row.className = 'meter';
        row.dataset.hintTitle = m.label;
        row.dataset.hint = m.desc + (document.body.classList.contains('touch')
          ? ' ' + KH.t('Tik een vakje aan voor de prijs, en dan op Koop.')
          : ' ' + KH.t('Wijs een vakje aan voor de prijs en klik om tot daar te kopen.'));
        row.innerHTML = `<span class="meter-name">${m.icon} ${m.label}</span><div class="segs"></div>`;
        const segsEl = row.querySelector('.segs');
        // zelfde balkje als de attributen: de gekochte stappen lopen van rood naar groen.
        // Met de Bouwtekeningen komen er achteraan extra stappen bij (paars, 'boven het maximum').
        const steps = KH.meterSteps(save, key);
        segsEl.style.setProperty('--fill', Math.min(lvl, m.steps));
        segsEl.style.setProperty('--steps', steps);
        segsEl.style.setProperty('--base', m.steps);
        if (steps > m.steps) row.classList.add('extended');
        const segs = [];
        for (let i = 0; i < steps; i++) {
          const seg = document.createElement('span');
          seg.className = 'seg' + (i < lvl ? ' on' : '') + (i >= m.steps ? ' extra' : '') + (i === m.steps ? ' extra-first' : '');
          segs.push(seg);
          segsEl.appendChild(seg);
          if (i < lvl) continue;
          seg.classList.add('buyable');
          // Groen zolang je het nog kunt betalen, rood vanaf het eerste vakje dat te duur is
          const preview = () => {
            for (let j = lvl; j <= i; j++) {
              const ok = meterCost(key, lvl, j + 1) <= save.money;
              segs[j].classList.add(ok ? 'preview' : 'too-much');
            }
            this.showSum(meterCost(key, lvl, i + 1));
          };
          const unpreview = () => {
            for (const s of segs) s.classList.remove('preview', 'too-much');
            this.clearSum();
          };
          if (document.body.classList.contains('touch')) {
            // telefoon: aantikken = kiezen (prijs zien), daarna 'Koop' of 'Annuleer' onder de balk
            seg.addEventListener('click', () => {
              this.cancelMeterPick();
              preview();
              const cost = meterCost(key, lvl, i + 1);
              const bar = document.createElement('div');
              bar.className = 'meter-buy';
              bar.innerHTML = `<button class="mb-buy"${save.money >= cost ? '' : ' disabled'}>${KH.t('Koop')}</button><button class="mb-cancel">${KH.t('Annuleer')}</button>`;
              bar.querySelector('.mb-buy').onclick = (e) => { e.stopPropagation(); this.cancelMeterPick(); if (save.money >= cost) handlers.buyMeter(key, i + 1, cost); };
              bar.querySelector('.mb-cancel').onclick = (e) => { e.stopPropagation(); this.cancelMeterPick(); };
              row.appendChild(bar);
              row.classList.add('picking');
              meterPick = { unpreview, bar, row };
            });
          } else {
            seg.addEventListener('mouseenter', preview);
            seg.addEventListener('mouseleave', unpreview);
            seg.addEventListener('click', () => {
              const cost = meterCost(key, lvl, i + 1);
              if (save.money >= cost) handlers.buyMeter(key, i + 1, cost);
            });
          }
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
          const when = sv.savedAt ? new Date(sv.savedAt).toLocaleDateString(KH.locale, { day: 'numeric', month: 'short' }) : '';
          const done = Object.keys(sv.milestones || {}).length;
          card.innerHTML = `<b>${KH.t('Spel {n}', { n })}</b>
            <span class="slot-day">${KH.t('dag {dag}', { dag: sv.day })}</span>
            <span>🪙 ${fmt(sv.money)}</span>
            <span>🏆 ${KH.t('{afstand} m ver', { afstand: fmt(Math.floor(sv.records.distance)) })}</span>
            <span>🏅 ${done === 1 ? KH.t('{n} mijlpaal', { n: done }) : KH.t('{n} mijlpalen', { n: done })}</span>
            ${KH.board && KH.board.enabled ? `<span class="slot-board${sv.board ? ' on' : ''}"></span>` : ''}
            <small>${when ? KH.t('opgeslagen {datum}', { datum: when }) : ''}</small>
            <button class="slot-delete" title="${KH.t('Dit spel wissen')}">${KH.t('wissen')}</button>`;
          // ranglijst: doet dit spel mee, en onder welke naam (textContent: de naam is door de speler getypt)
          const sb = card.querySelector('.slot-board');
          if (sb) sb.textContent = sv.board ? KH.t('📋 ranglijst: {naam}', { naam: sv.board.name }) : KH.t('📋 niet op de ranglijst');
          card.querySelector('.slot-delete').onclick = (e) => {
            e.stopPropagation();
            if (!confirm(KH.t('Spel {n} (dag {dag}) helemaal wissen? Dit kan niet ongedaan worden.', { n, dag: sv.day }))) return;
            KH.deleteSlot(n);
            this.renderSlots(onPick);
          };
        } else {
          card.innerHTML = `<b>${KH.t('Spel {n}', { n })}</b><span class="slot-new">+</span><span>${KH.t('Nieuw spel')}</span>`;
        }
        card.onclick = () => onPick(n);
        box.appendChild(card);
      }
    },

    // ---------- mijlpalen: klembord ----------
    get boardOpen() { return boardState.open; },
    openBoard() {
      boardState.open = true;
      sfx('papierIn');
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
      sfx('papierUit');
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
            ? KH.t('Gehaald op dag {dag}: {doel} {unit} {verb}', { dag: got, doel: goal, unit: m.unit, verb: m.verb })
            : KH.t('Vlieg in één vlucht {doel} {unit} {verb} voor 🪙 {beloning}', { doel: goal, unit: m.unit, verb: m.verb, beloning: fmt(KH.milestoneReward(i)) });
          tile.innerHTML = `${msIcon(m.key)}<b>${fmt(goal)} ${m.unit}</b><small>${got ? KH.t('dag {dag}', { dag: got }) : '🪙 ' + fmt(KH.milestoneReward(i))}</small>${got ? '<i class="ms-check">✔</i>' : ''}`;
          grid.appendChild(tile);
        });
      }
      $('board-sub').textContent = KH.t('{gehaald} van de {totaal} gehaald', { gehaald: done, totaal: total });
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
      const info = $('medal-info');
      grid.innerHTML = '';
      const order = KH.tierOrder;
      // platina en de medailles van geheime obstakels zie je pas later (KH.medalVisible in save.js)
      const list = KH.medals.filter((m) => KH.medalVisible(save, m)).sort((a, b) => order[a.tier] - order[b.tier]);
      const got = list.filter((m) => save.medals[m.id]).length;
      const fillInfo = (m) => {
        if (!m) { info.innerHTML = `<p class="medal-info-hint">${KH.t('Wijs een medaille aan om te zien wat je ervoor moet doen.')}</p>`; info.className = 'medal-info fading'; return; }
        const day = save.medals[m.id];
        info.className = `medal-info fading ${m.tier}` + (day ? ' got' : '');
        // geheime medaille: pas na het halen zie je wat het is
        if (m.secret && !day) {
          info.innerHTML = `<div class="medal-face">❓</div>
            <div><b>${KH.t('Geheime medaille')}</b><small class="medal-tier">${KH.medalTiers[m.tier].label}</small>
            <p>${KH.t('Dit is een geheim. Probeer eens iets geks…')}</p><em>${KH.t('Nog niet behaald')}</em></div>`;
          return;
        }
        info.innerHTML = `<div class="medal-face">${m.icon}</div>
          <div><b>${m.name}</b><small class="medal-tier">${KH.medalTiers[m.tier].label}</small>
          <p>${m.desc}</p><em>${day ? KH.t('Behaald op dag {dag}', { dag: day }) : KH.t('Nog niet behaald')}</em></div>`;
      };
      // Uitleg wisselen met een korte vertraging (snel langs medailles schuiven flitst niet) en een zachte
      // fade: oude tekst vervaagt, nieuwe komt op. Weggaan wacht iets langer, zodat je naar de volgende kunt.
      let shown, infoTimer;
      const showInfo = (m, now) => {
        clearTimeout(infoTimer);
        if (now) { shown = m; fillInfo(m); info.offsetWidth; info.classList.remove('fading'); return; }
        infoTimer = setTimeout(() => {
          if (m === shown) { info.classList.remove('fading'); return; }
          info.classList.add('fading');
          infoTimer = setTimeout(() => {
            shown = m; fillInfo(m);
            info.offsetWidth; // eerst onzichtbaar neerzetten, dan pas laten opkomen
            info.classList.remove('fading');
          }, 180);
        }, m ? 120 : 350);
      };
      // Medailles voor dezelfde uitdaging (chain) hangen op één stapel: de beste bovenop, bij aanwijzen
      // klapt de stapel een stukje open. Een stapel staat op de plek van zijn beste medaille, en alles
      // staat achter elkaar: eerst brons, dan zilver, dan goud (zonder lege plekken ertussen).
      const groups = [];
      const byChain = {};
      for (const m of list) {
        if (!m.chain) { groups.push([m]); continue; }
        if (!byChain[m.chain]) groups.push(byChain[m.chain] = []);
        byChain[m.chain].push(m);
      }
      // Van een stapel zie je alleen wat je al hebt (de beste bovenop); heb je er nog geen, dan alleen de laagste.
      for (let k = 0; k < groups.length; k++) {
        const g = groups[k];
        if (g.length < 2) continue;
        g.sort((a, b) => order[a.tier] - order[b.tier]);
        const got = g.filter((m) => save.medals[m.id]);
        groups[k] = got.length ? got : [g[0]];
      }
      const top = (g) => order[g[g.length - 1].tier];
      groups.sort((a, b) => top(a) - top(b)); // stabiel: verder in de volgorde van de lijst
      for (const g of groups) {
        let holder = grid;
        if (g.length > 1) {
          holder = document.createElement('div');
          holder.className = 'medal-stack';
          holder.style.setProperty('--n', g.length);
          grid.appendChild(holder);
        }
        g.forEach((m, k) => {
        const day = save.medals[m.id];
        const el = document.createElement('button');
        el.type = 'button';
        el.className = `medal ${m.tier}` + (day ? ' got' : '');
        const hidden = m.secret && !day;
        el.setAttribute('aria-label', hidden ? KH.t('Geheime medaille') : m.name);
        el.innerHTML = `<span class="medal-ribbon"></span><span class="medal-face"><span>${hidden ? '❓' : m.icon}</span></span>`;
        el.onmouseenter = el.onfocus = () => showInfo(m);
        el.onmouseleave = () => showInfo(null);
        el.onclick = () => showInfo(m, true);
        if (g.length > 1) {
          const d = g.length - 1 - k; // 0 = bovenop (de beste)
          el.style.setProperty('--d', d);
          el.style.setProperty('--o', k - (g.length - 1) / 2); // plek als de stapel openklapt
          el.style.zIndex = k + 1;
        }
        holder.appendChild(el);
        });
      }
      showInfo(null, true);
      $('medal-sub').textContent = KH.t('{gehaald} van de {totaal}', { gehaald: got, totaal: list.length });
    },

    // ---------- Zwarte Markt ----------
    get marketOpen() { return popState.market; },
    openMarket() {
      popState.market = true;
      $('hint-paper').classList.remove('show');
      // net vrijgekomen spullen glinsteren deze keer (zolang de markt open is)
      this._marketNew = new Set(currentSave.marketNew || []);
      if (this._marketNew.size) handlers.marketSeen();
      this.renderMarket();
      throwIn('market');
      hyenaSay(null); // bij binnenkomst zegt hij iets
    },
    // markt helemaal open (klaar met invliegen, nog niet aan het weggaan): dan zie je niets van de werkplaats
    marketCovering() {
      const el = $('market');
      return popState.market && el.classList.contains('thrown') && !el.classList.contains('closing') && el.getAnimations().every((a) => a.playState !== 'running');
    },
    // Voorproefje van een vliegliedje (aanwijzen op de boekenplank): main.js speelt dan dat liedje in plaats van de grotmuziek.
    // Aanwijzen speelt meteen; pas even na het loslaten terug naar de grotmuziek, zodat je van boekje naar boekje
    // meteen naar het volgende liedje gaat (zonder tussendoor de grotmuziek).
    previewSong(id) {
      clearTimeout(this._previewT);
      if (!id && !popState.market) { this.songPreview = null; return; }
      if (id) { this.songPreview = id; return; } // aanwijzen: meteen dat liedje
      this._previewT = setTimeout(() => { this.songPreview = null; }, 500);
    },
    closeMarket() { clearTimeout(this._previewT); this.songPreview = null; this.closeAngleDesk(); popState.market = false; clearTimeout(hyena.fade); clearTimeout(hyena.idle); throwOut('market', () => popState.market); },
    renderMarket() {
      const save = currentSave;
      const grid = $('market-grid');
      grid.innerHTML = '';
      const say = (html) => hyenaSay(html, 4000); // reactie op kopen: kort in beeld
      // elk spul heeft zijn eigen maat en ligt een beetje anders op de plank
      // [maat, scheefstand in graden, ruimte ervóór (deel van de vrije ruimte op de plank)]: zo staat niets netjes in een rijtje
      const look = { geluk: [0.8, -12, 0.6], vacht: [1.05, 4, 2.2], stroomlijn: [0.6, -6, 0.5], tank: [1.25, 0, 1.6], bouwtekening: [0.85, -6, 0.9],
        magneet: [0.95, 14, 1.3], kop: [1.05, -4, 0.4], honing: [0.95, 6, 0.8], peper: [0.75, -18, 1.4], staart: [0.85, 0, 0.7],
        schanshoek: [1.6, 0, 2.4], info: [0.8, 8, 0.9], lont: [0.85, -10, 0.8], omega: [1.6, -4, 0.5], extrageluk: [0.8, -8, 1], extraknal: [0.85, 10, 0.9] };
      const after = { kop: 0.4, lont: 1.1, extraknal: 0.6 }; // ruimte achter het laatste spul op de plank
      // balk boven de kast: altijd je maanmunten; bij aanwijzen de rekensom  maanmunten − prijs = over
      const bar = $('mk-pricebar');
      const have = save.moon || 0;
      // vaste kaart: naam bovenaan, daaronder de som onder elkaar (zoals bij het geld in de werkplaats)
      if (!bar.dataset.built) {
        bar.innerHTML = `<div class="pb-name"></div>
          <div class="pb-line pb-have"><span class="pb-moon">🌙</span><b></b></div>
          <div class="pb-line pb-cost"><span class="pb-what"></span><b></b></div>
          <div class="pb-line pb-rest"><b></b></div>
          <div class="pb-foot"></div>`;
        bar.dataset.built = '1';
      }
      const part = (c) => bar.querySelector(c);
      part('.pb-have b').textContent = fmt(have);
      const idle = () => {
        bar.className = 'mk-pricebar';
        part('.pb-name').textContent = KH.t('Jouw maanmunten');
        part('.pb-foot').innerHTML = '';
      };
      idle();
      // twee grote planken in de kast, en een smal plankje linksboven (shelf: 'top') voor de nieuwste spullen
      // b.needs: nog niet vrijgekomen = op die plek staat een bordje 'uitverkocht' (er valt dus nog iets vrij te spelen)
      const inCabinet = KH.bonusShop.filter((b) => b.shelf !== 'top');
      // (onder de twee planken met spullen komt nog een plankje met vliegliedjes, zie onderaan)
      const perShelf = Math.ceil(inCabinet.length / 2);
      const topShelf = $('mk-topshelf');
      topShelf.innerHTML = '';
      let shelf = null;
      const space = (grow) => { const sp = document.createElement('span'); sp.className = 'mk-space'; sp.style.setProperty('--grow', grow); return sp; };
      [...inCabinet, ...KH.bonusShop.filter((b) => b.shelf === 'top')].forEach((b, i) => {
        if (b.shelf === 'top') shelf = topShelf;
        else if (i % perShelf === 0) { shelf = document.createElement('div'); shelf.className = 'mk-shelf'; grid.appendChild(shelf); }
        if (!KH.marketUnlocked(save, b)) {
          const sign = document.createElement('div');
          sign.className = 'mk-thing mk-soldout';
          sign.innerHTML = `<span class="mk-soldout-sign">${KH.t('Uitverkocht')}</span>`;
          const tell = () => hyenaSay(KH.t('Uitverkocht, vriend. Maar ik hoorde dat er in het IJspaleis iets moois ligt… Als iemand dat paleis nou eens sloopt. Hehehe.'), 0);
          const hide = () => { hyenaQuiet(); hyenaWait(); };
          if (!document.body.classList.contains('touch')) { sign.onmouseenter = tell; sign.onmouseleave = hide; }
          sign.onclick = tell;
          shelf.appendChild(space(look[b.id] ? look[b.id][2] : 1));
          shelf.appendChild(sign);
          if (after[b.id] != null) shelf.appendChild(space(after[b.id]));
          return;
        }
        const lvl = KH.bonusLevel(save, b.id), max = b.cost.length;
        const unlock = b.kind === 'unlock';
        const cost = b.cost[lvl];
        const [size, tilt, gap] = look[b.id] || [1, 0, 1];
        const el = document.createElement('div');
        el.className = 'mk-thing' + (lvl > 0 ? ' owned' : '') + (lvl >= max ? ' sold' : '') + (lvl > 0 && lvl < max ? ' can-up' : '')
          + (this._justBought === b.id ? ' just-bought' : '') + (this._marketNew && this._marketNew.has(b.id) && lvl === 0 ? ' is-new' : '');
        el.style.setProperty('--size', size);
        el.style.setProperty('--tilt', `${tilt}deg`);
        // elk niveau maakt het spul een stukje groter; aanwijzen laat zien hoe groot het na de volgende stap wordt
        if (!unlock) {
          // (samen hooguit 30% groter, ook als een spul meer dan drie niveaus heeft)
          const grow = 0.3 / max;
          el.style.setProperty('--lvl-size', 1 + grow * lvl);
          el.style.setProperty('--lvl-next', 1 + grow * Math.min(lvl + 1, max) + (lvl >= max ? 0.03 : 0));
        }

        let pips = '';
        if (!unlock) for (let k = 0; k < max; k++) pips += `<i class="${k < lvl ? 'on' : ''}"></i>`;
        const now = unlock ? (lvl ? b.owned : KH.t('Nog niet gekocht'))
          : (lvl ? KH.t('Nu {teken}{procent}% {wat}', { teken: b.sign, procent: KH.bonusSteps[lvl], wat: b.what }) : KH.t('Nog niet gekocht'))
            + (lvl < max ? ' · ' + KH.t('volgende: {teken}{procent}%', { teken: b.sign, procent: KH.bonusSteps[lvl + 1] }) : ' · ' + KH.t('meer heb ik niet'));
        // het voorwerp zelf: klik = kopen (of bij de Schansmachine: de tekentafel openen)
        const thing = document.createElement('button');
        thing.className = 'mk-item';
        if (MARKET_ART[b.id]) { thing.innerHTML = MARKET_ART[b.id]; thing.classList.add('art'); }
        else thing.textContent = b.icon;
        thing.setAttribute('aria-label', b.name);
        el.appendChild(thing);
        // al gekocht maar nog niet op het hoogste niveau: pijltje 'kan nog beter' (bij aanwijzen)
        if (lvl > 0 && lvl < max) {
          const up = document.createElement('span');
          up.className = 'mk-up';
          up.textContent = '▲ ' + KH.t('niveau {n}', { n: lvl + 1 });
          el.appendChild(up);
        }

        // prijsbalk boven de kast: wat kost dit (alleen tijdens aanwijzen)
        const poor = lvl < max && (save.moon || 0) < cost;
        const show = () => {
          hyenaSay(`<b>${b.name}.</b> ${b.desc} <span class="market-now">${now}</span>`, 0); // blijft staan zolang je hem aanwijst
          let foot = '';
          if (lvl >= max) {
            bar.className = 'mk-pricebar owned';
            foot = `<span class="pb-done">${b.name}: ${b.id === 'schanshoek' ? (isTouch() ? KH.t('van jou · tik om aan te passen') : KH.t('van jou · klik om aan te passen')) : KH.t('van jou')}</span>`;
          } else {
            const rest = have - cost;
            part('.pb-what').textContent = b.name;
            part('.pb-cost b').textContent = `− ${fmt(cost)}`;
            part('.pb-rest b').textContent = `= ${fmt(rest)}`;
            bar.className = 'mk-pricebar active' + (rest < 0 ? ' neg' : '');
          }
          part('.pb-foot').innerHTML = foot;
        };
        // loslaten: wolkje vervaagt, en over 3 seconden zegt hij misschien weer iets
        const hide = () => { idle(); hyenaQuiet(); hyenaWait(); };
        const touch = document.body.classList.contains('touch');
        if (!touch) { el.onmouseenter = show; el.onmouseleave = hide; thing.onfocus = show; thing.onblur = hide; }
        thing.title = lvl >= max ? b.name : `${b.name} · 🌙 ${cost}`;
        const buy = () => {
          if (b.id === 'schanshoek' && lvl > 0) return this.openAngleDesk();
          if (lvl >= max) return say(KH.t('Dat heb je al, vriend. Meer heb ik er niet van.'));
          if ((save.moon || 0) < cost) return say(KH.t('Daar heb je niet genoeg maanmunten voor. Kost <b>🌙 {prijs}</b>. Kom terug met meer medailles.', { prijs: cost }));
          this._justBought = b.id; // de kast wordt opnieuw opgebouwd: dan dit spul even laten oplichten
          clearTimeout(this._boughtTimer);
          this._boughtTimer = setTimeout(() => { this._justBought = null; }, 50);
          if (!handlers.buyBonus(b.id)) return;
          say(KH.t(['Hehehe. Goede keus.', 'Niks tegen niemand zeggen, hè?', 'Pak aan. En je hebt mij nooit gezien.'][(i + lvl) % 3]));
          if (b.id === 'schanshoek') this.openAngleDesk();
        };
        // telefoon: aantikken = bekijken (de hyena vertelt erover, de prijsbalk rekent), daarna Koop of Annuleer
        const pick = () => {
          if (lvl >= max && b.id === 'schanshoek') return this.openAngleDesk();
          show();
          if (lvl >= max) return;
          part('.pb-foot').innerHTML = `<button class="pb-buy">${KH.t('Koop')}</button><button class="pb-cancel">${KH.t('Annuleer')}</button>`;
          part('.pb-buy').onclick = (e) => { e.stopPropagation(); idle(); buy(); };
          part('.pb-cancel').onclick = (e) => { e.stopPropagation(); hide(); };
        };
        thing.onclick = touch ? pick : buy;
        shelf.appendChild(space(gap));
        shelf.appendChild(el);
        if (after[b.id] != null) shelf.appendChild(space(after[b.id]));
      });

      // onderste plank: vliegliedjes, als boekjes naast elkaar. Klik = kopen, of (als hij van jou is) kiezen.
      const books = document.createElement('div');
      books.className = 'mk-shelf mk-books';
      grid.appendChild(books);
      const touch = document.body.classList.contains('touch');
      KH.songs.forEach((song, i) => {
        const mine = save.songs.includes(song.id), on = KH.song(save) === song;
        // het vakje staat stil en vangt de muis; alleen het boekje erin komt omhoog (anders schuift het onder je muis vandaan)
        const slot = document.createElement('div');
        slot.className = 'mk-bookslot';
        const bk = document.createElement('button');
        slot.appendChild(bk);
        bk.className = 'mk-book' + (mine ? ' owned' : '') + (on ? ' on' : '') + (this._justBought === 'song-' + song.id ? ' just-bought' : '');
        bk.style.setProperty('--book', song.color);
        bk.style.setProperty('--tilt', `${[0, -1.5, 1, 0, -1, 1.5, 0][i % 7]}deg`);
        bk.style.setProperty('--h', [1, 0.96, 1.02, 0.98, 1, 0.95, 1.03][i % 7]);
        bk.setAttribute('aria-label', song.name);
        bk.innerHTML = `<span>${song.name.toUpperCase()}</span>`;
        const now = on ? KH.t('Speelt nu tijdens het vliegen.') : mine ? (touch ? KH.t('Van jou · tik om te kiezen') : KH.t('Van jou · klik om te kiezen')) : KH.t('Nog niet gekocht');
        const show = () => {
          this.previewSong(song.id); // even een stukje laten horen
          hyenaSay(`<b>${song.name}.</b> ${song.desc} <span class="market-now">${now}</span>`, 0);
          if (mine) {
            bar.className = 'mk-pricebar owned';
            part('.pb-foot').innerHTML = `<span class="pb-done">${song.name}: ${on ? KH.t('speelt tijdens het vliegen') : KH.t('van jou')}</span>`;
          } else {
            const rest = have - song.cost;
            part('.pb-what').textContent = song.name;
            part('.pb-cost b').textContent = `− ${fmt(song.cost)}`;
            part('.pb-rest b').textContent = `= ${fmt(rest)}`;
            bar.className = 'mk-pricebar active' + (rest < 0 ? ' neg' : '');
            part('.pb-foot').innerHTML = '';
          }
        };
        const hide = () => { this.previewSong(null); idle(); hyenaQuiet(); hyenaWait(); };
        if (!touch) { slot.onmouseenter = show; slot.onmouseleave = hide; bk.onfocus = show; bk.onblur = hide; }
        bk.title = mine ? song.name : `${song.name} · 🌙 ${song.cost}`;
        const buy = () => {
          if (mine) {
            if (!on) { handlers.pickSong(song.id); say(KH.t('{naam} dus. Goed voor de oren.', { naam: song.name })); }
            return;
          }
          if ((save.moon || 0) < song.cost) return say(KH.t('Daar heb je niet genoeg maanmunten voor. Kost <b>🌙 {prijs}</b>. Kom terug met meer medailles.', { prijs: song.cost }));
          this._justBought = 'song-' + song.id;
          clearTimeout(this._boughtTimer);
          this._boughtTimer = setTimeout(() => { this._justBought = null; }, 50);
          if (!handlers.buySong(song.id)) return;
          say(KH.t('Hehehe. Lekker deuntje, hè? Die hoor je voortaan tijdens het vliegen.'));
        };
        const pick = () => {
          show();
          if (mine) return buy();
          part('.pb-foot').innerHTML = `<button class="pb-buy">${KH.t('Koop')}</button><button class="pb-cancel">${KH.t('Annuleer')}</button>`;
          part('.pb-buy').onclick = (e) => { e.stopPropagation(); idle(); buy(); };
          part('.pb-cancel').onclick = (e) => { e.stopPropagation(); hide(); };
        };
        bk.onclick = touch ? pick : buy;
        books.appendChild(slot);
      });
    },

    // ---------- Schansmachine: tekentafel voor de schanshoek ----------
    openAngleDesk() {
      const save = currentSave;
      const [lo, hi] = KH.rampAngleRange;
      const range = $('angle-range');
      range.min = lo; range.max = hi; range.step = 1;
      range.value = KH.rampAngleOf(save);
      this.drawAngle(+range.value);
      $('mk-desk').classList.add('open');
      sfx('papierIn');
      $('mk-desk').setAttribute('aria-hidden', 'false');
      this.angleDeskOpen = true;
    },
    closeAngleDesk() {
      if (this.angleDeskOpen) sfx('papierUit');
      $('mk-desk').classList.remove('open');
      $('mk-desk').setAttribute('aria-hidden', 'true');
      this.angleDeskOpen = false;
    },
    // Krijttekening van het blok met de kom die omhoog krult tot de gekozen hoek, plus een pijl voor de afsprong.
    drawAngle(deg) {
      const C = KH.config, x0 = 30, arrow = 60; // blok staat op de grondlijn (y = base + 30)
      const [lo, hi] = KH.rampAngleRange;
      // Hoe ver zakt de kom bij de laagste hoek (rand omlaag)? Dan ligt het blok zoveel hoger, zodat de rand
      // nooit onder de grondlijn komt (net als op de echte schans) en er niets verspringt bij het schuiven.
      let base = 130;
      const shape = (d) => {
        const a = (d * Math.PI) / 180, n = 40, pts = [[0, 0]];
        let x = 0, y = 0;
        for (let i = 1; i <= n; i++) {
          const th = a * Math.pow((i - 0.5) / n, C.rampCurl);
          x += Math.cos(th) / n; y += Math.sin(th) / n;
          pts.push([x, y]);
        }
        const sc = 210 / x;
        const P = pts.map(([px, py]) => [x0 + px * sc, base - 40 - py * sc]);
        const [ex, ey] = P[P.length - 1];
        return { a, P, ex, ey, ax: ex + Math.cos(a) * arrow, ay: ey - Math.sin(a) * arrow };
      };
      const low = shape(lo);
      const sinkPx = Math.max(0, Math.max(low.ey, low.ay) - (base + 18));
      base -= sinkPx; // blok hoger, grondlijn blijft op base + 30 + sinkPx
      const ground = base + 30 + sinkPx;
      // het tekenvlak is zo hoog als nodig bij de steilste hoek: dan valt de pijl er nooit buiten en verspringt er niets
      const steep = shape(hi);
      const top = Math.min(steep.ay, steep.ey - 46) - 14, bottom = ground + 10;
      const svg = $('angle-svg');
      svg.setAttribute('viewBox', `0 ${top.toFixed(1)} 340 ${(bottom - top).toFixed(1)}`);
      const { a, P, ex, ey, ax, ay } = shape(deg);
      const curve = P.map(([px, py]) => `L${px.toFixed(1)} ${py.toFixed(1)}`).join(' ');
      const head = (k) => `${(ax - Math.cos(a + k) * 12).toFixed(1)} ${(ay + Math.sin(a + k) * 12).toFixed(1)}`;
      svg.innerHTML = `
        <path class="chalk" d="M${x0} ${ground} ${curve} L${ex.toFixed(1)} ${ground}"/>
        <path class="chalk thin" d="M10 ${ground} L330 ${ground}"/>
        <path class="chalk thin" d="M${ex.toFixed(1)} ${ey.toFixed(1)} L${(ex + 70).toFixed(1)} ${ey.toFixed(1)}" stroke-dasharray="5 6"/>
        <path class="chalk thin" d="M${(ex + 46).toFixed(1)} ${ey.toFixed(1)} A46 46 0 0 ${a < 0 ? 1 : 0} ${(ex + Math.cos(a) * 46).toFixed(1)} ${(ey - Math.sin(a) * 46).toFixed(1)}"/>
        <path class="chalk arrow" d="M${ex.toFixed(1)} ${ey.toFixed(1)} L${ax.toFixed(1)} ${ay.toFixed(1)} M${head(0.5)} L${ax.toFixed(1)} ${ay.toFixed(1)} L${head(-0.5)}"/>`;
      $('angle-val').textContent = `${deg}°`;
      $('angle-std').classList.toggle('on', deg === KH.config.rampAngle);
    },

    // ---------- vliegplan: obstakels van vandaag ----------
    renderPlan(save) {
      $('plan-day').textContent = save.day;
      const list = $('plan-list');
      list.innerHTML = '';
      for (const ob of KH.obstacles) {
        if (!KH.obstacleOnPlan(save, ob)) continue; // geheim obstakel: nog niet op de lijst
        const times = (save.timesBroken && save.timesBroken[ob.id]) || 0;
        const seen = KH.obstacleSeen(save, ob); // nog nooit tegengekomen: zwart bolletje en ???
        const li = document.createElement('li');
        li.className = times ? 'done' : seen ? '' : 'unknown';
        li.appendChild(KH.obstacleIcon(ob, 46));
        li.insertAdjacentHTML('beforeend', `<b class="plan-ob hand">${seen ? ob.name : '???'}</b>
          <span class="plan-note">${times ? KH.t('al {n}× gesloopt', { n: times }) : ''}</span>`);
        list.appendChild(li);
      }
      // raket en vlieger die bij elkaar passen: een combo (js/extras.js)
      let combo = $('plan-combo');
      if (!combo) { combo = document.createElement('p'); combo.id = 'plan-combo'; combo.className = 'plan-combo hand'; list.parentNode.insertBefore(combo, list); }
      const k = KH.comboFor(save);
      combo.hidden = !k;
      combo.innerHTML = k ? KH.t('✨ Combo: <b>{naam}</b>! {raket} en {vlieger} passen bij elkaar: {n}% extra duw en een eigen spoor.',
        { naam: k.name, raket: KH.item('rocket', k.rocket).name, vlieger: KH.item('wings', k.wings).name, n: Math.round(KH.comboBoost * 100) }) : '';
      // voorbij de vulkaan (of na de finale, js/finale.js): de grote race. Wie staat er op nummer één, en hoe ver moet jij nog?
      let race = $('plan-race');
      if (!race) { race = document.createElement('p'); race.id = 'plan-race'; race.className = 'plan-combo plan-race hand'; list.parentNode.insertBefore(race, list); }
      race.hidden = true;
      if (KH.raceKnown(save)) {
        const fill = () => {
          const first = KH.rivals.others(save)[0], mine = KH.rivals.myRank(save);
          const rec = Math.round((save.records && save.records.distance) || 0);
          const fmt = (n) => Math.round(n).toLocaleString(KH.locale);
          const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
          if (mine === 1) race.innerHTML = KH.t('🏁 De grote race: <b>jij</b> staat op nummer één! Hou ze maar achter je.');
          else if (first && first.value > rec) race.innerHTML = KH.t('🏁 De grote race: nummer één is <b>{naam}</b> met {afstand} m. Jij kwam tot {jij} m.', { naam: esc(first.name), afstand: fmt(first.value), jij: fmt(rec) });
          else if (first) race.innerHTML = save.board ? KH.t('🏁 De grote race: jij vloog verder dan iedereen! Zo meteen sta je op nummer één.')
            : KH.t('🏁 De grote race: jij vloog verder dan iedereen! Doe mee met de ranglijst, dan sta je op nummer één.');
          race.hidden = !first && mine !== 1;
        };
        if (KH.rivals.top) fill();
        KH.rivals.refresh().then(fill);
      }
      // schemer en nacht (js/daynight.js): bij je eerste vlucht in de schemer of het donker, en daarna altijd,
      // een plakbriefje dat je het uit kunt zetten met de knop rechtsboven (weg als het al uit staat, of met het kruisje)
      const phase = KH.daylight().phase;
      if (phase !== 'dag') save.darkSeen = true;
      const dark = $('plan-dark-note');
      $('plan-dark-text').textContent = phase === 'nacht' ? KH.t('🌙 Het is nacht, dus Leeuwtje vliegt in het donker. Liever altijd overdag? Klik rechtsboven op de knop 🌗.')
        : phase === 'schemer' ? KH.t('🌇 Het is schemer, dus Leeuwtje vliegt in het avondrood. Liever altijd overdag? Klik rechtsboven op de knop 🌗.')
          : KH.t('🌗 \'s Avonds wordt het schemer en \'s nachts donker, net als echt. Liever altijd overdag? Klik rechtsboven op de knop 🌗.');
      dark.classList.toggle('hidden', !save.darkSeen || !!save.darkNoteHidden || KH.dayNight.alwaysDay);
      dark.classList.remove('asking');
      // ranglijst (js/leaderboard.js): plakbriefje als dit spel nog niet meedoet
      // (met het kruisje kun je hem voorgoed weghalen: save.boardNoteHidden)
      const note = $('plan-board-note');
      note.classList.toggle('hidden', !(KH.board && KH.board.enabled) || !!save.board || !!save.boardNoteHidden);
      note.classList.remove('asking');
    },

    // ---------- catalogus: één soort, vier items per opengeslagen boek ----------
    openCatalog(cat, secKey) {
      sfx('papierIn');
      catalogState.open = true;
      catalogState.cat = cat;
      catalogState.only = secKey || null;
      const eq = secKey ? currentSave.extra[secKey] : currentSave.equipped[cat];
      catalogState.page = Math.max(0, openSpreads().findIndex((sp) => sp.cells.some((it) => it && it.id === eq)));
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
      if (catalogState.open) sfx('papierUit');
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
      const pages = openSpreads().length;
      if (pages < 2) return;
      const next = catalogState.page + dir;
      if (next < 0 || next >= pages) return; // niet rondlopen: eerste en laatste pagina blijven duidelijk
      catalogState.page = next;
      pageFlip(dir, () => this.renderCatalog());
    },
    // Naar de eerste bladzijde van een soort springen (tabjes bovenaan het boekje)
    goSection(key) {
      const next = openSpreads().findIndex((sp) => sp.sec.key === key);
      if (next < 0 || next === catalogState.page) return;
      const dir = next > catalogState.page ? 1 : -1;
      catalogState.page = next;
      pageFlip(dir, () => this.renderCatalog());
    },

    renderCatalog() {
      const save = currentSave;
      const { cat, page } = catalogState;
      const c = KH.catalog[cat];
      const spreads = openSpreads();
      const sp = spreads[page] || spreads[0];
      const sec = sp.sec;
      const pages = spreads.length;
      $('cat-prev').style.visibility = page > 0 ? 'visible' : 'hidden';
      $('cat-next').style.visibility = page < pages - 1 ? 'visible' : 'hidden';
      // tabjes per soort bovenop het boekje
      const tabs = $('cat-tabs');
      tabs.innerHTML = '';
      if (c.sections) {
        for (const s2 of c.sections.filter((x) => !catalogState.only || x.key === catalogState.only)) {
          const b = document.createElement('button');
          b.className = 'cat-tab' + (s2.key === sec.key ? ' active' : '');
          b.style.setProperty('--kc', s2.color);
          b.textContent = `${s2.icon} ${s2.label}`;
          b.title = s2.desc;
          b.onclick = () => this.goSection(s2.key);
          tabs.appendChild(b);
        }
      }
      const cells = sp.cells;
      [[$('cat-left'), cells.slice(0, 2)], [$('cat-right'), cells.slice(2, 4)]].forEach(([el, pair], side) => {
        el.innerHTML = '';
        el.style.setProperty('--kc', sec.color || '#3e3328');
        // titel van de catalogus bovenaan elke bladzijde, met paginanummer
        const head = document.createElement('div');
        head.className = 'page-head';
        const title = side === 0 ? c.label : '';
        head.innerHTML = `<span>${title}</span><small>${KH.t('blz. {n}', { n: page * 2 + side + 1 })}</small>`; // titel alleen links
        el.appendChild(head);
        for (const cell of pair) {
          if (cell === null) continue;
          if (cell !== 'desc') { el.appendChild(this.itemCard(cat, cell)); continue; }
          // uitleg van de soort, zonder rand, op de plek van het eerste item
          const d = document.createElement('div');
          d.className = 'sec-desc';
          d.innerHTML = `<b class="sec-desc-title">${sec.icon} ${sec.label}</b><p>${sec.desc}</p>${sec.how ? `<p class="sec-how">${sec.how}</p>` : ''}${c.note ? `<p class="sec-note">${c.note}</p>` : ''}`;
          el.appendChild(d);
        }
      });
    },

    itemCard(cat, it) {
      const save = currentSave;
      const c = KH.catalog[cat];
      const card = document.createElement('div');
      card.className = 'item-card' + (it.omega ? ' omega' : it.moon ? ' moon' : '');
      const owned = save.owned[cat].includes(it.id);
      // via het bonusbriefje geopend: je kiest hier alleen wat er in het extra vakje gaat
      const extraMode = cat === 'payload' && !!catalogState.only;
      const equipped = extraMode ? save.extra[it.kind] === it.id : save.equipped[cat] === it.id;
      // zit hij in een extra vakje, dan kun je hem in de gewone catalogus niet ook als gewone lading kiezen
      const inExtra = !extraMode && cat === 'payload' && !!KH.extraPayload(save, it.kind) && save.extra[it.kind] === it.id;
      if (equipped) card.classList.add('is-equipped');
      if (!owned && save.money < it.cost) card.classList.add('too-expensive');

      const canvas = document.createElement('canvas');
      canvas.className = 'item-pic';
      canvas.dataset.cat = cat;
      canvas.dataset.id = it.id;
      card.appendChild(canvas);
      // Geheime hint: past dit spul bij de vlieger of raket die je nu aanhebt (een raketcombo), dan glinstert het af en toe
      const partner = cat === 'rocket' ? 'wings' : cat === 'wings' ? 'rocket' : null;
      if (partner && !equipped && KH.combos.some((k) => k[cat] === it.id && k[partner] === save.equipped[partner])) {
        card.classList.add('combo-hint');
        const tw = document.createElement('span');
        tw.className = 'combo-twinkle';
        tw.innerHTML = '<i></i><i></i><i></i>';
        card.appendChild(tw);
      }

      const body = document.createElement('div');
      body.className = 'item-body';
      body.innerHTML = `<h3>${it.name}</h3>${kindBadge(cat, it)}`;
      // lading: in gewone woorden wat hij doet (in plaats van balkjes)
      body.innerHTML += cat === 'payload' ? payloadInfo(it) : statBars(cat, it);
      if (cat === 'wings' && it.look.type !== 'none') body.innerHTML += `<p class="pl-info">💨 ${KH.t('Topsnelheid: <b>{snelheid} km/u</b>', { snelheid: it.top })}</p>`;
      const foot = document.createElement('div');
      foot.className = 'item-foot';
      const btn = document.createElement('button');
      const base = c.items[0].id; // "geen …" / "alleen je buik": dat draag je als je iets afdoet
      if (extraMode) {
        // extra vakje: zelfde knoppen, maar dan voor het vakje
        const put = (id) => handlers.equipExtra(it.kind, id);
        if (equipped) {
          foot.innerHTML = `<span class="cat-status">✔ ${KH.t('In je extra vakje')}</span>`;
          btn.textContent = KH.t('Eruit halen');
          btn.onclick = () => put(null);
        } else if (owned) {
          foot.innerHTML = `<span class="cat-status">${save.equipped[cat] === it.id ? KH.t('Nu je gewone lading') : KH.t('In bezit')}</span>`;
          btn.textContent = KH.t('Als extra');
          btn.onclick = () => put(it.id);
        } else {
          foot.innerHTML = `<span class="cat-price">🪙 ${fmt(it.cost)}</span>`;
          btn.textContent = save.money >= it.cost ? KH.t('Kopen') : KH.t('Te duur');
          btn.disabled = save.money < it.cost;
          btn.onclick = () => handlers.buyItem(cat, it.id, true);
        }
        foot.appendChild(btn);
      } else if (inExtra) {
        foot.innerHTML = `<span class="cat-status">🎒 ${KH.t('In je extra vakje')}</span>`;
        card.classList.add('in-extra');
      } else if (equipped) {
        foot.innerHTML = `<span class="cat-status">✔ ${KH.t('Uitgerust')}</span>`;
        if (it.id !== base) {
          btn.textContent = KH.t('Afdoen');
          btn.onclick = () => handlers.equip(cat, base);
          foot.appendChild(btn);
        }
      } else if (owned) {
        foot.innerHTML = `<span class="cat-status">${KH.t('In bezit')}</span>`;
        btn.textContent = KH.t('Uitrusten');
        btn.onclick = () => handlers.equip(cat, it.id);
        foot.appendChild(btn);
      } else {
        foot.innerHTML = `<span class="cat-price">🪙 ${fmt(it.cost)}</span>`;
        btn.textContent = save.money >= it.cost ? KH.t('Kopen') : KH.t('Te duur');
        btn.disabled = save.money < it.cost;
        btn.onclick = () => handlers.buyItem(cat, it.id);
        foot.appendChild(btn);
      }
      body.appendChild(foot);
      if (!owned && save.money < it.cost) {
        // schuin rood stempel over de hele kaart
        const stamp = document.createElement('span');
        stamp.className = 'too-much-stamp';
        stamp.textContent = KH.t('Te duur');
        card.appendChild(stamp);
      }
      card.title = it.desc + (inExtra ? ' ' + KH.t('(zit in je extra vakje; kies het daar)') : '') + (owned && !inExtra && it.id !== base ? ' ' + (extraMode ? (equipped ? KH.t('(klik om uit je extra vakje te halen)') : KH.t('(klik om in je extra vakje te stoppen)'))
        : (equipped ? KH.t('(klik om af te doen)') : KH.t('(klik om uit te rusten)'))) : '');
      // Klik op de kaart zelf: uitrusten, of nog eens klikken om weer af te doen
      if (owned && !inExtra) {
        card.classList.add('clickable');
        card.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          if (extraMode) return handlers.equipExtra(it.kind, equipped ? null : it.id);
          if (equipped) { if (it.id !== base) handlers.equip(cat, base); }
          else handlers.equip(cat, it.id);
        });
      }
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
      $('res-title').textContent = res.stuckIn === 'moon' ? KH.t('Leeuwtje is op de maan geland!') : res.stuckIn === 'dig' ? KH.t('Leeuwtje heeft zich ingegraven!') : res.stuckIn === 'ground' ? KH.t('Au! Leeuwtje zit vast in de grond…') : res.crashed ? KH.t('Au! Leeuwtje botste…') : pickCheer(res.distance);
      const lines = $('res-lines');
      lines.innerHTML = '';
      $('res-ms-lines').innerHTML = '';
      const steps = [], msSteps = [];
      const hasMs = res.lines.some((l) => l.milestone);
      $('res-milestones').style.display = 'none'; // mijlpalen komen pas bij de tweede stap (zie showExtras)
      for (const l of res.lines) {
        const row = document.createElement('div');
        row.className = 'res-line' + (l.key ? ' bar-' + l.key : '') + (l.stars ? ' res-starline' : '');
        const hasValue = l.value !== undefined;
        // balkje: hoe dicht je bij je record zit
        // (snelheid staat in het record als m/s, de regel toont km/u)
        const recVal = l.key === 'speed' ? KH.kmh(save.records.speed || 0) : save.records[l.key] || 0;
        const rec = l.key === 'coins' ? Math.max(l.value, 10) : Math.max(1, recVal, l.value);
        row.innerHTML = hasValue
          ? `<span class="res-label">${l.label}</span><span class="res-bar"><i></i><b class="res-val">0</b></span><span class="res-coins">🪙 0</span>`
          : `<span class="res-label res-wide">${l.label}</span><span class="res-coins">🪙 0</span>`;
        (l.milestone ? $('res-ms-lines') : lines).appendChild(row);
        (l.milestone ? msSteps : steps).push({ row, value: l.value || 0, unit: l.unit || '', fill: hasValue ? Math.min(1, l.value / rec) : 0, amount: l.amount, stars: l.stars, hasValue });
      }
      $('res-total').textContent = '🪙 0';
      $('res-total-row').classList.remove('shown');
      // nieuwe records op een eigen papiertje rechts; andere meldingen (schade) onder het totaal
      // main.js maakt 'Nieuw record: …' (vertaald via KH.t('Nieuw record: {wat}')): het voorvoegsel eraf halen
      const recPrefixes = [...new Set([KH.t('Nieuw record: {wat}', { wat: '' }), 'Nieuw record: '])];
      const recPrefix = (r) => recPrefixes.find((p) => r.startsWith(p));
      const recs = newRecords.filter(recPrefix).map((r) => r.slice(recPrefix(r).length));
      const notes = newRecords.filter((r) => !recPrefix(r));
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
      // Twee stappen als er iets bijzonders is: eerst de gewone regels, dan (spatie) records, mijlpalen en medailles.
      this._msSteps = msSteps;
      this._hasMs = hasMs;
      this._fullTotal = res.total;
      this._hasExtras = hasMs || recs.length > 0 || newMedals.length > 0;
      this._resStage = 'anim';
      const base = steps.reduce((t, st) => t + st.amount, 0);
      this.playResults(steps, base);
    },
    // totaal laten optellen van 'from' naar 'to'
    animateTotal(from, to) {
      const row = $('res-total-row'), el = $('res-total');
      const t0 = performance.now();
      cancelAnimationFrame(this._totRaf);
      const run = (now) => {
        const k = Math.min(1, (now - t0) / 700);
        el.textContent = `🪙 ${fmt(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))))}`;
        if (k < 1) this._totRaf = requestAnimationFrame(run);
        else row.animate([{ transform: 'scale(1.12) rotate(-1deg)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
      };
      this._totRaf = requestAnimationFrame(run);
      clearTimeout(this._totTimer);
      this._totTimer = setTimeout(() => { el.textContent = `🪙 ${fmt(to)}`; }, 900);
    },
    // Tweede stap: records, mijlpalen en medailles erbij; daarna pas verder
    showExtras() {
      if (this._resStage !== 'lines') return;
      this._resStage = 'extras';
      clearTimeout(this._extrasTimer);
      if (this._hasMs) {
        $('res-milestones').style.display = '';
        $('res-milestones').animate([{ opacity: 0, transform: 'scale(0.9)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'ease-out' });
        for (const st of this._msSteps) {
          st.row.classList.add('shown');
          st.row.querySelector('.res-coins').textContent = st.stars ? `⭐ ${fmt(st.stars)}` : `🪙 ${fmt(st.amount)}`;
        }
      }
      $('res-records').classList.add('shown');
      $('res-medals').classList.add('shown');
      sfx($('res-medals').classList.contains('has') ? 'medaille' : 'fanfare');
      if (this._fullTotal !== this._resTotal) this.animateTotal(this._resTotal, this._fullTotal);
      const btn = $('btn-continue');
      btn.classList.remove('shown');
      btn.textContent = KH.t('Naar de werkplaats');
      // even wachten, zodat je niet per ongeluk meteen doorklikt
      this._leaveAt = performance.now() + 900;
      setTimeout(() => { if (this._resStage === 'extras') btn.classList.add('shown'); }, 900);
    },
    get resultsStage() { return this._resStage; },
    get resultsCanLeave() { return this._resStage === 'done' || (this._resStage === 'extras' && performance.now() >= (this._leaveAt || 0)); },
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
        st.row.querySelector('.res-coins').textContent = st.stars ? `⭐ ${fmt(Math.round(st.stars * k))}` : `🪙 ${fmt(Math.round(st.amount * k))}`;
      };
      const tick = (now) => {
        steps.forEach((st, i) => {
          const start = t0 + i * (ROW + GAP);
          if (now < start) return;
          if (!st.sounded) { st.sounded = true; sfx('regel'); }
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
        st.row.querySelector('.res-coins').textContent = st.stars ? `⭐ ${fmt(st.stars)}` : `🪙 ${fmt(st.amount)}`;
      }
      $('res-total-row').classList.add('shown');
      sfx('tel');
      // het totaal telt nog even snel op: de verrassing
      this.animateTotal(0, total);
      $('res-notes').classList.add('shown');
      const btn = $('btn-continue');
      if (this._hasExtras) {
        // spatie-stop: eerst records/mijlpalen bekijken (komt ook vanzelf na een tel)
        this._resStage = 'lines';
        btn.textContent = KH.t('Records en mijlpalen') + ' ▸';
        btn.classList.add('shown');
        clearTimeout(this._extrasTimer);
        this._extrasTimer = setTimeout(() => this.showExtras(), 1600);
      } else {
        this._resStage = 'done';
        btn.textContent = KH.t('Naar de werkplaats');
        btn.classList.add('shown');
      }
    },
    get resultsDone() { return this._resDone !== false; },
  };

  // ranglijst-briefje op het vliegplan: kruisje → "niet meer zien?" → ja (voorgoed weg) of nee (blijft hangen)
  $('plan-board-x').onclick = () => $('plan-board-note').classList.add('asking');
  $('plan-board-no').onclick = () => $('plan-board-note').classList.remove('asking');
  $('plan-board-yes').onclick = () => { $('plan-board-note').classList.add('hidden'); handlers.hideBoardNote(); };
  // dag-en-nacht-briefje: net zo
  $('plan-dark-x').onclick = () => $('plan-dark-note').classList.add('asking');
  $('plan-dark-no').onclick = () => $('plan-dark-note').classList.remove('asking');
  $('plan-dark-yes').onclick = () => { $('plan-dark-note').classList.add('hidden'); handlers.hideDarkNote(); };
  $('cat-close').onclick = () => KH.ui.closeCatalog();
  $('btn-milestones').onclick = () => KH.ui.openBoard();
  $('board-close').onclick = () => KH.ui.closeBoard();
  $('btn-medals').onclick = () => KH.ui.openMedals();
  $('medals-close').onclick = () => KH.ui.closeMedals();
  $('medals').addEventListener('click', (e) => { if (e.target.id === 'medals') KH.ui.closeMedals(); });
  $('btn-market').onclick = () => KH.ui.openMarket();
  $('market-close').onclick = () => KH.ui.closeMarket();
  $('angle-range').oninput = (e) => { const d = +e.target.value; sfx('hoek'); KH.ui.drawAngle(d); handlers.setRampAngle(d); };
  $('angle-reset').onclick = () => { const d = KH.config.rampAngle; $('angle-range').value = d; KH.ui.drawAngle(d); handlers.setRampAngle(d); };
  $('angle-done').onclick = () => KH.ui.closeAngleDesk();
  $('market').addEventListener('click', (e) => { if (e.target.id === 'market') KH.ui.closeMarket(); });
  $('board').addEventListener('click', (e) => { if (e.target.id === 'board') KH.ui.closeBoard(); });
  setupHints();
  $('cat-prev').onclick = () => KH.ui.turnPage(-1);
  $('cat-next').onclick = () => KH.ui.turnPage(1);
  // telefoon: met je vinger over het boekje vegen = bladeren (naar links vegen = volgende bladzijde)
  {
    let sx = null, sy = 0;
    const pages = document.querySelector('#catalog .book-pages');
    pages.addEventListener('touchstart', (e) => { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
    pages.addEventListener('touchend', (e) => {
      if (sx === null) return;
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) KH.ui.turnPage(dx < 0 ? 1 : -1);
    }, { passive: true });
  }
  $('catalog').addEventListener('click', (e) => { if (e.target.id === 'catalog') KH.ui.closeCatalog(); });

  function pickCheer(d) {
    if (d < 30) return KH.t('Een klein sprongetje!');
    if (d < 150) return KH.t('Leeuwtje vloog!');
    if (d < 500) return KH.t('Wat een vlucht!');
    if (d < 1500) return KH.t('Leeuwtje is een echte vlieger!');
    return KH.t('De hele savanne kijkt omhoog!');
  }
})();
