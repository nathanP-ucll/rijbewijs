'use strict';
// Beelden voor de examenmodus, thema 'situaties' (gedrag in bijzondere situaties en veiligheid: prioritaire
// voertuigen, ongeval, overweg, inhalen, keren, gordel en kinderen, gsm, lading, aanhangwagen, slepen, weer, werken).
// Realistische scènes vanuit de bestuurdersplaats (zicht door de voorruit, met dashboard) of van bovenaf/opzij.
// Genereert site/img/schemas/schema-ex-situaties-*.svg en data/schemas-extra-examen-situaties.json (type 'oefening').
// Gebruik: node scripts/schemas/examen-situaties.js
// Regels: rechts rijdend verkeer (België), geen tekst of tekens die het antwoord verraden, geen bordcodes of
// artikelnummers in zichtbare tekst, elke SVG heeft <title> + <desc> die het antwoord niet geven.
// Helpers overgenomen uit examen-gedrag.js.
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
  const s = new Svg('schema-ex-situaties-' + naam, titel, desc, { w: W, h: H, bg: 'none' });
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
// extra helpers voor dit thema
// blauw zwaailicht (gloed + kern) op schermpositie
function blauw(s, x, y, r, sterk = true) {
  s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 3.2)}" fill="#2f7bff" opacity="${sterk ? 0.28 : 0.12}"/>`);
  s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="#3d86ff" stroke="#cfe0ff" stroke-width="${f(Math.max(0.5, r * 0.25))}"/>`);
}
// grote binnenspiegel met een klein beeld van wat achter je rijdt; inhoud(g) tekent in lokale coördinaten (0..w, 0..h)
function spiegelGroot(s, inhoud, o = {}) {
  const x = o.x || 235, y = o.y || 24, w = o.w || 330, h = o.h || 112;
  const id = s.uid('spg');
  s.defs.push(`<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/></clipPath>`);
  s.add(`<rect x="396" y="10" width="8" height="${y - 6}" fill="#1c2028"/>`);
  s.add(`<rect x="${x - 7}" y="${y - 6}" width="${w + 14}" height="${h + 12}" rx="16" fill="#1c2028"/>`);
  s.add(`<g clip-path="url(#${id})"><g transform="translate(${x} ${y})">${inhoud(w, h)}</g></g>`);
  s.add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="none" stroke="#3a404b" stroke-width="2"/>`);
}
// spiegelbeeld: weg achter je met een ziekenwagen die nadert (voorkant), blauwe lichten aan
function spiegelZiekenwagen(nacht) {
  return (w, h) => {
    const sky = nacht ? '#0c1322' : '#9cc7ea', grond = nacht ? '#141a14' : '#7fae62', weg = nacht ? '#262a31' : '#5b6068';
    let g = `<rect width="${w}" height="${h}" fill="${sky}"/><rect y="${h * 0.42}" width="${w}" height="${h}" fill="${grond}"/>`;
    g += `<polygon points="${w * 0.47},${h * 0.42} ${w * 0.53},${h * 0.42} ${w * 0.95},${h} ${w * 0.05},${h}" fill="${weg}"/>`;
    g += `<line x1="${w * 0.5}" y1="${h * 0.42}" x2="${w * 0.5}" y2="${h}" stroke="#eee" stroke-width="1.2" stroke-dasharray="4 4"/>`;
    // ziekenwagen (voorkant), iets links in beeld = achter jou op jouw rijstrook (spiegelbeeld)
    const cx = w * 0.42, bw = w * 0.26, top = h * 0.14, bot = h * 0.9;
    g += `<rect x="${cx - bw / 2}" y="${top}" width="${bw}" height="${bot - top}" rx="3" fill="#f2f2ee" stroke="#222" stroke-width="0.8"/>`;
    g += `<rect x="${cx - bw / 2 + 3}" y="${top + 9}" width="${bw - 6}" height="${(bot - top) * 0.3}" fill="#30404f"/>`;
    for (let i = 0; i < 8; i++) g += `<rect x="${cx - bw / 2 + i * bw / 8}" y="${bot - 22}" width="${bw / 8}" height="9" fill="${i % 2 ? '#2f6fd6' : '#f6d32d'}"/>`;
    for (const dx of [-0.36, 0.36]) {
      g += `<circle cx="${cx + dx * bw}" cy="${bot - 32}" r="5" fill="#fffbe0"/><circle cx="${cx + dx * bw}" cy="${bot - 32}" r="13" fill="#fff7c8" opacity=".35"/>`;
      g += `<circle cx="${cx + dx * bw}" cy="${top + 2}" r="20" fill="#2f7bff" opacity=".4"/><circle cx="${cx + dx * bw}" cy="${top + 2}" r="7" fill="#4d90ff" stroke="#d6e6ff" stroke-width="1.5"/>`;
    }
    return g;
  };
}
// verkeerslicht op een paal (rechts van de weg); kleur 'rood' | 'groen' | 'oranje'
function licht(s, X, Z, kleur, o = {}) {
  const kk = k(Z), g = P(s, X, 0, Z), t = P(s, X, o.h || 3.2, Z);
  s.add(`<rect x="${f(g[0] - 0.05 * kk)}" y="${f(t[1])}" width="${f(0.1 * kk)}" height="${f(g[1] - t[1])}" fill="${o.paal || '#5a6068'}"/>`);
  const bx = t[0] - 0.2 * kk, by = t[1] - 0.15 * kk, bw = 0.4 * kk, bh = 1.05 * kk;
  s.add(`<rect x="${f(bx)}" y="${f(by)}" width="${f(bw)}" height="${f(bh)}" rx="${f(0.06 * kk)}" fill="#1b1e24" stroke="${o.rand || '#1b1e24'}" stroke-width="${f(0.04 * kk)}"/>`);
  const kl = { rood: ['#ff2a2a', '#3a2a2a', '#2a3a2a'], oranje: ['#3a2a2a', '#ffb020', '#2a3a2a'], groen: ['#3a2a2a', '#3a352a', '#2fe070'] }[kleur];
  const cols = kleur === 'oranje' ? ['#3a2a2a', '#ffb020', '#2a3a2a'] : kl;
  cols.forEach((c, i) => {
    const cy = by + (0.18 + i * 0.33) * kk;
    s.add(`<circle cx="${f(t[0])}" cy="${f(cy)}" r="${f(0.12 * kk)}" fill="${c}"/>`);
    if (c !== '#3a2a2a' && c !== '#2a3a2a' && c !== '#3a352a') s.add(`<circle cx="${f(t[0])}" cy="${f(cy)}" r="${f(0.35 * kk)}" fill="${c}" opacity=".25"/>`);
  });
}
// sporen dwars over de weg (overweg) tussen Z1 en Z2
function sporen(s, Z1, Z2, o = {}) {
  grond(s, -7, 7, Z1, Z2, o.plaat || '#7a7f87');
  grond(s, -60, -7, Z1, Z2, '#8a7a66'); grond(s, 7, 60, Z1, Z2, '#8a7a66');
  const mid = (Z1 + Z2) / 2, sp = [[mid - 0.72], [mid + 0.72]];
  for (const [z] of sp) { grond(s, -60, 60, z - 0.05, z + 0.05, '#4a4f57'); grond(s, -60, 60, z + 0.05, z + 0.08, '#c9ced4'); }
}
// kruis van de overweg met lichten eronder (vooraanzicht). aan: 'L'|'R'|null (welk rood licht nu brandt), wit: true = maanwit licht brandt
function overwegPaal(s, X, Z, o = {}) {
  const kk = k(Z), g = P(s, X, 0, Z), t = P(s, X, 3.4, Z);
  s.add(`<rect x="${f(g[0] - 0.06 * kk)}" y="${f(t[1])}" width="${f(0.12 * kk)}" height="${f(g[1] - t[1])}" fill="#e8e8e8" stroke="#555" stroke-width="0.6"/>`);
  // kruis (bord)
  const code = o.bord || 'A47';
  s.borden.add(code);
  const b = 1.25;
  s.add(`<image href="${bordData(code)}" x="${f(t[0] - b / 2 * kk)}" y="${f(t[1] - 0.2 * kk)}" width="${f(b * kk)}" height="${f(b * 0.75 * kk)}" preserveAspectRatio="xMidYMid meet"/>`);
  if (o.lichten === false) return;
  // lichtbak: twee rode lichten naast elkaar, wit licht eronder in het midden
  const ly = t[1] + 1.15 * kk;
  s.add(`<rect x="${f(t[0] - 0.62 * kk)}" y="${f(ly - 0.24 * kk)}" width="${f(1.24 * kk)}" height="${f(0.48 * kk)}" rx="${f(0.22 * kk)}" fill="#14171c"/>`);
  for (const [dx, side] of [[-0.36, 'L'], [0.36, 'R']]) {
    const aan = o.aan === side;
    s.add(`<circle cx="${f(t[0] + dx * kk)}" cy="${f(ly)}" r="${f(0.15 * kk)}" fill="${aan ? '#ff2020' : '#4a2222'}"/>`);
    if (aan) s.add(`<circle cx="${f(t[0] + dx * kk)}" cy="${f(ly)}" r="${f(0.5 * kk)}" fill="#ff3030" opacity=".3"/>`);
  }
  const wy = ly + 0.45 * kk;
  s.add(`<circle cx="${f(t[0])}" cy="${f(wy)}" r="${f(0.26 * kk)}" fill="#14171c"/><circle cx="${f(t[0])}" cy="${f(wy)}" r="${f(0.17 * kk)}" fill="${o.wit ? '#f4f7ff' : '#3a3d44'}"/>`);
  if (o.wit) s.add(`<circle cx="${f(t[0])}" cy="${f(wy)}" r="${f(0.6 * kk)}" fill="#ffffff" opacity=".5"/>`);
}
// slagboom: staat open (rechtop) of dicht; voet op (X, Z), arm wijst naar armX
function slagboom(s, X, Z, armX, open) {
  const kk = k(Z), g = P(s, X, 0, Z), t = P(s, X, 1.1, Z);
  s.add(`<rect x="${f(g[0] - 0.15 * kk)}" y="${f(t[1])}" width="${f(0.3 * kk)}" height="${f(g[1] - t[1])}" fill="#d9dde2" stroke="#555" stroke-width="0.6"/>`);
  const a = P(s, X, 1.0, Z), e = open ? P(s, X + (armX - X) * 0.08, 5.0, Z) : P(s, armX, 1.0, Z);
  const n = 6;
  for (let i = 0; i < n; i++) {
    const p1 = i / n, p2 = (i + 1) / n;
    s.add(`<line x1="${f(a[0] + (e[0] - a[0]) * p1)}" y1="${f(a[1] + (e[1] - a[1]) * p1)}" x2="${f(a[0] + (e[0] - a[0]) * p2)}" y2="${f(a[1] + (e[1] - a[1]) * p2)}" stroke="${i % 2 ? '#ffffff' : '#d42020'}" stroke-width="${f(0.11 * kk)}"/>`);
  }
}
// tractor van achteren
function tractorAchter(s, X, Z, o = {}) {
  const kk = k(Z), y0 = o.y0 || 0;
  const wiel = (dx) => { const c = P(s, X + dx, y0 + 0.75, Z); s.add(`<rect x="${f(c[0] - 0.28 * kk)}" y="${f(c[1] - 0.75 * kk)}" width="${f(0.56 * kk)}" height="${f(1.5 * kk)}" rx="${f(0.12 * kk)}" fill="#16181c"/>`); };
  wiel(-0.95); wiel(0.95);
  frontvlak(s, X - 0.6, X + 0.6, y0 + 0.6, y0 + 1.5, Z, '#2e8b3e', 'stroke="#14361b" stroke-width="1"');
  frontvlak(s, X - 0.65, X + 0.65, y0 + 1.5, y0 + 2.8, Z, '#3a4a40', 'stroke="#14361b" stroke-width="1"');
  frontvlak(s, X - 0.55, X + 0.55, y0 + 1.6, y0 + 2.65, Z, '#7f97a8');
  frontvlak(s, X - 0.7, X + 0.7, y0 + 2.8, y0 + 2.9, Z, '#2e8b3e');
  const zw = P(s, X, y0 + 2.95, Z); knipper(s, zw[0], zw[1], Math.max(1.4, 0.08 * kk));
  for (const dx of [-0.5, 0.5]) { const c = P(s, X + dx, y0 + 0.9, Z); s.add(`<rect x="${f(c[0] - 0.08 * kk)}" y="${f(c[1] - 0.06 * kk)}" width="${f(0.16 * kk)}" height="${f(0.12 * kk)}" fill="#b3161a"/>`); }
}
// vrachtwagen van achteren op hoogte y0
function vrachtAchter(s, X1, X2, Z, y0 = 0, kleur = '#e9e9e4') {
  const kk = k(Z);
  frontvlak(s, X1, X2, y0 + 0.9, y0 + 3.8, Z, kleur, 'stroke="#20242b" stroke-width="1"');
  for (const xa of [X1 + 0.3, X2 - 0.3]) { const c = P(s, xa, y0 + 0.5, Z); s.add(`<rect x="${f(c[0] - 0.25 * kk)}" y="${f(c[1] - 0.45 * kk)}" width="${f(0.5 * kk)}" height="${f(0.9 * kk)}" fill="#16181c"/>`); }
  frontvlak(s, X1 + 0.1, X2 - 0.1, y0 + 0.75, y0 + 0.95, Z, '#8a1010');
  frontvlak(s, X1 + 0.5, X1 + 0.8, y0 + 0.75, y0 + 0.95, Z, '#ff3030');
  frontvlak(s, X2 - 0.8, X2 - 0.5, y0 + 0.75, y0 + 0.95, Z, '#ff3030');
}
// haaientanden op de grond langs X, punten wijzen naar +X (naar wie uit de zijweg komt)
function haaiX(s, X, Z1, Z2) {
  for (let z = Z1; z < Z2 - 0.4; z += 0.9) {
    const a = P(s, X, 0, z), b = P(s, X, 0, z + 0.6), c = P(s, X + 0.55, 0, z + 0.3);
    s.add(`<polygon points="${pt(a)} ${pt(b)} ${pt(c)}" fill="#f4f4f0"/>`);
  }
}
// rook
function rook(s, x, y, sc, n = 6) {
  for (let i = 0; i < n; i++) s.circle(x + i * 5 * sc + (i % 2) * 6 * sc, y - i * 14 * sc, (10 + i * 5) * sc, i < 2 ? '#7a7a7a' : '#bdbdbd', 'opacity=".55"');
}
// vlammen
function vlammen(s, x, y, sc) {
  s.add(`<path d="M ${f(x - 22 * sc)} ${f(y)} Q ${f(x - 26 * sc)} ${f(y - 30 * sc)} ${f(x - 10 * sc)} ${f(y - 46 * sc)} Q ${f(x - 8 * sc)} ${f(y - 24 * sc)} ${f(x)} ${f(y - 30 * sc)} Q ${f(x + 4 * sc)} ${f(y - 56 * sc)} ${f(x + 16 * sc)} ${f(y - 40 * sc)} Q ${f(x + 26 * sc)} ${f(y - 22 * sc)} ${f(x + 22 * sc)} ${f(y)} Z" fill="#ff7a1a"/>`);
  s.add(`<path d="M ${f(x - 12 * sc)} ${f(y)} Q ${f(x - 12 * sc)} ${f(y - 18 * sc)} ${f(x - 2 * sc)} ${f(y - 26 * sc)} Q ${f(x + 2 * sc)} ${f(y - 14 * sc)} ${f(x + 8 * sc)} ${f(y - 20 * sc)} Q ${f(x + 14 * sc)} ${f(y - 10 * sc)} ${f(x + 12 * sc)} ${f(y)} Z" fill="#ffd23a"/>`);
}
// landelijke weg met twee rijrichtingen
function landweg(s, o = {}) {
  lucht(s, o.lucht || 'dag'); veld(s, o.veld || '#8fb36d');
  grond(s, -3.2, 3.2, 1, 400, o.weg || '#5b6068');
  if (o.midden === 'vol') volleLijn(s, 0, 3, 300); else if (o.midden !== false) streepLijn(s, 0, 4, 300);
  volleLijn(s, 3.05, 3, 300); volleLijn(s, -3.05, 3, 300);
}

