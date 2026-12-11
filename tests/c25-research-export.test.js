import test from 'node:test';
import assert from 'node:assert/strict';
import {parseListRanges, researchSettings, validResearch, researchRows, researchCSV} from '../web/research-export.js';

const q = (a, b, ok, ms) => ({a, b, answer: a * b, attempts: [ok ? a * b : a * b + 1], timingProtocol: 1, activeMs: ms});
const state = () => ({
  groupNames: {1: 'Ana', 2: 'Beto', 3: 'Carla'},
  classroom: {students: [
    {id: 's1', profile: 'perfil-ana', list: 1, code: 'K7QM2F'},
    {id: 's2', profile: 'perfil-beto', list: 2, code: 'P3XR8A'},
    {id: 's3', profile: 'perfil-carla', list: 3, code: 'ZZ4H9C'},
  ]},
  teacher: [
    {profile: 'perfil-ana', trail: 'multi', completedAt: '2026-12-11T15:42:10Z', questions: [q(3, 4, true, 2400), q(6, 7, false, 5000)], notes: 'Ana se distrajo'},
    {profile: 'perfil-beto', trail: 'multi', completedAt: '2026-12-11T15:45:00Z', questions: [q(2, 5, true, 1800)]},
    {profile: 'perfil-carla', trail: 'multi', completedAt: '2026-12-11T15:46:00Z', questions: [q(9, 9, true, 3100)]},
  ],
});

test('list ranges are read the way teachers write them', () => {
  assert.deepEqual(parseListRanges('1-3, 7 9;12'), [1, 2, 3, 7, 9, 12]);
  assert.throws(() => parseListRanges('uno'));
  assert.throws(() => parseListRanges('5-2'));
});

test('research needs an explicit attestation that the school holds consent and assent', () => {
  assert.throws(() => researchSettings({study: 'Estudio piloto', lists: '1', attest: false}), /autorizaciones/);
  assert.throws(() => researchSettings({study: 'x', lists: '1', attest: true}));
  assert.throws(() => researchSettings({study: 'Estudio piloto', lists: '', attest: true}));
  const r = researchSettings({study: 'Piloto NEM 2027', lists: '1, 3', attest: true}, '2026-12-11T00:00:00Z');
  assert(validResearch(r));
  assert.deepEqual(r.lists, [1, 3]);
});

test('without a registered study nothing is exportable', () => {
  assert.deepEqual(researchRows(state()), []);
  assert.throws(() => researchCSV(state()));
});

test('only authorised numbers are exported, by pseudonymous code, without names, profiles, hours or notes', () => {
  const s = state();
  s.research = researchSettings({study: 'Piloto NEM 2027', lists: '1, 3', attest: true});
  const rows = researchRows(s);
  assert.deepEqual([...new Set(rows.map((r) => r.codigo))].sort(), ['K7QM2F', 'ZZ4H9C']);
  const csv = researchCSV(s);
  for (const leak of ['Ana', 'Beto', 'Carla', 'perfil-', 'P3XR8A', '15:42', 'distrajo']) assert(!csv.includes(leak), leak);
  assert.match(csv, /^esquema,estudio,codigo,fecha/);
  assert.match(csv, /^esquema,estudio,codigo,fecha,fuente,operacion,tipo,reactivo,nivel,a,b,correcto_primer_intento,intentos,ayuda,solucion_vista,tiempo_ms,primera_respuesta_ms,interrumpido,version\r\n/);
  assert.match(csv, /sendero\.research-csv\.v2,Piloto NEM 2027,K7QM2F,2026-12-11,practica,multi,,,,3,4,1,1,0,0,2400,,0,\r\n/);
  assert.match(csv, /K7QM2F,2026-12-11,practica,multi,,,,6,7,0,1,0,0,,,0,\r\n/, 'times of wrong answers are not used as the summary time');
});

test('C26: a child who changed device keeps one trajectory; another child who took the number stays out', () => {
  const s = state();
  s.classroom.students[0] = {id: 's1b', profile: 'perfil-ana-nuevo', list: 1, code: 'K7QM2F', previous: [
    {profile: 'perfil-ana', releasedAt: '2026-12-12T10:00:00Z', reason: 'same_child'},
    {profile: 'perfil-beto', releasedAt: '2026-12-12T09:00:00Z', reason: 'other_child'},
  ]};
  s.classroom.students[1] = {id: 's2', profile: null, list: 2, code: 'P3XR8A', previous: []};
  s.teacher.push({profile: 'perfil-ana-nuevo', trail: 'multi', completedAt: '2026-12-13T15:00:00Z', questions: [q(4, 4, true, 2000)]});
  s.research = researchSettings({study: 'Piloto', lists: '1, 2', attest: true});
  const rows = researchRows(s);
  assert.deepEqual(rows.map((r) => [r.codigo, r.fecha, r.a, r.b]), [['K7QM2F', '2026-12-11', 3, 4], ['K7QM2F', '2026-12-11', 6, 7], ['K7QM2F', '2026-12-13', 4, 4]]);
});

test('C26: the research export keeps every trail, including the number path and reasoning, with raw timing', async () => {
  const {makeBasesQuestion} = await import('../web/bases.js');
  const {recordAttempt, VERSION} = await import('../web/core.js');
  let seed = 9; const rng = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const s = state();
  const first = makeBasesQuestion(2, rng), second = makeBasesQuestion(2, rng, first.kind);
  recordAttempt(first, first.answer); first.firstResponseMs = 4200; first.activeMs = 4200;
  recordAttempt(second, second.options.find((n) => n !== second.answer)); recordAttempt(second, second.answer); second.firstResponseMs = 9100; second.activeMs = 15000; second.hint = true;
  s.teacher.push({profile: 'perfil-ana', trail: 'bases', version: VERSION, completedAt: '2026-12-14T16:00:00Z', questions: [first, second, makeBasesQuestion(2, rng)]});
  s.teacher.push({profile: 'perfil-ana', trail: 'razonar', version: VERSION, completedAt: '2026-12-14T16:10:00Z', questions: [{bankId: 'v05-agregar-1-L1-01', family: 'agregar', level: 1, a: 3, b: 4, answer: 7, attempts: [7], prompt: 'Texto del problema', timingProtocol: 1, activeMs: 20000}]});
  s.teacher.push({profile: 'perfil-ana', trail: 'razonar', taskProtocol: 5, completedAt: '2026-12-14T16:20:00Z', questions: []});
  s.research = researchSettings({study: 'Piloto', lists: '1', attest: true});
  const rows = researchRows(s), bases = rows.filter((r) => r.operacion === 'bases');
  assert.equal(bases.length, 2, 'unanswered items are not rows');
  assert.deepEqual(bases.map((r) => [r.tipo, r.nivel, r.a, r.b, r.correcto_primer_intento, r.intentos, r.ayuda, r.tiempo_ms, r.primera_respuesta_ms, r.version]),
    [[first.kind, 2, first.a, first.b, 1, 1, 0, 4200, 4200, VERSION], [second.kind, 2, second.a, second.b, 0, 2, 1, '', 9100, VERSION]]);
  const reasoning = rows.find((r) => r.operacion === 'razonar');
  assert.deepEqual([reasoning.tipo, reasoning.reactivo, reasoning.a, reasoning.b, reasoning.correcto_primer_intento], ['agregar', 'v05-agregar-1-L1-01', '', '', 1]);
  const csv = researchCSV(s);
  assert(!csv.includes('Texto del problema') && !csv.includes('perfil-') && !csv.includes('16:00'));
  assert.equal(csv.trim().split('\r\n').length, 1 + rows.length);
});
