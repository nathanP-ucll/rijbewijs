'use strict';
// Examenvragen thema borden en markeringen: realistische scènes vanuit de bestuurdersplaats.
// node scripts/schemas/examen-borden.js
// Schrijft site/img/schemas/schema-ex-borden-*.svg + data/schemas-extra-examen-borden.json
// Perspectief- en decorhelpers overgenomen uit examen-snelheid.js (niet gewijzigd daar).
const fs = require('fs');
const path = require('path');
const { Svg, esc, f, ROOT } = require('./lib');

const BORDEN = path.join(ROOT, 'site', 'img', 'borden');
const REG = [];
const W = 800, H = 500;

// ---------- perspectief ----------
// m = zijdelingse afstand in meter (0 = midden van je rijstrook, + = rechts), d = afstand vooruit in meter
const K = 220, HY = 200, VX = 400, D0 = 4;
const T = (d) => D0 / d;
const gy = (d) => HY + (H - HY) * T(d);
const P = (m, d, h = 0) => [VX + m * K * T(d), gy(d) - h * K * T(d)];
const pt = (p) => `${f(p[0])},${f(p[1])}`;
const DFAR = 400;

// ---------- borden ----------
const cache = {};
let bIdx = null;
function bordNaam(code) {
  if (!bIdx) { try { bIdx = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'borden-index.json'), 'utf8')); } catch (e) { bIdx = {}; } }
  const n = bIdx[code] && bIdx[code].naam_nl;
  return (n || 'verkeersbord').replace(/\s*\([^)]*\)\s*$/, '');
}
function bordData(code) {
  if (!cache[code]) {
    const p = path.join(BORDEN, code + '.svg');
    if (!fs.existsSync(p)) throw new Error('bord ontbreekt: ' + code);
    const raw = fs.readFileSync(p, 'utf8');
    const vb = (raw.match(/viewBox="([^"]+)"/) || [])[1];
    const r = vb ? vb.split(/\s+/).map(Number) : [0, 0, 1, 1];
    cache[code] = { uri: 'data:image/svg+xml;base64,' + Buffer.from(raw).toString('base64'), ratio: r[3] / r[2] };
  }
  return cache[code];
}
function img(s, code, cx, top, w) {
  const b = bordData(code);
  const h = w * b.ratio;
  s.borden.add(code);
  s.add(`<image href="${b.uri}" x="${f(cx - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" preserveAspectRatio="xMidYMid meet"><title>Verkeersbord: ${esc(bordNaam(code))}</title></image>`);
  return h;
}
// paal met borden. stack = [{code, w (meter)}] van boven naar onder; of {draw:(s,cx,top,wpx)=>hpx, w}
function paal(s, m, d, stack, o = {}) {
  const sc = K * T(d);
  const topH = o.h || 2.6; // hoogte bovenkant bord in meter
  const [x, yTop] = P(m, d, topH);
  const [, yGround] = P(m, d, 0);
  s.add(`<rect x="${f(x - Math.max(1.5, 0.04 * sc))}" y="${f(yTop)}" width="${f(Math.max(3, 0.08 * sc))}" height="${f(yGround - yTop)}" fill="#8d949e"/>`);
  let y = yTop;
  for (const it of stack) {
    const wpx = it.w * sc;
    const h = it.draw ? it.draw(s, x, y, wpx) : img(s, it.code, x, y, wpx);
    y += h + 0.04 * sc;
  }
}
// zonebord: wit paneel met bord en woord ZONE
function zoneBord(code) {
  return (s, cx, top, w) => {
    const h = w * 1.45;
    s.add(`<rect x="${f(cx - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" rx="${f(w * 0.06)}" fill="#fff" stroke="#1c2230" stroke-width="${f(Math.max(1, w * 0.03))}"/>`);
    s.add(`<text x="${f(cx)}" y="${f(top + w * 0.3)}" font-family="DIN, Arial Narrow, Arial, sans-serif" font-size="${f(w * 0.26)}" font-weight="700" fill="#1c2230" text-anchor="middle">ZONE</text>`);
    img(s, code, cx, top + w * 0.42, w * 0.88);
    return h;
  };
}

