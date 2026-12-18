'use strict';
// Extra schema's voor hoofdstuk 'Techniek en milieu' (les 4, h12).
// Genereert site/img/schemas/schema-techniek4-*.svg en data/schemas-extra-les4-techniek.json (type 'uitleg').
// Gebruik: node scripts/schemas/les4-techniek.js
// Regels: geen bordcodes of artikelnummers in zichtbare tekst, elke SVG heeft <title> + <desc>.
// Bronnen: KB 1 december 1975 (wegcode, banden en toebehoren), KB 15 maart 1968 (technisch reglement: banden, keuring,
// boorddocumenten), vlaanderen.be (keuring, LEZ), Test-Aankoop, Touring, ANWB, AutoScout24 (zie data/boek/h12.json).
const fs = require('fs');
const path = require('path');
const { Svg, C, f, ROOT } = require('./lib');

const GRN = '#1f9d55', RED = '#d63a3a', ORA = '#f08a1c', BLU = '#2f6fd6', INK = C.ink;
const PAPER = '#e9edf3', EDGE = '#c9d1de', MUTED = '#5b6577';
const LAMP = { rood: '#ff3b30', oranje: '#ffa31a', groen: '#2fd36b', blauw: '#3d8bff' };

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
function mark(s, x, y, ok, r = 16) {
  s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${ok ? GRN : RED}" stroke="#fff" stroke-width="2.5"/>`);
  const a = r * 0.45;
  if (ok) s.add(`<path d="M${f(x - a)},${f(y)} L${f(x - a / 3)},${f(y + a * 0.8)} L${f(x + a)},${f(y - a * 0.7)}" fill="none" stroke="#fff" stroke-width="${f(r / 4)}" stroke-linecap="round" stroke-linejoin="round"/>`);
  else s.add(`<g stroke="#fff" stroke-width="${f(r / 4)}" stroke-linecap="round"><line x1="${f(x - a)}" y1="${f(y - a)}" x2="${f(x + a)}" y2="${f(y + a)}"/><line x1="${f(x + a)}" y1="${f(y - a)}" x2="${f(x - a)}" y2="${f(y + a)}"/></g>`);
}
// onderbalk met een korte regel
function voet(s, str, color = INK, y = 548, h = 44) {
  card(s, 20, y, 760, h, { fill: '#fff', stroke: color, sw: 2.5, rx: 12 });
  T(s, 400, y + h / 2 + 6, str, 18, color, 700);
}
// document-icoon
function doc(s, x, y, w, h, color, glyph) {
  s.add(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="6" fill="#fff" stroke="${color}" stroke-width="3"/>`);
  s.add(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h * 0.22)}" rx="6" fill="${color}"/>`);
  for (let i = 0; i < 3; i++) s.line(x + w * 0.15, y + h * (0.42 + i * 0.16), x + w * (i === 2 ? 0.6 : 0.85), y + h * (0.42 + i * 0.16), '#b7c0cf', 4, 'stroke-linecap="round"');
  if (glyph) s.add(glyph);
}
// auto in zijaanzicht, rijdt naar rechts. (x,y) = linkeronderhoek van de carrosserie, lengte L
function carSide(s, x, y, L = 150, color = BLU) {
  const k = L / 150;
  s.add(`<g transform="translate(${f(x)} ${f(y)}) scale(${f(k)})"><path d="M0 -14 L0 -34 Q2 -40 12 -42 L38 -44 L58 -66 Q62 -70 70 -70 L104 -70 Q112 -70 118 -64 L136 -44 Q150 -42 150 -32 L150 -14 Z" fill="${color}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M64 -62 L74 -62 L74 -46 L48 -46 Z M82 -62 L104 -62 Q108 -62 112 -58 L124 -46 L82 -46 Z" fill="#cfe6f7" stroke="${INK}" stroke-width="2"/><rect x="142" y="-40" width="8" height="7" rx="2" fill="#fff3a8" stroke="${INK}" stroke-width="1.5"/><rect x="0" y="-38" width="6" height="8" rx="2" fill="#ff5a4e" stroke="${INK}" stroke-width="1.5"/><circle cx="34" cy="-12" r="15" fill="#2a2f38"/><circle cx="34" cy="-12" r="6" fill="#c9ced6"/><circle cx="118" cy="-12" r="15" fill="#2a2f38"/><circle cx="118" cy="-12" r="6" fill="#c9ced6"/></g>`);
}
// aanhangwagen in zijaanzicht, (x,y) linkeronderhoek, breedte w, hoogte h
function trailer(s, x, y, w, h, color = '#9aa3ad') {
  s.add(`<rect x="${f(x)}" y="${f(y - h - 10)}" width="${f(w)}" height="${f(h)}" rx="5" fill="${color}" stroke="${INK}" stroke-width="3"/>`);
  s.line(x + w, y - 18, x + w + 22, y - 18, INK, 4);
  s.circle(x + w / 2, y - 8, 12, '#2a2f38'); s.circle(x + w / 2, y - 8, 5, '#c9ced6');
}

// dashboard-symbolen in een 64x64-vak (zelfde tekenstijl als scripts/schemas/dashboard.js)
const SYM = {
  olie: (c) => `<g fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 27 H44 V47 a3 3 0 0 1-3 3 H19 a3 3 0 0 1-3-3 Z"/><path d="M44 31 H52 L58 24"/><path d="M16 31 L5 22"/><path d="M16 27 L22 21 H34"/></g><path d="M5 31 C2 36 2 40 5 40 C8 40 8 36 5 31 Z" fill="${c}"/>`,
  remmen: (c) => `<g fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round"><circle cx="32" cy="32" r="14"/><path d="M13 20 A22 22 0 0 0 13 44"/><path d="M51 20 A22 22 0 0 1 51 44"/><line x1="32" y1="24" x2="32" y2="34"/></g><circle cx="32" cy="40" r="2.4" fill="${c}"/>`,
  motor: (c) => `<g fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 24 H22 L25 19 H39 V24 H46 L50 28 H56 V42 H50 L46 48 H20 L14 42 Z"/><path d="M6 30 V40"/><path d="M6 35 H14"/><path d="M30 19 V15 H36"/></g>`,
  grootlicht: (c) => `<g fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M34 14 C22 14 14 22 14 32 C14 42 22 50 34 50 Z"/><line x1="42" y1="18" x2="58" y2="14"/><line x1="42" y1="26" x2="58" y2="24"/><line x1="42" y1="34" x2="58" y2="34"/><line x1="42" y1="42" x2="58" y2="44"/></g>`,
  richting: (c) => `<g fill="${c}"><path d="M6 32 L26 14 V24 H30 V40 H26 V50 Z"/><path d="M58 32 L38 14 V24 H34 V40 H38 V50 Z"/></g>`,
  koeling: (c) => `<g fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M28 8 V34"/><path d="M28 8 H34 M28 16 H34 M28 24 H34"/><circle cx="28" cy="42" r="7"/><path d="M8 54 q6 -5 12 0 t12 0 t12 0 t12 0"/></g>`,
  airbag: (c) => `<g fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="22" cy="16" r="5" fill="${c}"/><path d="M22 23 L26 38 H42"/><path d="M26 38 L22 52"/><path d="M24 28 L36 32"/><circle cx="46" cy="30" r="12"/></g>`,
  abs: (c) => `<g fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round"><circle cx="32" cy="32" r="14"/><path d="M13 20 A22 22 0 0 0 13 44"/><path d="M51 20 A22 22 0 0 1 51 44"/></g><text x="32" y="36.5" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="800" fill="${c}">ABS</text>`,
};
// donker lampvakje met symbool, middelpunt (cx,cy), zijde z
function lamp(s, cx, cy, sym, kleur, z = 110) {
  const c = LAMP[kleur] || kleur;
  s.add(`<rect x="${f(cx - z / 2)}" y="${f(cy - z / 2)}" width="${z}" height="${z}" rx="${f(z * 0.16)}" fill="#171b22" stroke="#2c323d" stroke-width="3"/>`);
  s.add(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(z * 0.36)}" fill="${c}" opacity=".14"/>`);
  s.add(`<g transform="translate(${f(cx)} ${f(cy)}) scale(${f(z / 64 * 0.78)}) translate(-32 -32)">${SYM[sym](c)}</g>`);
}
// kleine band in vooraanzicht-doorsnede is lastig; banden tekenen we als loopvlak van boven
function loopvlak(s, x, y, w, h, slijt) { // slijt: 'geen' | 'randen' | 'midden'
  s.add(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(w * 0.18)}" fill="#2f343c" stroke="${INK}" stroke-width="3"/>`);
  // blokjes van het profiel
  const cols = 4, gap = 7, bw = (w - 16 - gap * (cols - 1)) / cols;
  for (let r = 0; r * 26 < h - 20; r++) {
    for (let c = 0; c < cols; c++) {
      const bx = x + 8 + c * (bw + gap), by = y + 10 + r * 26 + (c % 2 ? 8 : 0);
      if (by + 16 > y + h - 6) continue;
      let worn = (slijt === 'randen' && (c === 0 || c === cols - 1)) || (slijt === 'midden' && (c === 1 || c === 2));
      s.add(`<rect x="${f(bx)}" y="${f(by)}" width="${f(bw)}" height="16" rx="3" fill="${worn ? '#8b929c' : '#575d67'}"/>`);
    }
  }
}

