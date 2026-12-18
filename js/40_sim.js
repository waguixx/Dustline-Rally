'use strict';
// ---------- car physics, stage rules, robot driver ----------
const DT = 1 / 120;
const GRAV = 520;
const _S = { fi: 0, d: 0, ad: 0, i: 0, half: 0, on: false, edge: 0, water: 0, surf: 0, shoulder: false };

function makeCar(carId, paint, opt) {
  if (!CAR_BY_ID[carId]) carId = OLD_CAR[carId] || 'besouro';
  const stock = !!(opt && opt.stock);
  const spec = (!stock && typeof tunedSpec === 'function') ? tunedSpec(carId) : CAR_BY_ID[carId];
  const cu = (!stock && typeof Save !== 'undefined' && Save.d.owned[carId]) ? custOf(carId) : null;
  return {
    spec, paintIdx: paint || 0, dmg: 0, dmgLvl: 0, hp: 100, model: carModel(carId, paint || 0, 0, cu), _cu: cu, x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0, z: 0, vz: 0,
    steer: 0, thr: 0, brk: 0, hb: false, fi: 0, slip: 0, speed: 0, vf: 0, vl: 0, surf: 1, on: true, water: 0, edge: 0,
    air: false, roll: 0, pitch: 0, squash: 0, rpm: 0, gear: 1, shiftT: 0, sink: 0, hitT: 0, bump: 0, d: 0,
  };
}
function placeCar(W, car, fi, resetHp) {
  const P = trackPoint(W.track, fi, 0, {});
  car.x = P.x; car.y = P.y; car.a = P.a; car.vx = car.vy = car.w = car.z = car.vz = 0; car.fi = fi; car.air = false; car.sink = 0; car.steer = 0; car.slip = 0;
  car.speed = 0; car.vf = 0; car.vl = 0; car._pvf = 0; car._pfi = fi; car.slide = 0; car.bite = 0; car.roll = 0; car.pitch = 0; car.squash = 0; car.bump = 0;
  car._rev = 0; car._stuck = 0; car._px = null; car._py = null; car._pa = null; car._revT = 0; car._lerp = false; car._mkOn = false;
  car._spin = 0; car._boost = 0; car._blk = 0; car._contact = 0; car._ht = 0; car._hd = 0; car._shx = 0; car._shy = 0; car._revDir = 0; car._overLock = 0; car.hairT = 0; car.beta = 0; car.puddle = false; car._wetT = 0;
  if (resetHp) { car.hp = 100; car.hpHitT = 0; }
}

