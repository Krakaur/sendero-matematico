// The APK can be killed before Chromium commits localStorage to disk. The Java bridge
// commits one finished record at a time; this module neither stores nor reconstructs access credentials.
import {validateReport, SCHEMA} from './core.js';
import {sessionKey} from './assignments.js';
import {validateRound} from './arcade.js';
import {validRetoRecord} from './reto-run.js';
import {validUsage, useEvidence} from './usage.js';
import {classroomUseStatus} from './classroom.js';

const kinds = ['sessions', 'rounds', 'retos', 'usage'];
const validId = value => typeof value === 'string' && /^[A-Za-z0-9-]{1,80}$/.test(value);
const timestamp = value => typeof value === 'string' && /(?:Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value));
const use = kind => kind === 'retos' || kind === 'usage';
const own = (obj, key) => Object.hasOwn(obj || {}, key);
const secret = /^(?:token|authorization|password|classroom|invitation|accessToken|refreshToken|bearer|credential|secret)$/i;
function containsSecret(value) {
  return value && typeof value === 'object' && Object.entries(value).some(([key, child]) => secret.test(key) || containsSecret(child));
}
function same(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(key => own(b, key) && same(a[key], b[key]));
}
function scopeOf(state) {
  const c = state?.classroom;
  if (!validId(state?.profile) || !validId(c?.classId) || c.role !== 'student') return null;
  try {
    const url = new URL(c.endpoint);
    if (url.username || url.password || url.search || url.hash || url.pathname !== '/') return null;
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) return null;
    return {profile:state.profile, classId:c.classId, endpoint:url.origin};
  } catch { return null; }
}
function validate(kind, record, scope) {
  if (!record || !validId(record.id) || scope.profile !== record.profile || containsSecret(record)) return false;
  if (kind === 'usage') return validUsage(record);
  if (kind === 'retos') return validRetoRecord(record);
  if (record.assignment?.classId !== scope.classId || !timestamp(record.completedAt)) return false;
  try {
    if (kind === 'rounds') return !!validateRound(record);
    return kind === 'sessions' && !!validateReport({schema:SCHEMA, profile:scope.profile, sessions:[record]});
  } catch { return false; }
}
function closed(kind, record, classId) {
  if (kind === 'usage') return record.status === 'terminada' || record.status === 'abandonada';
  if (kind === 'retos') return true;
  return !!record.completedAt && record.assignment?.classId === classId;
}
function restoreReceipt(state, kind, record, at) {
  if (!timestamp(at)) return;
  const link = state.classroom;
  const old = classroomUseStatus(state, kind, record.id);
  if (old.stage === 'acknowledged' && timestamp(old.receivedAt) && Date.parse(old.receivedAt) >= Date.parse(at)) return;
  const plus = ids => [...new Set([...(ids || []), record.id])];
  const minus = ids => (ids || []).filter(id => id !== record.id);
  if (kind === 'sessions') {
    (link.confirmations ||= {})[sessionKey(record)] = {classId:link.classId, profile:state.profile, receivedAt:at, source:'server-acknowledgement'};
    link.received = plus(link.received);
  } else {
    if (kind === 'rounds') {
      link.roundsReceived = plus(link.roundsReceived);
      link.roundsRejected = minus(link.roundsRejected);
    } else {
      (link.useReceived ||= {retos:[], usage:[]})[kind] = plus(link.useReceived?.[kind]);
      if (link.useRejected) link.useRejected[kind] = minus(link.useRejected[kind]);
    }
    const times = link.evidenceReceiptTimes ||= {};
    times[kind] = {...times[kind], [record.id]:at};
  }
  if (!timestamp(link.lastReceipt) || Date.parse(at) > Date.parse(link.lastReceipt)) link.lastReceipt = at;
}
function recoverRecord(state, kind, record) {
  const rows = (state[kind] ||= []);
  const old = (use(kind) ? useEvidence(state, kind) : rows).find(item => item.id === record.id);
  if (!old) {
    rows.push(record);
  } else if (!same(old, record)) {
    // Undo only an unfinished instance of this exact game, never replace a different closed observation.
    if (kind !== 'usage' || old.status !== 'en-curso' || old.profile !== record.profile
        || old.ref !== record.ref || old.startedAt !== record.startedAt || old.game !== record.game || !rows.includes(old)) return false;
    rows[rows.indexOf(old)] = record;
  }
  if (kind === 'retos' && state.retoLive?.id === record.id) delete state.retoLive;
  if (kind === 'sessions' && state.current?.id === record.id) state.current = null;
  return true;
}

