import {interpolarInterfaz} from './interfaz-html.js';
import {arcadeView as textoUI, arcadeViewHTML as rotulosUI} from './interfaz-es-juegos.js';
import {trimRoundHistory} from './use-outbox.js';
import {questionCounts} from './practice-dose.js';
// Río rápido: las cuatro canoas recorren el escenario. La operación y las boyas
// permanecen fijas durante la carrera.
import {projectRiverCourse} from './river-course.js';
import {canoeSVG} from './race-art.js';
import {newRound, advance, answerRound, continueRound, currentQuestion, finishRound, roundStats, playerDistance, rivalDistance, playerRank, isFinished, ROUND_KINDS, ARCADE_TRAILS, RIVAL_NAMES} from './arcade.js';
import {TRAILS} from './core.js';
import {isGameRoundTask, assignmentSnapshot} from './assignments.js';
import {normalizeEnrollment} from './enrollment.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const SYMBOL = {suma: '+', resta: '−', multi: '×', division: '÷', tablas20: '×'};
const BUOY_COLORS = ['#ff6b3d', '#ffc93c', '#2ec4b6', '#9b6dff'];
const RACER_COLORS = ['#f6b94f', '#b6a0d6', '#e48a70', '#8eb98e'];

let live = null; // ronda en curso (solo en memoria)
let pendingTask = null;

export function queueAssignedRound(task) {
  if (!isGameRoundTask(task)) throw Error(textoUI.tareaNoCompatibleConRioRapido);
  pendingTask = task;
}

export function rioActive() {
  return !!live && !live.round.completedAt;
}

export function disposeRio() {
  if (!live) return;
  if (!live.round.completedAt && live.ctx.usage) {
    // C27: una ronda que se deja a medias queda anotada como abandonada, con lo respondido.
    live.ctx.usage.close(live.round.id, 'abandonada', {...questionCounts(live.round.questions), activeMs: live.round.elapsedMs});
    live.ctx.save();
  }
  cancelAnimationFrame(live.frame);
  clearTimeout(live.revealTimer);
  clearTimeout(live.countdownTimer);
  clearTimeout(live.commitTimer);
  document.removeEventListener('keydown', live.onKey);
  document.removeEventListener('visibilitychange', live.onVisibility);
  window.removeEventListener('resize', live.onResize);
  live.ctx.sound?.river?.(false);
  live = null;
  document.body.classList.remove('rio-playing', 'rio-running');
}

function trailTile(trail, selected) {
  const t = TRAILS[trail];
  return `<button type="button" class="rio-trail ${selected ? 'selected' : ''}" data-rio-trail="${trail}" aria-pressed="${selected}"><span class="rio-trail-symbol">${esc(t.symbol)}</span><span>${esc(t.short)}</span></button>`;
}

export function rioHTML(state) {
  const prefs = state.rio || {};
  const trail = ARCADE_TRAILS.includes(prefs.trail) ? prefs.trail : 'suma';
  const kind = Object.hasOwn(ROUND_KINDS, prefs.kind) ? prefs.kind : 'meta';
  const level = state.rio?.level ?? state.adaptive?.[trail]?.level ?? 1;
  const task = pendingTask;
  if (task) {
    return `<section class="rio-screen rio-setup" aria-label="${rotulosUI.rioRapido}"><div class="rio-setup-card"><span class="rio-kicker">${rotulosUI.tareaDeTuDocente}</span><h1>${esc(task.title)}</h1><p class="rio-task-line">${esc(ROUND_KINDS[task.parameters.mode].name)} · ${esc(TRAILS[task.trail].short)} · ${task.parameters.table ? rotulosUI.tablaDel + task.parameters.table : 'nivel ' + task.parameters.level}</p><button type="button" class="rio-go" id="rio-start">${rotulosUI.alAgua}</button><a class="rio-quiet-link" href="#explorar" id="rio-cancel-task">${rotulosUI.ahoraNo}</a></div></section>`;
  }
  return `<section class="rio-screen rio-setup" aria-label="${rotulosUI.rioRapido}">
  <div class="rio-setup-card">
    <span class="rio-kicker">${rotulosUI.rioRapido}</span>
    <h1>${rotulosUI.queVasAPracticar}</h1>
    <div class="rio-trails" role="group" aria-label="${rotulosUI.camino}">${ARCADE_TRAILS.map((t) => trailTile(t, t === trail)).join('')}</div>
    <div class="rio-options">
      <div class="rio-kind" role="group" aria-label="${rotulosUI.tipoDeRonda}">${Object.entries(ROUND_KINDS).map(([k, v]) => `<button type="button" data-rio-kind="${k}" aria-pressed="${k === kind}" class="${k === kind ? 'selected' : ''}"><strong>${esc(v.name)}</strong><span>${esc(v.short)}</span></button>`).join('')}</div>
      <div class="rio-level" role="group" aria-label="${rotulosUI.nivel}">${[1, 2, 3, 4].map((n) => `<button type="button" data-rio-level="${n}" aria-pressed="${n === level}" class="${n === level ? 'selected' : ''}">${n}</button>`).join('')}<span>${rotulosUI.nivelEnFrase}</span></div>
    </div>
    <button type="button" class="rio-go" id="rio-start">${rotulosUI.alAgua}</button>
    <a class="rio-quiet-link" href="#explorar">${rotulosUI.volver}</a>
  </div>
</section>`;
}

