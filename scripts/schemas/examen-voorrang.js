'use strict';
// Examenbeelden (thema voorrang, verkeerslichten, bevoegde personen) in de stijl van het theorie-examen:
// een realistische scène gezien door de voorruit van de bestuurder, met motorkap en dashboard onderaan.
// Genereert site/img/schemas/schema-ex-voorrang-*.svg en data/schemas-extra-examen-voorrang.json (type 'oefening').
// Gebruik: node scripts/schemas/examen-voorrang.js
// Regels: rechts rijdend verkeer (België), rotondes tegen de wijzers van de klok in, geen tekst die het antwoord
// verraadt, geen bordcodes of artikelnummers in zichtbare tekst, elke SVG heeft <title> + <desc>.
// Perspectief: wereldcoördinaten in meter. X = naar rechts (0 = ooghoogte van de bestuurder, midden van de
// rechterrijstrook), Z = vooruit, Y = omhoog. Ooghoogte CH, brandpuntsafstand F, horizon op HY.
// Bron van de regels: KB 1 december 1975 (wegcode); zie data/bronnen/voorrang.json en lichten.json.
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
const NAAM = (n) => 'schema-ex-voorrang-' + n;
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
  const zc1 = o.zc1 || 14, zc2 = o.zc2 || 20, xl = -4.5, xr = 1.5;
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
// 01. Zijstraat rechts zonder borden; jij rijdt op de doorlopende weg
(function () {
  const s = nieuw('rechts-zijstraat', 'Een zijstraat rechts',
    'Zicht door de voorruit. Je rijdt in een woonwijk op een weg die rechtdoor loopt. Rechts komt een zijstraat uit; de weg loopt links niet verder. In die zijstraat rijdt een rode auto naar het kruispunt. Er staan geen verkeersborden, er zijn geen verkeerslichten en er liggen geen haaientanden.');
  lucht(s, 'dag');
  const k = wijk(s, { zc1: 13, zc2: 19, links: false });
  boom(s, 13, 30, 8); boom(s, -12, 34, 8);
  autoZij(s, 6.2, 17.4, 'L', 'rood');
  autoAchter(s, -3.0, 70, 'zilver');
  wijkVoor(s, k);
  dashboard(s);
  done(s, { blok: 'voorrang-t-kruispunt', bron: ['VOOR-001', 'VOOR-002'] });
})();

// 02. T-kruispunt: jij komt uit de zijstraat, auto van links op de doorgaande weg
(function () {
  const s = nieuw('t-zijweg-links', 'Het einde van je straat',
    'Zicht door de voorruit. Je rijdt in een smalle straat zonder middenstreep. Verderop eindigt je straat op een bredere weg die van links naar rechts loopt; aan de overkant staan huizen. Op die bredere weg komt van links een blauwe auto aan. Er staan geen verkeersborden, er zijn geen verkeerslichten en er liggen geen haaientanden.');
  lucht(s, 'bewolkt');
  grond(s, '#86a865');
  voorgevelrij(s, -50, 50, 22.5, { start: 2, h: 7 });
  vlak(s, -80, 80, 20.5, 22.5, '#c2c0b8');
  vlak(s, -80, 80, 13, 20.5, '#5b6069');
  streepX(s, 16.75, -80, 80, 0.12, '#f4f4f0', [3, 6]);
  vlak(s, -3.5, -1.8, 2, 11.5, '#c2c0b8'); vlak(s, 1.8, 3.5, 2, 11.5, '#c2c0b8');
  vlak(s, -80, -1.8, 11.5, 13, '#c2c0b8'); vlak(s, 1.8, 80, 11.5, 13, '#c2c0b8');
  vlak(s, -1.8, 1.8, 2, 13, '#61666e');
  autoZij(s, -4.7, 15.0, 'R', 'blauw');
  huizenrij(s, -10, 3, 10, { start: 1, h: 6 }); huizenrij(s, 10, 3, 10, { start: 4, h: 6 });
  haag(s, -3.8, 3, 7, 1.0); haag(s, 3.8, 3, 7, 1.0);
  dashboard(s, { kap: '#7a1f1f' });
  done(s, { blok: 'voorrang-t-kruispunt', bron: ['VOOR-001', 'VOOR-007'] });
})();

// 03. Fietser tegen de richting in uit een eenrichtingsstraat rechts
(function () {
  const s = nieuw('fietser-eenrichting', 'Een fietser uit een straat rechts',
    'Zicht door de voorruit in een stadswijk. Rechts komt een smalle straat met eenrichtingsverkeer uit: alle geparkeerde auto’s in die straat staan in dezelfde richting, van het kruispunt weg. Uit die straat komt een fietser naar het kruispunt gereden, tegen de richting van de auto’s in. Er staan geen voorrangsborden en er zijn geen verkeerslichten.');
  lucht(s, 'dag');
  const k = wijk(s, { zc1: 12, zc2: 17.5, links: false, gras: '#9aa29a' });
  // geparkeerde auto’s in de zijstraat (staan van het kruispunt weg)
  autoZij(s, 11, 17.0, 'R', 'grijs'); autoZij(s, 16.5, 17.0, 'R', 'groen');
  fietserZij(s, 5.2, 14.6, 'L', { jas: '#d0453a' });
  wijkVoor(s, k, { hagen: false });
  dashboard(s);
  done(s, { blok: 'voorrang-van-rechts', bron: ['VOOR-001', 'VOOR-002'] });
})();

// 04. Auto komt rechts uit een garage
(function () {
  const s = nieuw('uitrit-garage', 'Een auto uit een garage',
    'Zicht door de voorruit in een straat met huizen. Rechts, een eind voor je, staat een garagepoort open. Een witte auto rijdt uit die garage over het trottoir naar de rijbaan. Er is geen kruispunt.');
  lucht(s, 'dag');
  grond(s, '#86a865');
  vlak(s, -6.5, -4.5, 2, 300, '#c2c0b8'); vlak(s, 1.5, 3.8, 2, 300, '#c2c0b8');
  vlak(s, -4.5, 1.5, 2, 300, '#5b6069');
  streepZ(s, -1.5, 2, 300, 0.12, '#f4f4f0', [3, 6]);
  // verlaagde boordsteen voor de garage
  vlak(s, 1.5, 3.8, 10.2, 13.2, '#a9a79f');
  huizenrij(s, -6.5, 3, 120, { start: 1 });
  // huizen rechts tegen het trottoir, met garage
  huizenrij(s, 3.8, 3, 10, { start: 3 });
  gevel(s, 3.8, 10, 13.4, 3.0, '#b9b2a3', { ramen: false });
  s.add(`<polygon points="${pts([[3.8, 10.4, 0], [3.8, 13.0, 0], [3.8, 13.0, 2.3], [3.8, 10.4, 2.3]])}" fill="#262a30"/>`);
  huizenrij(s, 3.8, 13.4, 120, { start: 0 });
  autoZij(s, 3.6, 11.7, 'L', 'wit', { lichten: true });
  dashboard(s);
  done(s, { blok: 'voorrang-manoeuvres-uitritten', bron: ['VOOR-001', 'VOOR-002'] });
})();

