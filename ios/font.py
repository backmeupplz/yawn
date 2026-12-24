# Cuts Yawn/YawnSans.ttf from Mona Sans 2.000, like public/fonts/yawn-sans.woff2 but with the letters of every Latin language
# the app speaks (Polish, Turkish, Vietnamese...), and lines as tight as the web's headings.
#   curl -sLo mona.ttf "https://github.com/google/fonts/raw/main/ofl/monasans/MonaSans%5Bwdth%2Cwght%5D.ttf"
#   uv run --with fonttools python ios/font.py mona.ttf
import copy, os, sys
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib.instancer import instantiateVariableFont
f=TTFont(sys.argv[1])
o=subset.Options(); o.layout_features=['tnum','locl','ccmp','kern','mark','mkmk']; o.hinting=False; o.name_IDs=['*']; o.notdef_outline=True
u=set(range(0x20,0x7f))|set(range(0xa0,0x180))|{0x1a0,0x1a1,0x1af,0x1b0,0x218,0x219,0x21a,0x21b,0x1e9e}|set(range(0x1ea0,0x1efa))|{0x300,0x301,0x303,0x309,0x323}|{0x2013,0x2014,0x2018,0x2019,0x201a,0x201c,0x201d,0x201e,0x2022,0x2026,0x2039,0x203a,0x20ab,0x20ac,0x2212}
s=subset.Subsetter(o); s.populate(unicodes=u); s.subset(f)
f=instantiateVariableFont(f,{'wdth':100,'wght':(440,440,700)})
# Digits of one width for clocks: the plain ones, centred, as in the web's Yawn Sans (Mona's own have a slashed 0 and a slab 1).
cm=f.getBestCmap(); glyf,gvar,hmtx=f['glyf'],f['gvar'],f['hmtx'].metrics
for r in f['GSUB'].table.FeatureList.FeatureRecord:
    if r.FeatureTag!='tnum': continue
    st=f['GSUB'].table.LookupList.Lookup[r.Feature.LookupListIndex[0]].SubTable[0]; st=getattr(st,'ExtSubTable',st)
    for a,b in st.mapping.items():
        adv,lsb=hmtx[a]; dx=round((604-adv)/2); g=copy.deepcopy(glyf[a]); g.coordinates.translate((dx,0)); g.recalcBounds(glyf); glyf.glyphs[b]=g; hmtx[b]=(604,lsb+dx)
        coords,ctrl=glyf._getCoordinatesAndControls(a,hmtx); out=[]
        for tv in gvar.variations[a]:
            tv=copy.deepcopy(tv); tv.calcInferredDeltas(coords,ctrl.endPts); d=[(x or 0,y or 0) for x,y in [c or (0,0) for c in tv.coordinates]]
            half=d[-3][0]/2; tv.coordinates=[(round(x-half),round(y)) for x,y in d[:-4]]+[(0,0)]*4; out.append(tv)
        gvar.variations[b]=out
    break
del f['HVAR']
# Lines as tight as the web's headings (1.08); the app adds the rest itself.
A,D=860,220
f['hhea'].ascent,f['hhea'].descent,f['hhea'].lineGap=A,-D,0
f['OS/2'].sTypoAscender,f['OS/2'].sTypoDescender,f['OS/2'].sTypoLineGap,f['OS/2'].usWinAscent,f['OS/2'].usWinDescent=A,-D,0,A,D
f['post'].underlinePosition,f['post'].underlineThickness=-150,50 # the web's thin line under a link
for t in ('MVAR','STAT'):
    if t in f: del f[t]
N={1:'Yawn Sans',2:'Regular',3:'Yawn Sans 2.0 for iOS; cut down from Mona Sans 2.000 by GitHub',4:'Yawn Sans',6:'YawnSans',16:'Yawn Sans',17:'Regular',25:'YawnSans'}
for r in list(f['name'].names):
    if r.nameID in N: f['name'].setName(N[r.nameID],r.nameID,r.platformID,r.platEncID,r.langID)
f['fvar'].instances=[]
f.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'Yawn/YawnSans.ttf'))