// =====================================================================
// 01. Ziekenwagen met sirene in de binnenspiegel, bij nacht
scene('ziekenwagen-spiegel', 'Een ziekenwagen in je binnenspiegel',
  'Zicht door de voorruit op een weg met twee rijrichtingen buiten de bebouwde kom, bij nacht. Rechts van de rijbaan ligt een vlakke grasberm met witte paaltjes. In de grote binnenspiegel zie je dat een ziekenwagen met blauwe lichten vlak achter je rijdt. Voor je is de weg vrij.',
  { blok: 'voorrang-reageren-op-hulpdiensten', bron: ['VOOR-001', 'VOOR-007'] }, (s) => {
    cam(s, 1.5);
    landweg(s, { lucht: 'nacht', veld: '#152015', weg: '#262a31' });
    grond(s, 3.2, 5.5, 1, 300, '#1f3320');
    s.add(`<polygon points="${pt(P(s, -1, 0, 3))} ${pt(P(s, 3.6, 0, 3))} ${pt(P(s, 3.2, 0, 50))} ${pt(P(s, 0.2, 0, 50))}" fill="#fff6c8" opacity=".14"/>`);
    for (const z of [9, 27, 45, 63]) paaltje(s, 3.9, z);
    for (let i = 0; i < 30; i++) s.circle((i * 113) % 800, 20 + (i * 47) % 190, 1.1, '#e8ecf5', 'opacity=".6"');
    // blauwe weerschijn op de weg en in de cabine
    s.rect(0, 0, W, H, '#2f6fff', 'opacity=".07"');
    cockpit(s, { donker: true, snelheid: 70, spiegel: false });
    spiegelGroot(s, spiegelZiekenwagen(true));
  });

