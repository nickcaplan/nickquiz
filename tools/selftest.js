/* Appended to a throwaway copy of index.html by tools/selftest.sh. Exercises the shell and prints results. */
(function () {
  var out = [];
  function log(name, pass, detail) { out.push((pass ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + detail : '')); }
  function done() {
    var pre = document.createElement('pre');
    pre.id = 'selftest-results';
    pre.textContent = out.join('\n');
    document.body.appendChild(pre);
  }
  function safe(fn) { try { fn(); } catch (e) { out.push('ERROR ' + e.message); } }

  safe(function () {
    var btns = [].slice.call(document.querySelectorAll('.reveal-round'));
    log('reveal buttons present', btns.length === 9, 'found ' + btns.length);
    btns.forEach(function (b) {
      var sec = document.getElementById(b.getAttribute('data-reveal'));
      var items = [].slice.call(sec.querySelectorAll('details.q'));
      b.click();
      var opened = items.filter(function (d) { return d.open; }).length;
      log('reveal all ' + sec.id, opened === items.length, opened + '/' + items.length + ' open, label "' + b.textContent + '"');
      b.click();
      var still = items.filter(function (d) { return d.open; }).length;
      log('hide all ' + sec.id, still === 0, still + ' still open, label "' + b.textContent + '"');
    });
    var first = document.querySelector('details.q');
    first.open = true;
    var o = first.open;
    first.open = false;
    log('single question toggle', o === true && first.open === false);
    window.scrollTo(0, document.getElementById('r4').offsetTop + 10);
    window.dispatchEvent(new Event('scroll'));
  });

  setTimeout(function () {
    safe(function () {
      var cur = document.querySelector('.chip[aria-current="true"]');
      log('current chip after scrolling to round 4', !!cur && cur.getAttribute('data-chip') === 'r4', cur ? 'marked ' + cur.getAttribute('data-chip') : 'none marked');
    });
    setTimeout(function () {
      safe(function () {
        function rgb(c) { var m = String(c).match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : null; }
        function lum(v) { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
        function ratio(a, b) {
          var la = 0.2126 * lum(a[0]) + 0.7152 * lum(a[1]) + 0.0722 * lum(a[2]);
          var lb = 0.2126 * lum(b[0]) + 0.7152 * lum(b[1]) + 0.0722 * lum(b[2]);
          return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
        }
        function pair(name, el) {
          if (!el) { out.push('SKIP contrast ' + name + ' (no element)'); return; }
          var bgEl = el.closest('.q, .chip, .round, body') || document.body;
          var fg = rgb(getComputedStyle(el).color);
          var back = rgb(getComputedStyle(bgEl).backgroundColor);
          if (!fg || !back) { out.push('SKIP contrast ' + name + ' (transparent)'); return; }
          var r = ratio(fg, back);
          log('contrast ' + name, r >= 4.5, r.toFixed(2) + ':1');
        }
        document.querySelector('details.q').open = true;
        pair('question text', document.querySelector('.qt'));
        pair('answer text', document.querySelector('.q[open] .a p'));
        pair('blurb', document.querySelector('.blurb'));
        pair('facts', document.querySelector('.facts'));
        pair('active chip', document.querySelector('.chip[aria-current="true"]'));
        pair('question number', document.querySelector('.q .qn'));
        log('no horizontal overflow', document.documentElement.scrollWidth <= window.innerWidth + 1, document.documentElement.scrollWidth + 'px content vs ' + window.innerWidth + 'px viewport');
      });
      done();
    }, 200);
  }, 200);
})();
