'use strict';
// ---------- saved progress and championship rules ----------
const SAVE_KEY = 'dustline.save.v1', GHOST_KEY = 'dustline.ghost.';
const MEDAL_NAMES = ['', 'Bronze', 'Silver', 'Gold', 'Platinum'];
const MEDAL_PAY = [0, 300, 700, 1200, 1200]; // Platinum is prestige-only (no credit inflation)
const RALLY_PAY = [3000, 2200, 1600, 1100, 800, 400, 200, 100];
const UNLOCK_POS = 5;
function defaultSave() {
  return {
    v: 1, credits: 0, owned: { besouro: 1 }, car: 'besouro', up: {}, paint: {}, best: {}, paidMedal: {}, paidRally: {}, seen: {}, scoreV: 3, brRally: 1, open: 0,
    cust: {}, custOwn: {}, free: { flags: {} }, inf: { best: 0, byCar: {}, hist: [] }, fuga: { best: 0, bestEvaded: 0, byCar: {}, hist: [] },
    dailyRun: { lastDay: '', day: '', bestT: 0, medal: 0, paid: 0, streak: 0, bestStreak: 0, car: '', par: 0 },
    login: { lastDay: '', dayNum: 0, claimedDay: '' }, carStats: {}, tag: 'BRA',
    noAds: 0, adBoost: { day: '', n: 0 },
    set: { lang: null, vol: 0.8, music: 1, notes: 1, cam: 'chase', camV: 3, auto: null, vib: 1, gfx: 1, mph: 0, ghost: 'medal', steer: 'buttons', assist: 1 },
    stats: { runs: 0, dist: 0, air: 0, hits: 0, time: 0 }, stamp: 0,
  };
}
const Save = {
  d: defaultSave(), ok: true, _localStamp: 0, _mirrorReady: false,
  load() {
    this._localStamp = 0;
    this._mirrorReady = !this.prefs();
    try {
      const s = localStorage.getItem(SAVE_KEY);
      if (s) {
        const o = JSON.parse(s);
        this._localStamp = (o && typeof o.stamp === 'number' && Number.isFinite(o.stamp)) ? o.stamp : 0;
        this.merge(o);
      }
    } catch (e) { this.ok = false; }
  },
  merge(o) {
    if (!o || o.v !== 1) return;
    const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
    const num = (x, def) => (typeof x === 'number' && Number.isFinite(x)) ? x : def;
    const d = defaultSave();
    for (const k in o) {
      if (k === 'set' || k === 'stats') { if (isObj(o[k])) Object.assign(d[k], o[k]); }
      else d[k] = o[k];
    }
    if (!(d.set.camV >= 3)) { d.set.camV = 3; d.set.cam = 'chase'; } // the steady view follows the road, so left and right on the screen stay the car's left and right
    for (const k of ['best', 'paidMedal', 'paidRally', 'seen', 'up', 'ach', 'cust', 'custOwn', 'free', 'prestige', 'carStats', 'login']) {
      if (!isObj(d[k])) d[k] = {};
    }
    d.tag = String(d.tag || 'BRA').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'BRA';
    if (!isObj(d.free.flags)) d.free.flags = {};
    // migrate legacy Serra da Neblina (br1) free-roam progress into Vale do Sol (br0)
    if (isObj(d.free.br1)) {
      const b1 = d.free.br1;
      if (num(b1.radar, 0) > num(d.free.radar, 0)) d.free.radar = num(b1.radar, 0);
      if (num(b1.jump, 0) > num(d.free.jump, 0)) d.free.jump = num(b1.jump, 0);
      if (num(b1.racha, 0) > num(d.free.racha, 0)) d.free.racha = num(b1.racha, 0);
      if (num(b1.rachaLv, 0) > num(d.free.rachaLv, 0)) d.free.rachaLv = num(b1.rachaLv, 0);
      if (isObj(b1.flags)) {
        const extra = Object.keys(b1.flags).filter(k => b1.flags[k]).length;
        let rem = extra;
        for (let k = 0; k < 12 && rem > 0; k++) {
          if (!d.free.flags[k]) { d.free.flags[k] = 1; rem--; }
        }
      }
      delete d.free.br1;
    }
    if (!isObj(d.inf)) d.inf = { best: 0, byCar: {}, hist: [] };
    d.inf.best = Math.max(0, num(d.inf.best, 0));
    if (!isObj(d.inf.byCar)) d.inf.byCar = {};
    if (!Array.isArray(d.inf.hist)) d.inf.hist = [];
    if (!isObj(d.fuga)) d.fuga = { best: 0, bestEvaded: 0, byCar: {}, hist: [] };
    d.fuga.best = Math.max(0, num(d.fuga.best, 0));
    d.fuga.bestEvaded = Math.max(0, Math.floor(num(d.fuga.bestEvaded, 0)));
    if (!isObj(d.fuga.byCar)) d.fuga.byCar = {};
    if (!Array.isArray(d.fuga.hist)) d.fuga.hist = [];
    if (!isObj(d.dailyRun)) d.dailyRun = { lastDay: '', day: '', bestT: 0, medal: 0, paid: 0, streak: 0, bestStreak: 0, car: '', par: 0 };
    d.dailyRun.streak = Math.max(0, Math.floor(num(d.dailyRun.streak, 0)));
    d.dailyRun.bestStreak = Math.max(d.dailyRun.streak, Math.floor(num(d.dailyRun.bestStreak, 0)));
    d.dailyRun.bestT = Math.max(0, num(d.dailyRun.bestT, 0));
    d.dailyRun.medal = Math.max(0, Math.floor(num(d.dailyRun.medal, 0)));
    d.dailyRun.paid = Math.max(0, Math.floor(num(d.dailyRun.paid, 0)));
    d.dailyRun.par = Math.max(0, num(d.dailyRun.par, 0));
    d.credits = Math.max(0, num(d.credits, 0));
    d.open = Math.max(0, Math.floor(num(d.open, 0)));
    d.stamp = Math.max(0, num(d.stamp, 0));
    for (const k of ['runs', 'dist', 'air', 'hits', 'time']) d.stats[k] = Math.max(0, num(d.stats[k], 0));
    { const own = { besouro: 1 }; if (isObj(d.owned)) for (const k in d.owned) own[OLD_CAR[k] || k] = 1; for (const k in own) if (!CAR_BY_ID[k]) delete own[k]; d.owned = own; }
    { const pt = {}; if (isObj(d.paint)) for (const k in d.paint) { const nk = OLD_CAR[k] || k; if (CAR_BY_ID[nk]) pt[nk] = d.paint[k] | 0; } d.paint = pt; }
    { const up = {}; for (const k in d.up) { const nk = OLD_CAR[k] || k; if (CAR_BY_ID[nk] && isObj(d.up[k])) { const cur = up[nk] || { e: 0, t: 0, s: 0 }, src = d.up[k]; up[nk] = { e: Math.max(cur.e, num(src.e, 0)), t: Math.max(cur.t, num(src.t, 0)), s: Math.max(cur.s, num(src.s, 0)) }; } } d.up = up; }
    { const cu = {}; for (const k in d.cust) { const nk = OLD_CAR[k] || k; if (CAR_BY_ID[nk] && isObj(d.cust[k])) cu[nk] = Object.assign({}, cu[nk] || {}, d.cust[k]); } d.cust = cu; }
    { const co = {}; for (const k in d.custOwn) { if (!d.custOwn[k]) continue; const i = k.indexOf(':'); if (i > 0) { const cid = k.slice(0, i), nk = OLD_CAR[cid] || cid; if (CAR_BY_ID[nk]) co[nk + k.slice(i)] = 1; } } for (const id in d.paint) { if (d.paint[id] > 0 && CAR_BY_ID[id]) co[id + ':paint:' + d.paint[id]] = 1; } d.custOwn = co; }
    // v11: the workshop customers and the ride height are gone. Old saves drop them; ride heights already paid for are refunded
    delete d.jobs; delete d.jobsDone; if (isObj(d.ach)) delete d.ach.jobs5;
    for (const id in d.cust) delete d.cust[id].ride;
    for (const k in d.custOwn) if (/:ride:/.test(k)) { if (!/:ride:0$/.test(k)) d.credits += 1000; delete d.custOwn[k]; }
    { const bc = {}; for (const k in d.inf.byCar) { const nk = OLD_CAR[k] || k, v = num(d.inf.byCar[k], 0); if (CAR_BY_ID[nk] && v > 0) bc[nk] = Math.max(bc[nk] || 0, v); } d.inf.byCar = bc; }
    d.inf.hist = d.inf.hist.filter(h => isObj(h) && Number.isFinite(h.m)).map(h => { const cid = OLD_CAR[h.car] || h.car; return Object.assign({}, h, { car: CAR_BY_ID[cid] ? cid : 'besouro' }); });
    for (const sid in d.best) { const b = d.best[sid]; if (!isObj(b) || !Number.isFinite(b.t) || b.t <= 0) { delete d.best[sid]; continue; } if (b.car && OLD_CAR[b.car]) b.car = OLD_CAR[b.car]; }
    d.car = OLD_CAR[d.car] || d.car; if (!CAR_BY_ID[d.car]) d.car = 'besouro'; // version 3 made the fixed view the default
    this.d = d;
    if (!o.brRally) { if (Object.keys(d.best || {}).length || d.open) d.open = (d.open || 0) + 1; d.brRally = 1; try { localStorage.setItem(SAVE_KEY, JSON.stringify(d)); } catch (e) { /* ignore */ } }
    if (!(o.scoreV >= 3)) { // version 9 changed the handling: old times no longer compare, so they are cleared. Open rallies, cars and credits stay.
      let open = d.open || 0;
      try { for (let ci = 1; ci < COUNTRIES.length && unlocked(ci); ci++) open = Math.max(open, ci); } catch (e) { /* keep what we have */ }
      d.open = open; d.best = {}; d.scoreV = 3;
      try { for (const s of STAGES) localStorage.removeItem(GHOST_KEY + s.id); localStorage.setItem(SAVE_KEY, JSON.stringify(d)); } catch (e) { /* ignore */ }
    }
  },
  store() {
    this.d.stamp = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.d)); this.ok = true; } catch (e) { this.ok = false; }
    this.mirror();
  },
  ghost(id) { try { const s = localStorage.getItem(GHOST_KEY + id); return s ? JSON.parse(s) : null; } catch (e) { return null; } },
  setGhost(id, g) { try { localStorage.setItem(GHOST_KEY + id, JSON.stringify(g)); } catch (e) { /* storage full or blocked: the ghost is a nicety */ } },
  // in the Android app the save is also kept in the app's own storage, which survives a cleared WebView cache
  prefs() { const C = window.Capacitor; return C && C.Plugins && C.Plugins.Preferences ? C.Plugins.Preferences : null; },
  mirror() {
    const P = this.prefs(); if (!P || !this._mirrorReady) return;
    clearTimeout(this._mt);
    this._mt = setTimeout(() => { this._mt = null; try { P.set({ key: SAVE_KEY, value: JSON.stringify(this.d) }).catch(() => {}); } catch (e) { /* no app storage */ } }, 400);
  },
  flushMirror() {
    const P = this.prefs(); if (!P || !this._mirrorReady) return;
    clearTimeout(this._mt); this._mt = null;
    try { P.set({ key: SAVE_KEY, value: JSON.stringify(this.d) }).catch(() => {}); } catch (e) { /* no app storage */ }
  },
  async initMirror(onPull) {
    const P = this.prefs(); if (!P) { this._mirrorReady = true; return; }
    try {
      const r = await P.get({ key: SAVE_KEY });
      const o = r && r.value ? JSON.parse(r.value) : null;
      const oStamp = (o && typeof o.stamp === 'number' && Number.isFinite(o.stamp)) ? o.stamp : 0;
      if (o && oStamp > (this._localStamp || 0)) {
        this.merge(o);
        this._localStamp = this.d.stamp || oStamp;
        try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.d)); } catch (e) { /* app copy is enough */ }
        if (onPull) onPull();
      }
      this._mirrorReady = true;
      if ((this.d.stamp || 0) > oStamp) this.flushMirror();
    } catch (e) { this._mirrorReady = true; /* no app storage */ }
  },
  reset() {
    const set = this.d.set;
    try { for (const s of STAGES) localStorage.removeItem(GHOST_KEY + s.id); } catch (e) { /* ignore */ }
    this.d = defaultSave(); this.d.set = set; this.store(); this._localStamp = this.d.stamp; this.flushMirror();
  },
};

