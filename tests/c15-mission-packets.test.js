import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../web/mission-packets.js';
import {missionHTML,missionTeacherHTML,missionProgressHTML,explain,answerFeedback,NEUTRAL_PHASE} from '../web/mission-packets-view.js';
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
const phaseOf = (html) => html.match(/class="project-phase">([^<]*)</)[1];

test('C15 every seed gives four rounds: remainder, same quantities with another question, exact, new situation', () => {
  for (const level of M.MISSION_LEVELS)
    for (let seed = 0; seed < 3000; seed++) {
      const rounds = M.missionRounds(level, seed);
      const by = Object.fromEntries(rounds.map((r) => [r.role, r]));
      assert.deepEqual(Object.keys(by).sort(), ['exacto', 'misma-cantidad', 'nueva', 'resto']);
      assert.equal(by.resto.total, by['misma-cantidad'].total);
      assert.equal(by.resto.size, by['misma-cantidad'].size);
      assert.notEqual(by.resto.kind, by['misma-cantidad'].kind, 'misma cantidad, otra pregunta');
      assert(!(by.nueva.total === by.resto.total && by.nueva.size === by.resto.size), 'la situación nueva cambia algo');
      assert.equal(M.facts(by.exacto).r, 0);
      assert(M.facts(by.resto).r > 0 && M.facts(by.nueva).r > 0);
      assert(rounds.some((r) => r.kind === 'todos' && M.facts(r).r > 0), 'siempre hay un reto en que el resto exige otro recipiente');
      assert(rounds.findIndex((r) => r.role === 'resto') + 1 === rounds.findIndex((r) => r.role === 'misma-cantidad'));
    }
});

test('C15 no answer equals a number of the story and the usual wrong answers are all different', () => {
  let rounds = 0;
  for (const level of M.MISSION_LEVELS)
    for (let seed = 0; seed < 4000; seed++)
      for (const r of M.missionRounds(level, seed)) {
        const f = M.facts(r);
        rounds++;
        assert.notEqual(f.answer, r.size, `respuesta igual al tamaño: ${level}/${seed}`);
        assert.notEqual(f.answer, r.total, `respuesta igual al total: ${level}/${seed}`);
        const plausible = f.r ? [f.q, f.q + 1, f.r, r.size - f.r] : [f.q, f.q + 1];
        assert.equal(new Set(plausible).size, plausible.length, `cociente, cociente + 1, resto y complemento distintos: ${level}/${seed}`);
        for (const n of plausible) assert(n !== r.size && n !== r.total);
        // Each wrong answer has exactly one category; the correct one is never a misreading.
        if (f.r && r.kind === 'sobran') assert.equal(M.classify(r, r.size - f.r), 'complement');
        if (f.r && r.kind === 'todos') assert.equal(M.classify(r, f.q), 'quotient-only');
        assert.equal(M.classify(r, r.size), 'story-number');
        assert.equal(M.classify(r, r.total), 'story-number');
      }
  assert(rounds > 40000);
});

test('C15 levels grow and size-2 containers do not dominate level 1', () => {
  const stats = {};
  for (const level of M.MISSION_LEVELS) {
    const s = (stats[level] = {q: [], size: {}, total: []});
    for (let seed = 0; seed < 2000; seed++)
      for (const r of M.missionRounds(level, seed)) {
        s.q.push(Math.floor(r.total / r.size));
        s.size[r.size] = (s.size[r.size] || 0) + 1;
        s.total.push(r.total);
      }
  }
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  assert(mean(stats[1].q) < mean(stats[2].q) && mean(stats[2].q) < mean(stats[3].q), 'el cociente crece con el nivel');
  assert(Math.min(...stats[3].q) >= 5 && Math.max(...stats[3].q) <= 9);
  assert(Math.max(...stats[3].total) <= 90, 'la mesa de puntos sigue siendo legible');
  const l1 = Object.values(stats[1].size).reduce((x, y) => x + y, 0);
  assert((stats[1].size[2] || 0) / l1 < 0.25, 'los sobres de 2 no dominan el nivel 1');
});