export function createAndroidDeliveryJournal(bridge) {
  if (!bridge) return null;
  let active = '', recoveryProblem = false, nextRecovery = 0;
  const retry = new Map();
  const writtenHere = new Set();
  const scopeKey = scope => JSON.stringify(scope);
  const keyOf = (scope, kind, id) => scopeKey(scope) + '/' + kind + '/' + id;
  function write(scope, kind, record, at = null) {
    const key = keyOf(scope, kind, record.id);
    const entry = {...scope, record, ...(timestamp(at) ? {receivedAt:at} : {})};
    try {
      if (!validate(kind, record, scope) || !bridge.writeDelivery(scope.profile, kind, record.id, JSON.stringify(entry))) throw Error();
      retry.delete(key); writtenHere.add(key);
      return true;
    } catch { retry.set(key, {scope, kind, record, at, after:Date.now() + 5000}); return false; }
  }
  function recover(state) {
    const scope = scopeOf(state), current = scope ? scopeKey(scope) : '';
    if (!scope) { active = ''; recoveryProblem = false; return true; }
    if (current === active && (!recoveryProblem || Date.now() < nextRecovery)) return !recoveryProblem;
    active = current; recoveryProblem = false;
    const inserted = new Set();
    try {
      const entries = JSON.parse(bridge.listDeliveries(scope.profile));
      if (!Array.isArray(entries)) throw Error();
      for (const {kind, id} of entries) {
        if (!kinds.includes(kind) || !validId(id)) { recoveryProblem = true; continue; }
        try {
          const envelope = JSON.parse(bridge.readDelivery(scope.profile, kind, id));
          if (!envelope || envelope.profile !== scope.profile) throw Error();
          if (envelope.classId !== scope.classId || envelope.endpoint !== scope.endpoint) continue;
          const record = envelope.record;
          if (record?.id !== id || !validate(kind, record, scope)) throw Error();
          const local = (use(kind) ? useEvidence(state, kind) : (state[kind] || [])).find(entry => entry.id === id);
          const receipt = classroomUseStatus(state, kind, id);
          const alreadySaved = local && same(local, record) && timestamp(receipt.receivedAt)
            && receipt.stage === 'acknowledged' && !writtenHere.has(keyOf(scope, kind, id));
          if (!recoverRecord(state, kind, record)) throw Error();
          if (!local) inserted.add(kind);
          if (timestamp(envelope.receivedAt)) restoreReceipt(state, kind, record, envelope.receivedAt);
          if (alreadySaved && !bridge.removeDelivery(scope.profile, kind, id)) throw Error();
        } catch { recoveryProblem = true; }
      }
    } catch { recoveryProblem = true; }
    for (const kind of inserted) {
      const field = kind === 'usage' ? 'startedAt' : kind === 'retos' ? 'finishedAt' : 'completedAt';
      state[kind].sort((a,b) => String(a[field] || '').localeCompare(String(b[field] || '')));
    }
    if (recoveryProblem) nextRecovery = Date.now() + 30000;
    return !recoveryProblem;
  }
  function saveChanges(previous, state) {
    const scope = scopeOf(state);
    if (!scope) return true;
    let ok = true;
    for (const failed of [...retry.values()]) {
      if (scopeKey(scope) === scopeKey(failed.scope)
          && (Date.now() < failed.after || !write(scope, failed.kind, failed.record, failed.at))) ok = false;
    }
    for (const kind of kinds) {
      const rows = state[kind] || [], prior = previous?.[kind] || [];
      if (!rows.length) continue;
      const lastId = prior.at(-1)?.id;
      // Each normal completion appends a record. Keystrokes leave the tails unchanged
      // and never call the native bridge.
      let start = rows.length;
      if (rows.at(-1).id !== lastId) {
        start = lastId ? rows.findLastIndex(item => item.id === lastId) + 1 : 0;
      }
      const changed = rows.slice(start);
      if (kind === 'usage') {
        const opened = new Set(prior.filter(item => item.status === 'en-curso').map(item => item.id));
        if (opened.size) for (const item of rows.slice(0, start)) if (opened.has(item.id) && closed(kind, item)) changed.push(item);
      }
      for (const record of changed) {
        if (closed(kind, record, scope.classId) && !writtenHere.has(keyOf(scope, kind, record.id))) {
          const receipt = classroomUseStatus(state, kind, record.id);
          if (!write(scope, kind, record, receipt.stage === 'acknowledged' ? receipt.receivedAt : null)) ok = false;
        }
      }
    }
    return ok && !recoveryProblem;
  }
  function recordReceipts(state, result) {
    const scope = scopeOf(state);
    if (!scope) return true;
    let ok = true;
    const received = {sessions:result.received, rounds:result.roundsReceived, retos:result.useReceived?.retos, usage:result.useReceived?.usage};
    for (const kind of kinds) {
      if (!received[kind]?.length) continue;
      const ids = new Set(received[kind]);
      const rows = use(kind) ? useEvidence(state, kind) : state[kind] || [];
      for (const record of rows) if (ids.has(record.id) && closed(kind, record, scope.classId)) {
        const status = classroomUseStatus(state, kind, record.id);
        if (status.stage === 'acknowledged' && timestamp(status.receivedAt) && !write(scope, kind, record, status.receivedAt)) ok = false;
      }
    }
    return ok;
  }
  return {recover, saveChanges, recordReceipts};
}