// garage upgrades: each car can have its engine, tyres and suspension improved three times
const UP_COST = [400, 1000, 2400];
const UP_KINDS = [['e', 'Engine', 'More power and top speed'], ['t', 'Tyres', 'More grip on every surface'], ['s', 'Suspension', 'Better on loose ground and bumps']];
const CUST_DEF = { rim: 0, stripe: 'auto', sticker: 0, food: 0 };
function custOf(id) { const c = (Save.d.cust || {})[id] || {}; return Object.assign({}, CUST_DEF, c); }
function custVox(v, sp, pt, cu) {
  const B = pt.body, L = v.sx, W = v.sy, cy = (W - 1) / 2;
  let top = 0; for (let z = v.sz - 1; z >= 0 && !top; z--) for (let x = 0; x < L && !top; x++) if (v.get(x, Math.round(cy), z)) top = z;
  const acc = pt.acc === B ? (B > 0x888888 ? 0x1d1d24 : 0xf2f0ea) : pt.acc;
  if (cu.stripe === 'none') v.paint((x, y, z, c) => c === pt.acc && pt.acc !== B && z > 1 ? B : null);
  else if (cu.stripe === 'center') v.paint((x, y, z, c, t) => (c === B && t && Math.abs(y - cy) < 1.3) ? acc : null);
  else if (cu.stripe === 'twin') v.paint((x, y, z, c, t) => (c === B && t && Math.abs(y - cy) > 0.9 && Math.abs(y - cy) < 2.6) ? acc : null);
  else if (cu.stripe === 'side') v.paint((x, y, z, c, t, s) => (c === B && s && !t && z === 3) ? acc : null);
  else if (cu.stripe === 'champ') v.paint((x, y, z, c, t) => { if (!t || (c !== B && c !== pt.acc)) return null; const d = Math.abs(y - cy); return d < 0.7 ? 0xd8f4ff : d < 1.9 ? 0x52c8e8 : null; });
  // roof sticker: find the roof (highest body voxels)
  let rx0 = L, rx1 = -1; for (let x = 0; x < L; x++) if (v.get(x, Math.round(cy), top)) { rx0 = Math.min(rx0, x); rx1 = Math.max(rx1, x); }
  const rcx = (rx0 + rx1) / 2;
  if (cu.sticker === 1) v.paint((x, y, z, c, t) => { if (!t || z !== top) return null; const d = Math.hypot(x - rcx, y - cy); return d < 1.2 ? 0x1d1d24 : d < 2.7 ? 0xf7f4ea : null; });
  if (cu.sticker === 2) v.paint((x, y, z, c, t) => { if (!t || z !== top || Math.abs(x - rcx) > 3.5 || Math.abs(y - cy) > 2.6) return null; const d = Math.abs(x - rcx) / 3.5 + Math.abs(y - cy) / 2.6; return Math.hypot(x - rcx, y - cy) < 1.2 ? 0x2a4fa0 : d < 0.95 ? 0xf2d230 : 0x1f9a4a; });
  if (cu.sticker === 3) v.paint((x, y, z, c, t) => { if (!t || c !== B || z === top) return null; if (x < L * 0.62) return null; const f = (L - x) / (L * 0.38); const e = Math.abs(y - cy) / (W / 2); if (e > 0.25 + 0.55 * f + 0.12 * Math.sin(x * 2.1)) return null; return f > 0.55 ? 0xffd23a : f > 0.25 ? 0xff8a1e : 0xd8321e; });
  // prestige: Brazil champion, green-yellow-green racing stripes over the whole top with a blue roof disc
  if (cu.sticker === 4) v.paint((x, y, z, c, t) => { if (!t || (c !== B && c !== pt.acc)) return null; if (z === top && Math.hypot(x - rcx, y - cy) < 1.6) return 0x2a4fa0; const d = Math.abs(y - cy); return d < 0.8 ? 0xf2d230 : d < 2.0 ? 0x1f9a4a : null; });
  // prestige: outlaw gold five-point star on the roof
  if (cu.sticker === 5) v.paint((x, y, z, c, t) => { if (!t || z !== top) return null; const dx = x - rcx, dy = y - cy, r = Math.hypot(dx, dy); if (r > 3.4) return null; const a = Math.atan2(dy, dx), sr = 1.4 + 1.9 * Math.pow(Math.abs(Math.cos(a * 2.5)), 3); return r < sr ? (r < 1 ? 0xfff2a0 : 0xffc21e) : (r < 3.4 ? 0x15171c : null); });
  // geometric lightning bolt across roof & bonnet (high-contrast legible voxel shape)
  if (cu.sticker === 6) v.paint((x, y, z, c, t) => {
    if (!t || (c !== B && c !== pt.acc)) return null;
    const dx = x - rcx, dy = y - cy;
    const zig = dx > 1 ? -1.1 + (dx - 1) * 0.45 : dx < -1 ? 1.1 + (dx + 1) * 0.45 : -dx * 1.1;
    const d = Math.abs(dy - zig);
    if (Math.abs(dx) > 5.5) return null;
    if (d < 0.85) return 0xffd836;
    if (d < 1.55) return 0x1a1c22;
    return null;
  });
  if (cu.food && sp.id === 'kombosa') {
    for (let x = Math.round(rcx) - 4; x <= Math.round(rcx) + 4; x++) for (let z = top + 1; z <= top + 3; z++) v.set(x, Math.round(cy), z, z === top + 2 ? (x % 2 ? 0xd8321e : 0xf7f4ea) : 0xf2d230);
    v.paint((x, y, z, c, t, s) => (s && !t && y === 0 && z >= top - 3 && z <= top - 2 && x > 3 && x < L - 4) ? ((x >> 1) % 2 ? 0xd8321e : 0xf7f4ea) : null);
  }
  return v;
}
function upOf(id) { const u = (Save.d.up || {})[id] || {}; return { e: u.e || 0, t: u.t || 0, s: u.s || 0 }; }
function tunedSpec(id) {
  const b = CAR_BY_ID[id], u = (typeof Save !== 'undefined' && Save.d) ? upOf(id) : { e: 0, t: 0, s: 0 };
  if (!u.e && !u.t && !u.s) return b;
  return Object.assign({}, b, { power: b.power * (1 + 0.045 * u.e), top: b.top * (1 + 0.03 * u.e), grip: b.grip * (1 + 0.025 * u.t), steer: b.steer * (1 + 0.012 * u.t), loose: b.loose * (1 + 0.05 * u.s) });
}
const PACE_PAR = { 0.85: 1.16, 1: 1, 1.15: 0.89 }; // measured: how much longer a stage takes at each Game speed
function bestTime(b) { if (typeof b === 'string') b = Save.d.best[b]; if (!b) return null; return b.pace != null ? b.t * ((PACE_PAR[PACE] || 1) / (PACE_PAR[b.pace] || 1)) : b.t; }
function parOf(stage) { return ((typeof PARS !== 'undefined' && PARS[stage.id]) || stage_lenGuess(stage)) * (PACE_PAR[PACE] || 1); }
function stage_lenGuess(stage) { return 60; }
function medalTimes(stage) { const p = parOf(stage); return [p * 1.4, p * 1.2, p * 1.07, p * 0.95]; } // bronze, silver, gold, platinum
function medalFor(stage, t) { const m = medalTimes(stage); return t <= m[3] ? 4 : t <= m[2] ? 3 : t <= m[1] ? 2 : t <= m[0] ? 1 : 0; }
const RIVAL_PACE_BY_STAB = {
  3: [1.06, 1.11], // Easy: original pace
  2: [1.00, 1.04], // Normal: top 2 push harder than Gold (1.07)
  1: [1.00, 1.04], // legacy Normal alias
  0: [0.97, 1.01], // Pro: top 2 push toward Platinum
};
function rivalTime(stage, ri) {
  const r = RIVALS[ri], p = parOf(stage);
  const wob = (hashf(ri * 7 + 1, stage.no * 13 + 5, 99) - 0.5) * 0.05;
  // every driver has a home rally
  const home = r.flag === stage.country.id ? -0.025 : 0;
  const stab = (typeof Save !== 'undefined' && Save.d && Save.d.set && Save.d.set.stab != null) ? Save.d.set.stab : 2;
  const ov = RIVAL_PACE_BY_STAB[stab];
  const basePace = (ov && ri < ov.length) ? ov[ri] : r.pace;
  return p * (basePace + wob + home);
}
function stageBoard(stage, myT) {
  const rows = RIVALS.map((r, i) => ({ name: r.name, flag: r.flag, t: rivalTime(stage, i) }));
  if (myT != null) rows.push({ name: 'You', you: true, t: myT, flag: 'br' });
  rows.sort((a, b) => a.t - b.t);
  rows.forEach((r, i) => { r.pos = i + 1; r.gap = r.t - rows[0].t; });
  return rows;
}
function coreStages(country) { return country.stages.filter(s => !s.bonus); }
function stageUnlocked(stage) { return !stage.bonus || rallyPos(stage.country) > 0; }
// classification over the stages of a rally the player has finished
function rallyBoard(country) {
  const best = Save.d.best, core = coreStages(country), done = core.filter(s => best[s.id]);
  if (!done.length) return null;
  const rows = RIVALS.map((r, i) => ({ name: r.name, flag: r.flag, t: done.reduce((a, s) => a + rivalTime(s, i), 0) }));
  rows.push({ name: 'You', you: true, flag: 'br', t: done.reduce((a, s) => a + bestTime(best[s.id]), 0) });
  rows.sort((a, b) => a.t - b.t);
  rows.forEach((r, i) => { r.pos = i + 1; r.gap = r.t - rows[0].t; });
  return { rows, complete: done.length === core.length, done: done.length, total: core.length, pos: rows.find(r => r.you).pos };
}
function rallyPos(country) { const b = rallyBoard(country); return b && b.complete ? b.pos : 0; }
function unlocked(ci) { if (ci === 0 || ci <= (Save.d.open || 0)) return true; const p = rallyPos(COUNTRIES[ci - 1]); return p > 0 && p <= UNLOCK_POS; }
function seasonBoard() {
  const pts = {}; RIVALS.forEach(r => pts[r.name] = 0); pts.You = 0;
  let rallies = 0;
  for (const c of COUNTRIES) { const b = rallyBoard(c); if (!b || !b.complete) continue; rallies++; b.rows.forEach(r => pts[r.name] += POINTS[r.pos - 1] || 0); }
  const rows = Object.keys(pts).map(n => ({ name: n, you: n === 'You', pts: pts[n], flag: (RIVALS.find(r => r.name === n) || {}).flag }));
  rows.sort((a, b) => b.pts - a.pts || (a.you ? -1 : 1));
  rows.forEach((r, i) => r.pos = i + 1);
  return { rows, rallies, pos: rows.find(r => r.you).pos, complete: rallies === COUNTRIES.length };
}
function nextStage() {
  for (let ci = 0; ci < COUNTRIES.length; ci++) { if (!unlocked(ci)) break; for (const s of COUNTRIES[ci].stages) if (stageUnlocked(s) && !Save.d.best[s.id]) return s; }
  // everything driven: point at the weakest rally the player can still improve
  let worst = null, wp = 0;
  for (let ci = 0; ci < COUNTRIES.length; ci++) { if (!unlocked(ci)) break; const p = rallyPos(COUNTRIES[ci]); if (p > wp) { wp = p; worst = COUNTRIES[ci]; } }
  return (worst || COUNTRIES[0]).stages[0];
}
function medalCount() { let n = 0, g = 0, p = 0; for (const s of STAGES) { const b = Save.d.best[s.id]; if (b && b.medal) { n++; if (b.medal >= 3) g++; if (b.medal >= 4) p++; } } return { n, g, p, total: STAGES.length }; }

