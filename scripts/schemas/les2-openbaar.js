'use strict';
// Schema's voor hoofdstuk 'Openbaar vervoer' (les 2, thema openbaar).
// Genereert site/img/schemas/schema-openbaar-*.svg + schema-bus-halte.svg en data/schemas-extra-les2-openbaar.json.
// Gebruik: node scripts/schemas/les2-openbaar.js
// Regels: rechts rijdend verkeer, geen bordcodes in zichtbare tekst, elke SVG heeft <title> + <desc>.
// Feiten: KB 1 december 1975 (wegcode.be), mobilit.belgium.be (1711), wegcode.be-nieuws 9 december 2026 (nieuwe Code gepland op 1 januari 2028).
const fs = require('fs');
const path = require('path');
const { Svg, C, f, ROOT } = require('./lib');

const GRN = '#1f9d55', RED = '#d63a3a', ORA = '#f08a1c', BLU = '#2f6fd6', INK = C.ink;
const PAPER = '#e9edf3', EDGE = '#c9d1de', MUTED = '#5b6577';

const THEORIE = {};
for (const fn of fs.readdirSync(path.join(ROOT, 'data', 'theorie'))) {
  if (!fn.endsWith('.json')) continue;
  const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'theorie', fn), 'utf8'));
  for (const b of d.blokken || []) THEORIE[b.id] = b;
}
const LIST = [];
function mk(naam, title, desc, tb, draw, opt = {}) {
  if (tb && !THEORIE[tb]) throw new Error('theorieblok bestaat niet: ' + tb);
  const s = new Svg(naam, title, desc, opt);
  draw(s);
  const e = s.finish({ theorieblok: tb || undefined, bronnen: tb ? THEORIE[tb].bronnen : undefined });
  e.type = 'uitleg';
  LIST.push(e);
  return e;
}

