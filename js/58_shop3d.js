'use strict';
// ---------- the workshop in smooth 3D (three.js): the car drives in, goes up on the lift, the hood opens on the engine, wheels come off ----------
const _pf = { x: 0, y: 0, a: 0 }, _cq = { x: 0, y: 0, a: 0 };
let _cueFont = null;
function drawCue(ctx, world, cue, car) {
  const tr = world.track; trackPoint(tr, cue.i - 2, 0, _cq);
  const x = scrX(_cq.x, _cq.y), y = scrY(_cq.x, _cq.y); trackPoint(tr, cue.i + 3, 0, _pf);
  const ang = Math.atan2(scrY(_pf.x, _pf.y) - y, scrX(_pf.x, _pf.y) - x) + cue.dir * Math.PI / 2;
  const pulse = 0.55 + 0.25 * Math.sin(performance.now() / 120);
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.globalAlpha = pulse; ctx.fillStyle = '#ff5a1f'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  for (const o of [-9, 7]) { ctx.beginPath(); ctx.moveTo(o + 10, 0); ctx.lineTo(o - 4, -11); ctx.lineTo(o - 4, -5); ctx.lineTo(o + 3, 0); ctx.lineTo(o - 4, 5); ctx.lineTo(o - 4, 11); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.restore();
  if (cue.hp && car.speed > 95 * spdK() / SPD_BASE * 0.85) { ctx.save(); ctx.globalAlpha = 0.6 + 0.4 * Math.sin(performance.now() / 90); if (!_cueFont) _cueFont = '700 13px ' + (getComputedStyle(document.body).fontFamily || 'sans-serif'); ctx.font = _cueFont; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#15171c'; ctx.fillStyle = '#ff5a1f';
    const tx = LANG === 'pt' ? 'FREIE' : 'BRAKE'; ctx.strokeText(tx, Math.round(x), Math.round(y) - 18); ctx.fillText(tx, Math.round(x), Math.round(y) - 18); ctx.restore(); }
}
const Shop3D = (() => {
  const T3 = window.THREE;
  let parts = null, mech = null, R = null, scene = null, cam = null, el = null, failed = false, carG = null, carKey = '', lift = null, P = null, mats = null;
  let _lastW = 0, _lastH = 0, _lastDpr = 0, envRT = null, wallPosters = [], ctxLost = false, releasing = false;
  const cs = { yaw: 0.85, pitch: 0.3, dist: 7.6, tx: 0, ty: 0.75, tz: 0, dragYaw: 0, dragPitch: 0 };
  const S = { focus: null, ft: 0, buy: 0, lift: 0, hood: 0, wheelOut: 0, swap: 0, bounce: 0, pop: 0, rev: 0, lamps: 0, hoodOpen: 0, fx: null, buyFx: 0 };
  let drag = null;
  const V3 = (x, y, z) => new T3.Vector3(x, y, z);

  // ----- materials -----
  function makeMats() {
    const M = (o) => new T3.MeshStandardMaterial(o);
    return {
      tyre: M({ color: 0x1b1b1e, roughness: 0.92 }), rim: M({ color: 0xc9ced6, metalness: 0.85, roughness: 0.28 }), chrome: M({ color: 0xe8ecf2, metalness: 1, roughness: 0.12 }),
      dark: M({ color: 0x2a2b30, roughness: 0.7, metalness: 0.2 }), black: M({ color: 0x111114, roughness: 0.6 }), glass: new T3.MeshPhysicalMaterial({ color: 0x22303c, roughness: 0.04, metalness: 0.2, clearcoat: 1, transparent: true, opacity: 0.45, depthWrite: false, side: T3.DoubleSide }),
      steel: M({ color: 0x8d939c, metalness: 0.8, roughness: 0.35 }), alu: M({ color: 0xb8bcc2, metalness: 0.7, roughness: 0.4 }), iron: M({ color: 0x4b4e55, metalness: 0.5, roughness: 0.6 }),
      red: M({ color: 0xc8231d, roughness: 0.35, metalness: 0.2 }), blue: M({ color: 0x1f5fc0, roughness: 0.4, metalness: 0.2 }), yellow: M({ color: 0xf2c230, roughness: 0.45 }),
      orange: M({ color: 0xe8752a, roughness: 0.45 }), lamp: M({ color: 0xfff4d0, emissive: 0xfff1c4, emissiveIntensity: 0.9 }), tail: M({ color: 0xa01010, emissive: 0x500000, roughness: 0.3 }),
      seat: M({ color: 0x3a2a22, roughness: 0.85 }), wire: M({ color: 0x2b6fd8, roughness: 0.5 }), copper: M({ color: 0xb8733a, metalness: 0.8, roughness: 0.3 }),
      bay: M({ color: 0x24252a, roughness: 0.8, metalness: 0.3 }), white: M({ color: 0xf2f0ea, roughness: 0.5, metalness: 0.2 }),
      // v10i: headlamps of their own (the ceiling lamps keep mats.lamp), amber indicators, arch liners, rim barrels, cabin trim
      head: M({ color: 0xfff6dc, emissive: 0xfff1c4, emissiveIntensity: 0.5, roughness: 0.1, metalness: 0.3 }), amber: M({ color: 0xe8901a, emissive: 0x7a3a00, emissiveIntensity: 0.6, roughness: 0.3 }),
      well: M({ color: 0x0c0c0e, roughness: 0.95, side: T3.DoubleSide }), barrel: M({ color: 0x55585f, metalness: 0.7, roughness: 0.4, side: T3.DoubleSide }),
      dash: M({ color: 0x1c1d22, roughness: 0.75 }), trim: M({ color: 0x2a2620, roughness: 0.9 }),
    };
  }
  const paintCache = {};
  function paintMat(col) { if (paintCache[col]) return paintCache[col]; const c = new T3.Color(col), g = (c.r + c.g + c.b) / 3; c.lerp(new T3.Color(g, g, g), 0.1); return (paintCache[col] = new T3.MeshPhysicalMaterial({ color: c, roughness: 0.38, metalness: 0.28, clearcoat: 1, clearcoatRoughness: 0.07, side: T3.DoubleSide })); }

  // ----- the cars: real-world sizes in metres. x runs from the rear (0) to the nose (L), z is height -----
  // top: the body's upper line rear -> front; gh: the glasshouse outline; bay: where the engine sits and which end
  const SHAPES = {
    besouro: { L: 4.08, W: 1.54, r: 0.33, tw: 0.17, xr: 0.78, xf: 3.18, clr: 0.24, eng: 'boxer', bay: [0.1, 0.78, 'r'], bf: 0.3,
      top: [[0, 0.5], [0.08, 0.7], [0.3, 0.86], [0.62, 0.97], [1.0, 1.0], [2.85, 1.0], [3.2, 0.95], [3.55, 0.85], [3.85, 0.7], [4.02, 0.56], [4.08, 0.46]],
      gh: [[0.62, 0.97], [0.95, 1.3], [1.4, 1.48], [2.05, 1.5], [2.5, 1.38], [2.95, 1.0]], ghW: 0.8, round: 1, bump: 'chrome', lights: 'round', fenders: 1 },
    quadrado: { L: 3.82, W: 1.6, r: 0.3, tw: 0.17, xr: 0.66, xf: 3.07, clr: 0.22, eng: 'i4', bay: [2.78, 3.72, 'f'], bf: 0.45,
      top: [[0, 0.4], [0.02, 0.95], [2.74, 0.96], [3.72, 0.86], [3.82, 0.82], [3.82, 0.4]],
      gh: [[0.04, 0.95], [0.16, 1.38], [1.95, 1.42], [2.75, 0.96]], ghW: 0.86, bump: 'black', lights: 'square', ladder: 1 },
    kombosa: { L: 4.5, W: 1.72, r: 0.33, tw: 0.18, xr: 0.92, xf: 3.32, clr: 0.24, eng: 'boxer', bay: [0.06, 0.82, 'r'], bf: 0.42,
      top: [[0, 0.42], [0, 1.12], [4.5, 1.12], [4.5, 0.42]],
      gh: [[0.02, 1.12], [0.04, 1.82], [0.25, 1.96], [4.2, 1.96], [4.44, 1.82], [4.5, 1.12]], ghW: 0.97, twoTone: 0xf2f0ea, ttY: 1.08, roofT: 0.2, bump: 'body', lights: 'round', vnose: 1, pillars: 4 },
    gaivota: { L: 3.86, W: 1.62, r: 0.3, tw: 0.19, xr: 0.66, xf: 3.08, clr: 0.2, eng: 'i4', bay: [2.78, 3.74, 'f'], bf: 0.44,
      top: [[0, 0.38], [0.02, 0.94], [2.74, 0.95], [3.74, 0.83], [3.86, 0.78], [3.86, 0.38]],
      gh: [[0.06, 0.94], [0.3, 1.36], [1.95, 1.39], [2.76, 0.95]], ghW: 0.86, bump: 'black', lights: 'square', lip: 1, fog: 1 },
    opalao: { L: 4.76, W: 1.76, r: 0.33, tw: 0.2, xr: 0.92, xf: 3.62, clr: 0.22, eng: 'i6', bay: [3.18, 4.66, 'f'], bf: 0.42,
      top: [[0, 0.42], [0.02, 0.86], [1.0, 0.9], [3.1, 0.9], [4.66, 0.84], [4.76, 0.78], [4.76, 0.42]],
      gh: [[0.95, 0.9], [1.55, 1.3], [2.65, 1.32], [3.15, 0.9]], ghW: 0.84, bump: 'chrome', lights: 'twin' },
    sertanejo: { L: 4.02, W: 1.72, r: 0.38, tw: 0.22, xr: 0.78, xf: 3.22, clr: 0.36, eng: 'diesel', bay: [2.66, 3.94, 'f'], bf: 0.62,
      top: [[0, 0.58], [0, 1.16], [2.62, 1.16], [2.7, 1.13], [3.96, 1.1], [4.02, 1.04], [4.02, 0.6]],
      gh: [[0.02, 1.16], [0.02, 1.92], [2.5, 1.92], [2.66, 1.16]], ghW: 0.95, bump: 'black', lights: 'round', spare: 1, square: 1 },
    bugre: { L: 3.34, W: 1.64, r: 0.32, tw: 0.24, xr: 0.58, xf: 2.68, clr: 0.3, eng: 'boxer', bay: [0.02, 0.78, 'r'], bf: 0.36,
      top: [[0, 0.5], [0.05, 0.84], [0.82, 0.86], [1.05, 0.72], [2.1, 0.72], [2.6, 0.78], [3.26, 0.66], [3.34, 0.46]],
      gh: null, open: 1, bump: 'black', lights: 'round', rollbar: 1 },
    rebelde: { L: 4.72, W: 1.8, r: 0.33, tw: 0.22, xr: 0.9, xf: 3.6, clr: 0.2, eng: 'v8', bay: [3.12, 4.62, 'f'], bf: 0.4,
      top: [[0, 0.42], [0.02, 0.88], [0.7, 0.9], [3.05, 0.9], [4.62, 0.84], [4.72, 0.76], [4.72, 0.42]],
      gh: [[0.55, 0.9], [1.75, 1.28], [2.6, 1.3], [3.1, 0.9]], ghW: 0.84, bump: 'chrome', lights: 'round', scoop: 1, duck: 1 },
    onca: { L: 4.0, W: 1.62, r: 0.3, tw: 0.2, xr: 0.7, xf: 3.12, clr: 0.16, eng: 'boxer', bay: [0.05, 0.78, 'r'], bf: 0.24,
      top: [[0, 0.38], [0.04, 0.7], [1.0, 0.74], [2.6, 0.72], [3.6, 0.64], [3.96, 0.56], [4.0, 0.36]],
      gh: [[0.62, 0.74], [1.35, 1.1], [2.05, 1.12], [2.66, 0.73]], ghW: 0.82, bump: 'chrome', lights: 'round', round: 1 },
  };
  function shapeOf(id) { return SHAPES[id] || SHAPES.besouro; }
  function topZ(top, x) { for (let i = 1; i < top.length; i++) { const a = top[i - 1], b = top[i]; if (x <= b[0] && b[0] > a[0]) return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); } return top[top.length - 1][1]; }
  function extrude(pts, depth, bev, mat, z0) {
    const sh = new T3.Shape(); pts.forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]));
    const g = new T3.ExtrudeGeometry(sh, { depth: Math.max(0.001, depth - bev * 2), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 6 });
    g.translate(0, 0, -depth / 2 + bev); const m = new T3.Mesh(g, mat); if (z0) m.position.z = z0; m.castShadow = true; m.receiveShadow = true; return m;
  }
  function box(w, h, d, mat, x, y, z, rad) {
    const g = rad ? new T3.RoundedBoxGeometry(w, h, d, 2, rad) : new T3.BoxGeometry(w, h, d);
    const m = new T3.Mesh(g, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true; return m;
  }
  function cyl(r0, r1, h, mat, seg) { const m = new T3.Mesh(new T3.CylinderGeometry(r0, r1, h, seg || 24), mat); m.castShadow = true; m.receiveShadow = true; return m; }
  function bandBetween(s, x0, x1, th) {
    const up = [], dn = []; const n = 10;
    for (let k = 0; k <= n; k++) { const x = lerp(x0, x1, k / n), z = topZ(s.top, x); up.push([x, z + 0.012]); dn.push([x, z - th]); }
    return up.concat(dn.reverse());
  }
  // ----- wheels -----
  let treadTex = null;
  function tread() {
    if (treadTex) return treadTex;
    const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d');
    g.fillStyle = '#1d1d20'; g.fillRect(0, 0, 256, 32); g.fillStyle = '#0c0c0e';
    for (let x = 0; x < 256; x += 8) { g.fillRect(x, 3, 3, 11); g.fillRect(x + 4, 18, 3, 11); }
    treadTex = new T3.CanvasTexture(c); treadTex.wrapS = treadTex.wrapT = T3.RepeatWrapping; treadTex.repeat.set(4, 1); treadTex.colorSpace = T3.SRGBColorSpace;
    return treadTex;
  }
  function makeWheel(s, lvT, side, rs) {
    rs = rs || 0;
    const g = new T3.Group(), r = s.r, tw = s.tw * (1 + lvT * 0.06) * (rs === 3 ? 1.25 : 1);
    const tm = new T3.MeshStandardMaterial({ map: tread(), roughness: 0.95 });
    const t = new T3.Mesh(new T3.CylinderGeometry(r, r, tw - 0.06, 40, 1, true), tm); t.castShadow = true; t.rotation.x = Math.PI / 2; g.add(t);
    for (const e of [-1, 1]) { const tor = new T3.Mesh(new T3.TorusGeometry(r - 0.035, 0.035, 10, 40), mats.tyre); tor.position.z = e * (tw / 2 - 0.035); tor.castShadow = true; g.add(tor); }
    const sw = new T3.Mesh(new T3.TorusGeometry(r * 0.83, r * 0.05, 8, 40), [mats.tyre, mats.tyre, mats.white, mats.red, mats.yellow][Math.min(lvT + 1, 4)]);
    sw.scale.z = 0.3; sw.position.z = side * (tw / 2 + 0.002); g.add(sw);
    const rimR = r * (0.6 + lvT * 0.03) * (rs === 3 ? 0.9 : rs === 2 ? 1.06 : 1), rimM = rs === 1 ? mats.black : rs === 2 ? mats.chrome : rs === 3 ? mats.white : lvT >= 2 ? mats.chrome : mats.rim;
    const rim = new T3.Mesh(new T3.CylinderGeometry(rimR, rimR, tw * 0.7, 28, 1, true), mats.barrel); rim.rotation.x = Math.PI / 2; rim.position.z = side * 0.02; g.add(rim);
    // the tyre's sidewalls between the bead and the tread, both sides
    for (const e of [-1, 1]) { const sw2 = new T3.Mesh(ringGeo(rimR * 0.99, r - 0.03), mats.tyre); sw2.position.z = e * (tw / 2 - 0.02); if (e < 0) sw2.rotation.y = Math.PI; g.add(sw2); }
    const spokes = rs === 1 ? 6 : rs === 2 ? 10 : rs === 3 ? 0 : lvT >= 1 ? 5 + lvT : 0, open = spokes > 0;
    // spoked rims are open between the spokes (the brake shows through); the stock steel wheel and the white rally wheel are solid dishes
    const faceM = rs ? (rs === 2 ? mats.chrome : rs === 3 ? mats.white : mats.iron) : lvT >= 1 ? mats.iron : rimM;
    const face = new T3.Mesh(open ? ringGeo(rimR * 0.8, rimR * 0.99) : new T3.CircleGeometry(rimR * 0.98, 28), open ? rimM : faceM); face.position.z = side * (tw * 0.35 + 0.025); if (side < 0) face.rotation.y = Math.PI; g.add(face);
    if (open) { const hubF = new T3.Mesh(new T3.CircleGeometry(rimR * 0.3, 20), faceM); hubF.position.z = side * (tw * 0.35 + 0.03); if (side < 0) hubF.rotation.y = Math.PI; g.add(hubF); }
    if (rs === 2) for (let k = 0; k < 10; k++) { const a = (k + 0.5) / 10 * Math.PI * 2, b = cyl(0.012, 0.012, 0.02, mats.dark, 6); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * rimR * 0.89, Math.sin(a) * rimR * 0.89, side * (tw * 0.35 + 0.035)); g.add(b); }
    for (let k = 0; k < spokes; k++) { const a = k / spokes * Math.PI * 2, sp = box(rimR * 0.95, 0.05, 0.03, rimM); sp.position.set(Math.cos(a) * rimR * 0.48, Math.sin(a) * rimR * 0.48, side * (tw * 0.35 + 0.035)); sp.rotation.z = a; g.add(sp); }
    if (rs === 3) for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, h = cyl(rimR * 0.13, rimR * 0.13, 0.03, mats.dark, 12); h.rotation.x = Math.PI / 2; h.position.set(Math.cos(a) * rimR * 0.6, Math.sin(a) * rimR * 0.6, side * (tw * 0.35 + 0.03)); g.add(h); }
    const cap = cyl(rimR * 0.32, rimR * 0.38, 0.05, rs === 1 ? mats.red : mats.chrome); cap.rotation.x = Math.PI / 2; cap.position.z = side * (tw * 0.35 + 0.05); g.add(cap);
    g.userData.tw = tw;
    return g;
  }
  // brake, hub and spring, seen when a wheel is off
  function makeCorner(s, lvS, side, front) {
    const g = new T3.Group(), r = s.r;
    const disc = cyl(r * 0.55, r * 0.55, 0.03, mats.steel, 32); disc.rotation.x = Math.PI / 2; g.add(disc);
    const hub = cyl(r * 0.2, r * 0.2, 0.08, mats.iron); hub.rotation.x = Math.PI / 2; hub.position.z = side * 0.03; g.add(hub);
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2, st = cyl(0.012, 0.012, 0.07, mats.chrome, 8); st.rotation.x = Math.PI / 2; st.position.set(Math.cos(a) * r * 0.13, Math.sin(a) * r * 0.13, side * 0.07); g.add(st); }
    const cal = box(0.12, 0.17, 0.08, [mats.red, mats.red, mats.yellow, mats.blue][Math.min(lvS, 3)], -r * 0.42, r * 0.18, side * 0.03, 0.02); g.add(cal);
    const hat = cyl(r * 0.3, r * 0.3, 0.035, mats.dark, 20); hat.rotation.x = Math.PI / 2; hat.position.z = side * 0.008; g.add(hat);
    // coil spring and damper inboard of the hub, extending up into the wheel arch
    const coilCol = [mats.steel, mats.red, mats.yellow, mats.blue][Math.min(lvS, 3)];
    const h = r * 1.15, turns = 7, pts = [];
    for (let k = 0; k <= turns * 16; k++) { const a = k / 16 * Math.PI * 2; pts.push(V3(Math.cos(a) * 0.068, k / (turns * 16) * h, Math.sin(a) * 0.068)); }
    const coil = new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts), turns * 32, 0.013, 6, false), coilCol); coil.castShadow = true;
    const sp = new T3.Group(); sp.add(coil); const damp = cyl(0.026, 0.026, h * 1.04, lvS >= 3 ? mats.yellow : mats.steel, 12); damp.position.y = h / 2; sp.add(damp);
    sp.position.set(0, 0.02, -side * 0.13); g.add(sp); g.userData.spring = sp;
    const arm = box(0.42, 0.05, 0.06, mats.iron, 0, -r * 0.12, -side * 0.24); arm.rotation.y = Math.PI / 2; g.add(arm);
    return g;
  }
  // ----- engines -----
  function makeEngine(kind, lvE, bw, bl) {
    const g = new T3.Group(); // x along the car, y up, z across. Sized for a bay bl long, bw wide
    const vc = lvE >= 2 ? mats.red : mats.dark, filt = lvE >= 1 ? mats.chrome : mats.black;
    if (kind === 'boxer') {
      g.add(box(bl * 0.55, 0.22, bw * 0.5, mats.alu, 0, 0.13, 0, 0.04)); // crankcase
      for (const e of [-1, 1]) { const hd = box(bl * 0.42, 0.16, 0.12, mats.iron, 0, 0.14, e * bw * 0.32, 0.03); g.add(hd); for (let k = 0; k < 2; k++) { const fin = box(0.02, 0.16, 0.12, mats.alu, (k - 0.5) * bl * 0.2, 0.14, e * bw * 0.32); g.add(fin); } }
      const shroud = box(bl * 0.32, 0.26, bw * 0.62, lvE >= 2 ? mats.red : mats.black, -bl * 0.08, 0.36, 0, 0.08); g.add(shroud);
      const alt = cyl(0.07, 0.07, 0.16, mats.alu); alt.position.set(-bl * 0.08, 0.56, 0); g.add(alt);
      const fan = cyl(0.11, 0.11, 0.03, mats.black); fan.rotation.z = Math.PI / 2; fan.position.set(-bl * 0.25, 0.36, 0); g.add(fan);
      if (lvE >= 2) for (const e of [-1, 1]) { const c = cyl(0.045, 0.06, 0.12, mats.chrome); c.position.set(bl * 0.12, 0.42, e * bw * 0.2); g.add(c); }
      else { const af = cyl(0.11, 0.11, 0.1, filt, 28); af.position.set(bl * 0.14, 0.44, 0); g.add(af); }
      if (lvE >= 3) { const tb = new T3.Mesh(new T3.TorusGeometry(0.07, 0.04, 10, 20), mats.steel); tb.position.set(bl * 0.25, 0.3, bw * 0.24); g.add(tb); const pipe = cyl(0.025, 0.025, 0.4, mats.copper); pipe.rotation.x = Math.PI / 2; pipe.position.set(bl * 0.25, 0.3, 0); g.add(pipe); }
      return g;
    }
    const n = kind === 'i6' ? 6 : kind === 'v8' ? 8 : 4, len = Math.min(bl * 0.62, kind === 'i4' || kind === 'diesel' ? 0.55 : 0.75);
    const bh = kind === 'diesel' ? 0.36 : 0.3;
    g.add(box(len, bh, bw * (kind === 'v8' ? 0.46 : 0.32), mats.iron, 0, bh / 2, 0, 0.03)); // block
    if (kind === 'v8') {
      for (const e of [-1, 1]) { const c = box(len * 0.95, 0.08, 0.14, vc, 0, bh + 0.05, e * bw * 0.17, 0.03); c.rotation.x = -e * 0.5; g.add(c); }
      const man = box(len * 0.6, 0.08, bw * 0.2, mats.alu, 0, bh + 0.06, 0, 0.02); g.add(man);
      if (lvE >= 3) { const bl3 = box(len * 0.5, 0.16, bw * 0.24, mats.chrome, 0, bh + 0.18, 0, 0.03); g.add(bl3); for (const e of [-1, 1]) { const st = cyl(0.04, 0.05, 0.1, mats.chrome); st.position.set(e * len * 0.12, bh + 0.31, 0); g.add(st); } }
      else { const af = cyl(0.17, 0.17, 0.07, filt, 32); af.position.set(0, bh + 0.17, 0); g.add(af); }
    } else {
      const c = box(len * 0.96, 0.09, bw * 0.26, vc, 0, bh + 0.045, 0, 0.035); g.add(c);
      const cap = cyl(0.03, 0.03, 0.03, mats.yellow); cap.position.set(len * 0.25, bh + 0.1, 0); g.add(cap);
      const af = kind === 'diesel' ? box(0.18, 0.18, 0.18, filt, -len * 0.2, bh + 0.2, bw * 0.22, 0.04) : cyl(0.14, 0.14, 0.08, filt, 28);
      if (kind !== 'diesel') af.position.set(-len * 0.05, bh + 0.16, bw * 0.06);
      g.add(af);
      // spark plug leads / injector pipes
      for (let k = 0; k < n; k++) { const x = (k / (n - 1) - 0.5) * len * 0.8, w = cyl(0.012, 0.012, 0.16, lvE >= 2 ? mats.wire : mats.black, 6); w.rotation.x = 0.9; w.position.set(x, bh + 0.08, -bw * 0.1); g.add(w); }
      if (lvE >= 3) { const tb = new T3.Mesh(new T3.TorusGeometry(0.08, 0.045, 10, 20), mats.steel); tb.position.set(len * 0.1, bh * 0.6, -bw * 0.25); g.add(tb); const ic = box(0.06, 0.16, bw * 0.6, mats.alu, len * 0.55, 0.2, 0, 0.02); g.add(ic); }
    }
    // radiator in front, battery and belt
    const rad = box(0.05, 0.34, bw * 0.7, mats.dark, len / 2 + 0.14, 0.2, 0); g.add(rad);
    const pul = cyl(0.07, 0.07, 0.03, mats.alu); pul.rotation.z = Math.PI / 2; pul.position.set(len / 2 + 0.03, 0.14, 0); g.add(pul);
    const bat = box(0.18, 0.16, 0.12, mats.black, -len * 0.25, 0.08, -bw * 0.36, 0.02); g.add(bat); g.add(box(0.06, 0.02, 0.04, mats.red, -len * 0.2, 0.17, -bw * 0.36));
    const ex = cyl(0.035, 0.035, len * 0.8, lvE >= 2 ? mats.copper : mats.iron); ex.rotation.z = Math.PI / 2; ex.position.set(0, bh * 0.55, bw * 0.24); g.add(ex);
    return g;
  }


  // ----- v10p: lofted bodies. Each body is a loft of rounded cross-sections (superellipses, a little narrower at the top), the plan
  // rounds off at both ends, the bottom follows the wheel arches, and the glasshouse is lofted on top with its pillars and trim. -----
  // [plan end exponent (lower = rounder ends), section exponent (lower = rounder sides), tumblehome]
  const LOFT = { besouro: [5, 3.2, 0.06], quadrado: [10, 7, 0.03], kombosa: [12, 7, 0.02], gaivota: [10, 6, 0.04], opalao: [9, 5.5, 0.05], sertanejo: [14, 8, 0.02], bugre: [6, 4, 0.04], rebelde: [9, 5.5, 0.05], onca: [5, 3.6, 0.05] };
  function tubeOf(pts, r, mat, closed) { if (pts.length < 2) return null; const m = new T3.Mesh(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts, !!closed), Math.max(6, pts.length * 2), r, 6, !!closed), mat); m.castShadow = true; return m; }
  function geoOf(pos, groups) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); const idx = [].concat(...groups); g.setIndex(idx); let o = 0; groups.forEach((gr, i) => { g.addGroup(o, gr.length, i); o += gr.length; }); g.computeVertexNormals(); return g; }
  function loftBody(s, id) {
    const lo = LOFT[id] || [8, 5, 0.04], pe = lo[0], n = lo[1], tb = lo[2], M = 48, ra = s.r + 0.05, b0 = s.bay[0], b1 = s.bay[1], L = s.L, W = s.W;
    const planHW = (x) => { const u = Math.min(1, Math.abs(x - L / 2) / (L / 2)); return Math.max(0.012, W / 2 * Math.pow(Math.max(0, 1 - Math.pow(u, pe)), 1 / pe)); };
    const xF = (z) => L / 2 * (1 + Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(z) / (W / 2)), pe)), 1 / pe)), xR = (z) => L - xF(z);
    const zTop = (x) => Math.max(s.clr + 0.12, topZ(s.top, x));
    const tumble = (t) => t > 0 ? 1 - tb * t * t : 1 - tb * 0.5 * t * t;
    const secZ = (x, y) => { const zt = zTop(x), yc = (s.clr + zt) / 2, hh = (zt - s.clr) / 2, t = clamp((y - yc) / hh, -1, 1); return planHW(x) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), n)), 1 / n) * tumble(t); };
    const botZ = (x) => { let z = s.clr; for (const xc of [s.xr, s.xf]) { const d = Math.abs(x - xc); if (d < ra) z = Math.max(z, s.r + Math.sqrt(ra * ra - d * d)); } return z; };
    // stations along the car: close together at the nose and tail and round the arches, doubled at the arch edges
    const xs = []; for (let i = 0; i <= 72; i++) xs.push(L * (0.5 - 0.5 * Math.cos(i / 72 * Math.PI)));
    for (const xc of [s.xr, s.xf]) for (let k = 1; k < 14; k++) xs.push(xc - ra + 2 * ra * k / 14);
    xs.push(b0, b1); xs.sort((a, b) => a - b);
    const edges = [s.xr - ra, s.xr + ra, s.xf - ra, s.xf + ra], st = [];
    for (const x of xs) { if (edges.some(e => Math.abs(e - x) < 0.008)) continue; if (st.length && x - st[st.length - 1].x < 0.004) continue; st.push({ x, zb: botZ(x), o: 0 }); }
    for (const xc of [s.xr, s.xf]) st.push({ x: xc - ra, zb: s.clr, o: 0 }, { x: xc - ra, zb: s.r, o: 1 }, { x: xc + ra, zb: s.r, o: 0 }, { x: xc + ra, zb: s.clr, o: 1 });
    st.sort((a, b) => a.x - b.x || a.o - b.o);
    const ring = []; for (let k = 0; k < M; k++) { const ph = -Math.PI / 2 + k / M * Math.PI * 2, c = Math.cos(ph), sn = Math.sin(ph); ring.push([Math.sign(c) * Math.pow(Math.abs(c), 2 / n), Math.sign(sn) * Math.pow(Math.abs(sn), 2 / n)]); }
    const topK = ring.map(r => r[1] > 0.2 && Math.abs(r[0]) < 0.86);
    const pos = [];
    for (const p of st) { const zt = zTop(p.x), yc = (s.clr + zt) / 2, hh = (zt - s.clr) / 2, hw = planHW(p.x);
      for (let k = 0; k < M; k++) { const [cz, cy] = ring[k]; pos.push(p.x, Math.max(p.zb, yc + hh * cy), hw * cz * tumble(cy)); } }
    const inBay = (x) => x > b0 - 1e-3 && x < b1 + 1e-3, A = [], B = [], LID = [], two = !!s.twoTone, ttY = s.ttY || 1.0;
    for (let i = 0; i < st.length - 1; i++) { const bay = inBay(st[i].x) && inBay(st[i + 1].x);
      for (let k = 0; k < M; k++) { const k2 = (k + 1) % M, a = i * M + k, b = i * M + k2, d = (i + 1) * M + k, c = (i + 1) * M + k2, tri = [a, d, b, b, d, c];
        if (bay && topK[k] && topK[k2]) { LID.push(...tri); continue; }
        (two && (pos[a * 3 + 1] + pos[c * 3 + 1]) / 2 > ttY ? B : A).push(...tri); } }
    // close both ends
    for (const [i, sg] of [[0, -1], [st.length - 1, 1]]) { let cx = 0, cy = 0, cz = 0; for (let k = 0; k < M; k++) { cx += pos[(i * M + k) * 3]; cy += pos[(i * M + k) * 3 + 1]; } const ci = pos.length / 3; pos.push(cx / M, cy / M, 0);
      for (let k = 0; k < M; k++) { const k2 = (k + 1) % M; if (sg < 0) A.push(ci, i * M + k, i * M + k2); else A.push(ci, i * M + k2, i * M + k); } }
    const mesh = (mats2) => { const m = new T3.Mesh(geoOf(pos, two ? [A, B] : [A]), mats2); m.castShadow = true; m.receiveShadow = true; return m; };
    // the seam round the lid, and the door shut lines
    const P = (i, k) => V3(pos[(i * M + k) * 3], pos[(i * M + k) * 3 + 1] + 0.002, pos[(i * M + k) * 3 + 2]);
    const kL = topK.indexOf(true), kR = topK.lastIndexOf(true) + 1, bi = []; st.forEach((p, i) => { if (inBay(p.x)) bi.push(i); });
    const lidLines = bi.length > 1 ? [bi.map(i => P(i, kL)), bi.map(i => P(i, kR % M))] : [];
    if (bi.length > 1) for (const i of [bi[0], bi[bi.length - 1]]) { const l = []; for (let k = kL; k <= kR; k++) l.push(P(i, k % M)); lidLines.push(l); }
    const doorLine = (x, e, y0, y1) => { const l = []; for (let j = 0; j <= 8; j++) { const y = lerp(y0, y1, j / 8); l.push(V3(x, y, e * (secZ(x, y) + 0.003))); } return l; };
    return { mesh, lidGeo: () => geoOf(pos, [LID]), lidLines, doorLine, secZ, planHW, xF, xR, zTop, botZ };
  }
  // the glasshouse: side glass, windscreen and rear window, a painted roof, pillars along the roof edges, a chrome or black belt trim
  function loftGlass(inner, s, LB, gw, roofM, pillM, trimM) {
    const gh = s.gh, x0 = Math.max(gh[0][0], 0.07), x1 = Math.min(gh[gh.length - 1][0], s.L - 0.07), J = 12, R = J + 3;
    const xs = []; for (let i = 0; i <= 44; i++) xs.push(lerp(x0, x1, i / 44)); for (const p of gh) if (p[0] > x0 && p[0] < x1) xs.push(p[0]); xs.sort((a, b) => a - b);
    const sx = xs.filter((x, i) => !i || x - xs[i - 1] > 0.004), pos = [], rows = [];
    for (const x of sx) { const yb = LB.zTop(x) - 0.035, yt = Math.max(yb + 0.03, topZ(gh, x)), h = yt - yb;
      const wb = Math.max(0.015, Math.min(gw / 2, LB.secZ(x, yb) - 0.006)), wr = Math.max(0.012, wb - Math.min(0.14, 0.3 * h)), rr = Math.min(0.09, h * 0.4);
      const row = [[-wb, yb]]; for (let j = 0; j <= J; j++) { const ps = Math.PI * (1 - j / J), c = Math.cos(ps), sn = Math.sin(ps); row.push([wr * Math.sign(c) * Math.pow(Math.abs(c), 0.5), yt - rr + rr * Math.pow(Math.abs(sn), 0.5)]); } row.push([wb, yb]);
      rows.push({ x, yb, yt, wb, wr, rr }); for (const [z, y] of row) pos.push(x, y, z); }
    const G1 = [], G2 = [];
    for (let i = 0; i < rows.length - 1; i++) { const slope = Math.abs(rows[i + 1].yt - rows[i].yt) / Math.max(1e-3, rows[i + 1].x - rows[i].x);
      for (let j = 0; j < R - 1; j++) { const a = i * R + j, b = a + 1, d = a + R, c = d + 1, roof = j > 0 && j < R - 2 && slope < 0.45; (roof ? G2 : G1).push(a, b, d, b, c, d); } }
    for (const [i, sg] of [[0, -1], [rows.length - 1, 1]]) { const r = rows[i], ci = pos.length / 3; pos.push(r.x, (r.yb + r.yt) / 2, 0);
      for (let j = 0; j < R; j++) { const j2 = (j + 1) % R; if (sg < 0) G1.push(ci, i * R + j2, i * R + j); else G1.push(ci, i * R + j, i * R + j2); } }
    const m = new T3.Mesh(geoOf(pos, [G1, G2]), [mats.glass, roofM]); m.castShadow = true; inner.add(m);
    const P = (i, j, dz) => V3(pos[(i * R + j) * 3], pos[(i * R + j) * 3 + 1], pos[(i * R + j) * 3 + 2] + (dz || 0));
    // roof edges: they make the A and C pillars at the ends and the drip rail along the roof
    for (const j of [1, R - 2]) { const t = tubeOf(rows.map((_, i) => P(i, j)), 0.026, pillM); if (t) inner.add(t); }
    // belt trim
    for (const [j, e] of [[0, -1], [R - 1, 1]]) { const t = tubeOf(rows.map((_, i) => P(i, j, e * 0.004).add(V3(0, 0.035, 0))), 0.009, trimM); if (t) inner.add(t); }
    // B (and more) pillars on the flat of the roof
    const flat = rows.filter((r, i) => i && Math.abs(r.yt - rows[i - 1].yt) / Math.max(1e-3, r.x - rows[i - 1].x) < 0.45), fx0 = flat.length ? flat[0].x : x0, fx1 = flat.length ? flat[flat.length - 1].x : x1, np = s.pillars || 1;
    for (let k = 1; k <= np; k++) { const x = lerp(fx0, fx1, k / (np + 1)) + (np === 1 ? -0.1 : 0); let bi = 0; rows.forEach((r, i) => { if (Math.abs(r.x - x) < Math.abs(rows[bi].x - x)) bi = i; });
      for (const [j0, j1] of [[0, 1], [R - 1, R - 2]]) { const t = tubeOf([P(bi, j0).add(V3(0, 0.03, 0)), P(bi, j1)], 0.034, pillM); if (t) inner.add(t); } }
    return rows;
  }

  // ----- a whole car -----
  function buildCar(id, paint, up, cu) {
    cu = cu || {};
    const s = shapeOf(id), sp = CAR_BY_ID[id] || CARS[0], pc0 = sp.paints[paint % sp.paints.length], pc = cu.stripe && cu.stripe !== 'auto' ? Object.assign({}, pc0, { style: cu.stripe, acc: pc0.acc === pc0.body ? 0x1d1d24 : pc0.acc }) : pc0, body = paintMat(pc.body), acc = paintMat(pc.acc);
    const G = new T3.Group(), inner = new T3.Group(); G.add(inner); inner.position.x = -s.L / 2;
    const W = s.W, bev = 0.05, wall = 0.07, [b0, b1, bend] = s.bay;
    // main body with the bay cut out, then the bay's side walls and floor
    const LB = loftBody(s, id), two = s.twoTone ? paintMat(s.twoTone) : null; inner.add(LB.mesh(two ? [body, two] : body)); // v10p: lofted body
    inner.add(box(s.xf - s.xr, 0.03, W * 0.7, mats.bay, (s.xr + s.xf) / 2, s.clr + 0.02, 0)); // floor pan seen under the arches
    const bayFloor = box(b1 - b0, 0.04, Math.max(0.2, LB.secZ((b0 + b1) / 2, s.bf + 0.05) * 2 - 0.06), mats.bay, (b0 + b1) / 2, s.bf, 0); inner.add(bayFloor);
    for (const xb of [b0, b1]) if (xb > 0.06 && xb < s.L - 0.06) { const ht = Math.max(0.05, topZ(s.top, xb) - s.bf - 0.03); inner.add(box(0.025, ht, Math.max(0.2, LB.secZ(xb, s.bf + ht / 2) * 2 - 0.05), mats.bay, xb + (xb === b0 ? 0.014 : -0.014), s.bf + ht / 2, 0)); }
    // the lid over the engine, hinged at the cabin end: the top of the loft between the bay ends, with a dark shut line round it
    const hinge = bend === 'f' ? b0 : b1, hz = topZ(s.top, hinge);
    const hood = new T3.Group(); hood.position.set(hinge, hz, 0); { const lg = LB.lidGeo(); lg.translate(-hinge, -hz, 0); const lm = new T3.Mesh(lg, body); lm.castShadow = true; hood.add(lm); }
    for (const l of LB.lidLines) { const t = tubeOf(l.map(v => v.clone().add(V3(-hinge, -hz, 0))), 0.0045, mats.black); if (t) hood.add(t); }
    inner.add(hood);
    if (s.scoop) {
      const sx = (b0 + b1) / 2 - hinge + 0.08, sy = topZ(s.top, (b0 + b1) / 2) - hz;
      hood.add(box(0.56, 0.09, 0.4, body, sx, sy + 0.045, 0, 0.025));
      hood.add(box(0.04, 0.055, 0.32, mats.black, sx + 0.27, sy + 0.05, 0, 0.008));
    }
    // the engine sits on the bay floor
    const bl = b1 - b0, bw = W - wall * 2, eng = makeEngine(s.eng, up.e, bw, bl);
    eng.position.set((b0 + b1) / 2, s.bf + 0.02, 0); if (bend === 'r') eng.rotation.y = Math.PI;
    { // shrink the engine until it fits under the lid
      let hmax = 0; eng.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); hmax = Math.max(hmax, o.position.y + o.geometry.boundingBox.max.y); } });
      const avail = topZ(s.top, (b0 + b1) / 2) - s.bf - 0.06;
      eng.userData.k = hmax > avail ? Math.max(0.45, avail / hmax) : 1; eng.scale.setScalar(eng.userData.k);
    }
    inner.add(eng);
    // glasshouse: dark glass, roof and pillars in paint
    if (s.gh) {
      const gw = W * s.ghW, pillM = s.twoTone ? paintMat(s.twoTone) : body, roofM = s.twoTone ? paintMat(s.twoTone) : (pc.style === 'roof' ? acc : body);
      loftGlass(inner, s, LB, gw, roofM, pillM, s.bump === 'chrome' ? mats.chrome : mats.black);
      // dark cabin floor plate so glass never looks hollow to the ground
      const gx0 = s.gh[0][0] + 0.15, gx1 = s.gh[s.gh.length - 1][0] - 0.15;
      if (gx1 > gx0 + 0.2) inner.add(box(gx1 - gx0, 0.04, gw * 0.85, mats.trim, (gx0 + gx1) / 2, LB.zTop((gx0 + gx1) / 2) - 0.08, 0));
      // door shut lines on both sides
      const ghF0 = s.gh[s.gh.length - 1][0], dl = id === 'kombosa' ? 0.75 : id === 'sertanejo' ? 0.95 : 1.12;
      for (const e of [-1, 1]) for (const x of [ghF0 - 0.04, ghF0 - 0.04 - dl]) if (x > s.xr + s.r + 0.1) { const t = tubeOf(LB.doorLine(x, e, Math.max(s.clr + 0.05, LB.botZ(x) + 0.03), topZ(s.top, x) - 0.05), 0.0045, mats.black); if (t) inner.add(t); }
    } else {
      // dune buggy (Bugre): open tub, seats, framed windscreen, LHD steering wheel, full rollbar with rear struts, nose spare wheel
      inner.add(box(1.25, 0.05, W * 0.72, mats.trim, 1.55, 0.68, 0));
      for (const e of [-1, 1]) {
        const st = box(0.44, 0.12, 0.42, mats.seat, 1.32, 0.75, e * 0.34, 0.04); inner.add(st);
        const bk = box(0.11, 0.46, 0.42, mats.seat, 1.08, 0.96, e * 0.34, 0.04); bk.rotation.z = 0.22; inner.add(bk);
      }
      const rb = new T3.Mesh(new T3.TorusGeometry(0.58, 0.034, 8, 24, Math.PI), mats.chrome); rb.rotation.y = Math.PI / 2; rb.position.set(0.88, 0.82, 0); rb.castShadow = true; inner.add(rb);
      for (const e of [-1, 1]) {
        const strut = tubeOf([V3(0.88, 1.32, e * 0.34), V3(0.28, 0.85, e * 0.38)], 0.026, mats.chrome); if (strut) inner.add(strut);
      }
      // framed windscreen
      const wsG = new T3.Group(); wsG.position.set(2.22, 0.92, 0); wsG.rotation.z = 0.48;
      const wsW = W * 0.78, wsH = 0.36;
      wsG.add(box(0.02, wsH, wsW, mats.glass, 0, 0, 0));
      for (const y of [-wsH / 2, wsH / 2]) wsG.add(box(0.035, 0.03, wsW + 0.04, mats.black, 0, y, 0, 0.008));
      for (const z of [-wsW / 2, wsW / 2]) wsG.add(box(0.035, wsH + 0.03, 0.03, mats.black, 0, 0, z, 0.008));
      inner.add(wsG);
      // LHD steering wheel (-0.34 on z, matching all other cars)
      const col = cyl(0.022, 0.022, 0.42, mats.black, 8); col.rotation.z = 1.15; col.position.set(1.94, 0.88, -0.34); inner.add(col);
      const sw = new T3.Mesh(new T3.TorusGeometry(0.15, 0.02, 8, 20), mats.black); sw.position.set(1.75, 0.97, -0.34); sw.rotation.y = Math.PI / 2; sw.rotation.x = 0.4; inner.add(sw);
      // spare tyre on the front nose (matching voxel Bugre)
      const nsp = makeWheel({ r: 0.24, tw: 0.16 }, 0, 1, cu.rim); nsp.rotation.x = Math.PI / 2; nsp.rotation.z = -0.18; nsp.position.set(2.82, topZ(s.top, 2.82) + 0.06, 0); inner.add(nsp);
    }
    // stripes
    if (pc.style === 'center' || pc.style === 'twin') for (const o of pc.style === 'twin' ? [-0.18, 0.18] : [0]) {
      const sw = pc.style === 'twin' ? 0.12 : 0.26;
      hood.add(extrude(bandBetween(s, b0 + 0.02, b1 - 0.02, 0.005).map(p => [p[0] - hinge, p[1] - hz + 0.004]), sw, 0, acc, o));
    }
    if (pc.style === 'side') for (const e of [-1, 1]) inner.add(box(s.L * 0.78, 0.07, 0.012, acc, s.L * 0.5, s.clr + 0.25, e * (LB.secZ(s.L * 0.5, s.clr + 0.25) + 0.004)));
    // bumpers, lights, details
    const bm = s.bump === 'chrome' ? mats.chrome : s.bump === 'body' ? body : mats.black;
    for (const sg of [-1, 1]) { const pts = []; for (let k = 0; k <= 16; k++) { const z = (k / 16 * 2 - 1) * W * 0.44; pts.push(V3(sg > 0 ? LB.xF(z) + 0.032 : LB.xR(z) - 0.032, 0, z)); }
      const t = tubeOf(pts, 0.04, bm); t.position.y = s.clr + 0.12; t.scale.y = 1.45; inner.add(t); }
    const fz = topZ(s.top, s.L - 0.02), lz = Math.max(s.clr + 0.28, fz - 0.16);
    const headZ = id === 'besouro' ? W * 0.36 : W * 0.32;
    for (const e of [-1, 1]) {
      if (s.lights === 'square') {
        const hx = LB.xF(W * 0.3);
        inner.add(box(0.035, 0.12, 0.3, mats.head, hx + 0.004, lz, e * W * 0.3, 0.01));
      } else if (s.lights === 'twin') {
        for (const k of [0.22, 0.37]) {
          const hx = LB.xF(W * k);
          const bk = cyl(0.072, 0.072, 0.04, mats.dark, 20); bk.rotation.z = Math.PI / 2; bk.position.set(hx - 0.01, lz, e * W * k); inner.add(bk);
          const l = cyl(0.062, 0.062, 0.03, mats.head, 20); l.rotation.z = Math.PI / 2; l.position.set(hx + 0.006, lz, e * W * k); inner.add(l);
        }
      } else {
        const hx = LB.xF(headZ) + (s.vnose ? 0.005 : -0.008), hy = s.vnose ? 0.82 : id === 'besouro' ? s.r + 0.25 : lz + 0.02;
        const bk = cyl(0.094, 0.094, 0.06, body, 20); bk.rotation.z = Math.PI / 2; bk.position.set(hx - 0.022, hy, e * headZ); inner.add(bk);
        const l = cyl(0.082, 0.082, 0.035, mats.head, 20); l.rotation.z = Math.PI / 2; l.position.set(hx + 0.006, hy, e * headZ); inner.add(l);
      }
      const tailY0 = Math.max(s.clr + 0.3, topZ(s.top, 0.02) - 0.14);
      inner.add(box(0.032, 0.085, 0.2, mats.tail, LB.xR(W * 0.34) - 0.006, tailY0, e * W * 0.34, 0.01));
      if (s.fog) { const f = cyl(0.05, 0.05, 0.035, mats.head, 16); f.rotation.z = Math.PI / 2; f.position.set(LB.xF(W * 0.22) + 0.03, s.clr + 0.18, e * W * 0.22); inner.add(f); }
      // sculpted fenders for Besouro (tightly over the wheel arches without clipping into doors)
      if (s.fenders) {
        const fe = new T3.Mesh(new T3.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), body);
        for (const xc of [s.xr, s.xf]) {
          const f = fe.clone(); f.scale.set(s.r + 0.14, 0.28, 0.12);
          f.position.set(xc, s.r + 0.09, e * (LB.planHW(xc) - 0.03));
          f.castShadow = true; inner.add(f);
        }
      }
      // side mirrors with proper mounting stalk + mirror glass
      if (s.gh) {
        const mx = Math.min(s.gh[s.gh.length - 1][0] - 0.14, s.L - 0.22);
        const my = topZ(s.top, mx) + 0.07;
        const bodyZ = LB.secZ(mx, my - 0.06);
        const mz = bodyZ + 0.09;
        inner.add(box(0.03, 0.022, 0.1, mats.dark, mx, my - 0.02, e * (bodyZ + 0.04)));
        inner.add(box(0.055, 0.065, 0.105, body, mx, my, e * mz, 0.018));
        inner.add(box(0.01, 0.048, 0.085, mats.chrome, mx - 0.026, my, e * mz));
      }
    }
    if (s.vnose) {
      // Kombosa iconic V-nose trim flush with front face + round emblem
      const fx0 = LB.xF(0) + 0.008;
      const emb = cyl(0.11, 0.11, 0.02, mats.chrome, 20); emb.rotation.z = Math.PI / 2; emb.position.set(fx0 + 0.008, 0.94, 0); inner.add(emb);
      const embIn = cyl(0.085, 0.085, 0.024, body, 20); embIn.rotation.z = Math.PI / 2; embIn.position.set(fx0 + 0.01, 0.94, 0); inner.add(embIn);
      for (const e of [-1, 1]) {
        const vpts = [V3(fx0, 0.72, 0), V3(LB.xF(W * 0.22) + 0.008, 0.92, e * W * 0.22), V3(LB.xF(W * 0.43) + 0.006, 1.07, e * W * 0.43)];
        const vt = tubeOf(vpts, 0.014, mats.chrome); if (vt) inner.add(vt);
      }
    }
    if (s.ladder) { for (const e of [-1, 1]) inner.add(box(1.58, 0.032, 0.032, mats.alu, 1.0, 1.5, e * 0.44)); for (let k = 0; k < 6; k++) inner.add(box(0.03, 0.028, 0.88, mats.alu, 0.3 + k * 0.28, 1.5, 0)); }
    if (s.lip) {
      // Gaivota rear hatch spoiler: anchored cleanly at the top rear edge of the roofline (x=0.30, y=1.37)
      const lx = s.gh ? s.gh[1][0] : 0.3, ly = s.gh ? s.gh[1][1] + 0.01 : 1.37;
      inner.add(box(0.22, 0.035, W * 0.78, mats.black, lx - 0.04, ly, 0, 0.01));
    }
    if (s.duck) inner.add(box(0.14, 0.06, W * 0.84, body, 0.07, topZ(s.top, 0.07) + 0.04, 0, 0.02));

    // ---- v10i: the details that make each car read as a real one ----
    const beams = [], exh = [], gh = s.gh, ghF = gh ? gh[gh.length - 1] : null, ghR = gh ? gh[0] : null;
    { // headlamp chrome rings flush with lenses and the light beams (shown with the Lights button)
      const heads = [];
      for (const e of [-1, 1]) {
        if (s.lights === 'twin') for (const k of [0.22, 0.37]) heads.push([LB.xF(W * k) + 0.006, lz, e * W * k, 0.064]);
        else if (s.lights === 'square') heads.push([LB.xF(W * 0.3) + 0.004, lz, e * W * 0.3, 0]);
        else heads.push([LB.xF(headZ) + (s.vnose ? 0.005 : -0.008) + 0.006, s.vnose ? 0.82 : id === 'besouro' ? s.r + 0.25 : lz + 0.02, e * headZ, 0.084]);
      }
      for (const [x, y, z, rr] of heads) {
        if (rr) { const ring = new T3.Mesh(new T3.TorusGeometry(rr + 0.006, 0.012, 8, 24), mats.chrome); ring.rotation.y = Math.PI / 2; ring.position.set(x + 0.014, y, z); inner.add(ring); }
        else inner.add(box(0.02, 0.145, 0.33, mats.chrome, x - 0.005, y, z, 0.01));
        const bm = new T3.Mesh(new T3.ConeGeometry(0.55, 3.2, 20, 1, true), new T3.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.1, blending: 2 /* additive */, depthWrite: false, side: T3.DoubleSide }));
        bm.rotation.z = Math.PI / 2; bm.position.set(x + 1.62, y - 0.08, z); bm.visible = false; bm.userData.noShadow = 1; inner.add(bm); beams.push(bm);
      }
    }
    const tailY = Math.max(s.clr + 0.3, topZ(s.top, 0.02) - 0.14);
    const twinExh = id === 'opalao' || id === 'rebelde' || (up && up.e >= 2);
    for (const e of [-1, 1]) {
      // two-colour tail lamps: amber indicator inboard of the red lamp
      inner.add(box(0.032, 0.085, 0.09, mats.amber, LB.xR(W * 0.34 - 0.15) - 0.007, tailY, e * (W * 0.34 - 0.15), 0.01));
      // exhaust tips: twin on Opalão, Rebelde, or any car with Engine lv>=2
      if (e < 0 || twinExh) {
        const ex = new T3.Mesh(new T3.CylinderGeometry(0.036, 0.036, 0.22, 16, 1, true), mats.chrome);
        ex.rotation.z = Math.PI / 2; ex.position.set(-0.03, s.clr + 0.04, e * W * 0.29); inner.add(ex);
        const sootM = new T3.Mesh(new T3.CircleGeometry(0.031, 12), mats.black);
        sootM.rotation.y = -Math.PI / 2; sootM.position.set(-0.135, s.clr + 0.04, e * W * 0.29); inner.add(sootM);
        exh.push(V3(-0.16, s.clr + 0.04, e * W * 0.29));
      }
      // dark wheel-arch liners
      for (const xc of [s.xr, s.xf]) { const wl = new T3.Mesh(new T3.CylinderGeometry(s.r + 0.055, s.r + 0.055, 0.28, 16, 1, true, Math.PI / 2, Math.PI), mats.well); wl.rotation.x = Math.PI / 2; wl.position.set(xc, s.r, e * (W / 2 - 0.16)); inner.add(wl); }
      if (gh) {
        // door handle & wiper snugly seated on glass base
        const hx = ghF[0] - (id === 'kombosa' ? 0.35 : 0.55); inner.add(box(0.15, 0.03, 0.025, mats.chrome, hx, topZ(s.top, hx) - 0.1, e * (LB.secZ(hx, topZ(s.top, hx) - 0.1) + 0.012), 0.01));
        const wx0 = Math.min(ghF[0], s.L - 0.1) - 0.05, wy0 = LB.zTop(wx0) + 0.025;
        const wp = box(0.018, 0.018, W * 0.3, mats.black, wx0, wy0, e * W * 0.16); wp.rotation.y = e * 0.16; inner.add(wp);
      }
    }
    // registration plates with solid dark backing, positioned cleanly without clipping bumpers or spare wheel
    { const pm2 = new T3.MeshStandardMaterial({ map: plateTex(id), roughness: 0.45, metalness: 0.15 });
      const frontPlX = LB.xF(0) + 0.078, rearPlX = LB.xR(0) - (s.spare ? 0.078 : 0.025);
      const rearPlY = s.spare ? s.clr + 0.12 : Math.max(s.clr + 0.26, tailY - 0.04);
      for (const [x, y, ry] of [[frontPlX, s.clr + 0.12, Math.PI / 2], [rearPlX, rearPlY, -Math.PI / 2]]) {
        inner.add(box(0.014, 0.14, 0.44, mats.dark, x + (ry > 0 ? -0.008 : 0.008), y, 0));
        const pl = new T3.Mesh(new T3.PlaneGeometry(0.42, 0.13), pm2); pl.rotation.y = ry; pl.position.set(x, y, 0); inner.add(pl);
      }
    }
    // grille between the lamps on the front-engined cars
    if (bend === 'f') { const gH = id === 'sertanejo' ? 0.3 : 0.13, gw = W * (id === 'sertanejo' ? 0.4 : 0.36); inner.add(box(0.02, gH, gw, mats.black, LB.xF(0) + 0.003, lz, 0)); for (let k = 0; k < (id === 'sertanejo' ? 5 : 3); k++) inner.add(box(0.025, 0.012, gw, mats.chrome, LB.xF(0) + 0.009, lz - gH / 2 + (k + 0.5) * gH / (id === 'sertanejo' ? 5 : 3), 0)); }
    // radio aerial anchored flush on the front wing
    { const ax = gh ? Math.min(ghF[0] + 0.12, s.L - 0.25) : s.xf - 0.1, ay = topZ(s.top, ax), az = Math.max(0.25, LB.secZ(ax, ay - 0.04) - 0.05);
      const base = cyl(0.016, 0.022, 0.025, mats.chrome, 10); base.position.set(ax, ay + 0.01, az); inner.add(base);
      const a = cyl(0.005, 0.0035, 0.68, mats.black, 6); a.position.set(ax - 0.04, ay + 0.34, az); a.rotation.z = 0.12; inner.add(a); }
    // a cabin you can see through the glass: dash, wheel, seats
    if (gh) {
      const xf = ghF[0], zb = ghF[1], cabin = xf - ghR[0];
      inner.add(box(0.3, 0.12, Math.max(0.3, Math.min(W * 0.82, 2 * (LB.secZ(Math.min(xf, s.L - 0.12) - 0.14, topZ(s.top, Math.min(xf, s.L - 0.12) - 0.14) - 0.035) - 0.05))), mats.dash, Math.min(xf, s.L - 0.12) - 0.14, zb + 0.03, 0, 0.03));
      const swh = new T3.Mesh(new T3.TorusGeometry(0.15, 0.018, 8, 24), mats.black); swh.rotation.y = Math.PI / 2; swh.rotateX(0.4); swh.position.set(xf - 0.42, zb + 0.13, -W * 0.22); inner.add(swh);
      const seatM = id === 'gaivota' || id === 'rebelde' || id === 'onca' ? mats.black : mats.seat;
      const room = (x) => topZ(gh, x) - zb - 0.1;
      const seat = (x, z, w, head) => { const bx = x - 0.24, hb = Math.max(0.12, Math.min(0.46, room(bx - 0.06))); inner.add(box(0.46, 0.1, w, seatM, x, zb - 0.02, z, 0.03)); const bk = box(0.1, hb + 0.08, w, seatM, bx, zb - 0.04 + (hb + 0.08) / 2, z, 0.04); bk.rotation.z = 0.15; inner.add(bk); if (head && room(bx - 0.1) > hb + 0.1) inner.add(box(0.08, 0.1, 0.24, seatM, bx - 0.06, zb + hb + 0.08, z, 0.03)); };
      const fx = xf - 0.95; seat(fx, -W * 0.22, 0.42, 1); seat(fx, W * 0.22, 0.42, 1);
      if (cabin > 1.75) seat(fx - 0.85, 0, W * 0.74);
      if (id === 'kombosa') seat(fx - 1.75, 0, W * 0.74);
    }
    // per-car signatures
    if (id === 'besouro') for (const e of [-1, 1]) inner.add(box(s.xf - s.xr - 2 * s.r - 0.16, 0.035, 0.15, mats.black, (s.xr + s.xf) / 2, s.clr + 0.03, e * (W / 2 + 0.03), 0.01));
    if (id === 'sertanejo') {
      const bx = s.L + 0.19;
      for (const e of [-1, 1]) {
        const v = cyl(0.028, 0.028, 0.62, mats.chrome, 12); v.position.set(bx, s.clr + 0.38, e * W * 0.3); inner.add(v);
        inner.add(box(0.22, 0.038, 0.038, mats.iron, s.L + 0.08, s.clr + 0.18, e * W * 0.3));
        inner.add(box(0.22, 0.032, 0.032, mats.iron, s.L + 0.08, s.clr + 0.64, e * W * 0.3));
      }
      for (const y of [s.clr + 0.18, s.clr + 0.66]) { const h = cyl(0.028, 0.028, W * 0.62, mats.chrome, 12); h.rotation.x = Math.PI / 2; h.position.set(bx, y, 0); inner.add(h); }
    }
    if (s.ladder) for (const x of [0.38, 1.62]) for (const e of [-1, 1]) inner.add(box(0.07, 0.09, 0.07, mats.black, x, 1.45, e * 0.44, 0.01));
    if (id === 'kombosa') for (const e of [-1, 1]) for (let k = 0; k < 4; k++) {
      const sk = box(0.56, 0.025, 0.14, mats.glass, 0.9 + k * 0.82, 1.945, e * (W * 0.48 - 0.18)); sk.rotation.x = e * 0.35; inner.add(sk);
    }
    if (id === 'bugre') hood.visible = false; // the boxer sits out in the open

    // ---- visible rally upgrades in 3D workshop (matching in-race voxel upgrades) ----
    if (up && up.e >= 3) {
      // auxiliary 4-lamp rally pod on front bumper bar
      const px = LB.xF(0) + 0.07, py = s.clr + 0.24;
      inner.add(box(0.04, 0.03, W * 0.54, mats.black, px - 0.01, py - 0.04, 0));
      for (const k of [-0.21, -0.07, 0.07, 0.21]) {
        const pod = cyl(0.062, 0.062, 0.045, mats.black, 14); pod.rotation.z = Math.PI / 2; pod.position.set(px, py, W * k); inner.add(pod);
        const lens = cyl(0.052, 0.052, 0.016, mats.head, 14); lens.rotation.z = Math.PI / 2; lens.position.set(px + 0.02, py, W * k); inner.add(lens);
      }
    }
    if (up && up.t >= 2) {
      // rally mudflaps behind all 4 wheels
      const flapM = up.t >= 3 ? mats.red : mats.black;
      for (const xc of [s.xr, s.xf]) for (const e of [-1, 1]) {
        inner.add(box(0.018, 0.2, 0.22, flapM, xc - s.r - 0.03, s.clr + 0.02, e * (W / 2 - 0.08)));
      }
    }
    if (up && up.s >= 2) {
      // front alloy skid plate + interior roll bar hoop (for closed-cabin cars)
      const sk = box(0.45, 0.025, W * 0.56, mats.alu, s.xf + 0.35, s.clr - 0.02, 0); sk.rotation.z = 0.25; inner.add(sk);
      if (gh && id !== 'kombosa') {
        const rx = (gh[0][0] + gh[gh.length - 1][0]) * 0.48, ry = gh[0][1] + 0.02;
        const barR = Math.min(W * s.ghW * 0.42, (topZ(gh, rx) - ry) * 0.85);
        if (barR > 0.16) {
          const hoop = new T3.Mesh(new T3.TorusGeometry(barR, 0.024, 6, 18, Math.PI), up.s >= 3 ? mats.yellow : mats.red);
          hoop.rotation.y = Math.PI / 2; hoop.position.set(rx, ry, 0); inner.add(hoop);
        }
      }
    }

    // a soft contact shadow under the car
    const cs2 = new T3.Mesh(new T3.PlaneGeometry(s.L + 0.7, W + 0.7), new T3.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.75 }));
    cs2.rotation.x = -Math.PI / 2; cs2.position.y = 0.012; cs2.userData.noShadow = 1; G.add(cs2);
    if (s.spare) {
      inner.add(box(0.14, 0.1, 0.1, mats.iron, -0.05, 0.96, 0));
      const sw = makeWheel(s, 0, -1, cu.rim); sw.rotation.y = Math.PI / 2; sw.position.set(-0.14, 0.96, 0); inner.add(sw);
    }
    // wheels and the corners behind them
    const wheels = [];
    for (const [xc, front] of [[s.xr, 0], [s.xf, 1]]) for (const e of [-1, 1]) {
      const corner = makeCorner(s, up.s, e, front); corner.position.set(xc, s.r, e * (W / 2 - 0.16)); inner.add(corner);
      const w = makeWheel(s, up.t, e, cu.rim); const home = V3(xc, s.r, e * (W / 2 - w.userData.tw / 2 + 0.02)); w.position.copy(home); inner.add(w);
      wheels.push({ g: w, home, e, front, corner });
    }
    // stickers, food truck, ride height
    const decal = (tex, w, h, x, y, z, ry, parent) => { const m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(x, y, z); m.rotation.y = ry; (parent || inner).add(m); return m; };
    const midX = s.gh ? (s.gh[0][0] + s.gh[s.gh.length - 1][0]) / 2 : s.L * 0.45, doorY = Math.max(s.clr + 0.32, topZ(s.top, midX) - 0.28);
    if (cu.sticker === 1 || cu.sticker === 2) { const tex = cu.sticker === 1 ? numberTex(CARS.findIndex(c => c.id === id) + 7) : flagTex(); for (const e of [-1, 1]) decal(tex, cu.sticker === 1 ? 0.42 : 0.5, cu.sticker === 1 ? 0.42 : 0.34, midX, doorY, e * (LB.secZ(midX, doorY) + 0.008), e > 0 ? 0 : Math.PI); }
    if (cu.sticker === 3) {
      if (id === 'bugre') {
        const f0 = 2.45, f1 = s.L - 0.12, fm = (f0 + f1) / 2, fzz = topZ(s.top, fm);
        const d = decal(flameTex(), f1 - f0, W * 0.76, fm, fzz + 0.02, 0, 0, inner);
        const sl = Math.atan2(topZ(s.top, f1) - topZ(s.top, f0), f1 - f0);
        d.rotation.order = 'ZYX'; d.rotation.x = -Math.PI / 2; d.rotation.y = 0; d.rotation.z = sl;
      } else {
        const hm = (b0 + b1) / 2, hzz = topZ(s.top, hm);
        const d = decal(flameTex(), b1 - b0 - 0.1, W * 0.8, hm - hinge, hzz - hz + 0.02, 0, 0, hood);
        const sl = Math.atan2(topZ(s.top, b1 - 0.05) - topZ(s.top, b0 + 0.05), b1 - b0 - 0.1);
        d.rotation.order = 'ZYX'; d.rotation.x = -Math.PI / 2; d.rotation.y = bend === 'f' ? 0 : Math.PI; d.rotation.z = sl;
      }
    }
    if (cu.food && id === 'kombosa') {
      const aw = decal(awningTex(), 2.2, 0.6, 2.0, 1.72, W / 2 + 0.36, 0); aw.rotation.x = -0.9; aw.material.side = T3.DoubleSide;
      inner.add(box(2.0, 0.05, 0.36, mats.white, 2.0, 1.12, W / 2 + 0.17));
      const sg = decal(signTex2(), 2.4, 0.5, 2.2, 2.26, 0, 0); sg.material.side = T3.DoubleSide; inner.add(box(0.06, 0.3, 0.06, mats.iron, 1.4, 2.08, 0)); inner.add(box(0.06, 0.3, 0.06, mats.iron, 3.0, 2.08, 0));
    }
    const ride = cu.ride === -1 ? -0.045 : cu.ride === 1 ? 0.1 : 0;
    if (ride) { const keep = new Set(); for (const wh of [].concat(wheels)) { keep.add(wh.g); keep.add(wh.corner); } for (const ch of inner.children) if (!keep.has(ch)) ch.position.y += ride; for (const e of exh) e.y += ride; }
    const bayC = V3((b0 + b1) / 2 - s.L / 2, topZ(s.top, (b0 + b1) / 2) + ride, 0);
    G.traverse(o => { if (o.isMesh) { o.castShadow = !o.userData.noShadow; o.receiveShadow = !o.userData.noShadow; } });
    return { G, inner, hood, wheels, s, bend, bayC, eng, beams, exh, cs2, col: pc.body };
  }

  const _tc = {};
  function ctex(key, w, h, fn) { if (_tc[key]) return _tc[key]; const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; return (_tc[key] = t); }
  function numberTex(n) { return ctex('n' + n, 128, 128, (g) => { g.fillStyle = '#f5f1e6'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#1d1d24'; g.stroke(); g.fillStyle = '#1d1d24'; g.font = '900 78px Arial Black, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 64, 70); }); }
  function flagTex() { return ctex('flag', 160, 110, (g) => { g.fillStyle = '#1f9b4a'; g.fillRect(0, 0, 160, 110); g.fillStyle = '#f2c230'; g.beginPath(); g.moveTo(80, 10); g.lineTo(150, 55); g.lineTo(80, 100); g.lineTo(10, 55); g.fill(); g.fillStyle = '#20408f'; g.beginPath(); g.arc(80, 55, 25, 0, 7); g.fill(); g.strokeStyle = '#f5f1e6'; g.lineWidth = 4; g.beginPath(); g.arc(80, 75, 32, -2.4, -0.7); g.stroke(); }); }
  function flameTex() { return ctex('fl', 256, 128, (g) => { for (const [c, k] of [['#e8291c', 1], ['#f08a2c', 0.72], ['#f6d23a', 0.45]]) { g.fillStyle = c; g.beginPath(); g.moveTo(256, 10); for (let i = 0; i <= 6; i++) { const y = 10 + i * 18; g.lineTo(256 - 250 * k * (0.55 + 0.45 * Math.sin(i * 1.7 + 1)), y + 9); g.lineTo(256 - 60 * k, y + 18); } g.lineTo(256, 118); g.fill(); } }); }
  // Mercosul-style plate: blue band with BRASIL, black characters in the LLLNLNN pattern
  const PLATES = { besouro: 'BSR1A30', quadrado: 'QDR1C00', kombosa: 'KMB4S01', gaivota: 'GTI1E82', opalao: 'OPL4L79', sertanejo: 'SRT4X40', bugre: 'BGR2N84', rebelde: 'RBL5V08', onca: 'ONC4G75' };
  function plateTex(id) { return ctex('pl' + id, 256, 80, (g, w, h) => { g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f3f9a'; g.fillRect(0, 0, w, 20); g.fillStyle = '#fff'; g.font = 'bold 14px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BRASIL', w / 2, 11); g.fillStyle = '#1f9b4a'; g.fillRect(w - 30, 4, 22, 13); g.fillStyle = '#f2c230'; g.beginPath(); g.moveTo(w - 19, 5); g.lineTo(w - 9, 10.5); g.lineTo(w - 19, 16); g.lineTo(w - 29, 10.5); g.fill(); g.fillStyle = '#20408f'; g.beginPath(); g.arc(w - 19, 10.5, 3.2, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3); g.fillStyle = '#16181c'; g.font = 'bold 50px "Arial Narrow", Arial, sans-serif'; g.fillText(PLATES[id] || 'DST2A26', w / 2, 52, w - 20); }); }
  function blobTex() { return ctex('blob', 128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); }
  function dotTex() { return ctex('dot', 64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }); }
  function ringGeo(r0, r1) { const g = new T3.TorusGeometry((r0 + r1) / 2, (r1 - r0) / 2, 4, 40); g.scale(1, 1, 0.02 / Math.max(0.01, r1 - r0)); return g; } // flat ring: no RingGeometry in the trimmed build
  function awningTex() { return ctex('aw', 256, 64, (g) => { for (let x = 0; x < 256; x += 32) { g.fillStyle = (x / 32) % 2 ? '#f5f1e6' : '#d9372e'; g.fillRect(x, 0, 32, 64); } g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, 54, 256, 10); }); }
  function signTex2() { return ctex('sg' + LANG, 512, 108, (g) => { g.fillStyle = '#f2c230'; g.fillRect(0, 0, 512, 108); g.fillStyle = '#d9372e'; g.fillRect(8, 8, 496, 92); g.fillStyle = '#fff'; g.font = '900 52px Arial Black, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(LANG === 'pt' ? 'PASTEL & CALDO DE CANA' : 'PASTEL & CANE JUICE', 256, 58, 480); }); }
  // ----- the workshop -----
  function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; return t; }
  let signLang = null, signMesh = null;
  function signTex() {
    return canvasTex(1024, 256, (g, w, h) => {
      g.fillStyle = '#f2c230'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b5e3a'; g.fillRect(10, 10, w - 20, h - 20); g.fillStyle = '#f2c230'; g.fillRect(22, 22, w - 44, h - 44); g.fillStyle = '#1b5e3a'; g.fillRect(28, 28, w - 56, h - 56);
      g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 110px "Arial Black", Impact, sans-serif'; g.fillText(LANG === 'pt' ? 'OFICINA' : 'WORKSHOP', w / 2, 108);
      g.fillStyle = '#f2c230'; g.font = 'bold 40px Arial, sans-serif'; g.fillText(LANG === 'pt' ? 'MECÂNICA • BORRACHARIA • SUSPENSÃO' : 'ENGINES • TYRES • SUSPENSION', w / 2, 196);
    });
  }
  function buildShop() {
    scene = new T3.Scene(); scene.background = new T3.Color(0x2b2a2e);
    const pm = new T3.PMREMGenerator(R); { // a photo studio for the reflections: dark room, a big softbox overhead, strips either side, a warm panel behind
      const env = new T3.Scene(), room = new T3.Mesh(new T3.BoxGeometry(24, 10, 24), new T3.MeshBasicMaterial({ color: 0x24232a, side: 1 /* back */ })); env.add(room);
      const lightM = (c, k) => { const m = new T3.MeshBasicMaterial({ color: c }); m.color.multiplyScalar(k); return m; };
      const pane = (w, h, d, m, x, y, z) => { const b = new T3.Mesh(new T3.BoxGeometry(w, h, d), m); b.position.set(x, y, z); env.add(b); };
      pane(7, 0.1, 3.2, lightM(0xffffff, 9), 0, 4.9, 0); pane(0.1, 2.4, 7, lightM(0xfff6ea, 5), 9, 2.4, 0); pane(0.1, 2.4, 7, lightM(0xeaf2ff, 4), -9, 2.4, 0);
      pane(8, 1.4, 0.1, lightM(0xffc890, 3), 0, 1.8, -11); pane(3, 0.1, 3, lightM(0xffffff, 4), 5, 4.9, 6);
      envRT = pm.fromScene(env, 0.035); scene.environment = envRT.texture; env.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    } pm.dispose(); scene.environmentIntensity = 0.7;
    { const rim = new T3.DirectionalLight(0xffc890, 1.6); rim.position.set(-5, 3, -7); scene.add(rim); } // warm rim light from behind
    scene.add(new T3.HemisphereLight(0xfff4e0, 0x5a5048, 0.9));
    const sun = new T3.DirectionalLight(0xfff0d8, 2.2); sun.position.set(-6, 9, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; scene.add(sun);
    const pl = new T3.PointLight(0xfff0d0, 14, 12, 1.6); pl.position.set(0.5, 3.4, 1.5); scene.add(pl);
    // floor: worn concrete tiles with oil marks
    const floorT = canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#a7a39a'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) & 1 ? '#aeaaa1' : '#a19d94'; g.fillRect(x * 128 + 2, y * 128 + 2, 124, 124); }
      for (let k = 0; k < 9; k++) { g.fillStyle = 'rgba(40,35,30,' + (0.05 + Math.random() * 0.1) + ')'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 10 + Math.random() * 40, 8 + Math.random() * 25, Math.random() * 3, 0, 7); g.fill(); }
    });
    floorT.wrapS = floorT.wrapT = T3.RepeatWrapping; floorT.repeat.set(6, 6);
    const floor = new T3.Mesh(new T3.PlaneGeometry(24, 24), new T3.MeshStandardMaterial({ map: floorT, roughness: 0.5, metalness: 0.05, color: 0xd8d4cc })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    for (const [x, z, w, d] of [[0, 1.9, 5.2, 0.07], [0, -1.9, 5.2, 0.07], [2.6, 0, 0.07, 3.8], [-2.6, 0, 0.07, 3.8]]) { const l = new T3.Mesh(new T3.PlaneGeometry(w, d), mats.yellow); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.003, z); scene.add(l); }
    // walls: painted blue below, cream above
    const wallT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ece3cf'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f6f8f'; g.fillRect(0, h * 0.62, w, h * 0.38); g.fillStyle = '#1f4f68'; g.fillRect(0, h * 0.6, w, h * 0.03); });
    const wm = new T3.MeshStandardMaterial({ map: wallT, roughness: 0.9 });
    const back = new T3.Mesh(new T3.PlaneGeometry(16, 4.6), wm); back.position.set(0, 2.3, -4.2); back.receiveShadow = true; scene.add(back);
    const right = new T3.Mesh(new T3.PlaneGeometry(10, 4.6), wm); right.rotation.y = -Math.PI / 2; right.position.set(6.4, 2.3, 0.8); right.receiveShadow = true; scene.add(right);
    // left wall with the big door open on a sunny street
    for (const [z, w] of [[-3.3, 1.8], [3.9, 2.2]]) { const p = new T3.Mesh(new T3.PlaneGeometry(w, 4.6), wm); p.rotation.y = Math.PI / 2; p.position.set(-6.4, 2.3, z); scene.add(p); }
    const top = new T3.Mesh(new T3.PlaneGeometry(5.2, 1.2), wm); top.rotation.y = Math.PI / 2; top.position.set(-6.4, 4.0, 0.2); scene.add(top);
    const street = new T3.Mesh(new T3.PlaneGeometry(5.2, 3.4), new T3.MeshBasicMaterial({ map: canvasTex(512, 340, (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h * 0.6); sky.addColorStop(0, '#7cc4f0'); sky.addColorStop(1, '#cde9f7'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
      const cols = ['#f2c230', '#e8752a', '#4f9fd0', '#e86a8a', '#7cc46a', '#f0ede4'];
      for (let k = 0; k < 7; k++) { g.fillStyle = cols[k % cols.length]; const x = k * 78 - 10, hh = 90 + (k * 37) % 50; g.fillRect(x, h * 0.62 - hh, 74, hh); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 14, h * 0.62 - hh + 24, 16, 22); g.fillRect(x + 44, h * 0.62 - hh + 24, 16, 22); g.fillStyle = '#9a4a2e'; g.fillRect(x - 4, h * 0.62 - hh - 8, 82, 10); }
      g.fillStyle = '#2f7a3a'; for (const x of [60, 300, 460]) { g.fillRect(x, 60, 6, 120); for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + 3 + Math.cos(k) * 22, 62 + Math.sin(k) * 6, 26, 7, k, 0, 7); g.fill(); } }
      g.fillStyle = '#56565c'; g.fillRect(0, h * 0.62, w, h); g.fillStyle = '#e9d27a'; for (let x = 0; x < w; x += 60) g.fillRect(x, h * 0.8, 34, 6);
    }) }));
    street.rotation.y = Math.PI / 2; street.position.set(-6.42, 1.7, 0.2); scene.add(street);
    // the painted sign over the bench
    signMesh = new T3.Mesh(new T3.PlaneGeometry(5, 1.25), new T3.MeshStandardMaterial({ map: signTex(), roughness: 0.6 })); signMesh.position.set(0.6, 3.35, -4.17); scene.add(signMesh); signLang = LANG;
    // workbench, red tool chest, pegboard, drums, tyre stack, fan
    scene.add(box(3.2, 0.08, 0.8, new T3.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.8 }), 2.6, 0.92, -3.7));
    for (const x of [1.1, 4.1]) scene.add(box(0.08, 0.9, 0.7, mats.iron, x, 0.45, -3.7));
    const vice = box(0.25, 0.18, 0.2, mats.blue, 1.6, 1.05, -3.6, 0.02); scene.add(vice);
    const chest = new T3.Group(); chest.add(box(1.1, 1.3, 0.6, mats.red, 0, 0.75, 0, 0.03)); for (let k = 0; k < 5; k++) chest.add(box(0.5, 0.025, 0.02, mats.chrome, 0, 0.3 + k * 0.24, 0.31)); for (const x of [-0.45, 0.45]) { const wh = cyl(0.06, 0.06, 0.05, mats.black); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.06, 0); chest.add(wh); } chest.position.set(-1.6, 0, -3.7); scene.add(chest);
    const peg = new T3.Mesh(new T3.PlaneGeometry(2.6, 1.4), new T3.MeshStandardMaterial({ roughness: 0.8, map: canvasTex(512, 280, (g, w, h) => {
      g.fillStyle = '#a07a50'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a5a38'; for (let y = 10; y < h; y += 20) for (let x = 10; x < w; x += 20) g.fillRect(x, y, 3, 3);
      const tc = ['#c8ccd2', '#d9372e', '#2f74c0', '#f2c230', '#c8ccd2'];
      for (let k = 0; k < 16; k++) { g.fillStyle = tc[k % 5]; const x = 24 + k * 30, y = 30 + (k % 3) * 70; g.fillRect(x, y, 10, 60 + (k % 2) * 30); g.fillRect(x - 6, y, 22, 12); }
    }) }));
    peg.position.set(2.6, 2.0, -4.18); scene.add(peg);
    for (const [x, z, c] of [[5.6, -3.5, 0x2c5fa8], [5.6, -2.7, 0xb8342c], [4.9, -3.6, 0x3f8a4a]]) { const d = cyl(0.3, 0.3, 0.9, new T3.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.4 })); d.position.set(x, 0.45, z); scene.add(d); for (const y of [0.25, 0.65]) { const r = new T3.Mesh(new T3.TorusGeometry(0.3, 0.015, 6, 24), mats.iron); r.rotation.x = Math.PI / 2; r.position.set(x, y, z); scene.add(r); } }
    for (let k = 0; k < 5; k++) { const t = new T3.Mesh(new T3.TorusGeometry(0.3, 0.12, 12, 28), mats.tyre); t.rotation.x = Math.PI / 2; t.position.set(-5.5, 0.12 + k * 0.23, -3.4); t.castShadow = true; scene.add(t); }

    // v10i props: posters, an air compressor and a tool cart
    wallPosters = [];
    const poster = (fn, w, h, x, y, z, ry) => { const tw = 256, th = Math.round(256 * h / w); const m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshStandardMaterial({ roughness: 0.7, map: canvasTex(tw, th, fn) })); m.position.set(x, y, z); m.rotation.y = ry || 0; scene.add(m); wallPosters.push({ m, fn, w: tw, h: th }); };
    poster((g, w, h) => { const sk = g.createLinearGradient(0, 0, 0, h); sk.addColorStop(0, '#f2a03a'); sk.addColorStop(0.6, '#e8603a'); sk.addColorStop(1, '#6a2a3a'); g.fillStyle = sk; g.fillRect(0, 0, w, h); g.fillStyle = '#f7d36a'; g.beginPath(); g.arc(w / 2, h * 0.5, 60, 0, 7); g.fill(); g.fillStyle = '#2a1a22'; g.beginPath(); g.moveTo(0, h * 0.72); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * 0.66 + Math.sin(x * 0.05) * 14); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.fillRect(70, h * 0.6, 120, 26); g.fillRect(96, h * 0.55, 60, 20); g.fillStyle = '#fff'; g.font = '900 34px Arial Black, Impact, sans-serif'; g.textAlign = 'center'; g.fillText('RALI', w / 2, 46); g.fillText('BRASIL', w / 2, 84); g.font = 'bold 15px Arial'; g.fillText(LANG === 'pt' ? 'TERRA • POEIRA • GLÓRIA' : 'DIRT • DUST • GLORY', w / 2, h - 18); }, 1.0, 1.4, -3.3, 2.4, -4.17);
    poster((g, w, h) => { g.fillStyle = '#1b2a4a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2c230'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#f2c230'; g.font = '900 30px Arial Black, Impact, sans-serif'; g.textAlign = 'center'; g.fillText(LANG === 'pt' ? 'ÓLEO' : 'MOTOR', w / 2, 56); g.fillText(LANG === 'pt' ? 'TURBO' : 'OIL', w / 2, 92); g.fillStyle = '#d9372e'; g.fillRect(78, 120, 100, 150); g.fillStyle = '#fff'; g.fillRect(90, 140, 76, 40); g.fillStyle = '#1b2a4a'; g.font = 'bold 22px Arial'; g.fillText('20W50', w / 2, 168); g.fillStyle = '#fff'; g.font = 'bold 16px Arial'; g.fillText(LANG === 'pt' ? 'PROTEGE ATÉ NA TERRA' : 'TOUGH ON DIRT', w / 2, h - 26); }, 0.9, 1.25, -4.8, 2.3, -4.17);
    poster((g, w, h) => { g.fillStyle = '#f5f1e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9372e'; g.fillRect(0, 0, w, 56); g.fillStyle = '#fff'; g.font = '900 30px Arial Black, Impact, sans-serif'; g.textAlign = 'center'; g.fillText(LANG === 'pt' ? 'CALENDÁRIO' : 'CALENDAR', w / 2, 40); g.fillStyle = '#333'; g.font = 'bold 15px Arial'; for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const d = r * 7 + c + 1; if (d <= 31) g.fillText(String(d), 22 + c * 35, 92 + r * 34); } g.strokeStyle = '#d9372e'; g.lineWidth = 3; g.beginPath(); g.arc(22 + 4 * 35, 86 + 2 * 34, 15, 0, 7); g.stroke(); }, 0.8, 1.0, 6.38, 2.4, -2.6, -Math.PI / 2);
    { // air compressor: red tank on wheels with a gauge and a coiled hose
      const c = new T3.Group(), tank = cyl(0.26, 0.26, 0.9, mats.red, 24); tank.rotation.z = Math.PI / 2; tank.position.y = 0.38; c.add(tank);
      for (const e of [-1, 1]) { const cap = new T3.Mesh(new T3.SphereGeometry(0.26, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mats.red); cap.rotation.z = -e * Math.PI / 2; cap.position.set(e * 0.45, 0.38, 0); cap.scale.y = 0.35; c.add(cap); const wh = cyl(0.09, 0.09, 0.05, mats.black, 16); wh.rotation.x = Math.PI / 2; wh.position.set(e * 0.3, 0.09, 0.2); c.add(wh); }
      c.add(box(0.5, 0.2, 0.3, mats.dark, 0, 0.74, 0, 0.03)); const motor = cyl(0.11, 0.11, 0.26, mats.blue, 16); motor.rotation.z = Math.PI / 2; motor.position.set(0.15, 0.94, 0); c.add(motor);
      const gauge = cyl(0.05, 0.05, 0.02, mats.white, 16); gauge.rotation.x = Math.PI / 2; gauge.position.set(-0.15, 0.9, 0.16); c.add(gauge);
      const hose = new T3.Mesh(new T3.TorusGeometry(0.16, 0.018, 6, 24), mats.yellow); hose.position.set(-0.35, 0.7, 0.18); c.add(hose);
      c.position.set(-1.4, 0, -3.45); c.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(c);
    }
    { // rolling tool cart with drawers
      const c = new T3.Group(); c.add(box(0.7, 0.8, 0.45, mats.blue, 0, 0.5, 0, 0.03));
      for (let k = 0; k < 4; k++) c.add(box(0.36, 0.02, 0.02, mats.chrome, 0, 0.25 + k * 0.17, 0.24));
      c.add(box(0.74, 0.04, 0.49, mats.dark, 0, 0.92, 0)); c.add(box(0.3, 0.06, 0.04, mats.red, 0.1, 0.97, 0)); c.add(box(0.05, 0.05, 0.25, mats.chrome, -0.2, 0.97, 0));
      for (const x of [-0.3, 0.3]) for (const z of [-0.18, 0.18]) { const w = cyl(0.05, 0.05, 0.04, mats.black, 12); w.rotation.x = Math.PI / 2; w.position.set(x, 0.05, z); c.add(w); }
      c.position.set(-3.6, 0, -3.2); c.rotation.y = 0.3; c.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(c);
    }
    // sparks, paint mist and exhaust smoke: a pool of small camera-facing quads (the trimmed three.js build has no Points)
    { const geo = new T3.PlaneGeometry(1, 1), tex = dotTex(); parts = [];
      for (let i = 0; i < 90; i++) { const m = new T3.Mesh(geo, new T3.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); m.visible = false; m.renderOrder = 5; m.frustumCulled = false; scene.add(m); parts.push({ m, life: 0 }); } }
    // the mechanic: walks up when the car is on the lift and works the wrench when a part goes in
    { mech = new T3.Group(); const sk = new T3.MeshStandardMaterial({ color: 0xc98a5e, roughness: 0.7 }), ov = new T3.MeshStandardMaterial({ color: 0x2c5fa8, roughness: 0.85 }), dk = new T3.MeshStandardMaterial({ color: 0x22242a, roughness: 0.8 });
      mech.add(box(0.36, 0.5, 0.26, ov, 0, 0.98, 0, 0.06)); mech.add(box(0.37, 0.06, 0.27, dk, 0, 0.75, 0));
      for (const z of [-0.08, 0.08]) { mech.add(box(0.14, 0.7, 0.13, ov, 0, 0.38, z, 0.03)); mech.add(box(0.2, 0.08, 0.14, dk, 0.03, 0.04, z, 0.02)); }
      const hd = new T3.Mesh(new T3.SphereGeometry(0.13, 18, 14), sk); hd.position.set(0, 1.37, 0); hd.castShadow = true; mech.add(hd);
      mech.add(box(0.27, 0.08, 0.27, mats.red, 0, 1.46, 0, 0.03)); mech.add(box(0.14, 0.02, 0.22, mats.red, 0.16, 1.43, 0));
      mech.userData.arms = [];
      for (const z of [-0.19, 0.19]) { const a = new T3.Group(); a.position.set(0, 1.18, z); a.add(box(0.1, 0.42, 0.1, ov, 0, -0.2, 0, 0.03)); const hn = new T3.Mesh(new T3.SphereGeometry(0.06, 10, 8), sk); hn.position.set(0, -0.44, 0); a.add(hn); if (z > 0) { a.add(box(0.05, 0.05, 0.3, mats.chrome, 0.02, -0.48, -0.08)); } mech.add(a); mech.userData.arms.push(a); }
      mech.position.set(-4.5, 0, 2.2); mech.rotation.y = Math.PI * 0.75; scene.add(mech); }
    for (let k = 0; k < 3; k++) { const t = new T3.Mesh(new T3.TorusGeometry(0.3, 0.12, 12, 28), mats.tyre); t.rotation.x = Math.PI / 2; t.position.set(-4.7, 0.12 + k * 0.23, -3.55); t.castShadow = true; scene.add(t); }
    // festa junina flags strung under the roof
    const fc = [0xd9372e, 0xf2c230, 0x2f74c0, 0x3f9a4a, 0xe8752a, 0xe86a8a];
    const flagGeo = new T3.ConeGeometry(0.13, 0.26, 3);
    const flagMats = fc.map(c => new T3.MeshStandardMaterial({ color: c, roughness: 0.8, side: T3.DoubleSide }));
    for (const [z0, z1, x] of [[-4.1, 3.5, -3], [-4.1, 3.5, 3]]) for (let k = 0; k < 18; k++) {
      const t = k / 17, z = lerp(z0, z1, t), y = 4.1 - Math.sin(t * Math.PI) * 0.5;
      const f = new T3.Mesh(flagGeo, flagMats[k % flagMats.length]); f.rotation.x = Math.PI; f.scale.z = 0.12; f.position.set(x, y - 0.15, z); scene.add(f);
    }
    // ceiling lamps
    for (const x of [-2.5, 0.5, 3.5]) { const l = box(1.4, 0.06, 0.16, mats.lamp, x, 4.4, 0.4); scene.add(l); }
    // a low scissor lift: two runways under the wheels on criss-cross arms
    lift = new T3.Group();
    for (const z of [-0.66, 0.66]) { lift.add(box(4.6, 0.08, 0.5, mats.red, 0, 0, z, 0.02)); for (const x of [-2.25, 2.25]) lift.add(box(0.12, 0.1, 0.5, mats.yellow, x, 0.02, z)); }
    lift.userData.arms = [];
    for (const z of [-0.66, 0.66]) for (const sg of [-1, 1]) { const a = box(2.6, 0.06, 0.06, mats.iron, 0, 0, z + sg * 0.0 + (sg > 0 ? 0.2 : -0.2)); scene.add(a); lift.userData.arms.push({ m: a, sg }); }
    scene.add(box(4.8, 0.06, 1.9, mats.iron, 0, 0.03, 0));
    scene.add(lift);
  }

  function release() {
    if (!R && !el) return;
    releasing = true;
    try {
      const geos = new Set(), mtls = new Set(), texs = new Set();
      if (scene) scene.traverse(o => {
        if (o.geometry) geos.add(o.geometry);
        if (o.material) for (const m of [].concat(o.material)) {
          mtls.add(m);
          for (const k in m) { const v = m[k]; if (v && v.isTexture) texs.add(v); }
        }
      });
      for (const g of geos) g.dispose();
      for (const t of texs) t.dispose();
      for (const m of mtls) m.dispose();
      for (const k in paintCache) { paintCache[k].dispose(); delete paintCache[k]; }
      for (const k in _tc) { _tc[k].dispose(); delete _tc[k]; }
      if (treadTex) { treadTex.dispose(); treadTex = null; }
      if (envRT) { envRT.dispose(); envRT = null; }
      else if (scene && scene.environment) scene.environment.dispose();
      if (R) { R.dispose(); R.forceContextLoss(); }
    } catch (e) { /* already gone */ }
    if (el && el.parentNode) el.parentNode.removeChild(el);
    R = null; scene = null; carG = null; carKey = ''; P = null; mech = null; lift = null; mats = null; el = null; failed = false; parts = null;
    signMesh = null; signLang = null; drag = null; wallPosters = []; _lastW = 0; _lastH = 0; _lastDpr = 0; ctxLost = false; releasing = false;
    S.rev = 0; S.lamps = 0; S.hoodOpen = 0; S.fx = null;
  }

  function init() {
    if (!T3) return false;
    _lastW = 0; _lastH = 0; _lastDpr = 0; ctxLost = false;
    el = document.createElement('canvas'); el.id = 'shopgl'; el.style.touchAction = 'none';
    R = new T3.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' });
    R.outputColorSpace = T3.SRGBColorSpace; R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
    R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFSoftShadowMap;
    mats = makeMats();
    cam = new T3.PerspectiveCamera(36, 1.6, 0.1, 80);
    buildShop();
    // drag to look round the car
    el.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw: cs.dragYaw, pitch: cs.dragPitch }; el.setPointerCapture && el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', (e) => { if (!drag) return; cs.dragYaw = drag.yaw + (e.clientX - drag.x) * 0.01; cs.dragPitch = clamp(drag.pitch + (e.clientY - drag.y) * 0.006, -0.25, 0.6); });
    const end = () => { drag = null; }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('webglcontextlost', (e) => { if (releasing) return; e.preventDefault(); ctxLost = true; });
    el.addEventListener('webglcontextrestored', () => {
      const parent = el && el.parentNode;
      release();
      if (parent && !failed) { try { if (init()) parent.appendChild(el); else failed = true; } catch (e) { failed = true; R = null; } }
    });
    return true;
  }
  function ensureCar(id, paint, o) {
    const up = (o && o.up) || upOf(id), cu = (o && o.cust) || (typeof custOf === 'function' ? custOf(id) : {}), key = id + ':' + paint + ':' + up.e + up.t + up.s + JSON.stringify(cu) + (cu.food ? ':' + LANG : '');
    if (key === carKey && P) return;
    if (carG) { scene.remove(carG); const shared = new Set([...Object.values(mats), ...Object.values(paintCache)]); carG.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) for (const m of [].concat(o.material)) if (!shared.has(m)) m.dispose(); }); }
    P = buildCar(id, paint, up, cu); carG = P.G; scene.add(carG); carKey = key; S.pop = 1;
  }
  // camera targets for each view
  function view(k) {
    if (!P) return { yaw: 0.55, pitch: 0.3, dist: 7.4, t: [0, 0.75, 0] };
    const s = P.s, ly = S.lift;
    if (k === 'e') return P.bend === 'f' ? { yaw: 0.55, pitch: 0.62, dist: 3.7, t: [P.bayC.x, P.bayC.y + ly - 0.1, 0] } : { yaw: Math.PI - 0.55, pitch: 0.62, dist: 3.7, t: [P.bayC.x, P.bayC.y + ly - 0.1, 0] };
    if (k === 't') return { yaw: 1.15, pitch: 0.22, dist: 4.4, t: [s.xf - s.L / 2 + 0.1, 0.4 + ly * 0.5, s.W / 2 + 0.5] };
    if (k === 's') return { yaw: 1.3, pitch: 0.1, dist: 2.3, t: [s.xf - s.L / 2 + 0.12, s.r + ly + 0.1, s.W / 2] };
    return { yaw: 0.62, pitch: 0.36, dist: 7.2 + (s.L - 4) * 0.6, t: [0, 0.7, 0] };
  }
  // particles: 'spark' (gold, falls), 'mist' (paint colour, drifts), 'smoke' (grey, rises and grows), 'pop' (orange flash), 'conf' (confetti)
  function spawn(kind, at, n, col, spread) {
    if (!parts) return; spread = spread || 0.3;
    for (let i = 0, j = 0; i < parts.length && j < n; i++) { const q = parts[i]; if (q.life > 0) continue; j++;
      q.kind = kind; q.x = at.x + (Math.random() - 0.5) * spread; q.y = at.y + (Math.random() - 0.5) * spread * 0.6; q.z = at.z + (Math.random() - 0.5) * spread;
      const a = Math.random() * 6.283, v = kind === 'spark' ? 1.5 + Math.random() * 2.5 : kind === 'conf' ? 1.2 + Math.random() * 1.8 : kind === 'mist' ? 0.4 + Math.random() * 0.8 : 0.2 + Math.random() * 0.3;
      q.vx = Math.cos(a) * v * (kind === 'smoke' ? 0.5 : 1) - (kind === 'smoke' || kind === 'pop' ? 0.9 : 0); q.vz = Math.sin(a) * v; q.vy = kind === 'spark' || kind === 'conf' ? 1.5 + Math.random() * 2.5 : kind === 'smoke' ? 0.35 + Math.random() * 0.3 : (Math.random() - 0.3) * 0.6;
      q.max = q.life = kind === 'spark' ? 0.5 + Math.random() * 0.5 : kind === 'pop' ? 0.18 : kind === 'smoke' ? 1.4 + Math.random() * 0.8 : kind === 'conf' ? 1.6 + Math.random() : 0.9 + Math.random() * 0.6;
      q.m.material.color.setHex(kind === 'conf' ? [0xd9372e, 0xf2c230, 0x2f74c0, 0x3f9a4a, 0xe86a8a, 0xffffff][i % 6] : col == null ? 0xffffff : col); q.m.visible = true; }
  }
  function stepParts(dt) {
    if (!parts) return;
    const d97 = Math.pow(0.97, dt * 60), d96 = Math.pow(0.96, dt * 60), d94 = Math.pow(0.94, dt * 60);
    for (const q of parts) { if (q.life <= 0) { q.m.visible = false; continue; }
      q.life -= dt; const k = q.kind, u = 1 - Math.max(0, q.life) / q.max;
      if (k === 'spark' || k === 'conf') { q.vy -= (k === 'conf' ? 3 : 9) * dt; if (k === 'conf') { q.vx *= d97; q.vz *= d97; } } else if (k === 'smoke') { q.vx *= d96; q.vz *= d96; } else { q.vx *= d94; q.vy *= d94; q.vz *= d94; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < 0.02) { q.y = 0.02; q.vy *= -0.3; }
      q.m.position.set(q.x, q.y, q.z); q.m.quaternion.copy(cam.quaternion);
      q.m.scale.setScalar(k === 'smoke' ? 0.25 + u * 0.9 : k === 'pop' ? 0.5 + u * 0.4 : k === 'mist' ? 0.16 + u * 0.2 : k === 'conf' ? 0.08 : 0.06);
      q.m.material.opacity = k === 'smoke' ? 0.45 * (1 - u) : k === 'mist' ? 0.6 * (1 - u) : k === 'pop' ? 1 - u : Math.min(1, q.life * 3);
      if (q.life <= 0) q.m.visible = false; }
  }
  function wpos(obj, v) { obj.updateWorldMatrix(true, false); return obj.localToWorld(v ? v.clone() : V3(0, 0, 0)); }
  function focus(k, buy) { if (buy) S.buyFx = 1; S.focus = k || null; S.ft = 0; S.fitted = false; if (buy) { S.buy = 2.2; S.fitted = k === 't' || k === 's'; if (S.fitted && S.lift > 0.85) S.wheelOut = 1; } cs.dragYaw *= 0.3; cs.dragPitch = 0; }
  const angD = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
  function draw(dt, A, id, paint, o) {
    if (ctxLost) {
      if (document.hidden || (R && R.getContext && R.getContext().isContextLost())) return false;
      const parent = el && el.parentNode;
      release();
      if (!parent || !init()) return false;
      parent.appendChild(el);
    }
    if (!R) return false;
    if (signLang !== LANG) {
      if (signMesh) { if (signMesh.material.map) signMesh.material.map.dispose(); signMesh.material.map = signTex(); signMesh.material.needsUpdate = true; }
      for (const wp of wallPosters) { if (wp.m.material.map) wp.m.material.map.dispose(); wp.m.material.map = canvasTex(wp.w, wp.h, wp.fn); wp.m.material.needsUpdate = true; }
      signLang = LANG;
    }
    ensureCar(id, paint, o);
    // size to the box at half resolution, shown with hard pixel edges: the chunky low-poly look matches the pixel-art game and costs the phone a quarter of the work
    // full resolution, up to 2x on sharp phone screens; the light graphics setting keeps it at 1x
    const w = el.clientWidth || 320, h = el.clientHeight || 200, dpr = (typeof Save !== 'undefined' && Save.d && Save.d.set && Save.d.set.gfx === 0) ? 1 : Math.min(window.devicePixelRatio || 1, 2); el.style.imageRendering = 'auto';
    if (w !== _lastW || h !== _lastH || dpr !== _lastDpr) { _lastW = w; _lastH = h; _lastDpr = dpr; R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    const liftReady = !S.fitted || S.lift > 0.85;
    S.ft += dt; if (S.buy > 0 && liftReady) S.buy -= dt;
    // drive in: from the street, through the door and onto the lift
    const t = A.t, k = ease(t / 2.4), s = P.s;
    const x = lerp(-11, 0, k), zc = 0;
    carG.position.set(x, 0, zc);
    for (const wh of P.wheels) wh.g.rotation.z = -(x / s.r);
    const f = S.focus, wantLift = (f === 't' || f === 's') && k >= 1 ? 1.15 : 0;
    S.lift += (wantLift - S.lift) * Math.min(1, dt * 2.2);
    lift.position.y = 0.1 + S.lift;
    const ramp = ease((x + 2.5) / 1.5);
    carG.position.y = S.lift + 0.14 * ramp;
    if (P.cs2) { P.cs2.position.y = 0.012 - carG.position.y; P.cs2.material.opacity = 0.75 * clamp(1 - S.lift * 0.55, 0.2, 1); }
    for (const a of lift.userData.arms) { const h = 0.08 + S.lift, ang = Math.asin(clamp(h / 2.6, 0, 0.9)); a.m.rotation.z = a.sg * ang; a.m.position.y = h / 2 + 0.04; }
    // the engine lid
    const wantHood = (f === 'e' || S.hoodOpen) && k >= 1 ? 1 : 0; S.hood += (wantHood - S.hood) * Math.min(1, dt * 3);
    P.hood.rotation.z = (P.bend === 'f' ? 1 : -1) * S.hood * 1.15;
    // the front wheel on our side comes off and is laid by the car; on an upgrade a fresh one goes back on
    const wantOut = (f === 't' || f === 's') && S.lift > 0.9 && !(S.fitted && S.buy < 1.0) ? 1 : 0;
    S.wheelOut += clamp(wantOut - S.wheelOut, -dt * 1.4, dt * 1.4);
    const wo = ease(S.wheelOut);
    for (const wh of P.wheels) {
      const out = wh.front && wh.e > 0 ? wo : 0;
      // first it slides off the hub, then it is lowered down beside the lift
      const o1 = ease(out / 0.45), o2 = ease((out - 0.45) / 0.55);
      wh.g.position.copy(wh.home); wh.g.position.z += o1 * 0.45 + o2 * 0.45; wh.g.position.y -= o2 * (S.lift + 0.14);
    }
    // the spring works up and down when the suspension is looked at
    for (const wh of P.wheels) { const sp = wh.corner.userData.spring; if (!sp) continue; const b = f === 's' && wh.front && wh.e > 0 ? Math.sin(S.ft * 7) * 0.16 * Math.exp(-(S.ft % 2.5) * 1.1) : 0; sp.scale.y = 1 + b; }
    // a new part pops in
    if (S.pop > 0) { S.pop = Math.max(0, S.pop - dt * 2.5); P.eng.scale.setScalar(P.eng.userData.k * (1 + Math.sin(S.pop * Math.PI) * 0.06)); }
    if (mech) {
      const fw = P.wheels.find(w => w.front && w.e > 0), work = (A.work > 0 || S.buy > 1) && k >= 1;
      if (work && !S.wk && typeof Audio2 !== 'undefined' && Audio2.wrench) Audio2.wrench(); S.wk = work;
      const Lh = P.s.L / 2, eng = f === 'e', bx = P.bend === 'f' ? 1 : -1, tx = k >= 1 ? (eng ? bx * (Lh + 0.3) : -(Lh + 0.55)) : -4.5, tz = k >= 1 ? (eng ? 1.05 : 1.0) : 2.2;
      const dx = tx - mech.position.x, dz = tz - mech.position.z, dd = Math.hypot(dx, dz), walk = dd > 0.03;
      if (walk) { const st = Math.min(dd, dt * 1.6); mech.position.x += dx / dd * st; mech.position.z += dz / dd * st; }
      const face = walk ? Math.atan2(-dz, dx) : Math.atan2(-(0 - mech.position.z), (0 - mech.position.x) * 0.6); mech.rotation.y += angD(face, mech.rotation.y) * Math.min(1, dt * 6);
      S.mt = (S.mt || 0) + dt; const [la, ra] = mech.userData.arms;
      ra.rotation.z = work ? 1.25 + Math.sin(S.mt * 20) * 0.35 : walk ? Math.sin(S.mt * 9) * 0.5 : 0.12 + Math.sin(S.mt * 1.6) * 0.05;
      la.rotation.z = work ? 0.7 : walk ? -Math.sin(S.mt * 9) * 0.5 : 0.08;
      mech.position.y = walk ? Math.abs(Math.sin(S.mt * 9)) * 0.04 : work ? Math.abs(Math.sin(S.mt * 20)) * 0.015 : 0;
    }
    // v10i: rev (body shakes + torque twist, smoke, a pop), lamps, feedback bursts
    P.inner.rotation.x = 0; P.inner.position.y = 0;
    if (S.rev > 0) { const r0 = S.rev; S.rev = Math.max(0, S.rev - dt); const tt = 1.6 - S.rev, inten = tt < 0.5 ? tt / 0.5 : Math.max(0, 1 - (tt - 0.5) / 0.9);
      const twist = tt < 0.5 ? ease(tt / 0.5) * 0.045 : Math.exp(-(tt - 0.5) * 5) * 0.045 * Math.cos((tt - 0.5) * 14);
      P.inner.rotation.x = twist + Math.sin(tt * 60) * 0.008 * (0.3 + inten); P.inner.position.y = Math.abs(Math.sin(tt * 47)) * 0.012 * inten;
      for (const e of P.exh) { const at = wpos(P.inner, e); if (Math.random() < dt * 30 * (0.3 + inten)) spawn('smoke', at, 1, 0x9a9aa0, 0.05); if (r0 > 0.98 && S.rev <= 0.98) { spawn('pop', at, 3, 0xff9a30, 0.08); spawn('spark', at, 6, 0xffc04a, 0.05); } } }
    if (S.bounce > 0) { S.bounce = Math.max(0, S.bounce - dt); P.inner.position.y += Math.sin((1.2 - S.bounce) * 14) * 0.05 * S.bounce; }
    { const on = S.lamps && k >= 1; mats.head.emissiveIntensity = on ? 3.2 : 0.5; mats.tail.emissiveIntensity = on ? 2.2 : 1; for (const b of P.beams) b.visible = !!on; }
    if (S.fx && k >= 1) { const kind = S.fx; S.fx = null; const mid = wpos(P.G, V3(0, P.s.r + 0.6, 0));
      if (kind === 'spray') { for (let i = 0; i < 5; i++) spawn('mist', V3(mid.x + (Math.random() - 0.5) * P.s.L, mid.y + Math.random() * 0.4, mid.z + (Math.random() > 0.5 ? 1 : -1) * (P.s.W / 2 + 0.2)), 8, P.col, 0.5); S.pop = 1; }
      else if (kind === 'bounce') { S.bounce = 1.2; spawn('spark', mid, 14, 0xffe08a, 1.2); } }
    if (S.buyFx && S.buy > 0 && S.buy < 1.3 && k >= 1) { S.buyFx = 0; const fw = P.wheels.find(w => w.front && w.e > 0), at = f === 'e' ? wpos(P.G, P.bayC) : wpos(fw.g);
      spawn('spark', at, 30, 0xffd060, 0.3); spawn('conf', wpos(P.G, V3(0, P.s.r + 1.3, 0)), 40, null, 1.2); if (f === 's') S.bounce = 1.2; }
    // camera
    const v = view(k < 1 ? null : f), idle = !f && !drag; v.dist = Math.min(10.5, v.dist * Math.min(1.6, Math.max(1, 1.0 / Math.max(0.3, cam.aspect))));
    const yawT = v.yaw + (idle ? Math.sin(A.t * 0.25) * 0.25 : 0) + cs.dragYaw, pitT = v.pitch + cs.dragPitch;
    const kk = Math.min(1, dt * 2.6);
    cs.yaw += (yawT - cs.yaw) * kk; cs.pitch += (pitT - cs.pitch) * kk; cs.dist += (v.dist - cs.dist) * kk;
    cs.tx += (v.t[0] - cs.tx) * kk; cs.ty += (v.t[1] - cs.ty) * kk; cs.tz += (v.t[2] - cs.tz) * kk;
    const px = clamp(cs.tx + cs.dist * Math.cos(cs.pitch) * Math.cos(cs.yaw), -5.6, 5.6), pz = clamp(cs.tz + cs.dist * Math.cos(cs.pitch) * Math.sin(cs.yaw), -3.5, 8.2), py = clamp(cs.ty + cs.dist * Math.sin(cs.pitch), 0.25, 4.1);
    cam.position.set(px, py, pz); cam.lookAt(cs.tx, cs.ty, cs.tz);
    stepParts(dt);
    R.render(scene, cam);
    return true;
  }
  return {
    ok() { if (!R && !failed) { try { if (!init()) failed = true; } catch (e) { failed = true; R = null; console.warn('Shop3D', e && e.message); } } return !!R; },
    mount(box) { if (!this.ok()) return false; box.appendChild(el); return true; },
    // leaving the workshop for a race: hand every buffer, texture and the WebGL context back to the phone
    release,
    draw, focus, reset() { S.focus = null; S.lift = 0; S.hood = 0; S.wheelOut = 0; cs.dragYaw = 0; cs.dragPitch = 0; S.hoodOpen = 0; S.lamps = 0; S.rev = 0; },
    // scene buttons and tuning feedback
    act(k) { if (k === 'rev') S.rev = 1.6; else if (k === 'lights') S.lamps = S.lamps ? 0 : 1; else if (k === 'hood') S.hoodOpen = S.hoodOpen ? 0 : 1; return k === 'lights' ? !!S.lamps : k === 'hood' ? !!S.hoodOpen : true; },
    fx(k) { S.fx = k; }, info() { return R ? { geo: R.info.memory.geometries, tex: R.info.memory.textures, calls: R.info.render.calls } : null; },
    get lamps() { return !!S.lamps; }, get hoodOpen() { return !!S.hoodOpen; },
    get focused() { return S.focus; },
  };
})();
