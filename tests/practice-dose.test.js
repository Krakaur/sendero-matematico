import test from 'node:test';
import assert from 'node:assert/strict';
import {projectClock, projectCounts, questionCounts, summarizePracticeUsage, practicePeople, belongsToPerson, roundRate} from '../web/practice-dose.js';
import {practiceDoseHTML} from '../web/practice-dose-view.js';
import {usageStart, usageEnd, techContext, validUsage, validateUseReport, USE_REPORT_SCHEMA} from '../web/usage.js';

test('El panel suma los juegos y caminos de una tarjeta a través de niveles, con actividad incompleta y tiempo ausente',()=>{
  const first={...round('camino','exploracion'),trail:'suma',activeMs:20000};
  const second={...first,id:'segunda',level:2,activeMs:40000};
  const incomplete={...first,id:'sin-tiempo',trail:'resta',status:'abandonada',activeMs:null};
  const river={...round('rio','tiempo'),id:'rio',activeMs:0};
  const sibling={...first,id:'otra-persona',profile:'p2',activeMs:70000};
  const html=practiceDoseHTML({teacherUsage:[first,second,incomplete,river,sibling]},'p1',(_,id)=>id);
  assert.match(html,/<tr data-dose-game="camino"><th scope="row">Caminos<\/th><td>1<small>Tiempo medido en 2 de 3 partidas<\/small><\/td><td>2<\/td><td>1<\/td>/);
  assert.match(html,/<tr data-dose-game="rio"><th scope="row">Río rápido<\/th><td>0<\/td><td>1<\/td><td>0<\/td>/);
  assert.match(html,/<tr data-dose-trail="suma"><th scope="row">[^<]+<\/th><td>1<\/td><td>2<\/td><td>0<\/td>/);
  assert.match(html,/<tr data-dose-trail="resta"><th scope="row">[^<]+<\/th><td>Sin dato<\/td><td>0<\/td><td>1<\/td>/);
});

const date = '2026-12-10T12:00:00.000Z';
function round(game,mode,profile='p1') {
  return usageEnd(usageStart({profile,game,mode,level:1,trail:'bases',version:'0.33.0',context:techContext(),ref:'r1',now:date}),
    {status:'terminada',attempts:6,answered:4,correct:3,activeMs:9000,now:date});
}
test('El servidor puede validar las seis familias y leer una medida anterior sin atribuirle intentos',()=>{
  const rows = Object.entries({camino:'exploracion',rio:'tiempo',reto:'solo',taller:'all',mision:'paquetes',juntos:'coop'}).map(([game,mode])=>round(game,mode));
  validateUseReport({schema:USE_REPORT_SCHEMA,profile:'p1',retos:[],usage:rows});
  const {attempts,correct,...legacy} = rows[0];
  Object.assign(legacy,{id:'anterior',schema:'sendero.uso.v1',activeMs:null});
  assert.equal(validUsage(legacy),true);
  assert.equal(validUsage({...rows[1],correct:7}),false);
  const grouped=summarizePracticeUsage([legacy,...rows,...rows]);
  assert.equal(grouped.length,6);
  const camino=grouped.find(r=>r.game==='camino');
  assert.equal(camino.count,2);
  assert.deepEqual(camino.measured,{activeMs:1,answered:2,attempts:1,correct:1});
});
test('Taller y misión conservan tiempo visible, reanudación y sus respuestas diferenciadas',()=>{
  const state={profile:'p1',usage:[],workshop:{id:'w',level:1,startedAt:date,focus:'all',records:[{checks:[{correct:false},{correct:true}],reasonAttempts:[2],phase:'done'}]}};
  const tick=projectClock('0.33.0');
  tick(state,'taller',true,0);
  tick(state,'explorar',true,1000);
  tick(state,'taller',true,6000);
  state.workshop.completedAt='2026-12-10T12:00:20.000Z';
  tick(state,'taller',true,9000);
  assert.equal(validUsage(state.usage[0]),true);
  assert.deepEqual([state.usage[0].activeMs,state.usage[0].answered,state.usage[0].attempts,state.usage[0].correct],[4000,1,3,2]);
  assert.deepEqual(projectCounts({records:[{checks:[{correct:false}],attempts:[{category:'incorrect'},{category:'correct'}]}]},'mision'),{answered:1,attempts:3,correct:1});
  assert.deepEqual(questionCounts([{answer:5,attempts:[1,5]},{answer:4,attempts:[]}]),{answered:1,attempts:2,correct:1});
});
test('Dos dispositivos siguen a la misma tarjeta por intervalos; el hermano y las semanas ajenas se mantienen apartados',()=>{
  const profiles=[{id:'s1',code:'card-1',list:1,profile:'p2',linkedAt:'2026-12-11T00:00:00Z',
    previous:[{profile:'p1',reason:'same_child',linkedAt:'2026-12-01T00:00:00Z',releasedAt:'2026-12-11T00:00:00Z'}]},
    {id:'s2',code:'card-2',list:2,profile:'p3'}];
  const rows=[round('camino','carrera'),{...round('rio','meta','p2'),startedAt:'2026-12-12T00:00:00Z'},
    {...round('juntos','coop','p1'),startedAt:'2026-12-12T00:00:00Z'},round('mision','paquetes','p3')];
  const state={classroom:{students:profiles},teacherUsage:rows};
  const [a,b]=practicePeople(state,(_,id)=>id);
  assert.deepEqual(rows.filter(r=>belongsToPerson(a,r)).map(r=>r.game),['camino','rio']);
  assert.deepEqual(rows.filter(r=>belongsToPerson(b,r)).map(r=>r.game),['mision']);
  const html=practiceDoseHTML(state,'card-1',(_,id)=>id);
  assert.match(html,/Río rápido/);assert.match(html,/El nido/);assert.doesNotMatch(html,/Preparar paquetes/);
});

test('El docente distingue 75 y 15 respuestas por minuto y la distancia temporal real entre partidas',()=>{
  const first={...round('camino','carrera'),answered:8,attempts:8,correct:8,activeMs:6400};
  const slower={...first,id:'lenta',activeMs:32000,startedAt:'2026-12-11T12:00:00Z'};
  const last={...first,id:'otra',startedAt:'2026-12-14T12:00:00Z'};
  const view=teacherUsage=>practiceDoseHTML({teacherUsage},'p1',(_,id)=>id);
  assert.equal(roundRate(first),75);assert.equal(roundRate(slower),15);
  const html=view([last,slower,first,slower]);
  assert.equal((html.match(/<circle /g)||[]).length,3);
  assert.match(html,/<circle cx="161.5"/);assert.match(html,/75 Respuestas por minuto activo/);
  const single=view([first]);
  assert.equal((single.match(/<circle /g)||[]).length,1);
  assert.doesNotMatch(single,/<path d=/);
  assert.match(view([{...first,activeMs:0}]),/la fecha, el número de respuestas y el tiempo activo/);
  assert.equal(roundRate({...first,attempts:null}),null);
  const project={...first,game:'taller',mode:'all',attempts:16};
  assert.equal(roundRate(project),75);assert.match(view([project]),/Retos trabajados por minuto activo/);
});
