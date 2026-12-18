'use strict';
// Beelden voor de examenmodus, thema 'gedrag' (kwetsbare weggebruikers, openbaar vervoer, gedrag,
// ongeval en pech, rijbewijs, voertuig). Realistische scènes vanuit de bestuurdersplaats (zicht door de
// voorruit, met dashboard) of van bovenaf.
// Genereert site/img/schemas/schema-ex-gedrag-*.svg en data/schemas-extra-examen-gedrag.json (type 'oefening').
// Gebruik: node scripts/schemas/examen-gedrag.js
// Regels: rechts rijdend verkeer (België), geen tekst of tekens die het antwoord verraden, geen bordcodes of
// artikelnummers in zichtbare tekst, elke SVG heeft <title> + <desc> die het antwoord niet geven.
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
  const s = new Svg('schema-ex-gedrag-' + naam, titel, desc, { w: W, h: H, bg: 'none' });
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

// =====================================================================
// 04. Schoolbus met alle richtingaanwijzers aan
scene('schoolbus', 'Een stilstaande bus aan de rechterkant',
  'Zicht door de voorruit op een weg met twee rijrichtingen langs een dorp. Rechts voor je staat een bus stil aan de kant van de weg. Linksachter op de bus hangt een oranjegeel vierkant bord met twee kinderen erop. Links en rechts achteraan op de bus knipperen de oranje lichten tegelijk. Op de berm rechts naast de bus staan twee kinderen met een boekentas.',
  { blok: 'openbaar-schoolvervoer', bron: ['OPEN-001'] }, (s) => {
    cam(s, 1.3);
    lucht(s); veld(s);
    grond(s, -3.3, 3.3, 1, 300, '#5b6068');
    grond(s, 3.3, 5.0, 1, 300, '#8fb36d');
    streepLijn(s, 0, 4, 200); volleLijn(s, 3.15, 3, 200); volleLijn(s, -3.15, 3, 200);
    huizen(s, 9, 30, 160, { start: 2 }); huizen(s, -8, 40, 160, { start: 0 });
    boom(s, 6.5, 22); boom(s, -6, 28); boom(s, 7, 60); boom(s, -6.5, 70);
    autoVoor(s, -1.6, 95, '#9aa3ad');
    // kinderen naast de bus
    persoon(s, 4.1, 13, { l: 1.25, jas: '#e0782a', tas: '#2f6fd6', haar: '#c89b5a' });
    persoon(s, 4.7, 15, { l: 1.35, jas: '#2e9e6a', tas: '#d64545' });
    bakAchter(s, 0.95, 3.5, 12, 11, 3.1, '#f2f2ee', { knip: 'W', zij: '#e8e8e2' });
    // bord schoolvervoer linksachter
    const a = P(s, 1.15, 2.85, 12), b = P(s, 1.85, 2.15, 12);
    s.add(`<rect x="${f(a[0])}" y="${f(a[1])}" width="${f(b[0] - a[0])}" height="${f(b[1] - a[1])}" fill="#f6a800" stroke="#111" stroke-width="1.4"/>`);
    const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, u = (b[0] - a[0]) / 10;
    s.add(`<g fill="#111"><circle cx="${f(cx - 1.8 * u)}" cy="${f(cy - 2.4 * u)}" r="${f(0.8 * u)}"/><rect x="${f(cx - 2.6 * u)}" y="${f(cy - 1.5 * u)}" width="${f(1.6 * u)}" height="${f(3.6 * u)}" rx="${f(0.4 * u)}"/><circle cx="${f(cx + 1.6 * u)}" cy="${f(cy - 1.8 * u)}" r="${f(0.7 * u)}"/><rect x="${f(cx + 0.9 * u)}" y="${f(cy - 1.0 * u)}" width="${f(1.4 * u)}" height="${f(3.1 * u)}" rx="${f(0.4 * u)}"/></g>`);
    cockpit(s, { snelheid: 50 });
  });

// =====================================================================
// 05. Lijnbus vertrekt uit de halte in de bebouwde kom
scene('bus-vertrek', 'Een lijnbus aan de halte',
  'Zicht door de voorruit in een straat met huizen aan beide kanten, in de bebouwde kom. Rechts voor je staat een lijnbus aan een bushalte met een haltepaal op het trottoir. De linker richtingaanwijzer van de bus knippert. Verderop komt een auto in de andere richting.',
  { blok: 'openbaar-bushalte-vertrek', bron: ['OPEN-001'] }, (s) => {
    cam(s, 1.3);
    stadsstraat(s);
    autoVoor(s, -1.6, 70, '#d64545');
    // haltepaal
    const g = P(s, 4.3, 0, 11), t = P(s, 4.3, 2.8, 11), kk = k(11);
    s.add(`<rect x="${f(g[0] - 0.05 * kk)}" y="${f(t[1])}" width="${f(0.1 * kk)}" height="${f(g[1] - t[1])}" fill="#8d949e"/><rect x="${f(g[0] - 0.3 * kk)}" y="${f(t[1])}" width="${f(0.6 * kk)}" height="${f(0.6 * kk)}" rx="2" fill="#f6d32d" stroke="#333" stroke-width="0.6"/>`);
    s.add(`<g transform="translate(${f(g[0])} ${f(t[1] + 0.3 * kk)}) scale(${f(kk / 60)})"><rect x="-12" y="-8" width="24" height="14" rx="3" fill="#222"/><circle cx="-7" cy="7" r="2.5" fill="#222"/><circle cx="7" cy="7" r="2.5" fill="#222"/></g>`);
    persoon(s, 4.9, 14, { jas: '#7a4a9a' });
    bakAchter(s, 0.75, 3.3, 10, 12, 3.1, '#f2f2ee', { knip: 'L', zij: '#e8e8e2' });
    // gele band (lijnbus)
    frontvlak(s, 0.75, 3.3, 0.9, 1.2, 10, '#f6d32d');
    cockpit(s, { snelheid: 30 });
  });

// =====================================================================
// 06. Tram aan een halte zonder vluchtheuvel
scene('tram-halte', 'Een tram aan een halte',
  'Zicht door de voorruit in een stadsstraat. Links voor je rijdt een tram op sporen in de rijbaan; de tram staat stil. Er is geen vluchtheuvel. Drie reizigers zijn uit de tram gestapt en lopen over de rijbaan voor je naar het trottoir rechts. Op het trottoir staat een tramhalte met een wachthuisje.',
  { blok: 'openbaar-tramhalte', bron: ['OPEN-001'] }, (s) => {
    cam(s, 3.7);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.5, 6.0, 1, 300, '#5b6068');
    trottoir(s, 6.0, 9.0, 1, 300); trottoir(s, -6.5, -3.5, 1, 300);
    // tramsporen
    for (const X of [0.0, 1.435]) for (const dx of [-0.04, 0.04]) volleLijn(s, X + dx, 2, 250, { w: 0.05, col: '#9aa1aa' });
    huizen(s, 9.0, 8, 160, { start: 3 }); huizen(s, -6.5, 8, 160, { start: 1 });
    // wachthuisje
    zijvlak(s, 8.2, 22, 27, 0, 2.5, '#9fb7c9', 'opacity=".55" stroke="#56636e" stroke-width="1"');
    const g = P(s, 6.6, 0, 20), t = P(s, 6.6, 2.8, 20), kk = k(20);
    s.add(`<rect x="${f(g[0] - 0.05 * kk)}" y="${f(t[1])}" width="${f(0.1 * kk)}" height="${f(g[1] - t[1])}" fill="#8d949e"/><rect x="${f(g[0] - 0.3 * kk)}" y="${f(t[1])}" width="${f(0.6 * kk)}" height="${f(0.6 * kk)}" rx="2" fill="#f6d32d" stroke="#333" stroke-width="0.6"/>`);
    bakAchter(s, -0.5, 1.95, 14, 30, 3.3, '#e8e8ec', { zij: '#e0e0e6', deurZ: [1.5, 9] });
    frontvlak(s, -0.5, 1.95, 0.9, 1.3, 14, '#f6d32d');
    persoon(s, 2.8, 15.5, { jas: '#5a6fa8' });
    persoon(s, 4.0, 17, { jas: '#c0392b', haar: '#d9b36a' });
    persoon(s, 5.0, 16.2, { jas: '#2e7d5a', l: 1.65 });
    cockpit(s, { snelheid: 20 });
  });