// ---------- decor ----------
function hemel(s, o) {
  const id = s.uid('sky');
  const kl = o.nacht ? ['#050a1c', '#1b2645'] : o.mist ? ['#c9cdd2', '#dfe2e5'] : o.regen ? ['#7d8690', '#aab1b8'] : ['#7fb6e8', '#d7ebf8'];
  s.defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${kl[0]}"/><stop offset="1" stop-color="${kl[1]}"/></linearGradient>`);
  s.rect(0, 0, W, HY + 1, `url(#${id})`);
  const grond = o.grond || (o.nacht ? '#1d2a1c' : o.mist ? '#a9b3a6' : '#7fae62');
  s.rect(0, HY, W, H - HY, grond);
  if (!o.nacht && !o.mist && !o.regen && !o.geenWolken) {
    s.add('<g fill="#fff" opacity="0.85"><ellipse cx="140" cy="70" rx="60" ry="16"/><ellipse cx="180" cy="60" rx="40" ry="16"/><ellipse cx="610" cy="95" rx="70" ry="14"/><ellipse cx="650" cy="86" rx="38" ry="13"/></g>');
  }
  if (o.nacht) s.add('<g fill="#fff" opacity="0.7"><circle cx="90" cy="40" r="1.4"/><circle cx="260" cy="70" r="1.2"/><circle cx="520" cy="30" r="1.5"/><circle cx="700" cy="60" r="1.2"/><circle cx="380" cy="50" r="1"/></g>');
}
function grondvlak(s, m1, m2, d1, d2, fill, extra = '') {
  s.add(`<polygon points="${pt(P(m1, d1))} ${pt(P(m2, d1))} ${pt(P(m2, d2))} ${pt(P(m1, d2))}" fill="${fill}" ${extra}/>`);
}
// lijn in lengterichting: m, van d1 tot d2, breedte bm (meter); dash = [lengte, gat] in meter
function langslijn(s, m, d1, d2, bm = 0.12, dash = null, kleur = '#fff') {
  if (!dash) return grondvlak(s, m - bm / 2, m + bm / 2, d1, d2, kleur);
  let pts = '';
  for (let d = d1; d < d2; d += dash[0] + dash[1]) {
    const e = Math.min(d + dash[0], d2);
    pts += `<polygon points="${pt(P(m - bm / 2, d))} ${pt(P(m + bm / 2, d))} ${pt(P(m + bm / 2, e))} ${pt(P(m - bm / 2, e))}" fill="${kleur}"/>`;
  }
  s.add(pts);
}
function weg(s, links, rechts, o = {}) {
  grondvlak(s, links, rechts, D0 * 0.95, DFAR, o.kleur || (o.nacht ? '#26292f' : '#555a62'));
}
function stoep(s, m1, m2, d1 = D0 * 0.95, d2 = DFAR, kleur = '#b9b8b2') { grondvlak(s, m1, m2, d1, d2, kleur); }
// gevels langs de weg (vlak evenwijdig met de rijrichting)
function gevels(s, m, d1, d2, o = {}) {
  const kleuren = o.kleuren || ['#b4704f', '#d8c7a8', '#9c5a43', '#e3d9c6', '#8f6e5a', '#c98d62'];
  let d = d1, i = o.start || 0;
  while (d < d2) {
    const len = o.len || 9, hgt = (o.hoog || 7) + ((i * 37) % 3);
    const e = Math.min(d + len, d2);
    const a = P(m, d), b = P(m, e), c = P(m, e, hgt), dd = P(m, d, hgt);
    s.add(`<polygon points="${pt(a)} ${pt(b)} ${pt(c)} ${pt(dd)}" fill="${o.nacht ? '#2b2b33' : kleuren[i % kleuren.length]}" stroke="#3a3030" stroke-width="0.6"/>`);
    // dak
    // ramen
    for (const hh of [1.2, 4.2]) {
      for (const fr of [0.2, 0.6]) {
        const wd1 = d + (e - d) * fr, wd2 = d + (e - d) * (fr + 0.22);
        const q = [P(m, wd1, hh), P(m, wd2, hh), P(m, wd2, hh + 1.5), P(m, wd1, hh + 1.5)];
        const lit = o.nacht && ((i + fr * 10 + hh) % 3 < 1.2);
        s.add(`<polygon points="${q.map(pt).join(' ')}" fill="${lit ? '#ffd772' : o.nacht ? '#14161d' : '#cfe1ee'}" stroke="#ffffff" stroke-width="0.5" opacity="0.95"/>`);
      }
    }
    d = e + (o.gap || 0.4); i++;
  }
}
function boom(s, m, d, o = {}) {
  const sc = K * T(d);
  const [x, y] = P(m, d);
  const kleur = o.nacht ? '#0f1a10' : o.mist ? '#9aa69a' : (o.kale ? 'none' : '#3f7a38');
  s.add(`<rect x="${f(x - 0.15 * sc)}" y="${f(y - 3 * sc)}" width="${f(0.3 * sc)}" height="${f(3 * sc)}" fill="${o.nacht ? '#141414' : '#5a4232'}"/>`);
  s.add(`<ellipse cx="${f(x)}" cy="${f(y - 4.2 * sc)}" rx="${f(2 * sc)}" ry="${f(2.2 * sc)}" fill="${kleur}" ${o.mist ? 'opacity="0.6"' : ''}/>`);
}
function lantaarn(s, m, d, o = {}) {
  const sc = K * T(d);
  const [x, y] = P(m, d);
  const top = y - 7 * sc;
  s.add(`<rect x="${f(x - 0.06 * sc)}" y="${f(top)}" width="${f(0.12 * sc)}" height="${f(7 * sc)}" fill="#6b717a"/>`);
  const dir = m > 0 ? -1 : 1;
  s.add(`<line x1="${f(x)}" y1="${f(top)}" x2="${f(x + dir * 1.2 * sc)}" y2="${f(top)}" stroke="#6b717a" stroke-width="${f(0.1 * sc)}"/>`);
  s.add(`<ellipse cx="${f(x + dir * 1.2 * sc)}" cy="${f(top + 0.1 * sc)}" rx="${f(0.35 * sc)}" ry="${f(0.12 * sc)}" fill="${o.nacht ? '#fff2b0' : '#d0d4da'}"/>`);
  if (o.nacht) s.add(`<ellipse cx="${f(x + dir * 1.2 * sc)}" cy="${f(top + 0.4 * sc)}" rx="${f(1.2 * sc)}" ry="${f(0.6 * sc)}" fill="#fff2b0" opacity="0.18"/>`);
}
// vangrail langs de weg
function vangrail(s, m, d1, d2, onder = 0.45) {
  const a = P(m, d1, 0.75), b = P(m, d2, 0.75), c = P(m, d2, onder), dd = P(m, d1, onder);
  s.add(`<polygon points="${pt(a)} ${pt(b)} ${pt(c)} ${pt(dd)}" fill="#c3c8cf" stroke="#8b929b" stroke-width="0.6"/>`);
  for (let d = d1; d < d2; d += 4) {
    const p1 = P(m, d, 0), p2 = P(m, d, 0.75);
    s.add(`<line x1="${f(p1[0])}" y1="${f(p1[1])}" x2="${f(p2[0])}" y2="${f(p2[1])}" stroke="#7e858e" stroke-width="${f(Math.max(0.6, 0.08 * K * T(d)))}"/>`);
  }
}
// zijstraat die de weg kruist tussen d1 en d2 (gaat naar links en/of rechts tot de rand)
function zijstraat(s, d1, d2, o = {}) {
  const kl = o.kleur || '#555a62';
  if (o.links !== false) grondvlak(s, -60, o.lm || -5.3, d1, d2, kl);
  if (o.rechts !== false) grondvlak(s, o.rm || 1.8, 60, d1, d2, kl);
}
// auto van achteren
function autoAchter(s, m, d, kleur = '#3d5a80', o = {}) {
  const sc = K * T(d);
  const [x, y] = P(m, d);
  const w = 1.8 * sc, h = 1.4 * sc;
  let g = `<g>`;
  g += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w * 0.55)}" ry="${f(0.12 * sc)}" fill="#000" opacity="0.35"/>`;
  g += `<rect x="${f(x - w / 2)}" y="${f(y - h)}" width="${f(w)}" height="${f(h * 0.62)}" rx="${f(0.12 * sc)}" fill="${kleur}"/>`;
  g += `<path d="M${f(x - w * 0.42)} ${f(y - h * 0.62 - 0.02 * sc)} L${f(x - w * 0.32)} ${f(y - h * 1.02)} L${f(x + w * 0.32)} ${f(y - h * 1.02)} L${f(x + w * 0.42)} ${f(y - h * 0.62 - 0.02 * sc)} Z" fill="${kleur}"/>`;
  g += `<path d="M${f(x - w * 0.36)} ${f(y - h * 0.66)} L${f(x - w * 0.28)} ${f(y - h * 0.96)} L${f(x + w * 0.28)} ${f(y - h * 0.96)} L${f(x + w * 0.36)} ${f(y - h * 0.66)} Z" fill="#26313d"/>`;
  const lc = o.rem ? '#ff2020' : '#b3161b';
  g += `<rect x="${f(x - w * 0.47)}" y="${f(y - h * 0.58)}" width="${f(w * 0.18)}" height="${f(h * 0.1)}" fill="${lc}"/><rect x="${f(x + w * 0.29)}" y="${f(y - h * 0.58)}" width="${f(w * 0.18)}" height="${f(h * 0.1)}" fill="${lc}"/>`;
  if (o.gloed) g += `<circle cx="${f(x - w * 0.38)}" cy="${f(y - h * 0.53)}" r="${f(w * 0.25)}" fill="#ff3030" opacity="0.35"/><circle cx="${f(x + w * 0.38)}" cy="${f(y - h * 0.53)}" r="${f(w * 0.25)}" fill="#ff3030" opacity="0.35"/>`;
  g += `<rect x="${f(x - w * 0.12)}" y="${f(y - h * 0.4)}" width="${f(w * 0.24)}" height="${f(h * 0.09)}" fill="#f4f4f4"/>`;
  g += `<rect x="${f(x - w * 0.48)}" y="${f(y - h * 0.16)}" width="${f(w * 0.96)}" height="${f(h * 0.1)}" fill="#22262c"/>`;
  g += `<rect x="${f(x - w * 0.46)}" y="${f(y - h * 0.08)}" width="${f(w * 0.16)}" height="${f(h * 0.1)}" fill="#111"/><rect x="${f(x + w * 0.3)}" y="${f(y - h * 0.08)}" width="${f(w * 0.16)}" height="${f(h * 0.1)}" fill="#111"/>`;
  g += '</g>';
  s.add(g);
}
// tegenligger (voorkant)
function autoVoor(s, m, d, kleur = '#c0c4ca', o = {}) {
  const sc = K * T(d);
  const [x, y] = P(m, d);
  const w = 1.8 * sc, h = 1.4 * sc;
  let g = `<rect x="${f(x - w / 2)}" y="${f(y - h * 0.62)}" width="${f(w)}" height="${f(h * 0.55)}" rx="${f(0.1 * sc)}" fill="${kleur}"/>`;
  g += `<path d="M${f(x - w * 0.42)} ${f(y - h * 0.6)} L${f(x - w * 0.3)} ${f(y - h)} L${f(x + w * 0.3)} ${f(y - h)} L${f(x + w * 0.42)} ${f(y - h * 0.6)} Z" fill="#2c3a48"/>`;
  g += `<rect x="${f(x - w * 0.45)}" y="${f(y - h * 0.5)}" width="${f(w * 0.2)}" height="${f(h * 0.1)}" fill="#fff8d0"/><rect x="${f(x + w * 0.25)}" y="${f(y - h * 0.5)}" width="${f(w * 0.2)}" height="${f(h * 0.1)}" fill="#fff8d0"/>`;
  if (o.lichten) g += `<circle cx="${f(x - w * 0.35)}" cy="${f(y - h * 0.45)}" r="${f(w * 0.3)}" fill="#fff6c8" opacity="0.4"/><circle cx="${f(x + w * 0.35)}" cy="${f(y - h * 0.45)}" r="${f(w * 0.3)}" fill="#fff6c8" opacity="0.4"/>`;
  g += `<rect x="${f(x - w * 0.46)}" y="${f(y - h * 0.08)}" width="${f(w * 0.16)}" height="${f(h * 0.1)}" fill="#111"/><rect x="${f(x + w * 0.3)}" y="${f(y - h * 0.08)}" width="${f(w * 0.16)}" height="${f(h * 0.1)}" fill="#111"/>`;
  s.add(g);
}
function bestelwagen(s, m, d) {
  const sc = K * T(d);
  const [x, y] = P(m, d);
  const w = 2.0 * sc, h = 2.4 * sc;
  s.add(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w * 0.55)}" ry="${f(0.12 * sc)}" fill="#000" opacity="0.35"/>`);
  s.add(`<rect x="${f(x - w / 2)}" y="${f(y - h)}" width="${f(w)}" height="${f(h * 0.92)}" rx="${f(0.1 * sc)}" fill="#eef0f2" stroke="#9aa1a9" stroke-width="1"/>`);
  s.add(`<line x1="${f(x)}" y1="${f(y - h)}" x2="${f(x)}" y2="${f(y - h * 0.12)}" stroke="#9aa1a9" stroke-width="1.2"/>`);
  s.add(`<rect x="${f(x - w * 0.48)}" y="${f(y - h * 0.4)}" width="${f(w * 0.1)}" height="${f(h * 0.12)}" fill="#b3161b"/><rect x="${f(x + w * 0.38)}" y="${f(y - h * 0.4)}" width="${f(w * 0.1)}" height="${f(h * 0.12)}" fill="#b3161b"/>`);
  s.add(`<rect x="${f(x - w * 0.5)}" y="${f(y - h * 0.12)}" width="${f(w)}" height="${f(h * 0.07)}" fill="#22262c"/>`);
  s.add(`<rect x="${f(x - w * 0.45)}" y="${f(y - h * 0.06)}" width="${f(w * 0.16)}" height="${f(h * 0.07)}" fill="#111"/><rect x="${f(x + w * 0.29)}" y="${f(y - h * 0.06)}" width="${f(w * 0.16)}" height="${f(h * 0.07)}" fill="#111"/>`);
}
function vrachtwagen(s, m, d, o = {}) {
  const sc = K * T(d);
  const [x, y] = P(m, d);
  const w = 2.5 * sc, h = 3.8 * sc;
  s.add(`<rect x="${f(x - w / 2)}" y="${f(y - h)}" width="${f(w)}" height="${f(h * 0.9)}" fill="${o.mist ? '#b9bec4' : '#e6e8ea'}" stroke="#8d949c" stroke-width="1"/>`);
  s.add(`<rect x="${f(x - w * 0.48)}" y="${f(y - h * 0.18)}" width="${f(w * 0.12)}" height="${f(h * 0.06)}" fill="#c01818"/><rect x="${f(x + w * 0.36)}" y="${f(y - h * 0.18)}" width="${f(w * 0.12)}" height="${f(h * 0.06)}" fill="#c01818"/>`);
  s.add(`<rect x="${f(x - w * 0.5)}" y="${f(y - h * 0.1)}" width="${f(w)}" height="${f(h * 0.05)}" fill="#222"/>`);
  s.add(`<rect x="${f(x - w * 0.44)}" y="${f(y - h * 0.06)}" width="${f(w * 0.3)}" height="${f(h * 0.06)}" fill="#111"/><rect x="${f(x + w * 0.14)}" y="${f(y - h * 0.06)}" width="${f(w * 0.3)}" height="${f(h * 0.06)}" fill="#111"/>`);
  if (o.spray) s.add(`<ellipse cx="${f(x)}" cy="${f(y - 0.3 * sc)}" rx="${f(w * 0.9)}" ry="${f(0.7 * sc)}" fill="#e8ecef" opacity="0.55"/>`);
}
function tractor(s, m, d) {
  const sc = K * T(d);
  const [x, y] = P(m, d);
  s.add(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(1.3 * sc)}" ry="${f(0.12 * sc)}" fill="#000" opacity="0.35"/>`);
  // achterwielen
  s.add(`<rect x="${f(x - 1.15 * sc)}" y="${f(y - 1.6 * sc)}" width="${f(0.55 * sc)}" height="${f(1.6 * sc)}" rx="${f(0.2 * sc)}" fill="#1b1b1b"/><rect x="${f(x + 0.6 * sc)}" y="${f(y - 1.6 * sc)}" width="${f(0.55 * sc)}" height="${f(1.6 * sc)}" rx="${f(0.2 * sc)}" fill="#1b1b1b"/>`);
  s.add(`<rect x="${f(x - 0.6 * sc)}" y="${f(y - 1.4 * sc)}" width="${f(1.2 * sc)}" height="${f(0.9 * sc)}" fill="#2f8a3a"/>`);
  // cabine
  s.add(`<rect x="${f(x - 0.65 * sc)}" y="${f(y - 2.9 * sc)}" width="${f(1.3 * sc)}" height="${f(1.5 * sc)}" fill="#9cc3da" stroke="#2f8a3a" stroke-width="${f(0.08 * sc)}"/>`);
  s.add(`<rect x="${f(x - 0.75 * sc)}" y="${f(y - 3.0 * sc)}" width="${f(1.5 * sc)}" height="${f(0.15 * sc)}" fill="#2f8a3a"/>`);
  s.add(`<circle cx="${f(x - 0.2 * sc)}" cy="${f(y - 2.25 * sc)}" r="${f(0.22 * sc)}" fill="#6b4b3a"/>`);
  s.add(`<rect x="${f(x - 0.45 * sc)}" y="${f(y - 0.75 * sc)}" width="${f(0.9 * sc)}" height="${f(0.12 * sc)}" fill="#cc2222"/>`);
  s.add(`<polygon points="${f(x + 0.85 * sc)},${f(y - 3.25 * sc)} ${f(x + 0.95 * sc)},${f(y - 3.05 * sc)} ${f(x + 0.75 * sc)},${f(y - 3.05 * sc)}" fill="#ff9d00"/>`);
}
// tweewieler van achteren (berijder altijd van achteren gezien: geen gezicht). soort = fiets | moto | brom
// o.helm = helmkleur voor een fietser (anders haar), o.broek = kleur broek
function tweewieler(s, m, d, soort = 'fiets', kleur = '#c0392b', o = {}) {
  const sc = K * T(d);
  const [x, y] = P(m, d);
  const X = (dx) => f(x + dx * sc), Y = (h) => f(y - h * sc), L = (v) => f(v * sc);
  const lijn = (a, b, c, e, kl, w) => s.add(`<line x1="${X(a)}" y1="${Y(b)}" x2="${X(c)}" y2="${Y(e)}" stroke="${kl}" stroke-width="${L(w)}" stroke-linecap="round"/>`);
  const broek = o.broek || '#2b3a55';
  if (soort === 'moto') {
    s.add(`<ellipse cx="${X(0)}" cy="${Y(0)}" rx="${L(0.5)}" ry="${L(0.07)}" fill="#000" opacity="0.3"/>`);
    // motorblok en kuip achter het wiel
    s.add(`<rect x="${X(-0.3)}" y="${Y(0.62)}" width="${L(0.6)}" height="${L(0.3)}" rx="${L(0.06)}" fill="#3a3f46"/>`);
    // uitlaat rechts
    s.add(`<path d="M${X(0.16)} ${Y(0.26)} L${X(0.38)} ${Y(0.3)} L${X(0.38)} ${Y(0.47)} L${X(0.18)} ${Y(0.5)} Z" fill="#b9bec5" stroke="#6d737b" stroke-width="${L(0.015)}"/>`);
    s.add(`<ellipse cx="${X(0.38)}" cy="${Y(0.385)}" rx="${L(0.025)}" ry="${L(0.085)}" fill="#2a2d31"/>`);
    // breed achterwiel
    s.add(`<rect x="${X(-0.1)}" y="${Y(0.62)}" width="${L(0.2)}" height="${L(0.62)}" rx="${L(0.07)}" fill="#121212"/>`);
    // nummerplaat (wit met rode tekens, onleesbaar klein)
    s.add(`<rect x="${X(-0.13)}" y="${Y(0.7)}" width="${L(0.26)}" height="${L(0.15)}" rx="${L(0.015)}" fill="#fbfbfb" stroke="#c62828" stroke-width="${L(0.012)}"/>`);
    for (const k of [-0.08, -0.02, 0.04]) s.add(`<rect x="${X(k)}" y="${Y(0.66)}" width="${L(0.04)}" height="${L(0.07)}" fill="#c62828"/>`);
    // achterlicht en zadelkuip
    s.add(`<rect x="${X(-0.11)}" y="${Y(0.8)}" width="${L(0.22)}" height="${L(0.08)}" rx="${L(0.03)}" fill="#e01b1b"/>`);
    s.add(`<path d="M${X(-0.2)} ${Y(0.8)} L${X(-0.16)} ${Y(1.0)} L${X(0.16)} ${Y(1.0)} L${X(0.2)} ${Y(0.8)} Z" fill="#30343a"/>`);
    // benen naar de voetsteunen
    lijn(-0.17, 1.0, -0.34, 0.82, '#1d1d22', 0.13); lijn(-0.34, 0.82, -0.3, 0.5, '#1d1d22', 0.12);
    lijn(0.17, 1.0, 0.34, 0.82, '#1d1d22', 0.13); lijn(0.34, 0.82, 0.3, 0.5, '#1d1d22', 0.12);
    s.add(`<rect x="${X(-0.36)}" y="${Y(0.52)}" width="${L(0.11)}" height="${L(0.07)}" fill="#111"/><rect x="${X(0.25)}" y="${Y(0.52)}" width="${L(0.11)}" height="${L(0.07)}" fill="#111"/>`);
    // spiegels
    lijn(-0.42, 1.18, -0.52, 1.36, '#222', 0.025); lijn(0.42, 1.18, 0.52, 1.36, '#222', 0.025);
    s.add(`<ellipse cx="${X(-0.54)}" cy="${Y(1.39)}" rx="${L(0.075)}" ry="${L(0.045)}" fill="#151515"/><ellipse cx="${X(0.54)}" cy="${Y(1.39)}" rx="${L(0.075)}" ry="${L(0.045)}" fill="#151515"/>`);
    // romp voorovergebogen in leren jas
    s.add(`<path d="M${X(-0.24)} ${Y(0.98)} L${X(-0.28)} ${Y(1.4)} Q${X(0)} ${Y(1.47)} ${X(0.28)} ${Y(1.4)} L${X(0.24)} ${Y(0.98)} Z" fill="${kleur}"/>`);
    s.add(`<path d="M${X(-0.06)} ${Y(1.0)} L${X(-0.06)} ${Y(1.42)} M${X(0.06)} ${Y(1.0)} L${X(0.06)} ${Y(1.42)}" stroke="#ffffff" stroke-opacity="0.25" stroke-width="${L(0.02)}"/>`);
    lijn(-0.25, 1.36, -0.43, 1.2, kleur, 0.1); lijn(0.25, 1.36, 0.43, 1.2, kleur, 0.1);
    s.add(`<circle cx="${X(-0.44)}" cy="${Y(1.19)}" r="${L(0.05)}" fill="#111"/><circle cx="${X(0.44)}" cy="${Y(1.19)}" r="${L(0.05)}" fill="#111"/>`);
    // helm (achterkant), laag door de houding
    s.add(`<circle cx="${X(0)}" cy="${Y(1.56)}" r="${L(0.165)}" fill="#111"/><ellipse cx="${X(-0.06)}" cy="${Y(1.63)}" rx="${L(0.05)}" ry="${L(0.03)}" fill="#fff" opacity="0.35"/>`);
    return;
  }
  if (soort === 'brom') {
    s.add(`<ellipse cx="${X(0)}" cy="${Y(0)}" rx="${L(0.42)}" ry="${L(0.07)}" fill="#000" opacity="0.3"/>`);
    s.add(`<rect x="${X(-0.07)}" y="${Y(0.4)}" width="${L(0.14)}" height="${L(0.4)}" rx="${L(0.05)}" fill="#121212"/>`);
    // voetplank en brede achterkant van de scooter
    s.add(`<rect x="${X(-0.3)}" y="${Y(0.42)}" width="${L(0.6)}" height="${L(0.08)}" fill="#2a2d31"/>`);
    s.add(`<path d="M${X(-0.22)} ${Y(0.38)} Q${X(-0.28)} ${Y(0.7)} ${X(-0.2)} ${Y(0.9)} L${X(0.2)} ${Y(0.9)} Q${X(0.28)} ${Y(0.7)} ${X(0.22)} ${Y(0.38)} Z" fill="${o.kleurBrom || '#e9e9e9'}" stroke="#9aa0a7" stroke-width="${L(0.012)}"/>`);
    s.add(`<rect x="${X(-0.12)}" y="${Y(0.74)}" width="${L(0.24)}" height="${L(0.07)}" rx="${L(0.03)}" fill="#e01b1b"/>`);
    s.add(`<rect x="${X(-0.1)}" y="${Y(0.6)}" width="${L(0.2)}" height="${L(0.11)}" fill="#fbfbfb" stroke="#c62828" stroke-width="${L(0.012)}"/>`);
    lijn(-0.15, 0.95, -0.27, 0.5, broek, 0.11); lijn(0.15, 0.95, 0.27, 0.5, broek, 0.11);
    s.add(`<path d="M${X(-0.24)} ${Y(0.92)} L${X(-0.2)} ${Y(1.5)} L${X(0.2)} ${Y(1.5)} L${X(0.24)} ${Y(0.92)} Z" fill="${kleur}"/>`);
    lijn(-0.2, 1.42, -0.38, 1.15, kleur, 0.1); lijn(0.2, 1.42, 0.38, 1.15, kleur, 0.1);
    s.add(`<circle cx="${X(0)}" cy="${Y(1.66)}" r="${L(0.165)}" fill="#f2f2f2" stroke="#b5bac0" stroke-width="${L(0.015)}"/>`);
    return;
  }
  // fiets
  s.add(`<ellipse cx="${X(0)}" cy="${Y(0)}" rx="${L(0.35)}" ry="${L(0.06)}" fill="#000" opacity="0.3"/>`);
  s.add(`<rect x="${X(-0.03)}" y="${Y(0.7)}" width="${L(0.06)}" height="${L(0.7)}" fill="#111"/>`);
  // spatbord met rode reflector en achterlicht
  s.add(`<rect x="${X(-0.05)}" y="${Y(0.78)}" width="${L(0.1)}" height="${L(0.26)}" rx="${L(0.03)}" fill="#3b3f45"/>`);
  s.add(`<rect x="${X(-0.045)}" y="${Y(0.7)}" width="${L(0.09)}" height="${L(0.08)}" fill="#e01b1b"/>`);
  s.add(`<rect x="${X(-0.09)}" y="${Y(0.9)}" width="${L(0.18)}" height="${L(0.06)}" fill="#e01b1b"/>`);
  // benen
  lijn(-0.12, 0.95, -0.13, 0.4, broek, 0.1); lijn(0.12, 0.95, 0.13, 0.52, broek, 0.1);
  // romp en armen (rug)
  s.add(`<path d="M${X(-0.25)} ${Y(0.95)} L${X(-0.2)} ${Y(1.6)} L${X(0.2)} ${Y(1.6)} L${X(0.25)} ${Y(0.95)} Z" fill="${kleur}"/>`);
  lijn(-0.2, 1.5, -0.36, 1.2, kleur, 0.1); lijn(0.2, 1.5, 0.36, 1.2, kleur, 0.1);
  // achterhoofd: haar of fietshelm, geen gezicht
  if (o.helm) {
    s.add(`<path d="M${X(-0.17)} ${Y(1.72)} Q${X(-0.17)} ${Y(1.95)} ${X(0)} ${Y(1.95)} Q${X(0.17)} ${Y(1.95)} ${X(0.17)} ${Y(1.72)} Z" fill="${o.helm}"/>`);
    s.add(`<rect x="${X(-0.13)}" y="${Y(1.74)}" width="${L(0.26)}" height="${L(0.1)}" fill="#5a3b28"/>`);
    s.add(`<rect x="${X(-0.03)}" y="${Y(1.93)}" width="${L(0.06)}" height="${L(0.2)}" fill="#ffffff" opacity="0.5"/>`);
  } else {
    s.add(`<circle cx="${X(0)}" cy="${Y(1.76)}" r="${L(0.155)}" fill="${o.haar || '#5a3b28'}"/>`);
  }
}
// geparkeerde scooter (bromfiets) in zijaanzicht, dwars op de weg: neus naar links. m = midden van de scooter
function scooterZij(s, m, d, kleur = '#2f6fd6') {
  const sc = K * T(d);
  const [x, y] = P(m, d);
  const X = (dx) => f(x + dx * sc), Y = (h) => f(y - h * sc), L = (v) => f(v * sc);
  const pth = (pts, fill, extra = '') => s.add(`<path d="${pts}" fill="${fill}" ${extra}/>`);
  s.add(`<ellipse cx="${X(0)}" cy="${Y(0)}" rx="${L(0.95)}" ry="${L(0.07)}" fill="#000" opacity="0.3"/>`);
  // motorblok, uitlaat en zijstandaard
  s.add(`<rect x="${X(0.12)}" y="${Y(0.42)}" width="${L(0.5)}" height="${L(0.24)}" rx="${L(0.05)}" fill="#4a4f56"/>`);
  pth(`M${X(0.3)} ${Y(0.2)} L${X(0.84)} ${Y(0.26)} L${X(0.84)} ${Y(0.35)} L${X(0.3)} ${Y(0.3)} Z`, '#9da3aa', `stroke="#61666d" stroke-width="${L(0.01)}"`);
  s.add(`<line x1="${X(0.05)}" y1="${Y(0.3)}" x2="${X(-0.08)}" y2="${Y(0.01)}" stroke="#222" stroke-width="${L(0.03)}"/>`);
  // wielen
  for (const wx of [-0.64, 0.6]) {
    s.add(`<circle cx="${X(wx)}" cy="${Y(0.23)}" r="${L(0.23)}" fill="#141414"/><circle cx="${X(wx)}" cy="${Y(0.23)}" r="${L(0.11)}" fill="#a7adb4"/><circle cx="${X(wx)}" cy="${Y(0.23)}" r="${L(0.03)}" fill="#555"/>`);
  }
  // voorspatbord
  pth(`M${X(-0.9)} ${Y(0.3)} Q${X(-0.88)} ${Y(0.52)} ${X(-0.64)} ${Y(0.53)} Q${X(-0.42)} ${Y(0.52)} ${X(-0.4)} ${Y(0.36)} L${X(-0.46)} ${Y(0.36)} Q${X(-0.5)} ${Y(0.47)} ${X(-0.64)} ${Y(0.47)} Q${X(-0.8)} ${Y(0.46)} ${X(-0.84)} ${Y(0.3)} Z`, kleur);
  // voetplank
  s.add(`<rect x="${X(-0.4)}" y="${Y(0.4)}" width="${L(0.55)}" height="${L(0.1)}" rx="${L(0.03)}" fill="${kleur}"/>`);
  s.add(`<rect x="${X(-0.36)}" y="${Y(0.42)}" width="${L(0.47)}" height="${L(0.025)}" fill="#2a2d31"/>`);
  // beenschild en voorkant
  pth(`M${X(-0.3)} ${Y(0.42)} L${X(-0.4)} ${Y(1.02)} Q${X(-0.6)} ${Y(1.0)} ${X(-0.72)} ${Y(0.66)} L${X(-0.6)} ${Y(0.56)} Q${X(-0.46)} ${Y(0.56)} ${X(-0.42)} ${Y(0.42)} Z`, kleur);
  // stuurkolom, stuur, koplamp en spiegel
  s.add(`<line x1="${X(-0.44)}" y1="${Y(1.0)}" x2="${X(-0.5)}" y2="${Y(1.16)}" stroke="#2a2d31" stroke-width="${L(0.06)}"/>`);
  pth(`M${X(-0.62)} ${Y(1.12)} L${X(-0.38)} ${Y(1.12)} L${X(-0.36)} ${Y(1.2)} L${X(-0.6)} ${Y(1.22)} Z`, kleur);
  s.add(`<ellipse cx="${X(-0.62)}" cy="${Y(1.16)}" rx="${L(0.04)}" ry="${L(0.04)}" fill="#fff6c8" stroke="#888" stroke-width="${L(0.01)}"/>`);
  s.add(`<line x1="${X(-0.4)}" y1="${Y(1.2)}" x2="${X(-0.34)}" y2="${Y(1.42)}" stroke="#222" stroke-width="${L(0.02)}"/><ellipse cx="${X(-0.33)}" cy="${Y(1.45)}" rx="${L(0.05)}" ry="${L(0.035)}" fill="#151515"/>`);
  s.add(`<line x1="${X(-0.38)}" y1="${Y(1.17)}" x2="${X(-0.28)}" y2="${Y(1.15)}" stroke="#111" stroke-width="${L(0.04)}" stroke-linecap="round"/>`);
  // achterkant met zitbank
  pth(`M${X(0.08)} ${Y(0.42)} L${X(0.06)} ${Y(0.8)} L${X(0.88)} ${Y(0.86)} Q${X(0.99)} ${Y(0.8)} ${X(0.95)} ${Y(0.64)} L${X(0.8)} ${Y(0.5)} L${X(0.36)} ${Y(0.47)} Z`, kleur);
  pth(`M${X(0.0)} ${Y(0.8)} Q${X(0.04)} ${Y(0.94)} ${X(0.26)} ${Y(0.94)} L${X(0.8)} ${Y(0.92)} Q${X(0.9)} ${Y(0.9)} ${X(0.88)} ${Y(0.86)} L${X(0.06)} ${Y(0.8)} Z`, '#18191c');
  // achterlicht en nummerplaatje (onleesbaar)
  s.add(`<rect x="${X(0.9)}" y="${Y(0.76)}" width="${L(0.07)}" height="${L(0.07)}" fill="#e01b1b"/>`);
  pth(`M${X(0.9)} ${Y(0.66)} L${X(1.0)} ${Y(0.64)} L${X(1.0)} ${Y(0.5)} L${X(0.9)} ${Y(0.52)} Z`, '#fbfbfb', `stroke="#c62828" stroke-width="${L(0.012)}"`);
  // glans
  s.add(`<path d="M${X(0.2)} ${Y(0.74)} L${X(0.75)} ${Y(0.79)}" stroke="#fff" stroke-opacity="0.35" stroke-width="${L(0.03)}"/>`);
}
function voetganger(s, m, d, kleur = '#3b5ba5', o = {}) {
  const sc = K * T(d);
  const [x, y] = P(m, d);
  const k = o.kind ? 0.65 : 1;
  s.add(`<rect x="${f(x - 0.2 * sc * k)}" y="${f(y - 1.4 * sc * k)}" width="${f(0.4 * sc * k)}" height="${f(0.6 * sc * k)}" rx="${f(0.08 * sc)}" fill="${kleur}"/>`);
  s.add(`<line x1="${f(x - 0.1 * sc * k)}" y1="${f(y - 0.8 * sc * k)}" x2="${f(x - 0.14 * sc * k)}" y2="${f(y)}" stroke="#2a2a33" stroke-width="${f(0.12 * sc * k)}"/><line x1="${f(x + 0.1 * sc * k)}" y1="${f(y - 0.8 * sc * k)}" x2="${f(x + 0.16 * sc * k)}" y2="${f(y)}" stroke="#2a2a33" stroke-width="${f(0.12 * sc * k)}"/>`);
  s.add(`<circle cx="${f(x)}" cy="${f(y - 1.58 * sc * k)}" r="${f(0.15 * sc * k)}" fill="#e7b48f"/>`);
}
function kegel(s, m, d) {
  const sc = K * T(d);
  const [x, y] = P(m, d);
  s.add(`<polygon points="${f(x - 0.2 * sc)},${f(y)} ${f(x + 0.2 * sc)},${f(y)} ${f(x + 0.05 * sc)},${f(y - 0.75 * sc)} ${f(x - 0.05 * sc)},${f(y - 0.75 * sc)}" fill="#f26b1d"/><rect x="${f(x - 0.12 * sc)}" y="${f(y - 0.45 * sc)}" width="${f(0.24 * sc)}" height="${f(0.12 * sc)}" fill="#fff"/>`);
}
// mist / regen / nacht overlays (voor het dashboard)
function mist(s, dicht = 0.9) {
  const id = s.uid('fog');
  s.defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe2e5" stop-opacity="${dicht}"/><stop offset="0.5" stop-color="#dfe2e5" stop-opacity="${dicht}"/><stop offset="0.72" stop-color="#dfe2e5" stop-opacity="${dicht * 0.6}"/><stop offset="1" stop-color="#dfe2e5" stop-opacity="0.15"/></linearGradient>`);
  s.rect(0, 0, W, H, `url(#${id})`);
}
function regen(s) {
  let r = '<g stroke="#e6edf3" stroke-width="1.3" opacity="0.55">';
  for (let i = 0; i < 170; i++) {
    const x = (i * 97) % W, y = (i * 53) % 430;
    r += `<line x1="${x}" y1="${y}" x2="${x - 6}" y2="${y + 22}"/>`;
  }
  r += '</g><g fill="#ffffff" opacity="0.35">';
  for (let i = 0; i < 40; i++) r += `<circle cx="${(i * 131) % W}" cy="${(i * 71) % 420 + 10}" r="${2 + (i % 3)}"/>`;
  s.add(r + '</g>');
}
function koplampen(s) {
  const id = s.uid('kl');
  s.defs.push(`<radialGradient id="${id}" cx="0.5" cy="0.7" r="0.6"><stop offset="0" stop-color="#fff6c8" stop-opacity="0.32"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></radialGradient>`);
  const [x1, y1] = P(0, 9); s.add(`<ellipse cx="${f(x1)}" cy="${f(y1 + 20)}" rx="300" ry="110" fill="url(#${id})"/>`);
}
// dashboard + motorkap. gps = {pijl:'L'|'R'|'S', tekst, snel}
function dashboard(s, o = {}) {
  const dk = o.nacht ? '#0c0d10' : '#1f232a';
  s.add(`<path d="M0 ${H} L0 452 Q400 418 800 452 L800 ${H} Z" fill="${o.nacht ? '#15171c' : '#4a5260'}"/>`); // motorkap
  s.add(`<path d="M0 ${H} L0 470 Q400 446 800 470 L800 ${H} Z" fill="${dk}"/>`);
  // stuur (links: Belgische auto)
  s.add(`<path d="M95 ${H} Q100 452 225 448 Q350 452 355 ${H}" fill="none" stroke="#0b0c0f" stroke-width="16"/>`);
  if (o.ruitenwisser) s.add(`<line x1="150" y1="452" x2="470" y2="250" stroke="#101215" stroke-width="7" stroke-linecap="round"/><line x1="470" y1="452" x2="760" y2="300" stroke="#101215" stroke-width="6" stroke-linecap="round"/>`);
  if (o.gps) gpsScherm(s, o.gps);
}
function gpsScherm(s, g) {
  const x = 520, y = 372, w = 170, h = 96;
  s.add(`<rect x="${x - 6}" y="${y - 6}" width="${w + 12}" height="${h + 12}" rx="10" fill="#0a0b0d"/>`);
  s.add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="#25323f"/>`);
  // kaartje
  s.add(`<path d="M${x + 85} ${y + h} L${x + 85} ${y + 40}" stroke="#7fa6c9" stroke-width="10"/><path d="M${x + 20} ${y + 40} L${x + 150} ${y + 40}" stroke="#7fa6c9" stroke-width="10"/>`);
  const route = g.pijl === 'L' ? `M${x + 85} ${y + h} L${x + 85} ${y + 40} L${x + 25} ${y + 40}` : g.pijl === 'R' ? `M${x + 85} ${y + h} L${x + 85} ${y + 40} L${x + 145} ${y + 40}` : `M${x + 85} ${y + h} L${x + 85} ${y + 8}`;
  if (g.pijl) s.add(`<path d="${route}" stroke="#35b6ff" stroke-width="6" fill="none" stroke-linejoin="round"/>`);
  if (g.pijl) {
    const ah = g.pijl === 'L' ? `${x + 14},${y + 40} ${x + 28},${y + 31} ${x + 28},${y + 49}` : g.pijl === 'R' ? `${x + 156},${y + 40} ${x + 142},${y + 31} ${x + 142},${y + 49}` : `${x + 85},${y + 2} ${x + 76},${y + 16} ${x + 94},${y + 16}`;
    s.add(`<polygon points="${ah}" fill="#35b6ff"/>`);
  }
  s.add(`<rect x="${x}" y="${y}" width="${w}" height="22" fill="#11161c" opacity="0.85"/>`);
  if (g.tekst) s.add(`<text x="${x + 8}" y="${y + 16}" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" fill="#fff">${esc(g.tekst)}</text>`);
  if (g.snel) {
    s.add(`<circle cx="${x + w - 24}" cy="${y + h - 24}" r="18" fill="#fff" stroke="#d62828" stroke-width="4"/>`);
    s.add(`<text x="${x + w - 24}" y="${y + h - 18}" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="800" fill="#111" text-anchor="middle">${esc(g.snel)}</text>`);
  }
}

