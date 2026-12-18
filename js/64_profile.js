'use strict';
const ACHS = [
  ['run1', 50, 'Primeira etapa', 'First stage', 'Termine qualquer etapa', 'Finish any stage', (d) => d.stats.runs >= 1],
  ['run10', 120, 'Piloto de fim de semana', 'Weekend driver', 'Termine 10 etapas', 'Finish 10 stages', (d) => d.stats.runs >= 10],
  ['gold1', 120, 'Ouro', 'Gold', 'Ganhe uma medalha de ouro', 'Win a gold medal', () => medalCount().g >= 1],
  ['gold7', 400, 'Colecionador de ouro', 'Gold collector', 'Ganhe 7 medalhas de ouro', 'Win 7 gold medals', () => medalCount().g >= 7],
  ['car2', 100, 'Garagem cheia', 'Second car', 'Compre um segundo carro', 'Buy a second car', (d) => Object.keys(d.owned).length >= 2],
  ['car5', 300, 'Frota', 'Fleet', 'Tenha 5 carros', 'Own 5 cars', (d) => Object.keys(d.owned).length >= 5],
  ['upmax', 150, 'No talo', 'Maxed out', 'Leve uma peça ao nível 3', 'Take a part to level 3', (d) => Object.values(d.up || {}).some(u => u.e >= 3 || u.t >= 3 || u.s >= 3)],
  ['flags', 250, 'Festa junina', 'Festa junina', 'Ache as 12 bandeirinhas', 'Find all 12 flags', (d) => Object.keys((d.free || {}).flags || {}).length >= 12],
  ['racha3', 200, 'Rei do racha', 'Street king', 'Ganhe 3 rachas', 'Win 3 street races', (d) => ((d.free || {}).rachaW || 0) >= 3],
  ['jump9', 150, 'Voador', 'Flyer', 'Tire nota 9 num salto', 'Score 9 on a jump', (d) => ((d.free || {}).jump || 0) >= 9],
  ['radar', 150, 'Pé embaixo', 'Flat out', 'Passe no radar a 150 km/h', 'Hit the radar at 150 km/h', (d) => ((d.free || {}).radar || 0) >= 150],
  ['km50', 200, 'Estradeiro', 'Road warrior', 'Rode 50 km nas etapas', 'Drive 50 km of stages', (d) => d.stats.dist >= 50],
  ['end5', 250, 'Sem limites', 'No limits', 'Chegue a 5 km na Estrada Sem Fim', 'Reach 5 km on the Endless Road', (d) => ((d.inf || {}).best || 0) >= 5000],
  ['fuga5', 250, 'Fora da lei', 'Outlaw', 'Despiste 5 viaturas em uma fuga', 'Evade 5 cruisers in one chase', (d) => ((d.fuga || {}).bestEvaded || 0) >= 5],
  ['perf10', 200, 'Mestre do Drift', 'Drift Master', 'Acerte 10 saídas PERFECT', 'Land 10 PERFECT drift exits', (d) => ((d.stats || {}).perfects || 0) >= 10],
  ['rastro', 300, 'Rastro Concluído', 'Rastro Conquered', 'Complete a etapa bônus Serra do Rastro', 'Finish the Serra do Rastro bonus stage', (d) => !!(d.best && d.best.bra4)],
  ['daily3', 300, 'Ritmo diário', 'Daily rhythm', '3 dias seguidos no Desafio do Dia', '3-day streak in the Daily Challenge', (d) => ((d.dailyRun || {}).bestStreak || 0) >= 3],
  ['champ', 600, 'Campeão', 'Champion', 'Vença o campeonato', 'Win the championship', () => { const sb = seasonBoard(); return sb.complete && sb.pos === 1; }],
];
function achCheck(quiet) {
  if (typeof Save === 'undefined') return; const d = Save.d; d.ach = d.ach || {}; let got = [];
  for (const a of ACHS) if (!d.ach[a[0]]) { let ok = false; try { ok = a[6](d); } catch (e) { ok = false; } if (ok) { d.ach[a[0]] = 1; d.credits += a[1]; got.push(a); if (typeof PlayServices !== 'undefined') PlayServices.unlockAchievement(a[0]); } }
  if (got.length) {
    Save.store();
    if (typeof document !== 'undefined') { const fmt = typeof crFmt === 'function' ? crFmt : (x) => String(Math.round(x)); document.querySelectorAll('.bar .credits').forEach(e => { e.innerHTML = fmt(d.credits) + '<small>CR</small>'; }); }
    if (!quiet && hasUI) got.forEach((a, k) => setTimeout(() => UI.toast((LANG === 'pt' ? 'Conquista: ' + a[2] : 'Achievement: ' + a[3]) + ' +' + a[1]), 300 + k * 2000));
  }
}
function infHtml(d, pt) { // Endless Road: best, best per car, top runs
  const I = d.inf; if (!I || !I.best) return '';
  const esc = typeof escHtml === 'function' ? escHtml : (s) => String(s == null ? '' : s);
  const km = (m) => (m / 1000).toFixed(2).replace('.', pt ? ',' : '.') + ' km';
  const cars = CARS.filter(c => I.byCar && I.byCar[c.id]).map(c => '<div class="custrow"><b>' + c.name + '</b><span class="num">' + km(I.byCar[c.id]) + '</span></div>').join('');
  const hist = (I.hist || []).map((h, i) => '<div class="custrow"><b>' + (i + 1) + '. ' + km(h.m) + '</b><span>' + ((CAR_BY_ID[h.car] || {}).name || '') + (h.leg ? ' · ' + esc(h.leg) : '') + '</span></div>').join('');
  return '<h3 class="custh">' + (pt ? 'Estrada Sem Fim' : 'Endless Road') + '<small>' + (pt ? 'recorde ' : 'best ') + km(I.best) + '</small></h3><div class="cust panel infp">' + cars + (hist ? '<p class="note" style="margin:8px 0 2px">' + (pt ? 'Melhores corridas' : 'Best runs') + '</p>' + hist : '') + '</div>';
}
function fugaHtml(d, pt) { // Modo Fuga: best distance, cruisers evaded, best per car, top 5 runs
  const F = d.fuga; if (!F || !F.best) return '';
  const km = (m) => (m / 1000).toFixed(2).replace('.', pt ? ',' : '.') + ' km';
  const ev = F.bestEvaded || 0;
  const cars = CARS.filter(c => F.byCar && F.byCar[c.id]).map(c => '<div class="custrow"><b>' + c.name + '</b><span class="num">' + km(F.byCar[c.id]) + '</span></div>').join('');
  const hist = (F.hist || []).map((h, i) => '<div class="custrow"><b>' + (i + 1) + '. ' + km(h.m) + '</b><span>' + ((CAR_BY_ID[h.car] || {}).name || '') + (h.evaded ? ' · ' + h.evaded + (pt ? ' despistadas' : ' evaded') : '') + '</span></div>').join('');
  return '<h3 class="custh">' + (pt ? 'Modo Fuga' : 'Chase Mode') + '<small>' + (pt ? 'recorde ' : 'best ') + km(F.best) + ' · ' + ev + (pt ? ' despistadas' : ' evaded') + '</small></h3><div class="cust panel infp">' + cars + (hist ? '<p class="note" style="margin:8px 0 2px">' + (pt ? 'Melhores fugas' : 'Best chases') + '</p>' + hist : '') + '</div>';
}
function dailyRunHtml(d, pt) {
  const dr = d.dailyRun; if (!dr || !(dr.bestStreak || dr.streak)) return '';
  const today = typeof dayKey === 'function' ? dayKey() : '';
  const cur = (dr.lastDay === today || (typeof dailyPrevDayKey === 'function' && dr.lastDay === dailyPrevDayKey())) ? (dr.streak || 0) : 0;
  return '<h3 class="custh">' + (pt ? 'Desafio do Dia' : 'Daily Challenge') + '<small>' + (pt ? 'sequência ' : 'streak ') + cur + 'd</small></h3><div class="cust panel infp">' +
    '<div class="custrow"><b>' + (pt ? 'Sequência atual' : 'Current streak') + '</b><span class="num">' + cur + (pt ? ' dias' : ' days') + '</span></div>' +
    '<div class="custrow"><b>' + (pt ? 'Maior sequência' : 'Best streak') + '</b><span class="num">' + (dr.bestStreak || 0) + (pt ? ' dias' : ' days') + '</span></div></div>';
}
function profileHtml() {
  const d = Save.d, pt = LANG === 'pt', mc = medalCount(), fr = d.free || {}, n = ACHS.filter(a => (d.ach || {})[a[0]]).length;
  const tag = typeof playerTag === 'function' ? playerTag() : (d.tag || 'BRA');
  const box = (v, l) => '<div><b>' + v + '</b><span>' + l + '</span></div>';
  const mins = Math.round(d.stats.time / 60);
  const tagBar = '<div class="panel tagrow"><div style="flex:1;min-width:0"><b style="display:block;font-size:15px">' + (pt ? 'Placa do Piloto (3 letras)' : 'Driver Rally Tag (3 chars)') + '</b><span style="font-size:12px;color:var(--mute)">' + (pt ? 'Aparece nas tabelas e no Cartão PNG' : 'Shown on leaderboards and Share Card') + '</span></div><input id="tag-in" type="text" maxlength="3" value="' + tag + '" aria-label="Rally tag" autocomplete="off" spellcheck="false"></div>';
  return tagBar + '<div class="pstats">' + box(d.stats.runs, pt ? 'Etapas corridas' : 'Stages driven') + box(d.stats.dist.toFixed(1).replace('.', pt ? ',' : '.') + ' km', pt ? 'Distância' : 'Distance') + box(mc.n + ' / ' + mc.g, pt ? 'Medalhas / ouros' : 'Medals / golds') + box((mc.p || 0) + '/' + (mc.total || STAGES.length), pt ? 'Platinas' : 'Platinums') + box(mins + ' min', pt ? 'Tempo de prova' : 'Time racing') +
    box(Math.round(d.stats.air) + ' s', pt ? 'No ar' : 'Airtime') + box(d.stats.hits, pt ? 'Batidas' : 'Knocks') + box(fr.rachaW || 0, pt ? 'Rachas ganhos' : 'Races won') + '</div>' +
    dailyRunHtml(d, pt) + infHtml(d, pt) + fugaHtml(d, pt) + '<h3 class="custh">' + (pt ? 'Conquistas' : 'Achievements') + '<small>' + n + '/' + ACHS.length + '</small></h3><div class="cust panel">' +
    ACHS.map(a => { const ok = (d.ach || {})[a[0]]; return '<div class="ach' + (ok ? ' ok' : '') + '"><i>' + (ok ? '★' : '?') + '</i><div><b>' + a[pt ? 2 : 3] + '</b><span>' + a[pt ? 4 : 5] + '</span></div><em>' + (ok ? (pt ? 'feito' : 'done') : '+' + a[1] + ' CR') + '</em></div>'; }).join('') + '</div>';
}