// =====================================================================
// 03. Tram komt je tegemoet in een rechte stadsstraat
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
scene('tram-tegemoet', 'Een tram in een stadsstraat',
  'Zicht door de voorruit in een rechte stadsstraat met huizen en trottoirs aan beide kanten. In de linkerhelft van de rijbaan liggen tramsporen; daarop rijdt een tram recht naar je toe. Boven de straat hangt een bovenleiding. Rechts van je is de rijbaan vrij tot aan het trottoir; er staan geen geparkeerde auto’s.',
  { blok: 'openbaar-spoorvoertuigen-voorrang', bron: ['OPEN-001'] }, (s) => {
    cam(s, 1.5);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.4, 3.4, 1, 300, '#5b6068');
    trottoir(s, 3.4, 6.2, 1, 300); trottoir(s, -6.2, -3.4, 1, 300);
    // tramsporen in de linkerhelft (spoorbreedte 1,435 m), midden op X = -1.7
    for (const X of [-2.42, -0.98]) for (const dx of [-0.04, 0.04]) volleLijn(s, X + dx, 2, 250, { w: 0.05, col: '#9aa1aa' });
    streepLijn(s, 0, 4, 200);
    huizen(s, 6.2, 5, 160, { start: 2 }); huizen(s, -6.2, 5, 160, { start: 5 });
    // palen en bovenleiding boven het spoor
    for (const z of [14, 44, 74, 104]) {
      for (const X of [-3.9, 3.9]) {
        const g = P(s, X, 0, z), t = P(s, X, 6.8, z);
        s.add(`<rect x="${f(g[0] - 0.08 * k(z))}" y="${f(t[1])}" width="${f(0.16 * k(z))}" height="${f(g[1] - t[1])}" fill="#6f7680"/>`);
      }
      const a = P(s, -3.9, 6.4, z), b = P(s, 3.9, 6.4, z);
      s.add(`<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="#3a3f46" stroke-width="${f(Math.max(0.6, 0.03 * k(z)))}"/>`);
    }
    const ra = P(s, -1.7, 5.6, 6), rb = P(s, -1.7, 5.6, 300);
    s.add(`<line x1="${f(ra[0])}" y1="${f(ra[1])}" x2="${f(rb[0])}" y2="${f(rb[1])}" stroke="#2c3036" stroke-width="1.6"/>`);
    autoVoor(s, -1.7, 95, '#d64545');
    tramVoor(s, -2.95, -0.45, 15, 30, 3.3);
    cockpit(s, { snelheid: 30 });
  });

// =====================================================================
// 07. Busstrook en rechts afslaan
scene('busstrook', 'Een busstrook naast een file',
  'Zicht door de voorruit op een stadsweg. Je rijdt op de linkse strook in een file. Rechts naast je ligt een strook die met een brede onderbroken witte streep is afgebakend; daarop staat het woord BUS. Rechts staat een blauw bord met een bus en het woord BUS. Verderop is een kruispunt met een zijstraat naar rechts.',
  { blok: 'openbaar-busstrook-afslaan', bron: ['OPEN-001', 'OPEN-002'] }, (s) => {
    cam(s, 1.4);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.3, 6.6, 1, 300, '#5b6068');
    grond(s, 3.3, 6.6, 1, 300, '#555a62');
    trottoir(s, 6.6, 9.4, 1, 58); trottoir(s, 6.6, 9.4, 70, 300); trottoir(s, -6, -3.3, 1, 300);
    // zijstraat rechts op Z 58..70
    grond(s, 6.6, 40, 58, 70, '#5b6068');
    volleLijn(s, 0, 2, 250, { w: 0.12 });
    streepLijn(s, 3.3, 2, 57, { w: 0.3, l: 3, g: 3 });
    huizen(s, 9.4, 6, 58, { start: 0 }); huizen(s, 9.4, 70, 160, { start: 3 }); huizen(s, -6, 6, 160, { start: 2 });
    // BUS op de strook (platgedrukt)
    for (const [Z, sz] of [[9, 1]]) {
      const c = P(s, 4.95, 0, Z), kk = k(Z);
      s.add(`<text x="0" y="0" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="${f(1.3 * kk * sz)}" fill="#f4f4f0" transform="translate(${f(c[0])} ${f(c[1])}) scale(1 0.3)">BUS</text>`);
    }
    // file op de linkse strook
    autoAchter(s, 1.85, 38, '#9aa3ad', { rem: true });
    bakAchter(s, 0.75, 2.75, 28, 5.5, 2.6, '#f4f4f0', {});
    autoAchter(s, 1.45, 20, '#2f6fd6', { rem: true });
    autoAchter(s, 1.75, 11, '#d64545', { rem: true });
    autoVoor(s, -1.6, 60, '#2ea36b');
    bord(s, 'F17', 7.1, 16, { b: 1.0, yb: 2.0 });
    cockpit(s, { snelheid: 0 });
  });

// =====================================================================
// 08. Bestelwagen stopt voor het zebrapad
scene('zebrapad-bestelwagen', 'Een bestelwagen voor het zebrapad',
  'Zicht door de voorruit op een stadsweg met twee rijstroken in jouw richting en een middenberm met bomen links. Je rijdt op de linkse strook. Op de rechtse strook staat een hoge witte bestelwagen stil vlak voor een zebrapad. Je ziet niemand op het zebrapad. Op de middenberm links staat een blauw bord met een voetganger op een zebrapad.',
  { blok: 'zebrapad-voorrang-bestuurder', bron: ['KWET-001'] }, (s) => {
    cam(s, 1.4);
    lucht(s); veld(s, '#9a968e');
    grond(s, -0.1, 6.5, 1, 300, '#5b6068');
    grond(s, -3.0, -0.1, 1, 300, '#7fae62');
    zijvlak(s, -0.1, 1, 300, 0, 0.14, '#9c9890');
    trottoir(s, 6.5, 9.5, 1, 300);
    streepLijn(s, 3.25, 2, 300);
    zebra(s, 0, 6.5, 16, 3);
    huizen(s, 9.5, 6, 160, { start: 1 });
    for (const z of [22, 36, 50, 64, 80]) boom(s, -1.6, z, 5.5);
    bord(s, 'F49', -0.6, 15.5, { b: 0.75, yb: 2.0 });
    autoVoor(s, -6, 40, '#9aa3ad'); // achter de middenberm, half zichtbaar
    // bestelwagen
    bakAchter(s, 3.85, 5.9, 10, 5.5, 2.5, '#f4f4f0', {});
    frontvlak(s, 4.0, 5.75, 1.3, 2.15, 10, '#f4f4f0');
    for (const xa of [4.0, 5.75]) { const c = P(s, xa, 0.9, 10); s.add(`<rect x="${f(c[0] - 4)}" y="${f(c[1] - 10)}" width="8" height="16" fill="#ff2020"/>`); }
    cockpit(s, { snelheid: 40 });
  });

// =====================================================================
// 09. Fiets aan de hand aan het zebrapad
scene('zebrapad-fiets', 'Een man met een fiets aan het zebrapad',
  'Zicht door de voorruit in een straat in de bebouwde kom. Voor je ligt een zebrapad. Rechts staat een man op het trottoir, vlak aan de rand van het zebrapad. Hij leidt zijn fiets aan de hand en kijkt naar de overkant.',
  { blok: 'zebrapad-fietsers-en-steps', bron: ['KWET-001'] }, (s) => {
    cam(s, 1.3);
    stadsstraat(s);
    zebra(s, -3.2, 3.2, 15, 3);
    bord(s, 'F49', 3.8, 14.5, { b: 0.75, yb: 2.0 });
    autoVoor(s, -1.6, 80, '#ececec');
    // man met fiets aan de hand (op het trottoir, rand zebrapad)
    const hand = fietsZij(s, 4.3, 16.5, -1);
    persoon(s, 4.55, 16.8, { jas: '#2e7d5a' });
    const kk = k(16.8), g = P(s, 4.55, 0, 16.8);
    s.add(`<line x1="${f(g[0] - 0.12 * kk)}" y1="${f(g[1] - 1.35 * kk)}" x2="${f(hand[0])}" y2="${f(hand[1])}" stroke="#2e7d5a" stroke-width="${f(0.09 * kk)}" stroke-linecap="round"/>`);
    cockpit(s, { snelheid: 30 });
  });

