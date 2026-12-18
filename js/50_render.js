'use strict';
// ---------- frame renderer ----------
const V = { cv: null, ctx: null, W: 320, H: 480, k: 2, ay: 0, sh: null, shx: null, lt: null, ltx: null, frame: 0, quality: 1 };
const cam = { x: 0, y: 0, ang: -Math.PI / 2, lx: 0, ly: 0, shake: 0, sx: 0, sy: 0, fixed: false, tight: false, a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, cs: 1, sn: 0 };

function resizeView(cssW, cssH, dpr) {
  const portrait = cssH >= cssW;
  const targetH = V.zoomH || (portrait ? 560 : (cssH < 520 ? 420 : 560)); // game pixels of height shown: lower is closer in
  let k = Math.max(1, Math.round(cssH / targetH * dpr - 0.25)); // round down a little: at least about targetH is shown
  // two extra pixels each way: the canvas is slid by fractions of a game pixel to scroll smoothly (see camMatrix)
  let W = Math.ceil(cssW * dpr / k) + 2, H = Math.ceil(cssH * dpr / k) + 2;
  while (W * H > 700000) { k++; W = Math.ceil(cssW * dpr / k) + 2; H = Math.ceil(cssH * dpr / k) + 2; }
  V.k = k; V.W = W; V.H = H; V.portrait = portrait;
  V.ay = Math.round(H * (portrait ? 0.7 : 0.7));
  const cv = V.cv;
  cv.width = W; cv.height = H;
  cv.style.width = (W * k / dpr) + 'px'; cv.style.height = (H * k / dpr) + 'px';
  cv.style.left = cv.style.top = (-k / dpr) + 'px';
  V.ctx = cv.getContext('2d', { alpha: false }); V.ctx.imageSmoothingEnabled = false;
  if (!V.sh) V.sh = makeCanvas(W, H); else { V.sh.width = W; V.sh.height = H; }
  V.shx = V.sh.getContext('2d'); V.shx.imageSmoothingEnabled = false;
  const lw = (W + 1) >> 1, lh = (H + 1) >> 1;
  if (!V.lt) V.lt = makeCanvas(lw, lh); else { V.lt.width = lw; V.lt.height = lh; }
  V.ltx = V.lt.getContext('2d');
  V.scale = k / dpr;
  cam.fx = cam.fy = NaN;
}

function updateCam(run, dt, snap) {
  const car = run.car;
  let tgt, rate, dead = 0;
  const moving = car.speed > 28 && car.vf > 0, va = moving ? Math.atan2(car.vy, car.vx) : car.a;
  if (cam.fixed) {
    // fixed view: north stays up. When the car swings round to a new direction the picture leans into the turn,
    // up to 10 degrees, then settles back as the car holds its new line. Small steering moves do nothing.
    if (cam.dir == null || snap) cam.dir = va;
    cam.dir += angDiff(va, cam.dir) * Math.min(1, dt * 0.75);
    const d = angDiff(va, cam.dir), lean = sign(d) * clamp((Math.abs(d) - 0.1) * 0.3, 0, 0.175);
    tgt = -Math.PI / 2 + (moving ? lean : 0); rate = 2.4;
  }
  else if (cam.tight) { tgt = car.a + angDiff(va, car.a) * 0.75; rate = 2.6 + clamp(car.speed / 120, 0, 1.6); }
  else {
    // steady camera: it follows the general run of the road ahead, not the steering wheel.
    // Small bends leave it alone; a big corner swings it round slowly.
    const tr = run.W.track, i0 = Math.round(car.fi);
    tgt = va; rate = 1.5; dead = 0.24;
    if (car.edge < 70 && !(run.wrongT > 0.6) && moving) {
      let sx = 0, sy = 0;
      for (let j = 2; j <= 62; j += 4) { const i = clamp(i0 + j, 0, tr.n - 1); sx += Math.cos(tr.a[i]); sy += Math.sin(tr.a[i]); }
      tgt = Math.atan2(sy, sx);
      rate = 1.15 + clamp(car.speed / 260, 0, 0.6);
    } else if (!moving) { tgt = cam.ang; }
  }
  let err = angDiff(tgt, cam.ang);
  if (dead) err = sign(err) * Math.max(0, Math.abs(err) - dead);
  let turn = err * (snap ? 1 : Math.min(1, dt * rate));
  if (dead && !snap) turn = clamp(turn, -1.25 * dt, 1.25 * dt); // a gentle top turning speed
  cam.ang += turn;
  if (snap && dead) cam.ang = tgt;
  // never look more than about a quarter turn away from where the car is going
  if (!cam.fixed && moving) { const off = angDiff(cam.ang, va), lim = 1.4; if (Math.abs(off) > lim) cam.ang = va + sign(off) * (lim + (Math.abs(off) - lim) * Math.max(0, 1 - dt * 5)); }
  let tx, ty;
  if (cam.fixed) {
    // the car sits on the side of the screen it is coming from, so most of the picture is road ahead
    const f = (clamp(car.speed / 140, 0, 1) + 0.9 * smooth(clamp((car.speed - 150) / 170, 0, 1))) * (car.vf < 0 ? 0 : 1) * (1 + 0.3 * clamp(driftK(car), 0, 1)), phi = -Math.PI / 2 - cam.ang, cs = Math.cos(phi), sn = Math.sin(phi);
    const ux = Math.cos(va), uy = Math.sin(va), dsx = cs * ux - sn * uy, dsy = sn * ux + cs * uy; // travel direction on screen
    const u = dsx * f * V.W * 0.09, v = ((V.ay - V.H / 2) + dsy * f * V.H * 0.08) / SQ; // close to the middle, a little toward where it came from
    tx = cs * u + sn * v; ty = -sn * u + cs * v;
  } else { const la = (V.portrait ? 0.26 : 0.34) * (1 + 0.6 * smooth(clamp((car.speed / spdK() * SPD_BASE - 105) / 120, 0, 1))) * (1 + 0.35 * clamp(driftK(car), 0, 1)); tx = car.vx * la; ty = car.vy * la; } // v11: look further along the slide, no zoom
  const lr = cam.fixed ? 1.6 : 2.2;
  cam.lx += (tx - cam.lx) * (snap ? 1 : Math.min(1, dt * lr)); cam.ly += (ty - cam.ly) * (snap ? 1 : Math.min(1, dt * lr));
  cam.x = car.x + cam.lx; cam.y = car.y + cam.ly;
  cam.shake = snap ? 0 : Math.max(0, cam.shake - dt * 3.2);
  const bump = car.bump * 0.9;
  const sh = cam.shake * cam.shake * 7 + bump;
  cam.sx = (Math.random() - 0.5) * sh; cam.sy = (Math.random() - 0.5) * sh;
}
function camMatrix() {
  let phi = -Math.PI / 2 - cam.ang;
  if (cam.fixed && Math.abs(phi) < 0.004) phi = 0; // dead level: no slow shearing of the ground while the lean settles
  const cs = Math.cos(phi), sn = Math.sin(phi);
  cam.cs = cs; cam.sn = sn; cam.phi = phi;
  cam.a = cs; cam.c = -sn; cam.b = sn * SQ; cam.d = cs * SQ;
  const e = V.W / 2 + cam.sx - (cam.a * cam.x + cam.c * cam.y), f = V.ay + cam.sy - (cam.b * cam.x + cam.d * cam.y);
  // draw on whole game pixels so ground and scenery never shift against each other, and slide the canvas itself
  // by the leftover fraction: the picture then scrolls in screen pixels, not in blocks of four
  cam.e = Math.round(e); cam.f = Math.round(f);
  const fx = e - cam.e, fy = f - cam.f;
  if (V.cv && (fx !== cam.fx || fy !== cam.fy)) { cam.fx = fx; cam.fy = fy; V.cv.style.transform = 'translate3d(' + (fx * V.scale).toFixed(3) + 'px,' + (fy * V.scale).toFixed(3) + 'px,0)'; }
}
const scrX = (x, y) => cam.a * x + cam.c * y + cam.e;
const scrY = (x, y) => cam.b * x + cam.d * y + cam.f;

