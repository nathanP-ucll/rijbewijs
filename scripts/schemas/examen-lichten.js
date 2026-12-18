'use strict';
// Examenbeelden (thema lichten: verkeerslichten en lichten van het voertuig) in de stijl van het theorie-examen:
// een realistische scène gezien door de voorruit van de bestuurder, met motorkap en dashboard onderaan.
// Genereert site/img/schemas/schema-ex-lichten-*.svg en data/schemas-extra-examen-lichten.json (type 'oefening').
// Gebruik: node scripts/schemas/examen-lichten.js
// Regels: rechts rijdend verkeer (België), geen tekst die het antwoord verraadt, geen bordcodes of artikelnummers
// in zichtbare tekst, elke SVG heeft <title> + <desc>.
// De basishulpen (perspectief, straat, verkeerslicht, voertuigen, dashboard) zijn gekopieerd uit
// scripts/schemas/examen-voorrang.js (dat bestand blijft ongewijzigd) en hier aangevuld.
// Perspectief: wereldcoördinaten in meter. X = naar rechts (0 = ooghoogte van de bestuurder, midden van de
// rechterrijstrook), Z = vooruit, Y = omhoog. Ooghoogte CH, brandpuntsafstand F, horizon op HY.
// Bron van de regels: KB 1 december 1975 (wegcode); zie data/bronnen/lichten.json, gedrag.json en openbaar.json.
const fs = require('fs');
const path = require('path');
const lib = require('./lib');
const { Svg, f, ROOT, esc } = lib;

const W = 800, H = 600, HY = 250, F = 520, CH = 1.25, CX = 400;
const REG = [];
const P = (X, Z, Y = 0) => [CX + (X * F) / Z, HY + ((CH - Y) * F) / Z];
const sc = (Z) => F / Z;
const pts = (arr) => arr.map(([X, Z, Y]) => P(X, Z, Y || 0)).map(([x, y]) => `${f(x)},${f(y)}`).join(' ');

function done(s, meta) {
  const e = s.finish({ theorieblok: meta.blok, bronnen: meta.bron, type: 'oefening' });
  REG.push(e);
  return e;
}

