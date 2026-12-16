'use strict';
// challenges on the free-roam map: drift gates, jump marks, hidden festa junina flags, the beach radar and the racha
const FF_FLAGS = [[120, -1, 34], [300, 1, 48], [470, -1, 30], [660, 1, 40], [770, -1, 56], [905, 1, 36], [1100, -1, 44], [1250, 1, 32], [1450, -1, 40], [1655, 1, 46], [1850, -1, 36], [1990, 1, 50]];
const FF_GATES = [212, 406, 553, 746, 880, 1027, 1220, 1414, 1561, 1754, 1888, 2034];
const FF_RADAR = 1150, FF_RACHA = [600, 2070];
const FF = { W: null, flags: [], dk: 0, airT: 0, msgT: 0, prevFi: 0, gates: 0, rc: null, cool: 0, hudKey: '' };
function ffSave() { const d = Save.d; d.free = d.free || {}; d.free.flags = d.free.flags || {}; return d.free; }
function freeMapMarks(cv, W) {
  const c = cv.getContext('2d'), inf = cv.info, px = (x) => inf.ox + (x - inf.m.x0) * inf.sc, py = (y) => inf.oy + (y - inf.m.y0) * inf.sc;
  const want = { igreja_br: ['#fff', 'church'], campinho: ['#3fae5a', 'pitch'], caixa_dagua: ['#5ab0f0', 'tank'], radar_br: ['#ff4a3a', 'radar'] };
  for (let i = 0; i < W.ox.length; i++) { const m = W.models[W.om[i]]; if (!m) continue; const w = want[m.name || m.key]; if (!w) continue;
    const x = px(W.ox[i]), y = py(W.oy[i]); c.fillStyle = w[0]; c.strokeStyle = '#15171c'; c.lineWidth = 1.5;
    if (w[1] === 'church') { c.fillRect(x - 3, y - 2, 6, 6); c.strokeRect(x - 3, y - 2, 6, 6); c.fillRect(x - 0.75, y - 7, 1.5, 5); c.fillRect(x - 2.5, y - 5.5, 5, 1.5); }
    else if (w[1] === 'pitch') { c.fillRect(x - 5, y - 3.5, 10, 7); c.strokeStyle = '#fff'; c.lineWidth = 1; c.strokeRect(x - 5, y - 3.5, 10, 7); c.beginPath(); c.moveTo(x, y - 3.5); c.lineTo(x, y + 3.5); c.stroke(); }
    else { c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); c.stroke(); } }
  c.globalCompositeOperation = 'destination-over'; c.fillStyle = 'rgba(90,176,240,.8)';
  for (let y = 0; y < cv.height; y += 3) for (let x = 0; x < cv.width; x += 3) { const wx = (x - inf.ox) / inf.sc + inf.m.x0, wy = (y - inf.oy) / inf.sc + inf.m.y0; if (lakeAt(W, wx, wy, 200) > 0) c.fillRect(x, y, 3, 3); }
  c.globalCompositeOperation = 'source-over';
}
function freePlace(W, add, at, P, hw, person) {
  FF.flags = [];
  const tr = W.track, rnd = mulberry32(W.seed + 77);
  // people on the village pavements
  for (const z of tr.zones || []) if (z.t === 'village' || z.kind === 'village' || z.village) { const i0 = z.i0 != null ? z.i0 : z.i, i1 = z.i1 != null ? z.i1 : i0 + 80; for (let i = i0 + 4; i < i1 - 4; i += 7) if (rnd() < 0.75) { const sd = rnd() < 0.5 ? -1 : 1; at(i, sd * (hw(i) + 5 + rnd() * 5)); if (person) person(P.x, P.y, P.a + (rnd() < 0.5 ? 0 : Math.PI)); } }
  if (W.stage.id === 'br1') { for (const m of tr.marks) if (m.t === 'bridge') { at(m.i + 2, hw(m.i) + 16); add('balsa_casa', P.x, P.y, P.a, { force: 1, col: 0 }); for (const d of [-22, 22]) { at(m.i + d, -(hw(m.i) + 8)); add('placa_balsa', P.x, P.y, P.a + Math.PI / 2, { force: 1 }); } } return; }
  const got = ffSave().flags;
  FF_FLAGS.forEach((f, k) => { if (got[k]) return; at(f[0], f[1] * (hw(f[0]) + f[2])); const i = add('bandeirinha', P.x, P.y, P.a + 0.4 * f[1], { force: 1, col: 0 }); FF.flags.push({ k, i, x: P.x, y: P.y }); });
  for (const g of FF_GATES) for (const sd of [-1, 1]) { at(g, sd * (hw(g) + 3)); add('poste_portao', P.x, P.y, P.a, { force: 1, col: 0 }); }
  at(FF_RADAR, hw(FF_RADAR) + 9); add('radar_br', P.x, P.y, P.a + Math.PI / 2, { force: 1 });
  at(FF_RACHA[0] - 30, -(hw(FF_RACHA[0]) + 30)); FF.rpark = { x: P.x, y: P.y, a: P.a };
}
const ffL = (pt, en) => LANG === 'pt' ? pt : en;
function ffPay(n) { if (n > 0 && Save.d.car === 'kombosa') n = Math.round(n * 1.3); Save.d.credits = Math.max(0, Save.d.credits + n); Save.store(); }
function ffMsg(t, sub) { const e = document.getElementById('h-fmsg'); if (!e) return; e.innerHTML = t + (sub ? '<small>' + sub + '</small>' : ''); e.classList.add('on'); FF.msgT = 2.6; }
const _ffp = { x: 0, y: 0, a: 0 };
function ffLat(tr, car) { trackPoint(tr, car.fi, 0, _ffp); return (car.x - _ffp.x) * -Math.sin(_ffp.a) + (car.y - _ffp.y) * Math.cos(_ffp.a); }
function ffKmh(car) { return Math.round(kmhOf(car.speed) * (Save.d.set.mph ? 0.621 : 1)); }
function ffCross(a, b, g) { return b - a > 0 && b - a < 6 && a < g && b >= g; }
function freeStep(run, dt) {
  const W = run.W, tr = W.track, car = run.car, fs = ffSave();
  if (FF.W !== W) { FF.W = W; FF.prevFi = car.fi; FF.dk = 0; FF.gates = 0; FF.rc = null; FF.cool = 0; FF.air = false; FF.hudKey = ''; G.ghost = null; }
  const fi = car.fi, pf = FF.prevFi; FF.prevFi = fi;
  FF.dk = Math.max(FF.dk * Math.exp(-dt * 2.5), driftK(car));
  if (FF.msgT > 0) { FF.msgT -= dt; if (FF.msgT <= 0) { const e = document.getElementById('h-fmsg'); if (e) e.classList.remove('on'); } }
  // flags
  for (let j = FF.flags.length - 1; j >= 0; j--) { const f = FF.flags[j]; if (Math.hypot(car.x - f.x, car.y - f.y) < 16) {
    W.ofl[f.i] |= OB_GONE; fs.flags[f.k] = 1; FF.flags.splice(j, 1); const n = Object.keys(fs.flags).length;
    if (n >= FF_FLAGS.length) { ffPay(40 + 300); ffMsg(ffL('Todas as bandeirinhas!', 'Every flag found!'), '+340 CR'); } else { ffPay(40); ffMsg(ffL('Bandeirinha ', 'Flag ') + n + '/' + FF_FLAGS.length, '+40 CR'); }
    Audio2.buy && Audio2.buy(); } }
  const fam = W.stage.id !== 'br1';
  // drift gates
  if (fam) for (const g of FF_GATES) if (ffCross(pf, fi, g)) {
    if (Math.abs(ffLat(tr, car)) < tr.w[g] + 6) { if (FF.dk > 0.45) { FF.gates++; ffPay(10); dailyHit('gate'); ffMsg(ffL('Portão de derrapagem!', 'Drift gate!'), '+10 CR'); } else if ((FF.fails = (FF.fails || 0) + 1) <= 2) ffMsg(ffL('Portão: passe derrapando!', 'Gate: go through sideways!')); }
  }
  // jumps: a mark out of 10 on landing
  if (car.air && !FF.air) { FF.air = true; FF.airT = 0; FF.ax = car.x; FF.ay = car.y; }
  if (FF.air) FF.airT += dt;
  if (!car.air && FF.air) { FF.air = false; const t = FF.airT;
    if (t > 0.3) { const slip = Math.abs(Math.atan2(car.vl || 0, Math.max(1, Math.abs(car.vf || 0)))); let nota = clamp(t * 9, 0, 9) + (slip < 0.15 ? 1 : 0) - (car.hitT > 0 ? 3 : 0); nota = clamp(Math.round(nota * 10) / 10, 0, 10);
      if (nota >= 6) dailyHit('jump');
      const best = fs.jump || 0, pay = Math.round(nota * 2) + (nota > best ? 15 : 0); if (nota > best) fs.jump = nota; ffPay(pay);
      ffMsg(ffL('Salto: nota ', 'Jump: ') + nota.toFixed(1).replace('.', LANG === 'pt' ? ',' : '.') + (nota > best ? ffL(' (recorde!)', ' (best!)') : ''), '+' + pay + ' CR'); } }
  // beach radar
  if (fam && ffCross(pf, fi, FF_RADAR) && car.on) { const k = Math.round(kmhOf(car.speed)), best = fs.radar || 0; if (k >= 110) dailyHit('radar'); const u = Save.d.set.mph ? ' mph' : ' km/h';
    if (k > best) { fs.radar = k; const pay = best ? 20 : 10; ffPay(pay); ffMsg(ffL('Radar da praia: ', 'Beach radar: ') + ffKmh(car) + u, ffL('Recorde! +', 'Record! +') + pay + ' CR'); }
    else { Save.store(); ffMsg(ffL('Radar da praia: ', 'Beach radar: ') + ffKmh(car) + u, ffL('Recorde: ', 'Record: ') + Math.round(best * (Save.d.set.mph ? 0.621 : 1)) + u); } }
  if (fam) rachaStep(run, dt, pf, fi);
  trafficStep(run, dt);
  FF.achT = (FF.achT || 0) + dt; if (FF.achT > 2) { FF.achT = 0; achCheck(false); }
  // hud chips
  const n = Object.keys(fs.flags).length, key = (fam ? 'v' : 's') + n + '|' + FF.gates + '|' + (fs.jump || 0) + '|' + (fs.radar || 0) + LANG;
  if (key !== FF.hudKey) { FF.hudKey = key; const e = document.getElementById('h-ff'); if (e) e.innerHTML = !fam ? (fs.jump ? '<span>' + ffL('Melhor salto ', 'Best jump ') + fs.jump + '</span>' : '') : '<span>' + ffL('Bandeirinhas ', 'Flags ') + n + '/' + FF_FLAGS.length + '</span><span>' + ffL('Portões ', 'Gates ') + FF.gates + '</span>' + (fs.radar ? '<span>' + ffL('Radar ', 'Radar ') + Math.round(fs.radar * (Save.d.set.mph ? 0.621 : 1)) + '</span>' : ''); }
}
// ----- racha: a rival waits by the dirt road and races you to the church -----
function rachaProg(fi) { const tr = FF.W.track, LP = tr.finishI - tr.startI; return fi < FF_RACHA[0] - 200 ? fi + LP : fi; }
function rachaStep(run, dt, pf, fi) {
  const car = run.car, tr = run.W.track, btn = document.getElementById('h-racha'), bar = document.getElementById('h-rbar');
  let rc = FF.rc;
  if ((!rc || rc.st === 'invite') && !bar.hidden) bar.hidden = true;
  if (FF.cool > 0) FF.cool -= dt;
  if (!rc && FF.cool <= 0 && fi > FF_RACHA[0] - 120 && fi < FF_RACHA[0] - 40 && FF.rpark) {
    const pool = CARS.filter(c => c.id !== car.spec.id), sp = pool[(Math.random() * pool.length) | 0];
    rc = FF.rc = { st: 'invite', t: 0, id: sp.id, paint: (Math.random() * sp.paints.length) | 0, name: ['Tonhão', 'Biel', 'Cleitinho', 'Rafinha', 'Zé do Posto', 'Juninho'][(Math.random() * 6) | 0] };
    G.ghost = { x: FF.rpark.x, y: FF.rpark.y, a: FF.rpark.a, model: carModel(sp.id, rc.paint), solid: true };
    btn.textContent = ffL('Aceitar racha', 'Accept the race'); btn.hidden = false; btn.onclick = () => rachaGo(run);
    ffMsg(rc.name + ffL(' chama pra um racha!', ' wants a race!'), ffL('Até a igreja. Ganhou: +250 CR. Perdeu: paga a gasolina.', 'To the church. Win: +250 CR. Lose: you pay for the fuel.')); FF.msgT = 5;
  }
  if (!rc) return;
  rc.t += dt;
  if (rc.st === 'invite') { if (rc.t > 9 || fi > FF_RACHA[0] + 60 || fi < FF_RACHA[0] - 200) { btn.hidden = true; G.ghost = null; FF.rc = null; FF.cool = 30; } return; }
  if (rc.st === 'count') {
    for (const [c, s] of [[car, rc.ps], [rc.run.car, rc.rs]]) { c.x = s.x; c.y = s.y; c.a = s.a; c.vx = c.vy = c.w = 0; c.speed = 0; c.fi = FF_RACHA[0]; }
    const n = Math.ceil(3 - rc.t); if (n !== rc.lastN) { rc.lastN = n; UI.count(n > 0 ? n : 0); if (n > 0) Audio2.click && Audio2.click(); }
    if (rc.t >= 3) { rc.st = 'race'; rc.t = 0; rc.pp = FF_RACHA[0]; rc.rp = FF_RACHA[0]; }
  } else if (rc.st === 'race' || rc.st === 'end') {
    const rr = rc.run; botDrive(rr, rc.skill, rc.inp); stepRun(rr, rc.inp, null);
    const rpNow = rachaProg(rr.car.fi), ppNow = rachaProg(fi);
    rc.rp += clamp(rpNow - rc.rp, -2, 1.5); rc.pp += clamp(ppNow - rc.pp, -2, 1.5);
    // a gentle rubber band so it stays a race
    const gap = rc.rp - rc.pp; rc.skill = clamp(0.86 - gap * 0.0012, 0.72, 0.95);
    G.ghost.x = rr.car.x; G.ghost.y = rr.car.y; G.ghost.a = rr.car.a;
    const span = FF_RACHA[1] - FF_RACHA[0];
    bar.firstElementChild.style.left = clamp((rc.rp - FF_RACHA[0]) / span * 100, 0, 100) + '%'; bar.lastElementChild.style.left = clamp((rc.pp - FF_RACHA[0]) / span * 100, 0, 100) + '%';
    if (rc.st === 'race') {
      if (rc.pp >= FF_RACHA[1]) { rc.st = 'end'; rc.t = 0; ffPay(250); Save.d.free.rachaW = (Save.d.free.rachaW || 0) + 1; dailyHit('racha'); ffMsg(ffL('Você ganhou o racha!', 'You won the race!'), '+250 CR'); FF.msgT = 4; Audio2.buy && Audio2.buy(); }
      else if (rc.rp >= FF_RACHA[1] || rc.t > 150) { rc.st = 'end'; rc.t = 0; const fee = Math.min(80, Save.d.credits); ffPay(-fee); ffMsg(rc.name + ffL(' chegou primeiro.', ' got there first.'), ffL('Você paga a gasolina: -', 'You pay for the fuel: -') + fee + ' CR'); FF.msgT = 4; }
    } else if (rc.t > 3.5) { G.ghost = null; FF.rc = null; FF.cool = 25; bar.hidden = true; }
  }
}
const TRAFFIC = [['besouro', 400], ['kombosa', 1050], ['quadrado', 1650], ['opalao', 820]];
function trafficStep(run, dt) {
  const W = run.W, car = run.car;
  if (!FF.traffic) { FF.traffic = TRAFFIC.map(([id, fi], k) => { const sp = CAR_BY_ID[id], r = makeRun(W, id, (k * 3 + 1) % sp.paints.length, 'free'); r.car.model = carModel(id, (k * 3 + 1) % sp.paints.length); placeCar(W, r.car, fi); return { r, inp: {}, cap: 95 + k * 12 }; }); G.extra = FF.traffic.map(t => ({ x: t.r.car.x, y: t.r.car.y, a: t.r.car.a, model: t.r.car.model })); }
  FF.traffic.forEach((t, k) => {
    const c = t.r.car; botDrive(t.r, 0.55, t.inp); if (c.speed > t.cap) { t.inp.thr = 0; t.inp.brk = c.speed > t.cap + 25 ? 0.4 : 0; }
    // give way: a car close ahead of it on the road makes it ease off
    const dx = car.x - c.x, dy = car.y - c.y, d = Math.hypot(dx, dy);
    if (d < 60 && (dx * Math.cos(c.a) + dy * Math.sin(c.a)) > 0) { t.inp.thr = 0; t.inp.brk = 0.5; }
    stepRun(t.r, t.inp, null);
    if (d < 14 && d > 0.01) { const nx = dx / d, ny = dy / d, push = 14 - d; car.x += nx * push; car.y += ny * push; const vn = car.vx * nx + car.vy * ny; if (vn < 0) { car.vx -= vn * nx * 1.4; car.vy -= vn * ny * 1.4; } if (!t.hitT || t.hitT <= 0) { Audio2.crash && Audio2.crash(0.35); t.hitT = 1; } }
    if (t.hitT > 0) t.hitT -= dt;
    const g = G.extra[k]; g.x = c.x; g.y = c.y; g.a = c.a;
  });
}
function rachaGo(run) {
  const rc = FF.rc, tr = run.W.track, btn = document.getElementById('h-racha'); if (!rc || rc.st !== 'invite') return;
  btn.hidden = true; Audio2.click && Audio2.click();
  const P = { x: 0, y: 0, a: 0 }, half = Math.min(9, tr.w[FF_RACHA[0]] * 0.4);
  trackPoint(tr, FF_RACHA[0], -half, P); rc.ps = { x: P.x, y: P.y, a: P.a };
  trackPoint(tr, FF_RACHA[0], half, P); rc.rs = { x: P.x, y: P.y, a: P.a };
  rc.run = makeRun(run.W, rc.id, rc.paint, 'free'); rc.run.car.model = carModel(rc.id, rc.paint); rc.inp = {}; rc.skill = 0.86;
  rc.st = 'count'; rc.t = 0; rc.lastN = -1;
  G.ghost.model = rc.run.car.model; G.ghost.x = rc.rs.x; G.ghost.y = rc.rs.y; G.ghost.a = rc.rs.a;
  run.car.fi = FF_RACHA[0]; FF.prevFi = FF_RACHA[0];
  document.getElementById('h-rbar').hidden = false;
}
function freeReset() { FF.W = null; FF.rc = null; G.ghost = null; FF.traffic = null; G.extra = null; for (const id of ['h-racha', 'h-rbar']) { const e = document.getElementById(id); if (e) e.hidden = true; } for (const id of ['h-ff', 'h-fmsg']) { const e = document.getElementById(id); if (e) { e.innerHTML = ''; e.classList.remove('on'); } } }
function stepGame(dt) {
  if (G.chunkBoost > 0) G.chunkBoost -= dt;
  if (G.run && G.run.end) { if (G.run.cpHit) endNext(G.run); else endPrebuild(G.run); if (G.run.end.tod) endTod(G.run.end, endDist(G.run) / 1000); }
  const run = G.run;
  G.time += dt;
  G.acc += Math.min(dt, 0.1);
  const inp = G.input, car0 = run.car;
  // the physics runs in fixed steps; the picture shows a blend of the last two steps so it never stutters against the screen's own rhythm
  if (car0._lerp) { if (car0.x === car0._lx && car0.y === car0._ly) { car0.x = car0._rx; car0.y = car0._ry; car0.a = car0._ra; } car0._lerp = false; } // untouched since the last picture: put the true position back (a reset in between keeps its own)
  while (G.acc >= DT) {
    G.acc -= DT;
    car0._px = car0.x; car0._py = car0.y; car0._pa = car0.a;
    if (G.attract || G.auto) { botDrive(run, G.auto || 0.8, inp); inp.assist = 0; } else if (hasUI) { UI.readInput(inp); if (inp.ctl === 'tilt') tiltDrive(run, inp.tilt, inp.tbrk, inp); else sideDrive(run, inp.L, inp.R, inp); assistDrive(run, inp, Save.d.set.stab == null ? 3 : Save.d.set.stab); cornerAssist(run, inp, Save.d.set.cassist == null ? 2 : Save.d.set.cassist | 0); }
    if (G.attract && run.state === 'count') run.count = Math.min(run.count, 0.5);
    stepRun(run, inp, FX);
    if (run.cpHit) break;
    if (run.state === 'free' && !G.attract && hasUI) freeStep(run, DT);
    if (hasUI && !G.attract) { const dk = driftK(run.car); if (dk > 0.5 && !(run._dkOn)) { run._dkOn = 1; UI.haptic(16); } else if (dk < 0.25) run._dkOn = 0; }
    if (G.attract && run.state === 'done' && run.doneT > 2.5) { G.run = makeRun(G.W, run.car.spec.id, 0); debris.length = 0; return; }
  }
  if (G.ghostRec && run.state !== 'count') {
    const f = (run.t * 10), i = Math.floor(f) * 3, r = G.ghostRec;
    if (i + 5 < r.length) { const t = f - Math.floor(f); G.ghost.x = lerp(r[i], r[i + 3], t) / 2; G.ghost.y = lerp(r[i + 1], r[i + 4], t) / 2; G.ghost.a = r[i + 2] / 100 + angDiff(r[i + 5] / 100, r[i + 2] / 100) * t; }
  }
  if (G.run === run && car0._px != null) {
    const al = G.acc / DT, jump = Math.hypot(car0.x - car0._px, car0.y - car0._py) > 20;
    if (!jump) { car0._rx = car0.x; car0._ry = car0.y; car0._ra = car0.a; car0._lerp = true; car0.x = lerp(car0._px, car0.x, al); car0.y = lerp(car0._py, car0.y, al); car0.a = car0._pa + angDiff(car0.a, car0._pa) * al; car0._lx = car0.x; car0._ly = car0.y; }
  }
  carEffects(G, dt);
  stepParticles(dt); stepDebris(dt);
  updateCam(run, dt, false);
  Audio2.update(run, dt, G);
}

