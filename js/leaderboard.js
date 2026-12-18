// Ranglijst: de records van iedereen, opgeslagen in Supabase (de tabel staat in supabase/ranglijst.sql).
// Meedoen is per spel (opslagplek) en vrijwillig: pas als je in de werkplaats een naam kiest, gaan je records
// naar de ranglijst. Daarna gaat elk nieuw record vanzelf mee, met het versienummer van het spel erbij.
//
// In de save: board = null (doet niet mee) of
//   { id, name, sent: { soort → waarde die al op de ranglijst staat }, queue: { soort → { value, version, day, f } } }
// f.at = wanneer die vlucht was (UTC, ISO-tekst; sinds 2.11.0). In beeld altijd in de lokale tijd (KH.localTime).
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
  // kort, met een plaatje, voor de tabjes (zodat ze op één rij passen); de lange naam staat in het wolkje bij aanwijzen
  const tabLabel = (kind) => ({
    distance: '📏 ' + KH.t('Verst'), height: '⛰️ ' + KH.t('Hoogst'), speed: '💨 ' + KH.t('Snelst'), duration: '⏱️ ' + KH.t('Langst'),
    earned: '🪙 ' + KH.t('Munten'), stars: '⭐ ' + KH.t('Sterren'),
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
      return res.status === 204 || (opts.method === 'POST' && !opts.read) ? null : res.json();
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
  // Kolommen die er later bij kwamen: kit (de uitrusting en outfit uit de vlucht van het record, 2.10.0) en
  // achieved_at (wanneer het record gehaald is, UTC, 2.11.0). Staat zo'n kolom nog niet in Supabase
  // (supabase/ranglijst.sql nog niet opnieuw uitgevoerd), dan gaat alles gewoon zonder.
  const OPT_COLS = { kit: '_kitCol', achieved_at: '_atCol' };
  const missingCol = (e) => Object.keys(OPT_COLS).find((c) => new RegExp(c).test(String(e && e.message)));
  // de database weigert een naam die al bij een andere speler hoort (hoofdletters tellen niet mee, zie ranglijst.sql)
  const nameTaken = (e) => /naam_bezet/.test(String(e && e.message));

  const cleanName = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 20);
  // sha256 van een speler-id, zoals de ranglijst hem laat zien (null als de browser het niet kan)
  async function hashId(id) {
    if (!(window.crypto && crypto.subtle)) return null;
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id));
    return [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');
  }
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
        kit: this.kitOf(flight.save), // waarmee je vloog: te zien als je op de regel in de ranglijst klikt
        at: new Date().toISOString(), // wanneer (UTC)
      };
    },
    // Uitrusting en outfit (alleen de id's): slee, vlieger, raket, lading (+ extra vakjes), hoedje, sjaal/cape, pakje, spoor
    kitOf(save) {
      const w = (key) => KH.wardrobeItem(save, key).id;
      return {
        sled: save.equipped.sled, wings: save.equipped.wings, rocket: save.equipped.rocket, payload: save.equipped.payload,
        extra: Object.values(save.extra || {}).filter(Boolean),
        hat: w('hats'), neck: w('necks'), suit: w('suits'), trail: w('trails'),
      };
    },

    // De beste records van één soort, zonder de verdachte (voor de rivalen in het spel en het finalefilmpje, js/rivals.js).
    // Een paar minuten onthouden. Lukt het niet (geen internet), dan [].
    top(kind = 'distance', n = 20) {
      if (!this.enabled) return Promise.resolve([]);
      this._top = this._top || {};
      const key = kind + ':' + n, c = this._top[key];
      if (c && Date.now() - c.at < 5 * 60000) return c.p;
      const order = `&kind=eq.${kind}&order=value.desc,created_at.asc&limit=${n}`;
      const p = (async () => {
        try {
          return await api(`ranglijst?${SEL}${this._kitCol === false ? '' : ',kit'}${order}`);
        } catch (e) {
          if (missingCol(e) !== 'kit') throw e; // oude database zonder de kolom kit: dan zonder
          this._kitCol = false;
          return api(`ranglijst?${SEL}${order}`);
        }
      })().then((rows) => rows.filter((r) => !r.suspect && r.value > 0)).catch((e) => {
        console.warn('Ranglijst: ophalen lukte niet', e);
        if (this._top[key] && this._top[key].p === p) delete this._top[key]; // de volgende keer opnieuw proberen
        return [];
      });
      this._top[key] = { at: Date.now(), p };
      return p;
    },

    // Wachtrij versturen. persist() wordt aangeroepen als er iets verstuurd is (om de save op te slaan).
    async sync(save, persist) {
      const b = save.board;
      if (!this.enabled || !b || b.nameTaken || busy.has(save)) return;
      const kinds = Object.keys(b.queue || {});
      if (!kinds.length) return;
      busy.add(save);
      try {
        // twee keer versturen: oude soorten en nieuwe soorten (zie NEW_KINDS), elk met hun eigen kolommen
        for (const isNew of [false, true]) {
          const keys = isNew ? [...F_KEYS, ...F_NEW] : F_KEYS;
          const rows = kinds.filter((k) => NEW_KINDS.includes(k) === isNew).map((kind) => {
            const { value, version, day, f } = b.queue[kind];
            const row = { player: b.id, name: b.name, kind, value, version, day, ...flightCols(f, keys) };
            if (this._kitCol !== false) row.kit = (f && f.kit) || null;
            if (this._atCol !== false) row.achieved_at = (f && f.at) || null;
            return row;
          });
          if (!rows.length) continue;
          const post = (list) => api('records', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(list) });
          try {
            for (;;) {
              try {
                await post(rows);
                break;
              } catch (e) {
                // een kolom die nog niet in de database staat (kit, achieved_at): dan zonder die kolom opnieuw
                const col = missingCol(e);
                if (!col || !(col in rows[0])) throw e;
                this[OPT_COLS[col]] = false;
                for (const r of rows) delete r[col];
              }
            }
          } catch (e) {
            if (nameTaken(e)) {
              // iemand anders had deze naam al: niets meer versturen tot je een nieuwe naam kiest (renderJoin)
              b.nameTaken = true;
              if (persist) persist();
              if (this.isOpen && this._save === save) this.renderJoin();
              return;
            }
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

    // Is de naam nog vrij (hoofdletters tellen niet mee)? id = je eigen id (je eigen naam is niet bezet).
    // Gooit een fout als het niet te controleren is (geen internet). Kent de database de controle nog niet: vrij.
    async nameFree(name, id = null) {
      try {
        return !!(await api('rpc/ranglijst_naam_vrij', { method: 'POST', read: true, body: JSON.stringify({ n: name, p: id }) }));
      } catch (e) {
        if (/^Ranglijst: 404/.test(String(e && e.message))) return true; // supabase/ranglijst.sql nog niet bijgewerkt
        throw e;
      }
    },

    // Meedoen. Geeft 'ok', 'empty' (geen naam), 'taken' (al van iemand anders) of 'offline' (niet te controleren).
    async join(save, name, persist) {
      name = cleanName(name);
      if (!name) return 'empty';
      if (save.board) return 'ok';
      try {
        if (!(await this.nameFree(name))) return 'taken';
      } catch (e) {
        console.warn('Ranglijst: naam controleren lukte niet', e);
        return 'offline';
      }
      if (save.board) return 'ok';
      save.board = { id: newId(), name, sent: {}, queue: {} };
      // wat je al had: met welke versie weten we niet, alleen dat het deze versie of eerder was
      this.note(save, '≤' + KH.version);
      if (persist) persist();
      this.sync(save, persist).then(() => this.checkPodium(save, persist));
      return 'ok';
    },
    // Nieuwe naam kiezen (als je oude naam bezet bleek). Zelfde antwoorden als join.
    async rename(save, name, persist) {
      const b = save.board;
      name = cleanName(name);
      if (!name) return 'empty';
      try {
        if (!(await this.nameFree(name, b.id))) return 'taken';
      } catch (e) {
        console.warn('Ranglijst: naam controleren lukte niet', e);
        return 'offline';
      }
      b.name = name;
      delete b.nameTaken;
      if (persist) persist();
      this.sync(save, persist);
      return 'ok';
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

    // ---------- podium: ooit in de top 3? ----------
    // save.podium = de beste plek die dit spel ooit had in een ranglijst (1, 2 of 3; geen = nooit op het podium).
    // Daarmee speel je de podiumsporen vrij (KH.wardrobe.trails, unlock.podium). Eenmaal gehaald blijft het van jou,
    // ook als iemand je later inhaalt.
    // Nakijken in de ranglijsten van alle soorten (zonder verdachte records). Na het versturen en bij het openen van een spel.
    async checkPodium(save, persist) {
      if (!this.enabled || !save || !save.board || !save.board.id) return;
      const me = await hashId(save.board.id);
      if (!me) return;
      let best = null;
      for (const kind of KINDS) {
        if (this._top) delete this._top[kind + ':3']; // vers ophalen: je record van net moet erin staan
        const at = (await this.top(kind, 3)).findIndex((r) => r.player === me);
        if (at >= 0 && (best == null || at + 1 < best)) best = at + 1;
      }
      if (best != null) this.notePodium(save, best, persist);
    },
    // Op plek `place` gezien (1 = bovenaan). Beter dan ooit? Onthouden, en melden wat je nu vrijspeelt.
    notePodium(save, place, persist) {
      if (!(place >= 1 && place <= 3) || (save.podium != null && save.podium <= place)) return;
      const lockedBefore = KH.wardrobeLockable().filter((it) => !KH.wardrobeUnlocked(save, it));
      save.podium = place;
      const got = KH.keepUnlocked(save, lockedBefore);
      if (persist) persist();
      if (!got.length || !KH.ui || !KH.ui.medalToasts) return;
      const tier = ['goud', 'zilver', 'brons'][place - 1];
      setTimeout(() => sfx('medaille'), 250);
      KH.ui.medalToasts(got.map((it) => ({ tier, icon: '🏆', name: it.name, kind: KH.t('VRIJGESPEELD · WOLKENBOETIEK') })));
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
      for (const id of ids) { const h = await hashId(id); if (h) out.add(h); }
      return out;
    },

    render() {
      const tabs = $('rank-tabs');
      tabs.innerHTML = '';
      for (const kind of KINDS) {
        const t = document.createElement('button');
        t.className = 'rank-tab' + (kind === this._kind ? ' on' : '');
        t.textContent = tabLabel(kind);
        t.title = label(kind);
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
      // Naam intypen en laten controleren (meedoen, of een nieuwe naam als de oude bezet bleek)
      const nameForm = (button, action) => {
        const form = document.createElement('form');
        form.className = 'rank-form';
        form.innerHTML = `<input id="rank-name" maxlength="20" autocomplete="off" placeholder="${KH.t('Je naam')}"><button>${button}</button>`;
        const msg = document.createElement('p');
        msg.className = 'rank-error';
        const input = form.querySelector('input'), btn = form.querySelector('button');
        input.addEventListener('keydown', (e) => e.stopPropagation()); // spatie hoort in de naam, niet bij het spel
        input.addEventListener('input', () => { msg.textContent = ''; });
        form.onsubmit = async (e) => {
          e.preventDefault();
          if (btn.disabled) return;
          btn.disabled = true;
          const r = await action(input.value);
          btn.disabled = false;
          if (r === 'ok') { this.renderJoin(); setTimeout(() => this.load(), 1200); return; } // even wachten tot je records er staan
          msg.textContent = r === 'taken' ? KH.t('Die naam is al van iemand anders. Kies een andere naam.')
            : r === 'offline' ? KH.t('Kon niet kijken of die naam nog vrij is. Is er internet?') : '';
          if (r === 'taken') sfx('nee');
          input.focus();
        };
        return [form, msg];
      };
      if (save.board && save.board.nameTaken) {
        // je naam bleek al van iemand anders (bijvoorbeeld meegedaan zonder internet): kies een nieuwe
        const p = document.createElement('p');
        const [before, after = ''] = KH.t('De naam {naam} is al van iemand anders. Kies een nieuwe naam, dan komen je records op de ranglijst.').split('{naam}');
        const me = document.createElement('b');
        me.className = 'rank-me';
        me.textContent = save.board.name;
        p.append(before, me, after);
        box.append(p, ...nameForm(KH.t('Opslaan'), (name) => this.rename(save, name, this._persist)));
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
      const p = document.createElement('p');
      p.textContent = KH.t('Doe mee! Kies een naam, dan komen je records op de ranglijst. Gebruik geen achternaam: iedereen kan hem zien.');
      box.append(p, ...nameForm(KH.t('Meedoen'), (name) => this.join(save, name, this._persist)));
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
      const cols = Object.keys(OPT_COLS).filter((c) => this[OPT_COLS[c]] !== false);
      return this.fetchRowsSel(kind, version, [SEL, ...cols].join(','))
        .catch((e) => { // een kolom die nog niet in de database staat: zonder die kolom opnieuw
          const col = missingCol(e);
          if (!col || !cols.includes(col)) throw e;
          this[OPT_COLS[col]] = false;
          return this.fetchRows(kind, version);
        });
    },
    fetchRowsSel(kind, version, SEL) {
      const order = `&order=value.desc,created_at.asc&limit=${LIMIT}`;
      if (!version) return api(`ranglijst?${SEL}&kind=eq.${kind}${order}`);
      // per versie: het beste record van elke speler in die versie. Zonder die view (oude database) laten we
      // de spelers zien van wie het beste record in die versie gehaald is.
      if (this._perVersion !== false) {
        return api(`ranglijst_per_versie?${SEL}&kind=eq.${kind}&v=eq.${encodeURIComponent(version)}${order}`)
          .catch((e) => { if (missingCol(e)) throw e; this._perVersion = false; return this.fetchRowsSel(kind, version, SEL); });
      }
      const vs = encodeURIComponent(`("${version}","≤${version}")`);
      return api(`ranglijst?${SEL}&kind=eq.${kind}&version=in.${vs}${order}`);
    },

    // Uitklapregel onder een record: Leeuwtje met de spullen en outfit van die vlucht, en de namen erbij
    toggleKit(tr, kit, at) {
      const open = tr.nextElementSibling && tr.nextElementSibling.classList.contains('kit-row');
      for (const row of $('rank-list').querySelectorAll('tr.kit-row')) { row.previousElementSibling.classList.remove('kit-open'); row.remove(); }
      sfx('blad');
      if (open) return;
      tr.classList.add('kit-open');
      const row = document.createElement('tr');
      row.className = 'kit-row';
      const td = document.createElement('td');
      td.colSpan = tr.children.length;
      const box = document.createElement('div');
      box.className = 'rank-kit';
      const lion = document.createElement('canvas');
      lion.className = 'rank-kit-lion';
      const grid = document.createElement('div');
      grid.className = 'rank-kit-slots';
      const find = (arr, id) => arr.find((it) => it.id === id);
      const gear = (cat, id) => find(KH.catalog[cat].items, id);
      const cloth = (key, id) => find(KH.wardrobe[key], id) || KH.wardrobe[key][0];
      // de spullen als namen, in hetzelfde 2×2-raster als de werkplaats (slee, vlieger / raket, lading), extra lading eronder
      const slot = (label, it) => {
        const el = document.createElement('div');
        const what = document.createElement('b');
        what.textContent = label + ': ';
        el.append(what, it.name);
        grid.appendChild(el);
      };
      const WHAT = { sled: 'Slee', wings: 'Vlieger', rocket: 'Raket', payload: 'Lading' };
      for (const cat of KH.catalogOrder) { const it = gear(cat, kit[cat]); if (it) slot(KH.t(WHAT[cat]), it); }
      for (const id of kit.extra || []) { const it = gear('payload', id); if (it) slot(KH.t('Extra'), it); }
      const outfit = {};
      for (const sec of KH.wardrobe.sections) if (sec.slot !== 'trail') outfit[sec.slot] = cloth(sec.key, kit[sec.slot]);
      if (at) { // wanneer het record gehaald is, in jouw tijd
        const when = document.createElement('div');
        when.className = 'rank-kit-when';
        when.textContent = KH.t('Gehaald op {tijd}', { tijd: KH.localTime(at) });
        grid.appendChild(when);
      }
      box.append(lion, grid);
      td.appendChild(box);
      row.appendChild(td);
      tr.after(row);
      // Leeuwtje met alles aan (vlieger en sjaal wapperen), zolang de regel open is
      const look = (cat) => { const it = gear(cat, kit[cat]); return it ? it.look : KH.catalog[cat].items[0].look; };
      const payloads = [kit.payload, ...(kit.extra || [])].map((id) => gear('payload', id))
        .filter((it) => it && it.look && it.look.type !== 'none').map((it) => ({ look: it.look, belly: it.kind === 'charm' }));
      const o = { sled: look('sled'), wings: look('wings'), rocket: look('rocket'), payloads, outfit, goggles: 1, happy: true };
      const draw = (now) => {
        if (!row.isConnected) return;
        const t = now / 1000;
        KH.drawLionPreview(lion, o, t);
        requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
    },

    async load() {
      const kind = this._kind, version = this._version || '';
      const list = $('rank-list');
      const status = $('rank-status');
      // laden: een draaiend rondje over de lijst (die blijft staan tot de nieuwe er is)
      const content = $('rank-content');
      const save0 = this._save;
      this._loading = (this._loading || 0) + 1;
      content.classList.add('loading');
      try {
        const rows = await this.fetchRows(kind, version);
        const mine = await this.myIds();
        const own = save0 && save0.board && save0.board.id ? await hashId(save0.board.id) : null;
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
          const cells = [`(${ghostAt + 1})`, KH.t('Jij (doet nog niet mee)'), '', '', show(kind, mineVal)];
          for (const c of cells) { const td = document.createElement('td'); td.textContent = c; tr.appendChild(td); }
          tr.title = KH.t('Zo zou je erop staan. Doe mee om echt op de ranglijst te komen!');
          list.appendChild(tr);
        };
        rows.forEach((r, i) => {
          if (i === ghostAt) ghost();
          const tr = document.createElement('tr');
          if (mine.has(r.player)) tr.className = 'mine';
          // dit spel op het podium (en niet verdacht): podiumsporen vrijspelen
          if (i < 3 && own && r.player === own && !r.suspect) this.notePodium(save, i + 1, this._persist);
          const cells = [i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1, r.name, String(r.version).replace(/^(≤?)/, '$1v'), r.day ? KH.t('dag {dag}', { dag: r.day }) : '', show(kind, r.value)];
          for (const c of cells) { const td = document.createElement('td'); td.textContent = c; tr.appendChild(td); }
          // wanneer gehaald (UTC in de database, hier in de lokale tijd): in het wolkje bij de dag
          if (r.achieved_at) tr.children[3].title = KH.t('Gehaald op {tijd}', { tijd: KH.localTime(r.achieved_at) });
          // aanklikken: de uitrusting en outfit van dit record eronder uitklappen
          if (r.kit && typeof r.kit === 'object') {
            tr.classList.add('has-kit');
            tr.title = KH.t('Klik om te zien waarmee {naam} vloog', { naam: r.name });
            tr.onclick = () => this.toggleKit(tr, r.kit, r.achieved_at);
          }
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
      } finally {
        if (--this._loading === 0) content.classList.remove('loading');
      }
    },
  };

  window.addEventListener('DOMContentLoaded', () => {
    $('rank-close').onclick = () => KH.board.close();
    $('ranking').addEventListener('click', (e) => { if (e.target.id === 'ranking') KH.board.close(); });
    smoothHeight($('ranking').querySelector('.board-paper'));
  });

  // Het papier groeit en krimpt soepel mee als de inhoud verandert (ander tabje, andere versie, meedoen …).
  // shown = de hoogte die je ziet; als de inhoud verandert, animeren we van daar naar de nieuwe hoogte.
  function smoothHeight(paper) {
    let shown = 0, animating = false;
    const done = () => { animating = false; paper.style.height = ''; paper.classList.remove('sizing'); };
    new ResizeObserver(() => { if (!animating) shown = paper.offsetHeight; }).observe(paper);
    paper.addEventListener('transitionend', (e) => { if (e.target === paper && e.propertyName === 'height') done(); });
    new MutationObserver(() => {
      const from = animating ? paper.offsetHeight : shown;
      paper.style.height = '';
      const to = paper.offsetHeight;
      shown = to;
      if (!from || !to || Math.abs(to - from) < 2) { if (animating) done(); return; }
      paper.classList.add('sizing');
      paper.style.height = from + 'px';
      void paper.offsetHeight;
      paper.style.height = to + 'px';
      animating = true;
    }).observe(paper, { childList: true, subtree: true, characterData: true });
  }
})();
