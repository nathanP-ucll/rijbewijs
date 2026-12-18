'use strict';
// Examenbeelden voor het thema 'parkeren' (stilstaan en parkeren, met de nadruk op bermen:
// gelijkgrondse en verhoogde berm, sloot, trottoir, fietspad, afstanden, verboden plaatsen).
// Genereert site/img/schemas/schema-ex-parkeren-*.svg en data/schemas-extra-examen-parkeren.json.
// Gebruik: node scripts/schemas/examen-parkeren.js
// Stijl: zoals op het theorie-examen, meestal vanuit de bestuurdersplaats (zicht door de voorruit, met
// motorkap en dashboard onderaan). Rechts rijdend verkeer (Belgie). Geen tekst die het antwoord verraadt,
// geen bordcodes of artikelnummers in zichtbare tekst. Elke SVG heeft <title> + <desc>.
// De basishelpers (perspectief, voertuigen, straat) zijn overgenomen uit examen-weg.js.
const fs = require('fs');
const path = require('path');
const lib = require('./lib');
const { Svg, C, f, ROOT } = lib;

const INK = C.ink;
const W = 800, H = 560;
const REG = [];
function done(s, blok, bron, extra = {}) {
  const e = s.finish({ theorieblok: blok, bronnen: bron, type: 'oefening', ...extra });
  REG.push(e);
  return e;
}
function nieuw(naam, titel, desc, bg = '#b9d3e9') {
  return new Svg('schema-ex-parkeren-' + naam, titel, desc, { w: W, h: H, bg });
}

// ---------- perspectief (camera op 1,25 m hoogte, X = zijwaarts in m, Z = vooruit in m, Y = hoogte) ----------
function cam(o = {}) {
  const hor = o.hor == null ? 240 : o.hor, vx = o.vx == null ? 400 : o.vx, F = o.F || 650, h = o.h || 1.25;
  return { hor, vx, F, h, p: (X, Z, Y = 0) => [vx + (F * X) / Z, hor + (F * (h - Y)) / Z], k: (Z) => F / Z };
}
const pts = (arr) => arr.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
function poly(s, arr, fill, extra = '') { s.add(`<polygon points="${pts(arr)}" fill="${fill}" ${extra}/>`); }
// vlak op de grond
function grond(s, c, X1, X2, Z1, Z2, fill, extra = '') { if (Z1 <= 3) Z1 = 1.1; poly(s, [c.p(X1, Z1), c.p(X2, Z1), c.p(X2, Z2), c.p(X1, Z2)], fill, extra); }
// verticaal vlak evenwijdig met de weg (muur, gevel, vangrail)
function muur(s, c, X, Z1, Z2, Y1, Y2, fill, extra = '') { poly(s, [c.p(X, Z1, Y1), c.p(X, Z2, Y1), c.p(X, Z2, Y2), c.p(X, Z1, Y2)], fill, extra); }
// vlak dwars op de weg (gevel vooraan, poort)
function front(s, c, X1, X2, Z, Y1, Y2, fill, extra = '') { poly(s, [c.p(X1, Z, Y1), c.p(X2, Z, Y1), c.p(X2, Z, Y2), c.p(X1, Z, Y2)], fill, extra); }
function streep(s, c, X, Z1 = 3, Z2 = 400, b = 0.15, col = '#fff') { grond(s, c, X - b / 2, X + b / 2, Z1, Z2, col); }
function onderbroken(s, c, X, o = {}) {
  const d = o.d || 3, g = o.g || 9, b = o.b || 0.15, col = o.col || '#fff';
  for (let Z = o.z0 || 1.1; Z < (o.z1 || 220); Z += d + g) grond(s, c, X - b / 2, X + b / 2, Z, Z + d, col);
}
function lucht(s, c, top = '#9fc3e6', bot = '#dbe8f3') {
  s.defs.push(`<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient>`);
  s.rect(0, 0, W, c.hor + 2, 'url(#sky)');
}
function land(s, c, col = '#8bb86d') { s.rect(0, c.hor, W, H - c.hor, col); }
function boom(s, c, X, Z, hgt = 7, dark = false) {
  const k = c.k(Z), [x, y] = c.p(X, Z);
  s.rect(x - 0.18 * k, y - hgt * 0.45 * k, 0.36 * k, hgt * 0.45 * k, '#6b4e33');
  s.circle(x, y - hgt * 0.62 * k, f(hgt * 0.3 * k), dark ? '#24452c' : '#4f8f45', `stroke="${dark ? '#1a321f' : '#3d7337'}" stroke-width="${f(Math.max(1, 0.05 * k))}"`);
  s.circle(x - hgt * 0.08 * k, y - hgt * 0.7 * k, f(hgt * 0.14 * k), dark ? '#2c5235' : '#62a957');
}
function paal(s, c, X, Z, hgt = 1) { // reflectorpaaltje
  const k = c.k(Z), [x, y] = c.p(X, Z);
  s.rect(x - 0.06 * k, y - hgt * k, 0.12 * k, hgt * k, '#f4f4f0', `stroke="${INK}" stroke-width="${f(Math.max(0.4, 0.01 * k))}"`);
  s.rect(x - 0.06 * k, y - hgt * 0.85 * k, 0.12 * k, hgt * 0.15 * k, '#d63a3a');
}
// bord op een paal; code = bestand in site/img/borden
function bord(s, c, code, X, Z, size = 0.8, poleH = 2.1) {
  const k = c.k(Z), [x, y] = c.p(X, Z);
  s.rect(x - 0.05 * k, y - poleH * k, 0.1 * k, poleH * k, '#8d949e');
  s.sign(code, x, y - (poleH + size / 2) * k, f(size * k), { pole: false });
}
// zelfgetekend blauw wegwijsbord (afrit)
function afritBord(s, c, X, Z, tekst) {
  const k = c.k(Z), [x, y] = c.p(X, Z);
  const w = 2.6 * k, h = 1.6 * k, top = y - 3.6 * k;
  s.rect(x - 0.06 * k, top + h, 0.12 * k, 3.6 * k - h, '#8d949e');
  s.rect(x + 0.6 * k, top + h, 0.12 * k, 3.6 * k - h, '#8d949e');
  s.rect(x - 0.4 * k, top, w, h, '#1f4fa8', `rx="${f(0.12 * k)}" stroke="#fff" stroke-width="${f(0.06 * k)}"`);
  const ax = x + 0.2 * k, ay = top + h * 0.75;
  s.add(`<path d="M ${f(ax)} ${f(ay)} L ${f(ax + 0.6 * k)} ${f(ay - 0.6 * k)}" stroke="#fff" stroke-width="${f(0.14 * k)}" stroke-linecap="round"/>`);
  s.add(`<polygon points="${pts([[ax + 0.75 * k, ay - 0.75 * k], [ax + 0.3 * k, ay - 0.68 * k], [ax + 0.68 * k, ay - 0.3 * k]])}" fill="#fff"/>`);
  if (tekst) s.text(x + 1.35 * k, top + h * 0.62, tekst, { size: f(0.42 * k), fill: '#fff', weight: 700 });
}