// v10l: the car moves about 30% slower on screen than before: a lower top speed (SPD_BASE) and a slower clock for the car
// itself (TEMPO), so corners come up later and the handling stays the same. The speedometer divides by KMH_DIV so it still
// reads like a rally car. PACE is the player's 'Game speed' setting (0.85 / 1 / 1.15).
const SPD_BASE = 0.8, TEMPO = 0.836, KMH_DIV = 4.9; let PACE = 1; // v10o: Wagner asked for 10% more pace than v10l (TEMPO 0.76, KMH_DIV 5.4)
const spdK = () => SPD_BASE * PACE;
function kmhOf(v) { return v / (KMH_DIV * (PACE || 1)) * 3.6; }
// v11: the drift model (see stepCar). yaw: turn rate at full lock (rad/s); resp: how fast the turn rate follows the wheel;
// kHold / kRel: how fast the car's path chases its nose while a side is held / after letting go (per second, times the
// ground factor DSURF); kGrip: the same when slow; align: how fast the nose swings back to the path after letting go;
// loss: speed scrubbed per second times sin^2 of the slide angle; maxA: widest slide (rad, soft); spinA: Pro only, past this
// the car spins; minV: below about this speed the car just grips (manoeuvres, reverse); ramp: a press shorter than this
// only corrects the line; brake: deceleration of the brakes (u/s^2); slowK / slowV: below slowV the slide is narrower,
// kHold up to (1 + slowK) times higher.
const DRIFTP = { yaw: 2.6, resp: 12, respRel: 24, kHold: 3.7, kRelMin: 4, kGrip: 14, align: 3, loss: 0.6, maxA: 1.0, spinA: 1.05, minV: 60, ramp: 0.09, brake: 150, slowK: 0.8, slowV: 170 };
// v11b: hairpins. Holding into a really tight bend (radius under HAIRP.r0, full effect at HAIRP.r1) the car swings wider:
// it turns faster (yaw), the tail goes further out (kHold lower, maxA capped at 1.05 rad), the slide scrubs more speed and the
// engine pushes less, so the car can get round a U-turn without the brakes.
const HAIRP = { r0: 95, r1: 45, yaw: 0.55, kHold: 0.55, maxA: 0.05, loss: 1.6, thr: 0.75, look: 14 };
// how tight the bend just ahead is, 0..1, counting only a bend the steering is turned into
function hairpinT(tr, fi, dir) {
  if (!dir || !tr || !tr.k) return 0; let mk = 0; const i0 = fi | 0;
  for (let j = -2; j <= HAIRP.look; j++) { const k = tr.k[clamp(i0 + j, 0, tr.n - 1)]; if (sign(k) === dir && Math.abs(k) > mk) mk = Math.abs(k); }
  return mk > 0 ? smooth(clamp((HAIRP.r0 - 1 / mk) / (HAIRP.r0 - HAIRP.r1), 0, 1)) : 0;
}
// the driving profiles all share that model: Easy straightens fastest when you let go; Pro scrubs extra speed if over-rotated
const DP_PROF = [{ kRel: 6, spin: true }, null, { kRel: 8, spin: false }, { kRel: 10, spin: false }]; // indexed by set.stab: 0 Pro, 2 Normal, 3 Easy
// how much each surface holds the car's path to its nose (tarmac 1): lower = wider, longer slides
const DSURF = [1, 0.8, 0.8, 0.7, 0.6, 0.35, 0.7, 0.9, 1, 0.7, 0.7];
// fastest speed the drift model takes a bend of curvature k at: the turn rate runs out, not the grip
function driftCornerV(sp, su, k, marg, wet) {
  let sf = (DSURF[su.id] == null ? 0.7 : DSURF[su.id]) * (su.dust ? sp.loose : 1) * sp.grip; if (wet && su.id === 0) sf *= 0.85;
  return DRIFTP.yaw * sp.steer * (1 - SIDEP.hiCut) * marg * (0.62 + 0.38 * Math.min(1, sf)) / Math.max(k, 1e-6);
}
function stepCar(run, car, inp, dt, fx) {
  dt *= TEMPO * (0.6 + 0.4 * PACE);
  const W = run.W, tr = W.track, sp = car.spec;
  // inputs, smoothed
  const st = clamp(inp.steer, -1, 1);
  const rate = (st === 0 || sign(st) !== sign(car.steer)) ? 9 : 5.5;
  if (inp.direct) car.steer = st; else car.steer += clamp(st - car.steer, -rate * dt, rate * dt);
  car.thr = inp.thr; car.brk = inp.brk; car.hb = !!inp.hb; car.drift = !!inp.drift;
  const S = surfaceAt(W, car.x, car.y, W.free && !car.on ? null : car.fi, _S);
  if (W.free && S.i < 0) {
    S.fi = car.fi;
    S.edge = 200;
  }
  if (W.free) { const LP = tr.finishI - tr.startI; if (S.fi >= tr.finishI) S.fi -= LP; else if (S.fi < tr.startI) S.fi += LP; }
  car.fi = S.fi; car.on = S.on; car.edge = S.edge; car.d = S.d; car.half = S.half;
  const su = SURFS[S.surf];
  let lat = su.lat, trac = su.trac, drag = su.drag, bump = su.bump;
  if (S.shoulder) { lat *= 0.96; drag += 0.06; bump = Math.max(bump, 0.35); }
  if (su.dust) { lat *= sp.loose; trac = Math.min(1, trac * sp.loose); if (S.surf === SURF.rough || S.surf === SURF.sand) drag /= sp.loose; }
  if (run.wet && S.surf === SURF.tarmac) { lat *= 0.84; trac *= 0.92; }
  if (run.wet && S.surf === SURF.cobble) { lat *= 0.74; }
  car.water = S.water;
  if (S.water === 1) { drag += 1.1; }
  car.puddle = !!(car.on && !car.air && W.stage.weather === 'rain' && S.surf !== SURF.wood && S.surf !== SURF.water && typeof puddleAt === 'function' && puddleAt(W, car.x, car.y) > 0);
  if (car.puddle) { car._wetT = 1.6; lat *= 0.88; drag += 0.22; }
  else if (car._wetT > 0) car._wetT = Math.max(0, car._wetT - dt);
  if (car._invulnT > 0) car._invulnT = Math.max(0, car._invulnT - dt);
  if (car._launchT > 0) car._launchT = Math.max(0, car._launchT - dt);
  { const pk = sp.id; // the cars' strong points
    if (pk === 'gaivota' && (S.surf === SURF.tarmac || S.surf === SURF.cobble)) { lat *= 1.07; trac *= 1.05; }
    else if (pk === 'sertanejo' && (S.surf === SURF.mud || S.surf === SURF.rough || S.water)) drag *= 0.5;
    else if (pk === 'kombosa' && (S.surf === SURF.rough || S.shoulder)) drag *= 0.7;
    else if (pk === 'bugre' && S.surf === SURF.sand) { drag *= 0.5; lat *= 1.1; } }
  car.surf = S.surf; car.shoulder = S.shoulder;
  const ca = Math.cos(car.a), sa = Math.sin(car.a);
  let vf = car.vx * ca + car.vy * sa, vl = -car.vx * sa + car.vy * ca;
  const SK = spdK(), maxV = 269 * sp.top * SK;
  if (car.air) {
    car.vz -= GRAV * dt; car.z += car.vz * dt;
    car.a += car.w * dt; car.w *= 1 - 1.5 * dt;
    car.bump = 0; car.bite = 0; car.roll *= Math.max(0, 1 - 4 * dt);
    if (car.z <= 0) {
      car.z = 0; car.air = false; car.squash = Math.min(1, -car.vz / 110);
      if (fx) fx.land(car, -car.vz);
      car.vz = 0;
    }
  } else if (vf < -2 || (car.brk > 0 && Math.hypot(vf, vl) <= 6 && (run.state === 'run' || run.state === 'free'))) {
    // slow manoeuvres and reverse: plain grip, no drift
    if (car.thr > 0 && run.state !== 'count') vf += 150 * sp.power * trac * car.thr * dt;
    if (car.brk > 0) { car.bite = 1; vf = Math.max(-80, vf - 130 * trac * car.brk * dt); } else car.bite = 0;
    vf -= vf * (0.01 + (drag > 0.5 ? drag * 1.6 : drag * 0.15)) * dt;
    if (car.thr === 0 && car.brk === 0) vf -= sign(vf) * Math.min(Math.abs(vf), 14 * dt);
    vl *= 1 - Math.min(1, 14 * dt);
    const av = Math.abs(vf), wt = car.steer * 3.35 * sp.steer * clamp(av / (vf < 0 ? 45 : 70), 0, 1) * (vf >= -1 ? 1 : -1);
    car.w += (wt - car.w) * Math.min(1, 14 * dt);
    car.a += car.w * dt;
    car.slip = Math.abs(vl); car.slide = 0; car.beta = 0; car._ht = 0; car._hd = 0;
    if (bump > 0 && av > 20) car.bump = bump * clamp(av / (160 * spdK()), 0, 1); else car.bump = 0;
    car.roll += (0 - car.roll) * Math.min(1, 10 * dt);
  } else {
    // v11: one drift model for the whole game. Hold a side and the car turns at a steady rate while its path chases the
    // nose at a rate the ground allows, so the tail steps out to an angle you learn (about 38 deg on tarmac, 47 on dirt,
    // 60 on snow). Let go and the path catches the nose and the nose swings back to the path: the car straightens cleanly.
    const DP = DRIFTP, prof = inp.prof || DP_PROF[2], vs = SK / SPD_BASE;
    let spd = Math.hypot(vf, vl), beta = Math.atan2(vl, Math.max(vf, 0.001));
    // a tight bend the player is holding into (see HAIRP)
    // v11d: measure both nose and velocity angle past the road ahead in the held direction;
    // past ~65 deg (normal) or ~105 deg (hairpin) yaw drops all the way to 0 so the car never spins in circles,
    // while steering in the opposite direction remains 100% free to return to the road.
    const sDir = Math.abs(car.steer) > 0.08 ? sign(car.steer) : 0;
    const roadA = tr.a[clamp(Math.round(car.fi) + 4, 0, tr.n - 1)];
    const hRaw = (car.on || car.edge < 20) ? hairpinT(tr, car.fi, sDir) : 0;
    const overA = sDir ? angDiff(car.a, roadA) * sDir : 0;
    const overV = sDir && spd > 15 ? angDiff(Math.atan2(car.vy, car.vx), roadA) * sDir : overA;
    const over = Math.max(overA, overV);
    const hT = hRaw * clamp((0.25 - overV) / 0.45, 0, 1);
    const limV = lerp(1.22, 1.88, hRaw); // ~70 deg normal corners, ~108 deg hairpins
    const limA = limV + Math.abs(beta) * 0.5;
    const overExcess = Math.max(overV - limV, overA - limA);
    if (!sDir || (car._overLock && car._overLock !== sDir)) car._overLock = 0;
    else if ((!W.free || car.on) && overExcess >= 0) car._overLock = sDir;
    const noDonut = (sDir && (!W.free || car.on)) ? (car._overLock === sDir ? 0 : clamp(-overExcess / 0.35, 0, 1)) : 1;
    car.hairT = hT;
    // drive along the path: a slide does not take the push away
    if (car.thr > 0 && run.state !== 'count') {
      const r = spd / maxV;
      spd += 150 * 0.78 * vs * Math.min(1, 62 * vs * 0.85 / Math.max(spd, 1)) * Math.max(0, 1 - r * r) * sp.power * trac * car.thr * (1 - HAIRP.thr * hT) * dt;
    }
    // brakes slow the whole car, never just the front: firm in a slide, no lock-up and no spin
    if (car.brk > 0) { car.bite = Math.min(1, (car.bite || 0) + dt * 5); spd = Math.max(0, spd - DP.brake * Math.min(1, lat + 0.25) * car.brk * car.bite * dt); }
    else car.bite = 0;
    if (car.hb) spd -= Math.min(spd, 110 * lat * dt);
    spd -= spd * (0.01 + (drag > 0.5 ? drag * 1.6 : drag * 0.15)) * dt; // road surfaces cost a little top speed; off road and water cost a lot
    if (car.thr === 0 && car.brk === 0) spd -= Math.min(spd, 14 * dt);
    // slow: plain grip; at speed: the drift model
    const dF = smooth(clamp((spd - DP.minV * 0.7 * vs) / (DP.minV * 0.6 * vs), 0, 1));
    // the first ~0.09 s of a press only corrects the line; holding on opens the slide
    const held = Math.abs(car.steer) > 0.08, hd = sign(car.steer);
    if (!held) { car._ht = 0; car._hd = 0; }
    else if (hd !== car._hd) { car._ht = Math.abs(beta) > 0.2 ? DP.ramp : 0; car._hd = hd; } // flicking into the next bend keeps the slide alive
    else car._ht = (car._ht || 0) + dt;
    const ramp = held ? smooth(clamp(car._ht / DP.ramp, 0, 1)) : 0;
    // how hard the path chases the nose: low while holding (the tail steps out), high when you let go
    const sf = (DSURF[S.surf] == null ? 0.7 : DSURF[S.surf]) * (lat / su.lat) * sp.grip * (sp.drive === 'rwd' ? 0.9 : 1);
    // slow slides are narrower: the full angle comes in from about 170 u/s, so tight hairpins stay tidy
    const kRel = Math.max(DP.kRelMin, prof.kRel * sf), kHold = DP.kHold * sf * (1 + DP.slowK * (1 - hT) * clamp((DP.slowV * vs - spd) / (80 * vs), 0, 1)) * (1 - HAIRP.kHold * hT);
    let k = held ? lerp(kRel, kHold, ramp) : kRel;
    if (car.hb) k *= 0.4;
    if (car.brk > 0) k *= 1.25; // braking tightens the line
    k = lerp(DP.kGrip, k, dF);
    // steering: a steady turn rate that does not fade with speed, softer for the first moment of a press
    const yawMax = DP.yaw * (1 + HAIRP.yaw * hT) * noDonut * sp.steer * clamp(spd / (55 * vs), 0, 1);
    let wt = car.steer * yawMax * (0.6 + 0.4 * ramp);
    if (!held) wt += beta * DP.align * dF; // let go: the nose swings back to where the car is going
    const resp = held ? DP.resp : DP.respRel;
    car.w += (wt - car.w) * Math.min(1, resp * dt);
    if (!held && sign(car.w) === -sign(beta)) car.w *= Math.max(0, 1 - DP.respRel * dt);
    if (sDir && noDonut === 0 && sign(car.w) === sDir) car.w *= Math.max(0, 1 - 24 * dt);
    // the path turns towards the nose
    beta *= 1 - Math.min(1, k * dt);
    const maxA = Math.min(1.05, DP.maxA + HAIRP.maxA * hT);
    let ab = Math.abs(beta);
    if (ab > maxA) {
      if (prof.spin && dF > 0.5) {
        // Pro: penalise over-rotating with extra speed loss and slower recovery, never hijack rotation
        spd *= Math.max(0, 1 - 1.6 * dt);
        if (held) car.w *= Math.max(0, 1 - 6 * dt);
      }
      beta = sign(beta) * Math.min(1.05, maxA + (ab - maxA) * Math.max(0, 1 - 12 * dt));
      ab = Math.abs(beta);
    }
    if (spd > 15) beta = clamp(beta, -1.05, 1.05);
    // a slide scrubs speed, more the wider it is
    spd -= spd * DP.loss * (1 + HAIRP.loss * hT) * Math.sin(beta) ** 2 * dF * dt;
    // PERFECT exit: a short push; PERFECT launch: +8% boost for 0.8 s
    if (car._boost > 0) { car._boost -= dt; if (spd < maxV * 1.08) spd += spd * (0.06 / 0.4) * dt; }
    if (car._launchT > 0 && car.thr > 0.2) { spd = Math.min(maxV * 1.08, spd + 150 * sp.power * trac * 0.08 * dt + spd * 0.1 * dt); }
    vf = spd * Math.cos(beta); vl = spd * Math.sin(beta);
    if (spd > 15 && vf < 0) vf = 0.01;
    car.a += car.w * dt;
    car.slip = Math.abs(vl); car.beta = beta; car.slide = clamp(ab / 0.5, 0, 1) * dF;
    const av = Math.abs(vf);
    // bumps
    if (bump > 0 && av > 20) car.bump = bump * clamp(av / (160 * spdK()), 0, 1); else car.bump = 0;
    // body attitude for the stack: leans out of the slide
    car.roll += (clamp(vl / 650 + car.w * spd / 9000, -0.22, 0.22) - car.roll) * Math.min(1, 10 * dt);
  }
  car.vx = ca * vf - sa * vl; car.vy = sa * vf + ca * vl;
  car.vf = vf; car.vl = vl;
  const pacc = (vf - (car._pvf || 0)) / dt; car._pvf = vf;
  car.pitch += (clamp(-pacc / 3200, -0.18, 0.18) - car.pitch) * Math.min(1, 8 * dt);
  car.squash *= 1 - 6 * dt;
  car.x += car.vx * dt; car.y += car.vy * dt;
  car.speed = Math.hypot(car.vx, car.vy);
  // crests
  if (!car.air && S.on && car.speed > 115 * spdK()) {
    const pf = car._pfi || car.fi;
    for (const m of tr.marks) if (m.t === 'jump' && pf < m.i && car.fi >= m.i) {
      car.air = true; car.vz = Math.min(175, car.speed / spdK() * 0.44 * (sp.buggy || sp.id === 'bugre' ? 1.2 : 1)); car.z = 0.1;
      if (fx) fx.jump(car);
    }
  }
  car._pfi = car.fi;
  // deep water
  if (S.water === 2 && !car.air) { car.sink += dt; car.vx *= 1 - 5 * dt; car.vy *= 1 - 5 * dt; if (fx && car.sink - dt <= 0) fx.splash(car, 2); }
  else car.sink = 0;
  // gears for sound and HUD
  const gr = clamp(Math.abs(vf) / maxV, 0, 1.05), ng = 5, g = Math.min(ng - 1, Math.floor(gr * ng * 0.999));
  if (g + 1 !== car.gear) { car.gear = g + 1; car.shiftT = 0.12; }
  car.shiftT = Math.max(0, car.shiftT - dt);
  const inG = gr * ng - g;
  const tgt = car.air ? 1 : (run.state === 'count' ? car.thr * 0.8 : 0.28 + inG * 0.72);
  car.rpm += (tgt - car.rpm) * Math.min(1, 9 * dt);
  car.hitT = Math.max(0, car.hitT - dt); car._contact = Math.max(0, (car._contact || 0) - dt);
  if (!run.isGhost && (!car.air || car.z < 12)) collideCar(run, car, fx);
}

