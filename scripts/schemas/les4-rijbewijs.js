'use strict';
// Extra schema's voor hoofdstuk 'Rijbewijs en examen' (les 4).
// Genereert site/img/schemas/schema-rijbewijs4-*.svg en data/schemas-extra-les4-rijbewijs.json (type 'uitleg').
// Gebruik: node scripts/schemas/les4-rijbewijs.js
// Regels: geen bordcodes in zichtbare tekst, elke SVG heeft <title> + <desc>.
// Bronnen (gecontroleerd 18 december 2026): vlaanderen.be (rijbewijs B: theorie-examen, oefenperiode,
// vormingsmoment, praktijkexamen (verloop en beoordeling), aanvragen, welke voertuigen, terugkommoment),
// GOCA Vlaanderen, wegcode.be (nieuws 17-11-2026), Wegverkeerswet (Justel). Zie data/bronnen/rijbewijs.json.
const fs = require('fs');
const path = require('path');
const { Svg, C, f, ROOT } = require('./lib');

const GRN = '#1f9d55', RED = '#d63a3a', ORA = '#f08a1c', BLU = '#2f6fd6', YEL = '#e8b10e', INK = C.ink;
const PAPER = '#e9edf3', EDGE = '#c9d1de', MUTED = '#5b6577';

const THEORIE = {};
for (const fn of fs.readdirSync(path.join(ROOT, 'data', 'theorie'))) {
  if (!fn.endsWith('.json')) continue;
  const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'theorie', fn), 'utf8'));
  for (const b of d.blokken || []) THEORIE[b.id] = b;
}
const LIST = [];
function mk(naam, title, desc, tb, bron, draw, opt = {}) {
  if (tb && !THEORIE[tb]) throw new Error('theorieblok bestaat niet: ' + tb);
  const s = new Svg(naam, title, desc, opt);
  s.rect(0, 0, s.w, s.h, PAPER);
  draw(s);
  const e = s.finish({ theorieblok: tb, bronnen: bron });
  e.type = 'uitleg';
  LIST.push(e);
  return e;
}

