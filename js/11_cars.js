'use strict';
// ---------- cars ----------
// Model space: x runs rear (0) to nose (L-1), y across, z up.
const CARS = [
  // Brazilian classics: the cars every street in Brazil grew up with. Own names, no badges.
  { id: 'besouro', name: 'Besouro 1300', tag: 'Air-cooled rear engine. Slow, tough, impossible not to love.', price: 0, beetle: 1, eng: 74,
    L: 25, W: 13, wr: 3, wf: 18,
    power: 0.76, top: 0.81, grip: 0.95, steer: 1.0, loose: 1.06, drive: 'rwd',
    paints: [
      { body: 0x8fb8d8, acc: 0xf0ede4, style: 'none' },
      { body: 0xf0ede4, acc: 0xd9372e, style: 'center' },
      { body: 0xe9b82c, acc: 0x1d1d24, style: 'none' },
      { body: 0xc7352e, acc: 0xf0ede4, style: 'none' },
      { body: 0x3f7d4a, acc: 0xf0ede4, style: 'center' } ] },
  { id: 'quadrado', name: 'Quadrado 1.0', tag: 'The boxy little hatch. Brave on bad roads, ladder optional.', price: 1200, eng: 70,
    L: 24, W: 12, hood: 4, roof: 9, cab0: 1, cab1: 16, rakeF: 0.4, rakeR: 0, nose: 1, tail: 0, wr: 3, wf: 17, spoiler: 'ladder', bumper: 0x2b2b33, trim: 0x3a3a42,
    power: 0.80, top: 0.874, grip: 0.96, steer: 1.06, loose: 1.02, drive: 'fwd',
    paints: [
      { body: 0xf2f0ea, acc: 0xf2f0ea, style: 'none' },
      { body: 0xc7352e, acc: 0xf2f0ea, style: 'none' },
      { body: 0x2f5fa8, acc: 0xf2f0ea, style: 'none' },
      { body: 0x3d6b4a, acc: 0xe9b82c, style: 'none' },
      { body: 0x8a8f98, acc: 0x1d1d24, style: 'none' } ] },
  { id: 'kombosa', name: 'Kombosa', tag: 'The bread loaf van. Tall, slow and the life of every party.', price: 2000, kombi: 1, eng: 60,
    L: 28, W: 14, wr: 3, wf: 21,
    power: 0.74, top: 0.78, grip: 0.92, steer: 0.92, loose: 1.02, drive: 'rwd',
    paints: [
      { body: 0x4f8fc0, acc: 0xf2f0ea },
      { body: 0xc7352e, acc: 0xf2f0ea },
      { body: 0x3f7d4a, acc: 0xf2f0ea },
      { body: 0xe9b82c, acc: 0xf2f0ea },
      { body: 0xf2f0ea, acc: 0xf2f0ea } ] },
  { id: 'gaivota', name: 'Gaivota Turbo', tag: 'The square hatch with a hot engine. Light and eager.', price: 3500, eng: 64, gti: 1,
    L: 26, W: 13, hood: 4, roof: 8, cab0: 3, cab1: 16, rakeF: 1.2, rakeR: 1.0, nose: 1, tail: 0, wr: 3, wf: 18, spoiler: 'lip', bumper: 0x1d1d24, trim: 0x2b2b33,
    power: 0.92, top: 0.93, grip: 0.98, steer: 1.08, loose: 0.96, drive: 'fwd',
    paints: [
      { body: 0xc7352e, acc: 0x1d1d24, style: 'side' },
      { body: 0xf2f0ea, acc: 0xc7352e, style: 'side' },
      { body: 0x1d1d24, acc: 0xc7352e, style: 'side' },
      { body: 0xa9adb5, acc: 0x2f5fa8, style: 'side' },
      { body: 0xe9b82c, acc: 0x1d1d24, style: 'side' } ] },
  { id: 'opalao', name: 'Opalão 4.1', tag: 'Long coupe, big six, rear drive. Sideways is the only way.', price: 6500, eng: 46, coupe: 1,
    L: 31, W: 14, hood: 4, roof: 7, cab0: 7, cab1: 17, rakeF: 1.5, rakeR: 1.1, nose: 1, tail: 0, wr: 4, wf: 23, spoiler: 'none', bumper: 0xd9dee5,
    power: 1.02, top: 1.0, grip: 0.92, steer: 0.98, loose: 0.9, drive: 'rwd',
    paints: [
      { body: 0x1d1d24, acc: 0xe0b440, style: 'twin' },
      { body: 0xe07b2c, acc: 0x1d1d24, style: 'twin' },
      { body: 0xf2f0ea, acc: 0x2f5fa8, style: 'twin' },
      { body: 0x6a1f2a, acc: 0xf2f0ea, style: 'twin' },
      { body: 0x2f6a4f, acc: 0xf2f0ea, style: 'twin' } ] },
  { id: 'sertanejo', name: 'Sertanejo 4x4', tag: 'The old diesel jeep from the farm. Climbs anything, never in a hurry.', price: 8000, eng: 44, sertanejo: 1,
    L: 27, W: 14, hood: 5, roof: 11, cab0: 1, cab1: 14, rakeF: 0, rakeR: 0, nose: 0, tail: 0, wr: 3, wf: 20, spoiler: 'none', lift: 1, bumper: 0x2b2b33, spare: 1,
    power: 0.92, top: 0.87, grip: 1.04, steer: 0.94, loose: 1.18, drive: 'awd',
    paints: [
      { body: 0x5d7a4a, acc: 0xf2f0ea, style: 'roof' },
      { body: 0xd8c9a0, acc: 0xf2f0ea, style: 'roof' },
      { body: 0x2f5fa8, acc: 0xf2f0ea, style: 'roof' },
      { body: 0xc7352e, acc: 0xf2f0ea, style: 'roof' },
      { body: 0xf2f0ea, acc: 0x3a3a42, style: 'roof' } ] },
  { id: 'bugre', name: 'Bugre Natal', tag: 'Fibreglass dune buggy from the beaches of the northeast. Flies over sand.', price: 10500, bugre: 1, eng: 72,
    L: 23, W: 14, wr: 2, wf: 16,
    power: 0.98, top: 0.9, grip: 0.98, steer: 1.04, loose: 1.3, drive: 'rwd',
    paints: [
      { body: 0xf08a2c, acc: 0x1d1d24 }, { body: 0x49b8d8, acc: 0xf0ede4 }, { body: 0xe9b82c, acc: 0x1d1d24 },
      { body: 0x7be04a, acc: 0x1d1d24 }, { body: 0xd9372e, acc: 0xf0ede4 } ] },
  { id: 'rebelde', name: 'Rebelde V8', tag: 'Fastback with a V8 and a hood scoop. All muscle, little brakes.', price: 16000, eng: 40, fastback: 1,
    L: 31, W: 14, hood: 4, roof: 7, cab0: 6, cab1: 18, rakeF: 1.6, rakeR: 2.2, nose: 2, tail: 0, wr: 4, wf: 23, spoiler: 'duck', scoop: 1, bumper: 0xd9dee5,
    power: 1.12, top: 1.14, grip: 0.98, steer: 1.04, loose: 0.95, drive: 'rwd',
    paints: [
      { body: 0xe07b2c, acc: 0x1d1d24, style: 'center' },
      { body: 0xe9b82c, acc: 0x1d1d24, style: 'center' },
      { body: 0x2f6a4f, acc: 0xf2f0ea, style: 'center' },
      { body: 0x2456c9, acc: 0xf2f0ea, style: 'center' },
      { body: 0x1d1d24, acc: 0xe0b440, style: 'center' } ] },
  { id: 'onca', name: 'Onça GT', tag: 'The low fibreglass sports car made in Brazil. Enormous grip, tiny margin.', price: 22000, eng: 68, onca: 1,
    L: 27, W: 13, hood: 3, roof: 6, cab0: 7, cab1: 17, rakeF: 1.8, rakeR: 1.6, nose: 3, tail: 0, wr: 3, wf: 20, spoiler: 'none', bumper: 0xd9dee5,
    power: 1.2, top: 1.1, grip: 1.06, steer: 1.12, loose: 1.0, drive: 'awd',
    paints: [
      { body: 0xe9b82c, acc: 0x1d1d24, style: 'none' },
      { body: 0xd9372e, acc: 0xf0ede4, style: 'center' },
      { body: 0xf0ede4, acc: 0x2456c9, style: 'center' },
      { body: 0x1d1d24, acc: 0xe0b440, style: 'none' },
      { body: 0x2bb673, acc: 0xf0ede4, style: 'none' } ] },
];
// old saves name the cars of the first version: they become their nearest Brazilian cousin
const OLD_CAR = { pikku: 'besouro', volpe: 'gaivota', tundra: 'sertanejo', kestrel: 'rebelde', sabre: 'onca', hopper: 'bugre' };
const CAR_BY_ID = {}; CARS.forEach(c => CAR_BY_ID[c.id] = c);