test('C15 phrasings vary with the seed, are deterministic and never name the role before answering', () => {
  const seen = {};
  for (let seed = 0; seed < 600; seed++) {
    const a = M.missionRounds(1, seed), b = M.missionRounds(1, seed);
    assert.deepEqual(a, b, 'la misma semilla da las mismas preguntas');
    for (const r of a) (seen[`${r.context}:${r.kind}`] ??= new Set()).add(M.question(r));
  }
  for (const [key, set] of Object.entries(seen)) assert(set.size >= 2, `varias redacciones para ${key}`);
  for (const [, ctx] of Object.entries(M.CONTEXTS)) for (const list of Object.values(ctx.ask)) for (const ask of list) assert.doesNotMatch(ask(20, 4), /deben viajar|frutos/);
  const roleWords = /resto|exact|sin resto|misma|nueva|situación/i;
  for (const level of M.MISSION_LEVELS)
    for (let seed = 0; seed < 40; seed++) {
      const s = M.newMission(level, seed);
      for (let i = 0; i < M.ROUND_COUNT; i++) {
        const label = phaseOf(missionHTML({mission: s}));
        assert.equal(label, NEUTRAL_PHASE);
        assert(!Object.values(M.ROLES).includes(label));
        assert.doesNotMatch(label, roleWords);
        const round = M.currentRound(s), f = M.facts(round);
        // After a first wrong answer the label still does not name the role.
        M.applyMissionAction(s, {type: 'answer', value: f.answer === 0 ? 1 : 0});
        assert.doesNotMatch(phaseOf(missionHTML({mission: s})), roleWords);
        play(s, [{type: 'answer', value: f.answer}]);
        play(s, [...build(round, f.model), {type: 'check'}, {type: 'next'}]);
      }
    }
  assert.equal(M.ROLES.exacto, 'Sin resto');
});

test('C15 the same quantities give different correct answers depending on the question', () => {
  const round = {context: 'sobres', total: 23, size: 5};
  assert.equal(M.facts({...round, kind: 'completos'}).answer, 4);
  assert.equal(M.facts({...round, kind: 'todos'}).answer, 5);
  assert.equal(M.facts({...round, kind: 'sobran'}).answer, 3);
  assert.equal(M.classify({...round, kind: 'todos'}, 4), 'quotient-only');
  assert.equal(M.classify({...round, kind: 'completos'}, 5), 'rounded-up');
  const clear = {context: 'sobres', total: 23, size: 6, kind: 'completos'};
  assert(M.unambiguous(23, 6) && !M.unambiguous(23, 5), '23 entre 5 se descarta: 4 + 1 coincide con el tamaño');
  assert.equal(M.classify(clear, 4), 'rounded-up');
  assert.equal(M.classify(clear, 6), 'story-number', 'el tamaño de la historia no se lee como redondeo');
  assert.equal(M.classify(clear, 23), 'story-number');
  assert.equal(M.classify({...round, kind: 'completos'}, 3), 'remainder-as-answer');
  assert.equal(M.classify({...round, kind: 'sobran'}, 4), 'quotient-as-remainder');
  assert.equal(M.classify({...round, kind: 'sobran'}, 2), 'complement');
  assert.equal(M.classify({context: 'cajas', total: 20, size: 5, kind: 'todos'}, 5), 'added-one');
  assert.equal(M.classify({context: 'cajas', total: 24, size: 6, kind: 'todos'}, 5), 'added-one');
  assert.equal(M.classify({context: 'cajas', total: 24, size: 6, kind: 'sobran'}, 4), 'quotient-as-remainder', 'sin resto, el cociente como respuesta de lo que sobra');
  assert.match(explain({...round, kind: 'todos'}), /hace falta otro sobre: son 5 sobres/);
  assert.match(answerFeedback({...round, kind: 'todos'}, {value: 4, category: 'quotient-only'}), /Con 4 sobres caben 20 semillas, pero hay 23/);
});

