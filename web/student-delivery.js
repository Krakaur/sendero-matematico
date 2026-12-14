import {cardAllows, classroomUseStatus, deliveryStatus, pendingStudentRecords} from './classroom.js';

const escape = value => String(value).replace(/[&<>"']/g, char =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[char]);

export function studentDeliverySummary(state) {
  const link = state.classroom;
  const features=link?.capabilitiesAt && link.capabilities;
  const capabilities={sessions:null,retos:'use-v1',rounds:'rounds-v1',usage:'use-v1',projects:'projects',multiplayer:'multiplayer'};
  return Object.fromEntries(Object.entries(capabilities).map(([kind,required])=>[
    kind, required && Array.isArray(features) && !features.includes(required) ? 0 : pendingStudentRecords(state,kind).length
  ]));
}

export function roundReviewHTML(state){
  const rows=pendingStudentRecords(state,'rounds',{reviewOnly:true});
  if(!rows.length)return '';
  const count=rows.length===1?'Una ronda requiere revisión en el dispositivo':rows.length+' rondas requieren revisión en el dispositivo';
  return '<details class="student-delivery"><summary>'+count+'</summary><p>Las rondas se conservan aquí. El aula podrá recibirlas cuando se pueda leer su contenido.</p><ul>'+
    rows.map(r=>'<li>Río rápido · '+escape(r.id ?? 'sin identificador')+'</li>').join('')+'</ul></details>';
}

export function deliveryControlHTML(state, kind, record) {
  if (!record || !state.classroom || state.classroom.role !== 'student') return '';
  if (record.assignment && record.assignment.classId !== state.classroom.classId) return '';
  if(!cardAllows(state.classroom.cardAccess,record))return '<div class="student-delivery" data-delivery-kind="'+escape(kind)+'" data-delivery-id="'+escape(record.id)+'"><p role="status">Guardada en este equipo. Tu tarjeta no estaba activa cuando empezaste esta partida. Si vas a seguir jugando aquí, pide tu tarjeta de regreso.</p></div>';
  let status;
  if (kind === 'sessions') {
    const session = deliveryStatus(state, record);
    status = {stage: session.stage === 'acknowledged' ? 'acknowledged' : 'pending',
      receivedAt: session.confirmation?.receivedAt};
  } else status = classroomUseStatus(state, kind, record.id);
  if(status.stage==='local_review')return '<div class="student-delivery" role="status">Esta ronda requiere revisión en el dispositivo. Se conserva aquí.</div>';
  const confirmed = status.stage === 'acknowledged';
  const rejected = status.stage === 'rejected';
  const label = confirmed ? (kind === 'retos' ? 'Reto recibido por el aula' : 'Tarea recibida por el aula') +
    (status.receivedAt ? ' · ' + new Date(status.receivedAt).toLocaleString('es-MX') : '') :
    rejected ? 'El aula rechazó este registro. Se conserva en el dispositivo.' :
    state.classroom.enabled ? 'Guardada aquí. El aula todavía no ha confirmado que la recibió.' : 'Guardada aquí. La conexión con el aula está en pausa.';
  const action = !confirmed && state.classroom.enabled
    ? '<button type="button" class="secondary" data-send-record="' + escape(record.id) +
      '" data-send-kind="' + kind + '">' + (rejected ? 'Reintentar envío' : kind === 'retos' ? 'Enviar reto' : 'Enviar tarea') + '</button>' : '';
  return '<div class="student-delivery" data-delivery-kind="' + kind + '" data-delivery-id="' +
    escape(record.id) + '"><p role="status">' + escape(label) + '</p>' + action + '</div>';
}
