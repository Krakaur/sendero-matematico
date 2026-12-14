import {interpolarInterfaz} from './interfaz-html.js';
import {retoView as textoUI, retoViewHTML as rotulosUI} from './interfaz-es-juegos.js';
import {deliveryControlHTML} from './student-delivery.js';
// C27 · Pantalla del «Reto de la semana» en modalidad «solo» (docs/FICHA-SONDA-v1.md, secciones 3 a 11).
// Teclado numérico grande; al comparar se toca uno de los cuatro números. Reloj de dos minutos a la vista
// (por omisión) o 24 retos sin reloj. Tres retos de ensayo con corrección. Señal breve al responder y
// explicación de cada error al terminar. Marca personal: se compite con el resultado anterior de la misma
// serie. Sin pistas ni solución durante el reto; el botón Escuchar sí está permitido y se anota.
import {RETO_SECONDS, RETO_ITEMS_FREE, RETO_RATE_V1, retoConfig, retoSeriesKey, retoWeek} from './reto.js';
import {newRetoRun, retoCurrentItem, retoAnswerTrial, retoNextTrial, retoBeginTest, retoRespond, retoFinish, retoSnapshot, retoRecover, retoAddRecord, retoPrevious, retoImproved, retoErrors, retoWeekRecord, retoValidAnswer, retoPlacementState, RETO_MAX_DIGITS} from './reto-run.js';
import {RETO_PLACEMENT_CUT} from './reto.js';
import {basesPrompt, basesSpeech, basesExplanation, basesLabel, basesDrawingHTML} from './bases.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
export const RETO_LEVEL_NAMES = {1: 'hasta 10', 2: 'hasta 20', 3: 'hasta 50', 4: 'hasta 100'};
const FEEDBACK_NAMES = {signal: textoUI.senalBreveAlResponderYExplicacionAlTerminar, none: textoUI.sinSenalAlResponderExplicacionAlTerminar, full: textoUI.respuestaCorrectaDespuesDeCadaReto};
const SNAPSHOT_EVERY_MS = 4000;  // copia de seguridad durante la partida, sin guardar en cada toque
const TAP_GUARD_MS = 220;        // un toque doble no debe caer en el reto siguiente
const MARK_MS = 520;

let live = null;          // partida en curso (en memoria; una copia ligera va en state.retoLive)
let shownResult = null;   // id del registro cuyo resultado está en pantalla

export const retoActive = () => !!live && live.run.phase !== 'done';

// Preferencias de quien aplica (docente o familia) guardadas en el perfil. Valores por omisión de la ficha.
// Si el dispositivo está en un grupo y la docente fijó reloj y corrección, valen las del grupo (`group`).
// El nivel siempre es del dispositivo: lo decide la colocación o la persona adulta.
export function retoSettings(state) {
  const raw = state?.reto || {}, link = state?.classroom;
  const group = link?.enabled && link.role === 'student' && link.retoOptions ? link.retoOptions : null;
  return {level: [1, 2, 3, 4].includes(raw.level) ? raw.level : 1, ...retoConfig({clock: group ? group.clock : raw.clock, feedback: group ? group.feedback : raw.feedback, company: 'solo'}), group: !!group};
}

