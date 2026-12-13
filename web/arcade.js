// Río rápido: rondas de juego con la operación sobre la canoa y respuestas en el río.
// Lógica pura (sin DOM). La vista vive en arcade-view.js.
import {makeQuestion, arithmeticOptions, VERSION, uid} from './core.js';
import {validateTaskSnapshot} from './assignments.js';
import {validEnrollment} from './enrollment.js';

export const ROUND_SCHEMA = 'sendero.round.v1';
// Protocolo 2: carrera competitiva (todos avanzan; los rivales se ajustan al ritmo vivo del niño).
// El protocolo 1 (compuertas que se acercan) se sigue aceptando para rondas ya guardadas.
export const ROUND_PROTOCOL = 2;
export const ARCADE_TRAILS = ['suma', 'resta', 'multi', 'division', 'tablas20'];
export const ROUND_KINDS = Object.freeze({
  meta: {name: 'Carrera a la meta', short: 'Primero en llegar', seconds: null, target: 12},
  tiempo: {name: 'Río rápido', short: '60 segundos', seconds: 60, target: null},
});
// Modelo de rivales (análisis de la mecánica de carreras de práctica de fluidez):
// - Cada rival tiene un ritmo base repartido alrededor del ritmo del propio niño
//   (uno más rápido, uno parejo, uno más lento) y una precisión entre 75 % y 95 %.
// - Cada intento del rival ocurre a un intervalo igual a 60 / promedio(ritmo base, ritmo vivo del niño),
//   con ±0,5 s de variación. Así la carrera se mantiene cerrada: si el niño acelera,
//   los rivales sólo lo siguen a medias y puede ganar; si se frena, lo rebasan.
// - Acierto del rival: avanza un tramo. Error del rival: no avanza.
// - Error del niño: retrocede un tramo (mínimo 0); se premia la precisión sobre adivinar.
// Calibrado por simulación: a su propio ritmo el niño suele quedar 1.º o 2.º; si mejora 30 %,
// gana casi siempre; si se frena 30 %, suele caer al 3.º o 4.º.
export const RIVAL_SPREAD = Object.freeze([1.4, 1.1, 0.85]);
export const RIVAL_ACCURACY = Object.freeze([0.95, 0.85, 0.75]);
const LIVE_AFTER_MS = 8000; // antes de esto, el ritmo vivo aún no es fiable
export const ERROR_STEP = 1;
export const RIVAL_NAMES = ['Nube', 'Rayo', 'Chispa'];
// Sin historial, los rivales parten de la línea base del nivel más básico (sierra):
// unos 20 s por respuesta (3 por minuto). Con 5 respuestas propias se calibran.
const DEFAULT_PACE_MS = [20000, 20000, 20000, 20000]; // la primera carrera es ganable para el niño más pausado
// Techo: respuestas casi inmediatas (unos 80 por minuto, 0,75 s). Piso: 30 s por acierto.
export const PACE_LIMITS = Object.freeze({min: 700, max: 30000});
export const GATE_LIMITS = Object.freeze({min: 3500, max: 45000});
const STALL_MS = 450; // pausa breve tras un error
const MAX_QUESTIONS = 300;

const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
const iso = (x) => typeof x === 'string' && Number.isFinite(Date.parse(x));
const id = (x) => typeof x === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(x);

