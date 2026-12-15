// Telefoon en tablet: alles wat nodig is om met je vingers te spelen.
// - Staand (portret): een briefje "draai je telefoon", want het spel is breed.
// - Liggend: tijdens het vliegen knoppen op het scherm (kantelen, raket, lading, pauze); die doen precies
//   hetzelfde als de toetsen (ze zetten dezelfde toetsen in KH.input aan en uit).
// - Het spel is ontworpen voor een groot scherm: liggend doet de pagina alsof het scherm minstens 1280 × 760 is,
//   en de browser verkleint dan alles in één keer (meta viewport). Zo blijft alles in verhouding.
// Alleen voor aanraakschermen (grove aanwijzer); met een muis verandert er niets.
(function () {
  const touch = window.matchMedia('(pointer: coarse)');
  const DESIGN_W = 1280, DESIGN_H = 760; // ontwerpmaat van de schermen
  const meta = document.querySelector('meta[name=viewport]');

  function applyZoom() {
    const on = touch.matches;
    if (document.body) document.body.classList.toggle('touch', on);
    if (!on || !meta) return;
    const long = Math.max(screen.width, screen.height), short = Math.min(screen.width, screen.height);
    const landscape = window.matchMedia('(orientation: landscape)').matches;
    // liggend: zo breed dat zowel de breedte als de hoogte van het ontwerp past; staand: gewoon (dan staat er 'draai je telefoon')
    const w = landscape ? Math.max(DESIGN_W, Math.ceil(DESIGN_H * long / short)) : 0;
    const content = w ? `width=${w}, user-scalable=no` : 'width=device-width, initial-scale=1.0';
    if (meta.getAttribute('content') !== content) {
      meta.setAttribute('content', content);
      // Safari meldt de nieuwe paginamaat niet altijd zelf: even later 'resize' sturen, zodat het spelbeeld meegroeit
      for (const ms of [60, 300, 800]) setTimeout(() => window.dispatchEvent(new Event('resize')), ms);
    }
    // knoppen op het scherm: altijd ongeveer even groot onder je vinger, hoe ver de pagina ook verkleind is
    document.documentElement.style.setProperty('--finger', w ? (w / long).toFixed(3) : 1);
  }
  applyZoom(); // meteen, nog voor de pagina getekend wordt

  // een knop die ingedrukt blijft zolang je vinger erop staat, en dan 'toets' code vasthoudt
  function holdButton(btn, code) {
    const down = (e) => {
      e.preventDefault();
      KH.input.keys.add(code);
      btn.classList.add('on');
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* geen echte vinger: dan maar zonder */ }
    };
    const up = () => { KH.input.keys.delete(code); btn.classList.remove('on'); };
    btn.addEventListener('pointerdown', down);
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(ev, up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  // een toets één keer 'indrukken' (voor dingen die op een losse druk reageren, zoals pauze)
  const tapKey = (code) => window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true }));

  window.addEventListener('DOMContentLoaded', () => {
    // staand: draai je telefoon
    const rot = document.createElement('div');
    rot.id = 'rotate-note';
    rot.innerHTML = `<div class="paper"><div class="rot-phone" aria-hidden="true">📱</div><h2 class="hand">${KH.t('Draai je telefoon')}</h2><p>${KH.t('Leeuwtje vliegt het best als je je telefoon <b>horizontaal</b> houdt.')}</p></div>`;
    document.body.appendChild(rot);

    // knoppen om te vliegen
    const pad = document.createElement('div');
    pad.id = 'touch-pad';
    pad.innerHTML = `
      <div class="tp-left">
        <button class="tp-btn" data-code="ArrowLeft" aria-label="${KH.t('Neus omhoog')}">⟲</button>
        <button class="tp-btn" data-code="ArrowRight" aria-label="${KH.t('Neus omlaag')}">⟳</button>
      </div>
      <div class="tp-right">
        <button class="tp-btn tp-small" data-code="KeyE" aria-label="${KH.t('Lading')}">📦</button>
        <button class="tp-btn tp-big" data-code="Space" aria-label="${KH.t('Raket')}">🚀</button>
      </div>
      <button class="tp-pause" aria-label="Pauze">⏸</button>`;
    document.body.appendChild(pad);
    for (const b of pad.querySelectorAll('.tp-btn')) holdButton(b, b.dataset.code);
    pad.querySelector('.tp-pause').addEventListener('click', (e) => { e.preventDefault(); tapKey('Escape'); });

    // de eerste aanraking: schermvullend en liggend vastzetten (waar de browser dat toestaat)
    window.addEventListener('pointerdown', function first(e) {
      if (e.pointerType !== 'touch') return;
      window.removeEventListener('pointerdown', first, true);
      const el = document.documentElement;
      const fs = el.requestFullscreen || el.webkitRequestFullscreen;
      if (fs && !document.fullscreenElement) {
        Promise.resolve(fs.call(el)).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {});
      }
    }, true);

    applyZoom();
  });
  window.addEventListener('resize', applyZoom);
  if (touch.addEventListener) touch.addEventListener('change', applyZoom);
})();