// =====================================================================
// 02. Rood licht, ziekenwagen met sirene achter je
scene('sirene-rood', 'Een ziekenwagen achter je aan een rood licht',
  'Zicht door de voorruit in een stadsstraat. Je staat als eerste stil voor de stopstreep van een kruispunt; het verkeerslicht rechts is rood. Over het kruispunt rijden auto’s van links naar rechts. Links naast je ligt een doorlopende streep met daarachter de rijstrook voor tegenliggers. In de grote binnenspiegel zie je vlak achter je een ziekenwagen met blauwe lichten.',
  { blok: 'voorrang-reageren-op-hulpdiensten', bron: ['VOOR-001', 'VOOR-007'] }, (s) => {
    cam(s, 1.6);
    lucht(s); veld(s, '#9a968e');
    grond(s, -3.2, 3.2, 1, 300, '#5b6068');
    grond(s, -40, 40, 9, 19, '#5b6068');
    trottoir(s, 3.2, 6, 1, 8.6); trottoir(s, 3.2, 6, 19.4, 300); trottoir(s, -6, -3.2, 1, 8.6); trottoir(s, -6, -3.2, 19.4, 300);
    volleLijn(s, 0, 2, 8.3); streepLijn(s, 0, 20, 200);
    grond(s, 0.05, 3.2, 8.2, 8.6, '#f4f4f0');
    huizen(s, 6, 20, 140, { start: 2 }); huizen(s, -6, 20, 140, { start: 5 });
    huizen(s, 6, 1, 8.6, { start: 0 }); huizen(s, -6, 1, 8.6, { start: 3 });
    // dwarsverkeer (zijaanzicht, rijdt over het kruispunt)
    const dwars = (X, Z, kl) => {
      frontvlak(s, X, X + 4.2, 0.3, 1.0, Z, kl, 'stroke="#20242b" stroke-width="1"');
      frontvlak(s, X + 1.0, X + 3.1, 1.0, 1.45, Z, kl, 'stroke="#20242b" stroke-width="1"');
      frontvlak(s, X + 1.15, X + 2.0, 1.03, 1.38, Z, '#3b4a5a'); frontvlak(s, X + 2.1, X + 2.95, 1.03, 1.38, Z, '#3b4a5a');
      for (const dx of [0.8, 3.4]) { const c = P(s, X + dx, 0.33, Z); s.add(`<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(0.33 * k(Z))}" fill="#16181c"/>`); }
    };
    dwars(-9.5, 17, '#ececec');
    dwars(-1.6, 12, '#2f6fd6');
    licht(s, 3.7, 8.4, 'rood', { h: 2.4 });
    autoVoor(s, -1.6, 60, '#9aa3ad');
    cockpit(s, { snelheid: 0, spiegel: false });
    spiegelGroot(s, spiegelZiekenwagen(false));
  });

// =====================================================================
// 03. Auto tegen een boom, vlammen uit de motor
scene('auto-brand', 'Een auto tegen een boom',
  'Zicht door de voorruit op een weg buiten de bebouwde kom. Rechts in de berm staat een rode auto met zijn neus tegen een boom. Vooraan bij de motor komen vlammen en rook uit. Door de achterruit zie je de bestuurder nog in de auto zitten. Je bent zelf al gestopt.',
  { blok: 'ongeval-stappenplan', bron: ['ONGE-001', 'ONGE-015'] }, (s) => {
    cam(s, 1.3);
    landweg(s);
    grond(s, 3.2, 12, 1, 300, '#7fa35c');
    for (const z of [40, 70, 100]) { boom(s, 8, z, 7); boom(s, -8, z + 15, 7); }
    boom(s, 5.1, 11.2, 7.5);
    // auto schuin in de berm: zijkant + achterkant
    const kk = k(8.5), kop = P(s, 4.9, 1.45, 10.5);
    rook(s, kop[0] - 10, kop[1] - 8, kk / 45, 7);
    vlammen(s, kop[0], kop[1] + 0.2 * kk, kk / 60);
    autoAchter(s, 4.9, 8.5, '#d64545', { b: 1.8, knip: 'W' });
    // bestuurder: hoofd zichtbaar door de achterruit
    const hd = P(s, 4.6, 1.12, 8.5); s.circle(hd[0], hd[1], 0.14 * kk, '#e7b896'); s.add(`<path d="M ${f(hd[0] - 0.14 * kk)} ${f(hd[1] - 0.02 * kk)} A ${f(0.14 * kk)} ${f(0.14 * kk)} 0 0 1 ${f(hd[0] + 0.14 * kk)} ${f(hd[1] - 0.02 * kk)} Z" fill="#4a3426"/>`);
    cockpit(s, { snelheid: 0 });
  });

// =====================================================================
// 04. Gewonde vraagt om water
(function () {
  const s = new Svg('schema-ex-situaties-gewonde-drinken', 'Een gewonde naast de weg',
    'Een ongeval naast een weg. Een man met een bloedende wonde aan zijn hoofd zit op het gras naast de rijbaan, met een deken om. Naast hem knielt een vrouw in een fluohesje met een fles water in haar hand. Op de achtergrond staat een beschadigde auto met de alarmlichten aan en een gevarendriehoek op de weg.', { w: W, h: H, bg: '#9cc7ea' });
  s.rect(0, 250, W, 350, '#86b96b');
  s.add('<polygon points="0,330 800,300 800,400 0,440" fill="#5b6068"/>');
  s.add('<line x1="0" y1="386" x2="800" y2="351" stroke="#f4f4f0" stroke-width="3" stroke-dasharray="26 22"/>');
  // auto op de achtergrond
  s.add('<g transform="translate(470 250)"><path d="M 0 80 L 0 50 Q 6 34 30 30 L 60 8 Q 70 2 90 2 L 150 2 Q 170 4 180 26 L 196 46 Q 210 52 210 66 L 210 80 Z" fill="#9aa3ad" stroke="#1c2230" stroke-width="2"/><path d="M 186 40 L 205 52 L 196 64 L 210 70" fill="none" stroke="#1c2230" stroke-width="2"/><circle cx="45" cy="82" r="16" fill="#1c2028"/><circle cx="165" cy="82" r="16" fill="#1c2028"/></g>');
  for (const [x, y] of [[472, 300], [678, 300]]) { s.circle(x, y, 13, '#ffb020', 'opacity=".35"'); s.circle(x, y, 6, '#ffa000'); }
  // gevarendriehoek
  s.add('<polygon points="110,398 130,362 150,398" fill="none" stroke="#e02020" stroke-width="5"/>');
  // gewonde man, zittend
  s.add('<path d="M 210 560 Q 200 470 250 440 L 330 440 Q 370 470 360 560 Z" fill="#c8a46a" stroke="#7a6230" stroke-width="2"/>');
  s.add('<path d="M 160 560 L 400 560 L 410 590 L 150 590 Z" fill="#3a4a6a"/>');
  s.circle(288, 402, 38, '#e7b896', 'stroke="#1c2230" stroke-width="2"');
  s.add('<path d="M 250 395 A 38 38 0 0 1 326 392 Q 300 372 270 380 Z" fill="#3a2a1a"/>');
  s.add('<path d="M 300 372 Q 312 386 306 400" stroke="#c0141c" stroke-width="5" fill="none" stroke-linecap="round"/>');
  s.add('<path d="M 278 420 Q 288 426 298 420" stroke="#1c2230" stroke-width="2" fill="none"/>');
  // vrouw in fluohesje met fles
  s.add('<path d="M 470 590 L 480 470 Q 490 440 530 440 L 570 440 Q 600 450 600 480 L 610 590 Z" fill="#d9f20f" stroke="#8a9a10" stroke-width="2"/>');
  s.rect(478, 520, 126, 10, '#c9cdd2');
  s.circle(540, 405, 34, '#c48a60', 'stroke="#1c2230" stroke-width="2"');
  s.add('<path d="M 506 400 A 34 34 0 0 1 574 398 Q 560 372 520 378 Z" fill="#1a1a1a"/>');
  s.add('<path d="M 485 480 Q 440 470 410 455" stroke="#d9f20f" stroke-width="22" stroke-linecap="round" fill="none"/>');
  s.add('<rect x="378" y="420" width="26" height="58" rx="8" fill="#9fd0f0" stroke="#4a7a9a" stroke-width="2"/><rect x="384" y="410" width="14" height="12" fill="#2f6fd6"/>');
  done(s, { blok: 'ongeval-stappenplan', bron: ['ONGE-005', 'ONGE-015'] });
})();