// 05. Uit een aardeweg: auto van links
(function () {
  const s = nieuw('aardeweg', 'Een onverharde weg',
    'Zicht door de voorruit. Je rijdt op een onverharde aardeweg tussen akkers, met een grasstrook in het midden. Verderop komt de aardeweg uit op een geasfalteerde weg die van links naar rechts loopt. Op die weg komt van links een grijze bestelwagen aan. Er staan geen verkeersborden.');
  lucht(s, 'dag');
  grond(s, '#9bb36a');
  for (let i = 0; i < 12; i++) vlak(s, -80, -3, 3 + i * 1.6, 3.8 + i * 1.6, '#8aa35a');
  vlak(s, -80, 80, 19.5, 300, '#a8bd78');
  [[-40, 45, '#c9c2b0'], [18, 40, '#b9a58a']].forEach(([x, z, c]) => { voorgevel(s, x, x + 9, z, 5, c, { dak: '#6b4535' }); });
  boom(s, -25, 38, 9); boom(s, 30, 36, 9); boom(s, 9, 50, 8);
  vlak(s, -80, 80, 13, 19.5, '#55595f');
  streepX(s, 16.25, -80, 80, 0.12, '#f4f4f0', [3, 6]);
  streepX(s, 13.2, -80, 80, 0.1, '#f4f4f0');
  vlak(s, -1.8, 1.8, 2, 13, '#a8875e');
  vlak(s, -0.45, 0.45, 2, 12.6, '#7f9a4e');
  vlak(s, -1.55, -1.05, 2, 13, '#8f7350'); vlak(s, 1.05, 1.55, 2, 13, '#8f7350');
  busjeZij(s, -6.8, 14.6, 'R', { kleur: '#c6ccd3', L: 5.0, H: 2.2 });
  dashboard(s, { kap: '#3b5f3a' });
  done(s, { blok: 'voorrang-aardeweg-pad', bron: ['VOOR-001'] });
})();

// 06. Voorrangsweg: auto van rechts uit een zijstraat met haaientanden
(function () {
  const s = nieuw('voorrangsweg', 'Een kruispunt met een zijstraat rechts',
    'Zicht door de voorruit op een weg aan de rand van een dorp. Rechts naast de weg staat een ruitvormig bord: wit met een oranjegeel vierkant in het midden. Verderop komt rechts een zijstraat uit. Op die zijstraat liggen haaientanden en staat een gele auto die naar het kruispunt rijdt.');
  lucht(s, 'dag');
  const k = wijk(s, { zc1: 15, zc2: 20, links: false });
  haaientandenZ(s, 2.0, 17.5, 20, 1);
  bordAchterkant(s, 2.4, 20.6);
  autoZij(s, 6.3, 18.8, 'L', 'geel');
  autoVoor(s, -3.0, 60, 'zwart', { lichten: false });
  wijkVoor(s, k);
  bord(s, 'B9', 2.6, 7.5);
  dashboard(s);
  done(s, { blok: 'voorrang-voorrangsweg-b9-b11-b15', bron: ['VOOR-001', 'VOOR-002'] });
})();

// 07. Einde voorrangsweg, daarna kruispunt zonder borden, auto van rechts
(function () {
  const s = nieuw('einde-voorrangsweg', 'Een bord en een kruispunt verderop',
    'Zicht door de voorruit. Rechts naast de weg staat een ruitvormig bord: wit met een oranjegeel vierkant, schuin doorstreept met een zwarte balk. Verderop is een kruispunt met een straat naar links en naar rechts. Daar staan geen borden en liggen geen haaientanden. Van rechts nadert een groene auto het kruispunt.');
  lucht(s, 'bewolkt');
  const k = wijk(s, { zc1: 16, zc2: 22 });
  autoZij(s, 6.4, 20.6, 'L', 'groen');
  wijkVoor(s, k);
  bord(s, 'B11', 2.6, 6.8);
  dashboard(s);
  done(s, { blok: 'voorrang-voorrangsweg-b9-b11-b15', bron: ['VOOR-001', 'VOOR-002'] });
})();

