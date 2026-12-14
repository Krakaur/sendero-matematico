import {interpolarInterfaz} from './interfaz-html.js';
import {missionPacketsView as textoUI, missionPacketsViewHTML as rotulosUI} from './interfaz-es-juegos.js';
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
  const tail = textoUI.usaLaMesaParaComprobarlo;
  switch (attempt.category) {
    case 'quotient-only':
      return `Con ${v} ${c.boxes} caben ${v * round.size} ${c.items}, pero hay ${round.total}.${tail}`;
    case 'rounded-up':
      return `${c.notFull} La pregunta pide ${c.boxes} ${c.full}.${tail}`;
    case 'remainder-as-answer':
      return interpolarInterfaz(textoUI.eseNumeroEsLoQueSobraLaPreguntaPide, `${c.boxes}`, `${tail}`);
    case 'quotient-as-remainder':
      return interpolarInterfaz(textoUI.eseNumeroCuentaLaPreguntaPide, `${c.boxes}`, `${c.items}`, `${tail}`);
    case 'complement':
      return interpolarInterfaz(textoUI.esoEsLoQueFaltaParaCompletarLaPregunta, `${c.otherBox}`, `${c.box}`, `${tail}`);
    case 'added-one':
      return `Revisa si de verdad sobra algo.${tail}`;
    case 'story-number':
      return interpolarInterfaz(textoUI.eseNumeroYaApareceEnLaHistoriaVuelveA, `${tail}`);
    default:
      return interpolarInterfaz(textoUI.todaviaNoCoincideConLaHistoria, `${tail}`);
  }
}
export function modelFeedback(round, model) {
  const c = CONTEXTS[round.context];
  if (model.full < facts(round).q) return c.more;
  if (round.kind === 'todos' && looseItems(round, model)) return `Quedan ${c.items} sin ${c.box}, y ${c.allMust}.`;
  return textoUI.todaviaNoCoincideConLaHistoria2;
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
    ? `Poner ${c.feminine ? rotulosUI.laUltima : rotulosUI.elUltimo} en ${c.otherBox}`
    : `Poner ${c.feminine ? 'las' : 'los'} ${loose} que quedan en ${c.otherBox}`;
  const on = (ok) => (ok && room ? '' : 'disabled');
  return `<section class="packets-table packets-${round.context}" aria-label="${rotulosUI.mesaDePaquetes}"><div class="packets-tray"><p><span>${cap(c.items)} sin ${c.box}</span><strong>${loose}</strong></p><div class="packets-loose ${fresh === 'undo' ? 'packets-back' : ''}" role="img" aria-label="${loose} ${loose === 1 ? c.item : c.items} sin ${c.box}">${dots(loose)}</div></div><div class="packets-row" role="img" aria-label="${esc(modelText(round, m))}">${packets.join('') || `<p class="packets-empty">${interpolarInterfaz(rotulosUI.aquiApareceran, `${c.theBoxes}`)}</p>`}</div><p class="packets-count" role="status">${cap(c.boxes)} ${c.full}: <strong>${m.full}</strong>${m.partial ? ` · 1 ${c.box} ${c.partial} con <strong>${m.partial}</strong> ${m.partial === 1 ? c.item : c.items}` : ''}</p>${
    locked
      ? ''
      : `<div class="packets-actions"><button class="primary" data-packets="fill" ${on(loose >= round.size && !m.partial)}>${c.fill} <span>(${round.size})</span></button>${loose > 0 && loose < round.size && !m.partial ? `<button class="secondary" data-packets="partial" ${on(true)}>${partialLabel}</button>` : ''}<button class="soft-button" data-packets="undo" ${on(m.full || m.partial)}>${rotulosUI.deshacer}</button></div>${room ? '' : `<p class="micro">${rotulosUI.laMesaYaGuardoMuchosMovimientosRespondeO}</p>`}`
  }</section>`;
}

