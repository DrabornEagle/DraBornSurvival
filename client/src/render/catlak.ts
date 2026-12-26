// Blok kırılırken yüzeyde büyüyen kırık haritası. Yüzey, vuruş noktasına doğru sıklaşan köşeli parçalara bölünür:
// R çatlağa yakınlık, G çatlağın açıldığı an, B parçanın eğimi (tonu; 0'a yakınsa parça dökülür), A parçanın oynadığı an
import * as THREE from 'three'; import { hash2 } from '../core/noise';
const S = 192, GEN = 7;
export function catlakDoku() {
  const o = new Uint8Array(S * S * 4), X: number[] = [], Y: number[] = [], cx = S * .48, cy = S * .53; let sd = 1; const R = () => hash2(sd++, 23, 9);
  for (let i = 0; i < 46; i++) { const a = i * 2.4 + R() * .9, d = Math.pow((i + .6) / 46, .72) * S * .78; X.push(cx + Math.cos(a) * d); Y.push(cy + Math.sin(a) * d); } const n = X.length;
  const g = (x: number, y: number, k: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p: number, r: number) => hash2(p, r, k); return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b - .5; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    // kenarlar pürüzlü: iki ölçekte kaydırma
    const px = x + g(x / 13, y / 13, 1) * 9 + g(x / 4, y / 4, 2) * 3.2, py = y + g(x / 13, y / 13, 3) * 9 + g(x / 4, y / 4, 4) * 3.2; let a = 0, m = 1e9; for (let i = 0; i < n; i++) { const d = (X[i] - px) ** 2 + (Y[i] - py) ** 2; if (d < m) { m = d; a = i; } }
    let e = 1e9, b = 0; for (let i = 0; i < n; i++) { if (i === a) continue; const dx = X[i] - X[a], dy = Y[i] - Y[a], d = (((X[a] + X[i]) / 2 - px) * dx + ((Y[a] + Y[i]) / 2 - py) * dy) / Math.hypot(dx, dy); if (d < e) { e = d; b = i; } }
    const lo = Math.min(a, b), hi = Math.max(a, b), h = hash2(lo, hi, 6), r = Math.hypot(x - cx, y - cy) / (S * .7), w = GEN * (.55 + h * .75) * (1.25 - Math.min(1, r) * .5), t = Math.min(1, .03 + r * .62 + hash2(lo, hi, 8) ** 2 * .42), k = (y * S + x) * 4, ra = Math.hypot(X[a] - cx, Y[a] - cy) / (S * .7), ton = hash2(a, 3, 12);
    o[k] = Math.max(0, 1 - e / w) * 255; o[k + 1] = t * 255; o[k + 2] = (ra < .62 && ton < .2 ? 0 : .25 + ton * .75) * 255; o[k + 3] = Math.min(1, .3 + ra * .6 + hash2(a, 5, 2) * .22) * 255;
  }
  const t = new THREE.DataTexture(o, S, S); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
/** seçili blok çerçevesi + kırık yüzey. uK 0..1 kırılma, uS bloğa özgü tohum (her blokta ve yüzde başka dönüş), uRk blok rengi */
export const catlakMat = () => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uK: { value: 0 }, uS: { value: 0 }, uRk: { value: new THREE.Vector3(.5, .5, .5) }, uC: { value: catlakDoku() } },
  vertexShader: 'precision highp float;in vec3 position,normal;in vec2 uv;uniform mat4 modelMatrix,viewMatrix,projectionMatrix;out vec2 vU;flat out float vF;void main(){vU=uv;vF=dot(abs(normal),vec3(1.,3.,5.))+(normal.x+normal.y+normal.z>0.?0.:1.);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',
  fragmentShader: /*glsl*/`precision highp float;in vec2 vU;flat in float vF;out vec4 o;uniform float uK,uS;uniform vec3 uRk;uniform sampler2D uC;
float yar(vec4 t){float a=smoothstep(t.g-.01,t.g+.05,uK*1.05);float g=mix(.86,.5,clamp((uK*1.05-t.g)*1.7,0.,1.));return smoothstep(g,g+.13,t.r)*a;}
float dok(vec4 t){return step(t.b,.12)*smoothstep(t.a+.12,t.a+.16,uK*1.05);}
void main(){vec2 e=min(vU,1.-vU);float d=min(e.x,e.y),a=smoothstep(.02,.011,d)*.72;vec3 c=vec3(1.,.93,.78)*1.15;if(uK>.015){
 float r=fract(sin(uS*12.9898+vF*78.233)*43758.5453);bool q0=r<.5,q1=fract(r*4.)<.5,q2=fract(r*8.)<.5;vec2 u=vU,s=vec2(1.,-1.1)/float(${S});if(q0){u=u.yx;s=s.yx;}if(q1){u.x=1.-u.x;s.x=-s.x;}if(q2){u.y=1.-u.y;s.y=-s.y;}
 vec4 t=texture(uC,u),t1=texture(uC,u+s*1.6),t2=texture(uC,u-s*1.6);float k=yar(t),p=dok(t),ust=max(yar(t1),dok(t1)),alt=max(yar(t2),dok(t2)),cuk=max(k,p);
 // parça eğimi: oynayan parçalar ışığı farklı alır
 float oy=smoothstep(t.a-.05,t.a+.1,uK)*(1.-p),ton=(t.b-.62)*oy;vec3 q=ton>0.?mix(uRk,vec3(1.),.5):uRk*.18;float A=abs(ton)*(ton>0.?.42:.72);
 float par=max(0.,alt-cuk);q=mix(q,mix(uRk,vec3(1.),.6),par);A=max(A,par*.5);float gol=max(0.,ust-cuk);q=mix(q,uRk*.1,gol*.8);A=max(A,gol*.3);
 vec3 ic=mix(uRk*.34,uRk*.2,ust);q=mix(q,ic,p*(1.-k));A=mix(A,.88,p);q=mix(q,uRk*.055,k);A=mix(A,.94,k);
 c=mix(q,c,a*(1.-A));a=max(a*(1.-A*.8),A);}
 o=vec4(c,a);}` });
