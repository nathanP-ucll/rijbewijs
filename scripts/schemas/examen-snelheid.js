'use strict';
// Examenvragen thema snelheid: realistische scènes vanuit de bestuurdersplaats.
// node scripts/schemas/examen-snelheid.js
// Schrijft site/img/schemas/schema-ex-snelheid-*.svg + data/schemas-extra-examen-snelheid.json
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
const SN = (n) => 'schema-ex-snelheid-' + n;

// =================== scènes ===================

// 05 begin bebouwde kom
{
  const s = new Svg(SN('kom-begin'), 'Je rijdt een dorp binnen', 'Zicht door de voorruit: een weg met één rijstrook per richting. Rechts staat een bord met de naam van de gemeente. Verderop huizen aan beide kanten.', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { kom: true, midden: 'dash' });
  gevels(s, 6, 16, 120, { start: 1 }); gevels(s, -10, 14, 120, { start: 3 });
  boom(s, 6, 9); boom(s, -9, 8);
  lantaarn(s, 3.8, 22); lantaarn(s, 3.8, 50);
  autoVoor(s, -3.5, 40, '#9aa3ad');
  paal(s, 3.0, 11, [{ code: 'F1a_horizontaal', w: 1.3 }], { h: 2.6 });
  dashboard(s);
  done(s, { theorieblok: 'snelheden-bebouwde-kom', bronnen: ['SNEL-001', 'SNEL-002'] });
}

// 06 einde bebouwde kom, nacht
{
  const s = new Svg(SN('kom-einde-nacht'), 'Je rijdt ’s nachts een dorp uit', 'Zicht door de voorruit bij nacht. Rechts staat het bord met de doorstreepte gemeentenaam. Daarna een weg tussen velden met een onderbroken middenstreep.', { w: W, h: H });
  hemel(s, { nacht: true });
  tweestrooksweg(s, { nacht: true, midden: 'dash', kantlijn: true });
  gevels(s, -10, 4, 16, { nacht: true });
  boom(s, 7, 30, { nacht: true }); boom(s, -9, 45, { nacht: true });
  koplampen(s);
  autoVoor(s, -3.5, 70, '#888', { lichten: true });
  paal(s, 3.0, 11, [{ code: 'F3a_horizontaal', w: 1.3 }], { h: 2.6 });
  dashboard(s, { nacht: true });
  done(s, { theorieblok: 'snelheden-buiten-bebouwde-kom', bronnen: ['SNEL-001', 'SNEL-002'] });
}

// 07 2x2 rijstroken, gescheiden door markering
{
  const s = new Svg(SN('2x2-markering'), 'Weg met vier rijstroken buiten de bebouwde kom', 'Zicht door de voorruit: twee rijstroken in jouw richting en twee in de andere richting. Tussen beide richtingen ligt alleen een dubbele witte streep. Velden aan beide kanten.', { w: W, h: H });
  hemel(s, {});
  weg(s, -12.6, 1.75);
  langslijn(s, 1.45, 4, DFAR, 0.15);
  langslijn(s, -1.75, 4, DFAR, 0.12, [3, 9]);
  langslijn(s, -5.1, 4, DFAR, 0.12); langslijn(s, -5.4, 4, DFAR, 0.12);
  langslijn(s, -8.75, 4, DFAR, 0.12, [3, 9]);
  langslijn(s, -12.3, 4, DFAR, 0.15);
  boom(s, 8, 40); boom(s, 8, 70); boom(s, -18, 60);
  autoAchter(s, -3.5, 30, '#7a2b2b');
  autoVoor(s, -7, 55, '#d0d3d8'); autoVoor(s, -10.5, 90, '#2f4f6f');
  dashboard(s);
  done(s, { theorieblok: 'snelheden-buiten-bebouwde-kom', bronnen: ['SNEL-001', 'SNEL-002'] });
}

