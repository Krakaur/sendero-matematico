import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validate,project,evidence,stimulus} from '../prototypes/c1-teacher/model.js';
const data=JSON.parse(readFileSync(new URL('../prototypes/c1-teacher/fixture.json',import.meta.url),'utf8'));
const contract=JSON.parse(readFileSync(new URL('../docs/contracts/assignment-v1.json',import.meta.url),'utf8'));
const clone=()=>structuredClone(data);
test('Q1: dos encargos de la misma ruta conservan identidad, contenido y cuatro destinatarios',()=>{
 validate(data); const a=project(data,'C1-A'),b=project(data,'C1-B');
 assert.equal(a.task.trail,b.task.trail);assert.notEqual(a.task.id,b.task.id);assert.equal(a.task.parameters.table,2);assert.equal(b.task.parameters.table,5);assert.equal(a.rows.length,4);assert.equal(b.rows.length,4);
});
test('Q2: profesor conoce 1/4 y 2/4; reintento pendiente no oculta ni contamina recepción',()=>{
 const a=project(data,'C1-A'),b=project(data,'C1-B');assert.equal(a.receivedProfiles,1);assert.equal(b.receivedProfiles,2);
 assert.deepEqual(a.rows[0].attempts.map(x=>x.id),['A-101-1']);assert.equal(a.rows[1].attempts.length,0);assert.equal(a.rows[1].status,'Sin informe recibido');
 const local=project(data,'C1-A',1,'device');assert.equal(local.rows[0].attempts.length,2);assert.equal(local.rows[0].receivedCount,1);assert.equal(local.rows[2].status,'Inicio local sin cierre');
});
test('Q3: conserva error, ayuda y acierto; precisión inicial no se sustituye por final',()=>{
 assert.deepEqual(evidence(data.attempts[0]),{answered:8,firstTryCorrect:4,finalCorrect:8,supports:2});
 assert.deepEqual(data.attempts[0].events[4].actions,['wrong','support','correct']);
 assert.equal(stimulus(data.assignments[0],data.attempts[0].events[4]),'2 × 5');
 assert.equal(stimulus(data.assignments[1],data.attempts[4].events[7]),'5 × 8');
});
test('rechaza tarea/versión desconocida, perfil ajeno y campos no declarados',()=>{
 for(const mutate of [d=>d.attempts[0].assignmentVersion=2,d=>d.attempts[0].assignmentVersion='1',d=>{d.assignments[0].id='1';d.attempts.filter(a=>a.assignmentId==='C1-A').forEach(a=>a.assignmentId='1');d.attempts[0].assignmentId=1;},d=>d.attempts[0].profileId='externo',d=>d.attempts[0].unknown=1]) {const d=clone();mutate(d);assert.throws(()=>validate(d));}
});
test('rechaza acuses ajenos y duplicación de intento/ítem',()=>{
 for(const mutate of [d=>d.receipts[0].profile='000102',d=>d.receipts[0].classId='otra',d=>d.attempts.push(d.attempts[0]),d=>d.attempts[0].events[1].itemId='item-1',d=>d.receipts.push(d.receipts[0])]){const d=clone();mutate(d);assert.throws(()=>validate(d));}
});
test('criterio de cierre: ocho respuestas, no aciertos; inicio incompleto nunca es cierre',()=>{
 const d=clone();d.attempts[0].events.forEach(e=>e.actions=['wrong']);assert.doesNotThrow(()=>validate(d));
 d.attempts[3].completedAt='2026-10-21T09:13:00-07:00';assert.throws(()=>validate(d));
});
test('desfase cliente/servidor permitido; cierre local anterior al inicio rechazado',()=>{
 const d=clone();d.receipts[0].receivedAt='2026-10-21T08:59:00-07:00';assert.doesNotThrow(()=>validate(d));
 d.attempts[0].completedAt='2026-10-21T08:59:00-07:00';assert.throws(()=>validate(d));
});
test('eventos terminales y cobertura documental exacta de campos únicos',()=>{
 const d=clone();d.attempts[0].events[0].actions=['correct','support','correct'];assert.throws(()=>validate(d));
 assert.equal(new Set(contract.fields.map(f=>f.path)).size,contract.fields.length);
 for(const f of contract.fields)for(const k of ['rule','decision','counterexample','question'])assert.ok(f[k]?.trim());
 const observed=new Set();const walk=(x,path)=>{if(Array.isArray(x)){if(x.length)x.forEach(e=>walk(e,path+'[]'));return;}if(x && typeof x==='object'){for(const [k,v]of Object.entries(x))walk(v,path?path+'.'+k:k);}else observed.add(path);};
 for(const [kind,list]of [['assignment',data.assignments],['attempt',data.attempts],['receipt',data.receipts]])for(const value of list)walk(value,kind);
 observed.add('schema');observed.add('classId');
 const normalized=contract.fields.map(f=>f.path==='assignment.recipientProfileIds'?f.path+'[]':f.path);
 assert.deepEqual([...observed].sort(),normalized.sort());
});
