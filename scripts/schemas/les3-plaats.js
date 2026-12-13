'use strict';
// Extra schema's voor hoofdstuk 'Plaats op de weg' (les 3).
// Genereert site/img/schemas/schema-plaats3-*.svg en data/schemas-extra-les3-plaats.json (type 'uitleg').
// Gebruik: node scripts/schemas/les3-plaats.js
// Regels: rechts rijdend verkeer, geen bordcodes in zichtbare tekst, elke SVG heeft <title> + <desc>.
// Bron van de regels: KB 1 december 1975 (wegcode), zie data/bronnen/plaats.json.
const fs = require('fs');
const path = require('path');
const { Svg, C, f, ROOT } = require('./lib');

const GRN = '#1f9d55', RED = '#d63a3a', ORA = '#f08a1c', BLU = '#2f6fd6', INK = C.ink;
const PAPER = '#e9edf3', EDGE = '#c9d1de', MUTED = '#5b6577';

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
  s.add(`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${ok ? GRN : RED}" stroke="#fff" stroke-width="2.5"/>`);
  const a = r * 0.45;
  if (ok) s.add(`<path d="M${f(x - a)},${f(y)} L${f(x - a / 3)},${f(y + a * 0.8)} L${f(x + a)},${f(y - a * 0.7)}" fill="none" stroke="#fff" stroke-width="${f(r / 4)}" stroke-linecap="round" stroke-linejoin="round"/>`);
  else s.add(`<g stroke="#fff" stroke-width="${f(r / 4)}" stroke-linecap="round"><line x1="${f(x - a)}" y1="${f(y - a)}" x2="${f(x + a)}" y2="${f(y + a)}"/><line x1="${f(x + a)}" y1="${f(y - a)}" x2="${f(x - a)}" y2="${f(y + a)}"/></g>`);
}
function hatchDef(s) {
  if (!s._hatch) {
    s._hatch = 'hatchred';
    s.defs.push('<pattern id="hatchred" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#d63a3a" opacity="0.22"/><line x1="0" y1="0" x2="0" y2="12" stroke="#d63a3a" stroke-width="4"/></pattern>');
  }
  return 'url(#hatchred)';
}
function zone(s, x, y, w, h) { s.rect(x, y, w, h, hatchDef(s), 'stroke="#d63a3a" stroke-width="2"'); }
// maatlijn met eindstreepjes
function maat(s, x1, y1, x2, y2, color = INK) {
  s.line(x1, y1, x2, y2, color, 3);
  if (y1 === y2) { s.line(x1, y1 - 8, x1, y1 + 8, color, 3); s.line(x2, y2 - 8, x2, y2 + 8, color, 3); }
  else { s.line(x1 - 8, y1, x1 + 8, y1, color, 3); s.line(x2 - 8, y2, x2 + 8, y2, color, 3); }
}
const dashV = (s, x, y1, y2) => s.line(x, y1, x, y2, '#fff', 3, 'stroke-dasharray="16 14"');
const dashH = (s, y, x1, x2) => s.line(x1, y, x2, y, '#fff', 3, 'stroke-dasharray="16 14"');

