'use strict';
// Oefenschema's voor de visuele eindtest van les 3 ('Plaats op de weg' en 'Autosnelweg en autoweg').
// Genereert site/img/schemas/schema-les3v-*.svg en data/schemas-extra-les3-visueel.json (type 'oefening').
// Gebruik: node scripts/schemas/les3-visueel.js
// Regels: rechts rijdend verkeer (Belgie), geen tekst die het antwoord verraadt (alleen neutrale nummers 1-2-3
// of letters A-B-C), geen bordcodes of artikelnummers in zichtbare tekst, elke SVG heeft <title> + <desc>.
// De index bevat per schema ook de geometrie van de genummerde voertuigen (voertuigen) en van de klikzones
// (zones, in procent van de afbeelding), zodat de oefeningen exact op de tekening passen.
// Bron van de regels: KB 1 december 1975 (wegcode), zie data/bronnen/plaats.json en snelwegen.json.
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
const gras = (s, W, H) => {
  s.rect(0, 0, W, H, C.grass);
  for (let y = 0; y < H; y += 60) s.rect(0, y, W, 30, C.grass2, 'opacity=".3"');
};
const tree = (s, x, y, r = 14) => {
  s.circle(x + 2, y + 3, r, INK, 'opacity=".12"');
  s.circle(x, y, r, '#3f8f4a', 'stroke="#2f6e38" stroke-width="2"');
  s.circle(x - r * 0.25, y - r * 0.25, r * 0.5, '#58ad62');
};
const house = (s, x, y, w, h, col = '#c8553d') => {
  s.rect(x + 3, y + 4, w, h, INK, 'opacity=".14"');
  s.rect(x, y, w, h, col, 'stroke="#7a2e1f" stroke-width="2"');
  s.rect(x, y, w, h / 2, '#00000022');
  s.line(x, y + h / 2, x + w, y + h / 2, '#7a2e1f', 2);
};
// onderbroken witte lijn
const dashV = (s, x, y1, y2, w = 5) => { for (let y = y2 - 8; y > y1; y -= 60) s.rect(x - w / 2, Math.max(y1, y - 34), w, Math.min(34, y - y1), '#fff'); };
const dashH = (s, y, x1, x2, w = 5) => { for (let x = x1 + 8; x < x2; x += 60) s.rect(x, y - w / 2, Math.min(34, x2 - x), w, '#fff'); };
// rood-wit gestreept patroon voor een werfafsluiting
function werfDef(s) {
  if (!s._werf) {
    s._werf = 'werfrw';
    s.defs.push('<pattern id="werfrw" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="16" height="16" fill="#ffffff"/><rect width="8" height="16" fill="#d63a3a"/></pattern>');
  }
  return 'url(#werfrw)';
}
const kegel = (s, x, y) => { s.circle(x, y, 9, '#f08a1c', `stroke="${INK}" stroke-width="1.5"`); s.circle(x, y, 4.5, '#fff'); };
// neutrale klikplaats: onderbroken kader met een letter of nummer; geeft de zone terug in procent
function plek(s, x, y, w, h, tekst, o = {}) {
  s.add(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="8" fill="#ffffff" fill-opacity="${o.fo == null ? 0.18 : o.fo}" stroke="${INK}" stroke-width="5" stroke-dasharray="12 8" opacity=".55"/>`);
  s.add(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="8" fill="none" stroke="#ffffff" stroke-width="3" stroke-dasharray="12 8"/>`);
  const bx = o.bx == null ? x + w / 2 : o.bx, by = o.by == null ? y + h / 2 : o.by;
  s.badge(bx, by, tekst, { r: o.r || 17 });
  return { id: String(tekst), ...pbox(s, x, y, w, h) };
}
// paneelkop met een letter
const kopLetter = (s, x, y, letter) => s.badge(x, y, letter, { r: 22, fill: '#ffffff' });
// rijbaan van een autosnelweg naar boven: n rijstroken van lw breed vanaf x0, randlijnen en streepjes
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
// voertuig-registratie voor een situatie-oefening (positie van het nummer)
const veh = (s, nr, label, x, y) => ({ nr, label, ...pct(s, x, y) });

