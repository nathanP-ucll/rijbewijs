'use strict';
// Beelden voor de examenmodus, thema 'kwetsbaar' (voetgangers, fietsers, bromfietsen, steps, ruiters en dieren).
// Realistische scènes vanuit de bestuurdersplaats (zicht door de voorruit, met dashboard) of van bovenaf.
// Genereert site/img/schemas/schema-ex-kwetsbaar-*.svg en data/schemas-extra-examen-kwetsbaar.json (type 'oefening').
// Gebruik: node scripts/schemas/examen-kwetsbaar.js
// Helpers overgenomen uit examen-gedrag.js (niet gewijzigd daar), aangevuld met eigen helpers.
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
  const s = new Svg('schema-ex-kwetsbaar-' + naam, titel, desc, { w: W, h: H, bg: 'none' });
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

// ---------- extra helpers (kwetsbaar) ----------
// veelhoek op de grond, punten [X, Z]
function grondPoly(s, pts, fill, extra = '') {
  s.add(`<polygon points="${pts.map(([X, Z]) => pt(P(s, X, 0, Z))).join(' ')}" fill="${fill}" ${extra}/>`);
}
// fietssymbool op de grond, middelpunt (X0, Z0), lengte ~1.6 m in de rijrichting
function fietsGrond(s, X0, Z0, col = '#f4f4f0') {
  const wz = (dz) => Z0 + dz;
  const ring = (zc, r) => {
    const pts = [];
    for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * Math.PI; pts.push(pt(P(s, X0 + Math.cos(a) * r, 0, zc + Math.sin(a) * r))); }
    return pts.join(' ');
  };
  const sw = f(0.08 * k(Z0));
  s.add(`<g fill="none" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round"><polygon points="${ring(wz(-0.55), 0.32)}"/><polygon points="${ring(wz(0.55), 0.32)}"/>`
    + `<polyline points="${pt(P(s, X0, 0, wz(-0.55)))} ${pt(P(s, X0 + 0.05, 0, wz(0)))} ${pt(P(s, X0, 0, wz(0.45)))} ${pt(P(s, X0, 0, wz(0.55)))}"/>`
    + `<polyline points="${pt(P(s, X0 + 0.05, 0, wz(0)))} ${pt(P(s, X0 + 0.02, 0, wz(-0.25)))} ${pt(P(s, X0, 0, wz(0.4)))}"/>`
    + `<line x1="${pt(P(s, X0 - 0.3, 0, wz(0.45))).split(',')[0]}" y1="${pt(P(s, X0 - 0.3, 0, wz(0.45))).split(',')[1]}" x2="${pt(P(s, X0 + 0.3, 0, wz(0.45))).split(',')[0]}" y2="${pt(P(s, X0 + 0.3, 0, wz(0.45))).split(',')[1]}"/></g>`);
}
// rij witte blokjes dwars over de weg (fietsoversteekplaats), op diepte Z
function blokjesRij(s, X1, X2, Z, d = 0.5) {
  for (let x = X1; x < X2 - 0.2; x += 1.0) grond(s, x, x + 0.5, Z, Z + d, '#f4f4f0');
}
// verkeerslicht op paal: aan = 'rood' | 'oranje' | 'groen'
function vlicht(s, X, Z, aan, o = {}) {
  const yb = o.yb || 2.1, kk = k(Z);
  const g = P(s, X, 0, Z), top = P(s, X, yb + 0.95, Z);
  s.add(`<rect x="${f(g[0] - 0.05 * kk)}" y="${f(top[1])}" width="${f(0.1 * kk)}" height="${f(g[1] - top[1])}" fill="#3a3f47"/>`);
  const kx = g[0], ky = top[1];
  s.add(`<rect x="${f(kx - 0.17 * kk)}" y="${f(ky)}" width="${f(0.34 * kk)}" height="${f(0.95 * kk)}" rx="${f(0.05 * kk)}" fill="#1b1e24" stroke="#555" stroke-width="0.8"/>`);
  const kl = { rood: ['#ff2a1f', '#3a1a1a'], oranje: ['#ffb000', '#3a2e14'], groen: ['#2fe06a', '#163a22'] };
  ['rood', 'oranje', 'groen'].forEach((c, i) => {
    const cy = ky + (0.17 + i * 0.3) * kk, r = 0.11 * kk;
    if (aan === c) s.add(`<circle cx="${f(kx)}" cy="${f(cy)}" r="${f(r * 2.2)}" fill="${kl[c][0]}" opacity=".25"/>`);
    s.add(`<circle cx="${f(kx)}" cy="${f(cy)}" r="${f(r)}" fill="${aan === c ? kl[c][0] : kl[c][1]}"/>`);
  });
  return { onder: P(s, X, yb, Z)[1], kk };
}
// fietser van achteren, met schaalfactor m (m < 1: kind)
function fietserAchterM(s, X, Z, o = {}) {
  const m = o.m || 1, kk = k(Z) * m, g = P(s, X, 0, Z), x = g[0], y = g[1];
  s.add(`<rect x="${f(x - 0.03 * kk)}" y="${f(y - 0.68 * kk)}" width="${f(0.06 * kk)}" height="${f(0.68 * kk)}" rx="${f(0.03 * kk)}" fill="#1b1d22"/>`);
  s.add(`<rect x="${f(x - 0.16 * kk)}" y="${f(y - 0.98 * kk)}" width="${f(0.32 * kk)}" height="${f(0.08 * kk)}" fill="#1b1d22"/>`);
  s.add(`<rect x="${f(x - 0.18 * kk)}" y="${f(y - 1.0 * kk)}" width="${f(0.36 * kk)}" height="${f(0.22 * kk)}" rx="${f(0.06 * kk)}" fill="${o.broek || '#263040'}"/>`);
  s.add(`<path d="M ${f(x - 0.22 * kk)} ${f(y - 0.82 * kk)} L ${f(x - 0.2 * kk)} ${f(y - 1.45 * kk)} L ${f(x + 0.2 * kk)} ${f(y - 1.45 * kk)} L ${f(x + 0.22 * kk)} ${f(y - 0.82 * kk)} Z" fill="${o.jas || '#c0392b'}"/>`);
  if (o.rugzak) s.add(`<rect x="${f(x - 0.15 * kk)}" y="${f(y - 1.4 * kk)}" width="${f(0.3 * kk)}" height="${f(0.35 * kk)}" rx="${f(0.06 * kk)}" fill="${o.rugzak}"/>`);
  s.add(`<circle cx="${f(x)}" cy="${f(y - 1.58 * kk)}" r="${f(0.12 * kk)}" fill="${o.haar || '#4a3426'}"/>`);
  if (o.helm) s.add(`<path d="M ${f(x - 0.14 * kk)} ${f(y - 1.58 * kk)} A ${f(0.14 * kk)} ${f(0.14 * kk)} 0 0 1 ${f(x + 0.14 * kk)} ${f(y - 1.58 * kk)} Z" fill="${o.helm}"/>`);
  s.add(`<rect x="${f(x - 0.07 * kk)}" y="${f(y - 0.62 * kk)}" width="${f(0.14 * kk)}" height="${f(0.06 * kk)}" fill="#d42020"/>`);
  if (o.plaat) s.add(`<rect x="${f(x - 0.11 * kk)}" y="${f(y - 0.56 * kk)}" width="${f(0.22 * kk)}" height="${f(0.13 * kk)}" fill="#f6d32d" stroke="#333" stroke-width="0.6"/>`);
}
// fietser in zijaanzicht (rijdt naar links bij dir = -1, naar rechts bij dir = 1)
function fietserZij(s, X, Z, dir = 1, o = {}) {
  const kk = k(Z), g = P(s, X, 0, Z), x = g[0], y = g[1], r = 0.34 * kk, d = 0.55 * kk;
  const w1 = x + dir * d, w2 = x - dir * d;
  const jas = o.jas || '#2f6fd6', broek = o.broek || '#263040';
  s.add(`<g fill="none" stroke-linecap="round"><circle cx="${f(w1)}" cy="${f(y - r)}" r="${f(r)}" stroke="#1b1d22" stroke-width="${f(0.05 * kk)}"/><circle cx="${f(w2)}" cy="${f(y - r)}" r="${f(r)}" stroke="#1b1d22" stroke-width="${f(0.05 * kk)}"/>`
    + `<path d="M ${f(w2)} ${f(y - r)} L ${f(x)} ${f(y - r)} L ${f(x + dir * 0.35 * kk)} ${f(y - 0.85 * kk)} L ${f(x - dir * 0.1 * kk)} ${f(y - 0.85 * kk)} Z" stroke="${o.kader || '#7a7f88'}" stroke-width="${f(0.045 * kk)}"/>`
    + `<line x1="${f(x + dir * 0.35 * kk)}" y1="${f(y - 0.85 * kk)}" x2="${f(w1)}" y2="${f(y - r)}" stroke="${o.kader || '#7a7f88'}" stroke-width="${f(0.045 * kk)}"/>`
    + `<line x1="${f(x + dir * 0.35 * kk)}" y1="${f(y - 0.85 * kk)}" x2="${f(x + dir * 0.3 * kk)}" y2="${f(y - 1.05 * kk)}" stroke="#1b1d22" stroke-width="${f(0.04 * kk)}"/></g>`);
  // berijder
  const heup = [x - dir * 0.1 * kk, y - 0.95 * kk], sch = [x + dir * 0.12 * kk, y - 1.45 * kk];
  s.add(`<g stroke-linecap="round" fill="none"><polyline points="${f(heup[0])},${f(heup[1])} ${f(x + dir * 0.12 * kk)},${f(y - 0.62 * kk)} ${f(x + dir * 0.02 * kk)},${f(y - 0.3 * kk)}" stroke="${broek}" stroke-width="${f(0.12 * kk)}"/>`
    + `<line x1="${f(heup[0])}" y1="${f(heup[1])}" x2="${f(sch[0])}" y2="${f(sch[1])}" stroke="${jas}" stroke-width="${f(0.3 * kk)}"/>`
    + `<line x1="${f(sch[0])}" y1="${f(sch[1] + 0.05 * kk)}" x2="${f(x + dir * 0.3 * kk)}" y2="${f(y - 1.05 * kk)}" stroke="${jas}" stroke-width="${f(0.09 * kk)}"/></g>`);
  s.add(`<circle cx="${f(sch[0] + dir * 0.06 * kk)}" cy="${f(sch[1] - 0.17 * kk)}" r="${f(0.12 * kk)}" fill="#e7b896"/>`);
  if (o.helm) s.add(`<path d="M ${f(sch[0] + dir * 0.06 * kk - 0.14 * kk)} ${f(sch[1] - 0.18 * kk)} A ${f(0.14 * kk)} ${f(0.14 * kk)} 0 0 1 ${f(sch[0] + dir * 0.06 * kk + 0.14 * kk)} ${f(sch[1] - 0.18 * kk)} Z" fill="${o.helm}"/>`);
}
// bromfiets (scooter) van achteren
function scooterAchter(s, X, Z, o = {}) {
  const kk = k(Z), g = P(s, X, 0, Z), x = g[0], y = g[1];
  s.add(`<rect x="${f(x - 0.06 * kk)}" y="${f(y - 0.45 * kk)}" width="${f(0.12 * kk)}" height="${f(0.45 * kk)}" rx="${f(0.05 * kk)}" fill="#15171b"/>`);
  s.add(`<path d="M ${f(x - 0.2 * kk)} ${f(y - 0.32 * kk)} L ${f(x - 0.24 * kk)} ${f(y - 0.8 * kk)} L ${f(x + 0.24 * kk)} ${f(y - 0.8 * kk)} L ${f(x + 0.2 * kk)} ${f(y - 0.32 * kk)} Z" fill="${o.kleur || '#e8e8e8'}" stroke="#333" stroke-width="${f(Math.max(0.6, 0.01 * kk))}"/>`);
  s.add(`<rect x="${f(x - 0.09 * kk)}" y="${f(y - 0.74 * kk)}" width="${f(0.18 * kk)}" height="${f(0.07 * kk)}" fill="#d42020"/>`);
  if (o.plaat !== false) s.add(`<rect x="${f(x - 0.1 * kk)}" y="${f(y - 0.55 * kk)}" width="${f(0.2 * kk)}" height="${f(0.13 * kk)}" fill="#f6d32d" stroke="#333" stroke-width="${f(Math.max(0.5, 0.008 * kk))}"/>`);
  // berijder
  s.add(`<rect x="${f(x - 0.2 * kk)}" y="${f(y - 1.0 * kk)}" width="${f(0.4 * kk)}" height="${f(0.22 * kk)}" rx="${f(0.07 * kk)}" fill="${o.broek || '#2a2f3a'}"/>`);
  s.add(`<path d="M ${f(x - 0.22 * kk)} ${f(y - 0.86 * kk)} L ${f(x - 0.21 * kk)} ${f(y - 1.42 * kk)} L ${f(x + 0.21 * kk)} ${f(y - 1.42 * kk)} L ${f(x + 0.22 * kk)} ${f(y - 0.86 * kk)} Z" fill="${o.jas || '#3d4a5c'}"/>`);
  s.add(`<circle cx="${f(x)}" cy="${f(y - 1.58 * kk)}" r="${f(0.16 * kk)}" fill="${o.helm || '#1b1d22'}"/>`);
  s.add(`<rect x="${f(x - 0.12 * kk)}" y="${f(y - 1.6 * kk)}" width="${f(0.24 * kk)}" height="${f(0.05 * kk)}" fill="#5d6670"/>`);
  // spiegels
  for (const sx of [-1, 1]) s.add(`<line x1="${f(x + sx * 0.22 * kk)}" y1="${f(y - 1.15 * kk)}" x2="${f(x + sx * 0.34 * kk)}" y2="${f(y - 1.3 * kk)}" stroke="#1b1d22" stroke-width="${f(0.03 * kk)}"/><ellipse cx="${f(x + sx * 0.36 * kk)}" cy="${f(y - 1.33 * kk)}" rx="${f(0.05 * kk)}" ry="${f(0.035 * kk)}" fill="#1b1d22"/>`);
}
// elektrische step met berijder, vooraanzicht (komt naar je toe)
function stepVoor(s, X, Z, o = {}) {
  const kk = k(Z), g = P(s, X, 0, Z), x = g[0], y = g[1];
  // voorwiel
  s.add(`<ellipse cx="${f(x)}" cy="${f(y - 0.12 * kk)}" rx="${f(0.05 * kk)}" ry="${f(0.12 * kk)}" fill="#15171b"/>`);
  // berijder (staat iets hoger, op de plank), achter de stuurstang
  const yp = y - 0.14 * kk;
  const sc = 1.75 * kk, bw = sc * 0.25, jas = o.jas || '#3a7d6a', broek = o.broek || '#2a2f3a';
  s.add(`<rect x="${f(x - bw * 0.42)}" y="${f(yp - sc * 0.47)}" width="${f(bw * 0.36)}" height="${f(sc * 0.47)}" fill="${broek}"/>`);
  s.add(`<rect x="${f(x + bw * 0.06)}" y="${f(yp - sc * 0.47)}" width="${f(bw * 0.36)}" height="${f(sc * 0.47)}" fill="${broek}"/>`);
  s.add(`<rect x="${f(x - bw * 0.6)}" y="${f(yp - 0.02 * kk)}" width="${f(bw * 1.2)}" height="${f(0.07 * kk)}" rx="${f(0.02 * kk)}" fill="#1b1d22"/>`);
  s.add(`<rect x="${f(x - bw / 2)}" y="${f(yp - sc * 0.84)}" width="${f(bw)}" height="${f(sc * 0.4)}" rx="${f(bw * 0.2)}" fill="${jas}"/>`);
  s.add(`<circle cx="${f(x)}" cy="${f(yp - sc * 0.92)}" r="${f(sc * 0.075)}" fill="#e7b896"/>`);
  s.add(`<path d="M ${f(x - sc * 0.075)} ${f(yp - sc * 0.93)} A ${f(sc * 0.075)} ${f(sc * 0.075)} 0 0 1 ${f(x + sc * 0.075)} ${f(yp - sc * 0.93)} Z" fill="${o.haar || '#2b2018'}"/>`);
  // stuurstang en stuur (licht metaal met donkere rand, duidelijk voor het lichaam)
  s.add(`<line x1="${f(x)}" y1="${f(y - 0.1 * kk)}" x2="${f(x)}" y2="${f(y - 1.08 * kk)}" stroke="#1b1d22" stroke-width="${f(0.085 * kk)}" stroke-linecap="round"/>`);
  s.add(`<line x1="${f(x)}" y1="${f(y - 0.1 * kk)}" x2="${f(x)}" y2="${f(y - 1.08 * kk)}" stroke="#cfd4da" stroke-width="${f(0.05 * kk)}" stroke-linecap="round"/>`);
  s.add(`<line x1="${f(x - 0.3 * kk)}" y1="${f(y - 1.08 * kk)}" x2="${f(x + 0.3 * kk)}" y2="${f(y - 1.08 * kk)}" stroke="#1b1d22" stroke-width="${f(0.06 * kk)}" stroke-linecap="round"/>`);
  s.add(`<rect x="${f(x - 0.06 * kk)}" y="${f(y - 0.98 * kk)}" width="${f(0.12 * kk)}" height="${f(0.07 * kk)}" rx="${f(0.02 * kk)}" fill="#fffbe0" stroke="#1b1d22" stroke-width="${f(0.012 * kk)}"/>`);
  s.add(`<path d="M ${f(x - 0.09 * kk)} ${f(y - 0.2 * kk)} A ${f(0.09 * kk)} ${f(0.09 * kk)} 0 0 1 ${f(x + 0.09 * kk)} ${f(y - 0.2 * kk)}" fill="none" stroke="#1b1d22" stroke-width="${f(0.03 * kk)}"/>`);
  // armen naar het stuur
  for (const sx of [-1, 1]) s.add(`<line x1="${f(x + sx * bw * 0.45)}" y1="${f(yp - sc * 0.78)}" x2="${f(x + sx * 0.24 * kk)}" y2="${f(y - 1.05 * kk)}" stroke="${jas}" stroke-width="${f(0.08 * kk)}" stroke-linecap="round"/>`);
}
// elektrische step met berijder, van achteren gezien (rijdt van je weg); de step staat iets schuin
// (voorkant wat naar links) zodat plank, stuurstang en stuur naast het lichaam zichtbaar zijn
function stepAchter(s, X, Z, o = {}) {
  const kk = k(Z), g = P(s, X, 0, Z), x = g[0], y = g[1];
  const sc = 1.75 * kk, bw = sc * 0.25, jas = o.jas || '#3a7d6a', broek = o.broek || '#2a2f3a';
  const XF = X - 0.05, ZF = Z + 0.8, kf = k(ZF);
  const L = (A, B, col, w) => s.add(`<line x1="${f(A[0])}" y1="${f(A[1])}" x2="${f(B[0])}" y2="${f(B[1])}" stroke="${col}" stroke-width="${f(w)}" stroke-linecap="round"/>`);
  const voorG = P(s, XF, 0.12, ZF), voorT = P(s, XF, 1.1, ZF);
  // voorwiel, plank, stuurstang en stuur
  s.add(`<ellipse cx="${f(P(s, XF, 0.1, ZF)[0])}" cy="${f(P(s, XF, 0.1, ZF)[1])}" rx="${f(0.06 * kf)}" ry="${f(0.1 * kf)}" fill="#15171b"/>`);
  L(P(s, X, 0.12, Z), voorG, '#1b1d22', 0.09 * kk);
  L(voorG, voorT, '#1b1d22', 0.075 * kf);
  L(voorG, voorT, '#cfd4da', 0.04 * kf);
  L(P(s, XF - 0.3, 1.1, ZF), P(s, XF + 0.3, 1.1, ZF), '#1b1d22', 0.06 * kf);
  // achterwiel met rood achterlicht
  s.add(`<ellipse cx="${f(x)}" cy="${f(y - 0.1 * kk)}" rx="${f(0.06 * kk)}" ry="${f(0.1 * kk)}" fill="#15171b"/>`);
  const yp = y - 0.16 * kk;
  // berijder (rug naar je toe), voeten na elkaar op de plank
  s.add(`<rect x="${f(x - bw * 0.42)}" y="${f(yp - sc * 0.47)}" width="${f(bw * 0.36)}" height="${f(sc * 0.47)}" fill="${broek}"/>`);
  s.add(`<rect x="${f(x + bw * 0.06)}" y="${f(yp - sc * 0.47)}" width="${f(bw * 0.36)}" height="${f(sc * 0.47)}" fill="${broek}"/>`);
  s.add(`<rect x="${f(x - bw / 2)}" y="${f(yp - sc * 0.84)}" width="${f(bw)}" height="${f(sc * 0.4)}" rx="${f(bw * 0.2)}" fill="${jas}"/>`);
  if (o.rugzak !== false) s.add(`<rect x="${f(x - bw * 0.36)}" y="${f(yp - sc * 0.8)}" width="${f(bw * 0.72)}" height="${f(sc * 0.24)}" rx="${f(bw * 0.12)}" fill="${o.rugzak || '#3a3f4a'}"/>`);
  s.add(`<circle cx="${f(x)}" cy="${f(yp - sc * 0.92)}" r="${f(sc * 0.075)}" fill="${o.haar || '#2b2018'}"/>`);
  // armen naar het stuur
  const sh = [x - bw * 0.45, yp - sc * 0.78], sr = [x + bw * 0.45, yp - sc * 0.78];
  L(sh, P(s, XF - 0.26, 1.1, ZF), jas, 0.08 * kk);
  L(sr, P(s, XF + 0.26, 1.1, ZF), jas, 0.08 * kk);
  s.add(`<rect x="${f(x - 0.05 * kk)}" y="${f(y - 0.27 * kk)}" width="${f(0.1 * kk)}" height="${f(0.05 * kk)}" fill="#d42020"/>`);
}
// paard met ruiter, van achteren
function ruiterAchter(s, X, Z, o = {}) {
  const kk = k(Z), g = P(s, X, 0, Z), x = g[0], y = g[1];
  const vacht = o.vacht || '#7a4a2a', poot = o.poot || '#3a2418';
  // poten (voorpoten iets naar binnen en korter zichtbaar)
  for (const [dx, h] of [[-0.12, 0.85], [0.12, 0.85]]) s.add(`<rect x="${f(x + dx * kk - 0.035 * kk)}" y="${f(y - (h + 0.03) * kk)}" width="${f(0.07 * kk)}" height="${f(h * kk)}" fill="${poot}"/>`);
  for (const dx of [-0.2, 0.2]) s.add(`<rect x="${f(x + dx * kk - 0.045 * kk)}" y="${f(y - 0.95 * kk)}" width="${f(0.09 * kk)}" height="${f(0.95 * kk)}" rx="${f(0.03 * kk)}" fill="${poot}"/>`);
  // romp en kont
  s.add(`<ellipse cx="${f(x)}" cy="${f(y - 1.3 * kk)}" rx="${f(0.33 * kk)}" ry="${f(0.36 * kk)}" fill="${vacht}"/>`);
  s.add(`<path d="M ${f(x)} ${f(y - 1.55 * kk)} Q ${f(x + 0.07 * kk)} ${f(y - 1.1 * kk)} ${f(x - 0.02 * kk)} ${f(y - 0.65 * kk)}" stroke="${o.staart || '#2a1a10'}" stroke-width="${f(0.1 * kk)}" fill="none" stroke-linecap="round"/>`);
  // hals en oren boven de ruiter uit
  s.add(`<path d="M ${f(x - 0.09 * kk)} ${f(y - 1.95 * kk)} L ${f(x - 0.06 * kk)} ${f(y - 2.08 * kk)} L ${f(x - 0.02 * kk)} ${f(y - 1.95 * kk)} Z M ${f(x + 0.02 * kk)} ${f(y - 1.95 * kk)} L ${f(x + 0.06 * kk)} ${f(y - 2.08 * kk)} L ${f(x + 0.09 * kk)} ${f(y - 1.95 * kk)} Z" fill="${vacht}"/>`);
  // ruiter: benen aan weerszijden, romp, hoofd met cap
  for (const sx of [-1, 1]) s.add(`<rect x="${f(x + sx * 0.33 * kk - 0.05 * kk)}" y="${f(y - 1.62 * kk)}" width="${f(0.1 * kk)}" height="${f(0.62 * kk)}" rx="${f(0.04 * kk)}" fill="${o.broek || '#d9d2c3'}"/>`);
  for (const sx of [-1, 1]) s.add(`<rect x="${f(x + sx * 0.33 * kk - 0.06 * kk)}" y="${f(y - 1.1 * kk)}" width="${f(0.12 * kk)}" height="${f(0.12 * kk)}" fill="#1b1d22"/>`);
  s.add(`<rect x="${f(x - 0.21 * kk)}" y="${f(y - 2.3 * kk)}" width="${f(0.42 * kk)}" height="${f(0.66 * kk)}" rx="${f(0.08 * kk)}" fill="${o.jas || '#2d4a8a'}"/>`);
  if (o.hesje) s.add(`<rect x="${f(x - 0.21 * kk)}" y="${f(y - 2.28 * kk)}" width="${f(0.42 * kk)}" height="${f(0.5 * kk)}" rx="${f(0.08 * kk)}" fill="#d9f20f"/><rect x="${f(x - 0.21 * kk)}" y="${f(y - 1.98 * kk)}" width="${f(0.42 * kk)}" height="${f(0.04 * kk)}" fill="#c9cdd2"/>`);
  s.add(`<circle cx="${f(x)}" cy="${f(y - 2.45 * kk)}" r="${f(0.12 * kk)}" fill="#e7b896"/>`);
  s.add(`<path d="M ${f(x - 0.14 * kk)} ${f(y - 2.44 * kk)} A ${f(0.14 * kk)} ${f(0.14 * kk)} 0 0 1 ${f(x + 0.14 * kk)} ${f(y - 2.44 * kk)} Z" fill="${o.cap || '#1b1d22'}"/>`);
}
// schaap in zijaanzicht (kop naar rechts bij dir = 1)
function schaap(s, X, Z, dir = 1, o = {}) {
  const kk = k(Z), g = P(s, X, 0, Z), x = g[0], y = g[1];
  for (const dx of [-0.32, -0.2, 0.2, 0.32]) s.add(`<rect x="${f(x + dx * kk - 0.025 * kk)}" y="${f(y - 0.42 * kk)}" width="${f(0.05 * kk)}" height="${f(0.42 * kk)}" fill="#2a2420"/>`);
  s.add(`<ellipse cx="${f(x)}" cy="${f(y - 0.6 * kk)}" rx="${f(0.5 * kk)}" ry="${f(0.27 * kk)}" fill="${o.wol || '#eeeae0'}" stroke="#bdb6a6" stroke-width="${f(Math.max(0.5, 0.012 * kk))}"/>`);
  s.add(`<ellipse cx="${f(x + dir * 0.55 * kk)}" cy="${f(y - 0.72 * kk)}" rx="${f(0.13 * kk)}" ry="${f(0.1 * kk)}" fill="#2a2420"/>`);
}
// hond in zijaanzicht
function hond(s, X, Z, dir = 1) {
  const kk = k(Z), g = P(s, X, 0, Z), x = g[0], y = g[1];
  for (const dx of [-0.22, 0.2]) s.add(`<rect x="${f(x + dx * kk - 0.025 * kk)}" y="${f(y - 0.32 * kk)}" width="${f(0.05 * kk)}" height="${f(0.32 * kk)}" fill="#1b1d22"/>`);
  s.add(`<ellipse cx="${f(x)}" cy="${f(y - 0.38 * kk)}" rx="${f(0.28 * kk)}" ry="${f(0.12 * kk)}" fill="#1b1d22"/>`);
  s.add(`<circle cx="${f(x + dir * 0.3 * kk)}" cy="${f(y - 0.5 * kk)}" r="${f(0.09 * kk)}" fill="#1b1d22"/><ellipse cx="${f(x + dir * 0.3 * kk)}" cy="${f(y - 0.48 * kk)}" rx="${f(0.05 * kk)}" ry="${f(0.03 * kk)}" fill="#f4f4f0"/>`);
}
// bus van voren gezien (komt je tegemoet of staat stil), zijkant zichtbaar als ze links of rechts van de camera staat
function busVoor(s, X1, X2, Z, len, hoog, kleur, o = {}) {
  const zijX = X2 < s._cx ? X2 : (X1 > s._cx ? X1 : null);
  if (zijX != null) {
    zijvlak(s, zijX, Z, Z + len, 0.35, hoog, o.zij || kleur, 'stroke="#20242b" stroke-width="0.8"');
    for (let za = Z + 2.2; za + 1.6 < Z + len - 0.3; za += 2.2) zijvlak(s, zijX, za, za + 1.6, 1.3, hoog - 0.5, '#41586b');
    zijvlak(s, zijX, Z, Z + len, 0.9, 1.15, '#f6d32d');
    for (const wz of [Z + 2.4, Z + len - 2.5]) {
      const c = P(s, zijX, 0.45, wz);
      s.add(`<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(0.18 * k(wz))}" ry="${f(0.45 * k(wz))}" fill="#15181d"/>`);
    }
  }
  frontvlak(s, X1, X2, 0.3, hoog, Z, kleur, 'stroke="#20242b" stroke-width="1"');
  frontvlak(s, X1 + 0.15, X2 - 0.15, 1.2, hoog - 0.3, Z, '#4d6275');
  frontvlak(s, X1 + 0.3, X2 - 0.3, hoog - 0.28, hoog - 0.05, Z, '#1b1e24');
  frontvlak(s, X1, X2, 0.85, 1.1, Z, '#f6d32d');
  const kk = k(Z);
  for (const xa of [X1 + 0.3, X2 - 0.3]) { const c = P(s, xa, 0.65, Z); s.add(`<rect x="${f(c[0] - 0.14 * kk)}" y="${f(c[1] - 0.06 * kk)}" width="${f(0.28 * kk)}" height="${f(0.12 * kk)}" fill="#e8e8e0"/>`); }
  if (o.knip === 'W') for (const xa of [X1 + 0.12, X2 - 0.12]) { const c = P(s, xa, 0.9, Z); knipper(s, c[0], c[1], Math.max(1.5, 0.07 * kk)); }
}
// nadarhek (dranghek) dwars of schuin, van X1 tot X2 op diepte Z
function hek(s, X1, X2, Z1, Z2) {
  const a1 = P(s, X1, 1.1, Z1), a2 = P(s, X2, 1.1, Z2), b1 = P(s, X1, 0.12, Z1), b2 = P(s, X2, 0.12, Z2), kk = k((Z1 + Z2) / 2);
  s.add(`<polygon points="${pt(a1)} ${pt(a2)} ${pt(b2)} ${pt(b1)}" fill="none" stroke="#d9dde2" stroke-width="${f(0.05 * kk)}"/>`);
  const n = Math.round(Math.hypot(X2 - X1, Z2 - Z1) / 0.12);
  for (let i = 1; i < n; i++) { const t = i / n, X = X1 + (X2 - X1) * t, Zz = Z1 + (Z2 - Z1) * t; const p1 = P(s, X, 1.1, Zz), p2 = P(s, X, 0.12, Zz); s.add(`<line x1="${f(p1[0])}" y1="${f(p1[1])}" x2="${f(p2[0])}" y2="${f(p2[1])}" stroke="#c9cdd2" stroke-width="${f(0.018 * kk)}"/>`); }
  for (const [X, Zz] of [[X1, Z1], [X2, Z2]]) { const p1 = P(s, X, 0.12, Zz), p2 = P(s, X, 0, Zz); s.add(`<line x1="${f(p1[0])}" y1="${f(p1[1])}" x2="${f(p2[0])}" y2="${f(p2[1])}" stroke="#9aa1aa" stroke-width="${f(0.05 * kk)}"/>`); }
}
// eigen onderbord met tekst (wit paneel met zwarte rand), hangt onder een bord; X, Z, onderkant op yb
function tekstBord(s, X, Z, regels, o = {}) {
  const b = o.b || 0.8, h = o.h || 0.32, yb = o.yb || 1.1, kk = k(Z);
  const tl = P(s, X - b / 2, yb + h, Z);
  s.add(`<rect x="${f(tl[0])}" y="${f(tl[1])}" width="${f(b * kk)}" height="${f(h * kk)}" rx="${f(0.03 * kk)}" fill="#fbfbf7" stroke="#111" stroke-width="${f(Math.max(0.8, 0.015 * kk))}"/>`);
  const n = regels.length;
  regels.forEach((t, i) => {
    const fs1 = (h / n) * 0.62 * kk;
    s.add(`<text x="${f(tl[0] + b * kk / 2)}" y="${f(tl[1] + (h / n) * (i + 0.72) * kk)}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="${f(fs1)}" fill="#111">${t}</text>`);
  });
}
// stuk ter hoogte van de buitenspiegel rechts, met inhoud (functie die tekent binnen een clip)
function spiegelRechts(s, inhoud) {
  s.add('<clipPath id="spgR"><rect x="540" y="300" width="220" height="140" rx="32"/></clipPath>');
  s.add('<rect x="530" y="290" width="240" height="160" rx="38" fill="#111418"/>');
  s.add('<g clip-path="url(#spgR)">');
  inhoud();
  s.add('</g>');
  s.add('<rect x="540" y="300" width="220" height="140" rx="32" fill="none" stroke="#2a2f38" stroke-width="4"/>');
}
// gedetailleerde fietser (schuin van achteren) met schaalfactor m (m < 1: kind); voetpunt blijft op (X, Z)
function fietserDetailM(s, X, Z, o = {}) {
  const m = o.m || 1, Z2 = Z / m, a = P(s, X, 0, Z), b = P(s, X, 0, Z2);
  s.add(`<g transform="translate(${f(a[0] - b[0])} ${f(a[1] - b[1])})">`);
  fietserDetail(s, X, Z2, o);
  s.add('</g>');
}
// langgerekt fietssymbool op de grond (zoals een echte markering), van Z1 tot Z2, middellijn X0
function fietsGrondLang(s, X0, Z1, Z2, col = '#f4f4f0') {
  const L = Z2 - Z1, rx = 0.42, rz = L * 0.2, za = Z1 + rz, zb = Z2 - rz, sw = f(0.06 * k((Z1 + Z2) / 2));
  const ring = (zc) => { const pts = []; for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * Math.PI; pts.push(pt(P(s, X0 + Math.cos(a) * rx, 0, zc + Math.sin(a) * rz))); } return pts.join(' '); };
  const q = (dx, dz) => pt(P(s, X0 + dx, 0, Z1 + dz * L));
  s.add(`<g fill="none" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"><polygon points="${ring(za)}"/><polygon points="${ring(zb)}"/>`
    + `<polyline points="${q(0, 0.2)} ${q(0.08, 0.5)} ${q(0, 0.8)}"/><polyline points="${q(0.08, 0.5)} ${q(0.02, 0.32)} ${q(0.02, 0.72)} ${q(0, 0.8)}"/>`
    + `<polyline points="${q(-0.28, 0.74)} ${q(0.28, 0.74)}"/><polyline points="${q(-0.12, 0.3)} ${q(0.12, 0.3)}"/></g>`);
}

