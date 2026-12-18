'use strict';
// ---------- Monetization (AdMob Rewarded + No-Ads Supporter) & Play Games Services ----------
// 100% offline-first: when offline or no ad is ready, all ad buttons stay hidden and zero errors occur.
// ZERO fixed banners anywhere. ZERO forced ads on Retry or during the first 3 runs.

const Ads = (() => {
  const INTER_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes strict minimum between interstitials
  const GARAGE_BOOST_CR = 300;
  const GARAGE_BOOST_MAX = 3; // max 3x per day
  const AD_IDS = {
    // Replace with production AdMob unit IDs before Play Store release (currently Google official test IDs)
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
  };

  let _inited = false;
  let _rewardReady = false;
  let _interReady = false;
  let _lastInter = 0;
  let _consentReq = false;
  let _busy = false;

  function plugin() {
    const C = typeof window !== 'undefined' && window.Capacitor;
    return (C && C.Plugins && C.Plugins.AdMob) || null;
  }
  function billingPlugin() {
    const C = typeof window !== 'undefined' && window.Capacitor;
    return (C && C.Plugins && (C.Plugins.Billing || C.Plugins.Purchases || C.Plugins.PlayBilling)) || null;
  }
  function isOnline() {
    return typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  }
  function noAds() {
    return !!(typeof Save !== 'undefined' && Save.d && Save.d.noAds);
  }

  // Always pause simulation & silence/suspend audio while an ad or billing sheet is open
  async function withAdPause(fn) {
    if (_busy) return false;
    _busy = true;
    const prevState = typeof G !== 'undefined' ? G.state : '';
    if (typeof G !== 'undefined' && G.state === 'race') G.state = 'paused';
    if (typeof Audio2 !== 'undefined') {
      if (Audio2.silence) Audio2.silence();
      if (Audio2.suspend) Audio2.suspend(true);
    }
    try {
      return await fn();
    } finally {
      _busy = false;
      if (typeof Audio2 !== 'undefined' && Audio2.suspend) Audio2.suspend(false);
      if (typeof G !== 'undefined') {
        G.last = 0;
        if (prevState === 'race' && G.state === 'paused') G.state = prevState;
      }
    }
  }

  async function preloadRewarded() {
    const p = plugin();
    if (!p || !isOnline()) { _rewardReady = false; return; }
    try {
      await p.prepareRewardVideoAd({ adId: AD_IDS.rewarded, isTesting: false });
      _rewardReady = true;
    } catch (e) {
      _rewardReady = false;
    }
  }

  async function preloadInterstitial() {
    if (!A.useInterstitial || noAds()) return;
    const p = plugin();
    if (!p || !isOnline()) { _interReady = false; return; }
    try {
      await p.prepareInterstitial({ adId: AD_IDS.interstitial, isTesting: false });
      _interReady = true;
    } catch (e) {
      _interReady = false;
    }
  }

  const A = {
    useInterstitial: false, // OFF by default until explicitly enabled for production
    _mockOnline: false,     // For automated / dev testing without native AdMob plugin
    _mockFail: false,
    GARAGE_BOOST_CR,
    GARAGE_BOOST_MAX,

    isOnline,
    noAds,

    // +25% permanent credit bonus for supporters who bought No-Ads
    creditBonus(base) {
      return noAds() ? Math.round((base || 0) * 0.25) : 0;
    },

    async init() {
      const p = plugin();
      if (!p || !isOnline()) return;
      if (_inited) {
        if (!_rewardReady) preloadRewarded();
        if (A.useInterstitial && !_interReady) preloadInterstitial();
        return;
      }
      try {
        await p.initialize({ initializeForTesting: false });
        _inited = true;
        await A.requestConsent();
        preloadRewarded();
        preloadInterstitial();
      } catch (e) { /* offline or plugin unavailable */ }
    },

    // UMP / GDPR consent hook
    async requestConsent() {
      const p = plugin();
      if (!p || !isOnline() || !p.requestConsentInfo) return;
      try {
        const info = await p.requestConsentInfo();
        _consentReq = !!(info && (info.isConsentFormAvailable || info.privacyOptionsRequirementStatus === 'REQUIRED'));
        if (info && info.isConsentFormAvailable && info.status === 'REQUIRED' && p.showConsentForm) {
          await p.showConsentForm();
        }
      } catch (e) { /* ignore offline */ }
    },

    needsPrivacyBtn() {
      return !!(typeof window !== 'undefined' && window.Capacitor && _consentReq);
    },

    async showPrivacyOptions() {
      const p = plugin();
      if (!p || !isOnline()) return false;
      return withAdPause(async () => {
        try {
          if (p.showPrivacyOptionsForm) { await p.showPrivacyOptionsForm(); return true; }
          if (p.showConsentForm) { await p.showConsentForm(); return true; }
        } catch (e) { /* ignore */ }
        return false;
      });
    },

    canReward() {
      if (!isOnline() || _busy) return false;
      if (A._mockOnline) return true;
      return !!(plugin() && _rewardReady);
    },

    async showRewarded(placement) {
      if (!A.canReward()) return false;
      return withAdPause(async () => {
        if (A._mockOnline) {
          if (A._mockFail) return false;
          return true;
        }
        const p = plugin();
        if (!p) return false;
        try {
          _rewardReady = false;
          const res = await p.showRewardVideoAd();
          preloadRewarded();
          return !!(res && (res.amount > 0 || res.type || res === true));
        } catch (e) {
          preloadRewarded();
          return false;
        }
      });
    },

    // 1. Second Chance (Revive) — max 1x per Endless / Fuga run
    canRevive(run) {
      if (!run || !run.end) return false;
      const E = run.end;
      if (E.revived) return false;
      const c = E.cause || 'crash';
      if (c !== 'crash' && c !== 'dust' && c !== 'busted') return false;
      return noAds() || A.canReward();
    },

    async revive(run) {
      if (!A.canRevive(run)) return false;
      const free = noAds();
      if (!free) {
        const ok = await A.showRewarded('revive');
        if (!ok) return false;
      }
      const E = run.end, car = run.car;
      E.revived = true;
      E.crashed = false;
      E.cause = null;
      // Restore 60% integrity & clean 1 visual damage level
      car.hp = Math.max(car.hp || 0, 60);
      if (car.dmgLvl > 0) {
        car.dmgLvl = Math.max(0, car.dmgLvl - 1);
        car.dmg = [0, 95, 265, 525][car.dmgLvl] || 0;
        if (typeof carModel === 'function') car.model = carModel(car.spec.id, car.paintIdx, car.dmgLvl, car._cu);
      }
      // 2.5s brief invulnerability with visual blink
      car._invulnT = 2.5;
      car.vx *= 0.4; car.vy *= 0.4; car.w = 0;
      if (E.fuga) {
        // Zero bust timer & stun/push away nearby police cruisers for 3s
        E.bustT = 0;
        if (E.cops) {
          for (const cop of E.cops) {
            cop.stunT = Math.max(cop.stunT || 0, 3.0);
            cop.speed = Math.min(cop.speed || 0, 35);
            const dx = cop.x - car.x, dy = cop.y - car.y, dd = Math.hypot(dx, dy);
            if (dd < 90 && dd > 0.01) {
              cop.x += (dx / dd) * (95 - dd);
              cop.y += (dy / dd) * (95 - dd);
            }
          }
        }
      } else {
        // Push dust storm back by -140 m
        const d = (run.W && typeof endDist === 'function') ? endDist(run) : (E.dist || 0);
        E.dust = Math.min(E.dust, d - 140);
      }
      // Put car safely back on road centerline if off-road, in water, or stuck against an obstacle
      if ((!car.on || car.sink > 0.1 || car.hitT > 0 || car.speed < 25) && typeof resetCar === 'function') {
        resetCar(run, 0, true);
        car.on = true; car.edge = 0; car.sink = 0;
      }
      run.state = 'run';
      run.doneT = 0;
      if (typeof G !== 'undefined') { G.last = 0; G.state = 'race'; }
      return true;
    },

    // 2. Double Credits (2x CR) on Results screen — max 1x per run
    canDouble(o) {
      if (!o || o._doubled) return false;
      const amt = o.endless ? (o.cr || 0) : (o.credits || 0);
      return amt > 0 && A.canReward();
    },

    async doubleCredits(o) {
      if (!A.canDouble(o)) return 0;
      const ok = await A.showRewarded('double');
      if (!ok) return 0;
      const amt = o.endless ? (o.cr || 0) : (o.credits || 0);
      o._doubled = true;
      if (o.endless) o.cr = (o.cr || 0) + amt;
      else {
        o.credits = (o.credits || 0) + amt;
        if (Array.isArray(o.pay)) o.pay.push([LANG === 'pt' ? 'Bônus 2× (Vídeo)' : '2× Bonus (Video)', amt]);
      }
      if (typeof Save !== 'undefined' && Save.d) {
        Save.d.credits = (Save.d.credits || 0) + amt;
        Save.store();
      }
      return amt;
    },

    // 3. Garage Boost (+300 CR) — max 3x per day
    garageBoostLeft() {
      if (typeof Save === 'undefined' || !Save.d) return 0;
      const dk = typeof dayKey === 'function' ? dayKey() : '0';
      const b = Save.d.adBoost;
      if (!b || b.day !== dk) return GARAGE_BOOST_MAX;
      return Math.max(0, GARAGE_BOOST_MAX - (b.n || 0));
    },

    canGarageBoost() {
      return A.garageBoostLeft() > 0 && A.canReward();
    },

    async garageBoost() {
      if (!A.canGarageBoost()) return 0;
      const ok = await A.showRewarded('garage');
      if (!ok) return 0;
      const dk = typeof dayKey === 'function' ? dayKey() : '0';
      const b = Save.d.adBoost && Save.d.adBoost.day === dk ? Save.d.adBoost : (Save.d.adBoost = { day: dk, n: 0 });
      b.n = (b.n || 0) + 1;
      Save.d.credits = (Save.d.credits || 0) + GARAGE_BOOST_CR;
      Save.store();
      return GARAGE_BOOST_CR;
    },

    // 4. Ultra-light Interstitial — OFF by default, never on retry, never in first 3 runs, 5 min strict cooldown
    async maybeInterstitial() {
      if (!A.useInterstitial || noAds() || !isOnline() || _busy) return false;
      const runs = (typeof Save !== 'undefined' && Save.d && Save.d.stats && Save.d.stats.runs) || 0;
      if (runs < 3) return false;
      if (Date.now() - _lastInter < INTER_COOLDOWN_MS) return false;
      const p = plugin();
      if (!A._mockOnline && (!p || !_interReady)) return false;
      return withAdPause(async () => {
        _lastInter = Date.now();
        if (A._mockOnline) return true;
        try {
          _interReady = false;
          await p.showInterstitial();
          preloadInterstitial();
          return true;
        } catch (e) {
          preloadInterstitial();
          return false;
        }
      });
    },

    // 5. One-time "Support the Dev / No Ads" purchase hook (Play Billing ready)
    canBuyNoAds() {
      if (noAds()) return false;
      if (A._mockOnline) return true;
      return !!(billingPlugin() && isOnline());
    },

    async buyNoAds() {
      if (noAds()) return true;
      const bp = billingPlugin();
      if (!bp && !A._mockOnline) return false;
      return withAdPause(async () => {
        if (A._mockOnline) {
          Save.d.noAds = 1; Save.store(); return true;
        }
        try {
          const res = await (bp.purchase ? bp.purchase({ productId: 'dustline_noads' }) : bp.buy({ id: 'dustline_noads' }));
          if (res && (res.ok || res.purchased || res.transactionId)) {
            Save.d.noAds = 1; Save.store(); return true;
          }
        } catch (e) { /* cancelled or offline */ }
        return false;
      });
    },

    async restorePurchases() {
      const bp = billingPlugin();
      if (!bp || !isOnline() || !bp.restore) return false;
      try {
        const res = await bp.restore();
        if (res && res.noAds) { Save.d.noAds = 1; Save.store(); return true; }
      } catch (e) { /* ignore */ }
      return false;
    },
  };

  return A;
})();