// =====================================================================
// 10. Een fietser voorbijrijden op een weg buiten de bebouwde kom
scene('fietser-landweg', 'Een fietser op een landweg',
  'Zicht door de voorruit op een weg met twee rijrichtingen tussen akkers, zonder huizen of straatverlichting. Langs de weg staan witte paaltjes. Rechts voor je rijdt een fietser aan de rand van de rijbaan. Er komt geen ander verkeer.',
  { blok: 'inhalen-fietser-afstand', bron: ['KWET-001'] }, (s) => {
    cam(s, 1.3);
    lucht(s); veld(s, '#8fb36d');
    grond(s, -60, 60, 60, 400, '#b9c27a');
    grond(s, -3.1, 3.1, 1, 400, '#5b6068');
    streepLijn(s, 0, 4, 300); volleLijn(s, 2.95, 3, 300); volleLijn(s, -2.95, 3, 300);
    for (const z of [8, 25, 42, 59, 76, 93]) { paaltje(s, 3.8, z); paaltje(s, -3.8, z + 8); }
    for (const z of [70, 110, 150]) { boom(s, 9, z, 7); boom(s, -10, z + 20, 7); }
    fietserDetail(s, 2.35, 6.5, { jas: '#f0b429', helm: '#d64545' });
    cockpit(s, { snelheid: 60 });
  });

// =====================================================================
// 11. Fietszone (oud bord: fietsstraat)
scene('fietszone', 'Twee fietsers in een straat met een blauw bord',
  'Zicht door de voorruit in een straat met huizen. Rechts staat een blauw rechthoekig bord met het woord Fietsstraat, een fietser en een rode auto erachter. Voor je rijden twee fietsers naast elkaar op de rechterhelft van de rijbaan.',
  { blok: 'fietszone-fietsstraat', bron: ['KWET-001'] }, (s) => {
    cam(s, 1.2);
    stadsstraat(s, { midden: false });
    bord(s, 'F111', 3.7, 7.5, { b: 0.65, h: 1.0, yb: 1.6 });
    fietserAchter(s, 0.9, 10, { jas: '#2f6fd6', rugzak: '#333' });
    fietserAchter(s, 2.0, 10.6, { jas: '#8e5bd1' });
    autoVoor(s, -1.6, 85, '#f0b429');
    cockpit(s, { snelheid: 20 });
  });

// =====================================================================
// 12. Schoolstraat
scene('schoolstraat', 'Een hek aan de ingang van een straat',
  'Zicht door de voorruit in een straat in de bebouwde kom, bij een school. Over de rijbaan staat een hek. Op het hek hangt een rond wit bord met een rode rand, met daaronder een blauw bord met het woord Schoolstraat. Achter het hek lopen kinderen met boekentassen op de rijbaan.',
  { blok: 'voetgangerszone-speelstraat-woonerf', bron: ['KWET-001'] }, (s) => {
    cam(s, 1.2);
    stadsstraat(s);
    bord(s, 'A23', 3.8, 6, { b: 0.8, yb: 1.8 });
    persoon(s, -0.8, 20, { l: 1.3, jas: '#e0782a', tas: '#2f6fd6' });
    persoon(s, 0.4, 23, { l: 1.4, jas: '#c0392b', tas: '#2e9e6a', haar: '#d9b36a' });
    persoon(s, 1.6, 21.5, { l: 1.25, jas: '#2f6fd6', tas: '#f0b429' });
    persoon(s, 2.3, 26, { jas: '#5a4a6a' });
    // hek over de rijbaan op Z = 13
    const Z = 9;
    const a = P(s, -2.6, 1.0, Z), b = P(s, 2.6, 0.0, Z), kk = k(Z);
    s.add(`<rect x="${f(a[0])}" y="${f(a[1])}" width="${f(b[0] - a[0])}" height="${f(b[1] - a[1])}" fill="none" stroke="#e6e6e6" stroke-width="${f(0.05 * kk)}"/>`);
    for (let x = -2.6; x <= 2.6; x += 0.25) { const p1 = P(s, x, 1.0, Z), p2 = P(s, x, 0.05, Z); s.add(`<line x1="${f(p1[0])}" y1="${f(p1[1])}" x2="${f(p2[0])}" y2="${f(p2[1])}" stroke="#d9d9d9" stroke-width="${f(0.025 * kk)}"/>`); }
    frontvlak(s, -2.6, 2.6, 0.85, 1.0, Z, '#d63a3a');
    for (let x = -2.2; x < 2.6; x += 0.8) frontvlak(s, x, x + 0.4, 0.85, 1.0, Z, '#f4f4f0');
    bord(s, 'C3', 0, Z, { b: 0.7, yb: 1.45, paal: false });
    bord(s, 'GIII_Schoolstraat', 0, Z, { b: 0.9, h: 0.27, yb: 1.12, paal: false });
    cockpit(s, { snelheid: 10 });
  });

// =====================================================================
// 13. Woonerf: kind op straat
scene('woonerf', 'Een kind met een bal op straat',
  'Zicht door de voorruit in een smalle straat met huizen dicht bij elkaar. De straat heeft geen trottoir: de hele breedte is geplaveid. Rechts staat een blauw rechthoekig bord met een wandelaar, een kind met een bal, een auto en een huis. Midden op de straat staat een kind met een bal.',
  { blok: 'voetgangerszone-speelstraat-woonerf', bron: ['KWET-001'] }, (s) => {
    cam(s, 0.3);
    lucht(s); veld(s, '#9a968e');
    grond(s, -4.5, 4.5, 1, 300, '#b48a6e');
    for (let z = 3; z < 120; z += 1.2) grond(s, -4.5, 4.5, z, z + 0.05, '#9c7458');
    for (const X of [-1.5, 1.5]) grond(s, X - 0.15, X + 0.15, 1, 300, '#a07a60');
    huizen(s, 4.5, 4, 120, { start: 2, h: 6 }); huizen(s, -4.5, 4, 120, { start: 5, h: 6 });
    bord(s, 'F12a', 3.6, 9, { b: 0.95, h: 0.62, yb: 1.6 });
    // bloembakken
    for (const z of [18, 30]) { const a = P(s, 3.6, 0.6, z), b = P(s, 4.3, 0, z); s.add(`<rect x="${f(a[0])}" y="${f(a[1])}" width="${f(b[0] - a[0])}" height="${f(b[1] - a[1])}" fill="#7a6a5a"/><ellipse cx="${f((a[0] + b[0]) / 2)}" cy="${f(a[1])}" rx="${f((b[0] - a[0]) * 0.6)}" ry="${f((b[0] - a[0]) * 0.3)}" fill="#3f8f4a"/>`); }
    persoon(s, 0.6, 9.5, { l: 1.15, jas: '#f0b429', broek: '#2f6fd6', haar: '#c89b5a' });
    const c = P(s, 1.1, 0.12, 9.1); s.add(`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(0.12 * k(9.1))}" fill="#e0482a" stroke="#fff" stroke-width="1"/>`);
    cockpit(s, { snelheid: 20 });
  });

