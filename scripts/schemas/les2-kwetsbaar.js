'use strict';
// Illustraties voor het hoofdstuk "Voetgangers en fietsers" (les 2, thema kwetsbaar).
// Gebruik: node scripts/schemas/les2-kwetsbaar.js
// Schrijft site/img/schemas/schema-kwetsbaar-*.svg en data/schemas-extra-les2-kwetsbaar.json.
// Regels: rechts rijdend verkeer, geen bordcodes in zichtbare tekst, elke SVG heeft <title> + <desc>.
// Bron van de regels: KB 1 december 1975 (wegcode), zie data/bronnen/kwetsbaar.json (KWET-001).
const fs = require('fs');
const path = require('path');
const { Svg, C, f, ROOT } = require('./lib');

const BG = '#eef1f6';
const INK = C.ink;
const GROEN = '#1f9d55';
const ROOD = '#d63a3a';
const REG = [];
const KWET = ['KWET-001'];

function done(s, blok, bronnen = KWET) {
  const e = s.finish({ theorieblok: blok, bronnen, type: 'uitleg' });
  REG.push(e);
  return e;
}
function box(s, x, y, w, h, fill, o = {}) {
  return s.add(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${o.rx == null ? 14 : o.rx}" fill="${fill}" stroke="${o.stroke || INK}" stroke-width="${o.sw || 2.5}"/>`);
}
function tick(s, x, y, r = 22) {
  s.circle(x, y, r, GROEN, 'stroke="#fff" stroke-width="3"');
  s.add(`<path d="M${f(x - r * 0.45)},${f(y)} L${f(x - r * 0.1)},${f(y + r * 0.38)} L${f(x + r * 0.5)},${f(y - r * 0.4)}" fill="none" stroke="#fff" stroke-width="${f(r * 0.22)}" stroke-linecap="round" stroke-linejoin="round"/>`);
}
function cross(s, x, y, r = 22) {
  s.circle(x, y, r, ROOD, 'stroke="#fff" stroke-width="3"');
  const d = r * 0.42;
  s.add(`<path d="M${f(x - d)},${f(y - d)} L${f(x + d)},${f(y + d)} M${f(x + d)},${f(y - d)} L${f(x - d)},${f(y + d)}" stroke="#fff" stroke-width="${f(r * 0.22)}" stroke-linecap="round"/>`);
}

// ---------- zijaanzicht-iconen (lijntekeningen), (x,y) = voetpunt midden, k = schaal ----------
const STROKE = (w) => `fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
function stapper(s, x, y, k = 1, o = {}) { // mens die stapt (naar rechts), hand vooraan op hoogte ~ -52k
  const u = (v) => f(v * k);
  const hand = o.hand || [18, -52];
  s.add(`<g transform="translate(${f(x)} ${f(y)})"><circle cx="${u(0)}" cy="${u(-92)}" r="${u(9)}" fill="${INK}"/>` +
    `<path d="M${u(0)},${u(-80)} L${u(-2)},${u(-42)} M${u(-2)},${u(-42)} L${u(-14)},${u(0)} M${u(-2)},${u(-42)} L${u(12)},${u(-20)} L${u(10)},${u(0)} M${u(0)},${u(-74)} L${u(hand[0])},${u(hand[1])} M${u(0)},${u(-74)} L${u(-14)},${u(-54)}" ${STROKE(u(7))}/></g>`);
}
function fietsZij(s, x, y, k = 1) { // fiets zonder berijder, (x,y) = onderkant midden
  const u = (v) => f(v * k);
  s.add(`<g transform="translate(${f(x)} ${f(y)})" ${STROKE(u(4.5))}><circle cx="${u(-24)}" cy="${u(-16)}" r="${u(16)}"/><circle cx="${u(24)}" cy="${u(-16)}" r="${u(16)}"/>` +
    `<path d="M${u(-24)},${u(-16)} L${u(-8)},${u(-42)} L${u(16)},${u(-42)} L${u(24)},${u(-16)} M${u(-8)},${u(-42)} L${u(0)},${u(-16)} L${u(-24)},${u(-16)} M${u(0)},${u(-16)} L${u(16)},${u(-42)} M${u(-8)},${u(-42)} L${u(-11)},${u(-50)} M${u(-17)},${u(-50)} L${u(-5)},${u(-50)} M${u(16)},${u(-42)} L${u(14)},${u(-54)} L${u(22)},${u(-56)}"/></g>`);
}
function kinderwagen(s, x, y, k = 1) {
  const u = (v) => f(v * k);
  s.add(`<g transform="translate(${f(x)} ${f(y)})"><path d="M${u(-26)},${u(-50)} A${u(26)},${u(22)} 0 0 0 ${u(26)},${u(-50)} Z" fill="#7aa7e0" stroke="${INK}" stroke-width="${u(4)}"/>` +
    `<path d="M${u(-26)},${u(-50)} A${u(22)},${u(22)} 0 0 1 ${u(0)},${u(-72)} L${u(0)},${u(-50)} Z" fill="#4a7bc4" stroke="${INK}" stroke-width="${u(4)}"/>` +
    `<path d="M${u(26)},${u(-50)} L${u(40)},${u(-74)} M${u(-16)},${u(-32)} L${u(-16)},${u(-12)} M${u(16)},${u(-32)} L${u(16)},${u(-12)}" ${STROKE(u(4))}/>` +
    `<circle cx="${u(-16)}" cy="${u(-9)}" r="${u(9)}" fill="#fff" stroke="${INK}" stroke-width="${u(4)}"/><circle cx="${u(16)}" cy="${u(-9)}" r="${u(9)}" fill="#fff" stroke="${INK}" stroke-width="${u(4)}"/></g>`);
}
function step(s, x, y, k = 1, rijder = true) {
  const u = (v) => f(v * k);
  let g = `<g transform="translate(${f(x)} ${f(y)})"><path d="M${u(-30)},${u(-10)} L${u(22)},${u(-10)} L${u(28)},${u(-72)} M${u(18)},${u(-72)} L${u(38)},${u(-72)}" ${STROKE(u(5))}/>` +
    `<circle cx="${u(-26)}" cy="${u(-6)}" r="${u(7)}" fill="#fff" stroke="${INK}" stroke-width="${u(4)}"/><circle cx="${u(26)}" cy="${u(-6)}" r="${u(7)}" fill="#fff" stroke="${INK}" stroke-width="${u(4)}"/>`;
  if (rijder) g += `<circle cx="${u(-4)}" cy="${u(-104)}" r="${u(9)}" fill="${INK}"/><path d="M${u(-4)},${u(-92)} L${u(-6)},${u(-54)} L${u(-12)},${u(-14)} M${u(-6)},${u(-54)} L${u(2)},${u(-14)} M${u(-4)},${u(-86)} L${u(24)},${u(-72)}" ${STROKE(u(7))}/>`;
  s.add(g + '</g>');
}
function rolstoel(s, x, y, k = 1, motor = false) {
  const u = (v) => f(v * k);
  let g = `<g transform="translate(${f(x)} ${f(y)})"><circle cx="${u(-6)}" cy="${u(-24)}" r="${u(24)}" fill="none" stroke="${INK}" stroke-width="${u(5)}"/>` +
    `<circle cx="${u(26)}" cy="${u(-7)}" r="${u(7)}" fill="#fff" stroke="${INK}" stroke-width="${u(4)}"/>` +
    `<path d="M${u(-22)},${u(-70)} L${u(-18)},${u(-34)} L${u(14)},${u(-34)} L${u(26)},${u(-14)}" ${STROKE(u(5))}/>` +
    `<circle cx="${u(-6)}" cy="${u(-92)}" r="${u(9)}" fill="${INK}"/><path d="M${u(-8)},${u(-80)} L${u(-10)},${u(-44)} L${u(14)},${u(-44)} L${u(18)},${u(-16)} M${u(-8)},${u(-72)} L${u(10)},${u(-56)}" ${STROKE(u(7))}/>`;
  if (motor) g += `<rect x="${u(-34)}" y="${u(-44)}" width="${u(16)}" height="${u(18)}" rx="${u(3)}" fill="${C.orange}" stroke="${INK}" stroke-width="${u(3)}"/><path d="M${u(-24)},${u(-42)} L${u(-30)},${u(-34)} L${u(-26)},${u(-34)} L${u(-28)},${u(-28)} L${u(-22)},${u(-37)} L${u(-26)},${u(-37)} Z" fill="#fff"/>`;
  s.add(g + '</g>');
}
function paard(s, x, y, k = 1) { // paard naar rechts, (x,y) = grond midden
  const u = (v) => f(v * k);
  s.add(`<g transform="translate(${f(x)} ${f(y)})">` +
    `<path d="M${u(-46)},${u(-62)} Q${u(-50)},${u(-84)} ${u(-26)},${u(-86)} L${u(22)},${u(-86)} Q${u(34)},${u(-88)} ${u(38)},${u(-104)} L${u(48)},${u(-128)} Q${u(54)},${u(-136)} ${u(62)},${u(-130)} L${u(74)},${u(-108)} Q${u(78)},${u(-100)} ${u(70)},${u(-98)} L${u(56)},${u(-102)} L${u(46)},${u(-76)} Q${u(40)},${u(-58)} ${u(26)},${u(-56)} L${u(-30)},${u(-56)} Q${u(-44)},${u(-54)} ${u(-46)},${u(-62)} Z" fill="#8a5a3c" stroke="${INK}" stroke-width="${u(3.5)}"/>` +
    `<path d="M${u(-34)},${u(-58)} L${u(-38)},${u(-2)} M${u(-22)},${u(-58)} L${u(-20)},${u(-2)} M${u(14)},${u(-58)} L${u(10)},${u(-2)} M${u(26)},${u(-58)} L${u(30)},${u(-2)}" fill="none" stroke="#8a5a3c" stroke-width="${u(8)}" stroke-linecap="round"/>` +
    `<path d="M${u(-46)},${u(-74)} Q${u(-64)},${u(-62)} ${u(-58)},${u(-30)}" fill="none" stroke="#4a2e1c" stroke-width="${u(7)}" stroke-linecap="round"/>` +
    `<path d="M${u(50)},${u(-126)} L${u(40)},${u(-96)}" fill="none" stroke="#4a2e1c" stroke-width="${u(6)}" stroke-linecap="round"/>` +
    `<circle cx="${u(62)}" cy="${u(-118)}" r="${u(2.5)}" fill="${INK}"/></g>`);
}
// bovenaanzicht: fiets zonder berijder (naar boven gericht)
function fietsBoven(s, x, y, rot = 0) {
  s.add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})"><rect x="-3" y="-22" width="6" height="44" rx="3" fill="#333" stroke="#fff" stroke-width="1.2"/><line x1="-11" y1="-15" x2="11" y2="-15" stroke="#333" stroke-width="3" stroke-linecap="round"/></g>`);
}

