'use strict';
// Oefenschema's voor de visuele eindtest van les 4 ('Gedrag en alcohol', 'Ongeval en EHBO',
// 'Rijbewijs en examen' en 'Techniek en milieu').
// Genereert site/img/schemas/schema-les4v-*.svg en data/schemas-extra-les4-visueel.json (type 'oefening').
// Gebruik: node scripts/schemas/les4-visueel.js
// Regels: rechts rijdend verkeer (Belgie), geen tekst die het antwoord verraadt (alleen neutrale nummers 1-2-3
// of letters A-B-C), geen bordcodes of artikelnummers in zichtbare tekst, elke SVG heeft <title> + <desc>.
// De index bevat per schema ook de geometrie van de genummerde voertuigen/personen (voertuigen) en van de
// klikzones (zones, in procent van de afbeelding), zodat de oefeningen exact op de tekening passen.
// Bron van de regels: KB 1 december 1975 (wegcode), KB 15 maart 1968 (technisch reglement), rijbewijsregels
// (vlaanderen.be, mobilit), Rode Kruis-Vlaanderen; zie data/bronnen/*.json.
const fs = require('fs');
const path = require('path');
const lib = require('./lib');
const { Svg, C, f, ROOT, pct, pbox } = lib;

const INK = C.ink;
const REG = [];
function done(s, meta, extra = {}) {
  const e = s.finish({ theorieblok: meta.blok, bronnen: meta.bron, type: 'oefening', ...extra });
  REG.push(e);
  return e;
}

// ---------- tekenhulpen ----------
const gras = (s, W, H, c1 = C.grass, c2 = C.grass2) => {
  s.rect(0, 0, W, H, c1);
  for (let y = 0; y < H; y += 60) s.rect(0, y, W, 30, c2, 'opacity=".3"');
};
const tree = (s, x, y, r = 14, dark = false) => {
  s.circle(x + 2, y + 3, r, INK, 'opacity=".12"');
  s.circle(x, y, r, dark ? '#1f3d27' : '#3f8f4a', `stroke="${dark ? '#152b1b' : '#2f6e38'}" stroke-width="2"`);
  s.circle(x - r * 0.25, y - r * 0.25, r * 0.5, dark ? '#29502f' : '#58ad62');
};
const house = (s, x, y, w, h, col = '#c8553d') => {
  s.rect(x + 3, y + 4, w, h, INK, 'opacity=".14"');
  s.rect(x, y, w, h, col, 'stroke="#7a2e1f" stroke-width="2"');
  s.rect(x, y, w, h / 2, '#00000022');
  s.line(x, y + h / 2, x + w, y + h / 2, '#7a2e1f', 2);
};
const dashV = (s, x, y1, y2, w = 5, col = '#fff') => { for (let y = y2 - 8; y > y1; y -= 60) s.rect(x - w / 2, Math.max(y1, y - 34), w, Math.min(34, y - y1), col); };
// neutrale klikplaats: onderbroken kader met een letter; geeft de zone terug in procent
function plek(s, x, y, w, h, tekst, o = {}) {
  s.add(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="8" fill="#ffffff" fill-opacity="${o.fo == null ? 0.18 : o.fo}" stroke="${INK}" stroke-width="5" stroke-dasharray="12 8" opacity=".55"/>`);
  s.add(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="8" fill="none" stroke="#ffffff" stroke-width="3" stroke-dasharray="12 8"/>`);
  const bx = o.bx == null ? x + w / 2 : o.bx, by = o.by == null ? y + h / 2 : o.by;
  s.badge(bx, by, tekst, { r: o.r || 17 });
  return { id: String(tekst), ...pbox(s, x, y, w, h) };
}
const kopLetter = (s, x, y, letter) => s.badge(x, y, letter, { r: 22, fill: '#ffffff' });
// paneel met afgeronde hoeken en clip; draw(px, cx) tekent de inhoud
function panel(s, i, PW, top, bot, draw, o = {}) {
  const gap = o.gap == null ? 12 : o.gap;
  const px = (o.x0 == null ? 10 : o.x0) + i * (PW + gap);
  s.add(`<clipPath id="pc${i}"><rect x="${px}" y="${top}" width="${PW}" height="${bot - top}" rx="12"/></clipPath>`);
  s.add(`<g clip-path="url(#pc${i})">`);
  draw(px, px + PW / 2);
  s.add('</g>');
  s.add(`<rect x="${px}" y="${top}" width="${PW}" height="${bot - top}" rx="12" fill="none" stroke="${o.rand || '#c9d1de'}" stroke-width="3"/>`);
  return px;
}
// rijbaan van een autosnelweg naar boven: n rijstroken van lw breed vanaf x0
function snelweg(s, x0, y0, y1, n, lw) {
  s.rect(x0, y0, n * lw, y1 - y0, C.road);
  s.rect(x0 + 4, y0, 4, y1 - y0, '#fff');
  s.rect(x0 + n * lw - 8, y0, 4, y1 - y0, '#fff');
  for (let i = 1; i < n; i++) {
    const x = x0 + i * lw;
    for (let y = y1 - 10; y > y0; y -= 56) s.rect(x - 2.5, Math.max(y0, y - 30), 5, Math.min(30, y - y0), '#fff');
  }
}
function pechstrook(s, x, y0, y1, w) {
  s.rect(x, y0, w, y1 - y0, C.road2);
  s.rect(x + w + 10, y0, 6, y1 - y0, C.rail);
  for (let y = y0 + 10; y < y1; y += 40) s.rect(x + w + 8, y, 10, 6, '#6f747c');
}
// persoon in bovenaanzicht (schouders + hoofd), neutrale jas, zonder hesje
const persoon = (s, x, y, rot = 0, jas = '#5a6fa8') => {
  s.add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})"><ellipse cx="0" cy="0" rx="17" ry="10" fill="${jas}" stroke="${INK}" stroke-width="2"/><circle cx="0" cy="0" r="8" fill="#f1c9a5" stroke="${INK}" stroke-width="1.5"/><path d="M -7 -3 A 8 8 0 0 1 7 -3 Z" fill="#5b3b25"/></g>`);
};
// lichtbundel van koplampen (bovenaanzicht), dir -1 = naar boven, +1 = naar beneden
function bundel(s, x, yFront, dir, len = 70) {
  const y2 = yFront + dir * len;
  s.add(`<polygon points="${f(x - 13)},${f(yFront)} ${f(x + 13)},${f(yFront)} ${f(x + 30)},${f(y2)} ${f(x - 30)},${f(y2)}" fill="#fff4b8" opacity=".28"/>`);
}
const veh = (s, nr, label, x, y) => ({ nr, label, ...pct(s, x, y) });