function rimCol(base, rim) {
  return rim === 1 ? 0xff3b30 : rim === 2 ? 0xffcf40 : rim === 3 ? 0x707884 : rim === 4 ? 0xb8963a : rim === 5 ? 0xd8f4ff : base; // sport, gold, gunmetal off-road, prestige matte gold, prestige platinum
}

function polishCarVox(v, sp, pt) {
  // Cars 2.0 finish: vertical paint gradient, specular gloss highlight, subtle panel seams, 2-tone glass, dark wheel wells & lamp bezels
  const L = v.sx, W = v.sy, cy = (W - 1) / 2, B = pt.body, A = pt.acc;
  const GL = 0x27364f, GLF = 0x3b5578, HEAD = 0xfff2b0, TAIL = 0xe0262c;
  const lift = (sp && sp.lift) || 0, z0 = 1 + lift, hood = (sp && sp.hood != null) ? sp.hood + lift : 4;
  const colAt = (x, y, z) => (v.get(x, y, z) ? v.col(x, y, z) : -1);
  // 1. Darken inner wheel wells so tyres and rims pop sharply
  if (sp && sp.wr != null && sp.wf != null) {
    for (const wx of [sp.wr, sp.wf]) {
      for (const yi of [1, W - 2]) {
        for (let x = wx; x <= wx + 4; x++) {
          for (let z = 1; z <= 2 + lift; z++) {
            const cur = colAt(x, yi, z);
            if (cur === B || cur === A) v.set(x, yi, z, 0x16171d);
          }
        }
      }
    }
  }
  // 2. Subtle lamp bezels on front and rear faces
  for (let z = z0; z <= hood + 1; z++) {
    for (let y = 1; y <= W - 2; y++) {
      if (colAt(L - 1, y, z) === B) {
        if (colAt(L - 1, y - 1, z) === HEAD || colAt(L - 1, y + 1, z) === HEAD || colAt(L - 1, y, z - 1) === HEAD || colAt(L - 1, y, z + 1) === HEAD) {
          v.set(L - 1, y, z, shadeCol(B, 0.72));
        }
      }
      if (colAt(0, y, z) === B) {
        if (colAt(0, y - 1, z) === TAIL || colAt(0, y + 1, z) === TAIL || colAt(0, y, z - 1) === TAIL || colAt(0, y, z + 1) === TAIL) {
          v.set(0, y, z, shadeCol(B, 0.72));
        }
      }
    }
  }
  // 3. Find body z range for vertical paint gradient + specular highlight + seams + 2-tone glass
  let zMin = 99, zMax = 0;
  for (let i = 0; i < v.c.length; i++) {
    if (!v.f[i]) continue;
    const c = v.c[i];
    if (c === B || c === A) {
      const z = Math.floor(i / (L * W));
      if (z < zMin) zMin = z;
      if (z > zMax) zMax = z;
    }
  }
  const zSpan = Math.max(1, zMax - zMin);
  const seamF = sp && sp.wf != null ? sp.wf - 2 : Math.round(L * 0.68);
  const seamR = sp && sp.wr != null ? sp.wr + 5 : Math.round(L * 0.30);
  const specY = Math.max(2, Math.floor(cy) - 2);
  v.paint((x, y, z, c, top, side) => {
    // 2-tone windscreen with bright diagonal reflection & deeper side glass
    if (c === GLF) {
      const d = (x + y + z) % 5;
      if (d === 1 && y > 1 && y < W - 2) return (y === Math.floor(cy) || y === Math.ceil(cy)) ? 0x9bc0e6 : 0x6b8eb8;
      return null;
    }
    if (c === GL) return 0x1e2c44;
    if (c !== B && c !== A) return null;
    // subtle door & bonnet panel seams
    if (c === B) {
      if (side && !top && z > z0 && z <= hood && (x === seamF || x === seamR)) return shadeCol(B, 0.86);
      if (top && !sp.kombi && !sp.bugre && z <= hood && x === seamF && y >= 2 && y <= W - 3) return shadeCol(B, 0.86);
    }
    // specular gloss line offset along bonnet and roof
    if (top && y === specY && x > 2 && x < L - 3 && (z >= hood || z === zMax)) return shadeCol(c, 1.16);
    // vertical paint luminosity gradient (darker lower body, brighter top)
    const t = (z - zMin) / zSpan;
    if (t < 0.28) return shadeCol(c, 0.90);
    if (top && t > 0.62) return shadeCol(c, 1.07);
    return null;
  });
  return v;
}

