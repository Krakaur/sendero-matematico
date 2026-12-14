// Capa 3 · Investigación con autorización (C25).
// Jugar nunca inscribe a nadie en un estudio. La escuela decide participar, conserva las cartas de
// autorización de las familias y el asentimiento de cada estudiante, y marca aquí qué números de
// lista tienen ambas. Sólo esos números se exportan, identificados por su código seudónimo; los
// nombres, los perfiles y las notas libres no salen del dispositivo de la docente.
import {profilesOfSeat} from './groups.js';

export const RESEARCH_VERSION = 'research-1';
export const RESEARCH_SCHEMA = 'sendero.research-csv.v2';

// «1-5, 7, 9» → [1,2,3,4,5,7,9]
export function parseListRanges(text) {
  const out = new Set();
  for (const part of String(text ?? '').split(/[,;\s]+/).filter(Boolean)) {
    const m = part.match(/^(\d{1,3})(?:-(\d{1,3}))?$/);
    if (!m) throw Error(`No entiendo «${part}». Escribe números como 1-5, 7, 9.`);
    const a = Number(m[1]), b = m[2] ? Number(m[2]) : a;
    if (a < 1 || b > 999 || b < a) throw Error(`Revisa «${part}»: los números van de 1 a 999.`);
    if (b - a > 60) throw Error(`El intervalo «${part}» es demasiado grande.`);
    for (let n = a; n <= b; n++) out.add(n);
  }
  return [...out].sort((x, y) => x - y);
}

export function validResearch(r) {
  return !!r && r.version === RESEARCH_VERSION && typeof r.study === 'string' && r.study.trim().length >= 2 && r.study.length <= 80
    && Array.isArray(r.lists) && r.lists.length > 0 && r.lists.every((n) => Number.isInteger(n) && n >= 1 && n <= 999)
    && typeof r.attestedAt === 'string';
}

