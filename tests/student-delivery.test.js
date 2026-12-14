import {profileWriteDisposition,preserveProfileBranch} from '../web/classroom-storage.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import {writeClassroomMutation} from '../web/classroom-storage.js';
import {studentDeliverySummary, deliveryControlHTML} from '../web/student-delivery.js';
import {sessionKey} from '../web/assignments.js';
import {newRetoRun, retoFinish} from '../web/reto-run.js';
import {techContext,usageStart,usageEnd} from '../web/usage.js';
import {exchangeClassroom,applyExchange} from '../web/classroom.js';

const link = {enabled:true, role:'student', classId:'grupo', endpoint:'http://localhost:4180', token:'sintetico'};
const task = {id:'actividad', profile:'alumna', assignmentVersion:1,
  assignment:{classId:'grupo', id:'tarea', version:1}, completedAt:'2026-12-12T10:00:00Z'};
const fresh = () => ({profile:'alumna', classroom:structuredClone(link), sessions:[task], teacher:[], retos:[{...retoFinish(newRetoRun({profile:'alumna',level:1,week:1,config:{},version:'0.33.0'}),{abandoned:true}),id:'semana'}]});
const memory = text => ({
  value:text, getItem(){return this.value;}, setItem(key,value){this.value=value;},
});

test('otra pestaña guarda una tarea mientras se espera el acuse: la copia reciente sobrevive', () => {
  const stale = fresh(), baseline = JSON.stringify(stale), db = memory(baseline);
  const other = JSON.parse(baseline);
  other.sessions.push({...task,id:'siguiente'});
  db.value=JSON.stringify(other);
  const expected=db.value;
  assert.throws(() => writeClassroomMutation(db, 'perfil', link, s => {s.classroom.received=['actividad'];},
    {state:stale,baseline,conflict:false}), {profileConflict:true});
  assert.equal(db.value,expected);
  const result=writeClassroomMutation(db, 'perfil', link, s => {s.classroom.received=['actividad'];},null);
  assert.deepEqual(result.candidate.sessions.map(s => s.id),['actividad','siguiente']);
});

test('el acuse no restaura una invitación retirada ni consume cambios locales sin guardar', () => {
  const state=fresh(), baseline=JSON.stringify(state), db=memory(baseline);
  state.sound=false;
  const {candidate}=writeClassroomMutation(db,'perfil',link,s=>{s.classroom.received=['actividad'];},{state,baseline});
  assert.equal(candidate.sound,false);
  assert.deepEqual(JSON.parse(db.value).classroom.received,['actividad']);
  const removed={...candidate}; delete removed.classroom; db.value=JSON.stringify(removed);
  assert.throws(()=>writeClassroomMutation(db,'perfil',link,()=>{},null),/vínculo/);
  assert.equal(JSON.parse(db.value).classroom,undefined);
});

test('una escritura concurrente detectada durante la mutación conserva su contenido', () => {
  const db=memory(JSON.stringify(fresh())), newer=JSON.stringify({...fresh(),marker:'otra-pestana'});
  assert.throws(()=>writeClassroomMutation(db,'perfil',link,()=>{db.value=newer;},null),{profileConflict:true});
  assert.equal(db.value,newer);
});

test('las tareas y el reto se ven pendientes después de reabrir; cada botón representa un registro', () => {
  const state=JSON.parse(JSON.stringify(fresh()));
  assert.deepEqual(studentDeliverySummary(state),{sessions:1,retos:1,rounds:0,usage:0,projects:0,multiplayer:0});
  assert.match(deliveryControlHTML(state,'sessions',state.sessions[0]),/data-send-record="actividad".*Enviar tarea/);
  assert.match(deliveryControlHTML(state,'retos',state.retos[0]),/El aula todavía no ha confirmado que la recibió.*data-send-record="semana".*Enviar reto/);
  state.classroom.confirmations={[sessionKey(task)]:{classId:'grupo',profile:'alumna',
    receivedAt:'2026-12-12T10:02:00Z',source:'server-acknowledgement'}};
  assert.equal(studentDeliverySummary(state).sessions,0);
  assert.match(deliveryControlHTML(state,'sessions',task),/Tarea recibida por el aula/);
  assert.equal(studentDeliverySummary(state).retos,1);
  state.classroom.useReceived={retos:['semana'],usage:[]};
  assert.equal(studentDeliverySummary(state).retos,0);
  assert.match(deliveryControlHTML(state,'retos',state.retos[0]),/Reto recibido por el aula/);
  assert.doesNotMatch(deliveryControlHTML(state,'retos',state.retos[0]),/button/);
});

