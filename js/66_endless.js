'use strict';
// Estrada Sem Fim: go as far as you can before the clock runs out. A checkpoint every 500 m adds time; the road gets narrower,
// twistier, darker and more slippery the further you go. Each 500 m leg is its own small world, so memory stays flat.
const END_CP_M = 500; function endStart() { return Math.round(57 * (PACE_PAR[PACE] || 1)); } // v10l: was 45 s before the slower pace
const END_RIVALS = [[2.0, 'H. Sato', 'jp'], [3.5, 'Y. Benali', 'ma'], [5.5, 'G. Pryce', 'wa'], [8.0, 'E. Lindqvist', 'se'], [11.0, 'K. Odhiambo', 'ke'], [15.0, 'L. Moretti', 'it'], [20.0, 'A. Virtanen', 'fi']];
// v10o: the road is one road. Each 500 m leg is still its own small world (memory stays flat), but a world starts with the
// last stretch of the road behind (the same points in the same place, the same scenery seed) and ends with the first stretch of the
// next leg. At the checkpoint the car simply drives on: it is not moved, and the trees, fences and ground round it are the ones it
// was already looking at. The country stays Brazil; the light goes from morning to sunset to night and the weather fades in.
const END_PRE = 1500, END_TAIL = 1300, END_STITCH_R = 1000;
const END_BANDS = [
  { to: 2, w: 64, rmin: 170, rmax: 420, dmax: 60, hp: 0, crest: 0.08, ford: 0, look: ['day', 'clear', 'Estrada de terra', 'Dirt road'], surf: ['dirt', 'dirt', 'gravel'] },
  { to: 5, w: 54, rmin: 80, rmax: 260, dmax: 95, hp: 0.05, crest: 0.22, ford: 0.05, look: ['day', 'fog', 'Serra na neblina', 'Misty hills'], surf: ['gravel', 'dirt', 'cobble'] },
  { to: 8, w: 50, rmin: 46, rmax: 160, dmax: 130, hp: 0.16, crest: 0.2, ford: 0.1, look: ['sunset', 'clear', 'Pôr do sol', 'Sunset'], surf: ['gravel', 'sand', 'dirt', 'tarmac'] },
  { to: 1e9, w: 44, rmin: 36, rmax: 110, dmax: 160, hp: 0.26, crest: 0.18, ford: 0.08, look: ['night', 'rain', 'Chuva na noite', 'Rain at night'], surf: ['dirt', 'gravel', 'tarmac'] },
];
// light by distance: [km, ambient colour, sunset glow, darkness]
const END_TOD = [[0, [255, 255, 255], 0, 0], [5.2, [255, 255, 255], 0, 0], [6.2, [255, 196, 150], 0.16, 0], [8.0, [255, 196, 150], 0.16, 0], [9.0, [150, 150, 200], 0.05, 0.45], [11, [84, 92, 150], 0, 1]];
function endBand(km) { return END_BANDS.find(b => km < b.to); }
function endCountry() { return COUNTRIES.find(c => c.id === 'br') || COUNTRIES[0]; }
function endTod(E, km) {
  let i = 0; while (i < END_TOD.length - 1 && km >= END_TOD[i + 1][0]) i++;
  const a = END_TOD[i], b = END_TOD[Math.min(i + 1, END_TOD.length - 1)], t = b === a ? 0 : clamp((km - a[0]) / (b[0] - a[0]), 0, 1), T = E.tod;
  const amb = [0, 1, 2].map(k => Math.round(lerp(a[1][k], b[1][k], t))), gl = lerp(a[2], b[2], t), dk = lerp(a[3], b[3], t);
  T.amb = amb[0] + amb[1] + amb[2] >= 765 ? null : amb; T.glow = gl > 0.005 ? [255, 140, 60, gl] : null; T.dark = dk; T.lights = dk > 0.3;
}
// the last stretch of a leg's road, to start the next world with
function endPre(tr) {
  const i0 = Math.max(0, tr.finishI - Math.round(END_PRE / STEP)), i1 = tr.finishI + 1;
  return { x: tr.x.slice(i0, i1), y: tr.y.slice(i0, i1), a: tr.a.slice(i0, i1), k: tr.k.slice(i0, i1), w: tr.w.slice(i0, i1), s: tr.surf.slice(i0, i1), end: tr.endPose };
}
// the first stretch of a leg (its first few pieces), to end the world before it with
function endTail(script) {
  const out = []; let len = 0;
  for (const tok of script.split(' ')) { out.push(tok); const c = tok[0], p = tok.slice(1).split(',');
    if (c === 's') len += +p[0]; else if (c === 'l' || c === 'r') len += +p[0] * Math.PI / 180 * +p[1];
    if (len >= END_TAIL) break; }
  return out.join(' ');
}
// lay out leg n, carrying on from leg n-1, checked so it never runs back over itself or the road just behind
function endGen(E, n, round) {
  const prev = E.L[n - 1], pre = prev ? endPre(prev.tr) : null, base = prev ? prev.base + prev.len : 0;
  const km = base / 1000, b = endBand(km), bi = END_BANDS.indexOf(b), C = endCountry(), rng = E.rng, LEN = END_CP_M * 7.5;
  const tight = clamp((km - (bi ? END_BANDS[bi - 1].to : 0)) / Math.max(1, Math.min(4, b.to)), 0, 1);
  const okS = Object.keys(C.theme.road || {}).concat(['tarmac', 'cobble']), sl = b.surf.filter(k => okS.includes(k));
  let last = null;
  for (let tries = 0; tries < 40; tries++) {
    const toks = ['w' + b.w, 't' + (sl.length ? sl[(rng() * sl.length) | 0] : C.surf)]; let len = 0, h = 0, ld = 0;
    { const l = 60 + ((rng() * 60) | 0); toks.push('s' + l); len += l; }
    while (len < LEN) {
      const mk = len > END_TAIL + 100 && len < LEN - END_PRE - 200; // crests and fords stay off the stretches two worlds share
      if (rng() < 0.35) { const l = 60 + ((rng() * (km < 2 ? 260 : 160)) | 0); toks.push('s' + l); len += l; if (mk && rng() < b.crest) toks.push('j'); if (mk && rng() < b.ford) toks.push('f'); continue; }
      const hp = rng() < b.hp, r = hp ? Math.max(34, b.rmin - 6) : Math.round(b.rmin + (b.rmax - b.rmin) * Math.pow(rng(), 1 + tight)), d = hp ? 120 + ((rng() * 50) | 0) : Math.round(20 + rng() * (b.dmax - 20));
      let dir = rng() < 0.5 ? -1 : 1; if (Math.abs(h + dir * d) > 110 || (ld === dir && rng() < 0.6)) dir = -dir; if (Math.abs(h + dir * d) > 150) continue;
      toks.push((dir < 0 ? 'l' : 'r') + d + ',' + r); h += dir * d; ld = dir; len += d * Math.PI / 180 * r;
      if (rng() < 0.5) { const l = 40 + ((rng() * 90) | 0); toks.push('s' + l); len += l; }
    }
    const script = toks.join(' '), tr = buildTrack(script, C.surf, b.w, pre ? { pre } : null), wd = b.w * 1.25;
    let ok = true; // keep every bit of road well clear of every other bit, the stretch behind included
    for (let i = 0; i < tr.finishI && ok; i += 3) for (let j = i + Math.ceil(wd * 3.2 / STEP); j <= tr.finishI; j += 3) { const dx = tr.x[i] - tr.x[j], dy = tr.y[i] - tr.y[j]; if (dx * dx + dy * dy < wd * wd * 2.6) { ok = false; break; } }
    last = { script, tr, pre, base, len: (tr.finishI - tr.startI) * STEP / 7.5, b };
    if (ok) break;
  }
  return (E.L[n] = last);
}
// the stage for leg n: its own road, the road behind it and the start of the next leg
function endStage(E, n) {
  for (let k = 0; k <= n + 1; k++) if (!E.L[k]) endGen(E, k);
  for (const k in E.L) if (+k < n - 1) delete E.L[k];
  const L = E.L[n], nx = E.L[n + 1], lk = L.b.look, pt = LANG === 'pt', C = endCountry();
  return { id: 'end' + n, name: (pt ? 'Trecho ' : 'Leg ') + (n + 1) + ' · ' + (pt ? lk[2] : lk[3]), sub: pt ? lk[2] : lk[3], tod: lk[0], todObj: E.tod, weather: lk[1], blurb: '', country: C,
    script: L.script, trackOpt: { pre: L.pre, tail: endTail(nx.script) }, seedKey: 'end' + E.seed, ci: -1, si: n, no: 99, endless: true };
}
// inside placeScenery: drop the new world's own scenery round the checkpoint and copy the old world's there instead
function endStitch(W, mIdx) {
  const S = W.stage.stitch, Wo = S.W, R2 = S.R * S.R, tr = W.track, q = { i: -1, fi: 0, d: 0, ad: 1e9 }, ovEnd = tr.startI + (Wo.track.n - 1 - Wo.track.finishI) - 4;
  const keep = []; for (let k = 0; k < W.ox.length; k++) { const dx = W.ox[k] - S.x, dy = W.oy[k] - S.y; if (dx * dx + dy * dy >= R2) keep.push(k); }
  for (const key of ['ox', 'oy', 'orot', 'om', 'ofl', 'or', 'ohx', 'ohy']) W[key] = keep.map(k => W[key][k]);
  const map = [];
  for (let o = 0; o < Wo.on; o++) {
    const dx = Wo.ox[o] - S.x, dy = Wo.oy[o] - S.y; if (dx * dx + dy * dy >= R2) continue;
    trackQuery(tr, Wo.ox[o], Wo.oy[o], q); if (q.i > ovEnd && q.ad < tr.w[q.i] + 24) continue; // the new road comes back past here later: keep it clear
    let mi = -1; if (Wo.om[o] >= 0) { const m = Wo.models[Wo.om[o]]; mi = mIdx(m.name); if ((Wo.ofl[o] & OB_ANIM) && Wo.models[Wo.om[o] + 1]) mIdx(Wo.models[Wo.om[o] + 1].name); }
    W.ox.push(Wo.ox[o]); W.oy.push(Wo.oy[o]); W.orot.push(Wo.orot[o]); W.om.push(mi); W.ofl.push(Wo.ofl[o]); W.or.push(Wo.or[o]); W.ohx.push(Wo.ohx[o]); W.ohy.push(Wo.ohy[o]);
    map.push(W.ox.length - 1, o);
  }
  W.stitchMap = map;
}
// ground chunks round the checkpoint, nearest first, painted ahead of time
function endChunkList(x, y) {
  const out = [], r = 720, c0 = Math.floor((x - r) / CS), c1 = Math.floor((x + r) / CS), d0 = Math.floor((y - r) / CS), d1 = Math.floor((y + r) / CS);
  for (let cy = d0; cy <= d1; cy++) for (let cx = c0; cx <= c1; cx++) { const dx = (cx + 0.5) * CS - x, dy = (cy + 0.5) * CS - y, d2 = dx * dx + dy * dy; if (d2 < (r + CS) * (r + CS)) out.push([cx, cy, d2]); }
  return out.sort((a, b) => a[2] - b[2]);
}
function endBuild(E, n, run) {
  const tr = run.W.track, st = endStage(E, n); st.stitch = { W: run.W, x: tr.x[tr.finishI], y: tr.y[tr.finishI], R: END_STITCH_R };
  const W2 = buildWorld(st); st.stitch = null; return { st, W2, mi: 0, ci: 0, cl: endChunkList(tr.x[tr.finishI], tr.y[tr.finishI]) };
}
// the next leg is laid out while you drive this one; its scenery and the ground round the checkpoint are prepared a little at a time
function endPrebuild(run) {
  const E = run.end, tr = run.W.track; if (E.next || E.building || run.state !== 'run' || run.car.fi - tr.startI < (tr.finishI - tr.startI) * 0.3) return;
  E.building = true; const n = E.legs + 1;
  setTimeout(() => { if (G.run !== run) { E.building = false; return; } const nx = endBuild(E, n, run), W2 = nx.W2; E.next = nx;
    const bk = () => { if (E.next !== nx || !G.run || G.run.end !== E) return; const t0 = performance.now();
      while (nx.mi < W2.models.length && performance.now() - t0 < 6) { const m = W2.models[nx.mi++]; bakeModel(m, m.Nang); }
      while (nx.mi >= W2.models.length && nx.ci < nx.cl.length && performance.now() - t0 < 6) { const c = nx.cl[nx.ci++]; getChunk(W2, c[0], c[1], true); }
      if (nx.mi < W2.models.length || nx.ci < nx.cl.length) setTimeout(bk, 16); };
    bk(); }, 0);
}
function endDist(run) { const E = run.end, tr = run.W.track; return E.base + Math.max(0, Math.min(run.car.fi, tr.finishI) - tr.startI) * STEP / 7.5; }
// bateu, acabou: on the Endless Road any crash ends the run
const END_SAFE_M = 150, END_SAFE_T = 4;
function endSafe(run) { return endDist(run) < END_SAFE_M || run.t < END_SAFE_T; } // a fair start: the first 150 m or 4 s forgive a knock
function endDustStep(run, dt, fx) {
  const E = run.end, d = endDist(run);
  if (run.t > 5) E.dust += dt * Math.min(10, 6 + 0.3 * d / 1000);
  if (E.dust >= d) endCrash(run, fx, 'dust');
}
function endCrash(run, fx, cause) {
  const E = run.end; if (!E || run.state !== 'run') return;
  if (cause === 'crash' && endSafe(run)) { if (!E.safeSaid) { E.safeSaid = true; if (fx && fx.msg) fx.msg(LANG === 'pt' ? 'Quase! Agora vale' : 'Close one! It counts from now'); } return; }
  E.dist = endDist(run); E.crashed = true; E.cause = cause || 'crash'; run.state = 'done'; run.doneT = 0; run.finishT = run.t; if (fx && fx.endOver) fx.endOver(run);
}
// the checkpoint: the car drives on into the next world without being moved
function endNext(run) {
  const E = run.end, tr = run.W.track, car = run.car;
  run.cpHit = false;
  E.base += (tr.finishI - tr.startI) * STEP / 7.5; E.legs++;
  const km = E.base / 1000, bonus = Math.round(clamp(38 - km * 1.55, 19, 38) * (PACE_PAR[PACE] || 1)); E.lastBonus = 0; // v10q: no clock, so no time bonus
  const pre = E.next && E.next.st.id === 'end' + E.legs ? E.next : endBuild(E, E.legs, run); E.next = null; E.building = false;
  const st = pre.st, W2 = pre.W2; STAGE_BY_ID[st.id] = st; delete STAGE_BY_ID['end' + (E.legs - 2)];
  for (const m of W2.models) bakeModel(m, m.Nang);
  // same place, same road: the car only changes which world's points it counts along
  const shift = W2.track.startI - tr.finishI; car.fi += shift; if (car._pfi != null) car._pfi += shift;
  if (W2.stitchMap) { const sm = W2.stitchMap; for (let k = 0; k < sm.length; k += 2) W2.ofl[sm[k]] = run.W.ofl[sm[k + 1]]; } // cones already knocked stay down
  // a little of the damage is patched up at every checkpoint
  if (car.dmg) { car.dmg *= 0.55; const lv = car.dmg > 520 ? 3 : car.dmg > 260 ? 2 : car.dmg > 90 ? 1 : 0; if (lv < car.dmgLvl) { car.dmgLvl = lv; car.model = carModel(car.spec.id, car.paintIdx, lv, car._cu); } }
  // free the old leg: its ground, and the scenery models only it used
  if (G.W) { for (const ch of G.W.chunks.values()) ch.cv.width = 0; G.W.chunks.clear && G.W.chunks.clear(); const keep = new Set(W2.models); for (const k in _models) if (!keep.has(_models[k])) { const m = _models[k]; if (m.bake && m.bake.cv) m.bake.cv.width = 0; delete _models[k]; } }
  const r2 = makeRun(W2, car.spec.id, car.paintIdx, 'race');
  r2.car = car; r2.state = 'run'; r2.count = 0; r2.end = E; r2.mode = 'endless'; r2.t = run.t; r2.hits = run.hits; r2.penalty = run.penalty; r2._pp = run._pp;
  r2.dPts = run.dPts || 0; r2.topSpeed = run.topSpeed; r2.airT = run.airT; r2.driftT = run.driftT; r2.resets = run.resets;
  G.W = W2; G.run = r2;
  if (wx.kind !== st.weather || wx.next) wx.next = st.weather;
  for (let cy = -2; cy <= 2; cy++) for (let cx = -2; cx <= 2; cx++) getChunk(W2, Math.floor(car.x / CS) + cx, Math.floor(car.y / CS) + cy, true);
  G.chunkBoost = 1.2; // paint the rest of the new ground quickly over the next second
  if (hasUI) UI.endLeg(r2, bonus, st);
}
// roadside boards for the rivals' best distances, and a glowing line across the road at your own record
function drawEndMarks(ctx, world, run) {
  const E = run.end, tr = world.track, legLen = (tr.finishI - tr.startI) * STEP / 7.5, pt = LANG === 'pt';
  const at = (m) => tr.startI + (m - E.base) * 7.5 / STEP, P = {}, Q = {};
  { const fd = at(E.dust), gap = endDist(run) - E.dust; // v10q: the dust storm
    if (fd > run.car.fi - 140 && fd > 1) { ctx.save(); const t = performance.now() / 600;
      for (let j = 0; j < 8; j++) for (let k = -3; k <= 3; k++) { const fi = Math.max(0, fd - j * 5), w = tr.w[Math.min(tr.n - 1, fi | 0)] * 1.7; trackPoint(tr, fi, k / 3 * w + Math.sin(t + j * 1.7 + k) * 8, P);
        const x = scrX(P.x, P.y), y = scrY(P.x, P.y), r = 34 + 10 * Math.sin(t * 1.3 + j + k * 2), g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(176,128,80,' + (j ? 0.5 : 0.32) + ')'); g.addColorStop(1, 'rgba(176,128,80,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
      ctx.restore(); }
    }
  for (const r of END_RIVALS) { const m = r[0] * 1000; if (m < E.base || m > E.base + legLen) continue; const fi = at(m); if (fi < run.car.fi - 40 || fi > run.car.fi + 160) continue;
    trackPoint(tr, fi, tr.w[fi | 0] + 14, P); const x = scrX(P.x, P.y), y = scrY(P.x, P.y);
    ctx.save(); ctx.fillStyle = '#2a2b30'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 26, 3, 26);
    const txt = r[1] + ' · ' + r[0].toFixed(1).replace('.', pt ? ',' : '.') + ' km'; ctx.font = '700 9px ' + (getComputedStyle(document.body).fontFamily || 'sans-serif'); const w = ctx.measureText(txt).width + 8;
    ctx.fillStyle = '#f2c230'; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 40, w, 14); ctx.fillStyle = '#15171c'; ctx.fillText(txt, Math.round(x) + 2, Math.round(y) - 30); ctx.restore(); }
  if (E.best > 0 && E.best >= E.base && E.best <= E.base + legLen) { const fi = at(E.best); if (fi > run.car.fi - 40 && fi < run.car.fi + 160) {
    const w = tr.w[fi | 0]; trackPoint(tr, fi, -w, P); trackPoint(tr, fi, w, Q); const x1 = scrX(P.x, P.y), y1 = scrY(P.x, P.y), x2 = scrX(Q.x, Q.y), y2 = scrY(Q.x, Q.y);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,200,60,' + (0.55 + 0.3 * Math.sin(performance.now() / 120)) + ')'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff6c8'; ctx.stroke(); ctx.restore();
    ctx.save(); ctx.font = '700 10px ' + (getComputedStyle(document.body).fontFamily || 'sans-serif'); ctx.textAlign = 'center'; ctx.fillStyle = '#ffd34a'; ctx.strokeStyle = '#15171c'; ctx.lineWidth = 3; const tx = pt ? 'SEU RECORDE' : 'YOUR RECORD'; ctx.strokeText(tx, (x1 + x2) / 2, Math.min(y1, y2) - 8); ctx.fillText(tx, (x1 + x2) / 2, Math.min(y1, y2) - 8); ctx.restore(); } }
}
// time's up: pay out and keep the records
function endBank(run) {
  const E = run.end, d = Save.d, dist = Math.round(E.dist || endDist(run)), id = run.car.spec.id;
  d.inf = d.inf || { best: 0, byCar: {}, hist: [] };
  const prev = d.inf.best || 0, passed = END_RIVALS.filter(r => r[0] * 1000 <= dist).length;
  const cr = Math.round(dist / 1000 * 90 + passed * 40 + Math.min(300, (run.dPts || 0) / 25));
  d.credits += cr; d.stats.dist += dist / 1000; d.stats.time += run.t;
  d.inf.best = Math.max(prev, dist); d.inf.byCar[id] = Math.max(d.inf.byCar[id] || 0, dist);
  if (dist >= 20) d.inf.hist.push({ m: dist, car: id, day: dayKey(), leg: E.lastName || '' }); d.inf.hist.sort((a, b) => b.m - a.m); d.inf.hist.length = Math.min(d.inf.hist.length, 5);
  Save.store(); try { achCheck(false); } catch (e) { /* ok */ }
  const rank = 1 + END_RIVALS.filter(r => r[0] * 1000 > dist).length;
  return { endless: true, dist, cr, prev, newBest: dist > prev, passed, rank, car: id, leg: E.lastName || '', crashed: !!E.crashed, cause: E.cause || 'crash', t: run.t };
}