// ---------- standaardweg: 1 rijstrook per richting ----------
// jouw strook: midden m=0, rechterrand m=1.75, middenlijn m=-1.75, linkerrand m=-5.25
function tweestrooksweg(s, o = {}) {
  weg(s, -5.25, 1.75, o);
  if (o.stoep !== false && o.kom) { stoep(s, 1.75, 4.2); stoep(s, -7.7, -5.25); }
  if (o.kantlijn) { langslijn(s, 1.45, D0 * 0.95, DFAR, 0.12, o.kantlijnDash || null); langslijn(s, -4.95, D0 * 0.95, DFAR, 0.12, o.kantlijnDash || null); }
  if (o.midden === 'dash') langslijn(s, -1.75, D0 * 0.95, DFAR, 0.12, [3, 9]);
  if (o.midden === 'vol') langslijn(s, -1.75, D0 * 0.95, DFAR, 0.12);
}


function done(s, info) { REG.push(s.finish({ type: 'oefening', ...info })); }
const BM = (n) => 'schema-ex-borden-' + n;

// ---------- extra helpers voor borden en markeringen ----------
const poly = (s, pts, fill, extra = '') => s.add(`<polygon points="${pts.map(pt).join(' ')}" fill="${fill}" ${extra}/>`);
// dwarsstreep over de weg op afstand d (diepte dd meter)
function dwars(s, m1, m2, d, dd = 0.3, kleur = '#fff') { grondvlak(s, m1, m2, d, d + dd, kleur); }
// haaientanden: witte driehoeken met de punt naar de naderende bestuurder
function haaientanden(s, m1, m2, d) {
  for (let m = m1 + 0.1; m + 0.5 <= m2; m += 0.75) poly(s, [P(m, d + 0.7), P(m + 0.5, d + 0.7), P(m + 0.25, d)], '#fff');
}
// tekst op het wegdek (leesbaar voor de naderende bestuurder)
function grondTekst(s, m, d, tekst, lengteM = 3, breedteM = 1.0, kleur = '#fff') {
  const sc = K * T(d);
  const [x, y] = P(m, d);
  const yh = gy(d) - gy(d + lengteM);
  const fsz = breedteM * sc;
  s.add(`<text x="0" y="0" transform="translate(${f(x)},${f(y)}) scale(1,${f(yh / (fsz * 0.72))})" font-family="Arial Narrow, Arial, sans-serif" font-weight="700" font-size="${f(fsz)}" fill="${kleur}" text-anchor="middle">${esc(tekst)}</text>`);
}
// fietssymbool op het wegdek (plat liggend pictogram, bovenkant ligt verder weg)
function fietsGrond(s, m, d, kleur = '#fff', lengte = 3.2) {
  // pictogram in een eigen vlak (x: -1..1, y: 0..1) dat op het wegdek wordt geprojecteerd
  const Q = (u, v) => P(m + u * 0.6, d + v * lengte);
  const lijn = (pts) => pts.map((q) => pt(Q(q[0], q[1]))).join(' ');
  const sc = K * T(d + lengte / 2);
  const sw = f(Math.max(1, 0.07 * sc));
  const wiel = (cu) => { let r = []; for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2; r.push([cu + 0.38 * Math.cos(a), 0.33 + 0.33 * Math.sin(a)]); } return r; };
  s.add(`<g fill="none" stroke="${kleur}" stroke-width="${sw}" stroke-linejoin="round"><polyline points="${lijn(wiel(-0.55))}"/><polyline points="${lijn(wiel(0.55))}"/><polyline points="${lijn([[-0.55, 0.33], [-0.05, 0.33], [0.3, 0.8], [-0.3, 0.8], [-0.55, 0.33]])}"/><polyline points="${lijn([[-0.05, 0.33], [-0.35, 0.95]])}"/><polyline points="${lijn([[0.55, 0.33], [0.3, 0.8], [0.25, 1.0], [0.45, 1.0]])}"/></g>`);
}
// gebogen pijl op het wegdek die naar de linkse rijstrook wijst (rijstrookvermindering)
function schuinePijl(s, m, d) {
  const pad = [[m, d], [m, d + 3.5], [m - 1.1, d + 8]];
  const hw = 0.16, kop = 2.4, kw = 0.55;
  const norm = (dx, dd) => { const l = Math.hypot(dx, dd); return [dd / l, -dx / l]; }; // normaal naar rechts
  const n1 = norm(pad[1][0] - pad[0][0], pad[1][1] - pad[0][1]);
  const n2 = norm(pad[2][0] - pad[1][0], pad[2][1] - pad[1][1]);
  const nj = [(n1[0] + n2[0]) / 2, (n1[1] + n2[1]) / 2];
  const L = Math.hypot(pad[2][0] - pad[1][0], pad[2][1] - pad[1][1]);
  const u = [(pad[2][0] - pad[1][0]) / L, (pad[2][1] - pad[1][1]) / L];
  const tip = [pad[2][0] + u[0] * kop, pad[2][1] + u[1] * kop];
  const R = (q, n, k) => [q[0] + n[0] * k, q[1] + n[1] * k];
  const pts = [R(pad[0], n1, hw), R(pad[1], nj, hw), R(pad[2], n2, hw), R(pad[2], n2, kw), tip, R(pad[2], n2, -kw), R(pad[2], n2, -hw), R(pad[1], nj, -hw), R(pad[0], n1, -hw)];
  poly(s, pts.map((q) => P(q[0], q[1])), "#fff");
}
// pijl rechtdoor op het wegdek
function pijlRechtdoor(s, m, d) {
  poly(s, [[m - 0.12, d], [m - 0.12, d + 6], [m - 0.42, d + 6], [m, d + 9], [m + 0.42, d + 6], [m + 0.12, d + 6], [m + 0.12, d]].map((p) => P(p[0], p[1])), '#fff');
}
// rond bord met maximale hoogte (eigen tekening, de beschikbare afbeelding toont 4,50 m)
function hoogteBord(tekst) {
  return (s, cx, top, w) => {
    const r = w / 2, cy = top + r;
    s.add(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.94)}" fill="#fff" stroke="#e30613" stroke-width="${f(w * 0.12)}"/>`);
    s.add(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="none" stroke="#fff" stroke-width="${f(w * 0.02)}"/>`);
    s.add(`<polygon points="${f(cx - r * 0.2)},${f(top + w * 0.13)} ${f(cx + r * 0.2)},${f(top + w * 0.13)} ${f(cx)},${f(top + w * 0.27)}" fill="#111"/>`);
    s.add(`<polygon points="${f(cx - r * 0.2)},${f(top + w * 0.87)} ${f(cx + r * 0.2)},${f(top + w * 0.87)} ${f(cx)},${f(top + w * 0.73)}" fill="#111"/>`);
    s.add(`<text x="${f(cx)}" y="${f(cy + w * 0.1)}" font-family="DIN, Arial Narrow, Arial, sans-serif" font-size="${f(w * 0.3)}" font-weight="700" fill="#111" text-anchor="middle">${esc(tekst)}</text>`);
    s.borden.add('C29');
    return w;
  };
}
// blauw onderbord met grote witte tekst (leesbaar op gsm-formaat)
function onderbordTekst(regels, code, titel) {
  return (s, cx, top, w) => {
    const fs_ = w * 0.145, h = fs_ * (regels.length * 1.18 + 0.55);
    s.add(`<g><title>Onderbord: ${esc(titel)}</title><rect x="${f(cx - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" rx="${f(w * 0.04)}" fill="rgb(0,0,255)" stroke="#fff" stroke-width="${f(Math.max(1, w * 0.025))}"/>`);
    regels.forEach((t, i) => s.add(`<text x="${f(cx)}" y="${f(top + fs_ * (1.05 + i * 1.18))}" font-family="DIN, Arial Narrow, Arial, sans-serif" font-size="${f(fs_)}" font-weight="700" fill="#fff" text-anchor="middle">${esc(t)}</text>`));
    s.add('</g>');
    if (code) s.borden.add(code);
    return h;
  };
}
// voorrangsbord smalle doorgang (voorrang op tegenliggers): witte pijl (eigen richting) duidelijk groter dan de rode
function voorrangSmal() {
  return (s, cx, top, w) => {
    const h = w * 1.5, x0 = cx - w / 2;
    s.add(`<g><title>Verkeersbord: ${esc(bordNaam('B21'))}</title><rect x="${f(x0)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" rx="${f(w * 0.06)}" fill="rgb(0,0,255)" stroke="#fff" stroke-width="${f(Math.max(1, w * 0.05))}"/>`);
    // witte pijl omhoog, rechts, breed en lang
    const wx = x0 + w * 0.68, sw = w * 0.15, kw = w * 0.36;
    s.add(`<polygon points="${f(wx - sw / 2)},${f(top + h * 0.9)} ${f(wx + sw / 2)},${f(top + h * 0.9)} ${f(wx + sw / 2)},${f(top + h * 0.3)} ${f(wx + kw / 2)},${f(top + h * 0.3)} ${f(wx)},${f(top + h * 0.1)} ${f(wx - kw / 2)},${f(top + h * 0.3)} ${f(wx - sw / 2)},${f(top + h * 0.3)}" fill="#fff"/>`);
    // rode pijl omlaag, links, smal en korter
    const rx = x0 + w * 0.3, rs = w * 0.08, rk = w * 0.22;
    s.add(`<polygon points="${f(rx - rs / 2)},${f(top + h * 0.22)} ${f(rx + rs / 2)},${f(top + h * 0.22)} ${f(rx + rs / 2)},${f(top + h * 0.64)} ${f(rx + rk / 2)},${f(top + h * 0.64)} ${f(rx)},${f(top + h * 0.78)} ${f(rx - rk / 2)},${f(top + h * 0.64)} ${f(rx - rs / 2)},${f(top + h * 0.64)}" fill="rgb(255,0,0)"/>`);
    s.add('</g>');
    s.borden.add('B21');
    return h;
  };
}
// verkeerslicht op een paal; geeft de y-positie onder de lichtkop terug (om er een bord onder te hangen)
function verkeerslicht(s, m, d, o = {}) {
  const sc = K * T(d);
  const [x, yg] = P(m, d);
  const [, yt] = P(m, d, o.h || 3.4);
  s.add(`<rect x="${f(x - 0.06 * sc)}" y="${f(yt)}" width="${f(0.12 * sc)}" height="${f(yg - yt)}" fill="#5f656e"/>`);
  const hw = 0.36 * sc, hh = 1.0 * sc;
  s.add(`<rect x="${f(x - hw / 2)}" y="${f(yt)}" width="${f(hw)}" height="${f(hh)}" rx="${f(0.05 * sc)}" fill="#15171b"/>`);
  const kl = { rood: '#ff2a1a', oranje: '#ffb000', groen: '#18d860' };
  ['rood', 'oranje', 'groen'].forEach((k, i) => {
    const cy = yt + hh * (0.18 + i * 0.32);
    const aan = o.lit === k;
    s.add(`<circle cx="${f(x)}" cy="${f(cy)}" r="${f(0.12 * sc)}" fill="${aan ? kl[k] : '#2b2e33'}"/>`);
    if (aan) s.add(`<circle cx="${f(x)}" cy="${f(cy)}" r="${f(0.42 * sc)}" fill="${kl[k]}" opacity="${o.nacht ? 0.35 : 0.22}"/>`);
  });
  return { x, y: yt + hh + 0.06 * sc, sc };
}
// oranje zwaailamp / knipperlamp
function lamp(s, x, y, r, aan = true) {
  s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${aan ? '#ffb000' : '#7a5a10'}"/>`);
  if (aan) s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 3)}" fill="#ffb000" opacity="0.28"/>`);
}
// werfvoertuig van achteren met een groot bord boven de laadbak
function pijlwagen(s, m, d, code) {
  const sc = K * T(d);
  const [x, y] = P(m, d);
  const w = 2.3 * sc, h = 2.3 * sc;
  s.add(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w * 0.55)}" ry="${f(0.12 * sc)}" fill="#000" opacity="0.35"/>`);
  s.add(`<rect x="${f(x - w / 2)}" y="${f(y - h)}" width="${f(w)}" height="${f(h * 0.9)}" fill="#f2f2f2" stroke="#8d949c" stroke-width="1"/>`);
  // rood-witte schuine strepen achteraan
  const sid = s.uid('rw');
  s.defs.push(`<pattern id="${sid}" patternUnits="userSpaceOnUse" width="${f(0.5 * sc)}" height="${f(0.5 * sc)}" patternTransform="rotate(45)"><rect width="${f(0.25 * sc)}" height="${f(0.5 * sc)}" fill="#d81e1e"/><rect x="${f(0.25 * sc)}" width="${f(0.25 * sc)}" height="${f(0.5 * sc)}" fill="#fff"/></pattern>`);
  s.add(`<rect x="${f(x - w / 2)}" y="${f(y - h * 0.45)}" width="${f(w)}" height="${f(h * 0.3)}" fill="url(#${sid})"/>`);
  s.add(`<rect x="${f(x - w * 0.5)}" y="${f(y - h * 0.12)}" width="${f(w)}" height="${f(h * 0.06)}" fill="#22262c"/>`);
  s.add(`<rect x="${f(x - w * 0.45)}" y="${f(y - h * 0.07)}" width="${f(w * 0.2)}" height="${f(h * 0.08)}" fill="#111"/><rect x="${f(x + w * 0.25)}" y="${f(y - h * 0.07)}" width="${f(w * 0.2)}" height="${f(h * 0.08)}" fill="#111"/>`);
  // bordpaneel
  const pw = 1.9 * sc, ph = 1.9 * sc, py = y - h - ph - 0.15 * sc;
  s.add(`<rect x="${f(x - 0.05 * sc)}" y="${f(py + ph)}" width="${f(0.1 * sc)}" height="${f(0.2 * sc)}" fill="#333"/>`);
  s.add(`<rect x="${f(x - pw / 2)}" y="${f(py)}" width="${f(pw)}" height="${f(ph)}" rx="${f(0.06 * sc)}" fill="#1b1d21"/>`);
  img(s, code, x, py + 0.2 * sc, 1.5 * sc);
  for (const [lx, ly] of [[x - pw * 0.42, py + ph * 0.08], [x + pw * 0.42, py + ph * 0.08], [x - pw * 0.42, py + ph * 0.92], [x + pw * 0.42, py + ph * 0.92]]) lamp(s, lx, ly, 0.08 * sc);
}
// kleine signalisatiewagen (aanhangwagen) met borden
function signalisatiewagen(s, m, d, stack) {
  const sc = K * T(d);
  const [x, y] = P(m, d);
  s.add(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(1.1 * sc)}" ry="${f(0.1 * sc)}" fill="#000" opacity="0.3"/>`);
  s.add(`<rect x="${f(x - 0.95 * sc)}" y="${f(y - 0.55 * sc)}" width="${f(0.25 * sc)}" height="${f(0.55 * sc)}" rx="${f(0.08 * sc)}" fill="#151515"/><rect x="${f(x + 0.7 * sc)}" y="${f(y - 0.55 * sc)}" width="${f(0.25 * sc)}" height="${f(0.55 * sc)}" rx="${f(0.08 * sc)}" fill="#151515"/>`);
  s.add(`<rect x="${f(x - 0.85 * sc)}" y="${f(y - 0.8 * sc)}" width="${f(1.7 * sc)}" height="${f(0.35 * sc)}" fill="#f07c00"/>`);
  s.add(`<rect x="${f(x - 0.06 * sc)}" y="${f(y - 1.6 * sc)}" width="${f(0.12 * sc)}" height="${f(0.85 * sc)}" fill="#666"/>`);
  // bordpaneel
  let tot = 0; for (const it of stack) tot += it.h || it.w;
  const pw = 1.5 * sc, ph = (tot + 0.25 * (stack.length + 1)) * sc, py = y - 1.6 * sc - ph;
  s.add(`<rect x="${f(x - pw / 2)}" y="${f(py)}" width="${f(pw)}" height="${f(ph)}" rx="${f(0.05 * sc)}" fill="#f4f4f4" stroke="#d0d0d0" stroke-width="1"/>`);
  let yy = py + 0.25 * sc;
  for (const it of stack) { const hh = img(s, it.code, x, yy, it.w * sc); yy += hh + 0.25 * sc; }
  lamp(s, x - pw * 0.4, py - 0.12 * sc, 0.08 * sc); lamp(s, x + pw * 0.4, py - 0.12 * sc, 0.08 * sc);
}
// portiek over de weg met borden boven bepaalde rijstroken
function portiek(s, d, m1, m2, hgt = 5.6) {
  const sc = K * T(d);
  for (const m of [m1, m2]) { const [x, yg] = P(m, d); const [, yt] = P(m, d, hgt + 0.6); s.add(`<rect x="${f(x - 0.15 * sc)}" y="${f(yt)}" width="${f(0.3 * sc)}" height="${f(yg - yt)}" fill="#8a9099"/>`); }
  const a = P(m1, d, hgt + 0.6), b = P(m2, d, hgt);
  s.add(`<rect x="${f(a[0])}" y="${f(a[1])}" width="${f(b[0] - a[0])}" height="${f(0.6 * sc)}" fill="#9aa0a8" stroke="#70767e" stroke-width="1"/>`);
  return { y: P(0, d, hgt)[1], sc };
}
// richtingaanwijzer of alarmlichten op een auto van achteren
function knipper(s, m, d, kant = 'L', breed = 1.8, hoog = 1.4, hy = 0.53) {
  const sc = K * T(d);
  const [x, y] = P(m, d);
  const w = breed * sc, h = hoog * sc;
  const xs = kant === 'L' ? [x - w * 0.4] : kant === 'R' ? [x + w * 0.4] : [x - w * 0.4, x + w * 0.4];
  for (const xx of xs) { s.add(`<circle cx="${f(xx)}" cy="${f(y - h * hy)}" r="${f(w * 0.08)}" fill="#ffb000"/><circle cx="${f(xx)}" cy="${f(y - h * hy)}" r="${f(w * 0.2)}" fill="#ffb000" opacity="0.35"/>`); }
}
// lage borstwering van een brug langs de rand (m), van d1 tot d2
function borstwering(s, m, d1, d2, hgt = 1.0) {
  const a = P(m, d1, 0), b = P(m, d2, 0), c = P(m, d2, hgt), e = P(m, d1, hgt);
  s.add(`<polygon points="${pt(a)} ${pt(b)} ${pt(c)} ${pt(e)}" fill="#b7b2a8" stroke="#8c877e" stroke-width="0.6"/>`);
  const c2 = P(m, d2, hgt + 0.12), e2 = P(m, d1, hgt + 0.12);
  s.add(`<polygon points="${pt(e)} ${pt(c)} ${pt(c2)} ${pt(e2)}" fill="#d8d3c8"/>`);
}
function haag(s, m1, m2, d1, d2, hgt = 0.8, kleur = '#4e7f3b') {
  // lage haag evenwijdig met de weg op afstand m1 (enkel zijkant)
  const a = P(m1, d1, 0), b = P(m1, d2, 0), c = P(m1, d2, hgt), e = P(m1, d1, hgt);
  s.add(`<polygon points="${pt(a)} ${pt(b)} ${pt(c)} ${pt(e)}" fill="${kleur}"/>`);
}

