'use strict';
// Extra schema's voor hoofdstuk 'Ongeval en EHBO' (les 4).
// Genereert site/img/schemas/schema-ongeval4-*.svg en data/schemas-extra-les4-ongeval.json (type 'uitleg').
// Gebruik: node scripts/schemas/les4-ongeval.js
// Regels: rechts rijdend verkeer, geen bordcodes of artikelnummers in zichtbare tekst, elke SVG heeft <title> + <desc>.
// Bronnen (gecontroleerd december 2026):
//  - KB 1 december 1975 (wegcode), artikelen over pech, ongeval en uitrusting (ONGE-001)
//  - Wegverkeerswet, vluchtmisdrijf (wegcode.be)
//  - Rode Kruis-Vlaanderen, affiches mei 2026: vier stappen, reanimeren en defibrilleren, brandwonden, bloedingen
//  - vlaanderen.be/noodoproepen en 112.be
//  - mobilit.belgium.be (Code van de openbare weg) en wegcode.be-nieuws 9/12/2026 (uitstel naar 1 januari 2028)
// De tekenhulpen (kaarten, panelen, pictogrammen) zijn overgenomen uit extra-c.js, zodat de stijl gelijk blijft.
const fs = require('fs');
const path = require('path');
const { Svg, C, esc, f, ROOT } = require('./lib');

const INK = '#1c2230', RED = '#d63a3a', GRN = '#2f9e5a', ORG = '#f08a1c', BLU = '#2f6fd6', YEL = '#f2c230';
const SKIN = '#f1c9a5', GREY = '#8a8f98', LG = '#e6e8ec', GLASS = '#cfe6f7', MUTE = '#4d5668', PAPER = '#fffdf7', LINE = '#d9d4c4';
const FONTF = 'font-family="Segoe UI, Helvetica, Arial, sans-serif"';

const THEORIE = {};
for (const fn of fs.readdirSync(path.join(ROOT, 'data', 'theorie'))) {
  if (!fn.endsWith('.json')) continue;
  const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'theorie', fn), 'utf8'));
  for (const b of d.blokken || []) THEORIE[b.id] = b;
}
const LIST = [];

// ---------- tekstmeting en omslag ----------
function tw(str, size, weight = 600) {
  let w = 0;
  for (const ch of String(str)) {
    if (" .,:;'|!ijl".includes(ch)) w += 0.29;
    else if ('ftrI()-/'.includes(ch)) w += 0.39;
    else if ('mwMW%@'.includes(ch)) w += 0.88;
    else if (ch >= 'A' && ch <= 'Z') w += 0.65;
    else if (ch >= '0' && ch <= '9') w += 0.57;
    else w += 0.54;
  }
  return w * size * (weight >= 700 ? 1.05 : 1);
}
function wrap(str, maxW, size, weight = 600) {
  const out = [];
  for (const par of String(str).split('\n')) {
    let cur = '';
    for (const wd of par.split(' ')) {
      const t = cur ? cur + ' ' + wd : wd;
      if (cur && tw(t, size, weight) > maxW) { out.push(cur); cur = wd; } else cur = t;
    }
    out.push(cur);
  }
  return out;
}
function tx(s, x, y, str, o = {}) {
  const size = o.size || 17, weight = o.weight || 500, lh = o.lh || 1.22;
  const lines = o.maxW ? wrap(str, o.maxW, size, weight) : String(str).split('\n');
  const anchor = o.anchor || 'middle';
  const tspans = lines.map((l, i) => `<tspan x="${f(x)}" dy="${i === 0 ? 0 : f(size * lh)}">${esc(l)}</tspan>`).join('');
  s.add(`<text x="${f(x)}" y="${f(y)}" ${FONTF} font-size="${size}" font-weight="${weight}" fill="${o.fill || INK}" text-anchor="${anchor}">${tspans}</text>`);
  return y + (lines.length - 1) * size * lh;
}

