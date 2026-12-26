"""DraBornSurvival özgün müzikleri. Besteler bu dosyada nota olarak yazılıdır; MuseScore General (MIT) ile seslendirilir. Ana tema ve dev savaşları muzik.py'dedir."""
import mido, random, subprocess, os, sys, tempfile, numpy as np
from multiprocessing import Pool
from scipy.io import wavfile
from scipy.signal import fftconvolve, butter, sosfilt
from muzik import usta, yanki, flt
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','client','public','audio'); SF='/usr/share/sounds/sf3/MuseScore_General_Full.sf3'; TPB=480
SC={'min':[0,2,3,5,7,8,10],'maj':[0,2,4,5,7,9,11],'dor':[0,2,3,5,7,9,10],'mix':[0,2,4,5,7,9,10],'hij':[0,1,4,5,7,8,10],'phr':[0,1,3,5,7,8,10],'hmin':[0,2,3,5,7,8,11],'lyd':[0,2,4,6,7,9,11]}
class Song:
    def __init__(s,bpm,root,scale,seed=1): s.bpm=bpm;s.root=root;s.sc=SC[scale];s.ev=[];s.ch={};s.r=random.Random(seed);s.end=0
    def deg(s,d,o=0):  # 1 tabanlı derece
        d-=1; return s.root+12*(d//7+o)+s.sc[d%7]
    def inst(s,name,prog,vol=100,pan=64,rev=60):
        c=len(s.ch); c+= (c>=9); s.ch[name]=c; s.ev+=[(0,0,mido.Message('program_change',channel=c,program=prog)),(0,0,mido.Message('control_change',channel=c,control=7,value=vol)),(0,0,mido.Message('control_change',channel=c,control=10,value=pan)),(0,0,mido.Message('control_change',channel=c,control=91,value=rev))]
    def n(s,name,p,t,d,v=80,hum=1):
        c=9 if name=='dr' else s.ch[name]; t=max(0,t+s.r.gauss(0,.008)*hum); v=max(1,min(127,int(v+s.r.gauss(0,4)*hum))); s.ev+=[(t,1,mido.Message('note_on',channel=c,note=int(p),velocity=v)),(t+d*.97,0,mido.Message('note_off',channel=c,note=int(p)))]; s.end=max(s.end,t+d)
    def mel(s,name,txt,t,o=0,v=85,leg=1):
        for tok in txt.split():
            a,b=tok.split(':'); b=float(b)
            if a!='-':
                acc=a.count('#')-a.count('b'); a=a.strip('#b'); s.n(name,s.deg(int(a),o)+acc,t,b*leg,v+s.r.randint(-4,6))
            t+=b
        return t
    def chord(s,d,o=0,add=()): return [s.deg(d+k,o) for k in (0,2,4)]+[s.deg(d+k,o) for k in add]
    def pad(s,name,ch,t,d,v=60):
        for p in ch: s.n(name,p,t,d,v)
    def arp(s,name,ch,t,d,step,pat,v=62):
        i=0; x=0
        while x<d-1e-6:
            k=pat[i%len(pat)]
            if k is not None: s.n(name,ch[k%len(ch)]+12*(k//len(ch)),t+x,step*1.6,v+(8 if i%4==0 else 0))
            i+=1; x+=step
    def dr(s,pat,t,step,note,v=90):
        for i,c in enumerate(pat):
            if c!='.': s.n('dr',note,t+i*step,.2,v+(18 if c=='X' else -14 if c=='o' else 0))
    def save(s,f):
        m=mido.MidiFile(ticks_per_beat=TPB); tr=mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(s.bpm))); last=0
        for t,_,e in sorted(s.ev,key=lambda e:(e[0],e[1])): k=int(t*TPB); tr.append(e.copy(time=max(0,k-last))); last=max(last,k)
        m.save(f)
def render(s,name,gain=.9,rev=2.6,wet=.24,low=0,fade=2.2):
    with tempfile.TemporaryDirectory() as d:
        s.save(d+'/a.mid'); subprocess.run(['fluidsynth','-ni','-r','44100','-g','0.5','-R','0','-C','0','-F',d+'/a.wav',SF,d+'/a.mid'],check=True,capture_output=True)
        sr,x=wavfile.read(d+'/a.wav'); x=x.astype(np.float64)/32768; L=int((s.end*60/s.bpm+rev+.6)*sr); x=x[:L]; x=np.pad(x,((0,max(0,L-len(x))),(0,0)))
        ir=yanki(rev); w=np.stack([fftconvolve(flt(x[:,i],'high',160),ir[:,i])[:L] for i in(0,1)],1); y=x*(1-wet*.3)+w*wet*.9; y[:400]*=np.linspace(0,1,400)[:,None]
        return usta(y,name,-14.5 if name=='win' else -17.5,fade)
def day():
    s=Song(98,55,'mix',2); [s.inst(*a) for a in [('gt',24,96,46),('fl',73,96,72),('pz',45,88,84),('str',48,70,56),('harp',46,84,90),('cl',71,84,60),('bs',32,92,64),('mar',12,70,40)]]; A=[1,7,4,1,1,7,4,5]; t=0
    m1="5:1 6:.5 5:.5 3:1 1:1 2:1.5 3:.5 2:2 4:1 5:.5 4:.5 3:1 2:1 1:3 -:1 5:1 6:.5 8:.5 9:1 8:1 7:1.5 6:.5 5:2 6:1 5:.5 4:.5 3:1 4:1 5:3 -:1"
    m2="8:1.5 9:.5 10:1 9:1 7:2 9:1 7:1 8:1.5 6:.5 4:1 6:1 5:3 -:1 3:.5 5:.5 8:1 10:1 8:1 9:1.5 8:.5 7:2 6:.5 8:.5 6:1 4:1 2:1 5:3 -:1"
    for rep,(ml,nm,o) in enumerate([(None,'',0),(m1,'fl',1),(m2,'cl',0),(m1,'fl',1),(m2,'fl',1)]):
        for i,c in enumerate(A if rep else A[:4]):
            b=t+i*4; ch=s.chord(c,0); s.arp('gt',ch,b,4,.5,[0,2,1,3,2,1,4,2],58); s.n('bs',s.deg(c,-2)+12,b,1.5,74); s.n('bs',s.deg(c+4,-2)+12,b+2,1.5,64)
            if rep: s.pad('str',ch,b,4,34+rep*3)
            if rep>1: s.arp('pz',s.chord(c,1),b,4,1,[None,2,None,1],60); s.dr('X.o.x.oo',b,.5,70 if rep%2 else 69,46)
            if rep>2: s.arp('harp',s.chord(c,1),b,4,.25,[0,1,2,3],40); s.dr('X..x..x.',b,.5,64,62)
        if ml: s.mel(nm,ml,t,o,80); 
        if rep==4: s.mel('mar',m1,t,1,46)
        t+=32 if rep else 16
    s.pad('gt',s.chord(1,0),t,4,56); s.pad('str',s.chord(1,0),t,4,40); return render(s,'day',.8,2.2,.2)
def night():
    s=Song(64,45,'min',3); [s.inst(*a) for a in [('pad',89,84,64),('cel',8,88,84),('vc',42,96,46),('cho',53,64,72),('harp',46,78,88),('low',43,84,60)]]; A=[1,6,4,5,1,3,6,7]; t=0
    m="5:3 3:1 4:2 6:2 5:1.5 4:.5 3:2 2:4 1:2 5:2 7:1.5 6:.5 5:2 6:2 4:1 3:1 2:4"
    for rep in range(3):
        for i,c in enumerate(A):
            b=t+i*4; s.pad('pad',s.chord(c,1),b,4,44); s.n('low',s.deg(c,-1),b,4,52); s.arp('cel',s.chord(c,2,(6,)),b,4,1 if rep==0 else .5,[0,2,1,3,None,2,3,None],40)
            if rep==2: s.pad('cho',s.chord(c,1),b,4,40)
        if rep: s.mel('vc',m,t,1 if rep==1 else 1,76); 
        if rep==2: s.mel('harp',m,t+.5,2,44)
        t+=32
    s.pad('pad',s.chord(1,1),t,6,40); return render(s,'night',.72,4,.4)
def desert():
    s=Song(92,50,'hij',4); [s.inst(*a) for a in [('sit',104,80,46),('oud',24,100,60),('ney',77,96,76),('str',48,68,60),('bs',43,90,64),('dul',15,70,86)]]; t=0
    r1="1:.5 1:.25 2:.25 3:.5 2:.5 1:.5 1:.5 5:1"; m1="5:1.5 6:.25 5:.25 4:1 3:1 4:.5 3:.5 2:.5 3:.5 1:2 3:1 4:.5 5:.5 6:1 5:.5 4:.5 5:3 -:1 8:1.5 7:.25 6:.25 7:1 5:1 6:.5 5:.5 4:.5 3:.5 4:2 3:.5 4:.5 3:.5 2:.5 3:1 2:1 1:3 -:1"
    for rep in range(4):
        for i in range(8):
            b=t+i*4; c=[1,1,4,1,1,7,2,1][i]; s.mel('oud',r1,b,0,76); s.n('bs',s.deg(c,-1),b,3,66); s.dr('X..x.xo.X..x.x.x',b,.25,64,66); s.dr('..o...o...o...oo',b,.25,54,40)
            if rep>0: s.dr('X.....X...X.....',b,.25,41,72)
            if rep>1: s.pad('str',[s.deg(c,0),s.deg(c+4,0),s.deg(c,1)],b,4,42)
            if rep==3: s.mel('dul',r1,b,1,50)
        if rep: s.mel('ney' if rep!=2 else 'sit',m1,t,1 if rep!=2 else 0,84)
        t+=32
    s.pad('str',[s.deg(1),s.deg(5)],t,4,44); return render(s,'desert',.8,2.6,.26)
def cave():
    s=Song(56,49,'phr',5); [s.inst(*a) for a in [('pad',95,84,64),('vib',11,84,86),('low',43,96,60),('gls',98,60,40),('cho',52,60,70),('kal',108,70,90)]]; t=0
    for i in range(22):
        c=[1,1,2,1,6,5,2,1][i%8]; b=i*4; s.pad('pad',s.chord(c,0),b,4.2,46); s.n('low',s.deg(1,-1),b,4,58)
        for k in range(s.r.randint(2,4)): s.n('vib',s.deg(s.r.choice([1,3,5,7,8,10]),1),b+s.r.choice([0,.5,1,1.5,2,3,3.5]),3,s.r.randint(34,58))
        if i%2: s.n('gls',s.deg(c+4,1),b+1,3,36)
        if i%4==3: s.pad('cho',s.chord(c,0),b,4,44)
        if i>8: s.arp('kal',s.chord(c,1),b,4,.75,[0,None,2,1,None,3],38)
    return render(s,'cave',.72,5,.5,.2)
def win():
    s=Song(112,50,'maj',8); [s.inst(*a) for a in [('br',61,112,60),('tb',57,104,70),('str',48,96,50),('tim',47,112,60),('bell',14,96,74),('harp',46,96,84)]]
    s.mel('br',"1:.33 1:.33 1:.34 5:1 4:.5 5:.5 8:3",0,1,110); s.mel('tb',"1:1 3:1 4:.5 5:.5 5:3",0,0,100); s.pad('str',s.chord(1,1),1,1,90); s.pad('str',s.chord(4,1),2,1,90); s.pad('str',s.chord(1,1,(7,)),3,3.5,96); s.arp('harp',s.chord(1,1),3,2,.125,list(range(12)),76); s.n('tim',38,0,1,110); s.n('tim',45,1,1,100); s.n('tim',38,3,2,118); s.n('bell',74,3,3,96); s.n('dr',49,3,2,96); return render(s,'win',.9,1.8,.22,fade=1)
F=[day,night,desert,cave,win]
def go(f): return f()
if __name__=='__main__':
    with Pool(2) as p:
        for r in p.imap_unordered(go,F): print(r,flush=True)