// =================== scènes ===================

// 01 verbod links af te slaan, onderbord met weekdagen
{
  const s = new Svg(BM('linksaf-weekdagen'), 'Kruispunt in een winkelstraat', 'Zicht door de voorruit in een straat met winkels en huizen. Rechts staat een rond bord met een onderbord. Verderop is een kruispunt met een zijstraat naar links en naar rechts. Er is weinig verkeer.', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { kom: true, midden: 'dash' });
  zijstraat(s, 22, 30, { lm: -5.25, rm: 1.75 });
  gevels(s, 6.5, 6, 21.5, { start: 1 }); gevels(s, 6.5, 30.5, 130, { start: 4 });
  gevels(s, -10, 6, 21.5, { start: 3 }); gevels(s, -10, 30.5, 130, { start: 0 });
  lantaarn(s, 3.8, 18);
  autoVoor(s, -3.5, 48, '#5b7fa6');
  paal(s, 2.4, 8.5, [{ code: 'C31a', w: 0.85 }, { draw: onderbordTekst(['VAN MAANDAG', 'TOT VRIJDAG'], 'GV_Van_maandag_tot_vrijdag', 'van maandag tot vrijdag'), w: 1.5 }], { h: 3.0 });
  dashboard(s);
  done(s, { theorieblok: 'borden-onderborden', bronnen: ['BORD-001'] });
}