function buildCarVox(sp, pt, o) {
  o = o || {};
  const TY = 0x16161b, RIM = rimCol(0x9a9aa6, o.rim), DK = 0x25252d, GL = 0x27364f, GLF = 0x3b5578, HEAD = 0xfff2b0, TAIL = 0xe0262c;
  const B = pt.body, L = sp.L, W = sp.W;
  if (sp.beetle) return buildBeetleVox(sp, pt, o);
  if (sp.kombi) return buildKombiVox(sp, pt, o);
  if (sp.bugre) return buildBugreVox(sp, pt, o);
  if (sp.onca) return buildOncaVox(sp, pt, o);
  if (sp.sertanejo) return buildSertanejoVox(sp, pt, o);
  const ride = o.ride || 0;
  const lift = Math.max(0, (sp.lift || 0) + ride), z0 = 1 + lift, hood = sp.hood + lift, roof = sp.roof + lift;
  const v = new Vox(L, W, roof + 4);
  v.box(0, 0, z0, L, W, hood + 1, B);
  for (let z = 0; z <= hood; z++) { v.del(0, 0, z); v.del(0, W - 1, z); v.del(L - 1, 0, z); v.del(L - 1, W - 1, z); }
  if (sp.nose) v.cut(L - sp.nose, 0, hood, L, W, hood + 1);
  if (sp.nose > 2) v.cut(L - 1, 0, hood - 1, L, W, hood);
  if (sp.tail) v.cut(0, 0, hood, sp.tail, W, hood + 1);
  // cabin
  for (let z = hood + 1; z <= roof; z++) {
    const k = z - hood - 1;
    const xa = sp.fastback ? Math.max(2, Math.round(2 + k * 2.35)) : Math.round(sp.cab0 + sp.rakeR * k);
    const xb = Math.round(sp.cab1 - sp.rakeF * k);
    const mid = Math.round((sp.cab0 + sp.cab1) / 2);
    for (let x = xa; x <= xb; x++) for (let y = 1; y <= W - 2; y++) {
      const ex = x === xa || x === xb, ey = y === 1 || y === W - 2;
      let c;
      if (z === roof) c = B;
      else if (ex && ey) c = B;
      else if (sp.fastback && x === xa && !ey) c = (k % 2 === 0 ? 0x1b1d24 : GL); // fastback rear louvres
      else if (ey && x === mid) c = B;
      else if (x >= xb - 1 && !ey) c = GLF;
      else if (ex || ey) c = GL;
      else c = GL;
      v.set(x, y, z, c);
    }
  }
  // fastback sloped C-pillars & louvres descending cleanly to the tail
  if (sp.fastback) {
    for (let x = 2; x <= 6; x++) {
      const zs = hood + 1 + Math.min(roof - hood - 1, Math.floor((x - 1) * 0.5));
      v.set(x, 1, zs, B); v.set(x, W - 2, zs, B);
      for (let y = 2; y <= W - 3; y++) v.set(x, y, zs, (x & 1) ? 0x1a1c22 : GL);
    }
  }
  // wheels (clean stock: no factory red mudflaps — mudflaps unlock via Tyres upgrades)
  for (const wx of [sp.wr, sp.wf]) for (const y of [0, W - 1]) {
    const h = 2 + lift;
    v.box(wx + 1, y, 0, wx + 4, y + 1, 1, TY);
    v.box(wx, y, 1, wx + 5, y + 1, h, TY);
    v.box(wx + 1, y, h, wx + 4, y + 1, h + 1, TY);
    v.set(wx + 2, y, 1 + (lift ? 1 : 0), RIM);
    if (o.rim === 1 || o.rim === 2 || o.rim === 4 || o.rim === 5) v.set(wx + 2, y, lift ? 1 : 2, RIM);
    if (o.rim === 3) { v.set(wx, y, 0, TY); v.set(wx + 4, y, 0, TY); }
    const yi = y === 0 ? 1 : W - 2;
    v.box(wx + 1, yi, 0, wx + 4, yi + 1, 1, TY);
    if (sp.wide) { v.box(wx - 1, y, h + 1, wx + 6, y + 1, h + 2, shadeCol(B, 0.82)); }
  }
  // livery
  const cy = (W - 1) / 2;
  v.paint((x, y, z, c, top, side) => {
    if (c !== B) return null;
    const a = pt.acc, a2 = pt.acc2 != null ? pt.acc2 : pt.acc;
    if (z === z0 && side) return DK;
    switch (pt.style) {
      case 'twin': if (top && (Math.abs(y - cy) > 0.9 && Math.abs(y - cy) < 3.1)) return a; break;
      case 'center': if (top) { const d = Math.abs(y - cy); if (d < 1.6) return a; if (d < 2.6) return a2; } break;
      case 'side': if (side && !top && z === z0 + 1) return a; if (side && !top && z === z0 + 2 && x < L * 0.6) return a2; if (top && z === roof) return shadeCol(B, 0.93); break;
      case 'split': { const lim = L * 0.42 + (z - z0) * 1.2; if (x < lim) return a; if (x < lim + 2 && (side || top)) return shadeCol(a, 1.35); } break;
      case 'roof': if (z >= roof - 1 && (top || z === roof)) return a; break;
      case 'band': if (top && ((x >= L - 8 && x <= L - 6) || (z === roof && x >= sp.cab0 + 3 && x <= sp.cab0 + 5))) return a; if (side && !top && x >= L - 8 && x <= L - 6) return a; break;
    }
    return null;
  });
  if (sp.trim != null) v.paint((x, y, z, c, top, side) => (c === B && side && !top && z === z0 + 1 && x > 1 && x < L - 2) ? sp.trim : null);
  // door plates
  const dm = Math.round((sp.cab0 + sp.cab1) / 2) - 1;
  for (const y of [0, W - 1]) for (let x = dm - 1; x <= dm + 2; x++) for (let z = z0 + 1; z <= hood; z++) v.set(x, y, z, (x === dm + 1 && z === z0 + 2) || (x === dm && z === hood) ? 0x22222a : 0xf7f5ee);
  // lights (differentiated per car personality)
  const fz = hood - (sp.nose > 2 ? 2 : 1), fx = L - 1;
  if (sp.coupe) {
    // Opalao SS: 4 distinct round/twin headlights and twin separated tail lamps
    for (const y of [1, 3, W - 4, W - 2]) v.set(fx, y, fz, HEAD, 2);
    for (const y of [2, 4, 5, 6, 7, 8, 9, W - 3]) if (y !== 1 && y !== 3 && y !== W - 4 && y !== W - 2) v.set(fx, y, fz, DK);
    for (const y of [1, 3, W - 4, W - 2]) v.set(0, y, hood - 1, TAIL, 2);
    for (const y of [2, W - 3]) v.set(0, y, hood - 1, DK);
  } else if (sp.fastback) {
    // Rebelde V8: recessed muscle headlights + wide full-bar tail lamps + factory twin chrome exhaust
    for (const y of [1, 2, W - 3, W - 2]) v.set(fx, y, fz, HEAD, 2);
    for (let y = 3; y <= W - 4; y++) v.set(fx, y, fz, 0x16181e);
    for (let y = 1; y <= W - 2; y++) v.set(0, y, hood - 1, (y === Math.floor(cy) || y === Math.ceil(cy)) ? DK : TAIL, 2);
    v.set(0, 2, z0, 0xd9dee5); v.set(0, W - 3, z0, 0xd9dee5);
  } else if (sp.gti) {
    // Gaivota Turbo: sporty grille with accent stripe, wide wraparound tail lamps & wraparound dark bumpers
    for (const y of [1, 2, W - 3, W - 2]) v.set(fx, y, fz, HEAD, 2);
    for (let y = 3; y <= W - 4; y++) v.set(fx, y, fz, DK);
    for (let y = 2; y <= W - 3; y++) v.set(fx, y, z0 + 1, pt.acc === B ? 0xd9372e : pt.acc);
    for (const y of [1, 2, 3, W - 4, W - 3, W - 2]) v.set(0, y, hood - 1, TAIL, 2);
    for (const y of [0, W - 1]) { v.set(L - 2, y, z0, 0x1a1c22); v.set(1, y, z0, 0x1a1c22); }
  } else {
    for (const y of [1, 2]) { v.set(fx, y, fz, HEAD, 2); v.set(fx, W - 1 - y, fz, HEAD, 2); }
    for (let y = 3; y <= W - 4; y++) v.set(fx, y, fz, DK);
    for (const y of [1, 2]) { v.set(0, y, hood - 1, TAIL, 2); v.set(0, W - 1 - y, hood - 1, TAIL, 2); if (hood - 2 > z0) { v.set(0, y, hood - 2, 0xa81d22, 2); v.set(0, W - 1 - y, hood - 2, 0xa81d22, 2); } }
  }
  for (let y = 1; y <= W - 2; y++) v.set(fx, y, z0, DK);
  for (let y = 1; y <= W - 2; y++) v.set(0, y, z0, DK);
  v.set(0, Math.floor(cy), z0 + 1, 0xf7f5ee); v.set(0, Math.ceil(cy), z0 + 1, 0xf7f5ee);
  // aero
  const rz = roof;
  if (sp.spoiler === 'lip') v.box(sp.cab0 - 1, 1, rz, sp.cab0 + 1, W - 1, rz + 1, DK);
  if (sp.spoiler === 'duck') v.box(0, 1, hood + 1, 2, W - 1, hood + 2, shadeCol(B, 0.78));
  if (sp.spoiler === 'wing' || sp.spoiler === 'bigwing') {
    const wz = sp.spoiler === 'bigwing' ? roof : roof - 1, wl = sp.spoiler === 'bigwing' ? 4 : 3;
    v.box(0, 0, wz, wl, W, wz + 1, pt.acc);
    for (const y of [2, W - 3]) for (let z = hood + 1; z < wz; z++) v.set(1, y, z, DK);
    for (const y of [0, W - 1]) v.box(0, y, wz - 1, wl, y + 1, wz + 1, DK);
  }
  if (sp.scoop) {
    v.box(sp.cab1 + 2, Math.floor(cy) - 1, hood + 1, L - 4, Math.ceil(cy) + 2, hood + 2, DK);
    v.box(L - 5, Math.floor(cy), hood + 1, L - 4, Math.ceil(cy) + 1, hood + 2, 0xd9372e);
  }
  if (sp.spare) { const cyy = Math.floor(cy); v.box(0, cyy - 2, hood - 2, 1, cyy + 3, hood + 3, TY); v.set(0, cyy, hood, RIM); v.set(0, cyy, hood + 1, RIM); }
  if (sp.spoiler === 'ladder') { // the famous roof ladder
    const AL = 0xc9ccd2, xa = sp.cab0 + 1, xb = sp.cab1 - 2;
    for (const y of [2, W - 3]) { v.box(xa, y, rz + 2, xb, y + 1, rz + 3, AL); v.set(xa + 1, y, rz + 1, 0x2c2c33); v.set(xb - 2, y, rz + 1, 0x2c2c33); }
    for (let x = xa; x < xb; x += 3) v.box(x, 3, rz + 2, x + 1, W - 3, rz + 3, AL);
  }
  if (sp.bumper != null) { for (let y = 0; y < W; y++) { v.set(L - 1, y, z0, sp.bumper); v.set(0, y, z0, sp.bumper); } }
  // door mirrors, so the car reads as a real car from above
  for (const y of [0, W - 1]) v.set(sp.cab1 - 1, y, hood + 1, sp.bumper === 0xd9dee5 ? 0xd9dee5 : DK);
  if (ride < 0 && !(sp.lift > 0)) for (let x = sp.wr + 5; x < sp.wf; x++) { v.set(x, 0, 0, DK); v.set(x, W - 1, 0, DK); }
  return v;
}

