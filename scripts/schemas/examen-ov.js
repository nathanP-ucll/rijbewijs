'use strict';
// Beelden voor de examenmodus, thema 'ov' (openbaar vervoer: tram en bus). Realistische scènes vanuit de
// bestuurdersplaats (zicht door de voorruit, met dashboard) of schuin van bovenaf.
// Genereert site/img/schemas/schema-ex-ov-*.svg en data/schemas-extra-examen-ov.json (type 'oefening').
// Gebruik: node scripts/schemas/examen-ov.js
// Regels: rechts rijdend verkeer (België), rotondes tegen de wijzers van de klok in, geen tekst of tekens die het
// antwoord verraden, geen bordcodes of artikelnummers in zichtbare tekst, elke SVG heeft <title> + <desc>.
// Perspectief- en tekenhulpen gekopieerd uit examen-gedrag.js en examen-voorrang.js (die bestanden blijven ongewijzigd).
const fs = require('fs');
const path = require('path');
const lib = require('./lib');
const { Svg, C, f, ROOT } = lib;
const INK = C.ink;
const REG = [];
const BORDEN = path.join(ROOT, 'site', 'img', 'borden');
function done(s, meta) {
  const e = s.finish({ theorieblok: meta.blok, bronnen: meta.bron, type: 'oefening' });
  REG.push(e);
  return e;
}

// ---------- perspectief (zicht door de voorruit) ----------
// X = meter naar rechts (0 = midden van de weg), Y = hoogte in meter, Z = afstand vooruit in meter.
const W = 800, H = 600, HOR = 255, FOC = 680, CAMH = 1.25;
function cam(s, camX, opt = {}) {
  s._cx = camX; s._hor = opt.hor || HOR;
}
const P = (s, X, Y, Z) => [400 + FOC * (X - s._cx) / Z, s._hor + FOC * (CAMH - Y) / Z];
const pt = (a) => `${f(a[0])},${f(a[1])}`;
// vlak op de grond tussen X1..X2 en Z1..Z2
function grond(s, X1, X2, Z1, Z2, fill, extra = '') {
  s.add(`<polygon points="${pt(P(s, X1, 0, Z1))} ${pt(P(s, X2, 0, Z1))} ${pt(P(s, X2, 0, Z2))} ${pt(P(s, X1, 0, Z2))}" fill="${fill}" ${extra}/>`);
}
// verticaal vlak evenwijdig met de weg (gevel, zijkant voertuig) op X, tussen Z1..Z2 en hoogte Y1..Y2
function zijvlak(s, X, Z1, Z2, Y1, Y2, fill, extra = '') {
  s.add(`<polygon points="${pt(P(s, X, Y1, Z1))} ${pt(P(s, X, Y1, Z2))} ${pt(P(s, X, Y2, Z2))} ${pt(P(s, X, Y2, Z1))}" fill="${fill}" ${extra}/>`);
}
// verticaal vlak dwars op de weg (achterkant voertuig) op afstand Z
function frontvlak(s, X1, X2, Y1, Y2, Z, fill, extra = '') {
  const a = P(s, X1, Y2, Z), b = P(s, X2, Y1, Z);
  s.add(`<rect x="${f(a[0])}" y="${f(a[1])}" width="${f(b[0] - a[0])}" height="${f(b[1] - a[1])}" fill="${fill}" ${extra}/>`);
}
const k = (Z) => FOC / Z; // pixels per meter op afstand Z