// =====================================================================
// V01. Kruisen: een hindernis aan de kant van auto 1
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-les3v-kruisen-hindernis', 'Een hindernis op de weg: wie wacht?',
    'Bovenaanzicht van een weg met twee rijrichtingen buiten de bebouwde kom, met een onderbroken middenlijn. Op de rechterhelft van de rijbaan, gezien vanuit auto 1, staat een rood-witte werfafsluiting met kegels die bijna die hele helft afsluit. Auto 1 rijdt van onder naar boven naar de werfafsluiting toe. Auto 2 komt van boven op zijn eigen helft, die vrij is. De weg is te smal om tegelijk naast de werfafsluiting voorbij te rijden.', { w: W, h: H });
  gras(s, W, H);
  const L = 290, R = 510, cx = 400;
  s.rect(L, 0, R - L, H, C.road);
  s.rect(L + 6, 0, 4, H, '#fff'); s.rect(R - 10, 0, 4, H, '#fff');
  dashV(s, cx, 0, H);
  // werfafsluiting op de rechterhelft
  s.rect(cx + 10, 250, R - cx - 22, 80, werfDef(s), `stroke="${INK}" stroke-width="2.5"`);
  [[cx + 14, 236], [cx + 50, 236], [cx + 86, 236], [cx + 14, 344], [cx + 50, 344], [cx + 86, 344]].forEach(([x, y]) => kegel(s, x, y));
  // auto 1 (rijdt naar boven, rechterhelft) en auto 2 (rijdt naar beneden, linkerhelft)
  s.car(cx + 55, 480, 0, 'blauw', 1);
  s.arrow(cx + 55, 432, cx + 55, 400, '#fff', 5);
  s.car(cx - 55, 120, 180, 'rood', 2);
  s.arrow(cx - 55, 168, cx - 55, 200, '#fff', 5);
  [[200, 80], [220, 300], [190, 500], [610, 140], [640, 420], [600, 560]].forEach(([x, y]) => tree(s, x, y, 18));
  done(s, { blok: 'kruisen', bron: ['PLAA-001'] }, {
    voertuigen: [veh(s, 1, 'auto 1 (hindernis op zijn helft)', cx + 55, 480), veh(s, 2, 'auto 2 (tegenligger)', cx - 55, 120)]
  });
})();

// =====================================================================
// V02. Rechts inhalen: de voorligger slaat links af
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-les3v-voorligger-links-af', 'De voorligger slaat links af',
    'Bovenaanzicht van een weg met twee rijrichtingen en een onderbroken middenlijn. Links komt een zijstraat uit. Een rode auto heeft zijn linker richtingaanwijzer aan en staat vlak rechts naast de middenlijn, klaar om de zijstraat in te rijden. Daarachter rijdt een blauwe auto. Naast de rode auto zijn twee plaatsen aangeduid: plaats A links van de rode auto, over de middenlijn, en plaats B rechts van de rode auto, op de rechterhelft van de rijbaan.', { w: W, h: H });
  gras(s, W, H);
  const L = 280, R = 540, cx = 400;
  s.rect(L, 0, R - L, H, C.road);
  s.rect(0, 120, L, 110, C.road);
  s.rect(L + 6, 0, 4, 120, '#fff'); s.rect(L + 6, 230, 4, H - 230, '#fff'); s.rect(R - 10, 0, 4, H, '#fff');
  dashV(s, cx, 0, 120); dashV(s, cx, 230, H); dashH(s, 175, 0, L - 6);
  house(s, 40, 20, 110, 70); house(s, 60, 270, 120, 80, '#b5643f'); house(s, 600, 60, 120, 90, '#a8553a');
  tree(s, 620, 300, 20); tree(s, 680, 470, 18); tree(s, 200, 450, 18);
  // rode voorligger: tegen de middenlijn, linker richtingaanwijzer
  s.car(cx + 22, 330, 0, 'rood', null, { blink: 'L' });
  // blauwe auto erachter
  s.car(cx + 62, 520, 0, 'blauw', null);
  const zA = plek(s, cx - 72, 290, 62, 84, 'A');
  const zB = plek(s, cx + 56, 290, 62, 84, 'B');
  done(s, { blok: 'inhalen-regels', bron: ['PLAA-001'] }, { zones: [zA, zB] });
})();