// ----- the arrow painted on the road before a hairpin (corner cues) -----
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
  if (cue.hp && (typeof Save === 'undefined' || (Save.d.set.stab | 0) === 0) && car.speed > 110 * spdK() / SPD_BASE) { ctx.save(); ctx.globalAlpha = 0.6 + 0.4 * Math.sin(performance.now() / 90); if (!_cueFont) _cueFont = '700 13px ' + (getComputedStyle(document.body).fontFamily || 'sans-serif'); ctx.font = _cueFont; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#15171c'; ctx.fillStyle = '#ff5a1f';
    const tx = LANG === 'pt' ? 'FREIE' : 'BRAKE'; ctx.strokeText(tx, Math.round(x), Math.round(y) - 18); ctx.fillText(tx, Math.round(x), Math.round(y) - 18); ctx.restore(); }
}

// ----- particles -----
const PMAX = 420;
const P = { n: 0, cur: 0, x: new Float32Array(PMAX), y: new Float32Array(PMAX), z: new Float32Array(PMAX), vx: new Float32Array(PMAX), vy: new Float32Array(PMAX), vz: new Float32Array(PMAX), life: new Float32Array(PMAX), max: new Float32Array(PMAX), size: new Float32Array(PMAX), grow: new Float32Array(PMAX), col: new Array(PMAX), kind: new Uint8Array(PMAX) };
// kind 0 puff (fades, grows), 1 chip (solid, falls)
function spawnP(kind, x, y, z, vx, vy, vz, life, size, grow, col) {
  const cap = V.quality === 0 ? 220 : PMAX; // Light quality keeps fewer particles
  let i = P.n < cap ? P.n++ : (P.cur = (P.cur + 1) % cap);
  P.kind[i] = kind; P.x[i] = x; P.y[i] = y; P.z[i] = z; P.vx[i] = vx; P.vy[i] = vy; P.vz[i] = vz; P.life[i] = life; P.max[i] = life; P.size[i] = size; P.grow[i] = grow; P.col[i] = col;
}
function stepParticles(dt) {
  const damp = Math.exp(-2.2 * dt);
  for (let i = 0; i < P.n; i++) {
    P.life[i] -= dt;
    if (P.life[i] <= 0) { const l = --P.n; if (i !== l) { P.kind[i] = P.kind[l]; P.x[i] = P.x[l]; P.y[i] = P.y[l]; P.z[i] = P.z[l]; P.vx[i] = P.vx[l]; P.vy[i] = P.vy[l]; P.vz[i] = P.vz[l]; P.life[i] = P.life[l]; P.max[i] = P.max[l]; P.size[i] = P.size[l]; P.grow[i] = P.grow[l]; P.col[i] = P.col[l]; i--; } continue; }
    P.x[i] += P.vx[i] * dt; P.y[i] += P.vy[i] * dt; P.z[i] += P.vz[i] * dt;
    if (P.kind[i] === 1) { P.vz[i] -= 300 * dt; if (P.z[i] < 0) { P.z[i] = 0; P.vz[i] *= -0.3; P.vx[i] *= 0.5; P.vy[i] *= 0.5; } }
    else { P.vx[i] *= damp; P.vy[i] *= damp; P.size[i] += P.grow[i] * dt; }
  }
}
const _fxExt = {};
function fxExtImg(key) {
  const man = typeof window !== 'undefined' && window.FX_MANIFEST;
  if (!man || !man[key]) return null;
  if (!_fxExt[key]) {
    const img = new Image();
    img.src = typeof assetUrl === 'function' ? assetUrl('assets/fx/' + man[key]) : ('assets/fx/' + man[key]);
    _fxExt[key] = img;
  }
  const im = _fxExt[key];
  return (im.complete && im.naturalWidth > 0) ? im : null;
}