export function seededRandom(seed) {
  let state = Number(seed) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let x = state;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function expectedAnswer(trail, a, b) {
  return trail === 'suma' ? a + b : trail === 'resta' ? a - b : trail === 'division' ? (b > 0 && a % b === 0 ? a / b : NaN) : a * b;
}

// Respuestas rápidas y sin ayuda de partidas previas del mismo camino. Solo
// calibran el ritmo de los rivales; nunca deciden el nivel matemático.
export function calibratePace(trail, level, sessions = [], rounds = []) {
  const fromSessions = sessions
    .filter((s) => s.trail === trail)
    .flatMap((s) => s.questions || [])
    .filter((q) => q.level === level && q.timingProtocol === 1 && !q.hint && !q.timingInterrupted && q.attempts?.length === 1 && q.attempts[0] === q.answer && q.activeMs >= 300 && q.activeMs <= 60000)
    .map((q) => q.activeMs);
  const fromRounds = rounds
    .filter((r) => r.trail === trail && r.level === level)
    .flatMap((r) => r.questions || [])
    .filter((q) => q.attempts?.[0] === q.answer && Number.isFinite(q.firstResponseMs) && q.firstResponseMs >= 300 && q.firstResponseMs <= 60000)
    .map((q) => q.firstResponseMs);
  const samples = [...fromSessions, ...fromRounds].slice(-30).sort((a, b) => a - b);
  if (samples.length < 5) return {paceMs: DEFAULT_PACE_MS[level - 1] || 15000, calibrationN: 0};
  return {paceMs: Math.max(PACE_LIMITS.min, Math.min(PACE_LIMITS.max, samples[Math.floor(samples.length / 2)])), calibrationN: samples.length};
}

export function newRound({trail, level = 1, kind = 'meta', profile, content = null, assignment = null, seed = Math.floor(Math.random() * 4294967296), sessions = [], rounds = [], enrollment = null, now = Date.now()}) {
  if (!ARCADE_TRAILS.includes(trail)) throw Error('Camino no disponible para Río rápido.');
  if (!Object.hasOwn(ROUND_KINDS, kind)) throw Error('Tipo de ronda no válido.');
  const lvl = int(level, 1, 4) ? level : 1;
  const {paceMs, calibrationN} = calibratePace(trail, lvl, sessions, rounds);
  const random = seededRandom(seed);
  const shuffle = (list) => {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]];}
    return out;
  };
  const ownRate = 60000 / paceMs; // aciertos por minuto del propio niño
  const rates = shuffle(RIVAL_SPREAD).map((f) => Math.round(Math.max(1, Math.min(120, ownRate * f)) * 100) / 100);
  const accuracy = shuffle(RIVAL_ACCURACY);
  const round = {
    schema: ROUND_SCHEMA,
    roundProtocol: ROUND_PROTOCOL,
    id: uid(),
    profile,
    mode: 'rapido',
    kind,
    trail,
    level: lvl,
    version: VERSION,
    startedAt: new Date(now).toISOString(),
    completedAt: null,
    seconds: ROUND_KINDS[kind].seconds,
    target: ROUND_KINDS[kind].target,
    content: content || {source: 'adaptive'},
    seed: Number(seed) >>> 0,
    paceMs,
    calibrationN,
    rivals: {
      names: RIVAL_NAMES.slice(),
      rates,
      accuracy,
      scores: [0, 0, 0],
      hits: [0, 0, 0],
      misses: [0, 0, 0],
      finishMs: [null, null, null],
      // El primer intento llega tras un intervalo propio y un segundo de salida.
      nextMs: rates.map((r) => Math.round(60000 / r + 1000)),
    },
    score: 0,
    finishMs: null,
    elapsedMs: 0,
    questions: [],
    result: null,
  };
  if (assignment) Object.assign(round, {assignment, assignmentId: assignment.id, assignmentVersion: assignment.version});
  if (enrollment) round.enrollment = enrollment;
  round.questions.push(nextQuestion(round));
  return round;
}

function questionRandom(round) {
  return seededRandom((round.seed + 7919 * (round.questions.length + 1)) >>> 0);
}

export function nextQuestion(round) {
  const rng = questionRandom(round);
  const previous = round.questions.at(-1);
  let q;
  for (let tries = 0; tries < 6; tries++) {
    const fixed = round.content?.table;
    if (Number.isInteger(fixed) && (round.trail === 'multi' || round.trail === 'tablas20')) {
      const b = 1 + Math.floor(rng() * 10);
      const answer = fixed * b;
      q = {a: fixed, b, answer, options: arithmeticOptions(round.trail, fixed, b, answer, rng)};
    } else {
      const made = makeQuestion(round.trail, round.level, rng);
      q = {a: made.a, b: made.b, answer: made.answer, options: made.options};
    }
    if (!previous || previous.a !== q.a || previous.b !== q.b) break;
  }
  return {...q, level: round.level, attempts: [], firstResponseMs: null, activeMs: 0, done: false, missed: false, shownAtMs: round.elapsedMs};
}

export function currentQuestion(round) {
  return round.questions.at(-1);
}

// Ritmo vivo del niño: aciertos por minuto desde la salida.
export function liveRate(round, elapsed = round.elapsedMs) {
  const hits = round.questions.filter((q) => q.done).length;
  return elapsed >= LIVE_AFTER_MS ? (hits * 60000) / elapsed : null;
}

const rivalRandom = (round, i) => seededRandom((round.seed ^ (0x9e3779b9 * (i + 1)) ^ (round.rivals.hits[i] + round.rivals.misses[i]) * 2654435761) >>> 0);

