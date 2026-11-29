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
// Teacher-facing only: naming the role before answering would give the answer away.
export const ROLES = {
  resto: 'Con resto',
  'misma-cantidad': 'Mismas cantidades, otra pregunta',
  exacto: 'Sin resto',
  nueva: 'Situación nueva',
};
// Bands of quantities. They are not school grades. Each level is larger than the previous one
// and every total fits on the dot table.
const LEVELS = {
  1: {sizes: [2, 3, 4, 5], groups: [2, 5]},
  2: {sizes: [3, 4, 5, 6], groups: [3, 7]},
  3: {sizes: [4, 5, 6, 7, 8, 9], groups: [5, 9]},
};
export const MISSION_LEVELS = Object.keys(LEVELS).map(Number);

// Several phrasings per question so that no single word («llenos», «sobran», «todas») is
// tied to one operation. None of them presupposes that something is left over.
export const CONTEXTS = {
  sobres: {
    items: 'semillas', item: 'semilla', boxes: 'sobres', box: 'sobre', feminine: true, theBoxes: 'los sobres',
    full: 'llenos', partial: 'incompleto', otherBox: 'otro sobre',
    story: (t, s) => `Luma prepara sobres de semillas para las familias del bosque. Tiene ${t} semillas. En cada sobre caben ${s}.`,
    ask: {
      completos: [
        () => '¿Cuántos sobres llenos puede entregar Luma?',
        (t, s) => `Luma solo entrega sobres que tengan ${s} semillas. ¿Cuántos sobres entrega?`,
        () => 'Un sobre a medias no se entrega. ¿Cuántos sobres puede entregar Luma?',
      ],
      todos: [
        () => 'Luma quiere guardar todas las semillas en sobres. ¿Cuántos sobres necesita?',
        () => 'Ninguna semilla puede quedar fuera de un sobre. ¿Cuántos sobres usa Luma?',
        () => '¿Cuántos sobres necesita Luma para guardar todas sus semillas?',
      ],
      sobran: [
        () => 'Si Luma solo entrega sobres llenos, ¿cuántas semillas se quedan sin sobre?',
        () => 'Luma llena todos los sobres que puede. ¿Cuántas semillas le sobran?',
        () => 'Luma llena todos los sobres que puede y pone en un frasco las semillas que no entraron. ¿Cuántas semillas van al frasco?',
      ],
    },
    fill: 'Llenar un sobre', keep: 'guardan', fits: 'llenan', allIn: 'Para guardarlas todas', allMust: 'hay que guardarlas todas',
    notFull: 'Uno de esos sobres no se llena.', onePartial: 'Un sobre quedó incompleto.', more: 'Todavía se puede llenar otro sobre.',
  },
  cajas: {
    items: 'naranjas', item: 'naranja', boxes: 'cajas', box: 'caja', feminine: true, theBoxes: 'las cajas',
    full: 'llenas', partial: 'incompleta', otherBox: 'otra caja',
    story: (t, s) => `En la huerta cosecharon ${t} naranjas. En cada caja caben ${s}.`,
    ask: {
      completos: [
        () => 'Al mercado solo van cajas llenas. ¿Cuántas cajas van al mercado?',
        () => '¿Cuántas cajas se pueden llenar por completo?',
        (t, s) => `Una caja se vende solo si lleva ${s} naranjas. ¿Cuántas cajas se pueden vender?`,
      ],
      todos: [
        () => 'Hay que guardar todas las naranjas en cajas. ¿Cuántas cajas hacen falta?',
        () => '¿Cuántas cajas se necesitan para que ninguna naranja se quede fuera?',
        () => 'Ninguna naranja se puede quedar en el suelo. ¿Cuántas cajas se usan?',
      ],
      sobran: [
        () => 'Si solo se mandan cajas llenas, ¿cuántas naranjas se quedan fuera?',
        () => 'Llenan todas las cajas que pueden. ¿Cuántas naranjas sobran?',
        () => 'Las naranjas que no completan una caja se quedan en la canasta. ¿Cuántas naranjas quedan en la canasta?',
      ],
    },
    fill: 'Llenar una caja', keep: 'guardan', fits: 'llenan', allIn: 'Para guardarlas todas', allMust: 'hay que guardarlas todas',
    notFull: 'Una de esas cajas no se llena.', onePartial: 'Una caja quedó incompleta.', more: 'Todavía se puede llenar otra caja.',
  },
  lanchas: {
    items: 'exploradores', item: 'explorador', boxes: 'lanchas', box: 'lancha', feminine: false, theBoxes: 'las lanchas',
    full: 'llenas', partial: 'incompleta', otherBox: 'otra lancha',
    story: (t, s) => `${t} exploradores quieren cruzar el río. En cada lancha caben ${s}.`,
    ask: {
      completos: [
        () => '¿Cuántas lanchas pueden salir llenas?',
        (t, s) => `Una lancha solo sale cuando lleva ${s} exploradores. ¿Cuántas lanchas salen?`,
        () => '¿Cuántas lanchas se pueden llenar por completo?',
      ],
      todos: [
        () => 'Todos los exploradores tienen que cruzar. ¿Cuántas lanchas se necesitan?',
        () => '¿Cuántas lanchas se necesitan para que nadie se quede en la orilla?',
        () => 'Nadie puede quedarse sin cruzar. ¿Cuántas lanchas hacen falta?',
      ],
      sobran: [
        () => 'Si solo salen lanchas llenas, ¿cuántos exploradores esperan en la orilla?',
        () => 'Primero salen todas las lanchas que se pueden llenar. ¿Cuántos exploradores se quedan esperando?',
        () => 'Las lanchas solo salen llenas. ¿Cuántos exploradores no alcanzan lugar?',
      ],
    },
    fill: 'Llenar una lancha', keep: 'llevan', fits: 'llenan', allIn: 'Para que crucen todos', allMust: 'todos tienen que cruzar',
    notFull: 'Una de esas lanchas no se llena.', onePartial: 'Una lancha quedó incompleta.', more: 'Todavía se puede llenar otra lancha.',
  },
  collares: {
    items: 'cuentas', item: 'cuenta', boxes: 'collares', box: 'collar', feminine: true, theBoxes: 'los collares',
    full: 'completos', partial: 'incompleto', otherBox: 'otro collar',
    story: (t, s) => `Hay ${t} cuentas de colores. Cada collar lleva ${s} cuentas.`,
    ask: {
      completos: [
        () => '¿Cuántos collares completos se pueden armar?',
        () => '¿Cuántos collares se pueden terminar?',
        (t, s) => `Un collar está listo cuando tiene ${s} cuentas. ¿Cuántos collares quedan listos?`,
      ],
      sobran: [
        () => 'Después de armar los collares completos, ¿cuántas cuentas quedan sueltas?',
        () => 'Arman todos los collares completos que pueden. ¿Cuántas cuentas sobran?',
        () => 'Las cuentas que no completan un collar se guardan en una bolsita. ¿Cuántas cuentas van a la bolsita?',
      ],
    },
    fill: 'Armar un collar', keep: 'usan', fits: 'completan',
    notFull: 'Uno de esos collares no se completa.', onePartial: 'Un collar quedó incompleto.', more: 'Todavía se puede armar otro collar.',
  },
};
export const question = (round) => {
  const list = CONTEXTS[round.context].ask[round.kind];
  return list[Math.min(round.phrase ?? 0, list.length - 1)](round.total, round.size);
};

