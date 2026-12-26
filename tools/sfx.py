"""DraBornSurvival ses efektleri — tamamı sentez. Tek mp3 şeridi + zaman tablosu üretir."""
import numpy as np, json, os, subprocess
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
SR=44100; OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','client'); g=np.random.default_rng(5)
T=lambda d:np.arange(int(d*SR))/SR
nz=lambda d:g.normal(size=int(d*SR))
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x)
def lp(x,a,o=2): return sosfilt(butter(o,a,'low',fs=SR,output='sos'),x)
def hp(x,a,o=2): return sosfilt(butter(o,a,'high',fs=SR,output='sos'),x)
def env(d,a=.004,k=6): t=T(d); return np.minimum(1,t/a)*np.exp(-t*k/d)
def sweep(f0,f1,d,k=1,ph=0): t=T(d); f=f1+(f0-f1)*np.exp(-t*k*4/d); return np.sin(2*np.pi*np.cumsum(f)/SR+ph)
def mixs(*a):
    n=max(int(o*SR)+len(x) for o,x in a); y=np.zeros(n)
    for o,x in a: i=int(o*SR); y[i:i+len(x)]+=x
    return y
def drive(x,k): return np.tanh(x*k)
def verb(x,d=.6,w=.25):
    n=int(d*SR); ir=g.normal(size=n)*np.exp(-np.arange(n)/SR*6/d); ir=lp(ir,4200); from scipy.signal import fftconvolve; y=fftconvolve(x,ir/np.sqrt((ir**2).sum())); y[:len(x)]+=x/w*1; return y*w
def voice(d,f0,f1,form,rough=.5,vib=6,k=2.4,a=.06):
    t=T(d); f=np.linspace(f0,f1,len(t))*(1+.04*np.sin(2*np.pi*vib*t)+.05*lp(nz(d),14)*8); p=np.cumsum(f)/SR; src=(2*(p%1)-1)+rough*nz(d)*.7; src*=1+.6*np.sign(np.sin(2*np.pi*p*.5))*rough
    y=sum(bp(src,c*.86,c*1.16)*w for c,w in form); return y*np.minimum(1,t/a)*np.exp(-t*k/d)*np.minimum(1,(d-t)/.05)
def growl(d,f,k=1): return drive(voice(d,f*1.2,f*.8,[(260*k,1),(620*k,.8),(1250*k,.4),(2600*k,.15)],.9),2.2)
def whoosh(d,lo,hi,k=2):
    t=T(d); e=np.sin(np.pi*(t/d)**.8)**k; n=nz(d); a=bp(n,lo,lo*2.2); b=bp(n,hi,min(hi*2,18000)); m=np.sin(np.pi*t/d); return e*(a*(1-m)+b*m*1.4)
def thud(f,d=.2,k=7): return sweep(f*2.6,f,d,2.5)*env(d,.001,k)
def crunch(d,lo,hi,grain=60):
    x=nz(d); gt=np.zeros(int(d*SR)); 
    for i in g.integers(0,len(gt),int(grain*d*4)): gt[i]=g.random()
    q=lp(gt,220)*40; return bp(x*q,lo,hi)*env(d,.002,5)
def bell(fs,d,k=5): t=T(d); return sum(np.sin(2*np.pi*f*t)*np.exp(-t*(k+i*1.6)/d)/(1+i*.4) for i,f in enumerate(fs))
def pluck(f,d=.5): t=T(d); return (np.sin(2*np.pi*f*t)+.4*np.sin(4*np.pi*f*t)+.18*np.sin(6.01*np.pi*f*t))*env(d,.002,7)
S={}
for i in range(3):
    S[f'step_grass{i}']=crunch(.16,900+i*150,5200,90)*.7+lp(nz(.16),300)*env(.16,.003,9)*.5; S[f'step_stone{i}']=bp(nz(.12),700+i*160,2600)*env(.12,.001,12)+thud(120+i*10,.12,9)*.5; S[f'step_wood{i}']=thud(190+i*22,.16,8)+bp(nz(.1),500,1600)*env(.1,.001,12)[:int(.1*SR)].sum()*0 if False else thud(190+i*22,.16,8)+bp(nz(.16),500,1600)*env(.16,.001,14)*.6
    S[f'step_sand{i}']=crunch(.2,1800+i*300,8000,160)*.8; S[f'step_snow{i}']=crunch(.22,500+i*80,3400,240)*1.1
    S[f'dig_stone{i}']=mixs((0,bp(nz(.2),900+i*200,5200)*env(.2,.001,12)),(0,thud(150+i*15,.18)*.9),(.0,bell([1900+i*170,3110,4720],.14,8)*.16)); S[f'dig_wood{i}']=mixs((0,thud(170+i*20,.2,6)),(0,bp(nz(.18),600,2600)*env(.18,.001,11)*.9)); S[f'dig_soft{i}']=mixs((0,crunch(.22,400,3800,120)),(0,thud(95+i*8,.16)*.6))
    S[f'swing{i}']=whoosh(.24+i*.02,420+i*90,2400+i*300)*1.2; S[f'hit{i}']=mixs((0,thud(78+i*9,.26,6)*1.4),(0,drive(bp(nz(.12),500,3600)*env(.12,.0006,9)*2.2,1.6)),(.012,crunch(.18,700,4800,130)*.9),(0,sweep(900,160,.06)*env(.06,.0005,5)*.7))
    S[f'zombie{i}']=verb(growl(.95+i*.2,92-i*13),.5,.4); S[f'spider{i}']=mixs(*[(j*.045+g.random()*.012,bp(nz(.05),2600+i*400,7400)*env(.05,.001,7)*(1-j*.07)) for j in range(9)],(0,voice(.45,520,330,[(1900,1),(3600,.7)],1,30)*1.4))