export function playerDistance(round) {
  return round.score;
}

export function rivalDistance(round, index) {
  return round.rivals.scores[index];
}

export function isFinished(round, elapsed = round.elapsedMs) {
  if (round.completedAt) return true;
  if (round.kind === 'tiempo') return elapsed >= round.seconds * 1000;
  return round.score >= round.target || round.questions.length >= MAX_QUESTIONS;
}

// Avanza el reloj. Devuelve eventos: rivalHit/rivalMiss/rivalFinish/time.
export function advance(round, dtMs) {
  if (round.completedAt) return [];
  const events = [];
  // The horn ends both the question and the rivals' opportunity to score.
  const remaining = round.kind === 'tiempo' ? round.seconds * 1000 - round.elapsedMs : Infinity;
  const step = Math.max(0, Math.min(250, dtMs, remaining));
  round.elapsedMs += step;
  const q = currentQuestion(round);
  if (q && !q.done) q.activeMs += step;
  const rv = round.rivals;
  for (let i = 0; i < 3; i++) {
    while (rv.finishMs[i] === null && rv.nextMs[i] <= round.elapsedMs) {
      const rng = rivalRandom(round, i);
      const at = rv.nextMs[i];
      if (rng() < rv.accuracy[i]) {rv.scores[i]++; rv.hits[i]++; events.push({type: 'rivalHit', index: i, at});}
      else {rv.misses[i]++; events.push({type: 'rivalMiss', index: i, at});}
      if (round.kind === 'meta' && rv.scores[i] >= round.target) {rv.finishMs[i] = at; events.push({type: 'rivalFinish', index: i, at});}
      const live = liveRate(round, at);
      // Un niño detenido no frena del todo a los rivales: el ritmo vivo cuenta como mínimo la mitad del base.
      const effective = live === null ? rv.rates[i] : (rv.rates[i] + Math.max(live, rv.rates[i] / 2)) / 2;
      rv.nextMs[i] = Math.round(at + Math.max(400, 60000 / effective + (rng() - 0.5) * 1000));
    }
  }
  if (round.kind === 'tiempo' && round.elapsedMs >= round.seconds * 1000) {
    round.elapsedMs = round.seconds * 1000;
    events.push({type: 'time'});
  }
  return events;
}

export function canAnswer(round, value) {
  const q = currentQuestion(round);
  return !!q && !round.completedAt && !q.done && q.options.includes(value) && !q.attempts.includes(value);
}

export function answerRound(round, value) {
  if (!canAnswer(round, value)) return null;
  const q = currentQuestion(round);
  if (!q.attempts.length) q.firstResponseMs = q.activeMs;
  q.attempts.push(value);
  if (value === q.answer) {
    q.done = true;
    q.endedAtMs = round.elapsedMs;
    round.score++;
    if (round.kind === 'meta' && round.score >= round.target) round.finishMs = round.elapsedMs;
    return {type: q.attempts.length === 1 ? 'correct' : 'recover', question: q};
  }
  // Un error retrocede un tramo: precisión antes que adivinar.
  round.score = Math.max(0, round.score - ERROR_STEP);
  q.stallUntilMs = round.elapsedMs + STALL_MS;
  return {type: 'error', question: q};
}

// Tras un acierto aparece el siguiente reto.
export function continueRound(round) {
  if (round.completedAt || isFinished(round)) return null;
  const q = currentQuestion(round);
  if (q && !q.done) return q;
  const next = nextQuestion(round);
  round.questions.push(next);
  return next;
}

export function roundStats(round) {
  const ended = round.questions.filter((q) => q.done || q.missed || q.attempts.length);
  const solved = ended.filter((q) => q.done);
  const first = ended.filter((q) => q.attempts[0] === q.answer);
  let streak = 0, best = 0;
  for (const q of ended) {
    streak = q.attempts.length === 1 && q.attempts[0] === q.answer ? streak + 1 : 0;
    best = Math.max(best, streak);
  }
  const minutes = Math.max(1 / 60, round.elapsedMs / 60000);
  return {
    presented: ended.length,
    solved: solved.length,
    first: first.length,
    missed: ended.filter((q) => q.missed && !q.done).length,
    corrected: solved.filter((q) => q.attempts.length > 1).length,
    errors: ended.reduce((n, q) => n + q.attempts.filter((a) => a !== q.answer).length, 0),
    accuracy: ended.length ? Math.round((100 * first.length) / ended.length) : null,
    rate: Math.round((solved.length / minutes) * 10) / 10,
    best,
  };
}

