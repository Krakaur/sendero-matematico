import {exchangeClassroom,applyExchange,readCardInvitation,classroomUseStatus} from '../web/classroom.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {convertV4MiniflareOptions,Miniflare} from 'miniflare';
import {newSession,recordAttempt,SCHEMA} from '../web/core.js';
import {newWorkshop,currentMission,solvedModel,applyWorkshopAction} from '../web/workshop.js';
import {newRound,advance,answerRound,continueRound,finishRound,currentQuestion} from '../web/arcade.js';
import {newMission,applyMissionAction,currentRound,facts,ROUND_COUNT} from '../web/mission-packets.js';
import {newRetoRun,retoFinish} from '../web/reto-run.js';
import {normalizeEnrollment} from '../web/enrollment.js';
import {MULTIPLAYER_SCHEMA} from '../web/multiplayer-records.js';
import {LIVE_RECORD} from '../web/cloud-room-contract.js';
import {researchEvidence} from '../server/research-evidence.mjs';
import {usageStart,usageEnd,techContext,USE_REPORT_SCHEMA} from '../web/usage.js';

test('dos hermanos, tarjeta de reemplazo, entrega tardía y retirada del estudio',async()=>{
  const bundle=await build({entryPoints:['cloudflare/worker.mjs'],bundle:true,format:'esm',platform:'browser',target:'es2022',write:false});
  const runtime=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',modules:true,script:bundle.outputFiles[0].text,compatibilityDate:'2026-10-14',d1Databases:['DB'],bindings:{SERVICE_ENABLED:'true'}}));
  const call=async(path,body=null,key=null)=>{
    const res=await runtime.dispatchFetch('https://laboratorio.test'+path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(key?{Authorization:'Bearer '+key}:{})},...(body?{body:JSON.stringify(body)}:{})});
    return {status:res.status,...await res.json()};
  };
  try {
    const db=await runtime.getD1Database('DB');
    for(const name of ['0001_classroom','0002_school_multiplayer','0005_rounds_join_codes','0006_open_groups','0008_seat_links','0009_use_records','0010_reto_options','0011_personal_cards','0013_personal_periods']){
      const sql=await readFile(new URL('../cloudflare/migrations/'+name+'.sql',import.meta.url),'utf8');
      for(const stmt of sql.match(/CREATE TRIGGER[\s\S]*?END;|(?:CREATE (?:UNIQUE )?(?:TABLE|INDEX|VIEW)|ALTER TABLE)[\s\S]*?;/g))await db.prepare(stmt).run();
    }
    const group=await call('/groups',{name:'Sintético',students:{count:2}});
    assert.equal(group.status,200);
    const teacher=group.teacher.token, roster=async()=>(await call('/students',null,teacher)).students;
    const [a,b]=await roster();
    const card=seat=>call('/students/card',{id:seat.id},teacher);
    const one=await card(a),two=await card(b);
    assert.notEqual(one.drawing,two.drawing);
    assert.equal((await call('/groups/'+group.joinId+'/claim',{seat:a.id,profile:'impostor-local'})).status,409);
    const study=await call('/research/study',{study:'Sintetico',lists:[1,2],attest:true},teacher);
    assert.ok(study.key && study.revision);
    const empty=await call('/research/data',null,study.key);
    assert.deepEqual(empty.rows,[]);
    assert.deepEqual(empty.periods.map(p=>p.person).sort(),[one.person,two.person].sort());
    assert.ok(empty.periods.every(p=>Object.keys(p).length===2 && /^\d{4}-\d{2}-\d{2}$/.test(p.from)));
    assert.match(empty.asOf,/^\d{4}-\d{2}-\d{2}$/);
    const enroll=(c,profile)=>call('/join',{code:c.code,profile});
    const p1='perfil-primero-a',p4='perfil-cuarto-a',p2='perfil-primero-b';
    const first=await enroll(one,p1),fourth=await enroll(two,p4);
    assert.equal(first.status,200);assert.equal(fourth.status,200);
    assert.equal((await enroll(one,'otro-perfil')).status,404);
    const rows = await roster();assert.equal(rows.length,2);assert.equal(rows.find(x=>x.id===a.id).profile,p1);
    const fixtureIds=new Map(), fixtureId=x=>fixtureIds.get(x.record.id)||x.record.id;
    const create=(profile,id,now=new Date().toISOString())=>{
      const base=usageStart({profile,game:'camino',trail:'suma',mode:'exploracion',level:1,ref:id,version:'0.33.0',context:techContext({online:false}),now});
      fixtureIds.set(base.id,id);return usageEnd(base,{status:'terminada',answered:6,activeMs:4000,now});
    };
    const send=(inv,record)=>call('/use',{schema:USE_REPORT_SCHEMA,profile:record.profile,retos:[],usage:[record]},inv.token);
    const older=create(p1,'actividad-anterior'),brother=create(p4,'actividad-hermano');
    const excluded=create(p1,'antes-del-consentimiento','2025-01-01T00:00:00.000Z');
    assert.equal((await send(fourth,brother)).status,200);
    const replacement=await card(a);
    assert.equal(replacement.person,one.person);assert.equal(replacement.drawing,one.drawing);
    assert.equal((await enroll(replacement,p4)).status,409);
    const moved=await enroll(replacement,p2);assert.equal(moved.status,200);
    assert.equal((await send(first,excluded)).status,422);
    for(const [inv,record] of [[first,older],[moved,create(p2,'actividad-nueva')]])assert.equal((await send(inv,record)).status,200);
    const mapped=(await roster()).find(s=>s.id===a.id);
    assert.equal(mapped.profile,p2);assert.equal(mapped.previous[0].profile,p1);assert.ok(mapped.previous[0].releasedAt);
    const read=()=>call('/research/data',null,study.key);
    const received=await read();
    assert.deepEqual(received.rows.filter(r=>r.person===one.person).map(fixtureId).sort(),['actividad-anterior','actividad-nueva']);
    assert.deepEqual(received.rows.filter(r=>r.person===two.person).map(fixtureId),['actividad-hermano']);
    assert.ok(!JSON.stringify(received).includes(p1));
    assert.equal((await call('/students',null,study.key)).status,401);
    const withdrawn=await call('/research/study',{study:'Sintetico',lists:[1],attest:true,revision:study.revision},teacher);
    assert.equal(withdrawn.status,200);
    const afterWithdrawal=await read();
    assert.equal(afterWithdrawal.rows.some(r=>r.person===two.person),false);
    assert.deepEqual(afterWithdrawal.periods.map(p=>p.person),[one.person]);
    assert.equal((await call('/research/data?revision='+study.revision,null,study.key)).status,409);
    assert.equal((await call('/research/study',{study:'Sintetico',lists:[1,2],attest:true,revision:study.revision},teacher)).status,409);
    assert.equal((await call('/students/release',{id:a.id,reason:'other_child'},teacher)).status,200);
    assert.deepEqual((await read()).rows.map(fixtureId),['actividad-anterior']);
    assert.equal((await send(moved,create(p2,'despues-de-retiro'))).status,401);
    const current=await call('/research/study',null,teacher);
    await call('/research/study',{study:'Sintetico',lists:[1,2],attest:true,revision:current.revision},teacher);
    const rightCard=await card(b);
    assert.equal((await call('/join',{code:rightCard.code,profile:p2,classId:'otra-aula'})).status,403);
    const corrected=await call('/join',{code:rightCard.code,profile:p2,classId:group.classId});
    assert.equal(corrected.status,200);assert.equal(corrected.person,two.person);
    await send(corrected,create(p2,'posterior-a-correccion'));
    const revised=await read();
    assert.deepEqual(revised.rows.filter(x=>x.person===two.person).map(fixtureId),['posterior-a-correccion']);
    assert.deepEqual(revised.rows.filter(x=>x.person===one.person).map(fixtureId),['actividad-anterior']);
    await verifyReturn({call,teacher,group,b,first,fourth,corrected,profile:p4,ownProfile:p2,create,send,study,db,fixtureId});
    await verifySources({call,student:corrected,profile:p2,study,teacher,person:two.person,create,db,room:group.classId});
    const legacy=await call('/groups',{name:'Legacy',students:{count:2}}),legTeacher=legacy.teacher.token,legProfile='original-legacy';
    const [wrongSeat,rightSeat]=(await call('/students',null,legTeacher)).students;
    const leg=await call('/groups/'+legacy.joinId+'/claim',{seat:wrongSeat.id,profile:legProfile});
    assert.equal(leg.status,200);
    await call('/students/card',{id:wrongSeat.id},legTeacher);
    assert.equal((await call('/students/release',{id:wrongSeat.id,reason:'other_child'},legTeacher)).status,200);
    assert.equal((await call('/capabilities',null,leg.token)).status,401);
    const cardRight=await call('/students/card',{id:rightSeat.id},legTeacher);
    const rebound=await enroll(cardRight,legProfile);assert.equal(rebound.status,200);
    assert.equal((await call('/capabilities',null,leg.token)).status,401);
    assert.equal((await call('/capabilities',null,rebound.token)).status,200);
  }finally {await runtime.dispose();}
});