// ---------- schuin bovenaanzicht (voor de rotonde en het ronde plein) ----------
// Camera op hoogte HH boven (0, Z0), kijkt naar voor en schuin naar beneden (hoek A).
function camera(o = {}) {
  const HH = o.h || 31, Z0 = o.z0 == null ? -9 : o.z0, A = o.a || Math.atan2(31, 39), FF = o.f || 640;
  const Q = (X, Y, Z) => {
    const dy = Y - HH, dz = Z - Z0;
    const depth = -dy * Math.sin(A) + dz * Math.cos(A), up = dy * Math.cos(A) + dz * Math.sin(A);
    return [W / 2 + (FF * X) / depth, H / 2 - (FF * up) / depth, depth];
  };
  const pos = [0, HH, Z0];
  return { Q, pos, FF };
}
function gPoly(s, cam, arr, col, extra = '') {
  s.add(`<polygon points="${arr.map(([X, Z]) => cam.Q(X, 0, Z)).map(([x, y]) => `${f(x)},${f(y)}`).join(' ')}" fill="${col}" ${extra}/>`);
}
function gRect(s, cam, x1, x2, z1, z2, col) { gPoly(s, cam, [[x1, z1], [x2, z1], [x2, z2], [x1, z2]], col); }
function gRing(s, cam, cx, cz, ro, ri, col) {
  const d = (r) => 'M ' + cirkel(cx, cz, r).map(([X, Z]) => cam.Q(X, 0, Z)).map(([x, y]) => `${f(x)} ${f(y)}`).join(' L ') + ' Z';
  s.add(`<path d="${d(ro)} ${ri > 0 ? d(ri) : ''}" fill="${col}" fill-rule="evenodd"/>`);
}
// georiënteerde balk (voertuig of gebouw). ang = rijrichting in graden (0 = +X, 90 = +Z)
function oBox(cam, cx, cz, L, Wd, ang, y0, y1, kl) {
  const a = (ang * Math.PI) / 180, ux = Math.cos(a), uz = Math.sin(a), vx = -uz, vz = ux;
  const c = (l, w, y) => [cx + ux * l + vx * w, y, cz + uz * l + vz * w];
  const p = { a: c(L / 2, Wd / 2, 0), b: c(L / 2, -Wd / 2, 0), cc: c(-L / 2, -Wd / 2, 0), d: c(-L / 2, Wd / 2, 0) };
  const ring4 = [p.a, p.b, p.cc, p.d];
  const faces = [];
  const top = ring4.map(([X, , Z]) => [X, y1, Z]);
  faces.push({ pts: top, col: kl.top, n: [0, 1, 0] });
  for (let i = 0; i < 4; i++) {
    const A1 = ring4[i], B1 = ring4[(i + 1) % 4];
    const n = [(A1[2] - B1[2]), 0, -(A1[0] - B1[0])];
    const mid = [(A1[0] + B1[0]) / 2, (y0 + y1) / 2, (A1[2] + B1[2]) / 2];
    const nn = (mid[0] - cx) * n[0] + (mid[2] - cz) * n[2] < 0 ? n.map((v) => -v) : n;
    const voor = i === 0;
    faces.push({ pts: [[A1[0], y0, A1[2]], [B1[0], y0, B1[2]], [B1[0], y1, B1[2]], [A1[0], y1, A1[2]]], col: voor ? (kl.front || kl.side) : (i === 2 ? (kl.back || kl.side) : kl.side), n: nn, mid });
  }
  return faces.filter((fc) => {
    const m = fc.mid || [cx, y1, cz];
    return (cam.pos[0] - m[0]) * fc.n[0] + (cam.pos[1] - m[1]) * fc.n[1] + (cam.pos[2] - m[2]) * fc.n[2] > 0;
  });
}
function drawFaces(s, cam, faces, stroke = '#1c2230') {
  faces.forEach((fc) => s.add(`<polygon points="${fc.pts.map(([X, Y, Z]) => cam.Q(X, Y, Z)).map(([x, y]) => `${f(x)},${f(y)}`).join(' ')}" fill="${fc.col}" stroke="${stroke}" stroke-width="1" stroke-linejoin="round"/>`));
}
function auto3(s, cam, cx, cz, ang, kleur, o = {}) {
  const col = KLEUR[kleur] || kleur;
  const a = (ang * Math.PI) / 180;
  s.add(`<ellipse cx="${f(cam.Q(cx, 0, cz)[0])}" cy="${f(cam.Q(cx, 0, cz)[1])}" rx="${f(cam.FF * 2.3 / cam.Q(cx, 0, cz)[2])}" ry="${f(cam.FF * 1.3 / cam.Q(cx, 0, cz)[2])}" fill="#000" opacity=".22"/>`);
  drawFaces(s, cam, oBox(cam, cx, cz, 4.3, 1.8, ang, 0.25, 0.95, { top: col, side: col, front: col, back: col }));
  const ox = cx - Math.cos(a) * 0.25, oz = cz - Math.sin(a) * 0.25;
  const glas = o.duidelijk ? '#8a97a6' : '#2b3a4a';
  drawFaces(s, cam, oBox(cam, ox, oz, 2.2, 1.6, ang, 0.95, 1.45, { top: col, side: glas, front: glas, back: glas }));
  // punt op de auto: l = langs de rijrichting (+ = voorkant), w = dwars, y = hoogte
  const Pt = (l, w, y) => cam.Q(cx + Math.cos(a) * l - Math.sin(a) * w, y, cz + Math.sin(a) * l + Math.cos(a) * w);
  if (!o.duidelijk) {
    [0.6, -0.6].forEach((w) => { const [x, y] = Pt(2.16, w, 0.7); s.circle(x, y, 2.2, '#fff3b0'); });
    return;
  }
  // schuine donkere voorruit aan de voorkant van de cabine (zichtbaar van bovenaf)
  const vr = [Pt(1.7, 0.78, 0.95), Pt(1.7, -0.78, 0.95), Pt(0.35, -0.74, 1.47), Pt(0.35, 0.74, 1.47)];
  s.add(`<polygon points="${vr.map(([x, y]) => `${f(x)},${f(y)}`).join(' ')}" fill="#1f2b38" stroke="#1c2230" stroke-width="1" stroke-linejoin="round"/>`);
  // grote gele koplampen op de voorste hoeken, met lichtbundel naar voren
  [0.62, -0.62].forEach((w) => {
    const [x, y] = Pt(2.12, w, 0.95), [bx, by] = Pt(3.6, w * 1.4, 0.2), d = cam.Q(cx, 0, cz)[2];
    const r = Math.max(3.5, (cam.FF * 0.2) / d);
    glow(s, (x + bx) / 2, (y + by) / 2, r * 2.4, '#fff3a0', 0.35);
    s.circle(x, y, f(r), '#ffe04a', 'stroke="#7a6410" stroke-width="1"');
  });
  // rode achterlichten
  [0.62, -0.62].forEach((w) => { const [x, y] = Pt(-2.15, w, 0.8); s.circle(x, y, 2.6, '#d42a2a', 'stroke="#5a1010" stroke-width=".8"'); });
}
function boom3(s, cam, X, Z, h = 7) {
  const [x0, y0, d] = cam.Q(X, 0, Z), [x1, y1] = cam.Q(X, h * 0.55, Z), r = (cam.FF * h * 0.3) / d;
  s.line(x0, y0, x1, y1, '#5b4330', Math.max(2, (cam.FF * 0.35) / d));
  s.circle(x1, y1 - r * 0.5, f(r), '#3e7d45'); s.circle(x1 - r * 0.25, y1 - r * 0.8, f(r * 0.5), '#55a05c', 'opacity=".8"');
}
function bord3(s, cam, code, X, Z, o = {}) {
  const hoog = o.h || 2.3, m = o.m || 1.2;
  const [x0, y0, d] = cam.Q(X, 0, Z), [x1, y1] = cam.Q(X, hoog, Z);
  s.line(x0, y0, x1, y1, '#8d949e', Math.max(1.5, (cam.FF * 0.1) / d));
  const px = (cam.FF * m) / d;
  s.sign(code, x1, y1 - px / 2, px, { pole: false });
}
// plein of rotonde met vier toegangen (Z: verre kant boven in beeld)
function plein(s, cam, o) {
  const C = [0, 30], RO = 13, RI = o.ri || 5;
  const weg = o.weg || '#5b6069';
  s.rect(0, 0, W, H, o.grond || '#8db26a');
  // stoepen en wegen naar de vier kanten
  const arm = (dir) => { // dir: 'S','N','O','W'
    const L = 60;
    if (dir === 'S') { gRect(s, cam, -5.5, 5.5, C[1] - L, C[1] - 8, '#c2c0b8'); gRect(s, cam, -3.5, 3.5, C[1] - L, C[1] - 8, weg); }
    if (dir === 'N') { gRect(s, cam, -5.5, 5.5, C[1] + 8, C[1] + L, '#c2c0b8'); gRect(s, cam, -3.5, 3.5, C[1] + 8, C[1] + L, weg); }
    if (dir === 'O') { gRect(s, cam, 8, L, C[1] - 5.5, C[1] + 5.5, '#c2c0b8'); gRect(s, cam, 8, L, C[1] - 3.5, C[1] + 3.5, weg); }
    if (dir === 'W') { gRect(s, cam, -L, -8, C[1] - 5.5, C[1] + 5.5, '#c2c0b8'); gRect(s, cam, -L, -8, C[1] - 3.5, C[1] + 3.5, weg); }
  };
  ['N', 'W', 'O', 'S'].forEach(arm);
  gRing(s, cam, C[0], C[1], RO + 2, 0, '#c2c0b8');
  ['N', 'W', 'O', 'S'].forEach((d) => {
    if (d === 'S') gRect(s, cam, -3.5, 3.5, C[1] - 16, C[1] - 10, weg);
    if (d === 'N') gRect(s, cam, -3.5, 3.5, C[1] + 10, C[1] + 16, weg);
    if (d === 'O') gRect(s, cam, 10, 16, C[1] - 3.5, C[1] + 3.5, weg);
    if (d === 'W') gRect(s, cam, -16, -10, C[1] - 3.5, C[1] + 3.5, weg);
  });
  gRing(s, cam, C[0], C[1], RO, 0, o.ringKleur || weg);
  if (o.kasseien) for (let r = RI + 1; r < RO; r += 1.4) gRing(s, cam, C[0], C[1], r + 0.06, r, '#6c6964');
  // middenstrepen op de toegangen
  const dash = (x1, z1, x2, z2) => { const n = 6; for (let i = 0; i < n; i += 1) { const t1 = i / n, t2 = (i + 0.5) / n; gPoly(s, cam, [[x1 + (x2 - x1) * t1 - 0.06, z1 + (z2 - z1) * t1], [x1 + (x2 - x1) * t2 - 0.06, z1 + (z2 - z1) * t2], [x1 + (x2 - x1) * t2 + 0.06, z1 + (z2 - z1) * t2 + 0.06], [x1 + (x2 - x1) * t1 + 0.06, z1 + (z2 - z1) * t1 + 0.06]], '#f4f4f0'); } };
  if (o.strepen) { dash(0, C[1] - 50, 0, C[1] - 15); dash(0, C[1] + 15, 0, C[1] + 50); dash(15, C[1], 50, C[1]); dash(-50, C[1], -15, C[1]); }
  // middeneiland
  gRing(s, cam, C[0], C[1], RI + 0.4, 0, o.rand || '#d7d4cc');
  gRing(s, cam, C[0], C[1], RI, 0, o.eiland || '#7fa65c');
  return C;
}
function huisBlok(s, cam, x1, x2, z1, z2, h, col, dak = '#7a4a38') {
  drawFaces(s, cam, oBox(cam, (x1 + x2) / 2, (z1 + z2) / 2, x2 - x1, z2 - z1, 0, 0, h, { top: dak, side: col, front: col, back: col }), '#00000055');
}

