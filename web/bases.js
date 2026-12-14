// C26 · «Bases de primero»: estudio del número antes del cálculo.
// Contar colecciones, sucesión oral y escrita hasta 100, antes y después,
// comparar, formar números con grupos de diez y completar a una decena.
// Funciones puras; sin reloj, sin datos personales y sin acceso a red.
// La respuesta de cada reto se deduce de (kind, a, b): eso permite validar
// un informe sin guardar un banco de reactivos.
export const BASES_LIMITS = [10, 20, 50, 100];
export const BASES_KINDS = ['contar', 'sigue', 'antes', 'mayor', 'menor', 'formar', 'falta'];
export const BASES_KIND_NAMES = {
  contar: 'Contar colecciones',
  sigue: 'Qué número sigue',
  antes: 'Qué número va antes',
  mayor: 'Cuál es mayor',
  menor: 'Cuál es menor',
  formar: 'Formar con grupos de diez',
  falta: 'Completar la decena',
};
const int = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;

export function basesAnswer(kind, a, b) {
  if (kind === 'contar') return a;
  if (kind === 'sigue') return a + b;
  if (kind === 'antes') return a - b;
  if (kind === 'mayor') return Math.max(a, b);
  if (kind === 'menor') return Math.min(a, b);
  if (kind === 'formar') return 10 * a + b;
  if (kind === 'falta') return b - a;
  return NaN;
}

// Distractores con sentido didáctico: confundir antes y después, repetir el
// número mostrado, saltarse uno, invertir decenas y unidades, o dar un dato.
function distractors(kind, a, b, answer) {
  if (kind === 'contar') return [a - 1, a + 1, a + 2, a - 2, a + 10, a - 10];
  if (kind === 'sigue') return [a - b, a, a + b + 1, a + 2 * b, a + 10, a + b - 1];
  if (kind === 'antes') return [a + b, a, a - b - 1, a - 2 * b, a - 10, a - b + 1];
  if (kind === 'formar') return [10 * b + a, a + b, answer + 1, answer - 1, answer + 10, answer - 10];
  if (kind === 'falta') return [a, answer + 1, answer - 1, b, answer + 2, a + b];
  return [];
}

function shuffle(values, rng) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

function optionsFor(kind, a, b, answer, limit, rng) {
  if (kind === 'mayor' || kind === 'menor') {
    // Las opciones son los números que se comparan: el resto queda del lado
    // que no cambia la respuesta (menores si se busca el mayor, y viceversa).
    const picked = new Set([a, b]);
    const lo = kind === 'mayor' ? Math.max(1, answer - 30) : answer + 1, hi = kind === 'mayor' ? answer - 1 : Math.min(limit, answer + 30);
    const pool = shuffle(Array.from({length: Math.max(0, hi - lo + 1)}, (_, i) => lo + i).filter((n) => !picked.has(n)), rng);
    for (const n of pool) { if (picked.size === 4) break; picked.add(n); }
    return shuffle([...picked], rng);
  }
  const wrong = [...new Set(distractors(kind, a, b, answer).filter((n) => int(n, 0, limit + 10) && n !== answer))];
  const options = new Set([answer, ...wrong.slice(0, 3)]);
  for (let d = 1; options.size < 4; d++) { options.add(answer + d); if (options.size < 4 && answer - d >= 0) options.add(answer - d); }
  return shuffle([...options], rng);
}

