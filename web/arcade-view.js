// Vista de Río rápido: pantalla completa, operación sobre la canoa de Luma,
// compuerta de boyas que se acerca y cuatro carriles siempre visibles.
import {canoeSVG} from './race-art.js';
import {newRound, advance, answerRound, continueRound, currentQuestion, finishRound, roundStats, playerDistance, rivalDistance, playerRank, isFinished, ROUND_KINDS, ARCADE_TRAILS, RIVAL_NAMES} from './arcade.js';
import {TRAILS} from './core.js';
import {isGameRoundTask, assignmentSnapshot} from './assignments.js';
import {normalizeEnrollment} from './enrollment.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const SYMBOL = {suma: '+', resta: '−', multi: '×', division: '÷', tablas20: '×'};
const BUOY_COLORS = ['#ff6b3d', '#ffc93c', '#2ec4b6', '#9b6dff'];
const RACER_COLORS = ['#f6b94f', '#b6a0d6', '#e48a70', '#8eb98e'];
const MAX_LOCAL_ROUNDS = 40; // 6–24 KB por ronda (24 KB a más de 120 por minuto)

let live = null; // ronda en curso (solo en memoria)
let pendingTask = null;

export function queueAssignedRound(task) {
  if (!isGameRoundTask(task)) throw Error('Tarea no compatible con Río rápido.');
  pendingTask = task;
}

export function rioActive() {
  return !!live && !live.round.completedAt;
}

export function disposeRio() {
  if (!live) return;
  if (!live.round.completedAt && live.ctx.usage) {
    // C27: una ronda que se deja a medias queda anotada como abandonada, con lo respondido.
    live.ctx.usage.close(live.round.id, 'abandonada', {answered: live.round.questions.filter((q) => q.attempts.length).length, activeMs: live.round.elapsedMs});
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
    return `<section class="rio-screen rio-setup" aria-label="Río rápido"><div class="rio-setup-card"><span class="rio-kicker">Tarea de tu docente</span><h1>${esc(task.title)}</h1><p class="rio-task-line">${esc(ROUND_KINDS[task.parameters.mode].name)} · ${esc(TRAILS[task.trail].short)} · ${task.parameters.table ? 'tabla del ' + task.parameters.table : 'nivel ' + task.parameters.level}</p><button type="button" class="rio-go" id="rio-start">¡Al agua!</button><a class="rio-quiet-link" href="#explorar" id="rio-cancel-task">Ahora no</a></div></section>`;
  }
  return `<section class="rio-screen rio-setup" aria-label="Río rápido">
  <div class="rio-setup-card">
    <span class="rio-kicker">Río rápido</span>
    <h1>¿Qué vas a practicar?</h1>
    <div class="rio-trails" role="group" aria-label="Camino">${ARCADE_TRAILS.map((t) => trailTile(t, t === trail)).join('')}</div>
    <div class="rio-options">
      <div class="rio-kind" role="group" aria-label="Tipo de ronda">${Object.entries(ROUND_KINDS).map(([k, v]) => `<button type="button" data-rio-kind="${k}" aria-pressed="${k === kind}" class="${k === kind ? 'selected' : ''}"><strong>${esc(v.name)}</strong><span>${esc(v.short)}</span></button>`).join('')}</div>
      <div class="rio-level" role="group" aria-label="Nivel">${[1, 2, 3, 4].map((n) => `<button type="button" data-rio-level="${n}" aria-pressed="${n === level}" class="${n === level ? 'selected' : ''}">${n}</button>`).join('')}<span>nivel</span></div>
    </div>
    <button type="button" class="rio-go" id="rio-start">¡Al agua!</button>
    <a class="rio-quiet-link" href="#explorar">Volver</a>
  </div>
</section>`;
}

