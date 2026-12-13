import test from 'node:test';
import assert from 'node:assert/strict';
import {createAndroidDeliveryJournal} from '../web/android-delivery-journal.js';
import {newRetoRun, retoFinish} from '../web/reto-run.js';
import {usageStart, usageEnd, techContext} from '../web/usage.js';
import {newAssignedSession, recordAttempt, advanceAssignedSession} from '../web/core.js';
import {newRound, finishRound} from '../web/arcade.js';
import {classroomUseStatus} from '../web/classroom.js';

const state = (profile = 'nina-1', classId = 'grupo-a') => ({
  profile, classroom:{classId, role:'student', enabled:true, endpoint:'http://127.0.0.1:4180', token:'credencial-privada'},
  sessions:[], rounds:[], retos:[], usage:[],
});
function memoryBridge() {
  const files = new Map(), calls = [];
  const key = (profile, kind, id) => [profile,kind,id].join('/');
  return {files, calls,
    writeDelivery(profile,kind,id,text) { calls.push([kind,id]); files.set(key(profile,kind,id), text); return true; },
    listDeliveries(profile) {return JSON.stringify([...files.keys()].map(k => k.split('/')).filter(row => row[0] === profile).map(([,kind,id]) => ({kind,id})));},
    readDelivery(profile,kind,id) {return files.get(key(profile,kind,id)) || null;},
    removeDelivery(profile,kind,id) {return files.delete(key(profile,kind,id));},
  };
}
function records(s) {
  const now = new Date().toISOString();
  const basic = {schema:'sendero.assignment.v2',classId:s.classroom.classId,id:'tarea-a',version:1,title:'Sumas de prueba',
    recipientProfileIds:[s.profile], assignedAt:now};
  const session = newAssignedSession({...basic, trail:'multi', contentId:'multiply-fixed-table', contentVersion:1,
    parameters:{table:2},completionRule:{kind:'answered_items',count:8}}, s.profile);
  for (const item of session.questions) {
    item.activeMs = 1000;
    recordAttempt(item,item.answer);
    advanceAssignedSession(session);
  }
  const {recipientProfileIds, ...assigned} = basic;
  const round = finishRound(newRound({profile:s.profile, trail:'multi', kind:'tiempo', level:1, seed:3,
    content:{source:'assigned',table:2}, assignment:{...assigned, trail:'multi',contentId:'game-round',contentVersion:1,
      parameters:{table:2,mode:'tiempo'},completionRule:{kind:'timed_round',seconds:60}}}));
  const reto = retoFinish(newRetoRun({profile:s.profile, level:1, week:1, config:{}, version:'0.32.2'}), {abandoned:true, elapsedMs:1000});
  const open = usageStart({profile:s.profile, game:'reto', mode:'solo', trail:'bases', level:1,
    version:'0.32.2', ref:reto.id, context:techContext({online:false})});
  const usage = usageEnd(structuredClone(open), {status:'terminada', answered:1, activeMs:1000});
  return {session, round, reto:JSON.parse(JSON.stringify(reto)), open, usage};
}

test('Un nuevo proceso recupera las cuatro evidencias cerradas, sin credenciales, acuses inventados ni duplicación', () => {
  const bridge = memoryBridge(), s = state(), prior = structuredClone(s), {session,round,reto,open,usage} = records(s);
  prior.usage.push(open);
  Object.assign(s,{sessions:[session], rounds:[round], retos:[reto], usage:[usage]});
  const journal = createAndroidDeliveryJournal(bridge);
  assert(journal.saveChanges(prior,s));
  assert.equal(bridge.files.size,4);
  assert(![...bridge.files.values()].some(value => value.includes('credencial-privada')));
  const same = structuredClone(s);
  assert(journal.saveChanges(s,same));
  assert.equal(bridge.calls.length,4);
  const restarted = structuredClone(prior);
  restarted.current = {id:session.id}; restarted.retoLive = {id:reto.id};
  const newProcess = createAndroidDeliveryJournal(bridge);
  assert(newProcess.recover(restarted));
  assert.equal(restarted.current,null); assert.equal(restarted.retoLive,undefined);
  for (const [kind, rec] of [['sessions',session],['rounds',round],['retos',reto],['usage',usage]]) {
    assert.deepEqual(restarted[kind],JSON.parse(JSON.stringify([rec])));
    assert.equal(classroomUseStatus(restarted,kind,rec.id).stage,'pending');
  }
  assert(newProcess.recover(restarted)); assert.equal(restarted.retos.length,1); assert.equal(bridge.files.size,4);
});

