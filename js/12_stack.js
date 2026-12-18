'use strict';
// ---------- sprite stacking ----------
// Every slice is turned by the same angle, squashed vertically (the camera tilt),
// then lifted one pixel per level. Scenery is baked once per angle into an atlas;
// cars are stacked live every frame so they can roll, pitch and jump.
const SQ = 0.72;
const OUTLINE = [22, 20, 34];
const SH_DX = 0.55, SH_DY = 0.3;

function disposeModel(m) {
  if (!m) return;
  if (m.strip) { m.strip.width = 0; m.strip = null; }
  if (m.sil) { m.sil.width = 0; m.sil = null; }
  if (m.bake) {
    if (m.bake.atlas) m.bake.atlas.width = 0;
    if (m.bake.shadow && m.bake.shadow.atlas) m.bake.shadow.atlas.width = 0;
    m.bake = null;
  }
}

function bakeModel(m, N, scale) {
  const sc = scale || 1;
  if (m.bake && m.bake.N === N && (m.bake.scale || 1) === sc) return m.bake;
  if (!m.strip) return m.bake;
  const g = bakeJob(m, N, sc); let r = g.next(); while (!r.done) r = g.next();
  return m.bake;
}
// the same bake, a slice of work at a time: bakeModelAsync queues it and pumpBakes runs it in spare frame time,
// so a car that shows up mid-race (a rival, traffic, the slow-phone switch) never freezes the game
const _bakeQ = [];
function bakeModelAsync(m, N, scale) {
  const sc = scale || 1;
  if (!m || (m.bake && m.bake.N === N && (m.bake.scale || 1) === sc) || !m.strip) return;
  for (const j of _bakeQ) if (j.m === m) return;
  _bakeQ.push({ m, N, sc, g: null });
}
function pumpBakes(until) {
  while (_bakeQ.length && performance.now() < until) {
    const j = _bakeQ[0];
    if (!j.m.strip || (j.m.bake && j.m.bake.N === j.N && (j.m.bake.scale || 1) === j.sc)) { _bakeQ.shift(); continue; }
    if (!j.g) j.g = bakeJob(j.m, j.N, j.sc);
    let r = { done: false };
    try { do { if (!j.m.strip) { r = { done: true }; break; } r = j.g.next(); } while (!r.done && performance.now() < until); }
    catch (e) { r = { done: true }; }
    if (r.done) _bakeQ.shift();
  }
}
function* bakeJob(m, N, sc) {
  const { sw, sh, n, strip } = m;
  const swS = sw * sc, shS = sh * sc, nS = Math.ceil(n * sc);
  const R = Math.ceil(Math.hypot(swS, shS) / 2) + 1;
  const cw = 2 * R + 2, ch = Math.ceil(2 * R * SQ) + nS + 3;
  const ax = R + 1, ay = ch - 2 - Math.ceil(R * SQ);
  const cols = Math.max(1, Math.min(N, Math.floor(1024 / cw)));
  const rows = Math.ceil(N / cols);
  const atlas = makeCanvas(cols * cw, rows * ch);
  const ctx = atlas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const mainStep = (sc <= 0.55 && n > 12) ? 2 : 1;
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, c = Math.cos(a), s = Math.sin(a);
    const ox = (i % cols) * cw + ax, oy = Math.floor(i / cols) * ch + ay;
    for (let k = 0; k < n; k += mainStep) {
      ctx.setTransform(c * sc, s * SQ * sc, -s * sc, c * SQ * sc, ox, oy - k * sc);
      ctx.drawImage(strip, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh);
    }
    if (mainStep > 1 && ((n - 1) % mainStep) !== 0) {
      const k = n - 1;
      ctx.setTransform(c * sc, s * SQ * sc, -s * sc, c * SQ * sc, ox, oy - k * sc);
      ctx.drawImage(strip, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh);
    }
    if ((i & 3) === 3) yield 0;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  yield 0;
  const W = atlas.width, H = atlas.height;
  const img = ctx.getImageData(0, 0, W, H), d = img.data;
  const solid = new Uint8Array(W * H);
  for (let i = 0, p = 3; i < W * H; i++, p += 4) { if (d[p] > 110) { solid[i] = 1; d[p] = 255; } else d[p] = 0; }
  if (m.outline !== false) {
    const oa = m.outline === 'soft' ? 120 : 215;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (!solid[i] && (solid[i - 1] || solid[i + 1] || solid[i - W] || solid[i + W])) {
        const p = i * 4; d[p] = OUTLINE[0]; d[p + 1] = OUTLINE[1]; d[p + 2] = OUTLINE[2]; d[p + 3] = oa;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  yield 0;
  let shadow = null;
  if (m.shadow !== false) {
    const sil = makeCanvas(strip.width, strip.height), sx = sil.getContext('2d');
    sx.drawImage(strip, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#000'; sx.fillRect(0, 0, sil.width, sil.height);
    const ext = Math.ceil(nS * SH_DX) + 1, exty = Math.ceil(nS * SH_DY) + 1;
    const scw = 2 * R + 2 + ext, sch = Math.ceil(2 * R * SQ) + 2 + exty;
    const sax = R + 1, say = Math.ceil(R * SQ) + 1;
    const scols = Math.max(1, Math.min(N, Math.floor(1024 / scw))), srows = Math.ceil(N / scols);
    const sat = makeCanvas(scols * scw, srows * sch), c2 = sat.getContext('2d');
    c2.imageSmoothingEnabled = false;
    const step = sc < 1 ? 3 : 1;
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU, c = Math.cos(a), s = Math.sin(a);
      const ox = (i % scols) * scw + sax, oy = Math.floor(i / scols) * sch + say;
      for (let k = 0; k < n; k += step) {
        c2.setTransform(c * sc, s * SQ * sc, -s * sc, c * SQ * sc, ox + Math.round(k * sc * SH_DX), oy + Math.round(k * sc * SH_DY));
        c2.drawImage(sil, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh);
      }
      if ((i & 3) === 3) yield 0;
    }
    sil.width = 0;
    shadow = { atlas: sat, cw: scw, ch: sch, ax: sax, ay: say, cols: scols };
  }
  if (!m.strip) { atlas.width = 0; if (shadow) shadow.atlas.width = 0; return null; } // thrown away while baking
  if (m.bake) {
    if (m.bake.atlas) m.bake.atlas.width = 0;
    if (m.bake.shadow && m.bake.shadow.atlas) m.bake.shadow.atlas.width = 0;
  }
  m.bake = { atlas, cw, ch, ax, ay, cols, N, scale: sc, shadow };
  if (!m.keepStrip && !m.live && m.strip) { m.strip.width = 0; m.strip = null; }
  return m.bake;
}

function drawBaked(ctx, m, sx, sy, ang) {
  const b = m.bake; if (!b) return;
  let i = Math.round(ang / TAU * b.N) % b.N; if (i < 0) i += b.N;
  ctx.drawImage(b.atlas, (i % b.cols) * b.cw, ((i / b.cols) | 0) * b.ch, b.cw, b.ch, Math.round(sx) - b.ax, Math.round(sy) - b.ay, b.cw, b.ch);
}
function drawBakedShadow(ctx, m, sx, sy, ang) {
  const b = m.bake, s = b && b.shadow; if (!s) return;
  let i = Math.round(ang / TAU * b.N) % b.N; if (i < 0) i += b.N;
  ctx.drawImage(s.atlas, (i % s.cols) * s.cw, ((i / s.cols) | 0) * s.ch, s.cw, s.ch, Math.round(sx) - s.ax, Math.round(sy) - s.ay, s.cw, s.ch);
}

// live stack with outline, for things that turn smoothly
const _scr = makeCanvas(96, 96), _scrx = _scr.getContext('2d');
const _sil = makeCanvas(96, 96), _silx = _sil.getContext('2d');
function drawStackLive(ctx, m, sx, sy, ang, o) {
  if (!m.strip) { if (m.bake) drawBaked(ctx, m, sx, sy, ang); return; }
  o = o || {};
  const { sw, sh, n, strip } = m;
  const c = Math.cos(ang), s = Math.sin(ang);
  const roll = o.roll || 0, pitch = o.pitch || 0, sc = o.scale || 1, sp = o.spread || 1;
  const R = Math.ceil(Math.hypot(sw, sh) * sc / 2) + 4;
  const need = Math.max(56, 2 * R + 6, Math.ceil(2 * R * SQ) + Math.ceil(n * sp) + 12);
  if (need > _scr.width) { _scr.width = _scr.height = need; _sil.width = _sil.height = need; }
  const sz = need, ax = sz >> 1, ay = sz - Math.max(18, Math.ceil(R * SQ) + 4);
  _scrx.setTransform(1, 0, 0, 1, 0, 0); _scrx.clearRect(0, 0, sz, sz); _scrx.imageSmoothingEnabled = false;
  // HD 2x models drawn at 0.5x on track only advance 0.5 px per slice: stepping by 2 halves drawImage calls with identical crispness
  const kStep = (sc <= 0.55 && n > 12) ? 2 : 1;
  for (let k = 0; k < n; k += kStep) {
    // roll shifts upper slices across the car, pitch along it
    const lx = pitch * k, ly = roll * k;
    const ox = lx * c - ly * s, oy = (lx * s + ly * c) * SQ;
    _scrx.setTransform(c * sc, s * SQ * sc, -s * sc, c * SQ * sc, ax + ox, ay - k * sp + oy);
    _scrx.drawImage(strip, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh);
  }
  if (kStep > 1 && ((n - 1) % kStep) !== 0) {
    const k = n - 1, lx = pitch * k, ly = roll * k;
    const ox = lx * c - ly * s, oy = (lx * s + ly * c) * SQ;
    _scrx.setTransform(c * sc, s * SQ * sc, -s * sc, c * SQ * sc, ax + ox, ay - k * sp + oy);
    _scrx.drawImage(strip, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh);
  }
  const X = Math.round(sx) - ax, Y = Math.round(sy) - ay;
  if (o.silhouette) {
    _silx.globalCompositeOperation = 'source-over'; _silx.clearRect(0, 0, sz, sz);
    _silx.drawImage(_scr, 0, 0, sz, sz, 0, 0, sz, sz);
    _silx.globalCompositeOperation = 'source-in'; _silx.fillStyle = o.silhouette; _silx.fillRect(0, 0, sz, sz);
    ctx.drawImage(_sil, 0, 0, sz, sz, X, Y, sz, sz);
    return;
  }
  if (o.outline !== false) {
    _silx.globalCompositeOperation = 'source-over'; _silx.clearRect(0, 0, sz, sz);
    _silx.drawImage(_scr, 0, 0, sz, sz, 0, 0, sz, sz);
    _silx.globalCompositeOperation = 'source-in'; _silx.fillStyle = 'rgb(22,20,34)'; _silx.fillRect(0, 0, sz, sz);
    ctx.drawImage(_sil, 0, 0, sz, sz, X - 1, Y, sz, sz); ctx.drawImage(_sil, 0, 0, sz, sz, X + 1, Y, sz, sz);
    ctx.drawImage(_sil, 0, 0, sz, sz, X, Y - 1, sz, sz); ctx.drawImage(_sil, 0, 0, sz, sz, X, Y + 1, sz, sz);
  }
  ctx.drawImage(_scr, 0, 0, sz, sz, X, Y, sz, sz);
}
function drawStackShadowLive(ctx, m, sx, sy, ang, lift, scale) {
  if (!m.strip && !m.sil) { if (m.bake) drawBakedShadow(ctx, m, sx, sy, ang); return; }
  const { sw, sh, n } = m;
  const sc = scale || 1;
  if (!m.sil) {
    m.sil = makeCanvas(m.strip.width, m.strip.height); const x = m.sil.getContext('2d');
    x.drawImage(m.strip, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#000'; x.fillRect(0, 0, m.sil.width, m.sil.height);
  }
  const c = Math.cos(ang), s = Math.sin(ang);
  lift = lift || 0;
  const step = m.hd ? (sc < 1 ? 4 : 3) : 2;
  ctx.save();
  for (let k = 0; k < n; k += step) {
    ctx.save();
    ctx.transform(c * sc, s * SQ * sc, -s * sc, c * SQ * sc, Math.round(sx + (k * sc + lift) * SH_DX), Math.round(sy + (k * sc + lift) * SH_DY));
    ctx.drawImage(m.sil, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh);
    ctx.restore();
  }
  ctx.restore();
}
// firm dark contact shadow right under the chassis so cars sit grounded on road and garage floor
function drawContactShadow(ctx, m, sx, sy, ang, z, scale) {
  if (!m) return;
  const h = z || 0;
  if (h > 4) return;
  const sc = scale || 1;
  const a = 0.42 * (1 - h / 4);
  const rx = (m.sw || 24) * 0.44 * sc, ry = (m.sh || 12) * 0.44 * sc;
  const c = Math.cos(ang), s = Math.sin(ang);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#090a0f';
  ctx.transform(c, s * SQ, -s, c * SQ, Math.round(sx), Math.round(sy + 1));
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}