// =====================================================================
// V03. Waar mag je inhalen? Drie situaties
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-les3v-inhalen-drie-situaties', 'Mag de blauwe auto hier inhalen?',
    'Drie bovenaanzichten naast elkaar, zonder verkeersborden. Telkens rijdt een blauwe auto met de linker richtingaanwijzer aan achter een vrachtwagen, op de rechterhelft van een weg met twee rijrichtingen. Situatie A: de vrachtwagen rijdt vlak voor een kruispunt van twee gewone straten zonder borden, verkeerslichten of haaientanden. Situatie B: een lange rechte weg met een onderbroken middenlijn door open velden. Situatie C: de weg maakt verderop een scherpe bocht naar links tussen dichte bomen, en de middenlijn is daar een doorlopende streep.', { w: W, h: H, bg: '#e9edf3' });
  const PW = 252, top = 20, bot = 580;
  const panel = (i, draw) => {
    const px = 10 + i * (PW + 12);
    s.add(`<clipPath id="pc${i}"><rect x="${px}" y="${top}" width="${PW}" height="${bot - top}" rx="12"/></clipPath>`);
    s.add(`<g clip-path="url(#pc${i})">`);
    s.rect(px, top, PW, bot - top, C.grass);
    draw(px, px + PW / 2);
    s.add('</g>');
    s.add(`<rect x="${px}" y="${top}" width="${PW}" height="${bot - top}" rx="12" fill="none" stroke="#c9d1de" stroke-width="3"/>`);
    kopLetter(s, px + 32, top + 34, 'ABC'[i]);
  };
  const lw = 55; // halve rijbaanbreedte
  const voertuigen = (cx, yTruck, yCar) => {
    s.truck(cx + 27, yTruck, 0, null, { cab: '#f08a2b' });
    s.car(cx + 27, yCar, 0, 'blauw', null, { blink: 'L' });
  };
  // A: kruispunt zonder borden (voorrang van rechts)
  panel(0, (px, cx) => {
    const yk = 170, hk = 100;
    s.rect(cx - lw, top, lw * 2, bot - top, C.road);
    s.rect(px, yk - hk / 2, PW, hk, C.road);
    dashV(s, cx, top, yk - hk / 2 - 6); dashV(s, cx, yk + hk / 2 + 6, bot);
    dashH(s, yk, px, cx - lw - 6); dashH(s, yk, cx + lw + 6, px + PW);
    house(s, px + 8, top + 2, 60, 60); house(s, px + PW - 68, top + 2, 60, 60, '#b5643f');
    house(s, px + 8, yk + hk / 2 + 14, 60, 70, '#a8553a'); house(s, px + PW - 68, yk + hk / 2 + 14, 60, 70);
    voertuigen(cx, 300, 450);
  });
  // B: lange rechte weg, onderbroken middenlijn
  panel(1, (px, cx) => {
    s.rect(cx - lw, top, lw * 2, bot - top, C.road);
    s.rect(cx - lw + 5, top, 3, bot - top, '#fff'); s.rect(cx + lw - 8, top, 3, bot - top, '#fff');
    dashV(s, cx, top, bot);
    for (let y = top + 10; y < bot; y += 34) { s.rect(px + 6, y, 50, 12, '#9cc77f'); s.rect(px + PW - 56, y + 14, 50, 12, '#9cc77f'); }
    voertuigen(cx, 300, 450);
  });
  // C: bocht naar links tussen bomen, doorlopende streep
  panel(2, (px, cx) => {
    const yb = 230; // begin van de bocht
    const d = `M ${cx} ${bot + 20} L ${cx} ${yb} Q ${cx} ${yb - 150} ${px - 40} ${yb - 160}`;
    s.add(`<path d="${d}" fill="none" stroke="${C.road}" stroke-width="${lw * 2}"/>`);
    s.add(`<path d="${d}" fill="none" stroke="#fff" stroke-width="5"/>`);
    // bomen in de binnenbocht en buitenbocht
    [[px + 20, 150], [px + 50, 175], [px + 28, 205], [px + 60, 230], [px + 20, 255], [px + 45, 290], [px + 75, 205], [px + 90, 250]].forEach(([x, y]) => tree(s, x, y, 17));
    [[px + 215, 120], [px + 235, 160], [px + 200, 40], [px + 240, 70], [px + 160, 40], [px + 228, 240]].forEach(([x, y]) => tree(s, x, y, 17));
    voertuigen(cx, 340, 490);
  });
  done(s, { blok: 'inhaalverbod', bron: ['PLAA-001'] });
})();