function eventText(round, e) {
  const c = CONTEXTS[round.context];
  return {
    open: textoUI.abrioLaMesaDePaquetes,
    fill: `${c.fill} (${round.size} ${c.items})`,
    partial: `Puso lo que quedaba en ${c.otherBox}`,
    undo: textoUI.deshizoElUltimoPaso,
    answer: interpolarInterfaz(textoUI.respondio, `${e.value}`),
    support: textoUI.recibioUnaOrientacionYSeAbrioLaMesa,
    solution: textoUI.seMostroLaSolucionYSePidioArmarlaEn,
    check: textoUI.presentoSuMesa,
    'model-shown': textoUI.seMostroElArregloQueCoincideConLaHistoria,
  }[e.type];
}
const AFTER_EXPLANATION = textoUI.llegaDespuesDelRetoConLasMismasCantidadesCuya;
function roundRecordHTML(round, record, i, teacher) {
  const c = CONTEXTS[round.context];
  const e = roundEvidence(round, record);
  const f = facts(round);
  const attempts = record.attempts
    .map((a, n) => `<li><strong>${n ? rotulosUI.despuesDeLaOrientacion : a.opened ? rotulosUI.primeraRespuestaConLaMesaAbierta : rotulosUI.primeraRespuestaSinAbrirLaMesa}: ${a.value}.</strong> ${CATEGORY_LABELS[a.category]}. Mesa en ese momento — ${esc(modelText(round, a.model))}.</li>`)
    .join('');
  const checks = record.checks
    .map((k, n) => `<li>Mesa presentada ${n + 1}: ${esc(modelText(round, k))} — ${k.correct ? rotulosUI.coincideConLaHistoria : rotulosUI.noCoincideConLaHistoria}.</li>`)
    .join('');
  const role = teacher ? ` · ${ROLES[round.role]}` : '';
  return `<details class="project-record packets-record"><summary>${interpolarInterfaz(rotulosUI.reto, `${i + 1}`, `${role}`)}<span class="packets-tag tag-${e.answer}">${ANSWER_LABELS[e.answer]}</span></summary>${teacher && round.role === 'misma-cantidad' ? `<p class="packets-note">${AFTER_EXPLANATION}</p>` : ''}<p><strong>${rotulosUI.historia}</strong> ${esc(c.story(round.total, round.size))} ${esc(question(round))}</p><p><strong>${rotulosUI.respuestaEsperada}</strong> ${amount(round, f.answer)}. Arreglo que coincide — ${esc(modelText(round, f.model))}.</p>${attempts ? `<ol>${attempts}</ol>` : `<p>${rotulosUI.sinRespuestaRegistradaNoPermiteConcluirQueNo}</p>`}<p><strong>${rotulosUI.construccion}</strong> ${CONSTRUCTION_LABELS[e.construction]}${e.arrangement ? ` (arreglo presentado: ${ARRANGEMENT_LABELS[e.arrangement]})` : ''}.</p>${checks ? `<ol>${checks}</ol>` : ''}${record.solutionShown ? `<p>${rotulosUI.seMostroLaSolucionDespuesDeDosRespuestas}</p>` : ''}<details><summary>Secuencia de acciones (${record.events.length})</summary><ol class="packets-events">${record.events.map((ev) => `<li>${esc(eventText(round, ev))}</li>`).join('')}</ol></details></details>`;
}
function sessionHTML(session, teacher = false) {
  const rounds = missionRounds(session.level, session.seed);
  const chips = session.records
    .map((record, i) => {
      const e = roundEvidence(rounds[i], record);
      return `<li class="packets-tag tag-${e.answer}"><span>${interpolarInterfaz(rotulosUI.reto2, `${i + 1}`)}</span> ${ANSWER_LABELS[e.answer]}</li>`;
    })
    .join('');
  const pair = teacher ? sameQuantityPair(session) : null;
  return `<article><strong>${interpolarInterfaz(rotulosUI.prepararPaquetesParaCompartirNivel, `${session.level}`)}</strong><p class="micro">${interpolarInterfaz(rotulosUI.sesionInicioCierre, `${esc(session.id)}`, `${esc(session.startedAt)}`, `${esc(session.completedAt || 'pendiente')}`)}</p><ul class="packets-chips">${chips}</ul>${pair ? `<p class="packets-note"><strong>${rotulosUI.mismasCantidadesOtraPregunta}</strong> ${PAIR_LABELS[pair.status]}${pair.status === 'sin-observacion' ? '' : interpolarInterfaz(rotulosUI.retosYRespondioYSeEsperabaY, `${pair.rounds[0] + 1}`, `${pair.rounds[1] + 1}`, `${pair.values[0]}`, `${pair.values[1]}`, `${pair.expected[0]}`, `${pair.expected[1]}`)}.</p>` : ''}<details><summary>${rotulosUI.verRespuestasMesaYAccionesPorReto}</summary>${session.records.map((record, i) => roundRecordHTML(rounds[i], record, i, teacher)).join('')}</details></article>`;
}
export function missionProgressHTML(history = []) {
  if (!history.length) return '';
  const last = history.slice(-6).reverse();
  return `<section class="panel project-history packets-history"><h2>${rotulosUI.misionPaquetesParaCompartir}</h2><p>${rotulosUI.laRespuestaYLaConstruccionEnLaMesa}</p>${history.length > 6 ? `<p class="micro">${interpolarInterfaz(rotulosUI.seMuestranLasUltimas6DeMisionesLasAnteriores, `${history.length}`)}</p>` : ''}${last.map((s) => sessionHTML(s)).join('')}<p class="micro">${rotulosUI.describeEstaMisionNoAcreditaDominioGeneralDe}</p></section>`;
}

