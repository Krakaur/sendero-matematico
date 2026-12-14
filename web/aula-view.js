import {interpolarInterfaz} from './interfaz-html.js';
import {aulaView as textoUI, aulaViewHTML as rotulosUI} from './interfaz-es-aula.js';
import {panelText} from './teacher-panel-es.js';
import {spanishError} from './spanish-error.js';
import {bindTeacherHistory, hasHistory} from './teacher-history.js';
import {drawingCard} from './personal-card.js';
// Panel docente separado del juego: Grupo, Tareas y Resultados.
// Los nombres del grupo se quedan en este dispositivo; al servidor sólo viajan códigos y perfiles.
import qrcode from './vendor/qrcode.mjs';
import {OPERATIONS, BANDS, THRESHOLDS, REFERENCE_LIMITS, validReferenceRate, itemEvidence, operationMap, masteryByOperation, factGrid, gameTaskRows, summarizeItems} from './aula-metrics.js';
import {latestTasks, isAssignedTask, taskDescription} from './assignments.js';
import {joinLink, formatJoinCode, JOIN_BATCH_MAX} from './join-code.js';
import {PORTABLE_ENDPOINT} from './portable-account.js';
import {taskFormHTML} from './assignment-view.js';
import {groupLink, whatsappLink, GROUP_MAX, profilesOfSeat} from './groups.js';
import {belongsToPerson} from './practice-dose.js';
import {usesResearchChannel, validResearch, researchRows, researchCSV, researchSettings, researchRetoRows, researchRetoCSV, researchUseRows, researchUseCSV} from './research-export.js';
import {retoPlacementState} from './reto-run.js';
import {usageDose} from './usage.js';
import {practiceDoseHTML} from './practice-dose-view.js';
import {retoSeries, retoSeriesLabel, retoChartSVG, niceMax, RETO_CHART_COLORS} from './reto-series.js';
import {RETO_ITEMS_FREE} from './reto.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
export const PUBLIC_APP_URL = 'https://krakaur.github.io/sendero-matematico/';
const view = {tab: 'grupo', op: 'multi', scope: 'all', printing: null, notice: ''};

export function resetAulaView(tab) {
  for (const key of Object.keys(view)) delete view[key];
  Object.assign(view, {tab, op: 'multi', scope: 'all', printing: null, notice: ''});
}

export function setAulaTab(tab) {if (Object.hasOwn(panelText.tabs, tab)) view.tab = tab;}

// Plaza de grupo abierto. Desde C25 el servidor sólo conoce número de lista y código seudónimo;
// el nombre vive en este dispositivo (state.groupNames: número → nombre).
function seatName(state, s) {
  if (s.code) return state.groupNames?.[s.list] || '';
  return s.name || '';
}

function students(state) {
  return (state.classroom?.students || []).map((s, i) => {
    const local = state.rosterLabels?.[s.id] || {};
    const seat = !!(s.code || s.name);
    const label = seat ? {name: seatName(state, s), list: s.list} : local;
    return {...s, label, server: seat, list: Number.isInteger(label.list) ? label.list : Number(s.enrollment?.listNumber) || null, order: i};
  }).sort((a, b) => (a.list ?? 999) - (b.list ?? 999) || a.order - b.order);
}

export function displayName(state, profile) {
  const s = (state.classroom?.students || []).find((x) => x.profile === profile);
  return studentName(state, s, profile);
}

function studentName(state, s, profile) {
  if (s && (s.code || s.name)) {const name = seatName(state, s); return name ? (Number.isInteger(s.list) ? s.list + '. ' : '') + name : 'Nº ' + s.list;}
  const label = s ? state.rosterLabels?.[s.id] : null;
  if (label?.name) return (Number.isInteger(label.list) ? label.list + '. ' : '') + label.name;
  if (Number.isInteger(label?.list)) return 'Nº ' + label.list;
  if (s?.enrollment?.listNumber) return 'Nº ' + s.enrollment.listNumber;
  return 'Perfil ' + String(profile).slice(0, 6);
}

function appBase() {
  try {
    const here = new URL(location.href);
    if (here.protocol === 'https:' || ['127.0.0.1', 'localhost'].includes(here.hostname)) return here.origin + here.pathname;
  } catch {}
  return PUBLIC_APP_URL;
}

export function qrSVG(text, label = textoUI.codigoQr) {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  const n = q.getModuleCount(), m = 2;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg class="qr" viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" role="img" aria-label="${esc(label)}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

export function parseRosterNames(text, startAt = 1) {
  const rows = [];
  let next = startAt;
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim().replace(/\s+/g, ' ');
    if (!line) continue;
    const match = line.match(/^(\d{1,3})\s*[.)\-:]?\s+(.+)$/);
    const list = match ? Number(match[1]) : next;
    const name = (match ? match[2] : line).slice(0, 40);
    rows.push({list, name});
    next = Math.max(next, list) + 1;
  }
  if (rows.length > JOIN_BATCH_MAX) throw Error(`Puedes crear hasta ${JOIN_BATCH_MAX} tarjetas a la vez.`);
  return rows;
}

function tabsHTML() {
  const tabs = Object.entries(panelText.tabs);
  return `<nav class="aula-tabs" role="tablist" aria-label="${panelText.panel}">${tabs.map(([id, name]) => `<button type="button" role="tab" id="aula-tab-${id}" aria-selected="${view.tab === id}" tabindex="${view.tab === id ? 0 : -1}" aria-controls="aula-pane" data-aula-tab="${id}" class="${view.tab === id ? 'active' : ''}">${name}</button>`).join('')}</nav>`;
}

function notLinkedHTML() {
  return `<section class="aula-card aula-create"><h2>${rotulosUI.creaTuGrupo}</h2><p>${rotulosUI.escribeElNombreDelGrupoYLaLista}</p>
  <form id="group-create" class="aula-add"><label>${rotulosUI.nombreDelGrupo}<input name="name" maxlength="60" placeholder="${rotulosUI.texto3AEscuelaBenitoJuarez}" required></label>
  <label>${rotulosUI.nombresDeTusEstudiantesUnoPorLineaO}<textarea name="students" rows="8" placeholder="Ana&#10;Beto&#10;Carla" required></textarea></label>
  <button class="primary">${rotulosUI.crearGrupo}</button>
  <details class="aula-server"><summary>${rotulosUI.servidor}</summary><label>${rotulosUI.direccion}<input name="endpoint" value="${esc(PORTABLE_ENDPOINT)}" inputmode="url"></label></details>
  <p class="micro">${rotulosUI.losNombresSeQuedanEnEsteDispositivoAl}</p></form><p role="status" id="aula-status">${esc(view.notice)}</p></section>
  <p class="micro"><button type="button" class="soft-button" data-aula-open="ajustes">${panelText.linkHelp}</button></p>`;
}

function cardHTML(state, s, card) {
  const link = joinLink(appBase(), card.endpoint || state.classroom.endpoint, card.code);
  const custom = new URL(card.endpoint || state.classroom.endpoint).origin !== new URL(PORTABLE_ENDPOINT).origin;
  const who = s.label?.name ? `${s.list ? s.list + '. ' : ''}${s.label.name}` : s.list ? 'Nº ' + s.list : textoUI.estudiante;
  return `<article class="join-card"><header><strong>${rotulosUI.sendero}</strong><span>${rotulosUI.miGrupo}</span></header><div class="join-card-name">${esc(who)} ${drawingCard(card.drawing)}</div><div class="join-card-body">${qrSVG(link, rotulosUI.qrParaUnirse + who)}<div><span class="join-card-label">${rotulosUI.tuCodigo}</span><div class="join-card-code">${esc(formatJoinCode(card.code))}</div><ol><li>${rotulosUI.abreSenderoYEntraConTuPerfilDe}</li><li>${rotulosUI.escaneaElQrOTocaUnirmeAMi}</li></ol></div></div><footer>${interpolarInterfaz(rotulosUI.unSoloUsoValidoHasta, `${esc(new Date(card.expiresAt).toLocaleDateString('es-MX'))}`, `${custom ? ' · servidor ' + esc(new URL(card.endpoint || state.classroom.endpoint).host) : ''}`)}</footer></article>`;
}

