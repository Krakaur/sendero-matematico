import test from 'node:test';
import assert from 'node:assert/strict';
import {itemEvidence, summarizeItems, bandOf, operationMap, masteryByOperation, factGrid, gameTaskRows, THRESHOLDS} from '../web/aula-metrics.js';
import {newJoinCode, normalizeJoinCode, joinCodeHash, joinLink, readJoinFragment, formatJoinCode, JOIN_ALPHABET} from '../web/join-code.js';
import {parseRosterNames, qrSVG} from '../web/aula-view.js';
import {openDatabase, receiver, issueAccess} from '../server/receiver.mjs';
import {newRound, advance, answerRound, continueRound, currentQuestion, finishRound} from '../web/arcade.js';
import {TASK_SCHEMA} from '../web/assignments.js';

const session = (profile, trail, items) => ({profile, trail, completedAt: '2026-12-01T10:00:00Z', questions: items.map(([a, b, ok, ms]) => ({a, b, answer: trail === 'suma' ? a + b : a * b, attempts: ok ? [trail === 'suma' ? a + b : a * b] : [0, trail === 'suma' ? a + b : a * b], timingProtocol: 1, hint: false, activeMs: ms}))});

test('Bands cross first-attempt accuracy with rate, and require enough evidence', () => {
  assert.equal(bandOf({n: 3, accuracy: 100, rate: 40}), 'sin');
  assert.equal(bandOf({n: 10, accuracy: 95, rate: 25}), 'fluido');
  assert.equal(bandOf({n: 10, accuracy: 95, rate: 3}), 'seguro', 'below the 4/min baseline');
  assert.equal(bandOf({n: 10, accuracy: 95, rate: 4}), 'fluido', 'the baseline itself counts');
  assert.equal(bandOf({n: 10, accuracy: 95, rate: 12}, 8, 20), 'seguro', 'a teacher may raise the reference');
  assert.equal(bandOf({n: 10, accuracy: 80, rate: 40}), 'practica');
  assert.equal(bandOf({n: 10, accuracy: 50, rate: 40}), 'revisar');
  const fast = session('p-1', 'multi', Array.from({length: 10}, (_, i) => [7, i + 1, true, 2000]));
  const slow = session('p-2', 'multi', Array.from({length: 10}, (_, i) => [7, i + 1, i > 0, 20000]));
  const items = itemEvidence([fast, slow, {profile: 'p-1', trail: 'razonar', questions: []}]);
  assert.equal(items.length, 20);
  const s = summarizeItems(items.filter((i) => i.profile === 'p-1'));
  assert.equal(s.rate, 30);
  const map = operationMap(['p-1', 'p-2'], items);
  assert.equal(map[0].cells.multi.band, 'fluido');
  assert.equal(map[1].cells.multi.band, 'seguro');
  assert.equal(map[1].cells.suma.band, 'sin');
  const mastery = masteryByOperation(map);
  assert.equal(mastery.multi.fluent, 1);
  assert.equal(mastery.multi.withData, 2);
  assert.equal(THRESHOLDS.referenceRate, 4);
  assert.equal(operationMap(['p-2'], items, 2)[0].cells.multi.band, 'fluido', '3/min passes a 2/min reference');
});

test('The fact heatmap groups attempts by fact and lists the hardest ones', () => {
  const s1 = session('p-1', 'multi', [[7, 8, false, 0], [7, 8, false, 0], [7, 2, true, 1500], [7, 2, true, 1600], [6, 8, true, 4000], [6, 8, false, 0]]);
  const grid = factGrid(itemEvidence([s1]), 'multi');
  assert.deepEqual(grid.rows, [6, 7]);
  assert.deepEqual(grid.cols, [2, 8]);
  assert.equal(grid.cells['7,8'].band, 'revisar');
  assert.equal(grid.cells['7,2'].band, 'fluido');
  assert.equal(grid.hardest[0].key, '7,8');
  assert.equal(factGrid(itemEvidence([s1]), 'multi', 'other').rows.length, 0);
});

test('Rounds feed the same evidence, including gates that passed unanswered', () => {
  const round = newRound({trail: 'multi', level: 2, profile: 'p-9', seed: 4});
  for (let i = 0; i < 6; i++) {
    const q = currentQuestion(round);
    advance(round, 200); advance(round, 200); advance(round, 200);
    if (i === 2) {for (let t = 0; t <= round.gateMs; t += 200) advance(round, 200);} else answerRound(round, q.answer);
    continueRound(round);
  }
  finishRound(round);
  const items = itemEvidence([], [round]);
  assert.equal(items.length, 6);
  assert.equal(items.filter((i) => !i.first).length, 1);
  assert.equal(summarizeItems(items).medianMs, 600);
  const task = {schema: TASK_SCHEMA, classId: 'c', id: 't', version: 1, recipientProfileIds: ['p-9', 'p-10']};
  const assigned = {...structuredClone(round), assignment: {classId: 'c', id: 't', version: 1}};
  const rows = gameTaskRows(task, [assigned]);
  assert.equal(rows[0].rounds, 1);
  assert.equal(rows[1].rounds, 0);
});