// twee rijen blokjes in de lengterichting (fietsoversteek over een zijstraat), X1..X2 = breedte fietspad
function blokjesRij2(s, X1, X2, Z1, Z2) {
  for (let z = Z1 + 0.2; z < Z2 - 0.3; z += 1.0) { grond(s, X1, X1 + 0.3, z, z + 0.5, '#f4f4f0'); grond(s, X2 - 0.3, X2, z, z + 0.5, '#f4f4f0'); }
}

// =====================================================================
// 01. Zebrapad met verkeerslicht: jij hebt groen, een voetganger is nog aan het oversteken
scene('zebrapad-licht', 'Een zebrapad met verkeerslichten',
  'Zicht door de voorruit in een straat in de bebouwde kom. Voor je ligt een zebrapad. Rechts, vlak voor het zebrapad, staat een verkeerslicht dat groen is. Een oudere vrouw met een boodschappentas loopt over het zebrapad en is ongeveer halfweg, op de linkerhelft van de rijbaan. Ze loopt naar rechts.',
  { blok: 'zebrapad-voorrang-bestuurder', bron: ['KWET-001'] }, (s) => {
    cam(s, 1.3);
    stadsstraat(s);
    zebra(s, -3.2, 3.2, 9.5, 3);
    volleLijn(s, 1.6, 8.3, 8.6, { w: 3.2 }); // stopstreep
    vlicht(s, 3.7, 8.8, 'groen');
    vlicht(s, -3.7, 13, 'groen');
    autoVoor(s, -1.6, 70, '#2ea36b');
    persoon(s, -0.7, 11, { l: 1.62, jas: '#8e5bd1', haar: '#d9d9d9', broek: '#4a4f5a' });
    const g = P(s, -0.7, 0, 11), kk = k(11);
    s.add(`<rect x="${f(g[0] + 0.12 * kk)}" y="${f(g[1] - 0.75 * kk)}" width="${f(0.22 * kk)}" height="${f(0.3 * kk)}" rx="${f(0.04 * kk)}" fill="#c0392b"/>`);
    cockpit(s, { snelheid: 0 });
  });

