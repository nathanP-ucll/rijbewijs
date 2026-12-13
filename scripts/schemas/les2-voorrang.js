'use strict';
// Extra schema's voor het hoofdstuk 'Voorrang en kruispunten' (les 2).
// Genereert site/img/schemas/schema-voorrang-*.svg en data/schemas-extra-les2-voorrang.json.
// Gebruik: node scripts/schemas/les2-voorrang.js
// Regels: rechts rijdend verkeer (rotonde tegen de klok in), geen bordcodes in zichtbare tekst,
// elke SVG heeft <title> + <desc>.
const fs = require('fs');
const path = require('path');
const lib = require('./lib');
const { Svg, C, f, ROOT } = lib;

const INK = C.ink;
const REG = [];
function done(s, meta) {
  const e = s.finish({ theorieblok: meta.blok, bronnen: meta.bron, type: meta.type || 'uitleg' });
  REG.push(e);
  return e;
}
// boog (SVG path) op straal r tussen hoeken a1 en a2 (graden, 0 = oost, positief = met de klok mee op het scherm)
function arc(cx, cy, r, a1, a2) {
  const p = (a) => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)];
  const [x1, y1] = p(a1), [x2, y2] = p(a2);
  const large = Math.abs(a2 - a1) > 180 ? 1 : 0;
  return `M${f(x1)},${f(y1)} A${r},${r} 0 ${large} 1 ${f(x2)},${f(y2)}`;
}

// ---------- 1. De rotonde verlaten: doorlopend fietspad en zebrapad ----------
(function () {
  const s = new Svg('schema-voorrang-rotonde-verlaten', 'De rotonde verlaten: fietsers en voetgangers gaan voor',
    'Bovenaanzicht van een rotonde waar het verkeer tegen de klok in rondrijdt, met het rotondebord op het middeneiland en het bord voorrang verlenen aan elke toegang. Rond de rijbaan van de rotonde loopt een rood fietspad dat ook over de afritten doorloopt, aangeduid met twee onderbroken witte lijnen. Een blauwe auto wil de rotonde naar rechts verlaten, heeft de rechter richtingaanwijzer aan en wacht voor het fietspad. Een fietser rijdt op het doorlopende fietspad over de afrit. Verderop steekt een voetganger de afrit over op een zebrapad. De auto laat eerst de fietser en de voetganger voorgaan.', {});
  s.titel('De rotonde verlaten', 'het fietspad loopt door over de afrit');
  const cx = 320, cy = 350, hw = 48;
  const ringR = 120, ringW = 70, fpR = 182, fpW = 28;
  // armen
  s.rect(cx - hw, 66, hw * 2, 600 - 66, C.road);
  s.rect(0, cy - hw, 800, hw * 2, C.road);
  // ring van de rotonde
  s.circle(cx, cy, ringR + 4, 'none', `stroke="${C.road}" stroke-width="${ringW + 12}"`);
  s.circle(cx, cy, ringR, 'none', 'stroke="#fff" stroke-width="2.5" stroke-dasharray="12 10"');
  s.circle(cx, cy, ringR - ringW / 2, C.grass2, 'stroke="#d9d9d3" stroke-width="5"');
  // doorlopend fietspad rond de rijbaan (ook over de armen)
  s.circle(cx, cy, fpR, 'none', `stroke="${C.bike}" stroke-width="${fpW}"`);
  const rIn = fpR - fpW / 2, rOut = fpR + fpW / 2;
  // randen: doorlopend in de groene vakken, onderbroken over de armen
  const halfIn = Math.asin(hw / rIn) * 180 / Math.PI, halfOut = Math.asin(hw / rOut) * 180 / Math.PI;
  [0, 90, 180, 270].forEach((a) => {
    s.add(`<path d="${arc(cx, cy, rIn, a + halfIn, a + 90 - halfIn)}" fill="none" stroke="#fff" stroke-width="2.5"/>`);
    s.add(`<path d="${arc(cx, cy, rOut, a + halfOut, a + 90 - halfOut)}" fill="none" stroke="#fff" stroke-width="2.5"/>`);
    // over de arm: twee onderbroken witte lijnen
    s.add(`<path d="${arc(cx, cy, rIn, a - halfIn, a + halfIn)}" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="9 7"/>`);
    s.add(`<path d="${arc(cx, cy, rOut, a - halfOut, a + halfOut)}" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="9 7"/>`);
  });
  // middenlijnen op de armen (buiten het fietspad)
  const d = 'stroke-dasharray="14 12"';
  s.line(cx, 66, cx, cy - rOut - 8, '#fff', 3, d); s.line(cx, cy + rOut + 8, cx, 600, '#fff', 3, d);
  s.line(0, cy, cx - rOut - 8, cy, '#fff', 3, d); s.line(cx + rOut + 8, cy, cx + 245, cy, '#fff', 3, d); s.line(cx + 310, cy, 800, cy, '#fff', 3, d);
  // zebrapad over de oostelijke arm (afrit), voetganger steekt over naar boven
  const zx = cx + 250;
  s.zebra(zx, cy - hw + 4, 50, hw * 2 - 8, 'v');
  s.add(`<g transform="translate(${zx + 25} ${cy + 30}) scale(1.7)">`); s.ped(0, 0, null, { rot: 0 }); s.add('</g>');
  s.arrow(zx + 25, cy + 12, zx + 25, cy - 28, INK, 4);
  // borden: rotondebord op het middeneiland, voorrang verlenen rechts van elke toegang
  s.sign('D5', cx, cy, 70, { pole: false });
  s.sign('B1', cx + 232, cy - 92, 48);  // toegang vanuit het oosten (rechts = noordkant)
  s.sign('B1', cx + 92, cy + 226, 48);  // toegang vanuit het zuiden (rechts = oostkant)
  s.sign('B1', cx - 232, cy + 84, 48);  // toegang vanuit het westen (rechts = zuidkant)
  s.sign('B1', cx - 92, cy - 232, 48);  // toegang vanuit het noorden (rechts = westkant)
  // fietser op het fietspad, rijdt tegen de klok in (op het scherm: aan de oostkant naar boven)
  const bg = 30, ba = bg * Math.PI / 180;
  const bx = cx + fpR * Math.cos(ba), by = cy + fpR * Math.sin(ba);
  {
    const m = s.marker('#fff');
    const p = (g) => [cx + fpR * Math.cos(g * Math.PI / 180), cy + fpR * Math.sin(g * Math.PI / 180)];
    const [x1, y1] = p(bg - 9), [x2, y2] = p(-18);
    s.add(`<path d="M${f(x1)},${f(y1)} A${fpR},${fpR} 0 0 0 ${f(x2)},${f(y2)}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" marker-end="url(#${m})"/>`);
  }
  s.add(`<g transform="translate(${f(bx)} ${f(by)}) scale(1.7)">`); s.bike(0, 0, bg, null); s.add('</g>');
  // auto op de rotonde die naar rechts (oost) wil verlaten, wacht voor het fietspad
  s.car(cx + 132, cy + 24, 90, 'blauw', null, { blink: 'R', brake: true });
  s.route(`M${cx + 168},${cy + 24} L${cx + 238},${cy + 24}`, lib.CAR.blauw, { dash: '5 10' });
  // labels
  s.label(650, 140, 'fietspad loopt door:\nde fietser gaat voor', { size: 18, bg: '#fff' });
  s.line(600, 168, bx + 10, by - 22, INK, 2.5);
  s.label(690, 262, 'voetganger\ngaat voor', { size: 18, bg: '#fff' });
  s.label(640, 520, 'auto wacht en\nrijdt pas daarna weg', { size: 19, bg: '#d63a3a', fg: '#fff' });
  s.line(590, 498, cx + 140, cy + 52, INK, 2.5);
  done(s, { blok: 'voorrang-rotonde-fietsers', bron: ['VOOR-001', 'VOOR-003', 'VOOR-004'] });
})();