// ---- tekenhulpen
const T = (s, x, y, str, size = 18, fill = INK, weight = 600, anchor = 'middle') => s.text(x, y, str, { size, fill, weight, anchor });
const card = (s, x, y, w, h, o = {}) => s.add(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${o.rx == null ? 14 : o.rx}" fill="${o.fill || '#fff'}" stroke="${o.stroke || EDGE}" stroke-width="${o.sw || 2}"/>`);
const band = (s, x, y, w, kleur) => s.rect(x + 14, y, w - 28, 6, kleur, 'rx="3"');
function mark(s, x, y, ok, r = 16) {
  s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${ok ? GRN : RED}" stroke="#fff" stroke-width="2.5"/>`);
  const a = r * 0.45;
  if (ok) s.add(`<path d="M${f(x - a)},${f(y)} L${f(x - a / 3)},${f(y + a * 0.8)} L${f(x + a)},${f(y - a * 0.7)}" fill="none" stroke="#fff" stroke-width="${f(r / 4)}" stroke-linecap="round" stroke-linejoin="round"/>`);
  else s.add(`<g stroke="#fff" stroke-width="${f(r / 4)}" stroke-linecap="round"><line x1="${f(x - a)}" y1="${f(y - a)}" x2="${f(x + a)}" y2="${f(y + a)}"/><line x1="${f(x + a)}" y1="${f(y - a)}" x2="${f(x - a)}" y2="${f(y + a)}"/></g>`);
}
function num(s, x, y, n, kleur = INK, r = 17) {
  s.circle(x, y, r, kleur, 'stroke="#fff" stroke-width="3"');
  T(s, x, y + r * 0.38, String(n), r * 1.15, '#fff', 800);
}
function pill(s, x, y, str, kleur, w) {
  const ww = w || str.length * 9.6 + 26;
  s.add(`<rect x="${f(x - ww / 2)}" y="${f(y - 17)}" width="${f(ww)}" height="30" rx="15" fill="${kleur}"/>`);
  T(s, x, y + 4, str, 16, '#fff', 800);
}
const bar = (s, y, str, fill = INK, size = 19) => { s.add(`<rect x="30" y="${f(y)}" width="740" height="50" rx="12" fill="${fill}"/>`); T(s, 400, y + 32, str, size, '#fff', 700); };

// iconen (gecentreerd op x,y, ongeveer 60 px breed)
const icon = {
  scherm(s, x, y) { s.add(`<g transform="translate(${f(x)} ${f(y)})"><rect x="-30" y="-24" width="60" height="40" rx="5" fill="#cfe6f7" stroke="${INK}" stroke-width="4"/><rect x="-5" y="16" width="10" height="8" fill="${INK}"/><rect x="-16" y="23" width="32" height="5" rx="2" fill="${INK}"/><text x="0" y="5" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="22" font-weight="800" text-anchor="middle" fill="${INK}">?</text></g>`); },
  kaart(s, x, y, kleur = '#fff') { s.add(`<g transform="translate(${f(x)} ${f(y)})"><rect x="-30" y="-20" width="60" height="40" rx="6" fill="${kleur}" stroke="${INK}" stroke-width="4"/><rect x="-22" y="-11" width="16" height="20" rx="3" fill="#f2c9a6" stroke="${INK}" stroke-width="2"/><g stroke="${INK}" stroke-width="3" stroke-linecap="round"><line x1="0" y1="-8" x2="22" y2="-8"/><line x1="0" y1="0" x2="22" y2="0"/><line x1="0" y1="8" x2="14" y2="8"/></g></g>`); },
  lbord(s, x, y, k = 1) { s.add(`<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><rect x="-22" y="-22" width="44" height="44" rx="6" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M-8 -13 L-8 12 L10 12" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="miter"/></g>`); },
  stuur(s, x, y) { s.add(`<g transform="translate(${f(x)} ${f(y)})" fill="none" stroke="${INK}" stroke-width="5"><circle r="24"/><circle r="5" fill="${INK}"/><line x1="-24" y1="0" x2="-5" y2="0"/><line x1="5" y1="0" x2="24" y2="0"/><line x1="0" y1="5" x2="0" y2="24"/></g>`); },
  gemeente(s, x, y) { s.add(`<g transform="translate(${f(x)} ${f(y)})" stroke="${INK}" stroke-width="3" fill="#d9dde4"><path d="M-30 -8 L0 -26 L30 -8 Z"/><rect x="-26" y="-8" width="52" height="6"/><rect x="-22" y="-2" width="7" height="22"/><rect x="-7" y="-2" width="7" height="22"/><rect x="8" y="-2" width="7" height="22"/><rect x="-30" y="20" width="60" height="6"/></g>`); },
  groep(s, x, y) { for (const [dx, c] of [[-22, '#7aa6e0'], [22, '#f0b47a'], [0, '#9fd3a8']]) { s.circle(x + dx, y - 12, 9, c, `stroke="${INK}" stroke-width="2.5"`); s.add(`<path d="M${f(x + dx - 13)} ${f(y + 18)} Q${f(x + dx - 13)} ${f(y - 2)} ${f(x + dx)} ${f(y - 2)} Q${f(x + dx + 13)} ${f(y - 2)} ${f(x + dx + 13)} ${f(y + 18)} Z" fill="${c}" stroke="${INK}" stroke-width="2.5"/>`); } },
  persoon(s, x, y, kleur = '#7aa6e0', k = 1) { s.add(`<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><circle cx="0" cy="-16" r="11" fill="#f2c9a6" stroke="${INK}" stroke-width="3"/><path d="M-18 22 Q-18 -2 0 -2 Q18 -2 18 22 Z" fill="${kleur}" stroke="${INK}" stroke-width="3"/></g>`); },
  klok(s, x, y) { s.add(`<g transform="translate(${f(x)} ${f(y)})"><circle r="24" fill="#fff" stroke="${INK}" stroke-width="4"/><line x1="0" y1="0" x2="0" y2="-15" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><line x1="0" y1="0" x2="11" y2="6" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g>`); },
  maan(s, x, y) { s.add(`<path d="M${f(x + 6)} ${f(y - 22)} A22 22 0 1 0 ${f(x + 18)} ${f(y + 14)} A17 17 0 1 1 ${f(x + 6)} ${f(y - 22)} Z" fill="#f2d16b" stroke="${INK}" stroke-width="3"/>`); },
  boek(s, x, y) { s.add(`<g transform="translate(${f(x)} ${f(y)})" fill="#fff" stroke="${INK}" stroke-width="3"><path d="M0 -16 Q-14 -24 -30 -20 L-30 20 Q-14 16 0 24 Z"/><path d="M0 -16 Q14 -24 30 -20 L30 20 Q14 16 0 24 Z"/></g>`); },
  wereld(s, x, y) { s.add(`<g transform="translate(${f(x)} ${f(y)})" fill="none" stroke="${INK}" stroke-width="3.5"><circle r="24" fill="#cfe6f7"/><ellipse rx="10" ry="24"/><line x1="-24" y1="0" x2="24" y2="0"/><path d="M-20 -12 Q0 -6 20 -12 M-20 12 Q0 6 20 12"/></g>`); },
  doos(s, x, y) { s.add(`<g transform="translate(${f(x)} ${f(y)})" stroke="${INK}" stroke-width="3"><path d="M-24 -10 L0 -22 L24 -10 L0 2 Z" fill="#e6c08a"/><path d="M-24 -10 L-24 16 L0 28 L0 2 Z" fill="#d2a666"/><path d="M24 -10 L24 16 L0 28 L0 2 Z" fill="#c09050"/><text x="0" y="-4" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="14" font-weight="800" text-anchor="middle" fill="${INK}" stroke="none">€</text></g>`); },
  spiegel(s, x, y) { s.add(`<g transform="translate(${f(x)} ${f(y)})"><rect x="-34" y="-12" width="30" height="20" rx="8" fill="#cfe6f7" stroke="${INK}" stroke-width="3"/><rect x="4" y="-12" width="30" height="20" rx="8" fill="#cfe6f7" stroke="${INK}" stroke-width="3"/><line x1="-19" y1="-12" x2="-19" y2="-22" stroke="${INK}" stroke-width="3"/><line x1="19" y1="-12" x2="19" y2="-22" stroke="${INK}" stroke-width="3"/></g>`); }
};
// zijaanzicht auto (naar rechts), x,y = midden onderkant carrosserie
function zijAuto(s, x, y, kleur = BLU, k = 1, o = {}) {
  let g = `<g transform="translate(${f(x)} ${f(y)}) scale(${k})">`;
  if (o.bestel) g += `<path d="M-70 0 L-70 -58 L30 -58 L52 -30 L70 -26 L70 0 Z" fill="${kleur}" stroke="${INK}" stroke-width="3"/><path d="M34 -52 L50 -30 L34 -30 Z" fill="#cfe6f7" stroke="${INK}" stroke-width="2"/>`;
  else g += `<path d="M-66 0 L-66 -24 L-42 -28 L-24 -48 L26 -48 L44 -28 L66 -22 L66 0 Z" fill="${kleur}" stroke="${INK}" stroke-width="3"/><path d="M-20 -43 L-2 -43 L-2 -29 L-34 -29 Z M3 -43 L22 -43 L36 -29 L3 -29 Z" fill="#cfe6f7" stroke="${INK}" stroke-width="2"/>`;
  g += `<circle cx="-40" cy="0" r="13" fill="${INK}"/><circle cx="-40" cy="0" r="5" fill="#ccc"/><circle cx="40" cy="0" r="13" fill="${INK}"/><circle cx="40" cy="0" r="5" fill="#ccc"/>`;
  if (o.trekhaak) g += `<rect x="-78" y="-8" width="12" height="4" fill="${INK}"/>`;
  g += '</g>';
  s.add(g);
}
// aanhangwagen (zijaanzicht), x,y = midden onderkant, trekt naar rechts
function aanhang(s, x, y, w = 90, h = 40, kleur = '#c9d1de') {
  s.add(`<g transform="translate(${f(x)} ${f(y)})"><rect x="${f(-w / 2)}" y="${f(-h - 6)}" width="${f(w)}" height="${f(h)}" rx="4" fill="${kleur}" stroke="${INK}" stroke-width="3"/><line x1="${f(w / 2)}" y1="-12" x2="${f(w / 2 + 26)}" y2="-8" stroke="${INK}" stroke-width="4"/><circle cx="0" cy="0" r="11" fill="${INK}"/><circle cx="0" cy="0" r="4" fill="#ccc"/></g>`);
}

// =====================================================================
// 1. Tijdlijn: van theorie-examen tot terugkommoment
mk('schema-rijbewijs4-tijdlijn', 'De weg naar rijbewijs B',
  'Een verticale tijdlijn met zes stappen. 1 Theorie-examen, vanaf 17 jaar: 50 vragen in een Vlaams examencentrum. 2 Voorlopig rijbewijs: met begeleider vanaf 17 jaar of zonder begeleider vanaf 18 jaar. 3 Oefenen op de openbare weg met een L-teken, minstens 5 maanden. 4 Praktijkexamen, vanaf 18 jaar: gevaarherkenningstest en een rit op de weg. 5 Na het slagen vraag je je rijbewijs aan bij je gemeente of via BelDrive. 6 Terugkommoment van 4 uur, 6 tot 9 maanden later. Onderaan: een geslaagd theorie-examen blijft 3 jaar geldig, doe je praktijkexamen binnen die tijd.',
  'rijbewijs-traject', ['RIJB-005', 'RIJB-001', 'RIJB-002', 'RIJB-004'], (s) => {
    s.titel('De weg naar rijbewijs B');
    const rows = [
      ['Theorie-examen', '50 vragen, in een Vlaams examencentrum', 'vanaf 17 jaar', BLU, 'scherm'],
      ['Voorlopig rijbewijs', 'met of zonder begeleider', '17 of 18 jaar', BLU, 'kaart'],
      ['Oefenen op de weg', 'met een L-teken op de achterruit', 'minstens 5 maanden', ORA, 'lbord'],
      ['Praktijkexamen', 'gevaarherkenning en een rit op de weg', 'vanaf 18 jaar', GRN, 'stuur'],
      ['Rijbewijs aanvragen', 'bij je gemeente of via BelDrive', 'na het slagen', GRN, 'gemeente'],
      ['Terugkommoment', '4 uur, verplicht', '6 tot 9 maanden later', '#8e5bd1', 'groep']
    ];
    const y0 = 70, dy = 74;
    s.line(70, y0 + 30, 70, y0 + 30 + dy * 5, '#9aa3b2', 6);
    rows.forEach(([kop, sub, wanneer, kleur, ic], i) => {
      const y = y0 + i * dy;
      card(s, 110, y, 660, 62);
      num(s, 70, y + 31, i + 1, kleur, 19);
      icon[ic](s, 160, y + 31);
      T(s, 210, y + 26, kop, 21, INK, 800, 'start');
      T(s, 210, y + 50, sub, 16, MUTED, 600, 'start');
      pill(s, 668, y + 31, wanneer, kleur, 180);
    });
    bar(s, 530, 'Je theorie-examen blijft 3 jaar geldig: doe je praktijkexamen binnen die tijd.', INK, 18);
  });

// =====================================================================
// 2. Herkansen bij het theorie-examen
mk('schema-rijbewijs4-herkansen', 'Gezakt voor het theorie-examen? Zo herkans je',
  'Een rij met vijf pogingen voor het theorie-examen. Pogingen 1 en 2: lessen zijn niet verplicht. Na 2 keer zakken volg je eerst 12 uur theorieles bij een erkende rijschool en breng je het getuigschrift mee naar je 3de poging. Pogingen 3 en 4. Na 4 keer zakken hoef je die lessen niet opnieuw te volgen. Na 5 keer zakken mag je een vertraagd examen vragen, ook zonder attest. Onderaan: herkansen kan, maar nooit op dezelfde dag.',
  'rijbewijs-theorie-examen-herkansing-geldigheid', ['RIJB-001'], (s) => {
    s.titel('Gezakt? Zo herkans je');
    const xs = [90, 230, 430, 570, 720];
    xs.forEach((x, i) => {
      card(s, x - 55, 90, 110, 90, { fill: '#fff' });
      T(s, x, 125, 'Poging', 17, MUTED, 700);
      T(s, x, 162, String(i + 1), 34, INK, 800);
    });
    s.arrow(150, 135, 166, 135, '#9aa3b2', 5);
    s.arrow(490, 135, 506, 135, '#9aa3b2', 5);
    s.arrow(630, 135, 656, 135, '#9aa3b2', 5);
    // tussen 2 en 3: verplichte lessen
    s.arrow(290, 135, 370, 135, RED, 6);
    const kaartje = (x, y, w, kleur, regels, ic) => {
      card(s, x, y, w, 170);
      band(s, x, y, w, kleur);
      if (ic) ic(x + w / 2, y + 48);
      regels.forEach((r, i) => T(s, x + w / 2, y + 100 + i * 24, r, i === 0 ? 19 : 16, i === 0 ? kleur : MUTED, i === 0 ? 800 : 600));
    };
    kaartje(30, 220, 230, GRN, ['Poging 1 en 2', 'lessen zijn niet', 'verplicht'], (x, y) => icon.scherm(s, x, y));
    kaartje(285, 220, 230, RED, ['2 keer gezakt', 'eerst 12 uur theorieles', 'bij een erkende rijschool'], (x, y) => icon.boek(s, x, y));
    kaartje(540, 220, 230, BLU, ['5 keer gezakt', 'vertraagd examen mag,', 'ook zonder attest'], (x, y) => icon.klok(s, x, y));
    T(s, 400, 425, 'Na 4 keer zakken moet je de 12 uur theorieles niet opnieuw volgen.', 18, INK, 700);
    bar(s, 460, 'Herkansen kan, maar nooit op dezelfde dag.', INK, 20);
  }, { h: 540 });

// =====================================================================
// 3. Vanaf 1 januari 2027: theorie in een Vlaams examencentrum
mk('schema-rijbewijs4-vlaams-centrum', 'Vanaf 1 januari 2027: theorie en praktijk in Vlaanderen',
  'Drie rijen. Theorie-examen in een Vlaams examencentrum, dan praktijkexamen in Vlaanderen: mag (groen vinkje). Theorie-examen in Brussel, dan praktijkexamen in Vlaanderen: mag niet meer (rood kruis). Theorie-examen in Wallonië, dan praktijkexamen in Vlaanderen: mag niet meer (rood kruis). Onderaan: er is geen overgangsregeling.',
  'rijbewijs-theorie-examen-herkansing-geldigheid', ['RIJB-001', 'RIJB-004'], (s) => {
    s.titel('Vanaf 1 januari 2027');
    T(s, 400, 88, 'Praktijkexamen in Vlaanderen? Dan ook je theorie-examen in Vlaanderen.', 19, INK, 700);
    const rij = (y, waar, ok, kleur) => {
      card(s, 40, y, 300, 90);
      icon.scherm(s, 95, y + 45);
      T(s, 140, y + 38, 'Theorie-examen', 18, MUTED, 700, 'start');
      T(s, 140, y + 66, waar, 22, kleur, 800, 'start');
      s.arrow(352, y + 45, 440, y + 45, ok ? GRN : RED, 7);
      card(s, 455, y, 230, 90);
      icon.stuur(s, 505, y + 45);
      T(s, 545, y + 38, 'Praktijkexamen', 18, MUTED, 700, 'start');
      T(s, 545, y + 66, 'in Vlaanderen', 20, INK, 800, 'start');
      mark(s, 730, y + 45, ok, 24);
    };
    rij(120, 'in Vlaanderen', true, GRN);
    rij(235, 'in Brussel', false, RED);
    rij(350, 'in Wallonië', false, RED);
    bar(s, 470, 'Er is geen overgangsregeling.', INK, 20);
  }, { h: 550 });

// =====================================================================
// 4. Twee voorlopige rijbewijzen: M36 en M18 (+ M12)
mk('schema-rijbewijs4-modellen', 'Voorlopig rijbewijs: met of zonder begeleider',
  'Twee kaarten naast elkaar. Links het voorlopig rijbewijs met begeleider (M36): vanaf 17 jaar, 36 maanden geldig, je rijdt altijd met een of twee begeleiders, rijles is niet verplicht en er mogen geen andere passagiers mee. Rechts het voorlopig rijbewijs zonder begeleider (M18): vanaf 18 jaar, 18 maanden geldig, eerst minstens 20 uur rijles bij een erkende rijschool, je mag alleen rijden en hoogstens 2 passagiers meenemen die voldoen aan de voorwaarden van een begeleider. Onderaan een smalle strook: M12, één keer, na een verlopen voorlopig rijbewijs, met begeleider.',
  'rijbewijs-voorlopig-modellen', ['RIJB-002'], (s) => {
    s.titel('Voorlopig rijbewijs: twee keuzes');
    const kol = (x, kleur, naam, kop, regels, beeld) => {
      card(s, x, 64, 360, 400);
      band(s, x, 64, 360, kleur);
      T(s, x + 180, 112, naam, 38, kleur, 800);
      T(s, x + 180, 142, kop, 19, INK, 800);
      beeld(x + 180, 200);
      regels.forEach(([a, b], i) => {
        const y = 268 + i * 48;
        s.circle(x + 34, y - 6, 6, kleur);
        T(s, x + 50, y, a, 18, INK, 800, 'start');
        T(s, x + 50, y + 21, b, 15, MUTED, 600, 'start');
      });
    };
    kol(25, BLU, 'M36', 'met begeleider', [
      ['vanaf 17 jaar', '36 maanden geldig'],
      ['altijd met begeleider', '1 of 2 begeleiders'],
      ['rijles mag, moet niet', 'een rijschool is niet verplicht'],
      ['geen andere passagiers', 'alleen begeleider of instructeur']
    ], (x, y) => { icon.persoon(s, x - 26, y, BLU); icon.persoon(s, x + 26, y, '#f0b47a'); });
    kol(415, GRN, 'M18', 'zonder begeleider', [
      ['vanaf 18 jaar', '18 maanden geldig'],
      ['eerst 20 uur rijles', 'bij een erkende rijschool'],
      ['alleen rijden mag', 'met een bekwaamheidsattest'],
      ['hoogstens 2 passagiers', 'met de voorwaarden van een begeleider']
    ], (x, y) => { icon.persoon(s, x, y, GRN); });
    card(s, 25, 480, 750, 92, { fill: '#fff' });
    band(s, 25, 480, 750, ORA);
    T(s, 100, 538, 'M12', 34, ORA, 800);
    T(s, 160, 520, 'Eén keer, na een verlopen voorlopig rijbewijs.', 18, INK, 800, 'start');
    T(s, 160, 548, '12 maanden geldig, met begeleider, na 6 uur rijles.', 16, MUTED, 600, 'start');
  });

// =====================================================================
// 5. De begeleider
mk('schema-rijbewijs4-begeleider', 'Wie mag je begeleider zijn?',
  'In het midden een auto van bovenaf: de leerling stuurt links voorin, de begeleider zit rechts naast hem. Rondom vijf voorwaarden voor de begeleider: ingeschreven in België met een Belgisch identiteitsdocument; minstens 8 jaar een rijbewijs voor dat soort voertuig; geen verval van het recht tot sturen, ook niet in de laatste 3 jaar; het voorbije jaar geen andere leerling begeleid, behalve familie; een vormingsmoment van 3 uur gevolgd. Een extra kaart: de auto heeft een tweede achteruitkijkspiegel voor de begeleider. Bovenaan: je kiest hoogstens 2 begeleiders.',
  'rijbewijs-begeleider', ['RIJB-002', 'RIJB-003'], (s) => {
    s.titel('Wie mag je begeleider zijn?');
    pill(s, 400, 84, 'Je kiest hoogstens 2 begeleiders', INK, 330);
    const items = [
      ['Ingeschreven', 'in België, met een Belgisch', 'identiteitsdocument', BLU],
      ['8 jaar rijbewijs', 'minstens, voor dat soort', 'voertuig', GRN],
      ['Geen rijverbod', 'nu niet, en de laatste', '3 jaar ook niet', RED],
      ['Geen andere leerling', 'het voorbije jaar', '(familie mag wel)', ORA],
      ['Vormingsmoment', '3 uur, bij een erkende', 'rijschool of lesgever', '#8e5bd1']
    ];
    const pos = [[30, 120], [30, 260], [30, 400], [540, 120], [540, 260]];
    items.forEach(([a, b, c, k], i) => {
      const [x, y] = pos[i];
      card(s, x, y, 230, 120);
      band(s, x, y, 230, k);
      mark(s, x + 30, y + 46, true, 15);
      T(s, x + 54, y + 52, a, 17, INK, 800, 'start');
      T(s, x + 18, y + 84, b, 15, MUTED, 600, 'start');
      T(s, x + 18, y + 104, c, 15, MUTED, 600, 'start');
    });
    // midden: auto van boven met leerling en begeleider
    card(s, 290, 120, 220, 400, { fill: '#fff' });
    s.add(`<g transform="translate(400 320)"><rect x="-70" y="-150" width="140" height="300" rx="40" fill="${BLU}" stroke="${INK}" stroke-width="4"/><rect x="-55" y="-105" width="110" height="40" rx="8" fill="#cfe6f7" stroke="${INK}" stroke-width="2.5"/><rect x="-55" y="95" width="110" height="28" rx="8" fill="#b9d3e6" stroke="${INK}" stroke-width="2.5"/></g>`);
    s.circle(370, 270, 20, '#f2c9a6', `stroke="${INK}" stroke-width="3"`);
    s.circle(430, 270, 20, '#f2c9a6', `stroke="${INK}" stroke-width="3"`);
    s.label(368, 335, 'leerling', { size: 14, stroke: INK });
    s.label(434, 365, 'begeleider', { size: 14, stroke: INK });
    T(s, 400, 505, 'de leerling stuurt, links voorin', 14, MUTED, 600);
    card(s, 540, 400, 230, 120, { fill: '#fff' });
    band(s, 540, 400, 230, INK);
    icon.spiegel(s, 590, 455);
    T(s, 635, 446, 'Extra spiegel', 17, INK, 800, 'start');
    T(s, 635, 470, 'een tweede', 14, MUTED, 600, 'start');
    T(s, 635, 490, 'achteruitkijkspiegel', 14, MUTED, 600, 'start');
    T(s, 635, 510, 'voor de begeleider', 14, MUTED, 600, 'start');
  });

// =====================================================================
// 6. Niet 's nachts in het weekend
mk('schema-rijbewijs4-nachten', "Voorlopig rijbewijs: niet 's nachts in het weekend",
  'Een weekoverzicht van maandag tot zondag. Elke dag is een kolom van 0 uur bovenaan tot 24 uur onderaan. Rood gekleurd, dus verboden met een voorlopig rijbewijs: van vrijdag 22 uur tot zaterdag 6 uur, van zaterdag 22 uur tot zondag 6 uur en van zondag 22 uur tot maandag 6 uur. De rest van de week, wit, mag je rijden. Onderaan: hetzelfde geldt in de nacht voor een wettelijke feestdag en in de nacht van de feestdag zelf.',
  'rijbewijs-oefenperiode-beperkingen', ['RIJB-002'], (s) => {
    s.titel("Niet rijden van 22 u tot 6 u in het weekend");
    const dagen = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];
    const x0 = 120, w = 88, y0 = 100, h = 360; // 0..24 u
    const yh = (u) => y0 + (u / 24) * h;
    T(s, 80, y0 + 6, '0 u', 15, MUTED, 700, 'end');
    T(s, 80, yh(6) + 6, '6 u', 15, MUTED, 700, 'end');
    T(s, 80, yh(12) + 6, '12 u', 15, MUTED, 700, 'end');
    T(s, 80, yh(22) + 6, '22 u', 15, MUTED, 700, 'end');
    T(s, 80, yh(24) + 6, '24 u', 15, MUTED, 700, 'end');
    dagen.forEach((d, i) => {
      const x = x0 + i * w;
      s.rect(x + 4, y0, w - 8, h, '#fff', `stroke="${EDGE}" stroke-width="2" rx="6"`);
      T(s, x + w / 2, y0 - 12, d, 20, i >= 4 ? RED : INK, 800);
    });
    const rood = (i, a, b) => s.rect(x0 + i * w + 4, yh(a), w - 8, yh(b) - yh(a), RED, 'opacity="0.85"');
    rood(4, 22, 24); rood(5, 0, 6); rood(5, 22, 24); rood(6, 0, 6); rood(6, 22, 24); rood(0, 0, 6);
    for (const u of [6, 12, 22]) s.line(x0, yh(u), x0 + 7 * w, yh(u), '#9aa3b2', 1.5, 'stroke-dasharray="6 6"');
    // nachten bundelen met labels
    icon.maan(s, x0 + 5.5 * w, yh(3));
    icon.maan(s, x0 + 6.5 * w, yh(3));
    icon.maan(s, x0 + 0.5 * w, yh(3));
    T(s, x0 + 2 * w, yh(15), 'wit: rijden mag', 18, GRN, 800);
    T(s, x0 + 5.5 * w, yh(15), 'rood: verboden', 18, RED, 800);
    T(s, 400, yh(24) + 28, 'Verboden: vr 22 u tot za 6 u, za 22 u tot zo 6 u, zo 22 u tot ma 6 u', 16, INK, 700);
    bar(s, 505, 'Ook verboden: de nacht voor een wettelijke feestdag en de nacht van de feestdag.', INK, 16);
  }, { h: 580 });