// =====================================================================
// 05. Blikschade midden op een kruispunt (bovenaanzicht)
(function () {
  const s = new Svg('schema-ex-situaties-blikschade-kruispunt', 'Twee auto’s botsten op een kruispunt',
    'Bovenaanzicht van een kruispunt in een woonwijk. Midden op het kruispunt staan een blauwe en een gele auto tegen elkaar; de gele auto heeft een deuk in de voorkant. Op het trottoir staan de twee bestuurders rechtop en praten met elkaar. Achter de twee auto’s wachten andere auto’s.', { w: W, h: H, bg: '#b9b6ae' });
  const cx = 400, cy = 300, hw = 64;
  s.crossroad(cx, cy, hw);
  // huizenblokken op de hoeken
  for (const [x, y] of [[0, 0], [cx + hw + 30, 0], [0, cy + hw + 30], [cx + hw + 30, cy + hw + 30]]) s.rect(x, y, cx - hw - 30, cy - hw - 30, '#c98a6a', 'stroke="#7a4a38" stroke-width="2"');
  s.car(cx + 22, cy + 18, 10, 'blauw', null);
  s.car(cx - 30, cy - 22, 95, 'geel', null);
  s.add(`<path d="M ${cx - 4} ${cy - 30} l 6 5 l -5 4 l 6 5" fill="none" stroke="#1c2230" stroke-width="2.5"/>`);
  // wachtende auto's
  s.car(cx + 32, cy + 190, 0, 'grijs', null); s.car(cx - 32, cy - 190, 180, 'wit', null); s.car(cx + 190, cy - 32, -90, 'groen', null);
  // bestuurders op het trottoir
  s.ped(cx + hw + 16, cy + hw + 14, null, { color: '#2d4a8a' });
  s.ped(cx + hw + 40, cy + hw + 10, null, { color: '#c0392b' });
  done(s, { blok: 'ongeval-aanrijdingsformulier', bron: ['ONGE-001', 'ONGE-009'] });
})();

// =====================================================================
// 06. Gewonde fietser naast de auto (bovenaanzicht)
(function () {
  const s = new Svg('schema-ex-situaties-fietser-gewond', 'Een fietser op de grond naast een auto',
    'Bovenaanzicht van een straat. Een witte auto staat schuin over de rijbaan en blokkeert de weg. Vlak voor de auto ligt een fiets op de grond en daarnaast zit een fietser op de rijbaan; hij houdt zijn been vast. Achter de witte auto wachten twee auto’s.', { w: W, h: H, bg: '#c4c1ba' });
  s.rect(0, 190, W, 220, C.road);
  s.line(0, 300, W, 300, '#fff', 3, 'stroke-dasharray="18 16"');
  s.rect(0, 140, W, 50, '#b8574b'); s.rect(0, 410, W, 50, '#b8574b');
  s.car(400, 290, 65, 'wit', null);
  s.car(160, 340, 90, 'rood', null); s.car(80, 340, 90, 'grijs', null);
  // fiets op de grond
  s.add('<g transform="translate(505 245) rotate(20) scale(1.6)"><circle cx="-22" cy="0" r="14" fill="none" stroke="#1b1d22" stroke-width="4"/><circle cx="22" cy="0" r="14" fill="none" stroke="#1b1d22" stroke-width="4"/><path d="M -22 0 L 0 0 L 10 -14 L -6 -14 Z M 10 -14 L 22 0" fill="none" stroke="#1f6fbf" stroke-width="4"/></g>');
  // fietser zittend, hand op been
  s.add('<g transform="translate(560 300) scale(1.8)"><ellipse cx="0" cy="0" rx="16" ry="11" fill="#e0782a" stroke="#fff" stroke-width="1.5"/><circle cx="0" cy="-4" r="8" fill="#d64545" stroke="#1c2230" stroke-width="1.5"/><rect x="-4" y="8" width="8" height="30" rx="4" fill="#263040"/><rect x="8" y="6" width="8" height="30" rx="4" fill="#263040" transform="rotate(-20 12 6)"/></g>');
  done(s, { blok: 'ongeval-hulpverlening-blijven', bron: ['ONGE-001'] });
})();

// =====================================================================
// 07. Tegenpartij wil wegrijden na een aanrijding
scene('tegenpartij-weg', 'Na een kleine aanrijding',
  'Zicht door de voorruit in een straat in de bebouwde kom. Vlak voor je staat een grijze auto met een deuk in de achterbumper. De bestuurder van die auto loopt terug naar zijn portier om in te stappen. Je alarmlichten knipperen op het dashboard. Er zijn geen gewonden te zien.',
  { blok: 'ongeval-hulpverlening-blijven', bron: ['ONGE-001', 'ONGE-002'] }, (s) => {
    cam(s, 1.3);
    stadsstraat(s);
    autoAchter(s, 1.4, 6.2, '#9aa3ad', { b: 1.85 });
    { const a = P(s, 1.0, 0.55, 6.2), kk = k(6.2); s.add(`<path d="M ${f(a[0] - 0.2 * kk)} ${f(a[1])} q ${f(0.12 * kk)} ${f(0.08 * kk)} ${f(0.25 * kk)} 0 q ${f(0.1 * kk)} ${f(-0.06 * kk)} ${f(0.22 * kk)} ${f(0.02 * kk)}" fill="none" stroke="#1c2230" stroke-width="${f(0.025 * kk)}"/>`); }
    persoon(s, -0.4, 7.6, { jas: '#5a3a7a' });
    autoVoor(s, -1.6, 60, '#2ea36b');
    cockpit(s, { snelheid: 0, scherm: '<g transform="translate(545 536)"><polygon points="-16,12 0,-14 16,12" fill="none" stroke="#ff3030" stroke-width="4"/><polygon points="-8,6 0,-6 8,6" fill="none" stroke="#ff3030" stroke-width="2.5"/></g>' });
  });

// =====================================================================
// 08. Overweg: rode lichten knipperen, slagbomen nog open
scene('overweg-rood-open', 'Een overweg met knipperende lichten',
  'Zicht door de voorruit op een weg buiten de bebouwde kom die een spoorweg kruist. Voor de sporen ligt een witte stopstreep. Links en rechts van de weg staat een paal met een wit kruis met rode rand en daaronder twee rode lichten; aan beide palen brandt het linkse rode licht. De rood-witte slagbomen staan nog rechtop. Je ziet geen trein.',
  { blok: 'openbaar-overweg-signalisatie', bron: ['OPEN-001'] }, (s) => {
    cam(s, 1.3);
    landweg(s);
    sporen(s, 16, 21);
    grond(s, 0.05, 3.1, 14.2, 14.6, '#f4f4f0');
    for (const z of [40, 70]) { boom(s, 9, z, 7); boom(s, -9, z + 10, 7); }
    slagboom(s, 3.9, 15, 0, true); slagboom(s, -3.9, 22.5, 0, true);
    overwegPaal(s, 4.3, 14.8, { aan: 'L' }); overwegPaal(s, -4.3, 22.2, { aan: 'L' });
    cockpit(s, { snelheid: 40 });
  });

// =====================================================================
// 09. File na de overweg
scene('overweg-file', 'Een file achter een overweg',
  'Zicht door de voorruit op een weg die een spoorweg kruist, in de schemering. Vlak voor je liggen de sporen. De lichten aan de overweg branden niet en de slagbomen staan rechtop. Meteen na de sporen staat een rij auto’s stil met brandende remlichten; de laatste auto staat vlak achter de sporen.',
  { blok: 'openbaar-overweg-gedrag', bron: ['OPEN-001'] }, (s) => {
    cam(s, 1.3);
    landweg(s, { lucht: 'schemer', veld: '#6f8a58' });
    sporen(s, 9, 14);
    grond(s, 0.05, 3.1, 7.4, 7.8, '#f4f4f0');
    slagboom(s, 3.9, 8.2, 0, true); slagboom(s, -3.9, 15.5, 0, true);
    overwegPaal(s, 4.3, 8.0, {}); overwegPaal(s, -4.3, 15.2, {});
    for (const [z, kl] of [[34, '#2f6fd6'], [25.5, '#ececec'], [16.2, '#d64545']]) autoAchter(s, 1.5, z, kl, { rem: true });
    autoVoor(s, -1.6, 70, '#9aa3ad', { licht: true });
    cockpit(s, { snelheid: 10 });
  });

