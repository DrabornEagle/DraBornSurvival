"""DraBornSurvival malzeme üretici — 512px, 4x4 bloğa kesintisiz yayılan boyama tarzı dokular.
Çıktı: client/public/img/albedo.webp, surface.webp (normal.xy + pürüz/ışıma), client/src/data/layers.json"""
import numpy as np, json, sys, os
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from multiprocessing import Pool
S=512; ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','client')
Y,X=np.mgrid[0:S,0:S].astype(np.float32)
def hexc(h): return np.array([int(h[i:i+2],16) for i in (0,2,4)],np.float32)/255
def perlin(p,rng,py=None):
    py=py or p
    a=rng.random((py,p))*2*np.pi; gx,gy=np.cos(a),np.sin(a)
    x=X/S*p; y=Y/S*py; x0=np.floor(x).astype(int); y0=np.floor(y).astype(int); fx=x-x0; fy=y-y0
    def g(i,j): return gx[(y0+j)%py,(x0+i)%p]*(fx-i)+gy[(y0+j)%py,(x0+i)%p]*(fy-j)
    u=fx*fx*fx*(fx*(fx*6-15)+10); v=fy*fy*fy*(fy*(fy*6-15)+10)
    return ((g(0,0)*(1-u)+g(1,0)*u)*(1-v)+(g(0,1)*(1-u)+g(1,1)*u)*v)*1.5
def fbm(p,o,rng,py=None,gain=.5):
    r=0;a=1;t=0;py=py or p
    for i in range(o): r=r+a*perlin(p<<i,rng,py<<i);t+=a;a*=gain
    return r/t
def nrm(a): return (a-a.min())/(a.max()-a.min()+1e-6)
def voro(n,rng,wx=0,wy=0,pts=None,sx=1,sy=1):
    """tekrarlı voronoi: f1,f2,kimlik,hücre merkezine vektör"""
    if pts is None:
        g=int(np.sqrt(n)); jj,ii=np.mgrid[0:g,0:g]; pts=np.stack([(ii+.5+(rng.random((g,g))-.5)*.86)/g,(jj+.5+(rng.random((g,g))-.5)*.86)/g],-1).reshape(-1,2)
    k=len(pts); allp=np.concatenate([pts+[i,j] for i in(-1,0,1) for j in(-1,0,1)]); sc=np.array([sx,sy])
    q=np.stack([((X/S+wx)%1).ravel(),((Y/S+wy)%1).ravel()],-1)
    d,idx=cKDTree(allp*sc).query(q*sc,k=2)
    v=(q-allp[idx[:,0]]).reshape(S,S,2)
    return d[:,0].reshape(S,S),d[:,1].reshape(S,S),(idx[:,0]%k).reshape(S,S),v,k
def edgev(f1,f2): return f2-f1
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def ramp(t,cols):
    c=np.stack([hexc(h) for h in cols]); t=np.clip(t,0,1)*(len(c)-1); i=np.minimum(t.astype(int),len(c)-2); f=(t-i)[...,None]
    f=f*f*(3-2*f); return c[i]*(1-f)+c[i+1]*f
def mix(a,b,t): t=t[...,None] if np.ndim(t)==2 else t; return a*(1-t)+b*t
def blur(a,s): return nd.gaussian_filter(a,s,mode='wrap')
def normal(h,st):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*st; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*st
    l=np.sqrt(gx*gx+gy*gy+1); return -gx/l,-gy/l
def light(h,st=14):
    nx,ny=normal(blur(h,1.2),st); return np.clip(-nx*.55-ny*.85,-1,1)   # sol üstten boyama ışığı
def paint(col,h,rng,st=16,amt=.22,ao=.35,strokes=.05):
    l=light(h,st); c=col*(1+amt*l[...,None]); c+=np.maximum(l,0)[...,None]*np.array([.06,.05,.02])
    cav=np.clip((blur(h,9)-h)*3,0,1); c*=1-ao*cav[...,None]
    s=fbm(12,3,rng,48)*strokes; c+=s[...,None]
    return np.clip(c,0,1)
def out(col,h,rough=.9,nst=10,emis=None,alpha=None):
    nx,ny=normal(h,nst); r=np.clip(np.broadcast_to(rough,(S,S)),0.04,1)*.5
    b=r if emis is None else np.where(emis>.02,np.maximum(.5+.5*np.clip(emis,0,1),r),r)
    al=np.ones((S,S)) if alpha is None else alpha
    return np.dstack([col,al]),np.dstack([nx*.5+.5,ny*.5+.5,b])
L={}
def layer(f): L[f.__name__]=f; return f
def shards(rng,n,warp=.02,p=6):
    wx=fbm(p,3,rng)*warp; wy=fbm(p,3,rng)*warp; f1,f2,i,v,k=voro(n,rng,wx,wy); e=(f2-f1)*np.sqrt(n)
    tilt=rng.random((k,2))*2-1; lv=rng.random(k)
    plane=(v*tilt[i]).sum(-1)*np.sqrt(n)
    return e,i,lv[i],plane,k
# ---- zemin
@layer
def grass(r):
    """üstten bakılan sık çim: binlerce kısa yaprak, aralarında koyu toprak boşlukları"""
    big=nrm(fbm(4,4,r)); H=np.zeros((S,S)); V=np.zeros((S,S)); n=9000
    for t in range(n):
        cx,cy=r.random(2)*S; a=r.random()*2*np.pi; l=9+r.random()*13; w=1.1+r.random()*1.1; R=int(l)+2; ys=np.arange(int(cy)-R,int(cy)+R); xs=np.arange(int(cx)-R,int(cx)+R); gx,gy=np.meshgrid(xs-cx,ys-cy); u=(gx*np.cos(a)+gy*np.sin(a))/l; v=(-gx*np.sin(a)+gy*np.cos(a)-u*u*l*.18)/w
        m=(abs(v)<1-abs(u)*.75)&(abs(u)<1); g=np.ix_(ys%S,xs%S); d=t/n*.75+(u+1)*.16; q=m&(d>H[g]-.12); H[g]=np.where(q,d,H[g]); V[g]=np.where(q,r.random()*.55+(u*.25+.25)+.12*(v<0),V[g])
    H=nrm(H); ao=ss(.0,.62,H); c=ramp(np.clip(V*.72+H*.22+big*.16,0,1),['5f6d50','83946c','a3b387','c6d2a6','e4e6c4']); c*=(.34+.66*ao)[...,None]; return out(np.clip(c*(.92+.16*big)[...,None],0,1),H,.86,9)
