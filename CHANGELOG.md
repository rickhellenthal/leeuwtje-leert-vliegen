# Changelog

Wat er per versie veranderd is. Het versienummer staat in `js/config.js` (`KH.version`) en rechtsonder
op het titelscherm en in de werkplaats. Nieuwe dingen: 2.3 → 2.4. Alleen reparaties: 2.3.0 → 2.3.1.
Oudere versies (1 t/m 2.1) staan uitgebreid in [VOORTGANG.md](VOORTGANG.md).

## 2.7.0 — 2026-12-15
- Ranglijst met de records van iedereen (verst, hoogst, snelst, langst in de lucht), met de versie waarmee elk
  record gehaald is. Meedoen is vrijwillig: kies in de werkplaats een naam, dan gaan je records vanzelf mee.
  Records van vóór het meedoen staan erop als "≤ versie". De gegevens staan in Supabase (zie supabase/ranglijst.sql)
- Bij elk record gaan de gegevens van de vlucht mee. Kan het niet (verder of hoger dan topsnelheid × tijd, of het
  record past niet bij de vlucht), dan staat er "mogelijk valsgespeeld" bij
- Stoppen met meedoen kan ook: je records gaan dan echt van de ranglijst af. Op elk spelkaartje zie je of dat spel
  meedoet, en op het vliegplan hangt een briefje zolang je nog niet meedoet (met een kruisje haal je het weg)
- Titelscherm: Leeuwtje op de rots uit het beginfilmpje als achtergrond, en de ranglijst op een eigen papiertje
  dat rechts onder het titelpapier uitsteekt
- Tekst op de plakbriefjes is zwart

## 2.6.0 — 2026-12-15
- Minder dieren op de ijszee, en voorbij het IJspaleis steeds minder: je kon daar van dier naar dier eeuwig
  blijven vliegen
- Platina medailles (13 stuks, 500 maanmunten): bovenop de stapels en één losse. Je ziet ze pas in het
  medaillekistje als je ze hebt
- Voorbij het IJspaleis weer land: eerst de geiservlakte (zwarte lavasteen met mos, spuitende geisers en warme
  poeltjes), vanaf 16,6 km het lavaland met een rode lucht, lavaplassen, vonkjes en rookwolken
- Drie geheime obstakels daar: het Basaltorgel en de Slapende trol op de geiservlakte, de Lavavulkaan in het
  lavaland. Ze komen pas op het vliegplan als je alle gewone obstakels gesloopt hebt en ze zelf tegengekomen bent,
  elk met een geheime medaille
- Het versienummer staat nu ook tijdens het vliegen in beeld (klein, links naast de meters)
- Reparatie: de Spiekbril-melding "nog … m tot je record" stond over de knoppen voor geluid en muziek; nu staat hij
  er links naast
- Reparatie: zijn je springladingen (of andere lading) op, dan staat er linksboven "op" in plaats van "0× (bij botsing)",
  wat leek alsof je ze nog had

## 2.5.0 — 2026-12-15
- Muntjes, ballonnen en vogels vangen klopt met wat je ziet: hoog of snel (uitgezoomd) groeit je vangbereik mee
  met Leeuwtje, die dan groter getekend wordt dan echt
- Nieuwe dieren: neushoorn (duwt je vooruit) en aap (zwaait je omhoog en pikt stiekem lading, maar betaalt ervoor)
  op de savanne; pinguïn (glijbaan) en zeehond (kopt je omhoog) op de ijszee. Dierentuin vraagt nu alle 9 dieren
- Nieuwe stunts: Scheervlucht (4 tellen vlak boven zee), Walvisdouche ondersteboven en Rondje onder de maan
  (met de geheime medaille Maanacrobaat)
- IJsberg en IJspaleis zijn torenhoog: 300 m (was 100) en 400 m (was 110), en ook breder. Je botst alleen waar je
  echt ijs ziet: langs de ijshelling, op de spitsen en tegen de torens, en je kunt tussen de torens door
- [MEDAILLES.md](MEDAILLES.md): alle 76 medailles in tabellen, ook de geheime, met wat je ervoor moet doen

## 2.4.0 — 2026-12-15
- Bouwtekeningen in de Zwarte Markt: schans en brandstof kunnen 6 stappen verder, en de Geheime tank tot +30%
- Versienummer rechtsonder op het titelscherm en in de werkplaats, en dit changelog

## 2.3.1 — 2026-12-15
- Wie al op de maan was geland maar de medaille Maanlander miste (pagina dicht tijdens het filmpje), krijgt die
  alsnog bij het laden, met de maanmunten en de maanspullen in de catalogus
- Filmpjes na de vlucht worden pas bij de uitslag opgeslagen, samen met de medailles

## 2.3.0 — 2026-12-15
- Geheime maanspullen in Apollo-stijl (11 stuks) na de eerste maanlanding; Leeuwtje draagt dan een ruimtepak
- Eigen maanfilmpje bij de eerste maanlanding, met eigen muziek (theremin); het eindfilmpje alleen bij het IJspaleis
- Glinster-hint in de catalogus voor raketcombo's
- Springladingen: blijf je hangen, dan gaan de andere bommen ook af (KABOEM ×n)

## 2.2.0 — 2026-12-15
- Geheim grotje met schatkist, dieren onderweg, raketcombo's, stunts en een eindfilmpje
- Raketspoor per raket (bubbels, stoom, schuim, confetti, lava …)
- Zwarte Markt: vliegliedjes als boekjes, Dubbele lont; de ijszee met IJsberg en IJspaleis
- Engels erbij, met een taalknopje rechtsboven
- Hoog scherm: werkplaats en Zwarte Markt in het midden; na de intro meteen de eerste vlucht

## 2.1.0 — 2026-12-14
- Eerlijker na een balanstest, muziek en geluidjes, de Zwarte Markt in een grot, de maan en de ruimtehelm,
  telefoon en tablet; alles staat in [VOORTGANG.md](VOORTGANG.md)
