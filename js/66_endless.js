'use strict';
// Estrada Sem Fim "Volta ao Mundo": começa fácil e vai ficando cada vez mais difícil,
// passando pelos 8 países do campeonato a cada ~2,5 km com eventos dinâmicos.
const END_CP_M = 500;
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
    tod: lk[0], todObj: E.tod, weather: (C.id === 'jp' && lk[0] === 'day' && lk[1] === 'clear') ? 'petals' : lk[1], blurb: '', country: C, level: L.b.lv, repairArch, bonusGate,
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
  if (typeof G !== 'undefined') G.extra = null;
  if (typeof Audio2 !== 'undefined' && Audio2.siren) Audio2.siren(0, 0);
  if (typeof Audio2 !== 'undefined' && Audio2.chopper) Audio2.chopper(0);
  if (!E) return;
  if (E.next && E.next.W2 && E.next.W2.chunks) {
    for (const ch of E.next.W2.chunks.values()) ch.cv.width = 0;
    E.next.W2.chunks.clear && E.next.W2.chunks.clear();
  }
  E.next = null; E.building = false;
}
// the next leg is laid out while you drive this one; its scenery and the ground round the checkpoint are prepared a little at a time
function endPrebuild(run) {
  const E = run.end, tr = run.W.track; if (E.next || E.building || run.state !== 'run' || run.car.fi - tr.startI < (tr.finishI - tr.startI) * 0.15) return;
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
function fugaWanted(dist) { return dist < 500 ? 1 : dist < 1250 ? 2 : dist < 2250 ? 3 : dist < 3500 ? 4 : 5; }
function fugaTargetCops(dist) { return clamp(1 + Math.floor(Math.max(0, dist) / 500), 1, 8); }
function fugaClearShortcut(E, W) {
  const sc = E && E.shortcut;
  if (!sc || sc.cleared || !W || !W.track || !W.gstart || !W.ggw) return;
  const tr = W.track, P = { x: 0, y: 0, a: 0 }, fi0 = Math.max(1, sc.fi0 - 6), fi1 = Math.min(tr.n - 2, sc.fi1 + 6);
  for (let fi = fi0; fi <= fi1; fi += 2) {
    const u = clamp((fi - sc.fi0) / Math.max(1, sc.fi1 - sc.fi0), 0, 1);
    const arch = Math.sin(u * Math.PI);
    const hw = tr.w[fi | 0];
    trackPoint(tr, fi, sc.side * (hw + 4 + arch * sc.off), P);
    const gx0 = Math.max(0, Math.floor((P.x - 24 - W.gx0) / W.GC));
    const gx1 = Math.min(W.ggw - 1, Math.floor((P.x + 24 - W.gx0) / W.GC));
    const gy0 = Math.max(0, Math.floor((P.y - 24 - W.gy0) / W.GC));
    const gy1 = Math.min(W.ggh - 1, Math.floor((P.y + 24 - W.gy0) / W.GC));
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
      const c = gy * W.ggw + gx;
      for (let j = W.gstart[c]; j < W.gstart[c + 1]; j++) {
        const o = W.gitems[j], fl = W.ofl[o];
        if ((fl & OB_GONE) || !(fl & 3)) continue;
        const rr = 20 + (W.or[o] || 4), dx = W.ox[o] - P.x, dy = W.oy[o] - P.y;
        if (dx * dx + dy * dy < rr * rr) W.ofl[o] |= OB_GONE;
      }
    }
  }
  sc.cleared = true;
}
function fugaInitLeg(E, tr, W) {
  const span = tr.finishI - tr.startI;
  const fi0 = Math.round(tr.startI + span * (0.34 + (E.rng ? E.rng() * 0.24 : 0.12)));
  const len = 46 + (E.rng ? ((E.rng() * 18) | 0) : 8);
  const fi1 = Math.min(tr.finishI - 30, fi0 + len);
  const side = E.rng && E.rng() < 0.5 ? -1 : 1;
  E.shortcut = { fi0, fi1, side, off: 26, used: false, cleared: false };
  E.cones = [];
  if (W) fugaClearShortcut(E, W);
}
function fugaInShortcut(E, tr, car) {
  const sc = E && E.shortcut;
  if (!sc || car.fi < sc.fi0 - 3 || car.fi > sc.fi1 + 3) return false;
  const i = clamp(Math.round(car.fi), 0, tr.n - 1), hw = tr.w[i];
  const s = (car.d || 0) * sc.side;
  return s > hw - 4 && s < hw + sc.off + 18;
}
function fugaCopTop(car) { return 269 * (car.spec.top || 0.85) * spdK() * TEMPO * (0.6 + 0.4 * PACE); }
function fugaSpawnCop(E, run, idx, block) {
  const tr = run.W.track, car = run.car, P = { x: 0, y: 0, a: 0 }, top = fugaCopTop(car);
  // chasers come in from behind; a roadblock is parked across the road ahead, just out of sight
  const fi = block ? Math.min(tr.n - 3, car.fi + 95 + (idx % 3) * 8) : Math.max(2, car.fi - 26 - (idx % 3) * 11);
  const side = (idx % 2 === 0 ? -1 : 1);
  const hw = tr.w[clamp(Math.round(fi), 0, tr.n - 1)];
  const off = block ? side * hw * 0.3 : side * Math.min(12, hw * 0.45);
  trackPoint(tr, fi, off, P);
  const a = block ? P.a + side * Math.PI / 2 : P.a;
  const v0 = block ? 0 : Math.max(top * 0.8, car.speed * 0.95);
  return {
    police: true, model: policeCarModel(), block: !!block, mode: block ? 'block' : 'chase',
    x: P.x, y: P.y, a, vx: Math.cos(a) * v0, vy: Math.sin(a) * v0,
    speed: v0, fi, off, side,
    flank: side * (11 + (idx % 3) * 4), phase: idx * 1.9 + Math.random() * 2,
    stunT: 0, hitCd: 0,
  };
}
function fugaHitObstacle(W, p) {
  if (!W.gstart || !W.ggw) return false;
  const gx0 = Math.max(0, Math.floor((p.x - 16 - W.gx0) / W.GC));
  const gx1 = Math.min(W.ggw - 1, Math.floor((p.x + 16 - W.gx0) / W.GC));
  const gy0 = Math.max(0, Math.floor((p.y - 16 - W.gy0) / W.GC));
  const gy1 = Math.min(W.ggh - 1, Math.floor((p.y + 16 - W.gy0) / W.GC));
  const rCar = 7.5;
  for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
    const c = gy * W.ggw + gx;
    for (let j = W.gstart[c]; j < W.gstart[c + 1]; j++) {
      const o = W.gitems[j], fl = W.ofl[o];
      if ((fl & OB_GONE) || !(fl & (OB_CIRCLE | OB_BOX))) continue;
      const dx = p.x - W.ox[o], dy = p.y - W.oy[o], rr = rCar + (W.or[o] || 4);
      const d2 = dx * dx + dy * dy;
      if (d2 < rr * rr && (fl & OB_KNOCK)) { // cruisers flatten fences, bushes, cones and people as they go
        W.ofl[o] |= OB_GONE;
        const mo = W.om[o] >= 0 ? W.models[W.om[o]] : null;
        if (mo && mo.person && typeof poof === 'function') poof(W.ox[o], W.oy[o], p.vx, p.vy);
        else if (typeof spawnP === 'function') for (let k = 0; k < 6; k++) spawnP(1, W.ox[o], W.oy[o], 3, (Math.random() - 0.5) * 80, (Math.random() - 0.5) * 80, 50, 0.4, 2, 0, (fl & OB_SOFT) ? '#4f8a45' : '#c9a66b');
        continue;
      }
      if (d2 < rr * rr) {
        const d = Math.sqrt(d2) || 1;
        p.x += (dx / d) * (rr - d + 2); p.y += (dy / d) * (rr - d + 2);
        return true;
      }
    }
  }
  return false;
}
function fugaSpawnRoadblock(E, run, idx) {
  const tr = run.W.track, car = run.car, P = { x: 0, y: 0, a: 0 };
  const fi = Math.min(tr.n - 5, car.fi + 104);
  const hw = tr.w[clamp(Math.round(fi), 0, tr.n - 1)];
  const gapSide = (E.rng ? (E.rng() < 0.5 ? -1 : 1) : 1);
  // Two crossed cruisers parked across the road leaving a passable gap lined with breakable cones
  const offs = [-hw * 0.52, hw * 0.52];
  for (let k = 0; k < 2; k++) {
    const side = k === 0 ? -1 : 1;
    const off = offs[k] - gapSide * hw * 0.12;
    trackPoint(tr, fi + k * 2, off, P);
    const a = P.a + side * 1.25;
    E.cops.push({
      police: true, model: policeCarModel(), block: true, mode: 'block',
      x: P.x, y: P.y, a, vx: 0, vy: 0, speed: 0, fi: fi + k * 2, off, side,
      flank: side * 12, phase: (idx + k) * 1.9 + Math.random() * 2, stunT: 0, hitCd: 0,
    });
  }
  E.cones = E.cones || [];
  for (let c = -2; c <= 2; c++) {
    const off = clamp(gapSide * hw * 0.15 + c * 6.5, -hw * 0.82, hw * 0.82);
    trackPoint(tr, fi - 2, off, P);
    E.cones.push({ x: P.x, y: P.y, fi: fi - 2, hit: false });
  }
}
const _fp = { x: 0, y: 0, a: 0 }, _fq = { i: -1, fi: 0, d: 0, ad: 1e9 };
function fugaStep(run, dt, fx) {
  const E = run.end, tr = run.W.track, car = run.car, W = run.W, pt = LANG === 'pt';
  const d = endDist(run), wanted = fugaWanted(d), target = fugaTargetCops(d);
  if (!E.cops) E.cops = [];
  if (!E.shortcut) fugaInitLeg(E, tr, W);
  else if (!E.shortcut.cleared) fugaClearShortcut(E, W);
  if (E.lostT > 0) E.lostT = Math.max(0, E.lostT - dt);
  if (E.rbCd > 0) E.rbCd = Math.max(0, E.rbCd - dt);
  if (car._shx || car._shy) { // a cruiser's shove, fading out in about half a second
    car.x += car._shx * dt; car.y += car._shy * dt;
    const k = Math.exp(-5 * dt); car._shx *= k; car._shy *= k;
    if (Math.abs(car._shx) + Math.abs(car._shy) < 2) car._shx = car._shy = 0;
  }
  if (E.spawnCd > 0) E.spawnCd = Math.max(0, E.spawnCd - dt);
  // dirt shortcut detection: forgive off-road and throw police off the trail
  const inSc = fugaInShortcut(E, tr, car);
  E.inShortcut = inSc;
  if (inSc) {
    run._offT = 0;
    car.surf = SURF.dirt;
    if (!E.shortcut.used && car.fi > E.shortcut.fi0 + 5) {
      E.shortcut.used = true;
      E.lostT = 6.0;
      if (fx && fx.msg) fx.msg(pt ? 'Atalho! Viaturas perderam o rastro!' : 'Shortcut! Police lost your trail!');
      if (typeof Audio2 !== 'undefined' && Audio2.chime) Audio2.chime();
    }
  }
  // 4*+ double-cruiser roadblocks with breakable cones
  if (wanted >= 4 && !(E.rbCd > 0) && E.cops.length <= target - 2 && car.fi + 115 < tr.finishI) {
    const idx = E.cops.length + (E.evaded || 0);
    fugaSpawnRoadblock(E, run, idx);
    E.rbCd = 22; E.spawnCd = 3.2;
    if (fx && fx.msg) fx.msg(pt ? 'Bloqueio policial à frente!' : 'Police roadblock ahead!');
  }
  // spawn police up to target count (1 at start, +1 every 500 m, max 8)
  if (E.cops.length < target && E.spawnCd <= 0 && run.t > 0.6) {
    const first = E.cops.length === 0 && (E.evaded || 0) === 0;
    const idx = E.cops.length + (E.evaded || 0);
    E.cops.push(fugaSpawnCop(E, run, idx, !first && wanted >= 2 && idx % 3 === 2 && car.fi + 110 < tr.finishI));
    E.spawnCd = 2.6;
    if (!first && E.cops.length > (E.maxSeen || 1)) {
      E.maxSeen = E.cops.length;
      if (fx && fx.msg) fx.msg(pt ? 'Reforço policial! ' + E.cops.length + ' viaturas' : 'Police backup! ' + E.cops.length + ' cruisers');
    }
  }
  // breakable roadblock cones collision & pruning
  if (E.cones && E.cones.length) {
    for (let i = E.cones.length - 1; i >= 0; i--) {
      const cn = E.cones[i];
      if (cn.hit || cn.fi < car.fi - 30) { E.cones.splice(i, 1); continue; }
      const dx = car.x - cn.x, dy = car.y - cn.y;
      if (!car.air && dx * dx + dy * dy < 11 * 11) {
        cn.hit = true;
        E.cones.splice(i, 1);
        car.vx *= 0.985; car.vy *= 0.985;
        if (typeof spawnP === 'function') for (let k = 0; k < 7; k++) {
          const a = Math.random() * TAU, s = 35 + Math.random() * 85;
          spawnP(1, cn.x, cn.y, 3, car.vx * 0.5 + Math.cos(a) * s, car.vy * 0.5 + Math.sin(a) * s, 60 + Math.random() * 60, 0.45, k % 2 ? 2 : 1, 0, k % 3 === 0 ? '#ffffff' : '#ff6a1a');
        }
        if (typeof Audio2 !== 'undefined' && Audio2.knock) Audio2.knock();
        if (typeof hasUI !== 'undefined' && hasUI && UI.haptic) UI.haptic([10, 14, 8], 60);
      }
    }
  }
  // 5* helicopter spotlight chasing the player
  if (wanted >= 5) {
    if (!E.heli) {
      E.heli = { x: car.x, y: car.y };
      if (!E.heliSaid) {
        E.heliSaid = true;
        if (fx && fx.msg) fx.msg(pt ? '5★ · Helicóptero na área!' : '5★ · Police chopper overhead!');
      }
    }
    const sway = E.lostT > 0 ? 58 : 20;
    const tx = car.x + Math.cos(run.t * 1.45) * sway, ty = car.y + Math.sin(run.t * 1.95) * sway;
    const k = Math.min(1, dt * (E.lostT > 0 ? 1.4 : 3.2));
    E.heli.x += (tx - E.heli.x) * k; E.heli.y += (ty - E.heli.y) * k;
  } else {
    E.heli = null;
  }
  const agg = clamp(0.28 + d / 4200, 0.28, 0.85);
  // cruisers run on the same clock as the player's car: stepCar slows its own dt by TEMPO, so match it here
  const top = fugaCopTop(car);
  const P = _fp, Q = _fq;
  let nearCops = 0, minDist = 1e9;
  for (let i = E.cops.length - 1; i >= 0; i--) {
    const p = E.cops[i];
    if (p.hitCd > 0) p.hitCd = Math.max(0, p.hitCd - dt);
    const dx0 = car.x - p.x, dy0 = car.y - p.y, dist0 = Math.hypot(dx0, dy0);
    const dfi = car.fi - p.fi;
    if (p.stunT > 0) {
      p.stunT = Math.max(0, p.stunT - dt);
      p.speed *= Math.max(0, 1 - dt * 2.4);
      p.x += Math.cos(p.a) * p.speed * dt; p.y += Math.sin(p.a) * p.speed * dt;
    } else {
      let desSpd, tA;
      const hwHere = tr.w[clamp(Math.round(p.fi), 0, tr.n - 1)];
      if (p.block && dfi < -3) {
        // roadblock: parked across the road ahead; it pulls out at the player only when he is close
        p.mode = 'block';
        if (dfi > -12) { desSpd = top * 0.42; tA = Math.atan2(dy0, dx0); }
        else { desSpd = 0; tA = p.a; }
      } else if (E.lostT > 0) {
        // lost the trail (dirt shortcut): cruise and weave
        p.block = false; p.mode = 'lost';
        desSpd = top * 0.54;
        trackPoint(tr, clamp(p.fi + 10, 0, tr.n - 1.001), Math.sin(run.t * 3 + p.phase) * hwHere * 0.7, P);
        tA = Math.atan2(P.y - p.y, P.x - p.x);
      } else if (dist0 < 78 && dfi > -10) {
        // attack: aim alongside the player with a fair, readable nudge
        p.block = false; p.mode = 'ram';
        const lead = clamp(dist0 / Math.max(80, p.speed), 0.05, 0.38);
        const ta = tr.a[clamp(Math.round(car.fi), 0, tr.n - 1)], nx = -Math.sin(ta), ny = Math.cos(ta);
        const s = (p.off || 0) < (car.d || 0) ? -1 : 1;
        let ax, ay;
        if (dist0 < 32) { ax = car.x + car.vx * lead - nx * s * 3.5; ay = car.y + car.vy * lead - ny * s * 3.5; }
        else {
          const hw = tr.w[clamp(Math.round(car.fi), 0, tr.n - 1)];
          trackPoint(tr, clamp(Math.max(p.fi + 6, car.fi + car.speed * lead / 30), 0, tr.n - 1.001), clamp((car.d || 0) - s * 4, -(hw + 6), hw + 6), P);
          ax = P.x; ay = P.y;
        }
        tA = Math.atan2(ay - p.y, ax - p.x);
        desSpd = Math.min(top * 1.12, Math.max(car.speed * (1.06 + agg * 0.08) + 14, top * 0.68));
      } else {
        // chase along the road, catching up moderately without rubber-banding unfairly
        p.block = false; p.mode = 'chase';
        const lookFi = clamp(p.fi + 9 + p.speed * 0.03, 0, tr.n - 1.001);
        const hw = tr.w[clamp(Math.round(lookFi), 0, tr.n - 1)];
        trackPoint(tr, lookFi, clamp((car.d || 0) * 0.8 + p.flank * 0.25, -(hw - 4), hw - 4), P);
        tA = Math.atan2(P.y - p.y, P.x - p.x);
        desSpd = dfi > 0 ? top * (dfi > 18 ? 1.12 : 1.0 + agg * 0.08) : top * 0.65;
      }
      p.speed += clamp(desSpd - p.speed, -260 * dt, (135 + agg * 80) * dt);
      const turnRate = (3.4 + agg * 1.8) * dt;
      p.a += clamp(angDiff(tA, p.a), -turnRate, turnRate);
      p.vx = Math.cos(p.a) * p.speed; p.vy = Math.sin(p.a) * p.speed;
      p.x += p.vx * dt; p.y += p.vy * dt;
      // obstacle collision: cruisers crash into roadside objects too (lure them into a tree!) and fall behind
      if (p.speed > 20 && fugaHitObstacle(W, p)) {
        p.speed *= 0.2; p.stunT = 2.1;
        if (typeof spawnP === 'function') for (let k = 0; k < 6; k++) spawnP(1, p.x, p.y, 4, (Math.random() - 0.5) * 90, (Math.random() - 0.5) * 90, 40, 0.35, 2, 0, '#ffd452');
      }
    }
    trackQueryLocal(tr, p.x, p.y, p.fi, 26, Q);
    if (Q.i >= 0) { p.fi = Q.fi; p.off = Q.d; }
    // player vs cruiser: firm nudge without instantly spinning the player off the road
    const dx = car.x - p.x, dy = car.y - p.y, distP = Math.hypot(dx, dy);
    if (distP < minDist) minDist = distP;
    if (distP < 38 && p.stunT <= 0.2) nearCops++;
    if (distP < 16.5 && distP > 0.01) {
      const nx = dx / distP, ny = dy / distP, pen = 16.5 - distP;
      car.x += nx * pen * 0.55; car.y += ny * pen * 0.55;
      p.x -= nx * pen * 0.45; p.y -= ny * pen * 0.45;
      const closing = (p.vx - car.vx) * nx + (p.vy - car.vy) * ny; // > 0: the cruiser drives into the player
      if (p.hitCd <= 0) {
        p.hitCd = 0.65; E.rams = (E.rams || 0) + 1;
        const kick = (34 + Math.max(0, closing) * 0.55) * (0.72 + agg * 0.35);
        car.vx += nx * kick * 0.48; car.vy += ny * kick * 0.48;
        const ra = tr.a[clamp(Math.round(car.fi), 0, tr.n - 1)], rnx = -Math.sin(ra), rny = Math.cos(ra);
        const sd = (car.d || 0) >= (p.off || 0) ? 1 : -1;
        car.vx += rnx * sd * kick * 0.42; car.vy += rny * sd * kick * 0.42;
        const sh = kick * 0.30; car._shx = (car._shx || 0) + rnx * sd * sh; car._shy = (car._shy || 0) + rny * sd * sh;
        const ca = Math.cos(car.a), sa = Math.sin(car.a);
        const along = -(nx * ca + ny * sa);
        const cross = ca * ny - sa * nx;
        car.w += clamp(-cross * Math.sign(along || 1) * kick * 0.02 + sd * kick * 0.008 * (along < 0 ? 1 : 0.4), -1.8, 1.8);
        p.speed *= 0.72; p.stunT = Math.max(p.stunT, 0.35);
        if (typeof cam !== 'undefined') cam.shake = Math.min(1, cam.shake + 0.1 + kick / 520);
        if (typeof Audio2 !== 'undefined' && Audio2.crash) Audio2.crash(clamp(0.28 + kick / 280, 0.28, 0.85));
        if (typeof spawnP === 'function') for (let k = 0; k < 7; k++) spawnP(1, (car.x + p.x) * 0.5, (car.y + p.y) * 0.5, 4, (Math.random() - 0.5) * 100, (Math.random() - 0.5) * 100, 45, 0.3, 2, 0, k % 2 ? '#ffdf6b' : '#d8d8d8');
        if (fx && fx.ram) fx.ram(car, kick);
        const head = -((car.vx * nx + car.vy * ny));
        if (head > 170 && fx && fx.crash) fx.crash(car, head, (car.x + p.x) * 0.5, (car.y + p.y) * 0.5, -1, false);
      } else {
        p.speed *= 0.88;
      }
    }
    // fallen behind -> evaded!
    if (car.fi - p.fi > 165) {
      E.cops.splice(i, 1);
      E.evaded = (E.evaded || 0) + 1;
      E.spawnCd = Math.max(E.spawnCd || 0, 3.6);
      if (typeof dailyHit === 'function') dailyHit('evade');
      if (fx && fx.msg) fx.msg(pt ? 'Viatura despistada!' : 'Cruiser evaded!');
      if (typeof Audio2 !== 'undefined' && Audio2.chime) Audio2.chime();
    }
  }
  // cruiser vs cruiser collisions
  for (let i = 0; i < E.cops.length; i++) {
    for (let j = i + 1; j < E.cops.length; j++) {
      const a = E.cops[i], b = E.cops[j], dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy);
      if (dd < 15.5 && dd > 0.01) {
        const nx = dx / dd, ny = dy / dd, pen = (15.5 - dd) * 0.55;
        a.x -= nx * pen; a.y -= ny * pen; b.x += nx * pen; b.y += ny * pen;
        a.speed *= 0.65; b.speed *= 0.65;
        if (a.fi < b.fi) a.stunT = Math.max(a.stunT, 0.85); else b.stunT = Math.max(b.stunT, 0.85);
        if (typeof spawnP === 'function') for (let k = 0; k < 4; k++) spawnP(1, (a.x + b.x) * 0.5, (a.y + b.y) * 0.5, 4, (Math.random() - 0.5) * 70, (Math.random() - 0.5) * 70, 40, 0.25, 2, 0, '#ffd452');
      }
    }
  }
  // busted check: surrounded or stopped near police for 3 s (paused during post-revive invulnerability)
  const trapped = !(car._invulnT > 0) && nearCops >= 1 && (car.speed < 36 || (nearCops >= 2 && car.speed < 68));
  E.nearCops = nearCops;
  E.bustT = trapped ? Math.min(3.0, (E.bustT || 0) + dt) : Math.max(0, (E.bustT || 0) - dt * 1.35);
  G.extra = E.cops;
  if (typeof Audio2 !== 'undefined' && Audio2.siren) Audio2.siren(run.state === 'run' && E.cops.length ? clamp(1 - minDist / 260, 0.12, 1) : 0, dt);
  if (typeof Audio2 !== 'undefined' && Audio2.chopper) Audio2.chopper(run.state === 'run' && E.heli ? clamp(1 - Math.hypot(E.heli.x - car.x, E.heli.y - car.y) / 220, 0.28, 1) : 0);
  if (E.bustT >= 3.0) {
    if (typeof Audio2 !== 'undefined' && Audio2.busted) Audio2.busted();
    endCrash(run, fx, 'busted');
  }
}
function endDustStep(run, dt, fx) {
  const E = run.end;
  if (E.fuga) { fugaStep(run, dt, fx); return; }
  const d = endDist(run), km = d / 1000, pt = LANG === 'pt';
  // dynamic event 1: drift combo pushes the dust storm back
  if (run.dLast > 0 && run.dLast !== E._lastDrift) {
    E._lastDrift = run.dLast;
    const push = clamp(run.dLast * 0.06, 6, 48); // v11: drift points run about 6x higher than before
    E.dust = Math.max(E.dust - push, d - 380);
    if (push >= 20 && fx && fx.msg) fx.msg(pt ? 'Derrapagem afastou a poeira! −' + Math.round(push) + ' m' : 'Drift pushed dust back! −' + Math.round(push) + ' m');
  }
  // dynamic event 2: periodic dust-storm surge (starts after 2 km, more frequent at higher levels)
  if (km >= 2.0) {
    if (!E._d2Hit) { E._d2Hit = true; if (typeof dailyHit === 'function') dailyHit('end2'); }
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
  if (E.dust >= d && !(run.car._invulnT > 0)) endCrash(run, fx, 'dust');
}
function endFinalize(run, fx) {
  const E = run && run.end; if (!E) return;
  run.cpHit = false;
  E.dist = E.dist || endDist(run);
  E.crashed = true;
  run.state = 'done'; run.doneT = 0; run.finishT = run.t;
  if (typeof G !== 'undefined' && G.state === 'paused') G.state = 'race';
  endCleanup(E);
  if (fx && fx.endOver) fx.endOver(run);
}
function endCrash(run, fx, cause) {
  const E = run.end; if (!E || run.state !== 'run') return;
  if (cause === 'crash' && endSafe(run)) { if (!E.safeSaid) { E.safeSaid = true; if (fx && fx.msg) fx.msg(LANG === 'pt' ? 'Quase! Ainda na largada segura' : 'Close one! Still in the safe start'); } return; }
  E.dist = endDist(run); E.crashed = true; E.cause = cause || 'crash';
  if (typeof Ads !== 'undefined' && Ads.canRevive(run) && fx && fx.endRevive) {
    run.state = 'revive'; run.doneT = 0;
    if (typeof G !== 'undefined') G.state = 'paused';
    fx.endRevive(run);
    return;
  }
  endFinalize(run, fx);
}
// the checkpoint: the car drives on into the next world without being moved
function endNext(run) {
  if (!run || !run.end || run.state !== 'run') { if (run) run.cpHit = false; return; }
  const E = run.end, tr = run.W.track, car = run.car, prevCountry = run.W.country;
  run.cpHit = false;
  E.base += (tr.finishI - tr.startI) * STEP / 7.5; E.legs++; E._gateDone = false;
  E.lastBonus = 0;
  const pre = E.next && E.next.st.id === 'end' + E.legs ? E.next : endBuild(E, E.legs, run); E.next = null; E.building = false;
  const st = pre.st, W2 = pre.W2; STAGE_BY_ID[st.id] = st; delete STAGE_BY_ID['end' + (E.legs - 2)];
  for (const m of W2.models) bakeModel(m, m.Nang);
  // same place, same road: the car only changes which world's points it counts along
  const shift = W2.track.startI - tr.finishI; car.fi += shift; if (car._pfi != null) car._pfi += shift;
  if (E.fuga) {
    if (E.cops) for (const p of E.cops) p.fi = Math.max(1, p.fi + shift);
    fugaInitLeg(E, W2.track, W2);
  }
  if (W2.stitchMap) { const sm = W2.stitchMap; for (let k = 0; k < sm.length; k += 2) W2.ofl[sm[k]] = run.W.ofl[sm[k + 1]]; }
  // repair arch heals +35% HP, repairs visual damage and pushes storm back; regular checkpoint patches 45% visual damage
  const repairKeep = st.repairArch ? 0.2 : 0.55;
  if (car.dmg) { car.dmg *= repairKeep; const lv = car.dmg > 520 ? 3 : car.dmg > 260 ? 2 : car.dmg > 90 ? 1 : 0; if (lv < car.dmgLvl) { car.dmgLvl = lv; car.model = carModel(car.spec.id, car.paintIdx, lv, car._cu); } }
  if (st.repairArch) {
    car.hp = Math.min(100, (car.hp != null ? car.hp : 100) + 35);
    if (!E.fuga) E.dust = Math.max(E.dust - 35, E.base - 380);
  }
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
  if (E.fuga && E.cops) G.extra = E.cops;
  if (wx.kind !== st.weather || wx.next) wx.next = st.weather;
  for (let cy = -2; cy <= 2; cy++) for (let cx = -2; cx <= 2; cx++) getChunk(W2, Math.floor(car.x / CS) + cx, Math.floor(car.y / CS) + cy, true);
  G.chunkBoost = 1.2;
  if (hasUI) UI.endLeg(r2, 0, st);
}
// roadside boards for the rivals' best distances, bonus gate line, dirt shortcuts (Fuga), and a glowing line across the road at your own record
let _endFont = null, _dustSprites = null, _heliSprite = null;
function dustCloudSprite(surge) {
  if (!_dustSprites) {
    _dustSprites = [
      [0xc99c68, 0xb08050, 0x8e6238],
      [0xe08a48, 0xc86b34, 0x994a22],
    ].map(pal => {
      const sz = 32, cv = makeCanvas(sz, sz), c = cv.getContext('2d'), r = sz / 2;
      const img = c.createImageData(sz, sz), data = img.data;
      for (let y = 0; y < sz; y++) {
        for (let x = 0; x < sz; x++) {
          const dx = (x + 0.5 - r) / r, dy = (y + 0.5 - r) / r;
          const d = Math.hypot(dx, dy) + 0.14 * Math.sin(Math.atan2(dy, dx) * 5);
          const bayer = BAYER[(x & 3) | ((y & 3) << 2)] / 16;
          if (d > 0.96 - bayer * 0.22) continue;
          const sh = dx * 0.45 + dy * 0.65;
          const col = sh < -0.18 ? pal[0] : sh > 0.28 ? pal[2] : pal[1];
          const p = (y * sz + x) * 4;
          data[p] = (col >> 16) & 255; data[p + 1] = (col >> 8) & 255; data[p + 2] = col & 255; data[p + 3] = 255;
        }
      }
      c.putImageData(img, 0, 0);
      return cv;
    });
  }
  return _dustSprites[surge ? 1 : 0];
}
function heliSpotlightSprite() {
  if (_heliSprite) return _heliSprite;
  const sz = 144, cv = makeCanvas(sz, sz), c = cv.getContext('2d'), r = sz / 2;
  const g = c.createRadialGradient(r, r, 4, r, r, r);
  g.addColorStop(0, 'rgba(255,252,228,0.52)');
  g.addColorStop(0.58, 'rgba(220,240,255,0.28)');
  g.addColorStop(0.84, 'rgba(180,220,255,0.12)');
  g.addColorStop(1, 'rgba(180,220,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, sz, sz);
  _heliSprite = cv;
  return _heliSprite;
}
function drawEndMarks(ctx, world, run) {
  const E = run.end, tr = world.track, legLen = (tr.finishI - tr.startI) * STEP / 7.5, pt = LANG === 'pt';
  if (!_endFont) _endFont = (typeof getComputedStyle === 'function' && document.body ? getComputedStyle(document.body).fontFamily : '') || 'sans-serif';
  const at = (m) => tr.startI + (m - E.base) * 7.5 / STEP, P = {}, Q = {};
  if (!E.fuga) {
    const fd = at(E.dust); // the dust storm
    if (fd > run.car.fi - 140 && fd > 1) { ctx.save(); const t = performance.now() / 600, surge = E.surgeT > 0, sp = dustCloudSprite(surge);
      for (let j = 0; j < 8; j++) {
        ctx.globalAlpha = j ? 0.56 : 0.36;
        for (let k = -3; k <= 3; k++) { const fi = Math.max(0, fd - j * 5), w = tr.w[Math.min(tr.n - 1, fi | 0)] * 1.7; trackPoint(tr, fi, k / 3 * w + Math.sin(t + j * 1.7 + k) * 8, P);
          const x = scrX(P.x, P.y), y = scrY(P.x, P.y), r = (surge ? 40 : 34) + 10 * Math.sin(t * 1.3 + j + k * 2); ctx.drawImage(sp, x - r, y - r, r * 2, r * 2); }
      }
      ctx.restore(); }
  }
  // 4*+ breakable roadblock cones & 5* helicopter spotlight in Modo Fuga
  if (E.fuga && E.cones && E.cones.length) {
    ctx.save();
    for (const cn of E.cones) {
      if (cn.hit) continue;
      const sx = Math.round(scrX(cn.x, cn.y)), sy = Math.round(scrY(cn.x, cn.y));
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(sx - 3, sy - 1, 6, 3);
      ctx.fillStyle = '#ff6218'; ctx.fillRect(sx - 3, sy - 3, 6, 3);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(sx - 2, sy - 5, 4, 2);
      ctx.fillStyle = '#ff6218'; ctx.fillRect(sx - 1, sy - 7, 2, 2);
    }
    ctx.restore();
  }
  if (E.fuga && E.heli) {
    const sx = scrX(E.heli.x, E.heli.y), sy = scrY(E.heli.x, E.heli.y);
    const now = performance.now(), pulse = 1 + 0.06 * Math.sin(now / 160), r = 68 * pulse;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(heliSpotlightSprite(), sx - r, sy - r * SQ, r * 2, r * 2 * SQ);
    ctx.strokeStyle = 'rgba(255,250,220,0.36)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse ? ctx.ellipse(sx, sy, r * 0.72, r * 0.72 * SQ, 0, 0, TAU) : ctx.arc(sx, sy, r * 0.65, 0, TAU); ctx.stroke();
    ctx.restore();
    // dark helicopter silhouette + fast-spinning rotor offset from the spotlight beam
    const hx = sx + 44, hy = sy - 52, ha = run.car.a + cam.phi - 0.15, rot = now * 0.026;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(ha);
    ctx.fillStyle = 'rgba(10,12,18,0.58)';
    ctx.beginPath(); ctx.ellipse ? ctx.ellipse(0, 0, 14, 6, 0, 0, TAU) : ctx.arc(0, 0, 9, 0, TAU); ctx.fill();
    ctx.fillRect(-26, -1.8, 16, 3.6); // tail boom
    ctx.fillRect(-27, -6, 3, 12); // tail stabilizer
    ctx.fillStyle = ((now / 180) | 0) & 1 ? 'rgba(255,50,50,0.85)' : 'rgba(50,130,255,0.85)';
    ctx.fillRect(-2, -1.5, 4, 3); // strobe on belly
    ctx.rotate(rot);
    ctx.strokeStyle = 'rgba(18,22,30,0.55)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(26, 0); ctx.moveTo(0, -26); ctx.lineTo(0, 26); ctx.stroke();
    ctx.strokeStyle = 'rgba(210,225,245,0.22)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, 25, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  // dirt shortcut alongside the road in Modo Fuga
  if (E.fuga && E.shortcut) {
    const sc = E.shortcut;
    if (sc.fi1 > run.car.fi - 40 && sc.fi0 < run.car.fi + 170) {
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      let started = false;
      for (let fi = sc.fi0; fi <= sc.fi1; fi += 2) {
        const u = (fi - sc.fi0) / Math.max(1, sc.fi1 - sc.fi0);
        const arch = Math.sin(u * Math.PI);
        const hw = tr.w[clamp(fi | 0, 0, tr.n - 1)];
        trackPoint(tr, fi, sc.side * (hw + 4 + arch * sc.off), P);
        const sx = scrX(P.x, P.y), sy = scrY(P.x, P.y);
        if (!started) { ctx.moveTo(sx, sy); started = true; } else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = 'rgba(154,96,52,0.88)'; ctx.lineWidth = 18; ctx.stroke();
      ctx.strokeStyle = 'rgba(202,138,76,0.72)'; ctx.lineWidth = 11; ctx.setLineDash([6, 6]); ctx.stroke();
      ctx.setLineDash([]);
      if (!sc.used) {
        const hw0 = tr.w[clamp(sc.fi0 | 0, 0, tr.n - 1)];
        trackPoint(tr, sc.fi0, sc.side * (hw0 + 14), P);
        const lx = scrX(P.x, P.y), ly = scrY(P.x, P.y);
        ctx.font = '700 9px ' + _endFont; ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#15171c'; ctx.lineWidth = 3;
        const tx = pt ? 'ATALHO' : 'SHORTCUT';
        ctx.strokeText(tx, lx, ly - 10); ctx.fillText(tx, lx, ly - 10);
      }
      ctx.restore();
    }
  }
  // mid-leg bonus gate line
  if (!E.fuga && world.stage.bonusGate && !E._gateDone) {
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
  if (!E.fuga) for (const r of END_RIVALS) { const m = r[0] * 1000; if (m < E.base || m > E.base + legLen) continue; const fi = at(m); if (fi < run.car.fi - 40 || fi > run.car.fi + 160) continue;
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
  if (E.fuga) {
    d.fuga = d.fuga || { best: 0, bestEvaded: 0, byCar: {}, hist: [] };
    const prev = d.fuga.best || 0, evaded = E.evaded || 0, wanted = fugaWanted(dist);
    let cr = Math.round(dist / 1000 * 110 + evaded * 55 + wanted * 30 + Math.min(350, (run.dPts || 0) / 130));
    if (typeof Ads !== 'undefined') cr += Ads.creditBonus(cr);
    d.credits += cr; d.stats.dist += dist / 1000; d.stats.air += run.airT || 0; d.stats.hits += run.hits || 0; d.stats.time += run.t;
    if (typeof addCarStat === 'function') addCarStat(id, dist / 1000, 1, 0);
    d.fuga.best = Math.max(prev, dist); d.fuga.bestEvaded = Math.max(d.fuga.bestEvaded || 0, evaded);
    d.fuga.byCar[id] = Math.max(d.fuga.byCar[id] || 0, dist);
    if (dist >= 20) d.fuga.hist.push({ m: dist, evaded, car: id, day: dayKey() });
    d.fuga.hist.sort((a, b) => b.m - a.m); d.fuga.hist.length = Math.min(d.fuga.hist.length, 5);
    Save.store(); try { achCheck(false); } catch (e) { /* ok */ }
    if (typeof PlayServices !== 'undefined') PlayServices.submitScore('fuga', dist);
    return { endless: true, fuga: true, dist, evaded, wanted, cr, prev, newBest: dist > prev, car: id, leg: E.lastName || '', crashed: !!E.crashed, cause: E.cause || 'crash', t: run.t };
  }
  d.inf = d.inf || { best: 0, byCar: {}, hist: [] };
  const prev = d.inf.best || 0, passed = END_RIVALS.filter(r => r[0] * 1000 <= dist).length;
  const lv = endLevel(dist / 1000), mult = 1 + Math.min(1.5, (lv - 1) * 0.15);
  let cr = Math.round((dist / 1000 * 90 + passed * 40 + (E.evBonus || 0) + Math.min(350, (run.dPts || 0) / 130)) * mult);
  if (typeof Ads !== 'undefined') cr += Ads.creditBonus(cr);
  d.credits += cr; d.stats.dist += dist / 1000; d.stats.air += run.airT || 0; d.stats.hits += run.hits || 0; d.stats.time += run.t;
  if (typeof addCarStat === 'function') addCarStat(id, dist / 1000, 1, 0);
  d.inf.best = Math.max(prev, dist); d.inf.byCar[id] = Math.max(d.inf.byCar[id] || 0, dist);
  if (dist >= 20) d.inf.hist.push({ m: dist, car: id, day: dayKey(), leg: E.lastName || '' }); d.inf.hist.sort((a, b) => b.m - a.m); d.inf.hist.length = Math.min(d.inf.hist.length, 5);
  Save.store(); try { achCheck(false); } catch (e) { /* ok */ }
  if (typeof PlayServices !== 'undefined') PlayServices.submitScore('endless', dist);
  const rank = 1 + END_RIVALS.filter(r => r[0] * 1000 > dist).length;
  return { endless: true, dist, cr, prev, newBest: dist > prev, passed, rank, car: id, leg: E.lastName || '', crashed: !!E.crashed, cause: E.cause || 'crash', t: run.t, lv, countries: E.countriesVisited || 1 };
}