test('C15 q full containers plus one incomplete with the remainder is accepted except where everything must go', () => {
  const base = {context: 'cajas', total: 23, size: 5};
  const withPartial = {full: 4, partial: 3}, onlyFull = {full: 4, partial: 0};
  for (const kind of ['completos', 'sobran']) {
    assert(M.modelMatches({...base, kind}, withPartial));
    assert(M.modelMatches({...base, kind}, onlyFull));
  }
  assert(M.modelMatches({...base, kind: 'todos'}, withPartial));
  assert(!M.modelMatches({...base, kind: 'todos'}, onlyFull), 'para guardarlo todo hace falta el incompleto');
  // In a real mission: build the incomplete container for a 'completos' or 'sobran' round.
  for (let seed = 0; seed < 200; seed++) {
    const rounds = M.missionRounds(2, seed);
    const i = rounds.findIndex((r) => r.kind !== 'todos' && M.facts(r).r > 0);
    if (i < 0) continue;
    const s = M.newMission(2, seed);
    for (let k = 0; k < i; k++) {
      const f = M.facts(rounds[k]);
      play(s, [{type: 'open'}, ...build(rounds[k], f.model), {type: 'answer', value: f.answer}, {type: 'next'}]);
    }
    const f = M.facts(rounds[i]);
    play(s, [{type: 'open'}, ...build(rounds[i], {full: f.q, partial: f.r}), {type: 'answer', value: f.answer}]);
    assert.equal(s.records[i].phase, 'done');
    const e = M.roundEvidence(rounds[i], s.records[i]);
    assert.equal(e.construction, 'coincide');
    assert.equal(e.arrangement, 'con-incompleto', 'se registra el arreglo presentado');
    return;
  }
  assert.fail('sin semilla adecuada');
});

test('C15 three synthetic students leave distinguishable evidence for the teacher', () => {
  const independent = finishAll(M.newMission(LEVEL, SEED), (s, round, f) => {
    play(s, [{type: 'answer', value: f.answer}, ...build(round, f.model), {type: 'check'}]);
  });
  const builder = finishAll(M.newMission(LEVEL, SEED), (s, round, f) => {
    play(s, [{type: 'open'}, ...build(round, f.model), {type: 'answer', value: f.answer}]);
  });
  const reviser = finishAll(M.newMission(LEVEL, SEED), (s, round, f) => {
    const wrong = f.r ? (round.kind === 'sobran' ? wrongFor(round, 'quotient-as-remainder') : round.kind === 'todos' ? wrongFor(round, 'quotient-only') : wrongFor(round, 'rounded-up')) : null;
    if (wrong !== null) play(s, [{type: 'answer', value: wrong}]);
    play(s, [...(wrong === null ? [{type: 'open'}] : []), ...build(round, f.model), {type: 'answer', value: f.answer}]);
  });
  const exactIndex = M.missionRounds(LEVEL, SEED).findIndex((r) => r.role === 'exacto');
  assert.deepEqual(M.missionSummary(independent), {done: 4, primero: 4, 'primero-mesa': 0, segundo: 0, solucion: 0, built: 4});
  assert.deepEqual(M.missionSummary(builder), {done: 4, primero: 0, 'primero-mesa': 4, segundo: 0, solucion: 0, built: 4});
  const r = M.missionSummary(reviser);
  assert.equal(r.segundo, 3);
  assert.equal(r['primero-mesa'], 1, 'el reto exacto se respondió con la mesa');
  const rounds = M.missionRounds(LEVEL, SEED);
  reviser.records.forEach((rec, i) => {
    if (i === exactIndex) return;
    assert.equal(rec.events[0].type, 'answer');
    assert.equal(rec.events[1].type, 'support');
    assert.notEqual(M.roundEvidence(rounds[i], rec).firstError, null);
  });
  const groups = [{profile: '000151', missions: [independent]}, {profile: '000152', missions: [builder]}, {profile: '000153', missions: [reviser]}];
  const reading = M.missionReading(groups);
  assert.equal(Object.values(reading).reduce((n, row) => n + row.rounds, 0), 12, 'doce retos de tres estudiantes');
  assert.equal(reading['misma-cantidad'].rounds, 3, 'el reto con las mismas cantidades se cuenta aparte');
  for (const row of Object.values(reading)) {
    assert.equal(Object.values(row.answers).reduce((x, y) => x + y, 0), row.rounds, 'el denominador se reconstruye');
    assert.equal(Object.values(row.constructions).reduce((x, y) => x + y, 0), row.rounds, 'la mesa se cuenta junto a la respuesta');
  }
  // A student with many missions counts once: only the latest mission enters the reading.
  const again = finishAll(M.newMission(LEVEL, SEED + 1), (s, round, f) => play(s, [{type: 'answer', value: f.answer}, ...build(round, f.model), {type: 'check'}]));
  again.completedAt = new Date(Date.parse(independent.completedAt) + 1000).toISOString();
  const many = M.missionReading([{profile: '000151', missions: [independent, again]}]);
  assert.equal(Object.values(many).reduce((n, row) => n + row.rounds, 0), 4);
  const html = missionTeacherHTML(groups);
  assert.match(html, /Código 000153/);
  assert.match(html, /Pregunta posible para el aula/);
  assert.match(html, /última misión terminada de cada perfil/);
  assert.match(html, /puede aparecer dos veces/);
  assert.doesNotMatch(html, /[0-9]+ retos? de [0-9]+ estudiantes?\b/i);
  assert.match(missionTeacherHTML([groups[0]]), /reto de 1 perfil\b/);
  assert.match(html, /Correcta al segundo intento, con orientación/);
  assert.match(html, /class="packets-table-wrap"/);
  assert.match(html, /<table class="packets-matrix">/);
  assert.equal((html.match(/<tr><th scope="row">/g) || []).length, 3, 'una fila por estudiante');
  assert.doesNotMatch(html, /Sin ayuda|sin ayuda/);
});

