#!/bin/sh
# Runs the play-view self-test in headless Chrome against the built page.
# The page is the default view, where a player answers and is marked.
set -e
cd "$(dirname "$0")/.."
CHROME="${CHROME:-google-chrome}"
python3 - <<'PY'
html = open('index.html', encoding='utf-8').read()
js = open('tools/playtest.js', encoding='utf-8').read()
html = html.replace('</body>', '<script>' + js + '</script></body>')
open('.playtest.html', 'w', encoding='utf-8').write(html)
PY
"$CHROME" --headless --disable-gpu --no-sandbox --hide-scrollbars --virtual-time-budget=4000 \
  --allow-file-access-from-files --window-size=390,844 --dump-dom "file://$(pwd)/.playtest.html" 2>/dev/null > tools/.playdump.html
python3 - <<'PY'
import re, sys, html
s = open('tools/.playdump.html', encoding='utf-8').read()
m = re.search(r'<pre id="selftest-results">(.*?)</pre>', s, re.S)
text = html.unescape(re.sub(r'<[^>]+>', '', m.group(1))) if m else ''
print(text or 'NO RESULTS')
bad = [l for l in text.splitlines() if l.startswith(('FAIL', 'ERROR'))]
print('play: %d checks, %d failed' % (len(text.splitlines()), len(bad)))
sys.exit(1 if (bad or not text) else 0)
PY
rm -f .playtest.html
