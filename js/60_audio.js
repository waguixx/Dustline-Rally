'use strict';
// ---------- sound: everything is synthesised ----------
const ENGINE_VOICE = {
  _: { r2: 0.5, r3: 1.505, lr: 0.5, ld: 0.15, fl: 1, q: 2.5 },
  besouro: { r2: 0.5, r3: 0.752, lr: 0.25, ld: 0.9, fl: 0.75, q: 3.5 }, // air-cooled boxer: a lumpy putter
  kombosa: { r2: 0.5, r3: 0.748, lr: 0.25, ld: 1, fl: 0.65, q: 3.5 },
  bugre: { r2: 0.5, r3: 0.755, lr: 0.25, ld: 0.8, fl: 0.85, q: 3 },
  opalao: { r2: 0.5, r3: 1.5, lr: 0.75, ld: 0.18, fl: 0.9, q: 2 }, // straight six: smooth and deep
  rebelde: { r2: 0.5, r3: 0.501, lr: 0.5, ld: 1.1, fl: 0.6, q: 4 }, // V8 burble
  sertanejo: { r2: 0.333, r3: 2.01, lr: 1, ld: 0.7, fl: 0.7, q: 1.5 }, // diesel clatter
  onca: { r2: 0.5, r3: 0.752, lr: 0.25, ld: 0.6, fl: 1.1, q: 3 },
  gaivota: { r2: 0.5, r3: 2.0, lr: 0.5, ld: 0.2, fl: 1.25, q: 3 }, // eager little four
  quadrado: { r2: 0.5, r3: 1.505, lr: 0.5, ld: 0.3, fl: 1, q: 2.5 },
};
const Audio2 = (() => {
  let engLfo, lfoG, ac = null, master, comp, engGain, engFilt, o1, o2, o3, skidGain, skidFilt, rollGain, rollFilt, ambGain, ambFilt, crowdGain, musGain, noiseBuf, sirOsc, sirFilt, sirGain, sirPhase = 0, chopGain, chopLfo, chopMod, turboOsc, turboGain, puddleFilt, puddleGain;
  let musVol = 0.7, vol = 0.8, musicOn = true, musicTimer = null, musStep = 0, musNext = 0, musWanted = false, ready = false, activeRev = null;
  const A = {};
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ac = new AC(); } catch (e) { return; }
    if (ac.state !== 'running') ac.resume().catch(() => {});
    master = ac.createGain(); master.gain.value = vol;
    comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
    master.connect(comp); comp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 5, ac.sampleRate);
    const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const noise = () => { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.start(); return s; };
    // engine
    engGain = ac.createGain(); engGain.gain.value = 0; engFilt = ac.createBiquadFilter(); engFilt.type = 'lowpass'; engFilt.frequency.value = 500; engFilt.Q.value = 2.5;
    o1 = ac.createOscillator(); o1.type = 'sawtooth'; o2 = ac.createOscillator(); o2.type = 'square'; o3 = ac.createOscillator(); o3.type = 'sawtooth';
    const g1 = ac.createGain(); g1.gain.value = 0.5; const g2 = ac.createGain(); g2.gain.value = 0.24; const g3 = ac.createGain(); g3.gain.value = 0.3;
    o1.connect(g1); o2.connect(g2); o3.connect(g3); g1.connect(engFilt); g2.connect(engFilt); g3.connect(engFilt); engFilt.connect(engGain); engGain.connect(master);
    o1.start(); o2.start(); o3.start();
    engLfo = ac.createOscillator(); engLfo.type = 'square'; lfoG = ac.createGain(); lfoG.gain.value = 0; engLfo.connect(lfoG); lfoG.connect(engGain.gain); engLfo.start();
    // turbo whine (gaivota, onca, or Engine lv 3)
    turboOsc = ac.createOscillator(); turboOsc.type = 'sine'; turboOsc.frequency.value = 2200;
    turboGain = ac.createGain(); turboGain.gain.value = 0;
    turboOsc.connect(turboGain); turboGain.connect(master); turboOsc.start();
    // continuous puddle water spray
    puddleFilt = ac.createBiquadFilter(); puddleFilt.type = 'bandpass'; puddleFilt.frequency.value = 1400; puddleFilt.Q.value = 1.1;
    puddleGain = ac.createGain(); puddleGain.gain.value = 0;
    noise().connect(puddleFilt); puddleFilt.connect(puddleGain); puddleGain.connect(master);
    // tyres
    skidGain = ac.createGain(); skidGain.gain.value = 0; skidFilt = ac.createBiquadFilter(); skidFilt.type = 'bandpass'; skidFilt.frequency.value = 1000; skidFilt.Q.value = 5;
    noise().connect(skidFilt); skidFilt.connect(skidGain); skidGain.connect(master);
    rollGain = ac.createGain(); rollGain.gain.value = 0; rollFilt = ac.createBiquadFilter(); rollFilt.type = 'lowpass'; rollFilt.frequency.value = 500;
    noise().connect(rollFilt); rollFilt.connect(rollGain); rollGain.connect(master);
    // weather and crowd
    ambGain = ac.createGain(); ambGain.gain.value = 0; ambFilt = ac.createBiquadFilter(); ambFilt.type = 'highpass'; ambFilt.frequency.value = 2500;
    noise().connect(ambFilt); ambFilt.connect(ambGain); ambGain.connect(master);
    crowdGain = ac.createGain(); crowdGain.gain.value = 0; const cf = ac.createBiquadFilter(); cf.type = 'bandpass'; cf.frequency.value = 1100; cf.Q.value = 0.8;
    const lfo = ac.createOscillator(); lfo.frequency.value = 7; const lg = ac.createGain(); lg.gain.value = 300; lfo.connect(lg); lg.connect(cf.frequency); lfo.start();
    noise().connect(cf); cf.connect(crowdGain); crowdGain.connect(master);
    // police siren (Modo Fuga)
    sirOsc = ac.createOscillator(); sirOsc.type = 'sawtooth';
    sirFilt = ac.createBiquadFilter(); sirFilt.type = 'bandpass'; sirFilt.frequency.value = 950; sirFilt.Q.value = 1.6;
    sirGain = ac.createGain(); sirGain.gain.value = 0;
    sirOsc.connect(sirFilt); sirFilt.connect(sirGain); sirGain.connect(master);
    sirOsc.start();
    // 5* police helicopter rotor (Modo Fuga): lowpass noise pulsed at ~11 Hz
    const chF = ac.createBiquadFilter(); chF.type = 'lowpass'; chF.frequency.value = 165; chF.Q.value = 2.2;
    chopGain = ac.createGain(); chopGain.gain.value = 0;
    chopLfo = ac.createOscillator(); chopLfo.type = 'sine'; chopLfo.frequency.value = 11.5;
    chopMod = ac.createGain(); chopMod.gain.value = 0;
    chopLfo.connect(chopMod); chopMod.connect(chopGain.gain); chopLfo.start();
    noise().connect(chF); chF.connect(chopGain); chopGain.connect(master);
    musGain = ac.createGain(); musGain.gain.value = 0.5 * musVol; musGain.connect(comp);
    ready = true;
    if (musWanted) A.music(true);
  }
  function tone(f, t0, dur, type, g, f2, dest) {
    if (!ready) return;
    const o = ac.createOscillator(), gg = ac.createGain(); o.type = type || 'square'; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    const atk = Math.min(0.008, dur * 0.4);
    gg.gain.setValueAtTime(0.0001, t0); gg.gain.exponentialRampToValueAtTime(Math.max(0.0002, g), t0 + atk); gg.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); gg.gain.linearRampToValueAtTime(0, t0 + dur + 0.015);
    o.connect(gg); gg.connect(dest || master);
    o.onended = () => { o.disconnect(); gg.disconnect(); };
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function burst(t0, dur, g, type, f, q, f2, dest) {
    if (!ready) return;
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t0); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + dur); fl.Q.value = q || 1;
    const gg = ac.createGain(), atk = Math.min(0.002, dur * 0.25);
    gg.gain.setValueAtTime(0.0001, t0); gg.gain.linearRampToValueAtTime(Math.max(0.0002, g), t0 + atk); gg.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); gg.gain.linearRampToValueAtTime(0, t0 + dur + 0.015);
    s.connect(fl); fl.connect(gg); gg.connect(dest || master);
    s.onended = () => { s.disconnect(); fl.disconnect(); gg.disconnect(); };
    s.start(t0, Math.random()); s.stop(t0 + dur + 0.02);
  }
  A.init = () => { init(); };
  A.setVol = (v) => { vol = v; if (master) master.gain.setTargetAtTime(v, ac.currentTime, 0.015); };
  A.setMusVol = (v) => { musVol = v; if (musGain) musGain.gain.setTargetAtTime(0.5 * v, ac.currentTime, 0.015); if (ogg && ogg.active) ogg.active.volume = clamp(v * 0.55, 0, 1); };
  A.click = () => { if (ready) tone(660, ac.currentTime, 0.05, 'square', 0.06, 880); };
  A.back = () => { if (ready) tone(520, ac.currentTime, 0.06, 'square', 0.05, 360); };
  A.deny = () => { if (ready) { tone(160, ac.currentTime, 0.12, 'sawtooth', 0.08); tone(120, ac.currentTime + 0.1, 0.14, 'sawtooth', 0.08); } };
  A.spray = () => { if (ready) burst(ac.currentTime, 0.7, 0.16, 'highpass', 3500, 0.7, null); };
  A.wrench = () => { if (!ready) return; const t0 = ac.currentTime; for (let i = 0; i < 9; i++) { tone(95 + (i % 2) * 20, t0 + i * 0.045, 0.04, 'square', 0.05); burst(t0 + i * 0.045, 0.03, 0.06, 'bandpass', 2400, 2, null); } };
  // a blip of the throttle in the workshop, in the car's own voice, with a backfire as the revs drop
  A.rev = (id) => { init(); if (!ready) return; const sp = (typeof CAR_BY_ID !== 'undefined' && CAR_BY_ID[id]) || {}, EV = ENGINE_VOICE[id] || ENGINE_VOICE._, base = sp.eng || 56, t0 = ac.currentTime, dur = 1.6;
    if (activeRev) { activeRev(t0); activeRev = null; }
    const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = EV.q; const g = ac.createGain(); g.gain.value = 0.0001; fl.connect(g); g.connect(master);
    const fr = (k, r) => base * (1 + k * 2.3) * r, nodes = [fl, g], oscs = [];
    for (const [ty, r, gv] of [['sawtooth', 1, 0.5], ['square', EV.r2, 0.24], ['sawtooth', EV.r3, 0.3]]) { const o = ac.createOscillator(), og = ac.createGain(); o.type = ty; og.gain.value = gv; o.connect(og); og.connect(fl);
      o.frequency.setValueAtTime(fr(0.08, r), t0); o.frequency.linearRampToValueAtTime(fr(0.9, r), t0 + 0.45); o.frequency.setTargetAtTime(fr(0.08, r), t0 + 0.55, 0.28); o.start(t0); o.stop(t0 + dur + 0.08); nodes.push(o, og); oscs.push(o); }
    const lf = ac.createOscillator(), lg = ac.createGain(); lf.type = 'square'; lf.connect(lg); lg.connect(g.gain);
    lf.frequency.setValueAtTime(fr(0.08, EV.lr), t0); lf.frequency.linearRampToValueAtTime(fr(0.9, EV.lr), t0 + 0.45); lf.frequency.setTargetAtTime(fr(0.08, EV.lr), t0 + 0.55, 0.28);
    lg.gain.setValueAtTime(EV.ld * 0.05, t0); lg.gain.setValueAtTime(EV.ld * 0.05, t0 + dur - 0.35); lg.gain.linearRampToValueAtTime(0, t0 + dur + 0.04);
    lf.start(t0); lf.stop(t0 + dur + 0.08); nodes.push(lf, lg); oscs.push(lf);
    fl.frequency.setValueAtTime(340 * EV.fl, t0); fl.frequency.linearRampToValueAtTime(2120 * EV.fl, t0 + 0.45); fl.frequency.setTargetAtTime(340 * EV.fl, t0 + 0.55, 0.3);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.17, t0 + 0.06); g.gain.exponentialRampToValueAtTime(0.08, t0 + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); g.gain.linearRampToValueAtTime(0, t0 + dur + 0.04);
    let done = false;
    const clean = () => { if (done) return; done = true; for (const n of nodes) try { n.disconnect(); } catch (e) {} if (activeRev === stopRev) activeRev = null; };
    const stopRev = (t) => { if (done) return; try { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.015); lg.gain.cancelScheduledValues(t); lg.gain.setTargetAtTime(0, t, 0.015); } catch (e) {} for (const o of oscs) try { o.stop(t + 0.08); } catch (e) {} };
    lf.onended = clean; activeRev = stopRev;
    burst(t0 + 0.62, 0.09, 0.32, 'lowpass', 900, 1, 180); tone(70, t0 + 0.62, 0.12, 'sine', 0.28, 40); };
  A.buy = () => { if (ready) [523, 659, 784, 1047].forEach((f, i) => tone(f, ac.currentTime + i * 0.07, 0.16, 'square', 0.07)); };
  A.beep = (n) => { if (ready) tone(n === 0 ? 880 : 440, ac.currentTime, n === 0 ? 0.5 : 0.16, 'square', 0.12); };
  A.perfect = () => { if (ready) { const t0 = ac.currentTime; [988, 1319, 1976].forEach((f, i) => tone(f, t0 + i * 0.05, 0.16, 'triangle', 0.12)); burst(t0, 0.18, 0.05, 'highpass', 5000, 0.8, null); } };
  A.launch = () => { if (!ready) return; const t0 = ac.currentTime; [440, 659, 880, 1319].forEach((f, i) => tone(f, t0 + i * 0.035, 0.18, 'triangle', 0.13, f * 1.06)); burst(t0, 0.14, 0.18, 'bandpass', 2200, 1.4, 900); };
  A.chime = () => { if (ready) { tone(784, ac.currentTime, 0.12, 'triangle', 0.16); tone(1175, ac.currentTime + 0.09, 0.22, 'triangle', 0.16); } };
  A.finish = () => { if (ready) [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, ac.currentTime + i * 0.09, 0.3, 'triangle', 0.14)); };
  A.medal = (m) => { if (ready) { const b = [392, 440, 523, 659][m - 1] || 392;[1, 1.25, 1.5, 2, 2.5, 3].forEach((k, i) => tone(b * k, ac.currentTime + i * 0.08, 0.35, m >= 4 ? 'triangle' : 'square', m >= 4 ? 0.09 : 0.06)); } };
  A.thud = (v) => { if (ready) { tone(110, ac.currentTime, 0.2, 'sine', 0.35 * v + 0.08, 40); burst(ac.currentTime, 0.14, 0.2 * v + 0.04, 'lowpass', 700, 1, 200); } };
  A.crash = (v) => { if (ready) { burst(ac.currentTime, 0.3, 0.35 * v + 0.1, 'lowpass', 2400, 1, 300); tone(80, ac.currentTime, 0.22, 'sine', 0.4 * v + 0.1, 36); tone(310, ac.currentTime, 0.07, 'square', 0.07, 120); } };
  A.knock = () => { if (ready) { burst(ac.currentTime, 0.09, 0.2, 'bandpass', 1500, 2, 600); tone(240, ac.currentTime, 0.06, 'square', 0.06, 110); } };
  A.pop = () => { if (!ready) return; const t0 = ac.currentTime; burst(t0, 0.22, 0.34, 'lowpass', 1400, 0.8, 160); tone(150, t0, 0.18, 'sine', 0.22, 45); tone(900, t0, 0.05, 'square', 0.05, 300); };
  A.backfire = (big) => { if (!ready) return; const t0 = ac.currentTime; burst(t0, big ? 0.13 : 0.09, big ? 0.38 : 0.25, 'lowpass', 1150, 0.9, 140); burst(t0 + 0.005, 0.045, big ? 0.2 : 0.13, 'bandpass', 1750, 1.4, 520); tone(78, t0, 0.08, 'square', big ? 0.14 : 0.09, 44); };
  A.crunch = () => { if (!ready) return; const t0 = ac.currentTime; burst(t0, 0.14, 0.14, 'bandpass', 1900, 1.4, 750); burst(t0 + 0.03, 0.1, 0.1, 'highpass', 2800, 0.9, 1400); };
  A.ping = (prox) => { if (!ready) return; const p = clamp(prox || 0, 0, 1); tone(520 + p * 660, ac.currentTime, 0.075, 'sine', 0.045 + p * 0.045, 620 + p * 740); };
  A.splash = () => { if (ready) burst(ac.currentTime, 0.5, 0.3, 'bandpass', 2600, 0.7, 700); };
  A.whoosh = () => { if (ready) burst(ac.currentTime, 0.35, 0.1, 'bandpass', 500, 1.5, 1600); };
  let crowdNear = 0, prevThr = 0, prevGear = 1, crackleCd = 0, sputCd = 0, surfCd = 0, bovCd = 0;
  A.update = (run, dt, G) => {
    if (!ready) return;
    const car = run.car, t = ac.currentTime, quiet = G.state !== 'race';
    const gainM = quiet ? (G.state === 'attract' ? 0.25 : 0) : 1;
    const sp = car.spec, rpm = car.rpm;
    const base = sp.eng || 56;
    const lowHp = !quiet && car.hp != null && car.hp < 25 && (run.state === 'run' || run.state === 'free');
    const sput = lowHp && (Math.sin(t * 27) * Math.sin(t * 11.3) > 0.35) ? 0.55 : 1;
    const f = base * (1 + rpm * 2.3) * (car.shiftT > 0 ? 0.9 : 1) * (lowHp ? 0.92 + 0.08 * sput : 1);
    const EV = ENGINE_VOICE[sp.id] || ENGINE_VOICE._;
    o1.frequency.setTargetAtTime(f, t, 0.03); o2.frequency.setTargetAtTime(f * EV.r2, t, 0.03); o3.frequency.setTargetAtTime(f * EV.r3, t, 0.03);
    engLfo.frequency.setTargetAtTime(f * EV.lr, t, 0.03); lfoG.gain.setTargetAtTime(EV.ld * (0.04 + car.thr * 0.05) * gainM, t, 0.05);
    engFilt.frequency.setTargetAtTime((240 + rpm * 1220 + car.thr * 720) * EV.fl, t, 0.05); engFilt.Q.value = EV.q;
    engGain.gain.setTargetAtTime((0.045 + car.thr * 0.075 + rpm * 0.03) * gainM * sput, t, 0.04);
    if (sputCd > 0) sputCd -= dt;
    if (lowHp && sput < 0.7 && sputCd <= 0) { sputCd = 0.22 + Math.random() * 0.35; burst(t, 0.045, 0.11, 'lowpass', 640, 1.2, 150); }
    // turbo whine + blow-off valve (gaivota, onca, or Engine lv 3)
    const engLv = (typeof upOf === 'function' && Save.d && Save.d.owned && Save.d.owned[sp.id]) ? (upOf(sp.id).e || 0) : 0;
    const hasTurbo = sp.id === 'gaivota' || sp.id === 'onca' || engLv >= 3;
    if (turboOsc && turboGain) {
      if (hasTurbo && !quiet) {
        const spool = clamp((rpm - 0.32) / 0.68, 0, 1) * (0.35 + 0.65 * car.thr);
        turboOsc.frequency.setTargetAtTime(1750 + rpm * 2300 + car.thr * 380, t, 0.06);
        turboGain.gain.setTargetAtTime(spool * 0.028 * gainM, t, 0.05);
      } else turboGain.gain.setTargetAtTime(0, t, 0.05);
    }
    if (bovCd > 0) bovCd -= dt;
    if (hasTurbo && !quiet && (run.state === 'run' || run.state === 'free') && bovCd <= 0) {
      const liftOff = prevThr > 0.55 && car.thr < 0.25 && rpm > 0.52;
      const upshift = car.gear > prevGear && rpm > 0.5 && car.speed > 40;
      if (liftOff || upshift) {
        bovCd = 0.55;
        burst(t, 0.14, 0.11, 'bandpass', 3200, 2.2, 1400);
        for (let k = 0; k < 3; k++) tone(1900 - k * 190, t + 0.02 + k * 0.042, 0.038, 'triangle', 0.036, 1250 - k * 120);
      }
    }
    // exhaust crackle on throttle lift for upgraded engines (lv >= 2) + gear shift blip
    if (crackleCd > 0) crackleCd -= dt;
    if (!quiet && (run.state === 'run' || run.state === 'free')) {
      if (prevThr > 0.55 && car.thr < 0.2 && rpm > 0.52 && engLv >= 2 && crackleCd <= 0) {
        crackleCd = 0.75;
        const pops = engLv >= 3 ? 3 : 2;
        for (let k = 0; k < pops; k++) {
          const td = t + 0.04 + k * 0.095 + Math.random() * 0.03;
          burst(td, 0.06, 0.16, 'lowpass', 850, 1.2, 180);
          tone(75, td, 0.07, 'sine', 0.12, 42);
        }
      }
      if (car.gear !== prevGear && car.speed > 30) {
        burst(t, 0.035, 0.055, 'bandpass', 1100, 1.8, 520);
      }
    }
    prevThr = car.thr; prevGear = car.gear;
    // continuous watery puddle spray layer
    if (puddleFilt && puddleGain) {
      if (!quiet && !car.air && car.puddle && car.speed > 25) {
        const spF = clamp((car.speed - 25) / 180, 0.15, 1);
        puddleFilt.frequency.setTargetAtTime(950 + spF * 1350, t, 0.03);
        puddleGain.gain.setTargetAtTime(spF * 0.24 * gainM, t, 0.025);
      } else puddleGain.gain.setTargetAtTime(0, t, 0.06);
    }
    const su = SURFS[car.surf] || SURFS[0], slide = car.air ? 0 : clamp((car.slip - 18) / 90, 0, 1);
    // surface micro-textures: cobble rhythmic bumps & gravel/dirt wheel-arch stone pings
    if (surfCd > 0) surfCd -= dt;
    if (!quiet && !car.air && car.speed > 45 && (run.state === 'run' || run.state === 'free') && surfCd <= 0) {
      if (car.surf === SURF.cobble) {
        surfCd = clamp(0.135 - car.speed * 0.00034, 0.045, 0.13);
        tone(92 + Math.random() * 28, t, 0.03, 'triangle', 0.036, 52);
      } else if (car.surf === SURF.gravel || car.surf === SURF.dirt) {
        surfCd = clamp((slide > 0.25 ? 0.06 : 0.14) + Math.random() * 0.11, 0.05, 0.25);
        burst(t, 0.022, 0.038 + slide * 0.03, 'bandpass', 2400 + Math.random() * 1400, 3.2, 1500);
      }
    }
    if (su.dust) {
      skidFilt.frequency.setTargetAtTime(500, t, 0.05); skidFilt.Q.setTargetAtTime(0.7, t, 0.015);
      skidGain.gain.setTargetAtTime(slide * 0.22 * gainM, t, 0.05);
      rollFilt.frequency.setTargetAtTime(car.surf === SURF.snow ? 300 : 520 + car.speed * 2, t, 0.1);
      rollGain.gain.setTargetAtTime((car.air ? 0 : clamp(car.speed / 260, 0, 1) * (car.surf === SURF.rough ? 0.3 : 0.17)) * gainM, t, 0.08);
    } else {
      skidFilt.frequency.setTargetAtTime(car.surf === SURF.ice ? 2200 : 950 + car.slip * 3, t, 0.05); skidFilt.Q.setTargetAtTime(car.surf === SURF.ice ? 1 : 7, t, 0.015);
      skidGain.gain.setTargetAtTime(slide * (car.surf === SURF.ice ? 0.08 : 0.2) * gainM, t, 0.04);
      rollFilt.frequency.setTargetAtTime(car.surf === SURF.cobble || car.surf === SURF.wood ? 260 : 380, t, 0.1);
      rollGain.gain.setTargetAtTime((car.air ? 0 : clamp(car.speed / 280, 0, 1) * (car.surf === SURF.cobble || car.surf === SURF.wood ? 0.3 : 0.07)) * gainM, t, 0.08);
    }
    const w = (typeof wx !== 'undefined' && wx.kind) ? wx.kind : run.W.stage.weather;
    const wa = (typeof wx !== 'undefined' && wx.a != null) ? clamp(wx.a, 0, 1) : 1;
    const ambType = w === 'rain' ? 'highpass' : 'lowpass';
    if (ambFilt.type !== ambType) ambFilt.type = ambType;
    ambFilt.frequency.setTargetAtTime(w === 'rain' ? 2600 : w === 'sand' ? 750 : 500, t, 0.05);
    const wxBase = w === 'rain' ? 0.065 : w === 'sand' ? 0.13 : w === 'snow' || w === 'fog' ? 0.045 : 0.012;
    ambGain.gain.setTargetAtTime(lerp(0.012, wxBase, wa) * gainM, t, 0.25);
    // crowd: loud near the start, finish and fan zones
    const tr = run.W.track; let near = 0;
    const fi = car.fi, dz = (i) => clamp(1 - Math.abs(fi - i) / 60, 0, 1);
    near = Math.max(dz(tr.startI - 6), dz(tr.finishI + 10));
    for (const z of tr.zones) if (z.t === 'crowd') near = Math.max(near, dz((z.i0 + z.i1) / 2));
    crowdNear += (near - crowdNear) * Math.min(1, dt * 3);
    crowdGain.gain.setTargetAtTime(crowdNear * 0.11 * gainM, t, 0.1);
  };
  A.siren = (near, dt) => {
    if (!ready || !sirGain) return;
    const t = ac.currentTime, lvl = clamp(near || 0, 0, 1);
    if (lvl <= 0.01) { sirGain.gain.setTargetAtTime(0, t, 0.08); return; }
    const rate = lvl > 0.65 ? 3.2 : 1.5;
    sirPhase = (sirPhase + (dt || 1 / 60) * rate * TAU) % TAU;
    const f = 680 + (0.5 + 0.5 * Math.sin(sirPhase)) * 460;
    sirOsc.frequency.setTargetAtTime(f, t, 0.03);
    sirFilt.frequency.setTargetAtTime(f * 1.15, t, 0.04);
    sirGain.gain.setTargetAtTime(lvl * 0.085, t, 0.08);
  };
  A.chopper = (near) => {
    if (!ready || !chopGain) return;
    const t = ac.currentTime, lvl = clamp(near || 0, 0, 1);
    chopGain.gain.setTargetAtTime(lvl * 0.14, t, 0.1);
    if (chopMod) chopMod.gain.setTargetAtTime(lvl * 0.11, t, 0.1);
  };
  A.busted = () => {
    if (!ready) return;
    const t0 = ac.currentTime;
    tone(360, t0, 0.28, 'sawtooth', 0.14, 180);
    tone(220, t0 + 0.22, 0.42, 'sawtooth', 0.14, 110);
  };
  A.tap = () => { init(); if (!ac || !comp) return null; const d = ac.createMediaStreamDestination(); comp.connect(d); return d.stream; }; // the trailer tool records the game's own sound
  A.silence = () => { if (!ready) return; const t = ac.currentTime; for (const g of [engGain, lfoG, turboGain, puddleGain, skidGain, rollGain, ambGain, crowdGain, sirGain, chopGain, chopMod]) if (g) g.gain.setTargetAtTime(0, t, 0.05); };
  // the menu tune: a sunny Brazilian funk groove in A minor. Am F C G, a hook that comes back, a lift in the middle
  const HOOK_A = [[[0, 7], [3, 7], [6, 5], [8, 3], [10, 5], [12, 7], [14, 10]], [[0, 12], [3, 10], [6, 7], [10, 5], [12, 3]], [[0, 7], [3, 7], [6, 5], [8, 3], [10, 5], [12, 7], [14, 3]], [[0, 5], [3, 2], [6, -2], [10, 0]]];
  const HOOK_B = [[[0, 12], [2, 12], [4, 10], [6, 12], [8, 15], [11, 12], [14, 10]], [[0, 8], [3, 7], [6, 5], [8, 3], [10, 5], [12, 7]], [[0, 7], [3, 10], [6, 12], [9, 10], [12, 7]], [[0, 5], [3, 7], [6, 2], [9, 3], [12, 0]]];
  const CHORDS = [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]]; // Am F C G, semitones from A
  const ROOTS = [0, -4, 3, -2];
  function pluck(f, t, dur, g, dest) {
    if (!ready) return;
    const o = ac.createOscillator(), o2 = ac.createOscillator(), fl = ac.createBiquadFilter(), gg = ac.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.setValueAtTime(f, t); o2.frequency.setValueAtTime(f * 1.004, t);
    fl.type = 'lowpass'; fl.Q.value = 4; fl.frequency.setValueAtTime(f * 7, t); fl.frequency.exponentialRampToValueAtTime(f * 1.4, t + dur);
    gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(Math.max(0.0002, g), t + 0.006); gg.gain.exponentialRampToValueAtTime(0.0001, t + dur); gg.gain.linearRampToValueAtTime(0, t + dur + 0.02);
    const g2 = ac.createGain(); g2.gain.value = 0.5; o.connect(fl); o2.connect(g2); g2.connect(fl); fl.connect(gg); gg.connect(dest || master);
    o.onended = () => { o.disconnect(); o2.disconnect(); g2.disconnect(); fl.disconnect(); gg.disconnect(); };
    o.start(t); o2.start(t); o.stop(t + dur + 0.03); o2.stop(t + dur + 0.03);
  }
  // the race tune: 140 bpm, E minor, four on the floor, a riff that climbs
  const RACE_RIFF = [[[0, 7], [2, 7], [4, 10], [6, 7], [8, 12], [10, 10], [12, 7], [14, 5]], [[0, 3], [2, 3], [4, 5], [6, 7], [8, 5], [10, 3], [12, 2], [14, 0]]];
  const RACE_ROOTS = [7, 7, 3, 5];
  function raceStep(s, t) {
    const k = s % 16, bar = Math.floor(s / 16) % 8, root = 82.4 * Math.pow(2, RACE_ROOTS[bar & 3] / 12), g = 0.55;
    if (k % 4 === 0) tone(120, t, 0.13, 'sine', 0.42 * g, 40, musGain);
    if (k === 4 || k === 12) burst(t, 0.1, 0.17 * g, 'bandpass', 1800, 0.8, null, musGain);
    if (k % 2 === 1) burst(t, 0.03, 0.05 * g, 'highpass', 8000, 1, null, musGain);
    if (k % 2 === 0) bassNote(root * (k % 4 === 2 ? 2 : 1), t, 0.12, 0.22 * g, musGain);
    if (bar >= 2) for (const [p, n] of RACE_RIFF[bar >> 2 & 1]) if (p === k) pluck(329.6 * Math.pow(2, (n + RACE_ROOTS[bar & 3] - 7) / 12) / 2, t, 0.13, 0.045 * g, musGain);
  }
  function bassNote(f, t, dur, g, dest) {
    if (!ready) return;
    const o = ac.createOscillator(), fl = ac.createBiquadFilter(), gg = ac.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); fl.type = 'lowpass'; fl.Q.value = 6; fl.frequency.setValueAtTime(900, t); fl.frequency.exponentialRampToValueAtTime(160, t + dur);
    gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(Math.max(0.0002, g), t + 0.01); gg.gain.exponentialRampToValueAtTime(0.0001, t + dur); gg.gain.linearRampToValueAtTime(0, t + dur + 0.02);
    o.connect(fl); fl.connect(gg); gg.connect(dest || master);
    o.onended = () => { o.disconnect(); fl.disconnect(); gg.disconnect(); };
    o.start(t); o.stop(t + dur + 0.03);
  }
  let musMode = 'menu';
  // Optional local .ogg soundtracks (assets/audio/menu.ogg, assets/audio/race.ogg) with smooth fade and automatic WebAudio synth fallback
  const ogg = { els: {}, active: null, mode: null, failed: {}, fadeTimer: null };
  function oggStop() {
    if (ogg.fadeTimer) { clearInterval(ogg.fadeTimer); ogg.fadeTimer = null; }
    if (ogg.active) { try { ogg.active.pause(); } catch (e) {} ogg.active = null; ogg.mode = null; }
  }
  function oggFadeTo(el, target) {
    if (ogg.fadeTimer) clearInterval(ogg.fadeTimer);
    ogg.fadeTimer = setInterval(() => {
      if (!el || el !== ogg.active) { clearInterval(ogg.fadeTimer); ogg.fadeTimer = null; return; }
      const d = target - el.volume;
      if (Math.abs(d) < 0.03) { el.volume = clamp(target, 0, 1); clearInterval(ogg.fadeTimer); ogg.fadeTimer = null; return; }
      el.volume = clamp(el.volume + d * 0.25, 0, 1);
    }, 30);
  }
  function startSynth(mode) {
    if (musicTimer) return;
    musStep = 0;
    musNext = ac.currentTime + 0.1;
    musicTimer = setInterval(() => {
      if (!ac || ac.state !== 'running') { musNext = ac ? ac.currentTime + 0.1 : 0; return; }
      if (musNext < ac.currentTime - 0.3) musNext = ac.currentTime + 0.05;
      while (musNext < ac.currentTime + 0.25) {
        if (musMode === 'race') { raceStep(musStep++, musNext); musNext += 60 / 140 / 4; continue; }
        const s = musStep++, st = 60 / 118 / 4, k = s % 16, bar = Math.floor(s / 16) % 16, part = bar >> 2, ch = bar & 3, cycle = Math.floor(s / 256) & 1, rest = cycle === 1 && part === 0;
        const swing = k % 2 ? st * 0.16 : 0, t = musNext + swing;
        const A3 = 220, root = A3 * Math.pow(2, ROOTS[ch] / 12) / 2, last = bar === 15;
        // drums: the tamborzao kick, claps on two and four, busy hats, a fill into the top (lighter breather on 2nd cycle intro)
        if (k === 0 || k === 6 || k === 10 || (!rest && (k === 3 || k === 13))) tone(130, t, 0.16, 'sine', rest ? 0.38 : 0.5, 42, musGain);
        if (k === 4 || k === 12 || (last && k >= 12)) burst(t, 0.12, last && k > 12 ? 0.14 : (rest ? 0.14 : 0.2), 'bandpass', 1500, 0.8, null, musGain);
        if (k % 2 === 0) burst(t, 0.03, k % 4 === 2 ? 0.065 : 0.038, 'highpass', 8000, 1, null, musGain);
        else burst(t, 0.05, 0.022, 'highpass', 6000, 1, null, musGain);
        if (k === 14) burst(t, 0.16, 0.05, 'highpass', 7000, 1, null, musGain);
        if (!rest && (k === 7 || k === 15)) tone(380, t, 0.06, 'triangle', 0.055, 300, musGain);
        // bass follows the kick, with an alternate syncopated bounce on every 2nd 16-bar cycle
        const bassHit = cycle === 1 ? (k === 0 || k === 6 || k === 10 || k === 14) : (k === 0 || k === 3 || k === 6 || k === 10 || k === 13);
        if (bassHit) bassNote(root * (k === 6 || k === 13 || k === 14 ? 2 : 1), t, k === 0 ? 0.24 : 0.16, rest ? 0.21 : 0.26, musGain);
        // offbeat chord stabs (transposed up a fifth on 2nd cycle bar 2-3 for harmonic lift)
        if (k === 2 || k === 7 || k === 10) for (const n of CHORDS[ch]) pluck(A3 * Math.pow(2, (n + (cycle === 1 && part === 1 ? 7 : 0)) / 12), t, 0.12, 0.022, musGain);
        // the hook (sits out on the first two bars, and takes a breather during 2nd-cycle part 0)
        if (!rest && (s >= 32 || bar >= 2)) { const H = part === 2 ? HOOK_B : HOOK_A; for (const [p, n] of H[ch]) if (p === k) pluck(440 * Math.pow(2, n / 12), t, part === 2 ? 0.26 : 0.2, 0.056, musGain); }
        musNext += st;
      }
    }, 60);
  }
  A.useOgg = false; // Flip to true once assets/audio/menu.ogg & race.ogg are bundled (avoids 404 console noise)
  function tryOgg(mode) {
    // only songs listed in AUDIO_MANIFEST are tried (no 404s); js/61_audio_real.js plays them
    const man = typeof window !== 'undefined' && window.AUDIO_MANIFEST && window.AUDIO_MANIFEST.music;
    if (!man || !man[mode] || !man[mode].length) return false;
    if (A._playMusicReal) return A._playMusicReal(mode);
    if (!A.useOgg || ogg.failed[mode] || typeof Audio === 'undefined') return false;
    let el = ogg.els[mode];
    if (!el) {
      el = new Audio('assets/audio/' + mode + '.ogg');
      el.loop = true;
      el.preload = 'auto';
      el.addEventListener('error', () => {
        ogg.failed[mode] = true;
        if (ogg.active === el) oggStop();
        if (musWanted && musicOn && musMode === mode && ready) startSynth(mode);
      }, { once: true });
      ogg.els[mode] = el;
    }
    if (ogg.active && ogg.active !== el) oggStop();
    ogg.active = el; ogg.mode = mode;
    el.volume = 0;
    try {
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => { if (ogg.active === el && musWanted && musicOn) oggFadeTo(el, clamp(musVol * 0.55, 0, 1)); })
          .catch(() => { ogg.failed[mode] = true; if (ogg.active === el) oggStop(); if (musWanted && musicOn && musMode === mode && ready) startSynth(mode); });
      } else {
        oggFadeTo(el, clamp(musVol * 0.55, 0, 1));
      }
      return true;
    } catch (e) {
      ogg.failed[mode] = true;
      oggStop();
      return false;
    }
  }
  A.music = (on, mode) => {
    musWanted = on;
    const prev = musMode;
    if (mode) musMode = mode;
    if (!ready) return;
    mode = mode || musMode || 'menu';
    if (on && musicTimer && mode !== prev) { clearInterval(musicTimer); musicTimer = null; }
    if (on && ogg.active && ogg.mode !== mode) oggStop();
    musMode = mode;
    if (on && musicOn) {
      if (ogg.active && ogg.mode === mode) return;
      if (!musicTimer && !tryOgg(mode)) startSynth(mode);
    } else if (!on || !musicOn) {
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
      oggStop();
    }
  };
  A.setMusic = (on) => { musicOn = !!on; A.music(musWanted); };
  A.suspend = (s) => {
    if (ogg.active) { try { if (s) ogg.active.pause(); else if (musWanted && musicOn) ogg.active.play().catch(() => {}); } catch (e) {} }
    if (ac) { if (s) ac.suspend().catch(() => {}); else if (ac.state !== 'running') ac.resume().catch(() => {}); }
  };
  // corner cues instead of a voice: three quick high beeps for a hairpin, a square corner or a 1; two for a 2; one low blip for a crest or water
  A.setLang = () => { };
  A.call = (keys) => {
    if (!ready || !Save.d.set.cues && Save.d.set.cues != null) return;
    let k = 0; const t0 = ac.currentTime + 0.02;
    for (const x of keys) {
      if (x === 'into' || x === 'finish' || x === 'bridge' || x === 'wrong' || /^done/.test(x)) continue;
      if (x === 'crest' || x === 'water') { tone(300, t0 + k * 0.32, 0.12, 'triangle', 0.16, 220); k++; continue; }
      const m = /^[lr](hp|sq|1|2)/.exec(x); if (!m) continue;
      const n = m[1] === '2' ? 2 : 3, f = x[0] === 'l' ? 1250 : 1500; // left a little lower than right
      for (let i = 0; i < n; i++) tone(f, t0 + k * 0.32 + i * 0.09, 0.05, 'square', 0.1);
      k++;
    }
  };
  let lastEdgeTick = 0;
  A.combo = (n) => {
    if (!ready || !(n > 1)) return;
    const notes = [0, 2, 4, 7, 9, 12, 14], st = notes[Math.min(notes.length - 1, (n | 0) - 2)];
    const f = 392 * Math.pow(2, st / 12), t = ac.currentTime;
    tone(f, t, 0.09, 'triangle', 0.14, f * 1.03);
    if (n >= 5) tone(f * 1.5, t + 0.04, 0.11, 'sine', 0.1, f * 1.54);
  };
  A.edgeTick = (em) => {
    if (!ready || em < 4) return;
    const now = performance.now();
    if (now - lastEdgeTick < 420) return;
    lastEdgeTick = now;
    const f = em >= 5 ? 980 : 780;
    tone(f, ac.currentTime, 0.045, 'triangle', 0.09, f * 1.12);
  };
  A._ctx = () => ({ ac, master, comp, musGain, ready, vol: () => vol, musVol: () => musVol, musicOn: () => musicOn });
  return A;
})();

// (the co-driver voice was removed)
