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
  return `      <li>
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
        <p class="blurb">${esc(r.blurb)}</p>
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
        <p class="blurb">Use in order. Closest answer wins.</p>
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
        <p class="blurb">In reserve, in case a question has to be thrown out.</p>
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
  '{{description}}': esc(Q.rounds.length + ' rounds and ' + totalQ + ' questions, plus tie-breakers and spares. Tap a question to reveal the answer.'),
  '{{intro}}': esc(Q.intro),
  '{{facts}}': esc(facts),
  '{{chips}}': chips,
  '{{body}}': body,
  '{{sheetUrl}}': Q.sheet.url,
  '{{sheetLabel}}': esc(Q.sheet.label),
  '{{slug}}': slug,
  '{{base}}': base,
  '{{site}}': Q.site || '',
  '{{eyebrow}}': esc(Q.eyebrow || Q.title + ' ' + Q.year)
};
for (const [k, v] of Object.entries(map)) html = html.split(k).join(v);
const outPath = path.join(root, outFile);
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html);
console.log('built', outFile, html.length, 'bytes;', Q.rounds.length, 'rounds,', totalQ, 'questions');