// =====================================================================
// 1. Documenten aan boord
mk('schema-techniek4-documenten', 'Deze papieren horen in je auto',
  'Vijf kaartjes met de documenten die in de auto moeten zijn: je rijbewijs, deel 1 van het inschrijvingsbewijs, het verzekeringsbewijs (mag ook digitaal), het keuringsbewijs (vanaf de eerste keuring, als de auto 4 jaar oud is) en het gelijkvormigheidsattest (certificaat van overeenstemming), dat altijd bij de auto blijft. Onderaan: neem de originelen mee, geen kopieën.',
  'techniek-uitrusting', ['TECH-005', 'GEDR-014', 'ONGE-011'], (s) => {
    s.titel('Deze papieren horen in je auto');
    const items = [
      ['Rijbewijs', 'voor de bestuurder', '#d36b8a'],
      ['Inschrijvings-\nbewijs', 'deel 1', BLU],
      ['Verzekerings-\nbewijs', 'mag ook digitaal', GRN],
      ['Keurings-\nbewijs', 'vanaf 4 jaar', ORA],
      ['Gelijkvormig-\nheidsattest', 'blijft bij de auto', '#8e5bd1'],
    ];
    items.forEach(([naam, sub, col], i) => {
      const x = 16 + i * 155, y = 70, w = 145, h = 400;
      card(s, x, y, w, h);
      doc(s, x + 32, y + 30, 80, 104, col);
      T(s, x + w / 2, y + 180, naam, 19, INK, 800);
      T(s, x + w / 2, y + 260, sub, 15, MUTED, 600);
      mark(s, x + w / 2, y + 340, true, 20);
    });
    // telefoon bij het verzekeringsbewijs
    s.add(`<rect x="${f(16 + 2 * 155 + 96)}" y="98" width="34" height="58" rx="7" fill="${INK}"/><rect x="${f(16 + 2 * 155 + 100)}" y="106" width="26" height="40" rx="3" fill="#cfe6f7"/>`);
    voet(s, 'Neem de originelen mee, geen kopieën.', INK, 500, 60);
  });

// =====================================================================
// 2. Keuring: tijdlijn
mk('schema-techniek4-keuring', 'Technische keuring in Vlaanderen',
  'Tijdlijn van een personenwagen in Vlaanderen. Op jaar 0 is de auto nieuw. Als hij 4 jaar oud is, gaat hij voor het eerst naar de keuring. Daarna om de 2 jaar: op 6, 8, 10 en 12 jaar enzovoort. Onderaan: een lesvoertuig, een taxi en een ziekenwagen gaan elk jaar naar de keuring. Vindt de keuring een groot gebrek, dan laat je het herstellen en kom je binnen 2 maanden terug.',
  'techniek-keuring', ['TECH-001', 'TECH-002', 'GEDR-014'], (s) => {
    s.titel('Technische keuring in Vlaanderen', 'personenwagen');
    const x0 = 70, x1 = 740, y = 250, jaar = (j) => x0 + (x1 - x0) * j / 12;
    s.line(x0, y, x1 + 20, y, INK, 6, 'stroke-linecap="round"');
    for (let j = 0; j <= 12; j++) {
      s.line(jaar(j), y - 10, jaar(j), y + 10, INK, 3);
      T(s, jaar(j), y + 36, String(j), 17, MUTED, 700);
    }
    T(s, x1 + 10, y + 64, 'jaar', 16, MUTED, 600, 'end');
    carSide(s, jaar(0) - 40, y - 30, 90, '#2ea36b');
    T(s, jaar(0) + 6, y - 112, 'nieuw', 18, INK, 700);
    [4, 6, 8, 10, 12].forEach((j, i) => {
      s.circle(jaar(j), y, 17, i === 0 ? ORA : BLU, 'stroke="#fff" stroke-width="3"');
      s.add(`<path d="M${f(jaar(j) - 7)} ${y} l5 6 l10 -12" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`);
    });
    s.label(jaar(4), y - 70, 'eerste keuring\nop 4 jaar', { size: 18, stroke: ORA });
    s.label(jaar(9), y - 70, 'daarna om de 2 jaar', { size: 18, stroke: BLU });
    for (let j = 4; j < 12; j += 2) s.add(`<path d="M${f(jaar(j) + 12)} ${y - 22} Q ${f(jaar(j + 1))} ${y - 50} ${f(jaar(j + 2) - 12)} ${y - 22}" fill="none" stroke="${BLU}" stroke-width="3" stroke-dasharray="6 5"/>`);
    card(s, 20, 340, 370, 150);
    T(s, 205, 380, 'Elk jaar', 21, INK, 800);
    T(s, 205, 418, 'lesvoertuig, taxi', 18, MUTED, 600);
    T(s, 205, 446, 'en ziekenwagen', 18, MUTED, 600);
    card(s, 410, 340, 370, 150);
    T(s, 595, 380, 'Groot gebrek?', 21, RED, 800);
    T(s, 595, 418, 'laten herstellen en binnen', 18, MUTED, 600);
    T(s, 595, 446, '2 maanden terug naar de keuring', 18, MUTED, 600);
    voet(s, 'Zonder geldig keuringsbewijs riskeer je een boete.', INK, 510, 56);
  });