// =====================================================================
// V01. Grootlicht of dimlicht: wie mag grootlicht gebruiken?
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-les4v-grootlicht', 'Nacht op een onverlichte weg',
    'Drie bovenaanzichten naast elkaar van een onverlichte weg met twee rijrichtingen buiten de bebouwde kom, bij nacht. Er is geen straatverlichting. Alle auto’s hebben hun koplampen aan. Links rijdt auto 1 ongeveer 30 meter achter een grijze auto in dezelfde richting. In het midden rijdt auto 2, en er komt hem een tegenligger tegemoet. Rechts rijdt auto 3 alleen op een lege weg: er is geen ander verkeer te zien.', { w: W, h: H, bg: '#0d1118' });
  const PW = 252, top = 20, bot = 580, lw = 55;
  const roadNight = (px, cx) => {
    s.rect(px, top, PW, bot - top, '#1c2b20');
    for (let y = top; y < bot; y += 60) s.rect(px, y, PW, 30, '#22352a', 'opacity=".5"');
    s.rect(cx - lw, top, lw * 2, bot - top, '#2b2f36');
    s.rect(cx - lw + 5, top, 3, bot - top, '#9ea3ab'); s.rect(cx + lw - 8, top, 3, bot - top, '#9ea3ab');
    dashV(s, cx, top, bot, 4, '#b9bdc4');
    [[px + 30, 90], [px + 40, 300], [px + 25, 480], [px + PW - 32, 180], [px + PW - 38, 400]].forEach(([x, y]) => tree(s, x, y, 15, true));
    for (let k = 0; k < 6; k++) s.circle(px + 20 + ((k * 47) % (PW - 40)), top + 12 + ((k * 23) % 40), 1.6, '#e8ecf5', 'opacity=".7"');
  };
  const nrPos = [];
  // paneel 1: volgt een auto op ongeveer 30 m
  panel(s, 0, PW, top, bot, (px, cx) => {
    roadNight(px, cx);
    const x = cx + 27;
    bundel(s, x, 290, -1); s.car(x, 320, 0, 'grijs', null, { brake: true });
    bundel(s, x, 440, -1); s.car(x, 470, 0, 'blauw', 1);
    s.line(cx + lw + 14, 352, cx + lw + 14, 440, '#e8ecf5', 3); s.line(cx + lw + 6, 352, cx + lw + 22, 352, '#e8ecf5', 3); s.line(cx + lw + 6, 440, cx + lw + 22, 440, '#e8ecf5', 3);
    s.label(cx + lw + 14, 404, '30 m', { size: 16 });
    nrPos.push([x, 470]);
  });
  // paneel 2: tegenligger
  panel(s, 1, PW, top, bot, (px, cx) => {
    roadNight(px, cx);
    bundel(s, cx - 27, 190, 1); s.car(cx - 27, 160, 180, 'wit', null);
    bundel(s, cx + 27, 440, -1); s.car(cx + 27, 470, 0, 'rood', 2);
    nrPos.push([cx + 27, 470]);
  });
  // paneel 3: alleen op de weg
  panel(s, 2, PW, top, bot, (px, cx) => {
    roadNight(px, cx);
    bundel(s, cx + 27, 440, -1); s.car(cx + 27, 470, 0, 'geel', 3);
    nrPos.push([cx + 27, 470]);
  });
  done(s, { blok: 'gedrag-grootlicht-dimlicht', bron: ['GEDR-001'] }, {
    voertuigen: [veh(s, 1, 'auto 1 (rijdt 30 m achter een andere auto)', ...nrPos[0]), veh(s, 2, 'auto 2 (er komt een tegenligger aan)', ...nrPos[1]),
      veh(s, 3, 'auto 3 (alleen op de weg)', ...nrPos[2])]
  });
})();