// =====================================================================
// 10. Overweg: wit licht knippert
scene('overweg-wit', 'Een overweg met een wit licht',
  'Zicht door de voorruit op een weg buiten de bebouwde kom die een spoorweg kruist. Links en rechts van de weg staat een paal met een wit kruis met rode rand. Onder het kruis zitten twee rode lichten die niet branden, en daaronder een wit licht dat knippert. De slagbomen staan rechtop.',
  { blok: 'openbaar-overweg-signalisatie', bron: ['OPEN-001'] }, (s) => {
    cam(s, 1.3);
    landweg(s);
    sporen(s, 16, 21);
    grond(s, 0.05, 3.1, 14.2, 14.6, '#f4f4f0');
    for (const z of [45, 75]) { boom(s, -9, z, 7); boom(s, 9, z + 12, 7); }
    slagboom(s, 3.9, 15, 0, true); slagboom(s, -3.9, 22.5, 0, true);
    overwegPaal(s, 4.3, 14.8, { wit: true }); overwegPaal(s, -4.3, 22.2, { wit: true });
    autoVoor(s, -1.6, 85, '#d64545');
    cockpit(s, { snelheid: 30 });
  });

// =====================================================================
// 11. Overweg zonder slagbomen: tractor inhalen?
scene('overweg-tractor', 'Een tractor voor een overweg',
  'Zicht door de voorruit op een landelijke weg met een onderbroken middenstreep. Voor je rijdt een groene tractor met een oranje zwaailicht traag naar een spoorweg die de weg kruist. Rechts van de weg, vlak voor de sporen, staat een wit kruis met rode rand op een paal. Er zijn geen slagbomen en geen lichten. De weg aan de overkant is vrij; er komt geen tegenligger.',
  { blok: 'inhaalverbod', bron: ['PLAA-001'] }, (s) => {
    cam(s, 1.3);
    landweg(s);
    sporen(s, 26, 31);
    for (const z of [12, 50, 80]) { boom(s, 8.5, z, 7); boom(s, -8.5, z + 8, 7); }
    overwegPaal(s, 4.2, 24.5, { bord: 'A45', lichten: false });
    tractorAchter(s, 1.5, 15);
    cockpit(s, { snelheid: 25 });
  });

// =====================================================================
// 12. Tram inhalen
scene('tram-inhalen', 'Een tram voor je in de straat',
  'Zicht door de voorruit in een brede stadsstraat met tweerichtingsverkeer. Midden op de rijbaan liggen tramsporen; daarop rijdt een tram traag voor je uit, weg van je. Rechts van de tram is je rijstrook vrij tot aan het trottoir. Links van de tram komen tegenliggers. Boven de straat hangt een bovenleiding.',
  { blok: 'inhalen-regels', bron: ['PLAA-001'] }, (s) => {
    cam(s, 2.9);
    lucht(s); veld(s, '#9a968e');
    grond(s, -5.2, 5.2, 1, 300, '#5b6068');
    trottoir(s, 5.2, 8, 1, 300); trottoir(s, -8, -5.2, 1, 300);
    for (const X of [-0.72, 0.72]) for (const dx of [-0.04, 0.04]) volleLijn(s, X + dx, 2, 250, { w: 0.05, col: '#9aa1aa' });
    streepLijn(s, 1.5, 4, 200); streepLijn(s, -1.5, 4, 200);
    huizen(s, 8, 6, 160, { start: 1 }); huizen(s, -8, 6, 160, { start: 4 });
    for (const z of [16, 46, 76]) { for (const X of [-5.6, 5.6]) { const g = P(s, X, 0, z), t = P(s, X, 6.8, z); s.add(`<rect x="${f(g[0] - 0.08 * k(z))}" y="${f(t[1])}" width="${f(0.16 * k(z))}" height="${f(g[1] - t[1])}" fill="#6f7680"/>`); } const a = P(s, -5.6, 6.4, z), b = P(s, 5.6, 6.4, z); s.add(`<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="#3a3f46" stroke-width="${f(Math.max(0.6, 0.03 * k(z)))}"/>`); }
    { const ra = P(s, 0, 5.6, 6), rb = P(s, 0, 5.6, 300); s.add(`<line x1="${f(ra[0])}" y1="${f(ra[1])}" x2="${f(rb[0])}" y2="${f(rb[1])}" stroke="#2c3036" stroke-width="1.6"/>`); }
    autoVoor(s, -3.4, 45, '#2f6fd6'); autoVoor(s, -3.3, 80, '#ececec');
    bakAchter(s, -1.25, 1.25, 16, 28, 3.3, '#e8e8ec', { zij: '#e0e0e6' });
    frontvlak(s, -1.25, 1.25, 0.8, 1.15, 16, '#f6d32d');
    { const d1 = P(s, -0.4, 3.4, 20), top = P(s, 0, 5.6, 20), d2 = P(s, 0.4, 3.4, 20); s.add(`<polyline points="${pt(d1)} ${pt(top)} ${pt(d2)}" fill="none" stroke="#2c3036" stroke-width="1.6"/>`); }
    cockpit(s, { snelheid: 25 });
  });

// =====================================================================
// 13. Heuveltop met onderbroken streep
(function () {
  scene('heuveltop', 'Een vrachtwagen voor een heuveltop',
    'Zicht door de voorruit op een landelijke weg die omhoog loopt naar een heuveltop. Achter de top zie je de weg niet meer. In het midden van de weg ligt een onderbroken witte streep. Voor je rijdt een vrachtwagen traag de helling op. Er is nog geen tegenligger te zien.',
    { blok: 'inhaalverbod', bron: ['PLAA-001'] }, (s) => {
      cam(s, 1.3);
      const ZC = 48, YC = 6.5, hY = (z) => YC * Math.pow(Math.min(z, ZC) / ZC, 1.6);
      const Q = (X, z) => P(s, X, hY(z), z);
      lucht(s);
      // heuvelvelden
      const veldPts = []; for (let z = 1; z <= ZC; z += 1) veldPts.push(Q(-80, z)); for (let z = ZC; z >= 1; z -= 1) veldPts.push(Q(80, z));
      s.add(`<polygon points="${veldPts.map(pt).join(' ')} 800,600 0,600" fill="#8fb36d"/>`);
      const strook = (X1, X2, z1, z2, col) => { const pts = []; for (let z = z1; z <= z2; z += 0.5) pts.push(Q(X1, z)); for (let z = z2; z >= z1; z -= 0.5) pts.push(Q(X2, z)); s.add(`<polygon points="${pts.map(pt).join(' ')}" fill="${col}"/>`); };
      strook(-3.2, 3.2, 1, ZC, '#5b6068');
      for (let z = 4; z < ZC - 1; z += 9) strook(-0.06, 0.06, z, Math.min(z + 3, ZC), '#f4f4f0');
      strook(3.0, 3.1, 2, ZC, '#f4f4f0'); strook(-3.1, -3.0, 2, ZC, '#f4f4f0');
      // bomen achter de top
      for (const X of [-14, -9, 10, 16]) { const g = P(s, X, YC - 1.5, ZC + 20), kk = k(ZC + 20); s.add(`<ellipse cx="${f(g[0])}" cy="${f(g[1] - 2 * kk)}" rx="${f(2 * kk)}" ry="${f(2.4 * kk)}" fill="#3f7f45"/>`); }
      for (const z of [8, 20, 32]) paaltje(s, 3.8, z);
      vrachtAchter(s, 0.3, 2.85, 15, hY(15));
      cockpit(s, { snelheid: 50 });
    });
})();

// =====================================================================
// 14. Voorrangsweg: inhalen voor een kruispunt
scene('voorrangsweg-inhalen', 'Een tractor op een voorrangsweg',
  'Zicht door de voorruit op een weg buiten de bebouwde kom met een onderbroken middenstreep. Rechts staat een ruitvormig oranjegeel bord met een witte rand. Verderop komt van rechts een zijweg uit. Voor je rijdt een tractor traag. Er komt geen tegenligger en het zicht is goed.',
  { blok: 'inhaalverbod', bron: ['PLAA-001'] }, (s) => {
    cam(s, 1.3);
    lucht(s); veld(s, '#8fb36d');
    grond(s, -3.2, 3.2, 1, 400, '#5b6068');
    grond(s, 3.2, 60, 20, 26, '#5b6068');
    streepLijn(s, 0, 4, 300);
    volleLijn(s, 3.05, 3, 19.5); volleLijn(s, 3.05, 26.5, 300); volleLijn(s, -3.05, 3, 300);
    haaiX(s, 3.5, 20.2, 25.8);
    for (const z of [50, 80, 110]) { boom(s, 9, z, 7); boom(s, -9, z + 15, 7); }
    boom(s, 7, 30, 6); boom(s, 8, 16, 6); boom(s, -8, 30, 7);
    bord(s, 'B9', 4.0, 8, { b: 0.75, yb: 1.6 });
    tractorAchter(s, 1.5, 12);
    autoVoor(s, -1.6, 140, '#9aa3ad');
    cockpit(s, { snelheid: 30 });
  });

