// Río rápido: rondas de juego con la operación sobre la canoa y respuestas en el río.
// Lógica pura (sin DOM). La vista vive en arcade-view.js.
import {makeQuestion, arithmeticOptions, VERSION, uid} from './core.js';
import {validateTaskSnapshot} from './assignments.js';
import {validEnrollment} from './enrollment.js';

export const ROUND_SCHEMA = 'sendero.round.v1';
export const ROUND_PROTOCOL = 1;
export const ARCADE_TRAILS = ['suma', 'resta', 'multi', 'tablas20'];
export const ROUND_KINDS = Object.freeze({
  tiempo: {name: 'Río rápido', short: '60 segundos', seconds: 60, target: null},
  meta: {name: 'Carrera a la meta', short: 'Primero en llegar', seconds: null, target: 12},
});
export const RIVAL_NAMES = ['Nube', 'Rayo', 'Chispa'];
// Sin historial, los rivales parten de la línea base del nivel más básico (sierra):
// unos 4 aciertos por minuto (15 s por acierto). Con 5 respuestas propias se calibran.
const DEFAULT_PACE_MS = [15000, 15000, 15000, 15000];
// Techo: respuestas casi inmediatas (unos 80 por minuto, 0,75 s). Piso: 30 s por acierto.
export const PACE_LIMITS = Object.freeze({min: 700, max: 30000});
export const GATE_LIMITS = Object.freeze({min: 3500, max: 45000});
const DRIFT = 0.035; // unidades por segundo: el río nunca se detiene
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
  return trail === 'suma' ? a + b : trail === 'resta' ? a - b : a * b;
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

export function newRound({trail, level = 1, kind = 'tiempo', profile, content = null, assignment = null, seed = Math.floor(Math.random() * 4294967296), sessions = [], rounds = [], enrollment = null, now = Date.now()}) {
  if (!ARCADE_TRAILS.includes(trail)) throw Error('Camino no disponible para Río rápido.');
  if (!Object.hasOwn(ROUND_KINDS, kind)) throw Error('Tipo de ronda no válido.');
  const lvl = int(level, 1, 4) ? level : 1;
  const {paceMs, calibrationN} = calibratePace(trail, lvl, sessions, rounds);
  const random = seededRandom(seed);
  // Uno más rápido, uno parejo y uno más tranquilo; el orden cambia entre rondas.
  const factors = [1.1, 1, 0.9].map((f) => Math.round((f + (random() - 0.5) * 0.06) * 1000) / 1000);
  for (let i = 2; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [factors[i], factors[j]] = [factors[j], factors[i]];
  }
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
    target: assignment?.parameters?.target ?? ROUND_KINDS[kind].target,
    content: content || {source: 'adaptive'},
    seed: Number(seed) >>> 0,
    paceMs,
    calibrationN,
    // La compuerta da al menos 2,3 veces el ritmo propio: con 20 s por respuesta, 45 s.
    gateMs: Math.round(Math.max(GATE_LIMITS.min, Math.min(GATE_LIMITS.max, paceMs * 2.3))),
    rivals: {names: RIVAL_NAMES.slice(), factors, waves: factors.map(() => Math.round(random() * 628) / 100)},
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

// Distancia ganada por el jugador: cada reto resuelto vale una unidad.
export function playerDistance(round, elapsed = round.elapsedMs) {
  const solved = round.questions.filter((q) => q.done).length;
  return round.kind === 'tiempo' ? solved + DRIFT * (elapsed / 1000) : solved;
}

export function rivalDistance(round, index, elapsed = round.elapsedMs) {
  const t = elapsed / 1000;
  const perSecond = round.rivals.factors[index] / ((round.paceMs * 1.15) / 1000);
  const wave = 0.18 * Math.sin(t * 0.9 + round.rivals.waves[index]) - 0.18 * Math.sin(round.rivals.waves[index]);
  const base = perSecond * t + wave * Math.min(1, t / 3);
  const distance = Math.max(0, base + (round.kind === 'tiempo' ? DRIFT * t : 0));
  return round.kind === 'meta' ? Math.min(round.target, distance) : distance;
}

export function rivalFinishMs(round, index) {
  if (round.kind !== 'meta') return null;
  // Búsqueda monótona del instante en que cruza la meta.
  let lo = 0, hi = 600000;
  if (rivalDistance(round, index, hi) < round.target) return null;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (rivalDistance(round, index, mid) >= round.target) hi = mid; else lo = mid;
  }
  return Math.round(hi);
}

export function gateProgress(round, elapsed = round.elapsedMs) {
  const q = currentQuestion(round);
  if (!q || q.done || q.missed) return 1;
  return Math.max(0, Math.min(1, (elapsed - q.shownAtMs) / round.gateMs));
}

export function isFinished(round, elapsed = round.elapsedMs) {
  if (round.completedAt) return true;
  if (round.kind === 'tiempo') return elapsed >= round.seconds * 1000;
  return playerDistance(round, elapsed) >= round.target || round.questions.length >= MAX_QUESTIONS;
}

