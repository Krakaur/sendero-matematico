// C26 · «Bases de primero»: generador, validación y textos del estudio del número.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BASES_KINDS, BASES_LIMITS, basesAnswer, makeBasesQuestion, validBasesQuestion, basesStrip, basesPrompt, basesSpeech, basesHint, basesExplanation, basesLabel, basesStageHTML, basesSupportHTML} from '../web/bases.js';
import {TRAILS, VERSION, makeQuestion, newSession, recordAttempt, validateReport, operandLimit, SCHEMA} from '../web/core.js';
import {practiceQuestion, rememberPractice} from '../web/practice.js';
import {ARCADE_TRAILS} from '../web/arcade.js';

const seeded = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);

test('Cada nivel genera retos válidos, dentro de su rango y sin repetir el tipo anterior', () => {
  const rng = seeded(11);
  for (let level = 1; level <= 4; level++) {
    const kinds = new Set(); let previous = null;
    for (let i = 0; i < 4000; i++) {
      const q = makeBasesQuestion(level, rng, previous);
      assert(validBasesQuestion(q), JSON.stringify(q));
      assert.notEqual(q.kind, previous);
      assert.equal(q.answer, basesAnswer(q.kind, q.a, q.b));
      assert(q.answer >= 0 && q.answer <= BASES_LIMITS[level - 1], JSON.stringify(q));
      assert.equal(new Set(q.options).size, 4);
      assert(q.options.includes(q.answer));
      kinds.add(q.kind); previous = q.kind;
    }
    // Primer nivel: hasta 10 y sin grupos de diez; los demás ya forman números.
    assert.equal(kinds.has('formar'), level > 1);
    assert.equal(kinds.has('contar'), level < 3);
    for (const kind of ['sigue', 'antes', 'mayor', 'menor', 'falta']) assert(kinds.has(kind), `${kind} en nivel ${level}`);
  }
});

test('El nivel 1 se queda en números hasta 10 y el 4 llega a 100', () => {
  const rng = seeded(5); let top = 0;
  for (let i = 0; i < 3000; i++) { const q = makeBasesQuestion(1, rng); assert(Math.max(q.a, q.answer) <= 10, JSON.stringify(q)); }
  for (let i = 0; i < 3000; i++) top = Math.max(top, makeBasesQuestion(4, rng).answer);
  assert.equal(top, 100);
});

test('Al comparar, la respuesta no se puede deducir de la posición y las demás opciones no la cambian', () => {
  const rng = seeded(23), positions = new Set(), heard = new Set();
  for (let i = 0; i < 2000; i++) {
    const q = makeBasesQuestion(1 + (i % 4), rng);
    if (q.kind !== 'mayor' && q.kind !== 'menor') continue;
    positions.add(q.options.indexOf(q.answer));
    assert(q.options.includes(q.a) && q.options.includes(q.b));
    assert.equal(q.answer, q.kind === 'mayor' ? Math.max(...q.options) : Math.min(...q.options));
    // El audio lee las opciones en el mismo orden en que se ven: ni la primera ni la última delatan la respuesta.
    assert(basesSpeech(q).endsWith(`Los números son: ${q.options.join(', ')}.`), basesSpeech(q));
    heard.add(q.options.indexOf(q.answer));
  }
  assert.equal(positions.size, 4);
  assert.equal(heard.size, 4);
});

test('La validación rechaza retos alterados', () => {
  const q = makeBasesQuestion(2, seeded(3));
  assert(validBasesQuestion(q));
  assert(!validBasesQuestion({...q, answer: q.answer + 1}));
  assert(!validBasesQuestion({...q, kind: 'otro'}));
  assert(!validBasesQuestion({...q, level: 5}));
  assert(!validBasesQuestion({...q, options: q.options.slice(0, 3)}));
  assert(!validBasesQuestion({...q, options: [q.answer, q.answer, 1, 2]}));
  assert(!validBasesQuestion({...q, a: 1.5}));
  assert(!validBasesQuestion({a: 70, b: 1, answer: 71, level: 1, kind: 'sigue', options: [71, 70, 69, 72]}));
  assert(!validBasesQuestion({a: 4, b: 3, answer: 7, level: 1, kind: 'sigue', options: [7, 4, 1, 8]}));
  assert(!validBasesQuestion({a: 3, b: 8, answer: 8, level: 1, kind: 'mayor', options: [8, 3, 9, 2]}));
  assert(!validBasesQuestion(null));
});