// 10. Op de rotonde: blauwe auto wil van rechts de rotonde oprijden
(function () {
  const s = nieuw('op-rotonde', 'Een rotonde, schuin van bovenaf',
    'Schuin bovenaanzicht van een rotonde met vier toegangswegen. Op het groene middeneiland staat een rond blauw bord met drie witte pijlen in een cirkel. Op elke toegangsweg liggen haaientanden en staat een driehoekig bord met een rode rand en de punt naar beneden. De rode auto rijdt op de rotonde, tegen de wijzers van de klok in, en nadert de toegangsweg vooraan in beeld. Op die toegangsweg staat een blauwe auto die de rotonde wil oprijden; hij komt voor de rode auto van rechts.', '#8db26a');
  const cam = camera();
  const C = plein(s, cam, { strepen: true });
  // haaientanden op de inkomende rijstrook van elke toegang
  const ht = (pts3) => gPoly(s, cam, pts3, '#f4f4f0');
  for (let i = 0; i < 4; i++) { const x = 0.3 + i * 0.8; ht([[x, C[1] - 13.6], [x + 0.6, C[1] - 13.6], [x + 0.3, C[1] - 14.6]]); ht([[-x, C[1] + 13.6], [-x - 0.6, C[1] + 13.6], [-x - 0.3, C[1] + 14.6]]); ht([[13.6, C[1] + x], [13.6, C[1] + x + 0.6], [14.6, C[1] + x + 0.3]]); ht([[-13.6, C[1] - x], [-13.6, C[1] - x - 0.6], [-14.6, C[1] - x - 0.3]]); }
  huisBlok(s, cam, -45, -12, 46, 60, 7, '#c98a6b'); huisBlok(s, cam, 12, 40, 46, 58, 8, '#d8c9b0');
  boom3(s, cam, -16, 44, 8); boom3(s, cam, 17, 43, 8); boom3(s, cam, 0, C[1] + 1.5, 5);
  bord3(s, cam, 'B1', 4.6, C[1] - 13.8, { m: 1.7 });
  bord3(s, cam, 'B1', -4.6, C[1] + 15.2, { m: 1.6 });
  bord3(s, cam, 'B1', 15.2, C[1] + 4.6, { m: 1.6 }); bord3(s, cam, 'B1', -15.2, C[1] - 4.6, { m: 1.6 });
  bord3(s, cam, 'D5', 0, C[1] - 4.0, { m: 2.0, h: 1.8 });
  auto3(s, cam, -6.2, C[1] - 7.3, -38, 'rood');
  auto3(s, cam, 1.75, C[1] - 17.2, 90, 'blauw');
  boom3(s, cam, -14, 14, 7); boom3(s, cam, 14, 12, 7);
  done(s, { blok: 'voorrang-rotonde', bron: ['VOOR-001', 'VOOR-003', 'VOOR-004'] });
})();