// ---------- voertuigen en mensen ----------
function schaduw(s, x, y, w, k) { s.add(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w * 0.6)}" ry="${f(0.18 * k)}" fill="#000" opacity=".25"/>`); }
// auto van achteren
function autoAchter(s, c, X, Z, col = '#c8ccd2', o = {}) {
  const k = c.k(Z), [x, y] = c.p(X, Z), w = 1.8 * k, h = 1.45 * k;
  schaduw(s, x, y, w, k);
  s.rect(x - w * 0.46, y - 0.25 * k, 0.32 * k, 0.25 * k, '#15181e');
  s.rect(x + w * 0.46 - 0.32 * k, y - 0.25 * k, 0.32 * k, 0.25 * k, '#15181e');
  s.add(`<path d="M ${f(x - w / 2)} ${f(y - 0.2 * k)} L ${f(x - w / 2)} ${f(y - 0.85 * k)} Q ${f(x - w * 0.42)} ${f(y - h)} ${f(x - w * 0.25)} ${f(y - h)} L ${f(x + w * 0.25)} ${f(y - h)} Q ${f(x + w * 0.42)} ${f(y - h)} ${f(x + w / 2)} ${f(y - 0.85 * k)} L ${f(x + w / 2)} ${f(y - 0.2 * k)} Z" fill="${col}" stroke="${INK}" stroke-width="${f(Math.max(0.6, 0.025 * k))}"/>`);
  s.add(`<path d="M ${f(x - w * 0.4)} ${f(y - 0.88 * k)} Q ${f(x - w * 0.36)} ${f(y - h * 0.93)} ${f(x - w * 0.22)} ${f(y - h * 0.93)} L ${f(x + w * 0.22)} ${f(y - h * 0.93)} Q ${f(x + w * 0.36)} ${f(y - h * 0.93)} ${f(x + w * 0.4)} ${f(y - 0.88 * k)} Z" fill="#2c3542"/>`);
  const lc = o.rem ? '#ff2a2a' : '#b3262a';
  s.rect(x - w * 0.48, y - 0.72 * k, 0.36 * k, 0.16 * k, lc, `rx="${f(0.03 * k)}"`);
  s.rect(x + w * 0.48 - 0.36 * k, y - 0.72 * k, 0.36 * k, 0.16 * k, lc, `rx="${f(0.03 * k)}"`);
  if (o.rem) [-1, 1].forEach((d) => s.circle(x + d * (w * 0.48 - 0.18 * k), y - 0.64 * k, f(0.32 * k), '#ff3b3b', 'opacity=".25"'));
  s.rect(x - 0.26 * k, y - 0.52 * k, 0.52 * k, 0.12 * k, '#f3f3f0', `stroke="${INK}" stroke-width="${f(Math.max(0.3, 0.01 * k))}"`);
  const knip = (d) => { const cx = x + d * (w * 0.48 - 0.06 * k); s.circle(cx, y - 0.6 * k, f(0.09 * k), '#ffa000'); s.circle(cx, y - 0.6 * k, f(0.3 * k), '#ffb400', 'opacity=".35"'); };
  if (o.links) knip(-1);
  if (o.rechts) knip(1);
}
// auto van voren (tegenligger)
function autoVoor(s, c, X, Z, col = '#d8d8d8', o = {}) {
  const k = c.k(Z), [x, y] = c.p(X, Z), w = 1.8 * k, h = 1.45 * k;
  schaduw(s, x, y, w, k);
  s.add(`<path d="M ${f(x - w / 2)} ${f(y - 0.2 * k)} L ${f(x - w / 2)} ${f(y - 0.8 * k)} L ${f(x - w * 0.33)} ${f(y - h)} L ${f(x + w * 0.33)} ${f(y - h)} L ${f(x + w / 2)} ${f(y - 0.8 * k)} L ${f(x + w / 2)} ${f(y - 0.2 * k)} Z" fill="${col}" stroke="${INK}" stroke-width="${f(Math.max(0.6, 0.025 * k))}"/>`);
  s.add(`<polygon points="${pts([[x - w * 0.38, y - 0.85 * k], [x - w * 0.29, y - h * 0.94], [x + w * 0.29, y - h * 0.94], [x + w * 0.38, y - 0.85 * k]])}" fill="#2c3542"/>`);
  s.rect(x - w * 0.47, y - 0.62 * k, 0.4 * k, 0.15 * k, o.nacht ? '#fffbe0' : '#f2f2e6', `rx="${f(0.04 * k)}"`);
  s.rect(x + w * 0.47 - 0.4 * k, y - 0.62 * k, 0.4 * k, 0.15 * k, o.nacht ? '#fffbe0' : '#f2f2e6', `rx="${f(0.04 * k)}"`);
  s.rect(x - w * 0.46, y - 0.22 * k, 0.3 * k, 0.22 * k, '#15181e'); s.rect(x + w * 0.46 - 0.3 * k, y - 0.22 * k, 0.3 * k, 0.22 * k, '#15181e');
  if (o.nacht) {
    [-1, 1].forEach((d) => {
      const cx = x + d * (w * 0.47 - 0.2 * k);
      s.circle(cx, y - 0.55 * k, f((o.groot ? 2.2 : 0.9) * k), 'url(#gloed)');
    });
    if (o.groot) {
      [-1, 1].forEach((d) => {
        const cx = x + d * (w * 0.47 - 0.2 * k), cy = y - 0.55 * k;
        for (let a = 0; a < 360; a += 30) {
          const r1 = 0.5 * k, r2 = 3.2 * k, rad = (a * Math.PI) / 180;
          s.line(cx + r1 * Math.cos(rad), cy + r1 * Math.sin(rad), cx + r2 * Math.cos(rad), cy + r2 * Math.sin(rad), '#fff8d0', f(Math.max(1, 0.05 * k)), 'opacity=".55" stroke-linecap="round"');
        }
      });
    }
  }
}
// vrachtwagen van achteren
function vrachtAchter(s, c, X, Z, o = {}) {
  const k = c.k(Z), [x, y] = c.p(X, Z), w = 2.5 * k, h = 3.8 * k;
  schaduw(s, x, y, w, k);
  s.rect(x - w * 0.42, y - 0.5 * k, 0.5 * k, 0.5 * k, '#15181e'); s.rect(x + w * 0.42 - 0.5 * k, y - 0.5 * k, 0.5 * k, 0.5 * k, '#15181e');
  s.rect(x - w / 2, y - h, w, h - 0.5 * k, o.col || '#eef0f2', `stroke="${INK}" stroke-width="${f(Math.max(0.7, 0.03 * k))}"`);
  s.line(x, y - h, x, y - 0.5 * k, '#9aa1aa', f(Math.max(0.6, 0.03 * k)));
  s.rect(x - w / 2, y - 0.62 * k, w, 0.14 * k, '#c9ced4', `stroke="${INK}" stroke-width="${f(Math.max(0.4, 0.015 * k))}"`);
  s.rect(x - w * 0.48, y - 0.9 * k, 0.4 * k, 0.18 * k, o.rem ? '#ff2a2a' : '#b3262a');
  s.rect(x + w * 0.48 - 0.4 * k, y - 0.9 * k, 0.4 * k, 0.18 * k, o.rem ? '#ff2a2a' : '#b3262a');
  // strepen van de afsluitstang
  for (let i = -2; i <= 2; i++) s.line(x + i * 0.45 * k, y - h * 0.95, x + i * 0.45 * k, y - h * 0.55, '#c3c8ce', f(Math.max(0.5, 0.02 * k)));
}
// tractor van achteren
function tractorAchter(s, c, X, Z) {
  const k = c.k(Z), [x, y] = c.p(X, Z);
  schaduw(s, x, y, 2.4 * k, k);
  s.rect(x - 0.75 * k, y - 2.7 * k, 1.5 * k, 1.5 * k, '#2f7d3a', `stroke="${INK}" stroke-width="${f(0.03 * k)}"`);
  s.rect(x - 0.62 * k, y - 2.6 * k, 1.24 * k, 1.1 * k, '#9fc2d6', 'opacity=".85"');
  s.rect(x - 0.8 * k, y - 2.8 * k, 1.6 * k, 0.14 * k, '#2a6a32');
  s.circle(x, y - 2.95 * k, f(0.12 * k), '#f08a1c');
  s.rect(x - 0.5 * k, y - 1.25 * k, 1.0 * k, 0.7 * k, '#2f7d3a', `stroke="${INK}" stroke-width="${f(0.03 * k)}"`);
  [-1, 1].forEach((d) => { s.rect(x + d * 0.95 * k - 0.32 * k, y - 1.6 * k, 0.64 * k, 1.6 * k, '#1d2026', `rx="${f(0.18 * k)}"`); });
  s.rect(x - 0.12 * k, y - 0.5 * k, 0.24 * k, 0.3 * k, '#555');
  s.rect(x - 0.6 * k, y - 1.0 * k, 0.2 * k, 0.12 * k, '#b3262a'); s.rect(x + 0.4 * k, y - 1.0 * k, 0.2 * k, 0.12 * k, '#b3262a');
}
// bromfiets of fiets van achteren
function tweewielerAchter(s, c, X, Z, o = {}) {
  const k = c.k(Z), [x, y] = c.p(X, Z);
  schaduw(s, x, y, 0.7 * k, k);
  s.rect(x - 0.05 * k, y - 0.7 * k, 0.1 * k, 0.7 * k, '#1d2026');
  if (o.brom) { s.rect(x - 0.22 * k, y - 0.95 * k, 0.44 * k, 0.4 * k, '#d9dde2', `stroke="${INK}" stroke-width="${f(0.02 * k)}"`); s.rect(x - 0.1 * k, y - 0.62 * k, 0.2 * k, 0.08 * k, '#b3262a'); }
  else s.rect(x - 0.08 * k, y - 0.62 * k, 0.16 * k, 0.07 * k, '#b3262a');
  s.add(`<path d="M ${f(x - 0.25 * k)} ${f(y - 0.9 * k)} Q ${f(x)} ${f(y - 1.0 * k)} ${f(x + 0.25 * k)} ${f(y - 0.9 * k)} L ${f(x + 0.22 * k)} ${f(y - 1.55 * k)} L ${f(x - 0.22 * k)} ${f(y - 1.55 * k)} Z" fill="${o.jas || '#2d4a8a'}"/>`);
  s.circle(x, y - 1.72 * k, f(0.17 * k), o.brom ? '#e9ecef' : '#5b3b25', `stroke="${INK}" stroke-width="${f(0.02 * k)}"`);
  if (o.brom) s.rect(x - 0.17 * k, y - 1.74 * k, 0.34 * k, 0.07 * k, '#2c3542');
}
function voetganger(s, c, X, Z, jas = '#b8574b') {
  const k = c.k(Z), [x, y] = c.p(X, Z);
  s.rect(x - 0.13 * k, y - 0.85 * k, 0.11 * k, 0.85 * k, '#2c3542'); s.rect(x + 0.02 * k, y - 0.85 * k, 0.11 * k, 0.85 * k, '#2c3542');
  s.rect(x - 0.22 * k, y - 1.5 * k, 0.44 * k, 0.7 * k, jas, `rx="${f(0.08 * k)}"`);
  s.circle(x, y - 1.64 * k, f(0.13 * k), '#f1c9a5', `stroke="${INK}" stroke-width="${f(0.015 * k)}"`);
}
// motorkap en dashboard; stuur links (Belgie)
function cockpit(s, o = {}) {
  const yk = H - 78;
  s.add(`<path d="M -10 ${H} L -10 ${yk + 18} Q 400 ${yk - 22} 810 ${yk + 18} L 810 ${H} Z" fill="${o.kap || '#33445f'}"/>`);
  s.add(`<path d="M -10 ${yk + 18} Q 400 ${yk - 22} 810 ${yk + 18}" fill="none" stroke="#ffffff" stroke-opacity=".18" stroke-width="3"/>`);
  s.rect(0, H - 34, W, 34, '#15181e');
  s.add(`<path d="M 92 ${H + 4} A 118 76 0 0 1 328 ${H + 4}" fill="none" stroke="#0b0d11" stroke-width="20"/>`);
  if (o.scherm) s.rect(360, H - 30, 80, 26, '#0b0d11', 'rx="4"');
}
// schermpje in het dashboard met tekst (uur, dag)
function dashTekst(s, tekst) {
  s.rect(560, H - 31, 170, 27, '#0b0d11', 'rx="5" stroke="#3a4250" stroke-width="2"');
  s.text(645, H - 11, tekst, { size: 17, fill: '#9fe3ff', weight: 700 });
}