// =====================================================================
// V02. Achtermistlicht: drie keer een ander zicht
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-les4v-mist-zicht', 'Drie keer een ander zicht',
    'Drie tekeningen naast elkaar van een weg buiten de bebouwde kom, gezien door de voorruit van de bestuurder, met paaltjes langs de kant. Situatie A: mist, je ziet ongeveer 150 meter ver. Situatie B: dichte mist, je ziet ongeveer 60 meter ver. Situatie C: het is nacht en droog, zonder mist.', { w: W, h: H, bg: '#e9edf3' });
  const PW = 252, top = 20, bot = 580, hor = 250;
  s.defs.push('<linearGradient id="mistA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3e6ea" stop-opacity=".97"/><stop offset=".42" stop-color="#e3e6ea" stop-opacity=".9"/><stop offset=".62" stop-color="#e3e6ea" stop-opacity=".45"/><stop offset=".85" stop-color="#e3e6ea" stop-opacity=".08"/><stop offset="1" stop-color="#e3e6ea" stop-opacity="0"/></linearGradient>');
  s.defs.push('<linearGradient id="mistB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3e6ea" stop-opacity="1"/><stop offset=".62" stop-color="#e3e6ea" stop-opacity="1"/><stop offset=".78" stop-color="#e3e6ea" stop-opacity=".8"/><stop offset=".92" stop-color="#e3e6ea" stop-opacity=".4"/><stop offset="1" stop-color="#e3e6ea" stop-opacity=".25"/></linearGradient>');
  const scene = (px, cx, nacht) => {
    s.rect(px, top, PW, hor - top, nacht ? '#141a2b' : '#b9c3cf');
    s.rect(px, hor, PW, bot - hor, nacht ? '#18251b' : '#7fa866');
    if (nacht) {
      s.circle(px + PW - 50, top + 50, 16, '#f3efd2'); s.circle(px + PW - 44, top + 45, 14, '#141a2b');
      for (let k = 0; k < 9; k++) s.circle(px + 18 + ((k * 61) % (PW - 40)), top + 20 + ((k * 37) % 150), 1.6, '#e8ecf5');
    }
    const half = 115;
    s.add(`<polygon points="${f(cx - 4)},${hor} ${f(cx + 4)},${hor} ${f(cx + half)},${bot} ${f(cx - half)},${bot}" fill="${nacht ? '#2b2f36' : C.road}"/>`);
    // middenstreep in perspectief
    [[0.08, 0.13], [0.2, 0.3], [0.4, 0.55], [0.7, 0.92]].forEach(([a, b]) => {
      const ya = hor + a * (bot - hor), yb = hor + b * (bot - hor);
      s.add(`<polygon points="${f(cx - 1 - 3 * a)},${f(ya)} ${f(cx + 1 + 3 * a)},${f(ya)} ${f(cx + 1 + 3 * b)},${f(yb)} ${f(cx - 1 - 3 * b)},${f(yb)}" fill="${nacht ? '#b9bdc4' : '#fff'}"/>`);
    });
    // paaltjes langs de kant
    [0.03, 0.07, 0.13, 0.22, 0.36, 0.56, 0.85].forEach((t) => {
      const y = hor + t * (bot - hor), dx = 4 + (half + 18) * t, hgt = 6 + 60 * t, wd = 2 + 8 * t;
      [-1, 1].forEach((sd) => {
        const x = cx + sd * dx;
        s.rect(x - wd / 2, y - hgt, wd, hgt, '#f4f4f0', `stroke="${INK}" stroke-width="${f(0.4 + t)}"`);
        s.rect(x - wd / 2, y - hgt * 0.85, wd, hgt * 0.18, nacht ? '#ffb02e' : '#d63a3a');
      });
    });
    // motorkap onderaan
    s.add(`<path d="M ${px - 10} ${bot} L ${px - 10} ${bot - 40} Q ${cx} ${bot - 70} ${px + PW + 10} ${bot - 40} L ${px + PW + 10} ${bot} Z" fill="${nacht ? '#1d2230' : '#3b4a66'}"/>`);
  };
  const conf = [['mistA', 'mist\nzicht ongeveer 150 m'], ['mistB', 'dichte mist\nzicht ongeveer 60 m'], [null, 'nacht, droog\ngeen mist']];
  conf.forEach(([mist, txt], i) => {
    panel(s, i, PW, top, bot, (px, cx) => {
      scene(px, cx, !mist);
      if (mist) s.rect(px, top, PW, bot - top - 40, `url(#${mist})`);
      s.label(cx, bot - 70, txt, { size: 17, stroke: INK });
    });
    kopLetter(s, 10 + i * (PW + 12) + 32, top + 34, 'ABC'[i]);
  });
  done(s, { blok: 'gedrag-mistlichten', bron: ['GEDR-001'] });
})();

// =====================================================================
// V03. Kinderzitje dat naar achteren kijkt: op welke plaats?
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-les4v-kinderzitje-plaats', 'Waar mag het kinderzitje?',
    'Bovenaanzicht van een personenauto met vier zitplaatsen, de voorkant boven. Vooraan links zit de bestuurder achter het stuur. Elke zitplaats heeft een gordel. Drie lege zitplaatsen zijn aangeduid: plaats A vooraan rechts naast de bestuurder, plaats B achteraan links en plaats C achteraan rechts.', { w: W, h: H, bg: '#d9d4c7' });
  for (let x = 0; x < W; x += 40) s.line(x, 0, x, H, '#cfc9bb', 1.5);
  const bx = 250, by = 30, bw = 300, bh = 545;
  s.rect(bx + 6, by + 8, bw, bh, INK, 'rx="70" opacity=".15"');
  s.rect(bx, by, bw, bh, '#2f6fd6', `rx="70" stroke="${INK}" stroke-width="4"`);
  // motorkap, voorruit, dashboard
  s.add(`<path d="M ${bx + 40} ${by + 140} Q ${bx + bw / 2} ${by + 100} ${bx + bw - 40} ${by + 140} L ${bx + bw - 30} ${by + 175} L ${bx + 30} ${by + 175} Z" fill="#cfe6f7" stroke="${INK}" stroke-width="3"/>`);
  s.rect(bx + 22, by + 175, bw - 44, bh - 250, '#e6e2d8', `rx="24" stroke="${INK}" stroke-width="3"`);
  s.rect(bx + 30, by + 182, bw - 60, 26, '#3a3f48', 'rx="8"');
  s.add(`<path d="M ${bx + 30} ${by + bh - 75} L ${bx + bw - 30} ${by + bh - 75} L ${bx + bw - 45} ${by + bh - 35} Q ${bx + bw / 2} ${by + bh - 22} ${bx + 45} ${by + bh - 35} Z" fill="#b9d3e6" stroke="${INK}" stroke-width="3"/>`);
  // koplampen en spiegels
  s.rect(bx + 30, by + 8, 50, 14, '#fff3a8', 'rx="6"'); s.rect(bx + bw - 80, by + 8, 50, 14, '#fff3a8', 'rx="6"');
  s.rect(bx - 22, by + 180, 24, 16, '#2f6fd6', `rx="5" stroke="${INK}" stroke-width="2.5"`); s.rect(bx + bw - 2, by + 180, 24, 16, '#2f6fd6', `rx="5" stroke="${INK}" stroke-width="2.5"`);
  const seat = (cx, cy) => {
    s.rect(cx - 48, cy - 50, 96, 112, '#5b5f68', `rx="16" stroke="${INK}" stroke-width="2.5"`);
    s.rect(cx - 40, cy + 34, 80, 24, '#474b53', 'rx="8"');
    s.line(cx + 36, cy - 44, cx - 30, cy + 40, '#9aa3ad', 5, 'stroke-linecap="round" opacity=".9"');
  };
  const xl = bx + 82, xr = bx + bw - 82, yv = by + 270, ya = by + 420;
  [[xl, yv], [xr, yv], [xl, ya], [xr, ya]].forEach(([x, y]) => seat(x, y));
  // bestuurder met stuur
  s.circle(xl, yv - 40, 26, 'none', `stroke="${INK}" stroke-width="6"`);
  persoon(s, xl, yv + 5, 0, '#8e5bd1');
  const zA = plek(s, xr - 52, yv - 54, 104, 120, 'A');
  const zB = plek(s, xl - 52, ya - 54, 104, 120, 'B');
  const zC = plek(s, xr - 52, ya - 54, 104, 120, 'C');
  done(s, { blok: 'gedrag-kinderzitjes', bron: ['GEDR-001', 'GEDR-004'] }, { zones: [zA, zB, zC] });
})();

