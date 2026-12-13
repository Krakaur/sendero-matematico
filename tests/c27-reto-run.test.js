import {boot} from './service-worker-fixture.mjs';
// C27 · Partida del «Reto de la semana» en modalidad «solo»: ensayo, respuestas, registro y marca personal.
import test from 'node:test';
import assert from 'node:assert/strict';
import {retoForm, retoTrial, retoSeriesKey, RETO_ITEMS_FREE} from '../web/reto.js';
import {newRetoRun, retoCurrentItem, retoAnswerTrial, retoNextTrial, retoBeginTest, retoRespond, retoFinish, retoSnapshot, retoRecover, retoAddRecord, retoPrevious, retoImproved, retoErrors, retoWeekRecord, retoValidAnswer, RETO_RECORD_SCHEMA, RETO_MAX_RECORDS} from '../web/reto-run.js';

const key = (q) => `${q.kind}:${q.a}:${q.b}`;
const now = new Date('2027-01-12T15:00:00Z');

function playTrial(run, right = [true, true, true]) {
  for (const ok of right) {
    const q = retoCurrentItem(run), wrong = q.options ? q.options.find((n) => n !== q.answer) : q.answer + 1;
    assert.equal(retoAnswerTrial(run, ok ? q.answer : wrong).correct, ok);
    assert.equal(retoAnswerTrial(run, q.answer), null, 'el ensayo anota una sola respuesta por reto');
    assert(retoNextTrial(run));
  }
}

test('El ensayo tiene tres retos con las dos formas de responder y no repite retos de la forma', () => {
  for (let level = 1; level <= 4; level++) for (const week of [1, 2, 7]) {
    const trial = retoTrial(level, week), form = new Set(retoForm(level, week).map(key));
    assert.equal(trial.length, 3);
    assert(trial.every((q) => q.trial === true));
    assert(trial.some((q) => q.options) && trial.some((q) => !q.options), 'uno de tocar y otro de escribir');
    if (level > 1) assert(trial.every((q) => !form.has(key(q))), `N${level} semana ${week}`);
    assert.deepEqual(retoTrial(level, week), trial, 'determinista');
  }
});

test('Una partida pasa por el ensayo, el aviso de inicio y el reto, y anota la primera respuesta', () => {
  const run = newRetoRun({level: 2, week: 3, config: {}, version: '0.30.0', now});
  assert.equal(run.phase, 'trial');
  assert.equal(retoBeginTest(run), false, 'no se empieza sin terminar el ensayo');
  assert.equal(retoRespond(run, 1), null);
  playTrial(run, [true, false, true]);
  assert.equal(run.phase, 'ready');
  assert(retoBeginTest(run));
  const first = retoCurrentItem(run);
  assert.equal(first.position, 0);
  const r1 = retoRespond(run, first.answer, {ms: 4200});
  assert.deepEqual([r1.correct, r1.finished, r1.response.written, r1.response.ms], [true, false, first.answer, 4200]);
  const second = retoCurrentItem(run);
  const wrong = second.options ? second.options.find((n) => n !== second.answer) : second.answer + 1;
  const r2 = retoRespond(run, wrong, {ms: 61000, listened: true});
  assert.equal(r2.correct, false);
  assert.equal(r2.response.interrupted, true, 'más de 60 segundos en un reto lo marca como interrumpido');
  assert.equal(run.listened, true);
  const record = retoFinish(run, {elapsedMs: 120000, now});
  assert.equal(record.schema, RETO_RECORD_SCHEMA);
  assert.deepEqual(record.trial, {answered: 3, correct: 2});
  assert.equal(record.support, 'escuchar');
  assert.equal(record.seriesKey, retoSeriesKey(2, {}));
  assert.deepEqual(record.seed, {level: 2, week: 3});
  assert.equal(record.score.correct, 1);
  assert.equal(record.score.ritmo.value, 0.5, 'con reloj: aciertos entre los dos minutos');
  assert.equal(record.status, 'completa');
  assert.equal(record.counted, true);
  assert.deepEqual(retoErrors(record).map((r) => r.position), [1]);
  for (const r of record.responses) for (const field of ['position', 'skill', 'a', 'b', 'answer', 'written', 'correct', 'ms', 'interrupted']) assert(Object.hasOwn(r, field), field);
});