const _carC = [-8, 0, 8];
function collideCar(run, car, fx) {
  const W = run.W, GC = W.GC;
  const gx0 = Math.floor((car.x - 34 - W.gx0) / GC), gx1 = Math.floor((car.x + 34 - W.gx0) / GC);
  const gy0 = Math.floor((car.y - 34 - W.gy0) / GC), gy1 = Math.floor((car.y + 34 - W.gy0) / GC);
  const ca = Math.cos(car.a), sa = Math.sin(car.a), CR = 6.2;
  for (let gy = gy0; gy <= gy1; gy++) {
    if (gy < 0 || gy >= W.ggh) continue;
    for (let gx = gx0; gx <= gx1; gx++) {
      if (gx < 0 || gx >= W.ggw) continue;
      const c = gy * W.ggw + gx;
      for (let j = W.gstart[c]; j < W.gstart[c + 1]; j++) {
        const o = W.gitems[j], fl = W.ofl[o];
        if (!(fl & 3) || (fl & OB_GONE)) continue;
        if (car.air && ((fl & OB_KNOCK) || car.z >= 12)) continue;
        const ox = W.ox[o], oy = W.oy[o], dx0 = ox - car.x, dy0 = oy - car.y, rr = W.or[o] + 16;
        if (dx0 * dx0 + dy0 * dy0 > rr * rr) continue;
        for (let k = 0; k < 3; k++) {
          const px = car.x + ca * _carC[k], py = car.y + sa * _carC[k];
          let nx, ny, pen;
          if (fl & OB_CIRCLE) {
            const dx = px - ox, dy = py - oy, d = Math.hypot(dx, dy), r = W.or[o] + CR;
            if (d >= r) continue;
            nx = d > 0.01 ? dx / d : 1; ny = d > 0.01 ? dy / d : 0; pen = r - d;
          } else {
            const rc = Math.cos(W.orot[o]), rs = Math.sin(W.orot[o]);
            const lx = (px - ox) * rc + (py - oy) * rs, ly = -(px - ox) * rs + (py - oy) * rc;
            const hx = W.ohx[o], hy = W.ohy[o];
            const qx = clamp(lx, -hx, hx), qy = clamp(ly, -hy, hy);
            let ex = lx - qx, ey = ly - qy, d = Math.hypot(ex, ey);
            if (d >= CR) continue;
            if (d < 0.01) { // centre inside: push out the short way
              const px1 = hx - Math.abs(lx), py1 = hy - Math.abs(ly);
              if (px1 < py1) { ex = sign(lx) || 1; ey = 0; pen = px1 + CR; } else { ex = 0; ey = sign(ly) || 1; pen = py1 + CR; }
            } else { ex /= d; ey /= d; pen = CR - d; }
            nx = ex * rc - ey * rs; ny = ex * rs + ey * rc;
          }
          if (fl & OB_KNOCK) {
            W.ofl[o] |= OB_GONE;
            const soft = !!(fl & OB_SOFT), heavy = !soft && W.or[o] > 3.2;
            const mo = W.om[o] >= 0 ? W.models[W.om[o]] : null, pers = !!(mo && mo.person);
            const slow = pers ? 0.9 : soft ? 0.94 : heavy ? 0.91 : 0.97;
            car.vx *= slow; car.vy *= slow;
            if (fx) { if (pers && fx.person) fx.person(run, o, car); else fx.knock(run, o, car, soft); }
            break;
          }
          car.x += nx * pen; car.y += ny * pen; car._contact = 0.15; car._cx = px - nx * CR; car._cy = py - ny * CR; car._cm = W.om[o];
          const vn = car.vx * nx + car.vy * ny;
          if (vn < 0) {
            const spd = Math.hypot(car.vx, car.vy) || 1;
            const tx = -ny, ty = nx, vt = car.vx * tx + car.vy * ty;
            const cosHit = clamp(-vn / spd, 0, 1);
            const glance = cosHit < 0.35, direct = cosHit >= 0.55;
            const e = glance ? 0.14 : direct ? 0.28 : 0.22;
            const bes = car.spec.id === 'besouro';
            const keep = glance ? (bes ? 0.98 : 0.95) : direct ? (bes ? 0.78 : 0.66) : (bes ? 0.91 : 0.84);
            car.vx = tx * vt * keep - nx * vn * e; car.vy = ty * vt * keep - ny * vn * e;
            const imp = -vn;
            // glancing blows turn the nose away; direct off-centre hits spin the car harder and compress suspension
            const cr = (ca * ny - sa * nx);
            car.w += clamp(cr * imp * (direct ? 0.018 : 0.012) * (k - 1) * (glance ? 0.3 : 1), -3.2, 3.2);
            if (imp > 35) {
              car.squash = Math.max(car.squash, clamp(imp / 145, 0.15, 0.85));
              car.pitch = clamp(car.pitch - imp / 950, -0.22, 0.18);
            }
            if (imp > 25 && car.hitT <= 0) { car.hitT = 0.25; run.hits++; if (fx) fx.crash(car, imp, px - nx * CR, py - ny * CR, W.om[o], glance); }
          }
        }
      }
    }
  }
}