// 02 viaduct met maximale hoogte
{
  const s = new Svg(BM('hoogte-viaduct'), 'Een lage spoorbrug over de weg', 'Zicht door de voorruit op een weg die onder een lage betonnen spoorbrug door loopt. Op de brug en rechts aan een paal hangt een rond bord met rode rand, twee zwarte driehoekjes en een getal met de letter m. ', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { midden: 'dash', kantlijn: true });
  boom(s, 9, 14); boom(s, -12, 16);
  // brug: ligger van 2,5 m tot 3,7 m hoogte, steunmuren opzij
  const dB = 26;
  const [xl] = P(-14, dB), [xr] = P(12, dB);
  const yb = P(0, dB, 2.5)[1], ytop = P(0, dB, 3.7)[1];
  s.add(`<rect x="${f(xl)}" y="${f(ytop)}" width="${f(xr - xl)}" height="${f(yb - ytop)}" fill="#a7a49c" stroke="#7d7a73" stroke-width="1"/>`);
  s.add(`<rect x="${f(xl)}" y="${f(ytop - 0.25 * K * T(dB))}" width="${f(xr - xl)}" height="${f(0.25 * K * T(dB))}" fill="#6d6a64"/>`);
  for (const m of [-7.5, 4.0]) { const [x1] = P(m, dB); const [x2] = P(m + (m < 0 ? -6 : 6), dB); s.add(`<rect x="${f(Math.min(x1, x2))}" y="${f(yb)}" width="${f(Math.abs(x2 - x1))}" height="${f(gy(dB) - yb)}" fill="#9b988f"/>`); }
  // donkere doorgang
  s.add(`<rect x="${f(P(-7.5, dB)[0])}" y="${f(yb)}" width="${f(P(4, dB)[0] - P(-7.5, dB)[0])}" height="${f(gy(dB) - yb)}" fill="#2c2f33" opacity="0.55"/>`);
  hoogteBord('2,5 m')(s, P(-1.75, dB)[0], ytop + 0.1 * K * T(dB), 0.95 * K * T(dB));
  paal(s, 3.0, 11, [{ draw: hoogteBord('2,5 m'), w: 0.8 }], { h: 2.9 });
  dashboard(s);
  if (0) s.add('<rect x="300" y="438" width="200" height="8" fill="#1b1d22"/><g stroke="#1b1d22" stroke-width="5" fill="none"><circle cx="340" cy="420" r="17"/><circle cx="460" cy="420" r="17"/></g><g stroke="#c0392b" stroke-width="4"><line x1="340" y1="402" x2="340" y2="438"/><line x1="460" y1="402" x2="460" y2="438"/></g><rect x="326" y="398" width="28" height="5" fill="#1b1d22"/><rect x="446" y="398" width="28" height="5" fill="#1b1d22"/>');
  done(s, { theorieblok: 'borden-verbod-toegang', bronnen: ['BORD-001'] });
}

