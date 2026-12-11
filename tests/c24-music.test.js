import test from 'node:test';
import assert from 'node:assert/strict';
import {TEMPO, FORM, KEY_SCALE, melodyFor, barEvents, StudyMusic} from '../web/music.js';

const pc = (m) => ((m % 12) + 12) % 12;

test('C24 música: pulso moderado, tonalidad mayor y forma de 16 compases', () => {
  assert(TEMPO >= 80 && TEMPO <= 100, 'acompaña sin apurar');
  assert.equal(FORM.length, 16);
  for (let cycle = 0; cycle < 20; cycle++) for (let bar = 0; bar < 16; bar++) {
    const line = melodyFor(cycle, bar);
    assert.equal(line.length, 8);
    for (const m of line) if (m >= 0) { assert(KEY_SCALE.includes(pc(m)), `nota fuera de re mayor: ${m}`); assert(m >= 62 && m <= 84); }
    for (const [kind, midi, start, length, velocity] of barEvents(cycle, bar)) {
      assert(['bass', 'pluck', 'pad', 'lead', 'shaker'].includes(kind));
      assert(Number.isFinite(midi) && start >= 0 && start < 8 && length >= 1 && start + length <= 8 && velocity > 0 && velocity <= 1);
    }
  }
});

test('C24 música: el tema se repite y la parte B varía, con notas del acorde en los tiempos fuertes', () => {
  assert.deepEqual(melodyFor(0, 2), melodyFor(5, 2), 'el tema es reconocible');
  const b = (cycle) => JSON.stringify([8, 9, 10, 11, 12, 13, 14].map((bar) => melodyFor(cycle, bar)));
  assert.notEqual(b(1), b(2), 'la parte B cambia entre vueltas');
  assert.equal(b(3), b(3), 'y es determinista');
  const chords = {G: [7, 11, 2], A: [9, 1, 4], 'F#m': [6, 9, 1], Bm: [11, 2, 6], Em: [4, 7, 11], D: [2, 6, 9]};
  for (let cycle = 0; cycle < 10; cycle++) for (let bar = 8; bar < 15; bar++) {
    const line = melodyFor(cycle, bar);
    for (const step of [0, 4]) if (line[step] >= 0) assert(chords[FORM[bar]].includes(pc(line[step])), `compás ${bar}`);
  }
});

test('C24 música: baja de volumen mientras habla la voz y se detiene limpiamente', () => {
  const nodes = [];
  const param = () => ({value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(v) { this.target = v; }, cancelScheduledValues() {}});
  const node = () => { const n = {gain: param(), frequency: param(), connect() {}, disconnect() { n.off = true; }, start() {}, stop() {}, addEventListener() {}}; nodes.push(n); return n; };
  const ctx = {currentTime: 0, sampleRate: 8000, destination: node(), createGain: node, createOscillator: node, createBiquadFilter: node, createBufferSource: node,
    createBuffer: (c, length, rate) => ({sampleRate: rate, getChannelData: () => new Float32Array(length)})};
  const music = new StudyMusic(ctx, ctx.destination, {volume: 1, seed: 7});
  globalThis.speechSynthesis = {speaking: false};
  music.start();
  const normal = music.target();
  globalThis.speechSynthesis.speaking = true;
  assert(music.target() < normal / 3, 'la voz tiene prioridad');
  globalThis.speechSynthesis.speaking = false;
  assert(nodes.length > 10, 'programa notas por adelantado');
  music.stop();
  assert.equal(music.timer, null);
  delete globalThis.speechSynthesis;
});