// =====================================================================
// V04. Gevarendriehoek op een gewone weg buiten de bebouwde kom
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-les4v-driehoek-gewone-weg', 'Pech op een gewone weg: de gevarendriehoek',
    'Bovenaanzicht van een gewone weg met twee rijrichtingen buiten de bebouwde kom, tussen velden; niet op schaal. Bovenaan staat een rode auto met pech aan de rechterkant van de weg, met alle richtingaanwijzers aan. Het verkeer op die helft rijdt van onder naar boven naar de auto toe. Drie plaatsen zijn aangeduid: plaats C op de auto zelf, plaats B 10 meter achter de auto en plaats A 30 meter achter de auto.', { w: W, h: H });
  gras(s, W, H);
  for (let y = 0; y < H; y += 26) { s.rect(20, y, 220, 10, '#9cc77f', 'opacity=".55"'); s.rect(580, y + 12, 200, 10, '#9cc77f', 'opacity=".55"'); }
  const L = 290, R = 510, cx = 400;
  s.rect(L, 0, R - L, H, C.road);
  s.rect(L + 6, 0, 4, H, '#fff'); s.rect(R - 10, 0, 4, H, '#fff');
  dashV(s, cx, 0, H);
  const px = cx + 58;
  s.car(px, 100, 0, 'rood', null, { blink: 'W' });
  s.arrow(cx + 45, 590, cx + 45, 545, '#fff', 6);
  persoon(s, R + 40, 120, 0);
  const zC = plek(s, px - 38, 58, 76, 84, 'C', { fo: 0.1, bx: px - 21, by: 75 });
  const zB = plek(s, px - 38, 190, 76, 76, 'B');
  const zA = plek(s, px - 38, 430, 76, 76, 'A');
  s.label(R + 120, 236, '10 m achter\nde auto', { size: 18, stroke: INK });
  s.label(R + 120, 476, '30 m achter\nde auto', { size: 18, stroke: INK });
  s.line(R + 30, 142, R + 30, 468, INK, 3, 'stroke-dasharray="4 6"');
  [142, 228, 468].forEach(y => s.line(R + 18, y, R + 42, y, INK, 3)); // maatstreepjes: auto, B, A
  [[160, 60], [180, 330], [150, 520], [690, 80], [700, 330], [650, 560]].forEach(([x, y]) => tree(s, x, y, 18));
  done(s, { blok: 'ongeval-gevarendriehoek', bron: ['ONGE-001'] }, { zones: [zA, zB, zC] });
})();

// =====================================================================
// V05. Pech op de autosnelweg: waar wacht je?
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-les4v-pech-wachten', 'Pech op de autosnelweg: waar wacht je?',
    'Bovenaanzicht van een autosnelweg met twee rijstroken naar boven, rechts een pechstrook, een vangrail en daarachter een grasberm. Een rode auto met pech staat op de pechstrook, met alle richtingaanwijzers aan. Drie plaatsen zijn aangeduid: plaats A op de pechstrook vóór de auto, plaats B in de grasberm achter de vangrail, iets achter de auto, en plaats C in de auto zelf.', { w: W, h: H });
  gras(s, W, H);
  const x0 = 150, lw = 115, pw = 96;
  s.rect(x0 - 50, 0, 40, H, '#7fa866'); s.rect(x0 - 14, 0, 6, H, C.rail);
  snelweg(s, x0, 0, H, 2, lw);
  pechstrook(s, x0 + 2 * lw, 0, H, pw);
  s.arrow(x0 + lw / 2, 580, x0 + lw / 2, 500, '#fff', 6);
  s.arrow(x0 + 1.5 * lw, 580, x0 + 1.5 * lw, 500, '#fff', 6);
  s.car(x0 + lw / 2, 160, 0, 'grijs', null); s.car(x0 + 1.5 * lw, 420, 0, 'wit', null);
  const px = x0 + 2 * lw + pw / 2;
  s.car(px, 300, 0, 'rood', null, { blink: 'W' });
  [[700, 90], [740, 260], [690, 450], [760, 560]].forEach(([x, y]) => tree(s, x, y, 20));
  const zA = plek(s, px - 38, 90, 76, 110, 'A');
  const zB = plek(s, 520, 360, 120, 120, 'B');
  const zC = plek(s, px - 38, 258, 76, 84, 'C', { fo: 0.08, bx: px - 21, by: 275 });
  done(s, { blok: 'ongeval-alarmlichten-hesje', bron: ['ONGE-001', 'TECH-006'] }, { zones: [zA, zB, zC] });
})();

