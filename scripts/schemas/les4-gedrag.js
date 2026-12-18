'use strict';
// Extra schema's voor hoofdstuk 'Gedrag en alcohol' (les 4).
// Genereert site/img/schemas/schema-gedrag4-*.svg en data/schemas-extra-les4-gedrag.json (type 'uitleg').
// Gebruik: node scripts/schemas/les4-gedrag.js
// Regels: rechts rijdend verkeer, geen bordcodes of artikelnummers in zichtbare tekst, elke SVG heeft <title> + <desc>.
// Bronnen: wegcode (KB 1 december 1975), wet van 16 maart 1968 (wegverkeerswet), FOD Mobiliteit, Vias, VSV, Druglijn,
// zie data/bronnen/gedrag.json en de bronnen per pagina in data/boek/h9.json.
const fs = require('fs');
const path = require('path');
const { Svg, C, f, ROOT } = require('./lib');

const GRN = '#1f9d55', RED = '#d63a3a', ORA = '#f08a1c', BLU = '#2f6fd6', INK = C.ink;
const PAPER = '#e9edf3', EDGE = '#c9d1de', MUTED = '#5b6577', AMBER = '#f2a20c';

const THEORIE = {};
for (const fn of fs.readdirSync(path.join(ROOT, 'data', 'theorie'))) {
  if (!fn.endsWith('.json')) continue;
  const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'theorie', fn), 'utf8'));
  for (const b of d.blokken || []) THEORIE[b.id] = b;
}
const LIST = [];
function mk(naam, title, desc, tb, bron, draw, opt = {}) {
  if (tb && !THEORIE[tb]) throw new Error('theorieblok bestaat niet: ' + tb);
  const s = new Svg(naam, title, desc, opt);
  draw(s);
  const e = s.finish({ theorieblok: tb, bronnen: bron });
  e.type = 'uitleg';
  LIST.push(e);
  return e;
}