@layer
def dirt(r):
    big=nrm(fbm(3,5,r)); fi=nrm(fbm(24,4,r)); e,i,lv,pl,k=shards(r,330,.06); peb=ss(.1,.34,e)*(lv>.78); e2,i2,lv2,_,_=shards(r,2400,.04); gr=ss(.08,.5,e2)*(lv2>.55); rt=ss(.055,.0,np.abs(fbm(5,4,r)))*.5
    hh=nrm(big*.35+fi*.3+gr*.16*lv2+peb*.5*(.5+.5*lv)); c=ramp(np.clip(big*.5+fi*.35+lv2*gr*.2,0,1),['38261d','533a2b','6d4f3a','87664a','9c7b5b']); c=mix(c,ramp(nrm(lv*.7+fi*.3),['6b625a','8d8276','aca092']),peb); c=mix(c,c*np.array([.62,.55,.5]),rt)
    return out(paint(c,hh,r,14,.12,.5,.03),hh,.94-.12*peb,13)
def rock(r,cols,n=70,crack=.09,deep=1):
    e,i,lv,pl,k=shards(r,n,.045); e2,i2,lv2,pl2,_=shards(r,n*7,.03)
    f=ss(0,crack*2.2,e); hh=(pl*.5+lv*.35+.4)*f+pl2*.09+fbm(16,4,r)*.09; hh=nrm(hh)
    c=ramp(nrm(lv*.55+pl*.35+lv2*.2+fbm(4,3,r)*.5),cols); c*=(1-.55*(1-f)*deep)[...,None]
    return c,hh,f
@layer
def stone(r):
    c,h,f=rock(r,['4f5155','6a6b6d','858482','9f9c96','b5b1a8'],46,.05,.8); fi=nrm(fbm(28,4,r)); big=nrm(fbm(3,4,r)); li=ss(.62,.8,nrm(fbm(9,4,r)))*.5; h=nrm(h*.8+fi*.2); c=c*(.8+.4*fi)[...,None]; c=mix(c,c*np.array([1.07,.98,.88]),big); c=mix(c,np.zeros_like(c)+hexc('8d9468'),li*.45); return out(paint(c,h,r,16,.15,.5,.03),h,.84,16)
@layer
def deepstone(r): c,h,f=rock(r,['1f2338','2c3149','3d425c','51566f'],50); return out(paint(c,h,r,16,.3),h,.7,14)
@layer
def cobble(r):
    e,i,lv,pl,k=shards(r,121,.035); f=ss(.05,.36,e); dome=1-(1-np.clip(e*1.15,0,1))**2.2; fi=nrm(fbm(22,4,r)); h=nrm(f*(.5+.35*dome+.15*lv)+fi*.12+pl*.08); big=nrm(fbm(4,4,r)); hue=r.random(k)[i]
    c=ramp(np.clip(lv*.55+fi*.35+big*.15,0,1),['565656','737270','8f8c87','aaa59c']); c=mix(c,c*np.array([1.1,.98,.84]),(hue>.62)*.7); c=mix(c,c*np.array([.88,.96,1.08]),(hue<.25)*.7); mz=ss(.45,.75,big)*(1-f); jo=mix(np.zeros_like(c)+hexc('332e29'),np.zeros_like(c)+hexc('4a5230'),mz); c=mix(jo*(.7+.6*fi)[...,None],c,f)
    return out(paint(c,h,r,15,.14,.55,.03),h,.8-.12*dome,17)
@layer
def moss_stone(r):
    c,h,f=rock(r,['4e5a5e','66736f','83908a','9da79a']); m=ss(-.05,.25,fbm(5,5,r)+(1-f)*.4); mh=nrm(fbm(40,3,r))
    c=mix(c,ramp(mh,['3d5a22','5c842c','8cb23c','b9d45c']),m); h=h*(1-.4*m)+m*(.35+.35*mh); return out(paint(c,h,r,14,.24),h,.92,11)
@layer
def sand(r):
    w=fbm(3,3,r); rip=np.sin((Y/S*2*np.pi*14)+w*9+np.sin(X/S*2*np.pi*2)*1.2)*.5+.5; h=rip*.55+nrm(fbm(48,3,r))*.25+nrm(w)*.3
    c=ramp(nrm(h),['d49a56','e8b86f','f6d28d','ffe7b0']); g=(r.random((S,S))>.996); c=mix(c,np.ones_like(c),blur(g.astype(float),.7)*1.6)
    return out(paint(c,h,r,7,.16,.2,.03),h,.93,6)
@layer
def redsand(r):
    w=fbm(3,3,r); rip=np.sin((Y/S*2*np.pi*12)+w*10+np.sin(X/S*2*np.pi*3))*.5+.5; h=rip*.55+nrm(fbm(48,3,r))*.25+nrm(w)*.3
    return out(paint(ramp(nrm(h),['9c4024','bd5630','d9743f','f0985a']),h,r,7,.16,.2,.03),h,.93,6)
def strata(r,cols,bands=16):
    w=fbm(3,4,r)*.05; y=(Y/S+w)%1; b=y*bands; i=np.floor(b).astype(int)%bands; f=b-np.floor(b); lv=r.random(bands)
    er=nrm(fbm(8,5,r,32)); edge=ss(0,.16,f)*ss(0,.12,1-f); h=nrm(lv[i]*.6+edge*.35+er*.35)
    c=ramp(lv[i]*.75+er*.3,cols); c*=(1-.35*(1-edge))[...,None]; return c,h
