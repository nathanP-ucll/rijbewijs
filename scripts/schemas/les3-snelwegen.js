'use strict';
// Schema's voor het hoofdstuk 'Autosnelweg en autoweg' (les 3).
// Genereert site/img/schemas/schema-snelweg3-*.svg en data/schemas-extra-les3-snelwegen.json (type 'uitleg').
// Gebruik: node scripts/schemas/les3-snelwegen.js
// Regels: rechts rijdend verkeer (Belgie), geen bordcodes in zichtbare tekst, elke SVG heeft <title> + <desc>.
const fs = require('fs');
const path = require('path');
const lib = require('./lib');
const { Svg, C, ROOT } = lib;

const INK = '#1c2230';
const REG = [];
function done(s, meta) {
  const e = s.finish({ theorieblok: meta.blok, bronnen: meta.bron, type: 'uitleg' });
  REG.push(e);
  return e;
}
// groen vinkje en rood kruis
const ok = (s, x, y, r = 20) => {
  s.circle(x, y, r, C.green, 'stroke="#fff" stroke-width="3"');
  s.add(`<path d="M ${x - r * 0.45} ${y} L ${x - r * 0.1} ${y + r * 0.38} L ${x + r * 0.5} ${y - r * 0.35}" fill="none" stroke="#fff" stroke-width="${r * 0.22}" stroke-linecap="round" stroke-linejoin="round"/>`);
};
const nok = (s, x, y, r = 20) => {
  s.circle(x, y, r, C.red, 'stroke="#fff" stroke-width="3"');
  const d = r * 0.42;
  s.add(`<path d="M ${x - d} ${y - d} L ${x + d} ${y + d} M ${x + d} ${y - d} L ${x - d} ${y + d}" stroke="#fff" stroke-width="${r * 0.22}" stroke-linecap="round"/>`);
};
// verticale rijbaan: x0 = linkerrand, n rijstroken van breedte lw; streepjeslijnen tussen de stroken
function rijbaan(s, x0, y0, y1, n, lw, o = {}) {
  s.rect(x0, y0, n * lw, y1 - y0, C.road);
  s.rect(x0 + 4, y0, 4, y1 - y0, '#fff');
  if (!o.geenRechterRand) s.rect(x0 + n * lw - 8, y0, 4, y1 - y0, '#fff');
  for (let i = 1; i < n; i++) {
    const x = x0 + i * lw;
    for (let y = y1 - 10; y > y0; y -= 56) s.rect(x - 2.5, y - 30, 5, 30, '#fff');
  }
}
// pechstrook rechts van de rijbaan + vangrail
function pechstrook(s, x, y0, y1, w) {
  s.rect(x, y0, w, y1 - y0, C.road2);
  s.rect(x + w + 10, y0, 6, y1 - y0, C.rail);
  for (let y = y0 + 10; y < y1; y += 40) s.rect(x + w + 8, y, 10, 6, '#6f747c');
}
const gras = (s, W, H) => {
  s.rect(0, 0, W, H, C.grass);
  for (let y = 0; y < H; y += 60) s.rect(0, y, W, 30, C.grass2, 'opacity=".3"');
};

