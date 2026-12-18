'use strict';
// Examenbeelden voor het thema 'weg' (plaats op de rijbaan, inhalen, kruisen, stilstaan en parkeren,
// keren en achteruitrijden, autosnelweg en autoweg, lichten, afstand houden).
// Genereert site/img/schemas/schema-ex-weg-*.svg en data/schemas-extra-examen-weg.json.
// Gebruik: node scripts/schemas/examen-weg.js
// Stijl: zoals op het theorie-examen, meestal vanuit de bestuurdersplaats (zicht door de voorruit, met
// motorkap en dashboard onderaan). Rechts rijdend verkeer (Belgie). Geen tekst die het antwoord verraadt,
// geen bordcodes of artikelnummers in zichtbare tekst. Elke SVG heeft <title> + <desc>.
// Bron van de regels: KB 1 december 1975 (wegcode); zie data/bronnen/*.json.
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
  return new Svg('schema-ex-weg-' + naam, titel, desc, { w: W, h: H, bg });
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

// =====================================================================
// 01. Tunnel: rood kruis boven je rijstrook
(function () {
  const c = cam({ hor: 250 });
  const s = nieuw('tunnel-rood-kruis', 'In een tunnel met lichten boven de rijstroken',
    'Zicht door de voorruit in een tunnel van een autosnelweg met twee rijstroken in jouw richting. Je rijdt op de rechtse rijstrook. Boven de rijbaan hangen verderop twee lichtpanelen, telkens boven het midden van een rijstrook. Boven de linkse rijstrook brandt een groene pijl naar beneden. Boven de rechtse rijstrook, de jouwe, brandt een rood kruis. Verderop rijden een paar auto’s op de linkse rijstrook.', '#1d2129');
  s.rect(0, 0, W, H, '#2a2f38');
  // wanden en plafond
  muur(s, c, -6.6, 3, 300, 0, 5.2, '#c9c3b3');
  muur(s, c, 3.2, 3, 300, 0, 5.2, '#c9c3b3');
  poly(s, [c.p(-6.6, 3, 5.2), c.p(3.2, 3, 5.2), c.p(3.2, 300, 5.2), c.p(-6.6, 300, 5.2)], '#3a3f48');
  for (let Z = 6; Z < 300; Z += 8) { const [x1, y1] = c.p(-3.4, Z, 5.15), [x2] = c.p(-1.6, Z, 5.15); s.rect(x1, y1 - 1, x2 - x1, Math.max(1.2, 0.12 * c.k(Z)), '#fff6d6'); }
  for (let Z = 6; Z < 300; Z += 12) { muur(s, c, -6.6, Z, Z + 0.6, 0.9, 1.1, '#2f8f4a'); muur(s, c, 3.2, Z, Z + 0.6, 0.9, 1.1, '#2f8f4a'); }
  grond(s, c, -6.6, 3.2, 3, 300, '#4a4f57');
  streep(s, c, -5.4); streep(s, c, 2.0);
  onderbroken(s, c, -1.75);
  autoAchter(s, c, -3.6, 40, '#9aa3ad'); autoAchter(s, c, -3.5, 80, '#d64545');
  // portaal met lichten
  const Z = 20;
  muur(s, c, -6.4, Z, Z + 0.4, 5.0, 5.3, '#5b616b');
  poly(s, [c.p(-6.4, Z, 5.3), c.p(3.0, Z, 5.3), c.p(3.0, Z, 5.0), c.p(-6.4, Z, 5.0)], '#5b616b');
  const paneel = (X, soort) => {
    const k = c.k(Z), [x, y] = c.p(X, Z, 4.95), sz = 1.5 * k;
    s.rect(x - sz / 2, y, sz, sz, '#0b0d11', `rx="${f(0.08 * k)}" stroke="#555" stroke-width="${f(0.04 * k)}"`);
    if (soort === 'x') {
      s.line(x - sz * 0.3, y + sz * 0.2, x + sz * 0.3, y + sz * 0.8, '#ff2a2a', f(0.14 * k), 'stroke-linecap="round"');
      s.line(x + sz * 0.3, y + sz * 0.2, x - sz * 0.3, y + sz * 0.8, '#ff2a2a', f(0.14 * k), 'stroke-linecap="round"');
    } else {
      s.line(x, y + sz * 0.18, x, y + sz * 0.62, '#33e07a', f(0.14 * k), 'stroke-linecap="round"');
      s.add(`<polygon points="${pts([[x - sz * 0.26, y + sz * 0.55], [x + sz * 0.26, y + sz * 0.55], [x, y + sz * 0.84]])}" fill="#33e07a"/>`);
    }
  };
  paneel(-3.5, 'pijl'); paneel(0, 'x');
  cockpit(s);
  done(s, 'lichten-boven-rijstroken', ['LICH-001', 'SNWG-001']);
})();

// =====================================================================
// 02. Spitsstrook met gedoofde lichten bij file
(function () {
  const c = cam();
  const s = nieuw('spitsstrook-uit', 'Autosnelweg met een extra rijstrook rechts',
    'Zicht door de voorruit op een autosnelweg met twee gewone rijstroken in jouw richting. Rechts daarvan ligt een extra rijstrook, afgebakend met een onderbroken streep met lange strepen dicht bij elkaar. Je rijdt op de rechtse gewone rijstrook. Er staat file: de auto’s voor je op de twee gewone rijstroken staan stil of rijden heel traag. Boven elke rijstrook hangt op een portaal een lichtpaneel; alle panelen zijn uit, ook dat boven de extra rijstrook. Op de extra rijstrook rijdt niemand.');
  lucht(s, c); land(s, c);
  for (let Z = 20; Z < 260; Z += 22) { boom(s, c, -16, Z, 9); boom(s, c, 13, Z + 8, 9); }
  grond(s, c, -9.2, 6.2, 3, 400, '#555b63');
  grond(s, c, -10.5, -9.2, 3, 400, '#8d949e');
  for (let Z = 3; Z < 400; Z += 3) { muur(s, c, -9.6, Z, Z + 3, 0.4, 0.75, '#a9b0b8'); muur(s, c, 6.8, Z, Z + 3, 0.4, 0.75, '#a9b0b8'); }
  streep(s, c, -8.9); streep(s, c, 5.6, 3, 400, 0.2);
  onderbroken(s, c, -5.25);
  onderbroken(s, c, 1.85, { d: 4, g: 2, b: 0.35 });
  [[-3.5, 8, '#9aa3ad'], [-3.5, 16, '#2f6fd6'], [-3.5, 25, '#ececec'], [0, 11, '#d64545'], [0, 20, '#f0b429'], [0, 29, '#9aa3ad'], [-3.5, 35, '#2ea36b'], [0, 39, '#ececec']]
    .sort((a, b) => b[1] - a[1]).forEach(([X, Z, col]) => autoAchter(s, c, X, Z, col, { rem: true }));
  const Z = 26;
  [[-9.6, 6.6]].forEach(([a, b]) => { muur(s, c, a, Z, Z + 0.4, 0, 6.6, '#6f757e'); muur(s, c, b, Z, Z + 0.4, 0, 6.6, '#6f757e'); });
  poly(s, [c.p(-9.6, Z, 6.6), c.p(6.6, Z, 6.6), c.p(6.6, Z, 6.1), c.p(-9.6, Z, 6.1)], '#6f757e');
  [-3.5, 0, 3.7].forEach((X) => { const k = c.k(Z), [x, y] = c.p(X, Z, 6.05), sz = 1.4 * k; s.rect(x - sz / 2, y, sz, sz, '#0b0d11', `rx="${f(0.08 * k)}" stroke="#555" stroke-width="${f(0.04 * k)}"`); });
  cockpit(s);
  done(s, 'lichten-boven-rijstroken', ['LICH-001', 'SNWG-001']);
})();