// ---------- omgeving ----------
const LUCHT = {
  dag: ['#7fb3e6', '#d4e6f5'], bewolkt: ['#9aa6b2', '#d9dee3'], avond: ['#4b5d8a', '#f2b27a'], nacht: ['#0b1020', '#27304a'], mist: ['#c4c9cd', '#dfe2e4']
};
function lucht(s, mode) {
  const [a, b] = LUCHT[mode];
  const id = s.uid('sky');
  s.defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`);
  s.rect(0, 0, W, HY + 2, `url(#${id})`);
  if (mode === 'dag') { [[120, 70, 1], [560, 50, 1.3], [700, 120, 0.8]].forEach(([x, y, k]) => wolk(s, x, y, k)); }
  if (mode === 'bewolkt') { [[90, 60, 1.6], [330, 40, 2], [620, 80, 1.8]].forEach(([x, y, k]) => wolk(s, x, y, k, '#eef1f4')); }
  if (mode === 'nacht') { for (let i = 0; i < 26; i++) s.circle((i * 97) % W, 12 + ((i * 53) % 150), 1.2, '#dfe6ff', 'opacity=".6"'); }
}
function wolk(s, x, y, k = 1, col = '#ffffff') {
  s.add(`<g opacity=".85" fill="${col}"><ellipse cx="${x}" cy="${y}" rx="${46 * k}" ry="${16 * k}"/><ellipse cx="${x + 30 * k}" cy="${y - 10 * k}" rx="${30 * k}" ry="${16 * k}"/><ellipse cx="${x - 28 * k}" cy="${y - 6 * k}" rx="${24 * k}" ry="${12 * k}"/></g>`);
}
const DONKER = { nacht: true };
function grond(s, col) { s.rect(0, HY, W, H - HY, col); }
// rechthoek op de grond (x1..x2, z1..z2)
function vlak(s, x1, x2, z1, z2, col, extra = '') {
  s.add(`<polygon points="${pts([[x1, z1], [x2, z1], [x2, z2], [x1, z2]])}" fill="${col}" ${extra}/>`);
}
function veelhoek(s, arr, col, extra = '') { s.add(`<polygon points="${pts(arr)}" fill="${col}" ${extra}/>`); }
// lengtestreep (langs Z) op X, breedte b; onderbroken als dash
function streepZ(s, X, z1, z2, b = 0.12, col = '#f4f4f0', dash = null) {
  if (!dash) return vlak(s, X - b / 2, X + b / 2, z1, z2, col);
  for (let z = z1; z < z2; z += dash[0] + dash[1]) vlak(s, X - b / 2, X + b / 2, z, Math.min(z2, z + dash[0]), col);
}
// dwarsstreep (langs X) op Z, diepte d
function streepX(s, Z, x1, x2, d = 0.12, col = '#f4f4f0', dash = null) {
  if (!dash) return vlak(s, x1, x2, Z - d / 2, Z + d / 2, col);
  for (let x = x1; x < x2; x += dash[0] + dash[1]) vlak(s, x, Math.min(x2, x + dash[0]), Z - d / 2, Z + d / 2, col);
}
// haaientanden over x1..x2 op diepte Z, punt naar de bestuurder (kleinere Z)
function haaientanden(s, x1, x2, Z, col = '#f4f4f0') {
  const n = Math.max(2, Math.round((x2 - x1) / 0.75));
  const w = (x2 - x1) / n;
  for (let i = 0; i < n; i++) {
    const a = x1 + i * w;
    veelhoek(s, [[a + w * 0.12, Z + 0.55], [a + w * 0.88, Z + 0.55], [a + w / 2, Z - 0.5]], col);
  }
}
// haaientanden op een zijstraat (langs Z, punt naar +X of -X)
function haaientandenZ(s, X, z1, z2, richting, col = '#f4f4f0') {
  const n = Math.max(2, Math.round((z2 - z1) / 0.75));
  const w = (z2 - z1) / n;
  for (let i = 0; i < n; i++) {
    const a = z1 + i * w;
    veelhoek(s, [[X, a + w * 0.12], [X, a + w * 0.88], [X + richting * 1.0, a + w / 2]], col);
  }
}
// zebrapad over x1..x2, van z1 tot z2 (balken evenwijdig met de rijrichting)
function zebra(s, x1, x2, z1, z2) {
  for (let x = x1 + 0.2; x + 0.5 <= x2; x += 1.0) vlak(s, x, x + 0.5, z1, z2, '#f4f4f0');
}
// gevel op het vlak X = cte (van z1 tot z2), hoogte h
function gevel(s, X, z1, z2, h, col, o = {}) {
  s.add(`<polygon points="${pts([[X, z1, 0], [X, z2, 0], [X, z2, h], [X, z1, h]])}" fill="${col}" stroke="#00000033" stroke-width="1"/>`);
  if (o.dak) s.add(`<polygon points="${pts([[X, z1, h], [X, z2, h], [X, z2, h + 0.45], [X, z1, h + 0.45]])}" fill="${o.dak}"/>`);
  const ramen = o.ramen == null ? true : o.ramen;
  if (!ramen) return;
  const verd = Math.max(1, Math.floor(h / 3));
  for (let v = 0; v < verd; v++) {
    const y1 = v * 3 + (v === 0 ? 1.0 : 1.0), y2 = y1 + 1.4;
    if (y2 > h - 0.3) break;
    for (let z = z1 + 1.2; z + 1.2 < z2; z += 3) {
      const lit = o.licht && ((Math.round(z) + v) % 3 === 0);
      s.add(`<polygon points="${pts([[X, z, y1], [X, z + 1.2, y1], [X, z + 1.2, y2], [X, z, y2]])}" fill="${lit ? '#ffd98a' : (o.raam || '#3d4b5c')}" opacity=".9"/>`);
    }
  }
}
// gevel op het vlak Z = cte (naar de bestuurder gericht), van x1 tot x2
function voorgevel(s, x1, x2, Z, h, col, o = {}) {
  s.add(`<polygon points="${pts([[x1, Z, 0], [x2, Z, 0], [x2, Z, h], [x1, Z, h]])}" fill="${col}" stroke="#00000033" stroke-width="1"/>`);
  if (o.dak) s.add(`<polygon points="${pts([[x1 - 0.3, Z, h], [x2 + 0.3, Z, h], [(x1 + x2) / 2 + 0.8, Z, h + 2.6], [(x1 + x2) / 2 - 0.8, Z, h + 2.6]])}" fill="${o.dak}"/>`);
  if (o.ramen === false) return;
  for (let y1 = 1.0; y1 + 1.4 < h - 0.3; y1 += 3) {
    for (let x = x1 + 0.9; x + 1.2 < x2; x += 2.6) {
      const lit = o.licht && ((Math.round(x) + Math.round(y1)) % 3 === 0);
      s.add(`<polygon points="${pts([[x, Z, y1], [x + 1.2, Z, y1], [x + 1.2, Z, y1 + 1.4], [x, Z, y1 + 1.4]])}" fill="${lit ? '#ffd98a' : (o.raam || '#3d4b5c')}" opacity=".9"/>`);
    }
  }
  if (o.deur) { const [dx] = [o.deur]; s.add(`<polygon points="${pts([[dx, Z, 0], [dx + 1.1, Z, 0], [dx + 1.1, Z, 2.1], [dx, Z, 2.1]])}" fill="#5b3b25"/>`); }
}
function boom(s, X, Z, h = 7, donker = false) {
  const [x, y] = P(X, Z), k = sc(Z);
  s.rect(x - 0.18 * k, y - h * 0.45 * k, 0.36 * k, h * 0.45 * k, '#5b4330');
  const c1 = donker ? '#1d3524' : '#3e7d45', c2 = donker ? '#264430' : '#55a05c';
  s.add(`<ellipse cx="${f(x)}" cy="${f(y - h * 0.65 * k)}" rx="${f(h * 0.33 * k)}" ry="${f(h * 0.36 * k)}" fill="${c1}"/>`);
  s.add(`<ellipse cx="${f(x - h * 0.08 * k)}" cy="${f(y - h * 0.75 * k)}" rx="${f(h * 0.18 * k)}" ry="${f(h * 0.17 * k)}" fill="${c2}" opacity=".8"/>`);
}
function haag(s, X, z1, z2, h = 1.3, col = '#3f7a3c') {
  s.add(`<polygon points="${pts([[X, z1, 0], [X, z2, 0], [X, z2, h], [X, z1, h]])}" fill="${col}" stroke="#2c5a2a" stroke-width="1"/>`);
}
function haagX(s, x1, x2, Z, h = 1.3, col = '#3f7a3c') {
  s.add(`<polygon points="${pts([[x1, Z, 0], [x2, Z, 0], [x2, Z, h], [x1, Z, h]])}" fill="${col}" stroke="#2c5a2a" stroke-width="1"/>`);
}
function lantaarn(s, X, Z, nacht = false) {
  const [x, y] = P(X, Z), k = sc(Z);
  s.rect(x - 0.06 * k, y - 6 * k, 0.12 * k, 6 * k, '#6b7280');
  const dir = X < 0 ? 1 : -1;
  s.line(x, y - 6 * k, x + dir * 1.0 * k, y - 6.1 * k, '#6b7280', Math.max(1, 0.1 * k));
  s.rect(x + dir * 1.0 * k - 0.25 * k, y - 6.15 * k, 0.5 * k, 0.15 * k, nacht ? '#ffe7a0' : '#9aa3ad');
  if (nacht) s.add(`<ellipse cx="${f(x + dir * 1.0 * k)}" cy="${f(y - 5.9 * k)}" rx="${f(0.6 * k)}" ry="${f(0.3 * k)}" fill="#ffe7a0" opacity=".35"/>`);
}
// verkeersbord op een paal; maat in meter (iets groter dan echt voor de leesbaarheid)
function bord(s, code, X, Z, o = {}) {
  const k = sc(Z), m = (o.m || 0.9) * k, hoog = (o.h || 2.3);
  const [x, y] = P(X, Z);
  if (o.paal !== false) s.rect(x - 0.05 * k, y - hoog * k, Math.max(1.5, 0.1 * k), hoog * k, '#8d949e');
  s.sign(code, x, y - hoog * k - m / 2 + (o.dy || 0) * k, m, { pole: false });
  return [x, y - hoog * k];
}
function onderbord(s, code, X, Z, o = {}) {
  const k = sc(Z), m = (o.m || 0.9) * k, hoog = (o.h || 2.3);
  const [x, y] = P(X, Z);
  s.sign(code, x, y - (hoog - 0.05) * k + m * 0.25, m, { pole: false });
}

// ---------- verkeerslicht ----------
// toestand: { r, o, g } booleans; pijlR / pijlL: 'g' voor een extra groene pijl; uit: alles donker
function verkeerslicht(s, X, Z, t = {}, o = {}) {
  const k = sc(Z) * (o.k || 1.35);
  const [x, y] = P(X, Z);
  const kk = sc(Z);
  const top = y - (o.h || 2.4) * kk - 1.0 * k;
  s.rect(x - 0.06 * kk, top + 0.5 * k, Math.max(1.6, 0.12 * kk), y - top - 0.5 * k, '#59606b');
  const bw = 0.36 * k, bh = 1.0 * k;
  s.add(`<rect x="${f(x - bw / 2)}" y="${f(top)}" width="${f(bw)}" height="${f(bh)}" rx="${f(0.05 * k)}" fill="#1e2228" stroke="#f2c230" stroke-width="${f(Math.max(1, 0.03 * k))}"/>`);
  const r = 0.12 * k;
  const lamp = (cy, kleur, aan) => {
    const offc = { r: '#3a1414', o: '#3a2a10', g: '#10301c' }[kleur];
    const onc = { r: '#ff3b30', o: '#ffae1a', g: '#3dff7a' }[kleur];
    if (aan) s.circle(x, cy, f(r * 2.1), onc, 'opacity=".28"');
    s.circle(x, cy, f(r), aan ? onc : offc, `stroke="#000" stroke-width="${f(Math.max(0.6, 0.015 * k))}"`);
  };
  lamp(top + 0.19 * k, 'r', t.r); lamp(top + 0.5 * k, 'o', t.o); lamp(top + 0.81 * k, 'g', t.g);
  // extra pijlmodule rechts naast het groene licht
  const pijl = (dx, richting, aan) => {
    const px = x + dx, py = top + 0.81 * k;
    s.add(`<rect x="${f(px - bw / 2)}" y="${f(py - 0.17 * k)}" width="${f(bw)}" height="${f(0.34 * k)}" rx="${f(0.05 * k)}" fill="#1e2228" stroke="#f2c230" stroke-width="${f(Math.max(1, 0.03 * k))}"/>`);
    if (aan) s.circle(px, py, f(r * 2.1), '#3dff7a', 'opacity=".28"');
    s.circle(px, py, f(r), '#0d1a12');
    const c = aan ? '#3dff7a' : '#173322', a = r * 0.75;
    const d = richting === 'R' ? 1 : -1;
    s.add(`<path d="M ${f(px - d * a)} ${f(py)} L ${f(px + d * a * 0.35)} ${f(py)} M ${f(px + d * a * 0.05)} ${f(py - a * 0.55)} L ${f(px + d * a * 0.7)} ${f(py)} L ${f(px + d * a * 0.05)} ${f(py + a * 0.55)}" stroke="${c}" stroke-width="${f(Math.max(1.2, r * 0.38))}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
  };
  if (t.pijlR) pijl(bw * 1.05, 'R', t.pijlR === 'g');
  if (t.pijlL) pijl(-bw * 1.05, 'L', t.pijlL === 'g');
  return { x, top, bw, k };
}
// licht voor bussen en trams: witte tekens op zwart (balk, cirkel, driehoek)
function buslicht(s, x, top, k, teken) {
  const bw = 0.36 * k, bh = 1.0 * k, r = 0.12 * k;
  s.add(`<rect x="${f(x - bw / 2)}" y="${f(top)}" width="${f(bw)}" height="${f(bh)}" rx="${f(0.05 * k)}" fill="#111316" stroke="#f2c230" stroke-width="${f(Math.max(1, 0.03 * k))}"/>`);
  [0.19, 0.5, 0.81].forEach((p) => s.circle(x, top + p * k, f(r), '#050608'));
  const cy = top + 0.19 * k;
  if (teken === 'verticaal') { s.circle(x, cy, f(r * 1.9), '#ffffff', 'opacity=".18"'); s.rect(x - r * 0.18, cy - r * 0.8, r * 0.36, r * 1.6, '#ffffff'); }
  if (teken === 'horizontaal') { s.circle(x, cy, f(r * 1.9), '#ffffff', 'opacity=".18"'); s.rect(x - r * 0.8, cy - r * 0.18, r * 1.6, r * 0.36, '#ffffff'); }
}

// ---------- voertuigen (scherm-tekening op schaal van diepte Z) ----------
const KLEUR = { rood: '#c8322f', blauw: '#2a5db0', grijs: '#8f98a3', wit: '#eef0f2', zwart: '#24272c', groen: '#2f7d4f', geel: '#e2b021', zilver: '#b9c0c8', bruin: '#7a4b2a' };
function wielen(s, xs, gy, r) { xs.forEach((wx) => { s.circle(wx, gy - r, f(r), '#16181c'); s.circle(wx, gy - r, f(r * 0.5), '#a8afb8'); }); }
function glow(s, x, y, r, col, op = 0.35) { s.circle(x, y, f(r), col, `opacity="${op}"`); }
// auto in zijaanzicht. dir 'R' = rijdt naar rechts (+X), 'L' = naar links
function autoZij(s, X, Z, dir, kleur, o = {}) {
  const k = sc(Z), [cx, gy] = P(X, Z), d = dir === 'R' ? 1 : -1, col = KLEUR[kleur] || kleur;
  const L = 4.3;
  const M = (x, y) => [cx + d * (x - L / 2) * k, gy - y * k];
  const pp = (arr) => arr.map((p) => M(...p)).map(([a, b]) => `${f(a)},${f(b)}`).join(' ');
  s.add(`<ellipse cx="${f(cx)}" cy="${f(gy)}" rx="${f(2.3 * k)}" ry="${f(0.12 * k)}" fill="#000" opacity=".25"/>`);
  s.add(`<polygon points="${pp([[0.02, 0.3], [0, 0.82], [0.85, 0.9], [1.3, 1.38], [2.85, 1.42], [3.35, 0.92], [4.2, 0.8], [4.3, 0.5], [4.25, 0.3]])}" fill="${col}" stroke="#1c2230" stroke-width="${f(Math.max(0.8, 0.03 * k))}"/>`);
  s.add(`<polygon points="${pp([[1.42, 0.93], [1.5, 1.3], [2.8, 1.33], [3.2, 0.93]])}" fill="#2b3a4a"/>`);
  s.add(`<line x1="${f(M(2.2, 0.93)[0])}" y1="${f(M(2.2, 0.93)[1])}" x2="${f(M(2.2, 1.32)[0])}" y2="${f(M(2.2, 1.32)[1])}" stroke="${col}" stroke-width="${f(0.08 * k)}"/>`);
  const hl = M(4.22, 0.68), tl = M(0.06, 0.7);
  s.circle(hl[0], hl[1], f(0.08 * k), o.lichten ? '#fff6c8' : '#f3f0d8');
  if (o.lichten) glow(s, hl[0] + d * 0.3 * k, hl[1], 0.5 * k, '#fff6c8', 0.35);
  s.circle(tl[0], tl[1], f(0.07 * k), '#d22');
  if (o.blink) { const b = o.blink === 'voor' ? M(4.15, 0.78) : M(0.1, 0.8); glow(s, b[0], b[1], 0.28 * k, '#ff9d00', 0.5); s.circle(b[0], b[1], f(0.09 * k), '#ffb000'); }
  wielen(s, [M(0.85, 0)[0], M(3.45, 0)[0]], gy, 0.33 * k);
}
// auto vooraanzicht (tegenligger of auto die naar je toe rijdt). blink: 'L' of 'R' = vanuit het standpunt van de bestuurder van die auto
function autoVoor(s, X, Z, kleur, o = {}) {
  const k = sc(Z), [cx, gy] = P(X, Z), col = KLEUR[kleur] || kleur;
  s.add(`<ellipse cx="${f(cx)}" cy="${f(gy)}" rx="${f(1.05 * k)}" ry="${f(0.1 * k)}" fill="#000" opacity=".3"/>`);
  s.rect(cx - 0.78 * k, gy - 0.32 * k, 0.32 * k, 0.32 * k, '#16181c'); s.rect(cx + 0.46 * k, gy - 0.32 * k, 0.32 * k, 0.32 * k, '#16181c');
  s.add(`<rect x="${f(cx - 0.9 * k)}" y="${f(gy - 0.9 * k)}" width="${f(1.8 * k)}" height="${f(0.62 * k)}" rx="${f(0.12 * k)}" fill="${col}" stroke="#1c2230" stroke-width="${f(Math.max(0.8, 0.03 * k))}"/>`);
  s.add(`<polygon points="${f(cx - 0.78 * k)},${f(gy - 0.88 * k)} ${f(cx + 0.78 * k)},${f(gy - 0.88 * k)} ${f(cx + 0.6 * k)},${f(gy - 1.42 * k)} ${f(cx - 0.6 * k)},${f(gy - 1.42 * k)}" fill="${col}" stroke="#1c2230" stroke-width="${f(Math.max(0.8, 0.03 * k))}"/>`);
  s.add(`<polygon points="${f(cx - 0.7 * k)},${f(gy - 0.92 * k)} ${f(cx + 0.7 * k)},${f(gy - 0.92 * k)} ${f(cx + 0.56 * k)},${f(gy - 1.36 * k)} ${f(cx - 0.56 * k)},${f(gy - 1.36 * k)}" fill="#2b3a4a"/>`);
  s.rect(cx - 0.35 * k, gy - 0.6 * k, 0.7 * k, 0.16 * k, '#2a2d33');
  s.rect(cx - 0.26 * k, gy - 0.4 * k, 0.52 * k, 0.11 * k, '#f4f4f4');
  [-1, 1].forEach((sd) => {
    const lx = cx + sd * 0.64 * k, ly = gy - 0.66 * k;
    s.add(`<ellipse cx="${f(lx)}" cy="${f(ly)}" rx="${f(0.17 * k)}" ry="${f(0.08 * k)}" fill="#fff6c8" stroke="#555" stroke-width=".6"/>`);
    if (o.lichten) glow(s, lx, ly, 0.45 * k, '#fff6c8', 0.4);
  });
  if (o.blink) { // eigen rechterkant van die bestuurder = links in beeld
    const sd = o.blink === 'R' ? -1 : 1;
    const bx = cx + sd * 0.86 * k, by = gy - 0.66 * k;
    glow(s, bx, by, 0.3 * k, '#ff9d00', 0.55); s.circle(bx, by, f(0.09 * k), '#ffb000');
  }
}
// auto achteraanzicht (rijdt voor je uit)
function autoAchter(s, X, Z, kleur, o = {}) {
  const k = sc(Z), [cx, gy] = P(X, Z), col = KLEUR[kleur] || kleur;
  s.add(`<ellipse cx="${f(cx)}" cy="${f(gy)}" rx="${f(1.05 * k)}" ry="${f(0.1 * k)}" fill="#000" opacity=".3"/>`);
  s.rect(cx - 0.78 * k, gy - 0.32 * k, 0.32 * k, 0.32 * k, '#16181c'); s.rect(cx + 0.46 * k, gy - 0.32 * k, 0.32 * k, 0.32 * k, '#16181c');
  s.add(`<rect x="${f(cx - 0.9 * k)}" y="${f(gy - 0.92 * k)}" width="${f(1.8 * k)}" height="${f(0.64 * k)}" rx="${f(0.12 * k)}" fill="${col}" stroke="#1c2230" stroke-width="${f(Math.max(0.8, 0.03 * k))}"/>`);
  s.add(`<polygon points="${f(cx - 0.8 * k)},${f(gy - 0.9 * k)} ${f(cx + 0.8 * k)},${f(gy - 0.9 * k)} ${f(cx + 0.62 * k)},${f(gy - 1.42 * k)} ${f(cx - 0.62 * k)},${f(gy - 1.42 * k)}" fill="${col}" stroke="#1c2230" stroke-width="${f(Math.max(0.8, 0.03 * k))}"/>`);
  s.add(`<polygon points="${f(cx - 0.7 * k)},${f(gy - 0.95 * k)} ${f(cx + 0.7 * k)},${f(gy - 0.95 * k)} ${f(cx + 0.56 * k)},${f(gy - 1.36 * k)} ${f(cx - 0.56 * k)},${f(gy - 1.36 * k)}" fill="#2b3a4a"/>`);
  s.rect(cx - 0.26 * k, gy - 0.55 * k, 0.52 * k, 0.11 * k, '#f4f4f4');
  [-1, 1].forEach((sd) => {
    const lx = cx + sd * 0.7 * k, ly = gy - 0.7 * k;
    s.rect(lx - 0.16 * k, ly - 0.06 * k, 0.32 * k, 0.12 * k, o.rem ? '#ff2d2d' : '#a51c1c');
    if (o.rem) glow(s, lx, ly, 0.35 * k, '#ff2d2d', 0.35);
  });
  if (o.blink) { const sd = o.blink === 'R' ? 1 : -1; const bx = cx + sd * 0.86 * k, by = gy - 0.78 * k; glow(s, bx, by, 0.3 * k, '#ff9d00', 0.55); s.circle(bx, by, f(0.09 * k), '#ffb000'); }
}
// bestelwagen / ziekenwagen / politie in zijaanzicht
function busjeZij(s, X, Z, dir, o = {}) {
  const k = sc(Z), [cx, gy] = P(X, Z), d = dir === 'R' ? 1 : -1;
  const L = o.L || 5.4, Hh = o.H || 2.5;
  const M = (x, y) => [cx + d * (x - L / 2) * k, gy - y * k];
  const pp = (arr) => arr.map((p) => M(...p)).map(([a, b]) => `${f(a)},${f(b)}`).join(' ');
  s.add(`<ellipse cx="${f(cx)}" cy="${f(gy)}" rx="${f(L / 2 * k)}" ry="${f(0.13 * k)}" fill="#000" opacity=".25"/>`);
  s.add(`<polygon points="${pp([[0, 0.3], [0, Hh], [L - 1.1, Hh], [L - 0.2, 1.2], [L, 1.0], [L, 0.3]])}" fill="${o.kleur || '#f4f4f4'}" stroke="#1c2230" stroke-width="${f(Math.max(0.8, 0.03 * k))}"/>`);
  s.add(`<polygon points="${pp([[L - 1.15, Hh - 0.15], [L - 0.35, 1.3], [L - 1.15, 1.3]])}" fill="#2b3a4a"/>`);
  if (o.band) o.band.forEach(([y1, y2, c]) => s.add(`<polygon points="${pp([[0, y1], [L - 0.05, y1], [L - 0.05, y2], [0, y2]])}" fill="${c}"/>`));
  if (o.blokjes) { // geblokte band
    const [y1, y2, c1, c2] = o.blokjes; const n = Math.floor((L - 0.3) / 0.35);
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = 0.05 + i * 0.35, yy = y1 + j * (y2 - y1) / 2; s.add(`<polygon points="${pp([[x, yy], [x + 0.35, yy], [x + 0.35, yy + (y2 - y1) / 2], [x, yy + (y2 - y1) / 2]])}" fill="${(i + j) % 2 ? c1 : c2}"/>`); }
  }
  if (o.tekst) { const [tx, ty] = M(L * 0.42, o.tekstY || 1.55); s.add(`<text x="${f(tx)}" y="${f(ty)}" font-family="Arial, sans-serif" font-weight="800" font-size="${f(0.36 * k)}" fill="${o.tekstKleur || '#1c3f94'}" text-anchor="middle">${esc(o.tekst)}</text>`); }
  const hl = M(L - 0.05, 0.75); s.circle(hl[0], hl[1], f(0.09 * k), '#fff6c8');
  if (o.zwaai) { // zwaailichten op het dak
    const kl = o.zwaai === 'blauw' ? '#2f7bff' : '#ffa31a';
    [0.9, L - 1.4].forEach((x) => { const [a, b] = M(x, Hh + 0.12); glow(s, a, b, 0.9 * k, kl, 0.28); glow(s, a, b, 0.45 * k, kl, 0.45); s.rect(a - 0.22 * k, b - 0.1 * k, 0.44 * k, 0.2 * k, kl); });
    if (o.zwaaiVoor) { const [a, b] = M(L - 0.05, 0.95); glow(s, a, b, 0.4 * k, kl, 0.45); }
  }
  wielen(s, [M(1.0, 0)[0], M(L - 1.0, 0)[0]], gy, 0.38 * k);
}
// takelwagen in zijaanzicht
function takelwagen(s, X, Z, dir, o = {}) {
  const k = sc(Z), [cx, gy] = P(X, Z), d = dir === 'R' ? 1 : -1, L = 7;
  const M = (x, y) => [cx + d * (x - L / 2) * k, gy - y * k];
  const pp = (arr) => arr.map((p) => M(...p)).map(([a, b]) => `${f(a)},${f(b)}`).join(' ');
  s.add(`<ellipse cx="${f(cx)}" cy="${f(gy)}" rx="${f(L / 2 * k)}" ry="${f(0.14 * k)}" fill="#000" opacity=".25"/>`);
  s.add(`<polygon points="${pp([[0, 0.5], [0, 1.25], [4.9, 1.25], [4.9, 0.5]])}" fill="#5a616b" stroke="#1c2230" stroke-width="1"/>`);
  if (o.lading) { // auto in panne op de laadbak, voorkant naar de cabine, met spanbanden
    const col = KLEUR[o.lading] || o.lading, x0 = 0.35, y0 = 1.25;
    const A = (x, y) => M(x0 + x, y0 + y);
    const pa = (arr) => arr.map((p) => A(...p)).map(([u, v]) => `${f(u)},${f(v)}`).join(' ');
    s.add(`<polygon points="${pa([[0.02, 0.3], [0, 0.82], [0.85, 0.9], [1.3, 1.38], [2.85, 1.42], [3.35, 0.92], [4.2, 0.8], [4.3, 0.5], [4.25, 0.3]])}" fill="${col}" stroke="#1c2230" stroke-width="${f(Math.max(0.8, 0.03 * k))}"/>`);
    s.add(`<polygon points="${pa([[1.42, 0.93], [1.5, 1.3], [2.8, 1.33], [3.2, 0.93]])}" fill="#2b3a4a"/>`);
    const hl = A(4.22, 0.68); s.circle(hl[0], hl[1], f(0.08 * k), '#d9d6c4');
    wielen(s, [A(0.85, 0)[0], A(3.45, 0)[0]], A(0, 0)[1], 0.33 * k);
    [0.85, 3.45].forEach((x) => s.line(A(x - 0.35, 0.05)[0], A(x - 0.35, 0.05)[1], A(x + 0.35, -0.05)[0], A(x + 0.35, 0.05)[1], '#e0b400', Math.max(1, 0.06 * k)));
  } else {
    s.add(`<polygon points="${pp([[0.2, 1.25], [0.6, 2.4], [1.0, 2.4], [0.9, 1.25]])}" fill="#3a3f47"/>`);
    s.add(`<line x1="${f(M(0.8, 2.3)[0])}" y1="${f(M(0.8, 2.3)[1])}" x2="${f(M(-0.4, 1.1)[0])}" y2="${f(M(-0.4, 1.1)[1])}" stroke="#2a2d33" stroke-width="${f(0.1 * k)}"/>`);
  }
  s.add(`<polygon points="${pp([[5.0, 0.5], [5.0, 2.9], [6.3, 2.9], [7.0, 1.8], [7.0, 0.5]])}" fill="#f08a1c" stroke="#1c2230" stroke-width="1"/>`);
  s.add(`<polygon points="${pp([[5.15, 2.7], [6.2, 2.7], [6.8, 1.85], [5.15, 1.85]])}" fill="#2b3a4a"/>`);
  const [a, b] = M(5.6, 3.05); glow(s, a, b, 1.1 * k, '#ffa31a', 0.3); glow(s, a, b, 0.5 * k, '#ffa31a', 0.55); s.rect(a - 0.45 * k, b - 0.1 * k, 0.9 * k, 0.22 * k, '#ffb02e');
  wielen(s, [M(1.4, 0)[0], M(3.6, 0)[0], M(6.0, 0)[0]], gy, 0.48 * k);
}
// tram in zijaanzicht; voorkant op X, rijdt in richting dir; rest loopt door uit beeld
function tramZij(s, X, Z, dir, o = {}) {
  const k = sc(Z), [fx, gy] = P(X, Z), d = dir === 'R' ? 1 : -1, L = 30, Hh = 3.3;
  const M = (x, y) => [fx - d * x * k, gy - y * k]; // x = afstand achter de neus
  const pp = (arr) => arr.map((p) => M(...p)).map(([a, b]) => `${f(a)},${f(b)}`).join(' ');
  s.add(`<polygon points="${pp([[0.1, 0.35], [0, 1.1], [0.35, Hh], [L, Hh], [L, 0.35]])}" fill="#eceef0" stroke="#1c2230" stroke-width="1.2"/>`);
  s.add(`<polygon points="${pp([[0.12, 1.3], [0.45, Hh - 0.25], [1.6, Hh - 0.25], [1.6, 1.3]])}" fill="#2b3a4a"/>`);
  for (let x = 2.2; x < L - 1; x += 2.3) s.add(`<polygon points="${pp([[x, 1.35], [x + 1.6, 1.35], [x + 1.6, Hh - 0.35], [x, Hh - 0.35]])}" fill="#3a4a5c"/>`);
  s.add(`<polygon points="${pp([[0.05, 0.45], [L, 0.45], [L, 0.95], [0.05, 0.95]])}" fill="${o.band || '#c9a227'}"/>`);
  s.add(`<line x1="${f(M(4, Hh)[0])}" y1="${f(M(4, Hh)[1])}" x2="${f(M(6, Hh + 1.6)[0])}" y2="${f(M(6, Hh + 1.6)[1])}" stroke="#333" stroke-width="${f(0.06 * k)}"/>`);
  const hl = M(0.1, 0.75); s.circle(hl[0], hl[1], f(0.12 * k), '#fff6c8'); glow(s, hl[0] - d * 0.2 * k, hl[1], 0.5 * k, '#fff6c8', 0.4);
  for (let x = 2; x < L; x += 7) wielen(s, [M(x, 0)[0], M(x + 1.8, 0)[0]], gy, 0.3 * k);
}
// bus vooraanzicht / achteraanzicht
function busAchter(s, X, Z, o = {}) {
  const k = sc(Z), [cx, gy] = P(X, Z);
  s.add(`<rect x="${f(cx - 1.27 * k)}" y="${f(gy - 3.1 * k)}" width="${f(2.54 * k)}" height="${f(2.85 * k)}" rx="${f(0.15 * k)}" fill="${o.kleur || '#f2f2f2'}" stroke="#1c2230" stroke-width="1.2"/>`);
  s.rect(cx - 1.05 * k, gy - 2.9 * k, 2.1 * k, 0.9 * k, '#2b3a4a');
  s.rect(cx - 1.27 * k, gy - 1.5 * k, 2.54 * k, 0.35 * k, o.band || '#f2c230');
  s.rect(cx - 0.3 * k, gy - 0.75 * k, 0.6 * k, 0.15 * k, '#f4f4f4');
  [-1, 1].forEach((sd) => s.rect(cx + sd * 1.05 * k - 0.1 * k, gy - 1.0 * k, 0.2 * k, 0.35 * k, '#b51c1c'));
  s.rect(cx - 1.1 * k, gy - 0.28 * k, 0.4 * k, 0.28 * k, '#16181c'); s.rect(cx + 0.7 * k, gy - 0.28 * k, 0.4 * k, 0.28 * k, '#16181c');
}
// fietser in zijaanzicht
function fietserZij(s, X, Z, dir, o = {}) {
  const k = sc(Z), [cx, gy] = P(X, Z), d = dir === 'R' ? 1 : -1;
  const M = (x, y) => [cx + d * x * k, gy - y * k];
  const w = Math.max(1, 0.05 * k);
  const r = 0.34;
  [[-0.55], [0.55]].forEach(([x]) => { const [a, b] = M(x, r); s.circle(a, b, f(r * k), 'none', `stroke="#1c1c1c" stroke-width="${f(w * 1.4)}"`); });
  const fr = (a, b) => { const [x1, y1] = M(...a), [x2, y2] = M(...b); s.line(x1, y1, x2, y2, o.frame || '#c0392b', w * 1.5); };
  fr([-0.55, r], [0, r]); fr([0, r], [-0.1, 0.85]); fr([-0.55, r], [-0.1, 0.85]); fr([-0.1, 0.85], [0.45, 0.88]); fr([0, r], [0.45, 0.88]); fr([0.45, 0.88], [0.55, r]); fr([0.45, 0.88], [0.4, 1.05]);
  // berijder
  const lijf = o.jas || '#2d6fb7';
  const heup = M(-0.1, 0.95), schouder = M(0.25, 1.5), hoofd = M(0.33, 1.72), hand = M(0.38, 1.05), knie = M(0.18, 0.72), voet = M(0.02, r);
  s.line(heup[0], heup[1], knie[0], knie[1], '#2a2f3a', w * 3); s.line(knie[0], knie[1], voet[0], voet[1], '#2a2f3a', w * 2.6);
  s.line(heup[0], heup[1], schouder[0], schouder[1], lijf, w * 5);
  s.line(schouder[0], schouder[1], hand[0], hand[1], lijf, w * 2.2);
  s.circle(hoofd[0], hoofd[1], f(0.13 * k), '#f1c9a5');
  s.add(`<path d="M ${f(hoofd[0] - 0.14 * k)} ${f(hoofd[1] - 0.02 * k)} A ${f(0.15 * k)} ${f(0.13 * k)} 0 0 1 ${f(hoofd[0] + 0.14 * k)} ${f(hoofd[1] - 0.02 * k)} Z" fill="${o.helm || '#3a2a1c'}"/>`);
}
// fietser achteraanzicht (rijdt voor je uit)
function fietserAchter(s, X, Z, o = {}) {
  const k = sc(Z), [cx, gy] = P(X, Z), w = Math.max(1, 0.05 * k);
  s.rect(cx - 0.03 * k, gy - 0.68 * k, 0.06 * k, 0.68 * k, '#1c1c1c');
  s.rect(cx - 0.035 * k, gy - 0.55 * k, 0.07 * k, 0.08 * k, '#e02020');
  s.line(cx - 0.12 * k, gy - 0.8 * k, cx - 0.06 * k, gy - 0.35 * k, '#2a2f3a', w * 2.6); s.line(cx + 0.12 * k, gy - 0.8 * k, cx + 0.06 * k, gy - 0.4 * k, '#2a2f3a', w * 2.6);
  s.add(`<rect x="${f(cx - 0.22 * k)}" y="${f(gy - 1.5 * k)}" width="${f(0.44 * k)}" height="${f(0.65 * k)}" rx="${f(0.1 * k)}" fill="${o.jas || '#2e8b57'}"/>`);
  s.line(cx - 0.22 * k, gy - 1.35 * k, cx - 0.3 * k, gy - 1.05 * k, o.jas || '#2e8b57', w * 2); s.line(cx + 0.22 * k, gy - 1.35 * k, cx + 0.3 * k, gy - 1.05 * k, o.jas || '#2e8b57', w * 2);
  s.line(cx - 0.32 * k, gy - 1.05 * k, cx + 0.32 * k, gy - 1.05 * k, '#1c1c1c', w * 1.2);
  s.circle(cx, gy - 1.65 * k, f(0.13 * k), '#3a2a1c');
  if (o.rugzak) s.rect(cx - 0.17 * k, gy - 1.45 * k, 0.34 * k, 0.4 * k, o.rugzak);
}
// voetganger staand; kijkt naar links (L), rechts (R) of naar voor (V)
function voetganger(s, X, Z, o = {}) {
  const k = sc(Z), [cx, gy] = P(X, Z), w = Math.max(1, 0.05 * k), h = o.h || 1.72;
  const been = o.broek || '#2a2f3a', jas = o.jas || '#a23b3b';
  const stap = o.stap ? 0.18 : 0.06;
  s.line(cx - stap * k, gy, cx - 0.05 * k, gy - 0.85 * h / 1.72 * k, been, w * 3); s.line(cx + stap * k, gy, cx + 0.05 * k, gy - 0.85 * h / 1.72 * k, been, w * 3);
  s.add(`<rect x="${f(cx - 0.21 * k)}" y="${f(gy - (h - 0.25) * k)}" width="${f(0.42 * k)}" height="${f((h - 0.25 - 0.8) * k)}" rx="${f(0.08 * k)}" fill="${jas}"/>`);
  s.line(cx - 0.2 * k, gy - (h - 0.32) * k, cx - 0.26 * k, gy - (h - 0.9) * k, jas, w * 2.2); s.line(cx + 0.2 * k, gy - (h - 0.32) * k, cx + 0.26 * k, gy - (h - 0.9) * k, jas, w * 2.2);
  s.circle(cx, gy - (h - 0.12) * k, f(0.12 * k), '#f1c9a5');
  const hx = o.kijk === 'L' ? -0.06 : o.kijk === 'R' ? 0.06 : 0;
  s.add(`<path d="M ${f(cx - 0.13 * k)} ${f(gy - (h - 0.1) * k)} A ${f(0.13 * k)} ${f(0.13 * k)} 0 0 1 ${f(cx + 0.13 * k)} ${f(gy - (h - 0.1) * k)} Z" fill="${o.haar || '#4a3020'}" transform="translate(${f(-hx * k)} 0)"/>`);
  if (o.tas) s.rect(cx + 0.24 * k, gy - (h - 0.95) * k, 0.18 * k, 0.24 * k, o.tas);
}
// agent of signaalgever, vooraanzicht; houding: 'horizontaal' | 'wenken' | 'schijf' | 'rechtop'
function persoonVest(s, X, Z, houding, o = {}) {
  const k = sc(Z) * (o.s || 1), [cx, gy] = P(X, Z), w = Math.max(1, 0.05 * k), h = 1.8;
  const vest = o.vest || '#d9f20f';
  s.add(`<ellipse cx="${f(cx)}" cy="${f(gy)}" rx="${f(0.4 * k)}" ry="${f(0.06 * k)}" fill="#000" opacity=".3"/>`);
  s.line(cx - 0.1 * k, gy, cx - 0.08 * k, gy - 0.9 * k, '#1f2a44', w * 3.4); s.line(cx + 0.1 * k, gy, cx + 0.08 * k, gy - 0.9 * k, '#1f2a44', w * 3.4);
  s.add(`<rect x="${f(cx - 0.24 * k)}" y="${f(gy - 1.55 * k)}" width="${f(0.48 * k)}" height="${f(0.72 * k)}" rx="${f(0.08 * k)}" fill="${vest}" stroke="#7a8a10" stroke-width="${f(Math.max(0.6, 0.02 * k))}"/>`);
  if (o.politie) {
    s.rect(cx - 0.24 * k, gy - 1.17 * k, 0.48 * k, 0.12 * k, '#1d3f8f');
    s.add(`<text x="${f(cx)}" y="${f(gy - 1.08 * k)}" font-family="Arial, sans-serif" font-weight="800" font-size="${f(0.1 * k)}" fill="#ffffff" text-anchor="middle">POLITIE</text>`);
    s.rect(cx - 0.24 * k, gy - 0.98 * k, 0.48 * k, 0.04 * k, '#c9ccd2');
  } else { s.rect(cx - 0.24 * k, gy - 1.2 * k, 0.48 * k, 0.05 * k, '#c9ccd2'); s.rect(cx - 0.24 * k, gy - 1.0 * k, 0.48 * k, 0.05 * k, '#c9ccd2'); }
  const mouw = o.mouw || '#1f2a44', hand = o.handschoen || '#f1c9a5';
  const sl = [cx - 0.22 * k, gy - 1.5 * k], sr = [cx + 0.22 * k, gy - 1.5 * k];
  const arm = (a, b, c) => { s.line(a[0], a[1], b[0], b[1], mouw, w * 2.4); s.line(b[0], b[1], c[0], c[1], mouw, w * 2.2); s.circle(c[0], c[1], f(0.06 * k), hand); };
  if (houding === 'horizontaal') {
    arm(sl, [cx - 0.55 * k, gy - 1.49 * k], [cx - 0.9 * k, gy - 1.48 * k]);
    arm(sr, [cx + 0.55 * k, gy - 1.49 * k], [cx + 0.9 * k, gy - 1.48 * k]);
  } else if (houding === 'rechtop') {
    arm(sl, [cx - 0.26 * k, gy - 1.2 * k], [cx - 0.26 * k, gy - 0.92 * k]);
    arm(sr, [cx + 0.26 * k, gy - 1.85 * k], [cx + 0.26 * k, gy - 2.2 * k]);
  } else if (houding === 'wenken') { // wenkt het verkeer naar zich toe: bovenarm schuin omlaag, onderarm omhoog, hand zwaait naar het hoofd; vage tweede onderarm + bewegingsboogjes
    // elleboog opzij op borsthoogte, onderarm omhoog tot schouder-/kinhoogte (niet boven het hoofd: dat is het teken 'arm omhoog')
    const el = [cx - 0.55 * k, gy - 1.32 * k], hand = [cx - 0.6 * k, gy - 1.64 * k], hand2 = [cx - 0.34 * k, gy - 1.6 * k];
    s.add(`<g opacity=".35">`); s.line(el[0], el[1], hand2[0], hand2[1], mouw, w * 2.2); s.circle(hand2[0], hand2[1], f(0.06 * k), o.handschoen || '#f1c9a5'); s.add('</g>');
    arm(sl, el, hand);
    arm(sr, [cx + 0.27 * k, gy - 1.2 * k], [cx + 0.27 * k, gy - 0.92 * k]);
    // bewegingsboogjes rond de elleboog, van buiten naar het lichaam toe, met pijlpunt naar binnen
    const ang = (p) => Math.atan2(p[1] - el[1], p[0] - el[0]);
    const a0 = ang(hand) - 0.4, a1 = ang(hand2) - 0.12;
    [[0.45, 1], [0.56, 0.7]].forEach(([r, op], i) => {
      const R = r * k, p0 = [el[0] + Math.cos(a0) * R, el[1] + Math.sin(a0) * R], p1 = [el[0] + Math.cos(a1) * R, el[1] + Math.sin(a1) * R];
      s.add(`<path d="M ${f(p0[0])} ${f(p0[1])} A ${f(R)} ${f(R)} 0 0 1 ${f(p1[0])} ${f(p1[1])}" stroke="#ffffff" stroke-width="${f(Math.max(1.6, w * 1.2))}" fill="none" stroke-linecap="round" opacity="${op}"/>`);
      if (i === 0) { // gevulde pijlpunt aan het eind van de binnenste boog: de hand gaat naar het lichaam toe
        const tx = -Math.sin(a1), ty = Math.cos(a1), nx = Math.cos(a1), ny = Math.sin(a1), L = 0.1 * k;
        const tip = [p1[0] + tx * L, p1[1] + ty * L];
        s.add(`<polygon points="${f(tip[0])},${f(tip[1])} ${f(p1[0] + nx * L * 0.6)},${f(p1[1] + ny * L * 0.6)} ${f(p1[0] - nx * L * 0.6)},${f(p1[1] - ny * L * 0.6)}" fill="#ffffff"/>`);
      }
    });
  } else if (houding === 'schijf') {
    arm(sl, [cx - 0.26 * k, gy - 1.2 * k], [cx - 0.26 * k, gy - 0.92 * k]);
    arm(sr, [cx + 0.42 * k, gy - 1.7 * k], [cx + 0.48 * k, gy - 1.95 * k]);
    s.line(cx + 0.48 * k, gy - 1.9 * k, cx + 0.48 * k, gy - 2.25 * k, '#555', w * 1.4);
    s.sign('C3', cx + 0.48 * k, gy - 2.5 * k, 0.6 * k, { pole: false });
  }
  s.circle(cx, gy - 1.68 * k, f(0.13 * k), '#f1c9a5');
  if (o.politie) { s.add(`<rect x="${f(cx - 0.16 * k)}" y="${f(gy - 1.86 * k)}" width="${f(0.32 * k)}" height="${f(0.1 * k)}" fill="#1f2a44"/>`); s.rect(cx - 0.18 * k, gy - 1.78 * k, 0.36 * k, 0.03 * k, '#1f2a44'); }
  else s.add(`<path d="M ${f(cx - 0.14 * k)} ${f(gy - 1.7 * k)} A ${f(0.14 * k)} ${f(0.13 * k)} 0 0 1 ${f(cx + 0.14 * k)} ${f(gy - 1.7 * k)} Z" fill="${o.pet || '#f08a1c'}"/>`);
}

// ---------- dashboard en voorruit ----------
function dashboard(s, o = {}) {
  const motorkap = o.kap || '#5d6b7a';
  // motorkap
  s.add(`<path d="M 0 ${H} L 0 515 Q 220 478 470 476 Q 690 478 800 505 L 800 ${H} Z" fill="${motorkap}"/>`);
  s.add(`<path d="M 120 505 Q 470 470 760 500" stroke="#ffffff" stroke-opacity=".18" stroke-width="3" fill="none"/>`);
  // dashboard
  s.add(`<path d="M 0 ${H} L 0 540 Q 400 512 800 536 L 800 ${H} Z" fill="#1d2025"/>`);
  s.add(`<path d="M 0 543 Q 400 515 800 539" stroke="#3a3f47" stroke-width="3" fill="none"/>`);
  // stuur
  s.add(`<path d="M 225 ${H + 10} A 160 120 0 0 1 545 ${H + 10}" fill="none" stroke="#121417" stroke-width="30"/>`);
  s.add(`<path d="M 252 ${H + 10} A 133 96 0 0 1 518 ${H + 10}" fill="none" stroke="#2a2e35" stroke-width="4"/>`);
  // tellers
  s.circle(345, 588, 26, '#0e1013', 'stroke="#444a53" stroke-width="2"'); s.circle(425, 588, 26, '#0e1013', 'stroke="#444a53" stroke-width="2"');
  s.line(345, 588, 330, 572, '#ff6a3d', 2.5); s.line(425, 588, 438, 571, '#ff6a3d', 2.5);
  if (o.pinker) { // knipperende richtingaanwijzer in de teller
    const d = o.pinker === 'R' ? 1 : -1, x = 385 + d * 6, y = 566;
    s.add(`<path d="M ${x - d * 9} ${y - 5} L ${x} ${y - 5} L ${x} ${y - 10} L ${x + d * 10} ${y} L ${x} ${y + 10} L ${x} ${y + 5} L ${x - d * 9} ${y + 5} Z" fill="#35e06b"/>`);
    s.circle(x, y, 15, '#35e06b', 'opacity=".2"');
  }
  // voorruitstijlen en dakrand
  s.add(`<polygon points="0,0 34,0 0,330" fill="#15171b"/>`);
  s.add(`<polygon points="${W},0 ${W - 34},0 ${W},330" fill="#15171b"/>`);
  s.rect(0, 0, W, 12, '#15171b');
  if (o.spiegel !== false) {
    s.rect(392, 10, 10, 18, '#15171b');
    s.add(`<rect x="330" y="24" width="140" height="36" rx="10" fill="#1d2025"/>`);
    s.add(`<rect x="336" y="29" width="128" height="26" rx="7" fill="${o.spiegelKleur || '#7d8896'}"/>`);
  }
}
// gps-toestel op het dashboard met een pijl (richting 'L' of 'R') en afstand
function gps(s, richting, afstand) {
  const x = 560, y = 442, w = 150, h = 92;
  s.rect(x + w / 2 - 6, y + h, 12, 30, '#15171b');
  s.add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#15171b"/>`);
  s.add(`<rect x="${x + 7}" y="${y + 7}" width="${w - 14}" height="${h - 14}" rx="5" fill="#26425f"/>`);
  // kaartje
  s.add(`<path d="M ${x + 100} ${y + 80} L ${x + 100} ${y + 40} L ${x + 72} ${y + 40}" stroke="#d6dde6" stroke-width="9" fill="none"/>`);
  s.add(`<path d="M ${x + 100} ${y + 80} L ${x + 100} ${y + 14}" stroke="#d6dde6" stroke-width="9" fill="none"/>`);
  const d = richting === 'L' ? -1 : 1;
  s.add(`<path d="M ${x + 100} ${y + 76} L ${x + 100} ${y + 40} L ${x + 100 + d * 26} ${y + 40}" stroke="#4fb3ff" stroke-width="5" fill="none" stroke-linejoin="round"/>`);
  s.add(`<path d="M ${x + 100 + d * 24} ${y + 32} L ${x + 100 + d * 36} ${y + 40} L ${x + 100 + d * 24} ${y + 48} Z" fill="#4fb3ff"/>`);
  // grote pijl + afstand
  s.add(`<path d="M ${x + 40} ${y + 70} L ${x + 40} ${y + 42} L ${x + 40 + d * 18} ${y + 42}" stroke="#ffffff" stroke-width="7" fill="none" stroke-linejoin="round"/>`);
  s.add(`<path d="M ${x + 40 + d * 16} ${y + 32} L ${x + 40 + d * 30} ${y + 42} L ${x + 40 + d * 16} ${y + 52} Z" fill="#ffffff"/>`);
  s.text(x + 40, y + 25, afstand, { size: 15, fill: '#ffffff', weight: 700 });
}

// ---------- standaardstraat ----------
// Weg met twee rijstroken (X -4.5..1.5), trottoirs, en een kruisende weg van zc1 tot zc2.
function straat(s, o = {}) {
  const zc1 = o.zc1 == null ? 18 : o.zc1, zc2 = o.zc2 == null ? 25 : o.zc2;
  const weg = o.weg || '#5b6069', stoep = o.stoep || '#b9b8b0';
  const xl = o.xl == null ? -4.5 : o.xl, xr = o.xr == null ? 1.5 : o.xr;
  const ver = o.ver || 300;
  const links = o.links !== false, rechts = o.rechts !== false, rechtdoor = o.rechtdoor !== false;
  // trottoirs langs de weg
  if (o.stoepen !== false) {
    vlak(s, xl - 2, xl, 2, rechtdoor ? ver : zc1, stoep); vlak(s, xr, xr + 2, 2, rechtdoor ? ver : zc1, stoep);
    if (links) vlak(s, -80, xl, zc1 - 2, zc1, stoep);
    if (rechts) vlak(s, xr, 80, zc1 - 2, zc1, stoep);
    vlak(s, -80, 80, zc2, zc2 + 2, stoep);
  }
  // rijbanen
  vlak(s, xl, xr, 2, rechtdoor ? ver : zc2, weg);
  vlak(s, links ? -80 : xl, rechts ? 80 : xr, zc1, zc2, weg);
  if (o.strepen !== false) {
    const mid = (xl + xr) / 2;
    streepZ(s, mid, 2, zc1 - 0.5, 0.12, '#f4f4f0', [3, 6]);
    if (rechtdoor) streepZ(s, mid, zc2 + 0.5, ver, 0.12, '#f4f4f0', [3, 6]);
    const zm = (zc1 + zc2) / 2;
    if (links) streepX(s, zm, -80, xl - 0.5, 0.12, '#f4f4f0', [3, 6]);
    if (rechts) streepX(s, zm, xr + 0.5, 80, 0.12, '#f4f4f0', [3, 6]);
  }
  return { zc1, zc2, xl, xr };
}

// =====================================================================
// Scènes
// =====================================================================
const NAAM = (n) => 'schema-ex-lichten-' + n;
function nieuw(n, titel, desc, achtergrond = '#7c9a5a') { return new Svg(NAAM(n), titel, desc, { w: W, h: H, bg: achtergrond }); }

// ---------- extra hulpen ----------
// veelhoek op de grond knippen tegen het vlak Z = zmin (Sutherland-Hodgman)
function knipZ(poly, zmin = 2) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const ai = a[1] >= zmin, bi = b[1] >= zmin;
    if (ai) out.push(a);
    if (ai !== bi) { const t = (zmin - a[1]) / (b[1] - a[1]); out.push([a[0] + t * (b[0] - a[0]), zmin]); }
  }
  return out;
}
const cirkel = (cx, cz, r, n = 96) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((2 * Math.PI * i) / n), cz + r * Math.sin((2 * Math.PI * i) / n)]);
function grondVorm(s, poly, col, extra = '') { const p = knipZ(poly); if (p.length > 2) veelhoek(s, p, col, extra); }
// ring (rotonde of rond plein) als pad met een gat
function ring(s, cx, cz, ro, ri, col) {
  const a = knipZ(cirkel(cx, cz, ro)), b = knipZ(cirkel(cx, cz, ri));
  const d = (arr) => 'M ' + arr.map(([X, Z]) => P(X, Z)).map(([x, y]) => `${f(x)} ${f(y)}`).join(' L ') + ' Z';
  s.add(`<path d="${d(a)} ${b.length > 2 ? d(b) : ''}" fill="${col}" fill-rule="evenodd"/>`);
}
// bord dat schuin staat (zichtbaar vanuit een hoek): horizontaal samengedrukt
function bordSchuin(s, code, X, Z, o = {}) {
  const k = sc(Z), m = (o.m || 0.9) * k, hoog = o.h || 2.3, [x, y] = P(X, Z);
  s.rect(x - 0.05 * k, y - hoog * k, Math.max(1.5, 0.1 * k), hoog * k, '#8d949e');
  s.add(`<g transform="translate(${f(x)} 0) scale(${o.sx || 0.5} 1) translate(${f(-x)} 0)">`);
  s.sign(code, x, y - hoog * k - m / 2, m, { pole: false });
  if (o.onder) s.sign(o.onder, x, y - hoog * k + m * 0.32, m * 1.05, { pole: false });
  s.add('</g>');
}
// achterkant van een driehoekig bord (punt naar beneden), gezien van achteren
function bordAchterkant(s, X, Z, o = {}) {
  const k = sc(Z), m = (o.m || 0.9) * k, hoog = o.h || 2.3, [x, y] = P(X, Z);
  s.rect(x - 0.05 * k, y - hoog * k, Math.max(1.5, 0.1 * k), hoog * k, '#8d949e');
  const top = y - hoog * k - m * 0.85;
  s.add(`<polygon points="${f(x - m / 2)},${f(top)} ${f(x + m / 2)},${f(top)} ${f(x)},${f(top + m * 0.87)}" fill="#a9aeb5" stroke="#7d838b" stroke-width="1"/>`);
}
// rijtje huizen langs de weg (gevels op X = cte), van z1 tot z2
function huizenrij(s, X, z1, z2, o = {}) {
  const kleuren = o.kleuren || ['#c98a6b', '#d8c9b0', '#b78a6a', '#cfc4b0', '#a76a52', '#e0d2b8'];
  let z = z1, i = o.start || 0;
  while (z < z2) {
    const len = Math.min(z2 - z, 6 + ((i * 3) % 4));
    const h = (o.h || 7) + ((i * 5) % 3) - 1;
    gevel(s, X, z, z + len, h, kleuren[i % kleuren.length], { dak: o.dak === false ? null : (o.dak || '#5a3a2e'), licht: o.licht });
    z += len; i++;
  }
}
function voorgevelrij(s, x1, x2, Z, o = {}) {
  const kleuren = o.kleuren || ['#c98a6b', '#d8c9b0', '#b78a6a', '#cfc4b0', '#a76a52', '#e0d2b8'];
  let x = x1, i = o.start || 0;
  while (x < x2) {
    const len = Math.min(x2 - x, 6 + ((i * 3) % 4));
    voorgevel(s, x, x + len, Z, (o.h || 8) + ((i * 7) % 3) - 1, kleuren[i % kleuren.length], { dak: o.dak === false ? null : (o.dak || '#5a3a2e'), licht: o.licht });
    x += len; i++;
  }
}
// een volledig kruispunt in een woonwijk: hoofdweg X -4.5..1.5, dwarsstraat zc1..zc2, huizen achter voortuinen
function wijk(s, o = {}) {
  const zc1 = o.zc1 || 14, zc2 = o.zc2 || 20, xl = o.xl == null ? -4.5 : o.xl, xr = o.xr == null ? 1.5 : o.xr;
  const gras = o.gras || '#86a865', stoep = '#c2c0b8', weg = o.weg || '#5b6069';
  grond(s, gras);
  // verre huizen (achter de dwarsstraat)
  if (o.links !== false) voorgevelrij(s, -60, xl - 9, zc2 + 9, { start: 1, licht: o.licht });
  if (o.rechts !== false) voorgevelrij(s, xr + 9, 60, zc2 + 9, { start: 3, licht: o.licht });
  if (o.rechtdoor === false) voorgevelrij(s, -40, 40, zc2 + 9, { start: 2, licht: o.licht });
  else { huizenrij(s, xl - 9, zc2 + 9, 90, { start: 2, licht: o.licht }); huizenrij(s, xr + 9, zc2 + 9, 90, { start: 4, licht: o.licht }); }
  // stoepen
  vlak(s, xl - 2, xl, 2, o.rechtdoor === false ? zc1 : 300, stoep); vlak(s, xr, xr + 2, 2, o.rechtdoor === false ? zc1 : 300, stoep);
  if (o.links !== false) vlak(s, -80, xl, zc1 - 2, zc1, stoep);
  if (o.rechts !== false) vlak(s, xr, 80, zc1 - 2, zc1, stoep);
  vlak(s, -80, 80, zc2, zc2 + 2, stoep);
  // wegen
  vlak(s, xl, xr, 2, o.rechtdoor === false ? zc2 : 300, weg);
  vlak(s, o.links === false ? xl : -80, o.rechts === false ? xr : 80, zc1, zc2, weg);
  if (o.strepen !== false) {
    streepZ(s, -1.5, 2, zc1 - 0.6, 0.12, '#f4f4f0', [3, 6]);
    if (o.rechtdoor !== false) streepZ(s, -1.5, zc2 + 0.6, 300, 0.12, '#f4f4f0', [3, 6]);
    const zm = (zc1 + zc2) / 2;
    if (o.links !== false) streepX(s, zm, -80, xl - 0.6, 0.12, '#f4f4f0', [3, 6]);
    if (o.rechts !== false) streepX(s, zm, xr + 0.6, 80, 0.12, '#f4f4f0', [3, 6]);
  }
  return { zc1, zc2, xl, xr, zm: (zc1 + zc2) / 2 };
}
// nabije huizen en voortuinen (na de verre dingen tekenen)
function wijkVoor(s, k, o = {}) {
  const { zc1, xl, xr } = k;
  huizenrij(s, xl - 9, 3, zc1 - 4, { start: 0, licht: o.licht });
  huizenrij(s, xr + 9, 3, zc1 - 4, { start: 5, licht: o.licht });
  if (o.hagen !== false) { haag(s, xl - 2.4, 3, zc1 - 4, 0.9); haag(s, xr + 2.4, 3, zc1 - 4, 0.9); }
}

