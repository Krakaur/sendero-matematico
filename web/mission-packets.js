import {validEnrollment} from './enrollment.js';
// Mission M02, "Preparar paquetes para compartir": equal groups with a remainder whose
// meaning depends on the question. No clock and no rivals. The evidence describes this
// activity only; it is not a measure of general ability.
export const MISSION_SCHEMA = 'sendero.mission.packets.v1';
export const MISSION_REPORT_SCHEMA = 'sendero.mission-report.v1';
// Rows of the curricular matrix this mission draws on. A partial match, not full coverage.
export const MISSION_REFERENCES = ['F3-G2-C03', 'F4-G3-C03', 'F4-G4-C03'];
export const ROUND_COUNT = 4;
export const KINDS = ['completos', 'todos', 'sobran'];
export const ROLES = {
  resto: 'Reto con resto',
  'misma-cantidad': 'Mismas cantidades, otra pregunta',
  exacto: 'Reparto exacto',
  nueva: 'Situación nueva',
};
// Bands of quantities. They are not school grades.
const LEVELS = {
  1: {sizes: [2, 3, 4, 5], groups: [2, 5]},
  2: {sizes: [3, 4, 5, 6], groups: [3, 7]},
  3: {sizes: [4, 5, 6, 7, 8, 9], groups: [3, 6]},
};
export const MISSION_LEVELS = Object.keys(LEVELS).map(Number);

export const CONTEXTS = {
  sobres: {
    items: 'semillas', item: 'semilla', boxes: 'sobres', box: 'sobre', feminine: true, theBoxes: 'los sobres',
    full: 'llenos', partial: 'incompleto', otherBox: 'otro sobre',
    story: (t, s) => `Luma prepara sobres de semillas para las familias del bosque. Tiene ${t} semillas. En cada sobre caben ${s}.`,
    ask: {
      completos: '¿Cuántos sobres llenos puede entregar?',
      todos: 'Todas las semillas deben viajar. ¿Cuántos sobres necesita?',
      sobran: 'Si solo entrega sobres llenos, ¿cuántas semillas quedan sin sobre?',
    },
    fill: 'Llenar un sobre', keep: 'guardan', fits: 'llenan', allIn: 'Para que viajen todas', allMust: 'todas las semillas deben viajar',
    notFull: 'Uno de esos sobres no se llena.', onePartial: 'Un sobre quedó incompleto.', more: 'Todavía se puede llenar otro sobre.',
  },
  cajas: {
    items: 'frutos', item: 'fruto', boxes: 'cajas', box: 'caja', feminine: false, theBoxes: 'las cajas',
    full: 'llenas', partial: 'incompleta', otherBox: 'otra caja',
    story: (t, s) => `La cosecha dejó ${t} frutos. En cada caja caben ${s}.`,
    ask: {
      completos: '¿Cuántas cajas llenas salen al mercado?',
      todos: 'Hay que guardar todos los frutos. ¿Cuántas cajas hacen falta?',
      sobran: 'Si solo salen cajas llenas, ¿cuántos frutos se quedan fuera?',
    },
    fill: 'Llenar una caja', keep: 'guardan', fits: 'llenan', allIn: 'Para guardarlos todos', allMust: 'hay que guardar todos los frutos',
    notFull: 'Una de esas cajas no se llena.', onePartial: 'Una caja quedó incompleta.', more: 'Todavía se puede llenar otra caja.',
  },
  lanchas: {
    items: 'exploradores', item: 'explorador', boxes: 'lanchas', box: 'lancha', feminine: false, theBoxes: 'las lanchas',
    full: 'llenas', partial: 'incompleta', otherBox: 'otra lancha',
    story: (t, s) => `${t} exploradores quieren cruzar el río. En cada lancha caben ${s}.`,
    ask: {
      completos: '¿Cuántas lanchas salen llenas?',
      todos: 'Todos deben cruzar. ¿Cuántas lanchas se necesitan?',
      sobran: 'Si primero salen las lanchas llenas, ¿cuántos exploradores esperan en la orilla?',
    },
    fill: 'Llenar una lancha', keep: 'llevan', fits: 'llenan', allIn: 'Para que crucen todos', allMust: 'todos deben cruzar',
    notFull: 'Una de esas lanchas no se llena.', onePartial: 'Una lancha quedó incompleta.', more: 'Todavía se puede llenar otra lancha.',
  },
  collares: {
    items: 'cuentas', item: 'cuenta', boxes: 'collares', box: 'collar', feminine: true, theBoxes: 'los collares',
    full: 'completos', partial: 'incompleto', otherBox: 'otro collar',
    story: (t, s) => `Hay ${t} cuentas de colores. Cada collar lleva ${s} cuentas.`,
    ask: {
      completos: '¿Cuántos collares completos se pueden armar?',
      sobran: 'Después de armar los collares completos, ¿cuántas cuentas quedan sueltas?',
    },
    fill: 'Armar un collar', keep: 'usan', fits: 'completan',
    notFull: 'Uno de esos collares no se completa.', onePartial: 'Un collar quedó incompleto.', more: 'Todavía se puede armar otro collar.',
  },
};

