#!/usr/bin/env python3
"""Makes res/font/yawn_sans.ttf: Yawn Sans as on the web (public/fonts), as Android can read it and with every Latin letter the
app's languages use (the web's file has Western Europe only). Cut down from Mona Sans 2.0 by GitHub, SIL OFL 1.1.

    uvx --from fonttools python android/font.py
"""
import copy
import pathlib
import urllib.request

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

SOURCE = 'https://raw.githubusercontent.com/github/mona-sans/v2.0/fonts/variable/MonaSans%5Bwdth%2Cwght%5D.ttf'
OUT = pathlib.Path(__file__).parent / 'app/src/main/res/font/yawn_sans.ttf'
DIGITS = 'zero one two three four five six seven eight nine'.split()
WIDTH = 604  # of a tabular digit, as in the web's file

font = instancer.instantiateVariableFont(TTFont(urllib.request.urlretrieve(SOURCE)[0]), {'wdth': 100, 'wght': (440, 440, 700)})
wanted = [c for c in font.getBestCmap() if 0x20 <= c < 0x250 or 0x300 <= c < 0x370 or 0x1E00 <= c < 0x1F00 or 0x2000 <= c < 0x2070 or c in (0x20AC, 0x2122, 0x2212)]
options = subset.Options()
options.layout_features = ['kern', 'mark', 'mkmk', 'ccmp', 'locl', 'tnum', 'liga', 'calt']
options.name_IDs = ['*']
options.hinting = False
cut = subset.Subsetter(options)
cut.populate(unicodes=wanted)
cut.subset(font)

# Mona's tabular digits look like a typewriter's: use the normal ones, each in the middle of one width.
features = font['GSUB'].table
tabular = {}
for record in features.FeatureList.FeatureRecord:
    if record.FeatureTag == 'tnum':
        for index in record.Feature.LookupListIndex:
            for table in features.LookupList.Lookup[index].SubTable:
                tabular.update(getattr(table, 'ExtSubTable', table).mapping)
for digit in DIGITS:
    to = tabular[digit]
    advance, left = font['hmtx'][digit]
    by = round((WIDTH - advance) / 2)
    glyph = copy.deepcopy(font['glyf'][digit])
    glyph.coordinates.translate((by, 0))
    glyph.recalcBounds(font['glyf'])
    font['glyf'][to] = glyph
    font['hmtx'][to] = (WIDTH, left + by)
    changes = copy.deepcopy(font['gvar'].variations[digit])
    for change in changes:
        points = change.coordinates[:-4]
        wider = -round((change.coordinates[-3] or (0, 0))[0] / 2)
        if all(p is not None for p in points):
            points = [(x + wider, y) for x, y in points]
        change.coordinates = [*points, *[(0, 0)] * 4]
    font['gvar'].variations[to] = changes
if 'HVAR' in font:
    del font['HVAR']  # the widths are in gvar as well

for name in font['name'].names:
    text = {1: 'Yawn Sans', 3: 'Yawn Sans 1.0; cut down from Mona Sans 2.000 by GitHub', 4: 'Yawn Sans', 6: 'YawnSans', 16: 'Yawn Sans'}.get(name.nameID)
    if text:
        name.string = text
font.save(OUT)
print(f'{len(wanted)} characters, {OUT.stat().st_size} bytes')
