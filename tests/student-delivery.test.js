import assert from 'node:assert/strict';
import test from 'node:test';
import {writeClassroomMutation} from '../web/classroom-storage.js';
import {studentDeliverySummary, deliveryControlHTML} from '../web/student-delivery.js';
import {sessionKey} from '../web/assignments.js';

const link = {enabled:true, role:'student', classId:'grupo', endpoint:'http://localhost:4180', token:'sintetico'};
const task = {id:'actividad', profile:'alumna', assignmentVersion:1,
  assignment:{classId:'grupo', id:'tarea', version:1}, completedAt:'2026-12-12T10:00:00Z'};
const fresh = () => ({profile:'alumna', classroom:structuredClone(link), sessions:[task], teacher:[], retos:[{id:'semana',profile:'alumna'}]});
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
  assert.deepEqual(studentDeliverySummary(state),{sessions:1,retos:1,rounds:0,usage:0});
  assert.match(deliveryControlHTML(state,'sessions',state.sessions[0]),/data-send-record="actividad".*Enviar tarea/);
  assert.match(deliveryControlHTML(state,'retos',state.retos[0]),/Pendiente de acuse.*data-send-record="semana".*Enviar reto/);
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
