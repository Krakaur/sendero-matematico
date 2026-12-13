import {readTeacherPages} from './teacher-pages.js';
import {validateTasks,sessionKey} from './assignments.js';
export {validateTasks} from './assignments.js';
import { validWorkshop, mergeWorkshopReports } from "./workshop.js";
import { SCHEMA, TRAILS, validateReport, mergeSessions } from "./core.js";
import { normalizeEnrollment, validEnrollment } from "./enrollment.js";
import {LIVE_RECORD,isServerLiveId} from './cloud-room-contract.js';
import {
  MULTIPLAYER_SCHEMA,
  validateMultiplayerReport,
  mergeMultiplayer,
} from "./multiplayer-records.js";
import {validateRound,validateRoundReport, mergeRounds} from './arcade.js';
import {validateUseReport, validUsage, mergeById, useEvidence, USE_REPORT_SCHEMA} from './usage.js';
import {retoSendable, validRetoRecord} from './reto-run.js';
import {retoGroupOptions} from './reto.js';
import {useOutbox} from './use-outbox.js';
export const DELIVERY_ATTEMPT_SCHEMA = "sendero.delivery-attempt.v1";
export const ROUND_REPORT_SCHEMA = "sendero.round-report.v1";
const deliveryTime = (value) => typeof value === "string" && /(?:Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value));
function confirmationFor(state, session, entries=state.classroom?.confirmations) {
  const confirmation=entries?.[sessionKey(session)];
  return confirmation && confirmation.classId===state.classroom?.classId
    && confirmation.profile===state.profile && session.profile===state.profile
    && (!session.assignment || session.assignment.classId===confirmation.classId)
    && confirmation.source==="server-acknowledgement" && deliveryTime(confirmation.receivedAt)
    ? confirmation : null;
}
function checkedDeliveryAttempt(state, event) {
  if (event?.schema!==DELIVERY_ATTEMPT_SCHEMA || event.classId!==state.classroom?.classId
      || event.profile!==state.profile || typeof event.attemptId!=="string" || !/^[a-zA-Z0-9-]{1,80}$/.test(event.attemptId)
      || !deliveryTime(event.startedAt) || !Array.isArray(event.sessionKeys) || !Array.isArray(event.sessionIds)
      || !event.sessionKeys.length || event.sessionKeys.length>5000 || event.sessionKeys.length!==event.sessionIds.length
      || new Set(event.sessionKeys).size!==event.sessionKeys.length || new Set(event.sessionIds).size!==event.sessionIds.length)
    throw Error("El intento de entrega no corresponde al perfil o al aula.");
  const sessions=new Map(state.sessions.map((session)=>[sessionKey(session),session]));
  for (let index=0; index<event.sessionKeys.length; index++) {
    const session=sessions.get(event.sessionKeys[index]);
    if (!session || session.id!==event.sessionIds[index] || session.profile!==state.profile
        || !deliveryTime(session.completedAt) || (session.assignment && session.assignment.classId!==event.classId))
      throw Error("El intento de entrega contiene una sesión ajena o sin cierre local.");
  }
  return event;
}
// This is an intention persisted before POST, never proof of transmission or reception.
export function applyDeliveryAttempt(state, event) {
  checkedDeliveryAttempt(state,event);
  const attempts={...(state.classroom.deliveryAttempts||{})};
  for (const key of event.sessionKeys) {
    const old=attempts[key];
    if (old?.lastAttemptId===event.attemptId) continue;
    const same=old?.classId===event.classId && old?.profile===event.profile;
    attempts[key]={classId:event.classId,profile:event.profile,
      firstAttemptAt:same?old.firstAttemptAt:event.startedAt,
      lastAttemptAt:event.startedAt,lastAttemptId:event.attemptId,
      attemptCount:(same && Number.isSafeInteger(old.attemptCount) && old.attemptCount>0?old.attemptCount:0)+1};
  }
  state.classroom.deliveryAttempts=attempts;
}
export function deliveryStatus(state, session) {
  const confirmation=confirmationFor(state,session);
  const candidate=state.classroom?.deliveryAttempts?.[sessionKey(session)];
  const attempt=candidate?.classId===state.classroom?.classId && candidate?.profile===session.profile
    && deliveryTime(candidate.lastAttemptAt) ? candidate : null;
  return {stage:confirmation?"acknowledged":!session.completedAt?"in_progress":attempt?"send_attempted":"closed_local",
    closedAt:session.completedAt||null,attempt,confirmation,
    // Preserve legacy skip markers without upgrading them into verifiable acknowledgements.
    legacyReceivedFlag:!session.assignment && Boolean(state.classroom?.received?.includes(session.id))};
}
export function readInvitation(data, role) {
  if (
    data?.schema !== "sendero.invitation.v1" ||
    data.role !== role ||
    !["teacher", "student"].includes(role) ||
    typeof data.token !== "string" ||
    data.token.length < 32 ||
    typeof data.classId !== "string"
  )
    throw Error("La invitación no corresponde a este tipo de perfil.");
  const u = new URL(data.endpoint);
  if (
    u.username ||
    u.password ||
    u.search ||
    u.hash ||
    !(
      u.protocol === "https:" ||
      (u.protocol === "http:" &&
        ["127.0.0.1", "localhost"].includes(u.hostname))
    )
  )
    throw Error("La dirección del aula debe usar HTTPS.");
  return {
    schema: data.schema,
    role,
    token: data.token,
    classId: data.classId,
    endpoint: u.href.replace(/\/$/, ""),
    enabled: true,
    received: [],
    tasks: [],
  };
}
export function readCardInvitation(previous,personalCard,data) {
  const fresh=readInvitation(data,'student');
  const same=previous?.classId===fresh.classId && previous.endpoint===fresh.endpoint && data.person && personalCard?.person===data.person;
  const link=same?{...previous,token:fresh.token,enabled:true,retryAt:0,serverRetryAt:0,error:null}:fresh;
  if(data.cardAccess)link.cardAccess=data.cardAccess;
  return link;
}
export async function classroomRequest(link, path, body, fetcher = fetch) {
  const r = await fetcher(link.endpoint + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + link.token,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) {
    const error = Error(
      [429, 503].includes(r.status)
        ? "El aula ha pausado la sincronización por su límite de uso o disponibilidad. Tu progreso sigue guardado en este dispositivo."
        : r.status === 422 ? "Esta partida empezó fuera del periodo activo de la tarjeta en este equipo. Se conserva aquí. Pide una tarjeta para las próximas partidas."
        : r.status === 409
          ? "Hay una versión remota más reciente o se alcanzó el límite del aula. Conserva tu copia local antes de recuperar la remota."
          : r.status === 404
            ? "No existe todavía una copia remota para esta invitación."
            : r.status === 401
              ? "La invitación ha caducado o fue revocada."
              : "El aula no pudo confirmar la operación. Se reintentará al volver a conectar.",
    );
    error.status = r.status;
    if (r.status === 403) {
      // A denied classroom credential applies to the whole channel. Keep its evidence for a later connection.
      const denial = typeof r.json === 'function' ? await r.json().catch(() => ({})) : {};
      error.accessDenied = ['profile', 'role', 'origin', 'membership'].includes(denial?.error);
    }
    error.retryAfter = [429, 503].includes(r.status)
      ? Math.min(
          86400,
          Math.max(300, Number(r.headers.get("Retry-After")) || 3600),
        )
      : 60;
    throw error;
  }
  const text = await r.text();
  if (text.length > 10 * 1024 * 1024)
    throw Error("Respuesta demasiado grande.");
  return JSON.parse(text);
}
function deliveryIds(link, kind, result) {
  if (kind === 'rounds') return link['rounds' + result] || [];
  return link['use' + result]?.[kind] || [];
}

