'use strict';
// Examenbeelden voor het thema 'snelweg' (autosnelweg en autoweg: oprit en invoegen, rijstroken, lichten en
// lichtborden boven de rijstroken, minimumsnelheid, pechstrook, pech, file en reddingsstrook, tunnel, autoweg).
// Genereert site/img/schemas/schema-ex-snelweg-*.svg en data/schemas-extra-examen-snelweg.json.
// Gebruik: node scripts/schemas/examen-snelweg.js
// Stijl: zoals op het theorie-examen, meestal vanuit de bestuurdersplaats (zicht door de voorruit, met
// motorkap en dashboard onderaan), soms van bovenaf. Rechts rijdend verkeer (Belgie). Geen tekst die het
// antwoord verraadt, geen bordcodes of artikelnummers in zichtbare tekst. Elke SVG heeft <title> + <desc>.
// Helpers overgenomen uit scripts/schemas/examen-weg.js (gekopieerd, niet gedeeld).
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
  return new Svg('schema-ex-snelweg-' + naam, titel, desc, { w: W, h: H, bg });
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


// ---------- extra helpers voor de autosnelweg ----------
// autosnelweg met n rijstroken in jouw richting; R = X van de rechterrand (doorlopende streep) van de rechtse rijstrook.
// Geeft { L, R, strook(i) } terug; strook(0) = midden van de rechtse rijstrook.
function snelweg(s, c, o = {}) {
  const n = o.n || 2, R = o.R == null ? 1.75 : o.R, Lw = 3.5, L = R - n * Lw;
  const pech = o.pech !== false, pw = o.pw || 3.0;
  if (!o.geenLucht) { lucht(s, c, o.top, o.bot); land(s, c, o.gras); }
  if (o.bomen !== false) for (let Z = 18; Z < 260; Z += 21) { boom(s, c, L - 9, Z, 9, o.donker); boom(s, c, R + (pech ? pw : 0) + 7, Z + 9, 8, o.donker); }
  const weg = o.weg || '#555b63';
  grond(s, c, L - 0.7, R + (pech ? pw : 0.6), 3, 400, weg);
  // middenberm met vangrail
  grond(s, c, L - 2.2, L - 0.7, 3, 400, o.berm || '#7f8b6e');
  for (let Z = 3; Z < 400; Z += 3) muur(s, c, L - 1.5, Z, Z + 3, 0.4, 0.75, '#a9b0b8');
  streep(s, c, L - 0.35);
  streep(s, c, R, 3, 400, 0.2);
  for (let i = 1; i < n; i++) onderbroken(s, c, L + i * Lw);
  if (pech) {
    grond(s, c, R + 0.1, R + pw, 3, 400, o.pechKleur || '#5d636c');
    if (o.vangrailRechts !== false) for (let Z = 3; Z < 400; Z += 3) muur(s, c, R + pw + 0.4, Z, Z + 3, 0.4, 0.75, '#a9b0b8');
  }
  return { L, R, strook: (i) => R - Lw / 2 - i * Lw };
}
// portaal over de weg
function portaal(s, c, Z, X1, X2, hgt = 6.6, col = '#6f757e') {
  muur(s, c, X1, Z, Z + 0.4, 0, hgt, col); muur(s, c, X2, Z, Z + 0.4, 0, hgt, col);
  poly(s, [c.p(X1, Z, hgt), c.p(X2, Z, hgt), c.p(X2, Z, hgt - 0.5), c.p(X1, Z, hgt - 0.5)], col);
}
// lichtpaneel boven een rijstrook: soort = 'x', 'pijl', 'oranjeL', 'oranjeR', 'uit' of een getal (snelheid)
function paneel(s, c, X, Z, Y, soort, tsz = 0.36) {
  const k = c.k(Z), [x, y] = c.p(X, Z, Y), sz = 1.5 * k;
  s.rect(x - sz / 2, y, sz, sz, '#0b0d11', `rx="${f(0.08 * k)}" stroke="#555" stroke-width="${f(0.04 * k)}"`);
  const sw = f(0.14 * k);
  if (soort === 'x') {
    s.line(x - sz * 0.3, y + sz * 0.2, x + sz * 0.3, y + sz * 0.8, '#ff2a2a', sw, 'stroke-linecap="round"');
    s.line(x + sz * 0.3, y + sz * 0.2, x - sz * 0.3, y + sz * 0.8, '#ff2a2a', sw, 'stroke-linecap="round"');
  } else if (soort === 'pijl') {
    s.line(x, y + sz * 0.18, x, y + sz * 0.62, '#33e07a', sw, 'stroke-linecap="round"');
    s.add(`<polygon points="${pts([[x - sz * 0.26, y + sz * 0.55], [x + sz * 0.26, y + sz * 0.55], [x, y + sz * 0.84]])}" fill="#33e07a"/>`);
  } else if (soort === 'oranjeL' || soort === 'oranjeR') {
    const d = soort === 'oranjeL' ? -1 : 1;
    const x0 = x - d * sz * 0.25, y0 = y + sz * 0.22, x1 = x + d * sz * 0.12, y1 = y + sz * 0.6;
    s.line(x0, y0, x1, y1, '#ffa31a', sw, 'stroke-linecap="round"');
    const ex = x + d * sz * 0.26, ey = y + sz * 0.8;
    s.add(`<polygon points="${pts([[ex, ey], [ex - d * sz * 0.36, ey - sz * 0.06], [ex - d * sz * 0.04, ey - sz * 0.36]])}" fill="#ffa31a"/>`);
    s.circle(x, y + sz / 2, f(sz * 0.62), '#ffa31a', 'opacity=".14"');
  } else if (typeof soort === 'number') {
    s.circle(x, y + sz / 2, f(sz * 0.4), 'none', `stroke="#ff3030" stroke-width="${f(0.13 * k)}"`);
    s.text(x, y + sz * (0.5 + tsz * 0.36), String(soort), { size: f(sz * tsz), fill: '#fff2c8', weight: 800 });
    if (soort && sz > 10) s.circle(x, y + sz / 2, f(sz * 0.7), '#ff6a3a', 'opacity=".12"');
  }
}
// binnenspiegel bovenaan, eventueel met blauwe zwaailichten erin
function binnenspiegel(s, o = {}) {
  s.rect(330, 10, 140, 46, '#2b3038', 'rx="12" stroke="#11141a" stroke-width="4"');
  s.rect(338, 16, 124, 34, o.nacht ? '#1d2430' : '#9fb6cc', 'rx="8"');
  s.rect(338, 36, 124, 14, o.nacht ? '#262a31' : '#5a606a', 'rx="4"');
  if (o.zwaai) {
    [[385, 30], [415, 30]].forEach(([x, y]) => { s.circle(x, y, 13, '#2f7bff', 'opacity=".35"'); s.circle(x, y, 5, '#bcd6ff'); });
    s.rect(378, 33, 44, 12, '#f3f3f0', 'rx="3"');
  }
  if (o.auto) { // een auto dicht achter je
    s.add('<path d="M 372 50 L 376 34 Q 378 29 384 29 L 416 29 Q 422 29 424 34 L 428 50 Z" fill="' + o.auto + '" stroke="#11141a" stroke-width="1.5"/>');
    s.add('<polygon points="380,38 384,31 416,31 420,38" fill="#2c3542"/>');
    s.rect(374, 41, 8, 4, '#f2f2e6'); s.rect(418, 41, 8, 4, '#f2f2e6');
  }
  s.rect(396, 0, 8, 12, '#2b3038');
}
// motorfiets van achteren
function motorAchter(s, c, X, Z) {
  const k = c.k(Z), [x, y] = c.p(X, Z);
  schaduw(s, x, y, 0.8 * k, k);
  s.rect(x - 0.07 * k, y - 0.62 * k, 0.14 * k, 0.62 * k, '#15181e', `rx="${f(0.05 * k)}"`);
  s.rect(x - 0.3 * k, y - 1.0 * k, 0.6 * k, 0.42 * k, '#30353d', `rx="${f(0.08 * k)}"`);
  s.rect(x - 0.12 * k, y - 0.72 * k, 0.24 * k, 0.08 * k, '#e03030');
  s.add(`<path d="M ${f(x - 0.27 * k)} ${f(y - 0.95 * k)} L ${f(x - 0.24 * k)} ${f(y - 1.6 * k)} L ${f(x + 0.24 * k)} ${f(y - 1.6 * k)} L ${f(x + 0.27 * k)} ${f(y - 0.95 * k)} Z" fill="#22262d"/>`);
  s.circle(x, y - 1.78 * k, f(0.19 * k), '#d8dde3', `stroke="${INK}" stroke-width="${f(0.02 * k)}"`);
  s.rect(x - 0.18 * k, y - 1.8 * k, 0.36 * k, 0.08 * k, '#2c3542');
  s.line(x - 0.45 * k, y - 1.25 * k, x + 0.45 * k, y - 1.25 * k, '#15181e', f(0.06 * k));
}
// zelfgetekend blauw bord met tekst (bv. parking)
function blauwBord(s, c, X, Z, regels, w = 1.6, h = 1.6) {
  const k = c.k(Z), [x, y] = c.p(X, Z);
  const top = y - 3.2 * k;
  s.rect(x - 0.05 * k, top + h * k, 0.1 * k, 3.2 * k - h * k, '#8d949e');
  s.rect(x - (w / 2) * k, top, w * k, h * k, '#1f4fa8', `rx="${f(0.1 * k)}" stroke="#fff" stroke-width="${f(0.05 * k)}"`);
  regels.forEach(([t, sz, dy]) => s.text(x, top + dy * k, t, { size: f(sz * k), fill: '#fff', weight: 800 }));
}
function regen(s, n = 140, seed = 3) {
  let r = seed; const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  let g = '';
  for (let i = 0; i < n; i++) { const x = rnd() * W, y = rnd() * (H - 90); g += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x - 6)}" y2="${f(y + 22)}"/>`; }
  s.add(`<g stroke="#c9d6e6" stroke-width="1.3" opacity=".5">${g}</g>`);
}
const sortZ = (arr, fn) => arr.slice().sort((a, b) => b[1] - a[1]).forEach(fn);

