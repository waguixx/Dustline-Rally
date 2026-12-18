'use strict';
// ---------- game loop ----------
const G = { state: 'boot', W: null, run: null, ghost: null, ghostRec: null, time: 0, attract: false, acc: 0, last: 0, chunkBudget: 1, cue: null, loadToken: 0, input: { steer: 0, thr: 0, brk: 0, hb: false }, fps: 60 };
const hasUI = typeof UI !== 'undefined';

// a small cartoon explosion: white flash, orange and yellow sparks, then a grey puff that drifts up
function poof(x, y, vx, vy) {
  vx = vx || 0; vy = vy || 0;
  for (let k = 0; k < 6; k++) { const a = Math.random() * TAU, s = 10 + Math.random() * 30; spawnP(1, x, y, 5, vx * 0.2 + Math.cos(a) * s, vy * 0.2 + Math.sin(a) * s, 40, 0.18, 4, 0, '#fff6d8'); }
  for (let k = 0; k < 18; k++) { const a = Math.random() * TAU, s = 50 + Math.random() * 120; spawnP(1, x, y, 4 + Math.random() * 6, vx * 0.3 + Math.cos(a) * s, vy * 0.3 + Math.sin(a) * s, 60 + Math.random() * 90, 0.35 + Math.random() * 0.35, k % 3 === 0 ? 2 : 1, 0, ['#ffd23f', '#ff8a1f', '#ff5a1f', '#fff1a8'][k % 4]); }
  for (let k = 0; k < 10; k++) { const a = Math.random() * TAU, s = 12 + Math.random() * 34; spawnP(0, x + Math.cos(a) * 3, y + Math.sin(a) * 3, 3, vx * 0.15 + Math.cos(a) * s, vy * 0.15 + Math.sin(a) * s, 22 + Math.random() * 18, 0.8 + Math.random() * 0.5, 4, 10, k % 2 ? '#8a8a92' : '#b9b9c2'); }
}
const FX = {
  land(car, v) { cam.shake = Math.min(1, cam.shake + v / 260); const col = dustCol(G.W, car.surf); for (let k = 0; k < 10; k++) { const a = Math.random() * TAU; spawnP(0, car.x + Math.cos(a) * 8, car.y + Math.sin(a) * 8, 1, Math.cos(a) * 50 + car.vx * 0.2, Math.sin(a) * 50 + car.vy * 0.2, 6, 0.6, 3, 8, col); } if (!G.attract) { Audio2.thud(Math.min(1, v / 160)); if (G.run && G.run.car === car && hasUI) UI.haptic(20); } },
  jump(car) { if (!G.attract) Audio2.whoosh(); },
  splash(car, big) { for (let k = 0; k < 26; k++) { const a = Math.random() * TAU, s = 30 + Math.random() * 90; spawnP(1, car.x, car.y, 2, Math.cos(a) * s, Math.sin(a) * s, 80 + Math.random() * 120, 0.7, Math.random() < 0.4 ? 2 : 1, 0, Math.random() < 0.5 ? '#eaf4fa' : cssCol(G.W.theme.water[2])); } if (!G.attract) Audio2.splash(); },
  knock(run, o, car, soft) {
    const W = run.W, m = W.models[W.om[o]];
    bakeModel(m, m.Nang);
    const ox = W.ox[o], oy = W.oy[o];
    if (soft) {
      const nm = m ? m.name || '' : '';
      const cols = nm === 'drybush' ? ['#8a7a3c', '#a8964a', '#c4b060', '#6b4a30']
        : nm === 'bush_jp' ? ['#2f6a38', '#3f8443', '#f5b5cc', '#5a9e4a']
        : nm === 'gorse' ? ['#35603a', '#457a40', '#f2c230', '#5a8a44']
        : nm === 'heather' ? ['#5a4a5a', '#a868b8', '#4f6a4a']
        : nm === 'berry' ? ['#35603a', '#4f8a45', '#6a5acd']
        : ['#2f6a2c', '#3f8a36', '#5aa646', '#6b4a30'];
      for (let k = 0; k < 14; k++) {
        const a = Math.random() * TAU, s = 25 + Math.random() * 85;
        spawnP(1, ox + (Math.random() - 0.5) * 6, oy + (Math.random() - 0.5) * 6, 2 + Math.random() * 5,
          car.vx * 0.45 + Math.cos(a) * s, car.vy * 0.45 + Math.sin(a) * s, 55 + Math.random() * 75,
          0.55 + Math.random() * 0.4, k % 3 === 0 ? 2 : 1, 0, cols[k % cols.length]);
      }
      if (!G.attract) { (Audio2.crunch ? Audio2.crunch() : Audio2.knock()); if (hasUI) UI.haptic(8, 80); }
      cam.shake = Math.min(1, cam.shake + 0.06);
      return;
    }
    const a = Math.random() * TAU;
    debris.push({ m, x: ox, y: oy, z: 1, vx: car.vx * 0.9 + Math.cos(a) * 40, vy: car.vy * 0.9 + Math.sin(a) * 40, vz: 90 + Math.random() * 80, rot: W.orot[o], w: (Math.random() - 0.5) * 14, life: 2.2 });
    if (debris.length > 24) debris.shift();
    if (!G.attract) { Audio2.knock(); if (hasUI) UI.haptic([14, 18, 10], 80); }
    cam.shake = Math.min(1, cam.shake + 0.15);
  },
  crash(car, imp, x, y, mi, glance) {
    cam.shake = Math.min(1, cam.shake + imp / 200);
    const m = mi >= 0 ? G.W.models[mi] : null, leafy = m && /pine|spruce|birch|oak|sitka|cedar|sakura|maple|olive|cypress|acacia|palm|bush|hedge|poplar|bamboo/.test(m.name);
    for (let k = 0; k < 8; k++) { const a = Math.random() * TAU, s = 30 + Math.random() * 70; spawnP(1, x, y, 4 + Math.random() * 8, Math.cos(a) * s, Math.sin(a) * s, 60 + Math.random() * 60, 0.7, 1, 0, leafy ? (m.name.startsWith('sakura') ? '#f5b5cc' : m.name.startsWith('snow') ? '#ffffff' : '#4f8a45') : (k % 2 ? '#f6c62c' : '#d8d8d8')); }
    if (!leafy && imp > 30) sparks(x, y, car.vx, car.vy, 6 + Math.min(14, imp / 12 | 0)); // v11: metal on wall, rail or rock
    if (!G.attract) { Audio2.crash(Math.min(1, imp / 180)); if (hasUI) UI.haptic(imp >= 90 ? [45, 30, 65] : (imp >= 50 ? 36 : 22)); }
    const mult = car.spec.id === 'besouro' ? 0.6 : 1;
    if (!G.attract && car.dmg != null) { car.dmg += imp * mult; const lv = car.dmg > 520 ? 3 : car.dmg > 260 ? 2 : car.dmg > 90 ? 1 : 0; if (lv > car.dmgLvl) { car.dmgLvl = lv; car.model = carModel(car.spec.id, car.paintIdx, lv, car._cu); } }
    this.hurt(car, (glance ? imp * 0.16 : imp * 0.42) * mult);
  },
  // rally, endless and fuga: knocks take a bite out of the car's health, and at zero the car is wrecked
  hurt(car, loss) {
    if (G.attract || !G.run || G.run.mode === 'free' || G.run.car !== car || G.run.state !== 'run' || !(loss > 0)) return;
    if (car._invulnT > 0) return;
    car.hp = Math.max(0, (car.hp != null ? car.hp : 100) - loss);
    car.hpHitT = performance.now();
    if (car.hp <= 0) {
      if (G.run.end) {
        if (typeof endSafe === 'function' && endSafe(G.run)) { car.hp = 1; endCrash(G.run, this, 'crash'); return; }
        for (let k = 0; k < 14; k++) { const a = Math.random() * TAU, s = 20 + Math.random() * 70; spawnP(0, car.x, car.y, 4, Math.cos(a) * s, Math.sin(a) * s, 26, 0.9, 4, 12, k % 3 === 0 ? '#ff6a28' : '#2a2c32'); }
        endCrash(G.run, this, 'crash');
        return;
      }
      G.run.wrecked = true; G.run.state = 'done'; G.run.doneT = 0; G.run.finishT = G.run.t;
      for (let k = 0; k < 14; k++) { const a = Math.random() * TAU, s = 20 + Math.random() * 70; spawnP(0, car.x, car.y, 4, Math.cos(a) * s, Math.sin(a) * s, 26, 0.9, 4, 12, k % 3 === 0 ? '#ff6a28' : '#2a2c32'); }
      if (hasUI && UI.wrecked) UI.wrecked(G.run);
    }
  },
  // running into a person: they vanish in a cartoon puff (flash, sparks, smoke) and the car loses some health
  person(run, o, car) {
    const W = run.W, ox = W.ox[o], oy = W.oy[o];
    poof(ox, oy, car.vx, car.vy);
    cam.shake = Math.min(1, cam.shake + 0.22);
    if (!G.attract) { Audio2.crash(0.45); if (Audio2.pop) Audio2.pop(); if (hasUI) UI.haptic(30); }
    this.hurt(car, 8 * (car.spec.id === 'besouro' ? 0.6 : 1));
  },
  // a cruiser shoving the player (Modo Fuga)
  ram(car, kick) { if (!G.attract && hasUI) UI.haptic(Math.min(60, 15 + kick / 4)); },
  beep(n) { if (G.attract) return; Audio2.beep(n); if (hasUI) UI.count(n); },
  split(run, i) { if (G.attract) return; Audio2.chime(); if (hasUI) UI.split(run, i); },
  finish(run) { if (G.attract) return; Audio2.finish(); if (hasUI) UI.finish(run); },
  endOver(run) { Audio2.finish(); if (hasUI) UI.endOver(run); },
  endRevive(run) { if (hasUI && UI.endRevive) UI.endRevive(run); else if (typeof endFinalize === 'function') endFinalize(run, this); },
  msg(t) { if (hasUI && !G.attract) UI.toast(t); },
  perfect(run, bonus) { if (G.attract || !G.run || G.run !== run) return; Audio2.perfect(); backfire(run.car, true); if (typeof Save !== 'undefined' && Save.d && Save.d.stats) { Save.d.stats.perfects = (Save.d.stats.perfects || 0) + 1; if (typeof dailyHit === 'function') dailyHit('perfect'); if (Save.d.stats.perfects >= 10 && typeof achCheck === 'function') achCheck(false); } if (hasUI) { UI.perfect(run, bonus); UI.haptic(18); } },
  launch(run) {
    if (G.attract || !G.run || G.run !== run) return;
    const car = run.car, ca = Math.cos(car.a), sa = Math.sin(car.a);
    if (Audio2.launch) Audio2.launch(); else Audio2.perfect();
    if (typeof backfire === 'function') { backfire(car, true); setTimeout(() => { if (G.run === run && run.state === 'run') backfire(car, true); }, 110); }
    for (let k = 0; k < 14; k++) {
      const side = (k % 2 ? 1 : -1) * (2 + Math.random() * 4);
      const bx = car.x - ca * 14 - sa * side, by = car.y - sa * 14 + ca * side;
      spawnP(0, bx, by, 2, -ca * (25 + Math.random() * 45) + (Math.random() - 0.5) * 18, -sa * (25 + Math.random() * 45) + (Math.random() - 0.5) * 18, 12 + Math.random() * 14, 0.55 + Math.random() * 0.35, 3, 9, k % 3 === 0 ? '#e6e8ee' : '#b8bcc6');
    }
    if (hasUI) { if (UI.launch) UI.launch(run); UI.haptic([18, 24, 22]); }
  },
  spin(car) { if (G.attract || !G.run || G.run.car !== car) return; Audio2.whoosh(); if (hasUI) UI.haptic(30); },
};