// Qué se practica en cada nivel. Cada fila: [tipo, peso, generador de (a, b)].
function menu(level, r) {
  const even = (lo, hi) => 2 * r(Math.ceil(lo / 2), Math.floor(hi / 2));
  const pair = (lo, hi) => { const a = r(lo, hi); let b = r(lo, hi); while (b === a) b = r(lo, hi); return [a, b]; };
  const swapped = () => { const [x, y] = pair(1, 9); return [10 * x + y, 10 * y + x]; };
  if (level === 1) return [
    ['contar', 3, () => [r(1, 10), 0]],
    ['sigue', 2, () => [r(1, 9), 1]],
    ['antes', 2, () => [r(2, 10), 1]],
    ['mayor', 1, () => pair(1, 10)],
    ['menor', 1, () => pair(1, 10)],
    ['falta', 2, () => (r(0, 1) ? [r(1, 4), 5] : [r(5, 9), 10])],
  ];
  if (level === 2) return [
    ['contar', 2, () => [r(8, 20), 0]],
    ['sigue', 2, () => [r(9, 19), 1]],
    ['sigue', 1, () => [even(4, 18), 2]],
    ['antes', 2, () => [r(11, 20), 1]],
    ['mayor', 1, () => { const [a, b] = pair(6, 20); return [a, b]; }],
    ['menor', 1, () => pair(6, 20)],
    ['formar', 2, () => [1, r(1, 9)]],
    ['falta', 2, () => [r(1, 9), 10]],
  ];
  if (level === 3) return [
    ['sigue', 2, () => [r(0, 2) ? r(19, 49) : 10 * r(2, 4) + 9, 1]],
    ['antes', 2, () => [r(0, 2) ? r(21, 50) : 10 * r(2, 5), 1]],
    ['sigue', 1, () => [10 * r(2, 4), 10]],
    ['sigue', 1, () => [5 * r(2, 9), 5]],
    ['sigue', 1, () => [even(6, 28), 2]],
    ['mayor', 1, () => pair(11, 50)],
    ['menor', 1, () => pair(11, 50)],
    ['formar', 3, () => { const a = r(2, 5); return [a, a === 5 ? 0 : r(0, 9)]; }],
    ['falta', 2, () => (r(0, 1) ? [r(11, 19), 20] : [r(1, 9), 10])],
  ];
  return [
    ['sigue', 2, () => [r(0, 2) ? r(49, 99) : 10 * r(5, 9) + 9, 1]],
    ['antes', 2, () => [r(0, 2) ? r(51, 100) : 10 * r(5, 10), 1]],
    ['sigue', 1, () => [r(0, 1) ? 10 * r(3, 9) : r(31, 89), 10]],
    ['antes', 1, () => [r(0, 1) ? 10 * r(2, 9) : r(21, 89), 10]],
    ['sigue', 1, () => [5 * r(10, 19), 5]],
    ['sigue', 1, () => [even(30, 98), 2]],
    ['mayor', 2, () => (r(0, 1) ? swapped() : pair(40, 100))],
    ['menor', 2, () => (r(0, 1) ? swapped() : pair(40, 100))],
    ['formar', 3, () => [r(5, 9), r(0, 9)]],
    ['falta', 2, () => { const a = 10 * r(2, 9) + r(1, 9); return [a, 10 * (Math.floor(a / 10) + 1)]; }],
  ];
}

export function makeBasesQuestion(level, rng = Math.random, avoid = null) {
  const lv = int(level, 1, 4) ? level : 1, limit = BASES_LIMITS[lv - 1];
  const r = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  let rows = menu(lv, r);
  // Sin dos retos seguidos del mismo tipo: la variedad sostiene la atención.
  if (avoid && rows.some(([kind]) => kind !== avoid)) rows = rows.filter(([kind]) => kind !== avoid);
  let pick = rng() * rows.reduce((sum, [, weight]) => sum + weight, 0), row = rows.at(-1);
  for (const candidate of rows) { pick -= candidate[1]; if (pick < 0) { row = candidate; break; } }
  const [kind, , make] = row;
  // Al comparar hacen falta cuatro números distintos del lado correcto: se repite el sorteo si no caben.
  let a, b, answer, options;
  for (let tries = 0; tries < 60; tries++) {
    [a, b] = make(); answer = basesAnswer(kind, a, b); options = optionsFor(kind, a, b, answer, limit, rng);
    if (options.length === 4) break;
  }
  return {a, b, answer, level: lv, kind, options, attempts: [], hint: false, solutionShown: false, activeMs: 0, timingProtocol: 1, timingInterrupted: false};
}

