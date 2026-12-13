import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {practiceHistory} from '../server/practice-history.mjs';
import {readTeacherPages} from '../web/teacher-pages.js';
import {drainClassroom,applyExchange} from '../web/classroom.js';
import {newSession,recordAttempt,SCHEMA} from '../web/core.js';
import {USE_REPORT_SCHEMA,usageStart,usageEnd,techContext} from '../web/usage.js';

const profile='alumno-1', room='aula-1', caps=['paged-reports','rounds-v1','projects','multiplayer','use-v1'];
function finished(id) {
  const s=newSession('suma',1,profile);s.id=id;s.completedAt=s.startedAt;
  for(const q of s.questions){q.activeMs=800;recordAttempt(q,q.answer);q.done=true;}
  return s;
}
function dose(id){
  const u=usageEnd(usageStart({profile,game:'camino',trail:'suma',mode:'exploracion',level:1,ref:id,version:'0.33.0',context:techContext()}),{status:'terminada',activeMs:6400,attempts:8,correct:8,answered:8});
  u.id=id;return u;
}
test('Una actualización drena las fuentes de una en una y conserva el último cursor ante una interrupción',async()=>{
 const link={classId:room};let fail=true,requests=[];const seen=[];
 const fetchPage=async path=>{
   const u=new URL(path,'https://aula.test'), start=Number(u.searchParams.get('after'));
   requests.push(u.pathname+':'+start);
   if(u.pathname==='/use'&&start===20&&fail)throw Error('red interrumpida');
   const per=u.pathname==='/use'?20:4;
   const report=u.pathname==='/reports'?[{schema:SCHEMA,profile,sessions:[finished('sesion-'+start)]}]
     :u.pathname==='/use'?[{schema:USE_REPORT_SCHEMA,profile,usage:[dose('uso-'+start)],retos:[]}]:[];
   return {reports:report,cursor:start+per,more:start===0,confirmedAt:new Date().toISOString()};
 };
 const persist=part=>{for(const [k,v] of Object.entries(part))if(k.endsWith('Cursor'))link[k]=v;
   if(part.use)seen.push(...part.use.usage.map(u=>u.id));};
 await assert.rejects(readTeacherPages(link,caps,fetchPage,persist),/interrumpida/);
 assert.equal(link.reportCursor,8);assert.equal(link.useCursor,20);assert.deepEqual(seen,['uso-0']);
 requests=[];fail=false;await readTeacherPages(link,caps,fetchPage,persist);
 assert.equal(requests.filter(p=>p.startsWith('/reports:')).length,1);
 assert.ok(requests.includes('/use:20'));assert.equal(link.useCursor,40);
 assert.deepEqual(seen,['uso-0','uso-20']);assert.equal(requests.filter(p=>p.startsWith('/projects:')).length,2);
});
test('Al reconectar salen once aventuras y cuarenta y tres usos con sus acuses sin volver a leer tareas',async()=>{
 const state={profile,sessions:Array.from({length:11},(_,i)=>finished('s-'+i)),usage:Array.from({length:43},(_,i)=>dose('u-'+i)),classroom:{
   role:'student',classId:room,token:'token',endpoint:'https://aula.test',enabled:true,received:[],capabilities:['paged-reports','use-v1'],capabilitiesAt:Date.now(),capabilityFilterVersion:3}};
 let gets=0;const sizes={use:[],reports:[]}, seen=new Set(), now=new Date().toISOString();
 const f=async(url,options)=>{const name=new URL(url).pathname.slice(1);
   if(name==='tasks'){gets++;return Response.json({tasks:[]});}
   const r=JSON.parse(options.body);const list=name==='reports'?r.sessions:r.usage;
   for(const e of list){assert.ok(!seen.has(e.id));seen.add(e.id);}
   sizes[name].push(list.length);
   return Response.json({classId:room,profile,receivedAt:now,accepted:name==='reports'?list.map(x=>x.id):{retos:[],usage:list.map(x=>x.id)}});
 };
 const store=part=>{applyExchange(state,part);return structuredClone(state);};
 await drainClassroom(structuredClone(state),f,{store,onBatch:store});
 assert.equal(gets,1);assert.deepEqual(sizes,{use:[20,20,3],reports:[4,4,3]});
 assert.equal(state.classroom.received.length,11);assert.equal(state.classroom.useReceived.usage.length,43);
});
test('El resumen de plaza cuenta más de 5000 partidas, filtra períodos y pagina fechas repetidas sin omisiones',async()=>{
 const db=new DatabaseSync(':memory:');
 try{
 const migrations=['0001_classroom','0002_school_multiplayer','0003_live_tickets','0004_portable_accounts','0005_rounds_join_codes','0006_open_groups','0007_minimize_names','0008_seat_links','0009_use_records','0010_reto_options','0011_personal_cards','0012_practice_history','0013_personal_periods'];
 for(const file of migrations)db.exec(readFileSync(new URL('../cloudflare/migrations/'+file+'.sql',import.meta.url),'utf8'));
 db.prepare("INSERT INTO rooms(id,name) VALUES(?,?)").run(room,'Aula');
 db.prepare("INSERT INTO access(hash,id,room,role,profile,label,list_number) VALUES(?,?,?,'student',?,?,1)").run('token','seat-a',room,profile,'card-a');
 db.prepare("INSERT INTO card_people(room,person,seat,drawing) VALUES(?,?,?,1)").run(room,'card-a','seat-a');
 const t='2026-12-10T00:00:00.000Z';const yesterday='2026-12-09T00:00:00.000Z';
 db.prepare('INSERT INTO card_devices(room,person,device,profile,linked_at) VALUES(?,?,?,?,?)').run(room,'card-a','device-a',profile,t);
 db.prepare('INSERT INTO card_devices(room,person,device,profile,linked_at,until_at) VALUES(?,?,?,?,?,?)').run(room,'card-a','device-old','old',yesterday,t);
 const ins=db.prepare("INSERT INTO use_records(room,profile,kind,id,body) VALUES(?,?,'uso',?,?)");
 const base={game:'camino',trail:'suma',mode:'exploracion',level:1,attempts:8,correct:8,answered:8,activeMs:6400,status:'terminada'};
 const insert=(p,id,date)=>ins.run(room,p,id,JSON.stringify({...base,startedAt:date}));
 db.exec('BEGIN');for(let i=0;i<5010;i++)insert(profile,'actual-'+i,new Date(Date.parse(t)+Math.floor(i/2)*1000).toISOString());insert(profile,'demasiado-temprano',yesterday);insert('old','anterior-valido',yesterday);insert('old','posterior-invalido',t);insert('otro','hermano',t);db.exec('COMMIT');
 let plan='';const ctx={first:async(q,...a)=>db.prepare(q).get(...a),all:async(q,...a)=>{if(q.includes('LIMIT 41')&&!plan)plan=db.prepare('EXPLAIN QUERY PLAN '+q).all(...a).map(r=>r.detail).join('\n');return db.prepare(q).all(...a);},require:(ok,_status,reason)=>{if(!ok)throw Error(reason);}};
 const summary=await practiceHistory(ctx,room,new URLSearchParams({seat:'seat-a'}),false);
 assert.equal(summary.rows.length,1);assert.equal(summary.rows[0].count,5011);assert.equal(summary.rows[0].totals.attempts,40088);
 const params=new URLSearchParams({seat:'seat-a',game:'camino',mode:'exploracion',trail:'suma',level:1,through:summary.through});
 insert(profile,'llego-despues-del-corte',t);
 const ids=new Set();let pages=0,lastDate='9999';
 for(;;){const page=await practiceHistory(ctx,room,params,true);pages++;assert.ok(page.records.length<=40);for(const r of page.records){assert.ok(!ids.has(r.id));assert.ok(r.startedAt<=lastDate);lastDate=r.startedAt;ids.add(r.id);}if(!page.next)break;params.set('before',page.next.before);params.set('seq',page.next.seq);}
 assert.equal(pages,126);assert.equal(ids.size,5011);assert.ok(ids.has('anterior-valido'));assert.ok(!ids.has('posterior-invalido'));assert.ok(!ids.has('llego-despues-del-corte'));assert.match(plan,/practice_series_time/);
 } finally{db.close();}
});