function frame(now) {
  requestAnimationFrame(frame);
  if (G.film) return; // the trailer tool draws each picture itself (test/film.js)
  const dt = Math.min(0.1, (now - G.last) / 1000 || 0.016); G.last = now;
  G.fps += (1 / Math.max(dt, 0.001) - G.fps) * 0.05;
  if (!G.W || !G.run) { if (hasUI) UI.hud(G, dt); return; }
  if (G.state === 'race' || G.state === 'attract') stepGame(dt);
  else if (G.state === 'paused') { /* frozen frame */ }
  // a slow phone drops the shadow pass by itself
  if (G.state === 'race' && V.quality > 0) { G.slowT = G.fps < 38 ? (G.slowT || 0) + dt : 0; if (G.slowT > 4) { V.quality = 0; G.slowT = 0; } }
  else if (G.state === 'race' && !G.dprCap && (window.devicePixelRatio || 1) > 1.3) { G.slowT2 = G.fps < 32 ? (G.slowT2 || 0) + dt : 0; if (G.slowT2 > 5) { G.dprCap = 1.25; window.dispatchEvent(new Event('resize')); } }
  renderFrame(G, dt);
  if (hasUI) UI.hud(G, dt);
}

function boot() {
  V.cv = document.getElementById('game');
  const rs = () => { const r = V.cv.parentElement.getBoundingClientRect(); resizeView(Math.max(200, r.width), Math.max(200, r.height), Math.min(G.dprCap || 3, window.devicePixelRatio || 1)); if (hasUI) UI.resize(); };
  window.addEventListener('resize', rs); rs();
  if (window.ResizeObserver) new ResizeObserver(rs).observe(V.cv.parentElement);
  if (hasUI) UI.boot();
  requestAnimationFrame(frame);
}
if (!location.hash.startsWith('#gallery')) boot();