@layer
def sandstone(r): c,h=strata(r,['c98b4e','dca765','edc384','f8dca4']); return out(paint(c,h,r,14,.22),h,.9,11)
@layer
def redrock(r): c,h=strata(r,['7c2f22','a3432a','c96238','e58a4f','f3b377'],14); return out(paint(c,h,r,15,.25),h,.88,12)
@layer
def snow(r):
    h=nrm(fbm(4,5,r))*.8+nrm(fbm(40,2,r))*.12; c=ramp(nrm(h),['b4cdf0','d3e4fa','eef6ff','ffffff']); g=blur((r.random((S,S))>.997).astype(float),.6)*2
    return out(paint(np.clip(c+g[...,None]*.2,0,1),h,r,9,.12,.15,.015),h,np.clip(.75-g*.5,.2,1),7)
@layer
def ice(r):
    e,i,lv,pl,k=shards(r,26,.08); cr=1-ss(0,.05,e); e2,_,_,_,_=shards(r,90,.08); cr=np.maximum(cr,(1-ss(0,.03,e2))*.5)
    h=nrm(fbm(3,4,r))*.4-cr*.3+pl*.06; c=ramp(nrm(fbm(3,5,r)*.9+lv*.25),['5fb2e6','8fd2f3','bdeafb','e2fbff']); c=mix(c,np.ones_like(c),cr*.75)
    return out(paint(c,h,r,8,.12,.1),h,.12,5)
@layer
def deepice(r):
    e,i,lv,pl,k=shards(r,40,.06); f=ss(0,.12,e); h=nrm(pl*.6+lv*.5)*f; c=ramp(nrm(pl*.5+lv*.5+fbm(4,3,r)*.4),['1f5fb5','2f86d6','57b0ee','98dcff'])
    return out(paint(c,h,r,12,.25),h,.2,9)
@layer
def gravel(r):
    e,i,lv,pl,k=shards(r,620,.02); f=ss(.05,.5,e); h=f*(.5+.5*lv); c=ramp(lv,['5e5a64','7e7a80','a39a94','c2b6a6']); c*=(.45+.55*f)[...,None]
    return out(paint(c,h,r,11,.22),h,.92,11)
@layer
def mud(r):
    h=nrm(fbm(5,5,r)); e,i,lv,pl,k=shards(r,60,.06); cr=1-ss(0,.09,e); w=ss(.62,.45,h); c=ramp(h,['33261f','4a372a','644c36','7b6045']); c*=(1-cr*.4)[...,None]
    return out(paint(c,h-cr*.2,r,10,.2),h-cr*.2,.9-w*.6,8)
@layer
def ash(r):
    h=nrm(fbm(6,6,r)); e,i,lv,pl,k=shards(r,200,.05); f=(lv>.86)*ss(.1,.4,e); hh=h*.5+f*.5; c=ramp(h,['2c2730','423a43','5c5159','776b6e'])
    em=(blur((r.random((S,S))>.9992).astype(float),1.6)*8).clip(0,1)*(h<.55); c=mix(c,np.zeros_like(c)+hexc('ff7a2a'),em)
    return out(paint(c,hh,r,12,.2),hh,.97,9,em*.7)
@layer
def basalt(r):
    n=8; pts=[]
    for j in range(8):
        for i in range(8): pts.append([(i+.5*(j%2)+.5+r.normal()*.04)/8,(j+.5+r.normal()*.04)/8])
    f1,f2,i,v,k=voro(64,r,pts=np.array(pts)%1); e=(f2-f1)*8; lv=r.random(k)[i]; f=ss(.02,.22,e); h=nrm(f*(.55+.45*lv)+fbm(20,3,r)*.08)
    c=ramp(lv*.7+f*.25,['23212d','35333f','4a4854','615e67']); return out(paint(c*(.4+.6*f)[...,None],h,r,15,.28),h,.7,14)
@layer
def blackglass(r):
    e,i,lv,pl,k=shards(r,48,.03); f=ss(0,.08,e); h=nrm(pl*.9+lv*.3); c=ramp(nrm(pl+lv*.4),['120b22','1f1238','3a2160','7450a8']); c=mix(c,np.zeros_like(c)+hexc('b58cff'),(1-f)*.45)
    return out(paint(c,h,r,14,.35),h,.08,14)
@layer
def lava(r):
    wx=fbm(4,4,r)*.09; f1,f2,i,v,k=voro(36,r,wx,np.roll(wx,99,0)); e=(f2-f1)*6; cr=ss(.45,.05,e); n=nrm(fbm(8,4,r)); hot=np.clip(cr+ss(.6,.95,n)*.5,0,1)
    c=ramp(np.clip(hot*.85+n*.15,0,1),['3a0f12','8f1f12','ee4a10','ff9a1e','ffe48a']); h=nrm(-hot); return out(np.clip(c,0,1),h,.6,8,np.clip(hot*1.1+.1,0,1))
@layer
def glowmoss(r):
    c,h,f=rock(r,['23323f','2f4450','42606a','587d80']); m=ss(-.02,.22,fbm(6,5,r)); mh=nrm(fbm(36,3,r)); sp=blur((r.random((S,S))>.997).astype(float),1.8)*14; sp=sp.clip(0,1)*m
    c=mix(c,ramp(mh,['0c5a55','14907c','35d0a0','9dffce']),m); return out(paint(c,h+m*.2,r,12,.22),h+m*mh*.3,.9,10,np.clip(sp+m*mh*.35,0,1)*(m>.4))