// Avanza el reloj de la ronda. Devuelve los eventos ocurridos.
export function advance(round, dtMs) {
  if (round.completedAt) return [];
  const events = [];
  const step = Math.max(0, Math.min(250, dtMs));
  round.elapsedMs += step;
  const q = currentQuestion(round);
  if (q && !q.done && !q.missed) {
    q.activeMs += step;
    if (round.elapsedMs - q.shownAtMs >= round.gateMs) {
      q.missed = true;
      q.endedAtMs = round.elapsedMs;
      events.push({type: 'missed', question: q});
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
  return !!q && !round.completedAt && !q.done && !q.missed && q.options.includes(value) && !q.attempts.includes(value);
}

export function answerRound(round, value) {
  if (!canAnswer(round, value)) return null;
  const q = currentQuestion(round);
  if (!q.attempts.length) q.firstResponseMs = q.activeMs;
  q.attempts.push(value);
  if (value === q.answer) {
    q.done = true;
    q.endedAtMs = round.elapsedMs;
    return {type: q.attempts.length === 1 ? 'correct' : 'recover', question: q};
  }
  // Un error cuesta tiempo: la compuerta sigue avanzando mientras la canoa se detiene.
  q.stallUntilMs = round.elapsedMs + STALL_MS;
  return {type: 'error', question: q};
}

// Tras un acierto o una compuerta perdida, aparece el siguiente reto.
export function continueRound(round) {
  if (round.completedAt || isFinished(round)) return null;
  const q = currentQuestion(round);
  if (q && !q.done && !q.missed) return q;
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
    accuracy: ended.length ? Math.round((100 * first.length) / ended.length) : null,
    rate: Math.round((solved.length / minutes) * 10) / 10,
    best,
  };
}

export function standings(round, elapsed = round.elapsedMs) {
  const player = playerDistance(round, elapsed);
  const racers = [{index: 0, distance: player, finishMs: round.kind === 'meta' && player >= round.target ? round.questions.filter((q) => q.done).at(-1)?.endedAtMs ?? elapsed : null}];
  round.rivals.factors.forEach((_, i) => {
    const finish = rivalFinishMs(round, i);
    racers.push({index: i + 1, distance: rivalDistance(round, i, elapsed), finishMs: finish !== null && finish <= elapsed ? finish : null});
  });
  racers.sort((a, b) => {
    if (a.finishMs !== null || b.finishMs !== null) return (a.finishMs ?? Infinity) - (b.finishMs ?? Infinity);
    return b.distance - a.distance || a.index - b.index;
  });
  return racers;
}

export function playerRank(round, elapsed = round.elapsedMs) {
  return 1 + standings(round, elapsed).findIndex((r) => r.index === 0);
}

export function finishRound(round, at = new Date().toISOString()) {
  if (round.completedAt) return round;
  const q = currentQuestion(round);
  // Un reto en pantalla al sonar el final no cuenta como error ni como acierto.
  if (q && !q.done && !q.missed && !q.attempts.length) round.questions.pop();
  else if (q && !q.done && !q.missed) {q.missed = true; q.endedAtMs = round.elapsedMs;}
  for (const item of round.questions) delete item.stallUntilMs;
  const stats = roundStats(round);
  round.completedAt = at;
  round.result = {rank: playerRank(round), solved: stats.solved, distance: Math.round(playerDistance(round) * 1000) / 1000, elapsedMs: Math.round(round.elapsedMs)};
  round.elapsedMs = Math.round(round.elapsedMs);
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
  if (!r || r.schema !== ROUND_SCHEMA || r.roundProtocol !== ROUND_PROTOCOL || r.mode !== 'rapido') fail();
  if (!id(r.id) || !id(r.profile) || !ARCADE_TRAILS.includes(r.trail) || !int(r.level, 1, 4) || !Object.hasOwn(ROUND_KINDS, r.kind)) fail();
  if (typeof r.version !== 'string' || r.version.length > 20 || !iso(r.startedAt) || !iso(r.completedAt) || Date.parse(r.completedAt) < Date.parse(r.startedAt)) fail();
  if (r.kind === 'tiempo' ? r.seconds !== 60 || r.target !== null : r.seconds !== null || !int(r.target, 4, 40)) fail();
  if (!Number.isFinite(r.elapsedMs) || r.elapsedMs < 0 || r.elapsedMs > 900000 || !int(r.gateMs, GATE_LIMITS.min, GATE_LIMITS.max) || !int(r.paceMs, PACE_LIMITS.min, PACE_LIMITS.max)) fail();
  if (!r.content || typeof r.content !== 'object' || !['adaptive', 'assigned'].includes(r.content.source)) fail();
  if (r.content.table !== undefined && !(int(r.content.table, 1, 20) && ['multi', 'tablas20'].includes(r.trail))) fail();
  if (!r.rivals || !Array.isArray(r.rivals.factors) || r.rivals.factors.length !== 3 || !r.rivals.factors.every((f) => Number.isFinite(f) && f > 0.5 && f < 1.5)) fail();
  if (!r.result || !int(r.result.rank, 1, 4) || !int(r.result.solved, 0, MAX_QUESTIONS)) fail();
  if (!Array.isArray(r.questions) || r.questions.length > MAX_QUESTIONS) fail();
  if (r.enrollment !== undefined && !validEnrollment(r.enrollment)) fail();
  const maxOperand = r.trail === 'tablas20' ? 20 : 50;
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
