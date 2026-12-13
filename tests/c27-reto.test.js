// C27 · «Reto de la semana»: forma fija, formas paralelas y resultados (docs/FICHA-SONDA-v1.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import {RETO_MATRIX, RETO_CYCLE, RETO_ITEMS_CLOCK, RETO_ITEMS_FREE, RETO_SECONDS, RETO_SKILLS, RETO_DEFAULTS, retoCycle, retoConfig, retoSeriesKey, retoForm, validRetoItem, retoWeek, retoScore, retoPlacement} from '../web/reto.js';

const key = (q) => `${q.kind}:${q.a}:${q.b}`;

test('La forma tiene composición fija: cada ciclo de ocho recorre las mismas habilidades en el mismo orden', () => {
  for (let level = 1; level <= 4; level++) {
    const cycle = retoCycle(level);
    assert.equal(cycle.length, RETO_CYCLE);
    for (const week of [1, 2, 9, 40]) {
      const form = retoForm(level, week);
      assert.equal(form.length, RETO_ITEMS_CLOCK);
      form.forEach((q, i) => {
        assert.equal(q.position, i);
        assert.equal(q.skill, cycle[i % RETO_CYCLE], `N${level} semana ${week} posición ${i}`);
        assert(validRetoItem(q), JSON.stringify(q));
        assert(Object.hasOwn(RETO_SKILLS, q.skill));
      });
    }
  }
  // Quien responde ocho y quien responde cuarenta han visto la misma mezcla.
  const form = retoForm(3, 5), mix = (items) => items.map((q) => q.skill).sort().join();
  assert.equal(mix(form.slice(0, 8)), mix(form.slice(32, 40)));
});

test('Es determinista y sin reloj usa los tres primeros ciclos de la misma forma', () => {
  assert.deepEqual(retoForm(2, 7), retoForm(2, 7));
  const free = retoForm(2, 7, {clock: false});
  assert.equal(free.length, RETO_ITEMS_FREE);
  assert.deepEqual(free, retoForm(2, 7).slice(0, RETO_ITEMS_FREE));
  // Pedir una semana posterior antes que una anterior no cambia el resultado.
  const late = retoForm(4, 30), early = retoForm(4, 12);
  assert.deepEqual(retoForm(4, 30), late); assert.deepEqual(retoForm(4, 12), early);
  assert.throws(() => retoForm(5, 1)); assert.throws(() => retoForm(1, 0)); assert.throws(() => retoForm(1, 2.5));
});

test('Formas paralelas: sin repetidos dentro de la forma y sin repetir la posición de la semana anterior', () => {
  for (let level = 2; level <= 4; level++) for (let week = 1; week <= 30; week++) {
    const form = retoForm(level, week);
    assert.equal(new Set(form.map(key)).size, form.length, `repetidos en N${level} semana ${week}`);
    if (week > 1) { const before = retoForm(level, week - 1); form.forEach((q, i) => assert.notEqual(key(q), key(before[i]), `N${level} semana ${week} posición ${i}`)); }
  }
  // N1 tiene pocos retos distintos (números hasta 10): se tolera alguna repetición, nunca en la misma posición de la semana anterior en los tres primeros ciclos.
  for (let week = 2; week <= 30; week++) {
    const form = retoForm(1, week), before = retoForm(1, week - 1);
    const repeated = form.slice(0, RETO_ITEMS_FREE).filter((q, i) => key(q) === key(before[i])).length;
    assert(repeated <= 2, `N1 semana ${week}: ${repeated} posiciones repetidas`);
    assert(new Set(form.slice(0, RETO_ITEMS_FREE).map(key)).size >= 20);
  }
  assert.notDeepEqual(retoForm(3, 1), retoForm(3, 2));
});

test('La dificultad interna es constante: cruces de decena y cifras invertidas en proporción fija', () => {
  for (const level of [3, 4]) for (let week = 1; week <= 12; week++) {
    const form = retoForm(level, week);
    const cross = (q) => (q.kind === 'sigue' ? q.answer % 10 === 0 : q.a % 10 === 0);
    for (const skill of ['sigue', 'antes']) {
      const items = form.filter((q) => q.skill === skill);
      assert.equal(items.length, 6); assert(items.every((q) => q.b === 1));
      assert.equal(items.filter(cross).length, 2, `N${level} semana ${week} ${skill}`);
    }
    assert(form.filter((q) => q.skill === 'serie').every((q) => q.b > 1));
  }
  for (let week = 1; week <= 12; week++) {
    const form = retoForm(4, week), inverted = (q) => (q.a % 10) * 10 + Math.floor(q.a / 10) === q.b;
    for (const skill of ['mayor', 'menor']) assert.equal(form.filter((q) => q.skill === skill && inverted(q)).length, 2);
  }
  // Niveles 1 y 2: números dentro de su rango; contar llega a 20.
  for (const [level, limit] of [[1, 10], [2, 20]]) for (const q of retoForm(level, 3)) assert(Math.max(q.a, q.answer) <= limit, JSON.stringify(q));
});

test('Se responde escribiendo, salvo al comparar', () => {
  for (const q of retoForm(4, 2)) {
    if (q.kind === 'mayor' || q.kind === 'menor') { assert.equal(q.options.length, 4); assert(q.options.includes(q.answer)); }
    else assert.equal(q.options, undefined);
  }
  assert(!validRetoItem({...retoForm(2, 1)[0], answer: 99}));
  assert(!validRetoItem({...retoForm(2, 1)[0], skill: 'otra'}));
  assert(!validRetoItem(null));
});