// =====================================================================
// V06. Fluohesje: wie moet het dragen?
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-les4v-fluohesje', 'Drie bestuurders stappen uit',
    'Drie bovenaanzichten naast elkaar. Telkens stapt een bestuurder uit zijn stilstaande auto; niemand draagt een fluohesje. Persoon 1: de auto heeft pech en staat op de pechstrook van een autosnelweg, met de alarmlichten aan. Persoon 2: de auto staat geparkeerd langs het trottoir in een straat in de bebouwde kom; de bestuurder staat op het trottoir. Persoon 3: de auto heeft pech en staat in de berm van een gewone weg buiten de bebouwde kom, met de alarmlichten aan.', { w: W, h: H, bg: '#e9edf3' });
  const PW = 252, top = 20, bot = 580;
  const pos = [];
  // 1: autosnelweg met pechstrook
  panel(s, 0, PW, top, bot, (px) => {
    s.rect(px, top, PW, bot - top, C.grass);
    const x0 = px + 6, lw = 68, pw = 56;
    snelweg(s, x0, top, bot, 2, lw);
    pechstrook(s, x0 + 2 * lw, top, bot, pw);
    s.car(x0 + lw / 2, 150, 0, 'grijs', null); s.car(x0 + 1.5 * lw, 470, 0, 'groen', null);
    const cx = x0 + 2 * lw + pw / 2;
    s.car(cx, 290, 0, 'blauw', null, { blink: 'W' });
    persoon(s, cx, 360, 0);
    s.badge(cx + 26, 386, 1, { r: 14 }); pos.push([cx + 26, 386]);
  });
  // 2: straat in de bebouwde kom, geparkeerd langs het trottoir
  panel(s, 1, PW, top, bot, (px, cx) => {
    s.rect(px, top, PW, bot - top, '#d9d4c7');
    const L = px + 50, R = px + 186;
    s.rect(L, top, R - L, bot - top, C.road);
    s.rect(px, top, L - px, bot - top, C.sidewalk); s.rect(R, top, 30, bot - top, C.sidewalk);
    for (let y = top; y < bot; y += 34) { s.line(px, y, L, y, '#b4b4ae', 1.5); s.line(R, y, R + 30, y, '#b4b4ae', 1.5); }
    s.rect(L - 3, top, 3, bot - top, '#8d8d88'); s.rect(R, top, 3, bot - top, '#8d8d88');
    for (let y = top + 10; y < bot; y += 120) house(s, R + 32, y, 40, 100, y % 240 ? '#b5643f' : '#c8553d');
    for (let y = top + 70; y < bot; y += 120) house(s, px - 20, y, 50, 90, '#a8553a');
    dashV(s, (L + R) / 2, top, bot);
    s.car(R - 24, 300, 0, 'rood', null);
    s.car(L + 30, 120, 180, 'wit', null);
    persoon(s, R + 15, 300, 90);
    s.badge(R + 15, 340, 2, { r: 14 }); pos.push([R + 15, 340]);
  });
  // 3: gewone weg buiten de bebouwde kom, pech in de berm
  panel(s, 2, PW, top, bot, (px, cx) => {
    s.rect(px, top, PW, bot - top, C.grass);
    for (let y = top; y < bot; y += 26) { s.rect(px, y, 40, 10, '#9cc77f', 'opacity=".55"'); s.rect(px + PW - 34, y + 12, 34, 10, '#9cc77f', 'opacity=".55"'); }
    const L = px + 48, R = px + 168;
    s.rect(R, top, 44, bot - top, '#9fb57f');
    s.rect(L, top, R - L, bot - top, C.road);
    s.rect(L + 4, top, 3, bot - top, '#fff'); s.rect(R - 7, top, 3, bot - top, '#fff');
    dashV(s, (L + R) / 2, top, bot);
    s.car(R + 20, 290, 0, 'geel', null, { blink: 'W' });
    s.car((L + R) / 2 - 28, 470, 180, 'grijs', null);
    persoon(s, R + 20, 362, 0);
    s.badge(R + 20 - 30, 384, 3, { r: 14 }); pos.push([R + 20 - 30, 384]);
    tree(s, px + 20, 100, 16); tree(s, px + 22, 420, 16);
  });
  done(s, { blok: 'ongeval-alarmlichten-hesje', bron: ['ONGE-001'] }, {
    voertuigen: [veh(s, 1, 'persoon 1 (pech op de pechstrook van een autosnelweg)', ...pos[0]), veh(s, 2, 'persoon 2 (geparkeerd in een straat in de bebouwde kom)', ...pos[1]),
      veh(s, 3, 'persoon 3 (pech in de berm van een gewone weg)', ...pos[2])]
  });
})();

