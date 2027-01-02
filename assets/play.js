/* Playing the quiz: answer a round's five, mark the round once, then see the
   answers, the round's score and the running total. Everything stays on this
   phone: nothing leaves the device and there is no leaderboard, by design.
   Only runs on the questions view (the default); the quizmaster's ?show view is
   untouched, and with JavaScript off the page still reads as plain questions. */
(function () {
  'use strict';

  var root = document.documentElement;
  if (root.getAttribute('data-view') !== 'questions') return;
  if (!window.QUIZ || !window.MARKING) return;

  var Q = window.QUIZ;
  var M = window.MARKING;
  var KEY = 'nickquiz:' + Q.slug + ':answers';
  var QUESTIONS = {};
  var TOTAL = 0;

  Q.rounds.forEach(function (r) {
    r.questions.forEach(function (q) {
      QUESTIONS[q.id] = q;
      TOTAL += 1;
    });
  });

  /* --- what this phone has answered so far --- */
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }

  function keep() {
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* private mode: play on, nothing kept */ }
  }

  /* An answer counts if the marking said so, or if the player overruled a wrong
     mark with Count it. */
  function counts(a) {
    return !!(a && (a.ok === true || a.over === true));
  }

  function score() {
    var n = 0;
    Object.keys(saved).forEach(function (id) { if (counts(saved[id])) n += 1; });
    return n;
  }

  /* --- the score card: the running total, and the way to start again --- */
  var card = document.createElement('section');
  card.className = 'play-card';
  card.setAttribute('aria-label', 'Your score');
  card.innerHTML =
    '<div class="play-top">' +
      '<p class="play-score"><span class="play-n">0</span> of <span class="play-total"></span></p>' +
      '<button type="button" class="play-reset">Start again</button>' +
    '</div>';

  var main = document.getElementById('main');
  if (main && main.firstChild) main.insertBefore(card, main.firstChild);

  var scoreEl = card.querySelector('.play-n');
  var totalEl = card.querySelector('.play-total');
  var resetEl = card.querySelector('.play-reset');

  totalEl.textContent = String(TOTAL);

  function paint() {
    scoreEl.textContent = String(score());
    var all = Q.rounds.every(function (r) {
      return r.questions.every(function (q) { return !!saved[q.id]; });
    });
    card.classList.toggle('is-complete', all);
  }

  resetEl.addEventListener('click', function () {
    if (!window.confirm('Clear every answer and start again?')) return;
    saved = {};
    keep();
    window.location.reload();
  });

  /* Tie-breakers and spares belong to the quizmaster, not to a player's score,
     so the play view leaves them out. */
  ['tiebreaks', 'spares'].forEach(function (id) {
    var section = document.getElementById(id);
    if (section) section.hidden = true;
    var chip = document.querySelector('.chip[data-chip="' + id + '"]');
    if (chip) chip.parentNode.hidden = true;
  });

  /* --- one round: five fields, one button, one score --- */
  function renderRound(r) {
    var section = document.getElementById(r.id);
    if (!section) return;
    var head = section.querySelector('.round-head');
    var kicker = head.querySelector('.kicker');
    var reveal = head.querySelector('.reveal-round');
    /* The answers stay shut until the round is marked: that is what the round
       button is for. */
    if (reveal) reveal.hidden = true;

    var roundScore = document.createElement('p');
    roundScore.className = 'round-score';
    roundScore.setAttribute('aria-live', 'polite');
    kicker.parentNode.insertBefore(roundScore, kicker.nextSibling);

    var items = [];
    Array.prototype.slice.call(section.querySelectorAll('li[data-q]')).forEach(function (li) {
      var id = li.getAttribute('data-q');
      var q = QUESTIONS[id];
      if (!q) return;
      var qt = li.querySelector('.qt');

      var row = document.createElement('div');
      row.className = 'ans';
      var input = null, group = null, radios = [];
      if (q.kind === 'choice') {
        /* A question with options is picked, not typed: real radios so the
           arrow keys work and a screen reader reads one group of four. */
        if (!qt.id) qt.id = id + '-q';
        group = document.createElement('div');
        group.className = 'mc' + (q.choices.every(function (c) { return c.length <= 24; }) ? ' is-short' : '');
        group.setAttribute('role', 'radiogroup');
        group.setAttribute('aria-labelledby', qt.id);
        q.choices.forEach(function (text, i) {
          var label = document.createElement('label');
          label.className = 'mc-opt';
          var radio = document.createElement('input');
          radio.type = 'radio';
          radio.className = 'mc-radio';
          radio.name = id;
          radio.value = String(i);
          var key = document.createElement('span');
          key.className = 'mc-k';
          key.setAttribute('aria-hidden', 'true');
          key.textContent = 'ABCD'[i] || String(i + 1);
          var word = document.createElement('span');
          word.className = 'mc-t';
          word.textContent = text;
          label.appendChild(radio);
          label.appendChild(key);
          label.appendChild(word);
          group.appendChild(label);
          radios.push({ radio: radio, label: label, key: key, letter: 'ABCD'[i] || String(i + 1) });
          radio.addEventListener('change', function () {
            radios.forEach(function (r) { r.label.classList.toggle('is-picked', r.radio.checked); });
            syncGo();
          });
        });
        row.appendChild(group);
      } else {
        input = document.createElement('input');
        input.type = 'text';
        input.className = 'ans-input';
        input.autocomplete = 'off';
        input.setAttribute('autocapitalize', 'sentences');
        input.spellcheck = false;
        if (q.kind === 'number') input.setAttribute('inputmode', 'numeric');
        input.setAttribute('aria-label', 'Your answer to ' + qt.textContent);
        input.placeholder = 'Your answer';
        row.appendChild(input);
      }
      li.appendChild(row);

      var mark = document.createElement('p');
      mark.className = 'ans-mark';
      mark.setAttribute('role', 'status');
      li.appendChild(mark);

      function render() {
        var a = saved[id];
        mark.textContent = '';
        mark.className = 'ans-mark';
        li.classList.remove('is-right', 'is-wrong');
        if (group) {
          renderChoice(a);
          return;
        }
        if (!a) { input.disabled = false; input.placeholder = 'Your answer'; return; }
        input.value = a.raw || '';
        input.placeholder = '';
        input.disabled = true;
        if (a.blank) {
          mark.classList.add('is-blank');
          mark.textContent = 'No answer. ' + q.a;
          li.classList.add('is-wrong');
          return;
        }
        var counted = counts(a);
        mark.classList.add(counted ? 'is-right' : 'is-wrong');
        mark.textContent = (a.over ? 'Counted. ' : counted ? 'Right. ' : 'Not quite. ') + q.a;
        li.classList.toggle('is-right', counted);
        li.classList.toggle('is-wrong', !counted);
        /* A wrong mark can be overruled, and taken back. A blank cannot: there
           is nothing there to count. */
        if (!a.ok) {
          var over = document.createElement('button');
          over.type = 'button';
          over.className = 'count-it' + (a.over ? ' is-on' : '');
          over.textContent = a.over ? 'Undo' : 'Count it';
          over.setAttribute('aria-label', (a.over ? 'Undo counting ' : 'Count ') + 'the answer to question ' + q.n);
          over.addEventListener('click', function () {
            a.over = !a.over;
            keep();
            render();
            paint();
            showRoundScore();
          });
          mark.appendChild(over);
        }
      }

      /* A choice question has a pick rather than a typed answer, so the round
         reads its value through one function either way. */
      function picked() {
        var on = group.querySelector('input:checked');
        return on ? Number(on.value) : null;
      }

      function hasAnswer() {
        return group ? picked() !== null : !!(input.value || '').trim();
      }

      function readAnswer() {
        if (!group) return { raw: (input.value || '').trim() };
        var pick = picked();
        return pick === null ? { raw: '', pick: null } : { raw: q.choices[pick], pick: pick };
      }

      function renderChoice(a) {
        var counted = a ? counts(a) : false;
        var picked_ = a && typeof a.pick === 'number' ? a.pick : null;
        group.setAttribute('data-marked', a ? 'true' : 'false');
        radios.forEach(function (r, i) {
          var isAnswer = a && i === q.answer;
          var isPick = a && picked_ === i;
          var isMiss = !!(a && isPick && !counted);
          r.label.classList.toggle('is-picked', !!isPick && !a);
          r.label.classList.toggle('is-answer', !!isAnswer);
          r.label.classList.toggle('is-miss', isMiss);
          r.label.classList.toggle('is-quiet', !!a && !isAnswer && !isPick);
          r.key.textContent = isAnswer ? '\u2713' : isMiss ? '\u2715' : r.letter;
          r.radio.disabled = !!a;
          r.radio.checked = !!isPick;
        });
        if (!a) { return; }
        if (a.blank) {
          mark.classList.add('is-blank');
          mark.textContent = 'No answer. ' + q.a;
          li.classList.add('is-wrong');
          return;
        }
        mark.classList.add(counted ? 'is-right' : 'is-wrong');
        mark.textContent = (a.over ? 'Counted. ' : counted ? 'Right. ' : 'Not quite. ') + (counted ? (q.why || q.a) : q.a + (q.why ? ' ' + q.why : ''));
        li.classList.toggle('is-right', counted);
        li.classList.toggle('is-wrong', !counted);
        if (!a.ok) {
          var over = document.createElement('button');
          over.type = 'button';
          over.className = 'count-it' + (a.over ? ' is-on' : '');
          over.textContent = a.over ? 'Undo' : 'Count it';
          over.setAttribute('aria-label', (a.over ? 'Undo counting ' : 'Count ') + 'the answer to question ' + q.n);
          over.addEventListener('click', function () {
            a.over = !a.over;
            keep();
            render();
            paint();
            showRoundScore();
          });
          mark.appendChild(over);
        }
      }

      items.push({ q: q, input: input, group: group, render: render, id: id, hasAnswer: hasAnswer, readAnswer: readAnswer });
    });

    var foot = document.createElement('div');
    foot.className = 'round-foot';
    var go = document.createElement('button');
    go.type = 'button';
    go.className = 'round-go';
    go.textContent = 'Mark round';
    go.disabled = true;
    foot.appendChild(go);
    section.appendChild(foot);

    function marked() {
      return r.questions.every(function (q) { return !!saved[q.id]; });
    }

    function typed() {
      return items.some(function (it) {
        return !saved[it.id] && it.hasAnswer();
      });
    }

    function syncGo() {
      if (marked()) { go.disabled = true; go.textContent = 'Marked'; }
      else { go.disabled = !typed(); go.textContent = 'Mark round'; }
    }

    function showRoundScore() {
      if (!marked()) { roundScore.textContent = ''; return; }
      var got = 0;
      r.questions.forEach(function (q) { if (counts(saved[q.id])) got += 1; });
      roundScore.textContent = got + ' of ' + r.questions.length;
    }

    function renderAll() {
      items.forEach(function (it) { it.render(); });
      syncGo();
      showRoundScore();
    }

    go.addEventListener('click', function () {
      if (marked()) return;
      items.forEach(function (it) {
        if (saved[it.id]) return;
        var read = it.readAnswer();
        var has = it.group ? typeof read.pick === 'number' : !!read.raw;
        if (has) {
          saved[it.id] = { raw: read.raw, pick: read.pick, ok: M.mark(it.q, it.group ? read.pick : read.raw).ok === true };
        } else {
          saved[it.id] = { raw: '', ok: false, blank: true };
        }
      });
      keep();
      renderAll();
      paint();
      /* Marking grows the round above the button, so the player is put back at
         the round's top to read it from the first answer. */
      section.scrollIntoView({ block: 'start' });
    });

    items.forEach(function (it) { if (it.input) it.input.addEventListener('input', syncGo); });
    renderAll();
  }

  Q.rounds.forEach(renderRound);
  paint();
})();