// =====================================================================
// 3. Bandenprofiel
mk('schema-techniek4-bandprofiel', 'Profiel: minstens 1,6 mm',
  'Links een stuk loopvlak van boven gezien. Het middelste driekwart van de breedte is gemarkeerd: daar liggen de hoofdgroeven, en die moeten minstens 1,6 mm diep zijn. Rechts een doorsnede van een groef met een slijtage-indicator: een klein blokje in de groef. Ligt het blokje gelijk met het loopvlak, dan zit je op de wettelijke grens van 1,6 mm: laat de band dan vervangen. Onderaan: vervang liever vroeger, een zomerband rond 3 mm en een winterband onder 4 mm.',
  'techniek-banden', ['GEDR-001', 'GEDR-014', 'TECH-008'], (s) => {
    s.titel('Profiel: minstens 1,6 mm');
    // links: loopvlak
    card(s, 20, 62, 370, 420);
    T(s, 205, 96, 'Loopvlak van boven', 20, INK, 800);
    const lx = 70, lw = 270, ly = 120, lh = 260;
    loopvlak(s, lx, ly, lw, lh, 'geen');
    const m1 = lx + lw / 8, m2 = lx + lw * 7 / 8;
    s.rect(lx, ly, m1 - lx, lh, '#ffffff', 'opacity=".55"'); s.rect(m2, ly, lx + lw - m2, lh, '#ffffff', 'opacity=".55"');
    s.add(`<rect x="${f(m1)}" y="${ly - 4}" width="${f(m2 - m1)}" height="${lh + 8}" fill="none" stroke="${ORA}" stroke-width="4" stroke-dasharray="12 6"/>`);
    s.line(m1, ly + lh + 22, m2, ly + lh + 22, ORA, 4); s.line(m1, ly + lh + 12, m1, ly + lh + 32, ORA, 4); s.line(m2, ly + lh + 12, m2, ly + lh + 32, ORA, 4);
    T(s, 205, ly + lh + 56, 'middelste driekwart', 18, INK, 700);
    T(s, 205, ly + lh + 78, 'hier telt de diepte', 16, MUTED, 600);
    // rechts: doorsnede groef
    card(s, 410, 62, 370, 420);
    T(s, 595, 96, 'Doorsnede van een groef', 20, INK, 800);
    const gy = 170, gd = 150; // bovenkant loopvlak, diepte groef (getekend)
    s.add(`<path d="M440 ${gy} H545 V${gy + gd} H645 V${gy} H750 V${gy + gd + 70} H440 Z" fill="#3a3f47" stroke="${INK}" stroke-width="3"/>`);
    // indicator
    s.rect(575, gy + gd - 100, 40, 100, '#6b717b', `stroke="${INK}" stroke-width="2"`);
    s.line(545, gy + gd - 100, 645, gy + gd - 100, '#fff', 2, 'stroke-dasharray="6 5"');
    s.label(682, gy - 16, 'slijtage-\nindicator', { size: 15, stroke: MUTED });
    s.line(660, gy + 6, 612, gy + gd - 70, MUTED, 2);
    // maat 1,6 mm
    s.line(520, gy + gd - 100, 520, gy + gd, GRN, 4); s.line(510, gy + gd - 100, 530, gy + gd - 100, GRN, 4); s.line(510, gy + gd, 530, gy + gd, GRN, 4);
    s.label(470, gy + gd - 40, '1,6 mm', { size: 17, stroke: GRN });
    T(s, 595, 430, 'Indicator gelijk met het loopvlak?', 16, INK, 700);
    T(s, 595, 454, 'Dan zit je op de grens: vervangen.', 16, RED, 700);
    voet(s, 'Vervang liever vroeger: zomerband rond 3 mm, winterband onder 4 mm.', INK, 500, 56);
  });

// =====================================================================
// 4. Bandenspanning en slijtage
mk('schema-techniek4-bandenspanning', 'Bandenspanning: zie het aan de slijtage',
  'Drie loopvlakken van boven gezien. Links de juiste spanning: het profiel slijt gelijkmatig. In het midden te lage spanning: de buitenkanten zijn het meest versleten. Rechts te hoge spanning: het midden is het meest versleten. Onderaan: meet de spanning elke maand en voor een lange rit, met koude banden. De juiste waarde staat op een sticker in het portier of de tankklep, of in de handleiding.',
  'techniek-banden', ['TECH-009'], (s) => {
    s.titel('Bandenspanning: zie het aan de slijtage');
    const kol = [['Juiste spanning', 'gelijk versleten', 'geen', GRN, true], ['Te lage spanning', 'buitenkanten versleten', 'randen', RED, false], ['Te hoge spanning', 'midden versleten', 'midden', RED, false]];
    kol.forEach(([kop, sub, sl, col, ok], i) => {
      const x = 20 + i * 257, w = 245;
      card(s, x, 62, w, 380);
      T(s, x + w / 2, 96, kop, 20, INK, 800);
      loopvlak(s, x + 50, 116, w - 100, 230, sl);
      T(s, x + w / 2, 384, sub, 17, col, 700);
      mark(s, x + w / 2, 418, ok, 15);
    });
    card(s, 20, 456, 760, 132, { stroke: BLU, sw: 2.5 });
    T(s, 400, 492, 'Meet elke maand en voor een lange rit.', 19, INK, 700);
    T(s, 400, 524, 'Meet met koude banden.', 19, INK, 700);
    T(s, 400, 558, 'Juiste waarde: sticker in het portier of de tankklep, of de handleiding.', 16, MUTED, 600);
  });

// =====================================================================
// 5. Winter: banden, kettingen, spijkers
mk('schema-techniek4-winter', 'Winterbanden, kettingen en spijkers',
  'Drie kaarten. Links een thermometer onder 7 graden: winterbanden zijn in België niet verplicht, maar wel aangeraden bij koud weer. In het midden een band met sneeuwkettingen: alleen toegelaten bij sneeuw of ijzel. Rechts een band met spijkers, doorgestreept: spijkerbanden zijn verboden.',
  'techniek-banden', ['GEDR-001', 'TECH-008'], (s) => {
    s.titel('Winterbanden, kettingen en spijkers');
    const W = 245;
    // kaart 1: thermometer
    {
      const x = 20; card(s, x, 62, W, 470);
      T(s, x + W / 2, 98, 'Winterbanden', 21, INK, 800);
      const cx = x + W / 2;
      s.add(`<rect x="${cx - 14}" y="130" width="28" height="180" rx="14" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="${cx}" cy="322" r="26" fill="${BLU}" stroke="${INK}" stroke-width="3"/><rect x="${cx - 6}" y="230" width="12" height="90" fill="${BLU}"/>`);
      s.line(cx + 20, 230, cx + 50, 230, INK, 3);
      T(s, cx + 56, 237, '7 °C', 18, INK, 800, 'start');
      T(s, x + W / 2, 392, 'niet verplicht', 19, INK, 800);
      T(s, x + W / 2, 420, 'wel aangeraden', 17, MUTED, 600);
      T(s, x + W / 2, 444, 'als het koud is', 17, MUTED, 600);
      mark(s, x + W / 2, 492, true, 18);
    }
    // band (vooraanzicht) helper
    const band = (cx, cy, extra) => {
      s.add(`<rect x="${cx - 48}" y="${cy - 90}" width="96" height="180" rx="30" fill="#2f343c" stroke="${INK}" stroke-width="3"/>`);
      for (let k = -70; k <= 70; k += 28) s.add(`<rect x="${cx - 36}" y="${cy + k - 6}" width="72" height="12" rx="3" fill="#575d67"/>`);
      if (extra) extra();
    };
    {
      const x = 277; card(s, x, 62, W, 470);
      T(s, x + W / 2, 98, 'Sneeuwkettingen', 21, INK, 800);
      const cx = x + W / 2, cy = 230;
      band(cx, cy, () => {
        let p = '';
        for (let k = -80; k <= 60; k += 35) p += `M${cx - 50} ${cy + k} L${cx + 50} ${cy + k + 30} M${cx + 50} ${cy + k} L${cx - 50} ${cy + k + 30} `;
        s.add(`<path d="${p}" stroke="#c9ced6" stroke-width="5" fill="none" stroke-dasharray="8 4"/>`);
      });
      T(s, x + W / 2, 392, 'alleen bij', 19, INK, 800);
      T(s, x + W / 2, 420, 'sneeuw of ijzel', 19, INK, 800);
      mark(s, x + W / 2, 492, true, 18);
    }
    {
      const x = 535; card(s, x, 62, W, 470);
      T(s, x + W / 2, 98, 'Spijkerbanden', 21, INK, 800);
      const cx = x + W / 2, cy = 230;
      band(cx, cy, () => {
        for (let k = -70; k <= 70; k += 28) for (const dx of [-24, 0, 24]) s.circle(cx + dx, cy + k, 4, '#e8ecf3');
      });
      s.add(`<line x1="${cx - 70}" y1="${cy - 100}" x2="${cx + 70}" y2="${cy + 100}" stroke="${RED}" stroke-width="10" stroke-linecap="round"/>`);
      T(s, x + W / 2, 392, 'verboden', 19, RED, 800);
      mark(s, x + W / 2, 492, false, 18);
    }
    voet(s, 'Ook voor winterbanden is het minimum 1,6 mm profiel.', INK, 546, 46);
  });