// =====================================================================
// 1. Wanneer ben je voetganger? (en de valkuil: paard aan de hand)
// =====================================================================
(function () {
  const s = new Svg('schema-kwetsbaar-wie-is-voetganger', 'Wanneer ben je voetganger?',
    'Zes vakjes. Vijf groene vakjes tonen wie voetganger is of ermee gelijkgesteld wordt: wie te voet gaat, wie een fiets of tweewielige bromfiets aan de hand leidt, wie een kinderwagen, kruiwagen of rolstoel aan de hand leidt, wie met een step zonder motor niet sneller dan stapvoets gaat, en iemand met beperkte mobiliteit in een rolstoel met motor die niet sneller dan stapvoets rijdt. Het zesde vakje is rood: wie een paard aan de hand leidt, is geen voetganger maar bestuurder.', { bg: BG });
  s.titel('Wanneer ben je voetganger?');
  const W = 244, H = 236, X0 = 20, Y0 = 62, G = 14;
  const cel = (i, fill, tekst, teken, ok) => {
    const x = X0 + (i % 3) * (W + G), y = Y0 + Math.floor(i / 3) * (H + G);
    box(s, x, y, W, H, fill);
    teken(x + W / 2, y + 150);
    s.line(x + 16, y + 152, x + W - 16, y + 152, '#9aa3ad', 2);
    s.text(x + W / 2, y + 180, tekst, { size: 17, weight: 700 });
    if (ok) tick(s, x + W - 26, y + 26, 16); else cross(s, x + W - 26, y + 26, 16);
  };
  const OK = '#e3f4e8', NOK = '#fbe1e1';
  cel(0, OK, 'Je gaat te voet', (x, y) => stapper(s, x, y, 1.15), true);
  cel(1, OK, 'Fiets of bromfiets\naan de hand', (x, y) => { stapper(s, x - 38, y, 1.05, { hand: [50, -56] }); fietsZij(s, x + 30, y, 1.15); }, true);
  cel(2, OK, 'Kinderwagen of rolstoel\naan de hand', (x, y) => { stapper(s, x - 40, y, 1.05, { hand: [30, -72] }); kinderwagen(s, x + 26, y, 1.15); }, true);
  cel(3, OK, 'Step zonder motor,\nstapvoets', (x, y) => step(s, x, y, 1.15), true);
  cel(4, OK, 'Rolstoel met motor,\nstapvoets', (x, y) => rolstoel(s, x, y, 1.2, true), true);
  cel(5, NOK, 'Paard aan de hand:\nbestuurder!', (x, y) => { paard(s, x - 30, y, 0.95); stapper(s, x + 76, y, 1.0, { hand: [-34, -66] }); s.line(x + 42, y - 66, x + 34, y - 96, INK, 2.5); }, false);
  s.text(400, 584, 'Wie een paard of ander dier geleidt, is geen voetganger maar bestuurder.', { size: 18, weight: 700 });
  done(s, 'kwetsbaar-algemeen');
})();

