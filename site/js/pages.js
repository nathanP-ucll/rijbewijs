/* Overige pagina's: start, proefexamen, oefenbank, mijn fouten, spiekbrief, bronnen. */
(function () {
  'use strict';
  var App = window.App, C = App.C, el = App.el;
  var page = document.body.getAttribute('data-page');

  function storageNotice() {
    if (App.storageOK()) return null;
    return el('p', { class: 'notice warn' }, 'Je browser bewaart geen gegevens voor deze site (privémodus of geblokkeerd). De cursus werkt, maar je voortgang en je foute vragen verdwijnen zodra je de pagina sluit.');
  }
  function examPool(lessen) {
    return C.oefeningen.filter(function (o) { return o.examen !== false && !o.mini && (!lessen || lessen.indexOf(o.les) >= 0); });
  }

  /* ================= START ================= */
  function home() {
    var books = C.boeken, ids = [1, 2, 3, 4];
    var tot = 0, done = 0;
    ids.forEach(function (l) { var b = books[l]; if (!b) return; tot += b.pages.length; b.pages.forEach(function (_, i) { if (App.isDone(l, i)) done++; }); });
    var exOk = Object.keys(App.state.res).filter(function (k) { return App.state.res[k] === 1 && App.exById(k); }).length;
    var exSeen = Object.keys(App.state.res).filter(function (k) { return App.exById(k); }).length;
    var pct = tot ? Math.round(100 * done / tot) : 0;
    var box = document.getElementById('home-progress');
    var lastExam = App.state.exam.length ? App.state.exam[App.state.exam.length - 1] : null;
    box.innerHTML = '';
    var r = 44, circ = 2 * Math.PI * r;
    box.appendChild(el('div', { class: 'ring-wrap' },
      el('div', { class: 'ring', role: 'img', 'aria-label': pct + ' procent van de pagina’s gelezen', html:
        '<svg viewBox="0 0 100 100" width="132" height="132"><circle class="ring-bg" cx="50" cy="50" r="' + r + '"/><circle class="ring-fg" cx="50" cy="50" r="' + r + '" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + (circ * (1 - pct / 100)).toFixed(1) + '" transform="rotate(-90 50 50)"/></svg><span class="ring-n">' + pct + '<small>%</small></span>' }),
      el('div', { class: 'ring-text' }, el('h2', {}, 'Jouw voortgang'),
        el('ul', { class: 'mini-stats' },
          el('li', {}, el('strong', {}, done + ' / ' + tot), ' pagina’s gelezen'),
          el('li', {}, el('strong', {}, String(exOk)), ' van ' + exSeen + ' beantwoorde oefeningen juist'),
          lastExam ? el('li', {}, 'Laatste proefexamen: ', el('strong', {}, lastExam.pts + '/' + lastExam.max), lastExam.geslaagd ? ' (geslaagd)' : ' (niet geslaagd)') : el('li', {}, 'Nog geen proefexamen gedaan')))));
    var n = storageNotice(); if (n) box.appendChild(n);

    // verder waar je bleef
    var lastLes = App.state.recent, lastPg = lastLes ? App.state.last[lastLes] : 0;
    if (!(lastPg > 1)) lastLes = null;
    if (lastLes) {
      var act = document.getElementById('hero-actions');
      act.innerHTML = '';
      act.appendChild(el('a', { class: 'btn btn-primary btn-lg', href: 'les' + lastLes + '.html#p' + lastPg }, 'Verder: les ' + lastLes + ', pagina ' + lastPg));
      act.appendChild(el('a', { class: 'btn btn-lg', href: '#inleiding' }, 'Hoe werkt het?'));
    }

    // lessenkaarten
    var grid = document.getElementById('lesson-grid'); grid.innerHTML = '';
    ids.forEach(function (l) {
      var b = books[l]; if (!b) return;
      var nd = b.pages.filter(function (_, i) { return App.isDone(l, i); }).length;
      var p = Math.round(100 * nd / b.pages.length);
      var nEx = C.oefeningen.filter(function (o) { return o.les === l; }).length;
      var eind = App.state.eind[l];
      var themas = b.themas.map(function (t) { return t.naam; });
      grid.appendChild(el('a', { class: 'lesson-card card les-' + l, href: 'les' + l + '.html' + (App.state.last[l] > 1 ? '#p' + App.state.last[l] : '') },
        el('span', { class: 'lesson-n', 'aria-hidden': 'true' }, String(l)),
        el('div', { class: 'lesson-body' },
          el('p', { class: 'eyebrow' }, 'Les ' + l),
          el('h3', {}, b.titel),
          el('p', { class: 'muted' }, b.ondertitel),
          el('ul', { class: 'tag-list' }, themas.map(function (t) { return el('li', {}, t); })),
          el('div', { class: 'lesson-meta' }, el('span', {}, b.pages.filter(function (q) { return q.t === 'pagina'; }).length + ' pagina’s'), nEx ? el('span', {}, nEx + ' oefeningen') : null, eind ? el('span', {}, 'Eindtest: ' + eind.score + '/' + eind.total) : null),
          el('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': p, 'aria-label': 'Voortgang les ' + l }, el('span', { class: 'progress-fill', style: 'width:' + p + '%' })),
          el('span', { class: 'lesson-cta' }, nd === 0 ? 'Begin met deze les' : nd >= b.pages.length ? 'Les herhalen' : 'Ga verder (' + p + '%)'))));
    });
    var fc = document.getElementById('fouten-count');
    var nf = App.foutIds().filter(App.exById).length;
    if (fc && nf) { fc.hidden = false; fc.textContent = nf; }
  }

  /** Kaartje met hoe ver je zit in de rotatie van een stapel vragen. */
  function rotatieKaart(stapel, pool, woord) {
    var st = App.rotatie.stand(stapel, pool);
    var pct = st.totaal ? Math.round(st.gedaan / st.totaal * 100) : 0;
    var reset = el('button', { type: 'button', class: 'btn btn-sm' }, 'Opnieuw van nul beginnen');
    var kaart = el('section', { class: 'card rot-card' },
      el('h2', {}, 'Elke keer andere vragen'),
      el('p', {}, st.gedaan
        ? 'Je hebt al ' + st.gedaan + ' van de ' + st.totaal + ' ' + woord + ' juist beantwoord' + (st.ronde > 1 ? ' (ronde ' + st.ronde + ')' : '') + '. Je krijgt eerst de vragen die je nog niet had of fout had. Heb je ze allemaal juist gehad, dan begint de lijst opnieuw.'
        : 'Er zijn ' + st.totaal + ' ' + woord + '. Je krijgt ze in willekeurige volgorde, ook de antwoorden. Een vraag die je juist had, komt pas terug als je alle andere gehad hebt. Foute vragen komen terug.'),
      el('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct, 'aria-label': 'Al juist beantwoord' }, el('span', { class: 'progress-fill', style: 'width:' + pct + '%' })),
      st.gedaan ? el('p', { class: 'form-actions' }, reset) : null);
    reset.addEventListener('click', function () {
      if (!window.confirm('Alle vragen opnieuw als "nog niet gehad" zetten?')) return;
      var r = App.state.rot && App.state.rot[stapel];
      if (r) { pool.forEach(function (o) { delete r.ok[o.id]; }); App.save(); }
      kaart.replaceWith(rotatieKaart(stapel, pool, woord));
    });
    return kaart;
  }

  /* ================= PROEFEXAMEN ================= */
  function exam() {
    var root = document.getElementById('exam-root');
    var cfgSaved = App.state.examcfg || {};
    /* Startscherm: echt examen of snel examen (zoals het echte examen), en het oude proefexamen op maat. */
    function kies() {
      root.innerHTML = '';
      var pool = App.examenPool ? App.examenPool() : [];
      root.appendChild(el('header', { class: 'page-head' }, el('p', { class: 'eyebrow' }, 'Test jezelf'), el('h1', {}, 'Examen'),
        el('p', { class: 'lead' }, 'Oefen zoals op het echte theorie-examen: een foto, de vraag wordt voorgelezen en je hebt 15 seconden. Pas op het einde zie je wat fout was en waarom.')));
      var n0 = storageNotice(); if (n0) root.appendChild(n0);
      var cfg = App.state.xmcfg || { min: 10, audio: true };
      var audioInp = el('input', { type: 'checkbox', id: 'xm-audio', checked: cfg.audio !== false });
      var audioRow = el('div', { class: 'form-row' }, audioInp, el('label', { for: 'xm-audio' }, 'Vragen voorlezen (zet je geluid aan, liefst met oortjes)'));
      if (!window.speechSynthesis) { audioInp.checked = false; audioInp.disabled = true; audioRow.appendChild(el('span', { class: 'muted small' }, ' Je browser kan niet voorlezen.')); }
      function save(extra) { cfg.audio = audioInp.checked; for (var k in extra) cfg[k] = extra[k]; App.state.xmcfg = cfg; App.save(); }
      function start(aantal, titel, soort) {
        var exs = App.kiesExamenvragen(aantal);
        root.innerHTML = '';
        var box = el('div'); root.appendChild(box);
        App.runExamen(box, { exercises: exs, titel: titel, audio: audioInp.checked, restart: kies, stapel: 'examen',
          onFinish: function (t) {
            App.state.exam.push({ ts: Date.now(), pts: Math.round(t.n === 50 ? 50 - t.straf : t.op50), max: 50, n: t.n, geslaagd: t.geslaagd, soort: soort });
            App.state.exam = App.state.exam.slice(-30); App.save();
          } });
        window.scrollTo(0, 0);
      }
      var tekort = pool.length < 50;
      var echtBtn = el('button', { type: 'button', class: 'btn btn-primary btn-lg', disabled: tekort }, 'Start het echte examen');
      echtBtn.addEventListener('click', function () { save({}); start(50, 'Examen', 'echt'); });
      var slider = el('input', { type: 'range', id: 'xm-min', min: 5, max: 20, step: 1, value: cfg.min || 10, class: 'xm-slider' });
      var out = el('output', { for: 'xm-min', class: 'xm-out' });
      var snelBtn = el('button', { type: 'button', class: 'btn btn-primary btn-lg' }, 'Start het snelle examen');
      function upd() {
        var m = parseInt(slider.value, 10), k = Math.min(App.snelAantal(m), pool.length);
        out.textContent = m + ' minuten · ' + k + ' vragen · je mag ' + String(Math.round(9 * k / 50 * 10) / 10).replace('.', ',') + ' strafpunten hebben';
        snelBtn.disabled = k < 1;
      }
      slider.addEventListener('input', upd); upd();
      snelBtn.addEventListener('click', function () { var m = parseInt(slider.value, 10); save({ min: m }); start(Math.min(App.snelAantal(m), pool.length), 'Snel examen', 'snel'); });
      root.appendChild(el('div', { class: 'xm-choices' },
        el('section', { class: 'card xm-choice' }, el('h2', {}, 'Echt examen'),
          el('ul', { class: 'ticks' },
            el('li', {}, el('strong', {}, '50 vragen'), ' met een foto of situatie, telkens 2 of 3 antwoorden.'),
            el('li', {}, 'De vraag wordt voorgelezen. Daarna heb je ', el('strong', {}, '15 seconden'), '.'),
            el('li', {}, 'Je kan niet terug naar een vorige vraag. Het duurt ongeveer 30 minuten.'),
            el('li', {}, 'Start met 50 punten: fout −1, zware fout −5. ', el('strong', {}, 'Geslaagd vanaf 41'), '.')),
          tekort ? el('p', { class: 'notice warn' }, 'Er zijn nog maar ' + pool.length + ' examenvragen. Het echte examen kan pas vanaf 50.') : null,
          el('div', { class: 'form-actions' }, echtBtn)),
        el('section', { class: 'card xm-choice' }, el('h2', {}, 'Snel examen'),
          el('p', {}, 'Zelfde soort vragen en regels, maar korter. Kies hoeveel tijd je hebt.'),
          el('label', { for: 'xm-min', class: 'xm-slider-lbl' }, 'Tijd'), slider, out,
          el('p', { class: 'muted small' }, 'Je foutmarge wordt omgerekend: dezelfde verhouding als 9 strafpunten op 50 vragen.'),
          el('div', { class: 'form-actions' }, snelBtn))));
      root.appendChild(rotatieKaart('examen', pool, 'examenvragen'));
      root.appendChild(el('section', { class: 'card form' }, audioRow));
      root.appendChild(el('p', {}, el('button', { type: 'button', class: 'btn', on: { click: setup } }, 'Liever een proefexamen per les?')));
      var hist = App.state.exam.slice(-5).reverse();
      if (hist.length) {
        root.appendChild(el('section', { class: 'card' }, el('h2', {}, 'Je vorige examens'),
          el('ul', { class: 'hist' }, hist.map(function (h) {
            var d = new Date(h.ts);
            return el('li', {}, el('span', { class: 'badge ' + (h.geslaagd ? 'badge-ok' : 'badge-bad') }, h.geslaagd ? 'Geslaagd' : 'Niet geslaagd'),
              el('strong', {}, ' ' + h.pts + '/' + h.max), el('span', { class: 'muted' }, ' · ' + (h.soort === 'echt' ? 'echt examen' : h.soort === 'snel' ? 'snel examen' : 'proefexamen per les') + ' · ' + h.n + ' vragen · ' + d.toLocaleDateString('nl-BE') + ' ' + d.toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' })));
          }))));
      }
    }
    function setup() {
      root.innerHTML = '';
      root.appendChild(el('header', { class: 'page-head' }, el('p', { class: 'eyebrow' }, 'Test jezelf'), el('h1', {}, 'Proefexamen'),
        el('p', { class: 'lead' }, 'Een oefenexamen met dezelfde puntentelling als het theorie-examen in Vlaanderen.')));
      var n = storageNotice(); if (n) root.appendChild(n);
      root.appendChild(el('section', { class: 'card prose' }, el('h2', {}, 'Zo werkt de puntentelling'),
        el('ul', { class: 'ticks' },
          el('li', {}, 'Je start met evenveel punten als er vragen zijn (bij 50 vragen: 50 punten).'),
          el('li', {}, 'Een fout of onbeantwoord antwoord kost ', el('strong', {}, '1 punt'), '.'),
          el('li', {}, 'Een fout antwoord op een vraag over een ', el('strong', {}, 'zware overtreding (3de of 4de graad)'), ' of over de ', el('strong', {}, 'maximumsnelheid'), ' kost ', el('strong', {}, '5 punten'), '.'),
          el('li', {}, 'Geslaagd: minstens ', el('strong', {}, '41 op 50'), '. Met een ander aantal vragen gebruiken we dezelfde verhouding.'),
          el('li', {}, 'Je krijgt pas feedback na het afronden: dan zie je ook wat je moet herhalen.'))));
      var lessen = [1, 2, 3, 4];
      var checks = lessen.map(function (l) {
        var cnt = examPool([l]).length;
        var inp = el('input', { type: 'checkbox', checked: (cfgSaved.lessen || lessen).indexOf(l) >= 0 && cnt > 0, disabled: cnt === 0 });
        return { l: l, inp: inp, lab: el('label', { class: 'check-pill' }, inp, el('span', {}, 'Les ' + l + ' ', el('small', {}, '(' + cnt + ' vragen)'))) };
      });
      var maxPool = examPool().length;
      var nInp = el('input', { type: 'number', id: 'ex-n', min: 1, max: Math.max(1, maxPool), value: Math.min(cfgSaved.n || 50, Math.max(1, maxPool)), class: 'txt narrow' });
      var tInp = el('input', { type: 'number', id: 'ex-t', min: 0, max: 180, value: cfgSaved.min != null ? cfgSaved.min : 0, class: 'txt narrow' });
      var sw = el('input', { type: 'checkbox', id: 'ex-sw', checked: cfgSaved.sw !== false });
      var msg = el('p', { class: 'muted small', id: 'ex-pool' });
      function poolNow() { var ls = checks.filter(function (c) { return c.inp.checked; }).map(function (c) { return c.l; }); return examPool(ls); }
      function upd() {
        var p = poolNow().length;
        nInp.max = Math.max(1, p);
        var st = App.rotatie.stand('proef', poolNow());
        msg.textContent = p ? p + ' vragen beschikbaar in je selectie. ' + (st.gedaan ? 'Je had er al ' + st.gedaan + ' juist; die komen pas terug als je de andere gehad hebt.' : 'Je krijgt ze in willekeurige volgorde, nieuwe en foute vragen eerst.') : 'Kies minstens één les met vragen.';
        startBtn.disabled = p === 0;
      }
      var startBtn = el('button', { type: 'button', class: 'btn btn-primary btn-lg' }, 'Start het proefexamen');
      var form = el('section', { class: 'card form' }, el('h2', {}, 'Instellingen'),
        el('fieldset', {}, el('legend', {}, 'Vragen uit'), el('div', { class: 'pill-row' }, checks.map(function (c) { return c.lab; }))),
        el('div', { class: 'form-row' },
          el('label', { for: 'ex-n' }, 'Aantal vragen'), nInp,
          el('label', { for: 'ex-t' }, 'Tijdslimiet in minuten (0 = geen limiet)'), tInp),
        el('div', { class: 'form-row' }, sw, el('label', { for: 'ex-sw' }, 'Tijd tonen tijdens het examen')),
        msg, el('div', { class: 'form-actions' }, startBtn));
      root.appendChild(form);
      checks.forEach(function (c) { c.inp.addEventListener('change', upd); });
      upd();
      startBtn.addEventListener('click', function () {
        var ls = checks.filter(function (c) { return c.inp.checked; }).map(function (c) { return c.l; });
        var pool = examPool(ls);
        var n = Math.max(1, Math.min(parseInt(nInp.value, 10) || 50, pool.length));
        var min = Math.max(0, parseInt(tInp.value, 10) || 0);
        App.state.examcfg = { lessen: ls, n: n, min: min, sw: sw.checked }; App.save();
        run(App.rotatie.kies('proef', pool, n).map(App.mengOpties), min, sw.checked);
      });
      var hist = App.state.exam.slice(-5).reverse();
      if (hist.length) {
        root.appendChild(el('section', { class: 'card' }, el('h2', {}, 'Je vorige proefexamens'),
          el('ul', { class: 'hist' }, hist.map(function (h) {
            var d = new Date(h.ts);
            return el('li', {}, el('span', { class: 'badge ' + (h.geslaagd ? 'badge-ok' : 'badge-bad') }, h.geslaagd ? 'Geslaagd' : 'Niet geslaagd'),
              el('strong', {}, ' ' + h.pts + '/' + h.max), el('span', { class: 'muted' }, ' · ' + h.n + ' vragen · ' + d.toLocaleDateString('nl-BE') + ' ' + d.toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' })));
          }))));
      }
    }
    function run(exs, min, showTimer) {
      root.innerHTML = '';
      var n = exs.length, pass = Math.round(n * 41 / 50);
      root.appendChild(el('header', { class: 'page-head compact' }, el('p', { class: 'eyebrow' }, 'Proefexamen'), el('h1', {}, n + ' vragen'),
        el('p', { class: 'muted' }, 'Start: ' + n + ' punten · fout -1 · zware fout -5 · slagen vanaf ' + pass + (n !== 50 ? ' (zelfde verhouding als 41 op 50)' : ''))));
      var q = el('div'); root.appendChild(q);
      App.runQuiz(q, {
        exercises: exs, scoring: 'exam', start: n, passMark: pass, timeLimit: min * 60, showTimer: showTimer || min > 0, stapel: 'proef',
        restart: kies, restartLabel: 'Nieuw examen',
        onFinish: function (res) {
          App.state.exam.push({ ts: Date.now(), pts: res.pts, max: n, n: n, geslaagd: res.geslaagd });
          App.state.exam = App.state.exam.slice(-30); App.save();
        }
      });
      window.scrollTo(0, 0);
    }
    kies();
  }

  /* ================= OEFENBANK ================= */
  function bank() {
    var root = document.getElementById('bank-root');
    var all = C.oefeningen.slice().sort(function (a, b) { return (a.les - b.les) || String(a.onderwerp).localeCompare(String(b.onderwerp)) || String(a.id).localeCompare(String(b.id)); });
    if (!all.length) { root.innerHTML = ''; root.appendChild(el('p', { class: 'notice' }, 'Er zijn nog geen oefeningen beschikbaar.')); return; }
    function sel(id, label, opts) {
      var s = el('select', { id: id, class: 'sel' }, opts.map(function (o) { return el('option', { value: o[0] }, o[1]); }));
      return { s: s, wrap: el('div', { class: 'field' }, el('label', { for: id }, label), s) };
    }
    var fLes = sel('f-les', 'Les', [['', 'Alle lessen']].concat([1, 2, 3, 4].map(function (l) { return [String(l), 'Les ' + l]; })).concat([['0', 'Examenvragen']]));
    var onderw = C.curriculum.filter(function (c) { return all.some(function (o) { return o.onderwerp === c.id; }); });
    var fOnd = sel('f-ond', 'Onderwerp', [['', 'Alle onderwerpen']].concat(onderw.map(function (c) { return [c.id, c.naam]; })));
    var types = Object.keys(all.reduce(function (m, o) { m[o.type] = 1; return m; }, {}));
    var fType = sel('f-type', 'Type', [['', 'Alle types']].concat(types.map(function (t) { return [t, App.TYPE_LABEL[t] || t]; })));
    var fMoei = sel('f-moei', 'Moeilijkheid', [['', 'Alle niveaus'], ['1', 'Makkelijk'], ['2', 'Gemiddeld'], ['3', 'Moeilijk']]);
    var fZoek = el('input', { type: 'search', id: 'f-zoek', class: 'txt', placeholder: 'Zoek in de vraag…' });
    var fMix = el('input', { type: 'checkbox', id: 'f-mix' });
    var count = el('p', { class: 'bank-count', role: 'status', 'aria-live': 'polite' });
    var out = el('div');
    root.appendChild(el('div', { class: 'filters card' }, fLes.wrap, fOnd.wrap, fType.wrap, fMoei.wrap,
      el('div', { class: 'field' }, el('label', { for: 'f-zoek' }, 'Zoeken'), fZoek),
      el('div', { class: 'field field-check' }, fMix, el('label', { for: 'f-mix' }, 'Door elkaar'))));
    root.appendChild(count); root.appendChild(out);
    function apply() {
      var l = fLes.s.value, o = fOnd.s.value, t = fType.s.value, m = fMoei.s.value, z = App.norm(fZoek.value);
      var list = all.filter(function (x) {
        return (!l || (l === '0' ? !!x.examenstijl : String(x.les) === l)) && (!o || x.onderwerp === o) && (!t || x.type === t) && (!m || String(x.moeilijkheid) === m) &&
          (!z || App.norm((x.vraag || '') + ' ' + (x.stelling || '') + ' ' + (x.tekst || '')).indexOf(z) >= 0);
      });
      if (fMix.checked) list = App.shuffle(list);
      count.textContent = list.length + ' oefening' + (list.length === 1 ? '' : 'en') + ' gevonden';
      out.innerHTML = '';
      if (!list.length) out.appendChild(el('p', { class: 'notice' }, 'Geen oefeningen met deze filters. Kies iets anders.'));
      else App.practiceList(out, list, { pageSize: 10 });
    }
    [fLes.s, fOnd.s, fType.s, fMoei.s, fMix].forEach(function (x) { x.addEventListener('change', apply); });
    fZoek.addEventListener('input', function () { clearTimeout(fZoek._t); fZoek._t = setTimeout(apply, 200); });
    apply();
  }

  /* ================= MIJN FOUTEN ================= */
  function fouten() {
    var root = document.getElementById('fouten-root');
    function draw() {
      root.innerHTML = '';
      var n = storageNotice(); if (n) root.appendChild(n);
      var exs = App.foutIds().map(App.exById).filter(Boolean);
      if (!exs.length) {
        root.appendChild(el('div', { class: 'empty card' }, el('h2', {}, 'Geen openstaande fouten'),
          el('p', {}, App.storageOK() ? 'Zodra je een vraag fout beantwoordt, komt ze hier terecht. Ga oefenen of doe het proefexamen.' : 'Je browser bewaart geen gegevens, dus hier verschijnen enkel fouten van de huidige sessie.'),
          el('p', {}, el('a', { class: 'btn btn-primary', href: 'oefenbank.html' }, 'Naar de oefenbank'), ' ', el('a', { class: 'btn', href: 'examen.html' }, 'Proefexamen'))));
        return;
      }
      var perOnd = {};
      exs.forEach(function (e) { perOnd[e.onderwerp] = (perOnd[e.onderwerp] || 0) + 1; });
      root.appendChild(el('div', { class: 'card' }, el('h2', {}, exs.length + ' vraag' + (exs.length === 1 ? '' : 'en') + ' om te herhalen'),
        el('ul', { class: 'tag-list' }, Object.keys(perOnd).map(function (k) { var c = App.cur(k); return el('li', {}, (c ? c.naam : k) + ' (' + perOnd[k] + ')'); })),
        el('p', {}, el('button', { type: 'button', class: 'btn btn-sm', on: { click: function () {
          App.state.fouten = {}; App.save(); draw();
        } } }, 'Lijst leegmaken'))));
      var box = el('div'); root.appendChild(box);
      App.practiceList(box, App.shuffle(exs), { pageSize: 10 });
    }
    draw();
  }

  /* ================= SPIEKBRIEF ================= */
  function spiek() {
    var ctr = document.getElementById('spiek-controls'), root = document.getElementById('spiek-root');
    var chosen = { 1: true, 2: true, 3: true, 4: true };
    [1, 2, 3, 4].forEach(function (l) {
      var inp = el('input', { type: 'checkbox', checked: true, id: 'sp-' + l });
      inp.addEventListener('change', function () { chosen[l] = inp.checked; draw(); });
      ctr.appendChild(el('label', { class: 'check-pill', for: 'sp-' + l }, inp, el('span', {}, 'Les ' + l)));
    });
    ctr.appendChild(el('button', { type: 'button', class: 'btn btn-primary', on: { click: function () { window.print(); } } }, 'Afdrukken'));
    /* De spiekbrief komt uit het geschreven boek (data/boek): samenvatting per hoofdstuk,
       en per paragraaf de tips en kleine tabellen. Geen ruwe onderzoeksdata, geen bordcodes. */
    function tabelVan(k) {
      if (!k.rijen || k.rijen.length > 8) return null;
      return el('div', { class: 'tbl-wrap' }, el('table', { class: 'tbl tbl-compact' },
        el('thead', {}, el('tr', {}, k.kolommen.map(function (c) { return el('th', { scope: 'col' }, App.clean(c)); }))),
        el('tbody', {}, k.rijen.map(function (r) { return el('tr', {}, r.map(function (c) { return el('td', { html: App.inline(String(c)) }); })); }))));
    }
    function tipVan(k) {
      if (k.type === 'tip' || (k.type === 'kader' && k.tekst)) return el('li', {}, k.titel ? el('strong', {}, App.clean(k.titel) + ': ') : null, el('span', { html: App.inline(k.tekst || '') }));
      return null;
    }
    function draw() {
      root.innerHTML = '';
      [1, 2, 3, 4].forEach(function (l) {
        if (!chosen[l]) return;
        var b = C.boeken[l]; if (!b || b.leeg) return;
        var sec = el('section', { class: 'spiek-les' }, el('h2', {}, 'Les ' + l + ': ' + b.titel));
        var som = {};
        b.pages.forEach(function (p) { if (p.t === 'samenvatting') som[p.hoofdstuk] = p.punten; });
        b.pages.forEach(function (p) {
          if (p.t === 'opener') {
            sec.appendChild(el('h3', { class: 'spiek-h' }, 'Hoofdstuk ' + p.hn + ': ' + p.titel));
            var pts = som[p.titel];
            if (pts && pts.length) sec.appendChild(el('article', { class: 'spiek-blok' }, el('h4', {}, 'Kort'), el('ul', { class: 'spiek-list' }, pts.map(function (t) { return el('li', { html: App.inline(t) }); }))));
          }
          if (p.t !== 'paragraaf') return;
          var tips = [], tabs = [];
          p.secties.forEach(function (sc) {
            (sc.blokken || []).forEach(function (k) {
              var li = tipVan(k); if (li) tips.push(li);
              if (k.type === 'tabel') { var t = tabelVan(k); if (t) tabs.push(t); }
            });
          });
          if (!tips.length && !tabs.length) return;
          var card = el('article', { class: 'spiek-blok' }, el('h4', {}, p.par + ' ' + App.clean(p.parTitel)));
          tabs.forEach(function (t) { card.appendChild(t); });
          if (tips.length) card.appendChild(el('ul', { class: 'spiek-list' }, tips));
          sec.appendChild(card);
        });
        root.appendChild(sec);
      });
      if (!root.children.length) root.appendChild(el('p', { class: 'notice' }, 'Kies minstens één les.'));
    }
    draw();
  }

  /* ================= BRONNEN ================= */
  /** Licentienaam met link naar de licentietekst. */
  function licLink(l) {
    var m = /CC\s*BY(-SA)?\s*(\d\.\d)/i.exec(l || ''), href = null;
    if (m) href = 'https://creativecommons.org/licenses/by' + (m[1] ? '-sa' : '') + '/' + m[2] + '/deed.nl';
    else if (/unsplash/i.test(l || '')) href = 'https://unsplash.com/license';
    return href ? el('a', { href: href, target: '_blank', rel: 'noopener' }, l) : el('span', {}, l);
  }
  function bronnen() {
    var root = document.getElementById('bronnen-root');
    var isFoto = function (c) { return /^img\/foto\//.test(c.bestand || ''); };
    var fotos = C.credits.filter(isFoto);
    var cc = C.credits.filter(function (c) { return !isFoto(c) && !/public domain/i.test(c.licentie); });
    var pd = C.credits.filter(function (c) { return !isFoto(c) && /public domain/i.test(c.licentie); });
    root.appendChild(el('section', { class: 'card prose' }, el('h2', {}, 'Hoe is deze cursus gemaakt?'),
      el('p', {}, 'Alle uitleg is in eigen woorden geschreven op basis van officiële en betrouwbare bronnen (hieronder). Bij elke theoriepagina staat een uitklapbaar lijstje met de bronnen die voor die pagina gebruikt zijn.'),
      el('p', {}, 'Regels veranderen: de huidige wegcode blijft gelden tot eind 2027; de nieuwe Code van de openbare weg is uitgesteld naar 1 januari 2028. Controleer belangrijke regels altijd bij de officiële bron voor je examen.')));

    // afbeeldingen
    var sec = el('section', { id: 'afbeeldingen', class: 'card' }, el('h2', {}, 'Afbeeldingen en licenties'));
    sec.appendChild(el('p', {}, 'De verkeersborden komen van Wikimedia Commons. ', el('strong', {}, pd.length + ' borden zijn publiek domein'), ' (auteur: Agentschap Wegen en Verkeer of vergelijkbaar), ', el('strong', {}, cc.length + ' borden vragen naamsvermelding'), ' en vallen onder een Creative Commons-licentie. De uitlegschema’s zijn speciaal voor deze cursus getekend.'));
    if (cc.length) {
      sec.appendChild(el('h3', {}, 'Afbeeldingen met naamsvermelding (' + cc.length + ')'));
      sec.appendChild(el('p', { class: 'muted' }, 'Elke afbeelding valt onder de licentie die erbij staat (klik op de licentie voor de tekst).'));
      var tb = el('tbody');
      cc.forEach(function (c) {
        tb.appendChild(el('tr', {}, el('td', { 'data-label': 'Bord', class: 'cell-sign' }, App.img(c.code, { alt: (App.imgInfo(c.code) || {}).naam || 'Verkeersbord', class: 'sign-thumb' }), el('span', {}, (App.imgInfo(c.code) || {}).naam || '', ' ', el('small', { class: 'muted' }, c.code.replace(/_/g, ' ')))),
          el('td', { 'data-label': 'Auteur' }, c.auteur), el('td', { 'data-label': 'Licentie' }, licLink(c.licentie)),
          el('td', { 'data-label': 'Bron' }, el('a', { href: c.url, target: '_blank', rel: 'noopener' }, 'Wikimedia Commons'))));
      });
      sec.appendChild(el('div', { class: 'tbl-wrap' }, el('table', { class: 'tbl' }, el('thead', {}, el('tr', {}, ['Bord', 'Auteur', 'Licentie', 'Bron'].map(function (h) { return el('th', { scope: 'col' }, h); }))), tb)));
    }
    if (fotos.length) {
      sec.appendChild(el('h3', {}, 'Foto\u2019s in de examenvragen (' + fotos.length + ')'));
      sec.appendChild(el('p', { class: 'muted' }, 'Deze foto\u2019s zijn verkleind tot maximaal 1280 pixels breed en soms bijgesneden. Verder zijn ze niet bewerkt.'));
      var tf = el('tbody');
      fotos.forEach(function (c) {
        tf.appendChild(el('tr', {}, el('td', { 'data-label': 'Foto', class: 'cell-sign' }, App.img(c.code, { alt: '', class: 'foto-thumb' })),
          el('td', { 'data-label': 'Auteur' }, c.auteur), el('td', { 'data-label': 'Licentie' }, licLink(c.licentie)),
          el('td', { 'data-label': 'Bron' }, el('a', { href: c.url, target: '_blank', rel: 'noopener' }, /unsplash/i.test(c.url) ? 'Unsplash' : 'Wikimedia Commons'))));
      });
      sec.appendChild(el('div', { class: 'tbl-wrap' }, el('table', { class: 'tbl' }, el('thead', {}, el('tr', {}, ['Foto', 'Auteur', 'Licentie', 'Bron'].map(function (h) { return el('th', { scope: 'col' }, h); }))), tf)));
    }
    var det = el('details', { class: 'sources' }, el('summary', {}, 'Alle borden in publiek domein (' + pd.length + ')'));
    var q = el('input', { type: 'search', class: 'txt', placeholder: 'Zoek een bordcode…', 'aria-label': 'Zoek een bordcode' });
    var tb2 = el('tbody');
    det.appendChild(q);
    det.appendChild(el('div', { class: 'tbl-wrap' }, el('table', { class: 'tbl tbl-compact' }, el('thead', {}, el('tr', {}, ['Code', 'Auteur', 'Licentie', 'Bron'].map(function (h) { return el('th', { scope: 'col' }, h); }))), tb2)));
    function fill() {
      var z = App.norm(q.value).replace(/\s/g, '');
      tb2.innerHTML = '';
      pd.filter(function (c) { return !z || App.norm(c.code).replace(/[\s_]/g, '').indexOf(z.replace(/_/g, '')) >= 0; }).forEach(function (c) {
        tb2.appendChild(el('tr', {}, el('td', {}, c.code.replace(/_/g, ' ')), el('td', {}, c.auteur), el('td', {}, c.licentie), el('td', {}, el('a', { href: c.url, target: '_blank', rel: 'noopener' }, 'Commons'))));
      });
    }
    det.addEventListener('toggle', function () { if (det.open && !tb2.children.length) fill(); });
    q.addEventListener('input', fill);
    sec.appendChild(det);
    root.appendChild(sec);

    // bronnenlijst per thema
    var perThema = {}, used = {};
    C.theorie.forEach(function (b) {
      (b.bronnen || []).forEach(function (id) {
        if (used[id] || !C.bronnen[id]) return; used[id] = 1;
        (perThema[b.thema] = perThema[b.thema] || []).push(id);
      });
    });
    Object.keys(C.bronnen).forEach(function (id) { if (!used[id]) (perThema.__overig = perThema.__overig || []).push(id); });
    var list = el('section', { class: 'card', id: 'bronnenlijst' }, el('h2', {}, 'Bronnenlijst (' + Object.keys(C.bronnen).length + ')'),
      el('p', { class: 'muted' }, 'Per thema. “Officieel” betekent: uitgegeven door een overheid of wettelijke instantie.'));
    Object.keys(perThema).forEach(function (th) {
      list.appendChild(el('h3', {}, th === '__overig' ? 'Overige bronnen' : (C.themaNamen[th] || th)));
      var ul = el('ul', { class: 'src-list' });
      perThema[th].forEach(function (id) {
        var b = C.bronnen[id];
        var li = el('li', {}, el('a', { href: b.url, target: '_blank', rel: 'noopener' }, b.titel), ' ', el('span', { class: 'badge ' + (b.type === 'officieel' ? 'badge-ok' : 'badge-info') }, b.type === 'officieel' ? 'Officieel' : 'Betrouwbaar'),
          el('span', { class: 'muted small' }, ' · ' + b.uitgever + (b.opgehaald ? ' · geraadpleegd ' + b.opgehaald : '') + ' · ' + id));
        if (b.feiten && b.feiten.length) li.appendChild(el('details', { class: 'facts-det' }, el('summary', {}, 'Wat dit bevestigt'), el('ul', {}, b.feiten.map(function (f) { return el('li', { text: f }); }))));
        ul.appendChild(li);
      });
      list.appendChild(ul);
    });
    root.appendChild(list);
  }

  App.ready(function () {
    try {
      if (page === 'home') home();
      else if (page === 'exam') exam();
      else if (page === 'bank') bank();
      else if (page === 'fouten') fouten();
      else if (page === 'spiek') spiek();
      else if (page === 'bronnen') bronnen();
    } catch (e) { console.error(e); throw e; }
  });
})();