// =====================================================================
// Extra hulpen voor lichten
// =====================================================================
const AAN = { r: '#ff3b30', o: '#ffae1a', g: '#3dff7a', w: '#f3f6ff' };
const UIT = { r: '#3a1414', o: '#3a2a10', g: '#10301c', w: '#2a2c30' };
// één lamp in schermcoördinaten; vorm: rond | L | R | O (rechtdoor) | fiets | fietsR | stil | loop
function lamp(s, cx, cy, r, kl, vorm, aan) {
  const c = aan ? AAN[kl] : UIT[kl];
  if (aan) s.circle(cx, cy, f(r * 2.1), AAN[kl], 'opacity=".28"');
  if (vorm === 'rond') { s.circle(cx, cy, f(r), c, `stroke="#000" stroke-width="${f(Math.max(0.6, r * 0.12))}"`); return; }
  s.circle(cx, cy, f(r), '#0b0d10');
  const sw = f(Math.max(1.2, r * 0.3)), a = r * 0.72;
  const pijl = (dx, dy) => { // pijl in richting (dx, dy)
    const nx = -dy, ny = dx;
    const t = [cx + dx * a, cy + dy * a], b = [cx - dx * a, cy - dy * a];
    s.add(`<path d="M ${f(b[0])} ${f(b[1])} L ${f(t[0] - dx * a * 0.2)} ${f(t[1] - dy * a * 0.2)}" stroke="${c}" stroke-width="${sw}" stroke-linecap="round"/>`);
    s.add(`<polygon points="${f(t[0])},${f(t[1])} ${f(t[0] - dx * a * 0.7 + nx * a * 0.55)},${f(t[1] - dy * a * 0.7 + ny * a * 0.55)} ${f(t[0] - dx * a * 0.7 - nx * a * 0.55)},${f(t[1] - dy * a * 0.7 - ny * a * 0.55)}" fill="${c}"/>`);
  };
  if (vorm === 'L') pijl(-1, 0);
  if (vorm === 'R') pijl(1, 0);
  if (vorm === 'O') pijl(0, -1);
  if (vorm === 'fiets' || vorm === 'fietsR') {
    const q = vorm === 'fietsR' ? 0.95 : 0.95, ox = 0, oy = vorm === 'fietsR' ? -r * 0.22 : 0;
    const wr = r * 0.28 * q, wy = cy + oy + r * 0.25 * q, w1 = cx + ox - r * 0.42 * q, w2 = cx + ox + r * 0.42 * q;
    s.circle(w1, wy, f(wr), 'none', `stroke="${c}" stroke-width="${f(Math.max(0.8, r * 0.1))}"`);
    s.circle(w2, wy, f(wr), 'none', `stroke="${c}" stroke-width="${f(Math.max(0.8, r * 0.1))}"`);
    s.add(`<path d="M ${f(w1)} ${f(wy)} L ${f(cx + ox - r * 0.05 * q)} ${f(wy)} L ${f(cx + ox + r * 0.25 * q)} ${f(wy - r * 0.38 * q)} L ${f(w2)} ${f(wy)} M ${f(cx + ox - r * 0.05 * q)} ${f(wy)} L ${f(cx + ox - r * 0.2 * q)} ${f(wy - r * 0.42 * q)} L ${f(cx + ox + r * 0.25 * q)} ${f(wy - r * 0.38 * q)}" stroke="${c}" stroke-width="${f(Math.max(0.8, r * 0.11))}" fill="none" stroke-linejoin="round"/>`);
    s.circle(cx + ox + r * 0.12 * q, wy - r * 0.68 * q, f(r * 0.1 * q), c);
    if (vorm === 'fietsR') { // kleine pijl naar rechts onderaan
      const py = cy + r * 0.58, px1 = cx - r * 0.45, px2 = cx + r * 0.5;
      s.add(`<path d="M ${f(px1)} ${f(py)} L ${f(px2 - r * 0.15)} ${f(py)}" stroke="${c}" stroke-width="${f(Math.max(0.9, r * 0.13))}"/>`);
      s.add(`<polygon points="${f(px2)},${f(py)} ${f(px2 - r * 0.24)},${f(py - r * 0.16)} ${f(px2 - r * 0.24)},${f(py + r * 0.16)}" fill="${c}"/>`);
    }
  }
  if (vorm === 'stil' || vorm === 'loop') {
    const hy = cy - r * 0.55, w = f(Math.max(0.9, r * 0.16));
    s.circle(cx, hy, f(r * 0.13), c);
    s.add(`<path d="M ${f(cx)} ${f(hy + r * 0.15)} L ${f(cx)} ${f(cy + r * 0.2)}" stroke="${c}" stroke-width="${f(r * 0.26)}" stroke-linecap="round"/>`);
    if (vorm === 'stil') s.add(`<path d="M ${f(cx - r * 0.1)} ${f(cy + r * 0.15)} L ${f(cx - r * 0.1)} ${f(cy + r * 0.7)} M ${f(cx + r * 0.1)} ${f(cy + r * 0.15)} L ${f(cx + r * 0.1)} ${f(cy + r * 0.7)} M ${f(cx - r * 0.13)} ${f(hy + r * 0.25)} L ${f(cx - r * 0.2)} ${f(cy + r * 0.1)} M ${f(cx + r * 0.13)} ${f(hy + r * 0.25)} L ${f(cx + r * 0.2)} ${f(cy + r * 0.1)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`);
    else s.add(`<path d="M ${f(cx)} ${f(cy + r * 0.15)} L ${f(cx - r * 0.3)} ${f(cy + r * 0.7)} M ${f(cx)} ${f(cy + r * 0.15)} L ${f(cx + r * 0.32)} ${f(cy + r * 0.68)} M ${f(cx)} ${f(hy + r * 0.25)} L ${f(cx - r * 0.3)} ${f(cy)} M ${f(cx)} ${f(hy + r * 0.25)} L ${f(cx + r * 0.3)} ${f(cy - r * 0.05)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`);
  }
}
// kast met lampen onder elkaar (schermcoördinaten); lampen: [[kleur, vorm, aan], ...]
function kast(s, x, top, k, lampen) {
  const bw = 0.36 * k, step = 0.31 * k, bh = step * lampen.length + 0.07 * k;
  s.add(`<rect x="${f(x - bw / 2)}" y="${f(top)}" width="${f(bw)}" height="${f(bh)}" rx="${f(0.05 * k)}" fill="#1e2228" stroke="#f2c230" stroke-width="${f(Math.max(1, 0.03 * k))}"/>`);
  lampen.forEach((l, i) => lamp(s, x, top + 0.035 * k + step * (i + 0.5), 0.12 * k, l[0], l[1], l[2]));
  return { bw, bh, step };
}
// verkeerslicht op een paal; naast: [{ dx: 1|-1, rij, lamp: [kleur, vorm, aan] }]
function paalLicht(s, X, Z, lampen, o = {}) {
  const kk = sc(Z), k = kk * (o.k || 1.35), [x, y] = P(X, Z);
  const n = lampen.length, bh = (0.31 * n + 0.07) * k, top = y - (o.h || 2.4) * kk - bh;
  s.rect(x - 0.06 * kk, top + bh * 0.5, Math.max(1.6, 0.12 * kk), y - top - bh * 0.5, '#59606b');
  const kst = kast(s, x, top, k, lampen);
  (o.naast || []).forEach((m) => {
    const px = x + m.dx * kst.bw * 1.05, py = top + 0.035 * k + kst.step * (m.rij + 0.5);
    s.add(`<rect x="${f(px - kst.bw / 2)}" y="${f(py - 0.17 * k)}" width="${f(kst.bw)}" height="${f(0.34 * k)}" rx="${f(0.05 * k)}" fill="#1e2228" stroke="#f2c230" stroke-width="${f(Math.max(1, 0.03 * k))}"/>`);
    lamp(s, px, py, 0.12 * k, m.lamp[0], m.lamp[1], m.lamp[2]);
  });
  return { x, top, k };
}
// galg (paal met arm boven de weg) met lichtkasten die boven de rijstroken hangen
function galg(s, Xpaal, Z, koppen, o = {}) {
  const kk = sc(Z), h = o.h || 5.6;
  const [px, py] = P(Xpaal, Z), [, ty] = P(Xpaal, Z, h);
  s.rect(px - 0.09 * kk, ty, Math.max(2, 0.18 * kk), py - ty, '#59606b');
  const xs = koppen.map((kp) => P(kp.X, Z, h)[0]);
  const xmin = Math.min(px, ...xs) - 0.3 * kk, xmax = Math.max(px, ...xs) + 0.3 * kk;
  s.rect(xmin, ty - 0.08 * kk, xmax - xmin, Math.max(2, 0.16 * kk), '#59606b');
  koppen.forEach((kp, i) => kast(s, xs[i], ty + 0.1 * kk, kk * (o.k || 1.4), kp.lampen));
}
// portaal met rijstrooksignalisatie; tekens: groen | kruis | schuinL | schuinR | uit
function portaal(s, Z, x1, x2, vakken, o = {}) {
  const kk = sc(Z), h = o.h || 6.2;
  [x1, x2].forEach((X) => { const [a, b] = P(X, Z), [, c] = P(X, Z, h + 0.6); s.rect(a - 0.15 * kk, c, 0.3 * kk, b - c, '#7d848e'); });
  const [l, t] = P(x1, Z, h + 0.6), [r] = P(x2, Z, h + 0.6);
  s.rect(l, t, r - l, 0.6 * kk, '#8b929c', `stroke="#5d636b" stroke-width="1"`);
  vakken.forEach((v) => {
    const [cx] = P(v.X, Z, h), m = 1.25 * kk, top = t + 0.6 * kk + 0.05 * kk;
    s.add(`<rect x="${f(cx - m / 2)}" y="${f(top)}" width="${f(m)}" height="${f(m)}" fill="#111316" stroke="#2c3036" stroke-width="1"/>`);
    const c = { groen: '#3dff7a', kruis: '#ff3b30', schuinL: '#ffae1a', schuinR: '#ffae1a' }[v.teken];
    const mx = cx, my = top + m / 2, a = m * 0.32, sw = f(Math.max(1.5, m * 0.09));
    if (!c) return;
    s.circle(mx, my, f(m * 0.55), c, 'opacity=".18"');
    if (v.teken === 'kruis') s.add(`<path d="M ${f(mx - a)} ${f(my - a)} L ${f(mx + a)} ${f(my + a)} M ${f(mx + a)} ${f(my - a)} L ${f(mx - a)} ${f(my + a)}" stroke="${c}" stroke-width="${sw}" stroke-linecap="round"/>`);
    if (v.teken === 'groen') { s.add(`<path d="M ${f(mx)} ${f(my - a)} L ${f(mx)} ${f(my + a * 0.4)}" stroke="${c}" stroke-width="${sw}"/>`); s.add(`<polygon points="${f(mx)},${f(my + a)} ${f(mx - a * 0.55)},${f(my + a * 0.2)} ${f(mx + a * 0.55)},${f(my + a * 0.2)}" fill="${c}"/>`); }
    if (v.teken === 'schuinL' || v.teken === 'schuinR') {
      const d = v.teken === 'schuinL' ? -1 : 1;
      const tx = mx + d * a * 0.8, ty2 = my + a * 0.8;
      s.add(`<path d="M ${f(mx - d * a * 0.8)} ${f(my - a * 0.8)} L ${f(tx - d * a * 0.25)} ${f(ty2 - a * 0.25)}" stroke="${c}" stroke-width="${sw}" stroke-linecap="round"/>`);
      s.add(`<polygon points="${f(tx)},${f(ty2)} ${f(tx - d * a * 0.85)},${f(ty2 - a * 0.05)} ${f(tx - d * a * 0.05)},${f(ty2 - a * 0.85)}" fill="${c}"/>`);
    }
  });
}
// zebrapad op een zijstraat (balken langs X)
function zebraZ(s, x1, x2, z1, z2) { for (let z = z1 + 0.1; z + 0.5 <= z2; z += 1.0) vlak(s, x1, x2, z, z + 0.5, '#f4f4f0'); }
// geschilderd fietssymbool op de grond
// fietssymbool zoals geschilderd: zijaanzicht van een fiets, in de lengte uitgerekt (factor rek)
function fietsGrond(s, X, Z, col = '#f4f4f0', rek = 1) {
  const sw = Math.max(1.5, 0.12 * sc(Z));
  const q = (u, v) => [X + u, Z + v * rek]; // u = dwars (links/rechts), v = in rijrichting
  const wiel = (v0) => { const pts2 = []; for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; pts2.push(q(0.42 * Math.cos(a), v0 + 0.42 * Math.sin(a))); } s.add(`<polygon points="${pts(pts2)}" fill="none" stroke="${col}" stroke-width="${f(sw)}"/>`); };
  wiel(-0.62); wiel(0.62);
  const l = (a, b) => { const [x1, y1] = P(...q(a[0], a[1])), [x2, y2] = P(...q(b[0], b[1])); s.line(x1, y1, x2, y2, col, f(sw)); };
  l([0, -0.62], [-0.05, 0]); l([-0.05, 0], [-0.45, 0.4]); l([-0.45, 0.4], [0, 0.62]); l([-0.05, 0], [-0.5, -0.2]); l([-0.5, -0.2], [-0.45, 0.4]); l([-0.5, -0.2], [-0.62, -0.25]);
}
// spoorweg dwars over de weg (Z = zr, twee sporen)
function sporen(s, zr, x1 = -40, x2 = 40) {
  vlak(s, x1, x2, zr - 1.6, zr + 5.2, '#6d6a64');
  [zr, zr + 3.6].forEach((z0) => {
    for (let z = z0 - 0.2; z < z0 + 1.7; z += 0.55) vlak(s, x1, x2, z, z + 0.22, '#5a4632');
    streepX(s, z0 + 0.1, x1, x2, 0.08, '#c9ccd1'); streepX(s, z0 + 1.35, x1, x2, 0.08, '#c9ccd1');
  });
}
// overwegsein: Andreaskruis, twee rode lichten naast elkaar en een wit licht eronder
function overwegSein(s, X, Z, t = {}, o = {}) {
  const kk = sc(Z), [x, y] = P(X, Z), k = kk * (o.k || 1.3);
  const plaatTop = y - 2.3 * kk - 0.75 * k;
  s.rect(x - 0.07 * kk, plaatTop - 1.3 * k, Math.max(1.6, 0.14 * kk), y - plaatTop + 1.3 * k, '#e9e9e9', 'stroke="#c62828" stroke-width="0.6"');
  // rood-witte banden op de paal
  for (let i = 0; i < 6; i++) s.rect(x - 0.07 * kk, y - (0.3 + i * 0.4) * kk, Math.max(1.6, 0.14 * kk), 0.2 * kk, '#c62828');
  s.sign(o.kruis || 'A47', x, plaatTop - 1.0 * k, 1.25 * k, { pole: false });
  const pw = 1.1 * k, ph = 0.75 * k;
  s.add(`<rect x="${f(x - pw / 2)}" y="${f(plaatTop)}" width="${f(pw)}" height="${f(ph)}" rx="${f(0.08 * k)}" fill="#15171b" stroke="#f4f4f4" stroke-width="${f(Math.max(1, 0.03 * k))}"/>`);
  [-1, 1].forEach((d) => lamp(s, x + d * 0.3 * k, plaatTop + 0.24 * k, 0.12 * k, 'r', 'rond', !!t.rood));
  lamp(s, x, plaatTop + 0.55 * k, 0.1 * k, 'w', 'rond', !!t.wit);
}
// slagboom omhoog (open) of dicht
function slagboom(s, X, Z, open = true, lengte = 5) {
  const kk = sc(Z), [x, y] = P(X, Z);
  s.rect(x - 0.25 * kk, y - 1.1 * kk, 0.5 * kk, 1.1 * kk, '#d8d8d8', 'stroke="#555" stroke-width="1"');
  if (open) {
    const top = y - (1.0 + lengte) * kk, w = Math.max(2, 0.14 * kk);
    s.rect(x - w / 2, top, w, lengte * kk, '#ffffff', 'stroke="#555" stroke-width=".6"');
    for (let i = 0; i < lengte; i += 1) s.rect(x - w / 2, top + i * kk, w, 0.5 * kk, '#d32f2f');
  } else {
    const pts2 = (a, b) => [P(X - a, Z, 1.0), P(X - b, Z, 1.0)];
    const [[ax, ay], [bx, by]] = pts2(0, lengte);
    s.line(ax, ay, bx, by, '#ffffff', Math.max(2, 0.14 * kk));
  }
}
// neerslag en zicht
function regenOverlay(s, n = 320, sterkte = 1) {
  s.rect(0, 0, W, H, '#8b949e', `opacity="${0.35 * sterkte}"`);
  let seed = 11; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < n; i++) { const x = rnd() * W, y = rnd() * 500, l = 8 + rnd() * 14; s.line(x, y, x - l * 0.3, y + l, '#e9eef3', 1, 'opacity=".55"'); }
}
function sneeuwOverlay(s, n = 420) {
  s.rect(0, 0, W, H, '#e6eaee', 'opacity=".38"');
  let seed = 5; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < n; i++) s.circle(rnd() * W, rnd() * 520, f(1 + rnd() * 2.6), '#ffffff', 'opacity=".85"');
}
function mistBand(s, sterkte = 0.85, kleur = '#dfe3e6') {
  const id = s.uid('mist');
  s.defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${kleur}" stop-opacity="${sterkte}"/><stop offset="0.45" stop-color="${kleur}" stop-opacity="${sterkte}"/><stop offset="0.75" stop-color="${kleur}" stop-opacity="${sterkte * 0.35}"/><stop offset="1" stop-color="${kleur}" stop-opacity="0"/></linearGradient>`);
  s.rect(0, 0, W, 470, `url(#${id})`);
}
// lichtbundel van de eigen koplampen op het wegdek
function bundel(s, lengte, o = {}) {
  const id = s.uid('bundel');
  const [, yn] = P(0, 2.2), [, yv] = P(0, lengte);
  s.defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${f(yn)}" x2="0" y2="${f(yv)}"><stop offset="0" stop-color="#fff4c4" stop-opacity="${o.op || 0.55}"/><stop offset="0.7" stop-color="#fff4c4" stop-opacity="${(o.op || 0.55) * 0.45}"/><stop offset="1" stop-color="#fff4c4" stop-opacity="0"/></linearGradient>`);
  veelhoek(s, [[-1.7, 2.2], [1.7, 2.2], [o.xr || 3.0, lengte], [o.xl || -4.2, lengte]], `url(#${id})`);
}
// symbool op het dashboard (tussen de tellers): grootlicht (blauw)
function dashGrootlicht(s) {
  const x = 392, y = 562;
  s.circle(x - 4, y, 17, '#2f8bff', 'opacity=".2"');
  s.add(`<path d="M ${x - 3} ${y - 10} Q ${x + 11} ${y - 10} ${x + 11} ${y} Q ${x + 11} ${y + 10} ${x - 3} ${y + 10} Z" fill="#2f8bff"/>`);
  [-8, -3, 2, 7].forEach((dy) => s.line(x - 19, y + dy, x - 7, y + dy, '#2f8bff', 2.6));
}
// auto in de binnenspiegel (nadert van achteren, links in de spiegel)
function spiegelAuto(s) {
  s.add(`<rect x="336" y="29" width="128" height="26" rx="7" fill="#9aa6b3"/>`);
  s.add(`<polygon points="336,55 464,55 430,40 372,40" fill="#6b7280"/>`);
  const cx = 378, cy = 47;
  s.add(`<rect x="${cx - 10}" y="${cy - 7}" width="20" height="9" rx="2" fill="#2a5db0"/>`);
  s.add(`<rect x="${cx - 7}" y="${cy - 11}" width="14" height="5" rx="1.5" fill="#2b3a4a"/>`);
  s.circle(cx - 7, cy - 2, 1.6, '#fff6c8'); s.circle(cx + 7, cy - 2, 1.6, '#fff6c8');
}
// bestelwagen achteraanzicht
function bestelAchter(s, X, Z, o = {}) {
  const k = sc(Z), [cx, gy] = P(X, Z);
  s.add(`<ellipse cx="${f(cx)}" cy="${f(gy)}" rx="${f(1.2 * k)}" ry="${f(0.1 * k)}" fill="#000" opacity=".3"/>`);
  s.rect(cx - 0.85 * k, gy - 0.32 * k, 0.3 * k, 0.32 * k, '#16181c'); s.rect(cx + 0.55 * k, gy - 0.32 * k, 0.3 * k, 0.32 * k, '#16181c');
  s.add(`<rect x="${f(cx - 1.0 * k)}" y="${f(gy - 2.5 * k)}" width="${f(2.0 * k)}" height="${f(2.2 * k)}" rx="${f(0.1 * k)}" fill="${o.kleur || '#eef0f2'}" stroke="#1c2230" stroke-width="${f(Math.max(0.8, 0.03 * k))}"/>`);
  s.line(cx, gy - 2.45 * k, cx, gy - 0.4 * k, '#9aa1aa', Math.max(0.8, 0.03 * k));
  s.rect(cx - 0.26 * k, gy - 0.62 * k, 0.52 * k, 0.11 * k, '#f4f4f4');
  [-1, 1].forEach((sd) => { const lx = cx + sd * 0.88 * k, ly = gy - 0.9 * k; s.rect(lx - 0.08 * k, ly - 0.25 * k, 0.16 * k, 0.5 * k, '#d02020'); if (o.lichten) glow(s, lx, ly, 0.35 * k, '#ff2d2d', 0.35); });
}
// fietser die naar je toe rijdt (vooraanzicht) met voorlicht
function fietserVoor(s, X, Z, o = {}) {
  const k = sc(Z), [cx, gy] = P(X, Z), w = Math.max(1, 0.05 * k);
  s.rect(cx - 0.03 * k, gy - 0.68 * k, 0.06 * k, 0.68 * k, '#1c1c1c');
  s.line(cx - 0.12 * k, gy - 0.8 * k, cx - 0.06 * k, gy - 0.35 * k, '#2a2f3a', w * 2.6); s.line(cx + 0.12 * k, gy - 0.8 * k, cx + 0.06 * k, gy - 0.4 * k, '#2a2f3a', w * 2.6);
  s.add(`<rect x="${f(cx - 0.22 * k)}" y="${f(gy - 1.5 * k)}" width="${f(0.44 * k)}" height="${f(0.65 * k)}" rx="${f(0.1 * k)}" fill="${o.jas || '#c9a227'}"/>`);
  s.line(cx - 0.22 * k, gy - 1.35 * k, cx - 0.3 * k, gy - 1.05 * k, o.jas || '#c9a227', w * 2); s.line(cx + 0.22 * k, gy - 1.35 * k, cx + 0.3 * k, gy - 1.05 * k, o.jas || '#c9a227', w * 2);
  s.line(cx - 0.32 * k, gy - 1.05 * k, cx + 0.32 * k, gy - 1.05 * k, '#1c1c1c', w * 1.2);
  s.circle(cx, gy - 1.65 * k, f(0.13 * k), '#f1c9a5');
  s.add(`<path d="M ${f(cx - 0.14 * k)} ${f(gy - 1.67 * k)} A ${f(0.14 * k)} ${f(0.13 * k)} 0 0 1 ${f(cx + 0.14 * k)} ${f(gy - 1.67 * k)} Z" fill="#3a2a1c"/>`);
  const ly = gy - 0.92 * k; glow(s, cx, ly, 0.3 * k, '#fff6c8', 0.4); s.circle(cx, ly, f(0.07 * k), '#ffffff');
}
// eenvoudige nachtelijke weg buiten de bebouwde kom (bomenrij)
function nachtLandweg(s, o = {}) {
  lucht(s, 'nacht');
  grond(s, o.gras || '#111a12');
  const weg = o.weg || '#2a2e34';
  vlak(s, -4.6, 1.6, 2, 400, weg);
  streepZ(s, -1.5, 2, 400, 0.12, o.lijn || '#8d8f88', [3, 9]);
  streepZ(s, -4.4, 2, 400, 0.1, o.lijn || '#8d8f88'); streepZ(s, 1.4, 2, 400, 0.1, o.lijn || '#8d8f88');
  if (o.bomen !== false) for (let z = 14; z < 260; z += 16) { boom(s, 5.5, z + 6, 8, true); boom(s, -8.5, z, 8, true); }
}
// autosnelweg overdag: rijstroken van xl tot xr (breedte 3,5 m), pechstrook rechts
function snelweg(s, xl, xr, o = {}) {
  lucht(s, o.lucht || 'bewolkt'); grond(s, o.gras || '#7c9a5a');
  vlak(s, xl - 1.0, xr + (o.pech === false ? 0.8 : 3.2), 2, 600, '#5b6069');
  streepZ(s, xl - 0.3, 2, 600, 0.15);
  for (let X = xl + 3.5; X < xr - 0.5; X += 3.5) streepZ(s, X, 2, 600, 0.15, '#f4f4f0', [9, 15]);
  if (o.pech !== false) streepZ(s, xr + 0.3, 2, 600, 0.3);
  vlak(s, xl - 1.6, xl - 1.0, 2, 600, '#a9afb5');
  for (let z = 4; z < 400; z += 8) { const [a, b] = P(xl - 1.3, z), [, c] = P(xl - 1.3, z, 0.75); s.line(a, b, a, c, '#7d848e', Math.max(0.6, 0.06 * sc(z))); }
  streepZ(s, xl - 1.3, 2, 600, 0.06, '#c6ccd2');
}

