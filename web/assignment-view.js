import {interpolarInterfaz} from './interfaz-html.js';
import {assignmentView as textoUI, assignmentViewHTML as rotulosUI} from './interfaz-es-aula.js';
import {spanishError} from './spanish-error.js';
import {REASONING_SUPPORT_FAMILIES,reasoningScaffoldHTML,reasoningFeedbackHTML} from './reasoning-support.js';
import {REASONING_C9_FAMILIES} from './reasoning-c9.js';
import {buildTaskPreview,taskPreviewHTML} from './task-preview.js';
import {equivalent} from './assignments.js';
import {WORKSHOP_NAMES} from './assigned-workshop.js';
import {workshopEvidenceHTML} from './assigned-workshop-view.js';
import {SCHEMA,validateReport} from './core.js';
import {deliveryStatus} from './classroom.js';
import {TASK_SCHEMA,isAssignedTask,latestTasks,assignmentRows,assignmentKey,assignmentMatches,taskDescription,assignedEvidence,sessionKey} from './assignments.js';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function taskListHTML(state,teacher=false) {
  const tasks=latestTasks(state.classroom?.tasks||[]);
  if(!tasks.length)return '';
  return `<h3>${rotulosUI.tareasDelAula}</h3>`+tasks.map(t=>`<div class="session-row"><div><strong>${esc(t.title)}</strong><p>${isAssignedTask(t)?interpolarInterfaz(rotulosUI.version, `${esc(taskDescription(t))}`, `${t.version}`, `${t.contentId==='game-round'?rotulosUI.juegoConTiempoYRivalesSeRegistranAciertos:interpolarInterfaz(rotulosUI.sinCronometroNiAdaptacion, `${t.contentId==='workshop-fixed-project'?rotulosUI.unTallerDosConstruccionesYUnaEleccion:t.completionRule.count+rotulosUI.respuestas}`)}`):rotulosUI.practicaAnteriorSinVersionNiAtribucionVerificable}</p></div>${teacher?'':`<button class="secondary" ${isAssignedTask(t)?`data-assignment="${esc(t.id)}" data-version="${t.version}"`:`data-trail="${esc(t.trail)}"`}>${t.contentId==='game-round'?rotulosUI.alRio:isAssignedTask(t)?rotulosUI.abrirTarea:rotulosUI.practicaLibre}</button>${t.contentId==='game-round'?`<p class="micro assigned-data-notice">${rotulosUI.cadaRondaTerminadaSeComparteConTuDocente}</p>`:isAssignedTask(t)?`<p class="micro assigned-data-notice">${rotulosUI.estaTareaSeCompartiraConTuDocenteCuando}</p>`:''}`}</div>`).join('');
}
export function legacyTaskFromForm(form,uid) {return {id:uid(),title:String(form.get('title')||'').trim(),trail:String(form.get('trail')||'')};}
function legacyTaskFormHTML() {return `<form id="class-task-legacy" class="profile-form"><h3>${rotulosUI.practicaOrientativa}</h3><p>${rotulosUI.recomiendaUnaRutaSeConservaElSeguimientoGeneral}</p><label>${rotulosUI.tituloDeLaOrientacion}<input name="title" maxlength="100" required></label><label>${rotulosUI.rutaRecomendada}<select name="trail"><option value="suma">${rotulosUI.sumas}</option><option value="resta">${rotulosUI.restas}</option><option value="multi">${rotulosUI.multiplicacionLibre}</option><option value="tablas20">${rotulosUI.tablasAmpliadas}</option><option value="razonar">${rotulosUI.razonamiento}</option></select></label><button class="secondary">${rotulosUI.publicarOrientacionSinSeguimientoPorTarea}</button></form>`;}
export function taskFormHTML(state) {
  const link=state.classroom,legacy=`<details class="legacy-task-orientation"><summary>${rotulosUI.orientacionLibreSinSeguimientoPorTarea}</summary>${legacyTaskFormHTML()}</details>`;
  if(!link?.capabilities?.includes('assignments-v2'))return `<p>${rotulosUI.conectaElAulaParaComprobarSiElServidor}</p>`+legacy;
  const tasks=latestTasks(link.tasks||[]).filter(isAssignedTask),profiles=[...new Set((link.students||[]).map(s=>s.profile).filter(Boolean))];
  const options=[['multiply-fixed-table',textoUI.multiplicacionTablaFija112]];
  if(link.capabilities.includes('assignments-reasoning-v1'))options.push(['represent-fixed-pack','Representar situaciones · contenido v1']);
  if(link.capabilities.includes('assignments-arithmetic-v1'))options.push(['arithmetic-suma','Sumas: paquete fijo'],['arithmetic-resta','Restas: paquete fijo'],['arithmetic-division',textoUI.divisionPaqueteFijo],['arithmetic-tablas20','Tablas ampliadas: tabla fija (1–20)']);
  if(link.capabilities.includes('assignments-reasoning-expanded-v1'))options.push(['reasoning-dos_pasos',textoUI.dosPasosGruposYRetiradaContenidoV1],['reasoning-dato_faltante',textoUI.informacionFaltanteCantidadPorGrupoContenidoV1]);
  if(link.capabilities.includes('assignments-reasoning-expanded-v2'))for(const f of REASONING_C9_FAMILIES)options.push(['reasoning-v2-'+f.id,f.name+' · contenido v2']);
  if(link.capabilities.includes('assignments-reasoning-supported-v1'))for(const f of REASONING_SUPPORT_FAMILIES)options.push(['supported-'+f.id,f.name+' · apoyos optativos · contenido apoyado v1']);
  if(link.capabilities.includes('assignments-workshops-v1'))for(const [key,name]of Object.entries(WORKSHOP_NAMES))options.push(['workshop-'+key,'Taller: '+name]);
  const gameModes=link.capabilities.includes('assignments-game-round-v1');
  return `<form id="class-task" class="profile-form teacher-task-form"><h3>${rotulosUI.asignarUnaPracticaConSeguimiento}</h3><p>${rotulosUI.eligeElContenidoYLosDestinatariosRevisaExactamente}</p><label>${rotulosUI.nuevaTareaORevision}<select name="revision"><option value="">${rotulosUI.crearOtraTarea}</option>${tasks.map(t=>`<option value="${esc(t.id)}">${interpolarInterfaz(rotulosUI.nuevaVersionDeActual, `${esc(t.title)}`, `${t.version}`)}</option>`).join('')}</select></label><label>${rotulosUI.titulo}<input name="title" maxlength="100" required></label><label>${rotulosUI.contenido}<select name="content">${options.map(([id,label])=>`<option value="${esc(id)}">${esc(label)}</option>`).join('')}</select></label>${gameModes?`<label data-task-field="mode" style="display:grid">${rotulosUI.modoDeJuego}<select name="mode"><option value="guided">${rotulosUI.practicaGuiada8RetosSinRelojNiRivales}</option><option value="tiempo">${rotulosUI.rioRapidoRondaDe60Segundos}</option><option value="meta">${rotulosUI.carreraALaMeta12Puntos}</option></select></label>`:''}<label data-task-field="reasoning" style="display:none">${rotulosUI.nivelDeRepresentacion}<select name="level"><option>1</option><option>2</option></select></label><label data-task-field="arithmetic" style="display:none">${rotulosUI.tamanoDeLosNumeros}<select name="arithmeticLevel"><option>1</option><option>2</option><option>3</option><option>4</option></select></label><label data-task-field="workshop" style="display:none">${rotulosUI.nivelDelTaller}<select name="workshopLevel"><option>1</option><option>2</option><option>3</option><option>4</option></select></label><label data-task-field="expanded" style="display:none">${rotulosUI.nivelDelPaqueteV1}<select name="expandedLevel"><option>2</option><option>3</option><option>4</option></select></label><label data-task-field="c9" style="display:none">${rotulosUI.nivelFijoDelCatalogoV2}<select name="c9Level" disabled><option>2</option></select></label><label data-task-field="supported" style="display:none">${rotulosUI.nivelFijoDelContenidoApoyado}<select name="supportedLevel" disabled><option>2</option></select></label><label data-task-field="variant" style="display:none">${rotulosUI.varianteFija}<select name="variant"><option>1</option><option>2</option></select></label><label data-task-field="count" style="display:none">${rotulosUI.numeroDeRetos}<select name="count"><option>4</option><option>6</option><option>8</option></select></label><label data-task-field="table"><span id="task-table-label">${rotulosUI.tabla112}</span><input name="table" type="number" min="1" max="12" value="2" required></label><fieldset class="task-recipients"><legend>${rotulosUI.destinatariosDeEstaVersion}</legend>${profiles.length?profiles.map(p=>`<label><input type="checkbox" name="recipient" value="${esc(p)}" checked> Perfil ${esc(p)}</label>`).join(''):`<p>${rotulosUI.losEstudiantesDebenVincularSuInvitacionYConectar}</p>`}</fieldset><p id="task-content-condition" class="micro"></p><p class="micro">${rotulosUI.cadaRevisionConservaLasVersionesAnterioresEstasTareas}</p><div class="task-publish-actions"><button type="button" class="secondary" data-task-preview aria-describedby="task-preview-status" ${profiles.length?'':'disabled'}>${rotulosUI.vistaPreviaAntesDePublicar}</button><button type="submit" class="primary" data-task-publish aria-describedby="task-preview-status" disabled>${rotulosUI.publicarEstaVersion}</button></div><p id="task-preview-status" role="status">${rotulosUI.laVistaPreviaNoPublicaNiEnviaDatos}</p><section id="task-preview" tabindex="-1" aria-label="${rotulosUI.vistaPreviaDocente}" hidden></section></form>${legacy}`;
}
export function taskFromForm(form,link,uid,at=new Date().toISOString()) {
  const previous=(link.tasks||[]).filter(t=>isAssignedTask(t)&&t.classId===link.classId&&t.id===form.get('revision')).sort((a,b)=>b.version-a.version)[0];
  const content=String(form.get('content')||''),c9=content.startsWith('reasoning-v2-'),supported=content.startsWith('supported-'),workshop=content.startsWith('workshop-'),expanded=!c9&&content.startsWith('reasoning-'),reasoning=content==='represent-fixed-pack',arithmetic=content.startsWith('arithmetic-');
  const catalog=supported?REASONING_SUPPORT_FAMILIES.find(f=>f.id===content.slice(10)):c9?REASONING_C9_FAMILIES.find(f=>f.id===content.slice(13)):null;
  if((c9||supported)&&!catalog)throw Error(textoUI.familiaDeRazonamientoNoCompatibleConElContenido);
  const trail=arithmetic?content.slice(11):reasoning||expanded||c9||supported||workshop?'razonar':'multi';
  const parameters=workshop?{project:content.slice(9),level:Number(form.get('workshopLevel')),variant:Number(form.get('variant'))}:c9||supported?{family:catalog.id,level:catalog.level,variant:Number(form.get('variant'))}:expanded?{family:content.slice(10),level:Number(form.get('expandedLevel')),variant:Number(form.get('variant'))}:reasoning?{level:Number(form.get('level'))}:arithmetic&&trail!=='tablas20'?{level:Number(form.get('arithmeticLevel'))}:{table:Number(form.get('table'))};
  const mode=String(form.get('mode')||'guided');
  if(['tiempo','meta'].includes(mode)){
   if(!(content==='multiply-fixed-table'||arithmetic))throw Error(textoUI.elModoDeJuegoSoloEstaDisponiblePara);
   const gameParameters=['suma','resta','division'].includes(trail)?{mode,level:Number(form.get('arithmeticLevel'))}:{mode,table:Number(form.get('table'))};
   return {schema:TASK_SCHEMA,classId:link.classId,id:previous?.id||uid(),version:previous?previous.version+1:1,title:String(form.get('title')||'').trim(),trail,contentId:'game-round',contentVersion:1,parameters:gameParameters,completionRule:mode==='tiempo'?{kind:'timed_round',seconds:60}:{kind:'correct_items',count:12},recipientProfileIds:form.getAll('recipient').map(String),assignedAt:at};
  }
  return {schema:TASK_SCHEMA,classId:link.classId,id:previous?.id||uid(),version:previous?previous.version+1:1,title:String(form.get('title')||'').trim(),trail,contentId:supported?'reasoning-supported-pack':workshop?'workshop-fixed-project':expanded||c9?'reasoning-fixed-pack':arithmetic?'arithmetic-fixed-pack':reasoning?'represent-fixed-pack':'multiply-fixed-table',contentVersion:c9?2:1,parameters,completionRule:{kind:workshop?'reviewed_project':'answered_items',count:workshop?1:expanded||c9||supported?4:reasoning||arithmetic?Number(form.get('count')):8},recipientProfileIds:form.getAll('recipient'),assignedAt:at};
}
function reasoningScope(s){
 const t=s.assignment;if(t?.contentId!=='reasoning-fixed-pack')return '';
 if(t.contentVersion===2)return interpolarInterfaz(textoUI.nivelFijoDelCatalogoNoDificultadCalibradaCuatroSituaciones, `${REASONING_C9_FAMILIES.find(f=>f.id===t.parameters.family)?.description||textoUI.familiaDeRazonamientoV2}`);
 return t.parameters.family==='dos_pasos'?textoUI.coberturaAcotadaTotalDeGruposYRetiradaResolverComo:textoUI.coberturaAcotadaFaltaLaCantidadPorGrupoCambiarNumeros;
}
function supportedEpisodeHTML(entry,transport){
 const s=entry.session,e=entry.evidence,c=entry.confirmation;
 const source=!c?textoUI.sinConstanciaDeRecepcionEnEsteDispositivo:c.source==='manual-file'?interpolarInterfaz(textoUI.archivoImportadoIdentidadYCatalogoNoVerificadosPorLa, `${c.confirmedAt||c.receivedAt}`):c.source==='server-acknowledgement'?`Acuse de entrega: ${c.receivedAt||c.confirmedAt}.`:interpolarInterfaz(textoUI.consultaDelServidorNoEsLaPrimeraFechaDe, `${c.confirmedAt||c.receivedAt}`);
 const eventText=(q,event)=>event.type==='scaffold'?`Apoyo visual solicitado: ${event.scaffoldId}, v${event.scaffoldVersion}; fuente ${event.sourceBankVersion}.`:event.type==='feedback'?interpolarInterfaz(textoUI.orientacionSolicitadaSobreLaEleccionVEstaEtiquetaIdentifica, `${q.labels[event.correctedChoice]}`, `${event.feedbackVersion}`):event.type==='hint'?'Pista solicitada.':event.type==='solution'?textoUI.solucionSolicitadaYMostrada:`${event.type==='correct'?'Acierto':'Error'}: ${q.labels[event.value]}.`;
 return `<details><summary>Intento ${esc(s.id)} · razonamiento con apoyos optativos</summary><p>Respondidos: ${e.answered}/${s.questions.length}; primer acierto: ${e.first}/${e.answered}; primero sin apoyo: ${e.independent}/${e.answered}; acierto final: ${e.final}/${e.answered}.</p><p>${interpolarInterfaz(rotulosUI.itemsConPistaConSolucionConApoyoVisualCon, `${e.hints}`, `${e.answered}`, `${e.solutions}`, `${e.answered}`, `${e.scaffolds}`, `${e.answered}`, `${e.feedbackItems}`, `${e.answered}`, `${e.feedbackRequests}`)}</p><p>Cierre declarado: ${esc(s.completedAt)}. ${esc(source)}</p>${transport}<p class="micro">${rotulosUI.contenidoApoyadoV1Interaccion6LaPistaEl}</p><ol>${s.questions.map(q=>`<li><strong>${esc(q.prompt)}</strong><ol>${q.events.map(event=>`<li>${esc(eventText(q,event))}${event.text?`<details><summary>${rotulosUI.textoPresentadoYConservado}</summary><p>${esc(event.text).replaceAll('\n','<br>')}</p></details>`:''}</li>`).join('')}</ol>${q.events.some(event=>event.type==='scaffold')?`<details><summary>${rotulosUI.reconstruirElApoyoSolicitado}</summary>${reasoningScaffoldHTML(q,q.events)}</details>`:''}${reasoningFeedbackHTML(q,q.events)}<p>${interpolarInterfaz(rotulosUI.respuestaEditorialEsperada, `${esc(q.labels[q.answer])}`)}</p>${q.reflection?.trim()?`<p>${interpolarInterfaz(rotulosUI.notaPropiaSinCalificacionAutomatica, `${esc(q.reflection)}`)}</p>`:`<p>${rotulosUI.sinNotaOpcionalRegistrada}</p>`}</li>`).join('')}</ol><p>${rotulosUI.revisarQueDatosSeRelacionaronYQueCambio}</p></details>`;
}
function episodeHTML(entry,delivery=null) {
  const s=entry.session,e=entry.evidence,c=entry.confirmation;
  const representation=s.taskProtocol===3&&['represent-fixed-pack','reasoning-fixed-pack'].includes(s.assignment?.contentId);
  const transport=delivery?`<p class="micro">${delivery.stage==='acknowledged'?rotulosUI.acuseDelServidorGuardadoEnEsteDispositivo:delivery.stage==='send_attempted'?rotulosUI.seIntentoEnviarLaPartidaElAulaTodavia:rotulosUI.cierreLocalTodaviaSinIntentoDeEnvioRegistrado}${delivery.attempt?interpolarInterfaz(rotulosUI.intentosDeEnvioRegistradosUltimo, `${delivery.attempt.attemptCount}`, `${esc(delivery.attempt.lastAttemptAt)}`):''}</p>`:'';
  if(s.taskProtocol===6)return supportedEpisodeHTML(entry,transport);
  if(s.taskProtocol===5)return `<details><summary>Intento ${esc(s.id)} · taller con tres fases</summary><p>Cierre declarado por dispositivo: ${esc(s.completedAt)}. ${c?interpolarInterfaz(rotulosUI.recepcion, `${esc(c.receivedAt||c.confirmedAt)}`, `${c.source==='manual-file'?rotulosUI.archivoImportadoIdentidadYCatalogoNoVerificados:c.source==='server-acknowledgement'?rotulosUI.acuseDeEstaEntrega:rotulosUI.presenciaComprobadaAlConsultarElServidorNoPrimera}`):rotulosUI.sinAcuseEnEsteDispositivo}</p>${transport}${workshopEvidenceHTML(s)}</details>`;
  const names={wrong:'error',correct:'acierto',hint:'pista solicitada',solution:s.taskProtocol===3?textoUI.solucionSolicitadaYMostrada2:textoUI.solucionMostradaAutomaticamente};
  return `<details><summary>Intento ${esc(s.id)} · ${e.first}/${e.answered} aciertos iniciales</summary><p>Respondidos: ${e.answered}/${s.questions.length} · aciertos finales: ${e.final}/${e.answered} · aciertos a la primera sin apoyo: ${e.independent}/${e.answered} · pistas: ${e.hints} · soluciones mostradas: ${e.solutions}.</p><p class="micro">Cierre declarado por dispositivo: ${esc(s.completedAt)}. ${c?interpolarInterfaz(rotulosUI.recepcion, `${esc(c.receivedAt||c.confirmedAt)}`, `${c.source==='manual-file'?rotulosUI.archivoImportadoIdentidadYCatalogoNoVerificados:c.source==='server-acknowledgement'?rotulosUI.acuseDelServidorDeEstaEntrega:rotulosUI.presenciaComprobadaAlConsultarElServidorNoFecha}`):rotulosUI.sinAcuseEnEsteDispositivo}</p>${transport}${reasoningScope(s)?`<p class="micro">${esc(reasoningScope(s))}</p>`:''}<ol>${s.questions.map(q=>`<li><strong>${esc(representation?q.prompt:`${q.a} ${s.trail==='suma'?'+':s.trail==='resta'?'−':'×'} ${q.b}`)}</strong>: ${q.events.map(ev=>`${names[ev.type]}${ev.value!==undefined?' '+(representation?(q.labels?.[ev.value]??ev.value):ev.value):''}`).map(esc).join(' → ')}. ${representation?rotulosUI.representacionEsperada:rotulosUI.respuestaEsperada}: ${esc(representation?(q.labels?.[q.answer]??q.answer):q.answer)}.${q.reflection?.trim()?`<p>${interpolarInterfaz(rotulosUI.explicacionPropiaSinCalificacionAutomatica, `${esc(q.reflection)}`)}</p>`:s.taskProtocol===3?`<p>${rotulosUI.sinExplicacionPropiaRegistradaEraOpcional}</p>`:''}</li>`).join('')}</ol><p class="micro">${s.taskProtocol===3?rotulosUI.interaccion3PistasYSolucionesSoloAlSolicitarlas:s.taskProtocol===4?rotulosUI.interaccion4PaqueteAritmeticoFijoDeLongitudDeclarada:s.taskProtocol===2?rotulosUI.interaccion2ElUltimoRetoPermiteCorregirO:rotulosUI.interaccion1HistoricaElUltimoRetoCerrabaAl} No comparar protocolos como condiciones equivalentes.</p><p>${rotulosUI.paraObservarPideExplicarUnErrorConcretoO}</p></details>`;
}
function unmatchedAttemptsHTML(sessions,confirmations,teacher){
  if(!sessions.length)return '';
  return `<section class="unmatched-assignments"><h3>${rotulosUI.intentosFueraDelCatalogoDisponible}</h3><p>${rotulosUI.catalogoYDestinatarioNoVerificadosEnEstaConsulta}</p>${sessions.map(s=>{
    try{
      validateReport({schema:SCHEMA,profile:s.profile,sessions:[s]});
      const saved=confirmations[sessionKey(s)],at=saved?.receivedAt||saved?.confirmedAt;
      const confirmation=saved&&saved.classId===s.assignment.classId&&saved.profile===s.profile&&['manual-file','server-read','client-observed-server-read','server-acknowledgement'].includes(saved.source)&&typeof at==='string'&&Number.isFinite(Date.parse(at))?saved:null;
      return `<article><h4>${interpolarInterfaz(rotulosUI.perfilVersionDeclarada, `${esc(s.profile)}`, `${esc(s.assignment.title)}`, `${s.assignmentVersion}`)}</h4><p>${interpolarInterfaz(rotulosUI.versionGuardadaDeLaTareaAulaLaValidacionDe, `${esc(s.assignment.classId)}`, `${esc(taskDescription(s.assignment))}`, `${teacher?rotulosUI.registroDisponibleEnEsteDispositivoDocenteSoloSe:rotulosUI.cierreDisponibleEnEstePerfilYDispositivoSin}`)}</p>${episodeHTML({session:s,evidence:assignedEvidence(s),confirmation})}</article>`;
    }catch(error){return `<p>${interpolarInterfaz(rotulosUI.hayUnRegistroConservadoCuyoFormatoOContenidoNo, `${esc(error.message)}`)}</p>`;}
  }).join('')}</section>`;
}
function profileCardHTML(task,row,state,teacher){
 const sources={manual:0,server:0,ack:0,local:0};
 for(const a of row.attempts){const source=a.confirmation?.source;if(source==='manual-file')sources.manual++;else if(source==='server-acknowledgement')sources.ack++;else if(['server-read','client-observed-server-read'].includes(source))sources.server++;else sources.local++;}
 const origin=[sources.manual?`${sources.manual} por archivo importado`:null,sources.server?`${sources.server} comprobados al consultar el servidor`:null,sources.ack?`${sources.ack} con acuse de entrega`:null,sources.local?interpolarInterfaz(textoUI.sinConstanciaDeRecepcionInterpretable, `${sources.local}`):null].filter(Boolean).join('; ');
 return `<article class="assignment-profile-card"><h4>Perfil ${esc(row.profile)}</h4><p class="assignment-profile-status">${esc(row.status)}</p><p>${interpolarInterfaz(rotulosUI.intentosRecibidosCierresVisibles, `${row.confirmed}`, `${row.attempts.length}`)}</p>${origin?`<p class="micro">Procedencia: ${esc(origin)}.</p>`:''}<p class="micro">${task.contentId==='workshop-fixed-project'?rotulosUI.porCierreDosConstruccionesYUnaFaseDe:interpolarInterfaz(rotulosUI.respuestasPorCierreAciertosInicialesYFinalesSeMantienen, `${task.completionRule.count}`)}</p>${row.attempts.length?`<details class="assignment-profile-detail"><summary>${interpolarInterfaz(rotulosUI.verEvidenciaDePerfilVersion, `${esc(row.profile)}`, `${task.version}`)}</summary><p>${interpolarInterfaz(rotulosUI.perfilTareaVersion, `${esc(task.title)}`, `${esc(taskDescription(task))}`, `${esc(row.profile)}`, `${esc(task.id)}`, `${task.version}`)}</p>${row.attempts.map(entry=>episodeHTML(entry,teacher?null:deliveryStatus(state,entry.session))).join('')}</details>`:`<p>${rotulosUI.sinEvidenciaParaInterpretarComprobarConElEstudiante}</p>`}</article>`;
}
export function assignmentReportHTML(state,teacher=false) {
 const all=(state.classroom?.tasks||[]).filter(isAssignedTask),sessions=teacher?(state.teacher||[]):(state.sessions||[]),confirmations=teacher?(state.teacherConfirmations||{}):(state.classroom?.confirmations||{});
 const tasks=teacher?all:all.filter(t=>t.recipientProfileIds.includes(state.profile));
 const legacy=sessions.filter(s=>!s.assignment).length,unmatchedSessions=sessions.filter(s=>s.assignment&&!tasks.some(t=>assignmentMatches(s,t)&&t.recipientProfileIds.includes(s.profile)));
 if(!tasks.length&&!legacy&&!unmatchedSessions.length)return '';
 return `<section class="panel assignment-report-c9" id="assignment-report"><h2>${rotulosUI.seguimientoPorTareaYVersion}</h2><p>${teacher?rotulosUI.aquiConstanInformesDisponiblesEnEsteDispositivoDesde:rotulosUI.tuCierreLocalYElAcuseDelServidor}</p><p class="micro">${rotulosUI.cadaPerfilTieneUnResumenYSuEvidencia}</p>${tasks.map(task=>{
  const rows=assignmentRows(task,sessions,confirmations,teacher?'teacher':'student',state.current),n=rows.filter(r=>r.confirmed>0).length;
  return `<details open class="assignment-task-group"><summary>${interpolarInterfaz(rotulosUI.version, `${esc(task.title)}`, `${task.version}`, `${esc(taskDescription(task))}`)}</summary><p class="micro">${esc(task.id)} · ${teacher?interpolarInterfaz(rotulosUI.perfilesConInformeRecibidoUniversoDestinatariosDeEstaVersion, `${n}`, `${rows.length}`):rotulosUI.tuEntregaEnEstaVersionEstaVistaSolo}</p><div class="assignment-profile-grid">${rows.map(row=>profileCardHTML(task,row,state,teacher)).join('')}</div></details>`;
 }).join('')}${unmatchedAttemptsHTML(unmatchedSessions,confirmations,teacher)}<p class="micro">${interpolarInterfaz(rotulosUI.partidasLibresOAnterioresSinAsignacionVerificablePartidasCon, `${legacy}`, `${unmatchedSessions.length}`)}</p><p class="micro">${rotulosUI.laConfirmacionIndicaQueSeRecibioElTrabajo}</p></section>`;
}
function previousTask(form,link){
 const revision=String(form.get('revision')||'');
 const task=(link.tasks||[]).filter(t=>isAssignedTask(t)&&t.classId===link.classId&&t.id===revision).sort((a,b)=>b.version-a.version)[0]||null;
 if(revision&&!task)throw Error(textoUI.laVersionAnteriorYaNoEstaDisponibleActualiza);
 return task;
}
function checkDraftContext(task,link){
 const required=task.contentId==='reasoning-supported-pack'?'assignments-reasoning-supported-v1':task.contentId==='reasoning-fixed-pack'?`assignments-reasoning-expanded-v${task.contentVersion}`:task.contentId==='workshop-fixed-project'?'assignments-workshops-v1':task.contentId==='arithmetic-fixed-pack'?'assignments-arithmetic-v1':task.contentId==='represent-fixed-pack'?'assignments-reasoning-v1':'assignments-v2';
 if(!link?.capabilities?.includes('assignments-v2')||!link.capabilities.includes(required))throw Error(textoUI.elAulaNoConfirmaCompatibilidadConEsteContenido);
 const enrolled=new Set((link.students||[]).map(s=>s.profile));
 if(task.recipientProfileIds.some(id=>!enrolled.has(id)))throw Error(textoUI.hayDestinatariosQueYaNoFiguranEnEl);
}
export function createTaskDraftController(link,uid,clock=()=>new Date().toISOString()){
 let pending=null;
 const normalize=(form,currentLink,id,at)=>{const previous=previousTask(form,currentLink),task=taskFromForm(form,currentLink,()=>id,at);checkDraftContext(task,currentLink);return buildTaskPreview(task,previous);};
 return {
  preview(form,currentLink=link){pending=null;const p=normalize(form,currentLink,uid(),clock());pending=structuredClone(p);return structuredClone(p);},
  invalidate(){pending=null;},
  isReady(){return pending!==null;},
  taskForPublish(form,currentLink=link){
   if(!pending)throw Error(textoUI.abreLaVistaPreviaAntesDePublicarEsta);
   const current=normalize(form,currentLink,pending.task.id,pending.task.assignedAt);
   if(!equivalent(current.task,pending.task)||!equivalent(current.previous,pending.previous))throw Error(textoUI.laTareaOElAulaCambiaronDespuesDe);
   return structuredClone(pending.task);
  }
 };
}

