import {researchRows,researchRetoRows} from '../web/research-export.js';
import {workshopSummary} from '../web/workshop.js';
import {workshopEvidence} from '../web/assigned-workshop.js';
import {missionSummary} from '../web/mission-packets.js';
import {LIVE_RECORD} from '../web/cloud-room-contract.js';

const pick=(obj,keys)=>Object.fromEntries(keys.filter(k=>obj?.[k]!==undefined).map(k=>[k,obj[k]]));
const day=iso=>typeof iso==='string' && !Number.isNaN(Date.parse(iso)) ? new Date(iso).toISOString().slice(0,10) : null;
const numericVersion=v=>typeof v==='string' && /^\d+(?:\.\d+){1,3}$/.test(v) ? v : undefined;
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

function workshopMeasures(project){
  const summary=workshopSummary(project);
  return {focus:project.focus,level:project.level,...pick(summary,['completed','independent','modelErrors','reasonErrors','verified']),
    modelChecks:project.records.reduce((n,r)=>n+r.checks.length,0),reasonAttempts:project.records.reduce((n,r)=>n+r.reasonAttempts.length,0)};
}

// The SQL query has already restricted the row to the current study, its consent date and the device interval.
export function researchEvidence(row,source){
  const r={...JSON.parse(row.body),profile:row.profile};
  r.version=numericVersion(r.version);
  const state={research:{version:'research-1',study:'lab',lists:[1],attestedAt:'1970-01-01T00:00:00.000Z'},classroom:{students:[{code:row.person,list:1,profile:r.profile}]}};
  // Generated UUIDs are independent activity identifiers. Legacy, typed and live-room IDs may embed labels or a room.
  const id=uuid.test(row.record_id) && row.record_id!==row.profile ? row.record_id : source+'-'+row.seq;
  const record={id,day:day(r.startedAt||r.completedAt||r.createdAt||r.finishedAt),...pick(r,['trail','level','version'])};
  const wrap=kind=>({person:row.person,kind,record});
  if(source==='use' && row.kind==='uso'){
    Object.assign(record,pick(r,['game','mode','status','answered','attempts','correct','activeMs','context']),{startedAt:day(r.startedAt),endedAt:day(r.endedAt)});
    const elapsed=Date.parse(r.endedAt)-Date.parse(r.startedAt);
    record.elapsedMs=Number.isFinite(elapsed)&&elapsed>=0?elapsed:null;
    if(r.game==='mision' && r.mission)record.mission={level:r.mission.level,...missionSummary(r.mission),
      numericAttempts:r.mission.records.reduce((n,v)=>n+v.attempts.length,0),modelChecks:r.mission.records.reduce((n,v)=>n+v.checks.length,0)};
    return wrap('uso');
  }
  if(source==='use'){
    state.teacherRetos=[r];
    Object.assign(record,pick(r,['week','purpose','status','counted','config','clockMs','score']));
    record.responses=researchRetoRows(state).map(({codigo,reto,...answer})=>answer);
    return wrap('reto');
  }
  if(source==='projects'){record.workshop=workshopMeasures(r);return wrap('proyecto');}
  if(source==='multiplayer'){
    Object.assign(record,pick(r,['mode','participants','transport','finishedMs']));
    if(r.schema===LIVE_RECORD){
      record.transport='aula';
      Object.assign(record,pick(r,['status','activeElapsedMs','roomStatus']));
      record.metrics=pick(r.metrics,['planned','responded','correctFinal','firstCorrect','firstIndependent','errors','hints']);
      record.answerAttempts=r.questions.reduce((n,q)=>n+q.events.filter(e=>e.type==='answer').length,0);
      return wrap('multijugador');
    }
    if(r.project){record.workshop=workshopMeasures(r.project);return wrap('multijugador');}
  }
  if(r.taskProtocol===5 && r.workshop){record.workshop=pick(workshopEvidence(r),['initial','probe','explanation']);return wrap('sesion');}
  const round=source==='rounds';
  state[round?'teacherRounds':'teacher']=[r];
  record.responses=researchRows(state).map(({codigo,...answer})=>answer);
  if(round){Object.assign(record,pick(r,['kind','elapsedMs']));record.result=pick(r.result,['presented','solved','first','missed','corrected','errors','accuracy','rate']);}
  return wrap(round?'ronda':source==='multiplayer'?'multijugador':'sesion');
}
