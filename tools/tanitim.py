"""GitHub sayfasının görselleri: hareketli bölüm şeritleri, düğmeler ve çerçeveli portreler. Yalnız oyunun kendi dokularını kullanır.
Çalıştırma: pip install pillow numpy fonttools brotli && python tools/tanitim.py [serit|dugme|portre ...]
Klip: python tools/tanitim.py klip <çıktı.webp> <kareler_%02d.png> <kare sayısı> <ms> <en> <nitelik> [logo]  → ucu başına yumuşakça bağlanan hareketli WebP"""
import os,sys,json,math,random,tempfile
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageFont
from fontTools.ttLib import TTFont
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');IMG=R+'/client/public/img/';DOC=R+'/docs/';SRT=R+'/tools/serit/'
renk=lambda h:np.array([int(h[i:i+2],16) for i in (1,3,5)],float)/255
def yazi(boy,w=700):
    p=os.path.join(tempfile.gettempdir(),f'drabornbaslik-{w}.ttf')
    if not os.path.exists(p): t=TTFont(f'{R}/client/font/drabornbaslik-{w}.woff2');t.flavor=None;t.save(p)
    return ImageFont.truetype(p,boy)
def doseme(ad,W,H,ox,oy):
    a=np.asarray(Image.open(SRT+ad).convert('RGBA'),float)/255;n=a.shape[0];return a[np.ix_((np.arange(H)+oy)%n,(np.arange(W)+ox)%n)]
