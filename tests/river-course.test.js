import test from 'node:test';
import assert from 'node:assert/strict';
import {projectRiverCourse} from '../web/river-course.js';

const project = (scores, width = 700, finish = 12) => projectRiverCourse(scores, 45, width - 90, finish);
const gap = (scores, a, b) => {
  const {positions} = project(scores);
  return positions[a] - positions[b];
};

test('un punto de ventaja conserva la escala al final de la ronda por tiempo', () => {
  assert.ok(Math.abs(gap([3, 2, 2, 1], 0, 1) - gap([43, 42, 42, 41], 0, 1)) < 1e-9);
  assert.ok(gap([43, 42, 42, 41], 0, 1) > 0.10 * 700);
});
test('empatar, adelantar y perder un punto conservan el orden real', () => {
  assert.equal(gap([4, 4, 3, 1], 0, 1), 0);
  assert.ok(gap([5, 4, 3, 1], 0, 1) > 0);
  assert.ok(gap([3, 4, 3, 1], 0, 1) < 0);
  assert.ok(gap([4.01, 4, 3, 1], 0, 1) < 2);
});
test('un rival rezagado deja dentro de la pista a los cuatro y se distingue a los vecinos', () => {
  for (const width of [320, 568, 800, 1280]) {
    const {positions} = project([101, 100, 0, 99], width, 0);
    assert.ok(positions.every(x => 45 <= x && x <= width - 90));
    assert.ok(positions[0] > positions[1] && positions[1] > positions[3] && positions[3] > positions[2]);
    assert.ok(positions[0] - positions[1] > (width - 135) * 0.08);
  }
});
test('la meta coincide con las proyecciones que la alcanzaron y queda por delante al salir', () => {
  const arrival = project([8, 12, 9, 12]);
  assert.equal(arrival.finish, arrival.positions[1]);
  assert.equal(arrival.finish, arrival.positions[3]);
  assert.ok(project([0, 0, 0, 0]).finish > 700);
});