// 08 2x2 rijstroken met middenberm (geen autosnelweg)
{
  const s = new Svg(SN('2x2-middenberm'), 'Weg met vier rijstroken en een middenberm', 'Zicht door de voorruit: twee rijstroken in jouw richting; je rijdt links en haalt een auto in. Links ligt een grasberm met vangrail. Achter de berm ligt de andere rijbaan, ook met twee rijstroken en een onderbroken streep, met tegenliggers. Rechts naast de weg ligt een fietspad. Velden en bomen.', { w: W, h: H });
  // jij rijdt in de linkse rijstrook (m=0) en haalt in; rechtse strook m=3.5
  hemel(s, {});
  weg(s, -1.75, 5.25);
  weg(s, -11.45, -4.25);
  grondvlak(s, -4.25, -1.75, 4, DFAR, '#6f9e55');
  langslijn(s, -1.45, 4, DFAR, 0.15);
  langslijn(s, 1.75, 4, DFAR, 0.12, [3, 9]);
  langslijn(s, 4.95, 4, DFAR, 0.15);
  langslijn(s, -4.55, 4, DFAR, 0.15); langslijn(s, -7.85, 4, DFAR, 0.15, [3, 9]); langslijn(s, -11.15, 4, DFAR, 0.15);
  // tegenliggers op de andere rijbaan (vóór de vangrail getekend, zodat die ervoor staat)
  autoVoor(s, -6.2, 26, '#d0d3d8'); autoVoor(s, -9.5, 48, '#8a2f2f'); autoVoor(s, -6.2, 95, '#2f4f6f');
  vangrail(s, -3.0, 4.5, DFAR, 0.6);
  grondvlak(s, 6.7, 8.7, 4, DFAR, '#b35b4c');
  boom(s, 11, 25); boom(s, 11, 50); boom(s, 11, 90); boom(s, -16, 40); boom(s, -16, 75);
  autoAchter(s, 3.5, 26, '#2f5a85');
  dashboard(s);
  done(s, { theorieblok: 'snelheden-buiten-bebouwde-kom', bronnen: ['SNEL-001', 'SNEL-002'] });
}

// 09 autoweg, 1 rijstrook per richting
{
  const s = new Svg(SN('autoweg'), 'Je rijdt een autoweg op', 'Zicht door de voorruit: rechts staat een blauw bord met een witte auto. De weg heeft één rijstrook per richting, een middenstreep en kantstrepen. Velden aan beide kanten.', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { midden: 'dash', kantlijn: true });
  grondvlak(s, 1.75, 3.2, 4, DFAR, '#9da3a8');
  boom(s, 9, 30); boom(s, 9, 60); boom(s, -12, 40);
  autoAchter(s, 0, 50, '#e3e3e3');
  autoVoor(s, -3.5, 80, '#5b6b7b');
  paal(s, 3.6, 12, [{ code: 'F9', w: 1.0 }], { h: 2.7 });
  dashboard(s);
  done(s, { theorieblok: 'snelheden-autosnelweg-autoweg', bronnen: ['SNEL-001', 'SNEL-002'] });
}

// 10 zone 30 met kruispunt verderop
{
  const s = new Svg(SN('zone30-kruispunt'), 'Woonstraat met een zonebord', 'Zicht door de voorruit in een woonstraat. Rechts staat een zonebord. Verderop is een kruispunt met een zijstraat naar links en naar rechts.', { w: W, h: H });
  hemel(s, {});
  weg(s, -4.5, 1.75);
  stoep(s, 1.75, 4.0); stoep(s, -6.8, -4.5);
  zijstraat(s, 16, 22, { lm: -4.5, rm: 1.75 });
  gevels(s, 5.5, 5, 25); gevels(s, 5.5, 34, 120, { start: 2 });
  gevels(s, -8.5, 5, 25, { start: 4 }); gevels(s, -8.5, 34, 120, { start: 1 });
  autoAchter(s, 0, 32, '#bbbbbb');
  paal(s, 2.8, 10, [{ code: 'F4a', w: 0.85 }], { h: 3.0 });
  dashboard(s);
  done(s, { theorieblok: 'snelheden-zone-30', bronnen: ['SNEL-001', 'BORD-001'] });
}

// 11 einde zone 30 in de kom
{
  const s = new Svg(SN('zone30-einde'), 'Einde van een zone in de stad', 'Zicht door de voorruit in een straat met huizen. Rechts staat een bord dat het einde van een zone aanduidt. Daarna loopt de straat verder tussen de huizen.', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { kom: true, midden: 'dash' });
  gevels(s, 6, 6, 120, { start: 2 }); gevels(s, -9.5, 6, 120, { start: 5 });
  lantaarn(s, 3.8, 14); lantaarn(s, 3.8, 40);
  autoAchter(s, 0, 35, '#8e5bd1');
  paal(s, 2.8, 10, [{ code: 'F4b', w: 0.85 }], { h: 3.0 });
  dashboard(s);
  done(s, { theorieblok: 'snelheden-zone-30', bronnen: ['SNEL-001', 'SNEL-002'] });
}

