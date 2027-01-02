/* Self-test for the play view: answer, mark, score, keep, and the round that
   cannot be marked yet. Runs in the built page with the play scripts in place. */
(function () {
  'use strict';

  var out = document.createElement('pre');
  out.id = 'selftest-results';
  document.body.appendChild(out);
  var lines = [];
  function pass(name, extra) { lines.push('PASS ' + name + (extra ? ' :: ' + extra : '')); }
  function fail(name, extra) { lines.push('FAIL ' + name + (extra ? ' :: ' + extra : '')); }
  function check(ok, name, extra) { (ok ? pass : fail)(name, extra); }
  function done() {
    out.textContent = lines.join('\n');
    document.title = 'done';
  }

  try {
    var Q = window.QUIZ;
    var M = window.MARKING;
    check(!!Q, 'quiz data loaded');
    check(!!M, 'marking loaded');

    var card = document.querySelector('.play-card');
    check(!!card, 'score card is on the page');
    check(!document.querySelector('.play-name'), 'there is no name to give: nothing to type, nothing stored');
    check(!document.getElementById('scores'), 'there is no leaderboard on the page');

    var rows = document.querySelectorAll('li[data-q]');
    check(rows.length === 50, 'the page carries fifty rows, forty of them scored', String(rows.length));
    check(document.querySelectorAll('li[data-q] .ans').length === 40, 'only the eight rounds get an answer box');
    check(document.querySelectorAll('form.ans').length === 40, 'forty answer boxes');
    check(document.querySelectorAll('.ans-go').length === 40, 'forty check buttons');

    /* One right, one wrong, one left alone. */
    function answer(qid, value) {
      var li = document.querySelector('li[data-q="' + qid + '"]');
      var input = li.querySelector('.ans-input');
      input.value = value;
      li.querySelector('form.ans').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      return li;
    }

    var right = answer('r1q1', 'Bulgaria');
    check(right.classList.contains('is-right'), 'a right answer is marked right');
    check(/Right\./.test(right.querySelector('.ans-mark').textContent), 'a right answer says so', right.querySelector('.ans-mark').textContent);
    check(/Bulgaria/.test(right.querySelector('.ans-mark').textContent), 'the answer is shown once it is checked');
    check(right.querySelector('.ans-input').disabled, 'a checked answer locks');

    var wrong = answer('r1q3', 'Argentina');
    check(wrong.classList.contains('is-wrong'), 'a wrong answer is marked wrong');
    check(/Spain/.test(wrong.querySelector('.ans-mark').textContent), 'a wrong answer shows the right one', wrong.querySelector('.ans-mark').textContent);

    var scoreText = card.querySelector('.play-n').textContent;
    check(scoreText === '1', 'the score counts only the right one', scoreText);
    check(card.querySelector('.play-total').textContent === '40', 'the score is out of 40');

    /* The flag question asks what is on it, so the crescent and the star are the
       answer; the field's colour is extra, not a requirement. */
    var flag = answer('r7q2', 'crescent and star');
    check(flag.classList.contains('is-right'), 'crescent and star counts without the colour');
    var flagQ = Q.rounds[6].questions[1];
    check(M.mark(flagQ, 'a white crescent and star on a red field').ok, 'the full description counts too');
    check(!M.mark(flagQ, 'a star on green').ok, 'a wrong flag does not count');
    check(!M.mark(flagQ, 'a red field').ok, 'the colour alone does not count');

    var round2 = document.querySelector('li[data-q="r2q1"]');
    var r2input = round2.querySelector('.ans-input');
    r2input.value = 'Australia';
    round2.querySelector('form.ans').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    check(round2.classList.contains('is-right'), 'round 2 is marked like every other round');
    check(card.querySelector('.play-n').textContent === '3', 'the score counts round 2 too');

    /* How an answer is written does not change whether it counts; what it says does. */
    var typo = answer('r3q2', 'Anopholes mosquito');
    check(typo.classList.contains('is-right'), 'a spelling slip counts', typo.querySelector('.ans-mark').textContent);
    var idiom = answer('r6q1', 'it cost an arm and a leg');
    check(idiom.classList.contains('is-right'), 'an idiom counts in another wording');
    var penName = answer('r5q2', 'George Eliot');
    check(penName.classList.contains('is-wrong'), 'the pen name does not count for the real one');
    check(card.querySelector('.play-n').textContent === '5', 'the score follows the marking', card.querySelector('.play-n').textContent);

    var r1 = document.querySelector('#r1 .round-score');
    check(r1 && /1 of 5 right/.test(r1.textContent), 'the round shows its own subtotal', r1 && r1.textContent);

    var kept = JSON.parse(localStorage.getItem('nickquiz:' + Q.slug + ':answers'));
    check(kept.r1q1 && kept.r1q1.ok === true, 'the right answer is kept on the device');
    check(kept.r2q1 && kept.r2q1.ok === true, 'a round 2 answer is kept with its mark');

    /* Answers already given are shown again, not asked for twice. */
    var again = document.querySelector('li[data-q="r1q1"] .ans-mark').textContent;
    check(/Right/.test(again), 'a kept answer shows its mark on load', again);

    check(document.getElementById('tiebreaks').hidden && document.getElementById('spares').hidden, 'tie-breakers and spares are left to the quizmaster');

    check(!!document.querySelector('.play-reset'), 'there is a way to start again');
  } catch (err) {
    fail('test crashed', err && err.message);
  }

  /* Nothing may push the page sideways: at 320, and at 390 with the text at
     200% (the 195px proxy this repository already uses). These load a frame, so
     they finish the run themselves. */
  function frameOverflow(width, label, next) {
    var f = document.createElement('iframe');
    f.style.cssText = 'position:absolute;left:-9999px;top:0;width:' + width + 'px;height:800px;border:0';
    f.src = 'index.html';
    f.onload = function () {
      var d = f.contentDocument;
      var sw = d.documentElement.scrollWidth, cw = d.documentElement.clientWidth;
      check(sw <= cw + 1, 'no sideways scroll ' + label, sw + ' of ' + cw);
      f.remove();
      next();
    };
    document.body.appendChild(f);
  }
  frameOverflow(320, 'at 320', function () {
    frameOverflow(195, 'at 390 with 200% text', done);
  });
})();