// =====================================================================
// Scènes
// =====================================================================
const B = { L: ['LICH-001'], G: ['GEDR-001'], O: ['OPEN-001'], P: ['PLAA-001'] };

// 01. Oranje terwijl je al vlak bij de stopstreep bent
(function () {
  const s = nieuw('oranje-te-dicht', 'Vlak voor een verkeerslicht',
    'Zicht door de voorruit in de bebouwde kom. Je rijdt op een stadsweg en bent al heel dicht bij de witte stopstreep van een kruispunt met verkeerslichten. Het verkeerslicht rechts, vlak voor je, toont oranje. Op het kruispunt is niemand; verderop staan huizen.');
  lucht(s, 'dag');
  const k = wijk(s, { zc1: 9, zc2: 15 });
  streepX(s, 5.0, -1.5, 1.5, 0.4);
  zebra(s, -4.5, 1.5, 6.2, 8.4);
  wijkVoor(s, { ...k, zc1: 9 }, { hagen: false });
  paalLicht(s, 2.5, 8.2, [['r', 'rond', false], ['o', 'rond', true], ['g', 'rond', false]], { k: 0.95 });
  autoAchter(s, -3.0, 60, 'grijs');
  dashboard(s);
  done(s, { blok: 'lichten-oranje-doorrijden', bron: B.L });
})();