// =====================================================================
// 02. File vlak na het zebrapad
scene('zebrapad-file', 'Stilstaand verkeer na een zebrapad',
  'Zicht door de voorruit in een straat in de bebouwde kom. Vlak voor je ligt een zebrapad. Meteen na het zebrapad staat een rij auto’s stil; de remlichten van de achterste auto branden. Tussen het zebrapad en de laatste auto is bijna geen ruimte. Er is niemand op het zebrapad.',
  { blok: 'zebrapad-voorrang-bestuurder', bron: ['KWET-001'] }, (s) => {
    cam(s, 1.6);
    stadsstraat(s);
    zebra(s, -3.2, 3.2, 9.5, 3);
    bord(s, 'F49', 3.8, 9.2, { b: 0.75, yb: 2.0 });
    for (const [Z, kl, X] of [[33, '#f0b429', 1.9], [26.5, '#9aa3ad', 1.2], [20, '#2f6fd6', 2.0], [13.4, '#d64545', 1.6]]) autoAchter(s, X, Z, kl, { rem: true });
    autoVoor(s, -1.6, 45, '#ececec');
    cockpit(s, { snelheid: 10 });
  });

// =====================================================================
// 03. Wandelaar op de rijbaan buiten de bebouwde kom, bij schemer
scene('wandelaar-buiten', 'Een wandelaar op een landweg bij schemer',
  'Zicht door de voorruit op een smalle weg tussen akkers, bij schemer. Er zijn geen huizen en geen straatverlichting. Aan beide kanten van de weg ligt meteen een sloot met water, er is geen berm of voetpad. Links op de rijbaan loopt een wandelaar met een fluohesje je tegemoet, aan de rand van de weg. Er komt geen ander verkeer.',
  { blok: 'voetgangers-afstand-hindernis', bron: ['KWET-001', 'KWET-002'] }, (s) => {
    cam(s, 1.2);
    lucht(s, 'schemer'); veld(s, '#5f7f4a');
    grond(s, -60, 60, 50, 400, '#7d8a56');
    grond(s, -2.9, 2.9, 1, 400, '#4f545c');
    grond(s, 2.9, 3.9, 1, 400, '#3d5560'); grond(s, -3.9, -2.9, 1, 400, '#3d5560');
    streepLijn(s, 0, 4, 300);
    for (const z of [50, 90, 140]) { boom(s, 9, z, 7); boom(s, -10, z + 20, 7); }
    persoon(s, -2.45, 11.5, { hesje: true, jas: '#3a4a5a', haar: '#6a5a4a' });
    cockpit(s, { snelheid: 60 });
    s.add('<rect x="0" y="0" width="800" height="600" fill="#1b2240" opacity=".18"/>');
  });

