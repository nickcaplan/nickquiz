/* Self-test for the play view: answer a round, mark it once, overrule a wrong
   mark, and watch the round score and the running total. Runs in the built page
   with the play scripts in place. */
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

    var rail = document.querySelector('.rail');
    var summary = document.querySelector('.summary');
    var card = { querySelector: function (sel) { return document.querySelector(sel === '.play-n' ? '.summary-n' : sel === '.play-total' ? '.summary-total' : sel); } };
    check(!!rail && !!document.querySelector('.rail-bar'), 'the running score bar is on the page');
    check(!!summary, 'the end summary is on the page');
    check(!!card, 'score card is on the page');
    check(!document.querySelector('.play-name'), 'there is no name to give: nothing to type, nothing stored');
    check(!document.getElementById('scores'), 'there is no leaderboard on the page');
    check(!document.querySelector('.play-card'), 'the old top score card is gone');
    check(!document.querySelector('.play-note'), 'nothing extra sits above the rounds');
    check(/^0 of 40 points, 0 of 8 rounds marked$/.test(rail.textContent.replace(/\s+/g, ' ').trim()), 'the rail starts at nothing marked', rail.textContent);

    var rows = document.querySelectorAll('li[data-q]');
    check(rows.length === 50, 'the page carries fifty rows, forty of them scored', String(rows.length));
    check(document.querySelectorAll('li[data-q] .ans').length === 40, 'only the eight rounds get an answer box');
    check(document.querySelectorAll('form.ans').length === 0, 'no per-question form: the round is the unit');
    check(document.querySelectorAll('.round-go').length === 8, 'one mark button a round', String(document.querySelectorAll('.round-go').length));
    check(document.querySelectorAll('.ans-go').length === 0, 'no per-question check buttons');

    /* Round 1: two answers typed, three left blank. */
    var r1 = document.querySelector('#r1');
    var go1 = r1.querySelector('.round-go');
    check(go1.disabled, 'mark round is off until something is typed');

    function type(qid, value) {
      var li = document.querySelector('li[data-q="' + qid + '"]');
      var input = li.querySelector('.ans-input');
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return li;
    }

    type('r1q1', 'Bulgeria');          /* right, and a spelling slip */
    type('r1q3', 'Argentina');         /* wrong */
    check(!go1.disabled, 'mark round turns on as soon as one answer is typed');

    go1.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    var q1 = document.querySelector('li[data-q="r1q1"]');
    var q3 = document.querySelector('li[data-q="r1q3"]');
    var q2 = document.querySelector('li[data-q="r1q2"]');
    check(q1.classList.contains('is-right'), 'a right answer is marked right');
    check(/Right\./.test(q1.querySelector('.ans-mark').textContent), 'a right answer says so', q1.querySelector('.ans-mark').textContent);
    check(/Bulgaria/.test(q1.querySelector('.ans-mark').textContent), 'the answer is shown once the round is marked');
    check(q1.querySelector('.ans-input').disabled, 'a marked answer locks');
    check(q3.classList.contains('is-wrong'), 'a wrong answer is marked wrong');
    check(/Spain/.test(q3.querySelector('.ans-mark').textContent), 'a wrong answer shows the right one');
    check(q2.querySelector('.ans-mark').classList.contains('is-blank'), 'a blank is marked as no answer');
    check(/^No answer\./.test(q2.querySelector('.ans-mark').textContent), 'a blank says No answer', q2.querySelector('.ans-mark').textContent);
    check(!q2.querySelector('.count-it'), 'a blank cannot be counted');
    check(go1.disabled && go1.textContent === 'Marked', 'the round button reads Marked and is off', go1.textContent);

    var r1Score = r1.querySelector('.round-score');
    check(/^1 of 5 right$/.test(r1Score.textContent), 'the round score sits in the heading row', r1Score.textContent);
    check(card.querySelector('.play-n').textContent === '1', 'the running total counts the right one', card.querySelector('.play-n').textContent);
    check(card.querySelector('.play-total').textContent === '40', 'the total is out of 40');

    /* Overrule the wrong one, then take it back. */
    var over = q3.querySelector('.count-it');
    check(!!over && over.textContent === 'Count it', 'a wrong answer can be overruled');
    over.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    check(q3.classList.contains('is-right'), 'a counted answer is marked right');
    check(/^Counted\./.test(q3.querySelector('.ans-mark').textContent), 'a counted answer says Counted', q3.querySelector('.ans-mark').textContent);
    check(card.querySelector('.play-n').textContent === '2', 'counting it moves the running total', card.querySelector('.play-n').textContent);
    check(r1.querySelector('.round-score').textContent === '2 of 5 right', 'counting it moves the round score', r1.querySelector('.round-score').textContent);
    var undo = q3.querySelector('.count-it');
    check(!!undo && undo.textContent === 'Undo', 'the overrule can be undone');
    undo.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    check(card.querySelector('.play-n').textContent === '1', 'undo puts the total back', card.querySelector('.play-n').textContent);

    var kept = JSON.parse(localStorage.getItem('nickquiz:' + Q.slug + ':answers'));
    check(kept.r1q1 && kept.r1q1.ok === true, 'the right answer is kept on the device');
    check(kept.r1q2 && kept.r1q2.blank === true && kept.r1q2.ok === false, 'a blank is kept as a blank', JSON.stringify(kept.r1q2));
    check(kept.r1q3 && kept.r1q3.ok === false && kept.r1q3.raw === 'Argentina', 'a wrong answer is kept with what was typed');
    check(kept.r1q1.raw === 'Bulgeria', 'the typed text is kept as typed');

    /* Round 2 is marked the same way, and its own answers are shown. */
    type('r2q1', 'australia');
    var go2 = document.querySelector('#r2 .round-go');
    go2.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    check(document.querySelector('li[data-q="r2q1"]').classList.contains('is-right'), 'round 2 is marked like every other round');
    check(card.querySelector('.play-n').textContent === '2', 'the running total counts round 2 too', card.querySelector('.play-n').textContent);
    check(document.querySelector('#r2 .round-score').textContent === '1 of 5 right', 'round 2 has its own score', document.querySelector('#r2 .round-score').textContent);

    /* A question with options is picked, not typed. */
    var cli0 = document.querySelector('li[data-q="r3q2"]');
    var cg = cli0.querySelector('.mc');
    check(!!cg && cg.getAttribute('role') === 'radiogroup', 'a question with options is a radio group');
    var opts = cg.querySelectorAll('.mc-opt');
    check(opts.length === 4, 'it shows four options', String(opts.length));
    check(cg.querySelectorAll('input[type="radio"]').length === 4, 'the options are real radios');
    check(!cli0.querySelector('.ans-input'), 'a picked question has no text field');
    var go3 = document.querySelector('#r3 .round-go');
    check(go3.disabled, 'round 3 is off until something is picked');
    var wrongPick = opts[2].querySelector('input');
    wrongPick.checked = true;
    wrongPick.dispatchEvent(new Event('change', { bubbles: true }));
    check(opts[2].classList.contains('is-picked'), 'a pick shows as picked');
    check(!go3.disabled, 'a pick turns the round button on');
    var rightPick = opts[0].querySelector('input');
    rightPick.checked = true;
    rightPick.dispatchEvent(new Event('change', { bubbles: true }));
    check(opts[0].classList.contains('is-picked') && !opts[2].classList.contains('is-picked'), 'a pick can be changed before marking');
    go3.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    check(cli0.classList.contains('is-right'), 'the right pick is marked right');
    check(!!cli0.querySelector('.mc-opt.is-answer'), 'the right option is marked as the answer');
    check(!cli0.querySelector('.mc-opt.is-miss'), 'a right pick has no cross');
    check(/^Right\. /.test(cli0.querySelector('.ans-mark').textContent), 'a right pick says Right and then the explanation', cli0.querySelector('.ans-mark').textContent);
    check(cli0.querySelector('.ans-mark').textContent.indexOf(Q.rounds[2].questions[1].a) === -1, 'a right pick does not repeat the answer the gold row shows');
    check(cli0.querySelectorAll('input[type="radio"]')[0].disabled, 'the options lock once marked');
    var keptChoice = JSON.parse(localStorage.getItem('nickquiz:' + Q.slug + ':answers'));
    check(keptChoice.r3q2 && keptChoice.r3q2.pick === 0 && keptChoice.r3q2.ok === true, 'the pick is kept with its position', JSON.stringify(keptChoice.r3q2));
    check(keptChoice.r3q3 && keptChoice.r3q3.blank === true, 'a picked question left blank is kept as a blank');

    /* The idioms take a wording of the meaning, and a pen name is not the name. */
    check(M.mark(Q.rounds[5].questions[0], 'it cost an arm and a leg').ok, 'an idiom counts in another wording');
    check(!M.mark(Q.rounds[4].questions[1], 'George Eliot').ok, 'the pen name does not count for the real one');
    check(M.mark(Q.rounds[0].questions[0], 'Bulgeria').ok, 'a spelling slip counts');

    check(document.getElementById('tiebreaks').hidden && document.getElementById('spares').hidden, 'tie-breakers and spares are left to the quizmaster');
    check(!!document.querySelector('.summary-reset'), 'there is a way to start again, in the summary');
    var row1 = summary.querySelector('[data-round="r1"] .sr-score');
    var row3 = summary.querySelector('[data-round="r3"] .sr-score');
    check(row1 && row1.textContent === '1 of 5', 'the summary carries round 1\'s score', row1 ? row1.textContent : 'missing');
    check(row3 && row3.textContent === '1 of 5', 'the summary carries a marked round with one point', row3 ? row3.textContent : 'missing');
    check(summary.querySelector('[data-round="r5"] .sr-score').textContent === 'Not marked', 'an unmarked round says so');
    check(/^3 of 40$/.test(summary.querySelector('.summary-score').textContent.replace(/\s+/g, ' ').trim()), 'the summary states the total once', summary.querySelector('.summary-score').textContent);
    check(/^3 of 8 rounds marked$/.test(summary.querySelector('.summary-rounds').textContent.trim()), 'the summary counts the rounds marked', summary.querySelector('.summary-rounds').textContent);
    check(/^3 of 40 points, 3 of 8 rounds marked$/.test(rail.textContent.replace(/\s+/g, ' ').trim()), 'the rail counts the points and the rounds', rail.textContent);
    var bar = document.querySelector('.rail-bar');
    /* The bar's gap follows its measured height, and its line-height grows with
       the text, so 200% text cannot overlap itself. */
    var lh = parseFloat(getComputedStyle(document.querySelector('.rail > span')).lineHeight);
    var fs = parseFloat(getComputedStyle(document.querySelector('.rail > span')).fontSize);
    check(lh >= fs * 1.2, 'the score line has room for its own text', lh + 'px line for ' + fs + 'px text');
    var barH = Math.round(bar.getBoundingClientRect().height);
    var gap = Math.round(parseFloat(getComputedStyle(document.body).paddingBottom));
    check(Math.abs(gap - barH) <= 1, 'the page keeps a gap the size of the bar', 'gap ' + gap + 'px, bar ' + barH + 'px');
    /* A blur must not bring the bar back before the click that caused it lands. */
    var field = document.querySelector('li[data-q="r6q1"] .ans-input');
    if (field) {
      field.focus();
      check(bar.classList.contains('is-hidden'), 'the bar steps aside while a field has focus');
      field.blur();
      check(bar.classList.contains('is-hidden'), 'the bar waits before returning, so a click is not swallowed');
    }
    check(!!bar && getComputedStyle(bar).position === 'fixed', 'the rail is pinned to the bottom of the screen', bar ? getComputedStyle(bar).position : 'missing');
    check(getComputedStyle(bar).bottom === '0px', 'it sits on the bottom edge');
    check(!!document.querySelector('.round-head .round-score'), 'the round score is in the heading row');
    /* The sticky strip must not mark a hidden section as current. */
    window.dispatchEvent(new Event('scroll'));
    var current = [].filter.call(document.querySelectorAll('.chip[aria-current]'), function (c) { return true; })
      .map(function (c) { return c.getAttribute('data-chip'); });
    check(current.length === 1, 'one chip is current', JSON.stringify(current));
    check(current[0] !== 'spares' && current[0] !== 'tiebreaks', 'a hidden section is never the current chip', JSON.stringify(current));
    check(document.querySelector('.chip[data-chip="spares"]').parentNode.hidden &&
          document.querySelector('.chip[data-chip="tiebreaks"]').parentNode.hidden,
          'the tie-breaker and spares chips are off the strip');
    window.scrollTo(0, 0);
    window.dispatchEvent(new Event('scroll'));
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