// Si la página se cerró a media partida, el reto queda anotado como abandonado con lo respondido.
export function retoRecoverPending(state) {
  if (!state?.retoLive || live) return null;
  const record = retoRecover(state.retoLive);
  if (record) state.retos = retoAddRecord(state.retos, record, state);
  delete state.retoLive;
  return record;
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
// En pantalla, un decimal basta para un niño; el dato guardado conserva dos.
const rate = (v) => (Number.isFinite(v) ? (Math.round(v * 10) / 10).toLocaleString('es-MX') : '—');
const fmtClock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
// En comparar se toca el número; en lo demás se escribe.
const verb = (q) => (q.kind === 'mayor' || q.kind === 'menor' ? 'Tocaste' : 'Escribiste');
const legacyTimed = (record) => record.config.clock && record.score.ritmo.id === RETO_RATE_V1;
const markLabel = (r) => (r.config.clock ? plural(r.score.correct, 'acierto', 'aciertos') : `${rate(r.score.ritmo.value)} aciertos por minuto`);

// Tarjeta de entrada en la pantalla de inicio.
export function retoEntryHTML(state) {
  const settings = retoSettings(state), week = retoWeek(), done = retoWeekRecord(state?.retos, week);
  const previous = retoPrevious(state?.retos, retoSeriesKey(settings.level, settings));
  const line = done ? interpolarInterfaz(textoUI.yaLoHicisteEstaSemanaElSiguienteLlegaEl, `${done.counted ? `: ${markLabel(done)}` : ''}`)
    : previous ? interpolarInterfaz(textoUI.laVezAnteriorLoSuperas, `${markLabel(previous)}`)
      : settings.clock ? textoUI.tienesDosMinutosAlTerminarVerasCuantasPreguntasAcertaste : textoUI.veinticuatroRetosATuRitmoCompitesContigo;
  return `<section class="reto-entry" aria-labelledby="reto-entry-title"><div class="reto-entry-badge" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="35" r="22" fill="#fff8e6" stroke="#7a4a12" stroke-width="4"/><path d="M32 35V22M32 35l9 6" stroke="#7a4a12" stroke-width="4" stroke-linecap="round"/><rect x="26" y="5" width="12" height="7" rx="2" fill="#7a4a12"/></svg></div><div class="reto-entry-copy"><span class="eyebrow">${rotulosUI.cadaSemana}</span><h2 id="reto-entry-title">${rotulosUI.retoDeLaSemana}</h2><p>${esc(line)}</p></div><a class="reto-entry-go" href="#reto">${done ? rotulosUI.verMiReto : rotulosUI.alReto} <span aria-hidden="true">↗</span></a></section>`;
}

// Ruta #reto: preparación, o el resultado que se acaba de obtener.
export function retoHTML(state) {
  const record = shownResult && (state.retos || []).find((r) => r.id === shownResult);
  if (record) return resultsHTML(record, state);
  return setupHTML(state);
}

function setupHTML(state) {
  const s = retoSettings(state), week = retoWeek(), done = retoWeekRecord(state.retos, week);
  const previous = retoPrevious(state.retos, retoSeriesKey(s.level, s));
  const radios = (name, options, current) => options.map(([value, label]) => `<label class="reto-option"><input type="radio" name="${name}" value="${value}" ${String(current) === String(value) ? 'checked' : ''}><span>${esc(label)}</span></label>`).join('');
  return `<section class="reto-screen reto-setup" aria-labelledby="reto-title">
  <div class="reto-setup-card">
    <span class="reto-kicker">${interpolarInterfaz(rotulosUI.retoDeLaSemanaSemana, `${week}`)}</span>
    <h1 id="reto-title">${s.clock ? rotulosUI.cuantasPreguntasPuedesResponderEnDosMinutos : rotulosUI.veinticuatroRetosATuRitmo}</h1>
    <p class="reto-lead">${rotulosUI.contarQueNumeroSigueCualEsMayorComo}</p>
    <div class="reto-mark-line">${previous ? `<span>${rotulosUI.laVezAnterior}</span><strong>${esc(markLabel(previous))}</strong><small>${rotulosUI.hoyCompitesContraEseResultado}</small>` : `<span>${rotulosUI.tuPrimerRetoConEstasOpciones}</span><strong>${rotulosUI.esteSeraTuPrimerIntento}</strong><small>${rotulosUI.alTerminarVerasSiCuentaComoTuMarca}</small>`}</div>
    ${done ? `<p class="reto-week-done" role="note">${rotulosUI.yaHicisteElRetoDeEstaSemanaSi}</p>` : ''}
    <p class="reto-steps">${rotulosUI.primeroTresDePracticaQueNoCuentan}</p>
    <button type="button" class="reto-go" id="reto-start">${done ? rotulosUI.jugarOtraVez : rotulosUI.empezar}</button>
    <a class="reto-quiet" href="#explorar">${rotulosUI.volver}</a>
    <details class="reto-adult">
      <summary>${rotulosUI.paraLaDocenteOLaFamilia}</summary>
      <form id="reto-settings">
        <fieldset><legend>${rotulosUI.nivelDelReto}</legend>${radios('level', [1, 2, 3, 4].map((n) => [n, `Nivel ${n}: ${RETO_LEVEL_NAMES[n]}`]), s.level)}</fieldset>
        ${s.group ? `<p class="reto-group-note" role="note">${rotulosUI.tuDocenteEligioElRelojYLaCorreccion}</p>` : ''}
        <fieldset ${s.group ? 'disabled' : ''}><legend>${rotulosUI.reloj}</legend>${radios('clock', [['true', 'Dos minutos, con el tiempo a la vista'], ['false', `Sin reloj: ${RETO_ITEMS_FREE} retos`]], s.clock)}</fieldset>
        <fieldset ${s.group ? 'disabled' : ''}><legend>${rotulosUI.correccion}</legend>${radios('feedback', Object.entries(FEEDBACK_NAMES), s.feedback)}</fieldset>
      </form>
      ${placementHTML(state)}
      <p class="micro">${rotulosUI.elRetoEmpiezaEnElNivel1Con}</p>
    </details>
  </div>
</section>`;
}

// Colocación (ficha, sección 13): opcional. Forma de 24 retos sin reloj desde el nivel 1; con 20 aciertos o
// más se pasa al siguiente. El nivel encontrado queda elegido; la persona adulta puede cambiarlo.
function placementHTML(state) {
  const p = retoPlacementState(state.retos);
  const detail = Object.entries(p.correct).map(([level, n]) => `nivel ${level}: ${n} de ${RETO_ITEMS_FREE}`).join(' · ');
  const status = p.decided ? `Nivel encontrado: <strong>nivel ${p.level}</strong> (${detail}).`
    : p.started ? interpolarInterfaz(textoUI.estaEnElNivel, `${p.level}`, `${detail}`) : interpolarInterfaz(textoUI.retosSinRelojPorNivelEmpezandoEnElNivel, `${RETO_ITEMS_FREE}`, `${RETO_PLACEMENT_CUT}`);
  return `<fieldset class="reto-placement"><legend>${rotulosUI.buscarElNivelOpcional}</legend><p>${status}</p>${p.decided ? '' : `<button type="button" class="reto-secondary" id="reto-placement-start">${p.started ? `Seguir con el nivel ${p.level}` : rotulosUI.empezarLaPruebaDeNivel}</button>`}</fieldset>`;
}

function placementResultsHTML(record, history) {
  const p = retoPlacementState(history), sc = record.score, errors = retoErrors(record);
  const done = record.status === 'completa', passed = done && sc.correct >= RETO_PLACEMENT_CUT && record.level < 4;
  const title = !done ? 'Prueba sin terminar' : p.decided ? textoUI.yaTienesTuNivel : textoUI.muyBienHayMas;
  const note = !done ? textoUI.faltaronRespuestasAsiQueEstaPruebaNoCuentaPuedes
    : p.decided ? interpolarInterfaz(textoUI.tuRetoDeLaSemanaSeraConNumeros, `${RETO_LEVEL_NAMES[p.level]}`)
      : interpolarInterfaz(textoUI.acertasteAhoraSiguenLosNumeros, `${sc.correct}`, `${RETO_LEVEL_NAMES[p.level]}`);
  const review = errors.map((r) => { const q = {...r, level: record.level}; return `<li><strong>${esc(basesLabel(q))}</strong><span>${verb(r)} ${r.written} · Es <b>${r.answer}</b></span><p>${esc(basesExplanation(q))}</p></li>`; }).join('');
  return `<section class="reto-screen reto-results" aria-labelledby="reto-results-title">
  <div class="reto-results-card">
    <span class="reto-kicker">Prueba de nivel · nivel ${record.level}</span>
    ${done ? `<div class="reto-medals">${medal('finish')}</div>` : ''}
    <h1 id="reto-results-title" tabindex="-1">${title}</h1>
    <div class="reto-stats reto-stats-two">
      <div><strong>${sc.correct}</strong><span>${rotulosUI.aciertos}</span><small>de ${sc.answered} ${sc.answered === 1 ? 'respondido' : 'respondidos'}</small></div>
      <div><strong>${sc.precision.value === null ? '—' : Math.round(sc.precision.value * 100) + '%'}</strong><span>${rotulosUI.precision}</span><small>${rotulosUI.bienALaPrimera}</small></div>
    </div>
    <p class="reto-compare">${esc(note)}</p>
    ${errors.length ? `<section class="reto-review" aria-labelledby="reto-review-title"><h2 id="reto-review-title">${rotulosUI.paraAprenderDeCadaError}</h2><ol>${review}</ol></section>` : ''}
    <div class="reto-actions">${passed && !p.decided ? `<button type="button" class="reto-go" id="reto-placement-next">Seguir con el nivel ${p.level}</button><a class="reto-quiet" href="#explorar">${rotulosUI.seguirOtroDia}</a>` : `<a class="reto-go" href="#reto" id="reto-back-setup">${p.decided ? rotulosUI.irAlRetoDeLaSemana : rotulosUI.volver}</a><a class="reto-quiet" href="#explorar">${rotulosUI.volverAlInicio}</a>`}</div>
  </div>
</section>`;
}

function medal(kind) {
  const art = kind === 'improve'
    ? '<path d="M32 13l5.6 11.4 12.6 1.8-9.1 8.9 2.1 12.5L32 41.7l-11.2 5.9 2.1-12.5-9.1-8.9 12.6-1.8z" fill="#fff4c2"/>'
    : '<path d="M22 33l7 7 14-15" fill="none" stroke="#fff4c2" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>';
  return `<div class="reto-medal reto-medal-${kind}"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 2h10l4 14H24zM34 2h10l-4 14H30z" fill="${kind === 'improve' ? '#2e7d6b' : '#b5532f'}"/><circle cx="32" cy="36" r="24" fill="${kind === 'improve' ? '#c8901c' : '#2f7d5b'}" stroke="#fff" stroke-width="3"/>${art}</svg><span>${kind === 'improve' ? rotulosUI.superasteTuMarca : rotulosUI.terminaste}</span></div>`;
}

function resultsHTML(record, state) {
  const history = state.retos || [];
  if (record.purpose === 'colocacion') return placementResultsHTML(record, history);
  const previous = retoPrevious(history, record.seriesKey, record.id), improved = retoImproved(record, previous);
  const errors = retoErrors(record), sc = record.score;
  const title = record.status === 'completa' ? (improved ? textoUI.loSuperaste : textoUI.retoCumplido) : record.status === 'abandonada' ? textoUI.retoSinTerminar : textoUI.retoGuardado;
  const note = record.status === 'interrumpida' ? textoUI.huboVariasPausasAsiQueEsteRetoNoEntra
    : record.status === 'incompleta' ? (record.config.clock ? textoUI.noHuboRespuestasIntentaloOtraVezCuandoQuieras : textoUI.respondisteMenosDe20AsiQueEsteRetoNo)
      : record.repeated ? textoUI.yaHabiasHechoElRetoDeEstaSemanaEste
        : previous ? (improved ? interpolarInterfaz(textoUI.laVezAnteriorHoyHicisteMas, `${markLabel(previous)}`) : interpolarInterfaz(textoUI.laVezAnteriorSiguePracticandoLaProximaSemanaPuedes, `${markLabel(previous)}`))
          : textoUI.esteEsTuPrimerResultadoConEstasOpcionesLa;
  const review = errors.map((r) => {
    const q = {...r, level: record.level};
    return `<li><strong>${esc(basesLabel(q))}</strong><span>${verb(r)} ${r.written} · Es <b>${r.answer}</b></span><p>${esc(basesExplanation(q))}</p></li>`;
  }).join('');
  return `<section class="reto-screen reto-results" aria-labelledby="reto-results-title">
  <div class="reto-results-card">
    <span class="reto-kicker">${interpolarInterfaz(rotulosUI.semanaNivel, `${record.week}`, `${record.level}`)}</span>
    ${record.status === 'completa' ? `<div class="reto-medals">${medal('finish')}${improved ? medal('improve') : ''}</div>` : ''}
    <h1 id="reto-results-title" tabindex="-1">${title}</h1>
    <div class="reto-stats">
      <div><strong>${sc.correct}</strong><span>${rotulosUI.aciertos}</span><small>de ${sc.answered} ${sc.answered === 1 ? 'respondido' : 'respondidos'}</small></div>
      <div><strong>${rate(sc.ritmo.value)}</strong><span>${rotulosUI.aciertosPorMinuto}</span><small>${legacyTimed(record) ? rotulosUI.segunElTiempoTranscurridoEnEstaPartidaCalculo : record.config.clock ? rotulosUI.enLosDosMinutos : rotulosUI.contandoElTiempoDeResponder}</small></div>
      <div><strong>${sc.precision.value === null ? '—' : Math.round(sc.precision.value * 100) + '%'}</strong><span>${rotulosUI.precision}</span><small>${rotulosUI.bienALaPrimera}</small></div>
    </div>
    <p class="reto-compare">${esc(note)}</p>
    ${errors.length ? `<section class="reto-review" aria-labelledby="reto-review-title"><h2 id="reto-review-title">${rotulosUI.paraAprenderDeCadaError}</h2><ol>${review}</ol></section>` : sc.answered ? `<p class="reto-perfect">${rotulosUI.todasTusRespuestasFueronCorrectas}</p>` : ''}
    ${deliveryControlHTML(state,'retos',record)}
    <div class="reto-actions"><a class="reto-go" href="#explorar">${rotulosUI.volverAlInicio}</a><a class="reto-quiet" href="#progreso">${rotulosUI.verMisRetos}</a></div>
  </div>
</section>`;
}

// Historial breve para «Mi progreso». La gráfica por serie llega con el panel docente.
export function retoHistoryHTML(state) {
  const list = (state?.retos || []).slice(-8).reverse();
  if (!list.length) return '';
  const status = {completa: 'completo', interrumpida: 'con pausas', incompleta: 'incompleto', abandonada: 'sin terminar'};
  return `<section class="panel reto-history"><h2>${rotulosUI.retoDeLaSemana}</h2><p>${rotulosUI.tusUltimosRetosSoloSeComparanLosQue}</p>${list.map((r) => `<div class="session-row"><div><strong>${r.purpose === 'colocacion' ? rotulosUI.pruebaDeNivel : interpolarInterfaz(rotulosUI.semana, `${r.week}`)} · nivel ${r.level} · ${legacyTimed(r) ? rotulosUI.conRelojYTiempoTranscurridoCalculoAnterior : r.config.clock ? rotulosUI.dosMinutos : rotulosUI.sinReloj}</strong><p>${interpolarInterfaz(rotulosUI.aciertosPorMinutoPrecision, `${esc(new Date(r.finishedAt).toLocaleDateString('es-MX'))}`, `${plural(r.score.correct, 'acierto', 'aciertos')}`, `${rate(r.score.ritmo.value)}`, `${r.score.precision.value === null ? '—' : Math.round(r.score.precision.value * 100) + '%'}`)}</p></div><span class="pill">${r.purpose === 'colocacion' ? rotulosUI.pruebaDeNivelEnFrase : r.repeated && r.status === 'completa' ? rotulosUI.repeticion : status[r.status] || r.status}</span>${deliveryControlHTML(state, 'retos', r)}</div>`).join('')}<button class="secondary" id="export-use">${rotulosUI.exportarRetosYUsoJson}</button><p class="micro">${rotulosUI.elArchivoLlevaTusRetosDeLaSemana}</p></section>`;
}

// ── Partida ──────────────────────────────────────────────────────────────────────────────────────────
export function bindReto(root, ctx) {
  // ctx: {getState, save, sound(event), narrate(text, onEnd) → bool, reducedMotion(), version, announce, rerender}
  const screen = root.querySelector('.reto-screen');
  if (!screen) return;
  if (screen.classList.contains('reto-results')) {
    bindResults(root, ctx);
    return;
  }
  const form = root.querySelector('#reto-settings');
  form?.addEventListener('change', (e) => {
    const state = ctx.getState(), data = new FormData(form), changed = e.target;
    // Con las opciones fijadas por la docente, reloj y corrección están deshabilitados y no llegan en el
    // formulario: se conservan las que el dispositivo tenía, por si después sale del grupo.
    const old = state.reto || {};
    state.reto = {level: Number(data.get('level')), clock: data.has('clock') ? data.get('clock') === 'true' : old.clock, feedback: data.has('feedback') ? String(data.get('feedback')) : old.feedback};
    ctx.save();
    ctx.rerender();
    // Tras redibujar, las opciones siguen abiertas y el foco vuelve a la que se eligió.
    root.querySelector('.reto-adult')?.setAttribute('open', '');
    root.querySelector(`#reto-settings input[name="${changed.name}"][value="${changed.value}"]`)?.focus({preventScroll: true});
  });
  root.querySelector('#reto-start')?.addEventListener('click', () => start(root, ctx));
  root.querySelector('#reto-placement-start')?.addEventListener('click', () => start(root, ctx, {placement: true}));
}

function bindResults(root, ctx) {
  root.querySelector('#reto-results-title')?.focus({preventScroll: true});
  // Al seguir con el nivel siguiente en la misma sentada no se repite el ensayo.
  root.querySelector('#reto-placement-next')?.addEventListener('click', () => start(root, ctx, {placement: true, skipTrial: true}));
  root.querySelector('#reto-back-setup')?.addEventListener('click', (e) => { e.preventDefault(); shownResult = null; ctx.rerender(); });
}

function playHTML(run) {
  return `<section class="reto-screen reto-play" aria-label="${rotulosUI.retoDeLaSemanaEnCurso}">
  <div class="reto-top">
    <button type="button" class="reto-exit" id="reto-exit" aria-label="${rotulosUI.salirDelReto}">✕</button>
    <div class="reto-phase" id="reto-phase"></div>
    ${run.config.clock ? `<div class="reto-clock" id="reto-clock" role="timer" aria-label="${rotulosUI.tiempoRestante}"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" class="reto-clock-track"/><circle cx="22" cy="22" r="19" class="reto-clock-fill" id="reto-clock-fill" pathLength="100"/></svg><strong id="reto-clock-text">${fmtClock(RETO_SECONDS * 1000)}</strong></div>` : '<div class="reto-clock-space" aria-hidden="true"></div>'}
  </div>
  <div class="reto-body" id="reto-body"></div>
  <p class="sr-only" id="reto-say" aria-live="assertive"></p>
</section>`;
}

function now() { return performance.now(); }
const meter = () => ({acc: 0, since: null});
const read = (m) => m.acc + (m.since === null ? 0 : now() - m.since);
const run_ = (m) => { if (m.since === null) m.since = now(); };
const stop = (m) => { if (m.since !== null) { m.acc += now() - m.since; m.since = null; } };

function start(root, ctx, {placement = false, skipTrial = false} = {}) {
  disposeReto(false);
  const state = ctx.getState(), s = retoSettings(state);
  const level = placement ? retoPlacementState(state.retos).level : s.level;
  const run = newRetoRun({level, week: retoWeek(), config: s, version: ctx.version, profile: ctx.profile?.() ?? null, history: state.retos, placement, skipTrial});
  ctx.usage?.begin('reto', {trail: 'bases', mode: placement ? 'colocacion' : 'solo', level, ref: run.id});
  shownResult = null;
  root.innerHTML = playHTML(run);
  document.body.classList.add('reto-running');
  live = {
    run, ctx, root, profileId: ctx.profile?.() ?? null, clock: meter(), item: meter(), itemInterrupted: false, itemListened: false,
    typed: '', lockedUntil: 0, busy: false, paused: false, lastSnapshot: 0, timer: null, markTimer: null, advanceTimer: null,
    body: root.querySelector('#reto-body'), say: root.querySelector('#reto-say'), phaseEl: root.querySelector('#reto-phase'),
  };
  live.onKey = onKey;
  live.onVisibility = onVisibility;
  document.addEventListener('keydown', live.onKey);
  document.addEventListener('visibilitychange', live.onVisibility);
  root.querySelector('#reto-exit').addEventListener('click', () => {
    if (!confirm(textoUI.salirDelRetoSeGuardaraComoNoTerminado)) return;
    abandon();
    location.hash = '#explorar';
  });
  snapshot(true);
  if (run.phase === 'ready') showReady(); else showItem();
}

// Si se cambió de perfil durante la partida, nada se anota: el reto pertenece a quien lo empezó.
const sameProfile = () => !live.ctx.profile || live.ctx.profile() === live.profileId;

function snapshot(force = false) {
  if (!live || !sameProfile()) return;
  const t = now();
  if (!force && t - live.lastSnapshot < SNAPSHOT_EVERY_MS) return;
  live.lastSnapshot = t;
  live.ctx.getState().retoLive = retoSnapshot(live.run, read(live.clock));
  live.ctx.save();
}

function phaseText() {
  const {run} = live;
  if (run.phase === 'trial') return interpolarInterfaz(textoUI.practicaDe, `${run.trialIndex + 1}`, `${run.trial.length}`);
  if (run.phase === 'ready') return run.trial.length ? textoUI.practicaTerminada : `Prueba de nivel · nivel ${run.level}`;
  return run.config.clock ? textoUI.retoDeLaSemana : interpolarInterfaz(textoUI.retoDe, `${run.purpose === 'colocacion' ? 'Prueba de nivel · ' : ''}`, `${run.index + 1}`, `${run.items.length}`);
}

function questionHTML(q) {
  const choice = q.kind === 'mayor' || q.kind === 'menor';
  const answer = choice
    ? `<div class="reto-options" role="group" aria-label="${rotulosUI.tocaElNumero}">${q.options.map((n) => `<button type="button" class="reto-pick" data-pick="${n}">${n}</button>`).join('')}</div>`
    : `<div class="reto-entry-box"><output class="reto-display" id="reto-display" aria-live="off" aria-label="${rotulosUI.tuRespuesta}">?</output></div><div class="reto-keypad" role="group" aria-label="${rotulosUI.tecladoDeNumeros}">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-key="${n}">${n}</button>`).join('')}<button type="button" data-key="back" class="reto-key-back" aria-label="${rotulosUI.borrar}">⌫</button><button type="button" data-key="0">0</button><button type="button" data-key="ok" class="reto-key-ok" aria-label="${rotulosUI.listo}" disabled>✓</button></div>`;
  return `<div class="reto-card" id="reto-card"><div class="reto-question"><h1 class="reto-prompt" tabindex="-1">${esc(basesPrompt(q))}</h1><button type="button" class="reto-listen" id="reto-listen" aria-label="${rotulosUI.escucharElReto}">🔊<span> ${rotulosUI.escuchar}</span></button></div>${basesDrawingHTML(q)}<div class="reto-signal" id="reto-signal" aria-hidden="true"></div></div><div class="reto-answer ${choice ? 'reto-answer-pick' : 'reto-answer-write'}">${answer}</div>`;
}

function showItem() {
  if (!live) return;
  const q = retoCurrentItem(live.run);
  if (!q) return;
  clearTimeout(live.commitTimer);
  live.typed = '';
  live.itemInterrupted = false;
  live.itemListened = false;
  live.item = meter();
  live.busy = false;
  live.continueAction = null;
  live.phaseEl.textContent = phaseText();
  live.body.innerHTML = questionHTML(q);
  live.lockedUntil = now() + TAP_GUARD_MS;
  bindItem(q);
  if (!live.paused) run_(live.item);
  live.say.textContent = basesSpeech(q);
}

function bindItem(q) {
  const body = live.body;
  // Tocar una tecla en pantalla no se lleva el foco: así Enter en un teclado físico siempre envía la
  // respuesta, en lugar de repetir la última tecla tocada.
  body.querySelectorAll('[data-key], [data-pick]').forEach((b) => b.addEventListener('mousedown', (e) => e.preventDefault()));
  body.querySelectorAll('[data-key]').forEach((b) => b.addEventListener('click', (e) => {
    press(b.dataset.key);
  }));
  body.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', (e) => {
    if (e.detail > 0 && now() < live.lockedUntil) return; // toque o clic recién mostrado el reto
    submit(Number(b.dataset.pick));
  }));
  body.querySelector('#reto-listen')?.addEventListener('click', () => {
    live.itemListened = true;
    if (!live.ctx.narrate(basesSpeech(q))) {
      live.say.textContent = textoUI.esteDispositivoNoTieneUnaVozEnEspanol;
      const signal = body.querySelector('#reto-signal');
      if (signal) { signal.className = 'reto-signal reto-signal-note'; signal.textContent = textoUI.sinVozEnEspanolPideQueTeLo; }
    }
  });
}