test('Opciones de quien aplica: valores por omisión y regla de serie', () => {
  assert.deepEqual(retoConfig(), {clock: true, feedback: 'signal', company: 'solo'});
  assert.deepEqual(retoConfig(), {...RETO_DEFAULTS});
  assert.deepEqual(retoConfig({clock: false, feedback: 'full', company: 'team'}), {clock: false, feedback: 'full', company: 'team'});
  assert.deepEqual(retoConfig({clock: 'no', feedback: 'x', company: 7}), {clock: false, feedback: 'signal', company: 'solo'});
  // Cambiar cualquier opción, el nivel o la modalidad abre otra serie.
  const base = retoSeriesKey(2, {});
  assert(base.startsWith(RETO_MATRIX));
  for (const other of [retoSeriesKey(3, {}), retoSeriesKey(2, {clock: false}), retoSeriesKey(2, {feedback: 'full'}), retoSeriesKey(2, {company: 'virtual'}), retoSeriesKey(2, {}, 'papel')]) assert.notEqual(other, base);
  assert.equal(retoSeriesKey(2, {clock: true, feedback: 'signal'}), base);
});

test('Resultados con reloj: rango amplio, cuatro aciertos son un reto cumplido', () => {
  const few = [0, 1, 2, 3, 4].map((position) => ({position, skill: 'contar', correct: position < 4, ms: 20000}));
  const low = retoScore(few, {}, RETO_SECONDS * 1000);
  assert.equal(low.status, 'completa');
  assert.deepEqual([low.correct, low.answered], [4, 5]);
  assert.deepEqual(low.ritmo, {id: 'reto.ritmo.v2', value: 2, numerator: 4, minutes: 2});
  assert.deepEqual(low.precision, {id: 'reto.precision.v1', value: 0.8, numerator: 4, denominator: 5});
  const many = Array.from({length: 40}, (_, position) => ({position, skill: position % 2 ? 'sigue' : 'mayor', correct: true, ms: 2900}));
  const high = retoScore(many, {}, RETO_SECONDS * 1000);
  assert.equal(high.ritmo.value, 20); assert.equal(high.precision.value, 1);
  assert.deepEqual(high.perfil.value, {mayor: {correct: 20, answered: 20}, sigue: {correct: 20, answered: 20}});
  assert.equal(retoScore([], {}, RETO_SECONDS * 1000).status, 'incompleta');
  // Terminar las 48 preguntas antes del límite conserva el denominador de la sonda.
  const fast = Array.from({length: RETO_ITEMS_CLOCK}, (_, position) => ({position, skill: 'sigue', correct: true, ms: 1000}));
  const early = retoScore(fast, {}, 48000);
  assert.deepEqual(early.ritmo, {id: 'reto.ritmo.v2', value: 24, numerator: 48, minutes: 2});
  const sample = Array.from({length: 36}, (_, position) => ({position, skill: 'sigue', correct: true, ms: 2500}));
  assert.deepEqual(retoScore(sample, {}, 90000).ritmo, {id: 'reto.ritmo.v2', value: 18, numerator: 36, minutes: 2});
  assert.deepEqual(retoScore(sample, {}, 90000, 'reto.ritmo.v1').ritmo, {id: 'reto.ritmo.v1', value: 24, numerator: 36, minutes: 1.5});
  // El tiempo nunca cuenta más que los dos minutos del reto.
  assert.equal(retoScore(few, {}, 999999).ritmo.minutes, 2);
});

test('Resultados sin reloj: el ritmo usa el tiempo de respuesta, incluidos los errores y sin los interrumpidos', () => {
  const responses = Array.from({length: 24}, (_, position) => ({position, skill: 'falta', correct: position % 4 !== 0, ms: 5000, interrupted: position === 5}));
  const s = retoScore(responses, {clock: false});
  assert.equal(s.status, 'completa');
  assert.deepEqual([s.correct, s.answered, s.interrupted], [18, 24, 1]);
  assert.equal(s.ritmo.minutes, round3(23 * 5000 / 60000));
  assert.equal(s.ritmo.numerator, 17); // el acierto del reto interrumpido no entra al ritmo
  assert.equal(s.ritmo.value, Math.round(17 / (23 * 5000 / 60000) * 100) / 100);
  assert.equal(s.precision.value, 0.75);
  assert.equal(retoScore(responses.slice(0, 19), {clock: false}).status, 'incompleta');
  const noisy = responses.map((r, i) => ({...r, interrupted: i < 4}));
  assert.equal(retoScore(noisy, {clock: false}).status, 'interrumpida');
});
const round3 = (n) => Math.round(n * 1000) / 1000;

test('Colocación provisional por 20 de 24 y semana de calendario', () => {
  assert.deepEqual(retoPlacement({1: 12}), {level: 1, decided: true});
  assert.deepEqual(retoPlacement({1: 22, 2: 19}), {level: 2, decided: true});
  assert.deepEqual(retoPlacement({1: 24}), {level: 2, decided: false});
  assert.deepEqual(retoPlacement({1: 24, 2: 20, 3: 21, 4: 24}), {level: 4, decided: true});
  assert.deepEqual(retoPlacement({}), {level: 1, decided: false});
  assert.equal(retoWeek(new Date(2027, 0, 4)), 1);
  assert.equal(retoWeek(new Date(2027, 0, 10)), 1);
  assert.equal(retoWeek(new Date(2027, 0, 11)), 2);
  assert.equal(retoWeek(new Date(2026, 11, 11)), 1);
});