test('C15 the same number given to the two questions with the same quantities is reported', () => {
  const rounds = M.missionRounds(LEVEL, SEED);
  const i = rounds.findIndex((r) => r.role === 'resto'), j = i + 1;
  const sameNumber = finishAll(M.newMission(LEVEL, SEED), (s, round, f, k) => {
    if (k === i || k === j) {
      // Always answers the quotient, whatever the question.
      const v = f.q;
      play(s, [{type: 'answer', value: v}]);
      if (s.records[k].phase === 'answer') play(s, [...build(round, f.model), {type: 'answer', value: f.answer}]);
      else play(s, [...build(round, f.model), {type: 'check'}]);
    } else play(s, [{type: 'open'}, ...build(round, f.model), {type: 'answer', value: f.answer}]);
  });
  const pair = M.sameQuantityPair(sameNumber);
  assert.equal(pair.status, 'mismo-numero');
  assert.equal(pair.values[0], pair.values[1]);
  const distinct = finishAll(M.newMission(LEVEL, SEED), (s, round, f) => play(s, [{type: 'open'}, ...build(round, f.model), {type: 'answer', value: f.answer}]));
  assert.equal(M.sameQuantityPair(distinct).status, 'distinto');
  const reading = M.missionReading([{profile: '000161', missions: [sameNumber]}, {profile: '000162', missions: [distinct]}]);
  assert.deepEqual(reading.pairs, {'mismo-numero': 1, distinto: 1, 'sin-observacion': 0});
  const html = missionTeacherHTML([{profile: '000161', missions: [sameNumber]}, {profile: '000162', missions: [distinct]}]);
  assert.match(html, /Dio el mismo número a las dos preguntas con las mismas cantidades/);
  assert.match(html, /Mismo número en los dos retos/);
  assert.match(html, /Perfiles con el mismo número en las dos primeras respuestas: 1/);
  assert.match(html, /Perfiles con dos números distintos: 1/);
  assert.match(html, /Dio números distintos a las dos preguntas con las mismas cantidades/);
  assert.doesNotMatch(html, /respond(?:er|ió) sin leer|distinguió las dos preguntas/i);
  assert.match(html, /explicación muestra cuántos recipientes se llenan/);
});