// =====================================================================
// 6. Lichten controleren
mk('schema-techniek4-lichten', 'Werken al je lichten?',
  'Een auto van voren en van achteren gezien. Vooraan: dimlicht, grootlicht en richtingaanwijzers. Achteraan: achterlichten, remlichten, richtingaanwijzers en het licht boven de nummerplaat. Onderaan: kijk regelmatig of alles werkt. Voor de remlichten vraag je iemand om mee te kijken.',
  'techniek-onderhoud', ['GEDR-001', 'TECH-011'], (s) => {
    s.titel('Werken al je lichten?');
    const front = (cx, cy) => {
      s.add(`<path d="M${cx - 150} ${cy + 60} L${cx - 150} ${cy} Q${cx - 148} ${cy - 20} ${cx - 120} ${cy - 30} L${cx - 90} ${cy - 90} Q${cx - 84} ${cy - 100} ${cx - 70} ${cy - 100} L${cx + 70} ${cy - 100} Q${cx + 84} ${cy - 100} ${cx + 90} ${cy - 90} L${cx + 120} ${cy - 30} Q${cx + 148} ${cy - 20} ${cx + 150} ${cy} L${cx + 150} ${cy + 60} Z" fill="#d4dae4" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`);
      s.add(`<path d="M${cx - 78} ${cy - 88} L${cx + 78} ${cy - 88} L${cx + 104} ${cy - 36} L${cx - 104} ${cy - 36} Z" fill="#cfe6f7" stroke="${INK}" stroke-width="2"/>`);
      s.rect(cx - 140, cy + 60, 40, 26, '#2a2f38', 'rx="5"'); s.rect(cx + 100, cy + 60, 40, 26, '#2a2f38', 'rx="5"');
    };
    // vooraanzicht
    card(s, 20, 62, 370, 410);
    T(s, 205, 96, 'Vooraan', 21, INK, 800);
    const fx = 205, fy = 250;
    front(fx, fy);
    for (const sgn of [-1, 1]) {
      s.add(`<ellipse cx="${fx + sgn * 105}" cy="${fy + 6}" rx="30" ry="17" fill="#fff3a8" stroke="${INK}" stroke-width="2.5"/>`);
      s.rect(fx + sgn * 105 - (sgn > 0 ? -18 : 32), fy + 30, 14, 12, '#ff9d00', `stroke="${INK}" stroke-width="1.5" rx="2"`);
    }
    s.rect(fx - 40, fy + 30, 80, 22, '#fff', `stroke="${INK}" stroke-width="2" rx="3"`);
    s.label(110, 380, 'dimlicht en\ngrootlicht', { size: 16, stroke: MUTED });
    s.line(108, 352, fx - 105, fy + 22, MUTED, 2);
    s.label(305, 380, 'richting-\naanwijzer', { size: 16, stroke: MUTED });
    s.line(305, 352, fx + 130, fy + 42, MUTED, 2);
    // achteraanzicht
    card(s, 410, 62, 370, 410);
    T(s, 595, 96, 'Achteraan', 21, INK, 800);
    const bx = 595, by = 250;
    front(bx, by);
    for (const sgn of [-1, 1]) {
      s.rect(bx + sgn * 105 - 28, by - 8, 56, 22, '#ff3b30', `stroke="${INK}" stroke-width="2.5" rx="5"`);
      s.rect(bx + sgn * 105 - 28, by + 14, 56, 12, '#ff9d00', `stroke="${INK}" stroke-width="1.5" rx="3"`);
    }
    s.rect(bx - 15, by - 84, 30, 7, '#ff3b30', 'rx="3"');
    s.rect(bx - 40, by + 30, 80, 22, '#fff', `stroke="${INK}" stroke-width="2" rx="3"`);
    s.circle(bx, by + 26, 4, '#fff3a8', `stroke="${INK}" stroke-width="1.5"`);
    s.label(500, 160, 'remlichten', { size: 16, stroke: RED });
    s.line(500, 164, bx - 15, by - 82, RED, 2);
    s.line(500, 164, bx - 105, by - 8, RED, 2);
    s.label(500, 390, 'achterlicht en\nrichtingaanwijzer', { size: 15, stroke: MUTED });
    s.line(500, 362, bx - 105, by + 24, MUTED, 2);
    s.label(700, 390, 'licht\nnummerplaat', { size: 15, stroke: MUTED });
    s.line(700, 362, bx + 4, by + 28, MUTED, 2);
    voet(s, 'Remlichten? Vraag iemand om achter de auto te kijken.', INK, 492, 56);
  });

// =====================================================================
// 7. Vloeistoffen
mk('schema-techniek4-vloeistoffen', 'Olie, koeling, remmen en ruiten',
  'Vier kaarten over de vloeistoffen onder de motorkap. Motorolie: het peil op de peilstok ligt tussen minimum en maximum; je controleert het geregeld, met de auto stil op een vlakke plek. Koelvloeistof: gebruik de juiste soort en open de dop niet als de motor heet is. Remvloeistof: neemt vocht op en wordt meestal om de twee jaar vervangen. Ruitensproeiervloeistof: in de winter een soort die niet bevriest.',
  'techniek-onderhoud', ['TECH-010', 'TECH-011'], (s) => {
    s.titel('Olie, koeling, remmen en ruiten');
    const W = 372, H = 236;
    const k = [
      ['Motorolie', 'peil tussen min en max', 'controleer het geregeld'],
      ['Koelvloeistof', 'juiste soort gebruiken', 'heet? dop niet openen'],
      ['Remvloeistof', 'neemt vocht op', 'vervangen om de 2 jaar'],
      ['Ruitensproeier', 'bijvullen', 'in de winter: vorstvrij'],
    ];
    k.forEach(([kop, a, b], i) => {
      const x = 20 + (i % 2) * (W + 16), y = 62 + Math.floor(i / 2) * (H + 14);
      card(s, x, y, W, H);
      const ix = x + 80, iy = y + H / 2;
      if (i === 0) { // peilstok
        s.rect(ix - 8, iy - 80, 16, 160, '#c9ced6', `stroke="${INK}" stroke-width="2.5" rx="6"`);
        s.rect(ix - 8, iy - 10, 16, 90, '#c58b1a', 'rx="6"');
        s.line(ix - 22, iy - 30, ix + 22, iy - 30, INK, 3); s.line(ix - 22, iy + 30, ix + 22, iy + 30, INK, 3);
        T(s, ix + 28, iy - 24, 'max', 14, MUTED, 700, 'start'); T(s, ix + 28, iy + 36, 'min', 14, MUTED, 700, 'start');
      } else { // reservoir met kleur
        const col = ['', '#58c4c9', '#d9c24f', '#4f8fe0'][i];
        s.add(`<rect x="${ix - 40}" y="${iy - 50}" width="80" height="100" rx="12" fill="#f4f6f9" stroke="${INK}" stroke-width="3"/><rect x="${ix - 37}" y="${iy - 5}" width="74" height="52" rx="9" fill="${col}"/><rect x="${ix - 16}" y="${iy - 66}" width="32" height="18" rx="5" fill="${INK}"/>`);
        s.line(ix + 40, iy - 20, ix + 50, iy - 20, INK, 2.5); s.line(ix + 40, iy + 20, ix + 50, iy + 20, INK, 2.5);
      }
      T(s, x + 160, y + 72, kop, 22, INK, 800, 'start');
      T(s, x + 160, y + 120, a, 17, INK, 600, 'start');
      T(s, x + 160, y + 150, b, 16, MUTED, 600, 'start');
    });
    voet(s, 'Moet je vaak bijvullen? Laat het nakijken in de garage.', INK, 556, 38);
  });