function stageHTML(round, alias) {
  const names = [alias || 'Tú', ...RIVAL_NAMES];
  const lanes = [1, 2, 3, 0]; // rivales arriba, Luma en el carril inferior
  return `<section class="rio-screen rio-play" aria-label="Río rápido en curso">
  <div class="rio-stage" id="rio-stage">
    <div class="rio-sky" aria-hidden="true"></div>
    <div class="rio-bank rio-bank-top" aria-hidden="true"></div>
    <div class="rio-water" aria-hidden="true"><div class="rio-ripples"></div></div>
    <div class="rio-bank rio-bank-bottom" aria-hidden="true"></div>
    <div class="rio-finish" id="rio-finish" aria-hidden="true" hidden><span>META</span></div>
    ${lanes.map((racer, laneIndex) => `<div class="rio-lane ${racer === 0 ? 'rio-player-lane' : ''}" style="--lane:${laneIndex}" aria-hidden="true"><div class="rio-lane-marks" data-lane-marks></div></div>`).join('')}
    ${lanes.map((racer, laneIndex) => `<div class="rio-boat ${racer === 0 ? 'rio-luma' : ''}" data-boat="${racer}" style="--lane:${laneIndex};--racer:${RACER_COLORS[racer]}"><span class="rio-wake" aria-hidden="true"></span>${canoeSVG(racer)}<span class="rio-name">${esc(names[racer])}</span>${racer === 0 ? '<div class="rio-plate" id="rio-plate" aria-live="off"><span id="rio-equation"></span><span class="rio-typed" id="rio-typed"></span></div>' : ''}</div>`).join('')}
    <div class="rio-gate" id="rio-gate">${[0, 1, 2, 3].map((i) => `<button type="button" class="rio-buoy" data-buoy="${i}" style="--lane:${i};--buoy-color:${BUOY_COLORS[i]}"><span></span></button>`).join('')}</div>
    <div class="rio-fx" id="rio-fx" aria-hidden="true"></div>
    <div class="rio-hud">
      <button type="button" class="rio-exit" id="rio-exit" aria-label="Salir de la ronda">✕</button>
      <div class="rio-clock" id="rio-clock" role="timer" aria-label="Tiempo"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" class="rio-clock-track"/><circle cx="22" cy="22" r="19" class="rio-clock-fill" id="rio-clock-fill"/></svg><strong id="rio-clock-text">60</strong></div>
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
  const title = rank === 1 ? '¡Primer lugar!' : rank === 2 ? '¡Segundo lugar!' : rank === 3 ? '¡Tercer lugar!' : '¡Llegaste!';
  return `<div class="rio-results" role="dialog" aria-modal="true" aria-labelledby="rio-results-title">
  <div class="rio-medal rio-medal-${rank}" aria-hidden="true">${rank}º</div>
  <h2 id="rio-results-title">${title}</h2>
  <p class="rio-results-sub">${round.kind === 'tiempo' ? 'Se acabó el tiempo' : 'Llegaste a la meta'}${alias ? ', ' + esc(alias) : ''}.</p>
  <div class="rio-stats">
    <div><strong>${s.solved}</strong><span>aciertos</span></div>
    <div><strong>${s.accuracy ?? '—'}${s.accuracy === null ? '' : '%'}</strong><span>a la primera</span></div>
    <div><strong>${s.rate}</strong><span>por minuto</span></div>
    <div><strong>${s.best}</strong><span>mejor racha</span></div>
  </div>
  ${review.length ? `<div class="rio-review"><h3>Para repasar</h3><div>${review.map((q) => `<span class="${q.missed && !q.done ? 'missed' : 'fixed'}">${q.a} ${SYMBOL[round.trail]} ${q.b} = <strong>${q.answer}</strong></span>`).join('')}</div></div>` : ''}
  <div class="rio-results-actions"><button type="button" class="rio-go" id="rio-again">Otra ronda</button><button type="button" class="rio-secondary" id="rio-change">Cambiar camino</button><a class="rio-quiet-link" href="#explorar">Salir</a></div>
  <p class="rio-footnote">«A la primera» cuenta los retos acertados sin error entre todos los que llegaron hasta ti.</p>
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
    marks: [...root.querySelectorAll('[data-lane-marks]')],
    gate: $('#rio-gate'), plate: $('#rio-plate'), equation: $('#rio-equation'), typed: $('#rio-typed'),
    clock: $('#rio-clock-fill'), clockText: $('#rio-clock-text'), rank: $('#rio-rank'), streakEl: $('#rio-streak'),
    finishEl: $('#rio-finish'), fx: $('#rio-fx'), say: $('#rio-say'), countdownEl: $('#rio-countdown'),
    frame: 0, last: 0, running: false, revealing: false, typedText: '', shownId: null,
    shown: [0, 0, 0, 0], vel: [0, 0, 0, 0], stroke: [0, 0, 0], scale: 90, lastRank: 4, streak: 0, stallUntil: 0, flow: 0,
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
  $('#rio-exit').addEventListener('click', () => {
    if (!live.round.completedAt && !confirm('¿Salir de la ronda? Esta ronda no se guardará.')) return;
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
  live.H = r.height;
  live.portrait = r.height > r.width * 1.1;
  live.lumaBase = live.W * (live.portrait ? 0.2 : 0.24);
  live.lumaX = live.lumaBase;
  live.boatW = live.boats[0].offsetWidth || 100;
  live.base = Math.max(64, Math.min(150, live.W / (live.portrait ? 5 : 8)));
  live.buoySize = live.buoys[0].offsetWidth || 70;
  placeGate();
}

function countdown() {
  const reduced = live.ctx.reducedMotion();
  const steps = reduced ? ['¡Ya!'] : ['3', '2', '1', '¡Ya!'];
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
    b.setAttribute('aria-label', 'Respuesta ' + q.options[i]);
    b.className = 'rio-buoy';
    b.disabled = false;
  });
  live.gate.classList.remove('leaving', 'entering');
  void live.gate.offsetWidth;
  live.gate.classList.add('entering');
  placeGate();
  if (live.running) live.say.textContent = equationText(q);
}