// =====================================================================
// 01. File: jouw rij rijdt sneller dan de linkse rij
(function () {
  const c = cam({ h: 1.8, hor: 230 });
  const s = nieuw('file-rijen', 'Druk verkeer op een autosnelweg met twee rijstroken',
    'Zicht door de voorruit op een autosnelweg met twee rijstroken in jouw richting en een pechstrook rechts. Je rijdt op de rechtse rijstrook. Het verkeer is heel druk: op beide rijstroken rijdt een rij auto’s dicht achter elkaar. Je zit midden in de rechtse rij: er rijdt een auto kort voor je en in je binnenspiegel zie je een auto kort achter je. Op de linkse rijstrook staan de auto’s met brandende remlichten; de rechtse rij rijdt traag verder.');
  const g = snelweg(s, c, { n: 2 });
  const links = [7.5, 13, 18.5, 24, 29.5, 35, 41, 47].map((Z, i) => [g.strook(1), Z, ['#9aa3ad', '#2f6fd6', '#ececec', '#d64545', '#2ea36b', '#9aa3ad', '#f0b429', '#ececec'][i], true]);
  const rechts = [10, 17, 24, 31, 38].map((Z, i) => [g.strook(0) + [0, 0.35, 0.1, 0.4, 0.15][i], Z, ['#8e5bd1', '#ececec', '#d64545', '#2f6fd6', '#9aa3ad'][i], false]);
  sortZ(links.concat(rechts), ([X, Z, col, rem]) => autoAchter(s, c, X, Z, col, { rem }));
  binnenspiegel(s, { auto: '#2ea36b' });
  cockpit(s);
  done(s, 'inhalen-regels', ['PLAA-001']);
})();

// =====================================================================
// 02. Spitsstrook geopend met groene pijlen
(function () {
  const c = cam();
  const s = nieuw('spitsstrook-groen', 'Groene pijlen boven alle rijstroken',
    'Zicht door de voorruit op een autosnelweg met twee gewone rijstroken in jouw richting. Rechts daarvan ligt een extra rijstrook, afgebakend met een onderbroken streep met lange strepen dicht bij elkaar. Je rijdt op de rechtse gewone rijstrook. Er is druk verkeer. Op een portaal boven de weg hangt boven elke rijstrook een lichtpaneel. Boven elke rijstrook, ook boven de extra rijstrook rechts, brandt een groene pijl naar beneden. Op de extra rijstrook rijden verderop ook auto’s.');
  const g = snelweg(s, c, { n: 2, R: 1.85, pw: 4.2 });
  onderbroken(s, c, 1.85, { d: 4, g: 2, b: 0.35 });
  streep(s, c, 5.6, 3, 400, 0.2);
  sortZ([[-3.5, 9, '#9aa3ad'], [-3.5, 17, '#2f6fd6'], [0, 13, '#d64545'], [0, 22, '#f0b429'], [-3.5, 27, '#ececec'], [0, 32, '#2ea36b'], [3.7, 24, '#ececec'], [3.7, 40, '#8e5bd1'], [-3.5, 38, '#d64545']],
    ([X, Z, col]) => autoAchter(s, c, X, Z, col, { rem: X !== 3.7 }));
  const Z = 30;
  portaal(s, c, Z, -9.7, 6.7);
  [-3.5, 0, 3.7].forEach((X) => paneel(s, c, X, Z, 6.05 - 1.5, 'pijl'));
  cockpit(s);
  done(s, 'lichten-boven-rijstroken', ['LICH-001', 'SNWG-001', 'SNWG-002']);
})();