// =====================================================================
// 2. Waar loopt een voetganger? (trottoir; zonder trottoir links op de rijbaan)
// =====================================================================
(function () {
  const s = new Svg('schema-kwetsbaar-voetganger-plaats', 'Waar loopt een voetganger?',
    'Twee bovenaanzichten van een weg die van onder naar boven loopt, met rechts rijdend verkeer. Links: er is een trottoir, de voetganger loopt op het trottoir. Rechts: er is geen trottoir en geen berm; de voetganger loopt op de rijbaan zo dicht mogelijk bij de linkerrand, naar het tegemoetkomende verkeer toe. Een auto komt hem tegemoet op de rechterhelft van de rijbaan, gezien vanuit de auto.', { bg: BG });
  s.titel('Waar loopt een voetganger?');
  const paneel = (x0, kop, trottoir) => {
    const y0 = 70, w = 370, h = 448;
    box(s, x0, y0, w, h, '#fff');
    s.text(x0 + w / 2, y0 + 34, kop, { size: 19, weight: 800 });
    const top = y0 + 52, bot = y0 + h - 12;
    s.rect(x0 + 12, top, w - 24, bot - top, C.grass);
    const rx0 = x0 + 95, rx1 = x0 + w - 95; // rijbaan
    if (trottoir) { s.rect(rx0 - 44, top, 44, bot - top, C.sidewalk); s.rect(rx1, top, 44, bot - top, C.sidewalk); }
    s.rect(rx0, top, rx1 - rx0, bot - top, C.road);
    const cx = (rx0 + rx1) / 2;
    s.line(cx, top + 6, cx, bot - 6, '#fff', 3, 'stroke-dasharray="16 14"');
    return { top, bot, rx0, rx1, cx };
  };
  // links: met trottoir
  const a = paneel(20, 'Er is een trottoir', true);
  s.ped(a.rx0 - 22, 300, null, { rot: 0 });
  s.arrow(a.rx0 - 22, 280, a.rx0 - 22, 200, GROEN, 5);
  s.car(a.cx + 38, 420, 0, 'blauw', null);
  tick(s, 205, 480, 22);
  s.label(205, 548, 'Loop op het trottoir.', { size: 18 });
  // rechts: zonder trottoir
  const b = paneel(410, 'Geen trottoir of berm', false);
  const px = b.rx0 + 14;
  s.ped(px, 380, null);
  s.arrow(px, 360, px, 290, GROEN, 5);
  s.car(b.cx - 38, 200, 180, 'rood', null);
  s.arrow(b.cx - 38, 245, b.cx - 38, 290, '#fff', 4);
  tick(s, 595, 480, 22);
  s.label(595, 548, 'Loop links, naar het verkeer toe.', { size: 18 });
  s.text(400, 588, 'Op de rijbaan blijf je zo dicht mogelijk bij de rand.', { size: 17, weight: 700 });
  done(s, 'voetganger-plaats-op-de-weg');
})();

