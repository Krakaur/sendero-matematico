// C27 · Paso 2: registro de uso, contexto técnico grueso, validación de retos para enviar y colocación.
import test from 'node:test';
import assert from 'node:assert/strict';
import {retoPlacementForm, retoForm, validRetoItem, RETO_ITEMS_FREE} from '../web/reto.js';
import {newRetoRun, retoCurrentItem, retoAnswerTrial, retoNextTrial, retoBeginTest, retoRespond, retoFinish, retoAddRecord, retoPlacementState, validRetoRecord, retoSendable, retoSnapshot, retoRecover, retoPrevious} from '../web/reto-run.js';
import {browserEnv, techContext, validContext, usageStart, usageEnd, usageOpen, usageAdd, usageSweep, validUsage, validateUseReport, mergeById, usageDose, USE_REPORT_SCHEMA, USAGE_MAX_RECORDS, CONTEXT_VALUES} from '../web/usage.js';

test('La APK registra la red activa de Android aunque WebView indique conexión', () => {
  const win = {navigator:{userAgent:'Android SenderoAndroid/1', onLine:true}, SenderoAndroid:{hasActiveNetwork:()=>false}};
  assert.equal(techContext(browserEnv(win)).online,false);
  win.SenderoAndroid.hasActiveNetwork = () => true;
  assert.equal(techContext(browserEnv(win)).online,true);
  delete win.SenderoAndroid;
  assert.equal(techContext(browserEnv(win)).online,true);
});

const now = new Date('2027-01-12T15:00:00Z'), later = new Date('2027-01-12T15:03:00Z');
const wrongOf = (q) => (q.options ? q.options.find((n) => n !== q.answer) : q.answer + 1);
function play({level = 1, week = 3, config = {}, correct = 99, answers = 12, placement = false, skipTrial = false, history = [], listen = false} = {}) {
  const run = newRetoRun({level, week, config, version: '0.31.0', profile: 'p-ana', now, history, placement, skipTrial});
  while (run.phase === 'trial') { retoAnswerTrial(run, retoCurrentItem(run).answer); retoNextTrial(run); }
  retoBeginTest(run);
  for (let i = 0; i < answers && retoCurrentItem(run); i++) { const q = retoCurrentItem(run); retoRespond(run, i < correct ? q.answer : wrongOf(q), {ms: 3000, listened: listen && i === 0}); }
  return {run, record: retoFinish(run, {elapsedMs: 120000, now: later})};
}