// 03 verboden richting: auto rijdt de straat uit
{
  const s = new Svg(BM('verboden-richting-uitrijden'), 'Ingang van een smalle straat', 'Zicht door de voorruit op de ingang van een smalle straat met huizen. Rechts aan de ingang staat een rond rood bord met een witte balk. In de straat rijdt een witte auto naar je toe.', { w: W, h: H });
  hemel(s, {});
  weg(s, -2.6, 2.2);
  stoep(s, 2.2, 3.8); stoep(s, -4.2, -2.6);
  grondvlak(s, -40, 40, 3.8, 7.5, '#555a62');
  gevels(s, 4.8, 8, 120, { start: 2, hoog: 6 }); gevels(s, -5.2, 8, 120, { start: 5, hoog: 6 });
  autoVoor(s, -0.2, 26, '#ededed');
  paal(s, 2.8, 8.5, [{ code: 'C1', w: 0.7 }], { h: 2.8 });
  dashboard(s);
  done(s, { theorieblok: 'borden-verbod-toegang', bronnen: ['BORD-001'] });
}

// 04 verboden toegang met onderbord fietsers, woonstraat
{
  const s = new Svg(BM('verboden-toegang-bewoner'), 'Ingang van een woonstraat', 'Zicht door de voorruit op de ingang van een woonstraat met rijhuizen en bomen. Rechts staat een rond bord met rode rand en wit midden, met daaronder een wit onderbord met een fiets. Een fietser rijdt de straat in.', { w: W, h: H });
  hemel(s, {});
  weg(s, -3.0, 2.0);
  stoep(s, 2.0, 3.8); stoep(s, -4.8, -3.0);
  grondvlak(s, -40, 40, 3.8, 7.5, '#555a62');
  gevels(s, 4.8, 8, 120, { start: 0, hoog: 6 }); gevels(s, -5.8, 8, 120, { start: 3, hoog: 6 });
  boom(s, 3.3, 20); boom(s, -4.3, 30); boom(s, 3.3, 45);
  tweewieler(s, 0.8, 22, 'fiets', '#2e7d32', { helm: '#f2f2f2' });
  paal(s, 2.5, 8.5, [{ code: 'C3', w: 0.8 }, { code: 'M2', w: 0.85 }], { h: 2.9 });
  dashboard(s);
  done(s, { theorieblok: 'borden-verbod-toegang', bronnen: ['BORD-001'] });
}

// 05 keerverbod met kruispunt verderop
{
  const s = new Svg(BM('keerverbod'), 'Een brede straat met een kruispunt', 'Zicht door de voorruit op een brede straat in de stad met een onderbroken middenstreep. Rechts staat een rond bord met een omgekeerde U-pijl. Verderop is een kruispunt met een zijstraat links en rechts; daarna loopt de straat verder.', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { kom: true, midden: 'dash' });
  zijstraat(s, 26, 34, { lm: -5.25, rm: 1.75 });
  gevels(s, 6.5, 6, 25.5, { start: 2 }); gevels(s, 6.5, 34.5, 130, { start: 5 });
  gevels(s, -10, 6, 25.5, { start: 0 }); gevels(s, -10, 34.5, 130, { start: 3 });
  lantaarn(s, 3.8, 15); lantaarn(s, 3.8, 45);
  autoAchter(s, 0, 42, '#3d5a80');
  paal(s, 2.6, 8.5, [{ code: 'C33', w: 0.85 }], { h: 2.8 });
  dashboard(s);
  done(s, { theorieblok: 'borden-verbod-manoeuvres-snelheid', bronnen: ['BORD-001'] });
}

// 06 einde van alle verboden, bestelwagen voor je (avond)
{
  const s = new Svg(BM('einde-alle-verboden'), 'Een landweg met een bestelwagen voor je', 'Zicht door de voorruit op een weg tussen velden in de late namiddag. Rechts staat een rond wit bord met een zwarte schuine streep. Voor je rijdt een witte bestelwagen. De middenstreep is onderbroken. Er komt geen tegenligger.', { w: W, h: H });
  hemel(s, { geenWolken: true });
  tweestrooksweg(s, { midden: 'dash', kantlijn: true });
  boom(s, 8, 25); boom(s, 8, 55); boom(s, -11, 40); boom(s, -11, 85);
  bestelwagen(s, 0, 20);
  paal(s, 3.0, 10, [{ code: 'C46', w: 0.75 }], { h: 2.6 });
  s.add('<rect x="0" y="0" width="800" height="500" fill="#ff9a3c" opacity="0.08"/>');
  dashboard(s);
  done(s, { theorieblok: 'borden-verbod-manoeuvres-snelheid', bronnen: ['BORD-001'] });
}

// 07 voorrang verlenen met haaientanden, niemand op de weg
{
  const s = new Svg(BM('haaientanden'), 'Je nadert een bredere weg', 'Zicht door de voorruit: je rijdt naar een kruispunt met een bredere weg. Rechts staat een driehoekig bord met de punt naar beneden. Op het wegdek liggen witte driehoekjes dwars over je rijstrook. Je ziet ver naar links en naar rechts; er rijdt niemand op de bredere weg.', { w: W, h: H });
  hemel(s, {});
  weg(s, -5.25, 1.75);
  grondvlak(s, -60, 60, 10.8, 18, '#555a62');
  langslijn(s, -1.75, 4, 9.4, 0.12, [3, 6]);
  // middenstreep van de dwarsweg
  for (let mm = -60; mm < 60; mm += 8) grondvlak(s, mm, mm + 4, 14.3, 14.45, '#fff');
  haaientanden(s, -1.75, 1.75, 9.6);
  
  boom(s, 14, 30); boom(s, -16, 34); boom(s, 26, 40); boom(s, -30, 45);
  gevels(s, -10, 30, 60, { start: 2 });
  paal(s, 2.8, 8.5, [{ code: 'B1', w: 0.9 }], { h: 2.5 });
  dashboard(s);
  done(s, { theorieblok: 'markeringen-dwars-pijlen', bronnen: ['BORD-001', 'VOOR-001'] });
}

