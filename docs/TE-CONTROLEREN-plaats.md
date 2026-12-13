# Te controleren - thema plaats en snelwegen (les 3)

Algemeen: alle artikelnummers/afstanden komen uit de tekst van het KB van 1/12/1975 op wegcode.be (opgehaald 2026-11-02) en zijn via een samenvattende lezing verwerkt; de oorspronkelijke tekst kon niet letterlijk geciteerd worden. Een menselijke steekproef tegen ejustice/wegcode.be wordt aanbevolen voor de onderstaande punten.

## Uit de theorie gelaten (niet bevestigd)
- **Gele doorlopende streep langs de rijbaanrand**: art. 75.1.2 kent enkel de gele ONDERBROKEN streep (parkeerverbod). Nederlandse bronnen noemen een doorgetrokken gele streep met stilstaanverbod; Belgisch forum zegt dat die niet bestaat. Niet opgenomen.
- **Parkeer-/stilstaanverbod op minder dan 20 m vóór verkeersborden** (art. 24, 10deg) en de **uitzondering voor voertuigen tot 1,65 m bij hoge borden/lichten**: slechts via één samenvatting gezien; niet opgenomen. (20 m vóór verkeerslichten wel opgenomen; ook bevestigd door een zoekresultaat van politiedocument, niet rechtstreeks leesbaar: 403.)
- **Art. 17.2 reikwijdte**: samenvatting zegt dat het verbod geldt voor "motorfietsen, gespannen en voertuigen met meer dan twee wielen"; reikwijdte (welke ingehaalde voertuigen) en 17.2 6deg (neerslag, vrachtwagens > 7,5 t, uitzonderingen) niet opgenomen. In de theorie staat enkel "links inhalen verboden" per geval.
- **Wettelijke grondslag voor stilstaan bij pech op de pechstrook**: art. 21.4 verbiedt stilstaan; praktische richtlijn komt van Touring (naar pechstrook). Een bron met de exacte regel (overmacht/uitzondering) ontbreekt.
- **Betekenis van F13 en F15**: art. 9.3.1, 16.2, 19.6 en 21.3 verwijzen ernaar; de omschrijving van de borden zelf stond niet in de leesbare tekst (alleen als afbeeldingen). In de theorie worden ze enkel genoemd als "borden die de richting/rijstrook aanwijzen"; controleer officiële benaming.
- **Zebrapad: ook 5 m ná het zebrapad?** Bronnen spreken elkaar tegen (NL-bronnen vs. Belgische tekst: enkel 5 m ervoor, op de rijbaan). Enkel "ervoor" opgenomen.

## Opgenomen maar graag dubbelchecken
- Blauwe zone: 9-18 u, max. 2 u (art. 27.1) en de modeluur-aanduiding (schijf op eerstvolgende streepje na aankomst, FOD FAQ).
- Art. 27.5 langdurig parkeren (24 u / 8 u / 3 u).
- Fietspadregels 9.1.2 voor bromfiets klasse B en speed pedelec (50 km/u-grens); de nieuwe code 2027 wijzigt dit.
- Motorfiets op reddingsstrook (50 km/u / 20 km/u): bron is de FOD-FAQ (huidige regel); art. 16.2bis vermeldt dezelfde cijfers voor filerijden.
- Busstrook: wie er allemaal op mag (art. 72.5 a-j) wordt niet opgesomd; omzendbrief MOW/AWV/2024/13 enkel via zoekresultaat gelezen, niet volledig geopend (PLAA-007).
- Boetebedragen werden bewust niet opgenomen (Touring noemt eerste graad; bedrag kan wijzigen).

## Staat van de regelgeving (2026-11)
- Het KB 1975 is nog in werking; de nieuwe **Code van de openbare weg** gaat in op **1 juni 2027** (uitgesteld van 1/9/2026): o.a. afschaffing halfmaandelijks beurtelings parkeren, C35 ook voor motorfietsen, stilstaanverbod bijkomend op busstroken/rotondes/plaatsen voor personen met een handicap, gevarendriehoek niet meer altijd verplicht. In de theorie enkel als "toekomst"-kader.
- KB 12/3/2023: busstrook en bijzondere overrijdbare bedding maken geen deel meer uit van de rijbaan (verwerkt).
- "Voorrang verliezen na stoppen" valt buiten dit thema (thema voorrang).

