'use strict';
// Beelden voor de examenmodus, thema 'brussel' (rijden in de stad). Realistische scènes vanuit de
// bestuurdersplaats (zicht door de voorruit, met dashboard) of schuin van bovenaf.
// Genereert site/img/schemas/schema-ex-brussel-*.svg en data/schemas-extra-examen-brussel.json (type 'oefening').
// Gebruik: node scripts/schemas/examen-brussel.js
// Regels: rechts rijdend verkeer (België), rotondes tegen de klok in, geen tekst of tekens die het antwoord
// verraden, geen bordcodes of artikelnummers in zichtbare tekst, elke SVG heeft <title> + <desc> die het
// antwoord niet geven.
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

function scene(naam, titel, desc, meta, draw) {
  const s = new Svg('schema-ex-brussel-' + naam, titel, desc, { w: W, h: H, bg: 'none' });
  draw(s);
  return done(s, meta);
}

// standaard straat in de bebouwde kom: rijbaan X -3.2..3.2, trottoirs, huizen
function stadsstraat(s, o = {}) {
  const L = o.L || -3.2, R = o.R || 3.2;
  lucht(s, o.lucht || 'dag'); veld(s, '#9a968e');
  grond(s, L, R, 1, 300, o.wegKleur || '#5b6068');
  trottoir(s, R, R + 2.6, 1, 300); trottoir(s, L - 2.6, L, 1, 300);
  if (o.midden !== false) streepLijn(s, (L + R) / 2, 4, 200);
  huizen(s, R + 2.6, 6, 140, { start: 1 }); huizen(s, L - 2.6, 6, 140, { start: 4 });
}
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
// extra hulpfuncties voor de Brusselse stadsscènes
// =====================================================================
const ratioCache = {};
function ratio(code) {
  if (!ratioCache[code]) {
    const t = fs.readFileSync(path.join(BORDEN, code + '.svg'), 'utf8');
    const m = t.match(/viewBox="\s*([-\d.]+)[\s,]+([-\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/);
    ratioCache[code] = m ? (+m[4] / +m[3]) : 1;
  }
  return ratioCache[code];
}
function bordImg(s, code, cx, top, wpx) {
  const h = wpx * ratio(code);
  s.borden.add(code);
  s.add(`<image href="${bordData(code)}" x="${f(cx - wpx / 2)}" y="${f(top)}" width="${f(wpx)}" height="${f(h)}" preserveAspectRatio="xMidYMid meet"/>`);
  return h;
}
// paal met borden van boven naar onder; items: {code, b} of {draw:(s,cx,top,wpx)=>hpx, b}
function stapel(s, X, Z, items, o = {}) {
  const kk = k(Z), top = P(s, X, o.top || 3.0, Z), g = P(s, X, 0, Z);
  s.add(`<rect x="${f(g[0] - 0.04 * kk)}" y="${f(top[1])}" width="${f(Math.max(1.2, 0.08 * kk))}" height="${f(g[1] - top[1])}" fill="#8d949e"/>`);
  let y = top[1];
  for (const it of items) {
    const w = it.b * kk;
    const h = it.draw ? it.draw(s, g[0], y, w) : bordImg(s, it.code, g[0], y, w);
    y += h + 0.04 * kk;
  }
}
// fietssymbool (zijaanzicht) gecentreerd op cx, cy met breedte w
function fietsIcoon(s, cx, cy, w, col = '#111') {
  const r = w * 0.2, d = w * 0.3, sw = Math.max(0.8, w * 0.06);
  s.add(`<g fill="none" stroke="${col}" stroke-width="${f(sw)}" stroke-linecap="round" stroke-linejoin="round">`
    + `<circle cx="${f(cx - d)}" cy="${f(cy + r * 0.4)}" r="${f(r)}"/><circle cx="${f(cx + d)}" cy="${f(cy + r * 0.4)}" r="${f(r)}"/>`
    + `<path d="M ${f(cx - d)} ${f(cy + r * 0.4)} L ${f(cx - w * 0.05)} ${f(cy + r * 0.4)} L ${f(cx + w * 0.17)} ${f(cy - r * 0.6)} L ${f(cx - w * 0.15)} ${f(cy - r * 0.6)} Z M ${f(cx + w * 0.17)} ${f(cy - r * 0.6)} L ${f(cx + d)} ${f(cy + r * 0.4)} M ${f(cx - w * 0.15)} ${f(cy - r * 0.6)} L ${f(cx - w * 0.18)} ${f(cy - r * 1.0)} M ${f(cx + w * 0.17)} ${f(cy - r * 0.6)} L ${f(cx + w * 0.14)} ${f(cy - r * 1.2)} L ${f(cx + w * 0.24)} ${f(cy - r * 1.25)}"/></g>`);
}
// wit onderbord met een fietssymbool
function onderbordFiets(s, cx, top, w) {
  const h = w * 0.55;
  s.add(`<rect x="${f(cx - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" rx="${f(w * 0.05)}" fill="#fff" stroke="#222" stroke-width="${f(Math.max(0.6, w * 0.02))}"/>`);
  fietsIcoon(s, cx, top + h * 0.52, w * 0.62);
  return h;
}
// wit onderbord met een grote blauwe parkeerschijf
function onderbordSchijf(s, cx, top, w) {
  const h = w * 1.05, sw = Math.max(0.6, w * 0.02);
  s.add(`<rect x="${f(cx - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" rx="${f(w * 0.05)}" fill="#fff" stroke="#222" stroke-width="${f(sw)}"/>`);
  const cw = w * 0.7, ch = h * 0.88, x0 = cx - cw / 2, y0 = top + (h - ch) / 2;
  s.add(`<rect x="${f(x0)}" y="${f(y0)}" width="${f(cw)}" height="${f(ch)}" rx="${f(cw * 0.06)}" fill="#1f4fd8"/>`);
  // inkeping bovenaan
  s.add(`<path d="M ${f(cx - cw * 0.16)} ${f(y0)} Q ${f(cx)} ${f(y0 + ch * 0.07)} ${f(cx + cw * 0.16)} ${f(y0)} Z" fill="#fff"/>`);
  // drie witte streepjes (tijdschaal)
  for (let i = 0; i < 3; i++) s.add(`<rect x="${f(x0 + cw * 0.14)}" y="${f(y0 + ch * (0.12 + i * 0.07))}" width="${f(cw * 0.72)}" height="${f(ch * 0.035)}" fill="#fff"/>`);
  // pijl naar beneden
  s.add(`<polygon points="${f(cx - cw * 0.12)},${f(y0 + ch * 0.36)} ${f(cx + cw * 0.12)},${f(y0 + ch * 0.36)} ${f(cx)},${f(y0 + ch * 0.5)}" fill="#fff"/>`);
  // venster van de schijf: witte halve schijf met de platte kant boven
  { const r = cw * 0.34, cy = y0 + ch * 0.53; s.add(`<path d="M ${f(cx - r)} ${f(cy)} A ${f(r)} ${f(r * 0.62)} 0 0 0 ${f(cx + r)} ${f(cy)} Z" fill="#fff"/>`); }
  // kleine P onderaan
  s.add(`<rect x="${f(cx - cw * 0.11)}" y="${f(y0 + ch * 0.76)}" width="${f(cw * 0.22)}" height="${f(ch * 0.17)}" fill="none" stroke="#fff" stroke-width="${f(Math.max(0.6, cw * 0.025))}"/>`);
  s.add(`<text x="${f(cx)}" y="${f(y0 + ch * 0.9)}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="${f(ch * 0.13)}" fill="#fff">P</text>`);
  return h;
}
// bebouwde-kombord met de naam Brussel (wit bord, zwarte rand, silhouet)
function komBord(s, cx, top, w) {
  const h = bordImg(s, 'F1a_horizontaal', cx, top, w);
  s.add(`<rect x="${f(cx - w * 0.36)}" y="${f(top + h * 0.1)}" width="${f(w * 0.72)}" height="${f(h * 0.24)}" fill="#fff"/>`);
  s.add(`<text x="${f(cx)}" y="${f(top + h * 0.3)}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="${f(h * 0.2)}" fill="#111">Brussel</text>`);
  return h;
}
// verkeerslicht op paal (X,Z), t = {r,o,g}
function licht(s, X, Z, t = {}, o = {}) {
  const kk = k(Z), g = P(s, X, 0, Z), hoog = o.h || 3.0;
  const top = P(s, X, hoog, Z)[1];
  const bw = 0.36 * kk * (o.sc || 1.4), bh = 1.0 * kk * (o.sc || 1.4);
  s.add(`<rect x="${f(g[0] - 0.05 * kk)}" y="${f(top + bh * 0.5)}" width="${f(Math.max(1.2, 0.1 * kk))}" height="${f(g[1] - top - bh * 0.5)}" fill="#59606b"/>`);
  s.add(`<rect x="${f(g[0] - bw / 2)}" y="${f(top)}" width="${f(bw)}" height="${f(bh)}" rx="${f(bw * 0.15)}" fill="#1e2228" stroke="#f2c230" stroke-width="${f(Math.max(0.8, bw * 0.06))}"/>`);
  const r = bw * 0.32;
  const lamp = (cy, kl, aan) => {
    const off = { r: '#3a1414', o: '#3a2a10', g: '#10301c' }[kl], on = { r: '#ff3b30', o: '#ffae1a', g: '#3dff7a' }[kl];
    if (aan) s.add(`<circle cx="${f(g[0])}" cy="${f(cy)}" r="${f(r * 2.1)}" fill="${on}" opacity=".28"/>`);
    s.add(`<circle cx="${f(g[0])}" cy="${f(cy)}" r="${f(r)}" fill="${aan ? on : off}"/>`);
  };
  lamp(top + bh * 0.19, 'r', t.r); lamp(top + bh * 0.5, 'o', t.o); lamp(top + bh * 0.81, 'g', t.g);
}
// stopstreep dwars over X1..X2 op afstand Z
function stopstreep(s, X1, X2, Z, d = 0.3) { grond(s, X1, X2, Z, Z + d, '#f4f4f0'); }
// plat fietssymbool op het wegdek
function fietsGrond(s, X, Z, b = 1.4) {
  const c = P(s, X, 0, Z), kk = k(Z), w = b * kk;
  s.add(`<g transform="translate(${f(c[0])} ${f(c[1])}) scale(1 0.32) translate(${f(-c[0])} ${f(-c[1])})">`);
  fietsIcoon(s, c[0], c[1] - w * 0.15, w, '#f4f4f0');
  s.add('</g>');
}
// tekst plat op het wegdek
function grondTekst(s, X, Z, txt, h = 1.3, col = '#f4f4f0', o = {}) {
  const c = P(s, X, 0, Z), kk = k(Z);
  s.add(`<text x="0" y="0" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="${f(h * kk)}" fill="${col}" transform="translate(${f(c[0])} ${f(c[1])}) scale(1 ${o.sy || 0.3})">${txt}</text>`);
}
// agent met fluohesje (vooraanzicht), houding 'rechtop' of 'horizontaal'
function agent(s, X, Z, houding) {
  const kk = k(Z), g = P(s, X, 0, Z), cx = g[0], gy = g[1], w = Math.max(1, 0.05 * kk);
  const L = (a, b, c, col, sw) => s.add(`<line x1="${f(a)}" y1="${f(b)}" x2="${f(c[0])}" y2="${f(c[1])}" stroke="${col}" stroke-width="${f(sw)}" stroke-linecap="round"/>`);
  s.add(`<ellipse cx="${f(cx)}" cy="${f(gy)}" rx="${f(0.4 * kk)}" ry="${f(0.06 * kk)}" fill="#000" opacity=".3"/>`);
  L(cx - 0.1 * kk, gy, [cx - 0.08 * kk, gy - 0.9 * kk], '#1f2a44', w * 3.4);
  L(cx + 0.1 * kk, gy, [cx + 0.08 * kk, gy - 0.9 * kk], '#1f2a44', w * 3.4);
  s.add(`<rect x="${f(cx - 0.24 * kk)}" y="${f(gy - 1.55 * kk)}" width="${f(0.48 * kk)}" height="${f(0.72 * kk)}" rx="${f(0.08 * kk)}" fill="#d9f20f" stroke="#7a8a10" stroke-width="${f(Math.max(0.6, 0.02 * kk))}"/>`);
  s.add(`<rect x="${f(cx - 0.24 * kk)}" y="${f(gy - 1.17 * kk)}" width="${f(0.48 * kk)}" height="${f(0.12 * kk)}" fill="#1d3f8f"/>`);
  s.add(`<text x="${f(cx)}" y="${f(gy - 1.08 * kk)}" font-family="Arial, sans-serif" font-weight="800" font-size="${f(0.1 * kk)}" fill="#fff" text-anchor="middle">POLITIE</text>`);
  const arm = (a, b, c) => { L(a[0], a[1], b, '#1f2a44', w * 2.4); L(b[0], b[1], c, '#1f2a44', w * 2.2); s.add(`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(0.06 * kk)}" fill="#f4f4f0"/>`); };
  const sl = [cx - 0.22 * kk, gy - 1.5 * kk], sr = [cx + 0.22 * kk, gy - 1.5 * kk];
  if (houding === 'rechtop') {
    arm(sl, [cx - 0.26 * kk, gy - 1.2 * kk], [cx - 0.26 * kk, gy - 0.92 * kk]);
    arm(sr, [cx + 0.26 * kk, gy - 1.85 * kk], [cx + 0.26 * kk, gy - 2.2 * kk]);
  } else {
    arm(sl, [cx - 0.55 * kk, gy - 1.49 * kk], [cx - 0.9 * kk, gy - 1.48 * kk]);
    arm(sr, [cx + 0.55 * kk, gy - 1.49 * kk], [cx + 0.9 * kk, gy - 1.48 * kk]);
  }
  s.add(`<circle cx="${f(cx)}" cy="${f(gy - 1.68 * kk)}" r="${f(0.13 * kk)}" fill="#f1c9a5"/>`);
  s.add(`<rect x="${f(cx - 0.16 * kk)}" y="${f(gy - 1.86 * kk)}" width="${f(0.32 * kk)}" height="${f(0.1 * kk)}" fill="#1f2a44"/><rect x="${f(cx - 0.18 * kk)}" y="${f(gy - 1.78 * kk)}" width="${f(0.36 * kk)}" height="${f(0.03 * kk)}" fill="#1f2a44"/>`);
}
// voetganger in zijaanzicht (loopt naar links: dir -1, naar rechts: 1)
function loper(s, X, Z, dir, o = {}) {
  const kk = k(Z), g = P(s, X, 0, Z), x = g[0], y = g[1], sc = (o.l || 1.75) * kk;
  const jas = o.jas || '#3d5a8a', broek = o.broek || '#2a2f3a';
  s.add(`<line x1="${f(x)}" y1="${f(y - sc * 0.47)}" x2="${f(x + dir * sc * 0.14)}" y2="${f(y)}" stroke="${broek}" stroke-width="${f(sc * 0.08)}" stroke-linecap="round"/>`);
  s.add(`<line x1="${f(x)}" y1="${f(y - sc * 0.47)}" x2="${f(x - dir * sc * 0.12)}" y2="${f(y)}" stroke="${broek}" stroke-width="${f(sc * 0.08)}" stroke-linecap="round"/>`);
  s.add(`<rect x="${f(x - sc * 0.08)}" y="${f(y - sc * 0.84)}" width="${f(sc * 0.16)}" height="${f(sc * 0.4)}" rx="${f(sc * 0.05)}" fill="${jas}"/>`);
  s.add(`<line x1="${f(x)}" y1="${f(y - sc * 0.78)}" x2="${f(x + dir * sc * 0.12)}" y2="${f(y - sc * 0.5)}" stroke="${jas}" stroke-width="${f(sc * 0.06)}" stroke-linecap="round"/>`);
  if (o.tas) s.add(`<rect x="${f(x - dir * sc * 0.2)}" y="${f(y - sc * 0.6)}" width="${f(sc * 0.12)}" height="${f(sc * 0.16)}" fill="${o.tas}"/>`);
  s.add(`<circle cx="${f(x + dir * sc * 0.01)}" cy="${f(y - sc * 0.92)}" r="${f(sc * 0.075)}" fill="#e7b896"/>`);
  s.add(`<path d="M ${f(x - sc * 0.075)} ${f(y - sc * 0.93)} A ${f(sc * 0.075)} ${f(sc * 0.075)} 0 0 1 ${f(x + sc * 0.075)} ${f(y - sc * 0.93)} Z" fill="${o.haar || '#4a3426'}"/>`);
}
// fietser in zijaanzicht (rijdt naar links: dir -1, naar rechts: 1)
function fietserZij(s, X, Z, dir, o = {}) {
  const kk = k(Z), g = P(s, X, 0, Z), x = g[0], y = g[1];
  const r = 0.34 * kk, d = 0.55 * kk;
  const vw = x + dir * d, aw = x - dir * d;
  const sw = Math.max(1, 0.05 * kk);
  s.add(`<g fill="none" stroke="#1b1d22" stroke-width="${f(sw)}"><circle cx="${f(vw)}" cy="${f(y - r)}" r="${f(r)}"/><circle cx="${f(aw)}" cy="${f(y - r)}" r="${f(r)}"/></g>`);
  const trap = [x, y - r], zadel = [x - dir * 0.12 * kk, y - 0.95 * kk], stuur = [x + dir * 0.38 * kk, y - 1.0 * kk];
  s.add(`<path d="M ${f(aw)} ${f(y - r)} L ${f(trap[0])} ${f(trap[1])} L ${f(zadel[0])} ${f(zadel[1])} Z M ${f(trap[0])} ${f(trap[1])} L ${f(stuur[0])} ${f(stuur[1])} L ${f(vw)} ${f(y - r)} M ${f(zadel[0])} ${f(zadel[1])} L ${f(stuur[0])} ${f(stuur[1])}" fill="none" stroke="${o.kader || '#1f6fbf'}" stroke-width="${f(sw)}"/>`);
  const heup = [zadel[0], zadel[1] - 0.05 * kk], sch = [x + dir * 0.12 * kk, y - 1.5 * kk];
  s.add(`<line x1="${f(heup[0])}" y1="${f(heup[1])}" x2="${f(trap[0] + dir * 0.1 * kk)}" y2="${f(trap[1] - 0.2 * kk)}" stroke="${o.broek || '#263040'}" stroke-width="${f(0.12 * kk)}" stroke-linecap="round"/>`);
  s.add(`<line x1="${f(trap[0] + dir * 0.1 * kk)}" y1="${f(trap[1] - 0.2 * kk)}" x2="${f(trap[0])}" y2="${f(trap[1] + 0.12 * kk)}" stroke="${o.broek || '#263040'}" stroke-width="${f(0.1 * kk)}" stroke-linecap="round"/>`);
  s.add(`<line x1="${f(heup[0])}" y1="${f(heup[1])}" x2="${f(sch[0])}" y2="${f(sch[1])}" stroke="${o.jas || '#c0392b'}" stroke-width="${f(0.26 * kk)}" stroke-linecap="round"/>`);
  s.add(`<line x1="${f(sch[0])}" y1="${f(sch[1] + 0.05 * kk)}" x2="${f(stuur[0])}" y2="${f(stuur[1])}" stroke="${o.jas || '#c0392b'}" stroke-width="${f(0.08 * kk)}" stroke-linecap="round"/>`);
  s.add(`<circle cx="${f(sch[0] + dir * 0.06 * kk)}" cy="${f(sch[1] - 0.18 * kk)}" r="${f(0.12 * kk)}" fill="#e7b896"/>`);
  s.add(`<path d="M ${f(sch[0] + dir * 0.06 * kk - 0.14 * kk)} ${f(sch[1] - 0.18 * kk)} A ${f(0.14 * kk)} ${f(0.14 * kk)} 0 0 1 ${f(sch[0] + dir * 0.06 * kk + 0.14 * kk)} ${f(sch[1] - 0.18 * kk)} Z" fill="${o.helm || '#2e9e6a'}"/>`);
}
// zijkant van een auto die dwars rijdt (naar links: dir -1)
function autoDwars(s, X, Z, dir, kleur) {
  const kk = k(Z), g = P(s, X, 0, Z), x = g[0], y = g[1], L = 4.2 * kk, Hh = 1.45 * kk;
  const x0 = x - L / 2;
  s.add(`<path d="M ${f(x0)} ${f(y - 0.25 * kk)} L ${f(x0)} ${f(y - 0.8 * kk)} L ${f(x0 + L * (dir < 0 ? 0.3 : 0.22))} ${f(y - 0.85 * kk)} L ${f(x0 + L * (dir < 0 ? 0.38 : 0.3))} ${f(y - Hh)} L ${f(x0 + L * (dir < 0 ? 0.72 : 0.62))} ${f(y - Hh)} L ${f(x0 + L * (dir < 0 ? 0.82 : 0.72))} ${f(y - 0.85 * kk)} L ${f(x0 + L)} ${f(y - 0.75 * kk)} L ${f(x0 + L)} ${f(y - 0.25 * kk)} Z" fill="${kleur}" stroke="#20242b" stroke-width="1"/>`);
  s.add(`<path d="M ${f(x0 + L * (dir < 0 ? 0.4 : 0.32))} ${f(y - Hh * 0.93)} L ${f(x0 + L * (dir < 0 ? 0.7 : 0.6))} ${f(y - Hh * 0.93)} L ${f(x0 + L * (dir < 0 ? 0.78 : 0.68))} ${f(y - 0.88 * kk)} L ${f(x0 + L * (dir < 0 ? 0.34 : 0.26))} ${f(y - 0.88 * kk)} Z" fill="#3b4a5a"/>`);
  for (const wx of [x0 + L * 0.2, x0 + L * 0.8]) s.add(`<circle cx="${f(wx)}" cy="${f(y - 0.3 * kk)}" r="${f(0.3 * kk)}" fill="#15181d"/>`);
}
// straatnaambordje is overbodig; wel een kruispunt: zijstraten links en rechts tussen Z1 en Z2
function zijstraten(s, L, R, Z1, Z2, o = {}) {
  if (o.rechts !== false) { grond(s, R, R + 40, Z1, Z2, o.kleur || '#5b6068'); }
  if (o.links !== false) { grond(s, L - 40, L, Z1, Z2, o.kleur || '#5b6068'); }
}

// =====================================================================
// SCÈNES
// =====================================================================

// Einde zone 30 in een stadsstraat
scene('einde-zone30', 'Een bord einde zone 30 in een stadsstraat',
  'Zicht door de voorruit in een straat in de stad met huizenrijen aan beide kanten. Rechts staat een wit rechthoekig bord met het woord ZONE en het getal 30 in grijs, doorstreept met een zwarte schuine streep. Na het bord loopt de straat rechtdoor verder; daar is geen ander snelheidsbord te zien.',
  { blok: 'snelheden-brussel-30', bron: ['SNEL-001', 'SNEL-004', 'SNEL-006'] }, (s) => {
    cam(s, 1.5);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.2, 3.2, 1, 300, '#5b6068');
    streepLijn(s, 0, 4, 200);
    trottoir(s, 3.2, 5.8, 1, 300); trottoir(s, -5.8, -3.2, 1, 300);
    huizen(s, 5.8, 4, 160, { start: 1 }); huizen(s, -5.8, 4, 160, { start: 3 });
    boom(s, 4.6, 26); boom(s, -4.6, 34);
    autoVoor(s, -1.6, 55, '#9aa3ad');
    autoAchter(s, 1.6, 40, '#2f6fd6');
    stapel(s, 4.3, 9, [{ code: 'F4b', b: 1.15 }], { top: 3.2 });
    cockpit(s, { snelheid: 26 });
  });

