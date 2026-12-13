import test from 'node:test';
import assert from 'node:assert/strict';
import {newRound, advance, answerRound, continueRound, currentQuestion, finishRound, roundStats, validateRound, validateRoundReport, mergeRounds, playerRank, calibratePace, standings, liveRate, ROUND_SCHEMA, ROUND_PROTOCOL} from '../web/arcade.js';
import {validateTasks, validGameRoundTask, TASK_SCHEMA} from '../web/assignments.js';

const history = (ms, trail = 'suma', level = 1) => [{trail, questions: Array.from({length: 10}, () => ({level, timingProtocol: 1, hint: false, timingInterrupted: false, attempts: [5], answer: 5, activeMs: ms}))}];

const play = (round, {wrongEvery = 0, thinkMs = 1500} = {}) => {
  let n = 0;
  while (!round.completedAt) {
    const q = currentQuestion(round);
    n++;
    for (let waited = 0; waited < thinkMs; waited += 50) {
      if (advance(round, 50).some((e) => e.type === 'time')) {finishRound(round); return round;}
    }
    if (wrongEvery && n % wrongEvery === 0) answerRound(round, q.options.find((o) => o !== q.answer));
    answerRound(round, q.answer);
    if (!continueRound(round)) {finishRound(round); return round;}
  }
  return round;
};

test('The default race is to the goal: 12 correct answers end it and the record is valid', () => {
  const round = play(newRound({trail: 'suma', level: 1, profile: 'p-1', seed: 7, sessions: history(3000)}), {thinkMs: 3000, wrongEvery: 5});
  assert.equal(round.kind, 'meta');
  assert.equal(round.roundProtocol, ROUND_PROTOCOL);
  assert.equal(round.score, 12);
  assert(roundStats(round).errors > 0);
  assert(round.questions.every((q) => !q.missed), 'no gate ever passes the child by');
  validateRound(structuredClone(round));
  assert.equal(round.schema, ROUND_SCHEMA);
});

test('Goal races preserve sub-millisecond finish times and accept historical rounded durations', () => {
  const round = newRound({trail:'suma', level:1, profile:'p-timing', seed:4});
  advance(round, 0.25);
  play(round);
  assert.equal(round.finishMs, round.elapsedMs);
  assert.equal(round.finishMs % 1, 0.25);
  assert.equal(round.result.elapsedMs, Math.round(round.elapsedMs));
  assert.equal(validateRound(round), round);
  const historical = {...round, elapsedMs:round.result.elapsedMs};
  const original = JSON.stringify(historical);
  assert.equal(validateRound(historical), historical);
  assert.equal(JSON.stringify(historical), original);
  for (const finishMs of [-0.1, NaN, Infinity, historical.elapsedMs + 0.5, historical.elapsedMs + 1]) {
    assert.throws(() => validateRound({...historical, finishMs}));
  }
  assert.throws(() => validateRound({...historical, elapsedMs:round.finishMs - 0.1}));
  assert.throws(() => validateRound({...historical, score:round.target - 1}));
});

test('Everyone keeps moving: rivals score continuously around the child\'s own pace', () => {
  const round = newRound({trail: 'suma', level: 1, kind: 'tiempo', profile: 'p-1', seed: 3, sessions: history(6000)});
  assert.deepEqual([...round.rivals.rates].sort((a, b) => a - b), [8.5, 11, 14], 'slower, even and faster than 10 per minute');
  for (let t = 0; t < 30000; t += 100) advance(round, 100);
  assert(round.rivals.scores.every((x) => x > 0), 'no rival stays still');
});

test('Rivals follow the child halfway: a faster child pulls ahead, a slower one is overtaken', () => {
  const outcome = (thinkMs) => {
    const ranks = [];
    for (let seed = 1; seed <= 40; seed++) ranks.push(play(newRound({trail: 'suma', level: 1, profile: 'p', seed, sessions: history(15000)}), {thinkMs}).result.rank);
    return ranks.filter((r) => r === 1).length;
  };
  const faster = outcome(10500), own = outcome(15000), slower = outcome(19500);
  assert(faster > own && own > slower, `wins: faster ${faster}, own ${own}, slower ${slower}`);
  assert(faster >= 28, 'improving 30% usually wins');
  assert(slower <= 6, 'slowing down 30% rarely wins');
});

test('An error steps the canoe back one stretch and accuracy matters', () => {
  const round = newRound({trail: 'multi', level: 2, profile: 'p-1', seed: 3});
  const q = currentQuestion(round);
  advance(round, 200); advance(round, 200);
  answerRound(round, q.answer);
  continueRound(round);
  const q2 = currentQuestion(round);
  assert.equal(round.score, 1);
  assert.equal(answerRound(round, q2.options.find((o) => o !== q2.answer)).type, 'error');
  assert.equal(round.score, 0);
  assert.equal(answerRound(round, q2.answer).type, 'recover');
  assert.equal(round.score, 1);
  assert.equal(q.firstResponseMs, 400);
  assert.equal(liveRate(round, 4000), null, 'the live rate waits for evidence');
});