// =====================================================================
// 7. Beperkingen van het voorlopig rijbewijs
mk('schema-rijbewijs4-beperkingen', 'Wat mag niet met een voorlopig rijbewijs?',
  'Vijf kaarten. L-teken: goed zichtbaar op de achterruit. Geen aanhangwagen. Niet naar het buitenland: je mag overal in België rijden, niet over de grens. Geen commercieel goederenvervoer. Niet rijden van 22 uur tot 6 uur in de nachten van het weekend en rond feestdagen.',
  'rijbewijs-oefenperiode-beperkingen', ['RIJB-002'], (s) => {
    s.titel('Voorlopig rijbewijs: de regels');
    const kaart = (x, y, w, kop, regels, ok, beeld) => {
      card(s, x, y, w, 230);
      band(s, x, y, w, ok ? GRN : RED);
      beeld(x + w / 2, y + 72);
      mark(s, x + w - 28, y + 30, ok, 15);
      T(s, x + w / 2, y + 150, kop, 20, INK, 800);
      regels.forEach((r, i) => T(s, x + w / 2, y + 178 + i * 22, r, 16, MUTED, 600));
    };
    kaart(25, 64, 240, 'L-teken', ['goed zichtbaar', 'op de achterruit'], true, (x, y) => icon.lbord(s, x, y, 1.4));
    kaart(280, 64, 240, 'Geen aanhangwagen', ['ook geen kleine', 'aanhangwagen'], false, (x, y) => { zijAuto(s, x + 30, y + 22, BLU, 0.6, { trekhaak: true }); aanhang(s, x - 52, y + 22, 54, 28); });
    kaart(535, 64, 240, 'Niet in het buitenland', ['wel overal', 'in België'], false, (x, y) => icon.wereld(s, x, y));
    kaart(150, 310, 240, 'Geen goederenvervoer', ['niet voor geld', 'goederen vervoeren'], false, (x, y) => icon.doos(s, x, y));
    kaart(410, 310, 240, "Niet 's nachts", ['22 u tot 6 u in het', 'weekend en rond feestdagen'], false, (x, y) => icon.maan(s, x, y));
  }, { h: 560 });

