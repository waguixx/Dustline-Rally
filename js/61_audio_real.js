'use strict';
// ---------- Hybrid Real Audio Engine (OGG Music Crossfade, Decoded SFX & Co-Driver Voice Queue) ----------
// 100% manifest-driven: zero 404 requests when files are absent; seamless fallback to WebAudio synths.

(function () {
  if (typeof Audio2 === 'undefined' || !Audio2._ctx) return;

  const man = () => (typeof window !== 'undefined' && window.AUDIO_MANIFEST) || { music: { menu: [], race: [] }, sfx: {}, voice: { pt: {}, en: {} } };
  const urlOf = (p) => (typeof assetUrl === 'function' ? assetUrl(p) : p);

  const sfxBufs = {};
  const sfxLoading = {};
  const voiceBufs = { pt: {}, en: {} };
  const voiceLoading = { pt: {}, en: {} };

  function loadBuf(path, cacheObj, loadObj, key) {
    const ctx = Audio2._ctx();
    if (!ctx.ac || cacheObj[key] || loadObj[key]) return;
    loadObj[key] = true;
    fetch(urlOf(path))
      .then(r => (r.ok ? r.arrayBuffer() : null))
      .then(ab => (ab ? ctx.ac.decodeAudioData(ab) : null))
      .then(buf => { if (buf) cacheObj[key] = buf; })
      .catch(() => {})
      .finally(() => { loadObj[key] = false; });
  }

  function playBuf(buf, gainVal, rate) {
    const ctx = Audio2._ctx();
    if (!ctx.ac || !ctx.ready || !buf) return false;
    try {
      const src = ctx.ac.createBufferSource();
      src.buffer = buf;
      if (rate) src.playbackRate.value = rate;
      const g = ctx.ac.createGain();
      g.gain.value = clamp(gainVal == null ? 0.85 : gainVal, 0, 1.5);
      src.connect(g);
      g.connect(ctx.master);
      src.onended = () => { try { src.disconnect(); g.disconnect(); } catch (e) {} };
      src.start(ctx.ac.currentTime);
      return true;
    } catch (e) {
      return false;
    }
  }

  // ----- 1. Multi-track OGG Music with smooth crossfade -----
  const mus = { cur: null, next: null, mode: null, idx: { menu: 0, race: 0 }, timer: null };

  function stopRealMusic() {
    if (mus.timer) { clearInterval(mus.timer); mus.timer = null; }
    for (const k of ['cur', 'next']) {
      if (mus[k]) { try { mus[k].pause(); } catch (e) {} mus[k] = null; }
    }
    mus.mode = null;
  }

  function crossfadeTo(el, targetVol) {
    if (mus.timer) clearInterval(mus.timer);
    const prev = mus.cur;
    mus.cur = el;
    mus.timer = setInterval(() => {
      let done = true;
      if (prev && prev !== el) {
        prev.volume = Math.max(0, prev.volume - 0.06);
        if (prev.volume > 0.01) done = false;
        else { try { prev.pause(); } catch (e) {} }
      }
      if (el) {
        const d = targetVol - el.volume;
        if (Math.abs(d) > 0.025) { el.volume = clamp(el.volume + d * 0.22, 0, 1); done = false; }
        else el.volume = clamp(targetVol, 0, 1);
      }
      if (done) { clearInterval(mus.timer); mus.timer = null; }
    }, 35);
  }

  Audio2._playMusicReal = function (mode) {
    const list = man().music && man().music[mode];
    if (!list || !list.length || typeof Audio === 'undefined') return false;
    if (mus.cur && mus.mode === mode && !mus.cur.paused) return true; // already playing this mode
    const ctx = Audio2._ctx();
    const targetVol = clamp(ctx.musVol() * 0.6, 0, 1);
    const idx = mus.idx[mode] % list.length;
    const file = list[idx];
    const el = new Audio(urlOf('assets/audio/music/' + file));
    el.loop = list.length === 1;
    el.volume = 0;
    if (list.length > 1) {
      el.addEventListener('ended', () => {
        if (mus.cur === el && mus.mode === mode && Audio2._ctx().musicOn()) {
          mus.idx[mode] = (mus.idx[mode] + 1) % list.length;
          Audio2._playMusicReal(mode);
        }
      }, { once: true });
    }
    mus.mode = mode;
    try {
      const p = el.play();
      if (p && p.then) {
        p.then(() => { if (mus.mode === mode) crossfadeTo(el, targetVol); else { try { el.pause(); } catch (e) {} } })
         .catch(() => { stopRealMusic(); });
      } else {
        crossfadeTo(el, targetVol);
      }
      return true;
    } catch (e) {
      stopRealMusic();
      return false;
    }
  };

  const _origMusic = Audio2.music;
  Audio2.music = function (on, mode) {
    if (!on || !Audio2._ctx().musicOn()) stopRealMusic();
    return _origMusic(on, mode);
  };

  const _origSetMusVol = Audio2.setMusVol;
  Audio2.setMusVol = function (v) {
    _origSetMusVol(v);
    if (mus.cur) mus.cur.volume = clamp(v * 0.6, 0, 1);
  };

  const _origSuspend = Audio2.suspend;
  Audio2.suspend = function (s) {
    if (mus.cur) {
      try { if (s) mus.cur.pause(); else if (Audio2._ctx().musicOn() && mus.mode) mus.cur.play().catch(() => {}); } catch (e) {}
    }
    return _origSuspend(s);
  };

  // ----- 2. Decoded Real SFX (with automatic synth fallback) -----
  function preloadAll() {
    const m = man();
    if (m.sfx) {
      for (const k in m.sfx) loadBuf('assets/audio/sfx/' + m.sfx[k], sfxBufs, sfxLoading, k);
    }
    const lg = (typeof LANG !== 'undefined' && LANG === 'pt') ? 'pt' : 'en';
    const vm = m.voice && m.voice[lg];
    if (vm) {
      for (const k in vm) loadBuf('assets/audio/voice/' + lg + '/' + vm[k], voiceBufs[lg], voiceLoading[lg], k);
    }
  }

  const _origInit = Audio2.init;
  Audio2.init = function () {
    _origInit();
    preloadAll();
  };

  const _origSetLang = Audio2.setLang;
  Audio2.setLang = function () {
    if (_origSetLang) _origSetLang();
    preloadAll();
  };

  function wrapSfx(methodName, key, gainFn, rateFn) {
    const orig = Audio2[methodName];
    if (!orig) return;
    Audio2[methodName] = function (...args) {
      const buf = sfxBufs[key];
      if (buf && playBuf(buf, gainFn ? gainFn(...args) : 0.85, rateFn ? rateFn(...args) : 1)) return;
      return orig.apply(Audio2, args);
    };
  }

  wrapSfx('crash', 'crash', (v) => 0.35 + clamp(v || 0.5, 0, 1) * 0.65, () => 0.92 + Math.random() * 0.16);
  wrapSfx('knock', 'knock', () => 0.72, () => 0.9 + Math.random() * 0.2);
  wrapSfx('crunch', 'crunch', () => 0.75, () => 0.92 + Math.random() * 0.16);
  wrapSfx('backfire', 'backfire', (big) => (big ? 0.92 : 0.65), (big) => (big ? 0.94 : 1.06) + (Math.random() - 0.5) * 0.08);
  wrapSfx('splash', 'splash', () => 0.8, () => 0.95 + Math.random() * 0.1);

  // ----- 3. Co-Driver Voice Queue (PT-BR & EN, zero overlap, fallback to beeps) -----
  let voiceQueue = [];
  let voicePlaying = false;
  let voiceTimer = null;

  function clearVoiceQueue() {
    voiceQueue.length = 0;
    voicePlaying = false;
    if (voiceTimer) { clearTimeout(voiceTimer); voiceTimer = null; }
  }

  function pumpVoice() {
    if (voicePlaying || !voiceQueue.length) return;
    const ctx = Audio2._ctx();
    if (!ctx.ac || !ctx.ready) { clearVoiceQueue(); return; }
    const item = voiceQueue.shift();
    const buf = voiceBufs[item.lg] && voiceBufs[item.lg][item.key];
    if (!buf) { pumpVoice(); return; }
    voicePlaying = true;
    try {
      const src = ctx.ac.createBufferSource();
      src.buffer = buf;
      const g = ctx.ac.createGain();
      g.gain.value = 0.95;
      src.connect(g);
      g.connect(ctx.master);
      src.onended = () => {
        try { src.disconnect(); g.disconnect(); } catch (e) {}
        voiceTimer = setTimeout(() => {
          voicePlaying = false;
          pumpVoice();
        }, 60); // 60 ms natural breathing gap between callouts
      };
      src.start(ctx.ac.currentTime);
    } catch (e) {
      voicePlaying = false;
      pumpVoice();
    }
  }

  const _origSilence = Audio2.silence;
  Audio2.silence = function () {
    clearVoiceQueue();
    return _origSilence();
  };

  const _origCall = Audio2.call;
  Audio2.call = function (keys) {
    if (!keys || !keys.length) return;
    const s = typeof Save !== 'undefined' && Save.d && Save.d.set ? Save.d.set : {};
    // s.cues: 'voice' (default if clips exist) | 'beeps' (or legacy 1) | 0 (off)
    if (s.cues === 0 || s.cues === '0' || s.cues === 'off') return;
    const wantVoice = s.cues === 'voice' || s.cues == null;
    if (wantVoice) {
      const lg = (typeof LANG !== 'undefined' && LANG === 'pt') ? 'pt' : 'en';
      const clips = [];
      for (const raw of keys) {
        // Split trailing 'l' (long) if separate clip exists, e.g. 'l3l' -> 'l3' + 'long'
        if (voiceBufs[lg][raw]) {
          clips.push(raw);
        } else if (/^[lr][1-6]l$/.test(raw) && voiceBufs[lg][raw.slice(0, 2)]) {
          clips.push(raw.slice(0, 2));
          if (voiceBufs[lg].long) clips.push('long');
        }
      }
      if (clips.length) {
        if (voiceQueue.length > 4) voiceQueue.length = 0; // keep callouts fresh
        for (const k of clips) voiceQueue.push({ lg, key: k });
        pumpVoice();
        return;
      }
    }
    // Automatic fallback to corner beeps if voice clips are not installed or user selected 'beeps'
    return _origCall(keys);
  };
})();