// =====================================================================
// 1. Links afslaan: tegen de middenlijn (tweerichtingsweg) of linkerrand (eenrichtingsweg)
mk('schema-plaats3-links-afslaan', 'Links afslaan: waar sta je?',
  'Twee bovenaanzichten van een kruispunt met een zijstraat naar links. Links een weg met twee rijrichtingen: de blauwe auto met de linker richtingaanwijzer aan staat vlak rechts naast de middenlijn, op zijn eigen helft, en laat de rode tegenligger eerst voorbijrijden. Daarna rijdt hij in een ruime bocht de zijstraat in, aan de rechterkant van die straat. Rechts een eenrichtingsweg: de blauwe auto staat zo dicht mogelijk bij de linkerrand en slaat zo links af.',
  'richting-wijzigen-afslaan', ['PLAA-001'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Links afslaan: waar sta je?');
    const panel = (ox, kop) => {
      card(s, ox, 62, 370, 528, { fill: '#fff' });
      T(s, ox + 185, 92, kop, 21, INK, 800);
      s.rect(ox + 10, 108, 350, 400, C.grass, 'rx="10"');
    };
    // --- paneel A: tweerichtingsweg
    {
      const ox = 20; panel(ox, 'Weg met twee richtingen');
      const top = 108, bot = 508, cx = ox + 230, hw = 70, cy = 230, sh = 55; // hoofdweg x cx-hw..cx+hw, zijstraat y cy-sh..cy+sh
      s.rect(cx - hw, top, hw * 2, bot - top, C.road);
      s.rect(ox + 10, cy - sh, cx - hw - ox - 10, sh * 2, C.road);
      dashV(s, cx, top, cy - sh - 6); dashV(s, cx, cy + sh + 6, bot);
      dashH(s, cy, ox + 10, cx - hw - 6);
      // tegenligger (rood) rijdt naar beneden op zijn eigen helft (links in beeld)
      s.car(cx - 34, 160, 180, 'rood', null);
      s.route(`M ${cx - 34} 198 L ${cx - 34} 330`, RED, { w: 4 });
      // jij (blauw), tegen de middenlijn op je eigen helft
      const bx = cx + 20, by = 350;
      s.route(`M ${bx} ${by - 36} L ${bx} ${cy + 10} Q ${bx} ${cy - 28} ${cx - 50} ${cy - 28} L ${ox + 28} ${cy - 28}`, BLU, { w: 4 });
      s.car(bx, by, 0, 'blauw', null, { blink: 'L' });
      // pijl die de afstand tot de middenlijn toont
      s.label(cx + 2, 450, 'tegen de middenlijn,\nop je eigen helft', { size: 17, bg: '#fff', stroke: BLU });
      s.label(ox + 80, 370, 'tegenligger\ngaat voor', { size: 16, bg: '#fff', stroke: RED });
      mark(s, ox + 340, 128, true, 15);
      T(s, ox + 185, 545, 'Je hindert de tegenliggers niet.', 17, MUTED, 600);
      T(s, ox + 185, 570, 'Je rijdt rechts de zijstraat in.', 17, MUTED, 600);
    }
    // --- paneel B: eenrichtingsweg
    {
      const ox = 410; panel(ox, 'Eenrichtingsweg');
      const top = 108, bot = 508, cx = ox + 230, hw = 70, cy = 230, sh = 55;
      s.rect(cx - hw, top, hw * 2, bot - top, C.road);
      s.rect(ox + 10, cy - sh, cx - hw - ox - 10, sh * 2, C.road);
      dashH(s, cy, ox + 10, cx - hw - 6);
      // pijlen op het wegdek: alles rijdt naar boven
      s.arrow(cx + 35, 340, cx + 35, 290, "#fff", 6);
      s.arrow(cx + 30, 160, cx + 30, 120, '#fff', 6);
      const bx = cx - hw + 22, by = 350;
      s.route(`M ${bx} ${by - 36} L ${bx} ${cy + 20} Q ${bx} ${cy - 28} ${bx - 40} ${cy - 28} L ${ox + 28} ${cy - 28}`, BLU, { w: 4 });
      s.car(bx, by, 0, 'blauw', null, { blink: 'L' });
      s.label(cx - 10, 450, 'zo dicht mogelijk\nbij de linkerrand', { size: 17, bg: '#fff', stroke: BLU });
      mark(s, ox + 340, 128, true, 15);
      T(s, ox + 185, 545, 'Alle verkeer rijdt in dezelfde', 17, MUTED, 600);
      T(s, ox + 185, 570, 'richting: je staat links.', 17, MUTED, 600);
    }
  });