P=Image.open(IMG+'portre.webp').convert('RGBA');J=json.load(open(R+'/client/src/data/icons.json'))['portre'];PN=384;PC=P.size[0]//PN
def portre(k): i=J[k];return P.crop((i%PC*PN,i//PC*PN,i%PC*PN+PN,i//PC*PN+PN))
def kaydet(kareler,ad,ms,q): kareler[0].save(DOC+ad+'.webp',save_all=True,append_images=kareler[1:],duration=ms,loop=0,quality=q,method=6,kmin=0,kmax=0);print(ad,kareler[0].size,len(kareler),os.path.getsize(DOC+ad+'.webp')//1024,'KB')
def parilti(L,yar): return np.asarray(Image.fromarray((np.clip(L,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(yar)),float)/255
def govde(W,H,kes,ic=0):
    m=Image.new('L',(W*2,H*2),0);d=ImageDraw.Draw(m);c=kes*2;i=ic*2;d.polygon([(c+i*.4,i),(W*2-1-i,i),(W*2-1-i,H*2-1-c-i*.4),(W*2-1-c-i*.4,H*2-1-i),(i,H*2-1-i),(i,c+i*.4)],fill=255);return np.asarray(m.resize((W,H),Image.LANCZOS),float)/255
def sahne(ad,metin,rk,W,H,N,ms,q,boy,tx,simge=None,kes=22,n=30,dolu=None,orta=False,alt=''):
    """dolu: düğmelerde kor yerine parlak metal zemin rengi"""
    rnd=random.Random(ad);A=renk(rk);ac=A*.45+.55;Y,X=np.mgrid[0:H,0:W].astype(float);u=X/W;v=Y/H
    tas=doseme('zemin.webp',W,H,rnd.randrange(640),rnd.randrange(640))[...,:3];kor=doseme('kor.webp',W,H,rnd.randrange(640),rnd.randrange(640));L=kor[...,:3].max(2)*kor[...,3]
    taban=tas*(1.5-v[...,None]*.75)+A*(.10*np.exp(-((u-.06)/.2)**2)+.05*(1-v))[...,None]
    if dolu is not None: g=renk(dolu);taban=(A*(1-v)[...,None]+g*v[...,None])*(.86+tas*1.6);L=L*.35
    m=govde(W,H,kes);ic=govde(W,H,kes,3);kenar=np.clip(m-ic,0,1);ici=parilti(kenar,7)*m
    F=yazi(boy);tm=Image.new('L',(W,H),0);d=ImageDraw.Draw(tm);bb=d.textbbox((0,0),metin,font=F);x0=tx if not orta else (W+tx-bb[2])//2;y0=(H-(bb[1]+bb[3]))//2-(1 if not alt else 13);d.text((x0,y0),metin,font=F,fill=255);T=np.asarray(tm,float)/255
    km=Image.new('L',(W,H),0);ImageDraw.Draw(km).text((x0,y0+3),metin,font=F,fill=255,stroke_width=5,stroke_fill=255);K=np.asarray(km.filter(ImageFilter.GaussianBlur(1.4)),float)/255;G=parilti(K,15)
    if alt:
        am=Image.new('L',(W,H),0);f2=yazi(int(boy*.42),400);d=ImageDraw.Draw(am);w2=d.textlength(alt,font=f2);d.text((x0+(bb[2]-w2)/2 if orta else x0,y0+bb[3]+4),alt,font=f2,fill=255);AT=np.asarray(am,float)/255;AG=parilti(AT,3)
    y1,y2=bb[1]+y0,bb[3]+y0;tv=np.clip((Y-y1)/(y2-y1),0,1)[...,None];yz=(1-tv)*np.minimum(1,A*.25+.8)+tv*np.minimum(1,A*1.08+.04)
    if dolu is not None: yz=np.ones((H,W,3))*[1,.98,.94]
    kv=[(rnd.uniform(.02,.99)*W,rnd.uniform(.25,1.15)*H,rnd.uniform(.5,1.15)*H,rnd.uniform(-26,26),rnd.random(),rnd.uniform(1.1,2.9),rnd.uniform(.5,1)) for _ in range(n)]
    med=None
    if simge:
        r=H//2-9;cx,cy=H//2+20,H//2;D=np.hypot(X-cx,Y-cy);dm=np.clip(r-D,0,1);s=2*r;p=portre(simge).crop((26,14,358,346)).resize((s,s),Image.LANCZOS);pa=np.zeros((H,W,4));pa[cy-r:cy+r,cx-r:cx+r]=np.asarray(p,float)/255;halka=np.clip(3.2-abs(D-r+1),0,1);aci=np.arctan2(Y-cy,X-cx);dg=np.exp(-(np.clip(D-r,0,99)/11)**2)*(D>r-1);zm=(A*.62)[None,None]*np.clip(1.15-D/r,0,1)[...,None]+tas*.5;med=(dm,pa,halka,aci,dg,zm)
    cikti=[]
    for k in range(N):
        t=k/N;w=2*math.pi;nabiz=.42+.58*(.5+.5*np.sin(w*(t-u*1.6+v*.25)))**1.5;o=taban.copy()
        o+=(L*nabiz)[...,None]*(A*1.15*(1-L[...,None]*.55)+ac*L[...,None]*.75);o+=parilti(L*nabiz,6)[...,None]*A*.55
        I=np.zeros((H,W))
        for x,y,yl,sx,f,b,g in kv:
            a=(t+f)%1;px,py=x+sx*a+5*math.sin(w*(a*2+f)),y-yl*a;s=math.sin(math.pi*a)**.8*g;bo=int(b*4)+2;xa,xb,ya,yb=max(0,int(px)-bo),min(W,int(px)+bo+1),max(0,int(py)-bo),min(H,int(py)+bo+1)
            if xa<xb and ya<yb: dd=(X[ya:yb,xa:xb]-px)**2+(Y[ya:yb,xa:xb]-py)**2;I[ya:yb,xa:xb]+=s*(np.exp(-dd/(b*b*.6))+.28*np.exp(-dd/(b*b*5)))
        I=np.clip(I,0,1.3)[...,None];o=o*(1-np.clip(I,0,1)*.6)+I*(A*.7+np.array([.5,.36,.16])*.8)
        o=o*(1-.72*G[...,None]*(.9 if dolu is None else .35))+G[...,None]*A*(.13+.05*math.sin(w*t));o=o*(1-K[...,None]*(.86 if dolu is None else .5))
        c=(t*1.5-.25)*W;par=np.exp(-((X+Y*.6-c)/46)**2)[...,None]*(1 if t<.84 else 0);o=o*(1-T[...,None])+T[...,None]*np.clip(yz+par*.75,0,1.0)
        if alt: o=o*(1-.45*AG[...,None]);o=o*(1-AT[...,None])+AT[...,None]*[1,.95,.86]
        o+=par*(.05 if dolu is None else .22)
        gz=np.exp(-((((u+v*.12)-(t*1.3-.15))/.055)**2));o=o*(1-kenar[...,None])+kenar[...,None]*np.clip(A*.75+gz[...,None]*.9,0,1);o+=ici[...,None]*A*(.5+gz*1.1)[...,None]
        if med: dm,pa,halka,aci,dg,zm=med;o+=dg[...,None]*A*(.5+.22*math.sin(w*t));o=o*(1-dm[...,None])+dm[...,None]*(zm*(1-pa[...,3:])+pa[...,:3]*pa[...,3:]);hz=np.exp(-(((aci/w-t+.5)%1-.5)/.11)**2)+np.exp(-(((aci/w-t)%1-.5)/.11)**2);o=o*(1-halka[...,None])+halka[...,None]*np.clip(A*.85+hz[...,None]*.7,0,1)
        cikti.append(Image.fromarray((np.clip(np.dstack([o,m]),0,1)*255+.5).astype('uint8'),'RGBA'))
    kaydet(cikti,ad,ms,q)
SERIT=[('diyar','Diyar','#7ddc5a','drake'),('kahramanlar','Altı Kahraman','#ff8a3a','c_sovalye'),('devler','On Kadim Dev','#ff4b3a','b_mordahan'),('gece','Dişli Ay','#ffb02e','b_ay_alev'),('raylar','Köyler ve Raylar','#e8a04a','drake'),('afet','Doğal Afetler','#58b4ff','b_ay_firtina'),('zanaat','Zanaat ve Harita','#ffc64a','c_demirci'),('dostlar','Dostlarınla Oyna','#39d6b0','c_yaban'),('eglence','Eğlence Modu','#ff6ab8','b_oburgok'),('baslatici','Başlatıcı','#7fc4ff','c_okcu'),('tuslar','Tuşlar ve Ayarlar','#b6e34a','c_bilge'),('gelistirme','Geliştirme','#c0a27c','b_kozkabuk')]
SINIF=dict(sovalye='#ff6a36',golge='#b0508c',okcu='#35c97a',bilge='#4d9bff',yaban='#22c3a0',demirci='#ffb52e')
DEV=dict(buzboynuz='#7fe3ff',akrepsah='#2ff0d8',kozkabuk='#ff7a2a',vorlun='#ff3b4e',oburgok='#3dffe0',volkarth='#a86bff',mordahan='#4fc8ff',ulukoru='#ffc23a',alazka='#ff6a1e',disliay='#ff5a6a',ay_buz='#8fe0ff',ay_alev='#ff8a2a',ay_kum='#f0c56a',ay_lav='#ff4a1e',ay_firtina='#7a9cff',ay_kuf='#8ae04a',zeval='#ffc04a',ay_goz='#c65cff',ay_ejder='#ff7a3a',ay_cark='#e0a34a',ay_gonca='#ff6aa8')
def cerceve(k,rk,ad,n=256):
    W=384;A=renk(rk);Y,X=np.mgrid[0:W,0:W].astype(float);tas=np.asarray(Image.open(SRT+'zemin.webp').convert('RGB').crop((40,60,40+W,60+W)),float)/255;kor=np.asarray(Image.open(SRT+'kor.webp').convert('RGBA').crop((90,120,90+W,120+W)),float)/255;L=kor[...,:3].max(2)*kor[...,3]
    d=np.hypot(X-W/2,Y-W*.44)/(W*.62);o=tas*1.3+A*(np.clip(1-d,0,1)**1.25*.85)[...,None]+L[...,None]*A*.7;p=np.asarray(portre(k),float)/255;g=parilti(p[...,3],16);o+=g[...,None]*A*.28;o=o*(1-p[...,3:])+p[...,:3]*p[...,3:]
    m=Image.new('L',(W*2,W*2),0);ImageDraw.Draw(m).rounded_rectangle((0,0,W*2-1,W*2-1),104,fill=255);m=np.asarray(m.resize((W,W),Image.LANCZOS),float)/255;i=Image.new('L',(W*2,W*2),0);ImageDraw.Draw(i).rounded_rectangle((16,16,W*2-17,W*2-17),90,fill=255);i=np.asarray(i.resize((W,W),Image.LANCZOS),float)/255
    kn=np.clip(m-i,0,1);o+=parilti(kn,12)[...,None]*A*.8;isik=np.clip(1.25-(X+Y)/W*.62,.35,1.25)[...,None];o=o*(1-kn[...,None])+kn[...,None]*np.clip(A*isik+np.clip(isik-.85,0,1)*.8,0,1)
    Image.fromarray((np.clip(np.dstack([o,m]),0,1)*255+.5).astype('uint8'),'RGBA').resize((n,n),Image.LANCZOS).save(DOC+ad+'.webp',quality=88,method=6)
def klip(cik,kalip,n,ms,en,q,logo=''):
    n,ms,en,q=int(n),int(ms),int(en),int(q);a=[np.asarray(Image.open(kalip%i).convert('RGB'),float) for i in range(n)];g=max(5,n//5);s=[]
    for i in range(n-g): k=1-(i+1)/(g+1) if i<g else 0;k=k*k*(3-2*k);s.append(a[i]*(1-k)+a[n-g+i]*k if k else a[i])
    h,w=a[0].shape[:2];boy=round(en*h/w);L=None
    if logo: L=Image.open(IMG+'logo.webp').convert('RGBA');lw=int(en*.33);L=L.resize((lw,lw*L.size[1]//L.size[0]),Image.LANCZOS);X=np.linspace(0,1,en)[None,:];Y=np.linspace(0,1,boy)[:,None];G=(np.clip(1-X/.5,0,1)*np.clip(1-Y/.62,0,1))**.8*.62
    f=[]
    for z in s:
        i=Image.fromarray(np.clip(z,0,255).astype('uint8')).resize((en,boy),Image.LANCZOS)
        if L: i=Image.fromarray((np.asarray(i,float)*(1-G[...,None])).astype('uint8'));i.paste(L,(int(en*.028),int(boy*.065)),L)
        f.append(i)
    f[0].save(cik,save_all=True,append_images=f[1:],duration=ms,loop=0,quality=q,method=6,kmin=0,kmax=0);print(cik,f[0].size,len(f),os.path.getsize(cik)//1024,'KB')
if __name__=='__main__':
    a=sys.argv[1:]
    if a and a[0]=='klip': klip(*a[1:]);sys.exit()
    is_=a or ['serit','dugme','portre']
    for k,m,r,s in SERIT:
        if 'serit' in is_ or 'b-'+k in is_: sahne('b-'+k,m,r,1120,116,20,100,76,58,142,s)
    if 'dugme' in is_:
        sahne('d-web','Tarayıcıda Oyna','#ff8a2a',720,150,20,80,80,58,0,None,20,16,'#b5260e',True,'kurulum yok, hemen başla');sahne('d-apk',"Android'e İndir",'#4fd06a',720,150,20,80,80,58,0,None,20,16,'#0d6b4c',True,'imzalı APK, kendini günceller')
    if 'portre' in is_:
        for k,r in SINIF.items(): cerceve('c_'+k,r,'sinif-'+k)
        for k,r in DEV.items(): cerceve('b_'+k,r,'dev-'+k.replace('_','-'))
