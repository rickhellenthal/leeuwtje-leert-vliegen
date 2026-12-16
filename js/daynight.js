// Dag, schemer en nacht volgens de echte klok (van de computer of telefoon waarop je speelt).
//   KH.daylight() → { dusk, night, phase }: dusk en night zijn 0 … 1 (zacht in elkaar overlopend),
//   phase = 'dag', 'schemer' of 'nacht' (wat er nu het meest is).
// Tijden staan in KH.config.daylight. De knop rechtsboven (🌗 / ☀️) zet het uit: dan is het altijd dag
// (localStorage 'kh-always-day', voor alle spellen op dit apparaat, net als muziek en geluidjes).
// Tekenen gebeurt in draw.js (drawSky en drawNightTint). Testen kan met index.html?klok=21:30.
(function () {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let alwaysDay = localStorage.getItem('kh-always-day') === '1';
  const forced = (() => { // ?klok=uu:mm: doen alsof het zo laat is
    const m = /^(\d{1,2})(?::(\d{2}))?$/.exec(new URLSearchParams(location.search).get('klok') || '');
    return m ? Number(m[1]) + Number(m[2] || 0) / 60 : null;
  })();

  // hoeveel h in het blok [a, c) valt, met zachte randen van b uur
  const ramp = (h, a, b) => clamp((h - (a - b)) / (2 * b), 0, 1);
  const inBlock = (h, a, c, b) => ramp(h, a, b) * (1 - ramp(h, c, b));

  let cache = null, cacheAt = 0;
  KH.daylight = () => {
    const now = performance.now();
    if (cache && now - cacheAt < 2000) return cache;
    cacheAt = now;
    if (alwaysDay) return (cache = { dusk: 0, night: 0, phase: 'dag' });
    const C = KH.config.daylight, d = new Date();
    const h = forced != null ? forced : d.getHours() + d.getMinutes() / 60;
    const b = C.blend;
    // de nacht loopt over middernacht heen: na het middaguur rekenen we de ochtend als 24 + uur
    const night = inBlock(h < 12 ? h + 24 : h, C.night, C.dawn[0] + 24, b);
    const dusk = Math.max(inBlock(h, C.dusk, C.night, b), inBlock(h, C.dawn[0], C.dawn[1], b)) * (1 - night);
    const phase = night >= 0.5 ? 'nacht' : dusk >= 0.5 ? 'schemer' : 'dag';
    return (cache = { dusk, night, phase });
  };
  KH.dayNight = {
    get alwaysDay() { return alwaysDay; },
    toggle() {
      alwaysDay = !alwaysDay;
      localStorage.setItem('kh-always-day', alwaysDay ? '1' : '0');
      cache = null;
      apply();
      if (KH.dayNight.onChange) KH.dayNight.onChange();
    },
  };

  // knop rechtsboven, naast muziek en geluidjes
  function apply() {
    const b = document.getElementById('btn-daynight');
    if (!b) return;
    b.textContent = alwaysDay ? '☀️' : '🌗';
    b.title = alwaysDay ? KH.t('Altijd dag. Klik: dag en nacht volgens de klok') : KH.t('Dag en nacht volgens de klok. Klik: altijd dag');
    b.classList.toggle('off', alwaysDay);
  }
  window.addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('button');
    b.id = 'btn-daynight';
    b.className = 'sound-btn';
    b.onclick = (e) => { e.stopPropagation(); KH.dayNight.toggle(); b.blur(); };
    document.body.appendChild(b);
    apply();
  });
})();
