#!/usr/bin/env node
// Content and markup checks for the built page. No browser, no dependencies.
// Run: node tools/checks.js   (exits 1 on any failure)
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const html = read('index.html');
const css = read('assets/styles.css');
const js = read('assets/app.js');

let failures = 0;
let passes = 0;
function ok(name, pass, detail) {
  if (pass) passes++; else failures++;
  console.log((pass ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + detail : ''));
}

// --- the data file ---
const slug = process.env.QUIZ_SLUG || 'nye-2026';
const sandbox = { window: {} };
vm.runInNewContext(read('quizzes/' + slug + '.js'), sandbox);
const Q = sandbox.window.QUIZ;

ok('quiz data loads', !!Q && Array.isArray(Q.rounds) && Q.rounds.length > 0, slug);
ok('eight rounds', Q.rounds.length === 8, Q.rounds.length + ' rounds');

const questions = Q.rounds.reduce((n, r) => n + r.questions.length, 0);
ok('five questions a round', Q.rounds.every((r) => r.questions.length === 5), 'counts ' + Q.rounds.map((r) => r.questions.length).join(','));
ok('40 questions', questions === 40, questions + ' questions');
ok('three tie-breakers', Q.tiebreaks.length === 3, Q.tiebreaks.length + ' tie-breakers');
ok('seven spares', Q.spares.length === 7, Q.spares.length + ' spares');

const all = []
  .concat(...Q.rounds.map((r) => r.questions))
  .concat(Q.tiebreaks, Q.spares);