// 02. Rood met groene pijl rechts; voetgangers steken de straat rechts over
(function () {
  const s = nieuw('pijl-voetgangers', 'Rood licht met een groene pijl naar rechts',
    'Zicht door de voorruit. Je nadert een kruispunt met verkeerslichten. Het ronde licht is rood en naast het groene licht brandt een extra groene pijl naar rechts. In de straat rechts ligt een zebrapad vlak na de hoek; twee voetgangers steken daar over.');
  lucht(s, 'dag');
  const k = wijk(s, { zc1: 12, zc2: 19 });
  streepX(s, 10.4, -1.5, 1.5, 0.4);
  zebraZ(s, 2.2, 6.4, 12.2, 18.8);
  voetganger(s, 3.8, 16.6, { jas: '#2e6db3', stap: true });
  voetganger(s, 5.0, 14.4, { jas: '#b5483a', stap: true, h: 1.6 });
  wijkVoor(s, k, { hagen: false });
  verkeerslicht(s, 2.0, 10.8, { r: true, pijlR: 'g' }, { k: 1.4 });
  dashboard(s, { pinker: 'R' });
  done(s, { blok: 'lichten-pijlen', bron: B.L });
})();

// 03. Pijllichten per rijstrook: jij staat in de strook linksaf
(function () {
  const s = nieuw('pijl-linksaf-rood', 'Twee rijstroken met eigen pijllichten',
    'Zicht door de voorruit. Je staat in de linkse van twee rijstroken voor een kruispunt; op de weg staan pijlen: in jouw strook naar links, in de strook rechts rechtdoor. Boven elke rijstrook hangt een verkeerslicht met pijlen. Boven jouw strook brandt de rode pijl naar links, boven de rechtse strook de groene pijl rechtdoor. De blauwe auto in de rechtse strook rijdt verder.');
  lucht(s, 'bewolkt');
  grond(s, '#7f9a63');
  const stoep = '#c2c0b8', weg = '#5b6069';
  voorgevelrij(s, -60, -12, 34, { start: 1 }); voorgevelrij(s, 12, 60, 34, { start: 3 });
  huizenrij(s, -12, 34, 120, { start: 2 }); huizenrij(s, 12, 34, 120, { start: 4 });
  vlak(s, -9, -7.5, 2, 300, stoep); vlak(s, 4.5, 6, 2, 300, stoep);
  vlak(s, -7.5, 4.5, 2, 300, weg);
  vlak(s, -80, 80, 18, 26, weg);
  streepZ(s, -1.5, 2, 16.5, 0.15, '#f4f4f0', [3, 3]);
  streepZ(s, -1.6, 2, 16.5, 0.12); // scheiding tegenrichting (doorlopend links van jouw strook)
  streepZ(s, -1.5 - 0.0, 26.5, 300, 0.12, '#f4f4f0', [3, 6]);
  streepX(s, 16.3, -1.5, 4.5, 0.4);
  // pijlen op de weg
  const pijlGrond = (X, Z, richting) => {
    vlak(s, X - 0.18, X + 0.18, Z - 4, Z + (richting === 'L' ? 0.45 : 0.6), '#f4f4f0');
    if (richting === 'L') { vlak(s, X - 0.7, X + 0.18, Z + 0.05, Z + 0.45, '#f4f4f0'); veelhoek(s, [[X - 1.3, Z + 0.25], [X - 0.65, Z - 0.6], [X - 0.65, Z + 1.1]], '#f4f4f0'); }
    else veelhoek(s, [[X - 0.6, Z + 0.6], [X + 0.6, Z + 0.6], [X, Z + 2.6]], '#f4f4f0');
  };
  pijlGrond(0.2, 10, 'L'); pijlGrond(3, 10, 'O');
  autoAchter(s, 3.0, 12.5, 'blauw');
  galg(s, 5.4, 17, [{ X: 0, lampen: [['r', 'L', true], ['o', 'L', false], ['g', 'L', false]] }, { X: 3, lampen: [['r', 'O', false], ['o', 'O', false], ['g', 'O', true]] }], { h: 5.4, k: 3.0 });
  autoVoor(s, -4.8, 40, 'grijs');
  dashboard(s, { pinker: 'L' });
  done(s, { blok: 'lichten-pijlen', bron: B.L });
})();

