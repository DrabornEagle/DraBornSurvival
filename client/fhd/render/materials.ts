import * as THREE from 'three'; import { COMMON, LIGHT, GOKK } from './glsl'; import { U } from './uniforms'; import * as LT from './lite'; import { LAYERS } from '../data/blocks';
const L = (n: string) => LAYERS.names.indexOf(n) + '.';
// Her malzemenin iki sürümü var: tam (HDR hedef + son geçiş) ve telefon (doğrudan ekrana). Kalite değişince canlı malzemeler yerinde değiştirilir.
const ALL = new Set<THREE.RawShaderMaterial>(); let LITE = false;
const wrap = (fs: string, opak: boolean) => fs.replace('void main(){', LT.OUT + 'void main_(){') + (opak ? 'void main(){main_();o=cik(o.rgb);}' : 'void main(){main_();o.rgb=outL(o.rgb);}');
/** opak: karışımsız yazılır, saydamlık kanalı parlama maskesi olur; yarı saydam yüzeyler arkalarındaki parlamayı örter */
const mk = ({ lv, lf, depth, opak, ham, ...o }: any) => { opak ||= !o.transparent; if (o.transparent && !depth && !ham) { if (opak) o.blending = THREE.NoBlending; else if (o.blending !== THREE.AdditiveBlending) Object.assign(o, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }); } const m: any = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, ...o, uniforms: { ...U, ...(o.uniforms || {}) } }); if (!depth) { m.F = [o.vertexShader, o.fragmentShader]; m.L = [lv || o.vertexShader, lf || wrap(o.fragmentShader, opak)]; if (LITE) [m.vertexShader, m.fragmentShader] = m.L; ALL.add(m); m.addEventListener('dispose', () => ALL.delete(m)); } return m as THREE.RawShaderMaterial; };
export const setLite = (b: boolean) => { if (b === LITE) return; LITE = b; for (const m of ALL as Set<any>) { [m.vertexShader, m.fragmentShader] = b ? m.L : m.F; m.needsUpdate = true; } };
export const isLite = () => LITE;
const TV = /*glsl*/`
in uvec3 aD; const vec3 FN[6]=vec3[6](vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0),vec3(0,0,1),vec3(0,0,-1));
uint fc; vec3 dec(out float ao,out vec2 cr){uint a=aD.x;fc=(a>>18)&7u;ao=float((a>>21)&3u)/3.;uint c=(a>>23)&3u;cr=vec2(c==1u||c==2u?1.:0.,c>=2u?1.:0.);return vec3(float(a&31u),float((a>>5)&255u),float((a>>13)&31u));}`;
/** uzak: dolu yaprak (eleme yok, telefonda gizli yüzey elemesi çalışır) */
export const terrainMat = (leaf: boolean, depth = false, uzak = false) => mk({ depth, lv: LT.terrV(leaf, uzak), lf: LT.terrF(leaf ? uzak ? 2 : 1 : 0),
  defines: { ...(leaf ? { LEAF: 1 } : {}) }, side: leaf ? THREE.DoubleSide : THREE.FrontSide,
  vertexShader: COMMON + TV + /*glsl*/`
const float DT[${LAYERS.names.length}]=float[${LAYERS.names.length}](${LAYERS.dt.map(v => v + '.').join(',')});flat out float vDt;
flat out uint vA,vB; out vec3 vW; out vec3 vP; out vec2 vC; out vec3 vLt;
void main(){float ao;vec2 c;vec3 p=dec(ao,c);vec4 w=vec4(p+vec3(float(aD.z&255u)-64.,0.,float((aD.z>>8)&255u)-64.)*16.,1.);
#ifdef LEAF
 w.xyz+=windOff(w.xyz,.35,0.);
#endif
 vDt=DT[aD.y&255u];vA=aD.x;vB=aD.y;vW=w.xyz;vP=p;vC=c;vLt=vec3(float((aD.y>>8)&31u)/30.,float((aD.y>>13)&31u)/30.,ao);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: depth ? COMMON + /*glsl*/`flat in uint vA,vB;in vec3 vP;out vec4 o;uniform sampler2DArray uAlb;void main(){
#ifdef LEAF
 uint f=(vA>>18)&7u;vec2 uv=f<2u?vec2(vP.z,-vP.y):f<4u?vP.xz:vec2(vP.x,-vP.y);if(texture(uAlb,vec3(uv*.25,float(vB&255u))).a<.45)discard;
#endif
 o=vec4(1);}` : COMMON + LIGHT + /*glsl*/`
flat in float vDt; flat in uint vA,vB; in vec3 vW; in vec3 vP; in vec2 vC; in vec3 vLt; out vec4 o; uniform sampler2DArray uAlb,uSrf,uDet;
const vec3 FN[6]=vec3[6](vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0),vec3(0,0,1),vec3(0,0,-1));
const vec3 FU[6]=vec3[6](vec3(0,0,-1),vec3(0,0,1),vec3(1,0,0),vec3(1,0,0),vec3(1,0,0),vec3(-1,0,0));
const vec3 FV[6]=vec3[6](vec3(0,1,0),vec3(0,1,0),vec3(0,0,-1),vec3(0,0,1),vec3(0,1,0),vec3(0,1,0));
void main(){uint f=(vA>>18)&7u;float ly=float(vB&255u);vec3 N=FN[f],T,B;vec2 uv;if(f<2u){uv=vec2(vP.z,-vP.y);T=vec3(0,0,1);B=vec3(0,-1,0);}else if(f<4u){uv=vP.xz;T=vec3(1,0,0);B=vec3(0,0,1);}else{uv=vec2(vP.x,-vP.y);T=vec3(1,0,0);B=vec3(0,-1,0);}uv=uv*.25;
 vec3 tn=vec3(float((vB>>18)&31u)/31.,float((vB>>23)&31u)/31.,float((vB>>28)&15u)/15.);tn*=tn;bool useT=((vA>>30)&1u)==1u;float dist=length(vW-uEye);
 if(((vA>>29)&1u)==1u){float n=texture(uNoise,vec2(uv.x*1.7,floor(vP.y)*.13)).r*.55+texture(uNoise,vec2(uv.x*7.,.3)).g*.3;if(vC.y>.86-n*.62){ly=0.;useT=true;}}
 bool lav=ly==${L('lava')};if(lav){uv+=vec2(sin(uTime*.12+uv.y*3.),uTime*.03)*.12;}
 vec4 al=texture(uAlb,vec3(uv,ly));
#ifdef LEAF
 if(al.a<.45)discard;
#endif
 vec3 s=texture(uSrf,vec3(uv,ly)).xyz;float em=max(s.z-.52,0.)*2.08;float ro=min(s.z*2.,1.);if(em>0.)ro=.4;
 vec3 c=al.rgb;if(useT)c*=tn*1.32;vec3 bp=floor(vW-N*.5);c*=.93+.14*h13(bp);
 float big=texture(uNoise,vW.xz*.011+vW.y*.009).r;c*=.84+.32*big;
 vec2 nm=(s.xy*2.-1.)*mix(1.2,.35,smoothstep(20.,90.,dist));
#ifndef LEAF
 float dk=1.-smoothstep(10.,38.,dist);if(dk>.01){if(abs(vDt-5.)<.5)dk*=.42;vec3 q=texture(uDet,vec3(uv*2.,ly==0.?2.:vDt)).xyz;nm+=(q.yz*2.-1.)*.62*dk;c*=1.+(q.x-.5)*.85*dk;}
#endif
 vec3 Nm=normalize(N+T*nm.x+B*nm.y);
 // yontulmuş kenar: komşusu boş olan kenarlarda normali dışa kıvır
 uint e=(vA>>25)&15u;float k=smoothstep(60.,14.,dist);if(k>0.){float w=.085;float a0=(e&1u)>0u?smoothstep(w,0.,vC.x):0.,a1=(e&2u)>0u?smoothstep(w,0.,1.-vC.x):0.,b0=(e&4u)>0u?smoothstep(w,0.,vC.y):0.,b1=(e&8u)>0u?smoothstep(w,0.,1.-vC.y):0.;
#ifndef LEAF
 Nm=normalize(Nm+(FU[f]*(a1-a0)+FV[f]*(b1-b0))*.85*k);float ed=max(max(a0,a1),max(b0,b1));c*=1.+ed*.2*k*(.5+big);
#endif
 }
#ifdef LEAF
 if(!gl_FrontFacing)Nm=-Nm;
#endif
 float up=max(N.y,0.);
 if(uSnowA>0.&&up>.5&&vLt.x>.9&&!lav){float sn=smoothstep(1.-uSnowA,1.2-uSnowA,big+.25*s.x);c=mix(c,vec3(.86,.92,1.),sn*.85);}
 if(uWet>0.&&vLt.x>.85&&!lav){float pd=up*smoothstep(.52,.62,texture(uNoise,vW.xz*.06).g)*uWet;c*=1.-.34*uWet*(.4+.6*up);ro=mix(ro,.32,uWet*.6);ro=mix(ro,.04,pd);vec2 rp=vW.xz*3.;vec2 ri=floor(rp);float rt=fract(uTime*1.4+h12(ri));float rd=length(fract(rp)-.5);float rg=sin((rd-rt*.5)*40.)*smoothstep(.12,.0,abs(rd-rt*.5))*(1.-rt);Nm=normalize(mix(Nm,vec3(0,1,0)+vec3(rg*.35,0,rg*.35),pd));}
 float ao=mix(.24,1.,vLt.z*(.5+.5*vLt.z));
#ifdef LEAF
 float ss=.75;ao=mix(.5,1.,ao);
#else
 float ss=0.;
#endif
 vec3 r=shade(c,Nm,vW,ro,0.,vLt.x,vLt.y,ao,ss);
 if(em>0.){r+=al.rgb*em*(lav?3.6+.8*sin(uTime*1.3+vW.x*.7+vW.z*.5):2.2+.5*sin(uTime*1.7+vW.x+vW.y));}
 o=vec4(fogIt(r,vW),1.);}`
});
// çim + çiçek + yaprak kartları
export const folMat = (depth = false, kart = false) => mk({ depth, lv: LT.folV(kart), lf: LT.folF(kart), side: THREE.DoubleSide, vertexShader: COMMON + /*glsl*/`
in vec3 position; in vec4 aC,aL,aT; out vec3 vC,vW,vN; out vec4 vL; out vec2 vU; flat out float vLy;
void main(){vec4 w=modelMatrix*vec4(position,1.);float card=step(254.5/255.,aT.w)*step(.499,aT.z)*step(aT.z,.503);float s=aC.a;w.xyz+=windOff(w.xyz,s*(card>.5?1.6:2.6),aL.w*9.);
 float d=length(w.xyz-uEye);if(card<.5)w.y-=2.2*(1.-smoothstep(.7,1.8,d));
 vC=aC.rgb*aC.rgb;vW=w.xyz;vL=aL;vU=aT.xy*255./128.;vLy=card>.5?floor(aL.z*255.+.5):-1.;vec2 n=(aT.zw-.502)*2.1;vN=card>.5?vec3(0,1,0):normalize(vec3(n.x,1.,n.y));gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: COMMON + LIGHT + /*glsl*/`in vec3 vC,vW,vN;in vec4 vL;in vec2 vU;flat in float vLy;out vec4 o;uniform sampler2DArray uAlb;
void main(){vec3 c=vC;float ss=.7,ao=1.;vec3 N=vN;if(vLy>=0.){vec4 a=texture(uAlb,vec3(vU,vLy));float lod=length(vW-uEye);if(a.a<.45-min(lod*.002,.2))discard;c*=a.rgb*1.32;N=normalize(vec3(sin(vW.x*3.),1.6,cos(vW.z*3.)));ss=.8;}
${depth ? 'o=vec4(1);' : `vec3 r=shade(c,N,vW,.8,0.,vL.x,vL.y,ao,ss);if(vL.x+vL.y>1.99&&vLy<0.)r+=c*1.5;o=vec4(fogIt(r,vW),1.);`}}` });
export const waterMat = () => mk({ lv: LT.watV(false), lf: LT.watF(false), transparent: true, side: THREE.DoubleSide, depthWrite: false, vertexShader: COMMON + /*glsl*/`
in vec3 position; in vec4 aC,aL; in float aF; out vec3 vW; out vec4 vC,vL; flat out float vF;
void main(){vec4 w=modelMatrix*vec4(position,1.);if(aF<.5)w.y+=(sin(w.x*.6+uTime*1.3)+cos(w.z*.5+uTime*1.1))*.035*(1.+uWind)*(1.-aC.a);vW=w.xyz;vC=aC;vL=aL;vF=aF;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: COMMON + LIGHT + WATERF() });
function WATERF() { return /*glsl*/`in vec3 vW;in vec4 vC,vL;flat in float vF;out vec4 o;
vec3 wN(vec2 p){vec2 e=vec2(0);for(int i=0;i<3;i++){float s=float(i);vec2 q=p*(.055+.07*s)+uTime*vec2(.013+.01*s,-.011+.017*s);e+=(texture(uNoise,q).ba-.5)*(.9-.2*s);}return normalize(vec3(e.x,1.35,e.y));}
void main(){vec3 V=normalize(uEye-vW);float dist=length(uEye-vW);vec3 c;float a;
 if(vF>.5){float n=texture(uNoise,vec2((vW.x+vW.z)*.22,vW.y*.05+uTime*.55)).r,m=texture(uNoise,vec2((vW.x+vW.z)*.5,vW.y*.09+uTime*.9)).g;float f=smoothstep(.42,.72,n*.6+m*.5);c=mix(vec3(.05,.3,.42),vec3(.85,.97,1.),f)*(uAmbS*vL.x*1.1+uSunCol*.22*vL.x+vec3(1.,.6,.3)*vL.y);a=.62+.35*f;o=vec4(fogIt(c,vW),a);return;}
 vec3 N=wN(vW.xz);N=normalize(mix(N,vec3(0,1,0),smoothstep(30.,400.,dist)*.6));if(uWet>0.){vec2 rp=vW.xz*2.5;float rt=fract(uTime*1.5+h12(floor(rp)));float rd=length(fract(rp)-.5);N=normalize(N+vec3(1,0,1)*sin((rd-rt*.5)*40.)*smoothstep(.1,0.,abs(rd-rt*.5))*(1.-rt)*uWet*.4);}
 if(!gl_FrontFacing){o=vec4(skyBase(refract(-V,-N,1.33)+vec3(0,.2,0))*.6+vec3(.02,.12,.16),.85);return;}
 float d=vC.r*15.9,fr=.03+.97*pow(1.-max(dot(N,V),0.),5.);float path=d/max(V.y,.25);vec3 abso=exp(-path*vec3(.42,.12,.085));vec3 body=mix(vec3(.012,.12,.19),vec3(.08,.42,.42),abso.b);
 vec3 L=uAmbS*.55+uSunCol*max(uSunDir.y,0.)*.22;c=body*L*vL.x+body*vec3(1.6,.9,.4)*vL.y*vL.y;vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 sk=skyBase(R);float cl=smoothstep(.5,.8,texture(uNoise,R.xz/(R.y+.2)*.12+uTime*.002).r*.7+uCloud*.3);sk=mix(sk,uSunCol*.2+uAmbS*.8,cl*.4);
 float sh=shadow(vW,vec3(0,1,0));c=mix(c,sk*max(vL.x*vL.x,.03),fr);c+=uSunCol*pow(max(dot(R,uSunDir),0.),420.)*7.*sh*vL.x;c+=vec3(.1,.5,.45)*uSunCol*pow(max(dot(V,-uSunDir)*.5+.5,0.),3.)*.05*vL.x;
 float fn=texture(uNoise,vW.xz*.16+uTime*.02).r,wv=sin(uTime*1.1-vC.g*7.+fn*6.)*.5+.5;float foam=smoothstep(.62,1.05,vC.g*(.55+.5*fn+.28*wv));foam=max(foam,vC.a*.35);c=mix(c,(uAmbS*.8+uSunCol*.3*sh)*vL.x+vec3(1.,.6,.3)*vL.y*.6,foam*.85);
 a=clamp(1.-abso.g*.92+fr+foam,.35,1.);o=vec4(fogIt(c,vW),a);}`; }
export const farWaterMat = () => mk({ lv: LT.watV(true), lf: LT.watF(true), transparent: true, depthWrite: true, vertexShader: COMMON + `in vec3 position;out vec3 vW;out vec4 vC,vL;flat out float vF;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vC=vec4(.9,0,0,0);vL=vec4(1,0,0,0);vF=0.;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: (COMMON + LIGHT + 'uniform sampler2D uMask;' + WATERF()).replace('void main(){vec3 V=', 'void main(){vec2 mk=texture(uMask,vW.xz/2048.+.5).rg;if(mk.r>.5||mk.g<.5)discard;vec3 V=') });
// ufuk arazisi
export const farMat = () => mk({ lv: LT.farV, lf: LT.farF, vertexShader: COMMON + `in vec3 position,normal,aCol;out vec3 vW,vN,vC;uniform sampler2D uMask;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;vC=aCol*aCol;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: COMMON + LIGHT + LT.UFUK + `in vec3 vW,vN,vC;out vec4 o;uniform sampler2D uMask;void main(){if(texture(uMask,vW.xz/2048.+.5).r>.5)discard;vec3 N;float ao;vec3 c=ufukC(vC,vW,normalize(vN),length(vW-uEye),N,ao);vec3 r=c*(uSunCol*max(dot(N,uSunDir),0.)*bulG(vW)+mix(uAmbG,uAmbS,N.y*.5+.5)*ao);o=vec4(fogIt(r,vW),1.);}` });
// voxel heykel (karakter, canavar, eşya, model blok)
export const BONES = 32;
const EV = (inst: boolean) => COMMON + LT.YUZV + /*glsl*/`
in vec3 position,normal; in vec4 aC,aM; ${inst ? 'in mat4 aI; in vec4 aP;' : `uniform mat4 uB[${BONES}];`} out vec3 vW,vN,vC,vO,vNo; out vec4 vM; ${inst ? 'out vec4 vP;' : ''}
void main(){${inst ? 'mat4 m=aI;vP=aP;' : 'mat4 m=uB[int(aM.w*255.+.5)];'}vec4 w=${inst ? 'modelMatrix*' : ''}m*vec4(position,1.);vN=normalize(mat3(m)*normal);vNo=normal;vW=w.xyz;vC=aC.rgb*aC.rgb;vM=vec4(aM.x,yuzS(aM.y),aM.z,aC.a);vO=position*length(m[0].xyz)*uYz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const EF = (inst: boolean, pul = false) => COMMON + LIGHT + 'uniform sampler2DArray uDet;flat in vec4 vYs;flat in float vYk;' + LT.YUZ(pul) + 'uniform float uKor;' + LT.KOR + /*glsl*/`in vec3 vW,vN,vC,vO,vNo;in vec4 vM;${inst ? 'in vec4 vP;' : ''}out vec4 o;uniform vec4 uLit;uniform vec4 uFlash;uniform float uDis;uniform vec3 uRim,uDisC;
void main(){float dn=h13(floor(vO*18.));float D=uDis;${inst ? 'vec2 lit=vP.xy;vec4 fl=vec4(1,1,1,0);float eg=1.+vP.z;' : 'vec2 lit=uLit.xy;vec4 fl=uFlash;float eg=uLit.z;'}if(dn<D)discard;vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=normalize(uEye-vW);
 vec3 c=vC;float ao=mix(.3,1.,vM.a),ro=vM.y;yuzD(c,N,ro,vM.z,vM.x,ao,vO,vNo,vYs,vYk);float mt=smoothstep(.2,.6,vM.z);vec3 r=shade(c,N,vW,ro,mt*.85,lit.x,lit.y,ao,.12);if(uKor>0.)c=korC(c,vO,vM.x,vYk);r+=c*vM.x*eg*2.6;float nv=max(dot(N,V),0.),rim=pow(1.-nv,3.),gk=smoothstep(.12,.7,lit.x);if(uIs>.5)r+=(cevre(2.*nv*N.y-V.y,gk,vec3(0.))*(mix(vec3(.05),c,mt)*(1.-ro*.62)*mix(.3,.95,mt)+rim*(1.-ro*.7)*.2)+uAmbS*.3*rim*gk)*ao;r+=uRim*rim;r=mix(r,fl.rgb*2.2,fl.a);if(D>0.)r+=uDisC*smoothstep(.12,0.,dn-D)*6.;vec3 fg=fogIt(r,vW);o=vec4(${inst ? 'fg' : 'uLit.w>0.?mix(fg,r+skyBase(normalize(vW-uEye))*(.35+.65*(1.-uLit.w)),uLit.w):fg'},1.);}`;
const EU = () => ({ uYz: { value: 1 }, uKor: { value: 0 }, uLit: { value: new THREE.Vector4(1, 0, 1, 0) }, uFlash: { value: new THREE.Vector4(1, 1, 1, 0) }, uDis: { value: 0 }, uRim: { value: new THREE.Vector3() }, uDisC: { value: new THREE.Vector3(1, .4, .1) } });
export const entMat = (pul = false) => mk({ lv: LT.entV(false, BONES), lf: LT.entF(false, pul), uniforms: { ...EU(), uB: { value: Array.from({ length: BONES }, () => new THREE.Matrix4()) } }, vertexShader: EV(false), fragmentShader: EF(false, pul) });
export const entDepth = (b: any, dis: any) => mk({ depth: true, uniforms: { uB: b, uDis: dis, uYz: { value: 1 } }, vertexShader: EV(false), fragmentShader: COMMON + 'in vec3 vO;out vec4 o;uniform float uDis;void main(){if(h13(floor(vO*18.))<uDis)discard;o=vec4(1);}' });
export const instMat = () => mk({ lv: LT.entV(true, BONES), lf: LT.entF(true), uniforms: EU(), vertexShader: EV(true), fragmentShader: EF(true) });
export const instDepth = () => mk({ depth: true, uniforms: { uYz: { value: 1 } }, vertexShader: EV(true), fragmentShader: COMMON + 'out vec4 o;void main(){o=vec4(1);}' });
export const skyMat = () => mk({ lv: LT.skyV, lf: LT.skyF, depthWrite: false, depthFunc: THREE.LessEqualDepth, uniforms: { uInv: { value: new THREE.Matrix4() } }, vertexShader: 'precision highp float;in vec3 position;out vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: COMMON + LIGHT + GOKK + /*glsl*/`in vec2 v;out vec4 o;uniform mat4 uInv;
void main(){vec4 p=uInv*vec4(v,1.,1.);vec3 d=normalize(p.xyz/p.w-uEye);vec3 c=skyBase(d);float s=dot(d,uSunDir);
 if(uUnder>.5){o=vec4(vec3(.015,.14,.2)*(.25+length(uAmbS))*(1.+max(d.y,0.)*2.),1.);return;}
 float day=1.-uNight;c+=vec3(1.6,1.25,.8)*smoothstep(.99915,.9996,s)*14.*day*step(-.03,d.y);c+=uGlow*pow(max(s,0.),260.)*1.2*day;
 if(uNight>.02&&d.y>-.05){vec3 q=d*130.;vec3 i=floor(q);float h=h13(i);if(h>.985){vec3 f=fract(q)-.5;float t=.6+.4*sin(uTime*(1.+h*40.)+h*600.);c+=mix(vec3(.6,.75,1.),vec3(1.,.8,.55),fract(h*777.))*smoothstep(.35,.0,length(f))*t*2.4*uNight*smoothstep(-.02,.25,d.y);}
  vec3 mw=normalize(vec3(.3,.45,.84));float b=exp(-pow(dot(d,mw)*3.2,2.));float nb=texture(uNoise,d.xz*.5+d.y*.3).r;c+=vec3(.16,.13,.3)*b*nb*nb*uNight*1.1;
  if(uAurora>.01&&d.y>.04){vec2 u=d.xz/(d.y+.25);float n=texture(uNoise,u*.12+uTime*.004).r;float w=abs(fract(u.y*.35+n*1.6+uTime*.01)-.5);float a=smoothstep(.16,0.,w)*(.5+.5*texture(uNoise,vec2(u.x*.9+uTime*.03,.2)).g);c+=mix(vec3(.1,1.,.6),vec3(.6,.25,1.),smoothstep(.1,.6,d.y))*a*uAurora*uNight*smoothstep(.04,.2,d.y)*.9;}}
 if(d.y>.015){vec2 u=d.xz/(d.y+.09)*.55+uEye.xz*.0006;vec2 w=uTime*vec2(.0035,.0016);float n=texture(uNoise,u*.09+w).r*.62+texture(uNoise,u*.27+w*1.8).r*.27+texture(uNoise,u*.9+w*3.).r*.11;float cv=mix(.62,.3,uCloud);float a=smoothstep(cv,cv+.2,n);
  if(a>0.){vec2 sd=uSunDir.xz/(uSunDir.y+.4)*.05;float n2=texture(uNoise,(u+sd*2.)*.09+w).r*.62+texture(uNoise,(u+sd)*.27+w*1.8).r*.27+.05;float lt=clamp(.62+(n-n2)*3.4,0.,1.);vec3 cc=mix(uAmbS*.62+uHor*.12,uSunCol*.42+uHor*.35,lt);cc+=uGlow*pow(max(s,0.),8.)*(1.-a*.6)*.9;cc*=mix(1.,.45,smoothstep(.7,1.,uCloud)*a);c=mix(c,cc,a*smoothstep(.015,.16,d.y)*.93);}}
 if(uGokk>.01&&d.y>0.)c+=gokk(d)*uGokk;
 o=vec4(c,1.);}` });

// ───── efekt malzemeleri ─────
/** akan şerit: alev dili, sis, kum, duman, bulut kuşağı. Kameraya dönen şerit köşede kıvrılır, pikselde gürültüyle aşınır; sonuç kaplamalı toplamadır (uEk 0: saf ışık, 1: örten duman) */
export const seritMat = (u: Record<string, any>, isik: boolean) => { const vs = COMMON + /*glsl*/`in vec3 position;in vec4 aP,aN,aS;uniform highp mat4 uM;uniform highp float uR,uTm;uniform vec4 uAk;uniform vec3 uVel;out highp vec3 vU;out mediump vec4 vD;
vec3 yol(float t,vec3 b,vec3 d,float L,float ph){vec3 p=b+(d*uAk.x+vec3(0.,1.,0.)*uAk.y*(.35+.65*t))*L*t;p+=vec3(sin(uTm*3.3-t*5.2+ph),.35*sin(uTm*2.1-t*7.+ph*2.3),cos(uTm*2.7-t*4.4+ph*1.7))*uAk.w*L*t*(.5+.5*t);vec3 c=uM[3].xyz,q=p-c;float a=uAk.z*t*aS.w,s=sin(a),k=cos(a);q.xz=vec2(q.x*k-q.z*s,q.x*s+q.z*k);return c+q-uVel*t*t*L*.12;}
void main(){float t=position.y,ph=aP.w*6.2832;mat3 m=mat3(uM);vec3 b=(uM*vec4(aP.xyz,1.)).xyz,d=normalize(m*aN.xyz);float L=aS.x*uR*(1.+.22*sin(uTm*2.3+ph*3.));vec3 p=yol(t,b,d,L,ph),q=yol(t+.06,b,d,L,ph);vec3 V=normalize(uEye-p),T=normalize(q-p+1e-5),s=cross(T,V);float sl=length(s);s/=max(sl,.05);float w=aS.y*uR*mix(.62,1.,smoothstep(0.,.3,t))*(1.-.38*t);p+=s*position.x*w;vU=vec3(position.x,t,aN.w);vD=vec4(smoothstep(.08,.45,sl),aS.z,0.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
  const fs = `in highp vec3 vU;in mediump vec4 vD;out vec4 o;uniform highp float uTm;uniform vec3 uC0,uC1,uC2;uniform vec4 uPr;uniform float uEk,uA,uFl;vec4 hes(){float u=vU.x,v=vU.y;highp vec2 q=vec2(u*uPr.w+vU.z*7.3,v*uPr.x-uTm*uPr.y+vU.z*3.1);float a1=texture(uNoise,q).r,a2=texture(uNoise,q*vec2(2.3,2.1)+vec2(.37,-uTm*uPr.y*.8)).g,k=a1*.6+a2*.4;
 ${isik ? `float sh=(1.-u*u)*(1.-v*.86),f=clamp((sh*1.3+(k-.5)*uPr.z*(.55+v)-v*.3)*1.9,0.,1.)*smoothstep(0.,.07,v);f*=f*(3.-2.*f);float T=f*(1.08-v*.72)+(a2-.5)*.5;vec3 c=mix(uC0,uC1,smoothstep(.12,.52,T));c=mix(c,uC2,smoothstep(.5,.98,T));float al=f*uA*vD.x;` : `float sh=(1.-u*u)*smoothstep(0.,.22,v)*smoothstep(1.,.45,v),f=clamp(sh*1.25+(k-.5)*uPr.z-.12,0.,1.);vec3 li=mix(uAmbG,uAmbS,.7)*.9+uSunCol*.34;vec3 c=mix(uC0,uC1,smoothstep(.25,.75,k))*mix(vec3(1.),li,uC2.x);c+=uC2.yzz*vec3(1.,.42,.1)*(1.-smoothstep(0.,.38,v))*(.4+k)+uFl*vec3(.6,.8,1.4)*(.3+k);float al=f*uA*vD.x;`}
 return vec4(c,al*vD.y);}`;
  return mk({ ham: true, opak: false, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendAlpha: .3, blendSrcAlpha: isik ? THREE.ConstantAlphaFactor : THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, uniforms: { uM: { value: new THREE.Matrix4() }, uR: { value: 1 }, uTm: { value: 0 }, uAk: { value: new THREE.Vector4() }, uVel: { value: new THREE.Vector3() }, uC0: { value: new THREE.Vector3() }, uC1: { value: new THREE.Vector3() }, uC2: { value: new THREE.Vector3() }, uPr: { value: new THREE.Vector4() }, uEk: { value: .4 }, uA: { value: 1 }, uFl: { value: 0 }, ...u }, vertexShader: vs, fragmentShader: COMMON + LIGHT + fs + 'void main(){vec4 q=hes();o=vec4(q.rgb*q.a,q.a*uEk);}', lf: COMMON + LIGHT + LT.OUT + fs + 'void main(){vec4 q=hes();o=vec4(outL(q.rgb)*q.a,q.a*uEk);}' }); };
export const partMat = () => mk({ transparent: true, opak: true, depthWrite: true, vertexShader: COMMON + /*glsl*/`in vec3 position,normal;in vec4 iP,iC,iR;out vec3 vC,vW,vN;flat out float vG;
void main(){float a=iR.w,c=cos(a),s=sin(a);vec3 k=normalize(iR.xyz+1e-4);vec3 q=position*iP.w;q=q*c+cross(k,q)*s+k*dot(k,q)*(1.-c);vN=normal*c+cross(k,normal)*s+k*dot(k,normal)*(1.-c);vec3 w=iP.xyz+q;vW=w;vC=iC.rgb;vG=iC.a;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader: COMMON + LIGHT + `in vec3 vC,vW,vN;flat in float vG;out vec4 o;void main(){vec3 c=vC*vC;vec3 N=normalize(vN);vec3 r=c*(uSunCol*max(dot(N,uSunDir),0.)*.7+mix(uAmbG,uAmbS,N.y*.5+.5))*(1.-min(vG,1.))+c*vG*2.6;o=vec4(fogIt(r,vW),1.);}` });
/** havada uçan gerçek bloklar (doku dizisinden) */
export const blokMat = (isik = [.05, .95, .8]) => mk({ uniforms: { uIsik: { value: new THREE.Vector3(...isik) } }, vertexShader: COMMON + /*glsl*/`in vec3 position,normal;in vec2 uv;in vec4 iP,iR,iL;in vec3 iC;out vec3 vC,vW,vN;out vec2 vU,vE;flat out vec2 vL;
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vN=qr(iR,normal);vW=iP.xyz+qr(iR,position*iP.w);float t=step(.5,normal.y),h=fract(iL.w*.137);vU=uv*.25+vec2(floor(h*4.),floor(fract(h*7.)*4.))*.25;vE=uv;vL=vec2(mix(iL.y,iL.x,step(.5,abs(normal.y))),iL.z);vC=mix(vec3(1.),iC,max(t,step(100.,iL.w)));gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader: COMMON + LIGHT + `in vec3 vC,vW,vN;in vec2 vU,vE;flat in vec2 vL;out vec4 o;uniform vec3 uIsik;uniform mediump sampler2DArray uAlb;void main(){vec4 a=texture(uAlb,vec3(vU,vL.x));if(a.a<.4)discard;vec3 c=a.rgb*vC,N=normalize(vN);vec2 e=min(vE,1.-vE);float k=smoothstep(.0,.09,min(e.x,e.y));c*=.8+.2*k+.25*(1.-k)*step(0.,N.y);vec3 r=c*(uSunCol*max(dot(N,uSunDir),0.)*.8+mix(uAmbG,uAmbS,N.y*.5+.5)*(.75+.25*k));r+=uIsik*vL.y*(.25+1.5*(1.-k));o=vec4(fogIt(r,vW),1.);}` });
/** hortum hunisi: köşede bükülür ve salınır, pikselde dönen toz şeritleri */
const HUNI = 'uniform float uR0,uR1,uH,uF,uIn,uA;uniform vec3 uK;vec2 sal(float y){return vec2(sin(y*3.1+uTime*.8+uF),cos(y*2.6+uTime*.65+uF*2.))*uR1*.42*y*(1.-y*.35);}float cap(float y){return mix(uR0,uR1,y*y*(.42+.58*y))+uR0*1.7*exp(-y*24.);}';
const HU = () => ({ uR0: { value: 2 }, uR1: { value: 14 }, uH: { value: 60 }, uF: { value: 0 }, uIn: { value: 0 }, uA: { value: 1 }, uK: { value: new THREE.Vector3(.4, .42, .5) } });
/** Hortum gövdesi: eksen boyunca kameraya dönük şerit. Her piksel huninin içinden örnek alarak ilerler: gerçek hacim, kendi gölgesi, yumuşak kenar, dipte yer renginde toz eteği */
const HGOV = (N: number) => COMMON + LIGHT + HUNI + /*glsl*/`in vec3 vW;in vec4 vX;out vec4 o;uniform vec3 uT;mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){vec3 rd=normalize(vW-uEye),B=modelMatrix[3].xyz;float L=sqrt(max(vX.y*vX.y-vX.x*vX.x,0.))/max(.3,length(rd.xz)),dE=distance(vW,uEye),jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),st=2.*L/${N}.,T=1.;vec3 C=vec3(0.),isk=mix(uAmbG,uAmbS,.7);vec2 sd=normalize(uSunDir.xz+1e-4);
 for(int i=0;i<${N};i++){float u=-L+(float(i)+.22+jt*.56)*st;if(dE+u<.4)continue;vec3 p=vW+rd*u-B;float y=p.y/uH;if(y<uIn||y>1.||y<0.)continue;vec2 q=p.xz-sal(y);float r=length(q),rc=cap(y),R=r/rc;vec2 qn=q/rc;
  float A=uTime*2.1+y*9.;float n1=textureLod(uNoise,rt(A)*qn*.085+vec2(y*1.15-uTime*.1,y*.41),1.).r,n2=textureLod(uNoise,rt(A*1.4)*qn*.23+vec2(-y*2.7,y*3.1-uTime*.42),0.).g,nn=n1*.62+n2*.38,nk=smoothstep(.24,.74,nn);
  float d=smoothstep(1.34,.62,R+(nn-.5)*1.7);float h=p.y/uR0,re=r/uR0,e=exp(-h*.4)*smoothstep(6.6+h*.5,1.2,re+(nn-.5)*6.5)*(.3+1.2*nk);
  float gol=.36+.64*smoothstep(-1.1,1.1,dot(qn,sd)+(nn-.5)*.9);float a=1.-exp(-(d*2.9*st/rc+e*.8*st/uR0));if(a<.002)continue;
  vec3 c=mix(uK*(.2+1.*nk*nk+.18*n2),uT*(.42+.95*nk),clamp(e*1.4/(d+e+.01),0.,1.))*(isk*(.55+.45*y)+uSunCol*.42*gol)*(.62+.38*gol)*(1.12-.42*y);c+=uFlashSky*vec3(.42,.5,.72)*(.25+nn*(1.-y*.5));
  C+=T*a*c;T*=1.-a;if(T<.05)break;}
 float a=(1.-T)*uA*(1.-smoothstep(.86,1.,vX.z));if(a<.004)discard;o=vec4(fogIt(C/max(1.-T,.001),vW),a);}`;
export const hortumMat = () => mk({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...HU(), uT: { value: new THREE.Vector3(.4, .33, .25) } }, vertexShader: COMMON + HUNI + /*glsl*/`in vec3 position;out vec3 vW;out vec4 vX;
void main(){float y=max(position.y,uIn),r=cap(y);vec2 s=sal(y);vec3 C=(modelMatrix*vec4(s.x,y*uH,s.y,1.)).xyz;vec2 d=normalize(uEye.xz-C.xz+1e-3);float w=max(r*1.95,uR0*8.*smoothstep(uR0*9.5/uH,0.,y));vW=C+vec3(d.y,0.,-d.x)*position.x*w;vX=vec4(position.x*w,w,y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader: HGOV(20), lf: wrap(HGOV(14), false) });
/** huninin iç duvarı: yalnız içine çekilen görür */
export const kasirgaMat = () => mk({ transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: HU(), vertexShader: COMMON + HUNI + /*glsl*/`in vec3 position;in vec2 uv;out vec2 vU;out vec3 vW,vN;
void main(){float y=max(position.y,uIn);float r=cap(y)*(1.+.07*sin(y*19.-uTime*3.4+uF*5.)+.06*sin(uv.x*12.566+y*9.-uTime*5.));vec2 s=sal(y);vN=normalize(vec3(position.x,-.35,position.z));vU=vec2(uv.x,y);vec4 w=modelMatrix*vec4(position.x*r+s.x,y*uH,position.z*r+s.y,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: COMMON + LIGHT + HUNI + /*glsl*/`in vec2 vU;in vec3 vW,vN;out vec4 o;void main(){float y=vU.y;float s1=texture(uNoise,vec2(vU.x*2.+y*2.6-uTime*.95,y*.6-uTime*.16)).r,s2=texture(uNoise,vec2(vU.x*6.+y*5.5-uTime*1.9,y*1.8-uTime*.34)).g;float k=smoothstep(.22,.78,s1*.62+s2*.42);
 float a=mix(.6,1.,k)*uA*smoothstep(uIn,uIn+.05,y+.02)*(1.-smoothstep(.84,1.,y));vec3 l=uSunCol*.2+mix(uAmbG,uAmbS,.72);vec3 c=uK*l*(.3+.9*k)*(1.1-.35*y)+uFlashSky*vec3(.3,.36,.5)*k;o=vec4(fogIt(c,vW),a);}` });
/** huninin çevresinde dönerek yükselen gerçek bloklar: toprak, çimen, kütük, yaprak, taş */
export const donenMat = (kt: number[]) => mk({ uniforms: { ...HU(), uKt: { value: kt } }, vertexShader: COMMON + HUNI + /*glsl*/`in vec3 position,normal;in vec2 uv;in vec4 aS;uniform float uKt[6];out vec3 vN,vW;out vec2 vU;flat out float vT;
void main(){float h=fract(aS.x+uTime*(.045+.085*aS.y));float y=h*.8*(.35+.65*aS.z);float r=max(cap(y),uR0*2.6*(1.-h))*(1.05+.75*aS.w*aS.w);float an=aS.w*6.2832*7.-uTime*(4.4-2.6*y)*(.75+.5*aS.y);vec2 s=sal(y);float q=uTime*(1.5+aS.z*4.5)+aS.w*30.,cc=cos(q),ss=sin(q);vec3 k=normalize(aS.zxy-.45);float b=mix(.22,1.15,aS.z*aS.z*aS.y)*smoothstep(0.,.06,h)*smoothstep(1.,.8,h)*step(uIn,y);vec3 v=position*b;v=v*cc+cross(k,v)*ss+k*dot(k,v)*(1.-cc);vN=normal*cc+cross(k,normal)*ss+k*dot(k,normal)*(1.-cc);vec4 w=modelMatrix*vec4(vec3(cos(an)*r+s.x,y*uH+.3,sin(an)*r+s.y)+v,1.);vW=w.xyz;vU=uv*.25+floor(aS.xy*4.)*.25;vT=uKt[int(aS.y*5.99)];gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: COMMON + LIGHT + HUNI + `uniform mediump sampler2DArray uAlb;in vec3 vN,vW;in vec2 vU;flat in float vT;out vec4 o;void main(){vec4 t=texture(uAlb,vec3(vU,vT));if(t.a<.4)discard;vec3 N=normalize(vN),c=t.rgb;o=vec4(fogIt(c*(uSunCol*max(dot(N,uSunDir),0.)*.8+mix(uAmbG,uAmbS,N.y*.5+.5)),vW),1.);}` });
/** yer izi: deprem yarığı ve göktaşı krateri; blok yüzeyine oturur, kenarı pürüzlü, dibi kor */
export const izMat = (tip: 'yarik' | 'krater') => mk({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { uT: { value: 0 }, uA: { value: 1 }, uL: { value: 1 } }, vertexShader: COMMON + /*glsl*/`in vec3 position;in vec2 uv;out vec2 vU;out vec3 vW;void main(){vU=uv;vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader: COMMON + LIGHT + /*glsl*/`in vec2 vU;in vec3 vW;out vec4 o;uniform float uT,uA,uL;void main(){float n=texture(uNoise,(vW.xz+vW.y*.7)*.093).r,n2=texture(uNoise,(vW.xz+vW.y*.8)*.31+.4).g,n3=texture(uNoise,(vW.xz+vW.y*.6)*.052+uTime*.012).g;vec3 L=uSunCol*max(uSunDir.y,0.)*.5+uAmbS*.6,c;float a;
` + (tip === 'yarik' ? /*glsl*/`float s=vU.y/uL,w=1.45*smoothstep(0.,.14,s)*smoothstep(1.,.86,s)*smoothstep(s-.02,s+.09,uT)*uA,d=abs(vU.x+(n-.5)*2.6+(n2-.5)*.9);float ic=smoothstep(w,w-.1,d),dr=clamp(1.-d/max(w,.01),0.,1.);
 float kr=smoothstep(.3,.95,dr+(n2-.5)*.5);c=mix(vec3(.075,.05,.035)*L*(1.4-dr),vec3(.012,.008,.006),smoothstep(.1,.45,dr));c+=vec3(3.4,.62,.06)*kr*(.35+1.5*n3*n3)+vec3(1.1,.16,.01)*smoothstep(.05,.6,dr)*.35;
 float kil=smoothstep(.035,.0,abs(n2-.5+(n-.5)*.4))*smoothstep(w+2.3,w,d)*step(.02,w)*.8;c=mix(vec3(.02,.014,.01),c,ic);a=max(ic,kil)*smoothstep(3.6,2.9,abs(vU.x));` : /*glsl*/`float r=length(vU)+(n-.5)*.55,k=1.-uT;a=smoothstep(1.,.3,r)*.9;c=vec3(.03,.024,.022)*L*(.7+n2);float cz=smoothstep(.07,.0,abs(n2-.5))*smoothstep(.85,.1,r);c+=vec3(3.6,.75,.09)*(cz*k*k+smoothstep(.42,.0,r+uT*.5)*k*(.4+n3));`) + /*glsl*/`if(a*uA<.01)discard;o=vec4(fogIt(c,vW),a*uA);}` });
/** göktaşı: kararmış kaya, çatlaklarından ve ön yüzünden kor taşar */
export const goktasiMat = () => mk({ vertexShader: COMMON + /*glsl*/`in vec3 position,normal;out vec3 vN,vP,vW;void main(){vP=position;vN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: COMMON + LIGHT + /*glsl*/`in vec3 vN,vP,vW;out vec4 o;void main(){vec3 N=normalize(vN),V=normalize(uEye-vW);float n=texture(uNoise,vP.xy*.42+vP.z*.3).r,g=texture(uNoise,vP.zy*.9+vP.x*.5).g;float cz=smoothstep(.09,.0,abs(n-.5)),on=smoothstep(.2,1.,-N.y*.8+.2+(g-.5));vec3 c=vec3(.05,.04,.038)*(uSunCol*max(dot(N,uSunDir),0.)+uAmbS)*(.6+g);c+=vec3(5.5,1.35,.16)*cz*(.6+g)+vec3(6.,1.9,.3)*on*on*(.4+g);c+=vec3(3.,.6,.06)*pow(1.-max(dot(N,V),0.),2.5)*.7;o=vec4(fogIt(c,vW),1.);}` });
/** göktaşının ardında kalan alev ve duman izi: kameraya dönük tek şerit */
export const kuyrukMat = (alev: boolean) => mk({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...(alev ? { blending: THREE.AdditiveBlending } : {}), uniforms: { uP: { value: new THREE.Vector3() }, uD: { value: new THREE.Vector3(0, 1, 0) }, uL: { value: 10 }, uR: { value: 1 }, uA: { value: 1 }, uF: { value: 0 } }, vertexShader: COMMON + /*glsl*/`in vec3 position;uniform vec3 uP,uD;uniform float uL,uR;out vec2 vU;out vec3 vW;void main(){float y=position.y;vec3 c=uP+uD*(y*uL-uR*.9),k=normalize(cross(uD,uEye-c));float w=uR*${alev ? 'mix(1.15,.3,y)*smoothstep(-.02,.09,y+.03)' : 'mix(.7,2.6,y)'};vW=c+k*position.x*w;vU=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader: COMMON + LIGHT + /*glsl*/`in vec2 vU;in vec3 vW;out vec4 o;uniform float uA,uF,uL,uR;void main(){float x=vU.x,y=vU.y;` + (alev ? /*glsl*/`float n=texture(uNoise,vec2(x*.22+uF,y*.55-uTime*1.5)).r,m=texture(uNoise,vec2(x*.5-uF,y*1.3-uTime*2.6)).g;float f=(1.-abs(x)*(.8+y*.7))*(1.-y)*1.5+(n*.7+m*.5-.72)*(1.+y);f=smoothstep(.12,1.15,f);vec3 c=mix(vec3(1.4,.16,.01),vec3(4.4,1.5,.24),smoothstep(.1,.6,f));c=mix(c,vec3(6.5,5.2,3.2),smoothstep(.6,1.,f));o=vec4(c,f*uA);}` : /*glsl*/`float n=texture(uNoise,vec2(x*.16+uF,y*.9+uTime*.03)).r,m=texture(uNoise,vec2(x*.4,y*2.7-uTime*.05+uF)).g,k=n*.65+m*.4;float a=smoothstep(1.,.2,abs(x)+(k-.5)*1.3)*(1.-y)*smoothstep(0.,.04,y);vec3 c=mix(vec3(.05,.045,.045),vec3(.34,.31,.3),k)*(uSunCol*.45+uAmbS*.8)+vec3(2.6,.6,.06)*pow(1.-y,9.)*k;a*=uA*.85;if(a<.004)discard;o=vec4(fogIt(c,vW),a);}`) });
export const wxMat = (kind: string) => mk({ transparent: true, depthWrite: false, blending: kind === 'spore' || kind === 'ash' ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uK: { value: 0 }, uTop: { value: null }, uVel: { value: new THREE.Vector3() } }, vertexShader: COMMON + /*glsl*/`in vec3 position;in vec4 aS;uniform float uK;uniform sampler2D uTop;uniform vec3 uVel;out vec2 vU;out vec3 vW;out float vA;
void main(){vec3 vol=vec3(${kind === 'rain' ? '30.,24.,30.' : '34.,22.,34.'});vec3 p=aS.xyz*vol*7.+uVel*uTime*(.85+.3*aS.w);${kind === 'rain' || kind === 'sand' || kind === 'dolu' ? '' : 'p.xz+=vec2(sin(uTime*.9+aS.w*40.),cos(uTime*.7+aS.x*50.))*' + (kind === 'snow' ? '.9' : '1.8') + ';p.y+=sin(uTime*.6+aS.y*30.)*.6;'}
 p=mod(p-uEye,vol)-vol*.5+uEye;float top=texture(uTop,(floor(p.xz)+.5)/64.).r*255.;vA=step(aS.w,uK)*step(top+.9,p.y);vec3 V=p-uEye;float d=length(V);vA*=smoothstep(vol.x*.5,vol.x*.36,d)*smoothstep(.3,1.4,d);
 ${kind === 'rain' || kind === 'sand' ? 'vec3 u=normalize(uVel),r=normalize(cross(V,u));p+=u*position.y*' + (kind === 'rain' ? '.55' : '.9') + '+r*position.x*' + (kind === 'rain' ? '(.011+d*.0011)' : '.03') + ';' : 'vec3 f=V/d,r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);p+=(r*position.x+u*position.y)*' + (kind === 'dolu' ? '(.035+.04*aS.w)' : kind === 'snow' ? '(.03+.05*aS.w)' : '(.025+.04*aS.w)') + ';'}
 vU=position.xy;vW=p;gl_Position=vA>0.?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);}`,
  fragmentShader: COMMON + LIGHT + `in vec2 vU;in vec3 vW;in float vA;out vec4 o;void main(){${kind === 'rain' ? 'float a=(1.-abs(vU.x))*(1.-vU.y*vU.y)*.5;vec3 c=uAmbS*1.15+uSunCol*.14+.09;' : kind === 'sand' ? 'float a=(1.-abs(vU.x))*(1.-abs(vU.y))*.55;vec3 c=vec3(.95,.62,.3)*(uAmbS*.8+uSunCol*.4);' : kind === 'dolu' ? 'float r=length(vU);float a=smoothstep(1.,.75,r);vec3 c=(uAmbS*1.2+uSunCol*.3+.08)*(.72+.5*(1.-r)+.2*vU.y);' : kind === 'snow' ? 'float a=smoothstep(1.,.3,length(vU))*.9;vec3 c=uAmbS*1.1+uSunCol*.3+.04;' : kind === 'spore' ? 'float a=smoothstep(1.,.0,length(vU));vec3 c=mix(vec3(.75,.3,1.),vec3(.2,1.,.85),fract(vW.x*.37))*1.7;' : 'float a=smoothstep(1.,.2,length(vU));vec3 c=vec3(1.6,.55,.16)*1.3;'}o=vec4(c,a*vA);}` });
export const fxMat = (mode: string, add = true) => mk({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { uC: { value: new THREE.Vector3(1, .5, .2) }, uT: { value: 0 }, uA: { value: 1 }, uP: { value: 0 } }, vertexShader: COMMON + `in vec3 position;in vec2 uv;out vec2 vU;out vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: COMMON + LIGHT + `in vec2 vU;in vec3 vW;out vec4 o;uniform vec3 uC;uniform float uT,uA,uP;void main(){vec2 q=vU*2.-1.;float r=length(q),an=atan(q.y,q.x);float n=texture(uNoise,vec2(an*.16,r*.3-uTime*.05)).r;float a=0.;vec3 c=uC;` + ({
    ring: 'float w=.16*(1.-uT*.6);a=smoothstep(w,0.,abs(r-.86))*(.6+n*.9)*(1.-uT)*(1.-uT)*1.6;a+=smoothstep(.86,.3,r)*.0;',
    tele: 'if(uP>.01){float h=abs(an-1.5708);h=min(h,6.2832-h);if(h>uP)discard;}if(r>1.)discard;float e=smoothstep(.93,.98,r)+(uP>.01?smoothstep(.05,.0,abs(min(abs(an-1.5708),6.2832-abs(an-1.5708))-uP)*r)*.8:0.);float f=step(r,uT)*.34+smoothstep(.05,0.,abs(r-uT))*.8;a=(e+f+.09+.06*step(.5,fract(r*8.-uTime*1.2)))*1.;',
    line: 'if(abs(q.x)>1.)discard;float e=smoothstep(.86,.97,abs(q.x));float f=step(vU.y,uT)*.36+smoothstep(.04,0.,abs(vU.y-uT));a=e*.8+f+.1;',
    beam: 'float x=abs(q.x);a=(smoothstep(1.,.0,x)*.5+smoothstep(.35,.0,x)*2.2)*(.7+.5*texture(uNoise,vec2(vU.y*.8-uTime*1.7,.3+q.x*.1)).g);a*=(1.-uT);c=mix(c,vec3(1.),smoothstep(.3,0.,x)*.7);',
    glow: 'a=pow(max(1.-r,0.),2.2)*1.2+pow(max(1.-r*2.2,0.),2.)*1.4;a*=1.-uT;',
    zone: 'if(r>1.)discard;float k=smoothstep(.9,.97,r)+smoothstep(.03,0.,abs(r-.62))*.7+smoothstep(.04,0.,abs(fract(an*1.273+uTime*.12)-.5))*step(.62,r)*.5+.1*(1.-r);a=k*(1.-smoothstep(.85,1.,uT))*.9;',
    hole: 'float s=an*2.+5.5/(r+.22)-uTime*4.2;float nn=texture(uNoise,vec2(an*.159*2.+1.2/(r+.3)-uTime*.12,r*.55+uTime*.16)).r,n2=texture(uNoise,vec2(an*.318+.9/(r+.2)-uTime*.3,r*1.3+uTime*.35)).g;float sw=smoothstep(.35,.85,.5+.5*sin(s)*.6+(nn-.5)*1.5);float d=smoothstep(.3,.5,r+n2*.1);float e=smoothstep(1.,.62,r+nn*.22);c=mix(vec3(0.),uC*(.16+sw*1.5*n2)+vec3(.42,.1,.95)*nn*nn*.9,d)+uC*2.6*smoothstep(.075,0.,abs(r+(n2-.5)*.06-.36));a=max(e*(.35+.65*sw)*d,smoothstep(.46,.38,r));',
    hortum: 'vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));float fc=abs(dot(N,normalize(uEye-vW)));float y=vU.y;float t1=texture(uNoise,vec2(vU.x*2.+y*1.1-uTime*.42,y*.35-uTime*.5)).r,t2=texture(uNoise,vec2(vU.x*5.+y*2.2-uTime*.8,y*.16-uTime*.32)).g;float st=smoothstep(.42,.8,t1*.6+t2*.5);a=(st*.4+.035)*smoothstep(.04,.62,fc)*smoothstep(0.,.1,y)*(1.-smoothstep(.72,1.,y)*.55);c=mix(uC,uP>.5?vec3(1.,.86,.5):vec3(.5,1.,.95),st*st*.45);',
    girdap: 'if(r>1.)discard;float g1=texture(uNoise,vec2(an*.4775+r*1.9-uTime*.11,r*.8-uTime*.03)).r,g2=texture(uNoise,vec2(an*.955+r*3.2-uTime*.21,r*1.7)).g;float k=g1*.65+g2*.4;a=smoothstep(1.,.3,r+(k-.5)*.7)*(.55+.6*k);c=fogIt(uC*(uAmbS*1.05+uSunCol*.14)*(.4+1.*k)*(.6+.4*r)+uFlashSky*vec3(.35,.42,.6)*k,vW);',
    tutulma: 'float k=max(r-.3,0.);float ra=texture(uNoise,vec2(an*.4775,uTime*.011)).r,rb=texture(uNoise,vec2(an*1.2732+.3,uTime*.017+r*.12)).g;float sa=.05+.2*ra*ra+.09*rb;a=step(.297,r)*exp(-k/sa*1.5)*uT*smoothstep(1.,.62,r);c=mix(uC,vec3(1.,.93,.78),exp(-k*34.)*.7);if(uP>.5){float d=smoothstep(.303,.294,r);c=c*(1.-d)*1.7;a=max(min(a*1.25,1.),d);}',
    egzoz: 'vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));float fc=abs(dot(N,normalize(uEye-vW)));float y=1.-vU.y;float t=texture(uNoise,vec2(vU.x*3.,y*1.3-uTime*2.6)).r,t2=texture(uNoise,vec2(vU.x*6.,y*3.-uTime*4.1)).g;a=smoothstep(.05,.8,fc)*(1.-smoothstep(.12,1.,y+(t-.5)*.7))*(.7+t2*.8);c=mix(vec3(1.,.96,.84),uC,smoothstep(.03,.42,y+(t2-.5)*.2));',
    iz: 'float k=texture(uNoise,vec2(q.x*.22+vW.x*.004,vW.y*.011+vW.z*.004)).r,k2=texture(uNoise,vec2(q.x*.5+.3,vW.y*.031-uTime*.01)).g;float e=abs(q.x)+(k-.5)*.75+(k2-.5)*.35;a=smoothstep(.95,.25,e)*pow(max(1.-vU.y,0.),.7)*smoothstep(0.,.02,vU.y);c=uC*(uAmbS*1.25+uSunCol*.42)*(.55+.55*k+.3*k2);c=mix(c,vec3(1.,.55,.2)*2.2,uP*smoothstep(.1,0.,vU.y)*(1.-abs(q.x)));',
    trail: 'a=(1.-vU.x)*(1.-vU.x)*(.25+pow(vU.y,3.)*1.5+smoothstep(.86,1.,vU.y)*1.3);c=mix(c,vec3(1.),smoothstep(.8,1.,vU.y)*.6*(1.-vU.x));',
    portal: 'float y=vU.y;a=(1.-y)*(1.-y)*(.5+.8*texture(uNoise,vec2(vU.x*2.,y*.5-uTime*.35)).r);a*=1.-smoothstep(.8,1.,uT);' } as any)[mode] + `o=vec4(c*${add ? '1.9' : '1.'},a*uA);}` });