const READING = [
  ['todos', 'Con resto: lo que sobra obliga a usar otro recipiente'],
  ['completos', 'Con resto: se cuentan solo los recipientes llenos'],
  ['sobran', textoUI.conRestoLaRespuestaEsLoQueSobra],
  ['exacto', 'Sin resto'],
  ['misma-cantidad', 'Mismas cantidades, otra pregunta'],
];
const COLUMNS = [
  ['completos', textoUI.cuantosLlenosConResto],
  ['todos', textoUI.cuantosParaQueQuepaTodoConResto],
  ['sobran', textoUI.cuantosSobranConResto],
  ['exacto', 'Sin resto'],
  ['misma-cantidad', 'Mismas cantidades, otra pregunta'],
];
const KIND_NAMES = {completos: textoUI.cuantosLlenos, todos: textoUI.cuantosParaQueQuepaTodo, sobran: textoUI.cuantosSobran};
const PROMPTS = {
  'quotient-only': textoUI.dondeVaLoQueSobra,
  'rounded-up': textoUI.eseUltimoRecipienteEstaLleno,
  'remainder-as-answer': textoUI.queCuentaEseNumeroRecipientesOCosas,
  'quotient-as-remainder': textoUI.queCuentaEseNumeroRecipientesOCosas,
  complement: textoUI.cuantasQuedaronFueraYCuantasFaltarianParaOtro,
  'added-one': textoUI.sobroAlgoDespuesDeLlenar,
  'story-number': textoUI.queCuentaEseNumeroDeLaHistoriaYQue,
};
const SHORT_CONSTRUCTION = {
  coincide: 'mesa coincide',
  ajustada: textoUI.mesaAjustadaTrasOrientacion,
  'tras-solucion': textoUI.armoLaSolucionMostrada,
  'no-coincide': textoUI.seMostroElArreglo,
  'sin-observacion': textoUI.sinConstruccionObservada,
};
function studentName(profile, mission) {
  const e = mission?.enrollment;
  const school = e ? [e.listNumber && `Lista ${e.listNumber}`, e.grade, e.group && interpolarInterfaz(textoUI.grupo, `${e.group}`)].filter(Boolean).map((x) => esc(String(x))) : [];
  const code = esc(profile.slice(0, 8).toUpperCase());
  return school.length ? interpolarInterfaz(textoUI.codigo, `${school.join(' · ')}`, `${code}`) : interpolarInterfaz(textoUI.codigo2, `${code}`);
}
function cellHTML(round, record, i) {
  const e = roundEvidence(round, record);
  const kind = round.role === 'misma-cantidad' ? `<span class="micro">${KIND_NAMES[round.kind]}${facts(round).r ? '' : rotulosUI.sinResto}</span>` : '';
  return `<div class="packets-cell"><span>${interpolarInterfaz(rotulosUI.retoDio, `${i + 1}`)}<strong>${e.firstValue ?? '—'}</strong> · esperado ${e.expected}</span>${kind}<span class="packets-tag tag-${e.answer}">${ANSWER_LABELS[e.answer]}</span><span class="micro">${SHORT_CONSTRUCTION[e.construction]}</span></div>`;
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
          ? `<span class="packets-tag tag-pair-${pair.status}">${pair.status === 'mismo-numero' ? interpolarInterfaz(rotulosUI.mismoNumeroEnLosDosRetos, `${pair.values[0]}`) : interpolarInterfaz(rotulosUI.numerosDistintosY, `${pair.values[0]}`, `${pair.values[1]}`)}</span>`
          : '';
        return `<td>${body || `<span class="micro">${rotulosUI.sinRetoDeEsteTipo}</span>`}${extra}</td>`;
      }).join('');
      return `<tr><th scope="row">${studentName(profile, mission)}<span class="micro">Nivel ${mission.level}</span></th>${cells}</tr>`;
    })
    .join('');
  return `<h3>${rotulosUI.perfilesYTiposDePregunta}</h3><p class="micro">${rotulosUI.ultimaMisionTerminadaDeCadaPerfilCadaCelda}</p><div class="packets-table-wrap" tabindex="0" role="region" aria-label="${rotulosUI.tablaDePerfilesPorTipoDePreguntaSe}"><table class="packets-matrix"><thead><tr><th scope="col">${rotulosUI.perfil}</th>${COLUMNS.map(([, title]) => `<th scope="col">${title}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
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
      return `<article><h4>${title}</h4>${key === 'misma-cantidad' ? `<p class="micro">${AFTER_EXPLANATION} Se cuenta aparte.</p>` : ''}<p>${row.rounds} ${row.rounds === 1 ? rotulosUI.reto3 : 'retos'} de ${row.students} ${row.students === 1 ? 'perfil' : 'perfiles'}.</p><p class="packets-sub">${rotulosUI.respuesta}</p><ul class="packets-chips">${countChips(row.answers, ANSWER_LABELS, 'tag-')}</ul><p class="packets-sub">${rotulosUI.mesa}</p><ul class="packets-chips">${countChips(row.constructions, CONSTRUCTION_LABELS, 'tag-mesa-')}</ul>${errors.length ? `<p><strong>${rotulosUI.primerasRespuestasEquivocadas}</strong></p><ul class="packets-errors">${errors.map(([k, n]) => `<li>${CATEGORY_LABELS[k]}: ${n}</li>`).join('')}</ul>${named ? `<p>${interpolarInterfaz(rotulosUI.preguntaPosibleParaElAula, `${PROMPTS[named[0]]}`)}</p>` : ''}` : `<p>${rotulosUI.sinPrimerasRespuestasEquivocadasEnEstosRetos}</p>`}</article>`;
    })
    .join('');
  const pairText = `<article class="packets-pairs"><h4>${rotulosUI.dosPreguntasConLasMismasCantidades}</h4><p>${interpolarInterfaz(rotulosUI.perfilesConElMismoNumeroEnLasDosPrimeras, `${pairs['mismo-numero']}`, `${pairs.distinto}`, `${pairs['sin-observacion'] ? interpolarInterfaz(rotulosUI.sinObservacion, `${pairs['sin-observacion']}`) : ''}`)}</p><p class="micro">${interpolarInterfaz(rotulosUI.deConMisionTerminada, `${latest.length}`, `${latest.length === 1 ? 'perfil' : 'perfiles'}`)}</p></article>`;
  const profiles = withData
    .map((g) => {
      const missions = g.missions.filter((m) => m.completedAt);
      if (!missions.length) return '';
      return `<section class="packets-profile"><h4>${studentName(g.profile, missions.at(-1))}</h4>${missions.slice(-3).reverse().map((s) => sessionHTML(s, true)).join('')}${missions.length > 3 ? `<p class="micro">${interpolarInterfaz(rotulosUI.seMuestranLasUltimas3DeMisionesDeEste, `${missions.length}`)}</p>` : ''}</section>`;
    })
    .join('');
  return `<section class="panel project-history packets-teacher"><h2>${rotulosUI.misionPaquetesParaCompartir}</h2><p>${rotulosUI.cadaRetoSeparaLaRespuestaNumericaDeLa}</p><div class="packets-reading">${pairText}${cards}</div>${studentTableHTML(latest)}${profiles}</section>`;
}