// =====================================================================
// 04. Smalle dorpsstraat: voetganger op de rijbaan en een tegenligger
scene('voetganger-smal', 'Een voetganger in een smalle straat',
  'Zicht door de voorruit in een smalle straat in een dorpskern, in de bebouwde kom. De huizen staan vlak aan de rijbaan; er is geen trottoir en geen berm. Rechts voor je loopt een man op de rijbaan, aan de rechterrand, naar je toe. Er komt een auto je tegemoet. De straat is te smal om de tegenligger te kruisen en tegelijk een meter afstand te houden tot de man.',
  { blok: 'voetgangers-afstand-hindernis', bron: ['KWET-001'] }, (s) => {
    cam(s, 0.6);
    lucht(s); veld(s, '#9a968e');
    grond(s, -2.6, 2.6, 1, 300, '#5b6068');
    grond(s, 2.6, 2.9, 1, 300, '#8d8a84'); grond(s, -2.9, -2.6, 1, 300, '#8d8a84');
    huizen(s, 2.9, 3, 140, { start: 2 }); huizen(s, -2.9, 3, 140, { start: 5 });
    autoVoor(s, -1.0, 24, '#d64545', {});
    persoon(s, 2.1, 10.5, { jas: '#5a6f8a', haar: '#3a2a20' });
    cockpit(s, { snelheid: 30 });
  });