function stageHTML(round, alias) {
  const names = [alias || textoUI.tu, ...RIVAL_NAMES];
  const lanes = [1, 2, 3, 0]; // rivales arriba, Luma en el carril inferior
  return `<section class="rio-screen rio-play" aria-label="${rotulosUI.rioRapidoEnCurso}">
  <div class="rio-stage" id="rio-stage">
    <div class="rio-sky" aria-hidden="true"></div>
    <div class="rio-bank rio-bank-top" aria-hidden="true"><div class="rio-shore-panorama"><i></i><i></i><i></i></div><div class="rio-shore-marks"></div></div>
    <div class="rio-water" aria-hidden="true"><div class="rio-ripples"></div></div>
    <div class="rio-bank rio-bank-bottom" aria-hidden="true"><div class="rio-near-shore"><i></i><i></i><i></i></div></div>
    <div class="rio-finish" id="rio-finish" aria-hidden="true" hidden><span>${rotulosUI.meta}</span></div>
    ${lanes.map((racer, laneIndex) => `<div class="rio-lane ${racer === 0 ? 'rio-player-lane' : ''}" style="--lane:${laneIndex}" aria-hidden="true"></div>`).join('')}
    ${lanes.map((racer, laneIndex) => `<div class="rio-boat ${racer === 0 ? 'rio-luma' : ''}" data-boat="${racer}" style="--lane:${laneIndex};--racer:${RACER_COLORS[racer]}"><span class="rio-wake" aria-hidden="true"></span>${canoeSVG(racer)}<span class="rio-name">${esc(names[racer])}</span></div>`).join('')}
    <div class="rio-plate" id="rio-plate" aria-live="off"><span id="rio-equation"></span><span class="rio-typed" id="rio-typed"></span></div>
    <div class="rio-gate" id="rio-gate">${[0, 1, 2, 3].map((i) => `<button type="button" class="rio-buoy" data-buoy="${i}" style="--lane:${i};--buoy-color:${BUOY_COLORS[i]}"><span></span></button>`).join('')}</div>
    <div class="rio-fx" id="rio-fx" aria-hidden="true"></div>
    <div class="rio-hud">
      <button type="button" class="rio-exit" id="rio-exit" aria-label="${rotulosUI.salirDeLaRonda}">✕</button>
      <button type="button" class="rio-exit" id="rio-sound">♪</button>
      <div class="rio-clock" id="rio-clock" role="${round.kind === 'tiempo' ? 'timer' : 'group'}" aria-label="${round.kind === 'tiempo' ? rotulosUI.tiempoRestanteEnSegundos : rotulosUI.avanceHaciaLaMetaEnTramos}"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" class="rio-clock-track"/><circle cx="22" cy="22" r="19" class="rio-clock-fill" id="rio-clock-fill"/></svg><strong id="rio-clock-text">${round.kind === 'tiempo' ? round.seconds : `0/${round.target}`}</strong></div>
      <div class="rio-streak" id="rio-streak" aria-hidden="true"></div>
      <div class="rio-track" aria-hidden="true"><div class="rio-track-line"></div><span class="rio-track-flag">🏁</span>${[3, 2, 1, 0].map((i) => `<span class="rio-track-dot ${i === 0 ? 'me' : ''}" data-dot="${i}" style="--racer:${RACER_COLORS[i]}"></span>`).join('')}</div>
      <div class="rio-rank" id="rio-rank" aria-live="polite"><strong>–</strong></div>
    </div>
    <div class="rio-countdown" id="rio-countdown" aria-live="assertive"></div>
  </div>
  <p class="sr-only" id="rio-say" aria-live="assertive"></p>
</section>`;
}

