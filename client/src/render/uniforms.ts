import * as THREE from 'three';
const v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) }), f = (x = 0) => ({ value: x });
export const U = {
  uTime: f(), uWet: f(), uSnowA: f(), uNight: f(), uFog: f(.0022), uFogH: f(.1), uShOn: f(0), uWind: f(.3), uFlashSky: f(), uUnder: f(), uCloud: f(.5), uAurora: f(), uGokk: f(), uRad: f(120), uSat: f(1.08), /** gölge yumuşatma yarıçapı */ uShR: f(.0008), /** gelişmiş ışık: parıltı, yansıma, bulut gölgesi */ uIs: f(1), /** portrede saydamlık kapsama olarak yazılır */ uKap: f(0), /** doğrudan yolda kenar kararması: ölçek, orta ve güç */ uVg: { value: new THREE.Vector4() }, uVk: f(0),
  uSunDir: v3(.5, .7, .3), uSunCol: v3(3, 2.8, 2.4), uAmbS: v3(.6, .8, 1), uAmbG: v3(.3, .28, .22), uZen: v3(.1, .3, .7), uHor: v3(.6, .75, .9), uGlow: v3(1, .7, .4), uEye: v3(), uFogTint: v3(1, 1, 1), uTint: v3(1, 1, 1),
  uPL: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uPLc: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) }, uPLn: { value: 0 }, uPull: { value: new THREE.Vector4() },
  uSh0: { value: null as any }, uSh1: { value: null as any }, uShM0: { value: new THREE.Matrix4() }, uShM1: { value: new THREE.Matrix4() }, uNoise: { value: null as any },
  uAlb: { value: null as any }, uSrf: { value: null as any }, /** ince ayrıntı dizisi (taş, toprak, çim, ahşap, kabuk, kar, metal, seramik, dokuma) */ uDet: { value: null as any }, uMask: { value: null as any },
};