export function cardPeriod(cardAccess,record) {
  const at=Date.parse(record?.startedAt || record?.createdAt || record?.completedAt || record?.finishedAt);
  return Array.isArray(cardAccess?.periods) && cardAccess.periods.find(p=>at>=Date.parse(p.start) && (p.end===null || at<Date.parse(p.end)));
}
export function cardAllows(cardAccess,record) {
  return !cardAccess || !!cardPeriod(cardAccess,record);
}
export function roundNeedsReview(record){
  try {validateRound(record);return false;} catch {return true;}
}
// These are records eligible for the next classroom delivery, irrespective of the batch size.
export function pendingStudentRecords(state, kind, {card=state.classroom?.cardAccess, target=null, retryRejected=false, reviewOnly=false, limit=Infinity}={}) {
  const link=state.classroom;
  if(link?.role!=='student' || (target && target.kind!==kind))return [];
  if((kind==='projects' && !link.includeProjects) || (kind==='multiplayer' && !link.includeMultiplayer))return [];
  const belongs=record=>record && (!record.classId || record.classId===link.classId)
    && (!record.assignment || record.assignment.classId===link.classId)
    && (!target || record.id===target.id) && cardAllows(card,record);
  if(kind==='sessions'){
    return (state.sessions||[]).filter(record=>belongs(record) && record.profile===state.profile && deliveryTime(record.completedAt)
      && ((record.assignment || target) ? !confirmationFor(state,record) : !link.received?.includes(record.id))).slice(0,limit);
  }
  if(kind==='projects' || kind==='multiplayer'){
    const project=kind==='projects';
    const records=(project?state.workshopHistory:state.multiplayerHistory)||[];
    const received=new Set((project?link.projectReceived:link.multiplayerReceived)||[]);
    // Workshop products created by older clients belong to the containing profile and carry no profile field.
    return records.filter(record=>belongs(record) && Number.isFinite(Date.parse(record.completedAt)) && !received.has(record.id)
      && (record.profile===state.profile || (project && record.profile==null))
      && (project || (record.schema!==LIVE_RECORD && !isServerLiveId(record.id)))).slice(0,limit);
  }
  const confirmed=new Set(deliveryIds(link,kind,'Received'));
  const refused=new Set(deliveryIds(link,kind,'Rejected'));
  const selected=[];
  for(const entry of useEvidence(state,kind)){
    if(!belongs(entry))continue;
    const oldConflict=!link.evidenceReceiptVersion && confirmed.has(entry.id) && refused.has(entry.id);
    if(!oldConflict && (confirmed.has(entry.id) || (refused.has(entry.id) && !retryRejected && !target)))continue;
    let record=entry;
    if(kind==='retos')record=retoSendable(entry,state.profile);
    if(record.profile!==state.profile)continue;
    if(kind==='rounds'){
      if(!record.assignment && link.includeRounds===false)continue;
      if(roundNeedsReview(record)!==reviewOnly)continue;
    }
    if(kind==='retos' && !validRetoRecord(record))continue;
    if(kind==='usage'){
      if(record.mission && !link.includeProjects){
        const {mission,...summary}=record;
        record=summary;
      }
      if(!validUsage(record) || (record.game==='juntos' && !link.includeMultiplayer))continue;
    }
    selected.push(record);
    if(selected.length===limit)break;
  }
  return selected;
}