// =====================================================================
// 14. Speed pedelec op de rijbaan naast een fietspad
scene('speed-pedelec', 'Een speed pedelec op de rijbaan',
  'Zicht door de voorruit op een weg buiten de bebouwde kom met twee rijrichtingen. Rechts staat een rond bord met een rode rand en het getal 70. Rechts van de rijbaan ligt, gescheiden door een grasstrook, een rood fietspad dat vrij is; ernaast staat een rond blauw bord met een witte fiets. Voor je rijdt een speed pedelec op de rijbaan; de bestuurder draagt een helm en achteraan hangt een kleine gele nummerplaat.',
  { blok: 'bromfiets-fietspad-gebruik', bron: ['KWET-001', 'KWET-003'] }, (s) => {
    cam(s, 1.3);
    lucht(s); veld(s, '#8fb36d');
    grond(s, -3.2, 3.2, 1, 400, '#5b6068');
    grond(s, 4.3, 6.1, 1, 400, '#b5574b');
    streepLijn(s, 0, 4, 300); volleLijn(s, 3.05, 3, 300); volleLijn(s, -3.05, 3, 300);
    for (const z of [30, 60, 90, 130]) { boom(s, 8, z, 7); boom(s, -8, z + 15, 7); }
    bord(s, 'C43_70', 6.4, 14, { b: 0.8, yb: 1.6 });
    bord(s, 'D7', 6.4, 11, { b: 0.7, yb: 1.4 });
    fietserDetail(s, 2.4, 8, { jas: '#4a5a70', helm: '#f4f4f0', plaat: true });
    autoVoor(s, -1.6, 110, '#9aa3ad');
    cockpit(s, { snelheid: 50 });
  });

// =====================================================================
// 15. Portier openen: fietser in de linkerspiegel
scene('portier', 'Geparkeerd: zicht in de linker buitenspiegel',
  'Je zit achter het stuur van een auto die rechts in een straat geparkeerd staat. Voor je ligt de straat met huizen. Links onderaan zie je groot je linker buitenspiegel. Daarin zie je een fietser die van achteren dichtbij komt, vlak langs jouw auto.',
  { blok: 'portier-openen', bron: ['KWET-001'] }, (s) => {
    cam(s, 3.25);
    stadsstraat(s, { R: 4.7, L: -3.2 });
    for (const [Z, kl] of [[22, '#2ea36b'], [9, '#9aa3ad']]) autoAchter(s, 3.75, Z, kl);
    cockpit(s, { teller: true, snelheid: 0, stijl: 330 });
    // linker buitenspiegel (groot), met spiegelbeeld van de straat achter je
    s.add('<clipPath id="spg"><rect x="40" y="300" width="230" height="150" rx="34"/></clipPath>');
    s.add('<rect x="30" y="290" width="250" height="170" rx="40" fill="#111418"/>');
    s.add('<g clip-path="url(#spg)">');
    s.add('<rect x="40" y="300" width="230" height="150" fill="#cfe3f3"/><rect x="40" y="360" width="230" height="90" fill="#9a968e"/>');
    s.add('<polygon points="40,450 190,362 220,362 270,450" fill="#5b6068"/>');
    s.add('<polygon points="270,450 220,362 232,362 270,400" fill="#c4c1ba"/>');
    s.add('<polygon points="40,450 40,330 110,360 190,362" fill="#b8664a" opacity=".85"/>');
    // eigen auto (zijkant) rechts in de spiegel
    s.add('<polygon points="270,300 270,450 238,450 248,300" fill="#2f6fd6"/>');
    // fietser die van achteren nadert (vooraanzicht)
    s.add('<g transform="translate(200 430)"><rect x="-4" y="-46" width="8" height="46" rx="4" fill="#1b1d22"/><rect x="-22" y="-62" width="44" height="6" fill="#1b1d22"/><path d="M -18 -60 L -14 -98 L 14 -98 L 18 -60 Z" fill="#c0392b"/><circle cx="0" cy="-108" r="10" fill="#e7b896"/><path d="M -11 -110 A 11 11 0 0 1 11 -110 Z" fill="#2f6fd6"/><circle cx="0" cy="-52" r="4" fill="#fffbe0"/></g>');
    s.add('</g>');
    s.add('<rect x="40" y="300" width="230" height="150" rx="34" fill="none" stroke="#2a2f38" stroke-width="4"/>');
  });

// =====================================================================
// 16. Rechts afslaan met een fietser op het fietspad (bovenaanzicht)
(function () {
  const s = new Svg('schema-ex-gedrag-rechtsaf-fietser', 'Rechts afslaan bij een fietspad',
    'Bovenaanzicht van een kruispunt. Een blauwe auto komt van onderen en wil naar rechts afslaan: zijn rechter richtingaanwijzer knippert. Rechts naast de rijbaan ligt een rood fietspad dat rechtdoor over het kruispunt loopt. Op dat fietspad rijdt een fietser rechtdoor, vlak rechts naast en iets achter de auto.', { w: W, h: H, bg: '#86b96b' });
  const cx = 400, cy = 230, hw = 70;
  s.crossroad(cx, cy, hw, { n: 1, e: 1, s: 1, w: 1 });
  // fietspad rechts van de zuidelijke en noordelijke tak
  s.rect(cx + hw, cy + hw, 34, H - cy - hw, '#c0574b');
  s.rect(cx + hw, 0, 34, cy - hw, '#c0574b');
  s.rect(cx + hw + 34, cy + hw, 30, H - cy - hw, '#c9c9c4');
  s.rect(cx + hw + 34, 0, 30, cy - hw, '#c9c9c4');
  // fietsoversteek: twee lijnen blokjes over de oostelijke tak
  for (let y = cy - hw; y < cy + hw; y += 14) { s.rect(cx + hw + 2, y, 6, 8, '#fff'); s.rect(cx + hw + 26, y, 6, 8, '#fff'); }
  s.rect(cx + hw + 8, cy - hw, 18, hw * 2, '#c0574b', 'opacity=".55"');
  s.rect(cx - hw - 64, cy + hw, 64, H - cy - hw, '#c9c9c4');
  // haaientanden-vrij kruispunt; stopstreep niet nodig
  s.car(cx + 35, cy + 160, 0, 'blauw', null, { blink: 'R' });
  s.bike(cx + hw + 17, cy + 200, 0, null, { color: '#e0782a' });
  s.arrow(cx + hw + 17, cy + 170, cx + hw + 17, cy + 110, '#ffffff', 5);
  done(s, { blok: 'afslaan-voorrang-voetgangers', bron: ['KWET-001'] });
})();

// =====================================================================
// 17. Links afslaan bij groen, voetgangers steken over (bovenaanzicht)
(function () {
  const s = new Svg('schema-ex-gedrag-linksaf-voetgangers', 'Links afslaan bij groen licht',
    'Bovenaanzicht van een kruispunt met verkeerslichten. Een blauwe auto staat midden op het kruispunt en slaat links af: zijn linker richtingaanwijzer knippert. Het verkeerslicht voor de auto is groen. In de straat waar de auto inrijdt, ligt een zebrapad. Daarop steken drie voetgangers over; hun voetgangerslicht is ook groen. Er komt geen tegenligger.', { w: W, h: H, bg: '#86b96b' });
  const cx = 430, cy = 300, hw = 70;
  s.crossroad(cx, cy, hw, { n: 1, e: 1, s: 1, w: 1 });
  s.rect(0, cy - hw - 28, cx - hw, 28, '#c9c9c4'); s.rect(0, cy + hw, cx - hw, 28, '#c9c9c4');
  s.rect(cx + hw, cy - hw - 28, W - cx - hw, 28, '#c9c9c4'); s.rect(cx + hw, cy + hw, W - cx - hw, 28, '#c9c9c4');
  s.rect(cx - hw - 28, 0, 28, cy - hw - 28, '#c9c9c4'); s.rect(cx + hw, 0, 28, cy - hw - 28, '#c9c9c4');
  s.rect(cx - hw - 28, cy + hw + 28, 28, H - cy - hw - 28, '#c9c9c4'); s.rect(cx + hw, cy + hw + 28, 28, H - cy - hw - 28, '#c9c9c4');
  // zebrapad op de westelijke tak
  s.zebra(cx - hw - 70, cy - hw, 44, hw * 2, 'v');
  s.stopline(cx + 35, cy + hw + 10, 'h', 64);
  // verkeerslichten
  const licht = (x, y, groen) => { s.rect(x - 9, y - 26, 18, 52, '#20242b', 'rx="4"'); s.circle(x, y - 15, 6, groen ? '#3a3f47' : '#d63a3a'); s.circle(x, y, 6, '#3a3f47'); s.circle(x, y + 15, 6, groen ? '#2fd16a' : '#3a3f47'); };
  licht(cx + hw + 50, cy + hw + 50, true);
  // voetgangerslicht (groen mannetje)
  const vl = (x, y) => { s.rect(x - 10, y - 22, 20, 44, '#20242b', 'rx="4"'); s.add(`<g fill="#2fd16a" transform="translate(${x} ${y + 9})"><circle cx="0" cy="-8" r="2.6"/><path d="M -3 -5 L 3 -5 L 5 4 L 2 4 L 3 10 L 0 10 L -1 5 L -3 10 L -6 10 L -3 2 Z"/></g>`); s.circle(x, y - 10, 5, '#3a3f47'); };
  vl(cx - hw - 50, cy + hw + 52); vl(cx - hw - 50, cy - hw - 52);
  // auto midden op het kruispunt, draait naar links
  s.car(cx + 10, cy + 10, -40, 'blauw', null, { blink: 'L' });
  s.route(`M ${cx + 10} ${cy - 15} Q ${cx - 10} ${cy - 35} ${cx - 120} ${cy - 35}`, '#ffffff', { w: 4 });
  // voetgangers op het zebrapad
  s.ped(cx - hw - 48, cy - 40, null, { rot: 90, color: '#c0392b' });
  s.ped(cx - hw - 52, cy + 5, null, { rot: 90, color: '#2d4a8a' });
  s.ped(cx - hw - 46, cy + 40, null, { rot: -90, color: '#2e7d5a' });
  done(s, { blok: 'afslaan-voorrang-voetgangers', bron: ['KWET-001'] });
})();