// ---- tekenhulpen
const card = (s, x, y, w, h, o = {}) => s.add(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${o.rx || 14}" fill="${o.fill || '#fff'}" stroke="${o.stroke || EDGE}" stroke-width="${o.sw || 2}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`);
function mark(s, x, y, ok, r = 16) {
  s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${ok ? GRN : RED}" stroke="#fff" stroke-width="2.5"/>`);
  const a = r * 0.45;
  if (ok) s.add(`<path d="M${f(x - a)},${f(y)} L${f(x - a / 3)},${f(y + a * 0.8)} L${f(x + a)},${f(y - a * 0.7)}" fill="none" stroke="#fff" stroke-width="${f(r / 4)}" stroke-linecap="round" stroke-linejoin="round"/>`);
  else s.add(`<g stroke="#fff" stroke-width="${f(r / 4)}" stroke-linecap="round"><line x1="${f(x - a)}" y1="${f(y - a)}" x2="${f(x + a)}" y2="${f(y + a)}"/><line x1="${f(x + a)}" y1="${f(y - a)}" x2="${f(x - a)}" y2="${f(y + a)}"/></g>`);
}
function parrow(s, d, color = INK, w = 5, dash) {
  const m = s.marker(color);
  s.add(`<path d="${d}" fill="none" stroke="#fff" stroke-width="${w + 4}" stroke-linecap="round" stroke-linejoin="round" opacity="0.7"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`);
  return s.add(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''} marker-end="url(#${m})"/>`);
}
function sc(s, x, y, k, fn, rot = 0) {
  const n = s.b.length; fn(); const parts = s.b.splice(n);
  s.add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${k})">${parts.join('')}</g>`);
}
const nbadge = (s, x, y, n, r = 15, fill = INK, fg = '#fff') => { s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${fill}" stroke="#fff" stroke-width="2"/>`); s.text(x, y + r * 0.38, n, { size: r * 1.3, fill: fg, weight: 800 }); };
// label verticaal gecentreerd rond cy
function pill(s, cx, cy, str, o = {}) {
  const size = o.size || 16, n = String(str).split('\n').length;
  const h = n * size * 1.18 + 10;
  return s.label(cx, cy - h / 2 + size + 2, str, o);
}
const hatch = (s) => {
  if (!s._hatch) { s._hatch = 1; s.defs.push(`<pattern id="hatcho" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="rgba(214,58,58,.22)"/><line x1="0" y1="0" x2="0" y2="12" stroke="${RED}" stroke-width="5"/></pattern>`); }
  return 'url(#hatcho)';
};
const haltebord = (s, x, y) => {
  s.line(x, y, x, y + 26, '#8d949e', 5);
  s.add(`<rect x="${x - 36}" y="${y - 30}" width="72" height="32" rx="6" fill="#1c2230" stroke="#fff" stroke-width="2"/>`);
  s.text(x, y - 7, 'HALTE', { size: 17, fill: '#fff', weight: 800 });
};
// halve slagboom (bovenaanzicht): paal op (px,py), arm naar links (dir -1) of rechts (dir 1) over len
function slagboom(s, px, py, dir, len) {
  const x0 = dir < 0 ? px - len : px;
  s.add(`<rect x="${f(x0)}" y="${f(py - 5)}" width="${f(len)}" height="10" fill="#fff" stroke="${RED}" stroke-width="2"/>`);
  for (let i = 0; i < len / 20 - 0.5; i++) s.rect(x0 + 4 + i * 20, py - 5, 10, 10, RED);
  s.add(`<rect x="${f(px - 8)}" y="${f(py - 8)}" width="16" height="16" rx="3" fill="#555" stroke="#222" stroke-width="1.5"/>`);
}
const phone = (s, x, y, k = 1) => s.add(`<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><rect x="-15" y="-28" width="30" height="56" rx="6" fill="#222" stroke="#000" stroke-width="2"/><rect x="-11.5" y="-22" width="23" height="42" rx="2" fill="#7fb8e0"/><circle cx="0" cy="24" r="2" fill="#777"/></g>`);

// =====================================================================
// 1. Tramsporen in of buiten de rijbaan
mk('schema-openbaar-sporen', 'Tramsporen: in de rijbaan of buiten de rijbaan',
  'Twee bovenaanzichten naast elkaar, rechts rijdend verkeer. Links: een weg waar de tramsporen in de rijbaan liggen. De tram rijdt mee in de rechterrijstrook en een auto rijdt erachter. Rechts: de tram rijdt op een eigen spoor naast de weg, gescheiden door een groene strook. Een auto op dat spoor is fout (rood kruis); de auto op de weg is goed.',
  'openbaar-spoorvoertuigen-voorrang', (s) => {
    s.titel('Tramsporen: in of buiten de rijbaan');
    // scheiding van de twee panelen
    s.rect(398, 48, 4, 552, '#ffffff', 'opacity="0.85"');
    // --- links: sporen in de rijbaan
    s.rect(90, 48, 220, 552, C.road);
    s.line(200, 48, 200, 600, '#fff', 3, 'stroke-dasharray="16 14"');
    s.track(255, 600, 255, 48);
    s.tram(255, 230, 0, null);
    s.car(255, 470, 0, 'blauw', null);
    s.car(145, 360, 180, 'rood', null);
    mark(s, 300, 470, true, 15);
    pill(s, 200, 560, 'In de rijbaan:\nde tram rijdt mee', { size: 17 });
    // --- rechts: sporen buiten de rijbaan (eigen bedding)
    s.rect(440, 48, 180, 552, C.road);
    s.line(530, 48, 530, 600, '#fff', 3, 'stroke-dasharray="16 14"');
    s.rect(620, 48, 26, 552, C.grass2);
    s.rect(646, 48, 70, 552, '#b9b2a4');
    s.track(681, 600, 681, 48);
    s.tram(681, 200, 0, null);
    s.car(681, 420, 0, 'rood', null);
    mark(s, 728, 420, false, 16);
    s.car(575, 440, 0, 'blauw', null);
    mark(s, 575, 392, true, 15);
    pill(s, 600, 560, 'Buiten de rijbaan:\nniet op rijden', { size: 17 });
  });

// =====================================================================
// 2. Bus vertrekt uit zijn halte (binnen de bebouwde kom) - ook gebruikt door data/theorie/voorrang.json
mk('schema-bus-halte', 'Een bus vertrekt uit zijn halte binnen de bebouwde kom',
  'Bovenaanzicht van een straat binnen de bebouwde kom, rechts rijdend verkeer. Een lijnbus staat aan de halte langs het trottoir rechts en zet zijn linkse richtingaanwijzer aan om te vertrekken. Een auto die in dezelfde richting rijdt, komt van achteren, vertraagt (remlichten aan) en laat de bus vertrekken.',
  'openbaar-bushalte-vertrek', (s) => {
    s.titel('Bus vertrekt uit de halte: laat hem gaan', 'binnen de bebouwde kom');
    s.rect(230, 66, 300, 534, C.road);
    s.line(380, 66, 380, 600, '#fff', 3, 'stroke-dasharray="16 14"');
    s.rect(530, 66, 80, 534, C.sidewalk);
    haltebord(s, 570, 240);
    // bus aan de halte, linkse richtingaanwijzer
    s.bus(495, 290, 0, null, { blink: 'L' });
    parrow(s, 'M488,225 C486,190 452,175 452,120', '#f2c230', 6, '12 8');
    // auto erachter, remt
    s.car(450, 500, 0, 'blauw', null, { brake: true });
    s.add(`<g stroke="${RED}" stroke-width="4" stroke-linecap="round"><line x1="430" y1="538" x2="424" y2="550"/><line x1="450" y1="540" x2="450" y2="554"/><line x1="470" y1="538" x2="476" y2="550"/></g>`);
    s.car(305, 180, 180, 'rood', null);
    pill(s, 120, 250, 'De bus zet zijn\nrichtingaanwijzer\nlinks aan', { size: 17 });
    pill(s, 120, 470, 'Jij vertraagt en\nlaat de bus\nvertrekken', { size: 17, bg: GRN, fg: '#fff' });
    pill(s, 700, 420, 'Bus van het\nopenbaar vervoer\nverlaat de halte', { size: 15 });
  });

// =====================================================================
// 3. Parkeerverbod bij een halte
mk('schema-openbaar-halte-parkeren', 'Bij een halte: niet parkeren tot 15 meter van het haltebord',
  'Bovenaanzicht van een straat, rechts rijdend verkeer. Langs het trottoir onderaan staat een haltebord met een bus die aan de halte stopt. Aan beide kanten van het haltebord is een rode zone van minder dan 15 meter getekend waar parkeren verboden is. Een geparkeerde auto in die zone staat fout (rood kruis), een geparkeerde auto verder weg staat goed (groen vinkje).',
  'openbaar-tramhalte', (s) => {
    s.titel('Bij een halte: niet parkeren');
    s.rect(0, 48, 800, 70, C.sidewalk);
    s.rect(0, 118, 800, 262, C.road);
    s.line(0, 250, 800, 250, '#fff', 3, 'stroke-dasharray="16 14"');
    s.rect(0, 380, 800, 70, C.sidewalk);
    // rode zone langs de onderste stoeprand (rijrichting naar rechts)
    s.add(`<rect x="220" y="318" width="360" height="62" fill="${hatch(s)}" stroke="${RED}" stroke-width="2" stroke-dasharray="6 4"/>`);
    haltebord(s, 400, 412);
    s.bus(400, 350, 90, null);
    s.car(520, 350, 90, 'rood', null);
    mark(s, 520, 305, false, 15);
    s.car(690, 350, 90, 'blauw', null);
    mark(s, 690, 305, true, 15);
    s.car(160, 350, 90, 'groen', null);
    mark(s, 160, 305, true, 15);
    // rijdende auto in de andere richting
    s.car(260, 185, 270, 'geel', null);
    // maataanduiding
    s.add(`<g stroke="${INK}" stroke-width="3"><line x1="220" y1="485" x2="580" y2="485"/><line x1="220" y1="475" x2="220" y2="495"/><line x1="400" y1="475" x2="400" y2="495"/><line x1="580" y1="475" x2="580" y2="495"/></g>`);
    pill(s, 310, 520, 'minder dan\n15 meter', { size: 16 });
    pill(s, 490, 520, 'minder dan\n15 meter', { size: 16 });
    pill(s, 400, 575, 'Parkeren verboden in de rode zone', { size: 17, bg: RED, fg: '#fff' });
  });

// =====================================================================
// 4. Wie mag op de busstrook (huidige wegcode)
mk('schema-openbaar-busstrook-wie', 'Wie mag op de busstrook?',
  'Links een weg met een gewone rijstrook en rechts een busstrook, afgebakend met een brede onderbroken witte streep, rechts rijdend verkeer. Een lijnbus rijdt op de busstrook, een personenauto op de gewone rijstrook. Rechts een overzicht volgens de huidige wegcode: de lijnbus van het openbaar vervoer mag altijd; taxi en schoolvervoer mogen nu ook zonder aanduiding, tot 31 mei 2027; fiets, bromfiets en motorfiets enkel als het bord of onderbord het toont; een gewone auto mag er enkel kort op in enkele gevallen.',
  'openbaar-busstrook', (s) => {
    s.titel('Wie mag op de busstrook?');
    s.rect(30, 48, 270, 552, C.road);
    s.rect(170, 48, 130, 552, '#5f6570');
    s.add(`<line x1="170" y1="48" x2="170" y2="600" stroke="#fff" stroke-width="10" stroke-dasharray="30 20"/>`);
    s.add(`<line x1="34" y1="48" x2="34" y2="600" stroke="#fff" stroke-width="4"/><line x1="296" y1="48" x2="296" y2="600" stroke="#fff" stroke-width="4"/>`);
    s.text(235, 470, 'BUS', { size: 38, fill: '#fff', weight: 800, extra: 'transform="rotate(-90 235 470)" opacity="0.9"' });
    s.bus(235, 200, 0, null);
    s.car(100, 400, 0, 'blauw', null);
    s.arrow(100, 345, 100, 300, '#fff', 5);
    s.arrow(235, 130, 235, 90, '#fff', 5);
    const rows = [
      ['Lijnbus', 'bus van het openbaar vervoer', 'Altijd', GRN],
      ['Taxi en schoolvervoer', 'nu ook zonder vermelding\nop het bord, tot 31 mei 2027', 'Ook zonder\nvermelding', BLU],
      ['Fiets, bromfiets, motorfiets', 'symbool op bord of onderbord', 'Alleen als het\nbord het toont', ORA],
      ['Gewone auto', 'afslaan, dwarsen, een hindernis\nomzeilen of een eigendom bereiken', 'Alleen kort', RED]];
    rows.forEach(([naam, sub, status, kleur], i) => {
      const y0 = 70 + i * 130, cy = y0 + 55;
      card(s, 330, y0, 450, 110);
      s.add(`<rect x="330" y="${y0}" width="9" height="110" rx="3" fill="${kleur}"/>`);
      s.text(355, cy - 18, naam, { size: 20, fill: INK, weight: 800, anchor: 'start' });
      s.text(355, cy + 8, sub, { size: 14, fill: MUTED, weight: 600, anchor: 'start' });
      pill(s, 705, cy, status, { size: 15, bg: kleur, fg: '#fff' });
    });
  });

// =====================================================================
// 5. Bijzondere overrijdbare bedding
mk('schema-openbaar-bedding', 'Bijzondere overrijdbare bedding: dwarsen op een kruispunt mag, er in de lengte op rijden niet',
  'Bovenaanzicht van een brede weg met in het midden een bijzondere overrijdbare bedding voor tram en bus, afgebakend met brede doorlopende witte strepen, rechts rijdend verkeer. Op de bedding rijdt een tram. Een blauwe auto rijdt naar boven op de rechterrijbaan, slaat op het kruispunt links af, dwarst de bedding en rijdt de zijstraat in op de rechterhelft van die zijstraat (groen vinkje). Een rode auto rijdt in de lengte op de bedding zelf (rood kruis).',
  'openbaar-bob', (s) => {
    s.titel('Bijzondere overrijdbare bedding');
    const yT = 250, yB = 350; // dwarsweg
    // dwarsweg
    s.rect(0, yT, 450, yB - yT, C.road);
    s.line(0, 300, 110, 300, '#fff', 3, 'stroke-dasharray="16 14"');
    // linkerrijbaan (naar beneden), bedding, rechterrijbaan (naar boven)
    s.rect(110, 48, 120, 552, C.road);
    s.rect(230, 48, 100, 552, '#6b6f76');
    s.rect(330, 48, 120, 552, C.road);
    // doorlopende brede strepen langs de bedding (onderbroken op het kruispunt)
    for (const x of [232, 328]) {
      s.add(`<line x1="${x}" y1="48" x2="${x}" y2="${yT}" stroke="#fff" stroke-width="7"/>`);
      s.add(`<line x1="${x}" y1="${yB}" x2="${x}" y2="600" stroke="#fff" stroke-width="7"/>`);
    }
    s.track(280, 600, 280, 48);
    s.tram(280, 140, 180, null);
    // blauwe auto: rijdt naar boven op de rechterrijbaan en slaat links af over de bedding
    s.car(400, 520, 0, 'blauw', null, { blink: 'L' });
    parrow(s, 'M400,470 L400,380 C400,300 360,275 300,275 L130,275', '#ffffff', 6, '12 8');
    mark(s, 180, 365, true, 16);
    // rode auto op de bedding
    s.car(280, 470, 0, 'rood', null);
    mark(s, 280, 420, false, 16);
    s.sign('F18', 500, 470, 70);
    pill(s, 680, 140, 'Brede doorlopende\nstreep: bedding\nvoor tram en bus', { size: 16 });
    pill(s, 680, 300, 'Dwarsen op een\nkruispunt: mag', { size: 17, bg: GRN, fg: '#fff' });
    pill(s, 680, 430, 'In de lengte op de\nbedding rijden: mag niet', { size: 17, bg: RED, fg: '#fff' });
  });

// =====================================================================
// 6. Pech op een overweg
mk('schema-openbaar-overweg-pech', 'Pech op een overweg: eerst weg van de sporen, dan 1711 bellen',
  'Bovenaanzicht van een overweg, rechts rijdend verkeer. Een auto staat met pech stil op de sporen, met de alarmlichten aan. De slagbomen staan telkens rechts van de weg voor wie de overweg nadert. Drie stappen: 1 uitstappen, 2 weg van de sporen tot achter de slagbomen, 3 het gratis noodnummer 1711 bellen en de gegevens van de overweg doorgeven.',
  'openbaar-overweg-pech', (s) => {
    s.titel('Pech op een overweg: eerst uit, dan bellen');
    s.rect(340, 48, 130, 552, C.road);
    s.line(405, 48, 405, 600, '#fff', 3, 'stroke-dasharray="16 14"');
    s.track(0, 300, 800, 300);
    // slagbomen: rechts voor elke naderingsrichting
    slagboom(s, 482, 372, -1, 74); // wie naar boven rijdt (onderaan, rechts)
    slagboom(s, 328, 228, 1, 74);  // wie naar beneden rijdt (bovenaan, links)
    s.sign('A45', 494, 470, 40);
    // auto met pech op de sporen, rechterrijstrook
    s.car(437, 300, 0, 'rood', null, { blink: 'W' });
    // veilige zone achter de slagbomen
    s.add(`<rect x="530" y="420" width="250" height="150" rx="18" fill="rgba(31,157,85,.18)" stroke="${GRN}" stroke-width="3" stroke-dasharray="10 8"/>`);
    s.text(678, 448, 'veilig, achter de slagbomen', { size: 15, fill: '#14693a', weight: 700 });
    sc(s, 610, 500, 1.9, () => s.ped(0, 0, null, { color: '#2d4a8a', rot: 0 }));
    sc(s, 680, 520, 1.9, () => s.ped(0, 0, null, { color: '#8e5bd1', rot: 0 }));
    parrow(s, 'M470,322 C505,335 515,370 530,410 L588,488', BLU, 6, '2 12');
    nbadge(s, 470, 248, 1, 17); pill(s, 600, 248, 'Stap uit', { size: 17 });
    nbadge(s, 560, 380, 2, 17);
    // telefoon
    card(s, 20, 430, 290, 140, { stroke: BLU });
    phone(s, 70, 500, 1.2);
    nbadge(s, 120, 452, 3, 16, BLU);
    s.text(200, 490, 'Bel 1711', { size: 28, fill: BLU, weight: 800 });
    s.text(200, 518, 'gratis noodnummer', { size: 15, fill: MUTED, weight: 600 });
    s.text(200, 545, 'geef de gegevens van\nde overweg door', { size: 14, fill: MUTED, weight: 600 });
  });

// =====================================================================
// 7. Tijdlijn nieuwe wegcode
mk('schema-openbaar-2027', 'Busstrook en nieuwe wegcode: wat verandert er?',
  'Een tijdlijn met drie momenten. Nu: de huidige wegcode geldt; taxi en schoolvervoer mogen de busstrook ook zonder vermelding op het bord gebruiken. 31 mei 2027: laatste dag van die overgangsregel; daarna enkel met vermelding op het bord. 1 januari 2028: geplande datum waarop de nieuwe Code van de openbare weg de huidige wegcode vervangt.',
  null, (s) => {
    s.titel('Wat verandert er met de nieuwe wegcode?');
    s.add(`<line x1="80" y1="200" x2="740" y2="200" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`);
    s.add(`<polygon points="740,188 764,200 740,212" fill="${INK}"/>`);
    const pts = [
      [140, 'Nu', 'De huidige wegcode\ngeldt. Die leer je\nin deze cursus.', GRN],
      [400, '31 mei 2027', 'Laatste dag dat taxi\nen schoolvervoer de\nbusstrook mogen\ngebruiken zonder\nvermelding op het bord.\nDaarna alleen met\nvermelding.', ORA],
      [660, '1 januari 2028', 'Gepland: de nieuwe\nCode van de openbare\nweg vervangt de\nhuidige wegcode.', BLU]];
    pts.forEach(([x, kop, tekst, kleur]) => {
      s.circle(x, 200, 18, kleur, 'stroke="#fff" stroke-width="4"');
      s.label(x, 140, kop, { size: 22, bg: kleur, fg: '#fff' });
      card(s, x - 120, 245, 240, 200, { stroke: kleur, sw: 3 });
      s.text(x, 290, tekst, { size: 17, fill: INK, weight: 600 });
    });
    s.sign('F17', 400, 515, 80, { pole: false });
  }, { bg: PAPER });

// ---------- registratie ----------
const idx = LIST.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-les2-openbaar.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + " schema's (les 2, openbaar vervoer) geschreven");