S['swing_heavy']=whoosh(.42,190,1200,2)*1.5; S['swing_fast']=whoosh(.15,900,4600)*1.1; S['stab']=whoosh(.16,1500,6200,3)
S['crit']=mixs((0,S['hit0']*1.1),(0,bell([1480,2217,3322,4980],.5,7)*.4),(.0,whoosh(.2,900,5200)*.5)); S['slam']=mixs((0,thud(42,.8,5)*2),(0,lp(nz(.7),420)*env(.7,.002,6)*2.4),(.02,crunch(.5,300,3000,160)*1.2)); S['parry']=mixs((0,bell([2093,3140,4410,6270],.6,7)*.7),(0,bp(nz(.05),3000,9000)*env(.05,.0005,7)))
S['hurt']=mixs((0,voice(.32,210,140,[(620,1),(1150,.7),(2500,.25)],.35,5,3,.01)*1.6),(0,thud(90,.2)*.8)); S['die']=verb(mixs((0,voice(.9,220,85,[(560,1),(1020,.7),(2300,.2)],.4,4,2.6)*1.6),(.5,thud(60,.5)*1.3)),.8,.4)
S['bow_draw']=bp(nz(.45),300,1300)*np.linspace(.1,1,int(.45*SR))**2*(.6+.4*np.sign(np.sin(2*np.pi*31*T(.45))))*.6; S['bow']=mixs((0,pluck(118,.3)*1.1),(0,whoosh(.26,900,4200)*.9)); S['arrow_hit']=mixs((0,thud(170,.14,8)),(0,bp(nz(.07),1400,5200)*env(.07,.0006,8)),(.02,np.sin(2*np.pi*205*T(.25))*np.sin(2*np.pi*27*T(.25))*env(.25,.002,7)*.5))
t=T(.7); S['cast']=verb(mixs((0,sum(np.sin(2*np.pi*f*(1+.5*t)*t) for f in(330,495,660,990))*env(.7,.08,5)*.35),(0,whoosh(.6,700,5200)*.7)),.7,.45); S['fire']=mixs((0,lp(nz(.8),900)*env(.8,.02,5)*1.8),(0,whoosh(.5,240,1700)*1.2),(.05,crunch(.6,1200,6500,70)*.5)); S['ice']=verb(mixs(*[(j*.035,bell([2100+g.integers(0,2400),4300+g.integers(0,1800)],.4,9)*.35) for j in range(7)],(0,hp(nz(.3),4200)*env(.3,.002,8)*.5)),.8,.5); S['heal']=verb(mixs(*[(j*.08,pluck(f,.7)*.5) for j,f in enumerate((523,659,784,1047,1319))]),1,.5); S['zap']=drive(mixs((0,hp(nz(.35),1200)*env(.35,.0005,6)*np.abs(lp(nz(.35),90)*12)),(0,sweep(2400,120,.3)*env(.3,.001,6))),2)
S['explode']=mixs((0,thud(36,1.4,5)*2.4),(0,drive(lp(nz(1.6),900)*env(1.6,.002,6)*3,1.4)),(.03,crunch(1.1,300,3600,140)*1.3)); S['roar_storm']=verb(mixs((0,drive(voice(3.4,46,30,[(110,1.4),(230,1),(410,.7),(900,.3)],1,3,1.4,.4),3)*1.2),(.2,drive(voice(2.8,71,44,[(180,1),(520,.6),(1300,.25)],1,5,1.6,.5),2)),(0,lp(nz(3.4),140)*env(3.4,.5,3)*3)),2.2,.4)
S['roar_moon']=verb(mixs((0,drive(voice(2.3,150,58,[(340,1),(780,1),(1650,.6),(3300,.3)],1,9,1.7,.12),2.6)),(.05,drive(voice(2,308,120,[(900,1),(2100,.6)],.8,11,2.2,.2),1.8)*.6)),1.8,.42); S['roar_beast']=verb(drive(voice(1.8,88,52,[(210,1.2),(520,1),(1100,.5)],1,7,1.8,.1),2.8),1.2,.4); S['howl']=verb(voice(2.8,300,420,[(480,1.2),(900,.6),(1800,.2)],.12,5,1.2,.5)*1.4,2.4,.5)
S['pull']=np.sin(2*np.pi*np.cumsum(55+20*np.sin(2*np.pi*1.5*T(2.4)))/SR)*np.sin(np.pi*T(2.4)/2.4)*1.1+bp(nz(2.4),160,900)*np.sin(np.pi*T(2.4)/2.4)*(.6+.4*np.sin(2*np.pi*7*T(2.4))); S['warn']=mixs((0,bell([196,293,392,588],1.4,4)*.5),(0,thud(49,1,5)))
S['click']=mixs((0,pluck(880,.08)*.5),(0,bp(nz(.03),2000,7000)*env(.03,.0005,7)*.5)); S['open']=mixs((0,whoosh(.2,700,3000)*.5),(.05,pluck(587,.25)*.4),(.1,pluck(880,.3)*.4)); S['close']=mixs((0,pluck(880,.2)*.35),(.06,pluck(587,.25)*.35)); S['error']=mixs((0,pluck(196,.18)*.7),(.09,pluck(165,.24)*.7)); S['pickup']=mixs((0,pluck(988,.1)*.45),(.05,pluck(1480,.16)*.45)); S['coin']=mixs((0,bell([2637,5274],.3,7)*.35),(.06,bell([3520,7040],.4,7)*.35))
S['level']=verb(mixs(*[(j*.09,pluck(f,.9)*.6) for j,f in enumerate((392,523,659,784,1047))],(.36,bell([1047,1568,2093,3136],1.4,4)*.4)),1.4,.45); S['quest']=verb(mixs((0,pluck(587,.5)*.6),(.12,pluck(880,.5)*.6),(.24,pluck(1175,.9)*.7)),1,.4); S['craft']=mixs((0,bell([1240,2480,3890],.3,9)*.6),(0,thud(150,.12)),(.16,bell([1390,2780,4100],.35,9)*.6),(.16,thud(160,.12))); S['upgrade']=verb(mixs((0,S['craft']),(.3,S['level']*.7)),1,.45); S['eat']=mixs(*[(j*.14,crunch(.1,700,4200,150)*(1-.15*j)) for j in range(4)]); S['drink']=mixs(*[(j*.17,sweep(300,620,.11)*env(.11,.01,4)*.7) for j in range(3)])
S['splash']=mixs((0,bp(nz(.6),400,5200)*env(.6,.01,6)),(.05,sweep(700,260,.2)*env(.2,.01,5)*.4)); S['dash']=whoosh(.32,320,2600,1)*1.3; S['wing']=mixs((0,lp(nz(.35),520)*np.sin(np.pi*T(.35)/.35)**2*2.6),(0,whoosh(.35,200,900)*.6)); S['shoot']=mixs((0,sweep(1100,240,.22)*env(.22,.002,5)*.7),(0,whoosh(.25,900,4200)*.6)); S['pop']=sweep(300,900,.09)*env(.09,.003,4)*.8; S['thunder']=drive(lp(nz(2.8),340)*env(2.8,.01,5)*(1+np.abs(lp(nz(2.8),7)*22))*1.5,1.5); S['animal']=voice(.55,330,250,[(700,1),(1300,.5)],.12,7,2,.05)*1.2; S['chirp']=mixs(*[(j*.09,sweep(3200+j*250,4300,.07)*env(.07,.01,3)*.35) for j in range(4)]); S['drake']=verb(mixs((0,voice(.4,620,900,[(1100,1),(2300,.6)],.15,14,2.4,.03)*1.2),(.02,whoosh(.3,900,3600)*.25)),.4,.6); S['chest']=mixs((0,thud(130,.2)),(.05,bp(nz(.35),300,1200)*np.sin(np.pi*T(.35)/.35)*(.5+.5*np.sign(np.sin(2*np.pi*23*T(.35))))*.7),(.36,thud(170,.18)))
pos=0; buf=[]; tab={}
for k,x in S.items():
    x=np.asarray(x,float); x=x/(np.abs(x).max()+1e-9)*.92; e=min(200,len(x)//4); x[-e:]*=np.linspace(1,0,e); tab[k]=[round(pos/SR,4),round(len(x)/SR,4)]; pad=np.zeros(int(.07*SR)); buf+=[x,pad]; pos+=len(x)+len(pad)
y=np.concatenate(buf); wavfile.write('/tmp/sfx.wav',SR,(y*32000).astype(np.int16)); subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/sfx.wav','-ac','1','-codec:a','libmp3lame','-b:a','96k',f'{OUT}/public/audio/sfx.mp3'],check=True); json.dump(tab,open(f'{OUT}/src/data/sfx.json','w')); print(len(S),f'{pos/SR:.0f}s',os.path.getsize(f'{OUT}/public/audio/sfx.mp3')//1024,'KB')