// =====================================================================
// 18. Gemachtigd opzichter bij een school
scene('gemachtigd-opzichter', 'Iemand in een fluohesje bij een school',
  'Zicht door de voorruit in een straat bij een school. Rechts staat een driehoekig bord met twee kinderen. Op de rijbaan voor je staat een persoon in een geel fluohesje. Die houdt een ronde witte schijf met een rode rand omhoog. Links en rechts op het trottoir wachten kinderen met boekentassen.',
  { blok: 'voetgangers-kinderen-handicap', bron: ['KWET-001'] }, (s) => {
    cam(s, 1.3);
    stadsstraat(s);
    bord(s, 'A23', 3.8, 7, { b: 0.85, yb: 1.8 });
    persoon(s, 4.0, 12, { l: 1.3, jas: '#e0782a', tas: '#2f6fd6' });
    persoon(s, 4.6, 12.8, { l: 1.4, jas: '#8e5bd1', tas: '#f0b429' });
    persoon(s, -4.0, 13, { l: 1.35, jas: '#2e9e6a', tas: '#d64545' });
    const r = persoon(s, 1.2, 11, { hesje: true, jas: '#3a4a6a', armOp: true });
    // ronde schijf (wit met rode rand) in de opgestoken hand
    const [hx, hy] = r.hand, rad = 0.28 * k(11);
    s.add(`<line x1="${f(hx)}" y1="${f(hy)}" x2="${f(hx)}" y2="${f(hy - rad * 0.9)}" stroke="#555" stroke-width="2"/>`);
    s.add(`<circle cx="${f(hx)}" cy="${f(hy - rad * 1.8)}" r="${f(rad)}" fill="#ffffff" stroke="#d42020" stroke-width="${f(rad * 0.22)}"/>`);
    cockpit(s, { snelheid: 30 });
  });

// =====================================================================
// 19. Ademanalyse
(function () {
  const s = new Svg('schema-ex-gedrag-ademanalyse', 'Het resultaat van een ademanalyse',
    'Een politiecontrole bij nacht. Op de achtergrond knipperen blauwe lichten. Vooraan houdt een hand in een donkere mouw een toestel voor ademanalyse vast. Op het schermpje staat: 0,22 mg/l.', { w: W, h: H, bg: '#0c1220' });
  s.add('<defs><radialGradient id="bl1"><stop offset="0" stop-color="#3a7bff" stop-opacity=".9"/><stop offset="1" stop-color="#3a7bff" stop-opacity="0"/></radialGradient></defs>');
  s.rect(0, 330, W, 270, '#1a1f2a');
  for (const [x, y, r] of [[120, 250, 120], [640, 230, 140], [380, 210, 80]]) s.circle(x, y, r, 'url(#bl1)');
  s.add('<rect x="80" y="270" width="230" height="90" rx="14" fill="#2a2f3a"/><rect x="520" y="260" width="240" height="100" rx="14" fill="#2a2f3a"/>');
  // toestel
  s.add('<g transform="translate(400 330) rotate(-6)">'
    + '<rect x="-95" y="-190" width="190" height="330" rx="34" fill="#e8eaee" stroke="#9aa1aa" stroke-width="4"/>'
    + '<rect x="-70" y="-160" width="140" height="80" rx="8" fill="#10261a" stroke="#555" stroke-width="3"/>'
    + '<text x="0" y="-112" text-anchor="middle" font-family="Consolas, monospace" font-size="38" font-weight="700" fill="#7dff9a">0,22</text>'
    + '<text x="0" y="-88" text-anchor="middle" font-family="Consolas, monospace" font-size="18" fill="#7dff9a">mg/l</text>'
    + '<circle cx="-35" cy="-40" r="14" fill="#9aa1aa"/><circle cx="35" cy="-40" r="14" fill="#9aa1aa"/>'
    + '<rect x="-14" y="-260" width="28" height="80" rx="6" fill="#f4f4f4" stroke="#aaa" stroke-width="2"/>'
    + '</g>');
  // hand
  s.add('<path d="M 300 600 L 330 430 Q 340 395 380 400 L 470 410 Q 500 420 490 450 L 470 600 Z" fill="#1d2433"/>');
  s.add('<path d="M 330 440 Q 320 400 360 392 L 420 392 Q 440 396 432 412 L 380 418 Z" fill="#e7b896"/>');
  done(s, { blok: 'gedrag-alcohol-grenzen', bron: ['GEDR-003', 'GEDR-010'] });
})();

// =====================================================================
// 20. Kind van 1,30 m
(function () {
  const s = new Svg('schema-ex-gedrag-kind-lengte', 'Een kind naast een meetlat',
    'Een kind staat naast een meetlat met streepjes van 1,00 m tot 1,40 m. De bovenkant van het hoofd komt tot aan 1,30 m. Rechts staat de achterbank van een auto met een gordel.', { w: W, h: H, bg: '#eef2f6' });
  s.rect(0, 520, W, 80, '#c9c1b2');
  // meetlat
  const y0 = 520, px = 300; // 300 px per meter vanaf 0,4 m tot 1,5 m -> gebruik schaal
  const yOf = (m) => y0 - (m - 0.0) * 330;
  s.rect(140, yOf(1.5), 40, y0 - yOf(1.5), '#f6e7b4', 'stroke="#8a7a50" stroke-width="2"');
  for (let cm = 100; cm <= 140; cm += 10) {
    const y = yOf(cm / 100);
    s.line(140, y, 180, y, INK, 3);
    s.text(130, y + 6, (cm / 100).toFixed(2).replace('.', ',') + ' m', { size: 17, anchor: 'end', weight: 700 });
  }
  for (let cm = 105; cm < 140; cm += 10) s.line(160, yOf(cm / 100), 180, yOf(cm / 100), INK, 2);
  void px;
  // kind (zijaanzicht, vereenvoudigd), hoofd bovenaan op 1,30 m
  const top = yOf(1.30), x = 240;
  s.add(`<line x1="185" y1="${f(top)}" x2="275" y2="${f(top)}" stroke="#d63a3a" stroke-width="2" stroke-dasharray="6 4"/>`);
  s.circle(x, top + 34, 32, '#e7b896', `stroke="${INK}" stroke-width="2"`);
  s.add(`<path d="M ${x - 32} ${top + 30} A 32 32 0 0 1 ${x + 32} ${top + 30} Z" fill="#7a4a26"/>`);
  s.add(`<rect x="${x - 38}" y="${top + 70}" width="76" height="160" rx="22" fill="#2f6fd6" stroke="${INK}" stroke-width="2"/>`);
  s.add(`<rect x="${x - 32}" y="${top + 225}" width="28" height="${f(y0 - top - 225)}" fill="#3a3f4a"/><rect x="${x + 4}" y="${top + 225}" width="28" height="${f(y0 - top - 225)}" fill="#3a3f4a"/>`);
  // achterbank
  s.add('<path d="M 470 520 L 470 400 Q 470 380 490 380 L 720 380 Q 740 380 740 400 L 740 520 Z" fill="#4a505c"/>');
  s.add('<path d="M 480 380 L 480 200 Q 480 175 505 175 L 705 175 Q 730 175 730 200 L 730 380 Z" fill="#5a616e"/>');
  s.add('<path d="M 700 190 L 560 470" stroke="#1c2230" stroke-width="12" stroke-linecap="round"/><rect x="545" y="462" width="34" height="22" rx="4" fill="#b9bec6"/>');
  done(s, { blok: 'gedrag-kinderzitjes', bron: ['GEDR-001', 'GEDR-004'] });
})();