// Brede laan met snelheidsbord 50; verderop een kruispunt met duidelijke zijstraten links en rechts
scene('laan-50', 'Een brede laan met een kruispunt verderop',
  'Zicht door de voorruit op een brede laan in de stad met twee rijstroken in jouw richting en een middenberm met bomen links. Rechts staat een rond bord met het getal 50. Verderop is een kruispunt met verkeerslichten die groen tonen: links en rechts komen brede zijstraten uit, met huizen op de hoeken; in de zijstraat rechts wacht een auto. Na het kruispunt gaat de laan rechtdoor; daar is geen bord te zien.',
  { blok: 'snelheden-c43-zones', bron: ['SNEL-001', 'SNEL-002'] }, (s) => {
    cam(s, 1.7);
    lucht(s); veld(s, '#9a968e');
    const Z1 = 22, Z2 = 37; // kruispunt
    grond(s, -0.2, 6.6, 1, 400, '#5b6068');
    grond(s, -3.2, -0.2, 1, Z1, '#7f9f5e'); grond(s, -3.2, -0.2, Z2, 400, '#7f9f5e');
    grond(s, -3.2, -0.2, Z1, Z2, '#5b6068');
    grond(s, -10, -3.2, 1, 400, '#5b6068');
    zijstraten(s, -10, 6.6, Z1, Z2);
    // trottoirs langs de zijstraten
    for (const [xa, xb] of [[9.4, 60], [-60, -13]]) { grond(s, xa, xb, Z1, Z1 + 2.4, '#c4c1ba'); grond(s, xa, xb, Z2 - 2.4, Z2, '#c4c1ba'); }
    trottoir(s, 6.6, 9.4, 1, Z1); trottoir(s, 6.6, 9.4, Z2, 400); trottoir(s, -13, -10, 1, Z1); trottoir(s, -13, -10, Z2, 400);
    streepLijn(s, 3.2, 3, Z1 - 4); streepLijn(s, 3.2, Z2 + 2, 300);
    // hoekhuizen: gevels evenwijdig met de laan tot aan het kruispunt, daarna de gevels die naar jou toe kijken
    huizen(s, 9.4, 6, Z1, { start: 0, h: 12 }); huizen(s, 9.4, Z2, 220, { start: 3, h: 12 }); huizen(s, -13, 10, Z1, { start: 2, h: 12 }); huizen(s, -13, Z2, 220, { start: 5, h: 12 });
    zijvlak(s, 9.4, Z1, Z1 + 0.01, 0, 12, '#c9b79a');
    frontvlak(s, 9.4, 60, 0, 12, Z2 + 0.2, '#a86b52', 'stroke="#8a7a66" stroke-width="0.8"');
    frontvlak(s, -60, -13, 0, 12, Z2 + 0.2, '#9a5a46', 'stroke="#8a7a66" stroke-width="0.8"');
    for (let x = 11; x < 60; x += 3.5) { frontvlak(s, x, x + 1.4, 1.2, 2.8, Z2 + 0.19, '#33414f'); frontvlak(s, x, x + 1.4, 4.4, 6.0, Z2 + 0.19, '#33414f'); }
    for (let x = -59; x < -14; x += 3.5) { frontvlak(s, x, x + 1.4, 1.2, 2.8, Z2 + 0.19, '#33414f'); frontvlak(s, x, x + 1.4, 4.4, 6.0, Z2 + 0.19, '#33414f'); }
    for (const z of [10, 17, 45, 62, 85]) boom(s, -1.7, z, 6);
    stopstreep(s, -0.2, 6.6, Z1 - 2.2, 0.35);
    licht(s, 7.2, Z1 - 1.2, { g: true }); licht(s, -1.0, Z1 - 1.2, { g: true });
    autoDwars(s, 11.0, Z2 - 3.0, -1, '#d64545');
    autoAchter(s, 4.9, 48, '#2f6fd6');
    autoAchter(s, 1.5, 85, '#ececec');
    stapel(s, 7.0, 14, [{ code: 'C43_50', b: 0.8 }], { top: 2.8 });
    cockpit(s, { snelheid: null });
  });