// ---------- straat in de bebouwde kom ----------
function straat(s, c, o = {}) {
  const L = o.L == null ? -5.25 : o.L, R = o.R == null ? 1.75 : o.R, stoep = o.stoep || 2.2;
  lucht(s, c);
  s.rect(0, c.hor, W, H - c.hor, '#bfbcb4');
  grond(s, c, L, R, 3, 400, '#555b63');
  grond(s, c, L - stoep, L, 3, 400, '#c9c6be'); grond(s, c, R, R + stoep, 3, 400, '#c9c6be');
  streep(s, c, L, 3, 400, 0.12, '#9aa0a8'); streep(s, c, R, 3, 400, 0.12, '#9aa0a8');
  const kleuren = ['#b5643f', '#c8553d', '#a8553a', '#d9c6a5', '#8f6a50', '#c7b299'];
  const zij = o.zijstraten || [];
  zij.forEach((g) => {
    if (g.kant === 'L') { grond(s, c, -60, L, g.z1, g.z2, '#555b63'); front(s, c, -60, L - stoep, g.z2, 0, 9, '#b9a588', 'stroke="#5c3a28" stroke-width="1"'); }
    else { grond(s, c, R, 60, g.z1, g.z2, '#555b63'); front(s, c, R + stoep, 60, g.z2, 0, 9, '#b9a588', 'stroke="#5c3a28" stroke-width="1"'); }
  });
  const inGat = (kant, Z, len) => (o.gat && kant === o.gat.kant && Z + len > o.gat.z1 && Z < o.gat.z2) || zij.some((g) => g.kant === kant && Z + len > g.z1 && Z < g.z2);
  const gevels = (X, kant) => {
    let Z = o.z0 || 4, i = kant === 'R' ? 2 : 0;
    while (Z < 160) {
      let len = 6 + ((i * 7) % 4); const hg = 7 + ((i * 5) % 4);
      zij.forEach((g) => { if (g.kant === kant && Z < g.z1 && Z + len > g.z1) len = g.z1 - Z; if (g.kant === kant && Z >= g.z1 && Z < g.z2) len = g.z2 - Z; });
      if (!inGat(kant, Z, len)) {
        muur(s, c, X, Z, Z + len, 0, hg, kleuren[i % kleuren.length], `stroke="#5c3a28" stroke-width="1"`);
        for (let r = 0; r < 2; r++) for (let q = 0; q < 2; q++) if (1 + q * (len / 2) + 1.4 <= len) muur(s, c, X, Z + 1 + q * (len / 2), Z + 1 + q * (len / 2) + 1.4, 2.5 + r * 3, 4 + r * 3, '#cfe3f2');
      }
      Z += len; i++;
    }
  };
  if (o.voorGevels) o.voorGevels();
  gevels(L - stoep, 'L'); gevels(R + stoep, 'R');
}
// open hoek rechts: een zijstraat (rijbaan van z1 tot z2) met een grasperk op de hoek ervoor, zodat je de
// zijstraat goed ziet. Gebruik samen met straat(..., zijstraten: [{ kant: 'R', z1: hoek, z2: z2 + sw }]).
function hoekOpen(s, c, R, stoep, hoek, z1, z2, sw = 1.5) {
  const X0 = R + stoep, tr = '#c9c6be';
  grond(s, c, X0, 60, hoek, z1 - sw, '#86b468');
  grond(s, c, R, X0, hoek, z1, tr); grond(s, c, X0, 60, z1 - sw, z1, tr);
  grond(s, c, R, X0, z2, z2 + sw, tr); grond(s, c, X0, 60, z2, z2 + sw, tr);
  streep(s, c, R, hoek, z1, 0.12, '#9aa0a8'); streep(s, c, R, z2, z2 + sw, 0.12, '#9aa0a8');
  grond(s, c, R, 60, z1 - 0.06, z1 + 0.06, '#9aa0a8'); grond(s, c, R, 60, z2 - 0.06, z2 + 0.06, '#9aa0a8');
  // ramen en een deur in de zijgevel van het hoekhuis aan de overkant van de zijstraat
  const Zg = z2 + sw;
  for (let X = X0 + 1.2; X < 40; X += 3.4) { front(s, c, X, X + 1.5, Zg, 1.0, 2.3, '#cfe3f2'); front(s, c, X, X + 1.5, Zg, 3.6, 4.9, '#cfe3f2'); }
  front(s, c, X0 + 3.0, X0 + 4.0, Zg, 0, 2.2, '#6b4e33');
}

