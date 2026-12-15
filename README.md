# 🦁 Leeuwtje leert vliegen

Een lanceer-en-upgradespel over Leeuwtje, een babyleeuwtje dat wil leren vliegen.

## Spelen
**Online spelen: https://rickhellenthal.github.io/leeuwtje-leert-vliegen/**

Er is niets te installeren. Lokaal kan ook: open `index.html` in je browser (dubbelklikken werkt).

- **← / →** (of ↑ / ↓): kantelen
- **spatie**: raket (zodra je er een hebt gekocht)
- **Enter**: lanceren vanuit de werkplaats
- In de catalogus: **← / →** bladeren, **Esc** sluiten
- **M** (of het 🎵-knopje rechtsboven): muziek aan/uit; het 🔊-knopje ernaast zet de geluidjes aan/uit
- **Telefoon of tablet**: houd hem liggend. Tijdens het vliegen staan er knoppen op het scherm: ⟲ ⟳ kantelen (links), 🚀 raket en 📦 lading (rechts), ⏸ pauze (linksboven)

Je voortgang wordt automatisch in de browser opgeslagen.
Het spel is er in het Nederlands en het Engels: het kiest vanzelf de taal van je browser (Nederlands als die Nederlands is, anders Engels). Wisselen kan met het **NL/EN**-knopje rechtsboven (naast de geluidsknopjes); die keuze wordt onthouden. Voor testen kan ook `?lang=en` of `?lang=nl` achter de link.
Testtip: open de console van je browser (F12) en typ `KH.geef(5000, 10)` voor 5.000 munten en 10 maanmunten (werkt in de werkplaats van een geopend spel).

## Bestanden
| Bestand | Wat erin staat |
|---|---|
| `js/config.js` | Alle getallen: meters, catalogus-items, prijzen, mijlpalen, natuurkunde |
| `js/flight.js` | Eén vlucht: schans, vliegen, landen, oppakken, obstakels |
| `js/lion.js` | De tekening van Leeuwtje, zijn uiterlijk en zijn spullen |
| `js/draw.js` | Achtergrond, schans, obstakels, camera en HUD |
| `js/ui.js` | Winkel (meters + uitrusting), catalogus en uitslagscherm |
| `js/intro.js` | Intro bij een nieuw spel: Leeuwtje op de rots, vliegbril op, briefje voor Finn |
| `js/music.js` | Muziek, live gemaakt met Web Audio: titel, werkplaats, Zwarte Markt en vliegmuziek met 4 lagen die meegroeien met je snelheid |
| `js/sfx.js` | Geluidseffecten (ook live gemaakt): knoppen, papier, kopen, muntjes, botsen, slopen, raket, wind, water, uitslag |
| `js/main.js` | Spelverloop en hoofdlus |
| `js/lang.js` | Taal kiezen (`?lang=`, het taalknopje of de browser) en `KH.t()`: Nederlandse tekst → Engelse vertaling |
| `js/lang-en*.js` | De Engelse teksten: `lang-en.js` (HTML en spel), `lang-en-ui.js` (winkel, catalogus, markt), `lang-en-config.js` (spullen, mijlpalen, medailles) |
| `js/save.js` | Opslaan en laden |

Ideeën staan in [IDEEEN.md](IDEEEN.md), voortgang in [VOORTGANG.md](VOORTGANG.md) en alle medailles (ook de geheime) in [MEDAILLES.md](MEDAILLES.md).
