import test from 'node:test';
import assert from 'node:assert/strict';
import {applyExchange, classroomUseStatus, exchangeClassroom} from '../web/classroom.js';
import {finishRound, newRound} from '../web/arcade.js';
import {newRetoRun, retoAddRecord, retoFinish, RETO_MAX_RECORDS} from '../web/reto-run.js';
import {techContext, usageAdd, usageEnd, usageStart, useEvidence, USAGE_MAX_RECORDS} from '../web/usage.js';

const profile = 'student-test';
const receiptDate = '2026-12-12T19:00:00.000Z';

function student() {
  return {profile, sessions: [], classroom: {
    role: 'student', enabled: true, classId: 'class-a', endpoint: 'https://classroom.test', token: 'fixture',
    capabilities: ['rounds-v1', 'use-v1', 'paged-reports'], capabilitiesAt: Date.now(),
  }};
}

function usage(id) {
  const started = usageStart({profile, game: 'camino', trail: 'suma', mode: 'exploracion', level: 1,
    version: '0.32.1', ref: id, context: techContext({online: false}), now: '2026-12-12T18:00:00.000Z'});
  return {...usageEnd(started, {status: 'terminada', answered: 3, activeMs: 9000, now: receiptDate}), id};
}

function weeklyRecord() {
  return retoFinish(newRetoRun({level: 1, week: 2, config: {}, version: '0.32.1', profile, now: '2026-12-12T18:00:00.000Z'}),
    {abandoned: true, elapsedMs: 3000, now: receiptDate});
}

function classroom(reject, requests) {
  return async function fetcher(url, init) {
    if (new URL(url).pathname === '/tasks') return Response.json({tasks: []});
    const report = JSON.parse(init.body);
    const lists = report.rounds ? {rounds: report.rounds} : {retos: report.retos, usage: report.usage};
    const ids = Object.fromEntries(Object.entries(lists).map(([kind, items]) => [kind, items.map(item => item.id)]));
    requests.push(Object.values(ids).flat());
    const failure = reject(requests.at(-1));
    if (failure) return Response.json({error: failure.error || 'invalid_request'}, {status: failure.status});
    return Response.json({classId: 'class-a', profile, accepted: report.rounds ? ids.rounds : ids, receivedAt: receiptDate});
  };
}

test('El historial se recorta y la cola conserva el original sin acuse, con el aula y el perfil correctos', async () => {
  const state = student();
  const reto = weeklyRecord();
  state.retos = Array.from({length: RETO_MAX_RECORDS}, (_, i) => ({...reto, id: 'reto-' + i}));
  state.retos = retoAddRecord(state.retos, {...reto, id: 'next'}, state);
  const first = usage('first');
  state.usage = [first, ...Array.from({length: USAGE_MAX_RECORDS - 1}, (_, i) => usage('u-' + i))];
  state.usage = usageAdd(state.usage, usage('next'), state);
  assert.equal(state.retos.length, RETO_MAX_RECORDS);
  assert.equal(state.usage.length, USAGE_MAX_RECORDS);
  assert.equal(useEvidence(state, 'retos')[0].id, 'reto-0');
  assert.deepEqual(useEvidence(state, 'usage')[0], first);
  const restored = JSON.parse(JSON.stringify(state));
  restored.classroom.classId = 'different';
  assert.equal(useEvidence(restored, 'usage').some(u => u.id === 'first'), false);
  restored.classroom.classId = 'class-a';
  assert.equal(useEvidence(restored, 'usage')[0].id, 'first');
  const requests = [];
  const result = await exchangeClassroom(restored, classroom(() => null, requests));
  applyExchange(restored, result);
  assert(requests[0].includes('first'));
  assert(requests[0].includes('reto-0'));
  assert.deepEqual(classroomUseStatus(restored, 'usage', 'first'), {stage: 'acknowledged', receivedAt: receiptDate});
  assert.equal(restored.useOutboxes[0].usage.length, 0);
  assert.equal(restored.useOutboxes[0].retos.length, 0);
});

