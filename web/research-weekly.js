// Calendario UTC del canal de investigación. Las semanas de la forma pertenecen al juego.
import {summarizePracticeUsage} from './practice-dose.js';

const DAY = 86400000;
const dateAt = time => new Date(time).toISOString().slice(0, 10);
function utcDay(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(day)) return NaN;
  const time = Date.parse(day + 'T00:00:00Z');
  return Number.isFinite(time) && dateAt(time) === day ? time : NaN;
}
export function monday(day) {
  const time = utcDay(day);
  if (!Number.isFinite(time)) throw Error('Se necesita una fecha válida.');
  return dateAt(time - ((new Date(time).getUTCDay() + 6) % 7) * DAY);
}
export function shiftDay(day, count) {return dateAt(utcDay(day) + count * DAY);}

function probe(row) {
  const r = row.record, head = r.responses?.[0] || {};
  return {id:r.id, dia:r.day, semana_forma:r.week, nivel:r.level, version:r.version, modalidad:r.mode ?? head.modalidad,
    serie:r.seriesKey ?? head.serie, matriz:r.matrix ?? head.matriz, estado_sonda:r.status, finalidad:r.purpose ?? head.proposito,
    repetida:r.repeated ?? (head.repeticion === 1), cuenta:r.counted === true, indicador:r.score?.ritmo?.id,
    ritmo:r.score?.ritmo?.value, numerador_ritmo:r.score?.ritmo?.numerator, minutos_ritmo:r.score?.ritmo?.minutes,
    precision:r.score?.precision?.value, correctas_primera:r.score?.precision?.numerator, respondidos_sonda:r.score?.precision?.denominator};
}

function candidateStates(rows) {
  const byForm = new Map(), states = new Map();
  for (const row of rows) {
    if (row.kind !== 'reto') continue;
    const p = probe(row);
    if (!p.cuenta || p.repetida || p.finalidad !== 'semanal') {states.set(p.id, 'fuera de serie'); continue;}
    if (!Number.isSafeInteger(p.semana_forma) || !p.serie || !p.indicador || !Number.isFinite(p.ritmo) || !Number.isFinite(utcDay(p.dia))) {
      states.set(p.id, 'faltan datos de la serie'); continue;
    }
    // Two configurations or rate definitions can use the same form number.
    const seriesWeek = JSON.stringify([p.serie, p.indicador, p.semana_forma]);
    const attempts = byForm.get(seriesWeek) || [];
    attempts.push(p); byForm.set(seriesWeek, attempts);
  }
  for (const attempts of byForm.values()) {
    const first = attempts.reduce((day, p) => p.dia < day ? p.dia : day, attempts[0].dia);
    const tied = attempts.filter(p => p.dia === first).length > 1;
    for (const p of attempts) states.set(p.id, p.dia !== first ? 'otra entrega posterior' : tied ? 'orden intradía indeterminado' : 'incluida');
  }
  return states;
}

const metricFields = {activeMs:'activos_ms', answered:'respondidos', attempts:'intentos', correct:'aciertos'};
function doseRows(records) {
  const versions = new Map(), rows = [];
  for (const record of records) {
    const version = record.version ?? '', entries = versions.get(version) || [];
    entries.push(record); versions.set(version, entries);
  }
  for (const [version, entries] of versions) {
    for (const s of summarizePracticeUsage(entries)) {
      const row = {clase:'uso', juego:s.game, camino:s.trail, modalidad:s.mode, nivel:s.level, version,
        partidas:s.count, terminadas:s.finished, abandonadas:s.abandoned};
      for (const [field, key] of Object.entries(metricFields)) {
        row[key] = s.measured[field] ? s.totals[field] : null;
        row['con_' + key] = s.measured[field];
      }
      rows.push(row);
    }
  }
  return rows;
}

// For a grant, the service has already filtered by its exact timestamp and valid profile intervals.
// Day boundaries here describe the visible interval, including partial first and last days.
export function weeklyRows(data, {person, from, to}) {
  const grant = data.periods?.find(p => p.person === person);
  if (!grant || !Number.isFinite(utcDay(grant.from)) || !Number.isFinite(utcDay(data.asOf))) throw Error('Falta el periodo autorizado de esta persona. Consulta de nuevo.');
  if (![from,to].every(d => Number.isFinite(utcDay(d))) || from > to || utcDay(to) - utcDay(from) >= DAY * 7 * 104) throw Error('Elige un intervalo de hasta 104 semanas.');
  const start = from > grant.from ? from : grant.from, end = to < data.asOf ? to : data.asOf;
  if (start > end) return [];
  const records = data.rows.filter(row => row.person === person);
  const states = candidateStates(records), weeks = new Map();
  for (let week = monday(start); week <= end; week = shiftDay(week, 7)) weeks.set(week, {uso:[], reto:[]});
  for (const row of records) {
    if (!['uso','reto'].includes(row.kind)) continue;
    const {day} = row.record;
    if (!Number.isFinite(utcDay(day))) throw Error('Hay una entrega sin día identificable. Consulta los registros JSON.');
    if (day < start || day > end) continue;
    weeks.get(monday(day))[row.kind].push(row);
  }
  const out = [];
  for (const [semana, parts] of weeks) {
    const inicio = semana > start ? semana : start;
    const fin = shiftDay(semana, 6) < end ? shiftDay(semana, 6) : end;
    const common = {esquema:'sendero.semanal.v1', estudio:data.study, revision:data.revision, persona:person, desde_permiso:grant.from,
      corte:data.asOf, semana, inicio, fin};
    const usages = doseRows(parts.uso.map(row => ({...row.record, person})));
    if (usages.reduce((n, u) => n + u.partidas, 0) !== parts.uso.length) throw Error('Hay usos repetidos o con un formato desconocido. Revisa el JSON.');
    if (usages.length) out.push(...usages.map(row => ({...common,...row})));
    else out.push({...common, clase:'sin registro de uso'});
    if (!parts.reto.length) out.push({...common, clase:'sin registro de sonda'});
    for (const row of parts.reto) out.push({...common, clase:'sonda', ...probe(row), inclusion:states.get(row.record.id)});
  }
  return out;
}

export const WEEKLY_COLUMNS = ['esquema','estudio','revision','persona','desde_permiso','corte','semana','inicio','fin','clase','juego','camino','modalidad','nivel','version','partidas','terminadas','abandonadas',
  ...Object.values(metricFields).flatMap(k => [k, 'con_' + k]),'id','dia','semana_forma','serie','matriz','estado_sonda','finalidad','repetida','cuenta','inclusion','indicador','ritmo','numerador_ritmo','minutos_ritmo','precision','correctas_primera','respondidos_sonda'];
function cell(value) {
  const s = String(value ?? '');
  const safe = /^[\s]*[=+@-]/.test(s) ? "'" + s : s;
  return '"' + safe.replaceAll('"','""') + '"';
}
export function weeklyCSV(rows) {
  return [WEEKLY_COLUMNS, ...rows.map(row => WEEKLY_COLUMNS.map(key => row[key]))].map(cells => cells.map(cell).join(',')).join('\r\n') + '\r\n';
}