// round-backed beetle: built from blobs instead of boxes
function buildBeetleVox(sp, pt, o) {
  o = o || {};
  const TY = 0x16161b, CHR = 0xd9dee5, RIM = rimCol(CHR, o.rim), DK = 0x25252d, GL = 0x27364f, GLF = 0x3b5578, HEAD = 0xfff2b0, TAIL = 0xe0262c;
  const B = pt.body, L = sp.L, W = sp.W, cy = (W - 1) / 2 + 0.5;
  const v = new Vox(L, W, 12);
  v.ell(12.5, cy, 2, 11.6, 5.2, 4.4, B);            // tub and bonnet
  v.ell(10.5, cy, 4.6, 7.2, 4.9, 5.6, B);           // the round roof
  for (const wx of [sp.wr, sp.wf]) for (const y of [1.6, W - 1.6]) v.ell(wx + 2.5, y, 2.6, 3.7, 1.7, 2.6, B); // fenders
  v.cut(0, 0, 0, L, W, 1);
  v.box(6, 1, 1, sp.wf, W - 1, 2, DK);              // running boards
  for (const wx of [sp.wr, sp.wf]) for (const y of [0, W - 1]) {
    v.box(wx + 1, y, 0, wx + 4, y + 1, 1, TY); v.box(wx, y, 1, wx + 5, y + 1, 2, TY); v.box(wx + 1, y, 2, wx + 4, y + 1, 3, TY);
    v.set(wx + 2, y, 1, RIM);
    if (o.rim === 1 || o.rim === 2 || o.rim === 4 || o.rim === 5) v.set(wx + 2, y, 2, RIM);
    if (o.rim === 3) { v.set(wx, y, 0, TY); v.set(wx + 4, y, 0, TY); }
  }
  // glass: side windows with a pillar, windscreen and rear window
  v.paint((x, y, z, c, top, side) => {
    if (c !== B || z < 6) return null;
    if (x >= 14 && z <= 9) return GLF;
    if (x <= 6 && z <= 8 && z >= 6) return top ? GL : null;
    if (side && !top && z <= 8 && x !== 10) return GL;
    if (pt.style === 'center' && top && Math.abs(y + 0.5 - cy) < 1.3) return pt.acc;
    return null;
  });
  if (pt.style === 'center') v.paint((x, y, z, c, top) => (c === B && top && Math.abs(y + 0.5 - cy) < 1.3) ? pt.acc : null);
  // round headlights on the front fenders, tail lights on the rear ones
  for (const y of [1, 2, W - 3, W - 2]) {
    let xf = -1, xr = -1; for (let x = 0; x < L; x++) if (v.get(x, y, 3)) { if (xr < 0) xr = x; xf = x; }
    if (xf > 0) v.set(xf, y, 3, HEAD, 2); if (xr >= 0) v.set(xr, y, 3, TAIL, 2);
  }
  for (let y = 1; y < W - 1; y++) { v.set(L - 1, y, 2, CHR); v.set(0, y, 2, CHR); } // chrome bumpers
  for (let x = 2; x <= 4; x++) for (let y = 4; y <= W - 5; y += 2) if (v.get(x, y, 5)) v.set(x, y, 5, shadeCol(B, 0.75)); // engine lid vents
  for (const y of [0, W - 1]) for (let x = 9; x <= 11; x++) for (let z = 3; z <= 5; z++) v.set(x, y, z, z === 4 && x === 10 ? 0x22222a : 0xf7f5ee); // number plate
  for (const y of [1, W - 2]) v.set(14, y, 6, DK); // mirrors
  return v;
}
// bread-loaf van, two tone with the V on the nose
function buildKombiVox(sp, pt, o) {
  o = o || {};
  const TY = 0x16161b, CHR = 0xd9dee5, RIM = rimCol(CHR, o.rim), DK = 0x25252d, GL = 0x27364f, GLF = 0x3b5578, HEAD = 0xfff2b0, TAIL = 0xe0262c;
  const B = pt.body, U = pt.acc, L = sp.L, W = sp.W, cy = (W - 1) / 2;
  const v = new Vox(L, W, 16);
  v.box(0, 0, 1, L, W, 12, B);
  for (let z = 0; z < 13; z++) for (const [x, y] of [[0, 0], [0, W - 1], [L - 1, 0], [L - 1, W - 1]]) v.del(x, y, z);
  for (let x = 0; x < L; x++) { v.del(x, 0, 11); v.del(x, W - 1, 11); }
  v.cut(L - 1, 0, 10, L, W, 12); v.cut(0, 0, 11, 1, W, 12);
  for (const wx of [sp.wr, sp.wf]) for (const y of [0, W - 1]) {
    v.box(wx + 1, y, 0, wx + 4, y + 1, 1, TY); v.box(wx, y, 1, wx + 5, y + 1, 3, TY); v.box(wx + 1, y, 3, wx + 4, y + 1, 4, TY);
    v.set(wx + 2, y, 1, RIM); v.set(wx + 2, y, 2, RIM);
    if (o.rim === 3) { v.set(wx, y, 0, TY); v.set(wx + 4, y, 0, TY); }
  }
  v.paint((x, y, z, c, top, side) => {
    if (c !== B) return null;
    if (z === 1 && side) return DK;
    const front = x === L - 1;
    // windows: windscreen split in the middle, a row of side windows
    if (front && z >= 7 && z <= 9 && y >= 1 && y <= W - 2) return Math.abs(y - cy) < 0.6 ? U : GLF;
    if ((y === 0 || y === W - 1) && !top && z >= 7 && z <= 9 && x >= 2 && x <= L - 3) return (x % 4 === 1) ? U : GL;
    if (x === 0 && z >= 8 && z <= 9 && y >= 2 && y <= W - 3) return GL;
    if (top) return U;
    const vz = front ? 6 - Math.max(0, 3 - Math.abs(y - cy) * 0.75) : 6;
    return z >= vz ? U : null;
  });
  for (const y of [2, W - 3]) { v.set(L - 1, y, 4, HEAD, 2); v.set(0, y, 4, TAIL, 2); v.set(0, y, 5, 0xa81d22, 2); }
  for (let y = 1; y < W - 1; y++) { v.set(L - 1, y, 2, CHR); v.set(0, y, 2, CHR); }
  for (let z = 3; z <= 8; z++) v.set(13, W - 1, z, shadeCol(B, 0.8)); // sliding door line
  for (const y of [0, W - 1]) v.set(L - 3, y, 8, DK);
  return v;
}