export const CATEGORY_LABELS = {
  correct: 'Correcta',
  'quotient-only': 'Contó los recipientes llenos y dejó fuera lo que sobraba',
  'rounded-up': 'Contó como lleno un recipiente incompleto',
  'remainder-as-answer': 'Respondió con lo que sobra',
  'quotient-as-remainder': 'Respondió con los recipientes llenos',
  complement: 'Respondió con lo que falta para completar otro',
  'added-one': 'Añadió un recipiente sin que sobrara nada',
  other: 'Otra respuesta',
};

function randomSource(seed) {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}
const int = (next, lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
function shuffled(list, next) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// Quantities are chosen so that the usual wrong answers are different numbers: the
// quotient, the quotient plus one, the remainder and what is missing for another group.
function withRemainder(next, level, avoid) {
  const {sizes, groups} = LEVELS[level];
  for (let n = 0; n < 400; n++) {
    const size = sizes[int(next, 0, sizes.length - 1)];
    const q = int(next, groups[0], groups[1]);
    const r = int(next, 1, size - 1);
    if (r === q || r === q + 1 || size - r === q) continue;
    const total = q * size + r;
    if (avoid.some((a) => a.total === total && a.size === size)) continue;
    return {total, size};
  }
  throw Error('No se pudo preparar la misión.');
}
function withoutRemainder(next, level, avoid) {
  const {sizes, groups} = LEVELS[level];
  for (let n = 0; n < 400; n++) {
    const size = sizes[int(next, 0, sizes.length - 1)];
    const total = int(next, groups[0], groups[1]) * size;
    if (avoid.some((a) => a.total === total && a.size === size)) continue;
    return {total, size};
  }
  throw Error('No se pudo preparar la misión.');
}
export function missionRounds(level, seed) {
  if (!Object.hasOwn(LEVELS, level) || !Number.isInteger(seed) || seed < 0 || seed > 4294967295)
    throw Error('Misión no válida.');
  const next = randomSource(seed);
  const [c1, c2, c3] = shuffled(Object.keys(CONTEXTS), next);
  let [k1, k2] = shuffled(Object.keys(CONTEXTS[c1].ask), next);
  const has = (context, kind) => Object.hasOwn(CONTEXTS[context].ask, kind);
  // A round where the remainder forces another container must always be present.
  if (!has(c3, 'todos') && k1 !== 'todos' && k2 !== 'todos') k2 = 'todos';
  const missing = KINDS.filter((k) => k !== k1 && k !== k2 && has(c3, k));
  const k4 = missing.includes('todos') ? 'todos' : missing[0] ?? shuffled(Object.keys(CONTEXTS[c3].ask).filter((k) => k !== k2), next)[0];
  const k3 = shuffled(Object.keys(CONTEXTS[c2].ask), next)[0];
  const a = withRemainder(next, level, []);
  const e = withoutRemainder(next, level, [a]);
  const d = withRemainder(next, level, [a]);
  const rem = {role: 'resto', context: c1, kind: k1, ...a};
  const same = {role: 'misma-cantidad', context: c1, kind: k2, ...a};
  const exact = {role: 'exacto', context: c2, kind: k3, ...e};
  const fresh = {role: 'nueva', context: c3, kind: k4, ...d};
  return int(next, 0, 1) ? [exact, rem, same, fresh] : [rem, same, exact, fresh];
}
export function facts(round) {
  const q = Math.floor(round.total / round.size);
  const r = round.total % round.size;
  return {
    q,
    r,
    answer: round.kind === 'sobran' ? r : round.kind === 'todos' && r ? q + 1 : q,
    // The arrangement that matches the story: leftovers travel only when all must go.
    model: {full: q, partial: round.kind === 'todos' ? r : 0},
  };
}
export function classify(round, value) {
  const {q, r, answer} = facts(round);
  if (value === answer) return 'correct';
  if (r === 0) return round.kind !== 'sobran' && value === q + 1 ? 'added-one' : 'other';
  if (round.kind === 'todos') return value === q ? 'quotient-only' : value === r ? 'remainder-as-answer' : 'other';
  if (round.kind === 'completos') return value === q + 1 ? 'rounded-up' : value === r ? 'remainder-as-answer' : 'other';
  return value === q ? 'quotient-as-remainder' : value === round.size - r ? 'complement' : 'other';
}
export const looseItems = (round, model) => round.total - model.full * round.size - model.partial;
const sameModel = (a, b) => a.full === b.full && a.partial === b.partial;
export const modelMatches = (round, model) => sameModel(model, facts(round).model);

const blankRecord = () => ({
  phase: 'answer',
  model: {full: 0, partial: 0},
  opened: false,
  support: false,
  attempts: [],
  checks: [],
  solutionShown: false,
  events: [],
});
export function newMission(level, seed) {
  missionRounds(level, seed);
  return {
    schema: MISSION_SCHEMA,
    id: crypto.randomUUID(),
    level,
    seed,
    index: 0,
    startedAt: new Date().toISOString(),
    completedAt: null,
    records: Array.from({length: ROUND_COUNT}, blankRecord),
  };
}
export const currentRound = (session) => missionRounds(session.level, session.seed)[session.index];
export const tableVisible = (record) => record.opened || record.support || record.phase !== 'answer';

function log(record, event) {
  if (record.events.length < 240) record.events.push(event);
}
export function applyMissionAction(session, action) {
  if (!session || session.completedAt || !action) return false;
  const record = session.records[session.index];
  const round = currentRound(session);
  const model = record.model;
  const building = ['answer', 'show'].includes(record.phase) && tableVisible(record);
  switch (action.type) {
    case 'open':
      if (record.phase !== 'answer' || record.opened) return false;
      record.opened = true;
      log(record, {type: 'open'});
      return true;
    case 'fill':
      if (!building || model.partial || looseItems(round, model) < round.size) return false;
      model.full++;
      log(record, {type: 'fill'});
      return true;
    case 'partial': {
      const loose = looseItems(round, model);
      if (!building || model.partial || loose < 1 || loose >= round.size) return false;
      model.partial = loose;
      log(record, {type: 'partial'});
      return true;
    }
    case 'undo':
      if (!building || (!model.partial && !model.full)) return false;
      if (model.partial) model.partial = 0;
      else model.full--;
      log(record, {type: 'undo'});
      return true;
    case 'answer': {
      const value = action.value;
      if (record.phase !== 'answer' || !Number.isInteger(value) || value < 0 || value > 99) return false;
      if (record.attempts.some((a) => a.value === value)) return false;
      const category = classify(round, value);
      record.attempts.push({value, category, opened: record.opened, model: {...model}});
      log(record, {type: 'answer', value});
      if (category === 'correct') record.phase = modelMatches(round, model) ? 'done' : 'show';
      else if (record.attempts.length === 1) {
        // The table is offered after a first wrong answer; the teacher sees it as support.
        record.support = true;
        log(record, {type: 'support'});
      } else {
        record.solutionShown = true;
        record.model = {...facts(round).model};
        record.phase = 'done';
        log(record, {type: 'solution'});
      }
      return true;
    }
    case 'check': {
      if (record.phase !== 'show') return false;
      const correct = modelMatches(round, model);
      record.checks.push({...model, correct});
      log(record, {type: 'check'});
      if (correct) record.phase = 'done';
      else if (record.checks.length === 2) {
        record.model = {...facts(round).model};
        record.phase = 'done';
        log(record, {type: 'model-shown'});
      }
      return true;
    }
    case 'next':
      if (record.phase !== 'done') return false;
      if (session.index === ROUND_COUNT - 1) session.completedAt = new Date().toISOString();
      else session.index++;
      return true;
  }
  return false;
}

// What a teacher can read from one round, kept as separate observations.
export function roundEvidence(round, record) {
  const first = record.attempts[0];
  const last = record.attempts.at(-1);
  const solved = last?.category === 'correct';
  const answer = !first
    ? 'sin-observacion'
    : first.category === 'correct'
      ? first.opened ? 'con-mesa' : 'independiente'
      : solved ? 'tras-revision' : record.solutionShown ? 'no-resuelto' : 'en-proceso';
  const construction = solved && modelMatches(round, last.model)
    ? 'coincide'
    : record.checks[0]?.correct
      ? 'coincide'
      : record.checks.at(-1)?.correct
        ? 'ajustada'
        : record.checks.length === 2 ? 'no-coincide' : 'sin-observacion';
  return {answer, construction, firstError: first && first.category !== 'correct' ? first.category : null};
}
export const ANSWER_LABELS = {
  independiente: 'Sin ayuda',
  'con-mesa': 'Con la mesa',
  'tras-revision': 'Tras revisar',
  'no-resuelto': 'No resuelto',
  'en-proceso': 'En proceso',
  'sin-observacion': 'Sin observación',
};
export const CONSTRUCTION_LABELS = {
  coincide: 'La mesa coincide con la historia',
  ajustada: 'La mesa coincidió después de una orientación',
  'no-coincide': 'La mesa no coincidió; se mostró el arreglo',
  'sin-observacion': 'Sin construcción observada',
};
export function missionSummary(session) {
  const rounds = missionRounds(session.level, session.seed);
  const summary = {done: 0, independiente: 0, 'con-mesa': 0, 'tras-revision': 0, 'no-resuelto': 0, coincide: 0};
  session.records.forEach((record, i) => {
    if (record.phase !== 'done') return;
    summary.done++;
    const e = roundEvidence(rounds[i], record);
    if (Object.hasOwn(summary, e.answer)) summary[e.answer]++;
    if (e.construction === 'coincide') summary.coincide++;
  });
  return summary;
}
// Group reading by kind of question. Counts rounds, not people, and keeps its denominator.
export function missionReading(groups) {
  const rows = {};
  for (const group of groups)
    for (const session of group.missions) {
      const rounds = missionRounds(session.level, session.seed);
      session.records.forEach((record, i) => {
        if (record.phase !== 'done') return;
        const round = rounds[i];
        const key = facts(round).r ? round.kind : 'exacto';
        const row = (rows[key] ??= {rounds: 0, profiles: new Set(), independiente: 0, 'con-mesa': 0, 'tras-revision': 0, 'no-resuelto': 0, errors: {}});
        const e = roundEvidence(round, record);
        row.rounds++;
        row.profiles.add(group.profile);
        if (Object.hasOwn(row, e.answer)) row[e.answer]++;
        if (e.firstError) row.errors[e.firstError] = (row.errors[e.firstError] || 0) + 1;
      });
    }
  return Object.fromEntries(Object.entries(rows).map(([key, row]) => [key, {...row, profiles: row.profiles.size}]));
}

const isInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
function validModel(round, model) {
  if (!model || typeof model !== 'object' || Object.keys(model).some((k) => !['full', 'partial', 'correct'].includes(k))) return false;
  const {q, r} = facts(round);
  if (!isInt(model.full, 0, q) || !isInt(model.partial, 0, round.size - 1)) return false;
  return model.partial === 0 || (model.full === q && model.partial === r);
}
const EVENTS = ['open', 'fill', 'partial', 'undo', 'answer', 'support', 'solution', 'check', 'model-shown'];
export function validMission(session) {
  try {
    if (
      !session || session.schema !== MISSION_SCHEMA || typeof session.id !== 'string' || !session.id || session.id.length > 80 ||
      !isInt(session.index, 0, ROUND_COUNT - 1) || !Array.isArray(session.records) || session.records.length !== ROUND_COUNT ||
      !Number.isFinite(Date.parse(session.startedAt)) || (session.completedAt !== null && !Number.isFinite(Date.parse(session.completedAt))) ||
      (session.enrollment !== undefined && !validEnrollment(session.enrollment))
    ) return false;
    const rounds = missionRounds(session.level, session.seed);
    if (session.completedAt && session.index !== ROUND_COUNT - 1) return false;
    return session.records.every((record, i) => {
      const round = rounds[i];
      if (
        !record || !['answer', 'show', 'done'].includes(record.phase) || typeof record.opened !== 'boolean' ||
        typeof record.support !== 'boolean' || typeof record.solutionShown !== 'boolean' || !validModel(round, record.model) ||
        !Array.isArray(record.attempts) || record.attempts.length > 2 || !Array.isArray(record.checks) || record.checks.length > 2 ||
        !Array.isArray(record.events) || record.events.length > 240
      ) return false;
      if (!record.events.every((e) => e && EVENTS.includes(e.type) && (e.value === undefined || isInt(e.value, 0, 99)) && Object.keys(e).every((k) => ['type', 'value'].includes(k)))) return false;
      if (!record.attempts.every((a) => a && isInt(a.value, 0, 99) && a.category === classify(round, a.value) && typeof a.opened === 'boolean' && validModel(round, a.model))) return false;
      if (new Set(record.attempts.map((a) => a.value)).size !== record.attempts.length) return false;
      if (record.attempts.slice(0, -1).some((a) => a.category === 'correct')) return false;
      if (!record.checks.every((c) => validModel(round, c) && c.correct === modelMatches(round, c))) return false;
      if (record.checks.slice(0, -1).some((c) => c.correct)) return false;
      const solved = record.attempts.at(-1)?.category === 'correct';
      const failed = record.attempts.length === 2 && !solved;
      if (record.support !== (record.attempts.length > 0 && record.attempts[0].category !== 'correct')) return false;
      if (record.solutionShown !== failed) return false;
      if (record.checks.length && !solved) return false;
      const shown = record.checks.at(-1)?.correct || record.checks.length === 2;
      const expected = failed || (solved && (shown || modelMatches(round, record.attempts.at(-1).model))) ? 'done' : solved ? 'show' : 'answer';
      if (record.phase !== expected) return false;
      if (record.phase === 'done' && !modelMatches(round, record.model)) return false;
      if (i < session.index && record.phase !== 'done') return false;
      if (session.completedAt && record.phase !== 'done') return false;
      if (i > session.index && (record.phase !== 'answer' || record.opened || record.attempts.length || record.events.length || record.model.full || record.model.partial)) return false;
      return true;
    });
  } catch {
    return false;
  }
}
const canonical = (x) =>
  Array.isArray(x)
    ? x.map(canonical)
    : x && typeof x === 'object'
      ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, canonical(x[k])]))
      : x;
// Teacher-side merge of reports received as files. Identical copies count once.
export function mergeMissionReports(existing = [], incoming = []) {
  if (!Array.isArray(existing) || !Array.isArray(incoming)) throw Error('Informes de misiones no válidos.');
  const groups = new Map();
  let count = 0;
  for (const group of [...existing, ...incoming]) {
    if (
      !group || typeof group.profile !== 'string' || !/^[a-zA-Z0-9-]{1,60}$/.test(group.profile) ||
      !Array.isArray(group.missions) || group.missions.some((s) => !s.completedAt || !validMission(s))
    ) throw Error('Informe de misiones no válido.');
    if (!groups.has(group.profile)) groups.set(group.profile, new Map());
    const records = groups.get(group.profile);
    for (const mission of group.missions) {
      const old = records.get(mission.id);
      if (old && JSON.stringify(canonical(old)) !== JSON.stringify(canonical(mission)))
        throw Error('Una misión recibida tiene cambios incompatibles. Se conserva el registro anterior.');
      if (!old) {
        if (++count > 5000) throw Error('Demasiadas misiones para este perfil docente.');
        records.set(mission.id, structuredClone(mission));
      }
    }
  }
  return [...groups].map(([profile, records]) => ({profile, missions: [...records.values()]}));
}