function linkCardHTML(state) {
  const group = state.classroom.group;
  if (!group?.joinId) return '';
  const link = groupLink(appBase(), state.classroom.endpoint, group.joinId, PORTABLE_ENDPOINT);
  return `<section class="aula-card aula-link"><h2>Enlace de ${esc(group.name || textoUI.tuGrupo2)}</h2><p>${rotulosUI.mandaloAlChatDelGrupoCadaEstudianteLo}</p>
  <div class="aula-link-actions"><a class="primary aula-whatsapp" href="${esc(whatsappLink(link, group.name || textoUI.miGrupo2))}" target="_blank" rel="noopener">${rotulosUI.enviarPorWhatsapp}</a><button type="button" class="secondary" id="group-copy" data-link="${esc(link)}">${rotulosUI.copiarEnlace}</button></div>
  <p class="aula-link-text"><span>${esc(link)}</span></p></section>`;
}

function grupoHTML(state) {
  const link = state.classroom;
  const list = students(state);
  const named = list.filter((s) => s.server);
  const joined = list.filter((s) => !s.pending && (s.profile || s.server)).length;
  const canCodes = link.capabilities?.includes('join-codes-v1');
  const canGroups = link.capabilities?.includes('open-groups-v1');
  const printable = list.filter((s) => s.pending && state.joinCards?.[s.id]);
  const rows = list.map((s) => {
    const card = state.joinCards?.[s.id];
    const status = s.server ? (s.pending ? `<span class="aula-pill pending">${rotulosUI.aunNoEntra}</span>` : `<span class="aula-pill ok">${rotulosUI.yaEntro}</span>`)
      : s.pending ? `<span class="aula-pill pending">${rotulosUI.pendiente}</span>${card ? '' : ` <span class="micro">${rotulosUI.codigoNoGuardadoAqui}</span>`}` : s.profile ? `<span class="aula-pill ok">${rotulosUI.unido}</span>` : `<span class="aula-pill">${rotulosUI.invitacionPorArchivo}</span>`;
    const nameCell = s.server ? (s.code ? `<input class="aula-name" maxlength="40" value="${esc(s.label.name)}" placeholder="${rotulosUI.nombreSoloAqui}" data-group-name="${esc(s.list)}" aria-label="Nombre del estudiante con el número de lista ${esc(s.list)}, sólo en este dispositivo">` : `<strong>${esc(s.label.name)}</strong>`) : `<input class="aula-name" maxlength="40" value="${esc(s.label?.name || '')}" placeholder="${s.profile ? 'Perfil ' + esc(s.profile.slice(0, 6)) : rotulosUI.sinNombre}" data-roster-name="${esc(s.id)}" aria-label="${rotulosUI.nombreOAlias}">`;
    const listCell = s.server ? (s.list ?? '') : `<input class="aula-list" type="number" min="1" max="999" value="${s.list ?? ''}" data-roster-list="${esc(s.id)}" aria-label="${rotulosUI.numeroDeLista}">`;
    const actions = `${s.server && state.classroom?.capabilities?.includes('personal-cards-v1') ? `<button type="button" class="secondary" data-issue-card="${esc(s.id)}">Tarjeta personal${s.profile ? rotulosUI.paraOtroDispositivo : ''}</button>` : ''}${s.server && !s.pending ? (view.releasing === s.id ? `<span class="aula-release" role="group" aria-label="¿Por qué liberas el número ${esc(s.list)}?"><strong>${rotulosUI.porQue}</strong><button type="button" class="soft-button" data-release-reason="same_child">${rotulosUI.esLaMismaPersonaCambioDeDispositivo}</button><button type="button" class="soft-button" data-release-reason="other_child">${rotulosUI.loEligioOtraPersonaPorError}</button><button type="button" class="soft-button" data-release-reason="cancel">${rotulosUI.cancelar}</button></span>` : `<button type="button" class="soft-button" data-seat-release="${esc(s.id)}">${rotulosUI.liberarNumero}</button>`) : ''}${card && (s.pending || card.person) ? `<button type="button" class="soft-button" data-print-one="${esc(s.id)}">${rotulosUI.tarjeta}</button>` : ''}<button type="button" class="soft-button danger" data-roster-revoke="${esc(s.id)}">${rotulosUI.quitar}</button>`;
    return `<tr><td data-label="Número de lista">${listCell}</td><td data-label="Nombre">${nameCell}</td><td data-label="Estado">${status}${card?.person ? `<div>${drawingCard(card.drawing)} <strong>${esc(formatJoinCode(card.code))}</strong></div>` : ''}</td><td class="aula-actions">${actions}</td></tr>`;
  }).join('');
  return `${linkCardHTML(state)}<section class="aula-card"><div class="aula-head"><div><h2>${rotulosUI.tuGrupo}</h2><p>${list.length} en la lista · ${joined} ya entraron</p></div></div>
  ${list.length ? `<div class="aula-table-wrap"><table class="aula-roster"><thead><tr><th>${rotulosUI.n}</th><th>${rotulosUI.nombre}</th><th>${rotulosUI.estado}</th><th><span class="sr-only">${rotulosUI.acciones}</span></th></tr></thead><tbody>${rows}</tbody></table></div>${named.length ? `<p class="micro">${rotulosUI.losNombresSoloSeGuardanEnEsteDispositivo}</p>` : ''}` : `<p>${rotulosUI.aunNoHayEstudiantes}</p>`}
  ${canGroups ? `<details class="aula-more"${list.length ? '' : ' open'}><summary>${rotulosUI.agregarNombres}</summary><form id="seats-add" class="aula-add"><label>${rotulosUI.unNombrePorLinea}<textarea name="students" rows="4" placeholder="Daniel&#10;Elena"></textarea></label><button class="primary">${rotulosUI.agregar}</button></form></details>` : ''}
  <p role="status" id="aula-status">${esc(view.notice)}</p></section>
  ${canCodes ? `<details class="aula-card aula-more"><summary>${rotulosUI.tarjetasConCodigoParaQuienNoTieneWhatsapp}</summary><p>${rotulosUI.cadaTarjetaTraeUnCodigoDeUnSolo}</p><form id="aula-add" class="aula-add"><label>${rotulosUI.lista}<textarea name="names" rows="4" placeholder="1 Ana&#10;2 Beto"></textarea></label><div class="aula-add-alt"><span>${rotulosUI.oSoloCrea}</span><label class="aula-inline"><input name="count" type="number" min="1" max="${JOIN_BATCH_MAX}" inputmode="numeric" placeholder="10"> ${rotulosUI.tarjetas}</label></div><button class="primary">${rotulosUI.crearTarjetas}</button></form>${printable.length ? `<button type="button" class="secondary" id="aula-print-all">Imprimir ${printable.length} tarjeta${printable.length === 1 ? '' : 's'}</button>` : ''}</details>` : ''}`;
}

