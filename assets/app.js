/* Behaviour only: the questions and answers work without it. */
(function () {
  'use strict';

  function numberWord(n) {
    var w = { 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten' };
    return w[n] || String(n);
  }

  var rounds = Array.prototype.slice.call(document.querySelectorAll('section.round'));
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip'));

  /* --- reveal a whole round (quizmaster scanning answers) --- */
  document.querySelectorAll('.reveal-round').forEach(function (btn) {
    var section = document.getElementById(btn.getAttribute('data-reveal'));
    if (!section) return;
    var items = Array.prototype.slice.call(section.querySelectorAll('details.q'));
    if (!items.length) { btn.remove(); return; }
    var openLabel = 'Reveal all ' + numberWord(items.length);
    var closeLabel = 'Hide all ' + numberWord(items.length);

    function sync() {
      var allOpen = items.every(function (d) { return d.open; });
      btn.setAttribute('aria-expanded', allOpen ? 'true' : 'false');
      btn.textContent = allOpen ? closeLabel : openLabel;
    }
    btn.textContent = openLabel;
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      items.forEach(function (d) { d.open = open; });
      sync();
    });
    items.forEach(function (d) { d.addEventListener('toggle', sync); });
    sync();
  });

  /* --- keep the question you tapped in view when the answer opens --- */
  document.querySelectorAll('details.q').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      var bar = document.querySelector('.rounds');
      var barH = bar ? bar.getBoundingClientRect().height : 0;
      var rect = d.querySelector('summary').getBoundingClientRect();
      var viewport = window.innerHeight;
      if (rect.top < barH || rect.bottom > viewport) {
        var top = window.scrollY + rect.top - barH - 8;
        window.scrollTo({ top: Math.max(0, top), behavior: reduced() ? 'auto' : 'smooth' });
      }
    });
  });

  /* --- where am I: mark the round in view on the chip row --- */
  var current = null;
  function setCurrent(id) {
    if (id === current) return;
    current = id;
    chips.forEach(function (c) {
      var on = c.getAttribute('data-chip') === id;
      if (on) { c.setAttribute('aria-current', 'true'); } else { c.removeAttribute('aria-current'); }
    });
  }

  function nearestRound() {
    var bar = document.querySelector('.rounds');
    var offset = (bar ? bar.getBoundingClientRect().height : 0) + 12;
    var best = rounds[0];
    var atBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 4;
    if (atBottom) return rounds[rounds.length - 1];
    rounds.forEach(function (s) {
      if (s.getBoundingClientRect().top - offset <= 0) best = s;
    });
    return best;
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      var s = nearestRound();
      if (s) {
        setCurrent(s.id);
        var chip = chips.filter(function (c) { return c.getAttribute('data-chip') === s.id; })[0];
        if (chip && chip.parentNode) {
          var row = chip.parentNode.parentNode;
          var box = chip.getBoundingClientRect();
          var rowBox = row.getBoundingClientRect();
          if (box.left < rowBox.left || box.right > rowBox.right) {
            row.scrollTo({ left: chip.offsetLeft - 16, behavior: reduced() ? 'auto' : 'smooth' });
          }
        }
      }
      ticking = false;
    });
  }

  function reduced() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  if (rounds.length) {
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }
})();
