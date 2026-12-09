import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {Miniflare, convertV4MiniflareOptions} from 'miniflare';
import {parseNames, validGroupRequest, newGroupId, GROUP_ID, groupLink, readGroupFragment, whatsappLink} from '../web/groups.js';
import {openDatabase, receiver} from '../server/receiver.mjs';

test('Group lists accept plain names or numbered lines and reject duplicates', () => {
  assert.deepEqual(parseNames('Ana\n\n12 Beto\nCarla'), [{name: 'Ana', list: 1}, {name: 'Beto', list: 12}, {name: 'Carla', list: 13}]);
  assert.throws(() => parseNames('Ana\nana'), /dos veces/);
  assert.throws(() => validGroupRequest({name: '', students: 'Ana'}));
  assert.throws(() => validGroupRequest({name: '3A', students: Array.from({length: 61}, (_, i) => 'N' + i).join('\n')}));
  assert.equal(parseNames('<b>Ana</b>')[0].name, 'bAna/b', 'markup characters are removed');
  assert.match(newGroupId(), GROUP_ID);
});

test('The group link is one tap: short on the public server, encoded otherwise', () => {
  const pub = 'https://sendero-aula.example.dev';
  const id = newGroupId();
  const short = groupLink('https://krakaur.github.io/sendero-matematico/index.html#x', pub, id, pub);
  assert.equal(short, `https://krakaur.github.io/sendero-matematico/index.html#g=${id}`);
  assert.deepEqual(readGroupFragment(new URL(short).hash, pub), {joinId: id, endpoint: pub});
  const local = groupLink('http://127.0.0.1:8768/', 'http://127.0.0.1:4180', id, pub);
  assert.deepEqual(readGroupFragment(new URL(local).hash, pub), {joinId: id, endpoint: 'http://127.0.0.1:4180'});
  assert.equal(readGroupFragment('#g=short', pub), null);
  assert(whatsappLink(short, '3.º A').startsWith('https://wa.me/?text='));
});

async function exercise(call, label) {
  const created = await call('/groups', {name: '3.º A', students: 'Ana\nBeto\nCarla'}, null);
  assert.equal(created.status, 200, label);
  const {joinId, teacher} = created.data;
  const roster = await call('/groups/' + joinId, null, null);
  assert.deepEqual(roster.data.seats.map((s) => [s.name, s.list, s.taken]), [['Ana', 1, false], ['Beto', 2, false], ['Carla', 3, false]]);
  const ana = roster.data.seats[0];
  const claim = await call(`/groups/${joinId}/claim`, {seat: ana.id, profile: 'perfil-ana-01'}, null);
  assert.equal(claim.status, 200);
  assert.equal(claim.data.role, 'student');
  assert.equal(claim.data.name, 'Ana');
  assert.equal((await call(`/groups/${joinId}/claim`, {seat: ana.id, profile: 'perfil-otro-02'}, null)).status, 409, 'a taken name cannot be claimed again');
  assert.equal((await call(`/groups/${joinId}/claim`, {seat: roster.data.seats[1].id, profile: 'perfil-ana-01'}, null)).status, 409, 'one name per device profile');
  assert.equal((await call('/groups/' + joinId, null, null)).data.seats[0].taken, true);
  // La docente ve los nombres y libera uno mal elegido.
  const students = await call('/students', null, teacher.token);
  assert.equal(students.data.group.joinId, joinId);
  const anaSeat = students.data.students.find((s) => s.name === 'Ana');
  assert(!anaSeat.pending && anaSeat.profile === 'perfil-ana-01');
  assert.equal((await call('/students/release', {id: anaSeat.id}, teacher.token)).status, 200);
  const again = (await call('/groups/' + joinId, null, null)).data.seats.find((s) => s.name === 'Ana');
  assert.equal(again.taken, false);
  assert.equal((await call('/capabilities', null, claim.data.token)).status, 401, 'the released device loses access');
  assert.equal((await call(`/groups/${joinId}/claim`, {seat: again.id, profile: 'perfil-ana-03'}, null)).status, 200);
  assert.equal((await call('/students/seats', {students: [{name: 'Daniel', list: 4}]}, teacher.token)).status, 200);
  assert.equal((await call('/students/seats', {students: [{name: 'beto', list: 9}]}, teacher.token)).status, 409, 'no duplicate names');
  assert.equal((await call('/groups/' + joinId, null, null)).data.seats.length, 4);
  assert.equal((await call('/groups/zzzzzzzzzz', null, null)).status, 404);
  assert.equal((await call('/groups', {name: 'x', students: ''}, null)).status, 400);
}

test('C18 local receiver: open groups end to end', async () => {
  const db = openDatabase(':memory:');
  const server = receiver(db, {origins: []}).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (path, body, token) => {
    const r = await fetch(base + path, {method: body ? 'POST' : 'GET', headers: {...(token ? {Authorization: 'Bearer ' + token} : {}), ...(body ? {'Content-Type': 'application/json'} : {})}, body: body ? JSON.stringify(body) : undefined});
    return {status: r.status, data: await r.json()};
  };
  try {await exercise(call, 'receiver');} finally {server.close();}
});

// Miniflare local: sin solicitudes al servicio público.
test('C18 Worker/D1: open groups, claims, release and their own daily budget', async () => {
  const bundle = await build({entryPoints: ['cloudflare/worker.mjs'], bundle: true, format: 'esm', write: false, platform: 'browser', target: 'es2022'}), admin = 'a'.repeat(64);
  const runtime = new Miniflare(convertV4MiniflareOptions({modules: true, script: bundle.outputFiles[0].text, compatibilityDate: '2026-10-14', d1Databases: ['DB'], bindings: {ADMIN_TOKEN_HASH: createHash('sha256').update(admin).digest('hex'), SERVICE_ENABLED: 'true', ALLOWED_ORIGINS: 'https://krakaur.github.io', MAX_DAILY_REQUESTS: '10000', MAX_DAILY_PER_ACCESS: '1000', MAX_DAILY_GROUPS: '3'}}));
  const call = async (path, body, token) => {
    const r = await runtime.dispatchFetch('https://c18-local.test' + path, {method: body ? 'POST' : 'GET', headers: {...(token ? {Authorization: 'Bearer ' + token} : {}), ...(body ? {'Content-Type': 'application/json'} : {})}, body: body ? JSON.stringify(body) : undefined});
    return {status: r.status, data: await r.json()};
  };
  try {
    const db = await runtime.getD1Database('DB');
    let sql = '';
    for (const f of ['0001_classroom.sql', '0002_school_multiplayer.sql', '0005_rounds_join_codes.sql', '0006_open_groups.sql']) sql += await readFile(new URL('../cloudflare/migrations/' + f, import.meta.url), 'utf8');
    for (const s of sql.match(/CREATE TRIGGER[\s\S]*?END;|(?:CREATE (?:UNIQUE )?(?:TABLE|INDEX)|ALTER TABLE)[\s\S]*?;/g)) await db.prepare(s).run();
    await exercise(call, 'worker');
    assert.equal((await call('/groups', {name: 'B', students: 'Uno'}, null)).status, 200);
    assert.equal((await call('/groups', {name: 'C', students: 'Uno'}, null)).status, 429, 'groups per day are budgeted');
  } finally {
    await runtime.dispose();
  }
});