ok('every question has an answer', all.every((q) => q.a && String(q.a).trim().length > 0), all.filter((q) => !q.a).length + ' without an answer');
ok('every round has a title and no subheading', Q.rounds.every((r) => r.title && !r.blurb), Q.rounds.filter((r) => !r.title || r.blurb).length + ' incomplete or with subheadings');
ok('no next-year predictions', !Q.predictions && !/class="side"|predictions/.test(html), 'none in data or page');
ok('no question repeats', new Set(all.map((q) => String(q.q).trim().toLowerCase())).size === all.length, all.length + ' items');
ok('answer sheet link set', !!(Q.sheet && /^https:\/\//.test(Q.sheet.url || '')), Q.sheet ? Q.sheet.url : 'missing');

// --- house style: British units, ordinals as numerals ---
// Nick's rules: a British audience gets miles, feet and pounds, never metric;
// ordinals are written 1st, 2nd, 3rd, never as words.
const copy = [Q.title, Q.eyebrow, Q.intro, Q.sheet && Q.sheet.label]
  .concat(...Q.rounds.map((r) => [r.title].concat(...r.questions.map((q) => [q.q, q.a]))))
  .concat(...Q.tiebreaks.map((t) => [t.q, t.a]), ...Q.spares.map((t) => [t.q, t.a]))
  .filter(Boolean);

const metric = /\b(kilometre|kilometer|kilometres|kilometers|km|metre|meter|metres|meters|centimetre|centimetres|cm|kilogram|kilograms|kg|gram|grams|hectare|hectares|litre|litres|celsius)\b|km\/h|°C/i;
const ordinalWords = /\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|eighteenth|nineteenth|twentieth)\b/i;
// Dates and positions take the suffix too: 1st January, never 1 January.
const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December';
const bareDate = new RegExp('\\b\\d{1,2} (?=(?:' + MONTHS + ')\\b)');
const metricHits = copy.filter((t) => metric.test(t));
const ordinalHits = copy.filter((t) => ordinalWords.test(t));
const dateHits = copy.filter((t) => bareDate.test(t));
ok('no metric units in the copy', metricHits.length === 0, metricHits.join(' | ') || 'miles, feet, pounds only');
ok('ordinals written as 1st, 2nd, 3rd', ordinalHits.length === 0, ordinalHits.join(' | ') || 'no ordinal words');
ok('dates written as 1st January', dateHits.length === 0, dateHits.join(' | ') || 'every date carries its suffix');

// --- the built page ---
const details = (html.match(/<details class="q"/g) || []).length;
const expected = questions + Q.tiebreaks.length + Q.spares.length;
ok('built page has every question', details === expected, details + ' details of ' + expected);
ok('ten revealable sections', (html.match(/class="reveal-round"/g) || []).length === 10, (html.match(/class="reveal-round"/g) || []).length + ' reveal buttons');
ok('answers are hidden until revealed', !/<details class="q"[^>]*\sopen/.test(html), 'no open attribute on load');
ok('no round subheadings are rendered', !/class="blurb"/.test(html), 'none');

const ids = (html.match(/\sid="([^"]+)"/g) || []).map((s) => s.slice(5, -1));
ok('ids are unique', new Set(ids).size === ids.length, ids.length + ' ids');
ok('every chip points at a section', (html.match(/class="chip"/g) || []).length === (html.match(/<section[^>]*class="round"[^>]*id="r\d+"/g) || []).length + 2, 'chips vs rounds + tie-breaks + spares');

ok('noindex present', /<meta name="robots" content="noindex"/.test(html));
ok('share card is absolute', /<meta property="og:image" content="https:\/\/[^"]+"/.test(html));
ok('share card file exists', fs.existsSync(path.join(root, 'og.png')), 'og.png');
// The card is drawn by hand in tools/og.html, so its counts are checked against the
// data here: a content change that adds a round cannot leave a stale share card.
const ogHtml = fs.readFileSync(path.join(root, 'tools', 'og.html'), 'utf8');
const ogNumbers = ogHtml.match(/(\d+)\s+rounds\s+·\s+(\d+)\s+questions/i);
const ogExtras = ogHtml.match(/(\d+)\s+tie-breakers\s+·\s+(\d+)\s+spares/i);
ok('share card counts match the quiz',
  !!ogNumbers && !!ogExtras &&
  Number(ogNumbers[1]) === Q.rounds.length && Number(ogNumbers[2]) === questions &&
  Number(ogExtras[1]) === Q.tiebreaks.length && Number(ogExtras[2]) === Q.spares.length,
  ogNumbers && ogExtras
    ? ogNumbers[0] + ' / ' + ogExtras[0] + ' vs ' + Q.rounds.length + ' rounds, ' + questions + ' questions, ' + Q.tiebreaks.length + ' tie-breakers, ' + Q.spares.length + ' spares'
    : 'counts not found in tools/og.html');

const icons = ['favicon.svg', 'favicon-32.png', 'apple-touch-icon.png'];
ok('icons exist and are referenced', icons.every((f) => fs.existsSync(path.join(root, f)) && html.includes(f)), icons.join(', '));
ok('no counts in the page or link metadata',
  !/\d+\s*(questions|rounds|tie-breakers|spares)/i.test(
    (html.match(/<meta name="description"[^>]*>/) || [''])[0] +
    (html.match(/<meta property="og:description"[^>]*>/) || [''])[0] +
    (html.match(/<p class="facts"/) || [''])[0]),
  'description and og:description carry no totals');
ok('maker mark sits in the masthead', /<header class="masthead">[\s\S]{0,900}class="quiz-mark"[\s\S]{0,400}nick-128\.jpg/.test(html), "masthead mark is Nick's photo");
ok('one combined title in the masthead',
  /<h1 class="title">New Year's Quiz <span class="title-year">2026<\/span><\/h1>/.test(html) && !/class="eyebrow"/.test(html),
  'the title carries the season, the quiz and the year; no separate eyebrow');
const markBlock = (html.match(/<a class="quiz-mark"[\s\S]*?<\/a>/) || [''])[0];
ok('answers are off by default', /<html[^>]*data-view="questions"/.test(html), 'the homepage shows the questions, not the answers');
ok('?show brings the answers back',
  /=== '=show'/.test(html) && /=== 'show'/.test(html) && /mode\|view\)=show/.test(html) && /removeAttribute\('data-view'\)/.test(html),
  '?show, ?=show, ?mode=show and ?view=show; every other URL keeps the default');
