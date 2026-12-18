'use strict';
// model gallery for checking art: open with #gallery
function runGallery() {
  const names = Object.keys(MODEL_DEFS);
  const raw = location.hash.replace(/^#gallery/i, '');
  const tokens = raw.split(/[:,]/).map(s => s.trim()).filter(Boolean);
  let night = false;
  const filters = [];
  for (const t of tokens) { if (t.toLowerCase() === 'night') night = true; else filters.push(t); }
  const list = names.filter(n => !filters.length || filters.some(p => n.startsWith(p)));
  const st = document.getElementById('stage');
  if (st) st.style.cssText = 'position:static;overflow:auto;height:100vh;touch-action:auto';
  const cv = document.getElementById('game');
  cv.style.cssText = 'position:static;transform:none;width:auto;height:auto;display:block';
  const cell = 76, cols = 12;
  const items = [];
  if (!filters.length || filters.some(p => p === 'car' || p.startsWith('car'))) {
    CARS.forEach((c) => c.paints.forEach((p, pi) => items.push({ car: [c.id, pi], name: c.id + pi })));
  }
  list.forEach(n => { const m = getModel(n, night); bakeModel(m, m.Nang); items.push({ m, name: n }); });
  if (!items.length) {
    cv.width = 480; cv.height = 120;
    const c2 = cv.getContext('2d');
    c2.fillStyle = '#5a9a48'; c2.fillRect(0, 0, cv.width, cv.height);
    c2.fillStyle = '#000'; c2.font = '14px monospace';
    c2.fillText('No gallery items matched: ' + filters.join(', '), 16, 64, cv.width - 32);
    window.__ready = true;
    return;
  }
  const rows = Math.ceil(items.length / cols);
  const offW = cols * cell, offH = rows * (cell + 8) * 2;
  const Z = offH * 2 <= 4096 ? 2 : Math.max(0.5, Math.min(1, 4096 / offH));
  const off = makeCanvas(offW, offH);
  const ctx = off.getContext('2d'); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#5a9a48'; ctx.fillRect(0, 0, off.width, off.height);
  ctx.font = '7px monospace';
  items.forEach((it, i) => {
    for (let pass = 0; pass < 2; pass++) {
      const x = (i % cols) * cell + cell / 2, y = (Math.floor(i / cols) * 2 + pass) * (cell + 8) + cell - 8;
      const ang = pass ? 2.2 : 0.5;
      ctx.globalAlpha = 0.3;
      const car = it.car ? carModel(it.car[0], it.car[1]) : null, sc = car && car.hd ? 0.5 : 1; // fetched per draw: the car cache keeps only 16 models
      if (car) drawStackShadowLive(ctx, car, x, y, ang, 0, sc); else drawBakedShadow(ctx, it.m, x, y, ang);
      ctx.globalAlpha = 1;
      if (car) drawStackLive(ctx, car, x, y, ang, { scale: sc, spread: sc }); else drawBaked(ctx, it.m, x, y, ang);
      ctx.fillStyle = '#000'; if (!pass) ctx.fillText(it.name, x - cell / 2 + 2, y + 14, cell - 4);
    }
  });
  cv.width = Math.round(off.width * Z); cv.height = Math.round(off.height * Z);
  if (Z < 2) { cv.style.width = (offW * 2) + 'px'; cv.style.height = (offH * 2) + 'px'; }
  const c2 = cv.getContext('2d'); c2.imageSmoothingEnabled = false; c2.drawImage(off, 0, 0, cv.width, cv.height);
  off.width = 0; off.height = 0;
  window.__ready = true;
}
if (location.hash.startsWith('#gallery')) runGallery();
addEventListener('hashchange', () => { if (location.hash.startsWith('#gallery')) runGallery(); });
