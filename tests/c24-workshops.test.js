import test from 'node:test';
import assert from 'node:assert/strict';
import {mission, missionFor, newWorkshop, currentMission, applyWorkshopAction, solvedModel, modelCorrect, validWorkshop, PROJECT_ORDER, WORKSHOP_CONTENT_VERSION} from '../web/workshop.js';
import {modelHTML, workshopProgressHTML} from '../web/workshop-view.js';

const words = (t) => t.split(/\s+/).length;

test('C24 talleres: varias consignas por proyecto y progresión real entre niveles', () => {
  for (const kind of PROJECT_ORDER) {
    const prompts = new Set();
    for (let seed = 0; seed < 300; seed++) prompts.add(mission(kind, 2, seed * 7919 >>> 0, 2).prompt.replace(/\d+/g, 'n').replace(/n\/n/g, 'f'));
    assert(prompts.size >= 2, kind + ': ' + prompts.size);
  }
  const size = (kind, level) => {
    let sum = 0;
    for (let seed = 0; seed < 200; seed++) {
      const m = mission(kind, level, seed * 104729 >>> 0, 2);
      sum += m.total ?? m.target ?? (m.a * m.b || 0) + (m.parts || 0) + (m.values ? Math.max(...m.values) : 0) + Math.abs(m.step || 0);
    }
    return sum / 200;
  };
  for (const kind of PROJECT_ORDER) assert(size(kind, 4) > size(kind, 1) * 1.4, kind);
  // Datos: ya no siempre «Manzanas y Peras» ni las dos primeras columnas.
  const asks = new Set(), sets = new Set();
  for (let seed = 0; seed < 200; seed++) { const m = mission('data', 3, seed, 2); asks.add(m.ask.join()); sets.add(m.categories.join()); }
  assert(asks.size >= 4 && sets.size >= 3);
});

test('C24 talleres: la explicación correcta no se delata por su forma', () => {
  let longest = 0, total = 0;
  for (const kind of PROJECT_ORDER) for (let level = 1; level <= 4; level++) for (let seed = 0; seed < 100; seed++) {
    const m = mission(kind, level, seed * 7919 >>> 0, 2);
    assert.equal(m.reasons.length, 3); assert.equal(new Set(m.reasons).size, 3);
    assert(m.reasons.every((r) => /\d/.test(r)), kind + ': todas las opciones llevan números');
    const lengths = m.reasons.map(words);
    assert(Math.max(...lengths) - Math.min(...lengths) <= 3, `${kind}: ${m.reasons.join(' | ')}`);
    total++;
    if (lengths[m.reason] === Math.max(...lengths) && lengths.filter((n) => n === Math.max(...lengths)).length === 1) longest++;
  }
  assert(longest / total < 0.5, `la correcta es la única más larga en ${longest} de ${total}`);
});

test('C24 talleres: cada reto tiene solución, se juega completo y valida; las sesiones de contenido 1 siguen válidas', () => {
  assert.equal(WORKSHOP_CONTENT_VERSION, 2);
  for (const focus of ['all', ...PROJECT_ORDER]) for (let level = 1; level <= 4; level++) {
    const s = newWorkshop(level, 1000 + level, focus);
    assert.equal(s.contentVersion, 2);
    for (let i = 0; i < 8; i++) {
      const m = currentMission(s);
      assert(modelCorrect(m, solvedModel(m)), m.kind);
      assert(!modelCorrect(m, m.initial), m.kind + ': el modelo inicial no resuelve el reto');
      s.records[i].model = solvedModel(m);
      applyWorkshopAction(s, {type: 'check'});
      applyWorkshopAction(s, {type: 'reason', value: m.reason});
      applyWorkshopAction(s, {type: 'next'});
    }
    assert(s.completedAt && validWorkshop(s), focus + ' ' + level);
    assert(!validWorkshop({...s, contentVersion: 3}));
    assert(!modelHTML(missionFor(s, s.records[0].kind, s.records[0].seed), s.records[0].model).includes('undefined'));
    assert(!workshopProgressHTML([s]).includes('undefined'));
  }
  const old = newWorkshop(2, 77, 'all', 1);
  assert.equal(old.contentVersion, undefined);
  assert(validWorkshop(old));
  assert.equal(currentMission(old).prompt, mission(old.records[0].kind, 2, old.records[0].seed).prompt);
});