// =====================================================================
// V04. Links afslaan op een weg met twee rijrichtingen: waar stel je je op?
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-les3v-links-afslaan-plaats', 'Links afslaan: waar stel je je op?',
    'Bovenaanzicht van een weg met twee rijrichtingen en een onderbroken middenlijn. Links komt een zijstraat uit. Onderaan rijdt een blauwe auto naar boven met de linker richtingaanwijzer aan. Bovenaan komt een rode tegenligger naar beneden. Vlak voor de zijstraat zijn drie plaatsen aangeduid: plaats A tegen de rechterrand, plaats B rechts naast de middenlijn en plaats C links van de middenlijn.', { w: W, h: H });
  gras(s, W, H);
  const L = 260, R = 540, cx = 400;
  s.rect(L, 0, R - L, H, C.road);
  s.rect(0, 110, L, 120, C.road);
  s.rect(L + 6, 0, 4, 110, '#fff'); s.rect(L + 6, 230, 4, H - 230, '#fff'); s.rect(R - 10, 0, 4, H, '#fff');
  dashV(s, cx, 0, 110); dashV(s, cx, 230, H); dashH(s, 170, 0, L - 6);
  house(s, 20, 10, 120, 75); house(s, 30, 270, 130, 85, '#b5643f'); house(s, 610, 40, 130, 90, '#a8553a'); house(s, 620, 330, 120, 90);
  tree(s, 220, 450, 18); tree(s, 640, 520, 18);
  s.car(cx - 60, 60, 180, 'rood', null);
  s.car(cx + 70, 530, 0, 'blauw', null, { blink: 'L' });
  const y = 270, h = 92, w = 52;
  const zA = plek(s, R - 12 - w, y, w, h, 'A');
  const zB = plek(s, cx + 6, y, w, h, 'B');
  const zC = plek(s, cx - 6 - w, y, w, h, 'C');
  done(s, { blok: 'richting-wijzigen-afslaan', bron: ['PLAA-001'] }, { zones: [zA, zB, zC] });
})();

// =====================================================================
// V05. Reddingsstrook bij twee rijstroken: vier tekeningen
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-les3v-reddingsstrook-twee', 'File op twee rijstroken: welke tekening klopt?',
    'Vier bovenaanzichten naast elkaar van dezelfde weg met twee rijstroken naar boven en rechts een pechstrook. Op elke tekening staat file: twee rijen van drie auto’s. Tekening A: de linkse rij rijdt in het midden van de linkse rijstrook, de rechtse rij rijdt op de pechstrook. Tekening B: beide rijen rijden in het midden van hun rijstrook. Tekening C: de linkse rij rijdt uiterst links, de rechtse rij uiterst rechts op de rechtse rijstrook. Tekening D: beide rijen rijden uiterst rechts op hun rijstrook, zodat links langs de rand ruimte vrijkomt.', { w: W, h: H, bg: '#e9edf3' });
  const PW = 190, top = 20, bot = 580;
  const lw = 72, pw = 36;
  // x-posities (t.o.v. de linkerrand van de rijbaan) van de linkse en de rechtse rij
  const conf = [[lw / 2, 2 * lw + pw / 2], [lw / 2, lw * 1.5], [24, 2 * lw - 24], [lw - 24, 2 * lw - 24]];
  const kl = [['rood', 'grijs', 'geel'], ['groen', 'wit', 'paars']];
  conf.forEach(([xl, xr], i) => {
    const px = 8 + i * (PW + 8);
    s.rect(px, top, PW, bot - top, C.grass, 'rx="12"');
    const x0 = px + 6;
    s.rect(x0 + 2 * lw, top + 4, pw, bot - top - 8, C.road2);
    s.rect(x0 + 2 * lw + pw, top + 4, 3, bot - top - 8, C.rail);
    snelweg(s, x0, top + 4, bot - 4, 2, lw);
    [150, 300, 450].forEach((y, j) => { s.car(x0 + xl, y + 40, 0, kl[0][j], null, { brake: true }); s.car(x0 + xr, y + 20, 0, kl[1][j], null, { brake: true }); });
    s.add(`<rect x="${px}" y="${top}" width="${PW}" height="${bot - top}" rx="12" fill="none" stroke="#c9d1de" stroke-width="3"/>`);
    kopLetter(s, px + PW - 24, top + 34, 'ABCD'[i]);
  });
  done(s, { blok: 'plaats-reddingsstrook-file', bron: ['PLAA-001'] });
})();

// =====================================================================
// V06. Reddingsstrook bij drie rijstroken: waar komt de vrije strook?
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-les3v-reddingsstrook-drie', 'File op drie rijstroken',
    'Bovenaanzicht van een autosnelweg met drie rijstroken naar boven, links een middenberm met vangrail en rechts een pechstrook met vangrail. Er staat file: op elke rijstrook staat een rij auto’s met remlichten aan, telkens in het midden van de rijstrook. Drie plaatsen zijn aangeduid: A tussen de linkse en de middelste rijstrook, B tussen de middelste en de rechtse rijstrook, en C op de pechstrook.', { w: W, h: H });
  gras(s, W, H);
  const x0 = 170, lw = 120, pw = 86;
  s.rect(x0 - 50, 0, 40, H, '#7fa866');
  s.rect(x0 - 14, 0, 6, H, C.rail);
  snelweg(s, x0, 0, H, 3, lw);
  pechstrook(s, x0 + 3 * lw, 0, H, pw);
  const kl = ['rood', 'blauw', 'geel', 'groen', 'paars', 'oranje', 'wit', 'grijs'];
  for (let r = 0; r < 3; r++) for (let j = 0; j < 4; j++) s.car(x0 + lw / 2 + r * lw, 130 + j * 125 + (r % 2) * 30, 0, kl[(r * 3 + j) % kl.length], null, { brake: true });
  const zt = 56, zh = H - zt - 20;
  const zA = plek(s, x0 + lw - 22, zt, 44, zh, 'A', { by: zt + 26, fo: 0.08 });
  const zB = plek(s, x0 + 2 * lw - 22, zt, 44, zh, 'B', { by: zt + 26, fo: 0.08 });
  const zC = plek(s, x0 + 3 * lw + 8, zt, pw - 16, zh, 'C', { by: zt + 26, fo: 0.08 });
  done(s, { blok: 'snelweg-pechstrook-reddingsstrook', bron: ['SNWG-001', 'SNWG-002'] }, { zones: [zA, zB, zC] });
})();