ok('the default view hides the answers before the script runs',
  /html\[data-view="questions"\] \.a/.test(css) && /html\[data-view="questions"\] \.reveal-round/.test(css) && /html\[data-view="questions"\] \.sheet/.test(css) && /html\[data-view="questions"\] \.next/.test(css),
  'answers, chevrons, reveal buttons, the sheet link and the between-rounds cards, with or without JavaScript');
ok('the default view takes the answers out of the page',
  /getAttribute\('data-view'\) === 'questions'/.test(js) && /replaceChild/.test(js),
  'app.js swaps each question for a plain line, so no tap can reach an answer');
ok('the default view says where the answers are',
  /<a class="sf-mail" href="mailto:hello@websitesbynick\.co\.uk">Feel free to contact me for the answers!<\/a>/.test(html) &&
  /<a class="quiz-mark"[\s\S]*?<svg class="sf-arrow" viewBox="0 0 107 48"[\s\S]*?class="sf-arrow-head"/.test(html) &&
  /\.quiz-mark \.sf-arrow \{[^}]*top: calc\(100% \+ 4px\)[^}]*transform: translateX\(-96px\)/.test(css) &&
  /\.sf-brief \.sf-arrow \{[^}]*position: absolute/.test(css) &&
  !/No answers on this page/.test(html) && !/Questions only\./.test(html) && !/hello@/.test(html.replace(/href="mailto:[^"]*"/g, '')),
  'the exact contact line is a mailto; the static arrow is anchored to the maker mark and JS can draw it from the contact line');
ok('phone line wraps below 470px and the arrow anchors to its last line',
  /@media \(max-width: 469px\)[\s\S]*?max-width: max\(175px, calc\(100% - 170px\)\)/.test(css) &&
  /range\.selectNodeContents\(brief\.querySelector\('\.sf-mail'\)\)/.test(js) &&
  /var left = \(lines\.length \? lines\[lines\.length - 1\]\.right : b\.right\) \+ 4/.test(js) &&
  /MAX_ARROW_W = 96/.test(js),
  'the 469px wrap and final-line start keep the 96px tail geometry');
ok('maker mark names Nick and links to his site',
  /href="https:\/\/websitesbynick\.co\.uk"/.test(markBlock) && /Made by\s*<b>Nick<\/b>/.test(markBlock) && /aria-label="Made by Nick/.test(markBlock),
  markBlock ? 'one link, names Nick, labelled' : 'mark not found');