// 12 schoolomgeving, school dicht
{
  const s = new Svg(SN('schoolomgeving'), 'Een straat bij een school', 'Zicht door de voorruit. Rechts staat het begin van een zone met daarboven een bord voor kinderen. Links ligt een schoolgebouw met een hek. Er is niemand op straat.', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { kom: true, midden: 'dash' });
  gevels(s, 6, 20, 120, { start: 1 });
  // school links: lang laag gebouw + hek
  gevels(s, -12, 8, 60, { len: 25, hoog: 6, kleuren: ['#d9cdb2', '#d9cdb2'] });
  for (let d = 8; d < 60; d += 1.5) { const a = P(-7.9, d), b = P(-7.9, d, 1.4); s.add(`<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="#2f6b3a" stroke-width="${f(Math.max(0.6, 0.05 * K * T(d)))}"/>`); }
  langslijn(s, -7.9, 8, 60, 0.05);
  boom(s, 7, 10);
  const [tx, ty] = P(-12, 30, 8.2); s.add(`<text x="${f(tx)}" y="${f(ty)}" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" fill="#2f3a4a" text-anchor="middle">SCHOOL</text>`);
  paal(s, 2.8, 12, [{ code: 'A23', w: 0.95 }, { code: 'F4a', w: 0.85 }], { h: 3.4 });
  dashboard(s);
  done(s, { theorieblok: 'snelheden-schoolomgeving', bronnen: ['SNEL-001', 'SNEL-002'] });
}

// 13 bord 30 met tijdsonderbord, nacht
{
  const s = new Svg(SN('bord30-uren-nacht'), 'Een straat in de bebouwde kom bij nacht', 'Zicht door de voorruit bij nacht in een straat met huizen. Rechts staat een snelheidsbord met daaronder een onderbord met uren. Straatlampen branden.', { w: W, h: H });
  hemel(s, { nacht: true });
  tweestrooksweg(s, { kom: true, nacht: true, midden: 'dash' });
  gevels(s, 6, 12, 120, { nacht: true }); gevels(s, -9.5, 10, 120, { nacht: true, start: 2 });
  lantaarn(s, 3.8, 16, { nacht: true }); lantaarn(s, 3.8, 45, { nacht: true }); lantaarn(s, -6.5, 30, { nacht: true });
  koplampen(s);
  paal(s, 2.8, 10, [{ code: 'C43_30', w: 0.8 }, { code: 'GV_Van_7_tot_19u', w: 0.9 }], { h: 2.9 });
  dashboard(s, { nacht: true });
  done(s, { theorieblok: 'borden-onderborden', bronnen: ['SNEL-001', 'BORD-001'] });
}

// 14 woonerf
{
  const s = new Svg(SN('woonerf'), 'Ingang van een straat met een blauw bord', 'Zicht door de voorruit. Rechts staat een blauw bord met huizen en spelende mensen. De straat is geplaveid zonder stoepen, met bloembakken. Er lopen mensen en een kind op straat.', { w: W, h: H });
  hemel(s, {});
  stoep(s, 1.75, 4.5, 4, 8); stoep(s, -6.5, -2.5, 4, 8);
  weg(s, -2.5, 1.75, { kleur: '#555a62' });
  grondvlak(s, -8, 5.5, 8, DFAR, '#a8826a');
  for (let d = 9; d < 120; d *= 1.12) langslijn(s, -1.25, d, d + 0.12 * d / 9, 13.5, null, '#97735d');
  gevels(s, 5.5, 9, 120, { start: 3, hoog: 6 }); gevels(s, -8, 9, 120, { start: 0, hoog: 6 });
  const bak = (m, d) => { const sc = K * T(d); const [x, y] = P(m, d); s.add(`<rect x="${f(x - 0.6 * sc)}" y="${f(y - 0.6 * sc)}" width="${f(1.2 * sc)}" height="${f(0.6 * sc)}" fill="#7a5a43"/><ellipse cx="${f(x)}" cy="${f(y - 0.7 * sc)}" rx="${f(0.7 * sc)}" ry="${f(0.35 * sc)}" fill="#3f8a3a"/>`); };
  bak(2.5, 18); bak(-4.5, 28); bak(2.8, 40);
  voetganger(s, -2.5, 32, '#e0782a', { kind: true });
  voetganger(s, 3.6, 45, '#3b5ba5');
  paal(s, 2.6, 10, [{ code: 'F12a', w: 1.2 }], { h: 2.7 });
  dashboard(s);
  done(s, { theorieblok: 'snelheden-woonerf-erf', bronnen: ['SNEL-001', 'SNEL-002'] });
}