// =====================================================================
// 3. Een voetganger op de rijbaan voorbijrijden: 1 m / 1,5 m
// =====================================================================
(function () {
  const s = new Svg('schema-kwetsbaar-afstand-voetganger', 'Afstand tot een voetganger op de rijbaan',
    'Bovenaanzicht van een weg zonder trottoir, met rechts rijdend verkeer. Een voetganger loopt links op de rijbaan naar boven, naar het verkeer toe. Een auto rijdt naar beneden op zijn rechterhelft en rijdt voorbij de voetganger. Tussen de auto en de voetganger is een afstand aangeduid: minstens 1 meter binnen de bebouwde kom en minstens 1,5 meter buiten de bebouwde kom. Lukt dat niet, dan rijdt de auto stapvoets en stopt zo nodig.', {});
  s.titel('Voorbij een voetganger op de rijbaan');
  const rx0 = 300, rx1 = 560, cx = (rx0 + rx1) / 2;
  s.rect(rx0, 48, rx1 - rx0, 552, C.road);
  s.line(cx, 60, cx, 600, '#fff', 3, 'stroke-dasharray="16 14"');
  const px = rx0 + 16;
  s.ped(px, 340, null);
  s.arrow(px, 322, px, 262, GROEN, 4);
  const carX = cx - 30;
  s.car(carX, 330, 180, 'blauw', null);
  s.arrow(carX, 380, carX, 440, '#fff', 4);
  // afstandsmaat
  const m0 = px + 10, m1 = carX - 17;
  s.line(m0, 400, m1, 400, '#fff', 3); s.line(m0, 390, m0, 410, '#fff', 3); s.line(m1, 390, m1, 410, '#fff', 3);
  s.line(m0, 340, m0, 392, '#fff', 1.5, 'stroke-dasharray="4 4"'); s.line(m1, 340, m1, 392, '#fff', 1.5, 'stroke-dasharray="4 4"');
  // uitleg links op het gras
  s.line(150, 470, m0 + (m1 - m0) / 2, 404, INK, 2);
  s.label(150, 470, 'Zijdelingse afstand:\nbinnen de bebouwde kom\nminstens 1 m,\nbuiten de bebouwde kom\nminstens 1,5 m.', { size: 18 });
  s.label(690, 470, 'Lukt dat niet?\nRij stapvoets en\nstop zo nodig.', { size: 18, bg: '#fff3d6' });
  s.label(690, 170, 'Niet op schaal.', { size: 15 });
  done(s, 'voetgangers-afstand-hindernis');
})();