// 11. Rond plein zonder borden: blauwe bestelwagen komt van rechts het plein op
(function () {
  const s = nieuw('rond-plein', 'Een rond plein met een standbeeld',
    'Schuin bovenaanzicht van een rond plein met kasseien in een stadskern, met vier straten die erop uitkomen. In het midden staat een standbeeld op een sokkel. Er staan nergens verkeersborden en er liggen geen haaientanden. De gele auto rijdt op het plein rond, tegen de wijzers van de klok in, en nadert de straat vooraan in beeld. Uit die straat rijdt een witte auto het plein op: zijn donkere voorruit en brandende gele koplampen zijn naar het plein gericht, zijn rode achterlichten naar jou. Hij komt voor de gele auto van rechts.', '#b5afa3');
  const cam = camera({ h: 24, z0: -6, a: Math.atan2(24, 36) });
  const C = plein(s, cam, { grond: '#b5afa3', weg: '#7d7a74', ringKleur: '#86827b', kasseien: true, eiland: '#cfc8ba', rand: '#a9a397', ri: 4.5 });
  const ox = [['#d9cdb6', '#bfa38a'], ['#e6dcc8', '#a98d74']];
  huisBlok(s, cam, -45, -7, 46, 58, 12, ox[0][0], '#5a4a40'); huisBlok(s, cam, 7, 45, 46, 58, 12, ox[0][1], '#5a4a40');
  // standbeeld
  drawFaces(s, cam, oBox(cam, 0, C[1], 2.4, 2.4, 0, 0, 2.4, { top: '#b0aa9e', side: '#9b958a' }));
  const [sx, sy, sd] = cam.Q(0, 2.4, C[1]), kk = cam.FF / sd;
  s.add(`<path d="M ${f(sx - 0.35 * kk)} ${f(sy)} L ${f(sx - 0.45 * kk)} ${f(sy - 1.8 * kk)} Q ${f(sx)} ${f(sy - 2.6 * kk)} ${f(sx + 0.45 * kk)} ${f(sy - 1.8 * kk)} L ${f(sx + 0.35 * kk)} ${f(sy)} Z" fill="#4d5a4e"/>`);
  s.circle(sx, sy - 2.5 * kk, f(0.35 * kk), '#4d5a4e');
  auto3(s, cam, -6.2, C[1] - 7.3, -38, 'geel');
  auto3(s, cam, 1.75, C[1] - 17.2, 90, 'wit', { duidelijk: true });
  done(s, { blok: 'voorrang-rotonde-zonder-borden-verkeersplein', bron: ['VOOR-001', 'VOOR-007'] });
})();

// 12. Tram van links
(function () {
  const s = nieuw('tram-links', 'Een kruispunt met tramsporen',
    'Zicht door de voorruit in de stad. Verderop kruist een straat met tramsporen in de rijbaan. Van links nadert een tram op het spoor dat het dichtst bij jou ligt. Er staan geen verkeersborden en er zijn geen verkeerslichten.');
  lucht(s, 'bewolkt');
  const k = wijk(s, { zc1: 13, zc2: 21, gras: '#a3a8a0', strepen: false });
  streepZ(s, -1.5, 2, 12.4, 0.12, '#f4f4f0', [3, 6]); streepZ(s, -1.5, 21.6, 300, 0.12, '#f4f4f0', [3, 6]);
  [15.0, 18.9].forEach((z) => { streepX(s, z - 0.72, -80, 80, 0.1, '#2e3136'); streepX(s, z + 0.72, -80, 80, 0.1, '#2e3136'); });
  s.add(`<path d="M ${P(-80, 21.5, 6.2).map(f).join(' ')} L ${P(80, 21.5, 6.2).map(f).join(' ')}" stroke="#333" stroke-width="1"/>`);
  tramZij(s, -5.2, 15.0, 'R');
  wijkVoor(s, k, { hagen: false });
  dashboard(s);
  done(s, { blok: 'voorrang-tram-spoorvoertuigen', bron: ['VOOR-001', 'VOOR-002'] });
})();

// 13. Kruispunt op een verhoogd plateau, auto van rechts
(function () {
  const s = nieuw('plateau', 'Een kruispunt op een plateau',
    'Zicht door de voorruit in een woonwijk binnen de bebouwde kom. Het kruispunt verderop ligt op een verhoogd plateau in rode klinkers, met een helling ervoor. Rechts staat een blauw vierkant bord met een witte driehoek en een zwarte drempel. Er staan geen voorrangsborden, er zijn geen verkeerslichten en er liggen geen haaientanden. Van rechts nadert een zwarte auto het kruispunt.');
  lucht(s, 'dag');
  const k = wijk(s, { zc1: 14, zc2: 20 });
  vlak(s, -4.5, 1.5, 11, 23, '#a5523f');
  vlak(s, -80, 80, 14, 20, '#a5523f');
  vlak(s, -4.5, 1.5, 10.2, 11, '#8a4535'); vlak(s, -4.5, 1.5, 23, 23.8, '#8a4535');
  vlak(s, 4.5, 5.3, 14, 20, '#8a4535'); vlak(s, -8.3, -7.5, 14, 20, '#8a4535');
  for (let z = 11.4; z < 23; z += 0.8) streepX(s, z, -4.5, 1.5, 0.03, '#8e4636');
  autoZij(s, 7.0, 18.6, 'L', 'zwart');
  wijkVoor(s, k);
  bord(s, 'F87', 2.6, 9.5);
  dashboard(s);
  done(s, { blok: 'voorrang-van-rechts', bron: ['VOOR-001', 'VOOR-002'] });
})();

// 14. Linksaf, tegenligger slaat rechtsaf
(function () {
  const s = nieuw('linksaf-tegenligger', 'Linksaf met een tegenligger',
    'Zicht door de voorruit. Je nadert een kruispunt zonder borden en zonder verkeerslichten. Je linker richtingaanwijzer knippert op het dashboard. Aan de overkant van het kruispunt komt een witte tegenligger aan; zijn rechter richtingaanwijzer knippert: hij wil de straat in die voor jou links ligt.');
  lucht(s, 'dag');
  const k = wijk(s, { zc1: 10, zc2: 16 });
  autoVoor(s, -3.0, 17.2, 'wit', { blink: 'R' });
  wijkVoor(s, k);
  dashboard(s, { pinker: 'L' });
  done(s, { blok: 'voorrang-linksaf-tegenliggers', bron: ['VOOR-001', 'VOOR-008', 'VOOR-009'] });
})();

// 15. Rechtsaf met een fietser op het fietspad
(function () {
  const s = nieuw('rechtsaf-fietspad', 'Rechtsaf langs een fietspad',
    'Zicht door de voorruit. Rechts naast de rijbaan ligt een rood fietspad, gescheiden door een smalle strook. Een fietser rijdt op dat fietspad rechtdoor, een eindje voor je. Je rechter richtingaanwijzer knippert op het dashboard. Verderop is een zijstraat naar rechts. Er staan geen borden en er zijn geen verkeerslichten.');
  lucht(s, 'dag');
  const k = wijk(s, { zc1: 14, zc2: 20, links: false });
  vlak(s, 1.5, 2.1, 2, 12, '#c2c0b8'); vlak(s, 2.1, 3.8, 2, 300, '#b5524a'); vlak(s, 2.1, 3.8, 12, 22, '#b5524a');
  for (let z = 12.2; z < 22; z += 1.0) { vlak(s, 2.05, 2.4, z, z + 0.5, '#f4f4f0'); vlak(s, 3.5, 3.85, z, z + 0.5, '#f4f4f0'); }
  wijkVoor(s, k, { hagen: false });
  fietserAchter(s, 2.95, 7.5, { jas: '#2e8b57', rugzak: '#333' });
  dashboard(s, { pinker: 'R' });
  done(s, { blok: 'afslaan-voorrang-voetgangers', bron: ['KWET-001', 'KWET-007'] });
})();