test('Join codes are short, unambiguous, hashed and travel in a QR link without the token', async () => {
  const code = newJoinCode();
  assert.equal(code.length, 8);
  assert([...code].every((c) => JOIN_ALPHABET.includes(c)));
  assert(!/[01OIL]/.test(JOIN_ALPHABET));
  assert.equal(normalizeJoinCode(formatJoinCode(code).toLowerCase()), code);
  assert.equal(normalizeJoinCode('ABCD-EFG0'), null);
  assert.match(await joinCodeHash(code), /^[a-f0-9]{64}$/);
  const link = joinLink('https://example.org/app/index.html#explorar', 'https://aula.example.org', code);
  assert(link.startsWith('https://example.org/app/index.html#unirse='));
  assert.deepEqual(readJoinFragment(new URL(link).hash), {endpoint: 'https://aula.example.org', code});
  assert.equal(readJoinFragment('#unirse=bad'), null);
  assert.throws(() => joinLink('https://example.org/', 'http://evil.example.org', code));
  assert.match(qrSVG(link), /^<svg class="qr"/);
  assert.deepEqual(parseRosterNames('1 Ana\n\nBeto\n7) Carla Díaz', 1), [{list: 1, name: 'Ana'}, {list: 2, name: 'Beto'}, {list: 7, name: 'Carla Díaz'}]);
  assert.throws(() => parseRosterNames(Array.from({length: 31}, (_, i) => 'N' + i).join('\n')));
});

test('Local receiver: codes create pending seats, redeem once, expire with revocation and accept rounds', async () => {
  const db = openDatabase(':memory:');
  db.prepare('INSERT INTO rooms(id,name) VALUES(?,?)').run('room-1', 'Aula');
  const teacher = 't'.repeat(64);
  issueAccess(db, 'room-1', 'teacher', teacher);
  const server = receiver(db, {origins: []}).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = (path, body, token = teacher) => fetch(base + path, {method: body ? 'POST' : 'GET', headers: {...(token ? {Authorization: 'Bearer ' + token} : {}), ...(body ? {'Content-Type': 'application/json'} : {})}, body: body ? JSON.stringify(body) : undefined});
  try {
    const created = await (await call('/students/codes', {count: 2})).json();
    assert.equal(created.codes.length, 2);
    let roster = (await (await call('/students')).json()).students;
    assert.equal(roster.filter((s) => s.pending).length, 2);
    assert(!JSON.stringify(roster).includes(created.codes[0].code), 'the server never lists codes');
    const joined = await call('/join', {code: created.codes[0].code.toLowerCase()}, null);
    assert.equal(joined.status, 200);
    const invitation = await joined.json();
    assert.equal(invitation.role, 'student');
    assert.equal(invitation.classId, 'room-1');
    assert.equal((await call('/join', {code: created.codes[0].code}, null)).status, 404, 'one use only');
    roster = (await (await call('/students')).json()).students;
    assert.equal(roster.filter((s) => s.pending).length, 1);
    await call('/students/revoke', {id: created.codes[1].id});
    assert.equal((await call('/join', {code: created.codes[1].code}, null)).status, 404, 'revoked seat cannot be redeemed');
    // Rondas: el estudiante entrega y el docente lee con cursor.
    const round = newRound({trail: 'suma', level: 1, profile: 'p-ana', seed: 3});
    answerRound(round, currentQuestion(round).answer); advance(round, 1000);
    finishRound(round);
    const sent = await call('/rounds', {schema: 'sendero.round-report.v1', profile: 'p-ana', rounds: [round]}, invitation.token);
    assert.equal(sent.status, 200);
    assert.deepEqual((await sent.json()).accepted, [round.id]);
    assert.equal((await call('/rounds', {schema: 'sendero.round-report.v1', profile: 'p-other', rounds: [{...round, profile: 'p-other'}]}, invitation.token)).status, 403, 'the seat is bound to one profile');
    const read = await (await call('/rounds?after=0')).json();
    assert.equal(read.reports[0].rounds[0].id, round.id);
    assert.equal((await (await call('/rounds?after=' + read.cursor)).json()).reports.length, 0);
    assert.equal((await call('/rounds?after=0', null, invitation.token)).status, 403, 'students cannot read rounds');
    assert.equal((await call('/students/codes', {count: 30})).status, 200);
    assert.equal((await call('/students/codes', {count: 30})).status, 409, 'class limit counts pending seats');
    assert.equal((await call('/students/codes', {count: 31})).status, 400, 'batch limit');
  } finally {
    server.close();
  }
});