// ---------- a stage run ----------
function makeRun(W, carId, paint, mode, opt) {
  const run = {
    W, car: makeCar(carId, paint, opt), t: 0, state: mode === 'free' ? 'free' : 'count', count: 3.6, mode: mode || 'race',
    split: 0, splitT: [], penalty: 0, hits: 0, resets: 0, wrongT: 0, tick: 0, runTick: 0, rec: [], tel: [], _telBad: 0, finishT: 0, doneT: 0, topSpeed: 0, airT: 0, driftT: 0,
    wet: W.stage.weather === 'rain', msg: null,
  };
  placeCar(W, run.car, W.track.startI - 9, true);
  return run;
}
function resetCar(run, penalty, force) {
  if (!run || (!force && (run.end || (run.state !== 'run' && run.state !== 'free')))) return false;
  const tr = run.W.track, car = run.car, minFi = tr.startI - 9, maxFi = tr.finishI + 60;
  let fi = clamp(car.fi - 3, minFi, maxFi);
  // do not put the car in a ford or on a crest
  if (tr.marks && tr.marks.length) {
    for (let tries = 0; tries < 20; tries++) {
      let bad = false;
      for (const m of tr.marks) if ((m.t === 'ford' || m.t === 'jump') && Math.abs(fi - m.i) <= 8) { bad = true; fi = Math.max(minFi, m.i - 9); break; }
      if (!bad || fi <= minFi) break;
    }
  }
  placeCar(run.W, car, fi);
  run._sw = 0; run._tl = 0; run.wrongT = 0; run._telBad = 1;
  run.dOn = false; run.dCur = 0; run.dCombo = 0; run.dGap = 0;
  if (typeof FF !== 'undefined' && (typeof G === 'undefined' || !G.run || G.run === run)) FF.air = false;
  if (run.state === 'run') {
    run.resets++;
    if (penalty) run.penalty += penalty;
  }
  return true;
}
function stepRun(run, inp, fx) {
  const car = run.car, tr = run.W.track, dt = DT;
  run.tick++;
  if (run.state === 'count') {
    const pc = Math.ceil(run.count);
    const pressed = !!(inp && (inp.hold || inp.brk > 0.1 || Math.abs(inp.steer) > 0.15));
    if (pressed && !run._lcHeld) {
      if (run.count <= 0.65) run._lcArmed = true;
      else run._lcEarly = true;
    }
    if (!pressed && run._lcHeld && run._lcArmed && run.count <= 0.22) run._lcReady = true;
    run._lcHeld = pressed;
    run.count -= dt;
    if (fx && Math.ceil(run.count) !== pc && run.count > 0) fx.beep(Math.ceil(run.count));
    if (run.count <= 0) {
      run.state = 'run'; run.runTick = 0;
      if (fx) fx.beep(0);
      if (!run.isGhost && !run._lcEarly && (run._lcArmed || run._lcReady)) {
        car._launchT = 0.8;
        if (fx && fx.launch) fx.launch(run);
      }
      run._lcArmed = false; run._lcEarly = false; run._lcReady = false; run._lcHeld = false;
    }
  } else if (run.state === 'run') {
    run.t += dt;
    if (run.end) endDustStep(run, dt, fx); // v10q: no clock on the Endless Road; a dust storm follows you instead
  } else if (run.state === 'done') {
    run.doneT += dt;
    inp = { steer: clamp(-car.d * 0.03 - angDiff(car.a, tr.a[clamp(car.fi | 0, 0, tr.n - 1)]) * 2, -1, 1), thr: 0, brk: car.speed > 4 ? 0.7 : 0, hb: false };
  }
  const pfi = car.fi;
  stepCar(run, car, inp, dt, fx);
  if (run.state === 'run') {
    if (car.speed > run.topSpeed) run.topSpeed = car.speed;
    if (car.air) run.airT += dt;
    if (car.slip > 45 && car.speed > 60) run.driftT += dt;
    // splits
    if (run.split < tr.splits.length && car.fi >= tr.splits[run.split]) {
      run.splitT.push(run.t + run.penalty); run.split++;
      if (fx) fx.split(run, run.split - 1);
    }
    if (run.end && car.fi >= tr.finishI) run.cpHit = true;
    else if (car.fi >= tr.finishI) {
      const f = car.fi - pfi > 1e-6 ? (tr.finishI - pfi) / (car.fi - pfi) : 1;
      run.finishT = run.t - dt * (1 - clamp(f, 0, 1)) + run.penalty;
      run.state = 'done'; run.doneT = 0;
      if (run.dOn) { run.dPts = (run.dPts || 0) + run.dCur; run.dOn = false; run.dCur = 0; }
      if (fx) fx.finish(run);
    }
    // wrong way
    const ta = tr.a[clamp(car.fi | 0, 0, tr.n - 1)];
    const along = car.vx * Math.cos(ta) + car.vy * Math.sin(ta);
    if (along < -15) run.wrongT += dt; else run.wrongT = Math.max(0, run.wrongT - dt * 2);
    if (car.hitT > 0 || !car.on) run._telBad = 1;
    const rt = run.runTick || 0;
    if (rt % 12 === 0) {
      run.rec.push(Math.round(car.x * 2), Math.round(car.y * 2), Math.round(car.a * 100));
      if (run.tel && !run.isGhost) {
        const maxV = 269 * car.spec.top * spdK();
        const code = (car.hitT > 0 || !car.on || run._telBad) ? 2 : (driftK(car) > 0.45 && car.speed > 55) ? 1 : (car.speed > maxV * 0.56) ? 0 : 3;
        run.tel.push(code);
        run._telBad = 0;
      }
    }
    run.runTick = rt + 1;
  }
  // drift combo: each slide scores by angle and speed; slides strung together multiply; a knock or the grass loses it.
  // v11: sliding close to the edge of the road multiplies the points (up to x5), and a clean exit (the slide gone and the
  // nose lined up with the road within 0.35 s) is a PERFECT: half as much again, a short push, and the combo goes up.
  if (run.state === 'run' || run.state === 'free') {
    const k = driftK(car);
    if (run.hits !== run._dh) { run._dh = run.hits; if (run.dOn || run.dCombo) { run.dOn = false; run.dCur = 0; run.dCombo = 0; run.dLost = 1.2; run.pfT = 0; } }
    if (k > 0.45 && car.speed > 55 && car.on && !car.air) {
      if (!run.dOn) { run.dOn = true; run.dCombo = (run.dGap || 9) < DRIFT_GAP ? Math.min(9, (run.dCombo || 0) + 1) : 1; run.dCur = 0; run.dDur = 0; run.pfT = 0; run._dDir = 0; }
      run._dDir = (Math.abs(car.steer) > 0.12 ? sign(car.steer) : -sign(car.beta || 0)) || run._dDir || 0;
      run.dEdge = edgeMult(car); run.dDur += dt;
      run.dCur += k * car.speed * dt * 0.1 * run.dCombo * run.dEdge * (car.spec.id === 'opalao' ? 1.25 : 1); run.dGap = 0;
    } else {
      if (run.dOn && (!car.on)) { run.dOn = false; run.dCur = 0; run.dCombo = 0; run.dLost = 1.2; run.pfT = 0; }
      else if (run.dOn) { run.dOn = false; run.dPts = (run.dPts || 0) + run.dCur; run.dLast = run.dCur; run.dShow = 1.4; if (run.dDur > 0.6) run.pfT = 0.35; }
      run.dGap = (run.dGap || 0) + dt;
      if (run.pfT > 0) {
        run.pfT -= dt;
        const ta = tr.a[clamp(car.fi | 0, 0, tr.n - 1)];
        if (!car.on || car.air || (Math.abs(car.steer) > 0.12 && run._dDir && sign(car.steer) === -run._dDir)) run.pfT = 0;
        else if (Math.abs(car.beta || 0) < 8 * Math.PI / 180 && Math.abs(angDiff(car.a, ta)) < 13 * Math.PI / 180) {
          run.pfT = 0; const bonus = run.dLast * 0.5;
          run.dPts = (run.dPts || 0) + bonus; run.dLast += bonus; run.dShow = 1.4;
          run.dCombo = Math.min(9, (run.dCombo || 1) + 1); run.pfN = (run.pfN || 0) + 1;
          car._boost = 0.4;
          if (fx && fx.perfect) fx.perfect(run, bonus);
        }
      }
    }
  }
  // rescue & free-roam soft map boundary
  if (run.end && run.state === 'run' && (car.sink > 0.55 || car.edge > 330)) endCrash(run, fx, car.sink > 0.55 ? 'water' : 'lost');
  else if (car.sink > 0.55) { if (fx) fx.msg(run.W.free ? 'Recovered' : 'Recovered +3s'); resetCar(run, run.W.free ? 0 : 3); }
  else if (run.W.free) {
    const b = run.W.freeBounds;
    if (b) {
      let hit = false;
      if (car.x < b[0]) { car.x = b[0]; if (car.vx < 0) car.vx = -car.vx * 0.4; hit = true; }
      else if (car.x > b[2]) { car.x = b[2]; if (car.vx > 0) car.vx = -car.vx * 0.4; hit = true; }
      if (car.y < b[1]) { car.y = b[1]; if (car.vy < 0) car.vy = -car.vy * 0.4; hit = true; }
      else if (car.y > b[3]) { car.y = b[3]; if (car.vy > 0) car.vy = -car.vy * 0.4; hit = true; }
      if (hit && fx && !(car._edgeMsgT > 0)) { car._edgeMsgT = 2.5; fx.msg(LANG === 'pt' ? 'Fim do mapa' : 'Edge of map'); }
    }
    if (car._edgeMsgT > 0) car._edgeMsgT -= dt;
  }
  else if (car.edge > 330) { if (fx) fx.msg('Recovered +2s'); resetCar(run, 2); }
}

