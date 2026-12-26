"""Başlık yazı tipi: Skranji'de (OFL) olmayan Türkçe harfleri ekler. Lisans gereği türetilen yazı tipi başka ad taşır: 'DraBorn Baslik'.
Çalıştırma: pip install fonttools brotli && python tools/yazi.py"""
import os
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
for w in (400,700):
    t=TTFont(f'{R}/node_modules/@fontsource/skranji/files/skranji-latin-{w}-normal.woff2');g=t['glyf'];h=t['hmtx'];order=t.getGlyphOrder();b=lambda n:g[n]
    # saat yönünde çizilmiş tombul bir breve (ğ şapkası)
    p=TTGlyphPen(None);p.moveTo((4,150));p.lineTo((78,158));p.qCurveTo((92,86),(146,84));p.qCurveTo((198,86),(214,160));p.lineTo((288,148));p.qCurveTo((262,2),(145,0));p.qCurveTo((28,4),(4,150));p.closePath()
    g['tr_breve']=p.glyph();h['tr_breve']=(292,4)
    def ekle(n,u,a,parca,dx,dy,k=1.0):
        q=TTGlyphPen(g);q.addComponent(a,(1,0,0,1,0,0));q.addComponent(parca,(k,0,0,k,round(dx),round(dy)));g[n]=q.glyph();g[n].recalcBounds(g);h[n]=h[a];cm[u]=n
    cm={}
    for f in g.keys(): g[f].recalcBounds(g)
    orta=lambda n:(b(n).xMin+b(n).xMax)/2
    for n,u,a,k,d in (('gbreve',0x11f,'g',1,44),('Gbreve',0x11e,'G',1,36)): ekle(n,u,a,'tr_breve',orta(a)-146*k,b(a).yMax+d,k)
    ekle('scedilla',0x15f,'s','cedilla',orta('s')-orta('cedilla')+6,b('s').yMin+22,1); ekle('Scedilla',0x15e,'S','cedilla',orta('S')-orta('cedilla')+6,b('S').yMin+26,1)
    ekle('Idotaccent',0x130,'I','period',orta('I')-orta('period')*.95,b('I').yMax+38,.95)
    for s in t['cmap'].tables:
        if s.isUnicode(): s.cmap.update(cm)
    ad=f'DraBorn Baslik {"Bold" if w==700 else "Regular"}'
    for r in list(t['name'].names):
        if r.nameID in (1,16): r.string='DraBorn Baslik'
        elif r.nameID in (3,4): r.string=ad
        elif r.nameID==6: r.string=ad.replace(' ','')
    t['name'].setName('Skranji (Font Diner, OFL 1.1) temel alınarak Türkçe harfler eklenmiştir.',10,3,1,0x409)
    t['hhea'].ascent=max(t['hhea'].ascent,b('Gbreve').yMax);t['OS/2'].usWinAscent=max(t['OS/2'].usWinAscent,b('Gbreve').yMax)
    t.flavor='woff2';t.save(f'{R}/client/font/drabornbaslik-{w}.woff2');print(w,{n:(b(n).yMin,b(n).yMax) for n in cm.values()},t['hhea'].ascent)
