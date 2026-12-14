// Spelvoortgang: opslaan in de browser (localStorage).
KH.newSave = function () {
  const meters = {};
  for (const key of KH.meterOrder) meters[key] = 0;
  const owned = {}, equipped = {};
  for (const cat of KH.catalogOrder) {
    const first = KH.catalog[cat].items[0].id;
    owned[cat] = [first];
    equipped[cat] = first;
  }
  return {
    money: 0,
    day: 1,
    meters,
    owned,
    equipped,
    damage: {},          // id van obstakel → opgelopen schade (blijft over dagen heen staan)
    timesBroken: {},     // id van obstakel → hoe vaak gesloopt
    records: { distance: 0, height: 0, speed: 0, duration: 0 },
    milestones: {},      // 'afstand-2' → dag waarop behaald
    medals: {},          // id van medaille → dag waarop behaald
    moon: 0,             // maanmunten (van medailles) voor de Zwarte Markt
    bonus: {},           // id van Zwarte-Markt-upgrade → niveau
    rampAngle: 0,        // eigen schanshoek (graden) met de Schansvijl; 0 = standaard
    totalCoins: 0,
  };
};

// Drie opslagplekken. Plek 1 gebruikt de oude sleutel, zodat een bestaand spel daar gewoon staat.
KH.saveSlots = 3;
KH.slotKey = (slot) => (slot <= 1 ? KH.config.saveKey : `${KH.config.saveKey}-slot${slot}`);
KH.slotExists = (slot) => { try { return !!localStorage.getItem(KH.slotKey(slot)); } catch (e) { return false; } };
KH.deleteSlot = (slot) => { try { localStorage.removeItem(KH.slotKey(slot)); } catch (e) { /* niets */ } };

// Spullen die uit de winkel zijn gehaald: wie ze had, krijgt zijn geld terug.
KH.retiredItems = { payload: { kompas: 3500 } }; // Windkompas: te sterk (gratis afstand bij elke lange zweefvlucht)

KH.loadSave = function (slot = 1) {
  try {
    const raw = localStorage.getItem(KH.slotKey(slot));
    if (!raw) return KH.newSave();
    // Vul ontbrekende velden aan, zodat oude saves blijven werken als er iets bijkomt.
    const fresh = KH.newSave();
    const data = JSON.parse(raw);
    for (const [cat, items] of Object.entries(KH.retiredItems)) {
      const owned = (data.owned && data.owned[cat]) || [];
      for (const [id, refund] of Object.entries(items)) {
        if (!owned.includes(id)) continue;
        data.owned[cat] = owned.filter((o) => o !== id);
        data.money = (data.money || 0) + refund;
        if (data.equipped && data.equipped[cat] === id) data.equipped[cat] = fresh.equipped[cat];
      }
    }
    return {
      ...fresh, ...data,
      meters: { ...fresh.meters, ...data.meters },
      owned: { ...fresh.owned, ...data.owned },
      equipped: { ...fresh.equipped, ...data.equipped },
      records: { ...fresh.records, ...data.records },
      damage: { ...data.damage },
      timesBroken: { ...data.timesBroken },
      milestones: { ...data.milestones },
      medals: { ...data.medals },
      bonus: { ...data.bonus },
    };
  } catch (e) {
    console.warn('Opslag kon niet geladen worden', e);
    return KH.newSave();
  }
};

KH.storeSave = function (save, slot = 1) {
  try {
    save.savedAt = Date.now();
    localStorage.setItem(KH.slotKey(slot), JSON.stringify(save));
    return true;
  } catch (e) {
    console.warn('Opslaan mislukt', e);
    return false;
  }
};

// Helpers
KH.item = (cat, id) => KH.catalog[cat].items.find((it) => it.id === id) || KH.catalog[cat].items[0];
KH.gear = (save, cat) => KH.item(cat, save.equipped[cat]);
KH.meterValue = (save, key) => KH.meters[key].value(save.meters[key]);
KH.looks = (save) => ({
  sled: KH.gear(save, 'sled').look,
  wings: KH.gear(save, 'wings').look,
  rocket: KH.gear(save, 'rocket').look,
  payload: KH.gear(save, 'payload').look,
});