async function verifySources({call,student,profile,study,teacher,person,create,db,room}) {
  const session=newSession('suma',1,profile);
  for(const q of session.questions){q.activeMs=450;recordAttempt(q,q.answer);q.done=true;}
  session.completedAt=new Date().toISOString();session.index=7;
  assert.equal((await call('/reports',{schema:SCHEMA,profile,sessions:[session]},student.token)).status,200);
  const workshop=newWorkshop(2,1234);
  for(let i=0;i<8;i++){
    const r=workshop.records[i],m=currentMission(workshop);
    r.model=solvedModel(m);applyWorkshopAction(workshop,{type:'check'});
    applyWorkshopAction(workshop,{type:'reason',value:m.reason});
    if(r.phase==='verify'){r.model=solvedModel(currentMission(workshop));applyWorkshopAction(workshop,{type:'check'});}
    r.explanation='TEXTO PRIVADO';applyWorkshopAction(workshop,{type:'next'});
  }
  assert.equal((await call('/projects',{profile,projects:[workshop]},student.token)).status,200);
  const round=newRound({trail:'suma',level:1,kind:'tiempo',profile,seed:3});
  for(let i=0;i<5;i++){advance(round,200);advance(round,200);answerRound(round,currentQuestion(round).answer);continueRound(round);}
  finishRound(round);
  assert.equal((await call('/rounds',{schema:'sendero.round-report.v1',profile,rounds:[round]},student.token)).status,200);
  const multi={...session,id:'TEXTO-PRIVADO',enrollment:normalizeEnrollment({school:'TEXTO PRIVADO'}),mode:'race',transport:'local',participants:2,finishedMs:3000};
  assert.equal((await call('/multiplayer',{schema:MULTIPLAYER_SCHEMA,profile,multiplayer:[multi]},student.token)).status,200);
  const mission=newMission(1,45);
  for(let i=0;i<ROUND_COUNT;i++){
    applyMissionAction(mission,{type:'answer',value:facts(currentRound(mission)).answer});
    while(mission.records[i].phase==='show')applyMissionAction(mission,{type:'check'});
    applyMissionAction(mission,{type:'next'});
  }
  const u=usageStart({profile,game:'mision',trail:'razonar',mode:'paquetes',level:1,version:'0.33.0',ref:mission.id,context:techContext({}),now:mission.startedAt});
  usageEnd(u,{status:'terminada',answered:4,attempts:4,correct:4,activeMs:2500,now:mission.completedAt});u.mission=mission;
  const reto=retoFinish(newRetoRun({level:1,week:1,config:{},version:'0.33.0',profile}),{elapsedMs:0,abandoned:true});
  const send=(usage,retos=[])=>call('/use',{schema:USE_REPORT_SCHEMA,profile,usage,retos},student.token);
  assert.equal((await send([u],[reto])).status,200);
  for(let n=0;n<2;n++)assert.equal((await send(Array.from({length:11},(_,i)=>create(profile,'pagina-'+(n*11+i))))).status,200);
  let next={source:'use',after:0},all=[],first,packetCount=0;
  do{
    const page=await call('/research/data?'+new URLSearchParams(next),null,study.key);
    assert.equal(page.status,200);assert.ok(page.rows.length<=20);
    if(!first)first=page;
    all.push(...page.rows.filter(x=>x.person===person));next=page.next;packetCount++;
  }while(next);
  assert.ok(packetCount>=6);assert.equal(first.next.source,'use');assert.ok(first.next.after>0);
  const result=kind=>all.find(x=>x.kind===kind)?.record;
  assert.deepEqual([...new Set(all.map(x=>x.kind))].sort(),['multijugador','proyecto','reto','ronda','sesion','uso']);
  assert.equal(new Set(all.map(x=>x.id||x.record.id)).size,all.length);
  assert.equal(result('proyecto').workshop.completed,8);assert.equal(result('sesion').responses.length,8);
  assert.equal(result('ronda').result.solved,5);assert.equal(result('multijugador').finishedMs,3000);assert.equal(result('multijugador').responses.length,8);
  assert.equal(result('reto').responses.length,1);
  const dose=all.find(x=>x.record.game==='mision').record;
  assert.equal(dose.mission.done,4);assert.equal(dose.mission.numericAttempts,4);assert.equal(dose.activeMs,2500);
  assert.ok(!JSON.stringify(all).includes(profile));assert.ok(!/TEXTO[ -]PRIVADO/.test(JSON.stringify(all)));
  // The upload API already covered the five underlying D1 tables. Nido de aula writes only from the trusted
  // room actor; this additional projection fixture checks the exported fields without imitating its socket.
  const live=researchEvidence({seq:99,profile,person,record_id:'live-room-identificador-s1-v1',
    body:JSON.stringify({schema:LIVE_RECORD,profile,roomId:'room-identificador',alias:'TEXTO PRIVADO',mode:'race',trail:'suma',
      startedAt:session.startedAt,completedAt:session.completedAt,activeElapsedMs:6300,finishedMs:6000,metrics:{responded:2,errors:1},
      questions:[{events:[{type:'hint'},{type:'answer'},{type:'answer'}]}]})},'multiplayer');
  assert.equal(live.record.id,'multiplayer-99');assert.equal(live.record.answerAttempts,2);assert.equal(live.record.metrics.responded,2);
  assert.ok(!JSON.stringify(live).includes('room-identificador'));assert.ok(!JSON.stringify(live).includes('TEXTO PRIVADO'));
  const cfg=await call('/research/study',null,teacher);
  assert.equal((await call('/research/study',{study:cfg.study,lists:[],revision:cfg.revision},teacher)).status,200);
  assert.equal((await call('/research/data?'+new URLSearchParams(first.next),null,study.key)).status,409);
}