test('Las respuestas inválidas no se anotan: al comparar sólo valen los números mostrados', () => {
  const run = newRetoRun({level: 1, week: 1, config: {}, now});
  playTrial(run); retoBeginTest(run);
  // La tercera posición del ciclo de N1 es «mayor».
  while (retoCurrentItem(run).kind !== 'mayor') retoRespond(run, retoCurrentItem(run).answer, {ms: 1000});
  const q = retoCurrentItem(run), outside = [...Array(20).keys()].find((n) => !q.options.includes(n));
  assert.equal(retoValidAnswer(q, outside), false);
  assert.equal(retoRespond(run, outside), null);
  for (const bad of [-1, 1.5, 1000, NaN]) assert.equal(retoValidAnswer({kind: 'contar', answer: 3}, bad), false);
});

test('Sin reloj la forma tiene 24 retos y menos de 20 respuestas es un reto incompleto que no cuenta', () => {
  const run = newRetoRun({level: 3, week: 2, config: {clock: false}, now});
  assert.equal(run.items.length, RETO_ITEMS_FREE);
  playTrial(run); retoBeginTest(run);
  for (let i = 0; i < 10; i++) retoRespond(run, retoCurrentItem(run).answer, {ms: 3000});
  const partial = retoFinish(run, {now});
  assert.equal(partial.status, 'incompleta');
  assert.equal(partial.counted, false);
  assert.equal(partial.clockMs, null);
  let last;
  while (retoCurrentItem(run)) last = retoRespond(run, retoCurrentItem(run).answer, {ms: 3000});
  assert.equal(last.finished, true);
  const done = retoFinish(run, {now});
  assert.equal(done.status, 'completa');
  assert.equal(done.score.ritmo.value, 20, 'sin reloj: aciertos entre el tiempo sumado de respuesta');
});

test('Más de tres retos interrumpidos marcan el reto como interrumpido', () => {
  const run = newRetoRun({level: 2, week: 1, config: {}, now});
  playTrial(run); retoBeginTest(run);
  for (let i = 0; i < 4; i++) retoRespond(run, retoCurrentItem(run).answer, {ms: 2000, interrupted: true});
  retoRespond(run, retoCurrentItem(run).answer, {ms: 2000});
  const record = retoFinish(run, {elapsedMs: 120000, now});
  assert.equal(record.status, 'interrumpida');
  assert.equal(record.counted, false);
});

test('El segundo reto de la misma semana es repetición; los abandonados no ocupan la semana', () => {
  let history = [];
  const abandoned = retoRecover(retoSnapshot(newRetoRun({level: 1, week: 4, config: {}, now}), 0), now);
  assert.equal(abandoned.status, 'abandonada');
  history = retoAddRecord(history, abandoned);
  assert.equal(retoWeekRecord(history, 4), null);
  const first = newRetoRun({level: 1, week: 4, config: {}, now, history});
  assert.equal(first.repeated, false);
  playTrial(first); retoBeginTest(first); retoRespond(first, retoCurrentItem(first).answer, {ms: 1000});
  history = retoAddRecord(history, retoFinish(first, {elapsedMs: 120000, now}));
  const again = newRetoRun({level: 1, week: 4, config: {}, now, history});
  assert.equal(again.repeated, true);
  playTrial(again); retoBeginTest(again); retoRespond(again, retoCurrentItem(again).answer, {ms: 1000});
  const repeat = retoFinish(again, {elapsedMs: 120000, now});
  assert.equal(repeat.status, 'completa');
  assert.equal(repeat.counted, false, 'la repetición se guarda pero no entra en la serie');
});