// =====================================================================
// 8. Voorlopig rijbewijs verlopen
mk('schema-rijbewijs4-verlopen', 'Voorlopig rijbewijs verlopen: wat nu?',
  'Bovenaan: je voorlopig rijbewijs is verlopen en je hebt nog geen rijbewijs. Daaronder twee wegen. Links: één keer een voorlopig rijbewijs M12 aanvragen, na 6 uur rijles, met een begeleider, 12 maanden geldig; je moet dan geen 5 maanden meer oefenen voor het examen. Rechts: 3 jaar wachten op een nieuw voorlopig rijbewijs; in die tijd kan je wel examen doen met een rijschool, na minstens 6 uur rijles. Onderaan: voor beide wegen moet je theorie-examen nog geldig zijn, anders doe je het opnieuw.',
  'rijbewijs-voorlopig-modellen', ['RIJB-002', 'RIJB-004'], (s) => {
    s.titel('Voorlopig rijbewijs verlopen?');
    card(s, 200, 66, 400, 70, { fill: '#fff' });
    icon.kaart(s, 250, 101, '#f3d2d2');
    T(s, 290, 96, 'Verlopen, en nog', 18, INK, 800, 'start');
    T(s, 290, 120, 'geen rijbewijs', 18, INK, 800, 'start');
    s.arrow(330, 140, 210, 180, INK, 5);
    s.arrow(470, 140, 590, 180, INK, 5);
    const kol = (x, kleur, kop, regels) => {
      card(s, x, 190, 360, 250);
      band(s, x, 190, 360, kleur);
      T(s, x + 180, 232, kop, 22, kleur, 800);
      regels.forEach((r, i) => { s.circle(x + 30, 270 + i * 40, 6, kleur); T(s, x + 46, 276 + i * 40, r, 17, INK, 600, 'start'); });
    };
    kol(25, ORA, 'Weg 1: M12, één keer', ['eerst 6 uur rijles', 'met een begeleider', '12 maanden geldig', 'geen 5 maanden oefenen nodig']);
    kol(415, BLU, 'Weg 2: 3 jaar wachten', ['geen nieuw voorlopig rijbewijs', 'wel examen met een rijschool', 'na minstens 6 uur rijles', 'daarna kan M36 of M18 opnieuw']);
    bar(s, 462, 'Je theorie-examen moet nog geldig zijn, anders doe je het opnieuw.', INK, 18);
  }, { h: 540 });