// Nothing is fetched from another origin: no external scripts, styles, images or fonts.
const assetRefs = (html.match(/(?:src|href)="([^"]+)"/g) || []).map((s) => s.replace(/^(?:src|href)="/, '').replace(/"$/, ''));
// Content links (the answer sheet, the credit) may point elsewhere; nothing is loaded from them.
const resourceRefs = (html.match(/(?:src|href)="([^"]+)"/g) || [])
  .filter((m) => /^(?:src="|<link[^>]*rel="(?:stylesheet|icon|apple-touch-icon|preload))/.test(m))
  .map((m) => m.replace(/^[^"]*"/, '').replace(/"$/, ''));
const external = resourceRefs.filter((u) => /^https?:\/\//.test(u));
ok('no external assets', external.length === 0, external.join(', ') || 'all local');
ok('no external fonts', !/@import|fonts\.googleapis|fonts\.gstatic/.test(css), 'none');

// The rendered page is scanned too, so template copy (headings, footer, labels)
// cannot slip past rules the data file is held to.
const pageText = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ');
const pageOrdinal = pageText.match(ordinalWords);
const pageDate = pageText.match(bareDate);
const pageMetric = pageText.match(metric);
ok('page copy has no ordinal words', !pageOrdinal, pageOrdinal ? pageOrdinal[0] : 'clean');
ok('page copy has no bare date numbers', !pageDate, pageDate ? pageDate[0] : 'clean');
ok('page copy has no metric units', !pageMetric, pageMetric ? pageMetric[0] : 'clean');

// Wording that should never reach a live page.
const placeholder = /lorem ipsum|\bTODO\b|\bFIXME\b|\bplaceholder\b|example\.com|coming soon/i;
ok('no placeholder wording', !placeholder.test(html), 'clean');

// Behaviour hooks the self-test relies on.
ok('scroll offset uses the sticky height', /scroll-margin-top:\s*var\(--bar-h\)/.test(css), 'var(--bar-h)');
ok('dark by default', /color-scheme:\s*dark|--bg:\s*#0/.test(css), 'dark palette');
ok('reveal buttons wired', js.includes('reveal-round'), 'app.js');
ok('chip spy wired', js.includes('aria-current'), 'app.js');

// --- marking: every accepted answer counts, every rejected one does not ---
// The rules live in assets/marking.js, so they are tested here rather than in the
// browser: one run covers all forty questions and every case in the data file.
const M = require('../assets/marking.js');
const scored = [].concat(...Q.rounds.map((r) => r.questions));
const byId = {};
scored.forEach((q) => { byId[q.id] = q; });

const noCounts = [];
const badAccept = [];
const badReject = [];
const noRejects = [];
scored.forEach((q) => {
  if (q.kind === 'choice') return; // a pick is not a typed answer: checked below
  const counts = [].concat(q.accept || [], q.samples || []);
  if (!counts.length) noCounts.push(q.id);
  counts.forEach((s) => { if (!M.mark(q, s).ok) badAccept.push(q.id + ' ' + JSON.stringify(s)); });
  (q.rejects || []).forEach((s) => { if (M.mark(q, s).ok) badReject.push(q.id + ' ' + JSON.stringify(s)); });
  if ((q.rejects || []).length < 2) noRejects.push(q.id);
});
ok('every scored question says what counts', noCounts.length === 0, noCounts.join(', ') || scored.length + ' questions');
ok('every accepted answer counts', badAccept.length === 0, badAccept.join(' | ') || 'all of them');
ok('every rejected answer is turned away', badReject.length === 0, badReject.join(' | ') || 'all of them');
ok('every scored question names at least two answers that must not count', noRejects.length === 0, noRejects.join(', ') || scored.length + ' questions');

// The forgiveness the marking is for: how an answer is written changes nothing,
// what it says changes everything. [question, typed, should count]
const cases = {
  'capitals, accents, articles and punctuation are ignored': [
    ['r5q2', 'Mary-Ann Evans', true],
    ['r4q1', 'the Blue Whale', true],
  ],
  'singular and plural are the same word': [
    ['r4q1', 'blue whales', true],
    ['r4q4', 'wandering albatrosses', true],
    ['r7q5', 'Turkish liras', true]
  ],
  'a spelling slip still counts': [
    ['r1q1', 'Bulgeria', true],
    ['r7q4', 'Galatasary', true],
    ['r5q1', 'Agatha Christy', true],
    ['r8q1', 'Sri Jayawardenapura Kotte', true]
  ],
  'short forms, first names and surnames count': [
    ['r1q2', 'Artemis 2', true],
    ['r1q2', 'Artemis two', true],
    ['r1q4', 'Burnham', true],
    ['r3q3', 'Fleming', true],
    ['r5q2', 'Evans', true],
    ['r7q5', 'TRY', true]
  ],
  'numbers written as words or digits count': [
    ['r4q2', 'Three hearts', true],
    ['r4q2', '3', true],
    ['r8q4', 'in 1996', true],
    ['r4q2', '3 hearts', true],
  ],
  'two different numbers are not an answer': [
    ['r4q2', 'three or four', false],
    ['r4q2', '2 or 3', false],
    ['r8q4', '1996 or 1997', false],
    ['r8q4', '1996, or 1997', false],
    ['r8q4', '1996, or 1997', false]
  ],
  'an idiom counts in any wording of its meaning': [
    ['r6q1', 'it costs an arm and a leg', true],
    ['r6q1', 'very expensive', true],
    ['r6q1', 'cost the eyes out of your head', true],
    ['r6q2', 'feeling a bit down', true],
    ['r6q2', 'he has the blues', true],
    ['r6q3', "he didn't turn up", true],
    ['r6q3', 'he stood me up', true],
    ['r6q4', 'he passed out', true],
    ['r6q4', 'lost consciousness', true],
    ['r6q5', 'call a spade a spade', true],
    ['r6q5', 'tell it like it is', true],
    ['r6q5', 'call a cat a cat', true]
  ],
  'a wrong name, number or meaning never counts': [
    ['r1q3', 'Argentina', false],
    ['r2q1', 'Austria', false],
    ['r4q1', 'sperm whale', false],
    ['r7q2', 'crescent and star on green', false],
    ['r5q2', 'George Eliot', false],
    ['r6q1', 'cheap', false],
    ['r6q2', 'happy', false],
    ['r6q3', 'arrive late', false],
    ['r6q4', 'eat apples', false],
    ['r6q5', 'talk about cats', false],
    ['r4q2', 'four', false],
    ['r3q4', 'how fast it spreads', false]
  ]
};
Object.keys(cases).forEach((name) => {
  const wrong = cases[name].filter(([id, typed, want]) => {
    const q = byId[id];
    if (!q) return true;
    return M.mark(q, typed).ok !== want;
  });
  ok(name, wrong.length === 0, wrong.length ? wrong.map(([id, typed]) => id + ' ' + JSON.stringify(typed)).join(' | ') : cases[name].length + ' cases');
});

// An answer that negates says the opposite, so it counts only where the accepted
// phrase negates too ("he didn't turn up" for poser un lapin). Checked on all forty.
const NEG = ['not', 'never'];
const negFail = [];
const negKept = [];
scored.forEach((q) => {
  const plain = (q.accept || []).concat(q.samples || [])
    .filter((a) => !/\b(not|never|no|none|nothing|nobody)\b/.test(String(a).toLowerCase()))[0];
  if (!plain) return;
  NEG.forEach((word) => {
    if (M.mark(q, word + ' ' + plain).ok) negFail.push(q.id + ' ' + word + ' ' + plain);
  });
  if (!M.mark(q, plain).ok) negKept.push(q.id + ' ' + plain);
});
ok('a negated answer never counts', negFail.length === 0, negFail.slice(0, 5).join(' | ') || 'all forty questions');
ok('the plain answer still counts', negKept.length === 0, negKept.join(' | ') || 'all forty questions');
ok('a negation only reaches its own clause',
  M.mark(byId.r1q3, 'Not Argentina, Spain').ok && M.mark(byId.r1q3, 'Spain, not Argentina').ok &&
  !M.mark(byId.r1q3, 'not Spain').ok && !M.mark(byId.r1q3, "it isn't Spain").ok &&
  !M.mark(byId.r1q3, 'Spain is not the winner').ok,
  'Not Argentina, Spain counts; not Spain does not');
ok('a negation in the other clause does not spoil a good answer',
  M.mark(byId.r6q1, 'Not expensive, it costs a fortune').ok && M.mark(byId.r6q2, 'Not happy, he is depressed').ok &&
  !M.mark(byId.r6q1, 'not expensive').ok,
  'the clause that answers still counts');
const NUMQ = { kind: 'number', number: 6000, tolerance: 0, percent: 5 };
ok('a number question takes one number, not two',
  M.mark(NUMQ, '6,000 and 60,000').ok === false &&
  M.mark(NUMQ, '600, 6,000 or 60,000').ok === false &&
  M.mark(NUMQ, '6,000').ok && M.mark(NUMQ, '6,000, i.e. 6000').ok,
  'the options echoed back do not count; the one number does');
const numberQs = scored.concat(Q.tiebreaks || []).filter((q) => q.kind === 'number');
const printedRefused = numberQs.filter((q) => !M.mark(q, q.a).ok);
ok('every number question accepts its own printed answer', printedRefused.length === 0,
  printedRefused.map((q) => q.id + ' ' + JSON.stringify(q.a) + ' ' + M.mark(q, q.a).how).join(' | ') || numberQs.map((q) => q.id).join(', '));
ok('the number questions are the only place two numbers matter',
  numberQs.map((q) => q.id).join(',') === 'r4q2,r8q4,t1,t2,t3',
  numberQs.map((q) => q.id).join(','));
const t3 = (Q.tiebreaks || []).find((q) => q.id === 't3');
ok('a decimal point survives into the number',
  !!t3 && M.mark(t3, '19.8 million').ok && M.mark(t3, '19,800,000').ok && !M.mark(t3, '19 8 million').ok,
  t3 ? M.mark(t3, '19.8 million').how : 'no t3');
ok('a number counts unless the clause it sits in negates it',
  M.mark(NUMQ, '6,000, not 600').ok && !M.mark(NUMQ, 'not 6000').ok,
  '6,000, not 600 yes; not 6,000 no');
const choiceQs = scored.filter((q) => q.kind === 'choice');
const choiceFaults = choiceQs.filter((q) => {
  if (!Array.isArray(q.choices) || q.choices.length < 2) return true;
  if (typeof q.answer !== 'number' || q.answer < 0 || q.answer >= q.choices.length) return true;
  if (!q.why || !q.a) return true;
  if (!M.mark(q, q.answer).ok) return true;
  return q.choices.some((c, i) => i !== q.answer && M.mark(q, i).ok);
});
ok('every choice question has options, one right answer and a reason', choiceFaults.length === 0,
  choiceFaults.map((q) => q.id).join(', ') || choiceQs.length + ' questions');
ok('a choice question refuses an option it does not have',
  choiceQs.length > 0 && !M.mark(choiceQs[0], -1).ok && !M.mark(choiceQs[0], 9).ok && !M.mark(choiceQs[0], 'x').ok,
  choiceQs.length ? M.mark(choiceQs[0], 9).how : 'no choice questions');
ok('a choice question is answered by its position, not its words',
  choiceQs.length > 0 && M.mark(choiceQs[0], choiceQs[0].answer).ok && !M.mark(choiceQs[0], String(choiceQs[0].choices[choiceQs[0].answer])).ok,
  choiceQs.length ? choiceQs[0].id : 'no choice questions');
ok('an answer that negates counts where the phrase negates',
  M.mark(byId.r6q3, "he didn't turn up").ok && M.mark(byId.r6q3, 'did not turn up').ok &&
  !M.mark(byId.r6q1, 'not expensive').ok,
  'not turn up yes, not expensive no');
ok('two slips in one word do not count',
  !M.mark(byId.r4q1, 'balaneptera musculus').ok && M.mark(byId.r4q1, 'balaenopterx musculus').ok,
  'one edit counts, two do not');
ok('a sentence that names the winner the wrong way round does not count',
  !M.mark(byId.r1q3, 'Argentina beat Spain 1-0').ok && M.mark(byId.r1q3, 'Spain beat Argentina 1-0').ok,
  'veto on "argentina beat"');

// Nick reads the check page to see the rules, so it has to carry them.
const answers = read('answers.html');
const rejectLines = (answers.match(/Does not count:/g) || []).length;
ok('the check page shows what does not count', rejectLines === scored.filter((q) => q.rejects).length, rejectLines + ' of ' + scored.length + ' questions');
const typedQs = scored.filter((q) => q.kind !== 'choice');
ok('the check page shows what counts', (answers.match(/Counts: |Must mention: |Counts anywhere in the answer: /g) || []).length >= typedQs.length, typedQs.length + ' typed questions');
const pickLines = (answers.match(/Picked from:/g) || []).length;
ok('the check page lists the options for a picked question', pickLines === choiceQs.length, pickLines + ' of ' + choiceQs.length);
ok('the check page says how the marking forgives spelling', /One letter out counts as that word/.test(answers), 'explained at the top');

console.log('\n' + passes + ' passed, ' + failures + ' failed');
process.exit(failures ? 1 : 0);