// =====================================================================
// 03. File, lege pechstrook en een afrit verderop
(function () {
  const c = cam();
  const s = nieuw('pechstrook-file', 'File op de autosnelweg, je afrit komt eraan',
    'Zicht door de voorruit op een autosnelweg met twee rijstroken in jouw richting. Je staat in de file op de rechtse rijstrook. Rechts van de rijbaan ligt de pechstrook, afgebakend met een doorlopende witte streep; de pechstrook is leeg. Rechts staat een blauw wegwijsbord met een schuine pijl naar rechts en de afstand 300 m tot de afrit.');
  lucht(s, c, '#a9bfd6', '#e3e9ef'); land(s, c, '#86ad69');
  for (let Z = 18; Z < 260; Z += 20) { boom(s, c, -15, Z, 9); boom(s, c, 14, Z + 10, 8); }
  grond(s, c, -9.0, 5.4, 3, 400, '#555b63');
  grond(s, c, -10.3, -9.0, 3, 400, '#8d949e');
  for (let Z = 3; Z < 400; Z += 3) { muur(s, c, -9.4, Z, Z + 3, 0.4, 0.75, '#a9b0b8'); muur(s, c, 5.9, Z, Z + 3, 0.4, 0.75, '#a9b0b8'); }
  streep(s, c, -8.7); streep(s, c, 1.95, 3, 400, 0.2); streep(s, c, 5.2);
  onderbroken(s, c, -5.25);
  [[-3.5, 8.5, '#2f6fd6'], [-3.5, 16, '#9aa3ad'], [-3.5, 25, '#ececec'], [0, 9.5, '#f0b429'], [0, 18, '#d64545'], [0, 27, '#2ea36b'], [-3.5, 35, '#d64545'], [0, 37, '#9aa3ad'], [0, 48, '#ececec'], [-3.5, 47, '#2f6fd6']]
    .sort((a, b) => b[1] - a[1]).forEach(([X, Z, col]) => autoAchter(s, c, X, Z, col, { rem: true }));
  afritBord(s, c, 6.4, 20, '300 m');
  cockpit(s);
  done(s, 'snelweg-pechstrook-reddingsstrook', ['SNWG-001', 'SNWG-002']);
})();

// =====================================================================
// 04. Oprit: invoegen bij druk verkeer
(function () {
  const c = cam();
  const s = nieuw('oprit-druk', 'Op de invoegstrook van een autosnelweg',
    'Zicht door de voorruit vanaf de invoegstrook van een autosnelweg. Je rijdt op de invoegstrook rechts. Links daarvan, achter een brede onderbroken streep, liggen twee rijstroken van de autosnelweg met druk verkeer: op de rechtse rijstrook rijden de auto’s dicht achter elkaar, ook vlak naast je. Verderop loopt de invoegstrook smal uit en houdt ze op.');
  lucht(s, c); land(s, c);
  for (let Z = 18; Z < 260; Z += 20) { boom(s, c, -17, Z, 9); boom(s, c, 8, Z + 6, 8); }
  grond(s, c, -9.0, -1.75, 3, 400, '#555b63');
  // invoegstrook die versmalt tussen Z=34 en Z=70
  poly(s, [c.p(-1.75, 1.1), c.p(1.9, 1.1), c.p(1.9, 34), c.p(-1.75, 70)], '#5a6069');
  poly(s, [c.p(1.75, 1.1), c.p(1.95, 1.1), c.p(1.95, 34), c.p(1.75, 34)], '#fff');
  poly(s, [c.p(1.75, 34), c.p(1.95, 34), c.p(-1.6, 70), c.p(-1.75, 70)], '#fff');
  for (let Z = 1.1; Z < 66; Z += 2) grond(s, c, -1.95, -1.55, Z, Z + 1, '#fff');
  streep(s, c, -1.7, 70, 400, 0.15);
  onderbroken(s, c, -5.4);
  streep(s, c, -8.8);
  [[-3.6, 5.2, '#9aa3ad'], [-3.6, 11, '#d64545'], [-3.6, 17, '#2f6fd6'], [-3.6, 24, '#ececec'], [-3.6, 32, '#f0b429'], [-7.1, 14, '#2ea36b'], [-7.1, 30, '#9aa3ad'], [-3.6, 41, '#8e5bd1'], [-3.6, 52, '#ececec']]
    .sort((a, b) => b[1] - a[1]).forEach(([X, Z, col]) => autoAchter(s, c, X, Z, col));
  cockpit(s);
  done(s, 'snelweg-op-en-afrit', ['SNWG-001']);
})();

// =====================================================================
// 05. Afrit gemist
(function () {
  const c = cam({ F: 500, vx: 330 });
  const s = nieuw('afrit-gemist', 'De afrit ligt al naast je',
    'Zicht door de voorruit op een autosnelweg met twee rijstroken in jouw richting. Je rijdt op de rechtse rijstrook. Rechts loopt de afrit al weg van de autosnelweg. Tussen jouw rijstrook en de afrit ligt een driehoekig vlak dat aan beide kanten begrensd is door een doorlopende witte streep en helemaal gevuld is met evenwijdige schuine witte strepen. Waar dat vlak eindigt, staat een vangrail en loopt rechts naast je rijstrook weer een pechstrook. Op een groot blauw bord boven de afrit staat een schuine pijl naar rechts.');
  lucht(s, c); land(s, c);
  const XL = (Z) => 2.6 + 0.13 * Z; // linkerrand van de afrit
  const NEUS = 34; // einde van het verdrijvingsvlak
  for (let Z = 18; Z < 260; Z += 20) { boom(s, c, -15, Z, 9); boom(s, c, XL(Z + 6) + 9, Z + 6, 8); }
  grond(s, c, -8.9, 2.0, 3, 400, '#555b63');
  // afrit: rijstrook die naar rechts wegloopt
  const zs = [1.1, 3, 6, 10, 15, 22, 30, 40, 55, 75, 100, 140, 200, 280, 400];
  poly(s, zs.map((Z) => c.p(XL(Z), Z)).concat(zs.slice().reverse().map((Z) => c.p(XL(Z) + 4.0, Z))), '#5a6069');
  // pechstrook voorbij het verdrijvingsvlak
  grond(s, c, 2.0, 4.4, NEUS, 400, '#5a6069');
  // verdrijvingsvlak: driehoek tussen rijstrook en afrit, gevuld met evenwijdige schuine strepen
  const rand = [c.p(2.05, 1.1), c.p(2.05, NEUS)].concat([NEUS, 28, 22, 16, 10, 6, 3, 1.1].map((Z) => c.p(XL(Z), Z)));
  poly(s, rand, '#555b63');
  s.defs.push(`<clipPath id="verdrijf"><polygon points="${pts(rand)}"/></clipPath>`);
  const knipZ = (q, zmin) => { // veelhoek (X,Z) afknippen op Z >= zmin
    const uit = [];
    for (let i = 0; i < q.length; i++) {
      const a = q[i], b = q[(i + 1) % q.length], ina = a[1] >= zmin, inb = b[1] >= zmin;
      if (ina) uit.push(a);
      if (ina !== inb) { const t = (zmin - a[1]) / (b[1] - a[1]); uit.push([a[0] + t * (b[0] - a[0]), zmin]); }
    }
    return uit;
  };
  let g = '';
  for (let z = -14; z < NEUS; z += 2.0) {
    const q = knipZ([[1.6, z], [1.6, z + 0.6], [9.6, z + 8.6], [9.6, z + 8]], 1.15);
    if (q.length >= 3) g += `<polygon points="${pts(q.map(([X, Z]) => c.p(X, Z)))}" fill="#fff"/>`;
  }
  s.add(`<g clip-path="url(#verdrijf)">${g}</g>`);
  // doorlopende witte strepen: rand van je rijbaan en linkerrand van de afrit
  streep(s, c, 1.95, 3, 400, 0.2);
  poly(s, zs.map((Z) => c.p(XL(Z), Z)).concat(zs.slice().reverse().map((Z) => c.p(XL(Z) + 0.2, Z))), '#fff');
  poly(s, zs.map((Z) => c.p(XL(Z) + 3.7, Z)).concat(zs.slice().reverse().map((Z) => c.p(XL(Z) + 3.85, Z))), '#fff');
  streep(s, c, 4.3, NEUS, 400, 0.15);
  for (let Z = NEUS; Z < 400; Z += 3) muur(s, c, 4.8, Z, Z + 3, 0.4, 0.75, '#a9b0b8');
  streep(s, c, -8.6); onderbroken(s, c, -1.75);
  autoAchter(s, c, -3.5, 40, '#9aa3ad'); autoAchter(s, c, 0, 70, '#d64545');
  // portaalbord boven de afrit
  const Z = 36, k = c.k(Z);
  muur(s, c, 4.8, Z, Z + 0.4, 0, 6.8, '#7d838c'); muur(s, c, 11.5, Z, Z + 0.4, 0, 6.8, '#7d838c');
  const [x1, y1] = c.p(5.4, Z, 6.8), [x2] = c.p(11.0, Z, 6.8);
  s.rect(x1, y1, x2 - x1, 2.0 * k, '#1f4fa8', `rx="${f(0.1 * k)}" stroke="#fff" stroke-width="${f(0.05 * k)}"`);
  const ax = (x1 + x2) / 2 - 0.6 * k, ay = y1 + 1.55 * k;
  s.add(`<path d="M ${f(ax)} ${f(ay)} L ${f(ax + 0.9 * k)} ${f(ay - 0.9 * k)}" stroke="#fff" stroke-width="${f(0.18 * k)}" stroke-linecap="round"/>`);
  s.add(`<polygon points="${pts([[ax + 1.1 * k, ay - 1.1 * k], [ax + 0.45 * k, ay - 1.0 * k], [ax + 1.0 * k, ay - 0.45 * k]])}" fill="#fff"/>`);
  cockpit(s);
  done(s, 'snelweg-verboden-manoeuvres', ['SNWG-001']);
})();

