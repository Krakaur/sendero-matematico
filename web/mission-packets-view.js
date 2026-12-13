import {artIcon} from './art.js';
import {normalizeEnrollment} from './enrollment.js';
import {narrate} from './narration.js';
import {
  CONTEXTS,
  ROLES,
  ROUND_COUNT,
  MISSION_LEVELS,
  MISSION_REPORT_SCHEMA,
  CATEGORY_LABELS,
  ANSWER_LABELS,
  CONSTRUCTION_LABELS,
  ARRANGEMENT_LABELS,
  PAIR_LABELS,
  newMission,
  missionRounds,
  question,
  facts,
  looseItems,
  tableVisible,
  movesLeft,
  applyMissionAction,
  roundEvidence,
  missionSummary,
  sameQuantityPair,
  readingKey,
  latestMissions,
  missionReading,
} from './mission-packets.js';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const dots = (n) => Array.from({length: n}, (_, i) => `<i style="--i:${i}" aria-hidden="true"></i>`).join('');
// Shown before answering in every round: the role of a round is teacher-facing only.
export const NEUTRAL_PHASE = 'Lee y responde';
// Transient presentation state. It is never saved: only the engine record is evidence.
let draft = {key: '', value: ''};
let fresh = null;
let notice = '';

function amount(round, n) {
  const c = CONTEXTS[round.context];
  const [one, many] = round.kind === 'sobran' ? [c.item, c.items] : [c.box, c.boxes];
  return `${n} ${n === 1 ? one : many}`;
}
function modelText(round, model) {
  const c = CONTEXTS[round.context];
  return `${cap(c.boxes)} ${c.full}: ${model.full}${model.partial ? `; ${c.box} ${c.partial} con ${model.partial}` : ''}; ${c.items} sin ${c.box}: ${looseItems(round, model)}`;
}
export function explain(round) {
  const c = CONTEXTS[round.context];
  const {q, r} = facts(round);
  if (!r) return `${round.total} ${c.items} ${c.fits} exactamente ${q} ${c.boxes}. No sobra nada.`;
  const left = r === 1 ? `sobra 1 ${c.item}` : `sobran ${r} ${c.items}`;
  if (round.kind === 'todos') return `Salen ${q} ${c.boxes} ${c.full} y ${left}. ${c.allIn} hace falta ${c.otherBox}: son ${q + 1} ${c.boxes}.`;
  if (round.kind === 'completos') return `Salen ${q} ${c.boxes} ${c.full} y ${left}. Lo que sobra no completa ${c.otherBox}.`;
  return `${q} ${c.boxes} ${c.full} ${c.keep} ${q * round.size} ${c.items}. ${r === 1 ? 'Queda 1' : `Quedan ${r}`} sin ${c.box}.`;
}
export function answerFeedback(round, attempt) {
  const c = CONTEXTS[round.context];
  const v = attempt.value;
  const tail = ' Usa la mesa para comprobarlo.';
  switch (attempt.category) {
    case 'quotient-only':
      return `Con ${v} ${c.boxes} caben ${v * round.size} ${c.items}, pero hay ${round.total}.${tail}`;
    case 'rounded-up':
      return `${c.notFull} La pregunta pide ${c.boxes} ${c.full}.${tail}`;
    case 'remainder-as-answer':
      return `Ese número es lo que sobra. La pregunta pide ${c.boxes}.${tail}`;
    case 'quotient-as-remainder':
      return `Ese número cuenta ${c.boxes}. La pregunta pide ${c.items}.${tail}`;
    case 'complement':
      return `Eso es lo que falta para completar ${c.otherBox}. La pregunta pide lo que queda sin ${c.box}.${tail}`;
    case 'added-one':
      return `Revisa si de verdad sobra algo.${tail}`;
    case 'story-number':
      return `Ese número ya está en la historia. Lee otra vez qué pregunta.${tail}`;
    default:
      return `Todavía no coincide con la historia.${tail}`;
  }
}
export function modelFeedback(round, model) {
  const c = CONTEXTS[round.context];
  if (model.full < facts(round).q) return c.more;
  if (round.kind === 'todos' && looseItems(round, model)) return `Quedan ${c.items} sin ${c.box}, y ${c.allMust}.`;
  return 'Todavía no coincide con la historia.';
}