// =====================================================================
// 05. Blinde man met witte stok aan de rand van het trottoir, regen
scene('blinde-stok', 'Een man met een witte stok bij regen',
  'Zicht door de voorruit in een straat in de bebouwde kom. Het regent; er zitten druppels op de voorruit. Er is hier geen zebrapad. Rechts staat een man aan de rand van het trottoir, met zijn gezicht naar de rijbaan. Hij houdt een witte stok vast die op de rand van de rijbaan tikt.',
  { blok: 'voetgangers-kinderen-handicap', bron: ['KWET-001'] }, (s) => {
    cam(s, 1.3);
    stadsstraat(s, { lucht: 'regen', wegKleur: '#4f545b' });
    autoVoor(s, -1.6, 75, '#9aa3ad', { licht: true });
    const r = persoon(s, 3.55, 10.5, { jas: '#2a2f3a', broek: '#3a3f4a', haar: '#9a9a9a' });
    const g = P(s, 3.55, 0, 10.5), kk = k(10.5);
    const hx = g[0] - 0.2 * kk, hy = g[1] - 0.85 * kk, ex = P(s, 2.95, 0, 10.2);
    s.add(`<line x1="${f(g[0] - 0.12 * kk)}" y1="${f(g[1] - 1.32 * kk)}" x2="${f(hx)}" y2="${f(hy)}" stroke="#2a2f3a" stroke-width="${f(0.09 * kk)}" stroke-linecap="round"/>`);
    s.add(`<line x1="${f(hx)}" y1="${f(hy)}" x2="${f(ex[0])}" y2="${f(ex[1])}" stroke="#ffffff" stroke-width="${f(0.03 * kk)}" stroke-linecap="round"/>`);
    const mx = hx + (ex[0] - hx) * 0.75, my = hy + (ex[1] - hy) * 0.75, nx = hx + (ex[0] - hx) * 0.85, ny = hy + (ex[1] - hy) * 0.85;
    s.add(`<line x1="${f(mx)}" y1="${f(my)}" x2="${f(nx)}" y2="${f(ny)}" stroke="#d42020" stroke-width="${f(0.034 * kk)}"/>`);
    // donkere bril
    const hd = g[1] - 1.61 * kk;
    s.add(`<rect x="${f(g[0] - 0.07 * kk)}" y="${f(hd - 0.02 * kk)}" width="${f(0.14 * kk)}" height="${f(0.04 * kk)}" rx="${f(0.01 * kk)}" fill="#111"/>`);
    void r;
    regen(s, 220, 11);
    cockpit(s, { snelheid: 30 });
  });

// =====================================================================
// 06. Schoolklas in rijen met begeleiders steekt over, met een opening in het midden
scene('groep-kinderen', 'Een schoolklas steekt de straat over',
  'Zicht door de voorruit in een straat in de bebouwde kom. Een groep kinderen steekt in rijen van twee de rijbaan over, van rechts naar links. Vooraan, al op de linkerhelft, loopt een begeleider in een fluohesje; achteraan, nog op het trottoir rechts, loopt een tweede begeleider in een fluohesje. Midden in de groep is een opening van een paar meter, net voor jou. Er is geen zebrapad.',
  { blok: 'voetgangers-kinderen-handicap', bron: ['KWET-001'] }, (s) => {
    cam(s, 1.3);
    stadsstraat(s);
    autoVoor(s, -1.6, 80, '#2ea36b');
    const kl = ['#e0782a', '#2f6fd6', '#d64545', '#2e9e6a', '#8e5bd1', '#f0b429'];
    // achterste begeleider op het trottoir
    persoon(s, 4.6, 12.6, { hesje: true, jas: '#3a4a6a' });
    // kinderen rechts van de opening (nog op jouw kant)
    let i = 0;
    for (const X of [3.6, 2.9]) for (const Z of [11.8, 13.2]) persoon(s, X, Z, { l: 1.25 + (i % 3) * 0.06, jas: kl[i++ % 6], tas: kl[(i + 2) % 6] });
    // kinderen links van de opening
    for (const X of [-0.4, -1.1, -1.8]) for (const Z of [11.8, 13.2]) persoon(s, X, Z, { l: 1.22 + (i % 3) * 0.07, jas: kl[i++ % 6], tas: kl[(i + 3) % 6], haar: i % 2 ? '#c89b5a' : '#4a3426' });
    persoon(s, -2.6, 12.4, { hesje: true, jas: '#3a4a6a' });
    cockpit(s, { snelheid: 10 });
  });

// =====================================================================
// 07. Groep wandelaars met een leider, links op de rijbaan, buiten de bebouwde kom
scene('wandelgroep', 'Een groep wandelaars op een landweg',
  'Zicht door de voorruit op een weg met twee rijrichtingen buiten de bebouwde kom, tussen weilanden. Er is geen voetpad. Op de linkerkant van de rijbaan komt een groep van zeven wandelaars je achter elkaar tegemoet, aan de rand van de weg. De voorste wandelaar draagt een fluohesje.',
  { blok: 'voetganger-plaats-op-de-weg', bron: ['KWET-001'] }, (s) => {
    cam(s, 1.3);
    lucht(s); veld(s, '#8fb36d');
    grond(s, -3.1, 3.1, 1, 400, '#5b6068');
    streepLijn(s, 0, 4, 300); volleLijn(s, 2.95, 3, 300); volleLijn(s, -2.95, 3, 300);
    for (const z of [8, 26, 44, 62, 80]) { paaltje(s, 3.7, z); }
    for (const z of [60, 100, 150]) { boom(s, 9, z, 7); boom(s, -11, z + 25, 7); }
    const kl = ['#6a4a8a', '#c0392b', '#2e7d5a', '#2f6fd6', '#a86b52', '#4a5a70'];
    for (let i = 5; i >= 0; i--) persoon(s, -2.35, 13.5 + i * 2.1, { jas: kl[i], tas: i % 2 ? '#5a4a3a' : null, haar: i % 3 ? '#4a3426' : '#b9b1a3', l: 1.68 + (i % 2) * 0.1 });
    persoon(s, -2.35, 11.2, { hesje: true, jas: '#3a4a6a' });
    cockpit(s, { snelheid: 60 });
  });

