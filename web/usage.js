// C27 · Registro de uso y contexto técnico grueso (plan integrado, A3 y A4).
// Cada partida que se empieza deja un registro: cuál juego, cuándo empezó, si se terminó o se dejó, cuántas
// respuestas hubo y cuánto tiempo de respuesta. Así la dosis por juego (veces y minutos) es exacta, también
// cuando la partida se abandona. El contexto técnico se anota en categorías gruesas, sin cookies y sin nada
// que identifique un aparato concreto: no se guarda el agente de usuario, el modelo ni el tamaño exacto de
// la pantalla. Funciones puras, salvo `browserEnv`, que sólo lee el navegador.
import {validRetoRecord} from './reto-run.js';
import {validMission} from './mission-packets.js';
import {trimUseHistory} from './use-outbox.js';
export {useEvidence} from './use-outbox.js';

export const USAGE_SCHEMA = 'sendero.uso.v1';
export const USAGE_SCHEMA_V2 = 'sendero.uso.v2';
export const USE_REPORT_SCHEMA = 'sendero.informe-uso.v1';
export const USAGE_MAX_RECORDS = 400;
export const USAGE_MODES = {camino: ['carrera', 'exploracion', 'tarea'], rio: ['tiempo', 'meta'], reto: ['solo', 'colocacion'],
  taller: ['all', 'balance', 'sharing', 'array', 'fraction', 'measure', 'data', 'pattern', 'route',
    'nestCollection', 'repairSharing', 'otherPartition', 'tarea'],
  mision: ['paquetes'], juntos: ['race', 'coop']};
export const USAGE_GAMES = Object.keys(USAGE_MODES);
export const USAGE_TRAILS = ['bases', 'suma', 'resta', 'multi', 'division', 'tablas20', 'razonar'];
export const CONTEXT_VALUES = Object.freeze({
  platform: ['web', 'web-instalada', 'android', 'escritorio'],
  os: ['android', 'ios', 'windows', 'mac', 'linux', 'chromeos', 'otro'],
  screen: ['telefono', 'tableta', 'computadora'],
  input: ['tactil', 'raton', 'mixto'],
  cores: ['1-2', '3-4', '5-8', '9+', 'nd'],
  memory: ['1-', '2', '4', '8+', 'nd'],
});