// =====================================================================
// 2. Seinen: toeter, lichtsignaal, alarmlichten
mk('schema-plaats3-signalen', 'Toeter, lichtsignaal en alarmlichten',
  'Vier kaarten. Toeter: alleen kort, om een ongeval te voorkomen. Buiten de bebouwde kom mag je ook kort toeteren om een bestuurder te waarschuwen dat je hem inhaalt. Tussen het vallen van de avond en het aanbreken van de dag geef je in plaats daarvan een kort lichtsignaal door snel te wisselen tussen grootlicht en dimlicht; bij dreigend gevaar mag je wel toeteren. Alarmlichten, alle richtingaanwijzers tegelijk: bijvoorbeeld bij pech of om te waarschuwen voor dreigend gevaar.',
  'richtingaanwijzers-gebruik', ['PLAA-001'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Toeter, lichtsignaal en alarmlichten');
    const horn = (x, y, k = 1) => {
      s.add(`<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><path d="M-34 -10 L-16 -10 L14 -30 L14 30 L-16 10 L-34 10 Z" fill="${INK}"/><path d="M26 -18 Q38 0 26 18" fill="none" stroke="${ORA}" stroke-width="5" stroke-linecap="round"/><path d="M38 -28 Q56 0 38 28" fill="none" stroke="${ORA}" stroke-width="5" stroke-linecap="round"/></g>`);
    };
    const lamp = (x, y) => {
      s.add(`<g transform="translate(${f(x)} ${f(y)})"><path d="M-10 -26 Q-40 -26 -40 0 Q-40 26 -10 26 Z" fill="#fff3a8" stroke="${INK}" stroke-width="4"/><g stroke="#e0a800" stroke-width="5" stroke-linecap="round"><line x1="0" y1="-20" x2="34" y2="-26"/><line x1="0" y1="-7" x2="38" y2="-9"/><line x1="0" y1="7" x2="38" y2="9"/><line x1="0" y1="20" x2="34" y2="26"/></g></g>`);
    };
    const kaart = (x, y, w, h, kop, regels, kleur, icon) => {
      card(s, x, y, w, h);
      s.rect(x + 14, y, w - 28, 6, kleur, 'rx="3"');
      icon(x + w / 2, y + 70);
      T(s, x + w / 2, y + 140, kop, 21, INK, 800);
      regels.forEach((r, i) => T(s, x + w / 2, y + 168 + i * 22, r, 16, MUTED, 600));
    };
    kaart(20, 64, 245, 250, 'Toeter', ['alleen kort,', 'om een ongeval', 'te voorkomen'], GRN, (x, y) => horn(x - 10, y));
    kaart(278, 64, 245, 250, 'Inhalen', ['buiten de bebouwde', 'kom: kort toeteren', 'om te waarschuwen'], BLU, (x, y) => { horn(x - 34, y, 0.75); s.car(x + 50, y, 0, 'blauw', null, { blink: 'L' }); });
    kaart(536, 64, 245, 250, "'s Nachts", ['kort lichtsignaal', 'in plaats van toeteren', '(bij gevaar mag toeteren)'], ORA, (x, y) => lamp(x - 6, y));
    // alarmlichten: achterkant van een auto met vier knipperlichten
    card(s, 20, 330, 761, 160);
    s.rect(34, 330, 733, 6, RED, 'rx="3"');
    s.add(`<g transform="translate(150 412)"><rect x="-70" y="-42" width="140" height="70" rx="16" fill="${C.blue}" stroke="${INK}" stroke-width="3"/><rect x="-50" y="-34" width="100" height="22" rx="6" fill="#cfe6f7" stroke="${INK}" stroke-width="2"/><rect x="-80" y="22" width="30" height="26" rx="6" fill="${INK}"/><rect x="50" y="22" width="30" height="26" rx="6" fill="${INK}"/><circle cx="-56" cy="8" r="11" fill="#ff9d00" stroke="#fff" stroke-width="2"/><circle cx="56" cy="8" r="11" fill="#ff9d00" stroke="#fff" stroke-width="2"/></g>`);
    s.add(`<g stroke="#ff9d00" stroke-width="4" stroke-linecap="round"><line x1="70" y1="400" x2="56" y2="392"/><line x1="70" y1="420" x2="54" y2="424"/><line x1="230" y1="400" x2="244" y2="392"/><line x1="230" y1="420" x2="246" y2="424"/></g>`);
    T(s, 290, 395, 'Alarmlichten', 24, INK, 800, 'start');
    T(s, 290, 428, 'Alle richtingaanwijzers tegelijk: bijvoorbeeld bij pech', 18, MUTED, 600, 'start');
    T(s, 290, 454, 'of om anderen te waarschuwen voor dreigend gevaar.', 18, MUTED, 600, 'start');
    s.add(`<rect x="160" y="512" width="480" height="56" rx="12" fill="${INK}"/>`);
    T(s, 400, 548, 'Nooit toeteren uit ongeduld', 22, '#fff', 700);
  });

