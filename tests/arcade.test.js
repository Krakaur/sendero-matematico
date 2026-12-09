import test from 'node:test';
import assert from 'node:assert/strict';
import {newRound, advance, answerRound, continueRound, currentQuestion, finishRound, roundStats, validateRound, validateRoundReport, mergeRounds, playerRank, rivalFinishMs, calibratePace, standings, ROUND_SCHEMA} from '../web/arcade.js';
import {validateTasks, validGameRoundTask, TASK_SCHEMA} from '../web/assignments.js';

const play = (round, {wrongEvery = 0, missEvery = 0, thinkMs = 1500} = {}) => {
  let n = 0;
  while (!round.completedAt) {
    const q = currentQuestion(round);
    n++;
    const missing = missEvery && n % missEvery === 0;
    let waited = 0;
    while (!q.missed && waited < (missing ? round.gateMs + 50 : thinkMs)) {
      const events = advance(round, 50);
      waited += 50;
      if (events.some((e) => e.type === 'time')) {finishRound(round); return round;}
    }
    if (!q.missed) {
      if (wrongEvery && n % wrongEvery === 0) answerRound(round, q.options.find((o) => o !== q.answer));
      answerRound(round, q.answer);
    }
    if (!continueRound(round)) {finishRound(round); return round;}
  }
  return round;
};

test('A 60-second round ends on time, counts solved items and produces a valid record', () => {
  const quick = [{trail: 'suma', questions: Array.from({length: 8}, () => ({level: 1, timingProtocol: 1, hint: false, timingInterrupted: false, attempts: [5], answer: 5, activeMs: 2000}))}];
  const round = play(newRound({trail: 'suma', level: 1, profile: 'p-1', seed: 7, sessions: quick}), {wrongEvery: 4, missEvery: 9});
  assert.equal(round.elapsedMs, 60000);
  const stats = roundStats(round);
  assert(stats.solved > 20, 'a child answering every 1.5 s should solve many items');
  assert(stats.corrected > 0 && stats.missed > 0);
  assert.equal(round.result.solved, stats.solved);
  assert(stats.accuracy < 100 && stats.accuracy > 50);
  assert.equal(validateRound(structuredClone(round)).id, round.id);
  assert.equal(round.schema, ROUND_SCHEMA);
});

test('Correct answers move the player immediately; errors cost time; missed gates are recorded', () => {
  const round = newRound({trail: 'multi', level: 2, profile: 'p-1', seed: 3});
  const q = currentQuestion(round);
  advance(round, 200);
  advance(round, 200);
  const wrong = q.options.find((o) => o !== q.answer);
  assert.equal(answerRound(round, wrong).type, 'error');
  assert.equal(answerRound(round, wrong), null, 'the same wrong option cannot be repeated');
  assert.equal(answerRound(round, q.answer).type, 'recover');
  assert.equal(q.firstResponseMs, 400);
  continueRound(round);
  const second = currentQuestion(round);
  assert.notEqual(second, q);
  for (let t = 0; t <= round.gateMs; t += 100) advance(round, 100);
  assert.equal(second.missed, true);
  assert.equal(answerRound(round, second.answer), null, 'a passed gate cannot be answered');
});

test('Rivals follow a calibrated pace and the finish order is decided by time in the goal race', () => {
  const slowHistory = [{trail: 'suma', questions: Array.from({length: 8}, () => ({level: 1, timingProtocol: 1, hint: false, timingInterrupted: false, attempts: [5], answer: 5, activeMs: 9000}))}];
  assert(calibratePace('suma', 1, slowHistory).paceMs === 9000);
  const round = newRound({trail: 'suma', level: 1, kind: 'meta', profile: 'p-1', seed: 11, sessions: slowHistory});
  assert.equal(round.target, 12);
  const finishes = [0, 1, 2].map((i) => rivalFinishMs(round, i));
  assert(finishes.every((f) => f > 60000 && f < 200000), 'slow history makes rivals reachable');
  play(round, {thinkMs: 2000});
  assert.equal(roundStats(round).solved, 12);
  assert.equal(playerRank(round), 1, 'a faster child than the history wins');
  assert.equal(standings(round)[0].index, 0);
  validateRound(structuredClone(round));
});

