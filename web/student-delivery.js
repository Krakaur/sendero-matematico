import {classroomUseStatus, deliveryStatus} from './classroom.js';
import {useEvidence, validUsage} from './usage.js';

const escape = value => String(value).replace(/[&<>"']/g, char =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[char]);

export function studentDeliverySummary(state) {
  const link = state.classroom;
  const pendingSessions = (state.sessions || []).filter(s => s.assignment
    ? s.assignment.classId === link?.classId && deliveryStatus(state, s).stage !== 'acknowledged'
    : !link?.received?.includes(s.id)).length;
  const count = (records, kind) => records.filter(r =>
    classroomUseStatus(state, kind, r.id).stage === 'pending').length;
  return {
    sessions: pendingSessions,
    retos: count(useEvidence(state, 'retos').filter(r => !r.profile || r.profile === state.profile), 'retos'),
    usage: count(useEvidence(state, 'usage').filter(u => u.profile === state.profile && validUsage(u)), 'usage'),
    rounds: count((state.rounds || []).filter(r => r.profile === state.profile &&
      (!r.assignment || r.assignment.classId === link?.classId)), 'rounds'),
  };
}

export function deliveryControlHTML(state, kind, record) {
  if (!record || !state.classroom || state.classroom.role !== 'student') return '';
  if (record.assignment && record.assignment.classId !== state.classroom.classId) return '';
  let status;
  if (kind === 'sessions') {
    const session = deliveryStatus(state, record);
    status = {stage: session.stage === 'acknowledged' ? 'acknowledged' : 'pending',
      receivedAt: session.confirmation?.receivedAt};
  } else status = classroomUseStatus(state, kind, record.id);
  const confirmed = status.stage === 'acknowledged';
  const rejected = status.stage === 'rejected';
  const label = confirmed ? (kind === 'retos' ? 'Reto recibido por el aula' : 'Tarea recibida por el aula') +
    (status.receivedAt ? ' · ' + new Date(status.receivedAt).toLocaleString('es-MX') : '') :
    rejected ? 'El aula rechazó este registro. Se conserva en el dispositivo.' :
    state.classroom.enabled ? 'En este dispositivo. Pendiente de acuse del aula.' : 'En este dispositivo. Conexión del aula pausada.';
  const action = !confirmed && state.classroom.enabled
    ? '<button type="button" class="secondary" data-send-record="' + escape(record.id) +
      '" data-send-kind="' + kind + '">' + (rejected ? 'Reintentar envío' : kind === 'retos' ? 'Enviar reto' : 'Enviar tarea') + '</button>' : '';
  return '<div class="student-delivery" data-delivery-kind="' + kind + '" data-delivery-id="' +
    escape(record.id) + '"><p role="status">' + escape(label) + '</p>' + action + '</div>';
}