// ---------- basis ----------
function make(naam, title, desc, h, o = {}) {
  const s = new Svg(naam, title, desc, { w: 800, h, bg: o.bg || PAPER });
  s.titel(title, o.sub);
  s.top = o.sub ? 66 : 48;
  return s;
}
function card(s, x, y, w, h, o = {}) {
  s.add(`<rect x="${f(x + 2)}" y="${f(y + 4)}" width="${f(w)}" height="${f(h)}" rx="${o.rx || 14}" fill="#1c2230" opacity=".10"/>`);
  s.add(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${o.rx || 14}" fill="${o.fill || '#fff'}" stroke="${o.stroke || LINE}" stroke-width="${o.sw || 2}"/>`);
}
function badge(s, x, y, n, col = INK, r = 15) {
  s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${col}" stroke="#fff" stroke-width="2.5"/>`);
  tx(s, x, y + r * 0.37, String(n), { size: r * 1.15, weight: 800, fill: '#fff' });
}
function chevron(s, x, y, col = GREY) { s.add(`<path d="M${f(x - 5)} ${f(y - 11)} L${f(x + 6)} ${f(y)} L${f(x - 5)} ${f(y + 11)}" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`); }
function down(s, x, y1, y2, col = GREY) { s.add(`<path d="M${f(x)} ${f(y1)} V${f(y2 - 4)} M${f(x - 10)} ${f(y2 - 14)} L${f(x)} ${f(y2 - 3)} L${f(x + 10)} ${f(y2 - 14)}" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`); }
function banner(s, y, text, col = INK, o = {}) {
  const size = o.size || 18, maxW = (o.w || 744) - 36, lines = wrap(text, maxW, size, 700);
  const h = lines.length * size * 1.22 + 22;
  s.add(`<rect x="${o.x || 28}" y="${f(y)}" width="${o.w || 744}" height="${f(h)}" rx="12" fill="${col}"/>`);
  tx(s, (o.x || 28) + (o.w || 744) / 2, y + 11 + size * 0.95, text, { size, weight: 700, fill: o.fg || '#fff', maxW });
  return y + h;
}
function pic(s, name, cx, cy, size = 64, arg) {
  const g = PIC[name];
  if (!g) throw new Error('pictogram ontbreekt: ' + name);
  s.add(`<g transform="translate(${f(cx - size / 2)} ${f(cy - size / 2)}) scale(${f(size / 100)})">${g(arg)}</g>`);
}
function tick(s, x, y, ok = true, r = 13) {
  if (ok) s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${GRN}"/><path d="M${f(x - r * 0.45)} ${f(y)} L${f(x - r * 0.1)} ${f(y + r * 0.38)} L${f(x + r * 0.5)} ${f(y - r * 0.38)}" fill="none" stroke="#fff" stroke-width="${r * 0.28}" stroke-linecap="round" stroke-linejoin="round"/>`);
  else s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${RED}"/><path d="M${f(x - r * 0.4)} ${f(y - r * 0.4)} L${f(x + r * 0.4)} ${f(y + r * 0.4)} M${f(x + r * 0.4)} ${f(y - r * 0.4)} L${f(x - r * 0.4)} ${f(y + r * 0.4)}" fill="none" stroke="#fff" stroke-width="${r * 0.28}" stroke-linecap="round"/>`);
}
// rij kaarten: items {n,pic,kop,tekst,kleur,fill}
function cards(s, y, items, o = {}) {
  const n = items.length, gap = o.gap == null ? 14 : o.gap, x0 = o.x == null ? 28 : o.x, W = o.w || 744;
  const w = (W - gap * (n - 1)) / n, pad = 12, hs = o.headSize || 19, bs = o.bodySize || 16, picH = o.pic == null ? 64 : o.pic;
  const m = items.map((it) => ({ hl: wrap(it.kop || '', w - 2 * pad, hs, 700), bl: it.tekst ? wrap(it.tekst, w - 2 * pad, bs, 500) : [] }));
  let H = 0;
  items.forEach((it, i) => {
    const top = (it.n != null ? 14 : 10) + (it.pic || it.picFn ? picH + 8 : 0);
    const hh = top + m[i].hl.length * hs * 1.2 + (m[i].bl.length ? 6 + m[i].bl.length * bs * 1.24 : 0) + pad + 2;
    H = Math.max(H, hh);
  });
  if (o.minH) H = Math.max(H, o.minH);
  items.forEach((it, i) => {
    const x = x0 + i * (w + gap);
    card(s, x, y, w, H, { fill: it.fill || '#fff', stroke: it.kleur ? it.kleur : LINE, sw: it.kleur ? 3 : 2 });
    let cy = y + (it.n != null ? 14 : 10);
    if (it.pic) pic(s, it.pic, x + w / 2, cy + picH / 2, picH, it.picArg);
    if (it.picFn) it.picFn(s, x + w / 2, cy + picH / 2, picH);
    if (it.pic || it.picFn) cy += picH + 8;
    const by = tx(s, x + w / 2, cy + hs * 0.95, it.kop || '', { size: hs, weight: 700, maxW: w - 2 * pad, fill: it.kleur || INK });
    if (m[i].bl.length) tx(s, x + w / 2, by + 6 + bs * 1.05, it.tekst, { size: bs, weight: 500, maxW: w - 2 * pad, fill: MUTE });
    if (it.n != null) badge(s, x + 20, y + 20, it.n, it.kleur || INK);
    if (o.arrows && i < n - 1) chevron(s, x + w + gap / 2, y + H / 2);
  });
  return { bottom: y + H, H, w };
}
// paneel met kopbalk en rijen {pic?,ok?,nr?,tekst}
function panel(s, x, y, w, o) {
  const size = o.size || 17, iconW = 44, pad = 14;
  const rows = o.rows.map((r) => ({ ...r, lines: wrap(r.tekst, w - 2 * pad - iconW - 4, size, r.vet ? 700 : 500) }));
  const rh = rows.map((r) => Math.max(40, r.lines.length * size * 1.22 + 16));
  const kopLines = wrap(o.kop, o.hpic ? w - 80 : w - 24, 20, 700);
  const hh = Math.max(kopLines.length * 24 + 16, o.hpic ? 52 : 0);
  const H = hh + rh.reduce((a, b) => a + b, 0) + 8;
  const Hh = Math.max(H, o.minH || 0);
  card(s, x, y, w, Hh, { fill: o.fill || '#fff', stroke: o.kleur || LINE, sw: 2.5 });
  s.add(`<path d="M${f(x)} ${f(y + hh)} V${f(y + 14)} Q${f(x)} ${f(y)} ${f(x + 14)} ${f(y)} H${f(x + w - 14)} Q${f(x + w)} ${f(y)} ${f(x + w)} ${f(y + 14)} V${f(y + hh)} Z" fill="${o.kleur || INK}"/>`);
  if (o.hpic) {
    s.add(`<circle cx="${f(x + 34)}" cy="${f(y + hh / 2)}" r="22" fill="#fff"/>`);
    pic(s, o.hpic, x + 34, y + hh / 2, 32, o.hpicArg);
    tx(s, x + 34 + 22 + (w - 56) / 2, y + hh / 2 + 7 - (kopLines.length - 1) * 12, o.kop, { size: 20, weight: 700, fill: '#fff', maxW: w - 80 });
  } else tx(s, x + w / 2, y + 8 + 19, o.kop, { size: 20, weight: 700, fill: '#fff', maxW: w - 24 });
  let cy = y + hh + 4;
  rows.forEach((r, i) => {
    const mid = cy + rh[i] / 2;
    if (r.ok != null) tick(s, x + pad + iconW / 2, mid, r.ok, 13);
    else if (r.nr != null) badge(s, x + pad + iconW / 2, mid, r.nr, o.kleur || INK, 13);
    else if (r.pic) pic(s, r.pic, x + pad + iconW / 2, mid, 38, r.picArg);
    tx(s, x + pad + iconW + 4, mid - (r.lines.length - 1) * size * 0.61 + size * 0.34, r.tekst, { size, weight: r.vet ? 700 : 500, anchor: 'start', maxW: w - 2 * pad - iconW - 4 });
    cy += rh[i];
    if (i < rows.length - 1) s.add(`<line x1="${f(x + pad)}" y1="${f(cy)}" x2="${f(x + w - pad)}" y2="${f(cy)}" stroke="${LINE}" stroke-width="1.5"/>`);
  });
  return y + Hh;
}
function panels(s, y, list) {
  const dummy = { add() {} };
  const H = Math.max(...list.map((p) => panel(dummy, p.x, y, p.w, { ...p.o, minH: 0 }) - y));
  let bottom = y;
  list.forEach((p) => { bottom = Math.max(bottom, panel(s, p.x, y, p.w, { ...p.o, minH: H })); });
  return bottom;
}
function fit(s, bottom) {
  s.h = Math.ceil(bottom + 18);
  s.b[0] = `<rect width="${s.w}" height="${s.h}" fill="${s.bg}"/>`;
}
function end(s, bottom, tb, bron) {
  if (bottom != null) fit(s, bottom);
  if (tb && !THEORIE[tb]) throw new Error('theorieblok bestaat niet: ' + tb);
  const e = s.finish({ theorieblok: tb, bronnen: bron || ['ONGE-001'] });
  e.type = 'uitleg';
  LIST.push(e);
  return e;
}

// ---------- pictogrammen (100x100) ----------
const sk = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const person = (x, y, k, col) => `<g transform="translate(${x} ${y}) scale(${k})"><circle cx="0" cy="-30" r="11" fill="${SKIN}" ${sk(3 / k)}/><path d="M-22 22 V-6 A22 22 0 0 1 22 -6 V22 Z" fill="${col}" ${sk(3 / k)}/></g>`;
const star = (cx, cy, R, r) => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; p.push(f(cx + rr * Math.cos(a)) + ',' + f(cy + rr * Math.sin(a))); } return p.join(' '); };
const PIC = {
  driehoek: () => `<polygon points="50,10 93,86 7,86" fill="${RED}" ${sk()}/><polygon points="50,36 72,75 28,75" fill="#fff" ${sk(2.5)}/>`,
  hesje: () => `<path d="M32 12 L42 12 Q50 26 58 12 L68 12 L90 32 L79 46 L72 41 L72 88 L28 88 L28 41 L21 46 L10 32 Z" fill="#e8f21f" ${sk()}/><rect x="28" y="56" width="44" height="8" fill="#f4f4f4"/><rect x="28" y="72" width="44" height="8" fill="#f4f4f4"/><path d="M42 12 Q50 26 58 12" fill="none" ${sk(2.5)}/>`,
  verbanddoos: () => `<rect x="14" y="30" width="72" height="54" rx="9" fill="${GRN}" ${sk()}/><path d="M38 30 V22 H62 V30" fill="none" ${sk(4)}/><rect x="45" y="42" width="10" height="30" fill="#fff"/><rect x="35" y="52" width="30" height="10" fill="#fff"/>`,
  tel112: () => `<rect x="26" y="6" width="48" height="88" rx="9" fill="${INK}"/><rect x="31" y="16" width="38" height="62" rx="2" fill="${GLASS}"/><text x="50" y="55" text-anchor="middle" ${FONTF} font-size="19" font-weight="800" fill="${INK}">112</text><circle cx="50" cy="86" r="3.5" fill="#888"/>`,
  tel101: () => `<rect x="26" y="6" width="48" height="88" rx="9" fill="${INK}"/><rect x="31" y="16" width="38" height="62" rx="2" fill="${GLASS}"/><text x="50" y="55" text-anchor="middle" ${FONTF} font-size="19" font-weight="800" fill="${INK}">101</text><circle cx="50" cy="86" r="3.5" fill="#888"/>`,
  app: () => `<rect x="26" y="6" width="48" height="88" rx="9" fill="${INK}"/><rect x="31" y="16" width="38" height="62" rx="2" fill="${GLASS}"/><rect x="36" y="22" width="12" height="12" rx="3" fill="${RED}"/><rect x="52" y="22" width="12" height="12" rx="3" fill="${GRN}"/><rect x="36" y="40" width="12" height="12" rx="3" fill="${BLU}"/><rect x="52" y="40" width="12" height="12" rx="3" fill="${ORG}"/><circle cx="50" cy="86" r="3.5" fill="#888"/>`,
  ambulance: () => `<rect x="5" y="32" width="62" height="42" rx="5" fill="#fff" ${sk()}/><path d="M67 42 H85 L95 57 V74 H67 Z" fill="#fff" ${sk()}/><path d="M73 46 H83 L89 56 H73 Z" fill="${GLASS}"/><rect x="31" y="40" width="8" height="26" fill="${RED}"/><rect x="22" y="49" width="26" height="8" fill="${RED}"/><rect x="40" y="24" width="14" height="8" rx="2" fill="${BLU}"/><circle cx="24" cy="76" r="9" fill="${INK}"/><circle cx="24" cy="76" r="3.5" fill="#ccc"/><circle cx="80" cy="76" r="9" fill="${INK}"/><circle cx="80" cy="76" r="3.5" fill="#ccc"/>`,
  politie: () => `<path d="M50 6 L87 19 V48 C87 70 71 85 50 94 C29 85 13 70 13 48 V19 Z" fill="${BLU}" ${sk()}/><polygon points="${star(50, 48, 22, 9)}" fill="#fff"/>`,
  vlam: () => `<path d="M50 5 C55 27 80 38 80 62 C80 80 67 94 50 94 C33 94 20 80 20 62 C20 48 31 40 36 27 C42 35 44 39 47 46 C52 36 51 22 50 5 Z" fill="${ORG}" ${sk()}/><path d="M50 52 C56 62 64 66 64 76 C64 85 58 90 50 90 C42 90 36 85 36 76 C36 68 46 62 50 52 Z" fill="${YEL}"/>`,
  gsm: () => `<rect x="28" y="6" width="44" height="88" rx="9" fill="${INK}"/><rect x="33" y="16" width="34" height="62" rx="2" fill="${GLASS}"/><rect x="40" y="30" width="20" height="36" rx="3" fill="#fff" ${sk(2.5)}/><rect x="46" y="25" width="8" height="5" rx="1" fill="${INK}"/><rect x="43" y="40" width="14" height="23" rx="1.5" fill="${GRN}"/><circle cx="50" cy="86" r="3.5" fill="#888"/>`,
  praatpaal: () => `<rect x="34" y="12" width="32" height="78" rx="6" fill="${ORG}" ${sk()}/><rect x="40" y="20" width="20" height="16" rx="3" fill="#fff"/><circle cx="50" cy="50" r="8" fill="#fff" ${sk(2.5)}/><rect x="40" y="64" width="20" height="14" rx="3" fill="${INK}"/>`,
  pin: () => `<path d="M50 94 C30 64 22 54 22 38 A28 28 0 0 1 78 38 C78 54 70 64 50 94 Z" fill="${RED}" ${sk()}/><circle cx="50" cy="38" r="11" fill="#fff"/>`,
  mensen: () => `${person(32, 56, 0.85, '#2d4a8a')}${person(68, 56, 0.85, '#c0562b')}`,
  persoon: (c) => `${person(50, 56, 1.1, c || '#2d4a8a')}`,
  hart: () => `<path d="M50 88 C8 58 12 20 34 20 C44 20 50 28 50 32 C50 28 56 20 66 20 C88 20 92 58 50 88 Z" fill="${RED}" ${sk()}/>`,
  klok: () => `<circle cx="50" cy="50" r="40" fill="#fff" ${sk(4)}/><path d="M50 50 V24 M50 50 L68 60" fill="none" ${sk(5)}/><circle cx="50" cy="50" r="4" fill="${INK}"/>`,
  euro: () => `<circle cx="50" cy="50" r="40" fill="${YEL}" ${sk(4)}/><text x="50" y="66" text-anchor="middle" ${FONTF} font-size="48" font-weight="800" fill="${INK}">€</text>`,
  idkaart: () => `<rect x="6" y="22" width="88" height="56" rx="8" fill="#fff" ${sk(3.5)}/><rect x="14" y="32" width="26" height="32" rx="3" fill="${GLASS}" ${sk(2)}/><circle cx="27" cy="43" r="5.5" fill="${SKIN}"/><path d="M18 64 Q27 50 36 64 Z" fill="${SKIN}"/><path d="M50 36 H84 M50 48 H84 M50 60 H72" ${sk(3.5)} fill="none"/>`,
  auto: (c) => `<path d="M6 64 V52 Q6 46 12 45 L24 42 L35 27 Q37 25 41 25 H63 Q67 25 69 28 L79 41 L89 44 Q95 45 95 52 V64 Z" fill="${c || '#d64545'}" ${sk()}/><path d="M39 30 H48 V41 H31 Z M54 30 H64 L72 41 H54 Z" fill="${GLASS}" ${sk(1.5)}/><circle cx="27" cy="67" r="10" fill="${INK}"/><circle cx="27" cy="67" r="4" fill="#ccc"/><circle cx="75" cy="67" r="10" fill="${INK}"/><circle cx="75" cy="67" r="4" fill="#ccc"/>`,
  autoachter: () => `<rect x="12" y="42" width="76" height="36" rx="10" fill="#d64545" ${sk()}/><path d="M24 42 L30 20 H70 L76 42 Z" fill="#d64545" ${sk()}/><path d="M33 24 H67 L71 40 H29 Z" fill="${GLASS}"/><rect x="10" y="52" width="16" height="12" rx="4" fill="${ORG}" ${sk(2)}/><rect x="74" y="52" width="16" height="12" rx="4" fill="${ORG}" ${sk(2)}/><rect x="38" y="58" width="24" height="12" rx="2" fill="#fff" ${sk(2)}/><rect x="18" y="78" width="14" height="10" rx="3" fill="${INK}"/><rect x="68" y="78" width="14" height="10" rx="3" fill="${INK}"/><g stroke="${ORG}" stroke-width="3.5" stroke-linecap="round"><path d="M4 50 L-2 46 M4 58 L-3 58 M96 50 L102 46 M96 58 L103 58"/></g>`,
  gebouw: () => `<polygon points="50,8 94,32 6,32" fill="#c9c9c4" ${sk()}/><rect x="14" y="36" width="72" height="8" fill="#e6e6e2" ${sk(2.5)}/><g fill="#f4f4f0" ${sk(2.5)}><rect x="20" y="46" width="10" height="32"/><rect x="40" y="46" width="10" height="32"/><rect x="60" y="46" width="10" height="32"/></g><rect x="8" y="78" width="84" height="10" fill="#c9c9c4" ${sk(2.5)}/>`,
  hamer: () => `<g transform="rotate(-35 50 50)"><rect x="46" y="30" width="8" height="62" rx="3" fill="#8a5a32" ${sk(2.5)}/><rect x="24" y="14" width="52" height="22" rx="5" fill="#6b4423" ${sk(3)}/></g><rect x="14" y="82" width="46" height="8" rx="3" fill="#6b4423" ${sk(2.5)}/>`,
  kraan: () => `<path d="M10 30 H52 Q66 30 66 44 V50" fill="none" ${sk(9)}/><rect x="52" y="48" width="28" height="9" rx="3" fill="${GREY}" ${sk(2.5)}/><path d="M22 30 V18 M12 18 H32" fill="none" ${sk(6)}/><g fill="${BLU}" ${sk(1.5)}><path d="M66 62 C60 72 60 78 66 78 C72 78 72 72 66 62 Z"/><path d="M66 82 C61 90 61 95 66 95 C71 95 71 90 66 82 Z"/><path d="M50 74 C46 80 46 85 50 85 C54 85 54 80 50 74 Z"/></g>`,
  verband: () => `<ellipse cx="50" cy="60" rx="34" ry="22" fill="#fff" ${sk(3.5)}/><ellipse cx="50" cy="52" rx="34" ry="22" fill="#fff" ${sk(3.5)}/><ellipse cx="50" cy="52" rx="14" ry="8" fill="${LG}" ${sk(2.5)}/><path d="M84 52 L96 80 L72 78" fill="#fff" ${sk(3)}/>`,
  verbod: () => `<circle cx="50" cy="50" r="42" fill="none" stroke="${RED}" stroke-width="9"/><path d="M20 80 L80 20" stroke="${RED}" stroke-width="9" stroke-linecap="round"/>`,
  handstop: () => `<rect x="22" y="44" width="56" height="42" rx="14" fill="${SKIN}" ${sk()}/><g fill="${SKIN}" ${sk(3)}><rect x="22" y="14" width="12" height="42" rx="6"/><rect x="36" y="8" width="12" height="46" rx="6"/><rect x="50" y="10" width="12" height="44" rx="6"/><rect x="64" y="18" width="12" height="38" rx="6"/></g><path d="M22 62 L8 50 Q4 44 12 44 L26 54" fill="${SKIN}" ${sk(3)}/>`,
  schild: () => `<path d="M50 6 L87 19 V48 C87 70 71 85 50 94 C29 85 13 70 13 48 V19 Z" fill="${GRN}" ${sk()}/><path d="M32 50 L45 63 L70 36" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`,
  adem: () => `<g fill="none" stroke="${BLU}" stroke-width="7" stroke-linecap="round"><path d="M14 30 Q32 18 50 30 T86 30"/><path d="M14 52 Q32 40 50 52 T86 52"/><path d="M14 74 Q32 62 50 74 T86 74"/></g>`,
  aed: () => `<rect x="10" y="22" width="80" height="62" rx="10" fill="${GRN}" ${sk()}/><path d="M36 22 V14 H64 V22" fill="none" ${sk(4)}/><path d="M50 70 C28 54 30 38 40 38 C46 38 50 43 50 45 C50 43 54 38 60 38 C70 38 72 54 50 70 Z" fill="#fff"/><path d="M54 44 L46 54 H54 L46 64" fill="none" stroke="${YEL}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
  liggend: () => `<circle cx="16" cy="58" r="10" fill="${SKIN}" ${sk()}/><rect x="28" y="50" width="36" height="16" rx="8" fill="#2d4a8a" ${sk()}/><rect x="62" y="52" width="32" height="12" rx="6" fill="#4a4f57" ${sk()}/>`,
  compressie: () => `<circle cx="16" cy="70" r="9" fill="${SKIN}" ${sk()}/><rect x="26" y="62" width="40" height="16" rx="8" fill="#2d4a8a" ${sk()}/><rect x="64" y="64" width="30" height="12" rx="6" fill="#4a4f57" ${sk()}/><path d="M44 8 V54" stroke="${RED}" stroke-width="9" stroke-linecap="round"/><path d="M30 40 L44 56 L58 40" fill="none" stroke="${RED}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`,
  handschoen: () => `<rect x="26" y="46" width="48" height="42" rx="14" fill="#6cc4e8" ${sk()}/><g fill="#6cc4e8" ${sk(3)}><rect x="26" y="14" width="11" height="40" rx="5.5"/><rect x="39" y="8" width="11" height="44" rx="5.5"/><rect x="52" y="10" width="11" height="42" rx="5.5"/><rect x="65" y="18" width="11" height="36" rx="5.5"/></g>`,
  druk: () => `<circle cx="50" cy="66" r="18" fill="${RED}" opacity=".85"/><path d="M50 8 V44 M34 30 L50 46 L66 30" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><rect x="14" y="78" width="72" height="12" rx="6" fill="${SKIN}" ${sk(2.5)}/>`,
  neus: () => `<path d="M30 14 C48 14 60 24 62 40 L74 58 Q66 64 60 62 C60 72 52 78 40 78 C26 78 20 66 22 52 C22 36 22 20 30 14 Z" fill="${SKIN}" ${sk()}/><path d="M64 70 C60 78 60 84 64 86 C68 86 70 78 64 70 Z" fill="${RED}" ${sk(1.5)}/>`,
  spraak: () => `<path d="M12 16 H88 Q94 16 94 22 V62 Q94 68 88 68 H46 L24 88 V68 H12 Q6 68 6 62 V22 Q6 16 12 16 Z" fill="#fff" ${sk(3.5)}/><path d="M22 34 H78 M22 48 H62" ${sk(3.5)} fill="none"/>`,
  uitroep: (c) => `<circle cx="50" cy="50" r="40" fill="${c || ORG}" ${sk(3)}/><rect x="45" y="22" width="10" height="34" rx="5" fill="#fff"/><circle cx="50" cy="70" r="6" fill="#fff"/>`,
  oog: () => `<path d="M6 50 Q50 8 94 50 Q50 92 6 50 Z" fill="#fff" ${sk(4)}/><circle cx="50" cy="50" r="17" fill="${BLU}" ${sk(2.5)}/><circle cx="50" cy="50" r="7" fill="${INK}"/>`,
  hand: () => `<path d="M14 56 H58 Q66 56 66 48 Q66 40 58 40 H40 L52 30 Q56 24 50 20 Q46 18 42 22 L20 40 Q14 46 14 56 Z" fill="${SKIN}" ${sk(3)}/><path d="M14 56 V72 Q14 82 26 82 H66 Q74 82 74 76 Q74 70 66 70 H78 Q86 70 86 63 Q86 56 78 56 H66" fill="${SKIN}" ${sk(3)}/>`,
  kaart: () => `<rect x="6" y="20" width="88" height="60" rx="8" fill="#fff" ${sk(3.5)}/><rect x="14" y="30" width="28" height="34" rx="3" fill="${GLASS}" ${sk(2)}/><circle cx="28" cy="42" r="6" fill="${SKIN}"/><path d="M18 64 Q28 48 38 64 Z" fill="${SKIN}"/><path d="M52 34 H84 M52 46 H84 M52 58 H70" ${sk(3)} fill="none"/><rect x="72" y="58" width="14" height="12" rx="2" fill="${YEL}"/>`,
  tunnel: () => `<path d="M6 90 V52 A44 44 0 0 1 94 52 V90 Z" fill="#9aa3ad" ${sk()}/><path d="M22 90 V56 A28 28 0 0 1 78 56 V90 Z" fill="${INK}"/><path d="M50 62 V90" stroke="${YEL}" stroke-width="4" stroke-dasharray="7 6"/>`,
  kalender: () => `<rect x="12" y="18" width="76" height="70" rx="9" fill="#fff" ${sk(3.5)}/><path d="M12 27 A9 9 0 0 1 21 18 H79 A9 9 0 0 1 88 27 V42 H12 Z" fill="${RED}"/><rect x="28" y="10" width="7" height="16" rx="3" fill="${INK}"/><rect x="65" y="10" width="7" height="16" rx="3" fill="${INK}"/><g fill="${GREY}"><rect x="24" y="52" width="10" height="9"/><rect x="45" y="52" width="10" height="9"/><rect x="66" y="52" width="10" height="9"/><rect x="24" y="68" width="10" height="9"/><rect x="45" y="68" width="10" height="9"/></g>`,
};

