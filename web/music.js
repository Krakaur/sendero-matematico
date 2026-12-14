// C24 · Música para pensar. Composición original, sintetizada en el propio juego:
// sin archivos de audio, sin descargas y sin licencias de terceros. Funciona sin conexión.
//
// Criterio: un pulso moderado (92 por minuto) que acompaña sin apurar, tonalidad mayor
// luminosa (re mayor), un tema breve que se reconoce y variaciones que evitan la monotonía.
// Sin letra. La voz de 🔊 tiene prioridad: mientras habla, la música baja.

export const TEMPO = 92;
export const STEPS_PER_BAR = 8; // corcheas
export const KEY_SCALE = [2, 4, 6, 7, 9, 11, 1]; // re mayor: D E F# G A B C# (clases de altura)
const CHORDS = {
  D: [62, 66, 69], Bm: [59, 62, 66], G: [55, 59, 62], A: [57, 61, 64], 'F#m': [54, 57, 61], Em: [52, 55, 59],
};
// Forma de 16 compases: A (tema dos veces) y B (desarrollo que regresa a re).
export const FORM = ['D', 'Bm', 'G', 'A', 'D', 'Bm', 'G', 'A', 'G', 'A', 'F#m', 'Bm', 'Em', 'A', 'D', 'D'];
// Tema original (corcheas; -1 = silencio).
const THEME = [
  [74, -1, 76, 78, -1, 76, 74, -1],
  [71, -1, -1, 74, -1, 71, 69, -1],
  [67, -1, 71, -1, 74, -1, 76, 74],
  [73, -1, -1, -1, 69, -1, -1, -1],
  [74, -1, 76, 78, -1, 81, 78, -1],
  [71, -1, -1, 74, -1, 76, 74, -1],
  [67, -1, 71, 74, -1, 79, 78, 76],
  [73, -1, -1, 76, -1, -1, -1, -1],
];
const RHYTHMS = [
  [1, 0, 1, 1, 0, 1, 0, 0],
  [1, 0, 0, 1, 0, 1, 1, 0],
  [1, 1, 0, 1, 0, 0, 1, 0],
  [1, 0, 1, 0, 1, 0, 1, 1],
];

