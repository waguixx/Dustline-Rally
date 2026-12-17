'use strict';
// Estrada Sem Fim "Volta ao Mundo": começa fácil e vai ficando cada vez mais difícil,
// passando pelos 8 países do campeonato a cada ~2,5 km com eventos dinâmicos.
const END_CP_M = 500; function endStart() { return Math.round(57 * (PACE_PAR[PACE] || 1)); }
const END_RIVALS = [[2.0, 'H. Sato', 'jp'], [3.5, 'Y. Benali', 'ma'], [5.5, 'G. Pryce', 'wa'], [8.0, 'E. Lindqvist', 'se'], [11.0, 'K. Odhiambo', 'ke'], [15.0, 'L. Moretti', 'it'], [20.0, 'A. Virtanen', 'fi']];
const END_PRE = 1500, END_TAIL = 1300, END_STITCH_R = 1000;
const END_TOUR = ['br', 'fi', 'it', 'ke', 'se', 'wa', 'ma', 'jp'];
const END_COUNTRY_LEGS = 5; // 5 legs * 500 m = 2.5 km per country
// per-country look progression [easy, medium, hard]: [tod, weather, PT label, EN label]
const END_LOOKS = {
  br: [['day', 'clear', 'Estrada de terra', 'Dirt road'], ['day', 'fog', 'Serra na neblina', 'Misty hills'], ['sunset', 'clear', 'Pôr do sol no sertão', 'Sunset dirt'], ['night', 'rain', 'Temporal na noite', 'Night storm']],
  fi: [['day', 'clear', 'Lagos da Finlândia', 'Finnish lakes'], ['sunset', 'clear', 'Pinheirais ao entardecer', 'Sunset pines'], ['day', 'fog', 'Floresta na neblina', 'Misty forest'], ['dusk', 'rain', 'Chuva nos lagos', 'Rainy lakes']],
  it: [['day', 'clear', 'Colinas da Itália', 'Italian hills'], ['sunset', 'clear', 'Vinhedos ao pôr do sol', 'Sunset vineyards'], ['dusk', 'clear', 'Vilas ao crepúsculo', 'Dusk villages'], ['night', 'rain', 'Asfalto molhado à noite', 'Wet night tarmac']],
  ke: [['day', 'clear', 'Savana do Quênia', 'Kenya savanna'], ['sunset', 'clear', 'Entardecer vermelho', 'Red evening'], ['sunset', 'sand', 'Poeira na savana', 'Savanna dust'], ['dusk', 'sand', 'Tempestade na savana', 'Savanna storm']],
  se: [['day', 'clear', 'Neve da Suécia', 'Swedish snow'], ['day', 'snow', 'Nevasca nórdica', 'Nordic snowfall'], ['dusk', 'snow', 'Crepúsculo gelado', 'Frozen dusk'], ['night', 'snow', 'Aurora na neve', 'Aurora snowfall']],
  wa: [['day', 'fog', 'Neblina em Gales', 'Welsh mist'], ['day', 'rain', 'Lama na chuva', 'Rainy mud'], ['dusk', 'rain', 'Floresta encharcada', 'Soaked forest'], ['night', 'rain', 'Lama na escuridão', 'Dark mud']],
  ma: [['day', 'clear', 'Dunas do Marrocos', 'Moroccan dunes'], ['sunset', 'clear', 'Oásis ao pôr do sol', 'Sunset oasis'], ['sunset', 'sand', 'Tempestade de areia', 'Sandstorm'], ['dusk', 'sand', 'Areia no crepúsculo', 'Dusk sandstorm']],
  jp: [['day', 'clear', 'Serra das cerejeiras', 'Sakura ridge'], ['dusk', 'rain', 'Chuva no vale', 'Valley rain'], ['night', 'clear', 'Touge da meia-noite', 'Midnight touge'], ['night', 'rain', 'Touge na tempestade', 'Stormy touge']],
};
const END_SURFS = {
  br: ['dirt', 'gravel', 'cobble', 'sand'],
  fi: ['gravel', 'gravel', 'dirt'],
  it: ['tarmac', 'tarmac', 'cobble'],
  ke: ['dirt', 'dirt', 'gravel'],
  se: ['snow', 'snow', 'ice'],
  wa: ['mud', 'mud', 'tarmac'],
  ma: ['sand', 'sand', 'dirt'],
  jp: ['tarmac', 'tarmac'],
};
function endCountryFor(n) {
  const cid = END_TOUR[Math.floor((n || 0) / END_COUNTRY_LEGS) % END_TOUR.length];
  return COUNTRIES.find(c => c.id === cid) || COUNTRIES[0];
}
function endCountry(n) { return endCountryFor(n || 0); }
function endLevel(km) { return 1 + Math.floor(Math.max(0, km) / 1.5); }
// continuous progressive difficulty: starts very easy (0..1.5 km) and ramps relentlessly
function endBand(km, countryId) {
  km = Math.max(0, km || 0);
  const u = clamp(km / 18, 0, 1);
  const extra = Math.max(0, km - 18) * 0.025;
  const lv = endLevel(km);
  const w = Math.max(38, Math.round(lerp(64, 42, Math.pow(u, 0.85)) - extra * 4));
  const rmin = Math.max(30, Math.round(lerp(185, 34, Math.pow(u, 0.72)) - extra * 3));
  const rmax = Math.max(76, Math.round(lerp(420, 96, Math.pow(u, 0.8)) - extra * 10));
  const dmax = Math.min(175, Math.round(lerp(52, 166, Math.pow(u, 0.82)) + extra * 8));
  const hp = km < 1.5 ? 0 : clamp((km - 1.5) / 22 + extra * 0.15, 0, 0.36);
  const crest = clamp(0.06 + u * 0.2, 0.06, 0.28);
  const ford = km < 2.0 ? 0 : clamp((km - 2.0) / 28, 0, 0.14);
  const cid = countryId || 'br';
  const looks = END_LOOKS[cid] || END_LOOKS.br;
  // first 1.5 km is always bright & clear so the start feels welcoming
  const li = km < 1.5 ? 0 : Math.min(looks.length - 1, Math.floor(u * looks.length + (km > 12 ? 0.4 : 0)));
  const look = looks[li];
  const baseSurfs = END_SURFS[cid] || ['dirt', 'gravel'];
  // avoid sheet ice in the very first legs of Sweden if somehow reached early
  const surf = km < 3 ? baseSurfs.filter(s => s !== 'ice') : baseSurfs;
  return { lv, u, extra, w, rmin, rmax, dmax, hp, crest, ford, look, surf: surf.length ? surf : ['dirt'] };
}
function endTodTarget(name) {
  const t = TOD[name] || TOD.day;
  return {
    amb: t.amb || [255, 255, 255],
    glow: t.glow ? t.glow[3] : 0,
    dark: t.dark || 0,
  };
}
function endTod(E, km, dt) {
  const T = E.tod, tgt = endTodTarget(E.targetTod || 'day');
  if (!E._todCur) {
    E._todCur = { amb: tgt.amb.slice(), glow: tgt.glow, dark: tgt.dark };
  } else {
    const rate = dt ? Math.min(1, dt * 0.45) : 0.05;
    for (let k = 0; k < 3; k++) E._todCur.amb[k] = lerp(E._todCur.amb[k], tgt.amb[k], rate);
    E._todCur.glow = lerp(E._todCur.glow, tgt.glow, rate);
    E._todCur.dark = lerp(E._todCur.dark, tgt.dark, rate);
  }
  const amb = E._todCur.amb.map(v => Math.round(v)), gl = E._todCur.glow, dk = E._todCur.dark;
  T.amb = amb[0] + amb[1] + amb[2] >= 762 ? null : amb;
  T.glow = gl > 0.005 ? [255, 140, 60, gl] : null;
  T.dark = dk;
  T.lights = dk > 0.3;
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
function endGen(E, n) {
  const prev = E.L[n - 1], pre = prev ? endPre(prev.tr) : null, base = prev ? prev.base + prev.len : 0;
  const km = base / 1000, C = endCountryFor(n), b = endBand(km, C.id), rng = E.rng, LEN = END_CP_M * 7.5;
  const tight = clamp(b.u + b.extra, 0, 1.3);
  const okS = Object.keys(C.theme.road || {}).concat(['tarmac', 'cobble', 'ice']), sl = b.surf.filter(k => okS.includes(k));
  const straightProb = lerp(0.44, 0.24, b.u), straightMax = lerp(260, 115, b.u);
  let last = null;
  for (let tries = 0; tries < 40; tries++) {
    const toks = ['w' + b.w, 't' + (sl.length ? sl[(rng() * sl.length) | 0] : C.surf)]; let len = 0, h = 0, ld = 0;
    { const l = 60 + ((rng() * 60) | 0); toks.push('s' + l); len += l; }
    while (len < LEN) {
      const mk = len > END_TAIL + 100 && len < LEN - END_PRE - 200; // crests and fords stay off the stretches two worlds share
      if (rng() < straightProb) { const l = 60 + ((rng() * straightMax) | 0); toks.push('s' + l); len += l; if (mk && rng() < b.crest) toks.push('j'); if (mk && rng() < b.ford) toks.push('f'); continue; }
      const hp = rng() < b.hp, r = hp ? Math.max(32, b.rmin - 6) : Math.round(b.rmin + (b.rmax - b.rmin) * Math.pow(rng(), 1 + tight)), d = hp ? 120 + ((rng() * 55) | 0) : Math.round(20 + rng() * (b.dmax - 20));
      let dir = rng() < 0.5 ? -1 : 1; if (Math.abs(h + dir * d) > 110 || (ld === dir && rng() < 0.6)) dir = -dir; if (Math.abs(h + dir * d) > 150) continue;
      toks.push((dir < 0 ? 'l' : 'r') + d + ',' + r); h += dir * d; ld = dir; len += d * Math.PI / 180 * r;
      if (rng() < 0.5) { const l = 40 + ((rng() * 90) | 0); toks.push('s' + l); len += l; }
    }
    const script = toks.join(' '), tr = buildTrack(script, C.surf, b.w, pre ? { pre } : null), wd = b.w * 1.25;
    let ok = true; // keep every bit of road well clear of every other bit, the stretch behind included
    for (let i = 0; i < tr.finishI && ok; i += 3) for (let j = i + Math.ceil(wd * 3.2 / STEP); j <= tr.finishI; j += 3) { const dx = tr.x[i] - tr.x[j], dy = tr.y[i] - tr.y[j]; if (dx * dx + dy * dy < wd * wd * 2.6) { ok = false; break; } }
    last = { script, tr, pre, base, len: (tr.finishI - tr.startI) * STEP / 7.5, b, C };
    if (ok) break;
  }
  return (E.L[n] = last);
}
// the stage for leg n: its own road, the road behind it and the start of the next leg
function endStage(E, n) {
  for (let k = 0; k <= n + 1; k++) if (!E.L[k]) endGen(E, k);
  for (const k in E.L) if (+k < n - 1) delete E.L[k];
  const L = E.L[n], nx = E.L[n + 1], lk = L.b.look, pt = LANG === 'pt', C = L.C || endCountryFor(n);
  const cName = pt ? T(C.name) : C.name;
  const repairArch = n > 0 && n % 3 === 0;
  const bonusGate = n >= 1 && (n % 2 === 1);
  return { id: 'end' + n, name: (pt ? 'Trecho ' : 'Leg ') + (n + 1) + ' · ' + cName, sub: cName + ' · ' + (pt ? lk[2] : lk[3]),
    tod: lk[0], todObj: E.tod, weather: lk[1], blurb: '', country: C, level: L.b.lv, repairArch, bonusGate,
    script: L.script, trackOpt: { pre: L.pre, tail: endTail(nx.script) }, seedKey: 'end' + E.seed + '_' + C.id, ci: -1, si: n, no: 99, endless: true };
}
// inside placeScenery: drop the new world's own scenery round the checkpoint and copy the old world's there instead
function endStitch(W, mIdx) {
  const S = W.stage.stitch, Wo = S.W, R2 = S.R * S.R, tr = W.track, q = { i: -1, fi: 0, d: 0, ad: 1e9 }, ovEnd = tr.startI + (Wo.track.n - 1 - Wo.track.finishI) - 4;
  const keep = []; for (let k = 0; k < W.ox.length; k++) { const dx = W.ox[k] - S.x, dy = W.oy[k] - S.y; if (dx * dx + dy * dy >= R2) keep.push(k); }
  for (const key of ['ox', 'oy', 'orot', 'om', 'ofl', 'or', 'ohx', 'ohy']) W[key] = keep.map(k => W[key][k]);
  const map = [];
  for (let o = 0; o < Wo.on; o++) {
    const dx = Wo.ox[o] - S.x, dy = Wo.oy[o] - S.y; if (dx * dx + dy * dy >= R2) continue;
    trackQuery(tr, Wo.ox[o], Wo.oy[o], q); if (q.i > ovEnd && q.ad < tr.w[q.i] + 24) continue;
    let mi = -1, fl = Wo.ofl[o];
    if (Wo.om[o] >= 0) {
      const m = Wo.models[Wo.om[o]];
      mi = mIdx(m.name);
      if (fl & OB_ANIM) {
        const alt = Wo.models[Wo.om[o] + 1];
        if (alt) {
          if (W.models.length === mi + 1) mIdx(alt.name);
          if (!(W.models[mi + 1] && W.models[mi + 1].name === alt.name)) fl &= ~OB_ANIM;
        } else fl &= ~OB_ANIM;
      }
    }
    W.ox.push(Wo.ox[o]); W.oy.push(Wo.oy[o]); W.orot.push(Wo.orot[o]); W.om.push(mi); W.ofl.push(fl); W.or.push(Wo.or[o]); W.ohx.push(Wo.ohx[o]); W.ohy.push(Wo.ohy[o]);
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
function endCleanup(E) {
  E = E || (typeof G !== 'undefined' && G.run && G.run.end) || null;
  if (!E) return;
  if (E.next && E.next.W2 && E.next.W2.chunks) {
    for (const ch of E.next.W2.chunks.values()) ch.cv.width = 0;
    E.next.W2.chunks.clear && E.next.W2.chunks.clear();
  }
  E.next = null; E.building = false;
}
// the next leg is laid out while you drive this one; its scenery and the ground round the checkpoint are prepared a little at a time
function endPrebuild(run) {
  const E = run.end, tr = run.W.track; if (E.next || E.building || run.state !== 'run' || run.car.fi - tr.startI < (tr.finishI - tr.startI) * 0.3) return;
  E.building = true; const n = E.legs + 1;
  setTimeout(() => {
    if (G.run !== run || run.state !== 'run' || !E.building) { E.building = false; return; }
    const nx = endBuild(E, n, run), W2 = nx.W2; E.next = nx;
    const bk = () => {
      if (E.next !== nx || !G.run || G.run.end !== E || G.run.state !== 'run') return;
      if (G.state === 'paused') { setTimeout(bk, 100); return; }
      const t0 = performance.now();
      while (nx.mi < W2.models.length && performance.now() - t0 < 6) { const m = W2.models[nx.mi++]; bakeModel(m, m.Nang); }
      while (nx.mi >= W2.models.length && nx.ci < nx.cl.length && performance.now() - t0 < 6) { const c = nx.cl[nx.ci++]; getChunk(W2, c[0], c[1], true); }
      if (nx.mi < W2.models.length || nx.ci < nx.cl.length) setTimeout(bk, 16);
    };
    bk();
  }, 0);
}
function endDist(run) { const E = run.end, tr = run.W.track; return E.base + Math.max(0, Math.min(run.car.fi, tr.finishI) - tr.startI) * STEP / 7.5; }
// bateu, acabou: on the Endless Road any crash ends the run
const END_SAFE_M = 150, END_SAFE_T = 4;
function endSafe(run) { return endDist(run) < END_SAFE_M || run.t < END_SAFE_T; } // a fair start: the first 150 m or 4 s forgive a knock
function endDustStep(run, dt, fx) {
  const E = run.end, d = endDist(run), km = d / 1000, pt = LANG === 'pt';
  // dynamic event 1: drift combo pushes the dust storm back
  if (run.dLast > 0 && run.dLast !== E._lastDrift) {
    E._lastDrift = run.dLast;
    const push = clamp(run.dLast * 0.35, 6, 48);
    E.dust = Math.max(E.dust - push, d - 380);
    if (push >= 20 && fx && fx.msg) fx.msg(pt ? 'Derrapagem afastou a poeira! −' + Math.round(push) + ' m' : 'Drift pushed dust back! −' + Math.round(push) + ' m');
  }
  // dynamic event 2: periodic dust-storm surge (starts after 2 km, more frequent at higher levels)
  if (km >= 2.0) {
    if (E.surgeT > 0) {
      E.surgeT = Math.max(0, E.surgeT - dt);
    } else {
      E.surgeCd = (E.surgeCd != null ? E.surgeCd : 28) - dt;
      if (E.surgeCd <= 0) {
        const lv = endLevel(km);
        E.surgeT = clamp(6.5 + lv * 0.4, 6.5, 10.5);
        E.surgeCd = clamp(46 - lv * 2.2, 22, 46) + (E.rng ? E.rng() * 14 : 7);
        if (fx && fx.msg) fx.msg(pt ? 'Rajada de poeira! Pise fundo!' : 'Dust surge! Push hard!');
        if (typeof Audio2 !== 'undefined' && Audio2.whoosh) Audio2.whoosh();
      }
    }
  }
  // dynamic event 3: mid-leg bonus speed gate
  const tr = run.W.track;
  if (run.W.stage.bonusGate && !E._gateDone) {
    const gfi = (tr.startI + tr.finishI) * 0.5;
    if (run.car.fi >= gfi) {
      E._gateDone = true;
      const kmh = kmhOf(run.car.speed), target = 85 + Math.min(55, endLevel(km) * 6);
      if (kmh >= target) {
        const cr = 35 + endLevel(km) * 10;
        E.evBonus = (E.evBonus || 0) + cr;
        E.dust = Math.max(E.dust - 28, d - 380);
        if (fx && fx.msg) fx.msg(pt ? 'Portão bônus! +' + cr + ' CR · poeira recuou' : 'Bonus gate! +' + cr + ' CR · dust pushed back');
        if (typeof Audio2 !== 'undefined' && Audio2.chime) Audio2.chime();
      }
    }
  }
  if (run.t > 5) {
    // starts forgiving (4.6 m/s at 0 km) and ramps up progressively with distance
    const baseSpd = clamp(4.6 + 0.45 * km + Math.max(0, km - 10) * 0.12, 4.6, 12.2);
    const surgeMul = E.surgeT > 0 ? 1.32 : 1;
    E.dust += dt * baseSpd * surgeMul / (PACE_PAR[PACE] || 1);
    const maxGap = Math.max(240, 380 - km * 6);
    if (d - E.dust > maxGap) E.dust = d - maxGap;
  }
  if (E.dust >= d) endCrash(run, fx, 'dust');
}
function endCrash(run, fx, cause) {
  const E = run.end; if (!E || run.state !== 'run') return;
  if (cause === 'crash' && endSafe(run)) { if (!E.safeSaid) { E.safeSaid = true; if (fx && fx.msg) fx.msg(LANG === 'pt' ? 'Quase! Ainda na largada segura' : 'Close one! Still in the safe start'); } return; }
  run.cpHit = false;
  E.dist = endDist(run); E.crashed = true; E.cause = cause || 'crash'; run.state = 'done'; run.doneT = 0; run.finishT = run.t;
  endCleanup(E);
  if (fx && fx.endOver) fx.endOver(run);
}
// the checkpoint: the car drives on into the next world without being moved
function endNext(run) {
  if (!run || !run.end || run.state !== 'run') { if (run) run.cpHit = false; return; }
  const E = run.end, tr = run.W.track, car = run.car, prevCountry = run.W.country;
  run.cpHit = false;
  E.base += (tr.finishI - tr.startI) * STEP / 7.5; E.legs++; E._gateDone = false;
  const km = E.base / 1000, bonus = Math.round(clamp(38 - km * 1.55, 19, 38) * (PACE_PAR[PACE] || 1)); E.lastBonus = 0;
  const pre = E.next && E.next.st.id === 'end' + E.legs ? E.next : endBuild(E, E.legs, run); E.next = null; E.building = false;
  const st = pre.st, W2 = pre.W2; STAGE_BY_ID[st.id] = st; delete STAGE_BY_ID['end' + (E.legs - 2)];
  for (const m of W2.models) bakeModel(m, m.Nang);
  // same place, same road: the car only changes which world's points it counts along
  const shift = W2.track.startI - tr.finishI; car.fi += shift; if (car._pfi != null) car._pfi += shift;
  if (W2.stitchMap) { const sm = W2.stitchMap; for (let k = 0; k < sm.length; k += 2) W2.ofl[sm[k]] = run.W.ofl[sm[k + 1]]; }
  // repair arch heals more damage and pushes storm back; regular checkpoint patches 45%
  const repairKeep = st.repairArch ? 0.2 : 0.55;
  if (car.dmg) { car.dmg *= repairKeep; const lv = car.dmg > 520 ? 3 : car.dmg > 260 ? 2 : car.dmg > 90 ? 1 : 0; if (lv < car.dmgLvl) { car.dmgLvl = lv; car.model = carModel(car.spec.id, car.paintIdx, lv, car._cu); } }
  if (st.repairArch) E.dust = Math.max(E.dust - 35, E.base - 380);
  // free the old leg: its ground, and the scenery models only it used
  debris.length = 0;
  if (G.W) {
    for (const ch of G.W.chunks.values()) ch.cv.width = 0;
    G.W.chunks.clear && G.W.chunks.clear();
    const keep = new Set(W2.models);
    for (const k in _models) if (!keep.has(_models[k])) { const m = _models[k]; if (typeof disposeModel === 'function') disposeModel(m); else if (m.bake && m.bake.cv) m.bake.cv.width = 0; delete _models[k]; }
  }
  E.targetTod = st.tod;
  E.countryChanged = prevCountry && W2.country && prevCountry.id !== W2.country.id;
  if (E.countryChanged) E.countriesVisited = (E.countriesVisited || 1) + 1;
  const r2 = {
    W: W2, car, t: run.t, state: 'run', count: 0, mode: 'endless', end: E,
    split: 0, splitT: [], penalty: run.penalty, hits: run.hits, resets: run.resets,
    wrongT: run.wrongT || 0, tick: run.tick || 0, runTick: run.runTick || 0, rec: [], finishT: 0, doneT: 0,
    topSpeed: run.topSpeed, airT: run.airT, driftT: run.driftT, wet: st.weather === 'rain', msg: null,
    _pp: run._pp, _offT: run._offT || 0,
    dPts: run.dPts || 0, dOn: !!run.dOn, dCur: run.dCur || 0, dCombo: run.dCombo || 0,
    dGap: run.dGap || 0, dLast: run.dLast || 0, dShow: run.dShow || 0, dLost: run.dLost || 0,
    _dh: run._dh, _hc: run._hc,
    _sw: run._sw || 0, _tl: run._tl || 0, _holdT: run._holdT || 0, _holdDir: run._holdDir || 0, _dkOn: run._dkOn || 0,
  };
  G.W = W2; G.run = r2; G.cue = null;
  if (wx.kind !== st.weather || wx.next) wx.next = st.weather;
  for (let cy = -2; cy <= 2; cy++) for (let cx = -2; cx <= 2; cx++) getChunk(W2, Math.floor(car.x / CS) + cx, Math.floor(car.y / CS) + cy, true);
  G.chunkBoost = 1.2;
  if (hasUI) UI.endLeg(r2, bonus, st);
}
// roadside boards for the rivals' best distances, bonus gate line, and a glowing line across the road at your own record
let _endFont = null;
function drawEndMarks(ctx, world, run) {
  const E = run.end, tr = world.track, legLen = (tr.finishI - tr.startI) * STEP / 7.5, pt = LANG === 'pt';
  if (!_endFont) _endFont = (typeof getComputedStyle === 'function' && document.body ? getComputedStyle(document.body).fontFamily : '') || 'sans-serif';
  const at = (m) => tr.startI + (m - E.base) * 7.5 / STEP, P = {}, Q = {};
  { const fd = at(E.dust); // the dust storm
    if (fd > run.car.fi - 140 && fd > 1) { ctx.save(); const t = performance.now() / 600, surge = E.surgeT > 0;
      const rgb = surge ? '205,112,56' : '176,128,80';
      for (let j = 0; j < 8; j++) for (let k = -3; k <= 3; k++) { const fi = Math.max(0, fd - j * 5), w = tr.w[Math.min(tr.n - 1, fi | 0)] * 1.7; trackPoint(tr, fi, k / 3 * w + Math.sin(t + j * 1.7 + k) * 8, P);
        const x = scrX(P.x, P.y), y = scrY(P.x, P.y), r = (surge ? 40 : 34) + 10 * Math.sin(t * 1.3 + j + k * 2), g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + rgb + ',' + (j ? 0.56 : 0.36) + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
      ctx.restore(); }
    }
  // mid-leg bonus gate line
  if (world.stage.bonusGate && !E._gateDone) {
    const gfi = (tr.startI + tr.finishI) * 0.5;
    if (gfi > run.car.fi - 30 && gfi < run.car.fi + 150) {
      const w = tr.w[gfi | 0]; trackPoint(tr, gfi, -w, P); trackPoint(tr, gfi, w, Q);
      const x1 = scrX(P.x, P.y), y1 = scrY(P.x, P.y), x2 = scrX(Q.x, Q.y), y2 = scrY(Q.x, Q.y);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(70,217,138,' + (0.5 + 0.3 * Math.sin(performance.now() / 130)) + ')'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = '#d4ffe8'; ctx.stroke(); ctx.restore();
      ctx.save(); ctx.font = '700 9px ' + _endFont; ctx.textAlign = 'center'; ctx.fillStyle = '#46d98a'; ctx.strokeStyle = '#15171c'; ctx.lineWidth = 3;
      const tx = pt ? 'PORTÃO BÔNUS' : 'BONUS GATE'; ctx.strokeText(tx, (x1 + x2) / 2, Math.min(y1, y2) - 8); ctx.fillText(tx, (x1 + x2) / 2, Math.min(y1, y2) - 8); ctx.restore();
    }
  }
  for (const r of END_RIVALS) { const m = r[0] * 1000; if (m < E.base || m > E.base + legLen) continue; const fi = at(m); if (fi < run.car.fi - 40 || fi > run.car.fi + 160) continue;
    trackPoint(tr, fi, tr.w[fi | 0] + 14, P); const x = scrX(P.x, P.y), y = scrY(P.x, P.y);
    ctx.save(); ctx.fillStyle = '#2a2b30'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 26, 3, 26);
    const txt = r[1] + ' · ' + r[0].toFixed(1).replace('.', pt ? ',' : '.') + ' km'; ctx.font = '700 9px ' + _endFont; const w = ctx.measureText(txt).width + 8;
    ctx.fillStyle = '#f2c230'; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 40, w, 14); ctx.fillStyle = '#15171c'; ctx.fillText(txt, Math.round(x) + 2, Math.round(y) - 30); ctx.restore(); }
  if (E.best > 0 && E.best >= E.base && E.best <= E.base + legLen) { const fi = at(E.best); if (fi > run.car.fi - 40 && fi < run.car.fi + 160) {
    const w = tr.w[fi | 0]; trackPoint(tr, fi, -w, P); trackPoint(tr, fi, w, Q); const x1 = scrX(P.x, P.y), y1 = scrY(P.x, P.y), x2 = scrX(Q.x, Q.y), y2 = scrY(Q.x, Q.y);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,200,60,' + (0.55 + 0.3 * Math.sin(performance.now() / 120)) + ')'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff6c8'; ctx.stroke(); ctx.restore();
    ctx.save(); ctx.font = '700 10px ' + _endFont; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd34a'; ctx.strokeStyle = '#15171c'; ctx.lineWidth = 3; const tx = pt ? 'SEU RECORDE' : 'YOUR RECORD'; ctx.strokeText(tx, (x1 + x2) / 2, Math.min(y1, y2) - 8); ctx.fillText(tx, (x1 + x2) / 2, Math.min(y1, y2) - 8); ctx.restore(); } }
}
// time's up: pay out and keep the records
function endBank(run) {
  const E = run.end, d = Save.d, dist = Math.round(E.dist || endDist(run)), id = run.car.spec.id;
  d.inf = d.inf || { best: 0, byCar: {}, hist: [] };
  const prev = d.inf.best || 0, passed = END_RIVALS.filter(r => r[0] * 1000 <= dist).length;
  const lv = endLevel(dist / 1000), mult = 1 + Math.min(1.5, (lv - 1) * 0.15);
  const cr = Math.round((dist / 1000 * 90 + passed * 40 + (E.evBonus || 0) + Math.min(350, (run.dPts || 0) / 22)) * mult);
  d.credits += cr; d.stats.dist += dist / 1000; d.stats.air += run.airT || 0; d.stats.hits += run.hits || 0; d.stats.time += run.t;
  d.inf.best = Math.max(prev, dist); d.inf.byCar[id] = Math.max(d.inf.byCar[id] || 0, dist);
  if (dist >= 20) d.inf.hist.push({ m: dist, car: id, day: dayKey(), leg: E.lastName || '' }); d.inf.hist.sort((a, b) => b.m - a.m); d.inf.hist.length = Math.min(d.inf.hist.length, 5);
  Save.store(); try { achCheck(false); } catch (e) { /* ok */ }
  const rank = 1 + END_RIVALS.filter(r => r[0] * 1000 > dist).length;
  return { endless: true, dist, cr, prev, newBest: dist > prev, passed, rank, car: id, leg: E.lastName || '', crashed: !!E.crashed, cause: E.cause || 'crash', t: run.t, lv, countries: E.countriesVisited || 1 };
}