// ---------- scenehulpen ----------
const PERSOON = (s, x, y, kleur, rot = 0, k = 1.7) => s.add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${k})"><ellipse cx="0" cy="0" rx="12" ry="6.5" fill="${kleur}" stroke="#fff" stroke-width="1.4"/>${kleur === '#e8f21f' ? '<rect x="-12" y="-1" width="24" height="2.6" fill="#fff" opacity=".8"/>' : ''}<circle cx="0" cy="0" r="6" fill="#f1c9a5" stroke="#1c2230" stroke-width="1.4"/></g>`);
function driehoekBoven(s, x, y, k = 1) {
  s.add(`<polygon points="${f(x)},${f(y - 26 * k)} ${f(x + 24 * k)},${f(y + 16 * k)} ${f(x - 24 * k)},${f(y + 16 * k)}" fill="#fff" stroke="${RED}" stroke-width="${9 * k}" stroke-linejoin="round"/>`);
  s.add(`<polygon points="${f(x)},${f(y - 9 * k)} ${f(x + 11 * k)},${f(y + 9 * k)} ${f(x - 11 * k)},${f(y + 9 * k)}" fill="${RED}" opacity=".55"/>`);
}
function labelkaart(s, x, y, w, nr, tekst, kleur = INK) {
  const lines = wrap(tekst, w - 62, 17, 700), h = Math.max(46, lines.length * 21 + 18);
  card(s, x, y, w, h, { rx: 12 });
  badge(s, x + 26, y + h / 2, nr, kleur, 15);
  tx(s, x + 52, y + h / 2 - (lines.length - 1) * 10.5 + 6, tekst, { size: 17, weight: 700, anchor: 'start', maxW: w - 62 });
  return y + h;
}

