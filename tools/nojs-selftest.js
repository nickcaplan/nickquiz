/* Appended to a copy of index.html with the page's own scripts removed by tools/selftest.sh.
   Nothing on the page has run, so what it measures is what a reader with JavaScript
   disabled gets from the HTML and the CSS alone. */
(function () {
  var out = [];
  function log(name, pass, detail) { out.push((pass ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + detail : '')); }
  function safe(fn) { try { fn(); } catch (e) { out.push('ERROR ' + e.message); } }
  function display(sel) {
    var el = document.querySelector(sel);
    return el ? getComputedStyle(el).display : 'missing';
  }

  safe(function () {
    log('page scripts did not run', document.documentElement.className.indexOf('no-js') !== -1,
      'html class is "' + document.documentElement.className + '"');
    log('no-JS reader still gets the questions view', document.documentElement.getAttribute('data-view') === 'questions',
      'data-view is ' + document.documentElement.getAttribute('data-view'));
  });

  safe(function () {
    /* No JavaScript means no score: the bar must not sit over a question, and
       the page must not keep a gap for it. */
    log('no-JS: the score bar is not shown', display('.rail-bar') === 'none', 'rail-bar display is ' + display('.rail-bar'));
    var pad = getComputedStyle(document.body).paddingBottom;
    log('no-JS: no gap is kept for the score bar', pad === '0px', 'body padding-bottom is ' + pad);
    log('no-JS: the rail is empty', (document.querySelector('.rail') || {}).textContent === '', 'rail text is "' + ((document.querySelector('.rail') || {}).textContent || '') + '"');
  });

  safe(function () {
    var cards = [].slice.call(document.querySelectorAll('.next'));
    var shown = cards.filter(function (c) { return getComputedStyle(c).display !== 'none'; });
    log('no-JS: between-rounds cards are hidden', cards.length === 8 && shown.length === 0,
      cards.length + ' cards in the markup, ' + shown.length + ' showing');
  });

  safe(function () {
    var hidden = ['.a', '.chev', '.reveal-round', '.sheet'];
    var bad = hidden.filter(function (sel) { return display(sel) !== 'none'; });
    log('no-JS: answers, chevrons, reveal buttons and the sheet link are hidden', bad.length === 0,
      bad.length ? 'still showing: ' + bad.join(', ') : 'all four hidden by CSS');
  });

  safe(function () {
    var first = document.querySelector('details.q');
    first.open = true;
    var answer = first.querySelector('.a');
    var shown = answer ? getComputedStyle(answer).display : 'missing';
    first.open = false;
    log('no-JS: opening a question still cannot reveal its answer', shown === 'none',
      'answer display with the question open: ' + shown);
  });

  safe(function () {
    var standfirst = document.querySelector('.standfirst');
    var fullStandfirstCount = document.querySelectorAll('.sf-full').length;
    var hasRemovedCopy = !!standfirst && /Tap a question/i.test(standfirst.textContent);
    log('no-JS: the contact line is there and no full standfirst content remains',
      display('.sf-brief') !== 'none' && fullStandfirstCount === 0 && !hasRemovedCopy,
      'sf-brief ' + display('.sf-brief') + ', sf-full elements ' + fullStandfirstCount +
        ', old tap-the-question copy ' + (hasRemovedCopy ? 'present' : 'absent'));
    var link = document.querySelector('a.sf-mail');
    log('no-JS: the contact line is a mailto', !!link && link.getAttribute('href') === 'mailto:hello@websitesbynick.co.uk',
      link ? link.getAttribute('href') : 'no link');
    var arrows = [].slice.call(document.querySelectorAll('.quiz-mark .sf-arrow'));
    var arrow = arrows.filter(function (a) { return getComputedStyle(a).display !== 'none'; })[0] || null;
    var box = arrow ? arrow.getBoundingClientRect() : { width: 0, height: 0 };
    var mark = document.querySelector('.quiz-mark');
    var who = document.querySelector('.quiz-mark-who');
    var target = who && who.getClientRects().length ? who : mark;
    var targetBox = target ? target.getBoundingClientRect() : { left: 0, right: 0, top: 0, bottom: 0 };
    var line = arrow && arrow.querySelector('.sf-arrow-line');
    var tip = line ? line.getPointAtLength(line.getTotalLength()) : { x: 0, y: 0 };
    var vb = arrow ? arrow.viewBox.baseVal : { width: 1, height: 1 };
    var tipX = box.left + tip.x * box.width / vb.width;
    var tipY = box.top + tip.y * box.height / vb.height;
    var centre = (targetBox.left + targetBox.right) / 2;
    var below = tipY - targetBox.bottom;
    log('no-JS: the arrow is there at full size',
      !!arrow && box.width >= 100 && arrow.querySelectorAll('path').length === 2 &&
        getComputedStyle(arrow).display !== 'none',
      arrow ? Math.round(box.width) + 'x' + Math.round(box.height) + 'px, ' + arrow.querySelectorAll('path').length + ' paths' : 'no arrow');
    log('no-JS: arrow tip sits centred below the mark',
      !!arrow && Math.abs(tipX - centre) <= 3 && below >= 5 && below <= 9,
      'tip ' + Math.round(tipX * 10) / 10 + ',' + Math.round(tipY * 10) / 10 + ', centre ' + Math.round(centre * 10) / 10 + ', ' + Math.round(below * 10) / 10 + 'px below');
    log('no-JS: arrow box stays inside the viewport',
      !!arrow && box.left >= 0 && box.right <= window.innerWidth,
      'box ' + Math.round(box.left) + '-' + Math.round(box.right) + ' of ' + window.innerWidth);
  });

  safe(function () {
    var bar = document.querySelector('.rounds');
    var chips = bar ? bar.querySelectorAll('.chip').length : 0;
    log('no-JS: the round chips still work as plain links', chips === 10, chips + ' chips');
  });

  var widths = [320, 339, 340, 360, 390, 412, 469, 470, 700, 719, 720, 768, 1280];
  var wi = 0;
  function finish() {
    var pre = document.createElement('pre');
    pre.id = 'selftest-results';
    pre.textContent = out.join('\n');
    document.body.appendChild(pre);
  }
  function checkWidth() {
    if (wi >= widths.length) { finish(); return; }
    var width = widths[wi++];
    var frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;left:-9999px;top:0;width:' + width + 'px;height:900px;border:0';
    frame.src = '.nojs-page.html';
    frame.onload = function () {
      try {
        var doc = frame.contentDocument, win = frame.contentWindow;
        var mark = doc.querySelector('.quiz-mark');
        var who = doc.querySelector('.quiz-mark-who');
        var target = who && who.getClientRects().length ? who : mark;
        var arrow = doc.querySelector('.quiz-mark .sf-arrow');
        var box = arrow ? arrow.getBoundingClientRect() : { left: 0, right: 0, top: 0, width: 0, height: 0 };
        var targetBox = target ? target.getBoundingClientRect() : { left: 0, right: 0, bottom: 0 };
        var line = arrow && arrow.querySelector('.sf-arrow-line');
        var tip = line ? line.getPointAtLength(line.getTotalLength()) : { x: 0, y: 0 };
        var vb = arrow ? arrow.viewBox.baseVal : { width: 1, height: 1 };
        var tipX = box.left + tip.x * box.width / vb.width;
        var tipY = box.top + tip.y * box.height / vb.height;
        var centre = (targetBox.left + targetBox.right) / 2;
        var below = tipY - targetBox.bottom;
        var lineRange = doc.createRange();
        lineRange.selectNodeContents(doc.querySelector('.sf-mail'));
        var lineRects = lineRange.getClientRects();
        var expectedLines = width < 470 ? 2 : 1;
        log('no-JS contact line wraps at ' + width + 'px', lineRects.length === expectedLines,
          lineRects.length + ' line boxes, expected ' + expectedLines);
        var head = arrow && arrow.querySelector('.sf-arrow-head');
        var h0 = head ? head.getPointAtLength(0) : { x: 0, y: 0 };
        var h1 = head ? head.getPointAtLength(head.getTotalLength()) : { x: 0, y: 0 };
        var symmetricHead = Math.abs((h0.x + h1.x) / 2 - tip.x) <= 1 && Math.abs(h0.y - h1.y) <= 1;
        log('no-JS arrow placement at ' + width + 'px',
          !!arrow && Math.abs(tipX - centre) <= 3 && below >= 5 && below <= 9 &&
            box.left >= 0 && box.right <= win.innerWidth && symmetricHead,
          'tip ' + Math.round(tipX * 10) / 10 + ',' + Math.round(tipY * 10) / 10 + ', centre ' + Math.round(centre * 10) / 10 +
            ', ' + Math.round(below * 10) / 10 + 'px below, box ' + Math.round(box.left) + '-' + Math.round(box.right) +
            ' of ' + win.innerWidth + ', head vertical ' + symmetricHead);
      } catch (e) {
        out.push('ERROR no-JS arrow at ' + width + ': ' + e.message);
      }
      frame.remove();
      checkWidth();
    };
    document.body.appendChild(frame);
  }
  checkWidth();
})();
