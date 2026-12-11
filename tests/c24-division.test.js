import test from 'node:test';
import assert from 'node:assert/strict';
import {makeQuestion, newSession, recordAttempt, validateReport, operate, operandLimit, TRAILS, OPERATIONS, SCHEMA} from '../web/core.js';
import {newRound, advance, answerRound, continueRound, currentQuestion, finishRound, validateRound, ARCADE_TRAILS} from '../web/arcade.js';
import {validGameRoundTask, validateTasks, TASK_SCHEMA} from '../web/assignments.js';
import {validContentTask, assignedItems} from '../web/task-content.js';
import {liveDeck, validateLiveConfig} from '../web/cloud-room-contract.js';
import {calmSceneHTML, workbenchHTML} from '../web/practice-view.js';
import {OPERATIONS as AULA_OPERATIONS} from '../web/aula-metrics.js';

const seeded = (seed) => () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);

test('C24: el camino de división existe con símbolo, palabra y validación propia', () => {
  assert.equal(TRAILS.division.symbol, '÷');
  assert.equal(OPERATIONS.division.word, 'entre');
  assert(ARCADE_TRAILS.includes('division'));
  assert(AULA_OPERATIONS.some((o) => o.id === 'division'));
  assert.equal(operate('division', 42, 6), 7);
  assert(Number.isNaN(operate('division', 7, 2)), 'una división inexacta nunca cuenta como respuesta');
  assert(Number.isNaN(operate('division', 7, 0)));
  assert.equal(operandLimit('division'), 100);
  assert.equal(operandLimit('suma'), 50);
});

test('C24: cada reto de división es exacto, acotado por nivel y con opciones válidas', () => {
  const rng = seeded(11);
  for (const level of [1, 2, 3, 4]) {
    const max = [3, 5, 8, 10][level - 1];
    for (let i = 0; i < 400; i++) {
      const q = makeQuestion('division', level, rng);
      assert.equal(q.a, q.b * q.answer);
      assert(q.b >= 2 && q.b <= max && q.answer >= 1 && q.answer <= max);
      assert(q.a <= 100);
      assert.equal(q.options.length, 4);
      assert.equal(new Set(q.options).size, 4);
      assert(q.options.includes(q.answer));
      assert(q.options.every((n) => Number.isInteger(n) && n >= 0 && n <= 2500));
    }
  }
});

test('C24: un informe con sesiones de división se valida y uno alterado se rechaza', () => {
  const s = newSession('division', 4, 'p-div');
  for (const q of s.questions) recordAttempt(q, q.answer);
  s.completedAt = new Date().toISOString();
  validateReport({schema: SCHEMA, profile: 'p-div', sessions: [s]});
  const bad = structuredClone(s);
  bad.questions[0].answer += 1;
  assert.throws(() => validateReport({schema: SCHEMA, profile: 'p-div', sessions: [bad]}));
});

test('C24: Río rápido acepta la división y su ronda completa es válida', () => {
  const round = newRound({trail: 'division', level: 3, profile: 'p-div', seed: 21});
  let guard = 0;
  while (!round.completedAt && guard++ < 200) {
    const q = currentQuestion(round);
    assert.equal(q.a, q.b * q.answer);
    for (let t = 0; t < 1500; t += 50) if (advance(round, 50).some((e) => e.type === 'time')) {finishRound(round); break;}
    if (round.completedAt) break;
    answerRound(round, q.answer);
    if (!continueRound(round)) finishRound(round);
  }
  validateRound(structuredClone(round));
});

test('C24: la división puede asignarse como ronda de juego y como paquete fijo', () => {
  const base = {schema: TASK_SCHEMA, classId: 'aula-1', id: 't-div', version: 1, title: 'Repartos', trail: 'division', recipientProfileIds: ['p-div'], assignedAt: '2026-12-10T00:00:00.000Z'};
  const game = {...base, contentId: 'game-round', contentVersion: 1, parameters: {mode: 'meta', level: 2}, completionRule: {kind: 'correct_items', count: 12}};
  assert(validGameRoundTask(game));
  assert(!validGameRoundTask({...game, parameters: {mode: 'meta', table: 4}}));
  const pack = {...base, id: 't-div-2', contentId: 'arithmetic-fixed-pack', contentVersion: 1, parameters: {level: 4}, completionRule: {kind: 'answered_items', count: 8}};
  assert(validContentTask(pack));
  validateTasks([game, pack]);
  const items = assignedItems(pack);
  assert.equal(items.length, 8);
  for (const q of items) {
    assert.equal(q.a, q.b * q.answer);
    assert(q.options.includes(q.answer) && new Set(q.options).size === 4);
  }
  // Los paquetes ya publicados de sumas no cambian.
  assert.deepEqual(assignedItems({...pack, trail: 'suma', parameters: {level: 1}}).map((q) => [q.a, q.b]), [[2, 3], [5, 4], [1, 6], [7, 2], [4, 4], [8, 1], [3, 5], [6, 3]]);
});

test('C24: las salas del aula generan repartos exactos y conservan el generador v1 de los demás caminos', () => {
  const config = {trail: 'division', level: 4, circuit: 'bosque', mode: 'race'};
  validateLiveConfig(config);
  const deck = liveDeck(config, 99);
  for (const q of deck) {
    assert.equal(q.a, q.b * q.answer);
    assert(q.b <= 10 && q.answer <= 10);
    assert(q.prompt.includes('÷'));
  }
  const multi = liveDeck({trail: 'multi', level: 2, circuit: 'bosque', mode: 'race'}, 99);
  assert(multi.every((q) => q.answer === q.a * q.b && q.prompt.includes('×')));
});

test('C24: A mi ritmo muestra la escena y el modelo de reparto sin fallar', () => {
  const html = calmSceneHTML('division');
  assert.match(html, /repartos/i);
  const model = workbenchHTML('division', {a: 24, b: 4, answer: 6, exploreCount: 6});
  assert.match(model, /4 grupos × 6 en cada grupo = 24 de 24: no sobra nada/);
  assert.match(workbenchHTML('division', {a: 24, b: 4, answer: 6, exploreCount: 6}), /data-explore="1"[^>]*disabled/);
});