// 16. Zebrapad met een aarzelende voetganger
(function () {
  const s = nieuw('zebrapad', 'Een zebrapad',
    'Zicht door de voorruit in een winkelstraat. Verderop ligt een zebrapad zonder verkeerslichten. Rechts naast het zebrapad staat een blauw bord met een voetganger op een zebrapad. Op het trottoir rechts, aan de rand van het zebrapad, staat een oudere vrouw met een boodschappentas. Ze kijkt naar het verkeer en lijkt te willen oversteken. Er is geen agent.');
  lucht(s, 'bewolkt');
  grond(s, '#b9b8b0');
  vlak(s, -4.5, 1.5, 2, 300, '#5b6069');
  streepZ(s, -1.5, 2, 10.5, 0.12, '#f4f4f0', [3, 6]); streepZ(s, -1.5, 14.5, 300, 0.12, '#f4f4f0', [3, 6]);
  zebra(s, -4.5, 1.5, 11, 14);
  huizenrij(s, -6.5, 3, 120, { start: 2, h: 9 }); huizenrij(s, 3.8, 3, 120, { start: 0, h: 9 });
  voetganger(s, 2.15, 12.5, { jas: '#7a4f8a', haar: '#d9d9d9', kijk: 'L', tas: '#c8a46a' });
  bord(s, 'F49', 2.9, 10.6, { m: 0.8 });
  dashboard(s);
  done(s, { blok: 'zebrapad-voorrang-bestuurder', bron: ['KWET-001', 'KWET-005'] });
})();

// 17. Ziekenwagen met sirene van rechts terwijl jij groen hebt
(function () {
  const s = nieuw('ziekenwagen', 'Een ziekenwagen van rechts',
    'Zicht door de voorruit. Je nadert een kruispunt met verkeerslichten; het licht rechts voor jou is groen. Van rechts nadert een gele ziekenwagen met blauwe zwaailichten het kruispunt.');
  lucht(s, 'dag');
  const k = wijk(s, { zc1: 13, zc2: 19 });
  busjeZij(s, 7.2, 17.6, 'L', { kleur: '#f3d23a', zwaai: 'blauw', zwaaiVoor: true, blokjes: [0.9, 1.3, '#f3d23a', '#2e8b57'], tekst: 'AMBULANCE', tekstKleur: '#1d4ea3', tekstY: 1.75 });
  wijkVoor(s, k);
  verkeerslicht(s, 2.4, 12.2, { g: true });
  dashboard(s);
  done(s, { blok: 'voorrang-reageren-op-hulpdiensten', bron: ['VOOR-001', 'VOOR-007'] });
})();

// 18. Politiewagen met alleen blauw licht uit een zijstraat met haaientanden
(function () {
  const s = nieuw('politie-blauw', 'Een politiewagen met blauw licht',
    'Zicht door de voorruit bij valavond. Rechts naast de weg staat een driehoekig bord met een rode rand: een dikke zwarte verticale streep gekruist door een dunne horizontale streep. Verderop komt rechts een zijstraat uit met haaientanden. Daar staat een witte politiewagen met blauwe zwaailichten aan, klaar om de weg op te rijden.');
  lucht(s, 'avond');
  const k = wijk(s, { zc1: 15, zc2: 20.5, links: false, licht: true, gras: '#6f8a58' });
  haaientandenZ(s, 2.0, 17.8, 20.4, 1);
  bordAchterkant(s, 2.4, 21.1);
  busjeZij(s, 6.1, 19.1, 'L', { kleur: '#f4f4f4', L: 4.6, H: 1.6, zwaai: 'blauw', band: [[0.55, 0.75, '#1d3f8f'], [0.75, 0.9, '#d9f20f']], tekst: 'POLITIE', tekstKleur: '#1d3f8f', tekstY: 1.05 });
  wijkVoor(s, k, { licht: true });
  lantaarn(s, -6.2, 12, true);
  bord(s, 'B15', 2.6, 8.0);
  dashboard(s, { kap: '#4a4f57' });
  done(s, { blok: 'voorrang-voorrangsvoertuigen', bron: ['VOOR-001', 'VOOR-007'] });
})();

// 19. Takelwagen met oranje zwaailicht van rechts, geen borden
(function () {
  const s = nieuw('takelwagen', 'Een takelwagen van rechts',
    'Zicht door de voorruit op een kruispunt in een woonwijk zonder verkeersborden, zonder verkeerslichten en zonder haaientanden. Van rechts nadert een oranje takelwagen met een oranjegeel zwaailicht op het dak. Op zijn laadbak staat een auto in panne die hij wegsleept.');
  lucht(s, 'dag');
  const k = wijk(s, { zc1: 14, zc2: 20 });
  takelwagen(s, 8.6, 18.6, 'L', { lading: '#6f8fb0' });
  wijkVoor(s, k);
  dashboard(s);
  done(s, { blok: 'voorrang-bijzondere-voertuigen', bron: ['VOOR-001', 'VOOR-007'] });
})();

// 20. Vast oranje licht, nog ver genoeg om te stoppen
(function () {
  const s = nieuw('oranje', 'Een verkeerslicht op oranje',
    'Zicht door de voorruit op een stadslaan. Een eind verderop staat rechts een verkeerslicht bij een kruispunt; het oranje licht brandt. Het licht staat nog ongeveer 35 meter voor je, vrij van de bomen.');
  lucht(s, 'dag');
  grond(s, '#b9b8b0');
  vlak(s, -4.5, 1.5, 2, 300, '#5b6069');
  vlak(s, -80, 80, 36, 43, '#5b6069');
  streepZ(s, -1.5, 2, 35, 0.12, '#f4f4f0', [3, 6]); streepZ(s, -1.5, 44, 300, 0.12, '#f4f4f0', [3, 6]);
  streepX(s, 35, -1.5, 1.5, 0.9);
  huizenrij(s, -7, 3, 35, { start: 1, h: 12 }); huizenrij(s, 4, 3, 35, { start: 3, h: 12 });
  huizenrij(s, -7, 43, 150, { start: 4, h: 12 }); huizenrij(s, 4, 43, 150, { start: 0, h: 12 });
  boom(s, 3.0, 7, 7); boom(s, -5.8, 13, 7); boom(s, -5.8, 21, 7);
  verkeerslicht(s, 2.3, 34, { o: true }, { k: 4.2 });
  autoAchter(s, -3, 80, 'rood');
  dashboard(s);
  done(s, { blok: 'lichten-oranje-doorrijden', bron: ['LICH-001'] });
})();