function press(key) {
  if (!live || live.busy || live.paused) return;
  const q = retoCurrentItem(live.run);
  if (!q || q.kind === 'mayor' || q.kind === 'menor') return;
  if (key === 'ok') { if (live.typed) submit(Number(live.typed)); return; }
  if (key === 'back') live.typed = live.typed.slice(0, -1);
  else if (/^\d$/.test(key) && live.typed.length < RETO_MAX_DIGITS) live.typed = live.typed === '0' ? key : live.typed + key;
  const display = live.body.querySelector('#reto-display');
  if (display) { display.textContent = live.typed || '?'; display.classList.toggle('empty', !live.typed); }
  const ok = live.body.querySelector('[data-key="ok"]');
  if (ok) ok.disabled = !live.typed;
}

function flash(kind, text) {
  const signal = live.body.querySelector('#reto-signal');
  if (!signal) return;
  signal.className = `reto-signal reto-signal-${kind}`;
  signal.textContent = text;
  clearTimeout(live.markTimer);
  // La marca se queda sobre el reto siguiente un instante: no detiene el ritmo.
  live.markTimer = setTimeout(() => { const el = live?.body.querySelector('#reto-signal'); if (el && el.classList.contains(`reto-signal-${kind}`)) el.className = 'reto-signal'; }, MARK_MS);
}

