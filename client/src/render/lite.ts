// Telefon çizim yolu: ışık ve sis köşede hesaplanır, piksel yalnızca doku + kabartma + gölge okur; ton eşleme doğrudan gölgelendiricide yapılır (HDR ara hedef yok, kenarlar MSAA ile temiz)
import { GOKK } from './glsl'; import { LAYERS } from '../data/blocks';
const L = (n: string) => LAYERS.names.indexOf(n) + '.';
const COM = (p: string) => /*glsl*/`
precision ${p} float; precision highp int;
uniform highp mat4 projectionMatrix,viewMatrix,modelMatrix;
uniform highp float uTime,uWet,uSnowA,uNight,uFog,uFogH,uShOn,uWind,uFlashSky,uUnder,uCloud,uAurora,uRad,uSat,uGokk;
uniform highp vec3 uSunDir,uSunCol,uAmbS,uAmbG,uZen,uHor,uGlow,uEye,uFogTint,uTint; uniform highp vec4 uPL[8]; uniform highp vec3 uPLc[8]; uniform highp int uPLn; uniform highp vec4 uPull;
uniform highp sampler2DShadow uSh0; uniform highp mat4 uShM0; uniform mediump sampler2D uNoise;
highp float h13(highp vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
highp float h12(highp vec2 p){highp vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
`;
/** ton eşleme + renk: tam yoldaki son geçişin ucuz karşılığı */
export const OUT = /*glsl*/`
vec3 outL(vec3 x){x*=uTint*.68;x=clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);x=mix(vec3(dot(x,vec3(.2126,.7152,.0722))),x,uSat);x=clamp(mix(x,x*x*(3.-2.*x),.22),0.,1.);x=sqrt(x);return x*(1.16-.16*x);}
`;
export const VS = COM('highp') + /*glsl*/`
vec3 windOff(vec3 w,float k,float ph){float t=uTime*(1.1+uWind);vec3 o=vec3(sin(t*1.7+w.x*.35+w.z*.21+ph),0.,cos(t*1.3+w.z*.31+ph)*.6)*k*(.06+.11*uWind);if(uPull.w>.01){vec3 d=uPull.xyz-w;float l=length(d);o+=d/l*k*min(uPull.w*.06,2.)*smoothstep(120.,10.,l)*(.7+.3*sin(uTime*9.+ph));}return o;}
vec3 skyL(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-h*3.4));float s=max(dot(d,uSunDir),0.),q=s*s;c+=uGlow*(q*q*s*.32*(1.-h*.6)+pow(s,40.)*.5);return c+uFlashSky*vec3(.6,.7,1.);}
vec4 fogL(vec3 w){vec3 v=w-uEye;float l=length(v);vec3 d=v/max(l,.001);if(uUnder>.5)return vec4(vec3(.015,.14,.2)*(.25+length(uAmbS)),1.-exp(-l*.055));float f=1.-exp(-pow(l*uFog,1.6));float hf=uFogH*exp(-max(w.y-46.,0.)*.045)*(1.-exp(-l*.011));f=clamp(f+hf*(1.-f),0.,1.);vec3 sk=skyL(normalize(vec3(d.x,max(d.y,0.)*.6+.02,d.z)));return vec4(mix(sk,uFogTint*(uHor*.7+uZen*.3+.02),min(uFogH*.6,.75)),f);}
/** gölge haritası konumu; w: kenarda solma (1 = gölgesiz) */
vec4 shP(vec3 w,vec3 N){if(uShOn<.5)return vec4(.5,.5,0.,1.);vec3 p=(uShM0*vec4(w+N*.07,1.)).xyz;vec2 e=abs(p.xy-.5);p.z-=.0009;return vec4(p,clamp(smoothstep(.4,.48,max(e.x,e.y))+step(1.,p.z),0.,1.));}
vec3 ptL(vec3 w,vec3 N){vec3 c=vec3(0);for(int i=0;i<uPLn;i++){vec3 d=uPL[i].xyz-w;float l=length(d);if(l<uPL[i].w){float a=1.-l/uPL[i].w;c+=(max(dot(N,d/max(l,.01)),0.)*.8+.2)*uPLc[i]*a*a;}}return c;}
vec3 ambL(vec3 N,float sky,float blk,float ao,vec3 w){float sk=sky*sky*(.4+.6*sky),b=blk*blk*(.35+.65*blk);return mix(uAmbG,uAmbS,N.y*.5+.5)*sk*ao+vec3(1.55,.86,.4)*b*2.1*(.55+.45*ao)*(.96+.04*sin(uTime*7.+w.x))+ptL(w,N)+.012*ao;}
`;
/** heykel yüzeyi: nesneye yapışık leke, çizik ve gözenek; oyuklar kirli, kenarlar aşınmış görünür */
/** pul: bazalt pullu devin hücreli yüzeyi; öteki modellerin gölgelendiricisi bu yükü hiç taşımaz */
export const YUZ = (pul: boolean) => /*glsl*/`
void yuzD(inout vec3 c,inout vec3 N,inout float ro,float me,float em,float ao,highp vec3 p){if(em>.2)return;float te=me>.01&&me<.055?.3:1.;
 mediump vec4 a=texture(uNoise,vec2(p.x+p.z*.71,p.y-p.z*.33)*1.35),b=texture(uNoise,vec2(p.z*.83-p.x*.52,p.y+p.x*.41)*5.3);
 float d=a.r*.62+b.g*.38;c*=mix(1.,mix(.62,1.3,d),te);c=mix(c*vec3(.5,.42,.4),c,smoothstep(.36,.92,ao));
 N=normalize(N+(vec3(b.b,a.b,b.a)-.5)*mix(.85,.3,me)*te);if(me>.055&&me<.078){float t=texture(uNoise,vec2(atan(p.x,p.z+.02)*1.9,p.y*.55+p.z*.4)).g;t=smoothstep(.25,.75,t);c*=mix(.42,1.34,t);N=normalize(N+vec3(p.z,0.,-p.x)*(t-.5)*3.);}else if(me>.078&&me<.1){float t=texture(uNoise,vec2((p.x+p.z)*1.15,p.y*.17)).g*.6+texture(uNoise,vec2((p.x-p.z)*2.9+.3,p.y*.4)).g*.4;t=smoothstep(.3,.7,t);c*=mix(.58,1.2,t);N=normalize(N+vec3(.7,0.,.7)*(t-.5)*.5);}
${pul ? ` else if(me>=.1&&me<.12){highp vec3 q=p*1.9,f0=floor(q-.5);float d1=9.,d2=9.;vec3 mr=vec3(0);float id=0.;for(int i=0;i<8;i++){highp vec3 g=f0+vec3(i&1,(i>>1)&1,i>>2);vec3 h=fract(sin(vec3(dot(g,vec3(12.7,31.1,7.4)),dot(g,vec3(26.9,18.3,24.6)),dot(g,vec3(11.3,27.1,12.4))))*437.58);vec3 r=g+.5+(h-.5)*.62-q;float l=dot(r,r);if(l<d1){d2=d1;d1=l;mr=r;id=h.x;}else if(l<d2)d2=l;}
 float e=sqrt(d2)-sqrt(d1),k=smoothstep(.03,.24,e);c*=mix(.34,.86+.42*id,k)*(1.+.35*smoothstep(.2,.5,e));N=normalize(N-vec3(mr.x*.35,mr.y,mr.z*.35)*(1.1-.5*k));ro=mix(.95,ro-.12,k);}` : ''}
 ro=clamp(ro+(a.g-.5)*.42+(b.r-.5)*.2,.1,1.);}
`;
/** korun akışı: parlayan yüzeylerde soğuyan kabuk ve altından kayan sıcak damarlar */
export const KOR = /*glsl*/`vec3 korC(vec3 c,highp vec3 p,float e,float me){if(e<.14||me>.003&&me<.005)return c;float a=texture(uNoise,vec2(p.x*.13+p.z*.09,p.y*.13-p.z*.06-uTime*.018)).r,b=texture(uNoise,vec2(p.z*.31-p.y*.12+uTime*.024,p.x*.31+p.y*.22-uTime*.05)).g;float n=a*.6+b*.4,k=smoothstep(.36,.62,n),h=smoothstep(.56,.74,n);return mix(c,c*mix(.07,1.25,k)+c.r*vec3(.35,.3,.16)*h*step(c.b,c.r),uKor);}`;
export const FS = COM('mediump') + OUT + /*glsl*/`
float shF(highp vec4 s){return uShOn<.5?1.:mix(texture(uSh0,s.xyz),1.,s.w);}
`;
// ───── arazi ─────
export const terrV = (leaf: boolean) => VS + /*glsl*/`
in uvec2 aD; const vec3 FN[6]=vec3[6](vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0),vec3(0,0,1),vec3(0,0,-1));
const vec3 FU[6]=vec3[6](vec3(0,0,-1),vec3(0,0,1),vec3(1,0,0),vec3(1,0,0),vec3(1,0,0),vec3(-1,0,0));
const vec3 FV[6]=vec3[6](vec3(0,1,0),vec3(0,1,0),vec3(0,0,-1),vec3(0,0,1),vec3(0,1,0),vec3(0,1,0));
out highp vec2 vT; out highp vec4 vS; out highp vec3 vB; out mediump vec2 vC; out mediump vec4 vA,vF; flat out mediump vec4 vK,vE,vG; flat out mediump vec3 vTi;
void main(){uint a=aD.x,b=aD.y,f=(a>>18)&7u;float ao=float((a>>21)&3u)/3.;uint c=(a>>23)&3u;vC=vec2(c==1u||c==2u?1.:0.,c>=2u?1.:0.);vec3 p=vec3(float(a&31u),float((a>>5)&255u),float((a>>13)&31u));vec3 w=(modelMatrix*vec4(p,1.)).xyz;w+=(FU[f]*(vC.x*2.-1.)+FV[f]*(vC.y*2.-1.))*.0007*length(w-uEye);
#ifdef LEAF
 w+=windOff(w,.35,0.);
#endif
 vec3 N=FN[f],T,B;if(f<2u){vT=vec2(p.z,-p.y);T=vec3(0,0,1);B=vec3(0,-1,0);}else if(f<4u){vT=p.xz;T=vec3(1,0,0);B=vec3(0,0,1);}else{vT=vec2(p.x,-p.y);T=vec3(1,0,0);B=vec3(0,-1,0);}vT*=.25;
 float ly=float(b&255u),sky=float((b>>8)&31u)/30.,blk=float((b>>13)&31u)/30.;vec3 tn=vec3(float((b>>18)&31u)/31.,float((b>>23)&31u)/31.,float((b>>28)&15u)/15.);tn*=tn*1.32;
 float A=mix(.32,1.,ao*(.55+.45*ao));
#ifdef LEAF
 A=mix(.6,1.,A);
#endif
 float d=length(w-uEye);uint e=(a>>25)&15u;float k=smoothstep(60.,14.,d);vE=vec4(float(e&1u),float((e>>1)&1u),float((e>>2)&1u),float((e>>3)&1u))*k;
 float big=textureLod(uNoise,w.xz*.011+w.y*.009,0.).r;vK=vec4(ly,((a>>30)&1u)==1u?1.:0.,((a>>29)&1u)==1u?1.:0.,ly==${L('lava')}?1.:0.);vTi=tn;
 vA=vec4(ambL(N,sky,blk,A,w),smoothstep(.12,.7,sky));vA.rgb*=.84+.32*big;vB=w-N*.5;vS=shP(w,N);vF=fogL(w);vG=vec4(dot(N,uSunDir),dot(T,uSunDir),dot(B,uSunDir),N.y>.5&&sky>.88?1.:0.);
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
/** kip: 0 düz blok, 1 delikli yaprak, 2 uzak (dolu) yaprak */
export const terrF = (kip: number) => FS + /*glsl*/`
in highp vec2 vT; in highp vec4 vS; in highp vec3 vB; in mediump vec2 vC; in mediump vec4 vA,vF; flat in mediump vec4 vK,vE,vG; flat in mediump vec3 vTi; out vec4 o; uniform mediump sampler2DArray uAlb,uSrf;
void main(){highp vec2 uv=vT;float ly=vK.x;vec3 tn=vK.y>.5?vTi:vec3(1.);
${kip ? '' : ` if(vK.z>.5){float n=texture(uNoise,vec2(uv.x*1.7,floor(vB.y)*.13)).r*.55+texture(uNoise,vec2(uv.x*7.,.3)).g*.3;if(vC.y>.86-n*.62){ly=0.;tn=vTi;}}
 if(vK.w>.5)uv+=vec2(sin(uTime*.12+uv.y*3.),uTime*.03)*.12;`}
 vec4 al=texture(uAlb,vec3(uv,ly));
${kip === 1 ? ' if(al.a<.45)discard;' : ''}
 vec3 s=texture(uSrf,vec3(uv,ly)).xyz;vec2 nm=(s.xy*2.-1.)*1.1;
 float h=h13(floor(vB));vec3 c=al.rgb*tn*(.93+.14*h);${kip === 2 ? 'c*=.45+.55*al.a;' : ''}
 vec4 e=vE*clamp(1.-vec4(vC.x,1.-vC.x,vC.y,1.-vC.y)*11.8,0.,1.);float ed=max(max(e.x,e.y),max(e.z,e.w));
 float nl=${kip ? 'abs(vG.x)*.5+.32' : 'max(vG.x,0.)'}+step(.01,${kip ? '1.' : 'vG.x'})*(dot(nm,vG.yz)*.8);nl=max(nl,0.);
 vec3 li=vA.rgb*(1.+dot(nm,vec2(.12,-.3)))+uSunCol*(nl*vA.w*(vA.w>.01?shF(vS):0.));
${kip ? '' : ' c*=1.+ed*.34;'}
 if(uSnowA>0.&&vG.w>.5){float sn=smoothstep(1.-uSnowA,1.2-uSnowA,h*.3+.35+.25*s.x);c=mix(c,vec3(.86,.92,1.),sn*.85);}
 vec3 r=c*li;
${kip ? '' : ` if(uWet>0.&&vA.w>.9){r*=1.-.3*uWet*(.4+.6*vG.w);if(vG.w>.5){float pd=smoothstep(.5,.62,texture(uNoise,vB.xz*.06).g)*uWet;r=mix(r,uHor*.55+uAmbS*.12,pd*.55);}}
 float em=max(s.z-.52,0.)*2.08;if(em>0.)r+=al.rgb*em*(vK.w>.5?3.6+.8*sin(uTime*1.3+uv.x*2.8+uv.y*2.):2.4+.4*sin(uTime*1.7+vB.x+vB.y));`}
 o=vec4(outL(mix(r,vF.rgb,vF.a)),1.);}`;
// ───── çim, çiçek (kart yok: eleme yapılmaz) ve yaprak kartları ─────
export const folV = (kart: boolean) => VS + /*glsl*/`
in vec3 position; in vec4 aC,aL,aT; out mediump vec3 vC; out mediump vec4 vF; ${kart ? 'out highp vec2 vU; flat out mediump float vLy; out highp vec4 vS; out mediump vec3 vSn;' : ''}
void main(){vec3 w=(modelMatrix*vec4(position,1.)).xyz;w+=windOff(w,aC.a*${kart ? '1.6' : '2.6'},aL.w*9.);vec2 n=(aT.zw-.502)*2.1;vec3 N=${kart ? 'vec3(0.,1.,0.)' : 'normalize(vec3(n.x,1.,n.y))'};vec3 c=aC.rgb*aC.rgb;
 vec3 am=ambL(N,aL.x,aL.y,1.,w);vec4 S=shP(w,N);float sv=smoothstep(.12,.7,aL.x),nl=max(dot(N,uSunDir),0.);vec3 V=normalize(uEye-w);vec3 su=uSunCol*sv*(nl*.85+.7*(.25+.8*pow(max(dot(-V,uSunDir),0.),4.))*.5);
${kart ? ' vLy=floor(aL.z*255.+.5);vU=aT.xy*255./128.;vC=c*1.32*am;vSn=c*1.32*su;vS=S;' : ' float sh=uShOn<.5?1.:mix(textureLod(uSh0,S.xyz,0.),1.,S.w);vC=c*(am+su*sh);if(aL.x+aL.y>1.99)vC+=c*1.5;'}
 vF=fogL(w);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
export const folF = (kart: boolean) => FS + (kart ? /*glsl*/`in mediump vec3 vC,vSn;in mediump vec4 vF;in highp vec2 vU;flat in mediump float vLy;in highp vec4 vS;out vec4 o;uniform mediump sampler2DArray uAlb;void main(){vec4 a=texture(uAlb,vec3(vU,vLy));if(a.a<.36)discard;o=vec4(outL(mix(a.rgb*(vC+vSn*shF(vS)),vF.rgb,vF.a)),1.);}` : /*glsl*/`in mediump vec3 vC;in mediump vec4 vF;out vec4 o;void main(){o=vec4(outL(mix(vC,vF.rgb,vF.a)),1.);}`);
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
 float sh=shF(vec4((uShM0*vec4(vW,1.)).xyz-vec3(0.,0.,.001),smoothstep(38.,44.,di)));vec3 c=mix(vB,sk*max(vL.x*vL.x,.03),fr);highp float sp=pow(rs,380.);c+=uSunCol*(sp*6.*sh*vL.x);
 float wv=sin(uTime*1.1-vC.g*7.+t0.r*6.)*.5+.5,fo=max(smoothstep(.62,1.05,vC.g*(.55+.5*t0.r+.28*wv)),vC.a*.35);c=mix(c,(uAmbS*.8+uSunCol*.3*sh)*vL.x+vec3(1.,.6,.3)*vL.y*.6,fo*.85);
 o=vec4(outL(mix(c,vF.rgb,vF.a)),clamp(1.-vL.w*.92+fr+fo,.35,1.));}`;
// ───── ufuk ─────
export const farV = VS + /*glsl*/`in vec3 position,normal,aCol;out mediump vec3 vC;out mediump vec4 vF;out highp vec2 vX;void main(){vec3 w=(modelMatrix*vec4(position,1.)).xyz;vX=w.xz;vec3 N=normalize(normal);vC=aCol*aCol*(uSunCol*max(dot(N,uSunDir),0.)+mix(uAmbG,uAmbS,N.y*.5+.5));vF=fogL(w);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
export const farF = FS + /*glsl*/`in mediump vec3 vC;in mediump vec4 vF;in highp vec2 vX;out vec4 o;uniform mediump sampler2D uMask;void main(){if(texture(uMask,vX/2048.+.5).r>.5)discard;vec2 n=texture(uNoise,vX*.06).rg;o=vec4(outL(mix(vC*(.62+.45*n.x+.3*n.y),vF.rgb,vF.a)),1.);}`;
// ───── karakter, canavar, eşya ─────
export const entV = (inst: boolean, bones: number) => VS + /*glsl*/`
in vec3 position,normal; in vec4 aC,aM; ${inst ? 'in mat4 aI; in vec4 aP;' : `uniform highp mat4 uB[${bones}]; uniform highp vec4 uLit,uFlash;`}
out mediump vec3 vN,vC,vA; out mediump vec4 vM,vF,vV; out highp vec4 vS; out highp vec3 vO; ${inst ? '' : 'out highp vec3 vD;'}
void main(){mat4 m=${inst ? 'modelMatrix*aI' : 'uB[int(aM.w*255.+.5)]'};vec3 w=(m*vec4(position,1.)).xyz;vec3 N=normalize(mat3(m)*normal);vec2 lit=${inst ? 'aP.xy' : 'uLit.xy'};float ao=mix(.35,1.,aC.a);vN=N;vC=aC.rgb*aC.rgb;vM=vec4(aM.xyz,ao);vO=position*length(m[0].xyz);
 vA=ambL(N,lit.x,lit.y,1.,w);vV=vec4(normalize(uEye-w),smoothstep(.12,.7,lit.x));vS=shP(w,N);vF=fogL(w);${inst ? 'vM.x*=1.+aP.z;' : 'vD=w-uEye;vM.x*=uLit.z;'}gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
export const entF = (inst: boolean, pul = false) => FS + YUZ(pul) + /*glsl*/`in mediump vec3 vN,vC,vA;in mediump vec4 vM,vF,vV;in highp vec4 vS;in highp vec3 vO;out vec4 o;${inst ? '' : 'in highp vec3 vD;uniform highp vec4 uLit,uFlash;uniform highp float uDis,uKor;uniform highp vec3 uRim,uDisC;' + KOR}
void main(){${inst ? '' : 'float dn=1.;if(uDis>0.){dn=h13(floor(vO*18.));if(dn<uDis)discard;}'}
 vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=normalize(vV.xyz);float ro=vM.y,me=vM.z,ao=vM.w;vec3 c=vC;yuzD(c,N,ro,me,vM.x,ao,vO);float nl=dot(N,uSunDir),sh=vV.w>.01?shF(vS)*vV.w:0.,nv=max(dot(N,V),0.),fr=1.-nv;fr*=fr*fr;
 vec3 su=uSunCol*sh;vec3 r=c*(1.-me*.75)*(vA*ao+su*max(nl*.88+.12,0.));
 vec3 H=normalize(V+uSunDir);float nh=max(dot(N,H),0.),pw=exp2(10.-9.*ro);float sp=pow(nh,pw)*(1.05-ro)*(.9+me*2.2);vec3 F0=mix(vec3(.05),c,me);r+=su*F0*sp*max(nl,0.)*4.;
 float ry=2.*nv*N.y-V.y;vec3 env=mix(uAmbG*.8,mix(uHor*1.25+uGlow*.2,uZen*1.5+uAmbS*.25,smoothstep(.05,.8,ry)),smoothstep(-.35,.15,ry))*vV.w+vA*.25;r+=env*(F0*(1.-ro*.7)*mix(.35,1.15,me)+fr*.22*(1.-ro*.6))*ao;
 ${inst ? '' : 'if(uKor>0.)c=korC(c,vO,vM.x,me);'}r+=c*vM.x*2.6;${inst ? '' : 'r+=uRim*fr;r=mix(r,uFlash.rgb*2.2,uFlash.a);if(uDis>0.)r+=uDisC*smoothstep(.12,0.,dn-uDis)*6.;'}
 ${inst ? 'vec3 q=mix(r,vF.rgb,vF.a);' : 'vec3 q=mix(r,vF.rgb,vF.a);if(uLit.w>0.){vec3 d=normalize(vD);float h=max(d.y,0.);q=mix(q,r+mix(uHor,uZen,1.-exp(-h*3.4))*(.35+.65*(1.-uLit.w)),uLit.w);}'}
 o=vec4(outL(q),1.);}`;
// ───── gökyüzü ─────
export const skyF = FS + GOKK.replace(/float t=/, 'highp float t=') + /*glsl*/`in highp vec2 v;out vec4 o;uniform highp mat4 uInv;
void main(){highp vec4 p=uInv*vec4(v,1.,1.);highp vec3 d=normalize(p.xyz/p.w-uEye);if(uUnder>.5){o=vec4(outL(vec3(.015,.14,.2)*(.25+length(uAmbS))*(1.+max(d.y,0.)*2.)),1.);return;}
 float h=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-h*3.4))+uFlashSky*vec3(.6,.7,1.);highp float s=max(dot(d,uSunDir),0.);float s2=s*s,s4=s2*s2,s8=s4*s4;float day=1.-uNight;c+=uGlow*(s4*s*.32*(1.-h*.6)+s8*s8*s8*s8*.5+pow(s,260.)*1.2*day);c+=vec3(1.6,1.25,.8)*smoothstep(.99915,.9996,s)*14.*day*step(-.03,d.y);
 if(uNight>.02&&d.y>-.05){highp vec3 q=d*130.,i=floor(q);highp float k=h13(i);if(k>.985){vec3 f=vec3(fract(q)-.5);float t=.6+.4*sin(uTime*(1.+k*40.)+k*600.);c+=mix(vec3(.6,.75,1.),vec3(1.,.8,.55),fract(k*777.))*smoothstep(.35,.0,length(f))*t*2.4*uNight*smoothstep(-.02,.25,d.y);}
  if(uAurora>.01&&d.y>.04){highp vec2 u=d.xz/(d.y+.25);float n=texture(uNoise,u*.12+uTime*.004).r;float w=abs(fract(u.y*.35+n*1.6+uTime*.01)-.5);c+=mix(vec3(.1,1.,.6),vec3(.6,.25,1.),smoothstep(.1,.6,d.y))*smoothstep(.16,0.,w)*uAurora*uNight*smoothstep(.04,.2,d.y)*.75;}}
 if(d.y>.015){highp vec2 u=d.xz/(d.y+.09)*.55+uEye.xz*.0006,w=uTime*vec2(.0035,.0016);float n1=texture(uNoise,u*.09+w).r,n=n1*.62+texture(uNoise,u*.27+w*1.8).r*.36,cv=mix(.62,.3,uCloud),a=smoothstep(cv,cv+.2,n);
  if(a>0.){vec2 sd=uSunDir.xz/(uSunDir.y+.4)*.05;float lt=clamp(.62+(n1-texture(uNoise,(u+sd*2.)*.09+w).r)*2.6,0.,1.);vec3 cc=mix(uAmbS*.62+uHor*.12,uSunCol*.42+uHor*.35,lt)+uGlow*s8*(1.-a*.6)*.9;cc*=mix(1.,.45,smoothstep(.7,1.,uCloud)*a);c=mix(c,cc,a*smoothstep(.015,.16,d.y)*.93);}}
 if(uGokk>.01&&d.y>0.)c+=gokk(d)*uGokk;
 o=vec4(outL(c),1.);}`;