export function researchSettings({study, lists, attest}, at = new Date().toISOString()) {
  if (!attest) throw Error('Marca la casilla sólo si la escuela conserva las autorizaciones y los asentimientos.');
  const clean = String(study ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim();
  if (clean.length < 2 || clean.length > 80) throw Error('Escribe el nombre o el folio del estudio (de 2 a 80 caracteres).');
  const parsed = parseListRanges(lists);
  if (!parsed.length) throw Error('Escribe los números de lista con autorización.');
  return {version: RESEARCH_VERSION, study: clean, lists: parsed, attestedAt: at};
}

const day = (iso) => (typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : '');
const cell = (v) => {const s = String(v ?? ''); return /[",\n;]/.test(s) || /^[=+\-@]/.test(s) ? '"' + (/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"' : s;};

// Formato largo, un renglón por reto. Sin nombre, sin perfil, sin hora exacta, sin notas.
// C26 (auditoría del 11 de diciembre): la exportación no depende del resumen docente de
// operaciones. Lee las partidas completas, así que incluye «bases» y «razonar», y entrega los
// datos crudos de tiempo para que cada análisis defina su propia medida.
const int = (n) => Number.isInteger(n);
const ms = (n) => (Number.isFinite(n) && n >= 0 && n <= 3600000 ? Math.round(n) : '');
function sessionRows(s) {
  const rows = [];
  if (s.taskProtocol === 5) return rows; // los talleres no son retos con respuesta
  for (const q of s.questions || []) {
    if (!q || !Array.isArray(q.attempts) || !q.attempts.length) continue;
    const first = q.attempts[0] === q.answer, bank = typeof q.bankId === 'string';
    // tiempo_ms conserva la regla anterior: sólo aciertos a la primera, sin pista ni interrupción.
    const timed = q.timingProtocol === 1 && !q.hint && !q.timingInterrupted && first && Number.isFinite(q.activeMs) && q.activeMs >= 300 && q.activeMs <= 60000;
    rows.push({
      fecha: day(s.completedAt || s.startedAt), fuente: s.race ? 'carrera' : s.responseMode === 'write' ? 'escrita' : 'practica', operacion: s.trail,
      tipo: s.trail === 'bases' && typeof q.kind === 'string' ? q.kind : bank && typeof q.family === 'string' ? q.family : '',
      reactivo: bank ? q.bankId : '', nivel: int(q.level) ? q.level : '',
      a: !bank && int(q.a) ? q.a : '', b: !bank && int(q.b) ? q.b : '',
      correcto_primer_intento: first ? 1 : 0, intentos: q.attempts.length, ayuda: q.hint ? 1 : 0, solucion_vista: q.solutionShown ? 1 : 0,
      tiempo_ms: timed ? Math.round(q.activeMs) : '', primera_respuesta_ms: q.timingProtocol === 1 ? ms(q.firstResponseMs) : '', interrumpido: q.timingInterrupted ? 1 : 0,
      version: typeof s.version === 'string' ? s.version.slice(0, 20) : '',
    });
  }
  return rows;
}
function roundRows(r) {
  const rows = [];
  for (const q of r.questions || []) {
    if (!q?.attempts?.length && !q?.missed) continue;
    const first = q.attempts?.[0] === q.answer;
    const timed = first && Number.isFinite(q.firstResponseMs) && q.firstResponseMs >= 300 && q.firstResponseMs <= 60000;
    rows.push({fecha: day(r.completedAt), fuente: 'rapido', operacion: r.trail, tipo: '', reactivo: '', nivel: int(q.level) ? q.level : int(r.level) ? r.level : '', a: int(q.a) ? q.a : '', b: int(q.b) ? q.b : '',
      correcto_primer_intento: first ? 1 : 0, intentos: q.attempts?.length || 0, ayuda: 0, solucion_vista: 0, tiempo_ms: timed ? Math.round(q.firstResponseMs) : '', primera_respuesta_ms: ms(q.firstResponseMs), interrumpido: 0,
      version: typeof r.version === 'string' ? r.version.slice(0, 20) : ''});
  }
  return rows;
}
export const RESEARCH_COLUMNS = ['codigo', 'fecha', 'fuente', 'operacion', 'tipo', 'reactivo', 'nivel', 'a', 'b', 'correcto_primer_intento', 'intentos', 'ayuda', 'solucion_vista', 'tiempo_ms', 'primera_respuesta_ms', 'interrumpido', 'version'];

// Perfil → código seudónimo, sólo para los números con autorización.
function authorizedCodes(state) {
  const allowed = new Set(state.research.lists);
  // Cada código reúne el perfil actual y los anteriores del mismo niño (cambio de dispositivo).
  // Los perfiles de otro niño que tomó el número por error no entran.
  const seats = (state.classroom?.students || []).filter((s) => s.code && allowed.has(s.list));
  return new Map(seats.flatMap((s) => profilesOfSeat(s).map((profile) => [profile, s.code])));
}

export function researchRows(state) {
  const r = state.research;
  if (!validResearch(r)) return [];
  const code = authorizedCodes(state);
  const rows = [];
  for (const s of state.teacher || []) if (code.has(s?.profile) && typeof s.trail === 'string') for (const row of sessionRows(s)) rows.push({codigo: code.get(s.profile), ...row});
  for (const round of state.teacherRounds || []) if (code.has(round?.profile) && typeof round.trail === 'string') for (const row of roundRows(round)) rows.push({codigo: code.get(round.profile), ...row});
  return rows;
}

export function usesResearchChannel(state) {
  const link=state?.classroom;
  return !!(state?.researchRemote || Number.isInteger(state?.research?.revision) || Number.isInteger(state?.researchRevision)
    || link?.classId && (link.capabilityFilterVersion!==2 || link.capabilities?.includes('research-channel-v1')));
}
function requireLocalExport(state) {
  if(usesResearchChannel(state))throw Error('Consulta el canal de investigación del aula para comprobar la autorización vigente.');
}
export function researchCSV(state) {
  requireLocalExport(state);
  if (!validResearch(state.research)) throw Error('Primero registra el estudio y los números con autorización.');
  const head = ['esquema', 'estudio', ...RESEARCH_COLUMNS];
  const rows = researchRows(state).map((x) => [RESEARCH_SCHEMA, state.research.study, ...RESEARCH_COLUMNS.map((k) => x[k])]);
  return [head, ...rows].map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}

// ── C27 · Retos de la semana y registro de uso ───────────────────────────────────────────────────────
// Archivos aparte, con su propio esquema: no se mezclan con los retos de práctica. Un renglón por respuesta
// del reto de la semana; cada renglón repite los resultados del reto con su identificador, numerador y
// denominador (ficha, sección 11). Un reto sin respuestas (dejado durante el ensayo) ocupa un renglón.
export const RESEARCH_RETO_SCHEMA = 'sendero.research-retos-csv.v1';
export const RESEARCH_RETO_COLUMNS = ['codigo', 'reto', 'fecha', 'semana', 'nivel', 'proposito', 'matriz', 'serie', 'reloj', 'correccion', 'modalidad', 'estado', 'repeticion', 'cuenta', 'apoyo', 'ensayo_aciertos', 'tiempo_reloj_ms',
  'ritmo_id', 'ritmo_valor', 'ritmo_numerador', 'ritmo_minutos', 'precision_id', 'precision_valor', 'precision_numerador', 'precision_denominador',
  'posicion', 'habilidad', 'tipo', 'a', 'b', 'respuesta_correcta', 'respuesta_escrita', 'correcto', 'tiempo_ms', 'interrumpido', 'escucho', 'version'];
const blank = (v) => (v === null || v === undefined ? '' : v);
export function researchRetoRows(state) {
  if (!validResearch(state.research)) return [];
  const code = authorizedCodes(state), rows = [];
  for (const r of state.teacherRetos || []) {
    if (!code.has(r?.profile) || !r.score) continue;
    const head = {codigo: code.get(r.profile), reto: r.id, fecha: day(r.finishedAt), semana: r.week, nivel: r.level, proposito: r.purpose, matriz: r.matrix, serie: r.seriesKey,
      reloj: r.config.clock ? 1 : 0, correccion: r.config.feedback, modalidad: r.mode, estado: r.status, repeticion: r.repeated ? 1 : 0, cuenta: r.counted ? 1 : 0, apoyo: r.support, ensayo_aciertos: r.trial.correct, tiempo_reloj_ms: blank(r.clockMs),
      ritmo_id: r.score.ritmo.id, ritmo_valor: blank(r.score.ritmo.value), ritmo_numerador: r.score.ritmo.numerator, ritmo_minutos: r.score.ritmo.minutes,
      precision_id: r.score.precision.id, precision_valor: blank(r.score.precision.value), precision_numerador: r.score.precision.numerator, precision_denominador: r.score.precision.denominator, version: r.version};
    if (!r.responses.length) rows.push(head);
    for (const x of r.responses) rows.push({...head, posicion: x.position, habilidad: x.skill, tipo: x.kind, a: x.a, b: x.b, respuesta_correcta: x.answer, respuesta_escrita: x.written, correcto: x.correct ? 1 : 0, tiempo_ms: blank(x.ms), interrumpido: x.interrupted ? 1 : 0, escucho: x.listened ? 1 : 0});
  }
  return rows;
}

// Registro de uso: una partida por renglón, terminada o abandonada, con su contexto técnico grueso.
export const RESEARCH_USE_SCHEMA = 'sendero.research-uso-csv.v1';
export const RESEARCH_USE_COLUMNS = ['codigo', 'fecha', 'juego', 'camino', 'modo', 'nivel', 'estado', 'respondidos', 'tiempo_activo_ms', 'duracion_s', 'plataforma', 'sistema', 'pantalla', 'control', 'nucleos', 'memoria', 'con_conexion', 'version'];
export function researchUseRows(state) {
  if (!validResearch(state.research)) return [];
  const code = authorizedCodes(state), rows = [];
  for (const u of state.teacherUsage || []) {
    if (!code.has(u?.profile) || !u.context) continue;
    const seconds = u.endedAt ? Math.round((Date.parse(u.endedAt) - Date.parse(u.startedAt)) / 1000) : '';
    rows.push({codigo: code.get(u.profile), fecha: day(u.startedAt), juego: u.game, camino: u.trail, modo: u.mode, nivel: blank(u.level), estado: u.status, respondidos: blank(u.answered), tiempo_activo_ms: blank(u.activeMs), duracion_s: seconds,
      plataforma: u.context.platform, sistema: u.context.os, pantalla: u.context.screen, control: u.context.input, nucleos: u.context.cores, memoria: u.context.memory, con_conexion: u.context.online ? 1 : 0, version: u.version});
  }
  return rows;
}

function sheet(state, schema, columns, rows) {
  requireLocalExport(state);
  if (!validResearch(state.research)) throw Error('Primero registra el estudio y los números con autorización.');
  return [['esquema', 'estudio', ...columns], ...rows.map((x) => [schema, state.research.study, ...columns.map((k) => x[k])])].map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}
export const researchRetoCSV = (state) => sheet(state, RESEARCH_RETO_SCHEMA, RESEARCH_RETO_COLUMNS, researchRetoRows(state));
export const researchUseCSV = (state) => sheet(state, RESEARCH_USE_SCHEMA, RESEARCH_USE_COLUMNS, researchUseRows(state));
