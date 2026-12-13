import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {Miniflare, convertV4MiniflareOptions} from 'miniflare';
import {newRound, advance, answerRound, continueRound, currentQuestion, finishRound} from '../web/arcade.js';
import {TASK_SCHEMA} from '../web/assignments.js';

// Ejecución local con Miniflare: no hay solicitudes al servicio público de Cloudflare.
test('C17 Worker/D1: one-time join codes, game-round tasks and immutable rounds', async () => {
  const bundle = await build({entryPoints: ['cloudflare/worker.mjs'], bundle: true, format: 'esm', write: false, platform: 'browser', target: 'es2022'}), admin = 'a'.repeat(64);
  const runtime = new Miniflare(convertV4MiniflareOptions({modules: true, script: bundle.outputFiles[0].text, compatibilityDate: '2026-10-14', d1Databases: ['DB'], bindings: {ADMIN_TOKEN_HASH: createHash('sha256').update(admin).digest('hex'), SERVICE_ENABLED: 'true', ALLOWED_ORIGINS: 'https://krakaur.github.io', MAX_DAILY_REQUESTS: '10000', MAX_DAILY_PER_ACCESS: '1000', MAX_DAILY_JOINS: '8'}}));
  const req = async (path, body, token = admin) => {
    const response = await runtime.dispatchFetch('https://c17-local.test' + path, {method: body ? 'POST' : 'GET', headers: {...(token ? {Authorization: 'Bearer ' + token} : {}), ...(body ? {'Content-Type': 'application/json'} : {})}, body: body ? JSON.stringify(body) : undefined});
    return {status: response.status, data: await response.json()};
  };
  try {
    const db = await runtime.getD1Database('DB');
    let sql = '';
    for (const file of ['0001_classroom.sql', '0002_school_multiplayer.sql', '0005_rounds_join_codes.sql', '0006_open_groups.sql', '0008_seat_links.sql', '0010_reto_options.sql', '0011_personal_cards.sql','0013_personal_periods.sql']) sql += await readFile(new URL('../cloudflare/migrations/' + file, import.meta.url), 'utf8');
    for (const statement of sql.match(/CREATE TRIGGER[\s\S]*?END;|(?:CREATE (?:UNIQUE )?(?:TABLE|INDEX|VIEW)|ALTER TABLE)[\s\S]*?;/g)) await db.prepare(statement).run();
    const room = await req('/admin-api/rooms', {name: 'C17 sintética'});
    const teacher = room.data.token, classId = room.data.classId;
    assert((await req('/capabilities', null, teacher)).data.features.includes('join-codes-v1'));
    const created = await req('/students/codes', {count: 3}, teacher);
    assert.equal(created.status, 200);
    assert.equal(created.data.codes.length, 3);
    const roster = (await req('/students', null, teacher)).data.students;
    assert.equal(roster.filter((s) => s.pending).length, 3);
    assert.equal((await req('/students/codes', {count: 31}, teacher)).status, 400);
    const [ana, beto, carla] = created.data.codes;
    const joined = await req('/join', {code: ana.code}, null);
    assert.equal(joined.status, 200);
    assert.equal(joined.data.classId, classId);
    assert.equal(joined.data.endpoint, 'https://c17-local.test');
    assert.equal((await req('/join', {code: ana.code}, null)).status, 404, 'one use only');
    assert.equal((await req('/join', {code: 'ZZZZ2222'}, null)).status, 404);
    assert.equal((await req('/students/revoke', {id: carla.id}, teacher)).status, 200);
    assert.equal((await req('/join', {code: carla.code}, null)).status, 404, 'revocation cascades to the code');
    const student = joined.data.token;
    // Tarea de juego y ronda asignada.
    const task = {schema: TASK_SCHEMA, classId, id: 'rio-7', version: 1, title: 'Tabla del 7 en el río', trail: 'multi', contentId: 'game-round', contentVersion: 1, parameters: {mode: 'tiempo', table: 7}, completionRule: {kind: 'timed_round', seconds: 60}, recipientProfileIds: ['p-ana'], assignedAt: '2026-12-08T10:00:00Z'};
    const revision = (await req('/tasks', null, teacher)).data.revision;
    assert.equal((await req('/tasks', {tasks: [task], expectedRevision: revision}, teacher)).status, 200);
    const visible = (await req('/tasks', null, student)).data.tasks;
    assert.equal(visible.length, 0, 'an unbound seat sees no assigned tasks yet');
    const {recipientProfileIds, ...snapshot} = task;
    const round = newRound({trail: 'multi', level: 3, kind: 'tiempo', profile: 'p-ana', seed: 17, content: {source: 'assigned', table: 7}, assignment: snapshot});
    for (let i = 0; i < 5; i++) {advance(round, 200); advance(round, 200); answerRound(round, currentQuestion(round).answer); continueRound(round);}
    finishRound(round);
    const sent = await req('/rounds', {schema: 'sendero.round-report.v1', profile: 'p-ana', rounds: [round]}, student);
    assert.equal(sent.status, 200);
    assert.deepEqual(sent.data.accepted, [round.id]);
    assert.equal((await req('/rounds', {schema: 'sendero.round-report.v1', profile: 'p-ana', rounds: [round]}, student)).status, 200, 'identical replay');
    const tampered = structuredClone(round);
    tampered.result.rank = tampered.result.rank === 1 ? 2 : 1;
    assert.notEqual((await req('/rounds', {schema: 'sendero.round-report.v1', profile: 'p-ana', rounds: [tampered]}, student)).status, 200, 'rounds are immutable');
    const foreign = {...structuredClone(round), id: 'r-foreign', assignment: {...snapshot, id: 'otra'}, assignmentId: 'otra'};
    assert.equal((await req('/rounds', {schema: 'sendero.round-report.v1', profile: 'p-ana', rounds: [foreign]}, student)).status, 400, 'unknown task');
    const read = await req('/rounds?after=0', null, teacher);
    assert.equal(read.status, 200);
    assert.equal(read.data.reports[0].rounds.length, 1);
    assert.equal((await req('/rounds?after=0', null, student)).status, 403);
    // Presupuesto propio de canjes: 8 por día en esta prueba.
    let limited = false;
    for (let i = 0; i < 8; i++) if ((await req('/join', {code: beto.code.slice(0, 7) + '2'}, null)).status === 429) limited = true;
    assert(limited, 'join attempts have their own daily budget');
  } finally {
    await runtime.dispose();
  }
});