function choose(value) {
  if (!live || !live.running || live.revealing || !Number.isInteger(value)) return;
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
    live.stallUntil = performance.now() + 450;
    live.streak = 0;
    live.ctx.sound('error');
    const right = live.buoys.find((b) => Number(b.dataset.value) === result.question.answer);
    right.classList.add('hint-glow');
    live.say.textContent = 'Inténtalo otra vez.';
    return;
  }
  buoy.classList.add('popped');
  live.plate.classList.add('good');
  emit(live.fx, bx, by, getComputedStyle(buoy).getPropertyValue("--buoy-color"), reduced);
  floatText(live.fx, bx, by - 30, '+1', 'rio-plus');
  live.vel[0] += reduced ? 0 : 3;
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
  const round = finishRound(live.round);
  const ctx = live.ctx;
  // La sincronización del aula puede reemplazar el objeto de estado durante la ronda.
  const state = ctx.getState?.() || live.state;
  state.rounds = [...(state.rounds || []), round].slice(-MAX_LOCAL_ROUNDS);
  ctx.usage?.close(round.id, 'terminada', {answered: round.questions.filter((q) => q.attempts.length).length, activeMs: round.elapsedMs});
  ctx.save();
  ctx.sync?.();
  ctx.river?.(false);
  ctx.sound('finish');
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
  live.say.textContent = `${round.result.rank}.º lugar. ${round.result.solved} aciertos.`;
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
        if (event.type === 'rivalHit') L.stroke[event.index] = event.at;
        if (event.type === 'rivalHit') surge(event.index + 1);
        if (event.type === 'rivalFinish') L.boats.find((b) => b.dataset.boat === String(event.index + 1))?.classList.add('finished');
        if (event.type === 'time') {end(); break;}
      }
    }
  }
  render(dt);
  L.frame = requestAnimationFrame(draw);
}

// La compuerta de respuestas espera junto a Luma: la prisa la ponen los rivales, no las boyas.
// C21: the gate goes after the plate's layout box. The on-screen box is smaller
// while the plate pops in (scale animation), which used to put the fourth buoy
// under the plate on the first question.
function placeGate() {
  if (!live?.plate) return;
  const plateRight = live.lumaX - live.boatW / 2 + live.plate.offsetLeft + live.plate.offsetWidth;
  const x = Math.min(live.W - live.buoySize * 0.75, plateRight + live.buoySize / 2 + 28);
  live.plateW = live.plate.offsetWidth;
  live.gate.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
}

function surge(racer) {
  const boat = live?.boats.find((b) => b.dataset.boat === String(racer));
  if (!boat || live.ctx.reducedMotion()) return;
  live.vel[racer] += 2.2;
  boat.classList.remove('surge');
  void boat.offsetWidth;
  boat.classList.add('surge');
}

