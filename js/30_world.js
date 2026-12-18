'use strict';
// ---------- world: ground texture, water, scenery ----------
const CS = 128;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const VINE_COS = [Math.cos(0.2), Math.cos(0.8), Math.cos(1.4), Math.cos(2.0)];
const VINE_SIN = [Math.sin(0.2), Math.sin(0.8), Math.sin(1.4), Math.sin(2.0)];
const ALIGNED = { rail: 1, wall: 1, hedge: 1, fence: 1, fence_white: 1, wall_sand: 1, vine: 1, thorn: 1, rail_wood: 1, rail_stone: 1, gate: 1 };
const OB_CIRCLE = 1, OB_BOX = 2, OB_KNOCK = 4, OB_ANIM = 8, OB_GONE = 16, OB_SOFT = 32;

function strSeed(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }

function buildWorld(stage) {
  const c = stage.country, th = stage.theme || c.theme;
  const trackOpt = stage.trackOpt ? (stage.free ? Object.assign({}, stage.trackOpt, { loop: true }) : stage.trackOpt) : (stage.free ? { loop: true } : null);
  const tr = buildTrack(stage.script, c.surf, c.width, trackOpt);
  const tod = stage.todObj || TOD[stage.tod] || TOD.day;
  const W = {
    stage, country: c, theme: th, track: tr, free: !!stage.free, seed: strSeed(stage.seedKey || stage.id) & 0xffff, night: stage.endless ? false : !!tod.lights, tod,
    chunks: new Map(), chunkQueue: [], rivers: [], models: [], modelIdx: {},
    ox: [], oy: [], orot: [], om: [], ofl: [], or: [], ohx: [], ohy: [],
  };
  if (stage.cliffSide) {
    const co = new Int8Array(tr.n);
    for (let i = 0; i < tr.n; i++) {
      let best = 0, bd = 999;
      for (let d = 0; d <= 18; d++) {
        const a = i - d, b = i + d;
        if (a >= 0 && Math.abs(tr.k[a]) > 1 / 120) { best = -sign(tr.k[a]); bd = d; break; }
        if (b < tr.n && Math.abs(tr.k[b]) > 1 / 120) { best = -sign(tr.k[b]); bd = d; break; }
      }
      co[i] = best || 1;
    }
    W.cliffOut = co;
  }
  // rivers under bridges and fords
  for (const m of tr.marks) if (m.t === 'bridge' || m.t === 'ford' || m.t === 'gorge') {
    const gorge = m.t === 'gorge';
    const px = tr.x[m.i], py = tr.y[m.i], a = tr.a[m.i], nx = -Math.sin(a), ny = Math.cos(a), tx = Math.cos(a), ty = Math.sin(a);
    const ph = hashf(m.i, 3, W.seed) * 6, pts = [];
    const pt = (u) => { const wig = Math.sin(u / 95 + ph) * 34 * clamp(Math.abs(u) / 220, 0, 1); return [px + nx * u + tx * wig, py + ny * u + ty * wig]; };
    let lo = 0, hi = 0;
    for (const dir of [-1, 1]) {
      let u = 0;
      for (; Math.abs(u) < 760; u += dir * 12) {
        const p = pt(u + dir * 12), j = tr.index.nearest(p[0], p[1]);
        if (j >= 0 && Math.abs(j - m.i) > 70 && tr.index.d2 < 150 * 150) break;
      }
      if (dir < 0) lo = u; else hi = u;
    }
    const xs = [], ys = [], ws = [];
    for (let u = lo; u <= hi; u += 10) { const p = pt(u); xs.push(p[0]); ys.push(p[1]); const e = Math.min(u - lo, hi - u); ws.push(gorge ? 58 * Math.min(1, e / 150) : m.t === 'ford' ? 20 : 23 + (e < 30 ? (30 - e) * 0.9 : 0)); }
    const rv = { x: Float32Array.from(xs), y: Float32Array.from(ys), w: Float32Array.from(ws), n: xs.length, mark: m, bridge: m.t === 'bridge' || gorge, gorge, span: gorge ? 20 : 14 }; // a gorge is a dry ravine with a thin river at the bottom: off the bridge the car falls in
    rv.index = new PolyIndex(rv.x, rv.y, rv.n, gorge ? 72 : 60, 64);
    m.river = rv; W.rivers.push(rv);
  }
  placeScenery(W);
  if (W.free) freeClearRoad(W);
  return W;
}
function freeClearRoad(W) {
  const tr = W.track, q = { i: -1, fi: 0, d: 0, ad: 1e9 };
  for (let k = 0; k < W.ox.length; k++) {
    const m = W.models[W.om[k]], nm = m ? m.name || '' : '';
    if (/^(arch|poste_portao|radar_br|bandeirinha)/.test(nm) || W.om[k] < 0) continue;
    trackQuery(tr, W.ox[k], W.oy[k], q); if (q.i < 0) continue;
    const lim = tr.w[q.i] + (/^p\d/.test(nm) ? 7 : 3) + (W.or[k] || 0);
    if (q.ad < lim) { W.ofl[k] = (W.ofl[k] | OB_GONE) & ~(OB_CIRCLE | OB_BOX); }
  }
}

// ----- water -----
// returns 0 dry, 1 shallow (fords, shores), 2 deep. adTrack: distance from the road centre line (1e9 if far)
function riverAt(W, x, y) { // -> depth into the river (>0 inside), sets W._rv
  let best = -1e9; W._rv = null;
  for (const rv of W.rivers) {
    const i = rv.index.nearest(x, y); if (i < 0) continue;
    const d = rv.w[i] - Math.sqrt(rv.index.d2);
    if (d > best) { best = d; W._rv = rv; }
  }
  return best;
}
function lakeAt(W, x, y, ad) {
  const th = W.theme; if (th.lake >= 1) return -1;
  const l = fbm(x / th.lakeScale, y / th.lakeScale, W.seed + 3, 3);
  return l - (ad < 120 ? (120 - ad) / 120 * 0.5 : 0) - th.lake;
}
// surface under a point for the physics
const _sq = { i: -1, fi: 0, d: 0, ad: 1e9 };
function surfaceAt(W, x, y, hintFi, out) {
  const tr = W.track;
  const q = hintFi != null ? trackQueryLocal(tr, x, y, hintFi, 24, _sq) : trackQuery(tr, x, y, _sq);
  out.fi = q.fi; out.d = q.d; out.ad = q.ad; out.i = q.i;
  const half = q.i >= 0 ? tr.w[q.i] : 0;
  out.half = half;
  out.on = q.i >= 0 && q.ad <= half;
  out.edge = q.i >= 0 ? q.ad - half : 1e9;
  out.water = 0;
  let surf;
  if (out.on) surf = tr.surf[q.i];
  else if (out.edge < 7) surf = (W.theme.kerbs && Math.abs(tr.k[q.i]) > 1 / 90) ? SURF.tarmac : -1; // shoulder
  else surf = W.free ? SURF.dirt : SURF.rough;
  if (W.rivers.length) {
    const rd = riverAt(W, x, y);
    if (rd > 0) {
      const rv = W._rv;
      if (out.on && rv.bridge && Math.abs(q.fi - rv.mark.i) < rv.span) surf = SURF.wood;
      else if (rv.gorge) { if (rd > 4) out.water = 2; }
      else if (out.on || !rv.bridge || rd < 5) out.water = 1;
      else out.water = 2;
    }
  }
  if (!out.on && W.theme.lake < 1 && out.edge > 20) {
    const l = lakeAt(W, x, y, q.ad);
    if (l > 0) { if (W.theme.frozen) surf = SURF.ice; else out.water = l > 0.006 ? 2 : 1; }
  }
  if (!out.on && W.cliffOut && q.i >= 0 && q.d * W.cliffOut[q.i] > half + 11) {
    out.water = 2;
  }
  if (W.free && out.water === 2) out.water = 1; // free roam: every lake and river can be driven through
  out.shoulder = surf === -1;
  out.surf = surf === -1 ? (out.on ? surf : tr.surf[q.i]) : surf;
  return out;
}