// =====================================================================
// V07. Ritsen: de linkse en de rechtse rijstrook zijn versperd
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-les3v-ritsen-twee-versperd', 'Twee rijstroken versperd: wie voegt eerst in?',
    'Bovenaanzicht van een weg met drie rijstroken naar boven. Bovenaan zijn de linkse en de rechtse rijstrook versperd door rood-witte werfafsluitingen met kegels; alleen de middelste rijstrook loopt door. Het verkeer staat bijna stil. Auto 1 staat op de linkse rijstrook vlak voor de versperring, auto 2 op de rechtse rijstrook vlak voor de versperring. Auto 3 staat op de middelste rijstrook, net achter de plaats waar de rijstroken samenkomen. Achter hen staan nog meer auto’s.', { w: W, h: H });
  gras(s, W, H);
  const x0 = 220, lw = 120, cx = x0 + 1.5 * lw;
  snelweg(s, x0, 0, H, 3, lw);
  // versperringen bovenaan op de linkse en de rechtse rijstrook (schuin naar de middelste)
  s.add(`<path d="M ${x0 + 8} 210 L ${x0 + lw - 4} 120 L ${x0 + lw - 4} 0 L ${x0 + 8} 0 Z" fill="#b9bdc4"/>`);
  s.add(`<path d="M ${x0 + 3 * lw - 8} 210 L ${x0 + 2 * lw + 4} 120 L ${x0 + 2 * lw + 4} 0 L ${x0 + 3 * lw - 8} 0 Z" fill="#b9bdc4"/>`);
  // werfafsluiting: afwisselend rode en witte stukken langs een schuine lijn
  const afsluiting = (xa, ya, xb, yb) => {
    s.line(xa, ya, xb, yb, INK, 18, 'stroke-linecap="round"');
    const n = 9;
    for (let i = 0; i < n; i++) {
      const t1 = i / n, t2 = (i + 1) / n;
      s.line(xa + (xb - xa) * t1, ya + (yb - ya) * t1, xa + (xb - xa) * t2, ya + (yb - ya) * t2, i % 2 ? '#ffffff' : C.red, 13);
    }
  };
  afsluiting(x0 + 10, 208, x0 + lw - 6, 122);
  afsluiting(x0 + 3 * lw - 10, 208, x0 + 2 * lw + 6, 122);
  for (let y = 100; y > 0; y -= 34) { kegel(s, x0 + lw - 12, y); kegel(s, x0 + 2 * lw + 12, y); }
  // auto's: middelste rij loopt door
  s.car(cx, 70, 0, 'grijs', null, { brake: true });
  s.car(x0 + lw / 2, 268, 0, 'blauw', 1, { brake: true });
  s.car(x0 + 2.5 * lw, 268, 0, 'rood', 2, { brake: true });
  s.car(cx, 210, 0, 'wit', null, { brake: true });
  s.car(cx, 330, 0, 'groen', 3, { brake: true });
  s.car(x0 + lw / 2, 390, 0, 'paars', null, { brake: true });
  s.car(x0 + 2.5 * lw, 395, 0, 'oranje', null, { brake: true });
  s.car(cx, 450, 0, 'geel', null, { brake: true });
  s.car(x0 + lw / 2, 510, 0, 'wit', null, { brake: true });
  s.car(x0 + 2.5 * lw, 520, 0, 'grijs', null, { brake: true });
  s.car(cx, 565, 0, 'rood', null, { brake: true });
  done(s, { blok: 'ritsen', bron: ['PLAA-001', 'PLAA-004'] }, {
    voertuigen: [veh(s, 1, 'auto 1 (linkse rijstrook)', x0 + lw / 2, 268), veh(s, 2, 'auto 2 (rechtse rijstrook)', x0 + 2.5 * lw, 268), veh(s, 3, 'auto 3 (middelste rijstrook)', cx, 330)]
  });
})();