// Orden: quien cruzó la meta primero; después, quien va más adelante. En empate, el niño.
export function standings(round) {
  const racers = [{index: 0, distance: round.score, finishMs: round.finishMs ?? null}];
  for (let i = 0; i < 3; i++) racers.push({index: i + 1, distance: round.rivals.scores[i], finishMs: round.rivals.finishMs[i]});
  return racers.sort((a, b) => {
    if (a.finishMs !== null || b.finishMs !== null) return (a.finishMs ?? Infinity) - (b.finishMs ?? Infinity) || a.index - b.index;
    return b.distance - a.distance || a.index - b.index;
  });
}

export function playerRank(round) {
  return 1 + standings(round).findIndex((r) => r.index === 0);
}

export function finishRound(round, at = new Date().toISOString()) {
  if (round.completedAt) return round;
  const q = currentQuestion(round);
  // Un reto en pantalla al final no cuenta como acierto; si ya hubo intentos, queda abierto.
  if (q && !q.done && !q.attempts.length) round.questions.pop();
  for (const item of round.questions) delete item.stallUntilMs;
  const stats = roundStats(round);
  round.completedAt = at;
  round.result = {rank: playerRank(round), solved: stats.solved, distance: round.score, elapsedMs: Math.round(round.elapsedMs)};
  // Keep the original clock for comparison with the exact finish times used in standings.
  delete round.rivals.nextMs;
  for (const item of round.questions) {
    item.activeMs = Math.round(item.activeMs);
    if (item.firstResponseMs !== null) item.firstResponseMs = Math.round(item.firstResponseMs);
    if (item.endedAtMs !== undefined) item.endedAtMs = Math.round(item.endedAtMs);
    item.shownAtMs = Math.round(item.shownAtMs);
  }
  return round;
}