@layer
def path(r):
    """eski taş döşeme: iri ve ufak taşlar, aralarında toprak, yosun ve kırıntı"""
    e,i,lv,pl,k=shards(r,100,.03); f=ss(.045,.15,e); e2,i2,lv2,pl2,_=shards(r,900,.05); fi=nrm(fbm(18,5,r)); big=nrm(fbm(3,4,r)); hue=r.random(k)[i]; ck=ss(.035,0,np.abs(fbm(7,4,r)))*(lv>.5); h=nrm(f*(.62+.22*lv)+pl*.12+fi*.13-ck*.12+(1-f)*ss(.1,.5,e2)*(lv2>.5)*.2)
    c=ramp(np.clip(lv*.5+fi*.4+big*.15,0,1),['6d665c','8a8275','a59c8b','c0b6a2']); c=mix(c,c*np.array([1.08,.97,.86]),(hue>.6)*.8); c=mix(c,c*np.array([.9,.96,1.05]),(hue<.28)*.8); c*=(1-.4*ck)[...,None]
    so=ramp(np.clip(fi*.8+lv2*.2,0,1),['3b3026','5a4a38','75624a']); ms=ss(.5,.78,big+.25*fi-.12); so=mix(so,ramp(fi,['37421f','56682f','7b8b45']),ms); c=mix(so,c,f); c=mix(c,c*np.array([.8,.88,.66]),ms*ss(.4,.05,e)*.6)
    return out(paint(c,h,r,13,.12,.5,.03),h,.84-.1*f,15)
# ---- ahşap
def bark(r,cols,px=14,py=3,deep=.8):
    n=fbm(px,4,r,py); rid=1-np.abs(n)*2.6; rid=np.clip(rid,0,1); g=ss(.35,.95,rid); h=nrm(1-g+fbm(24,3,r,6)*.25); c=ramp(nrm(h*.8+fbm(5,3,r)*.4),cols); c*=(1-deep*.5*g)[...,None]; return c,h
@layer
def log(r): c,h=bark(r,['3d2419','5e3a26','84563a','a87850']); return out(paint(c,h,r,14,.26),h,.93,13)
@layer
def logdark(r): c,h=bark(r,['1f1a2a','332a3c','4b3d4e','6a5866'],10,2); return out(paint(c,h,r,14,.28),h,.9,13)
@layer
def logpale(r):
    n=fbm(4,4,r,24); h=nrm(fbm(8,4,r,40))*.35+.5; mk=ss(.24,.42,n); c=ramp(nrm(fbm(6,4,r,20)),['cfc3b4','e6dccd','f7f0e2']); c=mix(c,np.zeros_like(c)+hexc('3f3338'),mk*.88); return out(paint(c,h-mk*.3,r,9,.16),h-mk*.3,.8,8)
def per_block(f):
    """128px tek blok deseni 4x4 döşe"""
    return np.tile(f,(4,4)+(1,)*(f.ndim-2))
by,bx=np.mgrid[0:128,0:128].astype(np.float32)/128
@layer
def logtop(r):
    d=np.sqrt((bx-.5)**2+(by-.5)**2); a=np.arctan2(by-.5,bx-.5); w=d+.012*np.sin(a*5+1)+.008*np.sin(a*9); rg=np.sin(w*95)*.5+.5; sq=np.maximum(abs(bx-.5),abs(by-.5)); b=ss(.43,.46,sq)
    c=ramp(rg*.7+.2,['a9743f','cf9a58','eec27d']); c=mix(c,np.zeros_like(c)+hexc('5e3a26'),b); h=rg*.25+.4+b*.35; c=per_block(c);h=per_block(h); return out(paint(c,h,r,8,.18),h,.85,8)
def plk(r,cols,rows=16,wid=2):
    ry=Y/S*rows; j=np.floor(ry).astype(int); fy=ry-j; off=r.random(rows); xx=(X/S*wid+off[j])%wid; i=np.floor(xx).astype(int); fx=xx-i; lv=r.random((rows,wid))[j,i]
    g=fbm(4,5,r,64); gr=np.sin(g*22+lv*30)*.5+.5; ed=ss(0,.09,fy)*ss(0,.09,1-fy)*ss(0,.012,fx)*ss(0,.012,1-fx); h=nrm(ed*.7+gr*.16+lv*.12); c=ramp(lv*.55+gr*.3+.1,cols); c*=(.42+.58*ed)[...,None]
    for sx in(.03,.97):
        d=np.sqrt(((fx-sx)*S/wid)**2+((fy-.5)*S/rows)**2); nail=ss(4.5,3,d); c=mix(c,np.zeros_like(c)+hexc('4d4750'),nail); h=h+nail*.15
    return c,h
@layer
def planks(r): c,h=plk(r,['94602f','b97d43','d79c5b','edbd7c']); return out(paint(c,h,r,13,.2),h,.8,11)
@layer
def planksdark(r): c,h=plk(r,['3a2534','533548','6e4a5c','8b6474']); return out(paint(c,h,r,13,.22),h,.75,11)
def brick(r,cols,rows=16,wid=8,mort='4b4650',bev=.12):
    ry=Y/S*rows; j=np.floor(ry).astype(int); fy=ry-j; xx=(X/S*wid+(j%2)*.5)%wid; i=np.floor(xx).astype(int); fx=xx-i; lv=r.random((rows,wid))[j,i]; asp=wid/rows
    wb=fbm(20,3,r)*.05; ed=ss(.03,.03+bev,fy+wb)*ss(.03,.03+bev,1-fy+wb)*ss(.03*asp,(.03+bev)*asp,fx+wb*asp)*ss(.03*asp,(.03+bev)*asp,1-fx+wb*asp)
    n=nrm(fbm(16,4,r)); h=nrm(ed*(.75+.25*lv)+n*.18); c=ramp(lv*.65+n*.35,cols); c=mix(np.zeros_like(c)+hexc(mort),c,ed); return c,h,ed
