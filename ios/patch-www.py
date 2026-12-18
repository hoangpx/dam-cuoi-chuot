#!/usr/bin/env python3
"""iOS-only copy changes, applied to the bundled copy (ios/DamCuoiChuot/www) by sync-www.sh.
The web repo is never touched. Every edit must match exactly once, otherwise the script fails
so a later change in the web files cannot silently bring the old wording back."""
import sys, pathlib

root = pathlib.Path(sys.argv[1])

EDITS = {
    # chuong I: no placeholder cards for prints that are not ready, no "still being carved" sentence
    'js/ch1/game.js': [
        ("if (i >= C1_READY && i !== C1_TRY) {\n", "if (i >= C1_READY && i !== C1_TRY) { return;\n"),
        (" Các bức sau đang khắc ván.", ""),
        (" More prints are being carved.", ""),
    ],
    # chuong III: no "coming soon" card
    'js/ch3/state.js': [
        ("const C3_SOON = 1;", "const C3_SOON = 0;"),
    ],
    # chuong VIII: no "experimental" label
    'js/ch8/game.js': [
        ("lg('Chương VIII · thử nghiệm', 'Chapter VIII · experimental')", "lg('Chương VIII', 'Chapter VIII')"),
    ],
    # chuong XI: no "demo" wording (card text and progress label, in the stub and in the real chapter)
    'js/ch11/the.js': [
        (" (Bản thử)", ""),
        (" (Demo)", ""),
        ("lg('Bản thử', 'Demo')", "lg('Mới', 'New')"),
    ],
    'js/ch11/nongtrai.js': [
        (" (Bản thử)", ""),
        (" (Demo)", ""),
        ("lg('Bản thử', 'Demo')", "lg('Mới', 'New')"),
    ],
    # loading sheet
    'index.html': [
        ("<span>Đang khắc ván…</span>", "<span>Đang tải…</span>"),
    ],
    # no card for the adult game Đời in the iOS app
    'js/core/hub.js': [
        ("const DOI_CARD = true;", "const DOI_CARD = false;"),
    ],
}

bad = 0
for rel, edits in EDITS.items():
    p = root / rel
    s = p.read_text(encoding='utf-8')
    for old, new in edits:
        n = s.count(old)
        if n != 1:
            print(f'patch-www: {rel}: expected 1 match, found {n}: {old[:60]!r}', file=sys.stderr)
            bad += 1
            continue
        s = s.replace(old, new)
    p.write_text(s, encoding='utf-8')
sys.exit(1 if bad else 0)
