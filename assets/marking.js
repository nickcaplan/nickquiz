/* Marking: one place that decides whether a typed answer counts.
   Used by the play view on the quiz page and by the answer-check page, so the
   two can never disagree about what counts. Plain script, no build step. */
(function () {
  'use strict';

  /* Lower case, no accents, no punctuation, single spaces, no leading "the". */
  function normalise(value) {
    var s = String(value == null ? '' : value);
    s = s.replace(/[\u00C0-\u024F]/g, function (ch) {
      var base = ch.normalize ? ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : ch;
      return base;
    });
    s = s.toLowerCase();
    s = s.replace(/&/g, ' and ');
    s = s.replace(/[^a-z0-9\s]/g, ' ');
    s = s.replace(/\s+/g, ' ').trim();
    s = s.replace(/^the /, '');
    return s;
  }

  function tokens(s) {
    return normalise(s).split(' ').filter(Boolean);
  }

  /* A whole-word run of tokens inside the answer, so "spain" matches
     "spain beating argentina" but "anne" does not match "annette". */
  function hasRun(haystackTokens, needleTokens) {
    if (!needleTokens.length) return false;
    for (var i = 0; i + needleTokens.length <= haystackTokens.length; i++) {
      var hit = true;
      for (var j = 0; j < needleTokens.length; j++) {
        if (haystackTokens[i + j] !== needleTokens[j]) { hit = false; break; }
      }
      if (hit) return true;
    }
    return false;
  }

  var WORDS = {
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
    ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
    seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
    sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000,
    million: 1000000
  };

  /* "six thousand" and "three" are numbers too: a player types words as often as
     digits. Words are summed, so "six thousand" is 6000 and "twenty two" is 22. */
  function wordsToNumber(text) {
    var parts = text.split(/[\s-]+/).filter(Boolean);
    if (!parts.length) return null;
    var total = 0, current = 0, seen = false;
    for (var i = 0; i < parts.length; i++) {
      var w = WORDS[parts[i]];
      if (w === undefined) return null;
      seen = true;
      if (w === 100) { current = (current || 1) * 100; }
      else if (w >= 1000) { total += (current || 1) * w; current = 0; }
      else { current += w; }
    }
    if (!seen) return null;
    return total + current;
  }

  function parseNumber(value) {
    var s = String(value == null ? '' : value).toLowerCase().trim();
    s = s.replace(/^(about|roughly|approx\.?|around|circa)\s+/, '');
    var digits = s.replace(/[\u00A0,\s]/g, '');
    var match = digits.match(/-?\d+(?:\.\d+)?/);
    if (match) {
      var n = parseFloat(match[0]);
      if (/million|m$/.test(digits)) n *= 1000000;
      else if (/thousand|k$/.test(digits)) n *= 1000;
      return n;
    }
    var plain = s.replace(/[^a-z\s-]/g, '');
    return wordsToNumber(plain);
  }

  /* q: the question record. value: what the player typed.
     Returns {ok: boolean, how: string} - how is for the check page only. */
  function mark(q, value) {
    if (!q) return { ok: false, how: 'no question' };
    var given = String(value == null ? '' : value).trim();
    if (!given) return { ok: false, how: 'empty' };

    if (q.kind === 'number') {
      var n = parseNumber(given);
      if (n === null) return { ok: false, how: 'not a number' };
      var target = q.number;
      var tol = q.tolerance || 0;
      if (q.percent) tol = Math.abs(target) * (q.percent / 100);
      return { ok: Math.abs(n - target) <= tol, how: 'number ' + n + ' vs ' + target + ' ±' + tol };
    }

    /* Groups: every group needs one hit. Used for answers that are a phrase
       rather than a name, so "number of people each case infects" counts. */
    if (q.all && q.all.length) {
      var toks = tokens(given);
      for (var g = 0; g < q.all.length; g++) {
        var group = q.all[g];
        var hit = false;
        for (var i = 0; i < group.length; i++) {
          if (hasRun(toks, tokens(group[i]))) { hit = true; break; }
        }
        if (!hit) return { ok: false, how: 'missing ' + group.join(' or ') };
      }
      return { ok: true, how: 'all groups present' };
    }

    var answerTokens = tokens(given);
    var accept = q.accept || [];
    for (var k = 0; k < accept.length; k++) {
      var want = tokens(accept[k]);
      if (!want.length) continue;
      if (q.keyword) {
        if (hasRun(answerTokens, want)) return { ok: true, how: 'contains "' + accept[k] + '"' };
      } else if (answerTokens.join(' ') === want.join(' ')) {
        return { ok: true, how: 'equals "' + accept[k] + '"' };
      }
    }
    return { ok: false, how: 'no match' };
  }

  var api = { mark: mark, normalise: normalise, tokens: tokens, parseNumber: parseNumber };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.MARKING = api;
})();