const _puffs = {}, _puffKeys = [];
function puffSprite(col, r, variant) {
  const v = (variant || 0) % 3;
  const key = col + ':' + r + ':' + v;
  let s = _puffs[key];
  if (!s) {
    if (_puffKeys.length >= 96) {
      const old = _puffKeys.shift();
      if (_puffs[old]) { _puffs[old].width = 0; delete _puffs[old]; }
    }
    const d = r * 2 + 3;
    s = makeCanvas(d, d);
    const x = s.getContext('2d');
    const img = x.createImageData(d, d), data = img.data;
    const cNum = hex(col);
    const cHi = shadeCol(cNum, 1.18), cMid = cNum, cLo = shadeCol(cNum, 0.76);
    const cx = d / 2, cy = d / 2, invR = 1 / Math.max(1, r);
    const lobes = v === 0
      ? [[0, 0, r], [-r * 0.45, r * 0.15, r * 0.68], [r * 0.42, -r * 0.18, r * 0.65]]
      : v === 1
      ? [[0, 0, r * 0.92], [r * 0.45, r * 0.2, r * 0.7], [-r * 0.35, -r * 0.32, r * 0.64]]
      : [[0, r * 0.08, r * 0.95], [-r * 0.42, -r * 0.2, r * 0.68], [r * 0.36, r * 0.25, r * 0.62]];
    const l0x = cx + lobes[0][0], l0y = cy + lobes[0][1], l0r = lobes[0][2] * lobes[0][2] + 0.6;
    const l1x = cx + lobes[1][0], l1y = cy + lobes[1][1], l1r = lobes[1][2] * lobes[1][2] + 0.6;
    const l2x = cx + lobes[2][0], l2y = cy + lobes[2][1], l2r = lobes[2][2] * lobes[2][2] + 0.6;
    for (let yy = 0; yy < d; yy++) {
      const ny = (yy - cy) * invR;
      const d0y = (yy - l0y) * (yy - l0y), d1y = (yy - l1y) * (yy - l1y), d2y = (yy - l2y) * (yy - l2y);
      for (let xx = 0; xx < d; xx++) {
        if ((xx - l0x) * (xx - l0x) + d0y > l0r && (xx - l1x) * (xx - l1x) + d1y > l1r && (xx - l2x) * (xx - l2x) + d2y > l2r) continue;
        const shade = (xx - cx) * invR * 0.6 + ny * 0.75 + (((xx & 1) + ((yy & 1) << 1)) * 0.12 - 0.18);
        const c = (shade < -0.32 && r >= 3) ? cHi : (shade > 0.38 && r >= 2) ? cLo : cMid;
        const p = (yy * d + xx) * 4;
        data[p] = (c >> 16) & 255; data[p + 1] = (c >> 8) & 255; data[p + 2] = c & 255; data[p + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    _puffs[key] = s;
    _puffKeys.push(key);
  }
  return s;
}

const HOT_PART = { '#fff6c8': 1, '#ffd040': 1, '#ff8a28': 1, '#fff4b0': 1, '#ffb030': 1, '#ff5a1e': 1, '#ff6a20': 1, '#ffd23f': 1, '#fff2a8': 1, '#ffc840': 1, '#ff9a3c': 1 };
const WET_PART = { '#eaf4fa': 1, '#e6f5ff': 1, '#96c8e8': 1 };

function drawParticles(ctx) {
  for (let i = 0; i < P.n; i++) {
    const sx = scrX(P.x[i], P.y[i]), sy = scrY(P.x[i], P.y[i]) - P.z[i];
    if (sx < -14 || sy < -14 || sx > V.W + 14 || sy > V.H + 14) continue;
    const t = P.life[i] / P.max[i];
    if (P.kind[i] === 1) {
      const col = P.col[i], s = P.size[i] | 0 || 1;
      ctx.globalAlpha = 1;
      if (HOT_PART[col]) {
        const vxS = P.vx[i] * cam.cs - P.vy[i] * cam.sn;
        const vyS = (P.vx[i] * cam.sn + P.vy[i] * cam.cs) * SQ - P.vz[i] * 0.4;
        const mag = Math.hypot(vxS, vyS) || 1;
        const dx = (vxS / mag) * Math.min(4, 1.5 + mag * 0.025);
        const dy = (vyS / mag) * Math.min(4, 1.5 + mag * 0.025);
        ctx.fillStyle = col;
        ctx.fillRect(sx | 0, sy | 0, s, s);
        if (mag > 45) {
          ctx.globalAlpha = 0.72;
          ctx.fillRect((sx - dx * 0.6) | 0, (sy - dy * 0.6) | 0, 1, 1);
          if (s >= 2) { ctx.fillStyle = '#fff9dc'; ctx.fillRect(sx | 0, sy | 0, 1, 1); }
        }
      } else if (WET_PART[col]) {
        ctx.fillStyle = col; ctx.fillRect(sx | 0, sy | 0, s, s + 1);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(sx | 0, sy | 0, 1, 1);
      } else {
        ctx.fillStyle = col; ctx.fillRect(sx | 0, sy | 0, s, s);
      }
    } else {
      const r = Math.max(1, Math.min(9, P.size[i] | 0));
      const v = (P.max[i] * 997 | 0) % 3;
      ctx.globalAlpha = Math.round(Math.min(1, t * 1.6) * 5) / 5 * 0.68;
      const ext = fxExtImg('puff' + v);
      if (ext) ctx.drawImage(ext, (sx | 0) - r, (sy | 0) - Math.round(r * 0.8), r * 2, r * 2);
      else {
        const s = puffSprite(P.col[i], r, v);
        ctx.drawImage(s, (sx | 0) - (s.width >> 1), (sy | 0) - Math.round(s.height * 0.45));
      }
    }
  }
  ctx.globalAlpha = 1;
}

// ----- debris (knocked props) -----
const debris = [];
function stepDebris(dt) {
  for (let i = debris.length - 1; i >= 0; i--) {
    const d = debris[i];
    d.life -= dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vz -= 420 * dt; d.rot += d.w * dt;
    if (d.z < 0) { d.z = 0; d.vz *= -0.45; d.vx *= 0.6; d.vy *= 0.6; d.w *= 0.6; if (Math.abs(d.vz) < 20) d.vz = 0; }
    if (d.life <= 0) debris.splice(i, 1);
  }
}

// ----- lights -----
let _glow = null, _cone = null;
function glowSprite() {
  if (_glow) return _glow;
  _glow = makeCanvas(96, 96); const x = _glow.getContext('2d');
  const g = x.createRadialGradient(48, 48, 2, 48, 48, 48); g.addColorStop(0, 'rgba(255,225,160,0.95)'); g.addColorStop(0.35, 'rgba(255,200,120,0.45)'); g.addColorStop(1, 'rgba(255,180,90,0)');
  x.fillStyle = g; x.fillRect(0, 0, 96, 96);
  return _glow;
}
function coneSprite() {
  const ext = fxExtImg('headlight');
  if (ext) return ext;
  if (_cone) return _cone;
  _cone = makeCanvas(268, 200);
  const x = _cone.getContext('2d');
  x.globalCompositeOperation = 'lighter';
  for (const ly of [88, 112]) {
    const g = x.createRadialGradient(12, ly, 3, 28, ly, 248);
    g.addColorStop(0, 'rgba(255,250,224,0.88)');
    g.addColorStop(0.28, 'rgba(255,244,208,0.52)');
    g.addColorStop(0.68, 'rgba(255,236,192,0.22)');
    g.addColorStop(1, 'rgba(255,232,184,0)');
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(8, ly - 5);
    x.lineTo(268, ly - 76);
    x.lineTo(268, ly + 76);
    x.lineTo(8, ly + 5);
    x.closePath();
    x.fill();
    const c2 = x.createRadialGradient(12, ly, 1, 12, ly, 18);
    c2.addColorStop(0, 'rgba(255,252,232,0.85)');
    c2.addColorStop(1, 'rgba(255,244,200,0)');
    x.fillStyle = c2;
    x.fillRect(0, ly - 18, 32, 36);
  }
  x.globalCompositeOperation = 'destination-in';
  const g2 = x.createLinearGradient(0, 0, 0, 200);
  g2.addColorStop(0, 'rgba(0,0,0,0)');
  g2.addColorStop(0.22, 'rgba(0,0,0,1)');
  g2.addColorStop(0.78, 'rgba(0,0,0,1)');
  g2.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g2;
  x.fillRect(0, 0, 268, 200);
  return _cone;
}
const GLOWS = [['lamp', 60, 16], ['lantern', 36, 8], ['vending', 40, 7], ['cabin', 46, 6], ['cottage', 46, 6], ['sauna', 36, 5], ['villa', 50, 8], ['farm', 46, 6], ['church', 50, 8], ['hut', 36, 5], ['kasbah', 46, 7], ['ktower', 40, 10], ['minka', 50, 6], ['shop', 50, 8], ['pagoda', 50, 12], ['chapel', 46, 7], ['gazebo', 44, 8], ['service', 54, 8], ['casa_br', 46, 6], ['igreja_br', 54, 10], ['boteco', 46, 7], ['workshop', 54, 8], ['campfire', 42, 4], ['icehut', 36, 5], ['phonebox', 32, 7]];
function modelGlow(m) {
  if (m.glow !== undefined) return m.glow;
  m.glow = null;
  for (const g of GLOWS) if (m.name.startsWith(g[0])) { m.glow = g; break; }
  return m.glow;
}

// ----- weather -----
const wx = { n: 0, x: new Float32Array(160), y: new Float32Array(160), s: new Float32Array(160) };
function initWeather(kind) {
  wx.a = 1; wx.next = null; wx.kind = kind; wx.n = kind === 'rain' ? 110 : kind === 'snow' ? 120 : kind === 'sand' ? 70 : kind === 'petals' ? (V.quality > 0 ? 52 : 24) : 0;
  for (let i = 0; i < wx.n; i++) { wx.x[i] = Math.random() * 1000; wx.y[i] = Math.random() * 1000; wx.s[i] = 0.5 + Math.random(); }
}
// v10o: on the Endless Road the weather changes on the move: the old one fades out, the new one fades in
function drawWeather(ctx, dt, t, car) {
  if (wx.next) { wx.a = (wx.a == null ? 1 : wx.a) - dt / 2.5; if (wx.a <= 0 || !wx.n && wx.kind !== 'fog') { const k = wx.next; initWeather(k); wx.a = 0; } }
  else if (wx.a != null && wx.a < 1) wx.a = Math.min(1, wx.a + dt / 4);
  const al = wx.a == null ? 1 : wx.a; if (al <= 0.01) return;
  if (al >= 1) { drawWeather0(ctx, dt, t, car); return; }
  ctx.save(); ctx.globalAlpha = al; drawWeather0(ctx, dt, t, car); ctx.restore();
}
function drawWeather0(ctx, dt, t, car) {
  const W = V.W, H = V.H, kind = wx.kind;
  if (kind === 'fog') {
    const st = typeof G !== 'undefined' && G.run && G.run.W ? G.run.W.stage : null;
    const light = !!(st && st.fogLight);
    let topA = light ? 0.44 : 0.88, midA = light ? 0.18 : 0.44, botA = light ? 0.04 : 0.1, sun = 0;
    if (st && st.fogLight && st.cliffSide && G.run && G.run.W && G.run.W.track) {
      const tr = G.run.W.track, prog = clamp((car.fi - tr.startI) / Math.max(1, tr.finishI - tr.startI), 0, 1);
      const dens = prog < 0.25 ? lerp(0.45, 0.92, prog / 0.25)
        : prog < 0.78 ? 0.92 + 0.07 * Math.sin(t * 0.45 + prog * 12)
        : lerp(0.92, 0.14, (prog - 0.78) / 0.22);
      topA = 0.78 * dens; midA = 0.36 * dens; botA = 0.08 * dens;
      sun = smooth(clamp((prog - 0.72) / 0.24, 0, 1));
    }
    const g = ctx.createLinearGradient(0, 0, 0, V.ay);
    g.addColorStop(0, 'rgba(216,226,232,' + topA.toFixed(3) + ')');
    g.addColorStop(0.55, 'rgba(216,226,232,' + midA.toFixed(3) + ')');
    g.addColorStop(1, 'rgba(216,226,232,' + botA.toFixed(3) + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, V.ay);
    ctx.fillStyle = 'rgba(216,226,232,' + botA.toFixed(3) + ')'; ctx.fillRect(0, V.ay, W, H - V.ay);
    if (sun > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sg = ctx.createRadialGradient(W * 0.82, H * 0.08, 6, W * 0.82, H * 0.08, Math.max(W, H) * 0.68);
      sg.addColorStop(0, 'rgba(255,232,162,' + (0.34 * sun).toFixed(3) + ')');
      sg.addColorStop(0.42, 'rgba(255,196,110,' + (0.16 * sun).toFixed(3) + ')');
      sg.addColorStop(1, 'rgba(255,168,80,0)');
      ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    return;
  }
  if (!wx.n) return;
  // the world sliding under the camera pushes the flakes/drops the other way
  const vxS = -(car.vx * cam.cs - car.vy * cam.sn), vyS = -(car.vx * cam.sn + car.vy * cam.cs) * SQ;
  const rx = vxS * dt * 0.5, ry = vyS * dt * 0.5;
  if (kind === 'rain') {
    const windX = -55 + clamp(vxS * 0.14, -90, 90);
    ctx.strokeStyle = 'rgba(195,218,242,0.58)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < wx.n; i++) {
      const spd = 500 * wx.s[i];
      wx.x[i] += windX * dt + rx; wx.y[i] += spd * dt + ry;
      const x = ((wx.x[i] % W) + W) % W, y = ((wx.y[i] % H) + H) % H;
      const len = 6 + wx.s[i] * 4, dx = (windX / 500) * len;
      ctx.moveTo(x | 0, y | 0);
      ctx.lineTo((x + dx) | 0, (y + len) | 0);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(52,72,102,0.12)'; ctx.fillRect(0, 0, W, H);
  } else if (kind === 'snow') {
    for (let i = 0; i < wx.n; i++) {
      wx.x[i] += (Math.sin(t * 1.4 + i) * 18 - 12) * dt + rx; wx.y[i] += 48 * wx.s[i] * dt + ry;
      const x = ((wx.x[i] % W) + W) % W, y = ((wx.y[i] % H) + H) % H;
      ctx.fillStyle = wx.s[i] > 1.1 ? 'rgba(255,255,255,0.95)' : 'rgba(235,242,250,0.72)';
      const s = wx.s[i] > 1.2 ? 2 : 1; ctx.fillRect(x | 0, y | 0, s, s);
    }
  } else if (kind === 'sand') {
    ctx.fillStyle = 'rgba(226,170,96,0.2)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(250,214,150,0.52)';
    for (let i = 0; i < wx.n; i++) {
      wx.x[i] += 440 * wx.s[i] * dt + rx; wx.y[i] += (42 + Math.sin(t * 2 + i) * 16) * dt + ry;
      const x = ((wx.x[i] % W) + W) % W, y = ((wx.y[i] % H) + H) % H;
      ctx.fillRect(x | 0, y | 0, 7 + (wx.s[i] * 6 | 0), 1);
    }
  } else if (kind === 'petals') {
    const n = V.quality > 0 ? wx.n : Math.min(wx.n, 24);
    for (let i = 0; i < n; i++) {
      wx.x[i] += (-26 + Math.sin(t * 2.1 + i * 1.7) * 20) * dt + rx * 0.7;
      wx.y[i] += (28 * wx.s[i] + Math.cos(t * 1.6 + i) * 6) * dt + ry * 0.7;
      const x = ((wx.x[i] % W) + W) % W, y = ((wx.y[i] % H) + H) % H;
      ctx.fillStyle = (i % 3 === 0) ? 'rgba(255,216,232,0.88)' : (i % 3 === 1) ? 'rgba(248,184,208,0.84)' : 'rgba(242,154,184,0.78)';
      ctx.fillRect(x | 0, y | 0, wx.s[i] > 1.05 ? 2 : 1, 2);
    }
  }
}

// ----- the frame -----
const _ord = [], _key = new Float32Array(4096), _dx = new Float32Array(4096), _dy = new Float32Array(4096);
const _item = [];
// spare frame time paints the ground that is coming up, a few rows at a time: first along the road ahead, then around
// where the camera will be in about a second (off-road in the open map, or when the road bends back)
function prefetchGround(world, run, wcx, wcy, vr, until) {
  if (performance.now() >= until) return;
  const tr = world.track, car = run.car;
  if (car.fi >= 0) for (let a = 20; a <= 260; a += 24) {
    trackPoint(tr, car.fi + a + car.speed / 5, 0, _pf);
    const cx = Math.floor(_pf.x / CS), cy = Math.floor(_pf.y / CS);
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      if (world.chunks.get(chunkKey(cx + ox, cy + oy))) continue;
      if (!pumpChunk(world, cx + ox, cy + oy, until) || performance.now() >= until) return;
    }
  }
  const lead = 0.9, px = wcx + (car.vx || 0) * lead, py = wcy + (car.vy || 0) * lead, r = vr + CS * 0.6;
  const c0x = Math.floor((px - r) / CS), c1x = Math.floor((px + r) / CS), c0y = Math.floor((py - r) / CS), c1y = Math.floor((py + r) / CS);
  let bx = 0, by = 0, bd = 1e18;
  for (let cy = c0y; cy <= c1y; cy++) for (let cx = c0x; cx <= c1x; cx++) {
    if (world.chunks.get(chunkKey(cx, cy))) continue;
    const dx = cx * CS + CS / 2 - px, dy = cy * CS + CS / 2 - py, d = dx * dx + dy * dy;
    if (d < bd) { bd = d; bx = cx; by = cy; }
  }
  if (bd < 1e18) pumpChunk(world, bx, by, until);
}
function renderFrame(G, dt) {
  if (!G || G.state === 'loading' || !G.W || !G.run) return;
  const ctx = V.ctx, W = V.W, H = V.H, world = G.W, run = G.run;
  const frozen = G.state === 'paused' || !(dt > 0);
  if (!frozen) V.frame++;
  camMatrix();
  const th = world.theme;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = cssCol(th.ground[1]); ctx.fillRect(0, 0, W, H);
  // --- ground ---
  const topD = V.ay / SQ, botD = (H - V.ay) / SQ;
  const rad = Math.hypot(W / 2, Math.max(topD, botD)) + 8;
  // centre of the screen in world space
  const cyS = (H / 2 - V.ay) / SQ;
  const wcx = cam.x + (-cam.sn) * 0 + (cam.cs * 0 + cam.sn * cyS), wcy = cam.y + (-cam.sn * 0 + cam.cs * cyS);
  const vr = Math.hypot(W / 2, H / 2 / SQ) + 4;
  const c0x = Math.floor((wcx - vr) / CS), c1x = Math.floor((wcx + vr) / CS), c0y = Math.floor((wcy - vr) / CS), c1y = Math.floor((wcy + vr) / CS);
  ctx.setTransform(cam.a, cam.b, cam.c, cam.d, cam.e, cam.f);
  // painting ground costs time: a piece on screen that is not ready yet gets a few milliseconds a frame and is drawn once
  // done (the plain ground colour shows meanwhile), so a fast car never freezes the game waiting for it
  const tg0 = performance.now(), gUntil = tg0 + (G.chunkBoost > 0 ? 14 : G.chunkMs || 6);
  const half = CS / 2, cr = CS * 0.72;
  for (let cy = c0y; cy <= c1y; cy++) for (let cx = c0x; cx <= c1x; cx++) {
    const mx = cx * CS + half, my = cy * CS + half;
    const sx = scrX(mx, my), sy = scrY(mx, my);
    if (sx < -cr || sx > W + cr || sy < -cr || sy > H + cr) continue;
    let ch = world.chunks.get(chunkKey(cx, cy));
    if (!ch) { if (performance.now() < gUntil) ch = pumpChunk(world, cx, cy, gUntil); if (!ch) continue; }
    ch.used = V.frame;
    ctx.drawImage(ch.cv, ch.x0, ch.y0);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if ((V.frame & 127) === 0) trimChunks(world, V.frame, 260);
  if (G.cue && run && !G.attract && G.cue.i > run.car.fi + 4) drawCue(ctx, world, G.cue, run.car);
  if (run && run.end) drawEndMarks(ctx, world, run);
  // spare frame time: paint the ground that is coming up, one piece at a time, so a fast corner never has to wait for it
  if (run && !frozen) prefetchGround(world, run, wcx, wcy, vr, tg0 + (G.chunkPre || 3));
  // --- gather sprites ---
  const GC = world.GC;
  const gx0 = Math.max(0, Math.floor((wcx - vr - 40 - world.gx0) / GC)), gx1 = Math.min(world.ggw - 1, Math.floor((wcx + vr + 40 - world.gx0) / GC));
  const gy0 = Math.max(0, Math.floor((wcy - vr - 40 - world.gy0) / GC)), gy1 = Math.min(world.ggh - 1, Math.floor((wcy + vr + 40 - world.gy0) / GC));
  let n = 0;
  const ox = world.ox, oy = world.oy, om = world.om, ofl = world.ofl, models = world.models;
  outer: for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
    const c = gy * world.ggw + gx;
    for (let j = world.gstart[c]; j < world.gstart[c + 1]; j++) {
      const o = world.gitems[j];
      if (om[o] < 0 || (ofl[o] & OB_GONE)) continue;
      const sx = scrX(ox[o], oy[o]), sy = scrY(ox[o], oy[o]);
      const b = models[om[o]].bake;
      const padB = (b.ch - b.ay) + (b.shadow ? b.shadow.ch - b.shadow.ay : 0);
      const padR = b.shadow ? b.shadow.cw - b.shadow.ax : b.ax;
      if (sx < -padR || sx > W + b.ax || sy < -padB || sy > H + b.ay) continue;
      if (n >= 4000) break outer;
      _item[n] = o; _dx[n] = sx; _dy[n] = sy; _key[n] = sy; _ord[n] = n; n++;
    }
  }
  const nObj = n;
  // dynamic things: cars (-1), ghost (-2), debris (-3 - index)
  const car = run.car;
  const csx = scrX(car.x, car.y), csy = scrY(car.x, car.y);
  if (n < 4096) { _item[n] = -1; _dx[n] = csx; _dy[n] = csy; _key[n] = csy + 3; _ord[n] = n; n++; }
  if (G.extra) for (let k = 0; k < G.extra.length && n < 4096; k++) { const g = G.extra[k]; _item[n] = -1000 - k; _dx[n] = scrX(g.x, g.y); _dy[n] = scrY(g.x, g.y); _key[n] = _dy[n] + 3; _ord[n] = n; n++; }
  if (G.ghost && n < 4096) { const g = G.ghost; _item[n] = -2; _dx[n] = scrX(g.x, g.y); _dy[n] = scrY(g.x, g.y); _key[n] = _dy[n] + 3; _ord[n] = n; n++; }
  for (let i = 0; i < debris.length && n < 4096; i++) { const d = debris[i]; _item[n] = -3 - i; _dx[n] = scrX(d.x, d.y); _dy[n] = scrY(d.x, d.y); _key[n] = _dy[n]; _ord[n] = n; n++; }
  _ord.length = n;
  _ord.sort((p, q) => _key[p] - _key[q]);
  // HD cars (2x voxels) are drawn at half scale on the track; slow phones switch the player's car to a 48-angle bake asynchronously
  const carSc = car.model && car.model.hd ? (car.model.trackScale || 0.5) : 1;
  if (G.state === 'race' && car.model && car.model.hd && !G.carBaked && V.quality > 0) {
    G.carSlowT = G.fps < 48 ? (G.carSlowT || 0) + dt : Math.max(0, (G.carSlowT || 0) - dt * 0.5);
    if (G.carSlowT > 2.5) { G.carBaked = true; G.carSlowT = 0; }
  }
  const wantBakedCar = !!(car.model && car.model.hd && (V.quality === 0 || G.carBaked));
  if (wantBakedCar && (!car.model.bake || car.model.bake.N !== 48 || car.model.bake.scale !== carSc)) bakeModelAsync(car.model, 48, carSc);
  const useBakedCar = !!(wantBakedCar && car.model.bake && car.model.bake.N === 48 && car.model.bake.scale === carSc);
  const modSc = (m) => m && m.hd ? (m.trackScale || 0.5) : 1;
  // --- shadows ---
  const dark = world.tod.dark || 0;
  if (V.quality > 0) {
    const sx2 = V.shx; sx2.setTransform(1, 0, 0, 1, 0, 0); sx2.clearRect(0, 0, W, H);
    for (let i = 0; i < nObj; i++) { const o = _item[i]; drawBakedShadow(sx2, models[om[o]], _dx[i], _dy[i], world.orot[o] + cam.phi); }
    for (let i = 0; i < debris.length; i++) { const d = debris[i]; if (d.life < 0.5 && (V.frame & 1)) continue; drawBakedShadow(sx2, d.m, scrX(d.x, d.y) + d.z * SH_DX, scrY(d.x, d.y) + d.z * SH_DY, d.rot + cam.phi); }
    if (G.extra) for (let k = 0; k < G.extra.length; k++) { const g = G.extra[k]; if (g.model && g.model.bake) drawBakedShadow(sx2, g.model, scrX(g.x, g.y), scrY(g.x, g.y), g.a + cam.phi); else drawStackShadowLive(sx2, g.model, scrX(g.x, g.y), scrY(g.x, g.y), g.a + cam.phi, 0, modSc(g.model)); }
    if (G.ghost && G.ghost.solid) { const g = G.ghost; if (g.model && g.model.bake) drawBakedShadow(sx2, g.model, scrX(g.x, g.y), scrY(g.x, g.y), g.a + cam.phi); else drawStackShadowLive(sx2, g.model, scrX(g.x, g.y), scrY(g.x, g.y), g.a + cam.phi, 0, modSc(g.model)); }
    if (car.sink < 0.2) {
      if (useBakedCar && car.model.bake) drawBakedShadow(sx2, car.model, csx + car.z * SH_DX, csy + car.z * SH_DY, car.a + cam.phi);
      else drawStackShadowLive(sx2, car.model, csx, csy, car.a + cam.phi, car.z, carSc);
    }
    ctx.globalAlpha = dark ? 0.16 : (world.stage.weather === 'fog' || world.stage.weather === 'rain' ? 0.2 : 0.3);
    ctx.drawImage(V.sh, 0, 0);
    ctx.globalAlpha = 1;
  }
  // --- sprites back to front ---
  const tAnim = G.time * 3;
  const excite = car.speed > 40;
  const carJig = car.bump > 0.2 && (V.frame & 2) ? 1 : 0;
  const carPitch = car.pitch + (car.air ? clamp(car.vz / 900, -0.12, 0.12) : 0);
  const carSpread = 1 - car.squash * 0.25;
  let carQ = -1, hidden = false;
  for (let q = 0; q < n; q++) {
    const i = _ord[q], o = _item[i];
    if (o >= 0) {
      // v11: is something tall drawn over the car? Only then is the see-through copy of the car needed
      if (carQ >= 0 && !hidden) { const mm = models[om[o]], b = mm.bake; if (mm.n >= 12 && _dx[i] - b.ax < csx + 15 && _dx[i] - b.ax + b.cw > csx - 15 && _dy[i] - b.ay < csy + 6 && _dy[i] - b.ay + b.ch > csy - 18) hidden = true; }
      let m = models[om[o]];
      if ((ofl[o] & OB_ANIM) && excite) {
        const dxw = ox[o] - car.x, dyw = oy[o] - car.y;
        if (dxw * dxw + dyw * dyw < 240 * 240 && ((tAnim + world.oph[o] * 0.05) & 1)) { const m2 = models[om[o] + 1]; if (m2 && m2.bake) m = m2; }
      }
      drawBaked(ctx, m, _dx[i], _dy[i], world.orot[o] + cam.phi);
    } else if (o === -1) {
      if (car.sink > 0.2) continue;
      const blink = car._invulnT > 0 && ((V.frame >> 2) & 1);
      if (typeof drawContactShadow === 'function') drawContactShadow(ctx, car.model, csx, csy, car.a + cam.phi, car.z, carSc);
      if (blink) ctx.globalAlpha = 0.42;
      if (useBakedCar && car.model.bake) drawBaked(ctx, car.model, csx, csy - car.z - carJig, car.a + cam.phi);
      else drawStackLive(ctx, car.model, csx, csy - car.z - carJig, car.a + cam.phi, { roll: car.roll * carSc, pitch: carPitch * carSc, spread: carSpread * carSc, scale: carSc });
      if (blink) ctx.globalAlpha = 1;
      carQ = q;
    } else if (o <= -1000) {
      const g = G.extra[-1000 - o];
      if (g.model && g.model.bake) drawBaked(ctx, g.model, _dx[i], _dy[i], g.a + cam.phi);
      else { const gs = modSc(g.model); drawStackLive(ctx, g.model, _dx[i], _dy[i], g.a + cam.phi, { outline: true, scale: gs, spread: gs }); }
      if (g.police) {
        const ang = g.a + cam.phi, px = -Math.sin(ang) * 3.5, py = Math.cos(ang) * 3.5 * SQ;
        const fl = Math.sin(G.time * 16 + (g.phase || 0)) >= 0;
        const lx = _dx[i] + (fl ? -px : px), ly = _dy[i] - 9 + (fl ? -py : py);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = fl ? 'rgba(255,36,36,0.68)' : 'rgba(36,112,255,0.68)';
        ctx.beginPath(); ctx.arc(lx, ly, 9, 0, TAU); ctx.fill();
        ctx.fillStyle = fl ? '#ff5a5a' : '#68a8ff';
        ctx.beginPath(); ctx.arc(lx, ly, 3.2, 0, TAU); ctx.fill();
        ctx.restore();
      }
    } else if (o === -2) {
      const g = G.ghost;
      ctx.globalAlpha = g.solid ? 1 : 0.48;
      if (g.model && g.model.bake) drawBaked(ctx, g.model, _dx[i], _dy[i], g.a + cam.phi); // the racha rival is baked ahead of time
      else { const gs = modSc(g.model); drawStackLive(ctx, g.model, _dx[i], _dy[i], g.a + cam.phi, { outline: !!g.solid, scale: gs, spread: gs }); }
      ctx.globalAlpha = 1;
      if (g.medal && !g.solid) {
        const pt = LANG === 'pt';
        const lbl = g.medal >= 4 ? (pt ? 'PLATINA' : 'PLATINUM') : g.medal === 3 ? (pt ? 'OURO' : 'GOLD') : g.medal === 2 ? (pt ? 'PRATA' : 'SILVER') : 'BRONZE';
        const col = g.medal >= 4 ? '#7be7ff' : g.medal === 3 ? '#ffd23f' : g.medal === 2 ? '#dce4ee' : '#e09a5a';
        ctx.save();
        ctx.font = '700 8px sans-serif'; ctx.textAlign = 'center';
        ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(13,15,21,0.85)'; ctx.fillStyle = col;
        ctx.strokeText(lbl, Math.round(_dx[i]), Math.round(_dy[i]) - 15);
        ctx.fillText(lbl, Math.round(_dx[i]), Math.round(_dy[i]) - 15);
        ctx.restore();
      }
    } else {
      const d = debris[-3 - o];
      if (d.life < 0.5 && (V.frame & 1)) continue;
      drawBaked(ctx, d.m, _dx[i], _dy[i] - d.z, d.rot + cam.phi);
    }
  }
  drawParticles(ctx);
  // the car shows faintly through whatever stands in front of it
  if (hidden && car.sink < 0.2) {
    ctx.globalAlpha = 0.3;
    if (useBakedCar && car.model.bake) drawBaked(ctx, car.model, csx, csy - car.z - carJig, car.a + cam.phi);
    else drawStackLive(ctx, car.model, csx, csy - car.z - carJig, car.a + cam.phi, { roll: car.roll * carSc, pitch: carPitch * carSc, spread: carSpread * carSc, scale: carSc, outline: false });
    ctx.globalAlpha = 1;
  }
  // --- light (half-resolution V.lt for 75% less fillrate on mobile) ---
  const tod = world.tod;
  if (tod.amb) {
    const lx = V.ltx, lw = V.lt.width, lh = V.lt.height;
    lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'source-over';
    lx.fillStyle = 'rgb(' + tod.amb[0] + ',' + tod.amb[1] + ',' + tod.amb[2] + ')'; lx.fillRect(0, 0, lw, lh);
    if (tod.lights) {
      lx.setTransform(0.5, 0, 0, 0.5, 0, 0);
      lx.globalCompositeOperation = 'lighter';
      const gs = glowSprite();
      for (let i = 0; V.quality > 0 && i < nObj; i++) {
        const o = _item[i], g = modelGlow(models[om[o]]); if (!g) continue;
        const r = g[1]; lx.globalAlpha = 0.8; lx.drawImage(gs, _dx[i] - r, _dy[i] - g[2] - r * 0.8, r * 2, r * 1.6);
      }
      lx.globalAlpha = 1;
      // headlights lie on the ground
      if (car.sink < 0.2) {
        const cs = Math.cos(car.a), sn = Math.sin(car.a);
        lx.setTransform((cam.a * cs + cam.c * sn) * 0.5, (cam.b * cs + cam.d * sn) * 0.5, (-cam.a * sn + cam.c * cs) * 0.5, (-cam.b * sn + cam.d * cs) * 0.5, csx * 0.5, csy * 0.5);
        { const hd = car.dmgLvl || 0, fk = Math.sin(G.time * 37.3 + Math.sin(G.time * 13.7) * 2.1); if (hd >= 3) lx.globalAlpha = (G.time * 7 | 0) % 5 ? 0.75 : 0.5; else if (hd >= 1) lx.globalAlpha = fk > (hd >= 2 ? 0.55 : 0.85) ? (hd >= 2 ? 0.55 : 0.75) : 1; const cn = coneSprite(); if (hd >= 3) lx.drawImage(cn, 8, -75, cn.width * 0.75, cn.height * 0.75); else lx.drawImage(cn, 8, -100); lx.globalAlpha = 1; }
        lx.setTransform(0.5, 0, 0, 0.5, 0, 0);
        lx.globalAlpha = 0.55; lx.drawImage(gs, csx - 40, csy - 36, 80, 64); lx.globalAlpha = 1;
        if (car.brk > 0.1) { lx.globalAlpha = 0.5; lx.fillStyle = '#ff3020'; lx.beginPath(); lx.arc(csx - Math.cos(car.a + cam.phi) * 16, csy - Math.sin(car.a + cam.phi) * 16 * SQ, 14, 0, TAU); lx.fill(); lx.globalAlpha = 1; }
      }
    }
    ctx.globalCompositeOperation = 'multiply'; ctx.imageSmoothingEnabled = true; ctx.drawImage(V.lt, 0, 0, W, H); ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'source-over';
    if (tod.glow) { const g = ctx.createLinearGradient(0, 0, W, H * 0.6); g.addColorStop(0, 'rgba(' + tod.glow[0] + ',' + tod.glow[1] + ',' + tod.glow[2] + ',' + tod.glow[3] + ')'); g.addColorStop(1, 'rgba(255,120,60,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    if (tod.lights && tod.dark >= 1 && world.country.id === 'se') drawAurora(ctx, G.time);
  }
  if (car.brk > 0.1 && car.sink < 0.2) { // brake lights by day and by night, so two thumbs on the glass show at once
    const bx = csx - Math.cos(car.a + cam.phi) * 13, by = csy - car.z - Math.sin(car.a + cam.phi) * 13 * SQ - 4, px = -Math.sin(car.a + cam.phi) * 5, py = Math.cos(car.a + cam.phi) * 5 * SQ;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,40,20,0.45)'; ctx.beginPath(); ctx.arc(bx, by, 12, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff3a24'; for (const e of [-1, 1]) { ctx.beginPath(); ctx.arc(bx + px * e, by + py * e, 3, 0, TAU); ctx.fill(); } ctx.restore(); }
  if (V.flashes && V.flashes.length) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = V.flashes.length - 1; i >= 0; i--) {
      const f = V.flashes[i];
      if (!frozen) f.t -= dt;
      if (f.t <= 0) { V.flashes.splice(i, 1); continue; }
      if (f.t > f.dur) continue;
      const al = clamp(f.t / f.dur, 0, 1), fx = scrX(f.x, f.y), fy = scrY(f.x, f.y) - 8;
      ctx.fillStyle = 'rgba(255,255,240,' + (0.85 * al).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(fx, fy, 4 + 12 * (1 - al), 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,' + al.toFixed(2) + ')';
      ctx.fillRect((fx - 1) | 0, (fy - 8) | 0, 2, 16); ctx.fillRect((fx - 8) | 0, (fy - 1) | 0, 16, 2);
    }
    ctx.restore();
  }
  drawWeather(ctx, frozen ? 0 : dt, G.time, car);
  // v11: thin speed lines at the sides of the screen, only through the 0.4 s PERFECT boost
  if (car._boost > 0 && !G.attract) {
    const al = clamp(car._boost / 0.4, 0, 1), ww = Math.max(18, W * 0.1);
    ctx.fillStyle = 'rgba(255,255,255,' + (0.55 * al).toFixed(2) + ')';
    for (let k = 0; k < 14; k++) { const r1 = hashf(k, V.frame >> 1, 7), r2 = hashf(k, V.frame >> 1, 9), left = k & 1;
      const x = left ? r1 * ww : W - r1 * ww, y = r2 * H, len = 12 + r1 * 26 * al; ctx.fillRect(x | 0, y | 0, 1, len | 0); }
  }
}
function drawAurora(ctx, t) {
  ctx.globalCompositeOperation = 'lighter';
  for (let b = 0; b < 3; b++) {
    ctx.fillStyle = ['rgba(60,220,150,0.07)', 'rgba(80,200,220,0.06)', 'rgba(140,120,240,0.05)'][b];
    for (let x = 0; x < V.W; x += 8) {
      const y = 14 + b * 16 + Math.sin(x * 0.02 + t * 0.4 + b * 2) * 12 + Math.sin(x * 0.007 - t * 0.2) * 16;
      ctx.fillRect(x, y, 8, 30 + Math.sin(x * 0.05 + t + b) * 12);
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}

// ----- effects raised by the simulation -----
function dustCol(world, surf) {
  const th = world.theme;
  switch (surf) {
    case SURF.gravel: return cssCol(th.road.gravel ? th.road.gravel.c[3] : 0xc2b497);
    case SURF.dirt: return cssCol(th.road.dirt ? th.road.dirt.c[3] : 0xd58854);
    case SURF.sand: return cssCol(th.road.sand ? th.road.sand.c[3] : 0xe6c590);
    case SURF.snow: return '#f4f8fc';
    case SURF.mud: return '#6a543c';
    case SURF.ice: return '#e4f0f8';
    case SURF.rough: return th.tuft === 'snow' ? '#f4f8fc' : th.tuft === 'ripple' ? cssCol(th.ground[3]) : cssCol(mixCol(th.ground[1], 0x8a7a5a, 0.6));
    default: return '#d8d8d8';
  }
}
const LEAFY = /pine|spruce|birch|oak|sitka|cedar|sakura|maple|olive|cypress|acacia|palm|bush|hedge|poplar|bamboo|ipe|coqueiro|gorse|heather|berry/;
const POPCARS = { gaivota: 1, opalao: 1, rebelde: 1, onca: 1 };
function sparks(x, y, vx, vy, n) {
  for (let k = 0; k < n; k++) { const a = Math.random() * TAU, s = 40 + Math.random() * 110;
    spawnP(1, x, y, 3 + Math.random() * 4, vx * 0.35 + Math.cos(a) * s, vy * 0.35 + Math.sin(a) * s, 50 + Math.random() * 90, 0.2 + Math.random() * 0.25, 1, 0, k % 3 === 0 ? '#fff6c8' : k % 3 === 1 ? '#ffd040' : '#ff8a28'); }
}
function backfire(car, big) {
  if (car.air || car.sink > 0) return;
  const ca = Math.cos(car.a), sa = Math.sin(car.a), ex = car.x - ca * 13, ey = car.y - sa * 13;
  for (let k = 0; k < (big ? 9 : 5); k++) spawnP(1, ex, ey, 3, car.vx * 0.5 - ca * (40 + Math.random() * 60) + (Math.random() - 0.5) * 30, car.vy * 0.5 - sa * (40 + Math.random() * 60) + (Math.random() - 0.5) * 30, 15 + Math.random() * 20, 0.12 + Math.random() * 0.12, k < 2 ? 2 : 1, 0, k % 3 === 0 ? '#fff4b0' : k % 3 === 1 ? '#ffb030' : '#ff5a1e');
  spawnP(0, ex - ca * 3, ey - sa * 3, 3, car.vx * 0.3 - ca * 20, car.vy * 0.3 - sa * 20, 8, 0.35, 2, 6, '#5a5a60');
  if (typeof G !== 'undefined' && !G.attract && Audio2.backfire) Audio2.backfire(big);
}
function finishCelebration(run) {
  if (!run || !run.W || !run.W.track) return;
  const tr = run.W.track, fi = tr.finishI, P = {};
  trackPoint(tr, fi, 0, P);
  const hw = tr.w[clamp(fi | 0, 0, tr.n - 1)] || 24, nx = -Math.sin(P.a), ny = Math.cos(P.a);
  const cid = (run.W.country && run.W.country.id) || 'br', fl = typeof FLAGS !== 'undefined' && FLAGS[cid];
  const cols = fl ? fl[0].concat(fl[2] != null ? [fl[2]] : []).map(cssCol) : ['#ff5a1f', '#ffd23f', '#ffffff'];
  for (const side of [-1, 1]) {
    const bx = P.x + nx * side * (hw + 6), by = P.y + ny * side * (hw + 6);
    for (let k = 0; k < 18; k++) {
      const a = Math.random() * TAU, s = 35 + Math.random() * 115;
      spawnP(1, bx, by, 10 + Math.random() * 8, Math.cos(a) * s - nx * side * 40, Math.sin(a) * s - ny * side * 40, 80 + Math.random() * 110, 0.9 + Math.random() * 0.7, 2, 0, cols[k % cols.length]);
    }
  }
  V.flashes = V.flashes || [];
  for (let k = 0; k < 4; k++) {
    const side = (k & 1) ? 1 : -1, off = hw + 14 + Math.random() * 22, along = (Math.random() - 0.5) * 44;
    const Q = {}; trackPoint(tr, clamp(fi + along / STEP, 0, tr.n - 1), side * off, Q);
    V.flashes.push({ x: Q.x, y: Q.y, dur: 0.16, t: 0.16 + k * 0.14 + Math.random() * 0.08 });
  }
}
function carEffects(G, dt) {
  const run = G.run, car = run.car, world = G.W;
  if (car.air || car.sink > 0) return;
  const step = Math.max(0, (dt || 1 / 60) * 60);
  if (step <= 0) return;
  const prob = (p) => p >= 1 ? Math.min(1, step) : 1 - Math.pow(Math.max(0, 1 - p), step);
  const ca = Math.cos(car.a), sa = Math.sin(car.a);
  // v11: metal sparks while scraping a wall, a guard-rail or a rock
  if (car._contact > 0.1 && car.speed > 40 && car._cx != null) {
    const m = car._cm >= 0 ? world.models[car._cm] : null;
    if (!(m && LEAFY.test(m.name)) && Math.random() < prob(0.9)) sparks(car._cx, car._cy, car.vx, car.vy, 2 + (car.speed / 80 | 0));
  }
  // v11: exhaust: a short flame on a quick upshift in the sporty cars, and a hot trail through the PERFECT boost
  const ex = car.x - ca * 13, ey = car.y - sa * 13;
  if (car.gear > (car._lg || 9) && car.thr > 0.5 && car.speed > 60 && POPCARS[car.spec.id]) backfire(car, false);
  car._lg = car.gear;
  if (car._boost > 0 && !G.attract && Math.random() < prob(0.8)) spawnP(1, ex + (Math.random() - 0.5) * 3, ey + (Math.random() - 0.5) * 3, 3, -ca * 60 + (Math.random() - 0.5) * 20, -sa * 60 + (Math.random() - 0.5) * 20, 10, 0.22, 2, 0, Math.random() < 0.5 ? '#ffb030' : '#ff6a20');
  // low integrity visual feedback: continuous hood smoke below 40% HP, sparks below 20% HP
  if (!world.free && car.hp != null && car.hp < 40) {
    const hx = car.x + ca * 9, hy = car.y + sa * 9, sev = clamp((40 - car.hp) / 40, 0, 1);
    if (Math.random() < prob(0.28 + 0.55 * sev)) {
      const col = car.hp < 20 ? '#2b2d34' : car.hp < 30 ? '#4e525c' : '#8a8e96';
      spawnP(0, hx + (Math.random() - 0.5) * 4, hy + (Math.random() - 0.5) * 4, 6, car.vx * 0.25 + (Math.random() - 0.5) * 18, car.vy * 0.25 + (Math.random() - 0.5) * 18, 24 + Math.random() * 18, 0.55 + Math.random() * 0.4, 2.5 + sev * 1.5, 7 + sev * 4, col);
    }
    if (car.hp < 20 && Math.random() < prob(0.22 + 0.25 * (20 - car.hp) / 20)) {
      const a = Math.random() * TAU, sv = 25 + Math.random() * 65;
      spawnP(1, hx + (Math.random() - 0.5) * 4, hy + (Math.random() - 0.5) * 4, 6, car.vx * 0.3 + Math.cos(a) * sv, car.vy * 0.3 + Math.sin(a) * sv, 45 + Math.random() * 45, 0.22 + Math.random() * 0.16, 1, 0, Math.random() < 0.5 ? '#ffd23f' : '#ff7a28');
    }
  }
  const su = SURFS[car.surf];
  const rx = car.x - ca * 11, ry = car.y - sa * 11;
  const sp = car.speed;
  const wheelspin = car.thr > 0.5 && sp < 120 && run.state !== 'count';
  const sliding = car.slip > 26;
  const loose = su.dust;
  if (car.water === 1 && sp > 30) {
    const wn = Math.floor(3 * step) + (Math.random() < (3 * step) % 1 ? 1 : 0);
    for (let k = 0; k < wn; k++) spawnP(1, car.x + (Math.random() - 0.5) * 14, car.y + (Math.random() - 0.5) * 14, 1, car.vx * 0.3 + (Math.random() - 0.5) * 90, car.vy * 0.3 + (Math.random() - 0.5) * 90, 60 + Math.random() * 90, 0.5, Math.random() < 0.4 ? 2 : 1, 0, Math.random() < 0.5 ? '#eaf4fa' : cssCol(world.theme.water[2]));
    return;
  }
  if (loose) {
    const amt = clamp(sp / 150, 0, 1) * 0.5 + (sliding ? 0.5 : 0) + (wheelspin ? 0.5 : 0);
    if (Math.random() < prob(amt)) {
      const col = dustCol(world, car.surf), side = Math.random() < 0.5 ? -5 : 5;
      spawnP(0, rx - sa * side, ry + ca * side, 2, car.vx * 0.25 + (Math.random() - 0.5) * 30, car.vy * 0.25 + (Math.random() - 0.5) * 30, 14, 0.5 + Math.random() * 0.5, 2 + Math.random() * 2, 7, col);
    }
    if ((sliding || wheelspin) && Math.random() < prob(0.5)) {
      const side = Math.random() < 0.5 ? -5 : 5;
      spawnP(1, rx - sa * side, ry + ca * side, 1, -car.vx * 0.2 + (Math.random() - 0.5) * 70 - sa * car.vl * 0.5, -car.vy * 0.2 + (Math.random() - 0.5) * 70 + ca * car.vl * 0.5, 50 + Math.random() * 60, 0.45, 1, 0, car.surf === SURF.snow ? '#ffffff' : (car.surf === SURF.mud ? '#3a3026' : '#5a544c'));
    }
  } else if (sliding && sp > 50 && car.surf !== SURF.ice) {
    if (Math.random() < prob(0.6)) spawnP(0, rx + (Math.random() - 0.5) * 8, ry + (Math.random() - 0.5) * 8, 2, car.vx * 0.2, car.vy * 0.2, 10, 0.5, 2, 6, run.wet ? '#b8c8d8' : '#e2e2e2');
  }
  if (run.wet && sp > 80 && !loose && Math.random() < prob(0.5)) spawnP(0, rx, ry, 2, car.vx * 0.3 + (Math.random() - 0.5) * 20, car.vy * 0.3 + (Math.random() - 0.5) * 20, 16, 0.4, 2, 7, '#b8c8d8');
  // a real slide: smoke or dust thrown out from the rear wheels, away from the corner, and two unbroken lines
  // that stay on the ground for the whole stage. Smoke grows with angle x speed and keeps the colour of the ground.
  const dk = clamp(driftK(car), 0, 1), lowQ = V.quality === 0;
  const tarm = car.surf === SURF.tarmac || car.surf === SURF.cobble || car.surf === SURF.wood;
  if (dk > 0.2 && sp > 35 && car.on) {
    const h = Math.atan2(car.vy, car.vx), so = sign(car.w || 1), ox = Math.sin(h) * so, oy = -Math.cos(h) * so;
    const av = dk * clamp(sp / (190 * spdK() / SPD_BASE), 0.3, 1.2); // angle x speed
    const mud = car.surf === SURF.mud, snow = car.surf === SURF.snow;
    const col = mud ? '#4a3a2a' : loose ? dustCol(world, car.surf) : snow ? '#ffffff' : run.wet ? '#c8d4de' : '#f4f4f4';
    const rate = (lowQ ? 0.5 : 1) * (0.3 + 0.9 * av);
    for (const side of [-5.5, 5.5]) {
      const nn = Math.floor(rate * step) + (Math.random() < (rate * step) % 1 ? 1 : 0);
      for (let k = 0; k < nn; k++) {
        const wx = rx - sa * side, wy = ry + ca * side, f = 40 + 80 * av;
        spawnP(0, wx, wy, 2, car.vx * 0.12 + ox * f + (Math.random() - 0.5) * 34, car.vy * 0.12 + oy * f + (Math.random() - 0.5) * 34, 10 + Math.random() * 16,
          0.6 + Math.random() * (0.5 + 0.8 * av), 2.5 + Math.random() * 2 + 2.5 * av, 8 + 14 * av, col);
      }
    }
    if ((loose || snow) && Math.random() < prob(0.35 + 0.6 * av)) { // stones, clods, slush
      const side = Math.random() < 0.5 ? -5.5 : 5.5, cc = snow ? '#ffffff' : mud ? '#2c2219' : car.surf === SURF.dirt ? '#7a3a22' : '#5a544c';
      for (let k = mud ? 3 : 1; k > 0; k--) spawnP(1, rx - sa * side, ry + ca * side, 1, ox * (90 + Math.random() * 90) + (Math.random() - 0.5) * 50, oy * (90 + Math.random() * 90) + (Math.random() - 0.5) * 50, 60 + Math.random() * 70, 0.5, mud && k === 1 ? 2 : 1, 0, cc);
    }
    // risk at the edge (x3 to x5): small hot glints at the outside rear wheel
    const em = run.dEdge || 1;
    if (em >= 3 && !G.attract && Math.random() < prob(0.25 * (em - 2))) {
      const side = -so * 5.5, wx = rx - sa * side, wy = ry + ca * side;
      spawnP(1, wx, wy, 2, ox * 40 + (Math.random() - 0.5) * 50, oy * 40 + (Math.random() - 0.5) * 50, 50 + Math.random() * 50, 0.28, 1, 0, em >= 5 ? '#fff2a8' : em >= 4 ? '#ffc840' : '#ff9a3c');
    }
    const a = (n) => n.toFixed(2);
    const css = tarm ? 'rgba(12,12,16,' + a(0.28 + 0.42 * dk) + ')' : snow ? 'rgba(92,120,158,' + a(0.32 + 0.3 * dk) + ')' : car.surf === SURF.ice ? 'rgba(255,255,255,0.45)'
      : mud ? 'rgba(26,18,10,' + a(0.3 + 0.35 * dk) + ')' : car.surf === SURF.dirt ? 'rgba(70,26,12,' + a(0.26 + 0.34 * dk) + ')' : 'rgba(44,36,28,' + a(0.24 + 0.32 * dk) + ')';
    const size = tarm || car.surf === SURF.ice ? 2 : 3;
    const pm = car._mk || (car._mk = []);
    let j = 0;
    for (const side of [-5.5, 5.5]) for (const along of [-9, 9]) {
      const x = car.x + ca * along - sa * side, y = car.y + sa * along + ca * side;
      if (pm.length > j + 1 && car._mkOn) { const dx = x - pm[j], dy = y - pm[j + 1], dist = Math.hypot(dx, dy); if (dist > 0.5 && dist < 35) markLine(world, pm[j], pm[j + 1], x, y, size, css); else if (dist <= 0.5) { j += 2; continue; } }
      pm[j] = x; pm[j + 1] = y; j += 2;
    }
    car._mkOn = true;
    return;
  }
  car._mkOn = false;
  if (car.puddle && sp > 30) {
    const wn = Math.floor(2.2 * step) + (Math.random() < (2.2 * step) % 1 ? 1 : 0);
    for (let k = 0; k < wn; k++) {
      const side = (k & 1) ? 5.5 : -5.5;
      spawnP(1, rx - sa * side, ry + ca * side, 2, car.vx * 0.35 + (Math.random() - 0.5) * 60, car.vy * 0.35 + (Math.random() - 0.5) * 60, 40 + Math.random() * 65, 0.36, 1, 0, Math.random() < 0.5 ? '#e6f5ff' : '#96c8e8');
    }
  }
  if (car._wetT > 0 && sp > 25 && car.on && (V.frame & 1)) {
    const wa = (0.12 + 0.14 * clamp(car._wetT / 1.6, 0, 1)).toFixed(2);
    const wcss = 'rgba(14,26,42,' + wa + ')';
    for (const side of [-5.5, 5.5]) stampGround(world, rx - sa * side, ry + ca * side, 2, wcss);
  }
  // marks on the ground
  if ((sliding || wheelspin || car.hb || (car.brk > 0.5 && sp > 60)) && sp > 15) {
    const css = tarm ? 'rgba(18,18,22,0.35)' : car.surf === SURF.snow ? 'rgba(110,140,180,0.32)' : car.surf === SURF.ice ? 'rgba(255,255,255,0.4)' : 'rgba(40,24,14,0.26)';
    for (const side of [-5.5, 5.5]) for (const along of [-9, 9]) if (along < 0 || sliding) { const x = car.x + ca * along - sa * side, y = car.y + sa * along + ca * side; markLine(world, x, y, x, y, 2, css); }
  } else if (loose && sp > 40 && (V.frame & 1) && car.on) {
    const css = car.surf === SURF.snow ? 'rgba(130,160,200,0.14)' : 'rgba(40,30,20,0.08)';
    for (const side of [-5.5, 5.5]) stampGround(world, rx - sa * side, ry + ca * side, 2, css);
  }
}