export function classroomUseStatus(state, kind, id) {
  const link = state.classroom;
  if (!link || link.role !== 'student') return {stage: 'unlinked', receivedAt: null};
  const product=kind==='projects'||kind==='multiplayer';
  const source=kind==='sessions'?state.sessions:product?(kind==='projects'?state.workshopHistory:state.multiplayerHistory):useEvidence(state,kind);
  if(link.cardAccess && !cardAllows(link.cardAccess,source?.find(r=>r.id===id)))return {stage:'outside_card',receivedAt:null};
  if (kind === 'sessions') {
    const session = state.sessions?.find(entry => entry.id === id && entry.profile === state.profile);
    if (!session) return {stage: 'pending', receivedAt: null};
    if (session.assignment && session.assignment.classId !== link.classId) return {stage: 'unlinked', receivedAt: null};
    const receipt = confirmationFor(state, session);
    if (receipt) return {stage: 'acknowledged', receivedAt: receipt.receivedAt};
    return {stage: 'pending', receivedAt: null};
  }
  if(product){
    const accepted=(kind==='projects'?link.projectReceived:link.multiplayerReceived)?.includes(id);
    return {stage:accepted?'acknowledged':'pending',receivedAt:accepted?link.evidenceReceiptTimes?.[kind]?.[id]||null:null};
  }
  const accepted = deliveryIds(link, kind, 'Received').includes(id);
  const refused = deliveryIds(link, kind, 'Rejected').includes(id);
  // Older clients wrote every ID in a refused batch as both received AND rejected.
  if (accepted && refused && !link.evidenceReceiptVersion) return {stage: 'pending', receivedAt: null};
  if (refused) return {stage: 'rejected', receivedAt: null};
  if(kind==='rounds' && !accepted){
    const record=source.find(row=>row?.id===id && row.profile===state.profile);
    if(record && roundNeedsReview(record))return {stage:'local_review',receivedAt:null};
  }
  return accepted
    ? {stage: 'acknowledged', receivedAt: link.evidenceReceiptTimes?.[kind]?.[id] || null}
    : {stage: 'pending', receivedAt: null};
}

const evidenceKey = item => item.kind + ':' + item.record.id;

function isolatedEvidence(link, path) {
  const keys = new Set(link.evidenceIsolation?.[path] || []);
  if (!link.evidenceReceiptVersion) {
    for (const kind of path === '/rounds' ? ['rounds'] : ['retos', 'usage']) {
      const received = new Set(deliveryIds(link, kind, 'Received'));
      for (const id of deliveryIds(link, kind, 'Rejected')) if (received.has(id)) keys.add(kind + ':' + id);
    }
  }
  return keys;
}

// A normal connection sends one batch per channel. An explicit send can retry smaller
// batches immediately, up to eight requests per channel. There is no retry loop on a single item.
async function deliverEvidence(link, path, items, fetcher, immediate) {
  const rounds = path === '/rounds';
  const isolated = isolatedEvidence(link, path);
  const pending = items.filter(item => isolated.has(evidenceKey(item))).map(item => [item]);
  const regular = items.filter(item => !isolated.has(evidenceKey(item)));
  if (regular.length) pending.push(regular);
  const accepted = [], rejected = [];
  let remaining = immediate ? 8 : 1;
  while (remaining > 0 && pending.length) {
    remaining--;
    const batch = pending.shift();
    const records = kind => batch.filter(item => item.kind === kind).map(item => item.record);
    const profile = batch[0].record.profile;
    const report = rounds
      ? {schema: ROUND_REPORT_SCHEMA, profile, rounds: records('rounds')}
      : {schema: USE_REPORT_SCHEMA, profile, retos: records('retos'), usage: records('usage')};
    (rounds ? validateRoundReport : validateUseReport)(report);
    let receipt;
    try { receipt = await classroomRequest(link, path, report, fetcher); }
    catch (error) {
      if (error.accessDenied || (error.status !== 400 && error.status !== 403)) throw error;
      if (batch.length === 1) {
        isolated.delete(evidenceKey(batch[0]));
        rejected.push(batch[0]);
      } else {
        for (const item of batch) isolated.add(evidenceKey(item));
        const middle = Math.ceil(batch.length / 2);
        pending.unshift(batch.slice(0, middle), batch.slice(middle));
      }
      continue;
    }
    const kinds = rounds ? ['rounds'] : ['retos', 'usage'];
    if (receipt?.profile !== profile || receipt.classId !== link.classId || !kinds.every(kind => {
      const ids = rounds ? receipt.accepted : receipt.accepted?.[kind];
      const sent = records(kind);
      return Array.isArray(ids) && ids.length === sent.length && new Set(ids).size === ids.length
        && sent.every(record => ids.includes(record.id));
    })) throw Error('El acuse del aula no coincide con los registros enviados.');
    const receivedAt = deliveryTime(receipt.receivedAt) ? receipt.receivedAt : null;
    for (const item of batch) {
      isolated.delete(evidenceKey(item));
      accepted.push({...item, receivedAt});
    }
  }
  return {accepted, rejected, isolated: [...isolated]};
}

