import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {Miniflare, convertV4MiniflareOptions} from 'miniflare';
import {parseNames, parseSeats, validGroupRequest, newGroupId, newSeatCode, profilesOfSeat, SEAT_CODE, GROUP_ID, groupLink, readGroupFragment, whatsappLink} from '../web/groups.js';
import {openDatabase, receiver} from '../server/receiver.mjs';

test('Group lists accept plain names or numbered lines and reject duplicates', () => {
  assert.deepEqual(parseNames('Ana\n\n12 Beto\nCarla'), [{name: 'Ana', list: 1}, {name: 'Beto', list: 12}, {name: 'Carla', list: 13}]);
  assert.throws(() => parseNames('Ana\nana'), /dos veces/);
  assert.throws(() => validGroupRequest({name: '', students: 'Ana'}));
  assert.throws(() => validGroupRequest({name: '3A', students: Array.from({length: 61}, (_, i) => 'N' + i).join('\n')}));
  assert.equal(parseNames('<b>Ana</b>')[0].name, 'bAna/b', 'markup characters are removed');
  assert.match(newGroupId(), GROUP_ID);
  assert.throws(() => parseNames('12 Ana\n12 Beto'), /número 12 aparece dos veces/);
});

test('C25: only list numbers travel; names are discarded before any server sees them', () => {
  assert.deepEqual(validGroupRequest({name: '3A', students: [{list: 1}, {list: 4}]}).students, [{list: 1}, {list: 4}]);
  assert.deepEqual(validGroupRequest({name: '3A', students: {count: 3}}).students, [{list: 1}, {list: 2}, {list: 3}]);
  // Clientes anteriores mandan nombres: el servidor conserva sólo los números.
  const legacy = validGroupRequest({name: '3A', students: [{name: 'Ana', list: 7}, {name: 'Beto', list: 8}]});
  assert.deepEqual(legacy.students, [{list: 7}, {list: 8}]);
  assert(!JSON.stringify(legacy).includes('Ana'));
  assert(!JSON.stringify(validGroupRequest({name: '3A', students: 'Ana\nBeto'})).includes('Ana'));
  assert.throws(() => parseSeats([{list: 2}, {list: 2}]), /dos veces/);
  assert.throws(() => parseSeats({count: 61}));
  const codes = new Set(Array.from({length: 200}, () => newSeatCode()));
  assert(codes.size > 195 && [...codes].every((c) => SEAT_CODE.test(c)));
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
  // Un cliente anterior todavía manda nombres: no deben guardarse ni volver en ninguna respuesta.
  const created = await call('/groups', {name: '3.º A', students: 'Ana\nBeto\nCarla'}, null);
  assert.equal(created.status, 200, label);
  const {joinId, teacher} = created.data;
  const roster = await call('/groups/' + joinId, null, null);
  assert.deepEqual(roster.data.seats.map((s) => [s.list, s.name, s.taken]), [[1, 'Número 1', false], [2, 'Número 2', false], [3, 'Número 3', false]]);
  assert(!JSON.stringify(roster.data).match(/Ana|Beto|Carla/), 'the public roster carries no names');
  assert(roster.data.seats.every((s) => !('code' in s)), 'pseudonymous codes are not public');
  const one = roster.data.seats[0];
  const claim = await call(`/groups/${joinId}/claim`, {seat: one.id, profile: 'perfil-uno-01'}, null);
  assert.equal(claim.status, 200);
  assert.equal(claim.data.role, 'student');
  assert.equal(claim.data.list, 1);
  assert.equal((await call(`/groups/${joinId}/claim`, {seat: one.id, profile: 'perfil-otro-02'}, null)).status, 409, 'a taken number cannot be claimed again');
  assert.equal((await call(`/groups/${joinId}/claim`, {seat: roster.data.seats[1].id, profile: 'perfil-uno-01'}, null)).status, 409, 'one number per device profile');
  assert.equal((await call('/groups/' + joinId, null, null)).data.seats[0].taken, true);
  // La docente ve números y códigos seudónimos; los nombres sólo existen en su dispositivo.
  const students = await call('/students', null, teacher.token);
  assert.equal(students.data.group.joinId, joinId);
  assert(!JSON.stringify(students.data).match(/Ana|Beto|Carla/), 'the teacher endpoint carries no names');
  const seat = students.data.students.find((s) => s.list === 1);
  assert.match(seat.code, /^[0-9A-Z]{6}$/);
  assert(!seat.pending && seat.profile === 'perfil-uno-01');
  assert.equal((await call('/students/release', {id: seat.id, reason: 'same_child'}, teacher.token)).status, 200);
  const again = (await call('/groups/' + joinId, null, null)).data.seats.find((s) => s.list === 1);
  assert.equal(again.taken, false);
  const after = (await call('/students', null, teacher.token)).data.students.find((s) => s.list === 1);
  assert.equal(after.code, seat.code, 'the pseudonymous code survives a release');
  assert.equal((await call('/capabilities', null, claim.data.token)).status, 401, 'the released device loses access');
  assert.deepEqual(after.previous.map((l) => [l.profile, l.reason]), [['perfil-uno-01', 'same_child']], 'C26: the released link is kept with its reason');
  assert.equal((await call(`/groups/${joinId}/claim`, {seat: again.id, profile: 'perfil-uno-03'}, null)).status, 200);
  // C26: otro niño tomó el número 2 por error; al liberarlo, su perfil queda aparte. Sin motivo (cliente anterior) queda «unspecified».
  const two = (await call('/groups/' + joinId, null, null)).data.seats.find((s) => s.list === 2);
  assert.equal((await call(`/groups/${joinId}/claim`, {seat: two.id, profile: 'perfil-intruso-9'}, null)).status, 200);
  assert.equal((await call('/students/release', {id: two.id, reason: 'other_child'}, teacher.token)).status, 200);
  const twoAgain = (await call('/groups/' + joinId, null, null)).data.seats.find((s) => s.list === 2);
  assert.equal((await call(`/groups/${joinId}/claim`, {seat: twoAgain.id, profile: 'perfil-dos-0001'}, null)).status, 200);
  assert.equal((await call('/students/release', {id: twoAgain.id}, teacher.token)).status, 200);
  const history = (await call('/students', null, teacher.token)).data.students;
  assert.deepEqual(history.find((s) => s.list === 2).previous.map((l) => [l.profile, l.reason]), [['perfil-intruso-9', 'other_child'], ['perfil-dos-0001', 'unspecified']]);
  assert.deepEqual(profilesOfSeat(history.find((s) => s.list === 1)), ['perfil-uno-03', 'perfil-uno-01'], 'same-child profiles join the trajectory');
  assert.deepEqual(profilesOfSeat(history.find((s) => s.list === 2)), [], 'another child and unspecified links stay out');
  assert.equal((await call('/students/seats', {students: [{list: 4}]}, teacher.token)).status, 200);
  assert.equal((await call('/students/seats', {students: [{list: 2}]}, teacher.token)).status, 409, 'no duplicate numbers');
  assert.equal((await call('/students/seats', {students: [{name: 'Daniel', list: 9}]}, teacher.token)).status, 200, 'legacy names are accepted and dropped');
  const all = (await call('/students', null, teacher.token)).data.students;
  assert(!JSON.stringify(all).includes('Daniel'));
  assert.equal(new Set(all.map((s) => s.code)).size, all.length, 'one code per seat');
  assert.equal((await call('/groups/' + joinId, null, null)).data.seats.length, 5);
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
    for (const f of ['0001_classroom.sql', '0002_school_multiplayer.sql', '0005_rounds_join_codes.sql', '0006_open_groups.sql', '0008_seat_links.sql', '0011_personal_cards.sql','0013_personal_periods.sql']) sql += await readFile(new URL('../cloudflare/migrations/' + f, import.meta.url), 'utf8');
    for (const s of sql.match(/CREATE TRIGGER[\s\S]*?END;|(?:CREATE (?:UNIQUE )?(?:TABLE|INDEX|VIEW)|ALTER TABLE)[\s\S]*?;/g)) await db.prepare(s).run();
    await exercise(call, 'worker');
    assert.equal((await call('/groups', {name: 'B', students: 'Uno'}, null)).status, 200);
    assert.equal((await call('/groups', {name: 'C', students: 'Uno'}, null)).status, 429, 'groups per day are budgeted');
    // Migración 0007: los nombres guardados por 0.22–0.27 se sustituyen por códigos.
    await db.prepare("INSERT INTO access(hash,id,room,role,label,list_number) VALUES('pending:legado','legado-1',(SELECT id FROM rooms LIMIT 1),'student','Lupita',3)").run();
    const m7 = await readFile(new URL('../cloudflare/migrations/0007_minimize_names.sql', import.meta.url), 'utf8');
    for (const st of m7.match(/UPDATE[\s\S]*?;/g)) await db.prepare(st).run();
    assert.match((await db.prepare("SELECT label FROM access WHERE id='legado-1'").first()).label, /^[0-9A-F]{6}$/);
    assert.equal((await db.prepare("SELECT count(*) AS n FROM access WHERE label='Lupita'").first()).n, 0);
  } finally {
    await runtime.dispose();
  }
});
