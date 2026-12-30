#!/bin/sh
# Builds a throwaway copy of the page with the self-test appended and runs it in headless Chrome.
set -e
cd "$(dirname "$0")/.."
python3 - <<'PY'
html = open('index.html', encoding='utf-8').read()
js = open('tools/selftest.js', encoding='utf-8').read()
html = html.replace('</body>', '<script>' + js + '</script></body>')
open('.selftest.html', 'w', encoding='utf-8').write(html)
PY
for w in 390 1280; do
  echo "=== width $w"
  google-chrome --headless --disable-gpu --hide-scrollbars --virtual-time-budget=4000 \
    --window-size=$w,900 --dump-dom "file://$(pwd)/.selftest.html" 2>/dev/null > tools/.dump.html
  python3 - <<'PY'
import re, html
s = open('tools/.dump.html', encoding='utf-8').read()
m = re.search(r'<pre id="selftest-results">(.*?)</pre>', s, re.S)
print(html.unescape(re.sub(r'<[^>]+>', '', m.group(1))) if m else 'NO RESULTS')
PY
done
rm -f .selftest.html
