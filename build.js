#!/usr/bin/env node
// Renders index.html from templates/shell.html and a quiz data file.
// A new quiz is a data swap: add quizzes/<slug>.js, then `node build.js <slug> [outFile] [assetBase]`.
// e.g. `node build.js halloween halloween/index.html ../` puts a second quiz in its own folder.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const slug = process.argv[2] || 'nye-2026';
const outFile = process.argv[3] || 'index.html';
const base = process.argv[4] || '';
const root = __dirname;
const dataFile = path.join(root, 'quizzes', slug + '.js');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(dataFile, 'utf8'), sandbox);
const Q = sandbox.window.QUIZ;

const words = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const numberWord = (n) => words[n] || String(n);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const totalQ = Q.rounds.reduce((n, r) => n + r.questions.length, 0);
const facts = [
  totalQ + ' questions',
  Q.tiebreaks.length + ' tie-breakers',
  Q.spares.length + ' spares'
].join(' · ');

const navItems = Q.rounds.map((r) => ({ id: r.id, n: r.n, short: r.short || r.title, full: 'Round ' + r.n + ': ' + r.title }))
  .concat([{ id: 'tiebreaks', n: 'T', short: 'Tie-breaks', full: 'Tie-breakers' }, { id: 'spares', n: 'S', short: 'Spares', full: 'Spare questions' }]);
const chips = navItems.map((c) =>
  `    <li><a class="chip" href="#${c.id}" data-chip="${c.id}" aria-label="${esc(c.full)}"><span class="chip-n" aria-hidden="true">${c.n}</span><span class="chip-t" aria-hidden="true">${esc(c.short)}</span></a></li>`
).join('\n');

function question(q, label) {
  const num = label !== undefined ? label : q.n;
  const qid = q.id ? ` data-q="${q.id}"` : '';
  return `      <li${qid}>
        <details class="q">
          <summary>
            <span class="qn" aria-hidden="true">${num}</span>
            <span class="qt">${esc(q.q)}</span>
            <span class="chev" aria-hidden="true"></span>
          </summary>
          <div class="a"><p>${esc(q.a)}</p></div>
        </details>
      </li>`;
}

const rounds = Q.rounds.map((r) => {
  const next = Q.rounds[r.n] ? Q.rounds[r.n] : null;
  const nextLink = next
    ? `      <a class="next" href="#${next.id}"><span>Next: round ${next.n}, ${esc(next.title)}</span><span aria-hidden="true">→</span></a>`
    : `      <a class="next" href="#tiebreaks"><span>Next: tie-breakers</span><span aria-hidden="true">→</span></a>`;
  return `    <section class="round" id="${r.id}" aria-labelledby="${r.id}-h">
      <div class="round-head">
        <p class="kicker">Round ${r.n} of ${Q.rounds.length}</p>
        <h2 id="${r.id}-h">${esc(r.title)}</h2>
        <button type="button" class="reveal-round" data-reveal="${r.id}" aria-expanded="false"><span class="rl">Reveal all ${numberWord(r.questions.length)}</span><span class="rl-ghost" aria-hidden="true">Hide all ${numberWord(r.questions.length)}</span></button>
      </div>
      <ol class="qs">
${r.questions.map((q) => question(q)).join('\n')}
      </ol>
${nextLink}
    </section>`;
}).join('\n\n');

const tiebreaks = `    <section class="round" id="tiebreaks" aria-labelledby="tiebreaks-h">
      <div class="round-head">
        <p class="kicker">Only if teams are level</p>
        <h2 id="tiebreaks-h">Tie-breakers</h2>
        <button type="button" class="reveal-round" data-reveal="tiebreaks" aria-expanded="false"><span class="rl">Reveal all three</span><span class="rl-ghost" aria-hidden="true">Hide all three</span></button>
      </div>
      <ol class="qs">
${Q.tiebreaks.map((t) => question(t, t.id.toUpperCase())).join('\n')}
      </ol>
    </section>`;

const spares = `    <section class="round" id="spares" aria-labelledby="spares-h">
      <div class="round-head">
        <p class="kicker">In reserve</p>
        <h2 id="spares-h">Spares</h2>
        <button type="button" class="reveal-round" data-reveal="spares" aria-expanded="false"><span class="rl">Reveal all seven</span><span class="rl-ghost" aria-hidden="true">Hide all seven</span></button>
      </div>
      <ol class="qs">
${Q.spares.map((s) => question(s, s.id.toUpperCase())).join('\n')}
      </ol>
    </section>`;

const body = [rounds, tiebreaks, spares].join('\n\n');

let html = fs.readFileSync(path.join(root, 'templates', 'shell.html'), 'utf8');
const map = {
  '{{title}}': esc(Q.title),
  '{{year}}': esc(Q.year),
  '{{description}}': esc('A quiz for New Year. Contact Nick for the answers.'),
  '{{intro}}': esc(Q.intro),
  '{{facts}}': esc(facts),
  '{{chips}}': chips,
  '{{body}}': body,
  '{{sheetUrl}}': Q.sheet.url,
  '{{sheetLabel}}': esc(Q.sheet.label),
  '{{slug}}': slug,
  '{{base}}': base,
  '{{site}}': Q.site || '',
  '{{headline}}': esc(Q.headline || Q.eyebrow || Q.title)
};
for (const [k, v] of Object.entries(map)) html = html.split(k).join(v);
const outPath = path.join(root, outFile);
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html);
console.log('built', outFile, html.length, 'bytes;', Q.rounds.length, 'rounds,', totalQ, 'questions');

