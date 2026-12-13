import {applyClassroomMigrations} from './d1-schema.mjs';
// C27 · Paso 2: el aula recibe los retos de la semana y el registro de uso. Ejecución local con Miniflare:
// no hay solicitudes al servicio público de Cloudflare.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {Miniflare, convertV4MiniflareOptions} from 'miniflare';
import {newRetoRun, retoCurrentItem, retoAnswerTrial, retoNextTrial, retoBeginTest, retoRespond, retoFinish} from '../web/reto-run.js';
import {techContext, usageStart, usageEnd, USE_REPORT_SCHEMA} from '../web/usage.js';
import {exchangeClassroom, applyExchange} from '../web/classroom.js';

function playReto(profile, {level = 1, week = 2, answers = 10, abandoned = false} = {}) {
  const run = newRetoRun({level, week, config: {}, version: '0.31.0', profile, now: new Date('2027-01-12T15:00:00Z')});
  while (run.phase === 'trial') { retoAnswerTrial(run, retoCurrentItem(run).answer); retoNextTrial(run); }
  retoBeginTest(run);
  for (let i = 0; i < answers; i++) retoRespond(run, retoCurrentItem(run).answer, {ms: 2500});
  return retoFinish(run, {elapsedMs: abandoned ? 30000 : 120000, now: new Date('2027-01-12T15:03:00Z'), abandoned});
}
const usageOf = (profile, game, ref, status) => usageEnd(usageStart({profile, game, trail: game === 'reto' ? 'bases' : 'suma', mode: game === 'reto' ? 'solo' : game === 'rio' ? 'meta' : 'exploracion', level: 1, version: '0.31.0', ref, context: techContext({userAgent: 'Android', shortSide: 360, coarse: true, cores: 4, memory: 2}), now: new Date('2027-01-12T15:00:00Z')}), {status, answered: 5, activeMs: 30000, now: new Date('2027-01-12T15:03:00Z')});

