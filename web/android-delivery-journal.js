// The APK can be killed before Chromium commits localStorage to disk. The Java bridge
// commits one finished record at a time; this module neither stores nor reconstructs access credentials.
import {validateReport, SCHEMA} from './core.js';
import {sessionKey} from './assignments.js';
import {useOutbox,trimRoundHistory} from './use-outbox.js';
import {validateRound} from './arcade.js';
import {validRetoRecord,retoSendable} from './reto-run.js';
import {validUsage, useEvidence} from './usage.js';
import {cardPeriod,classroomUseStatus,pendingStudentRecords,roundNeedsReview} from './classroom.js';

import {validWorkshop} from './workshop.js';
import {validateMultiplayerRecord} from './multiplayer-records.js';
import {LIVE_RECORD,isServerLiveId} from './cloud-room-contract.js';

// A finished product is the first commit and contains its paired usage until both reach localStorage.
const kinds=['projects','multiplayer','sessions','rounds','retos','usage'];
const fieldOf=kind=>kind==='projects'?'workshopHistory':kind==='multiplayer'?'multiplayerHistory':kind;
const recordsOf=(state,kind)=>['rounds','retos','usage'].includes(kind)?useEvidence(state,kind):state[fieldOf(kind)]||[];
const gameOf={projects:'taller',multiplayer:'juntos'};
function companion(state,kind,id){
  if(!gameOf[kind])return null;
  return useEvidence(state,'usage').find(u=>u.profile===state.profile && u.game===gameOf[kind] && u.ref===id && u.status==='terminada')||null;
}
const validId = value => typeof value === 'string' && /^[A-Za-z0-9-]{1,80}$/.test(value);
const timestamp = value => typeof value === 'string' && /(?:Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value));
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
    const card=c.cardAccess ? {person:state.personalCard?.person || null,periods:c.cardAccess.periods || []} : null;
    return {profile:state.profile, classId:c.classId, endpoint:url.origin, card};
  } catch { return null; }
}
// An old envelope has no owner marker. Its original start is still verifiable against
// the intervals issued by the server for this exact classroom, profile and credential.
function receiptInScope(scope,record,binding){
  if(!scope.card)return !binding;
  const period=cardPeriod(scope.card,record);
  return !!period && (!binding || (binding.person===scope.card.person && binding.start===period.start));
}
function validate(kind, record, scope) {
  if (!record || !validId(record.id) || (record.profile!==scope.profile && !(kind==='projects' && record.profile==null)) || (record.classId && record.classId!==scope.classId) || containsSecret(record)) return false;
  // A quarantined original is for local recovery only. Never grant it a classroom receipt.
  if(kind==='roundReview')return !record.assignment || record.assignment.classId===scope.classId;
  if (kind === 'usage') return validUsage(record);
  if (kind === 'retos') return validRetoRecord(record);
  if ((record.assignment && record.assignment.classId !== scope.classId) || !timestamp(record.completedAt)) return false;
  try {
    if(kind==='projects')return validWorkshop(record);
    if(kind==='multiplayer')return record.schema!==LIVE_RECORD && !isServerLiveId(record.id) && !!validateMultiplayerRecord(record);
    if (kind === 'rounds') return !!validateRound(record);
    return kind === 'sessions' && !!validateReport({schema:SCHEMA, profile:scope.profile, sessions:[record]});
  } catch { return false; }
}
function paired(kind,record,usage,scope){
  return gameOf[kind] && usage.game===gameOf[kind] && usage.ref===record.id && usage.status==='terminada' && validate('usage',usage,scope);
}
function closed(kind, record, classId) {
  if (kind === 'usage') return record.status === 'terminada' || record.status === 'abandonada';
  if (kind === 'retos') return true;
  return !!record.completedAt && (!record.assignment || record.assignment.classId === classId);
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
    if(kind==='projects' || kind==='multiplayer'){
      const field=kind==='projects'?'projectReceived':'multiplayerReceived';
      link[field]=plus(link[field]);
    } else if (kind === 'rounds') {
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
function sameLocalRecord(kind,local,record,profile){
  return same(kind==='retos' ? retoSendable(local,profile) : local,record);
}
function recoverRecord(state, kind, record) {
  const rows=(state[fieldOf(kind)] ||= []);
  const old=recordsOf(state,kind).find(item=>item.id===record.id);
  if (!old) {
    rows.push(record);
  } else if (!sameLocalRecord(kind,old,record,state.profile)) {
    // Undo only an unfinished instance of this exact game, never replace a different closed observation.
    if (kind !== 'usage' || old.status !== 'en-curso' || old.profile !== record.profile
        || old.ref !== record.ref || old.startedAt !== record.startedAt || old.game !== record.game || !rows.includes(old)) return false;
    rows[rows.indexOf(old)] = record;
  }
  if(kind==='projects' && state.workshop?.id===record.id && !state.workshop.completedAt)state.workshop=structuredClone(record);
  if(kind==='usage' && record.game==='mision' && record.mission){
    const history=state.missionHistory ||= [];
    if(!history.some(row=>row.id===record.ref))history.push(structuredClone(record.mission));
    if(state.mission?.id===record.ref && !state.mission.completedAt)state.mission={...state.mission,...structuredClone(record.mission)};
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
  const backfilled = new Set();
  const scopeKey = scope => JSON.stringify(scope);
  const keyOf = (scope, kind, id) => scopeKey(scope) + '/' + kind + '/' + id;
  function write(scope, kind, record, at = null, pairedUsage = null) {
    const key = keyOf(scope, kind, record.id);
    const {profile,classId,endpoint,card}=scope;
    const binding=card?.person ? {person:card.person,start:cardPeriod(card,record)?.start || null} : null;
    const entry={profile,classId,endpoint,record,...(binding?{cardBinding:binding}:{}),...(pairedUsage?{pairedUsage}:{})};
    try {
      if(timestamp(at)){
        if(!receiptInScope(scope,record,binding))return true;
        // Upgrade legacy envelopes whose timestamps may include a numeric UTC offset.
        const text=bridge.readDelivery(profile,kind,record.id);
        const prior=text && JSON.parse(text);
        if(prior?.receivedAt && same(prior.record,record) && prior.classId===classId && prior.endpoint===endpoint
          && receiptInScope(scope,record,prior.cardBinding) && Date.parse(prior.receivedAt)>Date.parse(at))at=prior.receivedAt;
        entry.receivedAt=at;entry.receivedAtMs=Date.parse(at);
      }
      if (!validate(kind, record, scope) || (pairedUsage && !paired(kind,record,pairedUsage,scope)) || !bridge.writeDelivery(scope.profile, kind, record.id, JSON.stringify(entry))) throw Error();
      retry.delete(key); writtenHere.add(key);
      return true;
    } catch { retry.set(key, {scope, kind, record, at, pairedUsage, after:Date.now() + 5000}); return false; }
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
      const existing=new Set();
      const reviewIds=new Set(entries.filter(e=>e.kind==='roundReview').map(e=>e.id));
      const reclassified=new Map(), durableRounds=new Map();
      const excludedStamps=new Set(), authorizedStamps=new Set();
      // Restore ordinary signed rows before considering any preserved local originals.
      const ordered=[...entries.filter(e=>e.kind!=='roundReview'),...entries.filter(e=>e.kind==='roundReview')];
      for (const {kind, id} of ordered) {
        // The native path is shared across classroom credentials for this device profile.
        // Preserve any existing record even when it was produced in another class.
        existing.add(kind+'/'+id);
        if ((!kinds.includes(kind) && kind!=='roundReview') || !validId(id)) { recoveryProblem = true; continue; }
        try {
          const envelope = JSON.parse(bridge.readDelivery(scope.profile, kind, id));
          if (!envelope || envelope.profile !== scope.profile) throw Error();
          if (envelope.classId !== scope.classId || envelope.endpoint !== scope.endpoint) continue;
          const record = envelope.record;
          if (record?.id !== id || !validate(kind, record, scope)) throw Error();
          const allowed=receiptInScope(scope,record,envelope.cardBinding);
          if(timestamp(envelope.receivedAt))(allowed?authorizedStamps:excludedStamps).add(envelope.receivedAt);
          if(envelope.cardBinding && envelope.cardBinding.person!==scope.card?.person)continue;
          if(scope.card && !envelope.cardBinding && !allowed)continue;
          if(kind==='roundReview'){
            const original=recordsOf(state,'rounds').find(row=>row.id===id);
            if((!original || same(original,record)) && !roundNeedsReview(record))reclassified.set(id,record);
            if(!original){
              (state.rounds ||= []).push(record);
              inserted.add('rounds');
            }
            continue;
          }
          const local = recordsOf(state,kind).find(entry => entry.id === id);
          if(kind==='rounds' && local && roundNeedsReview(local) && !roundNeedsReview(record)){
            if(!write(scope,'roundReview',local))throw Error();
            for(const rows of [state.rounds,useOutbox(state)?.rounds]){
              const i=rows?.findIndex(row=>row.id===id && same(row,local));
              if(i>=0)rows[i]=record;
            }
          }
          const receipt = classroomUseStatus(state, kind, id);
          const alreadySaved = local && sameLocalRecord(kind,local,record,state.profile) && timestamp(receipt.receivedAt)
            && allowed && (!timestamp(envelope.receivedAt) || Date.parse(receipt.receivedAt)>=Date.parse(envelope.receivedAt))
            && receipt.stage === 'acknowledged' && !writtenHere.has(keyOf(scope, kind, id));
          if(envelope.pairedUsage){
            if(!paired(kind,record,envelope.pairedUsage,scope))throw Error();
            if(!alreadySaved && !recoverRecord(state,'usage',envelope.pairedUsage))throw Error();
          }
          if (!recoverRecord(state, kind, record)) throw Error();
          if (!local) inserted.add(kind);
          if (allowed && timestamp(envelope.receivedAt)) restoreReceipt(state, kind, record, envelope.receivedAt);
          // Keep both native envelopes until an exact, now valid original has been promoted.
          if(kind==='rounds' && reviewIds.has(id))durableRounds.set(id,record);
          else if (alreadySaved && !bridge.removeDelivery(scope.profile, kind, id)) throw Error();
        } catch { recoveryProblem = true; }
      }
      const link=state.classroom;
      if(scope.card && excludedStamps.has(link.lastReceipt) && !authorizedStamps.has(link.lastReceipt)){
        // An older APK could restore a former owner's stamp into the replacement link.
        // Keep any later materialized acknowledgement within the current card's periods.
        for(const kind of kinds)for(const record of recordsOf(state,kind)){
          if(!receiptInScope(scope,record,null))continue;
          const ack=classroomUseStatus(state,kind,record.id);
          if(ack.stage==='acknowledged' && timestamp(ack.receivedAt))authorizedStamps.add(ack.receivedAt);
        }
        link.lastReceipt=[...authorizedStamps].sort((a,b)=>Date.parse(b)-Date.parse(a))[0]||null;
      }
      if(!backfilled.has(current)){
        let complete=true;
        for(const kind of kinds){
          const original=kind==='usage'?new Map(recordsOf(state,kind).map(r=>[r.id,r])):null;
          for(const record of pendingStudentRecords(state,kind)){
            if(existing.has(kind+'/'+record.id) || writtenHere.has(keyOf(scope,kind,record.id)))continue;
            // Transmission can omit an optional mission, while the device keeps its own original.
            const local=original?.get(record.id)||record;
            if(!closed(kind,local,scope.classId) || !validate(kind,local,scope))continue;
            if(!write(scope,kind,local,null,companion(state,kind,record.id)))complete=false;
            else if(kind==='rounds' && reclassified.has(record.id))durableRounds.set(record.id,local);
          }
        }
        for(const record of pendingStudentRecords(state,'rounds',{reviewOnly:true})){
          if(existing.has('roundReview/'+record.id) || writtenHere.has(keyOf(scope,'roundReview',record.id)))continue;
          if(validate('roundReview',record,scope) && !write(scope,'roundReview',record))complete=false;
        }
        if(complete)backfilled.add(current);
        else recoveryProblem=true;
      }
      for(const [id,original] of reclassified){
        const receipt=classroomUseStatus(state,'rounds',id);
        if(receipt.stage!=='pending' && receipt.stage!=='acknowledged')continue;
        // Older APKs could already have received this exact observation while retaining the review file.
        if(!durableRounds.has(id) && !existing.has('rounds/'+id) && timestamp(receipt.receivedAt)){
          if(!write(scope,'rounds',original,receipt.receivedAt)){recoveryProblem=true;continue;}
          durableRounds.set(id,original);
        }
        if(same(durableRounds.get(id),original) && !bridge.removeDelivery(scope.profile,'roundReview',id))recoveryProblem=true;
      }
    } catch { recoveryProblem = true; }
    for (const kind of inserted) {
      const field = kind === 'usage' ? 'startedAt' : kind === 'retos' ? 'finishedAt' : 'completedAt';
      state[fieldOf(kind)].sort((a,b) => String(a[field] || '').localeCompare(String(b[field] || '')));
      if(kind==='rounds')state.rounds=trimRoundHistory(state,state.rounds);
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
          && (Date.now() < failed.after || !write(scope, failed.kind, failed.record, failed.at, failed.pairedUsage))) ok = false;
    }
    for (const kind of kinds) {
      const field=fieldOf(kind), rows=state[field]||[], prior=previous?.[field]||[];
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
        if(kind==='rounds' && roundNeedsReview(record)){
          if(validate('roundReview',record,scope) && !writtenHere.has(keyOf(scope,'roundReview',record.id))
            && !write(scope,'roundReview',record))ok=false;
          continue;
        }
        if (closed(kind, record, scope.classId) && !writtenHere.has(keyOf(scope, kind, record.id))) {
          const receipt = classroomUseStatus(state, kind, record.id);
          if (!write(scope, kind, record, receipt.stage === 'acknowledged' ? receipt.receivedAt : null, companion(state,kind,record.id))) ok = false;
        }
      }
    }
    return ok && !recoveryProblem;
  }
  function recordReceipts(state, result) {
    const scope = scopeOf(state);
    if (!scope) return true;
    let ok = true;
    const received = {projects:result.projectReceived, multiplayer:result.multiplayerReceived, sessions:result.received, rounds:result.roundsReceived, retos:result.useReceived?.retos, usage:result.useReceived?.usage};
    for (const kind of kinds) {
      if (!received[kind]?.length) continue;
      const ids = new Set(received[kind]);
      const rows=kind==='rounds' && result.receivedRounds?result.receivedRounds:recordsOf(state,kind);
      for (const record of rows) if (ids.has(record.id) && closed(kind, record, scope.classId)) {
        const status = classroomUseStatus(state, kind, record.id);
        if(!receiptInScope(scope,record,null))continue;
        // The exact returned record establishes the interval even after its ID left the short history.
        const candidates=[status.stage==='acknowledged' && status.receivedAt,
          state.classroom.evidenceReceiptTimes?.[kind]?.[record.id],result.evidenceReceiptTimes?.[kind]?.[record.id]];
        const at=candidates.filter(timestamp).sort((a,b)=>Date.parse(b)-Date.parse(a))[0];
        if(at && !write(scope,kind,record,at,companion(state,kind,record.id)))ok=false;
      }
    }
    return ok;
  }
  return {recover, saveChanges, recordReceipts};
}