// 15 fietsstraat met twee fietsers
{
  const s = new Svg(SN('fietsstraat'), 'Twee fietsers voor je in een straat', 'Zicht door de voorruit. Rechts staat een blauw bord met een fietser voor een auto. Voor je rijden twee fietsers naast elkaar in jouw rijrichting, rechts op de rijbaan. Je ziet hun rug en de rode achterlichten.', { w: W, h: H });
  hemel(s, {});
  weg(s, -4.0, 1.75, { kleur: '#9a4c40' });
  stoep(s, 1.75, 4); stoep(s, -6.3, -4.0);
  gevels(s, 5.5, 10, 120, { start: 4 }); gevels(s, -8.5, 10, 120, { start: 1 });
  boom(s, -6.8, 22);
  tweewieler(s, -0.35, 13, 'fiets', '#c0392b', { helm: '#f2c230' }); tweewieler(s, 0.75, 12, 'fiets', '#2a7ab8');
  paal(s, 2.8, 10, [{ code: 'F111', w: 0.8 }], { h: 3.0 });
  dashboard(s);
  done(s, { theorieblok: 'fietszone-fietsstraat', bronnen: ['SNEL-001', 'BORD-001'] });
}

// 16 voetgangerszone, ochtend
{
  const s = new Svg(SN('voetgangerszone'), 'Ingang van een winkelstraat', 'Zicht door de voorruit. Rechts staat een wit bord met een volwassene en een kind, met tekst over laden en lossen. In de winkelstraat lopen voetgangers.', { w: W, h: H });
  hemel(s, { geenWolken: true });
  grondvlak(s, -7, 6, 4, DFAR, '#b3aaa0');
  for (let d = 5; d < 120; d *= 1.18) langslijn(s, -0.5, d, d + 0.15, 13, null, '#a39a90');
  gevels(s, 6, 6, 120, { start: 0, hoog: 8, kleuren: ['#c9b79c', '#e8e0d0', '#a96f55', '#d9c3a3'] });
  gevels(s, -7, 6, 120, { start: 2, hoog: 8, kleuren: ['#e8e0d0', '#b07a5a', '#d9c3a3', '#8f6e5a'] });
  voetganger(s, -2, 16, '#c0392b'); voetganger(s, 1, 22, '#2a7ab8'); voetganger(s, -4, 30, '#8e5bd1'); voetganger(s, 3, 35, '#3f8a3a'); voetganger(s, -0.5, 45, '#e0782a', { kind: true });
  paal(s, 3.0, 12, [{ code: 'F103', w: 0.95 }], { h: 3.4 });
  dashboard(s);
  done(s, { theorieblok: 'voetgangerszone-speelstraat-woonerf', bronnen: ['BORD-001', 'SNEL-001'] });
}

// 17 kruispuntplateau met bord
{
  const s = new Svg(SN('plateau'), 'Een kruispunt op een verhoogd plateau', 'Zicht door de voorruit in een straat met huizen. Rechts staat een driehoekig gevaarsbord. Verderop ligt het kruispunt op een verhoogd plateau in rode klinkers met witte driehoeken op de helling.', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { kom: true, midden: 'dash' });
  zijstraat(s, 24, 31, { lm: -5.25, rm: 1.75 });
  grondvlak(s, -5.25, 1.75, 21, 34, '#a5503f');
  grondvlak(s, -60, -5.25, 24, 31, '#a5503f'); grondvlak(s, 1.75, 60, 24, 31, '#a5503f');
  // helling met driehoeken
  for (let m = -5.0; m < 1.7; m += 0.9) s.add(`<polygon points="${pt(P(m, 20))} ${pt(P(m + 0.6, 20))} ${pt(P(m + 0.3, 21))}" fill="#fff"/>`);
  gevels(s, 6, 6, 23, { start: 1 }); gevels(s, 6, 32, 120, { start: 3 });
  gevels(s, -9.5, 6, 23, { start: 4 }); gevels(s, -9.5, 32, 120, { start: 0 });
  paal(s, 2.8, 10, [{ code: 'A14', w: 1.0 }], { h: 2.8 });
  dashboard(s);
  done(s, { theorieblok: 'snelheden-zone-30', bronnen: ['SNEL-001', 'SNEL-007'] });
}

