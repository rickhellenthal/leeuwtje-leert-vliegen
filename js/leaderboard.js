// Ranglijst: de records van iedereen, opgeslagen in Supabase (de tabel staat in supabase/ranglijst.sql).
// Meedoen is per spel (opslagplek) en vrijwillig: pas als je in de werkplaats een naam kiest, gaan je records
// naar de ranglijst. Daarna gaat elk nieuw record vanzelf mee, met het versienummer van het spel erbij.
//
// In de save: board = null (doet niet mee) of
//   { id, name, sent: { soort → waarde die al op de ranglijst staat }, queue: { soort → { value, version, day, f } } }
// queue = nog te versturen (bijvoorbeeld omdat er geen internet was); bij de volgende vlucht of het openen
// van het spel wordt het opnieuw geprobeerd.
//
// Valsspelen: bij elk record gaan de gegevens van de vlucht mee waarin het gehaald is (f: afstand, hoogte,
// topsnelheid, vluchtduur, totale tijd en de hoogte van de schans). De database kijkt of dat kan
// (je komt niet verder dan topsnelheid × tijd) en zet anders 'mogelijk valsgespeeld' bij het record.
(function () {
  // Supabase-project: Project Settings → Data API (url) en API Keys (de publieke anon/publishable key).
  // Leeg = geen ranglijst: de knoppen blijven dan weg.
  const SUPABASE_URL = 'https://ydwioyvoqmfgxowqyaul.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_5lXiD-KwCldKf0rYS5mwoQ_q4lCo-q7';

  const KINDS = ['distance', 'height', 'speed', 'duration', 'earned', 'stars'];
  // earned en stars kwamen er in 2.9.0 bij. Ze gaan los van de rest naar Supabase: staat de nieuwe SQL er nog niet,
  // dan mislukken alleen die (en blijven ze in de wachtrij), en gaan de oude records gewoon door.
  const NEW_KINDS = ['earned', 'stars'];
  const LIMIT = 25;
  const $ = (id) => document.getElementById(id);
  const sfx = (name) => KH.sfx && KH.sfx.play(name);
  const fmt = (n) => Math.round(n).toLocaleString(KH.locale);
  const busy = new WeakSet(); // saves die nu aan het versturen zijn

  const label = (kind) => ({
    distance: KH.t('Verst'), height: KH.t('Hoogst'), speed: KH.t('Snelst'), duration: KH.t('Langst in de lucht'),
    earned: KH.t('Meest verdiend'), stars: KH.t('Meeste sterren'),
  })[kind];
  const show = (kind, v) => ({
    distance: () => fmt(v) + ' m',
    height: () => fmt(v) + ' m',
    speed: () => fmt(KH.kmh(v)) + ' ' + KH.t('km/u'),
    duration: () => fmt(v) + ' s',
    earned: () => '🪙 ' + fmt(v),
    stars: () => '⭐ ' + fmt(v),
  })[kind]();

  async function api(path, opts = {}) {
    const headers = { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...opts.headers };
    // oude anon-keys zijn een JWT en horen ook in Authorization; de nieuwe publishable keys niet
    if (SUPABASE_KEY.startsWith('eyJ')) headers.Authorization = 'Bearer ' + SUPABASE_KEY;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch(SUPABASE_URL.replace(/\/+$/, '') + '/rest/v1/' + path, { ...opts, headers, signal: ctrl.signal });
      if (!res.ok) throw new Error('Ranglijst: ' + res.status + ' ' + (await res.text()));
      return res.status === 204 || opts.method === 'POST' ? null : res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  const round2 = (n) => Math.round((n || 0) * 100) / 100;
  // kolommen met de vluchtgegevens: altijd allemaal meesturen (Supabase wil in één keer dezelfde kolommen)
  // (f_earned en f_stars alleen bij de nieuwe soorten: die kolommen bestaan pas na de SQL van 2.9.0)
  const F_KEYS = ['distance', 'height', 'speed', 'duration', 'time', 'ramp'];
  const F_NEW = ['earned', 'stars'];
  const flightCols = (f, keys) => Object.fromEntries(keys.map((k) => ['f_' + k, f && f[k] != null ? f[k] : null]));

  // versies sorteren, nieuwste eerst (2.10.0 na 2.9.0, dus per getal vergelijken)
  const byVersion = (a, b) => {
    const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pb[i] || 0) - (pa[i] || 0);
    return 0;
  };
  const SEL = 'select=player,name,value,version,day,suspect';

  const cleanName = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 20);
  const newId = () => (crypto.randomUUID ? crypto.randomUUID()
    : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));

  KH.board = {
    get enabled() { return !!(SUPABASE_URL && SUPABASE_KEY); },

    // Records die beter zijn dan wat er al op de ranglijst staat in de wachtrij zetten.
    // version: het versienummer waarmee ze gehaald zijn ('≤2.6.0' voor records van vóór het meedoen).
    // f: de vlucht van net (KH.board.flightData), om mee te sturen bij de records die in die vlucht gehaald zijn.
    note(save, version = KH.version, f = null) {
      // Ook als je (nog) niet meedoet: onthouden in welke versie en vlucht elk record gehaald is. Doe je later
      // mee, dan gaat het record met de echte versie en vluchtgegevens naar de ranglijst in plaats van '≤versie'.
      if (f) {
        save.recordFrom = save.recordFrom || {};
        for (const kind of KINDS) {
          if (f[kind] > 0 && f[kind] === round2(save.records[kind])) save.recordFrom[kind] = { version, day: save.day, f };
        }
      }
      const b = save.board;
      if (!b) return;
      b.sent = b.sent || {};
      b.queue = b.queue || {};
      for (const kind of KINDS) {
        const value = round2(save.records[kind]);
        if (value <= 0 || value <= (b.sent[kind] || 0)) continue;
        if (b.queue[kind] && b.queue[kind].value >= value) continue;
        const from = save.recordFrom && save.recordFrom[kind];
        if (from && from.f && from.f[kind] === value) {
          b.queue[kind] = { value, version: from.version, day: from.day, f: from.f }; // dit record komt echt uit die vlucht
        } else {
          b.queue[kind] = { value, version, day: save.day };
          if (f && f[kind] === value) b.queue[kind].f = f;
        }
      }
    },
    // Gegevens van een vlucht, afgerond zoals de records (zie finishFlight in main.js).
    flightData(flight, res) {
      return {
        distance: round2(res.distance), height: round2(flight.stats.maxY), speed: round2(flight.stats.maxSpeed),
        duration: round2(res.duration), time: round2(flight.time),
        ramp: round2(Math.max(...flight.ramp.points.map((p) => p.y))), // hoogste punt van de schans
        earned: round2(res.total), stars: round2(flight.stats.stars), // munten (alles, mijlpalen erbij) en sterren
      };
    },

    // Wachtrij versturen. persist() wordt aangeroepen als er iets verstuurd is (om de save op te slaan).
    async sync(save, persist) {
      const b = save.board;
      if (!this.enabled || !b || busy.has(save)) return;
      const kinds = Object.keys(b.queue || {});
      if (!kinds.length) return;
      busy.add(save);
      try {
        // twee keer versturen: oude soorten en nieuwe soorten (zie NEW_KINDS), elk met hun eigen kolommen
        for (const isNew of [false, true]) {
          const keys = isNew ? [...F_KEYS, ...F_NEW] : F_KEYS;
          const rows = kinds.filter((k) => NEW_KINDS.includes(k) === isNew).map((kind) => {
            const { value, version, day, f } = b.queue[kind];
            return { player: b.id, name: b.name, kind, value, version, day, ...flightCols(f, keys) };
          });
          if (!rows.length) continue;
          try {
            await api('records', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(rows) });
          } catch (e) {
            console.warn('Ranglijst: versturen lukte niet, later nog eens', e);
            continue;
          }
          for (const r of rows) {
            b.sent[r.kind] = Math.max(b.sent[r.kind] || 0, r.value);
            if (b.queue[r.kind] && b.queue[r.kind].value <= r.value) delete b.queue[r.kind];
          }
          if (persist) persist();
        }
      } finally {
        busy.delete(save);
      }
    },

    join(save, name, persist) {
      name = cleanName(name);
      if (!name || save.board) return false;
      save.board = { id: newId(), name, sent: {}, queue: {} };
      // wat je al had: met welke versie weten we niet, alleen dat het deze versie of eerder was
      this.note(save, '≤' + KH.version);
      if (persist) persist();
      this.sync(save, persist);
      return true;
    },

    // Stoppen met meedoen: je records gaan van de ranglijst af (echt gewist, via de functie ranglijst_stoppen in
    // supabase/ranglijst.sql) en er wordt niets meer verstuurd. Lukt het wissen niet (geen internet), dan blijft alles zo.
    async leave(save, persist) {
      const b = save.board;
      if (!b) return true;
      for (let i = 0; i < 100 && busy.has(save); i++) await new Promise((r) => setTimeout(r, 100)); // eerst versturen afwachten
      try {
        await api('rpc/ranglijst_stoppen', { method: 'POST', body: JSON.stringify({ p: b.id }) });
      } catch (e) {
        console.warn('Ranglijst: stoppen lukte niet', e);
        return false;
      }
      save.board = null;
      if (persist) persist();
      return true;
    },

    // ---------- het scherm ----------
    open(save, persist) {
      this._save = save;       // null = vanaf het titelscherm (alleen kijken)
      this._persist = persist;
      this._kind = this._kind || 'distance';
      this._version = this._version || ''; // '' = alle versies
      this.isOpen = true;
      this.render();
      this.loadVersions();
      const el = $('ranking');
      sfx('papierIn');
      clearTimeout(el._t);
      el.classList.remove('hidden', 'thrown', 'closing');
      void el.offsetWidth;
      el.classList.add('thrown');
      this.load();
    },
    close() {
      if (!this.isOpen) return;
      this.isOpen = false;
      const el = $('ranking');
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

    // eigen spellen op dit apparaat (om je eigen regels te laten oplichten). De ranglijst laat niet je id zien
    // (daarmee kun je stoppen), maar een sha256 ervan; die rekenen we hier ook uit.
    async myIds() {
      const ids = new Set();
      for (let n = 1; n <= KH.saveSlots; n++) {
        if (!KH.slotExists(n)) continue;
        const sv = KH.loadSave(n);
        if (sv.board && sv.board.id) ids.add(sv.board.id);
      }
      if (this._save && this._save.board) ids.add(this._save.board.id);
      const out = new Set();
      if (!(window.crypto && crypto.subtle)) return out;
      for (const id of ids) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id));
        out.add([...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join(''));
      }
      return out;
    },

    render() {
      const tabs = $('rank-tabs');
      tabs.innerHTML = '';
      for (const kind of KINDS) {
        const t = document.createElement('button');
        t.className = 'rank-tab' + (kind === this._kind ? ' on' : '');
        t.textContent = label(kind);
        t.onclick = () => { if (kind === this._kind) return; this._kind = kind; sfx('blad'); this.render(); this.load(); };
        tabs.appendChild(t);
      }
      this.renderJoin();
    },

    renderJoin() {
      const box = $('rank-join');
      const save = this._save;
      box.innerHTML = '';
      if (!save) {
        box.innerHTML = `<p>${KH.t('Zelf meedoen? Kies een spel en open de ranglijst in de werkplaats.')}</p>`;
        return;
      }
      if (save.board) {
        // de naam opvallend (en als tekst: hij is door de speler getypt)
        const p = document.createElement('p');
        const [before, after = ''] = KH.t('Je doet mee als {naam}. Elk nieuw record komt vanzelf op de ranglijst.').split('{naam}');
        const me = document.createElement('b');
        me.className = 'rank-me';
        me.textContent = save.board.name;
        p.append(before, me, after);
        const stop = document.createElement('button');
        stop.className = 'rank-leave';
        stop.textContent = KH.t('Stoppen met meedoen');
        stop.onclick = async () => {
          if (!confirm(KH.t('Stoppen met meedoen? Je records worden van de ranglijst gehaald. Later kun je opnieuw meedoen.'))) return;
          stop.disabled = true;
          if (!(await this.leave(save, this._persist))) {
            stop.disabled = false;
            $('rank-status').textContent = KH.t('Stoppen lukte niet. Is er internet?');
            return;
          }
          this.renderJoin();
          this.load();
        };
        box.append(p, stop);
        return;
      }
      box.innerHTML = `<p>${KH.t('Doe mee! Kies een naam, dan komen je records op de ranglijst. Gebruik geen achternaam: iedereen kan hem zien.')}</p>
        <form class="rank-form"><input id="rank-name" maxlength="20" autocomplete="off" placeholder="${KH.t('Je naam')}"><button>${KH.t('Meedoen')}</button></form>`;
      const input = box.querySelector('input');
      input.addEventListener('keydown', (e) => e.stopPropagation()); // spatie hoort in de naam, niet bij het spel
      box.querySelector('form').onsubmit = (e) => {
        e.preventDefault();
        if (!this.join(save, input.value, this._persist)) { input.focus(); return; }
        this.renderJoin();
        setTimeout(() => this.load(), 1200); // even wachten tot je records er staan
      };
    },

    // Welke versies staan er op de ranglijst? Voor het keuzelijstje (de versie zonder '≤': '≤2.8.3' hoort bij 2.8.3).
    async loadVersions() {
      const sel = $('rank-version');
      const fill = (versions) => {
        sel.innerHTML = '';
        const all = document.createElement('option');
        all.value = '';
        all.textContent = KH.t('alle versies');
        sel.appendChild(all);
        if (this._version && !versions.includes(this._version)) versions.push(this._version);
        for (const v of versions.sort(byVersion)) {
          const o = document.createElement('option');
          o.value = v;
          o.textContent = 'v' + v;
          sel.appendChild(o);
        }
        sel.value = this._version;
      };
      sel.onchange = () => { this._version = sel.value; sfx('blad'); this.load(); };
      fill([KH.version]); // meteen iets kiesbaars, de rest komt erbij als het geladen is
      let rows;
      try {
        rows = (await api('ranglijst_per_versie?select=v')).map((r) => r.v);
        this._perVersion = true;
      } catch (e) {
        // de view per versie staat (nog) niet in Supabase: dan kijken naar de versies in de gewone ranglijst
        this._perVersion = false;
        try { rows = (await api('ranglijst?select=version')).map((r) => String(r.version).replace(/^≤/, '')); } catch (e2) { return; }
      }
      if (!this.isOpen) return;
      fill([...new Set([KH.version, ...rows])]);
    },

    // de rijen voor deze soort (en versie)
    fetchRows(kind, version) {
      const order = `&order=value.desc,created_at.asc&limit=${LIMIT}`;
      if (!version) return api(`ranglijst?${SEL}&kind=eq.${kind}${order}`);
      // per versie: het beste record van elke speler in die versie. Zonder die view (oude database) laten we
      // de spelers zien van wie het beste record in die versie gehaald is.
      if (this._perVersion !== false) {
        return api(`ranglijst_per_versie?${SEL}&kind=eq.${kind}&v=eq.${encodeURIComponent(version)}${order}`)
          .catch(() => { this._perVersion = false; return this.fetchRows(kind, version); });
      }
      const vs = encodeURIComponent(`("${version}","≤${version}")`);
      return api(`ranglijst?${SEL}&kind=eq.${kind}&version=in.${vs}${order}`);
    },

    async load() {
      const kind = this._kind, version = this._version || '';
      const list = $('rank-list');
      const status = $('rank-status');
      status.textContent = KH.t('Laden…');
      try {
        const rows = await this.fetchRows(kind, version);
        const mine = await this.myIds();
        if (kind !== this._kind || version !== (this._version || '') || !this.isOpen) return;
        list.innerHTML = '';
        // nog niet meedoen: je eigen record ertussen laten zien, op de plek waar je zou staan
        const save = this._save;
        let mineVal = save && !save.board ? round2(save.records[kind]) : 0;
        if (mineVal && version) { // met een versie gekozen: alleen als je record in die versie gehaald is
          const from = save.recordFrom && save.recordFrom[kind];
          if (!(from && from.version === version && from.f && from.f[kind] === mineVal)) mineVal = 0;
        }
        let ghostAt = mineVal > 0 ? rows.findIndex((r) => r.value < mineVal) : -1;
        if (mineVal > 0 && ghostAt < 0) ghostAt = rows.length;
        const ghost = () => {
          const tr = document.createElement('tr');
          tr.className = 'ghost';
          const cells = [`(${ghostAt + 1})`, KH.t('Jij (doet nog niet mee)'), show(kind, mineVal), '', ''];
          for (const c of cells) { const td = document.createElement('td'); td.textContent = c; tr.appendChild(td); }
          tr.title = KH.t('Zo zou je erop staan. Doe mee om echt op de ranglijst te komen!');
          list.appendChild(tr);
        };
        rows.forEach((r, i) => {
          if (i === ghostAt) ghost();
          const tr = document.createElement('tr');
          if (mine.has(r.player)) tr.className = 'mine';
          const cells = [i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1, r.name, show(kind, r.value), String(r.version).replace(/^(≤?)/, '$1v'), r.day ? KH.t('dag {dag}', { dag: r.day }) : ''];
          for (const c of cells) { const td = document.createElement('td'); td.textContent = c; tr.appendChild(td); }
          // door de database als verdacht gemarkeerd (supabase/ranglijst.sql): vlaggetje achter de naam
          if (r.suspect) {
            tr.classList.add('suspect');
            const flag = document.createElement('span');
            flag.className = 'rank-flag';
            flag.textContent = KH.t('mogelijk valsgespeeld');
            flag.title = KH.t('Mogelijk valsgespeeld: {reden}', { reden: KH.t(r.suspect) });
            tr.children[1].appendChild(flag);
          }
          list.appendChild(tr);
        });
        if (ghostAt === rows.length && ghostAt >= 0) ghost();
        status.textContent = rows.length ? '' : version ? KH.t('Nog niemand met een record in deze versie.')
          : KH.t('Nog niemand op de ranglijst. Jij kunt de eerste zijn!');
      } catch (e) {
        if (kind !== this._kind || version !== (this._version || '')) return;
        console.warn(e);
        list.innerHTML = '';
        status.textContent = KH.t('De ranglijst kon niet geladen worden. Is er internet?');
      }
    },
  };

  window.addEventListener('DOMContentLoaded', () => {
    $('rank-close').onclick = () => KH.board.close();
    $('ranking').addEventListener('click', (e) => { if (e.target.id === 'ranking') KH.board.close(); });
  });
})();
