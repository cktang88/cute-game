#!/bin/sh
# Writes fonts.css: the two lettering cuts the loading screen needs before any file of the game has come.
# Needs: pip install fonttools brotli. Run from the root of the repository.
set -e
N=node_modules/@fontsource D=$(mktemp -d)
pyftsubset $N/dela-gothic-one/files/dela-gothic-one-latin-400-normal.woff2 --text='Mosswick ABCDEFGHIJKLMNOPQRSTUVWXYZ' --flavor=woff2 --output-file=$D/d.woff2
pyftsubset $N/alegreya-sans/files/alegreya-sans-latin-500-normal.woff2 --text=" !,-.0123456789:?ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz’'" --flavor=woff2 --layout-features=kern --output-file=$D/a.woff2
for f in d:LoadTitle a:LoadText; do printf '@font-face{font-family:%s;src:url(data:font/woff2;base64,%s) format("woff2")}\n' "${f#*:}" "$(base64 -w0 $D/${f%:*}.woff2)"; done > src/load/fonts.css