function tableHTML(round, record) {
  const c = CONTEXTS[round.context];
  const m = record.model;
  const loose = looseItems(round, m);
  const locked = record.phase === 'done';
  const room = movesLeft(record) > 0;
  const per = round.size <= 4 ? 2 : 3;
  const packets = Array.from(
    {length: m.full},
    (_, i) => `<figure class="packet ${fresh === 'fill' && i === m.full - 1 ? 'packet-new' : ''}" aria-hidden="true"><div class="packet-dots" style="--per:${per}">${dots(round.size)}</div><figcaption>${cap(c.box)} ${i + 1}</figcaption></figure>`,
  );
  if (m.partial)
    packets.push(`<figure class="packet packet-partial ${fresh === 'partial' ? 'packet-new' : ''}" aria-hidden="true"><div class="packet-dots" style="--per:${per}">${dots(m.partial)}${'<b aria-hidden="true"></b>'.repeat(round.size - m.partial)}</div><figcaption>${cap(c.partial)} · ${m.partial}</figcaption></figure>`);
  const partialLabel = loose === 1
    ? `Poner ${c.feminine ? 'la última' : 'el último'} en ${c.otherBox}`
    : `Poner ${c.feminine ? 'las' : 'los'} ${loose} que quedan en ${c.otherBox}`;
  const on = (ok) => (ok && room ? '' : 'disabled');
  return `<section class="packets-table packets-${round.context}" aria-label="Mesa de paquetes"><div class="packets-tray"><p><span>${cap(c.items)} sin ${c.box}</span><strong>${loose}</strong></p><div class="packets-loose ${fresh === 'undo' ? 'packets-back' : ''}" role="img" aria-label="${loose} ${c.items} sin ${c.box}">${dots(loose)}</div></div><div class="packets-row" role="img" aria-label="${esc(modelText(round, m))}">${packets.join('') || `<p class="packets-empty">Aquí aparecerán ${c.theBoxes}.</p>`}</div><p class="packets-count" role="status">${cap(c.boxes)} ${c.full}: <strong>${m.full}</strong>${m.partial ? ` · 1 ${c.box} ${c.partial} con <strong>${m.partial}</strong> ${m.partial === 1 ? c.item : c.items}` : ''}</p>${
    locked
      ? ''
      : `<div class="packets-actions"><button class="primary" data-packets="fill" ${on(loose >= round.size && !m.partial)}>${c.fill} <span>(${round.size})</span></button>${loose > 0 && loose < round.size && !m.partial ? `<button class="secondary" data-packets="partial" ${on(true)}>${partialLabel}</button>` : ''}<button class="soft-button" data-packets="undo" ${on(m.full || m.partial)}>Deshacer</button></div>${room ? '' : '<p class="micro">La mesa ya guardó muchos movimientos. Responde o revisa con lo que ves.</p>'}`
  }</section>`;
}

