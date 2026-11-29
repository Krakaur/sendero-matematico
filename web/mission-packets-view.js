import {artIcon} from './art.js';
import {normalizeEnrollment} from './enrollment.js';
import {
  CONTEXTS,
  ROLES,
  ROUND_COUNT,
  MISSION_LEVELS,
  MISSION_REPORT_SCHEMA,
  CATEGORY_LABELS,
  ANSWER_LABELS,
  CONSTRUCTION_LABELS,
  newMission,
  missionRounds,
  facts,
  looseItems,
  tableVisible,
  applyMissionAction,
  roundEvidence,
  missionSummary,
  missionReading,
} from './mission-packets.js';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const dots = (n) => Array.from({length: n}, (_, i) => `<i style="--i:${i}" aria-hidden="true"></i>`).join('');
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
      return `Con ${v} ${c.boxes} caben ${v * round.size} ${c.items}, y ${c.allMust}.${tail}`;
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
    default:
      return `Todavía no coincide con la historia.${tail}`;
  }
}
export function modelFeedback(round, model) {
  const c = CONTEXTS[round.context];
  if (model.full < facts(round).q) return c.more;
  if (round.kind === 'todos' && looseItems(round, model)) return `Quedan ${c.items} sin ${c.box}, y ${c.allMust}.`;
  if (model.partial) return `${c.onePartial} La pregunta habla de ${c.boxes} ${c.full}.`;
  return 'Todavía no coincide con la historia.';
}

