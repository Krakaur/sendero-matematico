// Panel docente separado del juego: Grupo, Tareas y Resultados.
// Los nombres del grupo se quedan en este dispositivo; al servidor sólo viajan códigos y perfiles.
import qrcode from './vendor/qrcode.mjs';
import {OPERATIONS, BANDS, THRESHOLDS, REFERENCE_LIMITS, validReferenceRate, itemEvidence, operationMap, masteryByOperation, factGrid, gameTaskRows, summarizeItems} from './aula-metrics.js';
import {latestTasks, isAssignedTask, taskDescription} from './assignments.js';
import {joinLink, formatJoinCode, JOIN_BATCH_MAX} from './join-code.js';
import {PORTABLE_ENDPOINT} from './portable-account.js';
import {validateRoundReport, mergeRounds} from './arcade.js';
import {taskFormHTML} from './assignment-view.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
export const PUBLIC_APP_URL = 'https://krakaur.github.io/sendero-matematico/';
const view = {tab: 'grupo', op: 'multi', scope: 'all', printing: null, notice: ''};

export function setAulaTab(tab) {if (['grupo', 'tareas', 'resultados'].includes(tab)) view.tab = tab;}

function students(state) {
  return (state.classroom?.students || []).map((s, i) => {
    const label = state.rosterLabels?.[s.id] || {};
    return {...s, label, list: Number.isInteger(label.list) ? label.list : Number(s.enrollment?.listNumber) || null, order: i};
  }).sort((a, b) => (a.list ?? 999) - (b.list ?? 999) || a.order - b.order);
}

