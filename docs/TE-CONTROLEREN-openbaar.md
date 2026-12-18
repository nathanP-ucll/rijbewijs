# Te controleren: openbaar (T19, T20, T21)

Niet in de theorie opgenomen of enkel voorzichtig geformuleerd. Hoofdbron: geconsolideerde KB 1/12/1975 (wegcode.be, OPEN-001).

1. **Tramlichten (62ter)**: geen tegenspraak gevonden; betekenis rechtstreeks uit de KB-tekst overgenomen. Geen actie nodig.
2. **Gelijkgrondse trambaan / eigen bedding**: de KB bevat geen aparte definitie of expliciete regel over "wanneer mag je op de trambaan rijden". De theorie leunt enkel op: voorrang spoorvoertuigen (12.1), verbod op sporen buiten de rijbaan (20.1), inhalen/kruisen (15.4, 16.9), parkeerverbod bij belemmering (25.1.6). Uitspraken zoals "stilstaan op de rails mag/mag niet" zijn dus bewust weggelaten. Bronnen om te zoeken: Vias, Departement MOW, De Lijn.
3. **Kruising met tram op eigen bedding**: of zo'n kruising formeel als "overweg" (bord A41-A47) of als een gewone kruising met verkeerslichten/B-borden geldt, niet vastgesteld. Niet in de theorie.
4. **Benaming "Andreaskruis"**: staat niet letterlijk in de KB; A45/A47 zijn de overwegborden (enkel/dubbel spoor). Naam uit algemene kennis, controleer bij Vias/Mobilit.
5. **E-borden voor haltes**: de KB bevat geen E-bord voor bus/tramhaltes (E-borden gaan over parkeren). Haltebord heeft geen code in de KB. F19 = eenrichtingsverkeer, geen openbaarvervoerbord. B-borden voor bus/tram niet gevonden. Opdracht vermeldde ze; niet opgenomen.
6. **Voorrang bus bij vertrek uit halte**: bevestigd, enkel binnen de bebouwde kom (art. 39), enkel bus en trolleybus.
7. **Overgangsdatum busstrook taxi/schoolvervoer**: omzendbrief AWV 2024/13 noemt 1 januari 2027, de huidige KB-tekst (art. 85.33) noemt 31 mei 2027. Theorie volgt de KB-tekst; datum later opnieuw nakijken.
8. **Nieuwe wegcode 1 juni 2027**: nieuwe regels voor busstrook/tram (onder meer gerapporteerd: stilstaan/parkeren op busstrook verboden) komen van commerciële sites en zijn niet geverifieerd; niet opgenomen. Cursus vermeldt enkel de datum. *(Update 18/12/2026: uitgesteld naar 1 januari 2028, zie wegcode.be-nieuws van 9/12/2026.)*
9. **Strafgraden** (bv. overtreding rode lichten/overweg): niet geverifieerd, niet opgenomen.
10. **Pech op overweg, plaats van de locatiegegevens**: bronnen spreken elkaar licht tegen (sticker op paal vs. op lichtmast). Theorie zegt enkel "locatiegegevens ter plaatse".

## Herwerking hoofdstuk Openbaar vervoer (h6.json, 2026-12-13)
11. **Overgangsregel busstrook na 2027**: data/boek/h1.json zegt dat de overgangsregel voor taxi's en schoolvervoer volgens de nieuwe Code tot 1 juni 2030 loopt. Niet bevestigd in een officiële bron (mobilit.belgium.be noemt het niet). In h6 staat enkel de huidige regel (tot 31 mei 2027, KB art. 85.33).
12. **Voetgangers en tramoversteekplaats (art. 42.4.6)**: uit het hoofdstuk gelaten (regel voor voetgangers, pagina werd te vol). Kan terug als aparte zin als het nodig blijkt.
13. **Bus die halte verlaat**: in de Belgische wegcode (art. 39) bestaat geen bord achteraan de bus en geen snelheidsvoorwaarde (dat is een Nederlandse regel). Niet opnemen.
14. **Oude schema's met fouten** (scripts/schemas/extra-b.js, niet meer gebruikt in h6): schema-busstrook-toegang ('bus en tram altijd', 'taxi enkel als het bord het zegt' klopt niet met de overgangsregel tot 31 mei 2027), schema-overweg-pech (slagboom aan de noordkant staat aan de verkeerde kant voor rechts verkeer), schema-halte-parkeerverbod (voetganger aan sporen zonder oversteekplaats). Vervangen door schema-openbaar-busstrook-wie, schema-openbaar-overweg-pech en schema-openbaar-halte-parkeren.
15. **Nieuwe Code (gepland 1 januari 2028)**: stilstaanverbod op busstroken en waar de tram gehinderd wordt, en afslaan via de busstrook enkel waar de streep onderbroken is: bron mobilit.belgium.be/nl/weg/rijden/code-van-de-openbare-weg. Opnieuw nakijken in de definitieve tekst van de Code.
16. **Uitstel naar 1 januari 2028** (wegcode.be-nieuws 9 december 2026; KB-pagina wegcode.be: KB 1975 treedt buiten werking op 1 januari 2028). Nog verouderd en niet door mij aan te passen: data/theorie/openbaar.json blok openbaar-nieuwe-wegcode (zegt 1 juni 2027), bron OPEN-004 (1 juni 2027) en de mobilit-pagina over de Code (1 juni 2027). Er is nog geen bron-id voor het nieuwsbericht over 2028. Art. 85.33 (taxi en schoolvervoer tot 31 mei 2027) staat op 13 december 2026 nog ongewijzigd in de KB-tekst.
