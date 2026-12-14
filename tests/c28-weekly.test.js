import test from 'node:test';
import assert from 'node:assert/strict';
import {monday, weeklyRows, weeklyCSV} from '../web/research-weekly.js';
import {practiceDoseHTML} from '../web/practice-dose-view.js';

const packet = (rows=[]) => ({
  schema:'sendero.research-channel.v1', revision:7, asOf:'2026-12-27',
  periods:[{person:'P1',from:'2026-12-02'},{person:'P2',from:'2026-12-14'}], rows
});
const range={person:'P1',from:'2026-11-30',to:'2026-12-27'};
const use=(id,day,fields={})=>({person:'P1',kind:'uso',record:{
  id,day,game:'rio',trail:'suma',mode:'tiempo',level:1,version:'0.33.4',status:'terminada',...fields
}});
const probe=(id,day,week,changes={})=>({person:'P1',kind:'reto',record:{
  id,day,week,level:1,purpose:'semanal',status:'completa',counted:true,version:'0.33.4',
  responses:[{matriz:'reto-numero-1',serie:'reto-numero-1|N1|pantalla|reloj|signal|solo|reto.ritmo.v2',modalidad:'pantalla',repeticion:0}],
  score:{ritmo:{id:'reto.ritmo.v2',value:0,numerator:0,minutes:2},precision:{value:0,numerator:0,denominator:4}},...changes
}});

test('Calendario con año bisiesto, lunes y domingo UTC',()=>{
  assert.equal(monday('2024-03-03'),'2024-02-26');
  assert.equal(monday('2024-03-04'),'2024-03-04');
  assert.throws(()=>monday('2026-02-29'));
});
test('Periodo parcial y cuatro semanas sin entregas conservan la ausencia de ambas fuentes',()=>{
  const rows=weeklyRows(packet(),range);
  assert.equal(rows.length,8);
  assert.equal(rows[0].inicio,'2026-12-02');
  assert.equal(rows[0].semana,'2026-11-30');
  assert.equal(rows.at(-1).fin,'2026-12-27');
  assert.deepEqual(new Set(rows.map(r=>r.clase)),new Set(['sin registro de uso','sin registro de sonda']));
  assert.ok(rows.every(r=>r.aciertos===undefined && r.activos_ms===undefined));
});
test('Dos equipos de la misma tarjeta, nivel, abandono, duración parcial y cero medido',()=>{
  const rows=weeklyRows(packet([
    use('u1','2026-12-03',{answered:3,attempts:3,correct:0,activeMs:14400}),
    use('u2','2026-12-05',{answered:2,attempts:4,correct:0,activeMs:null,status:'abandonada'}),
    use('u3','2026-12-05',{level:2,version:'0.30.0',activeMs:0}),
    {...use('x','2026-12-05',{activeMs:50}),person:'P2'}
  ]),range).filter(r=>r.clase==='uso');
  assert.equal(rows.length,2);
  const one=rows.find(r=>r.nivel===1), two=rows.find(r=>r.nivel===2);
  assert.deepEqual([one.partidas,one.terminadas,one.abandonadas,one.intentos,one.aciertos,one.activos_ms,one.con_activos_ms],[2,1,1,7,0,14400,1]);
  assert.deepEqual([two.aciertos,two.con_aciertos,two.activos_ms,two.con_activos_ms],[null,0,0,1]);
});
test('La sonda medida con cero conserva evento, unidad y denominadores',()=>{
  const r=weeklyRows(packet([probe('r0','2026-12-03',1)]),range).find(r=>r.clase==='sonda');
  assert.deepEqual([r.semana,r.semana_forma,r.ritmo,r.minutos_ritmo,r.precision,r.respondidos_sonda,r.inclusion],['2026-11-30',1,0,2,0,4,'incluida']);
});
test('Empates entre equipos, forma posterior y repetición conservan su observación',()=>{
  const s=[probe('a','2026-12-03',1),probe('b','2026-12-03',1),probe('c','2026-12-10',1),
    probe('d','2026-12-14',2,{counted:false,status:'interrumpida'})];
  const included=weeklyRows(packet(s),range).filter(r=>r.clase==='sonda').map(r=>r.inclusion);
  assert.deepEqual(included,['orden intradía indeterminado','orden intradía indeterminado','otra entrega posterior','fuera de serie']);
  const later=weeklyRows(packet(s),{...range,from:'2026-12-08'}).find(r=>r.id==='c');
  assert.equal(later.inclusion,'otra entrega posterior');
});
test('La descarga necesita el periodo vigente y no extrapola la autorización',()=>{
  const revoked={...packet(),periods:[]};
  assert.throws(()=>weeklyRows(revoked,range),/periodo autorizado/);
  assert.deepEqual(weeklyRows(packet(),{...range,from:'2026-11-01',to:'2026-11-20'}),[]);
  assert.throws(()=>weeklyRows(packet(),{...range,to:'2030-01-01'}),/intervalo/);
  assert.throws(()=>weeklyRows(packet([use('legacy',null)]),range),/sin día/);
});
test('El CSV mantiene fórmulas históricas, denominadores y un periodo sin sonda',()=>{
  const historic=probe('older','2026-12-15',3);
  historic.record.responses[0].serie='reto-numero-1|N1|pantalla|reloj|signal|solo';
  historic.record.score.ritmo={id:'reto.ritmo.v1',value:4,numerator:2,minutes:0.5};
  const rows=weeklyRows(packet([probe('new','2026-12-03',1),historic]),range);
  assert.equal(new Set(rows.filter(r=>r.clase==='sonda').map(r=>r.serie)).size,2);
  const csv=weeklyCSV(rows);
  for(const value of ['reto.ritmo.v1','reto.ritmo.v2','sin registro de sonda','minutos_ritmo','0.5'])assert.ok(csv.includes(value));
});
test('La lectura por tipo de reto reúne respuestas de perfiles válidos y excluye intervenciones fuera de vínculo',()=>{
  const session=(profile,startedAt,attempts)=>({profile,startedAt,trail:'bases',questions:[{kind:'contar',answer:2,level:1,attempts}]});
  const state={classroom:{students:[{code:'P1',list:1,profile:'after',linkedAt:'2026-12-13T00:00Z',previous:[{reason:'same_child',profile:'before',linkedAt:'2026-12-01T00:00Z',releasedAt:'2026-12-13T00:00Z'}]}]},
    teacher:[session('before','2026-12-01T12:00Z',[1,2]),session('after','2026-12-13T00:00Z',[2]),session('before','2026-12-14T00:00Z',[2])]};
  const view=practiceDoseHTML(state,'P1',()=> 'Caso');
  assert.match(view,/Contar colecciones<\/th><td>1<\/td><td>2<\/td><td>1<\/td><td>3<\/td>/);
});

test('La misma semana de forma se adjudica dentro de cada serie comparable',()=>{
  const first=probe('version-dos','2026-12-03',1);
  const old=probe('historica','2026-12-03',1);
  old.record.score.ritmo={id:'reto.ritmo.v1',value:4,numerator:2,minutes:0.5};
  old.record.responses[0].serie='reto-numero-1|N1|pantalla|reloj|signal|solo';
  const next=probe('otro-equipo','2026-12-05',1);
  const rows=weeklyRows(packet([old,first,next]),range).filter(r=>r.clase==='sonda');
  assert.deepEqual(Object.fromEntries(rows.map(r=>[r.id,r.inclusion])),{
    historica:'incluida','version-dos':'incluida','otro-equipo':'otra entrega posterior'
  });
});