function seeded(seed) {
  let n = seed >>> 0;
  return () => { n = (n + 0x6d2b79f5) >>> 0; let t = Math.imul(n ^ (n >>> 15), n | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const inKey = (midi) => KEY_SCALE.includes(((midi % 12) + 12) % 12);
const chordTones = (name) => CHORDS[name].flatMap((m) => [m + 12, m + 24]).filter((m) => m >= 66 && m <= 83);

// Melodía de la parte B: notas de la escala, con nota del acorde en los tiempos fuertes
// y movimiento por grados cercanos para que se pueda tararear.
export function melodyFor(cycle, bar) {
  if (bar < 8) return THEME[bar];
  const rng = seeded(0x51e7 + cycle * 977 + bar * 131);
  const chord = FORM[bar];
  const tones = chordTones(chord);
  const scale = [];
  for (let m = 66; m <= 83; m++) if (inKey(m)) scale.push(m);
  if (bar === 15) return [74, -1, -1, -1, -1, -1, -1, -1];
  const rhythm = RHYTHMS[Math.floor(rng() * RHYTHMS.length)];
  let current = tones[Math.floor(rng() * tones.length)];
  return rhythm.map((on, step) => {
    if (!on) return -1;
    if (step % 4 === 0) {
      current = tones.reduce((best, m) => (Math.abs(m - current) < Math.abs(best - current) ? m : best), tones[0]);
      return current;
    }
    const i = scale.indexOf(current) >= 0 ? scale.indexOf(current) : scale.findIndex((m) => m >= current);
    const move = [-2, -1, 1, 2][Math.floor(rng() * 4)];
    current = scale[Math.max(0, Math.min(scale.length - 1, i + move))];
    return current;
  });
}

// Eventos de un compás: [voz, midi, inicio en corcheas, duración en corcheas, intensidad].
export function barEvents(cycle, bar) {
  const chord = CHORDS[FORM[bar]];
  const root = chord[0] - 12;
  const events = [];
  // Bajo: fundamental, quinta y octava, sin golpes de batería.
  events.push(['bass', root, 0, 3, 0.9], ['bass', root + 7, 3, 1, 0.6], ['bass', root + 12, 4, 2, 0.7], ['bass', root + 7, 6, 2, 0.6]);
  // Arpegio de marimba: acorde quebrado en corcheas.
  const arp = [chord[0], chord[2], chord[1] + 12, chord[2], chord[0] + 12, chord[2], chord[1] + 12, chord[2]];
  arp.forEach((m, step) => events.push(['pluck', m, step, 1, step % 4 === 0 ? 0.8 : 0.55]));
  // Colchón suave del acorde.
  for (const m of chord) events.push(['pad', m, 0, 8, 0.5]);
  // Melodía.
  const line = melodyFor(cycle, bar);
  line.forEach((m, step) => {
    if (m < 0) return;
    let length = 1;
    while (step + length < 8 && line[step + length] < 0 && length < 3) length++;
    events.push(['lead', m, step, length, step % 4 === 0 ? 0.85 : 0.7]);
  });
  // Pulso de sonaja muy discreto a contratiempo, solo en la parte B.
  if (bar >= 8) for (const step of [1, 3, 5, 7]) events.push(['shaker', 0, step, 1, 0.5]);
  return events;
}

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
let noiseBuffer = null;

function voice(ctx, out, kind, midi, at, seconds, velocity) {
  if (kind === 'shaker') {
    if (!noiseBuffer || noiseBuffer.sampleRate !== ctx.sampleRate) {
      noiseBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.08), ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = noiseBuffer; filter.type = 'highpass'; filter.frequency.value = 6500;
    gain.gain.value = 0.018 * velocity;
    src.connect(filter); filter.connect(gain); gain.connect(out);
    src.start(at); src.onended = () => { src.disconnect(); filter.disconnect(); gain.disconnect(); };
    return;
  }
  const spec = {
    bass: {types: [['triangle', 1, 0.16]], attack: 0.01, release: 0.12, sustain: 0.7},
    pluck: {types: [['sine', 1, 0.05], ['sine', 4, 0.008]], attack: 0.004, release: 0.05, sustain: 0, decay: 0.35},
    pad: {types: [['sine', 1, 0.022], ['triangle', 2, 0.006]], attack: 0.5, release: 0.6, sustain: 1},
    lead: {types: [['triangle', 1, 0.07], ['sine', 2, 0.012]], attack: 0.012, release: 0.15, sustain: 0.65},
  }[kind];
  const env = ctx.createGain();
  env.connect(out);
  const peak = velocity;
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(peak, at + spec.attack);
  if (spec.decay) env.gain.exponentialRampToValueAtTime(0.001, at + spec.decay);
  else {
    env.gain.setTargetAtTime(peak * spec.sustain, at + spec.attack, 0.08);
    env.gain.setTargetAtTime(0.0001, at + seconds, spec.release / 3);
  }
  const end = at + (spec.decay || seconds + spec.release) + 0.05;
  const oscs = spec.types.map(([type, multiple, level]) => {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.value = hz(midi) * multiple; g.gain.value = level;
    osc.connect(g); g.connect(env); osc.start(at); osc.stop(end);
    osc.onended = () => { osc.disconnect(); g.disconnect(); };
    return osc;
  });
  oscs[0].addEventListener?.('ended', () => env.disconnect());
}

// Programa una corchea de la pieza (también sirve para escucharla sin conexión, renderizada).
export function playStep(ctx, out, cycleBase, step, at) {
  const bar = Math.floor(step / STEPS_PER_BAR) % FORM.length, pos = step % STEPS_PER_BAR;
  const cycle = cycleBase + Math.floor(step / (STEPS_PER_BAR * FORM.length));
  const eighth = 60 / TEMPO / 2;
  for (const [kind, midi, start, length, velocity] of barEvents(cycle, bar)) {
    if (start === pos) voice(ctx, out, kind, midi, at, length * eighth, velocity);
  }
}

export class StudyMusic {
  constructor(ctx, destination, {volume = 0.5, seed = Date.now()} = {}) {
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(destination);
    this.volume = volume;
    this.cycle = (seed >>> 0) % 97;
    this.timer = null;
  }
  start() {
    if (this.timer) return;
    const ctx = this.ctx;
    this.step = 0;
    this.next = ctx.currentTime + 0.15;
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setTargetAtTime(this.target(), ctx.currentTime, 0.6); // entrada suave
    this.timer = setInterval(() => this.tick(), 50);
    this.tick();
  }
  target() {
    const speaking = !!globalThis.speechSynthesis?.speaking;
    return Math.max(0, Math.min(1, this.volume)) * 2.45 * (speaking ? 0.12 : 1);
  }
  tick() {
    const ctx = this.ctx;
    this.master.gain.setTargetAtTime(this.target(), ctx.currentTime, 0.15);
    while (this.next < ctx.currentTime + 0.3) {
      playStep(ctx, this.master, this.cycle, this.step, this.next);
      this.next += 60 / TEMPO / 2;
      this.step++;
    }
  }
  setVolume(volume) { this.volume = volume; }
  stop() {
    clearInterval(this.timer);
    this.timer = null;
    const ctx = this.ctx, master = this.master;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
    setTimeout(() => master.disconnect(), 1500);
  }
}