// =====================================================================
// V07. Houding van een slachtoffer dat niet reageert maar normaal ademt
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-les4v-houding-slachtoffer', 'Drie houdingen van een slachtoffer',
    'Drie bovenaanzichten onder elkaar van een persoon die op de grond ligt. Houding A: op de rug, met de armen langs het lichaam en het gezicht naar boven. Houding B: op de zij, met het hoofd wat achterover, de bovenste hand onder de wang, de onderste arm uitgestrekt en het bovenste been gebogen in heup en knie. Houding C: op de buik, met het gezicht naar de grond en de armen langs het lichaam.', { w: W, h: H, bg: '#e9edf3' });
  const huid = '#f1c9a5', trui = '#2f6fd6', broek = '#3b4a66', haar = '#5b3b25';
  const omlijnd = (pts, col, w) => {
    const d = 'M ' + pts.map((p) => p.map(f).join(' ')).join(' L ');
    s.add(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 5}" stroke-linecap="round" stroke-linejoin="round"/>`);
    s.add(`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
  };
  const strook = (i, draw) => {
    const y = 15 + i * 195, h = 180;
    s.rect(20, y, 760, h, '#cfd8c2', `rx="14" stroke="#c9d1de" stroke-width="3"`);
    draw(y + h / 2);
    kopLetter(s, 56, y + 36, 'ABC'[i]);
  };
  // A: op de rug
  strook(0, (y0) => {
    omlijnd([[330, y0 - 18], [470, y0 - 18]], broek, 22); omlijnd([[330, y0 + 18], [470, y0 + 18]], broek, 22);
    omlijnd([[220, y0 - 46], [330, y0 - 50]], trui, 18); omlijnd([[220, y0 + 46], [330, y0 + 50]], trui, 18);
    s.rect(205, y0 - 42, 140, 84, trui, `rx="26" stroke="${INK}" stroke-width="2.5"`);
    s.circle(337, y0 - 50, 9, huid, `stroke="${INK}" stroke-width="2"`); s.circle(337, y0 + 50, 9, huid, `stroke="${INK}" stroke-width="2"`);
    s.circle(176, y0, 30, huid, `stroke="${INK}" stroke-width="2.5"`);
    s.add(`<path d="M 150 ${y0 - 18} A 30 30 0 0 0 150 ${y0 + 18} L 156 ${y0 + 12} L 156 ${y0 - 12} Z" fill="${haar}"/>`);
    s.circle(180, y0 - 10, 3.2, INK); s.circle(180, y0 + 10, 3.2, INK);
    s.add(`<path d="M 186 ${y0 - 2} L 191 ${y0 + 1} L 186 ${y0 + 3}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`); s.add(`<path d="M 195 ${y0 - 8} Q 200 ${y0} 195 ${y0 + 8}" fill="none" stroke="#b5643f" stroke-width="3" stroke-linecap="round"/>`);
    s.rect(478, y0 - 30, 18, 24, '#333', 'rx="6"'); s.rect(478, y0 + 6, 18, 24, '#333', 'rx="6"');
  });
  // B: stabiele zijligging (profiel van bovenaf)
  strook(1, (y0) => {
    // onderste been gestrekt, bovenste been gebogen in heup en knie
    omlijnd([[340, y0 - 6], [470, y0 - 10]], '#2e3a52', 22);
    s.rect(474, y0 - 22, 22, 18, '#333', 'rx="6"');
    omlijnd([[340, y0 + 6], [372, y0 + 70], [450, y0 + 72]], broek, 24);
    s.rect(452, y0 + 62, 22, 18, '#333', 'rx="6"');
    // onderste arm uitgestrekt, haaks op het lichaam (naar boven in de tekening)
    omlijnd([[228, y0 - 14], [236, y0 - 64], [300, y0 - 70]], '#26569f', 17);
    s.circle(306, y0 - 70, 9, huid, `stroke="${INK}" stroke-width="2"`);
    // romp in profiel
    s.rect(212, y0 - 24, 140, 50, trui, `rx="22" stroke="${INK}" stroke-width="2.5"`);
    // bovenste arm: hand onder de wang
    omlijnd([[236, y0 + 10], [214, y0 + 52], [172, y0 + 40]], trui, 17);
    // hoofd in profiel, wat achterover, gezicht naar onder
    s.circle(180, y0 + 4, 30, huid, `stroke="${INK}" stroke-width="2.5"`);
    s.add(`<path d="M 152 ${y0 - 6} A 30 30 0 0 1 206 ${y0 - 12} L 196 ${y0 - 2} Q 176 ${y0 - 10} 158 ${y0 + 4} Z" fill="${haar}"/>`);
    s.circle(166, y0 + 14, 3.2, INK);
    s.add(`<path d="M 154 ${y0 + 20} L 146 ${y0 + 27} L 156 ${y0 + 29}" fill="${huid}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`);
    s.circle(170, y0 + 42, 9, huid, `stroke="${INK}" stroke-width="2"`);
  });
  // C: op de buik
  strook(2, (y0) => {
    omlijnd([[330, y0 - 18], [470, y0 - 18]], broek, 22); omlijnd([[330, y0 + 18], [470, y0 + 18]], broek, 22);
    omlijnd([[220, y0 - 46], [330, y0 - 50]], trui, 18); omlijnd([[220, y0 + 46], [330, y0 + 50]], trui, 18);
    s.rect(205, y0 - 42, 140, 84, trui, `rx="26" stroke="${INK}" stroke-width="2.5"`);
    s.line(225, y0, 330, y0, '#26569f', 3);
    s.circle(337, y0 - 50, 9, huid, `stroke="${INK}" stroke-width="2"`); s.circle(337, y0 + 50, 9, huid, `stroke="${INK}" stroke-width="2"`);
    s.circle(176, y0, 30, haar, `stroke="${INK}" stroke-width="2.5"`);
    s.circle(178, y0 - 30, 7, huid, `stroke="${INK}" stroke-width="2"`); s.circle(178, y0 + 30, 7, huid, `stroke="${INK}" stroke-width="2"`);
    s.rect(474, y0 - 30, 26, 22, '#333', 'rx="8"'); s.rect(474, y0 + 8, 26, 22, '#333', 'rx="8"');
  });
  done(s, { blok: 'ongeval-stabiele-zijligging', bron: ['ONGE-008', 'ONGE-004'] });
})();

// =====================================================================
// V08. Aanhangwagen met rijbewijs B: auto en aanhangwagen met hun MTM
(function () {
  const W = 800, H = 480;
  const s = new Svg('schema-les4v-aanhangwagen-mtm', 'Een auto met een aanhangwagen',
    'Zijaanzicht van een personenauto die een aanhangwagen met één as trekt. Boven de auto staat: MTM 1.900 kg. Boven de aanhangwagen staat: MTM 1.300 kg.', { w: W, h: H, bg: '#cfe3f2' });
  s.rect(0, 360, W, H - 360, '#86b96b');
  s.rect(0, 360, W, 34, '#4a4f57'); s.rect(0, 356, W, 4, '#fff');
  s.circle(700, 70, 34, '#ffd75a', 'opacity=".9"');
  // auto (rijdt naar links)
  s.add(`<path d="M 70 330 L 70 280 Q 72 262 92 258 L 150 250 L 200 200 Q 210 192 228 192 L 330 192 Q 346 192 356 204 L 398 250 L 430 256 Q 446 260 446 278 L 446 330 Z" fill="#2f6fd6" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`);
  s.add(`<path d="M 210 206 Q 216 200 228 200 L 276 200 L 276 250 L 166 250 Z" fill="#cfe6f7" stroke="${INK}" stroke-width="2.5"/>`);
  s.add(`<path d="M 286 200 L 328 200 Q 340 200 348 210 L 384 250 L 286 250 Z" fill="#cfe6f7" stroke="${INK}" stroke-width="2.5"/>`);
  s.rect(72, 270, 16, 12, '#fff3a8', 'rx="3"'); s.rect(432, 268, 12, 14, '#d63a3a', 'rx="3"');
  [[140, 332], [370, 332]].forEach(([x, y]) => { s.circle(x, y, 34, '#22262d', `stroke="${INK}" stroke-width="3"`); s.circle(x, y, 15, '#b8bec7'); });
  // trekhaak
  s.line(446, 318, 492, 318, INK, 7, 'stroke-linecap="round"');
  // aanhangwagen
  s.add(`<path d="M 492 318 L 520 300 L 520 290 L 740 290 L 740 330 L 520 330 L 520 324 Z" fill="#9aa3ad" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`);
  s.rect(520, 226, 220, 64, '#d9dde3', `stroke="${INK}" stroke-width="3.5"`);
  for (let x = 560; x < 740; x += 40) s.line(x, 230, x, 288, '#b6bcc6', 3);
  s.circle(630, 336, 30, '#22262d', `stroke="${INK}" stroke-width="3"`); s.circle(630, 336, 13, '#b8bec7');
  s.rect(734, 300, 10, 14, '#d63a3a', 'rx="3"');
  // MTM-labels
  s.label(258, 128, 'MTM 1.900 kg', { size: 36, stroke: INK });
  s.label(630, 160, 'MTM 1.300 kg', { size: 36, stroke: INK });
  s.line(258, 154, 258, 188, INK, 3); s.line(630, 186, 630, 222, INK, 3);
  done(s, { blok: 'rijbewijs-traject', bron: ['RIJB-011'] });
})();