function tableHTML(round, record) {
  const c = CONTEXTS[round.context];
  const m = record.model;
  const loose = looseItems(round, m);
  const locked = record.phase === 'done';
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
  return `<section class="packets-table packets-${round.context}" aria-label="Mesa de paquetes"><div class="packets-tray"><p><span>${cap(c.items)} sin ${c.box}</span><strong>${loose}</strong></p><div class="packets-loose ${fresh === 'undo' ? 'packets-back' : ''}" role="img" aria-label="${loose} ${c.items} sin ${c.box}">${dots(loose)}</div></div><div class="packets-row" role="img" aria-label="${esc(modelText(round, m))}">${packets.join('') || `<p class="packets-empty">Aquí aparecerán ${c.theBoxes}.</p>`}</div><p class="packets-count" role="status">${cap(c.boxes)} ${c.full}: <strong>${m.full}</strong>${m.partial ? ` · 1 ${c.box} ${c.partial} con <strong>${m.partial}</strong> ${m.partial === 1 ? c.item : c.items}` : ''}</p>${
    locked
      ? ''
      : `<div class="packets-actions"><button class="primary" data-packets="fill" ${loose >= round.size && !m.partial ? '' : 'disabled'}>${c.fill} <span>(${round.size})</span></button>${loose > 0 && loose < round.size && !m.partial ? `<button class="secondary" data-packets="partial">${partialLabel}</button>` : ''}<button class="soft-button" data-packets="undo" ${m.full || m.partial ? '' : 'disabled'}>Deshacer</button></div>`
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
    solution: 'Se mostró la solución',
    check: 'Presentó su mesa',
    'model-shown': 'Se mostró el arreglo que coincide con la historia',
  }[e.type];
}
function roundRecordHTML(round, record, i) {
  const c = CONTEXTS[round.context];
  const e = roundEvidence(round, record);
  const f = facts(round);
  const attempts = record.attempts
    .map((a, n) => `<li><strong>${n ? 'Después de la orientación' : a.opened ? 'Primera respuesta, con la mesa abierta' : 'Primera respuesta, sin abrir la mesa'}: ${a.value}.</strong> ${CATEGORY_LABELS[a.category]}. Mesa en ese momento — ${esc(modelText(round, a.model))}.</li>`)
    .join('');
  const checks = record.checks
    .map((k, n) => `<li>Mesa presentada ${n + 1}: ${esc(modelText(round, k))} — ${k.correct ? 'coincide con la historia' : 'no coincide con la historia'}.</li>`)
    .join('');
  return `<details class="project-record packets-record"><summary>Reto ${i + 1} · ${ROLES[round.role]} · <span class="packets-tag tag-${e.answer}">${ANSWER_LABELS[e.answer]}</span></summary><p><strong>Historia:</strong> ${esc(c.story(round.total, round.size))} ${esc(c.ask[round.kind])}</p><p><strong>Respuesta esperada:</strong> ${amount(round, f.answer)}. Arreglo que coincide — ${esc(modelText(round, f.model))}.</p>${attempts ? `<ol>${attempts}</ol>` : '<p>Sin respuesta registrada; no permite concluir que no hubo trabajo.</p>'}<p><strong>Construcción:</strong> ${CONSTRUCTION_LABELS[e.construction]}.</p>${checks ? `<ol>${checks}</ol>` : ''}${record.solutionShown ? '<p>Se mostró la solución después de dos respuestas.</p>' : ''}<details><summary>Secuencia de acciones (${record.events.length})</summary><ol class="packets-events">${record.events.map((ev) => `<li>${esc(eventText(round, ev))}</li>`).join('')}</ol></details></details>`;
}
function sessionHTML(session) {
  const rounds = missionRounds(session.level, session.seed);
  const chips = session.records
    .map((record, i) => {
      const e = roundEvidence(rounds[i], record);
      return `<li class="packets-tag tag-${e.answer}"><span>Reto ${i + 1}</span> ${ANSWER_LABELS[e.answer]}</li>`;
    })
    .join('');
  return `<article><strong>Preparar paquetes para compartir · Nivel ${session.level}</strong><p class="micro">Sesión: ${esc(session.id)} · Inicio: ${esc(session.startedAt)} · Cierre: ${esc(session.completedAt || 'pendiente')}</p><ul class="packets-chips">${chips}</ul><details><summary>Ver respuestas, mesa y acciones por reto</summary>${session.records.map((record, i) => roundRecordHTML(rounds[i], record, i)).join('')}</details></article>`;
}
export function missionProgressHTML(history = []) {
  if (!history.length) return '';
  const last = history.slice(-6).reverse();
  return `<section class="panel project-history packets-history"><h2>Misión: paquetes para compartir</h2><p>La respuesta y la construcción en la mesa se muestran por separado. «Con la mesa» significa que se abrió antes de responder; no es un error.</p>${history.length > 6 ? `<p class="micro">Se muestran las últimas 6 de ${history.length} misiones; las anteriores se conservan.</p>` : ''}${last.map(sessionHTML).join('')}<p class="micro">Describe esta misión; no acredita dominio general de la división.</p></section>`;
}

const READING = [
  ['todos', 'Lo que sobra obliga a usar otro recipiente'],
  ['completos', 'Lo que sobra no completa otro recipiente'],
  ['sobran', 'La respuesta es lo que sobra'],
  ['exacto', 'No sobra nada'],
];
const PROMPTS = {
  'quotient-only': '«¿Dónde viaja lo que sobra?»',
  'rounded-up': '«¿Ese último recipiente está lleno?»',
  'remainder-as-answer': '«¿Qué cuenta ese número: recipientes o cosas?»',
  'quotient-as-remainder': '«¿Qué cuenta ese número: recipientes o cosas?»',
  complement: '«¿Cuántas quedaron fuera y cuántas faltarían para otro?»',
  'added-one': '«¿Sobró algo después de llenar?»',
};
// Teacher view: group reading first, then each profile down to the single action.
export function missionTeacherHTML(groups = []) {
  const withData = groups.filter((g) => g.missions.length);
  if (!withData.length) return '';
  const reading = missionReading(withData);
  const cards = READING.filter(([key]) => reading[key])
    .map(([key, title]) => {
      const row = reading[key];
      const errors = Object.entries(row.errors).sort((a, b) => b[1] - a[1]);
      const named = errors.find(([key]) => PROMPTS[key]);
      return `<article><h4>${title}</h4><p>${row.rounds} ${row.rounds === 1 ? 'reto cerrado' : 'retos cerrados'} de ${row.profiles} ${row.profiles === 1 ? 'perfil' : 'perfiles'}.</p><ul class="packets-chips"><li class="packets-tag tag-independiente"><span>${row.independiente}</span> sin ayuda</li><li class="packets-tag tag-con-mesa"><span>${row['con-mesa']}</span> con la mesa</li><li class="packets-tag tag-tras-revision"><span>${row['tras-revision']}</span> tras revisar</li><li class="packets-tag tag-no-resuelto"><span>${row['no-resuelto']}</span> no resueltos</li></ul>${errors.length ? `<p><strong>Primeras respuestas equivocadas:</strong></p><ul class="packets-errors">${errors.map(([key, n]) => `<li>${CATEGORY_LABELS[key]}: ${n}</li>`).join('')}</ul>${named ? `<p>Pregunta posible para el aula: ${PROMPTS[named[0]]}</p>` : ''}` : '<p>Sin primeras respuestas equivocadas en estos retos.</p>'}</article>`;
    })
    .join('');
  const profiles = withData
    .map((g) => {
      const e = g.missions.at(-1)?.enrollment;
      const school = e ? [e.listNumber && `Lista ${e.listNumber}`, e.grade, e.group && `grupo ${e.group}`].filter(Boolean).map((x) => esc(String(x))) : [];
      const code = esc(g.profile.slice(0, 8).toUpperCase());
      return `<section class="packets-profile"><h4>${school.length ? `${school.join(' · ')} · código ${code}` : `Perfil ${code}`}</h4>${g.missions.slice(-3).reverse().map(sessionHTML).join('')}${g.missions.length > 3 ? `<p class="micro">Se muestran las últimas 3 de ${g.missions.length} misiones de este perfil.</p>` : ''}</section>`;
    })
    .join('');
  return `<section class="panel project-history packets-teacher"><h2>Misión: paquetes para compartir</h2><p>Cada reto separa la respuesta numérica de la construcción en la mesa. Los recuentos son de retos cerrados, no de estudiantes. Las preguntas orientan la conversación; no son un diagnóstico.</p><div class="packets-reading">${cards}</div>${profiles}</section>`;
}

function hubHTML(state) {
  return `<section class="project-hub packets-hub"><header class="project-hero packets-hero"><span class="eyebrow">MISIÓN · EL TALLER DE LAS IDEAS</span><h1>Preparar paquetes<br>para compartir.</h1><p>Arma paquetes iguales y decide qué pasa con lo que sobra. La misma cantidad puede tener respuestas distintas: depende de lo que pregunta la historia. Cuatro retos, sin reloj ni rivales.</p></header><div class="project-start panel"><label>Nivel de cantidades<select id="packets-level">${MISSION_LEVELS.map((l) => `<option value="${l}" ${l === (state.missionLevel || 1) ? 'selected' : ''}>Nivel ${l}</option>`).join('')}</select></label><button class="primary" data-packets="start">Comenzar la misión</button><p>Los niveles cambian las cantidades. No equivalen a grados escolares.</p></div>${missionProgressHTML(state.missionHistory)}<a class="secondary" href="#taller">Volver a los talleres</a></section>`;
}
function finishHTML(session) {
  const v = missionSummary(session);
  return `<section class="project-finish packets-finish"><span class="project-icon" aria-hidden="true">${artIcon('sharing')}</span><span class="eyebrow">MISIÓN COMPLETADA</span><h1>¡Paquetes listos!</h1><p>Resolviste cuatro historias con paquetes iguales.</p><div class="project-evidence packets-evidence"><div><strong>${v.independiente}/${ROUND_COUNT}</strong><span>Respondidos sin ayuda al primer intento</span></div><div><strong>${v['con-mesa']}</strong><span>Respondidos al primer intento con la mesa</span></div><div><strong>${v['tras-revision']}</strong><span>Resueltos después de revisar</span></div></div>${missionProgressHTML([session])}<div class="button-row"><button class="primary" data-packets="again">Jugar otra misión</button><a class="secondary" href="#progreso">Ver mi progreso</a><button class="soft-button" data-packets="export">Descargar evidencias</button></div></section>`;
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
  const phase = record.phase === 'show'
    ? 'Muéstralo en la mesa'
    : record.phase === 'done'
      ? record.solutionShown ? 'Así se resuelve' : 'Reto resuelto'
      : record.support ? 'Vuelve a intentarlo' : ROLES[round.role];
  const steps = s.records
    .map((r, i) => `<li ${i === s.index ? 'aria-current="step"' : ''} class="${r.phase === 'done' ? 'complete' : ''}"><span aria-hidden="true">${i + 1}</span><span class="sr-only">Reto ${i + 1}: ${r.phase === 'done' ? 'resuelto' : i === s.index ? 'actual' : 'pendiente'}</span></li>`)
    .join('');
  let body = '';
  if (record.phase === 'answer') {
    body = `<form id="packets-answer" class="packets-answer" novalidate><label for="packets-value">Tu respuesta</label><div class="packets-stepper"><button type="button" class="soft-button" data-packets-step="-1" aria-label="Uno menos">−</button><input id="packets-value" name="value" type="number" inputmode="numeric" min="0" max="99" step="1" value="${esc(draft.value)}" autocomplete="off" aria-describedby="packets-status"><button type="button" class="soft-button" data-packets-step="1" aria-label="Uno más">+</button><span class="packets-unit">${unit}</span></div><button class="primary">Responder</button></form><p id="packets-status" class="packets-feedback ${record.support ? 'packets-hint' : ''}" role="status">${esc(notice || (record.support ? answerFeedback(round, record.attempts[0]) : ''))}</p>${
      tableVisible(record)
        ? tableHTML(round, record)
        : '<div class="packets-open"><button class="secondary" data-packets="open">Abrir la mesa de paquetes</button><p class="micro">Puedes responder de memoria o armar los paquetes en la mesa.</p></div>'
    }`;
  } else if (record.phase === 'show') {
    body = `<p class="packets-feedback packets-good" role="status">¡Sí, ${amount(round, record.attempts.at(-1).value)}! Ahora arma la mesa como en la historia.</p>${tableHTML(round, record)}<div class="packets-check"><button class="primary" data-packets="check">Así queda mi mesa</button></div>${record.checks.length ? `<p class="packets-feedback packets-hint" role="status">${esc(modelFeedback(round, record.checks.at(-1)))}</p>` : ''}`;
  } else {
    const firstTry = record.attempts.length === 1 && !record.checks.some((k) => !k.correct);
    body = `${
      record.solutionShown
        ? `<div class="solution-callout packets-solution" tabindex="-1"><span>La respuesta</span><strong>¡${amount(round, f.answer)}!</strong><p>${esc(explain(round))}</p></div>`
        : `<section class="project-discovery packets-discovery ${fresh === 'done' ? 'packets-cheer' : ''}" role="status"><h3>${firstTry ? '¡Lo lograste!' : '¡Ahora sí!'}</h3><p>${esc(explain(round))}</p>${record.checks.length === 2 && !record.checks[1].correct ? '<p class="micro">La mesa muestra el arreglo que coincide con la historia.</p>' : ''}</section>`
    }${tableHTML(round, record)}<div class="packets-check"><button class="primary" data-packets="next">${s.index === ROUND_COUNT - 1 ? 'Terminar la misión' : 'Siguiente reto'} <span aria-hidden="true">→</span></button></div>`;
  }
  return `<section class="project-game packets-game"><header class="project-top"><div><span class="eyebrow">MISIÓN · RETO ${s.index + 1} DE ${ROUND_COUNT}</span><h1>Preparar paquetes para compartir</h1></div><a class="soft-button" href="#explorar">Pausar y guardar</a></header><ol class="packets-steps" aria-label="Retos de la misión">${steps}</ol><div class="project-task packets-task"><span class="project-phase">${phase}</span><p class="packets-story">${esc(c.story(round.total, round.size))}</p><h2 tabindex="-1" id="packets-question">${esc(c.ask[round.kind])}</h2>${body}</div><p class="micro">Tu ritmo no se puntúa. Abrir la mesa no resta: sirve para pensar con las manos.</p></section>`;
}

export function missionReport(state) {
  return JSON.stringify({schema: MISSION_REPORT_SCHEMA, profile: state.profile, missions: state.missionHistory || []}, null, 2);
}
export function bindMission(root, state, {save, render, download, sound = () => {}}) {
  // Focus goes to the first usable control in the list, else to the question.
  const rerender = (...focus) => {
    render();
    fresh = null;
    notice = '';
    const target = focus.map((f) => root.querySelector(f)).find((el) => el && !el.disabled);
    (target || root.querySelector('#packets-question'))?.focus({preventScroll: true});
  };
  const afterAnswer = (record) =>
    record.phase === 'done'
      ? record.solutionShown ? ['.packets-solution'] : ['[data-packets="next"]']
      : record.phase === 'show' ? ['[data-packets="fill"]', '[data-packets="check"]'] : ['#packets-value'];
  root.querySelector('#packets-level')?.addEventListener('change', (e) => {
    state.missionLevel = Number(e.target.value);
    save();
  });
  const input = root.querySelector('#packets-value');
  input?.addEventListener('input', () => {
    draft.value = input.value;
  });
  root.querySelectorAll('[data-packets-step]').forEach((b) =>
    b.addEventListener('click', () => {
      const n = Math.max(0, Math.min(99, (Number.parseInt(input.value, 10) || 0) + Number(b.dataset.packetsStep)));
      input.value = String(n);
      draft.value = input.value;
    }),
  );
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
    rerender('#packets-value');
  });
  root.querySelectorAll('[data-packets]').forEach((b) =>
    b.addEventListener('click', () => {
      const type = b.dataset.packets;
      if (type === 'start' || type === 'again') {
        state.mission = newMission(state.missionLevel || 1, crypto.getRandomValues(new Uint32Array(1))[0]);
        state.mission.enrollment = normalizeEnrollment(state.enrollment);
        save();
        rerender();
        return window.scrollTo(0, 0);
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
        check: record.phase === 'done' ? ['[data-packets="next"]'] : ['[data-packets="undo"]', '[data-packets="fill"]'],
        next: [],
      }[type] || [];
      rerender(...focus);
      if (type === 'next') window.scrollTo(0, 0);
    }),
  );
}
