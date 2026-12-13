'use strict';
// Extra illustraties voor het hoofdstuk Verkeerslichten (les 2).
// Genereert site/img/schemas/schema-lichten2-*.svg en data/schemas-extra-les2-lichten.json (type 'uitleg').
// Gebruik: node scripts/schemas/les2-lichten.js
// Regels: rechts rijdend verkeer, geen bordcodes in zichtbare tekst, elke SVG heeft <title> + <desc>.
// Bron voor de inhoud: KB 1 december 1975 (wegcode), art. 2.46, 14, 40.4.1, 42.4.3, 61, 62, 62ter, 63 (LICH-001).
const fs = require('fs');
const path = require('path');
const { Svg, C, CAR, f, ROOT } = require('./lib');

const BG = '#eef1f6';
const INK = '#1c2230';
const COL = { rood: '#e5322d', oranje: '#ff9d00', groen: '#1fbf5a', wit: '#f4f4f4' };
const DIM = { rood: '#4a1d1d', oranje: '#4d3410', groen: '#143b24', wit: '#3a3d44' };
const REG = [];

// ---------- symbolen in een lamp (zelfde tekenstijl als scripts/schemas/lichten.js) ----------
function sym(kind, x, y, r, fill) {
  if (kind === 'rond') return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.8)}" fill="${fill}"/>`;
  const rot = { 'pijl-boven': 0, 'pijl-rechts': 90, 'pijl-onder': 180, 'pijl-links': 270 }[kind];
  if (rot !== undefined) {
    const a = r * 0.9;
    return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})"><path d="M0,${f(-a)} L${f(a * 0.7)},${f(-a * 0.05)} L${f(a * 0.26)},${f(-a * 0.05)} L${f(a * 0.26)},${f(a)} L${f(-a * 0.26)},${f(a)} L${f(-a * 0.26)},${f(-a * 0.05)} L${f(-a * 0.7)},${f(-a * 0.05)} Z" fill="${fill}"/></g>`;
  }
  if (kind === 'fiets') {
    const s = r / 20;
    return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})" fill="none" stroke="${fill}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="-11" cy="8" r="7"/><circle cx="11" cy="8" r="7"/><path d="M-11,8 L-3,-4 L6,-4 L11,8 M-3,-4 L0,8 L-11,8 M6,-4 L4,-9 M1,-9 L8,-9"/><circle cx="-3" cy="-13" r="3.2" fill="${fill}" stroke="none"/></g>`;
  }
  if (kind === 'fiets-pijl') { // klein fietsje boven, pijl naar rechts onder
    const s = r / 20;
    return sym('fiets', x, y - r * 0.32, r * 0.62, fill) +
      `<g transform="translate(${f(x)} ${f(y + r * 0.45)}) scale(${f(s)})"><path d="M-12,-3 L4,-3 L4,-8 L13,0 L4,8 L4,3 L-12,3 Z" fill="${fill}"/></g>`;
  }
  if (kind === 'voet-stil') {
    const s = r / 20;
    return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})" fill="${fill}" stroke="${fill}" stroke-width="3.4" stroke-linecap="round"><circle cx="0" cy="-14" r="4.6" stroke="none"/><path d="M-8,-7 L8,-7 L7,6 L-7,6 Z" stroke-linejoin="round"/><line x1="-3.5" y1="7" x2="-3.5" y2="17"/><line x1="3.5" y1="7" x2="3.5" y2="17"/></g>`;
  }
  if (kind === 'voet-stap') {
    const s = r / 20;
    return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})" fill="none" stroke="${fill}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="1" cy="-14" r="4.2" fill="${fill}" stroke="none"/><path d="M1,-8 L-1,4 M1,-8 L-6,-1 M1,-8 L7,-2 M-1,4 L-7,16 M-1,4 L6,10 L4,17"/></g>`;
  }
  if (kind === 'combi') return sym('fiets', x - r * 0.42, y, r * 0.72, fill) + sym('voet-stil', x + r * 0.5, y, r * 0.72, fill);
  if (kind === 'balk') return `<rect x="${f(x - r * 0.6)}" y="${f(y - r * 0.14)}" width="${f(r * 1.2)}" height="${f(r * 0.28)}" rx="3" fill="${fill}"/>`;
  return '';
}

// verkeerslicht (vooraanzicht). lamps van boven naar onder: {kind, kleur, aan, knipper}
function housing(s, x, y, lamps, o = {}) {
  const r = o.r || 30, gap = 12;
  const w = r * 2 + 22, h = lamps.length * (r * 2 + gap) + gap + 4;
  if (o.pole !== 0) s.add(`<rect x="${f(x - 6)}" y="${f(y + h - 2)}" width="12" height="${o.pole || 40}" fill="#6b7280"/>`);
  s.add(`<rect x="${f(x - w / 2)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${o.sq ? 8 : 16}" fill="#1d2128" stroke="#000" stroke-width="3"/>`);
  lamps.forEach((l, i) => {
    const cy = y + gap + 2 + r + i * (r * 2 + gap);
    const col = COL[l.kleur];
    const on = l.aan !== false;
    if (on) s.add(`<circle cx="${f(x)}" cy="${f(cy)}" r="${r + 7}" fill="${col}" opacity="0.28"/>`);
    s.add(`<circle cx="${f(x)}" cy="${f(cy)}" r="${r}" fill="#0b0d10" stroke="#2c323b" stroke-width="2"/>`);
    s.add(sym(l.kind || 'rond', x, cy, r, on ? col : DIM[l.kleur]));
    if (l.knipper && on) {
      const k = r + 10;
      s.add(`<g stroke="${col}" stroke-width="4" stroke-linecap="round"><line x1="${f(x + k)}" y1="${f(cy - 12)}" x2="${f(x + k + 13)}" y2="${f(cy - 20)}"/><line x1="${f(x + k + 2)}" y1="${f(cy)}" x2="${f(x + k + 17)}" y2="${f(cy)}"/><line x1="${f(x + k)}" y1="${f(cy + 12)}" x2="${f(x + k + 13)}" y2="${f(cy + 20)}"/><line x1="${f(x - k)}" y1="${f(cy - 12)}" x2="${f(x - k - 13)}" y2="${f(cy - 20)}"/><line x1="${f(x - k - 2)}" y1="${f(cy)}" x2="${f(x - k - 17)}" y2="${f(cy)}"/><line x1="${f(x - k)}" y1="${f(cy + 12)}" x2="${f(x - k - 13)}" y2="${f(cy + 20)}"/></g>`);
    }
  });
  return { w, h };
}
const L3 = (aan) => [{ kleur: 'rood', aan: aan === 'rood' }, { kleur: 'oranje', aan: aan === 'oranje' }, { kleur: 'groen', aan: aan === 'groen' }];
// kleine pijltjes rond een lamp (links en rechts, wijzend naar de zijkanten)
function pijltjes(s, x, cy, r, col) {
  s.add(`<g fill="${col}"><path d="M${f(x - r - 12)},${f(cy)} l-14,-9 v18 z"/><path d="M${f(x + r + 12)},${f(cy)} l14,-9 v18 z"/></g>`);
}

function done(s, meta) {
  const e = s.finish({ theorieblok: meta.blok, bronnen: meta.bron || ['LICH-001'], type: 'uitleg' });
  REG.push(e);
  return e;
}
// lege weg van onder naar boven (x0..x1), met middenlijn
function weg(s, x0, x1, y0, y1) {
  s.rect(x0, y0, x1 - x0, y1 - y0, C.road);
  const cx = (x0 + x1) / 2;
  for (let y = y1 - 20; y > y0 + 10; y -= 50) s.rect(cx - 2.5, y - 26, 5, 26, '#fff');
}

// ---------- 1. oranje: stoppen of doorrijden ----------
(function () {
  const s = new Svg('schema-lichten2-oranje', 'Oranje licht: nog veilig stoppen of niet meer',
    'Twee wegen naast elkaar, van onder naar boven gezien, elk met een stopstreep en rechts een verkeerslicht op oranje. Links is de auto nog ver van de stopstreep: hij kan nog veilig stoppen en stopt voor de streep. Rechts is de auto al vlak bij de stopstreep toen het licht oranje werd: hij kan niet meer veilig stoppen en rijdt voorzichtig door.',
    { bg: BG });
  s.titel('Het licht springt op oranje');
  const panels = [{ x0: 70, car: 410, tekst: 'Nog ver genoeg:\nje stopt voor de streep.', stop: true },
    { x0: 450, car: 258, tekst: 'Al vlak bij de streep:\nveilig stoppen kan niet meer,\nje rijdt voorzichtig door.', stop: false }];
  panels.forEach((p) => {
    const x0 = p.x0, x1 = x0 + 200, sy = 210;
    s.rect(x0 - 30, 60, 290, 410, C.grass);
    weg(s, x0, x1, 60, 470);
    s.stopline(x0 + 150, sy, 'h', 96);
    housing(s, x1 + 30, sy - 140, L3('oranje'), { r: 17, pole: 30 });
    const cx = x0 + 150;
    if (p.stop) {
      s.car(cx, p.car, 0, 'blauw', null, { brake: true });
      s.route(`M${cx},${p.car - 40} L${cx},${sy + 22}`, CAR.blauw, { w: 4 });
      s.add(`<rect x="${cx - 30}" y="${sy + 8}" width="60" height="6" fill="${COL.rood}"/>`);
    } else {
      s.car(cx, p.car, 0, 'rood', null);
      s.route(`M${cx},${p.car - 40} L${cx},110`, CAR.rood, { w: 4 });
    }
    s.label(x0 + 100, 510, p.tekst, { size: 21, bg: '#fff' });
  });
  done(s, { blok: 'lichten-oranje-doorrijden' });
})();

// ---------- 2. waar staan de lichten ----------
(function () {
  const s = new Svg('schema-lichten2-plaats', 'Waar staan de verkeerslichten?',
    'Bovenaanzicht van een kruispunt. Een rode auto komt van onder en rijdt rechts op de weg naar het kruispunt. Het verkeerslicht voor die auto staat rechts van de rijbaan, bij de stopstreep. Hetzelfde licht mag herhaald worden: aan de overkant van het kruispunt links, en boven de rijbaan.',
    { bg: C.grass });
  const cx = 360, cy = 250, hw = 70;
  s.crossroad(cx, cy, hw);
  s.stopline(cx + hw / 2, cy + hw + 14, 'h', hw - 6);
  s.car(cx + hw / 2, cy + 300, 0, 'rood', null);
  // licht rechts van de rijbaan (hoofdlicht)
  housing(s, cx + hw + 34, cy + hw + 8, L3('rood'), { r: 13, pole: 18 });
  s.label(cx + hw + 160, cy + hw + 60, '1. Rechts van\nde rijbaan', { size: 21, bg: '#fff' });
  // herhaling aan de overkant, links
  housing(s, cx - hw - 34, cy - hw - 92, L3('rood'), { r: 13, pole: 18 });
  s.label(cx - hw - 160, cy - hw - 40, '2. Herhaling aan\nde overkant, links', { size: 21, bg: '#fff' });
  // herhaling boven de rijbaan (portiek boven de zuidtak)
  s.rect(cx - hw - 10, cy + hw + 90, hw * 2 + 20, 10, '#6b7280');
  s.add(`<rect x="${cx + hw / 2 - 14}" y="${cy + hw + 98}" width="28" height="62" rx="6" fill="#1d2128" stroke="#000" stroke-width="2"/>`);
  [0, 1, 2].forEach((i) => s.circle(cx + hw / 2, cy + hw + 111 + i * 19, 7.5, i === 0 ? COL.rood : DIM[['rood', 'oranje', 'groen'][i]]));
  s.label(cx - hw - 130, cy + hw + 130, '3. Herhaling boven\nde rijbaan', { size: 21, bg: '#fff' });
  s.titel('Het licht staat rechts; herhalingen mogen');
  done(s, { blok: 'lichten-volgorde-plaatsing' });
})();

// ---------- 3. pijllichten ----------
(function () {
  const s = new Svg('schema-lichten2-pijlen', 'Lichten met pijlen',
    'Drie verkeerslichten. Links: het rode licht brandt en naast het groene licht brandt een extra groene pijl naar rechts: je mag alleen naar rechts, met voorrang voor het verkeer uit andere richtingen en voor voetgangers. Midden: een licht met pijlen naar links waarvan de rode pijl brandt: links afslaan is verboden. Rechts: een licht met pijlen naar boven waarvan de groene pijl brandt: je mag rechtdoor.',
    { bg: BG });
  s.titel('Een pijl geldt alleen voor zijn richting');
  housing(s, 130, 90, [{ kleur: 'rood', aan: true }, { kleur: 'oranje', aan: false }, { kleur: 'groen', aan: false }], { r: 30 });
  // extra pijllamp naast het groene licht
  s.add(`<rect x="172" y="236" width="78" height="80" rx="14" fill="#1d2128" stroke="#000" stroke-width="3"/>`);
  s.circle(211, 276, 37, COL.groen, 'opacity="0.28"'); s.circle(211, 276, 30, '#0b0d10', 'stroke="#2c323b" stroke-width="2"');
  s.add(sym('pijl-rechts', 211, 276, 30, COL.groen));
  s.label(160, 430, 'Rood + groene pijl', { size: 21 });
  s.text(160, 470, 'Alleen naar rechts.\nVoorrang aan de anderen\nen aan voetgangers.', { size: 21, weight: 500 });
  housing(s, 410, 90, [{ kleur: 'rood', aan: true, kind: 'pijl-links' }, { kleur: 'oranje', aan: false, kind: 'pijl-links' }, { kleur: 'groen', aan: false, kind: 'pijl-links' }], { r: 30 });
  s.label(410, 430, 'Rode pijl links', { size: 21 });
  s.text(410, 470, 'Links afslaan\nis verboden.', { size: 21, weight: 500 });
  housing(s, 660, 90, [{ kleur: 'rood', aan: false, kind: 'pijl-boven' }, { kleur: 'oranje', aan: false, kind: 'pijl-boven' }, { kleur: 'groen', aan: true, kind: 'pijl-boven' }], { r: 30 });
  s.label(660, 430, 'Groene pijl', { size: 21 });
  s.text(660, 470, 'Rechtdoor rijden\nmag.', { size: 21, weight: 500 });
  done(s, { blok: 'lichten-pijlen' });
})();

// ---------- 4. ontruimingspijl ----------
(function () {
  const s = new Svg('schema-lichten2-ontruimingspijl', 'De ontruimingspijl: links afslaan zonder tegenliggers',
    'Bovenaanzicht van een kruispunt. Auto 1 kwam van onder en staat midden op het kruispunt om links af te slaan. Aan de overkant van het kruispunt staat een apart licht met een groene pijl naar links. Het verkeer dat van boven tegemoetkomt (auto 2) staat stil voor een rood licht. Zo kan auto 1 het kruispunt veilig links verlaten.',
    { bg: C.grass });
  const cx = 400, cy = 310, hw = 70;
  s.crossroad(cx, cy, hw);
  // tegenligger 2 (rijdt naar beneden, westelijke helft), staat aan de stopstreep
  s.stopline(cx - hw / 2, cy - hw - 14, 'h', hw - 6);
  s.car(cx - hw / 2, cy - hw - 56, 180, 'blauw', 2, { brake: true });
  housing(s, cx - hw - 32, cy - hw - 150, L3('rood'), { r: 13, pole: 16 });
  // auto 1 op het kruispunt, slaat links af
  s.car(cx + 22, cy + 18, -20, 'rood', 1);
  s.route(`M${cx + 10},${cy - 15} Q ${cx - 10},${cy - hw / 2 - 10} ${cx - hw - 50},${cy - hw / 2}`, CAR.rood, { w: 5 });
  // apart licht met groene pijl naar links, aan de overkant (rechts van de uitrijrichting)
  s.add(`<rect x="${cx + hw + 4}" y="${cy - hw - 110}" width="60" height="60" rx="10" fill="#1d2128" stroke="#000" stroke-width="3"/>`);
  s.rect(cx + hw + 28, cy - hw - 50, 12, 30, '#6b7280');
  s.circle(cx + hw + 34, cy - hw - 80, 30, COL.groen, 'opacity="0.28"'); s.circle(cx + hw + 34, cy - hw - 80, 23, '#0b0d10');
  s.add(sym('pijl-links', cx + hw + 34, cy - hw - 80, 23, COL.groen));
  s.label(cx + hw + 175, cy - hw - 70, 'Aparte groene\npijl naar links', { size: 21, bg: '#fff' });
  s.label(cx - hw - 160, cy - hw - 100, 'Tegenliggers\nhebben rood', { size: 21, bg: '#fff' });
  s.label(cx + 215, cy + 175, 'Auto 1 verlaat het\nkruispunt veilig naar links.', { size: 21, bg: '#fff' });
  s.titel('De ontruimingspijl');
  done(s, { blok: 'lichten-pijlen' });
})();

// ---------- 5. kruispunt niet blokkeren ----------
(function () {
  const s = new Svg('schema-lichten2-vrijmaken', 'Groen licht, maar geen plaats aan de overkant',
    'Bovenaanzicht van een kruispunt met verkeerslichten. Auto 1 komt van onder, heeft groen en staat aan de stopstreep. Aan de overkant staat een file, zodat er geen plaats is. Auto 1 rijdt het kruispunt niet op, want hij zou er moeten stilstaan en het verkeer van links en rechts hinderen.',
    { bg: C.grass });
  const cx = 400, cy = 260, hw = 60;
  s.crossroad(cx, cy, hw);
  const lx = cx + hw / 2;
  s.car(lx, 170, 0, 'grijs', null); s.car(lx, 100, 0, 'wit', null); s.car(lx, 30, 0, 'grijs', null);
  s.stopline(lx, cy + hw + 12, 'h', hw - 6);
  s.car(lx, cy + hw + 58, 0, 'rood', 1, { brake: true });
  s.add(`<g stroke="#d63a3a" stroke-width="9" stroke-linecap="round"><line x1="${lx - 20}" y1="${cy - 20}" x2="${lx + 20}" y2="${cy + 20}"/><line x1="${lx + 20}" y1="${cy - 20}" x2="${lx - 20}" y2="${cy + 20}"/></g>`);
  housing(s, cx + hw + 34, cy + hw + 4, L3('groen'), { r: 14, pole: 18 });
  // dwarsverkeer (rijdt naar rechts, zuidelijke helft)
  s.car(120, cy + hw / 2, 90, 'blauw', null); s.car(40, cy + hw / 2, 90, 'oranje', null);
  s.label(620, 120, 'File aan de overkant:\ngeen plaats', { size: 21, bg: '#fff' });
  s.label(170, 470, 'Auto 1 blijft wachten,\nook al heeft hij groen.', { size: 21, bg: '#fff' });
  s.titel('Groen, maar geen plaats aan de overkant');
  done(s, { blok: 'lichten-kruispunt-vrijmaken' });
})();

// ---------- 6. voetgangers laten uitlopen ----------
(function () {
  const s = new Svg('schema-lichten2-uitlopen', 'Groen licht, maar voetgangers steken nog over',
    'Bovenaanzicht van een kruispunt. Auto 1 komt van onder, heeft groen en wil rechts afslaan. Op het zebrapad in de straat waarin hij afslaat, zijn twee voetgangers aan het oversteken. Auto 1 wacht en laat hen eerst rustig oversteken.',
    { bg: C.grass });
  const cx = 330, cy = 250, hw = 60;
  s.crossroad(cx, cy, hw);
  s.zebra(cx + hw + 24, cy - hw, 50, hw * 2, 'h');
  s.ped(cx + hw + 49, cy - 20, null, { rot: 90 }); s.ped(cx + hw + 49, cy + 28, null, { rot: 90, color: '#a0382d' });
  s.stopline(cx + hw / 2, cy + hw + 12, 'h', hw - 6);
  s.car(cx + hw / 2, cy + hw + 40, 0, 'rood', 1, { blink: 'R', brake: true });
  s.route(`M${cx + hw / 2},${cy + hw - 10} Q ${cx + hw / 2},${cy + hw / 2} ${cx + hw + 170},${cy + hw / 2}`, CAR.rood, { w: 4, dash: '6 8' });
  housing(s, cx + hw + 28, cy + hw + 14, L3('groen'), { r: 14, pole: 18 });
  s.label(600, 110, 'Voetgangers zijn al\naan het oversteken.', { size: 21, bg: '#fff' });
  s.label(600, 480, 'Auto 1 wacht en laat\nhen rustig uitlopen.', { size: 21, bg: '#fff' });
  s.titel('Groen, maar laat de voetgangers eerst gaan');
  done(s, { blok: 'lichten-voetgangers' });
})();

// ---------- 7. fietslichten ----------
(function () {
  const s = new Svg('schema-lichten2-fiets', 'Lichten voor fietsers',
    'Drie lichten. Links een fietslicht met een fietsje in rood, oranje en groen: het geldt alleen voor fietsers en bestuurders van een tweewielige bromfiets. Midden hetzelfde fietslicht met pijltjes rond het fietsje: de kleur geldt ook voor de dwarsrichting. Rechts een gecombineerd licht met een fietsje en een voetganger: het geldt voor fietsers, voetgangers en tweewielige bromfietsen die op het fietspad mogen rijden.',
    { bg: BG });
  s.titel('Lichten voor fietsers');
  housing(s, 140, 90, [{ kleur: 'rood', kind: 'fiets', aan: false }, { kleur: 'oranje', kind: 'fiets', aan: false }, { kleur: 'groen', kind: 'fiets', aan: true }], { r: 30 });
  s.label(140, 420, 'Fietslicht', { size: 21 });
  s.text(140, 458, 'Voor fietsers en\ntweewielige\nbromfietsen.', { size: 21, weight: 500 });
  housing(s, 400, 90, [{ kleur: 'rood', kind: 'fiets', aan: true }, { kleur: 'oranje', kind: 'fiets', aan: false }, { kleur: 'groen', kind: 'fiets', aan: false }], { r: 30 });
  pijltjes(s, 400, 134, 30, COL.rood);
  s.label(400, 420, 'Met pijltjes', { size: 21 });
  s.text(400, 458, 'De kleur geldt ook\nvoor de dwarsrichting.', { size: 21, weight: 500 });
  housing(s, 660, 90, [{ kleur: 'rood', kind: 'combi', aan: false }, { kleur: 'groen', kind: 'combi', aan: true }], { r: 30 });
  s.label(660, 420, 'Fiets en voetganger', { size: 21 });
  s.text(660, 458, 'Voor fietsers en\nvoetgangers samen.', { size: 21, weight: 500 });
  done(s, { blok: 'lichten-fietslichten' });
})();

// ---------- 8. knipperende oranje fietspijl ----------
(function () {
  const s = new Svg('schema-lichten2-fietspijl', 'Knipperend oranje fietsje met pijl',
    'Een gewoon verkeerslicht staat op rood. Ernaast knippert een extra oranje licht met een fietsje en een pijl naar rechts. Fietsers en bestuurders van een tweewielige bromfiets mogen dan alleen naar rechts verder, als ze voorrang geven aan het andere verkeer en aan voetgangers. Een auto wacht op groen.',
    { bg: BG });
  s.titel('Rood, met een knipperend oranje fietsje');
  housing(s, 250, 90, L3('rood'), { r: 40 });
  // extra lamp naast het groene licht
  s.add(`<rect x="310" y="292" width="100" height="100" rx="16" fill="#1d2128" stroke="#000" stroke-width="3"/>`);
  s.circle(360, 342, 47, COL.oranje, 'opacity="0.28"'); s.circle(360, 342, 40, '#0b0d10', 'stroke="#2c323b" stroke-width="2"');
  s.add(sym('fiets-pijl', 360, 342, 40, COL.oranje));
  s.add(`<g stroke="${COL.oranje}" stroke-width="4" stroke-linecap="round"><line x1="416" y1="324" x2="432" y2="314"/><line x1="418" y1="342" x2="436" y2="342"/><line x1="416" y1="360" x2="432" y2="370"/></g>`);
  s.label(610, 170, 'Fiets of tweewielige\nbromfiets: alleen in de\nrichting van de pijl', { size: 21, bg: '#fff' });
  s.label(610, 330, 'Voorrang aan het andere\nverkeer en aan voetgangers', { size: 21, bg: '#fff' });
  s.label(610, 470, 'Auto: wacht op groen', { size: 21, bg: '#fff' });
  done(s, { blok: 'lichten-fietslichten' });
})();

// ---------- 9. wie volgt welk licht ----------
(function () {
  const s = new Svg('schema-lichten2-wie', 'Wie volgt welk licht?',
    'Vier lichten naast elkaar. Een gewoon rond verkeerslicht: voor iedereen, tenzij er een eigen licht is. Een fietslicht: voor fietsers en tweewielige bromfietsen. Een voetgangerslicht met een mannetje: voor voetgangers, ook wie een fiets aan de hand meeneemt. Een licht met een witte balk op zwart: alleen voor trams en bussen van geregelde diensten (lijnbussen).',
    { bg: BG });
  s.titel('Wie volgt welk licht?');
  const xs = [110, 300, 500, 690];
  housing(s, xs[0], 90, L3('rood'), { r: 26 });
  housing(s, xs[1], 90, [{ kleur: 'rood', kind: 'fiets', aan: true }, { kleur: 'oranje', kind: 'fiets', aan: false }, { kleur: 'groen', kind: 'fiets', aan: false }], { r: 26 });
  housing(s, xs[2], 90, [{ kleur: 'rood', kind: 'voet-stil', aan: true }, { kleur: 'groen', kind: 'voet-stap', aan: false }], { r: 26 });
  housing(s, xs[3], 90, [{ kleur: 'wit', kind: 'balk', aan: true }, { kleur: 'wit', kind: 'rond', aan: false }], { r: 26, sq: true });
  const t = [['Gewoon licht', 'Iedereen, tenzij\ner een eigen\nlicht is.'], ['Fietslicht', 'Fietsers en\ntweewielige\nbromfietsen.'], ['Voetgangerslicht', 'Voetgangers, ook\nmet de fiets\naan de hand.'], ['Wit op zwart', 'Alleen trams\nen lijnbussen.']];
  t.forEach(([kop, txt], i) => { s.label(xs[i], 400, kop, { size: 20 }); s.text(xs[i], 445, txt, { size: 20, weight: 500 }); });
  done(s, { blok: 'lichten-fietslichten' });
})();

// ---------- registratie ----------
const idx = REG.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-les2-lichten.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + " extra schema's (les 2 lichten) geschreven");
