import {rondasPorRevisar, studentDelivery as textoUI, studentDeliveryHTML as rotulosUI} from './interfaz-es-alumno.js';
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
  const count=escape(rondasPorRevisar(rows.length));
  return '<details class="student-delivery"><summary>'+count+`</summary><p>${rotulosUI.lasRondasSeConservanAquiElAulaPodra}</p><ul>`+
    rows.map(r=>("" + "<li>" + rotulosUI.rioRapido)+escape(r.id ?? textoUI.sinIdentificador)+'</li>').join('')+'</ul></details>';
}

export function deliveryControlHTML(state, kind, record) {
  if (!record || !state.classroom || state.classroom.role !== 'student') return '';
  if (record.assignment && record.assignment.classId !== state.classroom.classId) return '';
  if(!cardAllows(state.classroom.cardAccess,record))return '<div class="student-delivery" data-delivery-kind="'+escape(kind)+'" data-delivery-id="'+escape(record.id)+`"><p role="status">${rotulosUI.guardadaEnEsteEquipoTuTarjetaNoEstaba}</p></div>`;
  let status;
  if (kind === 'sessions') {
    const session = deliveryStatus(state, record);
    status = {stage: session.stage === 'acknowledged' ? 'acknowledged' : 'pending',
      receivedAt: session.confirmation?.receivedAt};
  } else status = classroomUseStatus(state, kind, record.id);
  if(status.stage==='local_review')return `<div class="student-delivery" role="status">${rotulosUI.estaRondaRequiereRevisionEnElDispositivoSe}</div>`;
  const confirmed = status.stage === 'acknowledged';
  const rejected = status.stage === 'rejected';
  const label = confirmed ? (kind === 'retos' ? textoUI.retoRecibidoPorElAula : textoUI.tareaRecibidaPorElAula) +
    (status.receivedAt ? ' · ' + new Date(status.receivedAt).toLocaleString('es-MX') : '') :
    rejected ? textoUI.elAulaRechazoEsteRegistroSeConservaEn :
    state.classroom.enabled ? textoUI.guardadaAquiElAulaTodaviaNoHaConfirmado : textoUI.guardadaAquiLaConexionConElAulaEsta;
  const action = !confirmed && state.classroom.enabled
    ? '<button type="button" class="secondary" data-send-record="' + escape(record.id) +
      '" data-send-kind="' + kind + '">' + (rejected ? rotulosUI.reintentarEnvio : kind === 'retos' ? rotulosUI.enviarReto : rotulosUI.enviarTarea) + '</button>' : '';
  return '<div class="student-delivery" data-delivery-kind="' + kind + '" data-delivery-id="' +
    escape(record.id) + '"><p role="status">' + escape(label) + '</p>' + action + '</div>';
}