test('El contexto técnico sólo tiene categorías gruesas y ningún dato que identifique un aparato', () => {
  const phone = techContext({userAgent: 'Mozilla/5.0 (Linux; Android 13; SM-A135M) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36', shortSide: 360, coarse: true, fine: false, cores: 8, memory: 4, online: true});
  assert.deepEqual(phone, {platform: 'web', os: 'android', screen: 'telefono', input: 'tactil', cores: '5-8', memory: '4', online: true});
  assert(validContext(phone));
  assert(!JSON.stringify(phone).includes('SM-A135M'), 'el modelo no se guarda');
  const laptop = techContext({userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', shortSide: 768, coarse: false, fine: true, cores: 4, memory: 8, online: false});
  assert.deepEqual(laptop, {platform: 'web', os: 'windows', screen: 'computadora', input: 'raton', cores: '3-4', memory: '8+', online: false});
  assert.equal(techContext({userAgent: 'SenderoAndroid/1 Android', android: true, shortSide: 412, coarse: true}).platform, 'android');
  assert.equal(techContext({userAgent: 'SenderoDesktop/1 Windows', desktop: true, shortSide: 1080, fine: true}).platform, 'escritorio');
  assert.equal(techContext({userAgent: 'iPad', shortSide: 810, coarse: true, fine: false}).screen, 'tableta');
  const unknown = techContext({});
  assert(validContext(unknown));
  assert.deepEqual([unknown.cores, unknown.memory, unknown.os], ['nd', 'nd', 'otro']);
  for (const [key, values] of Object.entries(CONTEXT_VALUES)) assert(values.includes(phone[key]), key);
  assert(!validContext({...phone, userAgent: 'x'}), 'no admite campos de más');
  assert(!validContext({...phone, os: 'Android 13'}));
});

test('Cada partida deja un registro: terminada o abandonada, con respuestas y tiempo', () => {
  const context = techContext({userAgent: 'Android', shortSide: 360, coarse: true});
  let list = [];
  const a = usageStart({profile: 'p-ana', game: 'camino', trail: 'suma', mode: 'exploracion', level: 2, version: '0.31.0', ref: 's-1', context, now});
  list = usageAdd(list, a);
  assert.equal(a.status, 'en-curso');
  assert(!validUsage(a), 'un registro en curso no se envía');
  assert.equal(usageOpen(list, 's-1'), a);
  usageEnd(a, {status: 'abandonada', answered: 3, activeMs: 41234.6, now: later});
  assert(validUsage(a), JSON.stringify(a));
  assert.deepEqual([a.status, a.answered, a.activeMs, a.endedAt], ['abandonada', 3, 41235, later.toISOString()]);
  assert.equal(usageOpen(list, 's-1'), null);
  usageEnd(a, {status: 'terminada', answered: 8});
  assert.equal(a.status, 'abandonada', 'un registro cerrado no cambia');
  const b = usageStart({profile: 'p-ana', game: 'rio', trail: 'multi', mode: 'tiempo', level: 3, version: '0.31.0', ref: 'r-1', context, now});
  const c = usageStart({profile: 'p-ana', game: 'camino', trail: 'resta', mode: 'carrera', level: 1, version: '0.31.0', ref: 's-2', context, now});
  list = usageAdd(usageAdd(list, b), c);
  // Al abrir el juego: la ronda sin respaldo se cierra como abandonada sin fecha; la partida en pausa sigue.
  assert.equal(usageSweep(list, ['s-2']), true);
  assert.deepEqual([b.status, b.endedAt, b.answered], ['abandonada', null, null]);
  assert(validUsage(b));
  assert.equal(c.status, 'en-curso');
  usageEnd(c, {status: 'terminada', answered: 8, activeMs: 60000, now: later});
  assert.deepEqual(usageDose(list), {camino: {finished: 1, abandoned: 1, activeMs: 101235}, rio: {finished: 0, abandoned: 1, activeMs: 0}});
  for (const bad of [{...a, game: 'otro'}, {...a, mode: 'tiempo'}, {...a, trail: 'x y'}, {...a, nota: 'texto libre'}, {...a, endedAt: '2027-01-12'}, {...c, endedAt: null}, {...a, version: 'una versión'}]) assert(!validUsage(bad), JSON.stringify(bad));
  const many = Array.from({length: USAGE_MAX_RECORDS + 9}, (_, i) => ({id: String(i)}));
  assert.equal(usageAdd(many, a).length, USAGE_MAX_RECORDS);
});


test('Los registros cronometrados históricos conservan su cálculo al validar, recuperar y recibir', () => {
  const {run, record} = play({level: 2, week: 5, correct: 9, answers: 12});
  const oldKey = 'reto-numero-1|N2|pantalla|reloj|signal|solo';
  const oldRate = {id: 'reto.ritmo.v1', value: 15, numerator: 9, minutes: 0.6};
  const old = {...record, id: 'historico', seriesKey: oldKey, clockMs: 36000, score: {...record.score, ritmo: oldRate}};
  const current = retoFinish(run, {elapsedMs: 36000, now: later});
  assert.deepEqual(current.score.ritmo, {id: 'reto.ritmo.v2', value: 4.5, numerator: 9, minutes: 2});
  assert.equal(current.clockMs, 36000);
  assert.notEqual(current.seriesKey, oldKey);
  assert(validRetoRecord(old));
  assert(validRetoRecord(current));
  assert(!validRetoRecord({...old, score: current.score}));
  assert(!validRetoRecord({...current, score: old.score}));
  assert(!validRetoRecord({...old, score: {...old.score, ritmo: {...oldRate, value: 14}}}));
  assert.equal(retoPrevious([old], current.seriesKey), null);
  const snapshot = {...retoSnapshot(run, 36000), seriesKey: oldKey};
  const recovered = retoRecover(snapshot, later);
  assert.deepEqual(recovered.score.ritmo, oldRate);
  assert.equal(recovered.status, 'abandonada');
  assert(validRetoRecord(recovered));
  const report = {schema: USE_REPORT_SCHEMA, profile: old.profile, retos: [old, current], usage: []};
  assert.equal(validateUseReport(report), report);
  const free = play({config: {clock: false}, answers: 24}).record;
  assert.equal(free.seriesKey, 'reto-numero-1|N1|pantalla|sin-reloj|signal|solo');
  assert.equal(free.score.ritmo.id, 'reto.ritmo.v1');
  assert(validRetoRecord(free));
});

test('Un reto se valida contra la forma de su semilla y contra el cálculo de resultados', () => {
  const {record} = play({level: 2, week: 5, correct: 9, answers: 12, listen: true});
  assert(validRetoRecord(record), 'registro legítimo');
  assert(validRetoRecord(JSON.parse(JSON.stringify(record))), 'sobrevive a la serialización');
  const sorted = (x) => (Array.isArray(x) ? x.map(sorted) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sorted(x[k])])) : x);
  assert(validRetoRecord(sorted(record)), 'el orden de los campos no importa');
  const tamper = (change) => { const copy = structuredClone(record); change(copy); return copy; };
  const bad = [
    tamper((r) => { r.score.correct++; }),
    tamper((r) => { r.responses[0].correct = !r.responses[0].correct; }),
    tamper((r) => { r.responses[0].a++; }),
    tamper((r) => { r.responses[1].position = 5; }),
    tamper((r) => { r.week = 6; r.seed.week = 6; }),
    tamper((r) => { r.counted = false; }),
    tamper((r) => { r.nota = 'texto libre'; }),
    tamper((r) => { r.responses[0].nombre = 'Ana'; }),
    tamper((r) => { r.config.clock = false; }),
    tamper((r) => { r.support = 'ninguno'; }),
    tamper((r) => { r.profile = null; }),
    tamper((r) => { r.clockMs = 500000; }),
    tamper((r) => { r.status = 'incompleta'; }),
    tamper((r) => { r.version = '<script>'; }),
  ];
  bad.forEach((r, i) => assert(!validRetoRecord(r), `alteración ${i}`));
  // Abandonado durante el ensayo y registro de la 0.30.0 (sin perfil ni propósito), completado al enviar.
  const early = retoRecover(JSON.parse(JSON.stringify(retoSnapshot(newRetoRun({level: 1, week: 2, config: {}, version: '0.31.0', profile: 'p-ana', now}), 0))), later);
  assert(validRetoRecord(early));
  const {profile, purpose, ...old} = record;
  assert(!validRetoRecord(old));
  assert(validRetoRecord(retoSendable(old, 'p-ana')));
});

