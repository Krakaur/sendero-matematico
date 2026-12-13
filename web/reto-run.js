import {trimUseHistory} from './use-outbox.js';
// C27 · Partida del «Reto de la semana» en modalidad «solo» (docs/FICHA-SONDA-v1.md).
// Funciones puras: no tocan la pantalla ni miden el tiempo. La vista mide y les pasa los milisegundos;
// aquí se decide qué se anota, qué cuenta para la marca personal y qué no se compara.
import {RETO_MATRIX, RETO_SECONDS, RETO_RATE_V1, RETO_FIXED_RATE, RETO_SKILLS, retoConfig, retoItems, retoTrial, retoSeriesKey, retoScore, retoPlacement} from './reto.js';

export const RETO_RECORD_SCHEMA = 'sendero.reto-registro.v1';
export const RETO_MAX_RECORDS = 120;      // unos dos años de retos semanales, con repeticiones
export const RETO_ITEM_LIMIT_MS = 60000;  // más de 60 s en un reto: queda marcado como interrumpido
export const RETO_MAX_DIGITS = 3;         // las respuestas llegan a 100
export const RETO_TRIAL_ITEMS = 3;

const iso = (d) => (d instanceof Date ? d : new Date(d)).toISOString();
const id = () => globalThis.crypto?.randomUUID?.() || `reto-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const isList = (x) => Array.isArray(x);

// Un reto por semana y por participante: el segundo de la misma semana es repetición (ficha, sección 10).
// Los abandonados no ocupan la semana.
export function retoWeekRecord(history, week) {
  return (isList(history) ? history : []).find((r) => r?.week === week && r.status !== 'abandonada' && (r.purpose ?? 'semanal') === 'semanal') || null;
}

export const RETO_PURPOSES = ['semanal', 'colocacion'];
// `placement`: partida de colocación (semana 0, forma de 24 sin reloj). `skipTrial`: al seguir con el nivel
// siguiente en la misma sentada no se repite el ensayo.
export function newRetoRun({level, week, config, version, profile = null, now = new Date(), history = [], placement = false, skipTrial = false}) {
  const c = retoConfig(placement ? {...config, clock: false} : config), w = placement ? 0 : week;
  return {
    id: id(), profile, matrix: RETO_MATRIX, level, week: w, purpose: placement ? 'colocacion' : 'semanal', config: c, seriesKey: retoSeriesKey(level, c), mode: 'pantalla', version,
    startedAt: iso(now), repeated: placement ? false : !!retoWeekRecord(history, w),
    phase: skipTrial ? 'ready' : 'trial', trial: skipTrial ? [] : retoTrial(level, w), trialIndex: 0, trialResults: [],
    items: retoItems(level, w, c), index: 0, responses: [], listened: false,
  };
}

export function retoCurrentItem(run) {
  if (!run) return null;
  if (run.phase === 'trial') return run.trial[run.trialIndex] || null;
  if (run.phase === 'test') return run.items[run.index] || null;
  return null;
}

const choice = (q) => q.kind === 'mayor' || q.kind === 'menor';
export function retoValidAnswer(q, value) {
  if (!q || !Number.isInteger(value) || value < 0 || value >= 10 ** RETO_MAX_DIGITS) return false;
  return choice(q) ? q.options.includes(value) : true;
}

// Ensayo: se corrige y no cuenta. La vista muestra la corrección y después llama a retoNextTrial.
export function retoAnswerTrial(run, value) {
  const q = retoCurrentItem(run);
  if (run?.phase !== 'trial' || !retoValidAnswer(q, value) || run.trialResults.length > run.trialIndex) return null;
  const correct = value === q.answer;
  run.trialResults.push({kind: q.kind, written: value, correct});
  return {correct, item: q};
}
export function retoNextTrial(run) {
  if (run?.phase !== 'trial' || run.trialResults.length <= run.trialIndex) return false;
  run.trialIndex++;
  if (run.trialIndex >= run.trial.length) run.phase = 'ready';
  return true;
}
export function retoBeginTest(run) {
  if (run?.phase !== 'ready') return false;
  run.phase = 'test';
  return true;
}

// Se anota la primera respuesta de cada reto y se pasa al siguiente: la precisión y el ritmo se
// calculan sobre la primera respuesta (ficha, sección 11).
export function retoRespond(run, value, {ms = null, interrupted = false, listened = false} = {}) {
  const q = retoCurrentItem(run);
  if (run?.phase !== 'test' || !retoValidAnswer(q, value)) return null;
  const time = Number.isFinite(ms) && ms >= 0 ? Math.round(ms) : null;
  const response = {
    position: q.position, skill: q.skill, kind: q.kind, a: q.a, b: q.b, answer: q.answer, written: value,
    correct: value === q.answer, ms: time, interrupted: !!interrupted || (time !== null && time > RETO_ITEM_LIMIT_MS), listened: !!listened,
  };
  run.responses.push(response);
  if (listened) run.listened = true;
  run.index++;
  return {correct: response.correct, response, finished: run.index >= run.items.length};
}

// Registro de un reto terminado o dejado (ficha, sección 14). `elapsedMs`: tiempo de reloj usado, sin las
// pausas ni la lectura de la corrección completa. Sólo cuenta para la marca y la serie un reto completo
// que no sea repetición.
export function retoFinish(run, {elapsedMs = null, now = new Date(), abandoned = false} = {}) {
  const clockMs = run.config.clock ? Math.min(RETO_SECONDS * 1000, Math.max(0, Math.round(Number(elapsedMs) || 0))) : null;
  const responses = run.responses.map((r) => ({...r}));
  // Una partida pendiente conserva la fórmula de la serie que creó el dispositivo.
  const oldKey = retoSeriesKey(run.level, run.config, run.mode, RETO_RATE_V1);
  const rateId = run.seriesKey === oldKey ? RETO_RATE_V1 : RETO_FIXED_RATE;
  const score = retoScore(responses, run.config, clockMs, rateId);
  const status = abandoned ? 'abandonada' : score.status, purpose = run.purpose ?? 'semanal';
  return {
    schema: RETO_RECORD_SCHEMA, id: run.id, profile: run.profile ?? null, matrix: run.matrix, level: run.level, week: run.week, purpose,
    seed: {level: run.level, week: run.week}, config: {...run.config}, seriesKey: run.seriesKey, mode: run.mode,
    support: run.listened ? 'escuchar' : 'ninguno', startedAt: run.startedAt, finishedAt: iso(now), status,
    repeated: !!run.repeated, counted: status === 'completa' && !run.repeated && purpose === 'semanal', version: run.version,
    trial: {answered: run.trialResults.length, correct: run.trialResults.filter((r) => r.correct).length},
    clockMs, phase: run.phase, responses, score,
  };
}

// Copia ligera para guardar durante la partida: si la página se cierra a medias, al volver se anota
// como abandonada con lo respondido hasta entonces. Sin las formas, que se regeneran con la semilla.
export function retoSnapshot(run, elapsedMs = 0) {
  const {trial, items, ...rest} = run;
  return {...rest, responses: run.responses.map((r) => ({...r})), trialResults: [...run.trialResults], elapsedMs: Math.round(elapsedMs) || 0};
}
export function retoRecover(snapshot, now = new Date()) {
  if (!snapshot || !isList(snapshot.responses) || ![1, 2, 3, 4].includes(snapshot.level)) return null;
  return retoFinish({...snapshot, config: retoConfig(snapshot.config), trialResults: isList(snapshot.trialResults) ? snapshot.trialResults : []}, {elapsedMs: snapshot.elapsedMs, now, abandoned: true});
}

export const retoAddRecord = (history, record, state) =>
  trimUseHistory([...(isList(history) ? history : []), record], RETO_MAX_RECORDS, state, 'retos');

// Marca personal: se compite con el resultado anterior de la misma serie (misma matriz, nivel,
// modalidad y configuración). Lo que no es comparable no se compara.
export function retoPrevious(history, seriesKey, beforeId = null) {
  const list = isList(history) ? history : [];
  const end = beforeId ? list.findIndex((r) => r?.id === beforeId) : list.length;
  return list.slice(0, end < 0 ? list.length : end).reverse().find((r) => r?.counted && r.seriesKey === seriesKey) || null;
}
export function retoImproved(record, previous) {
  const now = record?.score?.ritmo?.value, before = previous?.score?.ritmo?.value;
  return !!record?.counted && record.seriesKey === previous?.seriesKey && Number.isFinite(now) && Number.isFinite(before) && now > before;
}

export const retoErrors = (record) => (record?.responses || []).filter((r) => r.correct !== true);

// ── Colocación (ficha, sección 13; corte provisional) ────────────────────────────────────────────────
// Cuenta la primera forma de colocación completa de cada nivel, en orden desde N1. Con 20 aciertos o más
// se pasa al nivel siguiente; el nivel de seguimiento es el primero en que se queda por debajo de 20.
export function retoPlacementState(history) {
  const correct = {};
  for (const r of isList(history) ? history : []) {
    if (r?.purpose !== 'colocacion' || r.status !== 'completa' || ![1, 2, 3, 4].includes(r.level) || Object.hasOwn(correct, r.level)) continue;
    if (r.level > 1 && !Object.hasOwn(correct, r.level - 1)) continue; // los niveles se responden en orden
    correct[r.level] = r.score.correct;
  }
  const result = retoPlacement(correct);
  return {correct, started: Object.keys(correct).length > 0, decided: result.decided, level: result.level};
}

// ── Validación para enviar y recibir ─────────────────────────────────────────────────────────────────
// Un registro se comprueba contra la forma que su semilla genera y contra el cálculo de resultados: no
// admite texto libre ni campos ajenos. Sirve igual en el dispositivo, en el servidor y al importar.
const RECORD_KEYS = ['schema', 'id', 'profile', 'matrix', 'level', 'week', 'purpose', 'seed', 'config', 'seriesKey', 'mode', 'support', 'startedAt', 'finishedAt', 'status', 'repeated', 'counted', 'version', 'trial', 'clockMs', 'phase', 'responses', 'score'];
const RESPONSE_KEYS = ['position', 'skill', 'kind', 'a', 'b', 'answer', 'written', 'correct', 'ms', 'interrupted', 'listened'];
const onlyKeys = (o, keys) => !!o && typeof o === 'object' && !isList(o) && Object.keys(o).every((k) => keys.includes(k)) && keys.every((k) => Object.hasOwn(o, k));
const idText = (x) => typeof x === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(x);
const isoText = (x) => typeof x === 'string' && x.length <= 30 && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(x) && Number.isFinite(Date.parse(x));
const whole = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
function same(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || isList(a) !== isList(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => Object.hasOwn(b, k) && same(a[k], b[k]));
}
export function validRetoRecord(r) {
  if (!onlyKeys(r, RECORD_KEYS) || r.schema !== RETO_RECORD_SCHEMA || !idText(r.id) || !idText(r.profile) || r.matrix !== RETO_MATRIX) return false;
  if (!whole(r.level, 1, 4) || !RETO_PURPOSES.includes(r.purpose) || !whole(r.week, r.purpose === 'colocacion' ? 0 : 1, r.purpose === 'colocacion' ? 0 : 520)) return false;
  if (!same(r.seed, {level: r.level, week: r.week}) || !same(r.config, retoConfig(r.config)) || r.config.company !== 'solo' || (r.purpose === 'colocacion' && r.config.clock)) return false;
  const rateId = r.score?.ritmo?.id;
  if (rateId !== RETO_RATE_V1 && rateId !== RETO_FIXED_RATE) return false;
  if (r.mode !== 'pantalla' || r.seriesKey !== retoSeriesKey(r.level, r.config, r.mode, rateId) || !['ninguno', 'escuchar'].includes(r.support)) return false;
  if (!isoText(r.startedAt) || !isoText(r.finishedAt) || !['completa', 'interrumpida', 'incompleta', 'abandonada'].includes(r.status)) return false;
  if (typeof r.repeated !== 'boolean' || r.counted !== (r.status === 'completa' && !r.repeated && r.purpose === 'semanal')) return false;
  if (typeof r.version !== 'string' || !/^[0-9a-zA-Z.+-]{1,20}$/.test(r.version) || !['trial', 'ready', 'test'].includes(r.phase)) return false;
  if (!onlyKeys(r.trial, ['answered', 'correct']) || !whole(r.trial.answered, 0, 3) || !whole(r.trial.correct, 0, r.trial.answered)) return false;
  if (r.config.clock ? !whole(r.clockMs, 0, RETO_SECONDS * 1000) : r.clockMs !== null) return false;
  let form;
  try { form = retoItems(r.level, r.week, r.config); } catch { return false; }
  if (!isList(r.responses) || r.responses.length > form.length || (r.phase !== 'test' && r.responses.length)) return false;
  for (let i = 0; i < r.responses.length; i++) {
    const x = r.responses[i], q = form[i];
    if (!onlyKeys(x, RESPONSE_KEYS) || x.position !== i || x.skill !== q.skill || x.kind !== q.kind || x.a !== q.a || x.b !== q.b || x.answer !== q.answer) return false;
    if (!Object.hasOwn(RETO_SKILLS, x.skill) || !whole(x.written, 0, 10 ** RETO_MAX_DIGITS - 1) || x.correct !== (x.written === x.answer)) return false;
    if (q.options && !q.options.includes(x.written)) return false;
    if (!(x.ms === null || whole(x.ms, 0, 3600000)) || typeof x.interrupted !== 'boolean' || typeof x.listened !== 'boolean') return false;
  }
  if ((r.support === 'escuchar') !== r.responses.some((x) => x.listened)) return false;
  const score = retoScore(r.responses, r.config, r.clockMs, rateId);
  if (!same(r.score, JSON.parse(JSON.stringify(score)))) return false;
  return r.status === 'abandonada' || r.status === score.status;
}
// Los registros guardados por la 0.30.0 no llevaban perfil ni propósito: se completan al enviar o exportar.
export const retoSendable = (record, profile) => ({...record, profile: record.profile ?? profile, purpose: record.purpose ?? 'semanal'});