function loadStage(stageId, carId, paint, opts) {
  opts = opts || {};
  const stage = STAGE_BY_ID[stageId] || (typeof STAGES !== 'undefined' && STAGES[0]);
  if (!stage) return Promise.resolve(null);
  const token = ++G.loadToken;
  G.state = 'loading';
  G.ghost = null; G.ghostRec = null; G.cue = null;
  if (typeof freeReset === 'function') freeReset();
  if (typeof endCleanup === 'function') endCleanup();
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
        debris.length = 0;
        if (G.W && G.W !== W) {
          for (const ch of G.W.chunks.values()) ch.cv.width = 0;
          G.W.chunks.clear && G.W.chunks.clear();
          if (typeof clearModelCache === 'function') clearModelCache(new Set(W.models.map(m => m.name)));
          else {
            const keep = new Set(W.models);
            for (const k in _models) if (!keep.has(_models[k])) { const m = _models[k]; if (typeof disposeModel === 'function') disposeModel(m); else if (m.bake && m.bake.cv) m.bake.cv.width = 0; delete _models[k]; }
          }
          for (const k in _carModelCache) { if (typeof disposeModel === 'function') disposeModel(_carModelCache[k]); delete _carModelCache[k]; }
        }
        G.ghost = null; G.ghostRec = null; G.cue = null;
        if (typeof freeReset === 'function') freeReset();
        if (typeof endCleanup === 'function') endCleanup();
        G.W = W; G.run = makeRun(W, carId, paint, opts.mode, opts.stock ? { stock: true } : undefined);
        G.attract = !!opts.attract;
        P.n = 0; G.acc = 0;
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
          setupGhost(W, stage, carId, paint, opts);
          if (stage.free && !opts.attract && typeof freePrewarm === 'function') freePrewarm(carId);
          if (G.run && G.run.car && G.run.car.model && G.run.car.model.hd && (V.quality === 0 || G.carBaked) && typeof bakeModel === 'function') {
            bakeModel(G.run.car.model, 48, G.run.car.model.trackScale || 0.5);
          }
          G.state = opts.attract ? 'attract' : 'race';
          resolve(W);
        };
        gen();
      };
      bakeSome();
    }, 30);
  });
}