// =====================================================================
// 21. Kinderzitje naar achteren vooraan, airbag aan (zijaanzicht, voorkant van de auto links)
(function () {
  const s = new Svg('schema-ex-gedrag-zitje-airbag', 'Een babyzitje op de passagiersplaats vooraan',
    'Zijaanzicht van de voorkant van een auto, met de voorruit en het dashboard links. Op de passagiersstoel vooraan staat een babyzitje dat naar achteren kijkt: de baby kijkt naar de achterkant van de auto en de rug van het zitje staat dicht bij het dashboard. Rechtsboven is het lampje voor de passagiersairbag uitvergroot: er brandt een oranje airbag-teken met het woord ON.', { w: W, h: H, bg: '#e9eef3' });
  // carrosserie (zijaanzicht, doorgesneden)
  s.add('<path d="M 0 560 L 0 300 L 70 290 L 250 70 L 800 60 L 800 560 Z" fill="#cfd6de"/>');
  s.add('<path d="M 84 285 L 255 82 L 800 72 L 800 100 L 270 108 L 110 290 Z" fill="#9fc3e0" opacity=".8"/>');
  s.add('<path d="M 0 560 L 800 560 L 800 600 L 0 600 Z" fill="#2a2f38"/>');
  s.add('<path d="M 0 520 L 800 520 L 800 560 L 0 560 Z" fill="#3a404b"/>');
  // dashboard
  s.add('<path d="M 60 300 L 120 270 L 300 262 Q 330 266 330 300 L 318 360 Q 300 380 260 380 L 60 390 Z" fill="#23272f"/>');
  s.add('<path d="M 300 262 Q 330 266 330 300 L 318 360" fill="none" stroke="#3a404b" stroke-width="4"/>');
  // stoel (zitvlak en rugleuning)
  s.add('<path d="M 360 470 L 640 470 Q 668 470 668 440 L 660 425 L 380 425 Q 352 425 352 450 Z" fill="#454c58"/>');
  s.add('<path d="M 600 440 L 690 440 L 735 185 Q 740 160 715 158 L 690 158 Q 668 160 664 185 Z" fill="#4f5664"/>');
  s.add('<rect x="676" y="110" width="52" height="54" rx="16" fill="#4f5664"/>');
  s.add('<rect x="470" y="470" width="40" height="50" fill="#2f343d"/>');
  // babyzitje naar achteren: kuip met de rug naar het dashboard, hoofdeinde links, voeteneinde rechts tegen de rugleuning
  s.add('<path d="M 352 300 Q 330 330 340 380 Q 360 440 430 440 L 640 425 Q 660 422 655 400 L 645 380 Q 560 395 470 380 Q 400 365 392 300 Z" fill="#c0392b" stroke="#1c2230" stroke-width="3"/>');
  s.add('<path d="M 360 330 Q 300 220 470 235 Q 560 245 600 380" fill="none" stroke="#1c2230" stroke-width="12" stroke-linecap="round"/>');
  // baby (gezicht naar rechts = naar achteren)
  s.add('<ellipse cx="520" cy="368" rx="95" ry="26" fill="#f2c9d8" transform="rotate(-8 520 368)"/>');
  s.circle(402, 336, 30, '#e7b896', `stroke="${INK}" stroke-width="2"`);
  s.add('<path d="M 375 322 A 30 30 0 0 1 420 309 Q 400 318 384 334 Z" fill="#7a4a26"/>');
  s.circle(420, 330, 3.2, INK);
  s.add('<path d="M 424 346 Q 430 349 428 353" fill="none" stroke="#1c2230" stroke-width="2"/>');
  // gordel over het zitje
  s.add('<path d="M 700 170 L 470 430" stroke="#15181d" stroke-width="9" stroke-linecap="round"/>');
  s.add('<path d="M 400 432 L 620 418" stroke="#15181d" stroke-width="8" stroke-linecap="round"/>');
  // uitvergroot lampje passagiersairbag
  s.add('<line x1="300" y1="300" x2="540" y2="190" stroke="#1c2230" stroke-width="2" stroke-dasharray="6 5"/>');
  s.add('<rect x="470" y="130" width="200" height="70" rx="12" fill="#0f1217" stroke="#2c323c" stroke-width="3"/>');
  s.add('<g transform="translate(520 165) scale(1.5)" fill="none" stroke="#ffa000" stroke-width="2.6" stroke-linecap="round"><circle cx="-6" cy="-10" r="3" fill="#ffa000"/><path d="M -6 -5 L -3 6 L 6 6"/><path d="M -3 6 L -6 14"/><circle cx="10" cy="-1" r="7"/></g>');
  s.text(615, 178, 'ON', { size: 30, fill: '#ffa000', weight: 800 });
  s.circle(300, 300, 6, '#ffa000');
  done(s, { blok: 'gedrag-kinderzitjes', bron: ['GEDR-004', 'GEDR-019'] });
})();

// =====================================================================
// 22. Vermoeidheid bij nacht
scene('nacht-moe', 'Een donkere weg bij nacht',
  'Zicht door de voorruit op een onverlichte weg bij nacht, buiten de bebouwde kom. Je koplampen verlichten de weg. Rechts staat een blauw bord met een witte P en een pijl naar rechts. Op het scherm in het dashboard staat 02:40.',
  { blok: 'gedrag-vermoeidheid', bron: ['GEDR-009'] }, (s) => {
    cam(s, 1.3);
    lucht(s, 'nacht'); veld(s, '#0d1410');
    grond(s, -3.2, 3.2, 1, 400, '#22262c');
    s.add(`<polygon points="${pt(P(s, -2.5, 0, 3))} ${pt(P(s, 3.5, 0, 3))} ${pt(P(s, 3.2, 0, 60))} ${pt(P(s, -1.5, 0, 60))}" fill="#fff6c8" opacity=".18"/>`);
    streepLijn(s, 0, 4, 120, { col: '#d9d9cf' }); volleLijn(s, 3.05, 3, 120, { col: '#cfcfc4' }); volleLijn(s, -3.05, 3, 120, { col: '#8d8d84' });
    for (const z of [9, 24, 39, 54]) paaltje(s, 3.8, z);
    bord(s, 'F59', 4.6, 22, { b: 0.75, h: 0.95, yb: 1.4 });
    for (let i = 0; i < 40; i++) s.circle((i * 97) % 800, 20 + (i * 53) % 200, 1.2, '#e8ecf5', 'opacity=".6"');
    cockpit(s, { donker: true, snelheid: 80, spiegelKleur: '#10151c', scherm: '<text x="545" y="546" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700" fill="#d8e6f3">02:40</text>' });
  });