// ---------- extra helpers voor bermen, sloten en straten ----------
// vlak op hoogte Y
function grondY(s, c, X1, X2, Z1, Z2, Y, fill, extra = '') { if (Z1 <= 3) Z1 = 1.1; poly(s, [c.p(X1, Z1, Y), c.p(X2, Z1, Y), c.p(X2, Z2, Y), c.p(X1, Z2, Y)], fill, extra); }
// gelijkgrondse berm: gras op hetzelfde niveau als de rijbaan, zonder boordsteen
function bermGelijk(s, c, X1, X2, Z1 = 3, Z2 = 400, col = '#7fae5e') {
  grond(s, c, X1, X2, Z1, Z2, col);
  // wat losse grasplukjes en aarde langs de rand van de rijbaan
  for (let Z = 4; Z < 120; Z += 3.7) grond(s, c, X1 + 0.05, X1 + 0.35, Z, Z + 1.2, '#9a8a62', 'opacity=".55"');
}
// verhoogde berm: boordsteen van h meter, daarboven gras
function bermHoog(s, c, X1, X2, Z1 = 3, Z2 = 400, h = 0.18, col = '#7fae5e', kant = 'R') {
  const Xr = kant === 'R' ? X1 : X2;
  muur(s, c, Xr, Z1 <= 3 ? 1.1 : Z1, Z2, 0, h, '#a8a49b', 'stroke="#8d8a82" stroke-width="1"');
  grondY(s, c, X1, X2, Z1, Z2, h, col);
  grondY(s, c, kant === 'R' ? X1 : X2 - 0.12, kant === 'R' ? X1 + 0.12 : X2, Z1, Z2, h, '#bdb9b0');
}
// sloot: twee schuine kanten en water
function sloot(s, c, X1, X2, Z1 = 3, Z2 = 400) {
  const m = (X1 + X2) / 2, b = (X2 - X1) * 0.3;
  if (Z1 <= 3) Z1 = 1.1;
  poly(s, [c.p(X1, Z1), c.p(m - b, Z1, -0.7), c.p(m - b, Z2, -0.7), c.p(X1, Z2)], '#4a6a38');
  poly(s, [c.p(m + b, Z1, -0.7), c.p(X2, Z1), c.p(X2, Z2), c.p(m + b, Z2, -0.7)], '#6f9552');
  poly(s, [c.p(m - b, Z1, -0.7), c.p(m + b, Z1, -0.7), c.p(m + b, Z2, -0.7), c.p(m - b, Z2, -0.7)], '#4f7790');
}
// haag langs de weg
function haag(s, c, X, Z1, Z2, hg = 1.3, col = '#3f7a3a') { muur(s, c, X, Z1, Z2, 0, hg, col, 'stroke="#2d5a2a" stroke-width="1"'); grondY(s, c, X - 0.3, X, Z1, Z2, hg, '#4c8a45'); }
// weide-afsluiting: palen en draad
function afsluiting(s, c, X, Z1, Z2) {
  for (let Z = Z1; Z < Z2; Z += 3) { const k = c.k(Z), [x, y] = c.p(X, Z); s.rect(x - 0.05 * k, y - 1.2 * k, 0.1 * k, 1.2 * k, '#7a5a3a'); }
  [0.5, 0.9].forEach((Y) => { const [x1, y1] = c.p(X, Z1, Y), [x2, y2] = c.p(X, Z2, Y); s.line(x1, y1, x2, y2, '#5b5b5b', 1.2); });
}
// huizen langs een lijn X (gevel evenwijdig met de weg)
function huizen(s, c, X, z0, z1, kant = 'R', o = {}) {
  const kleuren = o.kleuren || ['#b5643f', '#d9c6a5', '#a8553a', '#c7b299', '#8f6a50', '#c8553d'];
  let Z = z0, i = kant === 'R' ? 1 : 0;
  while (Z < z1) {
    const len = 7 + ((i * 5) % 4), hg = 6 + ((i * 3) % 3);
    muur(s, c, X, Z, Z + len, 0, hg, kleuren[i % kleuren.length], 'stroke="#5c3a28" stroke-width="1"');
    for (let q = 0; q < 2; q++) { muur(s, c, X, Z + 1 + q * (len / 2), Z + 2.4 + q * (len / 2), 1.0, 2.3, '#cfe3f2'); muur(s, c, X, Z + 1 + q * (len / 2), Z + 2.4 + q * (len / 2), 3.6, 4.9, '#cfe3f2'); }
    Z += len + (o.gap || 0); i++;
  }
}
// geparkeerde auto (van achteren gezien) een beetje verschoven
function geparkeerd(s, c, X, Z, col) { autoAchter(s, c, X, Z, col); }
// bestelwagen van achteren
function bestelAchter(s, c, X, Z, col = '#f1f1ee') {
  const k = c.k(Z), [x, y] = c.p(X, Z);
  schaduw(s, x, y, 2 * k, k);
  s.rect(x - 1.0 * k, y - 2.3 * k, 2.0 * k, 2.1 * k, col, `stroke="${INK}" stroke-width="${f(Math.max(0.6, 0.03 * k))}"`);
  s.line(x, y - 2.3 * k, x, y - 0.3 * k, '#b9bec5', f(Math.max(0.5, 0.03 * k)));
  s.rect(x - 0.95 * k, y - 1.15 * k, 0.3 * k, 0.18 * k, '#b3262a'); s.rect(x + 0.65 * k, y - 1.15 * k, 0.3 * k, 0.18 * k, '#b3262a');
  s.rect(x - 0.9 * k, y - 0.3 * k, 0.4 * k, 0.3 * k, '#15181e'); s.rect(x + 0.5 * k, y - 0.3 * k, 0.4 * k, 0.3 * k, '#15181e');
}
// bestelwagen van voren
function bestelVoor(s, c, X, Z, col = '#f1f1ee') {
  const k = c.k(Z), [x, y] = c.p(X, Z);
  schaduw(s, x, y, 2 * k, k);
  s.rect(x - 1.0 * k, y - 2.3 * k, 2.0 * k, 2.1 * k, col, `rx="${f(0.12 * k)}" stroke="${INK}" stroke-width="${f(Math.max(0.6, 0.03 * k))}"`);
  s.rect(x - 0.85 * k, y - 2.15 * k, 1.7 * k, 0.75 * k, '#2c3542');
  s.rect(x - 0.92 * k, y - 0.9 * k, 0.4 * k, 0.16 * k, '#f2f2e6'); s.rect(x + 0.52 * k, y - 0.9 * k, 0.4 * k, 0.16 * k, '#f2f2e6');
  s.rect(x - 0.9 * k, y - 0.25 * k, 0.4 * k, 0.25 * k, '#15181e'); s.rect(x + 0.5 * k, y - 0.25 * k, 0.4 * k, 0.25 * k, '#15181e');
}
// verkeerslicht op een paal (rechts van de weg); kleur: 'rood' | 'oranje' | 'groen'
function verkeerslicht(s, c, X, Z, kleur = 'groen') {
  const k = c.k(Z), [x, y] = c.p(X, Z);
  s.rect(x - 0.06 * k, y - 3.0 * k, 0.12 * k, 3.0 * k, '#3a3f48');
  s.rect(x - 0.22 * k, y - 3.9 * k, 0.44 * k, 1.15 * k, '#1d2026', `rx="${f(0.06 * k)}"`);
  [['rood', '#ff3030', 3.72], ['oranje', '#ffa000', 3.35], ['groen', '#2fe070', 2.98]].forEach(([n, col, h]) => s.circle(x, y - h * k, f(0.13 * k), n === kleur ? col : '#3a3f48'));
}
// stuur en tank van een motorfiets (in plaats van het dashboard)
function stuurMotor(s) {
  s.add(`<path d="M 300 ${H} Q 310 ${H - 70} 400 ${H - 80} Q 490 ${H - 70} 500 ${H} Z" fill="#b3262a" stroke="${INK}" stroke-width="2"/>`);
  s.add(`<path d="M 352 ${H - 66} Q 400 ${H - 74} 448 ${H - 66}" stroke="#ffffff" stroke-opacity=".35" stroke-width="5" fill="none"/>`);
  s.rect(360, H - 128, 80, 44, '#15181e', 'rx="10"');
  s.circle(384, H - 106, 14, '#0b0d11', 'stroke="#6b7280" stroke-width="2"'); s.circle(416, H - 106, 14, '#0b0d11', 'stroke="#6b7280" stroke-width="2"');
  s.add(`<path d="M 120 ${H - 92} Q 260 ${H - 118} 400 ${H - 112} Q 540 ${H - 118} 680 ${H - 92}" stroke="#2a2e35" stroke-width="12" fill="none" stroke-linecap="round"/>`);
  s.rect(60, H - 108, 80, 30, '#15181e', 'rx="12"'); s.rect(660, H - 108, 80, 30, '#15181e', 'rx="12"');
  [[170, -1], [630, 1]].forEach(([x, d]) => { s.line(x, H - 104, x + d * 40, H - 190, '#2a2e35', 6); s.add(`<ellipse cx="${x + d * 48}" cy="${H - 205}" rx="34" ry="22" fill="#15181e"/><ellipse cx="${x + d * 48}" cy="${H - 205}" rx="27" ry="16" fill="#7d8896"/>`); });
}
// auto van opzij gezien (rijdt dwars, bv. in een zijstraat); X = achterkant, rijdt naar +X of -X
function autoZij(s, c, X, Z, col = '#f0b429') {
  const k = c.k(Z);
  front(s, c, X, X + 4.2, Z, 0.25, 0.95, col, 'stroke="' + INK + '" stroke-width="' + f(Math.max(0.6, 0.025 * k)) + '"');
  poly(s, [c.p(X + 0.9, Z, 0.95), c.p(X + 1.4, Z, 1.45), c.p(X + 3.0, Z, 1.45), c.p(X + 3.5, Z, 0.95)], col, 'stroke="' + INK + '" stroke-width="' + f(Math.max(0.6, 0.025 * k)) + '"');
  poly(s, [c.p(X + 1.1, Z, 1.0), c.p(X + 1.5, Z, 1.38), c.p(X + 2.15, Z, 1.38), c.p(X + 2.15, Z, 1.0)], '#2c3542');
  poly(s, [c.p(X + 2.3, Z, 1.0), c.p(X + 2.3, Z, 1.38), c.p(X + 2.95, Z, 1.38), c.p(X + 3.3, Z, 1.0)], '#2c3542');
  [0.85, 3.35].forEach((d) => { const [x, y] = c.p(X + d, Z, 0.32); s.circle(x, y, f(0.32 * k), '#15181e', 'stroke="#6b7280" stroke-width="' + f(Math.max(0.5, 0.05 * k)) + '"'); });
}
// motorfiets van opzij (geparkeerd), x,y = grondpunt midden
function motorZij(s, c, X, Z, col = '#2f6fd6') {
  const k = c.k(Z), [x, y] = c.p(X, Z);
  schaduw(s, x, y, 1.6 * k, k);
  [-0.7, 0.7].forEach((d) => s.circle(x + d * k, y - 0.32 * k, f(0.32 * k), '#15181e', `stroke="#6b7280" stroke-width="${f(0.05 * k)}"`));
  s.add(`<path d="M ${f(x - 0.75 * k)} ${f(y - 0.45 * k)} L ${f(x - 0.2 * k)} ${f(y - 0.9 * k)} L ${f(x + 0.45 * k)} ${f(y - 0.9 * k)} L ${f(x + 0.75 * k)} ${f(y - 0.4 * k)} Z" fill="${col}" stroke="${INK}" stroke-width="${f(0.03 * k)}"/>`);
  s.rect(x - 0.6 * k, y - 1.0 * k, 0.6 * k, 0.12 * k, '#15181e', `rx="${f(0.05 * k)}"`);
  s.line(x + 0.55 * k, y - 0.9 * k, x + 0.7 * k, y - 1.25 * k, '#2a2e35', f(0.06 * k));
}

// =====================================================================
// 01. Gelijkgrondse grasberm in de bebouwde kom
(function () {
  const c = cam({ vx: 270, hor: 205 });
  const s = nieuw('gras-gelijk-dorp', 'Een dorpsstraat met een grasstrook naast de weg',
    'Zicht door de voorruit in een dorpsstraat in de bebouwde kom, met één rijbaan zonder middenstreep. Er is geen trottoir. Rechts naast de rijbaan ligt een brede grasstrook van ongeveer 4 meter, op dezelfde hoogte als het asfalt en zonder boordsteen. Daarachter staat een lage haag voor de voortuinen van de huizen. Links ligt een smallere grasstrook met huizen erachter. Er staan geen verkeersborden.');
  lucht(s, c); land(s, c, '#8bb86d');
  grond(s, c, -4.4, 1.9, 3, 400, '#555b63');
  bermGelijk(s, c, 1.9, 5.9);
  grond(s, c, -6.2, -4.4, 3, 400, '#7fae5e');
  huizen(s, c, -8.5, 6, 150, 'L', { gap: 3 });
  huizen(s, c, 10, 8, 150, 'R', { gap: 4 });
  grond(s, c, 6.2, 10, 3, 400, '#86b468');
  haag(s, c, 6.1, 3, 150, 0.9);
  // brievenbus op paaltje in de voortuin
  const k = c.k(14), [x, y] = c.p(6.6, 14); s.rect(x - 0.04 * k, y - 1.1 * k, 0.08 * k, 1.1 * k, '#555'); s.rect(x - 0.2 * k, y - 1.35 * k, 0.4 * k, 0.3 * k, '#d63a3a');
  autoVoor(s, c, -2.6, 70, '#ececec');
  cockpit(s);
  done(s, 'parkeren-plaats-en-manier', ['PLAA-001']);
})();

