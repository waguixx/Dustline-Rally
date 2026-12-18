'use strict';
// ---------- Optional external assets manifest (zero-404 guard) ----------
// Populated automatically by tools/build-www.mjs when files exist in assets/audio/, assets/art/ or assets/fx/.
// Keeping empty defaults ensures 0 console 404s and instant fallback to synth audio & CSS/voxel visuals.
window.AUDIO_MANIFEST = window.AUDIO_MANIFEST || {
  music: { menu: [], race: [] },   // e.g. menu: ['menu1.ogg', 'menu2.ogg'], race: ['race1.ogg', 'race2.ogg']
  sfx: {},                         // e.g. { crash: 'crash.ogg', backfire: 'backfire.ogg', ... }
  voice: { pt: {}, en: {} },       // e.g. pt: { l1: 'l1.ogg', rhp: 'rhp.ogg', ... }
};

window.ART_MANIFEST = window.ART_MANIFEST || {
  bg: {},                          // e.g. { title: 'title.webp', champ: 'champ.webp', daily: 'daily.webp' }
  medals: {},                      // e.g. { 1: 'medal_1.webp', 2: 'medal_2.webp', 3: 'medal_3.webp', 4: 'medal_4.webp' }
  cars: {},                        // e.g. { besouro: 'besouro.webp', ... }
};

window.FX_MANIFEST = window.FX_MANIFEST || {};