// =====================================================================
// V09. Voorlopig rijbewijs: vier momenten
(function () {
  const W = 800, H = 500;
  const s = new Svg('schema-les4v-voorlopig-momenten', 'Vier momenten in een gewone week',
    'Vier kaartjes met elk een dag en een uur in een gewone week zonder feestdagen. Moment A: vrijdag om 20.00 uur. Moment B: woensdag om 23.00 uur. Moment C: zondag om 23.00 uur. Moment D: zaterdag om 14.00 uur. Bij elk moment staat een klokje en een zon of een maan.', { w: W, h: H, bg: '#e9edf3' });
  const conf = [['vrijdag', '20.00 uur', 20, 'avond'], ['woensdag', '23.00 uur', 23, 'nacht'], ['zondag', '23.00 uur', 23, 'nacht'], ['zaterdag', '14.00 uur', 14, 'dag']];
  const CW = 180, CH = 440, gap = 13, x0 = (W - 4 * CW - 3 * gap) / 2, y0 = 30;
  conf.forEach(([dag, uur, h, soort], i) => {
    const x = x0 + i * (CW + gap), cx = x + CW / 2;
    s.rect(x + 4, y0 + 5, CW, CH, INK, 'rx="16" opacity=".12"');
    s.rect(x, y0, CW, CH, '#ffffff', `rx="16" stroke="#c9d1de" stroke-width="3"`);
    const sky = soort === 'dag' ? '#8cc6ee' : soort === 'avond' ? '#f2a65a' : '#1b2238';
    s.add(`<path d="M ${x} ${y0 + 16} Q ${x} ${y0} ${x + 16} ${y0} L ${x + CW - 16} ${y0} Q ${x + CW} ${y0} ${x + CW} ${y0 + 16} L ${x + CW} ${y0 + 150} L ${x} ${y0 + 150} Z" fill="${sky}"/>`);
    if (soort === 'dag') { s.circle(cx + 30, y0 + 70, 26, '#ffd75a'); }
    else if (soort === 'avond') { s.circle(cx + 30, y0 + 120, 28, '#ffcf5a'); s.rect(x, y0 + 120, CW, 30, '#e07b3c'); }
    else { s.circle(cx + 34, y0 + 66, 22, '#f3efd2'); s.circle(cx + 44, y0 + 58, 19, sky); [[x + 24, y0 + 40], [x + 60, y0 + 90], [x + 40, y0 + 120], [x + 150, y0 + 120]].forEach(([a, b]) => s.circle(a, b, 2, '#e8ecf5')); }
    s.text(cx, y0 + 200, dag, { size: 30, weight: 800 });
    // klok
    const ky = y0 + 300, r = 56;
    s.circle(cx, ky, r, '#fffdf7', `stroke="${INK}" stroke-width="5"`);
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; s.line(cx + Math.sin(a) * (r - 6), ky - Math.cos(a) * (r - 6), cx + Math.sin(a) * (r - 14), ky - Math.cos(a) * (r - 14), INK, k % 3 ? 2 : 4); }
    const ah = ((h % 12) / 12) * 2 * Math.PI;
    s.line(cx, ky, cx + Math.sin(ah) * (r - 26), ky - Math.cos(ah) * (r - 26), INK, 7, 'stroke-linecap="round"');
    s.line(cx, ky, cx, ky - (r - 12), INK, 4, 'stroke-linecap="round"');
    s.circle(cx, ky, 5, INK);
    s.text(cx, y0 + 404, uur, { size: 28, weight: 800 });
    kopLetter(s, x + 30, y0 + 30, 'ABCD'[i]);
  });
  done(s, { blok: 'rijbewijs-oefenperiode-beperkingen', bron: ['RIJB-002'] });
})();

// =====================================================================
// V10. Dashboard: een rood lampje met een thermometer
(function () {
  const W = 800, H = 440;
  const s = new Svg('schema-les4v-dashboard-thermometer', 'Een rood lampje op het dashboard',
    'Een dashboard met links de snelheidsmeter en rechts de toerenteller. Daartussen staan drie lampjes. Twee lampjes zijn uit. Het middelste lampje brandt rood: het toont een thermometer in golvende vloeistof.', { w: W, h: H, bg: '#2a2f38' });
  s.rect(20, 20, W - 40, H - 40, '#11151b', `rx="60" stroke="#3a414d" stroke-width="4"`);
  const meter = (cx, cy, r, n) => {
    s.circle(cx, cy, r, '#0b0e13', `stroke="#59616e" stroke-width="5"`);
    for (let k = 0; k <= n; k++) {
      const a = (-225 + k * (270 / n)) * Math.PI / 180;
      s.line(cx + Math.cos(a) * (r - 10), cy + Math.sin(a) * (r - 10), cx + Math.cos(a) * (r - (k % 2 ? 20 : 30)), cy + Math.sin(a) * (r - (k % 2 ? 20 : 30)), '#d4dae4', k % 2 ? 2 : 4);
    }
    const a = (-200) * Math.PI / 180;
    s.line(cx, cy, cx + Math.cos(a + 1.2) * (r - 34), cy + Math.sin(a + 1.2) * (r - 34), '#ff7a1a', 6, 'stroke-linecap="round"');
    s.circle(cx, cy, 12, '#3a414d');
  };
  meter(170, 220, 135, 14); meter(630, 220, 135, 10);
  // drie lampjes
  const slot = (cx, cy) => s.rect(cx - 42, cy - 42, 84, 84, '#0b0e13', `rx="16" stroke="#2c323d" stroke-width="2"`);
  [[400, 110], [400, 220], [400, 330]].forEach(([x, y]) => slot(x, y));
  // uit: accu (boven) en brandstof (onder), donkergrijs
  s.add(`<g fill="none" stroke="#3a414d" stroke-width="4" stroke-linejoin="round"><rect x="372" y="94" width="56" height="36" rx="4"/><path d="M 382 94 v -7 h 10 v 7 M 408 94 v -7 h 10 v 7 M 382 112 h 12 M 406 112 h 12 M 412 106 v 12"/></g>`);
  s.add(`<g fill="none" stroke="#3a414d" stroke-width="4" stroke-linejoin="round"><rect x="380" y="306" width="28" height="44" rx="3"/><path d="M 386 316 h 16 M 408 316 l 10 8 v 20 q 0 6 -5 6"/></g>`);
  // aan: thermometer in golvende vloeistof, rood
  s.circle(400, 220, 46, '#ff3b30', 'opacity=".18"');
  s.add(`<g transform="translate(400 222) scale(1.35) translate(-32 -32)"><g fill="none" stroke="#ff3b30" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"><path d="M26 10 V34 a8 8 0 1 0 8 0 V10 Z" transform="translate(-4 0)"/><path d="M26 18 h6 M26 25 h6" transform="translate(4 0)"/><path d="M42 40 q4 -3 8 0 t8 0 M42 50 q4 -3 8 0 t8 0" transform="translate(-6 -6)"/></g><circle cx="26" cy="40" r="4" fill="#ff3b30"/></g>`);
  done(s, { blok: 'techniek-dashboard-symbolen', bron: ['TECH-012', 'TECH-013'] });
})();

