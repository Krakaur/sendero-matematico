import test from 'node:test';
import assert from 'node:assert/strict';
import {aulaHTML, mapCSV, setAulaTab} from '../web/aula-view.js';

const before = '2026-12-12T09:00:00Z', change = '2026-12-12T10:00:00Z', after = '2026-12-12T11:00:00Z';
const question = (correct = true) => ({a: 1, b: 2, answer: 3, attempts: correct ? [3] : [0, 3]});
const session = (profile, startedAt, questions = [question()]) =>
  ({profile, startedAt, completedAt: after, trail: 'suma', questions});
function state(students, teacher, teacherRounds = []) {
  return {classroom: {enabled: true, role: 'teacher', students}, teacher, teacherRounds};
}
const seat = {id: 'seat1', code: 'folio1', list: 1, profile: 'nuevo', linkedAt: change};
const second = {id: 'seat2', code: 'folio2', list: 2, profile: 'hermano'};
function rows(s) {
  const [columns, ...data] = mapCSV(s).split('\n').map(line => line.split(','));
  return data.map(cells => Object.fromEntries(columns.map((name, i) => [name, cells[i]])));
}

test('El mapa y su CSV reúnen dos dispositivos de un titular y respetan el inicio de la partida', () => {
  const previous = [{profile: 'anterior', reason: 'same_child', linkedAt: before, releasedAt: change}];
  const old = session('anterior', before, [question(false), ...Array.from({length: 7}, () => question())]);
  const round = {profile: 'nuevo', startedAt: change, completedAt: after, trail: 'resta',
    questions: [{a: 3, b: 2, answer: 1, attempts: [1], firstResponseMs: 800}]};
  const s = state([{...seat, previous}, second], [old, session('hermano', after), session('anterior', change)], [round]);
  const output = rows(s);
  assert.deepEqual(output.map(r => r.folio), ['folio1', 'folio2']);
  assert.deepEqual([output[0].estudiante, output[0].perfil, output[0].suma_retos, output[0].suma_precision,
    output[0].resta_retos, output[1].suma_retos], ['Nº 1', 'nuevo', '8', '88', '1', '1']);
  setAulaTab('resultados');
  const html = aulaHTML(s, true);
  assert.match(html, /10 retos de 2 estudiantes/);
  assert.equal((html.match(/de 2 fluidos/g) || []).length, 5);
  assert.doesNotMatch(html.match(/<table class="aula-map aula-operations">[\s\S]*?<\/table>/)[0], /Perfil anterior/);
  assert.equal(old.profile, 'anterior');
});

test('Un cambio real, una liberación antigua y periodos ambiguos no se atribuyen al titular', () => {
  const previous = [
    {profile: 'persona-equivocada', reason: 'other_child', releasedAt: before},
    {profile: 'sin-confirmar', reason: 'unspecified', releasedAt: before},
    {profile: 'viejo', reason: 'same_child', releasedAt: change},
  ];
  const s = state([{...seat, linkedAt: null, previous}, second], [
    session('persona-equivocada', before), session('sin-confirmar', before),
    session('viejo', '2026-12-12T08:59:59Z'), session('viejo', before),
    session('nuevo', before), session('nuevo', change), session('importado', after),
  ]);
  assert.deepEqual(rows(s).map(r => r.suma_retos), ['2','0']);
  const overlapping = state([{...seat, previous}, {...second, previous}], [session('viejo', before)]);
  assert.deepEqual(rows(overlapping).map(r => r.suma_retos), ['0','0']);
  setAulaTab('resultados');
  assert.match(aulaHTML(s, true), /Perfiles sin plaza confirmada/);
  const legacy = rows(state([], [session('importado', undefined)]));
  assert.deepEqual([legacy.length, legacy[0].perfil, legacy[0].suma_retos], [1,'importado','1']);
});

test('El resumen de uso conserva dos equipos del titular en una sola fila', () => {
  const previous = [{profile: 'anterior', reason: 'same_child', linkedAt: before, releasedAt: change}];
  const s = state([{...seat, previous}, second], []);
  const use = (profile, startedAt) => ({profile, startedAt, game:'camino', status:'terminada', activeMs:30000});
  s.teacherUsage = [use('anterior',before), use('nuevo',change), use('anterior',after), use('hermano',after)];
  setAulaTab('resultados');
  const table = aulaHTML(s,true).match(/<table class="aula-map aula-reto-table">[\s\S]*?<\/table>/)[0];
  assert.equal((table.match(/<th scope="row">/g) || []).length, 2);
  assert.match(table, /Nº 1<\/th>.*?<td>2<\/td><td>0<\/td><td>1<\/td>/);
  assert.doesNotMatch(table, /Perfil anterior/);
  s.classroom.capabilities = ['practice-history-v1'];
  const remote = aulaHTML(s,true).match(/<section class="aula-card" id="aula-reto">[\s\S]*?<\/section>/)[0];
  assert.match(remote, /Seguimiento del reto semanal/);
  assert.doesNotMatch(remote, /Partidas terminadas|Minutos de juego|partidas registradas/);
});