// 18 bord 70 in de kom, kruispunt verderop
{
  const s = new Svg(SN('bord70-kom-kruispunt'), 'Brede laan in de stad met een snelheidsbord', 'Zicht door de voorruit op een brede laan met twee rijstroken in jouw richting en huizen aan de kant. Rechts staat een snelheidsbord. Verderop is een kruispunt.', { w: W, h: H });
  hemel(s, {});
  weg(s, -5.4, 1.75);
  grondvlak(s, -8.4, -5.4, 4, DFAR, '#77a85c');
  weg(s, -15.4, -8.4);
  langslijn(s, -1.75, 4, DFAR, 0.12, [3, 9]);
  stoep(s, 1.75, 4.5);
  zijstraat(s, 22, 29, { lm: -15.4, rm: 1.75 });
  grondvlak(s, -8.4, -5.4, 22, 29, '#555a62');
  gevels(s, 7, 8, 39, { start: 2, hoog: 9 }); gevels(s, 7, 49, 140, { start: 5, hoog: 9 });
  lantaarn(s, -6.9, 15); lantaarn(s, -6.9, 35); lantaarn(s, -6.9, 70);
  boom(s, -18, 20); boom(s, -18, 35);
  autoAchter(s, -3.5, 22, '#d9d9d9');
  paal(s, 2.8, 10, [{ code: 'C43_70', w: 0.8 }], { h: 2.7 });
  dashboard(s);
  done(s, { theorieblok: 'snelheden-c43-zones', bronnen: ['SNEL-001', 'SNEL-002'] });
}

// 19 gewoon bord 30 binnen een zone 50 op een bedrijventerrein
{
  const s = new Svg(SN('bord30-in-zone50'), 'Een snelheidsbord op een bedrijventerrein', 'Zicht door de voorruit op een weg tussen loodsen en bedrijfsgebouwen. Rechts staat een rond snelheidsbord zonder onderbord. Verderop is een kruispunt met een zijweg naar links en naar rechts. Voor je rijdt een vrachtwagen.', { w: W, h: H });
  hemel(s, {});
  weg(s, -5.25, 1.75);
  langslijn(s, -1.75, D0 * 0.95, DFAR, 0.12, [3, 9]);
  for (const [a, b] of [[D0 * 0.95, 30], [37, DFAR]]) { langslijn(s, 1.45, a, b, 0.12); langslijn(s, -4.95, a, b, 0.12); }
  grondvlak(s, 1.75, 3.5, 4, 30, '#9da3a8'); grondvlak(s, 1.75, 3.5, 37, DFAR, '#9da3a8');
  zijstraat(s, 30, 37, { lm: -5.25, rm: 1.75 });
  gevels(s, 9, 8, 28, { len: 20, hoog: 8, kleuren: ['#9fb2c2', '#c9ced4'] });
  gevels(s, 9, 40, 110, { len: 35, hoog: 9, kleuren: ['#c9ced4', '#8aa0b0'] });
  gevels(s, -13, 10, 28, { len: 18, hoog: 9, kleuren: ['#c9ced4', '#8aa0b0'] });
  gevels(s, -13, 40, 110, { len: 35, hoog: 8, kleuren: ['#b7c4cf', '#9fb2c2'] });
  lantaarn(s, -6.8, 18); lantaarn(s, -6.8, 48);
  vrachtwagen(s, 0, 50);
  paal(s, 3.2, 11, [{ code: 'C43_30', w: 0.85 }], { h: 2.7 });
  dashboard(s);
  done(s, { theorieblok: 'borden-zonale-geldigheid', bronnen: ['BORD-002', 'SNEL-001'] });
}

// 20 werken op de autosnelweg, gps toont 120
{
  const s = new Svg(SN('werken-gps'), 'Werken op de autosnelweg', 'Zicht door de voorruit op een autosnelweg met oranje strepen en kegels. Links en rechts staan een bord voor werken en een snelheidsbord. Op het scherm van de navigatie staat een snelheid.', { w: W, h: H });
  hemel(s, {});
  weg(s, -5.4, 5.4);
  grondvlak(s, -7.5, -5.4, 4, DFAR, '#6f9e55');
  langslijn(s, -5.1, 4, DFAR, 0.15); langslijn(s, 5.1, 4, DFAR, 0.15);
  // oranje markering die de stroken verlegt
  langslijn(s, -1.4, 4, DFAR, 0.15, [3, 3], '#f28c1e'); langslijn(s, 1.9, 4, DFAR, 0.15, [3, 3], '#f28c1e');
  vangrail(s, -6.2, 4.5, DFAR);
  for (let d = 30; d < 200; d += 10) kegel(s, 3.8, d);
  vrachtwagen(s, 3.5, 70);
  autoAchter(s, 0, 35, '#30343a');
  paal(s, 6.0, 17, [{ code: 'A31', w: 1.3 }, { code: 'C43_70', w: 1.2 }], { h: 3.6 });
  paal(s, -6.6, 18, [{ code: 'A31', w: 1.3 }, { code: 'C43_70', w: 1.2 }], { h: 3.6 });
  dashboard(s, { gps: { pijl: 'S', tekst: 'E40  12 km', snel: '120' } });
  done(s, { theorieblok: 'snelheden-c43-zones', bronnen: ['SNEL-001', 'BORD-001'] });
}