// ---------- robot driver ----------
const _bp = { x: 0, y: 0, a: 0 };
// a full-lock press from a key or button is softened at speed, so a tap is a small correction. Nothing steers for the player.
function softenSteer(run, inp) {
  if (Math.abs(inp.steer) === 1 && run.state === 'run') inp.steer *= 1 - 0.3 * clamp(run.car.speed / 260, 0, 1);
}
// tyres give up some of their bite at speed, so a fast corner makes the car run wide and slide
const BOTP = { look: 0.42, head: 0.5, gain: 4 }; // v11: in a slide it aims by where the car is going as much as by the nose // the robot driver: how far ahead it looks, and how much of the grip it dares use
function botDrive(run, skill, out) {
  const car = run.car, tr = run.W.track, sp = car.spec;
  skill = skill || 1;
  const v = car.speed;
  const lag = run.botLag || 0; // a driver who reacts late has to look further ahead and steer more gently
  const look = 20 + v * (BOTP.look + lag);
  // aim a little to the inside of what is coming
  const li = clamp(Math.round(car.fi + (look + 40) / STEP), 0, tr.n - 1);
  const kin = tr.k[li], hwid = tr.w[li];
  trackPoint(tr, car.fi + look / STEP, clamp(kin * 2600, -1, 1) * (hwid - 13) * 0.55, _bp);
  // steer by where the car is going, not where it points: in a drift the two differ
  const head = v > 40 && car.vf > 0 ? car.a + clamp(Math.atan2(car.vl, car.vf), -0.5, 0.5) * BOTP.head : car.a;
  const err = angDiff(Math.atan2(_bp.y - car.y, _bp.x - car.x), head);
  out.steer = clamp(err * BOTP.gain / (1 + lag * 6), -1, 1);
  // speed plan
  let allow = 1e9;
  const B = DRIFTP.brake * 0.9, i0 = Math.floor(car.fi);
  const wet = run.wet;
  for (let j = 0; j < 150; j++) {
    const i = i0 + j; if (i >= tr.n - 1) break;
    let k = 0; for (let m = -2; m <= 2; m++) k += Math.abs(tr.k[clamp(i + m, 0, tr.n - 1)]); k /= 5;
    const su = SURFS[tr.surf[i]];
    let lat = su.lat * (su.dust ? sp.loose : 1); if (wet && su.id === 0) lat *= 0.84;
    let vc = k > 0.0006 ? driftCornerV(sp, su, k, 0.97 * skill, wet) : 1e9;
    { const ka = tr.k[clamp(i - 7, 0, tr.n - 1)], kb = tr.k[clamp(i + 7, 0, tr.n - 1)]; if (ka * kb < 0 && Math.min(Math.abs(ka), Math.abs(kb)) > 1 / 260) vc *= 0.87; } // a flick from one side to the other needs room for the car to swing
    for (const m of tr.marks) if ((m.t === 'ford') && Math.abs(i - m.i) < 6) vc = Math.min(vc, 150);
    const d = Math.max(0, j * STEP - v * lag);
    const va = Math.sqrt(vc * vc + 2 * B * Math.min(1, lat + 0.25) * 0.82 * Math.max(0, d - v * 0.12));
    if (va < allow) allow = va;
  }
  if (run.state === 'done') allow = 0;
  out.thr = v < allow ? 1 : 0;
  out.brk = v > allow + 8 ? 1 : 0;
  out.hb = false;
  if (Math.abs(err) > 0.9 && v > 60) { out.thr = 0.3; }
  // stuck: back up
  car._stuck = (v < 6 && (run.state === 'run' || run.state === 'free')) ? (car._stuck || 0) + DT : 0;
  if (car._stuck > 1.2) { car._rev = 0.9; car._stuck = 0; car._revT = 0; }
  if (car._rev > 0) { car._rev -= DT; out.thr = 0; out.brk = 1; out.steer = -out.steer; }
  return out;
}
// ---------- one-touch driving ----------
// Nobody steers for the player. Let go and the car runs flat out in a straight line, wherever it is pointing.
// Touch and hold anywhere: the tail swings out and the car slides round towards the road ahead for as long as the
// finger stays down, scrubbing speed as it goes. Hold too long and it turns too far; let go too early and it runs wide.
// ---------- side steering: thumb on the left half turns left, right half turns right, both thumbs brake ----------
// The wheel does not snap: it winds on while the thumb is held and unwinds when it lifts, and gives less lock at speed,
// so holding gives a smooth, even arc and short taps give small corrections. The car accelerates by itself.
const SIDEP = { wind: 15, back: 28, flip: 16, hiCut: 0.12 };
// v11: nose stuck against a wall or a building for ~0.4 s: the car backs off by itself for a moment, swinging its tail
// round towards the road, then drives on (botDrive does the backing while car._rev runs)
function bumpReverse(run) {
  const car = run.car;
  if ((run.state === 'run' || run.state === 'free') && !car.air && car.speed < 12 && car._contact > 0 && !(car._rev > 0)) car._blk = (car._blk || 0) + DT;
  else if (!(car._contact > 0) || car.speed >= 12) car._blk = 0;
  if (car._blk > 0.4) { car._blk = 0; car._rev = 0.8; car._stuck = 0; car._revDir = 0; car._revT = 0; }
}
// v12: backing off a wall with the thumb lifted. The old back-off swung the nose a fixed way for 0.8 s at up to 80 u/s,
// so a car parked nose-first on a parapet backed, drove straight back into it and backed again, turning further each
// time. Now it backs slowly and steers the nose round to the road ahead, and keeps backing (up to ~2.2 s) until it
// points within ~17 deg of it, so letting go always ends with the car facing the road.
function backOffSteer(run, out, d) {
  const car = run.car, tr = run.W.track;
  const diff = angDiff(car.a, tr.a[clamp(Math.round(car.fi) + 6, 0, tr.n - 1)]);
  car._revT = (car._revT || 0) + DT;
  if (d) { out.steer = -d; return; }
  out.steer = clamp(diff * 2.5, -1, 1); // in reverse a positive wheel turns the nose the negative way
  if (Math.abs(diff) > 0.3 && car._revT < 2.2) car._rev = Math.max(car._rev, 2 * DT);
  if (car.vf < -32) out.brk = 0;
}
function sideDrive(run, L, R, out) {
  const car = run.car;
  out.drift = false; out.hb = false; out.brk = 0;
  bumpReverse(run);
  if (car._rev > 0 || run.state === 'done') {
    botDrive(run, 1, out); out.hb = false;
    // backing off a wall: swing the nose to the side the thumb holds, or to the road, and always by a good amount
    if (car._rev > 0) backOffSteer(run, out, (R ? 1 : 0) - (L ? 1 : 0));
    return out;
  }
  if (run.state === 'count') { out.thr = L || R ? 1 : 0; out.steer = 0; run._sw = 0; return out; }
  let dir = (R ? 1 : 0) - (L ? 1 : 0); out.thr = 1;
  run._sw = run._sw || 0;
  const both = L && R; // both thumbs brake, and the wheel stays where it was while moving forward so you can brake into a hairpin
  const brk = both || !!out.brake;
  if (brk) { out.brk = 1; out.thr = 0; if (both) dir = 0; }
  const holdWheel = both && car.vf >= 1;
  const rate = (holdWheel ? 0 : dir === 0 ? SIDEP.back : (run._sw && sign(run._sw) !== dir ? SIDEP.flip * ((Save.d.set.stab | 0) === 3 ? 1.4 : 1) : SIDEP.wind)) * (Save.d.set.sw || 1);
  // wind on gently at first, then faster: a light touch is a nudge, a held thumb is full lock
  const ramp = dir === 0 ? 1 : 0.8 + Math.abs(run._sw);
  run._sw += clamp(dir - run._sw, -rate * ramp * DT, rate * ramp * DT);
  const lim = 1 - SIDEP.hiCut * smooth(clamp((car.speed - 70) / 190, 0, 1));
  out.steer = run._sw * lim; out.direct = true;
  run._holdT = dir ? (run._holdT || 0) + DT : 0; run._holdDir = dir;
  return out;
}
// ---------- tilt steering: the phone is the wheel; any touch brakes ----------
function tiltDrive(run, tilt, brake, out) {
  const car = run.car;
  out.drift = false; out.hb = false; out.brk = 0;
  bumpReverse(run);
  if (car._rev > 0 || run.state === 'done') { botDrive(run, 1, out); out.hb = false; if (car._rev > 0) backOffSteer(run, out, 0); return out; }
  if (run.state === 'count') { out.thr = brake ? 1 : 0; out.steer = 0; run._tl = 0; return out; }
  out.thr = brake ? 0 : 1; out.brk = brake ? 1 : 0;
  run._tl = (run._tl || 0) + (tilt - (run._tl || 0)) * Math.min(1, 14 * DT); // a little smoothing for shaky hands
  const lim = 1 - SIDEP.hiCut * smooth(clamp((car.speed - 70) / 190, 0, 1));
  out.steer = run._tl * lim; out.direct = true;
  run._holdT = Math.abs(tilt) > 0.2 ? (run._holdT || 0) + DT : 0; run._holdDir = sign(tilt);
  return out;
}
// ---------- driving profile ----------
// v11: Easy, Normal and Pro all drive the same drift model. The profile only sets how fast the car straightens when you
// let go (kRel 10 / 8 / 6) and whether a slide pushed far past the limit spins the car (Pro). Nothing steers for you.
function assistDrive(run, out, lvl) { out.prof = DP_PROF[lvl | 0] || DP_PROF[2]; return out; }
// Corner help: the car accelerates by itself, so before a tight corner it lifts and brakes gently to a speed
// the corner can take. The player still steers. 2 = strong (Easy), 1 = light (lifts only for hairpins), 0 = off.
function cornerAllow(run, marg) {
  const car = run.car, tr = run.W.track, sp = car.spec, v = car.speed, i0 = Math.floor(car.fi); let allow = 1e9;
  for (let j = 0; j < 120; j++) { const i = i0 + j; if (i >= tr.n - 1) break;
    let k = 0; for (let m = -2; m <= 2; m++) k += Math.abs(tr.k[clamp(i + m, 0, tr.n - 1)]); k /= 5; if (k < 0.0006) continue;
    const su = SURFS[tr.surf[i]], lat = su.lat * (su.dust ? sp.loose : 1), vc = driftCornerV(sp, su, k, marg, run.wet);
    const d = Math.max(0, j * STEP - v * 0.3), va = Math.sqrt(vc * vc + 2 * 110 * Math.min(1, lat + 0.25) * d); if (va < allow) allow = va; }
  return allow;
}
function cornerAssist(run, out, lvl) {
  const car = run.car; if (!lvl || car.air || car._rev > 0 || out.brk || (run.state !== 'run' && run.state !== 'free')) return out;
  const tr = run.W.track;
  if (Math.abs(angDiff(car.a, tr.a[clamp(car.fi | 0, 0, tr.n - 1)])) >= 1.2) { run._cAs = 0; return out; }
  const allow = cornerAllow(run, lvl === 2 ? 0.95 : 0.9), v = car.speed;
  if (lvl === 1 && allow > 105 * spdK() / SPD_BASE) return out; // light: only the really tight ones
  if (v > allow) { out.thr = Math.min(out.thr, clamp(1 - (v - allow) / 10, 0, 1)); run._cAs = 1; } else run._cAs = 0;
  const inHairpin = car.hairT > 0.1 || hairpinT(tr, car.fi, 1) > 0.1 || hairpinT(tr, car.fi, -1) > 0.1;
  if (lvl === 2 && !inHairpin && v > allow + 10 && Math.abs(out.steer) < 0.55) out.brk = Math.min(0.7, (v - allow - 10) / 35);
  return out;
}
const DRIFT_GAP = 2.5; // seconds between slides before the combo resets
// x1 in the middle of the road up to x5 with the car's centre in the outer 15% of the road
function edgeMult(car) { const h = car.half || 0; if (h < 8) return 1; return 1 + Math.floor(clamp((Math.abs(car.d || 0) / h - 0.4) / 0.45, 0, 1) * 4 + 1e-6); }
function driftK(car) {
  const vf = Math.abs(car.vf || 0); if (vf < 20) return 0;
  return clamp((Math.abs(Math.atan2(car.vl || 0, vf)) - 0.06) / 0.3, 0, 1.4);
}
function botTime(stage, carId, skill) {
  const W = buildWorld(stage), run = makeRun(W, carId, 0), inp = { steer: 0, thr: 0, brk: 0, hb: false };
  let n = 0;
  while (run.state !== 'done' && n < 120 * 400) { botDrive(run, skill, inp); stepRun(run, inp, null); n++; if (run.car.speed < 3 && run.state === 'run' && n % 1200 === 0 && run.car._lastFi === Math.round(run.car.fi)) resetCar(run, 0); if (n % 1200 === 0) run.car._lastFi = Math.round(run.car.fi); }
  return { t: run.finishT, hits: run.hits, resets: run.resets, done: run.state === 'done', top: run.topSpeed };
}