// =====================================================================
// 3. Stilstaan- en parkeerverbod bij een kruispunt (5 m) en voor verkeerslichten (20 m)
mk('schema-plaats3-kruispunt-afstanden', 'Kruispunt: 5 meter, verkeerslichten: 20 meter',
  'Twee bovenaanzichten, niet op schaal. Links een kruispunt zonder lichten: op minder dan 5 meter van de rand van de dwarsstraat is stilstaan en parkeren verboden, rode gearceerde zones langs de rand van elke straat. Een auto in die zone staat fout (rood kruis), een auto verderop staat goed (groen vinkje). Rechts een kruispunt met verkeerslichten: op minder dan 20 meter voor de lichten is stilstaan en parkeren verboden, een lange rode gearceerde zone voor de stopstreep aan de rechterkant van de rijbaan.',
  'stilstaan-parkeerverbod-plaatsen', ['PLAA-001'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Niet stilstaan of parkeren bij een kruispunt');
    const panel = (ox, kop) => {
      card(s, ox, 60, 370, 530, { fill: '#fff' });
      T(s, ox + 185, 90, kop, 21, INK, 800);
      s.rect(ox + 10, 104, 350, 476, C.grass, 'rx="10"');
    };
    // --- paneel A: kruispunt zonder lichten, 5 m
    {
      const ox = 20; panel(ox, 'Kruispunt: 5 meter');
      const cx = ox + 185, cy = 250, hw = 50, L = ox + 10, R = ox + 360, top = 104, bot = 580;
      s.rect(cx - hw, top, hw * 2, bot - top, C.road);
      s.rect(L, cy - hw, R - L, hw * 2, C.road);
      const z = 46, d = 16; // 5 m (niet op schaal), zonebreedte langs de rand
      // zones langs de randen, op elke tak, aan beide kanten
      zone(s, cx + hw - d, cy + hw, d, z); zone(s, cx - hw, cy + hw, d, z); // zuid
      zone(s, cx + hw - d, cy - hw - z, d, z); zone(s, cx - hw, cy - hw - z, d, z); // noord
      zone(s, L + (cx - hw - L) - z, cy + hw - d, z, d); zone(s, cx - hw - z, cy - hw, z, d); // west
      zone(s, cx + hw, cy + hw - d, z, d); zone(s, cx + hw, cy - hw, z, d); // oost
      // fout: auto in de zone (zuidtak, rechterkant, rijdt naar boven)
      s.car(cx + hw - 20, cy + hw + 34, 0, 'rood', null);
      mark(s, cx + hw + 22, cy + hw + 34, false, 15);
      // goed: verder van het kruispunt
      s.car(cx + hw - 20, 470, 0, 'groen', null);
      mark(s, cx + hw + 22, 470, true, 15);
      maat(s, cx + hw + 50, cy + hw, cx + hw + 50, cy + hw + z);
      s.label(cx + hw + 100, cy + hw + 30, '5 m', { size: 18, stroke: RED });
      s.label(ox + 118, 548, 'gemeten vanaf de rand\nvan de dwarsstraat', { size: 15, stroke: MUTED });
    }
    // --- paneel B: verkeerslichten, 20 m
    {
      const ox = 410; panel(ox, 'Verkeerslichten: 20 meter');
      const cx = ox + 185, cy = 170, hw = 50, L = ox + 10, R = ox + 360, top = 104, bot = 580;
      s.rect(cx - hw, top, hw * 2, bot - top, C.road);
      s.rect(L, cy - hw, R - L, hw * 2, C.road);
      const stop = cy + hw + 10;
      s.stopline(cx + hw / 2, stop, 'h', hw - 6);
      // verkeerslicht rechts van de rijbaan
      s.add(`<g transform="translate(${cx + hw + 22} ${stop - 8})"><rect x="-11" y="-34" width="22" height="58" rx="6" fill="${INK}"/><circle cx="0" cy="-21" r="7" fill="#e23b3b"/><circle cx="0" cy="-3" r="7" fill="#5c4a14"/><circle cx="0" cy="15" r="7" fill="#1f4f2c"/></g>`);
      const z = 230; // 20 m (niet op schaal)
      zone(s, cx + hw - 18, stop + 4, 18, z);
      s.car(cx + hw - 21, stop + 150, 0, 'rood', null);
      mark(s, cx + hw + 22, stop + 150, false, 15);
      s.car(cx + hw - 21, stop + z + 60, 0, 'groen', null);
      mark(s, cx + hw + 22, stop + z + 60, true, 15);
      maat(s, cx - hw - 26, stop + 4, cx - hw - 26, stop + 4 + z);
      s.label(cx - hw - 70, stop + 4 + z / 2, '20 m', { size: 18, stroke: RED });
    }
  });