// =====================================================================
// 1. Iedereen in veiligheid (bovenaanzicht van een ongeval op een gewone weg)
(function () {
  const s = new Svg('schema-ongeval4-veilig', 'Na een ongeval: iedereen in veiligheid',
    'Bovenaanzicht van een gewone weg met verkeer in twee richtingen; het verkeer rijdt rechts. Rechts op de rijbaan staan twee auto\'s na een aanrijding, met de alarmlichten aan. Minstens 30 meter achter de auto\'s staat de gevarendriehoek, tussen de auto\'s en het naderende verkeer. Een bestuurder met een fluohesje (verplicht op autosnelweg en autoweg) staat aan de rand van de weg. De andere mensen wachten op het gras, ver van de rijbaan. Een naderende auto komt van onderen. Rechts vier genummerde stappen en een kader: op de autosnelweg wacht je achter de vangrail en staat de driehoek minstens 100 meter achter je auto.',
    { w: 800, h: 560, bg: PAPER });
  s.titel('Na een ongeval: iedereen in veiligheid');
  s.rect(0, 48, 330, 512, C.grass);
  s.rect(40, 48, 200, 512, C.road);
  s.line(140, 48, 140, 560, '#fff', 3, 'stroke-dasharray="16 14"');
  s.rect(330, 48, 470, 512, PAPER);
  // aanrijding: twee auto's rechts op de rijbaan
  s.car(196, 132, 0, 'rood', null, { blink: 'W' });
  s.car(200, 196, 8, 'blauw', null, { blink: 'W' });
  s.add(`<g stroke="${YEL}" stroke-width="3" stroke-linecap="round"><path d="M176 166 L168 160 M222 164 L232 158 M198 160 V152"/></g>`);
  // driehoek minstens 30 m verder
  driehoekBoven(s, 196, 400);
  s.add(`<g stroke="#fff" stroke-width="3"><line x1="225" y1="230" x2="225" y2="384" stroke-dasharray="8 6"/><line x1="217" y1="230" x2="233" y2="230"/><line x1="217" y1="384" x2="233" y2="384"/></g>`);
  s.label(270, 318, 'minstens\n30 m', { size: 16 });
  // naderende auto
  s.car(196, 512, 0, 'geel', null);
  s.arrow(196, 470, 196, 440, '#fff', 4);
  // bestuurder met hesje aan de rand, mensen op het gras
  PERSOON(s, 250, 150, '#e8f21f');
  PERSOON(s, 292, 96, '#2d4a8a'); PERSOON(s, 300, 136, '#c0562b'); PERSOON(s, 286, 176, '#4a8a5a');
  s.badge(160, 98, 1, { r: 13 }); s.badge(252, 122, 2, { r: 13 }); s.badge(166, 400, 3, { r: 13 }); s.badge(312, 72, 4, { r: 13 });
  let y = 70;
  y = labelkaart(s, 350, y, 422, 1, 'Zet je alarmlichten aan', ORG) + 10;
  y = labelkaart(s, 350, y, 422, 2, 'Trek je fluohesje aan. Op autosnelweg en autoweg moet dat.', ORG) + 10;
  y = labelkaart(s, 350, y, 422, 3, 'Gevarendriehoek: minstens 30 m achter de auto\'s', RED) + 10;
  y = labelkaart(s, 350, y, 422, 4, 'Iedereen gaat van de rijbaan af en wacht op een veilige plek', GRN) + 18;
  card(s, 350, y, 422, 96, { fill: '#eef4ff', stroke: BLU, sw: 2.5 });
  tx(s, 370, y + 30, 'Op de autosnelweg', { size: 18, weight: 800, anchor: 'start', fill: BLU });
  tx(s, 370, y + 56, 'Wacht achter de vangrail. De driehoek staat er minstens 100 m achter je auto.', { size: 16, weight: 600, anchor: 'start', maxW: 386 });
  end(s, null, 'ongeval-stappenplan', ['ONGE-001', 'ONGE-009', 'ONGE-015']);
})();