## Hoofdstuk plaats op de weg (herschreven 2026-12)
- **Datum nieuwe Code**: uitgesteld naar 1 januari 2028 (wegcode.be nieuws 9/12/2026). Het KB 1975 geldt tot en met 31 december 2027. De paragraaf heet nu "Wat verandert er met de nieuwe wegcode?" en noemt geen 1 juni 2027 meer. De lijst met wijzigingen volgt de korte samenvatting van wegcode.be (2028). **Weggelaten** omdat die samenvatting ze niet (meer) noemt, terwijl de FOD-pagina (PLAA-003, verouderd) dat wel doet: einde van beurtelings parkeren en "motorfietsen mogen de reddingsstrook gebruiken". Die tweede mag volgens de FOD-FAQ nu al onder voorwaarden. Ook weggelaten: "motorfietsen mogen alle richtingaanwijzers gebruiken bij filefilteren" (niet relevant voor rijbewijs B).
- **Nieuwe oefeningen L3-PL01 tot L3-PL06** (data/oefeningen/les3-plaats-nieuw.json) moeten nog geverifieerd worden. De pagina's h7-3-2, h7-6-2, h7-6-3, h7-7-3, h7-8-3 en h7-9-1 hebben daarom nog geen oefening-blok, maar een veld `oefeningNaVerificatie`. Na status ok verplaats je het id naar een oefening-blok. L3-PL06 vraagt naar de geplande datum en moet mee aangepast worden als die nog verschuift.
- **Parkeren op een rijbaan met rijstroken**: een middenstreep verdeelt de rijbaan in rijstroken (definitie rijstrook). Op zo'n rijbaan is parkeren verboden, behalve met een parkeerbord. De oude schema's `schema-parkeren-rijbaan` en `schema-gele-streep` tonen een geparkeerde auto (met groen vinkje) op een rijbaan met middenstreep. Ze worden niet meer gebruikt in dit hoofdstuk en zijn vervangen door `schema-plaats3-parkeren-rijbaan` (rijbaan zonder strepen). Ook `schema-halte-parkeerverbod` (links rijdend verkeer) en `schema-nieuwe-wegcode-2027-plaats` (verouderde datum) worden niet gebruikt.
- **L3-014** (koppel inhaalverbodsborden): de tekst "Verbod links in te halen voor voertuigen met meer dan twee wielen" kan gelezen worden als "verbod vóór zulke voertuigen". De wegcode zegt dat je zulke voertuigen niet mag inhalen. Beter herformuleren.
- **20 m voor verkeersborden** staat letterlijk in de wegcode, voor alle verkeersborden. De uitzondering (voertuig tot 1,65 m hoog, onderkant van bord of licht minstens 2 m boven de rijbaan) geldt alleen voor verkeersborden en voor lichten buiten kruispunten. Zo staat het in het boek.
- **Theorie data/theorie/plaats.json is niet aangepast** (buiten opdracht). Ze zegt nog "links van de middenlijn" (richting-wijzigen-afslaan, voorsorteren) en "zichtbaar vanaf de oprit" (parkeerverbod-plaatsen). Ze verwijst ook naar schema's die niet bestaan (bv. schema-parkeerschijf, schema-achteruitrijden).
- **Overlap met andere hoofdstukken**: de busstrook (hoofdstuk openbaar vervoer) en de zijdelingse afstand tot fietsers (hoofdstuk voetgangers en fietsers) staan niet als aparte pagina in dit hoofdstuk. Van de zijdelingse afstand staat er wel 1 zin bij links inhalen.
- **Gewesten**: de artikels over plaats, inhalen, stilstaan en parkeren hebben op wegcode.be geen gewestelijke varianten. Het boek zegt daarom dat ze in heel België gelden. Bedragen en zones voor betalend parkeren worden niet genoemd.