// =====================================================================
// 08. Bus aan de halte aan de overkant, kinderen stappen uit
scene('bus-overkant', 'Een bus aan een halte aan de overkant',
  'Zicht door de voorruit in een straat in de bebouwde kom. Aan de overkant, links, staat een bus stil aan een halte; hij komt uit de andere richting. Bij de bus staan kinderen met boekentassen op het trottoir. Een kind loopt vlak voor de bus de rijbaan op.',
  { blok: 'voetgangers-kinderen-handicap', bron: ['KWET-001'] }, (s) => {
    cam(s, 1.4);
    stadsstraat(s);
    // haltepaal links
    const g = P(s, -3.7, 0, 18), t = P(s, -3.7, 2.8, 18), kk = k(18);
    s.add(`<rect x="${f(g[0] - 0.05 * kk)}" y="${f(t[1])}" width="${f(0.1 * kk)}" height="${f(g[1] - t[1])}" fill="#8d949e"/><rect x="${f(g[0] - 0.3 * kk)}" y="${f(t[1])}" width="${f(0.6 * kk)}" height="${f(0.6 * kk)}" rx="2" fill="#f6d32d" stroke="#333" stroke-width="0.6"/>`);
    persoon(s, -4.1, 14.5, { l: 1.3, jas: '#e0782a', tas: '#2f6fd6' });
    persoon(s, -4.6, 16, { l: 1.38, jas: '#2e9e6a', tas: '#d64545', haar: '#c89b5a' });
    busVoor(s, -3.0, -0.5, 16.5, 12, 3.1, '#f2f2ee', { zij: '#e8e8e2' });
    persoon(s, -1.5, 15.3, { l: 1.28, jas: '#d64545', tas: '#f0b429' });
    cockpit(s, { snelheid: 40 });
  });

// =====================================================================
// 09. Speelstraat: je woont er en rijdt naar huis
scene('speelstraat', 'Een straat met een hek en spelende kinderen',
  'Zicht door de voorruit bij de ingang van een woonstraat. Op de rechterhelft van de rijbaan staat een hek met daarop een rond wit bord met een rode rand en daaronder een wit bord met het woord Speelstraat en de uren 14 - 20 u. De linkerhelft is vrij. Verderop spelen kinderen op de rijbaan met een bal en met stoepkrijt.',
  { blok: 'voetgangerszone-speelstraat-woonerf', bron: ['KWET-001'] }, (s) => {
    cam(s, -0.8);
    stadsstraat(s, { midden: false });
    hek(s, 0.4, 3.0, 6.5, 6.5);
    { const a = P(s, 1.7, 1.1, 6.5), b2 = P(s, 1.7, 1.6, 6.5); s.add(`<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b2[0])}" y2="${f(b2[1])}" stroke="#8d949e" stroke-width="${f(0.06 * k(6.5))}"/>`); }
    bord(s, 'C3', 1.7, 6.5, { b: 0.75, yb: 1.62, paal: false });
    tekstBord(s, 1.7, 6.5, ['SPEELSTRAAT', '14 - 20 u'], { b: 1.25, h: 0.48, yb: 1.12 });
    persoon(s, 1.2, 15, { l: 1.25, jas: '#f0b429', broek: '#2f6fd6' });
    persoon(s, -1.2, 17, { l: 1.35, jas: '#d64545', haar: '#c89b5a' });
    const c = P(s, 0.1, 0.12, 16); s.add(`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(0.12 * k(16))}" fill="#2f6fd6" stroke="#fff" stroke-width="1"/>`);
    // stoepkrijt
    grondPoly(s, [[-2.4, 12.5], [-1.4, 12.5], [-1.4, 13.5], [-2.4, 13.5]], 'none', 'stroke="#f2a6c9" stroke-width="2"');
    grondPoly(s, [[-2.4, 13.5], [-1.4, 13.5], [-1.4, 14.5], [-2.4, 14.5]], 'none', 'stroke="#9fd3f2" stroke-width="2"');
    persoon(s, -2.9, 12.6, { l: 1.1, jas: '#8e5bd1', haar: '#4a3426' });
    cockpit(s, { snelheid: '' });
  });

// =====================================================================
// 10. Schoolstraat met vergunning: kinderen fietsen en wandelen op de rijbaan
scene('schoolstraat-vergunning', 'In een schoolstraat met kinderen op de fiets',
  'Zicht door de voorruit in een straat bij een school. Je bent een open hek voorbijgereden; rechts naast de rijbaan staat het hek opzij met een rond wit bord met een rode rand en daaronder een blauw bord met het woord Schoolstraat. Voor je rijden twee kinderen met de fiets op de rijbaan en lopen kinderen met boekentassen.',
  { blok: 'voetgangerszone-speelstraat-woonerf', bron: ['KWET-001'] }, (s) => {
    cam(s, 0.9);
    stadsstraat(s, { midden: false });
    hek(s, 3.3, 3.5, 6.5, 9.5);
    bord(s, 'C3', 3.4, 8, { b: 0.6, yb: 1.5, paal: false });
    bord(s, 'GIII_Schoolstraat', 3.4, 8, { b: 0.8, h: 0.24, yb: 1.2, paal: false });
    persoon(s, -1.8, 17, { l: 1.3, jas: '#2e9e6a', tas: '#d64545' });
    persoon(s, -1.1, 18.5, { l: 1.4, jas: '#8e5bd1', tas: '#f0b429', haar: '#c89b5a' });
    persoon(s, 2.4, 21, { jas: '#5a4a6a' });
    fietserDetailM(s, 1.5, 14, { m: 0.78, jas: '#d64545', helm: '#f0b429' });
    fietserDetailM(s, 0.2, 10.5, { m: 0.76, jas: '#e0782a', helm: '#2f6fd6' });
    cockpit(s, { snelheid: 5 });
  });

// =====================================================================
// 12. Fietser op een fietsoversteekplaats
scene('fietsoversteek', 'Een fietser op een oversteekplaats',
  'Zicht door de voorruit op een weg met twee rijrichtingen tussen weilanden. Een vrijliggend fietspad kruist hier de weg. Op de weg liggen twee rijen witte blokjes. Rechts bij de oversteekplaats staat een blauw vierkant bord met een witte driehoek en een fietser. Een fietser rijdt op de oversteekplaats van links naar rechts en is al op de linkerhelft van de rijbaan. Er zijn geen verkeerslichten.',
  { blok: 'fietsers-voorrang-fietspad-oversteek', bron: ['KWET-001', 'KWET-004'] }, (s) => {
    cam(s, 1.3);
    lucht(s); veld(s, '#8fb36d');
    grond(s, -3.1, 3.1, 1, 400, '#5b6068');
    // fietspad dwars
    grondPoly(s, [[-40, 11], [-3.1, 11], [-3.1, 13], [-40, 13]], '#b5574b');
    grondPoly(s, [[3.1, 11], [40, 11], [40, 13], [3.1, 13]], '#b5574b');
    streepLijn(s, 0, 4, 10); streepLijn(s, 0, 14.5, 300);
    volleLijn(s, 2.95, 3, 11); volleLijn(s, -2.95, 3, 11); volleLijn(s, 2.95, 13, 300); volleLijn(s, -2.95, 13, 300);
    blokjesRij(s, -3.1, 3.1, 11, 0.4); blokjesRij(s, -3.1, 3.1, 12.6, 0.4);
    bord(s, 'F50', 3.9, 10.6, { b: 0.75, yb: 1.7 });
    for (const z of [40, 80, 120]) { boom(s, 9, z, 7); boom(s, -10, z + 20, 7); }
    fietserZij(s, -1.2, 12, 1, { jas: '#e0782a', helm: '#2f6fd6' });
    cockpit(s, { snelheid: 60 });
  });

// =====================================================================
// 13. Rechts afslaan: voetganger steekt de zijstraat over, geen zebrapad
scene('rechtsaf-voetganger', 'Rechts afslaan in een zijstraat',
  'Zicht door de voorruit in een straat in de bebouwde kom. Iets verder rechts komt een zijstraat uit. Je rechter richtingaanwijzer staat aan: op het dashboard brandt de groene pijl naar rechts. In de zijstraat, vlak na de hoek, steekt een vrouw de rijbaan van de zijstraat over. Er is daar geen zebrapad.',
  { blok: 'afslaan-voorrang-voetgangers', bron: ['KWET-001'] }, (s) => {
    cam(s, 1.6);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.2, 3.2, 1, 300, '#5b6068');
    // zijstraat rechts tussen Z 12 en 19
    grondPoly(s, [[3.2, 12], [60, 12], [60, 19], [3.2, 19]], '#5b6068');
    trottoir(s, 3.2, 5.8, 1, 12); trottoir(s, 3.2, 5.8, 19, 300); trottoir(s, -5.8, -3.2, 1, 300);
    grondPoly(s, [[5.8, 9.6], [60, 9.6], [60, 12], [5.8, 12]], '#c4c1ba');
    grondPoly(s, [[5.8, 19], [60, 19], [60, 21.4], [5.8, 21.4]], '#c4c1ba');
    streepLijn(s, 0, 4, 200);
    huizen(s, 5.8, 1, 9.6, { start: 1 }); huizen(s, 5.8, 21.4, 140, { start: 3 }); huizen(s, -5.8, 6, 140, { start: 4 });
    frontvlak(s, 6.2, 30, 0, 8, 21.6, '#c9b79a', 'stroke="#5a4a40" stroke-width="0.6"');
    for (let x = 7.5; x < 26; x += 3.2) { frontvlak(s, x, x + 1.4, 1.0, 2.4, 21.55, '#33414f'); frontvlak(s, x, x + 1.4, 3.6, 5.0, 21.55, '#33414f'); }
    autoVoor(s, -1.6, 70, '#9aa3ad');
    persoon(s, 6.6, 15.5, { jas: '#c0392b', haar: '#2b2018', tas: null });
    cockpit(s, { snelheid: 15, scherm: '' });
    // groene pijl rechts op het dashboard
    s.add('<g transform="translate(330 532)"><path d="M -14 -6 L 2 -6 L 2 -13 L 16 0 L 2 13 L 2 6 L -14 6 Z" fill="#2fd16a" stroke="#0f1217" stroke-width="1.5"/></g>');
  });