// =====================================================================
// 9. Gevaarherkenningstest
mk('schema-rijbewijs4-gevaarherkenning', 'De gevaarherkenningstest',
  'Links een computerscherm met een filmpje vanuit de plaats van de bestuurder: een weg met rechts geparkeerde auto’s, een bal die tussen de auto’s rolt, een fietser voor je op de rijbaan en een auto in de binnenspiegel. Je ziet ook de snelheidsmeter en de spiegels. Rode cirkels tonen mogelijke gevaren. Rechts de afspraken: 7 filmpjes, waarvan 2 om te oefenen en 5 die meetellen; per vraag 4 antwoorden, waarvan 1 tot 3 juist; je hebt minstens 6 op 10 nodig. Haal je minder, dan krijgt dit onderdeel een voorbehoud, maar ben je niet meteen gezakt.',
  'rijbewijs-praktijkexamen-terugkommoment', ['RIJB-004'], (s) => {
    s.titel('De gevaarherkenningstest');
    // scherm
    s.add(`<rect x="25" y="70" width="440" height="330" rx="14" fill="${INK}"/>`);
    s.add('<clipPath id="scr"><rect x="40" y="85" width="410" height="300" rx="6"/></clipPath>');
    s.add(`<g clip-path="url(#scr)"><rect x="40" y="85" width="410" height="300" fill="#bfe0f5"/><rect x="40" y="195" width="410" height="190" fill="${C.grass}"/>`
      + `<path d="M120 385 L235 195 L255 195 L440 385 Z" fill="${C.road}"/>`
      + `<path d="M245 200 L245 225 M245 245 L244 280 M243 300 L242 345" stroke="#fff" stroke-width="4"/>`
      + `<path d="M440 385 L255 195 L262 195 L450 360 Z" fill="${C.sidewalk}"/>`
      + '</g>');
    // geparkeerde auto's rechts (achterkant, perspectief)
    const achter = (x, y, k, kleur) => s.add(`<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><rect x="-40" y="-34" width="80" height="44" rx="10" fill="${kleur}" stroke="${INK}" stroke-width="3"/><rect x="-30" y="-28" width="60" height="16" rx="4" fill="#cfe6f7" stroke="${INK}" stroke-width="2"/><rect x="-36" y="-6" width="14" height="7" fill="#d63a3a"/><rect x="22" y="-6" width="14" height="7" fill="#d63a3a"/><rect x="-36" y="10" width="14" height="10" rx="3" fill="${INK}"/><rect x="22" y="10" width="14" height="10" rx="3" fill="${INK}"/></g>`);
    achter(300, 250, 0.55, '#9aa3ad');
    achter(350, 315, 0.85, '#d64545');
    // bal tussen de auto's
    s.circle(318, 290, 9, '#f0b429', `stroke="${INK}" stroke-width="2"`);
    // fietser voor je, rechts op de rijbaan
    s.add(`<g transform="translate(262 238) scale(0.8)"><rect x="-3" y="-4" width="6" height="26" rx="3" fill="${INK}"/><circle cx="0" cy="-16" r="7" fill="#f2c9a6" stroke="${INK}" stroke-width="2"/><rect x="-9" y="-10" width="18" height="18" rx="5" fill="#2f9e5a" stroke="${INK}" stroke-width="2"/></g>`);
    // gevaren
    for (const [x, y, r] of [[318, 290, 30], [262, 236, 24]]) s.circle(x, y, r, 'none', `stroke="${RED}" stroke-width="4"`);
    // dashboard en spiegels
    s.add(`<rect x="40" y="345" width="410" height="40" fill="#2a303c"/>`);
    s.add(`<g transform="translate(110 380)"><path d="M-30 0 A30 30 0 0 1 30 0" fill="#fff" stroke="${INK}" stroke-width="3"/><line x1="0" y1="0" x2="-12" y2="-22" stroke="${RED}" stroke-width="3"/></g>`);
    T(s, 110, 372, '50', 11, INK, 800);
    s.add(`<rect x="205" y="92" width="80" height="26" rx="8" fill="#cfe6f7" stroke="#333" stroke-width="3"/>`);
    achter(245, 112, 0.22, BLU);
    s.add(`<rect x="44" y="290" width="50" height="34" rx="8" fill="#cfe6f7" stroke="#333" stroke-width="3"/><rect x="396" y="290" width="50" height="34" rx="8" fill="#cfe6f7" stroke="#333" stroke-width="3"/>`);
    T(s, 245, 430, 'Je ziet de weg zoals de bestuurder.', 17, MUTED, 600);
    T(s, 245, 454, 'Duid de gevaren aan: voor, naast en achter je.', 17, MUTED, 600);
    // regels rechts
    const rij = (y, groot, klein, kleur) => {
      card(s, 490, y, 285, 100);
      band(s, 490, y, 285, kleur);
      T(s, 515, y + 52, groot, 30, kleur, 800, 'start');
      T(s, 515, y + 80, klein, 16, MUTED, 600, 'start');
    };
    rij(70, '7 filmpjes', '2 om te oefenen, 5 tellen mee', BLU);
    rij(185, '4 antwoorden', 'per vraag: 1 tot 3 zijn juist', ORA);
    rij(300, '6 op 10', 'minstens, anders een voorbehoud', GRN);
    bar(s, 480, 'Minder dan 6 op 10? Dan ben je niet meteen gezakt.', INK, 19);
  }, { h: 560 });

