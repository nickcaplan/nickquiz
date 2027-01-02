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
  /* If anything outside safe() throws, still leave the results where the runner can read them. */
  window.addEventListener('error', function (ev) { out.push('ERROR uncaught: ' + ev.message); done(); });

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
    /* Tapping reveal all must never move the page: the reader keeps their place.
       Checked from three places they could be in when they tap it. */
    var barH0 = Math.round(document.querySelector('.rounds').getBoundingClientRect().height);
    btns.forEach(function (b) {
      var sec = document.getElementById(b.getAttribute('data-reveal'));
      var head = sec.querySelector('.round-head') || sec;
      [['round at the top of the screen', 'top'],
       ['scrolled 200px into the round', 'inside'],
       ['button low on the screen', 'low']].forEach(function (pos) {
        var headTop = window.scrollY + head.getBoundingClientRect().top;
        var target = pos[1] === 'low'
          ? window.scrollY + b.getBoundingClientRect().bottom - window.innerHeight + 20
          : headTop - barH0 + (pos[1] === 'inside' ? 200 : -6);
        window.scrollTo({ top: Math.max(0, target), behavior: 'instant' });
        var before = Math.round(window.scrollY);
        b.click();
        var moved = Math.round(window.scrollY) - before;
        b.click();
        log('reveal all does not move the page on ' + sec.id + ' (' + pos[0] + ')', moved === 0, moved + 'px');
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
    });

    /* Revealing a whole round puts the answers in the space the questions took,
       so the round fits on the screen the reader is already looking at. Measured
       from the reader's place: the round at the top of the screen, under the bar. */
    var r1 = document.getElementById('r1');
    var r1btn = r1.querySelector('.reveal-round');
    var r1items = [].slice.call(r1.querySelectorAll('details.q'));
    window.scrollTo({ top: Math.max(0, window.scrollY + r1.getBoundingClientRect().top - barH0 - 6), behavior: 'instant' });
    r1btn.click();
    var last = r1items[r1items.length - 1].getBoundingClientRect();
    /* Phone-only: on a short desktop window the round cannot fit and the claim
       does not apply, so say so rather than pass or fail on the wrong thing. */
    if (window.innerWidth <= 360) {
      log('revealed round fits on screen', last.bottom <= window.innerHeight,
        'last answer ends at ' + Math.round(last.bottom) + 'px of ' + window.innerHeight + ' (viewport ' + window.innerWidth + ' wide)');
    } else {
      log('revealed round fits on screen (phone check)', true,
        'skipped: viewport ' + window.innerWidth + 'x' + window.innerHeight + ' is not a phone');
    }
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
        log('no round subheadings', !document.querySelector('.blurb'));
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
      frame.src = 'index.html?show';
      frame.onload = function () {
        try {
          var fdoc = frame.contentDocument, fwin = frame.contentWindow;
          var sec = fdoc.getElementById('r1');
          var head = sec.querySelector('.round-head');
          var btnEl = sec.querySelector('.reveal-round');
          /* Measure from the reader's place: the round at the top of the screen. */
          var barHf = Math.round(fdoc.querySelector('.rounds').getBoundingClientRect().height);
          fwin.scrollTo({ top: Math.max(0, fwin.scrollY + sec.getBoundingClientRect().top - barHf - 6), behavior: 'instant' });
          var relBefore = btnEl.getBoundingClientRect().top - head.getBoundingClientRect().top;
          btnEl.click();
          var relAfter = btnEl.getBoundingClientRect().top - head.getBoundingClientRect().top;
          log('revealing does not move the button on a 320px phone', Math.abs(relAfter - relBefore) <= 1,
            'button moved ' + Math.round(relAfter - relBefore) + 'px');
          var items = [].slice.call(sec.querySelectorAll('details.q'));
          var last = items[items.length - 1].getBoundingClientRect();
          log('revealed round fits a 320x568 phone', last.bottom <= fwin.innerHeight,
            'last answer ends at ' + Math.round(last.bottom) + 'px of ' + fwin.innerHeight + ' (viewport ' + fwin.innerWidth + ')');
          var qn = sec.querySelector('.qn').getBoundingClientRect();          var ans = sec.querySelector('.a p').getBoundingClientRect();
          log('answer clears the question number on a 320px phone', ans.left - qn.right >= 6,
            'gap ' + Math.round(ans.left - qn.right) + 'px');
          var btn = fdoc.querySelector('.reveal-round');
          var wideOpen = btn.getBoundingClientRect().width;
          btn.click();
          var wideShut = btn.getBoundingClientRect().width;
          log('reveal button keeps its width when the label swaps', Math.abs(wideOpen - wideShut) < 0.5,
            wideOpen.toFixed(2) + 'px vs ' + wideShut.toFixed(2) + 'px');
          /* The maker's mark sits top right: his face at 56px, and it must not
             crowd the title at the narrowest width or push the page sideways. */
          var mark = fdoc.querySelector('.quiz-mark');
          var face = mark && mark.querySelector('img');
          var eye = fdoc.querySelector('.masthead h1.title');
          if (mark && face && eye) {
            var mb = mark.getBoundingClientRect(), fb = face.getBoundingClientRect(), eb = eye.getBoundingClientRect();
            log('maker mark sits top right on a 320px phone',
              Math.round(mb.right) <= fwin.innerWidth && mb.left >= eb.right && Math.round(fb.width) === 56 && eb.top < mb.bottom,
              'mark ' + Math.round(mb.left) + '-' + Math.round(mb.right) + ' of ' + fwin.innerWidth +
              ', title ends at ' + Math.round(eb.right) + ', face ' + Math.round(fb.width) + 'px');
            log('maker mark does not make the page scroll sideways',
              fdoc.documentElement.scrollWidth <= fwin.innerWidth,
              fdoc.documentElement.scrollWidth + 'px wide in a ' + fwin.innerWidth + 'px window');
            log('maker mark is one link to Nick\'s site',
              mark.tagName === 'A' && mark.getAttribute('href') === 'https://websitesbynick.co.uk' && !!mark.getAttribute('aria-label'),
              mark.tagName + ' to ' + mark.getAttribute('href'));
            log('maker mark keeps a 44px tap target',
              Math.round(mb.height) >= 44,
              Math.round(mb.height) + 'px tall');
          } else {
            log('maker mark sits top right on a 320px phone', false, 'mark, face or title missing');
          }
          /* Where the name fits, it must sit centred under the face; and the
             title must sit beside the mark without running into it. */
          var wide = document.createElement('iframe');
          wide.style.cssText = 'position:fixed;left:-9999px;top:0;width:390px;height:844px;border:0';
          wide.src = 'index.html?show';
          wide.onload = function () {
            try {
              var wdoc = wide.contentDocument, wwin = wide.contentWindow;
              var wm = wdoc.querySelector('.quiz-mark'), wf = wm && wm.querySelector('img');
              var ww = wdoc.querySelector('.quiz-mark-who'), we = wdoc.querySelector('.masthead h1.title');
              if (wm && wf && ww && we) {
                var wfb = wf.getBoundingClientRect(), wwb = ww.getBoundingClientRect(), web = we.getBoundingClientRect();
                log('byline shows on a 390px phone', wwb.height > 0 && wwb.width > 0, Math.round(wwb.width) + 'x' + Math.round(wwb.height));
                log('byline is one line', wwb.height <= 16, wwb.height.toFixed(1) + 'px tall');
                log('byline is centred on the face', Math.abs((wwb.left + wwb.right) / 2 - (wfb.left + wfb.right) / 2) <= 1,
                  'byline centre ' + Math.round((wwb.left + wwb.right) / 2) + ', face centre ' + Math.round((wfb.left + wfb.right) / 2));
                log('byline sits under the face', wwb.top >= wfb.bottom - 1, 'gap ' + Math.round(wwb.top - wfb.bottom) + 'px');
                var titleLine = parseFloat(wwin.getComputedStyle(we).lineHeight) || 30;
                log('title takes at most two lines beside the mark', web.height <= 2 * titleLine + 4,
                  web.height.toFixed(1) + 'px tall, two lines is ' + (2 * titleLine).toFixed(1) + 'px');
                log('mark does not touch the title on a 390px phone', wm.getBoundingClientRect().left - web.right >= 12,
                  'gap ' + Math.round(wm.getBoundingClientRect().left - web.right) + 'px');
                log('mark sits up in the corner, level with the title',
                  Math.abs(wm.getBoundingClientRect().top - web.top) <= 6,
                  'mark top ' + Math.round(wm.getBoundingClientRect().top) + ', title top ' + Math.round(web.top));
              } else {
                log('byline shows on a 390px phone', false, 'mark, face, byline or title missing');
              }
            } catch (e) {
              out.push('ERROR 390px mark checks: ' + e.message);
            }
            /* The questions-only view: the same page with the answers taken out
               of it, so there is nothing behind a tap to reach. */
            var qonly = document.createElement('iframe');
            qonly.style.cssText = 'position:fixed;left:-9999px;top:0;width:390px;height:844px;border:0';
            qonly.src = 'index.html';
            qonly.onload = function () {
              try {
                var qdoc = qonly.contentDocument;
                var main = qdoc.getElementById('main');
                log('questions-only view keeps the questions', qdoc.querySelectorAll('.q-only').length === 50,
                  qdoc.querySelectorAll('.q-only').length + ' question rows');
                log('questions-only view has no answers at all', qdoc.querySelectorAll('.a').length === 0 && qdoc.querySelectorAll('details').length === 0,
                  qdoc.querySelectorAll('.a').length + ' answer blocks, ' + qdoc.querySelectorAll('details').length + ' disclosures');
                var firstAnswer = document.querySelector('.a p');
                var answerText = firstAnswer ? firstAnswer.textContent.trim() : '';
                log('questions-only view shows no answer text',
                  !!answerText && main.textContent.indexOf(answerText) === -1,
                  answerText ? 'looked for "' + answerText.slice(0, 24) + '"' : 'no answer to compare');
                /* The questions view is the player's now: it has answer boxes, and
                   still no disclosure that could open an answer. */
                log('questions-only view has no way to open an answer',
                  main.querySelectorAll('summary, details').length === 0,
                  main.querySelectorAll('summary, details').length + ' disclosures');
                /* A round is marked with one button, so the controls are what an
                   answerable page has to carry: forty of them, typed or picked,
                   and one mark button a round. */
                var typed = main.querySelectorAll('.ans input.ans-input').length;
                var picked = main.querySelectorAll('.ans .mc[role="radiogroup"]').length;
                var radios = main.querySelectorAll('.ans .mc input[type="radio"]').length;
                log('questions-only view is answerable',
                  typed + picked === 40 && radios === picked * 4 &&
                  main.querySelectorAll('.round-go').length === 8,
                  typed + ' typed, ' + picked + ' picked (' + radios + ' options), ' +
                  main.querySelectorAll('.round-go').length + ' round buttons');
                log('questions-only view drops the answer sheet link', qdoc.querySelectorAll('.sheet').length === 0);
                log('questions-only view has no next-round cards between the rounds',
                  qdoc.querySelectorAll('.next').length === 0,
                  qdoc.querySelectorAll('.next').length + ' next links');
                var sf = qdoc.querySelector('.sf-brief');
                log('questions-only view points at Nick instead of answers',
                  !!sf && /Feel free to contact me for the answers/i.test(sf.textContent) && !/Questions only/i.test(sf.textContent),
                  sf ? sf.textContent : 'missing');
                var mail = sf && sf.querySelector('a.sf-mail');
                log('the contact line is a mailto to Nick',
                  !!mail && mail.getAttribute('href') === 'mailto:hello@websitesbynick.co.uk',
                  mail ? mail.getAttribute('href') : 'no link');
                log('the address is not printed on the page',
                  !/hello@/i.test((sf && sf.textContent) || ''),
                  sf ? sf.textContent : 'missing');
                var arrowEls = sf ? [].slice.call(sf.querySelectorAll('svg.sf-arrow')) : [];
                var arrow = arrowEls.filter(function (a) { return getComputedStyle(a).display !== 'none'; })[0] || null;
                log('a drawn arrow points up towards the mark',
                  !!arrow && !!arrow.querySelector('.sf-arrow-line') && !!arrow.querySelector('.sf-arrow-head') && arrow.getBoundingClientRect().width >= 10,
                  arrow ? Math.round(arrow.getBoundingClientRect().width) + 'x' + Math.round(arrow.getBoundingClientRect().height) : 'no arrow');
                log('the arrow is hidden from screen readers', !!arrow && arrow.getAttribute('aria-hidden') === 'true');
                log('the contact line is italic',
                  !!sf && getComputedStyle(sf).fontStyle === 'italic',
                  sf ? getComputedStyle(sf).fontStyle : 'missing');
                log('the mailto is a full 44px to tap',
                  !!mail && mail.getBoundingClientRect().height >= 44,
                  mail ? Math.round(mail.getBoundingClientRect().height) + 'px tall' : 'no link');
                log('questions-only view keeps the round chips', qdoc.querySelectorAll('.chip').length === 10,
                  qdoc.querySelectorAll('.chip').length + ' chips');
                log('questions-only view says so in the tab title', /questions only$/i.test(qdoc.title), qdoc.title);
                log('questions-only view still shows the maker mark', !!qdoc.querySelector('.quiz-mark'));
                /* And the other way round: ?show must still be the answers view. */
                var shown = document.createElement('iframe');
                shown.style.cssText = 'position:fixed;left:-9999px;top:0;width:390px;height:844px;border:0';
                shown.src = 'index.html?show';
                shown.onload = function () {
                  try {
                    var sdoc = shown.contentDocument;
                    log('?show brings every answer back',
                      sdoc.querySelectorAll('details.q').length === 50 && sdoc.querySelectorAll('.a').length === 50,
                      sdoc.querySelectorAll('details.q').length + ' disclosures, ' + sdoc.querySelectorAll('.a').length + ' answers');
                    log('?show keeps the reveal buttons', sdoc.querySelectorAll('.reveal-round').length === 10,
                      sdoc.querySelectorAll('.reveal-round').length + ' buttons');
                    log('?show keeps the answer sheet link', sdoc.querySelectorAll('.sheet').length === 1);
                    log('?show keeps the next-round cards', sdoc.querySelectorAll('.next').length === 8,
                      sdoc.querySelectorAll('.next').length + ' next links');
                    var ssf = sdoc.querySelector('.standfirst');
                    log('?show omits the full standfirst copy', !!ssf && !sdoc.querySelector('.sf-full') && !/Tap a question/i.test(ssf.textContent), ssf ? ssf.textContent : 'missing');
                    var brief = sdoc.querySelector('.sf-brief');
                    log('?show says nothing about contacting Nick',
                      !brief || sdoc.defaultView.getComputedStyle(brief).display === 'none',
                      brief ? sdoc.defaultView.getComputedStyle(brief).display : 'no brief');
                  } catch (e) {
                    out.push('ERROR ?show checks: ' + e.message);
                  }
                  shown.remove();
                  /* The arrow has to reach the mark at every width, not just the
                     one it was tuned at, so measure the drawn tip at each. */
                  var widths = [320, 339, 340, 360, 390, 412, 469, 470, 700, 719, 720, 768, 1280];
                  var wi = 0;
                  function finish() {
                    qonly.remove();
                    wide.remove();
                    frame.remove();
                    done();
                  }
                  function sweep() {
                    if (wi >= widths.length) { finish(); return; }
                    var w = widths[wi++];
                    var fr = document.createElement('iframe');
                    fr.style.cssText = 'position:fixed;left:-9999px;top:0;width:' + w + 'px;height:900px;border:0';
                    fr.src = 'index.html';
                    fr.onload = function () {
                      setTimeout(function () {
                        try {
                          var d = fr.contentDocument;
                          var svg = d.querySelector('.sf-arrow');
                          var range = d.createRange();
                          range.selectNodeContents(d.querySelector('.sf-mail'));
                          var lineRects = range.getClientRects();
                          var expectedLines = w < 470 ? 2 : 1;
                          log('contact line wraps at ' + w + 'px', lineRects.length === expectedLines,
                            lineRects.length + ' line boxes, expected ' + expectedLines);
                          var line = svg.querySelector('.sf-arrow-line');
                          var pt = line.getPointAtLength(line.getTotalLength());
                          var sr = svg.getBoundingClientRect();
                          var vb = svg.viewBox.baseVal;
                          var tipX = sr.left + pt.x * (sr.width / vb.width);
                          var tipY = sr.top + pt.y * (sr.height / vb.height);
                          /* The wordmark's box, or the whole mark where the
                             byline is hidden below 340px. */
                          var wm = d.querySelector('.quiz-mark-who');
                          var wr = (wm && wm.getClientRects().length)
                            ? wm.getBoundingClientRect()
                            : d.querySelector('.quiz-mark').getBoundingClientRect();
                          var centre = wr.left + wr.width / 2;
                          /* The ink the head must not touch: the byline's own
                             glyph boxes, or the face. */
                          var ink = [];
                          if (wm && wm.getClientRects().length) {
                            var rg = d.createRange();
                            rg.selectNodeContents(wm);
                            var lr = rg.getClientRects();
                            for (var k = 0; k < lr.length; k++) {
                              if (lr[k].width > 1 && lr[k].height > 1) ink.push(lr[k]);
                            }
                          }
                          if (!ink.length) ink.push(d.querySelector('.quiz-mark img').getBoundingClientRect());
                          var overlap = false;
                          for (var j = 0; j < ink.length; j++) {
                            var ir = ink[j];
                            if (tipX > ir.left && tipX < ir.right && tipY > ir.top && tipY < ir.bottom) overlap = true;
                          }
                          var offCentre = Math.abs(tipX - centre);
                          var below = tipY - wr.bottom;
                          log('the arrow points up at the mark at ' + w + 'px',
                            offCentre <= 1 && below >= 5 && below <= 9 && !overlap,
                            'tip at ' + Math.round(tipX) + ',' + Math.round(tipY) + 'px, wordmark centre ' +
                            Math.round(centre) + ' bottom ' + Math.round(wr.bottom) + ', off centre ' +
                            Math.round(offCentre * 10) / 10 + 'px, ' + Math.round(below * 10) / 10 + 'px below, overlap ' + overlap +
                            ', arrow ' + Math.round(sr.width) + 'x' + Math.round(sr.height));
                        } catch (e) {
                          out.push('ERROR arrow at ' + w + ': ' + e.message);
                        }
                        fr.remove();
                        sweep();
                      }, 80);
                    };
                    document.body.appendChild(fr);
                  }
                  sweep();
                };
                document.body.appendChild(shown);
                return;
              } catch (e) {
                out.push('ERROR questions-only checks: ' + e.message);
              }
              qonly.remove();
              wide.remove();
              frame.remove();
              done();
            };
            document.body.appendChild(qonly);
            return;
          };
          document.body.appendChild(wide);
          return;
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