// =====================================================================
// V08. Even stilstaan: waar mag het niet? (zebrapad, kruispunt, gele streep)
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-les3v-stilstaan-plaatsen', 'Even stoppen om iemand te laten uitstappen',
    'Bovenaanzicht van een straat in de bebouwde kom met trottoirs, niet op schaal. Het verkeer onderaan rijdt van links naar rechts. Onderaan komt een zijstraat uit en rechts ligt een zebrapad. Op een deel van de rand onderaan staat een gele onderbroken streep. Langs de rand onderaan zijn vier plaatsen aangeduid, van links naar rechts: plaats 1 ligt 3 meter voor de rand van de zijstraat, plaats 2 langs de gele onderbroken streep, ruim 10 meter van de zijstraat, plaats 3 midden in de straat, ver van de zijstraat en van het zebrapad, en plaats 4 ligt 3 meter voor het zebrapad.', { w: W, h: H });
  s.rect(0, 0, W, H, '#d9d4c7');
  // huizen boven en onder
  for (let x = 0; x < W; x += 130) house(s, x + 8, 30, 112, 100, x % 260 ? '#b5643f' : '#c8553d');
  const rt = 200, rb = 380, mid = (rt + rb) / 2;
  const sw0 = 130, sw1 = 210; // zijstraat onderaan
  s.rect(0, rt - 40, W, 40, C.sidewalk); s.rect(0, rb, W, 40, C.sidewalk);
  s.rect(0, rt, W, rb - rt, C.road);
  s.rect(sw0, rb, sw1 - sw0, H - rb, C.road);
  [[0, 120], [250, 360], [430, 600], [620, 800]].forEach(([a, b]) => house(s, a + 6, 440, b - a - 12, 120, '#a8553a'));
  dashH(s, mid, 0, W);
  // zebrapad
  const zx = 715;
  s.zebra(zx, rt + 6, 60, rb - rt - 12, 'v');
  // gele onderbroken streep langs de rand onderaan
  s.add(`<line x1="275" y1="${rb - 4}" x2="440" y2="${rb - 4}" stroke="${C.yellow}" stroke-width="6" stroke-dasharray="18 12"/>`);
  // maatlijnen (3 m) op het trottoir
  const maat = (x1, x2, y) => { s.line(x1, y, x2, y, INK, 3); s.line(x1, y - 8, x1, y + 8, INK, 3); s.line(x2, y - 8, x2, y + 8, INK, 3); };
  const ph = 44, py = rb - ph - 8, pwid = 74;
  const z1 = plek(s, sw0 - 32 - pwid, py, pwid, ph, '1', { r: 15 });
  const z2 = plek(s, 320, py, pwid, ph, '2', { r: 15 });
  const z3 = plek(s, 505, py, pwid, ph, '3', { r: 15 });
  const z4 = plek(s, zx - 32 - pwid, py, pwid, ph, '4', { r: 15 });
  maat(sw0 - 32, sw0, rb + 20); s.label(sw0 - 16, rb + 58, '3 m', { size: 17 });
  maat(zx - 32, zx, rb + 20); s.label(zx - 16, rb + 58, '3 m', { size: 17 });
  // rijrichting
  s.arrow(250, mid + 45, 300, mid + 45, '#fff', 5);
  s.arrow(560, mid - 45, 510, mid - 45, '#fff', 5);
  s.car(640, mid - 45, 270, 'grijs', null);
  done(s, { blok: 'stilstaan-parkeerverbod-plaatsen', bron: ['PLAA-001'] }, { zones: [z1, z2, z3, z4] });
})();

// =====================================================================
// V09. Parkeren op een rijbaan met een middenstreep
(function () {
  const W = 800, H = 520;
  const s = new Svg('schema-les3v-parkeren-middenstreep', 'Een straat met een middenstreep',
    'Bovenaanzicht van een straat in de bebouwde kom met huizen en trottoirs aan beide kanten. De rijbaan heeft verkeer in twee richtingen en een witte onderbroken streep in het midden. Er staan geen verkeersborden en er zijn geen parkeervakken of berm. Een blauwe auto rijdt rechts, van links naar rechts.', { w: W, h: H });
  s.rect(0, 0, W, H, '#d9d4c7');
  for (let x = 0; x < W; x += 160) { house(s, x + 10, 20, 140, 110, x % 320 ? '#b5643f' : '#c8553d'); house(s, x + 10, 390, 140, 110, x % 320 ? '#a8553a' : '#c8553d'); }
  const rt = 190, rb = 330;
  s.rect(0, rt - 44, W, 44, C.sidewalk); s.rect(0, rb, W, 44, C.sidewalk);
  for (let x = 0; x < W; x += 40) { s.line(x, rt - 44, x, rt, '#b4b4ae', 1.5); s.line(x, rb, x, rb + 44, '#b4b4ae', 1.5); }
  s.rect(0, rt, W, rb - rt, C.road);
  s.rect(0, rt - 2, W, 4, '#8d8d88'); s.rect(0, rb - 2, W, 4, '#8d8d88');
  dashH(s, (rt + rb) / 2, 0, W);
  s.car(300, rb - 36, 90, 'blauw', null);
  s.arrow(345, rb - 36, 395, rb - 36, '#fff', 5);
  s.car(620, rt + 36, 270, 'rood', null);
  done(s, { blok: 'parkeren-plaats-en-manier', bron: ['PLAA-001'] });
})();