function carryMark(kind, text) {
  // El reto siguiente ya está en pantalla: la marca del anterior aparece encima, sin bloquearlo.
  const signal = live.body.querySelector('#reto-signal');
  if (!signal) return;
  signal.className = `reto-signal reto-signal-${kind} reto-signal-carry${live.ctx.reducedMotion() ? ' still' : ''}`;
  signal.textContent = text;
  clearTimeout(live.markTimer);
  live.markTimer = setTimeout(() => { const el = live?.body.querySelector('#reto-signal'); if (el) el.className = 'reto-signal'; }, MARK_MS);
}

function submit(value) {
  if (!live || live.busy || live.paused) return;
  const {run, ctx} = live, q = retoCurrentItem(run);
  if (!retoValidAnswer(q, value)) return;
  if (run.phase === 'trial') {
    const result = retoAnswerTrial(run, value);
    if (!result) return;
    live.busy = true;
    stop(live.item);
    if (result.correct) {
      ctx.sound('correct');
      flash('ok', '✓');
      live.say.textContent = textoUI.bien;
      live.advanceTimer = setTimeout(afterTrial, 700);
    } else {
      ctx.sound('error');
      correction(q, value, false, afterTrial);
    }
    return;
  }
  if (run.phase !== 'test') return;
  stop(live.item);
  const ms = read(live.item);
  const result = retoRespond(run, value, {ms, interrupted: live.itemInterrupted, listened: live.itemListened});
  if (!result) { run_(live.item); return; }
  snapshot();
  const feedback = run.config.feedback;
  if (feedback === 'full') {
    live.busy = true;
    stop(live.clock); // el tiempo de leer la corrección no cuenta para el ritmo
    ctx.sound(result.correct ? 'correct' : 'error');
    correction(q, value, result.correct, () => {
      if (!live) return;
      if (result.finished) return finish();
      run_(live.clock);
      showItem();
    });
    return;
  }
  if (result.finished) { ctx.sound(feedback === 'none' ? 'countdown' : result.correct ? 'correct' : 'error'); return finish(); }
  showItem();
  if (feedback === 'none') { ctx.sound('countdown'); carryMark('neutral', 'Anotado'); }
  else { ctx.sound(result.correct ? 'correct' : 'error'); carryMark(result.correct ? 'ok' : 'no', result.correct ? '✓' : '✗'); }
}