function hubHTML(state) {
  return `<section class="project-hub packets-hub"><header class="project-hero packets-hero"><span class="eyebrow">${rotulosUI.misionElTallerDeLasIdeas}</span><h1>${rotulosUI.prepararPaquetes}<br>${rotulosUI.paraCompartir}</h1><p>${rotulosUI.armaPaquetesIgualesYDecideQuePasaCon}</p></header><div class="project-start panel"><label>${rotulosUI.tamanoDeLosNumeros}<select id="packets-level">${MISSION_LEVELS.map((l) => `<option value="${l}" ${l === (state.missionLevel || 1) ? 'selected' : ''}>Nivel ${l}</option>`).join('')}</select></label><button class="primary" data-packets="start">${rotulosUI.comenzarLaMision}</button><p>${rotulosUI.losNivelesCambianLasCantidadesNoEquivalenA}</p></div>${missionProgressHTML(state.missionHistory)}<a class="secondary" href="#taller">${rotulosUI.volverALosTalleres}</a></section>`;
}
function finishHTML(session) {
  const v = missionSummary(session);
  const tiles = [
    `<div><strong>${v.done}</strong><span>${rotulosUI.historiasResueltas}</span></div>`,
    v.built ? `<div><strong>${v.built}</strong><span>${v.built === 1 ? 'mesa armada' : 'mesas armadas'} como en la historia</span></div>` : '',
  ].join('');
  return `<section class="project-finish packets-finish"><span class="project-icon" aria-hidden="true">${artIcon('sharing')}</span><span class="eyebrow">${rotulosUI.misionCompletada}</span><h1>${rotulosUI.paquetesListos}</h1><p>${rotulosUI.resolvisteCuatroHistoriasConPaquetesIgualesYPensaste}</p><div class="project-evidence packets-evidence">${tiles}</div>${missionProgressHTML([session])}<div class="button-row"><button class="primary" data-packets="again">${rotulosUI.jugarOtraMision}</button><a class="secondary" href="#progreso">${rotulosUI.verMiProgreso}</a><button class="soft-button" data-packets="export">${rotulosUI.descargarEvidencias}</button></div></section>`;
}
export function phaseLabel(record) {
  if (record.phase === 'show') return record.solutionShown ? textoUI.armaloEnLaMesa : textoUI.muestraloEnLaMesa;
  if (record.phase === 'done') return record.solutionShown ? textoUI.asiSeResuelve : textoUI.retoResuelto;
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
    .map((r, i) => `<li ${i === s.index ? 'aria-current="step"' : ''} class="${r.phase === 'done' ? 'complete' : ''}"><span aria-hidden="true">${i + 1}</span><span class="sr-only">${interpolarInterfaz(rotulosUI.reto4, `${i + 1}`, `${r.phase === 'done' ? 'resuelto' : i === s.index ? 'actual' : 'pendiente'}`)}</span></li>`)
    .join('');
  const solution = `<div class="solution-callout packets-solution" tabindex="-1"><span>${rotulosUI.laRespuesta}</span><strong>¡${amount(round, f.answer)}!</strong><p>${esc(explain(round))}</p></div>`;
  let body = '';
  if (record.phase === 'answer') {
    body = `<form id="packets-answer" class="packets-answer" novalidate><label for="packets-value">${rotulosUI.tuRespuesta}</label><div class="packets-stepper"><button type="button" class="soft-button" data-packets-step="-1" aria-label="${rotulosUI.unoMenos}">−</button><input id="packets-value" name="value" type="number" inputmode="numeric" min="0" max="99" step="1" value="${esc(draft.value)}" autocomplete="off" aria-describedby="packets-status"><button type="button" class="soft-button" data-packets-step="1" aria-label="${rotulosUI.unoMas}">+</button><span class="packets-unit">${unit}</span></div><button class="primary">${rotulosUI.responder}</button></form><p id="packets-status" tabindex="-1" class="packets-feedback ${record.support ? 'packets-hint' : ''}" role="status">${esc(notice || (record.support ? answerFeedback(round, record.attempts[0]) : ''))}</p>${
      tableVisible(record)
        ? tableHTML(round, record)
        : `<div class="packets-open"><button class="secondary" data-packets="open">${rotulosUI.abrirLaMesaDePaquetes}</button><p class="micro">${rotulosUI.puedesResponderDeMemoriaOArmarLosPaquetes}</p></div>`
    }`;
  } else if (record.phase === 'show') {
    const hint = record.checks.length ? `<p id="packets-status" tabindex="-1" class="packets-feedback packets-hint" role="status">${esc(modelFeedback(round, record.checks.at(-1)))}</p>` : '';
    body = record.solutionShown
      ? `${solution}<p class="packets-feedback packets-next" role="status">${rotulosUI.ahoraArmaEsaSolucionEnLaMesaY}</p>${tableHTML(round, record)}<div class="packets-check"><button class="primary" data-packets="check">${rotulosUI.asiQuedaMiMesa}</button></div>${hint}`
      : `<p class="packets-feedback packets-good packets-reward" tabindex="-1" role="status"><span aria-hidden="true">★</span>${interpolarInterfaz(rotulosUI.siAhoraArmaLaMesaComoEnLaHistoria, `${amount(round, record.attempts.at(-1).value)}`)}</p>${tableHTML(round, record)}<div class="packets-check"><button class="primary" data-packets="check">${rotulosUI.asiQuedaMiMesa}</button></div>${hint}`;
  } else {
    const firstTry = record.attempts.length === 1 && !record.checks.some((k) => !k.correct);
    body = `${
      record.solutionShown
        ? `<section class="project-discovery packets-discovery packets-reward" tabindex="-1" role="status"><h3>${rotulosUI.mesaLista}</h3><p>${esc(explain(round))}</p>${record.checks.length === 2 && !record.checks[1].correct ? `<p class="micro">${rotulosUI.laMesaMuestraElArregloQueCoincideCon}</p>` : ''}</section>`
        : `<section class="project-discovery packets-discovery packets-reward ${fresh === 'done' ? 'packets-cheer' : ''}" tabindex="-1" role="status"><h3><span aria-hidden="true">★</span> ${firstTry ? rotulosUI.loLograste : rotulosUI.ahoraSi}</h3><p>${esc(explain(round))}</p>${record.checks.length === 2 && !record.checks[1].correct ? `<p class="micro">${rotulosUI.laMesaMuestraElArregloQueCoincideCon}</p>` : ''}</section>`
    }${tableHTML(round, record)}<div class="packets-check"><button class="primary" data-packets="next">${s.index === ROUND_COUNT - 1 ? rotulosUI.terminarLaMision : rotulosUI.siguienteReto} <span aria-hidden="true">→</span></button></div>`;
  }
  return `<section class="project-game packets-game"><header class="project-top"><div><span class="eyebrow">${interpolarInterfaz(rotulosUI.misionRetoDe, `${s.index + 1}`, `${ROUND_COUNT}`)}</span><h1>${rotulosUI.prepararPaquetesParaCompartir}</h1></div><a class="soft-button packets-pause" href="#explorar" aria-label="${rotulosUI.pausarYGuardarLaMision}">${rotulosUI.pausar}</a></header><ol class="packets-steps" aria-label="${rotulosUI.retosDeLaMision}">${steps}</ol><div class="project-task packets-task"><span class="project-phase">${phaseLabel(record)}</span><div class="project-ask packets-ask"><div><p class="packets-story">${esc(c.story(round.total, round.size))}</p><h2 tabindex="-1" id="packets-question">${esc(question(round))}</h2></div><button type="button" class="soft-button project-listen" data-listen="mission" aria-label="${rotulosUI.escucharLaHistoriaYLaPregunta}">🔊</button></div>${body}</div><p class="micro">${rotulosUI.tomateTuTiempoPuedesAbrirLaMesaPara}</p></section>`;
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
      if (status) status.textContent = textoUI.esteDispositivoNoTieneVozEnEspanolPide;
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
    if (!Number.isInteger(value)) notice = textoUI.escribeUnNumeroDel0Al99;
    else if (record.attempts.some((a) => a.value === value)) notice = textoUI.eseNumeroYaLoProbasteMiraLaMesaY;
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