// 21 dichte mist
{
  const s = new Svg(SN('mist'), 'Rijden in dichte mist', 'Zicht door de voorruit in dichte mist op een weg buiten de bebouwde kom. Je ziet de achterlichten van een auto voor je maar vaag. Bomen en paaltjes verdwijnen in de mist.', { w: W, h: H });
  hemel(s, { mist: true });
  tweestrooksweg(s, { midden: 'dash', kantlijn: true, kleur: '#7b8088' });
  for (let d = 8; d < 120; d += 12) { const sc = K * T(d); const [x, y] = P(2.6, d); s.add(`<rect x="${f(x - 0.06 * sc)}" y="${f(y - 1 * sc)}" width="${f(0.12 * sc)}" height="${f(1 * sc)}" fill="#f2f2f2"/><rect x="${f(x - 0.06 * sc)}" y="${f(y - 0.9 * sc)}" width="${f(0.12 * sc)}" height="${f(0.15 * sc)}" fill="#111"/>`); }
  boom(s, 6, 20, { mist: true }); boom(s, 6, 40, { mist: true }); boom(s, -9, 30, { mist: true });
  autoAchter(s, 0, 55, '#5a5f66', { gloed: true });
  mist(s, 0.92);
  // achterlichten schijnen door de mist
  { const [x, y] = P(0, 55); const sc = K * T(55); s.add(`<circle cx="${f(x - 0.68 * sc)}" cy="${f(y - 0.75 * sc)}" r="${f(0.35 * sc)}" fill="#ff3a3a" opacity="0.55"/><circle cx="${f(x + 0.68 * sc)}" cy="${f(y - 0.75 * sc)}" r="${f(0.35 * sc)}" fill="#ff3a3a" opacity="0.55"/>`); }
  dashboard(s);
  done(s, { theorieblok: 'snelheden-aangepast', bronnen: ['SNEL-001', 'SNEL-003'] });
}

// 22 hevige regen met bord 90
{
  const s = new Svg(SN('regen-bord90'), 'Hevige regen op een weg buiten de bebouwde kom', 'Zicht door een natte voorruit met ruitenwissers. Het regent hard. Rechts staat een snelheidsbord. Voor je rijdt een vrachtwagen die water opspat.', { w: W, h: H });
  hemel(s, { regen: true, grond: '#6f8c63' });
  weg(s, -5.4, 1.75, { kleur: '#3f444b' });
  grondvlak(s, -8.4, -5.4, 4, DFAR, '#5f7d55');
  weg(s, -15.4, -8.4, { kleur: '#3f444b' });
  langslijn(s, 1.45, 4, DFAR, 0.15); langslijn(s, -1.75, 4, DFAR, 0.12, [3, 9]); langslijn(s, -5.1, 4, DFAR, 0.15);
  vangrail(s, -6.9, 4.5, DFAR);
  // plassen / weerspiegeling
  grondvlak(s, -1.2, 1.2, 9, 20, '#8a96a3', 'opacity="0.35"');
  boom(s, 8, 30); boom(s, 8, 55);
  vrachtwagen(s, -3.5, 40, { spray: true });
  paal(s, 3.2, 11, [{ code: 'C43_90', w: 0.85 }], { h: 2.7 });
  regen(s);
  dashboard(s, { ruitenwisser: true });
  done(s, { theorieblok: 'snelheden-aangepast', bronnen: ['SNEL-001', 'SNEL-003'] });
}

// 23 inhaalverbod, tractor
{
  const s = new Svg(SN('inhaalverbod-tractor'), 'Een tractor voor je op een landweg', 'Zicht door de voorruit op een weg tussen velden met een onderbroken middenstreep. Rechts staat een rond rood-wit bord met twee auto’s. Voor je rijdt een groene tractor.', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { midden: 'dash' });
  grondvlak(s, 4, 60, 20, DFAR, '#b59d5a', 'opacity="0.6"');
  boom(s, -9, 25); boom(s, -9, 60); boom(s, 10, 90);
  tractor(s, 0, 16);
  paal(s, 2.9, 11, [{ code: 'C35', w: 0.85 }], { h: 2.7 });
  dashboard(s);
  done(s, { theorieblok: 'borden-verbod-manoeuvres-snelheid', bronnen: ['BORD-001'] });
}