// 2. Welk nummer bel je?
(function () {
  const s = make('schema-ongeval4-nummers', 'Welk nummer bel je?',
    'Drie kaarten. 112: ambulance en brandweer, gratis, dag en nacht, ook in de rest van Europa. 101: dringende politiehulp. De app 112 BE: je belt de hulpdiensten en de app stuurt je locatie mee; ben je doof, slechthorend of heb je een spraakstoornis, dan kan je chatten. Onderaan, met een gsm: langs de autosnelweg staan geen praatpalen meer, neem een opgeladen gsm mee.', 420);
  const r = cards(s, s.top + 18, [
    { pic: 'tel112', kop: '112', tekst: 'Ambulance en brandweer. Gratis, dag en nacht, in heel Europa.', kleur: RED },
    { pic: 'tel101', kop: '101', tekst: 'Dringende hulp van de politie.', kleur: BLU },
    { pic: 'app', kop: 'App 112 BE', tekst: 'Bellen, en de app stuurt je locatie mee. Doof? Dan kan je chatten.', kleur: GRN }], { gap: 18, pic: 84, headSize: 24, bodySize: 17 });
  card(s, 28, r.bottom + 16, 744, 70, { fill: '#fff8e6', stroke: ORG, sw: 2.5 });
  pic(s, 'gsm', 70, r.bottom + 51, 52);
  tx(s, 110, r.bottom + 58, 'Geen praatpalen meer: neem een opgeladen gsm mee.', { size: 18, weight: 700, anchor: 'start' });
  end(s, r.bottom + 86, 'ongeval-alarmnummers', ['ONGE-002', 'ONGE-003', 'ONGE-009']);
})();

// 3. Wat zeg je aan de telefoon?
(function () {
  const s = make('schema-ongeval4-noodoproep', 'Wat zeg je aan de telefoon?',
    'Vier kaarten met wat de operator van 112 wil weten: waar het is (de juiste plaats), wat er gebeurd is, of er gewonden zijn en wie jij bent. Daaronder: op de autosnelweg geef je de rijrichting, de dichtstbijzijnde afrit en de kilometerpaal. Onderaan in rood: haak niet in, anders sta je opnieuw achteraan in de wachtrij.', 460);
  const r = cards(s, s.top + 18, [
    { n: 1, pic: 'pin', kop: 'Waar?', tekst: 'De juiste plaats.' },
    { n: 2, pic: 'auto', kop: 'Wat?', tekst: 'Wat er gebeurd is.' },
    { n: 3, pic: 'ambulance', kop: 'Gewonden?', tekst: 'Hoeveel en hoe ernstig.' },
    { n: 4, pic: 'persoon', kop: 'Wie ben je?', tekst: 'Je naam.' }], { gap: 16, pic: 64, headSize: 21, bodySize: 16 });
  card(s, 28, r.bottom + 16, 744, 66, { fill: '#eef4ff', stroke: BLU, sw: 2.5 });
  tx(s, 400, r.bottom + 44, 'Op de autosnelweg', { size: 18, weight: 800, fill: BLU });
  tx(s, 400, r.bottom + 68, 'rijrichting, dichtstbijzijnde afrit en kilometerpaal', { size: 17, weight: 600 });
  const b = banner(s, r.bottom + 96, 'Haak niet in: anders sta je opnieuw achteraan in de wachtrij.', RED);
  end(s, b, 'ongeval-noodoproep', ['ONGE-002', 'ONGE-015']);
})();