// C27 · Un reto de un tipo concreto, para formas con composición fija (el «Reto de la semana»).
// `accept(a, b, answer)` permite exigir, por ejemplo, que cruce una decena. Devuelve null si no hay
// ese tipo en el nivel o si la condición no se cumple tras muchos intentos.
export function makeBasesOfKind(level, kind, rng = Math.random, accept = () => true) {
  const lv = int(level, 1, 4) ? level : 1, limit = BASES_LIMITS[lv - 1];
  const r = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const rows = menu(lv, r).filter(([k]) => k === kind);
  for (let tries = 0; rows.length && tries < 400; tries++) {
    const [a, b] = rows[Math.floor(rng() * rows.length)][2](), answer = basesAnswer(kind, a, b);
    if (!accept(a, b, answer)) continue;
    const options = optionsFor(kind, a, b, answer, limit, rng);
    if (options.length !== 4) continue;
    return {a, b, answer, level: lv, kind, options};
  }
  return null;
}

export function validBasesQuestion(q) {
  if (!q || !BASES_KINDS.includes(q.kind) || !int(q.level, 1, 4) || !int(q.a, 0, 100) || !int(q.b, 0, 100)) return false;
  const limit = BASES_LIMITS[q.level - 1], answer = basesAnswer(q.kind, q.a, q.b);
  if (q.answer !== answer || !int(answer, 0, limit)) return false;
  if (q.kind === 'contar' && (q.b !== 0 || q.a < 1)) return false;
  if ((q.kind === 'sigue' || q.kind === 'antes') && ![1, 2, 5, 10].includes(q.b)) return false;
  if (q.kind === 'formar' && q.b > 9) return false;
  if (q.kind === 'falta' && (q.b % 5 !== 0 || q.a >= q.b || q.b - q.a > 9)) return false;
  const o = q.options;
  if (!Array.isArray(o) || o.length !== 4 || new Set(o).size !== 4 || !o.includes(answer) || !o.every((n) => int(n, 0, limit + 10))) return false;
  if (q.kind === 'mayor' || q.kind === 'menor') {
    if (q.a === q.b || !o.includes(q.a) || !o.includes(q.b)) return false;
    if (!o.every((n) => (q.kind === 'mayor' ? n <= answer : n >= answer))) return false;
  }
  return true;
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Números que se muestran en la tira de la sucesión; null marca el hueco.
export function basesStrip(q) {
  const {a, b, kind} = q;
  if (kind === 'sigue') return [a - 2 * b, a - b, a].filter((n) => n >= b).concat(null);
  if (kind === 'antes') return [null, a, a + b, a + 2 * b].filter((n) => n === null || n <= BASES_LIMITS[q.level - 1]);
  return [];
}

export function basesPrompt(q) {
  const {a, b, kind} = q;
  if (kind === 'contar') return '¿Cuántas semillas hay?';
  if (kind === 'sigue') return b === 1 ? '¿Qué número sigue?' : `Van de ${b} en ${b}. ¿Qué número sigue?`;
  if (kind === 'antes') return b === 1 ? '¿Qué número va antes?' : `Van de ${b} en ${b}. ¿Qué número va antes?`;
  if (kind === 'mayor') return '¿Cuál es el número más grande?';
  if (kind === 'menor') return '¿Cuál es el número más pequeño?';
  if (kind === 'formar') return '¿Qué número se forma?';
  return `¿Cuántas faltan para llegar a ${b}?`;
}

// Texto para escuchar: quien todavía no lee puede resolver el reto.
export function basesSpeech(q) {
  const {a, b, kind} = q, read = (list) => list.join(', ');
  if (kind === 'contar') return a ? `Cuenta cada semilla que escuches. ${Array(a).fill('semilla').join('. ')}. ¿Cuántas hay?` : 'La bandeja está vacía. ¿Cuántas semillas hay?';
  if (kind === 'sigue') return `${read(basesStrip(q).filter((n) => n !== null))}. ${basesPrompt(q)}`;
  if (kind === 'antes') return `${basesPrompt(q)} Después van: ${read(basesStrip(q).filter((n) => n !== null))}.`;
  // Se leen en el orden en que se ven: ordenarlas delataría la respuesta (siempre la primera o la última).
  if (kind === 'mayor' || kind === 'menor') return `${basesPrompt(q)} Los números son: ${read(q.options)}.`;
  if (kind === 'formar') return `Hay ${plural(a, 'grupo de diez', 'grupos de diez')} y ${plural(b, 'semilla suelta', 'semillas sueltas')}. ¿Qué número se forma?`;
  return `Hay ${plural(a, 'semilla', 'semillas')}. ${basesPrompt(q)}`;
}

export function basesHint(q) {
  const {a, b, kind} = q;
  if (kind === 'contar') return a > 10 ? 'Cada grupo completo tiene 10. Cuenta primero los grupos completos y sigue con las semillas sueltas.' : 'Señala cada semilla una sola vez mientras cuentas. Cada fila completa tiene 5.';
  if (kind === 'sigue') return b === 1 ? `Cuenta en voz alta hasta ${a}. ¿Qué número dices después?` : `Cada paso avanza ${b}. Empieza en ${a} y avanza ${b} más.`;
  if (kind === 'antes') return b === 1 ? `Cuenta hacia atrás: ${a + 1}, ${a}… ¿Cuál sigue al regresar?` : `Cada paso regresa ${b}. Empieza en ${a} y regresa ${b}.`;
  if (kind === 'mayor') return Math.max(a, b) > 20 ? 'Compara primero los grupos de diez. Si hay el mismo número de grupos, compara las semillas sueltas.' : 'El más grande es el que dices después cuando cuentas.';
  if (kind === 'menor') return Math.min(a, b) > 20 ? 'Compara primero los grupos de diez. Si hay el mismo número de grupos, compara las semillas sueltas.' : 'El más pequeño es el que dices primero cuando cuentas.';
  if (kind === 'formar') return 'Cuenta las barras de diez en diez: 10, 20, 30… Después sigue con las semillas sueltas, de una en una.';
  return 'Cuenta las casillas vacías: son las que faltan.';
}

export function basesExplanation(q) {
  const {a, b, kind, answer} = q;
  if (kind === 'contar') return a > 10 ? `Hay ${plural(Math.floor(a / 10), 'grupo de diez', 'grupos de diez')}${a % 10 ? ` y ${plural(a % 10, 'suelta', 'sueltas')}` : ''}: son ${a}.` : `Al contar de una en una llegas a ${a}.`;
  if (kind === 'sigue') return b === 1 ? `Después de ${a} sigue ${answer}.` : `De ${b} en ${b}: después de ${a} sigue ${answer}.`;
  if (kind === 'antes') return b === 1 ? `Antes de ${a} va ${answer}.` : `De ${b} en ${b}: antes de ${a} va ${answer}.`;
  if (kind === 'mayor') return `${answer} es más grande que ${Math.min(a, b)}: al contar, se dice después.`;
  if (kind === 'menor') return `${answer} es más pequeño que ${Math.max(a, b)}: al contar, se dice antes.`;
  if (kind === 'formar') return `${plural(a, 'grupo de diez', 'grupos de diez')} ${a === 1 ? 'es' : 'son'} ${10 * a}${b ? `. Con ${plural(b, 'suelta', 'sueltas')} se forma ${answer}` : ''}.`;
  return `${a} y ${answer} forman ${b}.`;
}

// Enunciado breve para revisiones e informes (sin dibujo).
export function basesLabel(q) {
  const {a, b, kind} = q;
  if (kind === 'contar') return `Contar ${a}`;
  if (kind === 'sigue') return b === 1 ? `Después de ${a}` : `De ${b} en ${b}, después de ${a}`;
  if (kind === 'antes') return b === 1 ? `Antes de ${a}` : `De ${b} en ${b}, antes de ${a}`;
  if (kind === 'mayor') return `Mayor entre ${a} y ${b}`;
  if (kind === 'menor') return `Menor entre ${a} y ${b}`;
  if (kind === 'formar') return `${plural(a, 'grupo de diez', 'grupos de diez')} y ${plural(b, 'semilla suelta', 'semillas sueltas')}`;
  return `De ${a} a ${b}`;
}

const dots = (filled, empty = 0) => `${'<i></i>'.repeat(filled)}${'<i class="hole"></i>'.repeat(empty)}`;
function frames(filled, total) {
  // Grupos de diez en dos filas de cinco: la estructura ayuda a contar sin perderse.
  let html = '';
  for (let start = 0; start < total; start += 10) {
    const size = Math.min(10, total - start), on = Math.max(0, Math.min(size, filled - start));
    html += `<span class="seed-frame">${dots(on, size - on)}</span>`;
  }
  return html;
}

// Dibujo del reto. Sólo usa números ya validados: no interpola texto ajeno.
export function basesStageHTML(q) {
  return validBasesQuestion(q) ? basesDrawingHTML(q) : '';
}

// C27 · El mismo dibujo para los retos que se responden escribiendo y no traen opciones (el «Reto de la
// semana»). Valida sólo lo que el dibujo usa: tipo, nivel y números enteros coherentes con la respuesta.
export function basesDrawingHTML(q) {
  const {a, b, kind} = q || {};
  if (!BASES_KINDS.includes(kind) || !int(q.level, 1, 4) || !int(a, 0, 100) || !int(b, 0, 100) || q.answer !== basesAnswer(kind, a, b)) return '';
  if (kind === 'falta' && (b % 5 !== 0 || a >= b || b - a > 9)) return '';
  if (kind === 'formar' && b > 9) return '';
  if (kind === 'contar') return `<div class="bases-stage seeds" role="img" aria-label="${basesSpeech(q)}">${frames(a, a)}</div>`;
  if (kind === 'falta') {
    // Las decenas completas se muestran como barras; sólo la última decena queda en casillas.
    const tens = Math.floor(a / 10), ones = a % 10;
    return `<div class="bases-stage seeds framed${tens ? ' tens' : ''}" role="img" aria-label="Hay ${plural(a, 'semilla', 'semillas')}; faltan casillas por llenar para llegar a ${b}">${'<span class="ten-bar"></span>'.repeat(tens)}<span class="seed-frame">${dots(ones, b - a)}</span></div>`;
  }
  if (kind === 'formar') return `<div class="bases-stage tens" role="img" aria-label="${plural(a, 'barra de diez', 'barras de diez')} y ${plural(b, 'semilla suelta', 'semillas sueltas')}">${'<span class="ten-bar"></span>'.repeat(a)}${b ? `<span class="seed-loose">${dots(b)}</span>` : ''}</div>`;
  if (kind === 'sigue' || kind === 'antes') return `<div class="bases-stage strip" role="img" aria-label="${basesStrip(q).map(n => n === null ? 'espacio vacío' : n).join(', ')}">${basesStrip(q).map((n) => (n === null ? '<b class="gap">?</b>' : `<b>${n}</b>`)).join('')}</div>`;
  // Pictograma para quien aún no lee: se busca el grande o el pequeño.
  return `<div class="bases-stage compare ${kind}" aria-hidden="true"><i class="small"></i><i class="big"></i></div>`;
}

// Apoyo que no revela la respuesta: el mismo dibujo y una idea para avanzar.
export function basesSupportHTML(q) {
  if (!validBasesQuestion(q)) return '';
  return `<aside class="hint-box math-support bases-support"><h3>${basesLabel(q)}</h3><p>${basesHint(q)}</p></aside>`;
}