function resultsHTML(round, alias) {
  const s = roundStats(round), rank = round.result.rank;
  const seen = new Set();
  const review = round.questions.filter((q) => (q.missed || q.attempts.length > 1) && !seen.has(q.a + 'x' + q.b) && seen.add(q.a + 'x' + q.b)).slice(0, 8);
  const title = rank === 1 ? textoUI.primerLugar : rank === 2 ? textoUI.segundoLugar : rank === 3 ? textoUI.tercerLugar : textoUI.llegaste;
  return `<div class="rio-results" role="dialog" aria-modal="true" aria-labelledby="rio-results-title">
  <div class="rio-medal rio-medal-${rank}" aria-hidden="true">${rank}º</div>
  <h2 id="rio-results-title">${title}</h2>
  <p class="rio-results-sub">${round.kind === 'tiempo' ? rotulosUI.seAcaboElTiempo : rotulosUI.llegasteALaMeta}${alias ? ', ' + esc(alias) : ''}.</p>
  <div class="rio-stats">
    <div><strong>${s.solved}</strong><span>${rotulosUI.aciertos}</span></div>
    <div><strong>${s.accuracy ?? '—'}${s.accuracy === null ? '' : '%'}</strong><span>${rotulosUI.aLaPrimera}</span></div>
    <div><strong>${s.rate}</strong><span>${rotulosUI.porMinuto}</span></div>
    <div><strong>${s.best}</strong><span>${rotulosUI.mejorRacha}</span></div>
  </div>
  ${review.length ? `<div class="rio-review"><h3>${rotulosUI.paraRepasar}</h3><div>${review.map((q) => `<span class="${q.missed && !q.done ? 'missed' : 'fixed'}">${q.a} ${SYMBOL[round.trail]} ${q.b} = <strong>${q.answer}</strong></span>`).join('')}</div></div>` : ''}
  <div class="rio-results-actions"><button type="button" class="rio-go" id="rio-again">${rotulosUI.otraRonda}</button><button type="button" class="rio-secondary" id="rio-change">${rotulosUI.cambiarCamino}</button><a class="rio-quiet-link" href="#explorar">${rotulosUI.salir}</a></div>
  <p class="rio-footnote">${rotulosUI.aLaPrimeraIndicaQuePorcentajeDeLas}</p>
</div>`;
}