// 04. Rood licht met een knipperend oranje fietslicht met pijl naar rechts
(function () {
  const s = nieuw('fiets-oranje-pijl', 'Rood licht met een extra oranje lichtje',
    'Zicht door de voorruit. Je wil aan een kruispunt rechts afslaan. Het verkeerslicht rechts is rood. Naast het licht knippert een extra oranje lichtje met een fiets en een pijl naar rechts. Rechts naast de rijbaan loopt een fietspad; de straat rechts is vrij.');
  lucht(s, 'bewolkt');
  const k = wijk(s, { zc1: 12, zc2: 19 });
  vlak(s, 1.75, 3.2, 2, 12, '#b5544a');
  streepX(s, 10.4, -1.5, 1.6, 0.4);
  wijkVoor(s, k, { hagen: false });
  paalLicht(s, 3.3, 10.8, [['r', 'rond', true], ['o', 'rond', false], ['g', 'rond', false]], { k: 2.0, naast: [{ dx: 1, rij: 2, lamp: ['o', 'fietsR', true] }] });
  autoVoor(s, -3.0, 40, 'rood');
  dashboard(s, { pinker: 'R' });
  done(s, { blok: 'lichten-b22-b23', bron: B.L });
})();

// 06. Autosnelweg: knipperende oranje schuine pijl boven jouw rijstrook
(function () {
  const s = nieuw('oranje-schuine-pijl', 'Lichten boven de rijstroken van de autosnelweg',
    'Zicht door de voorruit op een autosnelweg met twee rijstroken. Je rijdt op de rechtse rijstrook. Aan een portaal boven de weg brandt boven jouw rijstrook een knipperende oranje pijl die schuin naar links onder wijst. Boven de linkse rijstrook brandt een groene pijl naar onder.');
  snelweg(s, -5.25, 1.75);
  autoAchter(s, -3.5, 70, 'grijs');
  autoAchter(s, 0, 120, 'rood');
  portaal(s, 21, -7.0, 5.2, [{ X: -3.5, teken: 'groen' }, { X: 0, teken: 'schuinL' }]);
  dashboard(s);
  done(s, { blok: 'lichten-boven-rijstroken', bron: B.L });
})();

