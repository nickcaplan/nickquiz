/* Playing the quiz: answer, see whether it counts and what the answer was, and
   keep a score on this phone. Nothing leaves the device and there is no
   leaderboard, by design.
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

  function score() {
    var n = 0;
    Object.keys(saved).forEach(function (id) { if (saved[id] && saved[id].ok === true) n += 1; });
    return n;
  }

  function answered() {
    return Object.keys(saved).length;
  }

  /* --- the score card at the top of the page --- */
  var card = document.createElement('section');
  card.className = 'play-card';
  card.setAttribute('aria-label', 'Your score');
  card.innerHTML =
    '<div class="play-top">' +
      '<p class="play-score"><span class="play-n">0</span> of <span class="play-total"></span></p>' +
      '<button type="button" class="play-reset">Start again</button>' +
    '</div>' +
    '<p class="play-note"></p>';

  var main = document.getElementById('main');
  if (main && main.firstChild) main.insertBefore(card, main.firstChild);

  var scoreEl = card.querySelector('.play-n');
  var totalEl = card.querySelector('.play-total');
  var noteEl = card.querySelector('.play-note');
  var resetEl = card.querySelector('.play-reset');

  totalEl.textContent = String(TOTAL);

  function paint() {
    scoreEl.textContent = String(score());
    var done = answered();
    noteEl.textContent = done + ' of ' + TOTAL + ' answered.';
  }

  resetEl.addEventListener('click', function () {
    if (!window.confirm('Clear every answer on this phone and start again?')) return;
    saved = {};
    keep();
    window.location.reload();
  });

  /* --- answering --- */
  function renderRow(li) {
    var id = li.getAttribute('data-q');
    var q = QUESTIONS[id];
    if (!q || li.querySelector('.ans')) return;
    var entry = saved[id];

    var form = document.createElement('form');
    form.className = 'ans';
    form.setAttribute('novalidate', 'novalidate');

    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'ans-input';
    input.autocomplete = 'off';
    input.setAttribute('autocapitalize', 'sentences');
    input.spellcheck = false;
    if (q.kind === 'number') input.setAttribute('inputmode', 'numeric');
    input.setAttribute('aria-label', 'Your answer to ' + li.querySelector('.qt').textContent);
    if (entry) input.value = entry.raw || '';

    var button = document.createElement('button');
    button.type = 'submit';
    button.className = 'ans-go';
    button.textContent = 'Check';

    var mark = document.createElement('p');
    mark.className = 'ans-mark';
    mark.setAttribute('role', 'status');
    mark.setAttribute('aria-live', 'polite');

    form.appendChild(input);
    form.appendChild(button);
    li.appendChild(form);
    li.appendChild(mark);

    function show() {
      var a = saved[id];
      if (!a) return;
      if (a.ok) {
        mark.textContent = 'Right. ' + q.a;
        mark.className = 'ans-mark is-right';
        li.classList.add('is-right');
      } else {
        mark.textContent = 'Not quite. ' + q.a;
        mark.className = 'ans-mark is-wrong';
        li.classList.add('is-wrong');
      }
      input.disabled = true;
      button.disabled = true;
      form.classList.add('is-locked');
    }

    if (entry) show();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (input.disabled) return;
      var raw = input.value.trim();
      if (!raw) { input.focus(); return; }
      var result = M.mark(q, raw);
      saved[id] = { raw: raw, ok: result.ok };
      keep();
      show();
      paint();
      if (Q.rounds.length) refreshRounds();
    });
  }

  /* Tie-breakers and spares belong to the quizmaster, not to a player's score,
     so the play view leaves them out. */
  ['tiebreaks', 'spares'].forEach(function (id) {
    var section = document.getElementById(id);
    if (section) section.hidden = true;
    var chip = document.querySelector('.chip[data-chip="' + id + '"]');
    if (chip) chip.parentNode.hidden = true;
  });

  Array.prototype.slice.call(document.querySelectorAll('li[data-q]')).forEach(renderRow);

  /* --- a line under each round heading, so a round tells you how it went --- */
  var roundLines = [];
  Q.rounds.forEach(function (r) {
    var head = document.getElementById(r.id + '-h');
    if (!head) return;
    var line = document.createElement('p');
    line.className = 'round-score';
    head.parentNode.insertBefore(line, head.nextSibling);
    roundLines.push({ round: r, line: line });
  });

  function refreshRounds() {
    roundLines.forEach(function (item) {
      var got = 0, done = 0;
      item.round.questions.forEach(function (q) {
        var a = saved[q.id];
        if (!a) return;
        done += 1;
        if (a.ok === true) got += 1;
      });
      if (!done) { item.line.textContent = ''; return; }
      item.line.textContent = got + ' of ' + item.round.questions.length + ' right' +
        (done < item.round.questions.length ? ' (' + done + ' answered)' : '');
    });
  }

  paint();
  refreshRounds();
})();
