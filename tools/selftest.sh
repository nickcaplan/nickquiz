#!/bin/sh
# Builds a throwaway copy of the page with the self-test appended and runs it in headless Chrome.
# Exits non-zero if any check fails, so CI fails with it.
set -e
cd "$(dirname "$0")/.."
CHROME="${CHROME:-google-chrome}"
fail=0
python3 - <<'PY'
html = open('index.html', encoding='utf-8').read()
js = open('tools/selftest.js', encoding='utf-8').read()
html = html.replace('</body>', '<script>' + js + '</script></body>')
open('.selftest.html', 'w', encoding='utf-8').write(html)
PY
for w in 390 1280; do
  echo "=== width $w"
  "$CHROME" --headless --disable-gpu --no-sandbox --hide-scrollbars --virtual-time-budget=4000 \
    --window-size=$w,900 --dump-dom "file://$(pwd)/.selftest.html" 2>/dev/null > tools/.dump.html
  python3 - "$w" <<'PY' || fail=1
import re, sys, html
s = open('tools/.dump.html', encoding='utf-8').read()
m = re.search(r'<pre id="selftest-results">(.*?)</pre>', s, re.S)
text = html.unescape(re.sub(r'<[^>]+>', '', m.group(1))) if m else ''
print(text or 'NO RESULTS')
bad = [l for l in text.splitlines() if l.startswith(('FAIL', 'ERROR'))]
print('width %s: %d checks, %d failed' % (sys.argv[1], len(text.splitlines()), len(bad)))
sys.exit(1 if (bad or not text) else 0)
PY
done
rm -f .selftest.html
exit $fail