// =====================================================================
// 8. Uitrusting
mk('schema-techniek4-uitrusting', 'Dit moet altijd in je auto',
  'Vier kaarten: een gevarendriehoek, een blustoestel dat verzegeld is, niet vervallen en dat je makkelijk kan nemen, een verbanddoos, en een fluohesje dat je binnen handbereik bewaart zodat je het aantrekt voor je uitstapt.',
  'techniek-uitrusting', ['GEDR-001', 'GEDR-014', 'TECH-006'], (s) => {
    s.titel('Dit moet altijd in je auto');
    const W = 178;
    const k = [['Gevaren-\ndriehoek', 'voor pech of\nongeval'], ['Blustoestel', 'bereikbaar en\nniet vervallen'], ['Verbanddoos', 'volledig en\nin orde'], ['Fluohesje', 'binnen\nhandbereik']];
    k.forEach(([kop, sub], i) => {
      const x = 20 + i * (W + 16), y = 62, cx = x + W / 2, cy = 190;
      card(s, x, y, W, 440);
      if (i === 0) s.add(`<path d="M${cx} ${cy - 60} L${cx + 62} ${cy + 50} L${cx - 62} ${cy + 50} Z" fill="none" stroke="${RED}" stroke-width="16" stroke-linejoin="round"/>`);
      if (i === 1) s.add(`<rect x="${cx - 30}" y="${cy - 50}" width="60" height="120" rx="20" fill="${RED}" stroke="${INK}" stroke-width="3"/><rect x="${cx - 12}" y="${cy - 78}" width="24" height="30" fill="${INK}"/><path d="M${cx + 10} ${cy - 70} L${cx + 50} ${cy - 84}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><rect x="${cx - 20}" y="${cy - 10}" width="40" height="40" rx="4" fill="#fff"/>`);
      if (i === 2) s.add(`<rect x="${cx - 62}" y="${cy - 45}" width="124" height="96" rx="12" fill="#fff" stroke="${INK}" stroke-width="3"/><rect x="${cx - 9}" y="${cy - 30}" width="18" height="66" fill="${GRN}"/><rect x="${cx - 33}" y="${cy - 6}" width="66" height="18" fill="${GRN}"/><rect x="${cx - 20}" y="${cy - 60}" width="40" height="16" rx="6" fill="none" stroke="${INK}" stroke-width="3"/>`);
      if (i === 3) s.add(`<path d="M${cx - 50} ${cy - 70} L${cx - 20} ${cy - 70} Q${cx} ${cy - 40} ${cx + 20} ${cy - 70} L${cx + 50} ${cy - 70} L${cx + 60} ${cy + 70} L${cx - 60} ${cy + 70} Z" fill="#d9f02c" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="${cx - 58}" y="${cy + 10}" width="116" height="14" fill="#c9ced6"/><rect x="${cx - 60}" y="${cy + 40}" width="120" height="14" fill="#c9ced6"/>`);
      T(s, cx, 320, kop, 20, INK, 800);
      T(s, cx, 400, sub, 16, MUTED, 600);
      mark(s, cx, 470, true, 18);
    });
    voet(s, 'Het hesje en de blusser horen niet onderaan in de koffer.', INK, 518, 56);
  });

// =====================================================================
// 9. Dashboard: kleuren
mk('schema-techniek4-dashboard-kleuren', 'De kleur van een lampje',
  'Vier dashboardlampjes met hun kleur. Rood, hier het lampje van de oliedruk: stop zodra het veilig kan. Oranje, hier het lampje van de motor: laat het snel nakijken. Groen, hier de richtingaanwijzers: een systeem staat aan. Blauw: het grootlicht staat aan.',
  'techniek-dashboard-kleuren', ['TECH-012', 'TECH-013'], (s) => {
    s.titel('De kleur van een lampje');
    const k = [['olie', 'rood', 'Rood', 'stop zodra het\nveilig kan', RED], ['motor', 'oranje', 'Oranje', 'laat het snel\nnakijken', ORA], ['richting', 'groen', 'Groen', 'een systeem\nstaat aan', GRN], ['grootlicht', 'blauw', 'Blauw', 'het grootlicht\nstaat aan', BLU]];
    k.forEach(([sym, kl, kop, sub, col], i) => {
      const W = 178, x = 20 + i * (W + 16), cx = x + W / 2;
      card(s, x, 62, W, 470);
      lamp(s, cx, 190, sym, kl, 130);
      T(s, cx, 320, kop, 26, col, 800);
      T(s, cx, 380, sub, 18, INK, 700);
    });
    voet(s, 'Rood is het ernstigst, daarna oranje.', INK, 546, 46);
  });

// =====================================================================
// 10. Dashboard: rood
mk('schema-techniek4-dashboard-rood', 'Rode lampjes: veilig stoppen',
  'Drie rode dashboardlampjes. Een oliekannetje: de oliedruk is te laag. Een uitroepteken in een cirkel tussen haakjes: een probleem met de remmen, of de handrem staat nog op. Een thermometer in golven: de motor is te warm. Onderaan: stop op een veilige plek, zet de motor uit en zoek de oorzaak of bel pechhulp.',
  'techniek-dashboard-symbolen', ['TECH-012', 'TECH-013'], (s) => {
    s.titel('Rode lampjes: veilig stoppen');
    const k = [['olie', 'Oliedruk', 'te laag'], ['remmen', 'Remmen', 'of handrem nog op'], ['koeling', 'Motor te warm', 'koelvloeistof']];
    k.forEach(([sym, kop, sub], i) => {
      const W = 245, x = 20 + i * (W + 12), cx = x + W / 2;
      card(s, x, 62, W, 400);
      lamp(s, cx, 200, sym, 'rood', 150);
      T(s, cx, 340, kop, 23, INK, 800);
      T(s, cx, 380, sub, 18, MUTED, 600);
    });
    card(s, 20, 478, 760, 110, { stroke: RED, sw: 3 });
    T(s, 400, 520, 'Stop op een veilige plek en zet de motor uit.', 20, RED, 800);
    T(s, 400, 556, 'Zoek de oorzaak of bel pechhulp.', 19, INK, 700);
  });

// =====================================================================
// 11. Dashboard: oranje
mk('schema-techniek4-dashboard-oranje', 'Oranje lampjes: laten nakijken',
  'Drie oranje dashboardlampjes. Een motorblok: een storing aan de motor. Een cirkel met de letters ABS: het antiblokkeersysteem werkt niet, je remt nog wel. Een zittende persoon met een bal voor zich: een storing aan de airbag. Onderaan: je mag rustig verder rijden, maar laat het snel nakijken. Knippert het motorlampje, dan stop je veilig.',
  'techniek-dashboard-symbolen', ['TECH-012', 'TECH-013'], (s) => {
    s.titel('Oranje lampjes: laten nakijken');
    const k = [['motor', 'Motorstoring', 'knippert het: stop'], ['abs', 'ABS', 'je remt nog wel'], ['airbag', 'Airbag', 'werkt misschien niet']];
    k.forEach(([sym, kop, sub], i) => {
      const W = 245, x = 20 + i * (W + 12), cx = x + W / 2;
      card(s, x, 62, W, 400);
      lamp(s, cx, 200, sym, 'oranje', 150);
      T(s, cx, 340, kop, 23, INK, 800);
      T(s, cx, 380, sub, 18, i === 0 ? RED : MUTED, i === 0 ? 800 : 600);
    });
    card(s, 20, 478, 760, 110, { stroke: ORA, sw: 3 });
    T(s, 400, 520, 'Je mag rustig verder rijden.', 20, INK, 800);
    T(s, 400, 556, 'Laat het zo snel mogelijk nakijken.', 19, INK, 700);
  });