// =====================================================================
// 4. Parkeerverbod: 1 m, halte 15 m, oprit, 3 m vrije doorgang
mk('schema-plaats3-parkeerverbod', 'Hier mag je niet parkeren',
  'Vier kleine bovenaanzichten van een straat, niet op schaal; het verkeer rijdt rechts. 1: tussen twee geparkeerde auto’s blijft minstens 1 meter vrij. 2: bij een halte van bus of tram is parkeren verboden op minder dan 15 meter aan elke kant van het haltebord (rode gearceerde zone). 3: voor een oprit staat een auto fout geparkeerd (rood kruis), tenzij zijn nummerplaat leesbaar op die oprit is aangebracht. 4: een geparkeerde auto laat minder dan 3 meter vrije doorgang op de rijbaan: dat mag niet.',
  'parkeerverbod-plaatsen', ['PLAA-001'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Niet parkeren: kort stilstaan mag wel');
    const P = [[20, 62], [410, 62], [20, 330], [410, 330]];
    const kop = ['Ander voertuig: 1 meter', 'Halte: 15 meter', 'Voor een oprit', 'Vrije doorgang: 3 meter'];
    P.forEach(([x, y], i) => { card(s, x, y, 370, 258, { fill: '#fff' }); T(s, x + 185, y + 30, kop[i], 20, INK, 800); s.rect(x + 10, y + 44, 350, 204, C.grass, 'rx="8"'); });
    // straat: rijbaan y0..y0+100, rechterhelft (naar rechts rijdend) is de onderste helft
    const straat = (x, y) => { s.rect(x + 10, y + 70, 350, 100, C.road); s.rect(x + 10, y + 170, 350, 26, C.sidewalk); };
    // 1. een meter
    { const [x, y] = P[0]; straat(x, y);
      s.car(x + 110, y + 148, 90, 'blauw', null); s.car(x + 230, y + 148, 90, 'groen', null);
      maat(s, x + 140, y + 183, x + 200, y + 183);
      s.label(x + 170, y + 228, 'minstens 1 m', { size: 16, stroke: GRN });
      s.car(x + 290, y + 96, 270, 'grijs', null);
    }
    // 2. halte 15 m
    { const [x, y] = P[1]; straat(x, y);
      const hx = x + 185;
      zone(s, hx - 120, y + 140, 240, 30);
      s.add(`<g><line x1="${hx}" y1="${y + 196}" x2="${hx}" y2="${y + 178}" stroke="#8d949e" stroke-width="4"/><rect x="${hx - 26}" y="${y + 180}" width="52" height="30" rx="5" fill="${BLU}" stroke="#fff" stroke-width="2"/><text x="${hx}" y="${y + 200}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="12" font-weight="800" fill="#fff" text-anchor="middle">HALTE</text></g>`);
      maat(s, hx - 120, y + 60, hx, y + 60); maat(s, hx, y + 60, hx + 120, y + 60);
      T(s, hx - 60, y + 92, '15 m', 17, '#fff', 800); T(s, hx + 60, y + 92, '15 m', 17, '#fff', 800);
      s.car(hx - 60, y + 156, 90, 'rood', null); mark(s, hx - 60, y + 118, false, 13);
    }
    // 3. oprit
    { const [x, y] = P[2]; straat(x, y);
      const ox = x + 185;
      s.rect(ox - 40, y + 170, 80, 78, '#9aa0a8'); // oprit door trottoir naar garage
      s.rect(ox - 44, y + 226, 88, 22, '#7a4a3a');
      T(s, ox, y + 242, 'garage', 14, '#fff', 700);
      s.car(ox, y + 150, 90, 'rood', null); mark(s, ox, y + 112, false, 13);
      s.label(x + 290, y + 100, 'tenzij je\nnummerplaat\nop die oprit\nhangt', { size: 13, stroke: MUTED });
    }
    // 4. 3 meter vrije doorgang
    { const [x, y] = P[3]; straat(x, y);
      s.truck(x + 160, y + 145, 90, null, { cab: '#8e5bd1' });
      s.car(x + 165, y + 95, 270, 'geel', null);
      mark(s, x + 250, y + 145, false, 13);
      maat(s, x + 60, y + 72, x + 60, y + 122, RED);
      s.label(x + 185, y + 232, 'minder dan 3 m vrij op de rijbaan', { size: 15, stroke: RED });
    }
  });