// ---------- 2. Wat verandert er met de nieuwe wegcode? ----------
// Bron: wegcode.be nieuws 9/12/2026 (uitstel naar 1 januari 2028) en de KB-pagina op wegcode.be.
(function () {
  const W = 800, H = 420;
  const s = new Svg('schema-voorrang-nieuwe-code', 'Van de huidige wegcode naar de nieuwe code',
    'Een tijdlijn met twee vakken. Links: tot en met 31 december 2027 geldt de huidige wegcode; dat zijn de regels uit dit boek en die gelden nu. Rechts: de nieuwe Code van de openbare weg is gepland vanaf 1 januari 2028. Daaronder twee punten bij de nieuwe code: de voorrangsregels staan samen in één deel, en op een rotonde mag je niet stilstaan en niet parkeren.', { w: W, h: H, bg: '#f4f6fa' });
  const box = (x, y, w, h, fill, stroke) => s.add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`);
  // tijdlijn
  s.line(60, 120, 740, 120, INK, 4);
  s.circle(200, 120, 12, C.green, `stroke="${INK}" stroke-width="3"`);
  s.circle(600, 120, 12, C.orange, `stroke="${INK}" stroke-width="3"`);
  s.text(200, 70, 'tot en met 31 december 2027', { size: 22, weight: 700 });
  s.text(600, 70, 'gepland: 1 januari 2028', { size: 22, weight: 700 });
  box(40, 160, 320, 220, '#e3f4ea', C.green);
  s.text(200, 210, 'Huidige wegcode', { size: 28, weight: 800 });
  s.text(200, 260, 'Dit zijn de regels\nuit dit boek.', { size: 21, weight: 600 });
  s.text(200, 340, 'Dit geldt nu.', { size: 19, weight: 700, fill: '#1b6b3d' });
  box(440, 160, 320, 220, '#fff1e0', C.orange);
  s.text(600, 210, 'Nieuwe code', { size: 28, weight: 800 });
  s.text(600, 258, 'Voorrangsregels\nsamen in één deel.', { size: 20, weight: 600 });
  s.text(600, 328, 'Op een rotonde niet\nstilstaan en niet parkeren.', { size: 20, weight: 600 });
  done(s, { blok: 'voorrang-rangorde', bron: ['VOOR-002', 'VOOR-005'] });
})();

// ---------- registratie ----------
const idx = REG.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-les2-voorrang.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + " extra schema's (les 2 voorrang) geschreven");