// Woonerf met P-vakken
scene('woonerf-parkeren', 'Een woonerf met parkeervakken',
  'Zicht door de voorruit bij het inrijden van een straat zonder trottoirs, met een wegdek in rode klinkers. Rechts staat een blauw rechthoekig bord met een huis, een wandelaar, een spelend kind en een auto. Links zijn enkele parkeervakken met witte lijnen en de letter P op de grond; daar staan twee auto’s. Rechts langs de huizen is een lege strook zonder markeringen. Een vrouw met een kinderwagen wandelt verderop.',
  { blok: 'voorrang-woonerf-erf', bron: ['VOOR-001', 'VOOR-007'] }, (s) => {
    cam(s, 0.3);
    lucht(s); veld(s, '#9a968e');
    grond(s, -5.2, 5.2, 1, 300, '#9b5a4a');
    for (let z = 4; z < 120; z += 6) grond(s, -5.2, 5.2, z, z + 0.08, '#8a4d3f');
    huizen(s, 5.2, 6, 160, { start: 1 }); huizen(s, -5.2, 6, 160, { start: 4 });
    // parkeervakken links
    for (const z of [9, 14.5, 20, 25.5]) { grond(s, -5.0, -2.9, z, z + 0.12, '#f4f4f0'); }
    volleLijn(s, -2.9, 9, 25.6, { w: 0.12 });
    grondTekst(s, -3.95, 10.6, 'P', 1.2, '#f4f4f0', { sy: 0.45 });
    autoAchter(s, -3.95, 17.5, '#d64545'); autoAchter(s, -3.95, 23, '#9aa3ad');
    for (const z of [34]) { boom(s, -4.4, z, 4.5); }
    persoon(s, 2.6, 40, { jas: '#7a4a9a' });
    persoon(s, 2.0, 41, { l: 0.9, jas: '#2e9e6a' });
    stapel(s, 4.2, 9, [{ code: 'F12a', b: 1.3 }], { top: 2.7 });
    cockpit(s, { snelheid: 15 });
  });