// =====================================================================
// 02. Verhoogde grasberm in de bebouwde kom
(function () {
  const c = cam({ vx: 270, hor: 205 });
  const s = nieuw('gras-verhoogd-dorp', 'Een woonstraat met een hogere grasstrook naast de weg',
    'Zicht door de voorruit in een woonstraat in de bebouwde kom, met één rijbaan zonder middenstreep. Er is geen trottoir. Rechts naast de rijbaan ligt een brede grasstrook die hoger ligt dan de rijbaan: ze begint met een boordsteen. Daarachter staan huizen met voortuinen. Links ligt ook een grasstrook met huizen. Er staan geen verkeersborden en er zijn geen parkeermarkeringen.');
  lucht(s, c); land(s, c, '#8bb86d');
  grond(s, c, -4.4, 1.9, 3, 400, '#555b63');
  grond(s, c, -6.2, -4.4, 3, 400, '#7fae5e');
  bermHoog(s, c, 1.9, 5.6, 3, 400, 0.25);
  grondY(s, c, 5.6, 11, 3, 400, 0.2, '#86b468');
  huizen(s, c, -8.5, 5, 150, 'L', { gap: 3 });
  huizen(s, c, 11, 6, 150, 'R', { gap: 3 });
  for (let Z = 9; Z < 120; Z += 14) boom(s, c, 8.5, Z, 4.5);
  autoAchter(s, c, -1.2, 55, '#2f6fd6');
  cockpit(s);
  done(s, 'stilstaan-parkeerverbod-plaatsen', ['PLAA-001']);
})();

// =====================================================================
// 03. Verhoogde berm buiten de bebouwde kom
(function () {
  const c = cam({ vx: 270, hor: 205 });
  const s = nieuw('gras-verhoogd-buiten', 'Een landelijke weg met een hogere grasstrook',
    'Zicht door de voorruit op een landelijke weg met één rijstrook per richting en een onderbroken middenstreep, tussen akkers. Rechts naast de rijbaan ligt een brede grasstrook die hoger ligt dan de rijbaan, met een boordsteen langs de rand. Daarachter ligt een akker. Er staan geen verkeersborden in de buurt.');
  lucht(s, c); land(s, c, '#a9b86a');
  for (let Z = 40; Z < 300; Z += 30) boom(s, c, -14, Z, 8);
  grond(s, c, -5.4, 1.9, 3, 400, '#555b63');
  streep(s, c, -5.15, 3, 400, 0.12); streep(s, c, 1.65, 3, 400, 0.12);
  onderbroken(s, c, -1.75);
  grond(s, c, -7, -5.4, 3, 400, '#7fae5e');
  grond(s, c, 5.8, 80, 3, 400, '#c9b878');
  bermHoog(s, c, 1.9, 5.8, 3, 400, 0.25);
  for (let Z = 12; Z < 200; Z += 25) paal(s, c, -6.0, Z);
  autoVoor(s, c, -3.5, 90, '#9aa3ad');
  cockpit(s);
  done(s, 'parkeren-plaats-en-manier', ['PLAA-001']);
})();

// =====================================================================
// 04. Voetgangers lopen over de berm
(function () {
  const c = cam({ vx: 270, hor: 205 });
  const s = nieuw('berm-voetganger', 'Een voetganger op de grasstrook naast de weg',
    'Zicht door de voorruit op een weg met één rijstrook per richting buiten de bebouwde kom. Er is geen trottoir en geen fietspad. Rechts naast de rijbaan ligt een grasstrook van ongeveer 3,5 meter breed, op dezelfde hoogte als de rijbaan. Een voetganger wandelt over die grasstrook naar je toe, aan de buitenkant ervan. Achter de grasstrook staat een afsluiting van een weide.');
  lucht(s, c); land(s, c, '#8fbb6f');
  for (let Z = 30; Z < 300; Z += 24) boom(s, c, -12, Z, 8);
  grond(s, c, -5.4, 1.9, 3, 400, '#555b63');
  streep(s, c, -5.15, 3, 400, 0.12); streep(s, c, 1.65, 3, 400, 0.12);
  onderbroken(s, c, -1.75);
  grond(s, c, 5.4, 80, 3, 400, '#a3c47c');
  bermGelijk(s, c, 1.9, 5.4);
  // uitgesleten looppad aan de buitenkant
  grond(s, c, 4.4, 5.2, 3, 400, '#a99c74', 'opacity=".6"');
  afsluiting(s, c, 5.6, 4, 220);
  voetganger(s, c, 4.8, 14, '#3a6fb0');
  cockpit(s);
  done(s, 'parkeren-plaats-en-manier', ['PLAA-001']);
})();

// =====================================================================
// 05. Smalle berm en een sloot
(function () {
  const c = cam({ vx: 270, hor: 205 });
  const s = nieuw('berm-smal-sloot', 'Een smalle grasstrook en een sloot naast de weg',
    'Zicht door de voorruit in een straat aan de rand van een dorp, in de bebouwde kom, met één rijbaan zonder strepen. Rechts naast de rijbaan ligt een smalle grasstrook van ongeveer 1 meter breed, op dezelfde hoogte als de rijbaan. Daarachter loopt een sloot met water en daarachter een weide. Links staan huizen achter een trottoir. Er staan geen verkeersborden.');
  lucht(s, c); land(s, c, '#8bb86d');
  grond(s, c, -5.3, 1.9, 3, 400, '#555b63');
  bermGelijk(s, c, 1.9, 2.9);
  grond(s, c, 4.6, 80, 3, 400, '#a9d07f');
  sloot(s, c, 2.9, 4.6);
  grond(s, c, -7.3, -5.3, 3, 400, '#c9c6be'); streep(s, c, -5.3, 3, 400, 0.12, '#9aa0a8');
  huizen(s, c, -7.3, 4, 160, 'L');
  for (let Z = 20; Z < 260; Z += 26) boom(s, c, 12, Z, 8);
  autoVoor(s, c, -3.6, 45, '#d64545');
  cockpit(s);
  done(s, 'parkeren-plaats-en-manier', ['PLAA-001']);
})();

// =====================================================================
// 06. Rechts geen berm, links wel
(function () {
  const c = cam({ hor: 205 });
  const s = nieuw('berm-alleen-links', 'Een sloot rechts, een grasstrook links',
    'Zicht door de voorruit op een rechte weg voor verkeer in twee richtingen buiten de bebouwde kom, zonder strepen op de rijbaan. De rijbaan is ruim 6 meter breed. Rechts begint vlak naast de rand van de rijbaan een sloot: er is geen strook tussen de rijbaan en de sloot. Links van de rijbaan ligt een brede grasstrook op dezelfde hoogte als de rijbaan. Er staan geen verkeersborden. Ver voor je komt een tegenligger aan op de linkerhelft van de rijbaan.');
  lucht(s, c); land(s, c, '#93b874');
  for (let Z = 20; Z < 300; Z += 22) { boom(s, c, -14, Z, 8); boom(s, c, 9, Z + 8, 8); }
  grond(s, c, -4.4, 1.9, 3, 400, '#555b63');
  grond(s, c, -80, -9.4, 3, 400, '#a08660');
  bermGelijk(s, c, -9.4, -4.4);
  sloot(s, c, 1.95, 3.9);
  grond(s, c, 3.9, 80, 3, 400, '#c9b878');
  for (let Z = 10; Z < 200; Z += 25) paal(s, c, -4.7, Z);
  autoVoor(s, c, -2.6, 75, '#2f6fd6');
  cockpit(s);
  done(s, 'parkeren-plaats-en-manier', ['PLAA-001']);
})();

// =====================================================================
// 07. Berm, sloot en een weide erachter
(function () {
  const c = cam({ vx: 270, hor: 205 });
  const s = nieuw('berm-sloot-weide', 'Een grasstrook, een sloot en een weide',
    'Zicht door de voorruit op een landelijke weg buiten de bebouwde kom met één rijstrook per richting en een onderbroken middenstreep. Rechts naast de rijbaan ligt een grasstrook van ongeveer 2,5 meter breed, op dezelfde hoogte als de rijbaan. Daarachter loopt een sloot met water. Achter de sloot ligt een weide met een afsluiting van palen en draad.');
  lucht(s, c); land(s, c, '#9cc77a');
  for (let Z = 30; Z < 300; Z += 24) boom(s, c, -13, Z, 8);
  grond(s, c, -5.4, 1.9, 3, 400, '#555b63');
  streep(s, c, -5.15, 3, 400, 0.12); streep(s, c, 1.65, 3, 400, 0.12);
  onderbroken(s, c, -1.75);
  bermGelijk(s, c, 1.9, 4.4);
  grond(s, c, 6.2, 80, 3, 400, '#a9d07f');
  sloot(s, c, 4.4, 6.2);
  afsluiting(s, c, 6.7, 3, 200);
  cockpit(s);
  done(s, 'parkeren-plaats-en-manier', ['PLAA-001']);
})();

// =====================================================================
// 09. Met de motorfiets bij een breed trottoir
(function () {
  const c = cam({ hor: 230 });
  const s = nieuw('motor-trottoir', 'Met de motorfiets in een winkelstraat',
    'Zicht over het stuur van een motorfiets in een straat in de bebouwde kom. Rechts ligt een heel breed trottoir van ongeveer 5 meter met daarachter winkels. Op het trottoir lopen een paar voetgangers, dicht bij de winkels. Langs de rand van de rijbaan staan auto’s geparkeerd. Er staan geen verkeersborden en er zijn geen markeringen op het trottoir.');
  straat(s, c, { L: -4.6, R: 3.6, stoep: 5.0 });
  [[2.6, 26, '#9aa3ad'], [2.6, 35, '#ececec'], [2.6, 44, '#2ea36b']].sort((a, b) => b[1] - a[1]).forEach(([X, Z, col]) => geparkeerd(s, c, X, Z, col));
  voetganger(s, c, 7.8, 30, '#8e5bd1'); voetganger(s, c, 7.6, 18, '#b8574b');
  stuurMotor(s);
  done(s, 'stilstaan-parkeerverbod-plaatsen', ['PLAA-001']);
})();

