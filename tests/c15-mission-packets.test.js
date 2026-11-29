import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../web/mission-packets.js';
import {missionHTML,missionTeacherHTML,missionProgressHTML,explain,answerFeedback} from '../web/mission-packets-view.js';
import {validateSnapshot} from '../web/backup.js';

const LEVEL = 2, SEED = 20261129;
// Plays one round. "plan" is a list of actions; returns the session.
function play(session, plan) {
  for (const action of plan) assert(M.applyMissionAction(session, action), 'rechazada ' + JSON.stringify(action));
  assert(M.validMission(session), 'sesión no válida tras ' + JSON.stringify(plan));
  return session;
}
const build = (round, model) => [...Array(model.full).fill({type: 'fill'}), ...(model.partial ? [{type: 'partial'}] : [])];
const wrongFor = (round, category) => {
  for (let v = 0; v <= 99; v++) if (M.classify(round, v) === category) return v;
  throw Error('sin valor para ' + category);
};
function finishAll(session, strategy) {
  const rounds = M.missionRounds(session.level, session.seed);
  for (let i = 0; i < M.ROUND_COUNT; i++) {
    const round = rounds[i], f = M.facts(round);
    strategy(session, round, f, i);
    play(session, [{type: 'next'}]);
  }
  assert(session.completedAt);
  return session;
}

test('C15 every seed gives four rounds: remainder, same quantities with another question, exact, new situation', () => {
  for (const level of M.MISSION_LEVELS)
    for (let seed = 0; seed < 3000; seed++) {
      const rounds = M.missionRounds(level, seed);
      const by = Object.fromEntries(rounds.map((r) => [r.role, r]));
      assert.deepEqual(Object.keys(by).sort(), ['exacto', 'misma-cantidad', 'nueva', 'resto']);
      assert.equal(by.resto.total, by['misma-cantidad'].total);
      assert.equal(by.resto.size, by['misma-cantidad'].size);
      assert.notEqual(by.resto.kind, by['misma-cantidad'].kind, 'misma cantidad, otra pregunta');
      assert.equal(M.facts(by.exacto).r, 0);
      assert(M.facts(by.resto).r > 0 && M.facts(by.nueva).r > 0);
      assert(rounds.some((r) => r.kind === 'todos' && M.facts(r).r > 0), 'siempre hay un reto en que el resto exige otro recipiente');
      for (const r of rounds) {
        const f = M.facts(r);
        if (f.r) assert.equal(new Set([f.q, f.q + 1, f.r, r.size - f.r]).size >= 3, true);
        if (f.r) assert.notEqual(f.r, f.q, 'el resto no coincide con el cociente');
      }
    }
});

test('C15 the same quantities give different correct answers depending on the question', () => {
  const round = {context: 'sobres', total: 23, size: 5};
  assert.equal(M.facts({...round, kind: 'completos'}).answer, 4);
  assert.equal(M.facts({...round, kind: 'todos'}).answer, 5);
  assert.equal(M.facts({...round, kind: 'sobran'}).answer, 3);
  assert.equal(M.classify({...round, kind: 'todos'}, 4), 'quotient-only');
  assert.equal(M.classify({...round, kind: 'completos'}, 5), 'rounded-up');
  assert.equal(M.classify({...round, kind: 'completos'}, 3), 'remainder-as-answer');
  assert.equal(M.classify({...round, kind: 'sobran'}, 4), 'quotient-as-remainder');
  assert.equal(M.classify({...round, kind: 'sobran'}, 2), 'complement');
  assert.equal(M.classify({context: 'cajas', total: 20, size: 5, kind: 'todos'}, 5), 'added-one');
  assert.match(explain({...round, kind: 'todos'}), /hace falta otro sobre: son 5 sobres/);
  assert.match(answerFeedback({...round, kind: 'todos'}, {value: 4, category: 'quotient-only'}), /Con 4 sobres caben 20 semillas/);
});