// Brazilian beach buggy: open fibreglass tub, roll bar, spare wheel on the nose
function buildBugreVox(sp, pt, o) {
  o = o || {};
  const TY = 0x16161b, RIM = rimCol(0xd9dee5, o.rim), DK = 0x25252d, FR = 0x9a9aa6, B = pt.body, L = sp.L, W = sp.W, cy = (W - 1) / 2 + 0.5;
  const v = new Vox(L, W, 12);
  v.ell(L * 0.5, cy, 2, L * 0.5 - 1, W / 2 - 2.2, 3.4, B);          // the tub
  v.ell(L - 6, cy, 3, 5.5, W / 2 - 2.6, 2.4, B);                    // rounded nose
  v.cut(0, 0, 0, L, W, 1);
  v.cut(6, 3, 4, 15, W - 3, 8);                                     // open cockpit
  v.box(7, 4, 2, 10, W - 4, 4, DK); v.box(7, 4, 4, 8, W - 4, 6, DK); // seats
  v.box(11, 4, 3, 15, W - 4, 4, 0x3a3a42);                          // floor and dash
  v.set(14, Math.floor(cy) - 2, 5, DK); v.set(14, Math.floor(cy) - 2, 6, DK); // steering wheel
  v.box(0, 4, 2, 4, W - 4, 5, 0x55555f); v.box(1, 5, 5, 3, W - 5, 6, 0x8a8a96); // air-cooled engine out the back
  for (const y of [3, W - 4]) v.line(6, y, 3, 6, y, 9, FR);
  v.line(6, 3, 9, 6, W - 4, 9, FR);                                   // roll bar
  for (const wx of [sp.wr, sp.wf]) for (const y of [0, W - 2]) {
    const big = wx === sp.wr;
    v.box(wx + 1, y, 0, wx + 5, y + 2, 1, TY); v.box(wx, y, 1, wx + 6, y + 2, big ? 4 : 3, TY); v.box(wx + 1, y, big ? 4 : 3, wx + 5, y + 2, big ? 5 : 4, TY);
    v.set(wx + 2, y === 0 ? 0 : W - 1, 2, RIM); v.set(wx + 3, y === 0 ? 0 : W - 1, 2, RIM);
    if (o.rim === 3) { v.set(wx, y === 0 ? 0 : W - 1, 0, TY); v.set(wx + 5, y === 0 ? 0 : W - 1, 0, TY); }
  }
  v.cyl(L - 5, cy, 5, 7, 2.6, TY); v.set(L - 5, Math.floor(cy), 6, RIM); // spare wheel on the bonnet
  for (const y of [3, W - 4]) v.set(L - 1, y, 3, 0xfff2b0, 2);
  v.set(0, 3, 3, 0xe0262c, 2); v.set(0, W - 4, 3, 0xe0262c, 2);
  v.paint((x, y, z, c, top, side) => (c === B && side && !top && z === 2) ? pt.acc : null);
  return v;
}

// low fibreglass Brazilian sports coupe (Onça GT): smooth ellipsoids, flared fenders, pinched waist, pointed nose
function buildOncaVox(sp, pt, o) {
  o = o || {};
  const TY = 0x16161b, CHR = 0xd9dee5, RIM = rimCol(0x9a9aa6, o.rim), DK = 0x25252d, GL = 0x27364f, GLF = 0x3b5578, HEAD = 0xfff2b0, TAIL = 0xe0262c;
  const B = pt.body, L = sp.L, W = sp.W, cy = (W - 1) / 2 + 0.5;
  const v = new Vox(L, W, 10);
  // sleek low fuselage with pinched mid-waist and tapered nose
  v.ell(12.5, cy, 2.0, 12.2, 4.9, 2.4, B);
  v.ell(21.2, cy, 1.7, 5.5, 4.3, 1.9, B);
  v.ell(4.8, cy, 2.2, 4.6, 5.1, 2.2, B); // short muscular sports rear
  // flared fenders over all 4 wheels
  for (const wx of [sp.wr, sp.wf]) for (const y of [1.5, W - 1.5]) v.ell(wx + 2.5, y, 2.1, 3.6, 1.8, 2.0, B);
  // low teardrop sports cabin
  v.ell(11.4, cy, 3.6, 6.2, 4.3, 3.1, B);
  v.cut(0, 0, 0, L, W, 1);
  // dark rocker sills
  for (let x = sp.wr + 4; x <= sp.wf; x++) { v.set(x, 1, 1, DK); v.set(x, W - 2, 1, DK); }
  // wheels
  for (const wx of [sp.wr, sp.wf]) for (const y of [0, W - 1]) {
    v.box(wx + 1, y, 0, wx + 4, y + 1, 1, TY); v.box(wx, y, 1, wx + 5, y + 1, 2, TY); v.box(wx + 1, y, 2, wx + 4, y + 1, 3, TY);
    v.set(wx + 2, y, 1, RIM);
    if (o.rim === 1 || o.rim === 2 || o.rim === 4 || o.rim === 5) v.set(wx + 2, y, 2, RIM);
    if (o.rim === 3) { v.set(wx, y, 0, TY); v.set(wx + 4, y, 0, TY); }
  }
  // raked windscreen, side windows, fastback rear glass, and factory center stripe
  v.paint((x, y, z, c, top, side) => {
    if (c !== B) return null;
    if (z >= 4 && x >= 14 && x <= 17 && y >= 2 && y <= W - 3) return GLF;
    if (z >= 4 && z <= 5 && x >= 6 && x <= 8 && y >= 2 && y <= W - 3) return GL;
    if (side && !top && z >= 4 && z <= 5 && x >= 8 && x <= 14) return GL;
    if (pt.style === 'center' && top && Math.abs(y + 0.5 - cy) < 1.5) return pt.acc;
    return null;
  });
  // recessed headlights on the low nose & slim sports tail lights
  for (const y of [2, 3, W - 4, W - 3]) {
    let xf = -1; for (let x = L - 1; x >= 18; x--) if (v.get(x, y, 2)) { xf = x; break; }
    if (xf > 0) v.set(xf, y, 2, HEAD, 2);
  }
  for (const y of [2, 3, W - 4, W - 3]) v.set(1, y, 3, TAIL, 2);
  // slim chrome bumpers & rear twin tips
  for (let y = 2; y <= W - 3; y++) { v.set(L - 1, y, 1, CHR); v.set(0, y, 1, CHR); }
  v.set(0, 3, 1, 0x8a8f98); v.set(0, W - 4, 1, 0x8a8f98);
  // sporty mirrors & door plates
  for (const y of [1, W - 2]) v.set(15, y, 4, CHR);
  for (const y of [1, W - 2]) for (let x = 10; x <= 12; x++) for (let z = 2; z <= 3; z++) v.set(x, y, z, (x === 11 && z === 2) ? 0x22222a : 0xf7f5ee);
  return v;
}

// classic farm 4x4 jeep (Sertanejo 4x4): narrow bonnet, open front fenders, tall grille, bull bar, contrast hardtop & rear spare
function buildSertanejoVox(sp, pt, o) {
  o = o || {};
  const TY = 0x16161b, RIM = rimCol(0x9a9aa6, o.rim), DK = 0x25252d, GL = 0x27364f, GLF = 0x3b5578, HEAD = 0xfff2b0, TAIL = 0xe0262c;
  const B = pt.body, U = pt.acc, L = sp.L, W = sp.W, cy = (W - 1) / 2;
  const z0 = 2, hood = 6, roof = 12;
  const v = new Vox(L, W, roof + 4);
  // rear tub (full width) + narrow front bonnet leaving open flat fenders on the sides
  v.box(1, 0, z0, 16, W, hood + 1, B);
  v.box(16, 2, z0, L - 1, W - 2, hood + 1, B);
  // open flat front fenders above front wheels
  for (const y of [0, 1, W - 2, W - 1]) v.box(17, y, hood - 1, L - 1, y + 1, hood, B);
  // tall vertical front grille + bull bar
  v.box(L - 2, 2, z0 + 1, L - 1, W - 2, hood + 1, DK);
  for (let y = 4; y <= W - 5; y += 2) v.box(L - 2, y, z0 + 2, L - 1, y + 1, hood, 0x3a3d46);
  for (const y of [2, W - 3]) v.set(L - 2, y, hood - 1, HEAD, 2);
  v.box(L - 1, 2, z0, L, W - 2, z0 + 1, 0x1e2026); // heavy bumper
  for (const y of [3, W - 4]) v.box(L - 1, y, z0, L, y + 1, hood, 0x1e2026); // bull bar uprights
  v.box(L - 1, 3, hood - 1, L, W - 3, hood, 0x1e2026); // bull bar crossbar
  // boxy contrast hardtop cabin
  for (let z = hood + 1; z <= roof; z++) {
    for (let x = 1; x <= 15; x++) for (let y = 1; y <= W - 2; y++) {
      const ex = x === 1 || x === 15, ey = y === 1 || y === W - 2;
      let c = z >= roof - 1 ? U : (ex && ey) || (ey && x === 8) ? B : (x === 15 && !ey ? GLF : GL);
      if (z === roof - 1 && (ex || ey)) c = U;
      v.set(x, y, z, c);
    }
  }
  // wheels (big off-road tyres with lift)
  for (const wx of [sp.wr, sp.wf]) for (const y of [0, W - 1]) {
    v.box(wx + 1, y, 0, wx + 4, y + 1, 1, TY);
    v.box(wx, y, 1, wx + 5, y + 1, 3, TY);
    v.box(wx + 1, y, 3, wx + 4, y + 1, 4, TY);
    v.set(wx + 2, y, 2, RIM);
    if (o.rim === 1 || o.rim === 2 || o.rim === 4 || o.rim === 5) v.set(wx + 2, y, 1, RIM);
    if (o.rim === 3) { v.set(wx, y, 0, TY); v.set(wx + 4, y, 0, TY); }
    const yi = y === 0 ? 1 : W - 2;
    v.box(wx + 1, yi, 0, wx + 4, yi + 1, 1, TY);
  }
  // big rear-mounted spare tyre, tail lights, rear bumper & side mirrors
  const cyy = Math.floor(cy);
  v.box(0, cyy - 2, hood - 2, 1, cyy + 3, hood + 3, TY);
  v.set(0, cyy, hood, RIM); v.set(0, cyy + 1, hood, RIM);
  for (const y of [1, W - 2]) { v.set(1, y, hood - 1, TAIL, 2); v.set(1, y, hood - 2, 0xa81d22, 2); }
  for (let y = 1; y <= W - 2; y++) v.set(1, y, z0, DK);
  for (const y of [0, W - 1]) v.set(15, y, hood + 1, DK);
  for (const y of [0, W - 1]) for (let x = 9; x <= 12; x++) for (let z = z0 + 1; z <= hood - 1; z++) v.set(x, y, z, (x === 10 && z === z0 + 2) ? 0x22222a : 0xf7f5ee);
  return v;
}