// =====================================================================
// 12. Stopafstand
mk('schema-techniek4-stopafstand', 'Stopafstand: reactie en remmen',
  'Twee balken, niet op schaal in meter maar wel in verhouding. Bovenaan een auto aan 50 km/u: eerst een blauw stuk reactieafstand, dan een rood stuk remafstand. Onderaan dezelfde auto aan 100 km/u: de reactieafstand is twee keer zo lang en de remafstand ongeveer vier keer zo lang. De stopafstand is reactieafstand plus remafstand. Op een nat wegdek, met versleten banden of met zware lading wordt hij nog langer.',
  'gedrag-remweg', ['GEDR-008'], (s) => {
    s.titel('Stopafstand: reactie en remmen');
    const x0 = 160, a = 70, b = 70;
    const rij = (y, v, ra, rb, txt) => {
      card(s, 20, y - 70, 760, 150);
      T(s, 40, y - 36, v, 22, INK, 800, 'start');
      carSide(s, 36, y + 50, 100, BLU);
      s.rect(x0, y - 4, ra, 40, BLU, 'rx="6"');
      s.rect(x0 + ra, y - 4, rb, 40, RED, 'rx="6"');
      s.add(`<rect x="${x0}" y="${y - 4}" width="${ra + rb}" height="40" rx="6" fill="none" stroke="${INK}" stroke-width="2.5"/>`);
      if (txt) { T(s, x0 + ra / 2, y + 60, txt[0], 17, BLU, 800); T(s, x0 + ra + rb / 2, y + 60, txt[1], 17, RED, 800); }
    };
    rij(160, '50 km/u', a, b, ['reactie', 'remmen']);
    rij(350, '100 km/u', a * 2, b * 4, ['2 keer zo lang', 'ongeveer 4 keer zo lang']);
    card(s, 20, 450, 760, 138, { stroke: INK, sw: 2.5 });
    s.rect(60, 474, 26, 26, BLU, 'rx="4"'); T(s, 100, 494, 'reactieafstand: je rijdt door tot je remt', 18, INK, 700, 'start');
    s.rect(60, 512, 26, 26, RED, 'rx="4"'); T(s, 100, 532, 'remafstand: van remmen tot stilstand', 18, INK, 700, 'start');
    T(s, 400, 574, 'Nat wegdek, versleten banden of zware lading: nog langer.', 17, MUTED, 700);
  });

// =====================================================================
// 13. Noodstop met ABS
mk('schema-techniek4-abs', 'Noodstop met ABS',
  'Links een voet die het rempedaal hard indrukt, met de tekst: duw hard en blijf duwen. Het pedaal trilt: dat is normaal. In het midden een auto die tijdens het remmen nog kan uitwijken: met ABS blokkeren de wielen niet en kan je blijven sturen. Rechts het oranje ABS-lampje: brandt het, dan rem je nog gewoon, maar zonder ABS. Laat het nakijken.',
  'gedrag-remweg', ['TECH-012'], (s) => {
    s.titel('Noodstop met ABS');
    const W = 245;
    // pedaal
    {
      const x = 20, cx = x + W / 2; card(s, x, 62, W, 480);
      T(s, cx, 98, 'Duw hard', 21, INK, 800);
      s.add(`<path d="M${cx - 10} 150 L${cx + 20} 300" stroke="#8a8f98" stroke-width="12" stroke-linecap="round"/><rect x="${cx - 10}" y="290" width="70" height="26" rx="6" fill="#3a3f47" transform="rotate(-20 ${cx + 25} 303)"/>`);
      s.arrow(cx + 70, 170, cx + 40, 262, RED, 8);
      for (const d of [-1, 1]) s.add(`<path d="M${cx - 60 + d * 4} 300 l8 -8 l-8 -8 l8 -8" fill="none" stroke="${ORA}" stroke-width="3" stroke-linecap="round"/>`);
      T(s, cx, 380, 'en blijf duwen', 19, INK, 800);
      T(s, cx, 420, 'het pedaal trilt:', 17, MUTED, 600);
      T(s, cx, 446, 'dat is normaal', 17, MUTED, 600);
    }
    // sturen
    {
      const x = 277, cx = x + W / 2; card(s, x, 62, W, 480);
      T(s, cx, 98, 'Je kan sturen', 21, INK, 800);
      s.rect(x + 30, 120, W - 60, 300, C.road, 'rx="8"');
      s.line(cx, 125, cx, 415, '#fff', 3, 'stroke-dasharray="16 14"');
      s.add(`<rect x="${cx + 10}" y="150" width="50" height="40" rx="6" fill="#c9a36b" stroke="${INK}" stroke-width="2.5"/>`);
      s.route(`M ${cx + 35} 380 Q ${cx + 35} 280 ${cx - 30} 220 L ${cx - 30} 150`, GRN, { w: 4 });
      s.car(cx + 35, 380, 0, 'blauw', null, { brake: true });
      T(s, cx, 470, 'de wielen blokkeren niet', 17, MUTED, 600);
    }
    // lampje
    {
      const x = 535, cx = x + W / 2; card(s, x, 62, W, 480);
      T(s, cx, 98, 'ABS-lampje aan?', 21, INK, 800);
      lamp(s, cx, 220, 'abs', 'oranje', 140);
      T(s, cx, 350, 'je remt nog gewoon,', 17, INK, 700);
      T(s, cx, 376, 'maar zonder ABS', 17, INK, 700);
      T(s, cx, 430, 'laat het nakijken', 17, ORA, 800);
    }
    voet(s, 'ABS helpt je sturen. Hou toch altijd genoeg afstand.', INK, 552, 38);
  });

// =====================================================================
// 14. Aanhangwagen
mk('schema-techniek4-aanhangwagen', 'Aanhangwagen met rijbewijs B',
  'Drie rijen met een auto en een aanhangwagen. Het gaat telkens om de maximaal toegelaten massa. Bovenaan: een aanhangwagen van hoogstens 750 kg mag met rijbewijs B. In het midden: een zwaardere aanhangwagen mag met rijbewijs B als auto en aanhangwagen samen hoogstens 3500 kg zijn. Onderaan: samen meer dan 3500 kg kan niet met gewoon rijbewijs B. Dan heb je code 96 nodig, een extra opleiding die geldt tot 4250 kg samen, of rijbewijs BE.',
  'gedrag-lading', ['RIJB-011'], (s) => {
    s.titel('Aanhangwagen met rijbewijs B', 'maximaal toegelaten massa');
    const rij = (y, tw, th, a, b, ok, b2) => {
      card(s, 20, y, 760, 150);
      trailer(s, 50, y + 120, tw, th);
      carSide(s, 50 + tw + 22, y + 120, 170, BLU);
      T(s, 430, y + 58, a, 20, INK, 800, 'start');
      T(s, 430, y + 92, b, 17, MUTED, 600, 'start');
      if (b2) T(s, 430, y + 118, b2, 17, MUTED, 600, 'start');
      mark(s, 740, y + 75, ok, 20);
    };
    rij(76, 90, 40, 'aanhangwagen tot 750 kg', 'mag met rijbewijs B', true);
    rij(238, 130, 60, 'zwaardere aanhangwagen', 'mag als samen hoogstens 3500 kg', true);
    rij(400, 150, 80, 'samen meer dan 3500 kg', 'code 96: extra opleiding, tot 4250 kg', false, 'of rijbewijs BE');
  });