// 09 dambordmarkering langs een vrije trambedding met halte
{
  const s = new Svg(BM('dambord-tramhalte'), 'Een stadsstraat naast een trambedding', 'Zicht door de voorruit in een stadsstraat. Rechts naast je rijstrook ligt een strook met witte en grijze vierkanten. Daarachter ligt een trambedding met sporen en een tramhalte met wachtende mensen. Verderop nadert een tram.', { w: W, h: H });
  hemel(s, {});
  weg(s, -5.25, 1.75);
  stoep(s, -8, -5.25);
  langslijn(s, -1.75, 4, DFAR, 0.12, [3, 9]);
  // dambordmarkering: twee rijen vierkanten van 0,5 m
  for (let r = 0; r < 2; r++) for (let i = 0; i * 0.5 + 4 < 90; i++) {
    const d1 = 4 + i * 0.5, m1 = 1.75 + r * 0.5;
    grondvlak(s, m1, m1 + 0.5, d1, d1 + 0.5, (i + r) % 2 ? '#8d9096' : '#f4f4f4');
  }
  grondvlak(s, 2.75, 6.2, 4, DFAR, '#7b7f86');
  for (const m of [3.5, 4.93, 5.0, 6.43].map((v) => v - 0.6)) langslijn(s, m, 4, DFAR, 0.07, null, '#c9ccd1');
  stoep(s, 6.2, 9.2, 4, DFAR, '#c8c3b8');
  gevels(s, 10.5, 6, 130, { start: 2 }); gevels(s, -10, 6, 130, { start: 4 });
  // tramhalte: schuilhuisje en wachtenden
  const a = P(8.6, 14), b = P(8.6, 22), c = P(8.6, 22, 2.4), e = P(8.6, 14, 2.4);
  s.add(`<polygon points="${pt(a)} ${pt(b)} ${pt(c)} ${pt(e)}" fill="#cfe3ef" opacity="0.7" stroke="#5f6b75" stroke-width="2"/>`);
  voetganger(s, 7.0, 16, '#8e3b46'); voetganger(s, 7.6, 18.5, '#2f5d50'); voetganger(s, 6.8, 21, '#c08a2d');
  // tram in de verte op de bedding
  { const d = 60, sc = K * T(d); const [x, y] = P(4.2, d); const w = 2.4 * sc, h = 3.3 * sc;
    s.add(`<rect x="${f(x - w / 2)}" y="${f(y - h)}" width="${f(w)}" height="${f(h * 0.92)}" rx="${f(0.3 * sc)}" fill="#f2c200" stroke="#7a6200" stroke-width="1"/><rect x="${f(x - w * 0.42)}" y="${f(y - h * 0.9)}" width="${f(w * 0.84)}" height="${f(h * 0.38)}" fill="#2d3640"/><rect x="${f(x - w * 0.3)}" y="${f(y - h * 0.97)}" width="${f(w * 0.6)}" height="${f(h * 0.06)}" fill="#111"/><line x1="${f(x)}" y1="${f(y - h)}" x2="${f(x)}" y2="${f(y - h - 0.8 * sc)}" stroke="#333" stroke-width="1"/>`); }
  s.add(`<line x1="0" y1="${f(P(4.2, 60, 4.2)[1])}" x2="800" y2="${f(P(4.2, 60, 4.2)[1] - 10)}" stroke="#333" stroke-width="0.8"/>`);
  autoVoor(s, -3.5, 40, '#6a8caf');
  dashboard(s);
  done(s, { theorieblok: 'markeringen-dwars-pijlen', bronnen: ['BORD-001', 'OPEN-001'] });
}

// 10 verboden toegang boven een massa in beladen toestand (3 t), ingang van een dorpskern
{
  const s = new Svg(BM('massa-dorpskern'), 'Ingang van een smalle dorpsstraat', 'Zicht door de voorruit op een weg die een smalle straat tussen oude huizen in gaat. Rechts aan de ingang van de straat staat een rond bord met rode rand en wit midden, met een getal en de letter t. Verderop staat een auto geparkeerd. Er komt geen verkeer.', { w: W, h: H });
  hemel(s, {});
  weg(s, -3.0, 2.6);
  stoep(s, 2.6, 4.4); stoep(s, -4.6, -3.0);
  grondvlak(s, 4.4, 30, 4, 13, '#7fa866'); grondvlak(s, -30, -4.6, 4, 13, '#7fa866');
  gevels(s, 5.2, 14, 120, { start: 2, hoog: 6 }); gevels(s, -6.2, 14, 120, { start: 4, hoog: 6 });
  boom(s, 7, 9); boom(s, -8, 10);
  autoAchter(s, 1.5, 34, '#6b6f75');
  paal(s, 3.2, 10, [{ code: 'C21_3', w: 0.9 }], { h: 2.8 });
  dashboard(s);
  done(s, { theorieblok: 'borden-verbod-toegang', bronnen: ['BORD-001'] });
}

// 11 rijstrookverminderingspijlen
{
  const s = new Svg(BM('rijstrookvermindering'), 'Een weg met twee rijstroken in jouw richting', 'Zicht door de voorruit: twee rijstroken in jouw richting, je rijdt rechts. De streep tussen de rijstroken heeft korte, dicht bij elkaar liggende trekken. Op jouw rijstrook liggen witte pijlen die schuin naar links wijzen. Links rijdt een auto. Bomen langs de weg.', { w: W, h: H });
  hemel(s, {});
  weg(s, -5.25, 1.75);
  grondvlak(s, -8.5, -5.25, 4, DFAR, '#6f9e55');
  langslijn(s, -5.0, 4, DFAR, 0.15);
  langslijn(s, -1.75, 4, 60, 0.15, [1.5, 1.5]);
  langslijn(s, 1.45, 4, DFAR, 0.15);
  schuinePijl(s, 0.3, 9); schuinePijl(s, 0.3, 27);
  boom(s, 6, 20); boom(s, 6, 45); boom(s, 6, 90); boom(s, -11, 30); boom(s, -11, 70);
  autoAchter(s, -3.5, 22, '#2f5a85');
  dashboard(s);
  done(s, { theorieblok: 'markeringen-dwars-pijlen', bronnen: ['BORD-001'] });
}

// 12 werfvoertuig met bord op je rijstrook
{
  const s = new Svg(BM('pijlwagen'), 'Een werfvoertuig op je rijstrook', 'Zicht door de voorruit op een weg buiten de bebouwde kom. Op jouw rijstrook staat een wit werfvoertuig met rood-witte strepen en oranje knipperlichten. Boven de laadbak hangt een rond blauw bord met een witte pijl. Voor het voertuig staan kegels. Er komen geen tegenliggers.', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { midden: 'dash', kantlijn: true });
  boom(s, 8, 30); boom(s, 8, 60); boom(s, -11, 45);
  for (const d of [14, 15.5, 17]) kegel(s, 0.9 - (17 - d) * 0.45, d);
  pijlwagen(s, 0.2, 21, 'D1c');
  dashboard(s);
  done(s, { theorieblok: 'borden-gebod', bronnen: ['BORD-001'] });
}

// 13 signalisatiewagen met snelheidsbord bij werken (regen)
{
  const s = new Svg(BM('signalisatiewagen'), 'Werken langs een weg buiten de bebouwde kom', 'Zicht door de voorruit bij regen op een weg tussen velden. Rechts op de berm staat een oranje aanhangwagen met twee borden: bovenaan een driehoekig bord met een werkman, daaronder een rond snelheidsbord. Er knipperen oranje lampen. Verderop staan kegels langs de rechterkant.', { w: W, h: H });
  hemel(s, { regen: true });
  tweestrooksweg(s, { midden: 'dash', kantlijn: true });
  boom(s, 9, 40); boom(s, -12, 55);
  for (const d of [24, 28, 32, 36, 40, 44]) kegel(s, 1.3, d);
  autoVoor(s, -3.5, 60, '#7d8b99', { lichten: true });
  signalisatiewagen(s, 3.6, 17, [{ code: 'A31', w: 0.95 }, { code: 'C43_50', w: 0.8 }]);
  regen(s);
  dashboard(s, { ruitenwisser: true });
  done(s, { theorieblok: 'borden-verbod-manoeuvres-snelheid', bronnen: ['BORD-001'] });
}

// 14 oranje knipperlicht met stopbord, nacht
{
  const s = new Svg(BM('knipperlicht-stop'), 'Een kruispunt bij nacht', 'Zicht door de voorruit bij nacht op een kruispunt. Rechts staat een paal met een verkeerslicht waarvan het oranje licht brandt, en daaronder een achthoekig rood bord. Over je rijstrook ligt een witte doorlopende dwarsstreep. Op de dwarsweg rijdt niemand.', { w: W, h: H });
  hemel(s, { nacht: true });
  tweestrooksweg(s, { nacht: true, midden: 'dash', kom: true });
  grondvlak(s, -60, 60, 14, 22, '#26292f');
  dwars(s, -1.75, 1.75, 13.2, 0.4);
  gevels(s, 6.5, 4, 13.5, { nacht: true, start: 1 }); gevels(s, 6.5, 22.5, 130, { nacht: true, start: 3 });
  gevels(s, -10, 4, 13.5, { nacht: true, start: 4 }); gevels(s, -10, 22.5, 130, { nacht: true });
  lantaarn(s, 3.8, 25, { nacht: true }); lantaarn(s, -6.5, 40, { nacht: true });
  koplampen(s);
  const vl = verkeerslicht(s, 2.6, 12, { lit: 'oranje', nacht: true, h: 3.6 });
  img(s, 'B5', vl.x, vl.y + 0.1 * vl.sc, 0.75 * vl.sc);
  dashboard(s, { nacht: true });
  done(s, { theorieblok: 'lichten-rangorde', bronnen: ['LICH-001', 'BORD-001'] });
}

// 15 slipgevaar met onderbord lengte, regen
{
  const s = new Svg(BM('slipgevaar-lengte'), 'Een gevaarsbord met onderbord', 'Zicht door de voorruit bij regen op een weg buiten de bebouwde kom. Rechts staat een driehoekig bord met een slingerende auto en daaronder een blauw onderbord met twee pijlen omhoog en een afstand. Er rijdt een auto voor je.', { w: W, h: H });
  hemel(s, { regen: true });
  tweestrooksweg(s, { midden: 'dash', kantlijn: true });
  boom(s, 9, 30); boom(s, 9, 70); boom(s, -12, 45);
  autoAchter(s, 0, 38, '#6d4c41', { gloed: true });
  paal(s, 2.5, 8.5, [{ code: 'A15', w: 0.95 }, { code: 'GII_10', w: 1.15 }], { h: 2.8 });
  regen(s);
  dashboard(s, { ruitenwisser: true });
  done(s, { theorieblok: 'borden-gevaar-weg', bronnen: ['BORD-001'] });
}

// 16 gevaarsbord zonder onderbord
{
  const s = new Svg(BM('bocht-zonder-onderbord'), 'Een driehoekig bord langs een landweg', 'Zicht door de voorruit op een rechte weg tussen velden. Rechts staat een driehoekig bord met een bocht naar rechts, zonder onderbord. De weg loopt nog een eind rechtdoor; in de verte staan bomen.', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { midden: 'dash', kantlijn: true });
  boom(s, 9, 50); boom(s, -12, 70); boom(s, 6, 160); boom(s, -3, 200); boom(s, 3, 210);
  paal(s, 3.0, 11, [{ code: 'A1b', w: 0.9 }], { h: 2.5 });
  dashboard(s);
  done(s, { theorieblok: 'borden-gevaar-weg', bronnen: ['BORD-001'] });
}

// 17 zone met inhaalverbod
{
  const s = new Svg(BM('zone-inhaalverbod'), 'Een wit zonebord bij een dorpsrand', 'Zicht door de voorruit op een weg tussen velden en enkele huizen. Rechts staat een wit bord met het woord ZONE en een rond bord met twee auto’s. Verderop is een kruispunt. Voor je rijdt een trage auto.', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { midden: 'dash', kantlijn: true });
  zijstraat(s, 40, 46, { lm: -5.25, rm: 1.75 });
  gevels(s, 9, 50, 130, { start: 2 }); gevels(s, -12, 50, 130, { start: 0 });
  boom(s, 9, 22); boom(s, -12, 30);
  autoAchter(s, 0, 24, '#9e9e9e');
  paal(s, 2.6, 8.5, [{ draw: zoneBord('C35'), w: 0.85 }], { h: 3.0 });
  dashboard(s);
  done(s, { theorieblok: 'borden-zonale-geldigheid', bronnen: ['BORD-001', 'BORD-002'] });
}