test('La revinculación y otro perfil no importan evidencia ajena; un contenido incompatible se conserva por separado', () => {
  const bridge=memoryBridge(), s=state(), {reto}=records(s);
  s.retos.push(reto); assert(createAndroidDeliveryJournal(bridge).saveChanges(state(),s));
  for (const other of [state('nina-1','grupo-b'), state('nino-2'), {...state(),classroom:undefined}]) {
    assert(createAndroidDeliveryJournal(bridge).recover(other)); assert.equal(other.retos.length,0);
  }
  const conflicting=state(); conflicting.retos.push({...reto,version:'otra'});
  assert.equal(createAndroidDeliveryJournal(bridge).recover(conflicting),false);
  assert.equal(conflicting.retos[0].version,'otra'); assert.equal(bridge.files.size,1);
});

test('El acuse nativo conserva la fecha del servidor y sólo se limpia cuando también consta la copia local', () => {
  const bridge=memoryBridge(), s=state(), {reto}=records(s), at='2026-12-12T20:00:00.000Z';
  s.retos.push(reto); const writer=createAndroidDeliveryJournal(bridge);
  assert(writer.saveChanges(state(),s));
  Object.assign(s.classroom,{useReceived:{retos:[reto.id],usage:[]},evidenceReceiptTimes:{retos:{[reto.id]:at}}});
  assert(writer.recordReceipts(s,{useReceived:{retos:[reto.id],usage:[]}}));
  const afterCrash=state(), restorer=createAndroidDeliveryJournal(bridge);
  assert(restorer.recover(afterCrash)); assert.equal(bridge.files.size,1);
  assert.deepEqual(classroomUseStatus(afterCrash,'retos',reto.id),{stage:'acknowledged',receivedAt:at});
  assert(createAndroidDeliveryJournal(bridge).recover(structuredClone(afterCrash)));
  assert.equal(bridge.files.size,0);
});

test('El fallo del guardado se comunica sin sustituir los datos en memoria ni hacer escrituras por tecla', () => {
  const s=state(), {reto}=records(s), bridge=memoryBridge(); let attempts=0;
  bridge.writeDelivery=()=>{attempts++;return false;};
  const journal=createAndroidDeliveryJournal(bridge);
  s.retos.push(reto);
  assert.equal(journal.saveChanges(state(),s),false);
  assert.equal(journal.saveChanges(structuredClone(s),s),false);
  assert.equal(attempts,1); assert.equal(s.retos[0].id,reto.id);
  assert.equal(createAndroidDeliveryJournal(null),null);
});

test('Las 120 rondas libres sin red conservan su detalle antes y después de reiniciar', async () => {
  const {trimUseHistory,useEvidence}=await import('../web/use-outbox.js');
  const {studentDeliverySummary}=await import('../web/student-delivery.js');
  const s=state(), bridge=memoryBridge(), journal=createAndroidDeliveryJournal(bridge);
  for (let i=0;i<120;i++) {
    const previous={...s,rounds:s.rounds};
    const round=finishRound(newRound({profile:s.profile,trail:'suma',level:1,kind:'meta',target:8,version:'0.33.0'}));
    s.rounds=trimUseHistory([...s.rounds,round],40,s,'rounds');
    assert(journal.saveChanges(previous,s));
  }
  assert.equal(s.rounds.length,40);
  assert.equal(useEvidence(s,'rounds').length,120);
  assert.equal(studentDeliverySummary(s).rounds,120);
  assert.equal(bridge.files.size,120);
  const restarted=state();
  assert(createAndroidDeliveryJournal(bridge).recover(restarted));
  assert.equal(studentDeliverySummary(restarted).rounds,120);
});