function emit(fx, x, y, color, reduced) {
  if (reduced) return;
  for (let i = 0; i < 8; i++) {
    const dot = document.createElement('i');
    const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
    dot.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(angle) * (38 + Math.random() * 26)}px;--dy:${Math.sin(angle) * (30 + Math.random() * 22) - 18}px;--c:${color}`;
    fx.append(dot);
    setTimeout(() => dot.remove(), 650);
  }
}

function floatText(fx, x, y, text, cls) {
  const tag = document.createElement('b');
  tag.className = cls;
  tag.textContent = text;
  tag.style.cssText = `left:${x}px;top:${y}px`;
  fx.append(tag);
  setTimeout(() => tag.remove(), 900);
}

export function bindRio(root, state, ctx) {
  // ctx: {save, sync, sound(event), river(enabled), reducedMotion(), alias, profile}
  const screen = root.querySelector('.rio-screen');
  if (!screen) return;
  document.body.classList.add('rio-playing');
  if (screen.classList.contains('rio-setup')) return bindSetup(root, state, ctx);
}

function bindSetup(root, initial, ctx) {
  const current = () => ctx.getState?.() || initial;
  const pick = (attr, key, cast = (v) => v) => root.querySelectorAll(`[${attr}]`).forEach((b) => b.addEventListener('click', () => {
    const state = current();
    state.rio ??= {};
    state.rio[key] = cast(b.getAttribute(attr));
    if (key === 'trail') state.rio.level = state.adaptive?.[state.rio.trail]?.level ?? state.rio.level ?? 1;
    ctx.save();
    ctx.rerender();
  }));
  pick('data-rio-trail', 'trail');
  pick('data-rio-kind', 'kind');
  pick('data-rio-level', 'level', Number);
  root.querySelector('#rio-cancel-task')?.addEventListener('click', () => {pendingTask = null;});
  root.querySelector('#rio-start')?.addEventListener('click', () => start(root, current(), ctx));
  root.querySelector('#rio-start')?.focus({preventScroll: true});
}

function buildRound(state, ctx) {
  const task = pendingTask;
  pendingTask = null;
  const common = {profile: state.profile, sessions: state.sessions, rounds: state.rounds || [], enrollment: state.enrollment ? normalizeEnrollment(state.enrollment) : null};
  if (task) {
    const assignment = assignmentSnapshot(task);
    const p = task.parameters;
    const level = p.level ?? (p.table <= 3 ? 1 : p.table <= 5 ? 2 : p.table <= 8 ? 3 : 4);
    return {round: newRound({...common, trail: task.trail, level, kind: p.mode, content: {source: 'assigned', ...(p.table ? {table: p.table} : {level: p.level})}, assignment}), task};
  }
  const prefs = state.rio || {};
  const trail = ARCADE_TRAILS.includes(prefs.trail) ? prefs.trail : 'suma';
  const level = [1, 2, 3, 4].includes(prefs.level) ? prefs.level : state.adaptive?.[trail]?.level ?? 1;
  return {round: newRound({...common, trail, level, kind: Object.hasOwn(ROUND_KINDS, prefs.kind) ? prefs.kind : 'meta'}), task: null};
}

function start(root, state, ctx, rebuilt = null) {
  disposeRio();
  const {round, task} = rebuilt || buildRound(state, ctx);
  if (ctx.usage) { ctx.usage.begin('rio', {trail: round.trail, mode: round.kind, level: round.level, ref: round.id}); ctx.save(); }
  root.innerHTML = stageHTML(round, ctx.alias);
  document.body.classList.add('rio-playing', 'rio-running');
  const $ = (s) => root.querySelector(s);
  live = {
    round, task, ctx, state, root,
    stage: $('#rio-stage'),
    boats: [...root.querySelectorAll('[data-boat]')],
    buoys: [...root.querySelectorAll('[data-buoy]')],
    shore: $('.rio-shore-marks'), panorama: $('.rio-shore-panorama'), nearShore: $('.rio-near-shore'), travel: 0,
    gate: $('#rio-gate'), plate: $('#rio-plate'), equation: $('#rio-equation'), typed: $('#rio-typed'),
    clock: $('#rio-clock-fill'), clockText: $('#rio-clock-text'), rank: $('#rio-rank'), streakEl: $('#rio-streak'),
    finishEl: $('#rio-finish'), fx: $('#rio-fx'), say: $('#rio-say'), countdownEl: $('#rio-countdown'),
    frame: 0, last: 0, running: false, revealing: false, typedText: '', shownId: null,
    shown: [0, 0, 0, 0], lastRank: 4, streak: 0,
    dots: [...root.querySelectorAll('[data-dot]')],
  };
  measure();
  live.onResize = () => measure();
  live.onVisibility = () => {live.last = performance.now();};
  live.onKey = onKey;
  window.addEventListener('resize', live.onResize);
  document.addEventListener('visibilitychange', live.onVisibility);
  document.addEventListener('keydown', live.onKey);
  live.buoys.forEach((b) => b.addEventListener('pointerdown', (e) => {e.preventDefault(); choose(Number(b.dataset.value));}));
  live.buoys.forEach((b) => b.addEventListener('click', (e) => {if (e.detail === 0) choose(Number(b.dataset.value));}));
  const audioButton = $('#rio-sound');
  function reflectSound() {
    const enabled = (ctx.getState?.() || state).sound;
    audioButton.setAttribute('aria-pressed', String(enabled));
    audioButton.setAttribute('aria-label', enabled ? textoUI.desactivarSonidos : textoUI.activarSonidos);
    audioButton.textContent = enabled ? '♫' : '♪';
  }
  reflectSound();
  audioButton.addEventListener('click', () => {
    document.querySelector('#sound').click();
    ctx.river?.(live.running);
    reflectSound();
  });
  $('#rio-exit').addEventListener('click', () => {
    if (!live.round.completedAt && !confirm(textoUI.salirDeLaRondaEstaRondaNoSe)) return;
    disposeRio();
    location.hash = '#explorar';
  });
  showQuestion();
  draw(performance.now());
  countdown();
}

function measure() {
  if (!live) return;
  const r = live.stage.getBoundingClientRect();
  live.W = r.width;
  live.boatW = live.boats[0].offsetWidth || 100;
  live.buoySize = live.buoys[0].offsetWidth || 70;
}

function countdown() {
  const reduced = live.ctx.reducedMotion();
  const steps = reduced ? [textoUI.ya] : ['3', '2', '1', textoUI.ya];
  let i = 0;
  const tick = () => {
    if (!live) return;
    live.countdownEl.textContent = steps[i];
    live.countdownEl.classList.remove('pulse');
    void live.countdownEl.offsetWidth;
    live.countdownEl.classList.add('pulse');
    live.ctx.sound(i === steps.length - 1 ? 'start' : 'countdown');
    i++;
    if (i < steps.length) live.countdownTimer = setTimeout(tick, 520);
    else live.countdownTimer = setTimeout(() => {
      if (!live) return;
      live.countdownEl.textContent = '';
      live.running = true;
      live.stage.classList.add('underway');
      live.last = performance.now();
      live.ctx.river?.(true);
      live.say.textContent = equationText(currentQuestion(live.round));
    }, 420);
  };
  tick();
}

function equationText(q) {
  return `${q.a} ${SYMBOL[live.round.trail]} ${q.b}`;
}

function showQuestion() {
  const q = currentQuestion(live.round);
  if (!q) return;
  live.shownId = q;
  live.typedText = '';
  live.typed.textContent = '';
  live.equation.textContent = equationText(q);
  live.plate.className = 'rio-plate';
  live.buoys.forEach((b, i) => {
    b.dataset.value = String(q.options[i]);
    b.querySelector('span').textContent = q.options[i];
    b.setAttribute('aria-label', textoUI.respuesta + q.options[i]);
    b.className = 'rio-buoy';
    b.disabled = false;
  });
  live.gate.classList.remove('leaving');
  if (live.running) live.say.textContent = equationText(q);
}

function choose(value) {
  if (!live || !live.running || live.revealing || !Number.isInteger(value)) return;
  const previousScore = live.round.score;
  const result = answerRound(live.round, value);
  if (!result) return;
  const buoy = live.buoys.find((b) => Number(b.dataset.value) === value);
  const rect = buoy.getBoundingClientRect(), stageRect = live.stage.getBoundingClientRect();
  const bx = rect.left - stageRect.left + rect.width / 2, by = rect.top - stageRect.top + rect.height / 2;
  const reduced = live.ctx.reducedMotion();
  live.typedText = '';
  live.typed.textContent = '';
  if (result.type === 'error') {
    buoy.classList.add('sunk');
    buoy.disabled = true;
    live.plate.classList.remove('shake');
    void live.plate.offsetWidth;
    live.plate.classList.add('shake');
    stroke(0, true);
    if (live.round.score < previousScore) {
      live.shown[0] = Math.min(live.shown[0], playerDistance(live.round) + .18);
      if (!reduced) floatText(live.fx, bx, by - 30, '−1', 'rio-minus');
    }
    live.streak = 0;
    live.ctx.sound('error');
    const right = live.buoys.find((b) => Number(b.dataset.value) === result.question.answer);
    right.classList.add('hint-glow');
    live.say.textContent = textoUI.intentaloOtraVez;
    return;
  }
  buoy.classList.add('popped');
  live.plate.classList.add('good');
  emit(live.fx, bx, by, getComputedStyle(buoy).getPropertyValue("--buoy-color"), reduced);
  if (!reduced) floatText(live.fx, bx, by - 30, '+1', 'rio-plus');
  stroke(0);
  live.streak = result.type === 'correct' ? live.streak + 1 : 0;
  live.ctx.sound(result.type);
  live.gate.classList.add('leaving');
  if (isFinished(live.round)) return end();
  setTimeout(() => {
    if (!live || live.round.completedAt) return;
    continueRound(live.round);
    showQuestion();
  }, 110); // transición corta: a 80 por minuto cada respuesta dura 0,75 s
}

function onKey(e) {
  if (!live || !live.running || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape') {live.root.querySelector('#rio-exit')?.click(); return;}
  const q = currentQuestion(live.round);
  if (!q || q.done || q.missed) return;
  clearTimeout(live.commitTimer);
  if (e.key === 'Backspace') {live.typedText = live.typedText.slice(0, -1);}
  else if (e.key === 'Enter') {if (live.typedText) choose(Number(live.typedText)); return;}
  else if (/^\d$/.test(e.key)) live.typedText = (live.typedText + e.key).slice(0, 4);
  else return;
  e.preventDefault();
  live.typed.textContent = live.typedText ? '= ' + live.typedText : '';
  const n = Number(live.typedText);
  const open = q.options.filter((o) => !q.attempts.includes(o));
  // Elige en cuanto el número escrito ya no puede ser el inicio de otra opción.
  if (open.includes(n) && !open.some((o) => o !== n && String(o).startsWith(live.typedText))) choose(n);
  else if (open.includes(n)) live.commitTimer = setTimeout(() => {if (live && live.typedText === String(n)) choose(n);}, 350); // «1» frente a «12»: espera otra cifra
  else if (!open.some((o) => String(o).startsWith(live.typedText))) {
    live.typedText = '';
    setTimeout(() => {if (live) live.typed.textContent = '';}, 250);
  }
}

function end() {
  if (!live || live.round.completedAt) return;
  live.running = false;
  live.stage.classList.remove('underway');
  const round = finishRound(live.round);
  const ctx = live.ctx;
  // La sincronización del aula puede reemplazar el objeto de estado durante la ronda.
  const state = ctx.getState?.() || live.state;
  state.rounds = trimRoundHistory(state, [...(state.rounds || []), round]);
  ctx.usage?.close(round.id, 'terminada', {...questionCounts(round.questions), activeMs: round.elapsedMs});
  ctx.save();
  ctx.sync?.();
  ctx.river?.(false);
  ctx.sound(round.result.rank === 1 ? 'victory' : 'finish');
  const panel = document.createElement('div');
  panel.innerHTML = resultsHTML(round, ctx.alias);
  live.stage.append(panel.firstElementChild);
  const again = live.root.querySelector('#rio-again');
  const task = live.task;
  again.addEventListener('click', () => {
    if (task) pendingTask = task;
    start(live.root, ctx.getState?.() || state, ctx);
  });
  live.root.querySelector('#rio-change').addEventListener('click', () => {disposeRio(); ctx.rerender();});
  // Un Enter tardío de la última respuesta no debe iniciar otra ronda.
  const actions = [...live.root.querySelectorAll('.rio-results-actions button')];
  actions.forEach((b) => {b.disabled = true;});
  setTimeout(() => {actions.forEach((b) => {b.disabled = false;}); if (live) again.focus({preventScroll: true});}, 900);
  live.say.textContent = `${round.result.rank}.º lugar. ${round.result.solved} ${round.result.solved === 1 ? 'acierto' : 'aciertos'}.`;
}

function draw(now) {
  if (!live) return;
  const L = live;
  const dt = L.last ? Math.min(100, now - L.last) : 0;
  L.last = now;
  if (L.running && !document.hidden) {
    let remaining = dt;
    while (remaining > 0 && L.running) {
      const step = Math.min(50, remaining);
      remaining -= step;
      for (const event of advance(L.round, step)) {
        if (event.type === 'rivalHit') stroke(event.index + 1);
        if (event.type === 'rivalMiss') stroke(event.index + 1, true);
        if (event.type === 'rivalFinish') L.boats.find((b) => b.dataset.boat === String(event.index + 1))?.classList.add('finished');
        if (event.type === 'time') {end(); break;}
      }
    }
  }
  render(dt);
  if (!L.round.completedAt) L.frame = requestAnimationFrame(draw);
}

// Un golpe de pala reacciona al mismo evento que modifica la distancia en el motor.
// Sólo la ilustración y su estela reciben el gesto; la etiqueta y las boyas quedan quietas.
function stroke(racer, brake = false) {
  if (!live || live.ctx.reducedMotion()) return;
  const boat = live.boats.find((item) => Number(item.dataset.boat) === racer);
  const hull = boat.querySelector('.canoe-art');
  const wake = boat.querySelector('.rio-wake');
  hull.getAnimations().forEach((anim) => anim.cancel());
  wake.getAnimations().forEach((anim) => anim.cancel());
  const timing = {duration: brake ? 310 : 420, easing: 'ease-out'};
  hull.animate([
    {transform: 'rotate(0deg)'},
    {transform: brake ? 'rotate(3deg)' : 'rotate(-4deg)', offset: 0.35},
    {transform: 'rotate(0deg)'},
  ], timing);
  wake.animate([
    {transform: 'scaleX(1)', opacity: 0.55},
    {transform: brake ? 'scaleX(.55)' : 'scaleX(1.8)', opacity: brake ? 0.2 : 1, offset: 0.35},
    {transform: 'scaleX(1)', opacity: 0.55},
  ], timing);
}

function render(dt) {
  const L = live, round = L.round, reduced = L.ctx.reducedMotion();
  if (reduced !== L.reduced) {
    L.reduced = reduced;
    L.stage.classList.toggle('still-water', reduced);
    if (reduced) L.boats.forEach((boat) => {
      for (const part of boat.querySelectorAll('.canoe-art, .rio-wake')) {
        part.getAnimations().forEach((animation) => animation.cancel());
      }
    });
  }
  const seconds = dt / 1000;
  const targets = [playerDistance(round), ...[0, 1, 2].map((i) => rivalDistance(round, i))];
  const ease = reduced || round.completedAt ? 1 : 1 - Math.exp(-2.6 * seconds);
  let forwardPoints = 0;
  for (let i = 0; i < targets.length; i++) {
    forwardPoints += Math.max(0, targets[i] - L.shown[i]) * ease;
    L.shown[i] += (targets[i] - L.shown[i]) * ease;
    if (Math.abs(targets[i] - L.shown[i]) < 0.001) L.shown[i] = targets[i];
  }
  const left = L.boatW * 0.55;
  const right = Math.max(left, L.W - L.buoySize - 24 - L.boatW / 2);
  const course = projectRiverCourse(L.shown, left, right, round.target);
  L.boats.forEach((boat) => {
    const x = course.positions[Number(boat.dataset.boat)] - L.boatW / 2;
    boat.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
  });
  // La corriente continúa entre paladas. Una penalización cambia la carrera,
  // pero no hace retroceder la ribera. Cada franja repite su propio período.
  if (L.running && !document.hidden && !reduced) {
    L.travel += seconds * 64 + forwardPoints * Math.min(12, L.W * 0.015);
  }
  const travel = reduced ? 0 : L.travel;
  const period = Math.max(1, 2 * L.W);
  L.nearShore.style.transform = `translate3d(${-(travel % period).toFixed(1)}px,0,0)`;
  L.shore.style.transform = `translate3d(${-(travel * 0.55 % 160).toFixed(1)}px,0,0)`;
  L.panorama.style.transform = `translate3d(${-(travel * 0.12 % period).toFixed(1)}px,0,0)`;

  if (round.kind === 'meta') {
    const nearFinish = Math.max(...targets) >= round.target - Math.max(2, Math.ceil(round.target / 4));
    L.finishEl.hidden = !nearFinish || course.finish > right + L.boatW / 2;
    L.finishEl.style.transform = `translate3d(${course.finish.toFixed(1)}px,0,0)`;
  }
  // Pista superior: quién va adelante, siempre a la vista.
  const goal = round.kind === 'meta' ? round.target : Math.max(10, ...targets) * 1.15;
  L.dots.forEach((dot) => {
    const i = Number(dot.dataset.dot);
    dot.style.left = (100 * Math.max(0, Math.min(1, L.shown[i] / goal))).toFixed(2) + '%';
  });
  if (round.kind === 'tiempo') {
    const remaining = Math.max(0, round.seconds * 1000 - round.elapsedMs);
    L.clockText.textContent = String(Math.ceil(remaining / 1000));
    L.clock.style.strokeDashoffset = String(119.4 * (1 - remaining / (round.seconds * 1000)));
    L.clock.parentElement.parentElement.classList.toggle('hurry', remaining < 10000 && L.running);
  } else {
    L.clockText.textContent = `${round.score}/${round.target}`;
    L.clock.style.strokeDashoffset = String(119.4 * (1 - round.score / round.target));
  }
  const rank = playerRank(round);
  if (rank !== L.lastRank) {
    if (rank < L.lastRank && L.running) {L.ctx.sound('pass'); L.rank.classList.remove('bump'); void L.rank.offsetWidth; L.rank.classList.add('bump');}
    L.lastRank = rank;
    L.rank.innerHTML = `<strong>${rank}º</strong>`;
    L.rank.setAttribute('aria-label', interpolarInterfaz(textoUI.posicionDe4, `${rank}`));
  }
  L.streakEl.textContent = L.streak >= 3 ? `×${L.streak}` : '';
  L.streakEl.classList.toggle('on', L.streak >= 3);
}
