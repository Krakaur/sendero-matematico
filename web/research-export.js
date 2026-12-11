// Capa 3 · Investigación con autorización (C25).
// Jugar nunca inscribe a nadie en un estudio. La escuela decide participar, conserva las cartas de
// autorización de las familias y el asentimiento de cada estudiante, y marca aquí qué números de
// lista tienen ambas. Sólo esos números se exportan, identificados por su código seudónimo; los
// nombres, los perfiles y las notas libres no salen del dispositivo de la docente.
import {itemEvidence} from './aula-metrics.js';
import {profilesOfSeat} from './groups.js';

export const RESEARCH_VERSION = 'research-1';
export const RESEARCH_SCHEMA = 'sendero.research-csv.v1';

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
  if (clean.length < 2 || clean.length > 80) throw Error('Escribe el nombre o folio del estudio (de 2 a 80 letras).');
  const parsed = parseListRanges(lists);
  if (!parsed.length) throw Error('Escribe los números de lista con autorización.');
  return {version: RESEARCH_VERSION, study: clean, lists: parsed, attestedAt: at};
}

const day = (iso) => (typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : '');
const cell = (v) => {const s = String(v ?? ''); return /[",\n;]/.test(s) || /^[=+\-@]/.test(s) ? '"' + (/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"' : s;};

// Formato largo, un renglón por reto. Sin nombre, sin perfil, sin hora exacta, sin notas.
export function researchRows(state) {
  const r = state.research;
  if (!validResearch(r)) return [];
  const allowed = new Set(r.lists);
  // Cada código reúne el perfil actual y los anteriores del mismo niño (cambio de dispositivo).
  // Los perfiles de otro niño que tomó el número por error no entran.
  const seats = (state.classroom?.students || []).filter((s) => s.code && allowed.has(s.list));
  const code = new Map(seats.flatMap((s) => profilesOfSeat(s).map((profile) => [profile, s.code])));
  return itemEvidence(state.teacher || [], state.teacherRounds || [])
    .filter((i) => code.has(i.profile))
    .map((i) => ({codigo: code.get(i.profile), fecha: day(i.at), fuente: i.source, operacion: i.trail, a: i.a, b: i.b, correcto_primer_intento: i.first ? 1 : 0, ayuda: i.hint ? 1 : 0, tiempo_ms: i.ms ?? ''}));
}

export function researchCSV(state) {
  if (!validResearch(state.research)) throw Error('Primero registra el estudio y los números con autorización.');
  const head = ['esquema', 'estudio', 'codigo', 'fecha', 'fuente', 'operacion', 'a', 'b', 'correcto_primer_intento', 'ayuda', 'tiempo_ms'];
  const rows = researchRows(state).map((x) => [RESEARCH_SCHEMA, state.research.study, x.codigo, x.fecha, x.fuente, x.operacion, x.a, x.b, x.correcto_primer_intento, x.ayuda, x.tiempo_ms]);
  return [head, ...rows].map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}