test('Taller conserva el producto sin campo profile y la práctica en la primera escritura, con acuse real independiente',async()=>{
  const {newWorkshop,currentMission,solvedModel,applyWorkshopAction}=await import('../web/workshop.js');
  const {projectClock}=await import('../web/practice-dose.js');
  const {exchangeClassroom,applyExchange}=await import('../web/classroom.js');
  const s=state(),before=structuredClone(s),bridge=memoryBridge(),journal=createAndroidDeliveryJournal(bridge);
  const clock=projectClock('0.33.0');
  s.workshop=newWorkshop(1,37);
  clock(s,'taller',true,10);
  for(let i=0;i<8;i++){
    const m=currentMission(s.workshop);
    s.workshop.records[s.workshop.index].model=solvedModel(m);
    for(const action of [{type:'check'},{type:'reason',value:m.reason},{type:'next'}])assert(applyWorkshopAction(s.workshop,action));
  }
  s.workshopHistory=[structuredClone(s.workshop)];
  clock(s,'taller',true,2010);
  assert(journal.saveChanges(before,s));
  const [key,value]=bridge.files.entries().next().value;
  const first=JSON.parse(value);
  assert.equal(key,s.profile+'/projects/'+s.workshop.id);
  assert.equal(first.record.profile,undefined);
  assert.deepEqual(first.pairedUsage,s.usage[0]);
  const powerLoss=memoryBridge();powerLoss.files.set(key,value);
  const reopened=state();
  assert(createAndroidDeliveryJournal(powerLoss).recover(reopened));
  assert.deepEqual(reopened.workshopHistory,s.workshopHistory);
  assert.deepEqual(reopened.usage,s.usage);
  const other=state('otro');
  assert(createAndroidDeliveryJournal(powerLoss).recover(other)); assert.equal(other.workshopHistory,undefined);
  const journal2=createAndroidDeliveryJournal(powerLoss);s.classroom.includeProjects=true;
  const at='2026-12-12T22:03:04.000Z',ids=[];
  const fake=async(url,options)=>{
    const path=new URL(url).pathname;
    if(path==='/capabilities')return Response.json({features:['projects']});
    if(path==='/tasks')return Response.json({tasks:[]});
    assert.equal(path,'/projects');const projects=JSON.parse(options.body).projects;
    ids.push(...projects.map(p=>p.id));
    return Response.json({profile:s.profile,classId:s.classroom.classId,accepted:ids,receivedAt:at});
  };
  applyExchange(s,await exchangeClassroom(s,fake,{onBatch:async part=>{applyExchange(s,part);assert(journal2.recordReceipts(s,part));}}));
  assert.deepEqual(ids,[s.workshop.id]);
  const after=state();assert(createAndroidDeliveryJournal(powerLoss).recover(after));
  assert.deepEqual(classroomUseStatus(after,'projects',s.workshop.id),{stage:'acknowledged',receivedAt:at});
  assert.equal(classroomUseStatus(after,'usage',s.usage[0].id).stage,'pending');
  assert.equal(after.classroom.includeProjects,undefined);
});