// 4. Vier stappen in eerste hulp (Rode Kruis-Vlaanderen, mei 2026)
(function () {
  const s = make('schema-ongeval4-vier-stappen', 'Eerste hulp in vier stappen',
    'Vier genummerde kaarten zoals het Rode Kruis-Vlaanderen ze aanleert (affiche mei 2026). 1 Zorg voor veiligheid: van jezelf, van het slachtoffer en van de omstanders. 2 Beoordeel de toestand van het slachtoffer: controleer het bewustzijn. 3 Raadpleeg gespecialiseerde hulp: bel 112 (waar, wat, wie), open de luchtweg en controleer de ademhaling. 4 Verleen verdere eerste hulp.', 470);
  const r = cards(s, s.top + 18, [
    { n: 1, pic: 'driehoek', kop: 'Zorg voor veiligheid', tekst: 'Van jezelf, het slachtoffer en de omstanders.', kleur: RED },
    { n: 2, pic: 'oog', kop: 'Beoordeel het slachtoffer', tekst: 'Controleer het bewustzijn.', kleur: ORG },
    { n: 3, pic: 'tel112', kop: 'Raadpleeg hulp', tekst: 'Bel 112. Open de luchtweg en controleer de ademhaling.', kleur: BLU },
    { n: 4, pic: 'hand', kop: 'Verleen verdere eerste hulp', tekst: 'Bijvoorbeeld een bloeding stoppen.', kleur: GRN }], { gap: 20, arrows: true, pic: 70, headSize: 19, bodySize: 16 });
  const b = banner(s, r.bottom + 18, 'Begin pas met helpen als het voor jou veilig is.', INK);
  end(s, b, 'ongeval-ehbo-stappen', ['ONGE-005', 'ONGE-004']);
})();

// 5. Reageert het slachtoffer niet? (beslisschema)
(function () {
  const s = make('schema-ongeval4-bewusteloos', 'Reageert het slachtoffer niet?',
    'Stroomschema. Bovenaan: controleer het bewustzijn, schud zacht aan de schouders en vraag luid of het gaat. Reageert het slachtoffer niet: roep om hulp en bel 112. Daarna: open de luchtweg (hoofd achterover, kin omhoog) en controleer de ademhaling door te kijken, te luisteren en te voelen, hoogstens 10 seconden. Links, groen: ademt normaal, dan stabiele zijligging en elke minuut de ademhaling controleren. Rechts, rood: ademt niet normaal, dan reanimeren en een AED laten halen.', 600);
  let y = s.top + 16;
  const box = (yy, h, kleur, kop, tekst, picName) => {
    card(s, 120, yy, 560, h, { stroke: kleur, sw: 3 });
    pic(s, picName, 168, yy + h / 2, 52);
    tx(s, 210, yy + 34, kop, { size: 20, weight: 800, anchor: 'start', fill: kleur });
    tx(s, 210, yy + 60, tekst, { size: 16, weight: 500, anchor: 'start', maxW: 450, fill: MUTE });
    return yy + h;
  };
  y = box(y, 86, ORG, '1. Controleer het bewustzijn', 'Schud zacht aan de schouders en vraag luid: "Gaat het?"', 'oog');
  down(s, 400, y + 2, y + 28); y += 30;
  y = box(y, 86, BLU, '2. Geen reactie? Roep om hulp en bel 112', 'Of laat iemand anders 112 bellen.', 'tel112');
  down(s, 400, y + 2, y + 28); y += 30;
  y = box(y, 86, INK, '3. Open de luchtweg en kijk of het ademt', 'Kijken, luisteren en voelen: hoogstens 10 seconden.', 'adem');
  s.add(`<path d="M400 ${y} V${y + 16} M200 ${y + 16} H600 M200 ${y + 16} V${y + 34} M600 ${y + 16} V${y + 34}" fill="none" stroke="${GREY}" stroke-width="5" stroke-linecap="round"/>`);
  y += 38;
  const pb = panels(s, y, [
    { x: 28, w: 364, o: { kop: 'Ademt normaal', kleur: GRN, hpic: 'adem', rows: [
      { tekst: 'Leg het slachtoffer in stabiele zijligging', vet: true, ok: true }, { pic: 'klok', tekst: 'Controleer elke minuut de ademhaling' }] } },
    { x: 408, w: 364, o: { kop: 'Ademt niet normaal', kleur: RED, hpic: 'hart', rows: [
      { tekst: 'Start met reanimeren', vet: true, ok: true }, { pic: 'aed', tekst: 'Laat een AED halen' }] } }]);
  end(s, pb, 'ongeval-ehbo-stappen', ['ONGE-004', 'ONGE-008']);
})();

// 6. Stabiele zijligging (figuur)
(function () {
  const s = make('schema-ongeval4-zijligging', 'Stabiele zijligging',
    'Tekening van bovenaf van een slachtoffer dat op de zij op de grond ligt: het hoofd iets achterover, de bovenste hand onder de wang, het bovenste been gebogen zodat het slachtoffer niet omrolt. Daaronder drie kaarten: wanneer (het slachtoffer reageert niet maar ademt normaal), waarom (de luchtweg blijft open en het slachtoffer kan niet omrollen) en daarna (elke minuut de ademhaling controleren). Een oranje kader: vermoed je een letsel aan de rug of nek, draai het slachtoffer dan niet op de zij.', 600);
  const top = s.top + 14;
  card(s, 28, top, 744, 230, { fill: '#eef6ea', stroke: '#c9dcc0' });
  // bovenaanzicht: het slachtoffer ligt op de zij, gezicht naar onderen in beeld
  const P = '#2d4a8a', L = '#4a4f57', y0 = top + 100;
  const limb = (d, w, col) => s.add(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 6}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
  // onderste been gestrekt
  limb(`M420 ${y0 - 10} H640`, 26, L);
  s.add(`<ellipse cx="656" cy="${y0 - 10}" rx="14" ry="11" fill="${INK}"/>`);
  // bovenste been gebogen: dij naar voren, onderbeen evenwijdig met het lichaam
  limb(`M420 ${y0 + 16} L470 ${y0 + 88} H600`, 28, L);
  s.add(`<ellipse cx="616" cy="${y0 + 88}" rx="14" ry="11" fill="${INK}"/>`);
  // romp
  s.add(`<rect x="196" y="${y0 - 32}" width="236" height="64" rx="30" fill="${P}" stroke="${INK}" stroke-width="3"/>`);
  // bovenste arm: elleboog naar voren, hand onder de wang
  limb(`M236 ${y0 + 20} L244 ${y0 + 78} L176 ${y0 + 48}`, 20, P);
  s.add(`<ellipse cx="168" cy="${y0 + 42}" rx="16" ry="11" fill="${SKIN}" stroke="${INK}" stroke-width="2.5"/>`);
  // hoofd: haar aan de achterkant (boven), gezicht naar onderen
  s.add(`<circle cx="150" cy="${y0}" r="32" fill="${SKIN}" stroke="${INK}" stroke-width="3"/>`);
  s.add(`<path d="M120 ${y0 - 8} A32 32 0 0 1 180 ${y0 - 12} Q150 ${y0 - 2} 120 ${y0 - 8} Z" fill="#6b4423"/>`);
  s.add(`<circle cx="138" cy="${y0 + 10}" r="3.5" fill="${INK}"/><path d="M124 ${y0 + 22} Q130 ${y0 + 27} 137 ${y0 + 24}" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`);
  s.add(`<ellipse cx="160" cy="${y0 + 34}" rx="12" ry="8" fill="${SKIN}" stroke="${INK}" stroke-width="2.5"/>`);
  s.label(150, top + 30, 'hoofd iets achterover', { size: 15 });
  s.label(330, top + 206, 'hand onder de wang', { size: 15 });
  s.label(640, top + 150, 'bovenste been gebogen', { size: 15 });
  const r = cards(s, top + 246, [
    { pic: 'adem', kop: 'Wanneer?', tekst: 'Het slachtoffer reageert niet, maar ademt normaal.', kleur: BLU },
    { pic: 'schild', kop: 'Waarom?', tekst: 'De luchtweg blijft open en het slachtoffer kan niet omrollen.', kleur: GRN },
    { pic: 'klok', kop: 'Daarna?', tekst: 'Blijf bij het slachtoffer. Controleer elke minuut de ademhaling.', kleur: ORG }], { gap: 16, pic: 46, headSize: 19, bodySize: 15.5 });
  const b = banner(s, r.bottom + 14, 'Vermoed je een letsel aan rug of nek? Draai het slachtoffer dan niet op de zij.', ORG, { size: 17 });
  end(s, b, 'ongeval-stabiele-zijligging', ['ONGE-008', 'ONGE-004']);
})();