// Voetgangerszone met uitzondering voor laden en lossen
scene('voetgangerszone', 'De ingang van een winkelstraat',
  'Zicht door de voorruit op de ingang van een winkelstraat zonder trottoirs. Rechts staat een wit bord met het woord ZONE, een blauw vlak met twee voetgangers en een tekst over laden en lossen van 6 tot 10 uur, met onderaan een fiets. In de straat wandelen veel mensen over de hele breedte; aan beide kanten zijn winkels.',
  { blok: 'voetgangerszone-speelstraat-woonerf', bron: ['KWET-001'] }, (s) => {
    cam(s, 0.6);
    lucht(s); veld(s, '#9a968e');
    grond(s, -6, 6, 1, 300, '#5b6068');
    grond(s, -6, 6, 10, 300, '#b9b2a6');
    for (let z = 10; z < 120; z += 4) grond(s, -6, 6, z, z + 0.06, '#a79f92');
    stopstreep(s, -6, 6, 9.8, 0.2);
    huizen(s, 6, 6, 160, { start: 0, kleuren: ['#d8c7a6', '#e0d5c0', '#c9b79a', '#b8664a'] }); huizen(s, -6, 6, 160, { start: 2, kleuren: ['#e0d5c0', '#a86b52', '#d8c7a6', '#c9b79a'] });
    persoon(s, -2.5, 22, { jas: '#c0392b' }); persoon(s, 1.2, 26, { jas: '#2f6fd6', tas: '#f0b429' }); persoon(s, 3.4, 19, { jas: '#2e9e6a' });
    persoon(s, -0.6, 34, { jas: '#7a4a9a' }); persoon(s, 4.6, 40, { jas: '#e0782a' }); persoon(s, -4.4, 30, { jas: '#3d5a8a' });
    persoon(s, 0.4, 16, { jas: '#9a5a46', l: 1.6 });
    stapel(s, 3.1, 7, [{ code: 'F103', b: 1.75 }], { top: 3.45 });
    cockpit(s, { snelheid: 0 });
  });