// ---------- 1. snelheid op de autosnelweg: minimum en maximum ----------
(function () {
  const W = 800, H = 420;
  const s = new Svg('schema-snelweg3-snelheid', 'Snelheid op de autosnelweg: minimum 70, maximum 120',
    'Een liggende snelheidsbalk van 0 tot 130 km/u. Het stuk van 70 tot 120 km/u is groen: daar mag je rijden op de autosnelweg. Onder 70 km/u is de balk rood met het woord te traag, boven 120 km/u rood met het woord te snel. Onderaan staat dat een snelheidsbord een lagere snelheid kan opleggen.', { w: W, h: H, bg: '#ffffff' });
  s.titel('Autosnelweg: hoe snel mag je rijden?');
  const x0 = 70, x1 = 730, y = 190, h = 56;
  const X = (v) => x0 + (x1 - x0) * v / 150;
  s.rect(x0, y, X(70) - x0, h, '#f3c9c9');
  s.rect(X(70), y, X(120) - X(70), h, '#bfe5cc');
  s.rect(X(120), y, x1 - X(120), h, '#f3c9c9');
  s.add(`<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${h}" fill="none" stroke="${INK}" stroke-width="3"/>`);
  s.text((x0 + X(70)) / 2, y + 37, 'te traag', { size: 24, fill: '#8a1f1f', weight: 700 });
  s.text((X(70) + X(120)) / 2, y + 37, 'hier rijd je', { size: 26, fill: '#145c32', weight: 800 });
  s.text((X(120) + x1) / 2, y + 37, 'te snel', { size: 22, fill: '#8a1f1f', weight: 700 });
  // markeringen
  [[70, 'minimum\n70 km/u'], [120, 'maximum\n120 km/u']].forEach(([v, t]) => {
    s.line(X(v), y - 34, X(v), y + h + 8, INK, 4);
    s.label(X(v), y - 74, t, { size: 21, bg: '#ffffff', stroke: INK });
  });
  s.text(x0, y + h + 30, '0', { size: 18, weight: 600 });
  s.text(x1, y + h + 30, '150', { size: 18, weight: 600 });
  s.label(W / 2, 360, 'Een snelheidsbord kan een lagere snelheid opleggen.', { size: 20, bg: '#eef2f7' });
  done(s, { blok: 'snelweg-toegelaten-voertuigen', bron: ['SNWG-001', 'SNEL-001'] });
})();

// ---------- 2. afrit: tijdig rechts, afrit gemist = doorrijden ----------
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-snelweg3-afrit', 'De afrit: op tijd naar rechts, afrit gemist is doorrijden',
    'Bovenaanzicht van een autosnelweg met twee rijstroken naar boven en rechts een afrit die schuin naar rechtsboven wegdraait. Een blauwe auto rijdt op de rechterrijstrook met de rechterrichtingaanwijzer aan en volgt de afrit. Een rode auto op de linkerrijstrook heeft de afrit gemist en rijdt rechtdoor verder, met een groen vinkje: doorrijden tot de volgende afrit. Een rode pijl die achteruit naar de afrit gaat, is doorgekruist.', { w: W, h: H });
  gras(s, W, H);
  const x0 = 250, lw = 110;
  // afrit (uitvoegstrook) naar rechtsboven
  s.add(`<path d="M ${x0 + 2 * lw - 6} ${H} L ${x0 + 2 * lw - 6} 330 C ${x0 + 2 * lw + 10} 250 ${x0 + 2 * lw + 120} 150 ${W} 70 L ${W} 190 C ${x0 + 2 * lw + 170} 250 ${x0 + 2 * lw + 110} 330 ${x0 + 2 * lw + 100} 420 L ${x0 + 2 * lw + 100} ${H} Z" fill="${C.road}"/>`);
  for (let y = H - 10; y > 330; y -= 40) s.rect(x0 + 2 * lw - 4, y - 20, 6, 20, '#fff');
  rijbaan(s, x0, 0, H, 2, lw, { geenRechterRand: true });
  s.rect(x0 + 2 * lw - 8, 0, 4, 330, '#fff');
  s.route(`M ${x0 + 1.5 * lw} 540 L ${x0 + 1.5 * lw} 420 C ${x0 + 1.5 * lw} 360 ${x0 + 2 * lw + 40} 360 ${x0 + 2 * lw + 60} 300 C ${x0 + 2 * lw + 90} 230 ${x0 + 2 * lw + 160} 170 ${W - 40} 125`, C.blue);
  s.car(x0 + 1.5 * lw, 540, 0, 'blauw', null, { blink: 'R' });
  // rode auto: afrit gemist, rijdt door
  s.car(x0 + 0.5 * lw, 300, 0, 'rood', null);
  s.route(`M ${x0 + 0.5 * lw} 260 L ${x0 + 0.5 * lw} 70`, C.green);
  ok(s, x0 + 0.5 * lw - 70, 150, 24);
  // doorgekruiste pijl achteruit
  s.arrow(x0 + 0.5 * lw + 30, 360, x0 + 0.5 * lw + 30, 470, C.red, 6);
  nok(s, x0 + 0.5 * lw + 30, 420, 18);
  s.label(120, 120, 'afrit gemist?\nrij door', { size: 22, bg: '#ffffff' });
  s.label(W - 120, 470, 'op tijd\nnaar rechts', { size: 22, bg: '#ffffff' });
  done(s, { blok: 'snelweg-op-en-afrit', bron: ['SNWG-001'] });
})();