@layer
def stonebrick(r): c,h,e=brick(r,['6a7082','858b9a','a1a5ad','b9b8b6'],8,4,'3a3a48',.08); return out(paint(c,h,r,15,.24),h,.8,13)
@layer
def redbrick(r): c,h,e=brick(r,['8f3226','b24a33','cd6644','e0875c'],16,8,'d1b99c'); return out(paint(c,h,r,13,.22),h,.86,11)
@layer
def whitebrick(r): c,h,e=brick(r,['cfc7c6','e4dcd4','f6efe2','fffaf0'],8,4,'a4948f',.07); return out(paint(c,h,r,12,.16),h,.5,10)
@layer
def darkbrick(r): c,h,e=brick(r,['2a2440','3a3254','50456c','6b5d88'],8,4,'15111f',.08); return out(paint(c,h,r,15,.28),h,.6,13)
def tiles(r,cols):
    rows=16; ry=Y/S*rows; j=np.floor(ry).astype(int); fy=ry-j; xx=(X/S*16+(j%2)*.5)%16; i=np.floor(xx).astype(int); fx=xx-i; lv=r.random((rows,16))[j,i]; rd=np.sqrt(((fx-.5)*1.02)**2+((fy-.45).clip(0)*1.0)**2)
    e=ss(.52,.44,rd); h=nrm(e*(.4+.5*fy)+(1-(fx-.5)**2*3)*.2*e); c=ramp(lv*.6+fy*.35,cols); c*=(.35+.65*e)[...,None]; return c,h
@layer
def roof(r): c,h=tiles(r,['6a2320','913528','b34e36','cf7650']); return out(paint(c,h,r,14,.22),h,.55,13)
@layer
def roofblue(r): c,h=tiles(r,['1d3f7d','28609f','3a8ac2','67bbdc']); return out(paint(c,h,r,14,.22),h,.5,13)
@layer
def hay(r):
    n=fbm(56,2,r,4); g=nrm(n); b=ss(.09,.05,abs((Y/S*4)%1-.5)); c=ramp(g,['a8721c','d49d33','f0c558','ffe48f']); c=mix(c,np.zeros_like(c)+hexc('8c3b2a'),b); h=g*.7+b*.3; return out(paint(c,h,r,10,.2),h,.95,10)
@layer
def cloth(r):
    a=np.sin(X/S*2*np.pi*64)*np.sin(Y/S*2*np.pi*64)*.5+.5; n=nrm(fbm(6,5,r)); h=a*.4+n*.5; c=ramp(n*.6+a*.25,['c9c2cf','e6e0e6','fbf8f5']); return out(paint(c,h,r,8,.14),h,.97,7)
# ---- yaprak
def leafcards(r,n,cols,ln,wd,gap):
    H=np.full((S,S),-1.);C=np.zeros((S,S,3));A=np.zeros((S,S)); base=[hexc(c) for c in cols]
    for t in range(n):
        cx,cy=r.random(2)*S; a=r.random()*2*np.pi; l=ln*(.75+.5*r.random()); w=wd*(.8+.4*r.random()); dep=t/n
        R=int(l)+2; ys=np.arange(int(cy)-R,int(cy)+R); xs=np.arange(int(cx)-R,int(cx)+R); gx,gy=np.meshgrid(xs-cx,ys-cy); u=(gx*np.cos(a)+gy*np.sin(a))/l; v=(-gx*np.sin(a)+gy*np.cos(a))/w
        prof=np.sqrt(np.clip(1-u*u,0,1))*(1-.35*u); m=(abs(v)<prof)&(abs(u)<1); iy=ys%S; ix=xs%S; g=np.ix_(iy,ix)
        tcol=dep*.75+r.random()*.25; i=min(int(tcol*(len(base)-1)),len(base)-2); f=tcol*(len(base)-1)-i; col=base[i]*(1-f)+base[i+1]*f
        sh=.82+.3*(v<0)-.25*(abs(v)<.08)+.1*u; cc=C[g];cc[m]=(col*sh[...,None])[m];C[g]=cc; hh=H[g];hh[m]=(dep+(1-abs(v))*.18)[m];H[g]=hh; aa=A[g];aa[m]=1;A[g]=aa
    return np.clip(C,0,1),np.clip(H,0,1.3),A
@layer
def leaves(r): c,h,a=leafcards(r,1500,['5c6b52','8a9a78','b8c7a0','dfe9c4','fbffe2'],19,9,0); a=np.where(h<.1,0,a); c=np.where(a[...,None]>0,c,hexc('7b8a6a')); return out(c,h,.7,8,alpha=a)
@layer
def needles(r): c,h,a=leafcards(r,2600,['4f5f58','70867a','97b09d','c9dcc0'],24,3.2,0); a=np.where(h<.12,0,a); c=np.where(a[...,None]>0,c,hexc('6a7d70')); return out(c,h,.75,8,alpha=a)
@layer
def cactus(r):
    b=np.abs(((X/S*16)%1)-.5)*2; h=1-b**2; sp=np.zeros((S,S))
    for i in range(16):
        for j in range(16): sp[(j*32+(i%2)*16+8)%S,(i*32+16)%S]=1
    sp=np.clip(blur(sp,1.6)*22,0,1); c=ramp(h*.75+nrm(fbm(6,3,r))*.25,['12543f','1f7f4f','46a95a','8dd46f']); c=mix(c,np.zeros_like(c)+hexc('fff3c4'),sp); return out(paint(c,h*.7+sp*.2,r,9,.2),h*.7+sp*.2,.7,10)
# ---- mantar, kemik, kristal, cevher
@layer
def shroom(r):
    f1,f2,i,v,k=voro(100,r,fbm(6,2,r)*.02); lv=r.random(k)[i]; sp=ss(.036,.028,f1)*(lv>.45); n=nrm(fbm(5,4,r)); c=ramp(n,['5a1d86','8429b0','b03fd0','da6be4']); c=mix(c,np.zeros_like(c)+hexc('8dfff0'),sp); h=n*.4+sp*.35; return out(paint(c,h,r,9,.2),h,.45,8,sp*.85)
@layer
def shroomstem(r): c,h=bark(r,['a98fc0','c9b4d8','e6d8ea','f8f0f4'],20,2,.5); return out(paint(c,h,r,8,.14),h,.8,8)
@layer
def bone(r):
    h=nrm(fbm(5,5,r,9)); e,i,lv,pl,k=shards(r,60,.09); cr=1-ss(0,.035,e); c=ramp(h,['bba488','d8c6a6','eee2c6','fff9e8']); c=mix(c,np.zeros_like(c)+hexc('6e5a4c'),cr*.7); h=h*.6-cr*.3; return out(paint(c,h,r,10,.2),h,.7,9)