test('Los textos son breves, completos y no revelan la respuesta en la pista', () => {
  const rng = seeded(41);
  for (let i = 0; i < 4000; i++) {
    const q = makeBasesQuestion(1 + (i % 4), rng);
    for (const text of [basesPrompt(q), basesSpeech(q), basesHint(q), basesExplanation(q), basesLabel(q)]) {
      assert(text && !/undefined|NaN|null|[<>&]/.test(text), `${text} ${JSON.stringify(q)}`);
    }
    assert(basesPrompt(q).length <= 48, basesPrompt(q));
    assert(basesExplanation(q).includes(String(q.answer)));
    const stage = basesStageHTML(q);
    assert(stage.startsWith('<div class="bases-stage'), stage.slice(0, 40));
    if (q.kind === 'contar') { assert.equal(stage.split('<i></i>').length - 1, q.a); assert(!stage.includes(`${q.a} `), 'el dibujo para contar no anuncia la cantidad'); }
    if (q.kind === 'falta') { assert.equal(stage.split('<i></i>').length - 1, q.a % 10); assert.equal(stage.split('ten-bar').length - 1, Math.floor(q.a / 10)); assert.equal(stage.split('<i class="hole"></i>').length - 1, q.answer); }
    if (q.kind === 'formar') assert.equal(stage.split('ten-bar').length - 1, q.a);
    if (q.kind === 'sigue' || q.kind === 'antes') { assert(!basesStrip(q).includes(q.answer)); assert.equal(basesStrip(q).filter((n) => n === null).length, 1); }
    assert(basesSupportHTML(q).includes(basesHint(q)));
  }
  assert.equal(basesStageHTML({kind: 'contar', a: 3, b: 0, answer: 4, level: 1, options: [1, 2, 3, 4]}), '');
});

test('El camino aparece primero, no menciona el grado y queda fuera de carreras y salas', () => {
  assert.equal(Object.keys(TRAILS)[0], 'bases');
  assert(!/primer|grado|1\.º/i.test(`${TRAILS.bases.name} ${TRAILS.bases.short} ${TRAILS.bases.description}`));
  assert(!ARCADE_TRAILS.includes('bases'));
  assert.equal(operandLimit('bases'), 100);
  assert.equal(makeQuestion('bases', 3, seeded(2)).level, 3);
});

test('Una sesión de bases se juega, se valida y no entra a la memoria de hechos', () => {
  const profile = {practiceMemory: {}};
  const s = newSession('bases', 1, 'p1');
  assert.equal(s.questions.length, 8);
  let previous = null;
  for (let i = 0; i < 8; i++) {
    const q = s.questions[i] = practiceQuestion(profile, 'bases', 1, seeded(i + 1), previous);
    if (previous) assert.notEqual(q.kind, previous.kind);
    const wrong = q.options.find((n) => n !== q.answer);
    if (i === 0) recordAttempt(q, wrong);
    recordAttempt(q, q.answer);
    assert(q.done);
    rememberPractice(profile, 'bases', q);
    previous = q;
  }
  assert.deepEqual(profile.practiceMemory, {});
  s.completedAt = new Date().toISOString(); s.index = 7;
  const data = {schema: SCHEMA, profile: 'p1', sessions: [s]};
  validateReport(structuredClone(data));
  for (const forge of [(q) => (q.answer += 1), (q) => (q.kind = q.kind === 'falta' ? 'formar' : 'falta'), (q) => (q.options = [q.answer, 101, 102, 103].map((n, i) => (i ? n + 20 : n))), (q) => delete q.kind]) {
    const forged = structuredClone(data); forge(forged.sessions[0].questions[2]);
    assert.throws(() => validateReport(forged));
  }
});

