'use strict';
// Uitlegschema's over bermen (les 3, parkeren): gelijkgrondse en verhoogde berm, en waar je mag stilstaan/parkeren.
// Genereert site/img/schemas/schema-berm-*.svg en data/schemas-extra-les3-berm.json.
// Gebruik: node scripts/schemas/les3-berm.js
// Bron: wegcode KB 1 december 1975 — gelijkgrondse en verhoogde berm (definities), plaats van stilstaande en
// geparkeerde voertuigen, en het verbod op verhoogde bermen in de bebouwde kom (zie data/bronnen/plaats.json, PLAA-001).
const fs = require('fs');
const path = require('path');
const { Svg, C, ROOT } = require('./lib');

const INK = C.ink, RED = '#d63a3a', GRN = '#1f9d55';
const REG = [];
const ASF = '#4a4f57', AARDE = '#8a6a45', GRAS = '#6fae55', GRAS2 = '#5c9a45';

// zijaanzicht van een auto, wielen op hoogte y
function autoZij(s, x, y, kleur = '#2f6fd6', w = 150) {
  const k = w / 150;
  s.add(`<g transform="translate(${x} ${y}) scale(${k})">
<path d="M-75,-14 L-72,-34 Q-66,-40 -52,-41 L-32,-42 L-14,-62 Q-8,-67 4,-67 L36,-67 Q46,-67 53,-58 L66,-42 Q78,-40 77,-30 L77,-14 Z" fill="${kleur}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
<path d="M-24,-43 L-9,-60 L14,-60 L14,-43 Z M20,-43 L20,-60 L36,-60 Q43,-60 47,-55 L56,-43 Z" fill="#cfe6f7" stroke="${INK}" stroke-width="2"/>
<circle cx="-44" cy="-12" r="14" fill="#222" stroke="${INK}" stroke-width="2"/><circle cx="-44" cy="-12" r="6" fill="#bbb"/>
<circle cx="47" cy="-12" r="14" fill="#222" stroke="${INK}" stroke-width="2"/><circle cx="47" cy="-12" r="6" fill="#bbb"/>
</g>`);
}
function grasRand(s, x1, x2, y) {
  let d = '';
  for (let x = x1 + 4; x < x2 - 4; x += 9) d += `M${x},${y} l-3,-8 M${x + 2},${y} l2,-10 M${x + 5},${y} l4,-7 `;
  s.add(`<path d="${d}" stroke="${GRAS2}" stroke-width="2" fill="none" stroke-linecap="round"/>`);
}
function boom(s, x, y, r = 26) {
  s.rect(x - 5, y - 10, 10, 34, '#7a5a3a');
  s.circle(x, y - 24, r, '#3f8f4a', 'stroke="#2f6e38" stroke-width="2"');
}
function done(s, extra = {}) {
  const e = s.finish({ theorieblok: 'parkeren-plaats-en-manier', bronnen: ['PLAA-001'], ...extra });
  REG.push(e);
}