function recordEvidenceResult(result, path, delivery) {
  const ids = (items, kind) => items.filter(item => item.kind === kind).map(item => item.record.id);
  if (path === '/rounds') {
    if (delivery.accepted.length){
      result.roundsReceived=ids(delivery.accepted,'rounds');
      // An acknowledged overflow entry leaves the outbox before its native receipt is written.
      result.receivedRounds=delivery.accepted.map(item=>item.record);
    }
    if (delivery.rejected.length) result.roundsRejected = ids(delivery.rejected, 'rounds');
  } else {
    for (const [field, items] of [['useReceived', delivery.accepted], ['useRejected', delivery.rejected]]) {
      if (items.length) result[field] = {retos: ids(items, 'retos'), usage: ids(items, 'usage')};
    }
  }
  (result.evidenceIsolation ||= {})[path] = delivery.isolated;
  const times = result.evidenceReceiptTimes ||= {};
  for (const kind of (path === '/rounds' ? ['rounds'] : ['retos', 'usage'])) {
    times[kind] = Object.fromEntries(delivery.accepted
      .filter(item => item.kind === kind && item.receivedAt)
      .map(item => [item.record.id, item.receivedAt]));
  }
}

// Manual deliveries belong to one open profile and one classroom credential. The
// queue is process-local. Payloads and confirmed receipts live in the normal stores.
export function createClassroomSyncQueue(getContext, exchange, changed = () => {}) {
  let scope = null, running = null;
  const waiting = [];
  const sameScope = (a, b) => !!a && !!b && a.profile === b.profile &&
    a.classId === b.classId && a.endpoint === b.endpoint && a.role === b.role && a.token === b.token;
  const sameIntent = (a, b) => a.manual === b.manual &&
    a.target?.kind === b.target?.kind && a.target?.id === b.target?.id;
  function clear() {
    scope = null;
    waiting.length = 0;
    changed();
  }
  function context() {
    const current = getContext();
    if (!sameScope(scope, current)) {
      waiting.length = 0;
      // A new object distinguishes leaving and reentering with an identical invitation.
      scope = current && {profile: current.profile, classId: current.classId,
        endpoint: current.endpoint, role: current.role, token: current.token};
    }
    return current;
  }
  function has(kind, id) {
    const matches = task => task?.scope === scope && task.target?.kind === kind && task.target.id === id;
    return !!scope && sameScope(scope, getContext()) && (matches(running) || waiting.some(matches));
  }
  async function request(options = {}) {
    const current = context();
    if (!current || !current.available) { changed(); return; }
    const manual = options.manual === true;
    const target = manual && options.target ? {kind: options.target.kind, id: options.target.id} : null;
    const intent = {scope, manual, target};
    // An automatic wake during an exchange may represent additional local work.
    if (!(manual && running?.scope === scope && sameIntent(running, intent)) &&
        !waiting.some(task => sameIntent(task, intent))) waiting.push(intent);
    changed();
    if (running) return;
    while (waiting.length) {
      const active = context();
      if (!active?.available || !waiting.length) break;
      // Manual work stays FIFO. Regular online/interval wakes coalesce behind it.
      const manualIndex = waiting.findIndex(task => task.manual);
      const index = manualIndex < 0 ? 0 : manualIndex;
      const next = waiting[index];
      const retryAt = Math.max(active.serverRetryAt || 0, next.manual ? 0 : active.retryAt || 0);
      if (Date.now() < retryAt) break;
      waiting.splice(index, 1);
      running = next;
      try { await exchange({manual: next.manual, target: next.target}); }
      finally {
        running = null;
        const latest = context();
        if (next.manual && next.scope === scope && latest.serverRetryAt > Date.now()) waiting.unshift(next);
        changed();
      }
    }
  }
  return {request, clear, has};
}