// 07. Autosnelweg: rood kruis boven de linkse strook, een bestelwagen voor je
(function () {
  const s = nieuw('rood-kruis-inhalen', 'Een rood kruis boven de linkse rijstrook',
    'Zicht door de voorruit op een autosnelweg met twee rijstroken. Je rijdt op de rechtse rijstrook achter een trage bestelwagen. Aan het portaal boven de weg brandt boven de linkse rijstrook een rood kruis en boven jouw rijstrook een groene pijl naar onder. De linkse rijstrook lijkt leeg.');
  snelweg(s, -5.25, 1.75, { lucht: 'dag' });
  bestelAchter(s, 0, 34, { kleur: '#e9ecef' });
  portaal(s, 21, -7.0, 5.2, [{ X: -3.5, teken: 'kruis' }, { X: 0, teken: 'groen' }]);
  dashboard(s);
  done(s, { blok: 'lichten-boven-rijstroken', bron: B.L });
})();

// 10. Groen licht, maar na het kruispunt staat de file stil
(function () {
  const s = nieuw('groen-file', 'Groen licht en een file na het kruispunt',
    'Zicht door de voorruit in de stad. Je nadert een kruispunt met verkeerslichten; jouw licht is groen. Net na het kruispunt staat een rij auto\'s stil, tot vlak tegen het kruispunt. In de dwarsstraat links wacht een auto.');
  lucht(s, 'bewolkt');
  const k = wijk(s, { zc1: 13, zc2: 20 });
  streepX(s, 11.4, -1.5, 1.5, 0.4);
  wijkVoor(s, k, { hagen: false });
  autoAchter(s, 0.5, 61, 'grijs', { rem: true }); autoAchter(s, -0.4, 52, 'blauw', { rem: true }); busAchter(s, 0.3, 43, { band: '#2a5db0' });
  autoAchter(s, -0.5, 35, 'groen', { rem: true }); autoAchter(s, 0.5, 27.5, 'wit', { rem: true }); autoAchter(s, -0.2, 21.6, 'rood', { rem: true });
  autoZij(s, -7.5, 17.6, 'R', 'blauw');
  paalLicht(s, 2.3, 11.8, [['r', 'rond', false], ['o', 'rond', false], ['g', 'rond', true]], { k: 1.4 });
  dashboard(s);
  done(s, { blok: 'lichten-kruispunt-vrijmaken', bron: B.L });
})();

// 11. Rood licht zonder stopstreep, het licht staat een eind voor het kruispunt
(function () {
  const s = nieuw('rood-geen-stopstreep', 'Een rood licht zonder stopstreep',
    'Zicht door de voorruit in de stad. Rechts van de weg staat een verkeerslicht dat rood is. Er is geen stopstreep op de weg. Het kruispunt begint pas een eind na het verkeerslicht. Er is geen ander verkeer in jouw richting.');
  lucht(s, 'bewolkt');
  const k = wijk(s, { zc1: 17, zc2: 24 });
  wijkVoor(s, k, { hagen: false });
  autoZij(s, 4.5, 20.6, 'L', 'zilver');
  paalLicht(s, 2.4, 9.5, [['r', 'rond', true], ['o', 'rond', false], ['g', 'rond', false]], { k: 1.3 });
  dashboard(s);
  done(s, { blok: 'lichten-driekleurig', bron: B.L });
})();

// 12. Ontruimingspijl aan de uitrit van het kruispunt
(function () {
  const s = nieuw('ontruimingspijl', 'Een groene pijl aan de overkant van het kruispunt',
    'Zicht door de voorruit. Je rijdt een kruispunt op en wil links afslaan; je richtingaanwijzer links knippert. Links, aan de uitrit van het kruispunt, bij het begin van de straat waar je naartoe wil, staat een apart licht met een groene pijl naar links. Aan de overkant wachten tegenliggers.');
  lucht(s, 'bewolkt'); grond(s, '#7f9a63');
  const weg = '#5b6069', stoep = '#c2c0b8';
  voorgevelrij(s, -60, -6.5, 15.5, { start: 3 }); voorgevelrij(s, 6.5, 60, 15.5, { start: 1 });
  huizenrij(s, -12, 16, 120, { start: 4 }); huizenrij(s, 12, 16, 120, { start: 2 });
  vlak(s, -60, -6.5, 2, 3.5, stoep); vlak(s, 3.5, 60, 2, 3.5, stoep);
  vlak(s, -60, 60, 3.5, 12.5, weg);
  vlak(s, -60, -6.5, 12.5, 14.5, stoep); vlak(s, 3.5, 60, 12.5, 14.5, stoep);
  vlak(s, -8, -6.5, 14.5, 300, stoep); vlak(s, 3.5, 5, 14.5, 300, stoep);
  vlak(s, -6.5, 3.5, 2, 300, weg);
  streepZ(s, -1.5, 15, 300, 0.12, '#f4f4f0', [3, 6]);
  streepX(s, 13.4, -6.3, -1.5, 0.4);
  zebra(s, -60, -7.5, 3.8, 12.2);
  autoVoor(s, -4.0, 15.6, 'grijs'); autoVoor(s, -4.0, 22.5, 'blauw');
  paalLicht(s, -7.0, 12.2, [['g', 'L', true]], { k: 2.3, h: 2.4 });
  dashboard(s, { pinker: 'L' });
  done(s, { blok: 'lichten-pijlen', bron: B.L });
})();

// ---------- extra hulpen voor nachtscènes ----------
function nachtFilter(s, op = 0.6) { s.rect(0, 0, W, H, '#0b1226', `opacity="${op}"`); }
// trein die naar je toe rijdt (vooraanzicht) op een spoor naast de weg
function treinVoor(s, X, Z, o = {}) {
  const k = sc(Z), [cx, gy] = P(X, Z);
  s.add(`<rect x="${f(cx - 1.45 * k)}" y="${f(gy - 3.9 * k)}" width="${f(2.9 * k)}" height="${f(3.5 * k)}" rx="${f(0.35 * k)}" fill="${o.kleur || '#1f3b73'}" stroke="#0c1424" stroke-width="1"/>`);
  s.rect(cx - 1.2 * k, gy - 3.6 * k, 2.4 * k, 1.0 * k, '#9fb6d4', 'opacity=".55"');
  s.rect(cx - 1.45 * k, gy - 1.5 * k, 2.9 * k, 0.35 * k, '#f2c230');
  [-0.9, 0.9].forEach((d) => { glow(s, cx + d * k, gy - 0.9 * k, 0.9 * k, '#fff6c8', 0.35); s.circle(cx + d * k, gy - 0.9 * k, f(0.16 * k), '#ffffff'); });
  glow(s, cx, gy - 3.75 * k, 0.6 * k, '#fff6c8', 0.35); s.circle(cx, gy - 3.75 * k, f(0.12 * k), '#ffffff');
}
// achterlichten aan (nacht) voor een auto in achteraanzicht
function achterlichtenNacht(s, X, Z, sterk = false) {
  const k = sc(Z), [cx, gy] = P(X, Z);
  [-1, 1].forEach((sd) => { glow(s, cx + sd * 0.7 * k, gy - 0.7 * k, (sterk ? 0.5 : 0.35) * k, '#ff2d2d', sterk ? 0.5 : 0.4); s.rect(cx + sd * 0.7 * k - 0.16 * k, gy - 0.76 * k, 0.32 * k, 0.12 * k, '#ff4a3d'); });
}
// koplampen van een tegenligger in het donker
function koplampenTegen(s, X, Z, sterkte = 1) {
  const k = sc(Z), [cx, gy] = P(X, Z);
  [-0.65, 0.65].forEach((d) => { glow(s, cx + d * k, gy - 0.65 * k, 1.1 * k * sterkte, '#fff6c8', 0.3); s.circle(cx + d * k, gy - 0.65 * k, f(Math.max(1.2, 0.14 * k)), '#ffffff'); });
}

// =====================================================================
// Lichten van het voertuig
// =====================================================================

// 14. Onverlichte landweg 's nachts, geen ander verkeer
(function () {
  const s = nieuw('nacht-landweg-leeg', 'Een donkere weg buiten de bebouwde kom',
    'Zicht door de voorruit, \'s nachts, buiten de bebouwde kom. De weg heeft geen straatverlichting; links en rechts staan bomen. Je dimlichten verlichten alleen het stuk weg vlak voor je. Er is nergens ander verkeer te zien.');
  nachtLandweg(s);
  bundel(s, 30, { op: 0.5 });
  dashboard(s, { kap: '#2d3540' });
  done(s, { blok: 'gedrag-grootlicht-dimlicht', bron: B.G });
})();

// 15. Je volgt 's nachts een auto op korte afstand met grootlicht aan
(function () {
  const s = nieuw('nacht-volgen', 'Een auto vlak voor je in het donker',
    'Zicht door de voorruit, \'s nachts op een onverlichte weg buiten de bebouwde kom. Je grootlicht brandt: het blauwe lampje op het dashboard is aan. Je rijdt achter een andere auto, op ongeveer 20 meter. Er is geen tegenligger.');
  nachtLandweg(s);
  bundel(s, 140, { op: 0.6, xl: -6, xr: 4 });
  autoAchter(s, 0, 19, '#3a4250');
  achterlichtenNacht(s, 0, 19);
  dashboard(s, { kap: '#2d3540' });
  dashGrootlicht(s);
  done(s, { blok: 'gedrag-grootlicht-dimlicht', bron: B.G });
})();

// 17. Overdag, hevige regen, zicht beperkt
(function () {
  const s = nieuw('regen-dagrijlicht', 'Hevige regen overdag',
    'Zicht door de voorruit, overdag, op een gewestweg buiten de bebouwde kom. Het regent heel hard; de lucht is donkergrijs en verderop vervaagt alles. Je ziet niet verder dan ongeveer 150 meter. Een tegenligger rijdt met zijn lichten aan.');
  lucht(s, 'bewolkt'); s.rect(0, 0, W, HY + 2, '#6f7780', 'opacity=".55"');
  grond(s, '#5f7a52');
  vlak(s, -4.6, 1.6, 2, 400, '#4b5058');
  streepZ(s, -1.5, 2, 400, 0.12, '#d7d9dc', [3, 9]); streepZ(s, -4.4, 2, 400, 0.1, '#d7d9dc'); streepZ(s, 1.4, 2, 400, 0.1, '#d7d9dc');
  for (let z = 12; z < 200; z += 18) { boom(s, 5.5, z + 5, 8); boom(s, -8.5, z, 8); }
  autoVoor(s, -3.0, 45, 'grijs'); koplampenTegen(s, -3.0, 45, 0.8);
  mistBand(s, 0.75, '#9aa2aa');
  regenOverlay(s, 380, 0.8);
  dashboard(s, { kap: '#4a5563' });
  done(s, { blok: 'gedrag-lichten-wanneer', bron: B.G });
})();