// =====================================================================
// V10. Autosnelweg met drie rijstroken: wie rijdt waar?
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-les3v-snelweg-drie-rijstroken', 'Autosnelweg met drie rijstroken',
    'Bovenaanzicht van een autosnelweg met drie rijstroken naar boven, links een middenberm en rechts een pechstrook. Er staan geen borden of pijlen. Voertuig 1, een personenauto, rijdt op de linkse rijstrook en haalt een grijze auto op de middelste rijstrook in. Voertuig 2, een autocar (touringbus), rijdt op de linkse rijstrook. Voertuig 3, een vrachtwagen, rijdt op de rechtse rijstrook. Voertuig 4, een personenauto, rijdt op de middelste rijstrook en haalt de vrachtwagen in.', { w: W, h: H });
  gras(s, W, H);
  const x0 = 180, lw = 120, pw = 86;
  s.rect(x0 - 50, 0, 40, H, '#7fa866'); s.rect(x0 - 14, 0, 6, H, C.rail);
  snelweg(s, x0, 0, H, 3, lw);
  pechstrook(s, x0 + 3 * lw, 0, H, pw);
  const xl = x0 + lw / 2, xm = x0 + 1.5 * lw, xr = x0 + 2.5 * lw;
  s.car(xl, 110, 0, 'blauw', 1);
  s.car(xm, 150, 0, 'grijs', null);
  s.bus(xl, 330, 0, 2, { color: '#e8e8ec' });
  s.truck(xr, 470, 0, 3, { cab: '#2f6fd6' });
  s.car(xm, 460, 0, 'rood', 4);
  done(s, { blok: 'snelweg-rijstroken-inhalen', bron: ['SNWG-001', 'SNWG-002'] }, {
    voertuigen: [veh(s, 1, 'personenauto (linkse rijstrook)', xl, 110), veh(s, 2, 'autocar (touringbus) (linkse rijstrook)', xl, 330),
      veh(s, 3, 'vrachtwagen (rechtse rijstrook)', xr, 480), veh(s, 4, 'personenauto (middelste rijstrook)', xm, 460)]
  });
})();