@layer
def crystal(r):
    e,i,lv,pl,k=shards(r,56,.01); f=ss(0,.1,e); h=nrm(pl+lv*.5); c=ramp(nrm(pl*.8+lv*.6),['0b5f8f','14a3bd','4fe3dc','d6fff5']); c=mix(np.ones_like(c),c,np.clip(f+.25,0,1)); return out(paint(c,h,r,14,.3),h,.1,14,.25+.45*nrm(pl+lv*.4))
def ore(r,cols,em,n=90,rough=.3):
    c,h,f=rock(r,['565d70','6d7588','868d9c','a2a7b0']); f1,f2,i,v,k=voro(n,r,fbm(12,2,r)*.02); lv=r.random(k); cl=nrm(fbm(8,3,r)); s=ss(.05,.036,f1)*(lv[i]>.3); tilt=r.random((k,2))*2-1; e2=(v*tilt[i]).sum(-1)*18
    fac=np.floor(np.arctan2(v[...,1],v[...,0])/np.pi*3+lv[i]*6); fl=((fac*.37+lv[i])%1); g=ramp(np.clip(fl*.7+e2*.3+.2,0,1),cols); rim=ss(.075,.048,f1)*(lv[i]>.3); c=c*(1-.5*rim)[...,None]; c=mix(c,g,s); hh=h*(1-s)+s*(.75+fl*.25)
    nz=out(paint(c,hh,r,14,.24),hh,.82*(1-s)+rough*s,13,(s*(.35+.65*fl)*em) if em else None); return nz
@layer
def ore_coal(r): return ore(r,['0d0c12','1f1d28','3a3846'],0,rough=.35)
@layer
def ore_iron(r): return ore(r,['9c4f33','cf8154','f3bd92'],0,rough=.35)
@layer
def ore_gold(r): return ore(r,['c97a0c','f5b41f','fff08c'],.12,70,.2)
@layer
def ore_sky(r): return ore(r,['0a7a9c','22cfe0','cffcff'],.65,60,.15)
@layer
def ore_dragon(r): return ore(r,['a80f4a','ff3d5e','ffc27a'],.9,44,.12)
def plate(r,cols,rg):
    s=np.maximum(abs(bx-.5),abs(by-.5)); b=ss(.47,.43,s); inn=ss(.33,.31,s); riv=np.zeros_like(bx)
    for x in(.12,.88):
        for y in(.12,.88): riv=np.maximum(riv,ss(.04,.03,np.sqrt((bx-x)**2+(by-y)**2)))
    h=per_block(b*.5-inn*.15+riv*.3); n=nrm(fbm(3,4,r,60)); c=ramp(n*.45+per_block(b*.35+(1-by)*.25),cols); return out(paint(c,h+n*.04,r,13,.26),h+n*.04,rg,11)
@layer
def ironblock(r): return plate(r,['6d7588','9aa3b5','c7ced9','f0f4f8'],.28)
@layer
def goldblock(r): return plate(r,['b8740e','e8a823','ffd453','fff3a6'],.2)
@layer
def rune(r):
    c,h,f=rock(r,['2c2546','3b3260','52477c','6c5f97'],30); g=np.zeros((S,S)); import PIL.ImageDraw as D
    im=Image.new('L',(S,S)); d=D.Draw(im)
    for i in range(4):
        for j in range(4):
            ox,oy=i*128+64,j*128+64; p=[(ox+x,oy+y) for x,y in [(r.integers(-34,34),r.integers(-40,40)) for _ in range(4)]]; d.line(p,fill=255,width=7,joint='curve'); d.arc([ox-48,oy-48,ox+48,oy+48],int(r.integers(0,360)),int(r.integers(180,520)),fill=255,width=5)
    g=blur(np.asarray(im)/255.,1.); c=mix(c,np.zeros_like(c)+hexc('ffb347'),g); h=h-g*.4; return out(paint(c,h,r,12,.22),h,.6,11,g)
@layer
def voidrock(r):
    e,i,lv,pl,k=shards(r,34,.06); f=ss(.02,.12,e); h=nrm(pl*.7+lv*.4)*f; c=ramp(nrm(pl+lv*.4),['0c1c2c','143045','1f4a5e','35707c']); cr=1-f; c=mix(c,np.zeros_like(c)+hexc('ffb05a'),cr); return out(paint(c,h,r,14,.3),h,.45,13,cr*.95)
@layer
def moonrock(r):
    h=nrm(fbm(5,5,r))*.5
    for t in range(26):
        cx,cy=r.random(2)*S; R=10+r.random()**2*46; dx=np.abs(X-cx);dx=np.minimum(dx,S-dx);dy=np.abs(Y-cy);dy=np.minimum(dy,S-dy); d=np.sqrt(dx*dx+dy*dy)/R; h=h+np.where(d<1,(d*d-1)*.28,0)+np.exp(-((d-1.05)*6)**2)*.14
    h=nrm(h); return out(paint(ramp(h,['6f6a86','938ea2','bcb5b8','e6dccf']),h,r,18,.3),h,.95,14)
@layer
def glass(r):
    s=np.maximum(abs(bx-.5),abs(by-.5)); b=per_block(ss(.45,.47,s)); st=ss(.08,.0,abs(((X+Y)/S*4)%1-.35)); c=ramp(nrm(fbm(3,3,r))*.5+st*.6,['a9dbe8','d3f3f7','ffffff']); a=np.clip(b+(st>.4)*.0,0,1); return out(c,b*.5,.05,8,alpha=np.where(b>.3,1,.0)+0)
@layer
def lampglow(r):
    s=np.maximum(abs(bx-.5),abs(by-.5)); fr=np.maximum(ss(.4,.43,s),np.maximum(ss(.05,.03,abs(bx-.5)),ss(.05,.03,abs(by-.5)))); fr=per_block(fr); n=nrm(fbm(8,3,r)); c=ramp(n,['ff9a2e','ffc75a','fff0b8']); c=mix(c,np.zeros_like(c)+hexc('4a3040'),fr); return out(paint(c,fr*.6,r,10,.15),fr*.6,.5,10,(1-fr)*(.6+.4*n))