// bank a finished run; returns what changed, for the results screen
function bankRun(run) {
  const stage = run.W.stage, c = stage.country, d = Save.d, t = run.finishT;
  const prev = d.best[stage.id] || null, prevT = prev ? bestTime(prev) : null;
  const posBefore = rallyPos(c), seasonBefore = seasonBoard();
  const out = { t, prev: prevT, newBest: !prev || t < prevT, medal: medalFor(stage, t), pay: [], credits: 0, unlockedNext: false, unlockedBonus: null };
  const add = (label, n) => { if (n > 0) { out.pay.push([label, n]); out.credits += n; } };
  add('Stage finished', 150);
  if (run.hits === 0 && run.resets === 0) add('Clean run', 100);
  add('Drift points', Math.min(400, Math.round((run.dPts || 0) / 50))); // v11: the drift model scores about 6x more points (edge x5, PERFECT), so they pay at 1/50
  const paid = d.paidMedal[stage.id] || 0;
  if (out.medal > paid) {
    const diff = (MEDAL_PAY[out.medal] || 0) - (MEDAL_PAY[paid] || 0);
    if (diff > 0) add(MEDAL_NAMES[Math.min(3, out.medal)] + ' medal', diff);
    d.paidMedal[stage.id] = out.medal;
  }
  const nextWasOpen = stage.ci + 1 < COUNTRIES.length && unlocked(stage.ci + 1);
  if (out.newBest) {
    d.best[stage.id] = { t, pace: PACE, splits: run.splitT.slice(), medal: Math.max(out.medal, prev ? prev.medal : 0), car: run.car.spec.id };
    const gd = packGhost(run.rec);
    if (gd) Save.setGhost(stage.id, { data: gd, car: run.car.spec.id, paint: d.paint[run.car.spec.id] || 0, t });
  } else if (out.medal > prev.medal) prev.medal = out.medal;
  const posAfter = rallyPos(c);
  if (c.id === 'br' && posAfter === 1) { d.prestige = d.prestige || {}; d.prestige.brWin = 1; }
  out.rallyPos = posAfter; out.rallyDone = posAfter > 0; out.rallyJust = posAfter > 0 && posBefore === 0;
  if (out.rallyJust) out.unlockedBonus = c.stages.find(s => s.bonus) || null;
  if (posAfter > 0) {
    const paidR = d.paidRally[c.id] || 9;
    if (posAfter < paidR) { add(c.rally + ' P' + posAfter, RALLY_PAY[posAfter - 1] - (paidR <= 8 ? RALLY_PAY[paidR - 1] : 0)); d.paidRally[c.id] = posAfter; }
  }
  const nextOpenNow = stage.ci + 1 < COUNTRIES.length && unlocked(stage.ci + 1);
  if (nextOpenNow) d.open = Math.max(d.open || 0, stage.ci + 1);
  out.unlockedNext = !nextWasOpen && nextOpenNow;
  const sb = seasonBoard();
  out.champion = sb.complete && sb.pos === 1 && !(seasonBefore.complete && seasonBefore.pos === 1);
  out.seasonDone = sb.complete && !seasonBefore.complete;
  if (typeof Ads !== 'undefined') { const sup = Ads.creditBonus(out.credits); if (sup > 0) add(LANG === 'pt' ? 'Apoio Sem Anúncios (+25%)' : 'No-Ads Supporter (+25%)', sup); }
  d.credits += out.credits;
  dailyHit('stage'); if (out.medal >= 3) dailyHit('medal');
  setTimeout(() => { if (typeof achCheck === 'function') achCheck(false); }, 2500);
  d.stats.runs++; d.stats.dist += run.W.track.length / 7.5 / 1000; d.stats.air += run.airT; d.stats.hits += run.hits; d.stats.time += t;
  out.board = stageBoard(stage, t);
  out.stagePos = out.board.find(r => r.you).pos;
  addCarStat(run.car.spec.id, run.W.track.length / 7.5 / 1000, 1, out.stagePos === 1 ? 1 : 0);
  Save.store();
  out.rec = run.rec ? run.rec.slice() : null;
  out.tel = run.tel ? run.tel.slice() : null;
  return out;
}