// ---------- 1. Welke berm? (dwarsdoorsnede) ----------
(function () {
  const s = new Svg('schema-berm-soorten', 'Gelijkgrondse en verhoogde berm',
    'Twee dwarsdoorsneden van een weg, gezien in de rijrichting. Boven: links de rijbaan in asfalt, rechts daarvan een grasberm op precies dezelfde hoogte, met een geparkeerde auto erop; daarachter een gracht met water en daarachter een weide. Dat is een gelijkgrondse berm: het oppervlak (gras, aarde of grind) maakt niet uit, de hoogte wel. De berm loopt tot aan de gracht; de weide erachter hoort niet meer bij de weg. Onder: de rijbaan met rechts, achter een boordsteen, een grasberm die duidelijk hoger ligt dan de rijbaan (een verhoogde berm), tot aan een haag op de grens van een eigendom.',
    { bg: '#eaf3fb' });
  s.titel('Gelijkgronds of verhoogd? De hoogte telt, niet het gras');
  // --- boven: gelijkgronds
  const y1 = 260;
  s.label(400, 92, 'Gelijkgrondse berm: even hoog als de rijbaan', { size: 19, bg: '#fff', stroke: INK });
  s.rect(0, y1, 800, 50, AARDE);
  s.rect(20, y1 - 14, 360, 14, ASF); s.line(200, y1 - 7, 200, y1 - 7, '#fff');
  s.add(`<line x1="40" y1="${y1 - 15}" x2="360" y2="${y1 - 15}" stroke="#fff" stroke-width="2" stroke-dasharray="16 12"/>`);
  s.rect(380, y1 - 14, 230, 14, GRAS); grasRand(s, 380, 610, y1 - 14);
  // gracht
  s.add(`<path d="M610,${y1 - 14} L640,${y1 + 30} L680,${y1 + 30} L710,${y1 - 14} Z" fill="#a8d0ee" stroke="${AARDE}" stroke-width="4"/>`);
  s.rect(710, y1 - 14, 90, 14, GRAS); grasRand(s, 710, 800, y1 - 14);
  autoZij(s, 495, y1 - 14, '#2f6fd6', 150);
  boom(s, 760, y1 - 40, 22);
  s.text(200, y1 + 34, 'rijbaan', { size: 20, fill: '#fff' });
  s.text(495, y1 + 34, 'berm (gras)', { size: 20, fill: '#fff' });
  s.text(660, y1 + 64, 'gracht', { size: 21 });
  s.text(755, y1 + 36, 'weide', { size: 21, fill: '#fff' });
  s.label(400, 140, 'Gras, aarde of grind: het blijft een berm.\nDe berm stopt aan de gracht.', { size: 20, bg: '#fff' });
  // --- onder: verhoogd
  const y2 = 520;
  s.label(400, 352, 'Verhoogde berm: hoger dan de rijbaan', { size: 19, bg: '#fff', stroke: INK });
  s.rect(0, y2, 800, 70, AARDE);
  s.rect(20, y2 - 14, 360, 14, ASF);
  s.add(`<line x1="40" y1="${y2 - 15}" x2="360" y2="${y2 - 15}" stroke="#fff" stroke-width="2" stroke-dasharray="16 12"/>`);
  s.rect(380, y2 - 46, 420, 46, AARDE);
  s.rect(380, y2 - 46, 12, 46, '#b9b9b4', `stroke="${INK}" stroke-width="1.5"`); // boordsteen
  s.rect(392, y2 - 52, 268, 10, GRAS);
  grasRand(s, 392, 660, y2 - 52);
  // haag op de eigendomsgrens
  s.add(`<rect x="664" y="${y2 - 96}" width="40" height="50" rx="14" fill="#3f8f4a" stroke="#2f6e38" stroke-width="2"/>`);
  s.rect(704, y2 - 46, 96, 46, GRAS2);
  s.text(200, y2 + 36, 'rijbaan', { size: 20, fill: '#fff' });
  s.text(530, y2 + 36, 'verhoogde berm (gras)', { size: 19, fill: '#fff' });
  s.text(690, y2 - 106, 'haag: grens', { size: 20 });
  s.add(`<g stroke="${INK}" stroke-width="3"><line x1="372" y1="${y2 - 14}" x2="372" y2="${y2 - 46}"/><line x1="364" y1="${y2 - 14}" x2="380" y2="${y2 - 14}"/><line x1="364" y1="${y2 - 46}" x2="380" y2="${y2 - 46}"/></g>`);
  s.label(240, y2 - 64, 'hoger dan de rijbaan', { size: 20, bg: '#fff' });
  done(s);
})();