// =====================================================================
// V11. Bandprofiel: drie banden
(function () {
  const W = 800, H = 560;
  const s = new Svg('schema-les4v-bandprofiel', 'Drie banden met een ander profiel',
    'Drie autobanden naast elkaar, gezien op het loopvlak. Onder elke band staat de diepte van het profiel, gemeten in de brede groeven in het midden van het loopvlak. Band A: 3 mm. Band B: 7 mm. Band C: 1,2 mm. Hoe dieper het profiel, hoe donkerder en breder de groeven getekend zijn.', { w: W, h: H, bg: '#e9edf3' });
  const conf = [[3, '3 mm'], [7, '7 mm'], [1.2, '1,2 mm']];
  const TW = 170, TH = 400, gap = 70, x0 = (W - 3 * TW - 2 * gap) / 2, y0 = 30;
  const zones = [];
  conf.forEach(([mm, txt], i) => {
    const x = x0 + i * (TW + gap), cx = x + TW / 2;
    s.rect(x + 5, y0 + 6, TW, TH, INK, 'rx="40" opacity=".15"');
    s.rect(x, y0, TW, TH, '#2b2e33', `rx="40" stroke="${INK}" stroke-width="3"`);
    const t = mm / 7; // 0..1
    const gw = 5 + 11 * t, gcol = t > 0.6 ? '#0b0c0e' : t > 0.3 ? '#15171a' : '#24262a';
    // brede lengtegroeven
    [-48, -16, 16, 48].forEach((dx) => s.rect(cx + dx - gw / 2, y0 + 14, gw, TH - 28, gcol, 'rx="3"'));
    // dwarsgroeven aan de schouders
    if (t > 0.3) for (let y = y0 + 30; y < y0 + TH - 20; y += 34) { s.line(x + 8, y, x + 26, y + 10, gcol, 4); s.line(x + TW - 8, y, x + TW - 26, y + 10, gcol, 4); }
    else for (let y = y0 + 30; y < y0 + TH - 20; y += 34) { s.line(x + 10, y, x + 20, y + 6, gcol, 2); s.line(x + TW - 10, y, x + TW - 20, y + 6, gcol, 2); }
    // loopvlak glanzender bij weinig profiel
    if (t < 0.3) s.rect(x + 20, y0 + 14, TW - 40, TH - 28, '#4a4d53', 'rx="10" opacity=".35"');
    s.label(cx, y0 + TH + 50, txt, { size: 24, stroke: INK });
    zones.push(plek(s, x - 8, y0 - 8, TW + 16, TH + 16, 'ABC'[i], { by: y0 + 40, fo: 0.05 }));
  });
  done(s, { blok: 'techniek-banden', bron: ['TECH-008', 'GEDR-014'] }, { zones });
})();

// =====================================================================
// V12. Lage-emissiezone: het bord bij het begin
(function () {
  const W = 800, H = 560;
  const s = new Svg('schema-les4v-lez-bord', 'Een bord aan de rand van de stad',
    'Een weg die een stad in loopt, gezien door de voorruit. Rechts naast de weg staat een groot verkeersbord: een rechthoekig wit bord met bovenaan het woord ZONE en daaronder een rode cirkel met een auto die rook uitstoot. Verderop staan huizen.', { w: W, h: H, bg: '#b9d3e9' });
  const hor = 300;
  s.rect(0, hor, W, H - hor, '#86b96b');
  // huizen aan de horizon
  [[40, 90, '#c8553d'], [130, 120, '#b5643f'], [250, 80, '#a8553a'], [480, 110, '#c8553d'], [600, 95, '#b5643f'], [690, 125, '#a8553a']].forEach(([x, h, col], k) => {
    s.rect(x, hor - h, 90, h, col, `stroke="#7a2e1f" stroke-width="2"`);
    s.add(`<polygon points="${x - 6},${hor - h} ${x + 45},${hor - h - 40} ${x + 96},${hor - h}" fill="#5b5f68"/>`);
    for (let r = 0; r < Math.floor(h / 40); r++) { s.rect(x + 14, hor - h + 14 + r * 38, 20, 22, '#cfe6f7'); s.rect(x + 56, hor - h + 14 + r * 38, 20, 22, '#cfe6f7'); }
    void k;
  });
  const vx = 400;
  s.add(`<polygon points="${vx - 30},${hor} ${vx + 30},${hor} ${vx + 330},${H} ${vx - 330},${H}" fill="${C.road}"/>`);
  [[0.05, 0.12], [0.22, 0.36], [0.5, 0.72]].forEach(([a, b]) => {
    const ya = hor + a * (H - hor), yb = hor + b * (H - hor);
    s.add(`<polygon points="${f(vx - 2 - 6 * a)},${f(ya)} ${f(vx + 2 + 6 * a)},${f(ya)} ${f(vx + 2 + 6 * b)},${f(yb)} ${f(vx - 2 - 6 * b)},${f(yb)}" fill="#fff"/>`);
  });
  // paal + bord
  s.rect(714, 280, 12, 268, '#8d949e', `stroke="${INK}" stroke-width="2"`);
  s.sign('F117', 720, 185, 210, { pole: false });
  done(s, { blok: 'techniek-lez', bron: ['TECH-015', 'TECH-017'] });
})();

// ---------- registratie ----------
const idx = REG.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-les4-visueel.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + " oefenschema's (les 4, visueel) geschreven");