test('pestañas sin edición, eventos repetidos y copias antiguas byte a byte',()=>{
  const map=new Map(),storage={get length(){return map.size;},key:i=>[...map.keys()][i]??null,
    getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
  assert.equal(profileWriteDisposition('base','base','nueva'),'adopt');
  assert.equal(profileWriteDisposition('base','nueva','nueva'),'same');
  assert.equal(profileWriteDisposition('base','local','base'),'unchanged');
  assert.equal(profileWriteDisposition('base','local','remota'),'conflict');
  map.set('sendero.conflict.p.10','local');map.set('sendero.conflict.q.11','otra');
  let branch=preserveProfileBranch(storage,'p','local');
  for(let i=0;i<154;i++)branch=preserveProfileBranch(storage,'p','local',branch.key);
  assert.equal(branch.created,false);assert.equal(map.size,2);
  const other=preserveProfileBranch(storage,'p','local-distinta',branch.key);assert.equal(other.created,true);
  assert.equal(preserveProfileBranch(storage,'p','local-distinta').created,false);
  assert.equal(map.size,3);assert.equal(map.get('sendero.conflict.p.10'),'local');
  assert.equal(map.get('sendero.conflict.q.11'),'otra');
});

test('pendientes y envío conservan el perfil, los permisos y los periodos cuando quedan Taller y Juntos',async()=>{
  const {newWorkshop,currentMission,solvedModel,applyWorkshopAction}=await import('../web/workshop.js');
  const state=fresh(),link=state.classroom;
  const floor='2020-01-01T00:00:00.000Z', before='2019-12-31T23:59:59.000Z';
  const features=['projects','multiplayer','use-v1','rounds-v1','paged-reports'];
  Object.assign(link,{capabilities:features,capabilitiesAt:Date.now(),capabilityFilterVersion:3,
    cardAccess:{current:true,periods:[{start:floor,end:null}]},includeRounds:false});
  const workshop=newWorkshop(1,37);
  for(let i=0;i<8;i++){
    const mission=currentMission(workshop);
    workshop.records[workshop.index].model=solvedModel(mission);
    applyWorkshopAction(workshop,{type:'check'});
    applyWorkshopAction(workshop,{type:'reason',value:mission.reason});
    applyWorkshopAction(workshop,{type:'next'});
  }
  assert(workshop.completedAt);
  const joint={id:'juntos',profile:state.profile,project:workshop,version:'0.33.0',mode:'coop',transport:'local',
    participants:2,finishedMs:4000,startedAt:workshop.startedAt,completedAt:workshop.completedAt,
    trail:'razonar',level:1,enrollment:{school:'',grade:'',group:'',listNumber:null}};
  const free={id:'libre',profile:state.profile,startedAt:workshop.startedAt};
  state.rounds=[free,{...free,id:'rechazada',assignment:{classId:link.classId}}];
  link.roundsRejected=['rechazada'];
  const play=usageEnd(usageStart({profile:state.profile,game:'juntos',mode:'coop',trail:'razonar',level:1,
    version:'0.33.0',context:techContext()}),{status:'terminada',answered:0,activeMs:1000});
  state.usage=[play];
  delete state.retos[0].profile; delete state.retos[0].purpose;
  assert.equal(studentDeliverySummary(state).retos,1,'el reto antiguo adquiere perfil y propósito al enviar');
  link.useReceived={retos:['semana'],usage:[]};
  state.sessions=[{...task,profile:'otro'},{...task,completedAt:null},{...task,startedAt:before},
    {...task,assignment:{...task.assignment,classId:'otra'}},{...task,id:'cerrada',assignment:null}];
  link.received=['cerrada'];
  state.workshopHistory=[workshop,{...workshop,id:'fuera',startedAt:before},
    {...workshop,id:'hermano',profile:'otro'},{...workshop,id:'abierto',completedAt:null}];
  state.multiplayerHistory=[joint,{...joint,id:'otro',profile:'otro'},{...joint,id:'live-servidor'}];
  const zero={sessions:0,retos:0,rounds:0,usage:0,projects:0,multiplayer:0};
  assert.deepEqual(studentDeliverySummary(state),zero,'los permisos opcionales comienzan cerrados');
  link.includeProjects=true;link.includeMultiplayer=true;
  assert.deepEqual(studentDeliverySummary(state),{...zero,usage:1,projects:1,multiplayer:1});
  const sent={};
  const fetcher=async(url,options)=>{
    const route=new URL(url).pathname;
    if(route==='/tasks')return Response.json({tasks:[],cardAccess:link.cardAccess});
    const body=JSON.parse(options.body),value={profile:state.profile,classId:link.classId,receivedAt:new Date().toISOString()};
    if(route==='/use'){
      sent.usage=body.usage.map(r=>r.id);value.accepted={usage:sent.usage,retos:[]};
    }else{
      assert(['/projects','/multiplayer'].includes(route),route);
      const kind=route.slice(1);
      sent[kind]=body[kind].map(r=>r.id);value.accepted=sent[kind];
    }
    return Response.json(value);
  };
  applyExchange(state,await exchangeClassroom(state,fetcher));
  assert.deepEqual(sent,{multiplayer:[joint.id],usage:[play.id],projects:[workshop.id]});
  assert.deepEqual(studentDeliverySummary(state),zero,'cada acuse reduce el total tras reabrir');
  assert.equal(studentDeliverySummary(JSON.parse(JSON.stringify(state))).projects,0);
});

test('una ronda ilegible conserva su original, deja pasar las enviables y vuelve a entrar al corregirla',async()=>{
  const {newRound,finishRound}=await import('../web/arcade.js');
  const {drainClassroom,classroomUseStatus}=await import('../web/classroom.js');
  const {roundReviewHTML}=await import('../web/student-delivery.js');
  const {useOutbox}=await import('../web/use-outbox.js');
  const {createAndroidDeliveryJournal}=await import('../web/android-delivery-journal.js');
  const s=fresh(),classId=s.classroom.classId,profile=s.profile;
  Object.assign(s,{sessions:[],retos:[],rounds:[],usage:[]});
  Object.assign(s.classroom,{capabilities:['rounds-v1','use-v1','paged-reports'],capabilitiesAt:Date.now(),capabilityFilterVersion:3});
  const empty=structuredClone(s);
  const make=id=>({...finishRound(newRound({profile,trail:'suma',level:1,kind:'meta',target:8,version:'0.33.0'})),id});
  const corrected=make('requiere-revision'),unreadable={...corrected,result:null};
  const original=JSON.stringify(unreadable);
  // The earliest record is already outside the visible short history.
  useOutbox(s,true).rounds=[unreadable];
  s.rounds=Array.from({length:5},(_,i)=>make('valida-'+i));
  const use=usageEnd(usageStart({profile,game:'rio',mode:'meta',trail:'suma',level:1,version:'0.33.0',context:techContext()}),{status:'terminada',answered:1,activeMs:1000});
  s.usage=[use];
  const blobs=new Map(),writes=[];
  const bridge={listDeliveries:p=>JSON.stringify([...blobs.values()].filter(e=>e.p===p).map(({k,id})=>({kind:k,id}))),
    readDelivery:(p,k,id)=>blobs.get([p,k,id].join('/'))?.data,
    writeDelivery:(p,k,id,data)=>{const key=[p,k,id].join('/'),old=blobs.get(key);
      if(old && JSON.stringify(JSON.parse(old.data).record)!==JSON.stringify(JSON.parse(data).record))return false;
      writes.push(k+'/'+id);blobs.set(key,{p,k,id,data});return true;},
    removeDelivery:(p,k,id)=>blobs.delete([p,k,id].join('/'))};
  const j=createAndroidDeliveryJournal(bridge);
  assert(j.recover(s));assert.equal(writes.filter(k=>k==='roundReview/'+corrected.id).length,1);
  const afterCrash=structuredClone(empty);
  assert(createAndroidDeliveryJournal(bridge).recover(afterCrash));
  assert.equal(JSON.stringify(afterCrash.rounds.find(r=>r.id===corrected.id)),original);
  assert.equal(studentDeliverySummary(s).rounds,5);
  assert.match(roundReviewHTML(s),/requiere revisión en el dispositivo.*requiere-revision/s);
  const posted=[];
  const receive=async(url,opt)=>{
    const path=new URL(url).pathname;
    if(path==='/tasks')return Response.json({tasks:[]});
    const body=JSON.parse(opt.body),at='2026-12-13T01:03:00.000Z';
    const ids=(body.rounds||body.usage).map(r=>r.id);
    posted.push({path,ids});
    return Response.json({profile,classId,receivedAt:at,accepted:path==='/rounds'?ids:{retos:[],usage:ids}});
  };
  const store=part=>{applyExchange(s,part);assert(j.recordReceipts(s,part));return s;};
  await drainClassroom(s,receive,{store,isolateRejected:true});
  assert.deepEqual(posted.map(p=>p.path),['/rounds','/use','/rounds']);
  assert.deepEqual(posted.flatMap(p=>p.ids).sort(),[...s.rounds.map(r=>r.id),use.id].sort());
  assert.equal(studentDeliverySummary(s).rounds,0);
  assert.match(roundReviewHTML(s),/requiere-revision/);
  assert.equal(JSON.stringify(useOutbox(s).rounds[0]),original);
  assert.equal(classroomUseStatus(s,'rounds',corrected.id).stage,'local_review');
  assert(!s.classroom.roundsRejected?.includes(corrected.id));
  const count=posted.length;
  await drainClassroom(s,receive,{store});await drainClassroom(s,receive,{store,target:{kind:'rounds',id:corrected.id}});
  assert.equal(posted.length,count,'ni envío automático ni botón individual generan solicitudes de rondas ilegibles');
  useOutbox(s).rounds=[corrected];
  assert.equal(studentDeliverySummary(s).rounds,1);assert.equal(roundReviewHTML(s),'');
  await drainClassroom(s,receive,{store});
  assert.deepEqual(posted.at(-1),{path:'/rounds',ids:[corrected.id]});
  assert.equal(classroomUseStatus(s,'rounds',corrected.id).stage,'acknowledged');
  assert.equal(JSON.stringify(JSON.parse(bridge.readDelivery(profile,'roundReview',corrected.id)).record),original);
  const final=structuredClone(empty);
  assert(createAndroidDeliveryJournal(bridge).recover(final));
  assert.deepEqual(final.rounds.find(r=>r.id===corrected.id),corrected);
  assert.deepEqual(classroomUseStatus(final,'rounds',corrected.id),{stage:'acknowledged',receivedAt:'2026-12-13T01:03:00.000Z'});
});