test('Informe de uso: un perfil, sin duplicados, y nada ajeno', () => {
  const {record} = play({level: 1, week: 2});
  const context = techContext({});
  const u = usageEnd(usageStart({profile: 'p-ana', game: 'reto', trail: 'bases', mode: 'solo', level: 1, version: '0.31.0', ref: record.id, context, now}), {status: 'terminada', answered: 12, activeMs: 120000, now: later});
  const report = {schema: USE_REPORT_SCHEMA, profile: 'p-ana', retos: [record], usage: [u]};
  assert.equal(validateUseReport(report), report);
  assert.throws(() => validateUseReport({...report, profile: 'p-beto'}), /otro perfil/);
  assert.throws(() => validateUseReport({...report, retos: [record, record]}), /repite/);
  assert.throws(() => validateUseReport({...report, usage: [{...u, context: {...context, ip: '1.2.3.4'}}]}), /no es válido/);
  assert.throws(() => validateUseReport({...report, nombres: ['Ana']}), /compatible/);
  assert.throws(() => validateUseReport(report, {maxRetos: 0}), /compatible/);
  const merged = mergeById([record], [record, {...record, id: 'otro'}]);
  assert.deepEqual([merged.list.length, merged.added], [2, 1]);
});

test('Colocación: forma propia de 24 retos por nivel que no altera las formas semanales', () => {
  const week1 = JSON.stringify(retoForm(3, 1));
  for (let level = 1; level <= 4; level++) {
    const form = retoPlacementForm(level);
    assert.equal(form.length, RETO_ITEMS_FREE);
    assert(form.every(validRetoItem));
    assert.deepEqual(retoPlacementForm(level), form, 'determinista');
  }
  assert.equal(JSON.stringify(retoForm(3, 1)), week1, 'generar la colocación no cambia la semana 1');
  assert.throws(() => retoPlacementForm(5));
});

test('Colocación: con 20 o más se pasa al nivel siguiente; el nivel es el primero por debajo de 20', () => {
  let history = [];
  assert.deepEqual(retoPlacementState(history), {correct: {}, started: false, decided: false, level: 1});
  const n1 = play({placement: true, level: 1, correct: 22, answers: 24}).record;
  assert.deepEqual([n1.week, n1.purpose, n1.config.clock, n1.status, n1.counted, n1.repeated], [0, 'colocacion', false, 'completa', false, false]);
  assert(validRetoRecord(n1));
  history = retoAddRecord(history, n1);
  assert.deepEqual(retoPlacementState(history), {correct: {1: 22}, started: true, decided: false, level: 2});
  // Una forma incompleta o abandonada no cuenta; se repite.
  const short = play({placement: true, level: 2, correct: 10, answers: 10, skipTrial: true}).record;
  assert.equal(short.status, 'incompleta');
  assert.equal(short.trial.answered, 0, 'al seguir en la misma sentada no hay ensayo');
  assert(validRetoRecord(short));
  history = retoAddRecord(history, short);
  assert.equal(retoPlacementState(history).level, 2);
  const n2 = play({placement: true, level: 2, correct: 15, answers: 24}).record;
  history = retoAddRecord(history, n2);
  assert.deepEqual(retoPlacementState(history), {correct: {1: 22, 2: 15}, started: true, decided: true, level: 2});
  // Repetir un nivel ya contado no cambia la colocación, y la colocación no es marca personal ni ocupa la semana.
  history = retoAddRecord(history, play({placement: true, level: 2, correct: 24, answers: 24}).record);
  assert.equal(retoPlacementState(history).level, 2);
  assert.equal(retoPrevious(history, n2.seriesKey), null);
  const weekly = newRetoRun({level: 2, week: 1, config: {}, version: '0.31.0', profile: 'p-ana', now, history});
  assert.equal(weekly.repeated, false);
  // Quien acierta 20 o más en los cuatro niveles queda en el nivel 4.
  let top = [];
  for (let level = 1; level <= 4; level++) top = retoAddRecord(top, play({placement: true, level, correct: 24, answers: 24}).record);
  assert.deepEqual([retoPlacementState(top).decided, retoPlacementState(top).level], [true, 4]);
});