// =====================================================================
// 15. Keren over een doorlopende streep
scene('keren-streep', 'Een weg met een doorlopende middenstreep',
  'Zicht door de voorruit op een weg met twee rijrichtingen buiten de bebouwde kom. In het midden van de weg ligt een doorlopende witte streep. Rechts is een smalle grasberm met paaltjes. Er komt op dit moment geen verkeer.',
  { blok: 'keren-achteruitrijden', bron: ['PLAA-001'] }, (s) => {
    cam(s, 1.3);
    landweg(s, { midden: 'vol' });
    for (const z of [10, 28, 46, 64]) paaltje(s, 3.8, z);
    for (const z of [30, 60, 90]) { boom(s, 9, z, 7); boom(s, -9, z + 10, 7); }
    cockpit(s, { snelheid: 20, scherm: '<g transform="translate(545 536)"><path d="M -18 10 L -18 -6 Q -18 -16 -8 -16 L 6 -16 Q 16 -16 16 -6 L 16 2" fill="none" stroke="#d8e6f3" stroke-width="4"/><polygon points="9,0 23,0 16,12" fill="#d8e6f3"/></g>' });
  });

// =====================================================================
// 16. Passagier achteraan zonder gordel (binnenspiegel)
scene('gordel-achter', 'Een passagier achteraan in je binnenspiegel',
  'Zicht door de voorruit in een woonstraat. In de grote binnenspiegel zie je een volwassen passagier op de achterbank. Hij draagt zijn veiligheidsgordel niet: de gordel hangt nog naast hem.',
  { blok: 'gedrag-gordel', bron: ['GEDR-001'] }, (s) => {
    cam(s, 1.3);
    stadsstraat(s);
    cockpit(s, { snelheid: 0, spiegel: false });
    spiegelGroot(s, (w, h) => {
      let g = `<rect width="${w}" height="${h}" fill="#3a404b"/><rect y="${h * 0.12}" width="${w}" height="${h * 0.4}" fill="#9cc7ea" opacity=".7"/>`;
      g += `<rect x="${w * 0.1}" y="${h * 0.45}" width="${w * 0.8}" height="${h * 0.6}" rx="8" fill="#4f5664"/>`;
      const cx = w * 0.5;
      g += `<rect x="${cx - 24}" y="${h * 0.5}" width="48" height="${h * 0.6}" rx="12" fill="#2e7d5a"/>`;
      g += `<circle cx="${cx}" cy="${h * 0.36}" r="12" fill="#e7b896"/><path d="M ${cx - 12} ${h * 0.34} A 12 12 0 0 1 ${cx + 12} ${h * 0.34} Z" fill="#4a3426"/>`;
      g += `<line x1="${cx + 40}" y1="${h * 0.15}" x2="${cx + 44}" y2="${h}" stroke="#15181d" stroke-width="5"/>`;
      return g;
    });
  });

// =====================================================================
// 17. Drie kinderen achteraan (bovenaanzicht van de achterbank)
(function () {
  const s = new Svg('schema-ex-situaties-derde-kind', 'Drie kinderen op de achterbank',
    'Bovenaanzicht van de achterbank van een personenauto. Links en rechts staat een kinderzitje met een kind erin; de zitjes nemen bijna de hele bank in. In het midden zit een derde kind van ongeveer 6 jaar zonder zitje; er is geen plaats meer voor een derde zitje. Bij elk kind staat een lengte: 1,05 m, 1,15 m en 1,20 m.', { w: W, h: H, bg: '#2a2f38' });
  s.add('<rect x="120" y="120" width="560" height="380" rx="40" fill="#4f5664"/>');
  s.add('<rect x="120" y="90" width="560" height="70" rx="24" fill="#5a616e"/>');
  const zitje = (x, kl) => { s.add(`<rect x="${x - 85}" y="170" width="170" height="250" rx="40" fill="${kl}" stroke="#1c2230" stroke-width="3"/><rect x="${x - 60}" y="210" width="120" height="190" rx="30" fill="#2a2f38"/>`); };
  zitje(225, '#c0392b'); zitje(575, '#2f6fd6');
  const kind = (x, y, jas) => { s.add(`<rect x="${x - 34}" y="${y}" width="68" height="110" rx="22" fill="${jas}"/>`); s.circle(x, y - 6, 30, '#e7b896', 'stroke="#1c2230" stroke-width="2"'); s.add(`<path d="M ${x - 30} ${y - 10} A 30 30 0 0 1 ${x + 30} ${y - 10} Z" fill="#7a4a26"/>`); };
  kind(225, 250, '#f0b429'); kind(575, 250, '#2ea36b'); kind(400, 250, '#8e5bd1');
  // harnasgordels in de zitjes
  for (const x of [225, 575]) s.add(`<path d="M ${x - 26} 240 L ${x - 6} 330 M ${x + 26} 240 L ${x + 6} 330" stroke="#15181d" stroke-width="7" stroke-linecap="round"/>`);
  // driepuntsgordel middelste kind
  s.add('<path d="M 440 225 L 370 345" stroke="#15181d" stroke-width="9" stroke-linecap="round"/><path d="M 362 350 L 440 350" stroke="#15181d" stroke-width="9" stroke-linecap="round"/><rect x="430" y="342" width="22" height="16" rx="3" fill="#b9bec6"/>');
  s.label(225, 470, '1,05 m', { size: 22 }); s.label(400, 470, '1,20 m', { size: 22 }); s.label(575, 470, '1,15 m', { size: 22 });
  done(s, { blok: 'gedrag-kinderzitjes-uitzonderingen', bron: ['GEDR-001', 'GEDR-004'] });
})();

// =====================================================================
// 18. Gsm op een parking, motor uit
scene('gsm-parking', 'Een gsm in de hand op een parking',
  'Zicht door de voorruit op een parking met witte vakken. Je auto staat netjes in een parkeervak. De snelheidsmeter staat op 0 en op het scherm staat dat de motor uit is. Je hand houdt een gsm vast.',
  { blok: 'gedrag-gsm', bron: ['GEDR-001'] }, (s) => {
    cam(s, 0);
    lucht(s); veld(s, '#8a8f96');
    grond(s, -30, 30, 1, 120, '#6b7079');
    for (let x = -14; x <= 14; x += 2.6) volleLijn(s, x, 18, 23);
    for (let x = -14; x <= 14; x += 2.6) volleLijn(s, x, 2, 4.5);
    volleLijn(s, -1.3, 1, 4.5); volleLijn(s, 1.3, 1, 4.5);
    for (const [X, kl] of [[-5.2, '#d64545'], [-2.6, '#ececec'], [2.6, '#2f6fd6'], [7.8, '#2ea36b']]) autoVoor(s, X, 21, kl);
    for (const z of [40, 44]) { boom(s, -12, z, 7); boom(s, 12, z + 2, 7); }
        cockpit(s, { snelheid: 0, scherm: '<text x="545" y="532" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="18" font-weight="700" fill="#d8e6f3">P</text><text x="545" y="556" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="16" fill="#9fb2c6">motor uit</text>' });
    // hand met gsm
    s.add('<g transform="translate(95 30)"><path d="M 560 600 L 585 470 Q 592 445 620 448 L 690 455 Q 712 462 705 490 L 680 600 Z" fill="#e7b896" stroke="#9a6a4a" stroke-width="2"/>');
    s.add('<rect x="575" y="330" width="110" height="200" rx="16" fill="#15181d" transform="rotate(8 630 430)"/><rect x="586" y="344" width="88" height="168" rx="8" fill="#5d8fc9" transform="rotate(8 630 430)"/>');
    s.add('<path d="M 585 470 Q 575 460 588 452 L 610 452" fill="#e7b896" stroke="#9a6a4a" stroke-width="2"/></g>');
  });

