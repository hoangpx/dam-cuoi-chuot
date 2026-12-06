#!/bin/sh
# Copies the web game into the app bundle folder (ios/DamCuoiChuot/www). Run before every build.
# Only what the game loads at run time goes in: no tools, docs, servers, tests or the service worker.
set -eu
HERE="$(cd "$(dirname "$0")" && pwd)"
SRC="$(cd "$HERE/.." && pwd)"
DST="$HERE/DamCuoiChuot/www"
rm -rf "$DST"
mkdir -p "$DST"
cd "$SRC"
cp index.html offline.json privacy.html kinh-te.html "$DST/"
for d in css js img audio fonts v1 lang-vu-dai-moi; do
  [ -d "$d" ] && rsync -a --exclude '.DS_Store' --exclude '*.md' --exclude '_*.html' "$d/" "$DST/$d/"
done
# the app ships the game as it is; never fetch code from a server after install
rm -rf "$DST/js/parked"
# iOS-only copy changes (no placeholder / trial wording); fails loudly if the web files changed under it
python3 "$HERE/patch-www.py" "$DST"
du -sh "$DST" | awk '{print "www bundle: " $1}'