// =====================================================================
// 06. Reddingsstrook bij drie rijstroken (bovenaanzicht)
(function () {
  const s = nieuw('reddingsstrook-drie', 'File op een autosnelweg met drie rijstroken',
    'Bovenaanzicht van een autosnelweg met drie rijstroken in dezelfde richting, naar boven. Rechts ligt de pechstrook, links de middenberm met een vangrail. Er ontstaat file: op elke rijstrook staan auto’s achter elkaar. Jouw auto is blauw en staat op de middelste rijstrook; erbij staat het woord jij.', '#86b96b');
  const x0 = 210, lw = 100;
  s.rect(x0 - 40, 0, 40, H, '#7a8a6a');
  s.rect(x0 - 12, 0, 6, H, '#a9b0b8');
  s.rect(x0, 0, lw * 3 + 70, H, C.road);
  s.rect(x0 + 6, 0, 5, H, '#fff');
  s.rect(x0 + lw * 3 - 2, 0, 6, H, '#fff');
  s.rect(x0 + lw * 3 + 4, 0, 66, H, '#5a606a');
  s.rect(x0 + lw * 3 + 76, 0, 6, H, '#a9b0b8');
  [1, 2].forEach((i) => { for (let y = 10; y < H; y += 60) s.rect(x0 + i * lw - 2.5, y, 5, 32, '#fff'); });
  const kl = ['grijs', 'rood', 'geel', 'groen', 'wit', 'oranje', 'paars'];
  let n = 0;
  [0, 1, 2].forEach((i) => {
    [90, 200, 310, 420].forEach((y) => {
      const mid = i === 1 && y === 420;
      s.car(x0 + i * lw + lw / 2, y + (i === 1 ? 20 : i * 8), 0, mid ? 'blauw' : kl[n++ % kl.length], null, { brake: true });
    });
  });
  s.label(x0 + lw * 1.5, 520, 'jij', { size: 20 });
  done(s, 'snelweg-pechstrook-reddingsstrook', ['SNWG-001', 'PLAA-001']);
})();

// =====================================================================
// 07. Ritsen: je rijstrook houdt op door werken
(function () {
  const c = cam();
  const s = nieuw('ritsen-werken', 'Een rijstrook die ophoudt',
    'Zicht door de voorruit op een weg met twee rijstroken in jouw richting, gescheiden door een onderbroken streep. Je rijdt op de rechtse rijstrook. Verderop is de rechtse rijstrook afgesloten door wegwerkzaamheden: rood-witte schrikhekken en oranje kegels staan schuin over de rijstrook. Ervoor staat een driehoekig bord met een werkman. Er is file: op de linkse rijstrook staan de auto’s dicht achter elkaar bijna stil, de remlichten branden. Op jouw rijstrook is er nog plaats tot aan de afsluiting.');
  lucht(s, c); land(s, c);
  for (let Z = 18; Z < 260; Z += 18) { boom(s, c, -14, Z, 9); boom(s, c, 10, Z + 6, 8); }
  grond(s, c, -6.4, 2.4, 3, 400, '#555b63');
  streep(s, c, -6.0); streep(s, c, 2.0);
  onderbroken(s, c, -1.75);
  // afsluiting van rechtse rijstrook vanaf Z=55
  for (let i = 0; i < 6; i++) {
    const Z = 17 + i * 4, X = 1.6 - i * 0.62;
    const k = c.k(Z), [x, y] = c.p(X, Z);
    s.rect(x - 0.55 * k, y - 1.0 * k, 1.1 * k, 0.3 * k, '#fff', `stroke="#d63a3a" stroke-width="${f(0.04 * k)}"`);
    for (let j = 0; j < 4; j++) s.rect(x - 0.55 * k + j * 0.28 * k, y - 1.0 * k, 0.14 * k, 0.3 * k, '#d63a3a');
    s.rect(x - 0.5 * k, y - 0.7 * k, 0.06 * k, 0.7 * k, '#666'); s.rect(x + 0.44 * k, y - 0.7 * k, 0.06 * k, 0.7 * k, '#666');
  }
  for (let Z = 42; Z < 200; Z += 8) { const k = c.k(Z), [x, y] = c.p(-1.4, Z); s.add(`<polygon points="${pts([[x - 0.2 * k, y], [x + 0.2 * k, y], [x, y - 0.7 * k]])}" fill="#f08a1c"/>`); }
  bord(s, c, 'A31', 3.2, 11, 0.9);
  [[-3.5, 7.5, '#9aa3ad'], [-3.5, 13, '#ececec'], [-3.5, 18.5, '#2ea36b'], [-3.5, 24, '#d64545'], [-3.5, 29.5, '#f0b429'],
    [-3.5, 35, '#2f6fd6'], [-3.5, 40.5, '#ececec'], [-3.5, 46, '#8e5bd1'], [-3.5, 51.5, '#9aa3ad'], [-3.5, 57, '#d64545']]
    .sort((a, b) => b[1] - a[1]).forEach(([X, Z, col]) => autoAchter(s, c, X, Z, col, { rem: true }));
  cockpit(s);
  done(s, 'ritsen', ['PLAA-001', 'PLAA-004']);
})();

// =====================================================================
// 08. Middenstrookrijder
(function () {
  const c = cam({ F: 470 });
  const s = nieuw('middenstrook', 'Autosnelweg met drie rijstroken',
    'Zicht door de voorruit op een autosnelweg met drie rijstroken in jouw richting. Je rijdt op de rechtse rijstrook. Voor je, op de middelste rijstrook, rijdt een witte bestelwagen trager dan jij. De rechtse rijstrook voor je is helemaal vrij, de linkse ook. Er is weinig verkeer.');
  lucht(s, c); land(s, c);
  for (let Z = 18; Z < 260; Z += 22) { boom(s, c, -18, Z, 9); boom(s, c, 9, Z + 8, 8); }
  grond(s, c, -9.2, 5.4, 3, 400, '#555b63');
  grond(s, c, -10.6, -9.2, 3, 400, '#8d949e');
  for (let Z = 3; Z < 400; Z += 3) muur(s, c, -9.8, Z, Z + 3, 0.4, 0.75, '#a9b0b8');
  streep(s, c, -8.9); streep(s, c, 1.95, 3, 400, 0.2); streep(s, c, 5.1);
  onderbroken(s, c, -1.75); onderbroken(s, c, -5.25);
  const k = c.k(22), [x, y] = c.p(-3.5, 22);
  schaduw(s, x, y, 2 * k, k);
  s.rect(x - 1.0 * k, y - 2.3 * k, 2.0 * k, 2.1 * k, '#f1f1ee', `stroke="${INK}" stroke-width="${f(0.03 * k)}"`);
  s.line(x, y - 2.3 * k, x, y - 0.3 * k, '#b9bec5', f(0.03 * k));
  s.rect(x - 0.95 * k, y - 1.15 * k, 0.3 * k, 0.18 * k, '#b3262a'); s.rect(x + 0.65 * k, y - 1.15 * k, 0.3 * k, 0.18 * k, '#b3262a');
  s.rect(x - 0.9 * k, y - 0.3 * k, 0.4 * k, 0.3 * k, '#15181e'); s.rect(x + 0.5 * k, y - 0.3 * k, 0.4 * k, 0.3 * k, '#15181e');
  cockpit(s);
  done(s, 'snelweg-rijstroken-inhalen', ['SNWG-001', 'SNWG-003']);
})();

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
        for (let r = 0; r < 2; r++) for (let q = 0; q < 2; q++) muur(s, c, X, Z + 1 + q * (len / 2), Z + 1 + q * (len / 2) + 1.4, 2.5 + r * 3, 4 + r * 3, '#cfe3f2');
      }
      Z += len; i++;
    }
  };
  gevels(L - stoep, 'L'); gevels(R + stoep, 'R');
}

