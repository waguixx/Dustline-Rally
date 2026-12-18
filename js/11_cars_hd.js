'use strict';
// ---------- Cars Voxel HD (2x resolution) ----------
// Loaded right after js/65_career.js. Keeps exact 1x visual size on track (trackScale = 0.5)
// and full 2x crisp voxel detail in the Garage (192x124) and PNG Share Card.

(function () {
  if (typeof CARS === 'undefined' || typeof buildCarVox !== 'function') return;

  const TY = 0x16161b, TY_HI = 0x282932, DK = 0x22242c, CHR = 0xdde2ea;
  const GL = 0x1e2c44, GLF = 0x3b5578, HEAD = 0xfff4c2, HEAD_OUT = 0xffe07d, TAIL = 0xe0262c, AMBER = 0xff9820;

  // 1. Sculptural 2x upscaler: turns 1x base silhouettes into 2x volumes and bevels sharp exterior corners
  function upscaleCar2x(v1, sp) {
    const sx1 = v1.sx, sy1 = v1.sy, sz1 = v1.sz;
    const sx = sx1 * 2, sy = sy1 * 2, sz = sz1 * 2;
    const v = new Vox(sx, sy, sz);
    const f1 = v1.f, c1 = v1.c, f2 = v.f, c2 = v.c;
    const lay1 = sx1 * sy1, lay2 = sx * sy;
    for (let z = 0; z < sz1; z++) {
      const z1Off = z * lay1, bz0 = z * 2 * lay2, bz1 = bz0 + lay2;
      for (let y = 0; y < sy1; y++) {
        const y1Off = z1Off + y * sx1, by0 = y * 2 * sx, by1 = by0 + sx;
        for (let x = 0; x < sx1; x++) {
          const idx1 = y1Off + x, fl = f1[idx1];
          if (!fl) continue;
          const col = c1[idx1], bx = x * 2;
          let p = bz0 + by0 + bx; f2[p] = fl; c2[p] = col; f2[p + 1] = fl; c2[p + 1] = col;
          p = bz0 + by1 + bx; f2[p] = fl; c2[p] = col; f2[p + 1] = fl; c2[p + 1] = col;
          p = bz1 + by0 + bx; f2[p] = fl; c2[p] = col; f2[p + 1] = fl; c2[p + 1] = col;
          p = bz1 + by1 + bx; f2[p] = fl; c2[p] = col; f2[p + 1] = fl; c2[p + 1] = col;
        }
      }
    }
    const toCut = [];
    for (let z = 8; z < sz - 1; z++) {
      const zOff = z * lay2;
      for (let y = 0; y < sy; y++) {
        const yOff = zOff + y * sx;
        for (let x = 0; x < sx; x++) {
          const i = yOff + x;
          if (!f2[i] || f2[i + lay2]) continue;
          const sides = (y === 0 || !f2[i - sx] ? 1 : 0) + (y === sy - 1 || !f2[i + sx] ? 1 : 0) +
                        (x === sx - 1 || !f2[i + 1] ? 1 : 0) + (x === 0 || !f2[i - 1] ? 1 : 0);
          if (sides >= 2) toCut.push(i);
        }
      }
    }
    for (let i = 0; i < toCut.length; i++) f2[toCut[i]] = 0;
    return v;
  }

  // 2. True 2x multi-spoke HD wheel builder (distinct rim styles 0..5 + chunky off-road tread)
  function drawHDWheel(v, wx1, sideY, lift2, rim, isBig, isBugre) {
    const L = v.sx, W = v.sy;
    const cx = wx1 * 2 + (isBig ? 5 : 4.5);
    const cz = (isBig ? 3.8 : 2.8) + lift2;
    const rOut = isBig ? 4.4 : 3.6;
    const rRim = isBig ? 2.4 : 2.0;
    const yOuter = sideY === 0 ? 0 : W - 1;
    const yIn = sideY === 0 ? 2 : W - 3;
    const yDeep = sideY === 0 ? 3 : W - 4;
    const rimC = typeof rimCol === 'function' ? rimCol(0xb4b8c4, rim) : 0xb4b8c4;
    const rimDark = shadeCol(rimC, 0.68);
    const rimHi = shadeCol(rimC, 1.24);
    const sport = rim === 1, gold = rim === 2, offroad = rim === 3, matteG = rim === 4, plat = rim === 5;
    const wDepth = isBugre ? 4 : (offroad ? 3 : 2);

    const x0 = Math.max(0, Math.floor(cx - rOut - 1)), x1 = Math.min(L - 1, Math.ceil(cx + rOut + 1));
    const z0 = 0, z1 = Math.min(v.sz - 1, Math.ceil(cz + rOut + 1));
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
        if (d <= rOut + 1.1) {
          for (let dY = 0; dY < wDepth; dY++) {
            const yy = sideY === 0 ? dY : W - 1 - dY;
            if (yy >= 0 && yy < W) v.del(x, yy, z);
          }
          const yWell = sideY === 0 ? wDepth : W - 1 - wDepth;
          if (yWell >= 0 && yWell < W && v.get(x, yWell, z)) v.set(x, yWell, z, 0x111218);
        }
      }
    }

    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - cx, dz = z + 0.5 - cz, d = Math.hypot(dx, dz);
        const effR = offroad ? rOut + (((Math.atan2(dz, dx) * 6 / Math.PI) | 0) & 1 ? 0.35 : -0.15) : rOut;
        if (d > effR) continue;
        const treadCol = (offroad && (((x + z) & 1) === 0)) ? TY_HI : TY;
        for (let dY = 1; dY < wDepth; dY++) {
          const yy = sideY === 0 ? dY : W - 1 - dY;
          if (yy >= 0 && yy < W) v.set(x, yy, z, treadCol);
        }
        if (d > rRim + 0.45) {
          v.set(x, yOuter, z, d > effR - 0.85 ? TY : TY_HI);
        } else {
          let c = rimDark;
          const ang = Math.atan2(dz, dx);
          if (d < 0.85) {
            c = sport ? 0x1a1c22 : plat ? 0xffffff : rimHi;
          } else if (sport) {
            if (d > rRim - 0.45) c = 0xff3b30;
            else c = Math.abs(Math.sin(ang * 2.5)) > 0.55 ? 0x262832 : 0x121318;
          } else if (gold || matteG) {
            c = ((Math.abs(Math.sin(ang * 3)) > 0.42) || d > rRim - 0.35) ? rimC : rimDark;
          } else if (plat) {
            c = (Math.abs(Math.sin(ang * 4)) > 0.45 || d > rRim - 0.35) ? (d > rRim - 0.5 ? 0xffffff : rimC) : 0x456070;
          } else if (offroad) {
            c = d > rRim - 0.4 ? rimHi : (Math.abs(Math.cos(ang * 3)) > 0.5 ? rimC : 0x2a2e36);
          } else {
            c = (dz > 0.3 && dx < 0.3) ? rimHi : (d > rRim - 0.45 ? rimC : rimDark);
          }
          v.set(x, yOuter, z, c);
        }
      }
    }
    if (isBugre && yDeep >= 0 && yDeep < W) {
      for (let z = 0; z <= 3; z++) for (let x = x0 + 1; x < x1; x++) if (v.get(x, yIn, z)) v.set(x, yDeep, z, TY);
    }
  }

  // 3. Dedicated true-2x HD bodywork, interior, grille, lamps, mirrors & trim
  function sculptCarHD(v, sp, pt, o) {
    const L = v.sx, W = v.sy, cy = (W - 1) / 2;
    const B = pt.body;
    const lift2 = ((sp.lift || 0) * 2);
    const z0 = 2 + lift2;
    const hood = (sp.hood != null ? sp.hood * 2 : 8) + lift2;
    const roof = (sp.roof != null ? sp.roof * 2 : (sp.kombi ? 22 : sp.beetle ? 18 : 14)) + lift2;

    const isBig = !!(sp.sertanejo || sp.kombi);
    for (const wx of [sp.wr, sp.wf]) {
      const bigNow = isBig || (sp.bugre && wx === sp.wr);
      drawHDWheel(v, wx, 0, lift2, o.rim | 0, bigNow, !!sp.bugre);
      drawHDWheel(v, wx, W - 1, lift2, o.rim | 0, bigNow, !!sp.bugre);
    }

    if (!sp.bugre) {
      const cabF = sp.cab1 ? sp.cab1 * 2 - 2 : Math.round(L * 0.62);
      const cabR = sp.cab0 ? sp.cab0 * 2 + 3 : Math.round(L * 0.28);
      const zSeat = Math.min(v.sz - 3, hood + 2);
      if (cabF > cabR + 4 && zSeat + 2 < roof) {
        v.box(cabF - 2, 4, zSeat, cabF, W - 4, zSeat + 2, 0x1c1e26);
        const sy = Math.max(4, Math.floor(cy) - 4);
        v.box(cabF - 3, sy - 1, zSeat + 1, cabF - 2, sy + 2, zSeat + 3, 0x101116);
        const sx = Math.max(cabR + 1, Math.round((cabF + cabR) * 0.45));
        for (const oy of [-4, 3]) {
          const yA = clamp(Math.round(cy + oy), 4, W - 7);
          v.box(sx, yA, zSeat, sx + 2, yA + 3, Math.min(roof - 1, zSeat + 4), 0x2d2420);
        }
      }
      const wipX = Math.min(L - 4, cabF + 1);
      for (const wy of [Math.floor(cy) - 4, Math.ceil(cy) + 1]) {
        if (wy > 2 && wy < W - 4) v.box(wipX, wy, hood + 1, wipX + 1, wy + 3, hood + 2, 0x14151a);
      }
    }

    const rearX = sp.sertanejo ? 2 : 0;
    const tz = Math.min(v.sz - 2, hood - 2);
    if (!sp.beetle && !sp.bugre && !sp.onca) {
      for (const side of [0, 1]) {
        const yOuter = side ? W - 3 : 2;
        const yIn = side ? W - 5 : 4;
        const yMid = side ? W - 4 : 3;
        v.box(rearX, Math.min(yOuter, yMid), tz, rearX + 1, Math.max(yOuter, yMid) + 1, tz + 2, TAIL, 2);
        v.set(rearX, yOuter, tz + 1, AMBER, 2);
        v.set(rearX, yIn, tz, 0xf2f4f8, 2);
      }
      const pcy = Math.floor(cy);
      v.box(rearX, pcy - 2, z0 + 1, rearX + 1, pcy + 3, z0 + 3, 0xf5f2e8);
      v.set(rearX, pcy - 1, z0 + 2, 0x222530); v.set(rearX, pcy + 1, z0 + 2, 0x222530);
    }

    const frontX = sp.sertanejo ? L - 3 : L - 1;
    const fz = Math.max(z0 + 1, hood - (sp.nose > 2 ? 4 : 2));
    if (sp.coupe) {
      for (let y = 3; y <= W - 4; y++) {
        v.set(frontX, y, fz, 0x161820);
        v.set(frontX, y, fz + 1, (y & 1) ? 0x282b34 : 0x14161c);
      }
      for (const y of [2, 3, 6, 7, W - 8, W - 7, W - 4, W - 3]) {
        v.box(frontX, y, fz, frontX + 1, y + 1, fz + 2, y % 2 === 0 ? HEAD : HEAD_OUT, 2);
      }
      for (let x = sp.cab1 * 2 + 2; x < L - 3; x++) {
        v.set(x, Math.floor(cy), hood + 1, shadeCol(B, 1.06));
        v.set(x, Math.ceil(cy), hood + 1, shadeCol(B, 1.06));
      }
    } else if (sp.fastback) {
      for (let y = 4; y <= W - 5; y++) v.box(frontX, y, fz, frontX + 1, y + 1, fz + 2, 0x14161c);
      for (const y of [2, 3, W - 4, W - 3]) v.box(frontX, y, fz, frontX + 1, y + 1, fz + 2, HEAD, 2);
      for (let x = 5; x <= 14; x += 2) {
        const zl = Math.min(roof - 1, hood + 1 + Math.floor((x - 4) * 0.55));
        v.box(x, 4, zl, x + 1, W - 4, zl + 1, 0x181a22);
      }
      v.box(0, 4, z0, 1, 6, z0 + 1, CHR); v.box(0, W - 6, z0, 1, W - 4, z0 + 1, CHR);
    } else if (sp.gti) {
      for (let y = 5; y <= W - 6; y++) {
        v.set(frontX, y, fz + 1, 0x181a22);
        v.set(frontX, y, fz, 0xd9372e);
      }
      for (const y of [2, 3, 4, W - 5, W - 4, W - 3]) v.box(frontX, y, fz, frontX + 1, y + 1, fz + 2, HEAD, 2);
      v.box(0, 4, z0, 1, 6, z0 + 1, CHR);
    } else if (sp.beetle) {
      for (let x = 32; x < L - 3; x++) {
        let topZ = 0;
        for (let z = v.sz - 1; z >= 2; z--) if (v.get(x, Math.round(cy), z)) { topZ = z; break; }
        if (topZ) v.set(x, Math.round(cy), topZ, CHR);
      }
      for (let x = 5; x <= 9; x += 2) for (let y = 8; y <= W - 9; y += 2) {
        for (let z = v.sz - 1; z >= 6; z--) if (v.get(x, y, z)) { v.set(x, y, z, 0x1c1e24); break; }
      }
    } else if (sp.sertanejo) {
      for (let y = 7; y <= W - 8; y += 2) v.box(frontX, y, z0 + 2, frontX + 1, y + 1, hood, 0x3b404c);
      for (const y of [2, W - 3]) v.set(L - 5, y, hood, AMBER, 2);
    } else if (sp.bugre) {
      v.box(0, Math.floor(cy) - 3, 5, 2, Math.floor(cy) - 1, 6, CHR);
      v.box(0, Math.ceil(cy) + 2, 5, 2, Math.ceil(cy) + 4, 6, CHR);
    } else if (sp.onca) {
      for (const y of [1, W - 2]) v.box(14, y, 4, 17, y + 1, 7, 0x161820);
    }

    const handleX = sp.cab0 ? sp.cab0 * 2 + 6 : Math.round(L * 0.44);
    if (!sp.bugre && handleX > 4 && handleX < L - 6) {
      for (const y of [0, W - 1]) {
        if (v.get(handleX, y, hood - 1)) v.box(handleX, y, hood - 1, handleX + 2, y + 1, hood, sp.bumper === 0xd9dee5 ? CHR : 0x1a1c22);
      }
    }
    if (sp.bumper === 0xd9dee5) {
      for (const y of [4, W - 5]) {
        v.box(L - 1, y, z0, L, y + 1, z0 + 2, CHR);
        v.box(0, y, z0, 1, y + 1, z0 + 2, CHR);
      }
    }
    return v;
  }

  // 4. HD Customizations (stripes + stickers 1..6 + NEW 7 Bull Skull, 8 Ipe, 9 Jaguar)
  function custVoxHD(v, sp, pt, cu) {
    const B = pt.body, L = v.sx, W = v.sy, cy = (W - 1) / 2;
    let top = 0;
    for (let z = v.sz - 1; z >= 0 && !top; z--) for (let x = 0; x < L && !top; x++) if (v.get(x, Math.round(cy), z)) top = z;
    const acc = pt.acc === B ? (B > 0x888888 ? 0x1d1d24 : 0xf2f0ea) : pt.acc;

    if (cu.stripe === 'none') v.paint((x, y, z, c) => c === pt.acc && pt.acc !== B && z > 3 ? B : null);
    else if (cu.stripe === 'center') v.paint((x, y, z, c, t) => (c === B && t && Math.abs(y - cy) < 2.6) ? acc : null);
    else if (cu.stripe === 'twin') v.paint((x, y, z, c, t) => (c === B && t && Math.abs(y - cy) > 1.7 && Math.abs(y - cy) < 5.0) ? acc : null);
    else if (cu.stripe === 'side') v.paint((x, y, z, c, t, s) => (c === B && s && !t && z >= 6 && z <= 7) ? acc : null);
    else if (cu.stripe === 'champ') v.paint((x, y, z, c, t) => {
      if (!t || (c !== B && c !== pt.acc)) return null;
      const d = Math.abs(y - cy);
      return d < 1.3 ? 0xd8f4ff : d < 3.7 ? 0x52c8e8 : null;
    });

    let rx0 = L, rx1 = -1;
    for (let x = 0; x < L; x++) if (v.get(x, Math.round(cy), top) || v.get(x, Math.round(cy), top - 1)) { rx0 = Math.min(rx0, x); rx1 = Math.max(rx1, x); }
    const rcx = (rx0 + rx1) / 2;
    const isRoof = (z) => z >= top - 1;

    if (cu.sticker === 1) {
      v.paint((x, y, z, c, t) => {
        if (!t || !isRoof(z)) return null;
        const dx = x - rcx, dy = y - cy, d = Math.hypot(dx, dy);
        if (d > 5.4) return null;
        if (d > 4.6) return 0x181a22;
        const isNum = (dx >= 1.5 && dx <= 3.0 && Math.abs(dy) <= 2.4) || (Math.abs(dy + dx * 0.55) < 0.95 && dx >= -2.8 && dx <= 2.5);
        return isNum ? 0x181a22 : 0xf7f4ea;
      });
    }
    if (cu.sticker === 2) {
      v.paint((x, y, z, c, t) => {
        if (!t || !isRoof(z)) return null;
        const dx = x - rcx, dy = y - cy;
        if (Math.abs(dx) > 6.8 || Math.abs(dy) > 5.0) return null;
        const r = Math.hypot(dx, dy);
        if (r < 2.4) return Math.abs(dx + dy * 0.25) < 0.55 ? 0xf7f4ea : 0x244ba0;
        const diam = Math.abs(dx) / 6.2 + Math.abs(dy) / 4.4;
        return diam < 0.95 ? 0xf2d230 : 0x1f9a4a;
      });
    }
    if (cu.sticker === 3) {
      v.paint((x, y, z, c, t) => {
        if (!t || c !== B || isRoof(z)) return null;
        if (x < L * 0.58) return null;
        const f = (L - x) / (L * 0.42);
        const e = Math.abs(y - cy) / (W / 2);
        const wave = 0.14 * Math.sin(x * 1.15) + 0.08 * Math.cos(y * 1.3);
        if (e > 0.22 + 0.58 * f + wave) return null;
        return f > 0.62 ? 0xfff08a : f > 0.36 ? 0xffa824 : 0xd8321e;
      });
    }
    if (cu.sticker === 4) {
      v.paint((x, y, z, c, t) => {
        if (!t || (c !== B && c !== pt.acc)) return null;
        if (isRoof(z) && Math.hypot(x - rcx, y - cy) < 3.1) return Math.abs((x - rcx) + (y - cy) * 0.25) < 0.55 ? 0xf7f4ea : 0x244ba0;
        const d = Math.abs(y - cy);
        return d < 1.5 ? 0xf2d230 : d < 3.8 ? 0x1f9a4a : null;
      });
    }
    if (cu.sticker === 5) {
      v.paint((x, y, z, c, t) => {
        if (!t || !isRoof(z)) return null;
        const dx = x - rcx, dy = y - cy, r = Math.hypot(dx, dy);
        if (r > 6.4) return null;
        const a = Math.atan2(dy, dx), sr = 2.6 + 3.6 * Math.pow(Math.abs(Math.cos(a * 2.5)), 3);
        return r < sr ? (r < 2.0 ? 0xfff5b8 : 0xffc21e) : (r < 6.4 ? 0x15171c : null);
      });
    }
    if (cu.sticker === 6) {
      v.paint((x, y, z, c, t) => {
        if (!t || (c !== B && c !== pt.acc)) return null;
        const dx = x - rcx, dy = y - cy;
        if (Math.abs(dx) > 11) return null;
        const zig = dx > 2 ? -2.2 + (dx - 2) * 0.45 : dx < -2 ? 2.2 + (dx + 2) * 0.45 : -dx * 1.1;
        const d = Math.abs(dy - zig);
        if (d < 1.4) return 0xffe04a;
        if (d < 2.4) return 0x181a22;
        return null;
      });
    }
    // 7: Caveira de Boi (Bull Skull)
    if (cu.sticker === 7) {
      v.paint((x, y, z, c, t) => {
        if (!t || !isRoof(z) || (c !== B && c !== pt.acc)) return null;
        const dx = x - rcx;
        const ay = Math.abs(y - cy);
        const hornY = ay - 3.0;
        if (hornY >= 0 && ay <= 8.5) {
          const hornX = -3.4 + hornY * hornY * 0.14;
          const hDist = Math.abs(dx - hornX);
          const thick = 1.45 - hornY * 0.14;
          if (hDist < thick) return ay > 6.6 ? 0x7e6b54 : (dx < hornX ? 0xd2c8b0 : 0xf4efe2);
          if (hDist < thick + 0.85) return 0x181920;
        }
        const maxY = dx < -1.5 ? 3.8 : clamp(3.8 - (dx + 1.5) * 0.32, 1.5, 3.8);
        if (dx >= -4.8 && dx <= 5.2 && ay <= maxY + 0.85) {
          if (ay > maxY || dx < -4.1 || dx > 4.5) return 0x181920;
          if (dx >= -1.6 && dx <= 0.4 && ay >= 1.2 && ay <= 2.6) return 0x181920;
          if (dx >= 2.2 && dx <= 3.7 && ay <= 0.9) return 0x181920;
          if (dx >= -3.6 && dx <= -1.8 && ay < 0.55) return 0xb8ae96;
          return ay > maxY - 0.9 ? 0xd8d0bc : 0xf4efe2;
        }
        return null;
      });
    }
    // 8: Ipê Amarelo (Golden Ipê Tree Emblem)
    if (cu.sticker === 8) {
      v.paint((x, y, z, c, t) => {
        if (!t || !isRoof(z) || (c !== B && c !== pt.acc)) return null;
        const dx = x - rcx;
        const dy = y - cy, ay = Math.abs(dy);
        const br = Math.hypot(dx, dy);
        if (br > 6.6) return null;
        if (br > 5.8) return 0x181a22;
        if (dx < 0.8 && dx > -5.2) {
          const trunkW = dx < -2.2 ? 1.15 : 0.75;
          if (ay < trunkW) return 0x523624;
          if (dx > -1.8 && Math.abs(ay - (dx + 2.0) * 0.85) < 0.75) return 0x523624;
        }
        const c1 = Math.hypot(dx - 2.2, dy) < 3.2;
        const c2 = Math.hypot(dx - 0.6, dy - 2.6) < 2.5;
        const c3 = Math.hypot(dx - 0.6, dy + 2.6) < 2.5;
        if (c1 || c2 || c3) {
          const h = hashf(x * 3, y * 5, 88);
          return h < 0.28 ? 0xfff29c : h < 0.74 ? 0xffd22e : 0xe89618;
        }
        return 0x1f3626;
      });
    }
    // 9: Onça (Stylized Jaguar Head)
    if (cu.sticker === 9) {
      v.paint((x, y, z, c, t) => {
        if (!t || !isRoof(z) || (c !== B && c !== pt.acc)) return null;
        const dx = x - rcx;
        const dy = y - cy, ay = Math.abs(dy);
        const ear = Math.hypot(dx + 4.0, ay - 3.6) < 1.9;
        const headR = Math.hypot(dx * 0.95, dy * 0.88);
        const inHead = headR < 5.0 || (dx > 1.5 && dx < 5.4 && ay < 2.6);
        if (!ear && !inHead) {
          if (headR < 5.8 || Math.hypot(dx + 4.0, ay - 3.6) < 2.5) return 0x18171c;
          return null;
        }
        if (ear) return Math.hypot(dx + 4.0, ay - 3.6) < 0.9 ? 0x221d1a : 0xe09424;
        if (dx >= -1.2 && dx <= 0.3 && ay >= 1.5 && ay <= 3.1) {
          return (ay >= 2.0 && ay <= 2.6 && dx >= -0.8 && dx <= -0.1) ? 0x8cff5a : 0x16161c;
        }
        if (dx >= 2.6 && dx <= 3.9 && ay <= 1.2) return 0x1c181a;
        if (dx >= 2.2 && dx <= 4.7 && ay <= 2.4) return 0xf2ead6;
        if (((dx < -1.6 && (ay < 0.9 || (ay > 2.2 && ay < 3.4))) || (dx > 0.6 && dx < 2.0 && ay > 3.2)) && (((x + y) & 1) === 0)) {
          return 0x241d18;
        }
        return dx < -0.5 ? 0xe69c28 : 0xf4bc42;
      });
    }

    if (cu.food && sp.id === 'kombosa') {
      const rcxI = Math.round(rcx), cyI = Math.round(cy);
      for (let x = rcxI - 8; x <= rcxI + 8; x++) {
        for (let z = top + 1; z <= top + 6; z++) {
          v.set(x, cyI, z, (z >= top + 3 && z <= top + 4) ? ((x >> 1) % 2 ? 0xd8321e : 0xf7f4ea) : 0xf2d230);
          v.set(x, cyI + 1, z, (z >= top + 3 && z <= top + 4) ? ((x >> 1) % 2 ? 0xd8321e : 0xf7f4ea) : 0xf2d230);
        }
      }
      v.paint((x, y, z, c, t, s) => (s && !t && y === 0 && z >= top - 7 && z <= top - 4 && x > 6 && x < L - 8) ? ((x >> 2) % 2 ? 0xd8321e : 0xf7f4ea) : null);
    }
    return v;
  }

  // 5. Fixed & enhanced 2x Polish (uses v.get() && v.col() properly)
  function polishCarVoxHD(v, sp, pt) {
    const L = v.sx, W = v.sy, cy = (W - 1) / 2, B = pt.body, A = pt.acc;
    const lift2 = ((sp && sp.lift) || 0) * 2, z0 = 2 + lift2;
    const hood = ((sp && sp.hood != null) ? sp.hood * 2 : 8) + lift2;

    for (let z = z0; z <= hood + 2; z++) {
      for (let y = 1; y <= W - 2; y++) {
        if (v.get(L - 1, y, z) && v.col(L - 1, y, z) === B) {
          const adj = (v.get(L - 1, y - 1, z) && v.col(L - 1, y - 1, z) === HEAD) ||
                      (v.get(L - 1, y + 1, z) && v.col(L - 1, y + 1, z) === HEAD) ||
                      (v.get(L - 1, y, z - 1) && v.col(L - 1, y, z - 1) === HEAD) ||
                      (v.get(L - 1, y, z + 1) && v.col(L - 1, y, z + 1) === HEAD);
          if (adj) v.set(L - 1, y, z, shadeCol(B, 0.7));
        }
        if (v.get(0, y, z) && v.col(0, y, z) === B) {
          const adj = (v.get(0, y - 1, z) && v.col(0, y - 1, z) === TAIL) ||
                      (v.get(0, y + 1, z) && v.col(0, y + 1, z) === TAIL) ||
                      (v.get(0, y, z - 1) && v.col(0, y, z - 1) === TAIL) ||
                      (v.get(0, y, z + 1) && v.col(0, y, z + 1) === TAIL);
          if (adj) v.set(0, y, z, shadeCol(B, 0.7));
        }
      }
    }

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
    const seamF = sp && sp.wf != null ? sp.wf * 2 - 4 : Math.round(L * 0.68);
    const seamR = sp && sp.wr != null ? sp.wr * 2 + 10 : Math.round(L * 0.30);
    const specY = Math.max(3, Math.floor(cy) - 4);

    v.paint((x, y, z, c, top, side) => {
      if (c === GLF) {
        const d = (x + y + z) % 8;
        if (d === 1 && y > 3 && y < W - 4) return 0xa4c9ef;
        if (d === 2 && y > 3 && y < W - 4) return 0x6b90ba;
        return null;
      }
      if (c === 0x27364f) return GL;
      if (c !== B && c !== A) return null;
      if (c === B) {
        if (side && !top && z > z0 + 1 && z <= hood && (x === seamF || x === seamR)) return shadeCol(B, 0.85);
        if (top && !sp.kombi && !sp.bugre && z <= hood && x === seamF && y >= 4 && y <= W - 5) return shadeCol(B, 0.85);
      }
      if (top && (y === specY || y === specY + 1) && x > 4 && x < L - 6 && (z >= hood || z >= zMax - 1)) {
        return shadeCol(c, y === specY ? 1.18 : 1.09);
      }
      const t = (z - zMin) / zSpan;
      if (t < 0.25) return shadeCol(c, 0.88);
      if (t < 0.45) return shadeCol(c, 0.95);
      if (top && t > 0.62) return shadeCol(c, 1.08);
      return null;
    });
    return v;
  }

  // 6. HD Upgrades (2x space)
  function applyUpgradesVoxHD(v, sp, up) {
    if (!up || (!up.e && !up.t && !up.s)) return v;
    const L = v.sx, W = v.sy, cy = (W - 1) / 2;
    let top = 0;
    for (let z = v.sz - 1; z >= 0 && !top; z--) for (let x = 0; x < L && !top; x++) if (v.get(x, Math.round(cy), z)) top = z;
    const z0 = 2 + (sp.lift || 0) * 2;
    if (up.e >= 2) {
      v.box(0, 4, z0, 2, 6, z0 + 2, CHR);
      v.box(0, W - 6, z0, 2, W - 4, z0 + 2, CHR);
    }
    if (up.e >= 3 && top + 2 < v.sz) {
      let lx = Math.round(L * 0.6);
      for (let x = L - 4; x > 4; x--) if (v.get(x, Math.round(cy), top)) { lx = x; break; }
      const ys = [Math.round(cy - 6), Math.round(cy - 2), Math.round(cy + 2), Math.round(cy + 6)];
      for (const y of ys) {
        if (y < 3 || y > W - 4) continue;
        v.box(lx - 1, y - 1, top + 1, lx + 1, y + 1, top + 3, 0x1c1e26);
        v.box(lx, y - 1, top + 1, lx + 1, y + 1, top + 3, 0xfffbe0, 2);
      }
    }
    if (up.t >= 2) {
      const flC = up.t >= 3 ? 0xd9372e : 0x25252d;
      for (const wx of [sp.wr * 2, sp.wf * 2]) if (wx > 2) for (const y of [0, W - 2]) {
        v.box(wx - 2, y, 0, wx, y + 2, 4, flC);
      }
    }
    if (up.s >= 2 && top + 2 < v.sz && !sp.kombi && sp.spoiler !== 'ladder') {
      const barC = up.s >= 3 ? 0xf2c230 : 0xd9372e;
      let rx = Math.round(L * 0.42);
      for (let x = 4; x < L - 4; x++) if (v.get(x, Math.round(cy), top)) { rx = x + 2; break; }
      v.box(rx, 4, top + 1, rx + 2, W - 4, top + 3, barC);
    }
    return v;
  }

  // 7. HD Damage (2x space)
  function damageVoxHD(v, lvl, seed, sp) {
    const L = v.sx, W = v.sy;
    const GLS = { 0x3b5578: 1, 0x27364f: 1, 0x1e2c44: 1, 0x6b90ba: 1, 0xa4c9ef: 1 };
    const LAMP = { 0xfff2b0: 1, 0xfff4c2: 1, 0xffe07d: 1, 0xfffbe0: 1 };
    const lift2 = ((sp && sp.lift) || 0) * 2, z0 = 2 + lift2;
    const hood = ((sp && sp.hood != null) ? sp.hood * 2 : 10) + lift2;
    const bite = (x0, x1, yA, yB, zMax) => {
      const zm = Math.min(zMax, hood + 1);
      for (let z = z0; z <= zm; z++) for (let y = yA; y <= yB; y++) for (let x = x0; x <= x1; x++) {
        if (v.get(x, y, z) && hashf(x, y, seed + z) < 0.72) v.del(x, y, z);
      }
    };
    const fl = hashf(seed, 1, 3) < 0.5;
    if (lvl >= 1) bite(L - 2 - lvl * 2, L - 1, fl ? 0 : W - 2 - lvl * 2, fl ? lvl * 2 + 1 : W - 1, hood);
    if (lvl >= 2) bite(0, lvl * 2 - 1, fl ? W - lvl * 2 : 0, fl ? W - 1 : lvl * 2 - 1, hood);
    if (lvl >= 3) bite(L - 6, L - 1, fl ? W - 6 : 0, fl ? W - 1 : 5, hood - 1);
    for (let i = 0; i < v.c.length; i++) {
      if (!v.f[i]) continue;
      const x = i % L, y = Math.floor(i / L) % W, z = Math.floor(i / (L * W)), c = v.c[i], h = hashf(x * 3 + z, y * 5, seed);
      if (LAMP[c] && (lvl >= 2 || (fl ? y < W / 2 : y >= W / 2)) && x > L / 2) { v.c[i] = 0x3a3a42; v.f[i] = 1; }
      else if (GLS[c] && h < 0.14 * lvl) v.c[i] = h < 0.05 * lvl ? 0xe2ebf4 : 0x8ea4bd;
      else if (v.f[i] === 1 && h < 0.045 * lvl && z > 1) v.c[i] = shadeCol(c, 0.62);
      else if (v.f[i] === 1 && h > 1 - 0.035 * lvl && z > 1) v.c[i] = 0x8a8f98;
    }
    return v;
  }

  // 8. Override carModel & policeCarModel with HD 2x versions (RAM-capped cache: 24 models, never evicting active cars)
  const _origBuild = buildCarVox;
  function activeCarModels() {
    const used = new Set();
    if (typeof G !== 'undefined' && G) {
      if (G.run && G.run.car && G.run.car.model) used.add(G.run.car.model);
      if (G.ghost && G.ghost.model) used.add(G.ghost.model);
      if (G.ghostBot && G.ghostBot.run && G.ghostBot.run.car && G.ghostBot.run.car.model) used.add(G.ghostBot.run.car.model);
      if (G.extra) for (let i = 0; i < G.extra.length; i++) if (G.extra[i] && G.extra[i].model) used.add(G.extra[i].model);
    }
    if (typeof FF !== 'undefined' && FF) {
      if (FF.traffic) for (let i = 0; i < FF.traffic.length; i++) if (FF.traffic[i] && FF.traffic[i].r && FF.traffic[i].r.car && FF.traffic[i].r.car.model) used.add(FF.traffic[i].r.car.model);
      if (FF.rc && FF.rc.run && FF.rc.run.car && FF.rc.run.car.model) used.add(FF.rc.run.car.model);
      if (FF.next && FF.next.model) used.add(FF.next.model);
    }
    return used;
  }
  window.carModel = function carModelHD(id, paintIdx, dmg, cu, up) {
    if (!CAR_BY_ID[id]) id = OLD_CAR[id] || 'besouro';
    const sp = CAR_BY_ID[id];
    paintIdx = (((paintIdx | 0) % sp.paints.length) + sp.paints.length) % sp.paints.length;
    dmg = dmg || 0;
    if (!up && cu && typeof upOf === 'function') up = upOf(id);
    const rim = cu ? (cu.rim | 0) : 0;
    const cuk = cu ? [cu.stripe || 'auto', cu.sticker || 0, cu.food || 0, rim].join('.') : '';
    const upk = up && (up.e || up.t || up.s) ? (up.e | 0) + '.' + (up.t | 0) + '.' + (up.s | 0) : '';
    const key = 'hd:' + id + ':' + paintIdx + (dmg ? ':d' + dmg : '') + (cuk && cuk !== 'auto.0.0.0' ? ':c' + cuk : '') + (upk ? ':u' + upk : '');
    if (!_carModelCache[key]) {
      const keys = Object.keys(_carModelCache);
      if (keys.length >= 24) {
        const used = activeCarModels();
        for (let i = 0; i < keys.length && Object.keys(_carModelCache).length >= 24; i++) {
          const old = keys[i], mOld = _carModelCache[old];
          if (used.has(mOld)) continue;
          if (typeof disposeModel === 'function') disposeModel(mOld);
          delete _carModelCache[old];
        }
      }
      const pt = sp.paints[paintIdx];
      let vx = upscaleCar2x(_origBuild(sp, pt, { rim }), sp);
      vx = sculptCarHD(vx, sp, pt, { rim });
      if (cu && ((cu.stripe && cu.stripe !== 'auto') || cu.sticker || cu.food)) vx = custVoxHD(vx, sp, pt, cu);
      vx = polishCarVoxHD(vx, sp, pt);
      if (upk) vx = applyUpgradesVoxHD(vx, sp, up);
      if (dmg) vx = damageVoxHD(vx, dmg, (id.length * 31 + paintIdx * 7) | 0, sp);
      const m = vx.toModel({ noGround: true });
      m.name = key;
      m.live = true;
      m.hd = true;
      m.trackScale = 0.5;
      _carModelCache[key] = m;
    }
    return _carModelCache[key];
  };

  let _policeHD = null;
  window.policeCarModel = function policeCarModelHD() {
    if (_policeHD) return _policeHD;
    const sp = CAR_BY_ID.opalao || CARS[0];
    const pt = { body: 0x181b22, acc: 0xf4f6f9, style: 'none' };
    let v = upscaleCar2x(_origBuild(sp, pt, { rim: 0 }), sp);
    v = sculptCarHD(v, sp, pt, { rim: 0 });
    const L = v.sx, W = v.sy, cy = Math.floor(W / 2);
    let top = 0;
    for (let z = v.sz - 1; z >= 0 && !top; z--) for (let x = 0; x < L && !top; x++) if (v.get(x, cy, z)) top = z;
    v.paint((x, y, z, c) => (c === 0x181b22 && ((x >= Math.floor(L * 0.28) && x <= Math.floor(L * 0.68) && z >= 4) || z >= top - 2)) ? 0xf4f6f9 : null);
    v = polishCarVoxHD(v, sp, pt);
    const lx = Math.floor(L * 0.47), lz = Math.min(v.sz - 2, top + 1);
    for (let y = Math.max(4, cy - 6); y <= Math.min(W - 5, cy + 6); y++) {
      const col = y < cy - 1 ? 0xff2828 : y > cy + 1 ? 0x2468ff : 0xf4f6f9;
      v.box(lx, y, lz, lx + 3, y + 1, lz + 2, col, 2);
    }
    const m = v.toModel({ noGround: true });
    m.name = 'police_hd';
    m.hd = true;
    m.trackScale = 0.5;
    if (typeof bakeModel === 'function') bakeModel(m, 48, 0.5);
    _policeHD = m;
    return _policeHD;
  };
})();