test('Juntos guarda juntos producto y uso de cada plaza aun si Chromium pierde su última escritura',async()=>{
  const {togetherProfiles}=await import('../web/together-profiles.js');
  const {createProfile,profileKey}=await import('../web/profiles.js');
  const {createLocalMatch}=await import('../web/together-local.js');
  const {playerAction,startMatch,tickMatch}=await import('../web/room.js');
  const kv=()=>{const map=new Map();return {getItem:key=>map.get(key)||null,setItem:(key,v)=>map.set(key,v),removeItem:key=>map.delete(key)};};
  const store=kv(),tab=kv(),bridge=memoryBridge();
  const savedBridge=globalThis.SenderoAndroid;
  globalThis.SenderoAndroid=bridge;
  try{
    const controller=togetherProfiles(store,tab,()=>{}),participants=['primero','cuarto'];
    for(const [i,profile] of participants.entries()){
      const s=state(profile);s.teacher=[];s.classroom.enabled=false;
      await createProfile(store,profile,'clave-sintetica','student',s);
      await controller.selectProfile(i,profile,'clave-sintetica');
    }
    const m=createLocalMatch({trail:'multi',level:1,mode:'race',circuit:'islas',seed:13},2);
    for(const p of m.players)playerAction(m,p.id,{type:'ready'},0);
    assert(startMatch(m,0));tickMatch(m,2100);
    controller.capture(m,'local','local-0');
    for(let i=0;i<8;i++)for(const p of m.players)playerAction(m,p.id,{type:'answer',index:i,value:p.questions[i].answer},3000+i*1000);
    assert.equal(m.status,'finished');
    controller.capture(m,'local','local-0');
    controller.capture(m,'local','local-0');
    for(const [seat,profile] of participants.entries()){
      const actual=JSON.parse(store.getItem(profileKey(profile))),id=m.id+'-'+seat;
      assert.deepEqual(actual.multiplayerHistory.map(p=>p.id),[id]);
      const key=profile+'/multiplayer/'+id,entry=bridge.files.get(key);
      assert(entry,controller.status());
      const first=JSON.parse(entry);assert.equal(first.pairedUsage.ref,id);
      const crash=memoryBridge();crash.files.set(key,entry);
      const s=state(profile);assert(createAndroidDeliveryJournal(crash).recover(s));
      assert.deepEqual(s.multiplayerHistory,actual.multiplayerHistory);
      assert.deepEqual(s.usage,actual.usage);
      assert.equal(s.classroom.includeMultiplayer,undefined);
      const {exchangeClassroom,applyExchange}=await import('../web/classroom.js');
      const at='2026-12-12T23:01:02.000Z';
      s.classroom.includeMultiplayer=true;
      const sent=[];
      const receiver=async(url,opt)=>{
        const path=new URL(url).pathname;
        if(path==='/tasks')return Response.json({tasks:[]});
        if(path==='/capabilities')return Response.json({features:['multiplayer']});
        assert.equal(path,'/multiplayer');
        sent.push(...JSON.parse(opt.body).multiplayer.map(row=>row.id));
        return Response.json({profile,classId:s.classroom.classId,accepted:sent,receivedAt:at});
      };
      const part=await exchangeClassroom(s,receiver);
      applyExchange(s,part);assert(createAndroidDeliveryJournal(crash).recordReceipts(s,part));
      const after=state(profile);assert(createAndroidDeliveryJournal(crash).recover(after));
      assert.deepEqual(sent,[id]);
      assert.deepEqual(classroomUseStatus(after,'multiplayer',id),{stage:'acknowledged',receivedAt:at});
    }
  }finally{if(savedBridge===undefined)delete globalThis.SenderoAndroid;else globalThis.SenderoAndroid=savedBridge;}
});

test('Misión recupera su producto al compartirlo y conserva sólo el uso cuando se desactiva compartir',async()=>{
  const M=await import('../web/mission-packets.js');
  const {projectClock}=await import('../web/practice-dose.js');
  for(const optedIn of [false,true]){
    const s=state(),first=structuredClone(s),bridge=memoryBridge(),j=createAndroidDeliveryJournal(bridge);
    s.classroom.includeProjects=optedIn;
    s.mission=M.newMission(1,7843);
    const clock=projectClock('0.33.0');clock(s,'mision',true,1);
    for(const round of M.missionRounds(s.mission.level,s.mission.seed)){
      const f=M.facts(round),actions=[{type:'open'},...Array(f.model.full).fill({type:'fill'}),
        ...(f.model.partial?[{type:'partial'}]:[]),{type:'answer',value:f.answer},{type:'next'}];
      for(const a of actions)assert(M.applyMissionAction(s.mission,a));
    }
    clock(s,'mision',true,2200);assert(s.mission.completedAt);assert(j.saveChanges(first,s));
    const restored=state();assert(createAndroidDeliveryJournal(bridge).recover(restored));
    assert.deepEqual(restored.usage,s.usage);assert.equal(Boolean(restored.missionHistory),optedIn);
    if(optedIn)assert.deepEqual(restored.missionHistory,[s.usage[0].mission]);
  }
});