// =====================================================================
// 09. Voorligger slaat links af
(function () {
  const c = cam();
  const s = nieuw('voorligger-links', 'Een auto voor je met zijn linker richtingaanwijzer aan',
    'Zicht door de voorruit in een straat in de bebouwde kom met één rijstrook per richting en een onderbroken middenstreep. Voor je staat een rode auto met zijn linker richtingaanwijzer aan. Hij is naar links gegaan, tot tegen de middenstreep, om links een zijstraat in te rijden. Rechts naast hem is er genoeg plaats. Er komen tegenliggers aan.');
  straat(s, c, { L: -5.25, R: 2.9, zijstraten: [{ kant: 'L', z1: 18, z2: 25 }] });
  onderbroken(s, c, -1.75);
  autoVoor(s, c, -3.6, 34, '#ececec'); autoVoor(s, c, -3.6, 60, '#2ea36b');
  autoAchter(s, c, -0.9, 11, '#d64545', { links: true });
  cockpit(s);
  done(s, 'inhalen-regels', ['PLAA-001']);
})();

// ---------- landelijke weg ----------
function landweg(s, c, o = {}) {
  lucht(s, c, o.top, o.bot); land(s, c, o.gras || '#8bb86d');
  for (let Z = 12; Z < 300; Z += 16) { boom(s, c, -9, Z + 4, 8, o.donker); boom(s, c, 7, Z + 10, 8, o.donker); }
  grond(s, c, -5.6, 2.1, 3, 400, o.weg || '#555b63');
  streep(s, c, -5.3, 3, 400, 0.12); streep(s, c, 1.85, 3, 400, 0.12);
  for (let Z = 6; Z < 200; Z += 25) { paal(s, c, -6.2, Z); paal(s, c, 2.7, Z + 10); }
}

// =====================================================================
// 10. Doorlopende streep en een tractor
(function () {
  const c = cam();
  const s = nieuw('tractor-doorlopend', 'Een tractor op een landelijke weg',
    'Zicht door de voorruit op een landelijke weg met één rijstrook per richting buiten de bebouwde kom. In het midden ligt een doorlopende witte streep. Voor je rijdt traag een groene tractor. Er komt geen tegenligger aan.');
  landweg(s, c);
  streep(s, c, -1.75);
  tractorAchter(s, c, 0.1, 13);
  cockpit(s);
  done(s, 'inhaalverbod', ['PLAA-001']);
})();

// =====================================================================
// 11. Doorlopende en onderbroken streep naast elkaar
(function () {
  const c = cam();
  const s = nieuw('dubbele-streep', 'Twee strepen naast elkaar in het midden',
    'Zicht door de voorruit op een weg met één rijstrook per richting buiten de bebouwde kom. In het midden liggen twee strepen naast elkaar: aan jouw kant een doorlopende streep, aan de kant van de tegenliggers een onderbroken streep. Voor je rijdt traag een witte bestelwagen. Er komt geen tegenligger aan.');
  landweg(s, c, { gras: '#93b874' });
  streep(s, c, -1.6, 3, 400, 0.13);
  onderbroken(s, c, -1.95, { b: 0.13 });
  const k = c.k(18), [x, y] = c.p(0.1, 18);
  schaduw(s, x, y, 2 * k, k);
  s.rect(x - 1.0 * k, y - 2.3 * k, 2.0 * k, 2.1 * k, '#f1f1ee', `stroke="${INK}" stroke-width="${f(0.03 * k)}"`);
  s.line(x, y - 2.3 * k, x, y - 0.3 * k, '#b9bec5', f(0.03 * k));
  s.rect(x - 0.95 * k, y - 1.15 * k, 0.3 * k, 0.18 * k, '#b3262a'); s.rect(x + 0.65 * k, y - 1.15 * k, 0.3 * k, 0.18 * k, '#b3262a');
  s.rect(x - 0.9 * k, y - 0.3 * k, 0.4 * k, 0.3 * k, '#15181e'); s.rect(x + 0.5 * k, y - 0.3 * k, 0.4 * k, 0.3 * k, '#15181e');
  cockpit(s);
  done(s, 'inhaalverbod', ['PLAA-001']);
})();

// =====================================================================
// 12. Inhaalverbod en een bromfietser
(function () {
  const c = cam();
  const s = nieuw('inhaalverbod-bromfiets', 'Een bord en een bromfietser',
    'Zicht door de voorruit op een weg met één rijstrook per richting buiten de bebouwde kom, met een onderbroken middenstreep. Rechts staat het ronde bord met een rode en een zwarte auto naast elkaar. Voor je rijdt een bromfietser met helm, op twee wielen. De weg is recht en er komt geen tegenligger aan.');
  landweg(s, c, { gras: '#8fbb6f' });
  onderbroken(s, c, -1.75);
  bord(s, c, 'C35', 3.0, 11, 0.9);
  tweewielerAchter(s, c, 0.9, 13, { brom: true, jas: '#3a3f48' });
  cockpit(s);
  done(s, 'inhaalverbod', ['PLAA-001']);
})();

// =====================================================================
// 13. Voorligger haalt zelf een vrachtwagen in
(function () {
  const c = cam();
  const s = nieuw('voorligger-haalt-in', 'Een auto haalt een vrachtwagen in',
    'Zicht door de voorruit op een weg met één rijstrook per richting buiten de bebouwde kom, met een onderbroken middenstreep. Rechts voor je rijdt een vrachtwagen. Een blauwe auto rijdt links van de middenstreep en is die vrachtwagen aan het inhalen. Jij rijdt achter de vrachtwagen. Er komt geen tegenligger aan.');
  landweg(s, c);
  onderbroken(s, c, -1.75);
  vrachtAchter(s, c, 0, 22);
  autoAchter(s, c, -3.3, 17, '#2f6fd6', { links: true });
  cockpit(s);
  done(s, 'inhaalverbod', ['PLAA-001']);
})();

// =====================================================================
// 14. Kruispunt zonder borden en een fietser
(function () {
  const c = cam();
  const s = nieuw('kruispunt-fietser', 'Een fietser vlak voor een kruispunt',
    'Zicht door de voorruit in een straat in de bebouwde kom, zonder middenstreep. Verderop ligt een kruispunt met een zijstraat links en rechts. Er staan geen verkeersborden en er liggen geen haaientanden. Voor je rijdt een fietser op de rijbaan, vlak voor het kruispunt. Er komt niemand uit de zijstraten en er zijn geen tegenliggers.');
  straat(s, c, { L: -4.0, R: 2.4, zijstraten: [{ kant: 'L', z1: 16, z2: 23 }, { kant: 'R', z1: 16, z2: 23 }] });
  grond(s, c, -4.0, 2.4, 16, 23, '#555b63');
  tweewielerAchter(s, c, 1.3, 12, { jas: '#e0782a' });
  cockpit(s);
  done(s, 'inhaalverbod', ['PLAA-001']);
})();

// =====================================================================
// 15. Ingehaald worden (zicht in de linker buitenspiegel)
(function () {
  const c = cam();
  const s = nieuw('ingehaald-spiegel', 'Een auto in je linker buitenspiegel',
    'Zicht door de voorruit op een weg met één rijstrook per richting buiten de bebouwde kom, met een onderbroken middenstreep. Er komt geen tegenligger aan. Links onderaan zie je je linker buitenspiegel. Daarin zie je een auto die links van de middenstreep rijdt en vlak naast je komt: hij is je aan het inhalen.');
  landweg(s, c);
  onderbroken(s, c, -1.75);
  cockpit(s);
  // buitenspiegel
  s.add('<clipPath id="spiegel"><ellipse cx="96" cy="430" rx="84" ry="56"/></clipPath>');
  s.add('<g clip-path="url(#spiegel)">');
  s.rect(0, 370, 200, 120, '#b9d3e9');
  s.rect(0, 420, 200, 70, '#8bb86d');
  s.add('<polygon points="200,420 205,420 40,490 -40,490" fill="#555b63"/>');
  s.add('<polygon points="150,420 158,420 0,490 -30,490" fill="#555b63"/>');
  s.add('<polygon points="176,420 178,420 70,490 62,490" fill="#fff"/>');
  // inhalende auto in de spiegel (van voren gezien)
  s.add('<g transform="translate(78 452) scale(1.25)">');
  s.add(`<path d="M -26 14 L -26 -2 L -18 -14 L 18 -14 L 26 -2 L 26 14 Z" fill="#2f6fd6" stroke="${INK}" stroke-width="1.5"/>`);
  s.add('<polygon points="-20,-3 -15,-12 15,-12 20,-3" fill="#2c3542"/>');
  s.rect(-24, 2, 10, 4, '#f2f2e6'); s.rect(14, 2, 10, 4, '#f2f2e6');
  s.circle(-26, 4, 3.5, '#ffa000');
  s.add('</g>');
  s.add('</g>');
  s.add(`<ellipse cx="96" cy="430" rx="84" ry="56" fill="none" stroke="#15181e" stroke-width="10"/>`);
  s.add(`<path d="M 175 445 L 205 470" stroke="#15181e" stroke-width="14"/>`);
  done(s, 'inhalen-regels', ['PLAA-001']);
})();