export function bindTaskFields(root,context={}){
 const form=root.querySelector('#class-task');if(!form)return null;
 const controller=context.link?createTaskDraftController(context.link,context.uid||(()=>crypto.randomUUID()),context.clock):null;
 const preview=form.querySelector('#task-preview'),status=form.querySelector('#task-preview-status'),publish=form.querySelector('[data-task-publish]');
 const invalidate=()=>{form.dataset.taskDirty='true';controller?.invalidate();publish.disabled=true;preview.hidden=true;preview.innerHTML='';status.textContent=textoUI.laVistaPreviaNoPublicaNiEnviaDatosRevisalaDespuesDeCualquierCambio;};
 const update=()=>{
  const kind=form.elements.content.value,c9=kind.startsWith('reasoning-v2-'),supported=kind.startsWith('supported-'),arithmetic=['arithmetic-suma','arithmetic-resta','arithmetic-division'].includes(kind),reasoning=kind==='represent-fixed-pack',workshop=kind.startsWith('workshop-'),expanded=!c9&&kind.startsWith('reasoning-');
  for(const label of form.querySelectorAll('[data-task-field]')){const show={reasoning,arithmetic,workshop,expanded,c9,supported,variant:workshop||expanded||c9||supported,count:reasoning||kind.startsWith('arithmetic-'),table:!reasoning&&!arithmetic&&!workshop&&!expanded&&!c9&&!supported}[label.dataset.taskField];label.style.display=show?'grid':'none';for(const input of label.querySelectorAll('input,select'))input.disabled=!show;}
  const modeLabel=form.querySelector('[data-task-field="mode"]');
  if(modeLabel){const gameable=kind==='multiply-fixed-table'||kind.startsWith('arithmetic-');modeLabel.style.display=gameable?'grid':'none';form.elements.mode.disabled=!gameable;if(!gameable)form.elements.mode.value='guided';
   if(gameable&&form.elements.mode.value!=='guided'){const count=form.querySelector('[data-task-field="count"]');if(count){count.style.display='none';for(const input of count.querySelectorAll('select'))input.disabled=true;}}}
  form.elements.table.max=kind==='arithmetic-tablas20'?'20':'12';form.querySelector('#task-table-label').textContent=`Tabla (1–${form.elements.table.max})`;
  const levels=kind==='reasoning-dato_faltante'?['2']:['3','4'];for(const option of form.elements.expandedLevel.options)option.disabled=!levels.includes(option.value);if(!levels.includes(form.elements.expandedLevel.value))form.elements.expandedLevel.value=levels[0];
  const catalog=supported?REASONING_SUPPORT_FAMILIES.find(f=>f.id===kind.slice(10)):c9?REASONING_C9_FAMILIES.find(f=>f.id===kind.slice(13)):null;
  form.elements.c9Level.innerHTML=catalog?`<option value="${catalog.level}" selected>${catalog.level}</option>`:'<option>2</option>';form.elements.c9Level.disabled=true;
  if(form.elements.supportedLevel){form.elements.supportedLevel.innerHTML=catalog?`<option value="${catalog.level}" selected>${catalog.level}</option>`:'<option>2</option>';form.elements.supportedLevel.disabled=true;}
  form.querySelector('#task-content-condition').textContent=supported?interpolarInterfaz(textoUI.cuatroItemsApoyoVisualYOrientacionDeErroresSolo, `${catalog?.description||''}`):catalog?interpolarInterfaz(textoUI.cuatroItemsPorVarianteNivelFijoDelCatalogoNo, `${catalog.description}`, `${catalog.level}`):workshop?textoUI.unTallerConstruirElegirExplicacionComprobarOtraConstruccion:expanded?kind==='reasoning-dos_pasos'?textoUI.cuatroSituacionesTotalDeGruposYRetiradaLos:textoUI.cuatroSituacionesReconocerLaCantidadPorGrupoQue:kind==='multiply-fixed-table'?textoUI.ochoRetosDeUnaTablaDe1A:textoUI.paqueteDe46U8RetosBasta;
 };
 form.elements.content.addEventListener('change',update);form.elements.mode?.addEventListener('change',update);
 form.addEventListener('input',invalidate);form.addEventListener('change',invalidate);
 form.querySelector('[data-task-preview]').addEventListener('click',()=>{
  invalidate();if(form.reportValidity?.()===false)return;
  try{if(!controller)throw Error(textoUI.actualizaLaAplicacionParaRevisarYPublicarTareas);const value=controller.preview(new FormData(form));preview.innerHTML=taskPreviewHTML(value);preview.hidden=false;publish.disabled=false;status.textContent=textoUI.vistaPreviaListaPublicarEnviaraExactamenteEstaVersion;preview.focus({preventScroll:false});}
  catch(error){status.textContent=spanishError(error);}
 });
 update();return controller;
}