test('C15 three synthetic students leave distinguishable evidence for the teacher', () => {
  // Independent: answers first without opening the table, then shows it on the table.
  const independent = finishAll(M.newMission(LEVEL, SEED), (s, round, f) => {
    play(s, [{type: 'answer', value: f.answer}, ...build(round, f.model), {type: 'check'}]);
  });
  // Builds first: opens the table, arranges, then answers.
  const builder = finishAll(M.newMission(LEVEL, SEED), (s, round, f) => {
    play(s, [{type: 'open'}, ...build(round, f.model), {type: 'answer', value: f.answer}]);
  });
  // Systematic error: ignores the remainder first, then revises with the table.
  const reviser = finishAll(M.newMission(LEVEL, SEED), (s, round, f) => {
    const wrong = f.r ? (round.kind === 'sobran' ? wrongFor(round, 'quotient-as-remainder') : round.kind === 'todos' ? wrongFor(round, 'quotient-only') : wrongFor(round, 'rounded-up')) : null;
    if (wrong !== null) play(s, [{type: 'answer', value: wrong}]);
    play(s, [...(wrong === null ? [{type: 'open'}] : []), ...build(round, f.model), {type: 'answer', value: f.answer}]);
  });
  const exactIndex = M.missionRounds(LEVEL, SEED).findIndex((r) => r.role === 'exacto');
  assert.deepEqual(M.missionSummary(independent), {done: 4, independiente: 4, 'con-mesa': 0, 'tras-revision': 0, 'no-resuelto': 0, coincide: 4});
  assert.deepEqual(M.missionSummary(builder), {done: 4, independiente: 0, 'con-mesa': 4, 'tras-revision': 0, 'no-resuelto': 0, coincide: 4});
  const r = M.missionSummary(reviser);
  assert.equal(r['tras-revision'], 3);
  assert.equal(r['con-mesa'], 1, 'el reto exacto se respondió con la mesa');
  // Each first error is traceable to the action that produced it.
  const rounds = M.missionRounds(LEVEL, SEED);
  reviser.records.forEach((rec, i) => {
    if (i === exactIndex) return;
    assert.equal(rec.events[0].type, 'answer');
    assert.equal(rec.events[1].type, 'support');
    assert.notEqual(M.roundEvidence(rounds[i], rec).firstError, null);
  });
  const reading = M.missionReading([{profile: '000151', missions: [independent]}, {profile: '000152', missions: [builder]}, {profile: '000153', missions: [reviser]}]);
  const total = Object.values(reading).reduce((n, row) => n + row.rounds, 0);
  assert.equal(total, 12, 'doce retos cerrados de tres perfiles');
  for (const row of Object.values(reading)) assert.equal(row.independiente + row['con-mesa'] + row['tras-revision'] + row['no-resuelto'], row.rounds, 'el denominador se reconstruye');
  const html = missionTeacherHTML([{profile: '000151', missions: [independent]}, {profile: '000152', missions: [builder]}, {profile: '000153', missions: [reviser]}]);
  assert.match(html, /Perfil 000153/);
  assert.match(html, /Pregunta posible para el aula/);
  assert.match(html, /no de estudiantes/);
});

test('C15 two wrong answers show the solution and a wrong table is replaced after two checks', () => {
  const s = M.newMission(LEVEL, SEED);
  const round = M.currentRound(s), f = M.facts(round);
  const wrong = [...Array(100).keys()].filter((v) => v !== f.answer).slice(0, 2);
  play(s, [{type: 'answer', value: wrong[0]}, {type: 'answer', value: wrong[1]}]);
  const rec = s.records[0];
  assert.equal(rec.phase, 'done');
  assert(rec.solutionShown);
  assert.deepEqual(rec.model, f.model);
  assert.equal(M.roundEvidence(round, rec).answer, 'no-resuelto');
  assert.equal(M.applyMissionAction(s, {type: 'answer', value: f.answer}), false, 'no se responde tras la solución');

  const t = M.newMission(LEVEL, SEED);
  const tf = M.facts(M.currentRound(t));
  play(t, [{type: 'answer', value: tf.answer}, {type: 'check'}, {type: 'check'}]);
  assert.equal(t.records[0].phase, 'done');
  assert.equal(M.roundEvidence(M.currentRound(t), t.records[0]).construction, 'no-coincide');
});