// =====================================================================
// 10. De rit op de weg
mk('schema-rijbewijs4-rit', 'De rit op de openbare weg',
  'Drie kaarten. Zelfstandig rijden: met gps of wegwijzers, samen minstens 10 tot 15 minuten; de verkeersregels gaan altijd voor op de gps. Twee manoeuvres: de computer loot ze, bijvoorbeeld parkeren of keren. Je begeleider zwijgt: wie meerijdt, mag je niet helpen, geen tips en geen tekens. Onderaan: de examinator kijkt of je zelfstandig, veilig en vlot rijdt.',
  'rijbewijs-praktijkexamen-terugkommoment', ['RIJB-004'], (s) => {
    s.titel('De rit op de weg');
    const kaart = (x, kop, regels, kleur, beeld) => {
      card(s, x, 64, 240, 340);
      band(s, x, 64, 240, kleur);
      beeld(x + 120, 150);
      T(s, x + 120, 250, kop, 21, INK, 800);
      regels.forEach((r, i) => T(s, x + 120, 282 + i * 24, r, 16, MUTED, 600));
    };
    kaart(25, 'Zelfstandig rijden', ['met gps of wegwijzers,', 'samen minstens', '10 tot 15 minuten.', 'Verkeersregels gaan', 'voor op de gps.'], BLU, (x, y) => {
      s.add(`<g transform="translate(${x} ${y})"><rect x="-46" y="-34" width="92" height="64" rx="10" fill="${INK}"/><rect x="-38" y="-26" width="76" height="48" rx="4" fill="#d9ecd0"/><path d="M-30 16 L-6 -6 L10 4 L30 -18" fill="none" stroke="${BLU}" stroke-width="5" stroke-linecap="round"/><circle cx="-30" cy="16" r="5" fill="${RED}"/></g>`);
    });
    kaart(280, '2 manoeuvres', ['de computer loot ze,', 'bijvoorbeeld', 'parkeren of keren.'], ORA, (x, y) => {
      s.rect(x - 70, y - 40, 140, 80, C.road, 'rx="6"');
      s.line(x - 70, y - 2, x + 70, y - 2, '#fff', 3, 'stroke-dasharray="12 10"');
      s.car(x + 30, y + 20, 90, 'blauw', null);
      s.route(`M ${x - 50} ${y + 20} Q ${x - 10} ${y + 20} ${x - 5} ${y - 20} Q ${x} ${y - 32} ${x + 40} ${y - 22}`, ORA, { w: 4 });
    });
    kaart(535, 'Je begeleider zwijgt', ['wie meerijdt, mag je', 'niet helpen: geen tips', 'en geen tekens.'], RED, (x, y) => {
      icon.persoon(s, x, y + 6, '#f0b47a', 1.5);
      s.add(`<path d="M${x + 30} ${y - 40} q 34 -6 36 16 q 2 20 -30 18 l -12 10 l 2 -12 q -18 -10 4 -32 z" fill="#fff" stroke="${INK}" stroke-width="3"/>`);
      s.line(x + 38, y - 30, x + 58, y - 12, RED, 5); s.line(x + 58, y - 30, x + 38, y - 12, RED, 5);
    });
    bar(s, 425, 'De examinator kijkt of je zelfstandig, veilig en vlot rijdt.', INK, 19);
  }, { h: 500 });