// =====================================================================
// 16. Kruisen met een hindernis aan jouw kant
(function () {
  const c = cam();
  const s = nieuw('kruisen-hindernis', 'Een geparkeerde bestelwagen en een tegenligger',
    'Zicht door de voorruit in een smalle straat in de bebouwde kom zonder middenstreep. Rechts voor je, aan jouw kant van de rijbaan, staat een geparkeerde witte bestelwagen. Er is niet genoeg plaats om er tegelijk met een tegenligger langs te rijden. Er komt een grijze auto tegemoet, aan zijn eigen kant van de straat, ongeveer even ver van de bestelwagen als jij.');
  straat(s, c, { L: -3.2, R: 2.6, stoep: 1.8 });
  // bestelwagen rechts op Z=20
  const k = c.k(14), [x, y] = c.p(1.5, 14);
  schaduw(s, x, y, 2 * k, k);
  s.rect(x - 1.0 * k, y - 2.3 * k, 2.0 * k, 2.1 * k, '#f1f1ee', `stroke="${INK}" stroke-width="${f(0.03 * k)}"`);
  s.line(x, y - 2.3 * k, x, y - 0.3 * k, '#b9bec5', f(0.03 * k));
  s.rect(x - 0.95 * k, y - 1.15 * k, 0.3 * k, 0.18 * k, '#b3262a'); s.rect(x + 0.65 * k, y - 1.15 * k, 0.3 * k, 0.18 * k, '#b3262a');
  s.rect(x - 0.9 * k, y - 0.3 * k, 0.4 * k, 0.3 * k, '#15181e'); s.rect(x + 0.5 * k, y - 0.3 * k, 0.4 * k, 0.3 * k, '#15181e');
  autoVoor(s, c, -1.9, 24, '#9aa3ad');
  cockpit(s);
  done(s, 'kruisen', ['PLAA-001']);
})();

// =====================================================================
// 18. Gele onderbroken streep langs de stoeprand
(function () {
  const c = cam();
  const s = nieuw('gele-streep', 'Een straat met een gele streep langs de rand',
    'Zicht door de voorruit in een straat met eenrichtingsverkeer in de bebouwde kom. Op de rand van het trottoir rechts, over de hele lengte van de straat, ligt een gele onderbroken streep. Er staan geen verkeersborden. Er zijn geen zebrapaden of kruispunten in de buurt.');
  straat(s, c, { L: -3.4, R: 3.2, stoep: 2.4 });
  for (let Z = 3; Z < 200; Z += 2.2) grond(s, c, 3.05, 3.3, Z, Z + 1.1, '#f2c230');
  autoAchter(s, c, -1.0, 60, '#9aa3ad');
  cockpit(s);
  done(s, 'parkeerverbod-plaatsen', ['PLAA-001']);
})();

// =====================================================================
// 19. Bushalte
(function () {
  const c = cam();
  const s = nieuw('bushalte', 'Een bushalte en een vrije plaats erachter',
    'Zicht door de voorruit in een straat in de bebouwde kom. Rechts op het trottoir staat een bushalte met een wachthuisje en een paal met een bord waarop een bus staat. Er staat geen bus. Net voorbij de halte is er langs de rand van de rijbaan een vrije plaats, ongeveer 10 meter na het bord van de halte.');
  straat(s, c, { L: -5.25, R: 2.2, stoep: 2.6 });
  onderbroken(s, c, -1.75);
  // wachthuisje Z 14-20 op X 3.6-4.4
  muur(s, c, 4.5, 9, 14, 0, 2.4, '#9fc4d9', 'opacity=".75" stroke="#55606c" stroke-width="2"');
  front(s, c, 3.7, 4.5, 9, 0, 2.4, '#9fc4d9', 'opacity=".6" stroke="#55606c" stroke-width="2"');
  poly(s, [c.p(3.6, 9, 2.5), c.p(4.6, 9, 2.5), c.p(4.6, 14, 2.5), c.p(3.6, 14, 2.5)], '#55606c');
  // paal met haltebord op Z=21
  const k = c.k(15), [x, y] = c.p(2.9, 15);
  s.rect(x - 0.05 * k, y - 2.8 * k, 0.1 * k, 2.8 * k, '#8d949e');
  s.rect(x - 0.35 * k, y - 3.4 * k, 0.7 * k, 0.6 * k, '#ffffff', `stroke="${INK}" stroke-width="${f(0.03 * k)}" rx="${f(0.05 * k)}"`);
  s.rect(x - 0.24 * k, y - 3.3 * k, 0.48 * k, 0.28 * k, '#2c3542', `rx="${f(0.04 * k)}"`);
  s.rect(x - 0.2 * k, y - 3.27 * k, 0.4 * k, 0.1 * k, '#cfe3f2');
  s.circle(x - 0.14 * k, y - 2.98 * k, f(0.05 * k), INK); s.circle(x + 0.14 * k, y - 2.98 * k, f(0.05 * k), INK);
  autoAchter(s, c, 1.0, 48, '#2ea36b');
  autoVoor(s, c, -3.5, 60, '#ececec');
  cockpit(s);
  done(s, 'parkeerverbod-plaatsen', ['PLAA-001']);
})();

// =====================================================================
// 20. Je eigen inrit
(function () {
  const c = cam();
  const s = nieuw('eigen-inrit', 'Een garagepoort aan de straat',
    'Zicht door de voorruit in een woonstraat in de bebouwde kom. Rechts staat een huis met een garagepoort. Voor de poort is de rand van het trottoir verlaagd, zodat je de garage kan in- en uitrijden. Op de poort hangt geen nummerplaat. Er staan geen verkeersborden.');
  straat(s, c, { L: -5.0, R: 2.2, stoep: 2.0, gat: { kant: 'R', z1: 10, z2: 18 } });
  // huis met garage op X=4.2, Z 10..18
  muur(s, c, 4.2, 10, 18, 0, 6.5, '#d9c6a5', 'stroke="#5c3a28" stroke-width="1"');
  muur(s, c, 4.2, 11.5, 15.5, 0, 2.4, '#e6e8ea', 'stroke="#5b616b" stroke-width="2"');
  for (let i = 1; i < 5; i++) { const [x1, y1] = c.p(4.2, 11.5, i * 0.48), [x2, y2] = c.p(4.2, 15.5, i * 0.48); s.line(x1, y1, x2, y2, '#aeb4ba', 1.5); }
  muur(s, c, 4.2, 16.2, 17.4, 0, 2.1, '#6b4e33');
  muur(s, c, 4.2, 11, 13, 3.6, 5, '#cfe3f2'); muur(s, c, 4.2, 14.5, 16.5, 3.6, 5, '#cfe3f2');
  // verlaagde stoeprand
  grond(s, c, 2.2, 4.2, 11.5, 15.5, '#b3b0a8');
  streep(s, c, 2.2, 11.5, 15.5, 0.14, '#7d838c');
  onderbroken(s, c, -1.4);
  autoAchter(s, c, 1.1, 32, '#9aa3ad');
  cockpit(s);
  done(s, 'parkeerverbod-plaatsen', ['PLAA-001']);
})();