// Corrección completa: en el ensayo siempre; en el reto, sólo si quien aplica la eligió.
function correction(q, value, correct, done) {
  const card = live.body.querySelector('#reto-card'), answer = live.body.querySelector('.reto-answer');
  answer.innerHTML = `<div class="reto-correction ${correct ? 'good' : 'fix'}" role="status"><strong>${correct ? rotulosUI.correcto : `Es ${q.answer}`}</strong><p>${correct ? '' : `${verb(q)} ${value}. `}${esc(basesExplanation(q))}</p><button type="button" class="reto-go" id="reto-continue">${rotulosUI.seguir}</button></div>`;
  card.classList.add('reto-card-solved');
  live.say.textContent = `${correct ? 'Correcto.' : `Es ${q.answer}.`} ${basesExplanation(q)}`;
  const button = answer.querySelector('#reto-continue');
  const go = () => { if (!live) return; button.disabled = true; done(); };
  button.addEventListener('click', go);
  live.continueAction = go;
  setTimeout(() => button.isConnected && button.focus({preventScroll: true}), 60);
}

function afterTrial() {
  if (!live) return;
  live.continueAction = null;
  retoNextTrial(live.run);
  if (live.run.phase === 'ready') return showReady();
  showItem();
}

function showReady() {
  const {run} = live;
  live.busy = false;
  live.phaseEl.textContent = phaseText();
  const good = run.trialResults.filter((r) => r.correct).length, placing = run.purpose === 'colocacion';
  live.body.innerHTML = `<div class="reto-ready"><span class="reto-kicker">${!run.trial.length ? interpolarInterfaz(rotulosUI.numeros, `${RETO_LEVEL_NAMES[run.level]}`) : good === run.trial.length ? rotulosUI.muyBien : rotulosUI.yaConocesElReto}</span><h1 tabindex="-1">${placing ? (run.trial.length ? rotulosUI.ahoraVaLaPruebaDeNivel : rotulosUI.sigueLaPruebaDeNivel) : rotulosUI.ahoraVaElRetoDeVerdad}</h1><p>${run.config.clock ? rotulosUI.tienesDosMinutosRespondeTodosLosQuePuedas : interpolarInterfaz(rotulosUI.sonRetosTomateTuTiempo, `${run.items.length}`)}</p><p class="reto-ready-small">${run.config.feedback === 'signal' ? rotulosUI.unSonidoYUnaMarcaTeDiranSi : run.config.feedback === 'none' ? rotulosUI.alTerminarVerasTusAciertosYCadaError : rotulosUI.despuesDeCadaRetoVerasLaRespuestaCorrecta}${run.repeated ? rotulosUI.esteYaLoHicisteEstaSemanaEsDePractica : ''}</p><button type="button" class="reto-go" id="reto-begin">${rotulosUI.empezar}</button></div>`;
  live.say.textContent = placing ? textoUI.ahoraVaLaPruebaDeNivelFrase : textoUI.practicaTerminadaAhoraVaElRetoDeVerdad;
  const begin = live.body.querySelector('#reto-begin');
  begin.addEventListener('click', () => {
    if (!live || !retoBeginTest(live.run)) return;
    live.ctx.sound('start');
    run_(live.clock);
    if (live.run.config.clock) live.timer = setInterval(tick, 200);
    snapshot(true);
    showItem();
  });
  live.continueAction = () => begin.click();
  setTimeout(() => begin.isConnected && begin.focus({preventScroll: true}), 60);
}