test('C15 two wrong answers show the solution and the child builds it before continuing', () => {
  const s = M.newMission(LEVEL, SEED);
  const round = M.currentRound(s), f = M.facts(round);
  const wrong = [...Array(100).keys()].filter((v) => v !== f.answer).slice(0, 2);
  play(s, [{type: 'answer', value: wrong[0]}, {type: 'answer', value: wrong[1]}]);
  const rec = s.records[0];
  assert(rec.solutionShown);
  assert.equal(rec.phase, 'show', 'se pide armar la solución');
  assert.equal(M.applyMissionAction(s, {type: 'next'}), false, 'no se continúa sin armarla');
  assert.equal(M.applyMissionAction(s, {type: 'answer', value: f.answer}), false, 'no se responde tras la solución');
  const page = missionHTML({mission: s});
  assert.match(page, /La respuesta/);
  assert.match(page, /data-packets="check"/);
  assert.match(page, /data-packets="fill"/);
  play(s, [...build(round, f.model), {type: 'check'}]);
  assert.equal(rec.phase, 'done');
  const e = M.roundEvidence(round, rec);
  assert.equal(e.answer, 'solucion');
  assert.equal(M.ANSWER_LABELS[e.answer], 'Solución mostrada');
  assert.equal(e.construction, 'tras-solucion');

  const t = M.newMission(LEVEL, SEED);
  const tf = M.facts(M.currentRound(t));
  play(t, [{type: 'answer', value: tf.answer}, {type: 'check'}, {type: 'check'}]);
  assert.equal(t.records[0].phase, 'done');
  assert.equal(M.roundEvidence(M.currentRound(t), t.records[0]).construction, 'no-coincide');
});

test('C15 the engine rejects impossible actions and tampered records by replaying the events', () => {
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
  // Turning «with the table open» into «table closed» is detected.
  const done = finishAll(M.newMission(LEVEL, SEED), (x, r, f) => play(x, [{type: 'open'}, ...build(r, f.model), {type: 'answer', value: f.answer}]));
  const flipped = structuredClone(done);
  flipped.records[0].opened = false;
  flipped.records[0].attempts[0].opened = false;
  assert.equal(M.validMission(flipped), false);
  const flippedEvents = structuredClone(flipped);
  flippedEvents.records[0].events = flippedEvents.records[0].events.filter((e) => e.type !== 'open');
  assert.equal(M.validMission(flippedEvents), false, 'sin abrir la mesa no se pudieron llenar recipientes');
  const empty = structuredClone(done);
  empty.records[1].events = [];
  assert.equal(M.validMission(empty), false);
  const contradicting = structuredClone(done);
  contradicting.records[2].events.find((e) => e.type === 'answer').value = 98;
  assert.equal(M.validMission(contradicting), false);
  const early = structuredClone(done);
  early.completedAt = new Date(Date.parse(done.startedAt) - 1000).toISOString();
  assert.equal(M.validMission(early), false);
  const stringLevel = structuredClone(done);
  stringLevel.level = String(done.level);
  assert.equal(M.validMission(stringLevel), false);
  assert.equal(M.validMission({...structuredClone(done), extra: 1}), false);
});

test('C15 many moves on the table never drop the answer from the event list', () => {
  const s = M.newMission(LEVEL, SEED);
  const round = M.currentRound(s), f = M.facts(round);
  play(s, [{type: 'open'}]);
  let n = 0;
  while (M.applyMissionAction(s, {type: 'fill'}) && M.applyMissionAction(s, {type: 'undo'})) n++;
  assert(n >= 99 && M.movesLeft(s.records[0]) <= 1);
  play(s, [{type: 'answer', value: f.answer === 0 ? 1 : 0}, {type: 'answer', value: f.answer === 2 ? 3 : 2}]);
  const types = s.records[0].events.map((e) => e.type);
  assert.deepEqual(types.slice(-4).filter((t) => t !== 'undo'), ['answer', 'support', 'answer', 'solution'].slice(-types.slice(-4).filter((t) => t !== 'undo').length));
  assert.equal(types.filter((t) => t === 'answer').length, 2);
  assert(types.includes('solution'));
  // With no moves left, two checks still close the round: nobody is locked in.
  play(s, [{type: 'check'}, {type: 'check'}]);
  assert.equal(s.records[0].phase, 'done');
});