function lucht(s, type = 'dag') {
  const id = s.uid('sky');
  const kl = { dag: ['#9cc7ea', '#e6f1fa'], nacht: ['#05080f', '#1b2536'], regen: ['#6d7782', '#b5bcc3'], schemer: ['#6f86a8', '#f1c9a0'] }[type];
  s.defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${kl[0]}"/><stop offset="1" stop-color="${kl[1]}"/></linearGradient>`);
  s.rect(0, 0, W, s._hor + 2, `url(#${id})`);
}
function veld(s, kleur = '#7fae62') { s.rect(0, s._hor, W, H - s._hor, kleur); }
// onderbroken lijn op X (breedte w), streep 3 m, tussenruimte 6 m
function streepLijn(s, X, Z1, Z2, o = {}) {
  const w = o.w || 0.12, l = o.l || 3, g = o.g || 6, col = o.col || '#f4f4f0';
  for (let z = Z1; z < Z2; z += l + g) grond(s, X - w / 2, X + w / 2, z, Math.min(z + l, Z2), col);
}
function volleLijn(s, X, Z1, Z2, o = {}) { const w = o.w || 0.12; grond(s, X - w / 2, X + w / 2, Z1, Z2, o.col || '#f4f4f0'); }
function zebra(s, X1, X2, Z1, diep = 3) {
  for (let x = X1 + 0.1; x < X2 - 0.3; x += 1.0) grond(s, x, x + 0.5, Z1, Z1 + diep, '#f4f4f0');
}
// trottoir met boordsteen
function trottoir(s, X1, X2, Z1, Z2, col = '#c4c1ba') {
  grond(s, X1, X2, Z1, Z2, col);
  const rand = X1 < s._cx ? X2 : X1;
  zijvlak(s, rand, Z1, Z2, 0, 0.14, '#9c9890');
}
// rij huizen langs de weg (gevel op X), van Z1 tot Z2
function huizen(s, X, Z1, Z2, o = {}) {
  const kleuren = o.kleuren || ['#b8664a', '#d8c7a6', '#9a5a46', '#c9b79a', '#a86b52', '#e0d5c0'];
  let z = Z1, i = o.start || 0;
  while (z < Z2) {
    const breed = 6 + ((i * 3) % 4), hoog = (o.h || 7) + ((i * 5) % 3);
    const z2 = Math.min(z + breed, Z2);
    zijvlak(s, X, z, z2, 0, hoog, kleuren[i % kleuren.length], `stroke="#5a4a40" stroke-width="0.6"`);
    // ramen (twee verdiepingen) en een deur
    for (const [y1, y2] of [[1.0, 2.4], [3.6, 5.0]]) {
      for (const [a, b] of [[0.18, 0.4], [0.6, 0.82]]) {
        const za = z + (z2 - z) * a, zb = z + (z2 - z) * b;
        zijvlak(s, X, za, zb, y1, y2, '#33414f', 'opacity=".85"');
      }
    }
    // dak
    zijvlak(s, X, z, z2, hoog, hoog + 0.25, '#4b3b34');
    z = z2; i++;
  }
}
function boom(s, X, Z, h = 6) {
  const a = P(s, X, 0, Z), t = P(s, X, h, Z), kk = k(Z);
  s.add(`<rect x="${f(a[0] - 0.18 * kk)}" y="${f(t[1] + 1.8 * kk)}" width="${f(0.36 * kk)}" height="${f(a[1] - t[1] - 1.8 * kk)}" fill="#6b5240"/>`);
  s.add(`<ellipse cx="${f(t[0])}" cy="${f(t[1] + 1.4 * kk)}" rx="${f(1.7 * kk)}" ry="${f(2.0 * kk)}" fill="#3f7f45"/>`);
  s.add(`<ellipse cx="${f(t[0] - 0.4 * kk)}" cy="${f(t[1] + 1.0 * kk)}" rx="${f(0.9 * kk)}" ry="${f(1.0 * kk)}" fill="#58a05c"/>`);
}
function paaltje(s, X, Z) {
  const a = P(s, X, 0, Z), t = P(s, X, 1.0, Z), kk = k(Z);
  s.add(`<rect x="${f(a[0] - 0.06 * kk)}" y="${f(t[1])}" width="${f(0.12 * kk)}" height="${f(a[1] - t[1])}" fill="#f4f4f0" stroke="#555" stroke-width="0.5"/>`);
  s.add(`<rect x="${f(a[0] - 0.06 * kk)}" y="${f(t[1] + 0.12 * kk)}" width="${f(0.12 * kk)}" height="${f(0.18 * kk)}" fill="#d63a3a"/>`);
}
// verkeersbord uit site/img/borden op paal; breedte b en hoogte h in meter, onderkant bord op hoogte yb
const signCache = {};
function bordData(code) {
  if (!signCache[code]) signCache[code] = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(BORDEN, code + '.svg')).toString('base64');
  return signCache[code];
}
function bord(s, code, X, Z, o = {}) {
  const b = o.b || 0.7, h = o.h || b, yb = o.yb == null ? 1.6 : o.yb;
  const g = P(s, X, 0, Z), top = P(s, X, yb + h, Z), kk = k(Z);
  if (o.paal !== false) s.add(`<rect x="${f(g[0] - 0.04 * kk)}" y="${f(top[1])}" width="${f(0.08 * kk)}" height="${f(g[1] - top[1])}" fill="#8d949e"/>`);
  s.borden.add(code);
  s.add(`<image href="${bordData(code)}" x="${f(top[0] - b / 2 * kk)}" y="${f(top[1])}" width="${f(b * kk)}" height="${f(h * kk)}" preserveAspectRatio="xMidYMid meet"/>`);
  return { top: top[1], kk };
}
// knipperlicht (oranje met stralen) op schermpositie
function knipper(s, x, y, r) {
  s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 2.6)}" fill="#ffb020" opacity=".25"/>`);
  s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#ffa000" stroke="#fff3c4" stroke-width="${f(Math.max(0.6, r * 0.25))}"/>`);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, r1 = r * 1.5, r2 = r * 2.3;
    s.add(`<line x1="${f(x + Math.cos(a) * r1)}" y1="${f(y + Math.sin(a) * r1)}" x2="${f(x + Math.cos(a) * r2)}" y2="${f(y + Math.sin(a) * r2)}" stroke="#ffb020" stroke-width="${f(Math.max(0.8, r * 0.35))}" stroke-linecap="round"/>`);
  }
}
// achterkant van een auto (X = midden)
function autoAchter(s, X, Z, kleur, o = {}) {
  const b = o.b || 1.8, hh = o.h || 1.45, kk = k(Z);
  const lo = P(s, X - b / 2, 0.15, Z), hi = P(s, X + b / 2, hh, Z);
  const w = hi[0] - lo[0], hgt = lo[1] - hi[1];
  const x0 = lo[0], y0 = hi[1];
  // wielen
  s.add(`<rect x="${f(x0 + w * 0.06)}" y="${f(lo[1] - 0.05 * kk)}" width="${f(w * 0.2)}" height="${f(0.2 * kk)}" rx="${f(0.05 * kk)}" fill="#15181d"/>`);
  s.add(`<rect x="${f(x0 + w * 0.74)}" y="${f(lo[1] - 0.05 * kk)}" width="${f(w * 0.2)}" height="${f(0.2 * kk)}" rx="${f(0.05 * kk)}" fill="#15181d"/>`);
  // koetswerk
  s.add(`<path d="M ${f(x0)} ${f(lo[1])} L ${f(x0)} ${f(y0 + hgt * 0.45)} L ${f(x0 + w * 0.12)} ${f(y0)} L ${f(x0 + w * 0.88)} ${f(y0)} L ${f(x0 + w)} ${f(y0 + hgt * 0.45)} L ${f(x0 + w)} ${f(lo[1])} Z" fill="${kleur}" stroke="#20242b" stroke-width="${f(Math.max(0.6, kk * 0.02))}"/>`);
  // achterruit
  s.add(`<path d="M ${f(x0 + w * 0.08)} ${f(y0 + hgt * 0.42)} L ${f(x0 + w * 0.17)} ${f(y0 + hgt * 0.07)} L ${f(x0 + w * 0.83)} ${f(y0 + hgt * 0.07)} L ${f(x0 + w * 0.92)} ${f(y0 + hgt * 0.42)} Z" fill="#3b4a5a"/>`);
  // achterlichten
  const ly = y0 + hgt * 0.55, lh = hgt * 0.12;
  const rem = o.rem ? '#ff2020' : '#a3161a';
  s.add(`<rect x="${f(x0 + w * 0.03)}" y="${f(ly)}" width="${f(w * 0.17)}" height="${f(lh)}" fill="${rem}"/>`);
  s.add(`<rect x="${f(x0 + w * 0.8)}" y="${f(ly)}" width="${f(w * 0.17)}" height="${f(lh)}" fill="${rem}"/>`);
  if (o.rem) for (const xx of [x0 + w * 0.115, x0 + w * 0.885]) s.add(`<circle cx="${f(xx)}" cy="${f(ly + lh / 2)}" r="${f(w * 0.14)}" fill="#ff3030" opacity=".25"/>`);
  // nummerplaat (onleesbaar)
  s.add(`<rect x="${f(x0 + w * 0.36)}" y="${f(y0 + hgt * 0.7)}" width="${f(w * 0.28)}" height="${f(hgt * 0.09)}" fill="#f4f4f4" stroke="#b01c1c" stroke-width="${f(Math.max(0.3, kk * 0.008))}"/>`);
  if (o.knip === 'L' || o.knip === 'W') knipper(s, x0 + w * 0.08, ly + lh / 2, Math.max(1.5, 0.07 * kk));
  if (o.knip === 'R' || o.knip === 'W') knipper(s, x0 + w * 0.92, ly + lh / 2, Math.max(1.5, 0.07 * kk));
}
// voorkant van een tegenligger
function autoVoor(s, X, Z, kleur, o = {}) {
  const b = 1.8, hh = 1.45, kk = k(Z);
  const lo = P(s, X - b / 2, 0.15, Z), hi = P(s, X + b / 2, hh, Z);
  const w = hi[0] - lo[0], hgt = lo[1] - hi[1], x0 = lo[0], y0 = hi[1];
  s.add(`<path d="M ${f(x0)} ${f(lo[1])} L ${f(x0)} ${f(y0 + hgt * 0.45)} L ${f(x0 + w * 0.14)} ${f(y0)} L ${f(x0 + w * 0.86)} ${f(y0)} L ${f(x0 + w)} ${f(y0 + hgt * 0.45)} L ${f(x0 + w)} ${f(lo[1])} Z" fill="${kleur}" stroke="#20242b" stroke-width="0.8"/>`);
  s.add(`<path d="M ${f(x0 + w * 0.1)} ${f(y0 + hgt * 0.42)} L ${f(x0 + w * 0.19)} ${f(y0 + hgt * 0.06)} L ${f(x0 + w * 0.81)} ${f(y0 + hgt * 0.06)} L ${f(x0 + w * 0.9)} ${f(y0 + hgt * 0.42)} Z" fill="#5d7387"/>`);
  const lc = o.licht ? '#fffbe0' : '#e8e8e0';
  s.add(`<rect x="${f(x0 + w * 0.05)}" y="${f(y0 + hgt * 0.55)}" width="${f(w * 0.2)}" height="${f(hgt * 0.1)}" fill="${lc}"/><rect x="${f(x0 + w * 0.75)}" y="${f(y0 + hgt * 0.55)}" width="${f(w * 0.2)}" height="${f(hgt * 0.1)}" fill="${lc}"/>`);
  if (o.licht) for (const xx of [x0 + w * 0.15, x0 + w * 0.85]) s.add(`<circle cx="${f(xx)}" cy="${f(y0 + hgt * 0.6)}" r="${f(w * 0.3)}" fill="#fff7c8" opacity=".35"/>`);
}
// bus of tram van achteren gezien, met zijkant (rechts of links, afhankelijk van de camera); lengte len
function bakAchter(s, X1, X2, Z, len, hoog, kleur, o = {}) {
  const zijX = X2 < s._cx ? X2 : (X1 > s._cx ? X1 : null);
  if (zijX != null) {
    zijvlak(s, zijX, Z, Z + len, 0.35, hoog, o.zij || kleur, 'stroke="#20242b" stroke-width="0.8"');
    const n = Math.floor(len / 2.2);
    for (let i = 0; i < n; i++) {
      const za = Z + 0.6 + i * 2.2, zb = za + 1.7;
      if (zb > Z + len - 0.3) break;
      zijvlak(s, zijX, za, zb, 1.3, hoog - 0.5, '#41586b');
    }
    if (o.deurZ) for (const dz of o.deurZ) zijvlak(s, zijX, Z + dz, Z + dz + 1.3, 0.35, hoog - 0.4, '#2a3540', 'stroke="#ddd" stroke-width="0.6"');
    // wielen
    for (const wz of [Z + 1.6, Z + len - 2.5]) {
      const c = P(s, zijX, 0.45, wz);
      s.add(`<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(0.18 * k(wz))}" ry="${f(0.45 * k(wz))}" fill="#15181d"/>`);
    }
  }
  frontvlak(s, X1, X2, 0.3, hoog, Z, kleur, 'stroke="#20242b" stroke-width="1"');
  frontvlak(s, X1 + 0.2, X2 - 0.2, 1.4, hoog - 0.35, Z, '#3b4a5a');
  const kk = k(Z);
  for (const [xa, side] of [[X1 + 0.15, 'L'], [X2 - 0.15, 'R']]) {
    const c = P(s, xa, 0.9, Z);
    s.add(`<rect x="${f(c[0] - 0.1 * kk)}" y="${f(c[1] - 0.12 * kk)}" width="${f(0.2 * kk)}" height="${f(0.24 * kk)}" fill="#a3161a"/>`);
    if (o.knip === 'W' || o.knip === side) knipper(s, c[0], c[1] - 0.32 * kk, Math.max(1.6, 0.09 * kk));
  }
}
// persoon (vooraan- of achteraanzicht), voet op (X, Z)
function persoon(s, X, Z, o = {}) {
  const lengte = o.l || 1.75, kk = k(Z), g = P(s, X, 0, Z);
  const sc = lengte * kk;
  const x = g[0], y = g[1];
  const jas = o.jas || '#3d5a8a', broek = o.broek || '#2a2f3a';
  const bw = sc * 0.25;
  s.add(`<rect x="${f(x - bw * 0.42)}" y="${f(y - sc * 0.47)}" width="${f(bw * 0.36)}" height="${f(sc * 0.47)}" fill="${broek}"/>`);
  s.add(`<rect x="${f(x + bw * 0.06)}" y="${f(y - sc * 0.47)}" width="${f(bw * 0.36)}" height="${f(sc * 0.47)}" fill="${broek}"/>`);
  s.add(`<rect x="${f(x - bw / 2)}" y="${f(y - sc * 0.84)}" width="${f(bw)}" height="${f(sc * 0.4)}" rx="${f(bw * 0.2)}" fill="${jas}"/>`);
  if (o.hesje) {
    s.add(`<rect x="${f(x - bw / 2)}" y="${f(y - sc * 0.82)}" width="${f(bw)}" height="${f(sc * 0.34)}" rx="${f(bw * 0.2)}" fill="#d9f20f"/>`);
    s.add(`<rect x="${f(x - bw / 2)}" y="${f(y - sc * 0.6)}" width="${f(bw)}" height="${f(sc * 0.035)}" fill="#c9cdd2"/>`);
  }
  if (o.tas) s.add(`<rect x="${f(x - bw * 0.45)}" y="${f(y - sc * 0.8)}" width="${f(bw * 0.9)}" height="${f(sc * 0.26)}" rx="${f(bw * 0.15)}" fill="${o.tas}"/>`);
  s.add(`<circle cx="${f(x)}" cy="${f(y - sc * 0.92)}" r="${f(sc * 0.075)}" fill="#e7b896"/>`);
  s.add(`<path d="M ${f(x - sc * 0.075)} ${f(y - sc * 0.93)} A ${f(sc * 0.075)} ${f(sc * 0.075)} 0 0 1 ${f(x + sc * 0.075)} ${f(y - sc * 0.93)} Z" fill="${o.haar || '#4a3426'}"/>`);
  if (o.armOp) { // rechterarm (vanuit de kijker links) omhoog met een ronde schijf
    const sx = x - bw * 0.5, sy = y - sc * 0.8;
    s.add(`<line x1="${f(sx)}" y1="${f(sy)}" x2="${f(sx - sc * 0.12)}" y2="${f(y - sc * 1.15)}" stroke="${o.hesje ? '#d9f20f' : jas}" stroke-width="${f(bw * 0.3)}" stroke-linecap="round"/>`);
    return { hand: [sx - sc * 0.12, y - sc * 1.15], sc };
  }
  return { sc };
}
// fietser van achteren gezien
function fietserAchter(s, X, Z, o = {}) {
  const kk = k(Z), g = P(s, X, 0, Z), x = g[0], y = g[1];
  const sc = 1.75 * kk;
  s.add(`<rect x="${f(x - 0.03 * kk)}" y="${f(y - 0.68 * kk)}" width="${f(0.06 * kk)}" height="${f(0.68 * kk)}" rx="${f(0.03 * kk)}" fill="#1b1d22"/>`);
  s.add(`<rect x="${f(x - 0.16 * kk)}" y="${f(y - 0.98 * kk)}" width="${f(0.32 * kk)}" height="${f(0.08 * kk)}" fill="#1b1d22"/>`);
  s.add(`<rect x="${f(x - 0.18 * kk)}" y="${f(y - 1.0 * kk)}" width="${f(0.36 * kk)}" height="${f(0.22 * kk)}" rx="${f(0.06 * kk)}" fill="${o.broek || '#263040'}"/>`);
  s.add(`<path d="M ${f(x - 0.22 * kk)} ${f(y - 0.82 * kk)} L ${f(x - 0.2 * kk)} ${f(y - 1.45 * kk)} L ${f(x + 0.2 * kk)} ${f(y - 1.45 * kk)} L ${f(x + 0.22 * kk)} ${f(y - 0.82 * kk)} Z" fill="${o.jas || '#c0392b'}"/>`);
  if (o.rugzak) s.add(`<rect x="${f(x - 0.15 * kk)}" y="${f(y - 1.4 * kk)}" width="${f(0.3 * kk)}" height="${f(0.35 * kk)}" rx="${f(0.06 * kk)}" fill="${o.rugzak}"/>`);
  s.add(`<circle cx="${f(x)}" cy="${f(y - 1.58 * kk)}" r="${f(0.12 * kk)}" fill="${o.helm || '#4a3426'}"/>`);
  if (o.helm) s.add(`<path d="M ${f(x - 0.14 * kk)} ${f(y - 1.58 * kk)} A ${f(0.14 * kk)} ${f(0.14 * kk)} 0 0 1 ${f(x + 0.14 * kk)} ${f(y - 1.58 * kk)} Z" fill="${o.helm}"/>`);
  s.add(`<rect x="${f(x - 0.07 * kk)}" y="${f(y - 0.62 * kk)}" width="${f(0.14 * kk)}" height="${f(0.06 * kk)}" fill="#d42020"/>`);
  if (o.plaat) s.add(`<rect x="${f(x - 0.1 * kk)}" y="${f(y - 0.55 * kk)}" width="${f(0.2 * kk)}" height="${f(0.12 * kk)}" fill="#f6d32d" stroke="#333" stroke-width="0.5"/>`);
  void sc;
}
// fietser schuin van achteren, groot en dichtbij: twee wielen, kader, stuur, trappende benen
function fietserDetail(s, X, Z, o = {}) {
  const kk = k(Z), r = 0.34;
  const jas = o.jas || '#f0b429', broek = o.broek || '#263040', helm = o.helm || '#d64545';
  const L = (a, b, col, w) => s.add(`<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${col}" stroke-width="${f(w * kk)}" stroke-linecap="round"/>`);
  // de fiets staat een klein beetje schuin (voorwiel iets meer naar links) zodat kader en wielen zichtbaar zijn
  const ZV = Z + 1.08, XV = X - 0.1;
  const achter = P(s, X, r, Z), voor = P(s, XV, r, ZV), kv = k(ZV);
  const trap = P(s, X - 0.08, 0.3, Z + 0.55), zadel = P(s, X - 0.02, 0.98, Z + 0.25), stuurM = P(s, XV + 0.02, 1.02, ZV - 0.12);
  // voorwiel
  s.add(`<ellipse cx="${f(voor[0])}" cy="${f(voor[1])}" rx="${f(r * kv * 0.42)}" ry="${f(r * kv)}" fill="none" stroke="#15171b" stroke-width="${f(0.05 * kv)}"/>`);
  L(voor, stuurM, '#1f6fbf', 0.035);
  // kader
  L(achter, trap, '#1f6fbf', 0.04); L(trap, zadel, '#1f6fbf', 0.04); L(zadel, stuurM, '#1f6fbf', 0.04); L(trap, stuurM, '#1f6fbf', 0.04); L(achter, zadel, '#1f6fbf', 0.03);
  // achterwiel met spatbord en rode reflector
  s.add(`<ellipse cx="${f(achter[0])}" cy="${f(achter[1])}" rx="${f(r * kk * 0.32)}" ry="${f(r * kk)}" fill="none" stroke="#15171b" stroke-width="${f(0.06 * kk)}"/>`);
  s.add(`<line x1="${f(achter[0])}" y1="${f(achter[1] - r * kk)}" x2="${f(achter[0])}" y2="${f(achter[1] + r * kk)}" stroke="#9aa1aa" stroke-width="${f(0.012 * kk)}"/>`);
  s.add(`<rect x="${f(achter[0] - 0.05 * kk)}" y="${f(achter[1] - 0.52 * kk)}" width="${f(0.1 * kk)}" height="${f(0.07 * kk)}" fill="#d42020"/>`);
  // stuur
  const sl = P(s, XV - 0.3, 1.05, ZV - 0.12), sr = P(s, XV + 0.3, 1.05, ZV - 0.12);
  L(sl, sr, '#1b1d22', 0.035);
  // benen: links trapper omhoog, rechts omlaag
  const heup = P(s, X - 0.02, 1.02, Z + 0.25);
  const kL = P(s, X - 0.2, 0.75, Z + 0.62), vL = P(s, X - 0.2, 0.45, Z + 0.62);
  const kR = P(s, X + 0.14, 0.6, Z + 0.45), vR = P(s, X + 0.14, 0.12, Z + 0.55);
  L([heup[0] - 0.08 * kk, heup[1]], kL, broek, 0.13); L(kL, vL, broek, 0.11);
  L([heup[0] + 0.08 * kk, heup[1]], kR, broek, 0.13); L(kR, vR, broek, 0.11);
  for (const v of [vL, vR]) s.add(`<rect x="${f(v[0] - 0.06 * kk)}" y="${f(v[1] - 0.03 * kk)}" width="${f(0.12 * kk)}" height="${f(0.07 * kk)}" rx="${f(0.02 * kk)}" fill="#1b1d22"/>`);
  // zitvlak en romp (licht voorovergebogen)
  const sch = P(s, X - 0.08, 1.48, Z + 0.55);
  s.add(`<rect x="${f(heup[0] - 0.19 * kk)}" y="${f(heup[1] - 0.12 * kk)}" width="${f(0.38 * kk)}" height="${f(0.2 * kk)}" rx="${f(0.07 * kk)}" fill="${broek}"/>`);
  s.add(`<path d="M ${f(heup[0] - 0.2 * kk)} ${f(heup[1] - 0.06 * kk)} L ${f(sch[0] - 0.22 * kk)} ${f(sch[1])} L ${f(sch[0] + 0.22 * kk)} ${f(sch[1])} L ${f(heup[0] + 0.2 * kk)} ${f(heup[1] - 0.06 * kk)} Z" fill="${jas}" stroke="#7a5a10" stroke-width="${f(0.01 * kk)}"/>`);
  // armen naar het stuur
  L([sch[0] - 0.19 * kk, sch[1] + 0.05 * kk], sl, jas, 0.08); L([sch[0] + 0.19 * kk, sch[1] + 0.05 * kk], sr, jas, 0.08);
  // kleine gele nummerplaat (speed pedelec) boven het achterwiel, onleesbaar
  if (o.plaat) s.add(`<rect x="${f(achter[0] - 0.09 * kk)}" y="${f(achter[1] - 0.34 * kk)}" width="${f(0.18 * kk)}" height="${f(0.12 * kk)}" fill="#f6d32d" stroke="#333" stroke-width="${f(0.01 * kk)}"/>`);
  // hoofd met helm
  const hd = P(s, X - 0.09, 1.66, Z + 0.62), kh = k(Z + 0.62);
  s.add(`<circle cx="${f(hd[0])}" cy="${f(hd[1])}" r="${f(0.12 * kh)}" fill="#4a3426"/>`);
  s.add(`<path d="M ${f(hd[0] - 0.14 * kh)} ${f(hd[1] + 0.01 * kh)} A ${f(0.14 * kh)} ${f(0.14 * kh)} 0 0 1 ${f(hd[0] + 0.14 * kh)} ${f(hd[1] + 0.01 * kh)} Z" fill="${helm}"/>`);
}
// fiets in zijaanzicht (voor wie de fiets aan de hand leidt), voorwiel richting dir (-1 = links)
function fietsZij(s, X, Z, dir = -1) {
  const kk = k(Z), g = P(s, X, 0, Z), x = g[0], y = g[1], r = 0.34 * kk, d = 0.55 * kk;
  const w1 = x + dir * d, w2 = x - dir * d;
  s.add(`<g fill="none" stroke="#1b1d22" stroke-width="${f(0.05 * kk)}"><circle cx="${f(w1)}" cy="${f(y - r)}" r="${f(r)}"/><circle cx="${f(w2)}" cy="${f(y - r)}" r="${f(r)}"/>`
    + `<path d="M ${f(w2)} ${f(y - r)} L ${f(x)} ${f(y - r)} L ${f(x + dir * 0.35 * kk)} ${f(y - 0.85 * kk)} L ${f(x - dir * 0.1 * kk)} ${f(y - 0.85 * kk)} Z" stroke="#1f6fbf"/>`
    + `<line x1="${f(x + dir * 0.35 * kk)}" y1="${f(y - 0.85 * kk)}" x2="${f(w1)}" y2="${f(y - r)}" stroke="#1f6fbf"/>`
    + `<line x1="${f(x + dir * 0.35 * kk)}" y1="${f(y - 0.85 * kk)}" x2="${f(x + dir * 0.3 * kk)}" y2="${f(y - 1.05 * kk)}"/>`
    + `<line x1="${f(x - dir * 0.1 * kk)}" y1="${f(y - 0.85 * kk)}" x2="${f(x - dir * 0.12 * kk)}" y2="${f(y - 0.95 * kk)}"/></g>`);
  return [x + dir * 0.3 * kk, y - 1.05 * kk];
}
// dashboard, stuur en stijlen
function cockpit(s, o = {}) {
  const d = o.donker ? '#0b0d11' : '#1c2028';
  // stijlen en dak
  s.add(`<polygon points="0,0 800,0 800,14 0,14" fill="${d}"/>`);
  s.add(`<polygon points="0,0 52,0 0,${o.stijl || 300}" fill="${d}"/>`);
  s.add(`<polygon points="800,0 748,0 800,${o.stijl || 300}" fill="${d}"/>`);
  // binnenspiegel
  if (o.spiegel !== false) {
    s.add(`<rect x="396" y="12" width="8" height="22" fill="${d}"/>`);
    s.add(`<rect x="330" y="30" width="140" height="44" rx="12" fill="${d}"/><rect x="336" y="35" width="128" height="34" rx="9" fill="${o.spiegelKleur || '#6c7e8f'}"/>`);
  }
  // dashboard
  s.add(`<path d="M 0 600 L 0 492 Q 400 452 800 492 L 800 600 Z" fill="${d}"/>`);
  s.add(`<path d="M 0 492 Q 400 452 800 492" fill="none" stroke="#3a404b" stroke-width="3"/>`);
  // stuur
  s.add(`<circle cx="250" cy="650" r="150" fill="none" stroke="#0e1014" stroke-width="26"/>`);
  s.add(`<circle cx="250" cy="650" r="150" fill="none" stroke="#2d323b" stroke-width="3"/>`);
  // tellers
  if (o.teller !== false) {
    s.add(`<rect x="190" y="512" width="120" height="44" rx="20" fill="#0f1217" stroke="#2c323c" stroke-width="2"/>`);
    s.add(`<text x="250" y="543" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="700" fill="#d8e6f3">${o.snelheid == null ? '' : o.snelheid}</text>`);
  }
  if (o.scherm) {
    s.add(`<rect x="470" y="505" width="150" height="62" rx="8" fill="#0f1217" stroke="#2c323c" stroke-width="2"/>`);
    s.add(o.scherm);
  }
}
// regen op de voorruit
function regen(s, n = 260, seed = 7) {
  let r = seed;
  const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  let g = '<g stroke="#e6eef6" stroke-linecap="round" opacity=".55">';
  for (let i = 0; i < n; i++) {
    const x = rnd() * 800, y = rnd() * 470, l = 6 + rnd() * 12;
    g += `<line x1="${f(x)}" y1="${f(y)}" x2="${f(x - l * 0.25)}" y2="${f(y + l)}" stroke-width="${f(0.8 + rnd() * 1.2)}"/>`;
  }
  g += '</g><g fill="#dfe8f0" opacity=".35">';
  for (let i = 0; i < 90; i++) g += `<circle cx="${f(rnd() * 800)}" cy="${f(rnd() * 470)}" r="${f(1 + rnd() * 2.5)}"/>`;
  s.add(g + '</g>');
}


