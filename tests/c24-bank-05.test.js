import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK_05, BANK_05_VERSION} from '../web/bank-v05.js';
import {BANK} from '../web/bank-data.js';
import {EXTRA_BANK} from '../web/bank-extra.js';
import {PLAY_ITEMS, bankQuestion, validBankQuestion, reasoningErrors, DIAGNOSIS_NAMES, bankCount} from '../web/bank.js';
import {recordAttempt} from '../web/core.js';

test('C24 banco 0.5.0: cada situación es única, coherente y con opciones diagnósticas', () => {
  assert.equal(BANK_05_VERSION, '0.5.0');
  const ids = new Set(), prompts = new Set();
  for (const q of BANK_05) {
    assert(!ids.has(q.id) && !prompts.has(q.prompt), q.id);
    ids.add(q.id); prompts.add(q.prompt);
    assert.equal(q.contentVersion, '0.5.0');
    assert.equal(q.options.length, 4); assert.equal(new Set(q.options).size, 4); assert(q.options.includes(q.answer));
    assert(q.options.every((n) => Number.isInteger(n) && n >= 0 && n <= 2500));
    const wrong = q.options.filter((n) => n !== q.answer).map(String).sort();
    assert.deepEqual(Object.keys(q.diagnosis).sort(), wrong, q.id);
    assert(Object.values(q.diagnosis).every((code) => DIAGNOSIS_NAMES[code]), q.id);
    if (q.labels) { assert.equal(new Set(q.labels).size, 4); assert.equal(q.solution, q.labels[q.answer]); }
    else assert.equal(q.solution, String(q.answer));
    assert(q.prompt.endsWith('?'), q.id);
    assert(q.explanation.includes(q.labels ? '' : String(q.answer)), q.id);
  }
  assert(BANK_05.length >= 2000);
});

test('C24 banco 0.5.0: lengua de México, punto decimal y concordancia', () => {
  for (const q of BANK_05) {
    const text = [q.prompt, q.explanation, ...(q.labels || [])].join(' ');
    assert(!/(^|[.?!]\s+)\d/.test(q.prompt), 'enunciado que empieza con cifra: ' + q.prompt);
    assert(!/\d,\d/.test(text), 'coma decimal: ' + text);
    assert(!/(?<![\d.])1 (?!hora\b|minuto\b)[a-záéíóúñ]+s\b/.test(text), 'concordancia: ' + text);
    assert(!/\btizas?\b|\bbaldosas?\b/.test(text), 'léxico: ' + text);
    assert(!/m\.\./.test(text), 'doble punto: ' + text);
    assert(!/\bquedan\b.*\b(colocan|agregan|suben)\b/.test(q.prompt), 'non sequitur: ' + q.prompt);
  }
});

test('C24 banco 0.5.0: corrige los atajos de la auditoría C23', () => {
  const fam = (f) => BANK_05.filter((q) => q.family === f);
  // V1: la información faltante cambia de una situación a otra.
  assert(new Set(fam('suficiente').map((q) => q.solution.replace(/\d+/g, 'n'))).size >= 5);
  // V3: al comparar números, el otro número está entre las opciones.
  for (const q of fam('comparacion')) assert(q.options.includes(q.a) && q.options.includes(q.b), q.prompt);
  // V6: hay patrones decrecientes, con desfase y multiplicativos.
  const patterns = fam('patron').map((q) => q.prompt.match(/(\d+), (\d+), (\d+)/)).filter(Boolean).map((m) => m.slice(1).map(Number));
  assert(patterns.some(([a, b]) => b < a), 'decreciente');
  assert(patterns.some(([a, b, c]) => b - a === c - b && a % (b - a) !== 0), 'con desfase');
  assert(patterns.some(([a, b, c]) => b === a * 2 && c === b * 2), 'multiplicativo');
  // V7: el error de operar al revés aparece como opción en las familias aditivas.
  for (const f of ['agregar', 'juntar', 'quitar', 'parte', 'completar', 'inicio']) assert(fam(f).every((q) => Object.values(q.diagnosis).includes('inversa')), f);
  for (const f of ['comparar', 'igualar']) assert(fam(f).every((q) => Object.values(q.diagnosis).includes('suma')), f);
  // Vacíos de la NEM cubiertos.
  for (const f of ['inicio', 'residuo', 'fraccion', 'tiempo', 'contraste', 'proporcion']) assert(fam(f).length > 0, f);
  assert(fam('fraccion').some((q) => q.labels?.some((l) => /tercios|cuartos|octavos/.test(l))));
  assert(fam('tiempo').some((q) => q.prompt.includes('p. m.')) && fam('tiempo').some((q) => /:\d[05] /.test(q.prompt)));
  assert(fam('datos').some((q) => q.prompt.includes('pictograma')) && fam('datos').some((q) => q.prompt.includes('moda')));
  // Perímetro: el largo nunca es menor que el ancho.
  for (const q of fam('contorno')) assert(q.a >= q.b, q.prompt);
});

test('C24: el juego libre usa solo 0.5.0 y los informes anteriores siguen siendo válidos', () => {
  assert.equal(PLAY_ITEMS, BANK_05); assert.equal(bankCount, BANK_05.length);
  const p = {};
  for (let level = 1; level <= 4; level++) for (let i = 0; i < 30; i++) assert.equal(bankQuestion(p, level, i % 4 === 0).contentVersion, '0.5.0');
  for (const original of [BANK[0], BANK[4000], EXTRA_BANK[10]]) {
    const old = {...structuredClone(original), bankId: original.id, bankVersion: original.contentVersion || '0.3.0', attempts: [original.answer]};
    assert(validBankQuestion(old), original.id);
  }
});

test('C24: el informe docente nombra el error del primer intento', () => {
  const q = bankQuestion({}, 2);
  const wrong = q.options.find((n) => n !== q.answer);
  recordAttempt(q, wrong); recordAttempt(q, q.answer);
  assert(validBankQuestion(q));
  const errors = reasoningErrors([{questions: [q]}]);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].name, DIAGNOSIS_NAMES[q.diagnosis[String(wrong)]]);
  const other = q.diagnosis[String(wrong)] === 'calculo' ? 'dato' : 'calculo';
  const tampered = {...q, diagnosis: {...q.diagnosis, [String(wrong)]: other}};
  assert(!validBankQuestion(tampered), 'el diagnóstico publicado no se puede alterar');
});

test('C24: cada situación del banco 0.5.0 cabe en un informe válido (medidas grandes incluidas)', async () => {
  const {validateReport, SCHEMA} = await import('../web/core.js');
  for (let i = 0; i < BANK_05.length; i += 8) {
    const questions = BANK_05.slice(i, i + 8).map((item) => {
      const q = {...structuredClone(item), bankId: item.id, bankVersion: '0.5.0', attempts: [], hint: false, solutionShown: false, activeMs: 1000, done: false};
      recordAttempt(q, q.answer);
      return q;
    });
    validateReport({schema: SCHEMA, profile: 'p-banco', sessions: [{id: 'banco-' + i, profile: 'p-banco', trail: 'razonar', level: questions[0].level, version: '0.27.0', startedAt: new Date().toISOString(), completedAt: new Date().toISOString(), questions}]});
  }
});