export function displayName(state, profile) {
  const s = (state.classroom?.students || []).find((x) => x.profile === profile);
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

export function qrSVG(text, label = 'Código QR') {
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
  const tabs = [['grupo', 'Grupo'], ['tareas', 'Tareas'], ['resultados', 'Resultados']];
  return `<nav class="aula-tabs" role="tablist" aria-label="Panel docente">${tabs.map(([id, name]) => `<button type="button" role="tab" id="aula-tab-${id}" aria-selected="${view.tab === id}" aria-controls="aula-pane" data-aula-tab="${id}" class="${view.tab === id ? 'active' : ''}">${name}</button>`).join('')}</nav>`;
}

function notLinkedHTML() {
  return `<section class="aula-card"><h2>Conecta tu aula</h2><p>Para dar de alta al grupo, asignar tareas y ver resultados, vincula primero la invitación docente de tu aula.</p><a class="primary" href="#docentes">Vincular en Docentes ↗</a><p class="micro">Sin aula conectada puedes seguir usando los informes por archivo desde Docentes.</p></section>`;
}

function cardHTML(state, s, card) {
  const link = joinLink(appBase(), card.endpoint || state.classroom.endpoint, card.code);
  const custom = new URL(card.endpoint || state.classroom.endpoint).origin !== new URL(PORTABLE_ENDPOINT).origin;
  const who = s.label?.name ? `${s.list ? s.list + '. ' : ''}${s.label.name}` : s.list ? 'Nº ' + s.list : 'Estudiante';
  return `<article class="join-card"><header><strong>sendero.</strong><span>Mi grupo</span></header><div class="join-card-name">${esc(who)}</div><div class="join-card-body">${qrSVG(link, 'QR para unirse: ' + who)}<div><span class="join-card-label">Tu código</span><div class="join-card-code">${esc(formatJoinCode(card.code))}</div><ol><li>Abre Sendero y entra con tu perfil de estudiante.</li><li>Escanea el QR o toca «Unirme a mi grupo» y escribe el código.</li></ol></div></div><footer>Un solo uso · válido hasta ${esc(new Date(card.expiresAt).toLocaleDateString('es-MX'))}${custom ? ' · servidor ' + esc(new URL(card.endpoint || state.classroom.endpoint).host) : ''}</footer></article>`;
}

function grupoHTML(state) {
  const link = state.classroom;
  const list = students(state);
  const joined = list.filter((s) => !s.pending).length, pending = list.length - joined;
  const canCodes = link.capabilities?.includes('join-codes-v1');
  const printable = list.filter((s) => s.pending && state.joinCards?.[s.id]);
  const rows = list.map((s) => {
    const card = state.joinCards?.[s.id];
    const status = s.pending ? `<span class="aula-pill pending">Pendiente</span>${card ? '' : ' <span class="micro">código no guardado aquí</span>'}` : s.profile ? '<span class="aula-pill ok">Unido</span>' : '<span class="aula-pill">Invitación por archivo</span>';
    return `<tr><td><input class="aula-list" type="number" min="1" max="999" value="${s.list ?? ''}" data-roster-list="${esc(s.id)}" aria-label="Número de lista"></td><td><input class="aula-name" maxlength="40" value="${esc(s.label?.name || '')}" placeholder="${s.profile ? 'Perfil ' + esc(s.profile.slice(0, 6)) : 'Sin nombre'}" data-roster-name="${esc(s.id)}" aria-label="Nombre o alias"></td><td>${status}</td><td class="aula-actions">${s.pending && card ? `<button type="button" class="soft-button" data-print-one="${esc(s.id)}">Tarjeta</button>` : ''}<button type="button" class="soft-button danger" data-roster-revoke="${esc(s.id)}">Quitar</button></td></tr>`;
  }).join('');
  return `<section class="aula-card"><div class="aula-head"><div><h2>Tu grupo</h2><p>${list.length} en la lista · ${joined} unidos · ${pending} pendientes</p></div>${printable.length ? `<button type="button" class="primary" id="aula-print-all">Imprimir ${printable.length} tarjeta${printable.length === 1 ? '' : 's'}</button>` : ''}</div>
  ${list.length ? `<div class="aula-table-wrap"><table class="aula-roster"><thead><tr><th>Nº</th><th>Nombre o alias</th><th>Estado</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody>${rows}</tbody></table></div><p class="micro">Los nombres y números se guardan sólo en este dispositivo. Cambiarlos aquí no avisa al estudiante.</p>` : '<p>Aún no hay estudiantes. Crea las tarjetas de acceso abajo.</p>'}
  </section>
  <section class="aula-card"><h2>Dar de alta al grupo</h2>${canCodes ? `<p>Escribe un nombre o alias por línea; puedes empezar con el número de lista («12 Ana»). Cada estudiante recibirá una tarjeta con un código corto y un QR de un solo uso.</p><form id="aula-add" class="aula-add"><label>Lista del grupo<textarea name="names" rows="7" placeholder="1 Ana&#10;2 Beto&#10;3 Carla"></textarea></label><div class="aula-add-alt"><span>o sólo crea</span><label class="aula-inline"><input name="count" type="number" min="1" max="${JOIN_BATCH_MAX}" inputmode="numeric" placeholder="10"> tarjetas sin nombre</label></div><button class="primary">Crear tarjetas</button><p class="micro">Al servidor sólo viaja la cantidad: los nombres no salen de este dispositivo. Los códigos caducan en 30 días y se invalidan al usarse.</p></form>` : '<p>El servidor de esta aula todavía no admite códigos cortos. Puedes seguir creando invitaciones por archivo desde Docentes.</p>'}<p role="status" id="aula-status">${esc(view.notice)}</p></section>`;
}

function taskProgressHTML(state, t) {
  if (t.contentId === 'game-round') {
    const rows = gameTaskRows(t, state.teacherRounds || []);
    const done = rows.filter((r) => r.rounds).length;
    return `<details class="aula-task-progress"><summary>${done} de ${rows.length} con al menos una ronda</summary><table class="aula-mini"><thead><tr><th>Estudiante</th><th>Rondas</th><th>Mejor</th><th>A la primera</th><th>Ritmo</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(displayName(state, r.profile))}</td><td>${r.rounds}</td><td>${r.best ? r.best.result.solved + ' aciertos · ' + r.best.result.rank + 'º' : '—'}</td><td>${r.summary.accuracy ?? '—'}${r.summary.accuracy === null ? '' : '%'}</td><td>${r.summary.rate ? r.summary.rate + '/min' : '—'}</td></tr>`).join('')}</tbody></table></details>`;
  }
  const delivered = new Set((state.teacher || []).filter((s) => s.assignment && s.assignment.classId === t.classId && s.assignment.id === t.id && s.assignment.version === t.version).map((s) => s.profile));
  return `<p class="micro">${t.recipientProfileIds.filter((p) => delivered.has(p)).length} de ${t.recipientProfileIds.length} entregas recibidas.</p>`;
}

function tareasHTML(state) {
  const link = state.classroom;
  const tasks = latestTasks(link.tasks || []).filter(isAssignedTask).reverse();
  const list = tasks.length ? tasks.map((t) => `<article class="aula-task"><div class="aula-task-top"><span class="aula-task-kind ${t.contentId === 'game-round' ? 'game' : ''}">${t.contentId === 'game-round' ? 'Juego' : 'Práctica'}</span><strong>${esc(t.title)}</strong><span class="micro">v${t.version}</span></div><p>${esc(taskDescription(t))}</p>${taskProgressHTML(state, t)}</article>`).join('') : '<p>Todavía no hay tareas publicadas.</p>';
  return `<section class="aula-card"><h2>Tareas publicadas</h2>${list}</section><section class="aula-card aula-task-form"><h2>Nueva tarea</h2><p class="micro">Una tarea es <strong>contenido</strong> (qué hechos) más <strong>modo de juego</strong> (cómo se practican). Con tablas, sumas o restas puedes elegir Río rápido o Carrera a la meta.</p>${taskFormHTML(state)}</section>`;
}

export const referenceRate = (state) => validReferenceRate(state.aulaSettings?.referenceRate) ? state.aulaSettings.referenceRate : THRESHOLDS.referenceRate;

function readingGuideHTML(state) {
  const ref = referenceRate(state);
  return `<details class="aula-guide" ${view.guideOpen === false ? '' : 'open'}><summary>Cómo leer estos datos</summary><div class="aula-guide-body">
  <p><strong>Qué se cuenta.</strong> Cada reto de cálculo que llegó al estudiante, ya sea en una partida (práctica guiada o carrera) o en Río rápido. Los talleres y problemas de razonamiento no entran en este mapa.</p>
  <p><strong>Precisión</strong> es el porcentaje de retos acertados en el primer intento. Un reto sin respuesta porque la compuerta pasó cuenta como no acertado.</p>
  <p><strong>Ritmo</strong> es cuántos aciertos por minuto lograría el estudiante con su tiempo típico (mediana) de respuesta en aciertos a la primera, sin pistas ni interrupciones. Depende del dispositivo y de si responde con teclado o con toques.</p>
  <ul class="aula-legend">
   <li><span class="band band-fluido"></span><strong>${BANDS.fluido.name}</strong>: precisión de ${THRESHOLDS.accurate}% o más y ritmo igual o mayor al de referencia (${ref} por minuto, unos ${Math.round(60 / ref)} segundos por acierto).</li>
   <li><span class="band band-seguro"></span><strong>${BANDS.seguro.name}</strong>: precisión de ${THRESHOLDS.accurate}% o más con un ritmo menor. Sabe los hechos; aún los calcula.</li>
   <li><span class="band band-practica"></span><strong>${BANDS.practica.name}</strong>: precisión entre ${THRESHOLDS.practicing}% y ${THRESHOLDS.accurate - 1}%.</li>
   <li><span class="band band-revisar"></span><strong>${BANDS.revisar.name}</strong>: precisión menor a ${THRESHOLDS.practicing}%.</li>
   <li><span class="band band-sin"></span><strong>${BANDS.sin.name}</strong>: menos de ${THRESHOLDS.minItems} retos en esa operación (en el mapa por hecho, menos de ${THRESHOLDS.minFact} intentos).</li>
  </ul>
  <form class="aula-reference" id="aula-reference"><label>Ritmo de referencia del grupo <input name="rate" type="number" min="${REFERENCE_LIMITS.min}" max="${REFERENCE_LIMITS.max}" step="0.5" value="${ref}" inputmode="decimal"> aciertos por minuto</label><button class="soft-button">Aplicar</button><span class="micro">Valor inicial: ${THRESHOLDS.referenceRate} por minuto, línea base del nivel más básico (unos 20 s por respuesta en aritmética simple). Súbalo cuando el grupo lo supere. Sólo cambia esta lectura; no cambia el juego.</span></form>
  <p><strong>Límites.</strong> Son indicadores de práctica, no calificaciones ni diagnósticos. Pocos datos pueden cambiar mucho la banda; la carrera añade presión de tiempo que algunos estudiantes resienten. Úsalos para decidir qué practicar, junto con lo que observas en clase.</p></div></details>`;
}

function bandChip(cell) {
  const label = BANDS[cell.band].short;
  const detail = cell.band === 'sin' ? (cell.n ? `${cell.n} retos` : '—') : `${cell.accuracy}%${cell.rate ? ' · ' + cell.rate + '/min' : ''}`;
  return `<span class="band-chip band-${cell.band}"><strong>${label}</strong><small>${detail}</small></span>`;
}

function resultadosHTML(state) {
  const roster = students(state).filter((s) => s.profile);
  const items = itemEvidence(state.teacher || [], state.teacherRounds || []);
  const known = new Set(roster.map((s) => s.profile));
  const extra = [...new Set(items.map((i) => i.profile))].filter((p) => !known.has(p));
  const profiles = [...roster.map((s) => s.profile), ...extra];
  const ref = referenceRate(state);
  const map = operationMap(profiles, items, ref);
  const mastery = masteryByOperation(map);
  const op = OPERATIONS.find((o) => o.id === view.op) || OPERATIONS[2];
  const scope = view.scope !== 'all' && profiles.includes(view.scope) ? view.scope : null;
  const grid = factGrid(items, op.id, scope, ref);
  const masteryHTML = `<div class="aula-mastery">${OPERATIONS.map((o) => {
    const m = mastery[o.id];
    const bar = ['fluido', 'seguro', 'practica', 'revisar', 'sin'].map((b) => m.counts[b] ? `<span class="band-${b}" style="flex:${m.counts[b]}" title="${BANDS[b].name}: ${m.counts[b]}"></span>` : '').join('');
    return `<div class="aula-mastery-card"><span class="aula-op">${o.symbol}</span><strong>${o.name}</strong><div class="aula-bar">${bar || '<span class="band-sin" style="flex:1"></span>'}</div><small>${m.fluent} de ${m.students} fluidos · ${m.withData} con datos</small></div>`;
  }).join('')}</div>`;
  const table = profiles.length ? `<div class="aula-table-wrap"><table class="aula-map"><thead><tr><th>Estudiante</th>${OPERATIONS.map((o) => `<th>${o.name}</th>`).join('')}</tr></thead><tbody>${map.map((row) => `<tr><th scope="row">${esc(displayName(state, row.profile))}</th>${OPERATIONS.map((o) => `<td><button type="button" class="aula-cell" data-map-profile="${esc(row.profile)}" data-map-op="${o.id}" aria-label="${esc(displayName(state, row.profile))}, ${o.name}: ${BANDS[row.cells[o.id].band].name}">${bandChip(row.cells[o.id])}</button></td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p>Aún no hay estudiantes unidos ni informes recibidos.</p>';
  const symbol = op.symbol;
  const heat = grid.rows.length ? `<div class="aula-table-wrap"><table class="aula-heat" aria-label="Mapa de calor por hecho: ${esc(op.name)}"><thead><tr><th>${symbol}</th>${grid.cols.map((b) => `<th>${b}</th>`).join('')}</tr></thead><tbody>${grid.rows.map((a) => `<tr><th scope="row">${a}</th>${grid.cols.map((b) => {
    const c = grid.cells[a + ',' + b];
    if (!c) return '<td class="heat-empty"></td>';
    const tip = `${a} ${symbol} ${b}: ${c.first} de ${c.n} a la primera${c.medianMs ? ' · ' + (c.medianMs / 1000).toFixed(1) + ' s' : ''}`;
    return `<td class="band-${c.band}" title="${esc(tip)}"><span class="sr-only">${esc(tip)}</span>${c.n}</td>`;
  }).join('')}</tr>`).join('')}</tbody></table></div><p class="micro">Cada celda muestra cuántas veces apareció el hecho; el color sigue las mismas bandas. Pasa el cursor o toca para ver el detalle.</p>` : '<p>No hay intentos de esta operación en el alcance elegido.</p>';
  const hardest = grid.hardest.length ? `<div class="aula-hardest"><h4>Hechos para repasar primero</h4>${grid.hardest.map((h) => {const [a, b] = h.key.split(','); return `<span class="band-chip band-${h.band}"><strong>${a} ${symbol} ${b}</strong><small>${h.first}/${h.n}${h.medianMs ? ' · ' + (h.medianMs / 1000).toFixed(1) + ' s' : ''}</small></span>`;}).join('')}</div>` : '';
  const totals = summarizeItems(items);
  return `${readingGuideHTML(state)}
  <section class="aula-card"><div class="aula-head"><div><h2>Dominio por operación</h2><p>${totals.n} retos de ${profiles.length} estudiantes · ${(state.teacherRounds || []).length} rondas de Río rápido</p></div><div class="aula-head-actions"><button type="button" class="secondary" id="aula-export-map" ${profiles.length ? '' : 'disabled'}>Exportar mapa CSV</button><label class="secondary aula-file">Importar rondas<input type="file" id="aula-import-rounds" accept="application/json,.json" multiple hidden></label></div></div>${masteryHTML}</section>
  <section class="aula-card"><h2>Mapa por operación</h2><p class="micro">Toca una celda para ver sus hechos abajo.</p>${table}</section>
  <section class="aula-card" id="aula-heat-section"><div class="aula-head"><h2>Hechos de ${esc(op.name.toLowerCase())}</h2><div class="aula-filters"><label>Operación<select id="aula-op">${OPERATIONS.map((o) => `<option value="${o.id}" ${o.id === op.id ? 'selected' : ''}>${o.name}</option>`).join('')}</select></label><label>Alcance<select id="aula-scope"><option value="all">Todo el grupo</option>${profiles.map((p) => `<option value="${esc(p)}" ${p === scope ? 'selected' : ''}>${esc(displayName(state, p))}</option>`).join('')}</select></label></div></div>${heat}${hardest}</section>`;
}

export function aulaHTML(state, teacher) {
  if (!teacher) return `<section class="aula-card"><h2>Panel docente</h2><p>Este panel es para perfiles docentes. Si eres estudiante, únete a tu grupo desde Explorar.</p><a class="primary" href="#explorar">Ir a Explorar</a></section>`;
  const linked = !!state.classroom?.enabled && state.classroom.role === 'teacher';
  const pane = !linked ? notLinkedHTML() : view.tab === 'tareas' ? tareasHTML(state) : view.tab === 'resultados' ? resultadosHTML(state) : grupoHTML(state);
  const sync = linked ? `<div class="aula-sync"><span>${state.classroom.lastSyncAt ? 'Actualizado ' + esc(new Date(state.classroom.lastSyncAt).toLocaleTimeString('es-MX', {hour: '2-digit', minute: '2-digit'})) : 'Sin consulta todavía'}</span><button type="button" class="soft-button" id="aula-sync">Actualizar</button></div>` : '';
  return `<div class="aula-page"><header class="aula-header"><div><span class="eyebrow">Panel docente</span><h1>Mi grupo</h1></div>${sync}</header>${tabsHTML()}<div id="aula-pane" role="tabpanel" aria-labelledby="aula-tab-${view.tab}">${pane}</div><div class="aula-print-sheet" id="aula-print-sheet" aria-hidden="true"></div></div>`;
}

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n;]/.test(s) || /^[=+\-@]/.test(s) ? '"' + (/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"' : s;
}

export function mapCSV(state) {
  const items = itemEvidence(state.teacher || [], state.teacherRounds || []);
  const profiles = [...new Set([...students(state).filter((s) => s.profile).map((s) => s.profile), ...items.map((i) => i.profile)])];
  const map = operationMap(profiles, items, referenceRate(state));
  const head = ['estudiante', 'perfil', ...OPERATIONS.flatMap((o) => [o.id + '_banda', o.id + '_retos', o.id + '_precision', o.id + '_ritmo_min'])];
  const rows = map.map((r) => [displayName(state, r.profile), r.profile, ...OPERATIONS.flatMap((o) => {const c = r.cells[o.id]; return [BANDS[c.band].name, c.n, c.accuracy ?? '', c.rate ?? ''];})]);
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
  root.querySelectorAll('[data-aula-tab]').forEach((b) => b.addEventListener('click', () => {view.tab = b.dataset.aulaTab; view.notice = ''; ctx.rerender(); root.querySelector(`[data-aula-tab="${view.tab}"]`)?.focus();}));
  root.querySelector('[role=tablist]')?.addEventListener('keydown', (e) => {
    const order = ['grupo', 'tareas', 'resultados'], i = order.indexOf(view.tab);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {view.tab = order[(i + (e.key === 'ArrowRight' ? 1 : 2)) % 3]; ctx.rerender(); root.querySelector(`[data-aula-tab="${view.tab}"]`)?.focus();}
  });
  root.querySelector('#aula-sync')?.addEventListener('click', () => ctx.sync());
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

  // Grupo
  state.rosterLabels ??= {};
  const labels = () => (current().rosterLabels ??= {});
  root.querySelectorAll('[data-roster-name]').forEach((input) => input.addEventListener('change', () => {
    state = current();
    const id = input.dataset.rosterName;
    labels()[id] = {...(labels()[id] || {}), name: input.value.trim().slice(0, 40)};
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
        if (!Number.isInteger(count) || count < 1 || count > JOIN_BATCH_MAX) throw Error('Escribe al menos un nombre o indica cuántas tarjetas crear.');
        rows = Array.from({length: count}, (_, i) => ({list: used + 1 + i, name: ''}));
      }
      button.disabled = true;
      setNotice('Creando códigos…');
      const result = await ctx.request('/students/codes', {count: rows.length});
      if (!Array.isArray(result.codes) || result.codes.length !== rows.length) throw Error('El aula no devolvió todos los códigos.');
      state = current();
      state.joinCards ??= {};
      result.codes.forEach((c, i) => {
        labels()[c.id] = {name: rows[i].name, list: rows[i].list};
        state.joinCards[c.id] = {code: c.code, expiresAt: c.expiresAt, endpoint: new URL(state.classroom.endpoint).origin};
      });
      ctx.save();
      view.notice = `Listo: ${rows.length} tarjeta${rows.length === 1 ? '' : 's'}. Imprímelas y entrégalas en mano.`;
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
    if (!confirm(`¿Quitar a ${who} del grupo? Su código o invitación dejará de funcionar. Los informes ya recibidos se conservan.`)) return;
    try {
      await ctx.request('/students/revoke', {id});
      delete current().joinCards?.[id];
      ctx.save();
      await ctx.sync();
      ctx.rerender();
    } catch (error) {setNotice(error.message);}
  }));
  // Al unirse, el código guardado ya no sirve: se elimina de este dispositivo.
  for (const s of state.classroom?.students || []) if (!s.pending && state.joinCards?.[s.id]) {delete state.joinCards[s.id]; ctx.save();}

  // Tareas: el formulario existente, con nombres en lugar de identificadores.
  if (root.querySelector('#class-task')) {
    root.querySelectorAll('#class-task input[name=recipient]').forEach((input) => {
      const label = input.closest('label');
      if (label) label.lastChild.textContent = ' ' + displayName(state, input.value);
    });
    ctx.bindTasks();
  }

  // Resultados
  root.querySelector('#aula-op')?.addEventListener('change', (e) => {view.op = e.target.value; ctx.rerender(); root.querySelector('#aula-op')?.focus();});
  root.querySelector('#aula-scope')?.addEventListener('change', (e) => {view.scope = e.target.value; ctx.rerender(); root.querySelector('#aula-scope')?.focus();});
  root.querySelectorAll('[data-map-op]').forEach((b) => b.addEventListener('click', () => {
    view.op = b.dataset.mapOp; view.scope = b.dataset.mapProfile; ctx.rerender();
    const target = root.querySelector('#aula-heat-section');
    target?.scrollIntoView({block: 'start', behavior: 'smooth'});
  }));
  root.querySelector('#aula-export-map')?.addEventListener('click', () => ctx.download('sendero-mapa-por-operacion.csv', '﻿' + mapCSV(state), 'text/csv'));
  root.querySelector('#aula-import-rounds')?.addEventListener('change', async (e) => {
    state = current();
    try {
      let merged = state.teacherRounds || [], added = 0;
      for (const file of e.target.files) {
        if (file.size > 10 * 1024 * 1024) throw Error('El archivo supera 10 MB.');
        const report = validateRoundReport(JSON.parse(await file.text()));
        const result = mergeRounds(merged, report.rounds);
        merged = result.rounds; added += result.added;
      }
      state.teacherRounds = merged;
      ctx.save();
      alert(`Se importaron ${added} rondas nuevas.`);
      ctx.rerender();
    } catch (error) {alert('No se pudo importar: ' + error.message);}
  });
}
