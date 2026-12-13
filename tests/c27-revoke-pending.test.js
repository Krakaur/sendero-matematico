// C27 · Quitar del grupo un lugar que nadie ha tomado, con las salas en vivo activas (como en producción).
// Lo encontró el barrido de controles: el botón «Quitar» respondía 503 para esos lugares.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {Miniflare, convertV4MiniflareOptions} from 'miniflare';

test('C27 Worker: a teacher can remove unclaimed seats and pending cards while live rooms are enabled', async () => {
  const bundle = await build({entryPoints: ['cloudflare/worker.mjs'], bundle: true, format: 'esm', write: false, platform: 'browser', target: 'es2022'}), admin = 'd'.repeat(64);
  const runtime = new Miniflare(convertV4MiniflareOptions({modules: true, script: bundle.outputFiles[0].text, compatibilityDate: '2026-10-14', d1Databases: ['DB'], durableObjects: {CLASSROOM_RACE: {className: 'ClassroomRace', useSQLite: true}},
    bindings: {ADMIN_TOKEN_HASH: createHash('sha256').update(admin).digest('hex'), SERVICE_ENABLED: 'true', LIVE_ROOMS_ENABLED: 'true', ALLOWED_ORIGINS: 'https://krakaur.github.io', MAX_DAILY_REQUESTS: '10000', MAX_DAILY_JOINS: '600', MAX_DAILY_PER_ACCESS: '1000'}}));
  const req = async (path, body, token = admin) => {
    const response = await runtime.dispatchFetch('https://c27-local.test' + path, {method: body ? 'POST' : 'GET', headers: {...(token ? {Authorization: 'Bearer ' + token} : {}), ...(body ? {'Content-Type': 'application/json'} : {})}, body: body ? JSON.stringify(body) : undefined});
    return {status: response.status, data: await response.json()};
  };
  try {
    const db = await runtime.getD1Database('DB');
    let sql = '';
    for (const file of ['0001_classroom.sql', '0002_school_multiplayer.sql', '0003_live_tickets.sql', '0005_rounds_join_codes.sql', '0006_open_groups.sql', '0008_seat_links.sql', '0011_personal_cards.sql','0013_personal_periods.sql']) sql += await readFile(new URL('../cloudflare/migrations/' + file, import.meta.url), 'utf8');
    for (const statement of sql.match(/CREATE TRIGGER[\s\S]*?END;|(?:CREATE (?:UNIQUE )?(?:TABLE|INDEX|VIEW)|ALTER TABLE)[\s\S]*?;/g)) await db.prepare(statement).run();
    const room = await req('/admin-api/rooms', {name: 'C27 sintética'}), teacher = room.data.token;
    // Tarjetas con código que nadie ha usado: lugares pendientes.
    const created = await req('/students/codes', {count: 3}, teacher);
    assert.equal(created.status, 200);
    const [ana, beto, carla] = created.data.codes;
    const first = await req('/students/revoke', {id: ana.id}, teacher);
    assert.equal(first.status, 200, JSON.stringify(first.data));
    assert.equal((await req('/students/revoke', {id: beto.id}, teacher)).status, 200, 'a second pending seat can be removed too');
    assert.equal((await req('/join', {code: ana.code}, null)).status, 404, 'the removed card no longer works');
    // Un lugar ya tomado sigue pasando por la sala en vivo y también se puede quitar.
    const joined = await req('/join', {code: carla.code}, null);
    assert.equal(joined.status, 200);
    assert.equal((await req('/students/revoke', {id: carla.id}, teacher)).status, 200);
    assert.equal((await req('/reports', null, joined.data.token)).status, 401, 'the removed student loses access');
    const left = (await req('/students', null, teacher)).data.students;
    assert.equal(left.length, 0);
  } finally {
    await runtime.dispose();
  }
});
