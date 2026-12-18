/* Examenmodus zoals het echte theorie-examen: één vraag per scherm met beeld, voorgelezen,
   15 seconden om te antwoorden, niet terugkeren, feedback pas op het einde. */
(function () {
  'use strict';
  var App = window.App, C = App.C, el = App.el;

  var PER_VRAAG = 15;          // seconden om te antwoorden, na het voorlezen
  var ZWAAR = 5, GEWOON = 1;   // strafpunten
  var MAX_STRAF_50 = 9;        // 50 punten, slagen vanaf 41
  var LETTERS = ['A', 'B', 'C', 'D'];

  /* ---------- spraak ---------- */
  var Speech = {
    ok: !!window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function',
    voice: null,
    pick: function () {
      if (!this.ok) return null;
      var vs = window.speechSynthesis.getVoices() || [];
      var pref = ['nl-BE', 'nl_BE', 'nl-NL', 'nl_NL', 'nl'];
      for (var p = 0; p < pref.length; p++) {
        for (var i = 0; i < vs.length; i++) if ((vs[i].lang || '').replace('_', '-').toLowerCase().indexOf(pref[p].replace('_', '-').toLowerCase()) === 0) return (this.voice = vs[i]);
      }
      return null;
    },
    stop: function () { if (this.ok) try { window.speechSynthesis.cancel(); } catch (e) { /* niets */ } },
    /** Leest tekst voor; roept done() één keer op (ook als spraak faalt of te lang duurt). */
    say: function (text, done) {
      var called = false;
      function fin() { if (!called) { called = true; clearTimeout(guard); if (done) done(); } }
      var guard = setTimeout(fin, Math.max(4000, text.length * 110));
      if (!this.ok) { clearTimeout(guard); setTimeout(fin, 0); return; }
      try {
        this.stop();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = 'nl-BE'; u.rate = 1; u.pitch = 1;
        var v = this.voice || this.pick(); if (v) { u.voice = v; u.lang = v.lang; }
        u.onend = fin; u.onerror = fin;
        window.speechSynthesis.speak(u);
      } catch (e) { fin(); }
    }
  };
  if (Speech.ok && window.speechSynthesis.addEventListener) window.speechSynthesis.addEventListener('voiceschanged', function () { Speech.pick(); });

  /* ---------- geluidjes (Web Audio, geen bestanden) ---------- */
  var Snd = {
    ctx: null,
    tone: function (freq, dur, vol) {
      try {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        this.ctx = this.ctx || new AC();
        var c = this.ctx, o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, c.currentTime);
        g.gain.exponentialRampToValueAtTime(vol || 0.15, c.currentTime + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
        o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + dur + 0.05);
      } catch (e) { /* geen geluid */ }
    },
    nieuw: function () { this.tone(660, 0.18, 0.12); },
    tik: function () { this.tone(1000, 0.06, 0.08); },
    einde: function () { this.tone(440, 0.25, 0.12); var s = this; setTimeout(function () { s.tone(330, 0.35, 0.12); }, 220); }
  };

  /* ---------- vragen kiezen ---------- */
  App.examenPool = function () {
    return C.oefeningen.filter(function (o) { return o.examenstijl && o.type === 'meerkeuze' && o.afbeelding && !o.meerdere; });
  };
  /** Kiest n vragen: zo gevarieerd mogelijk (verspreid over onderwerpen, geen dubbel beeld),
      en bij voorkeur vragen die je het minst vaak kreeg. Vragen met dezelfde "groep" (één label of een lijst) testen hetzelfde:
      daarvan komt er hoogstens één per examen (twee bij een lang examen). */
  App.kiesExamenvragen = function (n) {
    var pool = App.examenPool();
    // eerst vragen die je in deze ronde nog niet juist had (nieuw of fout), daarna aanvullen met de rest
    var delen = App.rotatie.verdeel('examen', pool);
    var out = [], usedImg = {}, usedGroep = {}, maxGroep = n > 25 ? 2 : 1;
    delen.forEach(function (deel) {
      if (out.length >= n) return;
      var groups = {};
      deel.forEach(function (o) {
        var k = String(o.id).split('-').slice(0, 2).join('-') + '|' + (o.onderwerp || '');
        (groups[k] = groups[k] || []).push(o);
      });
      var keys = App.shuffle(Object.keys(groups)), guard = 0;
      // om de beurt uit elk onderwerp: zo gevarieerd mogelijk
      while (out.length < n && guard++ < 1000) {
        var progress = false;
        for (var i = 0; i < keys.length && out.length < n; i++) {
          var g = groups[keys[i]];
          while (g.length) {
            var o = g.shift();
            if (usedImg[o.afbeelding]) continue;
            var gs = o.groep ? [].concat(o.groep) : []; // één label of een lijst labels
            if (gs.some(function (g) { return (usedGroep[g] || 0) >= maxGroep; })) continue;
            usedImg[o.afbeelding] = 1; gs.forEach(function (g) { usedGroep[g] = (usedGroep[g] || 0) + 1; });
            out.push(o); progress = true; break;
          }
        }
        if (!progress) break;
      }
    });
    return App.shuffle(out).map(App.mengOpties);
  };

  /** Aantal vragen voor een snel examen van `min` minuten (±30 s per vraag, zoals het echte examen: 50 vragen in ongeveer 30 minuten). */
  App.snelAantal = function (min) { return Math.max(5, Math.min(50, Math.round(min * 60 / 30))); };

  /* ---------- puntentelling ---------- */
  function telling(rows) {
    var n = rows.length, gewoon = 0, zwaar = 0, leeg = 0, leegZwaar = 0;
    rows.forEach(function (r) {
      if (r.correct) return;
      var z = r.ex.gewicht === 'zwaar';
      if (!r.answered) { leeg++; if (z) leegZwaar++; }
      if (z) zwaar++; else gewoon++;
    });
    var straf = gewoon * GEWOON + zwaar * ZWAAR;
    var maxStraf = MAX_STRAF_50 * n / 50;       // marge in verhouding tot 50 vragen
    var op50 = 50 - straf * 50 / n;               // omgerekend naar een examen van 50 vragen
    return { n: n, gewoon: gewoon, zwaar: zwaar, leeg: leeg, leegZwaar: leegZwaar, straf: straf, maxStraf: maxStraf, op50: op50, geslaagd: straf <= maxStraf + 1e-9, juist: rows.filter(function (r) { return r.correct; }).length };
  }
  App.examenTelling = telling;

  /* ---------- het examen zelf ---------- */
  /**
   * cfg: { exercises, titel, audio (bool), onFinish(t, rows), restart() }
   */
  App.runExamen = function (container, cfg) {
    var exs = cfg.exercises, n = exs.length, cur = -1, rows = [], audio = cfg.audio !== false && Speech.ok;
    var timerId = null, phase = 'lezen', left = PER_VRAAG, chosen = null, stopped = false;
    container.innerHTML = '';
    document.body.classList.add('exam-running');

    var pos = el('span', { class: 'xm-pos' });
    var soundBtn = el('button', { type: 'button', class: 'btn btn-sm xm-sound', 'aria-pressed': String(audio) });
    var replay = el('button', { type: 'button', class: 'btn btn-sm' }, 'Herhaal');
    var stopBtn = el('button', { type: 'button', class: 'btn btn-sm xm-stop' }, 'Stoppen');
    var head = el('div', { class: 'xm-head' }, pos, el('span', { class: 'xm-tools' }, replay, soundBtn, stopBtn));
    var barFill = el('span', { class: 'xm-bar-fill' });
    var barTxt = el('span', { class: 'xm-bar-txt', 'aria-live': 'off' });
    var bar = el('div', { class: 'xm-bar', role: 'timer', 'aria-label': 'Resterende tijd' }, barFill, barTxt);
    var media = el('div', { class: 'xm-media' });
    var qText = el('p', { class: 'xm-q', id: 'xm-q' });
    var opts = el('div', { class: 'xm-opts', role: 'radiogroup', 'aria-labelledby': 'xm-q' });
    var okBtn = el('button', { type: 'button', class: 'btn btn-primary btn-lg xm-ok', disabled: true }, 'Bevestig');
    var stage = el('div', { class: 'xm-stage' }, media, el('div', { class: 'xm-side' }, qText, opts, el('div', { class: 'xm-actions' }, okBtn)));
    container.appendChild(el('div', { class: 'xm' }, head, bar, stage));

    function paintSound() { soundBtn.textContent = audio ? 'Geluid aan' : 'Geluid uit'; soundBtn.setAttribute('aria-pressed', String(audio)); }
    paintSound();
    if (!Speech.ok) { soundBtn.disabled = true; soundBtn.textContent = 'Geen voorleesstem'; replay.hidden = true; }
    soundBtn.addEventListener('click', function () { audio = !audio; paintSound(); if (!audio) Speech.stop(); });
    replay.addEventListener('click', function () { if (audio && cur >= 0) Speech.say(spreek(exs[cur]), null); });
    stopBtn.addEventListener('click', function () {
      if (stopBtn.dataset.ask) { end(true); return; }
      stopBtn.dataset.ask = '1'; stopBtn.textContent = 'Zeker? Klik nog eens';
      setTimeout(function () { delete stopBtn.dataset.ask; stopBtn.textContent = 'Stoppen'; }, 3000);
    });

    function spreek(ex) {
      return ex.vraag + ' ' + ex.opties.map(function (o, i) { return LETTERS[i] + '. ' + o + '.'; }).join(' ');
    }
    function setBar(frac, txt, cls) {
      barFill.style.transform = 'scaleX(' + Math.max(0, Math.min(1, frac)).toFixed(3) + ')';
      bar.className = 'xm-bar ' + (cls || '');
      barTxt.textContent = txt;
    }
    function choose(i, btns) {
      if (phase === 'klaar') return;
      chosen = i;
      btns.forEach(function (b, j) { b.classList.toggle('sel', j === i); b.setAttribute('aria-checked', String(j === i)); });
      okBtn.disabled = false;
    }
    function next() {
      clearInterval(timerId); Speech.stop();
      if (stopped) return;
      cur++;
      if (cur >= n) return end(false);
      var ex = exs[cur]; chosen = null; phase = 'lezen'; left = PER_VRAAG;
      pos.textContent = 'Vraag ' + (cur + 1) + ' van ' + n;
      media.innerHTML = '';
      var im = App.img(ex.afbeelding, { class: 'xm-img' });
      if (im) media.appendChild(im);
      var cr = credit(ex.afbeelding); if (cr) media.appendChild(cr);
      qText.textContent = ex.vraag;
      opts.innerHTML = '';
      var btns = ex.opties.map(function (o, i) {
        var b = el('button', { type: 'button', class: 'xm-opt', role: 'radio', 'aria-checked': 'false' }, el('span', { class: 'xm-letter' }, LETTERS[i]), el('span', {}, o));
        b.addEventListener('click', function () { choose(i, btns); });
        opts.appendChild(b); return b;
      });
      okBtn.disabled = true;
      okBtn.onclick = function () { if (chosen != null) commit(); };
      // sneltoetsen A/B/C en Enter
      container._keys = function (e) {
        var k = (e.key || '').toUpperCase(), idx = LETTERS.indexOf(k);
        if (idx >= 0 && idx < btns.length) { choose(idx, btns); e.preventDefault(); }
        else if (e.key === 'Enter' && chosen != null && document.activeElement && !document.activeElement.classList.contains('xm-opt')) commit();
      };
      if (audio) Snd.nieuw();
      setBar(1, 'Luister naar de vraag…', 'reading');
      var startTimer = function () {
        if (phase !== 'lezen' || stopped) return;
        phase = 'tijd'; var t0 = Date.now(), lastTick = -1;
        setBar(1, PER_VRAAG + ' s', '');
        timerId = setInterval(function () {
          var rest = PER_VRAAG - (Date.now() - t0) / 1000;
          left = rest;
          var s = Math.ceil(rest);
          setBar(rest / PER_VRAAG, Math.max(0, s) + ' s', rest <= 5 ? 'low' : '');
          if (audio && s <= 3 && s > 0 && s !== lastTick) { lastTick = s; Snd.tik(); }
          if (rest <= 0) commit();
        }, 100);
      };
      if (audio) Speech.say(spreek(ex), startTimer);
      else setTimeout(startTimer, Math.min(9000, Math.max(3500, ex.vraag.length * 45)));
      var h = media.closest('.xm'); if (h) h.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
    function commit() {
      if (phase === 'klaar') return;
      phase = 'klaar'; clearInterval(timerId); Speech.stop();
      var ex = exs[cur];
      var answered = chosen != null;
      var correct = answered && ex.correct.indexOf(chosen) >= 0;
      rows.push({ ex: ex, answered: answered, correct: correct, keuze: chosen });
      App.recordResult(ex.id, correct);
      if (cfg.stapel) App.rotatie.noteer(cfg.stapel, ex.id, correct);
      setTimeout(next, 250);
    }
    function onKey(e) { if (container._keys) container._keys(e); }
    document.addEventListener('keydown', onKey);
    function end(early) {
      stopped = true; clearInterval(timerId); Speech.stop();
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('exam-running');
      if (early && !rows.length) { if (cfg.restart) cfg.restart(); return; }
      if (audio) Snd.einde();
      var t = telling(rows);
      App.examenResultaat(container, rows, t, cfg, early ? n : null);
      if (cfg.onFinish) cfg.onFinish(t, rows);
    }
    next();
  };

  /** Naamsvermelding onder een foto (auteur en licentie). */
  function credit(name) {
    var info = App.imgInfo(name);
    if (!info || info.soort !== 'foto' || !info.credit) return null;
    return el('p', { class: 'xm-credit' }, 'Foto: ' + info.credit.auteur + ', ' + info.credit.licentie);
  }

  /* ---------- resultaat ---------- */
  function fmt(x) { return (Math.round(x * 10) / 10).toString().replace('.', ','); }
  App.examenResultaat = function (container, rows, t, cfg, gestoptVan) {
    container.innerHTML = '';
    var n = t.n, is50 = n === 50;
    var wrap = el('div', { class: 'result xm-result' });
    var score = is50 ? (50 - t.straf) : Math.round(t.op50);
    wrap.appendChild(el('div', { class: 'result-hero ' + (t.geslaagd ? 'pass' : 'fail') },
      el('div', { class: 'result-score' }, el('span', { class: 'big' }, String(Math.max(0, score))), el('span', { class: 'of' }, '/ 50')),
      el('div', {},
        el('h2', { class: 'result-verdict', tabindex: '-1' }, t.geslaagd ? 'Geslaagd' : 'Niet geslaagd'),
        el('p', {}, is50 ? 'Je hebt ' + Math.max(0, 50 - t.straf) + ' van de 50 punten. Slagen kan vanaf 41.'
          : 'Je beantwoordde ' + n + ' vragen. Omgerekend naar een examen van 50 vragen heb je ' + fmt(Math.max(0, t.op50)) + ' punten. Slagen kan vanaf 41.'),
        gestoptVan ? el('p', { class: 'muted small' }, 'Je stopte na ' + n + ' van de ' + gestoptVan + ' vragen. Alleen de beantwoorde vragen tellen mee.') : null)));

    // foutmarge, helemaal uitgelegd
    var pct = Math.min(100, 100 * t.straf / Math.max(t.maxStraf, 0.0001));
    var marge = el('section', { class: 'card xm-marge' }, el('h3', {}, 'Je foutmarge'),
      el('div', { class: 'xm-meter', role: 'img', 'aria-label': 'Strafpunten ' + fmt(t.straf) + ' van maximaal ' + fmt(t.maxStraf) },
        el('span', { class: 'xm-meter-fill ' + (t.geslaagd ? 'ok' : 'bad'), style: 'width:' + Math.max(2, pct) + '%' })),
      el('p', { class: 'xm-meter-lbl' }, el('strong', {}, fmt(t.straf) + ' strafpunten'), ' van maximaal ' + fmt(t.maxStraf) + (t.geslaagd ? ' · je had nog ' + fmt(t.maxStraf - t.straf) + ' over' : ' · ' + fmt(t.straf - t.maxStraf) + ' te veel')),
      el('table', { class: 'tbl tbl-compact xm-tel' },
        el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Soort'), el('th', { scope: 'col' }, 'Aantal'), el('th', { scope: 'col' }, 'Per fout'), el('th', { scope: 'col' }, 'Strafpunten'))),
        el('tbody', {},
          el('tr', {}, el('td', {}, 'Juist'), el('td', {}, String(t.juist)), el('td', {}, '0'), el('td', {}, '0')),
          el('tr', {}, el('td', {}, 'Gewone fout'), el('td', {}, String(t.gewoon)), el('td', {}, '−1'), el('td', {}, t.gewoon ? '−' + t.gewoon : '0')),
          el('tr', {}, el('td', {}, 'Zware fout'), el('td', {}, String(t.zwaar)), el('td', {}, '−5'), el('td', {}, t.zwaar ? '−' + (t.zwaar * 5) : '0')),
          el('tr', { class: 'tot' }, el('td', {}, 'Totaal'), el('td', {}, String(n)), el('td', {}, ''), el('td', {}, '−' + t.straf)))),
      el('ul', { class: 'ticks small' },
        el('li', {}, 'Op het echte examen start je met 50 punten. Een gewone fout kost 1 punt, een zware fout 5. Je slaagt met minstens 41: je mag dus ', el('strong', {}, '9 strafpunten'), ' hebben.'),
        el('li', {}, 'Dat is bijvoorbeeld 9 gewone fouten, of 1 zware en 4 gewone. Twee zware fouten is altijd gezakt.'),
        el('li', {}, 'Een zware fout is een fout op een vraag over een zware overtreding of over de maximumsnelheid. Op het examen zie je niet welke vragen zwaar zijn.'),
        el('li', {}, 'Geen antwoord binnen de 15 seconden telt als fout' + (t.leeg ? ' (bij jou ' + t.leeg + ' keer).' : '.')),
        !is50 ? el('li', {}, 'Jij had ' + n + ' vragen. Daarom is je marge ' + fmt(t.maxStraf) + ' strafpunten: dezelfde verhouding als 9 op 50.') : null));
    wrap.appendChild(marge);

    // overzicht van alle vragen
    var grid = el('div', { class: 'xm-grid', role: 'list' });
    rows.forEach(function (r, i) {
      var cls = r.correct ? 'ok' : (r.ex.gewicht === 'zwaar' ? 'zwaar' : 'bad');
      var a = el('a', { href: '#xm-r' + (i + 1), class: 'xm-cell ' + cls, role: 'listitem', 'aria-label': 'Vraag ' + (i + 1) + ': ' + (r.correct ? 'juist' : (r.ex.gewicht === 'zwaar' ? 'zware fout' : 'fout')) }, String(i + 1));
      grid.appendChild(a);
    });
    wrap.appendChild(el('section', { class: 'card' }, el('h3', {}, 'Alle vragen'), el('p', { class: 'muted small' }, 'Groen is juist, oranje is een gewone fout, rood is een zware fout.'), grid));

    // per fout: beeld, jouw antwoord, juist antwoord, waarom
    var wrong = rows.map(function (r, i) { r.nr = i + 1; return r; }).filter(function (r) { return !r.correct; });
    var rev = el('section', { class: 'xm-review' }, el('h3', {}, wrong.length ? 'Wat was er fout, en waarom?' : 'Geen enkele fout. Knap!'));
    wrong.forEach(function (r) {
      var ex = r.ex, juist = ex.correct[0];
      var fig = App.img(ex.afbeelding, { class: 'xm-rev-img' });
      var href = ex.theorieblok ? App.theorieHref(ex.theorieblok) : null;
      rev.appendChild(el('article', { class: 'xm-rev card', id: 'xm-r' + r.nr },
        el('p', { class: 'xm-rev-head' }, el('strong', {}, 'Vraag ' + r.nr), ' ',
          el('span', { class: 'badge ' + (ex.gewicht === 'zwaar' ? 'badge-bad' : 'badge-warn') }, ex.gewicht === 'zwaar' ? 'Zware fout (−5)' : 'Fout (−1)')),
        fig ? el('div', { class: 'xm-rev-media' }, fig, credit(ex.afbeelding)) : null,
        el('p', { class: 'xm-rev-q' }, ex.vraag),
        el('ul', { class: 'xm-rev-opts' }, ex.opties.map(function (o, i) {
          var c = i === juist ? 'juist' : (i === r.keuze ? 'jouw' : '');
          return el('li', { class: c }, el('span', { class: 'xm-letter' }, LETTERS[i]), el('span', {}, o),
            i === juist ? el('span', { class: 'xm-tag ok' }, 'juist antwoord') : (i === r.keuze ? el('span', { class: 'xm-tag bad' }, 'jouw antwoord') : null));
        })),
        !r.answered ? el('p', { class: 'muted small' }, 'Je gaf geen antwoord binnen de tijd.') : null,
        el('p', { class: 'xm-why' }, el('strong', {}, 'Waarom? '), ex.uitleg),
        href ? el('p', { class: 'small' }, el('a', { href: href }, 'Lees dit nog eens na in de les')) : null));
    });
    wrap.appendChild(rev);
    var actions = el('div', { class: 'result-actions' });
    if (cfg.restart) actions.appendChild(el('button', { type: 'button', class: 'btn btn-primary', on: { click: cfg.restart } }, 'Nieuw examen'));
    actions.appendChild(el('a', { class: 'btn', href: 'mijnfouten.html' }, 'Naar mijn fouten'));
    wrap.appendChild(actions);
    container.appendChild(wrap);
    window.scrollTo(0, 0);
    var h = wrap.querySelector('.result-verdict'); if (h) h.focus({ preventScroll: true });
  };
})();