// Validación compartida por el navegador y los receptores del aula.
export function validateRound(r) {
  const fail = (msg = 'Ronda de Río rápido no válida.') => {throw Error(msg);};
  if (!r || r.schema !== ROUND_SCHEMA || ![1, 2].includes(r.roundProtocol) || r.mode !== 'rapido') fail();
  const v2 = r.roundProtocol === 2;
  if (!id(r.id) || !id(r.profile) || !ARCADE_TRAILS.includes(r.trail) || !int(r.level, 1, 4) || !Object.hasOwn(ROUND_KINDS, r.kind)) fail();
  if (typeof r.version !== 'string' || r.version.length > 20 || !iso(r.startedAt) || !iso(r.completedAt) || Date.parse(r.completedAt) < Date.parse(r.startedAt)) fail();
  if (r.kind === 'tiempo' ? r.seconds !== 60 || r.target !== null : r.seconds !== null || !int(r.target, 4, 40)) fail();
  if (!Number.isFinite(r.elapsedMs) || r.elapsedMs < 0 || r.elapsedMs > 900000) fail();
  // Calibration uses the median of observed response times, including sub-millisecond precision.
  if (!Number.isFinite(r.paceMs) || r.paceMs < PACE_LIMITS.min || r.paceMs > PACE_LIMITS.max) fail('Ritmo de calibración de Río fuera de rango.');
  if (!v2 && !int(r.gateMs, GATE_LIMITS.min, GATE_LIMITS.max)) fail();
  if (!r.content || typeof r.content !== 'object' || !['adaptive', 'assigned'].includes(r.content.source)) fail();
  if (r.content.table !== undefined && !(int(r.content.table, 1, 20) && ['multi', 'tablas20'].includes(r.trail))) fail();
  if (v2) {
    // Older goal races rounded the total duration but kept the instant of crossing at full precision.
    const legacyRoundedFinish = r.kind === 'meta' && r.score >= r.target &&
      Number.isInteger(r.elapsedMs) && r.result?.elapsedMs === r.elapsedMs &&
      Math.round(r.finishMs) === r.elapsedMs;
    const validFinish = r.finishMs === null || (Number.isFinite(r.finishMs) && r.finishMs >= 0 &&
      (r.finishMs <= r.elapsedMs || legacyRoundedFinish));
    const rv = r.rivals, three = (x, ok) => Array.isArray(x) && x.length === 3 && x.every(ok);
    if (!rv || !three(rv.rates, (x) => Number.isFinite(x) && x >= 0.5 && x <= 120) || !three(rv.accuracy, (x) => Number.isFinite(x) && x > 0.5 && x <= 1)
      || !three(rv.scores, (x) => int(x, 0, MAX_QUESTIONS)) || !three(rv.hits, (x) => int(x, 0, 2000)) || !three(rv.misses, (x) => int(x, 0, 2000))
      || !three(rv.finishMs, (x) => x === null || (Number.isFinite(x) && x >= 0 && x <= 900000)) || !int(r.score, 0, MAX_QUESTIONS)
      || !validFinish) fail();
    if (r.questions.some((q) => q.missed)) fail('Ronda con un cierre de reto incoherente.');
  } else if (!r.rivals || !Array.isArray(r.rivals.factors) || r.rivals.factors.length !== 3 || !r.rivals.factors.every((f) => Number.isFinite(f) && f > 0.5 && f < 1.5)) fail();
  if (!r.result || !int(r.result.rank, 1, 4) || !int(r.result.solved, 0, MAX_QUESTIONS)) fail();
  if (!Array.isArray(r.questions) || r.questions.length > MAX_QUESTIONS) fail();
  if (r.enrollment !== undefined && !validEnrollment(r.enrollment)) fail();
  const maxOperand = r.trail === 'tablas20' ? 20 : r.trail === 'division' ? 100 : 50;
  for (const q of r.questions) {
    if (!q || !int(q.a, 0, maxOperand) || !int(q.b, 0, maxOperand) || q.answer !== expectedAnswer(r.trail, q.a, q.b) || !int(q.level, 1, 4)) fail('Ronda con un reto no válido.');
    if (!Array.isArray(q.options) || q.options.length !== 4 || !q.options.includes(q.answer) || new Set(q.options).size !== 4 || !q.options.every((n) => int(n, 0, 2500))) fail('Ronda con opciones no válidas.');
    if (!Array.isArray(q.attempts) || q.attempts.length > 4 || !q.attempts.every((n) => q.options.includes(n)) || new Set(q.attempts).size !== q.attempts.length) fail('Ronda con intentos no válidos.');
    if (typeof q.done !== 'boolean' || typeof q.missed !== 'boolean' || (q.done && (q.missed || q.attempts.at(-1) !== q.answer)) || (!q.done && q.attempts.includes(q.answer))) fail('Ronda con un cierre de reto incoherente.');
    if (!Number.isFinite(q.activeMs) || q.activeMs < 0 || q.activeMs > 120000) fail('Ronda con tiempos no válidos.');
    if (q.attempts.length ? !(Number.isFinite(q.firstResponseMs) && q.firstResponseMs >= 0 && q.firstResponseMs <= q.activeMs) : q.firstResponseMs !== null) fail('Ronda con tiempos no válidos.');
  }
  if (r.questions.filter((q) => q.done).length !== r.result.solved) fail('El resultado no coincide con los retos.');
  if (r.assignment !== undefined) {
    validateTaskSnapshot(r.assignment);
    if (r.assignment.contentId !== 'game-round' || r.assignmentId !== r.assignment.id || r.assignmentVersion !== r.assignment.version || r.trail !== r.assignment.trail || r.kind !== r.assignment.parameters.mode || r.content.source !== 'assigned') fail('La ronda no corresponde a su tarea.');
  } else if (r.assignmentId !== undefined || r.assignmentVersion !== undefined || r.content.source !== 'adaptive') fail('Referencia de tarea incompleta.');
  if (new TextEncoder().encode(JSON.stringify(r)).length > 32768) fail('La ronda supera 32 KiB.');
  return r;
}

export function validateRoundReport(data) {
  if (!data || data.schema !== 'sendero.round-report.v1' || !id(data.profile) || !Array.isArray(data.rounds) || data.rounds.length > 2000) throw Error('No es un informe de rondas compatible.');
  for (const r of data.rounds) {
    validateRound(r);
    if (r.profile !== data.profile) throw Error('Una ronda pertenece a otro perfil.');
  }
  return data;
}

export function mergeRounds(existing = [], incoming = []) {
  const byKey = new Map(existing.map((r) => [`${r.profile}/${r.id}`, r]));
  let added = 0;
  for (const r of incoming) {
    const key = `${r.profile}/${r.id}`;
    if (byKey.has(key)) continue;
    byKey.set(key, r);
    added++;
  }
  return {rounds: [...byKey.values()], added};
}