// =====================================================================
// 5. Blauwe zone: de parkeerschijf instellen
mk('schema-plaats3-parkeerschijf', 'De parkeerschijf in de blauwe zone',
  'Links een klok die 10.05 uur aanwijst: het uur van aankomst. Een pijl wijst naar een blauwe parkeerschijf achter de voorruit, ingesteld op 10.30 uur, het streepje na het uur van aankomst. Onderaan drie kaarten: op werkdagen van 9 tot 18 uur, maximaal 2 uur tenzij de borden iets anders zeggen, en is de tijd om dan vertrek je.',
  'blauwe-zone-betalend-parkeren', ['PLAA-001', 'PLAA-002'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('De parkeerschijf in de blauwe zone');
    // klok
    card(s, 30, 70, 230, 270);
    T(s, 145, 104, 'Je komt aan', 20, INK, 800);
    s.add(`<rect x="55" y="130" width="180" height="90" rx="14" fill="${INK}"/>`);
    T(s, 145, 192, '10.05', 50, '#7dffb0', 800);
    T(s, 145, 262, 'aankomst', 18, MUTED, 600);
    T(s, 145, 290, 'om 10.05 uur', 18, MUTED, 600);
    s.arrow(275, 205, 345, 205, INK, 7);
    // schijf
    card(s, 360, 70, 410, 270);
    T(s, 565, 104, 'Je zet de schijf op 10.30 uur', 20, INK, 800);
    s.add(`<rect x="420" y="122" width="290" height="170" rx="16" fill="${C.blue}" stroke="${INK}" stroke-width="3"/>`);
    T(s, 565, 160, 'P', 34, '#fff', 800);
    s.add(`<rect x="440" y="176" width="250" height="70" rx="8" fill="#fff" stroke="${INK}" stroke-width="2"/>`);
    // schaal: 10 | 10.30 | 11 | 11.30, alleen halfuurstreepjes (de Belgische schijf telt per half uur)
    const sx = (m) => 460 + m * (210 / 90); // 0..90 minuten vanaf 10.00
    for (let m = 0; m <= 90; m += 30) s.line(sx(m), 176, sx(m), 206, INK, 3);
    T(s, sx(0), 236, '10', 18, INK, 800); T(s, sx(30), 236, '10.30', 18, RED, 800); T(s, sx(60), 236, '11', 18, INK, 800); T(s, sx(90), 236, '11.30', 16, INK, 700);
    // pijl van de schijf op 10.30
    s.add(`<path d="M ${sx(30)} 172 L ${sx(30) - 10} 152 L ${sx(30) + 10} 152 Z" fill="${RED}"/>`);
    T(s, 565, 318, 'het streepje na je aankomst', 18, MUTED, 600);
    // drie kaarten
    const k = [['Werkdagen', 'van 9 tot 18 uur', GRN], ['Maximaal 2 uur', 'tenzij de borden iets anders zeggen', BLU], ['Tijd om?', 'dan vertrek je', RED]];
    k.forEach(([a, b, col], i) => {
      const x = 30 + i * 250;
      card(s, x, 370, 236, 120);
      s.rect(x + 14, 370, 208, 6, col, 'rx="3"');
      T(s, x + 118, 418, a, 22, INK, 800);
      const words = b.split(' '); const half = Math.ceil(words.length / 2);
      if (b.length > 22) { T(s, x + 118, 448, words.slice(0, half).join(' '), 16, MUTED, 600); T(s, x + 118, 470, words.slice(half).join(' '), 16, MUTED, 600); }
      else T(s, x + 118, 452, b, 17, MUTED, 600);
    });
    s.add(`<rect x="150" y="512" width="500" height="56" rx="12" fill="${INK}"/>`);
    T(s, 400, 548, 'De schijf verzetten zonder te vertrekken mag niet', 19, '#fff', 700);
  });

// =====================================================================
// 6. Achteruitrijden: manoeuvre, voorrang aan iedereen
mk('schema-plaats3-achteruitrijden', 'Achteruitrijden: voorrang aan iedereen',
  'Bovenaanzicht van een straat met daaronder een rij parkeerplaatsen. Een blauwe auto staat met de neus naar beneden geparkeerd en wil achteruit de straat op rijden (gestippelde pijl naar achteren). Achter de auto loopt een voetganger en op de straat nadert een fietser van links, aan de rechterkant van de rijbaan. De auto wacht: achteruitrijden is een manoeuvre, dus de voetganger en de fietser gaan voor.',
  'keren-achteruitrijden', ['PLAA-001'], (s) => {
    s.rect(0, 0, 800, 600, C.grass);
    s.titel('Achteruitrijden: voorrang aan iedereen');
    // straat
    s.rect(0, 110, 800, 150, C.road);
    dashH(s, 185, 0, 800);
    s.rect(0, 260, 800, 30, C.sidewalk);
    // parkeervakken
    s.rect(120, 290, 560, 160, '#6a7079');
    for (let x = 120; x <= 680; x += 80) s.line(x, 290, x, 450, '#fff', 3);
    const kleuren = ['geel', 'groen', null, 'paars', 'wit', 'oranje', 'rood'];
    kleuren.forEach((k, i) => { if (k) s.car(160 + i * 80, 370, 180, k, null); });
    // de auto die achteruitrijdt (neus naar beneden, rijdt achteruit naar boven)
    const ax = 320, ay = 370;
    s.car(ax, ay, 180, 'blauw', null);
    s.add(`<rect x="${ax - 13}" y="${ay - 33}" width="7" height="4" fill="#fff"/><rect x="${ax + 6}" y="${ay - 33}" width="7" height="4" fill="#fff"/>`);
    s.route(`M ${ax} ${ay - 40} L ${ax} ${ay - 110} Q ${ax} ${ay - 150} ${ax - 50} ${ay - 152}`, BLU, { w: 5 });
    // voetganger achter de auto (op het trottoir) en fietser op de rijbaan (rechterkant = onderste helft)
    s.ped(ax - 40, 275, null, { rot: 90 });
    s.arrow(ax - 22, 275, ax + 20, 275, INK, 4);
    s.bike(150, 225, 90, null);
    s.arrow(180, 225, 240, 225, INK, 4);
    // labels
    s.label(400, 520, 'Achteruitrijden is een manoeuvre:', { size: 20, stroke: BLU });
    s.label(400, 556, 'voetganger en fietser gaan voor', { size: 20, stroke: GRN });
    s.label(560, 160, 'traag en goed\nrondkijken', { size: 18, stroke: BLU });
  });