test('Baseline 20 s and ceiling 80 per minute both produce close, valid races', () => {
  const sierra = newRound({trail: 'suma', level: 1, profile: 'p-s', seed: 2, sessions: history(20000)});
  assert.equal(sierra.paceMs, 20000);
  assert.equal(newRound({trail: 'suma', level: 1, profile: 'p-0', seed: 1}).paceMs, 20000, 'without history rivals start at the slowest baseline');
  play(sierra, {thinkMs: 20000});
  assert([1, 2, 3].includes(sierra.result.rank));
  validateRound(structuredClone(sierra));
  const fast = newRound({trail: 'multi', level: 4, kind: 'tiempo', profile: 'p-f', seed: 8, sessions: history(700, 'multi', 4)});
  assert.equal(fast.paceMs, 700);
  play(fast, {thinkMs: 600});
  assert(roundStats(fast).rate >= 75, 'about 80 per minute is possible');
  assert(new TextEncoder().encode(JSON.stringify(fast)).length < 32768);
  validateRound(structuredClone(fast));
  assert.equal(standings(fast)[0].distance >= standings(fast)[3].distance, true);
  assert(calibratePace('multi', 4, history(700, 'multi', 4)).paceMs === 700);
  assert([1, 2, 3, 4].includes(playerRank(fast)));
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

test('El tiempo decimal que mide Android genera una ronda válida y conserva la precisión de las rondas anteriores', () => {
  const ms = 4505.699999999255;
  const profile = 'alumno-prueba';
  const round = newRound({trail:'suma',level:1,profile,sessions:history(ms),seed:7});
  assert.equal(round.paceMs,ms);
  play(round);
  const original=structuredClone(round);
  const report=JSON.parse(JSON.stringify({schema:'sendero.round-report.v1',profile,rounds:[round]}));
  assert.equal(validateRoundReport(report).rounds[0].paceMs,ms);
  assert.deepEqual(round,original);
  for(const paceMs of [699.99,30000.01,NaN,Infinity,'4505.7']){
    assert.throws(()=>validateRound({...round,paceMs}),/Ritmo de calibración/);
  }
});

test('Game-round tasks: fixed table or level, 60 s or 12 correct, and assigned rounds must match them', () => {
  const base = {schema: TASK_SCHEMA, classId: 'c-1', id: 't-1', version: 1, title: 'Tabla del 7 en el río', trail: 'multi', contentId: 'game-round', contentVersion: 1, parameters: {mode: 'tiempo', table: 7}, completionRule: {kind: 'timed_round', seconds: 60}, recipientProfileIds: ['p-1'], assignedAt: '2026-12-08T10:00:00Z'};
  assert(validGameRoundTask(base));
  assert.equal(validateTasks([base]).length, 1);
  assert(!validGameRoundTask({...base, parameters: {mode: 'tiempo', table: 15}}), 'multi tables stop at 12');
  assert(!validGameRoundTask({...base, completionRule: {kind: 'answered_items', count: 8}}));
  assert(validGameRoundTask({...base, trail: 'suma', parameters: {mode: 'meta', level: 2}, completionRule: {kind: 'correct_items', count: 12}}));
  const {recipientProfileIds, ...snapshot} = base;
  const round = play(newRound({trail: 'multi', level: 3, kind: 'tiempo', profile: 'p-1', seed: 9, content: {source: 'assigned', table: 7}, assignment: snapshot}));
  assert(round.questions.every((q) => q.a === 7), 'the fixed table is respected');
  validateRound(structuredClone(round));
  const wrongTable = structuredClone(round);
  wrongTable.kind = 'meta';
  assert.throws(() => validateRound(wrongTable));
});

test('el último cuadro respeta la bocina para todos los rivales y la pregunta activa', () => {
  const round = newRound({trail: 'suma', kind: 'tiempo', profile: 'prueba', level: 1, seed: 38, now: 0});
  function until(ms) {
    while (round.elapsedMs < ms) advance(round, Math.min(50, ms - round.elapsedMs));
  }
  for (const ms of [10000, 25000, 40000]) {
    until(ms);
    answerRound(round, currentQuestion(round).answer);
    continueRound(round);
  }
  until(59999);
  assert.equal(round.rivals.nextMs[0], 60038);
  const exact = structuredClone(round);
  const over = structuredClone(round);
  assert.deepEqual(advance(exact, 1), advance(over, 50));
  assert.deepEqual(exact, over);
  assert.equal(currentQuestion(over).activeMs - currentQuestion(round).activeMs, 1);
  assert.equal(playerRank(over), 1);

  // A scheduled attempt at the exact limit still takes place.
  const boundary = structuredClone(round);
  boundary.rivals.nextMs[0] = 60000;
  const events = advance(boundary, 50);
  assert.ok(events.some(event => event.type === 'rivalHit' && event.at === 60000));
  assert.equal(events.at(-1).type, 'time');
});