// ---------- 2. Mag je er staan? ----------
(function () {
  const s = new Svg('schema-berm-mag-het', 'Stilstaan en parkeren op de berm: in en buiten de bebouwde kom',
    'Een tabel met twee kolommen en twee rijen. Kolom links: in de bebouwde kom (bord met de naam van de gemeente). Kolom rechts: buiten de bebouwde kom (zelfde bord, doorstreept). Rij boven: een berm even hoog als de rijbaan. Rij onder: een berm die hoger ligt dan de rijbaan. Gelijkgrondse berm in de bebouwde kom: ja, je zet je voertuig daar buiten de rijbaan. Gelijkgrondse berm buiten de bebouwde kom: ja. Verhoogde berm in de bebouwde kom: nee, tenzij een bord of markering het toelaat. Verhoogde berm buiten de bebouwde kom: ja, daar mag je op elke berm staan. Onderaan: moeten voetgangers de berm gebruiken, laat dan minstens 1,50 meter vrij.',
    { bg: '#ffffff' });
  s.titel('Mag je op de berm stilstaan of parkeren?');
  const X = [305, 620], Y = [250, 415], CW = 300, CH = 150;
  // kolomkoppen
  s.sign('F1', X[0], 92, 54, { pole: false }); s.text(X[0], 148, 'In de bebouwde kom', { size: 21 });
  s.sign('F3', X[1], 92, 54, { pole: false }); s.text(X[1], 148, 'Buiten de bebouwde kom', { size: 21 });
  // rijkoppen: mini-dwarsdoorsnede
  function mini(x, y, verhoogd) {
    s.rect(x - 60, y + 12, 60, 10, ASF);
    if (verhoogd) { s.add(`<path d="M${x},${y + 22} L${x},${y + 12} L${x + 8},${y - 2} L${x + 50},${y - 2} L${x + 50},${y + 22} Z" fill="${GRAS}" stroke="${GRAS2}" stroke-width="2"/>`); }
    else s.rect(x, y + 12, 50, 10, GRAS, `stroke="${GRAS2}" stroke-width="2"`);
    s.rect(x - 60, y + 22, 110, 8, AARDE);
  }
  mini(85, Y[0] - 20, false); s.text(80, Y[0] + 30, 'even hoog', { size: 16 }); s.text(80, Y[0] + 50, 'als de rijbaan', { size: 16 });
  mini(85, Y[1] - 20, true); s.text(80, Y[1] + 30, 'hoger dan', { size: 16 }); s.text(80, Y[1] + 50, 'de rijbaan', { size: 16 });
  function cel(cx, cy, ok, txt) {
    s.add(`<rect x="${cx - CW / 2 + 6}" y="${cy - CH / 2 + 6}" width="${CW - 12}" height="${CH - 12}" rx="14" fill="${ok ? '#e5f5ea' : '#fbe7e7'}" stroke="${ok ? GRN : RED}" stroke-width="3"/>`);
    if (ok) s.add(`<path d="M${cx - 122},${cy - 6} l14,16 l28,-34" fill="none" stroke="${GRN}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`);
    else s.add(`<g stroke="${RED}" stroke-width="9" stroke-linecap="round"><line x1="${cx - 127}" y1="${cy - 22}" x2="${cx - 93}" y2="${cy + 12}"/><line x1="${cx - 93}" y1="${cy - 22}" x2="${cx - 127}" y2="${cy + 12}"/></g>`);
    s.text(cx + 34, cy - 12, txt, { size: 18 });
  }
  cel(X[0], Y[0], true, 'Ja: zet je auto\nop de berm,\nbuiten de rijbaan');
  cel(X[1], Y[0], true, 'Ja: zet je auto\nop de berm,\nbuiten de rijbaan');
  cel(X[0], Y[1], false, 'Nee, tenzij\neen bord of\nmarkering\nhet toelaat');
  cel(X[1], Y[1], true, 'Ja: buiten de\nbebouwde kom mag\nelke berm');
  s.label(440, 538, 'Moeten voetgangers over de berm? Laat minstens 1,50 m vrij.', { size: 18, bg: '#fff6d6', stroke: INK });
  s.label(440, 580, 'Berm te smal? Deels op de berm. Geen berm? Op de rijbaan.', { size: 18, bg: '#fff6d6', stroke: INK });
  done(s);
})();

const idx = REG.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-les3-berm.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + ' bermschema\'s geschreven');