test('abrir una base anterior respalda sólo los pendientes válidos ausentes del diario de ese perfil y aula',async()=>{
  const {newWorkshop,currentMission,solvedModel,applyWorkshopAction}=await import('../web/workshop.js');
  const s=state(),bridge=memoryBridge(),{session,round,reto,usage}=records(s);
  const freeRound=finishRound(newRound({profile:s.profile,trail:'suma',level:1,kind:'meta',target:8,version:'0.33.0'}));
  freeRound.paceMs=2820.1;
  const project=newWorkshop(1,23);
  for(let i=0;i<8;i++){
    const m=currentMission(project);project.records[project.index].model=solvedModel(m);
    for(const a of [{type:'check'},{type:'reason',value:m.reason},{type:'next'}])applyWorkshopAction(project,a);
  }
  const joint={profile:s.profile,id:'partida-0',project,version:'0.33.0',mode:'coop',transport:'local',participants:2,
    finishedMs:4500,startedAt:project.startedAt,completedAt:project.completedAt,trail:'razonar',level:1,
    enrollment:{school:'',grade:'',group:'',listNumber:null}};
  Object.assign(s.classroom,{includeProjects:true,includeMultiplayer:true,roundsRejected:['rechazada'],
    cardAccess:{current:true,periods:[{start:'2020-01-01T00:00:00Z',end:null}]}});
  s.workshopHistory=[project,{...project,id:'recibido'}];s.classroom.projectReceived=['recibido'];
  s.multiplayerHistory=[joint,{...joint,id:'ajeno-1',profile:'otro'}];
  s.sessions=[session,{...session,id:'otro-grupo',assignment:{...session.assignment,classId:'otro'}}];
  s.rounds=[round,freeRound,{...round,id:'rechazada'},{...round,id:'fuera',startedAt:'2019-01-01T12:00:00Z'}];
  const legacy={...reto};delete legacy.profile;delete legacy.purpose;s.retos=[legacy];
  const seeded=state();seeded.rounds=[round];assert(createAndroidDeliveryJournal(bridge).saveChanges(state(),seeded));
  const initial=bridge.calls.length,rehydrate=createAndroidDeliveryJournal(bridge);
  assert(rehydrate.recover(s));
  const keys=bridge.calls.slice(initial).map(([kind,id])=>kind+'/'+id).sort();
  assert.deepEqual(keys,['sessions/'+session.id,'rounds/'+freeRound.id,'retos/'+reto.id,'projects/'+project.id,'multiplayer/'+joint.id].sort());
  assert.equal(legacy.profile,undefined,'la copia local antigua conserva sus campos originales');
  const size=bridge.calls.length;
  assert(rehydrate.recover(state('otro')));assert(rehydrate.recover(s));
  assert(createAndroidDeliveryJournal(bridge).recover(JSON.parse(JSON.stringify(s))));
  assert.equal(bridge.calls.length,size,'sumar cambios de perfil y aperturas previas no reescribe los registros ya conservados');
  const freshState=state(),copyBridge=memoryBridge();
  Object.assign(freshState,{workshopHistory:[project],multiplayerHistory:[joint]});
  assert(createAndroidDeliveryJournal(copyBridge).recover(freshState));
  assert.equal(copyBridge.files.size,0,'la recuperación antigua también respeta los permisos desactivados');
});

