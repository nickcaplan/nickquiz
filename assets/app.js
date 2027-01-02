/* Behaviour only: the questions and answers work without it. */
(function () {
  'use strict';

  /* --- questions-only view (a URL option) ---
     The answers are not hidden, they are taken out of the page: each question
     becomes a plain line, so there is nothing behind a tap to find. */
  if (document.documentElement.getAttribute('data-view') === 'questions') {
    Array.prototype.slice.call(document.querySelectorAll('details.q')).forEach(function (d) {
      var summary = d.querySelector('summary');
      var row = document.createElement('div');
      row.className = 'q q-only';
      ['qn', 'qt'].forEach(function (cls) {
        var from = summary && summary.querySelector('.' + cls);
        if (!from) return;
        var to = document.createElement('span');
        to.className = cls;
        to.textContent = from.textContent;
        row.appendChild(to);
      });
      d.parentNode.replaceChild(row, d);
    });
    Array.prototype.slice.call(document.querySelectorAll('.reveal-round')).forEach(function (b) { b.remove(); });
    Array.prototype.slice.call(document.querySelectorAll('.sheet')).forEach(function (el) { el.remove(); });
    /* The next-round cards are for working through the answers; on a page with
       no answers they are just something else between the rounds. */
    Array.prototype.slice.call(document.querySelectorAll('.next')).forEach(function (el) { el.remove(); });
    document.title = document.title + ' - questions only';
  }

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
    /* Reveal or hide the whole round. The reader keeps their place: this never
       scrolls the page, and the per-question handler below ignores the toggles
       it causes, so a bulk reveal does not scroll once per question. */
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      var y = window.scrollY;
      var heightBefore = Math.ceil(section.getBoundingClientRect().height);
      items.forEach(function (d) {
        if (d.open !== open) d.dataset.bulkToggle = '1';
        d.open = open;
      });
      sync();
      if (open) {
        /* Revealing swaps five question lines for five answers, so the page gets
           shorter. If the reader is at the end of it, the browser would pull them
           up to the new end. Hold the round at its old height and put them back,
           so nothing moves under their thumb. */
        var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        if (y > maxScroll) {
          section.style.minHeight = heightBefore + 'px';
          window.scrollTo({ top: y, behavior: 'instant' });
        }
      } else {
        section.style.minHeight = '';
      }
    });
    items.forEach(function (d) { d.addEventListener('toggle', sync); });
    sync();
  });

  /* --- keep the question you tapped in view when the answer opens --- */
  document.querySelectorAll('details.q').forEach(function (d) {
    d.addEventListener('toggle', function () {
      /* A reveal-all or hide-all opens or closes a whole round at once. Leave the
         page alone for those: only a question the reader tapped may move it. */
      if (d.dataset.bulkToggle) { delete d.dataset.bulkToggle; return; }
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
    /* The play view hides the tie-breakers and the spares. A hidden section has a
       zero rect, which would always look like the nearest one, so the strip would
       read "Spare questions" as current from the first scroll. Only what is shown
       can be current. */
    var shown = rounds.filter(function (s) { return !s.hidden && s.offsetParent !== null; });
    if (!shown.length) return null;
    var offset = barHeight();
    var best = shown[0];
    var atBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 4;
    if (atBottom) return shown[shown.length - 1];
    shown.forEach(function (s) {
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

/* The arrow points straight up at the maker's mark: its head finishes 6px
   below the wordmark, centred under it, and its tail starts at the end of the
   contact line. On a wide page the tail is trimmed to the last 96px so it stays
   a short hand-drawn gesture rather than a line across the page. Below 340px
   the wordmark is hidden, so it points up at the face instead. Without
   JavaScript the markup's own short arrow shows instead. */
(function () {
  var svg = document.querySelector('.sf-arrow');
  var brief = document.querySelector('.sf-brief');
  var mark = document.querySelector('.quiz-mark');
  if (!svg || !brief || !mark) return;
  var line = svg.querySelector('.sf-arrow-line');
  var head = svg.querySelector('.sf-arrow-head');
  /* The markup arrow lives on the maker's mark so the no-JS fallback can use
     that box as its anchor. Move it beside the contact line before drawing. */
  brief.appendChild(svg);

  function r1(n) { return Math.round(n * 10) / 10; }

  /* The longest tail the arrow may have behind its head. Past this the gap to
     the mark is a gesture, not a connector. */
  var MAX_ARROW_W = 96;

  /* The wordmark's box, or the whole mark where the byline is hidden below
     340px. The arrow's head is centred under it. */
  function wordmarkBox() {
    var who = mark.querySelector('.quiz-mark-who');
    if (who && who.getClientRects().length) return who.getBoundingClientRect();
    return mark.getBoundingClientRect();
  }

  function draw() {
    var b = brief.getBoundingClientRect();
    var m = mark.getBoundingClientRect();
    /* ?show hides the contact line; leave the arrow as the markup drew it. */
    if (!b.width || !m.width) return;
    var wr = wordmarkBox();
    var range = document.createRange();
    range.selectNodeContents(brief.querySelector('.sf-mail'));
    var lines = range.getClientRects();
    var left = (lines.length ? lines[lines.length - 1].right : b.right) + 4;
    svg.style.left = Math.round(left - b.left) + 'px';
    var tipX = wr.left + wr.width / 2;
    var tipY = wr.bottom + 6;
    /* The head sits one pixel in from the box's right edge, so the box runs a
       pixel wider than the gap, which puts the head on the wordmark's centre. */
    var w = Math.round(tipX - left) + 1;
    var h = Math.round(b.bottom - tipY);
    if (h < 8) return;
    /* Where the line runs almost up to the wordmark's centre there is still an
       arrow: keep a box wide enough to draw and slide it left so the head lands
       on the centre, rather than leaving the markup's own arrow in the wrong
       place. */
    if (w < 12) {
      w = 12;
      svg.style.left = Math.round(tipX - (w - 1) - b.left) + 'px';
    }
    var tail = Math.max(2, w - MAX_ARROW_W);
    var ex = w - 1, ey = 2;
    var c1x = tail + 0.32 * (w - tail), c2x = ex, c2y = Math.round(h * 0.55);
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svg.style.width = w + 'px';
    svg.style.height = h + 'px';
    line.setAttribute('d',
      'M' + r1(tail) + ' ' + (h - 2) +
      ' C ' + r1(c1x) + ' ' + (h - 2) +
      ', ' + c2x + ' ' + c2y +
      ', ' + ex + ' ' + ey);
    var dx = ex - c2x, dy = ey - c2y;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / len, uy = dy / len;
    var px = -uy, py = ux;
    /* A narrow chevron would sit on top of the incoming stroke and read as a
       bend in the line rather than a head, so it opens wide enough that both
       arms stand clear of it. */
    var arm = 10, half = 10;
    head.setAttribute('d',
      'M' + r1(ex - ux * arm + px * half) + ' ' + r1(ey - uy * arm + py * half) +
      ' L ' + ex + ' ' + ey +
      ' L ' + r1(ex - ux * arm - px * half) + ' ' + r1(ey - uy * arm - py * half));
  }

  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    window.setTimeout(function () { queued = false; draw(); }, 0);
  }

  draw();
  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', schedule);
  if (document.fonts && document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(schedule);
})();