// ----- ground chunks -----
// A chunk is painted by a generator that stops every few rows, so the game can spread the work of one piece of
// ground over several frames instead of freezing for it (pumpChunk); renderChunk still paints one in a single go.
function renderChunk(W, cx, cy) { const g = chunkJob(W, cx, cy); let r = g.next(); while (!r.done) r = g.next(); return r.value; }
function trackMaxSeg(tr) {
  if (tr._maxSeg) return tr._maxSeg;
  let m = 0, mw = 0;
  for (let i = 0; i + 1 < tr.n; i++) { const d = Math.hypot(tr.x[i + 1] - tr.x[i], tr.y[i + 1] - tr.y[i]); if (d > m) m = d; }
  for (let i = 0; i < tr.n; i++) if (tr.w[i] > mw) mw = tr.w[i];
  tr._maxW = mw;
  return (tr._maxSeg = m || STEP);
}
function* chunkJob(W, cx, cy) {
  const S = CS + 2, x0 = cx * CS - 1, y0 = cy * CS - 1;
  const cv = makeCanvas(S, S), ctx = cv.getContext('2d');
  const img = ctx.createImageData(S, S), data = img.data;
  const th = W.theme, tr = W.track, seed = W.seed;
  const G = 8, gn = Math.ceil(S / G) + 2;
  const hs = new Float32Array(gn * gn), pt = new Float32Array(gn * gn), lk = new Float32Array(gn * gn), fr = new Float32Array(gn * gn), ni = new Int32Array(gn * gn);
  let anyTrack = false;
  for (let gy = 0; gy < gn; gy++) for (let gx = 0; gx < gn; gx++) {
    const wx = x0 + gx * G, wy = y0 + gy * G, k = gy * gn + gx;
    hs[k] = (fbm((wx - 9) / 170, (wy - 9) / 170, seed + 1, 3) - fbm((wx + 9) / 170, (wy + 9) / 170, seed + 1, 3)) * 16;
    pt[k] = fbm(wx / 300, wy / 300, seed + 2, 3);
    lk[k] = th.lake < 1 ? fbm(wx / th.lakeScale, wy / th.lakeScale, seed + 3, 3) : 0;
    fr[k] = fbm(wx / 260, wy / 260, seed + 4, 2);
    ni[k] = tr.index.nearest(wx, wy); if (ni[k] >= 0) anyTrack = true;
  }
  // cells of the grid whose every pixel is surely far from the road: the road, its edges, the fields and the lake
  // shores only look at the distance up to FAR, so those pixels skip the per-pixel road search and come out the same
  const far = new Uint8Array(gn * gn);
  if (anyTrack && !W.cliffOut) {
    const segH = trackMaxSeg(tr) / 2, FAR = Math.max(120, tr._maxW + 26) + 2, FAR2 = tr._maxW + 28, pad = (G - 1) / 2 * Math.SQRT2 + segH, n1 = tr.n - 1;
    const tx = tr.x, ty = tr.y;
    for (let gy = 0; gy < gn - 1; gy++) for (let gx = 0; gx < gn - 1; gx++) {
      const k = gy * gn + gx, c4 = [ni[k], ni[k + 1], ni[k + gn], ni[k + gn + 1]];
      let disc = false;
      for (let a = 0; a < 4 && !disc; a++) for (let b = a + 1; b < 4; b++) if (c4[a] >= 0 && c4[b] >= 0 && Math.abs(c4[a] - c4[b]) > 8) { disc = true; break; }
      if (disc) continue;
      const mx = x0 + gx * G + (G - 1) / 2, my = y0 + gy * G + (G - 1) / 2;
      let best = 1e18;
      for (let a = 0; a < 4; a++) {
        const c = c4[a]; if (c < 0) continue;
        const i0 = c - 5 < 0 ? 0 : c - 5, i1 = c + 5 > n1 ? n1 : c + 5;
        for (let i = i0; i <= i1; i++) { const dx = tx[i] - mx, dy = ty[i] - my, d = dx * dx + dy * dy; if (d < best) best = d; }
      }
      // away from any lake shore (the lake value is below the shore line even before the road pulls it down) only the
      // road, its edges and the fields care about the distance
      const lakeNear = th.lake < 1 && Math.max(lk[k], lk[k + 1], lk[k + gn], lk[k + gn + 1]) - th.lake > -0.0145;
      if (Math.sqrt(best) - pad > (lakeNear ? FAR : FAR2)) far[k] = 1;
    }
  }
  let anyRiver = false;
  for (const rv of W.rivers) {
    for (let ry = 0; ry <= 2 && !anyRiver; ry++) for (let rx = 0; rx <= 2; rx++) {
      if (!rv.index.cellEmpty(x0 + S * rx / 2, y0 + S * ry / 2)) { anyRiver = true; break; }
    }
  }
  const q = { i: -1, fi: 0, d: 0, ad: 1e9 };
  const roadP = th.road, roadFallback = roadP[Object.keys(roadP)[0]] || ROADS.tarmac, kerbs = !!th.kerbs, frozen = !!th.frozen;
  const forestThr = th.forest.thr, tuft = th.tuft, tc0 = th.tuftC[0], tc1 = th.tuftC[1];
  const startI = tr.cont && !tr.first ? -1e9 : tr.startI, finishI = (tr.cont || tr.loop) ? -1e9 : tr.finishI, splits = tr.splits;
  const jumps = tr.jumps;
  const iceC = ROADS.ice.c;
  for (let py = 0; py < S; py++) {
    const wy = y0 + py, gyf = py / G, gy = gyf | 0, fy = gyf - gy;
    for (let px = 0; px < S; px++) {
      const wx = x0 + px, gxf = px / G, gx = gxf | 0, fx = gxf - gx;
      const k = gy * gn + gx, k2 = k + gn;
      const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
      const hsv = hs[k] * w00 + hs[k + 1] * w10 + hs[k2] * w01 + hs[k2 + 1] * w11;
      const ptv = pt[k] * w00 + pt[k + 1] * w10 + pt[k2] * w01 + pt[k2 + 1] * w11;
      const frv = fr[k] * w00 + fr[k + 1] * w10 + fr[k2] * w01 + fr[k2 + 1] * w11;
      const hp = hash2(wx, wy, seed);
      const dth = BAYER[(wx & 3) | ((wy & 3) << 2)] / 16 - 0.47;
      // --- track ---
      let ad = 1e9, half = 0, ti = -1;
      if (anyTrack && !far[k]) {
        const na = ni[k], nb = ni[k + 1], nc = ni[k2], nd = ni[k2 + 1];
        let n0 = ni[(fy > 0.5 ? k2 : k) + (fx > 0.5 ? 1 : 0)];
        if ((na >= 0 && nb >= 0 && Math.abs(na - nb) > 8) || (na >= 0 && nc >= 0 && Math.abs(na - nc) > 8) || (na >= 0 && nd >= 0 && Math.abs(na - nd) > 8) || (nb >= 0 && nc >= 0 && Math.abs(nb - nc) > 8) || (nb >= 0 && nd >= 0 && Math.abs(nb - nd) > 8) || (nc >= 0 && nd >= 0 && Math.abs(nc - nd) > 8)) {
          n0 = tr.index.nearest(wx, wy);
        }
        if (n0 >= 0) {
          let bi = n0, bd = 1e18;
          const a = n0 - 4 < 0 ? 0 : n0 - 4, b = n0 + 4 >= tr.n ? tr.n - 1 : n0 + 4;
          for (let i = a; i <= b; i++) { const dx = tr.x[i] - wx, dy = tr.y[i] - wy, d = dx * dx + dy * dy; if (d < bd) { bd = d; bi = i; } }
          trackQueryNear(tr, wx, wy, bi, q);
          ad = q.ad; ti = q.i; half = tr.w[ti];
        }
      }
      // --- base ground ---
      let ramp = th.ground, zone = 0;
      if (frv + dth * 0.05 > forestThr + 0.03) { ramp = th.floor; zone = 1; }
      else if (ptv + dth * 0.04 > th.patch) { ramp = th.ground2; zone = 2; }
      let idx = 1.5 + hsv * th.hill + dth * 1.15 + ((hp & 255) / 255 - 0.5) * 0.7;
      let col = ramp[idx < 0 ? 0 : idx > 3 ? 3 : idx | 0];
      if (zone === 2 && th.field && ad > half + 26) {
        if (th.field === 'vine') {
          const hc = hash2(wx >> 8, wy >> 8, seed + 5), ai = hc & 3;
          const v = ((wx * VINE_COS[ai] + wy * VINE_SIN[ai]) % 9 + 9) % 9;
          if (v < 3.2) col = (hp & 3) === 0 ? 0x86a842 : (hp & 12) === 0 ? 0x4c7230 : 0x5f8a38;
        } else if (th.field === 'rice') {
          const ux = ((wx % 46) + 46) % 46, uy = ((wy % 34) + 34) % 34;
          if (ux > 2 && uy > 2) col = (hp & 15) < 3 ? 0x7fba58 : ((hp >> 4) & 31) === 0 ? 0xcfe6ee : 0x6fa0a8;
          else col = 0x6a7a3a;
        }
      } else if (tuft === 'grass' || tuft === 'petal') {
        const hc = hash2(wx >> 3, wy >> 3, seed + 9);
        if ((hc & 7) < 5) {
          const dx = (wx & 7) - (((hc >> 3) & 3) + 1), dy = (wy & 7) - (((hc >> 5) & 3) + 2);
          if ((dy === 0 && (dx === 0 || dx === 2)) || (dy === -1 && dx === 1)) col = zone === 1 ? th.floor[3] : tc0;
          else if (dy === 1 && dx === 1) col = tc1;
        }
        if (tuft === 'petal' && (hp & 255) < 4) col = tc0;
        else if (zone === 2 && (hp & 1023) < 5) col = [0xf2e24a, 0xf4f4f4, 0xe86a6a][hp >> 12 & 1 ? 0 : (hp >> 13 & 1) + 1];
      } else if (tuft === 'snow') {
        if ((hp & 255) < 3) col = 0xffffff; else if (((hp >> 8) & 255) < 3) col = tc1;
      } else if (tuft === 'ripple') {
        if (zone === 0) { const v = ((wy + Math.sin(wx * 0.06 + ptv * 24) * 3.5 + ptv * 90) % 8 + 8) % 8; if (v < 1) col = tc1; else if (v < 2 && (hp & 1)) col = tc0; }
        else if ((hp & 255) < 10) col = 0x8a6444; else if (((hp >> 8) & 255) < 8) col = 0xe4c090;
      }
      // --- lakes ---
      let wet = 0;
      if (th.lake < 1) {
        const l = lk[k] * w00 + lk[k + 1] * w10 + lk[k2] * w01 + lk[k2 + 1] * w11 - (ad < 120 ? (120 - ad) / 120 * 0.5 : 0) - th.lake;
        if (l > -0.014) {
          if (l > 0) {
            wet = 2;
            if (frozen) {
              const iv = vnoise(wx / 34, wy / 34, seed + 6);
              col = iceC[clamp((1 + iv * 2.4 + dth) | 0, 0, 3)];
              if (vnoise(wx / 20, wy / 20, seed + 8) > 0.7 - dth * 0.1) col = 0xf0f6fc;
              else if (((wx * 3 + wy * 7 + (hash2(wx >> 5, wy >> 5, seed) & 31)) % 41) === 0) col = 0xe8f4fb;
            } else {
              col = l < 0.0016 ? 0xeaf4f8 : l < 0.010 + dth * 0.004 ? th.water[2] : l < 0.026 + dth * 0.008 ? th.water[1] : th.water[0];
              if (l > 0.004 && ((wx + wy * 3 + ((hash2(wx >> 4, wy >> 4, seed + 2) & 7))) % 19) === 0 && (hp & 3) === 0) col = shadeCol(col, 1.25);
            }
          } else col = l > -0.006 + dth * 0.004 ? th.shore[1] : (((hp & 7) < 4) ? th.shore[0] : col);
        }
      }
      // --- rivers ---
      let riv = -1e9, rvo = null;
      if (anyRiver) {
        riv = riverAt(W, wx, wy); rvo = W._rv;
        if (riv > -8 && rvo.gorge) {
          const cl = th.cliff || th.ground2, jag = riv + (vnoise(wx / 7, wy / 7, seed + 21) - 0.5) * 6;
          if (riv > 0) {
            wet = 2;
            if (jag < 3) col = cl[3];
            else if (jag < 47) { const band = (jag / 4.7) | 0; col = shadeCol(cl[band & 1], 1 - band * 0.058); if ((hp & 7) === 0) col = shadeCol(col, 0.84); }
            else if (jag < 49.5) col = shadeCol(cl[0], 0.38);
            else { col = jag < 52 ? th.water[2] : th.water[1]; if (((wx * 2 + wy + (hash2(wx >> 4, wy >> 4, seed + 2) & 7)) % 13) === 0) col = 0xe4f0f4; }
          } else if (riv > -4 + dth * 2) col = (hp & 3) ? cl[2] : cl[3];
        } else if (riv > -8) {
          if (riv > 0) { wet = 2; col = riv < 2.5 ? 0xe4f0f4 : riv < 8 + dth * 3 ? th.water[2] : riv < 15 + dth * 4 ? th.water[1] : th.water[0]; if (riv > 3 && ((wx * 2 + wy + (hash2(wx >> 4, wy >> 4, seed + 2) & 7)) % 17) === 0 && (hp & 3) === 0) col = shadeCol(col, 1.25); }
          else col = riv > -3.5 + dth * 2 ? th.shore[1] : ((hp & 3) < 2 ? th.shore[0] : col);
        }
      }
      // --- outer cliff drop (Serra do Rastro) ---
      if (W.cliffOut && ti >= 0) {
        const cd = q.d * W.cliffOut[ti] - half;
        if (cd > 4) {
          const cl = th.cliff || [0x4c4842, 0x625e56, 0x767268, 0x8c887e];
          const jag = cd + (vnoise(wx / 8, wy / 8, seed + 29) - 0.5) * 5;
          if (jag < 8.5) col = (hp & 3) ? cl[2] : cl[3];
          else if (jag < 34) {
            const band = ((jag - 8.5) / 5.2) | 0;
            col = shadeCol(cl[band & 1], Math.max(0.42, 0.96 - band * 0.1));
            if ((hp & 7) === 0) col = shadeCol(col, 0.82);
          } else {
            const fogT = clamp((jag - 34) / 48, 0, 1);
            const abyss = mixCol(shadeCol(cl[0], 0.44), 0x7c909e, 0.25 + fogT * 0.42 + dth * 0.08);
            // v12: far below, the valley floor comes up out of the mist, so the drop ends well inside the track index range
            // instead of being cut off in straight lines where the index stops
            const vt = clamp((jag - 64 + dth * 8 + (vnoise(wx / 23, wy / 23, seed + 31) - 0.5) * 14) / 20, 0, 1);
            col = vt <= 0 ? abyss : mixCol(abyss, mixCol(col, 0x7c909e, 0.32 * (1 - vt)), vt);
          }
        }
      }
      // --- road ---
      if (ti >= 0 && ad < half + 9) {
        let sid = tr.surf[ti];
        // dithered surface transition along track when surface changes nearby
        if (ti > 2 && ti < tr.n - 3) {
          const prevS = tr.surf[ti - 3], nextS = tr.surf[ti + 3];
          if (prevS !== sid || nextS !== sid) {
            for (let k = -3; k <= 3; k++) {
              const s2 = tr.surf[ti + k];
              if (s2 !== sid) {
                const dist = Math.abs(k - (q.fi - ti));
                if (dist < 2.6 && (dist / 2.6) < 0.5 + dth * 0.95) { sid = s2; break; }
              }
            }
          }
        }
        const key = SURFS[sid].key, u = q.d, s = q.fi * STEP, curv = tr.k[ti], acurv = Math.abs(curv);
        const loose = sid === 1 || sid === 2 || sid === 3 || sid === 4 || sid === 6;
        const e = loose ? (vnoise(wx / 9, wy / 9, seed + 11) - 0.5) * 6 : 0;
        const edge = ad + e - half;
        const deck = riv > -5 && rvo && rvo.bridge && Math.abs(q.fi - rvo.mark.i) < rvo.span;
        if (edge <= 0 || (deck && ad <= half)) {
          const au = Math.abs(u), hv = hp & 255;
          if (deck) {
            const wc = ROADS.wood.c, pl = Math.floor(s);
            col = (pl % 5 === 0) ? wc[0] : wc[1 + (hash2(Math.floor(pl / 5), 0, seed) % 3)];
            if (ad > half - 3) col = wc[0]; else if (hv < 14) col = shadeCol(col, 0.88);
          } else if (key === 'tarmac') {
            const c = ROADS.tarmac.c;
            col = hv < 22 ? c[0] : hv < 44 ? c[2] : hv < 49 ? c[3] : c[1];
            if (vnoise(wx / 40, wy / 40, seed + 12) > 0.66) col = shadeCol(col, 0.9);
            if (Math.abs(au - half * 0.45) < 3.2 && ((hp >> 8) & 3) === 0) col = c[0];
            // rubber apex line on corners
            if (acurv > 1 / 170) {
              const apexU = sign(curv) * half * 0.52, da = Math.abs(u - apexU);
              if (da < 5.5 && (da / 5.5) < 0.65 + dth * 0.7) col = shadeCol(col, 0.78);
            }
            if (ad > half - 3.4 && ad < half - 1.4 && ((hp >> 10) & 15) > 0) col = ROADS.tarmac.line;
            if (au < 0.95 && (s % 26) < 13 && ((hp >> 10) & 15) > 1) col = th.field === 'rice' ? 0xe0b040 : ROADS.tarmac.line;
          } else if (key === 'cobble') {
            const c = ROADS.cobble.c, ox = (wy >> 2) & 1 ? 2 : 0;
            col = (((wx + ox) & 3) === 0 || (wy & 3) === 0) ? c[0] : c[1 + hash2((wx + ox) >> 2, wy >> 2, seed) % 3];
            if (acurv > 1 / 160) {
              const apexU = sign(curv) * half * 0.5, da = Math.abs(u - apexU);
              if (da < 4.5 && (da / 4.5) < 0.55 + dth * 0.7) col = shadeCol(col, 0.84);
            }
          } else if (key === 'ice') {
            const iv = vnoise(wx / 30, wy / 30, seed + 6);
            col = iceC[clamp((0.6 + iv * 3 + dth) | 0, 0, 3)];
            if (((wx * 3 + wy * 5 + (hash2(wx >> 5, wy >> 5, seed) & 31)) % 37) === 0) col = 0xeef7fc;
            if (ad > half - 3) col = 0xf4f8fc;
          } else {
            const c = (roadP[key] || roadFallback).c;
            let ri = 2 + dth * 0.9;
            const rut = Math.abs(au - half * 0.42);
            if (rut < half * 0.13) ri -= 1.0; else if (au < half * 0.15) ri += 0.8;
            if (edge > -4.5) ri -= 0.9;
            // outer berm buildup on loose-surface corners
            if (acurv > 1 / 160 && -sign(curv) * u > half * 0.6) ri += (edge > -4 ? 1.1 : -0.6);
            if (hv < 16) ri -= 1; else if (hv < 30) ri += 1;
            col = c[ri < 0 ? 0 : ri > 3 ? 3 : ri | 0];
            if (key === 'mud') {
              const pv = vnoise(wx / 13, wy / 13, seed + 7);
              if (pv > 0.7 + dth * 0.04) col = ((hp >> 9) & 31) === 0 ? 0x9aa6ae : pv > 0.76 ? 0x2c2620 : 0x3a3026;
            } else if (key === 'snow') {
              if (rut < half * 0.1 && (hv & 3) === 0) col = 0x9fb4cc;
              if (hv > 250) col = 0xffffff;
            } else if (key === 'gravel' || key === 'dirt') {
              if (((hp >> 8) & 255) < 5) col = 0x5a544c;
            }
          }
          // v11: a clean dark rim on the inside of the road edge, so the bend reads at a glance on a small screen
          if (!deck && edge > -1.7 && key !== 'tarmac') col = shadeCol(col, key === 'snow' || key === 'ice' ? 0.74 : 0.7);
          else if (!deck && edge > -2.2 && edge <= -1.7 && key !== 'tarmac' && key !== 'snow' && key !== 'ice') col = shadeCol(col, 1.1);
          if (wet && !deck) { // ford
            col = mixCol(col, th.water[2], 0.62); if (((wx + wy * 2) % 9) === 0 && (hp & 1)) col = 0xeaf4f8;
          } else if (!deck && W.stage.weather === 'rain' && sid !== SURF.water) {
            const pv = puddleAt(W, wx, wy);
            if (pv > 0) {
              const pcol = W.stage.tod === 'night' ? 0x162438 : W.stage.tod === 'sunset' ? 0x383244 : 0x243b54;
              const rcol = W.stage.tod === 'night' ? 0x5c82b4 : W.stage.tod === 'sunset' ? 0xd8a878 : 0xa8cae6;
              col = mixCol(col, pcol, 0.52 + pv * 0.36);
              if (pv > 0.35 && ((wx + wy * 2) & 7) < 2 && (hp & 3) === 0) col = mixCol(col, rcol, 0.45);
            }
          }
          // painted lines
          const dfS = q.fi - startI, dfF = q.fi - finishI;
          if ((dfS > -1.6 && dfS < 0) || (dfF > -1.6 && dfF < 0)) col = ((((u + 200) / 3) | 0) + (((s + 0.5) / 3) | 0)) & 1 ? 0x18181c : 0xf2f0ea;
          for (let j = 0; j < splits.length; j++) { const d = q.fi - splits[j]; if (d > -0.7 && d < 0) col = 0xf6c62c; }
          for (let j = 0; j < jumps.length; j++) { const d = q.fi - jumps[j].i; if (d > -4 && d <= 0) col = shadeCol(col, 1.1 + (d + 4) * 0.035); else if (d > 0 && d < 3.5) col = shadeCol(col, 0.72 + d * 0.06); }
        } else if (!wet) {
          const sedge = ad - half;
          if (key === 'tarmac' || key === 'cobble') {
            if (kerbs && key === 'tarmac' && Math.abs(tr.k[ti]) > 1 / 90 && sedge < 5.5) col = ((q.fi * STEP / 7) | 0) & 1 ? 0xd9372e : 0xf0ede4;
            else if (sedge < 3 + dth * 3) col = (hp & 3) ? 0x8f8a72 : 0xa39d84;
            if (sedge < 1.1) col = shadeCol(col, 0.62); // v11: dark lip where the tarmac ends
          } else if (key === 'snow') {
            col = edge < 1.6 ? 0x8ea4c0 : edge < 5 ? (edge > 3.2 ? 0xb9cbe0 : 0xffffff) : col;
          } else if (key !== 'ice') {
            const c = (roadP[key] || roadFallback).c;
            if (edge / 7 < 0.5 + dth * 1.3) col = c[(hp & 3) === 0 ? 1 : 0];
            if (edge < 1.6) col = shadeCol(col, 0.66); // v11: worn dark lip just outside the loose road
          } else if (edge < 1.4) col = 0x9fb2c8;
        }
      }
      const p = (py * S + px) * 4;
      data[p] = col >> 16; data[p + 1] = (col >> 8) & 255; data[p + 2] = col & 255; data[p + 3] = 255;
    }
    if ((py & 3) === 3) yield 0;
  }
  ctx.putImageData(img, 0, 0);
  const ch = { cv, ctx, x0, y0, cx, cy, used: 0 };
  // tyre marks laid earlier on this piece of ground come back when it is painted again
  const ml = W.mk && W.mk.get(chunkKey(cx, cy));
  if (ml) for (let i = 0; i < ml.length; i += 6) markSeg(ch, ml[i], ml[i + 1], ml[i + 2], ml[i + 3], ml[i + 4], W.mkCol[ml[i + 5]]);
  return ch;
}
const chunkKey = (cx, cy) => (cx + 4096) * 8192 + (cy + 4096);
function getChunk(W, cx, cy, make) {
  const k = chunkKey(cx, cy);
  let ch = W.chunks.get(k);
  if (!ch && make) {
    const j = W._jobs && W._jobs.get(k);
    if (j) { let r = j.g.next(); while (!r.done) r = j.g.next(); ch = r.value; W._jobs.delete(k); }
    else ch = renderChunk(W, cx, cy);
    W.chunks.set(k, ch);
  }
  return ch;
}
// paint a piece of ground a few rows at a time until the clock passes 'until'; returns the chunk once it is done
function pumpChunk(W, cx, cy, until) {
  const k = chunkKey(cx, cy);
  let ch = W.chunks.get(k); if (ch) return ch;
  if (!W._jobs) W._jobs = new Map();
  let j = W._jobs.get(k);
  if (!j) { j = { g: chunkJob(W, cx, cy), t: 0 }; W._jobs.set(k, j); }
  j.t = V.frame;
  do {
    const r = j.g.next();
    if (r.done) { W._jobs.delete(k); W.chunks.set(k, r.value); return r.value; }
  } while (performance.now() < until);
  return null;
}
// paint a mark on the ground (skid marks, ruts)
function stampGround(W, x, y, size, css) {
  const cx = Math.floor(x / CS), cy = Math.floor(y / CS), k = chunkKey(cx, cy);
  const ch = W.chunks.get(k); if (!ch) return;
  ch.ctx.fillStyle = css;
  ch.ctx.fillRect(Math.round(x - ch.x0 - size / 2), Math.round(y - ch.y0 - size / 2), size, size);
  if (!W._dirtyChunks) W._dirtyChunks = new Set();
  W._dirtyChunks.add(k);
}
// v11: tyre marks are lines kept for the whole stage. Each segment is painted now and written down for the chunks
// it touches, so a chunk thrown away and painted again later still shows them.
const MK_MAX = 150000;
function markSeg(ch, x0, y0, x1, y1, size, css) {
  const c = ch.ctx, dx = x1 - x0, dy = y1 - y0, n = Math.max(1, Math.min(40, Math.ceil(Math.hypot(dx, dy) / 1.1))), h = size / 2;
  c.fillStyle = css;
  for (let s = 1; s <= n; s++) c.fillRect(Math.round(x0 + dx * s / n - ch.x0 - h), Math.round(y0 + dy * s / n - ch.y0 - h), size, size);
}
function markLine(W, x0, y0, x1, y1, size, css) {
  if (!W.mk) { W.mk = new Map(); W.mkCol = []; W.mkIdx = {}; W.mkN = 0; }
  if (!W._dirtyChunks) W._dirtyChunks = new Set();
  let ci = W.mkIdx[css]; if (ci === undefined) { ci = W.mkIdx[css] = W.mkCol.length; W.mkCol.push(css); }
  const ax = Math.floor(Math.min(x0, x1) / CS), bx = Math.floor(Math.max(x0, x1) / CS), ay = Math.floor(Math.min(y0, y1) / CS), by = Math.floor(Math.max(y0, y1) / CS);
  for (let cy = ay; cy <= by; cy++) for (let cx = ax; cx <= bx; cx++) {
    const k = chunkKey(cx, cy), ch = W.chunks.get(k);
    if (ch) { markSeg(ch, x0, y0, x1, y1, size, css); W._dirtyChunks.add(k); }
    if (W.mkN < MK_MAX) { let l = W.mk.get(k); if (!l) W.mk.set(k, l = []); l.push(x0, y0, x1, y1, size, ci); W.mkN++; }
  }
}
function trimChunks(W, frame, max) {
  if (W._jobs) for (const [k, j] of W._jobs) if (frame - j.t > 240) W._jobs.delete(k); // half-painted ground the car drove away from
  if (W.chunks.size <= max) return;
  const arr = [...W.chunks.entries()].sort((a, b) => a[1].used - b[1].used);
  for (let i = 0; i < arr.length - max; i++) { arr[i][1].cv.width = 0; W.chunks.delete(arr[i][0]); }
}

