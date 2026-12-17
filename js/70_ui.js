'use strict';
// ---------- menus, HUD, input ----------
const UI = (() => {
  const $ = (id) => document.getElementById(id);
  const U = {};
  let screen = '', touchMode = false, results = null, curCountry = 0, garageIdx = 0, garageFrom = 'title', settingsFrom = 'title', helpFrom = 'title', ang = 0;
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
  const clearTouch = () => { for (const k in holdIds) delete holdIds[k]; holdN = 0; const fl = $('t-float'); if (fl) fl.classList.remove('on', 'l', 'r'); };
  const clearDust = () => { const dv = $('h-dust'); if (dv) dv.style.opacity = '0'; };
  const ICON_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 6 12l9 8" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
  const ICON_FWD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l9 8-9 8" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
  const flagBand = (id) => { const f = FLAGS[id]; let cols = f[0].slice(); if (f[2] != null && cols.length < 3) cols = cols.length === 1 ? [cols[0], f[2], cols[0]] : [cols[0], f[2], cols[1]]; return cols.map(c => '<i style="background:' + cssCol(c) + '"></i>').join(''); };
  const medalDot = (m) => '<span class="medal m' + (m || 0) + '"></span>';
  const SEV_COL = ['', '#ff5a5a', '#ff8a3c', '#ffd23f', '#b7e04a', '#5fd98a', '#8fe0e0'];
  const TOD_NAME = { day: 'Day', sunset: 'Sunset', dusk: 'Dusk', night: 'Night' }, WX_NAME = { clear: 'Clear', rain: 'Rain', snow: 'Snowfall', fog: 'Fog', sand: 'Sandstorm' };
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
  function drawCar(cv, id, paint, a) {
    const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, cv.width, cv.height);
    const m = carModel(id, paint, 0, custOf(id)), x = cv.width / 2, y = cv.height * 0.66;
    c.globalAlpha = 0.3; drawStackShadowLive(c, m, x, y, a, 0); c.globalAlpha = 1;
    drawStackLive(c, m, x, y, a);
  }

  // ----- screens -----
  function show(name, arg) {
    const prevScreen = screen;
    const ui = $('ui');
    const prevScroll = (name === prevScreen && ui.querySelector('.scroll')) ? ui.querySelector('.scroll').scrollTop : 0;
    if (prevScreen === 'endres' && name !== 'endres') cancelEndAuto();
    clearTouch();
    screen = name;
    if (!window.Capacitor && name !== 'title' && !histPushed) { try { history.pushState({ dl: 1 }, ''); histPushed = true; } catch (e) { /* no history */ } }
    $('hud').hidden = !(name === '' || name === 'pause');
    $('hud').inert = (name === 'pause');
    if (name !== '') clearDust();
    if (name === '') { ui.innerHTML = ''; return; }
    if (G.W && !G.attract && G.state !== 'loading' && name !== 'pause' && name !== 'results' && !(name === 'settings' && (arg === 'pause' || (!arg && settingsFrom === 'pause')))) toAttract();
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
  const boardRows = (rows, timeFmt) => '<table class="board"><tbody>' + rows.map(r => '<tr class="' + (r.you ? 'you' : '') + '"><td>' + r.pos + '</td><td>' + (r.flag ? '<span class="fl">' + flagBand(r.flag) + '</span>' : '<span class="fl"><i style="background:#15171c"></i></span>') + esc(r.name) + '</td>' + timeFmt(r) + '</tr>').join('') + '</tbody></table>';
  const timeCells = (r) => '<td class="t">' + fmtTime(r.t) + '</td><td class="g">' + (r.gap > 0 ? '+' + r.gap.toFixed(2) : '') + '</td>';

  const SCREENS = {
    title() {
      achCheck(false);
      const ns = nextStage(), mc = medalCount(), drove = Object.keys(Save.d.best).length;
      return '<section class="screen clear" id="s-title"><div class="logo"><h1>Dustline</h1><div class="dust"><i></i><i></i><i></i><i></i><span class="plate">RALLY</span></div>' +
        '<p>Eight countries, twenty-four stages, nine Brazilian classics. Every tree, house and car is a stack of flat pixel slices.</p></div>' +
        '<div class="tmenu"><button type="button" class="btn go" data-a="drive" data-v="' + esc(ns.id) + '">' + (drove ? 'Continue' : 'Start rally') + '<small>' + (ns.bonus ? 'BONUS' : 'SS' + (ns.si + 1)) + ' ' + esc(ns.name) + ' · ' + esc(ns.country.name) + '</small></button>' +
        '<button type="button" class="btn endb" data-a="endless">' + (LANG === 'pt' ? 'Estrada Sem Fim' : 'Endless Road') + '<small>' + ((Save.d.inf && Save.d.inf.best) ? (LANG === 'pt' ? 'Seu recorde: ' : 'Your record: ') + (Save.d.inf.best / 1000).toFixed(2).replace('.', LANG === 'pt' ? ',' : '.') + ' km' : (LANG === 'pt' ? 'Até onde você chega?' : 'How far can you go?')) + '</small></button>' +
        '<button type="button" class="btn fugab" data-a="fuga">' + (LANG === 'pt' ? 'Fuga' : 'Chase') + '<small>' + ((Save.d.fuga && Save.d.fuga.best) ? (LANG === 'pt' ? 'Recorde: ' : 'Record: ') + (Save.d.fuga.best / 1000).toFixed(2).replace('.', LANG === 'pt' ? ',' : '.') + ' km' : (LANG === 'pt' ? 'Escape das viaturas!' : 'Outrun the police!')) + '</small></button>' +
        '<div class="row"><button type="button" class="btn sm" data-a="rallies">Rallies</button><button type="button" class="btn sm" data-a="garage">Garage</button><button type="button" class="btn sm" data-a="workshop">Workshop</button><button type="button" class="btn sm" data-a="free">Free roam</button><button type="button" class="btn sm" data-a="profile">Profile</button><button type="button" class="btn sm" data-a="settings">Settings</button></div>' + dailyPanel() +
        '<div class="tstat"><span><b>' + drove + '</b>/' + STAGES.length + ' stages</span><span><b>' + mc.n + '</b> medals</span><span><b>' + fmtCr(Save.d.credits) + '</b> credits</span>' + (Save.ok ? '' : '<span style="color:var(--bad)">' + (window.Capacitor ? 'Saves are blocked on this device' : 'This browser is blocking saves') + '</span>') + '<button type="button" class="langbtn" data-a="lang">' + (LANG === 'pt' ? 'Idioma: Português' : 'Language: English') + '</button></div></div></section>';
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
      let h = '<section class="screen">' + bar('Championship', 'title') + '<div class="scroll"><div class="wrap"><div class="rgrid">';
      COUNTRIES.forEach((c, ci) => {
        const open = unlocked(ci), pos = rallyPos(c), b = Save.d.best, core = coreStages(c);
        h += '<button type="button" class="plate rally' + (open ? '' : ' locked') + '" data-a="' + (open ? 'rally' : 'locked') + '" data-v="' + ci + '"><div class="band">' + flagBand(c.id) + '</div><div class="in"><div class="no">' + (ci + 1) + '</div><div class="nm"><b>' + esc(c.name) + '</b><span>' + esc(c.rally) + ' · ' + SURFS[SURF[c.surf]].name + '</span></div>' +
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
          '<div class="best num">' + (bs ? medalDot(bs.medal) + fmtTime(bs.t) : '<span style="color:var(--mute)">' + (open ? 'Not driven' : 'Locked') + '</span>') + '</div>' +
          '<div class="tg num"><span>' + medalDot(3) + ' ' + fmtTime(mt[2]) + '</span><span>' + medalDot(2) + ' ' + fmtTime(mt[1]) + '</span><span>' + medalDot(1) + ' ' + fmtTime(mt[0]) + '</span></div></div>' +
          (open ? '<button type="button" class="btn go sm" data-a="drive" data-v="' + esc(s.id) + '">Drive</button>' : '<button type="button" class="btn sm" data-a="lockedb">Locked</button>') + '</div>';
      });
      h += '</div><div style="display:flex;flex-direction:column;gap:10px"><button type="button" class="panel carpick" data-a="garage" data-v="rally"><canvas width="64" height="48" id="pickcar"></canvas><div style="text-align:left;flex:1"><b>' + esc(car.name) + '</b><span>Change car or paint</span></div>' + ICON_FWD.replace('<svg', '<svg width="18" height="18"') + '</button>' +
        '<div class="panel side"><h3>Classification' + (rb ? (rb.complete ? '' : ' after ' + rb.done + ' of 3 stages') : '') + '</h3>' + (rb ? boardRows(rb.rows, timeCells) : '<p class="note">Seven rivals are waiting. Drive a stage to get on the board.</p>') +
        (rb && rb.complete ? '<p class="note">' + (rb.pos <= UNLOCK_POS ? (ci + 1 < COUNTRIES.length ? esc(COUNTRIES[ci + 1].name) + ' is open. ' : '') + 'Drive any stage again to improve your total.' : 'You need a top-' + UNLOCK_POS + ' finish to open ' + (COUNTRIES[ci + 1] ? esc(COUNTRIES[ci + 1].name) : 'the finale') + '. Improve any stage time.') + '</p>' : '') + '</div></div></div></div></div></section>';
      return h;
    },
    garage(from) {
      if (from) { garageFrom = from; garageIdx = Math.max(0, CARS.findIndex(c => c.id === Save.d.car)); }
      const c0 = CARS[garageIdx], c = tunedSpec(c0.id), owned = isOwned(c.id), cur = Save.d.car === c.id, p = Save.d.paint[c.id] || 0;
      const st = (label, v) => '<div class="stat"><span>' + label + '</span><div class="tr"><i style="width:' + Math.round(clamp(v, 0.05, 1) * 100) + '%"></i></div></div>';
      return '<section class="screen">' + bar('Garage', garageFrom === 'rally' ? 'rally' : 'title') + '<div class="scroll"><div class="wrap"><div class="gar"><div class="turn"><button type="button" class="arr" data-a="gprev" aria-label="Previous car">' + ICON_BACK + '</button><canvas id="turn" width="68" height="51"></canvas><button type="button" class="arr" data-a="gnext" aria-label="Next car">' + ICON_FWD + '</button></div>' +
        '<div class="ginfo"><span class="pix" style="color:var(--hot)">' + (garageIdx + 1) + ' / ' + CARS.length + ' · ' + ({ fwd: 'Front-wheel drive', rwd: 'Rear-wheel drive', awd: 'All-wheel drive' })[c.drive] + '</span><h3>' + esc(c.name) + '</h3><p>' + esc(c.tag) + '</p><p class="perk">★ ' + esc(perkOf(c.id)) + '</p>' +
        st('Power', (c.power - 0.7) / 0.55) + st('Top speed', (c.top - 0.75) / 0.38) + st('Grip', (c.grip - 0.85) / 0.25) + st('Steering', (c.steer - 0.85) / 0.3) + st('Loose ground', (c.loose - 0.85) / 0.47) +
        '<div class="sw">' + c.paints.map((pt, i) => '<button type="button" class="swatch' + (i === p ? ' on' : '') + (custOwned(c.id, 'paint', i) ? '' : ' lock') + '" data-a="paint" data-v="' + i + '" aria-label="Paint ' + (i + 1) + '" aria-pressed="' + (i === p) + '" style="background:' + cssCol(pt.body) + '"><i style="background:' + cssCol(pt.acc) + '"></i>' + custTag(c.id, 'paint', i) + '</button>').join('') + '</div>' +
        '<div class="acts">' + (owned ? '<button type="button" class="btn" data-a="workshop" data-v="' + esc(c.id) + '">Workshop</button>' : '') + (owned ? '<button type="button" class="btn go" data-a="gselect"' + (cur ? ' disabled' : '') + '>' + (cur ? 'Your car' : 'Drive this car') + '</button>' : '<button type="button" class="btn go" data-a="gbuy"' + (Save.d.credits >= c.price ? '' : ' disabled') + '>Buy<small>' + fmtCr(c.price) + ' credits' + (Save.d.credits >= c.price ? '' : ' · ' + fmtCr(c.price - Save.d.credits) + ' short') + '</small></button>') + '</div></div></div></div></div></section>';
    },
    settings(from) {
      if (from) settingsFrom = from;
      const s = set(), seg = (key, opts) => '<div class="seg">' + opts.map(o => { const on = String(s[key]) === String(o[0]); return '<button type="button" data-a="set" data-k="' + key + '" data-v="' + o[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + o[1] + '</button>'; }).join('') + '</div>';
      return '<section class="screen">' + bar('Settings', settingsFrom === 'pause' ? 'pause' : 'title', '<span></span>') + '<div class="scroll"><div class="set">' +
        '<div class="panel opt"><div><b>Language</b><span>Game language</span></div><div class="seg">' + [['pt', 'Português'], ['en', 'English']].map(o => { const on = LANG === o[0]; return '<button type="button" data-a="set" data-k="lang" data-v="' + o[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + o[1] + '</button>'; }).join('') + '</div></div>' +
        '<div class="panel opt"><div><b>Sound effects</b><span>Engine, tyres, knocks and buttons</span></div><input id="vol" type="range" min="0" max="1" step="0.05" value="' + s.vol + '" aria-label="Sound effects volume"></div>' +
        '<div class="panel opt"><div><b>Music</b><span>Plays in the menus</span></div><input id="mvol" type="range" min="0" max="1" step="0.05" value="' + (s.mvol == null ? 0.7 : s.mvol) + '" aria-label="Music volume">' + seg('music', [[1, 'On'], [0, 'Off']]) + '</div>' +
        '<div class="panel opt"><div><b>Controls</b><span>' + ({ sides: 'Sides: left half of the screen turns left, right half turns right, both thumbs brake.', tilt: 'Tilt: turn the phone like a wheel. Touch the screen to brake.' }[ctlFix(s)]) + '</span></div>' + seg('ctl', [['sides', 'Sides'], ['tilt', 'Tilt']]) + '</div>' +
        '<div class="panel opt"><div><b>' + (LANG === 'pt' ? 'Pilotagem' : 'Driving') + '</b><span>' + ({ 3: LANG === 'pt' ? 'Fácil: segure para derrapar, solte e o carro se endireita bem rápido. Nunca roda.' : 'Easy: hold to slide, let go and the car straightens very quickly. It never spins.', 2: LANG === 'pt' ? 'Normal: segure para derrapar, solte e o carro se endireita. Nunca roda.' : 'Normal: hold to slide, let go and the car straightens. It never spins.', 0: LANG === 'pt' ? 'Pro: o carro demora mais para se endireitar e roda se a derrapagem passar do limite.' : 'Pro: the car takes longer to straighten and spins if a slide goes past the limit.' })[s.stab === 1 ? 2 : s.stab] + '</span></div>' + seg('stab', LANG === 'pt' ? [[3, 'Fácil'], [2, 'Normal'], [0, 'Pro']] : [[3, 'Easy'], [2, 'Normal'], [0, 'Pro']]) + '</div>' +
        '<div class="panel opt"><div><b>' + (LANG === 'pt' ? 'Ajuda nas curvas' : 'Corner help') + '</b><span>' + (LANG === 'pt' ? ['Desligada: o carro só tira o pé se você mandar.', 'Leve: alivia o acelerador antes dos grampos.', 'Forte: alivia e freia de leve antes das curvas fechadas. Você continua virando.'] : ['Off: the car only slows when you tell it to.', 'Light: lifts off before hairpins.', 'Strong: lifts and brakes gently before tight corners. You still do the steering.'])[s.cassist | 0] + '</span></div>' + seg('cassist', LANG === 'pt' ? [[2, 'Forte'], [1, 'Leve'], [0, 'Desligada']] : [[2, 'Strong'], [1, 'Light'], [0, 'Off']]) + '</div>' +
        '<div class="panel opt"><div><b>' + (LANG === 'pt' ? 'Velocidade do jogo' : 'Game speed') + '</b><span>' + (LANG === 'pt' ? 'Calma dá mais tempo para reagir. Os tempos das medalhas acompanham.' : 'Calm gives you more time to react. Medal times follow.') + '</span></div>' + seg('pace', LANG === 'pt' ? [[0.85, 'Calma'], [1, 'Normal'], [1.15, 'Rápida']] : [[0.85, 'Calm'], [1, 'Normal'], [1.15, 'Fast']]) + '</div>' +
        (s.ctl === 'tilt' ? '<div class="panel opt"><div><b>Tilt sensitivity</b><span>Higher turns more with a smaller tilt</span></div>' + ((s.tsens = s.tsens || 1), seg('tsens', [[0.7, 'Low'], [1, 'Normal'], [1.4, 'High']])) + '</div>' :
        '<div class="panel opt"><div><b>Steering speed</b><span>How fast the car turns in while you hold</span></div>' + ((s.sw = s.sw || 1), seg('sw', [[0.7, 'Gentle'], [1, 'Normal'], [1.3, 'Quick']])) + '</div>') +
        '<div class="panel opt"><div><b>Music in races</b><span>Off by default: you hear the engine and the gravel</span></div>' + ((s.rmus = s.rmus ? 1 : 0), seg('rmus', [[1, 'On'], [0, 'Off']])) + '</div>' +
        '<div class="panel opt"><div><b>Pace notes</b><span>Arrows for the corners ahead: 1 is tightest, 6 is flat</span></div>' + seg('notes', [[1, 'On'], [0, 'Off']]) + '</div>' +
        '<div class="panel opt"><div><b>Corner beeps</b><span>Beeps before hairpins and tight corners, and an arrow on the road, so you can keep your eyes on the car</span></div>' + ((s.cues = s.cues == null ? 1 : s.cues), seg('cues', [[1, 'On'], [0, 'Off']])) + '</div>' +
        '<div class="panel opt"><div><b>Camera</b><span>Steady follows the road, so left and right always match the screen. Tight stays locked behind the car. Fixed keeps north up: when the road heads down the screen, left and right swap</span></div>' + seg('cam', [['chase', 'Steady'], ['tight', 'Tight'], ['fixed', 'Fixed']]) + '</div>' +
        '<div class="panel opt"><div><b>Ghost car</b><span>Race your own best run</span></div>' + seg('ghost', [[1, 'On'], [0, 'Off']]) + '</div>' +
        '<div class="panel opt"><div><b>Speed in</b></div>' + seg('mph', [[0, 'km/h'], [1, 'mph']]) + '</div>' +
        '<div class="panel opt"><div><b>Vibration</b><span>On phones that support it</span></div>' + seg('vib', [[1, 'On'], [0, 'Off']]) + '</div>' +
        '<div class="panel opt"><div><b>Graphics quality</b><span>Light turns off shadows and the glow of lamps at night, and draws the workshop lighter. Use it if the game runs slowly</span></div>' + seg('gfx', [[1, 'High'], [0, 'Light']]) + '</div>' +
        (window.Capacitor ? '' : '<div class="panel opt"><div><b>Full screen</b></div><button type="button" class="btn sm" data-a="full">Toggle</button></div>') +
        (settingsFrom === 'pause' ? '' : '<div class="panel opt"><div><b>Erase progress</b><span>' + (confirmReset ? 'This deletes every time, medal, car and credit.' : 'Start the championship again from nothing') + '</span></div>' + (confirmReset ? '<button type="button" class="btn sm" data-a="noerase">Keep</button><button type="button" class="btn sm" style="background:var(--bad);border-color:var(--bad);color:#2a0606" data-a="erase">Erase</button>' : '<button type="button" class="btn sm" data-a="askerase">Erase</button>') + '</div>') +
        '<p class="note" style="padding:6px 14px">' + (window.Capacitor ? 'Progress saves on this device after every stage.' : 'Progress saves in this browser after every stage.') + '</p></div></div></section>';
    },
    help(stageId) {
      const sid = esc(stageId);
      if (ctlFix(set()) === 'tilt') return '<section class="screen"><div class="panel dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><h2 id="dlg-t">How to drive</h2>' +
        '<div class="keys"><kbd>' + (touchMode ? 'Tilt the phone' : 'Left / right') + '</kbd><span>Turn it like a steering wheel. Hold it how you like at the start: that is straight ahead</span><kbd>' + (touchMode ? 'Touch the screen' : 'Down arrow') + '</kbd><span>Brakes</span></div>' +
        '<p>The car accelerates by itself. Driving help (Easy, Normal or Pro) is in Settings.</p><div class="acts"><button type="button" class="btn" data-a="helpback">Back</button><button type="button" class="btn go" data-a="go" data-v="' + sid + '">Go</button></div></div></section>';
      return '<section class="screen"><div class="panel dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><h2 id="dlg-t">How to drive</h2>' +
        '<div class="keys"><kbd>' + (touchMode ? 'Left half' : 'Left arrow') + '</kbd><span>Turns left. Hold longer to turn harder</span><kbd>' + (touchMode ? 'Right half' : 'Right arrow') + '</kbd><span>Turns right</span><kbd>' + (touchMode ? 'Both thumbs' : 'Down arrow') + '</kbd><span>Brakes</span></div>' +
        '<p>The car accelerates by itself. Short taps make small corrections; hold a side to slide into the bend and let go to straighten. Sliding near the edge of the road scores more, and a clean exit is a PERFECT. Driving help (Easy, Normal or Pro) is in Settings.</p><div class="acts"><button type="button" class="btn" data-a="helpback">Back</button><button type="button" class="btn go" data-a="go" data-v="' + sid + '">Go</button></div></div></section>';
    },
    pause() {
      const st = G.W.stage, lbl = st.endless ? st.name : st.free ? 'Free roam · ' + st.name : (st.bonus ? 'BONUS' : 'SS' + (st.si + 1)) + ' ' + st.name;
      return '<section class="screen"><div class="panel dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><span class="pix" style="color:var(--hot)">' + esc(lbl) + '</span><h2 id="dlg-t">Paused</h2><button type="button" class="btn go" data-a="resume">Resume</button><button type="button" class="btn" data-a="restart">' + (G.run && G.run.end ? (LANG === 'pt' ? 'Recomeçar' : 'Start again') : 'Restart stage') + '</button><button type="button" class="btn" data-a="settings" data-v="pause">Settings</button><button type="button" class="btn" data-a="quit">Leave stage</button></div></section>';
    },
    wrecked(o) {
      const st = G.W.stage, pct = Math.round(clamp(o.pct || 0, 0, 100));
      return '<section class="screen"><div class="panel dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t"><span class="pix" style="color:var(--bad)">' + esc(st.name) + ' · ' + pct + '%</span><h2 id="dlg-t">Car wrecked!</h2><p>Too much damage to continue the stage.</p><div class="acts"><button type="button" class="btn go" data-a="drive" data-v="' + esc(st.id) + '">Retry</button><button type="button" class="btn" data-a="rally" data-v="' + st.ci + '">Rally board</button></div></div></section>';
    },
    endres(o) {
      const pt = LANG === 'pt', km = (m) => (m / 1000).toFixed(2).replace('.', pt ? ',' : '.') + ' km', car = CAR_BY_ID[o.car] || CARS[0];
      if (o.fuga) {
        const stars = '★'.repeat(o.wanted || 1) + '☆'.repeat(5 - (o.wanted || 1));
        const ev = o.evaded || 0, bestEv = (Save.d.fuga && Save.d.fuga.bestEvaded) || ev;
        return '<section class="screen endres">' + bar(pt ? 'Fuga' : 'Chase', 'title') + '<div class="scroll"><div class="wrap"><div class="panel dlg" style="max-width:520px;width:auto;margin:0 auto;box-sizing:border-box">' +
          '<h2 style="margin:0 0 4px">' + esc(endCause(o.cause)) + '</h2><p style="margin:0">' + (pt ? 'Distância na fuga' : 'Escape distance') + '</p><div class="big">' + km(o.dist) + '</div>' +
          '<span class="pix" style="color:var(--hot)">' + (o.newBest ? (pt ? 'NOVO RECORDE!' : 'NEW RECORD!') : (pt ? 'Recorde: ' : 'Record: ') + km(Math.max(o.prev, o.dist))) + '</span>' +
          '<p style="margin:8px 0 4px"><b>' + (pt ? 'Procurado: ' : 'Wanted: ') + '</b><span style="color:#ffd23f;letter-spacing:2px">' + stars + '</span></p>' +
          '<p style="margin:4px 0"><b>' + (pt ? 'Viaturas despistadas: ' : 'Cruisers evaded: ') + ev + '</b>' + (bestEv > ev ? ' · ' + (pt ? 'Recorde: ' : 'Best: ') + bestEv : '') + '</p>' +
          '<p>' + esc(car.name) + ' · ' + (o.t ? fmtTime(o.t) + ' · ' : '') + '<b>+' + fmtCr(o.cr) + ' CR</b></p>' +
          '<div class="acts"><button type="button" class="btn go" data-a="fuga">' + (pt ? 'Fugir de novo' : 'Escape again') + '</button><button type="button" class="btn" data-a="endcopy">' + (pt ? 'Copiar recorde' : 'Copy record') + '</button></div></div></div></div></section>';
      }
      const rows = END_RIVALS.map(r => ({ n: r[1], m: r[0] * 1000 })).concat([{ n: pt ? 'Você' : 'You', m: o.dist, you: true }]).sort((a, b) => b.m - a.m);
      return '<section class="screen endres">' + bar(pt ? 'Estrada Sem Fim' : 'Endless Road', 'title') + '<div class="scroll"><div class="wrap"><div class="panel dlg" style="max-width:520px;width:auto;margin:0 auto;box-sizing:border-box">' +
        (o.crashed ? '<h2 style="margin:0 0 4px">' + esc(endCause(o.cause)) + '</h2><p style="margin:0">' + (pt ? 'Você percorreu' : 'You drove') + '</p><div class="big">' + km(o.dist) + '</div>' : '') +
        '<span class="pix" style="color:var(--hot)">' + (o.newBest ? (pt ? 'NOVO RECORDE!' : 'NEW RECORD!') : (pt ? 'Recorde: ' : 'Record: ') + km(Math.max(o.prev, o.dist))) + '</span>' + (o.crashed ? '' : '<div class="big">' + km(o.dist) + '</div>') +
        (o.crashed ? '<p id="endcd">' + (pt ? 'Recomeçando em 5 s · ' : 'Starting again in 5 s · ') + '<button type="button" class="btn endstay" data-a="endstay">' + (pt ? 'ficar aqui' : 'stay here') + '</button></p>' : '') +
        '<p>' + esc(car.name) + ' · ' + (o.t ? fmtTime(o.t) + ' · ' : '') + esc(o.leg) + '</p><p><b>+' + fmtCr(o.cr) + ' CR</b> · ' + (pt ? o.rank + 'º lugar' : ordEn(o.rank) + ' place') + '</p>' +
        '<table class="board">' + rows.map((r, i) => '<tr' + (r.you ? ' class="you"' : '') + '><td>' + (i + 1) + '</td><td>' + esc(r.n) + '</td><td class="t">' + km(r.m) + '</td></tr>').join('') + '</table>' +
        '<div class="acts"><button type="button" class="btn go" data-a="endless">' + (pt ? 'Correr de novo' : 'Go again') + '</button><button type="button" class="btn" data-a="endcopy">' + (pt ? 'Copiar recorde' : 'Copy record') + '</button></div></div></div></div></section>';
    },
    results(o) {
      const st = G.W.stage, c = st.country, mt = medalTimes(st);
      const medalChip = o.medal ? '<span class="chip ' + ['', 'bronze', 'silver', 'gold'][o.medal] + '">' + MEDAL_NAMES[o.medal] + ' medal</span>' : '<span class="chip">No medal · bronze is ' + fmtTime(mt[0]) + '</span>';
      const delta = o.prev == null ? '<span class="chip good">First time set</span>' : o.newBest ? '<span class="chip good">New best ' + fmtDelta(o.t - o.prev) + '</span>' : '<span class="chip bad">' + fmtDelta(o.t - o.prev) + ' off your best</span>';
      let news = '';
      if (o.rallyJust) news += '<div class="news">' + esc(c.rally) + ' classified: P' + o.rallyPos + ' of 8.' + (o.unlockedNext ? ' ' + esc(COUNTRIES[st.ci + 1].name) + ' is now open.' : (o.rallyPos > UNLOCK_POS && st.ci + 1 < COUNTRIES.length ? ' You need top ' + UNLOCK_POS + ' to open ' + esc(COUNTRIES[st.ci + 1].name) + '.' : '')) + '</div>';
      else if (o.unlockedNext) news += '<div class="news">You are up to P' + o.rallyPos + '. ' + esc(COUNTRIES[st.ci + 1].name) + ' is now open.</div>';
      if (o.unlockedBonus) news += '<div class="news">Bonus stage unlocked: ' + esc(o.unlockedBonus.name) + '.</div>';
      if (o.champion) news += '<div class="news">You are the Dustline champion.</div>';
      const nextM = o.medal < 3 ? 'Next: ' + MEDAL_NAMES[o.medal + 1].toLowerCase() + ' at ' + fmtTime(mt[o.medal]) : 'Every medal on this stage is yours';
      const nxt = nextAfter(st);
      const stag = st.bonus ? 'BONUS' : 'SS' + (st.si + 1);
      return '<section class="screen">' + bar('Stage complete', 'rally') + '<div class="scroll"><div class="wrap"><div class="plate rtime"><span class="pix">' + stag + ' · ' + esc(st.name) + ' · ' + esc(c.name) + '</span><div class="big">' + fmtTime(o.t) + '</div><div class="sub">' + medalChip + delta + '<span class="chip">P' + o.stagePos + ' of 8</span></div></div>' + news +
        '<div class="res"><div class="panel side"><h3>Stage times</h3>' + boardRows(o.board, timeCells) + '</div><div style="display:flex;flex-direction:column;gap:10px"><div class="panel pay"><h3 class="pix" style="color:var(--mute);margin:0 0 4px;font-weight:400">Prize money</h3>' + o.pay.map(p => '<div><span>' + esc(p[0]) + '</span><span class="num">+' + fmtCr(p[1]) + '</span></div>').join('') + '<div><span>Total</span><span class="num">+' + fmtCr(o.credits) + ' CR</span></div></div><p class="note" style="margin:0">' + nextM + (G.run.penalty ? ' · includes ' + G.run.penalty + 's of penalties' : '') + '</p>' +
        '<div class="acts">' + (o.champion || o.seasonDone ? '<button type="button" class="btn go" data-a="champ">Season finale</button>' : nxt ? '<button type="button" class="btn go" data-a="drive" data-v="' + esc(nxt.id) + '">Next stage<small>' + esc(nxt.name) + '</small></button>' : '<button type="button" class="btn go" data-a="rally" data-v="' + st.ci + '">Rally board</button>') + '<button type="button" class="btn" data-a="drive" data-v="' + esc(st.id) + '">Retry</button></div></div></div></div></div></section>';
    },
    workshop(id) {
      { const d = document.querySelector('.custd'); if (d) custOpen = d.open; }
      shopJob = null;
      if (id) shopCar = id;
      if (!shopCar || !isOwned(shopCar)) shopCar = Save.d.car;
      const c = CAR_BY_ID[shopCar], u = upOf(c.id), own = CARS.filter(k => isOwned(k.id));
      return '<section class="screen">' + bar('Workshop', shopFrom) + '<div class="scroll"><div class="wrap"><div class="shopscene' + (shopFull ? ' full' : '') + '" id="shopbox">' + shopBtns() + '</div>' +
        '<div class="carswap">' + (own.length > 1 ? '<button type="button" class="back" data-a="sprev" aria-label="Previous car">' + ICON_BACK + '</button>' : '') + '<div><b>' + esc(c.name) + '</b><span>' + (shopAnim.t < 2.6 ? 'On its way to the workshop' : 'On the lift') + '</span></div>' + (own.length > 1 ? '<button type="button" class="back" data-a="snext" aria-label="Next car">' + ICON_FWD + '</button>' : '') + '</div><p class="perk sperk">' + esc(perkLine(c.id)) + (c.id === 'quadrado' ? (LANG === 'pt' ? ' · olha a escada no teto!' : ' · see the ladder on the roof!') : '') + '</p>' +
        (c.id !== Save.d.car ? '<div class="acts"><button type="button" class="btn go sm" data-a="sselect">Drive this car</button></div>' : '') +
        shopTabs() + (shopTab === 'vis' ? custPanel(c.id, true) : '<p class="shophint">Tap a part to see it. Drag the picture to look round the car.</p><div class="shop panel">' + UP_KINDS.map(k => '<div class="uprow' + (Shop3D.focused === k[0] ? ' sel' : '') + '" data-k="' + k[0] + '"><button type="button" class="uprow-sel" data-a="sfocus" data-v="' + k[0] + '" aria-pressed="' + (Shop3D.focused === k[0]) + '"><b>' + k[1] + '</b><span>' + k[2] + '</span>' + upBar(c.id, k[0], u[k[0]]) + '</button><div class="lv">' + [0, 1, 2].map(i => '<i class="' + (i < u[k[0]] ? 'on' : '') + '"></i>').join('') + '</div>' + (u[k[0]] >= 3 ? '<span class="chip">Max</span>' : '<button type="button" class="btn sm" data-a="upg" data-v="' + k[0] + '"' + (Save.d.credits >= UP_COST[u[k[0]]] ? '' : ' disabled') + '>Upgrade<small>' + fmtCr(UP_COST[u[k[0]]]) + ' CR</small></button>') + '</div>').join('') + '</div>') + (JOBS_ON ? jobsPanel() : '') + '</div></div></section>';
    },
    champ() {
      const sb = seasonBoard(), win = sb.pos === 1;
      return '<section class="screen">' + bar(win ? 'Champion' : 'Season complete', 'rallies', '<span></span>') + '<div class="scroll"><div class="wrap"><div class="gar"><div class="turn"><canvas id="turn" width="96" height="72"></canvas></div><div class="ginfo"><span class="pix" style="color:var(--hot)">Eight rallies · twenty-four stages</span><h3>' + (win ? 'You won the title' : 'P' + sb.pos + ' in the championship') + '</h3><p>' + (win ? 'Every country, every surface, quicker than all seven rivals. The gold medals are still out there if you want them.' : 'The season is run. Improve any rally result to climb the table and take the title.') + '</p><div class="acts"><button type="button" class="btn go" data-a="rallies">Championship</button></div></div></div><div class="panel side"><h3>Final standings</h3>' + boardRows(sb.rows, r => '<td class="t">' + r.pts + ' pts</td>') + '</div></div></div></section>';
    },
  };
  const AFTER = {
    workshop() {
      const b = $('shopbox');
      if (b && !Shop3D.mount(b)) {
        b.innerHTML = '<canvas id="shopcv" width="160" height="100"></canvas>';
        const h = document.querySelector('.shophint');
        if (h && shopTab === 'up') h.textContent = LANG === 'pt' ? 'Melhore o motor, os pneus e a suspensão abaixo.' : 'Upgrade your engine, tyres and suspension below.';
      }
    },
    rally(ci) { document.querySelectorAll('[data-mini]').forEach(cv => drawMini(cv, STAGE_BY_ID[cv.dataset.mini], 14, 4)); drawCar($('pickcar'), Save.d.car, Save.d.paint[Save.d.car] || 0, 0.5); },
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
  // ----- the workshop scene: the car drives in off the street and up onto the lift -----
  let shopCar = null, shopFrom = 'title';
  const shopAnim = { t: 0, work: 0, sparks: [] };
  function drawShop(dt) {
    const A = shopAnim;
    if ($('shopgl')) {
      A.t += dt; if (A.work > 0) A.work -= dt;
      const jb = shopJob != null ? jobsList()[shopJob] : null;
      if (jb) Shop3D.draw(dt, A, jb.car, jb.paint, { up: { e: 0, t: 0, s: 0 }, cust: Object.assign({}, CUST_DEF) }); else { const id = shopCar || Save.d.car; Shop3D.draw(dt, A, id, Save.d.paint[id] || 0); }
      if (A.t >= 2.6 && !A.arrived) { A.arrived = true; const sp = document.querySelector('.carswap span'); if (sp) sp.textContent = T('On the lift'); }
      return;
    }
    const cv = $('shopcv'); if (!cv) return;
    const c = cv.getContext('2d'), W = cv.width, H = cv.height; c.imageSmoothingEnabled = false;
    A.t += dt; if (A.work > 0) A.work -= dt;
    const m = getModel('workshop'); bakeModel(m, m.Nang);
    const bx = 98, by = 66; // where the workshop stands
    // street, pavement and grass
    c.fillStyle = '#5a8a46'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#4c4a47'; c.fillRect(0, by - 18, bx - 20, 30);
    c.fillStyle = '#e9d27a'; for (let x = (-(A.t * 40) % 14 + 14) % 14 - 14; x < bx - 26; x += 14) c.fillRect(x, by - 3, 7, 1);
    c.fillStyle = '#9a958c'; c.fillRect(bx - 26, by - 18, 8, 30);
    c.globalAlpha = 0.3; drawBakedShadow(c, m, bx, by, 0); c.globalAlpha = 1;
    drawBaked(c, m, bx, by, 0);
    // the sign over the back wall
    c.fillStyle = '#d9372e'; c.fillRect(bx - 30, by - 40, 60, 11); c.fillStyle = '#1b1b20'; c.fillRect(bx - 29, by - 29, 2, 6); c.fillRect(bx + 27, by - 29, 2, 6);
    c.fillStyle = '#fff'; c.font = '8px Silkscreen, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(LANG === 'pt' ? 'OFICINA' : 'WORKSHOP', bx, by - 34.5);
    // the car: drives in, stops on the lift; the lift rises while the mechanics work
    const tx = bx - 1, ty = by + 0, k = smooth(clamp(A.t / 2.4, 0, 1));
    const x = lerp(-30, tx, k), lift = A.work > 0 ? Math.sin(clamp((1.4 - A.work) / 1.4, 0, 1) * Math.PI) * 6 : 0;
    const cm = carModel(shopCar || Save.d.car, Save.d.paint[shopCar || Save.d.car] || 0, 0, custOf(shopCar || Save.d.car));
    c.globalAlpha = 0.3; drawStackShadowLive(c, cm, x, ty, 0, lift); c.globalAlpha = 1;
    drawStackLive(c, cm, x, ty - lift, 0, { pitch: k < 1 ? -0.02 : 0 });
    if (k < 1 && Math.random() < 0.5) A.sparks.push({ x: x - 14, y: ty + 2, vx: -20 - Math.random() * 20, vy: -8 * Math.random(), l: 0.5, c: '#b9b2a4' });
    if (A.work > 0 && Math.random() < 0.8) for (let i = 0; i < 2; i++) A.sparks.push({ x: tx + (Math.random() - 0.5) * 20, y: ty + 4 - lift, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 30, l: 0.45, c: Math.random() < 0.5 ? '#ffd23f' : '#ff8a3c' });
    for (const s of A.sparks) { s.l -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 90 * dt; if (s.l > 0) { c.fillStyle = s.c; c.fillRect(Math.round(s.x), Math.round(s.y), 1, 1); } }
    A.sparks = A.sparks.filter(s => s.l > 0);
    if (A.t >= 2.6 && !A.arrived) { A.arrived = true; const sp = document.querySelector('.carswap span'); if (sp) sp.textContent = T('On the lift'); }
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
      case 'title': Audio2.back(); show('title'); break;
      case 'rallies': Audio2.click(); show('rallies'); break;
      case 'rally': Audio2.click(); show('rally', v != null && v !== '' && !isNaN(+v) ? +v : curCountry); break;
      case 'locked': Audio2.deny(); toast('Finish top ' + UNLOCK_POS + ' in ' + COUNTRIES[+v - 1].name); break;
      case 'lockedb': Audio2.deny(); toast('Finish Rali Brasil to unlock'); break;
      case 'garage': Audio2.click(); show('garage', v || 'title'); break;
      case 'gprev': Audio2.click(); garageIdx = (garageIdx + CARS.length - 1) % CARS.length; show('garage'); break;
      case 'gnext': Audio2.click(); garageIdx = (garageIdx + 1) % CARS.length; show('garage'); break;
      case 'paint': { const id = CARS[garageIdx].id; if (isOwned(id) && !custBuy(id, 'paint', v)) break; if (!isOwned(id) && !custOwned(id, 'paint', v)) { Audio2.deny(); toast(LANG === 'pt' ? 'Compre o carro primeiro' : 'Buy the car first'); break; } Audio2.click(); Save.d.paint[id] = +v; Save.store(); show('garage'); } break;
      case 'upg': { const id = shopCar || Save.d.car, u = upOf(id), lv = u[v] || 0, cost = UP_COST[lv];
        if (!(lv < 3 && Save.d.credits >= cost)) { Audio2.deny(); break; }
        const buy = (disc) => { const c2 = Math.round(cost * (1 - disc)); Save.d.credits -= c2; Save.d.up = Save.d.up || {}; Save.d.up[id] = Object.assign(upOf(id), { [v]: lv + 1 }); Save.store(); if (typeof achCheck === 'function') achCheck(false); Audio2.buy(); shopAnim.t = Math.max(shopAnim.t, 2.6); shopAnim.work = 1.4; Shop3D.focus(v, true); show('workshop'); toast(disc ? (LANG === 'pt' ? 'Peça instalada: ' + Math.round(disc * 100) + '% de desconto' : 'Fitted: ' + Math.round(disc * 100) + '% off') : 'Upgrade fitted'); };
        buy(0);
      } break;
      case 'jfix': { const [ji, jk] = String(v).split(':'), l = jobsList(), j = l[+ji]; if (!j) break; const ok = j.k === jk, pay = ok ? 300 : 80; Save.d.credits += pay; dailyHit('job'); Save.d.jobsDone = (Save.d.jobsDone || 0) + 1; achCheck(false); l.splice(+ji, 1); Save.store(); if (ok) { Audio2.wrench ? Audio2.wrench() : Audio2.buy(); } else Audio2.deny(); shopAnim.work = 1.4; Shop3D.focus(j.k, true); toast(ok ? (LANG === 'pt' ? 'Acertou! +300 CR' : 'Spot on! +300 CR') : (LANG === 'pt' ? 'Era ' : 'It was the ') + ({ e: LANG === 'pt' ? 'o motor' : 'engine', t: LANG === 'pt' ? 'o pneu' : 'tyres', s: LANG === 'pt' ? 'a suspensão' : 'suspension' })[j.k] + ' · +80 CR'); show('workshop'); } break;
      case 'job': { const l = jobsList(), j = l[+v]; if (!j) break; Save.d.credits += j.pay; dailyHit('job'); Save.d.jobsDone = (Save.d.jobsDone || 0) + 1; achCheck(false); l.splice(+v, 1); Save.store(); Audio2.wrench ? Audio2.wrench() : Audio2.buy(); shopAnim.work = 1.4; Shop3D.focus(j.k, true); toast((LANG === 'pt' ? 'Cliente feliz! +' : 'Happy customer! +') + j.pay + ' CR'); show('workshop'); } break;
      case 'wpaint': { const id = shopCar || Save.d.car; if (!custBuy(id, 'paint', v)) break; el.querySelector('.cpr') && el.querySelector('.cpr').remove(); el.classList.remove('lock'); Save.d.paint[id] = +v; Save.store(); Audio2.spray ? Audio2.spray() : Audio2.click(); shopAnim.work = 1.2; Shop3D.fx('spray'); el.parentElement.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b === el); b.setAttribute('aria-pressed', String(b === el)); }); } break;
      case 'cust': { const id = shopCar || Save.d.car, k = el.dataset.k; if (!custBuy(id, k, v)) break; el.querySelector('.cpr') && el.querySelector('.cpr').remove(); Save.d.cust = Save.d.cust || {}; const cu = Save.d.cust[id] = Object.assign({}, Save.d.cust[id] || {}); cu[k] = k === 'stripe' ? v : +v; Save.store(); Audio2.click(); Shop3D.fx(k === 'ride' ? 'bounce' : k === 'rim' ? null : 'spray'); if (k !== 'ride' && k !== 'rim' && Audio2.spray) Audio2.spray(); el.parentElement.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b === el); b.setAttribute('aria-pressed', String(b === el)); }); if (k === 'rim' || k === 'ride') Shop3D.focus(k === 'rim' ? 't' : null); } break;
      case 'stab': if (shopTab !== v) { shopTab = v; Audio2.click(); show('workshop'); } break;
      case 's3d': { const id = shopCar || Save.d.car;
        if (v === 'rev') { Shop3D.act('rev'); Audio2.rev && Audio2.rev(id); }
        else if (v === 'full') { Audio2.click(); shopFull = !shopFull; const b = $('shopbox'); if (b) { b.classList.toggle('full', shopFull); const keep = b.querySelector('#shopgl'); b.querySelectorAll('.sbtns,.s360,.sback').forEach(n => n.remove()); b.insertAdjacentHTML('afterbegin', shopBtns()); if (keep) b.appendChild(keep); } }
        else { Audio2.click(); const on = !!Shop3D.act(v); el.classList.toggle('on', on); el.setAttribute('aria-pressed', String(on)); }
      } break;
      case 'sfocus': custOpen = !!document.querySelector('.custd[open]'); Audio2.click(); Shop3D.focus(Shop3D.focused === v ? null : v); document.querySelectorAll('.uprow').forEach(r => { const on = r.dataset.k === Shop3D.focused; r.classList.toggle('sel', on); const sb = r.querySelector('.uprow-sel'); if (sb) sb.setAttribute('aria-pressed', String(on)); }); break;
      case 'sselect': Audio2.click(); Save.d.car = shopCar || Save.d.car; Save.store(); show('workshop'); toast('Your car'); break;
      case 'workshop': shopJob = null; shopFull = false; Shop3D.reset(); Audio2.click(); shopFrom = screen === 'garage' ? 'garage' : 'title'; shopCar = v || Save.d.car; shopAnim.t = 0; shopAnim.work = 0; shopAnim.arrived = false; shopAnim.sparks = []; show('workshop'); break;
      case 'sprev': case 'snext': { const own = CARS.filter(k => isOwned(k.id)); let i = own.findIndex(k => k.id === shopCar); i = (i + (a === 'snext' ? 1 : own.length - 1)) % own.length; shopCar = own[i].id; shopAnim.t = 0; shopAnim.arrived = false; Audio2.click(); show('workshop'); } break;
      case 'gselect': Audio2.click(); Save.d.car = CARS[garageIdx].id; Save.store(); show('garage'); break;
      case 'gbuy': { const c = CARS[garageIdx]; if (Save.d.credits >= c.price) { Save.d.credits -= c.price; Save.d.owned[c.id] = 1; Save.d.car = c.id; Save.store(); if (typeof achCheck === 'function') achCheck(false); Audio2.buy(); show('garage'); } else Audio2.deny(); } break;
      case 'settings': Audio2.click(); confirmReset = false; show('settings', v || 'title'); break;
      case 'set': {
        const k = el.dataset.k; set()[k] = isNaN(+v) ? v : +v; if (k === 'stab') set().cassist = ({ 3: 2, 2: 1, 0: 0 })[+v]; if (k === 'gfx' && +v) G.autoLow = false; Save.store(); applySettings(); Audio2.click(); show('settings'); if (k === 'ctl' && v === 'tilt') startTilt(true);
      } break;
      case 'lang': Audio2.click(); set().lang = LANG === 'pt' ? 'en' : 'pt'; Save.store(); applySettings(); show('title'); break;
      case 'askerase': confirmReset = true; show('settings'); break;
      case 'noerase': confirmReset = false; show('settings'); break;
      case 'erase': Save.reset(); confirmReset = false; applySettings(); show('title'); toast('Progress erased'); break;
      case 'full': try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else $('stage').requestFullscreen().catch(() => toast('Full screen is not available here')); } catch (e) { toast('Full screen is not available here'); } break;
      case 'endless': Audio2.click(); if (steerMode() === 'tilt') startTilt(true); startEndless(false); break;
      case 'fuga': Audio2.click(); if (steerMode() === 'tilt') startTilt(true); startEndless(true); break;
      case 'endstay': cancelEndAuto(); break;
      case 'endcopy': { cancelEndAuto(); const o = results || {}, pt = LANG === 'pt';
        const txt = o.fuga
          ? 'Dustline Rally · ' + (pt ? 'Fuga' : 'Chase') + ' | ' + ((o.dist || 0) / 1000).toFixed(2).replace('.', pt ? ',' : '.') + ' km · ' + (o.evaded || 0) + (pt ? ' viaturas despistadas' : ' cruisers evaded') + ' ' + (pt ? 'com ' : 'in ') + (CAR_BY_ID[o.car] || CARS[0]).name
          : 'Dustline Rally · ' + (pt ? 'Estrada Sem Fim' : 'Endless Road') + ' | ' + ((o.dist || 0) / 1000).toFixed(2).replace('.', pt ? ',' : '.') + ' km ' + (pt ? 'com ' : 'in ') + (CAR_BY_ID[o.car] || CARS[0]).name + ' | ' + (pt ? 'Trecho: ' : 'Leg: ') + (o.leg || '');
        const ok = () => toast(pt ? 'Copiado! Cole no WhatsApp' : 'Copied!'), ask = () => prompt(pt ? 'Copiar recorde' : 'Copy record', txt);
        try { navigator.clipboard.writeText(txt).then(ok, ask); } catch (e) { try { ask(); } catch (e2) { /* nothing */ } } } break;
      case 'drive': Audio2.click(); if (steerMode() === 'tilt') startTilt(true); if (!Save.d.seen.help4) { helpFrom = screen || 'title'; show('help', v); } else startStage(v); break;
      case 'go': Save.d.seen.help4 = 1; Save.store(); startStage(v); break;
      case 'helpback': Audio2.back(); show(helpFrom === 'rally' ? 'rally' : (helpFrom || 'title'), helpFrom === 'rally' ? curCountry : undefined); break;
      case 'resume': resume(); break;
      case 'pause': if (settingsFrom === 'pause') { show('pause'); } break;
      case 'restart': if (G.run && G.run.end) startEndless(!!G.run.end.fuga); else startStage(G.W.stage.id); break;
      case 'quit': wake(false); clearDust(); if (typeof endCleanup === 'function') endCleanup(); $('hud').classList.remove('endless', 'fuga'); if (G.run && G.run.end) show('title'); else if (G.W.stage.free) show('title'); else show('rally', G.W.stage.ci); break;
      case 'profile': Audio2.click(); show('profile'); break;
      case 'free': // one open map only: Vale do Sol, straight in
      case 'freego': v = 'br0'; Audio2.click(); if (!Save.d.seen.help4) { helpFrom = 'title'; show('help', v); } else startStage(v); break;
      case 'champ': Audio2.medal(3); show('champ'); break;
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
  function toAttract() {
    if (typeof freeReset === 'function') freeReset();
    if (typeof endCleanup === 'function') endCleanup();
    clearDust();
    G.attract = true; G.run = makeRun(G.W, 'onca', 0); G.ghost = null; G.ghostRec = null; G.state = 'attract'; debris.length = 0; results = null;
    $('hud').hidden = true; $('hud').classList.remove('endless', 'fuga', 'free');
  }
  function startStage(id) {
    const st = STAGE_BY_ID[id];
    if (!st) return;
    if (st.bonus && !stageUnlocked(st)) { Audio2.deny(); toast('Finish Rali Brasil to unlock'); return; }
    Shop3D.release();
    if (typeof endCleanup === 'function') endCleanup();
    clearDust();
    lastStage = st; results = null;
    show(''); $('hud').hidden = true;
    $('hud').classList.remove('endless', 'fuga');
    $('hud').classList.toggle('free', !!st.free);
    const stag = st.bonus ? T('BONUS') : 'SS' + (st.si + 1);
    $('l-ss').textContent = st.free ? T('Free roam') + ' · ' + T('No clock') : T(st.country.rally) + ' · ' + stag + ' · ' + fmt1(kmOf(miniOf(st).len)) + ' km · ' + T(TOD_NAME[st.tod]) + ' · ' + T(WX_NAME[st.weather]);
    $('l-name').textContent = st.name; $('l-blurb').textContent = T(st.blurb); $('l-perk').textContent = perkLine(Save.d.car, st); $('l-bar').style.width = '0'; $('loading').hidden = false;
    Audio2.music(false); Audio2.silence();
    const g = set().ghost ? Save.ghost(id) : null;
    const done = () => {
      $('loading').hidden = true; $('hud').hidden = false; if (!st.free && set().rmus) setTimeout(() => { if (G.state === 'race' && screen === '') Audio2.music(true, 'race'); }, 300);
      noteIdx = 0; saidTo = -1; voiced = -1; noteKey = ''; lastSurf = -1; surfT = 0; deltaT = 0;
      $('h-notes').innerHTML = ''; $('h-delta').hidden = true; $('h-count').hidden = true; $('h-wrong').hidden = true; $('h-reset').hidden = true; if ($('h-hp')) $('h-hp').hidden = true;
      $('h-ss').textContent = st.free ? T('Free roam') + ' · ' + st.name : stag + ' ' + st.name;
      // split ticks on the progress bar
      const tr = G.W.track, pr = $('h-prog'); pr.querySelectorAll('b').forEach(b => b.remove());
      for (const s of tr.splits) { const b = document.createElement('b'); b.style.left = ((s - tr.startI) / (tr.finishI - tr.startI) * 100) + '%'; pr.appendChild(b); }
      { const S = st.free ? 132 : 84, hm = $('h-map'); hm.width = hm.height = S; hm.style.width = hm.style.height = S + 'px'; mapBase = makeCanvas(S, S); mapBase.info = drawMini(mapBase, st, 8, 2); mapBase.S = S; if (st.free) freeMapMarks(mapBase, G.W); }
      applySettings();
      G.W.bakedAll = true;
      stuckT = 0;
      if (steerMode() === 'tilt') { an.tiltZero = an.tiltRaw; }
      wake(true);
    };
    loadStage(id, Save.d.car, Save.d.paint[Save.d.car] || 0, { ghost: st.free ? null : g, mode: st.free ? 'free' : undefined }).then(done);
  }
  // ---- Estrada Sem Fim "Volta ao Mundo" & Modo Fuga ----
  function startEndless(isFuga) {
    Shop3D.release(); if (typeof endCleanup === 'function') endCleanup(); results = null; clearDust();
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
    $('l-bar').style.width = '0'; $('loading').hidden = false; Audio2.music(false); Audio2.silence();
    loadStage(st.id, Save.d.car, Save.d.paint[Save.d.car] || 0, {}).then(() => {
      G.run.end = E; G.run.mode = 'endless';
      if (fuga && typeof fugaInitLeg === 'function') fugaInitLeg(E, G.W.track);
      $('loading').hidden = true; $('hud').hidden = false;
      if (set().rmus) setTimeout(() => { if (G.state === 'race' && screen === '') Audio2.music(true, 'race'); }, 300);
      endLegUI(st); applySettings(); G.W.bakedAll = true; stuckT = 0; if (steerMode() === 'tilt') an.tiltZero = an.tiltRaw; wake(true);
    });
  }
  function endLegUI(st) {
    noteIdx = 0; saidTo = -1; voiced = -1; noteKey = ''; lastSurf = -1; surfT = 0; deltaT = 0;
    $('h-notes').innerHTML = ''; $('h-delta').hidden = true; $('h-wrong').hidden = true; $('h-reset').hidden = true; if ($('h-hp')) $('h-hp').hidden = true; $('h-prog').querySelectorAll('b').forEach(b => b.remove());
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
      toast(pt ? 'Arco de reparo! Carro consertado' : 'Repair arch! Car patched up');
      Audio2.buy && Audio2.buy();
    } else if (E.lastLook !== st.sub) {
      if (E.lastLook) toast(st.sub);
    }
    E.lastLook = st.sub;
  };
  U.endOver = (run) => { wake(false); results = endBank(run); $('h-notes').innerHTML = ''; noteKey = ''; toast(endCause(run.end && run.end.cause)); };
  function endCause(c) { const pt = LANG === 'pt'; return c === 'busted' ? (pt ? 'PRESO!' : 'BUSTED!') : c === 'dust' ? (pt ? 'A poeira te pegou!' : 'The dust caught you!') : c === 'lost' ? (pt ? 'Perdeu a estrada!' : 'Lost the road!') : c === 'water' ? (pt ? 'Atolou no rio!' : 'Stuck in the river!') : (pt ? 'Bateu!' : 'Crashed!'); }
  // after a crash the run starts again by itself in 5 s, unless you choose to stay on the results
  let endAutoT = 0;
  function cancelEndAuto() { if (endAutoT) { clearInterval(endAutoT); endAutoT = 0; } const e = $('endcd'); if (e) e.remove(); }
  function endAuto() {
    clearInterval(endAutoT); endAutoT = 0;
    if (document.hidden) return;
    let n = 5;
    endAutoT = setInterval(() => {
      const e = $('endcd');
      if (document.hidden || !e || screen !== 'endres') { cancelEndAuto(); return; }
      n--;
      if (n <= 0) { cancelEndAuto(); act('endless'); }
      else e.firstChild.textContent = (LANG === 'pt' ? 'Recomeçando em ' : 'Starting again in ') + n + ' s · ';
    }, 1000);
  }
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
  function noteCard(n, cls) {
    const col = n.kind === 'turn' ? SEV_COL[n.hp ? 1 : n.sev] : n.kind === 'finish' ? '#ffffff' : '#ffd23f';
    let big, small = '';
    if (n.kind === 'turn') { big = n.hp ? 'HP' : n.sq ? 'SQ' : String(n.sev); small = (n.dir < 0 ? 'left' : 'right') + (n.long ? ' long' : '') + (n.hp ? ' hairpin' : n.sq ? ' square' : ''); }
    else { big = ({ jump: 'Crest', water: 'Water', bridge: 'Bridge', finish: 'Finish' })[n.kind]; }
    return '<div class="pn ' + (cls || '') + '" style="--c:' + col + '">' + (n.kind === 'finish' ? '' : arrowSVG(n)) + '<div>' + T(big) + (small ? '<small>' + T(small) + '</small>' : '') + '</div></div>';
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
    if (screen === 'workshop') drawShop(dt);
    if (tc) { if (screen === 'champ') { const m = getModel('trophy'); bakeModel(m, 96); const c = tc.getContext('2d'); c.clearRect(0, 0, 96, 72); drawBaked(c, m, 48, 52, ang); } else drawCar(tc, CARS[garageIdx].id, Save.d.paint[CARS[garageIdx].id] || 0, ang); }
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
    pollPad();
    if (!G.run || $('hud').hidden) return;
    const run = G.run, car = run.car, tr = G.W.track;
    if (run.end) endHud(run); else { $('h-time').classList.remove('low'); $('h-time').textContent = fmtTime(run.state === 'done' ? run.finishT : run.t + run.penalty); }
    const kmh = kmhOf(car.speed);
    $('h-speed').textContent = Math.round(set().mph ? kmh * 0.621 : kmh);
    $('h-gear').textContent = car.vf < -2 ? 'R' : car.gear;
    $('h-prog').firstElementChild.style.width = clamp((car.fi - tr.startI) / (tr.finishI - tr.startI) * 100, 0, 100) + '%';
    if (countT > 0) { countT -= dt; if (countT <= 0) $('h-count').hidden = true; }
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
    { const hd = $('h-drift'), fl = $('t-float');
      fl.classList.toggle('l', !!(run._holdT > 0 && run._holdDir < 0)); fl.classList.toggle('r', !!(run._holdT > 0 && run._holdDir > 0));
      if (run.dLost > 0) { run.dLost -= dt; hd.hidden = false; hd.className = 'lost'; hd.firstElementChild.textContent = T('Lost it'); hd.lastElementChild.textContent = ''; }
      else if (run.pfShow > 0) { run.pfShow -= dt; hd.hidden = false; if (hd.className !== 'pf') { hd.className = 'pf'; } hd.firstElementChild.textContent = 'PERFECT'; hd.lastElementChild.textContent = '+' + Math.round(run.pfBonus || 0) + (run.dCombo > 1 ? ' x' + run.dCombo : ''); }
      else if (run.dOn && run.dCur > 3) { hd.hidden = false; hd.className = ''; hd.firstElementChild.textContent = Math.round(run.dCur); hd.lastElementChild.textContent = T('Drift') + (run.dCombo > 1 ? ' x' + run.dCombo : ''); if ((run.dEdge || 1) > 1) { const em = document.createElement('em'); em.textContent = T('Edge') + ' x' + run.dEdge; hd.lastElementChild.appendChild(em); } }
      else if (run.dShow > 0) { run.dShow -= dt; hd.hidden = false; hd.className = 'bank'; hd.firstElementChild.textContent = '+' + Math.round(run.dLast); hd.lastElementChild.textContent = T('Total') + ' ' + Math.round(run.dPts || 0); }
      else hd.hidden = true;
      if ((run.dCombo || 0) > (run._hc || 0)) { U.haptic(12); if (run.dCombo === 5) dailyHit('drift'); } run._hc = run.dCombo || 0;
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
    // car integrity bar in rally stages: always on, flashes red when a knock takes health
    const hpEl = $('h-hp');
    if (hpEl) {
      const showHp = !run.end && !run.W.free && car.hp != null;
      hpEl.classList.toggle('hit', !!(car.hpHitT && performance.now() - car.hpHitT < 450));
      hpEl.hidden = !showHp;
      if (showHp) {
        const pct = clamp(car.hp, 0, 100);
        hpEl.firstElementChild.style.width = pct.toFixed(1) + '%';
        hpEl.firstElementChild.style.background = pct > 55 ? '#46d98a' : pct > 25 ? '#f6c62c' : '#ff4a3a';
      }
    }
    // results after a breath
    if (run.state === 'done' && results && run.doneT > 1.7 && screen === '') { if (results.wrecked) { show('wrecked', results); } else if (results.endless) { const cr = results.crashed && !results.fuga; show('endres', results); $('hud').classList.remove('endless', 'fuga'); if (cr) endAuto(); } else { show('results', results); if (results.medal) Audio2.medal(results.medal); } }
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
  U.count = (n) => { const e = $('h-count'); e.hidden = false; e.textContent = n === 0 ? T('GO') : n; e.className = n === 0 ? 'go pop' : 'pop'; void e.offsetWidth; countT = n === 0 ? 0.9 : 1.2; };
  U.split = (run, i) => {
    const best = Save.d.best[run.W.stage.id], e = $('h-delta'), t = run.splitT[i];
    if (best && best.splits && best.splits[i] != null) { const d = t - best.splits[i]; e.textContent = fmtDelta(d); e.className = d <= 0 ? 'good' : 'bad'; }
    else { e.textContent = T('Split ' + (i + 1)); e.className = 'neu'; }
    e.hidden = false; deltaT = 3.2;
  };
  U.finish = (run) => { if (G.attract) return; wake(false); results = bankRun(run); $('h-notes').innerHTML = ''; noteKey = ''; toast('Finish'); Audio2.call([results.medal === 3 ? 'done_gold' : results.newBest && results.prev != null ? 'done_best' : results.medal === 2 ? 'done_silver' : results.medal === 1 ? 'done_bronze' : 'done_ok']); };
  function toast(t) { const e = $('toast'); e.textContent = T(t); e.classList.add('on'); toastT = 1.8; }
  U.toast = toast;
  U.haptic = (ms) => { if (set().vib && touchMode && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* no haptics */ } } };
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
      cancelEndAuto();
      Audio2.silence(); Audio2.music(false); Audio2.suspend(true);
      wake(false); clearTouch();
      for (const k in keys) keys[k] = false;
      if (Save.flushMirror) Save.flushMirror();
    };
    const back = () => {
      if (G.state === 'race' && screen === '') { pause(); return true; }
      if (G.state === 'paused' && screen === 'pause') { resume(); return true; }
      if (screen === 'workshop' && shopFull) { const fb = $('ui').querySelector('.sfull'); if (fb) { fb.click(); return true; } }
      const b = screen && screen !== 'title' ? $('ui').querySelector('.back,[data-a="helpback"]') : null;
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
    { const stage = $('stage'), fl = $('t-float');
      const down = (e) => {
        if (G.state !== 'race' || screen !== '') return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.target.closest && e.target.closest('button,.screen,a,input,#h-map')) return;
        e.preventDefault(); Audio2.init();
        const dir = e.clientX < window.innerWidth / 2 ? -1 : 1;
        holdIds[e.pointerId] = { x: e.clientX, y: e.clientY, dir };
        holdN = Object.keys(holdIds).length;
        fl.style.left = e.clientX + 'px'; fl.style.top = e.clientY + 'px'; fl.classList.add('on');
      };
      const move = (e) => {
        const h = holdIds[e.pointerId]; if (!h) return;
        h.x = e.clientX; h.y = e.clientY; h.dir = e.clientX < window.innerWidth / 2 ? -1 : 1;
        fl.style.left = h.x + 'px'; fl.style.top = h.y + 'px';
      };
      const up = (e) => {
        if (!holdIds[e.pointerId]) return;
        delete holdIds[e.pointerId];
        const ks = Object.keys(holdIds); holdN = ks.length;
        if (!holdN) fl.classList.remove('on', 'l', 'r');
        else { const h = holdIds[ks[ks.length - 1]]; fl.style.left = h.x + 'px'; fl.style.top = h.y + 'px'; }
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
    Save.initMirror(() => { unlockAll(); applySettings(); if (screen === 'title') show('title'); });
    const ns = nextStage();
    loadStage(ns.id, 'onca', 0, { attract: true, quiet: true }).then(() => { G.W.bakedAll = true; });
  };
  U.show = show; U.startStage = startStage; U.isTouch = () => touchMode; U.setTouch = (v) => { touchMode = v; applySettings(); };
  return U;
})();