// =====================================================================
// 23. Felle regen
scene('felle-regen', 'Rijden in felle regen',
  'Zicht door de voorruit op een weg met twee rijrichtingen buiten de bebouwde kom, overdag, in felle regen. De lucht is donkergrijs. Regendruppels en strepen lopen over de voorruit. Ongeveer 30 meter voor je rijdt een auto met brandende achterlichten, half verborgen in opspattend water.',
  { blok: 'gedrag-mistlichten', bron: ['GEDR-001'] }, (s) => {
    cam(s, 1.3);
    lucht(s, 'regen'); veld(s, '#6f8a62');
    grond(s, -3.2, 3.2, 1, 400, '#41464d');
    streepLijn(s, 0, 4, 200); volleLijn(s, 3.05, 3, 200); volleLijn(s, -3.05, 3, 200);
    for (const z of [10, 30, 50, 70]) paaltje(s, 3.8, z);
    autoAchter(s, 1.6, 32, '#5a6270', { rem: true });
    { const a = P(s, 1.6, 0.3, 32.5); s.add(`<ellipse cx="${f(a[0])}" cy="${f(a[1])}" rx="${f(1.6 * k(32))}" ry="${f(0.5 * k(32))}" fill="#dfe5ea" opacity=".55"/>`); }
    s.rect(0, 0, W, 470, '#aab3bb', 'opacity=".45"');
    regen(s);
    s.add('<path d="M 250 480 L 610 200" stroke="#0d0f13" stroke-width="7" stroke-linecap="round"/><path d="M 520 482 L 770 270" stroke="#0d0f13" stroke-width="7" stroke-linecap="round"/>');
    cockpit(s, { snelheid: 70 });
  });

// =====================================================================
// 24. Rood lampje oliedruk
(function () {
  const s = new Svg('schema-ex-gedrag-olielampje', 'Een rood lampje op het dashboard',
    'Close-up van het instrumentenbord tijdens het rijden. De snelheidsmeter staat op ongeveer 70. Midden tussen de meters brandt een rood lampje met een oliekannetje en een druppel.', { w: W, h: H, bg: '#0b0d11' });
  s.add('<rect x="40" y="90" width="720" height="420" rx="60" fill="#14171d" stroke="#2c323c" stroke-width="4"/>');
  const meter = (cx, cy, r, waarde, max, lab) => {
    s.circle(cx, cy, r, '#0f1217', 'stroke="#3a414c" stroke-width="5"');
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * (0.75 + 1.5 * i / 12);
      s.line(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8), cx + Math.cos(a) * (r - 26), cy + Math.sin(a) * (r - 26), '#d8e6f3', i % 2 ? 2 : 4);
      if (i % 2 === 0) s.text(cx + Math.cos(a) * (r - 46), cy + Math.sin(a) * (r - 46) + 7, String(Math.round(max * i / 12)), { size: 17, fill: '#d8e6f3', weight: 600 });
    }
    const a = Math.PI * (0.75 + 1.5 * waarde / max);
    s.line(cx, cy, cx + Math.cos(a) * (r - 20), cy + Math.sin(a) * (r - 20), '#ff6a3a', 5);
    s.circle(cx, cy, 10, '#3a414c');
    s.text(cx, cy + r * 0.55, lab, { size: 16, fill: '#8d96a3', weight: 600 });
  };
  meter(205, 300, 135, 70, 240, 'km/u');
  meter(595, 300, 135, 2.4, 8, 'x1000/min');
  // olielampje
  const c = '#ff2a2a';
  s.add(`<g transform="translate(400 300) scale(1.25) translate(-32 -32)"><g fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 27 H44 V47 a3 3 0 0 1-3 3 H19 a3 3 0 0 1-3-3 Z"/><path d="M44 31 H52 L58 24"/><path d="M16 31 L5 22"/><path d="M16 27 L22 21 H34"/></g><path d="M5 31 C2 36 2 40 5 40 C8 40 8 36 5 31 Z" fill="${c}"/></g>`);
  s.circle(400, 300, 52, c, 'opacity=".12"');
  done(s, { blok: 'techniek-dashboard-symbolen', bron: ['TECH-012', 'TECH-013'] });
})();

// =====================================================================
// 25. Aanhangwagen: MTM
(function () {
  const s = new Svg('schema-ex-gedrag-aanhangwagen', 'Een auto met een lege aanhangwagen',
    'Zijaanzicht van een grote personenauto die een lege open aanhangwagen met twee assen trekt. Boven de auto staat: MTM 2.400 kg. Boven de aanhangwagen staat: MTM 1.200 kg. De laadbak van de aanhangwagen is leeg.', { w: W, h: H, bg: '#e9eef3' });
  s.rect(0, 430, W, 170, '#9aa0a8');
  s.rect(0, 430, W, 6, '#f4f4f0');
  // auto (zijaanzicht, naar rechts gericht)
  s.add('<path d="M 430 410 L 430 330 Q 440 300 480 296 L 540 250 Q 560 236 600 236 L 690 236 Q 720 238 735 270 L 760 330 Q 772 340 772 360 L 772 410 Z" fill="#2f6fd6" stroke="#1c2230" stroke-width="3"/>');
  s.add('<path d="M 552 260 L 600 248 L 640 248 L 640 296 L 520 296 Z" fill="#cfe6f7" stroke="#1c2230" stroke-width="2"/><path d="M 652 248 L 690 248 Q 712 250 722 276 L 730 296 L 652 296 Z" fill="#cfe6f7" stroke="#1c2230" stroke-width="2"/>');
  for (const x of [500, 700]) { s.circle(x, 412, 30, '#1c2028'); s.circle(x, 412, 12, '#b9bec6'); }
  // trekhaak + aanhangwagen
  s.line(400, 390, 432, 390, '#1c2230', 6);
  s.add('<rect x="90" y="330" width="300" height="60" rx="4" fill="#9aa3ad" stroke="#1c2230" stroke-width="3"/>');
  s.add('<rect x="98" y="338" width="284" height="10" fill="#7d8590"/>');
  for (const x of [200, 270]) { s.circle(x, 412, 24, '#1c2028'); s.circle(x, 412, 9, '#b9bec6'); }
  // labels
  s.label(600, 200, 'MTM 2.400 kg', { size: 26 });
  s.label(240, 290, 'MTM 1.200 kg', { size: 26 });
  done(s, { blok: 'rijbewijs-traject', bron: ['RIJB-011'] });
})();

// =====================================================================
// 26. Voorlopig rijbewijs: zondag 23.10 uur
scene('zondagavond', 'Rijden op zondagavond',
  'Zicht door de voorruit in een verlichte straat in de bebouwde kom, bij avond. Rechts naast je zit een begeleider. Op het scherm in het dashboard staat: zondag 23:10.',
  { blok: 'rijbewijs-oefenperiode-beperkingen', bron: ['RIJB-002'] }, (s) => {
    cam(s, 1.3);
    stadsstraat(s, { lucht: 'nacht', wegKleur: '#2c3038' });
    s.rect(0, 0, W, 470, '#0b1020', 'opacity=".45"');
    for (const z of [12, 30, 48, 66]) { const a = P(s, 3.6, 5.5, z); s.circle(a[0], a[1], 0.25 * k(z), '#ffe7a0'); s.circle(a[0], a[1], 0.9 * k(z), '#ffe7a0', 'opacity=".18"'); }
    autoAchter(s, 1.6, 35, '#5a6270', { rem: false });
    cockpit(s, { donker: true, snelheid: 40, spiegelKleur: '#151b24', scherm: '<text x="545" y="530" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="18" font-weight="600" fill="#9fb2c6">zondag</text><text x="545" y="557" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700" fill="#d8e6f3">23:10</text>' });
    // begeleider (silhouet rechts)
    s.add('<path d="M 690 600 L 700 470 Q 712 430 760 425 L 800 425 L 800 600 Z" fill="#2a3140"/><circle cx="760" cy="385" r="38" fill="#3a3226"/>');
  });