test('C15 the engine rejects impossible actions and tampered records', () => {
  const s = M.newMission(LEVEL, SEED);
  assert.equal(M.applyMissionAction(s, {type: 'fill'}), false, 'la mesa cerrada no admite acciones');
  assert.equal(M.applyMissionAction(s, {type: 'next'}), false);
  assert.equal(M.applyMissionAction(s, {type: 'answer', value: -1}), false);
  assert.equal(M.applyMissionAction(s, {type: 'answer', value: 2.5}), false);
  play(s, [{type: 'open'}]);
  const round = M.currentRound(s);
  for (let i = 0; i < 200; i++) M.applyMissionAction(s, {type: 'fill'});
  assert.equal(s.records[0].model.full, M.facts(round).q, 'no se llenan más recipientes de los posibles');
  const tampered = structuredClone(s);
  tampered.records[0].attempts.push({value: 3, category: 'correct', opened: true, model: {full: 0, partial: 0}});
  assert.equal(M.validMission(tampered), false);
  const skipped = structuredClone(s);
  skipped.index = 2;
  assert.equal(M.validMission(skipped), false);
  const foreign = structuredClone(s);
  foreign.records[3].opened = true;
  assert.equal(M.validMission(foreign), false);
});

test('C15 mission reports merge without duplicates, refuse conflicts and survive the encrypted-backup check', () => {
  const done = finishAll(M.newMission(1, 7), (s, round, f) => play(s, [{type: 'answer', value: f.answer}, ...build(round, f.model), {type: 'check'}]));
  const merged = M.mergeMissionReports([{profile: '000154', missions: [done]}], [{profile: '000154', missions: [structuredClone(done)]}]);
  assert.equal(merged[0].missions.length, 1);
  const changed = structuredClone(done);
  changed.records[0].events.push({type: 'open'});
  assert.throws(() => M.mergeMissionReports(merged, [{profile: '000154', missions: [changed]}]));
  assert.throws(() => M.mergeMissionReports([], [{profile: '000154', missions: [M.newMission(1, 8)]}]), /no válido/);
  const state = {profile: '000154', sessions: [], teacher: [], adaptive: {}, mission: M.newMission(2, 9), missionHistory: [done], teacherMissions: merged};
  assert.doesNotThrow(() => validateSnapshot({profile: {id: '000154', name: 'QA 000154', role: 'student'}, state}));
  const bad = structuredClone(state);
  bad.missionHistory[0].records[1].phase = 'answer';
  assert.throws(() => validateSnapshot({profile: {id: '000154', name: 'QA 000154', role: 'student'}, state: bad}), /Misiones/);
});

test('C15 the views escape text, label every evidence tag with words and keep the hub entry visible', () => {
  const hub = missionHTML({mission: null, missionHistory: []});
  assert.match(hub, /Comenzar la misión/);
  const s = M.newMission(LEVEL, SEED);
  const page = missionHTML({mission: s});
  assert.match(page, /RETO 1 DE 4/);
  assert.match(page, /Abrir la mesa de paquetes/);
  assert.doesNotMatch(page, /data-packets="fill"/, 'la mesa empieza cerrada');
  play(s, [{type: 'open'}]);
  assert.match(missionHTML({mission: s}), /data-packets="fill"/);
  const done = finishAll(M.newMission(LEVEL, SEED), (x, round, f) => play(x, [{type: 'answer', value: f.answer}, ...build(round, f.model), {type: 'check'}]));
  const progress = missionProgressHTML([done]);
  for (const tag of progress.match(/class="packets-tag[^"]*">[^<]*/g) || []) assert.match(tag, /[A-Za-zÁÉÍÓÚáéíóúñ]/);
  const html = missionTeacherHTML([{profile: '<b>x</b>', missions: [done]}]);
  assert.doesNotMatch(html, /<b>x<\/b>/);
});