// =====================================================================
// 4. Groep kinderen steekt over met gemachtigd opzichter
// =====================================================================
(function () {
  const s = new Svg('schema-kwetsbaar-groep-oversteken', 'Een groep kinderen steekt over',
    'Bovenaanzicht van een straat met trottoirs en rechts rijdend verkeer. Een groep kinderen steekt in twee rijen over op een zebrapad, met een leider voorop. Een gemachtigd opzichter staat op de rijbaan en houdt een ronde schijf met een rode rand omhoog. Een auto die van links komt, staat stil voor het zebrapad; een auto die van rechts komt, ook. De auto\'s breken niet door de groep.', {});
  s.titel('Een groep met leider breek je niet');
  s.rect(0, 180, 800, 46, C.sidewalk); s.rect(0, 226, 800, 150, C.road); s.rect(0, 376, 800, 46, C.sidewalk);
  s.line(0, 301, 800, 301, '#fff', 3, 'stroke-dasharray="16 14"');
  s.zebra(400, 226, 90, 150, 'v');
  // kinderen in twee rijen, leider vooraan (beneden = richting overkant)
  const kleuren = ['#d63a3a', '#f2c230', '#2f9e5a', '#8e5bd1', '#f08a1c', '#2f6fd6'];
  for (let i = 0; i < 4; i++) { s.ped(428, 248 + i * 30, null, { color: kleuren[i] }); s.ped(462, 236 + i * 30, null, { color: kleuren[i + 2] }); }
  s.add(`<g transform="translate(445 372) scale(1.25)"><ellipse cx="0" cy="0" rx="12" ry="6.5" fill="#1c3b73" stroke="#fff" stroke-width="1.5"/><circle cx="0" cy="0" r="6" fill="#f1c9a5" stroke="${INK}" stroke-width="1.5"/></g>`);
  s.arrow(445, 392, 445, 412, '#fff', 4);
  // opzichter met schijf
  s.add(`<g transform="translate(372 290) scale(1.3)"><ellipse cx="0" cy="0" rx="12" ry="6.5" fill="#f08a1c" stroke="#fff" stroke-width="1.5"/><circle cx="0" cy="0" r="6" fill="#f1c9a5" stroke="${INK}" stroke-width="1.5"/></g>`);
  s.line(372, 290, 340, 262, INK, 3);
  s.sign('C3', 330, 250, 40, { pole: false });
  // auto's staan stil voor het zebrapad (rechts rijdend: van links in de onderste strook, van rechts in de bovenste)
  s.car(300, 340, 90, 'blauw', null, { brake: true });
  s.car(590, 262, 270, 'rood', null, { brake: true });
  s.label(200, 140, 'Opzichter met schijf:\niedereen stopt.', { size: 18 });
  s.label(610, 140, 'Wacht tot de hele\ngroep over is.', { size: 18 });
  s.label(400, 500, 'Een groep kinderen, ouderen of mensen met een handicap\nin rijen met een leider: niet doorbreken.', { size: 18, bg: '#fff' });
  done(s, 'voetgangers-kinderen-handicap');
})();