NAMES=list(L)
PARLAK={'lava','glowmoss','shroom','crystal','ore_sky','ore_dragon','rune','voidrock','lampglow','glass','leaves','needles','grass','dirt','cobble','path','stone'}
def dogal(n,a,b,r):
    """boyama havasını azaltır: doygunluk düşer, oyuklar kirlenir, çıkıntılar aşınır, büyük ölçekte ton oynar"""
    c=a[...,:3]; g=c@np.array([.3,.59,.11]); k=.06 if n in PARLAK else .17; c=mix(g[...,None]*np.ones(3),c,1-k)
    if n not in PARLAK or n in('crystal','rune','voidrock','glowmoss'):
        big=nrm(fbm(3,4,r)); fi=nrm(fbm(40,3,r)); gx=b[...,0]*2-1; gy=b[...,1]*2-1; eg=np.clip(blur(np.hypot(gx,gy),5)*1.4,0,1); c=c*(.9+.2*fi)[...,None]; c=c*(1-.24*eg*(1-fi*.6))[...,None]; ak=n in('snow','ice','deepice','cloth','ironblock'); c=mix(c,c*np.array([.97,1.,1.03] if ak else [1.05,.98,.9]),big*.8); c=mix(c,c*np.array([.9,.94,1.] if ak else [.8,.76,.7]),ss(.55,.9,nrm(fbm(6,5,r)))*.42)
    a=a.copy(); a[...,:3]=np.clip(c,0,1); return a,b
def run(a):
    i,n=a; r=np.random.default_rng(1000+i*17); return dogal(n,*L[n](r),r)
# ---- ince ayrıntı katmanı: 2 blokta bir yinelenir, yakından bakınca yüzeyin dokusunu verir (R: açıklık, G/B: normal)
SINIF=['tas','toprak','cim','ahsap','kabuk','kar','metal','seramik','dokuma','oyma','tuy','zincir','deri','pul','kemik','kristal']
SN={'grass':2,'dirt':1,'sand':1,'redsand':1,'sandstone':0,'redrock':0,'snow':5,'ice':6,'deepice':6,'gravel':0,'mud':1,'ash':1,'blackglass':6,'log':4,'logdark':4,'logpale':4,'logtop':3,'planks':3,'planksdark':3,'redbrick':7,'whitebrick':7,'roof':7,'roofblue':7,'hay':8,'cloth':8,'leaves':2,'needles':2,'cactus':7,'shroom':5,'shroomstem':4,'bone':7,'crystal':6,'ironblock':6,'goldblock':6,'glass':6,'lampglow':7,'lava':0}
def oyma():
    """işlemeli metal: kıvrımlı dal ve yaprak kabartması (kenarları kesintisiz)"""
    from PIL import ImageDraw
    M=S*2; im=Image.new('L',(M,M),0); d=ImageDraw.Draw(im); g=M/4
    def cz(P,w):
        for ox in(-M,0,M):
            for oy in(-M,0,M): d.line([(x+ox,y+oy) for x,y in P],fill=255,width=w,joint='curve')
    def yp(x,y,a,l):
        for ox in(-M,0,M):
            for oy in(-M,0,M):
                Q=[(x+ox+np.cos(a)*l*t-np.sin(a)*l*.32*np.sin(np.pi*t)*q,y+oy+np.sin(a)*l*t+np.cos(a)*l*.32*np.sin(np.pi*t)*q) for q,T in((1,np.linspace(0,1,9)),(-1,np.linspace(1,0,9))) for t in T]; d.polygon(Q,fill=255)
    for j in range(4):
        for i in range(4):
            cx,cy=(i+.5)*g,(j+.5)*g; s=1 if (i+j)%2 else -1; P=[]
            for t in np.linspace(0,1,60): a=t*2.35*2*np.pi+(0 if s>0 else np.pi); r=g*.47*(1-t*.86); P.append((cx+np.cos(a)*r,cy+s*np.sin(a)*r))
            cz(P,13)
            for t in (.08,.24,.4,.56): a=t*2.35*2*np.pi+(0 if s>0 else np.pi); r=g*.47*(1-t*.86); yp(cx+np.cos(a)*r,cy+s*np.sin(a)*r,s*(a+1.9),g*.17*(1-t*.5))
            yp(i*g+g*.02,j*g+g*.02,.785,g*.16); yp(i*g+g*.02,j*g+g*.02,.785+np.pi,g*.16)
    a=np.asarray(im.resize((S,S),Image.LANCZOS)).astype(np.float32)/255; return blur(a,1.4)*.75+blur(a,4)*.5