test('C15 mission reports merge without duplicates, refuse conflicts and survive the encrypted-backup check', () => {
  const done = finishAll(M.newMission(1, 7), (s, round, f) => play(s, [{type: 'answer', value: f.answer}, ...build(round, f.model), {type: 'check'}]));
  const merged = M.mergeMissionReports([{profile: '000154', missions: [done]}], [{profile: '000154', missions: [structuredClone(done)]}]);
  assert.equal(merged[0].missions.length, 1);
  const twice = M.mergeMissionReports([], [{profile: '000154', missions: [done]}, {profile: '000155', missions: [structuredClone(done)]}]);
  assert.equal(twice.reduce((n, g) => n + g.missions.length, 0), 1, 'una misión con dos códigos se cuenta una vez');
  const changed = structuredClone(done);
  changed.records[0].events.push({type: 'open'});
  assert.throws(() => M.mergeMissionReports(merged, [{profile: '000154', missions: [changed]}]));
  assert.throws(() => M.mergeMissionReports([], [{profile: '000154', missions: [M.newMission(1, 8)]}]), /no válido/);
  assert.throws(() => M.mergeMissionReports([], [{profile: '000154', missions: [null]}]), /Informe de misiones no válido/);
  assert.throws(() => M.mergeMissionReports([], [null]), /Informe de misiones no válido/);
  const state = {profile: '000154', sessions: [], teacher: [], adaptive: {}, mission: M.newMission(2, 9), missionHistory: [done], teacherMissions: merged};
  assert.doesNotThrow(() => validateSnapshot({profile: {id: '000154', name: 'QA 000154', role: 'student'}, state}));
  const bad = structuredClone(state);
  bad.missionHistory[0].records[1].phase = 'answer';
  assert.throws(() => validateSnapshot({profile: {id: '000154', name: 'QA 000154', role: 'student'}, state: bad}), /Misiones/);
});

test('C15 the views escape text, label every evidence tag with words and return to the hub to choose a level', () => {
  const hub = missionHTML({mission: null, missionHistory: []});
  assert.match(hub, /Comenzar la misión/);
  assert.match(hub, /id="packets-level"/);
  const s = M.newMission(LEVEL, SEED);
  const page = missionHTML({mission: s});
  assert.match(page, /RETO 1 DE 4/);
  assert.match(page, /Abrir la mesa de paquetes/);
  assert.match(page, /aria-label="Pausar y guardar la misión"/);
  assert.doesNotMatch(page, /data-packets="fill"/, 'la mesa empieza cerrada');
  play(s, [{type: 'open'}]);
  assert.match(missionHTML({mission: s}), /data-packets="fill"/);
  const done = finishAll(M.newMission(LEVEL, SEED), (x, round, f) => play(x, [{type: 'answer', value: f.answer}, ...build(round, f.model), {type: 'check'}]));
  const finish = missionHTML({mission: done});
  assert.doesNotMatch(finish, /\/4|sin ayuda|Sin ayuda/, 'sin recuento de déficit');
  assert.match(finish, /historias resueltas/);
  assert.match(finish, /data-packets="again"/);
  for (const role of Object.values(M.ROLES)) assert(!finish.includes(role), 'el estudiante no ve los papeles de los retos');
  const progress = missionProgressHTML([done]);
  for (const tag of progress.match(/class="packets-tag[^"]*">[^<]*/g) || []) assert.match(tag, /[A-Za-zÁÉÍÓÚáéíóúñ]/);
  const html = missionTeacherHTML([{profile: '<b>x</b>', missions: [done]}]);
  assert.doesNotMatch(html, /<b>x<\/b>/);
  for (const tag of html.match(/class="packets-tag[^"]*">(?:<span>[^<]*<\/span>)?[^<]*/g) || []) assert.match(tag.replace(/<span>[^<]*<\/span>/, ''), /[A-Za-zÁÉÍÓÚáéíóúñ]/);
});