// ---------- Google Play Games Services (Offline-Safe Hook) ----------
const PlayServices = (() => {
  const BOARDS = {
    endless: 'CgkI_dustline_endless',
    fuga: 'CgkI_dustline_fuga',
    daily: 'CgkI_dustline_daily',
  };
  let _signedIn = false;

  function plugin() {
    const C = typeof window !== 'undefined' && window.Capacitor;
    return (C && C.Plugins && (C.Plugins.PlayGames || C.Plugins.GooglePlayGames)) || (typeof window !== 'undefined' && window.PlayGamesPlugin) || null;
  }
  function isOnline() {
    return typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  }

  return {
    BOARDS,
    async init() {
      const p = plugin();
      if (!p || !isOnline()) { _signedIn = false; return false; }
      try {
        const res = p.signIn ? await p.signIn() : { isSignedIn: true };
        _signedIn = !!(res && (res.isSignedIn || res.ok || res === true));
      } catch (e) { _signedIn = false; }
      return _signedIn;
    },
    isAvailable() {
      return !!(plugin() && _signedIn && isOnline());
    },
    submitScore(boardKey, value) {
      if (!this.isAvailable()) return;
      const p = plugin(), id = BOARDS[boardKey] || boardKey;
      try { if (p.submitScore) p.submitScore({ leaderboardId: id, score: Math.round(value) }); } catch (e) { /* ignore */ }
    },
    unlockAchievement(achId) {
      if (!this.isAvailable()) return;
      const p = plugin();
      try { if (p.unlockAchievement) p.unlockAchievement({ achievementId: 'ach_' + achId }); } catch (e) { /* ignore */ }
    },
    showLeaderboard(boardKey) {
      if (!this.isAvailable()) return false;
      const p = plugin(), id = BOARDS[boardKey] || boardKey;
      try {
        if (p.showLeaderboard) { p.showLeaderboard({ leaderboardId: id }); return true; }
      } catch (e) { /* ignore */ }
      return false;
    },
  };
})();

if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('online', () => {
    if (typeof Ads !== 'undefined' && Ads.init) Ads.init();
    if (typeof PlayServices !== 'undefined' && PlayServices.init) PlayServices.init();
  });
}