export const CATEGORY_LABELS = {
  correct: 'Correcta',
  'quotient-only': 'Contó los recipientes llenos y dejó fuera lo que sobraba',
  'rounded-up': 'Contó como lleno un recipiente incompleto',
  'remainder-as-answer': 'Respondió con lo que sobra',
  'quotient-as-remainder': 'Respondió con los recipientes llenos',
  complement: 'Respondió con lo que falta para completar otro',
  'added-one': 'Añadió un recipiente sin que sobrara nada',
  'story-number': 'Repitió un número de la historia',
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
const pick = (next, list) => list[int(next, 0, list.length - 1)];
function shuffled(list, next) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// Every number a child could plausibly answer is different from the others and from the
// numbers printed in the story, so each answer has a single reading: the quotient, the
// quotient plus one, the remainder and what is missing for another group.
export function unambiguous(total, size) {
  const q = Math.floor(total / size);
  const r = total % size;
  const answers = r ? [q, q + 1, r, size - r] : [q, q + 1];
  if (new Set(answers).size !== answers.length) return false;
  return !answers.some((n) => n === size || n === total) && (r > 0 || q !== 0);
}
const candidates = new Map();
// Valid quantities of a level, grouped by container size so that a size with many
// combinations (or one that always passes, like 2) does not dominate the draw.
function pool(level, exact) {
  const key = `${level}:${exact}`;
  if (!candidates.has(key)) {
    const {sizes, groups} = LEVELS[level];
    const bySize = [];
    for (const size of sizes) {
      const list = [];
      for (let q = groups[0]; q <= groups[1]; q++)
        for (let r = exact ? 0 : 1; r <= (exact ? 0 : size - 1); r++)
          if (unambiguous(q * size + r, size)) list.push({total: q * size + r, size});
      if (list.length) bySize.push(list);
    }
    candidates.set(key, bySize);
  }
  return candidates.get(key);
}
function draw(next, level, exact, avoid) {
  const bySize = pool(level, exact);
  for (let n = 0; n < 100; n++) {
    const c = pick(next, pick(next, bySize));
    if (!avoid.some((a) => a.total === c.total && a.size === c.size)) return c;
  }
  throw Error('No se pudo preparar la misión.');
}
const cache = new Map();
export function missionRounds(level, seed) {
  if (!Number.isInteger(level) || !Object.hasOwn(LEVELS, level) || !Number.isInteger(seed) || seed < 0 || seed > 4294967295)
    throw Error('Misión no válida.');
  const id = `${level}:${seed}`;
  if (cache.has(id)) return [...cache.get(id)];
  const next = randomSource(seed);
  const [c1, c2, c3] = shuffled(Object.keys(CONTEXTS), next);
  let [k1, k2] = shuffled(Object.keys(CONTEXTS[c1].ask), next);
  const has = (context, kind) => Object.hasOwn(CONTEXTS[context].ask, kind);
  // A round where the remainder forces another container must always be present.
  if (!has(c3, 'todos') && k1 !== 'todos' && k2 !== 'todos') k2 = 'todos';
  const missing = KINDS.filter((k) => k !== k1 && k !== k2 && has(c3, k));
  const k4 = missing.includes('todos') ? 'todos' : missing[0] ?? shuffled(Object.keys(CONTEXTS[c3].ask).filter((k) => k !== k2), next)[0];
  const k3 = shuffled(Object.keys(CONTEXTS[c2].ask), next)[0];
  const a = draw(next, level, false, []);
  const e = draw(next, level, true, [a]);
  // Half of the new situations keep the total and change the size of the container.
  const sameTotal = pool(level, false).flat().filter((c) => c.total === a.total && c.size !== a.size);
  const d = int(next, 0, 1) && sameTotal.length ? pick(next, sameTotal) : draw(next, level, false, [a]);
  const phrase = (context, kind) => int(next, 0, CONTEXTS[context].ask[kind].length - 1);
  const rem = {role: 'resto', context: c1, kind: k1, ...a, phrase: phrase(c1, k1)};
  const same = {role: 'misma-cantidad', context: c1, kind: k2, ...a, phrase: phrase(c1, k2)};
  const exact = {role: 'exacto', context: c2, kind: k3, ...e, phrase: phrase(c2, k3)};
  const fresh = {role: 'nueva', context: c3, kind: k4, ...d, phrase: phrase(c3, k4)};
  const rounds = (int(next, 0, 1) ? [exact, rem, same, fresh] : [rem, same, exact, fresh]).map(Object.freeze);
  if (cache.size > 500) cache.clear();
  cache.set(id, rounds);
  return [...rounds];
}
export function facts(round) {
  const q = Math.floor(round.total / round.size);
  const r = round.total % round.size;
  return {
    q,
    r,
    answer: round.kind === 'sobran' ? r : round.kind === 'todos' && r ? q + 1 : q,
    // The arrangement shown when the solution is shown: leftovers travel only when all must go.
    model: {full: q, partial: round.kind === 'todos' ? r : 0},
  };
}
// Arrangements that represent the story. For full containers or leftovers, q full plus one
// incomplete container holding the remainder is also correct; only «all must go» needs it.
export function acceptedModels(round) {
  const {q, r} = facts(round);
  if (!r) return [{full: q, partial: 0}];
  if (round.kind === 'todos') return [{full: q, partial: r}];
  return [{full: q, partial: 0}, {full: q, partial: r}];
}
export function classify(round, value) {
  const {q, r, answer} = facts(round);
  if (value === answer) return 'correct';
  if (r === 0) {
    if (round.kind === 'sobran') return value === q ? 'quotient-as-remainder' : value === round.size || value === round.total ? 'story-number' : 'other';
    if (value === q + 1) return 'added-one';
  } else if (round.kind === 'todos') {
    if (value === q) return 'quotient-only';
    if (value === r) return 'remainder-as-answer';
  } else if (round.kind === 'completos') {
    if (value === q + 1) return 'rounded-up';
    if (value === r) return 'remainder-as-answer';
  } else {
    if (value === q) return 'quotient-as-remainder';
    if (value === round.size - r) return 'complement';
  }
  return value === round.size || value === round.total ? 'story-number' : 'other';
}
export const looseItems = (round, model) => round.total - model.full * round.size - model.partial;
export const modelMatches = (round, model) => acceptedModels(round).some((m) => m.full === model.full && m.partial === model.partial);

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
// Moves on the table are capped; answers, checks and what the engine did are always logged,
// so the event list replays to the same record.
export const MOVE_CAP = 200;
const MOVES = ['fill', 'partial', 'undo'];
export const movesLeft = (record) => MOVE_CAP - record.events.reduce((n, e) => n + MOVES.includes(e.type), 0);

export function applyMissionAction(session, action) {
  if (!session || session.completedAt || !action) return false;
  const record = session.records[session.index];
  const round = currentRound(session);
  const model = record.model;
  const building = ['answer', 'show'].includes(record.phase) && tableVisible(record) && (!MOVES.includes(action.type) || movesLeft(record) > 0);
  switch (action.type) {
    case 'open':
      if (record.phase !== 'answer' || record.opened) return false;
      record.opened = true;
      record.events.push({type: 'open'});
      return true;
    case 'fill':
      if (!building || model.partial || looseItems(round, model) < round.size) return false;
      model.full++;
      record.events.push({type: 'fill'});
      return true;
    case 'partial': {
      const loose = looseItems(round, model);
      if (!building || model.partial || loose < 1 || loose >= round.size) return false;
      model.partial = loose;
      record.events.push({type: 'partial'});
      return true;
    }
    case 'undo':
      if (!building || (!model.partial && !model.full)) return false;
      if (model.partial) model.partial = 0;
      else model.full--;
      record.events.push({type: 'undo'});
      return true;
    case 'answer': {
      const value = action.value;
      if (record.phase !== 'answer' || !Number.isInteger(value) || value < 0 || value > 99) return false;
      if (record.attempts.some((a) => a.value === value)) return false;
      const category = classify(round, value);
      record.attempts.push({value, category, opened: record.opened, model: {...model}});
      record.events.push({type: 'answer', value});
      const built = modelMatches(round, model);
      if (category === 'correct') record.phase = built ? 'done' : 'show';
      else if (record.attempts.length === 1) {
        // The table is offered after a first wrong answer; the teacher sees it as support.
        record.support = true;
        record.events.push({type: 'support'});
      } else {
        // The solution is shown and the child builds it on the table before continuing.
        record.solutionShown = true;
        record.events.push({type: 'solution'});
        record.phase = built ? 'done' : 'show';
      }
      return true;
    }
    case 'check': {
      if (record.phase !== 'show') return false;
      const correct = modelMatches(round, model);
      record.checks.push({...model, correct});
      record.events.push({type: 'check'});
      if (correct) record.phase = 'done';
      else if (record.checks.length === 2) {
        record.model = {...facts(round).model};
        record.phase = 'done';
        record.events.push({type: 'model-shown'});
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
      ? first.opened ? 'primero-mesa' : 'primero'
      : solved ? 'segundo' : record.solutionShown ? 'solucion' : 'en-proceso';
  const atAnswer = !!last && (solved || record.solutionShown) && modelMatches(round, last.model);
  const ok = record.checks.findIndex((c) => c.correct);
  const construction = atAnswer
    ? 'coincide'
    : ok >= 0
      ? record.solutionShown ? 'tras-solucion' : ok === 0 ? 'coincide' : 'ajustada'
      : record.checks.length === 2 ? 'no-coincide' : 'sin-observacion';
  const presented = atAnswer ? last.model : ok >= 0 ? record.checks[ok] : null;
  return {
    answer,
    construction,
    arrangement: presented ? (presented.partial ? 'con-incompleto' : 'solo-llenos') : null,
    firstError: first && first.category !== 'correct' ? first.category : null,
    firstValue: first ? first.value : null,
    expected: facts(round).answer,
  };
}
export const ANSWER_LABELS = {
  primero: 'Correcta al primer intento',
  'primero-mesa': 'Correcta al primer intento, con la mesa abierta',
  segundo: 'Correcta al segundo intento, con orientación',
  solucion: 'Solución mostrada',
  'en-proceso': 'En proceso',
  'sin-observacion': 'Sin observación',
};
export const CONSTRUCTION_LABELS = {
  coincide: 'La mesa coincide con la historia',
  ajustada: 'La mesa coincidió después de una orientación',
  'tras-solucion': 'Armó en la mesa la solución mostrada',
  'no-coincide': 'La mesa no coincidió; se mostró el arreglo',
  'sin-observacion': 'Sin construcción observada',
};
export const ARRANGEMENT_LABELS = {
  'solo-llenos': 'solo recipientes llenos',
  'con-incompleto': 'recipientes llenos y uno incompleto con lo que sobra',
};
export function missionSummary(session) {
  const rounds = missionRounds(session.level, session.seed);
  const summary = {done: 0, primero: 0, 'primero-mesa': 0, segundo: 0, solucion: 0, built: 0};
  session.records.forEach((record, i) => {
    if (record.phase !== 'done') return;
    summary.done++;
    const e = roundEvidence(rounds[i], record);
    if (Object.hasOwn(summary, e.answer)) summary[e.answer]++;
    if (['coincide', 'ajustada', 'tras-solucion'].includes(e.construction)) summary.built++;
  });
  return summary;
}
// The two rounds with the same quantities and different questions. Giving the same number to
// both is the signature of answering without reading the question. The second one comes after
// the explanation of the first, which shows how many containers fill and what is left.
export function sameQuantityPair(session) {
  const rounds = missionRounds(session.level, session.seed);
  const i = rounds.findIndex((r) => r.role === 'resto');
  const j = rounds.findIndex((r) => r.role === 'misma-cantidad');
  const a = session.records[i].attempts[0];
  const b = session.records[j].attempts[0];
  const expected = [facts(rounds[i]).answer, facts(rounds[j]).answer];
  if (!a || !b) return {status: 'sin-observacion', values: [a?.value ?? null, b?.value ?? null], expected, rounds: [i, j]};
  return {status: a.value === b.value ? 'mismo-numero' : 'distinto', values: [a.value, b.value], expected, rounds: [i, j]};
}
export const PAIR_LABELS = {
  'mismo-numero': 'Dio el mismo número a las dos preguntas con las mismas cantidades',
  distinto: 'Distinguió las dos preguntas con las mismas cantidades',
  'sin-observacion': 'Sin observación de las dos preguntas',
};
export const readingKey = (round) => (round.role === 'misma-cantidad' ? 'misma-cantidad' : facts(round).r ? round.kind : 'exacto');
// The most recent completed mission of each student; a mission id counts once even if it
// arrived under two profile codes.
export function latestMissions(groups) {
  const seen = new Set();
  const out = [];
  for (const group of groups) {
    const missions = group.missions.filter((m) => m.completedAt && !seen.has(m.id));
    missions.forEach((m) => seen.add(m.id));
    const latest = missions.reduce((a, m) => (!a || Date.parse(m.completedAt) > Date.parse(a.completedAt) ? m : a), null);
    if (latest) out.push({profile: group.profile, mission: latest, count: missions.length});
  }
  return out;
}
// Group reading by kind of question. Counts rounds, not people, and keeps both denominators.
export function missionReading(groups) {
  const rows = {};
  const pairs = {'mismo-numero': 0, distinto: 0, 'sin-observacion': 0};
  for (const {profile, mission} of latestMissions(groups)) {
    const rounds = missionRounds(mission.level, mission.seed);
    pairs[sameQuantityPair(mission).status]++;
    mission.records.forEach((record, i) => {
      if (record.phase !== 'done') return;
      const round = rounds[i];
      const key = readingKey(round);
      const row = (rows[key] ??= {rounds: 0, students: new Set(), answers: {}, constructions: {}, errors: {}});
      const e = roundEvidence(round, record);
      row.rounds++;
      row.students.add(profile);
      row.answers[e.answer] = (row.answers[e.answer] || 0) + 1;
      row.constructions[e.construction] = (row.constructions[e.construction] || 0) + 1;
      if (e.firstError) row.errors[e.firstError] = (row.errors[e.firstError] || 0) + 1;
    });
  }
  const out = Object.fromEntries(Object.entries(rows).map(([key, row]) => [key, {...row, students: row.students.size}]));
  return Object.defineProperty(out, 'pairs', {value: pairs, enumerable: false});
}

const isInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const SESSION_KEYS = ['schema', 'id', 'level', 'seed', 'index', 'startedAt', 'completedAt', 'records', 'enrollment'];
const USER_EVENTS = ['open', 'fill', 'partial', 'undo', 'answer', 'check'];
const ENGINE_EVENTS = ['support', 'solution', 'model-shown'];
const EVENT_CAP = 240;
const canonical = (x) =>
  Array.isArray(x)
    ? x.map(canonical)
    : x && typeof x === 'object'
      ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, canonical(x[k])]))
      : x;
const same = (a, b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
// A record is valid only if replaying its own event list from a blank mission produces it
// exactly: flags, attempts, checks and phases cannot be edited independently of the actions.
export function validMission(session) {
  try {
    if (!session || typeof session !== 'object' || Array.isArray(session) || Object.keys(session).some((k) => !SESSION_KEYS.includes(k))) return false;
    if (session.schema !== MISSION_SCHEMA || typeof session.id !== 'string' || !/^[A-Za-z0-9-]{1,80}$/.test(session.id)) return false;
    if (!isInt(session.index, 0, ROUND_COUNT - 1) || !Array.isArray(session.records) || session.records.length !== ROUND_COUNT) return false;
    if (typeof session.startedAt !== 'string' || !Number.isFinite(Date.parse(session.startedAt))) return false;
    if (session.completedAt !== null) {
      if (typeof session.completedAt !== 'string' || !(Date.parse(session.completedAt) >= Date.parse(session.startedAt))) return false;
      if (session.index !== ROUND_COUNT - 1) return false;
    }
    if (session.enrollment !== undefined && !validEnrollment(session.enrollment)) return false;
    missionRounds(session.level, session.seed);
    const replay = {...session, index: 0, completedAt: null, records: Array.from({length: ROUND_COUNT}, blankRecord)};
    delete replay.enrollment;
    for (let i = 0; i < ROUND_COUNT; i++) {
      const events = session.records[i]?.events;
      if (!Array.isArray(events) || events.length > EVENT_CAP) return false;
      if (i > session.index && events.length) return false;
      for (const e of events) {
        if (!e || typeof e !== 'object' || Object.keys(e).some((k) => k !== 'type' && k !== 'value')) return false;
        if (ENGINE_EVENTS.includes(e.type) && e.value === undefined) continue;
        if (!USER_EVENTS.includes(e.type) || (e.type === 'answer' ? !isInt(e.value, 0, 99) : e.value !== undefined)) return false;
        if (!applyMissionAction(replay, e.type === 'answer' ? {type: 'answer', value: e.value} : {type: e.type})) return false;
      }
      if ((i < session.index || session.completedAt) && !applyMissionAction(replay, {type: 'next'})) return false;
    }
    return replay.index === session.index && same(replay.records, session.records);
  } catch {
    return false;
  }
}
// Teacher-side merge of reports received as files. Identical copies count once, also when the
// same mission arrives under another profile code.
export function mergeMissionReports(existing = [], incoming = []) {
  if (!Array.isArray(existing) || !Array.isArray(incoming)) throw Error('Informes de misiones no válidos.');
  const groups = new Map();
  const byId = new Map();
  let count = 0;
  for (const group of [...existing, ...incoming]) {
    if (!group || typeof group !== 'object' || typeof group.profile !== 'string' || !/^[a-zA-Z0-9-]{1,60}$/.test(group.profile) || !Array.isArray(group.missions))
      throw Error('Informe de misiones no válido: falta el código del perfil o la lista de misiones.');
    if (group.missions.some((s) => !s || typeof s !== 'object' || !s.completedAt || !validMission(s)))
      throw Error('Informe de misiones no válido: contiene una misión incompleta, dañada o modificada.');
    if (!groups.has(group.profile)) groups.set(group.profile, new Map());
    const records = groups.get(group.profile);
    for (const mission of group.missions) {
      const old = byId.get(mission.id);
      if (old && !same(old, mission)) throw Error('Una misión recibida tiene cambios incompatibles. Se conserva el registro anterior.');
      if (old) continue;
      if (++count > 5000) throw Error('Demasiadas misiones para este perfil docente.');
      const copy = structuredClone(mission);
      byId.set(mission.id, copy);
      records.set(mission.id, copy);
    }
  }
  return [...groups].filter(([, records]) => records.size).map(([profile, records]) => ({profile, missions: [...records.values()]}));
}