export async function drainClassroom(state,fetcher,{store,stillCurrent=()=>true,...options}) {
  let snapshot=state, cachedTasks=null;
  for (;;) {
    const result=await exchangeClassroom(snapshot,fetcher,{...options,cachedTasks});
    if(!result)return;
    snapshot=await store(result);
    if(state.classroom.role!=='student'||options.target||!result.moreStudent||!stillCurrent())return;
    cachedTasks={tasks:result.tasks,revision:result.taskRevision,reto:snapshot.classroom.retoOptions};
  }
}

export async function exchangeClassroom(state, fetcher = fetch, {onAttempt, onPage, onBatch, cachedTasks, isolateRejected = false, retryRejected = false, target = null} = {}) {
  if (onAttempt!==undefined && typeof onAttempt!=="function") throw Error("onAttempt debe ser una función de persistencia.");
  const link = state.classroom;
  if (!link?.enabled) return null;
  let capabilities = link.capabilities || [];
  let capabilitiesAt = link.capabilitiesAt || 0;
  let capabilityFilterVersion=link.capabilityFilterVersion || 0;
  if (capabilityFilterVersion !== 3 || !link.capabilitiesAt || Date.now() - link.capabilitiesAt > 3600000)
    try {
      const features = (
        await classroomRequest(link, "/capabilities", null, fetcher)
      ).features;
      if (Array.isArray(features))
        capabilities = features.filter((f) =>
          [
            "projects",
            "vault",
            "students",
            "paged-reports",
            "chunked-vault",
            "enrollment",
            "multiplayer",
            "assignments-v2", "assignments-reasoning-v1", "assignments-arithmetic-v1", "assignments-workshops-v1", "assignments-reasoning-expanded-v1", "assignments-reasoning-expanded-v2", "assignments-reasoning-supported-v1",
            "rounds-v1", "assignments-game-round-v1", "join-codes-v1", "open-groups-v1", "use-v1", "reto-options-v1", "personal-cards-v1", "research-channel-v1", "practice-history-v1",
          ].includes(f),
        );
      if(Array.isArray(features)){capabilitiesAt=Date.now();capabilityFilterVersion=3;}
    } catch (error) {
      if (error.retryAfter > 60) throw error;
    }
  const extra = link.role === 'student' ? {evidenceReceiptVersion: 1} : {};
  if (link.role === "student" && capabilities.includes("enrollment")) {
    const enrollment = normalizeEnrollment(state.enrollment),
      stamp = JSON.stringify(enrollment);
    if (link.enrollmentSent !== stamp) {
      const receipt = await classroomRequest(
        link,
        "/enrollment",
        { profile: state.profile, enrollment },
        fetcher,
      );
      if (
        receipt.profile !== state.profile ||
        receipt.classId !== link.classId ||
        JSON.stringify(receipt.enrollment) !== stamp
      )
        throw Error("La confirmación de datos escolares no coincide.");
      extra.enrollmentSent = stamp;
    }
  }
  const taskData=cachedTasks || await classroomRequest(link,"/tasks",null,fetcher);
  const tasks=validateTasks(taskData.tasks);
  const card=taskData.cardAccess || link.cardAccess;
  if(taskData.cardAccess)extra.cardAccess=card;
  const pendingRecords=(kind,limit)=>pendingStudentRecords(state,kind,{card,target,retryRejected,limit});
  const pendingEvidence=(kind,limit)=>pendingRecords(kind,limit).map(record=>({kind,record}));
  // C27 · Opciones del reto de la semana que la docente fijó para el grupo (o null si no fijó ninguna).
  if (capabilities.includes("reto-options-v1")) extra.retoOptions = retoGroupOptions(taskData.reto);
  const taskRevision=typeof taskData.revision==='string'?taskData.revision:null;
  const paged = capabilities.includes("paged-reports");
  if (link.role === "teacher") {
    let students=[],group=null;
    if (capabilities.includes("students")) {
      const roster = await classroomRequest(link, "/students", null, fetcher);
      students = roster.students;
      group = roster.group && typeof roster.group.joinId === "string" && /^[2-9a-km-zA-HJ-NP-Z]{10}$/.test(roster.group.joinId)
        ? { joinId: roster.group.joinId, name: String(roster.group.name || "").slice(0, 60) } : null;
      if (
        !Array.isArray(students) ||
        students.length > 60 ||
        students.some(
          (s) =>
            typeof s.id !== "string" ||
            s.id.length > 80 ||
            (s.profile !== null && typeof s.profile !== "string") ||
            (s.name !== undefined && (typeof s.name !== "string" || s.name.length > 40)) ||
            (s.enrollment != null && !validEnrollment(s.enrollment)),
        )
      )
        throw Error("Participantes no válidos.");
    }
    if(onPage)await onPage({...extra,students,group,capabilities,capabilitiesAt,capabilityFilterVersion,tasks,taskRevision},'grupo');
    const pages=await readTeacherPages(link,capabilities,path=>classroomRequest(link,path,null,fetcher),onPage);
    return {
      ...extra,
      tasks,
      taskRevision,
      ...pages,students,group,capabilities,capabilitiesAt,capabilityFilterVersion,
      at: new Date().toISOString(),
    };
  }
  if (!target && link.includeMultiplayer && capabilities.includes("multiplayer")) {
    const pending=pendingRecords('multiplayer',1);
    if (pending.length) {
      const report = {
        schema: MULTIPLAYER_SCHEMA,
        profile: state.profile,
        multiplayer: pending,
      };
      validateMultiplayerReport(report);
      const receipt = await classroomRequest(
        link,
        "/multiplayer",
        report,
        fetcher,
      );
      if (
        receipt.profile !== state.profile ||
        receipt.classId !== link.classId ||
        !Array.isArray(receipt.accepted) ||
        receipt.accepted.length!==pending.length || new Set(receipt.accepted).size!==pending.length ||
        pending.some((r) => !receipt.accepted.includes(r.id))
      )
        throw Error("La confirmación multijugador no coincide.");
      extra.multiplayerReceived = receipt.accepted;
      extra.moreStudent = true;
      const part={multiplayerReceived:receipt.accepted};
      if(deliveryTime(receipt.receivedAt)){
        const times=Object.fromEntries(receipt.accepted.map(id=>[id,receipt.receivedAt]));
        (extra.evidenceReceiptTimes ||= {}).multiplayer=times;
        part.evidenceReceiptTimes={multiplayer:times};
      }
      if(onBatch)await onBatch(part);
    }
  }
  if ((!target || target.kind === 'rounds') && capabilities.includes("rounds-v1")) {
    const items=pendingEvidence('rounds',4);
    if (items.length) {
      const evidence=await deliverEvidence(link,'/rounds',items,fetcher,isolateRejected);
      recordEvidenceResult(extra,'/rounds',evidence);
      if (onBatch) {const ack={evidenceReceiptVersion:1};recordEvidenceResult(ack,'/rounds',evidence);await onBatch(ack);}
      if (items.length===4 || evidence.accepted.length+evidence.rejected.length<items.length) extra.moreStudent=true;
    }
  }
  if ((!target || target.kind === 'retos' || target.kind === 'usage') && capabilities.includes("use-v1")) {
    const retos=pendingEvidence('retos',4);
    const usage=pendingEvidence('usage',20);
    const items = [...retos, ...usage];
    if (items.length) {
      const evidence=await deliverEvidence(link,'/use',items,fetcher,isolateRejected);
      recordEvidenceResult(extra,'/use',evidence);
      if (onBatch) {const ack={evidenceReceiptVersion:1};recordEvidenceResult(ack,'/use',evidence);await onBatch(ack);}
      if (retos.length===4 || usage.length===20 || evidence.accepted.length+evidence.rejected.length<items.length) extra.moreStudent=true;
    }
  }
  let projectReceived = [];
  if (!target && link.includeProjects && capabilities.includes("projects")) {
    const pendingProjects=pendingRecords('projects',paged?1:5000);
    if (pendingProjects.length) {
      const receipt = await classroomRequest(
        link,
        "/projects",
        { profile: state.profile, projects: pendingProjects },
        fetcher,
      );
      if (
        receipt.profile !== state.profile ||
        receipt.classId !== link.classId ||
        !Array.isArray(receipt.accepted) ||
        receipt.accepted.length!==pendingProjects.length || new Set(receipt.accepted).size!==pendingProjects.length ||
        pendingProjects.some((p) => !receipt.accepted.includes(p.id))
      )
        throw Error("La recepción de proyectos no coincide.");
      projectReceived = receipt.accepted;
      if(paged)extra.moreStudent=true;
      const part={projectReceived:receipt.accepted};
      if(deliveryTime(receipt.receivedAt)){
        const times=Object.fromEntries(receipt.accepted.map(id=>[id,receipt.receivedAt]));
        (extra.evidenceReceiptTimes ||= {}).projects=times;
        part.evidenceReceiptTimes={projects:times};
      }
      if(onBatch)await onBatch(part);
    }
  }
  const pending=pendingRecords('sessions',paged?4:5000);
  if (paged && pending.length===4) extra.moreStudent=true;
  if (!pending.length)
    return {
      ...extra,
      tasks,
      taskRevision,
      received: [],
      projectReceived,
      capabilities,
      capabilitiesAt, capabilityFilterVersion,
      at: new Date().toISOString(),
    };
  const report = { schema: SCHEMA, profile: state.profile, sessions: pending };
  validateReport(report);
  const deliveryAttempt={schema:DELIVERY_ATTEMPT_SCHEMA,classId:link.classId,profile:state.profile,
    attemptId:crypto.randomUUID(),startedAt:new Date().toISOString(),
    sessionKeys:pending.map(sessionKey),sessionIds:pending.map((session)=>session.id)};
  checkedDeliveryAttempt(state,deliveryAttempt);
  // The host application must save this callback before it resolves. Failure prevents POST.
  if (onAttempt) await onAttempt(structuredClone(deliveryAttempt));
  const receipt = await classroomRequest(link, "/reports", report, fetcher);
  if (
    receipt.classId !== link.classId ||
    receipt.profile !== state.profile ||
    !Array.isArray(receipt.accepted) ||
    pending.some((s) => !receipt.accepted.includes(s.id)) ||
    receipt.accepted.length!==pending.length || new Set(receipt.accepted).size!==pending.length ||
    !deliveryTime(receipt.receivedAt)
  )
    throw Error("La confirmación no coincide con los informes enviados.");
  return {
    ...extra,
    tasks,
    taskRevision,
    deliveryAttempt,
    confirmations:Object.fromEntries(pending.map(s=>[sessionKey(s),{classId:link.classId,profile:s.profile,receivedAt:receipt.receivedAt,source:'server-acknowledgement'}])),
    received: receipt.accepted,
    projectReceived,
    capabilities,
    capabilitiesAt, capabilityFilterVersion,
    at: receipt.receivedAt,
  };
}
// A manual copy does not manufacture a server receipt or bind a historical room
// to the classroom currently configured in this device.
export function importMultiplayerCopies(state,incoming){
  if(!Array.isArray(incoming))throw Error('Las participaciones deben formar una lista.');
  const merged=mergeMultiplayer(state.teacherMultiplayer||[],incoming);
  state.teacherMultiplayer=merged;
  return merged;
}
function applyEvidenceReceipts(state, result) {
  const link = state.classroom;
  if (link.evidenceReceiptVersion && !result.evidenceIsolation) return;
  if (!link.evidenceReceiptVersion) {
    link.evidenceIsolation = {'/rounds': [...isolatedEvidence(link, '/rounds')], '/use': [...isolatedEvidence(link, '/use')]};
  }
  const times = link.evidenceReceiptTimes ||= {};
  for (const kind of ['rounds', 'retos', 'usage']) {
    const received = new Set(deliveryIds(link, kind, 'Received'));
    const rejected = new Set(deliveryIds(link, kind, 'Rejected'));
    if (!link.evidenceReceiptVersion) {
      for (const id of rejected) {
        if (received.delete(id)) rejected.delete(id);
      }
    }
    for (const id of deliveryIds(result, kind, 'Rejected')) if (!received.has(id)) rejected.add(id);
    for (const id of deliveryIds(result, kind, 'Received')) { received.add(id); rejected.delete(id); }
    if (kind === 'rounds') {
      const box = useOutbox(state);
      if (box?.rounds) box.rounds = box.rounds.filter(record => !received.has(record.id));
      link.roundsReceived = [...received];
      link.roundsRejected = [...rejected];
    } else {
      const box = useOutbox(state);
      if (box) box[kind] = box[kind].filter(record => !received.has(record.id));
      // Keep all receipts for records still present in the device. In particular, a
      // long offline queue must not cause a recent, already-confirmed record to be sent again.
      const recentCount = kind === 'retos' ? 400 : 800;
      const kept = new Set([...received].slice(-recentCount));
      for (const record of useEvidence(state, kind)) kept.add(record.id);
      (link.useReceived ||= {retos: [], usage: []})[kind] = [...received].filter(id => kept.has(id));
      (link.useRejected ||= {retos: [], usage: []})[kind] = [...rejected].filter(id => kept.has(id));
    }
    const keepTimes = new Set(deliveryIds(link, kind, 'Received'));
    const latest = {...times[kind]};
    for(const [id, at] of Object.entries(result.evidenceReceiptTimes?.[kind] || {})){
      if(deliveryTime(at) && (!deliveryTime(latest[id]) || Date.parse(at)>Date.parse(latest[id])))latest[id]=at;
    }
    times[kind] = Object.fromEntries(Object.entries(latest)
      .filter(([id, at]) => keepTimes.has(id) && received.has(id) && deliveryTime(at)));
  }
  Object.assign(link.evidenceIsolation ||= {}, result.evidenceIsolation || {});
  link.evidenceReceiptVersion = 1;
}

