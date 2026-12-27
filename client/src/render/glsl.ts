// Bütün malzemelerin paylaştığı GLSL: gökyüzü, sis, gölge, ışık
export const COMMON = /*glsl*/`
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow;
uniform mat4 projectionMatrix,viewMatrix,modelMatrix;
uniform float uTime,uWet,uSnowA,uNight,uFog,uFogH,uKap,uWind,uFlashSky,uUnder,uCloud,uAurora,uRad,uSat,uGokk;
uniform vec3 uSunDir,uSunCol,uAmbS,uAmbG,uZen,uHor,uGlow,uEye,uFogTint,uTint; uniform vec4 uPL[8]; uniform vec3 uPLc[8]; uniform int uPLn; uniform vec4 uPull;
#define PI 3.14159265
/* telefon sürümünde (SADE) kapalı ayarların kodu derlenmez */
#ifdef SADE
#ifdef ISIK
const float uIs=1.;
#else
const float uIs=0.;
#endif
#ifdef GOLGE
uniform float uShOn;
#else
const float uShOn=0.;
#endif
#else
uniform float uShOn,uIs;
#endif
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 windOff(vec3 w,float k,float ph){float t=uTime*(1.1+uWind);vec3 o=vec3(sin(t*1.7+w.x*.35+w.z*.21+ph)+.5*sin(t*3.1+w.z*.9+ph*2.),0.,cos(t*1.3+w.z*.31+ph)*.6)*k*(.05+.1*uWind);
 if(uPull.w>.01){vec3 d=uPull.xyz-w;float l=length(d);o+=d/l*k*min(uPull.w*.06,2.)*smoothstep(120.,10.,l)*(.7+.3*sin(uTime*9.+ph));}return o;}
`;
/** yağmur sonrası güneşin karşısında beliren gökkuşağı */
export const GOKK = 'vec3 gokk(vec3 d){vec3 g=-uSunDir;g.y=max(g.y,-.3*length(g.xz));float t=(dot(d,normalize(g))-.735)/.038;if(t<0.||t>1.)return vec3(0.);vec3 c=clamp(vec3(1.25-abs(t-.12)*3.6,1.1-abs(t-.46)*3.9,1.2-abs(t-.82)*3.6),0.,1.);return c*smoothstep(0.,.16,t)*smoothstep(1.,.84,t)*smoothstep(.0,.1,d.y)*.34;}';
export const LIGHT = /*glsl*/`
uniform sampler2DShadow uSh0,uSh1; uniform mat4 uShM0,uShM1; uniform sampler2D uNoise;
vec3 skyBase(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-h*3.4));float s=max(dot(d,uSunDir),0.);c+=uGlow*(pow(s,5.)*.32*(1.-h*.6)+pow(s,40.)*.5);return c+uFlashSky*vec3(.6,.7,1.);}
vec3 fogIt(vec3 c,vec3 w){vec3 v=w-uEye;float l=length(v);vec3 d=v/max(l,.001);float f=1.-exp(-pow(l*uFog,1.6));float hf=uFogH*exp(-max(w.y-46.,0.)*.045)*(1.-exp(-l*.011));f=clamp(f+hf*(1.-f),0.,1.);
 vec3 sk=skyBase(normalize(vec3(d.x,max(d.y,0.)*.6+.02,d.z)));sk=mix(sk,uFogTint*(uHor*.7+uZen*.3+.02),.0+min(uFogH*.6,.75));
 if(uUnder>.5){f=1.-exp(-l*.055);sk=vec3(.015,.14,.2)*(.25+length(uAmbS));}return mix(c,sk,f);}
float shTap(sampler2DShadow s,vec3 p,float r){float a=0.;a+=texture(s,p+vec3(-.4,.9,0)*r);a+=texture(s,p+vec3(.9,.4,0)*r);a+=texture(s,p+vec3(.4,-.9,0)*r);a+=texture(s,p+vec3(-.9,-.4,0)*r);return a*.25;}
float shadow(vec3 w,vec3 N){if(uShOn<.5)return 1.;vec3 o=w+N*.06;vec3 p=(uShM0*vec4(o,1.)).xyz;vec2 e=abs(p.xy-.5);float m=max(e.x,e.y);
 if(m<.48&&p.z<1.){float a=shTap(uSh0,p-vec3(0,0,.0007),.00085);if(uShOn<1.5||m<.42)return uShOn<1.5?mix(a,1.,smoothstep(.4,.48,m)):a;}
 if(uShOn<1.5)return 1.;p=(uShM1*vec4(w+N*.22,1.)).xyz;e=abs(p.xy-.5);m=max(e.x,e.y);if(m>.49||p.z>1.)return 1.;return mix(shTap(uSh1,p-vec3(0,0,.0012),.0007),1.,smoothstep(.42,.49,m));}
/** gökte kayan bulutların yere düşen gölgesi */
float bulG(vec3 w){return uIs<.5?1.:1.-.5*smoothstep(.5,.68,textureLod(uNoise,(w.xz-uSunDir.xz*w.y)*.0019+uTime*vec2(.0021,.0011),0.).r+(uCloud-.34)*.35)*(1.-uNight);}
float ggx(vec3 N,vec3 V,vec3 L,float r){vec3 H=normalize(V+L);float a=r*r,nh=max(dot(N,H),0.),d=nh*nh*(a*a-1.)+1.;return min(a*a/(PI*d*d)*.25/(max(dot(L,H),.1)),12.);}
vec3 shade(vec3 al,vec3 N,vec3 w,float ro,float me,float sky,float blk,float ao,float sss){
 vec3 V=normalize(uEye-w);float sk=sky*sky*(.4+.6*sky);float nl=dot(N,uSunDir);float sv=smoothstep(.12,.7,sky);
 float sh=sv>0.&&(nl>0.||sss>0.)?shadow(w,N)*sv*bulG(w):0.;
 al*=1.-.3*smoothstep(.35,.95,dot(al,vec3(.3,.5,.2)));vec3 F0=mix(vec3(.04),al,me);vec3 df=al*(1.-me);
 vec3 c=df*uSunCol*(max(nl,0.)*sh);
 if(sss>0.)c+=df*uSunCol*sh*sss*(.35*max(-nl,0.)+pow(max(dot(-V,uSunDir),0.),4.)*.8);
 c+=(F0*uSunCol)*(ggx(N,V,uSunDir,max(ro,.07))*max(nl,0.)*sh*3.);
 vec3 amb=mix(uAmbG,uAmbS,N.y*.5+.5);c+=df*amb*sk*ao;
 float fr=pow(1.-max(dot(N,V),0.),5.);c+=skyBase(reflect(-V,N))*(F0+(1.-ro)*fr*.6)*(1.-ro)*sk*ao;
 float b=blk*blk*(.35+.65*blk);c+=df*vec3(1.55,.86,.4)*b*2.1*(.55+.45*ao)*(.96+.04*sin(uTime*7.+w.x));c+=F0*vec3(1.5,.8,.4)*b*(1.-ro);
 for(int i=0;i<uPLn;i++){vec3 d=uPL[i].xyz-w;float l=length(d);if(l<uPL[i].w){float a=1.-l/uPL[i].w;c+=(df*(max(dot(N,d/l),0.)*.8+.2)+F0*ggx(N,V,d/l,max(ro,.15)))*uPLc[i]*a*a;}}
 c+=al*(.012+.02*uNight*0.)*ao;return c;}
`;