// =====================================================================
// 15. Toerental
mk('schema-techniek4-toerental', 'Schakel vroeg naar een hogere versnelling',
  'Een toerenteller van 0 tot 7 duizend toeren per minuut. Tussen 2 en 2,5 duizend toeren is een groene zone gekleurd. De naald staat in die groene zone. Tekst: met een benzinemotor schakel je op voor 2500 toeren, met een diesel voor 2000 toeren.',
  'techniek-zuinig-rijden', ['TECH-014'], (s) => {
    s.titel('Schakel vroeg naar een hogere versnelling');
    const cx = 260, cy = 320, R = 185;
    card(s, 20, 62, 480, 480);
    const ang = (v) => Math.PI * (1.25 - 1.5 * v / 7); // 0 -> 225 graden, 7 -> -45 graden
    const pt = (v, r) => [cx + r * Math.cos(ang(v)), cy - r * Math.sin(ang(v))];
    s.circle(cx, cy, R + 10, '#171b22');
    const arc = (v1, v2, r, col, w) => { const [x1, y1] = pt(v1, r), [x2, y2] = pt(v2, r); s.add(`<path d="M${f(x1)} ${f(y1)} A${r} ${r} 0 ${v2 - v1 > 3.5 ? 1 : 0} 1 ${f(x2)} ${f(y2)}" fill="none" stroke="${col}" stroke-width="${w}"/>`); };
    arc(0, 7, R - 18, '#3a3f47', 22);
    arc(2, 2.5, R - 18, '#2fd36b', 22);
    arc(5.5, 7, R - 18, '#ff3b30', 22);
    for (let v = 0; v <= 7; v++) { const [x1, y1] = pt(v, R - 34), [x2, y2] = pt(v, R - 54); s.line(x1, y1, x2, y2, '#e8ecf3', 4); const [tx, ty] = pt(v, R - 80); T(s, tx, ty + 8, String(v), 24, '#e8ecf3', 700); }
    const [nx, ny] = pt(2.25, R - 40);
    s.line(cx, cy, nx, ny, '#ff9d00', 7, 'stroke-linecap="round"');
    s.circle(cx, cy, 14, '#ff9d00');
    T(s, cx, cy + 80, 'x 1000 toeren', 18, '#c9ced6', 600);
    card(s, 520, 62, 260, 230, { stroke: GRN, sw: 3 });
    T(s, 650, 110, 'Benzine', 22, INK, 800);
    T(s, 650, 150, 'opschakelen', 18, MUTED, 600);
    T(s, 650, 186, 'voor 2500', 26, GRN, 800);
    T(s, 650, 216, 'toeren', 18, MUTED, 600);
    card(s, 520, 312, 260, 230, { stroke: GRN, sw: 3 });
    T(s, 650, 360, 'Diesel', 22, INK, 800);
    T(s, 650, 400, 'opschakelen', 18, MUTED, 600);
    T(s, 650, 436, 'voor 2000', 26, GRN, 800);
    T(s, 650, 466, 'toeren', 18, MUTED, 600);
    voet(s, 'Lager toerental = minder verbruik.', INK, 552, 38);
  });

// =====================================================================
// 16. Zuinig: de auto
mk('schema-techniek4-zuinig-auto', 'Je auto zuinig houden',
  'Vier kaarten. Banden: controleer de spanning elke maand, te zachte banden verbruiken meer. Gewicht: elke 100 kg extra kost ongeveer 5 procent meer brandstof. Dakkoffer: haal hem eraf als je hem niet gebruikt, hij kan 10 tot 15 procent meer verbruik geven. Wachten: moet je langer dan 30 seconden wachten, zet dan de motor uit.',
  'techniek-zuinig-rijden', ['TECH-014', 'TECH-009'], (s) => {
    s.titel('Je auto zuinig houden');
    const W = 372, H = 236;
    const k = [['Banden', 'spanning elke maand', 'te zacht: meer verbruik'], ['Gewicht', 'haal ballast uit de koffer', '100 kg: ongeveer 5 % meer'], ['Dakkoffer', 'niet nodig? eraf', 'tot 10 à 15 % meer verbruik'], ['Wachten', 'langer dan 30 seconden?', 'zet de motor uit']];
    k.forEach(([kop, a, b], i) => {
      const x = 20 + (i % 2) * (W + 16), y = 62 + Math.floor(i / 2) * (H + 14), ix = x + 78, iy = y + H / 2;
      card(s, x, y, W, H);
      if (i === 0) { s.circle(ix, iy, 52, '#2f343c', `stroke="${INK}" stroke-width="3"`); s.circle(ix, iy, 24, '#c9ced6', `stroke="${INK}" stroke-width="2"`); }
      if (i === 1) { s.add(`<path d="M${ix - 40} ${iy + 50} L${ix - 28} ${iy - 20} L${ix + 28} ${iy - 20} L${ix + 40} ${iy + 50} Z" fill="#3a3f47"/><circle cx="${ix}" cy="${iy - 32}" r="14" fill="none" stroke="#3a3f47" stroke-width="7"/>`); T(s, ix, iy + 30, 'kg', 22, '#fff', 800); }
      if (i === 2) { carSide(s, ix - 66, iy + 50, 132, BLU); s.add(`<rect x="${ix - 40}" y="${iy - 30}" width="84" height="22" rx="10" fill="#3a3f47" stroke="${INK}" stroke-width="2"/>`); }
      if (i === 3) { s.circle(ix, iy, 50, '#fff', `stroke="${INK}" stroke-width="4"`); s.line(ix, iy, ix, iy - 36, INK, 5, 'stroke-linecap="round"'); s.line(ix, iy, ix + 26, iy + 10, INK, 5, 'stroke-linecap="round"'); }
      T(s, x + 160, y + 72, kop, 22, INK, 800, 'start');
      T(s, x + 160, y + 120, a, 16, INK, 600, 'start');
      T(s, x + 160, y + 150, b, 16, MUTED, 600, 'start');
    });
    voet(s, 'Airco? Gebruik ze alleen als het nodig is.', INK, 556, 38);
  });

