// C27 · Paso 3: opciones del grupo, series del reto de la semana y su gráfica.
import test from 'node:test';
import assert from 'node:assert/strict';
import {retoGroupOptions, retoSeriesKey} from '../web/reto.js';
import {newRetoRun, retoCurrentItem, retoAnswerTrial, retoNextTrial, retoBeginTest, retoRespond, retoFinish} from '../web/reto-run.js';
import {retoSeries, retoSeriesLabel, retoChartSVG, niceMax, RETO_CHART_COLORS} from '../web/reto-series.js';
import {retoSettings} from '../web/reto-view.js';

function reto(profile, week, {level = 1, config = {}, correct = 8, answers = 10, history = [], day = 12} = {}) {
  const run = newRetoRun({level, week, config, version: '0.32.0', profile, now: new Date(Date.UTC(2027, 0, day, 15)), history});
  while (run.phase === 'trial') { retoAnswerTrial(run, retoCurrentItem(run).answer); retoNextTrial(run); }
  retoBeginTest(run);
  for (let i = 0; i < answers && retoCurrentItem(run); i++) { const q = retoCurrentItem(run); retoRespond(run, i < correct ? q.answer : (q.options ? q.options.find((n) => n !== q.answer) : q.answer + 1), {ms: 3000}); }
  return retoFinish(run, {elapsedMs: 120000, now: new Date(Date.UTC(2027, 0, day, 15, 3))});
}

test('Opciones del grupo: sólo reloj y corrección; nulo significa que cada dispositivo elige', () => {
  assert.equal(retoGroupOptions(null), null);
  assert.equal(retoGroupOptions(undefined), null);
  assert.deepEqual(retoGroupOptions({clock: false, feedback: 'full'}), {clock: false, feedback: 'full'});
  for (const bad of [{clock: true}, {clock: 'sí', feedback: 'signal'}, {clock: true, feedback: 'otra'}, {clock: true, feedback: 'signal', level: 2}, [], 'reloj', 0]) assert.throws(() => retoGroupOptions(bad), /no son válidas/, JSON.stringify(bad));
});

test('En un grupo con opciones fijadas valen las del grupo; el nivel sigue siendo del dispositivo', () => {
  const local = {reto: {level: 3, clock: true, feedback: 'none'}};
  assert.deepEqual(retoSettings(local), {level: 3, clock: true, feedback: 'none', company: 'solo', group: false});
  const inGroup = {...local, classroom: {enabled: true, role: 'student', retoOptions: {clock: false, feedback: 'full'}}};
  assert.deepEqual(retoSettings(inGroup), {level: 3, clock: false, feedback: 'full', company: 'solo', group: true});
  assert.equal(retoSettings({...local, classroom: {enabled: true, role: 'student', retoOptions: null}}).group, false, 'grupo sin opciones fijadas');
  assert.equal(retoSettings({...local, classroom: {enabled: false, role: 'student', retoOptions: {clock: false, feedback: 'full'}}}).group, false, 'aula desvinculada');
  assert.equal(retoSettings({...local, classroom: {enabled: true, role: 'teacher', retoOptions: {clock: false, feedback: 'full'}}}).clock, true, 'el dispositivo de la docente usa las suyas');
});