// tram van voren gezien; X1..X2 = breedte, Z = afstand van de voorkant, len = zichtbare lengte
function tramVoor(s, X1, X2, Z, len, hoog) {
  const zijX = X2 < s._cx ? X2 : (X1 > s._cx ? X1 : null);
  if (zijX != null) {
    zijvlak(s, zijX, Z, Z + len, 0.35, hoog, '#e4e6ea', 'stroke="#20242b" stroke-width="0.8"');
    for (let za = Z + 1.2; za + 1.6 < Z + len - 0.3; za += 2.2) zijvlak(s, zijX, za, za + 1.6, 1.25, hoog - 0.55, '#41586b');
    for (const dz of [3.4, 11.5]) zijvlak(s, zijX, Z + dz, Z + dz + 1.3, 0.35, hoog - 0.45, '#2a3540', 'stroke="#ddd" stroke-width="0.6"');
    zijvlak(s, zijX, Z, Z + len, 0.75, 1.0, '#f6d32d');
    for (const wz of [Z + 1.8, Z + 8, Z + len - 2.5]) {
      const c = P(s, zijX, 0.4, wz);
      s.add(`<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(0.08 * k(wz))}" ry="${f(0.3 * k(wz))}" fill="#15181d"/>`);
    }
  }
  // dak en stroomafnemer
  const kk = k(Z);
  const mid = (X1 + X2) / 2;
  const d1 = P(s, mid - 0.5, hoog + 0.1, Z + 4), d2 = P(s, mid + 0.5, hoog + 0.1, Z + 4), top = P(s, mid, 5.6, Z + 4);
  s.add(`<polyline points="${f(d1[0])},${f(d1[1])} ${f(top[0])},${f(top[1])} ${f(d2[0])},${f(d2[1])}" fill="none" stroke="#2c3036" stroke-width="${f(0.05 * k(Z + 4))}"/>`);
  s.add(`<rect x="${f(top[0] - 0.5 * k(Z + 4))}" y="${f(top[1] - 0.04 * k(Z + 4))}" width="${f(k(Z + 4))}" height="${f(0.08 * k(Z + 4))}" fill="#2c3036"/>`);
  // voorkant
  frontvlak(s, X1, X2, 0.3, hoog, Z, '#eceef1', 'stroke="#20242b" stroke-width="1"');
  frontvlak(s, X1 + 0.15, X2 - 0.15, 1.25, hoog - 0.45, Z, '#2f3f4f');
  frontvlak(s, X1 + 0.35, X2 - 0.35, hoog - 0.4, hoog - 0.1, Z, '#14181e'); // lijnaanduiding (leeg)
  frontvlak(s, X1, X2, 0.75, 1.0, Z, '#f6d32d');
  for (const xa of [X1 + 0.35, X2 - 0.35]) {
    const c = P(s, xa, 0.6, Z);
    s.add(`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(0.12 * kk)}" fill="#fffbe0" stroke="#9aa1aa" stroke-width="0.8"/>`);
    s.add(`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(0.32 * kk)}" fill="#fff7c8" opacity=".35"/>`);
  }
  // ruitenwisser
  const w1 = P(s, mid - 0.2, 1.3, Z), w2 = P(s, mid - 0.8, 2.2, Z);
  s.add(`<line x1="${f(w1[0])}" y1="${f(w1[1])}" x2="${f(w2[0])}" y2="${f(w2[1])}" stroke="#111" stroke-width="${f(Math.max(1, 0.04 * kk))}"/>`);
}

// =====================================================================
// Eigen hulpen voor tram en bus (zicht door de voorruit)
// =====================================================================
function scene(naam, titel, desc, meta, draw) {
  const s = new Svg('schema-ex-ov-' + naam, titel, desc, { w: W, h: H, bg: 'none' });
  draw(s);
  return done(s, meta);
}
// tramsporen langs de weg: spoor met middellijn Xc (spoorbreedte 1,435 m)
function sporen(s, Xc, Z1, Z2, o = {}) {
  const col = o.col || '#9aa1aa';
  for (const X of [Xc - 0.72, Xc + 0.72]) {
    grond(s, X - 0.07, X + 0.07, Z1, Z2, o.groef || '#3c4047');
    grond(s, X - 0.035, X + 0.035, Z1, Z2, col);
  }
}
// tramsporen dwars over de weg op diepte Zc, van X1 tot X2
function sporenDwars(s, Zc, X1, X2, o = {}) {
  const col = o.col || '#9aa1aa';
  for (const Z of [Zc - 0.72, Zc + 0.72]) {
    grond(s, X1, X2, Z - 0.07, Z + 0.07, o.groef || '#3c4047');
    grond(s, X1, X2, Z - 0.035, Z + 0.035, col);
  }
}
// palen met bovenleiding (dwarsdraad tussen palen op XL en XR, rijdraad boven elk spoor)
function bovenleiding(s, XL, XR, zs, sporenX, o = {}) {
  const hp = o.h || 6.8;
  for (const z of zs) {
    for (const X of [XL, XR]) {
      if (X == null) continue;
      const g = P(s, X, 0, z), t = P(s, X, hp, z);
      s.add(`<rect x="${f(g[0] - 0.08 * k(z))}" y="${f(t[1])}" width="${f(0.16 * k(z))}" height="${f(g[1] - t[1])}" fill="#6f7680"/>`);
    }
    const a = P(s, XL == null ? Math.min(...sporenX) - 1 : XL, hp - 0.4, z), b = P(s, XR == null ? Math.max(...sporenX) + 1 : XR, hp - 0.4, z);
    s.add(`<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="#3a3f46" stroke-width="${f(Math.max(0.6, 0.03 * k(z)))}"/>`);
  }
  for (const X of sporenX) {
    const ra = P(s, X, 5.6, Math.max(4, zs[0] - 8)), rb = P(s, X, 5.6, 300);
    s.add(`<line x1="${f(ra[0])}" y1="${f(ra[1])}" x2="${f(rb[0])}" y2="${f(rb[1])}" stroke="#2c3036" stroke-width="1.4"/>`);
  }
}
// tram van achteren gezien (wit met gele band, stroomafnemer)
function tramAchter(s, X1, X2, Z, len, o = {}) {
  const hoog = 3.3;
  bakAchter(s, X1, X2, Z, len, hoog, '#eceef1', { zij: '#e4e6ea', deurZ: o.deurZ || [3, 11, 19], knip: o.knip });
  const zijX = X2 < s._cx ? X2 : (X1 > s._cx ? X1 : null);
  if (zijX != null) zijvlak(s, zijX, Z, Z + len, 0.75, 1.0, '#f6d32d');
  frontvlak(s, X1, X2, 0.75, 1.0, Z, '#f6d32d');
  const mid = (X1 + X2) / 2, zz = Z + 5;
  const d1 = P(s, mid - 0.5, hoog + 0.05, zz), d2 = P(s, mid + 0.5, hoog + 0.05, zz), top = P(s, mid, 5.6, zz + 1);
  s.add(`<polyline points="${f(d1[0])},${f(d1[1])} ${f(top[0])},${f(top[1])} ${f(d2[0])},${f(d2[1])}" fill="none" stroke="#2c3036" stroke-width="${f(Math.max(1, 0.05 * k(zz)))}"/>`);
  if (o.rem) for (const xa of [X1 + 0.35, X2 - 0.35]) { const c = P(s, xa, 0.6, Z); s.add(`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(0.12 * k(Z))}" fill="#ff2020"/><circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(0.3 * k(Z))}" fill="#ff3030" opacity=".3"/>`); }
}
// lijnbus van achteren
function busAchter(s, X1, X2, Z, o = {}) {
  bakAchter(s, X1, X2, Z, o.len || 12, 3.1, o.kleur || '#f2f2ee', { knip: o.knip, zij: o.zij || '#e8e8e2', deurZ: o.deurZ });
  frontvlak(s, X1, X2, 0.9, 1.2, Z, o.band || '#f6d32d');
  const zijX = X2 < s._cx ? X2 : (X1 > s._cx ? X1 : null);
  if (zijX != null) zijvlak(s, zijX, Z, Z + (o.len || 12), 0.9, 1.2, o.band || '#f6d32d');
}
// haltepaal met geel bordje en bussymbool
function haltepaal(s, X, Z, o = {}) {
  const g = P(s, X, 0, Z), t = P(s, X, 2.8, Z), kk = k(Z);
  s.add(`<rect x="${f(g[0] - 0.05 * kk)}" y="${f(t[1])}" width="${f(0.1 * kk)}" height="${f(g[1] - t[1])}" fill="#8d949e"/><rect x="${f(g[0] - 0.3 * kk)}" y="${f(t[1])}" width="${f(0.6 * kk)}" height="${f(0.6 * kk)}" rx="${f(0.05 * kk)}" fill="${o.kleur || '#f6d32d'}" stroke="#333" stroke-width="0.6"/>`);
  const sym = o.tram
    ? `<rect x="-14" y="-9" width="28" height="14" rx="3" fill="#222"/><line x1="0" y1="-9" x2="0" y2="-15" stroke="#222" stroke-width="2"/><line x1="-6" y1="-15" x2="6" y2="-15" stroke="#222" stroke-width="2"/><circle cx="-8" cy="7" r="2.5" fill="#222"/><circle cx="8" cy="7" r="2.5" fill="#222"/>`
    : `<rect x="-12" y="-8" width="24" height="14" rx="3" fill="#222"/><circle cx="-7" cy="7" r="2.5" fill="#222"/><circle cx="7" cy="7" r="2.5" fill="#222"/>`;
  s.add(`<g transform="translate(${f(g[0])} ${f(t[1] + 0.32 * kk)}) scale(${f(kk / 60)})">${sym}</g>`);
}
// verkeerslicht op paal (rond licht, driekleurig). toestand: 'r', 'o', 'g', 'uit'
function licht(s, X, Z, toestand, o = {}) {
  const kk = k(Z), g = P(s, X, 0, Z), hp = o.h || 2.6;
  const top = P(s, X, hp + 1.0, Z)[1];
  s.add(`<rect x="${f(g[0] - 0.05 * kk)}" y="${f(top + 0.5 * kk)}" width="${f(0.1 * kk)}" height="${f(g[1] - top - 0.5 * kk)}" fill="#59606b"/>`);
  const bw = 0.34 * kk, bh = 1.0 * kk, x = g[0];
  s.add(`<rect x="${f(x - bw / 2)}" y="${f(top)}" width="${f(bw)}" height="${f(bh)}" rx="${f(0.05 * kk)}" fill="#1e2228" stroke="#f2c230" stroke-width="${f(Math.max(1, 0.03 * kk))}"/>`);
  const r = 0.11 * kk;
  [['r', 0.18, '#ff3b30', '#3a1414'], ['o', 0.5, '#ffae1a', '#3a2a10'], ['g', 0.82, '#3dff7a', '#10301c']].forEach(([c, p, on, off]) => {
    const aan = toestand === c, cy = top + p * kk;
    if (aan) s.add(`<circle cx="${f(x)}" cy="${f(cy)}" r="${f(r * 2.3)}" fill="${on}" opacity=".3"/>`);
    s.add(`<circle cx="${f(x)}" cy="${f(cy)}" r="${f(r)}" fill="${aan ? on : off}" stroke="#000" stroke-width="0.6"/>`);
  });
  return { x, top, bw, kk };
}
// licht voor tram en bus: witte tekens op zwarte achtergrond
function tramlicht(s, X, Z, teken, o = {}) {
  const kk = k(Z) * (o.s || 1), g = P(s, X, 0, Z), hp = o.h || 2.6;
  const top = P(s, X, hp + 1.0, Z)[1];
  s.add(`<rect x="${f(g[0] - 0.05 * kk)}" y="${f(top + 0.5 * kk)}" width="${f(0.1 * kk)}" height="${f(g[1] - top - 0.5 * kk)}" fill="#59606b"/>`);
  const bw = 0.34 * kk, bh = 1.0 * kk, x = g[0], r = 0.11 * kk;
  s.add(`<rect x="${f(x - bw / 2)}" y="${f(top)}" width="${f(bw)}" height="${f(bh)}" rx="${f(0.05 * kk)}" fill="#111316" stroke="#f2c230" stroke-width="${f(Math.max(1, 0.03 * kk))}"/>`);
  [0.18, 0.5, 0.82].forEach((p) => s.add(`<circle cx="${f(x)}" cy="${f(top + p * kk)}" r="${f(r)}" fill="#050608"/>`));
  const cy = top + 0.18 * kk;
  s.add(`<circle cx="${f(x)}" cy="${f(cy)}" r="${f(r * 2)}" fill="#ffffff" opacity=".18"/>`);
  if (teken === 'horizontaal') s.add(`<rect x="${f(x - r * 0.85)}" y="${f(cy - r * 0.2)}" width="${f(r * 1.7)}" height="${f(r * 0.4)}" fill="#fff"/>`);
  if (teken === 'verticaal') s.add(`<rect x="${f(x - r * 0.2)}" y="${f(cy - r * 0.85)}" width="${f(r * 0.4)}" height="${f(r * 1.7)}" fill="#fff"/>`);
}
// knipperende groene pijl op het dashboard (richtingaanwijzer)
function pijlDash(s, dir) {
  const x = dir === 'L' ? 150 : 350, y = 520, d = dir === 'L' ? 1 : -1;
  s.add(`<circle cx="${x}" cy="${y}" r="18" fill="#3dff7a" opacity=".25"/>`);
  s.add(`<path d="M ${x + d * 12} ${y - 6} L ${x - d * 2} ${y - 6} L ${x - d * 2} ${y - 13} L ${x - d * 14} ${y} L ${x - d * 2} ${y + 13} L ${x - d * 2} ${y + 6} L ${x + d * 12} ${y + 6} Z" fill="#3dff7a"/>`);
}
// mist: witte waas die naar de horizon toe dikker wordt
function mist(s, hor) {
  const id = s.uid('mist');
  s.defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4e7ea" stop-opacity=".9"/><stop offset="${f(hor / 600)}" stop-color="#e4e7ea" stop-opacity=".85"/><stop offset="${f((hor + 120) / 600)}" stop-color="#e4e7ea" stop-opacity=".35"/><stop offset="1" stop-color="#e4e7ea" stop-opacity="0"/></linearGradient>`);
  s.add(`<rect x="0" y="0" width="800" height="600" fill="url(#${id})"/>`);
}
// lantaarnpaal
function lantaarn(s, X, Z, aan) {
  const g = P(s, X, 0, Z), t = P(s, X, 5.5, Z), kk = k(Z);
  s.add(`<rect x="${f(g[0] - 0.05 * kk)}" y="${f(t[1])}" width="${f(0.1 * kk)}" height="${f(g[1] - t[1])}" fill="#4d535c"/>`);
  if (aan) s.add(`<circle cx="${f(t[0])}" cy="${f(t[1])}" r="${f(0.55 * kk)}" fill="#ffe9a8" opacity=".35"/>`);
  s.add(`<circle cx="${f(t[0])}" cy="${f(t[1])}" r="${f(0.25 * kk)}" fill="${aan ? '#fff3c0' : '#c9ccd1'}"/>`);
}
// achterlicht-gloed van een tegenligger bij nacht: koplampen
function tramZij(s, Xfront, Z, dir, o = {}) {
  // tram in zijaanzicht op diepte Z (dwars over de weg), neus op Xfront, rijdt naar dir ('R' = naar rechts)
  const d = dir === 'R' ? 1 : -1, L = 26, Hh = 3.3;
  const M = (x, y) => P(s, Xfront - d * x, y, Z);
  const pp = (arr) => arr.map(([x, y]) => M(x, y)).map((q) => `${f(q[0])},${f(q[1])}`).join(' ');
  s.add(`<polygon points="${pp([[0.1, 0.35], [0, 1.1], [0.35, Hh], [L, Hh], [L, 0.35]])}" fill="#eceef0" stroke="#1c2230" stroke-width="1.2"/>`);
  s.add(`<polygon points="${pp([[0.12, 1.3], [0.45, Hh - 0.25], [1.6, Hh - 0.25], [1.6, 1.3]])}" fill="#2b3a4a"/>`);
  for (let x = 2.2; x < L - 1; x += 2.3) s.add(`<polygon points="${pp([[x, 1.35], [x + 1.6, 1.35], [x + 1.6, Hh - 0.35], [x, Hh - 0.35]])}" fill="${o.nacht ? '#e9d98a' : '#3a4a5c'}"/>`);
  s.add(`<polygon points="${pp([[0.05, 0.45], [L, 0.45], [L, 0.95], [0.05, 0.95]])}" fill="#f6d32d"/>`);
  const p1 = M(5, Hh), p2 = M(7, Hh + 2.5);
  const p3 = M(9, Hh); s.add(`<polyline points="${f(p1[0])},${f(p1[1])} ${f(p2[0])},${f(p2[1])} ${f(p3[0])},${f(p3[1])}" fill="none" stroke="${o.nacht ? '#9aa1aa' : '#333'}" stroke-width="${f(Math.max(1.2, 0.08 * k(Z)))}"/>`);
  const hl = M(0.1, 0.75);
  s.add(`<circle cx="${f(hl[0])}" cy="${f(hl[1])}" r="${f(0.12 * k(Z))}" fill="#fff6c8"/><circle cx="${f(hl[0] + d * 0.6 * k(Z))}" cy="${f(hl[1])}" r="${f(0.9 * k(Z))}" fill="#fff6c8" opacity="${o.nacht ? 0.45 : 0.3}"/>`);
  for (let x = 2; x < L; x += 7) for (const xx of [x, x + 1.8]) { const c = M(xx, 0.3); s.add(`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(0.3 * k(Z))}" fill="#16181c"/>`); }
}
// bord voor schoolvervoer (oranjegeel vierkant met twee kinderen) tussen twee schermpunten a (linksboven) en b (rechtsonder)
function schoolbord(s, a, b) {
  s.add(`<rect x="${f(a[0])}" y="${f(a[1])}" width="${f(b[0] - a[0])}" height="${f(b[1] - a[1])}" fill="#f6a800" stroke="#111" stroke-width="1.4"/>`);
  const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, u = (b[0] - a[0]) / 10;
  s.add(`<g fill="#111"><circle cx="${f(cx - 1.8 * u)}" cy="${f(cy - 2.4 * u)}" r="${f(0.8 * u)}"/><rect x="${f(cx - 2.6 * u)}" y="${f(cy - 1.5 * u)}" width="${f(1.6 * u)}" height="${f(3.6 * u)}" rx="${f(0.4 * u)}"/><circle cx="${f(cx + 1.6 * u)}" cy="${f(cy - 1.8 * u)}" r="${f(0.7 * u)}"/><rect x="${f(cx + 0.9 * u)}" y="${f(cy - 1.0 * u)}" width="${f(1.4 * u)}" height="${f(3.1 * u)}" rx="${f(0.4 * u)}"/></g>`);
}
// voorkant van een bus die naar je toe gericht staat (stilstaand), met zijkant
function busVoor(s, X1, X2, Z, len, o = {}) {
  const hoog = 3.1, kk = k(Z);
  const zijX = X2 < s._cx ? X2 : (X1 > s._cx ? X1 : null);
  if (zijX != null) {
    zijvlak(s, zijX, Z, Z + len, 0.35, hoog, o.zij || '#e8e8e2', 'stroke="#20242b" stroke-width="0.8"');
    for (let za = Z + 1.2; za + 1.7 < Z + len - 0.3; za += 2.2) zijvlak(s, zijX, za, za + 1.7, 1.3, hoog - 0.5, o.nacht ? '#d9c98a' : '#41586b');
    for (const wz of [Z + 1.8, Z + len - 2.5]) { const c = P(s, zijX, 0.45, wz); s.add(`<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(0.16 * k(wz))}" ry="${f(0.45 * k(wz))}" fill="#15181d"/>`); }
  }
  frontvlak(s, X1, X2, 0.3, hoog, Z, o.kleur || '#f2f2ee', 'stroke="#20242b" stroke-width="1"');
  frontvlak(s, X1 + 0.15, X2 - 0.15, 1.25, hoog - 0.3, Z, '#2f3f4f');
  for (const [xa, side] of [[X1 + 0.3, 'L'], [X2 - 0.3, 'R']]) {
    const c = P(s, xa, 0.65, Z);
    s.add(`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(0.13 * kk)}" fill="#fffbe0" stroke="#9aa1aa" stroke-width="0.8"/>`);
    if (o.nacht) s.add(`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(0.5 * kk)}" fill="#fff7c8" opacity=".35"/>`);
    if (o.knip) knipper(s, c[0] + (side === 'L' ? -1 : 1) * 0.02 * kk, c[1] - 0.28 * kk, Math.max(1.6, 0.09 * kk));
  }
  return { zijX };
}