// 21. Knipperend oranje licht bij nacht, auto van rechts, geen borden
(function () {
  const s = nieuw('knipperlicht', 'Een oranje licht in de nacht',
    'Zicht door de voorruit bij nacht. Je nadert een kruispunt met verkeerslichten; van het licht rechts voor jou brandt alleen het oranje licht. Er staan geen voorrangsborden en er liggen geen haaientanden. Van rechts nadert een auto met de lichten aan.');
  lucht(s, 'nacht');
  const k = wijk(s, { zc1: 14, zc2: 20, gras: '#2a3524', weg: '#3a3e45', licht: true });
  autoZij(s, 7.0, 18.6, 'L', 'grijs', { lichten: true });
  wijkVoor(s, k, { licht: true });
  lantaarn(s, -6.3, 11, true); lantaarn(s, 3.6, 24, true);
  verkeerslicht(s, 2.4, 13.0, { o: true });
  dashboard(s, { kap: '#2b3038', spiegelKleur: '#2a3140' });
  done(s, { blok: 'lichten-oranje-knipperlicht', bron: ['LICH-001'] });
})();

// 22. Verkeerslichten buiten werking + bord voorrang verlenen, auto van links
(function () {
  const s = nieuw('lichten-uit', 'Verkeerslichten die niet branden',
    'Zicht door de voorruit. Je nadert een kruispunt met verkeerslichten, maar geen enkel licht brandt. Rechts staat een omgekeerde driehoek met een rode rand en voor je liggen haaientanden over je rijstrook. Van links nadert een paarse auto op de kruisende weg.');
  lucht(s, 'bewolkt');
  const k = wijk(s, { zc1: 14, zc2: 20 });
  haaientanden(s, -1.5, 1.5, 13.3);
  autoZij(s, -6.8, 15.6, 'R', '#7b4fa8');
  wijkVoor(s, k);
  verkeerslicht(s, 2.4, 12.6, {});
  bord(s, 'B1', 2.8, 11.4, { h: 1.4, m: 0.8 });
  dashboard(s);
  done(s, { blok: 'voorrang-borden-b1-b5', bron: ['VOOR-001', 'VOOR-002', 'LICH-001'] });
})();

// 23. Rood licht met groene pijl naar rechts; jij wil rechtdoor
(function () {
  const s = nieuw('rood-groene-pijl', 'Rood licht met een groene pijl',
    'Zicht door de voorruit. Je staat voor een kruispunt met verkeerslichten. Het ronde rode licht brandt. Rechts naast het groene licht brandt een extra groene pijl die naar rechts wijst.');
  lucht(s, 'dag');
  const k = wijk(s, { zc1: 12, zc2: 18 });
  streepX(s, 10.8, -1.5, 1.5, 0.35);
  autoZij(s, -9, 14.0, 'R', 'zilver');
  wijkVoor(s, k);
  verkeerslicht(s, 2.4, 10.4, { r: true, pijlR: 'g' });
  dashboard(s);
  done(s, { blok: 'lichten-pijlen', bron: ['LICH-001'] });
})();

// 24. Buslicht (witte verticale balk) naast een rood licht
(function () {
  const s = nieuw('buslicht', 'Lichten naast een busstrook',
    'Zicht door de voorruit. Rechts van jouw rijstrook ligt een busstrook, gescheiden door een brede onderbroken witte streep, met het woord BUS op het wegdek. Aan het kruispunt hangen rechts twee lichten naast elkaar: het ronde verkeerslicht staat op rood, en naast het rode licht brandt een zwart licht met een witte verticale balk.');
  lucht(s, 'dag');
  grond(s, '#b9b8b0');
  const xr = 5.0;
  vlak(s, -4.5, xr, 2, 300, '#5b6069');
  vlak(s, -80, 80, 13, 19, '#5b6069');
  streepZ(s, -1.5, 2, 12.4, 0.12, '#f4f4f0', [3, 6]); streepZ(s, -1.5, 19.6, 300, 0.12, '#f4f4f0', [3, 6]);
  streepZ(s, 1.55, 2, 12.4, 0.3, '#f4f4f0', [1.5, 1.5]);
  streepX(s, 12.2, -1.5, xr, 0.35);
  // het woord BUS op het wegdek (sterk in de lengte uitgerekt)
  const [bx, by] = P(3.25, 8.5), kk = sc(8.5);
  s.add(`<text x="${f(bx)}" y="${f(by)}" font-family="Arial, sans-serif" font-weight="800" font-size="${f(0.9 * kk)}" fill="#f4f4f0" text-anchor="middle" transform="translate(${f(bx)} ${f(by)}) scale(1 0.45) translate(${f(-bx)} ${f(-by)})">BUS</text>`);
  huizenrij(s, -6.5, 3, 12, { start: 1, h: 10 }); huizenrij(s, xr + 2, 3, 12, { start: 3, h: 10 });
  voorgevelrij(s, -60, -6.5, 21, { start: 2, h: 10 }); voorgevelrij(s, xr + 2, 60, 21, { start: 5, h: 10 });
  huizenrij(s, -6.5, 21, 150, { start: 4, h: 10 }); huizenrij(s, xr + 2, 21, 150, { start: 0, h: 10 });
  vlak(s, -6.5, -4.5, 2, 13, '#c2c0b8'); vlak(s, xr, xr + 2, 2, 13, '#c2c0b8');
  const L = verkeerslicht(s, xr + 0.7, 11.8, { r: true }, { k: 1.7 });
  buslicht(s, L.x + L.bw * 1.25, L.top, L.k, 'verticaal');
  dashboard(s);
  done(s, { blok: 'openbaar-tramlichten', bron: ['LICH-001', 'OPEN-001'] });
})();

// 25. Rood licht met het fietsbord voor rechtsaf; jij bent met de auto en wil rechtsaf
(function () {
  const s = nieuw('fietsbord-rood', 'Een bord onder het rode licht',
    'Zicht door de voorruit. Je staat voor een rood licht en je rechter richtingaanwijzer knippert op het dashboard. Onder het verkeerslicht rechts hangt een driehoekig bord met een rode rand, met een gele fiets en een gele pijl naar rechts. Rechts is een zijstraat.');
  lucht(s, 'dag');
  const k = wijk(s, { zc1: 12, zc2: 18 });
  streepX(s, 10.8, -1.5, 1.5, 0.35);
  wijkVoor(s, k, { hagen: false });
  const L = verkeerslicht(s, 2.4, 10.4, { r: true }, { h: 2.9 });
  const kk = sc(10.4); const [px, py] = P(2.4, 10.4);
  s.sign('B22', px, py - 2.4 * kk, 0.95 * kk, { pole: false });
  void L;
  dashboard(s, { pinker: 'R' });
  done(s, { blok: 'lichten-b22-b23', bron: ['LICH-001'] });
})();