export function applyExchange(state, result) {
  if (!result) return;
  // Reject incomplete student acknowledgements before changing any state or cursor.
  if (state.classroom.role==="student") {
    const accepted=result.received||[], confirmations=result.confirmations||{};
    if (!Array.isArray(accepted) || new Set(accepted).size!==accepted.length
        || Object.keys(confirmations).length!==accepted.length)
      throw Error("El intercambio no contiene un acuse íntegro.");
    for (const id of accepted) {
      const session=state.sessions.find((entry)=>entry.id===id && entry.profile===state.profile
        && confirmationFor(state,entry,confirmations));
      const confirmation=session && confirmationFor(state,session,confirmations);
      if (!confirmation || confirmation.receivedAt!==result.at)
        throw Error("No se puede marcar recibido un informe sin acuse válido.");
    }
    if (result.deliveryAttempt) checkedDeliveryAttempt(state,result.deliveryAttempt);
  }
  // Validate conflicts before changing cursors or other state.
  const mergedTeacher=result.sessions?mergeSessions(state.teacher,result.sessions).sessions:null;
  const mergedMultiplayer=result.multiplayer?mergeMultiplayer(state.teacherMultiplayer||[],result.multiplayer):null;
  const mergedProjects=result.projects?mergeWorkshopReports(state.teacherProjects||[],result.projects):null;
  if (result.multiplayer)
    state.teacherMultiplayer = mergedMultiplayer;
  if (
    Number.isSafeInteger(result.multiplayerCursor) &&
    result.multiplayerCursor >= 0
  )
    state.classroom.multiplayerCursor = result.multiplayerCursor;
  if (result.enrollmentSent)
    state.classroom.enrollmentSent = result.enrollmentSent;
  if (result.multiplayerReceived)
    state.classroom.multiplayerReceived = [
      ...new Set([
        ...(state.classroom.multiplayerReceived || []),
        ...result.multiplayerReceived,
      ]),
    ];
  if (result.rounds?.length)
    state.teacherRounds = mergeRounds(state.teacherRounds || [], result.rounds).rounds;
  if (Number.isSafeInteger(result.roundCursor) && result.roundCursor >= 0)
    state.classroom.roundCursor = result.roundCursor;
  if (result.evidenceReceiptVersion) applyEvidenceReceipts(state, result);
  if (result.retoOptions !== undefined) state.classroom.retoOptions = result.retoOptions;
  if (result.use) {
    state.teacherRetos = mergeById(state.teacherRetos || [], result.use.retos).list;
    state.teacherUsage = mergeById(state.teacherUsage || [], result.use.usage).list.slice(-5000);
  }
  if (Number.isSafeInteger(result.useCursor) && result.useCursor >= 0) state.classroom.useCursor = result.useCursor;
  if(Number.isSafeInteger(result.useRetoCursor))state.classroom.useRetoCursor=result.useRetoCursor;
  if(result.capabilities?.includes("practice-history-v1") && state.teacherUsage?.length>120)state.teacherUsage=state.teacherUsage.slice(-120);
  if (result.projects)
    state.teacherProjects = mergedProjects;
  if (result.students) state.classroom.students = result.students;
  if(result.cardAccess)state.classroom.cardAccess=result.cardAccess;
  if (result.group) state.classroom.group = result.group;
  if (result.capabilities) {
    state.classroom.capabilities = result.capabilities;
    state.classroom.capabilitiesAt = result.capabilitiesAt || 0;
    state.classroom.capabilityFilterVersion=result.capabilityFilterVersion || 0;
    if(result.capabilities.includes('research-channel-v1'))state.researchRemote=true;
  }
  if (Number.isSafeInteger(result.reportCursor) && result.reportCursor >= 0)
    state.classroom.reportCursor = result.reportCursor;
  if (Number.isSafeInteger(result.projectCursor) && result.projectCursor >= 0)
    state.classroom.projectCursor = result.projectCursor;
  if (result.projectReceived)
    state.classroom.projectReceived = [
      ...new Set([
        ...(state.classroom.projectReceived || []),
        ...result.projectReceived,
      ]),
    ];
  if (result.tasks) state.classroom.tasks = result.tasks;
  if(result.taskRevision)state.classroom.taskRevision=result.taskRevision;
  // onAttempt owns attempt persistence; an out-of-order response must not count it again.
  if(result.confirmations){
    const confirmations={...(state.classroom.confirmations||{})};
    for(const [key,incoming] of Object.entries(result.confirmations)){
      const old=confirmations[key];
      if(!old || old.classId!==incoming.classId || old.profile!==incoming.profile
          || old.source!=="server-acknowledgement"
          || !deliveryTime(old.receivedAt) || Date.parse(old.receivedAt)<=Date.parse(incoming.receivedAt))
        confirmations[key]=incoming;
    }
    state.classroom.confirmations=confirmations;
  }
  if(result.teacherConfirmations)state.teacherConfirmations={...(state.teacherConfirmations||{}),...result.teacherConfirmations};
  if(result.at)state.classroom.lastSyncAt = result.at;
  for(const [kind,ids] of [['projects',result.projectReceived],['multiplayer',result.multiplayerReceived]]){
    if(!ids?.length)continue;
    const times=result.evidenceReceiptTimes?.[kind];
    if(!times)continue;
    const stored=(state.classroom.evidenceReceiptTimes ||= {})[kind] ||= {};
    for(const id of ids)if(deliveryTime(times[id]) && (!stored[id] || Date.parse(times[id])>Date.parse(stored[id])))stored[id]=times[id];
  }
  const receiptTimes = Object.values(result.evidenceReceiptTimes || {}).flatMap(times => Object.values(times));
  if (result.received?.length) receiptTimes.push(result.at);
  for (const at of receiptTimes) {
    if (deliveryTime(at) && (!deliveryTime(state.classroom.lastReceipt) || Date.parse(state.classroom.lastReceipt) < Date.parse(at)))
      state.classroom.lastReceipt = at;
  }
  if (result.sessions)
    state.teacher = mergedTeacher;
  if (result.received)
    state.classroom.received = [
      ...new Set([...(state.classroom.received || []), ...result.received]),
    ];
  state.classroom.error = null;
  delete state.classroom.retryAt;
}