// =====================================================================
// 7. Wat verandert er met de nieuwe wegcode? (gepland: 1 januari 2028; bron: wegcode.be, nieuws 9 december 2026 + korte samenvatting)
mk('schema-plaats3-nieuwe-wegcode', 'Wat verandert er met de nieuwe wegcode?',
  'Een tijdlijn. Nu gelden de regels uit dit boek. Op 1 januari 2028 is de nieuwe wegcode gepland: dan krijgen het federale niveau, Vlaanderen, Brussel en Wallonië elk een eigen reglement. Daaronder zes kaarten met wat dan verandert: het inhaalverbodsbord geldt ook tegenover motorfietsen; tripleren is ook verboden als het eerst ingehaalde voertuig een fiets, bromfiets of motorfiets is; stilstaan wordt ook verboden op een busstrook en op een rotonde; de zijdelingse afstand van 1 meter, of 1,5 meter buiten de bebouwde kom, geldt ook als de voetganger niet op de rijbaan loopt, en ook tegenover ruiters; bij pech of een ongeval zijn de alarmlichten verplicht als dat kan; een bromfiets klasse B moet op de rijbaan rijden waar maximaal 50 km/u geldt.',
  'inhaalverbod', ['PLAA-001', 'PLAA-003'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Wat verandert er met de nieuwe wegcode?');
    const y = 118;
    s.add(`<rect x="80" y="${y - 7}" width="380" height="14" rx="7" fill="${BLU}"/>`);
    s.add(`<path d="M 460 ${y - 7} L 680 ${y - 7} L 720 ${y} L 680 ${y + 7} L 460 ${y + 7} Z" fill="${ORA}"/>`);
    s.circle(200, y, 15, '#fff', `stroke="${BLU}" stroke-width="6"`);
    T(s, 200, y - 28, 'nu', 20, BLU, 800);
    T(s, 200, y + 40, 'de regels uit dit boek', 17, BLU, 700);
    s.circle(460, y, 20, '#fff', `stroke="${INK}" stroke-width="7"`);
    T(s, 460, y - 32, '1 januari 2028 (gepland)', 20, INK, 800);
    T(s, 560, y + 40, 'nieuwe wegcode, met een eigen', 16, ORA, 800);
    T(s, 560, y + 60, 'reglement voor Vlaanderen', 16, ORA, 800);
    const items = [
      ['Inhaalverbodsbord', 'ook motorfietsen mag je\ndan niet links inhalen'],
      ['Tripleren', 'ook verboden voorbij een\nfiets, bromfiets of motorfiets'],
      ['Stilstaan', 'ook verboden op een\nbusstrook en een rotonde'],
      ['Afstand 1 m / 1,5 m', 'ook als de voetganger\nniet op de rijbaan loopt,\nen ook tegenover ruiters'],
      ['Pech of ongeval', 'alarmlichten verplicht\nals dat kan'],
      ['Bromfiets klasse B', 'op de rijbaan waar\nmaximaal 50 km/u geldt']
    ];
    items.forEach(([a, b], i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const w = 236, x = 30 + col * 250, yy = 200 + row * 150;
      card(s, x, yy, w, 130);
      s.rect(x + 14, yy, w - 28, 6, ORA, 'rx="3"');
      T(s, x + w / 2, yy + 46, a, 20, INK, 800);
      T(s, x + w / 2, yy + (b.split('\n').length > 2 ? 72 : 80), b, 16, MUTED, 600);
    });
    s.add(`<rect x="110" y="520" width="580" height="56" rx="12" fill="${INK}"/>`);
    T(s, 400, 556, 'Tot de nieuwe wegcode start, gelden de regels uit dit boek', 19, '#fff', 700);
  });