// =====================================================================
// 27. Ongeval vlak voor je
scene('ongeval', 'Een ongeval op de weg',
  'Zicht door de voorruit op een weg met twee rijrichtingen buiten de bebouwde kom. Ongeveer 15 meter voor je staan twee auto’s schuin op de rijbaan na een botsing; uit de motorkap van de rode auto komt wat rook. Naast de grijze auto ligt een persoon op de rijbaan. Er is nog niemand anders ter plaatse.',
  { blok: 'ongeval-stappenplan', bron: ['ONGE-001', 'ONGE-015'] }, (s) => {
    cam(s, 1.3);
    lucht(s); veld(s, '#8fb36d');
    grond(s, -3.2, 3.2, 1, 400, '#5b6068');
    streepLijn(s, 0, 4, 300); volleLijn(s, 3.05, 3, 300); volleLijn(s, -3.05, 3, 300);
    for (const z of [10, 28, 46, 64]) paaltje(s, 3.8, z);
    for (const z of [60, 100]) { boom(s, 9, z, 7); boom(s, -9, z + 20, 7); }
    // twee auto's schuin
    autoAchter(s, -0.6, 19, '#d64545', { b: 2.4 });
    autoAchter(s, 1.9, 16, '#9aa3ad', { b: 2.2 });
    const r = P(s, -0.6, 1.6, 19.5);
    for (let i = 0; i < 5; i++) s.circle(r[0] + i * 6, r[1] - i * 12, 10 + i * 4, '#e6e6e6', 'opacity=".45"');
    // persoon op de grond
    const g = P(s, 0.9, 0, 13.5), kk = k(13.5);
    s.add(`<ellipse cx="${f(g[0])}" cy="${f(g[1] - 0.1 * kk)}" rx="${f(0.85 * kk)}" ry="${f(0.16 * kk)}" fill="#2f6fd6"/><circle cx="${f(g[0] - 0.85 * kk)}" cy="${f(g[1] - 0.12 * kk)}" r="${f(0.13 * kk)}" fill="#e7b896"/>`);
    // scherven
    for (let i = 0; i < 12; i++) { const p = P(s, -0.5 + (i % 4) * 0.6, 0, 14 + (i % 3)); s.rect(p[0], p[1], 3, 2, '#d0d6dc'); }
    cockpit(s, { snelheid: 50 });
  });

// =====================================================================
// 28. Geparkeerde auto geraakt (bovenaanzicht)
(function () {
  const s = new Svg('schema-ex-gedrag-parking-schade', 'Een kras op een geparkeerde auto',
    'Bovenaanzicht van een parking met vakken. Een blauwe auto staat schuin in een vak, met zijn voorhoek tegen de zijkant van een geparkeerde rode auto. Op de rode auto zit een kras en een deuk op de plaats waar de blauwe auto hem raakte. In de rode auto zit niemand en er is niemand op de parking.', { w: W, h: H, bg: '#6b7079' });
  for (let i = 0; i <= 8; i++) s.line(60 + i * 85, 60, 60 + i * 85, 240, '#f4f4f0', 4);
  for (let i = 0; i <= 8; i++) s.line(60 + i * 85, 360, 60 + i * 85, 540, '#f4f4f0', 4);
  s.car(357, 150, 0, 'rood', null);
  s.car(187, 150, 0, 'grijs', null);
  s.car(612, 150, 0, 'wit', null);
  s.car(442, 455, 180, 'groen', null);
  s.car(403, 165, -35, 'blauw', null);
  // kras en deuk op de rode auto (rechterkant)
  s.add('<path d="M 372 132 L 377 137 L 371 142 L 377 147 L 372 152" fill="none" stroke="#f6f6f6" stroke-width="2.5"/>');
  s.circle(374, 146, 9, 'none', 'stroke="#1c2230" stroke-width="2" stroke-dasharray="3 2"');
  done(s, { blok: 'ongeval-vluchtmisdrijf', bron: ['ONGE-001'] });
})();

// =====================================================================
// 29. Stilgevallen op een overweg
scene('overweg-pech', 'Stilgevallen op een overweg',
  'Zicht door de voorruit. Je auto staat stil midden op een overweg: vlak voor je lopen de sporen dwars over de weg. Aan de overkant staan links en rechts palen met de achterkant van een kruis en van de lichten. Aan de overkant gaat links een rood-witte slagboom naar beneden.',
  { blok: 'openbaar-overweg-pech', bron: ['OPEN-003', 'OPEN-001'] }, (s) => {
    cam(s, 1.3);
    lucht(s); veld(s, '#8fb36d');
    grond(s, -3.2, 3.2, 1, 400, '#5b6068');
    streepLijn(s, 0, 14, 300);
    // betonplaten van de overweg en sporen dwars over de weg
    grond(s, -6, 6, 3, 9, '#7a7f87');
    for (const z of [3.6, 5.03, 6.8, 8.23]) { grond(s, -40, 40, z - 0.05, z + 0.05, '#4a4f57'); grond(s, -40, 40, z + 0.05, z + 0.08, '#c9ced4'); }
    grond(s, -40, -6, 3, 9, '#8a7a66'); grond(s, 6, 40, 3, 9, '#8a7a66');
    // kruisen met lichten
    const kruis = (X, Z) => {
      const g = P(s, X, 0, Z), t = P(s, X, 3.2, Z), kk = k(Z);
      s.add(`<rect x="${f(g[0] - 0.06 * kk)}" y="${f(t[1])}" width="${f(0.12 * kk)}" height="${f(g[1] - t[1])}" fill="#e6e6e6" stroke="#333" stroke-width="0.6"/>`);
      const cx = t[0], cy = t[1] + 0.25 * kk, l = 0.6 * kk, w = 0.16 * kk;
      for (const rot of [35, -35]) s.add(`<rect x="${f(cx - l)}" y="${f(cy - w / 2)}" width="${f(2 * l)}" height="${f(w)}" fill="#8d949e" stroke="#5a6068" stroke-width="${f(0.03 * kk)}" transform="rotate(${rot} ${f(cx)} ${f(cy)})"/>`);
      const ly = t[1] + 1.0 * kk;
      s.rect(cx - 0.45 * kk, ly - 0.15 * kk, 0.9 * kk, 0.3 * kk, '#5a6068', `rx="${f(0.1 * kk)}"`);
    };
    kruis(4.2, 11); kruis(-4.2, 11);
    // slagboom aan de overkant (rechts, half naar beneden)
    const sb = P(s, -3.6, 1.0, 11), se = P(s, 0.3, 2.0, 11), kk = k(11);
    s.add(`<line x1="${f(sb[0])}" y1="${f(sb[1])}" x2="${f(se[0])}" y2="${f(se[1])}" stroke="#ffffff" stroke-width="${f(0.12 * kk)}"/>`);
    for (let i = 0; i < 5; i++) { const a = i / 5 + 0.05, b = a + 0.1; s.add(`<line x1="${f(sb[0] + (se[0] - sb[0]) * a)}" y1="${f(sb[1] + (se[1] - sb[1]) * a)}" x2="${f(sb[0] + (se[0] - sb[0]) * b)}" y2="${f(sb[1] + (se[1] - sb[1]) * b)}" stroke="#d42020" stroke-width="${f(0.12 * kk)}"/>`); }
    cockpit(s, { snelheid: 0 });
  });

// =====================================================================
// 30. Bal tussen geparkeerde auto's
scene('bal', 'Een bal tussen geparkeerde auto’s',
  'Zicht door de voorruit in een woonstraat met huizen. Rechts staan auto’s geparkeerd langs het trottoir. Tussen twee geparkeerde auto’s rolt een rode bal de rijbaan op. Je ziet niemand.',
  { blok: 'kwetsbaar-algemeen', bron: ['KWET-001'] }, (s) => {
    cam(s, 0.6);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.2, 4.9, 1, 300, '#5b6068');
    trottoir(s, 4.9, 7.3, 1, 300); trottoir(s, -5.8, -3.2, 1, 300);
    huizen(s, 7.3, 5, 140, { start: 4 }); huizen(s, -5.8, 5, 140, { start: 0 });
    for (const [Z, kl] of [[28, '#2ea36b'], [20.5, '#ececec'], [12.8, '#8e5bd1']]) {
      zijvlak(s, 3.0, Z, Z + 4.3, 0.15, 1.3, kl, 'stroke="#20242b" stroke-width="0.6"');
      autoAchter(s, 3.9, Z, kl);
    }
    const c = P(s, 2.45, 0.17, 10.2); s.add(`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(0.17 * k(10.2))}" fill="#e0302a" stroke="#fff" stroke-width="1"/>`);
    cockpit(s, { snelheid: 30 });
  });

// ---------- registratie ----------
const idx = REG.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-examen-gedrag.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + " examenschema's (gedrag) geschreven");