// ---------- 3. bussen en zware voertuigen: twee rechtse rijstroken ----------
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-snelweg3-zwaar', 'Drie rijstroken: bussen en zware voertuigen blijven op de twee rechtse',
    'Bovenaanzicht van een autosnelweg met drie rijstroken naar boven. Een bus rijdt op de middelste rijstrook en een vrachtwagen op de rechterrijstrook, allebei met een groen vinkje. Een vrachtwagen op de linkerrijstrook heeft een rood kruis. Een personenwagen haalt links in.', { w: W, h: H });
  gras(s, W, H);
  const x0 = 220, lw = 120;
  rijbaan(s, x0, 0, H, 3, lw);
  s.rect(x0 + lw, 0, 2 * lw, H, '#2f9e5a', 'opacity=".16"');
  s.bus(x0 + 1.5 * lw, 300, 0, null);
  ok(s, x0 + 1.5 * lw + 42, 230, 20);
  s.truck(x0 + 2.5 * lw, 420, 0, null, { cab: '#f08a2b' });
  ok(s, x0 + 2.5 * lw + 42, 350, 20);
  s.truck(x0 + 0.5 * lw, 440, 0, null);
  nok(s, x0 + 0.5 * lw, 455, 30);
  s.car(x0 + 0.5 * lw, 150, 0, 'blauw', null);
  s.label(x0 + 2 * lw, 50, 'twee rechtse rijstroken', { size: 20, bg: '#ffffff' });
  s.label(110, 300, 'bus, autocar,\nvrachtwagen:\nniet links', { size: 20, bg: '#ffffff' });
  done(s, { blok: 'snelweg-rijstroken-inhalen', bron: ['SNWG-001'] });
})();

// ---------- 5. de pechstrook: niet om de file te ontlopen ----------
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-snelweg3-pechstrook', 'De pechstrook is geen rijstrook',
    'Bovenaanzicht van een autosnelweg met twee rijstroken naar boven, rechts daarvan een grijze pechstrook en een vangrail. Op de rijstroken staat file. Op de pechstrook rijdt een gewone auto langs de file: die heeft een rood kruis. Verder vooraan rijdt een ziekenwagen met blauwe lichten op de pechstrook: die heeft een groen vinkje.', { w: W, h: H });
  gras(s, W, H);
  const x0 = 170, lw = 115, pw = 100;
  rijbaan(s, x0, 0, H, 2, lw);
  pechstrook(s, x0 + 2 * lw, 0, H, pw);
  s.label(x0 + 2 * lw + pw / 2, 40, 'pechstrook', { size: 20, bg: '#ffffff' });
  const kl = ['rood', 'groen', 'paars', 'grijs', 'wit', 'geel'];
  for (let i = 0; i < 5; i++) { s.car(x0 + 0.5 * lw, 110 + i * 100, 0, kl[i % 6], null); s.car(x0 + 1.5 * lw, 140 + i * 100, 0, kl[(i + 3) % 6], null); }
  s.ambulance(x0 + 2 * lw + pw / 2, 160, 0, null);
  ok(s, x0 + 2 * lw + pw + 70, 160, 24);
  s.car(x0 + 2 * lw + pw / 2, 440, 0, 'blauw', null);
  nok(s, x0 + 2 * lw + pw + 70, 440, 24);
  s.label(x0 + 2 * lw + pw + 120, 230, 'hulpdienst:\nmag', { size: 20, bg: '#ffffff' });
  s.label(x0 + 2 * lw + pw + 120, 510, 'file ontlopen:\nverboden', { size: 20, bg: '#ffffff' });
  done(s, { blok: 'snelweg-pechstrook-reddingsstrook', bron: ['SNWG-001', 'SNWG-002'] });
})();