function setupGhost(W, stage, carId, paint, opts) {
  G.ghost = null; G.ghostRec = null; G.ghostBot = null;
  if (opts.ghost) {
    const rec = unpackGhost(opts.ghost.data);
    if (rec) { G.ghostRec = rec; G.ghost = { x: rec[0] / 2, y: rec[1] / 2, a: rec[2] / 100, model: carModel(opts.ghost.car || carId, opts.ghost.paint || 0) }; }
  } else if (opts.medalGhost && !opts.attract && !stage.free && !stage.endless && typeof medalTimes === 'function') {
    const mt = medalTimes(stage), tgtT = mt[opts.medalGhost - 1] || 70;
    const gr = makeRun(W, carId, paint, 'race', { stock: true });
    gr.state = 'run'; gr.count = 0; gr.isGhost = true;
    const m = carModel(carId, paint);
    if (typeof bakeModel === 'function') bakeModel(m, 48, m.hd ? 0.5 : 1);
    G.ghostBot = { run: gr, inp: { steer: 0, thr: 0, brk: 0, hb: false }, medal: opts.medalGhost, tgtT, acc: 0, skill: opts.medalGhost >= 3 ? 0.94 : opts.medalGhost === 2 ? 0.84 : 0.74 };
    G.ghost = { x: gr.car.x, y: gr.car.y, a: gr.car.a, model: m, medal: opts.medalGhost };
  }
}