// Parkeerverbod en laden
scene('parkeerverbod', 'Een bord met een rode schuine streep',
  'Zicht door de voorruit in een stadsstraat. Rechts naast de rijbaan staat op het trottoir een rond blauw bord met een rode rand en één rode schuine streep. Langs de rechterkant is een vrije plaats aan de rand van de rijbaan. Verderop rijden een paar auto’s.',
  { blok: 'stilstaan-parkeren-definities', bron: ['PLAA-001'] }, (s) => {
    cam(s, 1.4);
    stadsstraat(s);
    autoAchter(s, 1.6, 45, '#2f6fd6');
    autoVoor(s, -1.6, 60, '#d64545');
    autoAchter(s, 2.3, 28, '#ececec');
    stapel(s, 3.6, 9, [{ code: 'E1', b: 0.7 }], { top: 2.6 });
    cockpit(s, { snelheid: 20 });
  });

// Parkeerschijf
scene('parkeerschijf', 'Parkeerplaatsen met een blauw bord',
  'Zicht door de voorruit in een stadsstraat met een parkeerstrook langs de rechterkant, afgebakend met een witte lijn. Rechts staat een blauw bord met een witte letter P en daaronder een wit bordje met een grote blauwe parkeerschijf. Er staan enkele auto’s geparkeerd.',
  { blok: 'blauwe-zone-betalend-parkeren', bron: ['PLAA-001'] }, (s) => {
    cam(s, 1.6);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.2, 5.4, 1, 300, '#5b6068');
    trottoir(s, 5.4, 8.0, 1, 300); trottoir(s, -5.8, -3.2, 1, 300);
    streepLijn(s, 0, 4, 200); volleLijn(s, 3.3, 2, 200, { w: 0.15 });
    huizen(s, 8.0, 6, 160, { start: 1 }); huizen(s, -5.8, 6, 160, { start: 4 });
    autoAchter(s, 4.35, 17, '#9aa3ad'); autoAchter(s, 4.35, 30, '#2ea36b'); autoAchter(s, 4.35, 36, '#d64545'); autoAchter(s, 4.35, 48, '#ececec');
    autoVoor(s, -1.6, 75, '#2f6fd6');
    stapel(s, 5.8, 9, [{ code: 'E9a', b: 0.9 }, { draw: onderbordSchijf, b: 1.15 }], { top: 3.75 });
    cockpit(s, { snelheid: 10 });
  });

// Busstrook met fietssymbool en een fietser erop
scene('busstrook-fiets', 'Een fietser op de busstrook',
  'Zicht door de voorruit op een stadsweg. Je rijdt op de gewone rijstrook. Rechts ligt een strook die met een brede onderbroken witte streep is afgebakend; op de grond staat BUS. Rechts staat een blauw bord met het woord BUS en daaronder een wit bordje met een fiets. Op die strook rijdt een fietser in jouw richting, een eindje voor je uit. Verderop komt rechts een zijstraat uit. Op je dashboard brandt de groene pijl naar rechts: je richtingaanwijzer staat aan.',
  { blok: 'afslaan-voorrang-voetgangers', bron: ['KWET-001'] }, (s) => {
    cam(s, 1.4);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.3, 6.6, 1, 300, '#5b6068');
    grond(s, 6.6, 46, 16, 22, '#5b6068');
    trottoir(s, 6.6, 9.4, 1, 16); trottoir(s, 6.6, 9.4, 22, 300); trottoir(s, -6, -3.3, 1, 300);
    volleLijn(s, 0, 2, 250, { w: 0.12 });
    streepLijn(s, 3.3, 2, 15, { w: 0.3, l: 3, g: 3 }); streepLijn(s, 3.3, 23, 250, { w: 0.3, l: 3, g: 3 });
    huizen(s, 9.4, 4, 16, { start: 0 }); huizen(s, 9.4, 22, 160, { start: 3 }); huizen(s, -6, 6, 160, { start: 2 });
    frontvlak(s, 12, 40, 0, 9, 22.5, '#c9b79a', 'stroke="#8a7a66" stroke-width="0.8"');
    grondTekst(s, 4.95, 9, 'BUS');
    autoAchter(s, 1.6, 45, '#9aa3ad');
    autoVoor(s, -1.6, 65, '#2ea36b');
    fietserDetail(s, 5.0, 9.5, { jas: '#2f6fd6', helm: '#f4f4f0' });
    stapel(s, 7.4, 13, [{ code: 'F17', b: 1.0 }, { draw: onderbordFiets, b: 0.75 }], { top: 3.3 });
    cockpit(s, { snelheid: 25, scherm: '<polygon points="520,524 560,524 560,512 590,536 560,560 560,548 520,548" fill="#3ccf5a"/>' });
  });