// ---------- Daily Challenge (100% offline, deterministic, test-drive + streak) ----------
const DAILY_MEDAL_PAY = [0, 200, 600, 1300, 1300]; // Bronze +200, Silver +400, Gold +700 (Platinum prestige-only)
let _dailyCache = null;
function dailyDateLabel(d) {
  d = d || new Date();
  const dd = String(d.getDate()).padStart(2, '0'), mm = String(d.getMonth() + 1).padStart(2, '0');
  return dd + '/' + mm;
}
function dailyPrevDayKey(d) {
  const p = d ? new Date(d.getTime()) : new Date();
  p.setDate(p.getDate() - 1);
  return p.getFullYear() + '-' + (p.getMonth() + 1) + '-' + p.getDate();
}
function dailySeedOf(dk) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < dk.length; i++) { h ^= dk.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h || 1337;
}
function dailyAltSurfs(c) {
  const s = new Set();
  if (c.surf) s.add(c.surf);
  if (c.stages) for (const st of c.stages) {
    if (!st.script) continue;
    for (const tok of st.script.trim().split(/\s+/)) if (tok[0] === 't' && SURF[tok.slice(1)] != null) s.add(tok.slice(1));
  }
  const arr = [...s].filter(x => x !== c.surf);
  if (!arr.length) arr.push(c.surf === 'tarmac' ? 'gravel' : c.surf === 'snow' ? 'ice' : 'dirt');
  return arr;
}
function dailyBuildScript(rng, c) {
  // generates a validated procedural ~45-65s rally track with bounded heading so it never self-intersects
  const pick = (a) => a[(rng() * a.length) | 0];
  const altSurfs = dailyAltSurfs(c);
  for (let attempt = 0; attempt < 10; attempt++) {
    const segs = ['s110'];
    let hd = 0; // cumulative heading in degrees, kept within [-105, 105]
    const nSegs = 13 + ((rng() * 5) | 0);
    for (let k = 0; k < nSegs; k++) {
      const wantDir = hd > 42 ? -1 : hd < -42 ? 1 : (rng() < 0.5 ? -1 : 1);
      const kind = rng();
      let deg, rad;
      if (kind < 0.22) { deg = 95 + ((rng() * 35) | 0); rad = 60 + ((rng() * 25) | 0); } // tight corner / hairpin
      else if (kind < 0.62) { deg = 50 + ((rng() * 45) | 0); rad = 115 + ((rng() * 55) | 0); } // medium bend
      else { deg = 28 + ((rng() * 32) | 0); rad = 190 + ((rng() * 80) | 0); } // fast sweeper
      if (Math.abs(hd + wantDir * deg) > 110) deg = Math.max(25, Math.min(deg, 105 - Math.abs(hd)));
      hd += wantDir * deg;
      segs.push((wantDir < 0 ? 'l' : 'r') + deg + ',' + rad);
      const stLen = 55 + ((rng() * 95) | 0);
      segs.push('s' + stLen);
      if (k === 5 && rng() < 0.65) segs.push('j');
      if (k === 8 && altSurfs.length && rng() < 0.55) segs.push('t' + pick(altSurfs));
    }
    segs.push('s110');
    const script = segs.join(' ');
    const tr = buildTrack(script, c.surf, c.width);
    let minC = 1e9;
    for (let i = 0; i < tr.n; i += 3) for (let j = i + 36; j < tr.n; j += 3) {
      const cl = Math.hypot(tr.x[i] - tr.x[j], tr.y[i] - tr.y[j]) - (tr.w[i] + tr.w[j]);
      if (cl < minC) minC = cl;
    }
    if (minC > 28) return script;
  }
  return 's120 r55,140 s80 l70,115 s90 r95,85 s70 l50,160 s85 j s75 r65,120 s80 l85,95 s90 r45,170 s120';
}
function dailyEnsurePar(st) {
  if (!st || !st.daily) return 55;
  const dk = st.day;
  const dr = typeof Save !== 'undefined' && Save.d && (Save.d.dailyRun = Save.d.dailyRun || { lastDay: '', day: '', bestT: 0, bestPace: 1, medal: 0, paid: 0, streak: 0, bestStreak: 0, car: '', par: 0 });
  if (dr && dr.day === dk && dr.par > 0) { PARS[st.id] = dr.par; return dr.par; }
  let par = 55;
  if (typeof botTime === 'function') {
    // Always calibrate par at PACE = 1 so parOf() scales cleanly once for any Game Speed setting
    const prevPace = PACE;
    PACE = 1;
    try {
      const bt = botTime(st, st.dailyCar, 0.94);
      par = Math.max(25, Math.round(bt.t * 10) / 10);
    } finally { PACE = prevPace; }
  }
  PARS[st.id] = par;
  if (dr) {
    if (dr.day !== dk) { dr.day = dk; dr.bestT = 0; dr.bestPace = 1; dr.medal = 0; dr.paid = 0; dr.car = st.dailyCar; }
    dr.par = par;
    Save.store();
  }
  return par;
}
function dailyStage(dk, opts) {
  dk = dk || (typeof dayKey === 'function' ? dayKey() : '2026-1-1');
  opts = opts || {};
  if (_dailyCache && _dailyCache.day === dk) {
    const st = _dailyCache.stage, c = st.country, car = CAR_BY_ID[st.dailyCar] || CARS[0];
    st.name = (LANG === 'pt' ? 'Desafio · ' : 'Daily · ') + c.name;
    st.blurb = (LANG === 'pt' ? 'Pista exclusiva de hoje em ' + c.name + ' com ' + car.name + ' (test-drive).' : 'Today\'s track in ' + c.name + ' driving ' + car.name + ' (test-drive).');
    if (!opts.skipPar && !(PARS[st.id] > 0)) dailyEnsurePar(st);
    return st;
  }
  const rng = mulberry32(dailySeedOf(dk));
  const ci = (rng() * COUNTRIES.length) | 0, c = COUNTRIES[ci];
  const car = CARS[(rng() * CARS.length) | 0];
  const ref = c.stages[(rng() * c.stages.length) | 0] || c.stages[0];
  const script = dailyBuildScript(rng, c);
  const id = 'daily_' + dk.replace(/[^0-9]/g, '');
  const st = {
    id, daily: true, day: dk, dateLbl: dailyDateLabel(),
    name: (LANG === 'pt' ? 'Desafio · ' : 'Daily · ') + c.name,
    tod: ref.tod || 'day', weather: ref.weather || 'clear',
    blurb: (LANG === 'pt' ? 'Pista exclusiva de hoje em ' + c.name + ' com ' + car.name + ' (test-drive).' : 'Today\'s track in ' + c.name + ' driving ' + car.name + ' (test-drive).'),
    country: c, ci, si: 0, script, dailyCar: car.id,
  };
  STAGE_BY_ID[id] = st;
  const dr = typeof Save !== 'undefined' && Save.d && Save.d.dailyRun;
  if (dr && dr.day === dk && dr.par > 0) PARS[id] = dr.par;
  else if (!opts.skipPar) dailyEnsurePar(st);
  _dailyCache = { day: dk, stage: st };
  return st;
}
function dailyBank(run) {
  const d = Save.d, st = run.W.stage, dk = st.day || dayKey(), prevDk = dailyPrevDayKey();
  const dr = d.dailyRun = d.dailyRun || { lastDay: '', day: '', bestT: 0, bestPace: 1, medal: 0, paid: 0, streak: 0, bestStreak: 0, car: '', par: 0 };
  if (dr.day !== dk) { dr.day = dk; dr.bestT = 0; dr.bestPace = PACE; dr.medal = 0; dr.paid = 0; dr.car = st.dailyCar; dr.par = PARS[st.id] || 55; }
  const t = run.finishT, prev = dr.bestT > 0 ? bestTime({ t: dr.bestT, pace: dr.bestPace != null ? dr.bestPace : 1 }) : null;
  const mt = medalTimes(st);
  const medal = t <= mt[3] ? 4 : t <= mt[2] ? 3 : t <= mt[1] ? 2 : t <= mt[0] ? 1 : 0;
  const newBest = prev == null || t < prev;
  const pay = []; let credits = 0;
  const add = (label, n) => { if (n > 0) { pay.push([label, n]); credits += n; } };
  const firstToday = dr.lastDay !== dk;
  if (firstToday) {
    dr.streak = (dr.lastDay === prevDk) ? (dr.streak || 0) + 1 : 1;
    dr.bestStreak = Math.max(dr.bestStreak || 0, dr.streak);
    dr.lastDay = dk;
    add(LANG === 'pt' ? 'Desafio concluído' : 'Daily finished', 250);
  }
  if (medal > (dr.paid || 0)) {
    const diff = (DAILY_MEDAL_PAY[medal] || 0) - (DAILY_MEDAL_PAY[dr.paid || 0] || 0);
    if (diff > 0) add(MEDAL_NAMES[Math.min(3, medal)] + ' medal', diff);
    dr.paid = medal;
  }
  if (newBest) { dr.bestT = t; dr.bestPace = PACE; }
  if (medal > dr.medal) dr.medal = medal;
  if (typeof Ads !== 'undefined') { const sup = Ads.creditBonus(credits); if (sup > 0) add(LANG === 'pt' ? 'Apoio Sem Anúncios (+25%)' : 'No-Ads Supporter (+25%)', sup); }
  d.credits += credits;
  d.stats.runs++; d.stats.dist += run.W.track.length / 7.5 / 1000; d.stats.air += run.airT; d.stats.hits += run.hits; d.stats.time += t;
  addCarStat(st.dailyCar, run.W.track.length / 7.5 / 1000, 1, 0);
  dailyHit('stage'); if (medal >= 3) dailyHit('medal');
  if (typeof achCheck === 'function') achCheck(false);
  Save.store();
  if (typeof PlayServices !== 'undefined') PlayServices.submitScore('daily', Math.round(t * 1000));
  return {
    daily: true, dateLbl: st.dateLbl || dailyDateLabel(), t, prev, newBest, medal,
    car: st.dailyCar, countryId: st.country.id, streak: dr.streak, bestStreak: dr.bestStreak,
    pay, credits, stagePos: 0, board: [],
    rec: run.rec ? run.rec.slice() : null, tel: run.tel ? run.tel.slice() : null,
  };
}