const _carModelCache = {};
// knocks show on the car: dented corners, broken lamps, cracked glass, scraped paint (level 0 to 3)
function damageVox(v, lvl, seed, sp) {
  const L = v.sx, W = v.sy, GLS = { 0x3b5578: 1, 0x27364f: 1, 0x1e2c44: 1, 0x6b8eb8: 1, 0x9bc0e6: 1 }, LAMP = { 0xfff2b0: 1, 0xfffbe0: 1 };
  const lift = (sp && sp.lift) || 0, z0 = 1 + lift, hood = (sp && sp.hood != null) ? sp.hood + lift : 5;
  const zMin = Math.max(1, z0), zCap = Math.min(6, hood);
  const bite = (x0, x1, yA, yB, zMax) => { const zm = Math.min(zMax, zCap); for (let z = zMin; z <= zm; z++) for (let y = yA; y <= yB; y++) for (let x = x0; x <= x1; x++) if (v.get(x, y, z) && hashf(x, y, seed + z) < 0.7) v.del(x, y, z); };
  // front corner first, then the other front corner and the rear
  const fl = hashf(seed, 1, 3) < 0.5;
  if (lvl >= 1) bite(L - 1 - lvl, L - 1, fl ? 0 : W - 1 - lvl, fl ? lvl : W - 1, 6);
  if (lvl >= 2) bite(0, lvl - 1, fl ? W - lvl : 0, fl ? W - 1 : lvl - 1, 6);
  if (lvl >= 3) bite(L - 3, L - 1, fl ? W - 3 : 0, fl ? W - 1 : 2, 5);
  for (let i = 0; i < v.c.length; i++) {
    if (!v.f[i]) continue;
    const x = i % L, y = Math.floor(i / L) % W, z = Math.floor(i / (L * W)), c = v.c[i], h = hashf(x * 3 + z, y * 5, seed);
    if (LAMP[c] && (lvl >= 2 || (fl ? y < W / 2 : y >= W / 2)) && x > L / 2) { v.c[i] = 0x3a3a42; v.f[i] = 1; }
    else if (GLS[c] && h < 0.16 * lvl) v.c[i] = h < 0.06 * lvl ? 0xdfe8f0 : 0x8ea4bd;
    else if (v.f[i] === 1 && h < 0.05 * lvl && z > 0) v.c[i] = shadeCol(c, 0.62);
    else if (v.f[i] === 1 && h > 1 - 0.04 * lvl && z > 0) v.c[i] = 0x8a8f98;
  }
  return v;
}
function applyUpgradesVox(v, sp, up) {
  if (!up || (!up.e && !up.t && !up.s)) return v;
  const L = v.sx, W = v.sy, cy = (W - 1) / 2;
  let top = 0;
  for (let z = v.sz - 1; z >= 0 && !top; z--) for (let x = 0; x < L && !top; x++) if (v.get(x, Math.round(cy), z)) top = z;
  const z0 = 1 + (sp.lift || 0);
  // Engine lv2+: twin chrome exhaust tips at the rear
  if (up.e >= 2) {
    v.set(0, 2, z0, 0xd9dee5); v.set(0, W - 3, z0, 0xd9dee5);
  }
  // Engine lv3: auxiliary rally light bar on roof/front (4 distinct symmetric lamps)
  if (up.e >= 3 && top + 1 < v.sz) {
    let lx = Math.round(L * 0.6);
    for (let x = L - 2; x > 2; x--) if (v.get(x, Math.round(cy), top)) { lx = x; break; }
    const ys = W % 2 ? [Math.max(2, cy - 3), cy - 1, cy + 1, Math.min(W - 3, cy + 3)] : [Math.max(2, Math.floor(cy) - 2), Math.floor(cy), Math.ceil(cy), Math.min(W - 3, Math.ceil(cy) + 2)];
    for (const y of ys) v.set(lx, y, top + 1, 0xfffbe0, 2);
  }
  // Tyres lv2+: rally mudflaps behind wheels
  if (up.t >= 2) {
    const flC = up.t >= 3 ? 0xd9372e : 0x25252d;
    for (const wx of [sp.wr, sp.wf]) if (wx > 0) for (const y of [0, W - 1]) {
      v.set(wx - 1, y, 0, flC); v.set(wx - 1, y, 1, flC);
    }
  }
  // Suspension lv2+: rally roll bar / roof bar accent
  if (up.s >= 2 && top + 1 < v.sz && !sp.kombi && sp.spoiler !== 'ladder') {
    const barC = up.s >= 3 ? 0xf2c230 : 0xd9372e;
    let rx = Math.round(L * 0.42);
    for (let x = 2; x < L - 2; x++) if (v.get(x, Math.round(cy), top)) { rx = x + 1; break; }
    for (let y = 2; y <= W - 3; y++) v.set(rx, y, top + 1, barC);
  }
  return v;
}
function carModel(id, paintIdx, dmg, cu, up) {
  if (!CAR_BY_ID[id]) id = OLD_CAR[id] || 'besouro';
  const sp = CAR_BY_ID[id];
  paintIdx = (((paintIdx | 0) % sp.paints.length) + sp.paints.length) % sp.paints.length;
  dmg = dmg || 0;
  if (!up && cu && typeof upOf === 'function') up = upOf(id);
  const rim = cu ? (cu.rim | 0) : 0, ride = 0; // ride height was taken out of the shop (v11)
  const cuk = cu ? [cu.stripe || 'auto', cu.sticker || 0, cu.food || 0, rim, ride].join('.') : '';
  const upk = up && (up.e || up.t || up.s) ? (up.e | 0) + '.' + (up.t | 0) + '.' + (up.s | 0) : '';
  const key = id + ':' + paintIdx + (dmg ? ':d' + dmg : '') + (cuk && cuk !== 'auto.0.0.0.0' ? ':c' + cuk : '') + (upk ? ':u' + upk : '');
  if (!_carModelCache[key]) {
    const keys = Object.keys(_carModelCache);
    if (keys.length >= 24) {
      const old = keys[0];
      if (typeof disposeModel === 'function') disposeModel(_carModelCache[old]);
      delete _carModelCache[old];
    }
    const pt = sp.paints[paintIdx];
    let vx = buildCarVox(sp, pt, { rim, ride });
    if (typeof custVox === 'function' && cu && ((cu.stripe && cu.stripe !== 'auto') || cu.sticker || cu.food)) vx = custVox(vx, sp, pt, cu);
    vx = polishCarVox(vx, sp, pt);
    if (upk) vx = applyUpgradesVox(vx, sp, up);
    if (dmg) vx = damageVox(vx, dmg, (id.length * 31 + paintIdx * 7) | 0, sp);
    const m = vx.toModel({ noGround: true });
    m.name = key; m.live = true;
    _carModelCache[key] = m;
  }
  return _carModelCache[key];
}