test('Investigación: retos y uso sólo de los números con autorización, sin nombres ni hora exacta', async () => {
  const {researchSettings, researchRetoRows, researchRetoCSV, researchUseRows, researchUseCSV, RESEARCH_RETO_COLUMNS, RESEARCH_USE_COLUMNS} = await import('../web/research-export.js');
  const mk = (profile, opts) => { const r = play(opts).record; return {...r, profile}; };
  const ana = mk('perfil-ana', {level: 1, week: 2, correct: 9, answers: 12}), beto = mk('perfil-beto', {level: 1, week: 2});
  const early = {...retoRecover(JSON.parse(JSON.stringify(retoSnapshot(newRetoRun({level: 1, week: 3, config: {}, version: '0.31.0', profile: 'perfil-ana', now}), 0))), later)};
  const context = techContext({userAgent: 'Android', shortSide: 360, coarse: true, cores: 4, memory: 2});
  const use = (profile, status) => usageEnd(usageStart({profile, game: 'rio', trail: 'suma', mode: 'meta', level: 2, version: '0.31.0', ref: 'r', context, now}), {status, answered: 7, activeMs: 45000, now: status === 'abandonada' ? null : later});
  const state = {
    classroom: {students: [{id: 'a', list: 1, code: 'K7QM2F', profile: 'perfil-ana'}, {id: 'b', list: 2, code: 'P3XD9H', profile: 'perfil-beto'}]},
    groupNames: {1: 'Ana Pérez', 2: 'Beto Ruiz'},
    teacherRetos: [ana, beto, early], teacherUsage: [use('perfil-ana', 'terminada'), use('perfil-ana', 'abandonada'), use('perfil-beto', 'terminada')],
  };
  assert.deepEqual(researchRetoRows(state), [], 'sin estudio registrado no sale nada');
  assert.throws(() => researchRetoCSV(state));
  state.research = researchSettings({study: 'Piloto NEM 2027', lists: '1', attest: true}, '2026-12-11T00:00:00Z');
  const rows = researchRetoRows(state);
  assert.equal(rows.length, 12 + 1, 'doce respuestas de Ana y un renglón del reto dejado en el ensayo');
  assert(rows.every((r) => r.codigo === 'K7QM2F'));
  assert.deepEqual([rows[0].ritmo_id, rows[0].ritmo_numerador, rows[0].ritmo_minutos, rows[0].precision_id, rows[0].precision_numerador, rows[0].precision_denominador], ['reto.ritmo.v2', 9, 2, 'reto.precision.v1', 9, 12]);
  assert.deepEqual([rows.at(-1).estado, rows.at(-1).posicion], ['abandonada', undefined]);
  const csv = researchRetoCSV(state);
  assert(csv.startsWith('esquema,estudio,' + RESEARCH_RETO_COLUMNS.join(',')));
  assert.equal(csv.trim().split('\r\n').length, 14);
  for (const leak of ['Ana', 'Pérez', 'perfil-ana', 'T15:', 'P3XD9H']) assert(!csv.includes(leak), leak);
  const uso = researchUseRows(state);
  assert.equal(uso.length, 2);
  assert.deepEqual([uso[0].estado, uso[0].duracion_s, uso[0].pantalla, uso[0].memoria, uso[1].estado, uso[1].duracion_s], ['terminada', 180, 'telefono', '2', 'abandonada', '']);
  const usoCsv = researchUseCSV(state);
  assert(usoCsv.startsWith('esquema,estudio,' + RESEARCH_USE_COLUMNS.join(',')));
  for (const leak of ['Ana', 'perfil-ana', 'T15:', 'Android 1']) assert(!usoCsv.includes(leak), leak);
});