// =====================================================================
// 19. Aanhangwagen vol losse takken
(function () {
  const s = new Svg('schema-ex-situaties-lading-takken', 'Een aanhangwagen vol takken',
    'Zijaanzicht van een personenauto met een kleine open aanhangwagen op een oprit. De aanhangwagen is hoog opgeladen met losse takken en bladeren die boven de rand uitsteken. Er ligt geen net of zeil over de lading en er zit geen spanband rond.', { w: W, h: H, bg: '#dfe9f2' });
  s.rect(0, 430, W, 170, '#b5b0a6');
  s.rect(0, 360, W, 70, '#8fb36d');
  // auto naar rechts
  s.add('<g transform="translate(1212 0) scale(-1 1)"><path d="M 440 410 L 440 330 Q 450 300 490 296 L 550 250 Q 570 236 610 236 L 690 236 Q 720 238 735 270 L 760 330 Q 772 340 772 360 L 772 410 Z" fill="#9aa3ad" stroke="#1c2230" stroke-width="3"/>');
  s.add('<path d="M 562 260 L 610 248 L 645 248 L 645 296 L 530 296 Z" fill="#cfe6f7" stroke="#1c2230" stroke-width="2"/><path d="M 657 248 L 690 248 Q 712 250 722 276 L 730 296 L 657 296 Z" fill="#cfe6f7" stroke="#1c2230" stroke-width="2"/></g>');
  for (const x of [510, 705]) { s.circle(x, 412, 30, '#1c2028'); s.circle(x, 412, 12, '#b9bec6'); }
  s.line(405, 390, 442, 390, '#1c2230', 6);
  // aanhangwagen
  s.add('<rect x="120" y="320" width="285" height="70" rx="4" fill="#6f7782" stroke="#1c2230" stroke-width="3"/>');
  s.circle(262, 412, 26, '#1c2028'); s.circle(262, 412, 10, '#b9bec6');
  // takken
  let r = 11; const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  for (let i = 0; i < 46; i++) {
    const x = 125 + rnd() * 280, y = 320 - rnd() * 10, l = 40 + rnd() * 80, a = -Math.PI / 2 + (rnd() - 0.5) * 2.2;
    s.add(`<line x1="${f(x)}" y1="${f(y)}" x2="${f(x + Math.cos(a) * l)}" y2="${f(y + Math.sin(a) * l)}" stroke="#6b4a2a" stroke-width="${f(2 + rnd() * 3)}" stroke-linecap="round"/>`);
  }
  for (let i = 0; i < 70; i++) s.add(`<ellipse cx="${f(120 + rnd() * 300)}" cy="${f(220 + rnd() * 100)}" rx="${f(6 + rnd() * 8)}" ry="${f(4 + rnd() * 5)}" fill="${rnd() > 0.5 ? '#4f8a3c' : '#6aa64a'}"/>`);
  done(s, { blok: 'gedrag-lading', bron: ['GEDR-001'] });
})();

// =====================================================================
// 20. Voorlopig rijbewijs en een kleine aanhangwagen (achteraanzicht)
(function () {
  const s = new Svg('schema-ex-situaties-voorlopig-aanhangwagen', 'Een auto met L-teken en een kleine aanhangwagen',
    'Achteraanzicht van een personenauto op een straat. Op de achterruit hangt een blauw L-teken. Achter de auto hangt een kleine lege aanhangwagen. Op de aanhangwagen staat: MTM 500 kg.', { w: W, h: H, bg: '#cfe0ee' });
  s.rect(0, 380, W, 220, '#6b7079');
  // auto achteraanzicht
  s.add('<path d="M 230 400 L 230 270 Q 236 240 270 232 L 300 160 Q 310 140 340 140 L 460 140 Q 490 140 500 160 L 530 232 Q 564 240 570 270 L 570 400 Z" fill="#ececec" stroke="#1c2230" stroke-width="3"/>');
  s.add('<path d="M 300 228 L 322 162 L 478 162 L 500 228 Z" fill="#3b4a5a"/>');
  s.rect(240, 280, 70, 26, '#b3161a'); s.rect(490, 280, 70, 26, '#b3161a');
  s.rect(350, 300, 100, 26, '#f4f4f4', 'stroke="#b01c1c" stroke-width="2"');
  // L-teken
  s.add('<rect x="352" y="172" width="44" height="44" rx="4" fill="#1f4fbf"/><text x="374" y="208" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="34" fill="#fff">L</text>');
  for (const x of [255, 545]) s.rect(x - 22, 390, 44, 30, '#1c2028');
  // aanhangwagen (kleiner, ervoor in beeld = achter de auto)
  s.line(400, 400, 400, 440, '#1c2230', 7);
  s.add('<rect x="250" y="430" width="300" height="80" rx="4" fill="#9aa3ad" stroke="#1c2230" stroke-width="3"/>');
  s.rect(262, 470, 46, 20, '#b3161a'); s.rect(492, 470, 46, 20, '#b3161a');
  s.rect(352, 468, 96, 24, '#f4f4f4', 'stroke="#b01c1c" stroke-width="2"');
  for (const x of [230, 570]) s.rect(x - 16, 470, 32, 70, '#1c2028', 'rx="8"');
  s.label(400, 455, 'MTM 500 kg', { size: 20 });
  done(s, { blok: 'rijbewijs-oefenperiode-beperkingen', bron: ['RIJB-002'] });
})();

// =====================================================================
// 21. Slepen met een sleepkabel naar de autosnelweg
(function () {
  const s = new Svg('schema-ex-situaties-sleepkabel', 'Slepen met een sleepkabel bij een oprit',
    'Zijaanzicht van een blauwe auto die met een korte sleepkabel een rode auto trekt. Op de kabel hangt een rood vlaggetje. Ze rijden naar een kruispunt waar rechts een blauw bord met een wit autosnelwegsymbool en een pijl naar een oprit staat.', { w: W, h: H, bg: '#cfe0ee' });
  s.rect(0, 420, W, 180, '#5b6068');
  s.rect(0, 390, W, 30, '#8fb36d');
  s.add('<line x1="0" y1="510" x2="800" y2="510" stroke="#f4f4f0" stroke-width="4" stroke-dasharray="30 24"/>');
  const auto = (x, kl) => {
    s.add(`<g transform="translate(${x + 258} 0) scale(-1 1)"><path d="M 0 470 L 0 400 Q 8 376 40 372 L 88 332 Q 104 322 130 322 L 196 322 Q 220 324 232 350 L 250 398 Q 258 406 258 420 L 258 470 Z" fill="${kl}" stroke="#1c2230" stroke-width="3"/><path d="M 98 340 L 130 332 L 156 332 L 156 372 L 72 372 Z" fill="#cfe6f7" stroke="#1c2230" stroke-width="2"/><path d="M 166 332 L 196 332 Q 212 334 220 356 L 226 372 L 166 372 Z" fill="#cfe6f7" stroke="#1c2230" stroke-width="2"/></g>`);
    for (const dx of [50, 205]) { s.circle(x + dx, 470, 24, '#1c2028'); s.circle(x + dx, 470, 9, '#b9bec6'); }
  };
  auto(30, '#d64545'); auto(370, '#2f6fd6');
  s.line(288, 448, 370, 448, '#1c2230', 4);
  s.add('<path d="M 326 448 L 326 430 L 346 436 L 326 442" fill="#d42020" stroke="#d42020" stroke-width="1"/>');
  // bord autosnelweg met pijl (blauw)
  s.rect(706, 190, 8, 230, '#8d949e');
  s.borden.add('F5');
  s.add(`<image href="${bordData('F5')}" x="660" y="110" width="100" height="100" preserveAspectRatio="xMidYMid meet"/>`);
  s.add('<rect x="672" y="214" width="76" height="34" rx="4" fill="#1f4fbf" stroke="#fff" stroke-width="2"/><path d="M 690 240 L 724 240 L 724 226 M 716 232 L 724 222 L 732 232" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>');
  done(s, { blok: 'snelweg-toegelaten-voertuigen', bron: ['SNWG-001'] });
})();