// =====================================================================
// 5. Fietspad: rechts volgen, links niet
// =====================================================================
(function () {
  const s = new Svg('schema-kwetsbaar-fietspad', 'Fietspad: rechts volgen, links niet',
    'Bovenaanzicht van een weg met rechts rijdend verkeer en aan beide kanten een fietspad, gemarkeerd met twee onderbroken witte lijnen. Een fietser rijdt naar boven op het fietspad aan de rechterkant: goed. Een andere fietser rijdt ook naar boven, maar op het fietspad aan de linkerkant: fout. Een auto rijdt naar boven op de rechterhelft van de rijbaan.', {});
  s.titel('Het fietspad rechts van je volg je');
  const x0 = 250, x1 = 550, fb = 46;
  s.rect(x0, 48, x1 - x0, 552, C.road);
  s.rect(x0, 48, fb, 552, C.bike); s.rect(x1 - fb, 48, fb, 552, C.bike);
  [x0 + 3, x0 + fb - 3, x1 - fb + 3, x1 - 3].forEach((x) => s.line(x, 52, x, 600, '#fff', 3, 'stroke-dasharray="12 10"'));
  const cx = (x0 + x1) / 2;
  s.line(cx, 60, cx, 600, '#fff', 3, 'stroke-dasharray="16 14"');
  // goede fietser rechts
  s.bike(x1 - fb / 2, 380, 0, null);
  s.arrow(x1 - fb / 2, 352, x1 - fb / 2, 300, '#fff', 4);
  tick(s, x1 + 50, 380, 22);
  // foute fietser links (rijdt ook naar boven)
  s.bike(x0 + fb / 2, 300, 0, null);
  s.arrow(x0 + fb / 2, 272, x0 + fb / 2, 220, '#fff', 4);
  cross(s, x0 - 50, 300, 22);
  // auto naar boven op de rechterhelft
  s.car(cx + 55, 470, 0, 'blauw', null);
  s.label(120, 160, 'Fietspad links\nvan je: niet\nvolgen.', { size: 18 });
  s.label(680, 160, 'Fietspad rechts\nvan je: volgen.', { size: 18 });
  s.label(680, 520, 'Verlaten mag om\naf te slaan, in te\nhalen of rond een\nhindernis te rijden.', { size: 16 });
  done(s, 'fietspad-verplichting');
})();

