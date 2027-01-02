/* Marking: one place that decides whether a typed answer counts.
   Used by the play view on the quiz page and by the answer-check page, so the
   two can never disagree about what counts. Plain script, no build step.

   It is deliberately forgiving about how an answer is written and strict about
   what it says:
   - case, accents, punctuation and articles are ignored ("the Blue Whale");
   - singular and plural are the same word ("bat" / "bats");
   - a word with a letter missing, added or swapped counts as that word
     ("Anopholes", "Bulgeria"), but only for words of five letters or more;
   - a longer form of a word counts ("infected" for "infect");
   - one or two wrong words never count, and a question may name words that
     rule an answer out ("sperm whale" for the blue whale). */
(function () {
  'use strict';

  var ARTICLES = { the: 1, a: 1, an: 1 };
  /* Words that turn an answer into its opposite: "not Spain" is not Spain. */
  var NEGATIONS = { not: 1, never: 1, no: 1, none: 1, nothing: 1, nobody: 1, neither: 1, nor: 1, cannot: 1 };

  function hasNegation(toks) {
    for (var i = 0; i < toks.length; i++) { if (NEGATIONS[toks[i]]) return true; }
    return false;
  }

  /* Lower case, no accents, no punctuation, single spaces. */
  function normalise(value) {
    var s = String(value == null ? '' : value);
    s = s.replace(/[\u00C0-\u024F]/g, function (ch) {
      var base = ch.normalize ? ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : ch;
      return base;
    });
    s = s.toLowerCase();
    s = s.replace(/&/g, ' and ');
    /* "didn't turn up" is "did not turn up": contractions are spelled out so an
       answer written either way is the same answer. */
    s = s.replace(/n['\u2019]t\b/g, ' not');
    s = s.replace(/[^a-z0-9\s]/g, ' ');
    s = s.replace(/\s+/g, ' ').trim();
    return s;
  }

  /* Words, with articles dropped from anywhere in the phrase: "the blue whale"
     and "blue whale" are the same answer, and so are "call a cat a cat" and
     "call cat cat". */
  function tokens(value) {
    return normalise(value).split(' ').filter(function (w) { return w && !ARTICLES[w]; });
  }

  /* Levenshtein with adjacent swaps counted as one edit, giving up once the
     distance passes `max`. */
  function distance(a, b, max) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev2 = null, prev = [], cur;
    for (var j = 0; j <= b.length; j++) prev[j] = j;
    for (var i = 1; i <= a.length; i++) {
      cur = [i];
      var best = i;
      for (var k = 1; k <= b.length; k++) {
        var cost = a.charAt(i - 1) === b.charAt(k - 1) ? 0 : 1;
        var v = Math.min(prev[k] + 1, cur[k - 1] + 1, prev[k - 1] + cost);
        if (i > 1 && k > 1 && a.charAt(i - 1) === b.charAt(k - 2) && a.charAt(i - 2) === b.charAt(k - 1)) {
          v = Math.min(v, prev2[k - 2] + 1);
        }
        cur[k] = v;
        if (v < best) best = v;
      }
      if (best > max) return max + 1;
      prev2 = prev;
      prev = cur;
    }
    return prev[b.length];
  }

  function singular(word) {
    if (word.length > 4 && /ies$/.test(word)) return word.slice(0, -3) + 'y';
    if (word.length > 4 && /(ches|shes|sses|xes|zes)$/.test(word)) return word.slice(0, -2);
    if (word.length > 3 && /s$/.test(word) && !/ss$/.test(word)) return word.slice(0, -1);
    return word;
  }

  /* Is the typed word the same word as the accepted one, allowing for plurals,
     a longer form of the same word, and a single spelling slip? */
  function sameWord(a, b) {
    if (a === b) return true;
    if (singular(a) === singular(b)) return true;
    var short = a.length <= b.length ? a : b;
    var long = a.length <= b.length ? b : a;
    /* "infected" for "infect", "spreading" for "spread" - but never for words
       of four letters or fewer, where "start" would swallow "star". */
    if (short.length >= 5 && long.indexOf(short) === 0 && long.length - short.length <= 3) return true;
    /* One slip of the finger: a letter missing, added or swapped, and only one,
       whatever the word's length. Five letters or more, so "bat" is not "bad"
       and "lira" is not "lire". */
    if (short.length >= 5) return distance(a, b, 1) <= 1;
    return false;
  }

  /* A whole-word run of tokens inside the answer, so "spain" matches
     "spain beating argentina" but "anne" does not match "annette". */
  function hasRun(haystackTokens, needleTokens) {
    if (!needleTokens.length || needleTokens.length > haystackTokens.length) return false;
    for (var i = 0; i + needleTokens.length <= haystackTokens.length; i++) {
      var hit = true;
      for (var j = 0; j < needleTokens.length; j++) {
        if (!sameWord(haystackTokens[i + j], needleTokens[j])) { hit = false; break; }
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
    var whole = wordsToNumber(plain);
    if (whole !== null) return whole;
    /* "three hearts" and "about six thousand elephants": the number is the run
       of number words at the front, and the rest is the thing counted. */
    var parts = plain.split(/[\s-]+/).filter(Boolean);
    for (var i = parts.length - 1; i >= 1; i--) {
      var head = wordsToNumber(parts.slice(0, i).join(' '));
      if (head !== null) return head;
    }
    return null;
  }

  /* Does this text open with a number? "60,000" and "six thousand" do; "the
     2011 count" does not, which is how an explanation is told from a claim. */
  function startsWithNumber(text) {
    var t = String(text == null ? '' : text).trim();
    if (/^-?\d/.test(t)) return true;
    var head = t.split(/[\s,.;:!?]+/)[0].toLowerCase().replace(/[^a-z-]/g, '');
    return WORDS[head] !== undefined;
  }

  /* Every distinct number an answer names. A question whose answer is one
     number cannot be answered with two: "6,000 and 60,000" names two values,
     and reading the first one would mark a guess that names the wrong one too. */
  function numbersIn(value) {
    var s = String(value == null ? '' : value).toLowerCase();
    /* "6,000" and "1 000" are one number, not two. */
    s = s.replace(/(\d)[\u00A0,\u2009\s](?=\d{3}(?!\d))/g, '$1');
    var found = [];
    function add(n) { if (n !== null && !isNaN(n) && found.indexOf(n) === -1) found.push(n); }
    var digits = /\d+(?:\.\d+)?/g, m;
    while ((m = digits.exec(s))) {
      var n = parseFloat(m[0]);
      var rest = s.slice(m.index + m[0].length);
      if (/^\s*(million|m)\b/.test(rest)) n *= 1000000;
      else if (/^\s*(thousand|k)\b/.test(rest)) n *= 1000;
      add(n);
    }
    /* Number words, read once the digits and their multiplier words are out of
       the way, so "6 thousand" is not counted again as the word "thousand". */
    var words = s.replace(/\d+(?:\.\d+)?\s*(?:million|thousand|m|k)?/g, ' ')
      .replace(/[^a-z\s-]/g, ' ')
      .split(/[\s-]+/).filter(Boolean);
    var run = [];
    for (var i = 0; i < words.length; i++) {
      if (WORDS[words[i]] !== undefined) { run.push(words[i]); }
      else { if (run.length) add(wordsToNumber(run.join(' '))); run = []; }
    }
    if (run.length) add(wordsToNumber(run.join(' ')));
    return found;
  }

  /* q: the question record. value: what the player typed.
     Returns {ok: boolean, how: string} - how is for the check page only. */
  /* An answer can negate one thing and still answer the question: "Not
     Argentina, Spain" says Spain. So the answer is read in clauses, split where
     a sentence turns (a comma, a semicolon, "but", "however", "although"), and a
     negation only reaches the rest of its own clause. */
  function clauses(value) {
    return String(value == null ? '' : value)
      .split(/(?:[.!?]+(?=\s|$))|[,;]|\bbut\b|\bhowever\b|\balthough\b|\bthough\b/i)
      .map(function (raw) {
        var t = tokens(raw);
        /* The clause keeps its own text: tokens split "19.8" into 19 and 8, so a
           number is read from the text the player typed, not from the tokens. */
        return { raw: raw, toks: t, neg: hasNegation(t) };
      })
      .filter(function (c) { return c.toks.length; });
  }

  function mark(q, value) {
    if (!q) return { ok: false, how: 'no question' };
    var given = String(value == null ? '' : value).trim();
    if (!given) return { ok: false, how: 'empty' };
    /* "6,000" is one number, so its separator is not a place a clause turns. */
    given = given.replace(/(\d)[\u00A0,\u2009](?=\d{3}(?!\d))/g, '$1');

    if (q.kind === 'choice') {
      /* A pick is the option's position in the list, so it is right when it is
         the answer's and wrong otherwise. Nothing else is read. */
      var pick = typeof value === 'number' ? value : parseInt(String(value).trim(), 10);
      if (isNaN(pick) || pick < 0 || pick >= q.choices.length) return { ok: false, how: 'no option picked' };
      return {
        ok: pick === q.answer,
        how: 'option ' + (pick + 1) + ' of ' + q.choices.length + (pick === q.answer ? ' is the answer' : ', the answer is option ' + (q.answer + 1))
      };
    }

    var parts = clauses(given);
    /* What the answer actually asserts: everything outside a negated clause. */
    var positive = [];
    var positiveTexts = [];
    parts.forEach(function (c) {
      if (c.neg) return;
      positive = positive.concat(c.toks);
      positiveTexts.push(c.raw);
    });

    if (q.kind === 'number') {
      /* "not 6,000" is not the answer; "6,000, not 600" is. */
      if (!positive.length) return { ok: false, how: 'negated' };
      /* The answer is the first number the player claims. An explanation can
         carry numbers of its own ("About 6,000. A 2011 count found 5,879"), so
         each clause is read on its own; a clause that names two different
         numbers names no single value, so "6,000 and 60,000" is turned away
         rather than read as whichever came first. Saying the same number twice
         ("6,000, i.e. 6000") is still one number. */
      var said = null, claim = null, claimAt = -1;
      for (var ci = 0; ci < positiveTexts.length && claim === null; ci++) {
        var nums = numbersIn(positiveTexts[ci]);
        if (!nums.length) continue;
        if (nums.length > 1) return { ok: false, how: 'more than one number: ' + nums.join(' and ') };
        claim = positiveTexts[ci];
        claimAt = ci;
        said = nums[0];
      }
      /* A comma before "or", "and", "to" or a slash does not turn the answer
         into a new claim: "6,000, or 60,000" offers two numbers, and so does a
         correction ("6,000. Actually 600."). Both are refused. */
      if (claim !== null) {
        for (var ni = claimAt + 1; ni < positiveTexts.length; ni++) {
          var next = String(positiveTexts[ni]).trim();
          if (!/^(or|and|to|but|\/|actually|rather|sorry|no|i mean)\b/i.test(next)) break;
          var rest = next.replace(/^(or|and|to|but|\/|actually|rather|sorry|no|i mean)\b/i, '').trim();
          if (!rest) {
            /* "6,000, sorry, 600": the correction word stands on its own and the
               number that follows is still the same claim. */
            var follow = positiveTexts[ni + 1] ? String(positiveTexts[ni + 1]).trim() : '';
            if (!startsWithNumber(follow)) break;
            var nearer = numbersIn(follow).filter(function (v) { return v !== said; });
            if (nearer.length) return { ok: false, how: 'more than one number: ' + [said].concat(nearer).join(' and ') };
            break;
          }
          /* "and the 2011 count found 5,879" explains the answer; "or 60,000"
             offers another one. Only the second is a competing claim. */
          if (!startsWithNumber(rest)) break;
          var others = numbersIn(rest).filter(function (v) { return v !== said; });
          if (others.length) return { ok: false, how: 'more than one number: ' + [said].concat(others).join(' and ') };
          break;
        }
      }
      if (claim === null) return { ok: false, how: 'not a number' };
      var n = parseNumber(claim);
      if (n === null) n = said;
      var target = q.number;
      var tol = q.tolerance || 0;
      if (q.percent) tol = Math.abs(target) * (q.percent / 100);
      return { ok: Math.abs(n - target) <= tol, how: 'number ' + n + ' vs ' + target + ' ±' + tol };
    }

    /* Words that rule an answer out, whatever else it says: a sperm whale is
       not the blue whale, and six hours is not six minutes. */
    var all = [];
    parts.forEach(function (c) { all = all.concat(c.toks); });
    var veto = q.veto || [];
    for (var v = 0; v < veto.length; v++) {
      if (hasRun(all, tokens(veto[v]))) return { ok: false, how: 'ruled out by "' + veto[v] + '"' };
    }

    /* Groups: every group needs one hit. Used for answers that are a phrase
       rather than a name, so "number of people each case infects" counts. */
    if (q.all && q.all.length) {
      if (!positive.length) return { ok: false, how: 'negated' };
      for (var g = 0; g < q.all.length; g++) {
        var group = q.all[g];
        var hit = false;
        for (var i = 0; i < group.length; i++) {
          if (hasRun(positive, tokens(group[i]))) { hit = true; break; }
        }
        if (!hit) return { ok: false, how: 'missing ' + group.join(' or ') };
      }
      return { ok: true, how: 'all groups present' };
    }

    /* A phrase counts in a clause that asserts it. A negated clause only counts
       when the accepted phrase negates too: "he didn't turn up" is the answer to
       poser un lapin, and "not Spain" is not the answer to anything. */
    var accept = q.accept || [];
    for (var k = 0; k < accept.length; k++) {
      var want = tokens(accept[k]);
      if (!want.length) continue;
      var wantNeg = hasNegation(want);
      for (var c = 0; c < parts.length; c++) {
        if (parts[c].neg !== wantNeg) continue;
        var toks = parts[c].toks;
        if (q.keyword) {
          if (hasRun(toks, want)) return { ok: true, how: 'contains "' + accept[k] + '"' };
        } else if (toks.length === want.length) {
          var same = true;
          for (var t = 0; t < want.length; t++) {
            if (!sameWord(toks[t], want[t])) { same = false; break; }
          }
          if (same) return { ok: true, how: 'equals "' + accept[k] + '"' };
        }
      }
    }
    return { ok: false, how: 'no match' };
  }

  var api = {
    mark: mark, normalise: normalise, tokens: tokens, parseNumber: parseNumber,
    numbersIn: numbersIn, sameWord: sameWord, hasRun: hasRun
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.MARKING = api;
})();