// 18. Fietser komt je 's nachts tegemoet terwijl je grootlicht brandt
(function () {
  const s = nieuw('nacht-fietser-tegen', 'Een fietser in het donker',
    'Zicht door de voorruit, \'s nachts op een onverlichte weg buiten de bebouwde kom. Je grootlicht brandt: het blauwe lampje op het dashboard is aan. Op de andere rijhelft komt een fietser met een brandend voorlicht naar je toe.');
  nachtLandweg(s);
  bundel(s, 150, { op: 0.6, xl: -6, xr: 4 });
  fietserVoor(s, -3.0, 11, { jas: '#e07a2e' });
  dashboard(s, { kap: '#2d3540' });
  dashGrootlicht(s);
  done(s, { blok: 'gedrag-grootlicht-dimlicht', bron: B.G });
})();

// 19. Trein op een spoorlijn naast de weg
(function () {
  const s = nieuw('nacht-trein', 'Een trein naast de weg in het donker',
    'Zicht door de voorruit, \'s nachts op een onverlichte weg buiten de bebouwde kom. Je grootlicht brandt: het blauwe lampje op het dashboard is aan. Links, vlak naast de weg, loopt een spoorlijn. Daarop komt een trein met brandende lampen naar je toe. Op de weg zelf is geen ander verkeer.');
  nachtLandweg(s, { bomen: false });
  vlak(s, -12.5, -7.5, 2, 400, '#2a2724');
  [-11.2, -8.8].forEach((X) => { streepZ(s, X - 0.72, 2, 400, 0.08, '#6f7478'); streepZ(s, X + 0.72, 2, 400, 0.08, '#6f7478'); });
  for (let z = 14; z < 260; z += 16) boom(s, 6, z + 6, 8, true);
  treinVoor(s, -8.8, 34);
  bundel(s, 150, { op: 0.6, xl: -6, xr: 4 });
  dashboard(s, { kap: '#2d3540' });
  dashGrootlicht(s);
  done(s, { blok: 'gedrag-grootlicht-dimlicht', bron: B.G });
})();

// 21. Sneeuwval, zicht ongeveer 60 meter
(function () {
  const s = nieuw('sneeuw-zicht', 'Hevige sneeuwval',
    'Zicht door de voorruit, overdag op een weg buiten de bebouwde kom. Het sneeuwt hevig. De berm is wit en verderop verdwijnt alles in een witte waas: je ziet nog ongeveer 60 meter ver. Vlak voor de waas rijdt een auto met brandende achterlichten.');
  lucht(s, 'bewolkt'); grond(s, '#e8ecef');
  vlak(s, -4.6, 1.6, 2, 400, '#8d939a');
  streepZ(s, -1.5, 2, 400, 0.12, '#f4f4f0', [3, 9]);
  for (let z = 12; z < 200; z += 18) { boom(s, 5.5, z + 5, 8); boom(s, -8.5, z, 8); }
  mistBand(s, 0.92, '#e4e8ec');
  autoAchter(s, 0, 30, 'grijs'); s.rect(0, 0, W, 470, '#e4e8ec', 'opacity=".45"'); achterlichtenNacht(s, 0, 30, true);
  sneeuwOverlay(s);
  dashboard(s, { kap: '#4a5563' });
  done(s, { blok: 'gedrag-mistlichten', bron: B.G });
})();

// woonstraat zonder middenstreep waar aan beide kanten geparkeerd wordt; jij staat rechts tegen de stoeprand.
// rechts: een auto vlak voor je en verderop een bestelwagen (die steekt boven de auto uit), links: auto's die naar je toe staan.
const PK = { xl: -5.8, xr: 1.3, X: 0.35 };
function parkeerStraat(s, o = {}) {
  const k = wijk(s, { zc1: 70, zc2: 76, xl: PK.xl, xr: PK.xr, strepen: false, licht: o.licht });
  wijkVoor(s, { ...k, zc1: 70 }, { licht: o.licht, hagen: false });
  return k;
}
function geparkeerd(s, o = {}) {
  const links = o.links || [[-4.85, 31, 'wit'], [-4.85, 20, 'zwart'], [-4.85, 13, 'zilver']];
  const rechts = [[PK.X, o.zBestel || 17, 'bestel', o.bestel || '#eef0f2'], [PK.X, o.zAuto || 8.5, 'auto', o.auto || 'grijs']];
  const palen = (o.lantaarns || []).map(([X, Z]) => [X, Z, 'paal']);
  [...links.map(([X, Z, c]) => [X, Z, 'voor', c]), ...rechts, ...palen].sort((a, b) => b[1] - a[1]).forEach(([X, Z, soort, c]) => {
    if (soort === 'paal') lantaarn(s, X, Z, true);
    else if (soort === 'voor') autoVoor(s, X, Z, c);
    else if (soort === 'bestel') bestelAchter(s, X, Z, { kleur: c });
    else autoAchter(s, X, Z, c);
  });
}

// alleen de brandende kop van een lantaarn (na een nachtfilter opnieuw tekenen, zodat de lamp fel blijft)
function lantaarnKop(s, X, Z) {
  const [x, y] = P(X, Z), k = sc(Z), dir = X < 0 ? 1 : -1;
  s.rect(x + dir * 1.0 * k - 0.25 * k, y - 6.15 * k, 0.5 * k, 0.15 * k, '#ffe7a0');
  s.add(`<ellipse cx="${f(x + dir * 1.0 * k)}" cy="${f(y - 5.9 * k)}" rx="${f(0.6 * k)}" ry="${f(0.3 * k)}" fill="#ffe7a0" opacity=".35"/>`);
}

// 22. Geparkeerd 's nachts in een donkere straat in de bebouwde kom
(function () {
  const s = nieuw('parkeren-donker', 'Geparkeerd in een donkere straat',
    'Zicht door de voorruit, \'s nachts in een woonstraat in de bebouwde kom. Je auto staat geparkeerd rechts, evenwijdig met en tegen de stoeprand, achter een andere geparkeerde auto; verderop staat rechts nog een geparkeerde bestelwagen. Ook links staan auto\'s geparkeerd. Er is geen straatverlichting die brandt; alleen enkele ramen zijn verlicht.');
  lucht(s, 'nacht');
  parkeerStraat(s, { licht: true });
  geparkeerd(s, { auto: 'blauw' });
  nachtFilter(s, 0.68);
  dashboard(s, { kap: '#2d3540' });
  done(s, { blok: 'gedrag-parkeerlicht', bron: B.G });
})();

// 23. Geparkeerd 's nachts in een goed verlichte straat
(function () {
  const s = nieuw('parkeren-verlicht', 'Geparkeerd in een verlichte straat',
    'Zicht door de voorruit, \'s nachts in een stadsstraat in de bebouwde kom. Je auto staat geparkeerd rechts, evenwijdig met en tegen de stoeprand, achter een andere geparkeerde auto; verderop staat rechts nog een geparkeerde bestelwagen en ook links staan auto\'s geparkeerd. Langs de hele straat branden lantaarnpalen dicht bij elkaar; de straat en de geparkeerde auto\'s zijn van ver goed te zien.');
  lucht(s, 'nacht');
  parkeerStraat(s, { licht: true });
  const lantaarns = [];
  for (let z = 8; z < 140; z += 14) lantaarns.push([2.0, z], [-6.5, z + 7]);
  vlak(s, PK.xl, PK.xr, 2, 120, '#ffe7a0', 'opacity=".12"');
  geparkeerd(s, { auto: 'rood', lantaarns });
  nachtFilter(s, 0.45);
  // koppen die achter de bestelwagen vallen niet opnieuw tekenen
  const [bx, by] = P(PK.X, 17), bk = sc(17);
  lantaarns.filter(([X, Z]) => { const [x, y] = P(X, Z), k = sc(Z), dir = X < 0 ? 1 : -1, hx = x + dir * k, hy = y - 6.1 * k; return !(Z > 17 && Math.abs(hx - bx) < 1.3 * bk && hy > by - 2.6 * bk); })
    .forEach(([X, Z]) => lantaarnKop(s, X, Z));
  dashboard(s, { kap: '#3b4450' });
  done(s, { blok: 'gedrag-parkeerlicht', bron: B.G });
})();

// 24. Plots aan de staart van een file op de autosnelweg
(function () {
  const s = nieuw('file-staart', 'Plots een file op de autosnelweg',
    'Zicht door de voorruit op een autosnelweg met twee rijstroken, overdag. Een eind voor je staat het verkeer plots stil: op beide rijstroken branden de remlichten. In de binnenspiegel zie je een auto die snel van achteren nadert.');
  snelweg(s, -5.25, 1.75);
  [[0, 24, 'grijs'], [-3.5, 27, 'blauw'], [0, 31, 'wit'], [-3.5, 35, 'rood'], [0, 39, 'zwart'], [-3.5, 44, 'grijs'], [0, 50, 'blauw'], [-3.5, 56, 'wit']].reverse().forEach(([X, Z, c]) => autoAchter(s, X, Z, c, { rem: true }));
  dashboard(s);
  spiegelAuto(s);
  done(s, { blok: 'richtingaanwijzers-gebruik', bron: B.P });
})();

// 25. 's Nachts inhalen buiten de bebouwde kom
(function () {
  const s = nieuw('nacht-inhalen', 'Inhalen in het donker',
    'Zicht door de voorruit, \'s nachts op een onverlichte weg buiten de bebouwde kom. Voor je rijdt een trage bestelwagen. De weg is recht en er komt geen tegenligger. Je richtingaanwijzer links knippert: je wil inhalen en de bestuurder van de bestelwagen verwittigen.');
  nachtLandweg(s);
  bundel(s, 30, { op: 0.5 });
  bestelAchter(s, 0, 20, { kleur: '#cfd3d8', lichten: true });
  dashboard(s, { kap: '#2d3540', pinker: 'L' });
  done(s, { blok: 'gedrag-grootlicht-dimlicht', bron: B.G });
})();

// 26. Vertrekken van een parkeerplaats met richtingaanwijzer
(function () {
  const s = nieuw('vertrekken-parkeerplaats', 'Vertrekken van een parkeerplaats',
    'Zicht door de voorruit in een woonstraat. Je auto staat geparkeerd rechts tegen de stoeprand, met een andere geparkeerde auto vlak voor je; verderop staat rechts nog een geparkeerde bestelwagen en ook links staan auto\'s geparkeerd. Je richtingaanwijzer links knippert. In de binnenspiegel zie je een auto die op de rijbaan van achteren nadert.');
  lucht(s, 'dag');
  parkeerStraat(s);
  geparkeerd(s, { auto: 'rood' });
  dashboard(s, { pinker: 'L' });
  spiegelAuto(s);
  done(s, { blok: 'richtingaanwijzers-gebruik', bron: B.P });
})();

// 27. Rood licht 's nachts op een leeg kruispunt
(function () {
  const s = nieuw('rood-nacht-leeg', 'Een rood licht in de nacht',
    'Zicht door de voorruit, \'s nachts in de bebouwde kom. Je staat voor de stopstreep van een kruispunt; het verkeerslicht rechts is rood. De straatlantaarns branden. Op het kruispunt en in de dwarsstraten is geen enkel ander verkeer te zien.');
  lucht(s, 'nacht');
  const k = wijk(s, { zc1: 12, zc2: 19, licht: true });
  streepX(s, 9.8, -1.5, 1.5, 0.4);
  wijkVoor(s, k, { licht: true, hagen: false });
  nachtFilter(s, 0.5);
  for (let z = 8; z < 120; z += 16) lantaarn(s, 2.4, z + 9, true);
  lantaarn(s, -6.5, 20, true);
  paalLicht(s, 2.3, 10.4, [['r', 'rond', true], ['o', 'rond', false], ['g', 'rond', false]], { k: 1.4 });
  dashboard(s, { kap: '#2d3540' });
  done(s, { blok: 'lichten-driekleurig', bron: B.L });
})();

// 28. Een onafgebroken verlichte weg 's nachts
(function () {
  const s = nieuw('nacht-verlichte-weg', 'Een verlichte weg in de nacht',
    '\'s Nachts op een brede gewestweg buiten de bebouwde kom. Langs beide kanten staan dicht bij elkaar lantaarnpalen die de hele weg goed verlichten; je ziet ver vooruit. Er is geen ander verkeer.');
  lucht(s, 'nacht'); grond(s, '#111a12');
  vlak(s, -8, 1.6, 2, 400, '#3a3f47');
  streepZ(s, -3.2, 2, 400, 0.15, '#c9cbc6'); streepZ(s, -1.5, 2, 400, 0.12, '#c9cbc6', [3, 9]); streepZ(s, -4.9, 2, 400, 0.12, '#c9cbc6', [3, 9]);
  streepZ(s, -7.8, 2, 400, 0.1, '#c9cbc6'); streepZ(s, 1.4, 2, 400, 0.1, '#c9cbc6');
  vlak(s, -8, 1.6, 2, 260, '#ffe7a0', 'opacity=".13"');
  for (let z = 6; z < 260; z += 18) { lantaarn(s, 2.6, z, true); lantaarn(s, -9.0, z + 9, true); }
  bundel(s, 30, { op: 0.35 });
  dashboard(s, { kap: '#2d3540' });
  done(s, { blok: 'gedrag-grootlicht-dimlicht', bron: B.G });
})();

// 29. Heldere nacht: voormistlichten?
(function () {
  const s = nieuw('nacht-helder', 'Een heldere nacht op een donkere weg',
    'Zicht door de voorruit, \'s nachts op een onverlichte weg buiten de bebouwde kom. Het is droog en helder, er hangt geen mist. Je dimlichten branden. Verderop komt een tegenligger.');
  nachtLandweg(s);
  bundel(s, 30, { op: 0.5 });
  autoVoor(s, -3.0, 90, '#2a2f38'); koplampenTegen(s, -3.0, 90, 0.9);
  dashboard(s, { kap: '#2d3540' });
  done(s, { blok: 'gedrag-mistlichten', bron: B.G });
})();

// 30. Traag rijden om een huisnummer te zoeken
(function () {
  const s = nieuw('huisnummer-zoeken', 'Traag rijden in een woonstraat',
    'Zicht door de voorruit in een rustige woonstraat in de bebouwde kom, overdag. Je rijdt traag en kijkt naar de huizen rechts omdat je een huisnummer zoekt. Achter je rijdt een andere auto.');
  lucht(s, 'dag');
  const k = wijk(s, { zc1: 60, zc2: 66 });
  wijkVoor(s, { ...k, zc1: 60 }, { hagen: false });
  dashboard(s);
  spiegelAuto(s);
  done(s, { blok: 'richtingaanwijzers-gebruik', bron: B.P });
})();

module.exports = { REG };
if (require.main === module) {
  fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-examen-lichten.json'), JSON.stringify(REG, null, 1) + '\n');
  console.log('schemas:', REG.length);
}
