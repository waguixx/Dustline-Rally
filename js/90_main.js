'use strict';
// ---------- game loop ----------
const G = { state: 'boot', W: null, run: null, ghost: null, ghostRec: null, time: 0, attract: false, acc: 0, last: 0, chunkBudget: 1, cue: null, loadToken: 0, input: { steer: 0, thr: 0, brk: 0, hb: false }, fps: 60 };
const hasUI = typeof UI !== 'undefined';

const FX = {
  land(car, v) { cam.shake = Math.min(1, cam.shake + v / 260); const col = dustCol(G.W, car.surf); for (let k = 0; k < 10; k++) { const a = Math.random() * TAU; spawnP(0, car.x + Math.cos(a) * 8, car.y + Math.sin(a) * 8, 1, Math.cos(a) * 50 + car.vx * 0.2, Math.sin(a) * 50 + car.vy * 0.2, 6, 0.6, 3, 8, col); } Audio2.thud(Math.min(1, v / 160)); if (G.run.car === car && hasUI) UI.haptic(20); },
  jump(car) { Audio2.whoosh(); },
  splash(car, big) { for (let k = 0; k < 26; k++) { const a = Math.random() * TAU, s = 30 + Math.random() * 90; spawnP(1, car.x, car.y, 2, Math.cos(a) * s, Math.sin(a) * s, 80 + Math.random() * 120, 0.7, Math.random() < 0.4 ? 2 : 1, 0, Math.random() < 0.5 ? '#eaf4fa' : cssCol(G.W.theme.water[2])); } Audio2.splash(); },
  knock(run, o, car) {
    const W = run.W, m = W.models[W.om[o]];
    bakeModel(m, m.Nang);
    const a = Math.random() * TAU;
    debris.push({ m, x: W.ox[o], y: W.oy[o], z: 1, vx: car.vx * 0.9 + Math.cos(a) * 40, vy: car.vy * 0.9 + Math.sin(a) * 40, vz: 90 + Math.random() * 80, rot: W.orot[o], w: (Math.random() - 0.5) * 14, life: 2.2 });
    if (debris.length > 24) debris.shift();
    Audio2.knock(); cam.shake = Math.min(1, cam.shake + 0.15);
  },
  crash(car, imp, x, y, mi, glance) {
    if (!G.attract && G.run && G.run.end && G.run.car === car && G.run.state === 'run' && (!glance || imp >= 60)) endCrash(G.run, this, 'crash');
    cam.shake = Math.min(1, cam.shake + imp / 200);
    const m = mi >= 0 ? G.W.models[mi] : null, leafy = m && /pine|spruce|birch|oak|sitka|cedar|sakura|maple|olive|cypress|acacia|palm|bush|hedge|poplar|bamboo/.test(m.name);
    for (let k = 0; k < 8; k++) { const a = Math.random() * TAU, s = 30 + Math.random() * 70; spawnP(1, x, y, 4 + Math.random() * 8, Math.cos(a) * s, Math.sin(a) * s, 60 + Math.random() * 60, 0.7, 1, 0, leafy ? (m.name.startsWith('sakura') ? '#f5b5cc' : m.name.startsWith('snow') ? '#ffffff' : '#4f8a45') : (k % 2 ? '#f6c62c' : '#d8d8d8')); }
    Audio2.crash(Math.min(1, imp / 180)); if (hasUI) UI.haptic(40);
    if (!G.attract && car.dmg != null) { car.dmg += imp * (car.spec.id === 'besouro' ? 0.6 : 1); const lv = car.dmg > 520 ? 3 : car.dmg > 260 ? 2 : car.dmg > 90 ? 1 : 0; if (lv > car.dmgLvl) { car.dmgLvl = lv; car.model = carModel(car.spec.id, car.paintIdx, lv, car._cu); } }
  },
  beep(n) { if (G.attract) return; Audio2.beep(n); if (hasUI) UI.count(n); },
  split(run, i) { if (G.attract) return; Audio2.chime(); if (hasUI) UI.split(run, i); },
  finish(run) { if (G.attract) return; Audio2.finish(); if (hasUI) UI.finish(run); },
  endOver(run) { Audio2.finish(); if (hasUI) UI.endOver(run); },
  msg(t) { if (hasUI && !G.attract) UI.toast(t); },
};

function loadStage(stageId, carId, paint, opts) {
  opts = opts || {};
  const token = ++G.loadToken;
  G.state = 'loading';
  const stage = STAGE_BY_ID[stageId];
  return new Promise((resolve) => {
    const prog = (p, t) => { if (hasUI && !opts.quiet) UI.loading(p, t); };
    prog(0.02, 'Laying out the stage');
    setTimeout(() => {
      if (token !== G.loadToken) return;
      const W = buildWorld(stage);
      let mi = 0;
      const bakeSome = () => {
        if (token !== G.loadToken) return;
        const t0 = performance.now();
        while (mi < W.models.length && performance.now() - t0 < 14) { const m = W.models[mi++]; bakeModel(m, m.Nang); }
        prog(0.15 + 0.6 * mi / W.models.length, 'Stacking the scenery');
        if (mi < W.models.length) return setTimeout(bakeSome, 0);
        // free the previous world, and the scenery models only it used
        if (G.W && G.W !== W) { for (const ch of G.W.chunks.values()) ch.cv.width = 0; const keep = new Set(W.models); for (const k in _models) if (!keep.has(_models[k])) { const m = _models[k]; if (m.bake && m.bake.cv) m.bake.cv.width = 0; delete _models[k]; } for (const k in _carModelCache) delete _carModelCache[k]; }
        G.W = W; G.run = makeRun(W, carId, paint, opts.mode);
        G.attract = !!opts.attract;
        P.n = 0; debris.length = 0; G.acc = 0;
        initWeather(stage.weather);
        updateCam(G.run, 0.016, true);
        // ground around the start
        const car = G.run.car; let k = 0; const list = [];
        for (let cy = -4; cy <= 4; cy++) for (let cx = -4; cx <= 4; cx++) list.push([Math.floor(car.x / CS) + cx, Math.floor(car.y / CS) + cy]);
        list.sort((a, b) => Math.hypot(a[0] * CS - car.x, a[1] * CS - car.y) - Math.hypot(b[0] * CS - car.x, b[1] * CS - car.y));
        const gen = () => {
          if (token !== G.loadToken) return;
          const t1 = performance.now();
          while (k < list.length && performance.now() - t1 < 14) { getChunk(W, list[k][0], list[k][1], true); k++; }
          prog(0.75 + 0.25 * k / list.length, 'Painting the ground');
          if (k < list.length) return setTimeout(gen, 0);
          G.ghost = null; G.ghostRec = null; if (typeof freeReset === 'function') freeReset();
          if (opts.ghost) { const rec = unpackGhost(opts.ghost.data); if (rec) { G.ghostRec = rec; G.ghost = { x: rec[0] / 2, y: rec[1] / 2, a: rec[2] / 100, model: carModel(opts.ghost.car || carId, opts.ghost.paint || 0) }; } }
          G.state = opts.attract ? 'attract' : 'race';
          resolve(W);
        };
        gen();
      };
      bakeSome();
    }, 30);
  });
}