function tick() {
  if (!live || live.run.phase !== 'test') return;
  const left = RETO_SECONDS * 1000 - read(live.clock);
  const text = live.root.querySelector('#reto-clock-text'), fill = live.root.querySelector('#reto-clock-fill');
  if (text) text.textContent = fmtClock(left);
  if (fill) fill.style.strokeDashoffset = String(100 - Math.max(0, left) / (RETO_SECONDS * 10));
  live.root.querySelector('#reto-clock')?.classList.toggle('ending', left <= 10000);
  if (left <= 0) finish();
}

function onKey(e) {
  if (!live || e.altKey || e.ctrlKey || e.metaKey) return;
  const onKeypad = e.target instanceof Element && e.target.closest('.reto-keypad');
  const onControl = !onKeypad && e.target instanceof Element && e.target.closest('button, a, input, summary, select, textarea');
  if (e.key === 'Escape') { live.root.querySelector('#reto-exit')?.click(); return; }
  if (live.paused) return;
  if (e.key === 'Enter' && live.continueAction && !onControl) { e.preventDefault(); live.continueAction(); return; }
  const q = retoCurrentItem(live.run);
  if (!q || live.busy || !['trial', 'test'].includes(live.run.phase)) return;
  const choice = q.kind === 'mayor' || q.kind === 'menor';
  if (/^\d$/.test(e.key)) {
    e.preventDefault();
    if (!choice) return press(e.key);
    // Al comparar también se puede escribir el número; se elige en cuanto ya no puede ser otro.
    clearTimeout(live.commitTimer);
    live.typed = (live.typed + e.key).slice(0, RETO_MAX_DIGITS);
    const typed = live.typed, n = Number(typed), open = q.options;
    const longer = open.some((o) => String(o).length > typed.length && String(o).startsWith(typed));
    if (open.includes(n) && !longer) { live.typed = ''; submit(n); }
    // «1» frente a «10»: se espera un instante por otra cifra y, si no llega, se elige el 1.
    else if (open.includes(n)) live.commitTimer = setTimeout(() => { if (live && live.typed === typed) { live.typed = ''; submit(n); } }, 450);
    else if (!longer) live.typed = '';
    return;
  }
  if (e.key === 'Backspace' && !choice) { e.preventDefault(); press('back'); return; }
  if (e.key === 'Enter' && !onControl && !choice) { e.preventDefault(); press('ok'); }
}