test('Un segundo equipo carga por interfaz el total y conserva sólo una página elegida para consulta offline',async()=>{
 const {bindTeacherHistory}=await import('../web/teacher-history.js'), {practiceDoseHTML}=await import('../web/practice-dose-view.js');
 const link={enabled:true,role:'teacher',classId:room,token:'t',endpoint:'https://aula.test',capabilities:['practice-history-v1'],students:[{id:'seat-a',profile,code:'card-a',list:1}]};
 const state={profile:'docente',classroom:link}, view={}, listeners={},message={};
 const key='camino/suma/exploracion/1', root={querySelector(s){
   if(s==='#aula-practice-person')return {value:'card-a'};
   if(s==='#aula-practice-series')return {value:key};
   if(s==='#dose-load-status')return message;
   return {addEventListener:(event,cb)=>listeners[s]=cb};
 }};
 const requests=[],rows=[{game:'camino',trail:'suma',mode:'exploracion',level:1,count:5001,finished:5001,abandoned:0,totals:{activeMs:32006400,attempts:40008,answered:40008,correct:40008},measured:{activeMs:5001,attempts:5001,answered:5001,correct:5001}}];
 let next;
 const ctx={getState:()=>state,save:()=>{},request:async path=>{
   requests.push(path);
   if(path.startsWith('/practice/summary'))return {through:5001,asOf:'2026-12-10T12:00:00Z',rows};
   const page=path.includes('before=')?2:1;
   return {through:5001,next:page===1?{before:'2026-12-10T12:00:00.000Z',seq:4962}:null,records:Array.from({length:40},(_,i)=>({seq:5002-i-page*40,id:'r'+page+'-'+i,status:'terminada',startedAt:'2026-12-10T12:00:00Z',activeMs:6400,answered:8,correct:8,attempts:8}))};
 },rerender:()=>next?.()};
 const rendered=()=>new Promise(resolve=>{next=resolve;});
 let done=rendered();bindTeacherHistory(root,view,ctx);await done;
 assert.equal(link.practiceViews[0].rows[0].count,5001);assert.equal(link.practiceViews[0].records.length,40);
 let html=practiceDoseHTML(state,'card-a',(_,id)=>id,key);assert.match(html,/40 de 5001 partidas/);assert.match(html,/75 Respuestas/);
 bindTeacherHistory(root,view,ctx);done=rendered();listeners['#dose-older']();await done;
 assert.equal(link.practiceViews[0].page,2);assert.equal(link.practiceViews[0].records.length,40);
 assert.equal(requests.length,3);assert.match(requests[2],/through=5001.*before=.*seq=4962/);
 html=practiceDoseHTML(structuredClone(state),'card-a',(_,id)=>id,key);assert.match(html,/página 2 conservada/);
 assert.ok(JSON.stringify(state).length<15000);
});