// =====================================================================
// 8. Parkeren op de rijbaan: waar wel, waar niet (art. 23.1, 23.2, 25.1 9°, 10°, 11°; rijstrook = deel van de rijbaan tussen witte strepen, art. 2.2)
mk('schema-plaats3-parkeren-rijbaan', 'Parkeren op de rijbaan',
  'Zes kleine bovenaanzichten van een straat, het verkeer rijdt rechts. 1: op een straat met verkeer in twee richtingen en zonder strepen staat een auto rechts geparkeerd, evenwijdig met de rand: goed. 2: in een eenrichtingsstraat staan auto’s links en rechts geparkeerd: goed. 3: twee auto’s naast elkaar geparkeerd, in dubbele rij: fout. 4: een rijbaan die door witte strepen in rijstroken verdeeld is: daar niet parkeren, tenzij een parkeerbord het toelaat. 5: langs een gele onderbroken streep aan de rand: niet parkeren, kort stilstaan mag. 6: tegenover een geparkeerde auto, waardoor twee auto’s elkaar moeilijk kunnen kruisen: fout.',
  'parkeren-plaats-en-manier', ['PLAA-001'], (s) => {
    s.rect(0, 0, 800, 600, PAPER);
    s.titel('Parkeren op de rijbaan');
    const W = 246, H = 262;
    const kop = ['Rechts, in één rij', 'Eenrichtingsstraat', 'Dubbele rij', 'Rijstroken', 'Gele streep', 'Tegenover elkaar'];
    const sub = ['evenwijdig met de rand', 'links of rechts', 'nooit', 'tenzij een parkeerbord', 'kort stilstaan mag wel', 'als kruisen moeilijk wordt'];
    const ok = [true, true, false, false, false, false];
    for (let i = 0; i < 6; i++) {
      const px = 14 + (i % 3) * 262, py = 58 + Math.floor(i / 3) * 272;
      card(s, px, py, W, H, { fill: '#fff' });
      T(s, px + W / 2, py + 28, kop[i], 19, INK, 800);
      s.rect(px + 8, py + 40, W - 16, 170, C.grass, 'rx="8"');
      const top = py + 75, bot = py + 175, mid = (top + bot) / 2, L = px + 8, R = px + W - 8;
      s.rect(L, top, R - L, bot - top, C.road);
      const xc = px + W / 2;
      if (i === 0) { s.car(xc + 20, bot - 18, 90, 'groen', null); s.car(xc - 50, top + 25, 270, 'grijs', null); }
      if (i === 1) { s.car(xc - 50, bot - 18, 90, 'groen', null); s.car(xc + 40, top + 18, 90, 'blauw', null); s.arrow(xc - 20, mid, xc + 40, mid, '#fff', 5); }
      if (i === 2) { s.car(xc, bot - 18, 90, 'blauw', null); s.car(xc, bot - 54, 90, 'rood', null); }
      if (i === 3) { dashH(s, mid, L, R); s.car(xc, bot - 18, 90, 'rood', null); }
      if (i === 4) { s.add(`<line x1="${L}" y1="${bot - 3}" x2="${R}" y2="${bot - 3}" stroke="${C.yellow}" stroke-width="5" stroke-dasharray="18 12"/>`); s.car(xc, bot - 24, 90, 'rood', null); }
      if (i === 5) { s.car(xc, bot - 18, 90, 'blauw', null); s.car(xc + 4, top + 18, 270, 'rood', null); s.car(xc - 80, mid + 2, 90, 'grijs', null); }
      mark(s, px + W - 26, py + 62, ok[i], 14);
      T(s, px + W / 2, py + 240, sub[i], 16, ok[i] ? GRN : RED, 700);
    }
  });

// ---------- registratie ----------
const idx = LIST.slice().sort((a, b) => a.naam.localeCompare(b.naam));
fs.writeFileSync(path.join(ROOT, 'data', 'schemas-extra-les3-plaats.json'), JSON.stringify(idx, null, 1) + '\n');
console.log(idx.length + " extra schema's (les 3, plaats) geschreven");