// 24 inhaalverbod, motorfiets
{
  const s = new Svg(SN('inhaalverbod-motor'), 'Een motorrijder voor je', 'Zicht door de voorruit op een weg met bomen aan beide kanten en een onderbroken middenstreep. Rechts staat een rond rood-wit bord met twee auto’s. Voor je rijdt een motorrijder in een leren jas, met een breed achterwiel, een uitlaat en een nummerplaat.', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { midden: 'dash', kantlijn: true });
  for (let d = 10; d < 150; d += 14) { boom(s, 4.5, d); boom(s, -8, d + 6); }
  tweewieler(s, 0.2, 11, 'moto', '#3b2a22');
  paal(s, 2.9, 10, [{ code: 'C35', w: 0.85 }], { h: 2.7 });
  dashboard(s);
  done(s, { theorieblok: 'borden-verbod-manoeuvres-snelheid', bronnen: ['BORD-001'] });
}

// 25 gps zegt links, bord verplicht rechtdoor
{
  const s = new Svg(SN('gps-rechtdoor'), 'Je gps wijst naar links', 'Zicht door de voorruit op een kruispunt met een zijstraat naar links en naar rechts. Op het kruispunt staat een rond blauw bord met een witte pijl. Op het scherm van de navigatie wijst de route naar links.', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { kom: true, midden: 'dash' });
  zijstraat(s, 18, 25, { lm: -5.25, rm: 1.75 });
  gevels(s, 6, 5, 17, { start: 1 }); gevels(s, 6, 26, 120, { start: 3 });
  gevels(s, -9.5, 5, 17, { start: 4 }); gevels(s, -9.5, 26, 120, { start: 0 });
  paal(s, 2.4, 17, [{ code: 'D1a', w: 0.9 }], { h: 2.5 });
  dashboard(s, { gps: { pijl: 'L', tekst: '↰  50 m' } });
  done(s, { theorieblok: 'borden-gebod', bronnen: ['BORD-001'] });
}

// 26 verboden toegang, uitgezonderd plaatselijk verkeer
{
  const s = new Svg(SN('plaatselijk-verkeer'), 'Ingang van een smalle straat', 'Zicht door de voorruit op de ingang van een smalle woonstraat. Rechts staat een rond bord met rode rand en een wit midden, met een onderbord. Achter je ligt een drukke weg.', { w: W, h: H });
  hemel(s, {});
  weg(s, -3.0, 1.75);
  stoep(s, 1.75, 3.4); stoep(s, -4.6, -3.0);
  gevels(s, 4.4, 9, 120, { start: 2, hoog: 6 }); gevels(s, -5.6, 9, 120, { start: 5, hoog: 6 });
  autoAchter(s, -2.3, 30, '#556b2f');
  paal(s, 2.5, 9, [{ code: 'C3', w: 0.8 }, { code: 'GIV_Uitgezonderd_plaatselijk_verkeer', w: 0.95 }], { h: 2.9 });
  dashboard(s);
  done(s, { theorieblok: 'borden-onderborden', bronnen: ['BORD-001'] });
}

// 27 dubbele streep: doorlopend aan jouw kant
{
  const s = new Svg(SN('dubbele-streep'), 'Een trage bestelwagen voor je', 'Zicht door de voorruit op een weg tussen velden. In het midden ligt een dubbele streep: de streep aan jouw kant is doorlopend, de streep aan de andere kant is onderbroken. Voor je rijdt een witte bestelwagen. Er is geen tegenligger.', { w: W, h: H });
  hemel(s, {});
  weg(s, -5.4, 1.75);
  langslijn(s, -1.6, 4, DFAR, 0.15);
  langslijn(s, -2.05, 4, DFAR, 0.15, [3, 9]);
  langslijn(s, 1.45, 4, DFAR, 0.12);
  boom(s, 8, 30); boom(s, -11, 45); boom(s, 9, 80);
  bestelwagen(s, 0, 15);
  dashboard(s);
  done(s, { theorieblok: 'markeringen-strepen', bronnen: ['BORD-001'] });
}