// =====================================================================
// Schuin bovenaanzicht (gekopieerd uit examen-voorrang.js)
// =====================================================================
const KLEUR = { rood: '#c8322f', blauw: '#2a5db0', grijs: '#8f98a3', wit: '#eef0f2', zwart: '#24272c', groen: '#2f7d4f', geel: '#e2b021', zilver: '#b9c0c8' };
const cirkel = (cx, cz, r, n = 96) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((2 * Math.PI * i) / n), cz + r * Math.sin((2 * Math.PI * i) / n)]);
function camera(o = {}) {
  const HH = o.h || 31, Z0 = o.z0 == null ? -9 : o.z0, A = o.a || Math.atan2(31, 39), FF = o.f || 640;
  const Q = (X, Y, Z) => {
    const dy = Y - HH, dz = Z - Z0;
    const depth = -dy * Math.sin(A) + dz * Math.cos(A), up = dy * Math.cos(A) + dz * Math.sin(A);
    return [W / 2 + (FF * X) / depth, H / 2 - (FF * up) / depth, depth];
  };
  return { Q, pos: [0, HH, Z0], FF };
}
function gPoly(s, cam, arr, col, extra = '') {
  s.add(`<polygon points="${arr.map(([X, Z]) => cam.Q(X, 0, Z)).map(([x, y]) => `${f(x)},${f(y)}`).join(' ')}" fill="${col}" ${extra}/>`);
}
function gRect(s, cam, x1, x2, z1, z2, col, extra = '') { gPoly(s, cam, [[x1, z1], [x2, z1], [x2, z2], [x1, z2]], col, extra); }
function gRing(s, cam, cx, cz, ro, ri, col) {
  const d = (r) => 'M ' + cirkel(cx, cz, r).map(([X, Z]) => cam.Q(X, 0, Z)).map(([x, y]) => `${f(x)} ${f(y)}`).join(' L ') + ' Z';
  s.add(`<path d="${d(ro)} ${ri > 0 ? d(ri) : ''}" fill="${col}" fill-rule="evenodd"/>`);
}
function oBox(cam, cx, cz, L, Wd, ang, y0, y1, kl) {
  const a = (ang * Math.PI) / 180, ux = Math.cos(a), uz = Math.sin(a), vx = -uz, vz = ux;
  const c = (l, w, y) => [cx + ux * l + vx * w, y, cz + uz * l + vz * w];
  const ring4 = [c(L / 2, Wd / 2, 0), c(L / 2, -Wd / 2, 0), c(-L / 2, -Wd / 2, 0), c(-L / 2, Wd / 2, 0)];
  const faces = [{ pts: ring4.map(([X, , Z]) => [X, y1, Z]), col: kl.top, n: [0, 1, 0] }];
  for (let i = 0; i < 4; i++) {
    const A1 = ring4[i], B1 = ring4[(i + 1) % 4];
    const n = [(A1[2] - B1[2]), 0, -(A1[0] - B1[0])];
    const mid = [(A1[0] + B1[0]) / 2, (y0 + y1) / 2, (A1[2] + B1[2]) / 2];
    const nn = (mid[0] - cx) * n[0] + (mid[2] - cz) * n[2] < 0 ? n.map((v) => -v) : n;
    faces.push({ pts: [[A1[0], y0, A1[2]], [B1[0], y0, B1[2]], [B1[0], y1, B1[2]], [A1[0], y1, A1[2]]], col: i === 0 ? (kl.front || kl.side) : (i === 2 ? (kl.back || kl.side) : kl.side), n: nn, mid });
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
  const col = KLEUR[kleur] || kleur, a = (ang * Math.PI) / 180;
  const q0 = cam.Q(cx, 0, cz);
  s.add(`<ellipse cx="${f(q0[0])}" cy="${f(q0[1])}" rx="${f(cam.FF * 2.3 / q0[2])}" ry="${f(cam.FF * 1.3 / q0[2])}" fill="#000" opacity=".22"/>`);
  drawFaces(s, cam, oBox(cam, cx, cz, 4.3, 1.8, ang, 0.25, 0.95, { top: col, side: col, front: col, back: col }));
  const ox = cx - Math.cos(a) * 0.25, oz = cz - Math.sin(a) * 0.25;
  drawFaces(s, cam, oBox(cam, ox, oz, 2.2, 1.6, ang, 0.95, 1.45, { top: col, side: '#2b3a4a', front: '#2b3a4a', back: '#2b3a4a' }));
  const Pt = (l, w, y) => cam.Q(cx + Math.cos(a) * l - Math.sin(a) * w, y, cz + Math.sin(a) * l + Math.cos(a) * w);
  [0.6, -0.6].forEach((w) => { const [x, y] = Pt(2.16, w, 0.7); s.circle(x, y, 2.2, '#fff3b0'); });
  if (o.knip) { // w > 0 = linkerkant van de bestuurder
    const w = o.knip === 'L' ? 0.75 : -0.75;
    for (const l of [2.1, -2.1]) { const [x, y] = Pt(l, w, 0.8); s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="7" fill="#ffb020" opacity=".35"/><circle cx="${f(x)}" cy="${f(y)}" r="3" fill="#ffa000" stroke="#fff3c4" stroke-width="1"/>`); }
  }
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
function huisBlok(s, cam, x1, x2, z1, z2, h, col, dak = '#7a4a38') {
  drawFaces(s, cam, oBox(cam, (x1 + x2) / 2, (z1 + z2) / 2, x2 - x1, z2 - z1, 0, 0, h, { top: dak, side: col, front: col, back: col }), '#00000055');
}
// tramstel van bovenaf: kast met gele band en dak; ang 90 = rijdt naar +Z
function tram3(s, cam, cx, cz, ang, L = 22, o = {}) {
  drawFaces(s, cam, oBox(cam, cx, cz, L, 2.4, ang, 0.3, 0.95, { top: '#f6d32d', side: '#f6d32d', front: '#f6d32d', back: '#f6d32d' }));
  drawFaces(s, cam, oBox(cam, cx, cz, L, 2.4, ang, 0.95, 3.3, { top: '#d9dde2', side: '#e8eaee', front: '#2f3f4f', back: '#2f3f4f' }));
  const a = (ang * Math.PI) / 180;
  const Pt = (l, w, y) => cam.Q(cx + Math.cos(a) * l - Math.sin(a) * w, y, cz + Math.sin(a) * l + Math.cos(a) * w);
  if (o.ramen) { const w = o.ramen === 'L' ? 1.2 : -1.2; for (let l = -L / 2 + 0.8; l < L / 2 - 2.2; l += 2.3) { const q = [Pt(l, w, 1.35), Pt(l + 1.6, w, 1.35), Pt(l + 1.6, w, 2.9), Pt(l, w, 2.9)]; s.add(`<polygon points="${q.map(([x, y]) => `${f(x)},${f(y)}`).join(' ')}" fill="#41586b"/>`); }
    const q = [Pt(L / 2 - 0.1, w, 1.3), Pt(L / 2 - 1.8, w, 1.3), Pt(L / 2 - 1.8, w, 3.0), Pt(L / 2 - 0.1, w, 3.0)]; s.add(`<polygon points="${q.map(([x, y]) => `${f(x)},${f(y)}`).join(' ')}" fill="#2b3a4a"/>`); }
  const p1 = Pt(L / 2 - 6, 0, 3.3), p2 = Pt(L / 2 - 5, 0, 4.6);
  s.line(p1[0], p1[1], p2[0], p2[1], '#2c3036', 2);
  [0.8, -0.8].forEach((w) => { const [x, y] = Pt(L / 2 + 0.02, w, 0.7); s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="3.2" fill="#fff6c8"/>`); });
}
function bus3(s, cam, cx, cz, ang, o = {}) {
  const L = 12;
  drawFaces(s, cam, oBox(cam, cx, cz, L, 2.55, ang, 0.3, 1.2, { top: '#f6d32d', side: '#f6d32d', front: '#f6d32d', back: '#f6d32d' }));
  drawFaces(s, cam, oBox(cam, cx, cz, L, 2.55, ang, 1.2, 3.1, { top: '#e3e5e8', side: '#f2f2ee', front: '#2f3f4f', back: '#c9ccd1' }));
  const a = (ang * Math.PI) / 180;
  const Pt = (l, w, y) => cam.Q(cx + Math.cos(a) * l - Math.sin(a) * w, y, cz + Math.sin(a) * l + Math.cos(a) * w);
  [0.9, -0.9].forEach((w) => { const [x, y] = Pt(L / 2 + 0.02, w, 0.7); s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="3.2" fill="#fff6c8"/>`); });
}
function rails3(s, cam, Xc, z1, z2) {
  for (const X of [Xc - 0.72, Xc + 0.72]) gRect(s, cam, X - 0.06, X + 0.06, z1, z2, '#a8aeb6');
}

// =====================================================================
// 01. Rotonde met een tram die de rotonde oversteekt (schuin van bovenaf)
(function () {
  const s = new Svg('schema-ex-ov-rotonde-tram', 'Een rotonde met tramsporen, schuin van bovenaf',
    'Schuin bovenaanzicht van een rotonde met twee toegangswegen links en rechts. Op die toegangswegen staan driehoekige borden met een rode rand en de punt naar beneden. Van onder naar boven loopt een grasbedding met twee tramsporen dwars over de rotonde en over het middeneiland. De rode auto rijdt op de rotonde, tegen de wijzers van de klok in, en nadert de sporen achteraan in beeld. Achteraan komt een tram over de grasbedding naar de rotonde toe; hij wil de rotonde oversteken. Er zijn geen verkeerslichten en geen slagbomen.',
    { w: W, h: H, bg: '#8db26a' });
  const cam = camera({ h: 27, z0: -4, a: Math.atan2(27, 34) });
  const Cz = 30, RO = 13, RI = 5.5, weg = '#5b6069';
  // toegangswegen links en rechts
  gRect(s, cam, -70, -8, Cz - 5.5, Cz + 5.5, '#c2c0b8'); gRect(s, cam, -70, -8, Cz - 3.5, Cz + 3.5, weg);
  gRect(s, cam, 8, 70, Cz - 5.5, Cz + 5.5, '#c2c0b8'); gRect(s, cam, 8, 70, Cz - 3.5, Cz + 3.5, weg);
  for (const [x1, x2] of [[-60, -16], [16, 60]]) for (let x = x1; x < x2; x += 4) gRect(s, cam, x, x + 2, Cz - 0.07, Cz + 0.07, '#f4f4f0');
  // grasbedding met sporen van onder naar boven
  gRect(s, cam, -3.6, 3.6, -20, 90, '#79a356');
  gRect(s, cam, -3.8, -3.6, -20, 90, '#b7b4ab'); gRect(s, cam, 3.6, 3.8, -20, 90, '#b7b4ab');
  gRing(s, cam, 0, Cz, RO + 1.8, 0, '#c2c0b8');
  gRing(s, cam, 0, Cz, RO, 0, weg);
  gRing(s, cam, 0, Cz, RI + 0.4, 0, '#d7d4cc');
  gRing(s, cam, 0, Cz, RI, 0, '#7fa65c');
  // doorsteek van de bedding over het eiland (klinkers)
  gRect(s, cam, -3.4, 3.4, Cz - RI - 0.3, Cz + RI + 0.3, '#8f8a80');
  // sporen over alles heen (in de rijbaan van de rotonde liggen ze in het wegdek)
  for (const X of [-1.75, 1.75]) rails3(s, cam, X, -20, 90);
  // haaientanden en voorrangsborden op de toegangswegen
  const ht = (pts3) => gPoly(s, cam, pts3, '#f4f4f0');
  for (let i = 0; i < 4; i++) { const z = Cz - 0.3 - i * 0.8; ht([[-13.6, z], [-13.6, z - 0.6], [-14.6, z - 0.3]]); const z2 = Cz + 0.3 + i * 0.8; ht([[13.6, z2], [13.6, z2 + 0.6], [14.6, z2 + 0.3]]); }
  bord3(s, cam, 'B1', -15.2, Cz - 4.6, { m: 1.6 });
  bord3(s, cam, 'B1', 15.2, Cz + 4.6, { m: 1.6 });
  bord3(s, cam, 'D5', -4.0, Cz + 1.5, { m: 1.8, h: 1.8 });
  huisBlok(s, cam, -45, -12, 46, 60, 7, '#c98a6b'); huisBlok(s, cam, 12, 40, 46, 58, 8, '#d8c9b0');
  boom3(s, cam, -16, 44, 8); boom3(s, cam, 17, 43, 8); boom3(s, cam, -12, 12, 7); boom3(s, cam, 13, 10, 7);
  // bovenleiding boven de sporen
  for (const X of [-1.75, 1.75]) { const a = cam.Q(X, 5.6, -6), b = cam.Q(X, 5.6, 80); s.line(a[0], a[1], b[0], b[1], '#2c3036', 1.2); }
  auto3(s, cam, 7.4, Cz + 5.6, 127, 'rood');
  tram3(s, cam, -1.75, Cz + RO + 1.2 + 9, -90, 18);
  done(s, { blok: 'voorrang-tram-spoorvoertuigen', bron: ['VOOR-001', 'OPEN-001'] });
})();

// =====================================================================
// 02. Groen licht, linksaf, tram komt tegemoet
scene('linksaf-tram', 'Linksaf bij groen licht met een tram',
  'Zicht door de voorruit bij regen op een brede stadsweg. Je rijdt op de rechterstrook. Links van je liggen in het midden van de weg twee tramsporen. Op het linkse spoor komt een tram je tegemoet, met brandende koplampen. Verderop is een kruispunt met een zijstraat naar links. Het verkeerslicht rechts voor het kruispunt is groen. Op het dashboard knippert de linker richtingaanwijzer.',
  { blok: 'openbaar-spoorvoertuigen-voorrang', bron: ['OPEN-001', 'VOOR-001'] }, (s) => {
    cam(s, 5.2);
    lucht(s, 'regen'); veld(s, '#8f8b84');
    grond(s, -7.0, 7.0, 1, 300, '#4f545b');
    trottoir(s, 7.0, 9.8, 1, 32); trottoir(s, 7.0, 9.8, 44, 300);
    trottoir(s, -9.8, -7.0, 1, 32); trottoir(s, -9.8, -7.0, 44, 300);
    grond(s, -60, -9.8, 32, 44, '#4f545b'); grond(s, 9.8, 60, 32, 44, '#4f545b');
    streepLijn(s, 3.6, 3, 30); streepLijn(s, 3.6, 45, 200); streepLijn(s, -3.6, 3, 30); streepLijn(s, -3.6, 45, 200);
    grond(s, 3.6, 7.0, 30.2, 30.6, '#f4f4f0');
    sporen(s, -1.6, 2, 260); sporen(s, 1.6, 2, 260);
    huizen(s, 9.8, 4, 32, { start: 1 }); huizen(s, 9.8, 44, 150, { start: 3 }); huizen(s, -9.8, 4, 32, { start: 4 }); huizen(s, -9.8, 44, 150, { start: 0 });
    bovenleiding(s, -7.6, 7.6, [14, 56, 86, 116], [-1.6, 1.6]);
    autoVoor(s, -5.3, 70, '#9aa3ad', { licht: true });
    tramVoor(s, -2.8, -0.4, 50, 30, 3.3);
    licht(s, 7.6, 29.5, 'g');
    licht(s, -7.6, 45, 'g');
    regen(s, 220, 11);
    cockpit(s, { snelheid: 20 });
    pijlDash(s, 'L');
  });

// =====================================================================
// 03. Op de sporen met een tram achter je (schuin van bovenaf)
(function () {
  const s = new Svg('schema-ex-ov-sporen-vrijmaken', 'Een straat met tramsporen, schuin van bovenaf',
    'Schuin bovenaanzicht van een rechte stadsstraat met een tramspoor in elke rijrichting, in de rijbaan. De rode auto rijdt op het rechtse spoor. Achter de rode auto nadert een tram op hetzelfde spoor. Rechts van het spoor is de rijbaan vrij tot aan het trottoir. Er komt geen verkeer tegemoet.',
    { w: W, h: H, bg: '#9a968e' });
  const cam = camera({ h: 18, z0: -18, a: Math.atan2(18, 34) });
  const O = 2.5; // de straat ligt iets rechts van de camera, zodat je de zijkant van de tram ziet
  gRect(s, cam, -40, 40, -10, 200, '#9a968e');
  gRect(s, cam, O - 5.6, O + 5.6, -10, 200, '#5b6068');
  gRect(s, cam, O + 5.6, O + 8.4, -10, 200, '#c4c1ba'); gRect(s, cam, O - 8.4, O - 5.6, -10, 200, '#c4c1ba');
  for (let z = -5; z < 190; z += 9) gRect(s, cam, O - 0.06, O + 0.06, z, z + 3, '#f4f4f0');
  rails3(s, cam, O + 1.8, -10, 200); rails3(s, cam, O - 1.8, -10, 200);
  const kl = ['#c98a6b', '#d8c9b0', '#a86b52', '#e0d5c0', '#b8664a'];
  for (let i = 0; i < 13; i++) { huisBlok(s, cam, O + 8.4, O + 16, -15 + i * 15, -2 + i * 15, 9 + (i % 3), kl[i % 5]); }
  for (let i = 0; i < 12; i++) { huisBlok(s, cam, O - 22, O - 8.4, 40 + i * 15, 53 + i * 15, 3 + ((i + 1) % 2), kl[(i + 2) % 5]); }
  for (const z of [6, 22, 38]) boom3(s, cam, O - 9.5, z, 6);
  auto3(s, cam, O + 1.8, 21, 90, 'rood');
  tram3(s, cam, O + 1.8, 0, 90, 22, { ramen: 'L' });
  done(s, { blok: 'openbaar-spoorvoertuigen-voorrang', bron: ['OPEN-001', 'VOOR-001'] });
})();

// =====================================================================
// 05. Sporen vlak tegen het trottoir: tram links inhalen
scene('tram-sporen-kant', 'Een tram vlak langs het trottoir',
  'Zicht door de voorruit in een rechte stadsstraat met tweerichtingsverkeer. De tramsporen in jouw rijrichting liggen vlak tegen het trottoir rechts. Voor je rijdt daarop een tram; tussen de tram en het trottoir is er geen ruimte. Links van je ligt een onderbroken middenstreep. De rijhelft van de tegenliggers is ver vooruit vrij.',
  { blok: 'inhalen-regels', bron: ['OPEN-001', 'PLAA-001'] }, (s) => {
    cam(s, 1.3);
    lucht(s); veld(s, '#9a968e');
    grond(s, -4.6, 4.6, 1, 300, '#5b6068');
    trottoir(s, 4.6, 7.4, 1, 300); trottoir(s, -7.4, -4.6, 1, 300);
    streepLijn(s, 0, 3, 220);
    sporen(s, 3.25, 2, 260); sporen(s, -3.25, 2, 260);
    huizen(s, 7.4, 4, 150, { start: 0 }); huizen(s, -7.4, 4, 150, { start: 3 });
    bovenleiding(s, -7.9, 7.9, [14, 44, 74, 104], [3.25, -3.25]);
    tramAchter(s, 2.05, 4.45, 13, 30);
    cockpit(s, { snelheid: 30 });
  });

// =====================================================================
// 06. Eenrichtingsstraat: tram links inhalen
scene('tram-eenrichting', 'Een tram in een straat met eenrichtingsverkeer',
  'Zicht door de voorruit in een brede stadsstraat. Rechts staat een blauw vierkant bord met een witte pijl naar boven. Er zijn geen rijstrookstrepen. In het midden van de rijbaan ligt één tramspoor; daarop rijdt een tram voor je uit. Je rijdt links van het spoor. Er is links en rechts van de tram ruimte.',
  { blok: 'inhalen-regels', bron: ['OPEN-001', 'PLAA-001'] }, (s) => {
    cam(s, 1.2);
    lucht(s, 'schemer'); veld(s, '#9a968e');
    grond(s, -0.2, 7.2, 1, 300, '#5b6068');
    trottoir(s, 7.2, 10, 1, 300); trottoir(s, -3, -0.2, 1, 300);
    sporen(s, 3.5, 2, 260);
    huizen(s, 10, 4, 150, { start: 4 }); huizen(s, -3, 4, 150, { start: 1 });
    bovenleiding(s, -3.5, 10.5, [16, 46, 76, 106], [3.5]);
    bord(s, 'F19', 7.6, 14, { b: 0.75, yb: 2.0 });
    tramAchter(s, 2.3, 4.7, 14, 30);
    cockpit(s, { snelheid: 30 });
  });

// =====================================================================
// 07. Tramhalte met vluchtheuvel
scene('halte-vluchtheuvel', 'Een tram aan een halte met een vluchtheuvel',
  'Zicht door de voorruit in een stadsstraat. Links voor je staat een tram stil aan een halte op sporen in het midden van de weg. Tussen de tram en jouw rijstrook ligt een verhoogde vluchtheuvel met een haltepaal; daarop staan reizigers die net uitgestapt zijn. Niemand loopt op jouw rijstrook. Verderop ligt een zebrapad; daar staat niemand.',
  { blok: 'openbaar-tramhalte', bron: ['OPEN-001', 'KWET-001'] }, (s) => {
    cam(s, 4.8);
    lucht(s); veld(s, '#9a968e');
    grond(s, -7.4, 6.4, 1, 300, '#5b6068');
    trottoir(s, 6.4, 9.2, 1, 300); trottoir(s, -10, -7.4, 1, 300);
    sporen(s, 0, 2, 260); sporen(s, -3.0, 2, 260);
    // vluchtheuvel
    grond(s, 1.4, 3.1, 8, 34, '#b9b5ab');
    zijvlak(s, 3.1, 8, 34, 0, 0.2, '#9c9890');
    frontvlak(s, 1.4, 3.1, 0, 0.2, 8, '#9c9890');
    streepLijn(s, 3.15, 3, 7, { w: 0.12 });
    zebra(s, 3.1, 6.4, 36, 3);
    huizen(s, 9.2, 4, 150, { start: 1 }); huizen(s, -10, 4, 150, { start: 3 });
    bovenleiding(s, -7.9, 9.7, [14, 44, 74, 104], [0, -3.0]);
    tramAchter(s, -1.2, 1.2, 9, 30, { deurZ: [2, 10, 18] });
    zijvlak(s, 2.9, 22, 26, 0.2, 2.6, '#9fb7c9', 'opacity=".6" stroke="#56636e" stroke-width="1"');
    haltepaal(s, 2.6, 28, { tram: true });
    persoon(s, 2.2, 12, { jas: '#c0392b', haar: '#d9b36a' });
    persoon(s, 2.6, 13.5, { jas: '#2e7d5a', l: 1.65 });
    persoon(s, 2.0, 16, { jas: '#5a6fa8' });
    persoon(s, 2.5, 19, { jas: '#7a4a9a', l: 1.6 });
    cockpit(s, { snelheid: 30 });
  });

// =====================================================================
// 08. Trambedding met gras naast de file
scene('trambedding', 'Een file naast een trambedding',
  'Zicht door de voorruit op een stadsweg. Je staat in een file; voor je staan auto’s met brandende remlichten. Links van jouw rijstrook ligt, achter een lage boordsteen, een grasbedding met twee tramsporen en palen voor de bovenleiding. Er rijdt op dit moment geen tram. Helemaal links ligt de rijbaan voor het verkeer in de andere richting.',
  { blok: 'openbaar-spoorvoertuigen-voorrang', bron: ['OPEN-001'] }, (s) => {
    cam(s, 1.7);
    lucht(s, 'dag'); veld(s, '#9a968e');
    grond(s, 0, 3.4, 1, 300, '#5b6068');
    trottoir(s, 3.4, 6.2, 1, 300);
    grond(s, -7.4, -0.25, 1, 300, '#79a356');
    zijvlak(s, -0.25, 1, 300, 0, 0.14, '#b7b4ab'); grond(s, -0.25, 0, 1, 300, '#c9c6bd');
    sporen(s, -2.2, 2, 260, { groef: '#5f7f44' }); sporen(s, -5.4, 2, 260, { groef: '#5f7f44' });
    grond(s, -11, -7.6, 1, 300, '#5b6068'); zijvlak(s, -7.4, 1, 300, 0, 0.14, '#b7b4ab');
    huizen(s, 6.2, 4, 150, { start: 2 }); huizen(s, -13.5, 4, 150, { start: 4 });
    bovenleiding(s, -3.8, null, [10, 40, 70, 100], [-2.2, -5.4]);
    autoVoor(s, -9.3, 60, '#9aa3ad');
    autoAchter(s, 1.7, 34, '#9aa3ad', { rem: true });
    autoAchter(s, 1.6, 26, '#2ea36b', { rem: true });
    bakAchter(s, 0.6, 2.8, 18, 5.5, 2.6, '#f4f4f0', {});
    autoAchter(s, 1.7, 10, '#d64545', { rem: true });
    cockpit(s, { snelheid: 0 });
  });

// =====================================================================
// 09. Tramsporen in de rijbaan (schemer)
scene('sporen-rijbaan', 'Tramsporen in een straat bij valavond',
  'Zicht door de voorruit in een stadsstraat bij valavond; de straatlantaarns branden. In het asfalt van jouw rijstrook liggen tramsporen, zonder boordsteen of afscheiding. Ook in de andere rijhelft ligt een spoor. Er is geen tram te zien. Verderop rijdt een auto voor je uit.',
  { blok: 'openbaar-spoorvoertuigen-voorrang', bron: ['OPEN-001'] }, (s) => {
    cam(s, 1.7);
    lucht(s, 'schemer'); veld(s, '#8a867f');
    grond(s, -3.4, 3.4, 1, 300, '#4f545b');
    trottoir(s, 3.4, 6.0, 1, 300); trottoir(s, -6.0, -3.4, 1, 300);
    streepLijn(s, 0, 3, 220);
    sporen(s, 1.7, 2, 260); sporen(s, -1.7, 2, 260);
    huizen(s, 6.0, 4, 150, { start: 0, kleuren: ['#8a5a4a', '#a89c86', '#7a4a3e', '#9a8b74'] }); huizen(s, -6.0, 4, 150, { start: 3, kleuren: ['#8a5a4a', '#a89c86', '#7a4a3e', '#9a8b74'] });
    bovenleiding(s, -6.5, 6.5, [14, 44, 74, 104], [1.7, -1.7]);
    for (const z of [12, 36, 60, 84]) { lantaarn(s, 4.0, z, true); lantaarn(s, -4.0, z + 12, true); }
    autoAchter(s, 1.6, 45, '#2f6fd6');
    cockpit(s, { snelheid: 40 });
  });

// =====================================================================
// 10. Bijzondere overrijdbare bedding in het midden: linksaf verderop
scene('bedding-afslaan', 'Een bedding voor bus en tram in het midden van de weg',
  'Zicht door de voorruit op een brede stadsweg. In het midden van de weg ligt een strook met tramsporen, aan beide kanten afgebakend met een brede doorlopende witte streep; op de strook staat het woord BUS. Rechts staat een blauw bord met de woorden BUS en TRAM tussen twee pijlen. Ongeveer 60 meter verder is een kruispunt met een zijstraat naar links. Je rijdt op de rijstrook rechts van de strook. Op het dashboard knippert de linker richtingaanwijzer.',
  { blok: 'openbaar-bob', bron: ['OPEN-001', 'OPEN-002'] }, (s) => {
    cam(s, 3.4);
    lucht(s); veld(s, '#9a968e');
    grond(s, -5.2, 5.2, 1, 300, '#5b6068');
    grond(s, -1.6, 1.6, 1, 300, '#646a72');
    trottoir(s, 5.2, 8.0, 1, 300); trottoir(s, -8.0, -5.2, 1, 58); trottoir(s, -8.0, -5.2, 70, 300);
    grond(s, -60, -8.0, 58, 70, '#5b6068');
    for (const X of [-1.6, 1.6]) { volleLijn(s, X, 2, 57, { w: 0.3 }); volleLijn(s, X, 71, 260, { w: 0.3 }); }
    sporen(s, 0, 2, 260);
    for (const Z of [10, 32]) {
      const c = P(s, 0, 0, Z), kk = k(Z);
      s.add(`<text x="0" y="0" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="${f(1.2 * kk)}" fill="#f4f4f0" transform="translate(${f(c[0])} ${f(c[1])}) scale(1 0.3)">BUS</text>`);
    }
    huizen(s, 8.0, 4, 150, { start: 3 }); huizen(s, -8.0, 4, 58, { start: 1 }); huizen(s, -8.0, 70, 150, { start: 5 });
    bovenleiding(s, -1.9, 1.9, [16, 46, 76, 106], [0]);
    bord(s, 'F18', 5.8, 14, { b: 1.35, h: 0.9, yb: 2.0 });
    autoVoor(s, -3.4, 90, '#d64545');
    autoAchter(s, 3.4, 40, '#9aa3ad');
    cockpit(s, { snelheid: 30 });
    pijlDash(s, 'L');
  });

// =====================================================================
// 12. Rechtsaf over de busstrook, bus rijdt rechtdoor (schuin van bovenaf)
(function () {
  const s = new Svg('schema-ex-ov-rechtsaf-busstrook', 'Rechts afslaan naast een busstrook, schuin van bovenaf',
    'Schuin bovenaanzicht van een stadsweg met een zijstraat naar rechts. Rechts van de gewone rijstrook ligt een busstrook, afgebakend met een brede onderbroken witte streep; rechts staat een blauw bord met een bus en het woord BUS. De rode auto rijdt op de gewone rijstrook, vlak voor de zijstraat, en zijn rechter richtingaanwijzer knippert. Op de busstrook rijdt een lijnbus rechtdoor; de bus rijdt vlak naast en iets achter de rode auto.',
    { w: W, h: H, bg: '#9a968e' });
  const cam = camera({ h: 22, z0: -12, a: Math.atan2(22, 30) });
  gRect(s, cam, -40, 40, -10, 140, '#9a968e');
  gRect(s, cam, -3.3, 6.6, -10, 140, '#5b6068');
  gRect(s, cam, 3.3, 6.6, -10, 140, '#50555c');
  gRect(s, cam, 6.6, 9.4, -10, 24, '#c4c1ba'); gRect(s, cam, 6.6, 9.4, 34, 140, '#c4c1ba'); gRect(s, cam, -6.1, -3.3, -10, 140, '#c4c1ba');
  gRect(s, cam, 6.6, 60, 24, 34, '#5b6068');
  for (let z = -8; z < 130; z += 9) gRect(s, cam, -0.06, 0.06, z, z + 3, '#f4f4f0');
  for (let z = -8; z < 23; z += 6) gRect(s, cam, 3.15, 3.45, z, z + 3, '#f4f4f0');
  for (let z = 35; z < 130; z += 6) gRect(s, cam, 3.15, 3.45, z, z + 3, '#f4f4f0');
  const kl = ['#c98a6b', '#d8c9b0', '#a86b52', '#e0d5c0', '#b8664a'];
  huisBlok(s, cam, 9.4, 30, -5, 22, 9, kl[0]); huisBlok(s, cam, 9.4, 30, 36, 60, 10, kl[1]); huisBlok(s, cam, 9.4, 30, 62, 90, 9, kl[3]);
  for (let i = 0; i < 7; i++) huisBlok(s, cam, -20, -6.1, 30 + i * 14, 42 + i * 14, 4, kl[(i + 2) % 5]);
  bord3(s, cam, 'F17', 7.4, 12, { m: 1.5 });
  bus3(s, cam, 4.95, 11, 90);
  auto3(s, cam, 1.65, 18.5, 90, 'rood', { knip: 'R' });
  autoVoorDummy();
  function autoVoorDummy() { auto3(s, cam, -1.65, 70, -90, 'grijs'); }
  done(s, { blok: 'openbaar-busstrook-afslaan', bron: ['OPEN-001', 'KWET-001'] });
})();

// =====================================================================
// 13. Bus vertrekt van een halte buiten de bebouwde kom
scene('bus-buiten-kom', 'Een bus aan een halte langs een landelijke weg',
  'Zicht door de voorruit op een landelijke weg tussen weilanden, buiten de bebouwde kom. Rechts voor je staat een lijnbus aan een bushalte; de haltepaal staat in de berm. De linker richtingaanwijzer van de bus knippert. Er komt geen verkeer tegemoet.',
  { blok: 'openbaar-bushalte-vertrek', bron: ['OPEN-001'] }, (s) => {
    cam(s, 1.6);
    lucht(s); veld(s);
    grond(s, -3.2, 3.2, 1, 300, '#5b6068');
    grond(s, 3.2, 5.6, 9, 30, '#6a6f76');
    volleLijn(s, 3.05, 2, 8.6, {}); volleLijn(s, 3.05, 30.5, 300, {}); volleLijn(s, -3.05, 2, 300, {});
    streepLijn(s, 0, 3, 220);
    for (const z of [30, 50, 80]) { boom(s, 7, z); boom(s, -6.5, z + 10); }
    huizen(s, 26, 90, 110, { start: 2, h: 6 });
    haltepaal(s, 6.0, 27);
    bakAchter(s, 1.9, 4.45, 13, 12, 3.1, '#f2f2ee', { knip: 'L', zij: '#e8e8e2' });
    frontvlak(s, 1.9, 4.45, 0.9, 1.2, 13, '#f6d32d');
    cockpit(s, { snelheid: 70 });
  });

// =====================================================================
// 14. Autocar (touringbus) wil vertrekken langs de kant
scene('autocar', 'Een touringbus langs de kant in de stad',
  'Zicht door de voorruit in een straat met huizen, in de bebouwde kom. Rechts voor je staat een hoge touringbus met getinte ruiten geparkeerd langs het trottoir. Er staat geen haltepaal. De linker richtingaanwijzer van de touringbus knippert.',
  { blok: 'openbaar-bushalte-vertrek', bron: ['OPEN-001', 'VOOR-001'] }, (s) => {
    cam(s, 0.9);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.6, 4.0, 1, 300, '#5b6068');
    trottoir(s, 4.0, 6.8, 1, 300); trottoir(s, -6.4, -3.6, 1, 300);
    streepLijn(s, 0, 3, 220);
    huizen(s, 6.8, 4, 150, { start: 3 }); huizen(s, -6.4, 4, 150, { start: 1 });
    autoVoor(s, -1.8, 80, '#2ea36b');
    bakAchter(s, 1.35, 3.9, 12, 12.5, 3.7, '#1f3c66', { knip: 'L', zij: '#264878' });
    frontvlak(s, 1.55, 3.7, 1.6, 3.3, 12, '#18222c');
    frontvlak(s, 1.35, 3.9, 0.9, 1.1, 12, '#c9ccd1');
    zijvlak(s, 1.35, 12, 24.5, 1.7, 3.3, '#18222c');
    cockpit(s, { snelheid: 30 });
  });

const NACHTHUIS = ['#3a2c28', '#4a4236', '#33261f', '#463d33'];
// buitenspiegel links met een tram erin (zicht naar achteren)
function spiegelLinks(s, inhoud) {
  const id = s.uid('spl');
  s.defs.push(`<clipPath id="${id}"><rect x="38" y="318" width="150" height="92" rx="20"/></clipPath>`);
  s.add(`<rect x="30" y="310" width="166" height="108" rx="26" fill="#1c2028"/>`);
  s.add(`<g clip-path="url(#${id})"><rect x="38" y="318" width="150" height="92" fill="#9fb6c9"/><polygon points="38,372 188,372 188,410 38,410" fill="#5b6068"/><polygon points="38,372 120,372 70,410 38,410" fill="#c4c1ba"/>${inhoud}</g>`);
  s.add(`<rect x="38" y="318" width="150" height="92" rx="20" fill="none" stroke="#2d323b" stroke-width="3"/>`);
}

// =====================================================================
// Schoolbus met het bord voor schoolvervoer
scene('schoolbus-bord', 'Een minibus met een oranje bord achteraan',
  'Zicht door de voorruit op een weg aan de rand van een dorp in de ochtend. Voor je rijdt een witte minibus. Achteraan op de minibus hangt een oranjegeel vierkant bord met twee zwarte kinderfiguren. De richtingaanwijzers van de minibus knipperen niet. Rechts ligt een fietspad met een fietser.',
  { blok: 'openbaar-schoolvervoer', bron: ['OPEN-001', 'KWET-001'] }, (s) => {
    cam(s, 1.6);
    lucht(s, 'schemer'); veld(s);
    grond(s, -3.2, 3.2, 1, 300, '#5b6068');
    grond(s, 3.6, 5.4, 1, 300, '#a5574a');
    volleLijn(s, 3.05, 2, 300); volleLijn(s, -3.05, 2, 300); streepLijn(s, 0, 3, 220);
    huizen(s, 9, 20, 120, { start: 2 }); for (const z of [14, 40, 70]) boom(s, -6, z);
    fietserAchter(s, 4.5, 26);
    bakAchter(s, 0.6, 2.6, 14, 6, 2.6, '#f2f2ee', { zij: '#e8e8e2' });
    const kk = k(14), c = P(s, 1.6, 1.85, 14);
    schoolbord(s, [c[0] - 0.3 * kk, c[1] - 0.3 * kk], [c[0] + 0.3 * kk, c[1] + 0.3 * kk]);
    cockpit(s, { snelheid: 40 });
  });

// =====================================================================
// Schoolbus aan de overkant, bij nacht, alle richtingaanwijzers aan
scene('schoolbus-overkant', 'Een stilstaande minibus aan de overkant bij nacht',
  'Zicht door de voorruit bij nacht op een weg met huizen. Aan de overkant van de weg staat een minibus stil, met de voorkant naar jou toe. Voorop de minibus hangt een oranjegeel vierkant bord met twee zwarte kinderfiguren. Alle richtingaanwijzers van de minibus knipperen. Op het trottoir naast de minibus staan twee kinderen met schooltassen.',
  { blok: 'openbaar-schoolvervoer', bron: ['OPEN-001', 'KWET-001'] }, (s) => {
    cam(s, 1.6);
    lucht(s, 'nacht'); veld(s, '#2a2a2c');
    grond(s, -3.2, 3.2, 1, 300, '#2e3238');
    trottoir(s, 3.2, 5.6, 1, 300, '#5f5d58'); trottoir(s, -5.6, -3.2, 1, 300, '#5f5d58');
    streepLijn(s, 0, 3, 220, { col: '#c9c9c2' });
    huizen(s, 5.6, 4, 150, { start: 1, kleuren: NACHTHUIS }); huizen(s, -5.6, 4, 150, { start: 3, kleuren: NACHTHUIS });
    for (const z of [16, 46, 76]) lantaarn(s, 3.8, z, true);
    persoon(s, -4.0, 16, { jas: '#c0392b', l: 1.3, tas: '#2e7d5a' });
    persoon(s, -4.6, 17.5, { jas: '#3d5a8a', l: 1.2, tas: '#e2b021' });
    busVoor(s, -2.75, -0.85, 14, 6, { kleur: '#e8e8e2', zij: '#dadad4', nacht: true, knip: true });
    const kk = k(14), c = P(s, -1.8, 2.45, 14);
    schoolbord(s, [c[0] - 0.28 * kk, c[1] - 0.28 * kk], [c[0] + 0.28 * kk, c[1] + 0.28 * kk]);
    s.add(`<rect x="0" y="0" width="800" height="600" fill="#000820" opacity=".12"/>`);
    cockpit(s, { snelheid: 40, donker: true });
  });

// =====================================================================
// Tramlicht met een witte horizontale balk naast een groen verkeerslicht
scene('tramlicht-groen', 'Een kruispunt met verkeerslichten en een tram naast je',
  'Zicht door de voorruit bij valavond aan een kruispunt in de stad. Rechts voor je staat een gewoon verkeerslicht dat groen is. Links naast je staat een tram stil op sporen in het midden van de weg. Tussen de tram en jouw rijstrook staat een paal met een apart zwart licht met een witte horizontale balk. Voor je is het kruispunt vrij.',
  { blok: 'openbaar-tramlichten', bron: ['OPEN-001', 'LICH-001'] }, (s) => {
    cam(s, 1.7);
    lucht(s, 'schemer'); veld(s, '#8a867f');
    grond(s, -5.2, 3.4, 1, 300, '#50555c');
    trottoir(s, 3.4, 6.2, 1, 14); trottoir(s, 3.4, 6.2, 26, 300);
    trottoir(s, -8.0, -5.2, 1, 14); trottoir(s, -8.0, -5.2, 26, 300);
    grond(s, -60, -8.0, 14, 26, '#50555c'); grond(s, 6.2, 60, 14, 26, '#50555c');
    sporen(s, -1.6, 2, 260);
    grond(s, 0, 3.4, 12.6, 13.0, '#f4f4f0');
    huizen(s, 6.2, 4, 14, { start: 2 }); huizen(s, 6.2, 26, 150, { start: 4 }); huizen(s, -8.0, 4, 14, { start: 0 }); huizen(s, -8.0, 26, 150, { start: 3 });
    bovenleiding(s, -5.6, null, [8, 40, 70], [-1.6]);
    autoVoor(s, -4.0, 60, '#9aa3ad', { licht: true });
    tramlicht(s, -0.05, 13.6, 'horizontaal', { h: 3.0, s: 1.35 });
    licht(s, 3.9, 13.2, 'g');
    // tram links naast je (zijkant + voorkant op de stopstreep)
    const Zf = 12.2, X1 = -2.8, X2 = -0.4;
    frontvlak(s, X1, X2, 0.3, 3.3, Zf, '#eceef1', 'stroke="#20242b" stroke-width="1"');
    frontvlak(s, X1 + 0.15, X2 - 0.15, 1.3, 3.1, Zf, '#2f3f4f');
    frontvlak(s, X1, X2, 0.75, 1.0, Zf, '#f6d32d');
    zijvlak(s, X2, 1.2, Zf, 0.3, 3.3, '#e4e6ea', 'stroke="#20242b" stroke-width="1"');
    for (let z = 2.0; z + 1.4 < Zf - 0.4; z += 1.9) zijvlak(s, X2, z, z + 1.4, 1.35, 2.95, '#d9c98a');
    zijvlak(s, X2, 1.2, Zf, 0.75, 1.0, '#f6d32d');
    cockpit(s, { snelheid: 0 });
  });

// =====================================================================
// Parkeren langs het trottoir met tramsporen vlak ernaast
scene('parkeren-sporen', 'Een vrije plaats langs het trottoir naast tramsporen',
  'Zicht door de voorruit in een stadsstraat. Rechts is langs het trottoir een lege plaats; er staan geen borden. Vlak naast het trottoir, op ongeveer een meter van de stoeprand, liggen tramsporen in de rijbaan. Ver voor je rijdt een tram op die sporen. Er staan geen andere auto’s geparkeerd.',
  { blok: 'parkeerverbod-plaatsen', bron: ['OPEN-001', 'PLAA-001'] }, (s) => {
    cam(s, 0.0);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.8, 3.8, 1, 300, '#5b6068');
    trottoir(s, 3.8, 6.6, 1, 300); trottoir(s, -6.6, -3.8, 1, 300);
    streepLijn(s, 0, 3, 220);
    sporen(s, 2.2, 2, 260); sporen(s, -2.2, 2, 260);
    huizen(s, 6.6, 4, 150, { start: 5 }); huizen(s, -6.6, 4, 150, { start: 2 });
    bovenleiding(s, -7.1, 7.1, [14, 44, 74, 104], [2.2, -2.2]);
    tramAchter(s, 1.0, 3.4, 75, 30);
    cockpit(s, { snelheid: 10 });
    pijlDash(s, 'R');
  });

// =====================================================================
// Gevaarbord met een tram
scene('a49', 'Een gevaarbord langs een landelijke weg',
  'Zicht door de voorruit op een landelijke weg met een bocht naar links verderop. Rechts staat een driehoekig bord met een rode rand en de punt naar boven; erop staat een zwarte tram. Er zijn nog geen sporen te zien.',
  { blok: 'openbaar-borden-overzicht', bron: ['OPEN-001', 'BORD-001'] }, (s) => {
    cam(s, 1.6);
    lucht(s); veld(s);
    const pts = [];
    for (let z = 2; z <= 200; z += 2) { const off = z > 60 ? -Math.pow((z - 60) / 30, 2) * 1.6 : 0; pts.push([z, off]); }
    const road = (w, col) => { const L = pts.map(([z, o]) => pt(P(s, o - w, 0, z))), R = pts.map(([z, o]) => pt(P(s, o + w, 0, z))).reverse(); s.add(`<polygon points="${L.join(' ')} ${R.join(' ')}" fill="${col}"/>`); };
    road(3.2, '#5b6068');
    for (const [z, o] of pts) if (z % 9 < 3) grond(s, o - 0.06, o + 0.06, z, z + 2, '#f4f4f0');
    for (const [z, o] of pts) { grond(s, o + 3.0, o + 3.1, z, z + 2, '#f4f4f0'); grond(s, o - 3.1, o - 3.0, z, z + 2, '#f4f4f0'); }
    for (const z of [40, 75, 110]) { boom(s, 7 - (z > 60 ? Math.pow((z - 60) / 30, 2) * 1.6 : 0), z); }
    huizen(s, -30, 130, 160, { start: 1, h: 6 });
    bord(s, 'A49', 3.3, 6, { b: 1.5, h: 1.34, yb: 1.4 });
    cockpit(s, { snelheid: 60 });
  });

// =====================================================================
// Linksaf met een tram achter je (buitenspiegel)
scene('linksaf-tram-achter', 'Links afslaan met een tram in de spiegel',
  'Zicht door de voorruit in een stadsstraat. Je rijdt rechts van twee tramsporen die in het midden van de weg liggen. Verderop is een zijstraat naar links. Op het dashboard knippert de linker richtingaanwijzer. In de linker buitenspiegel zie je een tram die op het spoor naast je van achteren nadert.',
  { blok: 'openbaar-spoorvoertuigen-voorrang', bron: ['OPEN-001', 'VOOR-001'] }, (s) => {
    cam(s, 4.0);
    lucht(s); veld(s, '#9a968e');
    grond(s, -6.0, 6.0, 1, 300, '#5b6068');
    trottoir(s, 6.0, 8.8, 1, 300); trottoir(s, -8.8, -6.0, 1, 22); trottoir(s, -8.8, -6.0, 33, 300);
    grond(s, -60, -8.8, 22, 33, '#5b6068');
    sporen(s, 1.6, 2, 260); sporen(s, -1.6, 2, 260);
    streepLijn(s, 2.6, 3, 20); streepLijn(s, 2.6, 34, 200);
    huizen(s, 8.8, 4, 150, { start: 1 }); huizen(s, -8.8, 4, 22, { start: 4 }); huizen(s, -8.8, 33, 150, { start: 0 });
    bovenleiding(s, -6.5, 6.5, [14, 44, 74, 104], [1.6, -1.6]);
    autoVoor(s, -4.2, 70, '#9aa3ad');
    cockpit(s, { snelheid: 20 });
    spiegelLinks(s, `<rect x="108" y="333" width="46" height="46" fill="#eceef1" stroke="#20242b"/><rect x="112" y="337" width="38" height="20" fill="#2f3f4f"/><rect x="108" y="366" width="46" height="5" fill="#f6d32d"/><circle cx="114" cy="374" r="2.5" fill="#fff6c8"/><circle cx="148" cy="374" r="2.5" fill="#fff6c8"/><line x1="131" y1="333" x2="124" y2="320" stroke="#2c3036" stroke-width="1.5"/>`);
    pijlDash(s, 'L');
  });

// =====================================================================
// Bus aan de halte, reizigers stappen uit (regen)
scene('bushalte-matig', 'Een bus aan een halte waar reizigers uitstappen',
  'Zicht door de voorruit bij regen in een stadsstraat. Rechts voor je staat een lijnbus stil in een haltehaven langs het trottoir. Reizigers stappen uit en lopen het trottoir op. Jouw rijstrook naast de bus is vrij.',
  { blok: 'openbaar-bushalte-vertrek', bron: ['OPEN-001', 'KWET-001'] }, (s) => {
    cam(s, 1.6);
    lucht(s, 'regen'); veld(s, '#9a968e');
    grond(s, -3.2, 3.2, 1, 300, '#4f545b');
    grond(s, 3.2, 6.0, 8, 34, '#4f545b');
    trottoir(s, 3.2, 6.6, 1, 8); trottoir(s, 6.0, 8.6, 8, 34); trottoir(s, 3.2, 6.6, 34, 300);
    streepLijn(s, 0, 3, 220); streepLijn(s, 3.2, 9, 33, { l: 1, g: 1 });
    huizen(s, 8.6, 4, 150, { start: 3 }); huizen(s, -5.8, 4, 150, { start: 1 });
    trottoir(s, -5.8, -3.2, 1, 300);
    haltepaal(s, 6.5, 30);
    bakAchter(s, 3.3, 5.85, 13, 12, 3.1, '#f2f2ee', { zij: '#e8e8e2', deurZ: [1.2, 6.2] });
    persoon(s, 6.6, 15, { jas: '#c0392b' }); persoon(s, 7.2, 17, { jas: '#2e4a7a', tas: '#555' }); persoon(s, 6.2, 19, { jas: '#7a4a9a', l: 1.6 });
    regen(s, 180, 7);
    cockpit(s, { snelheid: 40 });
  });

// =====================================================================
// Busstrook met onderbord (fiets en taxi)
scene('busstrook-fiets-taxi', 'Een strook met een blauw bord en een onderbord',
  'Zicht door de voorruit op een stadsweg. Rechts van jouw rijstrook ligt een strook met een brede onderbroken witte streep en het woord BUS op het wegdek. Rechts staat een blauw vierkant bord met een bus en het woord BUS; eronder hangt een wit onderbord met een fiets en het woord TAXI. Op de strook rijdt een fietser.',
  { blok: 'openbaar-busstrook', bron: ['OPEN-001', 'OPEN-002'] }, (s) => {
    cam(s, 1.65);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.3, 6.6, 1, 300, '#5b6068');
    trottoir(s, 6.6, 9.4, 1, 300); trottoir(s, -6.1, -3.3, 1, 300);
    streepLijn(s, 0, 3, 220);
    streepLijn(s, 3.3, 2, 250, { w: 0.3, l: 3, g: 3 });
    for (const Z of [9, 32]) { const c = P(s, 4.95, 0, Z), kk = k(Z); s.add(`<text x="0" y="0" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="${f(1.3 * kk)}" fill="#f4f4f0" transform="translate(${f(c[0])} ${f(c[1])}) scale(1 0.3)">BUS</text>`); }
    huizen(s, 9.4, 4, 150, { start: 0 }); huizen(s, -6.1, 4, 150, { start: 2 });
    fietserAchter(s, 5.4, 22);
    autoAchter(s, 1.65, 40, '#2ea36b');
    const r = bord(s, 'F17', 7.1, 11, { b: 1.0, yb: 2.5 });
    const g = P(s, 7.1, 2.45, 11), kk = r.kk, bw = 1.0 * kk, bh = 0.42 * kk, x0 = g[0] - bw / 2, y0 = g[1] - 0.02 * kk;
    s.add(`<rect x="${f(x0)}" y="${f(y0)}" width="${f(bw)}" height="${f(bh)}" fill="#fff" stroke="#111" stroke-width="1.2"/>`);
    const u = bh / 10, fx = x0 + bw * 0.25, fy = y0 + bh * 0.55;
    s.add(`<g fill="none" stroke="#111" stroke-width="${f(u * 0.8)}"><circle cx="${f(fx - 2.4 * u)}" cy="${f(fy + 1 * u)}" r="${f(2.2 * u)}"/><circle cx="${f(fx + 2.4 * u)}" cy="${f(fy + 1 * u)}" r="${f(2.2 * u)}"/><path d="M ${f(fx - 2.4 * u)} ${f(fy + u)} L ${f(fx - 0.6 * u)} ${f(fy - 2.6 * u)} L ${f(fx + 1.8 * u)} ${f(fy - 2.6 * u)} L ${f(fx + 2.4 * u)} ${f(fy + u)} M ${f(fx - 0.6 * u)} ${f(fy - 2.6 * u)} L ${f(fx)} ${f(fy + u)} L ${f(fx + 1.8 * u)} ${f(fy - 2.6 * u)}"/></g>`);
    s.add(`<text x="${f(x0 + bw * 0.7)}" y="${f(y0 + bh * 0.68)}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="${f(bh * 0.45)}" fill="#111">TAXI</text>`);
    cockpit(s, { snelheid: 30 });
  });

// =====================================================================
// Bus aan de halte op de rijbaan, doorlopende middenstreep
scene('bus-doorlopende-streep', 'Een bus aan een halte op een weg met een doorlopende middenstreep',
  'Zicht door de voorruit op een weg in de bebouwde kom. Voor je staat een lijnbus stil aan een bushalte op de rijbaan, langs het trottoir; reizigers stappen in. In het midden van de weg ligt een doorlopende witte streep. Er komt geen verkeer tegemoet.',
  { blok: 'kruisen', bron: ['OPEN-001', 'PLAA-001'] }, (s) => {
    cam(s, 1.6);
    lucht(s, 'dag'); veld(s, '#9a968e');
    grond(s, -3.2, 3.2, 1, 300, '#5b6068');
    trottoir(s, 3.2, 6.0, 1, 300); trottoir(s, -6.0, -3.2, 1, 300);
    volleLijn(s, 0, 2, 250);
    huizen(s, 6.0, 4, 150, { start: 2 }); huizen(s, -6.0, 4, 150, { start: 5 });
    haltepaal(s, 3.8, 13);
    persoon(s, 4.0, 23, { jas: '#2e7d5a' }); persoon(s, 4.6, 24.5, { jas: '#c0392b', l: 1.6 });
    busAchter(s, 0.5, 3.05, 14, { len: 12, deurZ: [1, 6] });
    cockpit(s, { snelheid: 0 });
  });

// =====================================================================
// Oranje knipperlicht, tram van links (nacht)
scene('tram-knipperlicht', 'Een kruispunt met een knipperend oranje licht bij nacht',
  'Zicht door de voorruit bij nacht op een kruispunt in de stad. Rechts voor het kruispunt knippert een oranje verkeerslicht; de andere lichten zijn uit. Er staan geen voorrangsborden. Over de dwarsstraat lopen tramsporen. Van links nadert een tram over die sporen, met brandende koplampen en verlichte ramen.',
  { blok: 'openbaar-spoorvoertuigen-voorrang', bron: ['OPEN-001', 'VOOR-001'] }, (s) => {
    cam(s, 1.6);
    lucht(s, 'nacht'); veld(s, '#2a2a2c');
    grond(s, -3.2, 3.2, 1, 300, '#2e3238');
    grond(s, -80, 80, 17, 28, '#2e3238');
    trottoir(s, 3.2, 6.0, 1, 17, '#5f5d58'); trottoir(s, 3.2, 6.0, 28, 300, '#5f5d58'); trottoir(s, -6.0, -3.2, 1, 17, '#5f5d58'); trottoir(s, -6.0, -3.2, 28, 300, '#5f5d58');
    streepLijn(s, 0, 3, 15, { col: '#c9c9c2' }); streepLijn(s, 0, 30, 200, { col: '#c9c9c2' });
    sporenDwars(s, 22.5, -80, 80, { col: '#7d838c', groef: '#202328' });
    huizen(s, 6.0, 4, 17, { start: 1, kleuren: NACHTHUIS }); huizen(s, 6.0, 28, 150, { start: 3, kleuren: NACHTHUIS });
    huizen(s, -6.0, 4, 17, { start: 2, kleuren: NACHTHUIS }); huizen(s, -6.0, 28, 150, { start: 0, kleuren: NACHTHUIS });
    for (const z of [12, 34, 60]) lantaarn(s, 3.8, z, true);
    { const a = P(s, -80, 5.9, 22.5), b = P(s, 80, 5.9, 22.5); s.add(`<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="#8a8f96" stroke-width="1.2"/>`); }
    tramZij(s, -3.6, 22.5, 'R', { nacht: true });
    const l = licht(s, 3.8, 15.5, 'o');
    s.add(`<circle cx="${f(l.x)}" cy="${f(l.top + 0.5 * l.kk)}" r="${f(0.6 * l.kk)}" fill="#ffae1a" opacity=".25"/>`);
    s.add(`<rect x="0" y="0" width="800" height="600" fill="#000820" opacity=".1"/>`);
    cockpit(s, { snelheid: 30, donker: true });
  });

// =====================================================================
// Over de busstrook naar een oprit
scene('busstrook-oprit', 'Een busstrook en een oprit rechts',
  'Zicht door de voorruit op een stadsweg. Rechts van jouw rijstrook ligt een busstrook, afgebakend met een brede onderbroken witte streep en met het woord BUS op het wegdek; verderop rechts staat een blauw bord met een bus en het woord BUS. Vlak voor je rechts is een oprit naar de parking van een bedrijf: het trottoir is daar verlaagd en anders geplaveid, en tussen twee bakstenen pijlers staat een open poort; op de rechterpijler hangt een blauw bordje met een witte P. Er is hier geen kruispunt. Op het dashboard knippert de rechter richtingaanwijzer. Er rijdt geen bus.',
  { blok: 'openbaar-busstrook-afslaan', bron: ['OPEN-001', 'OPEN-002'] }, (s) => {
    cam(s, 1.65);
    lucht(s, 'schemer'); veld(s, '#9a968e');
    const O1 = 15.5, O2 = 21.5; // oprit tussen deze afstanden
    grond(s, -3.3, 6.6, 1, 300, '#555a62');
    // binnenplaats achter de poort, met de zijmuur van het volgende pand
    grond(s, 9.4, 16, O1, O2, '#7b7f86');
    frontvlak(s, 9.4, 16, 0, 2.0, O2, '#d8c7a6', 'stroke="#5a4a40" stroke-width="0.6"');
    trottoir(s, 6.6, 9.4, 1, O1); trottoir(s, 6.6, 9.4, O2, 300); trottoir(s, -6.1, -3.3, 1, 300);
    // verlaagd trottoir met andere klinkers en een lage boordsteen
    grond(s, 6.6, 9.4, O1, O2, '#b56f58');
    for (let z = O1 + 0.5; z < O2; z += 0.5) grond(s, 6.6, 9.4, z - 0.02, z + 0.02, '#8d5242');
    zijvlak(s, 6.6, O1, O2, 0, 0.035, '#e6e2da');
    zijvlak(s, 6.6, O1 - 0.6, O1, 0, 0.14, '#9c9890'); // schuine overgang
    streepLijn(s, 0, 3, 220);
    streepLijn(s, 3.3, 2, 250, { w: 0.3, l: 3, g: 3 });
    for (const Z of [8, 34]) { const c = P(s, 4.95, 0, Z), kk = k(Z); s.add(`<text x="0" y="0" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="${f(1.3 * kk)}" fill="#f4f4f0" transform="translate(${f(c[0])} ${f(c[1])}) scale(1 0.3)">BUS</text>`); }
    huizen(s, 9.4, 4, O1 - 0.5, { start: 0 }); huizen(s, 9.4, O2 + 0.5, 150, { start: 3 }); huizen(s, -6.1, 4, 150, { start: 2 });
    // open poort: twee vleugels naar binnen gedraaid
    for (const z of [O1 + 0.1, O2 - 0.1]) {
      frontvlak(s, 9.6, 11.6, 0.1, 1.7, z, 'none', 'stroke="#1d2126" stroke-width="2"');
      const a = P(s, 9.6, 1.7, z), b = P(s, 11.6, 0.1, z);
      for (let i = 1; i < 8; i++) { const x = a[0] + (b[0] - a[0]) * i / 8; s.add(`<line x1="${f(x)}" y1="${f(a[1])}" x2="${f(x)}" y2="${f(b[1])}" stroke="#1d2126" stroke-width="1.6"/>`); }
    }
    // bakstenen pijlers met witte afdekplaat
    for (const [z1, z2] of [[O1 - 0.5, O1], [O2, O2 + 0.5]]) {
      zijvlak(s, 9.4, z1, z2, 0, 2.3, '#a5543c', 'stroke="#5a2a1c" stroke-width="0.8"');
      frontvlak(s, 9.4, 9.9, 0, 2.3, z1, '#b65f44', 'stroke="#5a2a1c" stroke-width="0.8"');
      frontvlak(s, 9.3, 10.0, 2.3, 2.45, z1, '#eeeeea', 'stroke="#777" stroke-width="0.6"');
    }
    // blauw P-bordje op de rechterpijler (achterste pijler, naar de weg gekeerd)
    { const kk = k(O2), c = P(s, 9.38, 1.75, O2 + 0.25); s.add(`<rect x="${f(c[0] - 0.22 * kk)}" y="${f(c[1] - 0.22 * kk)}" width="${f(0.44 * kk)}" height="${f(0.44 * kk)}" rx="${f(0.04 * kk)}" fill="#1f5fbf" stroke="#fff" stroke-width="${f(0.03 * kk)}"/><text x="${f(c[0])}" y="${f(c[1] + 0.13 * kk)}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="${f(0.36 * kk)}" fill="#fff">P</text>`); }
    bord(s, 'F17', 7.0, 27, { b: 1.2, yb: 2.0 });
    autoAchter(s, 1.65, 38, '#9aa3ad');
    cockpit(s, { snelheid: 20 });
    pijlDash(s, 'R');
  });

// =====================================================================
// Tramhalte met vluchtheuvel: reizigers op het zebrapad
scene('halte-zebra', 'Reizigers steken over aan een tramhalte',
  'Zicht door de voorruit bij valavond in een stadsstraat. Links voor je staat een tram stil aan een halte; tussen de tram en jouw rijstrook ligt een verhoogde vluchtheuvel. Net voor je ligt een zebrapad van de vluchtheuvel naar het trottoir rechts. Twee reizigers die uit de tram komen, stappen op het zebrapad en steken over naar het trottoir.',
  { blok: 'openbaar-tramhalte', bron: ['OPEN-001', 'KWET-001'] }, (s) => {
    cam(s, 4.8);
    lucht(s, 'schemer'); veld(s, '#9a968e');
    grond(s, -7.4, 6.4, 1, 300, '#50555c');
    trottoir(s, 6.4, 9.2, 1, 300); trottoir(s, -10, -7.4, 1, 300);
    sporen(s, 0, 2, 260); sporen(s, -3.0, 2, 260);
    grond(s, 1.4, 3.1, 15, 40, '#b9b5ab'); zijvlak(s, 3.1, 15, 40, 0, 0.2, '#9c9890'); frontvlak(s, 1.4, 3.1, 0, 0.2, 15, '#9c9890');
    zebra(s, 3.1, 6.4, 11, 3);
    huizen(s, 9.2, 4, 150, { start: 4 }); huizen(s, -10, 4, 150, { start: 2 });
    bovenleiding(s, -7.9, 9.7, [16, 46, 76], [0, -3.0]);
    tramAchter(s, -1.2, 1.2, 14, 30, { deurZ: [2, 10, 18] });
    haltepaal(s, 2.6, 33, { tram: true });
    persoon(s, 2.4, 20, { jas: '#5a6fa8' });
    persoon(s, 4.2, 12.3, { jas: '#c0392b', haar: '#d9b36a' });
    persoon(s, 3.6, 12.8, { jas: '#2e7d5a', l: 1.65, tas: '#555' });
    cockpit(s, { snelheid: 20 });
  });

// =====================================================================
// Eenrichtingsstraat: tram aan de halte, reizigers stappen rechts uit; jij rijdt links
scene('halte-links-voorbij', 'Een tram aan een halte in een straat met eenrichtingsverkeer',
  'Zicht door de voorruit in een brede straat met eenrichtingsverkeer; links staat een blauw vierkant bord met een witte pijl naar boven. Het tramspoor ligt rechts in de rijbaan, vlak bij het trottoir. Daarop staat een tram stil aan een halte zonder vluchtheuvel. De deuren aan de rechterkant zijn open: reizigers stappen uit naar het trottoir. Jij rijdt links van het spoor; links van de tram is de rijbaan vrij.',
  { blok: 'openbaar-tramhalte', bron: ['OPEN-001', 'KWET-001'] }, (s) => {
    cam(s, -1.4);
    lucht(s, 'regen'); veld(s, '#9a968e');
    grond(s, -3.6, 4.6, 1, 300, '#4f545b');
    trottoir(s, 4.6, 7.4, 1, 300); trottoir(s, -6.4, -3.6, 1, 300);
    sporen(s, 3.2, 2, 260);
    huizen(s, 7.4, 4, 150, { start: 1 }); huizen(s, -6.4, 4, 150, { start: 3 });
    bovenleiding(s, -6.9, 7.9, [10, 40, 70, 100], [3.2]);
    haltepaal(s, 5.0, 12, { tram: true });
    bord(s, 'F19', -4.0, 12, { b: 0.7, yb: 2.0 });
    tramAchter(s, 2.0, 4.4, 14, 30, { deurZ: [2, 10, 18] });
    persoon(s, 5.2, 18, { jas: '#c0392b' }); persoon(s, 5.6, 20.5, { jas: '#2e4a7a', tas: '#e2b021' }); persoon(s, 4.9, 26, { jas: '#7a4a9a', l: 1.6 });
    regen(s, 170, 9);
    cockpit(s, { snelheid: 30 });
  });

// =====================================================================
// Autocar langs een landelijke weg, reizigers stappen uit
scene('autocar-uitstappen', 'Een touringbus langs een landelijke weg',
  'Zicht door de voorruit op een landelijke weg buiten de bebouwde kom, bij zonnig weer. Rechts voor je staat een touringbus stil op een verharde strook naast de weg. Reizigers stappen uit en staan naast de bus in de berm. Er staat geen haltepaal. Er komt geen verkeer tegemoet.',
  { blok: 'openbaar-tramhalte', bron: ['OPEN-001', 'KWET-001'] }, (s) => {
    cam(s, 1.6);
    lucht(s); veld(s);
    grond(s, -3.2, 3.2, 1, 300, '#5b6068');
    grond(s, 3.2, 6.2, 8, 40, '#8a8780');
    volleLijn(s, 3.05, 2, 300); volleLijn(s, -3.05, 2, 300); streepLijn(s, 0, 3, 220);
    for (const z of [45, 70, 100]) { boom(s, 8, z); boom(s, -7, z + 12); }
    for (const z of [20, 34]) boom(s, -7, z);
    bakAchter(s, 3.4, 5.95, 14, 12.5, 3.7, '#7a1f2b', { zij: '#8a2533' });
    frontvlak(s, 3.6, 5.75, 1.6, 3.3, 14, '#18222c');
    frontvlak(s, 3.4, 5.95, 0.9, 1.1, 14, '#c9ccd1');
    persoon(s, 6.6, 16, { jas: '#2e7d5a', tas: '#555' }); persoon(s, 7.2, 18, { jas: '#e2b021' }); persoon(s, 6.4, 20.5, { jas: '#3d5a8a', l: 1.65 });
    cockpit(s, { snelheid: 70 });
  });

// =====================================================================
// Registratie
REG.sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-examen-ov.json'), JSON.stringify(REG, null, 1) + '\n');
console.log(REG.length + ' beelden');