function taskProgressHTML(state, t) {
  if (t.contentId === 'game-round') {
    const rows = gameTaskRows(t, state.teacherRounds || []);
    const done = rows.filter((r) => r.rounds).length;
    return `<details class="aula-task-progress"><summary>${interpolarInterfaz(rotulosUI.deConAlMenosUnaRonda, `${done}`, `${rows.length}`)}</summary><table class="aula-mini"><thead><tr><th>${rotulosUI.estudiante}</th><th>${rotulosUI.rondas}</th><th>${rotulosUI.mejor}</th><th>${rotulosUI.aLaPrimera}</th><th>${rotulosUI.ritmo}</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(displayName(state, r.profile))}</td><td>${r.rounds}</td><td>${r.best ? r.best.result.solved + ' aciertos · ' + r.best.result.rank + 'º' : '—'}</td><td>${r.summary.accuracy ?? '—'}${r.summary.accuracy === null ? '' : '%'}</td><td>${r.summary.rate ? r.summary.rate + '/min' : '—'}</td></tr>`).join('')}</tbody></table></details>`;
  }
  const delivered = new Set((state.teacher || []).filter((s) => s.assignment && s.assignment.classId === t.classId && s.assignment.id === t.id && s.assignment.version === t.version).map((s) => s.profile));
  return `<p class="micro">${t.recipientProfileIds.filter((p) => delivered.has(p)).length} de ${t.recipientProfileIds.length} entregas recibidas.</p>`;
}

function tareasHTML(state) {
  const link = state.classroom;
  const tasks = latestTasks(link.tasks || []).filter(isAssignedTask).reverse();
  const list = tasks.length ? tasks.map((t) => `<article class="aula-task"><div class="aula-task-top"><span class="aula-task-kind ${t.contentId === 'game-round' ? 'game' : ''}">${t.contentId === 'game-round' ? rotulosUI.juego : rotulosUI.practica}</span><strong>${esc(t.title)}</strong><span class="micro">v${t.version}</span></div><p>${esc(taskDescription(t))}</p>${taskProgressHTML(state, t)}</article>`).join('') : `<p>${rotulosUI.todaviaNoHayTareasPublicadas}</p>`;
  return `${retoOptionsHTML(state)}<section class="aula-card"><h2>${rotulosUI.tareasPublicadas}</h2>${list}</section><section class="aula-card aula-task-form"><h2>${rotulosUI.nuevaTarea}</h2><p class="micro">${rotulosUI.unaTareaEs} <strong>${rotulosUI.contenido}</strong> ${rotulosUI.queHechosMas} <strong>${rotulosUI.modoDeJuego}</strong> ${rotulosUI.comoSePracticanConTablasSumasORestas}</p>${taskFormHTML(state)}</section>`;
}

export const referenceRate = (state) => validReferenceRate(state.aulaSettings?.referenceRate) ? state.aulaSettings.referenceRate : THRESHOLDS.referenceRate;

function readingGuideHTML(state) {
  const ref = referenceRate(state);
  return `<details class="aula-guide" ${view.guideOpen === false ? '' : 'open'}><summary>${rotulosUI.comoLeerEstosDatos}</summary><div class="aula-guide-body">
  <p><strong>${rotulosUI.queSeCuenta}</strong> ${rotulosUI.cadaRetoDeCalculoQueLlegoAlEstudiante}</p>
  <p><strong>${rotulosUI.precision}</strong> ${rotulosUI.esElPorcentajeDeRetosAcertadosEnEl}</p>
  <p><strong>${rotulosUI.ritmo}</strong> ${rotulosUI.seCalculaDividiendo60SegundosEntreLaMediana}</p>
  <ul class="aula-legend">
   <li><span class="band band-fluido"></span><strong>${BANDS.fluido.name}</strong>${interpolarInterfaz(rotulosUI.precisionDeOMasYRitmoIgualOMayor, `${THRESHOLDS.accurate}`, `${ref}`, `${Math.round(60 / ref)}`)}</li>
   <li><span class="band band-seguro"></span><strong>${BANDS.seguro.name}</strong>${interpolarInterfaz(rotulosUI.precisionDeOMasConUnRitmoMenorSabe, `${THRESHOLDS.accurate}`)}</li>
   <li><span class="band band-practica"></span><strong>${BANDS.practica.name}</strong>${interpolarInterfaz(rotulosUI.precisionEntreY, `${THRESHOLDS.practicing}`, `${THRESHOLDS.accurate - 1}`)}</li>
   <li><span class="band band-revisar"></span><strong>${BANDS.revisar.name}</strong>${interpolarInterfaz(rotulosUI.precisionMenorA, `${THRESHOLDS.practicing}`)}</li>
   <li><span class="band band-sin"></span><strong>${BANDS.sin.name}</strong>${interpolarInterfaz(rotulosUI.menosDeRetosEnEsaOperacionEnElMapa, `${THRESHOLDS.minItems}`, `${THRESHOLDS.minFact}`)}</li>
  </ul>
  <form class="aula-reference" id="aula-reference"><label>${rotulosUI.ritmoDeReferenciaDelGrupo} <input name="rate" type="number" min="${REFERENCE_LIMITS.min}" max="${REFERENCE_LIMITS.max}" step="0.5" value="${ref}" inputmode="decimal"> ${rotulosUI.aciertosPorMinuto}</label><button class="soft-button">${rotulosUI.aplicar}</button><span class="micro">${interpolarInterfaz(rotulosUI.valorInicialPorMinutoLineaBaseDelNivelMas, `${THRESHOLDS.referenceRate}`)}</span></form>
  <p><strong>${rotulosUI.limites}</strong> ${rotulosUI.sonIndicadoresDePracticaNoCalificacionesNiDiagnosticos}</p></div></details>`;
}

function bandChip(cell) {
  const label = BANDS[cell.band].short;
  const detail = cell.band === 'sin' ? (cell.n ? `${cell.n} retos` : '—') : `${cell.accuracy}%${cell.rate ? ' · ' + cell.rate + '/min' : ''}`;
  return `<span class="band-chip band-${cell.band}"><strong>${label}</strong><small>${detail}</small></span>`;
}

// Las liberaciones antiguas sólo registraban el final de cada vínculo.
function timedSeat(seat) {
  const history = [...(seat.previous || [])].sort((a, b) => Date.parse(a.releasedAt) - Date.parse(b.releasedAt));
  let previousEnd = null;
  const previous = history.map(link => {
    const linkedAt = link.linkedAt || previousEnd;
    previousEnd = link.releasedAt;
    return {...link, linkedAt};
  });
  return {...seat, previous, linkedAt: seat.linkedAt || previousEnd};
}

export function rosterNameForRecord(state, record) {
  if (record.assignment?.classId && record.assignment.classId !== state.classroom?.classId) return '';
  const seats = students(state).filter(row => {
    const seat = timedSeat(row);
    return belongsToPerson({seat, profiles: profilesOfSeat(seat)}, record);
  });
  return seats.length === 1 ? seats[0].label?.name || '' : '';
}

function classroomOperations(state) {
  const seats = students(state);
  const people = new Map(), candidates = new Map(), knownProfiles = new Set();
  for (const row of seats) {
    const seat = timedSeat(row);
    for (const link of seat.previous) knownProfiles.add(link.profile);
    const profiles = profilesOfSeat(seat);
    if (!profiles.length) continue;
    const id = 'seat:' + (seat.id || seat.code || seat.profile);
    const person = {id, seat, profiles, name: studentName(state, row, seat.profile || profiles[0])};
    people.set(id, person);
    for (const profile of profiles) {
      knownProfiles.add(profile);
      if (!candidates.has(profile)) candidates.set(profile, []);
      candidates.get(profile).push(person);
    }
  }
  const unassigned = new Map();
  function attribute(records, includeUnassigned) {
    const attributed = [];
    for (const record of records) {
      const matches = (candidates.get(record.profile) || []).filter(person => belongsToPerson(person, record));
      if (matches.length === 1) {
        attributed.push({...record, profile: matches[0].id});
      } else if (includeUnassigned && record.profile && !knownProfiles.has(record.profile)) {
        const id = 'profile:' + record.profile;
        if (!unassigned.has(id)) unassigned.set(id, {id, name: displayName(state, record.profile), profile: record.profile});
        attributed.push({...record, profile: id});
      }
    }
    return attributed;
  }
  const items = attribute(itemEvidence(state.teacher || [], state.teacherRounds || []), true);
  // Sin un padrón, las importaciones históricas sólo identifican perfiles.
  const members = seats.length ? people : new Map(unassigned);
  const groupItems = items.filter(item => members.has(item.profile));
  const map = operationMap([...members.keys()], groupItems, referenceRate(state));
  return {members, unassigned: seats.length ? unassigned : new Map(), map, items, groupItems,
    byProfile: !seats.length, groupRecords: records => attribute(records || [], !seats.length),
    nameOf: id => (people.get(id) || unassigned.get(id)).name};
}

function dailySummary(items, groupRecords, nameOf, byProfile, state, now = new Date()) {
  const date = now.toDateString();
  const today = stamp => !!stamp && new Date(stamp).toDateString() === date;
  const responses = items.filter(item => today(item.at));
  const activity = new Set(responses.map(item => item.profile));
  for (const record of groupRecords([...(state.teacherUsage || []), ...(state.teacherRetos || []), ...(state.teacher || []), ...(state.teacherRounds || [])])) {
    if (today(record.endedAt || record.finishedAt || record.completedAt || record.startedAt)) activity.add(record.profile);
  }
  const facts = new Map(), people = new Map();
  for (const q of responses) {
    if (q.first) continue;
    const symbol = OPERATIONS.find(op => op.id === q.trail)?.symbol;
    const fact = [q.a, symbol, q.b].join(' ');
    facts.set(fact, 1 + (facts.get(fact) || 0));
    people.set(q.profile, 1 + (people.get(q.profile) || 0));
  }
  const maximum = Math.max(0, ...facts.values());
  const tied = [...facts].filter(([,count]) => count === maximum).map(([fact]) => esc(fact));
  const missed = maximum ? `${panelText.missed} (${maximum}): ${tied.join(', ')}.` : (responses.length ? panelText.noErrors : panelText.noItems);
  const support = [...people].map(([id,count]) => esc(nameOf(id)) + ' (' + count + ')').join(', ');
  return `<section class="aula-card"><h2>${panelText.today}</h2><p>${panelText.localDate} · ${esc(now.toLocaleDateString('es-MX'))}</p><p>${panelText.evidenceType}: <strong>${activity.size}</strong> ${byProfile ? panelText.profiles : panelText.students}.</p><p>${missed}</p>${support ? `<p>${byProfile ? panelText.supportProfiles : panelText.support}: ${support}.</p>` : ''}<p class="micro">${panelText.source}</p></section>`;
}

function resultadosHTML(state, intake = '') {
  const {members, unassigned, map, items, groupItems, byProfile, groupRecords, nameOf} = classroomOperations(state);
  const ref = referenceRate(state);
  const mastery = masteryByOperation(map);
  const op = OPERATIONS.find((o) => o.id === view.op) || OPERATIONS[2];
  const scope = members.has(view.scope) || unassigned.has(view.scope) ? view.scope : null;
  const grid = factGrid(scope ? items : groupItems, op.id, scope, ref);
  const masteryHTML = `<div class="aula-mastery">${OPERATIONS.map((o) => {
    const m = mastery[o.id];
    const bar = ['fluido', 'seguro', 'practica', 'revisar', 'sin'].map((b) => m.counts[b] ? `<span class="band-${b}" style="flex:${m.counts[b]}" title="${BANDS[b].name}: ${m.counts[b]}"></span>` : '').join('');
    return `<div class="aula-mastery-card"><span class="aula-op">${o.symbol}</span><strong>${o.name}</strong><div class="aula-bar">${bar || '<span class="band-sin" style="flex:1"></span>'}</div><small>${interpolarInterfaz(rotulosUI.deFluidosConDatos, `${m.fluent}`, `${m.students}`, `${m.withData}`)}</small></div>`;
  }).join('')}</div>`;
  const table = map.length ? `<div class="aula-table-wrap"><table class="aula-map aula-operations"><thead><tr><th>${rotulosUI.estudiante}</th>${OPERATIONS.map((o) => `<th>${o.name}</th>`).join('')}</tr></thead><tbody>${map.map((row) => `<tr><th scope="row">${esc(members.get(row.profile).name)}</th>${OPERATIONS.map((o) => `<td data-label="${esc(o.name)}"><button type="button" class="aula-cell" data-map-profile="${esc(row.profile)}" data-map-op="${o.id}" aria-label="${esc(members.get(row.profile).name)}, ${o.name}: ${BANDS[row.cells[o.id].band].name}">${bandChip(row.cells[o.id])}</button></td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<p>${rotulosUI.aunNoHayEstudiantesUnidosNiInformesRecibidos}</p>`;
  const symbol = op.symbol;
  const heat = grid.rows.length ? `<div class="aula-table-wrap"><table class="aula-heat" aria-label="Mapa de calor por hecho: ${esc(op.name)}"><thead><tr><th>${symbol}</th>${grid.cols.map((b) => `<th>${b}</th>`).join('')}</tr></thead><tbody>${grid.rows.map((a) => `<tr><th scope="row">${a}</th>${grid.cols.map((b) => {
    const c = grid.cells[a + ',' + b];
    if (!c) return '<td class="heat-empty"></td>';
    const tip = `${a} ${symbol} ${b}: ${c.first} de ${c.n} a la primera${c.medianMs ? ' · ' + (c.medianMs / 1000).toFixed(1) + ' s' : ''}`;
    return `<td class="band-${c.band}" title="${esc(tip)}"><span class="sr-only">${esc(tip)}</span>${c.n}</td>`;
  }).join('')}</tr>`).join('')}</tbody></table></div><p class="micro">${rotulosUI.cadaCeldaMuestraCuantasVecesAparecioElHecho}</p>` : `<p>${rotulosUI.noHayIntentosDeEstaOperacionConLos}</p>`;
  const hardest = grid.hardest.length ? `<div class="aula-hardest"><h4>${rotulosUI.hechosParaRepasarPrimero}</h4>${grid.hardest.map((h) => {const [a, b] = h.key.split(','); return `<span class="band-chip band-${h.band}"><strong>${a} ${symbol} ${b}</strong><small>${h.first}/${h.n}${h.medianMs ? ' · ' + (h.medianMs / 1000).toFixed(1) + ' s' : ''}</small></span>`;}).join('')}</div>` : '';
  const totals = summarizeItems(groupItems);
  const retos = groupRecords(state.teacherRetos);
  const usage = groupRecords(state.teacherUsage);
  const options = people => [...people.values()].map(person =>
    `<option value="${esc(person.id)}" ${person.id === scope ? 'selected' : ''}>${esc(person.name)}</option>`).join('');
  const unknownOptions = unassigned.size ? `<optgroup label="Perfiles sin plaza confirmada">${options(unassigned)}</optgroup>` : '';
  return `${dailySummary(groupItems, groupRecords, nameOf, byProfile, state)}${intake}${readingGuideHTML(state)}
  <section class="aula-card"><div class="aula-head"><div><h2>${rotulosUI.dominioPorOperacion}</h2><p>${interpolarInterfaz(rotulosUI.retosDeRondasDeRioRapido, `${totals.n}`, `${members.size}`, `${byProfile ? 'perfiles' : rotulosUI.estudiantes}`, `${(state.teacherRounds || []).length}`)}</p></div><div class="aula-head-actions"><button type="button" class="secondary" id="aula-export-map" ${map.length ? '' : 'disabled'}>${rotulosUI.exportarMapaCsv}</button></div></div>${masteryHTML}</section>
  <section class="aula-card"><h2>${rotulosUI.mapaPorOperacion}</h2><p class="micro">${rotulosUI.tocaUnaCeldaParaVerSusHechosAbajo}</p>${table}</section>
  <section class="aula-card" id="aula-heat-section"><div class="aula-head"><h2>Hechos de ${esc(op.name.toLowerCase())}</h2><div class="aula-filters"><label>${rotulosUI.operacion}<select id="aula-op">${OPERATIONS.map((o) => `<option value="${o.id}" ${o.id === op.id ? 'selected' : ''}>${o.name}</option>`).join('')}</select></label><label>${rotulosUI.alcance}<select id="aula-scope"><option value="all">${rotulosUI.todoElGrupo}</option>${options(members)}${unknownOptions}</select></label></div></div>${heat}${hardest}</section>${practiceDoseHTML(state,view.practicePerson,displayName,view.practiceSeries)}${retoSeriesHTML(state, retos, [...members.keys()], nameOf)}${retoUsoHTML(retos, usage, [...members.keys()], nameOf, hasHistory(state))}${researchHTML(state)}`;
}

// C27 · Opciones del reto de la semana para el grupo (pestaña Tareas). La docente puede fijar reloj y
// corrección para todos, o dejar que cada dispositivo elija. Cambiarlas abre una serie nueva.
const RETO_FEEDBACK_NAMES = {signal: textoUI.senalBreveAlResponderYExplicacionAlTerminar, none: textoUI.sinSenalAlResponderExplicacionAlTerminar, full: textoUI.respuestaCorrectaDespuesDeCadaReto};
function retoOptionsHTML(state) {
  const link = state.classroom;
  if (!link?.capabilities?.includes('reto-options-v1')) return '';
  const o = link.retoOptions || null, shown = o || {clock: true, feedback: 'signal'};
  const radio = (name, value, label, current) => `<label class="aula-radio"><input type="radio" name="${name}" value="${value}" ${String(current) === String(value) ? 'checked' : ''}><span>${label}</span></label>`;
  const now = o ? `Ahora: <strong>${o.clock ? rotulosUI.dosMinutos : `sin reloj (${RETO_ITEMS_FREE} retos)`} · ${RETO_FEEDBACK_NAMES[o.feedback].toLowerCase()}</strong>${rotulosUI.paraTodoElGrupo}` : `Ahora: <strong>${rotulosUI.cadaDispositivoElige}</strong>${rotulosUI.conLaConfiguracionInicialDosMinutosYUnaSenal}`;
  return `<section class="aula-card" id="aula-reto-options"><h2>${rotulosUI.retoDeLaSemanaOpcionesDelGrupo}</h2><p>${now}</p>
  <form id="reto-options-form" class="aula-form">
    <fieldset><legend>${rotulosUI.quienEligeElRelojYLaCorreccion}</legend>${radio('who', 'group', rotulosUI.yoParaTodoElGrupo, o ? 'group' : 'device')}${radio('who', 'device', 'Cada familia, en su dispositivo', o ? 'group' : 'device')}</fieldset>
    <div id="reto-options-detail" ${o ? '' : 'hidden'}>
      <fieldset><legend>${rotulosUI.reloj}</legend>${radio('clock', 'true', 'Dos minutos, con el tiempo a la vista', shown.clock)}${radio('clock', 'false', `Sin reloj: ${RETO_ITEMS_FREE} retos`, shown.clock)}</fieldset>
      <fieldset><legend>${rotulosUI.correccion}</legend>${Object.entries(RETO_FEEDBACK_NAMES).map(([value, label]) => radio('feedback', value, label, shown.feedback)).join('')}</fieldset>
    </div>
    <button type="submit" class="primary">${rotulosUI.guardarOpcionesDelReto}</button>
  </form>
  <p class="micro">${rotulosUI.losDispositivosDelGrupoRecibenEstasOpcionesLa}</p></section>`;
}

// C27 · Gráfica por serie (ficha, secciones 3 y 11). Una serie es un mismo nivel con las mismas opciones;
// cada serie va en su propio bloque y nunca se une con otra. Por estudiante: aciertos por minuto por
// semana y, al lado, la precisión, cada una con su escala. Los datos están también en tabla.
function retoSeriesHTML(state, retos, profiles, nameOf) {
  const series = retoSeries(retos);
  const order = new Map(profiles.map((p, i) => [p, i]));
  if (!series.length) return `<section class="aula-card" id="aula-reto-series"><h2>${rotulosUI.retoDeLaSemana}</h2><p>${retos.length ? rotulosUI.yaLlegaronRetosPeroNingunoCompletoTodaviaLos : rotulosUI.todaviaNoLlegaNingunRetoDeLaSemana}</p></section>`;
  const key = (color) => `<svg class="reto-key" viewBox="0 0 18 8" aria-hidden="true"><line x1="1" x2="17" y1="4" y2="4" stroke="${color}" stroke-width="2" stroke-linecap="round"/></svg>`;
  const blocks = series.map((s) => {
    const max = niceMax(Math.max(...s.students.flatMap((st) => st.points.map((p) => p.ritmo)), 1));
    const students = [...s.students].sort((a, b) => (order.get(a.profile) ?? 999) - (order.get(b.profile) ?? 999));
    const rows = students.map((st) => {
      const who = esc(nameOf(st.profile)), opt = {firstWeek: s.firstWeek, lastWeek: s.lastWeek, max, who};
      // En pantallas angostas el encabezado de columnas se oculta y cada gráfica lleva su rótulo.
      const chart = (measure, label) => `<div class="reto-series-chart"><span class="reto-chart-cap" aria-hidden="true">${key(RETO_CHART_COLORS[measure])} ${label}</span>${retoChartSVG(st.points, {...opt, measure})}</div>`;
      return `<div class="reto-series-row"><strong class="reto-series-name">${who}</strong>${chart('ritmo', 'Aciertos por minuto')}${chart('precision', rotulosUI.precision)}</div>`;
    }).join('');
    const table = students.map((st) => st.points.map((p) => `<tr><th scope="row">${esc(nameOf(st.profile))}</th><td>${p.week}</td><td>${p.ritmo}</td><td>${p.correct}</td><td>${p.answered}</td><td>${p.precision === null ? '—' : Math.round(p.precision * 100) + '%'}</td><td>${p.date}</td></tr>`).join('')).join('');
    const n = students.length, weeks = s.lastWeek - s.firstWeek + 1;
    return `<section class="reto-series" aria-label="${esc(retoSeriesLabel(s))}"><h3>${esc(retoSeriesLabel(s))}</h3><p class="micro">${n} ${n === 1 ? rotulosUI.estudiante2 : rotulosUI.estudiantes} · ${weeks === 1 ? interpolarInterfaz(rotulosUI.semana2, `${s.firstWeek}`) : interpolarInterfaz(rotulosUI.semanasA, `${s.firstWeek}`, `${s.lastWeek}`)}</p>
    <div class="reto-series-head" aria-hidden="true"><span></span><span>${key(RETO_CHART_COLORS.ritmo)} Aciertos por minuto</span><span>${interpolarInterfaz(rotulosUI.precision2, `${key(RETO_CHART_COLORS.precision)}`)}</span></div>
    ${rows}
    <details class="reto-series-data" data-insight-key="reto-${esc(s.key)}"><summary>${rotulosUI.verLosDatosDeEstaSerie}</summary><div class="aula-table-wrap"><table class="aula-map"><thead><tr><th>${rotulosUI.estudiante}</th><th>${rotulosUI.semana}</th><th>${rotulosUI.aciertosPorMinutoTitulo}</th><th>${rotulosUI.aciertos}</th><th>${rotulosUI.respondidos}</th><th>${rotulosUI.precision}</th><th>${rotulosUI.fecha}</th></tr></thead><tbody>${table}</tbody></table></div></details></section>`;
  }).join('');
  const skipped = retos.filter((r) => !r.counted && r.purpose !== 'colocacion').length;
  const readingContext = JSON.stringify([state.profile, state.classroom?.classId, state.classroom?.endpoint]);
  return `<section class="aula-card" id="aula-reto-series" data-insight-context="${esc(readingContext)}"><div class="aula-head"><div><h2>${rotulosUI.retoDeLaSemana}</h2><p>${rotulosUI.cadaBloqueEsUnaSerieElMismoNivel}</p></div></div>${blocks}<div class="reto-tip" id="reto-tip" role="status" hidden></div>
  <p class="micro">${interpolarInterfaz(rotulosUI.sEsLaSemanaDelRetoLaLineaUne, `${skipped ? interpolarInterfaz(rotulosUI.enLasGraficasPorEstarIncompletosConPausasSin, `${skipped}`, `${skipped === 1 ? rotulosUI.retoNoEntra : rotulosUI.retosNoEntran}`) : ''}`)}</p></section>`;
}

// C27 · Uso por estudiante: retos, prueba de nivel y partidas (terminadas o dejadas) con sus minutos.
function retoUsoHTML(retos, usage, profiles, nameOf, remoteHistory) {
  if (!retos.length && !usage.length) return '';
  const all = [...new Set([...profiles, ...retos.map((r) => r.profile), ...usage.map((u) => u.profile)])];
  const minutes = (ms) => (ms ? Math.round(ms / 60000) : 0);
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const rows = all.map((profile) => {
    const mine = retos.filter((r) => r.profile === profile), counted = mine.filter((r) => r.counted);
    const last = counted.at(-1), left = mine.filter((r) => r.status === 'abandonada').length, placed = retoPlacementState(mine);
    const dose = usageDose(usage.filter((u) => u.profile === profile));
    const finished = Object.values(dose).reduce((n, d) => n + d.finished, 0), abandoned = Object.values(dose).reduce((n, d) => n + d.abandoned, 0), active = Object.values(dose).reduce((n, d) => n + d.activeMs, 0);
    if (!mine.length && (remoteHistory || (!finished && !abandoned))) return '';
    return `<tr><th scope="row">${esc(nameOf(profile))}</th><td>${last ? interpolarInterfaz(rotulosUI.semanaNivel, `${last.week}`, `${last.level}`) : '—'}</td><td>${counted.length}${left ? ` (+${left} sin terminar)` : ''}</td><td>${placed.decided ? 'Nivel ' + placed.level : placed.started ? rotulosUI.enCurso : '—'}</td>${remoteHistory ? '' : `<td>${finished}</td><td>${abandoned}</td><td>${minutes(active)}</td>`}</tr>`;
  }).join('');
  return `<section class="aula-card" id="aula-reto"><div class="aula-head"><div><h2>${remoteHistory ? rotulosUI.seguimientoDelRetoSemanal : rotulosUI.usoDeLosJuegos}</h2><p>${count(retos.filter((r) => r.counted).length, rotulosUI.retoCompleto, 'retos completos')}${remoteHistory ? '' : ' · ' + count(usage.length, rotulosUI.partidaRegistrada, 'partidas registradas')}</p></div></div>
  <div class="aula-table-wrap"><table class="aula-map aula-reto-table"><thead><tr><th>${rotulosUI.estudiante}</th><th>${rotulosUI.ultimoReto}</th><th>${rotulosUI.retosCompletos}</th><th>${rotulosUI.pruebaDeNivel}</th>${remoteHistory ? '' : `<th>${rotulosUI.partidasTerminadas}</th><th>${rotulosUI.partidasDejadas}</th><th>${rotulosUI.minutosDeJuego}</th>`}</tr></thead><tbody>${rows}</tbody></table></div>
  <p class="micro">${rotulosUI.elDetallePorJuegoNivelYEstudianteAparece}</p></section>`;
}

function researchHTML(state) {
  if (!(state.classroom?.students || []).some((s) => s.code)) return '';
  const r = validResearch(state.research) ? state.research : null;
  const lists = r ? r.lists.join(', ') : '';
  const direct=usesResearchChannel(state), localExport=!!r && !direct;
  const n = localExport ? researchRows(state).length : 0;
  const nRetos = localExport ? new Set(researchRetoRows(state).map((x) => x.reto)).size : 0, nUso = localExport ? researchUseRows(state).length : 0;
  return `<details class="aula-card aula-more" id="aula-research"${r ? ' open' : ''}><summary>${rotulosUI.investigacionSoloConAutorizacionDeLasFamilias}</summary>
  <p>${rotulosUI.jugarNoInscribeANadieEnUnEstudio}</p>
  <p>${rotulosUI.paraElCanalDirectoEmitePrimeroUnaTarjeta} <a href="./investigacion.html">${rotulosUI.abrirLaConsultaDelInvestigador}</a>.</p>
  <button class="secondary" type="button" id="research-load">${rotulosUI.consultarAutorizacionVigente}</button>
  <p role="status" id="research-channel-status"></p>
  <form id="research-form" class="aula-add"><label>${rotulosUI.nombreOFolioDelEstudio}<input name="study" maxlength="80" value="${esc(r?.study || '')}" required></label>
  <label>${rotulosUI.numerosDeListaConCartaFirmadaYAsentimiento}<input name="lists" inputmode="numeric" placeholder="1-5, 7, 9" value="${esc(lists)}" required></label>
  <label class="aula-check"><input type="checkbox" name="attest" ${r ? 'checked' : ''} required> ${rotulosUI.laEscuelaConservaLasCartasDeAutorizacionDe}</label>
  <div class="button-row"><button class="primary">${rotulosUI.guardarAutorizacion}</button>${r ? `<button type="button" class="secondary" id="research-rotate">${rotulosUI.renovarLlave}</button><button type="button" class="soft-button danger" id="research-stop">${rotulosUI.dejarDeParticipar}</button>` : ''}</div></form>
  ${localExport ? `<div class="button-row"><button type="button" class="secondary" id="research-export">${interpolarInterfaz(rotulosUI.exportarDatosSinNombresRetos, `${n}`)}</button><button type="button" class="secondary" id="research-export-retos">${interpolarInterfaz(rotulosUI.exportarRetosDeLaSemana, `${nRetos}`)}</button><button type="button" class="secondary" id="research-export-uso">Exportar registro de uso (${nUso} partidas)</button></div>` : ''}
  <p role="status" id="aula-status">${esc(view.notice)}</p>
  <p class="micro">${rotulosUI.quienNoTieneAutorizacionNoApareceEnEl}</p></details>`;
}

export function initialTeacherTab(state) {
  const hasData = ['teacher', 'teacherRounds', 'teacherUsage', 'teacherRetos', 'teacherProjects', 'teacherMissions', 'teacherMultiplayer']
    .some(key => state[key]?.length) || state.classroom?.practiceViews?.some(v => v.classId === state.classroom.classId && v.endpoint === state.classroom.endpoint);
  return hasData ? 'resultados' : 'grupo';
}

export function aulaHTML(state, teacher, sections = {}) {
  if (!teacher) return '';
  const linked = !!state.classroom?.enabled && state.classroom.role === 'teacher';
  const paneFor = {
    grupo: () => (linked ? grupoHTML(state) : notLinkedHTML()) + (sections.grupo?.() || ''),
    tareas: () => (linked ? tareasHTML(state) : `<section class="aula-card"><p>${panelText.assignmentUnavailable}</p><button class="secondary" data-aula-open="grupo">${panelText.enterGroup}</button></section>`) + (sections.tareas?.() || ''),
    resultados: () => resultadosHTML(state, sections.intake?.() || '') + (sections.resultados?.() || ''),
    ajustes: () => sections.ajustes?.() || '',
  };
  const pane = paneFor[view.tab]();
  const sync = linked ? `<div class="aula-sync"><span id="aula-sync-status" role="status">${state.classroom.error?esc(state.classroom.error):state.classroom.lastSyncAt ? 'Actualizado ' + esc(new Date(state.classroom.lastSyncAt).toLocaleTimeString('es-MX', {hour: '2-digit', minute: '2-digit'})) : rotulosUI.sinConsultaTodavia}</span><button type="button" class="soft-button" id="aula-sync">${rotulosUI.actualizar}</button></div>` : '';
  return `<div class="aula-page" data-panel-view="${view.tab}"><header class="aula-header"><div><h1>${panelText.panel}</h1></div>${sync}</header>${tabsHTML()}<div id="aula-pane" role="tabpanel" aria-labelledby="aula-tab-${view.tab}" tabindex="0">${pane}</div><div class="aula-print-sheet" id="aula-print-sheet" aria-hidden="true"></div></div>`;
}

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n;]/.test(s) || /^[=+\-@]/.test(s) ? '"' + (/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"' : s;
}

export function mapCSV(state) {
  const {members, map} = classroomOperations(state);
  const head = ['estudiante', 'perfil', ...OPERATIONS.flatMap((o) => [o.id + '_banda', o.id + '_retos', o.id + '_precision', o.id + '_ritmo_min']), 'folio'];
  const rows = map.map(row => {
    const person = members.get(row.profile);
    const cells = OPERATIONS.flatMap(op => {
      const c = row.cells[op.id];
      return [BANDS[c.band].name, c.n, c.accuracy ?? '', c.rate ?? ''];
    });
    return [person.name, person.seat?.profile || person.profile || '', ...cells, person.seat?.code || ''];
  });
  return [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
}

export function bindAula(root, initial, ctx) {
  // ctx: {getState(), save, rerender, request(path, body), sync(), bindTasks(), download(name, text, type)}
  const page = root.querySelector('.aula-page');
  if (!page) return;
  // Siempre el estado vigente: una sincronización puede reemplazarlo mientras el panel está abierto.
  const current = () => ctx.getState?.() || initial;
  let state = current();
  const setNotice = (text) => {view.notice = text; const s = root.querySelector('#aula-status'); if (s) s.textContent = text;};
  const selectTab = tab => {
    if (!Object.hasOwn(panelText.tabs, tab)) return;
    view.tab = tab;
    view.notice = '';
    ctx.rerender();
    root.querySelector(`[data-aula-tab="${tab}"]`)?.focus();
  };
  root.querySelectorAll('[data-aula-tab],[data-aula-open]').forEach(button =>
    button.addEventListener('click', () => selectTab(button.dataset.aulaTab || button.dataset.aulaOpen)));
  root.querySelector('[role=tablist]')?.addEventListener('keydown', event => {
    const order = Object.keys(panelText.tabs), index = order.indexOf(view.tab);
    const move = {Home: 0, End: order.length - 1, ArrowRight: (index + 1) % order.length, ArrowLeft: (index + order.length - 1) % order.length};
    if (Object.hasOwn(move, event.key)) {
      event.preventDefault();
      selectTab(order[move[event.key]]);
    }
  });
  root.querySelector('#aula-sync')?.addEventListener('click',async()=>{view.historyAttempted=null;view.historyRefresh=true;await ctx.sync();if(root.querySelector('#aula-practice'))bindTeacherHistory(root,view,ctx);});
  root.querySelector('#aula-reference')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const rate = Number(e.currentTarget.elements.rate.value);
    if (!validReferenceRate(rate)) {e.currentTarget.elements.rate.setCustomValidity('Entre ' + REFERENCE_LIMITS.min + ' y ' + REFERENCE_LIMITS.max); e.currentTarget.reportValidity(); return;}
    const s = current();
    s.aulaSettings = {...(s.aulaSettings || {}), referenceRate: rate};
    ctx.save();
    ctx.rerender();
  });
  root.querySelector('.aula-guide')?.addEventListener('toggle', (e) => {view.guideOpen = e.currentTarget.open;});

  root.querySelector('#group-create')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget, button = form.querySelector('button.primary');
    button.disabled = true; setNotice(textoUI.creandoElGrupo);
    try {
      await ctx.createGroup(form.elements.name.value, form.elements.students.value, form.elements.endpoint.value.trim() || PORTABLE_ENDPOINT);
      view.tab = 'grupo'; view.notice = '';
    } catch (error) {setNotice(error.message); button.disabled = false;}
  });
  root.querySelector('#group-copy')?.addEventListener('click', async (e) => {
    const link = e.currentTarget.dataset.link;
    try {await navigator.clipboard.writeText(link); setNotice('Enlace copiado.');}
    catch {setNotice(textoUI.mantenPresionadoElEnlaceParaCopiarlo);}
  });
  root.querySelectorAll('[data-seat-release]').forEach((b) => b.addEventListener('click', async () => {
    // C26: en vez de una confirmación, la docente dice por qué libera el número.
    view.releasing = b.dataset.seatRelease; ctx.rerender();
  }));
  root.querySelectorAll('[data-release-reason]').forEach((b) => b.addEventListener('click', async () => {
    const id = view.releasing, reason = b.dataset.releaseReason;
    view.releasing = null;
    if (reason === 'cancel') return ctx.rerender();
    try {await ctx.request('/students/release', {id, reason}); await ctx.sync(); view.notice = reason === 'same_child' ? textoUI.numeroLiberadoSuAvanceAnteriorSeConservaUnido : textoUI.numeroLiberadoLoQueJugoLaOtraPersona; ctx.rerender();}
    catch (error) {setNotice(error.message);}
  }));
  root.querySelector('#seats-add')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const used = Math.max(0, ...students(current()).map((s) => s.list || 0));
    try {
      const names = parseRosterNames(e.currentTarget.elements.students.value, used + 1);
      if (!names.length) throw Error(textoUI.escribeAlMenosUnNombre);
      // Sólo los números viajan; los nombres se guardan aquí.
      await ctx.request('/students/seats', {students: names.map(({list}) => ({list}))});
      const st = current(); st.groupNames = {...(st.groupNames || {}), ...Object.fromEntries(names.map((n) => [n.list, n.name]))}; ctx.save();
      view.notice = `Se agregaron ${names.length}.`;
      await ctx.sync(); ctx.rerender();
    } catch (error) {setNotice(error.message);}
  });

  // Grupo
  state.rosterLabels ??= {};
  const labels = () => (current().rosterLabels ??= {});
  root.querySelectorAll('[data-roster-name]').forEach((input) => input.addEventListener('change', () => {
    state = current();
    const id = input.dataset.rosterName;
    labels()[id] = {...(labels()[id] || {}), name: input.value.trim().slice(0, 40)};
    ctx.save();
  }));
  root.querySelectorAll('[data-group-name]').forEach((input) => input.addEventListener('change', () => {
    const st = current(), list = Number(input.dataset.groupName), name = input.value.trim().slice(0, 40);
    st.groupNames = {...(st.groupNames || {})};
    if (name) st.groupNames[list] = name; else delete st.groupNames[list];
    ctx.save();
  }));
  root.querySelectorAll('[data-roster-list]').forEach((input) => input.addEventListener('change', () => {
    state = current();
    const id = input.dataset.rosterList, n = Number(input.value);
    labels()[id] = {...(labels()[id] || {}), list: Number.isInteger(n) && n > 0 && n < 1000 ? n : undefined};
    ctx.save();
  }));
  root.querySelector('#aula-add')?.addEventListener('submit', async (e) => {
    state = current();
    e.preventDefault();
    const form = e.currentTarget, button = form.querySelector('button');
    try {
      const used = Math.max(0, ...students(state).map((s) => s.list || 0));
      let rows = parseRosterNames(form.elements.names.value, used + 1);
      if (!rows.length) {
        const count = Number(form.elements.count.value);
        if (!Number.isInteger(count) || count < 1 || count > JOIN_BATCH_MAX) throw Error(textoUI.escribeAlMenosUnNombreOIndicaCuantas);
        rows = Array.from({length: count}, (_, i) => ({list: used + 1 + i, name: ''}));
      }
      button.disabled = true;
      setNotice(textoUI.creandoCodigos);
      const result = await ctx.request('/students/codes', {count: rows.length});
      if (!Array.isArray(result.codes) || result.codes.length !== rows.length) throw Error(textoUI.elAulaNoDevolvioTodosLosCodigos);
      state = current();
      state.joinCards ??= {};
      result.codes.forEach((c, i) => {
        labels()[c.id] = {name: rows[i].name, list: rows[i].list};
        state.joinCards[c.id] = {code: c.code, expiresAt: c.expiresAt, endpoint: new URL(state.classroom.endpoint).origin};
      });
      ctx.save();
      view.notice = interpolarInterfaz(textoUI.listoTarjetaImprimelasYEntregalasEnMano, `${rows.length}`, `${rows.length === 1 ? '' : 's'}`);
      await ctx.sync();
      ctx.rerender();
    } catch (error) {
      setNotice(error.message);
      button.disabled = false;
    }
  });
  const print = (ids) => {
    state = current();
    const sheet = root.querySelector('#aula-print-sheet');
    const list = students(state).filter((s) => ids.includes(s.id) && state.joinCards?.[s.id]);
    sheet.innerHTML = list.map((s) => cardHTML(state, s, state.joinCards[s.id])).join('');
    document.body.classList.add('printing-cards');
    const done = () => {document.body.classList.remove('printing-cards'); window.removeEventListener('afterprint', done);};
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(done, 1500);
  };
  root.querySelector('#aula-print-all')?.addEventListener('click', () => print(students(state).filter((s) => s.pending).map((s) => s.id)));
  root.querySelectorAll('[data-print-one]').forEach((b) => b.addEventListener('click', () => print([b.dataset.printOne])));
  root.querySelectorAll('[data-roster-revoke]').forEach((b) => b.addEventListener('click', async () => {
    state = current();
    const id = b.dataset.rosterRevoke, s = students(state).find((x) => x.id === id);
    const who = s?.label?.name || (s?.list ? 'Nº ' + s.list : 'este acceso');
    if (!confirm(interpolarInterfaz(textoUI.quitarADelGrupoSuCodigoOInvitacionDejara, `${who}`))) return;
    try {
      await ctx.request('/students/revoke', {id});
      delete current().joinCards?.[id];
      ctx.save();
      await ctx.sync();
      ctx.rerender();
    } catch (error) {setNotice(error.message);}
  }));
  root.querySelectorAll('[data-issue-card]').forEach(button=>button.addEventListener('click',async()=>{
    button.disabled=true;
    try{
      const id=button.dataset.issueCard, initialRoom=state.classroom.classId, card=await ctx.request('/students/card',{id});
      const st=current();if(st.classroom?.classId!==initialRoom)return;
      (st.joinCards ||= {})[id]={...card,endpoint:st.classroom.endpoint};
      ctx.save();ctx.rerender();print([id]);
    }catch(error){setNotice(error.message);}
    finally{button.disabled=false;}
  }));
  // Al unirse, el código guardado ya no sirve: se elimina de este dispositivo.
  for (const s of state.classroom?.students || []) if (!s.pending && state.joinCards?.[s.id] && !state.joinCards[s.id].person) {delete state.joinCards[s.id]; ctx.save();}

  // Tareas: el formulario existente, con nombres en lugar de identificadores.
  if (root.querySelector('#class-task')) {
    root.querySelectorAll('#class-task input[name=recipient]').forEach((input) => {
      const label = input.closest('label');
      if (label) label.lastChild.textContent = ' ' + displayName(state, input.value);
    });
  }
  if (root.querySelector('#class-task,#class-task-legacy,#class-invite')) ctx.bindTasks();

  bindTeacherHistory(root,view,ctx);
  root.querySelector('#aula-practice-series')?.addEventListener('change',e=>{view.practiceSeries=e.target.value; ctx.rerender(); root.querySelector('#aula-practice-series')?.focus();});
  root.querySelector('#aula-practice-person')?.addEventListener('change',e=>{view.practicePerson=e.target.value; ctx.rerender(); root.querySelector('#aula-practice-person')?.focus();});
  // Resultados
  root.querySelector('#aula-op')?.addEventListener('change', (e) => {view.op = e.target.value; ctx.rerender(); root.querySelector('#aula-op')?.focus();});
  root.querySelector('#aula-scope')?.addEventListener('change', (e) => {view.scope = e.target.value; ctx.rerender(); root.querySelector('#aula-scope')?.focus();});
  root.querySelectorAll('[data-map-op]').forEach((b) => b.addEventListener('click', () => {
    view.op = b.dataset.mapOp; view.scope = b.dataset.mapProfile; ctx.rerender();
    const target = root.querySelector('#aula-heat-section');
    target?.scrollIntoView({block: 'start', behavior: 'smooth'});
  }));
  root.querySelector('#aula-export-map')?.addEventListener('click', () => ctx.download('sendero-mapa-por-operacion.csv', '﻿' + mapCSV(state), 'text/csv'));
  const channelStatus=message=>{const target=root.querySelector('#research-channel-status');if(target)target.textContent=message;};
  const hasChannel=usesResearchChannel(state);
  const showKey=key=>{
    if(!key)return;
    const n=root.querySelector('#research-channel-status');if(!n)return;
    const p=document.createElement('p');p.textContent=textoUI.llaveDelInvestigadorEntregalaPorUnMedioPrivado;
    const field=document.createElement('input');field.readOnly=true;field.value=key;field.setAttribute('aria-label',textoUI.llaveDelInvestigador);n.replaceChildren(p,field);field.select();
  };
  root.querySelector('#research-load')?.addEventListener('click',async()=>{
    try{const st=current(),boundary=st.classroom,info=await ctx.request('/research/study',null);
      if(current().classroom?.token!==boundary.token)return;
      if(info.lists.length)st.research={...researchSettings({study:info.study,lists:info.lists.join(','),attest:true}),revision:info.revision};else delete st.research;st.researchRevision=info.revision;
      ctx.save();ctx.rerender();channelStatus(info.lists.length?textoUI.numerosAutorizados+info.lists.join(', '):'No hay participantes autorizados.');
    }catch(error){channelStatus(error.message);}
  });
  root.querySelector('#research-form')?.addEventListener('submit',async e=>{
    e.preventDefault();const f=e.currentTarget.elements,st=current(),boundary=st.classroom;
    try{
      const settings=researchSettings({study:f.study.value,lists:f.lists.value,attest:f.attest.checked});
      const saved=hasChannel?await ctx.request('/research/study',{study:settings.study,lists:settings.lists,attest:true,revision:st.research?.revision??st.researchRevision}):{};
      if(current().classroom?.token!==boundary.token)return;
      current().research={...settings,revision:saved.revision};current().researchRevision=saved.revision;ctx.save();ctx.rerender();
      channelStatus(hasChannel?textoUI.autorizacionGuardadaEnElAula:textoUI.estudioGuardadoSoloEnEsteDispositivo);showKey(saved.key);
    }catch(error){channelStatus(error.message);}
  });
  root.querySelector('#research-rotate')?.addEventListener('click',async()=>{
    try{const st=current(),r=st.research;if(!r||!hasChannel)return;
      if(!confirm(textoUI.renovarLaLlaveLaAnteriorDejaraDeFuncionar))return;
      const saved=await ctx.request('/research/study',{study:r.study,lists:r.lists,attest:true,rotate:true,revision:r.revision});r.revision=saved.revision;st.researchRevision=saved.revision;ctx.save();showKey(saved.key);
    }catch(error){channelStatus(error.message);}
  });
  // C27 · Opciones del reto para el grupo.
  const retoForm = root.querySelector('#reto-options-form');
  retoForm?.addEventListener('change', () => { root.querySelector('#reto-options-detail').hidden = new FormData(retoForm).get('who') !== 'group'; });
  retoForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(retoForm), options = data.get('who') === 'group' ? {clock: data.get('clock') === 'true', feedback: String(data.get('feedback'))} : null;
    const before = JSON.stringify(current().classroom.retoOptions || null);
    try {
      const result = await ctx.request('/reto', {options});
      current().classroom.retoOptions = result.reto ?? null; ctx.save();
      view.notice = JSON.stringify(result.reto ?? null) === before ? textoUI.lasOpcionesDelRetoNoCambiaron : result.reto ? textoUI.opcionesDelRetoGuardadasParaTodoElGrupo : textoUI.listoCadaDispositivoEligeSusOpcionesDelReto;
      ctx.rerender();
    } catch (error) {setNotice(error.message);}
  });
  // Lectura de un punto de la gráfica: al pasar el puntero o al enfocarlo con el teclado.
  const tip = root.querySelector('#reto-tip');
  if (tip) {
    const show = (point) => {
      const card = tip.parentElement.getBoundingClientRect(), dot = point.querySelector('.dot').getBoundingClientRect();
      tip.textContent = point.dataset.tip; tip.hidden = false;
      const left = Math.min(Math.max(8, dot.left - card.left + dot.width / 2 - tip.offsetWidth / 2), card.width - tip.offsetWidth - 8);
      tip.style.left = left + 'px'; tip.style.top = (dot.top - card.top - tip.offsetHeight - 10) + 'px';
    };
    root.querySelectorAll('.reto-chart-point').forEach((point) => {
      point.addEventListener('pointerenter', () => show(point)); point.addEventListener('focus', () => show(point));
      point.addEventListener('pointerleave', () => { if (document.activeElement !== point) tip.hidden = true; }); point.addEventListener('blur', () => { tip.hidden = true; });
    });
  }
  for (const [id, name, make] of [['#research-export-retos', 'sendero-investigacion-retos-sin-nombres.csv', researchRetoCSV], ['#research-export-uso', 'sendero-investigacion-uso-sin-nombres.csv', researchUseCSV]])
    root.querySelector(id)?.addEventListener('click', () => {
      try {ctx.download(name, '\ufeff' + make(current()), 'text/csv');}
      catch (error) {setNotice(error.message);}
    });
  root.querySelector('#research-stop')?.addEventListener('click',async()=>{
    try{const st=current(),r=st.research;if(!r)return;
      if(hasChannel){const saved=await ctx.request('/research/study',{study:r.study,lists:[],revision:r.revision});st.researchRevision=saved.revision;}
      delete st.research;ctx.save();ctx.rerender();channelStatus(textoUI.seRetiroLaAutorizacionDeTodoElGrupo);
    }catch(error){channelStatus(error.message);}
  });
  root.querySelector('#research-export')?.addEventListener('click', () => {
    try {ctx.download('sendero-investigacion-sin-nombres.csv', '﻿' + researchCSV(current()), 'text/csv');}
    catch (error) {setNotice(error.message);}
  });
}