// ---- tekenhulpen
const T = (s, x, y, str, size = 18, fill = INK, weight = 600, anchor = 'middle') => s.text(x, y, str, { size, fill, weight, anchor });
const card = (s, x, y, w, h, o = {}) => s.add(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${o.rx == null ? 14 : o.rx}" fill="${o.fill || '#fff'}" stroke="${o.stroke || EDGE}" stroke-width="${o.sw || 2}"/>`);
function mark(s, x, y, ok, r = 16) {
  const col = ok === 'let' ? ORA : ok ? GRN : RED;
  s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${col}" stroke="#fff" stroke-width="2.5"/>`);
  const a = r * 0.45;
  if (ok === 'let') {
    s.add(`<line x1="${f(x)}" y1="${f(y - a * 1.1)}" x2="${f(x)}" y2="${f(y + a * 0.3)}" stroke="#fff" stroke-width="${f(r / 4)}" stroke-linecap="round"/><circle cx="${f(x)}" cy="${f(y + a * 1.05)}" r="${f(r / 8)}" fill="#fff"/>`);
  } else if (ok) s.add(`<path d="M${f(x - a)},${f(y)} L${f(x - a / 3)},${f(y + a * 0.8)} L${f(x + a)},${f(y - a * 0.7)}" fill="none" stroke="#fff" stroke-width="${f(r / 4)}" stroke-linecap="round" stroke-linejoin="round"/>`);
  else s.add(`<g stroke="#fff" stroke-width="${f(r / 4)}" stroke-linecap="round"><line x1="${f(x - a)}" y1="${f(y - a)}" x2="${f(x + a)}" y2="${f(y + a)}"/><line x1="${f(x + a)}" y1="${f(y - a)}" x2="${f(x - a)}" y2="${f(y + a)}"/></g>`);
}
const place = (s, inner, x, y, k = 1) => s.add(`<g transform="translate(${f(x)} ${f(y)}) scale(${k})">${inner}</g>`);

// ---- iconen (gecentreerd rond 0,0, ongeveer 80 x 80)
const I = {
  bier: () => `<path d="M-16 -26 L16 -26 L13 30 L-13 30 Z" fill="#f6c343" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M-18 -26 Q-12 -38 -2 -31 Q8 -40 18 -26 Z" fill="#fff" stroke="${INK}" stroke-width="2.5"/><path d="M16 -14 Q28 -14 28 2 Q28 16 15 16" fill="none" stroke="${INK}" stroke-width="3"/>`,
  wijn: () => `<path d="M-15 -30 L15 -30 Q16 -4 0 4 Q-16 -4 -15 -30 Z" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M-14 -18 L14 -18 Q12 0 0 3 Q-12 0 -14 -18 Z" fill="#9b1d3a"/><line x1="0" y1="4" x2="0" y2="26" stroke="${INK}" stroke-width="3"/><line x1="-12" y1="28" x2="12" y2="28" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
  sterk: () => `<path d="M-14 -14 L14 -14 L12 22 L-12 22 Z" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M-13 0 L13 0 L12 20 L-12 20 Z" fill="#d68a2e"/><rect x="-6" y="-6" width="10" height="10" fill="#d8eef7" stroke="${INK}" stroke-width="1.5" transform="rotate(15)"/>`,
  klok: () => `<circle r="30" fill="#fff" stroke="${INK}" stroke-width="3.5"/>${[0, 1, 2, 3].map(i => `<line x1="0" y1="-24" x2="0" y2="-20" stroke="${INK}" stroke-width="3" transform="rotate(${i * 90})"/>`).join('')}<line x1="0" y1="0" x2="0" y2="-18" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><line x1="0" y1="0" x2="13" y2="6" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><circle r="3" fill="${INK}"/>`,
  koffie: () => `<path d="M-22 -10 L18 -10 L14 24 L-18 24 Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M18 -4 Q30 -4 29 6 Q28 16 15 16" fill="none" stroke="${INK}" stroke-width="3"/><rect x="-20" y="-8" width="36" height="8" fill="#6b4226"/><path d="M-10 -16 Q-14 -22 -10 -28 M0 -16 Q-4 -22 0 -28 M10 -16 Q6 -22 10 -28" fill="none" stroke="${MUTED}" stroke-width="2.5" stroke-linecap="round"/>`,
  wind: () => `<path d="M-30 -12 L14 -12 Q26 -12 26 -22 Q26 -30 18 -30" fill="none" stroke="${BLU}" stroke-width="4" stroke-linecap="round"/><path d="M-30 2 L24 2" fill="none" stroke="${BLU}" stroke-width="4" stroke-linecap="round"/><path d="M-30 16 L8 16 Q20 16 20 26 Q20 33 12 33" fill="none" stroke="${BLU}" stroke-width="4" stroke-linecap="round"/>`,
  blaas: (txt) => `<rect x="-22" y="-34" width="44" height="68" rx="10" fill="#3c4558" stroke="${INK}" stroke-width="3"/><rect x="-15" y="-24" width="30" height="20" rx="3" fill="#c8f0d2" stroke="${INK}" stroke-width="1.5"/>${txt ? `<text x="0" y="-9" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="11" font-weight="800" fill="${INK}" text-anchor="middle">${txt}</text>` : ''}<rect x="-8" y="6" width="16" height="6" rx="2" fill="#8a93a3"/><rect x="-8" y="16" width="16" height="6" rx="2" fill="#8a93a3"/><path d="M-4 -34 L-4 -48 L14 -48" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M-4 -34 L-4 -48 L14 -48" fill="none" stroke="${BLU}" stroke-width="4" stroke-linecap="round"/>`,
  labo: () => `<path d="M-8 -32 L8 -32 L8 -8 L24 24 Q26 30 20 30 L-20 30 Q-26 30 -24 24 L-8 -8 Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M-16 12 L16 12 L22 24 Q23 27 19 27 L-19 27 Q-23 27 -22 24 Z" fill="#7fb8e0"/><line x1="-11" y1="-32" x2="11" y2="-32" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  oog: () => `<path d="M-34 0 Q0 -30 34 0 Q0 30 -34 0 Z" fill="#fff" stroke="${INK}" stroke-width="3"/><circle r="13" fill="#5a8fd0" stroke="${INK}" stroke-width="2"/><circle r="6" fill="${INK}"/><circle cx="4" cy="-4" r="2.5" fill="#fff"/>`,
  staafje: () => `<rect x="-4" y="-34" width="8" height="52" rx="3" fill="#e8e3d8" stroke="${INK}" stroke-width="2.5"/><rect x="-10" y="14" width="20" height="22" rx="6" fill="#fff" stroke="${INK}" stroke-width="2.5"/><rect x="-6" y="20" width="12" height="4" fill="${RED}"/><rect x="-6" y="27" width="12" height="4" fill="${MUTED}"/>`,
  pil: () => `<g transform="rotate(-35)"><rect x="-30" y="-12" width="60" height="24" rx="12" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M0 -12 L-18 -12 Q-30 -12 -30 0 Q-30 12 -18 12 L0 12 Z" fill="${RED}" stroke="${INK}" stroke-width="3"/></g>`,
  arts: () => `<circle r="30" fill="#fff" stroke="${INK}" stroke-width="3"/><rect x="-7" y="-20" width="14" height="40" rx="2" fill="${GRN}"/><rect x="-20" y="-7" width="40" height="14" rx="2" fill="${GRN}"/>`,
  blad: () => `<path d="M-22 -32 L12 -32 L24 -20 L24 32 L-22 32 Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M12 -32 L12 -20 L24 -20" fill="none" stroke="${INK}" stroke-width="2.5"/>${[-12, -3, 6, 15, 24].map(y => `<line x1="-14" y1="${y}" x2="${y === 24 ? 4 : 16}" y2="${y}" stroke="${MUTED}" stroke-width="3" stroke-linecap="round"/>`).join('')}`,
  bed: () => `<rect x="-34" y="4" width="68" height="16" rx="4" fill="#9db7e0" stroke="${INK}" stroke-width="3"/><rect x="-34" y="-12" width="22" height="16" rx="6" fill="#fff" stroke="${INK}" stroke-width="2.5"/><line x1="-34" y1="20" x2="-34" y2="30" stroke="${INK}" stroke-width="4"/><line x1="34" y1="20" x2="34" y2="30" stroke="${INK}" stroke-width="4"/><text x="16" y="-12" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="22" font-weight="800" fill="${BLU}" text-anchor="middle">z z</text>`,
  gsm: () => `<rect x="-17" y="-32" width="34" height="64" rx="7" fill="${INK}"/><rect x="-13" y="-25" width="26" height="46" rx="2" fill="#8fd0ff"/><circle cx="0" cy="26" r="2.5" fill="#fff"/>`,
  hand: () => `<path d="M-30 30 L-30 4 Q-30 -6 -22 -6 L-6 -6 L-6 30 Z" fill="#f1c9a5" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`,
  houder: () => `<path d="M-40 34 Q0 20 40 34" fill="none" stroke="${MUTED}" stroke-width="6" stroke-linecap="round"/><line x1="0" y1="27" x2="0" y2="12" stroke="${MUTED}" stroke-width="6"/><rect x="-26" y="-30" width="52" height="42" rx="6" fill="${INK}"/><rect x="-21" y="-25" width="42" height="32" rx="2" fill="#8fd0ff"/><path d="M-12 0 L0 -18 L12 0 L0 -6 Z" fill="${BLU}"/><rect x="-30" y="-6" width="6" height="16" rx="2" fill="${MUTED}"/><rect x="24" y="-6" width="6" height="16" rx="2" fill="${MUTED}"/>`,
  handsfree: () => `<circle r="20" fill="#f1c9a5" stroke="${INK}" stroke-width="2.5"/><path d="M-24 2 Q-24 -30 0 -30 Q24 -30 24 2" fill="none" stroke="${INK}" stroke-width="4"/><rect x="-30" y="-6" width="10" height="20" rx="4" fill="${INK}"/><rect x="20" y="-6" width="10" height="20" rx="4" fill="${INK}"/><path d="M-26 14 Q-24 26 -8 26" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="-6" cy="26" r="4" fill="${INK}"/>`,
  licht3: () => `<rect x="-16" y="-36" width="32" height="72" rx="8" fill="${INK}"/><circle cy="-22" r="9" fill="${RED}"/><circle cy="0" r="9" fill="#5a4a1e"/><circle cy="22" r="9" fill="#1d4a2e"/>`,
  geparkeerd: () => `<rect x="-26" y="-30" width="52" height="60" rx="8" fill="${BLU}" stroke="#fff" stroke-width="3"/><text x="0" y="16" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="44" font-weight="800" fill="#fff" text-anchor="middle">P</text>`,
  stuur: () => `<circle r="28" fill="none" stroke="${INK}" stroke-width="6"/><circle r="7" fill="${INK}"/><line x1="-27" y1="4" x2="-7" y2="2" stroke="${INK}" stroke-width="6"/><line x1="27" y1="4" x2="7" y2="2" stroke="${INK}" stroke-width="6"/><line x1="0" y1="7" x2="0" y2="27" stroke="${INK}" stroke-width="6"/>`,
  // lampsymbolen zoals op het dashboard: lamp naar links, stralen links
  lamp: (soort) => {
    const body = (col) => `<path d="M6 -20 Q32 -20 32 0 Q32 20 6 20 Z" fill="none" stroke="${col}" stroke-width="4.5" stroke-linejoin="round"/><line x1="6" y1="-20" x2="6" y2="20" stroke="${col}" stroke-width="4.5"/>`;
    if (soort === 'groot') return body(BLU) + [-14, -5, 4, 13].map(y => `<line x1="-2" y1="${y}" x2="-28" y2="${y}" stroke="${BLU}" stroke-width="4.5" stroke-linecap="round"/>`).join('');
    if (soort === 'dim') return body(GRN) + [-14, -5, 4, 13].map(y => `<line x1="-2" y1="${y}" x2="-26" y2="${y + 8}" stroke="${GRN}" stroke-width="4.5" stroke-linecap="round"/>`).join('');
    if (soort === 'mistvoor') return body(GRN) + [-14, -5, 4, 13].map(y => `<line x1="-2" y1="${y}" x2="-28" y2="${y + 6}" stroke="${GRN}" stroke-width="4" stroke-linecap="round"/>`).join('') + `<path d="M-15 -24 Q-9 -16 -15 -8 Q-21 0 -15 8 Q-9 16 -15 24" fill="none" stroke="${GRN}" stroke-width="3.5"/>`;
    // achtermistlicht: lamp naar rechts, rechte stralen rechts, oranje
    return `<g transform="scale(-1 1)">${body(AMBER)}</g>` + [-14, -5, 4, 13].map(y => `<line x1="2" y1="${y}" x2="28" y2="${y}" stroke="${AMBER}" stroke-width="4" stroke-linecap="round"/>`).join('') + `<path d="M15 -24 Q9 -16 15 -8 Q21 0 15 8 Q9 16 15 24" fill="none" stroke="${AMBER}" stroke-width="3.5"/>`;
  },
  maan: () => `<circle cx="-4" cy="0" r="28" fill="#f2c230" stroke="${INK}" stroke-width="2.5"/><circle cx="10" cy="-8" r="24" fill="#fff"/><circle cx="26" cy="18" r="3" fill="#f2c230"/><circle cx="32" cy="-26" r="2.5" fill="#f2c230"/>`,
  mist: () => [-20, -8, 4, 16, 28].map((y, i) => `<line x1="${-34 + (i % 2) * 8}" y1="${y}" x2="${34 - (i % 2) * 8}" y2="${y}" stroke="#9aa3ad" stroke-width="6" stroke-linecap="round"/>`).join(''),
  regen: () => `<path d="M-26 4 Q-36 4 -36 -6 Q-36 -18 -22 -18 Q-18 -32 -2 -30 Q12 -36 20 -22 Q36 -22 34 -6 Q32 4 22 4 Z" fill="#c9d1de" stroke="${INK}" stroke-width="2.5"/>${[-22, -8, 6, 20].map(x => `<line x1="${x}" y1="12" x2="${x - 6}" y2="30" stroke="${BLU}" stroke-width="4" stroke-linecap="round"/>`).join('')}`,
  sneeuw: () => `${[0, 60, 120].map(a => `<g transform="rotate(${a})"><line x1="0" y1="-30" x2="0" y2="30" stroke="${BLU}" stroke-width="4" stroke-linecap="round"/><path d="M-8 -22 L0 -14 L8 -22 M-8 22 L0 14 L8 22" fill="none" stroke="${BLU}" stroke-width="3.5" stroke-linecap="round"/></g>`).join('')}`,
  ruit: () => `<path d="M-36 22 L-28 -22 Q0 -30 28 -22 L36 22 Q0 16 -36 22 Z" fill="#d8eef7" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M-20 14 L-14 -12 M-4 12 L2 -16 M14 12 L18 -12" stroke="#fff" stroke-width="3"/>`,
  brug: () => `<path d="M-38 10 Q0 -22 38 10" fill="none" stroke="${INK}" stroke-width="5"/><line x1="-38" y1="10" x2="38" y2="10" stroke="${INK}" stroke-width="3"/><rect x="-20" y="-12" width="40" height="7" rx="3" fill="#bfe3f5" transform="rotate(-8)"/><line x1="-26" y1="10" x2="-26" y2="28" stroke="${INK}" stroke-width="4"/><line x1="26" y1="10" x2="26" y2="28" stroke="${INK}" stroke-width="4"/>`,
  meter: () => `<path d="M-32 14 A34 34 0 0 1 32 14" fill="none" stroke="${INK}" stroke-width="5"/><line x1="0" y1="14" x2="18" y2="-12" stroke="${RED}" stroke-width="4" stroke-linecap="round"/><circle cx="0" cy="14" r="5" fill="${INK}"/>`,
  auto: () => `<path d="M-38 10 L-34 -4 L-20 -8 L-10 -22 L16 -22 L26 -8 L38 -4 L38 10 Z" fill="${BLU}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M-8 -18 L14 -18 L20 -8 L-14 -8 Z" fill="#cfe6f7"/><circle cx="-22" cy="12" r="8" fill="${INK}"/><circle cx="24" cy="12" r="8" fill="${INK}"/>`,
  slot: () => `<rect x="-22" y="-6" width="44" height="36" rx="6" fill="${AMBER}" stroke="${INK}" stroke-width="3"/><path d="M-12 -6 L-12 -18 Q-12 -32 0 -32 Q12 -32 12 -18 L12 -6" fill="none" stroke="${INK}" stroke-width="5"/><circle cy="10" r="5" fill="${INK}"/><rect x="-2" y="10" width="4" height="10" fill="${INK}"/>`,
  rechter: () => `<rect x="-6" y="-8" width="40" height="14" rx="4" fill="#8a5a3a" stroke="${INK}" stroke-width="2.5" transform="rotate(-30)"/><rect x="-2" y="0" width="7" height="36" rx="3" fill="#8a5a3a" stroke="${INK}" stroke-width="2" transform="rotate(-30)"/><rect x="-34" y="20" width="40" height="10" rx="3" fill="#6b4226" stroke="${INK}" stroke-width="2"/>`,
  kaart: () => `<rect x="-34" y="-22" width="68" height="44" rx="6" fill="#f4c6d3" stroke="${INK}" stroke-width="3"/><rect x="-26" y="-12" width="18" height="22" rx="2" fill="#fff" stroke="${INK}" stroke-width="1.5"/><line x1="0" y1="-8" x2="26" y2="-8" stroke="${INK}" stroke-width="3"/><line x1="0" y1="2" x2="22" y2="2" stroke="${INK}" stroke-width="3"/><line x1="0" y1="12" x2="18" y2="12" stroke="${INK}" stroke-width="3"/>`,
  geld: () => `<rect x="-34" y="-18" width="68" height="36" rx="4" fill="#bfe3c4" stroke="${INK}" stroke-width="3"/><circle r="11" fill="none" stroke="${INK}" stroke-width="3"/><text x="0" y="6" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="16" font-weight="800" fill="${INK}" text-anchor="middle">€</text>`,
  zandloper: () => `<path d="M-18 -30 L18 -30 L18 -26 Q18 -10 4 0 Q18 10 18 26 L18 30 L-18 30 L-18 26 Q-18 10 -4 0 Q-18 -10 -18 -26 Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M-10 -18 L10 -18 Q8 -10 0 -4 Q-8 -10 -10 -18 Z" fill="#f2c230"/><path d="M-12 26 Q0 14 12 26 Z" fill="#f2c230"/>`,
  combi: () => `<g transform="translate(-16 0) scale(0.7)">${'<path d="M-16 -26 L16 -26 L13 30 L-13 30 Z" fill="#f6c343" stroke="#1c2230" stroke-width="3"/>'}</g><text x="2" y="8" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="26" font-weight="800" fill="${INK}" text-anchor="middle">+</text><g transform="translate(22 0) scale(0.55)"><g transform="rotate(-35)"><rect x="-30" y="-12" width="60" height="24" rx="12" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M0 -12 L-18 -12 Q-30 -12 -30 0 Q-30 12 -18 12 L0 12 Z" fill="${RED}" stroke="${INK}" stroke-width="4"/></g></g>`,
  nul: () => `<circle r="30" fill="#fff" stroke="${RED}" stroke-width="5"/><text x="0" y="14" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="40" font-weight="800" fill="${RED}" text-anchor="middle">0</text>`,
  helm: () => `<path d="M-30 14 Q-32 -28 4 -30 Q32 -28 32 6 L32 14 Z" fill="${RED}" stroke="${INK}" stroke-width="3"/><path d="M6 -10 L30 -10 L30 8 L6 8 Z" fill="#3c4558" stroke="${INK}" stroke-width="2"/>`,
  gordel: () => `<rect x="8" y="-46" width="16" height="11" rx="4" fill="#7b8494" stroke="${INK}" stroke-width="2.5"/><path d="M6 -34 L24 -34 L26 14 L8 14 Z" fill="#7b8494" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M-28 10 L26 10 L26 24 L-28 24 Z" fill="#7b8494" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><line x1="20" y1="-28" x2="-8" y2="10" stroke="${RED}" stroke-width="6" stroke-linecap="round"/><line x1="-24" y1="10" x2="18" y2="10" stroke="${RED}" stroke-width="6" stroke-linecap="round"/><rect x="-12" y="6" width="9" height="9" rx="2" fill="${INK}"/>`,
  taxi: () => `<path d="M-38 10 L-34 -4 L-20 -8 L-10 -22 L16 -22 L26 -8 L38 -4 L38 10 Z" fill="#f2c230" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="-8" y="-32" width="18" height="9" rx="2" fill="${INK}"/><circle cx="-22" cy="12" r="8" fill="${INK}"/><circle cx="24" cy="12" r="8" fill="${INK}"/>`,
  achteruit: () => `<path d="M-38 10 L-34 -4 L-20 -8 L-10 -22 L16 -22 L26 -8 L38 -4 L38 10 Z" fill="${GRN}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="-22" cy="12" r="8" fill="${INK}"/><circle cx="24" cy="12" r="8" fill="${INK}"/><path d="M30 -30 L-4 -30" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M4 -38 L-6 -30 L4 -22" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
  lading: () => `<rect x="-30" y="-12" width="60" height="30" rx="3" fill="#d6a86a" stroke="${INK}" stroke-width="3"/><line x1="-30" y1="3" x2="30" y2="3" stroke="${INK}" stroke-width="2"/><path d="M-36 -16 L-36 22 M36 -16 L36 22" stroke="${RED}" stroke-width="4"/><path d="M-36 -16 Q0 -26 36 -16" fill="none" stroke="${RED}" stroke-width="4"/>`,
};
function icon(s, name, x, y, k = 1, arg) { place(s, I[name](arg), x, y, k); }

// Raster van kaarten. items: {ic, arg, k, kop, sub, ok}
function kaarten(s, items, cols, o = {}) {
  const x0 = o.x0 == null ? 16 : o.x0, y0 = o.y0 == null ? 62 : o.y0, gap = o.gap == null ? 14 : o.gap;
  const W = o.W || 800 - 2 * x0, Hall = o.H || 600 - y0 - 12;
  const rows = Math.ceil(items.length / cols);
  const w = (W - gap * (cols - 1)) / cols, h = (Hall - gap * (rows - 1)) / rows;
  items.forEach((it, i) => {
    const r = Math.floor(i / cols);
    const inRow = Math.min(cols, items.length - r * cols);
    const off = (cols - inRow) * (w + gap) / 2; // laatste rij centreren
    const x = x0 + off + (i % cols) * (w + gap), y = y0 + r * (h + gap);
    card(s, x, y, w, h, { fill: it.fill || '#fff', stroke: it.ok === false ? RED : it.ok === true ? GRN : it.ok === 'let' ? ORA : EDGE, sw: it.ok === undefined ? 2 : 3 });
    const iy = y + (o.iconY || Math.min(62, h * 0.3));
    if (it.ic) icon(s, it.ic, x + w / 2, iy, it.k || o.k || 1, it.arg);
    if (it.draw) it.draw(x, y, w, h);
    const ky = y + (o.kopY || Math.min(132, h * 0.62));
    T(s, x + w / 2, ky, it.kop, it.kopSize || o.kopSize || 19, it.ok === false ? RED : INK, 800);
    if (it.sub) T(s, x + w / 2, ky + (o.subGap || 26), it.sub, o.subSize || 16, MUTED, 600);
    if (it.ok !== undefined) mark(s, x + w - 22, y + 22, it.ok, 15);
  });
}
const pijl = (s, x1, y1, x2, y2, col = INK) => s.arrow(x1, y1, x2, y2, col, 5);

// =====================================================================
// 1. Alcohol: standaardglas en afbraak
mk('schema-gedrag4-alcohol-afbraak', 'Alcohol: alleen tijd helpt',
  'Bovenaan drie glazen: een glas bier, een glas wijn en een glaasje sterke drank. Elk glas zoals je het op café krijgt, bevat ongeveer evenveel alcohol: één standaardglas, ongeveer 10 gram alcohol. Onderaan drie kaarten. Koffie drinken helpt niet (rood kruis). Frisse lucht helpt niet (rood kruis). Alleen tijd helpt (groen vinkje): je lichaam heeft gemiddeld ongeveer anderhalf uur nodig om één standaardglas af te breken.',
  'gedrag-alcohol-grenzen', ['GEDR-016'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Alcohol: alleen tijd helpt');
    card(s, 16, 62, 768, 232, { fill: '#fff' });
    T(s, 400, 96, 'Elk glas = ongeveer 1 standaardglas', 22, INK, 800);
    const gl = [['bier', 'Bier'], ['wijn', 'Wijn'], ['sterk', 'Sterke drank']];
    gl.forEach(([ic, nm], i) => { const x = 170 + i * 230; icon(s, ic, x, 170, 1.25); T(s, x, 250, nm, 19, INK, 700); });
    s.text(285, 176, '=', { size: 40, weight: 800, fill: MUTED }); s.text(515, 176, '=', { size: 40, weight: 800, fill: MUTED });
    T(s, 400, 282, 'ongeveer 10 gram alcohol per glas', 17, MUTED, 600);
    kaarten(s, [
      { ic: 'koffie', kop: 'Koffie', sub: 'helpt niet', ok: false },
      { ic: 'wind', kop: 'Frisse lucht', sub: 'helpt niet', ok: false },
      { ic: 'klok', kop: 'Alleen tijd', sub: 'ongeveer 1,5 uur\nper glas', ok: true },
    ], 3, { y0: 308, H: 280, iconY: 78, kopY: 168 });
  });

// =====================================================================
// 2. Alcoholgrens: schaal met promille en mg/l
mk('schema-gedrag4-alcohol-grens', 'De alcoholgrens',
  'Een horizontale schaal van 0 tot meer dan 1,2 promille alcohol in het bloed, met daaronder dezelfde punten in milligram per liter uitgeademde lucht. Bij 0,2 promille (0,09 mg/l) begint de grens voor professionele bestuurders, zoals bestuurders van een vrachtwagen of bus. Bij 0,5 promille (0,22 mg/l) begint de grens voor alle andere bestuurders, ook beginners en begeleiders. Vanaf 0,8 promille (0,35 mg/l) ben je je rijbewijs meestal meteen 15 dagen kwijt.',
  'gedrag-alcohol-grenzen', ['GEDR-001', 'GEDR-003'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('De alcoholgrens');
    card(s, 16, 62, 768, 526, { fill: '#fff' });
    const x0 = 120, x1 = 750, y = 250, max = 1.4;
    const X = v => x0 + (x1 - x0) * v / max;
    // zones
    s.rect(X(0), y - 22, X(0.2) - X(0), 44, '#bfe8c9');
    s.rect(X(0.2), y - 22, X(0.5) - X(0.2), 44, '#ffe3a8');
    s.rect(X(0.5), y - 22, X(0.8) - X(0.5), 44, '#ffc18a');
    s.rect(X(0.8), y - 22, X(max) - X(0.8), 44, '#f6a3a3');
    s.add(`<rect x="${X(0)}" y="${y - 22}" width="${X(max) - X(0)}" height="44" fill="none" stroke="${INK}" stroke-width="2.5"/>`);
    T(s, X(0) - 16, y - 40, 'bloed', 16, MUTED, 700, 'end');
    T(s, X(0) - 16, y + 54, 'adem', 16, MUTED, 700, 'end');
    const pts = [[0, '0', '0'], [0.2, '0,2', '0,09'], [0.5, '0,5', '0,22'], [0.8, '0,8', '0,35'], [1.2, '1,2', '0,50']];
    for (const [v, p, m] of pts) {
      s.line(X(v), y - 30, X(v), y + 30, INK, 3);
      T(s, X(v), y - 46, p + (v ? ' ‰' : ''), 20, INK, 800);
      T(s, X(v), y + 54, m + (v ? ' mg/l' : ''), 16, MUTED, 700);
    }
    // uitleg-blokken
    const box = (x, w, col, kop, sub) => {
      s.add(`<rect x="${f(x)}" y="110" width="${f(w)}" height="70" rx="10" fill="${col}" stroke="${INK}" stroke-width="1.5"/>`);
      T(s, x + w / 2, 138, kop, 17, INK, 800); T(s, x + w / 2, 162, sub, 15, INK, 600);
    };
    box(X(0.2) - 64, 128, '#ffe3a8', 'Professioneel', 'vanaf 0,2 ‰');
    box(X(0.5) - 64, 128, '#ffc18a', 'Iedereen', 'vanaf 0,5 ‰');
    box(X(0.8) - 20, 260, '#f6a3a3', 'Vanaf 0,8', 'rijbewijs meestal 15 dagen kwijt');
    s.line(X(0.2), 180, X(0.2), y - 62, INK, 2, 'stroke-dasharray="5 5"');
    s.line(X(0.5), 180, X(0.5), y - 62, INK, 2, 'stroke-dasharray="5 5"');
    // onderaan: wie is wie
    const rij = (yy, kleur, kop, sub) => {
      s.add(`<rect x="50" y="${yy}" width="20" height="20" rx="4" fill="${kleur}" stroke="${INK}" stroke-width="1.5"/>`);
      T(s, 84, yy + 16, kop, 18, INK, 800, 'start'); T(s, 84, yy + 40, sub, 16, MUTED, 600, 'start');
    };
    rij(372, '#ffe3a8', 'Professionele bestuurder: grens 0,2 ‰', 'Bijvoorbeeld: met een vrachtwagen of bus, of een taxichauffeur met klanten.');
    rij(442, '#ffc18a', 'Alle andere bestuurders: grens 0,5 ‰', 'Ook beginners, en ook wie een leerling begeleidt.');
    rij(512, '#f6a3a3', 'Vanaf 0,8 ‰: zwaardere straffen', 'Je rijbewijs is meestal meteen 15 dagen kwijt.');
  });

// =====================================================================
// 3. Ademtest en ademanalyse
mk('schema-gedrag4-ademtest', 'Ademtest en ademanalyse',
  'Drie stappen met pijlen ertussen. Stap 1, de ademtest: je blaast in een klein toestel; dat is een snelle test. Stap 2, de ademanalyse: een ander toestel meet hoeveel alcohol er in je adem zit; dat resultaat telt als bewijs. Stap 3: je mag meteen een tweede analyse vragen; het laagste resultaat telt als de twee goed overeenkomen. Onderaan een rode balk: weigeren mag niet, dan krijg je ook 12 uur rijverbod en een zware straf.',
  'gedrag-alcohol-grenzen', ['GEDR-001'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Ademtest en ademanalyse');
    kaarten(s, [
      { ic: 'blaas', k: 1.2, kop: '1. Ademtest', sub: 'Je blaast in een toestel.\nEen snelle test.' },
      { ic: 'blaas', arg: '0,00', k: 1.2, kop: '2. Ademanalyse', sub: 'Een toestel meet hoeveel.\nDit is het bewijs.' },
      { ic: 'blaas', arg: '0,00', k: 1.2, kop: '3. Tweede analyse', sub: 'Je mag die meteen vragen.\nHet laagste resultaat telt.' },
    ], 3, { H: 366, iconY: 120, kopY: 250, subGap: 34, gap: 34 });
    pijl(s, 262, 200, 284, 200); pijl(s, 516, 200, 538, 200);
    T(s, 400, 466, 'Soms slaat de politie stap 1 over.', 17, MUTED, 700);
    s.add(`<rect x="16" y="486" width="768" height="102" rx="14" fill="#fde3e3" stroke="${RED}" stroke-width="3"/>`);
    mark(s, 60, 537, false, 20);
    T(s, 96, 528, 'Weigeren mag niet.', 22, RED, 800, 'start');
    T(s, 96, 558, 'Dan krijg je ook 12 uur rijverbod en een zware straf.', 18, INK, 600, 'start');
  });

// =====================================================================
// 4. Gevolgen van een positieve test
mk('schema-gedrag4-alcohol-gevolgen', 'Positief geblazen: wat nu?',
  'Drie kolommen, van licht naar zwaar. Van 0,5 tot 0,8 promille: 12 uur rijverbod en een boete. Van 0,8 tot 1,2 promille: 12 uur rijverbod, je rijbewijs is meestal 15 dagen kwijt en de boete is hoger. Vanaf 1,2 promille: 12 uur rijverbod, rijbewijs meestal 15 dagen kwijt en je moet voor de rechter komen. De rechter kan je het recht om te rijden voor een tijd afnemen en een alcoholslot opleggen.',
  'gedrag-alcohol-grenzen', ['GEDR-003', 'GEDR-005'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Positief geblazen: wat nu?');
    const kol = [
      { kop: '0,5 tot 0,8 ‰', kleur: '#ffe3a8', r: [['zandloper', '12 uur rijverbod'], ['geld', 'boete']] },
      { kop: '0,8 tot 1,2 ‰', kleur: '#ffc18a', r: [['zandloper', '12 uur rijverbod'], ['kaart', 'rijbewijs meestal\n15 dagen kwijt'], ['geld', 'hogere boete']] },
      { kop: 'vanaf 1,2 ‰', kleur: '#f6a3a3', r: [['zandloper', '12 uur rijverbod'], ['kaart', 'rijbewijs meestal\n15 dagen kwijt'], ['rechter', 'naar de rechter']] },
    ];
    kol.forEach((k, i) => {
      const x = 16 + i * 260, w = 248;
      card(s, x, 62, w, 526, { fill: '#fff' });
      s.add(`<rect x="${x}" y="62" width="${w}" height="54" rx="14" fill="${k.kleur}" stroke="${EDGE}" stroke-width="2"/>`);
      T(s, x + w / 2, 98, k.kop, 24, INK, 800);
      k.r.forEach(([ic, t], j) => {
        const y = 180 + j * 140;
        icon(s, ic, x + w / 2, y, 0.95);
        T(s, x + w / 2, y + 62, t, 17, INK, 700);
      });
    });
  });

// =====================================================================
// 5. Alcoholslot
mk('schema-gedrag4-alcoholslot', 'Het alcoholslot',
  'Links een auto met een blaastoestel bij het stuur. Je blaast voor je vertrekt. Rechts twee uitkomsten. Groen: minder dan 0,09 milligram per liter adem, dat is minder dan 0,2 promille: de motor start. Rood: meer alcohol: de motor start niet. Onderaan: de rechter legt het slot op, voor 1 tot 3 jaar of levenslang, en jij betaalt het.',
  'gedrag-alcoholslot', ['GEDR-005'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Het alcoholslot');
    card(s, 16, 62, 300, 380, { fill: '#fff' });
    icon(s, 'stuur', 120, 190, 1.6); icon(s, 'blaas', 236, 200, 1.3);
    T(s, 166, 330, 'Blaas voor je', 20, INK, 800); T(s, 166, 356, 'vertrekt.', 20, INK, 800);
    T(s, 166, 400, 'Het slot zit in de auto.', 16, MUTED, 600);
    const res = (y, ok, kop, sub) => {
      card(s, 360, y, 424, 180, { fill: '#fff', stroke: ok ? GRN : RED, sw: 3 });
      mark(s, 404, y + 90, ok, 26);
      T(s, 444, y + 70, kop, 21, ok ? GRN : RED, 800, 'start');
      T(s, 444, y + 104, sub, 17, INK, 600, 'start');
    };
    res(62, true, 'Motor start', 'minder dan 0,09 mg/l adem\n(minder dan 0,2 ‰)');
    res(262, false, 'Motor start niet', 'te veel alcohol in je adem');
    pijl(s, 318, 200, 352, 150, GRN); pijl(s, 318, 260, 352, 340, RED);
    card(s, 16, 456, 768, 132, { fill: '#fff' });
    icon(s, 'rechter', 80, 520, 1);
    T(s, 140, 506, 'De rechter legt het op: 1 tot 3 jaar, of levenslang.', 19, INK, 800, 'start');
    T(s, 140, 538, 'Jij betaalt het slot en volgt een begeleidingsprogramma.', 17, MUTED, 600, 'start');
    T(s, 140, 566, 'Zonder slot mag je dan geen motorvoertuig besturen.', 17, MUTED, 600, 'start');
  });

// =====================================================================
// 6. Beginners: nu en plan
mk('schema-gedrag4-beginners', 'Beginners en alcohol: nu en het plan',
  'Twee kaarten naast elkaar. Links, groen omrand: Nu. Een beginnende bestuurder heeft dezelfde grens als iedereen: 0,5 promille. Rechts, oranje omrand: Plan. De regering wil een grens van 0,2 promille voor wie minder dan 3 jaar een rijbewijs heeft. Onderaan een oranje label: nog geen wet, de datum ligt nog niet vast.',
  'gedrag-alcohol-beginners', ['GEDR-012'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Beginners en alcohol');
    const k = (x, col, kop, grens, sub, tag) => {
      card(s, x, 62, 372, 526, { fill: '#fff', stroke: col, sw: 4 });
      s.add(`<rect x="${x}" y="62" width="372" height="60" rx="14" fill="${col}"/>`);
      T(s, x + 186, 102, kop, 26, '#fff', 800);
      icon(s, 'meter', x + 186, 200, 1.6);
      T(s, x + 186, 320, grens, 54, INK, 800);
      T(s, x + 186, 380, sub, 19, INK, 700);
      if (tag) { s.add(`<rect x="${x + 56}" y="490" width="260" height="52" rx="26" fill="#fff3e0" stroke="${ORA}" stroke-width="3"/>`); T(s, x + 186, 523, tag, 20, ORA, 800); }
    };
    k(16, GRN, 'Nu', '0,5 ‰', 'Beginners hebben dezelfde\ngrens als iedereen.', null);
    k(412, ORA, 'Plan', '0,2 ‰', 'Voor wie minder dan\n3 jaar rijbewijs heeft.', 'nog geen wet');
  });

// =====================================================================
// 7. Drugs: nultolerantie en gevolgen
mk('schema-gedrag4-drugs', 'Drugs: nultolerantie',
  'Vier kaarten. Eén: nultolerantie, er is geen toegelaten hoeveelheid drugs. Twee: is de speekseltest positief, dan krijg je 12 uur rijverbod. Drie: je rijbewijs kan meteen ingetrokken worden. Vier: drugs en alcohol samen zijn nog veel gevaarlijker.',
  'gedrag-drugs', ['GEDR-006', 'GEDR-016'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Drugs: nultolerantie');
    kaarten(s, [
      { ic: 'nul', kop: 'Nultolerantie', sub: 'Geen enkele hoeveelheid\nis toegelaten.' },
      { ic: 'zandloper', kop: 'Test positief?', sub: '12 uur rijverbod.' },
      { ic: 'kaart', kop: 'Rijbewijs', sub: 'kan meteen\ningetrokken worden.' },
      { ic: 'combi', k: 1.3, kop: 'Drugs en alcohol', sub: 'samen: nog veel\ngevaarlijker.', ok: false },
    ], 2, { iconY: 72, kopY: 160, subGap: 28 });
  });

// =====================================================================
// 8. Drugs: de controle in drie stappen
mk('schema-gedrag4-drugs-controle', 'Zo controleert de politie drugs',
  'Drie stappen met pijlen ertussen. Stap 1, uiterlijke tekenen: de politie kijkt naar je ogen, je gedrag en hoe je praat, met een vaste lijst. Stap 2, speekseltest: een snelle test op de weg. Stap 3, speekselanalyse: een staal van je speeksel gaat naar een erkend labo; dat resultaat is het bewijs.',
  'gedrag-drugs', ['GEDR-006', 'GEDR-001'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Zo controleert de politie drugs');
    kaarten(s, [
      { ic: 'oog', k: 1.4, kop: '1. Tekenen', sub: 'Ogen, gedrag, spraak:\nde politie volgt\neen vaste lijst.' },
      { ic: 'staafje', k: 1.4, kop: '2. Speekseltest', sub: 'Een snelle test\nop de weg.' },
      { ic: 'labo', k: 1.4, kop: '3. Speekselanalyse', sub: 'In een erkend labo.\nDit is het bewijs.' },
    ], 3, { iconY: 150, kopY: 300, subGap: 36, gap: 34 });
    pijl(s, 262, 210, 284, 210); pijl(s, 516, 210, 538, 210);
  });

// =====================================================================
// 9. Medicijnen
mk('schema-gedrag4-medicijnen', 'Medicijnen en rijden',
  'Vier kaarten. Een pil: sommige medicijnen maken je trager of slaperig. Een groen kruis: vraag aan je arts of apotheker of je mag rijden (groen vinkje). Een bijsluiter: lees de bijsluiter (groen vinkje). Een glas en een pil: medicijnen en alcohol samen, niet doen (rood kruis).',
  'gedrag-medicatie', ['GEDR-007', 'GEDR-016'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Medicijnen en rijden');
    kaarten(s, [
      { ic: 'pil', kop: 'Let op', sub: 'Sommige medicijnen maken\nje traag of slaperig.', ok: 'let' },
      { ic: 'arts', kop: 'Vraag het', sub: 'aan je arts\nof apotheker.', ok: true },
      { ic: 'blad', kop: 'Lees', sub: 'de bijsluiter.', ok: true },
      { ic: 'combi', k: 1.3, kop: 'Met alcohol', sub: 'Liever niet: het risico\nwordt veel groter.', ok: false },
    ], 2, { iconY: 72, kopY: 160, subGap: 28 });
  });

// =====================================================================
// 10. Vermoeidheid
mk('schema-gedrag4-vermoeidheid', 'Moe achter het stuur',
  'Bovenaan een lange rit als lijn van vertrek naar aankomst, met om de 2 uur een pauze met een kopje koffie. Onderaan drie kaarten: pauzeer na maximaal 2 uur rijden; ben je slaperig, doe dan op een veilige plek een dutje van maximaal 20 minuten; een koffie vlak voor het dutje helpt, omdat de cafeïne pas na ongeveer 20 minuten werkt.',
  'gedrag-vermoeidheid', ['GEDR-009'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Moe achter het stuur');
    card(s, 16, 62, 768, 196, { fill: '#fff' });
    const y = 160, xs = 70, xe = 730;
    s.line(xs, y, xe, y, '#4a4f57', 14, 'stroke-linecap="round"');
    s.line(xs, y, xe, y, '#fff', 2, 'stroke-dasharray="12 10"');
    T(s, xs, 214, 'vertrek', 16, MUTED, 700); T(s, xe, 214, 'aankomst', 16, MUTED, 700);
    [290, 510].forEach((x, i) => {
      s.circle(x, y, 26, '#fff', `stroke="${GRN}" stroke-width="4"`);
      icon(s, 'koffie', x, y + 2, 0.55);
      T(s, x, 214, 'pauze', 17, GRN, 800);
    });
    [[180, '2 uur'], [400, '2 uur'], [620, '2 uur']].forEach(([x, t]) => T(s, x, 130, t, 18, INK, 800));
    kaarten(s, [
      { ic: 'klok', kop: 'Pauze', sub: 'na maximaal\n2 uur rijden' },
      { ic: 'bed', kop: 'Slaperig?', sub: 'dutje van\nmaximaal 20 minuten' },
      { ic: 'koffie', kop: 'Koffie', sub: 'vlak voor het dutje:\nwerkt na 20 minuten' },
    ], 3, { y0: 272, H: 316, iconY: 70, kopY: 160, subGap: 30 });
  });

// =====================================================================
// 11. Afleiding: blind rijden
mk('schema-gedrag4-afleiding', '2 seconden wegkijken',
  'Drie balken die tonen hoever je rijdt als je 2 seconden niet naar de weg kijkt. Bij 30 km/u is dat ongeveer 17 meter, bij 50 km/u ongeveer 28 meter en bij 90 km/u ongeveer 50 meter. Links bij elke balk een gsm-icoon: zolang je naar je scherm kijkt, rijd je blind.',
  'gedrag-afleiding', ['GEDR-001'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('2 seconden wegkijken = blind rijden');
    card(s, 16, 62, 768, 526, { fill: '#fff' });
    T(s, 400, 104, 'Zo ver rijd je in 2 seconden', 22, INK, 800);
    const px = 9; // pixels per meter
    const rows = [[30, 17], [50, 28], [90, 50]];
    rows.forEach(([v, m], i) => {
      const y = 170 + i * 130, x0 = 250;
      T(s, 70, y + 8, v + ' km/u', 22, INK, 800);
      s.rect(x0 - 50, y - 30, m * px + 100, 60, C.road, 'rx="6"');
      s.line(x0 - 50, y, x0 + m * px + 50, y, '#fff', 3, 'stroke-dasharray="14 12"');
      s.car(x0, y + 15, 90, 'blauw', null);
      s.add(`<rect x="${x0 + 34}" y="${y - 22}" width="${f(m * px - 40)}" height="44" fill="${RED}" opacity="0.35"/>`);
      s.arrow(x0 + 34, y + 44, x0 + m * px, y + 44, RED, 4);
      T(s, x0 + (m * px) / 2 + 20, y + 76, 'ongeveer ' + m + ' meter blind', 18, RED, 800);
      icon(s, 'gsm', 165, y + 4, 0.5);
    });
  });

// =====================================================================
// 12. Gsm: wat mag wel, wat niet
mk('schema-gedrag4-gsm', 'Gsm achter het stuur',
  'Zes kaarten. Rood kruis: gsm in de hand tijdens het rijden. Rood kruis: gsm in de hand voor een rood licht of in de file, want je auto staat dan niet stil in de zin van de wegcode. Groen vinkje: gsm in een houder die aan de auto vastzit. Groen vinkje: handsfree bellen, zonder het toestel vast te nemen. Groen vinkje: geparkeerd. Oranje uitroepteken: een route ingeven doe je best voor je vertrekt.',
  'gedrag-gsm', ['GEDR-001'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Gsm achter het stuur');
    kaarten(s, [
      { draw: (x, y, w) => { icon(s, 'hand', x + w / 2 + 14, y + 70, 1.1); icon(s, 'gsm', x + w / 2 - 4, y + 64, 0.9); }, kop: 'In de hand', sub: 'tijdens het rijden', ok: false },
      { draw: (x, y, w) => { icon(s, 'licht3', x + w / 2 - 30, y + 68, 0.9); icon(s, 'gsm', x + w / 2 + 30, y + 68, 0.8); }, kop: 'In de hand', sub: 'voor rood of in de file', ok: false },
      { ic: 'houder', kop: 'In een houder', sub: 'vast aan de auto', ok: true },
      { ic: 'handsfree', kop: 'Handsfree bellen', sub: 'zonder vast te nemen', ok: true },
      { ic: 'geparkeerd', kop: 'Geparkeerd', sub: 'dan mag het', ok: true },
      { ic: 'houder', kop: 'Route ingeven', sub: 'doe je vóór vertrek', ok: 'let' },
    ], 3, { iconY: 70, kopY: 160, subGap: 28 });
  });

// =====================================================================
// 13. Reactietijd
mk('schema-gedrag4-reactietijd', 'Je reactietijd',
  'Bovenaan een weg met een auto die van links naar rechts rijdt. Bij het eerste punt ziet de bestuurder gevaar. Tijdens de reactietijd, ongeveer 1 seconde, rijdt de auto gewoon verder aan dezelfde snelheid: bij 50 km/u is dat bijna 14 meter. Pas daarna begint het remmen. Onderaan vijf dingen die je reactietijd langer maken: alcohol, drugs, sommige medicijnen, vermoeidheid en afleiding door je gsm.',
  'gedrag-reactietijd', ['GEDR-018'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Je reactietijd');
    card(s, 16, 62, 768, 250, { fill: '#fff' });
    const y = 190;
    s.rect(30, y - 36, 740, 72, C.road, 'rx="6"');
    s.line(30, y, 770, y, '#fff', 3, 'stroke-dasharray="14 12"');
    s.car(90, y + 16, 90, 'blauw', null);
    icon(s, 'oog', 150, 96, 0.55);
    T(s, 150, 140, 'gevaar gezien', 16, INK, 800);
    s.rect(150, y - 30, 330, 28, BLU, 'opacity="0.35"');
    s.rect(480, y - 30, 160, 28, RED, 'opacity="0.35"');
    s.line(150, y - 36, 150, y + 36, INK, 3); s.line(480, y - 36, 480, y + 36, INK, 3); s.line(640, y - 36, 640, y + 36, INK, 3);
    T(s, 315, 262, 'reactietijd: ongeveer 1 seconde', 18, BLU, 800);
    T(s, 315, 288, 'je rijdt door: bij 50 km/u bijna 14 m', 16, MUTED, 700);
    T(s, 560, 262, 'remmen', 18, RED, 800);
    T(s, 480, 140, 'voet op de rem', 16, INK, 800); T(s, 640, 140, 'stil', 16, INK, 800);
    T(s, 400, 344, 'Dit maakt je reactietijd langer:', 20, INK, 800);
    kaarten(s, [
      { ic: 'bier', k: 0.8, kop: 'Alcohol' }, { ic: 'staafje', k: 0.8, kop: 'Drugs' }, { ic: 'pil', k: 0.8, kop: 'Medicijnen' },
      { ic: 'bed', k: 0.8, kop: 'Moe' }, { ic: 'gsm', k: 0.8, kop: 'Gsm' },
    ], 5, { y0: 364, H: 224, iconY: 70, kopY: 160, gap: 10, kopSize: 18 });
  });

// =====================================================================
// 14. Stopafstand: reactie + remmen
mk('schema-gedrag4-stopafstand', 'Stopafstand = reactieafstand + remafstand',
  'Twee balken, niet op schaal in meter maar wel in verhouding. Bij 50 km/u: een blauw stuk reactieafstand van bijna 14 meter en een rood stuk remafstand. Bij 100 km/u: de reactieafstand is dubbel zo lang, bijna 28 meter, en de remafstand is ongeveer vier keer zo lang. Samen vormen ze de stopafstand. Onderaan: op een nat of glad wegdek wordt de remafstand nog veel langer.',
  'gedrag-remweg', ['GEDR-018'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Stopafstand = reactie + remmen');
    card(s, 16, 62, 768, 526, { fill: '#fff' });
    const px = 7.6, x0 = 140;
    const bar = (y, v, r, b, rl, bl) => {
      T(s, 80, y + 8, v + ' km/u', 22, INK, 800);
      s.rect(x0, y - 22, r * px, 44, BLU, 'opacity="0.75"');
      s.rect(x0 + r * px, y - 22, b * px, 44, RED, 'opacity="0.75"');
      s.add(`<rect x="${x0}" y="${y - 22}" width="${f((r + b) * px)}" height="44" fill="none" stroke="${INK}" stroke-width="2"/>`);
      T(s, x0 + (r * px) / 2, y + 52, rl, 16, BLU, 800);
      T(s, x0 + r * px + (b * px) / 2, y + 52, bl, 16, RED, 800);
    };
    bar(170, 50, 14, 13, 'bijna 14 m', 'remmen');
    bar(320, 100, 28, 52, 'bijna 28 m (x 2)', 'remmen: ongeveer x 4');
    s.add(`<rect x="70" y="420" width="24" height="24" fill="${BLU}" opacity="0.75"/>`); T(s, 106, 439, 'reactieafstand: je rijdt door tot je remt', 18, INK, 700, 'start');
    s.add(`<rect x="70" y="460" width="24" height="24" fill="${RED}" opacity="0.75"/>`); T(s, 106, 479, 'remafstand: van remmen tot stilstand', 18, INK, 700, 'start');
    T(s, 400, 540, 'Nat of glad wegdek? Dan is de remafstand nog veel langer.', 18, RED, 800);
  });

// =====================================================================
// 15. Volgafstand: tweesecondenregel
mk('schema-gedrag4-volgafstand', 'De tweesecondenregel',
  'Bovenaanzicht van een weg; het verkeer rijdt van links naar rechts. Een rode voorligger rijdt net voorbij een paal langs de weg. De blauwe auto erachter telt: eenentwintig, tweeëntwintig. Komt de blauwe auto pas na die twee tellen bij de paal, dan is de afstand goed. Onderaan drie kaarten: droog wegdek minstens 2 seconden, nat wegdek 3 seconden, glad of slecht zicht nog meer.',
  'gedrag-volgafstand', ['GEDR-008'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('De tweesecondenregel');
    card(s, 16, 62, 768, 270, { fill: '#fff' });
    s.rect(24, 140, 752, 120, C.grass, 'rx="8"');
    s.rect(24, 170, 752, 70, C.road);
    s.line(24, 172, 776, 172, '#fff', 3); s.line(24, 238, 776, 238, '#fff', 3);
    s.car(560, 205, 90, 'rood', null);
    s.car(250, 205, 90, 'blauw', null);
    // paal
    s.add(`<rect x="513" y="118" width="10" height="46" rx="3" fill="#fff" stroke="${INK}" stroke-width="2"/><rect x="513" y="126" width="10" height="8" fill="${RED}"/>`);
    T(s, 530, 132, 'paal', 16, INK, 800, 'start');
    s.arrow(282, 282, 512, 282, BLU, 4);
    T(s, 400, 312, 'eenentwintig, tweeëntwintig', 20, BLU, 800);
    T(s, 400, 94, 'Voorligger voorbij de paal? Tel tot je zelf bij de paal bent.', 17, INK, 700);
    kaarten(s, [
      { ic: 'klok', kop: 'Droog', sub: 'minstens 2 seconden' },
      { ic: 'regen', kop: 'Nat', sub: '3 seconden' },
      { ic: 'sneeuw', kop: 'Glad of mist', sub: 'nog meer afstand' },
    ], 3, { y0: 346, H: 242, iconY: 62, kopY: 146, subGap: 28 });
  });

// =====================================================================
// 16. Gordel
mk('schema-gedrag4-gordel', 'Iedereen de gordel om',
  'Bovenaanzicht van een personenwagen met vijf zitplaatsen: vooraan twee en achteraan drie. Op elke plaats zit iemand met de gordel om, aangeduid met een rode diagonale band en een groen vinkje. Rechts drie kaarten met uitzonderingen: een bestuurder die achteruitrijdt, een taxichauffeur met een klant, en wie een officiële medische vrijstelling heeft.',
  'gedrag-gordel', ['GEDR-001'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Iedereen de gordel om');
    card(s, 16, 62, 370, 526, { fill: '#fff' });
    T(s, 201, 96, 'Voor en achter', 21, INK, 800);
    // auto bovenaanzicht
    s.add(`<rect x="111" y="116" width="180" height="440" rx="60" fill="${BLU}" stroke="${INK}" stroke-width="3"/><rect x="131" y="170" width="140" height="44" rx="10" fill="#cfe6f7" stroke="${INK}" stroke-width="2"/><rect x="131" y="496" width="140" height="30" rx="10" fill="#cfe6f7" stroke="${INK}" stroke-width="2"/>`);
    const seat = (x, y) => {
      s.add(`<rect x="${x - 22}" y="${y - 26}" width="44" height="52" rx="8" fill="#e6e9ef" stroke="${INK}" stroke-width="2"/><circle cx="${x}" cy="${y - 2}" r="11" fill="#f1c9a5" stroke="${INK}" stroke-width="1.5"/><line x1="${x + 16}" y1="${y - 22}" x2="${x - 16}" y2="${y + 22}" stroke="${RED}" stroke-width="6" stroke-linecap="round"/>`);
      mark(s, x + 20, y - 26, true, 10);
    };
    seat(165, 270); seat(237, 270); seat(150, 410); seat(201, 410); seat(252, 410);
    s.add(`<circle cx="165" cy="240" r="0" fill="none"/>`);
    T(s, 201, 340, 'vooraan', 15, '#fff', 800); T(s, 201, 470, 'achteraan', 15, '#fff', 800);
    T(s, 590, 96, 'Uitzonderingen', 21, INK, 800);
    kaarten(s, [
      { ic: 'achteruit', kop: 'Achteruitrijden' },
      { ic: 'taxi', kop: 'Taxichauffeur', sub: 'met een klant' },
      { ic: 'arts', kop: 'Medische vrijstelling', sub: 'officieel, van de minister' },
    ], 1, { x0: 400, W: 384, y0: 112, H: 476, iconY: 46, kopY: 108, subGap: 24, kopSize: 18 });
  });

// =====================================================================
// 17. Kinderen: 135 cm
mk('schema-gedrag4-kind-135', 'Kinderen: de grens van 135 cm',
  'Een meetlat met een rode lijn op 135 centimeter. Links een klein kind, kleiner dan 135 cm, in een kinderzitje: groen vinkje. Rechts een groter kind, 135 cm of meer, met de gewone gordel: groen vinkje. Onderaan: een kind jonger dan 18 jaar én kleiner dan 135 cm zit in een zitje dat past bij zijn lengte en gewicht.',
  'gedrag-kinderzitjes', ['GEDR-004', 'GEDR-001'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Kinderen: de grens van 135 cm');
    card(s, 16, 62, 768, 420, { fill: '#fff' });
    const yb = 450, k = 1.95; // pixels per cm
    const yl = yb - 135 * k;
    // meetlat
    s.rect(380, yb - 160 * k, 40, 160 * k, '#f7e7b0', `stroke="${INK}" stroke-width="2"`);
    for (let c = 0; c <= 160; c += 10) s.line(380, yb - c * k, c % 50 === 0 ? 404 : 394, yb - c * k, INK, 2);
    s.line(60, yl, 740, yl, RED, 4, 'stroke-dasharray="14 8"');
    s.label(400, yl - 12, '135 cm', { size: 20, bg: '#fff', stroke: RED, fg: RED });
    // kind klein in zitje (links)
    const kind = (x, h, col) => {
      const top = yb - h * k;
      s.add(`<circle cx="${x}" cy="${top + 18}" r="18" fill="#f1c9a5" stroke="${INK}" stroke-width="2.5"/><rect x="${x - 20}" y="${top + 38}" width="40" height="${f(h * k * 0.42)}" rx="10" fill="${col}" stroke="${INK}" stroke-width="2.5"/><rect x="${x - 17}" y="${f(top + 38 + h * k * 0.42)}" width="14" height="${f(yb - (top + 38 + h * k * 0.42))}" rx="5" fill="#3c4558"/><rect x="${x + 3}" y="${f(top + 38 + h * k * 0.42)}" width="14" height="${f(yb - (top + 38 + h * k * 0.42))}" rx="5" fill="#3c4558"/>`);
    };
    kind(210, 110, '#e0782a');
    kind(590, 145, '#2ea36b');
    s.line(60, yb, 740, yb, INK, 3);
    T(s, 200, 104, 'kleiner dan 135 cm', 19, INK, 800); T(s, 590, 104, '135 cm of meer', 19, INK, 800);
    mark(s, 310, 98, true, 14); mark(s, 680, 98, true, 14);
    card(s, 16, 494, 374, 94, { fill: '#fff', stroke: GRN, sw: 3 }); card(s, 410, 494, 374, 94, { fill: '#fff', stroke: GRN, sw: 3 });
    T(s, 203, 532, 'Kinderzitje', 22, INK, 800); T(s, 203, 562, 'dat past bij lengte en gewicht', 16, MUTED, 600);
    T(s, 597, 532, 'Gewone gordel', 22, INK, 800); T(s, 597, 562, 'zoals een volwassene', 16, MUTED, 600);
  });

// =====================================================================
// 18. Zitje vooraan en airbag
mk('schema-gedrag4-airbag', 'Kinderzitje vooraan',
  'Zijaanzicht van een voorste zitplaats met een kinderzitje dat naar achteren kijkt. Op het dashboard een airbag met een rood kruis: de airbag moet uit staan. Rechts twee regels: een kinderzitje mag vooraan als die plaats een gordel heeft; op een plaats zonder gordel mag geen kind jonger dan 3 jaar zitten, en vooraan op een plaats zonder gordel geen kind kleiner dan 135 cm.',
  'gedrag-kinderzitjes', ['GEDR-004', 'GEDR-001'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Kinderzitje vooraan');
    card(s, 16, 62, 420, 526, { fill: '#fff' });
    // dashboard links, stoel rechts (auto rijdt naar links)
    s.add(`<path d="M30 250 L150 230 L170 300 L160 360 L30 360 Z" fill="#5b6577" stroke="${INK}" stroke-width="3"/>`);
        // airbag-icoon met kruis
    s.circle(120, 300, 30, '#fff', `stroke="${INK}" stroke-width="2.5"`);
    s.add(`<circle cx="112" cy="300" r="14" fill="#f2c230" stroke="${INK}" stroke-width="2"/>`);
    s.add(`<g stroke="${RED}" stroke-width="6" stroke-linecap="round"><line x1="96" y1="276" x2="144" y2="324"/><line x1="144" y1="276" x2="96" y2="324"/></g>`);
    T(s, 120, 400, 'airbag uit', 20, RED, 800);
    // stoel
    s.add(`<path d="M300 520 L300 380 L400 380 L410 520 Z" fill="#7b8494" stroke="${INK}" stroke-width="3"/><path d="M380 380 L400 180 L425 182 L418 390 Z" fill="#7b8494" stroke="${INK}" stroke-width="3"/>`);
    // achterwaarts zitje: rug naar het dashboard (links), kind kijkt naar achteren (rechts)
    s.add(`<path d="M220 420 Q205 300 260 250 L290 260 Q260 320 270 420 Z" fill="#e0782a" stroke="${INK}" stroke-width="3"/><path d="M220 420 L360 420 L360 380 L270 380" fill="#e0782a" stroke="${INK}" stroke-width="3"/>`);
    s.add(`<circle cx="300" cy="330" r="22" fill="#f1c9a5" stroke="${INK}" stroke-width="2.5"/><rect x="282" y="350" width="40" height="40" rx="10" fill="#9db7e0" stroke="${INK}" stroke-width="2"/>`);
    s.arrow(330, 230, 390, 230, INK, 4); T(s, 300, 216, 'kijkt naar achteren', 16, INK, 800);
    T(s, 226, 560, 'Achterwaarts zitje vooraan: airbag uit.', 18, INK, 800);
    kaarten(s, [
      { ic: 'gordel', kop: 'Zitje vooraan mag', sub: 'als die plaats\neen gordel heeft', ok: true },
      { ic: 'nul', kop: 'Geen gordel?', sub: 'Dan geen kind\njonger dan 3 jaar.\nVooraan zonder gordel:\ngeen kind kleiner\ndan 135 cm.', ok: false },
    ], 1, { x0: 450, W: 334, y0: 62, H: 526, iconY: 70, kopY: 140, subGap: 28 });
  });

// =====================================================================
// 19. Uitzonderingen kinderzitje
mk('schema-gedrag4-kind-uitzonderingen', 'Zonder kinderzitje: alleen achterin',
  'Vier kaarten met uitzonderingen voor kinderen kleiner dan 135 cm. Een: er passen geen drie zitjes; het derde kind zit achterin met de gordel. Twee: een korte rit en er is toevallig geen zitje; het kind zit achterin met de gordel, maar niet als een ouder rijdt. Drie: een taxi zonder zitje; het kind zit niet vooraan. Vier: een voertuig met meer dan 8 zitplaatsen naast die van de bestuurder; geen zitje nodig. Onderaan: derde kind en korte rit gelden alleen voor kinderen van 3 jaar of ouder; zonder zitje zit een kind nooit vooraan.',
  'gedrag-kinderzitjes-uitzonderingen', ['GEDR-001', 'GEDR-004'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Zonder kinderzitje: alleen achterin');
    kaarten(s, [
      { draw: (x, y, w) => { const c = x + w / 2; [[-50, '#e0782a'], [0, '#e0782a'], [50, '#9aa3ad']].forEach(([dx, col], j) => { s.add(`<rect x="${c + dx - 20}" y="${y + 36}" width="40" height="50" rx="8" fill="${col}" stroke="${INK}" stroke-width="2.5"/><circle cx="${c + dx}" cy="${y + 54}" r="10" fill="#f1c9a5" stroke="${INK}" stroke-width="1.5"/>`); if (j === 2) s.add(`<line x1="${c + dx + 14}" y1="${y + 40}" x2="${c + dx - 14}" y2="${y + 82}" stroke="${RED}" stroke-width="5" stroke-linecap="round"/>`); }); }, kop: 'Derde kind', sub: 'Geen plaats voor een\nderde zitje: achterin\nmet de gordel.' },
      { ic: 'klok', kop: 'Korte rit', sub: 'Toevallig geen zitje:\nachterin met de gordel.\nNiet als een ouder rijdt.' },
      { ic: 'taxi', kop: 'Taxi', sub: 'Geen zitje in de taxi:\nhet kind zit\nniet vooraan.' },
      { draw: (x, y, w) => { s.bus(x + w / 2, y + 62, 90, null); }, kop: 'Meer dan 8 plaatsen', sub: 'naast de bestuurder:\ngeen zitje nodig.' },
    ], 2, { H: 420, iconY: 64, kopY: 128, subGap: 26, kopSize: 19 });
    s.add(`<rect x="16" y="496" width="768" height="92" rx="14" fill="#fff3e0" stroke="${ORA}" stroke-width="3"/>`);
    T(s, 400, 534, 'Derde kind en korte rit: alleen voor kinderen van 3 jaar of ouder.', 19, INK, 800);
    T(s, 400, 566, 'Zonder zitje zit een kind nooit vooraan.', 19, INK, 800);
  });

// =====================================================================
// 20. Lading
mk('schema-gedrag4-lading', 'Lading veilig vervoeren',
  'Zijaanzicht van een auto met een lading op het dak, vastgemaakt met rode banden. Vier vinkjes: de lading zit goed vast, ze kan niet vallen of over de weg slepen, je zicht blijft vrij, en je lichten, reflectoren en nummerplaat blijven zichtbaar.',
  'gedrag-lading', ['GEDR-001'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Lading veilig vervoeren');
    card(s, 16, 62, 768, 290, { fill: '#fff' });
    s.add(`<g transform="translate(400 260) scale(3.2)">${I.auto()}</g>`);
    s.add(`<g transform="translate(410 170) scale(1.8)">${I.lading()}</g>`);
    s.add(`<rect x="510" y="255" width="40" height="16" rx="2" fill="#fff" stroke="${INK}" stroke-width="2"/>`);
    T(s, 470, 300, '', 4);
    kaarten(s, [
      { kop: 'Goed vast', sub: 'met banden of een net', ok: true },
      { kop: 'Niets valt', sub: 'en niets sleept', ok: true },
      { kop: 'Zicht vrij', sub: 'voor de bestuurder', ok: true },
      { kop: 'Alles zichtbaar', sub: 'lichten en nummerplaat', ok: true },
    ], 4, { y0: 366, H: 222, kopY: 100, subGap: 30, kopSize: 19, subSize: 15, gap: 10 });
  });

// =====================================================================
// 21. Wanneer licht aan
mk('schema-gedrag4-licht-wanneer', 'Wanneer moeten je lichten aan?',
  'Twee kaarten bovenaan. Links een maan: van het vallen van de avond tot het aanbreken van de dag. Rechts mist: altijd als je niet verder dan ongeveer 200 meter duidelijk ziet, bijvoorbeeld bij mist, zware regen of sneeuw. Onderaan het gevolg: vooraan dimlicht of grootlicht, achteraan rode lichten.',
  'gedrag-lichten-wanneer', ['GEDR-001'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Wanneer moeten je lichten aan?');
    kaarten(s, [
      { ic: 'maan', k: 1.3, kop: "Van avond tot dag", sub: 'van het vallen van de avond\ntot het aanbreken van de dag' },
      { ic: 'mist', k: 1.3, kop: 'Zicht minder dan 200 m', sub: 'bij mist, zware regen\nof sneeuw, ook overdag' },
    ], 2, { H: 320, iconY: 86, kopY: 190, subGap: 32 });
    s.add(`<rect x="16" y="396" width="768" height="192" rx="14" fill="#fff" stroke="${GRN}" stroke-width="3"/>`);
    T(s, 400, 436, 'Dan moet aan:', 22, INK, 800);
    icon(s, 'lamp', 220, 492, 1.2, 'dim'); T(s, 220, 560, 'vooraan: dimlicht of grootlicht', 19, INK, 700);
    s.add(`<rect x="558" y="474" width="48" height="34" rx="7" fill="${RED}" stroke="${INK}" stroke-width="2"/>`);
    T(s, 582, 560, 'achteraan: rode lichten', 19, INK, 700);
  });

// =====================================================================
// 22. Dagrijlicht
mk('schema-gedrag4-dagrijlicht', 'Dagrijlicht is niet genoeg',
  'Twee bovenaanzichten van een auto in de regen. Links een auto met alleen dagrijlicht: vooraan licht, maar achteraan zijn de lichten bij veel auto’s uit; rood kruis. Rechts dezelfde auto met dimlicht: vooraan licht en achteraan branden de rode lichten; groen vinkje.',
  'gedrag-lichten-wanneer', ['GEDR-001'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Dagrijlicht is niet genoeg');
    const p = (ox, ok, kop, sub, achter) => {
      card(s, ox, 62, 372, 526, { fill: '#fff', stroke: ok ? GRN : RED, sw: 3 });
      T(s, ox + 186, 100, kop, 22, ok ? GRN : RED, 800);
      s.rect(ox + 106, 120, 160, 360, C.road, 'rx="8"');
      for (let i = 0; i < 26; i++) s.line(ox + 110 + (i * 37) % 150, 130 + (i * 53) % 330, ox + 104 + (i * 37) % 150, 144 + (i * 53) % 330, '#9fc4ea', 2);
      const cx = ox + 186, cy = 320;
      s.add(`<path d="M${cx - 18} ${cy - 66} L${cx - 40} ${cy - 150} L${cx - 4} ${cy - 150} Z M${cx + 18} ${cy - 66} L${cx + 4} ${cy - 150} L${cx + 40} ${cy - 150} Z" fill="#fff6b0" opacity="0.8"/>`);
      s.add(`<g transform="translate(${cx} ${cy}) scale(2)"><rect x="-16" y="-30" width="32" height="60" rx="9" fill="${CARB}" stroke="${INK}" stroke-width="2"/><rect x="-11" y="-20" width="22" height="9" rx="3" fill="#cfe6f7"/><rect x="-11" y="17" width="22" height="7" rx="3" fill="#b9d3e6"/><rect x="-14" y="-32" width="8" height="5" rx="2" fill="#fff6b0"/><rect x="6" y="-32" width="8" height="5" rx="2" fill="#fff6b0"/><rect x="-14" y="27" width="8" height="5" rx="2" fill="${achter ? '#ff2d2d' : '#5a2020'}"/><rect x="6" y="27" width="8" height="5" rx="2" fill="${achter ? '#ff2d2d' : '#5a2020'}"/></g>`);
      if (achter) s.add(`<circle cx="${cx - 20}" cy="${cy + 62}" r="14" fill="#ff2d2d" opacity="0.35"/><circle cx="${cx + 20}" cy="${cy + 62}" r="14" fill="#ff2d2d" opacity="0.35"/>`);
      T(s, cx, 520, sub, 18, INK, 700);
      mark(s, ox + 340, 96, ok, 16);
    };
    const CARB = '#2f6fd6';
    p(16, false, 'Alleen dagrijlicht', 'achteraan vaak donker', false);
    p(412, true, 'Dimlicht aan', 'voor en achter licht', true);
  });

// =====================================================================
// 23. Grootlicht of dimlicht
mk('schema-gedrag4-dimlicht', 'Grootlicht of dimlicht?',
  'Vijf kaarten. Met het grootlicht-symbool en een groen vinkje: een donkere weg zonder ander verkeer, daar mag grootlicht. Met het dimlicht-symbool: een tegenligger nadert; een bestuurder knippert met zijn grootlicht; je volgt een voertuig op minder dan 50 meter, behalve als je inhaalt; de weg is goed verlicht. In die gevallen zet je dimlicht aan.',
  'gedrag-grootlicht-dimlicht', ['GEDR-001'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Grootlicht of dimlicht?');
    kaarten(s, [
      { ic: 'lamp', arg: 'groot', k: 1.3, kop: 'Grootlicht mag', sub: 'donkere weg,\ngeen ander verkeer', ok: true },
      { ic: 'lamp', arg: 'dim', k: 1.3, kop: 'Tegenligger', sub: 'nadert:\ndimlicht aan' },
      { ic: 'lamp', arg: 'dim', k: 1.3, kop: 'Iemand knippert', sub: 'met zijn grootlicht:\nmeteen dimlicht' },
      { ic: 'lamp', arg: 'dim', k: 1.3, kop: 'Voorligger', sub: 'op minder dan 50 m\n(behalve bij inhalen)' },
      { ic: 'lamp', arg: 'dim', k: 1.3, kop: 'Verlichte weg', sub: 'genoeg licht:\ndimlicht' },
    ], 3, { iconY: 66, kopY: 150, subGap: 28 });
  });

// =====================================================================
// 24. Mistlichten
mk('schema-gedrag4-mistlicht', 'Mistlichten',
  'Twee kaarten. Links het symbool van het voormistlicht, groen: het mag bij mist, sneeuwval of felle regen, in plaats van of samen met het dimlicht of grootlicht. Rechts het symbool van het achtermistlicht, oranje: het moet aan bij mist of sneeuw met een zicht van minder dan 100 meter en bij felle regen, als je auto er een heeft. In alle andere gevallen moet het uit, want het verblindt wie achter je rijdt.',
  'gedrag-mistlichten', ['GEDR-001'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Mistlichten');
    const k = (ox, ic, col, kop, regel, sub, onder) => {
      card(s, ox, 62, 372, 526, { fill: '#fff', stroke: col, sw: 3 });
      icon(s, 'lamp', ox + 186, 150, 2, ic);
      T(s, ox + 186, 250, kop, 24, INK, 800);
      s.add(`<rect x="${ox + 96}" y="270" width="180" height="44" rx="22" fill="${col}"/>`);
      T(s, ox + 186, 300, regel, 22, '#fff', 800);
      T(s, ox + 186, 356, sub, 18, INK, 700);
      if (onder) { s.add(`<rect x="${ox + 24}" y="470" width="324" height="94" rx="12" fill="#fde3e3" stroke="${RED}" stroke-width="2"/>`); T(s, ox + 186, 508, onder, 18, RED, 800); }
    };
    k(16, 'mistvoor', GRN, 'Voormistlicht', 'mag', 'bij mist, sneeuwval\nof felle regen', null);
    k(412, 'mistachter', ORA, 'Achtermistlicht', 'moet', 'bij zicht minder dan 100 m\ndoor mist of sneeuw,\nen bij felle regen', 'Anders: uit!\nHet verblindt achterliggers.');
  });

// =====================================================================
// 25. Parkeerlicht
mk('schema-gedrag4-parkeerlicht', 'Lichten van een geparkeerde auto',
  'Bovenaanzicht van een straat in de bebouwde kom bij nacht. Het verkeer rijdt rechts. Rechts aan de stoeprand staat een geparkeerde auto evenwijdig met de rijbaan. Alleen aan de kant van de rijbaan, de linkerkant van de auto, brandt het parkeerlicht: wit vooraan en rood achteraan. Onderaan: buiten de bebouwde kom standlichten vooraan en rode lichten achteraan; het hoeft niet als de straatverlichting je auto op ongeveer 100 meter duidelijk toont.',
  'gedrag-parkeerlicht', ['GEDR-001'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Lichten van een geparkeerde auto');
    card(s, 16, 62, 768, 360, { fill: '#232a3a', stroke: EDGE });
    s.rect(30, 110, 740, 220, C.road);
    s.rect(30, 330, 740, 40, '#9a9a94'); T(s, 400, 358, 'trottoir', 16, INK, 800);
    s.line(30, 220, 770, 220, '#fff', 3, 'stroke-dasharray="16 14"');
    // geparkeerde auto rechts aan de rand (rijrichting naar rechts in beeld = onderste helft)
    const cx = 400, cy = 296;
    s.add(`<g transform="translate(${cx} ${cy}) rotate(90) scale(1.4)"><rect x="-16" y="-30" width="32" height="60" rx="9" fill="#9aa3ad" stroke="#111" stroke-width="2"/><rect x="-11" y="-20" width="22" height="9" rx="3" fill="#cfe6f7"/><rect x="-11" y="17" width="22" height="7" rx="3" fill="#b9d3e6"/></g>`);
    // rijbaankant = bovenkant van de auto in beeld
    s.add(`<circle cx="${cx + 40}" cy="${cy - 17}" r="7" fill="#fffbe0" stroke="#fff" stroke-width="2"/><circle cx="${cx + 40}" cy="${cy - 17}" r="16" fill="#fffbe0" opacity="0.35"/>`);
    s.add(`<circle cx="${cx - 40}" cy="${cy - 17}" r="7" fill="#ff2d2d" stroke="#fff" stroke-width="2"/><circle cx="${cx - 40}" cy="${cy - 17}" r="16" fill="#ff2d2d" opacity="0.35"/>`);
    s.arrow(120, 270, 220, 270, '#fff', 5); T(s, 170, 300, 'rijrichting', 15, '#fff', 700);
    s.label(cx, 160, 'parkeerlicht aan de kant van de rijbaan', { size: 18, bg: '#fff', stroke: ORA });
    s.line(cx, 168, cx, cy - 28, ORA, 3);
    T(s, 400, 404, 'Bebouwde kom: één parkeerlicht mag (evenwijdig, zonder aanhangwagen)', 16, '#fff', 700);
    card(s, 16, 434, 768, 154, { fill: '#fff' });
    T(s, 400, 472, 'Gewoon: standlichten vooraan en rode lichten achteraan.', 19, INK, 800);
    T(s, 400, 510, 'Niet verplicht als de straatverlichting je auto', 18, MUTED, 600);
    T(s, 400, 536, 'op ongeveer 100 meter duidelijk zichtbaar maakt.', 18, MUTED, 600);
  });

// =====================================================================
// 26. Regen
mk('schema-gedrag4-regen', 'Rijden in de regen',
  'Vier kaarten. Trager rijden: pas je snelheid aan, want op een nat wegdek rem je over een langere afstand. Meer afstand: houd 3 seconden afstand. Dimlicht aan: als je niet verder dan ongeveer 200 meter duidelijk ziet. Felle regen: het achtermistlicht moet aan, als je auto er een heeft.',
  'gedrag-weer-regen', ['GEDR-001', 'GEDR-008'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Rijden in de regen');
    kaarten(s, [
      { ic: 'meter', k: 1.2, kop: 'Trager rijden', sub: 'je remafstand\nwordt langer' },
      { ic: 'klok', kop: 'Meer afstand', sub: '3 seconden' },
      { ic: 'lamp', arg: 'dim', k: 1.3, kop: 'Dimlicht', sub: 'als je minder dan\n200 m ver ziet' },
      { ic: 'lamp', arg: 'mistachter', k: 1.3, kop: 'Felle regen', sub: 'achtermistlicht aan' },
    ], 2, { iconY: 70, kopY: 158, subGap: 30 });
  });

// =====================================================================
// 27. Mist
mk('schema-gedrag4-mist', 'Rijden in de mist',
  'Bovenaanzicht van een weg in dichte mist; het verkeer rijdt van onder naar boven. Een blauwe auto rijdt met dimlicht vooraan en een fel rood achtermistlicht. Verderop is een andere auto bijna niet te zien. Rechts vier regels: trager rijden, meer afstand houden, dimlicht aan, en het achtermistlicht aan bij zicht minder dan 100 meter; uit zodra het zicht beter wordt.',
  'gedrag-weer-mist', ['GEDR-001', 'GEDR-015'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Rijden in de mist');
    card(s, 16, 62, 360, 526, { fill: '#fff' });
    s.rect(126, 72, 140, 506, C.road);
    s.line(196, 72, 196, 578, '#fff', 3, 'stroke-dasharray="16 14"');
    s.car(232, 170, 0, 'rood', null);
    s.defs.push('<linearGradient id="mistg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8ebef" stop-opacity="0.9"/><stop offset="0.55" stop-color="#e8ebef" stop-opacity="0.65"/><stop offset="1" stop-color="#e8ebef" stop-opacity="0.35"/></linearGradient>');
    s.add(`<rect x="16" y="62" width="360" height="526" rx="14" fill="url(#mistg)"/>`);
    s.add(`<path d="M218 382 L196 300 L270 300 L246 382 Z" fill="#fff6b0" opacity="0.8"/>`);
    s.car(232, 420, 0, 'blauw', null);
    s.add(`<circle cx="232" cy="452" r="14" fill="#ff2d2d" opacity="0.5"/><rect x="225" y="447" width="14" height="6" fill="#ff2d2d"/>`);
    T(s, 196, 540, 'achtermistlicht aan', 17, RED, 800);
    kaarten(s, [
      { kop: 'Trager rijden', sub: 'en meer afstand houden' },
      { kop: 'Dimlicht aan', sub: 'voormistlicht mag ook' },
      { kop: 'Zicht minder dan 100 m', sub: 'achtermistlicht moet aan' },
      { kop: 'Zicht weer beter', sub: 'achtermistlicht meteen uit' },
    ], 1, { x0: 390, W: 394, kopY: 44, subGap: 30, kopSize: 19, subSize: 16, gap: 10 });
  });

// =====================================================================
// 28. IJzel en sneeuw
mk('schema-gedrag4-ijzel', 'IJzel, sneeuw en gladheid',
  'Vier kaarten. Een voorruit: maak de hele ruit vrij voor je vertrekt, een klein kijkgat is niet genoeg. Een sneeuwvlok: rij trager en houd veel meer afstand. Een brug: bruggen en open plekken vriezen het eerst. Een meter met rood kruis: gebruik geen cruisecontrol op een gladde weg.',
  'gedrag-weer-ijs', ['GEDR-015'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('IJzel, sneeuw en gladheid');
    kaarten(s, [
      { ic: 'ruit', k: 1.3, kop: 'Hele ruit vrij', sub: 'een kijkgaatje\nis niet genoeg' },
      { ic: 'sneeuw', kop: 'Trager en meer afstand', sub: 'je remafstand\nwordt veel langer' },
      { ic: 'brug', k: 1.2, kop: 'Bruggen', sub: 'vriezen het eerst' },
      { ic: 'meter', k: 1.2, kop: 'Geen cruisecontrol', sub: 'op een gladde weg', ok: false },
    ], 2, { iconY: 70, kopY: 158, subGap: 30 });
  });

// =====================================================================
// 29. Nieuwe wegcode
mk('schema-gedrag4-nieuwe-code', 'De nieuwe wegcode en dit hoofdstuk',
  'Een tijdlijn. Nu en tot 1 januari 2028 gelden de regels van dit hoofdstuk. Vanaf 1 januari 2028 is de nieuwe Code van de openbare weg gepland. Daaronder drie wijzigingen: het gsm-verbod geldt ook voor wie een leerling begeleidt; op wegen waar je sneller dan 50 km/u mag, is minstens 2 seconden afstand een regel; in de bebouwde kom hoeven de lichten van een geparkeerde auto niet meer aan.',
  'gedrag-volgafstand', ['GEDR-002'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('De nieuwe wegcode en dit hoofdstuk');
    card(s, 16, 62, 768, 170, { fill: '#fff' });
    s.line(60, 150, 740, 150, INK, 5);
    s.rect(60, 136, 430, 28, GRN, 'rx="6"'); s.rect(490, 136, 250, 28, BLU, 'rx="6" opacity="0.8"');
    T(s, 275, 120, 'Nu: tot 1 januari 2028', 19, GRN, 800); T(s, 275, 200, 'de regels van dit hoofdstuk', 17, INK, 700);
    s.line(490, 120, 490, 180, INK, 4);
    T(s, 615, 120, 'Vanaf 1 januari 2028', 20, BLU, 800); T(s, 615, 200, 'nieuwe wegcode (gepland)', 17, INK, 700);
    kaarten(s, [
      { ic: 'gsm', kop: 'Gsm', sub: 'verbod ook voor\nde begeleider' },
      { ic: 'klok', kop: 'Volgafstand', sub: 'minstens 2 seconden\nwaar je sneller dan\n50 km/u mag' },
      { ic: 'geparkeerd', kop: 'Lichten bij parkeren', sub: 'in de bebouwde kom\nniet meer verplicht' },
    ], 3, { y0: 246, H: 342, iconY: 70, kopY: 160, subGap: 30 });
  });

// ---------- registratie ----------
const idx = LIST.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-les4-gedrag.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + " extra schema's (les 4, gedrag) geschreven");
