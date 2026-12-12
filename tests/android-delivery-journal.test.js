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
