// Taal: Nederlands of Engels. Standaard de taal van je browser/computer: Nederlands als die
// Nederlands is, anders Engels. Testen kan met index.html?lang=en of ?lang=nl.
// Nederlands is de brontaal: alle teksten staan in het Nederlands in de code, en KH.t() zoekt
// de Engelse versie op in KH.en.strings (js/lang-en.js). Catalogus, meters, mijlpalen enz. worden
// in één keer overschreven met KH.en.config (js/lang-en-config.js).
(function () {
  const pick = () => {
    const forced = new URLSearchParams(location.search).get('lang');
    if (forced === 'nl' || forced === 'en') return forced;
    const saved = localStorage.getItem('kh-lang'); // gekozen met het taalknopje rechtsboven
    if (saved === 'nl' || saved === 'en') return saved;
    const prefs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'nl'];
    return String(prefs[0]).toLowerCase().startsWith('nl') ? 'nl' : 'en';
  };
  KH.lang = pick();
  KH.locale = KH.lang === 'en' ? 'en-GB' : 'nl-NL'; // getallen en datums
  // Een tijdstip (opgeslagen in UTC, als ISO-tekst) in de lokale tijd van wie kijkt, bijv. '16 dec 2026, 14:32'
  KH.localTime = (iso) => {
    const d = iso ? new Date(iso) : null;
    return d && !isNaN(d) ? d.toLocaleString(KH.locale, { dateStyle: 'medium', timeStyle: 'short' }) : '';
  };
  document.documentElement.lang = KH.lang;

  // KH.t('Nieuw record: {wat}', { wat }) → vertaalde tekst, met {naam} ingevuld
  KH.t = (s, vars) => {
    let out = KH.lang === 'en' && KH.en && KH.en.strings[s] != null ? KH.en.strings[s] : s;
    if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
    return out;
  };

  // Taalknopje rechtsboven (naast muziek en geluidjes): klapt een lijstje met de talen open. Een andere taal
  // kiezen onthoudt die en laadt opnieuw; sta je in de werkplaats, dan gaat hetzelfde spel daarna weer open (main.js).
  const LANGS = [['nl', 'Nederlands'], ['en', 'English']]; // elke taal in zijn eigen taal
  const choose = (code) => {
    if (code === KH.lang) return;
    localStorage.setItem('kh-lang', code);
    if (KH.debug && KH.debug.slot && KH.debug.state === 'shop') sessionStorage.setItem('kh-reopen', KH.debug.slot);
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    location.replace(url);
  };
  window.addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('button');
    b.id = 'btn-lang';
    b.className = 'sound-btn';
    b.textContent = KH.lang.toUpperCase() + ' ▾';
    b.title = KH.t('Taal kiezen');
    b.setAttribute('aria-haspopup', 'true');
    b.setAttribute('aria-expanded', 'false');
    const menu = document.createElement('div');
    menu.id = 'lang-menu';
    menu.className = 'paper hidden';
    menu.setAttribute('role', 'menu');
    for (const [code, name] of LANGS) {
      const it = document.createElement('button');
      it.className = 'lang-item' + (code === KH.lang ? ' on' : '');
      it.setAttribute('role', 'menuitem');
      it.innerHTML = `<b>${code.toUpperCase()}</b> ${name}${code === KH.lang ? ' <span class="lang-check">✔</span>' : ''}`;
      it.onclick = (e) => { e.stopPropagation(); close(); choose(code); };
      menu.appendChild(it);
    }
    const isOpen = () => !menu.classList.contains('hidden');
    const close = () => { menu.classList.add('hidden'); b.setAttribute('aria-expanded', 'false'); };
    b.onclick = (e) => {
      e.stopPropagation();
      if (document.body.classList.contains('no-lang')) return; // tijdens de vlucht niet (main.js)
      menu.classList.toggle('hidden');
      b.setAttribute('aria-expanded', String(isOpen()));
      b.blur();
    };
    // ergens anders klikken of Esc: dicht (Esc dan niet ook nog doorgeven aan het spel)
    document.addEventListener('click', (e) => { if (isOpen() && !menu.contains(e.target)) close(); });
    window.addEventListener('keydown', (e) => {
      if (isOpen() && e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    }, true);
    document.body.append(b, menu);
  });

  if (KH.lang !== 'en' || !KH.en) return;

  // Catalogus en de rest van config.js: Engelse teksten over de Nederlandse heen leggen.
  // Lijsten met id's/keys worden per id/key samengevoegd, objecten per veld.
  const merge = (target, src) => {
    if (!target || !src) return;
    if (Array.isArray(target) && !Array.isArray(src)) {
      for (const el of target) {
        const id = el && (el.id ?? el.key);
        if (id != null && src[id]) merge(el, src[id]);
      }
      return;
    }
    for (const [k, v] of Object.entries(src)) {
      if (v && typeof v === 'object' && target[k] && typeof target[k] === 'object') merge(target[k], v);
      else target[k] = v;
    }
  };
  if (KH.en.config) for (const [name, src] of Object.entries(KH.en.config)) merge(KH[name], src);

  // Teksten in index.html: tekstknopen en de attributen die je ziet (title, aria-label, data-hint…)
  const ATTRS = ['title', 'aria-label', 'placeholder', 'data-hint', 'data-hint-title', 'alt'];
  KH.translateDom = (root) => {
    const S = KH.en.strings;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const raw = n.nodeValue, key = raw.trim().replace(/\s+/g, ' ');
      if (key && S[key] != null) n.nodeValue = raw.replace(raw.trim(), S[key]);
    }
    for (const el of root.querySelectorAll('*')) {
      for (const a of ATTRS) {
        const v = el.getAttribute(a);
        if (v && S[v.trim()] != null) el.setAttribute(a, S[v.trim()]);
      }
    }
  };
  const run = () => { KH.translateDom(document.body); document.title = KH.t(document.title); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
