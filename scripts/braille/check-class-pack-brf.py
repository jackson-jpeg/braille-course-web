#!/usr/bin/env python3
"""
Second route for the class pack's two BRF files (lib/class-pack.ts): liblouis writes each line of the class sheet as
North American Braille ASCII (en-us-brf.dis with en-ueb-g1.ctb for the grade 1 file, en-ueb-g2.ctb for the grade 2
file) and it must match the site's, character for character. Also checks each page: at most 40 cells a line, exactly
25 lines, CR LF, one form feed at the end.

Usage: npx tsx scripts/class-pack/dump-sheet.ts | python3 scripts/braille/check-class-pack-brf.py
Needs: python3-louis.
"""
import json, sys
import louis

TABLES = {"uncontracted": "en-ueb-g1.ctb", "contracted": "en-ueb-g2.ctb"}
data = json.load(sys.stdin)
bad = 0
checked = 0
for grade, table in TABLES.items():
    d = data[grade]
    print(f"{d['filename']}")
    for b in d["blocks"]:
        ref = louis.translateString(["en-us-brf.dis", table], b["print"]).upper()
        ok = ref == b["ascii"].upper()
        bad += not ok
        checked += 1
        print(("  ok   " if ok else "  DIFF ") + b["print"] + ("" if ok else f"\n       site    {b['ascii']}\n       liblouis {ref}"))
    brf = d["brf"]
    if not brf.endswith("\r\n\f"):
        bad += 1; print("  DIFF the file does not end with CR LF and a form feed")
    lines = brf[:-1].split("\r\n")[:-1]
    if len(lines) != 25:
        bad += 1; print(f"  DIFF {len(lines)} lines, not 25")
    for i, l in enumerate(lines, 1):
        if len(l) > 40:
            bad += 1; print(f"  DIFF line {i} is {len(l)} cells")
        if any(c not in " A1B'K2L@CIF/MSP\"E3H9O6R^DJG>NTQ,*5<-U8V.%[$+X!&;:4\\0Z7(_?W]#Y)=" for c in l):
            bad += 1; print(f"  DIFF line {i} has a character that is not braille ASCII")
print(f"{checked} lines checked in 2 files, {bad} problems")
sys.exit(1 if bad else 0)