// =====================================================================
// 21. Parkeerschijf instellen
(function () {
  const s = nieuw('parkeerschijf', 'Een parkeerschijf en de klok in je auto',
    'Zicht vanuit de bestuurdersplaats op het dashboard van een geparkeerde auto. Door de voorruit zie je een straat met een blauw parkeerbord met een parkeerschijf erop. Op het schermpje in het dashboard staat het uur: 14.10. Op het dashboard ligt een blauwe parkeerschijf; de pijl staat nog op 12.00.', '#b9d3e9');
  const c = cam({ hor: 200 });
  straat(s, c, { L: -3.0, R: 2.6, stoep: 2.2 });
  bord(s, c, 'E9a_Parkeerschijf', 3.2, 13, 1.0, 1.8);
  autoAchter(s, c, 1.0, 22, '#d64545');
  // dashboard groot
  s.add(`<path d="M -10 ${H} L -10 360 Q 400 320 810 360 L 810 ${H} Z" fill="#1f232b"/>`);
  s.add(`<path d="M -10 360 Q 400 320 810 360" fill="none" stroke="#3a404b" stroke-width="4"/>`);
  dashTekst(s, '14.10');
  // parkeerschijf
  const px = 330, py = 440;
  s.rect(px - 120, py - 85, 240, 170, '#1f5fbf', 'rx="12" stroke="#fff" stroke-width="3"');
  s.circle(px, py + 10, 64, '#ffffff', `stroke="${INK}" stroke-width="2"`);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 2 * Math.PI - Math.PI / 2, r1 = i % 2 ? 54 : 50, r2 = 62;
    s.line(px + r1 * Math.cos(a), py + 10 + r1 * Math.sin(a), px + r2 * Math.cos(a), py + 10 + r2 * Math.sin(a), INK, i % 2 ? 1.5 : 2.5);
  }
  [[0, '12'], [3, '3'], [6, '6'], [9, '9']].forEach(([u, t]) => { const a = (u / 12) * 2 * Math.PI - Math.PI / 2; s.text(px + 38 * Math.cos(a), py + 16 + 38 * Math.sin(a), t, { size: 15, weight: 800 }); });
  s.add(`<polygon points="${px - 7},${py + 10} ${px + 7},${py + 10} ${px},${py - 52}" fill="#d63a3a" stroke="${INK}" stroke-width="1.5"/>`);
  s.circle(px, py + 10, 6, INK);
  s.rect(px - 105, py - 76, 36, 30, '#fff', 'rx="4"'); s.text(px - 87, py - 54, 'P', { size: 24, fill: '#1f5fbf', weight: 900 });
  done(s, 'blauwe-zone-betalend-parkeren', ['PLAA-001']);
})();

// =====================================================================
// 22. Blauw parkeerbord met parkeerschijf, 's avonds
(function () {
  const c = cam();
  const s = nieuw('schijf-avond', 'Parkeren bij een blauw bord met een parkeerschijf',
    'Zicht door de voorruit in een straat in de bebouwde kom, bij schemering. De straatlampen branden. Rechts, vlak voor je, staat een blauw parkeerbord met een P en daaronder een duidelijk zichtbare parkeerschijf; er staan geen uren of dagen op het bord. Langs de rand van de rijbaan is plaats om te parkeren. Op het schermpje in het dashboard staat: di 19.15.');
  straat(s, c, { L: -3.0, R: 2.6, stoep: 2.2 });
  s.rect(0, 0, W, H, '#1c2a4a', 'opacity=".38"');
  for (let Z = 8; Z < 120; Z += 18) { const k = c.k(Z), [x, y] = c.p(3.9, Z); s.rect(x - 0.06 * k, y - 5 * k, 0.12 * k, 5 * k, '#5b616b'); s.circle(x - 0.3 * k, y - 5 * k, f(0.22 * k), '#ffe9a8'); s.circle(x - 0.3 * k, y - 5 * k, f(0.9 * k), '#ffe9a8', 'opacity=".25"'); }
  // P-bord met daaronder een onderbord met het symbool van de parkeerschijf (groot genoeg om op een gsm te zien)
  bord(s, c, 'E9a', 3.0, 8.5, 1.05, 2.15);
  {
    const k = c.k(8.5), [x, y] = c.p(3.0, 8.5);
    const ob = { l: x - 0.36 * k, t: y - 2.1 * k, w: 0.72 * k, h: 0.62 * k };
    s.rect(ob.l, ob.t, ob.w, ob.h, '#fff', `rx="${f(0.04 * k)}" stroke="#1c2230" stroke-width="${f(0.02 * k)}"`);
    const cw = 0.36 * k, ch = 0.5 * k, cx = x - cw / 2, cy = ob.t + 0.06 * k; // blauwe kaart
    s.rect(cx, cy, cw, ch, '#1f4fd0', `rx="${f(0.02 * k)}"`);
    s.rect(cx + 0.025 * k, cy + 0.025 * k, cw - 0.05 * k, ch - 0.05 * k, 'none', `stroke="#fff" stroke-width="${f(0.012 * k)}"`);
    for (let i = 0; i < 3; i++) s.rect(cx + 0.09 * k, cy + (0.07 + i * 0.035) * k, cw - 0.18 * k, 0.015 * k, '#fff');
    s.add(`<path d="M ${f(x - 0.12 * k)} ${f(cy + 0.27 * k)} A ${f(0.12 * k)} ${f(0.09 * k)} 0 0 0 ${f(x + 0.12 * k)} ${f(cy + 0.27 * k)} Z" fill="#fff"/>`);
    s.add(`<polygon points="${pts([[x - 0.03 * k, cy + 0.2 * k], [x + 0.03 * k, cy + 0.2 * k], [x, cy + 0.28 * k]])}" fill="#fff"/>`);
    s.rect(x - 0.05 * k, cy + 0.38 * k, 0.1 * k, 0.09 * k, 'none', `stroke="#fff" stroke-width="${f(0.01 * k)}"`);
    s.text(x, cy + 0.455 * k, 'P', { size: f(0.08 * k), fill: '#fff', weight: 700 });
  }
  autoAchter(s, c, 1.3, 30, '#2f6fd6'); autoAchter(s, c, 1.3, 44, '#9aa3ad');
  cockpit(s);
  dashTekst(s, 'di 19.15');
  done(s, 'blauwe-zone-betalend-parkeren', ['PLAA-001']);
})();

// =====================================================================
// 23. Parkeerverbod: wachten in je auto
(function () {
  const c = cam();
  const s = nieuw('parkeerverbod-wachten', 'Je staat stil naast een parkeerverbodsbord',
    'Zicht door de voorruit in een straat in de bebouwde kom. Je auto staat stil langs de rechterrand van de rijbaan. Vlak voor je, rechts op het trottoir, staat een rond blauw bord met een rode rand en één rode schuine streep. Er hangt geen onderbord. Verder in de straat rijdt een auto weg.');
  straat(s, c, { L: -4.0, R: 2.4, stoep: 2.2 });
  bord(s, c, 'E1', 3.0, 9, 0.75);
  autoAchter(s, c, -1.2, 55, '#f0b429');
  cockpit(s);
  done(s, 'stilstaan-parkeren-definities', ['PLAA-001']);
})();

// =====================================================================
// 24. Werken: oranje en witte strepen door elkaar
(function () {
  const c = cam();
  const s = nieuw('werfstrepen', 'Werken: witte en oranje strepen op de weg',
    'Zicht door de voorruit op een weg met één rijstrook per richting buiten de bebouwde kom. In het midden ligt een witte onderbroken streep die rechtdoor loopt. Over de witte markeringen heen liggen oranje strepen: een oranje doorlopende streep vertrekt vlak voor je bij de witte middenstreep en buigt schuin naar rechts af, en ook de oranje rand van je rijstrook buigt naar rechts, over de verharde berm. Links sluiten rood-witte hekken met oranje kegels de linkerkant van de rijbaan af, waar gewerkt wordt; de tegenligger rijdt daar rechts naast. Rechts staat een driehoekig bord met een werkman. Er komt een tegenligger aan.');
  lucht(s, c); land(s, c);
  for (let Z = 12; Z < 300; Z += 16) { boom(s, c, -10, Z + 4, 8); boom(s, c, 9, Z + 10, 8); }
  grond(s, c, -5.6, 4.0, 3, 400, '#555b63');
  streep(s, c, -5.3, 3, 400, 0.12); streep(s, c, 1.85, 3, 400, 0.12);
  onderbroken(s, c, -1.75);
  // oranje strepen: de middenstreep en de rechterrand buigen naar rechts af
  const OR = '#f28c1a';
  const buig = (x0, x1, z0, z1) => (Z) => (Z <= z0 ? x0 : Z >= z1 ? x1 : x0 + (x1 - x0) * (0.5 - 0.5 * Math.cos(Math.PI * (Z - z0) / (z1 - z0))));
  const lijn = (fx, z0, z1, b) => { const zs = []; for (let Z = z0; Z <= z1; Z *= 1.08) zs.push(Z); zs.push(z1);
    poly(s, zs.map((Z) => c.p(fx(Z) - b / 2, Z)).concat(zs.slice().reverse().map((Z) => c.p(fx(Z) + b / 2, Z))), OR); };
  lijn(buig(-1.75, 0.0, 8, 30), 1.4, 400, 0.15);
  lijn(buig(1.85, 3.7, 8, 30), 1.4, 400, 0.15);
  // werfzone links: hekken dwars over de linkerkant en dan langs de weg, met kegels
  const hek = (X1, X2, Z) => {
    front(s, c, X1, X2, Z, 0.7, 1.0, '#fff', `stroke="#d63a3a" stroke-width="${f(Math.max(0.5, 0.03 * c.k(Z)))}"`);
    const n = 6; for (let j = 0; j < n; j += 2) front(s, c, X1 + (X2 - X1) * j / n, X1 + (X2 - X1) * (j + 1) / n, Z, 0.7, 1.0, '#d63a3a');
    front(s, c, X1 + 0.05, X1 + 0.12, Z, 0, 0.7, '#666'); front(s, c, X2 - 0.12, X2 - 0.05, Z, 0, 0.7, '#666');
  };
  for (let Z = 140; Z >= 26; Z -= 3) {
    muur(s, c, -3.7, Z, Z + 2.6, 0.7, 1.0, '#fff', 'stroke="#d63a3a" stroke-width="0.6"');
    muur(s, c, -3.7, Z + 0.9, Z + 1.7, 0.7, 1.0, '#d63a3a');
    if (Z % 6 === 2) { const k = c.k(Z), [x, y] = c.p(-3.4, Z); s.add(`<polygon points="${pts([[x - 0.2 * k, y], [x + 0.2 * k, y], [x, y - 0.7 * k]])}" fill="#f08a1c"/>`); }
  }
  hek(-5.3, -3.7, 26);
  autoVoor(s, c, -1.8, 48, '#ececec');
  bord(s, c, 'A31', 4.8, 13, 0.9);
  cockpit(s);
  done(s, 'markeringen-strepen', ['BORD-001']);
})();