// =====================================================================
// 23. Brug bij vriesweer
scene('brug-ijzel', 'Een weg naar een brug in de winter',
  'Zicht door de voorruit op een landelijke weg in de winter. De velden zijn wit berijpt. Een eindje voor je gaat de weg over een brug over een rivier, met leuningen aan beide kanten. Op het scherm in het dashboard staat 1 °C met een sneeuwvlokje.',
  { blok: 'gedrag-weer-ijs', bron: ['GEDR-015'] }, (s) => {
    cam(s, 1.3);
    lucht(s, 'regen'); veld(s, '#e4ebef');
    // rivier dwars
    grond(s, -80, 80, 15, 23, '#5b7d93');
    grond(s, -3.2, 3.2, 1, 400, '#5f646b');
    streepLijn(s, 0, 4, 300); volleLijn(s, 3.05, 3, 300); volleLijn(s, -3.05, 3, 300);
    // leuningen op de brug
    for (const X of [-3.6, 3.6]) { zijvlak(s, X, 13.5, 24.5, 0.9, 1.05, '#8d949e'); for (let z = 13.5; z <= 24.5; z += 1) { const a = P(s, X, 0, z), b = P(s, X, 1.0, z); s.add(`<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="#8d949e" stroke-width="${f(Math.max(0.6, 0.06 * k(z)))}"/>`); } }
    for (const z of [6, 11]) paaltje(s, 3.8, z);
    for (const [X, z] of [[-10, 14], [12, 40], [-14, 100], [15, 110]]) { const a = P(s, X, 0, z), t = P(s, X, 6, z), kk = k(z); s.add(`<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(t[0])}" y2="${f(t[1])}" stroke="#5a4a3a" stroke-width="${f(0.3 * kk)}"/>`); for (const d of [-1, 1]) s.add(`<line x1="${f(t[0])}" y1="${f(t[1] + 1.5 * kk)}" x2="${f(t[0] + d * 1.6 * kk)}" y2="${f(t[1] - 0.2 * kk)}" stroke="#5a4a3a" stroke-width="${f(0.12 * kk)}"/>`); }
    cockpit(s, { snelheid: 60, scherm: '<text x="530" y="548" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700" fill="#d8e6f3">1 °C</text><g transform="translate(596 538)" stroke="#9fd0ff" stroke-width="2.5" stroke-linecap="round"><line x1="0" y1="-11" x2="0" y2="11"/><line x1="-10" y1="-6" x2="10" y2="6"/><line x1="-10" y1="6" x2="10" y2="-6"/></g>' });
  });

// =====================================================================
// 24. Bevroren voorruit met een kijkgaatje
scene('voorruit-ijs', 'Een bevroren voorruit',
  'Zicht van op de bestuurdersplaats op een voorruit die bijna helemaal bedekt is met ijs. Alleen vlak voor het stuur is een klein rond stukje vrijgekrabd; daardoor zie je een stukje van de straat. De rest van de voorruit is wit en ondoorzichtig.',
  { blok: 'gedrag-weer-ijs', bron: ['GEDR-015'] }, (s) => {
    cam(s, 1.3);
    stadsstraat(s, { lucht: 'regen' });
    const id = s.uid('ijs');
    s.defs.push(`<mask id="${id}"><rect width="800" height="600" fill="#fff"/><ellipse cx="260" cy="300" rx="70" ry="45" fill="#000"/></mask>`);
    const pid = s.uid('kr');
    s.defs.push(`<pattern id="${pid}" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#e9f1f6"/><path d="M5 10 L25 30 M30 5 L45 25 M10 45 L30 55 M40 35 L58 50 M20 20 L12 35" stroke="#c9d8e2" stroke-width="2"/></pattern>`);
    s.add(`<rect x="0" y="0" width="800" height="490" fill="url(#${pid})" mask="url(#${id})" opacity=".97"/>`);
    s.add('<ellipse cx="260" cy="300" rx="70" ry="45" fill="none" stroke="#f4f8fb" stroke-width="6"/>');
    cockpit(s, { snelheid: 0 });
  });

// =====================================================================
// 25. Al 2 uur rijden op de autosnelweg
scene('pauze', 'Een autosnelweg met een bord voor een parking',
  'Zicht door de voorruit op een autosnelweg met drie rijstroken overdag. Rechts staat een blauw bord met een witte P en het woord parking, 1 km verder. Op het scherm in het dashboard staat: rijtijd 2:05.',
  { blok: 'gedrag-vermoeidheid', bron: ['GEDR-009'] }, (s) => {
    cam(s, 7.2);
    lucht(s); veld(s, '#8fb36d');
    grond(s, -1, 13.5, 1, 400, '#5b6068');
    grond(s, -3, -1, 1, 400, '#7fae62');
    streepLijn(s, 3.6, 4, 300, { w: 0.15 }); streepLijn(s, 7.2, 4, 300, { w: 0.15 });
    volleLijn(s, 10.8, 3, 300, { w: 0.25 }); volleLijn(s, -0.2, 3, 300, { w: 0.2 });
    zijvlak(s, -0.9, 3, 300, 0.4, 0.8, '#b9bec6');
    autoAchter(s, 5.4, 45, '#9aa3ad'); vrachtAchter(s, 7.6, 10.2, 70);
    bord(s, 'F59', 14.6, 30, { b: 1.5, h: 1.9, yb: 1.5 });
    { const a = P(s, 14.6, 1.25, 30), kk = k(30); s.add(`<rect x="${f(a[0] - 0.75 * kk)}" y="${f(a[1] - 0.05 * kk)}" width="${f(1.5 * kk)}" height="${f(0.5 * kk)}" fill="#1f4fbf" stroke="#fff" stroke-width="1"/><text x="${f(a[0])}" y="${f(a[1] + 0.35 * kk)}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="${f(0.32 * kk)}" fill="#fff">1 km</text>`); }
    cockpit(s, { snelheid: 110, scherm: '<text x="545" y="530" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="16" fill="#9fb2c6">rijtijd</text><text x="545" y="557" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700" fill="#d8e6f3">2:05</text>' });
  });

// =====================================================================
// 26. Wegenwerken met een tijdelijk verkeerslicht
scene('werken-licht', 'Wegenwerken met een tijdelijk verkeerslicht',
  'Zicht door de voorruit op een weg met twee rijrichtingen. Op jouw rijhelft liggen wegenwerken achter rood-witte hekken en oranje kegels; het verkeer moet om beurten over de andere rijhelft. Rechts voor de werken staat een tijdelijk verkeerslicht op een geel statief; het licht is rood. Er komt geen tegenligger door de versmalling.',
  { blok: 'lichten-driekleurig', bron: ['LICH-001'] }, (s) => {
    cam(s, 1.3);
    landweg(s);
    // werfzone op de rechterhelft
    grond(s, 0.1, 3.1, 10, 70, '#7a6a55');
    for (let z = 10; z <= 70; z += 3) { const a = P(s, 0.25, 0, z), t = P(s, 0.25, 0.7, z), kk = k(z); s.add(`<polygon points="${f(a[0] - 0.18 * kk)},${f(a[1])} ${f(a[0] + 0.18 * kk)},${f(a[1])} ${f(t[0])},${f(t[1])}" fill="#ff7a1a"/><rect x="${f(a[0] - 0.12 * kk)}" y="${f(a[1] - 0.4 * kk)}" width="${f(0.24 * kk)}" height="${f(0.08 * kk)}" fill="#fff"/>`); }
    // hek dwars voor de werken
    { const a = P(s, 0.3, 1.0, 10), b = P(s, 3.0, 0.6, 10), kk = k(10); s.add(`<rect x="${f(a[0])}" y="${f(a[1])}" width="${f(b[0] - a[0])}" height="${f(b[1] - a[1])}" fill="#fff" stroke="#d42020" stroke-width="2"/>`); for (let i = 0; i < 6; i++) { const x = a[0] + (b[0] - a[0]) * i / 6; s.add(`<rect x="${f(x)}" y="${f(a[1])}" width="${f((b[0] - a[0]) / 12)}" height="${f(b[1] - a[1])}" fill="#d42020"/>`); } for (const x of [a[0], b[0]]) s.add(`<rect x="${f(x - 0.04 * kk)}" y="${f(a[1])}" width="${f(0.08 * kk)}" height="${f(1.0 * kk)}" fill="#555"/>`); }
    // graafmachine
    { const a = P(s, 1.6, 0, 26), kk = k(26); s.add(`<rect x="${f(a[0] - 1.2 * kk)}" y="${f(a[1] - 2.2 * kk)}" width="${f(2.4 * kk)}" height="${f(1.6 * kk)}" fill="#f0b429" stroke="#333"/><path d="M ${f(a[0] + 1.0 * kk)} ${f(a[1] - 1.8 * kk)} L ${f(a[0] + 2.4 * kk)} ${f(a[1] - 3.6 * kk)} L ${f(a[0] + 3.2 * kk)} ${f(a[1] - 1.4 * kk)}" fill="none" stroke="#e0a020" stroke-width="${f(0.3 * kk)}"/>`); }
    for (const z of [30, 60, 95]) { boom(s, 9, z, 7); boom(s, -9, z + 10, 7); }
    licht(s, 3.8, 8.5, 'rood', { h: 2.6, paal: '#f0c020', rand: '#f0c020' });
    cockpit(s, { snelheid: 10 });
  });

// ---------- registratie ----------
const idx = REG.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-examen-situaties.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + " examenschema's (situaties) geschreven");