// 18 verbod voor vrachtvoertuigen zonder onderbord
{
  const s = new Svg(BM('vrachtverbod'), 'Ingang van een dorpskern', 'Zicht door de voorruit op een straat die een dorpskern in loopt. Rechts staat een rond bord met rode rand en een zwarte vrachtwagen, zonder onderbord. Huizen aan beide kanten.', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { kom: true, midden: 'dash' });
  gevels(s, 6.5, 12, 130, { start: 5 }); gevels(s, -10, 10, 130, { start: 2 });
  boom(s, 7, 7);
  autoVoor(s, -3.5, 40, '#c9a227');
  paal(s, 2.6, 8.5, [{ code: 'C23', w: 0.85 }], { h: 2.8 });
  dashboard(s);
  done(s, { theorieblok: 'borden-verbod-toegang', bronnen: ['BORD-001'] });
}

// 19 gebod rechts af te slaan, uitgezonderd fietsers
{
  const s = new Svg(BM('gebod-rechts-fietsers'), 'Een kruispunt met een blauw bord', 'Zicht door de voorruit op een kruispunt in de stad. Rechts staat een rond blauw bord met een witte pijl die naar rechts afbuigt, met daaronder een wit onderbord met een fiets. Na het kruispunt loopt de straat rechtdoor verder.', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { kom: true, midden: 'dash' });
  zijstraat(s, 18, 26, { lm: -5.25, rm: 1.75 });
  gevels(s, 6.5, 5, 17.5, { start: 3 }); gevels(s, 6.5, 26.5, 130, { start: 0 });
  gevels(s, -10, 5, 17.5, { start: 1 }); gevels(s, -10, 26.5, 130, { start: 4 });
  autoVoor(s, -3.5, 50, '#455a64');
  paal(s, 2.5, 8.5, [{ code: 'D1f', w: 0.8 }, { code: 'M2', w: 0.85 }], { h: 2.9 });
  dashboard(s);
  done(s, { theorieblok: 'borden-gebod', bronnen: ['BORD-001'] });
}

// 20 smalle brug met voorrangsbord
{
  const s = new Svg(BM('smalle-brug'), 'Een smalle brug over een beek', 'Zicht door de voorruit bij lichte mist: de weg wordt smaller en gaat over een smalle brug met lage borstweringen. Rechts staat een vierkant blauw bord met een witte en een rode pijl. Aan de overkant, een eind na de brug, komt een auto met lichten aan naar de brug toe. Op de brug rijdt niemand.', { w: W, h: H });
  hemel(s, { mist: true });
  weg(s, -5.25, 1.75, { kleur: '#5f646b' });
  // korte smalle brug van 11 tot 21 m; daarna weer een gewone weg
  grondvlak(s, -60, 60, 10, 21, '#88a37f');
  grondvlak(s, -60, 60, 13, 19, '#6f9fbf');
  grondvlak(s, -60, 60, 21, DFAR, '#9bb39a');
  grondvlak(s, -5.25, 1.75, 24, DFAR, '#5f646b');
  poly(s, [P(-5.25, 8.5), P(1.75, 8.5), P(1.1, 11), P(-3.1, 11)], '#5f646b');
  grondvlak(s, -3.1, 1.1, 11, 21, '#7b7f85'); dwars(s, -3.1, 1.1, 11, 0.15, '#4a4e54'); dwars(s, -3.1, 1.1, 20.85, 0.15, '#4a4e54');
  poly(s, [P(-3.1, 21), P(1.1, 21), P(1.75, 24), P(-5.25, 24)], '#5f646b');
  langslijn(s, -1.75, 4, 8.5, 0.12, [3, 9]);
  langslijn(s, -1.75, 26, DFAR, 0.12, [3, 9]);
  boom(s, 8, 7, { mist: true }); boom(s, -10, 8, { mist: true }); boom(s, 6, 34, { mist: true }); boom(s, -9, 45, { mist: true });
  // tegenligger een eind voor de brug aan de overkant, op zijn eigen rijstrook
  autoVoor(s, -3.5, 40, '#b0473f', { lichten: true });
  borstwering(s, -3.1, 11, 21, 0.9); borstwering(s, 1.1, 11, 21, 0.9);
  mist(s, 0.18);
  paal(s, 2.6, 8.5, [{ draw: voorrangSmal(), w: 0.8 }], { h: 2.6 });
  dashboard(s);
  done(s, { theorieblok: 'borden-voorrang', bronnen: ['BORD-001'] });
}

// 21 opstelvak voor fietsers bij rood licht
{
  const s = new Svg(BM('opstelvak'), 'Een verkeerslicht met een vak voor fietsers', 'Zicht door de voorruit vlak voor een kruispunt met verkeerslichten. Het licht is rood. Over je rijstrook liggen twee witte dwarsstrepen; het vak ertussen heeft een fietssymbool. Rechts loopt een rood fietspad tot aan het vak. In het vak wacht een fietser.', { w: W, h: H });
  hemel(s, {});
  weg(s, -5.25, 1.75);
  grondvlak(s, 1.75, 3.4, 4, 15.6, '#b35b4c');
  stoep(s, 3.4, 6.2, 4, 18.5); stoep(s, -8, -5.25, 4, 18.5);
  grondvlak(s, -60, 60, 18.5, 27, '#555a62');
  stoep(s, 1.75, 6.2, 27, DFAR); stoep(s, -8, -5.25, 27, DFAR);
  langslijn(s, -1.75, 4, 10.5, 0.12);
  dwars(s, -1.75, 1.75, 10.5, 0.35); dwars(s, -1.75, 3.4, 15.6, 0.35);
  langslijn(s, 1.75, 10.5, 15.6, 0.12);
  fietsGrond(s, 0, 11.3, '#fff', 3.6);
  langslijn(s, -1.75, 27, DFAR, 0.12, [3, 9]);
  gevels(s, 7.5, 5, 18.5, { start: 2 }); gevels(s, 7.5, 27, 130, { start: 4 });
  gevels(s, -11, 5, 18.5, { start: 0 }); gevels(s, -11, 27, 130, { start: 1 });
  tweewieler(s, 0.9, 14.6, 'fiets', '#1565c0', { helm: '#ffcc00' });
  verkeerslicht(s, 2.4, 16.2, { lit: 'rood', h: 3.4 });
  verkeerslicht(s, -5.0, 27.5, { lit: 'rood', h: 3.4 });
  dashboard(s);
  done(s, { theorieblok: 'markeringen-dwars-pijlen', bronnen: ['BORD-001'] });
}

// 22 brede witte streep langs een parkeerstrook
{
  const s = new Svg(BM('brede-streep'), 'Een straat met een brede witte streep', 'Zicht door de voorruit in een straat in de bebouwde kom. Rechts op de rijbaan ligt een brede doorlopende witte streep. Rechts van die streep staan auto’s geparkeerd, daarnaast ligt het voetpad. Er staan geen borden in beeld.', { w: W, h: H });
  hemel(s, {});
  weg(s, -5.25, 4.2);
  stoep(s, 4.2, 6.8); stoep(s, -7.8, -5.25);
  langslijn(s, 1.85, 4, DFAR, 0.25);
  langslijn(s, -1.75, 4, DFAR, 0.12, [3, 9]);
  gevels(s, 7.8, 5, 130, { start: 3 }); gevels(s, -9.5, 5, 130, { start: 1 });
  autoAchter(s, 3.1, 30, '#8e5bd1'); autoAchter(s, 3.1, 42, '#ececec'); autoAchter(s, 3.1, 62, '#2f6fd6');
  autoVoor(s, -3.5, 55, '#9aa3ad');
  lantaarn(s, 5.6, 18); lantaarn(s, 5.6, 48);
  dashboard(s);
  done(s, { theorieblok: 'markeringen-strepen', bronnen: ['BORD-001'] });
}

// 23 fietspad tussen twee onderbroken strepen, auto voor je slaat links af
{
  const s = new Svg(BM('fietspad-strepen'), 'Een auto wacht om links af te slaan', 'Zicht door de voorruit in een dorpsstraat. Voor je staat een auto stil met de linker richtingaanwijzer aan, wachtend om links een zijstraat in te rijden. Rechts naast je rijstrook ligt een smalle rode strook met een fietssymbool tussen twee witte onderbroken strepen. Er komt een tegenligger.', { w: W, h: H });
  hemel(s, {});
  weg(s, -5.25, 3.0);
  stoep(s, 3.0, 5.4); stoep(s, -7.8, -5.25);
  grondvlak(s, 1.6, 3.0, 4, DFAR, '#b35b4c');
  langslijn(s, 1.6, 4, DFAR, 0.12, [1, 1]); langslijn(s, 2.95, 4, DFAR, 0.12, [1, 1]);
  fietsGrond(s, 2.3, 9); fietsGrond(s, 2.3, 30);
  langslijn(s, -1.75, 4, DFAR, 0.12, [3, 9]);
  grondvlak(s, -60, -5.25, 20, 27, '#555a62');
  gevels(s, 6.4, 5, 130, { start: 0 }); gevels(s, -9.5, 5, 19.5, { start: 2 }); gevels(s, -9.5, 27.5, 130, { start: 5 });
  autoVoor(s, -3.5, 40, '#c0c4ca', { lichten: false });
  autoAchter(s, -0.4, 14, '#7a2b2b');
  knipper(s, -0.4, 14, 'L');
  dashboard(s);
  done(s, { theorieblok: 'markeringen-strepen', bronnen: ['BORD-001', 'KWET-001'] });
}

// 24 weg met verbodsbord en onderbord: enkel met inzittenden
{
  const s = new Svg(BM('carpoolstrook'), 'Een oprit naar een aparte rijbaan', 'Zicht door de voorruit aan het begin van een aparte rijbaan met één rijstrook, tussen een vangrail en een berm. Rechts staat een rond bord met een rode rand en een auto, met daaronder een blauw onderbord. Op het wegdek staat een opschrift. Verderop rijdt een auto.', { w: W, h: H });
  hemel(s, {});
  weg(s, -2.2, 2.2);
  grondvlak(s, -60, -2.2, 4, DFAR, '#6f9e55');
  weg(s, -14, -5.5);
  langslijn(s, -9.75, 4, DFAR, 0.12, [3, 9]);
  vangrail(s, -3.4, 4.5, DFAR, 0.45);
  langslijn(s, -1.95, 4, DFAR, 0.15); langslijn(s, 1.95, 4, DFAR, 0.15);
  grondTekst(s, 0, 12, '2+', 5, 1.6);
  boom(s, 7, 25); boom(s, 7, 55); boom(s, 7, 95);
  autoAchter(s, 0, 45, '#607d8b');
  autoAchter(s, -7.6, 30, '#c62828'); autoAchter(s, -11.5, 55, '#e0e0e0');
  paal(s, 2.5, 8.5, [{ code: 'C5', w: 0.8 }, { code: 'GIV_Uitgezonderd_2+', w: 1.2 }], { h: 2.9 });
  dashboard(s);
  done(s, { theorieblok: 'borden-verbod-toegang', bronnen: ['BORD-001'] });
}

// 25 snelheidsbord met onderbord massa
{
  const s = new Svg(BM('snelheid-onderbord-massa'), 'Een snelheidsbord met onderbord buiten de bebouwde kom', 'Zicht door de voorruit op een weg tussen velden, buiten de bebouwde kom. Rechts staat een rond snelheidsbord met daaronder een blauw onderbord. Voor je rijdt een vrachtwagen in de verte. Geen huizen in de buurt.', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { midden: 'dash', kantlijn: true });
  boom(s, 9, 25); boom(s, 9, 55); boom(s, -12, 40); boom(s, -12, 90);
  vrachtwagen(s, 0, 60);
  paal(s, 2.5, 8.5, [{ code: 'C43_50', w: 0.8 }, { code: 'GVIIa_7t', w: 1.1 }], { h: 2.9 });
  dashboard(s);
  done(s, { theorieblok: 'borden-onderborden', bronnen: ['BORD-001', 'SNEL-001'] });
}

// index wegschrijven
const out = path.join(ROOT, 'data', 'schemas-extra-examen-borden.json');
REG.sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(out, JSON.stringify(REG, null, 1) + '\n');
console.log('scènes:', REG.length, '->', path.relative(ROOT, out));