// =====================================================================
// 25. Achteruitrijden: beeld van de achteruitrijcamera
(function () {
  const s = nieuw('achteruit-camera', 'Het beeld van je achteruitrijcamera',
    'Zicht op het dashboard van je auto. Je staat in een parkeervak en je wil er achteruit uitrijden. In het midden van het dashboard toont het scherm het beeld van de achteruitrijcamera: de witte lijnen van de parkeervakken, de hulplijnen in groen, geel en rood, en een voetganger die vlak achter je auto voorbijloopt.', '#1f232b');
  s.rect(0, 0, W, 210, '#9fb3c6');
  s.rect(0, 150, W, 60, '#6d737c');
  // geparkeerde auto voor je door de voorruit (eenvoudig)
  s.add(`<path d="M 250 210 L 260 160 Q 400 130 540 160 L 550 210 Z" fill="#2ea36b" stroke="${INK}" stroke-width="2"/>`);
  s.add(`<path d="M -10 230 Q 400 190 810 230 L 810 ${H} L -10 ${H} Z" fill="#1f232b"/>`);
  // scherm
  const sx = 220, sy = 250, sw = 360, sh = 230;
  s.rect(sx - 10, sy - 10, sw + 20, sh + 20, '#0b0d11', 'rx="14"');
  s.add(`<clipPath id="scr"><rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="6"/></clipPath><g clip-path="url(#scr)">`);
  s.rect(sx, sy, sw, sh, '#7c8189');
  s.rect(sx, sy, sw, 60, '#a7b3bf');
  s.rect(sx, sy + 60, sw, 30, '#8f6a50');
  [[-150, -200], [150, 200]].forEach(([a, b]) => s.add(`<line x1="${400 + a * 0.4}" y1="${sy + 92}" x2="${400 + b}" y2="${sy + sh}" stroke="#fff" stroke-width="5"/>`));
  // voetganger in beeld
  s.rect(452, sy + 100, 12, 46, '#2c3542'); s.rect(468, sy + 100, 12, 46, '#2c3542');
  s.rect(444, sy + 60, 44, 46, '#b8574b', 'rx="8"'); s.circle(466, sy + 50, 13, '#f1c9a5', `stroke="${INK}" stroke-width="1.5"`);
  // hulplijnen
  s.add(`<path d="M ${400 - 150} ${sy + sh} L ${400 - 95} ${sy + 110}" stroke="#2fe06a" stroke-width="4" fill="none"/><path d="M ${400 + 150} ${sy + sh} L ${400 + 95} ${sy + 110}" stroke="#2fe06a" stroke-width="4" fill="none"/>`);
  s.add(`<path d="M ${400 - 110} ${sy + 150} L ${400 + 110} ${sy + 150}" stroke="#ffd21f" stroke-width="4"/><path d="M ${400 - 135} ${sy + 195} L ${400 + 135} ${sy + 195}" stroke="#ff3a3a" stroke-width="4"/>`);
  s.add('</g>');
  s.text(sx + 34, sy + 26, 'R', { size: 20, fill: '#fff', weight: 900 });
  s.add(`<path d="M 92 ${H + 4} A 118 76 0 0 1 328 ${H + 4}" fill="none" stroke="#0b0d11" stroke-width="20"/>`);
  done(s, 'keren-achteruitrijden', ['PLAA-001']);
})();

// =====================================================================
// 26. Autoweg met een opening in de middenberm
(function () {
  const c = cam();
  const s = nieuw('autoweg-middenberm', 'Een opening in de middenberm',
    'Zicht door de voorruit op een weg met twee rijstroken in jouw richting en een middenberm met gras en een vangrail. Rechts staat een blauw vierkant bord met een witte auto erop. Je rijdt op de linkse rijstrook. Verderop is er een opening in de middenberm, zonder vangrail, waar je naar de rijbaan in de andere richting zou kunnen rijden. Er rijdt een auto aan de andere kant.');
  lucht(s, c); land(s, c);
  for (let Z = 18; Z < 260; Z += 22) { boom(s, c, -22, Z, 9); boom(s, c, 13, Z + 8, 8); }
  // jouw rijbaan: X -1.75 .. 5.25 (jij links)
  grond(s, c, -1.9, 5.6, 3, 400, '#555b63');
  grond(s, c, -6.0, -1.9, 3, 400, '#78a35e');
  grond(s, c, -13.0, -6.0, 3, 400, '#555b63');
  grond(s, c, -6.0, -1.9, 15, 23, '#6a6e74');
  for (let Z = 3; Z < 400; Z += 3) if (Z + 3 <= 15 || Z >= 23) muur(s, c, -3.9, Z, Z + 3, 0.4, 0.75, '#a9b0b8');
  streep(s, c, -1.6); streep(s, c, 5.3); streep(s, c, -6.3); onderbroken(s, c, 1.75);
  autoVoor(s, c, -9.5, 45, '#d64545');
  bord(s, c, 'F9', 6.2, 18, 1.0);
  cockpit(s);
  done(s, 'snelweg-verboden-manoeuvres', ['SNWG-001']);
})();

// =====================================================================
// 27. Voorsorteren: de gps zegt links
(function () {
  const c = cam();
  const s = nieuw('voorsorteren-gps', 'Twee rijstroken met pijlen voor een kruispunt',
    'Zicht door de voorruit op een weg met twee rijstroken in jouw richting voor een kruispunt met verkeerslichten. Op de linkse rijstrook staat een pijl naar links, op de rechtse rijstrook een pijl rechtdoor. Je rijdt op de rechtse rijstrook. Tussen de twee rijstroken ligt hier een doorlopende witte streep. Naast je op de linkse rijstrook rijden auto’s. Op het scherm van je gps in het dashboard staat een pijl naar links.');
  straat(s, c, { L: -5.6, R: 2.0, stoep: 2.4, z0: 4 });
  // middenberm links ervan (tegenrichting niet zichtbaar): verhoogde rand
  streep(s, c, -1.75, 3, 45, 0.15);
  onderbroken(s, c, -1.75, { z0: 45, z1: 120 });
  const pijl = (X, Z, soort) => {
    const P = (u, v) => c.p(X + u, Z + v);
    if (soort === 'recht') poly(s, [P(-0.15, 0), P(0.15, 0), P(0.15, 3.2), P(0.5, 3.2), P(0, 5), P(-0.5, 3.2), P(-0.15, 3.2)], '#fff');
    else poly(s, [P(0.0, 0), P(0.3, 0), P(0.3, 3.6), P(-0.7, 3.6), P(-0.7, 4.3), P(-1.5, 3.4), P(-0.7, 2.5), P(-0.7, 3.2), P(0.0, 3.2)], '#fff');
  };
  pijl(0, 8, 'recht'); pijl(-3.4, 8.5, 'links'); pijl(0, 28, 'recht'); pijl(-3.4, 28, 'links');
  grond(s, c, -5.6, 2.0, 40, 40.5, '#fff');
  autoAchter(s, c, -3.5, 15, '#9aa3ad', { links: true }); autoAchter(s, c, -3.5, 24, '#ececec', { links: true });
  // verkeerslicht rechts
  const k = c.k(42), [x, y] = c.p(2.8, 42);
  s.rect(x - 0.06 * k, y - 3 * k, 0.12 * k, 3 * k, '#5b616b');
  s.rect(x - 0.22 * k, y - 4.1 * k, 0.44 * k, 1.1 * k, '#1d2026', `rx="${f(0.06 * k)}"`);
  s.circle(x, y - 3.25 * k, f(0.12 * k), '#33e07a');
  cockpit(s, { scherm: true });
  s.add(`<polygon points="${pts([[388, H - 17], [412, H - 17], [412, H - 23], [388, H - 23]])}" fill="#9fe3ff"/>`);
  s.add(`<polygon points="378,${H - 20} 392,${H - 28} 392,${H - 12}" fill="#9fe3ff"/>`);
  done(s, 'voorsorteren', ['PLAA-001']);
})();