// 7. De AED
(function () {
  const s = make('schema-ongeval4-aed', 'De AED gebruiken',
    'Links een bovenlichaam met de 2 elektroden van de AED op de ontblote borstkas: een rechts boven op de borst, onder het sleutelbeen, en een links opzij, onder de oksel. Rechts vier stappen: 1 activeer de AED en volg wat hij zegt, 2 kleef de 2 elektroden op de ontblote borstkas, 3 analyseert de AED of geeft hij een schok, dan raakt niemand het slachtoffer aan, 4 hervat daarna de reanimatie: 30 borstcompressies en 2 beademingen.', 470);
  const top = s.top + 16;
  card(s, 28, top, 300, 380, { fill: '#f3f6fa' });
  // bovenlichaam (vooraanzicht)
  const cx = 178, ty = top + 70;
  s.add(`<circle cx="${cx}" cy="${ty}" r="34" fill="${SKIN}" stroke="${INK}" stroke-width="3"/>`);
  s.add(`<path d="M${cx - 18} ${ty + 30} V${ty + 46} H${cx + 18} V${ty + 30}" fill="${SKIN}" stroke="${INK}" stroke-width="3"/>`);
  s.add(`<path d="M${cx - 100} ${ty + 70} Q${cx - 100} ${ty + 46} ${cx - 70} ${ty + 46} H${cx + 70} Q${cx + 100} ${ty + 46} ${cx + 100} ${ty + 70} V${ty + 290} H${cx - 100} Z" fill="${SKIN}" stroke="${INK}" stroke-width="3"/>`);
  s.add(`<path d="M${cx - 60} ${ty + 70} Q${cx - 30} ${ty + 62} ${cx - 8} ${ty + 74} M${cx + 60} ${ty + 70} Q${cx + 30} ${ty + 62} ${cx + 8} ${ty + 74}" fill="none" stroke="#c89c7a" stroke-width="3" stroke-linecap="round"/>`);
  // elektroden: rechts van het slachtoffer = links in beeld, boven; links van het slachtoffer = rechts in beeld, opzij onder
  s.add(`<rect x="${cx - 86}" y="${ty + 86}" width="58" height="76" rx="8" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M${cx - 66} ${ty + 104} L${cx - 50} ${ty + 124} H${cx - 62} L${cx - 46} ${ty + 146}" fill="none" stroke="${YEL}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`);
  s.add(`<rect x="${cx + 34}" y="${ty + 160}" width="58" height="76" rx="8" fill="#fff" stroke="${INK}" stroke-width="3" transform="rotate(-12 ${cx + 63} ${ty + 198})"/><path d="M${cx + 56} ${ty + 178} L${cx + 72} ${ty + 198} H${cx + 60} L${cx + 76} ${ty + 220}" fill="none" stroke="${YEL}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`);
  s.add(`<path d="M${cx - 57} ${ty + 162} Q${cx - 40} ${ty + 280} ${cx - 10} ${ty + 300} M${cx + 63} ${ty + 236} Q${cx + 40} ${ty + 280} ${cx} ${ty + 300}" fill="none" stroke="${INK}" stroke-width="3"/>`);
  s.add(`<rect x="${cx - 40}" y="${ty + 290}" width="80" height="16" rx="5" fill="${GRN}" stroke="${INK}" stroke-width="2.5"/>`);
  tx(s, cx, top + 30, 'ontblote borstkas', { size: 16, weight: 700, fill: MUTE });
  let y = top;
  const stap = (nr, kop, tekst, kleur, picName) => {
    card(s, 346, y, 426, 86, { stroke: kleur, sw: 2.5 });
    badge(s, 372, y + 24, nr, kleur, 14);
    pic(s, picName, 730, y + 43, 46);
    tx(s, 396, y + 32, kop, { size: 18, weight: 800, anchor: 'start', fill: kleur, maxW: 300 });
    tx(s, 396, y + 58, tekst, { size: 15.5, weight: 500, anchor: 'start', maxW: 290, fill: MUTE });
    y += 98;
  };
  stap(1, 'Activeer de AED', 'Volg wat de AED zegt.', GRN, 'aed');
  stap(2, 'Kleef de 2 elektroden', 'Op de ontblote borstkas, zoals de AED het toont.', BLU, 'verband');
  stap(3, 'Niemand raakt het slachtoffer aan', 'Als de AED het hartritme analyseert of een schok geeft.', RED, 'handstop');
  stap(4, 'Hervat de reanimatie', '30 borstcompressies, dan 2 beademingen.', ORG, 'compressie');
  end(s, top + 392, 'ongeval-reanimatie-aed', ['ONGE-004']);
})();

// 8. Bloedingen
(function () {
  const s = make('schema-ongeval4-bloeding', 'Eerste hulp bij bloedingen',
    'Links de zeven stappen bij een ernstige bloeding volgens het Rode Kruis-Vlaanderen (mei 2026): laat het slachtoffer zelf op de wonde drukken, trek wegwerphandschoenen aan, laat het slachtoffer neerliggen, alarmeer 112, druk 10 minuten op de bloeding, leg een drukverband aan of druk met een propere doek, en blijf drukken tot de hulpdiensten er zijn. Rechts drie stappen bij een bloedneus: voorovergebogen laten zitten, de neus goed laten snuiten en de neus 10 minuten dichtknijpen.', 560);
  const y = s.top + 16;
  const b1 = panel(s, 28, y, 430, { kop: 'Ernstige bloeding', kleur: RED, hpic: 'druk', size: 16.5, rows: [
    { nr: 1, tekst: 'Laat het slachtoffer zelf op de wonde drukken' },
    { nr: 2, tekst: 'Trek wegwerphandschoenen aan' },
    { nr: 3, tekst: 'Laat het slachtoffer neerliggen' },
    { nr: 4, tekst: 'Alarmeer 112', vet: true },
    { nr: 5, tekst: 'Druk 10 minuten op de bloeding', vet: true },
    { nr: 6, tekst: 'Drukverband aanleggen, of druk met een propere doek' },
    { nr: 7, tekst: 'Blijf drukken tot de hulpdiensten er zijn' }] });
  const b2 = panel(s, 474, y, 298, { kop: 'Bloedneus', kleur: BLU, hpic: 'neus', size: 16.5, rows: [
    { nr: 1, tekst: 'Laat het slachtoffer voorovergebogen zitten' },
    { nr: 2, tekst: 'Laat de neus goed snuiten' },
    { nr: 3, tekst: 'Knijp de neus 10 minuten dicht', vet: true }] });
  end(s, Math.max(b1, b2), 'ongeval-bloeding', ['ONGE-007']);
})();