function render(dt) {
  const L = live, round = L.round, reduced = L.ctx.reducedMotion();
  const seconds = dt / 1000;
  // C21: between strokes a rival keeps paddling towards its next attempt (presentation
  // only; the score is unchanged). At a 20 s pace they used to sit still for ~15 s.
  const glide = (i) => {
    const rv = round.rivals;
    if (!L.running || rv.finishMs[i] !== null || !rv.nextMs) return 0;
    const from = L.stroke[i] ?? 0, to = rv.nextMs[i];
    return 0.7 * Math.max(0, Math.min(1, (round.elapsedMs - from) / Math.max(1, to - from)));
  };
  const targets = [playerDistance(round), ...[0, 1, 2].map((i) => rivalDistance(round, i) + glide(i))];
  if (L.plate && L.plate.offsetWidth !== L.plateW) placeGate();
  // Cada canoa persigue su distancia con un resorte amortiguado: impulso al acertar, deslizamiento suave.
  for (let i = 0; i < 4; i++) {
    if (reduced) {L.shown[i] = targets[i]; continue;}
    const stalled = i === 0 && performance.now() < L.stallUntil;
    L.vel[i] = (L.vel[i] + (targets[i] - L.shown[i]) * 18 * seconds) * Math.exp(-6 * seconds);
    if (stalled) L.vel[i] *= Math.exp(-20 * seconds);
    L.shown[i] += L.vel[i] * seconds;
  }
  // La cámara sigue al grupo: Luma queda en su sitio y los demás se acomodan por la diferencia.
  const me = L.shown[0];
  const diffs = L.shown.slice(1).map((d) => d - me);
  const ahead = Math.max(0, ...diffs), behind = Math.max(0, ...diffs.map((d) => -d));
  // C21: when rivals fall behind, Luma slides right (as far as the plate and the
  // buoys still fit) so they stay on the water instead of piling up at the edge.
  const plateOffset = L.plate ? L.plate.offsetLeft + L.plate.offsetWidth - L.boatW / 2 : L.boatW;
  const maxLuma = Math.max(L.lumaBase, L.W - L.buoySize * 1.25 - 28 - plateOffset);
  const wantLuma = Math.min(maxLuma, Math.max(L.lumaBase, L.boatW * 0.6 + behind * L.scale));
  const lumaBefore = L.lumaX;
  L.lumaX += reduced ? wantLuma - L.lumaX : (wantLuma - L.lumaX) * Math.min(1, seconds * 2);
  const right = L.W - L.boatW * 0.6 - L.lumaX, left = L.lumaX - L.boatW * 0.6;
  const wanted = Math.max(14, Math.min(L.base, right / Math.max(0.001, ahead), left / Math.max(0.001, behind)));
  L.scale += (wanted - L.scale) * Math.min(1, seconds * 3);
  if (Math.abs(L.lumaX - lumaBefore) > 0.3) placeGate();
  const xOf = (d) => L.lumaX + (d - me) * L.scale;
  L.boats.forEach((boat) => {
    const i = Number(boat.dataset.boat);
    const raw = i === 0 ? L.lumaX : xOf(L.shown[i]);
    const x = Math.max(L.boatW * 0.55, Math.min(L.W - L.boatW * 0.55, raw));
    boat.classList.toggle('pinned', x !== raw);
    boat.classList.toggle('ahead', raw > x);
    boat.style.transform = `translate3d(${(x - L.boatW / 2).toFixed(1)}px,0,0)`;
    boat.style.setProperty('--speed', Math.max(0, Math.min(1, 0.35 + L.vel[i] / 4)).toFixed(3));
  });
  // El río nunca se detiene: todos reman y el agua corre; corre más cuando el grupo acierta.
  const total = targets.reduce((a, b) => a + b, 0);
  L.flow += (reduced ? 0 : (60 + 4 * total + 40 * Math.max(0, L.vel[0]))) * seconds;
  L.marks.forEach((m) => {m.style.backgroundPositionX = (-L.flow).toFixed(1) + 'px'; m.style.backgroundSize = '90px 100%';});
  if (round.kind === 'meta') {
    const fx = xOf(round.target);
    L.finishEl.hidden = fx > L.W + 40;
    L.finishEl.style.transform = `translate3d(${fx.toFixed(1)}px,0,0)`;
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
    L.rank.setAttribute('aria-label', `Posición ${rank} de 4`);
  }
  L.streakEl.textContent = L.streak >= 3 ? `×${L.streak}` : '';
  L.streakEl.classList.toggle('on', L.streak >= 3);
}