// =====================================================================
// 17. LEZ: wie mag binnen?
mk('schema-techniek4-lez', 'Lage-emissiezone Antwerpen en Gent',
  'Een tabel voor personenwagens in de lage-emissiezones van Antwerpen en Gent, zoals de regels nu gelden. Diesel: Euro 5 en Euro 6 mogen vrij binnen, oudere diesels niet zonder toelating. Benzine: Euro 2 tot en met Euro 6 mogen vrij binnen, Euro 1 en ouder niet zonder toelating. Elektrisch en waterstof: altijd. Onderaan: een buitenlandse nummerplaat registreer je eerst. De zone geldt dag en nacht.',
  'techniek-lez', ['TECH-015', 'TECH-020', 'TECH-017'], (s) => {
    s.titel('Lage-emissiezone Antwerpen en Gent', 'personenwagen');
    const cols = ['Euro 1', 'Euro 2', 'Euro 3', 'Euro 4', 'Euro 5', 'Euro 6'];
    const x0 = 230, cw = 90, y0 = 96, rh = 96;
    card(s, 20, 80, 760, 340);
    cols.forEach((c, i) => T(s, x0 + i * cw + cw / 2, y0 + 30, c, 17, INK, 800));
    const rows = [['Diesel', [0, 0, 0, 0, 1, 1]], ['Benzine', [0, 1, 1, 1, 1, 1]], ['Elektrisch\nof waterstof', [1, 1, 1, 1, 1, 1]]];
    rows.forEach(([naam, v], r) => {
      const y = y0 + 50 + r * rh;
      T(s, 40, y + rh / 2 - (naam.includes('\n') ? 4 : -6), naam, 19, INK, 800, 'start');
      if (r === 2) { s.rect(x0 + 4, y + 14, cw * 6 - 8, rh - 28, '#e3f5ea', 'rx="10"'); mark(s, x0 + 3 * cw, y + rh / 2, true, 20); T(s, x0 + 3 * cw + 30, y + rh / 2 + 6, 'altijd', 18, GRN, 800, 'start'); return; }
      v.forEach((ok, i) => { s.rect(x0 + i * cw + 4, y + 14, cw - 8, rh - 28, ok ? '#e3f5ea' : '#fbe3e3', 'rx="10"'); mark(s, x0 + i * cw + cw / 2, y + rh / 2, !!ok, 18); });
    });
    card(s, 20, 436, 760, 152, { stroke: BLU, sw: 2.5 });
    s.rect(44, 460, 24, 24, '#e3f5ea', `rx="4" stroke="${GRN}" stroke-width="2"`); T(s, 80, 479, 'vrij binnen', 17, INK, 700, 'start');
    s.rect(260, 460, 24, 24, '#fbe3e3', `rx="4" stroke="${RED}" stroke-width="2"`); T(s, 296, 479, 'niet zonder toelating (vaak betalend)', 17, INK, 700, 'start');
    T(s, 400, 526, 'Buitenlandse nummerplaat: eerst registreren.', 18, INK, 700);
    T(s, 400, 560, 'De zone geldt dag en nacht, 7 dagen op 7.', 18, INK, 700);
  });

// =====================================================================
// 18. Soorten hybride en elektrisch
mk('schema-techniek4-hybride', 'Van brandstof naar elektrisch',
  'Vijf rijen, van weinig naar veel elektrisch. Micro-hybride: alleen een start-stopsysteem. Mild hybrid: een kleine elektromotor helpt de brandstofmotor. Full hybrid: rijdt kort elektrisch, de batterij laadt tijdens het rijden en het remmen. Plug-inhybride: een grotere batterij die je met een kabel laadt, vaak 50 km of meer elektrisch. Elektrisch: alleen een batterij en een elektromotor, geen uitlaat. Een balk per rij toont hoeveel elektrisch.',
  'techniek-hybride-elektrisch', ['TECH-018'], (s) => {
    s.titel('Van brandstof naar elektrisch');
    const rows = [['Micro-hybride', 'alleen start-stop', 0.05, false], ['Mild hybrid', 'kleine elektromotor helpt', 0.2, false], ['Full hybrid', 'laadt bij rijden en remmen', 0.4, false], ['Plug-inhybride', 'laden met kabel, vaak 50 km of meer', 0.65, true], ['Elektrisch', 'alleen batterij, geen uitlaat', 1, true]];
    rows.forEach(([naam, sub, e, kabel], i) => {
      const y = 62 + i * 104;
      card(s, 20, y, 760, 94);
      T(s, 40, y + 40, naam, 21, INK, 800, 'start');
      T(s, 40, y + 70, sub, 16, MUTED, 600, 'start');
      const bx = 380, bw = 300;
      s.rect(bx, y + 32, bw, 30, '#f0c27a', 'rx="8"');
      s.rect(bx, y + 32, bw * e, 30, '#59b3e8', 'rx="8"');
      s.add(`<rect x="${bx}" y="${y + 32}" width="${bw}" height="30" rx="8" fill="none" stroke="${INK}" stroke-width="2"/>`);
      if (kabel) s.add(`<g transform="translate(${bx + bw + 30} ${y + 47})"><rect x="-14" y="-12" width="24" height="24" rx="4" fill="${INK}"/><line x1="10" y1="-6" x2="20" y2="-6" stroke="${INK}" stroke-width="4"/><line x1="10" y1="6" x2="20" y2="6" stroke="${INK}" stroke-width="4"/><path d="M-14 0 Q-30 0 -30 20" fill="none" stroke="${INK}" stroke-width="4"/></g>`);
    });
    s.rect(380, 582, 20, 12, '#f0c27a', 'rx="3"'); T(s, 406, 593, 'brandstof', 14, INK, 700, 'start');
    s.rect(500, 582, 20, 12, '#59b3e8', 'rx="3"'); T(s, 526, 593, 'elektrisch', 14, INK, 700, 'start');
  });

// =====================================================================
// 19. Elektrisch rijden
mk('schema-techniek4-elektrisch', 'Rijden met een elektrische auto',
  'Drie kaarten. Regeneratief remmen: als je vertraagt, werkt de elektromotor als dynamo en laadt hij de batterij op. Stil: een elektrische auto hoor je bijna niet; nieuwe elektrische en hybride auto maken bij lage snelheid, tot 20 km/u, een waarschuwingsgeluid. Lage-emissiezone: een elektrische auto mag er altijd in.',
  'techniek-hybride-elektrisch', ['TECH-018', 'TECH-015'], (s) => {
    s.titel('Rijden met een elektrische auto');
    const W = 245;
    {
      const x = 20, cx = x + W / 2; card(s, x, 62, W, 480);
      T(s, cx, 98, 'Remmen laadt op', 20, INK, 800);
      s.circle(cx - 40, 210, 40, '#2a2f38'); s.circle(cx - 40, 210, 16, '#c9ced6');
      s.add(`<rect x="${cx + 10}" y="270" width="70" height="40" rx="6" fill="#fff" stroke="${INK}" stroke-width="3"/><rect x="${cx + 80}" y="282" width="7" height="16" fill="${INK}"/><rect x="${cx + 14}" y="274" width="40" height="32" rx="3" fill="${GRN}"/>`);
      s.route(`M ${cx - 4} 220 Q ${cx + 40} 220 ${cx + 44} 262`, GRN, { w: 4 });
      T(s, cx, 380, 'de motor werkt dan', 17, INK, 700);
      T(s, cx, 406, 'als een dynamo', 17, INK, 700);
    }
    {
      const x = 277, cx = x + W / 2; card(s, x, 62, W, 480);
      T(s, cx, 98, 'Stil', 20, INK, 800);
      carSide(s, cx - 75, 250, 150, GRN);
      for (let k = 1; k <= 3; k++) s.add(`<path d="M${cx + 78 + k * 9} ${204 - k * 8} Q${cx + 88 + k * 11} 214 ${cx + 78 + k * 9} ${224 + k * 8}" fill="none" stroke="${ORA}" stroke-width="4" stroke-linecap="round"/>`);
      T(s, cx, 330, 'je hoort hem bijna niet', 16, INK, 700);
      T(s, cx, 370, 'nieuwe auto\'s maken tot', 16, MUTED, 600);
      T(s, cx, 394, '20 km/u een geluid', 16, MUTED, 600);
      T(s, cx, 440, 'let op voetgangers', 17, ORA, 800);
    }
    {
      const x = 535, cx = x + W / 2; card(s, x, 62, W, 480);
      T(s, cx, 98, 'Lage-emissiezone', 20, INK, 800);
      s.circle(cx, 220, 70, '#e3f5ea', `stroke="${GRN}" stroke-width="4"`);
      mark(s, cx, 220, true, 36);
      T(s, cx, 350, 'mag er altijd in', 17, INK, 700);
    }
    voet(s, 'Geen uitlaat: geen uitlaatgassen op straat.', INK, 552, 38);
  });

// ---------- registratie ----------
const idx = LIST.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-les4-techniek.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + " extra schema's (les 4, techniek) geschreven");