test('La versión, la caché y la lista sin conexión incluyen el módulo nuevo', async () => {
  const sw = await readFile(new URL('../web/sw.js', import.meta.url), 'utf8');
  const app = await readFile(new URL('../web/app.js', import.meta.url), 'utf8');
  // Desde la 0.29 (C26); las versiones posteriores conservan el módulo.
  assert(Number(VERSION.split('.')[1]) >= 29, VERSION);
  assert(sw.includes(`const VERSION = "${VERSION}"`));
  assert(sw.includes('"./bases.js"'));
  const cache = sw.match(/sendero-\$\{VERSION\}-([a-z0-9-]+)/)[1];
  assert(app.includes(`sendero-\${VERSION}-${cache}`));
});

test('Un respaldo conserva una partida de bases en pausa y rechaza una alterada', async () => {
  const {encryptBackup, decryptBackup} = await import('../web/backup.js');
  const profile = {id: 'test-bases', name: 'Colibri', role: 'student'};
  const current = newSession('bases', 4, profile.id);
  recordAttempt(current.questions[0], current.questions[0].answer);
  const state = {profile: profile.id, sessions: [], teacher: [], adaptive: {bases: {level: 4}}, current};
  const snapshot = await decryptBackup(await encryptBackup(profile, state, 'respaldo-seguro'), 'respaldo-seguro');
  assert.equal(snapshot.state.current.trail, 'bases');
  assert.equal(snapshot.state.current.questions[0].kind, current.questions[0].kind);
  const forged = structuredClone(state); forged.current.questions[1].answer += 1; forged.current.questions[1].options = [forged.current.questions[1].answer, 0, 1, 2].map((n, i) => (i ? n + 200 : n));
  await assert.rejects(async () => decryptBackup(await encryptBackup(profile, forged, 'respaldo-seguro'), 'respaldo-seguro'));
});

test('Las hojas para imprimir son reproducibles, sin repetidos y con clave', async () => {
  const {sheetQuestions, sheetHTML, paperPrompt, SHEET_ITEMS} = await import('../web/hojas.js');
  for (let level = 1; level <= 4; level++) for (let folio = 1; folio <= 25; folio++) {
    const a = sheetQuestions(level, folio), b = sheetQuestions(level, folio);
    assert.deepEqual(a, b);
    assert.equal(a.length, SHEET_ITEMS);
    assert.equal(new Set(a.map((q) => `${q.kind}:${q.a}:${q.b}`)).size, SHEET_ITEMS);
    assert(a.every((q) => validBasesQuestion(q) && q.level === level && paperPrompt(q).length <= 52));
  }
  assert.notDeepEqual(sheetQuestions(1, 1), sheetQuestions(1, 2));
  const html = sheetHTML(2, 7), questions = sheetQuestions(2, 7);
  assert.equal(html.split('<section class="sheet').length - 1, 2);
  assert(html.includes('CC BY-SA 4.0') && html.includes('N2-0007') && html.includes('Clave de respuestas'));
  for (const q of questions) assert(html.includes(`<strong>${q.answer}</strong>`));
  // La hoja de trabajo no contiene la clave.
  assert(!sheetHTML(2, 7, false).includes('Clave'));
  const sw = await readFile(new URL('../web/sw.js', import.meta.url), 'utf8');
  for (const file of ['./hojas.html', './hojas.js', './hojas.css']) assert(sw.includes(`"${file}"`), file);
  const page = await readFile(new URL('../web/hojas.html', import.meta.url), 'utf8');
  assert(page.includes("script-src 'self'") && !/https?:\/\//.test(page));
});