test('Un original antiguo de Río se reclasifica después de salir de las 40 visibles y llega con ID, datos y sello íntegros',async()=>{
  const {answerRound,advance,continueRound,currentQuestion}=await import('../web/arcade.js');
  const {useEvidence,useOutbox}=await import('../web/use-outbox.js');
  const {pendingStudentRecords,exchangeClassroom,applyExchange}=await import('../web/classroom.js');
  const bridge=memoryBridge(), s=state();
  Object.assign(s.classroom,{capabilities:['rounds-v1','use-v1'],capabilitiesAt:Date.now(),capabilityFilterVersion:3,includeRounds:true});
  const old=newRound({profile:s.profile,trail:'multi',level:1,kind:'meta',target:4,seed:314});
  old.startedAt='2026-12-01T10:00:00.000Z';
  for(let i=0;i<old.target;i++){
    advance(old,i===0?200.25:200);
    answerRound(old,currentQuestion(old).answer);
    if(i+1<old.target)continueRound(old);
  }
  finishRound(old,'2026-12-01T10:01:00.000Z');
  old.elapsedMs=Math.round(old.elapsedMs); // Exact stored r7 representation.
  assert.equal(old.finishMs-old.elapsedMs,0.25);
  const bad={...old,id:'corrupta',result:null};
  const reject={...old,id:'rechazo-remoto'};
  const raw=(kind,record)=>bridge.writeDelivery(s.profile,kind,record.id,JSON.stringify({profile:s.profile,classId:s.classroom.classId,endpoint:s.classroom.endpoint,record}));
  for(const r of [old,bad,reject])raw('roundReview',r);
  const recent=Array.from({length:40},(_,i)=>({...old,id:'nueva-'+i,startedAt:'2026-12-02T10:00:00.000Z',completedAt:'2026-12-02T10:01:00.000Z'}));
  s.rounds=structuredClone(recent);
  s.classroom.roundsReceived=recent.map(r=>r.id);
  s.classroom.roundsRejected=[reject.id];s.classroom.evidenceReceiptVersion=1;
  const initial=structuredClone(s), nativeWrite=bridge.writeDelivery;
  bridge.writeDelivery=(p,k,id,body)=>k==='rounds'&&id===old.id?false:nativeWrite(p,k,id,body);
  assert.equal(createAndroidDeliveryJournal(bridge).recover(s),false);
  assert.deepEqual(JSON.parse(bridge.readDelivery(s.profile,'roundReview',old.id)).record,old);
  bridge.writeDelivery=nativeWrite;
  const restored=structuredClone(initial), journal=createAndroidDeliveryJournal(bridge);
  assert(journal.recover(restored));
  assert.equal(restored.rounds.length,40);assert.deepEqual(restored.rounds.map(r=>r.id),recent.map(r=>r.id));
  assert.deepEqual(useOutbox(restored).rounds.find(r=>r.id===old.id),old);
  assert.equal(bridge.readDelivery(s.profile,'roundReview',old.id),null);
  assert.deepEqual(JSON.parse(bridge.readDelivery(s.profile,'rounds',old.id)).record,old);
  assert.deepEqual(pendingStudentRecords(restored,'rounds').map(r=>r.id),[old.id]);
  assert.deepEqual(pendingStudentRecords(restored,'rounds',{reviewOnly:true}).map(r=>r.id),[bad.id]);
  assert.equal(classroomUseStatus(restored,'rounds',reject.id).stage,'rejected');
  for(const r of [bad,reject])assert.deepEqual(JSON.parse(bridge.readDelivery(s.profile,'roundReview',r.id)).record,r);
  const at='2026-12-13T02:00:00.000Z', sent=[];
  const fetcher=async(url,opt)=>{
    if(new URL(url).pathname==='/tasks')return Response.json({tasks:[]});
    assert.equal(new URL(url).pathname,'/rounds');
    const batch=JSON.parse(opt.body).rounds;sent.push(...batch);
    return Response.json({profile:s.profile,classId:s.classroom.classId,accepted:batch.map(r=>r.id),receivedAt:at});
  };
  const result=await exchangeClassroom(restored,fetcher);
  applyExchange(restored,result);assert(journal.recordReceipts(restored,result));
  assert.deepEqual(sent,[old]);
  assert(!useEvidence(restored,'rounds').some(r=>r.id===old.id));
  assert.equal(restored.classroom.evidenceReceiptTimes.rounds[old.id],at);
  assert.deepEqual(classroomUseStatus(restored,'rounds',old.id),{stage:'acknowledged',receivedAt:at});
  const saved=JSON.parse(bridge.readDelivery(s.profile,'rounds',old.id));
  assert.deepEqual(saved.record,old);assert.equal(saved.receivedAt,at);
  assert(createAndroidDeliveryJournal(bridge).recover(restored));
  assert.equal(restored.rounds.length,40);
  assert.equal(pendingStudentRecords(restored,'rounds').length,0);
});