// 26. Agent laat je doorrijden bij rood
(function () {
  const s = nieuw('agent-rood', 'Een agent op het kruispunt',
    'Zicht door de voorruit. Op het kruispunt voor je staat een politieagent met een fluohesje waarop POLITIE staat. Hij kijkt naar jou en wenkt je met zijn rechterarm: zijn elleboog staat opzij op borsthoogte, zijn onderarm staat omhoog met de hand op schouderhoogte en zwaait naar zijn hoofd toe (een vage tweede onderarm en twee witte boogjes met een pijlpunt naar zijn hoofd toe tonen de beweging). Zijn andere arm hangt omlaag. Het verkeerslicht rechts voor jou staat op rood.');
  lucht(s, 'bewolkt');
  const k = wijk(s, { zc1: 12, zc2: 18 });
  streepX(s, 10.8, -1.5, 1.5, 0.35);
  persoonVest(s, -0.4, 12.6, 'wenken', { politie: true, handschoen: '#ffffff', s: 1.45 });
  wijkVoor(s, k);
  verkeerslicht(s, 2.4, 10.4, { r: true });
  dashboard(s);
  done(s, { blok: 'lichten-rangorde', bron: ['LICH-001'] });
})();

// 27. Agent met de armen horizontaal, jij hebt groen
(function () {
  const s = nieuw('agent-armen', 'Een agent met gespreide armen',
    'Zicht door de voorruit. Midden op het kruispunt staat een politieagent met een fluohesje waarop POLITIE staat. Hij staat met zijn gezicht naar jou en strekt beide armen horizontaal opzij uit. Het verkeerslicht rechts voor jou staat op groen.');
  lucht(s, 'dag');
  const k = wijk(s, { zc1: 12, zc2: 18 });
  streepX(s, 10.8, -1.5, 1.5, 0.35);
  persoonVest(s, -1.2, 13.4, 'horizontaal', { politie: true, handschoen: '#ffffff' });
  wijkVoor(s, k);
  verkeerslicht(s, 2.4, 10.4, { g: true });
  dashboard(s);
  done(s, { blok: 'bevoegde-personen-seinen', bron: ['LICH-001', 'LICH-002'] });
})();

// 28. Signaalgever bij een wielerwedstrijd
(function () {
  const s = nieuw('signaalgever', 'Een wielerwedstrijd kruist',
    'Zicht door de voorruit op een landweg. Verderop kruist een weg waarop renners van een wielerwedstrijd van links naar rechts rijden. Rechts op jouw rijstrook staat een man in een oranje fluohesje. Hij houdt een ronde schijf omhoog: wit met een rode rand.');
  lucht(s, 'dag');
  grond(s, '#9bb36a');
  vlak(s, -80, 80, 24, 300, '#a8bd78');
  boom(s, -18, 40, 9); boom(s, 22, 44, 9); boom(s, -40, 60, 10); boom(s, 6, 70, 9);
  voorgevel(s, 14, 24, 55, 6, '#d8c9b0', { dak: '#6b4535' });
  vlak(s, -80, 80, 17, 23, '#55595f');
  vlak(s, -4.5, 1.5, 2, 300, '#55595f');
  streepZ(s, -1.5, 2, 16.5, 0.12, '#f4f4f0', [3, 6]); streepZ(s, -1.5, 23.5, 300, 0.12, '#f4f4f0', [3, 6]);
  // dranghekken en publiek
  for (let x = -40; x < -4; x += 2.2) { const [a, b] = P(x, 16.4), kk = sc(16.4); s.rect(a, b - 0.55 * kk, 2.0 * kk, 0.55 * kk, 'none', `stroke="#c9ccd2" stroke-width="${f(0.06 * kk)}"`); }
  for (let x = 4; x < 40; x += 2.2) { const [a, b] = P(x, 16.4), kk = sc(16.4); s.rect(a, b - 0.55 * kk, 2.0 * kk, 0.55 * kk, 'none', `stroke="#c9ccd2" stroke-width="${f(0.06 * kk)}"`); }
  [[-1, 19.0, '#1d4ea3'], [1.6, 18.8, '#d0453a'], [4.4, 19.2, '#f2c230'], [-3.6, 19.3, '#2e8b57']].forEach(([x, z, c]) => fietserZij(s, x, z, 'R', { jas: c, frame: '#222', helm: '#f4f4f4' }));
  persoonVest(s, 0.9, 10.5, 'schijf', { vest: '#ff8a1c' });
  dashboard(s);
  done(s, { blok: 'bevoegde-personen-signaalgevers-werf', bron: ['LICH-001', 'LICH-002'] });
})();

// 29. Gps zegt links, bord verplicht rechtdoor
(function () {
  const s = nieuw('gps', 'De gps en een bord',
    'Zicht door de voorruit. Je nadert een kruispunt met een straat naar links en naar rechts. Rechts voor het kruispunt staat een rond blauw bord met een witte pijl die recht vooruit wijst. Op het dashboard staat een gps die een pijl naar links toont, met 50 m erboven.');
  lucht(s, 'dag');
  const k = wijk(s, { zc1: 14, zc2: 20 });
  wijkVoor(s, k);
  bord(s, 'D1a', 2.6, 10.5, { m: 1.0 });
  dashboard(s);
  gps(s, 'L', '50 m');
  done(s, { blok: 'borden-gebod', bron: ['BORD-001', 'VOOR-001'] });
})();

// 30. Voorrangsweg maar rood licht
(function () {
  const s = nieuw('voorrangsweg-rood', 'Een voorrangsweg met verkeerslichten',
    'Zicht door de voorruit. Rechts naast de weg staat een ruitvormig bord: wit met een oranjegeel vierkant. Verderop is een kruispunt met verkeerslichten; het licht rechts voor jou staat op rood. Er rijdt geen ander verkeer.');
  lucht(s, 'avond');
  const k = wijk(s, { zc1: 16, zc2: 22, gras: '#6f8a58' });
  streepX(s, 14.8, -1.5, 1.5, 0.35);
  wijkVoor(s, k);
  bord(s, 'B9', 2.6, 6.5);
  verkeerslicht(s, 2.4, 14.4, { r: true }, { k: 1.8 });
  dashboard(s, { kap: '#6a6f78' });
  done(s, { blok: 'lichten-rangorde', bron: ['LICH-001', 'VOOR-001'] });
})();


module.exports = { REG };
if (require.main === module) {
  fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-examen-voorrang.json'), JSON.stringify(REG, null, 1) + '\n');
  console.log(REG.length + " schema's geschreven (data/schemas-extra-examen-voorrang.json)");
}