// =====================================================================
// 14. Dode hoek: rechterspiegel leeg, rechts afslaan over een fietspad
scene('dode-hoek', 'Rechts afslaan: zicht in de rechter buitenspiegel',
  'Zicht door de voorruit in een straat met rechts een fietspad tussen de rijbaan en het trottoir. Verderop rechts komt een zijstraat uit. Je rechter richtingaanwijzer staat aan: op het dashboard brandt de groene pijl naar rechts. Rechts onderaan zie je groot je rechter buitenspiegel. Daarin zie je de zijkant van je auto en het fietspad achter je: er is niemand te zien.',
  { blok: 'dode-hoek', bron: ['KWET-007'] }, (s) => {
    cam(s, 1.5);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.2, 3.2, 1, 300, '#5b6068');
    grond(s, 3.2, 4.9, 1, 13, '#b5574b'); grond(s, 3.2, 4.9, 20, 300, '#b5574b');
    grondPoly(s, [[3.2, 13], [60, 13], [60, 20], [3.2, 20]], '#5b6068');
    blokjesRij2(s, 3.3, 4.8, 13, 20);
    trottoir(s, 4.9, 7.3, 1, 11.5); trottoir(s, 4.9, 7.3, 21.5, 300); trottoir(s, -5.8, -3.2, 1, 300);
    streepLijn(s, 0, 4, 200);
    huizen(s, 7.3, 1, 11.5, { start: 2 }); huizen(s, 7.3, 21.5, 140, { start: 0 }); huizen(s, -5.8, 6, 140, { start: 3 });
    frontvlak(s, 7.6, 30, 0, 8, 21.6, '#d8c7a6', 'stroke="#5a4a40" stroke-width="0.6"');
    autoVoor(s, -1.6, 80, '#2ea36b');
    cockpit(s, { snelheid: 15, stijl: 330 });
    s.add('<g transform="translate(330 532)"><path d="M -14 -6 L 2 -6 L 2 -13 L 16 0 L 2 13 L 2 6 L -14 6 Z" fill="#2fd16a" stroke="#0f1217" stroke-width="1.5"/></g>');
    spiegelRechts(s, () => {
      s.add('<rect x="540" y="300" width="220" height="140" fill="#cfe3f3"/><rect x="540" y="355" width="220" height="85" fill="#9a968e"/>');
      s.add('<polygon points="760,440 610,357 585,357 540,440" fill="#5b6068"/>');
      s.add('<polygon points="760,440 640,357 610,357 700,440" fill="#b5574b"/>');
      s.add('<polygon points="760,440 760,330 690,357 640,357" fill="#c4c1ba"/>');
      s.add('<polygon points="760,300 760,350 700,357 690,300" fill="#a86b52" opacity=".85"/>');
      // eigen auto (zijkant) links in de spiegel
      s.add('<polygon points="540,300 540,440 575,440 560,300" fill="#ececec" stroke="#9aa1aa" stroke-width="1"/>');
    });
  });

// =====================================================================
// 16. Twee fietsers naast elkaar buiten de bebouwde kom, je nadert van achteren
scene('fietsers-naast-buiten', 'Twee fietsers naast elkaar op een landweg',
  'Zicht door de voorruit op een weg met twee rijrichtingen buiten de bebouwde kom, tussen akkers. Langs de weg staan witte paaltjes; er is geen fietspad. Voor je rijden twee fietsers met helm naast elkaar op de rechterhelft van de rijbaan. Er komt geen tegenligger.',
  { blok: 'fietsers-zonder-fietspad', bron: ['KWET-001'] }, (s) => {
    cam(s, 1.0);
    lucht(s); veld(s, '#8fb36d');
    grond(s, -60, 60, 60, 400, '#b9c27a');
    grond(s, -3.1, 3.1, 1, 400, '#5b6068');
    streepLijn(s, 0, 4, 300); volleLijn(s, 2.95, 3, 300); volleLijn(s, -2.95, 3, 300);
    for (const z of [8, 25, 42, 59, 76, 93]) { paaltje(s, 3.8, z); paaltje(s, -3.8, z + 8); }
    for (const z of [70, 110, 150]) { boom(s, 9, z, 7); boom(s, -10, z + 20, 7); }
    fietserDetailM(s, 2.45, 11.3, { jas: '#d64545', helm: '#1b1d22' });
    fietserDetailM(s, 1.3, 11, { jas: '#2f6fd6', helm: '#f4f4f0' });
    cockpit(s, { snelheid: 50 });
  });

// =====================================================================
// 17. Kind van 8 jaar fietst op het trottoir in de bebouwde kom
scene('kind-trottoir', 'Een kind fietst op het trottoir',
  'Zicht door de voorruit in een woonstraat in de bebouwde kom. Er is geen fietspad. Op het trottoir rechts fietst een jong kind met een helm, weg van jou. Een volwassene wandelt een eind voor het kind op hetzelfde trottoir.',
  { blok: 'fietsers-zonder-fietspad', bron: ['KWET-001', 'KWET-002'] }, (s) => {
    cam(s, 1.3);
    stadsstraat(s);
    persoon(s, 4.9, 24, { jas: '#5a6f8a' });
    fietserDetailM(s, 4.3, 9.5, { m: 0.66, jas: '#f0b429', helm: '#d64545', broek: '#2f6fd6' });
    autoVoor(s, -1.6, 75, '#ececec');
    cockpit(s, { snelheid: 30 });
  });

// =====================================================================
// 18. Het fietspad houdt op: de fietser rijdt rechtdoor verder op de rijbaan
scene('einde-fietspad', 'Een fietspad dat ophoudt',
  'Zicht door de voorruit op een weg in de bebouwde kom. Rechts op de rijbaan ligt een rood fietspad, afgebakend met twee onderbroken witte lijnen. Een eindje voor je houdt het fietspad op; daarna is er alleen nog rijbaan. Een fietser rijdt op het einde van het fietspad en rijdt rechtdoor verder op de rijbaan.',
  { blok: 'fietsers-voorrang-fietspad-oversteek', bron: ['KWET-001'] }, (s) => {
    cam(s, 0.9);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.2, 3.4, 1, 300, '#5b6068');
    trottoir(s, 3.4, 5.8, 1, 300); trottoir(s, -5.8, -3.2, 1, 300);
    grond(s, 2.0, 3.4, 1, 11.5, '#b5574b');
    grondPoly(s, [[2.0, 11.5], [3.4, 11.5], [3.4, 13]], '#b5574b');
    streepLijn(s, 2.0, 2, 11.5, { l: 1, g: 1 });
    streepLijn(s, 3.3, 2, 11.5, { l: 1, g: 1 });
    streepLijn(s, -0.2, 4, 200);
    huizen(s, 5.8, 6, 140, { start: 2 }); huizen(s, -5.8, 6, 140, { start: 5 });
    fietserDetailM(s, 2.75, 10.4, { jas: '#8e5bd1', helm: '#f4f4f0' });
    autoVoor(s, -1.6, 80, '#f0b429');
    cockpit(s, { snelheid: 30 });
  });

// =====================================================================
// 19. Bromfiets klasse A op de rijbaan naast een gemarkeerd fietspad
scene('bromfiets-a', 'Een bromfiets naast een fietspad',
  'Zicht door de voorruit op een weg in de bebouwde kom. Rechts op de rijbaan ligt een rood fietspad, afgebakend met twee onderbroken witte lijnen; het is vrij. Voor je rijdt een bromfietser met helm op de rijbaan, links van het fietspad.',
  { blok: 'bromfiets-fietspad-gebruik', bron: ['KWET-001'] }, (s) => {
    cam(s, 0.9);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.2, 3.4, 1, 300, '#5b6068');
    trottoir(s, 3.4, 5.8, 1, 300); trottoir(s, -5.8, -3.2, 1, 300);
    grond(s, 2.0, 3.4, 1, 300, '#b5574b');
    streepLijn(s, 2.0, 2, 300, { l: 1, g: 1 });
    streepLijn(s, 3.3, 2, 300, { l: 1, g: 1 });
    streepLijn(s, -0.2, 4, 200);
    huizen(s, 5.8, 6, 140, { start: 4 }); huizen(s, -5.8, 6, 140, { start: 1 });
    fietsGrond(s, 2.7, 16);
    scooterAchter(s, 1.2, 11.5, { kleur: '#d64545', jas: '#4a5a70' });
    autoVoor(s, -1.6, 70, '#2f6fd6');
    cockpit(s, { snelheid: 25 });
  });

// =====================================================================
// 20. Bromfiets klasse B: verplicht fietspad met onderbord dat klasse B verbiedt
scene('bromfiets-b', 'Een bromfiets op de rijbaan naast een fietspad met borden',
  'Zicht door de voorruit op een weg in de bebouwde kom met huizen. Rechts van de rijbaan ligt, gescheiden door een boordsteen, een rood fietspad. Bij het fietspad staat een rond blauw bord met een witte fiets. Daaronder hangt een wit onderbord met een bromfiets, de letter B en het woord VERBODEN. Voor je rijdt een bromfietser met helm op de rijbaan.',
  { blok: 'bromfiets-fietspad-gebruik', bron: ['KWET-001'] }, (s) => {
    cam(s, 1.3);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.2, 3.2, 1, 300, '#5b6068');
    trottoir(s, 3.2, 3.5, 1, 300);
    grond(s, 3.5, 5.2, 1, 300, '#b5574b');
    trottoir(s, 5.2, 7.4, 1, 300, '#c4c1ba');
    trottoir(s, -5.8, -3.2, 1, 300);
    streepLijn(s, 0, 4, 200);
    huizen(s, 7.4, 6, 140, { start: 0 }); huizen(s, -5.8, 6, 140, { start: 3 });
    bord(s, 'D7', 5.4, 9, { b: 1.12, yb: 2.05 });
    bord(s, 'M7', 5.4, 9, { b: 1.05, h: 0.8, yb: 1.2, paal: false });
    scooterAchter(s, 2.0, 13, { kleur: '#2f6fd6', jas: '#3a3f4a' });
    autoVoor(s, -1.6, 75, '#ececec');
    cockpit(s, { snelheid: 35 });
  });

