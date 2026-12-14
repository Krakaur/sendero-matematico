import test from 'node:test';
import assert from 'node:assert/strict';
import { newWorkshop, mission, currentMission, applyWorkshopAction, solvedModel, modelCorrect,
  validWorkshop, mergeWorkshopReports, FREE_PROJECTS, PROJECT_ORDER } from '../web/workshop.js';
import { modelHTML, workshopHTML, workshopProgressHTML } from '../web/workshop-view.js';
import { practiceLabel } from '../web/practice-dose.js';
import { usageStart, usageEnd, validUsage, techContext } from '../web/usage.js';

const activities = ['nestCollection', 'repairSharing', 'otherPartition'];
const press = (s, action) => assert.equal(applyWorkshopAction(s, action), true);
function construct(s, desired) {
  for (const [key, amount] of Object.entries(desired)) {
    const original = s.records[s.index].model[key];
    for (let i = 0; i < Math.abs(amount - original); i++)
      press(s, { type: 'change', key, delta: Math.sign(amount - original) });
  }
}

test('Construir, corregir y guardar cada taller de primero', () => {
  for (const kind of activities) {
    let session = newWorkshop(1, 4402, kind);
    assert.equal(session.contentVersion, 3);
    const first = currentMission(session);
    press(session, { type: 'check' });
    assert.equal(session.records[0].checks[0].correct, false);
    session = JSON.parse(JSON.stringify(session));
    assert.ok(validWorkshop(session));
    assert.match(workshopHTML({ workshop: session }), /role="status"/);
    for (let i = 0; i < 8; i++) {
      const m = currentMission(session);
      construct(session, solvedModel(m));
      press(session, { type: 'check' });
      press(session, { type: 'reason', value: m.reason });
      if (i === 0) {
        assert.equal(session.records[i].phase, 'verify');
        const probe = currentMission(session);
        assert.equal(modelCorrect(probe, solvedModel(first)), false);
        construct(session, solvedModel(probe));
        press(session, { type: 'check' });
      }
      press(session, { type: 'next' });
    }
    const [report] = mergeWorkshopReports([], [{ profile: 'primero', projects: [session] }]);
    assert.deepEqual(report.projects[0], session);
    const detail = workshopProgressHTML(report.projects);
    assert.ok(detail.includes(FREE_PROJECTS[kind].name));
    assert.ok(detail.includes('aún no cumple la condición'));
    const usage = usageStart({ profile: 'primero', ref: session.id, game: 'taller', mode: kind,
      level: 1, trail: 'razonar', version: 'c28-fixture', context: techContext() });
    usageEnd(usage, { status: 'terminada', activeMs: 61000, answered: 8, attempts: 10, correct: 8 });
    assert.ok(validUsage(usage));
    assert.ok(practiceLabel(usage).includes(FREE_PROJECTS[kind].name));
  }
});

test('El nido presenta objetos contables y los botones manipulan una unidad', () => {
  const s = newWorkshop(1, 123, 'nestCollection');
  const m = currentMission(s);
  const html = modelHTML(m, { value: 2 });
  assert.equal(html.split('alt="Gallina"').length - 1, m.target);
  assert.equal(html.split('alt="Huevo"').length - 1, 2);
  assert.doesNotMatch(html.replace(/<[^>]*>/g, ''), /\d/);
  assert.equal(applyWorkshopAction(s, { type: 'change', key: 'value', delta: -1 }), false);
  assert.equal(applyWorkshopAction(s, { type: 'change', key: 'value', delta: 5 }), false);
});

test('Se puede transferir en cualquier dirección conservando las semillas iniciales', () => {
  const s = newWorkshop(2, 9253, 'repairSharing');
  const m = currentMission(s);
  const x = s.records[0].model;
  assert.notEqual(x.left, m.total - x.left);
  const direction = x.left * 2 > m.total ? 1 : -1;
  press(s, { type: 'change', key: 'left', delta: direction });
  assert.equal(x.left, m.initial.left + direction);
  assert.equal(modelCorrect(m, x), false);
  construct(s, { left: 0 });
  assert.equal(applyWorkshopAction(s, { type: 'change', key: 'left', delta: -1 }), false);
  construct(s, { left: m.total });
  assert.equal(applyWorkshopAction(s, { type: 'change', key: 'left', delta: 1 }), false);
  construct(s, { left: m.total / 2 });
  assert.ok(modelCorrect(m, x));
});

test('El mismo total de ocho admite varias particiones y rechaza permutar la muestra', () => {
  const m = { ...mission('otherPartition', 1, 60, 3), total: 8, example: 1 };
  for (const [left, right] of [[2, 6], [3, 5], [4, 4], [5, 3]])
    assert.equal(modelCorrect(m, { left, right }), true);
  for (const [left, right] of [[1, 7], [7, 1], [0, 8], [3, 6]])
    assert.equal(modelCorrect(m, { left, right }), false);
});

test('La expedición y el contenido histórico conservan su estructura', () => {
  for (const version of [1, 2]) {
    const s = newWorkshop(1, 43, 'all', version);
    assert.deepEqual(s.records.map(r => r.kind), PROJECT_ORDER);
    assert.equal(s.records.length, 8);
    assert.ok(validWorkshop(JSON.parse(JSON.stringify(s))));
    assert.throws(() => newWorkshop(1, 43, 'nestCollection', version));
  }
});