test('Aislar un rechazo permite recibir a los otros y reintentar al rechazado por separado', async () => {
  for (const status of [400, 403]) {
    const state = student(), requests = [];
    state.usage = ['a', 'bad', 'c'].map(usage);
    const fetcher = classroom(ids => ids.includes('bad') && {status}, requests);
    const result = await exchangeClassroom(state, fetcher, {isolateRejected: true});
    applyExchange(state, result);
    assert.deepEqual(state.classroom.useReceived.usage.sort(), ['a', 'c']);
    assert.deepEqual(state.classroom.useRejected.usage, ['bad']);
    assert.equal(classroomUseStatus(state, 'usage', 'bad').receivedAt, null);
    assert(requests.some(ids => ids.length === 1 && ids[0] === 'bad'));
    const retry = await exchangeClassroom(state, classroom(() => null, requests), {retryRejected: true});
    applyExchange(state, retry);
    assert.deepEqual(classroomUseStatus(state, 'usage', 'bad'), {stage: 'acknowledged', receivedAt: receiptDate});
    assert.deepEqual(state.classroom.useRejected.usage, []);
  }
});

test('El rechazo general por credenciales, cuota o indisponibilidad mantiene todo pendiente', async () => {
  for (const failure of [{status: 403, error: 'profile'}, {status: 401}, {status: 409}, {status: 429}, {status: 503}]) {
    const state = student(), requests = [];
    state.usage = [usage('one'), usage('two')];
    await assert.rejects(exchangeClassroom(state, classroom(() => failure, requests), {isolateRejected: true}), error => error.status === failure.status);
    assert.equal(requests.length, 1);
    assert.equal(classroomUseStatus(state, 'usage', 'one').stage, 'pending');
  }
});

test('La sincronización automática aísla con una petición por canal y recupera falsos acuses históricos', async () => {
  const state = student(), requests = [];
  state.usage = ['old-1', 'old-2', 'good', 'bad'].map(usage);
  state.classroom.useReceived = {retos: [], usage: ['old-1', 'old-2']};
  state.classroom.useRejected = structuredClone(state.classroom.useReceived);
  for (let i = 0; i < 5; i++) {
    const before = requests.length;
    const result = await exchangeClassroom(state, classroom(ids => ids.includes('bad') && {status: 400}, requests));
    applyExchange(state, result);
    assert.equal(requests.length - before, 1);
  }
  assert.deepEqual(requests, [['old-1'], ['old-2'], ['good', 'bad'], ['good'], ['bad']]);
  assert.deepEqual(state.classroom.useReceived.usage.sort(), ['good', 'old-1', 'old-2']);
  assert.deepEqual(state.classroom.useRejected.usage, ['bad']);
});

test('El envío dirigido elige la ronda pulsada aunque tenga más de cuatro delante', async () => {
  const state = student(), requests = [];
  state.rounds = Array.from({length: 7}, (_, i) => ({
    ...finishRound(newRound({trail: 'suma', profile, seed: i + 1})), id: 'round-' + i,
  }));
  const result = await exchangeClassroom(state, classroom(() => null, requests), {target: {kind: 'rounds', id: 'round-6'}});
  applyExchange(state, result);
  assert.deepEqual(requests, [['round-6']]);
  assert.deepEqual(classroomUseStatus(state, 'rounds', 'round-6'), {stage: 'acknowledged', receivedAt: receiptDate});
});

test('El reto elegido se envía solo y presenta su propio acuse; no usa el de una aventura', async () => {
  const state = student(), requests = [], reto = weeklyRecord();
  state.retos = Array.from({length: 7}, (_, i) => ({...reto, id: 'reto-' + i}));
  state.usage = [usage('espera')];
  const result = await exchangeClassroom(state, classroom(() => null, requests), {target: {kind: 'retos', id: 'reto-6'}});
  applyExchange(state, result);
  assert.deepEqual(requests, [['reto-6']]);
  assert.deepEqual(classroomUseStatus(state, 'retos', 'reto-6'), {stage: 'acknowledged', receivedAt: receiptDate});
  assert.equal(classroomUseStatus(state, 'usage', 'espera').stage, 'pending');
  assert.equal(state.classroom.lastReceipt, receiptDate);
});