function onVisibility() {
  if (!live || live.run.phase === 'done') return;
  if (document.hidden) {
    // Pantalla oculta: el reloj se detiene y el reto que estaba a la vista queda marcado como interrumpido.
    stop(live.clock); stop(live.item);
    if (live.run.phase === 'test') live.itemInterrupted = true;
    globalThis.speechSynthesis?.cancel();
    if (!live.paused) pause();
    snapshot(true);
  }
}

function pause() {
  live.paused = true;
  const overlay = document.createElement('div');
  overlay.className = 'reto-pause';
  overlay.innerHTML = `<div><h2 tabindex="-1">${rotulosUI.retoEnPausa}</h2><p>${rotulosUI.elTiempoSeDetuvoSigueCuandoEstesListo}</p><button type="button" class="reto-go" id="reto-resume">${rotulosUI.seguir}</button></div>`;
  live.root.querySelector('.reto-play').append(overlay);
  overlay.querySelector('#reto-resume').addEventListener('click', () => {
    if (!live) return;
    overlay.remove();
    live.paused = false;
    if (live.run.phase === 'test' && !live.busy) run_(live.clock);
    if (['trial', 'test'].includes(live.run.phase) && !live.busy) run_(live.item);
  });
}

function finish() {
  if (!live || live.run.phase === 'done') return;
  const {run, ctx} = live;
  stop(live.clock); stop(live.item);
  clearInterval(live.timer);
  const record = retoFinish(run, {elapsedMs: read(live.clock)});
  run.phase = 'done';
  const state = ctx.getState();
  if (sameProfile()) {
    state.retos = retoAddRecord(state.retos, record, state);
    delete state.retoLive;
    if (record.purpose === 'colocacion') {
      // El nivel encontrado queda elegido para el reto de la semana.
      const placed = retoPlacementState(state.retos);
      if (placed.decided) state.reto = {...(state.reto || {}), level: placed.level};
    }
    ctx.usage?.close(run.id, 'terminada', {answered: record.responses.length, attempts: record.responses.length, correct: record.score.correct, activeMs: usedMs(record)});
    ctx.save();
    ctx.sync?.();
  }
  ctx.sound('finish');
  shownResult = record.id;
  teardown();
  live.root.innerHTML = resultsHTML(record, state);
  document.body.classList.remove('reto-running');
  bindResults(live.root, ctx);
  window.scrollTo(0, 0);
  ctx.announce?.(interpolarInterfaz(textoUI.retoTerminado, `${plural(record.score.correct, 'acierto', 'aciertos')}`));
  live = null;
}