// ---------- Per-Car Stats & 3-Letter Rally Tag ----------
function addCarStat(carId, km, runs, wins) {
  if (!carId || typeof Save === 'undefined' || !Save.d) return;
  const cs = Save.d.carStats = Save.d.carStats || {};
  const s = cs[carId] = cs[carId] || { km: 0, runs: 0, wins: 0 };
  if (km > 0) s.km = (s.km || 0) + km;
  if (runs > 0) s.runs = (s.runs || 0) + runs;
  if (wins > 0) s.wins = (s.wins || 0) + wins;
}
function playerTag() {
  const raw = (typeof Save !== 'undefined' && Save.d && Save.d.tag) || 'BRA';
  return String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'BRA';
}

// ---------- 7-Day Login Streak Reward ----------
const LOGIN_REWARDS = [150, 250, 350, 450, 600, 800, 1000];
function loginPending() {
  if (typeof Save === 'undefined' || !Save.d) return null;
  if ((Save.d.stats.runs || 0) < 1) return null; // never interrupt very first session
  const dk = typeof dayKey === 'function' ? dayKey() : '';
  if (!dk) return null;
  const L = Save.d.login || { lastDay: '', dayNum: 0, claimedDay: '' };
  if (L.claimedDay === dk) return null;
  const prevDk = dailyPrevDayKey();
  let dayNum = 1;
  if (L.lastDay === prevDk) dayNum = (L.dayNum || 0) >= 7 ? 1 : (L.dayNum || 0) + 1;
  return { dayNum, cr: LOGIN_REWARDS[dayNum - 1], bonusPaint: dayNum === 7 };
}
function claimLoginReward(mult) {
  const info = loginPending();
  if (!info) return null;
  const d = Save.d, dk = dayKey(), m = mult === 2 ? 2 : 1;
  const cr = info.cr * m;
  d.login = { lastDay: dk, dayNum: info.dayNum, claimedDay: dk };
  d.credits = (d.credits || 0) + cr;
  let unlockedLbl = '';
  if (info.bonusPaint && typeof CARS !== 'undefined') {
    // Day 7 bonus: unlock a free paid paint on the equipped car (or any owned car)
    d.custOwn = d.custOwn || {};
    const order = [d.car].concat(Object.keys(d.owned || {}).filter(id => id !== d.car));
    outer: for (const id of order) {
      const sp = CAR_BY_ID[id]; if (!sp) continue;
      for (let pi = 2; pi < sp.paints.length; pi++) {
        const key = id + ':paint:' + pi;
        if (!d.custOwn[key]) {
          d.custOwn[key] = 1;
          unlockedLbl = sp.name + ' (' + (LANG === 'pt' ? 'Pintura #' : 'Paint #') + (pi + 1) + ')';
          break outer;
        }
      }
    }
  }
  Save.store();
  return { dayNum: info.dayNum, cr, unlockedLbl };
}