// =====================================================================
// 10. Auto's met twee wielen op het trottoir
(function () {
  const c = cam();
  const s = nieuw('half-trottoir', 'Een smalle straat waar auto’s half op het trottoir staan',
    'Zicht door de voorruit in een smalle straat met tweerichtingsverkeer in de bebouwde kom. Aan beide kanten ligt een trottoir. Rechts verderop staan drie auto’s geparkeerd met hun rechterwielen op het trottoir en hun linkerwielen op de rijbaan. Er staan geen verkeersborden en er zijn geen witte lijnen of vakken op het trottoir of op de rijbaan. Een stukje voor de geparkeerde auto’s is er nog plaats.');
  straat(s, c, { L: -3.0, R: 2.2, stoep: 1.7 });
  // auto's die half op het trottoir staan (iets hoger aan de rechterkant)
  [[2.3, 25, '#d64545'], [2.3, 18, '#9aa3ad'], [2.3, 11, '#2f6fd6']].forEach(([X, Z, col]) => {
    const n0 = s.b.length; autoAchter(s, c, X, Z, col);
    const [x, y] = c.p(X, Z), g = s.b.splice(n0); s.add(`<g transform="rotate(-4 ${f(x)} ${f(y)})">${g.join('')}</g>`);
  });
  cockpit(s);
  done(s, 'stilstaan-parkeerverbod-plaatsen', ['PLAA-001']);
})();

// =====================================================================
// 11. Een fietspad naast de rijbaan
(function () {
  const c = cam();
  const s = nieuw('fietspad-uitstappen', 'Een straat met een rood fietspad rechts',
    'Zicht door de voorruit in een straat in de bebouwde kom met één rijstrook per richting en een onderbroken middenstreep. Rechts van je rijstrook ligt een rood fietspad, afgebakend met twee evenwijdige witte onderbroken strepen. Daarnaast ligt het trottoir met huizen erachter. Ver voor je rijdt een fietser op het fietspad. Er zijn geen parkeerplaatsen langs de rijbaan.');
  straat(s, c, { L: -5.25, R: 3.4, stoep: 2.2 });
  onderbroken(s, c, -1.75);
  grond(s, c, 1.9, 3.4, 3, 400, '#b5584a');
  onderbroken(s, c, 1.95, { d: 1, g: 1, b: 0.12 }); onderbroken(s, c, 3.3, { d: 1, g: 1, b: 0.12 });
  tweewielerAchter(s, c, 2.65, 48, { jas: '#f0b429' });
  autoVoor(s, c, -3.5, 70, '#9aa3ad');
  cockpit(s);
  done(s, 'stilstaan-parkeerverbod-plaatsen', ['PLAA-001']);
})();

// =====================================================================
// 12. Vrije plaats vlak voor een zijstraat
(function () {
  const c = cam({ vx: 260 });
  const s = nieuw('vlak-voor-zijstraat', 'Een vrije plaats vlak voor een zijstraat',
    'Zicht door de voorruit in een straat in de bebouwde kom, met één rijbaan zonder middenstreep. Vlak voor je rechts staat een rode auto geparkeerd langs de stoeprand. Verderop rechts komt een zijstraat uit: je ziet de rijbaan van de zijstraat naar rechts weglopen, met aan beide kanten een trottoir; in de zijstraat rijdt een gele auto. Op de hoek ligt een grasperk. Tussen de rode auto en de hoek van de zijstraat is er een vrije plaats langs de stoeprand. Er staan geen verkeersborden en er zijn geen markeringen langs de stoeprand.');
  const R = 3.6, stoep = 2.2;
  straat(s, c, { L: -4.6, R, stoep, zijstraten: [{ kant: 'R', z1: 7, z2: 24.5 }], voorGevels: () => hoekOpen(s, c, R, stoep, 7, 15.5, 23) });
  autoZij(s, c, 7.2, 21.5, '#f0b429');
  geparkeerd(s, c, 2.6, 3.4, '#d64545');
  autoVoor(s, c, -2.6, 60, '#2ea36b');
  cockpit(s);
  done(s, 'stilstaan-parkeerverbod-plaatsen', ['PLAA-001']);
})();

// =====================================================================
// 13. Vrije plaats kort voor een verkeerslicht op een kruispunt
(function () {
  const c = cam({ vx: 250 });
  const s = nieuw('voor-verkeerslicht', 'Een vrije plaats kort voor een verkeerslicht',
    'Zicht door de voorruit in een straat in de bebouwde kom, met één rijbaan zonder middenstreep, die verderop een kruispunt bereikt: links en rechts komt een zijstraat uit. Rechts zie je de rijbaan van de zijstraat naar rechts weglopen, met een grasperk op de hoek. Op de hoek rechts, net voor het kruispunt, staat een verkeerslicht op een paal; op de rijbaan ligt daar een witte stopstreep. Langs de rechterkant van de rijbaan staat een geparkeerde auto; tussen die auto en het verkeerslicht is er een vrije plaats. Er zijn geen parkeervakken of borden.');
  const R = 3.6, stoep = 2.2;
  straat(s, c, { L: -4.6, R, stoep, zijstraten: [{ kant: 'R', z1: 13, z2: 29.5 }, { kant: 'L', z1: 22, z2: 30 }], voorGevels: () => hoekOpen(s, c, R, stoep, 13, 22, 28) });
  grond(s, c, -0.5, 3.6, 20.4, 20.9, '#fff');
  [[2.6, 4.2, '#9aa3ad']].forEach(([X, Z, col]) => geparkeerd(s, c, X, Z, col));
  verkeerslicht(s, c, 4.0, 21, 'groen');
  autoVoor(s, c, -2.6, 70, '#ececec');
  cockpit(s);
  done(s, 'stilstaan-parkeerverbod-plaatsen', ['PLAA-001']);
})();

// =====================================================================
// 14. Een hoog bord in een woonstraat
(function () {
  const c = cam({ vx: 300 });
  const s = nieuw('hoog-bord', 'Een woonstraat met een hoog geplaatst bord',
    'Zicht door de voorruit in een rechte woonstraat in de bebouwde kom, zonder kruispunt in de buurt. Rechts op het trottoir staat een driehoekig waarschuwingsbord met kinderen op een hoge paal; de onderkant van het bord zit duidelijk hoger dan een personenauto. Langs de rechterkant staan geparkeerde auto’s, en een stuk voor het bord is er nog een vrije plaats.');
  straat(s, c, { L: -4.6, R: 3.6, stoep: 2.2 });
  [[2.6, 30, '#d64545'], [2.6, 6, '#ececec']].sort((a, b) => b[1] - a[1]).forEach(([X, Z, col]) => geparkeerd(s, c, X, Z, col));
  bord(s, c, 'A23', 4.1, 19, 0.9, 2.3);
  cockpit(s);
  done(s, 'stilstaan-parkeerverbod-plaatsen', ['PLAA-001']);
})();

// =====================================================================
// 15. Smalle eenrichtingsstraat: hoeveel blijft er vrij?
(function () {
  const c = cam();
  const s = nieuw('smal-eenrichting', 'Een smalle eenrichtingsstraat met auto’s aan de linkerkant',
    'Zicht door de voorruit in een smalle straat met eenrichtingsverkeer in de bebouwde kom. Aan het begin staat rechts het blauwe bord met een witte pijl naar boven. Links staan over de hele lengte auto’s geparkeerd. Rechts langs het trottoir is er een vrije plaats. De rijbaan is ongeveer 6 meter breed.');
  straat(s, c, { L: -3.1, R: 3.0, stoep: 1.8 });
  [[-2.1, 50, '#2f6fd6'], [-2.1, 41, '#ececec'], [-2.1, 32, '#9aa3ad'], [-2.1, 23, '#f0b429'], [-2.1, 14, '#2ea36b'], [-2.1, 6, '#d64545']].forEach(([X, Z, col]) => geparkeerd(s, c, X, Z, col));
  bord(s, c, 'F19', 3.6, 7, 0.7, 2.0);
  cockpit(s);
  done(s, 'parkeerverbod-plaatsen', ['PLAA-001']);
})();

// =====================================================================
// 16. Tegenover een geparkeerde bestelwagen
(function () {
  const c = cam();
  const s = nieuw('tegenover-bestelwagen', 'Een vrije plaats tegenover een bestelwagen',
    'Zicht door de voorruit in een straat met tweerichtingsverkeer in de bebouwde kom, zonder middenstreep, ongeveer 7 meter breed. Links aan de overkant staat een witte bestelwagen geparkeerd langs het trottoir, met zijn voorkant naar je toe. Rechts, recht tegenover de bestelwagen, is er een vrije plaats langs het trottoir. Er staan geen verkeersborden.');
  straat(s, c, { L: -5.1, R: 1.9, stoep: 2.0 });
  bestelVoor(s, c, -4.0, 18);
  geparkeerd(s, c, 1.0, 28, '#9aa3ad');
  geparkeerd(s, c, 1.0, 6, '#d64545');
  cockpit(s);
  done(s, 'parkeerverbod-plaatsen', ['PLAA-001']);
})();