function eventText(round, e) {
  const c = CONTEXTS[round.context];
  return {
    open: 'Abrió la mesa de paquetes',
    fill: `${c.fill} (${round.size} ${c.items})`,
    partial: `Puso lo que quedaba en ${c.otherBox}`,
    undo: 'Deshizo el último paso',
    answer: `Respondió ${e.value}`,
    support: 'Recibió una orientación y se abrió la mesa',
    solution: 'Se mostró la solución y se pidió armarla en la mesa',
    check: 'Presentó su mesa',
    'model-shown': 'Se mostró el arreglo que coincide con la historia',
  }[e.type];
}
const AFTER_EXPLANATION = 'Llega después del reto con las mismas cantidades, cuya explicación muestra cuántos recipientes se llenan y cuánto sobra.';
function roundRecordHTML(round, record, i, teacher) {
  const c = CONTEXTS[round.context];
  const e = roundEvidence(round, record);
  const f = facts(round);
  const attempts = record.attempts
    .map((a, n) => `<li><strong>${n ? 'Después de la orientación' : a.opened ? 'Primera respuesta, con la mesa abierta' : 'Primera respuesta, sin abrir la mesa'}: ${a.value}.</strong> ${CATEGORY_LABELS[a.category]}. Mesa en ese momento — ${esc(modelText(round, a.model))}.</li>`)
    .join('');
  const checks = record.checks
    .map((k, n) => `<li>Mesa presentada ${n + 1}: ${esc(modelText(round, k))} — ${k.correct ? 'coincide con la historia' : 'no coincide con la historia'}.</li>`)
    .join('');
  const role = teacher ? ` · ${ROLES[round.role]}` : '';
  return `<details class="project-record packets-record"><summary>Reto ${i + 1}${role} · <span class="packets-tag tag-${e.answer}">${ANSWER_LABELS[e.answer]}</span></summary>${teacher && round.role === 'misma-cantidad' ? `<p class="packets-note">${AFTER_EXPLANATION}</p>` : ''}<p><strong>Historia:</strong> ${esc(c.story(round.total, round.size))} ${esc(question(round))}</p><p><strong>Respuesta esperada:</strong> ${amount(round, f.answer)}. Arreglo que coincide — ${esc(modelText(round, f.model))}.</p>${attempts ? `<ol>${attempts}</ol>` : '<p>Sin respuesta registrada; no permite concluir que no hubo trabajo.</p>'}<p><strong>Construcción:</strong> ${CONSTRUCTION_LABELS[e.construction]}${e.arrangement ? ` (arreglo presentado: ${ARRANGEMENT_LABELS[e.arrangement]})` : ''}.</p>${checks ? `<ol>${checks}</ol>` : ''}${record.solutionShown ? '<p>Se mostró la solución después de dos respuestas y se pidió armarla en la mesa.</p>' : ''}<details><summary>Secuencia de acciones (${record.events.length})</summary><ol class="packets-events">${record.events.map((ev) => `<li>${esc(eventText(round, ev))}</li>`).join('')}</ol></details></details>`;
}
function sessionHTML(session, teacher = false) {
  const rounds = missionRounds(session.level, session.seed);
  const chips = session.records
    .map((record, i) => {
      const e = roundEvidence(rounds[i], record);
      return `<li class="packets-tag tag-${e.answer}"><span>Reto ${i + 1}</span> ${ANSWER_LABELS[e.answer]}</li>`;
    })
    .join('');
  const pair = teacher ? sameQuantityPair(session) : null;
  return `<article><strong>Preparar paquetes para compartir · Nivel ${session.level}</strong><p class="micro">Sesión: ${esc(session.id)} · Inicio: ${esc(session.startedAt)} · Cierre: ${esc(session.completedAt || 'pendiente')}</p><ul class="packets-chips">${chips}</ul>${pair ? `<p class="packets-note"><strong>Mismas cantidades, otra pregunta:</strong> ${PAIR_LABELS[pair.status]}${pair.status === 'sin-observacion' ? '' : ` (retos ${pair.rounds[0] + 1} y ${pair.rounds[1] + 1}: respondió ${pair.values[0]} y ${pair.values[1]}; se esperaba ${pair.expected[0]} y ${pair.expected[1]})`}.</p>` : ''}<details><summary>Ver respuestas, mesa y acciones por reto</summary>${session.records.map((record, i) => roundRecordHTML(rounds[i], record, i, teacher)).join('')}</details></article>`;
}
export function missionProgressHTML(history = []) {
  if (!history.length) return '';
  const last = history.slice(-6).reverse();
  return `<section class="panel project-history packets-history"><h2>Misión: paquetes para compartir</h2><p>La respuesta y la construcción en la mesa se muestran por separado. Abrir la mesa antes de responder no es un error: sirve para pensar.</p>${history.length > 6 ? `<p class="micro">Se muestran las últimas 6 de ${history.length} misiones; las anteriores se conservan.</p>` : ''}${last.map((s) => sessionHTML(s)).join('')}<p class="micro">Describe esta misión; no acredita dominio general de la división.</p></section>`;
}