// Tunnelingang met snelheidsbord 50
scene('tunnel-50', 'De ingang van een tunnel in de stad',
  'Zicht door de voorruit op een weg die naar beneden loopt naar de ingang van een tunnel in de stad. Je rijdt op de rechtse van twee rijstroken. Rechts staat vlak voor de tunnel een rond bord met het getal 50. Boven op de tunnel zie je gebouwen en bomen.',
  { blok: 'snelheden-c43-zones', bron: ['SNEL-001', 'SNEL-002'] }, (s) => {
    cam(s, 1.6);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.4, 3.4, 1, 60, '#5b6068');
    // keermuren
    zijvlak(s, 4.2, 1, 60, 0, 3.2, '#b4ab9b', 'stroke="#7a7266" stroke-width="0.6"');
    zijvlak(s, -4.2, 1, 60, 0, 3.2, '#b4ab9b', 'stroke="#7a7266" stroke-width="0.6"');
    grond(s, 3.4, 4.2, 1, 60, '#8d949e'); grond(s, -4.2, -3.4, 1, 60, '#8d949e');
    // tunnelfront
    frontvlak(s, -8, 9, 0, 9, 60, '#a79f8f', 'stroke="#6f685c" stroke-width="1"');
    frontvlak(s, -4.2, 4.2, 0, 4.6, 60, '#121418');
    for (let x = -3.8; x < 3.8; x += 1.2) { const a = P(s, x, 4.5, 60); s.add(`<rect x="${f(a[0])}" y="${f(a[1])}" width="${f(0.6 * k(60))}" height="${f(0.12 * k(60))}" fill="#fff4c8"/>`); }
    autoAchter(s, -1.7, 55, '#d64545');
    volleLijn(s, 3.2, 1, 60, { w: 0.12 }); volleLijn(s, -3.2, 1, 60, { w: 0.12 });
    streepLijn(s, 0, 3, 59);
    for (const [x, h] of [[-12, 14], [-4, 18], [6, 12], [13, 16]]) frontvlak(s, x, x + 7, 9, 9 + h, 75, '#c9b79a', 'stroke="#8a7a66" stroke-width="0.8"');
    boom(s, -9, 62, 6); boom(s, 9, 62, 6);
    stapel(s, 3.8, 16, [{ code: 'C43_50', b: 0.75 }], { top: 2.8 });
    cockpit(s, { snelheid: null });
  });

// Fietser komt van rechts uit een straat met beperkt eenrichtingsverkeer
scene('fietser-rechts', 'Een fietser komt van rechts uit een zijstraat',
  'Zicht door de voorruit in een stadsstraat. Verderop is een kruispunt zonder verkeerslichten, zonder markeringen en zonder voorrangsborden voor jou. Rechts komt een smalle zijstraat uit. Op de hoek van die zijstraat staat een rond rood bord met een witte horizontale balk, met daaronder een wit bordje met het woord UITGEZONDERD en een fiets. Uit die zijstraat komt een fietser die naar het kruispunt rijdt.',
  { blok: 'borden-verbod-toegang', bron: ['BORD-001'] }, (s) => {
    cam(s, 1.5);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.2, 3.2, 1, 300, '#5b6068');
    zijstraten(s, -3.2, 3.2, 12.5, 19);
    trottoir(s, 3.2, 5.8, 1, 12.5); trottoir(s, 3.2, 5.8, 19, 300); trottoir(s, -5.8, -3.2, 1, 12.5); trottoir(s, -5.8, -3.2, 19, 300);
    huizen(s, 5.8, 4, 12.5, { start: 1 }); huizen(s, 5.8, 19, 160, { start: 3 }); huizen(s, -5.8, 4, 12.5, { start: 4 }); huizen(s, -5.8, 19, 160, { start: 0 });
    frontvlak(s, 9.0, 30, 0, 9, 19.5, '#c9b79a', 'stroke="#8a7a66" stroke-width="0.8"');
    frontvlak(s, -30, -9.0, 0, 9, 19.5, '#d8c7a6', 'stroke="#8a7a66" stroke-width="0.8"');
    autoVoor(s, -1.6, 70, '#9aa3ad');
    fietserZij(s, 6.3, 16.2, -1, { jas: '#e0782a' });
    stapel(s, 4.4, 11.5, [{ code: 'C1', b: 0.85 }, { code: 'M2', b: 1.0 }], { top: 3.1 });
    cockpit(s, { snelheid: 30 });
  });

// Agent met arm rechtop terwijl je op het kruispunt staat
scene('agent-arm', 'Een agent midden op een kruispunt',
  'Zicht door de voorruit. Je auto is al een kruispunt in de stad opgereden: vlak voor je en links en rechts liggen de dwarse straten, met huizen op de hoeken verderop. Midden op het kruispunt, schuin links voor je, staat een politieagent met een fluohesje die naar jou kijkt en één arm recht omhoog steekt. Rechts wacht een auto in de dwarse straat.',
  { blok: 'bevoegde-personen-seinen', bron: ['LICH-001', 'LICH-002'] }, (s) => {
    cam(s, 1.6);
    lucht(s); veld(s, '#5b6068');
    grond(s, -40, 40, 1, 300, '#5b6068');
    // hoeken van de bouwblokken voor je (de straat rechtdoor begint op Z 13)
    trottoir(s, 3.3, 40, 13, 300); trottoir(s, -40, -3.3, 13, 300);
    zijvlak(s, 3.3, 13, 300, 0, 0.14, '#9c9890');
    streepLijn(s, 0, 16, 200);
    huizen(s, 6.0, 15.5, 160, { start: 2 }); huizen(s, -6.0, 15.5, 160, { start: 4 });
    frontvlak(s, 6.0, 40, 0, 10, 15.5, '#c9b79a', 'stroke="#8a7a66" stroke-width="0.8"');
    frontvlak(s, -40, -6.0, 0, 10, 15.5, '#d8c7a6', 'stroke="#8a7a66" stroke-width="0.8"');
    for (let x = 8; x < 40; x += 4) frontvlak(s, x, x + 1.6, 3, 5, 15.5, '#33414f');
    for (let x = -38; x < -6; x += 4) frontvlak(s, x, x + 1.6, 3, 5, 15.5, '#33414f');
    // stopstrepen van de dwarse straat (links en rechts)
    grond(s, 5.4, 5.75, 7.2, 13, '#f4f4f0');
    autoDwars(s, 7.9, 10.2, -1, '#2f6fd6');
    agent(s, -0.3, 7.5, 'rechtop');
    cockpit(s, { snelheid: 10 });
  });

// Bestelwagen in panne op je rijstrook, rechts een busstrook
scene('busstrook-hindernis', 'Een bestelwagen in panne voor een busstrook',
  'Zicht door de voorruit op een stadsweg met één rijstrook in elke richting, gescheiden door een witte doorlopende streep. Op de linkse rijstrook komen auto’s je tegemoet. Rechts van jouw rijstrook ligt een strook die met een brede onderbroken witte streep is afgebakend; op de grond staat BUS en rechts staat een blauw bord met het woord BUS. Een eindje voor je staat een witte bestelwagen stil op jouw rijstrook met al zijn richtingaanwijzers knipperend. De strook rechts is vrij.',
  { blok: 'openbaar-busstrook-afslaan', bron: ['OPEN-001'] }, (s) => {
    cam(s, 1.6);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.3, 6.6, 1, 300, '#5b6068');
    trottoir(s, 6.6, 9.2, 1, 300); trottoir(s, -5.9, -3.3, 1, 300);
    volleLijn(s, 0, 2, 250, { w: 0.12 });
    streepLijn(s, 3.3, 2, 250, { w: 0.3, l: 3, g: 3 });
    huizen(s, 9.2, 4, 160, { start: 2 }); huizen(s, -5.9, 4, 160, { start: 5 });
    boom(s, 8.2, 30); boom(s, -4.9, 26);
    grondTekst(s, 4.95, 8.5, 'BUS');
    grondTekst(s, 4.95, 34, 'BUS');
    autoVoor(s, -1.6, 24, '#d64545', { licht: true });
    autoVoor(s, -1.6, 45, '#9aa3ad');
    autoAchter(s, 1.6, 70, '#2ea36b');
    for (const xw of [0.6, 2.1]) frontvlak(s, xw, xw + 0.45, 0, 0.42, 13.05, '#15181d');
    bakAchter(s, 0.55, 2.65, 13, 5.5, 2.6, '#eceef1', { knip: 'W' });
    frontvlak(s, 1.62, 1.66, 0.35, 2.2, 12.99, '#9aa1aa');
    stapel(s, 7.0, 13, [{ code: 'F17', b: 1.0 }], { top: 3.1 });
    cockpit(s, { snelheid: 10 });
  });