async function verifyReturn({call,create,send,db,fixtureId}){
  const group=await call('/groups',{name:'Retorno a casa',students:{count:1}});
  const teacher=group.teacher.token, [seat]=(await call('/students',null,teacher)).students;
  const card=()=>call('/students/card',{id:seat.id},teacher);
  const enroll=(c,profile)=>call('/join',{code:c.code,profile});
  const A='perfil-original-casa', B='perfil-segundo-escuela', issued=await card();
  const study=await call('/research/study',{study:'Autoriza desde inicio',lists:[1],attest:true},teacher);
  const first=await enroll(issued,A), early=create(A,'primera-practica'), late=create(A,'tardia');
  assert.equal((await send(first,early)).status,200);
  const second=await enroll(await card(),B), school=create(B,'en-escuela');
  assert.equal((await send(second,school)).status,200);
  const gap=create(A,'en-hueco',second.cardAccess.periods[0].start);
  const form={schema:USE_REPORT_SCHEMA,profile:A,usage:[late,gap],retos:[]};
  assert.equal((await call('/use',form,first.token)).status,422);
  assert.equal((await db.prepare('SELECT count(*) AS n FROM use_records WHERE id IN (?,?)').bind(late.id,gap.id).first()).n,0);
  const state={profile:A,teacher:[],sessions:[],retos:[],usage:[early,late,gap],classroom:readCardInvitation(null,null,first)};
  state.classroom.useReceived={retos:[],usage:[early.id]};
  const fetcher=async(url,init={})=>{
    const request=new URL(url);
    const response=await call(request.pathname+request.search,init.body?JSON.parse(init.body):null,(init.headers?.Authorization||'').replace('Bearer ',''));
    const {status,...body}=response;return new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
  };
  applyExchange(state,await exchangeClassroom(state,fetcher));
  assert.equal(state.classroom.cardAccess.current,false);
  assert.equal(classroomUseStatus(state,'usage',late.id).stage,'acknowledged');
  assert.equal(classroomUseStatus(state,'usage',gap.id).stage,'outside_card');
  assert.ok(state.usage.some(x=>x.id===gap.id));assert.ok(!state.classroom.useReceived.usage.includes(gap.id));
  const again=await enroll(await card(),A);
  assert.equal(again.status,200);assert.equal(again.person,first.person);assert.equal(again.cardAccess.periods.length,2);
  assert.equal(again.cardAccess.periods[0].end,second.cardAccess.periods[0].start);
  state.classroom=readCardInvitation(state.classroom,first,again);
  assert.ok(state.classroom.useReceived.usage.includes(early.id));assert.ok(state.classroom.useReceived.usage.includes(late.id));
  const back=create(A,'despues-del-regreso',again.cardAccess.periods[1].start);
  assert.equal((await send(first,back)).status,422);
  assert.equal((await send(again,gap)).status,422);
  state.usage.push(back);applyExchange(state,await exchangeClassroom(state,fetcher));
  assert.equal(classroomUseStatus(state,'usage',back.id).stage,'acknowledged');
  assert.equal(classroomUseStatus(state,'usage',gap.id).stage,'outside_card');
  assert.equal((await send(again,late)).status,200);
  const roster=(await call('/students',null,teacher)).students[0];
  assert.equal(roster.profile,A);assert.deepEqual(roster.previous.map(r=>r.profile),[A,B]);
  const series=(await call('/research/data',null,study.key)).rows;
  assert.deepEqual(series.map(fixtureId).sort(),['despues-del-regreso','en-escuela','primera-practica','tardia']);
  assert.equal(new Set(series.map(r=>r.person)).size,1);
}