def detay(k):
    r=np.random.default_rng(500+k); n=SINIF[k]; st=9; A=1.
    if n=='tas': e,i,lv,pl,_=shards(r,500,.05); h=fbm(12,6,r)*1.5+pl*.10-ss(.05,0,np.abs(fbm(10,4,r)))*.35-(blur((r.random((S,S))>.992).astype(float),1.3)*9).clip(0,1)*.5
    elif n=='toprak': e,i,lv,pl,_=shards(r,4200,.02); e2,i2,lv2,_,_=shards(r,700,.03); h=ss(0,.7,e)*lv*.8+ss(.05,.5,e2)*(lv2>.8)*1.1+fbm(16,4,r)*.7
    elif n=='cim': h=nrm(fbm(90,2,r,26))*.7+nrm(fbm(26,2,r,90))*.7+fbm(8,4,r)*.5
    elif n=='ahsap': g=fbm(5,5,r,90); h=np.sin(g*30)*.25+fbm(9,4,r,130)*1.1-ss(.06,0,np.abs(fbm(5,3,r,60)))*.35
    elif n=='kabuk': g=fbm(70,4,r,7); h=g*1.4-ss(.09,0,np.abs(fbm(34,3,r,5)))*.6
    elif n=='kar': e,i,lv,pl,_=shards(r,3600,.02); h=pl*.35+fbm(20,4,r)*.6+lv*.25; st=5
    elif n=='metal': h=fbm(150,2,r,6)*.3+fbm(6,2,r,150)*.12+fbm(7,4,r)*.55-(blur((r.random((S,S))>.9985).astype(float),2.2)*22).clip(0,1)*.5; st=5
    elif n=='seramik': h=fbm(16,5,r)*.8-(blur((r.random((S,S))>.985).astype(float),1.)*7).clip(0,1)*.55+fbm(60,2,r)*.4; st=7
    elif n=='oyma': h=oyma()*1.2+fbm(7,3,r)*.25; st=8
    elif n=='tuy': u=(X/S*8+fbm(8,2,r,2)*.35)%1; h=.45*np.abs(np.sin((Y/S*56+np.abs(u-.5)*9)*np.pi))+ss(.5,.05,np.abs(u-.5))*.5+fbm(120,2,r,8)*.35-ss(.42,.5,np.abs(u-.5))*.5; st=7
    elif n=='zincir':
        h=np.zeros((S,S),np.float32); N=16
        for q in(0,1):
            u=((X/S*N+q*.5)%1-.5); v=((Y/S*N+q*.5)%1-.5); rr=np.sqrt((u*1.02)**2+(v*1.02)**2); t=1-((rr-.43)/.13)**2; t=np.sqrt(t.clip(0,1))*(.75+.5*(v if q else -v)); h=np.maximum(h,t)
        h=h+fbm(8,3,r)*.12; st=9
    elif n=='deri': e,i,lv,pl,_=shards(r,5200,.02); e2,i2,lv2,_,_=shards(r,160,.05); h=ss(0,.6,e)*.55+fbm(10,4,r)*.5-ss(.1,0,e2)*.4*lv2-ss(.035,0,np.abs(fbm(6,3,r)))*.35; st=7
    elif n=='pul':
        N=10; row=np.floor(Y/S*N); fy=Y/S*N-row; uf=lambda q: ((X/S*N+((row-q)%2)*.5)%1-.5)*2; u1=uf(1); u0=uf(0); ic=fy<np.sqrt((1-u1*u1).clip(0,1))*.92
        h=np.where(ic,(1+fy)*.5+.18*np.cos(u1*1.6)-.25*ss(.3,0,np.sqrt((1-u1*u1).clip(0,1))*.92-fy),fy*.45+.12*np.cos(u0*1.6)-.1)
        h=h+fbm(40,3,r)*.12; st=9
    elif n=='kemik': h=fbm(26,4,r,4)*.8+fbm(6,4,r)*.5-(blur((r.random((S,S))>.994).astype(float),1.5)*9).clip(0,1)*.55-ss(.03,0,np.abs(fbm(9,3,r,3)))*.4; st=7
    elif n=='kristal':
        d1,d2,i,v,kk=voro(49,r); T=(r.random((kk,2))-.5)*2; h=(v[...,0]*T[i][...,0]+v[...,1]*T[i][...,1])*7+r.random(kk)[i]*.35-ss(.02,0,d2-d1)*.5; d1,d2,i,v,kk=voro(225,r); T=(r.random((kk,2))-.5)*2; h=h+(v[...,0]*T[i][...,0]+v[...,1]*T[i][...,1])*5+fbm(5,3,r)*.2; st=6
    else: a=np.sin(X/S*2*np.pi*96); b=np.sin(Y/S*2*np.pi*96); h=np.where(((X/S*96).astype(int)+(Y/S*96).astype(int))%2>0,np.abs(a),np.abs(b))*.55+fbm(60,2,r)*.4+fbm(6,3,r)*.3; st=6
    h=h-blur(h,40); h=h/(h.std()*5.2)+.5; nx,ny=normal(np.clip(h,0,1),st*1.5); return np.clip(np.dstack([h,nx*.5+.5,ny*.5+.5]),0,1)
if __name__=='__main__':
    with Pool(4) as p: dt=p.map(detay,range(len(SINIF)),1); res=[] if '--detay' in sys.argv else p.map(run,list(enumerate(NAMES)),1)
    D=np.zeros((4*S,4*S,3),np.uint8)
    for i,d in enumerate(dt): D[i//4*S:i//4*S+S,i%4*S:i%4*S+S]=(d*255+.5).astype(np.uint8)
    Image.fromarray(D).save(f'{ROOT}/public/img/detay.webp',quality=82,method=4)
    if '--detay' in sys.argv: sys.exit()
    cols=8; rows=(len(NAMES)+cols-1)//cols; A=np.zeros((rows*S,cols*S,4),np.uint8); N=np.full((rows*S,cols*S,3),128,np.uint8); avg={}
    for i,(a,n) in enumerate(res):
        y,x=(i//cols)*S,(i%cols)*S; A[y:y+S,x:x+S]=(np.clip(a,0,1)*255+.5).astype(np.uint8); N[y:y+S,x:x+S]=(np.clip(n,0,1)*255+.5).astype(np.uint8); m=a[...,3]>.5; avg[NAMES[i]]=[int(v*255) for v in a[...,:3][m].mean(0)]
    Image.fromarray(A).save(f'{ROOT}/public/img/albedo.webp',quality=84,method=4,alpha_quality=80); Image.fromarray(N).save(f'{ROOT}/public/img/surface.webp',quality=80,method=4)
    json.dump({'size':S,'cols':cols,'names':NAMES,'avg':avg,'dt':[SN.get(n,0) for n in NAMES]},open(f'{ROOT}/src/data/layers.json','w'))
    if len(sys.argv)>1: Image.fromarray(A[...,:3]).resize((cols*230,rows*230),Image.LANCZOS).save(sys.argv[1],quality=85)
    print(len(NAMES),A.shape,os.path.getsize(f'{ROOT}/public/img/albedo.webp')//1024,os.path.getsize(f'{ROOT}/public/img/surface.webp')//1024,'KB')
