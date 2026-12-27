// Telefon çizim yolu: sahne doğrudan tuvale çizilir (kenarlar MSAA ile temiz), ton eşleme gölgelendiricide yapılır; saydamlık kanalı parlama maskesidir.
// Pahalı ve yavaş değişen işler (ortam ışığı, sis, bulut gölgesi, nokta ışıklar) köşede; güneş, yüzey kabartması, parıltı ve yansıma pikselde hesaplanır.
import { GOKK } from './glsl'; import { LAYERS } from '../data/blocks';
const L = (n: string) => LAYERS.names.indexOf(n) + '.';
/** GOLGE / ISIK tanımlı değilse bu işlerin kodu, dokusu ve köşe verisi hiç derlenmez: kapalı ayar gerçekten bedavadır */
const COM = (p: string) => /*glsl*/`
precision ${p} float; precision highp int;
#ifdef ISIK
const float uIs=1.;
#define KES 0.
#else
const float uIs=0.;
/* doğrudan yolda keskinleştirme geçişi yoktur; aynı netlik doku seviyesinden gelir */
#define KES -.4
#endif
#ifdef GOLGE
uniform highp float uShOn;uniform highp sampler2DShadow uSh0,uSh1;uniform highp mat4 uShM0,uShM1;
#define GV(y) y highp vec4 vS,vS2;
#define SHP(w,N) shP(w,N,vS,vS2)
#define SHF(a,b) shF(a,b)
#else
const float uShOn=0.;
#define GV(y)
#define SHP(w,N)
#define SHF(a,b) 1.
#endif
uniform highp mat4 projectionMatrix,viewMatrix,modelMatrix;
uniform highp float uTime,uWet,uSnowA,uNight,uFog,uFogH,uShR,uWind,uFlashSky,uUnder,uCloud,uAurora,uRad,uSat,uGokk,uKap;
uniform highp vec3 uSunDir,uSunCol,uAmbS,uAmbG,uZen,uHor,uGlow,uEye,uFogTint,uTint; uniform highp vec4 uPL[8]; uniform highp vec3 uPLc[8]; uniform highp int uPLn; uniform highp vec4 uPull;
uniform mediump sampler2D uNoise;
highp float h13(highp vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
highp float h12(highp vec2 p){highp vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
`;
/** ton eşleme + renk: tam yoldaki son geçişin ucuz karşılığı */
export const OUT = /*glsl*/`
#ifndef ISIK
/* doğrudan yol: kenar kararması ayrı geçiş yerine burada, birkaç işlemle */
uniform highp vec4 uVg;uniform mediump float uVk;
#endif
vec3 outL(vec3 x){x*=uTint*.6;x=clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);float l=dot(x,vec3(.2126,.7152,.0722)),mx=max(x.r,max(x.g,x.b)),sa=(mx-min(x.r,min(x.g,x.b)))/max(mx,.001);x=mix(vec3(l),x,uSat-.22*smoothstep(.5,1.,sa)*smoothstep(.1,.6,l));x=clamp(mix(x,x*x*(3.-2.*x),.26),0.,1.);x=sqrt(x);x*=1.16-.16*x;
#ifndef ISIK
 highp vec2 vc=gl_FragCoord.xy*uVg.xy-uVg.zw;mediump float vt=clamp(dot(vc,vc)*.7143-.1429,0.,1.);x*=1.-uVk*vt*vt*(3.-2.*vt);
#endif
 return x;}
/** son renk + parlama payı (portrede kapsama) */
#ifdef ISIK
vec4 cik(vec3 x){float g=max(x.r,max(x.g,x.b))-1.75;return vec4(outL(x),max(uKap,clamp(g*.2,0.,1.)));}
#else
vec4 cik(vec3 x){return vec4(outL(x),1.);}
#endif
`;
export const VS = COM('highp') + /*glsl*/`
vec3 windOff(vec3 w,float k,float ph){float t=uTime*(1.1+uWind);vec3 o=vec3(sin(t*1.7+w.x*.35+w.z*.21+ph),0.,cos(t*1.3+w.z*.31+ph)*.6)*k*(.06+.11*uWind);if(uPull.w>.01){vec3 d=uPull.xyz-w;float l=length(d);o+=d/l*k*min(uPull.w*.06,2.)*smoothstep(120.,10.,l)*(.7+.3*sin(uTime*9.+ph));}return o;}
vec3 skyL(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-h*3.4));float s=max(dot(d,uSunDir),0.),q=s*s;c+=uGlow*(q*q*s*.32*(1.-h*.6)+pow(s,40.)*.5);return c+uFlashSky*vec3(.6,.7,1.);}
vec4 fogL(vec3 w){vec3 v=w-uEye;float l=length(v);vec3 d=v/max(l,.001);if(uUnder>.5)return vec4(vec3(.015,.14,.2)*(.25+length(uAmbS)),1.-exp(-l*.055));float f=1.-exp(-pow(l*uFog,1.6));float hf=uFogH*exp(-max(w.y-46.,0.)*.045)*(1.-exp(-l*.011));f=clamp(f+hf*(1.-f),0.,1.);vec3 sk=skyL(normalize(vec3(d.x,max(d.y,0.)*.6+.02,d.z)));return vec4(mix(sk,uFogTint*(uHor*.7+uZen*.3+.02),min(uFogH*.6,.75)),f);}
/** gölge haritası konumları; w: kenarda solma (1 = bu haritada gölge yok) */
#ifdef GOLGE
void shP(vec3 w,vec3 N,out vec4 a,out vec4 b){a=b=vec4(.5,.5,0.,1.);if(uShOn<.5)return;vec3 p=(uShM0*vec4(w+N*.055,1.)).xyz;vec2 e=abs(p.xy-.5);a=vec4(p.xy,p.z-.00034,clamp(smoothstep(.4,.475,max(e.x,e.y))+step(1.,p.z),0.,1.));if(uShOn<1.5)return;p=(uShM1*vec4(w+N*.26,1.)).xyz;e=abs(p.xy-.5);b=vec4(p.xy,p.z-.0011,clamp(smoothstep(.42,.49,max(e.x,e.y))+step(1.,p.z),0.,1.));}
#endif
/** gökte kayan bulutların yere düşen gölgesi */
float bulG(vec3 w){return uIs<.5?1.:1.-.5*smoothstep(.5,.68,textureLod(uNoise,(w.xz-uSunDir.xz*w.y)*.0019+uTime*vec2(.0021,.0011),0.).r+(uCloud-.34)*.35)*(1.-uNight);}
vec3 ptL(vec3 w,vec3 N){vec3 c=vec3(0);for(int i=0;i<uPLn;i++){vec3 d=uPL[i].xyz-w;float l=length(d);if(l<uPL[i].w){float a=1.-l/uPL[i].w;c+=(max(dot(N,d/max(l,.01)),0.)*.8+.2)*uPLc[i]*a*a;}}return c;}
vec3 ambL(vec3 N,float sky,float blk,float ao,vec3 w){float sk=sky*sky*(.4+.6*sky),b=blk*blk*(.35+.65*blk);return mix(uAmbG,uAmbS,N.y*.5+.5)*sk*ao+vec3(1.55,.86,.4)*b*2.1*(.55+.45*ao)*(.96+.04*sin(uTime*7.+w.x))+ptL(w,N)+.01*ao;}
`;
/** heykel yüzeyi: malzemeye göre ince doku (metal çizikleri, deri gözeneği, kumaş örgüsü), oyuklarda kir, kenarlarda aşınma */
/** pul: bazalt pullu devler için hücreli yüzey; öteki modellerin gölgelendiricisi bu yükü hiç taşımaz */
export const YUZV = /*glsl*/`
/** yüzey sınıfları: ölçek, renk karşıtlığı, kabartma, pürüz oynaması */
const vec4 YS[16]=vec4[16](vec4(1.1,.8,.9,.3),vec4(1.3,.8,.9,.2),vec4(1.3,.9,.8,.2),vec4(1.2,.9,.8,.3),vec4(.9,1.,1.,.2),vec4(1.2,.4,.4,.3),vec4(1.3,.26,.24,.4),vec4(1.1,.62,.55,.4),vec4(2.1,.62,.6,.1),vec4(3.1,.6,.95,.45),vec4(1.35,1.,.85,.2),vec4(3.2,1.3,1.3,.4),vec4(1.8,.66,.7,.4),vec4(2.,1.14,1.2,.4),vec4(1.25,.85,.75,.3),vec4(1.,.7,1.5,.5));
flat out mediump vec4 vYs;flat out mediump float vYk;uniform highp float uYz;
float yuzS(float y){float k=floor(y*255.+.5),r=floor(k/16.);k-=r*16.;vYk=k;vYs=YS[int(k)];return r/15.;}
`;
export const YUZ = (pul: boolean) => /*glsl*/`
void yuzD(inout vec3 c,inout vec3 N,inout float ro,float me,float em,float ao,highp vec3 p,vec3 No,vec4 Y,float kl){if(em>.2)return;float te=me>.01&&me<.055?.3:1.;vec3 an=No*No;an*=an;float us=step(.62*(an.x+an.y+an.z),an.y),yw=an.x/(an.x+an.z+1e-4);
 highp vec3 q=p*Y.x;vec3 t1=texture(uDet,vec3(us>.5?q.xz:q.zy,kl)).xyz,t2=texture(uDet,vec3(us>.5?q.zx*.37:q.xy,kl)).xyz,dt=mix(t2,t1,us>.5?.72:yw);
 mediump vec4 a=texture(uNoise,vec2(p.x+p.z*.71,p.y-p.z*.33)*1.35);float d=dt.x;c*=mix(1.,mix(.46,1.42,d),Y.y*te)*mix(1.,.7+.6*a.r,te);c*=mix(1.,.12+.88*smoothstep(.24,.6,d),clamp(Y.y*3.-3.,0.,1.));c=mix(c*vec3(.46,.38,.36),c,smoothstep(.34,.9,ao));if(me>.3)c*=1.+.35*smoothstep(.62,.9,a.g);
 vec2 n1=t1.yz-.5,n2=t2.yz-.5;vec3 dn=us>.5?vec3(n1.x+n2.y*.4,0.,n1.y+n2.x*.4):vec3(n2.x*(1.-yw),mix(n2.y,n1.y,yw),n1.x*yw);N=normalize(N+(vec3(a.b,a.a,a.b)-.5)*mix(.36,.14,me)*te+dn*Y.z*te);
 if(me>.055&&me<.078){float t=texture(uNoise,vec2(atan(p.x,p.z+.02)*1.9,p.y*.55+p.z*.4)).g;t=smoothstep(.25,.75,t);c*=mix(.42,1.34,t);N=normalize(N+vec3(p.z,0.,-p.x)*(t-.5)*3.);}else if(me>.078&&me<.1){float t=texture(uNoise,vec2((p.x+p.z)*1.15,p.y*.17)).g*.6+texture(uNoise,vec2((p.x-p.z)*2.9+.3,p.y*.4)).g*.4;t=smoothstep(.3,.7,t);c*=mix(.58,1.2,t);N=normalize(N+vec3(.7,0.,.7)*(t-.5)*.5);}
${pul ? ` else if(me>=.1&&me<.12){highp vec3 q=p*1.9,f0=floor(q-.5);float d1=9.,d2=9.;vec3 mr=vec3(0);float id=0.;for(int i=0;i<8;i++){highp vec3 g=f0+vec3(i&1,(i>>1)&1,i>>2);vec3 h=fract(sin(vec3(dot(g,vec3(12.7,31.1,7.4)),dot(g,vec3(26.9,18.3,24.6)),dot(g,vec3(11.3,27.1,12.4))))*437.58);vec3 r=g+.5+(h-.5)*.62-q;float l=dot(r,r);if(l<d1){d2=d1;d1=l;mr=r;id=h.x;}else if(l<d2)d2=l;}
 float e=sqrt(d2)-sqrt(d1),k=smoothstep(.03,.24,e);c*=mix(.34,.86+.42*id,k)*(1.+.35*smoothstep(.2,.5,e));N=normalize(N-vec3(mr.x*.35,mr.y,mr.z*.35)*(1.1-.5*k));ro=mix(.95,ro-.12,k);}` : ''}
 ro=clamp(ro+(a.g-.5)*.26+(.5-dt.x)*Y.w,.1,1.);}
/** çevre yansıması: parlak ufuk kuşağı, koyu zemin; metal bu karşıtlıkla metal görünür */
vec3 cevre(float ry,float gok,vec3 yer){vec3 s=ry>0.?mix(uHor*1.3+uGlow*.22,uZen*1.35+uAmbS*.3,smoothstep(0.,.6,ry)):mix(uHor*.85,uAmbG*.55,smoothstep(0.,-.22,ry));return s*gok+yer*.3;}
`;
/** korun akışı: parlayan yüzeylerde soğuyan kabuk ve altından kayan sıcak damarlar */
export const KOR = /*glsl*/`vec3 korC(vec3 c,highp vec3 p,float e,float kl){if(e<.14||kl>14.5)return c;float a=texture(uNoise,vec2(p.x*.13+p.z*.09,p.y*.13-p.z*.06-uTime*.018)).r,b=texture(uNoise,vec2(p.z*.31-p.y*.12+uTime*.024,p.x*.31+p.y*.22-uTime*.05)).g;float n=a*.6+b*.4,k=smoothstep(.36,.62,n),h=smoothstep(.56,.74,n);return mix(c,c*mix(.07,1.25,k)+c.r*vec3(.35,.3,.16)*h*step(c.b,c.r),uKor);}`;
export const FS = COM('mediump') + OUT + /*glsl*/`
/** yakın harita dört örnekle yumuşatılır, uzak harita tek örnek */
#ifdef GOLGE
float shF(highp vec4 a,highp vec4 b){if(uShOn<.5)return 1.;float n=1.,f=1.;highp float r=uShR;if(a.w<1.){n=(texture(uSh0,a.xyz+vec3(-.4,.9,0.)*r)+texture(uSh0,a.xyz+vec3(.9,.4,0.)*r)+texture(uSh0,a.xyz+vec3(.4,-.9,0.)*r)+texture(uSh0,a.xyz+vec3(-.9,-.4,0.)*r))*.25;if(a.w<=0.)return n;}if(uShOn>1.5&&b.w<1.)f=mix(texture(uSh1,b.xyz),1.,b.w);return mix(n,f,a.w);}
#endif
/** yüzey parıltısı (GGX) */
float par(vec3 N,vec3 H,float lh,float ro){highp float a=ro*ro,q=a*a,nh=max(dot(N,H),0.),d=nh*nh*(q-1.)+1.;return min(q/(3.14159*d*d)*.25/max(lh,.1),14.);}
`;
// ───── arazi ─────
export const terrV = (leaf: boolean, uzak = false) => VS + /*glsl*/`
in uvec3 aD; const vec3 FN[6]=vec3[6](vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0),vec3(0,0,1),vec3(0,0,-1));
const vec3 FU[6]=vec3[6](vec3(0,0,-1),vec3(0,0,1),vec3(1,0,0),vec3(1,0,0),vec3(1,0,0),vec3(-1,0,0));
const vec3 FV[6]=vec3[6](vec3(0,1,0),vec3(0,1,0),vec3(0,0,-1),vec3(0,0,1),vec3(0,1,0),vec3(0,1,0));
const float DT[${LAYERS.names.length}]=float[${LAYERS.names.length}](${LAYERS.dt.map(v => v + '.').join(',')});
out highp vec2 vT; GV(out) out highp vec3 vB,vV; out mediump vec2 vC; out mediump vec4 vA,vF; flat out mediump vec4 vK,vE; flat out mediump vec3 vTi,vL,vUp,vSg;
void main(){uint a=aD.x,b=aD.y,f=(a>>18)&7u;float ao=float((a>>21)&3u)/3.;uint c=(a>>23)&3u;vC=vec2(c==1u||c==2u?1.:0.,c>=2u?1.:0.);vec3 p=vec3(float(a&31u),float((a>>5)&255u),float((a>>13)&31u));vec3 w=p+vec3(float(aD.z&255u)-64.,0.,float((aD.z>>8)&255u)-64.)*16.;w+=(FU[f]*(vC.x*2.-1.)+FV[f]*(vC.y*2.-1.))*.0007*length(w-uEye);
${leaf && !uzak ? ' w+=windOff(w,.35,0.);' : ''}
 vec3 N=FN[f],T,B;if(f<2u){vT=vec2(p.z,-p.y);T=vec3(0,0,1);B=vec3(0,-1,0);}else if(f<4u){vT=p.xz;T=vec3(1,0,0);B=vec3(0,0,1);}else{vT=vec2(p.x,-p.y);T=vec3(1,0,0);B=vec3(0,-1,0);}vT*=.25;
 float ly=float(b&255u),sky=float((b>>8)&31u)/30.,blk=float((b>>13)&31u)/30.;vec3 tn=vec3(float((b>>18)&31u)/31.,float((b>>23)&31u)/31.,float((b>>28)&15u)/15.);tn*=tn*1.32;
 float A=mix(.24,1.,ao*(.5+.5*ao));
#ifdef LEAF
 A=mix(.5,1.,A);
#endif
 float d=length(w-uEye);uint e=(a>>25)&15u;float k=smoothstep(60.,14.,d);vE=vec4(float(e&1u),float((e>>1)&1u),float((e>>2)&1u),float((e>>3)&1u))*k;
 float big=textureLod(uNoise,w.xz*.011+w.y*.009,0.).r;vK=vec4(ly,((a>>30)&1u)==1u?1.:0.,((a>>29)&1u)==1u?1.:0.,ly==${L('lava')}?1.:0.);vTi=tn;
 vA=vec4(ambL(N,sky,blk,A,w),smoothstep(.12,.7,sky)*bulG(w));vTi*=.8+.4*big;vB=w-N*.5;SHP(w,N);vF=fogL(w);vL=vec3(dot(T,uSunDir),dot(B,uSunDir),dot(N,uSunDir));vec3 v=uEye-w;vV=vec3(dot(T,v),dot(B,v),dot(N,v));vUp=vec3(T.y,B.y,N.y);vSg=vec3(dot(FU[f],T),dot(FV[f],B),DT[b&255u]+(N.y>.5&&sky>.88?.5:0.));
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
/** kip: 0 düz blok, 1 delikli yaprak, 2 uzak (dolu) yaprak */
export const terrF = (kip: number) => FS + /*glsl*/`
in highp vec2 vT; GV(in) in highp vec3 vB,vV; in mediump vec2 vC; in mediump vec4 vA,vF; flat in mediump vec4 vK,vE; flat in mediump vec3 vTi,vL,vUp,vSg; out vec4 o; uniform mediump sampler2DArray uAlb,uSrf,uDet;
void main(){highp vec2 uv=vT;float ly=vK.x,sn=floor(vSg.z),ust=step(.25,fract(vSg.z));vec3 tn=vK.y>.5?vTi:vec3(1.);
${kip ? '' : ` if(vK.z>.5){float n=texture(uNoise,vec2(uv.x*1.7,floor(vB.y)*.13)).r*.55+texture(uNoise,vec2(uv.x*7.,.3)).g*.3;if(vC.y>.86-n*.62){ly=0.;sn=2.;tn=vTi;}}
 if(vK.w>.5)uv+=vec2(sin(uTime*.12+uv.y*3.),uTime*.03)*.12;`}
 vec4 al=texture(uAlb,vec3(uv,ly),KES);
${kip === 1 ? ' if(al.a<.45)discard;' : ''}
 vec3 s=texture(uSrf,vec3(uv,ly)).xyz;vec2 nm=(s.xy*2.-1.)*1.2;highp float di=length(vV);
 float h=h13(floor(vB));vec3 c=al.rgb*tn*(.92+.16*h);${kip === 2 ? 'c*=.45+.55*al.a;' : ''}
${kip ? '' : ` float dk=1.-smoothstep(8.,30.,di);if(dk>.01){if(abs(sn-5.)<.5)dk*=.42;vec3 q=texture(uDet,vec3(uv*2.,sn)).xyz;nm+=(q.yz*2.-1.)*.62*dk;c*=1.+(q.x-.5)*.85*dk;}`}
 vec4 e=vE*clamp(1.-vec4(vC.x,1.-vC.x,vC.y,1.-vC.y)*11.,0.,1.);float ed=max(max(e.x,e.y),max(e.z,e.w));
 float ro=min(s.z*2.,1.),em=max(s.z-.52,0.)*2.08;
${kip ? ' vec3 n=normalize(vec3(nm*.7,1.)),V=vV/di;' : ` if(em>0.)ro=.4;nm+=vec2(e.y-e.x,e.w-e.z)*vSg.xy*.95;c*=1.+ed*.16;
 if(uSnowA>0.&&ust>.5&&vK.w<.5){float k=smoothstep(1.-uSnowA,1.2-uSnowA,h*.3+.35+.25*s.x);c=mix(c,vec3(.84,.9,.98),k*.88);ro=mix(ro,.7,k);}
 if(uWet>0.&&vA.w>.4&&vK.w<.5){c*=1.-.36*uWet*(.4+.6*ust);ro=mix(ro,.34,uWet*.65);if(ust>.5){float pd=smoothstep(.5,.6,texture(uNoise,vB.xz*.06).g)*uWet;highp vec2 rp=vB.xz*2.6;float rt=fract(uTime*1.4+h12(floor(rp))),rd=length(fract(rp)-.5);float rg=sin((rd-rt*.5)*40.)*smoothstep(.12,.0,abs(rd-rt*.5))*(1.-rt);nm=mix(nm,vec2(rg*.3),pd);ro=mix(ro,.05,pd);c*=1.-.4*pd;}}
 vec3 n=normalize(vec3(nm,1.)),V=vV/di;`}
 float nl=${kip ? 'abs(dot(n,vL))*.5+.3+.75*pow(max(dot(-V,vL),0.),4.)' : 'max(dot(n,vL),0.)'};float sh=nl>0.&&vA.w>.01?SHF(vS,vS2)*vA.w:0.;
 vec3 r=c*(vA.rgb*(1.+(dot(n,vUp)-vUp.z)*.45)+uSunCol*(nl*sh));
${kip ? '' : ` if(uIs>.5){vec3 H=normalize(V+vL);float lh=dot(vL,H),nv=max(dot(n,V),0.),f=1.-nv,f2=f*f;f=f2*f2*f;if(sh>0.)r+=uSunCol*(par(n,H,lh,max(ro,.08))*nl*sh*.13);float ry=2.*nv*dot(n,vUp)-dot(V,vUp);r+=mix(uHor,uZen,smoothstep(0.,.75,abs(ry)))*((.04+(1.-ro)*f*.75)*(1.-ro)*vA.w)*(ry>0.?1.:.3);}
 if(em>0.)r+=al.rgb*em*(vK.w>.5?3.6+.8*sin(uTime*1.3+uv.x*2.8+uv.y*2.):2.4+.4*sin(uTime*1.7+vB.x+vB.y));`}
 o=cik(mix(r,vF.rgb,vF.a));}`;
// ───── çim, çiçek (kart yok: eleme yapılmaz) ve yaprak kartları ─────
export const folV = (kart: boolean) => VS + /*glsl*/`
in vec3 position; in vec4 aC,aL,aT; out mediump vec3 vC; out mediump vec4 vF; ${kart ? 'out highp vec2 vU; flat out mediump float vLy; GV(out) out mediump vec3 vSn;' : ''}
void main(){vec3 w=(modelMatrix*vec4(position,1.)).xyz;w+=windOff(w,aC.a*${kart ? '1.6' : '2.6'},aL.w*9.);${kart ? '' : 'w.y-=2.2*(1.-smoothstep(.7,1.8,length(w-uEye)));'}vec2 n=(aT.zw-.502)*2.1;vec3 N=${kart ? 'vec3(0.,1.,0.)' : 'normalize(vec3(n.x,1.,n.y))'};vec3 c=aC.rgb*aC.rgb;
 vec3 am=ambL(N,aL.x,aL.y,1.,w);
#ifdef GOLGE
 vec4 S,S2;shP(w,N,S,S2);
#endif
 float sv=smoothstep(.12,.7,aL.x)*bulG(w),nl=max(dot(N,uSunDir),0.);vec3 V=normalize(uEye-w);vec3 su=uSunCol*sv*(nl*.85+.7*(.25+.8*pow(max(dot(-V,uSunDir),0.),4.))*.5);
${kart ? ' vLy=floor(aL.z*255.+.5);vU=aT.xy*255./128.;vC=c*1.32*am;vSn=c*1.32*su;\n#ifdef GOLGE\n vS=S;vS2=S2;\n#endif\n' : ' float sh=1.;\n#ifdef GOLGE\n if(uShOn>.5){float f=uShOn>1.5&&S2.w<1.?mix(textureLod(uSh1,S2.xyz,0.),1.,S2.w):1.;sh=S.w<1.?mix(textureLod(uSh0,S.xyz,0.),f,S.w):f;}\n#endif\n vC=c*(am+su*sh);if(aL.x+aL.y>1.99)vC+=c*1.5;'}
 vF=fogL(w);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
export const folF = (kart: boolean) => FS + (kart ? /*glsl*/`in mediump vec3 vC,vSn;in mediump vec4 vF;in highp vec2 vU;flat in mediump float vLy;GV(in) out vec4 o;uniform mediump sampler2DArray uAlb;void main(){vec4 a=texture(uAlb,vec3(vU,vLy));if(a.a<.36)discard;o=cik(mix(a.rgb*(vC+vSn*SHF(vS,vS2)),vF.rgb,vF.a));}` : /*glsl*/`in mediump vec3 vC;in mediump vec4 vF;out vec4 o;void main(){o=cik(mix(vC,vF.rgb,vF.a));}`);
// ───── su ─────
export const watV = (uzak: boolean) => VS + (uzak ? 'in vec3 position;' : 'in vec3 position; in vec4 aC,aL; in float aF;') + /*glsl*/`
out highp vec3 vW; out mediump vec4 vC,vL,vF; out mediump vec3 vB; flat out mediump float vK;
void main(){vec3 w=(modelMatrix*vec4(position,1.)).xyz;${uzak ? 'vC=vec4(.9,0.,0.,0.);vL=vec4(1.,0.,0.,0.);vK=0.;' : 'if(aF<.5)w.y+=(sin(w.x*.6+uTime*1.3)+cos(w.z*.5+uTime*1.1))*.035*(1.+uWind)*(1.-aC.a);vC=aC;vL=aL;vK=aF;'}
 vec3 V=normalize(uEye-w);float d=vC.r*15.9;vec3 ab=exp(-d/max(V.y,.25)*vec3(.42,.12,.085));vec3 body=mix(vec3(.012,.12,.19),vec3(.08,.42,.42),ab.b);vB=body*((uAmbS*.55+uSunCol*max(uSunDir.y,0.)*.22)*vL.x+vec3(1.6,.9,.4)*vL.y*vL.y);vL.w=ab.g;vW=w;vF=fogL(w);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
export const watF = (uzak: boolean) => FS + /*glsl*/`in highp vec3 vW;in mediump vec4 vC,vL,vF;in mediump vec3 vB;flat in mediump float vK;out vec4 o;${uzak ? 'uniform mediump sampler2D uMask;' : ''}
void main(){${uzak ? 'vec2 mk=texture(uMask,vW.xz/2048.+.5).rg;if(mk.r>.5||mk.g<.5)discard;' : ''}highp vec3 v=uEye-vW;highp float di=length(v);vec3 V=v/di;
${uzak ? '' : ` if(vK>.5){float n=texture(uNoise,vec2((vW.x+vW.z)*.22,vW.y*.05+uTime*.55)).r,m=texture(uNoise,vec2((vW.x+vW.z)*.5,vW.y*.09+uTime*.9)).g;float f=smoothstep(.42,.72,n*.6+m*.5);vec3 c=mix(vec3(.05,.3,.42),vec3(.85,.97,1.),f)*(uAmbS*vL.x*1.1+uSunCol*.22*vL.x+vec3(1.,.6,.3)*vL.y);o=vec4(outL(mix(c,vF.rgb,vF.a)),.62+.35*f);return;}
 if(!gl_FrontFacing){o=vec4(outL(uHor*.5+vec3(.02,.12,.16)),.8);return;}`}
 vec4 t0=texture(uNoise,vW.xz*.055+uTime*vec2(.013,-.011)),t1=texture(uNoise,vW.xz*.16+uTime*vec2(-.021,.019));vec2 e=(t0.ba-.5)*.95+(t1.ba-.5)*.75;e*=1.-.6*smoothstep(30.,400.,di);vec3 N=normalize(vec3(e.x,1.35,e.y));
 float q=1.-max(dot(N,V),0.),q2=q*q,fr=.03+.97*q2*q2*q;vec3 R=reflect(-V,N);float ry=abs(R.y);vec3 sk=mix(uHor,uZen,1.-exp2(-ry*4.9));float rs=max(dot(vec3(R.x,ry,R.z),uSunDir),0.);sk+=uGlow*rs*rs*rs*rs*.3;
 float sh=1.;
#ifdef GOLGE
 highp vec4 S0=vec4(.5,.5,0.,1.),S1=S0;if(uShOn>.5){highp vec3 p=(uShM0*vec4(vW,1.)).xyz;highp vec2 q0=abs(p.xy-.5);S0=vec4(p-vec3(0.,0.,.0005),clamp(smoothstep(.4,.475,max(q0.x,q0.y))+step(1.,p.z),0.,1.));if(uShOn>1.5){p=(uShM1*vec4(vW,1.)).xyz;q0=abs(p.xy-.5);S1=vec4(p-vec3(0.,0.,.0012),clamp(smoothstep(.42,.49,max(q0.x,q0.y))+step(1.,p.z),0.,1.));}}sh=shF(S0,S1);
#endif
 vec3 c=mix(vB,sk*max(vL.x*vL.x,.03),fr);highp float sp=pow(rs,380.);c+=uSunCol*(sp*6.*sh*vL.x);
 float wv=sin(uTime*1.1-vC.g*7.+t0.r*6.)*.5+.5,fo=max(smoothstep(.62,1.05,vC.g*(.55+.5*t0.r+.28*wv)),vC.a*.35);c=mix(c,(uAmbS*.8+uSunCol*.3*sh)*vL.x+vec3(1.,.6,.3)*vL.y*.6,fo*.85);
 o=vec4(outL(mix(c,vF.rgb,vF.a)),clamp(1.-vL.w*.92+fr+fo,.35,1.));}`;
// ───── ufuk ─────
/** uzak arazi rengi: blok basamakları, ağaç kümeleri, sarp yerde kaya; parlak düz renk yerine doğal, solgun ton */
export const UFUK = /*glsl*/`
vec3 ufukC(vec3 c,highp vec3 w,vec3 N,float l,out vec3 n2,out float ao){vec4 a=texture(uNoise,w.xz*.0043),b=texture(uNoise,w.xz*.021),d=texture(uNoise,w.xz*.083);float g=dot(c,vec3(.3,.6,.1));c=mix(vec3(g),c,.84);
 float k=smoothstep(.93,.74,N.y),yk=1.-smoothstep(260.,620.,l);highp float st=fract(w.y*.31+b.r*1.7+d.r*.5);float cz=smoothstep(.0,.35,st)*smoothstep(1.,.75,st);
 float ag=smoothstep(.5,.62,b.g*.62+d.r*.38+(a.r-.5)*.5)*(1.-k);c*=mix(1.,.5+.35*d.g,ag*.8);c*=.52+.38*a.g+.3*b.r;vec3 ky=vec3(g)*vec3(.95,.9,.86)*(.6+.5*d.b);c=mix(c,ky,k*.45);c*=mix(1.,.8+.24*cz,yk*(.2+.8*k));
 n2=normalize(N+vec3(b.b-.5,0.,b.a-.5)*1.1+vec3(d.b-.5,0.,d.a-.5)*(.5+ag*.9)*yk);ao=1.-ag*.25;return c;}
`;
export const farV = VS + /*glsl*/`in vec3 position,normal,aCol;out mediump vec3 vC,vN;out mediump vec4 vF;out highp vec4 vX;void main(){vec3 w=(modelMatrix*vec4(position,1.)).xyz;vX=vec4(w,length(w-uEye));vN=normalize(normal);vC=aCol*aCol;vF=fogL(w);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
export const farF = FS + UFUK + /*glsl*/`in mediump vec3 vC,vN;in mediump vec4 vF;in highp vec4 vX;out vec4 o;uniform mediump sampler2D uMask;void main(){if(texture(uMask,vX.xz/2048.+.5).r>.5)discard;vec3 n;float ao;vec3 c=ufukC(vC,vX.xyz,normalize(vN),vX.w,n,ao);
 float bu=uIs<.5?1.:1.-.5*smoothstep(.5,.68,texture(uNoise,(vX.xz-uSunDir.xz*vX.y)*.0019+uTime*vec2(.0021,.0011)).r+(uCloud-.34)*.35)*(1.-uNight);o=cik(mix(c*(uSunCol*max(dot(n,uSunDir),0.)*bu+mix(uAmbG,uAmbS,n.y*.5+.5)*ao),vF.rgb,vF.a));}`;
// ───── karakter, canavar, eşya ─────
export const entV = (inst: boolean, bones: number) => VS + YUZV + /*glsl*/`
in vec3 position,normal; in vec4 aC,aM; ${inst ? 'in mat4 aI; in vec4 aP;' : `uniform highp mat4 uB[${bones}]; uniform highp vec4 uLit,uFlash;`}
out mediump vec3 vN,vC,vA,vNo; out mediump vec4 vM,vF,vV; GV(out) out highp vec3 vO; ${inst ? '' : 'out highp vec3 vD;'}
void main(){mat4 m=${inst ? 'modelMatrix*aI' : 'uB[int(aM.w*255.+.5)]'};vec3 w=(m*vec4(position,1.)).xyz;vec3 N=normalize(mat3(m)*normal);vec2 lit=${inst ? 'aP.xy' : 'uLit.xy'};float ao=mix(.3,1.,aC.a);vN=N;vNo=normal;vC=aC.rgb*aC.rgb;vM=vec4(aM.x,yuzS(aM.y),aM.z,ao);vO=position*length(m[0].xyz)*uYz;
 vA=ambL(N,lit.x,lit.y,1.,w);vV=vec4(normalize(uEye-w),smoothstep(.12,.7,lit.x));SHP(w,N);vF=fogL(w);${inst ? 'vM.x*=1.+aP.z;' : 'vD=w-uEye;vM.x*=uLit.z;'}gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
export const entF = (inst: boolean, pul = false) => FS + 'uniform mediump sampler2DArray uDet;flat in mediump vec4 vYs;flat in mediump float vYk;' + YUZ(pul) + /*glsl*/`in mediump vec3 vN,vC,vA,vNo;in mediump vec4 vM,vF,vV;GV(in) in highp vec3 vO;out vec4 o;${inst ? '' : 'in highp vec3 vD;uniform highp vec4 uLit,uFlash;uniform highp float uDis,uKor;uniform highp vec3 uRim,uDisC;' + KOR}
void main(){${inst ? '' : 'float dn=1.;if(uDis>0.){dn=h13(floor(vO*18.));if(dn<uDis)discard;}'}
 vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=normalize(vV.xyz),N0=N;float ro=vM.y,me=vM.z,ao=vM.w;vec3 c=vC;yuzD(c,N,ro,me,vM.x,ao,vO,vNo,vYs,vYk);float nl=dot(N,uSunDir),sh=vV.w>.01&&nl>-.2?SHF(vS,vS2)*vV.w:0.,nv=max(dot(N,V),0.),fr=1.-nv,f3=fr*fr*fr;
 vec3 su=uSunCol*sh;float mt=smoothstep(.2,.6,me);vec3 r=c*(1.-mt*.85)*(vA*ao*(.82+.36*N.y)+su*max(nl*.92+.08,0.));
 vec3 F0=mix(vec3(.05),c,mt);if(uIs>.5){vec3 H=normalize(V+uSunDir);float lh=max(dot(uSunDir,H),0.);r+=su*F0*(par(N,H,lh,max(ro,.12))*max(nl,0.)*3.);
 float ry=2.*nv*N.y-V.y;r+=cevre(ry,vV.w,vA)*(F0*(1.-ro*.62)*mix(.4,1.3,mt)+f3*(1.-ro*.85)*.22)*ao;r+=(uAmbS*.16+uSunCol*.16*sh*max(dot(-V,uSunDir),0.))*f3*ao*vV.w;}else r+=c*mt*vA*.8;
 ${inst ? '' : 'if(uKor>0.)c=korC(c,vO,vM.x,vYk);'}r+=c*vM.x*2.6;${inst ? '' : 'r+=uRim*f3;r=mix(r,uFlash.rgb*2.2,uFlash.a);if(uDis>0.)r+=uDisC*smoothstep(.12,0.,dn-uDis)*6.;'}
 ${inst ? 'vec3 q=mix(r,vF.rgb,vF.a);' : 'vec3 q=mix(r,vF.rgb,vF.a);if(uLit.w>0.){vec3 d=normalize(vD);float h=max(d.y,0.);q=mix(q,r+mix(uHor,uZen,1.-exp(-h*3.4))*(.35+.65*(1.-uLit.w)),uLit.w);}'}
 o=cik(q);}`;
// ───── gökyüzü ─────
/** yön köşede hesaplanır; pikselde kalan iş: renk geçişi, güneş, bulut (gece: yıldız, kutup ışığı) */
export const skyV = 'precision highp float;in vec3 position;out vec3 vD;uniform mat4 uInv;uniform vec3 uEye;void main(){vec4 p=uInv*vec4(position.xy,1.,1.);vD=(p.xyz/p.w-uEye)*.001;gl_Position=vec4(position.xy,1.,1.);}';
export const skyF = FS + GOKK.replace(/float t=/, 'highp float t=') + /*glsl*/`in highp vec3 vD;out vec4 o;
void main(){highp vec3 d=normalize(vD);float y=d.y;if(uUnder>.5){o=cik(vec3(.015,.14,.2)*(.25+length(uAmbS))*(1.+max(y,0.)*2.));return;}
 float h=max(y,0.);vec3 c=mix(uHor,uZen,1.-exp2(-h*4.9))+uFlashSky*vec3(.6,.7,1.);highp float s=max(dot(d,uSunDir),0.);float s2=s*s,s4=s2*s2,s8=s4*s4;c+=uGlow*(s4*s*.32*(1.-h*.6)+s8*s8*s8*s8*.5);
 if(s>.97&&y>-.03){float day=1.-uNight;c+=(uGlow*pow(s,260.)*1.2+vec3(22.4,17.5,11.2)*smoothstep(.99915,.9996,s))*day;}
 if(uNight>.02&&y>-.05){highp vec3 q=d*130.,i=floor(q);highp float k=h13(i);if(k>.985){vec3 f=vec3(fract(q)-.5);float t=.6+.4*sin(uTime*(1.+k*40.)+k*600.);c+=mix(vec3(.6,.75,1.),vec3(1.,.8,.55),fract(k*777.))*smoothstep(.35,.0,length(f))*t*2.4*uNight*smoothstep(-.02,.25,y);}
  if(uAurora>.01&&y>.04){highp vec2 u=d.xz/(d.y+.25);float n=texture(uNoise,u*.12+uTime*.004).r;float w=abs(fract(u.y*.35+n*1.6+uTime*.01)-.5);c+=mix(vec3(.1,1.,.6),vec3(.6,.25,1.),smoothstep(.1,.6,y))*smoothstep(.16,0.,w)*uAurora*uNight*smoothstep(.04,.2,y)*.75;}}
 if(y>.015){highp vec2 u=d.xz/(d.y+.09)*.55+uEye.xz*.0006,w=uTime*vec2(.0035,.0016);float n1=texture(uNoise,u*.09+w).r,n=n1*.6+texture(uNoise,u*.27+w*1.8).r*.27+texture(uNoise,u*.93+w*3.).r*.11,cv=mix(.62,.3,uCloud),a=clamp((n-cv)*5.,0.,1.);a*=a*(3.-2.*a);
  if(a>0.){vec2 sd=uSunDir.xz/(uSunDir.y+.4)*.009;float lt=clamp(.62+(n1-texture(uNoise,u*.09+w+sd).r)*2.6,0.,1.);vec3 cc=mix(uAmbS*.62+uHor*.12,uSunCol*.42+uHor*.35,lt)+uGlow*s8*(1.-a*.6)*.9;cc*=1.-.55*clamp(uCloud*3.33-2.33,0.,1.)*a;c=mix(c,cc,a*clamp(y*6.9-.1,0.,1.)*.93);}}
 if(uGokk>.01&&y>0.)c+=gokk(d)*uGokk;
 o=cik(c);
#ifndef ISIK
 o.rgb+=(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/200.;
#endif
}`;