test('Una partida dejada a medias se recupera como abandonada con lo respondido', () => {
  const run = newRetoRun({level: 4, week: 9, config: {feedback: 'full'}, now});
  playTrial(run); retoBeginTest(run);
  retoRespond(run, retoCurrentItem(run).answer, {ms: 5000});
  const snap = JSON.parse(JSON.stringify(retoSnapshot(run, 31000)));
  assert.equal(snap.items, undefined, 'la copia no guarda la forma, que se regenera');
  const record = retoRecover(snap, now);
  assert.equal(record.status, 'abandonada');
  assert.equal(record.responses.length, 1);
  assert.equal(record.clockMs, 31000);
  assert.equal(record.config.feedback, 'full');
  assert.equal(retoRecover(null), null);
  assert.equal(retoRecover({level: 9, responses: []}), null);
});

test('Marca personal: se compara sólo con el reto anterior contado de la misma serie', () => {
  const make = (level, config, correct, week) => {
    const run = newRetoRun({level, week, config, now});
    playTrial(run); retoBeginTest(run);
    for (let i = 0; i < 12; i++) { const q = retoCurrentItem(run); retoRespond(run, i < correct ? q.answer : (q.options ? q.options.find((n) => n !== q.answer) : q.answer + 1), {ms: 4000}); }
    return retoFinish(run, {elapsedMs: 120000, now});
  };
  let history = [];
  const a = make(2, {}, 6, 1); history = retoAddRecord(history, a);
  const other = make(2, {clock: false}, 12, 2); history = retoAddRecord(history, other);
  const b = make(2, {}, 9, 3);
  assert.equal(retoPrevious(history, b.seriesKey)?.id, a.id, 'otra configuración abre otra serie');
  assert.equal(retoImproved(b, retoPrevious(history, b.seriesKey)), true);
  history = retoAddRecord(history, b);
  assert.equal(retoPrevious(history, b.seriesKey, b.id)?.id, a.id, 'al revisar un reto se busca el anterior a él');
  const c = make(2, {}, 9, 4);
  assert.equal(retoImproved(c, retoPrevious(history, c.seriesKey)), false, 'igualar no es superar');
  assert.equal(retoImproved(a, null), false);
  const many = Array.from({length: RETO_MAX_RECORDS + 5}, (_, i) => ({id: String(i)}));
  assert.equal(retoAddRecord(many, {id: 'x'}).length, RETO_MAX_RECORDS);
});

test('La pantalla del reto queda disponible sin conexión y la versión es la misma en todas partes', async () => {
  const {readFile} = await import('node:fs/promises');
  const read = (name) => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
  const [sw, app, index, citation, core] = await Promise.all([read('web/sw.js'), read('web/app.js'), read('web/index.html'), read('CITATION.cff'), read('web/core.js')]);
  const version = core.match(/export const VERSION = "([^"]+)"/)[1];
  assert(sw.includes(`const VERSION = "${version}"`));
  assert(citation.includes(`version: ${version}`));
  const files=['reto.js','reto-run.js','reto-view.js','reto.css'];
  const content=new Map(await Promise.all(files.map(async file=>[file,await read('web/'+file)])));
  let connected=true;
  const worker=boot({store:new Map(),net:url=>{
    if(!connected)throw Error('La red está desconectada.');
    return new Response(content.get(new URL(url).pathname.split('/').pop()) || 'activo sintético');
  }});
  await worker.install();await worker.activate();connected=false;
  const initialRequests=worker.netLog.length;
  await worker.message();
  assert.equal(worker.posted.at(-1).version,version);
  assert(worker.caches.store.has(worker.posted.at(-1).cacheName));
  for(const file of files){
    assert.equal(await (await worker.fetch('./'+file)).text(),content.get(file),file+' disponible sin red');
  }
  assert.equal(worker.netLog.length,initialRequests,'Ningún módulo de Reto depende de la red tras la instalación.');
  assert(index.includes('href="./reto.css"'));
  assert(app.includes("reto: () => retoHTML(state)"), 'ruta #reto');
});