// =====================================================================
// 17. Twee rijstroken in jouw richting
(function () {
  const c = cam();
  const s = nieuw('rijstroken-stad', 'Een brede stadsweg met twee rijstroken in jouw richting',
    'Zicht door de voorruit op een brede weg in de bebouwde kom. In jouw richting zijn er twee rijstroken, gescheiden door een onderbroken streep; je rijdt op de rechtse. Links daarvan liggen twee rijstroken voor de tegenliggers, achter een doorlopende streep. Rechts van jouw rijstrook ligt meteen het trottoir. Er zijn geen parkeerstroken, geen parkeervakken en geen parkeerborden.');
  straat(s, c, { L: -12.3, R: 1.9, stoep: 2.6 });
  onderbroken(s, c, -1.75); streep(s, c, -5.3, 3, 400, 0.15); onderbroken(s, c, -8.8);
  autoAchter(s, c, -3.5, 26, '#f0b429'); autoAchter(s, c, 0, 46, '#2ea36b');
  autoVoor(s, c, -7.0, 40, '#ececec'); autoVoor(s, c, -10.5, 60, '#d64545');
  cockpit(s);
  done(s, 'parkeerverbod-plaatsen', ['PLAA-001']);
})();

// =====================================================================
// 18. Middenberm buiten de bebouwde kom
(function () {
  const c = cam({ vx: 540, hor: 205 });
  const s = nieuw('middenberm-gras', 'Een weg met twee rijbanen en een grasstrook ertussen',
    'Zicht door de voorruit op een weg buiten de bebouwde kom met twee gescheiden rijbanen. Jouw rijbaan heeft twee rijstroken. Links ervan ligt een brede strook gras die jouw rijbaan scheidt van de rijbaan van de tegenliggers. Er staat geen blauw bord van autosnelweg of autoweg. Rechts ligt een grasstrook naast de rijbaan.');
  lucht(s, c); land(s, c, '#8bb86d');
  for (let Z = 20; Z < 300; Z += 22) boom(s, c, 9, Z + 8, 8);
  grond(s, c, -5.4, 1.9, 3, 400, '#555b63');
  streep(s, c, -5.2, 3, 400, 0.15); streep(s, c, 1.7, 3, 400, 0.15);
  onderbroken(s, c, -1.75);
  grond(s, c, -90, -18.6, 3, 400, '#c9b878');
  bermGelijk(s, c, -11.5, -5.4, 3, 400, '#7aa95a');
  for (let Z = 22; Z < 300; Z += 30) boom(s, c, -9.5, Z, 6);
  grond(s, c, -18.6, -11.5, 3, 400, '#555b63'); onderbroken(s, c, -15.05);
  autoVoor(s, c, -13.3, 50, '#ececec');
  bermGelijk(s, c, 1.9, 5);
  autoAchter(s, c, -3.5, 60, '#d64545');
  cockpit(s);
  done(s, 'parkeerverbod-plaatsen', ['PLAA-001']);
})();

// =====================================================================
// 19. Alleen links nog plaats in een eenrichtingsstraat
(function () {
  const c = cam();
  const s = nieuw('links-eenrichting', 'Een eenrichtingsstraat met links een vrije plaats',
    'Zicht door de voorruit in een straat met eenrichtingsverkeer in de bebouwde kom. Rechts staat het blauwe bord met een witte pijl naar boven. Rechts langs het trottoir staan over de hele lengte auto’s geparkeerd. Links langs het trottoir staan ook auto’s, maar daar is een vrije plaats. De straat is breed genoeg.');
  straat(s, c, { L: -5.6, R: 3.0, stoep: 1.9 });
  [[2.0, 44], [2.0, 36], [2.0, 28], [2.0, 20], [2.0, 12]].forEach(([X, Z], i) => geparkeerd(s, c, X, Z, ['#9aa3ad', '#ececec', '#2f6fd6', '#f0b429', '#2ea36b'][i]));
  [[-4.6, 44, '#d64545'], [-4.6, 34, '#9aa3ad'], [-4.6, 16, '#ececec'], [-4.6, 8, '#8e5bd1']].forEach(([X, Z, col]) => geparkeerd(s, c, X, Z, col));
  bord(s, c, 'F19', 3.6, 6.5, 0.7, 2.0);
  cockpit(s);
  done(s, 'parkeren-plaats-en-manier', ['PLAA-001']);
})();

// =====================================================================
// 20. Een verhoogd plateau in een woonstraat
(function () {
  const c = cam();
  const s = nieuw('plateau-woonstraat', 'Een verhoogd plateau in een woonstraat',
    'Zicht door de voorruit in een rechte woonstraat in de bebouwde kom. Verderop ligt over de hele breedte van de rijbaan een verhoogd plateau in rode klinkers, met een schuine oprit ervoor en erna. Rechts staat het driehoekige waarschuwingsbord voor een verhoogde inrichting. Op het plateau is er geen kruispunt en geen zebrapad. Rechts op het plateau staat een huis met een voordeur aan het trottoir.');
  straat(s, c, { L: -4.0, R: 2.4, stoep: 2.0 });
  onderbroken(s, c, -0.8, { z1: 14 });
  const Y = 0.12;
  poly(s, [c.p(-4.0, 16), c.p(2.4, 16), c.p(2.4, 17.5, Y), c.p(-4.0, 17.5, Y)], '#a34a3a');
  grondY(s, c, -4.0, 2.4, 17.5, 27, Y, '#b5584a');
  for (let Z = 18; Z < 27; Z += 0.9) grondY(s, c, -4.0, 2.4, Z, Z + 0.06, Y, '#9c4636');
  poly(s, [c.p(-4.0, 27, Y), c.p(2.4, 27, Y), c.p(2.4, 28.5), c.p(-4.0, 28.5)], '#a34a3a');
  // witte driehoekjes op de oprit
  for (let X = -3.6; X < 2.2; X += 1.0) poly(s, [c.p(X, 16.1), c.p(X + 0.5, 16.1), c.p(X + 0.25, 17.4, Y)], '#fff');
  bord(s, c, 'A14', 3.0, 11, 0.8, 1.9);
  geparkeerd(s, c, 1.4, 40, '#9aa3ad');
  cockpit(s);
  done(s, 'stilstaan-parkeerverbod-plaatsen', ['PLAA-001']);
})();

// =====================================================================
// 21. Voorrangsweg buiten de bebouwde kom, met een brede berm
(function () {
  const c = cam({ vx: 270, hor: 205 });
  const s = nieuw('voorrangsweg-berm', 'Een voorrangsweg met een brede grasstrook',
    'Zicht door de voorruit op een weg buiten de bebouwde kom met één rijstrook per richting en een onderbroken middenstreep. Rechts staat het bord van een voorrangsweg: een oranje-gele ruit met witte rand. Rechts naast de rijbaan ligt een brede grasstrook van ongeveer 4 meter, op dezelfde hoogte als de rijbaan. Daarachter liggen akkers.');
  lucht(s, c); land(s, c, '#a5bf72');
  for (let Z = 30; Z < 300; Z += 26) boom(s, c, -13, Z, 8);
  grond(s, c, -5.4, 1.9, 3, 400, '#555b63');
  streep(s, c, -5.15, 3, 400, 0.12); streep(s, c, 1.65, 3, 400, 0.12);
  onderbroken(s, c, -1.75);
  grond(s, c, 5.9, 80, 3, 400, '#c9b878');
  bermGelijk(s, c, 1.9, 5.9);
  bord(s, c, 'B9', 6.4, 12, 0.8, 1.8);
  for (let Z = 20; Z < 200; Z += 25) paal(s, c, -6.0, Z);
  autoVoor(s, c, -3.5, 55, '#2f6fd6');
  cockpit(s);
  done(s, 'parkeerverbod-plaatsen', ['PLAA-001']);
})();

// =====================================================================
// 22. Overweg zonder slagbomen, huis net erachter
(function () {
  const c = cam();
  const s = nieuw('overweg-uitstappen', 'Een overweg vlak voor een huis',
    'Zicht door de voorruit op een landelijke weg buiten de bebouwde kom met één rijbaan. Verderop kruist een spoorlijn met één spoor de weg. Rechts voor de overweg staat het Andreaskruis voor één spoor. Er zijn geen slagbomen. Net voorbij de overweg staat rechts een huis met een oprit. Er komt geen trein.');
  lucht(s, c); land(s, c, '#93b874');
  // spoorbedding dwars over het landschap
  grond(s, c, -60, 60, 13, 16, '#8a7f70');
  for (let X = -60; X < 60; X += 0.7) grond(s, c, X, X + 0.25, 13.2, 15.8, '#6b5a48');
  grond(s, c, -60, 60, 13.9, 14.05, '#9aa1aa'); grond(s, c, -60, 60, 15.0, 15.15, '#9aa1aa');
  grond(s, c, -4.4, 1.9, 3, 400, '#555b63');
  // spoorstaven in de rijbaan
  grond(s, c, -4.4, 1.9, 13.9, 14.05, '#c9ced4'); grond(s, c, -4.4, 1.9, 15.0, 15.15, '#c9ced4');
  for (let Z = 25; Z < 300; Z += 22) { boom(s, c, -12, Z, 8); }
  // bovenleiding-palen
  [-6, 4].forEach((X) => { const k = c.k(14.5), [x, y] = c.p(X, 14.5); s.rect(x - 0.08 * k, y - 6 * k, 0.16 * k, 6 * k, '#8d949e'); });
  { const [x1, y1] = c.p(-60, 14.5, 5.6), [x2, y2] = c.p(60, 14.5, 5.6); s.line(x1, y1, x2, y2, '#3a3f48', 1.5); }
  // huis rechts na de overweg
  muur(s, c, 8, 19, 29, 0, 6.5, '#d9c6a5', 'stroke="#5c3a28" stroke-width="1"');
  front(s, c, 8, 16, 19, 0, 6.5, '#c7b299', 'stroke="#5c3a28" stroke-width="1"');
  front(s, c, 9, 10.4, 19, 1, 2.3, '#cfe3f2'); front(s, c, 12, 13.4, 19, 1, 2.3, '#cfe3f2'); front(s, c, 13.8, 14.8, 19, 0, 2.2, '#6b4e33');
  grond(s, c, 1.9, 8, 19, 23, '#b3b0a8');
  bord(s, c, 'A45', 2.8, 10, 1.1, 1.6);
  cockpit(s);
  done(s, 'stilstaan-parkeerverbod-plaatsen', ['PLAA-001']);
})();

