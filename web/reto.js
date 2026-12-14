// C27 · «Reto de la semana»: forma fija para ver la trayectoria de cada quien.
// Especificación: docs/FICHA-SONDA-v1.md. Funciones puras: generan la forma de una semana y
// calculan sus resultados. De una semana a otra no cambia nada más que quien responde: mismo
// nivel, misma composición, mismas condiciones.
import {makeBasesOfKind, basesAnswer, validBasesQuestion, BASES_KINDS, BASES_LIMITS} from './bases.js';

export const RETO_MATRIX = 'reto-numero-1';
export const RETO_CYCLE = 8;       // retos por ciclo: todas las habilidades del nivel
export const RETO_ITEMS_CLOCK = 48; // con reloj: más de los que casi nadie alcanza, para que no haya techo
export const RETO_ITEMS_FREE = 24;  // sin reloj: los tres primeros ciclos de la misma forma
export const RETO_SECONDS = 120;
export const RETO_RATE_V1 = 'reto.ritmo.v1';
export const RETO_FIXED_RATE = 'reto.ritmo.v2';
export const RETO_SKILLS = {contar: 'Contar', sigue: 'Qué sigue', antes: 'Qué va antes', serie: 'Contar de 2 en 2, de 5 en 5 o de 10 en 10', mayor: 'Mayor', menor: 'Menor', formar: 'Formar con grupos de diez', falta: 'Completar'};
// Orden fijo de habilidades dentro de cada ciclo (ficha, sección 6).
const CYCLES = {
  1: ['contar', 'sigue', 'mayor', 'falta', 'antes', 'contar', 'menor', 'falta'],
  2: ['contar', 'sigue', 'mayor', 'formar', 'antes', 'falta', 'menor', 'serie'],
  3: ['formar', 'sigue', 'mayor', 'serie', 'antes', 'falta', 'menor', 'formar'],
  4: ['formar', 'sigue', 'mayor', 'serie', 'antes', 'falta', 'menor', 'serie'],
};
export const retoCycle = (level) => [...CYCLES[level]];

// Opciones de quien aplica. Lo debatible lo decide la docente o la familia; estos son los valores por omisión.
export const RETO_DEFAULTS = Object.freeze({clock: true, feedback: 'signal', company: 'solo'});
const FEEDBACK = ['signal', 'none', 'full'], COMPANY = ['solo', 'virtual', 'team'];
export function retoConfig(raw = {}) {
  return {clock: raw.clock === undefined ? true : raw.clock === true, feedback: FEEDBACK.includes(raw.feedback) ? raw.feedback : 'signal', company: COMPANY.includes(raw.company) ? raw.company : 'solo'};
}
// Regla de serie: sólo se comparan retos con la misma matriz, nivel, modalidad y configuración.
export function retoSeriesKey(level, config, mode = 'pantalla', rateId = RETO_FIXED_RATE) {
  const c = retoConfig(config);
  const parts = [RETO_MATRIX, `N${level}`, mode, c.clock ? 'reloj' : 'sin-reloj', c.feedback, c.company];
  if (c.clock && rateId === RETO_FIXED_RATE) parts.push(rateId);
  return parts.join('|');
}

