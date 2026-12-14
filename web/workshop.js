import {validEnrollment} from './enrollment.js';
// Mathematical projects: construction, justification and a fresh check after support.
// No speed score. The evidence belongs to this activity, not general mathematical ability.
export const WORKSHOP_VERSION = 1;
export function mergeWorkshopReports(existing = [], incoming = []) {
  const canonical = (x) =>
    Array.isArray(x)
      ? x.map(canonical)
      : x && typeof x === "object"
        ? Object.fromEntries(
            Object.keys(x)
              .sort()
              .map((k) => [k, canonical(x[k])]),
          )
        : x;
  const groups = new Map();
  let count = 0;
  if (!Array.isArray(existing) || !Array.isArray(incoming))
    throw Error("Informes de proyectos no válidos.");
  for (const group of [...existing, ...incoming]) {
    if (
      typeof group.profile !== "string" ||
      !/^[a-zA-Z0-9-]{1,60}$/.test(group.profile) ||
      !Array.isArray(group.projects) ||
      group.projects.some((s) => !s.completedAt || !validWorkshop(s))
    )
      throw Error("Informe de proyectos no válido.");
    if (!groups.has(group.profile)) groups.set(group.profile, new Map());
    const records = groups.get(group.profile);
    for (const p of group.projects) {
      const old = records.get(p.id);
      if (
        old &&
        JSON.stringify(canonical(old)) !== JSON.stringify(canonical(p))
      )
        throw Error(
          "Un proyecto recibido tiene cambios incompatibles. Se conserva el registro anterior.",
        );
      if (!old) {
        if (++count > 5000)
          throw Error("Demasiados proyectos para este perfil docente.");
        records.set(p.id, structuredClone(p));
      }
    }
  }
  return [...groups].map(([profile, records]) => ({
    profile,
    projects: [...records.values()],
  }));
}
export const PROJECTS = {
  balance: {
    name: "El puente en equilibrio",
    short: "Equilibrio",
    icon: "⚖",
    skill: "Encontrar una cantidad desconocida",
  },
  sharing: {
    name: "La cosecha compartida",
    short: "Reparto",
    icon: "◉",
    skill: "Conservar el total y repartir por igual",
  },
  array: {
    name: "El vivero de Luma",
    short: "Grupos",
    icon: "✿",
    skill: "Construir filas y columnas",
  },
  fraction: {
    name: "El picnic de las partes",
    short: "Fracciones",
    icon: "◒",
    skill: "Representar partes iguales de un entero",
  },
  measure: {
    name: "El jardín y su cerca",
    short: "Medición",
    icon: "▧",
    skill: "Distinguir superficie y contorno",
  },
  data: {
    name: "El observatorio del bosque",
    short: "Datos",
    icon: "▥",
    skill: "Seleccionar datos y comparar cantidades",
  },
  pattern: {
    name: "Las luces del sendero",
    short: "Patrones",
    icon: "✦",
    skill: "Identificar y continuar una regularidad",
  },
  route: {
    name: "La expedición del río",
    short: "Planificación",
    icon: "⌁",
    skill: "Combinar decisiones bajo una condición",
  },
};
export const PROJECT_ORDER = Object.keys(PROJECTS);
const FIRST_PROJECTS = {
  nestCollection: { name: "Huevos para el nido", short: "Colección", skill: "Poner un huevo por cada gallina" },
  repairSharing: { name: "Las cestas de la huerta", short: "Corregir el reparto", skill: "Mover semillas para que las dos cestas queden parejas" },
  otherPartition: { name: "Dos maneras de guardar semillas", short: "Otra partición", skill: "Construir otro reparto con el mismo total" },
};
export const FREE_PROJECTS = { ...PROJECTS, ...FIRST_PROJECTS };
export function randomSource(seed) {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}
const clone = (x) => structuredClone(x);
function shuffled(a, rng) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// C24: contenido 2 de los talleres libres. El contenido 1 queda congelado para validar
// sesiones anteriores; las tareas asignadas usan su propio módulo (assigned-workshop.js).
export const WORKSHOP_CONTENT_VERSION = 2;
export function mission(kind, level, seed, version = 1) {
  if (version === 3) return firstGradeMission(kind, level, seed);
  return version === 2 ? missionV2(kind, level, seed) : missionV1(kind, level, seed);
}
export const missionFor = (session, kind, seed) => mission(kind, session.level, seed, session.contentVersion || 1);
function missionV1(kind, level, seed) {
  if (
    !Object.hasOwn(PROJECTS, kind) ||
    !Number.isInteger(level) ||
    level < 1 ||
    level > 4 ||
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 4294967295
  )
    throw Error("Misión no válida.");
  const rng = randomSource(seed),
    int = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  const a = int(2, 3 + level),
    b = int(2, 3 + level);
  const m = { kind, level, seed, a, b };
  let correct, others;
  if (kind === "balance") {
    m.total = a + b;
    m.prompt = `En el lado izquierdo hay ${m.total} piedras y en el derecho hay ${a}. Añade piedras a la derecha hasta que ambos lados tengan la misma cantidad.`;
    m.initial = { value: 0 };
    m.hint =
      "Añade piedras al lado incompleto. Compara el total de los dos lados.";
    correct = `Las ${a} piedras y las que añadí suman ${m.total}.`;
    others = [
      `Debo añadir otras ${m.total} piedras, sin contar las que había.`,
      `El lado con más piedras siempre está equilibrado.`,
    ];
  } else if (kind === "sharing") {
    m.a = Math.min(a, 4);
    m.total = m.a * b;
    m.prompt = `Reparte ${m.total} frutos entre ${m.a} cestas. Usa todos y deja la misma cantidad en cada cesta.`;
    m.initial = { baskets: Array(m.a).fill(0) };
    m.hint = "Entrega un fruto a cada cesta por turno. No debe sobrar ninguno.";
    correct = "Usé todos los frutos y las cestas contienen cantidades iguales.";
    others = [
      "Basta con que una cesta esté llena.",
      "Puedo dejar frutos sin repartir si las cestas parecen iguales.",
    ];
  } else if (kind === "array") {
    m.prompt = `Organiza el vivero en ${a} filas con ${b} plantas en cada fila.`;
    m.initial = { rows: 1, columns: 1 };
    m.hint =
      "Cada fila es horizontal. Cuenta las filas de arriba abajo y las plantas que hay en una sola fila.";
    correct = `Cada una de las ${a} filas aporta ${b} plantas: ${a} × ${b}.`;
    others = [
      `El total siempre es ${a} + ${b}.`,
      "Las filas y las plantas de cada fila son la misma medida.",
    ];
  } else if (kind === "fraction") {
    m.parts = [2, 4, 6, 8][Math.min(3, level - 1 + (seed % 2))];
    m.take = int(1, m.parts - 1);
    m.prompt = `Este pan está dividido en ${m.parts} partes iguales. Prepara ${m.take}/${m.parts} para el picnic.`;
    m.initial = { selected: [] };
    m.hint =
      "El número de abajo indica todas las partes iguales. El de arriba indica cuántas separar.";
    correct = `Seleccioné ${m.take} de las ${m.parts} partes iguales del mismo pan.`;
    others = [
      `Debo seleccionar ${m.parts} panes completos.`,
      "El tamaño de las partes puede ser diferente.",
    ];
  } else if (kind === "measure") {
    m.prompt = `El jardín mide ${a} cuadros de largo y ${b} de ancho. Construye el rectángulo y calcula cuántos tramos de cerca rodean su borde.`;
    m.initial = { rows: 1, columns: 1, value: 0 };
    m.hint =
      "La cerca recorre los cuatro lados. Los cuadros del interior miden otra cosa: la superficie.";
    correct = `El borde mide ${a} + ${b} + ${a} + ${b} tramos.`;
    others = [
      `Los tramos del borde son ${a} × ${b}.`,
      "Solo cuento un lado largo y uno corto.",
    ];
  } else if (kind === "data") {
    m.values = [a, a + b, int(1, 8)];
    m.prompt =
      "Observa la cosecha. Selecciona Manzanas y Peras; después representa cuántas manzanas más hay que peras.";
    m.initial = { selected: [], value: 0 };
    m.hint =
      "Usa las dos categorías que pide el problema. La diferencia es la parte que no tiene pareja.";
    correct = `Comparé ${a + b} manzanas con ${a} peras y busqué su diferencia.`;
    others = [
      "Sumé también las ciruelas aunque no se preguntan.",
      "Comparar siempre significa sumar las cantidades.",
    ];
  } else if (kind === "pattern") {
    m.step = int(1, level + 2);
    m.sequence = [a, a + m.step, a + 2 * m.step];
    m.tiles = shuffled(
      Array.from({ length: 6 }, (_, i) => a + (i + 1) * m.step),
      rng,
    );
    m.prompt = `Las luces siguen esta regla: ${m.sequence.join(", ")}. Coloca las dos cantidades siguientes en orden.`;
    m.initial = { selected: [] };
    m.hint =
      "Compara dos cantidades consecutivas. Prueba si el mismo cambio explica los dos pasos conocidos.";
    correct = `Cada paso añade ${m.step}; mantuve ese cambio en los dos lugares.`;
    others = [
      "Elegí las dos cantidades más grandes.",
      "El cambio entre pasos puede variar sin seguir ninguna regla.",
    ];
  } else {
    m.paths = [
      shuffled([a, a + 2], rng),
      shuffled([b, b + 3], rng),
      shuffled([2, 7], rng),
    ];
    m.target = a + b + 7;
    m.prompt = `Lleva suministros al refugio. Elige un tramo en cada etapa para recorrer exactamente ${m.target} pasos en total.`;
    m.initial = { path: [null, null, null] };
    m.hint =
      "Suma los tramos elegidos. Si te pasas, cambia uno y vuelve a comprobar el total.";
    correct = `Elegí tres tramos cuya suma es ${m.target}.`;
    others = [
      "Siempre debo elegir el tramo más largo.",
      "Solo importa la longitud del último tramo.",
    ];
  }
  m.reasons = shuffled([correct, ...others], rng);
  m.reason = m.reasons.indexOf(correct);
  return m;
}
const pick = (list, rng) => list[Math.floor(rng() * list.length)];
// Tres explicaciones con la misma forma y con números; solo una describe bien el modelo.
function reasonsOf(m, correct, wrong, rng) {
  const all = [correct, ...wrong];
  if (new Set(all).size !== 3) throw Error("Explicaciones repetidas.");
  m.reasons = shuffled(all, rng);
  m.reason = m.reasons.indexOf(correct);
  return m;
}
function missionV2(kind, level, seed) {
  if (!Object.hasOwn(PROJECTS, kind) || !Number.isInteger(level) || level < 1 || level > 4 || !Number.isInteger(seed) || seed < 0 || seed > 4294967295)
    throw Error("Misión no válida.");
  // Semillas consecutivas no deben dar retos casi iguales: se mezclan antes de usarlas.
  let h = (seed ^ 0x5bd1e995) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16;
  const rng = randomSource(h >>> 0),
    int = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1)),
    two = (lo, hi) => { const a = int(lo, hi); let b = int(lo, hi); if (b === a) b = a === hi ? a - 1 : a + 1; return [a, b]; };
  const m = { kind, level, seed, version: 2 };
  if (kind === "balance") {
    const [lo, hi] = [[2, 6], [5, 12], [10, 25], [18, 30]][level - 1];
    const a = int(lo, hi), b = int(lo, hi);
    Object.assign(m, { a, b, total: a + b, initial: { value: 0 } });
    const v = pick([
      { unit: "piedras", both: "los dos lados quedan", one: "el lado derecho queda", text: `La balanza del puente necesita ${a + b} piedras de cada lado. A la derecha ya hay ${a}. Añade piedras hasta equilibrarla.` },
      { unit: "canicas", both: "Itzel y Leo quedan", one: "Itzel queda", text: `Itzel quiere tener tantas canicas como Leo, que tiene ${a + b}. Ella ya tiene ${a}. Añade las canicas que le faltan.` },
      { unit: "semillas", both: "la bolsa queda", one: "la bolsa queda", text: `Una bolsa debe llevar ${a + b} semillas y ya lleva ${a}. Añade las semillas que faltan para completarla.` },
    ], rng);
    m.unit = v.unit; m.prompt = v.text;
    m.hint = `Cuenta desde ${a} hasta llegar a ${a + b}. Lo que añadas es lo que faltaba.`;
    return reasonsOf(m, `${a} + ${b} = ${a + b}: ${v.both} con ${a + b}.`,
      [`${a + b} + ${a} = ${2 * a + b}: ${v.both} con ${2 * a + b}.`, `${a + b} − ${a} = ${b}: ${v.one} con ${b}.`], rng);
  }
  if (kind === "sharing") {
    const a = [2, 3, int(3, 4), 4][level - 1];
    let b = int(...[[2, 4], [3, 6], [4, 6], [5, 7]][level - 1]);
    if (b === a) b++;
    Object.assign(m, { a, b, total: a * b, initial: { baskets: Array(a).fill(0) } });
    const v = pick([
      { item: "mangos", container: "Cesta", text: `Reparte ${a * b} mangos entre ${a} cestas. Usa todos y deja la misma cantidad en cada cesta.` },
      { item: "lápices", container: "Estuche", text: `Hay ${a * b} lápices para ${a} estuches. Pon la misma cantidad en cada estuche sin que sobre ninguno.` },
      { item: "semillas", container: "Maceta", text: `Siembra ${a * b} semillas en ${a} macetas, la misma cantidad en cada una. No debe sobrar ninguna.` },
    ], rng);
    Object.assign(m, { item: v.item, container: v.container, prompt: v.text });
    m.hint = `Da uno a cada ${v.container.toLowerCase()} por turno hasta que no quede nada por repartir.`;
    const c = v.container.toLowerCase();
    return reasonsOf(m, `${a * b} ÷ ${a} = ${b}: cada ${c} tiene ${b} y no sobra nada.`,
      [`${a * b} − ${a} = ${a * b - a}: cada ${c} tiene ${a * b - a} y no sobra nada.`, `${a * b} ÷ ${b} = ${a}: cada ${c} tiene ${a} y no sobra nada.`], rng);
  }
  if (kind === "array" || kind === "measure") {
    let [a, b] = two(...[[2, 4], [3, 6], [4, 8], [5, 10]][level - 1]);
    if (kind === "measure" && a < b) [a, b] = [b, a];
    if (kind === "measure" && a * b === 2 * (a + b)) a = a === 10 ? 9 : a + 1;
    Object.assign(m, { a, b, initial: kind === "array" ? { rows: 1, columns: 1 } : { rows: 1, columns: 1, value: 0 } });
    if (kind === "array") {
      const v = pick([
        { item: "plantas", text: `Organiza el vivero en ${a} filas con ${b} plantas en cada fila.` },
        { item: "sillas", text: `Acomoda las sillas del patio en ${a} filas de ${b} sillas cada una.` },
        { item: "huevos", text: `Acomoda los huevos en el cartón. Haz ${a} filas con ${b} huevos en cada fila.` },
      ], rng);
      Object.assign(m, { item: v.item, prompt: v.text, hint: "Las filas van de lado a lado. Primero ajusta cuántas filas hay y después cuántos hay en cada fila." });
      return reasonsOf(m, `Son ${a} filas de ${b}: ${a} × ${b} = ${a * b} ${v.item}.`,
        [`Son ${a} filas de ${b}: ${a} + ${b} = ${a + b} ${v.item}.`, `Son ${b} filas de ${a}: ${b} × ${a} = ${a * b} ${v.item}.`], rng);
    }
    const v = pick([
      { unit: "tramos de cerca", text: `El huerto mide ${a} cuadros de largo y ${b} de ancho. Constrúyelo y cuenta cuántos tramos de cerca lo rodean.` },
      { unit: "tramos de listón", text: `Un mantel mide ${a} cuadros de largo y ${b} de ancho. Constrúyelo y cuenta cuántos tramos de listón van en toda su orilla.` },
      { unit: "tramos de alambre", text: `El corral mide ${a} cuadros de largo y ${b} de ancho. Constrúyelo y cuenta cuántos tramos de alambre se necesitan para rodearlo.` },
    ], rng);
    Object.assign(m, { unit: v.unit, prompt: v.text, hint: "La orilla recorre los cuatro lados. Los cuadros de adentro son la superficie, no la orilla." });
    return reasonsOf(m, `Conté la orilla: ${a} + ${b} + ${a} + ${b} = ${2 * (a + b)} tramos.`,
      [`Conté los cuadros: ${a} × ${b} = ${a * b} tramos de orilla.`, `Conté dos lados: ${a} + ${b} = ${a + b} tramos de orilla.`], rng);
  }
  if (kind === "fraction") {
    const whole = pick([["pan", "Un pan", "dividido", "del pan"], ["tortilla", "Una tortilla", "dividida", "de la tortilla"], ["amaranto", "Una barra de amaranto", "dividida", "de la barra"]], rng);
    m.whole = whole[0];
    const of = whole[3];
    if (level === 4) {
      const [n, d] = pick([[1, 2], [3, 4], [1, 4]], rng);
      m.parts = 8; m.take = n * (8 / d);
      m.prompt = `${whole[1]} está ${whole[2]} en 8 partes iguales. Separa ${n}/${d} para el picnic.`;
      m.hint = `Piensa cuántas de las 8 partes forman ${n}/${d}. Cada ${d === 2 ? "medio" : "cuarto"} son ${8 / d} partes.`;
      m.initial = { selected: [] };
      return reasonsOf(m, `Tomé ${m.take} de las 8 partes: ${m.take}/8 es lo mismo que ${n}/${d}.`,
        [`Tomé ${n} de las 8 partes: ${n}/8 es lo mismo que ${n}/${d}.`, `Tomé ${d} de las 8 partes: ${d}/8 es lo mismo que ${n}/${d}.`], rng);
    }
    m.parts = pick([[3, 4], [4, 6], [6, 8]][level - 1], rng);
    do m.take = int(1, m.parts - 1); while (2 * m.take === m.parts || m.parts - m.take === 1 && m.take === 1);
    m.prompt = `${whole[1]} está ${whole[2]} en ${m.parts} partes iguales. Separa ${m.take}/${m.parts} para el picnic.`;
    m.hint = "El número de abajo dice en cuántas partes iguales está dividido. El de arriba, cuántas separas.";
    m.initial = { selected: [] };
    const t = m.take, p = m.parts;
    return reasonsOf(m, `Tomé ${t} de las ${p} partes iguales: ${t}/${p} ${of}.`,
      [`Tomé ${t} de las ${p} partes iguales: ${p}/${t} ${of}.`, `Tomé ${t} de las ${p} partes iguales: ${t}/${p - t} ${of}.`], rng);
  }
  if (kind === "data") {
    const set = pick([
      ["la cosecha", ["Peras", "Manzanas", "Ciruelas"], "as"],
      ["la pesca del día", ["Robalos", "Pargos", "Jureles"], "os"],
      ["los animales del rancho", ["Gallinas", "Cabras", "Vacas"], "as"],
      ["los útiles del salón", ["Lápices", "Cuadernos", "Colores"], "os"],
    ], rng);
    const [lo, hi] = [[2, 9], [5, 15], [8, 22], [12, 28]][level - 1];
    let values;
    do values = [int(lo, hi), int(lo, hi), int(lo, hi)]; while (new Set(values).size < 3);
    const ask = shuffled([0, 1, 2], rng).slice(0, 2).sort((x, y) => values[y] - values[x]);
    const [i, j] = ask, k = [0, 1, 2].find((n) => !ask.includes(n));
    const total = level >= 2 && rng() < 0.4;
    m.values = values; m.categories = set[1]; m.ask = ask; m.question = total ? "total" : "diferencia";
    m.expected = total ? values[i] + values[j] : values[i] - values[j];
    m.a = values[j]; m.b = m.expected;
    m.initial = { selected: [], value: 0 };
    const [ci, cj, ck] = [set[1][i], set[1][j], set[1][k]].map((c) => c.toLowerCase());
    m.prompt = total
      ? `Observa ${set[0]}. Selecciona ${ci} y ${cj}; después indica cuánt${set[2]} hay en total en esos dos grupos.`
      : `Observa ${set[0]}. Selecciona ${ci} y ${cj}; después representa cuánt${set[2]} ${ci} más hay que ${cj}.`;
    m.hint = total ? "Usa solo las dos categorías que pide el problema y júntalas." : "Usa solo las dos categorías que pide el problema. La diferencia es la parte que no tiene pareja.";
    const vi = values[i], vj = values[j], vk = values[k];
    if (total) return reasonsOf(m, `Junté ${ci} y ${cj}: ${vi} + ${vj} = ${vi + vj}.`,
      [`Junté ${ci} y ${ck}: ${vi} + ${vk} = ${vi + vk}.`, `Junté ${ci} y ${cj}: ${vi} − ${vj} = ${vi - vj}.`], rng);
    return reasonsOf(m, `Comparé ${ci} y ${cj}: ${vi} − ${vj} = ${vi - vj}.`,
      [`Comparé ${ci} y ${cj}: ${vi} + ${vj} = ${vi + vj}.`, `Comparé ${ci} y ${ck}: ${Math.max(vi, vk)} − ${Math.min(vi, vk)} = ${Math.abs(vi - vk)}.`], rng);
  }
  if (kind === "pattern") {
    const down = level >= 3 && rng() < 0.5;
    const step = int(...[[1, 2], [2, 4], [3, 6], [5, 10]][level - 1]);
    const a = down ? int(5 * step + 2, 5 * step + 20) : int(2, 6 + 2 * level);
    m.a = a; m.step = down ? -step : step;
    m.sequence = [a, a + m.step, a + 2 * m.step];
    const n1 = a + 3 * m.step, n2 = a + 4 * m.step, last = m.sequence[2];
    m.tiles = shuffled([...new Set([n1, n2, last + m.step + Math.sign(m.step), n2 + m.step, last - m.step, n1 + 1])].filter((n) => n > 0 && n !== last), rng).slice(0, 6);
    if (!m.tiles.includes(n1) || !m.tiles.includes(n2)) throw Error("Fichas incompletas.");
    m.initial = { selected: [] };
    m.prompt = pick([
      `Las luces del sendero se encienden en este orden: ${m.sequence.join(", ")}. Coloca los dos números que siguen.`,
      `Luma salta sobre piedras numeradas: ${m.sequence.join(", ")}. Si salta siempre igual, ¿en qué piedras caerá después? Colócalas en orden.`,
      `Las casas de la calle tienen estos números: ${m.sequence.join(", ")}. Coloca los números de las dos casas que siguen.`,
    ], rng);
    m.hint = "Fíjate cuánto cambia de un número al siguiente. Mantén el mismo cambio.";
    const verb = down ? "baja" : "sube", other = down ? "sube" : "baja";
    return reasonsOf(m, `Cada paso ${verb} ${step}: después de ${last} vienen ${n1} y ${n2}.`,
      [`Cada paso ${verb} ${step + 1}: después de ${last} vienen ${last + (step + 1) * Math.sign(m.step)} y ${last + 2 * (step + 1) * Math.sign(m.step)}.`,
        `Cada paso ${other} ${step}: después de ${last} vienen ${last - m.step} y ${last - 2 * m.step}.`], rng);
  }
  // route
  const v = pick([
    { unit: "pasos", text: (t) => `Lleva provisiones al refugio. Elige un tramo en cada una de las tres etapas para caminar exactamente ${t} pasos.` },
    { unit: "pesos", text: (t) => `En el tianguis compras una cosa en cada uno de los tres puestos. Elige para gastar exactamente ${t} pesos.` },
    { unit: "metros", text: (t) => `La lancha recorre tres tramos del río. Elige uno en cada parte para avanzar exactamente ${t} metros.` },
  ], rng);
  // Separaciones 1, w y w² (en orden aleatorio): cada total se forma de una sola manera.
  const width = level >= 3 ? 3 : 2, unit = int(1, level >= 3 ? 3 : 2);
  const base = [[3, 9], [5, 15], [8, 20], [10, 30]][level - 1];
  const gaps = shuffled([1, width, width * width], rng);
  const paths = gaps.map((g) => { const start = int(...base); return shuffled(Array.from({ length: width }, (_, i) => start + i * g * unit), rng); });
  const target = paths.reduce((sum, p) => sum + p[int(0, width - 1)], 0);
  const combos = [];
  for (const x of paths[0]) for (const y of paths[1]) for (const z of paths[2]) if (x + y + z === target) combos.push([x, y, z]);
  if (combos.length !== 1) throw Error("Ruta sin solución única.");
  Object.assign(m, { paths, target, unit: v.unit, prompt: v.text(target), initial: { path: [null, null, null] } });
  m.hint = "Suma lo que elegiste. Si te pasas, cambia por uno más pequeño; si te falta, por uno más grande.";
  const [x, y, z] = combos[0];
  const say = ([p, q, r]) => `Elegí ${p}, ${q} y ${r}: ${p} + ${q} + ${r} = ${p + q + r}.`;
  const others = [];
  for (const p of paths[0]) for (const q of paths[1]) for (const r of paths[2]) if (p + q + r !== target) others.push([p, q, r]);
  const wrong = [];
  for (const combo of shuffled(others, rng)) if (wrong.length < 2 && !wrong.some((w) => w.reduce((a, b) => a + b) === combo.reduce((a, b) => a + b))) wrong.push(combo);
  return reasonsOf(m, say([x, y, z]), wrong.map(say), rng);
}
// These focused free projects have their own content revision. Mixed expeditions
// and fixed assignments reconstruct their original eight project types.
function firstGradeMission(kind, level, seed) {
  if (!Object.hasOwn(FIRST_PROJECTS, kind) || !Number.isInteger(level) || level < 1 || level > 4 ||
      !Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw Error("Misión de primero no válida.");
  const rng = randomSource(seed);
  const between = (low, high) => low + Math.floor(rng() * (high - low + 1));
  const m = { kind, level, seed, version: 3 };
  if (kind === "nestCollection") {
    m.target = between(1 + level, 4 + level);
    m.initial = { value: 0 };
    m.prompt = "Pon en el nido un huevo por cada gallina.";
    m.hint = "Señala una gallina y pon un huevo. Sigue con otra gallina.";
    return reasonsOf(m, "Puse un huevo por gallina y todas tuvieron el suyo.",
      ["Puse un huevo por gallina y después añadí otro más.", "Puse un huevo por gallina y me salté la última."], rng);
  }
  if (kind === "repairSharing") {
    const half = between(2 + level, 4 + level);
    const extra = between(1, Math.min(half - 1, level + 1));
    const direction = rng() < 0.5 ? -1 : 1;
    m.total = 2 * half;
    m.initial = { left: half + direction * extra };
    m.prompt = "Las cestas quedaron disparejas. Pasa semillas de una cesta a la otra hasta que tengan la misma cantidad.";
    m.hint = "Junta con la mirada una semilla de cada lado. ¿En cuál cesta quedan semillas sin pareja?";
    return reasonsOf(m, "Cada semilla tiene una pareja en la otra cesta.",
      ["Una cesta tiene dos semillas más que la otra.", "Las semillas quedaron juntas en una sola cesta."], rng);
  }
  m.total = between(5 + level, 7 + level);
  m.example = between(1, Math.floor(m.total / 2));
  m.initial = { left: 0, right: 0 };
  m.prompt = "Mira el reparto de arriba. Reparte abajo el mismo total de otra manera. Pon semillas en las dos cestas.";
  m.hint = "Cuenta las dos cestas de arriba juntas. Abajo usa ese mismo total y cambia las cantidades de las partes.";
  return reasonsOf(m, "Cambié las cantidades de las partes y conservé el total.",
    ["Cambié de lado las partes y conservé sus dos cantidades.", "Cambié las cantidades de las partes y añadí otra semilla."], rng);
}
export function modelCorrect(m, x) {
  if (!x || typeof x !== "object") return false;
  switch (m.kind) {
    case "nestCollection": return Number.isInteger(x.value) && x.value === m.target;
    case "repairSharing": return Number.isInteger(x.left) && x.left * 2 === m.total;
    case "otherPartition":
      return Number.isInteger(x.left) && Number.isInteger(x.right) && x.left > 0 && x.right > 0 &&
        x.left + x.right === m.total && x.left !== m.example && x.right !== m.example;
    case "balance":
      return x.value === m.b;
    case "sharing":
      return (
        Array.isArray(x.baskets) &&
        x.baskets.length === m.a &&
        x.baskets.every((n) => n === m.b)
      );
    case "array":
      return x.rows === m.a && x.columns === m.b;
    case "fraction":
      return (
        Array.isArray(x.selected) &&
        x.selected.length === m.take &&
        new Set(x.selected).size === m.take &&
        x.selected.every((n) => Number.isInteger(n) && n >= 0 && n < m.parts)
      );
    case "measure":
      return x.columns === m.a && x.rows === m.b && x.value === 2 * (m.a + m.b);
    case "data": {
      const [i, j] = m.ask || [0, 1];
      return (
        Array.isArray(x.selected) &&
        x.selected.length === 2 &&
        x.selected.includes(i) &&
        x.selected.includes(j) &&
        x.value === (m.expected ?? m.b)
      );
    }
    case "pattern":
      return (
        Array.isArray(x.selected) &&
        x.selected.length === 2 &&
        x.selected[0] === m.a + 3 * m.step &&
        x.selected[1] === m.a + 4 * m.step
      );
    case "route":
      return (
        Array.isArray(x.path) &&
        x.path.length === 3 &&
        x.path.every((n, i) => m.paths[i].includes(n)) &&
        x.path.reduce((a, b) => a + b, 0) === m.target
      );
  }
  return false;
}
export function solvedModel(m) {
  switch (m.kind) {
    case "nestCollection": return { value: m.target };
    case "repairSharing": return { left: m.total / 2 };
    case "otherPartition": {
      const left = m.example === 1 ? 2 : 1;
      return { left, right: m.total - left };
    }
    case "balance":
      return { value: m.b };
    case "sharing":
      return { baskets: Array(m.a).fill(m.b) };
    case "array":
      return { rows: m.a, columns: m.b };
    case "fraction":
      return { selected: Array.from({ length: m.take }, (_, i) => i) };
    case "measure":
      return { rows: m.b, columns: m.a, value: 2 * (m.a + m.b) };
    case "data":
      return { selected: [...(m.ask || [0, 1])], value: m.expected ?? m.b };
    case "pattern":
      return { selected: [m.a + 3 * m.step, m.a + 4 * m.step] };
    case "route":
      for (const a of m.paths[0])
        for (const b of m.paths[1])
          for (const c of m.paths[2])
            if (a + b + c === m.target) return { path: [a, b, c] };
  }
}
export function newWorkshop(level, seed, focus = "all", contentVersion = Object.hasOwn(FIRST_PROJECTS, focus) ? 3 : WORKSHOP_CONTENT_VERSION) {
  if ((focus !== "all" && !Object.hasOwn(FREE_PROJECTS, focus)) ||
      ![1, 2, 3].includes(contentVersion) || (contentVersion === 3) !== Object.hasOwn(FIRST_PROJECTS, focus))
    throw Error("Proyecto no válido.");
  const order = focus === "all" ? PROJECT_ORDER : Array(8).fill(focus);
  return {
    schema: "sendero.workshop.v1",
    ...(contentVersion >= 2 ? { contentVersion } : {}),
    id: crypto.randomUUID(),
    level,
    seed,
    focus,
    index: 0,
    startedAt: new Date().toISOString(),
    completedAt: null,
    records: order.map((kind, i) => {
      const m = mission(kind, level, (seed + i * 7919) >>> 0, contentVersion);
      return {
        kind,
        seed: m.seed,
        model: clone(m.initial),
        phase: "build",
        checks: [],
        reasonAttempts: [],
        hint: false,
        verification: null,
        explanation: "",
      };
    }),
  };
}
function verificationSeed(kind, level, seed, version = 1) {
  const signature = (m) =>
    JSON.stringify(
      m.version === 3 ? [m.target, m.total, m.example, m.initial] : m.kind === "fraction"
        ? [m.parts, m.take]
        : m.kind === "data"
          ? m.values
          : m.kind === "route"
            ? [m.paths, m.target]
            : [m.a, m.b, m.step],
    );
  const text = signature(mission(kind, level, seed, version));
  for (let i = 1; i < 100; i++) {
    const next = (seed + i * 104729) >>> 0;
    if (
      signature(mission(kind, level, next, version)) !== text &&
      !modelCorrect(
        mission(kind, level, next, version),
        solvedModel(mission(kind, level, seed, version)),
      )
    )
      return next;
  }
  throw Error("No se pudo preparar otro reto.");
}
export function currentMission(session) {
  const r = session.records[session.index];
  return mission(
    r.kind,
    session.level,
    r.verification && ["verify", "done"].includes(r.phase)
      ? r.verification.seed
      : r.seed,
    session.contentVersion || 1,
  );
}
export function applyWorkshopAction(s, action) {
  if (!s || s.completedAt || !action) return false;
  const r = s.records[s.index],
    m = currentMission(s),
    x = r.model;
  if (action.type === "note") {
    r.explanation = String(action.value || "").slice(0, 600);
    return true;
  }
  if (action.type === "hint" && r.phase !== "done") {
    r.hint = true;
    return true;
  }
  if (action.type === "reason" && r.phase === "explain") {
    if (
      !Number.isInteger(action.value) ||
      action.value < 0 ||
      action.value >= m.reasons.length ||
      r.reasonAttempts.includes(action.value)
    )
      return false;
    r.reasonAttempts.push(action.value);
    if (action.value === m.reason) {
      if (
        r.hint ||
        r.checks.some((c) => !c.correct) ||
        r.reasonAttempts.length > 1
      ) {
        const seed = verificationSeed(r.kind, s.level, r.seed, s.contentVersion || 1),
          probe = mission(r.kind, s.level, seed, s.contentVersion || 1);
        r.verification = { seed, checks: [], hintAtStart: r.hint };
        r.phase = "verify";
        r.model = clone(probe.initial);
      } else r.phase = "done";
    }
    return true;
  }
  if (action.type === "next" && r.phase === "done") {
    if (s.index === 7) s.completedAt = new Date().toISOString();
    else s.index++;
    return true;
  }
  if (!["build", "verify"].includes(r.phase)) return false;
  if (action.type === "check") {
    const correct = modelCorrect(m, x),
      checks = r.phase === "verify" ? r.verification.checks : r.checks;
    if (checks.length >= 100 && !modelCorrect(m, r.model)) return false;
    checks.push({ model: clone(x), correct });
    if (correct) r.phase = r.phase === "verify" ? "done" : "explain";
    return true;
  }
  if (action.type === "reset") {
    r.model = clone(m.initial);
    return true;
  }
  if (m.version === 3) {
    if (action.type !== "change" || ![-1, 1].includes(action.delta) || !Object.hasOwn(x, action.key)) return false;
    const maximum = m.kind === "nestCollection" ? m.target + 2 : m.total;
    const next = x[action.key] + action.delta;
    if (next < 0 || next > maximum) return false;
    x[action.key] = next;
    return true;
  }
  if (action.type === "change") {
    const key = action.key,
      delta = action.delta;
    if (
      !["value", "rows", "columns"].includes(key) ||
      !Object.hasOwn(x, key) ||
      ![1, -1, 5, -5].includes(delta)
    )
      return false;
    x[key] = Math.max(
      key === "value" ? 0 : 1,
      Math.min(key === "value" ? 60 : 10, x[key] + delta),
    );
    return true;
  }
  if (action.type === "basket" && m.kind === "sharing") {
    if (
      !Number.isInteger(action.index) ||
      action.index < 0 ||
      action.index >= m.a ||
      ![-1, 1].includes(action.delta)
    )
      return false;
    const left = m.total - x.baskets.reduce((a, b) => a + b, 0);
    if (
      (action.delta > 0 && left <= 0) ||
      (action.delta < 0 && x.baskets[action.index] === 0)
    )
      return false;
    x.baskets[action.index] += action.delta;
    return true;
  }
  if (
    action.type === "select" &&
    ["fraction", "data", "pattern"].includes(m.kind)
  ) {
    const allowed =
      m.kind === "fraction"
        ? Array.from({ length: m.parts }, (_, i) => i)
        : m.kind === "data"
          ? [0, 1, 2]
          : m.tiles;
    if (!allowed.includes(action.value)) return false;
    if (x.selected.includes(action.value))
      x.selected = x.selected.filter((v) => v !== action.value);
    else if (x.selected.length < (m.kind === "fraction" ? m.parts : 2))
      x.selected.push(action.value);
    return true;
  }
  if (
    action.type === "path" &&
    m.kind === "route" &&
    Number.isInteger(action.index) &&
    m.paths[action.index]?.includes(action.value)
  ) {
    x.path[action.index] = action.value;
    return true;
  }
  return false;
}
export function workshopSummary(s) {
  return {
    completed: s.records.filter((r) => r.phase === "done").length,
    independent: s.records.filter(
      (r) =>
        r.phase === "done" &&
        !r.hint &&
        r.checks.length === 1 &&
        r.checks[0].correct &&
        r.reasonAttempts.length === 1,
    ).length,
    modelErrors: s.records.reduce(
      (n, r) => n + r.checks.filter((c) => !c.correct).length,
      0,
    ),
    reasonErrors: s.records.reduce(
      (n, r) => n + Math.max(0, r.reasonAttempts.length - 1),
      0,
    ),
    verified: s.records.filter((r) => r.verification?.checks.at(-1)?.correct)
      .length,
    notes: s.records.filter((r) => r.explanation.trim()).length,
  };
}
function modelShape(m, x) {
  if (
    !x ||
    typeof x !== "object" ||
    Array.isArray(x) ||
    Object.keys(x).some((k) => !Object.hasOwn(m.initial, k)) ||
    Object.keys(m.initial).some((k) => !Object.hasOwn(x, k))
  )
    return false;
  const integer = (n, max, min = 0) =>
    Number.isInteger(n) && n >= min && n <= max;
  if (m.version === 3) {
    const maximum = m.kind === "nestCollection" ? m.target + 2 : m.total;
    return Object.values(x).every((value) => integer(value, maximum));
  }
  if (Object.hasOwn(x, "value") && !integer(x.value, 60)) return false;
  if (
    Object.hasOwn(x, "rows") &&
    (!integer(x.rows, 10, 1) || !integer(x.columns, 10, 1))
  )
    return false;
  if (
    x.baskets &&
    (!Array.isArray(x.baskets) ||
      x.baskets.length !== m.a ||
      x.baskets.some((n) => !integer(n, m.total)) ||
      x.baskets.reduce((a, b) => a + b, 0) > m.total)
  )
    return false;
  if (x.selected) {
    const allowed =
      m.kind === "fraction"
        ? Array.from({ length: m.parts }, (_, i) => i)
        : m.kind === "data"
          ? [0, 1, 2]
          : m.tiles;
    if (
      !Array.isArray(x.selected) ||
      x.selected.length > (m.kind === "fraction" ? m.parts : 2) ||
      new Set(x.selected).size !== x.selected.length ||
      x.selected.some((n) => !allowed.includes(n))
    )
      return false;
  }
  if (
    x.path &&
    (!Array.isArray(x.path) ||
      x.path.length !== 3 ||
      x.path.some((n, i) => n !== null && !m.paths[i].includes(n)))
  )
    return false;
  return true;
}
export function validWorkshop(s) {
  if (s?.enrollment !== undefined && !validEnrollment(s.enrollment)) return false;
  if (
    !s ||
    s.schema !== "sendero.workshop.v1" ||
    (s.contentVersion !== undefined && ![2, 3].includes(s.contentVersion)) ||
    typeof s.id !== "string" ||
    s.id.length > 80 ||
    !Number.isInteger(s.index) ||
    s.index < 0 ||
    s.index > 7 ||
    !Array.isArray(s.records) ||
    s.records.length !== 8 ||
    !Number.isFinite(Date.parse(s.startedAt)) ||
    (s.completedAt !== null && !Number.isFinite(Date.parse(s.completedAt)))
  )
    return false;
  if (
    (s.focus !== "all" && !Object.hasOwn(FREE_PROJECTS, s.focus)) ||
    (s.contentVersion === 3) !== Object.hasOwn(FIRST_PROJECTS, s.focus) ||
    !Number.isInteger(s.seed) ||
    s.seed < 0 ||
    s.seed > 4294967295 ||
    (s.completedAt && s.index !== 7)
  )
    return false;
  try {
    return s.records.every((r, i) => {
      if (
        r.kind !== (s.focus === "all" ? PROJECT_ORDER[i] : s.focus) ||
        r.seed !== (s.seed + i * 7919) >>> 0
      )
        return false;
      const version = s.contentVersion || 1;
      const m = mission(r.kind, s.level, r.seed, version);
      if (
        !["build", "explain", "verify", "done"].includes(r.phase) ||
        typeof r.hint !== "boolean" ||
        typeof r.explanation !== "string" ||
        r.explanation.length > 600 ||
        !Array.isArray(r.checks) ||
        r.checks.length > 101 ||
        !Array.isArray(r.reasonAttempts) ||
        r.reasonAttempts.length > 3 ||
        new Set(r.reasonAttempts).size !== r.reasonAttempts.length ||
        r.reasonAttempts.some((n) => !Number.isInteger(n) || n < 0 || n > 2) ||
        JSON.stringify(r.model).length > 1000
      )
        return false;
      if (
        !r.checks.every(
          (c) =>
            modelShape(m, c.model) && c.correct === modelCorrect(m, c.model),
        )
      )
        return false;
      if (
        r.checks.slice(0, -1).some((c) => c.correct) ||
        (r.phase === "build" && r.checks.some((c) => c.correct)) ||
        r.reasonAttempts.slice(0, -1).includes(m.reason) ||
        (r.phase === "explain" && r.reasonAttempts.includes(m.reason))
      )
        return false;
      if (
        ["explain", "verify", "done"].includes(r.phase) &&
        !r.checks.at(-1)?.correct
      )
        return false;
      if (
        ["verify", "done"].includes(r.phase) &&
        r.reasonAttempts.at(-1) !== m.reason
      )
        return false;
      const shown =
        r.verification && ["verify", "done"].includes(r.phase)
          ? mission(r.kind, s.level, r.verification.seed, version)
          : m;
      if (!modelShape(shown, r.model)) return false;
      if (
        (["explain", "done"].includes(r.phase) &&
          !modelCorrect(shown, r.model)) ||
        (r.verification && !["verify", "done"].includes(r.phase))
      )
        return false;
      if (r.verification) {
        const v = mission(
          r.kind,
          s.level,
          verificationSeed(r.kind, s.level, r.seed, version),
          version,
        );
        if (
          r.verification.seed !== v.seed ||
          !Array.isArray(r.verification.checks) ||
          r.verification.checks.length > 101 ||
          !r.verification.checks.every(
            (c) =>
              modelShape(v, c.model) && c.correct === modelCorrect(v, c.model),
          ) ||
          (r.phase === "done" && !r.verification.checks.at(-1)?.correct)
        )
          return false;
      }
      if (
        r.phase === "done" &&
        (r.hint ||
          r.checks.some((c) => !c.correct) ||
          r.reasonAttempts.length > 1) &&
        !r.verification
      )
        return false;
      if (
        (i < s.index && r.phase !== "done") ||
        (s.completedAt && r.phase !== "done")
      )
        return false;
      if (
        i > s.index &&
        (r.phase !== "build" ||
          r.checks.length ||
          r.reasonAttempts.length ||
          r.hint ||
          r.verification)
      )
        return false;
      return true;
    });
  } catch {
    return false;
  }
}
