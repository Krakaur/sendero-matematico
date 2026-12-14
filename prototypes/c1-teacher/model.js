// Pure projection of a small synthetic contract. No storage, clock, timer or network.
const fail = message => { throw new Error(message); };
const check = (condition, message) => { if (!condition) fail(message); };
const nonempty = x => typeof x === 'string' && x.trim().length > 0;
const integer = (x,min,max) => Number.isInteger(x) && x>=min && x<=max;
const iso = x => typeof x === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d)$/.test(x) && Number.isFinite(Date.parse(x));
const keys = (obj, expected, name) => check(obj && typeof obj==='object' && !Array.isArray(obj) && Object.keys(obj).sort().join('|')===expected.split(' ').sort().join('|'), `Campos inesperados o ausentes: ${name}`);
const unique = (items,name) => check(Array.isArray(items) && items.length===new Set(items).size, `Duplicado: ${name}`);
export const taskKey = a => `${a.id}@${a.version}`;
// Immutable content package multiply-fixed-table@1: item-n presents table × n.
export const stimulus = (task, event) => `${task.parameters.table} × ${Number(event.itemId.slice(5))}`;
export function validate(data) {
  keys(data,'schema classId assignments attempts receipts','documento');
  check(data.schema==='sendero.assignment.v1' && nonempty(data.classId),'Esquema/aula inválidos');
  check(Array.isArray(data.assignments) && data.assignments.length>0 && data.assignments.length<=100,'Asignaciones fuera del límite C1');
  check(Array.isArray(data.attempts) && data.attempts.length<=1000 && Array.isArray(data.receipts) && data.receipts.length<=1000,'Evidencias fuera del límite C1');
  const tasks = new Map();
  for (const a of data.assignments) {
    keys(a,'id version title trail contentId contentVersion parameters completionRule recipientProfileIds assignedAt','assignment');
    keys(a.parameters,'table','parameters'); keys(a.completionRule,'kind count','completionRule');
    check(nonempty(a.id) && !a.id.includes('@') && integer(a.version,1,100000),'Identidad de tarea inválida');
    check(!tasks.has(taskKey(a)),'Versión duplicada');
    check(nonempty(a.title) && a.title.length<=120 && a.trail==='multi','Título/ruta inválidos');
    check(a.contentId==='multiply-fixed-table' && a.contentVersion===1 && integer(a.parameters.table,1,12),'Paquete de contenido no implementado en C1');
    check(a.completionRule.kind==='answered_items' && integer(a.completionRule.count,1,100),'Criterio de cierre inválido');
    unique(a.recipientProfileIds,'destinatarios');
    check(a.recipientProfileIds.length>0 && a.recipientProfileIds.length<=1000 && a.recipientProfileIds.every(nonempty),'Destinatarios inválidos');
    check(iso(a.assignedAt),'Hora de asignación inválida'); tasks.set(taskKey(a),a);
  }
  const attempts = new Map();
  for (const a of data.attempts) {
    keys(a,'id profileId assignmentId assignmentVersion startedAt completedAt events','attempt');
    check(nonempty(a.id) && !attempts.has(a.id),'Intento duplicado o sin id');
    check(nonempty(a.assignmentId) && integer(a.assignmentVersion,1,100000),'Tipo de referencia de tarea inválido');
    const task = tasks.get(`${a.assignmentId}@${a.assignmentVersion}`);
    check(task && task.recipientProfileIds.includes(a.profileId),'Intento ajeno a tarea/versión/destinatarios');
    check(iso(a.startedAt) && (a.completedAt===null || (iso(a.completedAt) && Date.parse(a.completedAt)>=Date.parse(a.startedAt))),'Tiempos locales inválidos');
    check(Array.isArray(a.events) && a.events.length<=task.completionRule.count,'Número de ítems inválido');
    unique(a.events.map(e=>e.itemId),'ítems');
    for (const e of a.events) {
      keys(e,'itemId actions','evento');
      check(/^item-[1-9]\d*$/.test(e.itemId) && Number(e.itemId.slice(5))<=task.completionRule.count && Array.isArray(e.actions) && e.actions.length>0 && e.actions.length<=100,'Evento inválido');
      check(e.actions.every(x=>['wrong','support','correct'].includes(x)) && ['wrong','correct'].includes(e.actions.at(-1)), 'Secuencia sin respuesta terminal');
      check(e.actions.indexOf('correct')<0 || e.actions.indexOf('correct')===e.actions.length-1, 'Acciones después del acierto terminal');
    }
    check((a.completedAt!==null)===(a.events.length===task.completionRule.count),'Cierre incompatible con criterio');
    attempts.set(a.id,a);
  }
  const accepted = new Set();
  for (const r of data.receipts) {
    keys(r,'classId profile accepted receivedAt','receipt');
    check(r.classId===data.classId && nonempty(r.profile) && iso(r.receivedAt),'Acuse con aula, perfil u hora inválidos');
    unique(r.accepted,'ids del acuse'); check(r.accepted.length>0,'Acuse vacío');
    for (const id of r.accepted) {
      const a = attempts.get(id);
      check(a && a.profileId===r.profile && a.completedAt!==null && !accepted.has(id),'Acuse ajeno, repetido o sin cierre');
      accepted.add(id);
    }
  }
  return {tasks,attempts,accepted};
}
export function evidence(attempt) {
  return {answered:attempt.events.length, firstTryCorrect:attempt.events.filter(e=>e.actions[0]==='correct').length,
    finalCorrect:attempt.events.filter(e=>e.actions.at(-1)==='correct').length,
    supports:attempt.events.reduce((n,e)=>n+e.actions.filter(x=>x==='support').length,0)};
}
export function project(data, id, version=1, perspective='teacher') {
  check(['teacher','device'].includes(perspective),'Perspectiva inválida');
  const {tasks,accepted} = validate(data); const task=tasks.get(`${id}@${version}`); check(task,'Tarea desconocida');
  const rows=task.recipientProfileIds.map(profile=>{
    const matching=data.attempts.filter(a=>a.assignmentId===id && a.assignmentVersion===version && a.profileId===profile);
    const received=matching.filter(a=>accepted.has(a.id));
    const visible=(perspective==='teacher'?received:matching).map(a=>({...a,evidence:evidence(a),received:accepted.has(a.id)}));
    const status=perspective==='teacher' ? (received.length?'Informe recibido':'Sin informe recibido') :
      matching.some(a=>a.completedAt!==null && !accepted.has(a.id))?'Cierre local sin acuse':
      matching.some(a=>a.completedAt===null)?'Inicio local sin cierre':received.length?'Informe recibido':'Sin evidencia en esta muestra';
    return {profile,status,receivedCount:received.length,attempts:visible};
  });
  return {task,perspective,rows,receivedProfiles:rows.filter(r=>r.receivedCount>0).length,denominator:rows.length,
    receivedAttempts:rows.reduce((n,r)=>n+r.receivedCount,0)};
}