// 28 voorsorteerpijlen, jij in de linkerstrook
{
  const s = new Svg(SN('voorsorteren'), 'Voorsorteren voor een kruispunt', 'Zicht door de voorruit vlak voor een kruispunt. Er zijn twee rijstroken in jouw richting met pijlen op het wegdek: in jouw strook een pijl naar links, in de strook rechts van je een pijl rechtdoor. Tussen de stroken ligt een doorlopende streep. De navigatie wijst rechtdoor.', { w: W, h: H });
  hemel(s, {});
  weg(s, -8.75, 5.25);
  langslijn(s, -1.75, 4, 30, 0.15); langslijn(s, -1.75, 42, DFAR, 0.12, [3, 9]);
  langslijn(s, 1.75, 4, 30, 0.15);
  langslijn(s, 4.95, 4, 30, 0.12);
  stoep(s, 5.25, 8, 4, 30); stoep(s, 5.25, 8, 42, DFAR); stoep(s, -11.5, -8.75, 4, 30); stoep(s, -11.5, -8.75, 42, DFAR);
  zijstraat(s, 31, 41, { lm: -8.75, rm: 5.25 });
  s.add(`<polygon points="${pt(P(-1.75, 30.2))} ${pt(P(5.25, 30.2))} ${pt(P(5.25, 30.8))} ${pt(P(-1.75, 30.8))}" fill="#fff"/>`);
  // pijlen op het wegdek: lange schacht in de rijrichting, kop naar links of rechtdoor
  const pijl = (m, d, soort) => {
    const pts = soort === 'L'
      ? [[m - 0.15, d], [m - 0.15, d + 4.2], [m - 0.9, d + 4.2], [m - 0.9, d + 3.4], [m - 1.5, d + 4.6], [m - 0.9, d + 5.8], [m - 0.9, d + 5.0], [m + 0.15, d + 5.0], [m + 0.15, d]]
      : [[m - 0.12, d], [m - 0.12, d + 6], [m - 0.42, d + 6], [m, d + 9], [m + 0.42, d + 6], [m + 0.12, d + 6], [m + 0.12, d]];
    s.add(`<polygon points="${pts.map((p) => pt(P(p[0], p[1]))).join(' ')}" fill="#fff"/>`);
  };
  pijl(0.2, 9, 'L'); pijl(0.2, 20, 'L'); pijl(3.5, 8, 'S'); pijl(3.5, 19.5, 'S');
  gevels(s, 9, 6, 30, { start: 2 }); gevels(s, 9, 42, 130, { start: 4 });
  gevels(s, -12.5, 6, 30, { start: 1 }); gevels(s, -12.5, 42, 130, { start: 3 });
  autoAchter(s, 3.5, 34, '#c9a227', { rem: true });
  autoVoor(s, -5.2, 50, '#8e5bd1');
  dashboard(s, { gps: { pijl: 'S', tekst: '↑  rechtdoor' } });
  done(s, { theorieblok: 'markeringen-dwars-pijlen', bronnen: ['BORD-001'] });
}

// 29 geparkeerde bromfiets (scooter), geen bord in beeld
{
  const s = new Svg(SN('bromfiets'), 'Een geparkeerde scooter', 'Een straat met huizen. Rechts op het voetpad staat een geparkeerde scooter in zijaanzicht, met zitbank, voetplank, kleine wielen en een klein nummerplaatje achteraan. Er staat geen verkeersbord in beeld.', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { kom: true, midden: 'dash' });
  gevels(s, 6, 9, 120, { start: 3 }); gevels(s, -9.5, 6, 120, { start: 1 });
  lantaarn(s, 3.8, 22); lantaarn(s, 3.8, 50);
  autoAchter(s, 0, 40, '#7f8c8d');
  autoVoor(s, -3.5, 60, '#2f6fd6');
  scooterZij(s, 2.75, 9, '#c0392b');
  done(s, { theorieblok: 'snelheden-voertuigtype', bronnen: ['SNEL-001', 'SNEL-002'] });
}

// 30 bord 30 boven het bord van de bebouwde kom
{
  const s = new Svg(SN('kom-met-30'), 'Je rijdt een gemeente binnen', 'Zicht door de voorruit. Rechts staat het bord met de naam van de gemeente, met daarboven een snelheidsbord. Verderop huizen.', { w: W, h: H });
  hemel(s, {});
  tweestrooksweg(s, { midden: 'dash', kantlijn: true });
  grondvlak(s, 1.75, 3.5, 12, DFAR, '#b9b8b2');
  gevels(s, 6.5, 22, 120, { start: 0 }); gevels(s, -10, 18, 120, { start: 4 });
  boom(s, 7, 8); boom(s, -9, 12);
  autoVoor(s, -3.5, 45, '#ececec');
  paal(s, 3.0, 12, [{ code: 'C43_30', w: 0.85 }, { code: 'F1a_horizontaal', w: 1.3 }], { h: 3.5 });
  dashboard(s);
  done(s, { theorieblok: 'snelheden-bebouwde-kom', bronnen: ['SNEL-001', 'BORD-001'] });
}

// index wegschrijven
const out = path.join(ROOT, 'data', 'schemas-extra-examen-snelheid.json');
REG.sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(out, JSON.stringify(REG, null, 1) + '\n');
console.log('scènes:', REG.length, '->', path.relative(ROOT, out));