// =====================================================================
// 11. Beoordeling van het praktijkexamen
mk('schema-rijbewijs4-beoordeling', 'Praktijkexamen: geslaagd of niet?',
  'Bovenaan vier kleuren voor elk van de 13 onderdelen (12 op de weg en de gevaarherkenningstest): goed (groen), voorbehoud (geel, kleine fout), onvoldoende (oranje, fout die gevaarlijk kan worden) en slecht (rood, fout die meteen gevaarlijk is). Onderaan wanneer je zakt: 1 keer slecht, of 2 keer onvoldoende, of 1 keer onvoldoende en 2 keer voorbehoud, of 4 keer voorbehoud, of een fout die meteen gevaar geeft.',
  'rijbewijs-praktijkexamen-terugkommoment', ['RIJB-004'], (s) => {
    s.titel('Geslaagd of niet?');
    T(s, 400, 90, 'De examinator geeft elk van de 13 onderdelen een kleur.', 18, INK, 700);
    const niv = [['Goed', 'veilig, volgens de regels', GRN], ['Voorbehoud', 'een kleine fout', YEL], ['Onvoldoende', 'kan gevaarlijk worden', ORA], ['Slecht', 'meteen gevaarlijk', RED]];
    niv.forEach(([a, b, k], i) => {
      const x = 25 + i * 190;
      card(s, x, 108, 180, 96);
      s.rect(x, 108, 180, 36, k, 'rx="14"');
      s.rect(x, 128, 180, 16, k);
      T(s, x + 90, 134, a, 19, '#fff', 800);
      T(s, x + 90, 180, b, 15, MUTED, 600);
    });
    T(s, 400, 250, 'Je zakt bij:', 22, RED, 800);
    const dot = (x, y, k) => s.circle(x, y, 13, k, `stroke="${INK}" stroke-width="2"`);
    const combos = [[[RED], '1 keer slecht'], [[ORA, ORA], '2 keer onvoldoende'], [[ORA, YEL, YEL], '1 onvoldoende\n+ 2 voorbehoud'], [[YEL, YEL, YEL, YEL], '4 keer voorbehoud']];
    combos.forEach(([ks, t], i) => {
      const x = 25 + i * 190;
      card(s, x, 270, 180, 110);
      const w0 = x + 90 - (ks.length - 1) * 15;
      ks.forEach((k, j) => dot(w0 + j * 30, 310, k));
      T(s, x + 90, t.includes('\n') ? 346 : 356, t, 15, INK, 700);
    });
    bar(s, 400, 'Je zakt ook bij een fout die iemand meteen in gevaar brengt.', RED, 19);
  }, { h: 480 });

// =====================================================================
// 12. Wat mag je rijden met rijbewijs B?
mk('schema-rijbewijs4-wat-mag-b', 'Wat mag je rijden met rijbewijs B?',
  'Links een auto en een bestelwagen: met rijbewijs B mag je een voertuig rijden met een maximaal toegelaten massa (MTM) van hoogstens 3.500 kg. Rechts een rij zitjes: hoogstens 8 passagiers plus de bestuurder. Onderaan twee voorbeelden die niet mogen: een minibus met meer dan 8 plaatsen voor passagiers en een vrachtwagen zwaarder dan 3.500 kg. Uitleg: de MTM is het hoogste gewicht dat het voertuig met lading mag hebben.',
  'rijbewijs-traject', ['RIJB-011'], (s) => {
    s.titel('Wat mag je rijden met rijbewijs B?');
    card(s, 25, 64, 370, 260);
    band(s, 25, 64, 370, GRN);
    zijAuto(s, 120, 200, BLU, 0.9);
    zijAuto(s, 290, 200, '#ececec', 0.95, { bestel: true });
    T(s, 210, 260, 'hoogstens 3.500 kg', 26, GRN, 800);
    T(s, 210, 292, 'maximaal toegelaten massa (MTM)', 16, MUTED, 600);
    card(s, 405, 64, 370, 260);
    band(s, 405, 64, 370, GRN);
    // zitjes: 1 bestuurder + 8 passagiers
    const seat = (x, y, k) => s.add(`<g transform="translate(${x} ${y})"><rect x="-14" y="-18" width="28" height="22" rx="6" fill="${k}" stroke="${INK}" stroke-width="2.5"/><rect x="-14" y="4" width="28" height="12" rx="4" fill="${k}" stroke="${INK}" stroke-width="2.5"/></g>`);
    seat(470, 130, INK);
    for (let i = 0; i < 8; i++) seat(530 + (i % 4) * 50, 120 + Math.floor(i / 4) * 52, '#7aa6e0');
    T(s, 470, 175, 'jij', 14, INK, 800);
    T(s, 590, 260, '8 passagiers + jij', 26, GRN, 800);
    T(s, 590, 292, 'meer zitplaatsen mag niet', 16, MUTED, 600);
    const nee = (x, kop, beeld) => {
      card(s, x, 340, 370, 150);
      band(s, x, 340, 370, RED);
      beeld(x + 95, 445);
      mark(s, x + 340, 370, false, 16);
      T(s, x + 275, 420, kop[0], 18, INK, 800);
      T(s, x + 275, 446, kop[1], 15, MUTED, 600);
    };
    nee(25, ['Minibus', 'meer dan 8 passagiers'], (x, y) => zijAuto(s, x, y, '#f0b429', 0.9, { bestel: true }));
    nee(405, ['Vrachtwagen', 'zwaarder dan 3.500 kg'], (x, y) => {
      s.add(`<g transform="translate(${x} ${y}) scale(0.85)"><rect x="-80" y="-70" width="110" height="64" rx="4" fill="#c9d1de" stroke="${INK}" stroke-width="3"/><path d="M32 -6 L32 -54 L58 -54 L76 -30 L76 -6 Z" fill="${RED}" stroke="${INK}" stroke-width="3"/><circle cx="-56" cy="0" r="12" fill="${INK}"/><circle cx="-20" cy="0" r="12" fill="${INK}"/><circle cx="54" cy="0" r="12" fill="${INK}"/></g>`);
    });
    bar(s, 510, 'MTM: het hoogste gewicht dat het voertuig met lading mag hebben.', INK, 18);
  }, { h: 580 });

// =====================================================================
// 13. Aanhangwagen: B, B met code 96 of BE
mk('schema-rijbewijs4-aanhangwagen', 'Een aanhangwagen trekken met rijbewijs B',
  'Vier rijen met een auto en een aanhangwagen. 1: aanhangwagen tot 750 kg MTM: rijbewijs B volstaat. 2: aanhangwagen zwaarder dan 750 kg, maar auto en aanhangwagen samen hoogstens 3.500 kg: rijbewijs B volstaat. 3: aanhangwagen meer dan 750 kg en samen meer dan 3.500 kg tot 4.250 kg: rijbewijs B met code 96. 4: aanhangwagen tot 3.500 kg en samen tot 7.000 kg: rijbewijs BE. Alle gewichten zijn de maximaal toegelaten massa (MTM).',
  'rijbewijs-traject', ['RIJB-011'], (s) => {
    s.titel('Aanhangwagen: welk rijbewijs?');
    T(s, 400, 86, 'Alle gewichten: maximaal toegelaten massa (MTM)', 17, MUTED, 700);
    const rows = [
      ['aanhangwagen tot 750 kg', '', 'B', GRN, 50, 26],
      ['aanhangwagen meer dan 750 kg', 'samen tot 3.500 kg', 'B', GRN, 70, 34],
      ['aanhangwagen meer dan 750 kg', 'samen meer dan 3.500 tot 4.250 kg', 'B + code 96', ORA, 86, 40],
      ['aanhangwagen tot 3.500 kg', 'samen tot 7.000 kg', 'BE', RED, 110, 48]
    ];
    rows.forEach(([a, b, rb, k, w, h], i) => {
      const y = 104 + i * 112;
      card(s, 25, y, 750, 100);
      zijAuto(s, 200, y + 80, BLU, 0.62, { trekhaak: true });
      aanhang(s, 140 - w / 2 - 20, y + 80, w, h);
      T(s, 290, y + (b ? 44 : 58), a, 19, INK, 800, 'start');
      if (b) T(s, 290, y + 72, b, 17, MUTED, 700, 'start');
      pill(s, 680, y + 52, rb, k, 150);
    });
  }, { h: 560 });