// ---------- 6. pech: veilig wachten achter de vangrail ----------
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-snelweg3-pech', 'Pech op de autosnelweg: zo sta je veilig',
    'Bovenaanzicht van een autosnelweg met twee rijstroken naar boven, een pechstrook en een vangrail rechts. Een rode auto staat op de pechstrook met alle richtingaanwijzers knipperend. De bestuurder en een passagier staan rechts achter de vangrail in het gras, met een geel fluohesje aan. Labels: alarmlichten aan, fluohesje aan voor je uitstapt, wachten achter de vangrail.', { w: W, h: H });
  gras(s, W, H);
  const x0 = 90, lw = 115, pw = 100;
  rijbaan(s, x0, 0, H, 2, lw);
  pechstrook(s, x0 + 2 * lw, 0, H, pw);
  s.arrow(x0 + 0.5 * lw, 560, x0 + 0.5 * lw, 470, '#ffffff', 6);
  s.arrow(x0 + 1.5 * lw, 560, x0 + 1.5 * lw, 470, '#ffffff', 6);
  const cx = x0 + 2 * lw + pw / 2;
  s.car(cx, 250, 0, 'rood', null, { blink: 'W' });
  // twee personen met fluohesje achter de vangrail
  const persoon = (x, y) => {
    s.add(`<ellipse cx="${x}" cy="${y}" rx="17" ry="10" fill="#d9f20f" stroke="${INK}" stroke-width="2"/>`);
    s.circle(x, y, 8, '#f1c9a5', `stroke="${INK}" stroke-width="1.5"`);
  };
  persoon(x0 + 2 * lw + pw + 70, 230);
  persoon(x0 + 2 * lw + pw + 110, 270);
  s.label(cx, 120, 'alarmlichten aan', { size: 20, bg: '#ffffff' });
  s.label(640, 360, 'fluohesje aan\nvoor je uitstapt', { size: 20, bg: '#ffffff' });
  s.label(640, 450, 'wacht achter\nde vangrail', { size: 20, bg: '#ffffff' });
  done(s, { blok: 'snelweg-pech', bron: ['SNWG-002', 'SNWG-004', 'ONGE-001'] });
})();

// ---------- 7. wat verandert er met de nieuwe wegcode (gepland 1 januari 2028) ----------
(function () {
  const W = 800, H = 460;
  const s = new Svg('schema-snelweg3-nieuwe-code', 'Autosnelweg: wat verandert er met de nieuwe wegcode?',
    'Een tijdlijn. Links staat: vandaag, de huidige wegcode. Rechts staat: gepland op 1 januari 2028, de nieuwe Code van de openbare weg. Daaronder twee kaarten met de veranderingen: bij pech zijn de alarmlichten verplicht als dat kan, anders zet je de gevarendriehoek; en een motorfiets mag de reddingsstrook gebruiken.', { w: W, h: H, bg: '#ffffff' });
  s.titel('Wat verandert er met de nieuwe wegcode?');
  const y = 150;
  s.rect(140, y - 7, 360, 14, C.blue);
  s.add(`<path d="M 500 ${y - 7} L 690 ${y - 7} L 720 ${y} L 690 ${y + 7} L 500 ${y + 7} Z" fill="${C.orange}"/>`);
  s.circle(140, y, 18, '#ffffff', `stroke="${C.blue}" stroke-width="7"`);
  s.circle(500, y, 22, '#ffffff', `stroke="${INK}" stroke-width="8"`);
  s.text(140, y + 52, 'vandaag', { size: 24, fill: C.blue, weight: 800 });
  s.text(140, y + 78, 'huidige wegcode', { size: 18, weight: 600 });
  s.text(500, y + 52, 'gepland: 1 januari 2028', { size: 24, weight: 800 });
  s.text(500, y + 78, 'nieuwe Code van de openbare weg', { size: 18, weight: 600 });
  const kaart = (x, t) => {
    s.add(`<rect x="${x}" y="290" width="340" height="120" rx="12" fill="#fff4e5" stroke="${C.orange}" stroke-width="3"/>`);
    s.text(x + 170, 338, t, { size: 21, weight: 700 });
  };
  kaart(40, 'Pech: alarmlichten\nverplicht als het kan');
  kaart(420, 'Motorfiets mag op\nde reddingsstrook');
  done(s, { blok: 'snelweg-pech', bron: ['SNWG-006'] });
})();

const idx = REG.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-les3-snelwegen.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + " schema's (les 3, snelwegen) geschreven");