// =====================================================================
// 23. Garagepoort van iemand anders
(function () {
  const c = cam({ vx: 300 });
  const s = nieuw('garagepoort-buren', 'Een garagepoort in een woonstraat',
    'Zicht door de voorruit in een woonstraat in de bebouwde kom met tweerichtingsverkeer. Rechts staat een wit huis met een dubbele grijze garagepoort. Voor de poort is de stoeprand verlaagd. Langs de stoeprand voor en na de poort staan auto’s geparkeerd. Er staan geen verkeersborden en er zijn geen markeringen.');
  straat(s, c, { L: -4.6, R: 2.4, stoep: 2.0, gat: { kant: 'R', z1: 12, z2: 21 } });
  muur(s, c, 4.4, 12, 21, 0, 6.5, '#f1efe8', 'stroke="#5c3a28" stroke-width="1"');
  muur(s, c, 4.4, 13, 19.5, 0, 2.5, '#8d949e', 'stroke="#5b616b" stroke-width="2"');
  { const [x1, y1] = c.p(4.4, 16.25, 0), [x2, y2] = c.p(4.4, 16.25, 2.5); s.line(x1, y1, x2, y2, '#5b616b', 2); }
  for (let i = 1; i < 6; i++) { const [x1, y1] = c.p(4.4, 13, i * 0.42), [x2, y2] = c.p(4.4, 19.5, i * 0.42); s.line(x1, y1, x2, y2, '#aeb4ba', 1.2); }
  muur(s, c, 4.4, 13.5, 15.5, 3.8, 5.3, '#cfe3f2'); muur(s, c, 4.4, 17, 19, 3.8, 5.3, '#cfe3f2');
  grond(s, c, 2.4, 4.4, 13, 19.5, '#b3b0a8');
  geparkeerd(s, c, 1.5, 25, '#2f6fd6'); geparkeerd(s, c, 1.5, 7.5, '#9aa3ad');
  cockpit(s);
  done(s, 'stilstaan-parkeren-definities', ['PLAA-001']);
})();

// =====================================================================
// 24. Alle plaatsen bezet: in tweede rij stoppen?
(function () {
  const c = cam();
  const s = nieuw('tweede-rij', 'Een straat waar alle parkeerplaatsen bezet zijn',
    'Zicht door de voorruit in een winkelstraat in de bebouwde kom met tweerichtingsverkeer. Langs de rechterkant van de rijbaan staan over de hele lengte auto’s geparkeerd, bumper aan bumper; er is nergens een vrije plaats. Op het trottoir lopen mensen. Er staan geen verkeersborden.');
  straat(s, c, { L: -4.6, R: 3.6, stoep: 2.4 });
  voetganger(s, c, 5.4, 36, '#b8574b'); voetganger(s, c, 5.0, 13.5, '#3a6fb0');
  [[2.6, 52], [2.6, 46], [2.6, 40], [2.6, 34], [2.6, 28], [2.6, 22], [2.6, 16], [2.6, 10]].forEach(([X, Z], i) => geparkeerd(s, c, X, Z, ['#9aa3ad', '#ececec', '#2f6fd6', '#d64545', '#f0b429', '#2ea36b', '#ececec', '#8e5bd1'][i]));
  autoVoor(s, c, -2.6, 50, '#ececec');
  cockpit(s);
  done(s, 'parkeren-plaats-en-manier', ['PLAA-001']);
})();

// =====================================================================
// 25. Te dicht achter een geparkeerde auto (van bovenaf)
(function () {
  const s = nieuw('te-dicht-achter', 'Van bovenaf: drie auto’s langs een trottoir',
    'Bovenaanzicht van een straat in de bebouwde kom. Onderaan ligt het trottoir, erboven de rijbaan waarop het verkeer van links naar rechts rijdt. Langs het trottoir staan drie auto’s achter elkaar geparkeerd: rechts een rode auto, in het midden een blauwe auto en links een grijze auto. De blauwe auto staat heel dicht achter de rode auto, met een veel kleinere tussenruimte dan die tussen de blauwe en de grijze auto.', '#8bb86d');
  const M = 40; // pixels per meter
  s.rect(0, 120, W, 300, '#555b63');
  s.rect(0, 420, W, 110, '#c9c6be'); s.rect(0, 418, W, 4, '#9aa0a8');
  s.rect(0, 80, W, 40, '#c9c6be'); s.rect(0, 118, W, 4, '#9aa0a8');
  for (let x = 0; x < W; x += 50) { s.line(x, 420, x, 530, '#b3b0a8', 1); }
  const auto = (xc, col, nr) => { // auto naar rechts gericht, 4,2 m lang
    const L = 4.2 * M, B = 1.8 * M, y = 418 - 0.3 * M - B / 2;
    s.add(`<g transform="translate(${f(xc)} ${f(y)})"><rect x="${f(-L / 2)}" y="${f(-B / 2)}" width="${f(L)}" height="${f(B)}" rx="14" fill="${col}" stroke="${INK}" stroke-width="2.5"/><rect x="${f(L / 2 - 58)}" y="${f(-B / 2 + 8)}" width="24" height="${f(B - 16)}" rx="5" fill="#cfe6f7" stroke="${INK}" stroke-width="1.5"/><rect x="${f(-L / 2 + 18)}" y="${f(-B / 2 + 10)}" width="18" height="${f(B - 20)}" rx="5" fill="#b9d3e6" stroke="${INK}" stroke-width="1.5"/><rect x="${f(L / 2 - 6)}" y="${f(-B / 2 + 4)}" width="5" height="12" fill="#fff3a8"/><rect x="${f(L / 2 - 6)}" y="${f(B / 2 - 16)}" width="5" height="12" fill="#fff3a8"/><rect x="${f(-L / 2 + 1)}" y="${f(-B / 2 + 4)}" width="5" height="12" fill="#b3262a"/><rect x="${f(-L / 2 + 1)}" y="${f(B / 2 - 16)}" width="5" height="12" fill="#b3262a"/></g>`);
  };
  const xr = 640; auto(xr, '#d64545');
  const xb = xr - 4.2 * M - 0.5 * M; auto(xb, '#2f6fd6');
  const xg = xb - 4.2 * M - 1.6 * M; auto(xg, '#9aa3ad');
  // rijrichting
  s.arrow(60, 200, 200, 200, '#ffffff', 5);
  done(s, 'parkeerverbod-plaatsen', ['PLAA-001']);
})();

// =====================================================================
// 26. Een bocht met weinig zicht
(function () {
  const c = cam();
  const s = nieuw('bocht-haag', 'Een bocht naar rechts achter een hoge haag',
    'Zicht door de voorruit op een smalle landelijke weg buiten de bebouwde kom met één rijbaan zonder middenstreep. De weg maakt verderop een bocht naar rechts. Aan de binnenkant van de bocht staat vlak naast de rijbaan een hoge haag, zodat je niet kan zien wat er na de bocht aankomt. Er is geen berm om naast de weg te gaan staan. Je passagier wil uitstappen.');
  lucht(s, c); land(s, c, '#93b874');
  const off = (Z) => (Z > 12 ? 0.012 * (Z - 12) * (Z - 12) : 0);
  const zs = []; for (let Z = 1.1; Z < 120; Z *= 1.12) zs.push(Z);
  const rand = (X) => zs.map((Z) => c.p(X + off(Z), Z));
  poly(s, rand(-3.6).concat(rand(1.9).reverse()), '#555b63');
  poly(s, rand(-3.4).concat(rand(-3.3).reverse()), '#fff');
  poly(s, rand(1.7).concat(rand(1.8).reverse()), '#fff');
  for (let Z = 60; Z < 300; Z += 25) boom(s, c, -14 + off(Math.min(Z, 60)), Z, 8);
  // hoge haag aan de rechterkant (binnenkant van de bocht)
  const hz = zs.filter((Z) => Z > 1.5);
  for (let i = hz.length - 2; i >= 0; i--) {
    const Z1 = hz[i], Z2 = hz[i + 1];
    poly(s, [c.p(1.95 + off(Z1), Z1, 0), c.p(1.95 + off(Z2), Z2, 0), c.p(1.95 + off(Z2), Z2, 2.8), c.p(1.95 + off(Z1), Z1, 2.8)], '#3f7a3a', 'stroke="#356a31" stroke-width=".6"');
  }
  for (let Z = 8; Z < 80; Z += 14) paal(s, c, -4.2 + off(Z), Z);
  cockpit(s);
  done(s, 'stilstaan-parkeerverbod-plaatsen', ['PLAA-001']);
})();

// ---------- registratie ----------
const idx = REG.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-examen-parkeren.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + ' examenbeelden (parkeren) geschreven');
