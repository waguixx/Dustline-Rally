'use strict';
// challenges on the free-roam map (Vale do Sol): drift gates with combos, jumps, hidden flags with hot/cold compass, speed radar, and tiered rachas
const FF_FLAGS = [[120, -1, 38], [300, 1, 92], [470, -1, 130], [660, 1, 46], [770, -1, 145], [905, 1, 88], [1100, -1, 52], [1250, 1, 118], [1450, -1, 155], [1655, 1, 64], [1850, -1, 105], [1990, 1, 56]];
const FF_GATES = [212, 406, 553, 746, 880, 1027, 1220, 1414, 1561, 1754, 1888, 2034];
const FF_RADAR = 1150, FF_RACHA = [600, 2070];
const FF_RACHA_TIERS = [
  { pay: 250, fee: 80, skill: 0.84, cars: null },
  { pay: 450, fee: 120, skill: 0.92, cars: ['gaivota', 'opalao', 'sertanejo', 'bugre'] },
  { pay: 750, fee: 160, skill: 1.0, cars: ['opalao', 'rebelde', 'onca'] },
];
const FF = { W: null, flags: [], totalFlags: 12, gatesList: FF_GATES, radarFi: FF_RADAR, racha: FF_RACHA, dk: 0, airT: 0, msgT: 0, prevFi: 0, gates: 0, gateCombo: 0, gateComboT: 0, gateCd: {}, rc: null, cool: 0, pingT: 0, hudKey: '' };
function ffSave() {
  const d = Save.d; d.free = d.free || {}; d.free.flags = d.free.flags || {};
  return d.free;
}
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
  const fs = ffSave(), got = fs.flags;
  // people on the village pavements
  for (const z of tr.zones || []) if (z.t === 'village' || z.kind === 'village' || z.village) { const i0 = z.i0 != null ? z.i0 : z.i, i1 = z.i1 != null ? z.i1 : i0 + 80; for (let i = i0 + 4; i < i1 - 4; i += 7) if (rnd() < 0.75) { const sd = rnd() < 0.5 ? -1 : 1; at(i, sd * (hw(i) + 5 + rnd() * 5)); if (person) person(P.x, P.y, P.a + (rnd() < 0.5 ? 0 : Math.PI)); } }
  FF.totalFlags = FF_FLAGS.length;
  FF.gatesList = FF_GATES;
  FF.radarFi = FF_RADAR;
  FF.racha = FF_RACHA;
  FF_FLAGS.forEach((f, k) => { if (got[k]) return; at(f[0], f[1] * (hw(f[0]) + f[2])); const i = add('bandeirinha', P.x, P.y, P.a + 0.4 * f[1], { force: 1, col: 0 }); FF.flags.push({ k, i, x: P.x, y: P.y }); });
  for (const g of FF_GATES) for (const sd of [-1, 1]) { at(g, sd * (hw(g) + 3)); add('poste_portao', P.x, P.y, P.a, { force: 1, col: 0 }); }
  at(FF_RADAR, hw(FF_RADAR) + 9); add('radar_br', P.x, P.y, P.a + Math.PI / 2, { force: 1 });
  at(FF_RACHA[0] - 30, -(hw(FF_RACHA[0]) + 30)); FF.rpark = { x: P.x, y: P.y, a: P.a };
}
const ffL = (pt, en) => LANG === 'pt' ? pt : en;
function ffPay(n) { if (n > 0 && Save.d.car === 'kombosa') n = Math.round(n * 1.3); Save.d.credits = Math.max(0, Save.d.credits + n); Save.store(); return n; }
function ffMsg(t, sub) { const e = document.getElementById('h-fmsg'); if (!e) return; e.innerHTML = t + (sub ? '<small>' + sub + '</small>' : ''); e.classList.add('on'); FF.msgT = 2.6; }
const _ffp = { x: 0, y: 0, a: 0 };
function ffLat(tr, car) { trackPoint(tr, car.fi, 0, _ffp); return (car.x - _ffp.x) * -Math.sin(_ffp.a) + (car.y - _ffp.y) * Math.cos(_ffp.a); }
function ffKmh(car) { return Math.round(kmhOf(car.speed) * (Save.d.set.mph ? 0.621 : 1)); }
function ffCross(a, b, g) { return b - a > 0 && b - a < 6 && a < g && b >= g; }
const FF_ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
function freeStep(run, dt) {
  const W = run.W, tr = W.track, car = run.car, fs = ffSave();
  if (FF.W !== W) { FF.W = W; FF.prevFi = car.fi; FF.dk = 0; FF.gates = 0; FF.gateCombo = 0; FF.gateComboT = 0; FF.gateCd = {}; FF.rc = null; FF.cool = 0; FF.air = false; FF.pingT = 0; FF.hudKey = ''; G.ghost = null; }
  const fi = car.fi, pf = FF.prevFi; FF.prevFi = fi;
  FF.dk = Math.max(FF.dk * Math.exp(-dt * 2.5), driftK(car));
  if (FF.gateComboT > 0) { FF.gateComboT -= dt; if (FF.gateComboT <= 0) FF.gateCombo = 0; }
  if (FF.msgT > 0) { FF.msgT -= dt; if (FF.msgT <= 0) { const e = document.getElementById('h-fmsg'); if (e) e.classList.remove('on'); } }
  // flags + hot/cold proximity compass
  let nearD = 1e9, nearF = null;
  for (let j = FF.flags.length - 1; j >= 0; j--) {
    const f = FF.flags[j], d = Math.hypot(car.x - f.x, car.y - f.y);
    if (d < 18) {
      W.ofl[f.i] |= OB_GONE; fs.flags[f.k] = 1; FF.flags.splice(j, 1); const n = Object.keys(fs.flags).length;
      if (n >= FF.totalFlags) { const got = ffPay(40 + 300); ffMsg(ffL('Todas as bandeirinhas!', 'Every flag found!'), '+' + got + ' CR'); }
      else { const got = ffPay(40); ffMsg(ffL('Bandeirinha ', 'Flag ') + n + '/' + FF.totalFlags, '+' + got + ' CR'); }
      Audio2.buy && Audio2.buy();
    } else if (d < nearD) { nearD = d; nearF = f; }
  }
  let compTxt = '';
  if (nearF) {
    const scrAng = Math.atan2(nearF.y - car.y, nearF.x - car.x) + (cam.phi || 0) + Math.PI / 2;
    const ai = ((Math.round(scrAng / (TAU / 8)) % 8) + 8) % 8;
    const distM = Math.max(1, Math.round(nearD / 7.5));
    const temp = nearD < 65 ? ffL('FOGO!', 'HOT!!') : nearD < 150 ? ffL('Quente', 'Hot') : nearD < 290 ? ffL('Morno', 'Warm') : ffL('Frio', 'Cold');
    compTxt = '🚩 ' + FF_ARROWS[ai] + ' ' + distM + 'm · ' + temp;
    if (nearD < 250) {
      FF.pingT -= dt;
      if (FF.pingT <= 0) {
        const prox = clamp(1 - nearD / 250, 0, 1);
        FF.pingT = lerp(1.5, 0.26, prox);
        if (Audio2.ping) Audio2.ping(prox);
      }
    } else FF.pingT = 0.4;
  }
  // drift gates with combo multiplier
  for (const g of FF.gatesList) if (ffCross(pf, fi, g)) {
    if (Math.abs(ffLat(tr, car)) < tr.w[g] + 6) {
      if (FF.dk > 0.45) {
        if (G.time >= (FF.gateCd[g] || 0)) {
          FF.gateCd[g] = G.time + 12; FF.gates++;
          FF.gateCombo = FF.gateComboT > 0 ? Math.min(5, FF.gateCombo + 1) : 1;
          FF.gateComboT = 22;
          const got = ffPay(10 * FF.gateCombo); dailyHit('gate');
          ffMsg(ffL('Portão de derrapagem', 'Drift gate') + (FF.gateCombo > 1 ? ' x' + FF.gateCombo + '!' : '!'), '+' + got + ' CR');
          Audio2.chime && Audio2.chime();
        }
      } else if ((FF.fails = (FF.fails || 0) + 1) <= 2) ffMsg(ffL('Portão: passe derrapando!', 'Gate: go through sideways!'));
    }
  }
  // jumps: a mark out of 10 on landing
  if (car.air && !FF.air) { FF.air = true; FF.airT = 0; FF.ax = car.x; FF.ay = car.y; }
  if (FF.air) FF.airT += dt;
  if (!car.air && FF.air) { FF.air = false; const t = FF.airT;
    if (t > 0.3) { const slip = Math.abs(Math.atan2(car.vl || 0, Math.max(1, Math.abs(car.vf || 0)))); let nota = clamp(t * 9, 0, 9) + (slip < 0.15 ? 1 : 0) - (car.hitT > 0 ? 3 : 0); nota = clamp(Math.round(nota * 10) / 10, 0, 10);
      if (nota >= 6) dailyHit('jump');
      const best = fs.jump || 0, pay = Math.round(nota * 2) + (nota > best ? 15 : 0); if (nota > best) fs.jump = nota; const got = ffPay(pay);
      ffMsg(ffL('Salto: nota ', 'Jump: ') + nota.toFixed(1).replace('.', LANG === 'pt' ? ',' : '.') + (nota > best ? ffL(' (recorde!)', ' (best!)') : ''), '+' + got + ' CR'); } }
  // speed radar (beach radar on Vale do Sol)
  if (ffCross(pf, fi, FF.radarFi) && car.on) {
    const k = Math.round(kmhOf(car.speed)), best = fs.radar || 0; if (k >= 110) dailyHit('radar');
    const u = Save.d.set.mph ? ' mph' : ' km/h', lbl = ffL('Radar da praia: ', 'Beach radar: ');
    if (k > best) { fs.radar = k; const pay = best ? 20 : 10, got = ffPay(pay); ffMsg(lbl + ffKmh(car) + u, ffL('Recorde! +', 'Record! +') + got + ' CR'); }
    else { ffMsg(lbl + ffKmh(car) + u, ffL('Recorde: ', 'Record: ') + Math.round(best * (Save.d.set.mph ? 0.621 : 1)) + u); }
  }
  rachaStep(run, dt, pf, fi, fs);
  trafficStep(run, dt);
  FF.achT = (FF.achT || 0) + dt; if (FF.achT > 2) { FF.achT = 0; achCheck(false); }
  // hud chips
  const n = Object.keys(fs.flags).length, rLv = (fs.rachaLv || 0) + 1;
  const key = n + '|' + FF.gates + '|' + FF.gateCombo + '|' + (fs.radar || 0) + '|' + rLv + '|' + compTxt + '|' + (Save.d.set.mph ? 1 : 0) + LANG;
  if (key !== FF.hudKey) {
    FF.hudKey = key;
    const e = document.getElementById('h-ff');
    if (e) e.innerHTML = '<span>' + ffL('Bandeirinhas ', 'Flags ') + n + '/' + FF.totalFlags + '</span>'
      + (compTxt ? '<span>' + compTxt + '</span>' : '')
      + '<span>' + ffL('Portões ', 'Gates ') + FF.gates + (FF.gateCombo > 1 ? ' (x' + FF.gateCombo + ')' : '') + '</span>'
      + (fs.radar ? '<span>' + ffL('Radar ', 'Radar ') + Math.round(fs.radar * (Save.d.set.mph ? 0.621 : 1)) + '</span>' : '');
  }
}
// ----- tiered racha: rival waits by the road and races you across the map (tiers 1 -> 3) -----
function rachaStep(run, dt, pf, fi, fs) {
  const car = run.car, tr = run.W.track, btn = document.getElementById('h-racha'), bar = document.getElementById('h-rbar');
  const r0 = FF.racha[0], r1 = FF.racha[1];
  let rc = FF.rc;
  if ((!rc || rc.st === 'invite') && !bar.hidden) bar.hidden = true;
  if (FF.cool > 0) FF.cool -= dt;
  if (!rc && FF.cool <= 0 && fi > r0 - 120 && fi < r0 - 40 && FF.rpark) {
    const tierIdx = clamp(fs.rachaLv || 0, 0, FF_RACHA_TIERS.length - 1), tier = FF_RACHA_TIERS[tierIdx];
    // the rival was picked and its car built and baked beforehand (loading screen, or the calm after the last racha)
    let nx = FF.next;
    if (!nx || nx.tierIdx !== tierIdx || nx.id === car.spec.id) nx = ffPickRival(car.spec.id, tierIdx);
    FF.next = null;
    const names = ['Tonhão', 'Biel', 'Cleitinho', 'Rafinha', 'Zé do Posto', 'Juninho'];
    rc = FF.rc = { st: 'invite', t: 0, tierIdx, tier, id: nx.id, paint: nx.paint, name: names[(Math.random() * names.length) | 0], r0, r1 };
    G.ghost = { x: FF.rpark.x, y: FF.rpark.y, a: FF.rpark.a, model: nx.model || carModel(nx.id, nx.paint), solid: true };
    btn.textContent = ffL('Aceitar racha Nv ', 'Accept race Lv ') + (tierIdx + 1); btn.hidden = false; btn.onclick = () => rachaGo(run);
    const goal = ffL('Até a igreja', 'To the church');
    ffMsg(rc.name + ffL(' chama pra um racha Nv ' + (tierIdx + 1) + '!', ' wants a Lv ' + (tierIdx + 1) + ' race!'),
      goal + ffL('. Ganhou: +' + tier.pay + ' CR. Perdeu: −' + tier.fee + ' CR.', '. Win: +' + tier.pay + ' CR. Lose: −' + tier.fee + ' CR.'));
    FF.msgT = 5;
  }
  if (!rc) return;
  rc.t += dt;
  if (rc.st === 'invite') { if (rc.t > 9 || fi > r0 + 60 || fi < r0 - 200) { btn.hidden = true; FF.next = { tierIdx: rc.tierIdx, id: rc.id, paint: rc.paint, model: G.ghost && G.ghost.model }; G.ghost = null; FF.rc = null; FF.cool = 30; } return; }
  if (rc.st === 'count') {
    for (const [c, s] of [[car, rc.ps], [rc.run.car, rc.rs]]) { c.x = s.x; c.y = s.y; c.a = s.a; c.vx = c.vy = c.w = c.vf = c.vl = c.speed = 0; c.fi = rc.r0; }
    if (rc.t >= 3) {
      rc.st = 'race'; rc.t = 0;
      rc.pp = rc.r0; rc.rp = rc.r0;
      rc.lastFi = rc.r0; rc.rLastFi = rc.r0;
      rc.cp1 = false; rc.cp2 = false;
      rc.cp1Fi = Math.round(lerp(rc.r0, rc.r1, 0.34));
      rc.cp2Fi = Math.round(lerp(rc.r0, rc.r1, 0.68));
      UI.count(0); Audio2.beep && Audio2.beep(0);
    } else {
      const n = Math.ceil(3 - rc.t);
      if (n !== rc.lastN) { rc.lastN = n; UI.count(n); if (Audio2.beep) Audio2.beep(n); else Audio2.click && Audio2.click(); }
    }
  } else if (rc.st === 'race' || rc.st === 'end') {
    const rr = rc.run; if ((rr.tick & 1) === 0 || rc.inp.steer == null) botDrive(rr, rc.skill, rc.inp); stepRun(rr, rc.inp, null);
    const LP = tr.finishI - tr.startI;
    let df = fi - rc.lastFi; if (df < -LP / 2) df += LP; else if (df > LP / 2) df -= LP;
    rc.pp += clamp(df, -2, 1.5); rc.lastFi = fi;
    let rdf = rr.car.fi - rc.rLastFi; if (rdf < -LP / 2) rdf += LP; else if (rdf > LP / 2) rdf -= LP;
    rc.rp += clamp(rdf, -2, 1.5); rc.rLastFi = rr.car.fi;
    if (!rc.cp1 && rc.pp >= rc.cp1Fi && Math.abs(fi - rc.cp1Fi) < 90) rc.cp1 = true;
    if (rc.cp1 && !rc.cp2 && rc.pp >= rc.cp2Fi && Math.abs(fi - rc.cp2Fi) < 90) rc.cp2 = true;
    // a gentle rubber band centred around the tier's base skill
    const gap = rc.rp - rc.pp, baseSk = rc.tier.skill;
    rc.skill = clamp(baseSk - gap * 0.0012, baseSk - 0.14, Math.min(1.06, baseSk + 0.09));
    G.ghost.x = rr.car.x; G.ghost.y = rr.car.y; G.ghost.a = rr.car.a;
    // the progress bar moves in steps of half a percent: writing a style 120 times a second makes the phone lay out the HUD each time
    const span = Math.max(1, rc.r1 - rc.r0), bR = Math.round(clamp((rc.rp - rc.r0) / span * 200, 0, 200)), bP = Math.round(clamp((rc.pp - rc.r0) / span * 200, 0, 200));
    if (bR !== rc.bR) { rc.bR = bR; bar.firstElementChild.style.left = bR / 2 + '%'; }
    if (bP !== rc.bP) { rc.bP = bP; bar.lastElementChild.style.left = bP / 2 + '%'; }
    if (rc.st === 'race') {
      if (rc.cp1 && rc.cp2 && rc.pp >= rc.r1) {
        rc.st = 'end'; rc.t = 0;
        Save.d.free.rachaW = (Save.d.free.rachaW || 0) + 1;
        if (typeof addCarStat === 'function') addCarStat(run.car.spec.id, 0, 0, 1);
        const promoted = (fs.rachaLv || 0) < FF_RACHA_TIERS.length - 1;
        if (promoted) fs.rachaLv = (fs.rachaLv || 0) + 1;
        const got = ffPay(rc.tier.pay); dailyHit('racha');
        ffMsg(ffL('Você ganhou o racha!', 'You won the race!'), '+' + got + ' CR' + (promoted ? ffL(' · Racha Nv ' + (fs.rachaLv + 1) + ' liberado!', ' · Lv ' + (fs.rachaLv + 1) + ' unlocked!') : ''));
        FF.msgT = 4; Audio2.buy && Audio2.buy();
      } else if (rc.rp >= rc.r1 || rc.t > 150) {
        rc.st = 'end'; rc.t = 0; const fee = Math.min(rc.tier.fee, Save.d.credits); ffPay(-fee);
        ffMsg(rc.name + ffL(' chegou primeiro.', ' got there first.'), ffL('Você paga a gasolina: −', 'You pay for the fuel: −') + fee + ' CR'); FF.msgT = 4;
      }
    } else if (rc.t > 3.5) { G.ghost = null; FF.rc = null; FF.cool = 25; bar.hidden = true; ffPrepNext(car.spec.id); }
  }
}
// pick the next racha rival and get its car ready: built now, baked a little per frame (or right away while loading)
function ffPickRival(playerId, tierIdx) {
  if (tierIdx == null) { const fs = ffSave(); tierIdx = clamp(fs.rachaLv || 0, 0, FF_RACHA_TIERS.length - 1); }
  const tier = FF_RACHA_TIERS[tierIdx];
  const basePool = tier.cars ? CARS.filter(c => tier.cars.includes(c.id)) : CARS;
  const pool = basePool.filter(c => c.id !== playerId), from = pool.length ? pool : CARS;
  const sp = from[(Math.random() * from.length) | 0];
  return { tierIdx, id: sp.id, paint: (Math.random() * sp.paints.length) | 0, model: null };
}
function ffPrepNext(playerId, now) {
  const nx = FF.next = ffPickRival(playerId);
  nx.model = carModel(nx.id, nx.paint);
  const sc = nx.model.hd ? (nx.model.trackScale || 0.5) : 1;
  if (now) bakeModel(nx.model, 48, sc); else bakeModelAsync(nx.model, 48, sc);
}
// while the open map loads: the traffic cars and the first racha rival are built and baked, so none of it happens mid-drive
function freePrewarm(playerId) {
  for (let k = 0; k < TRAFFIC.length; k++) { const id = TRAFFIC[k][0], sp = CAR_BY_ID[id]; const m = carModel(id, (k * 3 + 1) % sp.paints.length); bakeModel(m, 48, m.hd ? 0.5 : 1); }
  ffPrepNext(playerId, true);
}
const TRAFFIC = [['besouro', 400], ['kombosa', 1050], ['quadrado', 1650], ['opalao', 820]];
function trafficStep(run, dt) {
  const W = run.W, car = run.car;
  if (!FF.traffic) { FF.traffic = []; FF._trNext = 0; G.extra = []; }
  if (FF._trNext < TRAFFIC.length && (run.tick % 4 === 0)) {
    const k = FF._trNext++, [id, fi] = TRAFFIC[k];
    const sp = CAR_BY_ID[id], r = makeRun(W, id, (k * 3 + 1) % sp.paints.length, 'free', { stock: true });
    r.car.model = carModel(id, (k * 3 + 1) % sp.paints.length);
    bakeModelAsync(r.car.model, 48, r.car.model.hd ? 0.5 : 1); // already baked while loading; otherwise a bit per frame
    placeCar(W, r.car, Math.min(fi, W.track.finishI - 20));
    FF.traffic.push({ r, inp: {}, cap: 95 + k * 12 });
    G.extra = FF.traffic.map(t => ({ x: t.r.car.x, y: t.r.car.y, a: t.r.car.a, model: t.r.car.model }));
  }
  FF.traffic.forEach((t, k) => {
    const c = t.r.car;
    if (((run.tick + k) % 6) === 0 || t.inp.steer == null) botDrive(t.r, 0.55, t.inp);
    if (c.speed > t.cap) { t.inp.thr = 0; t.inp.brk = c.speed > t.cap + 25 ? 0.4 : 0; }
    // give way: a car close ahead of it on the road makes it ease off
    const dx = car.x - c.x, dy = car.y - c.y, d = Math.hypot(dx, dy);
    if (d < 60 && (dx * Math.cos(c.a) + dy * Math.sin(c.a)) > 0) { t.inp.thr = 0; t.inp.brk = 0.5; }
    stepRun(t.r, t.inp, null);
    if (!car.air && !c.air) {
      const dx2 = car.x - c.x, dy2 = car.y - c.y, d2 = Math.hypot(dx2, dy2);
      if (d2 < 14 && d2 > 0.01) {
        const nx = dx2 / d2, ny = dy2 / d2, push = (14 - d2) * 0.5;
        car.x += nx * push; car.y += ny * push; c.x -= nx * push; c.y -= ny * push;
        const rvn = (car.vx - c.vx) * nx + (car.vy - c.vy) * ny;
        if (rvn < 0) {
          const j = -(1 + 0.25) * rvn * 0.5;
          car.vx += j * nx; car.vy += j * ny; c.vx -= j * nx; c.vy -= j * ny;
          if (!t.hitT || t.hitT <= 0) {
            if (-rvn > 35) { run.hits++; cam.shake = Math.min(1, cam.shake + Math.min(0.45, -rvn / 280)); Audio2.crash && Audio2.crash(Math.min(0.7, -rvn / 180)); }
            else Audio2.crash && Audio2.crash(0.25);
            t.hitT = 0.6;
          }
        }
      }
    }
    if (t.hitT > 0) t.hitT -= dt;
    const g = G.extra[k]; g.x = c.x; g.y = c.y; g.a = c.a;
  });
}
function rachaGo(run) {
  const rc = FF.rc, tr = run.W.track, btn = document.getElementById('h-racha'); if (!rc || rc.st !== 'invite') return;
  btn.hidden = true; Audio2.click && Audio2.click();
  const P = { x: 0, y: 0, a: 0 }, half = Math.min(9, tr.w[rc.r0] * 0.4);
  trackPoint(tr, rc.r0, -half, P); rc.ps = { x: P.x, y: P.y, a: P.a };
  trackPoint(tr, rc.r0, half, P); rc.rs = { x: P.x, y: P.y, a: P.a };
  rc.run = makeRun(run.W, rc.id, rc.paint, 'free', { stock: true }); rc.run.car.model = carModel(rc.id, rc.paint); rc.inp = {}; rc.skill = rc.tier.skill;
  placeCar(run.W, run.car, rc.r0); placeCar(run.W, rc.run.car, rc.r0);
  run.car.x = rc.ps.x; run.car.y = rc.ps.y; run.car.a = rc.ps.a;
  rc.run.car.x = rc.rs.x; rc.run.car.y = rc.rs.y; rc.run.car.a = rc.rs.a;
  rc.st = 'count'; rc.t = 0; rc.lastN = -1;
  G.ghost.model = rc.run.car.model; G.ghost.x = rc.rs.x; G.ghost.y = rc.rs.y; G.ghost.a = rc.rs.a;
  FF.prevFi = rc.r0;
  document.getElementById('h-rbar').hidden = false;
}
function freeReset() { FF.W = null; FF.rc = null; FF.next = null; FF.fails = 0; FF.gateCombo = 0; FF.gateComboT = 0; FF.gateCd = {}; FF.air = false; FF.pingT = 0; G.ghost = null; G.ghostBot = null; FF.traffic = null; G.extra = null; for (const id of ['h-racha', 'h-rbar']) { const e = document.getElementById(id); if (e) e.hidden = true; } for (const id of ['h-ff', 'h-fmsg']) { const e = document.getElementById(id); if (e) { e.innerHTML = ''; e.classList.remove('on'); } } }
function stepGame(dt) {
  if (G.chunkBoost > 0) G.chunkBoost -= dt;
  if (G.run && G.run.end) { if (G.run.cpHit) endNext(G.run); else endPrebuild(G.run); if (G.run.end.tod) endTod(G.run.end, endDist(G.run) / 1000, dt); }
  const run = G.run;
  G.time += dt;
  G.acc += Math.min(dt, 0.1);
  const inp = G.input, car0 = run.car;
  // the physics runs in fixed steps; the picture shows a blend of the last two steps so it never stutters against the screen's own rhythm
  if (car0._lerp) { if (car0.x === car0._lx && car0.y === car0._ly) { car0.x = car0._rx; car0.y = car0._ry; car0.a = car0._ra; } car0._lerp = false; } // untouched since the last picture: put the true position back (a reset in between keeps its own)
  while (G.acc >= DT) {
    G.acc -= DT;
    car0._px = car0.x; car0._py = car0.y; car0._pa = car0.a;
    if (G.attract || G.auto) { botDrive(run, G.auto || 0.8, inp); inp.direct = false; inp.prof = null; inp.brake = false; } else if (hasUI) { UI.readInput(inp); if (inp.ctl === 'tilt') tiltDrive(run, inp.tilt, inp.tbrk, inp); else sideDrive(run, inp.L, inp.R, inp); assistDrive(run, inp, Save.d.set.stab == null ? 3 : Save.d.set.stab); cornerAssist(run, inp, Save.d.set.cassist == null ? 2 : Save.d.set.cassist | 0); }
    if (FF.rc && FF.rc.st === 'count') { inp.thr = 0; inp.brk = 0; inp.steer = 0; inp.hb = false; }
    if (G.attract && run.state === 'count') run.count = Math.min(run.count, 0.5);
    stepRun(run, inp, FX);
    if (G.ghostBot && run.state === 'run' && G.ghostBot.run.state === 'run') {
      const gb = G.ghostBot, gr = gb.run, gc = gr.car, tr = run.W.track;
      const expFi = lerp(tr.startI, tr.finishI, clamp(run.t / Math.max(1, gb.tgtT), 0, 1.05));
      const ahead = gc.fi - expFi;
      // scale the ghost's internal clock smoothly so it tracks expFi and crosses finishI right on tgtT
      const paceMul = clamp(1 - ahead * 0.032, 0.55, 1.85);
      gb.acc = (gb.acc || 0) + DT * paceMul;
      let steps = 0;
      while (gb.acc >= DT && steps < 3 && gr.state === 'run') {
        gb.acc -= DT; steps++;
        if ((gr.tick % 6) === 0 || gb.inp.steer == null) botDrive(gr, gb.skill, gb.inp);
        stepRun(gr, gb.inp, null);
      }
      if (G.ghost) { G.ghost.x = gc.x; G.ghost.y = gc.y; G.ghost.a = gc.a; }
    }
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
    const al = clamp(G.acc / DT, 0, 1), jump = Math.hypot(car0.x - car0._px, car0.y - car0._py) > 20;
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
  const dt = G.last ? clamp((now - G.last) / 1000, 0, 0.1) : 0.016; G.last = now;
  if (dt > 0) G.fps += (1 / Math.max(dt, 0.004) - G.fps) * 0.05;
  if (!G.W || !G.run) { if (hasUI) UI.hud(G, dt); return; }
  const rdt = G.state === 'paused' ? 0 : dt;
  if (G.state === 'race' || G.state === 'attract') stepGame(dt);
  else if (G.state === 'paused') { /* frozen frame */ }
  // a slow phone drops the shadow pass by itself
  if (G.state === 'race' && V.quality > 0) { G.slowT = G.fps < 38 ? (G.slowT || 0) + dt : 0; if (G.slowT > 4) { V.quality = 0; G.autoLow = true; G.slowT = 0; } }
  else if (G.state === 'race' && !G.dprCap && (window.devicePixelRatio || 1) > 1.3) { G.slowT2 = G.fps < 32 ? (G.slowT2 || 0) + dt : 0; if (G.slowT2 > 5) { G.dprCap = 1.25; window.dispatchEvent(new Event('resize')); } }
  renderFrame(G, rdt);
  if (hasUI) UI.hud(G, rdt);
  pumpBakes(performance.now() + 3);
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
