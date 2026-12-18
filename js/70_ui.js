'use strict';
// ---------- menus, HUD, input ----------
// painted backdrops (assets/bg/): one per country on the loading screen, and the workshop behind the Garage car
const LOAD_BG = { fi: 'fi', it: 'it', ke: 'ke', se: 'se', wa: 'wa', ma: 'ma', jp: 'jp', br: 'br-vila' };
const LOAD_BG_STAGE = { bra1: 'br-fazenda', bra2: 'br-garoa', bra4: 'br-serra', br0: 'br-vale', br0s: 'br-vale', br0n: 'br-vale' };
function loadBgOf(st) { return (st && (LOAD_BG_STAGE[st.id] || LOAD_BG[st.country && st.country.id])) || 'br-vila'; }
const LOAD_SHADE = 'linear-gradient(180deg,rgba(17,19,26,.15) 0%,rgba(17,19,26,.35) 40%,rgba(17,19,26,.92) 72%,#11131a 100%)';
// the single-file build (artifact) carries the pictures in window.ASSET_DATA; the app and the dev server load the files
function assetUrl(p) { return (window.ASSET_DATA && window.ASSET_DATA[p]) || p; }
function setLoadBg(key) { const el = document.getElementById('loading'); if (el) el.style.backgroundImage = LOAD_SHADE + ",url('" + assetUrl('assets/bg/' + key + '.webp') + "')"; } // inline, so the path is relative to index.html
const GARAGE_BG = new Image(); let garageBgOk = false;
GARAGE_BG.onload = () => { garageBgOk = true; }; GARAGE_BG.src = assetUrl('assets/bg/garagem.webp');
// optional 2D art listed in ART_MANIFEST (js/15_asset_manifest.js): nothing is requested when the list is empty
const _artImgs = {};
function artPath(group, key) {
  const man = typeof window !== 'undefined' && window.ART_MANIFEST && window.ART_MANIFEST[group];
  if (!man || !man[key]) return '';
  const sub = group === 'cars' ? 'assets/art/cars/' : 'assets/art/';
  return assetUrl(sub + man[key]);
}
function artImg(url) {
  if (!url) return null;
  if (!_artImgs[url]) { const im = new Image(); im.src = url; _artImgs[url] = im; }
  const im = _artImgs[url];
  return (im.complete && im.naturalWidth > 0) ? im : null;
}
const UI = (() => {
  const $ = (id) => document.getElementById(id);
  const U = {};
  let screen = '', touchMode = false, results = null, savedResults = null, curCountry = 0, garageIdx = 0, garageFrom = 'title', settingsFrom = 'title', helpFrom = 'title', ang = 0;
  let noteIdx = 0, saidTo = -1, voiced = -1, noteKey = '', countT = 0, toastT = 0, deltaT = 0, surfT = 0, lastSurf = -1, mapBase = null, mapT = 0, lastStage = null, confirmReset = false, histPushed = false;
  const keys = {};
  function ctlFix(s) { if (s.ctl !== 'sides' && s.ctl !== 'tilt') { if (s.stab == null) s.stab = 3; s.ctl = 'sides'; } if (s.stab == null) s.stab = 3; if (!s.profV) { s.profV = 1; s.stab = s.stab === 0 ? 0 : 3; } if (s.stab === 1) s.stab = 2; if (s.cassist == null) s.cassist = ({ 3: 2, 2: 1, 0: 0 })[s.stab]; if (s.pace == null) s.pace = 1; return s.ctl; }
  const an = { tilt: 0, tiltRaw: 0, tiltZero: 0, tiltSeen: false, tiltOn: false }; // analog steering from the touch slider or the phone's tilt
  let stuckT = 0, wakeLock = null, wantWake = false, holdN = 0; const holdIds = {};
  const steerMode = () => set().ctl === 'tilt' ? 'tilt' : 'none'; // two schemes: sides of the screen, or tilt the phone
  const set = () => Save.d.set;
  const fmtCr = (n) => Math.round(n).toLocaleString(LANG === 'pt' ? 'pt-BR' : 'en-GB');
  const fmt1 = (n) => n.toFixed(1).replace('.', LANG === 'pt' ? ',' : '.');
  const ordEn = (n) => { const v = n % 100; return n + (v >= 11 && v <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] || 'th')); };
  const esc = (s) => typeof escHtml === 'function' ? escHtml(s) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const clearTouch = () => { for (const k in holdIds) delete holdIds[k]; holdN = 0; const ed = $('t-edges'); if (ed) ed.classList.remove('l', 'r', 'b'); };
  const clearDust = () => { const dv = $('h-dust'); if (dv) dv.style.opacity = '0'; };
  const ICON_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 6 12l9 8" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
  const ICON_FWD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l9 8-9 8" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
  const flagBand = (id) => { const f = FLAGS[id]; let cols = f[0].slice(); if (f[2] != null && cols.length < 3) cols = cols.length === 1 ? [cols[0], f[2], cols[0]] : [cols[0], f[2], cols[1]]; return cols.map(c => '<i style="background:' + cssCol(c) + '"></i>').join(''); };
  const medalDot = (m) => {
    const p = m ? artPath('medals', m) : '';
    if (p) return '<img class="medal-img" src="' + p + '" alt="" aria-hidden="true">';
    return '<span class="medal m' + (m || 0) + '"></span>';
  };
  const artBgStyle = (key, grad) => { const p = artPath('bg', key); return p ? ' style="background-image:' + grad + ",url('" + p + "')" + ';background-size:cover;background-position:center"' : ''; };
  const SEV_COL = ['', '#ff5a5a', '#ff8a3c', '#ffd23f', '#b7e04a', '#5fd98a', '#8fe0e0'];
  const TOD_NAME = { day: 'Day', sunset: 'Sunset', dusk: 'Dusk', night: 'Night' }, WX_NAME = { clear: 'Clear', rain: 'Rain', snow: 'Snowfall', fog: 'Fog', sand: 'Sandstorm', petals: 'Blossom' };
  const kmOf = (len) => (len / 7.5 / 1000);

  // ----- stage mini maps -----
  const _mini = {};
  function miniOf(stage) {
    if (_mini[stage.id]) return _mini[stage.id];
    const tr = buildTrack(stage.script, stage.country.surf, stage.country.width, stage.trackOpt), pts = [];
    for (let i = tr.startI; i <= tr.finishI; i += 4) pts.push(tr.x[i], tr.y[i]);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]); }
    return _mini[stage.id] = { pts, x0, y0, x1, y1, len: tr.length, notes: tr.notes.length };
  }
  function drawMini(cv, stage, pad, lw) {
    const m = miniOf(stage), c = cv.getContext('2d'), W = cv.width, H = cv.height;
    c.clearRect(0, 0, W, H);
    const sc = Math.min((W - pad * 2) / (m.x1 - m.x0 || 1), (H - pad * 2) / (m.y1 - m.y0 || 1));
    const ox = (W - (m.x1 - m.x0) * sc) / 2, oy = (H - (m.y1 - m.y0) * sc) / 2;
    c.lineJoin = c.lineCap = 'round';
    for (const [col, w] of [['rgba(0,0,0,.6)', lw + 3], ['#f3f0e6', lw]]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath();
      for (let i = 0; i < m.pts.length; i += 2) { const x = ox + (m.pts[i] - m.x0) * sc, y = oy + (m.pts[i + 1] - m.y0) * sc; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
      c.stroke();
    }
    const dot = (i, col) => { c.fillStyle = col; c.beginPath(); c.arc(ox + (m.pts[i] - m.x0) * sc, oy + (m.pts[i + 1] - m.y0) * sc, lw * 1.5, 0, TAU); c.fill(); };
    dot(0, '#46d98a'); dot(m.pts.length - 2, '#ff5a5a');
    return { sc, ox, oy, m };
  }
  function drawTelemetry(cv, st, o) {
    if (!cv || !st) return;
    const m = miniOf(st), c = cv.getContext('2d'), W = cv.width, H = cv.height, pad = 10;
    c.clearRect(0, 0, W, H);
    const sc = Math.min((W - pad * 2) / (m.x1 - m.x0 || 1), (H - pad * 2) / (m.y1 - m.y0 || 1));
    const ox = (W - (m.x1 - m.x0) * sc) / 2, oy = (H - (m.y1 - m.y0) * sc) / 2;
    c.lineJoin = c.lineCap = 'round';
    // subtle base track underneath
    c.strokeStyle = 'rgba(21,23,28,0.16)'; c.lineWidth = 4; c.beginPath();
    for (let i = 0; i < m.pts.length; i += 2) { const x = ox + (m.pts[i] - m.x0) * sc, y = oy + (m.pts[i + 1] - m.y0) * sc; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
    c.stroke();
    // coloured telemetry segments
    if (o && o.rec && o.tel && o.tel.length > 1) {
      const COL = ['#34c77b', '#ff9a2e', '#ff4a3a', '#8b93a6'];
      c.lineWidth = 3.2;
      const n = Math.min(o.tel.length, Math.floor(o.rec.length / 3));
      for (let i = 1; i < n; i++) {
        const x0 = ox + (o.rec[(i - 1) * 3] / 2 - m.x0) * sc, y0 = oy + (o.rec[(i - 1) * 3 + 1] / 2 - m.y0) * sc;
        const x1 = ox + (o.rec[i * 3] / 2 - m.x0) * sc, y1 = oy + (o.rec[i * 3 + 1] / 2 - m.y0) * sc;
        if (Math.hypot(x1 - x0, y1 - y0) > 28) continue; // skip teleport across reset
        c.strokeStyle = COL[o.tel[i]] || COL[3];
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      }
    }
    const dot = (i, col) => { c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(ox + (m.pts[i] - m.x0) * sc, oy + (m.pts[i + 1] - m.y0) * sc, 4, 0, TAU); c.fill(); c.stroke(); };
    dot(0, '#34c77b'); dot(m.pts.length - 2, '#ff4a3a');
  }
  function drawCar(cv, id, paint, a) {
    const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, cv.width, cv.height);
    const m = carModel(id, paint, 0, custOf(id)), x = cv.width / 2, y = cv.height * 0.66;
    // HD cars (2x voxels) show at full size on big canvases and at half size on small ones
    const sc = m.hd ? (cv.width >= 140 ? 1 : 0.5) : 1;
    if (typeof drawContactShadow === 'function') drawContactShadow(c, m, x, y, a, 0, sc);
    c.globalAlpha = 0.3; drawStackShadowLive(c, m, x, y, a, 0, sc); c.globalAlpha = 1;
    drawStackLive(c, m, x, y, a, { scale: sc, spread: sc });
  }

  // ----- screens -----
  function show(name, arg) {
    const prevScreen = screen;
    const ui = $('ui');
    const prevScroll = (name === prevScreen && ui.querySelector('.scroll')) ? ui.querySelector('.scroll').scrollTop : 0;
    clearTouch();
    screen = name;
    if (!window.Capacitor && name !== 'title' && !histPushed) { try { history.pushState({ dl: 1 }, ''); histPushed = true; } catch (e) { /* no history */ } }
    $('hud').hidden = !(name === '' || name === 'pause');
    $('hud').inert = (name === 'pause');
    if (name !== '') clearDust();
    if (name === '') { ui.innerHTML = ''; return; }
    if (name === 'garage' && arg === 'res' && results) savedResults = results;
    if (G.W && !G.attract && G.state !== 'loading' && name !== 'pause' && name !== 'revive' && name !== 'results' && name !== 'endres' && !(name === 'settings' && (arg === 'pause' || (!arg && settingsFrom === 'pause')))) toAttract(name === 'garage' && (arg === 'res' || (!arg && garageFrom === 'res')));
    if (toastT > 0.05 && name !== prevScreen && name !== 'pause') toastT = 0.05;
    ui.innerHTML = SCREENS[name](arg);
    translateDom(ui);
    if (AFTER[name]) AFTER[name](arg);
    const first = ui.querySelector('.btn.go') || ui.querySelector('button');
    if (first && !touchMode && name !== prevScreen) first.focus({ preventScroll: true });
    if (prevScroll > 0) { const sc = ui.querySelector('.scroll'); if (sc) sc.scrollTop = prevScroll; }
    Audio2.music(name !== 'pause' && name !== '', 'menu');
  }
  const bar = (title, back, extra) => '<div class="bar"><button type="button" class="back" data-a="' + back + '" aria-label="Back">' + ICON_BACK + '</button><h2>' + esc(title) + '</h2>' + (extra || '<div class="credits num">' + fmtCr(Save.d.credits) + '<small>CR</small></div>') + '</div>';
  const boardRows = (rows, timeFmt) => '<table class="board"><tbody>' + rows.map(r => '<tr class="' + (r.you ? 'you' : '') + '"><td>' + r.pos + '</td><td>' + (r.flag ? '<span class="fl">' + flagBand(r.flag) + '</span>' : '<span class="fl"><i style="background:#15171c"></i></span>') + (r.you && typeof playerTag === 'function' ? '<span class="rtag">' + esc(playerTag()) + '</span>' : '') + esc(r.name) + '</td>' + timeFmt(r) + '</tr>').join('') + '</tbody></table>';
  const timeCells = (r) => '<td class="t">' + fmtTime(r.t) + '</td><td class="g">' + (r.gap > 0 ? '+' + r.gap.toFixed(2) : '') + '</td>';

  function nextGarageNudge() {
    const cr = Save.d.credits || 0;
    const unowned = CARS.filter(c => !isOwned(c.id)).sort((a, b) => a.price - b.price);
    const nextCar = unowned[0] || null;
    const canBuyCar = !!(nextCar && cr >= nextCar.price);
    const curId = Save.d.car, u = typeof upOf === 'function' ? upOf(curId) : { e: 3, t: 3, s: 3 };
    let upCost = Infinity;
    for (const k of ['e', 't', 's']) if ((u[k] || 0) < 3) upCost = Math.min(upCost, UP_COST[u[k] || 0]);
    const canBuyUp = Number.isFinite(upCost) && cr >= upCost;
    return { cr, nextCar, canBuyCar, canBuyUp, upCost: Number.isFinite(upCost) ? upCost : 0, hasNudge: canBuyCar || canBuyUp };
  }
  function nudgeCardHtml() {
    const pt = LANG === 'pt', n = nextGarageNudge(), cur = CAR_BY_ID[Save.d.car] || CARS[0];
    if (n.canBuyCar) {
      return '<button type="button" class="nudge ready" data-a="garage" data-v="res"><b>' + (pt ? 'Você já pode comprar o ' : 'You can now buy ') + esc(n.nextCar.name) + '!</b><span>' + (pt ? 'Ir para a Garagem →' : 'Go to Garage →') + '</span></button>';
    }
    let h = '';
    if (n.nextCar) {
      const rem = Math.max(0, n.nextCar.price - n.cr), pct = clamp(n.cr / Math.max(1, n.nextCar.price) * 100, 3, 100);
      h += '<div class="nudge"><div class="ntop"><span>' + (pt ? 'Faltam só ' + fmtCr(rem) + ' CR para o ' : 'Only ' + fmtCr(rem) + ' CR to ') + '<b>' + esc(n.nextCar.name) + '</b></span><em>' + Math.round(pct) + '%</em></div><div class="nbar"><i style="width:' + pct.toFixed(1) + '%"></i></div></div>';
    }
    if (n.canBuyUp) {
      h += '<button type="button" class="nudge ready sm" data-a="garage" data-v="res"><b>' + (pt ? 'Melhoria disponível para ' : 'Upgrade ready for ') + esc(cur.name) + '</b><span>' + fmtCr(n.upCost) + ' CR →</span></button>';
    }
    return h;
  }

  function dailyBannerHtml() {
    if (typeof dayKey !== 'function' || typeof dailySeedOf !== 'function') return '';
    const pt = LANG === 'pt', dk = dayKey(), rng = mulberry32(dailySeedOf(dk));
    const c = COUNTRIES[(rng() * COUNTRIES.length) | 0], car = CARS[(rng() * CARS.length) | 0];
    const dr = Save.d.dailyRun || {}, done = dr.lastDay === dk;
    const streak = (done || (typeof dailyPrevDayKey === 'function' && dr.lastDay === dailyPrevDayKey())) ? (dr.streak || 0) : 0;
    const badge = done ? (pt ? '✓ FEITO' : '✓ DONE') : (pt ? 'TEST-DRIVE →' : 'TEST-DRIVE →');
    return '<button type="button" class="dban' + (done ? ' done' : '') + '"' + artBgStyle('daily', 'linear-gradient(90deg,rgba(13,15,21,.82) 0%,rgba(13,15,21,.45) 100%)') + ' data-a="daily"><div><b>' + (pt ? '★ Desafio do Dia · ' : '★ Daily Challenge · ') + esc(c.name) + '</b><span>' + esc(car.name) + (streak ? ' · ' + streak + (pt ? 'd seguidos' : 'd streak') : '') + '</span></div><em>' + badge + '</em></button>';
  }

  const SCREENS = {
    title() {
      achCheck(false);
      const pt = LANG === 'pt', ns = nextStage(), mc = medalCount(), coreAll = STAGES.filter(s => !s.bonus), drove = coreAll.filter(s => Save.d.best[s.id]).length;
      const firstRun = (Save.d.stats.runs || 0) === 0;
      const infBest = Math.max((Save.d.inf && Save.d.inf.best) || 0, (Save.d.fuga && Save.d.fuga.best) || 0);
      const infSub = infBest ? (pt ? 'Estrada Sem Fim & Fuga · recorde ' : 'Endless & Chase · best ') + (infBest / 1000).toFixed(2).replace('.', pt ? ',' : '.') + ' km' : (pt ? 'Estrada Sem Fim e Modo Fuga' : 'Endless Road & Police Chase');
      const gDot = !firstRun && nextGarageNudge().hasNudge ? '<i class="gdot" aria-hidden="true"></i>' : '';
      return '<section class="screen clear" id="s-title"' + artBgStyle('title', 'linear-gradient(180deg,rgba(13,15,21,.28) 0%,rgba(13,15,21,.15) 38%,rgba(13,15,21,.88) 76%)') + '><div class="logo"><h1>Dustline</h1><div class="dust"><i></i><i></i><i></i><i></i><span class="plate">RALLY</span></div>' +
        '<p>Eight countries, twenty-four stages, nine Brazilian classics. Every tree, house and car is a stack of flat pixel slices.</p></div>' +
        '<div class="tmenu"><button type="button" class="btn go" data-a="drive" data-v="' + esc(ns.id) + '">' + (drove ? 'Continue' : 'Start rally') + '<small>' + (ns.bonus ? 'BONUS' : 'SS' + (ns.si + 1)) + ' ' + esc(ns.name) + ' · ' + esc(ns.country.name) + '</small></button>' +
        '<button type="button" class="btn endb" data-a="infpick">' + (pt ? 'Infinito' : 'Endless') + '<small>' + infSub + '</small></button>' +
        '<div class="row"><button type="button" class="btn sm" data-a="rallies">Rallies</button><button type="button" class="btn sm" data-a="garage">Garage' + gDot + '</button><button type="button" class="btn sm" data-a="free">Free roam</button><button type="button" class="btn sm" data-a="profile">Profile</button><button type="button" class="btn sm" data-a="settings">Settings</button></div>' + (firstRun ? '' : dailyBannerHtml() + dailyPanel()) +
        '<div class="tstat"><span><b>' + drove + '</b>/' + coreAll.length + ' stages</span><span><b>' + mc.n + '</b> medals</span><span><b>' + fmtCr(Save.d.credits) + '</b> credits</span>' + (Save.ok ? '' : '<span style="color:var(--bad)">' + (window.Capacitor ? 'Saves are blocked on this device' : 'This browser is blocking saves') + '</span>') + '<button type="button" class="langbtn" data-a="lang">' + (pt ? 'Idioma: Português' : 'Language: English') + '</button></div></div></section>';
    },
    infpick() {
      const pt = LANG === 'pt', hasRank = typeof PlayServices !== 'undefined' && PlayServices.isAvailable();
      const eBest = (Save.d.inf && Save.d.inf.best) ? (pt ? 'Seu recorde: ' : 'Your record: ') + (Save.d.inf.best / 1000).toFixed(2).replace('.', pt ? ',' : '.') + ' km' : (pt ? 'Começa fácil no Brasil e passa pelos 8 países, fugindo da poeira.' : 'Starts easy in Brazil and tours all 8 countries ahead of the dust.');
      const fBest = (Save.d.fuga && Save.d.fuga.best) ? (pt ? 'Seu recorde: ' : 'Your record: ') + (Save.d.fuga.best / 1000).toFixed(2).replace('.', pt ? ',' : '.') + ' km · ' + ((Save.d.fuga.bestEvaded || 0)) + (pt ? ' despistadas' : ' evaded') : (pt ? 'Escape das viaturas, bloqueios 4★ e helicóptero 5★ usando atalhos de terra.' : 'Outrun cruisers, 4★ roadblocks and the 5★ chopper using dirt shortcuts.');
      return '<section class="screen">' + bar(pt ? 'Modo Infinito' : 'Endless Modes', 'title') + '<div class="scroll"><div class="wrap"><div class="fpick">' +
        '<button type="button" class="panel fp" data-a="endless"><b>' + (pt ? 'Estrada Sem Fim · Volta ao Mundo' : 'Endless Road · World Tour') + '</b><span>' + eBest + '</span></button>' +
        '<button type="button" class="panel fp" data-a="fuga"><b>' + (pt ? 'Modo Fuga · Perseguição Policial' : 'Chase Mode · Police Pursuit') + '</b><span>' + fBest + '</span></button>' +
        (hasRank ? '<div class="acts" style="margin-top:4px"><button type="button" class="btn sm" data-a="rank" data-v="endless">' + (pt ? 'Ranking · Sem Fim' : 'Leaderboard · Endless') + '</button><button type="button" class="btn sm" data-a="rank" data-v="fuga">' + (pt ? 'Ranking · Fuga' : 'Leaderboard · Chase') + '</button></div>' : '') +
        '</div></div></div></section>';
    },
    profile() { achCheck(true); return '<section class="screen">' + bar(LANG === 'pt' ? 'Perfil' : 'Profile', 'title') + '<div class="scroll"><div class="wrap">' + profileHtml() + '</div></div></section>'; },
    freepick() {
      const pt = LANG === 'pt', L = [['br0', pt ? 'Vale do Sol · dia' : 'Vale do Sol · day', pt ? 'Vila, igreja, praia e fazenda. Bandeirinhas, portões de drift, radar, rachas e arbustos quebráveis.' : 'Village, church, beach and farm. Flags, drift gates, speed radar, street races and breakable bushes.'],
        ['br0s', pt ? 'Vale do Sol · pôr do sol' : 'Vale do Sol · sunset', pt ? 'O mesmo vale com o céu laranja.' : 'The same valley under an orange sky.'],
        ['br0n', pt ? 'Vale do Sol · noite' : 'Vale do Sol · night', pt ? 'Postes acesos na vila e farol ligado.' : 'Street lamps on in the village, headlights on.']];
      return '<section class="screen">' + bar('Free roam', 'title') + '<div class="scroll"><div class="wrap"><div class="fpick">' + L.map(e => '<button type="button" class="panel fp" data-a="freego" data-v="' + e[0] + '"><b>' + e[1] + '</b><span>' + e[2] + '</span></button>').join('') + '</div></div></div></section>';
    },
    rallies() {
      const sb = seasonBoard();
      const BG_MAP = { br: 'br-fazenda.webp', fi: 'fi.webp', wa: 'wa.webp', it: 'it.webp', ke: 'ke.webp', se: 'se.webp', ma: 'ma.webp', jp: 'jp.webp' };
      let h = '<section class="screen">' + bar('Championship', 'title') + '<div class="scroll"><div class="wrap"><div class="rgrid">';
      COUNTRIES.forEach((c, ci) => {
        const open = unlocked(ci), pos = rallyPos(c), b = Save.d.best, core = coreStages(c);
        const bg = BG_MAP[c.id] ? ' style="background-image:linear-gradient(96deg,rgba(12,14,20,.88) 0%,rgba(12,14,20,.72) 56%,rgba(12,14,20,.46) 100%),url(\'' + assetUrl('assets/bg/' + BG_MAP[c.id]) + '\')"' : ''; // inline: a url() in a CSS variable resolves against css/, not index.html
        h += '<button type="button" class="plate rally rcard' + (open ? '' : ' locked') + '"' + bg + ' data-a="' + (open ? 'rally' : 'locked') + '" data-v="' + ci + '"><div class="band">' + flagBand(c.id) + '</div><div class="in"><div class="no">' + (ci + 1) + '</div><div class="nm"><b>' + esc(c.name) + '</b><span>' + esc(c.rally) + ' · ' + SURFS[SURF[c.surf]].name + '</span></div>' +
          '<div class="rt">' + (open ? '<div class="dots">' + c.stages.filter(s => !s.bonus || stageUnlocked(s)).map(s => '<i class="m' + (b[s.id] ? (b[s.id].medal || 0) : '') + '"></i>').join('') + '</div><div class="pos">' + (pos ? 'P' + pos : core.filter(s => b[s.id]).length + '/' + core.length) + '</div>' : '<div class="pos">Top ' + UNLOCK_POS + ' in ' + esc(COUNTRIES[ci - 1].name) + '</div>') + '</div></div></button>';
      });
      h += '</div><div class="panel side"><h3>Season standings' + (sb.rallies ? ' after ' + sb.rallies + ' of ' + COUNTRIES.length + ' rallies' : '') + '</h3>' +
        (sb.rallies ? boardRows(sb.rows, r => '<td class="t">' + r.pts + ' pts</td>') : '<p class="note">Finish all three stages of a rally to score points. A top-' + UNLOCK_POS + ' result opens the next country.</p>') + '</div></div></div></section>';
      return h;
    },
    rally(ci) {
      curCountry = ci;
      const c = COUNTRIES[ci], b = Save.d.best, rb = rallyBoard(c), car = CAR_BY_ID[Save.d.car];
      let h = '<section class="screen">' + bar(c.rally, 'rallies') + '<div class="scroll"><div class="wrap"><div class="plate rhead"><div class="band">' + flagBand(c.id) + '</div><div class="in"><div><b>' + esc(c.name) + '</b><p>' + esc(c.blurb) + '</p></div><span class="tag">' + SURFS[SURF[c.surf]].name + '</span></div></div><div class="cols"><div class="stages">';
      c.stages.forEach((s, si) => {
        const m = miniOf(s), mt = medalTimes(s), bs = b[s.id], open = stageUnlocked(s);
        const tag = s.bonus ? 'BONUS' : 'SS' + (si + 1);
        h += '<div class="panel stg' + (open ? '' : ' locked') + '"><canvas width="152" height="152" data-mini="' + esc(s.id) + '"></canvas><div class="mid"><span class="pix ss">' + tag + ' · ' + fmt1(kmOf(m.len)) + ' km</span><b>' + esc(s.name) + '</b><div class="meta">' + (open ? TOD_NAME[s.tod] + ' · ' + WX_NAME[s.weather] + ' · ' + esc(s.blurb) : 'Finish Rali Brasil to unlock') + '</div>' +
          '<div class="best num">' + (bs ? medalDot(bs.medal) + fmtTime(bestTime(bs)) : '<span style="color:var(--mute)">' + (open ? 'Not driven' : 'Locked') + '</span>') + '</div>' +
          '<div class="tg num">' + (bs && bs.medal >= 3 ? '<span>' + medalDot(4) + ' ' + fmtTime(mt[3]) + '</span>' : '') + '<span>' + medalDot(3) + ' ' + fmtTime(mt[2]) + '</span><span>' + medalDot(2) + ' ' + fmtTime(mt[1]) + '</span><span>' + medalDot(1) + ' ' + fmtTime(mt[0]) + '</span></div></div>' +
          (open ? '<button type="button" class="btn go sm" data-a="drive" data-v="' + esc(s.id) + '">Drive</button>' : '<button type="button" class="btn sm" data-a="lockedb">Locked</button>') + '</div>';
      });
      h += '</div><div style="display:flex;flex-direction:column;gap:10px"><button type="button" class="panel carpick" data-a="garage" data-v="rally">' + (artPath('cars', car.id) ? '<img class="carpick-img" src="' + artPath('cars', car.id) + '" alt="">' : '<canvas width="64" height="48" id="pickcar"></canvas>') + '<div style="text-align:left;flex:1"><b>' + esc(car.name) + '</b><span>Change car or paint</span></div>' + ICON_FWD.replace('<svg', '<svg width="18" height="18"') + '</button>' +
        '<div class="panel side"><h3>Classification' + (rb ? (rb.complete ? '' : ' after ' + rb.done + ' of 3 stages') : '') + '</h3>' + (rb ? boardRows(rb.rows, timeCells) : '<p class="note">Seven rivals are waiting. Drive a stage to get on the board.</p>') +
        (rb && rb.complete ? '<p class="note">' + (rb.pos <= UNLOCK_POS ? (ci + 1 < COUNTRIES.length ? esc(COUNTRIES[ci + 1].name) + ' is open. ' : '') + 'Drive any stage again to improve your total.' : 'You need a top-' + UNLOCK_POS + ' finish to open ' + (COUNTRIES[ci + 1] ? esc(COUNTRIES[ci + 1].name) : 'the finale') + '. Improve any stage time.') + '</p>' : '') + '</div></div></div></div></div></section>';
      return h;
    },
    garage(from) {
      if (from) { garageFrom = from; garageIdx = Math.max(0, CARS.findIndex(c => c.id === Save.d.car)); garTab = 'car'; }
      const pt = LANG === 'pt', c0 = CARS[garageIdx], c = tunedSpec(c0.id), owned = isOwned(c.id), cur = Save.d.car === c.id, u = upOf(c.id), eq = cur ? c : tunedSpec(Save.d.car);
      const st = (label, v, rv) => {
        const pv = clamp(v, 0.05, 1) * 100, pr = cur || rv == null ? pv : clamp(rv, 0.05, 1) * 100;
        let inner;
        if (!cur && pv > pr + 0.4) inner = '<i style="width:' + pr.toFixed(1) + '%"></i><em class="up" style="left:' + pr.toFixed(1) + '%;width:' + (pv - pr).toFixed(1) + '%"></em>';
        else if (!cur && pv < pr - 0.4) inner = '<i style="width:' + pv.toFixed(1) + '%"></i><em class="dn" style="left:' + pv.toFixed(1) + '%;width:' + (pr - pv).toFixed(1) + '%"></em>';
        else inner = '<i style="width:' + pv.toFixed(1) + '%"></i>';
        return '<div class="stat"><span>' + label + '</span><div class="tr">' + inner + '</div></div>';
      };
      const tabs = [['car', pt ? 'Carros' : 'Cars'], ['up', pt ? 'Melhorias' : 'Upgrades'], ['vis', 'Visual']];
      const buyFirst = '<p class="note gnote">' + (pt ? 'Compre este carro na aba Carros para melhorar e personalizar.' : 'Buy this car in the Cars tab to upgrade and customise it.') + '</p>';
      const shortCar = !owned && Save.d.credits < c.price;
      const shortUp = owned && UP_KINDS.some(k => (u[k[0]] || 0) < 3 && Save.d.credits < UP_COST[u[k[0]] || 0]);
      const adBoostBtn = ((garTab === 'car' && shortCar) || (garTab === 'up' && shortUp)) && typeof Ads !== 'undefined' && Ads.canGarageBoost()
        ? '<button type="button" class="btn sm adbtn" data-a="adboost">' + (pt ? 'Ganhar +' + Ads.GARAGE_BOOST_CR + ' CR (Vídeo)' : 'Get +' + Ads.GARAGE_BOOST_CR + ' CR (Video)') + '<small>' + Ads.garageBoostLeft() + '/' + Ads.GARAGE_BOOST_MAX + (pt ? ' hoje' : ' today') + '</small></button>'
        : '';
      const noAdsBar = typeof Ads !== 'undefined' && Ads.canBuyNoAds()
        ? '<button type="button" class="nudge sm" data-a="buynoads" style="margin-top:8px"><b>' + (pt ? 'Apoiar o Dev · Sem Anúncios' : 'Support the Dev · No Ads') + '</b><span>' + (pt ? '+25% CR permanentes + 1 Segunda Chance grátis →' : '+25% permanent CR + 1 free Second Chance →') + '</span></button>'
        : (typeof Ads !== 'undefined' && Ads.noAds() ? '<p class="note" style="margin-top:6px;color:var(--good)">★ ' + (pt ? 'Apoiador Sem Anúncios ativo (+25% CR + 1 Segunda Chance grátis)' : 'No-Ads Supporter active (+25% CR + 1 free Second Chance)') + '</p>' : '');
      const cs = owned && Save.d.carStats && Save.d.carStats[c.id];
      const csHtml = owned ? '<p class="cstats">' + (cs ? (cs.runs || 0) + (pt ? ' corridas · ' : ' runs · ') + (cs.km || 0).toFixed(1).replace('.', pt ? ',' : '.') + ' km · ' + (cs.wins || 0) + (pt ? ' vitórias' : ' wins') : (pt ? '0 corridas · 0,0 km · 0 vitórias' : '0 runs · 0.0 km · 0 wins')) + '</p>' : '';
      let body;
      if (garTab === 'up') body = owned ? '<div class="shop panel">' + UP_KINDS.map(k => '<div class="uprow"><div><b>' + esc(T(k[1])) + '</b><span>' + esc(T(k[2])) + '</span>' + upBar(c.id, k[0], u[k[0]]) + '</div><div class="lv">' + [0, 1, 2].map(i => '<i class="' + (i < u[k[0]] ? 'on' : '') + '"></i>').join('') + '</div>' + (u[k[0]] >= 3 ? '<span class="chip">Max</span>' : '<button type="button" class="btn sm" data-a="upg" data-v="' + k[0] + '"' + (Save.d.credits >= UP_COST[u[k[0]]] ? '' : ' disabled') + '>' + (pt ? 'Melhorar' : 'Upgrade') + '<small>' + fmtCr(UP_COST[u[k[0]]]) + ' CR</small></button>') + '</div>').join('') + '</div>' + adBoostBtn + noAdsBar : buyFirst;
      else if (garTab === 'vis') body = owned ? (c.id === 'quadrado' ? '<p class="note gnote">' + (pt ? 'A escada no teto vem de fábrica no Quadrado.' : 'The Quadrado comes with its roof ladder.') + '</p>' : '') + custPanel(c.id, true) + noAdsBar : buyFirst;
      else body = '<div class="ginfo"><span class="pix" style="color:var(--hot)">' + (garageIdx + 1) + ' / ' + CARS.length + ' · ' + ({ fwd: 'Front-wheel drive', rwd: 'Rear-wheel drive', awd: 'All-wheel drive' })[c.drive] + '</span><p>' + esc(c.tag) + '</p>' + csHtml +
        st('Power', (c.power - 0.7) / 0.55, (eq.power - 0.7) / 0.55) + st('Top speed', (c.top - 0.75) / 0.38, (eq.top - 0.75) / 0.38) + st('Grip', (c.grip - 0.85) / 0.25, (eq.grip - 0.85) / 0.25) + st('Steering', (c.steer - 0.85) / 0.3, (eq.steer - 0.85) / 0.3) + st('Loose ground', (c.loose - 0.85) / 0.47, (eq.loose - 0.85) / 0.47) +
        '<div class="acts">' + (owned ? '<button type="button" class="btn go" data-a="gselect"' + (cur ? ' disabled' : '') + '>' + (cur ? 'Your car' : 'Drive this car') + '</button>' : '<button type="button" class="btn go" data-a="gbuy"' + (Save.d.credits >= c.price ? '' : ' disabled') + '>Buy<small>' + fmtCr(c.price) + ' credits' + (Save.d.credits >= c.price ? '' : ' · ' + fmtCr(c.price - Save.d.credits) + ' short') + '</small></button>') + adBoostBtn + '</div>' + noAdsBar + '</div>';
      return '<section class="screen">' + bar('Garage', garageFrom === 'rally' ? 'rally' : garageFrom === 'res' ? 'resback' : 'title') + '<div class="scroll"><div class="wrap garu">' +
        '<div class="gbox"><div class="gview"><canvas id="turn" width="192" height="124" aria-label="' + esc(c.name) + '"></canvas>' +
        '<button type="button" class="arr al" data-a="gprev" aria-label="Previous car">' + ICON_BACK + '</button><button type="button" class="arr ar" data-a="gnext" aria-label="Next car">' + ICON_FWD + '</button>' + (owned ? '' : '<span class="glock">' + (pt ? 'À venda' : 'For sale') + '</span>') + '</div>' +
        '<div class="gfoot"><div class="gplate"><b>' + esc(c.name) + '</b><span>★ ' + esc(perkOf(c.id)) + '</span></div>' +
        '<button type="button" class="grev" data-a="grev">' + (pt ? 'Acelerar' : 'Rev') + '</button></div></div>' +
        '<div class="stabs" role="tablist">' + tabs.map(t => '<button type="button" role="tab" data-a="gtab" data-v="' + t[0] + '"' + (garTab === t[0] ? ' class="on" aria-selected="true"' : ' aria-selected="false"') + '>' + t[1] + '</button>').join('') + '</div>' +
        body + '</div></div></section>';
    },
    settings(from) {
      if (from) settingsFrom = from;
      const s = set(), seg = (key, opts) => '<div class="seg">' + opts.map(o => { const on = String(s[key]) === String(o[0]); return '<button type="button" data-a="set" data-k="' + key + '" data-v="' + o[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + o[1] + '</button>'; }).join('') + '</div>';
      return '<section class="screen">' + bar('Settings', settingsFrom === 'pause' ? 'pause' : 'title', '<span></span>') + '<div class="scroll"><div class="set">' +
        '<div class="panel opt"><div><b>Language</b><span>Game language</span></div><div class="seg">' + [['pt', 'Português'], ['en', 'English']].map(o => { const on = LANG === o[0]; return '<button type="button" data-a="set" data-k="lang" data-v="' + o[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + o[1] + '</button>'; }).join('') + '</div></div>' +
        '<div class="panel opt"><div><b>Sound effects</b><span>Engine, tyres, knocks and buttons</span></div><input id="vol" type="range" min="0" max="1" step="0.05" value="' + s.vol + '" aria-label="Sound effects volume"></div>' +
        '<div class="panel opt"><div><b>Music</b><span>Plays in the menus</span></div><input id="mvol" type="range" min="0" max="1" step="0.05" value="' + (s.mvol == null ? 0.7 : s.mvol) + '" aria-label="Music volume">' + seg('music', [[1, 'On'], [0, 'Off']]) + '</div>' +
        '<div class="panel opt"><div><b>Controls</b><span>' + ({ sides: 'Sides: left half of the screen turns left, right half turns right, both thumbs brake.', tilt: 'Tilt: turn the phone like a wheel. Touch the screen to brake.' }[ctlFix(s)]) + '</span></div>' + seg('ctl', [['sides', 'Sides'], ['tilt', 'Tilt']]) + '</div>' +
        '<div class="panel opt"><div><b>' + (LANG === 'pt' ? 'Pilotagem' : 'Driving') + '</b><span>' + ({ 3: LANG === 'pt' ? 'Fácil: segure para derrapar, solte e o carro se endireita bem rápido. Nunca roda.' : 'Easy: hold to slide, let go and the car straightens very quickly. It never spins.', 2: LANG === 'pt' ? 'Normal: segure para derrapar, solte e o carro se endireita. Nunca roda.' : 'Normal: hold to slide, let go and the car straightens. It never spins.', 0: LANG === 'pt' ? 'Pro: o carro demora mais para se endireitar e perde mais velocidade se exagerar no ângulo.' : 'Pro: the car takes longer to straighten and scrubs extra speed if you over-rotate.' })[s.stab === 1 ? 2 : s.stab] + '</span></div>' + seg('stab', LANG === 'pt' ? [[3, 'Fácil'], [2, 'Normal'], [0, 'Pro']] : [[3, 'Easy'], [2, 'Normal'], [0, 'Pro']]) + '</div>' +
        '<div class="panel opt"><div><b>' + (LANG === 'pt' ? 'Ajuda nas curvas' : 'Corner help') + '</b><span>' + (LANG === 'pt' ? ['Desligada: o carro só tira o pé se você mandar.', 'Leve: alivia o acelerador antes dos grampos.', 'Forte: alivia e freia de leve antes das curvas fechadas. Você continua virando.'] : ['Off: the car only slows when you tell it to.', 'Light: lifts off before hairpins.', 'Strong: lifts and brakes gently before tight corners. You still do the steering.'])[s.cassist | 0] + '</span></div>' + seg('cassist', LANG === 'pt' ? [[2, 'Forte'], [1, 'Leve'], [0, 'Desligada']] : [[2, 'Strong'], [1, 'Light'], [0, 'Off']]) + '</div>' +
        '<div class="panel opt"><div><b>' + (LANG === 'pt' ? 'Velocidade do jogo' : 'Game speed') + '</b><span>' + (LANG === 'pt' ? 'Calma dá mais tempo para reagir. Os tempos das medalhas acompanham.' : 'Calm gives you more time to react. Medal times follow.') + '</span></div>' + seg('pace', LANG === 'pt' ? [[0.85, 'Calma'], [1, 'Normal'], [1.15, 'Rápida']] : [[0.85, 'Calm'], [1, 'Normal'], [1.15, 'Fast']]) + '</div>' +
        (s.ctl === 'tilt' ? '<div class="panel opt"><div><b>Tilt sensitivity</b><span>Higher turns more with a smaller tilt</span></div>' + ((s.tsens = s.tsens || 1), seg('tsens', [[0.7, 'Low'], [1, 'Normal'], [1.4, 'High']])) + '</div>' :
        '<div class="panel opt"><div><b>Steering speed</b><span>How fast the car turns in while you hold</span></div>' + ((s.sw = s.sw || 1), seg('sw', [[0.7, 'Gentle'], [1, 'Normal'], [1.3, 'Quick']])) + '</div>') +
        '<div class="panel opt"><div><b>Music in races</b><span>Off by default: you hear the engine and the gravel</span></div>' + ((s.rmus = s.rmus ? 1 : 0), seg('rmus', [[1, 'On'], [0, 'Off']])) + '</div>' +
        '<div class="panel opt"><div><b>Pace notes</b><span>Arrows for the corners ahead: 1 is tightest, 6 is flat</span></div>' + seg('notes', [[1, 'On'], [0, 'Off']]) + '</div>' +
        '<div class="panel opt"><div><b>' + (LANG === 'pt' ? 'Avisos do copiloto' : 'Co-driver cues') + '</b><span>' + (LANG === 'pt' ? 'Voz (com bipes quando não há gravação) ou bipes antes das curvas fechadas, e uma seta na estrada' : 'Voice callouts (beeps when no recording) or beeps before tight corners, and an arrow on the road') + '</span></div>' + ((s.cues = (s.cues === 1 || s.cues == null) ? 'voice' : s.cues), seg('cues', LANG === 'pt' ? [['voice', 'Voz'], ['beeps', 'Bipes'], [0, 'Desligado']] : [['voice', 'Voice'], ['beeps', 'Beeps'], [0, 'Off']])) + '</div>' +
        '<div class="panel opt"><div><b>Camera</b><span>Steady follows the road, so left and right always match the screen. Tight stays locked behind the car. Fixed keeps north up: when the road heads down the screen, left and right swap</span></div>' + seg('cam', [['chase', 'Steady'], ['tight', 'Tight'], ['fixed', 'Fixed']]) + '</div>' +
        '<div class="panel opt"><div><b>' + (LANG === 'pt' ? 'Carro fantasma' : 'Ghost car') + '</b><span>' + (LANG === 'pt' ? 'Corra contra a próxima medalha ou contra o seu melhor tempo' : 'Race the next medal pace car or your own best run') + '</span></div>' + ((s.ghost = (s.ghost === 1 || s.ghost === true) ? 'medal' : (s.ghost == null ? 'medal' : s.ghost)), seg('ghost', LANG === 'pt' ? [['medal', 'Próxima medalha'], ['best', 'Meu recorde'], [0, 'Desligado']] : [['medal', 'Next medal'], ['best', 'My best'], [0, 'Off']])) + '</div>' +
        '<div class="panel opt"><div><b>Speed in</b></div>' + seg('mph', [[0, 'km/h'], [1, 'mph']]) + '</div>' +
        '<div class="panel opt"><div><b>Vibration</b><span>On phones that support it</span></div>' + seg('vib', [[1, 'On'], [0, 'Off']]) + '</div>' +
        '<div class="panel opt"><div><b>Graphics quality</b><span>Light turns off shadows and the glow of lamps at night, and uses fewer particles. Use it if the game runs slowly</span></div>' + seg('gfx', [[1, 'High'], [0, 'Light']]) + '</div>' +
        '<div class="panel opt"><div><b>' + (LANG === 'pt' ? 'Como pilotar' : 'How to drive') + '</b><span>' + (LANG === 'pt' ? 'Veja o guia rápido de controles e derrapagem' : 'View the quick controls and drifting guide') + '</span></div><button type="button" class="btn sm" data-a="openhelp">' + (LANG === 'pt' ? 'Abrir' : 'Open') + '</button></div>' +
        (typeof Ads !== 'undefined' && Ads.canBuyNoAds() ? '<div class="panel opt"><div><b>' + (LANG === 'pt' ? 'Apoiar o Dev · Sem Anúncios' : 'Support the Dev · No Ads') + '</b><span>' + (LANG === 'pt' ? 'Sem intersticiais + 25% CR permanentes + 1 Segunda Chance grátis por corrida' : 'No interstitials + 25% permanent CR + 1 free Second Chance per run') + '</span></div><button type="button" class="btn go sm" data-a="buynoads">' + (LANG === 'pt' ? 'Apoiar' : 'Support') + '</button></div>' : (typeof Ads !== 'undefined' && Ads.noAds() ? '<div class="panel opt"><div><b>' + (LANG === 'pt' ? 'Apoiador Sem Anúncios' : 'No-Ads Supporter') + '</b><span>' + (LANG === 'pt' ? 'Ativo: +25% CR permanentes e 1 Segunda Chance grátis' : 'Active: +25% permanent CR and 1 free Second Chance') + '</span></div><span class="chip good">★</span></div>' : '')) +
        (typeof Ads !== 'undefined' && Ads.needsPrivacyBtn() ? '<div class="panel opt"><div><b>' + (LANG === 'pt' ? 'Preferências de anúncios' : 'Ad preferences') + '</b><span>' + (LANG === 'pt' ? 'Gerenciar consentimento de privacidade' : 'Manage privacy consent') + '</span></div><button type="button" class="btn sm" data-a="adprivacy">' + (LANG === 'pt' ? 'Abrir' : 'Open') + '</button></div>' : '') +
        (window.Capacitor ? '' : '<div class="panel opt"><div><b>Full screen</b></div><button type="button" class="btn sm" data-a="full">Toggle</button></div>') +
        (settingsFrom === 'pause' ? '' : '<div class="panel opt"><div><b>Erase progress</b><span>' + (confirmReset ? 'This deletes every time, medal, car and credit.' : 'Start the championship again from nothing') + '</span></div>' + (confirmReset ? '<button type="button" class="btn sm" data-a="noerase">Keep</button><button type="button" class="btn sm" style="background:var(--bad);border-color:var(--bad);color:#2a0606" data-a="erase">Erase</button>' : '<button type="button" class="btn sm" data-a="askerase">Erase</button>') + '</div>') +
        '<p class="note" style="padding:6px 14px">' + (window.Capacitor ? 'Progress saves on this device after every stage.' : 'Progress saves in this browser after every stage.') + '</p></div></div></section>';
    },
    help(stageId) {
      const sid = esc(stageId), fromSet = stageId === 'settings';
      const acts = fromSet ? '<div class="acts"><button type="button" class="btn go" data-a="helpback">' + (LANG === 'pt' ? 'Fechar' : 'Close') + '</button></div>' : '<div class="acts"><button type="button" class="btn" data-a="helpback">Back</button><button type="button" class="btn go" data-a="go" data-v="' + sid + '">Go</button></div>';
      if (ctlFix(set()) === 'tilt') return '<section class="screen"><div class="panel dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><h2 id="dlg-t">How to drive</h2>' +
        '<div class="keys"><kbd>' + (touchMode ? 'Tilt the phone' : 'Left / right') + '</kbd><span>Turn it like a steering wheel. Hold it how you like at the start: that is straight ahead</span><kbd>' + (touchMode ? 'Touch the screen' : 'Down arrow') + '</kbd><span>Brakes</span></div>' +
        '<p>The car accelerates by itself. Driving help (Easy, Normal or Pro) is in Settings.</p>' + acts + '</div></section>';
      return '<section class="screen"><div class="panel dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><h2 id="dlg-t">How to drive</h2>' +
        '<div class="keys"><kbd>' + (touchMode ? 'Left half' : 'Left arrow') + '</kbd><span>Turns left. Hold longer to turn harder</span><kbd>' + (touchMode ? 'Right half' : 'Right arrow') + '</kbd><span>Turns right</span><kbd>' + (touchMode ? 'Both thumbs' : 'Down arrow') + '</kbd><span>Brakes</span></div>' +
        '<p>The car accelerates by itself. Short taps make small corrections; hold a side to slide into the bend and let go to straighten. Sliding near the edge of the road scores more, and a clean exit is a PERFECT. Driving help (Easy, Normal or Pro) is in Settings.</p>' + acts + '</div></section>';
    },
    pause() {
      const st = G.W.stage, lbl = st.daily ? (LANG === 'pt' ? 'Desafio do Dia · ' : 'Daily · ') + st.country.name : st.endless ? st.name : st.free ? 'Free roam · ' + st.name : (st.bonus ? 'BONUS' : 'SS' + (st.si + 1)) + ' ' + st.name;
      return '<section class="screen"><div class="panel dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><span class="pix" style="color:var(--hot)">' + esc(lbl) + '</span><h2 id="dlg-t">Paused</h2><button type="button" class="btn go" data-a="resume">Resume</button><button type="button" class="btn" data-a="restart">' + (G.run && G.run.end ? (LANG === 'pt' ? 'Recomeçar' : 'Start again') : 'Restart stage') + '</button><button type="button" class="btn" data-a="settings" data-v="pause">Settings</button><button type="button" class="btn" data-a="quit">Leave stage</button></div></section>';
    },
    wrecked(o) {
      const st = G.W.stage, pct = Math.round(clamp(o.pct || 0, 0, 100));
      return '<section class="screen"><div class="panel dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><span class="pix" style="color:var(--bad)">' + esc(st.name) + ' · ' + pct + '%</span><h2 id="dlg-t">Car wrecked!</h2><p>Too much damage to continue the stage.</p><div class="acts"><button type="button" class="btn go" data-a="' + (st.daily ? 'daily' : 'drive') + '" data-v="' + esc(st.id) + '">Retry</button><button type="button" class="btn" data-a="' + (st.daily ? 'title' : 'rally') + '" data-v="' + st.ci + '">' + (st.daily ? 'Title' : 'Rally board') + '</button></div></div></section>';
    },
    revive(run) {
      const pt = LANG === 'pt', E = run && run.end ? run.end : {}, free = typeof Ads !== 'undefined' && Ads.noAds();
      const km = ((E.dist || 0) / 1000).toFixed(2).replace('.', pt ? ',' : '.') + ' km';
      const sub = E.fuga
        ? (pt ? 'Restaura 60% de integridade, afasta as viaturas por 3 s e dá 2,5 s de proteção.' : 'Restores 60% integrity, stuns nearby cruisers for 3 s and gives 2.5 s shield.')
        : (pt ? 'Restaura 60% de integridade, empurra a poeira −140 m e dá 2,5 s de proteção.' : 'Restores 60% integrity, pushes the dust −140 m and gives 2.5 s shield.');
      return '<section class="screen"><div class="panel dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t">' +
        '<span class="pix" style="color:var(--hot)">' + esc(endCause(E.cause)) + ' · ' + km + '</span>' +
        '<h2 id="dlg-t">' + (pt ? 'Segunda Chance' : 'Second Chance') + '</h2>' +
        '<p>' + sub + '</p>' +
        '<button type="button" class="btn go" data-a="revivego">' + (free ? (pt ? 'Continuar grátis (Sem Anúncios)' : 'Continue free (No Ads)') : (pt ? 'Continuar (Assistir vídeo)' : 'Continue (Watch video)')) + '</button>' +
        '<button type="button" class="btn" data-a="reviveno">' + (pt ? 'Encerrar corrida' : 'End run') + '</button></div></section>';
    },
    endres(o) {
      const pt = LANG === 'pt', km = (m) => (m / 1000).toFixed(2).replace('.', pt ? ',' : '.') + ' km', car = CAR_BY_ID[o.car] || CARS[0];
      const dblBtn = typeof Ads !== 'undefined' && Ads.canDouble(o) ? '<button type="button" class="btn sm adbtn" data-a="addouble">' + (pt ? 'Dobrar prêmio (+' + fmtCr(o.cr) + ' CR · Vídeo)' : 'Double prize (+' + fmtCr(o.cr) + ' CR · Video)') + '</button>' : '';
      if (o.fuga) {
        const stars = '★'.repeat(o.wanted || 1) + '☆'.repeat(5 - (o.wanted || 1));
        const ev = o.evaded || 0, bestEv = (Save.d.fuga && Save.d.fuga.bestEvaded) || ev;
        return '<section class="screen endres">' + bar(pt ? 'Fuga' : 'Chase', 'title') + '<div class="scroll"><div class="wrap"><div class="panel dlg" style="max-width:520px;width:auto;margin:0 auto;box-sizing:border-box">' +
          '<h2 style="margin:0 0 4px">' + esc(endCause(o.cause)) + '</h2><p style="margin:0">' + (pt ? 'Distância na fuga' : 'Escape distance') + '</p><div class="big">' + km(o.dist) + '</div>' +
          '<span class="pix" style="color:var(--hot)">' + (o.newBest ? (pt ? 'NOVO RECORDE!' : 'NEW RECORD!') : (pt ? 'Recorde: ' : 'Record: ') + km(Math.max(o.prev, o.dist))) + '</span>' +
          '<p style="margin:8px 0 4px"><b>' + (pt ? 'Procurado: ' : 'Wanted: ') + '</b><span style="color:#ffd23f;letter-spacing:2px">' + stars + '</span></p>' +
          '<p style="margin:4px 0"><b>' + (pt ? 'Viaturas despistadas: ' : 'Cruisers evaded: ') + ev + '</b>' + (bestEv > ev ? ' · ' + (pt ? 'Recorde: ' : 'Best: ') + bestEv : '') + '</p>' +
          '<p>' + esc(car.name) + ' · ' + (o.t ? fmtTime(o.t) + ' · ' : '') + '<b>+' + fmtCr(o.cr) + ' CR</b></p>' + dblBtn + nudgeCardHtml() +
          '<div class="acts"><button type="button" class="btn go" data-a="fuga">' + (pt ? 'Fugir de novo' : 'Escape again') + '</button><button type="button" class="btn" data-a="sharecard">' + (pt ? 'Cartão' : 'Card') + '</button><button type="button" class="btn" data-a="endcopy">' + (pt ? 'Copiar' : 'Copy') + '</button></div></div></div></div></section>';
      }
      const rows = END_RIVALS.map(r => ({ n: r[1], m: r[0] * 1000 })).concat([{ n: pt ? 'Você' : 'You', m: o.dist, you: true }]).sort((a, b) => b.m - a.m);
      return '<section class="screen endres">' + bar(pt ? 'Estrada Sem Fim' : 'Endless Road', 'title') + '<div class="scroll"><div class="wrap"><div class="panel dlg" style="max-width:520px;width:auto;margin:0 auto;box-sizing:border-box">' +
        (o.crashed ? '<h2 style="margin:0 0 4px">' + esc(endCause(o.cause)) + '</h2><p style="margin:0">' + (pt ? 'Você percorreu' : 'You drove') + '</p><div class="big">' + km(o.dist) + '</div>' : '') +
        '<span class="pix" style="color:var(--hot)">' + (o.newBest ? (pt ? 'NOVO RECORDE!' : 'NEW RECORD!') : (pt ? 'Recorde: ' : 'Record: ') + km(Math.max(o.prev, o.dist))) + '</span>' + (o.crashed ? '' : '<div class="big">' + km(o.dist) + '</div>') +
        '<p>' + esc(car.name) + ' · ' + (o.t ? fmtTime(o.t) + ' · ' : '') + esc(o.leg) + '</p><p><b>+' + fmtCr(o.cr) + ' CR</b> · ' + (pt ? o.rank + 'º lugar' : ordEn(o.rank) + ' place') + '</p>' + dblBtn + nudgeCardHtml() +
        '<table class="board">' + rows.map((r, i) => '<tr' + (r.you ? ' class="you"' : '') + '><td>' + (i + 1) + '</td><td>' + esc(r.n) + '</td><td class="t">' + km(r.m) + '</td></tr>').join('') + '</table>' +
        '<div class="acts"><button type="button" class="btn go" data-a="endless">' + (pt ? 'Correr de novo' : 'Go again') + '</button><button type="button" class="btn" data-a="sharecard">' + (pt ? 'Cartão' : 'Card') + '</button><button type="button" class="btn" data-a="endcopy">' + (pt ? 'Copiar' : 'Copy') + '</button></div></div></div></div></section>';
    },
    results(o) {
      const st = lastStage || (G.W && G.W.stage), c = st.country, mt = medalTimes(st), pt = LANG === 'pt';
      const medalChip = o.medal ? '<span class="chip ' + ['', 'bronze', 'silver', 'gold', 'plat'][o.medal] + '">' + MEDAL_NAMES[o.medal] + ' medal</span>' : '<span class="chip">No medal · bronze is ' + fmtTime(mt[0]) + '</span>';
      const delta = o.prev == null ? '<span class="chip good">First time set</span>' : o.newBest ? '<span class="chip good">New best ' + fmtDelta(o.t - o.prev) + '</span>' : '<span class="chip bad">' + fmtDelta(o.t - o.prev) + ' off your best</span>';
      const nextM = o.medal < 4 ? 'Next: ' + MEDAL_NAMES[o.medal + 1].toLowerCase() + ' at ' + fmtTime(mt[o.medal]) : 'Every medal on this stage is yours';
      const telBox = (o.rec && o.tel && o.tel.length > 1) ? '<div class="rt-tel"><canvas id="telcv" width="128" height="128" aria-label="Telemetry"></canvas><div class="rt-leg"><span><i style="background:#34c77b"></i>' + (pt ? 'Rápido' : 'Fast') + '</span><span><i style="background:#ff9a2e"></i>Drift</span><span><i style="background:#ff4a3a"></i>' + (pt ? 'Batida' : 'Hit') + '</span></div></div>' : '';
      const dblBtn = typeof Ads !== 'undefined' && Ads.canDouble(o) ? '<button type="button" class="btn sm adbtn" data-a="addouble">' + (pt ? 'Dobrar prêmio (+' + fmtCr(o.credits) + ' CR · Vídeo)' : 'Double prize (+' + fmtCr(o.credits) + ' CR · Video)') + '</button>' : '';
      const dailyRank = typeof PlayServices !== 'undefined' && PlayServices.isAvailable() ? '<button type="button" class="btn" data-a="rank" data-v="daily">' + (pt ? 'Ranking' : 'Leaderboard') + '</button>' : '';
      if (o.daily) {
        const car = CAR_BY_ID[o.car] || CARS[0];
        return '<section class="screen">' + bar(pt ? 'Desafio do Dia' : 'Daily Challenge', 'title') + '<div class="scroll"><div class="wrap"><div class="plate rtime"><div class="rt-row"><div class="rt-main"><span class="pix">' + (pt ? 'DESAFIO DO DIA · ' : 'DAILY · ') + esc(o.dateLbl || '') + ' · ' + esc(c.name) + ' · ' + esc(car.name) + '</span><div class="big">' + fmtTime(o.t) + '</div><div class="sub">' + medalChip + delta + '<span class="chip">' + (pt ? 'Sequência: ' : 'Streak: ') + (o.streak || 1) + 'd</span></div></div>' + telBox + '</div></div>' +
          '<div style="max-width:520px;margin:10px auto 0;display:flex;flex-direction:column;gap:10px"><div class="panel pay"><h3 class="pix" style="color:var(--mute);margin:0 0 4px;font-weight:400">' + (pt ? 'Recompensas de hoje' : 'Today\'s rewards') + '</h3>' + (o.pay.length ? o.pay.map(p => '<div><span>' + esc(p[0]) + '</span><span class="num">+' + fmtCr(p[1]) + '</span></div>').join('') : '<div><span>' + (pt ? 'Prêmio de hoje já recebido' : 'Today\'s reward already claimed') + '</span><span class="num">+0</span></div>') + '<div><span>Total</span><span class="num">+' + fmtCr(o.credits) + ' CR</span></div></div>' + dblBtn + nudgeCardHtml() + '<p class="note" style="margin:0">' + nextM + '</p>' +
          '<div class="acts"><button type="button" class="btn go" data-a="daily">' + (pt ? 'Correr de novo' : 'Retry') + '</button><button type="button" class="btn" data-a="sharecard">' + (pt ? 'Cartão' : 'Card') + '</button>' + dailyRank + '<button type="button" class="btn" data-a="title">' + (pt ? 'Início' : 'Home') + '</button></div></div></div></div></section>';
      }
      let news = '';
      if (o.rallyJust) news += '<div class="news">' + esc(c.rally) + ' classified: P' + o.rallyPos + ' of 8.' + (o.unlockedNext ? ' ' + esc(COUNTRIES[st.ci + 1].name) + ' is now open.' : (o.rallyPos > UNLOCK_POS && st.ci + 1 < COUNTRIES.length ? ' You need top ' + UNLOCK_POS + ' to open ' + esc(COUNTRIES[st.ci + 1].name) + '.' : '')) + '</div>';
      else if (o.unlockedNext) news += '<div class="news">You are up to P' + o.rallyPos + '. ' + esc(COUNTRIES[st.ci + 1].name) + ' is now open.</div>';
      if (o.unlockedBonus) news += '<div class="news">Bonus stage unlocked: ' + esc(o.unlockedBonus.name) + '.</div>';
      if (o.champion) news += '<div class="news">You are the Dustline champion.</div>';
      const nxt = nextAfter(st);
      const stag = st.bonus ? 'BONUS' : 'SS' + (st.si + 1);
      return '<section class="screen">' + bar('Stage complete', 'rally') + '<div class="scroll"><div class="wrap"><div class="plate rtime"><div class="rt-row"><div class="rt-main"><span class="pix">' + stag + ' · ' + esc(st.name) + ' · ' + esc(c.name) + '</span><div class="big">' + fmtTime(o.t) + '</div><div class="sub">' + medalChip + delta + '<span class="chip">P' + o.stagePos + ' of 8</span></div></div>' + telBox + '</div></div>' + news +
        '<div class="res"><div class="panel side"><h3>Stage times</h3>' + boardRows(o.board, timeCells) + '</div><div style="display:flex;flex-direction:column;gap:10px"><div class="panel pay"><h3 class="pix" style="color:var(--mute);margin:0 0 4px;font-weight:400">Prize money</h3>' + o.pay.map(p => '<div><span>' + esc(p[0]) + '</span><span class="num">+' + fmtCr(p[1]) + '</span></div>').join('') + '<div><span>Total</span><span class="num">+' + fmtCr(o.credits) + ' CR</span></div></div>' + dblBtn + nudgeCardHtml() + '<p class="note" style="margin:0">' + nextM + (G.run && G.run.penalty ? ' · includes ' + G.run.penalty + 's of penalties' : '') + '</p>' +
        '<div class="acts">' + (o.champion || o.seasonDone ? '<button type="button" class="btn go" data-a="champ">Season finale</button>' : nxt ? '<button type="button" class="btn go" data-a="drive" data-v="' + esc(nxt.id) + '">Next stage<small>' + esc(nxt.name) + '</small></button>' : '<button type="button" class="btn go" data-a="rally" data-v="' + st.ci + '">Rally board</button>') + '<button type="button" class="btn" data-a="drive" data-v="' + esc(st.id) + '">Retry</button><button type="button" class="btn" data-a="sharecard">' + (LANG === 'pt' ? 'Cartão' : 'Card') + '</button></div></div></div></div></div></section>';
    },
    login(info) {
      const pt = LANG === 'pt', dNum = info.dayNum || 1;
      const days = LOGIN_REWARDS.map((cr, i) => {
        const n = i + 1, cls = n < dNum ? 'done' : n === dNum ? 'cur' : '';
        return '<div class="lday ' + cls + (n === 7 ? ' d7' : '') + '"><span>' + (pt ? 'Dia ' : 'Day ') + n + '</span><b>+' + fmtCr(cr) + ' CR</b>' + (n === 7 ? '<small style="color:var(--sun)">' + (pt ? '+ Pintura grátis' : '+ Free paint') + '</small>' : '') + '</div>';
      }).join('');
      const ad2x = typeof Ads !== 'undefined' && Ads.canReward()
        ? '<button type="button" class="btn sm adbtn" data-a="loginclaim2">' + (pt ? 'Resgatar 2× (+' + fmtCr(info.cr * 2) + ' CR · Vídeo)' : 'Claim 2× (+' + fmtCr(info.cr * 2) + ' CR · Video)') + '</button>' : '';
      return '<section class="screen"><div class="panel dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t">' +
        '<span class="pix" style="color:var(--sun)">' + (pt ? 'SEQUÊNCIA DE LOGIN · DIA ' : 'LOGIN STREAK · DAY ') + dNum + '/7</span>' +
        '<h2 id="dlg-t">' + (pt ? 'Recompensa Diária' : 'Daily Reward') + '</h2>' +
        '<div class="lgrid">' + days + '</div>' +
        '<button type="button" class="btn go" data-a="loginclaim">' + (pt ? 'Resgatar +' : 'Claim +') + fmtCr(info.cr) + ' CR</button>' + ad2x + '</div></section>';
    },
    champ() {
      const sb = seasonBoard(), win = sb.pos === 1;
      return '<section class="screen"' + artBgStyle('champ', 'linear-gradient(180deg,rgba(13,15,21,.55) 0%,rgba(13,15,21,.9) 70%)') + '>' + bar(win ? 'Champion' : 'Season complete', 'rallies', '<span></span>') + '<div class="scroll"><div class="wrap"><div class="gar"><div class="turn"><canvas id="turn" width="96" height="72"></canvas></div><div class="ginfo"><span class="pix" style="color:var(--hot)">Eight rallies · twenty-four stages</span><h3>' + (win ? 'You won the title' : 'P' + sb.pos + ' in the championship') + '</h3><p>' + (win ? 'Every country, every surface, quicker than all seven rivals. The gold medals are still out there if you want them.' : 'The season is run. Improve any rally result to climb the table and take the title.') + '</p><div class="acts"><button type="button" class="btn go" data-a="rallies">Championship</button></div></div></div><div class="panel side"><h3>Final standings</h3>' + boardRows(sb.rows, r => '<td class="t">' + r.pts + ' pts</td>') + '</div></div></div></section>';
    },
  };
  const AFTER = {
    profile() {
      const inp = $('tag-in'); if (!inp) return;
      const sync = () => {
        const clean = String(inp.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
        inp.value = clean;
        if (clean.length) { Save.d.tag = clean; Save.store(); }
      };
      inp.addEventListener('input', sync);
      inp.addEventListener('change', () => { if (!inp.value) { inp.value = 'BRA'; Save.d.tag = 'BRA'; Save.store(); } else sync(); });
    },
    garage() {
      const cv = $('turn'); if (!cv) return;
      let px = null;
      cv.addEventListener('pointerdown', (e) => { px = e.clientX; garDrag = 1.5; try { cv.setPointerCapture(e.pointerId); } catch (er) {} });
      cv.addEventListener('pointermove', (e) => { if (px == null) return; garAng += (e.clientX - px) * 0.022; px = e.clientX; garDrag = 1.5; });
      const up = () => { px = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    },
    rally(ci) { document.querySelectorAll('[data-mini]').forEach(cv => drawMini(cv, STAGE_BY_ID[cv.dataset.mini], 14, 4)); if ($('pickcar')) drawCar($('pickcar'), Save.d.car, Save.d.paint[Save.d.car] || 0, 0.5); },
    results(o) { const cv = $('telcv'); if (cv) drawTelemetry(cv, lastStage || (G.W && G.W.stage), o); },
    settings() {
      const v = $('vol');
      v.addEventListener('input', () => { set().vol = +v.value; Audio2.setVol(+v.value); });
      v.addEventListener('change', () => { set().vol = +v.value; Audio2.setVol(+v.value); Save.store(); });
      const mv = $('mvol');
      if (mv) {
        mv.addEventListener('input', () => { set().mvol = +mv.value; Audio2.setMusVol(+mv.value); });
        mv.addEventListener('change', () => { set().mvol = +mv.value; Audio2.setMusVol(+mv.value); Save.store(); });
      }
    },
  };
  // ----- the garage showcase: a dark rally box, a pool of light on the floor and the car turning in it -----
  let garTab = 'car', garAng = 0.6, garDrag = 0, _garBg = null;
  const garFx = { rev: 0, pulse: 0, pulseCol: '#ffd23f', p: [] };
  function garBg(W, H) {
    if (_garBg && _garBg.width === W && _garBg.height === H) return _garBg;
    const cv = makeCanvas(W, H), c = cv.getContext('2d'), fy = Math.round(H * 0.38);
    // back wall: dark steel panels, a red and yellow rally stripe, a tool board and a notice board
    c.fillStyle = '#16181e'; c.fillRect(0, 0, W, fy);
    for (let x = 0; x < W; x += 14) { c.fillStyle = '#1c1f27'; c.fillRect(x, 0, 13, fy - 4); c.fillStyle = '#111318'; c.fillRect(x + 13, 0, 1, fy - 4); }
    c.fillStyle = '#c2271e'; c.fillRect(0, fy - 8, W, 2); c.fillStyle = '#e8c234'; c.fillRect(0, fy - 6, W, 1);
    c.fillStyle = '#23262e'; c.fillRect(6, 5, 26, 14); c.fillStyle = '#7d828e'; for (let k = 0; k < 5; k++) c.fillRect(9 + k * 5, 8, 1, 8 - (k % 2) * 3);
    c.fillStyle = '#23262e'; c.fillRect(W - 30, 4, 22, 16); c.fillStyle = '#2f3440'; c.fillRect(W - 28, 6, 18, 12); c.fillStyle = '#b8a24a'; c.fillRect(W - 26, 8, 6, 2); c.fillRect(W - 26, 12, 10, 1); c.fillRect(W - 26, 15, 8, 1);
    c.fillStyle = '#0d0e12'; c.fillRect(0, fy - 4, W, 4);
    // floor: worn concrete with joints running toward the viewer
    c.fillStyle = '#25272c'; c.fillRect(0, fy, W, H - fy);
    for (let y = fy + 3, g = 3; y < H; y += g, g += 1) { c.fillStyle = '#202227'; c.fillRect(0, y, W, 1); }
    c.fillStyle = '#202227';
    for (let k = -6; k <= 6; k++) { const x0 = W / 2 + k * 9, x1 = W / 2 + k * 26; for (let y = fy; y < H; y++) { const t = (y - fy) / (H - fy); c.fillRect(Math.round(x0 + (x1 - x0) * t), y, 1, 1); } }
    c.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 40; i++) { const x = hashf(i, 1, 3) * W, y = fy + hashf(i, 2, 3) * (H - fy); c.fillRect(x | 0, y | 0, 2 + (i % 3), 1); }
    // the pool of light under the car, in hard steps like the rest of the pixel art
    const cx = W / 2, cy = H * 0.64;
    for (let r = 5; r >= 1; r--) { c.fillStyle = 'rgba(255,236,190,' + (0.05 + (5 - r) * 0.012).toFixed(3) + ')'; c.beginPath(); c.ellipse(cx, cy, r * 10, r * 10 * 0.42, 0, 0, TAU); c.fill(); }
    // the lamp hanging over it
    c.fillStyle = '#0d0e12'; c.fillRect(cx - 0.5, 0, 1, 6); c.fillStyle = '#3a3d46'; c.fillRect(cx - 6, 6, 12, 3); c.fillStyle = '#fff2c8'; c.fillRect(cx - 4, 9, 8, 1);
    const g = c.createRadialGradient(cx, H * 0.6, H * 0.3, cx, H * 0.6, W * 0.7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    return (_garBg = cv);
  }
  // over the painted workshop (assets/bg/garagem.webp, shown by CSS behind the canvas) only the lamp's pool of light and the dark edges are drawn
  let _garLight = null;
  function garLight(W, H) {
    if (_garLight && _garLight.width === W && _garLight.height === H) return _garLight;
    const cv = makeCanvas(W, H), c = cv.getContext('2d'), cx = W / 2, cy = H * 0.64;
    for (let r = 5; r >= 1; r--) { c.fillStyle = 'rgba(255,236,190,' + (0.04 + (5 - r) * 0.012).toFixed(3) + ')'; c.beginPath(); c.ellipse(cx, cy, r * 10, r * 10 * 0.42, 0, 0, TAU); c.fill(); }
    const g = c.createRadialGradient(cx, H * 0.6, H * 0.3, cx, H * 0.6, W * 0.7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    return (_garLight = cv);
  }
  // a quick burst when something is bought: sparks for parts, a mist in the new colour for paint
  function garBurst(kind, col) {
    const cv = $('turn'), W = cv ? cv.width : 192, H = cv ? cv.height : 124, S = W / 96, cx = W / 2, cy = H * 0.64;
    garFx.pulse = 0.5; garFx.pulseCol = col || (kind === 'up' ? '#ffd23f' : '#ffffff');
    for (let k = 0; k < (kind === 'up' ? 28 : 20); k++) {
      const a = Math.random() * TAU, sp = (20 + Math.random() * 50) * S;
      garFx.p.push(kind === 'up' ? { x: cx + Math.cos(a) * 8 * S, y: cy - 4 * S, vx: Math.cos(a) * sp, vy: (-20 - Math.random() * 40) * S, g: 90 * S, l: 0.5 + Math.random() * 0.3, c: k % 3 ? '#ffd23f' : '#ff8a3c', s: Math.round(S) }
        : { x: cx + (Math.random() - 0.5) * 30 * S, y: cy - 4 * S + (Math.random() - 0.5) * 10 * S, vx: Math.cos(a) * sp * 0.4, vy: (-8 - Math.random() * 10) * S, g: 0, l: 0.6 + Math.random() * 0.4, c: col || '#ffffff', s: Math.round(2 * S) });
    }
  }
  function drawGarage(cv, dt) {
    const c = cv.getContext('2d'), W = cv.width, H = cv.height, S = W / 96, id = CARS[garageIdx].id; c.imageSmoothingEnabled = false;
    // the light pool / pixel backdrop keep their 96-pixel art and are scaled up crisp to the HD showcase
    const H1 = Math.round(H / S);
    if (garageBgOk) { c.clearRect(0, 0, W, H); c.drawImage(garLight(96, H1), 0, 0, W, H); } else c.drawImage(garBg(96, H1), 0, 0, W, H);
    if (garDrag > 0) garDrag -= dt; else garAng += dt * 0.7;
    garFx.pulse = Math.max(0, garFx.pulse - dt);
    const rv0 = garFx.rev; garFx.rev = Math.max(0, rv0 - dt);
    const m = carModel(id, Save.d.paint[id] || 0, 0, custOf(id)), x = W / 2, y = Math.round(H * 0.64);
    const sc = m.hd ? (S >= 1.5 ? 1 : 0.5) : S;
    // revving: the body rocks on its springs with the torque, hardest at the top of the blip
    const rv = garFx.rev, kick = rv > 0 ? Math.sin(Math.min(1, (1.6 - rv) / 0.45) * Math.PI / 2) * Math.min(1, rv / 0.4) : 0;
    const jig = rv > 0 && Math.random() < kick ? (Math.random() < 0.5 ? -S : S) : 0;
    if (garFx.pulse > 0) { c.globalAlpha = garFx.pulse * 2 > 1 ? 1 : garFx.pulse * 2; c.strokeStyle = garFx.pulseCol; c.lineWidth = Math.max(1, S); const r = (10 + (0.5 - garFx.pulse) * 60) * S; c.beginPath(); c.ellipse(x, y, r, r * 0.42, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; }
    if (typeof drawContactShadow === 'function') drawContactShadow(c, m, x, y, garAng, 0, sc);
    c.globalAlpha = 0.45; drawStackShadowLive(c, m, x, y, garAng, 0, sc); c.globalAlpha = 1;
    drawStackLive(c, m, x + jig, y - (kick > 0.3 ? Math.round(S) : 0), garAng, { roll: kick * 0.05 * Math.sin(rv * 40), pitch: -kick * 0.06, scale: sc, spread: sc });
    // exhaust: smoke while revving, a pop of flame as the revs drop
    const hl = ((m.sw || 30) * sc) / 2 - S, ex = x - Math.cos(garAng) * hl, ey = y - Math.sin(garAng) * hl * SQ - 2 * S;
    if (rv > 0 && Math.random() < 0.5) garFx.p.push({ x: ex, y: ey, vx: (-Math.cos(garAng) * 14 + (Math.random() - 0.5) * 6) * S, vy: (-6 - Math.random() * 6) * S, g: 0, l: 0.7, c: '#6a6c74', s: Math.round(2 * S) });
    if (rv0 > 0.55 && rv <= 0.55) for (let k = 0; k < 9; k++) garFx.p.push({ x: ex, y: ey, vx: (-Math.cos(garAng) * (20 + Math.random() * 30) + (Math.random() - 0.5) * 16) * S, vy: (-Math.sin(garAng) * 12 - Math.random() * 10) * S, g: 30 * S, l: 0.16 + Math.random() * 0.12, c: k % 3 ? '#ffb030' : '#fff4b0', s: Math.round(S) });
    for (const p of garFx.p) { p.l -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; if (p.l > 0) { c.globalAlpha = p.s > S ? Math.min(0.6, p.l) : 1; c.fillStyle = p.c; c.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); } }
    c.globalAlpha = 1; garFx.p = garFx.p.filter(p => p.l > 0);
  }
  function nextAfter(st) {
    const c = st.country;
    for (let i = st.si + 1; i < c.stages.length; i++) if (stageUnlocked(c.stages[i])) return c.stages[i];
    if (st.ci + 1 < COUNTRIES.length && unlocked(st.ci + 1)) return COUNTRIES[st.ci + 1].stages[0];
    return null;
  }

  // ----- actions -----
  function act(a, v, el) {
    Audio2.init();
    switch (a) {
      case 'title': { const fromRes = screen === 'results' || screen === 'endres'; Audio2.back(); show('title'); if (fromRes && typeof Ads !== 'undefined') Ads.maybeInterstitial(); } break;
      case 'rallies': { const fromRes = screen === 'results' || screen === 'endres'; Audio2.click(); show('rallies'); if (fromRes && typeof Ads !== 'undefined') Ads.maybeInterstitial(); } break;
      case 'rally': { const fromRes = screen === 'results'; Audio2.click(); show('rally', v != null && v !== '' && !isNaN(+v) ? +v : curCountry); if (fromRes && typeof Ads !== 'undefined') Ads.maybeInterstitial(); } break;
      case 'locked': Audio2.deny(); toast('Finish top ' + UNLOCK_POS + ' in ' + COUNTRIES[+v - 1].name); break;
      case 'lockedb': Audio2.deny(); toast('Finish Rali Brasil to unlock'); break;
      case 'garage': Audio2.click(); show('garage', v || 'title'); break;
      case 'resback': Audio2.back(); if (!results && savedResults) results = savedResults; if (results) show(results.endless ? 'endres' : 'results', results); else show('title'); break;
      case 'openhelp': Audio2.click(); helpFrom = 'settings'; show('help', 'settings'); break;
      case 'gprev': Audio2.click(); garageIdx = (garageIdx + CARS.length - 1) % CARS.length; show('garage'); break;
      case 'gnext': Audio2.click(); garageIdx = (garageIdx + 1) % CARS.length; show('garage'); break;
      case 'gtab': if (garTab !== v) { garTab = v; Audio2.click(); show('garage'); } break;
      case 'grev': { const id = CARS[garageIdx].id; if (Audio2.rev) Audio2.rev(id); garFx.rev = 1.6; } break;
      case 'upg': { const id = CARS[garageIdx].id; if (!isOwned(id)) { Audio2.deny(); break; } const u = upOf(id), lv = u[v] || 0, cost = UP_COST[lv];
        if (!(lv < 3 && Save.d.credits >= cost)) { Audio2.deny(); break; }
        const buy = (disc) => { const c2 = Math.round(cost * (1 - disc)); Save.d.credits -= c2; Save.d.up = Save.d.up || {}; Save.d.up[id] = Object.assign(upOf(id), { [v]: lv + 1 }); Save.store(); if (typeof achCheck === 'function') achCheck(false); Audio2.buy(); if (Audio2.wrench) Audio2.wrench(); garBurst('up'); show('garage'); toast(disc ? (LANG === 'pt' ? 'Peça instalada: ' + Math.round(disc * 100) + '% de desconto' : 'Fitted: ' + Math.round(disc * 100) + '% off') : 'Upgrade fitted'); };
        buy(0);
      } break;
      case 'wpaint': { const id = CARS[garageIdx].id; if (!custBuy(id, 'paint', v)) break; el.querySelector('.cpr') && el.querySelector('.cpr').remove(); el.classList.remove('lock'); Save.d.paint[id] = +v; Save.store(); Audio2.spray ? Audio2.spray() : Audio2.click(); garBurst('paint', cssCol(CAR_BY_ID[id].paints[+v].body)); el.parentElement.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b === el); b.setAttribute('aria-pressed', String(b === el)); }); } break;
      case 'cust': { const id = CARS[garageIdx].id, k = el.dataset.k; if (!custBuy(id, k, v)) break; el.querySelector('.cpr') && el.querySelector('.cpr').remove(); Save.d.cust = Save.d.cust || {}; const cu = Save.d.cust[id] = Object.assign({}, Save.d.cust[id] || {}); cu[k] = k === 'stripe' ? v : +v; Save.store(); Audio2.click(); garBurst(k === 'rim' ? 'up' : 'paint'); if (k !== 'rim' && Audio2.spray) Audio2.spray(); el.parentElement.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b === el); b.setAttribute('aria-pressed', String(b === el)); }); } break;
      case 'gselect': Audio2.click(); Save.d.car = CARS[garageIdx].id; Save.store(); show('garage'); break;
      case 'gbuy': { const c = CARS[garageIdx]; if (Save.d.credits >= c.price) { Save.d.credits -= c.price; Save.d.owned[c.id] = 1; Save.d.car = c.id; Save.store(); if (typeof achCheck === 'function') achCheck(false); Audio2.buy(); show('garage'); } else Audio2.deny(); } break;
      case 'settings': Audio2.click(); confirmReset = false; show('settings', v || 'title'); break;
      case 'set': {
        const k = el.dataset.k; set()[k] = isNaN(+v) ? v : +v; if (k === 'stab') set().cassist = ({ 3: 2, 2: 1, 0: 0 })[+v]; if (k === 'gfx' && +v) { G.autoLow = false; G.carBaked = false; G.carSlowT = 0; } Save.store(); applySettings(); Audio2.click(); show('settings'); if (k === 'ctl' && v === 'tilt') startTilt(true);
      } break;
      case 'lang': Audio2.click(); set().lang = LANG === 'pt' ? 'en' : 'pt'; Save.store(); applySettings(); show('title'); break;
      case 'askerase': confirmReset = true; show('settings'); break;
      case 'noerase': confirmReset = false; show('settings'); break;
      case 'erase': Save.reset(); confirmReset = false; applySettings(); show('title'); toast('Progress erased'); break;
      case 'full': try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else $('stage').requestFullscreen().catch(() => toast('Full screen is not available here')); } catch (e) { toast('Full screen is not available here'); } break;
      case 'infpick': Audio2.click(); show('infpick'); break;
      case 'daily': Audio2.click(); if (steerMode() === 'tilt') startTilt(true); startDaily(); break;
      case 'endless': Audio2.click(); if (steerMode() === 'tilt') startTilt(true); startEndless(false); break;
      case 'fuga': Audio2.click(); if (steerMode() === 'tilt') startTilt(true); startEndless(true); break;
      case 'sharecard': Audio2.click(); shareResultCard(results || savedResults); break;
      case 'closecard': { const cm = $('card-modal'); if (cm) cm.remove(); } break;
      case 'endcopy': { const o = results || savedResults || {}, pt = LANG === 'pt';
        const txt = o.fuga
          ? 'Dustline Rally · ' + (pt ? 'Fuga' : 'Chase') + ' | ' + ((o.dist || 0) / 1000).toFixed(2).replace('.', pt ? ',' : '.') + ' km · ' + (o.evaded || 0) + (pt ? ' viaturas despistadas' : ' cruisers evaded') + ' ' + (pt ? 'com ' : 'in ') + (CAR_BY_ID[o.car] || CARS[0]).name
          : o.endless
            ? 'Dustline Rally · ' + (pt ? 'Estrada Sem Fim' : 'Endless Road') + ' | ' + ((o.dist || 0) / 1000).toFixed(2).replace('.', pt ? ',' : '.') + ' km ' + (pt ? 'com ' : 'in ') + (CAR_BY_ID[o.car] || CARS[0]).name + ' | ' + (pt ? 'Trecho: ' : 'Leg: ') + (o.leg || '')
            : (o.daily ? 'Dustline Rally · ' + (pt ? 'Desafio do Dia ' : 'Daily ') + (o.dateLbl || '') : 'Dustline Rally · ' + ((lastStage && lastStage.name) || '')) + ' | ' + fmtTime(o.t) + ' ' + (pt ? 'com ' : 'in ') + (CAR_BY_ID[o.car || Save.d.car] || CARS[0]).name;
        const ok = () => toast(pt ? 'Copiado! Cole no WhatsApp' : 'Copied!'), ask = () => prompt(pt ? 'Copiar recorde' : 'Copy record', txt);
        try { navigator.clipboard.writeText(txt).then(ok, ask); } catch (e) { try { ask(); } catch (e2) { /* nothing */ } } } break;
      case 'drive': Audio2.click(); if (steerMode() === 'tilt') startTilt(true); if (!Save.d.seen.help4) { Save.d.seen.help4 = 1; Save.store(); } startStage(v); break;
      case 'go': Save.d.seen.help4 = 1; Save.store(); startStage(v); break;
      case 'helpback': Audio2.back(); show(helpFrom === 'rally' ? 'rally' : (helpFrom || 'title'), helpFrom === 'rally' ? curCountry : undefined); break;
      case 'resume': resume(); break;
      case 'pause': if (settingsFrom === 'pause') { show('pause'); } break;
      case 'restart': if (G.run && G.run.end) startEndless(!!G.run.end.fuga); else if (G.W && G.W.stage && G.W.stage.daily) startDaily(); else startStage(G.W.stage.id); break;
      case 'quit': wake(false); clearDust(); if (typeof endCleanup === 'function') endCleanup(); $('hud').classList.remove('endless', 'fuga'); if (G.run && G.run.end) show('infpick'); else if (G.W.stage.daily) show('title'); else if (G.W.stage.free) show('freepick'); else show('rally', G.W.stage.ci); break;
      case 'profile': Audio2.click(); show('profile'); break;
      case 'free': Audio2.click(); show('freepick'); break;
      case 'freego': Audio2.click(); v = v || 'br0'; if (!Save.d.seen.help4) { Save.d.seen.help4 = 1; Save.store(); } startStage(v); break;
      case 'champ': Audio2.medal(3); show('champ'); break;
      case 'revivego': {
        const run = G.run;
        if (!run || !run.end || typeof Ads === 'undefined') break;
        Audio2.click();
        Ads.revive(run).then((ok) => {
          if (ok) { show(''); $('hud').hidden = false; wake(true); toast(LANG === 'pt' ? 'Segunda Chance! +60% integridade' : 'Second Chance! +60% integrity'); }
          else if (typeof endFinalize === 'function') { show(''); endFinalize(run, FX); }
        });
      } break;
      case 'reviveno': {
        const run = G.run;
        Audio2.back(); show('');
        if (run && run.end && typeof endFinalize === 'function') endFinalize(run, FX);
      } break;
      case 'addouble': {
        const o = results || savedResults;
        if (!o || typeof Ads === 'undefined') break;
        Audio2.click();
        Ads.doubleCredits(o).then((added) => {
          if (added > 0) { Audio2.buy(); show(o.endless ? 'endres' : 'results', o); toast((LANG === 'pt' ? 'Prêmio dobrado! +' : 'Prize doubled! +') + fmtCr(added) + ' CR'); }
        });
      } break;
      case 'adboost': {
        if (typeof Ads === 'undefined') break;
        Audio2.click();
        Ads.garageBoost().then((added) => {
          if (added > 0) { Audio2.buy(); show('garage'); toast('+' + fmtCr(added) + ' CR'); }
        });
      } break;
      case 'buynoads': {
        if (typeof Ads === 'undefined') break;
        Audio2.click();
        Ads.buyNoAds().then((ok) => {
          if (ok) { Audio2.medal(3); show(screen); toast(LANG === 'pt' ? 'Obrigado pelo apoio! Sem Anúncios ativo.' : 'Thank you! No-Ads Supporter active.'); }
        });
      } break;
      case 'adprivacy': if (typeof Ads !== 'undefined') Ads.showPrivacyOptions(); break;
      case 'rank': if (typeof PlayServices !== 'undefined') PlayServices.showLeaderboard(v || 'endless'); break;
      case 'loginclaim': {
        const res = typeof claimLoginReward === 'function' ? claimLoginReward(1) : null;
        if (res) { Audio2.buy(); show('title'); toast('+' + fmtCr(res.cr) + ' CR' + (res.unlockedLbl ? ' · ★ ' + res.unlockedLbl : '')); }
        else show('title');
      } break;
      case 'loginclaim2': {
        if (typeof Ads === 'undefined' || !Ads.canReward()) break;
        Audio2.click();
        Ads.showRewarded('login2x').then((ok) => {
          const res = typeof claimLoginReward === 'function' ? claimLoginReward(ok ? 2 : 1) : null;
          if (res) { Audio2.buy(); show('title'); toast('+' + fmtCr(res.cr) + ' CR' + (res.unlockedLbl ? ' · ★ ' + res.unlockedLbl : '')); }
          else show('title');
        });
      } break;
    }
  }
  function applySettings() {
    const s = set(); ctlFix(s);
    LANG = s.lang || (/^pt/i.test(navigator.language || '') ? 'pt' : 'en');
    document.documentElement.lang = LANG === 'pt' ? 'pt-BR' : 'en'; Audio2.setLang();
    { const pt = LANG === 'pt'; $('h-wrong').textContent = pt ? 'Contramão' : 'Wrong way'; $('h-reset').textContent = pt ? 'Resetar' : 'Reset'; $('h-pause').setAttribute('aria-label', pt ? 'Pausar' : 'Pause'); }
    Audio2.setVol(s.vol); Audio2.setMusVol(s.mvol == null ? 0.7 : s.mvol); Audio2.setMusic(s.music);
    cam.fixed = s.cam === 'fixed'; cam.tight = s.cam === 'tight'; V.quality = (s.gfx && !G.autoLow) ? 1 : 0; PACE = +s.pace || 1;
    $('h-unit').textContent = s.mph ? 'mph' : 'km/h';
    const sm = steerMode();
    if (sm === 'tilt') startTilt(false); else stopTilt();
  }
  function toAttract(keepRes) {
    if (typeof freeReset === 'function') freeReset();
    if (typeof endCleanup === 'function') endCleanup();
    clearDust();
    G.attract = true; G.run = makeRun(G.W, 'onca', 0); G.ghost = null; G.ghostRec = null; G.ghostBot = null; G.state = 'attract'; debris.length = 0; if (!keepRes) results = null;
    $('hud').hidden = true; $('hud').classList.remove('endless', 'fuga', 'free');
  }
  function startStage(id) {
    const st = STAGE_BY_ID[id];
    if (!st) return;
    if (st.bonus && !stageUnlocked(st)) { Audio2.deny(); toast('Finish Rali Brasil to unlock'); return; }
    if (typeof endCleanup === 'function') endCleanup();
    clearDust();
    lastStage = st; results = null; savedResults = null;
    show(''); $('hud').hidden = true;
    $('hud').classList.remove('endless', 'fuga');
    $('hud').classList.toggle('free', !!st.free);
    const stag = st.bonus ? T('BONUS') : 'SS' + (st.si + 1);
    Audio2.music(false); Audio2.silence();
    const curMedal = (Save.d.best[id] && Save.d.best[id].medal) || 0;
    const gs = set().ghost, gMode = (gs === 0 || gs === '0' || gs === false) ? 'off' : gs === 'best' ? 'best' : 'medal';
    let g = null, medalGhost = 0;
    if (!st.free && gMode !== 'off') {
      const savedG = Save.ghost(id);
      if (gMode === 'best') { g = savedG; if (!g && curMedal < 4) medalGhost = curMedal + 1; }
      else { if (curMedal < 4) medalGhost = curMedal + 1; else g = savedG; }
    }
    const done = () => {
      $('loading').hidden = true; $('hud').hidden = false; if (!st.free && set().rmus) setTimeout(() => { if (G.state === 'race' && screen === '') Audio2.music(true, 'race'); }, 300);
      noteIdx = 0; saidTo = -1; voiced = -1; noteKey = ''; lastSurf = -1; surfT = 0; deltaT = 0;
      $('h-notes').innerHTML = ''; $('h-delta').hidden = true; $('h-count').hidden = true; $('h-wrong').hidden = true; $('h-reset').hidden = true; if ($('h-hp')) $('h-hp').hidden = true;
      $('h-ss').textContent = st.free ? T('Free roam') + ' · ' + st.name : stag + ' ' + st.name;
      // split ticks + critical hairpin/jump markers on the progress bar
      populateProgMarks(G.W.track);
      { const S = st.free ? 132 : 84, hm = $('h-map'); hm.width = hm.height = S; hm.style.width = hm.style.height = S + 'px'; mapBase = makeCanvas(S, S); mapBase.info = drawMini(mapBase, st, 8, 2); mapBase.S = S; if (st.free) freeMapMarks(mapBase, G.W); }
      applySettings();
      G.W.bakedAll = true;
      stuckT = 0;
      if (steerMode() === 'tilt') { an.tiltZero = an.tiltRaw; }
      wake(true);
    };
    const opts = { ghost: st.free ? null : g, medalGhost, mode: st.free ? 'free' : undefined };
    if (!st.free && typeof quickRestartStage === 'function' && quickRestartStage(id, Save.d.car, Save.d.paint[Save.d.car] || 0, opts)) {
      done();
      return;
    }
    $('l-ss').textContent = st.free ? T('Free roam') + ' · ' + T('No clock') : T(st.country.rally) + ' · ' + stag + ' · ' + fmt1(kmOf(miniOf(st).len)) + ' km · ' + T(TOD_NAME[st.tod]) + ' · ' + T(WX_NAME[st.weather]);
    $('l-name').textContent = st.name; $('l-blurb').textContent = T(st.blurb); $('l-perk').textContent = perkLine(Save.d.car, st); $('l-bar').style.width = '0'; setLoadBg(loadBgOf(st)); $('loading').hidden = false;
    loadStage(id, Save.d.car, Save.d.paint[Save.d.car] || 0, opts).then(done);
  }
  function startDaily() {
    if (typeof endCleanup === 'function') endCleanup();
    clearDust();
    const st = dailyStage(null, { skipPar: true }), pt = LANG === 'pt';
    lastStage = st; results = null; savedResults = null;
    show(''); $('hud').hidden = true; $('hud').classList.remove('endless', 'fuga', 'free');
    Audio2.music(false); Audio2.silence();
    const dr = Save.d.dailyRun || {}, curMedal = dr.day === st.day ? (dr.medal || 0) : 0;
    const gs = set().ghost, medalGhost = (gs === 0 || gs === '0' || gs === false) ? 0 : (curMedal < 4 ? curMedal + 1 : 4);
    const done = () => {
      $('loading').hidden = true; $('hud').hidden = false;
      if (set().rmus) setTimeout(() => { if (G.state === 'race' && screen === '') Audio2.music(true, 'race'); }, 300);
      noteIdx = 0; saidTo = -1; voiced = -1; noteKey = ''; lastSurf = -1; surfT = 0; deltaT = 0;
      $('h-notes').innerHTML = ''; $('h-delta').hidden = true; $('h-count').hidden = true; $('h-wrong').hidden = true; $('h-reset').hidden = true; if ($('h-hp')) $('h-hp').hidden = true;
      $('h-ss').textContent = (pt ? 'Desafio · ' : 'Daily · ') + st.country.name;
      populateProgMarks(G.W.track);
      { const S = 84, hm = $('h-map'); hm.width = hm.height = S; hm.style.width = hm.style.height = S + 'px'; mapBase = makeCanvas(S, S); mapBase.info = drawMini(mapBase, st, 8, 2); mapBase.S = S; }
      applySettings(); G.W.bakedAll = true; stuckT = 0;
      if (steerMode() === 'tilt') an.tiltZero = an.tiltRaw;
      wake(true);
    };
    if (PARS[st.id] > 0 && typeof quickRestartStage === 'function' && quickRestartStage(st.id, st.dailyCar, 0, { medalGhost, stock: true })) {
      done();
      return;
    }
    $('l-ss').textContent = (pt ? 'Desafio do Dia · ' : 'Daily Challenge · ') + st.dateLbl + ' · ' + st.country.name + ' · ' + T(TOD_NAME[st.tod]) + ' · ' + T(WX_NAME[st.weather]);
    $('l-name').textContent = st.name; $('l-blurb').textContent = st.blurb; $('l-perk').textContent = perkLine(st.dailyCar, st);
    $('l-bar').style.width = '5%'; $('l-text').textContent = pt ? 'Preparando pista do dia' : 'Preparing daily track'; setLoadBg(loadBgOf(st)); $('loading').hidden = false;
    setTimeout(() => {
      if (typeof dailyEnsurePar === 'function') dailyEnsurePar(st);
      loadStage(st.id, st.dailyCar, 0, { medalGhost, stock: true }).then(done);
    }, 16);
  }
  // ---- Estrada Sem Fim "Volta ao Mundo" & Modo Fuga ----
  function startEndless(isFuga) {
    if (typeof endCleanup === 'function') endCleanup(); results = null; clearDust();
    const fuga = !!isFuga, pt = LANG === 'pt';
    const seed = (Date.now() & 0x7fffffff) >>> 0;
    const E = {
      rng: mulberry32(seed), base: 0, legs: 0, left: 0, dust: -220, kmSaid: 0, lvSaid: 1, countriesVisited: 1, targetTod: 'day',
      best: fuga ? ((Save.d.fuga && Save.d.fuga.best) || 0) : ((Save.d.inf && Save.d.inf.best) || 0),
      passed: 0, lastName: '', recSaid: false,
      fuga, cops: [], evaded: 0, bustT: 0, lostT: 0, spawnCd: 0, maxSeen: 1, nearCops: 0,
    };
    for (const k in STAGE_BY_ID) if (/^end\d+$/.test(k)) delete STAGE_BY_ID[k];
    E.seed = seed; E.L = {}; E.tod = { amb: null }; const st = endStage(E, 0); STAGE_BY_ID[st.id] = st; E.lastName = st.sub; E.lastLook = st.sub; lastStage = st;
    show(''); $('hud').hidden = true; $('hud').classList.remove('free'); $('hud').classList.add('endless'); $('hud').classList.toggle('fuga', fuga);
    if (fuga) {
      $('l-ss').textContent = pt ? 'Modo Fuga · Perseguição' : 'Chase Mode · Police Pursuit';
      $('l-name').textContent = pt ? 'Fuga' : 'Chase';
      $('l-blurb').textContent = pt ? 'Fuja das viaturas pela estrada sem fim. Use os atalhos de terra para despistar a polícia e não fique cercado por 3 s!' : 'Outrun the police cruisers on the endless road. Take dirt shortcuts to shake them off and do not get boxed in for 3 s!';
    } else {
      $('l-ss').textContent = pt ? 'Estrada Sem Fim · Volta ao Mundo' : 'Endless Road · World Tour';
      $('l-name').textContent = pt ? 'Volta ao Mundo' : 'World Tour';
      $('l-blurb').textContent = pt ? 'Começa fácil no Brasil e passa pelos 8 países, ficando cada vez mais difícil. Fuja da poeira, aproveite os portões bônus e arcos de reparo.' : 'Starts easy in Brazil and tours all 8 countries, getting harder every kilometre. Outrun the dust, hit bonus gates and repair arches.';
    }
    $('l-perk').textContent = perkLine(Save.d.car, null);
    $('l-bar').style.width = '0'; setLoadBg(fuga ? 'fuga' : 'sem-fim'); $('loading').hidden = false; Audio2.music(false); Audio2.silence();
    loadStage(st.id, Save.d.car, Save.d.paint[Save.d.car] || 0, {}).then(() => {
      G.run.end = E; G.run.mode = 'endless';
      if (fuga && typeof policeCarModel === 'function') policeCarModel();
      if (fuga && typeof fugaInitLeg === 'function') fugaInitLeg(E, G.W.track, G.W);
      $('loading').hidden = true; $('hud').hidden = false;
      if (set().rmus) setTimeout(() => { if (G.state === 'race' && screen === '') Audio2.music(true, 'race'); }, 300);
      endLegUI(st); applySettings(); G.W.bakedAll = true; stuckT = 0; if (steerMode() === 'tilt') an.tiltZero = an.tiltRaw; wake(true);
    });
  }
  function endLegUI(st) {
    noteIdx = 0; saidTo = -1; voiced = -1; noteKey = ''; lastSurf = -1; surfT = 0; deltaT = 0;
    $('h-notes').innerHTML = ''; $('h-delta').hidden = true; $('h-wrong').hidden = true; $('h-reset').hidden = true; populateProgMarks(G.W.track);
    for (const k in _mini) if (/^end\d+$/.test(k) && k !== st.id) delete _mini[k];
    const S = 84, hm = $('h-map'); hm.width = hm.height = S; hm.style.width = hm.style.height = S + 'px'; mapBase = makeCanvas(S, S); mapBase.info = drawMini(mapBase, st, 8, 2); mapBase.S = S;
  }
  U.endLeg = (run, bonus, st) => {
    const E = run.end, pt = LANG === 'pt'; E.lastName = st.sub; endLegUI(st);
    if (E.countryChanged) {
      const cName = pt ? T(st.country.name) : st.country.name;
      toast((pt ? 'Bem-vindo: ' : 'Welcome to ') + cName + '!');
      Audio2.chime && Audio2.chime();
      U.haptic(25);
    } else if (st.repairArch) {
      toast(pt ? 'Arco de reparo! +35% integridade' : 'Repair arch! +35% integrity');
      Audio2.buy && Audio2.buy();
    } else if (E.lastLook !== st.sub) {
      if (E.lastLook) toast(st.sub);
    }
    E.lastLook = st.sub;
  };
  U.endOver = (run) => { wake(false); results = endBank(run); $('h-notes').innerHTML = ''; noteKey = ''; toast(endCause(run.end && run.end.cause)); };
  U.endRevive = (run) => { wake(false); Audio2.silence(); show('revive', run); };
  function endCause(c) { const pt = LANG === 'pt'; return c === 'busted' ? (pt ? 'PRESO!' : 'BUSTED!') : c === 'dust' ? (pt ? 'A poeira te pegou!' : 'The dust caught you!') : c === 'lost' ? (pt ? 'Perdeu a estrada!' : 'Lost the road!') : c === 'water' ? (pt ? 'Atolou no rio!' : 'Stuck in the river!') : (pt ? 'Bateu!' : 'Crashed!'); }
  function endHud(run) {
    const E = run.end, dist = endDist(run), pt = LANG === 'pt', kmVal = dist / 1000, km = kmVal.toFixed(2).replace('.', pt ? ',' : '.');
    const ht = $('h-time');
    if (E.fuga) {
      const nc = E.cops ? E.cops.length : 0, w = typeof fugaWanted === 'function' ? fugaWanted(dist) : 1;
      const stars = '★'.repeat(w) + '☆'.repeat(5 - w);
      $('h-ss').textContent = km + ' km · ' + (pt ? 'Viaturas: ' : 'Police: ') + nc;
      const dv = $('h-dust');
      if (dv) dv.style.opacity = run.state === 'run' && (E.bustT > 0.1 || E.nearCops > 0) ? clamp(0.28 + (E.bustT || 0) / 3 * 0.65, 0, 0.92).toFixed(2) : '0';
      if (E.bustT > 0.25 && run.state === 'run') {
        ht.textContent = (pt ? 'PRESO ' : 'BUSTED ') + Math.max(0.1, 3 - E.bustT).toFixed(1) + 's';
        ht.classList.add('low');
      } else {
        ht.textContent = (pt ? 'PROCURADO ' : 'WANTED ') + stars;
        ht.classList.toggle('low', w >= 4);
      }
      if (E.best > 0 && !E.recSaid && dist > E.best) { E.recSaid = true; toast(pt ? 'NOVO RECORDE!' : 'NEW RECORD!'); Audio2.medal && Audio2.medal(3); }
      return;
    }
    const lv = typeof endLevel === 'function' ? endLevel(kmVal) : 1;
    const cName = run.W && run.W.country ? (pt ? T(run.W.country.name) : run.W.country.name) : '';
    $('h-ss').textContent = km + ' km · ' + (cName ? cName + ' · ' : '') + (pt ? 'Nv ' : 'Lv ') + lv;
    const gap = dist - E.dust;
    { const dv = $('h-dust'); if (dv) dv.style.opacity = run.state === 'run' && (gap < 80 || E.surgeT > 0) ? Math.max(E.surgeT > 0 ? 0.35 : 0, 1 - Math.max(0, gap) / 80).toFixed(2) : '0'; }
    if (gap < 80 && run.state === 'run') { ht.textContent = (pt ? 'Poeira a ' : 'Dust ') + Math.max(0, Math.round(gap)) + ' m'; ht.classList.add('low'); }
    else if (E.surgeT > 0 && run.state === 'run') { ht.textContent = (pt ? 'RAJADA ' : 'SURGE ') + Math.ceil(E.surgeT) + 's'; ht.classList.add('low'); }
    else { ht.textContent = fmtTime(run.t); ht.classList.remove('low'); }
    if (lv > (E.lvSaid || 1)) { E.lvSaid = lv; toast((pt ? 'Nível ' : 'Level ') + lv + (pt ? ' · Mais difícil!' : ' · Harder road!')); U.haptic(20); }
    if (Math.floor(dist / 1000) > (E.kmSaid || 0)) { E.kmSaid = Math.floor(dist / 1000); toast(E.kmSaid + ' km'); U.haptic(25); Audio2.cp ? Audio2.cp() : Audio2.buy(); }
    for (const r of END_RIVALS) if (!r._p && dist >= r[0] * 1000 && E.passed < END_RIVALS.indexOf(r) + 1) { E.passed = END_RIVALS.indexOf(r) + 1; toast((pt ? 'Passou ' : 'Passed ') + r[1] + '! ' + r[0].toFixed(1).replace('.', pt ? ',' : '.') + ' km'); U.haptic(20); }
    if (E.best > 0 && !E.recSaid && dist > E.best) { E.recSaid = true; toast(pt ? 'NOVO RECORDE!' : 'NEW RECORD!'); Audio2.medal && Audio2.medal(3); }
  }
  function pause() {
    if (G.state !== 'race' || G.run.state === 'done') return;
    G.state = 'paused';
    for (const k in keys) keys[k] = false;
    clearTouch(); clearDust();
    Audio2.silence(); show('pause'); wake(false);
  }
  function resume() {
    if (G.state !== 'paused') return;
    show(''); G.state = 'race'; G.last = 0; G.acc = 0;
    if (set().rmus && !(G.W && G.W.stage && G.W.stage.free)) Audio2.music(true, 'race');
    wake(true); if (steerMode() === 'tilt') an.tiltZero = an.tiltRaw;
  }
  // keep the phone's screen awake while driving
  async function wake(on) {
    wantWake = !!on;
    try {
      if (on) {
        if (!wakeLock && navigator.wakeLock && !document.hidden) {
          const w = await navigator.wakeLock.request('screen');
          if (!wantWake || document.hidden) { try { await w.release(); } catch (e) { /* already released */ } return; }
          wakeLock = w;
          w.addEventListener('release', () => { if (wakeLock === w) wakeLock = null; });
        }
      } else if (wakeLock) {
        const w = wakeLock; wakeLock = null; await w.release();
      }
    } catch (e) { wakeLock = null; /* not allowed here: the game works without it */ }
  }
  // tilt steering: the phone is the wheel. Reads the device's orientation and turns it into -1..1
  function onTilt(e) {
    if (e.gamma == null && e.beta == null) return;
    an.tiltSeen = true;
    const so = window.screen && window.screen.orientation, a = (so && so.angle != null) ? so.angle : (window.orientation || 0);
    const raw = a === 90 ? e.beta : (a === -90 || a === 270) ? -e.beta : a === 180 ? -e.gamma : e.gamma;
    an.tiltRaw = raw || 0;
  }
  function stopTilt() { if (!an.tiltOn) return; window.removeEventListener('deviceorientation', onTilt); an.tiltOn = false; }
  function startTilt(fromTap) {
    if (an.tiltOn) return;
    const go = () => {
      an.tiltOn = true; window.addEventListener('deviceorientation', onTilt);
      setTimeout(() => { if (!an.tiltSeen && set().ctl === 'tilt') { set().ctl = 'sides'; Save.store(); stopTilt(); applySettings(); if (screen === 'settings') show('settings'); toast('Tilt steering does not work on this device. Using Sides'); } else if (an.tiltSeen) an.tiltZero = an.tiltRaw; }, 1500);
    };
    try {
      if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') {
        if (!fromTap) return; // iPhone asks once, and only from a tap
        DeviceOrientationEvent.requestPermission().then(r => { if (r === 'granted') go(); else { set().ctl = 'sides'; Save.store(); applySettings(); if (screen === 'settings') show('settings'); toast('Tilt steering does not work on this device. Using Sides'); } }).catch(() => go());
      } else go();
    } catch (e) { go(); }
  }

  // ----- HUD -----
  function arrowSVG(n) {
    if (n.kind !== 'turn') {
      const p = n.kind === 'jump' ? 'M6 30 Q22 2 38 30' : n.kind === 'water' ? 'M4 20q5-7 9 0t9 0 9 0 9 0M4 30q5-7 9 0t9 0 9 0 9 0' : n.kind === 'bridge' ? 'M4 16h36M4 30h36M12 16v14M22 16v14M32 16v14' : 'M8 8h28v28H8z';
      return '<svg viewBox="0 0 44 44"><path d="' + p + '" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
    const deg = n.hp ? 172 : n.sq ? 90 : [150, 115, 85, 60, 38, 20][n.sev - 1], a = deg * Math.PI / 180, d = n.dir;
    // stem up, then an arc toward the turn
    const r = n.hp ? 8 : 12, cx = 22 + d * r - d * (n.hp ? 4 : 0), y0 = 24;
    const ex = cx - d * r * Math.cos(a), ey = y0 - r * Math.sin(a);
    const tx = d * Math.sin(a), ty = -Math.cos(a); // direction at the end
    const hx = ex + tx * 9, hy = ey + ty * 9;
    const sx = cx - d * r;
    return '<svg viewBox="0 0 44 44"><path d="M' + sx + ' 40V' + y0 + 'A' + r + ' ' + r + ' 0 0 ' + (d > 0 ? 1 : 0) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1) + 'L' + hx.toFixed(1) + ' ' + hy.toFixed(1) + '" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M' + (hx + tx * 7).toFixed(1) + ' ' + (hy + ty * 7).toFixed(1) + 'L' + (hx - ty * 7).toFixed(1) + ' ' + (hy + tx * 7).toFixed(1) + 'L' + (hx + ty * 7).toFixed(1) + ' ' + (hy - tx * 7).toFixed(1) + 'z" fill="currentColor"/></svg>';
  }
  function populateProgMarks(tr) {
    const pr = $('h-prog'); if (!pr || !tr) return;
    pr.querySelectorAll('b, .mk-hp, .mk-jp').forEach(el => el.remove());
    const span = Math.max(1, tr.finishI - tr.startI);
    for (const s of tr.splits) { const b = document.createElement('b'); b.style.left = ((s - tr.startI) / span * 100) + '%'; pr.appendChild(b); }
    let lastHp = -999;
    for (let i = tr.startI + 8; i < tr.finishI - 8; i++) {
      if (Math.abs(tr.k[i]) >= 1 / 70 && i - lastHp >= 26) {
        let j = i; while (j < tr.finishI - 8 && Math.abs(tr.k[j]) >= 1 / 78) j++;
        const mid = (i + j) * 0.5;
        const m = document.createElement('i'); m.className = 'mk-hp'; m.style.left = ((mid - tr.startI) / span * 100).toFixed(2) + '%';
        pr.appendChild(m); lastHp = j; i = j;
      }
    }
    if (tr.marks) {
      for (const mk of tr.marks) {
        if (mk.t === 'jump' && mk.i > tr.startI && mk.i < tr.finishI) {
          const m = document.createElement('i'); m.className = 'mk-jp'; m.style.left = ((mk.i - tr.startI) / span * 100).toFixed(2) + '%';
          pr.appendChild(m);
        }
      }
    }
  }
  function noteCard(n, cls) {
    const col = n.kind === 'turn' ? SEV_COL[n.hp ? 1 : n.sev] : n.kind === 'finish' ? '#ffffff' : '#ffd23f';
    const crit = !cls && (n.kind === 'turn' ? (n.hp || n.sq || n.sev <= 2) : (n.kind === 'jump' || n.kind === 'water'));
    let big, small = '';
    if (n.kind === 'turn') { big = n.hp ? 'HP' : n.sq ? 'SQ' : String(n.sev); small = (n.dir < 0 ? 'left' : 'right') + (n.long ? ' long' : '') + (n.hp ? ' hairpin' : n.sq ? ' square' : ''); }
    else { big = ({ jump: 'Crest', water: 'Water', bridge: 'Bridge', finish: 'Finish' })[n.kind]; }
    return '<div class="pn ' + (cls || '') + (crit ? ' crit' : '') + '" style="--c:' + col + '">' + (n.kind === 'finish' ? '' : arrowSVG(n)) + '<div>' + T(big) + (small ? '<small>' + T(small) + '</small>' : '') + '</div></div>';
  }
  // ----- shareable result card (offline PNG) -----
  function flagColors(cid) {
    const f = typeof FLAGS !== 'undefined' && FLAGS[cid];
    if (!f) return ['#ff5a1f', '#f2c230', '#f3f0e6'];
    let cols = f[0].slice();
    if (f[2] != null && cols.length < 3) cols = cols.length === 1 ? [cols[0], f[2], cols[0]] : [cols[0], f[2], cols[1]];
    return cols.map(cssCol);
  }
  function openCardModal(dataUrl) {
    const pt = LANG === 'pt', prev = $('card-modal'); if (prev) prev.remove();
    const m = document.createElement('div'); m.id = 'card-modal'; m.className = 'cmodal';
    m.innerHTML = '<div class="panel dlg" role="dialog" aria-modal="true"><img src="' + dataUrl + '" alt="Dustline Rally card"><p class="note" style="margin:6px 0 10px">' + (pt ? 'Tire um print para compartilhar seu cartão ou copie o texto.' : 'Take a screenshot to share your card or copy the text.') + '</p><div class="acts"><button type="button" class="btn" data-a="endcopy">' + (pt ? 'Copiar texto' : 'Copy text') + '</button><button type="button" class="btn go" data-a="closecard">' + (pt ? 'Fechar' : 'Close') + '</button></div></div>';
    $('ui').appendChild(m);
  }
  function shareResultCard(o) {
    const pt = LANG === 'pt';
    if (!o) { toast(pt ? 'Nada para compartilhar' : 'Nothing to share'); return; }
    try {
      const Wc = 640, Hc = 360, cv = makeCanvas(Wc, Hc), c = cv.getContext('2d');
      const st = lastStage || (G.W && G.W.stage), carId = o.car || Save.d.car, car = CAR_BY_ID[carId] || CARS[0];
      const disp = '"Saira Extra Condensed", sans-serif', body = '"Barlow Semi Condensed", sans-serif', pix = '"Silkscreen", monospace';
      // background: dark rally gradient with a diagonal accent stripe
      const g = c.createLinearGradient(0, 0, Wc, Hc); g.addColorStop(0, '#15171c'); g.addColorStop(1, '#2a1a12'); c.fillStyle = g; c.fillRect(0, 0, Wc, Hc);
      // the country's painted backdrop behind the card, once it has loaded
      const bgIm = artImg(assetUrl('assets/bg/' + loadBgOf(st || { country: { id: o.countryId || 'br' } }) + '.webp'));
      if (bgIm) {
        c.save(); c.globalAlpha = 0.36; c.drawImage(bgIm, 0, 0, Wc, Hc); c.restore();
        const ov = c.createLinearGradient(0, 0, Wc, 0); ov.addColorStop(0, 'rgba(17,19,26,0.88)'); ov.addColorStop(0.62, 'rgba(17,19,26,0.45)'); ov.addColorStop(1, 'rgba(17,19,26,0.18)');
        c.fillStyle = ov; c.fillRect(0, 0, Wc, Hc);
      }
      c.fillStyle = 'rgba(255,90,31,0.85)'; c.beginPath(); c.moveTo(Wc * 0.58, 0); c.lineTo(Wc * 0.70, 0); c.lineTo(Wc * 0.50, Hc); c.lineTo(Wc * 0.38, Hc); c.closePath(); c.fill();
      c.fillStyle = 'rgba(242,194,48,0.85)'; c.beginPath(); c.moveTo(Wc * 0.72, 0); c.lineTo(Wc * 0.75, 0); c.lineTo(Wc * 0.55, Hc); c.lineTo(Wc * 0.52, Hc); c.closePath(); c.fill();
      // country colour band from FLAGS
      const cid = o.countryId || (o.endless ? 'br' : (st && st.country && st.country.id) || 'br');
      const fc = flagColors(cid);
      for (let i = 0; i < fc.length; i++) { c.fillStyle = fc[i]; c.fillRect(0, i * 6, Wc, 6); }
      // pixel-art car, drawn small and scaled up crisp
      const sc = makeCanvas(192, 124); drawCar(sc, carId, Save.d.paint[carId] || 0, -0.5);
      c.imageSmoothingEnabled = false; c.drawImage(sc, Wc - 192 * 1.6 - 10, Hc - 124 * 1.6 - 30, 192 * 1.6, 124 * 1.6);
      // texts
      c.textBaseline = 'alphabetic'; c.fillStyle = '#f3f0e6';
      const title = o.daily ? ((pt ? 'DESAFIO DO DIA · ' : 'DAILY CHALLENGE · ') + (o.dateLbl || '')) : o.endless ? (o.fuga ? (pt ? 'MODO FUGA' : 'CHASE MODE') : (pt ? 'ESTRADA SEM FIM' : 'ENDLESS ROAD')) : ((st ? (st.bonus ? 'BONUS · ' : 'SS' + (st.si + 1) + ' · ') + st.name : '').toUpperCase());
      c.font = '900 32px ' + disp; c.fillText(title, 28, 60);
      c.font = '600 17px ' + body; c.fillStyle = 'rgba(243,240,230,0.75)';
      c.fillText(o.endless ? (o.leg || '') : (st && st.country ? st.country.name + ' · ' + st.country.rally : ''), 28, 84);
      const big = o.endless ? ((o.dist || 0) / 1000).toFixed(2).replace('.', pt ? ',' : '.') + ' km' : fmtTime(o.t);
      c.fillStyle = '#ffffff'; c.font = '900 84px ' + disp; c.fillText(big, 26, 174);
      if (o.endless && o.fuga) {
        const w = clamp(o.wanted || 1, 1, 5); c.font = '700 22px ' + body; c.fillStyle = '#ffc21e'; c.fillText('★'.repeat(w) + '☆'.repeat(5 - w), 28, 214);
        c.fillStyle = '#f3f0e6'; c.font = '700 18px ' + body; c.fillText((o.evaded || 0) + (pt ? ' viaturas despistadas' : ' cruisers evaded'), 28, 242);
      } else if (o.endless) {
        c.fillStyle = '#f3f0e6'; c.font = '700 19px ' + body; c.fillText((pt ? 'Nível ' : 'Level ') + (o.lv || 1) + ' · ' + (o.countries || 1) + (pt ? ' países' : ' countries'), 28, 214);
      } else {
        const mc = ['#8a8e96', '#c7834a', '#c9ced6', '#f2c230', '#7be7ff'][o.medal || 0];
        c.fillStyle = mc; c.beginPath(); c.arc(46, 208, 18, 0, TAU); c.fill();
        c.fillStyle = '#15171c'; c.font = '700 14px ' + pix; c.textAlign = 'center'; c.fillText(o.medal >= 4 ? '★' : o.medal ? String(o.medal) : '-', 46, 214); c.textAlign = 'left';
        c.fillStyle = '#f3f0e6'; c.font = '800 24px ' + disp;
        const mTxt = (o.medal ? (pt ? ['', 'BRONZE', 'PRATA', 'OURO', 'PLATINA'] : ['', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM'])[o.medal] : (pt ? 'SEM MEDALHA' : 'NO MEDAL'));
        const extra = o.daily && o.streak ? (' · ' + (pt ? 'SEQUÊNCIA ' : 'STREAK ') + o.streak + 'D') : (o.stagePos ? ' · P' + o.stagePos : '');
        c.fillText(mTxt + extra, 74, 216);
      }
      const pTag = typeof playerTag === 'function' ? playerTag() : 'BRA';
      c.fillStyle = 'rgba(243,240,230,0.88)'; c.font = '700 16px ' + body; c.fillText('[' + pTag + '] ' + car.name, 28, Hc - 56);
      c.fillStyle = '#ff5a1f'; c.font = '700 18px ' + pix; c.fillText('DUSTLINE RALLY', 28, Hc - 26);
      const fallback = (blob) => {
        if (window.Capacitor) { openCardModal(cv.toDataURL('image/png')); return; }
        const url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = 'dustline-rally.png'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        toast(pt ? 'Cartão salvo!' : 'Card saved!');
      };
      cv.toBlob((blob) => {
        if (!blob) { toast(pt ? 'Não deu para gerar o cartão' : 'Could not make the card'); return; }
        let file = null; try { file = new File([blob], 'dustline-rally.png', { type: 'image/png' }); } catch (e) { file = null; }
        if (file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: 'Dustline Rally' }).catch((e) => { if (!e || e.name !== 'AbortError') fallback(blob); });
        } else fallback(blob);
      }, 'image/png');
    } catch (e) { toast(pt ? 'Não deu para gerar o cartão' : 'Could not make the card'); }
  }
  U.hud = (G, dt) => {
    ang += dt * 0.9;
    { const gd = $('h-guide'), r = G.run; let on = false;
      if (gd && r && G.state === 'race' && !G.attract && !r.W.free && (Save.d.stats.runs || 0) < 5) on = r.state === 'count' || (r.state === 'run' && r.t < 3 && r.car.speed < 90);
      if (gd) { if (on && !gd.dataset.k) { const pt = LANG === 'pt', tilt = steerMode() === 'tilt'; gd.dataset.k = 1; gd.classList.toggle('tilt', tilt);
          gd.querySelector('.gl span').textContent = tilt ? (pt ? 'Incline para virar' : 'Tilt to steer') : (pt ? 'ESQ' : 'LEFT'); gd.querySelector('.gr span').textContent = tilt ? '' : (pt ? 'DIR' : 'RIGHT');
          gd.querySelector('em').textContent = tilt ? (pt ? 'Toque na tela = freio' : 'Touch = brake') : (pt ? '2 dedos = freio' : '2 thumbs = brake'); }
        if (!on) delete gd.dataset.k; gd.classList.toggle('on', on); } }
    const tc = $('turn');
    if (tc) { if (screen === 'champ') { const m = getModel('trophy'); bakeModel(m, m.Nang || 48); const c = tc.getContext('2d'); c.clearRect(0, 0, 96, 72); drawBaked(c, m, 48, 52, ang); } else if (screen === 'garage') drawGarage(tc, dt); else drawCar(tc, CARS[garageIdx].id, Save.d.paint[CARS[garageIdx].id] || 0, ang); }
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
    pollPad();
    if (!G.run || $('hud').hidden) return;
    const run = G.run, car = run.car, tr = G.W.track;
    if (run.end) endHud(run); else { $('h-time').classList.remove('low'); $('h-time').textContent = fmtTime(run.state === 'done' ? run.finishT : run.t + run.penalty); }
    const kmh = kmhOf(car.speed);
    $('h-speed').textContent = Math.round(set().mph ? kmh * 0.621 : kmh);
    $('h-gear').textContent = car.vf < -2 ? 'R' : car.gear;
    $('h-prog').firstElementChild.style.width = clamp((car.fi - tr.startI) / (tr.finishI - tr.startI) * 100, 0, 100) + '%';
    { const gmk = $('h-gmk');
      if (gmk) {
        if (!run.end && !run.W.free && G.ghost && !G.ghost.solid && (G.ghostBot || G.ghostRec)) {
          let gfi = tr.startI;
          if (G.ghostBot) gfi = G.ghostBot.run.car.fi;
          else {
            G.ghost._qt = (G.ghost._qt || 0) - dt;
            if (G.ghost._qt <= 0) {
              G.ghost._qt = 0.15;
              const q = { i: -1, fi: G.ghost._fi || tr.startI, d: 0, ad: 1e9 };
              if (typeof trackQueryLocal === 'function') trackQueryLocal(tr, G.ghost.x, G.ghost.y, G.ghost._fi || tr.startI, 36, q);
              G.ghost._fi = q.i >= 0 ? q.fi : lerp(tr.startI, tr.finishI, clamp(run.t / Math.max(1, (G.ghostRec.length / 3) * 0.1), 0, 1));
            }
            gfi = G.ghost._fi != null ? G.ghost._fi : tr.startI;
          }
          const gPct = clamp((gfi - tr.startI) / Math.max(1, tr.finishI - tr.startI) * 100, 0, 100);
          const col = G.ghost.medal >= 4 ? '#7be7ff' : G.ghost.medal === 3 ? '#ffd23f' : G.ghost.medal === 2 ? '#dce4ee' : G.ghost.medal === 1 ? '#e09a5a' : 'rgba(80,180,255,0.88)';
          gmk.hidden = false; gmk.style.left = gPct.toFixed(1) + '%'; gmk.style.background = col;
        } else gmk.hidden = true;
      }
    }
    if (run.state === 'count' && !G.attract) $('h-count').classList.toggle('launch', run.count > 0 && run.count <= 0.65);
    if (countT > 0) { countT -= dt; if (countT <= 0) { $('h-count').hidden = true; $('h-count').classList.remove('launch'); } }
    if (deltaT > 0) { deltaT -= dt; if (deltaT <= 0) $('h-delta').hidden = true; }
    const wrong = run.wrongT > 1.2; if (wrong && $('h-wrong').hidden) Audio2.call(['wrong']);
    $('h-wrong').hidden = !wrong;
    // stuck in the scenery: point at the reset
    if (canReset(run) && kmh < 6) { stuckT += dt; if (stuckT > 4.5) doReset(); }
    else if (kmh > 15 || !canReset(run)) { stuckT = 0; }
    // the reset button only shows when the car is really stuck (it resets by itself a moment later)
    $('h-reset').hidden = !(canReset(run) && (stuckT > 1.5 || (run._offT || 0) > 1.5));
    // surface call-outs
    if (car.on && car.surf !== lastSurf && run.state === 'run') { if (lastSurf >= 0 && car.surf < 9) { $('h-surf').textContent = T(SURFS[car.surf].name); $('h-surf').hidden = false; surfT = 2.2; } lastSurf = car.surf; }
    if (surfT > 0) { surfT -= dt; if (surfT <= 0) $('h-surf').hidden = true; }
    { const hd = $('h-drift'), ed = $('t-edges');
      if (ed) {
        const tilt = steerMode() === 'tilt';
        const brk = car.brk > 0.1 || (tilt && holdN > 0) || (!tilt && holdN >= 2);
        ed.classList.toggle('l', !brk && !!(run._holdT > 0 && run._holdDir < 0));
        ed.classList.toggle('r', !brk && !!(run._holdT > 0 && run._holdDir > 0));
        ed.classList.toggle('b', !!brk);
      }
      if (run.dLost > 0) { run.dLost -= dt; hd.hidden = false; hd.className = 'lost'; hd.firstElementChild.textContent = T('Lost it'); hd.lastElementChild.textContent = ''; }
      else if (run.pfShow > 0) { run.pfShow -= dt; hd.hidden = false; if (hd.className !== 'pf') { hd.className = 'pf'; } hd.firstElementChild.textContent = 'PERFECT'; hd.lastElementChild.textContent = '+' + Math.round(run.pfBonus || 0) + (run.dCombo > 1 ? ' x' + run.dCombo : ''); }
      else if (run.dOn && run.dCur > 3) { hd.hidden = false; { const cl = (run.dEdge || 1) >= 3 ? 'hot e' + run.dEdge : ''; if (hd.className !== cl) hd.className = cl; } hd.firstElementChild.textContent = Math.round(run.dCur); hd.lastElementChild.textContent = T('Drift') + (run.dCombo > 1 ? ' x' + run.dCombo : ''); if ((run.dEdge || 1) > 1) { const em = document.createElement('em'); em.textContent = T('Edge') + ' x' + run.dEdge; hd.lastElementChild.appendChild(em); } }
      else if (run.dShow > 0) { run.dShow -= dt; hd.hidden = false; hd.className = 'bank'; hd.firstElementChild.textContent = '+' + Math.round(run.dLast); hd.lastElementChild.textContent = T('Total') + ' ' + Math.round(run.dPts || 0); }
      else hd.hidden = true;
      if ((run.dCombo || 0) > (run._hc || 0)) { U.haptic(12); if (Audio2.combo && run.dCombo > 1) Audio2.combo(run.dCombo); if (run.dCombo === 5) dailyHit('drift'); } run._hc = run.dCombo || 0;
      const curEdge = run.dOn ? (run.dEdge || 1) : 1;
      if (curEdge >= 4 && curEdge > (run._he || 1) && Audio2.edgeTick) Audio2.edgeTick(curEdge);
      run._he = curEdge;
      // off the road for a while: put the car back
      if (run.state === 'run' && !G.attract && G.state === 'race' && !car.on && !car.air) { run._offT = (run._offT || 0) + dt; if (run.end && run._offT > 3) { endCrash(run, FX, 'lost'); run._offT = 0; } else if (!run.end && run._offT > 4.5) { if (resetCar(run, 2)) { run._offT = 0; toast('Back on the road +2s'); } } } else run._offT = 0; }
    // pace notes
    if (set().notes && run.state !== 'done') {
      const notes = tr.notes;
      while (noteIdx < notes.length && (notes[noteIdx].i1 != null ? Math.min(notes[noteIdx].i + 6, notes[noteIdx].i1) : notes[noteIdx].i) < car.fi) noteIdx++;
      const look = (car.speed * 2.3 + 90) / STEP;
      const a = notes[noteIdx], b = notes[noteIdx + 1];
      const showA = a && a.i - car.fi < look, showB = showA && b && b.i - car.fi < look * 1.6;
      const key = (showA ? noteIdx : -1) + ':' + (showB ? 1 : 0);
      if (key !== noteKey) {
        noteKey = key;
        $('h-notes').innerHTML = (showA ? noteCard(a) : '') + (showB ? noteCard(b, 'nx') : '');
        // each corner is called once: on its own, or as the "into" on the end of the call before it. Ordinary corners stay on the cards only
        G.cue = null;
        if (showA && set().cues !== 0) { const sv = (n) => n.kind === 'turn' && (n.hp || n.sq || n.sev <= 2); const n = sv(a) ? a : showB && sv(b) ? b : null; if (n) G.cue = { i: n.i, dir: n.dir, hp: !!(n.hp || n.sev <= 1) }; }
        if (showA) {
          const quiet = (n) => n.kind === 'turn' && !n.hp && !n.sq && n.sev > 2; // the voice keeps to what can catch you out: ones, twos, hairpins, square corners, crests, water, bridges, the finish
          const keyOf = (n) => n.kind === 'jump' ? 'crest' : n.kind === 'bridge' ? 'bridge' : n.kind === 'water' ? 'water' : n.kind === 'finish' ? 'finish' : (n.dir < 0 ? 'l' : 'r') + (n.hp ? 'hp' : n.sq ? 'sq' : n.sev + (n.long ? 'l' : ''));
          const t = [];
          if (noteIdx > saidTo) { saidTo = noteIdx; if (!quiet(a)) { t.push(keyOf(a)); voiced = noteIdx; } }
          if (showB && b.into && b.kind === 'turn' && noteIdx + 1 > saidTo && !quiet(b)) { if (voiced === noteIdx) t.push('into'); t.push(keyOf(b)); saidTo = voiced = noteIdx + 1; }
          if (t.length) Audio2.call(t);
        }
      }
    } else if (noteKey !== '') { noteKey = ''; $('h-notes').innerHTML = ''; G.cue = null; }
    // map
    mapT -= dt;
    if (mapT <= 0 && mapBase) {
      mapT = 0.1; const S = mapBase.S || 84, c = $('h-map').getContext('2d'), inf = mapBase.info;
      c.clearRect(0, 0, S, S); c.drawImage(mapBase, 0, 0);
      if (run.W.free && typeof FF !== 'undefined' && FF.flags && FF.flags.length) {
        c.fillStyle = '#ffd23f';
        for (const f of FF.flags) {
          if (Math.hypot(car.x - f.x, car.y - f.y) < 300) {
            const fx = clamp(inf.ox + (f.x - inf.m.x0) * inf.sc, 4, S - 4), fy = clamp(inf.oy + (f.y - inf.m.y0) * inf.sc, 4, S - 4);
            c.beginPath(); c.arc(fx, fy, 2.6, 0, TAU); c.fill();
          }
        }
      }
      if (G.ghost && G.ghost.solid) {
        const gx = clamp(inf.ox + (G.ghost.x - inf.m.x0) * inf.sc, 4, S - 4), gy = clamp(inf.oy + (G.ghost.y - inf.m.y0) * inf.sc, 4, S - 4);
        c.fillStyle = '#3a8bd8'; c.beginPath(); c.arc(gx, gy, 3.2, 0, TAU); c.fill();
      }
      if (run.end && run.end.fuga && run.end.cops) {
        const fl = ((performance.now() / 160) | 0) & 1;
        for (const p of run.end.cops) {
          const px = clamp(inf.ox + (p.x - inf.m.x0) * inf.sc, 4, S - 4), py = clamp(inf.oy + (p.y - inf.m.y0) * inf.sc, 4, S - 4);
          c.fillStyle = fl ? '#ff3333' : '#2e7dff'; c.beginPath(); c.arc(px, py, 2.8, 0, TAU); c.fill();
        }
      }
      const cx = clamp(inf.ox + (car.x - inf.m.x0) * inf.sc, 4, S - 4), cy = clamp(inf.oy + (car.y - inf.m.y0) * inf.sc, 4, S - 4);
      c.fillStyle = '#ff5a1f'; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, 3.5, 0, TAU); c.fill(); c.stroke();
    }
    // car integrity bar in rally, endless and fuga: always on, flashes red when a knock takes health
    const hpEl = $('h-hp');
    if (hpEl) {
      const showHp = !run.W.free && car.hp != null;
      hpEl.classList.toggle('hit', !!(car.hpHitT && performance.now() - car.hpHitT < 450));
      hpEl.hidden = !showHp;
      if (showHp) {
        const pct = clamp(car.hp, 0, 100);
        hpEl.firstElementChild.style.width = pct.toFixed(1) + '%';
        hpEl.firstElementChild.style.background = pct > 55 ? '#46d98a' : pct > 25 ? '#f6c62c' : '#ff4a3a';
      }
    }
    // results after a breath
    if (run.state === 'done' && results && run.doneT > 1.7 && screen === '') { if (results.wrecked) { show('wrecked', results); } else if (results.endless) { show('endres', results); $('hud').classList.remove('endless', 'fuga'); } else { show('results', results); if (results.medal) Audio2.medal(results.medal); } }
  };
  U.wrecked = (run) => {
    wake(false);
    const tr = run.W.track, pct = clamp((run.car.fi - tr.startI) / Math.max(1, tr.finishI - tr.startI) * 100, 0, 100);
    results = { wrecked: true, pct };
    $('h-notes').innerHTML = ''; noteKey = '';
    toast('Car wrecked!');
  };
  function canReset(run) { return !!(run && !run.end && G.state === 'race' && !G.attract && (run.state === 'run' || run.state === 'free')); }
  function doReset(msg) {
    const run = G.run;
    if (!canReset(run)) return false;
    const pen = run.state === 'free' ? 0 : 2;
    if (resetCar(run, pen)) { stuckT = 0; run._offT = 0; toast(msg || (pen ? 'Car reset +2s' : 'Car reset')); return true; }
    return false;
  }
  U.perfect = (run, bonus) => { run.pfShow = 1.1; run.pfBonus = bonus; const hd = $('h-drift'), fl = $('h-flash'); hd.className = ''; void hd.offsetWidth; hd.className = 'pf'; fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on'); };
  U.launch = () => { const pt = LANG === 'pt'; toast(pt ? 'LARGADA PERFEITA!' : 'PERFECT LAUNCH!'); const fl = $('h-flash'); if (fl) { fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on'); } };
  U.count = (n) => { const e = $('h-count'); e.hidden = false; e.textContent = n === 0 ? T('GO') : n; e.className = n === 0 ? 'go pop' : 'pop'; void e.offsetWidth; countT = n === 0 ? 0.9 : 1.2; };
  U.split = (run, i) => {
    const st = run.W.stage, tr = run.W.track, best = Save.d.best[st.id], e = $('h-delta'), t = run.splitT[i], pt = LANG === 'pt';
    const curMedal = st.daily ? ((Save.d.dailyRun && Save.d.dailyRun.day === st.day && Save.d.dailyRun.medal) || 0) : ((best && best.medal) || 0);
    if (curMedal < 4 && typeof medalTimes === 'function' && tr.splits && tr.splits[i] != null) {
      const mt = medalTimes(st), tgtT = mt[curMedal];
      const frac = clamp((tr.splits[i] - tr.startI) / Math.max(1, tr.finishI - tr.startI), 0.05, 0.98);
      const d = t - frac * tgtT;
      const lbl = (pt ? ['BRONZE', 'PRATA', 'OURO', 'PLATINA'] : ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'])[curMedal];
      e.textContent = lbl + ' ' + fmtDelta(d);
      e.className = d <= 0 ? 'good' : 'bad';
    } else if (best && best.splits && best.splits[i] != null) {
      const refT = best.pace != null ? best.splits[i] * ((PACE_PAR[PACE] || 1) / (PACE_PAR[best.pace] || 1)) : best.splits[i];
      const d = t - refT;
      e.textContent = (pt ? 'MELHOR ' : 'BEST ') + fmtDelta(d);
      e.className = d <= 0 ? 'good' : 'bad';
    } else {
      e.textContent = T('Split ' + (i + 1)); e.className = 'neu';
    }
    e.hidden = false; deltaT = 3.2;
  };
  U.finish = (run) => {
    if (G.attract) return;
    wake(false);
    results = run.W && run.W.stage && run.W.stage.daily ? dailyBank(run) : bankRun(run);
    $('h-notes').innerHTML = ''; noteKey = ''; toast('Finish');
    if ((results.medal >= 3 || (results.newBest && results.prev != null)) && typeof finishCelebration === 'function') finishCelebration(run);
    Audio2.call([results.medal >= 3 ? 'done_gold' : results.newBest && results.prev != null ? 'done_best' : results.medal === 2 ? 'done_silver' : results.medal === 1 ? 'done_bronze' : 'done_ok']);
  };
  function toast(t) { const e = $('toast'); e.textContent = T(t); e.classList.add('on'); toastT = 1.8; }
  U.toast = toast;
  let _lastVib = 0;
  U.haptic = (pat, minGap) => {
    if (!set().vib || !touchMode || !navigator.vibrate) return;
    const now = performance.now();
    if (minGap && now - _lastVib < minGap) return;
    _lastVib = now;
    try { navigator.vibrate(pat); } catch (e) { /* no haptics */ }
  };
  U.loading = (p, t) => { $('l-bar').style.width = Math.round(p * 100) + '%'; $('l-text').textContent = T(t); };
  U.resize = () => { };

  // ----- input -----
  let pad = { steer: 0, thr: 0, brk: 0, hb: false, on: false }, padPrev = {};
  function pollPad() {
    pad.on = false;
    if (!navigator.getGamepads) return;
    let gp = null; try { for (const g of navigator.getGamepads()) if (g && g.connected) { gp = g; break; } } catch (e) { return; }
    if (!gp) return;
    const dz = (v) => Math.abs(v) < 0.14 ? 0 : (v - sign(v) * 0.14) / 0.86, b = (i) => gp.buttons[i] ? gp.buttons[i].value : 0, pr = (i) => gp.buttons[i] && gp.buttons[i].pressed;
    pad.on = true;
    pad.steer = dz(gp.axes[0] || 0) + (pr(15) ? 1 : 0) - (pr(14) ? 1 : 0);
    pad.thr = Math.max(b(7), pr(0) ? 1 : 0); pad.brk = Math.max(b(6), pr(2) ? 1 : 0); pad.hb = pr(1) || pr(5);
    const edge = (i) => { const now = pr(i), was = padPrev[i]; padPrev[i] = now; return now && !was; };
    if (edge(9)) { if (G.state === 'race') pause(); else if (G.state === 'paused') resume(); }
    if (edge(3) && canReset(G.run)) doReset();
    if (edge(0) && screen && screen !== 'pause') { const f = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.a ? document.activeElement : $('ui').querySelector('.btn.go'); if (f) f.click(); }
  }
  U.readInput = (inp) => {
    { let l = false, r = false; for (const k in holdIds) { if (holdIds[k].dir < 0) l = true; else r = true; }
      if (keys.left) l = true; if (keys.right) r = true;
      if (pad.on) { if (pad.steer < -0.3) l = true; if (pad.steer > 0.3) r = true; }
      inp.L = l; inp.R = r; inp.brake = !!(keys.down || keys.hb || (pad.on && (pad.brk > 0.3 || pad.hb)));
      inp.ctl = set().ctl === 'tilt' ? 'tilt' : 'sides'; }
    if (inp.ctl === 'tilt') {
      const d = angDiff((an.tiltRaw - an.tiltZero) * Math.PI / 180, 0) * 180 / Math.PI, dz = 2;
      an.tilt = Math.abs(d) < dz ? 0 : clamp((d - sign(d) * dz) / (22 / (set().tsens || 1)), -1, 1);
      let t = (keys.right ? 1 : 0) - (keys.left ? 1 : 0); if (!t) t = an.tilt; if (pad.on && Math.abs(pad.steer) > Math.abs(t)) t = clamp(pad.steer, -1, 1);
      inp.tilt = t; inp.tbrk = holdN > 0 || !!keys.down || !!keys.hb || (pad.on && (pad.brk > 0.3 || pad.hb));
    }
    inp.hold = holdN > 0 || !!(keys.left || keys.right || keys.up || keys.down || keys.hb) || (pad.on && (pad.thr > 0.3 || pad.brk > 0.3 || pad.hb || Math.abs(pad.steer) > 0.5));
  };
  const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'hb', ShiftLeft: 'hb', ShiftRight: 'hb', Enter: 'hb' };
  function bindInput() {
    const away = () => {
      if (G.state === 'race') pause();
      Audio2.silence(); Audio2.music(false); Audio2.suspend(true);
      wake(false); clearTouch();
      for (const k in keys) keys[k] = false;
      if (Save.flushMirror) Save.flushMirror();
    };
    const back = () => {
      const cm = $('card-modal');
      if (cm) { cm.remove(); return true; }
      if (G.state === 'race' && screen === '') { pause(); return true; }
      if (G.state === 'paused' && screen === 'pause') { resume(); return true; }
      const sel = screen === 'wrecked' ? '[data-a="rally"],[data-a="title"]' : '.back,[data-a="helpback"],[data-a="reviveno"],[data-a="loginclaim"]';
      const b = screen && screen !== 'title' ? $('ui').querySelector(sel) : null;
      if (b) { b.click(); return true; }
      return false;
    };
    window.addEventListener('keydown', (e) => {
      const k = KEYMAP[e.code];
      const racing = G.state === 'race' && screen === '';
      if (k && racing) { keys[k] = true; e.preventDefault(); }
      if (e.repeat) return;
      if (e.code === 'Escape') back();
      else if (e.code === 'KeyP') { if (racing) pause(); else if (G.state === 'paused' && screen === 'pause') resume(); }
      else if (e.code === 'KeyR' && racing) { doReset(); }
      else if (e.code === 'KeyC' && racing) { set().cam = ({ fixed: 'chase', chase: 'tight', tight: 'fixed' })[set().cam] || 'chase'; Save.store(); applySettings(); toast(({ chase: 'Steady camera', tight: 'Tight camera', fixed: 'Fixed camera' })[set().cam]); }
      Audio2.init();
    });
    window.addEventListener('keyup', (e) => { const k = KEYMAP[e.code]; if (k) keys[k] = false; });
    window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; clearTouch(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) away(); else { Audio2.suspend(false); if (screen && screen !== 'pause') Audio2.music(true, 'menu'); } });
    window.addEventListener('pagehide', away);
    { const C = window.Capacitor, App = C && C.Plugins && C.Plugins.App;
      if (App && App.addListener) {
        App.addListener('appStateChange', (st) => { if (!st.isActive) away(); else { Audio2.suspend(false); if (screen && screen !== 'pause') Audio2.music(true, 'menu'); } });
        App.addListener('backButton', () => { if (!back() && App.minimizeApp) App.minimizeApp(); });
      } else {
        // in a browser the back gesture walks back through the game's screens instead of leaving the page, without trapping on Title
        window.addEventListener('popstate', () => {
          histPushed = false;
          if (back() && screen !== 'title' && !histPushed) { try { history.pushState({ dl: 1 }, ''); histPushed = true; } catch (e) { /* no history */ } }
        });
      } }
    $('ui').addEventListener('click', (e) => { const el = e.target.closest('[data-a]'); if (el && !el.disabled) act(el.dataset.a, el.dataset.v, el); });
    $('h-pause').addEventListener('click', () => { Audio2.init(); pause(); });
    $('h-reset').addEventListener('click', () => { doReset(); });
    // a finger on the left or right half of the screen steers that way (two fingers brake); with Tilt any finger brakes
    { const stage = $('stage'), ed = $('t-edges');
      const syncEdges = () => {
        if (!ed) return;
        const tilt = steerMode() === 'tilt';
        if (!holdN) { ed.classList.remove('l', 'r', 'b'); return; }
        const brk = tilt || holdN >= 2;
        if (brk) { ed.classList.remove('l', 'r'); ed.classList.add('b'); return; }
        let l = false, r = false;
        for (const k in holdIds) { if (holdIds[k].dir < 0) l = true; else r = true; }
        ed.classList.toggle('l', l && !r); ed.classList.toggle('r', r && !l); ed.classList.toggle('b', l && r);
      };
      const down = (e) => {
        if (G.state !== 'race' || screen !== '') return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.target.closest && e.target.closest('button,.screen,a,input,#h-map')) return;
        e.preventDefault(); Audio2.init();
        try { stage.setPointerCapture(e.pointerId); } catch (_) {}
        const dir = e.clientX < window.innerWidth / 2 ? -1 : 1;
        holdIds[e.pointerId] = { x: e.clientX, y: e.clientY, dir };
        holdN = Object.keys(holdIds).length;
        syncEdges();
      };
      const move = (e) => {
        const h = holdIds[e.pointerId]; if (!h) return;
        if (e.pointerType === 'mouse' && e.buttons === 0) { up(e); return; }
        h.x = e.clientX; h.y = e.clientY; h.dir = e.clientX < window.innerWidth / 2 ? -1 : 1;
        syncEdges();
      };
      const up = (e) => {
        if (!holdIds[e.pointerId]) return;
        delete holdIds[e.pointerId];
        holdN = Object.keys(holdIds).length;
        syncEdges();
      };
      stage.addEventListener('pointerdown', down);
      window.addEventListener('pointermove', move);
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) window.addEventListener(ev, up);
    }
    const setTouch = () => { if (!touchMode) { touchMode = true; applySettings(); } };
    window.addEventListener('touchstart', setTouch, { passive: true, once: true });
    if (window.matchMedia && matchMedia('(pointer:coarse)').matches) touchMode = true;
    $('stage').addEventListener('contextmenu', (e) => e.preventDefault());
  }
  const TEST_ALL_CARS = false;
  const isTestAll = () => TEST_ALL_CARS || location.hash.includes('unlockall');
  const isOwned = (id) => !!(Save.d.owned[id] || isTestAll());
  const unlockAll = () => { if (!TEST_ALL_CARS) return; let ch = false; for (const c of CARS) if (!Save.d.owned[c.id]) { Save.d.owned[c.id] = 1; ch = true; } if (ch) Save.store(); };
  U.boot = () => {
    Save.load(); unlockAll();
    bindInput();
    applySettings();
    show('title');
    if (typeof loginPending === 'function') { const lp = loginPending(); if (lp) show('login', lp); }
    if (typeof Ads !== 'undefined' && Ads.init) Ads.init();
    if (typeof PlayServices !== 'undefined' && PlayServices.init) PlayServices.init();
    try { const SB = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.StatusBar; if (SB && SB.hide) SB.hide().catch(() => {}); } catch (e) {}
    Save.initMirror(() => { unlockAll(); applySettings(); if (screen === 'title') show('title'); });
    const ns = nextStage();
    loadStage(ns.id, 'onca', 0, { attract: true, quiet: true }).then(() => { G.W.bakedAll = true; });
  };
  U.show = show; U.startStage = startStage; U.isTouch = () => touchMode; U.setTouch = (v) => { touchMode = v; applySettings(); };
  return U;
})();
