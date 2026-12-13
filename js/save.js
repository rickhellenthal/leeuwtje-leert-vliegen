// Spelvoortgang: opslaan in de browser (localStorage).
KH.newSave = function () {
  const levels = {};
  for (const key of KH.upgradeOrder) levels[key] = 0;
  return {
    money: 0,
    day: 1,
    levels,
    broken: {},          // id van gesloopte obstakels → true
    records: { distance: 0, height: 0, speed: 0 },
    totalCoins: 0,
  };
};

KH.loadSave = function () {
  try {
    const raw = localStorage.getItem(KH.config.saveKey);
    if (!raw) return KH.newSave();
    // Vul ontbrekende velden aan, zodat oude saves blijven werken als er iets bijkomt.
    const fresh = KH.newSave();
    const data = JSON.parse(raw);
    return {
      ...fresh, ...data,
      levels: { ...fresh.levels, ...data.levels },
      records: { ...fresh.records, ...data.records },
      broken: { ...data.broken },
    };
  } catch (e) {
    console.warn('Opslag kon niet geladen worden', e);
    return KH.newSave();
  }
};

KH.storeSave = function (save) {
  try {
    localStorage.setItem(KH.config.saveKey, JSON.stringify(save));
  } catch (e) {
    console.warn('Opslaan mislukt', e);
  }
};

// Huidige statistieken van een upgrade-categorie.
KH.stat = function (save, key) {
  return KH.upgrades[key].levels[save.levels[key]];
};
