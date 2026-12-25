# 낫표와 겹낫표, 어깨괄호를 반각 폭으로 직접 그린 작은 글꼴
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
import os
O=os.path.join(os.path.dirname(__file__),'../docs/fonts'); os.makedirs(O,exist_ok=True)
T,B=880,-120
def poly(p,pts,rev=False):
    pts=pts[::-1] if rev else pts
    p.moveTo(pts[0]);[p.lineTo(q) for q in pts[1:]];p.closePath()
for w,s in ((400,66),(700,110)):
    W=400;D=440
    def flip(pts,W): return [(W-x,T+B-y) for x,y in pts]
    a=130;L=[(a,T),(W-40,T),(W-40,T-s),(a+s,T-s),(a+s,330),(a,330)]
    c=150;s2=c+(40 if w==400 else 50);t=34 if w==400 else 52
    k=80;h=190
    O1=[(k,T),(D-40,T),(D-40,T-h),(k+h,T-h),(k+h,300),(k,300)]
    I1=[(k+t,T-t),(D-40-t,T-t),(D-40-t,T-h+t),(k+h-t,T-h+t),(k+h-t,300+t),(k+t,300+t)]
    K=[(110,T),(380,T),(300,720),(262,560),(250,380),(262,200),(300,40),(380,B),(110,B)]
    KW=420
    gs={'.notdef':([],500),'a':([(L,0)],W),'b':([(flip(L,W),0)],W),'c':([(O1,0),(I1,1)],D),'d':([(flip(O1,D),0),(flip(I1,D),1)],D),'e':([(K,0)],KW),'f':([(flip(K,KW),0)],KW)}
    fb=FontBuilder(1000,isTTF=True);fb.setupGlyphOrder(list(gs))
    fb.setupCharacterMap({0x300C:'a',0x300D:'b',0x300E:'c',0x300F:'d',0x3010:'e',0x3011:'f'})
    G={}
    for n,(cs,_) in gs.items():
        p=TTGlyphPen(None)
        for pts,r in cs: poly(p,pts,bool(r))
        G[n]=p.glyph()
    fb.setupGlyf(G);fb.setupHorizontalMetrics({n:(v[1],G[n].xMin if v[0] else 0) for n,v in gs.items()})
    fb.setupHorizontalHeader(ascent=1050,descent=-350)
    fb.setupNameTable({'familyName':'Hunt Quote','styleName':'Bold' if w==700 else 'Regular'})
    fb.setupOS2(usWeightClass=w,sTypoAscender=1050,sTypoDescender=-350,usWinAscent=1050,usWinDescent=350);fb.setupPost()
    fb.font.flavor='woff2';fb.save(f'{O}/quote-{w}.woff2');print(os.path.getsize(f'{O}/quote-{w}.woff2'))