test('El acuse nativo pertenece a la persona y al periodo de la tarjeta, incluso al regresar a un equipo anterior',async()=>{
  const {applyExchange,classroomUseStatus,pendingStudentRecords}=await import('../web/classroom.js');
  const bridge=memoryBridge(),s=state(),profile=s.profile;
  const when=n=>'2026-12-'+String(n).padStart(2,'0')+'T09:00:00.000Z';
  const early={start:when(1),end:when(3)},later={start:when(6),end:null},middle={start:when(3),end:when(6)};
  function owner(person,periods){const child=state();child.personalCard={person};child.classroom.cardAccess={current:true,periods};return child;}
  const make=(id,day)=>({...finishRound(newRound({profile,trail:'suma',level:1,kind:'meta',seed:4})),id,startedAt:when(day),completedAt:when(day)});
  const first=make('ronda-de-a',2),legacy={...first,id:'antigua-sin-marca'},second=make('ronda-de-b',4),gap=make('entre-tarjetas',5);
  const result=(record,at)=>({roundsReceived:[record.id],receivedRounds:[record],evidenceReceiptVersion:1,evidenceIsolation:{},evidenceReceiptTimes:{rounds:{[record.id]:at}}});
  const a=owner('persona-a',[early]);a.rounds=[first];
  const ja=createAndroidDeliveryJournal(bridge);assert(ja.recover(a));
  const newer=result(first,when(10)),older=result(first,when(9));
  applyExchange(a,newer);assert(ja.recordReceipts(a,newer));
  applyExchange(a,older);assert(ja.recordReceipts(a,older));
  let native=JSON.parse(bridge.readDelivery(profile,'rounds',first.id));
  assert.deepEqual(native.cardBinding,{person:'persona-a',start:early.start});
  assert.equal(native.receivedAt,when(10));assert.equal(native.receivedAtMs,Date.parse(when(10)));
  assert.equal(a.classroom.evidenceReceiptTimes.rounds[first.id],when(10));
  const oldFile=(record,at)=>bridge.writeDelivery(profile,'rounds',record.id,JSON.stringify({profile,classId:s.classroom.classId,endpoint:s.classroom.endpoint,record,receivedAt:at}));
  oldFile(legacy,when(8));
  const b=owner('persona-b',[middle]);b.rounds=[second];b.classroom.lastReceipt=when(10); // previous APK leaked A's last stamp
  assert(createAndroidDeliveryJournal(bridge).recover(b));
  assert.equal(b.classroom.lastReceipt,null);assert.deepEqual(b.rounds.map(r=>r.id),[second.id]);
  assert.equal(classroomUseStatus(b,'rounds',first.id).stage,'outside_card');
  assert.deepEqual(pendingStudentRecords(b,'rounds').map(r=>r.id),[second.id]);
  const jb=createAndroidDeliveryJournal(bridge);assert(jb.recover(b));
  const rb=result(second,when(11));applyExchange(b,rb);assert(jb.recordReceipts(b,rb));
  // A valid stamped envelope carrying another person must still be ignored even if a
  // stale link claims overlapping intervals. Preserve the corresponding native file.
  const overlap=owner('persona-b',[early,middle]);assert(createAndroidDeliveryJournal(bridge).recover(overlap));
  assert(!overlap.rounds.some(r=>r.id===first.id));assert.equal(overlap.classroom.lastReceipt,when(11));
  oldFile(gap,when(12));
  const returned=owner('persona-a',[early,later]);returned.classroom.lastReceipt=when(11);
  assert(createAndroidDeliveryJournal(bridge).recover(returned));
  assert.deepEqual(returned.rounds.map(r=>r.id).sort(),[first.id,legacy.id].sort());
  assert.equal(returned.classroom.lastReceipt,when(10));
  assert.deepEqual(classroomUseStatus(returned,'rounds',first.id),{stage:'acknowledged',receivedAt:when(10)});
  assert.equal(pendingStudentRecords(returned,'rounds').length,0);
  assert(bridge.readDelivery(profile,'rounds',second.id));assert(bridge.readDelivery(profile,'rounds',gap.id));
  // The record itself is proof for receipt persistence after it has left both visible history and queue.
  returned.rounds=[];returned.classroom.roundsReceived=[first.id];
  returned.classroom.evidenceReceiptTimes={rounds:{[first.id]:when(10)}};
  // The latest genuine acknowledgement is only in the per-class ledger at this point.
  native.receivedAt=when(7);native.receivedAtMs=Date.parse(native.receivedAt);
  bridge.writeDelivery(profile,'rounds',first.id,JSON.stringify(native));
  assert(createAndroidDeliveryJournal(bridge).recordReceipts(returned,older));
  native=JSON.parse(bridge.readDelivery(profile,'rounds',first.id));
  assert.equal(native.receivedAt,when(10));assert.equal(native.cardBinding.start,early.start);
});
