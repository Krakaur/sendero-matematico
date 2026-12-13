// Lectura docente por operación: cruza precisión a la primera y ritmo.
// Funciones puras; la vista vive en aula-view.js.
export const OPERATIONS = [
  {id: 'suma', name: 'Sumas', symbol: '+'},
  {id: 'resta', name: 'Restas', symbol: '−'},
  {id: 'multi', name: 'Multiplicación', symbol: '×'},
  {id: 'division', name: 'División', symbol: '÷'},
  {id: 'tablas20', name: 'Tablas ampliadas', symbol: '×'},
];
// Umbrales explicados una sola vez en «Cómo leer estos datos».
// referenceRate: línea base del nivel más básico (sierra), unos 4 aciertos por minuto.
// Cada docente puede ajustarla para su grupo.
export const THRESHOLDS = Object.freeze({minItems: 8, minFact: 2, accurate: 90, practicing: 70, referenceRate: 4});
export const REFERENCE_LIMITS = Object.freeze({min: 1, max: 120});
export const validReferenceRate = (x) => Number.isFinite(x) && x >= REFERENCE_LIMITS.min && x <= REFERENCE_LIMITS.max;
export const BANDS = Object.freeze({
  fluido: {name: 'Fluido', short: 'Fluido', order: 4},
  seguro: {name: 'Preciso, bajo el ritmo de referencia', short: 'Preciso', order: 3},
  practica: {name: 'En práctica', short: 'Práctica', order: 2},
  revisar: {name: 'Revisar', short: 'Revisar', order: 1},
  sin: {name: 'Sin datos suficientes', short: 'Sin datos', order: 0},
});

const median = (values) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b), mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

// Cada intento de un hecho aritmético, venga de una partida o de una ronda de Río rápido.
// ms sólo se usa si el tiempo es fiable: sin pista, sin interrupción y entre 0.3 y 60 s.
export function itemEvidence(sessions = [], rounds = []) {
  const items = [];
  for (const s of sessions) {
    if (!OPERATIONS.some((o) => o.id === s.trail) || s.taskProtocol === 5) continue;
    for (const q of s.questions || []) {
      if (q.bankId || !Number.isInteger(q.a) || !Number.isInteger(q.b) || !q.attempts?.length) continue;
      const first = q.attempts[0] === q.answer;
      const timed = q.timingProtocol === 1 && !q.hint && !q.timingInterrupted && first && Number.isFinite(q.activeMs) && q.activeMs >= 300 && q.activeMs <= 60000;
      items.push({profile: s.profile, startedAt: s.startedAt, trail: s.trail, a: q.a, b: q.b, first, hint: !!q.hint, ms: timed ? q.activeMs : null, at: s.completedAt || s.startedAt, source: 'practica'});
    }
  }
  for (const r of rounds) {
    if (!OPERATIONS.some((o) => o.id === r.trail)) continue;
    for (const q of r.questions || []) {
      if (!q.attempts?.length && !q.missed) continue;
      const first = q.attempts?.[0] === q.answer;
      const timed = first && Number.isFinite(q.firstResponseMs) && q.firstResponseMs >= 300 && q.firstResponseMs <= 60000;
      items.push({profile: r.profile, startedAt: r.startedAt, trail: r.trail, a: q.a, b: q.b, first, hint: false, ms: timed ? q.firstResponseMs : null, at: r.completedAt, source: 'rapido'});
    }
  }
  return items;
}

export function summarizeItems(items) {
  const n = items.length;
  const first = items.filter((i) => i.first).length;
  const times = items.map((i) => i.ms).filter((ms) => ms !== null);
  const med = median(times);
  return {
    n,
    first,
    accuracy: n ? Math.round((100 * first) / n) : null,
    medianMs: med === null ? null : Math.round(med),
    // Ritmo: aciertos por minuto si cada respuesta tomara la mediana observada.
    rate: med ? Math.round((600000 / med)) / 10 : null,
    timed: times.length,
  };
}

export function bandOf(summary, minItems = THRESHOLDS.minItems, referenceRate = THRESHOLDS.referenceRate) {
  if (!summary || summary.n < minItems || summary.accuracy === null) return 'sin';
  if (summary.accuracy < THRESHOLDS.practicing) return 'revisar';
  if (summary.accuracy < THRESHOLDS.accurate) return 'practica';
  if (summary.rate !== null && summary.rate >= referenceRate) return 'fluido';
  return 'seguro';
}

// Mapa alumnos × operaciones.
export function operationMap(profiles, items, referenceRate = THRESHOLDS.referenceRate) {
  return profiles.map((profile) => {
    const mine = items.filter((i) => i.profile === profile);
    const cells = Object.fromEntries(OPERATIONS.map((op) => {
      const summary = summarizeItems(mine.filter((i) => i.trail === op.id));
      return [op.id, {...summary, band: bandOf(summary, THRESHOLDS.minItems, referenceRate)}];
    }));
    return {profile, cells, total: mine.length};
  });
}

// Dominio por operación para el grupo: cuántos estudiantes hay en cada banda.
export function masteryByOperation(map) {
  return Object.fromEntries(OPERATIONS.map((op) => {
    const counts = Object.fromEntries(Object.keys(BANDS).map((band) => [band, 0]));
    for (const row of map) counts[row.cells[op.id].band]++;
    const withData = map.length - counts.sin;
    return [op.id, {counts, withData, fluent: counts.fluido, students: map.length}];
  }));
}

// Mapa de calor por hecho (a, b) de una operación; profile=null para todo el grupo.
export function factGrid(items, trail, profile = null, referenceRate = THRESHOLDS.referenceRate) {
  const scoped = items.filter((i) => i.trail === trail && (profile === null || i.profile === profile));
  const facts = new Map();
  for (const item of scoped) {
    const key = item.a + ',' + item.b;
    if (!facts.has(key)) facts.set(key, []);
    facts.get(key).push(item);
  }
  const rows = [...new Set(scoped.map((i) => i.a))].sort((x, y) => x - y).slice(0, 21);
  const cols = [...new Set(scoped.map((i) => i.b))].sort((x, y) => x - y).slice(0, 21);
  const cells = {};
  for (const [key, list] of facts) {
    const summary = summarizeItems(list);
    cells[key] = {...summary, band: bandOf(summary, THRESHOLDS.minFact, referenceRate)};
  }
  const ranked = Object.entries(cells).filter(([, c]) => c.n >= THRESHOLDS.minFact)
    .sort(([, x], [, y]) => x.accuracy - y.accuracy || (y.medianMs ?? 0) - (x.medianMs ?? 0));
  return {rows, cols, cells, hardest: ranked.slice(0, 6).map(([key, c]) => ({key, ...c}))};
}

// Resumen de una tarea de Río rápido para cada destinatario.
export function gameTaskRows(task, rounds) {
  return task.recipientProfileIds.map((profile) => {
    const mine = rounds.filter((r) => r.profile === profile && r.assignment && r.assignment.classId === task.classId && r.assignment.id === task.id && r.assignment.version === task.version);
    const best = mine.reduce((top, r) => (!top || r.result.solved > top.result.solved ? r : top), null);
    const items = itemEvidence([], mine);
    return {profile, rounds: mine.length, best, summary: summarizeItems(items)};
  });
}