// =====================================================================
// 28. Nacht: de tegenligger knippert met zijn grootlicht
(function () {
  const c = cam();
  const s = nieuw('nacht-knipperen', 'Nacht: een tegenligger knippert met zijn lichten',
    'Zicht door de voorruit bij nacht op een onverlichte weg met één rijstrook per richting buiten de bebouwde kom. Je eigen grootlicht verlicht de weg ver voor je. Er komt een tegenligger aan, die snel na elkaar zijn grootlicht aan en uit doet: zijn koplampen stralen fel.', '#0a0d14');
  s.defs.push('<radialGradient id="gloed"><stop offset="0" stop-color="#fffbe6" stop-opacity="1"/><stop offset=".35" stop-color="#fff3b0" stop-opacity=".7"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient>');
  s.defs.push('<linearGradient id="bundel" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff4b8" stop-opacity=".55"/><stop offset="1" stop-color="#fff4b8" stop-opacity="0"/></linearGradient>');
  s.rect(0, 0, W, c.hor, '#0d1322'); s.rect(0, c.hor, W, H - c.hor, '#111a14');
  for (let i = 0; i < 25; i++) s.circle((i * 137) % W, (i * 53) % (c.hor - 20), 1.3, '#e8ecf5', 'opacity=".7"');
  for (let Z = 12; Z < 300; Z += 16) { boom(s, c, -9, Z + 4, 8, true); boom(s, c, 7, Z + 10, 8, true); }
  grond(s, c, -5.6, 2.1, 3, 400, '#24282f');
  poly(s, [c.p(-2.2, 3), c.p(2.1, 3), c.p(3.0, 90), c.p(-4.0, 90)], 'url(#bundel)');
  streep(s, c, -5.3, 3, 400, 0.12, '#9ea3ab'); streep(s, c, 1.85, 3, 400, 0.12, '#cfd3d9');
  onderbroken(s, c, -1.75, { col: '#d9dde2' });
  for (let Z = 6; Z < 120; Z += 25) paal(s, c, 2.7, Z + 10);
  autoVoor(s, c, -3.5, 60, '#3a3f48', { nacht: true, groot: true });
  cockpit(s, { kap: '#1b2333' });
  done(s, 'gedrag-grootlicht-dimlicht', ['GEDR-001']);
})();

// =====================================================================
// 29. Lichte mist, je ziet nog ver
(function () {
  const c = cam();
  const MIST = '#d6dadd';
  const s = nieuw('lichte-mist', 'Lichte mist op een weg buiten de bebouwde kom',
    'Zicht door de voorruit op een weg met één rijstrook per richting buiten de bebouwde kom, overdag. Er hangt lichte mist: dichtbij is alles scherp, hoe verder weg, hoe grijzer. De reflectorpaaltjes langs de weg en een auto een eind voor je zijn nog goed te zien; pas heel ver weg verdwijnen de bomen in de mist. Het regent niet en het wegdek is droog.', MIST);
  const verval = (Z) => Math.exp(-Z / 100); // zichtbaarheid: contrast neemt af met de afstand
  lucht(s, c, '#cfd4d8', MIST); land(s, c, '#8fa77c');
  grond(s, c, -5.6, 2.1, 3, 400, '#5c6168');
  streep(s, c, -5.3, 3, 400, 0.12); streep(s, c, 1.85, 3, 400, 0.12);
  onderbroken(s, c, -1.75);
  // mist over de grond, sterker naar de horizon toe
  const stops = [0, 2, 5, 10, 20, 40, 80, 160, 320].map((dy) => { const Z = dy ? (c.F * c.h) / dy : 1e4; return `<stop offset="${f(dy / 320)}" stop-color="${MIST}" stop-opacity="${f(1 - verval(Z))}"/>`; }).join('');
  s.defs.push(`<linearGradient id="grondmist" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient>`);
  s.rect(0, c.hor, W, 320, 'url(#grondmist)');
  // voorwerpen van ver naar dichtbij, elk met de mist van zijn afstand
  const items = [];
  for (let Z = 12; Z < 400; Z += 16) { items.push([Z + 4, () => boom(s, c, -9, Z + 4, 8)]); items.push([Z + 10, () => boom(s, c, 7, Z + 10, 8)]); }
  for (let Z = 6; Z < 400; Z += 25) { items.push([Z, () => paal(s, c, -6.2, Z)]); items.push([Z + 10, () => paal(s, c, 2.7, Z + 10)]); }
  items.push([75, () => autoAchter(s, c, 0, 75, '#d64545')]);
  // eerst het voorwerp zelf, daarna hetzelfde silhouet in mistkleur erover (hoe verder, hoe dekkender)
  items.sort((a, b) => b[0] - a[0]).forEach(([Z, teken]) => {
    const n0 = s.b.length; teken();
    const sil = s.b.slice(n0).map((x) => x.replace(/fill="[^"]*"/g, `fill="${MIST}"`).replace(/stroke="[^"]*"/g, `stroke="${MIST}"`));
    s.add(`<g opacity="${f(1 - verval(Z))}">${sil.join('')}</g>`);
  });
  cockpit(s, { kap: '#3a4a63' });
  done(s, 'gedrag-mistlichten', ['GEDR-001']);
})();

// =====================================================================
// 30. Nat wegdek achter een vrachtwagen op de autosnelweg
(function () {
  const c = cam();
  const s = nieuw('nat-volgafstand', 'Achter een vrachtwagen op een natte autosnelweg',
    'Zicht door de voorruit op een autosnelweg met twee rijstroken in jouw richting. Het heeft geregend en het wegdek is nat. Je rijdt op de rechtse rijstrook achter een vrachtwagen die waterstof opspat. Langs de rechterkant van de weg staan paaltjes op gelijke afstand. Het is niet donker en het regent niet meer hard.', '#9aa5b1');
  s.defs.push('<filter id="blur"><feGaussianBlur stdDeviation="6"/></filter>');
  lucht(s, c, '#8f9aa6', '#c3cad2'); land(s, c, '#7a9963');
  for (let Z = 18; Z < 260; Z += 22) { boom(s, c, -15, Z, 9); boom(s, c, 11, Z + 8, 8); }
  grond(s, c, -9.0, 5.4, 3, 400, '#40454c');
  grond(s, c, -10.3, -9.0, 3, 400, '#8d949e');
  for (let Z = 3; Z < 400; Z += 3) muur(s, c, -9.4, Z, Z + 3, 0.4, 0.75, '#a9b0b8');
  streep(s, c, -8.7); streep(s, c, 1.95, 3, 400, 0.2); streep(s, c, 5.2);
  onderbroken(s, c, -5.25);
  for (let Z = 8; Z < 200; Z += 50) paal(s, c, 6.0, Z);
  vrachtAchter(s, c, 0, 24, { col: '#e3e6ea' });
  const k = c.k(24), [x, y] = c.p(0, 24);
  s.add(`<ellipse cx="${f(x)}" cy="${f(y - 0.4 * k)}" rx="${f(2.2 * k)}" ry="${f(0.9 * k)}" fill="#e9eef3" opacity=".75" filter="url(#blur)"/>`);
  autoAchter(s, c, -3.5, 70, '#9aa3ad');
  cockpit(s, { kap: '#3a4252' });
  done(s, 'gedrag-volgafstand', ['GEDR-001']);
})();

// ---------- registratie ----------
const idx = REG.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-examen-weg.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + ' examenbeelden (weg) geschreven');