// =====================================================================
// 6. Rotonde verlaten: voorrang aan fietsers op het fietspad
// =====================================================================
(function () {
  const s = new Svg('schema-kwetsbaar-rotonde-fietspad', 'De rotonde verlaten over een fietspad',
    'Bovenaanzicht van een rotonde met vier aansluitende wegen en een fietspad rond de rotonde. Het verkeer op de rotonde rijdt tegen de wijzers van de klok in. Een auto verlaat de rotonde langs de onderste weg en staat stil voor het fietspad. Een fietser rijdt op het fietspad naar het punt waar de auto het fietspad kruist. De auto laat de fietser eerst voorbij.', {});
  s.titel('Rotonde verlaten: fietsers op het fietspad gaan voor');
  const cx = 400, cy = 330, hw = 50;
  s.crossroad(cx, cy, hw, { n: 1, e: 1, s: 1, w: 1 }, { noLines: false });
  s.circle(cx, cy, 140, C.road);
  s.circle(cx, cy, 66, C.grass, 'stroke="#d8d8d0" stroke-width="6"');
  s.add(`<circle cx="${cx}" cy="${cy}" r="103" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="14 12"/>`);
  // fietspad rond de rotonde (ligt over de aansluitende wegen)
  s.add(`<circle cx="${cx}" cy="${cy}" r="178" fill="none" stroke="${C.bike}" stroke-width="30"/>`);
  s.add(`<circle cx="${cx}" cy="${cy}" r="164" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="10 8"/>`);
  s.add(`<circle cx="${cx}" cy="${cy}" r="192" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="10 8"/>`);
  // rijrichting op de rotonde (tegen de wijzers in)
  s.add(`<path d="M ${cx + 120} ${cy - 30} A 124 124 0 0 0 ${cx + 30} ${cy - 120}" fill="none" stroke="#fff" stroke-width="4" marker-end="url(#${s.marker('#fff')})"/>`);
  s.add(`<path d="M ${cx - 120} ${cy + 30} A 124 124 0 0 0 ${cx - 30} ${cy + 120}" fill="none" stroke="#fff" stroke-width="4" marker-end="url(#${s.marker('#fff')})"/>`);
  // auto verlaat de rotonde naar beneden (rechterhelft voor wie naar beneden rijdt = westkant)
  const carX = cx - 25;
  s.route(`M ${cx - 110} ${cy + 60} Q ${carX} ${cy + 110} ${carX} ${cy + 128}`, C.red, { w: 4 });
  s.car(carX, cy + 128, 180, 'rood', null, { brake: true, blink: 'R' });
  // fietser op het fietspad, nadert van links (tegen de wijzers in)
  const DEG = 130, th = DEG * Math.PI / 180, r = 178;
  const bx = cx + r * Math.cos(th), by = cy + r * Math.sin(th);
  s.bike(bx, by, DEG, null);
  s.add(`<path d="M ${f(cx + r * Math.cos(118 * Math.PI / 180))} ${f(cy + r * Math.sin(118 * Math.PI / 180))} A ${r} ${r} 0 0 0 ${f(cx + r * Math.cos(72 * Math.PI / 180))} ${f(cy + r * Math.sin(72 * Math.PI / 180))}" fill="none" stroke="${C.yellow}" stroke-width="4" marker-end="url(#${s.marker(C.yellow)})"/>`);
  s.label(150, 560, 'Fietser op het fietspad:\nvoorrang.', { size: 18, bg: '#1f9d55', fg: '#fff' });
  s.label(650, 560, 'Auto verlaat de rotonde:\nrichtingaanwijzer aan en wachten.', { size: 17 });
  done(s, 'fietsers-rotonde');
})();