// Smalle straat met rode fietssuggestiestroken zonder witte strepen
scene('fietssuggestiestrook', 'Een smalle straat met rode stroken langs de randen',
  'Zicht door de voorruit in een smalle straat in de stad met verkeer in twee richtingen en zonder middenstreep. Langs beide randen van de rijbaan ligt een rode strook met witte fietssymbolen; die stroken zijn niet afgebakend met witte strepen en er staat geen bord. Een auto komt je tegemoet. Aan beide kanten zijn trottoirs en huizen.',
  { blok: 'fietspad-verplichting', bron: ['KWET-001'] }, (s) => {
    cam(s, 0.7);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.0, 3.0, 1, 300, '#5b6068');
    grond(s, 1.75, 3.0, 1, 300, '#b8543f'); grond(s, -3.0, -1.75, 1, 300, '#b8543f');
    for (const z of [7, 19, 31, 43]) { fietsGrond(s, 2.38, z, 0.95); fietsGrond(s, -2.38, z + 6, 0.95); }
    trottoir(s, 3.0, 5.4, 1, 300); trottoir(s, -5.4, -3.0, 1, 300);
    huizen(s, 5.4, 4, 160, { start: 0 }); huizen(s, -5.4, 4, 160, { start: 3 });
    boom(s, 4.5, 22, 5); boom(s, -4.5, 36, 5);
    autoVoor(s, -1.1, 20, '#2f6fd6');
    autoAchter(s, 1.1, 75, '#ececec');
    cockpit(s, { snelheid: 25 });
  });

// Brede laan met eenrichtingsverkeer: links afslaan
scene('laan-eenrichting', 'Een brede laan met eenrichtingsverkeer',
  'Zicht door de voorruit op een brede laan in de stad met drie rijstroken, allemaal in jouw richting. Je rijdt op de middelste rijstrook. Rechts staat een blauw vierkant bord met een witte pijl naar boven. Verderop komt links een zijstraat uit.',
  { blok: 'voorsorteren', bron: ['PLAA-001'] }, (s) => {
    cam(s, 0);
    lucht(s); veld(s, '#9a968e');
    grond(s, -5.1, 5.1, 1, 300, '#5b6068');
    grond(s, -40, -5.1, 34, 44, '#5b6068');
    trottoir(s, 5.1, 7.8, 1, 300); trottoir(s, -7.8, -5.1, 1, 34); trottoir(s, -7.8, -5.1, 44, 300);
    streepLijn(s, -1.7, 3, 300); streepLijn(s, 1.7, 3, 300);
    huizen(s, 7.8, 6, 160, { start: 2, h: 11 }); huizen(s, -7.8, 6, 34, { start: 4, h: 11 }); huizen(s, -7.8, 44, 160, { start: 0, h: 11 });
    frontvlak(s, -40, -10, 0, 11, 44.5, '#c9b79a', 'stroke="#8a7a66" stroke-width="0.8"');
    autoAchter(s, 3.4, 26, '#9aa3ad'); autoAchter(s, -3.4, 55, '#2ea36b'); autoAchter(s, 0.1, 70, '#ececec');
    stapel(s, 6.0, 12, [{ code: 'F19', b: 0.75 }], { top: 2.7 });
    cockpit(s, { snelheid: 30 });
  });

// =====================================================================
// Rotonde van bovenaf (schuin): eigen tekening
function rotonde(s, o = {}) {
  const cx = 400, cy = 300, sy = 0.62; // verkorting in de diepte
  const E = (x, y) => [cx + x, cy + y * sy];
  const ell = (r, fill, extra = '') => s.add(`<ellipse cx="${cx}" cy="${cy}" rx="${f(r)}" ry="${f(r * sy)}" fill="${fill}" ${extra}/>`);
  s.rect(0, 0, W, H, '#8fb36d');
  // huizenblokken in de hoeken
  for (const [x, y] of [[-400, -300], [150, -300], [-400, 150], [150, 150]]) { const a = E(x + 30, y + 30); s.add(`<rect x="${f(a[0])}" y="${f(a[1])}" width="200" height="${f(150 * sy)}" fill="#c9b79a" stroke="#8a7a66"/>`); }
  // armen (N, O, Z, W)
  const arm = (dx, dy) => {
    const b = 70;
    if (dx === 0) { const a = E(-b, 0), c = E(b, dy * 500); s.add(`<rect x="${f(a[0])}" y="${f(Math.min(a[1], c[1]))}" width="${f(2 * b)}" height="${f(Math.abs(c[1] - a[1]))}" fill="#5b6068"/>`); }
    else { const a = E(0, -b), c = E(dx * 420, b); s.add(`<rect x="${f(Math.min(a[0], c[0]))}" y="${f(a[1])}" width="${f(Math.abs(c[0] - a[0]))}" height="${f(c[1] - a[1])}" fill="#5b6068"/>`); }
  };
  arm(0, -1); arm(0, 1); arm(1, 0); arm(-1, 0);
  ell(200, '#5b6068');
  ell(95, '#7fae62', 'stroke="#c4c1ba" stroke-width="8"');
  // aanliggend fietspad rond de rotonde (rood, met witte onderbroken randen), ook over de armen
  const FI = 203, FU = 229;
  if (o.fietspad) {
    s.add(`<path d="M ${cx - FU} ${cy} a ${FU} ${f(FU * sy)} 0 1 0 ${2 * FU} 0 a ${FU} ${f(FU * sy)} 0 1 0 ${-2 * FU} 0 Z M ${cx - FI} ${cy} a ${FI} ${f(FI * sy)} 0 1 0 ${2 * FI} 0 a ${FI} ${f(FI * sy)} 0 1 0 ${-2 * FI} 0 Z" fill="#c0503c" fill-rule="evenodd"/>`);
    for (const r of [FI + 1.5, FU - 1.5]) ell(r, 'none', 'stroke="#f4f4f0" stroke-width="3" stroke-dasharray="7 6"');
  }
  const r0 = o.fietspad ? FU + 6 : 205, rt = o.fietspad ? FU + 12 : 212;
  // middenlijnen armen
  for (const [a, b] of [[E(0, -r0), E(0, -480)], [E(0, r0), E(0, 480)], [E(r0, 0), E(480, 0)], [E(-r0, 0), E(-480, 0)]]) s.add(`<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="#f4f4f0" stroke-width="2" stroke-dasharray="14 12"/>`);
  // haaientanden aan de ingangen (rechterhelft van elke toegang)
  // haaientanden: punt naar de bestuurder die moet wachten (d = richting van de punt)
  const tand = (x, y, d) => { const p = E(x, y); const [ux, uy] = d; const px = -uy, py = ux;
    s.add(`<polygon points="${f(p[0] - ux * 4 + px * 6)},${f(p[1] - uy * 4 + py * 6)} ${f(p[0] - ux * 4 - px * 6)},${f(p[1] - uy * 4 - py * 6)} ${f(p[0] + ux * 5)},${f(p[1] + uy * 5)}" fill="#f4f4f0"/>`); };
  for (const v of [12, 30, 48, 64]) { tand(v, rt, [0, 1]); tand(-v, -rt, [0, -1]); tand(-rt, v, [-1, 0]); tand(rt, -v, [1, 0]); }
  return E;
}
// auto van bovenaf (lengte 60 px), hoek in graden (0 = naar boven)
function autoBoven(s, x, y, hoek, kleur, o = {}) {
  s.add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(hoek)}) scale(1 0.8)">`
    + `<rect x="-15" y="-30" width="30" height="60" rx="8" fill="${kleur}" stroke="#1c2230" stroke-width="1.5"/>`
    + `<rect x="-11" y="-17" width="22" height="12" rx="3" fill="#3b4a5a"/><rect x="-11" y="12" width="22" height="9" rx="3" fill="#3b4a5a"/>`
    + (o.knip === 'R' ? `<circle cx="14" cy="-27" r="5" fill="#ffa000"/><circle cx="14" cy="27" r="5" fill="#ffa000"/><circle cx="14" cy="-27" r="10" fill="#ffb020" opacity=".35"/><circle cx="14" cy="27" r="10" fill="#ffb020" opacity=".35"/>` : '')
    + `</g>`);
}
function pijlBoog(s, d) {
  s.add(`<path d="${d}" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 12" opacity=".95"/>`);
}

