/* Behaviour only: the questions and answers work without it. */
(function () {
  'use strict';

  function numberWord(n) {
    var w = { 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten' };
    return w[n] || String(n);
  }

  var rounds = Array.prototype.slice.call(document.querySelectorAll('section.round'));
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip'));
  var bar = document.querySelector('.rounds');
  var chipRow = document.querySelector('.chips');

  /* --- one number for the sticky row, used by the jump offset and the scroll spy --- */
  function barHeight() {
    return bar ? Math.round(bar.getBoundingClientRect().height) : 0;
  }
  function syncBarHeight() {
    if (!bar) return;
    document.documentElement.style.setProperty('--bar-h', barHeight() + 'px');
  }
  syncBarHeight();
  if (window.ResizeObserver && bar) {
    new ResizeObserver(syncBarHeight).observe(bar);
  }
  window.addEventListener('resize', syncBarHeight);
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(syncBarHeight); }

  /* --- soften the cut pill at the edges of the sideways-scrolling row --- */
  function syncFades() {
    if (!chipRow) return;
    var max = chipRow.scrollWidth - chipRow.clientWidth;
    chipRow.classList.toggle('can-left', chipRow.scrollLeft > 2);
    chipRow.classList.toggle('can-right', max > 2 && chipRow.scrollLeft < max - 2);
  }
  if (chipRow) {
    chipRow.addEventListener('scroll', syncFades, { passive: true });
    window.addEventListener('resize', syncFades);
    syncFades();
  }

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
      /* Both labels stay in the button so its width never moves when the label swaps. */
      var live = btn.querySelector('.rl');
      var ghost = btn.querySelector('.rl-ghost');
      if (live) live.textContent = allOpen ? closeLabel : openLabel;
      if (ghost) ghost.textContent = allOpen ? openLabel : closeLabel;
      /* Revealed all: show the answers, not the questions, so the round fits on screen. */
      section.classList.toggle('is-open-all', allOpen);
    }
    if (!btn.querySelector('.rl')) btn.textContent = openLabel;
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      items.forEach(function (d) { d.open = open; });
      sync();
      if (!open) return;
      /* Revealed: put the round at the top of the screen so the answers are in
         view straight away rather than below the fold. */
      var head = section.querySelector('.round-head') || section;
      var headTop = head.getBoundingClientRect().top;
      var lastBottom = items[items.length - 1].getBoundingClientRect().bottom;
      if (headTop < barHeight() || lastBottom > window.innerHeight) {
        window.scrollTo({ top: Math.max(0, window.scrollY + headTop - barHeight() - 6), behavior: 'instant' });
      }
    });
    items.forEach(function (d) { d.addEventListener('toggle', sync); });
    sync();
  });

  /* --- keep the question you tapped in view when the answer opens --- */
  document.querySelectorAll('details.q').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      var barH = barHeight();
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
    var offset = barHeight();
    var best = rounds[0];
    var atBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 4;
    if (atBottom) return rounds[rounds.length - 1];
    rounds.forEach(function (s) {
      /* a jump puts the section top level with the sticky row, so 1px of slack marks it current */
      if (s.getBoundingClientRect().top - offset <= 1) best = s;
    });
    return best;
  }

  /* Cheap enough to run straight off the scroll event: nine rect reads, no layout writes. */
  function onScroll() {
    var s = nearestRound();
    if (!s) return;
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

  function reduced() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  if (rounds.length) {
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }
})();