function abandon() {
  if (!live || live.run.phase === 'done') return;
  const {run, ctx} = live;
  stop(live.clock);
  const record = retoFinish(run, {elapsedMs: read(live.clock), abandoned: true});
  run.phase = 'done';
  if (!sameProfile()) return;
  const state = ctx.getState();
  state.retos = retoAddRecord(state.retos, record, state);
  delete state.retoLive;
  ctx.usage?.close(run.id, 'abandonada', {answered: record.responses.length, attempts: record.responses.length, correct: record.score.correct, activeMs: usedMs(record)});
  ctx.save();
}

// Tiempo de respuesta de un reto: el reloj usado o, sin reloj, la suma de los tiempos de cada respuesta.
const usedMs = (record) => record.clockMs ?? record.responses.reduce((sum, r) => sum + (r.ms || 0), 0);

function teardown() {
  if (!live) return;
  clearInterval(live.timer); clearTimeout(live.markTimer); clearTimeout(live.advanceTimer); clearTimeout(live.commitTimer);
  document.removeEventListener('keydown', live.onKey);
  document.removeEventListener('visibilitychange', live.onVisibility);
  globalThis.speechSynthesis?.cancel();
}

// Al salir de la ruta: una partida en curso se anota como abandonada; el resultado mostrado se olvida.
export function disposeReto(leaving = true) {
  if (live) { abandon(); teardown(); live = null; }
  if (leaving) shownResult = null;
  document.body.classList.remove('reto-running');
}