/* The answer-check page: every question beside the answers that count, with a
   box that marks a typed answer the way the play view will. It is for Nick to
   read the rules, so it is unlisted and noindex, and it is built from the same
   data file, so it cannot drift from the quiz. */
const checkRows = Q.rounds.map((r) => r.questions.map((q) => {
  const codes = (list) => list.map((a) => '<code>' + esc(a) + '</code>').join(', ');
  const lines = [];
  if (q.kind === 'choice') {
    /* A pick, not a typed answer: the row shows the four options with the right
       one marked, and the line that explains it. */
    lines.push('Picked from: ' + q.choices.map((c, i) => (i === q.answer ? '<strong>' + esc(c) + '</strong>' : esc(c))).join(' · ') + '.');
    if (q.why) lines.push('Why: ' + esc(q.why));
  } else if (q.kind === 'number') lines.push('A number within ' + (q.percent ? q.percent + '%' : (q.tolerance || 0)) + ' of ' + q.number + '.');
  else if (q.all) lines.push('Must mention: ' + q.all.map((g) => g.join(' or ')).join('; ') + '.');
  else lines.push((q.keyword ? 'Counts anywhere in the answer: ' : 'Counts as the whole answer: ') + codes(q.accept || []) + '.');
  if (q.samples) lines.push('Counts: ' + codes(q.samples) + '.');
  if (q.rejects) lines.push('Does not count: ' + codes(q.rejects) + '.');
  if (q.veto) lines.push('Ruled out: ' + codes(q.veto) + '.');
  const rule = lines
    .map((line, i) => `<p class="ck-rule${i && /^(Does not count|Ruled out)/.test(line) ? ' ck-rule-no' : ''}">${line}</p>`)
    .join('');
  return `      <tr data-q="${q.id || ''}">
        <th scope="row"><span class="ck-round">R${r.n}</span> ${esc(q.q)}</th>
        <td><p class="ck-answer">${esc(q.a)}</p>${rule}</td>
        <td>${q.kind === 'choice'
          ? '<span class="ck-note">Picked in the quiz, not typed.</span>'
          : '<input type="text" class="ck-input" aria-label="Try an answer to round ' + r.n + ' question ' + q.n + '"><span class="ck-out" aria-live="polite"></span><span class="ck-why" aria-hidden="true"></span>'}</td>
      </tr>`;
}).join('\n')).join('\n');

const checkPage = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>What counts as right: ${esc(Q.title)}</title>
<meta name="robots" content="noindex">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="assets/styles.css">
</head>
<body class="check-page">
<main id="main">
  <h1>What counts as right</h1>
  <p class="check-lede">Every question, the answer that is read out, the answers that count and the answers that do not. Type in the box to try one: it marks exactly as the quiz page will. Nothing on this page is scored or stored.</p>
  <p class="check-lede">Marking ignores capitals, accents, punctuation and the little words (the, a, an), so &ldquo;the Blue Whale&rdquo; counts. Singular and plural are the same word. One letter out counts as that word from five letters up (&ldquo;Anopholes&rdquo;, &ldquo;Bulgeria&rdquo;), and a longer form of the word counts too (&ldquo;infected&rdquo; for &ldquo;infect&rdquo;). A different name, place or meaning never counts.</p>
  <table class="check-table">
    <thead><tr><th scope="col">Question</th><th scope="col">Answer and rule</th><th scope="col">Try it</th></tr></thead>
    <tbody>
${checkRows}
    </tbody>
  </table>
</main>
<script src="quizzes/${slug}.js"></script>
<script src="assets/marking.js"></script>
<script>
(function () {
  var Q = window.QUIZ, M = window.MARKING, byId = {};
  Q.rounds.forEach(function (r) { r.questions.forEach(function (q) { byId[q.id] = q; }); });
  Array.prototype.forEach.call(document.querySelectorAll('tr[data-q]'), function (row) {
    var q = byId[row.getAttribute('data-q')];
    var input = row.querySelector('.ck-input');
    var out = row.querySelector('.ck-out');
    var why = row.querySelector('.ck-why');
    if (!q || !input) return;
    input.addEventListener('input', function () {
      if (!input.value.trim()) { out.textContent = ''; out.className = 'ck-out'; if (why) why.textContent = ''; return; }
      var r = M.mark(q, input.value);
      out.textContent = r.ok ? 'counts' : 'does not count';
      out.className = 'ck-out ' + (r.ok ? 'is-right' : 'is-wrong');
      if (why) why.textContent = r.how;
    });
  });
})();
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(root, 'answers.html'), checkPage);
console.log('built answers.html', checkPage.length, 'bytes');
