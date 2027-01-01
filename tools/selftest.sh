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
# The page is opened with ?show: the answers view, where the answer checks live.
# The test includes real iframes for the requested widths; headless Chrome itself
# clamps outer windows below 500px, so only the 1280px outer run is meaningful.
for wh in 1280:900; do
  w=${wh%%:*}; h=${wh##*:}
  echo "=== width $w x $h"
  "$CHROME" --headless --disable-gpu --no-sandbox --hide-scrollbars --virtual-time-budget=4000 \
    --allow-file-access-from-files --window-size=$w,$h --dump-dom "file://$(pwd)/.selftest.html?show" 2>/dev/null > tools/.dump.html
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
# The same checks for a reader with JavaScript disabled: the page's own scripts are
# stripped, so what the test measures is the HTML and the CSS alone.
python3 - <<'PY'
import re
html = open('index.html', encoding='utf-8').read()
html = re.sub(r'<script\b[^>]*>.*?</script>', '', html, flags=re.S | re.I)
html = re.sub(r'<script\b[^>]*/>', '', html, flags=re.I)
open('.nojs-page.html', 'w', encoding='utf-8').write(html)
js = open('tools/nojs-selftest.js', encoding='utf-8').read()
open('.nojs-selftest.html', 'w', encoding='utf-8').write(html.replace('</body>', '<script>' + js + '</script></body>'))
PY
for wh in 1280:900; do
  w=${wh%%:*}; h=${wh##*:}
  echo "=== no JavaScript, width $w x $h"
  "$CHROME" --headless --disable-gpu --no-sandbox --hide-scrollbars --virtual-time-budget=4000 \
    --allow-file-access-from-files --window-size=$w,$h --dump-dom "file://$(pwd)/.nojs-selftest.html" 2>/dev/null > tools/.dump.html
  python3 - "$w" <<'PY' || fail=1
import re, sys, html
s = open('tools/.dump.html', encoding='utf-8').read()
m = re.search(r'<pre id="selftest-results">(.*?)</pre>', s, re.S)
text = html.unescape(re.sub(r'<[^>]+>', '', m.group(1))) if m else ''
print(text or 'NO RESULTS')
bad = [l for l in text.splitlines() if l.startswith(('FAIL', 'ERROR'))]
print('no-JS width %s: %d checks, %d failed' % (sys.argv[1], len(text.splitlines()), len(bad)))
sys.exit(1 if (bad or not text) else 0)
PY
done
rm -f .nojs-selftest.html .nojs-page.html
exit $fail
