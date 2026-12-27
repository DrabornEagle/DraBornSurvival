/* Dişli Ay: kapalı ve açık ağız */
await kurulum(); U.uSunDir.value.set(-.62, .5, .6).normalize(); U.uSunCol.value.set(2.5, 2.05, 1.7); U.uAmbS.value.set(.34, .4, .6); U.uAmbG.value.set(.62, .26, .12); U.uZen.value.set(.12, .16, .3); U.uHor.value.set(.5, .22, .12); E.fx.sat = 1.14;
const r = new Rig(creature('ay'), false); E.scene.add(r.grp); const kur = j => { r.zero(); r.y = Y; r.u.uLit.value.set(1, 0, 1.5, 0); r.r('h0', .34, .6, .16); r.r('jaw', j); r.yaw = -.2; r.update(); };
sigdir([() => kur(0), () => kur(.62)], 60, 6, .02, 1.03); const t = document.createElement('canvas'); t.width = W * 2; t.height = H; const x = t.getContext('2d'); [0, .62].forEach((j, i) => { kur(j); x.drawImage(tuval(mat()), i * W, 0); }); return { ay: t.toDataURL('image/png') };