// =====================================================================
// V11. Afrit gemist: drie routes
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-les3v-afrit-gemist', 'De afrit gemist',
    'Bovenaanzicht van een autosnelweg. Rechts rijdt het verkeer naar boven op twee rijstroken met een pechstrook; links, achter een middenberm, rijdt het verkeer naar beneden. Onderaan rechts draait een afrit weg naar rechts. Een blauwe auto rijdt op de rechtse rijstrook al voorbij die afrit. Drie gestippelde routes vertrekken bij de auto. Route A gaat achteruit over de pechstrook terug naar de afrit. Route B gaat rechtdoor verder op de autosnelweg. Route C gaat naar links door een opening in de middenberm naar de andere rijbaan.', { w: W, h: H });
  gras(s, W, H);
  const xo = 30, lwo = 80; // andere rijbaan (naar beneden)
  snelweg(s, xo, 0, H, 2, lwo);
  const mb0 = xo + 2 * lwo, mb1 = mb0 + 60; // middenberm
  s.rect(mb0, 0, mb1 - mb0, H, '#7fa866');
  const g0 = 200, g1 = 270; // opening in de middenberm
  s.rect(mb0, g0, mb1 - mb0, g1 - g0, C.road2);
  s.rect(mb0 + 8, 0, 5, g0, C.rail); s.rect(mb1 - 13, 0, 5, g0, C.rail);
  s.rect(mb0 + 8, g1, 5, H - g1, C.rail); s.rect(mb1 - 13, g1, 5, H - g1, C.rail);
  const x0 = mb1, lw = 110, pw = 70;
  // afrit (onderaan rechts)
  const ax = x0 + 2 * lw + pw;
  s.add(`<path d="M ${ax - 6} ${H} L ${ax - 6} 520 C ${ax + 10} 470 ${ax + 90} 430 ${W} 400 L ${W} 500 C ${ax + 130} 515 ${ax + 90} 560 ${ax + 80} ${H} Z" fill="${C.road}"/>`);
  snelweg(s, x0, 0, H, 2, lw);
  s.rect(x0 + 2 * lw, 0, pw, H, C.road2);
  s.rect(ax + 4, 0, 6, 500, C.rail);
  // auto voorbij de afrit
  const cx = x0 + 1.5 * lw, cy = 330;
  s.car(cx, cy, 0, 'blauw', null);
  const col = INK;
  s.route(`M ${cx + 10} ${cy + 36} C ${cx + 30} ${cy + 80} ${x0 + 2 * lw + pw / 2} ${cy + 70} ${x0 + 2 * lw + pw / 2} ${cy + 130} L ${x0 + 2 * lw + pw / 2} ${cy + 170} C ${x0 + 2 * lw + pw / 2 + 10} ${cy + 200} ${ax + 60} ${cy + 175} ${ax + 120} ${cy + 140}`, col);
  s.route(`M ${cx} ${cy - 40} L ${cx} 70`, col);
  s.route(`M ${cx - 12} ${cy - 36} C ${cx - 30} ${g1 + 20} ${mb1 + 20} ${(g0 + g1) / 2} ${mb0 - 10} ${(g0 + g1) / 2} C ${xo + 1.5 * lwo} ${(g0 + g1) / 2 + 10} ${xo + 1.5 * lwo} ${g1 + 40} ${xo + 1.5 * lwo} ${g1 + 120}`, col);
  s.badge(ax + 150, cy + 126, 'A', { r: 18 });
  s.badge(cx + 34, 70, 'B', { r: 18 });
  s.badge(xo + 1.5 * lwo + 34, g1 + 130, 'C', { r: 18 });
  done(s, { blok: 'snelweg-op-en-afrit', bron: ['SNWG-001'] });
})();

// =====================================================================
// V12. Pech op de autosnelweg: waar komt de gevarendriehoek?
(function () {
  const W = 800, H = 600;
  const s = new Svg('schema-les3v-gevarendriehoek', 'Pech op de autosnelweg: de gevarendriehoek',
    'Bovenaanzicht van een autosnelweg met twee rijstroken naar boven, rechts een pechstrook en een vangrail; niet op schaal. Bovenaan staat een rode auto met pech op de pechstrook, met alle richtingaanwijzers aan. Twee mensen met een fluohesje staan achter de vangrail. Achter de auto zijn op de pechstrook drie plaatsen aangeduid: plaats A op 10 meter, plaats B op 30 meter en plaats C op 100 meter achter de auto.', { w: W, h: H });
  gras(s, W, H);
  const x0 = 170, lw = 115, pw = 96;
  snelweg(s, x0, 0, H, 2, lw);
  pechstrook(s, x0 + 2 * lw, 0, H, pw);
  s.arrow(x0 + lw / 2, 560, x0 + lw / 2, 480, '#fff', 6);
  s.arrow(x0 + 1.5 * lw, 560, x0 + 1.5 * lw, 480, '#fff', 6);
  const px = x0 + 2 * lw + pw / 2;
  s.car(px, 80, 0, 'rood', null, { blink: 'W' });
  const persoon = (x, y) => { s.add(`<ellipse cx="${x}" cy="${y}" rx="17" ry="10" fill="#d9f20f" stroke="${INK}" stroke-width="2"/>`); s.circle(x, y, 8, '#f1c9a5', `stroke="${INK}" stroke-width="1.5"`); };
  persoon(x0 + 2 * lw + pw + 60, 70); persoon(x0 + 2 * lw + pw + 100, 105);
  const zs = [];
  [[160, 'A', '10 m'], [290, 'B', '30 m'], [500, 'C', '100 m']].forEach(([y, l, m]) => {
    zs.push(plek(s, px - 38, y - 38, 76, 76, l, { r: 17 }));
    s.label(x0 + 2 * lw + pw + 100, y + 7, m + ' achter\nde auto', { size: 18, stroke: INK });
  });
  // maatlijn langs de vangrail
  s.line(x0 + 2 * lw + pw + 36, 112, x0 + 2 * lw + pw + 36, 500, INK, 3, 'stroke-dasharray="4 6"');
  done(s, { blok: 'snelweg-pech', bron: ['ONGE-001', 'SNWG-001'] }, { zones: zs });
})();

// ---------- registratie ----------
const idx = REG.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-les3-visueel.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + " oefenschema's (les 3, visueel) geschreven");