const isList = (x) => Array.isArray(x);
const idText = (x) => typeof x === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(x);
const isoText = (x) => typeof x === 'string' && x.length <= 30 && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(x) && Number.isFinite(Date.parse(x));
const whole = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const exactKeys = (o, keys) => !!o && typeof o === 'object' && !isList(o) && Object.keys(o).length === keys.length && keys.every((k) => Object.hasOwn(o, k));
const newId = () => globalThis.crypto?.randomUUID?.() || `uso-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

// Contexto técnico a partir de datos ya leídos del navegador (`env`). Sólo categorías.
export function techContext(env = {}) {
  const ua = String(env.userAgent || '');
  const os = /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && env.touchPoints > 1) ? 'ios'
    : /CrOS/i.test(ua) ? 'chromeos' : /Windows/i.test(ua) ? 'windows' : /Macintosh|Mac OS X/i.test(ua) ? 'mac' : /Linux|X11/i.test(ua) ? 'linux' : 'otro';
  const platform = env.android ? 'android' : env.desktop ? 'escritorio' : env.standalone ? 'web-instalada' : 'web';
  const short = Number(env.shortSide), coarse = env.coarse === true, fine = env.fine === true;
  const screen = Number.isFinite(short) && short > 0 && short < 600 ? 'telefono' : coarse && !fine ? 'tableta' : Number.isFinite(short) && short < 900 && coarse ? 'tableta' : 'computadora';
  const input = coarse && fine ? 'mixto' : coarse ? 'tactil' : 'raton';
  const c = Number(env.cores), m = Number(env.memory);
  const cores = !Number.isFinite(c) || c < 1 ? 'nd' : c <= 2 ? '1-2' : c <= 4 ? '3-4' : c <= 8 ? '5-8' : '9+';
  const memory = !Number.isFinite(m) || m <= 0 ? 'nd' : m <= 1 ? '1-' : m <= 2 ? '2' : m <= 4 ? '4' : '8+';
  return {platform, os, screen, input, cores, memory, online: env.online !== false};
}

// Lectura del navegador. No guarda nada: entrega los datos a `techContext`, que los reduce a categorías.
export function browserEnv(win = globalThis) {
  const nav = win.navigator || {}, media = (q) => { try { return !!win.matchMedia?.(q).matches; } catch { return false; } };
  const ua = String(nav.userAgent || '');
  let online = nav.onLine;
  if (ua.includes('SenderoAndroid/1') && typeof win.SenderoAndroid?.hasActiveNetwork === 'function') {
    try { online = win.SenderoAndroid.hasActiveNetwork(); } catch { /* Older wrappers report through WebView. */ }
  }
  return {
    userAgent: ua, touchPoints: nav.maxTouchPoints || 0,
    android: ua.includes('SenderoAndroid/1'), desktop: ua.includes('SenderoDesktop/1'),
    standalone: media('(display-mode: standalone)') || nav.standalone === true,
    shortSide: Math.min(win.screen?.width || 0, win.screen?.height || 0) || null,
    coarse: media('(any-pointer: coarse)'), fine: media('(any-pointer: fine)'),
    cores: nav.hardwareConcurrency, memory: nav.deviceMemory, online,
  };
}

export function validContext(c) {
  return exactKeys(c, ['platform', 'os', 'screen', 'input', 'cores', 'memory', 'online']) && typeof c.online === 'boolean'
    && ['platform', 'os', 'screen', 'input', 'cores', 'memory'].every((k) => CONTEXT_VALUES[k].includes(c[k]));
}

// Una partida que empieza. `ref`: identificador de la partida, ronda o reto al que corresponde.
export function usageStart({profile, game, trail, mode, level = null, version, ref = null, context, now = new Date()}) {
  return {schema: USAGE_SCHEMA_V2, id: newId(), profile, game, trail, mode, level, version, ref, startedAt: (now instanceof Date ? now : new Date(now)).toISOString(), endedAt: null, status: 'en-curso', answered: null, attempts: null, correct: null, activeMs: null, context};
}

// Cierre: terminada o abandonada. `activeMs`: tiempo de respuesta o de juego medido por cada juego (no el
// tiempo de reloj entre inicio y fin, que se deduce de las fechas). `endedAt` nulo: no se supo cuándo se
// dejó (la página se cerró).
export function usageEnd(record, {status, answered = record?.answered, attempts = record?.attempts, correct = record?.correct, activeMs = record?.activeMs, now = new Date()} = {}) {
  if (!record || record.status !== 'en-curso' || !['terminada', 'abandonada'].includes(status)) return record;
  record.status = status;
  record.endedAt = now === null ? null : (now instanceof Date ? now : new Date(now)).toISOString();
  record.answered = whole(answered, 0, 5000) ? answered : null;
  if (record.schema === USAGE_SCHEMA_V2) {
    record.attempts = whole(attempts, 0, 1000000) ? attempts : null;
    record.correct = record.attempts !== null && whole(correct, 0, record.attempts) ? correct : null;
  }
  record.activeMs = Number.isFinite(activeMs) && activeMs >= 0 ? Math.min(86400000, Math.round(activeMs)) : null;
  return record;
}

export const usageOpen = (list, ref) => (isList(list) ? list : []).find((u) => u?.status === 'en-curso' && u.ref === ref) || null;
export const usageAdd = (list, record, state) =>
  trimUseHistory([...(isList(list) ? list : []), record], USAGE_MAX_RECORDS, state, 'usage');

// Al abrir el juego: lo que quedó «en curso» y ya no tiene una partida guardada que lo respalde se cierra
// como abandonado, sin fecha de fin. `keep`: identificadores de partidas que siguen en pausa.
export function usageSweep(list, keep = []) {
  let changed = false;
  for (const u of isList(list) ? list : []) if (u?.status === 'en-curso' && !keep.includes(u.ref)) { usageEnd(u, {status: 'abandonada', now: null}); changed = true; }
  return changed;
}

const USAGE_KEYS = ['schema', 'id', 'profile', 'game', 'trail', 'mode', 'level', 'version', 'ref', 'startedAt', 'endedAt', 'status', 'answered', 'activeMs', 'context'];
// Sólo se envían y se aceptan registros cerrados.
export function validUsage(u) {
  const compatible = u?.schema === USAGE_SCHEMA ? exactKeys(u, USAGE_KEYS) && ['camino','rio','reto'].includes(u.game)
    : u?.schema === USAGE_SCHEMA_V2 && exactKeys(u, [...USAGE_KEYS,'attempts','correct',...(Object.hasOwn(u,'mission')?['mission']:[])])
      && (!Object.hasOwn(u,'mission') || (u.game === 'mision' && u.mission?.id === u.ref && u.mission.level === u.level &&
         u.mission.completedAt === u.endedAt && !Object.hasOwn(u.mission,'enrollment') && validMission(u.mission)))
      && (u.attempts === null || whole(u.attempts, u.answered ?? 0, 1000000))
      && (u.correct === null || (u.attempts !== null && whole(u.correct, 0, u.attempts)));
  return compatible && idText(u.id) && idText(u.profile)
    && USAGE_GAMES.includes(u.game) && USAGE_MODES[u.game].includes(u.mode) && USAGE_TRAILS.includes(u.trail)
    && (u.level === null || whole(u.level, 1, 4)) && typeof u.version === 'string' && /^[0-9a-zA-Z.+-]{1,20}$/.test(u.version)
    && (u.ref === null || idText(u.ref)) && isoText(u.startedAt) && (u.endedAt === null || (isoText(u.endedAt) && u.endedAt >= u.startedAt))
    && ['terminada', 'abandonada'].includes(u.status) && (u.status === 'abandonada' || u.endedAt !== null)
    && (u.answered === null || whole(u.answered, 0, 5000)) && (u.activeMs === null || whole(u.activeMs, 0, 86400000)) && validContext(u.context);
}

// Informe de uso: los retos de la semana y el registro de partidas de un perfil.
export function validateUseReport(data, {maxRetos = 2000, maxUsage = 5000} = {}) {
  if (!data || data.schema !== USE_REPORT_SCHEMA || !idText(data.profile) || !isList(data.retos) || !isList(data.usage) || data.retos.length > maxRetos || data.usage.length > maxUsage
      || Object.keys(data).some((k) => !['schema', 'profile', 'retos', 'usage'].includes(k)))
    throw Error('No es un informe de uso compatible.');
  for (const r of data.retos) {
    if (!validRetoRecord(r)) throw Error('Un reto de la semana no es válido.');
    if (r.profile !== data.profile) throw Error('Un reto pertenece a otro perfil.');
  }
  for (const u of data.usage) {
    if (!validUsage(u)) throw Error('Un registro de uso no es válido.');
    if (u.profile !== data.profile) throw Error('Un registro de uso pertenece a otro perfil.');
  }
  for (const list of [data.retos, data.usage]) if (new Set(list.map((x) => x.id)).size !== list.length) throw Error('El informe repite un registro.');
  return data;
}

// Reúne lo recibido sin duplicar: la clave es perfil e identificador; gana lo que ya estaba.
export function mergeById(existing = [], incoming = []) {
  const byKey = new Map((isList(existing) ? existing : []).map((x) => [`${x.profile}/${x.id}`, x]));
  let added = 0;
  for (const x of isList(incoming) ? incoming : []) { const key = `${x.profile}/${x.id}`; if (!byKey.has(key)) { byKey.set(key, x); added++; } }
  return {list: [...byKey.values()], added};
}

// Dosis por juego: veces (terminadas y abandonadas) y minutos de respuesta. Para leer, no para calificar.
export function usageDose(list) {
  const out = {};
  for (const u of isList(list) ? list : []) {
    if (!u || !['terminada', 'abandonada'].includes(u.status)) continue;
    const row = out[u.game] ||= {finished: 0, abandoned: 0, activeMs: 0};
    row[u.status === 'terminada' ? 'finished' : 'abandoned']++;
    row.activeMs += u.activeMs || 0;
  }
  return out;
}
