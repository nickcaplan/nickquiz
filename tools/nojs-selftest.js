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
    log('no-JS: the contact line is there and the full standfirst is not',
      display('.sf-brief') !== 'none' && display('.sf-full') === 'none',
      'sf-brief ' + display('.sf-brief') + ', sf-full ' + display('.sf-full'));
    var link = document.querySelector('a.sf-mail');
    log('no-JS: the contact line is a mailto', !!link && link.getAttribute('href') === 'mailto:hello@websitesbynick.co.uk',
      link ? link.getAttribute('href') : 'no link');
    var arrows = [].slice.call(document.querySelectorAll('.sf-arrow'));
    var arrow = arrows.filter(function (a) { return getComputedStyle(a).display !== 'none'; })[0] || null;
    var box = arrow ? arrow.getBoundingClientRect() : { width: 0, height: 0 };
    log('no-JS: the drawn arrow is there at full size',
      !!arrow && box.width >= 40 && arrow.querySelectorAll('path').length === 2 &&
        getComputedStyle(arrow).display !== 'none',
      arrow ? Math.round(box.width) + 'x' + Math.round(box.height) + 'px, ' + arrow.querySelectorAll('path').length + ' paths' : 'no arrow');
  });

  safe(function () {
    var bar = document.querySelector('.rounds');
    var chips = bar ? bar.querySelectorAll('.chip').length : 0;
    log('no-JS: the round chips still work as plain links', chips === 10, chips + ' chips');
  });

  var pre = document.createElement('pre');
  pre.id = 'selftest-results';
  pre.textContent = out.join('\n');
  document.body.appendChild(pre);
})();