scene('rotonde-verlaten', 'Een auto op een rotonde, van bovenaf',
  'Een rotonde van schuin bovenaf gezien, met vier toegangswegen. Het verkeer rijdt tegen de wijzers van de klok in. De rode auto is jouw auto: hij rijdt op de rotonde en nadert de afrit naar rechts. Een stippellijn toont dat hij die afrit wil nemen. Op de andere armen wachten enkele auto’s.',
  { blok: 'voorrang-rotonde', bron: ['VOOR-001', 'VOOR-003', 'VOOR-004'] }, (s) => {
    const E = rotonde(s);
    // jouw auto: op de ring onderaan-rechts, rijdt naar rechts (tegen de klok in: onderaan van links naar rechts)
    const p = E(110, 135);
    pijlBoog(s, `M ${f(p[0] + 30)} ${f(p[1] - 6)} Q ${f(E(205, 90)[0])} ${f(E(205, 90)[1])} ${f(E(260, 35)[0])} ${f(E(260, 35)[1])} L ${f(E(380, 35)[0])} ${f(E(380, 35)[1])}`);
    autoBoven(s, p[0], p[1], 70, '#d64545');
    const q = E(-35, -260); autoBoven(s, q[0], q[1], 180, '#2f6fd6');
    const r = E(-280, 35); autoBoven(s, r[0], r[1], 90, '#ececec');
  });

scene('rotonde-oprijden', 'Een auto voor een rotonde, van bovenaf',
  'Een rotonde van schuin bovenaf gezien, met vier toegangswegen. Het verkeer rijdt tegen de wijzers van de klok in. De rode auto is jouw auto: hij staat onderaan aan de ingang van de rotonde, net voor de witte driehoekjes. Een stippellijn toont dat hij de rotonde oprijdt en ze pas verlaat langs de afrit bovenaan, recht tegenover hem.',
  { blok: 'voorrang-rotonde', bron: ['VOOR-001', 'VOOR-003', 'VOOR-004'] }, (s) => {
    const E = rotonde(s);
    const p = E(38, 250);
    pijlBoog(s, `M ${f(p[0])} ${f(p[1] - 25)} Q ${f(E(150, 120)[0])} ${f(E(150, 120)[1])} ${f(E(150, 0)[0])} ${f(E(150, 0)[1])} Q ${f(E(140, -130)[0])} ${f(E(140, -130)[1])} ${f(E(38, -215)[0])} ${f(E(38, -215)[1])} L ${f(E(38, -380)[0])} ${f(E(38, -380)[1])}`);
    autoBoven(s, p[0], p[1], 0, '#d64545');
    const r = E(-280, 35); autoBoven(s, r[0], r[1], 90, '#ececec');
  });

// fietser van bovenaf
function fietserBoven(s, x, y, hoek, jas) {
  s.add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(hoek)}) scale(1.45 1.16)">`
    + `<rect x="-3" y="-19" width="6" height="38" rx="3" fill="#1c2230"/>`
    + `<ellipse cx="0" cy="3" rx="10" ry="8" fill="${jas}" stroke="#1c2230" stroke-width="1.2"/>`
    + `<circle cx="0" cy="0" r="5.5" fill="#f4f4f0" stroke="#1c2230" stroke-width="1.2"/></g>`);
}
scene('rotonde-fietser', 'Een auto en een fietser bij een rotonde met fietspad, van bovenaf',
  'Een rotonde van schuin bovenaf gezien, met vier toegangswegen. Het verkeer rijdt tegen de wijzers van de klok in. Rond de rotonde loopt een rood fietspad met witte onderbroken randen, dat ook over de armen loopt. De rode auto is jouw auto: hij rijdt op de rotonde en wil de afrit naar rechts nemen, zoals de stippellijn toont; zijn rechter richtingaanwijzer knippert. Op het fietspad rijdt rechts voor jouw auto een fietser met een oranje jas; een witte pijl toont dat hij op het fietspad verder rond de rotonde rijdt, over de afrit die jij wil nemen.',
  { blok: 'fietsers-rotonde', bron: ['KWET-001'] }, (s) => {
    const E = rotonde(s, { fietspad: true });
    const p = E(70, 125);
    pijlBoog(s, `M ${f(p[0] + 28)} ${f(p[1] - 8)} Q ${f(E(185, 85)[0])} ${f(E(185, 85)[1])} ${f(E(270, 35)[0])} ${f(E(270, 35)[1])} L ${f(E(390, 35)[0])} ${f(E(390, 35)[1])}`);
    autoBoven(s, p[0], p[1], 72, '#d64545', { knip: 'R' });
    // fietser op het fietspad, rechts voor de auto (hoek op de ring ongeveer 37 graden onder de horizontale)
    const rf = 216, th = 37 * Math.PI / 180;
    const c = E(rf * Math.cos(th), rf * Math.sin(th));
    const hoek = Math.atan2(Math.sin(th), Math.cos(th) * 0.62) * 180 / Math.PI;
    fietserBoven(s, c[0], c[1], hoek, '#e0782a');
    // korte pijl op het fietspad: de fietser rijdt verder rond (tegen de wijzers in)
    const a1 = 26 * Math.PI / 180, a2 = -2 * Math.PI / 180;
    const q1 = E(rf * Math.cos(a1), rf * Math.sin(a1)), q2 = E(rf * Math.cos(a2), rf * Math.sin(a2));
    s.add(`<path d="M ${f(q1[0])} ${f(q1[1])} A ${rf} ${f(rf * 0.62)} 0 0 0 ${f(q2[0])} ${f(q2[1])}" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>`);
    const t = E(rf * Math.cos(a2 - 0.07), rf * Math.sin(a2 - 0.07));
    s.add(`<polygon points="${f(q2[0] - 8)},${f(q2[1] + 4)} ${f(q2[0] + 8)},${f(q2[1] + 4)} ${f(t[0])},${f(t[1] - 8)}" fill="#ffffff"/>`);
    const r = E(-290, 35); autoBoven(s, r[0], r[1], 90, '#ececec');
  });

const idx = REG.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-examen-brussel.json'), JSON.stringify(idx, null, 1) + '\n');
console.log('scènes:', idx.length);