const READING = [
  ['todos', 'Con resto: lo que sobra obliga a usar otro recipiente'],
  ['completos', 'Con resto: se cuentan solo los recipientes llenos'],
  ['sobran', 'Con resto: la respuesta es lo que sobra'],
  ['exacto', 'Sin resto'],
  ['misma-cantidad', 'Mismas cantidades, otra pregunta'],
];
const COLUMNS = [
  ['completos', '¿Cuántos llenos? (con resto)'],
  ['todos', '¿Cuántos para que quepa todo? (con resto)'],
  ['sobran', '¿Cuántos sobran? (con resto)'],
  ['exacto', 'Sin resto'],
  ['misma-cantidad', 'Mismas cantidades, otra pregunta'],
];
const KIND_NAMES = {completos: 'cuántos llenos', todos: 'cuántos para que quepa todo', sobran: 'cuántos sobran'};
const PROMPTS = {
  'quotient-only': '«¿Dónde va lo que sobra?»',
  'rounded-up': '«¿Ese último recipiente está lleno?»',
  'remainder-as-answer': '«¿Qué cuenta ese número: recipientes o cosas?»',
  'quotient-as-remainder': '«¿Qué cuenta ese número: recipientes o cosas?»',
  complement: '«¿Cuántas quedaron fuera y cuántas faltarían para otro?»',
  'added-one': '«¿Sobró algo después de llenar?»',
  'story-number': '«¿Qué cuenta ese número de la historia y qué cuenta la pregunta?»',
};
const SHORT_CONSTRUCTION = {
  coincide: 'mesa coincide',
  ajustada: 'mesa ajustada tras orientación',
  'tras-solucion': 'armó la solución mostrada',
  'no-coincide': 'se mostró el arreglo',
  'sin-observacion': 'sin construcción observada',
};
function studentName(profile, mission) {
  const e = mission?.enrollment;
  const school = e ? [e.listNumber && `Lista ${e.listNumber}`, e.grade, e.group && `grupo ${e.group}`].filter(Boolean).map((x) => esc(String(x))) : [];
  const code = esc(profile.slice(0, 8).toUpperCase());
  return school.length ? `${school.join(' · ')} · código ${code}` : `Código ${code}`;
}
function cellHTML(round, record, i) {
  const e = roundEvidence(round, record);
  const kind = round.role === 'misma-cantidad' ? `<span class="micro">${KIND_NAMES[round.kind]}${facts(round).r ? '' : ', sin resto'}</span>` : '';
  return `<div class="packets-cell"><span>Reto ${i + 1}: dio <strong>${e.firstValue ?? '—'}</strong> · esperado ${e.expected}</span>${kind}<span class="packets-tag tag-${e.answer}">${ANSWER_LABELS[e.answer]}</span><span class="micro">${SHORT_CONSTRUCTION[e.construction]}</span></div>`;
}
function studentTableHTML(latest) {
  const rows = latest
    .map(({profile, mission}) => {
      const rounds = missionRounds(mission.level, mission.seed);
      const pair = sameQuantityPair(mission);
      const cells = COLUMNS.map(([key]) => {
        const items = rounds.map((round, i) => [round, i]).filter(([round]) => readingKey(round) === key);
        const body = items.map(([round, i]) => cellHTML(round, mission.records[i], i)).join('');
        const extra = key === 'misma-cantidad' && pair.status !== 'sin-observacion'
          ? `<span class="packets-tag tag-pair-${pair.status}">${pair.status === 'mismo-numero' ? `Mismo número en los dos retos (${pair.values[0]})` : `Números distintos (${pair.values[0]} y ${pair.values[1]})`}</span>`
          : '';
        return `<td>${body || '<span class="micro">Sin reto de este tipo</span>'}${extra}</td>`;
      }).join('');
      return `<tr><th scope="row">${studentName(profile, mission)}<span class="micro">Nivel ${mission.level}</span></th>${cells}</tr>`;
    })
    .join('');
  return `<h3>Estudiantes y tipos de pregunta</h3><p class="micro">Última misión cerrada de cada estudiante. Cada celda muestra el primer número que dio, el esperado y qué pasó después.</p><div class="packets-table-wrap" tabindex="0" role="region" aria-label="Tabla de estudiantes por tipo de pregunta; se desplaza a los lados"><table class="packets-matrix"><thead><tr><th scope="col">Estudiante</th>${COLUMNS.map(([, title]) => `<th scope="col">${title}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
function countChips(counts, labels, prefix) {
  return Object.entries(labels)
    .filter(([key]) => counts[key])
    .map(([key, label]) => `<li class="packets-tag ${prefix}${key}"><span>${counts[key]}</span> ${label}</li>`)
    .join('');
}
// Teacher view: group reading first, then each student down to the single action.
export function missionTeacherHTML(groups = []) {
  const withData = groups.filter((g) => g.missions.some((m) => m.completedAt));
  if (!withData.length) return '';
  const latest = latestMissions(withData);
  const reading = missionReading(withData);
  const pairs = reading.pairs;
  const cards = READING.filter(([key]) => reading[key])
    .map(([key, title]) => {
      const row = reading[key];
      const errors = Object.entries(row.errors).sort((a, b) => b[1] - a[1]);
      const named = errors.find(([k]) => PROMPTS[k]);
      return `<article><h4>${title}</h4>${key === 'misma-cantidad' ? `<p class="micro">${AFTER_EXPLANATION} Se cuenta aparte.</p>` : ''}<p>${row.rounds} ${row.rounds === 1 ? 'reto' : 'retos'} de ${row.students} ${row.students === 1 ? 'estudiante' : 'estudiantes'}.</p><p class="packets-sub">Respuesta</p><ul class="packets-chips">${countChips(row.answers, ANSWER_LABELS, 'tag-')}</ul><p class="packets-sub">Mesa</p><ul class="packets-chips">${countChips(row.constructions, CONSTRUCTION_LABELS, 'tag-mesa-')}</ul>${errors.length ? `<p><strong>Primeras respuestas equivocadas:</strong></p><ul class="packets-errors">${errors.map(([k, n]) => `<li>${CATEGORY_LABELS[k]}: ${n}</li>`).join('')}</ul>${named ? `<p>Pregunta posible para el aula: ${PROMPTS[named[0]]}</p>` : ''}` : '<p>Sin primeras respuestas equivocadas en estos retos.</p>'}</article>`;
    })
    .join('');
  const pairText = `<article class="packets-pairs"><h4>Dos preguntas con las mismas cantidades</h4><p>${pairs['mismo-numero']} ${pairs['mismo-numero'] === 1 ? 'estudiante dio' : 'estudiantes dieron'} el mismo número a las dos preguntas, señal de responder sin leer qué se pregunta. ${pairs.distinto} ${pairs.distinto === 1 ? 'estudiante distinguió' : 'estudiantes distinguieron'} las dos preguntas.${pairs['sin-observacion'] ? ` ${pairs['sin-observacion']} sin observación.` : ''}</p><p class="micro">De ${latest.length} ${latest.length === 1 ? 'estudiante' : 'estudiantes'}, con su última misión.</p></article>`;
  const profiles = withData
    .map((g) => {
      const missions = g.missions.filter((m) => m.completedAt);
      if (!missions.length) return '';
      return `<section class="packets-profile"><h4>${studentName(g.profile, missions.at(-1))}</h4>${missions.slice(-3).reverse().map((s) => sessionHTML(s, true)).join('')}${missions.length > 3 ? `<p class="micro">Se muestran las últimas 3 de ${missions.length} misiones de este perfil.</p>` : ''}</section>`;
    })
    .join('');
  return `<section class="panel project-history packets-teacher"><h2>Misión: paquetes para compartir</h2><p>Cada reto separa la respuesta numérica de la construcción en la mesa. Los recuentos son de retos, no de estudiantes, y usan solo la última misión cerrada de cada estudiante para que nadie pese más por jugar más veces. Una misión que llega con dos códigos se cuenta una vez. Las preguntas orientan la conversación; no son un diagnóstico.</p><div class="packets-reading">${pairText}${cards}</div>${studentTableHTML(latest)}${profiles}</section>`;
}

function hubHTML(state) {
  return `<section class="project-hub packets-hub"><header class="project-hero packets-hero"><span class="eyebrow">MISIÓN · EL TALLER DE LAS IDEAS</span><h1>Preparar paquetes<br>para compartir.</h1><p>Arma paquetes iguales y decide qué pasa con lo que sobra. La misma cantidad puede tener respuestas distintas: depende de lo que pregunta la historia. Cuatro retos, sin reloj ni rivales.</p></header><div class="project-start panel"><label>Nivel de cantidades<select id="packets-level">${MISSION_LEVELS.map((l) => `<option value="${l}" ${l === (state.missionLevel || 1) ? 'selected' : ''}>Nivel ${l}</option>`).join('')}</select></label><button class="primary" data-packets="start">Comenzar la misión</button><p>Los niveles cambian las cantidades. No equivalen a grados escolares.</p></div>${missionProgressHTML(state.missionHistory)}<a class="secondary" href="#taller">Volver a los talleres</a></section>`;
}
function finishHTML(session) {
  const v = missionSummary(session);
  const tiles = [
    `<div><strong>${v.done}</strong><span>historias resueltas</span></div>`,
    v.built ? `<div><strong>${v.built}</strong><span>${v.built === 1 ? 'mesa armada' : 'mesas armadas'} como en la historia</span></div>` : '',
  ].join('');
  return `<section class="project-finish packets-finish"><span class="project-icon" aria-hidden="true">${artIcon('sharing')}</span><span class="eyebrow">MISIÓN COMPLETADA</span><h1>¡Paquetes listos!</h1><p>Resolviste cuatro historias con paquetes iguales y pensaste qué pasa con lo que sobra.</p><div class="project-evidence packets-evidence">${tiles}</div>${missionProgressHTML([session])}<div class="button-row"><button class="primary" data-packets="again">Jugar otra misión</button><a class="secondary" href="#progreso">Ver mi progreso</a><button class="soft-button" data-packets="export">Descargar evidencias</button></div></section>`;
}
export function phaseLabel(record) {
  if (record.phase === 'show') return record.solutionShown ? 'Ármalo en la mesa' : 'Muéstralo en la mesa';
  if (record.phase === 'done') return record.solutionShown ? 'Así se resuelve' : 'Reto resuelto';
  return record.support ? 'Vuelve a intentarlo' : NEUTRAL_PHASE;
}
export function missionHTML(state) {
  const s = state.mission;
  if (!s) return hubHTML(state);
  if (s.completedAt) return finishHTML(s);
  const rounds = missionRounds(s.level, s.seed);
  const round = rounds[s.index];
  const record = s.records[s.index];
  const c = CONTEXTS[round.context];
  const f = facts(round);
  const unit = round.kind === 'sobran' ? c.items : c.boxes;
  const key = `${s.id}:${s.index}`;
  if (draft.key !== key) draft = {key, value: ''};
  const steps = s.records
    .map((r, i) => `<li ${i === s.index ? 'aria-current="step"' : ''} class="${r.phase === 'done' ? 'complete' : ''}"><span aria-hidden="true">${i + 1}</span><span class="sr-only">Reto ${i + 1}: ${r.phase === 'done' ? 'resuelto' : i === s.index ? 'actual' : 'pendiente'}</span></li>`)
    .join('');
  const solution = `<div class="solution-callout packets-solution" tabindex="-1"><span>La respuesta</span><strong>¡${amount(round, f.answer)}!</strong><p>${esc(explain(round))}</p></div>`;
  let body = '';
  if (record.phase === 'answer') {
    body = `<form id="packets-answer" class="packets-answer" novalidate><label for="packets-value">Tu respuesta</label><div class="packets-stepper"><button type="button" class="soft-button" data-packets-step="-1" aria-label="Uno menos">−</button><input id="packets-value" name="value" type="number" inputmode="numeric" min="0" max="99" step="1" value="${esc(draft.value)}" autocomplete="off" aria-describedby="packets-status"><button type="button" class="soft-button" data-packets-step="1" aria-label="Uno más">+</button><span class="packets-unit">${unit}</span></div><button class="primary">Responder</button></form><p id="packets-status" tabindex="-1" class="packets-feedback ${record.support ? 'packets-hint' : ''}" role="status">${esc(notice || (record.support ? answerFeedback(round, record.attempts[0]) : ''))}</p>${
      tableVisible(record)
        ? tableHTML(round, record)
        : '<div class="packets-open"><button class="secondary" data-packets="open">Abrir la mesa de paquetes</button><p class="micro">Puedes responder de memoria o armar los paquetes en la mesa.</p></div>'
    }`;
  } else if (record.phase === 'show') {
    const hint = record.checks.length ? `<p id="packets-status" tabindex="-1" class="packets-feedback packets-hint" role="status">${esc(modelFeedback(round, record.checks.at(-1)))}</p>` : '';
    body = record.solutionShown
      ? `${solution}<p class="packets-feedback packets-next" role="status">Ahora arma esa solución en la mesa y luego presiona «Así queda mi mesa».</p>${tableHTML(round, record)}<div class="packets-check"><button class="primary" data-packets="check">Así queda mi mesa</button></div>${hint}`
      : `<p class="packets-feedback packets-good packets-reward" tabindex="-1" role="status"><span aria-hidden="true">★</span> ¡Sí, ${amount(round, record.attempts.at(-1).value)}! Ahora arma la mesa como en la historia.</p>${tableHTML(round, record)}<div class="packets-check"><button class="primary" data-packets="check">Así queda mi mesa</button></div>${hint}`;
  } else {
    const firstTry = record.attempts.length === 1 && !record.checks.some((k) => !k.correct);
    body = `${
      record.solutionShown
        ? `<section class="project-discovery packets-discovery packets-reward" tabindex="-1" role="status"><h3>¡Mesa lista!</h3><p>${esc(explain(round))}</p>${record.checks.length === 2 && !record.checks[1].correct ? '<p class="micro">La mesa muestra el arreglo que coincide con la historia.</p>' : ''}</section>`
        : `<section class="project-discovery packets-discovery packets-reward ${fresh === 'done' ? 'packets-cheer' : ''}" tabindex="-1" role="status"><h3><span aria-hidden="true">★</span> ${firstTry ? '¡Lo lograste!' : '¡Ahora sí!'}</h3><p>${esc(explain(round))}</p>${record.checks.length === 2 && !record.checks[1].correct ? '<p class="micro">La mesa muestra el arreglo que coincide con la historia.</p>' : ''}</section>`
    }${tableHTML(round, record)}<div class="packets-check"><button class="primary" data-packets="next">${s.index === ROUND_COUNT - 1 ? 'Terminar la misión' : 'Siguiente reto'} <span aria-hidden="true">→</span></button></div>`;
  }
  return `<section class="project-game packets-game"><header class="project-top"><div><span class="eyebrow">MISIÓN · RETO ${s.index + 1} DE ${ROUND_COUNT}</span><h1>Preparar paquetes para compartir</h1></div><a class="soft-button packets-pause" href="#explorar" aria-label="Pausar y guardar la misión">Pausar</a></header><ol class="packets-steps" aria-label="Retos de la misión">${steps}</ol><div class="project-task packets-task"><span class="project-phase">${phaseLabel(record)}</span><div class="project-ask packets-ask"><div><p class="packets-story">${esc(c.story(round.total, round.size))}</p><h2 tabindex="-1" id="packets-question">${esc(question(round))}</h2></div><button type="button" class="soft-button project-listen" data-listen="mission" aria-label="Escuchar la historia y la pregunta">🔊</button></div>${body}</div><p class="micro">Tu ritmo no se puntúa. Abrir la mesa no resta: sirve para pensar con las manos.</p></section>`;
}

export function missionReport(state) {
  return JSON.stringify({schema: MISSION_REPORT_SCHEMA, profile: state.profile, missions: state.missionHistory || []}, null, 2);
}
export function bindMission(root, state, {save, render, download, sound = () => {}}) {
  // C22: the story and the question can be heard.
  root.querySelector('[data-listen="mission"]')?.addEventListener('click', () => {
    const text = [root.querySelector('.packets-story')?.textContent, root.querySelector('#packets-question')?.textContent].filter(Boolean).join(' ');
    if (!narrate(text)) {
      const status = root.querySelector('#packets-status, .packets-feedback');
      if (status) status.textContent = 'Este dispositivo no tiene voz en español. Pide a alguien que te lo lea.';
    }
  });
  // Focus goes to the first usable control in the list, else to the question. A reward is
  // scrolled into view so that it is seen, not only announced.
  const rerender = (...focus) => {
    render();
    fresh = null;
    notice = '';
    const target = focus.map((f) => root.querySelector(f)).find((el) => el && !el.disabled);
    const goal = target || root.querySelector('#packets-question');
    goal?.focus({preventScroll: true});
    // C22: what the child must touch next is brought into view (the table opened below the fold).
    if (target) target.scrollIntoView({block: 'nearest', behavior: 'instant'});
    const reward = root.querySelector('.packets-reward, .packets-solution');
    if (reward && target === reward) reward.scrollIntoView?.({block: 'nearest', behavior: 'instant'});
  };
  const afterAnswer = (record) =>
    record.solutionShown
      ? ['.packets-solution', '.packets-reward']
      : record.phase === 'answer' ? ['#packets-status'] : ['.packets-reward'];
  root.querySelector('#packets-level')?.addEventListener('change', (e) => {
    state.missionLevel = Number(e.target.value);
    save();
  });
  const input = root.querySelector('#packets-value');
  input?.addEventListener('input', () => {
    draft.value = input.value;
  });
  root.querySelectorAll('[data-packets-step]').forEach(button => {
    function step() {
      const n = Math.max(0, Math.min(99, (Number.parseInt(input.value, 10) || 0) + Number(button.dataset.packetsStep)));
      input.value = String(n);
      draft.value = input.value;
    }
    button.style.touchAction = 'none';
    let touch = null;
    let handledTouch = false;
    button.addEventListener('pointerdown', event => {
      if (!event.isPrimary) return;
      handledTouch = false;
      touch = event.pointerType === 'touch' ? event.pointerId : null;
    });
    button.addEventListener('pointercancel', () => { touch = null; });
    button.addEventListener('pointerup', event => {
      if (event.pointerId !== touch) return;
      touch = null;
      handledTouch = true;
      if (button.contains(document.elementFromPoint(event.clientX, event.clientY))) step();
    });
    button.addEventListener('click', event => {
      // El clic de compatibilidad puede llegar sin pointerType en una WebView.
      if (event.detail === 0 || !handledTouch) step();
      handledTouch = false;
    });
  });
  root.querySelector('#packets-answer')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    const value = /^\d{1,2}$/.test(text) ? Number(text) : NaN;
    const record = state.mission.records[state.mission.index];
    if (!Number.isInteger(value)) notice = 'Escribe un número del 0 al 99.';
    else if (record.attempts.some((a) => a.value === value)) notice = 'Ese número ya lo probaste. Mira la mesa y prueba otro.';
    else if (applyMissionAction(state.mission, {type: 'answer', value})) {
      const after = state.mission.records[state.mission.index];
      const correct = after.attempts.at(-1).category === 'correct';
      sound(correct);
      if (after.phase === 'done' && correct) fresh = 'done';
      draft.value = '';
      save();
      return rerender(...afterAnswer(after));
    }
    rerender('#packets-status');
  });
  root.querySelectorAll('[data-packets]').forEach((b) =>
    b.addEventListener('click', () => {
      const type = b.dataset.packets;
      if (type === 'start') {
        state.mission = newMission(state.missionLevel || 1, crypto.getRandomValues(new Uint32Array(1))[0]);
        state.mission.enrollment = normalizeEnrollment(state.enrollment);
        save();
        rerender();
        return window.scrollTo({top: 0, left: 0, behavior: 'instant'});
      }
      if (type === 'again') {
        // Back to the hub, where the level can be chosen again.
        state.mission = null;
        save();
        rerender('#packets-level');
        return window.scrollTo({top: 0, left: 0, behavior: 'instant'});
      }
      if (type === 'export') return download('sendero-misiones.json', missionReport(state), 'application/json');
      if (!applyMissionAction(state.mission, {type})) return;
      const record = state.mission.records[state.mission.index];
      if (type === 'check') {
        const ok = record.checks.at(-1)?.correct;
        sound(!!ok);
        if (ok) fresh = 'done';
      } else fresh = type;
      if (state.mission.completedAt) {
        state.missionHistory ??= [];
        if (!state.missionHistory.some((s) => s.id === state.mission.id)) state.missionHistory.push(structuredClone(state.mission));
      }
      save();
      const focus = {
        open: ['[data-packets="fill"]'],
        fill: ['[data-packets="fill"]', '[data-packets="partial"]', '[data-packets="check"]', '#packets-value'],
        partial: ['[data-packets="check"]', '#packets-value', '[data-packets="undo"]'],
        undo: ['[data-packets="undo"]', '[data-packets="fill"]'],
        check: record.phase === 'done' ? ['.packets-reward'] : ['#packets-status', '[data-packets="undo"]'],
        next: [],
      }[type] || [];
      rerender(...focus);
      if (type === 'next') window.scrollTo({top: 0, left: 0, behavior: 'instant'});
    }),
  );
}