test('C27 Worker/D1: el aula guarda retos y uso, inmutables y sólo del perfil que los envía', async () => {
  const bundle = await build({entryPoints: ['cloudflare/worker.mjs'], bundle: true, format: 'esm', write: false, platform: 'browser', target: 'es2022'}), admin = 'a'.repeat(64);
  const runtime = new Miniflare(convertV4MiniflareOptions({modules: true, script: bundle.outputFiles[0].text, compatibilityDate: '2026-10-14', d1Databases: ['DB'], bindings: {ADMIN_TOKEN_HASH: createHash('sha256').update(admin).digest('hex'), SERVICE_ENABLED: 'true', ALLOWED_ORIGINS: 'https://krakaur.github.io', MAX_DAILY_REQUESTS: '400', MAX_DAILY_PER_ACCESS: '300', MAX_DAILY_JOINS: '50'}}));
  const req = async (path, body, token = admin) => {
    const response = await runtime.dispatchFetch('https://c27-local.test' + path, {method: body ? 'POST' : 'GET', headers: {...(token ? {Authorization: 'Bearer ' + token} : {}), ...(body ? {'Content-Type': 'application/json'} : {})}, body: body ? JSON.stringify(body) : undefined});
    return {status: response.status, data: await response.json()};
  };
  try {
    const db = await runtime.getD1Database('DB');
    await applyClassroomMigrations(db);
    const room = await req('/admin-api/rooms', {name: 'C27 sintética'});
    const teacher = room.data.token, classId = room.data.classId;
    assert((await req('/capabilities', null, teacher)).data.features.includes('use-v1'));
    const codes = (await req('/students/codes', {count: 2}, teacher)).data.codes;
    const ana = (await req('/join', {code: codes[0].code}, null)).data.token, beto = (await req('/join', {code: codes[1].code}, null)).data.token;

    const reto = playReto('p-ana'), left = playReto('p-ana', {week: 3, answers: 2, abandoned: true});
    const usage = [usageOf('p-ana', 'reto', reto.id, 'terminada'), usageOf('p-ana', 'camino', 's-1', 'abandonada'), usageOf('p-ana', 'rio', 'r-1', 'terminada')];
    const report = {schema: USE_REPORT_SCHEMA, profile: 'p-ana', retos: [reto, left], usage};
    const sent = await req('/use', report, ana);
    assert.equal(sent.status, 200, JSON.stringify(sent.data));
    assert.deepEqual(sent.data.accepted, {retos: [reto.id, left.id], usage: usage.map((u) => u.id)});
    assert.equal(sent.data.classId, classId);
    assert.equal((await req('/use', report, ana)).status, 200, 'repetir un envío idéntico no falla');

    // Inmutable: el mismo identificador con otro contenido válido se rechaza.
    const other = playReto('p-ana', {answers: 4});
    assert.notEqual((await req('/use', {...report, retos: [{...other, id: reto.id}], usage: []}, ana)).status, 200, 'un reto guardado no se reescribe');
    // Contenido alterado, perfil ajeno, exceso y vacío.
    const forged = structuredClone(reto); forged.score.correct = 48;
    assert.equal((await req('/use', {...report, retos: [forged], usage: []}, ana)).status, 400, 'resultado alterado');
    assert.equal((await req('/use', {...report, usage: [{...usage[0], context: {...usage[0].context, modelo: 'SM-A135M'}}], retos: []}, ana)).status, 400, 'contexto con campos de más');
    assert.equal((await req('/use', {...report, retos: [], usage: []}, ana)).status, 400, 'informe vacío');
    const bReto = playReto('p-beto', {level: 1, week: 2, answers: 6});
    assert.equal((await req('/use', {schema: USE_REPORT_SCHEMA, profile: 'p-beto', retos: [bReto], usage: [usageOf('p-beto', 'reto', bReto.id, 'terminada')]}, beto)).status, 200, 'cada lugar queda ligado al perfil que envía primero');
    assert.equal((await req('/use', {schema: USE_REPORT_SCHEMA, profile: 'p-otro', retos: [playReto('p-otro')], usage: []}, ana)).status, 403, 'otro perfil no entra por el mismo acceso');
    assert.equal((await req('/use', {...report, retos: Array.from({length: 5}, (_, i) => playReto('p-ana', {week: 10 + i})), usage: []}, ana)).status, 400, 'más retos de los que caben en un envío');

    // La docente lee por páginas; el estudiante no puede leer.
    assert.equal((await req('/use?after=0', null, ana)).status, 403);
    const read = await req('/use?after=0', null, teacher);
    assert.equal(read.status, 200);
    const mine = read.data.reports.find((r) => r.profile === 'p-ana');
    assert.equal(mine.schema, USE_REPORT_SCHEMA);
    assert.equal(mine.retos.length, 2);
    assert.equal(mine.usage.length, 3);
    assert.equal(mine.retos.find((r) => r.id === left.id).status, 'abandonada');
    assert.deepEqual(mine.usage[0].context, usage[0].context);
    assert.equal((await req('/use?after=' + read.data.cursor, null, teacher)).data.reports.length, 0);

    // Intercambio completo con el cliente: el estudiante envía lo pendiente y la docente lo recibe y lo conserva.
    const fetcher = (url, init) => runtime.dispatchFetch(url, init);
    const carla = (await req('/join', {code: (await req('/students/codes', {count: 1}, teacher)).data.codes[0].code}, null)).data.token;
    const cReto = playReto('p-carla', {week: 4});
    const student = {profile: 'p-carla', sessions: [], retos: [(({profile, purpose, ...old}) => old)(cReto)], usage: [usageOf('p-carla', 'reto', cReto.id, 'terminada'), usageStart({profile: 'p-carla', game: 'camino', trail: 'suma', mode: 'exploracion', level: 1, version: '0.31.0', ref: 's-9', context: techContext({})})],
      classroom: {enabled: true, role: 'student', endpoint: 'https://c27-local.test', classId, token: carla}};
    const out = await exchangeClassroom(student, fetcher);
    assert.deepEqual(out.useReceived, {retos: [cReto.id], usage: [student.usage[0].id]}, 'se envía lo cerrado; la partida en curso espera');
    applyExchange(student, out);
    assert.deepEqual(student.classroom.useReceived.retos, [cReto.id]);
    assert.equal((await exchangeClassroom(student, fetcher)).useReceived, undefined, 'lo recibido no se vuelve a enviar');
    const teacherState = {profile: 'p-docente', sessions: [], teacher: [], classroom: {enabled: true, role: 'teacher', endpoint: 'https://c27-local.test', classId, token: teacher}};
    applyExchange(teacherState, await exchangeClassroom(teacherState, fetcher));
    assert.equal(teacherState.teacherRetos.length, 4, 'dos de Ana (uno abandonado), el de Beto y el de Carla');
    assert(teacherState.teacherRetos.some((r) => r.profile === 'p-carla' && r.purpose === 'semanal'), 'el registro antiguo llega completado');
    assert.equal(teacherState.teacherUsage?.length||0,0,'la consulta docente mantiene las partidas en el servidor');
    for(const [profile,count] of [['p-ana',3],['p-beto',1],['p-carla',1]]){
      const series=await req('/practice/summary?profile='+profile,null,teacher);
      assert.equal(series.status,200);
      assert.equal(series.data.rows.reduce((n,row)=>n+row.count,0),count,'prácticas recuperables de '+profile);
    }
    assert(teacherState.classroom.useRetoCursor > 0, 'el canal docente de retos recuerda la página recibida');
    applyExchange(teacherState, await exchangeClassroom(teacherState, fetcher));
    assert.equal(teacherState.teacherRetos.length, 4, 'leer otra vez no duplica');

    // Paso 3 · Opciones del reto para el grupo: las fija la docente y viajan con las tareas.
    assert((await req('/capabilities', null, teacher)).data.features.includes('reto-options-v1'));
    assert.equal((await req('/tasks', null, ana)).data.reto, null, 'sin opciones fijadas, cada dispositivo elige');
    assert.equal(student.classroom.retoOptions, null);
    assert.equal((await req('/reto', {options: {clock: false, feedback: 'full'}}, ana)).status, 403, 'un estudiante no puede fijarlas');
    for (const bad of [{options: {clock: true}}, {options: {clock: true, feedback: 'otra'}}, {options: {clock: true, feedback: 'signal', level: 2}}, {clock: true, feedback: 'signal'}, {options: null, extra: 1}])
      assert.equal((await req('/reto', bad, teacher)).status, 400, JSON.stringify(bad));
    const set = await req('/reto', {options: {clock: false, feedback: 'full'}}, teacher);
    assert.deepEqual([set.status, set.data.reto], [200, {clock: false, feedback: 'full'}]);
    assert.deepEqual((await req('/tasks', null, ana)).data.reto, {clock: false, feedback: 'full'});
    student.classroom.capabilitiesAt = 0; // vuelve a leer las capacidades del servidor
    applyExchange(student, await exchangeClassroom(student, fetcher));
    assert.deepEqual(student.classroom.retoOptions, {clock: false, feedback: 'full'}, 'el dispositivo del estudiante recibe las opciones del grupo');
    const {retoSettings} = await import('../web/reto-view.js');
    assert.deepEqual(retoSettings(student), {level: 1, clock: false, feedback: 'full', company: 'solo', group: true});
    teacherState.classroom.capabilitiesAt = 0;
    applyExchange(teacherState, await exchangeClassroom(teacherState, fetcher));
    assert.deepEqual(teacherState.classroom.retoOptions, {clock: false, feedback: 'full'});
    assert.equal((await req('/reto', {options: null}, teacher)).data.reto, null, 'la docente puede devolver la elección a cada dispositivo');
    applyExchange(student, await exchangeClassroom(student, fetcher));
    assert.equal(student.classroom.retoOptions, null);
    assert.equal(retoSettings(student).group, false);
  } finally {
    await runtime.dispose();
  }
});