// =====================================================================
// 05. Matrixborden 70 bij nacht en regen
(function () {
  const c = cam();
  const s = nieuw('matrix-70-nacht', 'Lichtborden boven de autosnelweg bij nacht',
    'Zicht door de voorruit op een autosnelweg met twee rijstroken in jouw richting, ’s nachts en in de regen. Je rijdt op de rechtse rijstrook. Het wegdek is nat en glanst. Op een portaal boven de weg hangt boven elke rijstrook een zwart lichtbord met een rode cirkel en het getal 70. Langs de weg staan geen andere borden. Verderop zie je de rode achterlichten van een paar auto’s.', '#0d1118');
  s.defs.push('<radialGradient id="gloed"><stop offset="0" stop-color="#fff6c8" stop-opacity=".9"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></radialGradient>');
  s.defs.push('<linearGradient id="nachtweg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1f26"/><stop offset="1" stop-color="#2f343c"/></linearGradient>');
  lucht(s, c, '#06080d', '#1a2030'); land(s, c, '#0f1610');
  const g = snelweg(s, c, { n: 2, geenLucht: true, bomen: false, weg: 'url(#nachtweg)', berm: '#18201a', pechKleur: '#262b32' });
  for (let Z = 20; Z < 260; Z += 30) { const [x, y] = c.p(g.R + 2.4, Z, 0.2); s.add(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(0.5 * c.k(Z))}" ry="${f(0.12 * c.k(Z))}" fill="#fff" opacity=".12"/>`); }
  [[g.strook(1), 55], [g.strook(0), 85], [g.strook(1), 120]].forEach(([X, Z]) => {
    const k = c.k(Z), [x, y] = c.p(X, Z);
    [-1, 1].forEach((d) => { s.circle(x + d * 0.7 * k, y - 0.65 * k, f(0.16 * k), '#ff2a2a'); s.circle(x + d * 0.7 * k, y - 0.65 * k, f(0.5 * k), '#ff2a2a', 'opacity=".3"'); s.add(`<rect x="${f(x + d * 0.7 * k - 0.1 * k)}" y="${f(y)}" width="${f(0.2 * k)}" height="${f(1.6 * k)}" fill="#ff2a2a" opacity=".18"/>`); });
  });
  const Z = 26;
  portaal(s, c, Z, g.L - 1.5, g.R + 3.4, 6.6, '#3a3f47');
  paneel(s, c, g.strook(1), Z, 4.55, 70); paneel(s, c, g.strook(0), Z, 4.55, 70);
  regen(s, 160, 7);
  cockpit(s, { kap: '#1d2433' });
  done(s, 'snelheden-c43-zones', ['SNEL-001', 'LICH-001']);
})();

// =====================================================================
// 06. Auto met caravan, samen meer dan 3,5 ton
(function () {
  const s = nieuw('caravan-mtm', 'Een auto met een caravan op de autosnelweg',
    'Zijaanzicht van een personenauto die een caravan trekt op een autosnelweg. Op de achtergrond een vangrail en bomen. Boven de auto staat: MTM 2.200 kg. Boven de caravan staat: MTM 1.600 kg. Er staat geen snelheidsbord.', '#b9d3e9');
  s.defs.push('<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fc3e6"/><stop offset="1" stop-color="#dbe8f3"/></linearGradient>');
  s.rect(0, 0, W, 330, 'url(#sky)');
  s.rect(0, 300, W, 60, '#7fae67');
  for (let x = -20; x < W; x += 70) { s.circle(x + 30, 290, 34, '#4f8f45'); s.circle(x + 60, 300, 26, '#3d7337'); }
  s.rect(0, 340, W, 220, '#555b63');
  s.rect(0, 346, W, 5, '#fff');
  for (let x = 0; x < W; x += 90) s.rect(x, 470, 45, 5, '#fff');
  for (let x = 0; x < W; x += 40) s.rect(x + 18, 318, 5, 30, '#8d949e');
  s.rect(0, 318, W, 12, '#a9b0b8');
  // caravan (links) en auto (rechts), rijrichting naar rechts
  const yb = 440;
  s.rect(70, yb - 170, 300, 150, '#f4f2ec', 'rx="18" stroke="#1c2230" stroke-width="3"');
  s.rect(70, yb - 120, 300, 14, '#c8553d');
  s.rect(110, yb - 150, 90, 48, '#cfe3f2', 'rx="6" stroke="#1c2230" stroke-width="2"');
  s.rect(240, yb - 150, 70, 48, '#cfe3f2', 'rx="6" stroke="#1c2230" stroke-width="2"');
  s.rect(320, yb - 140, 34, 110, '#e5e2d8', 'rx="4" stroke="#1c2230" stroke-width="2"');
  s.line(370, yb - 40, 448, yb - 40, '#1c2230', 6);
  s.circle(220, yb - 14, 30, '#1d2026'); s.circle(220, yb - 14, 13, '#9aa1aa');
  s.add(`<path d="M 440 ${yb - 22} L 440 ${yb - 80} Q 450 ${yb - 92} 490 ${yb - 96} L 540 ${yb - 140} Q 560 ${yb - 152} 620 ${yb - 152} L 680 ${yb - 150} Q 705 ${yb - 146} 718 ${yb - 110} L 740 ${yb - 96} Q 758 ${yb - 92} 758 ${yb - 70} L 758 ${yb - 22} Z" fill="#2f6fd6" stroke="#1c2230" stroke-width="3"/>`);
  s.add(`<path d="M 552 ${yb - 132} Q 568 ${yb - 142} 615 ${yb - 142} L 615 ${yb - 100} L 520 ${yb - 100} Z" fill="#cfe3f2" stroke="#1c2230" stroke-width="2"/>`);
  s.add(`<path d="M 625 ${yb - 142} L 676 ${yb - 140} Q 692 ${yb - 136} 704 ${yb - 104} L 625 ${yb - 100} Z" fill="#cfe3f2" stroke="#1c2230" stroke-width="2"/>`);
  [500, 700].forEach((x) => { s.circle(x, yb - 14, 30, '#1d2026'); s.circle(x, yb - 14, 13, '#9aa1aa'); });
  s.label(600, 200, 'MTM 2.200 kg', { size: 24 });
  s.label(220, 236, 'MTM 1.600 kg', { size: 24 });
  done(s, 'snelheden-voertuigtype', ['SNEL-001', 'SNEL-002']);
})();

// =====================================================================
// 07. Auto met caravan (samen meer dan 3,5 ton) op drie rijstroken
(function () {
  const s = nieuw('caravan-drie-stroken', 'Een auto met caravan achter een vrachtwagen',
    'Bovenaanzicht van een autosnelweg met drie rijstroken in dezelfde richting, naar boven. Rechts ligt de pechstrook, links de middenberm met vangrail. Jouw blauwe auto met een witte caravan erachter rijdt op de middelste rijstrook, achter een trage vrachtwagen; erbij staat het woord jij. Op de rechtse rijstrook rijden ook vrachtwagens. De linkse rijstrook is vrij.', '#86b96b');
  const x0 = 210, lw = 100;
  s.rect(x0 - 40, 0, 40, H, '#7a8a6a'); s.rect(x0 - 12, 0, 6, H, '#a9b0b8');
  s.rect(x0, 0, lw * 3 + 70, H, C.road);
  s.rect(x0 + 6, 0, 5, H, '#fff'); s.rect(x0 + lw * 3 - 2, 0, 6, H, '#fff');
  s.rect(x0 + lw * 3 + 4, 0, 66, H, '#5a606a'); s.rect(x0 + lw * 3 + 76, 0, 6, H, '#a9b0b8');
  [1, 2].forEach((i) => { for (let y = 10; y < H; y += 60) s.rect(x0 + i * lw - 2.5, y, 5, 32, '#fff'); });
  s.truck(x0 + lw * 1.5, 190, 0, null, { cab: '#d64545' });
  s.truck(x0 + lw * 2.5, 110, 0, null, { cab: '#2ea36b' });
  s.truck(x0 + lw * 2.5, 330, 0, null, { cab: '#f0b429' });
  s.car(x0 + lw * 1.5, 330, 0, 'blauw');
  s.rect(x0 + lw * 1.5 - 20, 366, 40, 74, '#f4f2ec', 'rx="6" stroke="#1c2230" stroke-width="2.5"');
  s.line(x0 + lw * 1.5, 360, x0 + lw * 1.5, 367, '#1c2230', 4);
  s.label(x0 + lw * 1.5 - 70, 345, 'jij', { size: 20 });
  done(s, 'snelweg-rijstroken-inhalen', ['SNWG-001']);
})();

// =====================================================================
// 08. Rustig rijden op een lege autosnelweg (60 op de teller)
(function () {
  const c = cam();
  const s = nieuw('traag-60', 'Een rustige autosnelweg bij mooi weer',
    'Zicht door de voorruit op een autosnelweg met twee rijstroken in jouw richting en een pechstrook rechts, bij droog en zonnig weer. Je rijdt op de rechtse rijstrook. Er is bijna geen verkeer; ver voor je rijdt één auto. Er staan geen borden. Op het schermpje in het dashboard staat 60 km/u.');
  const g = snelweg(s, c, { n: 2, top: '#7fb2e6', bot: '#d4e6f6' });
  autoAchter(s, c, g.strook(1), 110, '#ececec');
  cockpit(s); dashTekst(s, '60 km/u');
  done(s, 'snelweg-toegelaten-voertuigen', ['SNWG-001']);
})();

// =====================================================================
// 09. Werken op de autosnelweg met een bord 50
(function () {
  const c = cam();
  const s = nieuw('werken-50', 'Wegenwerken op de autosnelweg',
    'Zicht door de voorruit op een autosnelweg met wegenwerken. Rechts en links van de weg staan een driehoekig bord met een werkman en een rond bord met rode rand en het getal 50. Gele strepen op het wegdek leiden de twee rijstroken een beetje naar links; rechts staan oranje-witte bakens. Je rijdt op de rechtse rijstrook achter een witte bestelwagen.');
  const g = snelweg(s, c, { n: 2, pech: true });
  // gele werfmarkering die naar links verschuift
  const zs = [1.1, 10, 20, 30, 40, 55, 70, 90, 120, 160, 220, 300];
  const sh = (Z) => -Math.min(1.6, Math.max(0, (Z - 18) * 0.05));
  [g.R - 0.25, g.R - 3.75].forEach((X0) => {
    for (let i = 0; i < zs.length - 1; i++) { const a = zs[i], b = zs[i + 1]; if (i % 2 === 0 || X0 < 0) poly(s, [c.p(X0 + sh(a), a), c.p(X0 + 0.18 + sh(a), a), c.p(X0 + 0.18 + sh(b), b), c.p(X0 + sh(b), b)], '#f2c230'); }
  });
  for (let Z = 22; Z < 200; Z += 7) { const k = c.k(Z), [x, y] = c.p(g.R + 0.4 + sh(Z), Z); s.rect(x - 0.12 * k, y - 1.0 * k, 0.24 * k, 1.0 * k, '#f08a1c'); s.rect(x - 0.12 * k, y - 0.7 * k, 0.24 * k, 0.15 * k, '#fff'); s.rect(x - 0.12 * k, y - 0.4 * k, 0.24 * k, 0.15 * k, '#fff'); }
  bord(s, c, 'A31', g.R + 3.6, 12, 1.0); bord(s, c, 'C43_50', g.R + 3.6, 18, 0.9);
  bord(s, c, 'A31', g.L - 2.0, 12, 1.0); bord(s, c, 'C43_50', g.L - 2.0, 18, 0.9);
  const k = c.k(24), [x, y] = c.p(g.strook(0) + sh(24), 24);
  schaduw(s, x, y, 2 * k, k);
  s.rect(x - 1.0 * k, y - 2.3 * k, 2.0 * k, 2.1 * k, '#f1f1ee', `stroke="${INK}" stroke-width="${f(0.03 * k)}"`);
  s.rect(x - 0.95 * k, y - 1.15 * k, 0.3 * k, 0.18 * k, '#b3262a'); s.rect(x + 0.65 * k, y - 1.15 * k, 0.3 * k, 0.18 * k, '#b3262a');
  s.rect(x - 0.9 * k, y - 0.3 * k, 0.4 * k, 0.3 * k, '#15181e'); s.rect(x + 0.5 * k, y - 0.3 * k, 0.4 * k, 0.3 * k, '#15181e');
  cockpit(s);
  done(s, 'snelheden-c43-zones', ['SNEL-001', 'SNWG-001']);
})();

// =====================================================================
// 11. Je wil telefoneren: stoppen op de pechstrook?
(function () {
  const c = cam();
  const s = nieuw('pechstrook-gsm', 'Je gsm gaat over op de autosnelweg',
    'Zicht door de voorruit op een autosnelweg met twee rijstroken in jouw richting. Je rijdt op de rechtse rijstrook. Rechts ligt een lege pechstrook met een vangrail. In een houder op het dashboard licht je gsm op met een inkomende oproep. Rechts langs de weg staat een blauw bord met een witte P en 2 km.');
  const g = snelweg(s, c, { n: 2 });
  autoAchter(s, c, g.strook(1), 30, '#9aa3ad'); autoAchter(s, c, g.strook(0), 60, '#2f6fd6');
  blauwBord(s, c, g.R + 3.9, 16, [['P', 1.0, 0.95], ['2 km', 0.42, 1.42]], 1.5, 1.6);
  cockpit(s);
  // gsm in houder
  s.rect(600, H - 150, 70, 120, '#111', 'rx="12" stroke="#444" stroke-width="3"');
  s.rect(606, H - 142, 58, 100, '#1f8f4a', 'rx="6"');
  s.circle(635, H - 108, 14, '#fff', 'opacity=".9"');
  s.rect(612, H - 70, 46, 16, '#fff', 'rx="8" opacity=".85"');
  s.rect(628, H - 30, 14, 12, '#333');
  done(s, 'snelweg-verboden-manoeuvres', ['SNWG-001']);
})();

// =====================================================================
// 12. Pech: auto op de pechstrook (schuin bovenaanzicht)
(function () {
  const s = nieuw('pech-wachten', 'Je auto staat met pech op de pechstrook',
    'Bovenaanzicht van een autosnelweg met twee rijstroken in dezelfde richting, naar boven, en rechts een pechstrook. Op de pechstrook staat jouw blauwe auto met alle richtingaanwijzers aan; erbij staat het woord jij. Rechts van de pechstrook staat een vangrail, daarachter een grasberm. Op de rijstroken rijden auto’s en een vrachtwagen voorbij.', '#86b96b');
  const x0 = 220, lw = 110;
  s.rect(x0 - 40, 0, 40, H, '#7a8a6a'); s.rect(x0 - 12, 0, 6, H, '#a9b0b8');
  s.rect(x0, 0, lw * 2 + 90, H, C.road);
  s.rect(x0 + 6, 0, 5, H, '#fff'); s.rect(x0 + lw * 2 - 2, 0, 6, H, '#fff');
  s.rect(x0 + lw * 2 + 4, 0, 86, H, '#5a606a');
  s.rect(x0 + lw * 2 + 96, 0, 7, H, '#a9b0b8');
  for (let y = 0; y < H; y += 46) s.rect(x0 + lw * 2 + 95, y, 9, 8, '#7d838c');
  for (let y = 10; y < H; y += 60) s.rect(x0 + lw - 2.5, y, 5, 32, '#fff');
  s.rect(x0 + lw * 2 + 104, 0, 200, H, '#7fae67');
  s.truck(x0 + lw * 0.5, 140, 0, null, { cab: '#d64545' });
  s.car(x0 + lw * 1.5, 120, 0, 'grijs');
  s.car(x0 + lw * 1.5, 420, 0, 'wit');
  s.car(x0 + lw * 2 + 48, 300, 0, 'blauw', null, { blink: 'W' });
  s.label(x0 + lw * 2 + 48, 372, 'jij', { size: 20 });
  done(s, 'snelweg-pech', ['SNWG-001', 'SNWG-004']);
})();

// =====================================================================
// 13. Pech bij nacht: hesje
(function () {
  const c = cam();
  const s = nieuw('pech-nacht-hesje', 'Je staat ’s nachts stil op de pechstrook',
    'Zicht door de voorruit vanop de pechstrook van een autosnelweg, ’s nachts. Je auto staat stil met pech. Links van je rijden auto’s met hun lichten voorbij op de rijstroken. Rechts staat de vangrail. Op het dashboard brandt het rode knopje met de driehoek van de alarmlichten. Op de passagiersstoel ligt een fluohesje.', '#0d1118');
  s.defs.push('<radialGradient id="gloed"><stop offset="0" stop-color="#fff6c8" stop-opacity=".9"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></radialGradient>');
  lucht(s, c, '#06080d', '#1a2030'); land(s, c, '#0f1610');
  const g = snelweg(s, c, { n: 2, R: -1.6, pw: 3.4, geenLucht: true, bomen: false, weg: '#22262d', berm: '#18201a', pechKleur: '#2a2e35' });
  [[g.strook(0), 30], [g.strook(1), 55], [g.strook(0), 95]].forEach(([X, Z]) => {
    const k = c.k(Z), [x, y] = c.p(X, Z);
    [-1, 1].forEach((d) => { s.circle(x + d * 0.7 * k, y - 0.65 * k, f(0.16 * k), '#ff2a2a'); s.circle(x + d * 0.7 * k, y - 0.65 * k, f(0.5 * k), '#ff2a2a', 'opacity=".3"'); });
  });
  cockpit(s, { kap: '#1d2433' });
  // alarmknop
  s.rect(380, H - 32, 40, 26, '#0b0d11', 'rx="5" stroke="#3a4250" stroke-width="2"');
  s.add(`<polygon points="400,${H - 28} 389,${H - 10} 411,${H - 10}" fill="none" stroke="#ff3b3b" stroke-width="3"/>`);
  s.circle(400, H - 19, 22, '#ff3b3b', 'opacity=".18"');
  // fluohesje op de stoel rechts onderaan
  s.add(`<path d="M 650 ${H - 34} L 668 ${H - 92} L 700 ${H - 100} L 732 ${H - 92} L 750 ${H - 34} Z" fill="#d6f22a" stroke="#9fb514" stroke-width="2"/>`);
  s.rect(660, H - 66, 80, 8, '#e8eef0', 'opacity=".9"');
  done(s, 'ongeval-alarmlichten-hesje', ['ONGE-001', 'SNWG-002']);
})();

// ---------- auto met pech van achteren gezien, iemand met een driehoek ----------
function pechScene(s, c, o) {
  const k = c.k(o.Zauto), [x, y] = c.p(o.Xauto, o.Zauto);
  autoAchter(s, c, o.Xauto, o.Zauto, o.col || '#2f6fd6', { links: true, rechts: true });
  // persoon met fluohesje en driehoek, komt naar de camera toe
  const kp = c.k(o.Zp), [px, py] = c.p(o.Xp, o.Zp);
  s.rect(px - 0.13 * kp, py - 0.85 * kp, 0.11 * kp, 0.85 * kp, '#2c3542'); s.rect(px + 0.02 * kp, py - 0.85 * kp, 0.11 * kp, 0.85 * kp, '#2c3542');
  s.rect(px - 0.23 * kp, py - 1.5 * kp, 0.46 * kp, 0.7 * kp, '#d6f22a', `rx="${f(0.08 * kp)}"`);
  s.rect(px - 0.23 * kp, py - 1.2 * kp, 0.46 * kp, 0.07 * kp, '#e8eef0');
  s.circle(px, py - 1.64 * kp, f(0.13 * kp), '#f1c9a5', `stroke="${INK}" stroke-width="${f(0.015 * kp)}"`);
  const tx = px + 0.38 * kp, ty = py - 1.05 * kp;
  s.add(`<polygon points="${pts([[tx, ty - 0.42 * kp], [tx - 0.3 * kp, ty + 0.12 * kp], [tx + 0.3 * kp, ty + 0.12 * kp]])}" fill="#d63a3a"/>`);
  s.add(`<polygon points="${pts([[tx, ty - 0.24 * kp], [tx - 0.17 * kp, ty + 0.05 * kp], [tx + 0.17 * kp, ty + 0.05 * kp]])}" fill="#f6a34a"/>`);
  return { x, y, k };
}

// =====================================================================
// 14. Gevarendriehoek op de autosnelweg
(function () {
  const c = cam({ hor: 250 });
  const s = nieuw('driehoek-autosnelweg', 'Pech op de pechstrook van de autosnelweg',
    'Zicht vanop de pechstrook van een autosnelweg met twee rijstroken in dezelfde richting. Verderop op de pechstrook staat een blauwe auto met alle richtingaanwijzers aan. Een man in een fluohesje loopt met een gevarendriehoek in de hand over de pechstrook naar je toe, weg van de auto. Rechts staat een vangrail. Links rijdt een vrachtwagen voorbij.');
  const g = snelweg(s, c, { n: 2, R: -1.4, pw: 3.4 });
  vrachtAchter(s, c, g.strook(1), 40);
  pechScene(s, c, { Xauto: 0.7, Zauto: 34, Xp: -1.0, Zp: 13 });
  done(s, 'ongeval-gevarendriehoek', ['ONGE-001', 'SNWG-004']);
})();

// =====================================================================
// 15. Gevarendriehoek op een autoweg met één rijstrook per richting
(function () {
  const c = cam({ hor: 250 });
  const s = nieuw('driehoek-autoweg', 'Pech op een autoweg met één rijstrook per richting',
    'Zicht vanop de smalle verharde strook rechts van een weg met één rijstrook per richting, gescheiden door een doorlopende witte middenstreep. Rechts langs de weg staat een blauw bord met een witte auto: het bord van een autoweg. Verderop op de strook rechts staat een rode auto met alle richtingaanwijzers aan. Een vrouw in een fluohesje loopt met een gevarendriehoek in de hand naar je toe, weg van de auto. Een tegenligger komt aan.');
  lucht(s, c, '#a9bfd6', '#e3e9ef'); land(s, c, '#86ad69');
  for (let Z = 14; Z < 300; Z += 18) { boom(s, c, -12, Z + 4, 8); boom(s, c, 4.5, Z + 10, 8); }
  grond(s, c, -7.9, 1.2, 3, 400, '#555b63');
  grond(s, c, -1.1, 1.2, 3, 400, '#5f656e');
  streep(s, c, -7.6, 3, 400, 0.15); streep(s, c, -1.1, 3, 400, 0.2); streep(s, c, -4.35, 3, 400, 0.15);
  for (let Z = 6; Z < 200; Z += 25) { paal(s, c, 1.6, Z); paal(s, c, -8.3, Z + 10); }
  autoVoor(s, c, -6.0, 70, '#ececec');
  bord(s, c, 'F9', 2.9, 20, 1.3, 1.8);
  pechScene(s, c, { Xauto: 0.3, Zauto: 32, Xp: -1.0, Zp: 12, col: '#d64545' });
  done(s, 'ongeval-gevarendriehoek', ['ONGE-001', 'SNWG-001']);
})();

// =====================================================================
// 16. Tunnel met doorlopende streep tussen de rijstroken
(function () {
  const c = cam({ hor: 250 });
  const s = nieuw('tunnel-streep', 'In een tunnel achter een vrachtwagen',
    'Zicht door de voorruit in een tunnel met twee rijstroken in jouw richting. Tussen de twee rijstroken ligt een doorlopende witte streep. Je rijdt op de rechtse rijstrook achter een trage vrachtwagen. De linkse rijstrook is vrij. Aan de wand hangen groene noodverlichting en een bord met een vluchtende persoon.', '#1d2129');
  s.rect(0, 0, W, H, '#2a2f38');
  muur(s, c, -5.6, 3, 300, 0, 5.2, '#c9c3b3'); muur(s, c, 3.0, 3, 300, 0, 5.2, '#c9c3b3');
  poly(s, [c.p(-5.6, 3, 5.2), c.p(3.0, 3, 5.2), c.p(3.0, 300, 5.2), c.p(-5.6, 300, 5.2)], '#3a3f48');
  for (let Z = 6; Z < 300; Z += 8) { const [x1, y1] = c.p(-2.6, Z, 5.15), [x2] = c.p(-0.9, Z, 5.15); s.rect(x1, y1 - 1, x2 - x1, Math.max(1.2, 0.12 * c.k(Z)), '#fff6d6'); }
  for (let Z = 6; Z < 300; Z += 12) { muur(s, c, -5.6, Z, Z + 0.6, 0.9, 1.1, '#2f8f4a'); muur(s, c, 3.0, Z, Z + 0.6, 0.9, 1.1, '#2f8f4a'); }
  grond(s, c, -5.6, 3.0, 3, 300, '#4a4f57');
  streep(s, c, -5.1); streep(s, c, 2.4); streep(s, c, -1.75, 3, 300, 0.15);
  // vluchtbord aan de rechterwand
  { const Z = 26, k = c.k(Z); const [x, y] = c.p(3.0, Z, 2.6); s.rect(x - 0.15 * k, y, 0.55 * k, 0.55 * k, '#2f9e5a', `stroke="#fff" stroke-width="${f(0.03 * k)}"`); s.circle(x + 0.12 * k, y + 0.14 * k, f(0.06 * k), '#fff'); s.line(x + 0.1 * k, y + 0.2 * k, x + 0.05 * k, y + 0.4 * k, '#fff', f(0.05 * k)); }
  vrachtAchter(s, c, 0.2, 20, { col: '#e3e6ea' });
  cockpit(s);
  done(s, 'markeringen-strepen', ['PLAA-001']);
})();

// =====================================================================
// 17. Je wil de autosnelweg verlaten: de uitvoegstrook begint
(function () {
  const c = cam();
  const s = nieuw('afrit-uitvoegstrook', 'Een afrit met een uitvoegstrook',
    'Zicht door de voorruit op een autosnelweg met twee rijstroken in jouw richting. Je rijdt op de rechtse rijstrook. Rechts van je begint een extra rijstrook die naar een afrit leidt; ze is van jouw rijstrook gescheiden door een brede onderbroken streep. Verderop buigt die rijstrook naar rechts af. Rechts staat een blauw bord met een schuine pijl naar rechts. Op de linkse rijstrook rijdt een auto, verder voor je op jouw rijstrook ook. Achter je rijdt een auto.');
  lucht(s, c); land(s, c);
  for (let Z = 18; Z < 260; Z += 20) { boom(s, c, -12, Z, 9); boom(s, c, 14 + (Z > 24 ? 0.04 * (Z - 24) * (Z - 24) : 0), Z + 6, 8); }
  const off = (Z) => (Z > 24 ? 0.04 * (Z - 24) * (Z - 24) : 0);
  const buiten = (Z) => 1.75 + 3.5 * Math.min(1, Math.max(0, (Z - 4) / 10)) + off(Z);
  const zs = [1.1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 43, 46, 50, 55, 60, 70, 80];
  // middenberm, rijbaan
  grond(s, c, -7.4, -5.9, 3, 400, '#7f8b6e');
  for (let Z = 3; Z < 400; Z += 3) muur(s, c, -6.6, Z, Z + 3, 0.4, 0.75, '#a9b0b8');
  grond(s, c, -5.9, 1.95, 3, 400, '#555b63');
  streep(s, c, -5.55); onderbroken(s, c, -1.75);
  // uitvoegstrook (buigt na 24 m naar rechts af); tussen de twee rijbanen gras
  poly(s, zs.map((Z) => c.p(1.75 + off(Z), Z)).concat(zs.slice().reverse().map((Z) => c.p(buiten(Z), Z))), '#555b63');
  const zg = zs.filter((Z) => Z >= 24);
  poly(s, zg.map((Z) => c.p(1.85, Z)).concat(zg.slice().reverse().map((Z) => c.p(1.65 + off(Z), Z))), '#8bb86d');
  // markeringen: doorlopende rand, brede onderbroken streep langs de uitvoegstrook
  streep(s, c, 1.75, 1.1, 5, 0.2); streep(s, c, 1.75, 24, 400, 0.2);
  for (let Z = 6; Z < 23; Z += 2) grond(s, c, 1.55, 1.95, Z, Z + 1, '#fff');
  const zr = zs.filter((Z) => Z >= 4);
  poly(s, zr.map((Z) => c.p(buiten(Z) - 0.2, Z)).concat(zr.slice().reverse().map((Z) => c.p(buiten(Z) - 0.05, Z))), '#fff');
  poly(s, zg.map((Z) => c.p(1.95 + off(Z), Z)).concat(zg.slice().reverse().map((Z) => c.p(2.1 + off(Z), Z))), '#fff');
  for (let Z = 12; Z < 60; Z += 8) paal(s, c, buiten(Z) + 0.9, Z);
  afritBord(s, c, 6.6, 19, null);
  sortZ([[-3.5, 24, '#2f6fd6'], [0, 58, '#ececec'], [3.5 + off(42), 42, '#d64545']], ([X, Z, col]) => autoAchter(s, c, X, Z, col));
  binnenspiegel(s, { auto: '#9aa3ad' });
  cockpit(s);
  done(s, 'snelweg-op-en-afrit', ['SNWG-001', 'SNWG-002']);
})();

// =====================================================================
// 04. Verschillende snelheden boven de rijstroken
(function () {
  const c = cam({ F: 520, hor: 250 });
  const s = nieuw('matrix-per-strook', 'Lichtborden met verschillende snelheden boven de rijstroken',
    'Zicht door de voorruit op een autosnelweg met drie rijstroken in jouw richting, bij droog weer. Je rijdt op de middelste rijstrook. Vlak voor je hangt een portaal over de weg met boven elke rijstrook een zwart lichtbord met een rode cirkel en een getal: boven de linkse rijstrook 90, boven de middelste rijstrook 90 en boven de rechtse rijstrook 100. Er staan geen andere borden. Op de rijstroken rijden enkele auto’s en een vrachtwagen.');
  const g = snelweg(s, c, { n: 3, R: 5.25 });
  sortZ([[g.strook(2), 30, '#d64545'], [g.strook(1), 48, '#ececec'], [g.strook(2), 70, '#9aa3ad']], ([X, Z, col]) => autoAchter(s, c, X, Z, col));
  vrachtAchter(s, c, g.strook(0), 40);
  const Z = 17;
  portaal(s, c, Z, g.L - 1.6, g.R + 3.6);
  [[g.strook(2), 90], [g.strook(1), 90], [g.strook(0), 100]].forEach(([X, v]) => paneel(s, c, X, Z, 6.05 - 1.5, v, 0.42));
  cockpit(s);
  done(s, 'lichten-boven-rijstroken', ['SNWG-001', 'LICH-001']);
})();

// =====================================================================
// 18. Iemand voegt in naast jou
(function () {
  const c = cam();
  const s = nieuw('invoeger-rechts', 'Een auto op de invoegstrook rechts van je',
    'Zicht door de voorruit op een autosnelweg met twee rijstroken in jouw richting. Je rijdt op de rechtse rijstrook. Rechts van je loopt een invoegstrook, gescheiden door een brede onderbroken streep. Schuin rechts voor je rijdt een rode auto op die invoegstrook; hij heeft zijn linker richtingaanwijzer aan. Verderop houdt de invoegstrook op.');
  const g = snelweg(s, c, { n: 2, pech: false });
  poly(s, [c.p(1.85, 1.1), c.p(5.5, 1.1), c.p(5.5, 34), c.p(1.85, 70)], '#5a6069');
  poly(s, [c.p(5.4, 1.1), c.p(5.6, 1.1), c.p(5.6, 34), c.p(5.4, 34)], '#fff');
  poly(s, [c.p(5.4, 34), c.p(5.6, 34), c.p(2.0, 70), c.p(1.85, 70)], '#fff');
  for (let Z = 1.1; Z < 66; Z += 2) grond(s, c, 1.65, 2.05, Z, Z + 1, '#fff');
  autoAchter(s, c, g.strook(1), 45, '#9aa3ad');
  autoAchter(s, c, 3.7, 14, '#d64545', { links: true });
  cockpit(s);
  done(s, 'snelweg-op-en-afrit', ['SNWG-001', 'SNWG-002']);
})();

// =====================================================================
// 21. File, je hoort een sirene: reddingsstrook bij twee rijstroken
(function () {
  const c = cam();
  const s = nieuw('reddingsstrook-sirene', 'File, en achter je zwaailichten',
    'Zicht door de voorruit op een autosnelweg met twee rijstroken in jouw richting en rechts een pechstrook. Je staat in de file op de rechtse rijstrook. De auto’s op de linkse rijstrook staan al tegen de linkerkant van hun rijstrook, de auto’s voor je op jouw rijstrook staan tegen de rechterkant. In je binnenspiegel zie je blauwe zwaailichten van een ziekenwagen achter je.');
  const g = snelweg(s, c, { n: 2 });
  sortZ([[g.strook(1) - 0.7, 8, '#9aa3ad'], [g.strook(1) - 0.7, 15, '#2f6fd6'], [g.strook(1) - 0.7, 22, '#ececec'], [g.strook(1) - 0.7, 30, '#d64545'], [g.strook(1) - 0.7, 38, '#2ea36b'],
    [g.strook(0) + 0.6, 10, '#f0b429'], [g.strook(0) + 0.6, 17, '#8e5bd1'], [g.strook(0) + 0.6, 25, '#9aa3ad'], [g.strook(0) + 0.6, 33, '#ececec'], [g.strook(0) + 0.6, 42, '#d64545']],
  ([X, Z, col]) => autoAchter(s, c, X, Z, col, { rem: true }));
  binnenspiegel(s, { zwaai: true });
  cockpit(s);
  done(s, 'snelweg-pechstrook-reddingsstrook', ['SNWG-001', 'SNWG-002']);
})();

// =====================================================================
// 22. Autoweg: even stilstaan op de berm voor het uitzicht
(function () {
  const c = cam();
  const s = nieuw('autoweg-berm', 'Een autoweg met een mooi uitzicht',
    'Zicht door de voorruit op een weg met één rijstrook per richting, gescheiden door een doorlopende witte middenstreep. Rechts naast de rijbaan ligt een smalle verharde strook en daarachter gras. Rechts langs de weg staat een blauw bord met een witte auto: het bord van een autoweg. Achter de berm ligt een weids landschap met een meer bij zonsondergang.');
  lucht(s, c, '#f1a65f', '#f7d9a6'); land(s, c, '#7fa05c');
  { const [x1, y1] = c.p(14, 120), [x2] = c.p(60, 120); s.add(`<ellipse cx="${f((x1 + x2) / 2 + 60)}" cy="${f(y1 + 4)}" rx="210" ry="10" fill="#8db6d8"/>`); }
  s.circle(640, 200, 26, '#ffe2a0', 'opacity=".9"');
  for (let Z = 14; Z < 300; Z += 24) boom(s, c, -10, Z + 4, 8);
  grond(s, c, -5.6, 3.0, 3, 400, '#555b63');
  grond(s, c, 1.75, 3.0, 3, 400, '#5f656e');
  streep(s, c, -5.3, 3, 400, 0.15); streep(s, c, 1.75, 3, 400, 0.15); streep(s, c, -1.75, 3, 400, 0.15);
  for (let Z = 6; Z < 200; Z += 25) paal(s, c, 3.4, Z);
  bord(s, c, 'F9', 4.4, 22, 1.3, 1.8);
  autoVoor(s, c, -3.6, 80, '#ececec'); autoAchter(s, c, 0, 70, '#2f6fd6');
  cockpit(s);
  done(s, 'snelweg-verboden-manoeuvres', ['SNWG-001']);
})();

// =====================================================================
// 24. Tweeseconderegel onder een brug
(function () {
  const c = cam();
  const s = nieuw('brug-seconden', 'Een auto voor je rijdt onder een brug door',
    'Zicht door de voorruit op een droge autosnelweg met twee rijstroken in jouw richting. Je rijdt op de rechtse rijstrook. Verderop gaat een betonnen brug over de autosnelweg. Een grijze auto voor je rijdt net onder de brug door. Op het schermpje in het dashboard staat 120 km/u.');
  const g = snelweg(s, c, { n: 2 });
  const Z = 32;
  front(s, c, g.L - 8, g.R + 12, Z, 5.2, 6.6, '#b9b4aa', 'stroke="#7d786f" stroke-width="1"');
  poly(s, [c.p(g.L - 8, Z, 6.6), c.p(g.R + 12, Z, 6.6), c.p(g.R + 12, Z + 12, 6.6), c.p(g.L - 8, Z + 12, 6.6)], '#a39e94');
  muur(s, c, g.L - 2.6, Z, Z + 12, 0, 5.2, '#c9c3b3'); muur(s, c, g.R + 4.2, Z, Z + 12, 0, 5.2, '#c9c3b3');
  autoAchter(s, c, g.strook(0), Z + 0.5, '#9aa3ad');
  autoAchter(s, c, g.strook(1), 80, '#ececec');
  cockpit(s); dashTekst(s, '120 km/u');
  done(s, 'gedrag-volgafstand', ['GEDR-001', 'GEDR-008']);
})();

// =====================================================================
// 25. Je zit links en je afrit komt eraan
(function () {
  const c = cam({ F: 430 });
  const s = nieuw('afrit-links', 'Je rijdt links, de afrit wordt aangekondigd',
    'Zicht door de voorruit op een autosnelweg met drie rijstroken in jouw richting. Je rijdt op de linkse rijstrook. Op de middelste en de rechtse rijstrook rijden een paar auto’s en een vrachtwagen. Rechts staat een groot blauw bord met een schuine pijl naar rechts en 500 m: daar is jouw afrit.');
  const g = snelweg(s, c, { n: 3, R: 8.75 });
  autoAchter(s, c, g.strook(1), 18, '#d64545'); vrachtAchter(s, c, g.strook(0), 34); autoAchter(s, c, g.strook(1), 52, '#ececec'); autoAchter(s, c, g.strook(2), 70, '#9aa3ad');
  afritBord(s, c, g.R + 3.3, 30, '500 m');
  cockpit(s);
  done(s, 'snelweg-op-en-afrit', ['SNWG-001']);
})();

// =====================================================================
// 26. Met de bromfiets naar een autoweg
(function () {
  const c = cam({ h: 1.4 });
  const s = nieuw('bromfiets-autoweg', 'Je stuur van een bromfiets, verderop een blauw bord',
    'Zicht vanop een bromfiets: onderaan zie je het stuur met de snelheidsmeter. Voor je loopt een weg met één rijstrook per richting en een doorlopende witte middenstreep. Rechts aan het begin van die weg staat een blauw bord met een witte auto: het bord van een autoweg. Er staat geen ander bord.');
  lucht(s, c); land(s, c);
  for (let Z = 14; Z < 300; Z += 18) { boom(s, c, -10, Z + 4, 8); boom(s, c, 8, Z + 10, 8); }
  grond(s, c, -5.6, 2.2, 3, 400, '#555b63');
  streep(s, c, -5.3, 3, 400, 0.15); streep(s, c, 1.9, 3, 400, 0.15); streep(s, c, -1.75, 3, 400, 0.15);
  bord(s, c, 'F9', 3.4, 15, 1.2, 1.8);
  autoAchter(s, c, -0.2, 60, '#2f6fd6'); autoVoor(s, c, -3.6, 90, '#ececec');
  // stuur van een bromfiets
  s.add(`<path d="M 120 ${H} Q 200 ${H - 70} 400 ${H - 78} Q 600 ${H - 70} 680 ${H}" fill="none" stroke="#1d2026" stroke-width="18" stroke-linecap="round"/>`);
  s.rect(90, H - 40, 70, 30, '#2c3036', 'rx="12"'); s.rect(640, H - 40, 70, 30, '#2c3036', 'rx="12"');
  s.circle(400, H - 40, 46, '#1d2026'); s.circle(400, H - 40, 38, '#e9ecef');
  s.add(`<path d="M 372 ${H - 40} A 28 28 0 0 1 428 ${H - 40}" fill="none" stroke="#1d2026" stroke-width="3"/>`);
  s.line(400, H - 40, 380, H - 60, '#d63a3a', 3);
  done(s, 'snelweg-toegelaten-voertuigen', ['SNWG-001']);
})();

// =====================================================================
// 03. Verkeerde oprit genomen
(function () {
  const c = cam();
  const s = nieuw('oprit-verkeerd', 'Op een oprit van de autosnelweg',
    'Zicht door de voorruit op een oprit met één rijstrook die in een bocht naar de autosnelweg loopt. Rechts aan het begin van de oprit staat een blauw bord met een witte autosnelweg: twee rijbanen onder een brug. Verderop zie je de autosnelweg met verkeer. Achter je komt nog niemand de oprit op.');
  lucht(s, c); land(s, c);
  for (let Z = 16; Z < 260; Z += 19) { boom(s, c, -9, Z, 8); boom(s, c, 9, Z + 7, 8); }
  const bx = (Z) => -0.0016 * (Z - 10) * (Z - 10) * (Z > 10 ? 1 : 0);
  const zs = [1.1, 4, 8, 12, 16, 20, 25, 30, 36, 42, 50, 60];
  poly(s, zs.map((Z) => c.p(bx(Z) - 2.2, Z)).concat(zs.slice().reverse().map((Z) => c.p(bx(Z) + 2.2, Z))), '#555b63');
  [-1.95, 1.95].forEach((d) => poly(s, zs.map((Z) => c.p(bx(Z) + d - 0.08, Z)).concat(zs.slice().reverse().map((Z) => c.p(bx(Z) + d + 0.08, Z))), '#fff'));
  // autosnelweg dwars in de verte
  grond(s, c, -60, 40, 62, 74, '#555b63');
  for (let X = -60; X < 40; X += 6) grond(s, c, X, X + 3, 67.9, 68.1, '#fff');
  for (let Z = 3; Z < 60; Z += 2.5) { muur(s, c, bx(Z) + 2.9, Z, Z + 2.5, 0.4, 0.75, '#a9b0b8'); }
  [[-30, 66, '#d64545'], [-8, 70, '#ececec'], [12, 66, '#2f6fd6']].forEach(([X, Z, col]) => autoAchter(s, c, X, Z, col));
  bord(s, c, 'F5', 3.6, 9, 1.4, 1.6);
  cockpit(s);
  done(s, 'snelweg-verboden-manoeuvres', ['SNWG-001']);
})();

// =====================================================================
// 10. Een vrachtwagen haalt in op een autosnelweg met twee rijstroken
(function () {
  const c = cam();
  const s = nieuw('vrachtwagen-twee-stroken', 'Een vrachtwagen haalt een vrachtwagen in',
    'Zicht door de voorruit op een droge autosnelweg met twee rijstroken in jouw richting. Je rijdt op de linkse rijstrook. Voor je rijdt een vrachtwagen op de linkse rijstrook, die een tragere vrachtwagen op de rechtse rijstrook inhaalt. Er staan geen borden.');
  const g = snelweg(s, c, { n: 2, R: 5.25 });
  vrachtAchter(s, c, g.strook(1), 22, { col: '#e3e6ea' });
  vrachtAchter(s, c, g.strook(0), 27, { col: '#f1f1ee' });
  cockpit(s);
  done(s, 'snelweg-rijstroken-inhalen', ['SNWG-001']);
})();

// =====================================================================
// 19. Auto met een lichte aanhangwagen
(function () {
  const s = nieuw('aanhangwagen-licht', 'Een auto met een kleine aanhangwagen op de autosnelweg',
    'Zijaanzicht van een personenauto met een kleine open aanhangwagen op een autosnelweg. Op de achtergrond een vangrail en bomen. Boven de auto staat: MTM 1.600 kg. Boven de aanhangwagen staat: MTM 750 kg. Er staat geen snelheidsbord.', '#b9d3e9');
  s.defs.push('<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8c8e8"/><stop offset="1" stop-color="#e2edf6"/></linearGradient>');
  s.rect(0, 0, W, 330, 'url(#sky)');
  s.rect(0, 300, W, 60, '#86ad69');
  for (let x = -20; x < W; x += 90) { s.circle(x + 30, 292, 30, '#4f8f45'); s.circle(x + 70, 302, 22, '#3d7337'); }
  s.rect(0, 340, W, 220, '#555b63');
  s.rect(0, 346, W, 5, '#fff');
  for (let x = 30; x < W; x += 90) s.rect(x, 470, 45, 5, '#fff');
  for (let x = 0; x < W; x += 40) s.rect(x + 18, 318, 5, 30, '#8d949e');
  s.rect(0, 318, W, 12, '#a9b0b8');
  const yb = 440;
  // aanhangwagen
  s.rect(150, yb - 92, 210, 56, '#8d949e', 'rx="4" stroke="#1c2230" stroke-width="3"');
  s.rect(150, yb - 92, 210, 10, '#6f757e');
  s.add(`<polygon points="150,${yb - 36} 360,${yb - 36} 340,${yb - 24} 170,${yb - 24}" fill="#3a3f48"/>`);
  s.line(360, yb - 40, 448, yb - 40, '#1c2230', 6);
  s.circle(255, yb - 14, 26, '#1d2026'); s.circle(255, yb - 14, 11, '#9aa1aa');
  s.rect(150, yb - 60, 10, 8, '#b3262a');
  // auto
  s.add(`<path d="M 440 ${yb - 22} L 440 ${yb - 76} Q 450 ${yb - 88} 492 ${yb - 92} L 546 ${yb - 136} Q 566 ${yb - 146} 622 ${yb - 146} L 676 ${yb - 144} Q 700 ${yb - 140} 714 ${yb - 106} L 740 ${yb - 94} Q 758 ${yb - 90} 758 ${yb - 68} L 758 ${yb - 22} Z" fill="#d64545" stroke="#1c2230" stroke-width="3"/>`);
  s.add(`<path d="M 556 ${yb - 128} Q 572 ${yb - 137} 616 ${yb - 137} L 616 ${yb - 98} L 524 ${yb - 98} Z" fill="#cfe3f2" stroke="#1c2230" stroke-width="2"/>`);
  s.add(`<path d="M 626 ${yb - 137} L 672 ${yb - 135} Q 688 ${yb - 131} 700 ${yb - 100} L 626 ${yb - 98} Z" fill="#cfe3f2" stroke="#1c2230" stroke-width="2"/>`);
  [500, 700].forEach((x) => { s.circle(x, yb - 14, 30, '#1d2026'); s.circle(x, yb - 14, 13, '#9aa1aa'); });
  s.label(600, 230, 'MTM 1.600 kg', { size: 24 });
  s.label(255, 270, 'MTM 750 kg', { size: 24 });
  done(s, 'snelheden-voertuigtype', ['SNEL-001', 'SNEL-002']);
})();

// =====================================================================
// 23. Takelwagen op de pechstrook in de file
(function () {
  const c = cam();
  const s = nieuw('takelwagen-pechstrook', 'Een takelwagen op de pechstrook',
    'Zicht door de voorruit op een autosnelweg met twee rijstroken in jouw richting. Er is file: op beide rijstroken staan de auto’s stil met brandende remlichten. Je staat op de rechtse rijstrook. Rechts op de pechstrook rijdt een gele takelwagen met oranje zwaailichten op het dak voorbij, weg van jou.');
  const g = snelweg(s, c, { n: 2 });
  sortZ([[g.strook(1), 8, '#9aa3ad'], [g.strook(1), 15, '#2f6fd6'], [g.strook(1), 22, '#ececec'], [g.strook(1), 30, '#d64545'], [g.strook(0), 11, '#f0b429'], [g.strook(0), 19, '#8e5bd1'], [g.strook(0), 27, '#2ea36b'], [g.strook(0), 35, '#ececec']],
    ([X, Z, col]) => autoAchter(s, c, X, Z, col, { rem: true }));
  // takelwagen van achteren op de pechstrook
  const Z = 16, X = g.R + 1.5, k = c.k(Z), [x, y] = c.p(X, Z);
  schaduw(s, x, y, 2.4 * k, k);
  s.rect(x - 1.15 * k, y - 1.3 * k, 2.3 * k, 0.9 * k, '#f0b429', `stroke="${INK}" stroke-width="${f(0.03 * k)}"`);
  for (let i = 0; i < 6; i++) s.rect(x - 1.15 * k + i * 0.4 * k, y - 0.75 * k, 0.2 * k, 0.3 * k, i % 2 ? '#d63a3a' : '#fff');
  s.rect(x - 0.95 * k, y - 2.9 * k, 1.9 * k, 1.6 * k, '#f0b429', `stroke="${INK}" stroke-width="${f(0.03 * k)}"`);
  s.rect(x - 0.75 * k, y - 2.7 * k, 1.5 * k, 0.7 * k, '#2c3542');
  s.line(x - 0.2 * k, y - 1.3 * k, x + 0.5 * k, y - 3.4 * k, '#3a3f48', f(0.12 * k));
  s.rect(x - 0.9 * k, y - 0.4 * k, 0.4 * k, 0.4 * k, '#15181e'); s.rect(x + 0.5 * k, y - 0.4 * k, 0.4 * k, 0.4 * k, '#15181e');
  [-0.6, 0.6].forEach((d) => { s.rect(x + d * k - 0.12 * k, y - 3.05 * k, 0.24 * k, 0.16 * k, '#ff9d00'); s.circle(x + d * k, y - 3.0 * k, f(0.5 * k), '#ffb400', 'opacity=".35"'); });
  s.rect(x - 1.1 * k, y - 0.62 * k, 0.3 * k, 0.15 * k, '#b3262a'); s.rect(x + 0.8 * k, y - 0.62 * k, 0.3 * k, 0.15 * k, '#b3262a');
  cockpit(s);
  done(s, 'snelweg-pechstrook-reddingsstrook', ['SNWG-001']);
})();

// ---------- registratie ----------
const idx = REG.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-examen-snelweg.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + ' examenbeelden (snelweg) geschreven');