// =====================================================================
// 21. Twee speed pedelecs naast elkaar in de bebouwde kom
scene('speed-pedelecs', 'Twee snelle elektrische fietsen naast elkaar',
  'Zicht door de voorruit in een straat in de bebouwde kom zonder fietspad. Voor je rijden twee fietsers naast elkaar op de rechterhelft van de rijbaan. Beiden dragen een helm en hebben achteraan een kleine gele nummerplaat. Verderop komt een auto je tegemoet; er is genoeg plaats om te kruisen.',
  { blok: 'bromfiets-klassen-speed-pedelec', bron: ['KWET-001', 'KWET-002', 'KWET-003'] }, (s) => {
    cam(s, 0.9);
    stadsstraat(s, { L: -3.6, R: 3.6 });
    fietserDetailM(s, 2.6, 11.2, { jas: '#7a3a3a', helm: '#1b1d22', plaat: true });
    fietserDetailM(s, 1.4, 10.8, { jas: '#3d4a5c', helm: '#f4f4f0', plaat: true });
    autoVoor(s, -1.8, 55, '#2ea36b');
    cockpit(s, { snelheid: 30 });
  });

// =====================================================================
// 22. Elektrische step op het trottoir naast een fietspad
scene('step-trottoir', 'Een elektrische step op het trottoir',
  'Zicht door de voorruit in een straat in de bebouwde kom. Rechts van de rijbaan ligt een rood fietspad met aan beide kanten een onderbroken witte lijn; daarnaast ligt het trottoir. Op het trottoir rechts rijdt een volwassene met een elektrische step voor je uit, in jouw richting. Verderop wandelt een voetganger op het trottoir.',
  { blok: 'kwetsbaar-algemeen', bron: ['KWET-001', 'KWET-006'] }, (s) => {
    cam(s, 1.3);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.2, 3.2, 1, 300, '#5b6068');
    trottoir(s, 3.2, 3.5, 1, 300);
    grond(s, 3.5, 5.1, 1, 300, '#b5574b');
    trottoir(s, 5.1, 7.6, 1, 300, '#c4c1ba');
    zijvlak(s, 5.1, 1, 300, 0, 0.08, '#9c9890');
    trottoir(s, -5.8, -3.2, 1, 300);
    streepLijn(s, 0, 4, 200);
    huizen(s, 7.6, 6, 140, { start: 5 }); huizen(s, -5.8, 6, 140, { start: 2 });
    streepLijn(s, 3.62, 2, 200, { w: 0.1, l: 1, g: 1 }); streepLijn(s, 4.98, 2, 200, { w: 0.1, l: 1, g: 1 });
    persoon(s, 6.6, 24, { jas: '#a86b52' });
    stepAchter(s, 6.1, 9.5, { jas: '#2e7d5a' });
    autoVoor(s, -1.6, 80, '#9aa3ad');
    cockpit(s, { snelheid: 30 });
  });

// =====================================================================
// 23. Twee ruiters naast elkaar op de rijbaan
scene('ruiters', 'Twee ruiters op een landweg',
  'Zicht door de voorruit op een smalle weg tussen weilanden, buiten de bebouwde kom. Voor je rijden twee ruiters te paard naast elkaar op de rechterhelft van de rijbaan, in dezelfde richting als jij. Eén ruiter draagt een fluohesje. Er komt geen tegenligger.',
  { blok: 'ruiters-en-dieren', bron: ['KWET-001'] }, (s) => {
    cam(s, 0.8);
    lucht(s); veld(s, '#8fb36d');
    grond(s, -60, 60, 70, 400, '#a9c27a');
    grond(s, -2.8, 2.8, 1, 400, '#5b6068');
    streepLijn(s, 0, 4, 300);
    for (const z of [10, 22, 34, 46, 58]) { paaltje(s, 3.4, z); }
    for (const z of [50, 90, 140]) { boom(s, 8, z, 7); boom(s, -9, z + 20, 7); }
    ruiterAchter(s, 2.0, 12.4, { vacht: '#5a3a22', jas: '#2d4a8a' });
    ruiterAchter(s, 0.9, 12, { vacht: '#a0703c', hesje: true, jas: '#3a4a6a' });
    cockpit(s, { snelheid: 40 });
  });

// =====================================================================
// 24. Kudde schapen steekt de weg over
scene('schapen', 'Een kudde schapen op de weg',
  'Zicht door de voorruit op een weg met twee rijrichtingen tussen weilanden, buiten de bebouwde kom. Een eindje voor je steekt een kudde schapen de weg over, van links naar rechts. Links aan de rand van de weg staat een herder met een stok en een zwarte hond. Er zijn ook nog schapen op de rechterhelft van de weg.',
  { blok: 'ruiters-en-dieren', bron: ['KWET-001'] }, (s) => {
    cam(s, 1.3);
    lucht(s, 'regen'); veld(s, '#86a865');
    grond(s, -3.1, 3.1, 1, 400, '#5b6068');
    streepLijn(s, 0, 4, 300);
    for (const z of [60, 100, 150]) { boom(s, 9, z, 7); boom(s, -11, z + 25, 7); }
    const sh = [[-2.2, 15], [-1.2, 14.2], [-0.1, 15.4], [1.0, 14.4], [2.2, 15.6], [-2.6, 17.2], [-1.4, 16.6], [0.4, 17.4], [1.6, 16.8], [-3.6, 15.8], [3.4, 14.8]];
    sh.sort((a, b) => b[1] - a[1]).forEach(([X, Z], i) => schaap(s, X, Z, 1, { wol: i % 3 ? '#eeeae0' : '#e2dccd' }));
    const r = persoon(s, -4.0, 13.5, { jas: '#5a4a2a', haar: '#8a8a8a' });
    const g = P(s, -4.0, 0, 13.5), kk = k(13.5);
    s.add(`<line x1="${f(g[0] + 0.25 * kk)}" y1="${f(g[1] - 1.9 * kk)}" x2="${f(g[0] + 0.3 * kk)}" y2="${f(g[1])}" stroke="#6b5240" stroke-width="${f(0.04 * kk)}"/>`);
    void r;
    hond(s, -3.1, 13, 1);
    cockpit(s, { snelheid: 50 });
  });

// =====================================================================
// 26. Een bromfiets inhalen in de bebouwde kom
scene('bromfiets-inhalen', 'Een bromfiets voor je in de stad',
  'Zicht door de voorruit in een straat in de bebouwde kom, met huizen en trottoirs aan beide kanten. Er is geen fietspad. Voor je rijdt rechts op de rijbaan een bromfietser met helm. De andere rijstrook is vrij.',
  { blok: 'inhalen-fietser-afstand', bron: ['KWET-001'] }, (s) => {
    cam(s, 0.6);
    stadsstraat(s);
    scooterAchter(s, 1.9, 10.5, { kleur: '#2f6fd6', jas: '#5a4a6a' });
    cockpit(s, { snelheid: 40 });
  });

// =====================================================================
// 15. Uit je garage rijden over trottoir en fietspad (bovenaanzicht)
(function () {
  const s = new Svg('schema-ex-kwetsbaar-uitrit', 'Uit een garage rijden',
    'Bovenaanzicht. Onderaan staat een huis met een open garage. Daarvoor ligt een oprit waarop een blauwe auto staat, met de neus naar boven, vlak voor het trottoir. Boven de oprit ligt eerst een grijs trottoir, dan een rood fietspad en dan de rijbaan met twee rijrichtingen. Op het trottoir, vlak rechts naast de oprit, loopt een voetganger. Op het fietspad rijdt een fietser van links naar rechts, ook vlak bij de oprit. Op de rijbaan rijdt verderop een rode auto.', { w: W, h: H, bg: '#86b96b' });
  s.rect(0, 0, W, 170, '#4a4f57');
  s.line(0, 85, W, 85, '#fff', 3, 'stroke-dasharray="16 14"');
  s.rect(0, 170, W, 6, '#9c9890');
  s.rect(0, 176, W, 54, '#b8574b');
  s.rect(0, 230, W, 60, '#c9c9c4');
  s.rect(360, 290, 120, 230, '#a9a49a');
  for (let y = 300; y < 520; y += 18) s.rect(360, y, 120, 1.5, '#8f8a80');
  s.rect(300, 520, 240, 80, '#b8664a', 'stroke="#5a4a40" stroke-width="2"');
  s.rect(368, 520, 104, 80, '#3a3f47');
  s.rect(0, 290, 360, 20, '#6f9a58'); s.rect(480, 290, 320, 20, '#6f9a58');
  for (const x of [80, 160, 600, 700]) s.circle(x, 420, 34, '#3f7f45');
  s.car(420, 360, 0, 'blauw');
  s.car(150, 42, -90, 'rood');
  s.add('<g transform="translate(285 203) scale(1.7) translate(-285 -203)">'); s.bike(285, 203, 90, null, { color: '#e0782a' }); s.add('</g>');
  s.add('<g transform="translate(540 260) scale(1.7) translate(-540 -260)">'); s.ped(540, 260, null, { rot: -90, color: '#2d4a8a' }); s.add('</g>');
  done(s, { blok: 'fietsers-voorrang-fietspad-oversteek', bron: ['KWET-001'] });
})();

// ---------- registratie ----------
const idx = REG.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-examen-kwetsbaar.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + " examenschema's (kwetsbaar) geschreven");