// =====================================================================
// 7. Fietser op het zebrapad: rijdend geen voorrang, afgestapt wel
// =====================================================================
(function () {
  const s = new Svg('schema-kwetsbaar-fiets-zebrapad', 'Een fietser op het zebrapad',
    'Twee bovenaanzichten van een straat met een zebrapad en rechts rijdend verkeer. Links rijdt een fietser over het zebrapad: hij heeft daar geen voorrang. Rechts is de fietser afgestapt en leidt hij zijn fiets aan de hand over het zebrapad: hij is nu voetganger en de auto laat hem voorgaan.', { bg: BG });
  s.titel('Een fietser op het zebrapad');
  const paneel = (x0, kop, fill) => {
    const y0 = 66, w = 370, h = 452;
    box(s, x0, y0, w, h, fill);
    s.text(x0 + w / 2, y0 + 34, kop, { size: 19, weight: 800 });
    const t = y0 + 60;
    s.rect(x0 + 12, t, w - 24, 52, C.sidewalk);
    s.rect(x0 + 12, t + 52, w - 24, 150, C.road);
    s.rect(x0 + 12, t + 202, w - 24, 52, C.sidewalk);
    s.line(x0 + 12, t + 127, x0 + w - 12, t + 127, '#fff', 3, 'stroke-dasharray="16 14"');
    s.zebra(x0 + 200, t + 52, 70, 150, 'v');
    return { t, zx: x0 + 235 };
  };
  const a = paneel(20, 'Fietser rijdt over het zebrapad', '#fbe1e1');
  s.bike(a.zx, a.t + 100, 180, null);
  s.arrow(a.zx, a.t + 126, a.zx, a.t + 170, '#fff', 4);
  s.car(a.zx - 120, a.t + 165, 90, 'blauw', null);
  cross(s, 205, 440, 22);
  s.text(205, 488, 'Rijdend: geen voorrang.', { size: 18, weight: 800, fill: ROOD });
  const b = paneel(410, 'Fietser stapt af en stapt over', '#e3f4e8');
  s.ped(b.zx - 16, b.t + 100, null);
  fietsBoven(s, b.zx + 14, b.t + 100, 180);
  s.arrow(b.zx, b.t + 126, b.zx, b.t + 170, '#fff', 4);
  s.car(b.zx - 120, b.t + 165, 90, 'blauw', null, { brake: true });
  tick(s, 595, 440, 22);
  s.text(595, 488, 'Fiets aan de hand: voetganger,\nde auto laat hem voorgaan.', { size: 17, weight: 800, fill: GROEN });
  s.text(400, 580, 'Voor fietsers is er een aparte oversteekplaats met witte blokjes.', { size: 17, weight: 700 });
  done(s, 'zebrapad-fietsers-en-steps', ['KWET-001', 'KWET-005']);
})();

// ---------- registratie ----------
const idx = REG.slice().sort((x, y) => x.naam.localeCompare(y.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-les2-kwetsbaar.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + " schema's (les 2, voetgangers en fietsers) geschreven");
