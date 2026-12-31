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
    log('reveal buttons present', btns.length === 10, 'found ' + btns.length);
    btns.forEach(function (b) {
      var sec = document.getElementById(b.getAttribute('data-reveal'));
      var items = [].slice.call(sec.querySelectorAll('details.q'));
      var labelBefore = (b.querySelector('.rl') || b).textContent.trim();
      b.click();
      var opened = items.filter(function (d) { return d.open; }).length;
      var labelOpen = (b.querySelector('.rl') || b).textContent.trim();
      log('reveal all ' + sec.id, opened === items.length, opened + '/' + items.length + ' open, label "' + labelOpen + '"');
      log('label swaps to Hide on ' + sec.id, /^Hide all /.test(labelOpen) && labelOpen !== labelBefore,
        '"' + labelBefore + '" -> "' + labelOpen + '"');
      b.click();
      var still = items.filter(function (d) { return d.open; }).length;
      var labelShut = (b.querySelector('.rl') || b).textContent.trim();
      log('hide all ' + sec.id, still === 0, still + ' still open, label "' + labelShut + '"');
      log('label swaps back to Reveal on ' + sec.id, labelShut === labelBefore,
        '"' + labelOpen + '" -> "' + labelShut + '"');
    });
    /* Revealing a whole round puts the answers in the space the questions took,
       so the round fits on the screen the reader is already looking at. */
    var r1 = document.getElementById('r1');
    var r1btn = r1.querySelector('.reveal-round');
    var r1items = [].slice.call(r1.querySelectorAll('details.q'));
    r1btn.click();
    var last = r1items[r1items.length - 1].getBoundingClientRect();
    log('revealed round fits on screen', last.bottom <= window.innerHeight,
      'last answer ends at ' + Math.round(last.bottom) + 'px of ' + window.innerHeight + ' (viewport ' + window.innerWidth + ' wide)');
    log('revealed round hides the question lines', getComputedStyle(r1.querySelector('.qt')).display === 'none',
      'question line display ' + getComputedStyle(r1.querySelector('.qt')).display);
    r1btn.click();
    log('hiding all brings the questions back', getComputedStyle(r1.querySelector('.qt')).display !== 'none',
      'question line display ' + getComputedStyle(r1.querySelector('.qt')).display);

    var first = document.querySelector('details.q');
    first.open = true;
    var o = first.open;
    first.open = false;
    log('single question toggle', o === true && first.open === false);
    var barEl = document.querySelector('.rounds');
    var barH = Math.round(barEl.getBoundingClientRect().height);
    var margin = parseInt(getComputedStyle(document.getElementById('r4')).scrollMarginTop, 10);
    log('jump offset equals sticky height', Math.abs(margin - barH) <= 1, 'scroll-margin ' + margin + 'px, bar ' + barH + 'px');
    window.scrollTo({ top: document.getElementById('r4').offsetTop + 10, behavior: 'instant' });
    window.dispatchEvent(new Event('scroll'));
  });

  setTimeout(function () {
    /* the spy runs on requestAnimationFrame, so nudge it and give it a frame before reading */
    window.dispatchEvent(new Event('scroll'));
    setTimeout(function () {
      safe(function () {
        var cur = document.querySelector('.chip[aria-current="true"]');
        log('current chip after scrolling to round 4', !!cur && cur.getAttribute('data-chip') === 'r4', cur ? 'marked ' + cur.getAttribute('data-chip') : 'none marked');
      });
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
        var sheetLink = document.querySelector('.sheet a');
        var creditLink = document.querySelector('.credit a');
        log('answer sheet opens in a new tab', sheetLink && sheetLink.target === '_blank');
        log('credit opens in a new tab', creditLink && creditLink.target === '_blank');
        var creditBox = creditLink ? creditLink.getBoundingClientRect() : null;
        log('credit tap target at least 44px', !!creditBox && creditBox.height >= 44, creditBox ? Math.round(creditBox.height) + 'px tall' : 'missing');
        var sheetStyle = sheetLink ? getComputedStyle(sheetLink) : null;
        log('footer links are not underlined', !!sheetStyle && sheetStyle.textDecorationLine === 'none' && sheetStyle.borderBottomWidth === '0px');
        var row = document.querySelector('.chips');
        if (row) {
          var wrapped = row.scrollHeight > row.clientHeight + 4;
          log('chip row is one row at this width', !wrapped || window.innerWidth < 720, 'row ' + row.clientHeight + 'px of ' + row.scrollHeight + 'px content');
        }
      });
      /* Headless Chrome will not open a window narrower than about 500px, so the
         small-phone case runs in a 320x568 iframe, where media queries see 320. */
      var frame = document.createElement('iframe');
      frame.style.cssText = 'position:fixed;left:-9999px;top:0;width:320px;height:568px;border:0';
      frame.src = 'index.html';
      frame.onload = function () {
        try {
          var fdoc = frame.contentDocument, fwin = frame.contentWindow;
          var sec = fdoc.getElementById('r1');
          var head = sec.querySelector('.round-head');
          var btnEl = sec.querySelector('.reveal-round');
          var relBefore = btnEl.getBoundingClientRect().top - head.getBoundingClientRect().top;
          btnEl.click();
          var relAfter = btnEl.getBoundingClientRect().top - head.getBoundingClientRect().top;
          log('revealing does not move the button on a 320px phone', Math.abs(relAfter - relBefore) <= 1,
            'button moved ' + Math.round(relAfter - relBefore) + 'px');
          var items = [].slice.call(sec.querySelectorAll('details.q'));
          var last = items[items.length - 1].getBoundingClientRect();
          log('revealed round fits a 320x568 phone', last.bottom <= fwin.innerHeight,
            'last answer ends at ' + Math.round(last.bottom) + 'px of ' + fwin.innerHeight + ' (viewport ' + fwin.innerWidth + ')');
          var qn = sec.querySelector('.qn').getBoundingClientRect();
          var ans = sec.querySelector('.a p').getBoundingClientRect();
          log('answer clears the question number on a 320px phone', ans.left - qn.right >= 6,
            'gap ' + Math.round(ans.left - qn.right) + 'px');
          var btn = fdoc.querySelector('.reveal-round');
          var wideOpen = btn.getBoundingClientRect().width;
          btn.click();
          var wideShut = btn.getBoundingClientRect().width;
          log('reveal button keeps its width when the label swaps', Math.abs(wideOpen - wideShut) < 0.5,
            wideOpen.toFixed(2) + 'px vs ' + wideShut.toFixed(2) + 'px');
        } catch (e) {
          out.push('ERROR small-phone checks: ' + e.message);
        }
        frame.remove();
        done();
      };
      document.body.appendChild(frame);
    }, 300);
  }, 400);
})();