const CUST_ROWS = () => {
  const pt = LANG === 'pt';
  const rows = [
    ['rim', pt ? 'Rodas' : 'Wheels', [[0, 'Original'], [1, pt ? 'Esportivas' : 'Sport'], [2, pt ? 'Douradas' : 'Gold'], [3, 'Off-road'], [4, pt ? '★ Ouro Fosco' : '★ Matte Gold'], [5, pt ? '★ Platina' : '★ Platinum']]],
    ['stripe', pt ? 'Faixas' : 'Stripes', [['auto', 'Original'], ['none', pt ? 'Sem' : 'None'], ['center', pt ? 'Central' : 'Centre'], ['twin', pt ? 'Dupla' : 'Twin'], ['side', pt ? 'Lateral' : 'Side'], ['champ', pt ? '★ Platina' : '★ Platinum']]],
    ['sticker', pt ? 'Adesivo' : 'Sticker', [[0, pt ? 'Nenhum' : 'None'], [1, pt ? 'Número' : 'Number'], [2, pt ? 'Bandeira' : 'Flag'], [3, pt ? 'Chamas' : 'Flames'], [6, pt ? 'Raio' : 'Bolt'], [7, pt ? 'Caveira de Boi' : 'Bull Skull'], [8, pt ? 'Ipê Amarelo' : 'Golden Ipê'], [9, pt ? 'Onça' : 'Jaguar'], [4, pt ? '★ Brasil Campeão' : '★ Brazil Champion'], [5, pt ? '★ Estrela Fuga' : '★ Outlaw Star']]],
  ];
  return rows;
};
function upStat(id, k, lv) {
  const b = CAR_BY_ID[id];
  if (k === 'e') return clamp((b.power * (1 + 0.045 * lv) - 0.7) / 0.68, 0.04, 1);
  if (k === 't') return clamp((b.grip * (1 + 0.025 * lv) - 0.85) / 0.30, 0.04, 1);
  return clamp((b.loose * (1 + 0.05 * lv) - 0.85) / 0.65, 0.04, 1);
}
function upBar(id, k, lv) {
  const pt = LANG === 'pt', a = upStat(id, k, lv), n = lv < 3 ? upStat(id, k, lv + 1) : a, nm = { e: pt ? 'Potência' : 'Power', t: pt ? 'Aderência' : 'Grip', s: pt ? 'Terra' : 'Loose' }[k];
  return '<div class="ba"><i style="width:' + (a * 100).toFixed(1) + '%"></i>' + (n > a ? '<em style="left:' + (a * 100).toFixed(1) + '%;width:' + ((n - a) * 100).toFixed(1) + '%"></em>' : '') + '</div><small class="bat">' + nm + ' ' + Math.round(a * 100) + (n > a ? ' → <b>' + Math.round(n * 100) + '</b>' : '') + '</small>';
}
function paintRow(id) {
  const sp = CAR_BY_ID[id], cur = Save.d.paint[id] || 0, hx = (c) => '#' + c.toString(16).padStart(6, '0');
  return '<div class="custrow"><b>' + (LANG === 'pt' ? 'Pintura' : 'Paint') + '</b><div class="cseg">' + sp.paints.map((p, i) => '<button class="sw' + (i === cur ? ' on' : '') + (custOwned(id, 'paint', i) ? '' : ' lock') + '" data-a="wpaint" data-v="' + i + '" style="background:linear-gradient(135deg,' + hx(p.body) + ' 0 60%,' + hx(p.acc) + ' 60%)" aria-label="Paint ' + (i + 1) + '">' + custTag(id, 'paint', i) + '</button>').join('') + '</div></div>';
}
let custOpen = false;
const DAILY_POOL = [
  ['stage', 2, 'Termine 2 etapas', 'Finish 2 stages'], ['gate', 5, 'Passe por 5 portões de derrapagem', 'Slide through 5 drift gates'], ['racha', 1, 'Ganhe um racha', 'Win a street race'],
  ['jump', 1, 'Faça um salto nota 6 ou mais', 'Score 6 or more on a jump'], ['radar', 1, 'Passe no radar da praia acima de 110 km/h', 'Hit the beach radar above 110 km/h'],
  ['medal', 1, 'Ganhe uma medalha de ouro', 'Win a gold medal'], ['drift', 3, 'Faça 3 combos de derrapagem x5', 'Land 3 drift combos of x5'],
  ['end2', 1, 'Percorra 2 km na Estrada Sem Fim', 'Drive 2 km on the Endless Road'], ['evade', 2, 'Despiste 2 viaturas no Modo Fuga', 'Evade 2 cruisers in Chase mode'],
  ['perfect', 5, 'Acerte 5 saídas PERFECT', 'Land 5 PERFECT drift exits'],
];
function dayKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function dailyGoals() {
  const d = Save.d, day = dayKey();
  if (d.daily && d.daily.g && d.daily.g.some(x => !DAILY_POOL.some(p => p[0] === x.k))) d.daily = null; // goals that no longer exist (workshop customers)
  if (!d.daily || d.daily.day !== day) { let h = 0; for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0; const pool = DAILY_POOL.slice(), g = [];
    while (g.length < 3) { h = (h * 1103515245 + 12345) >>> 0; const p = pool.splice(h % pool.length, 1)[0]; g.push({ k: p[0], need: p[1], n: 0 }); }
    d.daily = { day, g, bonus: 0 }; Save.store(); }
  return d.daily;
}
function dailyHit(k, amt) {
  if (typeof Save === 'undefined') return; const D = dailyGoals(); let ch = false;
  for (const g of D.g) if (g.k === k && g.n < g.need) { g.n = Math.min(g.need, g.n + (amt || 1)); ch = true; if (g.n >= g.need) { Save.d.credits += 150; if (hasUI) UI.toast((LANG === 'pt' ? 'Meta do dia +150 CR' : 'Daily goal +150 CR')); } }
  if (ch && !D.bonus && D.g.every(g => g.n >= g.need)) { D.bonus = 1; Save.d.credits += 300; if (hasUI) setTimeout(() => UI.toast(LANG === 'pt' ? 'Todas as metas! +300 CR' : 'All goals! +300 CR'), 1900); }
  if (ch) Save.store();
}
function dailyPanel() {
  const D = dailyGoals(), pt = LANG === 'pt';
  return '<div class="daily"><b>' + (pt ? 'Metas do dia · 150 CR cada' : 'Daily goals · 150 CR each') + '</b>' + D.g.map(g => { const p = DAILY_POOL.find(x => x[0] === g.k); if (!p) return ''; return '<div class="' + (g.n >= g.need ? 'ok' : '') + '"><span>' + (g.n >= g.need ? '✓ ' : '') + p[pt ? 2 : 3] + '</span><em>' + g.n + '/' + g.need + '</em></div>'; }).join('') + '</div>';
}
// every car is good at something
const PERKS = {
  besouro: ['Valente: perde menos velocidade e amassa menos quando bate', 'Tough: loses less speed and takes less damage in knocks'],
  quadrado: ['A escada no teto dá +4% de velocidade final (não pergunte como)', 'The ladder on the roof gives +4% top speed (do not ask how)'],
  kombosa: ['+30% de créditos no mapa aberto e não perde ritmo em terreno ruim', '+30% credits in free roam, and keeps its pace on rough ground'],
  gaivota: ['Rei do asfalto e do paralelepípedo: mais aderência neles', 'King of tarmac and cobbles: more grip on them'],
  opalao: ['Derrapagens rendem 25% mais pontos', 'Slides score 25% more drift points'],
  sertanejo: ['Metade do arrasto na lama, na água e fora da estrada', 'Half the drag in mud, water and off the road'],
  bugre: ['Salta mais alto e flutua na areia', 'Jumps higher and floats over sand'],
  rebelde: ['A maior velocidade final do jogo. Freie antes', 'The highest top speed in the game. Brake early'],
  onca: ['Baixo e colado no chão: a maior aderência de todos', 'Low and glued to the road: the most grip of all'],
};
const perkOf = (id) => PERKS[id] ? PERKS[id][LANG === 'pt' ? 0 : 1] : '';
function stagePerkMeta(st) {
  if (st._perkMeta) return st._perkMeta;
  const surfs = new Set(), c = st.country || {};
  if (c.surf) surfs.add(c.surf);
  if (st.surfs) for (const s of st.surfs) surfs.add(s);
  let water = false, jumps = false;
  if (st.script) {
    for (const tok of st.script.trim().split(/\s+/)) {
      if (tok[0] === 't') surfs.add(tok.slice(1));
      else if (tok === 'f') water = true;
      else if (tok === 'j') jumps = true;
    }
  }
  return (st._perkMeta = { surfs, water, jumps });
}
function perkHere(id, st) { // true when this stage's ground suits the car's perk
  if (!st) return false;
  const m = stagePerkMeta(st);
  if (id === 'gaivota') return m.surfs.has('tarmac') || m.surfs.has('cobble');
  if (id === 'sertanejo') return m.surfs.has('mud') || m.surfs.has('water') || m.water;
  if (id === 'kombosa') return !!st.free;
  if (id === 'bugre') return m.surfs.has('sand') || m.jumps;
  return true;
}
function perkLine(id, st) { const pt = LANG === 'pt', c = CAR_BY_ID[id]; return '★ ' + (c ? c.name + ': ' : '') + perkOf(id) + (st && perkHere(id, st) ? (pt ? ' · bônus ativo nesta etapa' : ' · perk active on this stage') : ''); }
const CUST_PRICE = { paint: 1500, rim: [0, 400, 700, 600, 0, 0], stripe: { auto: 0, none: 300, center: 800, twin: 800, side: 800, champ: 0 }, sticker: [0, 900, 1200, 1500, 0, 0, 1100, 1600, 1600, 1800], food: [0, 3000] };
const crFmt = (n) => Math.round(n).toLocaleString(LANG === 'pt' ? 'pt-BR' : 'en-GB');
// prestige cosmetics: free, but only unlocked by achievements. Returns the requirement while locked, '' once earned (or for normal options)
function custLock(k, v) {
  if (typeof Save === 'undefined' || !Save.d) return '';
  const pt = LANG === 'pt', d = Save.d;
  if (k === 'rim' && +v === 4) {
    const ok = typeof COUNTRIES !== 'undefined' && COUNTRIES.some(c => { const core = typeof coreStages === 'function' ? coreStages(c) : c.stages.filter(s => !s.bonus); return core.length && core.every(s => d.best[s.id] && (d.best[s.id].medal || 0) >= 3); });
    return ok ? '' : (pt ? '3 ouros em 1 país' : '3 golds in 1 country');
  }
  if (k === 'rim' && +v === 5) {
    const ok = typeof medalCount === 'function' && (medalCount().p || 0) >= 15;
    return ok ? '' : (pt ? '15 Platinas' : '15 Platinums');
  }
  if (k === 'stripe' && String(v) === 'champ') {
    const ok = typeof medalCount === 'function' && (medalCount().p || 0) >= 5;
    return ok ? '' : (pt ? '5 Platinas' : '5 Platinums');
  }
  if (k === 'sticker' && +v === 4) {
    if (d.prestige && d.prestige.brWin) return '';
    const ok = typeof COUNTRIES !== 'undefined' && typeof rallyPos === 'function' && rallyPos(COUNTRIES[0]) === 1;
    if (ok) { d.prestige = d.prestige || {}; d.prestige.brWin = 1; Save.store(); }
    return ok ? '' : (pt ? 'Vença o Rali Brasil' : 'Win Rali Brasil');
  }
  if (k === 'sticker' && +v === 5) {
    const ok = ((d.fuga || {}).bestEvaded || 0) >= 5 || !!(d.ach && d.ach.fuga5);
    return ok ? '' : (pt ? '5 viaturas no Fuga' : '5 cruisers in Chase');
  }
  return '';
}
function custPrice(k, v) { if (k === 'paint') return +v >= 2 ? CUST_PRICE.paint : 0; const t = CUST_PRICE[k]; if (!t) return 0; return (Array.isArray(t) ? t[+v] : t[String(v)]) || 0; }
function custOwned(id, k, v) {
  if (custLock(k, v)) return false;
  if (!custPrice(k, v)) return true;
  if (k === 'paint' ? (Save.d.paint[id] || 0) === +v : String(custOf(id)[k]) === String(v)) return true; // already on the car from an older save
  return !!((Save.d.custOwn || {})[id + ':' + k + ':' + v]);
}
function custBuy(id, k, v) { // true when the option can be used now
  const lock = custLock(k, v);
  if (lock) { Audio2.deny(); if (typeof hasUI !== 'undefined' && hasUI) UI.toast('🔒 ' + lock); return false; }
  if (custOwned(id, k, v)) return true;
  const c = custPrice(k, v);
  if (Save.d.credits < c) { Audio2.deny(); if (typeof hasUI !== 'undefined' && hasUI) UI.toast((LANG === 'pt' ? 'Faltam ' : 'Short by ') + crFmt(c - Save.d.credits) + ' CR'); return false; }
  Save.d.credits -= c; Save.d.custOwn = Save.d.custOwn || {}; Save.d.custOwn[id + ':' + k + ':' + v] = 1; Save.store(); document.querySelectorAll('.bar .credits').forEach(e => { e.innerHTML = crFmt(Save.d.credits) + '<small>CR</small>'; }); Audio2.buy(); if (typeof hasUI !== 'undefined' && hasUI) UI.toast((LANG === 'pt' ? 'Comprado: −' : 'Bought: −') + crFmt(c) + ' CR'); return true;
}
function custTag(id, k, v) { const lock = custLock(k, v); if (lock) return '<small class="cpr lockreq">🔒 ' + lock + '</small>'; return custOwned(id, k, v) ? '' : '<small class="cpr">' + crFmt(custPrice(k, v)) + '</small>'; }
function custPanel(id, flat) {
  const cu = custOf(id), pt = LANG === 'pt', rows = CUST_ROWS();
  if (id === 'kombosa') rows.push(['food', 'Food truck', [[0, pt ? 'Não' : 'No'], [1, pt ? 'Sim' : 'Yes']]]);
  return (flat ? '<p class="shophint">' + (pt ? 'O visual de fábrica é grátis. Cada opção nova é paga uma vez e fica sua.' : 'The factory look is free. Each new option is paid for once and stays yours.') + '</p>' : '<details class="custd"' + (custOpen ? ' open' : '') + '><summary><h3 class="custh">' + (pt ? 'Personalizar' : 'Customise') + '<small>' + (pt ? 'visual de fábrica é grátis' : 'factory look is free') + '</small></h3></summary>') + '<div class="cust panel">' + paintRow(id) + rows.map(r => '<div class="custrow"><b>' + r[1] + '</b><div class="cseg">' + r[2].map(o => '<button data-a="cust" data-k="' + r[0] + '" data-v="' + o[0] + '"' + (String(cu[r[0]]) === String(o[0]) ? ' class="on"' : '') + '>' + o[1] + custTag(id, r[0], o[0]) + '</button>').join('') + '</div></div>').join('') + '</div>' + (flat ? '' : '</details>');
}
let _policeModel = null;
function policeCarModel() {
  if (_policeModel) return _policeModel;
  const sp = CAR_BY_ID.opalao || CARS[0];
  const pt = { body: 0x181b22, acc: 0xf4f6f9, style: 'none' };
  const v = buildCarVox(sp, pt, {});
  const L = v.sx, W = v.sy, cy = Math.floor(W / 2);
  let top = 0; for (let z = v.sz - 1; z >= 0 && !top; z--) for (let x = 0; x < L && !top; x++) if (v.get(x, cy, z)) top = z;
  // black-and-white livery: white doors and roof, black hood and trunk
  v.paint((x, y, z, c) => (c === 0x181b22 && ((x >= Math.floor(L * 0.28) && x <= Math.floor(L * 0.68) && z >= 2) || z >= top - 1)) ? 0xf4f6f9 : null);
  polishCarVox(v, sp, pt);
  // roof lightbar (red left, white centre, blue right)
  const lx = Math.floor(L * 0.48), lz = Math.min(v.sz - 1, top + 1);
  for (let y = Math.max(2, cy - 3); y <= Math.min(W - 3, cy + 3); y++) {
    const col = y < cy ? 0xff2828 : y > cy ? 0x2468ff : 0xf4f6f9;
    v.set(lx, y, lz, col, 2);
    if (lx + 1 < L) v.set(lx + 1, y, lz, col, 2);
  }
  const m = v.toModel({ noGround: true });
  m.name = 'police';
  if (typeof bakeModel === 'function') bakeModel(m, 48);
  _policeModel = m;
  return _policeModel;
}