// =====================================================================
// 14. Terugkommoment
mk('schema-rijbewijs4-terugkommoment', 'Het terugkommoment',
  'Een tijdlijn die start op de dag dat je je rijbewijs krijgt, bijvoorbeeld 15 maart. De eerste 6 maanden kan je nog niet. Daarna heb je 3 maanden om het terugkommoment te volgen, groen gekleurd: van 15 september tot 14 december. Te laat betaal je een toeslag en riskeer je een boete. Onderaan het programma van 4 uur: een korte inleiding, oefeningen op een afgesloten terrein en een groepsgesprek. Er is geen examen.',
  'rijbewijs-praktijkexamen-terugkommoment', ['RIJB-005'], (s) => {
    s.titel('Het terugkommoment');
    const x0 = 60, x6 = 460, x9 = 660, x1 = 760, y = 160;
    s.rect(x0, y - 16, x6 - x0, 32, '#c9d1de', 'rx="8"');
    s.rect(x6, y - 16, x9 - x6, 32, GRN, 'rx="8"');
    s.rect(x9, y - 16, x1 - x9, 32, RED, 'rx="8" opacity="0.8"');
    T(s, (x0 + x6) / 2, y + 6, 'eerste 6 maanden: nog niet', 16, INK, 700);
    T(s, (x6 + x9) / 2, y + 6, '3 maanden', 17, '#fff', 800);
    T(s, (x9 + x1) / 2, y + 6, 'te laat', 16, '#fff', 800);
    icon.kaart(s, x0 + 10, y - 60);
    T(s, x0 + 50, y - 64, 'Je krijgt je rijbewijs', 17, INK, 800, 'start');
    T(s, x0 + 50, y - 42, 'bijvoorbeeld 15 maart', 15, MUTED, 600, 'start');
    s.line(x6, y + 18, x6, y + 50, INK, 2); s.line(x9, y + 18, x9, y + 50, INK, 2);
    T(s, x6, y + 70, '15 september', 15, INK, 700);
    T(s, x9, y + 70, '14 december', 15, INK, 700);
    T(s, (x9 + x1) / 2 + 10, y + 108, 'toeslag en', 14, RED, 700);
    T(s, (x9 + x1) / 2 + 10, y + 126, 'mogelijk een boete', 14, RED, 700);
    T(s, 400, 330, '4 uur, in een groep, zonder examen', 21, INK, 800);
    const prog = [['Inleiding', 'kort gesprek', BLU, (x, yy) => icon.persoon(s, x, yy, BLU)], ['Oefeningen', 'op een afgesloten terrein', ORA, (x, yy) => icon.stuur(s, x, yy)], ['Groepsgesprek', 'over je rijgedrag', GRN, (x, yy) => icon.groep(s, x, yy)]];
    prog.forEach(([a, b, k, ic], i) => {
      const x = 25 + i * 255;
      card(s, x, 350, 240, 150);
      band(s, x, 350, 240, k);
      ic(x + 120, 400);
      T(s, x + 120, 458, a, 19, INK, 800);
      T(s, x + 120, 482, b, 15, MUTED, 600);
    });
  }, { h: 530 });

// =====================================================================
// 15. Verval of onmiddellijke intrekking
mk('schema-rijbewijs4-verval-intrekking', 'Verval of onmiddellijke intrekking?',
  'Twee kolommen. Links onmiddellijke intrekking: de procureur of in sommige gevallen de politie neemt je rijbewijs meteen af, langs de weg. Je krijgt het na 15 dagen terug, tenzij de politierechtbank verlengt, telkens met hoogstens 3 maanden. Het is een tijdelijke maatregel. Rechts verval van het recht tot sturen, ook rijverbod genoemd: de rechter spreekt het uit, voor minstens 8 dagen tot levenslang. Je levert je rijbewijs in bij de griffie. Soms moet je eerst opnieuw slagen voor een examen of een onderzoek.',
  'rijbewijs-verval-intrekking', ['RIJB-007', 'RIJB-009'], (s) => {
    s.titel('Intrekking of verval?');
    const kol = (x, kleur, kop, sub, regels, beeld) => {
      card(s, x, 64, 360, 430);
      band(s, x, 64, 360, kleur);
      T(s, x + 180, 104, kop, 24, kleur, 800);
      T(s, x + 180, 130, sub, 16, MUTED, 700);
      beeld(x + 180, 190);
      regels.forEach(([a, b], i) => {
        const y = 262 + i * 58;
        s.circle(x + 30, y - 6, 6, kleur);
        T(s, x + 46, y, a, 18, INK, 800, 'start');
        T(s, x + 46, y + 22, b, 15, MUTED, 600, 'start');
      });
    };
    kol(25, ORA, 'Onmiddellijke intrekking', 'tijdelijk, meteen', [
      ['Wie?', 'de procureur, soms de politie'],
      ['Wanneer?', 'meteen, bij de controle'],
      ['Hoe lang?', '15 dagen, tenzij verlengd'],
      ['Verlengen', 'politierechtbank, telkens tot 3 maanden']
    ], (x, y) => { icon.kaart(s, x - 30, y); s.add(`<path d="M${x + 4} ${y} L${x + 44} ${y}" stroke="${ORA}" stroke-width="6" marker-end="url(#${s.marker(ORA)})"/>`); icon.persoon(s, x + 70, y + 4, '#2f4f8f', 1.1); });
    kol(415, RED, 'Verval (rijverbod)', 'een uitspraak van de rechter', [
      ['Wie?', 'de rechter'],
      ['Hoe lang?', 'minstens 8 dagen, tot levenslang'],
      ['Rijbewijs?', 'je levert het in bij de griffie'],
      ['Terug rijden?', 'soms pas na een examen of onderzoek']
    ], (x, y) => {
      s.add(`<g transform="translate(${x} ${y}) rotate(-30)"><rect x="-40" y="-14" width="56" height="28" rx="6" fill="#a8743a" stroke="${INK}" stroke-width="3"/><rect x="-10" y="14" width="10" height="44" rx="3" fill="#a8743a" stroke="${INK}" stroke-width="3"/></g>`);
      s.rect(x - 10, y + 36, 80, 14, '#a8743a', `rx="4" stroke="${INK}" stroke-width="3"`);
    });
    bar(s, 512, 'Intrekking is tijdelijk. Verval is een uitspraak van de rechter.', INK, 19);
  }, { h: 590 });

// ---------- registratie ----------
const idx = LIST.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-les4-rijbewijs.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + " extra schema's (les 4, rijbewijs) geschreven");