// hooks for the test scripts
window.__dbg = {
  G,
  tick(dt) { if (G.W && G.run) { if (G.state === 'race' || G.state === 'attract') stepGame(dt); renderFrame(G, dt); } if (hasUI) UI.hud(G, dt); }, load: (s, c, p, o) => loadStage(s, c || 'besouro', p || 0, o),
  sim(sec, bot) { const run = G.run, inp = G.input; const n = Math.round(sec * 120); for (let i = 0; i < n; i++) { if (bot !== false) botDrive(run, bot || 0.9, inp); if (run.state === 'count') run.count = 0; stepRun(run, inp, FX); if (i % 2 === 0) { carEffects(G, 1 / 60); stepParticles(1 / 60); stepDebris(1 / 60); updateCam(run, 1 / 60, false); } } },
  // a clumsy player: on/off steering and pedals, late reactions, for difficulty checks
  digital(stageId, carId, skill, lag) {
    const run = makeRun(buildWorld(STAGE_BY_ID[stageId]), carId || 'besouro', 0), b = { steer: 0, thr: 0, brk: 0, hb: false }, inp = { steer: 0, thr: 0, brk: 0, hb: false }, q = [];
    let n = 0, stuck = 0; run.botLag = lag / 120;
    while (run.state !== 'done' && n < 120 * 300) {
      botDrive(run, skill, b); const dith = 0.12 + 0.88 * Math.abs(((n / 18) % 1) * 2 - 1); q.push([Math.abs(b.steer) > dith ? sign(b.steer) : 0, b.brk > 0.3 ? 1 : 0]); // taps at about 7 a second
      const o = q.length > lag ? q.shift() : [0, 0];
      inp.steer = o[0]; inp.brk = o[1]; inp.thr = o[1] ? 0 : 1; inp.hb = false; softenSteer(run, inp);
      stepRun(run, inp, null); n++;
      if (run.state === 'run' && run.car.speed < 4) { if (++stuck > 360) { resetCar(run, 0); stuck = 0; } } else stuck = 0;
    }
    return { t: run.finishT, par: PARS[stageId], ratio: +(run.finishT / PARS[stageId]).toFixed(2), hits: run.hits, resets: run.resets, done: run.state === 'done' };
  },
  botTime, botDrive, stepRun, STAGES, CARS, cam, V,
  prof: { render: () => renderFrame(G, 0.016), step: () => { for (let i = 0; i < 2; i++) stepRun(G.run, G.input, FX); }, hud: () => UI.hud(G, 0.016) },
};
