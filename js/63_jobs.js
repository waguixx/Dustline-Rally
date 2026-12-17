'use strict';
// ----- the workshop career: customers bring broken cars -----
const JOB_NAMES = ['Seu Zé', 'Dona Cida', 'Tião', 'Marquinhos', 'Dona Neide', 'Juninho', 'Seu Valdir', 'Rose', 'Seu Bené', 'Dona Lurdes'];
const JOB_SYMPT = {
  e: [['Falhando na subida', 'Misfires on hills'], ['Engasgando no sinal', 'Stalls at the lights'], ['Não pega de manhã', 'Won\'t start in the morning']],
  t: [['Pneu careca', 'Bald tyre'], ['Furou na estrada de terra', 'Puncture on the dirt road'], ['Volante vibrando', 'Shaking steering wheel']],
  s: [['Batendo nos buracos', 'Bangs over every pothole'], ['Raspando no quebra-molas', 'Scrapes on speed bumps'], ['Balançando nas curvas', 'Wallows in corners']],
};
let shopJob = null, custOpen = false, shopTab = 'up', shopFull = false;
function shopTabs() { const pt = LANG === 'pt'; return '<div class="stabs" role="tablist">' + [['up', pt ? 'Melhorias' : 'Upgrades'], ['vis', pt ? 'Visual & Pintura' : 'Looks & Paint']].map(t => '<button role="tab" data-a="stab" data-v="' + t[0] + '"' + (shopTab === t[0] ? ' class="on" aria-selected="true"' : '') + '>' + t[1] + '</button>').join('') + '</div>'; }
function shopBtns() { const pt = LANG === 'pt', L = Shop3D.lamps, H = Shop3D.hoodOpen; return '<div class="sbtns"><button data-a="s3d" data-v="rev">' + (pt ? 'Acelerar' : 'Rev') + '</button><button data-a="s3d" data-v="lights"' + (L ? ' class="on"' : '') + '>' + (pt ? 'Faróis' : 'Lights') + '</button><button data-a="s3d" data-v="hood"' + (H ? ' class="on"' : '') + '>' + (pt ? 'Capô' : 'Hood') + '</button><button data-a="s3d" data-v="full" class="sfull">' + (shopFull ? (pt ? 'Fechar' : 'Close') : '360°') + '</button></div>' + (shopFull ? '<button data-a="s3d" data-v="full" class="sback">‹ ' + (pt ? 'Voltar' : 'Back') + '</button>' : '') + (shopFull ? '<p class="s360">' + (pt ? 'Arraste para girar o carro' : 'Drag to turn the car') + '</p>' : ''); }
function genJob() { const r = Math.random, c = CARS[(r() * CARS.length) | 0], k = 'ets'[(r() * 3) | 0], used = ((typeof Save !== 'undefined' && Save.d.jobs) || []).map(j => j.n), nm = JOB_NAMES.filter(n => !used.includes(n)), pool = nm.length ? nm : JOB_NAMES; return { n: pool[(r() * pool.length) | 0], car: c.id, paint: (r() * c.paints.length) | 0, k, sy: (r() * 3) | 0, pay: 120 + ((r() * 13) | 0) * 10 }; }
function jobsList() { const d = Save.d; if (!d.jobs) { d.jobs = []; d.jobs.push(genJob()); d.jobs.push(genJob()); Save.store(); } return d.jobs; }
function jobAdd() { const l = jobsList(); if (l.length < 3) { l.push(genJob()); Save.store(); } }
function jobSym(j) { const s = j && JOB_SYMPT[j.k] && JOB_SYMPT[j.k][j.sy]; return s ? s[LANG === 'pt' ? 0 : 1] : ''; }
function jobsPanel() {
  const pt = LANG === 'pt', l = jobsList(), esc = typeof escHtml === 'function' ? escHtml : (s) => String(s == null ? '' : s);
  return '<h3 class="custh">' + (pt ? 'Clientes' : 'Customers') + '<small>' + (pt ? 'qual peça? acertou 300 CR · errou 80 CR' : 'which part? right 300 CR · wrong 80 CR') + '</small></h3><div class="cust panel">' + (l.length ? l.map((j, i) => '<div class="jobrow"><div><b>' + esc(j.n) + ' · ' + esc((CAR_BY_ID[j.car] && CAR_BY_ID[j.car].name) || j.car || '') + '</b><span>“' + esc(jobSym(j)) + '”</span></div><div class="jfix">' + [['e', pt ? 'Motor' : 'Engine'], ['t', pt ? 'Pneus' : 'Tyres'], ['s', pt ? 'Suspensão' : 'Suspension']].map(k => '<button class="btn sm" data-a="jfix" data-v="' + i + ':' + k[0] + '">' + k[1] + '</button>').join('') + '</div></div>').join('') : '<p class="jobnone">' + (pt ? 'Nenhum cliente agora. Termine uma etapa e alguém aparece.' : 'No customers right now. Finish a stage and someone will turn up.') + '</p>') + '</div>';
}