// ghost packing
function packGhost(rec) {
  if (!rec || rec.length < 3) return '';
  const n = rec.length - (rec.length % 3);
  const a = new Int16Array(n);
  let px = rec[0], py = rec[1], pa = rec[2];
  a[0] = 0; a[1] = 0; a[2] = 0;
  for (let i = 3; i < n; i += 3) {
    const dx = rec[i] - px, dy = rec[i + 1] - py;
    const da = Math.round(angDiff(rec[i + 2] / 100, pa / 100) * 100);
    a[i] = clamp(dx, -32767, 32767);
    a[i + 1] = clamp(dy, -32767, 32767);
    a[i + 2] = clamp(da, -32767, 32767);
    px += a[i]; py += a[i + 1]; pa += a[i + 2];
  }
  // first sample is absolute and may not fit in 16 bits: store it apart
  const u8 = new Uint8Array(a.buffer); let s = '';
  for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
  return rec[0] + ',' + rec[1] + ',' + rec[2] + '|' + btoa(s);
}
function unpackGhost(str) {
  try {
    if (typeof str !== 'string' || !str.includes('|')) return null;
    const [head, b] = str.split('|'), h = head.split(',').map(Number);
    if (h.length < 3 || !Number.isFinite(h[0]) || !Number.isFinite(h[1]) || !Number.isFinite(h[2])) return null;
    const s = atob(b);
    if (s.length < 6 || (s.length % 6) !== 0) return null;
    const u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
    const a = new Int16Array(u8.buffer);
    if (a.length < 3) return null;
    const out = new Array(a.length);
    let px = h[0], py = h[1], pa = h[2];
    out[0] = px; out[1] = py; out[2] = pa;
    for (let i = 3; i < a.length; i += 3) { px += a[i]; py += a[i + 1]; pa += a[i + 2]; out[i] = px; out[i + 1] = py; out[i + 2] = pa; }
    return out;
  } catch (e) { return null; }
}