// 9. Brandwonden
(function () {
  const s = make('schema-ongeval4-brandwonden', 'Eerste hulp bij brandwonden',
    'Vier genummerde stappen volgens het Rode Kruis-Vlaanderen (mei 2026): 1 was of ontsmet je handen en trek wegwerphandschoenen aan, 2 koel de brandwonde 20 minuten met stromend water, 3 is het een ernstige brandwonde, alarmeer dan 112, 4 bedek de brandwonde met gepast verbandmateriaal. Onderaan: bij een ernstige brandwonde leg je een nat verband aan of dek je af met plastic folie.', 420);
  const r = cards(s, s.top + 18, [
    { n: 1, pic: 'handschoen', kop: 'Handen proper', tekst: 'Was of ontsmet je handen. Trek handschoenen aan.' },
    { n: 2, pic: 'kraan', kop: '20 minuten koelen', tekst: 'Met stromend water.', kleur: BLU },
    { n: 3, pic: 'tel112', kop: 'Ernstig? Bel 112', tekst: 'Alarmeer 112 bij een ernstige brandwonde.', kleur: RED },
    { n: 4, pic: 'verband', kop: 'Bedekken', tekst: 'Met gepast verband­materiaal.' }], { gap: 20, arrows: true, pic: 70, headSize: 19, bodySize: 16 });
  const b = banner(s, r.bottom + 18, 'Ernstige brandwonde: leg een nat verband aan of dek af met plastic folie.', INK);
  end(s, b, 'ongeval-brandwonden', ['ONGE-006']);
})();

// 10. Je plichten na een ongeval
(function () {
  const s = make('schema-ongeval4-plichten', 'Je plichten na een ongeval',
    'Twee kolommen. Links, enkel schade aan voertuigen of spullen: zorg voor de veiligheid van het verkeer, toon je identiteitskaart als iemand erom vraagt en je ouder bent dan 15, blijf ter plaatse om samen de feiten vast te stellen of tot de politie dat doet. Rechts, er is iemand gewond: help de gewonden of haal hulp, toon je identiteitskaart, blijf ter plaatse tot de politie de vaststellingen gedaan heeft; je hoeft je auto niet te verplaatsen. Onderaan: even weggaan om hulp te halen mag, als je eerst je naam en adres aan iemand ter plaatse geeft.', 470);
  const y = s.top + 16;
  const pb = panels(s, y, [
    { x: 28, w: 364, o: { kop: 'Alleen schade', kleur: BLU, hpic: 'auto', rows: [
      { ok: true, tekst: 'Zorg voor de veiligheid van het verkeer' },
      { pic: 'idkaart', tekst: 'Toon je identiteitskaart als men erom vraagt (ouder dan 15)' },
      { ok: true, tekst: 'Blijf ter plaatse: stel samen de feiten vast of wacht op de politie' }] } },
    { x: 408, w: 364, o: { kop: 'Iemand is gewond', kleur: RED, hpic: 'ambulance', rows: [
      { ok: true, tekst: 'Help de gewonden of haal hulp' },
      { pic: 'idkaart', tekst: 'Toon je identiteitskaart als men erom vraagt (ouder dan 15)' },
      { ok: true, tekst: 'Blijf ter plaatse tot de politie er is. Je auto hoeft niet weg.' }] } }]);
  const bb = banner(s, pb + 14, 'Even weg om hulp te halen? Geef eerst je naam en adres aan iemand ter plaatse.', INK);
  end(s, bb, 'ongeval-hulpverlening-blijven', ['ONGE-001']);
})();

// 11. Vluchtmisdrijf
(function () {
  const s = make('schema-ongeval4-vluchtmisdrijf', 'Vluchtmisdrijf: nooit doorrijden',
    'Bovenaan een auto die na een aanrijding wegrijdt, met een groot rood kruis. Drie kaarten: ook als het ongeval niet jouw schuld is, is wegrijden strafbaar; je riskeert een hoge boete en een rijverbod; zijn er gewonden of doden, dan zijn de straffen zwaarder: je riskeert ook een gevangenisstraf, een rijverbod van minstens 3 maanden en opnieuw examens om je rijbewijs terug te krijgen.', 470);
  const top = s.top + 14;
  card(s, 28, top, 744, 120, { fill: '#f3f6fa' });
  s.rect(40, top + 34, 720, 56, C.road, 'rx="6"');
  s.line(40, top + 62, 760, top + 62, '#fff', 3, 'stroke-dasharray="16 14"');
  s.car(260, top + 76, 90, 'grijs', null, { blink: 'W' });
  s.car(520, top + 76, 90, 'rood', null);
  s.arrow(560, top + 76, 660, top + 76, RED, 5);
  pic(s, 'verbod', 620, top + 62, 70);
  tx(s, 260, top + 26, 'aanrijding', { size: 15, weight: 700, fill: MUTE });
  tx(s, 470, top + 26, 'doorrijden', { size: 15, weight: 700, fill: RED });
  const r = cards(s, top + 136, [
    { pic: 'uitroep', picArg: RED, kop: 'Ook zonder schuld', tekst: 'Wegrijden om de vaststellingen te ontlopen is strafbaar, ook als het ongeval niet jouw fout was.', kleur: RED },
    { pic: 'euro', kop: 'Boete en rijverbod', tekst: 'Je riskeert een hoge geldboete en een rijverbod.', kleur: ORG },
    { pic: 'ambulance', kop: 'Gewonden of doden', tekst: 'Nog zwaarder: je riskeert cel, minstens 3 maanden rijverbod en opnieuw examens.', kleur: INK }], { gap: 16, pic: 56, headSize: 19, bodySize: 15.5 });
  end(s, r.bottom, 'ongeval-vluchtmisdrijf', ['ONGE-001', 'ONGE-016']);
})();

// 12. Nieuwe wegcode (gepland 1 januari 2028)
(function () {
  const s = make('schema-ongeval4-nieuwe-code', 'Pech of ongeval: wat verandert er?',
    'Een tijdlijn: nu gelden de regels uit dit boek; de nieuwe wegcode, de Code van de openbare weg, is gepland voor 1 januari 2028. Daaronder drie kaarten met wat de nieuwe wegcode verandert bij pech of een ongeval: kan je auto niet weg of staat hij waar stilstaan en parkeren verboden zijn, dan worden de alarmlichten verplicht als dat kan; kan dat niet, dan plaats je de gevarendriehoek, op ongeveer 100 meter op wegen met 2 rijstroken per richting en een middenberm; het fluohesje wordt ook verplicht in tunnels, bij pech en na een ongeval. Onderaan: tot de nieuwe wegcode start, gelden de regels uit dit boek.', 470);
  const y = s.top + 54;
  s.add(`<rect x="80" y="${y - 7}" width="380" height="14" rx="7" fill="${BLU}"/>`);
  s.add(`<path d="M 460 ${y - 7} L 680 ${y - 7} L 720 ${y} L 680 ${y + 7} L 460 ${y + 7} Z" fill="${ORG}"/>`);
  s.circle(200, y, 15, '#fff', `stroke="${BLU}" stroke-width="6"`);
  tx(s, 200, y - 26, 'nu', { size: 20, weight: 800, fill: BLU });
  tx(s, 200, y + 38, 'de regels uit dit boek', { size: 17, weight: 700, fill: BLU });
  s.circle(460, y, 20, '#fff', `stroke="${INK}" stroke-width="7"`);
  tx(s, 460, y - 30, '1 januari 2028 (gepland)', { size: 20, weight: 800 });
  tx(s, 590, y + 38, 'nieuwe wegcode', { size: 17, weight: 800, fill: ORG });
  const r = cards(s, y + 66, [
    { pic: 'autoachter', kop: 'Alarmlichten verplicht', tekst: 'Als je auto niet weg kan of staat waar stilstaan verboden is, als dat kan.', kleur: ORG },
    { pic: 'driehoek', kop: 'Anders de driehoek', tekst: 'Op ongeveer 100 m op wegen met 2 rijstroken per richting en een middenberm.', kleur: RED },
    { pic: 'tunnel', kop: 'Fluohesje', tekst: 'Ook verplicht in tunnels, bij pech en na een ongeval.', kleur: GRN }], { gap: 18, pic: 70, headSize: 19, bodySize: 16 });
  const b = banner(s, r.bottom + 16, 'Tot de nieuwe wegcode start, gelden de regels uit dit boek.', INK);
  end(s, b, 'ongeval-gevarendriehoek', ['BORD-2028', 'SNWG-006']);
})();

// ---------- registratie ----------
const idx = LIST.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-les4-ongeval.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + " extra schema's (les 4, ongeval) geschreven");