test('Series: cada configuración y nivel es una serie aparte; sólo entran los retos que cuentan', () => {
  const a1 = reto('ana', 1, {correct: 6, day: 5}), a2 = reto('ana', 2, {correct: 8, day: 12}), a4 = reto('ana', 4, {correct: 10, answers: 12, day: 26});
  const repeated = reto('ana', 2, {correct: 10, history: [a2], day: 13});
  const short = reto('ana', 3, {config: {clock: false}, correct: 5, answers: 5, day: 19});
  const b1 = reto('beto', 1, {correct: 4, day: 5}), bNoClock = reto('beto', 2, {config: {clock: false}, correct: 20, answers: 24, day: 12});
  const c1 = reto('carla', 2, {level: 2, correct: 9, day: 12});
  const placement = {...reto('ana', 1, {}), purpose: 'colocacion', counted: false};
  const series = retoSeries([a1, a2, a4, repeated, short, b1, bNoClock, c1, placement]);
  assert.equal(series.length, 3, 'N1 con reloj, N1 sin reloj y N2 con reloj');
  const byKey = Object.fromEntries(series.map((s) => [s.key, s]));
  const main = byKey[retoSeriesKey(1, {})];
  assert.deepEqual([main.firstWeek, main.lastWeek, main.students.length], [1, 4, 2]);
  const ana = main.students.find((s) => s.profile === 'ana');
  assert.deepEqual(ana.points.map((p) => [p.week, p.ritmo, p.correct, p.answered]), [[1, 3, 6, 10], [2, 4, 8, 10], [4, 5, 10, 12]], 'la repetición y el incompleto no entran');
  assert.equal(ana.points[2].precision, 0.833);
  const free = byKey[retoSeriesKey(1, {clock: false})];
  assert.deepEqual(free.students.map((s) => s.profile), ['beto'], 'cambiar el reloj abre otra serie');
  assert.equal(byKey[retoSeriesKey(2, {})].students[0].profile, 'carla');
  assert.equal(series[0].key, main.key, 'primero la serie con el reto más reciente');
  assert.equal(retoSeriesLabel(main), 'Nivel 1 · dos minutos · señal breve');
  assert.equal(retoSeriesLabel(free), 'Nivel 1 · sin reloj (24 retos) · señal breve');
  // Dos retos contados de la misma semana y persona (otro dispositivo): vale el primero.
  const twin = {...reto('ana', 2, {correct: 2, day: 14}), id: 'otro-dispositivo'};
  assert.equal(retoSeries([a2, twin])[0].students[0].points.length, 1);
  assert.equal(retoSeries([twin, a2])[0].students[0].points[0].correct, 8);
  const oldKey = 'reto-numero-1|N1|pantalla|reloj|signal|solo';
  const historic = {...a1, seriesKey: oldKey, score: {...a1.score, ritmo: {id: 'reto.ritmo.v1', value: 12, numerator: 6, minutes: 0.5}}};
  const changed = retoSeries([historic, a2]);
  const oldSeries = changed.find((series) => series.key === oldKey);
  assert.equal(changed.length, 2);
  assert.match(retoSeriesLabel(oldSeries), /tiempo transcurrido/);
  assert.deepEqual(oldSeries.students[0].points.map((point) => point.ritmo), [12]);
  assert.deepEqual(changed.find((series) => series.key === a2.seriesKey).students[0].points.map((point) => point.ritmo), [4]);
  assert.deepEqual(retoSeries([]), []);
});

test('Gráfica: una línea por medida, hueco en la semana sin reto, escala compartida y lectura de cada punto', () => {
  assert.deepEqual([niceMax(1), niceMax(3.5), niceMax(6.5), niceMax(13), niceMax(24), niceMax(44)], [2, 4, 8, 16, 24, 50]);
  const points = [{week: 1, ritmo: 3, precision: 0.6, correct: 6, answered: 10}, {week: 2, ritmo: 4, precision: 0.8, correct: 8, answered: 10}, {week: 4, ritmo: 5, precision: 0.833, correct: 10, answered: 12}];
  const svg = retoChartSVG(points, {firstWeek: 1, lastWeek: 5, max: 8, measure: 'ritmo', who: 'Ana'});
  const d = svg.match(/<path d="([^"]+)"/)[1];
  assert.equal((d.match(/M/g) || []).length, 2, 'la línea se corta entre la semana 2 y la 4');
  assert.equal((d.match(/L/g) || []).length, 1);
  assert.equal((svg.match(/class="reto-chart-point"/g) || []).length, 3);
  assert(svg.includes('data-tip="Semana 4: 5 aciertos por minuto (10 aciertos)"'));
  assert(svg.includes('aria-label="Aciertos por minuto de Ana: semana 1, 3; semana 2, 4; semana 4, 5."'));
  assert(svg.includes(`stroke="${RETO_CHART_COLORS.ritmo}"`) && !svg.includes(RETO_CHART_COLORS.precision), 'una sola medida por gráfica');
  assert(/>8<\/text>/.test(svg) && />S1<\/text>/.test(svg) && />S5<\/text>/.test(svg), 'tope del eje y semanas');
  const pct = retoChartSVG(points, {firstWeek: 1, lastWeek: 5, max: 8, measure: 'precision'});
  assert(pct.includes('>100%</text>') && pct.includes('data-tip="Semana 2: 80% de precisión (8 de 10)"') && pct.includes('>83%</text>'));
  const one = retoChartSVG([points[0]], {firstWeek: 1, lastWeek: 1, max: 4});
  assert(!one.includes('NaN'));
  assert.deepEqual(one.match(/>S\d+</g), ['>S1<'], 'una observación no crea una semana posterior');
  const later = retoChartSVG([{...points[0], week: 7}], {firstWeek: 7, lastWeek: 7, max: 4, measure: 'precision'});
  assert.deepEqual(later.match(/>S\d+</g), ['>S7<']);
});