// ----- scenery placement -----
function placeScenery(W) {
  const tr = W.track, th = W.theme, rnd = mulberry32(W.seed * 7 + 13), P = { x: 0, y: 0, a: 0 }, Q = { i: -1, fi: 0, d: 0, ad: 1e9 }, QA = { i: -1, fi: 0, d: 0, ad: 1e9 };
  const occ = new Map();
  const mIdx = (name) => {
    let i = W.modelIdx[name];
    if (i === undefined) { i = W.models.length; W.models.push(getModel(name, W.night)); W.modelIdx[name] = i; }
    return i;
  };
  const free = (x, y, r) => {
    const gx = Math.floor(x / 32), gy = Math.floor(y / 32);
    for (let yy = gy - 1; yy <= gy + 1; yy++) for (let xx = gx - 1; xx <= gx + 1; xx++) {
      const l = occ.get(xx * 100003 + yy); if (!l) continue;
      for (let j = 0; j < l.length; j += 3) { const dx = l[j] - x, dy = l[j + 1] - y, rr = l[j + 2] + r; if (dx * dx + dy * dy < rr * rr) return false; }
    }
    return true;
  };
  const hasGorge = W.rivers.some(r => r.gorge);
  const add = (name, x, y, rot, o) => {
    const m = name ? getModel(name, W.night) : null;
    let fl = 0, r = 0, hx = 0, hy = 0;
    const col = o && o.col !== undefined ? o.col : (m ? m.col : 0);
    if (Array.isArray(col)) { fl |= OB_BOX; hx = col[0]; hy = col[1]; r = Math.hypot(hx, hy); }
    else if (col > 0) { fl |= OB_CIRCLE; r = col; }
    const fr = Math.max(r * 0.9, o && o.space || 2.5);
    if (x !== x || y !== y) return -1;
    if (!(o && o.allowRoad)) {
      trackQuery(tr, x, y, QA);
      if (QA.i >= 0) {
        const rad = (fl & OB_BOX) ? Math.abs(hx * Math.sin(rot - tr.a[QA.i])) + Math.abs(hy * Math.cos(rot - tr.a[QA.i])) : r;
        if (QA.ad < tr.w[QA.i] + rad + 1.5) return -1;
        if (W.cliffOut && !(o && o.force) && QA.d * W.cliffOut[QA.i] > tr.w[QA.i] + 5) return -1;
      }
    }
    if (hasGorge && !(o && o.force) && riverAt(W, x, y) > -5 && W._rv.gorge) return -1;
    if (!(o && o.force) && !free(x, y, fr)) return -1;
    if (m && m.knock) fl |= OB_KNOCK;
    if (m && m.soft) fl |= OB_SOFT;
    if (o && o.anim) fl |= OB_ANIM;
    const k = Math.floor(x / 32) * 100003 + Math.floor(y / 32);
    let l = occ.get(k); if (!l) { l = []; occ.set(k, l); }
    l.push(x, y, Array.isArray(col) ? Math.min(hx, hy) + 2 : fr);
    if (Array.isArray(col) && Math.max(hx, hy) > 8) { // long boxes reserve their ends too
      const c = Math.cos(rot), s = Math.sin(rot), ex = hx > hy ? hx * 0.6 : 0, ey = hx > hy ? 0 : hy * 0.6;
      for (const sg of [-1, 1]) { const qx = x + (ex * c - ey * s) * sg, qy = y + (ex * s + ey * c) * sg, kk = Math.floor(qx / 32) * 100003 + Math.floor(qy / 32); let ll = occ.get(kk); if (!ll) { ll = []; occ.set(kk, ll); } ll.push(qx, qy, Math.min(hx, hy) + 2); }
    }
    W.ox.push(x); W.oy.push(y); W.orot.push(rot); W.om.push(m ? mIdx(name) : -1); W.ofl.push(fl); W.or.push(r); W.ohx.push(hx); W.ohy.push(hy);
    return W.ox.length - 1;
  };
  const pick = (list) => { let t = 0; for (const e of list) t += e[1]; let r = rnd() * t; for (const e of list) { r -= e[1]; if (r <= 0) return e[0]; } return list[0][0]; };
  const hw = (i) => tr.w[clamp(Math.round(i), 0, tr.n - 1)];
  const at = (fi, off) => trackPoint(tr, clamp(fi, 0, tr.n - 1.001), off, P);
  const curvAt = (i) => Math.abs(tr.k[clamp(Math.round(i), 0, tr.n - 1)]);
  const person = (x, y, rot) => { const k = (rnd() * 8) | 0; mIdx('p' + k + 'a'); mIdx('p' + k + 'b'); return add('p' + k + 'a', x, y, rot, { anim: 1, space: 2.2 }); };
  const faceRoad = (side, a) => side > 0 ? a - Math.PI : a;
  const arch = (name, i) => {
    at(i, 0); add(name, P.x, P.y, P.a, { force: 1, col: 0, allowRoad: 1 });
    const pOff = Math.max(37.5, hw(i) + 4.8);
    for (const sd of [-1, 1]) { at(i, sd * pOff); add(null, P.x, P.y, 0, { force: 1, col: 3.2 }); }
  };
  const crowd = (i0, i1, side, deep) => {
    for (let i = i0; i < i1; i += 4) {
      const h = hw(i);
      if (curvAt(i) > 1 / 60) continue;
      at(i + 2, side * (h + 7));
      add(rnd() < 0.55 ? 'hoard' + ((rnd() * 6) | 0) : 'tape', P.x, P.y, P.a + (side > 0 ? Math.PI : 0), {});
      for (let r = 0; r < (deep || 2); r++) for (let k = 0; k < 4; k++) if (rnd() < 0.72) { at(i + k + rnd(), side * (h + 12 + r * 5 + rnd() * 2)); person(P.x, P.y, faceRoad(side, P.a) + (rnd() - 0.5) * 0.5); }
      if (rnd() < 0.16) { at(i + 2, side * (h + 26 + rnd() * 5)); add('flag_' + W.country.id, P.x, P.y, P.a + Math.PI / 2, {}); }
      if (rnd() < 0.1) { at(i + 2, side * (h + 40 + rnd() * 10)); add('parked' + ((rnd() * 5) | 0), P.x, P.y, P.a + (rnd() - 0.5) * 0.6, {}); }
      if (rnd() < 0.05) { at(i + 2, side * (h + 36 + rnd() * 6)); add('gazebo' + ((rnd() * 3) | 0), P.x, P.y, P.a, {}); }
    }
  };
  // start and finish
  const cont = !!tr.cont, stA = !cont || tr.first; // v10o: the Endless Road has a start line once and no finish at all
  const cid = W.country && W.country.id;
  if (stA) arch(cid && MODEL_DEFS['arch_start_' + cid] ? 'arch_start_' + cid : 'arch_start', tr.startI);
  if (!W.free && !cont) arch(cid && MODEL_DEFS['arch_finish_' + cid] ? 'arch_finish_' + cid : 'arch_finish', tr.finishI);
  if (W.free && typeof freePlace === 'function') freePlace(W, add, at, P, hw, person);
  if (stA) { crowd(tr.startI - 34, tr.startI + 22, -1, 3); crowd(tr.startI - 34, tr.startI + 22, 1, 3); }
  if (!cont && !W.free) { crowd(tr.finishI - 30, tr.finishI + 50, -1, 3); crowd(tr.finishI - 30, tr.finishI + 50, 1, 3); }
  if (!cont) { // service park behind the start, time control after the finish
    const i = tr.startI - 30, h = hw(i);
    at(i, -(h + 52)); add('service', P.x, P.y, P.a, {}); at(i + 9, -(h + 50)); add('van', P.x, P.y, P.a + 0.2, {});
    at(i, h + 50); add('gazebo0', P.x, P.y, P.a, {}); at(i + 8, h + 54); add('van', P.x, P.y, P.a + Math.PI - 0.15, {});
    if (!W.free) {
      at(tr.finishI + 62, -(hw(tr.finishI) + 14)); add('gazebo2', P.x, P.y, P.a, {});
      mIdx('marshal_a'); mIdx('marshal_b');
      at(tr.finishI + 62, hw(tr.finishI) + 12); add('marshal_a', P.x, P.y, P.a, { anim: 1 });
    }
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { at(tr.startI - 4 - k * 9, sd * (hw(tr.startI) + 3.6)); add('cone', P.x, P.y, 0, {}); }
  }
  for (const si of tr.splits) {
    for (const sd of [-1, 1]) {
      for (const ex of [5, 9, 13]) {
        at(si, sd * (hw(si) + ex));
        if (add('cp_flag', P.x, P.y, P.a + (sd > 0 ? Math.PI / 2 : -Math.PI / 2), { force: 1 }) >= 0) break;
      }
    }
    mIdx('marshal_a'); mIdx('marshal_b');
    for (const ex of [11, 15, 19]) {
      at(si - 3, hw(si) + ex);
      if (add('marshal_a', P.x, P.y, faceRoad(1, P.a), { anim: 1 }) >= 0) break;
    }
  }
  for (const z of tr.zones) if (z.t === 'crowd') { crowd(z.i0, z.i1, -1, 2); crowd(z.i0, z.i1, 1, 2); }
  // marks
  for (const m of tr.marks) {
    if (m.t === 'jump') for (const sd of [-1, 1]) { at(m.i - 16, sd * (hw(m.i) + 6)); add('caution', P.x, P.y, P.a + Math.PI / 2, {}); }
    if (m.t === 'bridge' || m.t === 'gorge') {
      const ex = m.t === 'gorge' ? 8 : 0;
      for (let i = m.i - 12 - ex; i <= m.i + 12 + ex; i += 4) for (const sd of [-1, 1]) {
        at(i, sd * (hw(i) + 2.2));
        trackQuery(tr, P.x, P.y, QA);
        if (QA.i >= 0 && Math.abs(QA.fi - i) > 20 && QA.ad < tr.w[QA.i] + 4) continue;
        add(th.rail, P.x, P.y, P.a + (sd > 0 ? Math.PI : 0), { force: 1, allowRoad: 1 });
      }
    }
    if (m.t === 'ford') for (const sd of [-1, 1]) { at(m.i - 18, sd * (hw(m.i) + 6)); add('board', P.x, P.y, P.a + Math.PI / 2, {}); }
    if (m.t === 'land') { at(m.i, m.side * (hw(m.i) + m.off)); add(m.model, P.x, P.y, faceRoad(m.side, P.a), { force: 1 }); }
  }
  // stone parapet along outer cliff edge (Serra do Rastro)
  if (W.cliffOut) {
    for (let i = tr.startI + 4; i < tr.finishI - 4; i += 4) {
      const sd = W.cliffOut[i];
      at(i, sd * (hw(i) + 3.4));
      trackQuery(tr, P.x, P.y, QA);
      if (QA.i >= 0 && Math.abs(QA.fi - i) > 20 && QA.ad < tr.w[QA.i] + 5) continue;
      add('rail_stone', P.x, P.y, P.a + (sd > 0 ? Math.PI : 0), { force: 1, allowRoad: 1 });
    }
  }
  // corners
  const tarmac = W.country.surf === 'tarmac';
  for (const n of tr.notes) if (n.kind === 'turn') {
    const mid = (n.i + n.i1) / 2, out = -n.dir;
    if (n.sev <= 3) {
      const cnt = n.hp ? 4 : 3;
      for (let k = 0; k < cnt; k++) { const fi = mid + (k - (cnt - 1) / 2) * 4.2; at(fi, out * (hw(fi) + 9)); add(n.sev === 1 ? 'chev_red' : 'chev', P.x, P.y, P.a + (n.dir > 0 ? 0 : Math.PI), {}); }
    }
    if (n.sev <= 2) {
      for (let k = -1; k <= 1; k++) { const nm = tarmac ? 'tyres_red' : (k ? 'tyres' : 'bale'); at(mid + k * 2.4, n.dir * (hw(mid) + (nm === 'bale' ? 6.2 : 5.2))); add(nm, P.x, P.y, P.a, {}); }
      if (rnd() < 0.6) { // fans love a hairpin
        const i0 = Math.round(mid - 5);
        for (let i = i0; i < i0 + 10; i += 3) { at(i, out * (hw(i) + 22)); add('tape', P.x, P.y, P.a, {}); for (let k = 0; k < 4; k++) if (rnd() < 0.7) { at(i + rnd() * 3, out * (hw(i) + 27 + rnd() * 7)); person(P.x, P.y, faceRoad(out, P.a)); } }
      }
    }
    if (n.sev <= 4 && tarmac && rnd() < 0.5) { at(n.i - 6, out * (hw(n.i) + 3.6)); add('cone', P.x, P.y, 0, {}); at(n.i - 3, out * (hw(n.i) + 3.6)); add('cone', P.x, P.y, 0, {}); }
  }
  // villages
  for (const z of tr.zones) if (z.t === 'village') {
    for (const side of [-1, 1]) {
      let s = z.i0 * STEP + rnd() * 20;
      while (s < z.i1 * STEP) {
        const name = pick(th.village.houses), m = getModel(name, W.night);
        const col = m.def.col;
        const len = Array.isArray(col) ? col[0] * 2 : (col ? col * 2 : m.sw);
        const dep = Array.isArray(col) ? col[1] * 2 : (col ? col * 2 : m.sh);
        const fi = (s + len / 2) / STEP, h = hw(fi);
        if (curvAt(fi) < 1 / 90 && curvAt(fi - 4) < 1 / 90 && curvAt(fi + 4) < 1 / 90) {
          at(fi, side * (h + 13 + dep / 2 + rnd() * 5));
          add(name, P.x, P.y, faceRoad(side, P.a), {});
        }
        const gap = 8 + rnd() * 26;
        // something in the gap
        if (gap > 14) {
          const gf = (s + len + gap / 2) / STEP;
          if (rnd() < 0.6) { at(gf, side * (h + 9)); add(th.village.fence, P.x, P.y, P.a, {}); }
          if (rnd() < 0.7) { at(gf + rnd() * 2, side * (h + 20 + rnd() * 16)); add(pick(th.village.props), P.x, P.y, P.a + (rnd() - 0.5), {}); }
        }
        if (rnd() < 0.5) { at((s + rnd() * len) / STEP, side * (h + 6.5)); add(pick(th.village.props), P.x, P.y, faceRoad(side, P.a), {}); }
        if (rnd() < 0.5) { at((s + rnd() * len) / STEP, side * (h + 7.5)); person(P.x, P.y, faceRoad(side, P.a)); }
        s += len + gap;
      }
    }
  }
  // biome scatter
  const R = 520, F = th.forest, O = th.open, SD = th.side;
  const inVillage = (i) => { for (const z of tr.zones) if (z.t === 'village' && i >= z.i0 - 6 && i <= z.i1 + 6) return true; return false; };
  const inZone = (i) => { for (const z of tr.zones) if (i >= z.i0 - 10 && i <= z.i1 + 10) return true; return i < tr.startI + 30 || i > tr.finishI - 34; };
  const dry = (x, y, minEdge) => { if (W.rivers.length && riverAt(W, x, y) > -8) return false; trackQuery(tr, x, y, Q); if (Q.i >= 0 && Q.ad - tr.w[Q.i] < minEdge) return false; return lakeAt(W, x, y, Q.i >= 0 ? Q.ad : 1e9) < -0.012; };
  const group = (x, y, name, n, spread, ha) => { let c = 0; for (let k = 0; k < n * 3 && c < n; k++) { const gx = x + (rnd() - 0.5) * spread, gy = y + (rnd() - 0.5) * spread; if (dry(gx, gy, 20) && add(name, gx, gy, ha + (rnd() - 0.5) * 1.2, { space: 5 }) >= 0) c++; } };
  // a long column on the move beside a straight: the migration, or a caravan
  W.spots = [];
  if (th.trek) {
    const T = th.trek, runs = []; let r0 = -1;
    for (let i = tr.startI + 40; i < tr.finishI - 40; i++) { const ok = curvAt(i) < 1 / 300 && !inZone(i); if (ok && r0 < 0) r0 = i; if ((!ok || i === tr.finishI - 41) && r0 >= 0) { runs.push([i - r0, r0, i]); r0 = -1; } }
    runs.sort((a, b) => b[0] - a[0]);
    for (const run of runs.slice(0, T.count || 1)) {
      const side = rnd() < 0.5 ? -1 : 1, back = rnd() < 0.5, cols = Math.min(Math.ceil(T.n / T.rows), Math.floor((run[0] - 8) * STEP / T.gap));
      const f0 = (run[1] + run[2]) / 2 - cols * T.gap / STEP / 2; W.spots.push({ t: 'trek', i: Math.round((run[1] + run[2]) / 2) });
      for (let c = 0; c < cols; c++) for (let r = 0; r < T.rows; r++) {
        if (rnd() < (T.skip || 0)) continue;
        const fi = f0 + (c * T.gap + (rnd() - 0.5) * T.gap * 0.5) / STEP; at(fi, side * (hw(fi) + 24 + r * 10 + rnd() * 5));
        if (dry(P.x, P.y, 16)) add(rnd() < (T.mix || 0) ? T.m2 : T.m, P.x, P.y, P.a + (back ? Math.PI : 0) + (rnd() - 0.5) * 0.3, { space: 4 });
      }
      if (T.lead) { const fi = back ? f0 - 3 : f0 + cols * T.gap / STEP + 3; at(fi, side * (hw(fi) + 26)); person(P.x, P.y, P.a + (back ? Math.PI : 0)); }
    }
  }
  // herds near the road, so there is always something alive in view
  if (th.herd && th.herdEvery) for (let fi = tr.startI + 16 + rnd() * th.herdEvery; fi < tr.finishI - 16; fi += th.herdEvery * (0.6 + rnd() * 0.8)) {
    if (inZone(fi)) continue;
    const side = rnd() < 0.5 ? -1 : 1, name = pick(th.herd), big = /elephant|rhino|giraffe|moose/.test(name);
    at(fi, side * (hw(fi) + 36 + rnd() * 90));
    group(P.x, P.y, name, big ? 2 + ((rnd() * 4) | 0) : 5 + ((rnd() * 8) | 0), big ? 90 : 64, rnd() * TAU);
  }
  // camps: people round a fire with their cars or tents
  if (th.campEvery) for (let fi = tr.startI + 60 + rnd() * th.campEvery; fi < tr.finishI - 40; fi += th.campEvery * (0.7 + rnd() * 0.6)) {
    if (inZone(fi) || curvAt(fi) > 1 / 120) continue;
    const side = rnd() < 0.5 ? -1 : 1, list = th.camp || [['parked0', 1], ['parked1', 1], ['parked2', 1], ['parked3', 1], ['gazebo0', 1], ['gazebo1', 0.7]];
    at(fi, side * (hw(fi) + 40 + rnd() * 16)); const cx = P.x, cy = P.y;
    if (!dry(cx, cy, 30) || !free(cx, cy, 16)) continue;
    add('campfire', cx, cy, 0, {}); W.spots.push({ t: 'camp', i: Math.round(fi) });
    const n = 3 + ((rnd() * 3) | 0), a0 = rnd() * TAU;
    for (let k = 0; k < n; k++) { const a = a0 + k * TAU / n + (rnd() - 0.5) * 0.5, r = 19 + rnd() * 7, px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; if (dry(px, py, 22)) add(pick(list), px, py, a + Math.PI / 2 + (rnd() - 0.5) * 0.4, {}); }
    for (let k = 0; k < 5; k++) { const a = rnd() * TAU, r = 6 + rnd() * 4; person(cx + Math.cos(a) * r, cy + Math.sin(a) * r, a + Math.PI); }
  }
  for (let fi = 2; fi < tr.n - 2; fi += 5) {
    const h = hw(fi), vil = inVillage(fi);
    for (let off = -R; off <= R; off += 20) {
      const o2 = off + (rnd() - 0.5) * 18;
      if (Math.abs(o2) < h + 4) continue;
      at(fi + (rnd() - 0.5) * 4.5, o2);
      const x = P.x, y = P.y, ta = P.a;
      trackQuery(tr, x, y, Q);
      const edge = Q.i >= 0 ? Q.ad - tr.w[Q.i] : Math.abs(o2) - h;
      if (edge < 4) continue;
      if (Q.i >= 0 && Math.abs(Q.fi - fi) > 30 && edge < 60) { if (rnd() < 0.5) continue; }
      // water
      if (W.rivers.length && riverAt(W, x, y) > -6) continue;
      const lv = lakeAt(W, x, y, Q.i >= 0 ? Q.ad : 1e9);
      if (lv > -0.012) {
        const e2 = Q.i >= 0 ? Q.ad - tr.w[Q.i] : 999;
        // pink birds wade at the shore; ice fishers and their huts sit out on a frozen lake; docks and boats on open lakes
        if (th.shoreBirds && lv < 0.005 && e2 > 26 && rnd() < 0.16) {
          const nb = 3 + ((rnd() * 6) | 0), ha = rnd() * TAU;
          for (let k = 0; k < nb; k++) {
            const bx = x + (rnd() - 0.5) * 30, by = y + (rnd() - 0.5) * 30;
            trackQuery(tr, bx, by, Q);
            if (Q.i >= 0 && Q.ad - tr.w[Q.i] <= 16) continue;
            const l2 = lakeAt(W, bx, by, Q.i >= 0 ? Q.ad : 1e9);
            if (l2 > -0.02 && l2 < 0.006) add(th.shoreBirds, bx, by, ha + (rnd() - 0.5) * 2, { space: 3 });
          }
        }
        if (th.frozen && lv > 0.004 && e2 > 16 && e2 < 150 && rnd() < 0.045) { const nm = pick([['icehut', 3], ['snowman', 1], ['parked0', 0.7], ['woodpile', 0.8]]); if (add(nm, x, y, rnd() * TAU, { space: 8 }) >= 0 && nm === 'icehut') for (let k = 0; k < 2; k++) person(x + (rnd() - 0.5) * 22, y + (rnd() - 0.5) * 22, rnd() * TAU); }
        else if (!th.frozen && th.lakeProps && e2 > 22 && e2 < 180 && rnd() < 0.09) {
          const nm = pick(th.lakeProps);
          if (nm === 'dock' && lv > -0.008 && lv < 0.012) {
            const gx = lakeAt(W, x + 6, y, 1e9) - lakeAt(W, x - 6, y, 1e9), gy = lakeAt(W, x, y + 6, 1e9) - lakeAt(W, x, y - 6, 1e9);
            add('dock', x, y, Math.atan2(gy, gx), { space: 14 });
          } else if (nm !== 'dock' && lv > 0.006) {
            add(nm, x, y, rnd() * TAU, { space: 10 });
          }
        }
        continue;
      }
      const side = o2 > 0 ? 1 : -1;
      if (edge < 15) {
        if (vil || rnd() > SD.dens) continue;
        const name = pick(SD.m);
        if (ALIGNED[name]) {
          if (curvAt(fi) > 1 / 110 && name !== 'rail') continue;
          at(fi, side * (h + 4.8)); add(name, P.x, P.y, ta + (side > 0 ? Math.PI : 0), {});
        } else if (name === 'snowpole') { at(fi, side * (h + 2.6)); add(name, P.x, P.y, 0, {}); }
        else add(name, x, y, rnd() * TAU, { space: 3 });
        continue;
      }
      if (vil && edge < 70) continue;
      const fv = fbm(x / 260, y / 260, W.seed + 4, 2);
      const fall = 1 - 0.55 * smooth(clamp((edge - 140) / 360, 0, 1));
      if (fv > F.thr + 0.03) {
        if (rnd() < F.dens * fall) add(pick(F.m), x, y, rnd() * TAU, { space: 5 });
      } else {
        const r = rnd();
        if (r < O.dens * fall) add(pick(O.m), x, y, rnd() * TAU, { space: 4 });
        else if (th.herd && edge > 60 && r > 0.9965) {
          group(x, y, pick(th.herd), 3 + ((rnd() * 5) | 0), 60, rnd() * TAU);
        }
      }
    }
  }
  // open-country scatter for free roam so the entire explorable map has bushes, trees and life
  if (W.free && tr.bbox) {
    const pad = 900, x0 = tr.bbox[0] - pad, y0 = tr.bbox[1] - pad, x1 = tr.bbox[2] + pad, y1 = tr.bbox[3] + pad;
    W.freeBounds = [x0 - 150, y0 - 150, x1 + 150, y1 + 150];
    for (let gy = y0; gy <= y1; gy += 54) {
      for (let gx = x0; gx <= x1; gx += 54) {
        const x = gx + (rnd() - 0.5) * 46, y = gy + (rnd() - 0.5) * 46;
        trackQuery(tr, x, y, Q);
        if (Q.i >= 0 && Q.ad - tr.w[Q.i] < 460) continue; // already populated by roadside pass
        if (W.rivers.length && riverAt(W, x, y) > -8) continue;
        if (lakeAt(W, x, y, 1e9) > -0.012) continue;
        const fv = fbm(x / 260, y / 260, W.seed + 4, 2);
        if (fv > F.thr + 0.03) {
          if (rnd() < F.dens * 0.8) add(pick(F.m), x, y, rnd() * TAU, { space: 7 });
        } else {
          const r = rnd();
          if (r < 0.42) add(pick(O.m), x, y, rnd() * TAU, { space: 5 });
          else if (r < 0.47 && th.side) add(pick(th.side.m), x, y, rnd() * TAU, { space: 4 }); // grass tufts and bushes you can drive through
          else if (r < 0.475) group(x, y, pick(F.m), 4 + ((rnd() * 4) | 0), 70, 0); // a small grove out in the fields
          else if (th.herd && r > 0.99) group(x, y, pick(th.herd), 3 + ((rnd() * 4) | 0), 65, rnd() * TAU);
        }
      }
    }
  }
  if (W.stage.stitch) endStitch(W, mIdx); // v10o: the scenery round the checkpoint is the old world's, object for object
  // freeze into typed arrays + grid
  const n = W.ox.length;
  W.on = n;
  W.ox = Float32Array.from(W.ox); W.oy = Float32Array.from(W.oy); W.orot = Float32Array.from(W.orot); W.om = Int16Array.from(W.om);
  W.ofl = Uint8Array.from(W.ofl); W.or = Float32Array.from(W.or); W.ohx = Float32Array.from(W.ohx); W.ohy = Float32Array.from(W.ohy);
  W.oph = new Uint8Array(n); for (let i = 0; i < n; i++) W.oph[i] = (rnd() * 255) | 0;
  const GC = 96; W.GC = GC;
  if (n === 0) { W.gx0 = W.gy0 = 0; W.ggw = W.ggh = 0; W.gstart = new Int32Array(1); W.gitems = new Int32Array(0); return; }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < n; i++) { x0 = Math.min(x0, W.ox[i]); x1 = Math.max(x1, W.ox[i]); y0 = Math.min(y0, W.oy[i]); y1 = Math.max(y1, W.oy[i]); }
  W.gx0 = x0 - 1; W.gy0 = y0 - 1; W.ggw = Math.ceil((x1 - x0 + 2) / GC) + 1; W.ggh = Math.ceil((y1 - y0 + 2) / GC) + 1;
  const cnt = new Int32Array(W.ggw * W.ggh + 1);
  const cell = (i) => Math.floor((W.oy[i] - W.gy0) / GC) * W.ggw + Math.floor((W.ox[i] - W.gx0) / GC);
  for (let i = 0; i < n; i++) cnt[cell(i) + 1]++;
  for (let i = 0; i < W.ggw * W.ggh; i++) cnt[i + 1] += cnt[i];
  W.gstart = cnt; W.gitems = new Int32Array(n);
  const fill = new Int32Array(W.ggw * W.ggh);
  for (let i = 0; i < n; i++) { const c = cell(i); W.gitems[cnt[c] + fill[c]++] = i; }
}
function puddleAt(W, wx, wy) {
  if (!W || !W.stage || W.stage.weather !== 'rain') return 0;
  const n = vnoise(wx / 26, wy / 26, W.seed + 71);
  return n > 0.72 ? clamp((n - 0.72) / 0.22, 0, 1) : 0;
}