test('A child at the 20-second baseline can reach every gate and race calibrated rivals', () => {
  const sierra = [{trail: 'suma', questions: Array.from({length: 8}, () => ({level: 1, timingProtocol: 1, hint: false, timingInterrupted: false, attempts: [5], answer: 5, activeMs: 20000}))}];
  assert.equal(newRound({trail: 'suma', level: 1, profile: 'p-0', seed: 1}).paceMs, 15000, 'default rivals start at 4 per minute');
  const round = newRound({trail: 'suma', level: 1, profile: 'p-1', seed: 2, sessions: sierra});
  assert.equal(round.paceMs, 20000);
  assert(round.gateMs > 20000, 'the gate leaves time for a 20 s answer');
  play(round, {thinkMs: 20000});
  const stats = roundStats(round);
  assert.equal(stats.missed, 0);
  assert(stats.solved >= 2, 'about 3 answers fit in 60 s at 20 s each');
  validateRound(structuredClone(round));
});

test('A child answering in 0.6 s (about 80 per minute) is recorded, calibrates fast rivals and stays under 32 KiB', () => {
  const fast = [{trail: 'multi', questions: Array.from({length: 8}, () => ({level: 4, timingProtocol: 1, hint: false, timingInterrupted: false, attempts: [6], answer: 6, activeMs: 700}))}];
  const round = newRound({trail: 'multi', level: 4, profile: 'p-f', seed: 8, sessions: fast});
  assert.equal(round.paceMs, 700, 'rivals can follow a very fast child');
  play(round, {thinkMs: 600});
  const stats = roundStats(round);
  assert(stats.rate >= 75, 'about 80 per minute is possible');
  assert(new TextEncoder().encode(JSON.stringify(round)).length < 32768);
  validateRound(structuredClone(round));
});

test('Round validation rejects tampered records', () => {
  const round = play(newRound({trail: 'resta', level: 2, profile: 'p-2', seed: 5}));
  const bad = structuredClone(round);
  bad.questions[0].answer += 1;
  assert.throws(() => validateRound(bad));
  const lying = structuredClone(round);
  lying.result.solved += 1;
  assert.throws(() => validateRound(lying));
  const orphan = structuredClone(round);
  orphan.assignmentId = 'x';
  assert.throws(() => validateRound(orphan));
  assert.equal(validateRoundReport({schema: 'sendero.round-report.v1', profile: 'p-2', rounds: [round]}).rounds.length, 1);
  assert.throws(() => validateRoundReport({schema: 'sendero.round-report.v1', profile: 'other', rounds: [round]}));
  const merged = mergeRounds([round], [round, {...structuredClone(round), id: 'r-2'}]);
  assert.equal(merged.added, 1);
});

test('Game-round tasks: fixed table or level, 60 s or 12 correct, and assigned rounds must match them', () => {
  const base = {schema: TASK_SCHEMA, classId: 'c-1', id: 't-1', version: 1, title: 'Tabla del 7 en el río', trail: 'multi', contentId: 'game-round', contentVersion: 1, parameters: {mode: 'tiempo', table: 7}, completionRule: {kind: 'timed_round', seconds: 60}, recipientProfileIds: ['p-1'], assignedAt: '2026-12-08T10:00:00Z'};
  assert(validGameRoundTask(base));
  assert.equal(validateTasks([base]).length, 1);
  assert(!validGameRoundTask({...base, parameters: {mode: 'tiempo', table: 15}}), 'multi tables stop at 12');
  assert(!validGameRoundTask({...base, completionRule: {kind: 'answered_items', count: 8}}));
  assert(validGameRoundTask({...base, trail: 'suma', parameters: {mode: 'meta', level: 2}, completionRule: {kind: 'correct_items', count: 12}}));
  const {recipientProfileIds, ...snapshot} = base;
  const round = play(newRound({trail: 'multi', level: 3, profile: 'p-1', seed: 9, content: {source: 'assigned', table: 7}, assignment: snapshot}));
  assert(round.questions.every((q) => q.a === 7), 'the fixed table is respected');
  validateRound(structuredClone(round));
  const wrongTable = structuredClone(round);
  wrongTable.kind = 'meta';
  assert.throws(() => validateRound(wrongTable));
});