// Instant in-memory restart when retrying the same rally or daily stage — no loading screen or world rebuild
function quickRestartStage(stageId, carId, paint, opts) {
  opts = opts || {};
  const W = G.W;
  if (!W || !W.stage || W.stage.id !== stageId || W.stage.free || W.stage.endless || opts.attract || G.attract) return false;
  G.loadToken++;
  if (typeof freeReset === 'function') freeReset();
  if (typeof endCleanup === 'function') endCleanup();
  // restore any knocked-down cones, signs, bushes or spectators
  if (W.ofl) for (let i = 0; i < W.on; i++) W.ofl[i] &= ~OB_GONE;
  // wipe tyre marks and invalidate only the ground chunks that were painted on
  W.mk = null; W.mkCol = null; W.mkIdx = null; W.mkN = 0;
  if (W._dirtyChunks && W._dirtyChunks.size) {
    for (const k of W._dirtyChunks) {
      const ch = W.chunks.get(k);
      if (ch) { ch.cv.width = 0; W.chunks.delete(k); }
    }
    W._dirtyChunks.clear();
  }
  debris.length = 0;
  P.n = 0; G.acc = 0; G.cue = null; G.attract = false;
  if (typeof V !== 'undefined' && V.flashes) V.flashes.length = 0;
  G.run = makeRun(W, carId, paint, opts.mode, opts.stock ? { stock: true } : undefined);
  const car = G.run.car;
  // ensure chunks directly around the start line are ready immediately
  const scx = Math.floor(car.x / CS), scy = Math.floor(car.y / CS);
  for (let cy = -2; cy <= 2; cy++) for (let cx = -2; cx <= 2; cx++) getChunk(W, scx + cx, scy + cy, true);
  initWeather(W.stage.weather);
  updateCam(G.run, 0.016, true);
  setupGhost(W, W.stage, carId, paint, opts);
  G.state = 'race';
  return true;
}