function seeded(seed) {
  let t = seed >>> 0;
  return () => { t = (t + 0x6d2b79f5) >>> 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
const crossesTen = (kind, a, answer) => (kind === 'sigue' ? answer % 10 === 0 : a % 10 === 0);
const swapped = (a, b) => a >= 10 && b >= 10 && (a % 10) * 10 + Math.floor(a / 10) === b;

function draw(level, skill, cycle, rng) {
  const hard = level >= 3;
  if (skill === 'sigue' || skill === 'antes') {
    // De 1 en 1. En N3 y N4, uno de cada tres cruza una decena; los demás, no.
    const cross = hard && cycle % 3 === 1;
    return makeBasesOfKind(level, skill, rng, (a, b, answer) => b === 1 && (!hard || crossesTen(skill, a, answer) === cross));
  }
  if (skill === 'serie') {
    const kind = level === 4 && cycle % 2 === 1 ? 'antes' : 'sigue';
    return makeBasesOfKind(level, kind, rng, (a, b) => b > 1);
  }
  if (skill === 'mayor' || skill === 'menor') {
    // En N4, uno de cada tres compara cifras invertidas (47 y 74).
    const twist = level === 4 && cycle % 3 === 2;
    return makeBasesOfKind(level, skill, rng, (a, b) => level < 4 || swapped(a, b) === twist);
  }
  return makeBasesOfKind(level, skill, rng);
}

const same = (x, y) => x && y && x.kind === y.kind && x.a === y.a && x.b === y.b;

function build(level, week, previous, seed = level * 1000003 + week * 7919 + 17) {
  const rng = seeded(seed), cycle = CYCLES[level], items = [], seen = new Set();
  for (let position = 0; position < RETO_ITEMS_CLOCK; position++) {
    const skill = cycle[position % RETO_CYCLE], c = Math.floor(position / RETO_CYCLE);
    let q = null;
    for (let tries = 0; tries < 200; tries++) {
      const candidate = draw(level, skill, c, rng);
      if (!candidate) continue;
      // Sin repetidos en la forma y sin repetir el reto de la misma posición de la semana anterior.
      // En N1 hay pocos retos distintos de comparar y completar: tras muchos intentos se permite repetir.
      const key = `${candidate.kind}:${candidate.a}:${candidate.b}`;
      const fresh = !seen.has(key) && !same(candidate, previous?.[position]);
      if (fresh || tries > 150) { q = candidate; seen.add(key); break; }
    }
    if (!q) throw Error(`No se pudo generar el reto ${position + 1} del nivel ${level}.`);
    // Se responde escribiendo el número; al comparar se toca uno de los cuatro mostrados.
    const choice = q.kind === 'mayor' || q.kind === 'menor';
    items.push({position, skill, kind: q.kind, a: q.a, b: q.b, answer: q.answer, level, ...(choice ? {options: q.options} : {})});
  }
  return items;
}

// Forma de una semana. Determinista: mismo nivel y semana, misma forma en cualquier dispositivo.
// Las semanas se generan en orden para cumplir la regla de la semana anterior.
const cache = new Map();
export function retoForm(level, week, config = {}) {
  if (![1, 2, 3, 4].includes(level) || !Number.isInteger(week) || week < 1 || week > 520) throw Error('Nivel o semana no válidos.');
  const start = [...Array(week + 1).keys()].reverse().find((w) => w === 0 || cache.has(`${level}:${w}`));
  let previous = start ? cache.get(`${level}:${start}`) : null;
  for (let w = start + 1; w <= week; w++) { previous = build(level, w, previous); cache.set(`${level}:${w}`, previous); }
  const items = cache.get(`${level}:${week}`).map((q) => ({...q, ...(q.options ? {options: [...q.options]} : {})}));
  return retoConfig(config).clock ? items : items.slice(0, RETO_ITEMS_FREE);
}

// Colocación (ficha, sección 13): en la semana 0, la forma de 24 retos sin reloj de cada nivel. Tiene su
// propia semilla y su propia memoria: no altera las formas semanales ni depende de ellas.
const placementCache = new Map();
export function retoPlacementForm(level) {
  if (![1, 2, 3, 4].includes(level)) throw Error('Nivel no válido.');
  if (!placementCache.has(level)) placementCache.set(level, build(level, 0, null, level * 2750159 + 4099).slice(0, RETO_ITEMS_FREE));
  return placementCache.get(level).map((q) => ({...q, ...(q.options ? {options: [...q.options]} : {})}));
}
// Retos de una partida: la forma de la semana o, en la semana 0, la de colocación.
export const retoItems = (level, week, config = {}) => (week === 0 ? retoPlacementForm(level) : retoForm(level, week, config));

// Tres retos de ensayo antes del primero (ficha, sección 9): con corrección y sin contar. Uno de escribir,
// uno de tocar un número (mayor) y otro de escribir, para conocer las dos formas de responder. Salen de
// otra semilla y no repiten ningún reto de la forma de esa semana.
export function retoTrial(level, week) {
  const form = week === 0 ? retoPlacementForm(level) : retoForm(level, week), taken = new Set(form.map((q) => `${q.kind}:${q.a}:${q.b}`));
  const rng = seeded(level * 15485863 + week * 104729 + 31337), cycle = CYCLES[level], items = [];
  for (const skill of [cycle[0], 'mayor', cycle[1]]) {
    let q = null;
    for (let tries = 0; tries < 200 && !q; tries++) {
      const candidate = draw(level, skill, 0, rng);
      if (candidate && (!taken.has(`${candidate.kind}:${candidate.a}:${candidate.b}`) || tries > 150)) q = candidate;
    }
    if (!q) throw Error(`No se pudo generar el ensayo del nivel ${level}.`);
    taken.add(`${q.kind}:${q.a}:${q.b}`);
    const choice = q.kind === 'mayor' || q.kind === 'menor';
    items.push({position: items.length, trial: true, skill, kind: q.kind, a: q.a, b: q.b, answer: q.answer, level, ...(choice ? {options: q.options} : {})});
  }
  return items;
}

export function validRetoItem(q) {
  if (!q || !BASES_KINDS.includes(q.kind) || !Object.hasOwn(RETO_SKILLS, q.skill) || ![1, 2, 3, 4].includes(q.level)) return false;
  if (![q.a, q.b, q.answer, q.position].every(Number.isInteger) || q.position < 0 || q.position >= RETO_ITEMS_CLOCK) return false;
  if (q.answer !== basesAnswer(q.kind, q.a, q.b) || q.answer < 0 || q.answer > BASES_LIMITS[q.level - 1]) return false;
  if (q.kind === 'mayor' || q.kind === 'menor') return validBasesQuestion(q);
  return q.options === undefined;
}

// Opciones que la docente fija para su grupo: reloj y corrección. `null`: el grupo no fija nada y cada
// dispositivo usa sus propias opciones. El nivel no es del grupo: lo decide la colocación o la persona adulta.
export function retoGroupOptions(x) {
  if (x === null || x === undefined) return null;
  if (typeof x !== 'object' || Array.isArray(x) || Object.keys(x).length !== 2 || typeof x.clock !== 'boolean' || !FEEDBACK.includes(x.feedback))
    throw Error('Las opciones del reto para el grupo no son válidas.');
  return {clock: x.clock, feedback: x.feedback};
}

// Semana de calendario, de lunes a domingo, contada desde el lunes 4 de enero de 2027 (semana 1).
// Sirve para proponer la forma; la docente puede fijar otra.
export function retoWeek(date = new Date()) {
  const local = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.max(1, Math.floor((local - Date.UTC(2027, 0, 4)) / 604800000) + 1);
}

const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

// Resultados de un reto. `responses`: [{position, skill, correct, ms, interrupted}] en el orden respondido;
// `correct` es la primera respuesta. `elapsedMs`: tiempo transcurrido con reloj (se detiene a los dos minutos).
export function retoScore(responses, config = {}, elapsedMs = null, rateId = RETO_FIXED_RATE) {
  const c = retoConfig(config), list = Array.isArray(responses) ? responses.filter((r) => r && Number.isInteger(r.position)) : [];
  const answered = list.length, correct = list.filter((r) => r.correct === true).length, interrupted = list.filter((r) => r.interrupted === true).length;
  // Con reloj, los minutos son los del reto; sin reloj, el tiempo sumado hasta la primera respuesta
  // de cada reto no interrumpido, incluidos los errores.
  const timed = list.filter((r) => !r.interrupted && Number.isFinite(r.ms) && r.ms >= 0);
  // Los registros con reloj de la primera versión usaban el tiempo transcurrido.
  const legacyClock = c.clock && rateId === RETO_RATE_V1;
  const duration = RETO_SECONDS * 1000;
  const clockMs = legacyClock && Number.isFinite(elapsedMs) && elapsedMs > 0 ? Math.min(duration, elapsedMs) : duration;
  const ms = c.clock ? clockMs : timed.reduce((sum, r) => sum + r.ms, 0);
  const rateCorrect = c.clock ? correct : timed.filter((r) => r.correct === true).length;
  const profile = {};
  for (const r of list) { const p = profile[r.skill] ||= {correct: 0, answered: 0}; p.answered++; if (r.correct === true) p.correct++; }
  let status = 'completa';
  if (interrupted > 3) status = 'interrumpida';
  else if (!c.clock && answered < 20) status = 'incompleta';
  else if (c.clock && answered === 0) status = 'incompleta';
  return {
    status, answered, correct, interrupted,
    ritmo: {id: c.clock && !legacyClock ? RETO_FIXED_RATE : RETO_RATE_V1, value: ms > 0 ? round(rateCorrect / (ms / 60000)) : null, numerator: rateCorrect, minutes: round(ms / 60000, 3)},
    precision: {id: 'reto.precision.v1', value: answered ? round(correct / answered, 3) : null, numerator: correct, denominator: answered},
    perfil: {id: 'reto.perfil.v1', value: profile},
  };
}

// Colocación (provisional): forma de 24 sin reloj; con 20 o más se pasa al nivel siguiente.
// El nivel de seguimiento es el primero en que se queda por debajo de 20.
export const RETO_PLACEMENT_CUT = 20;
export function retoPlacement(correctByLevel) {
  for (let level = 1; level <= 4; level++) {
    const n = correctByLevel?.[level];
    if (!Number.isInteger(n)) return {level, decided: false};
    if (n < RETO_PLACEMENT_CUT) return {level, decided: true};
  }
  return {level: 4, decided: true};
}
