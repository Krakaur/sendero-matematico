import {interpolarInterfaz} from './interfaz-html.js';
import {teachingInsights as textoUI, teachingInsightsHTML as rotulosUI} from './interfaz-es-aula.js';
import {questionText, optionWording, feedbackWording} from './spanish-ui.js';
import {reasoningScaffoldHTML} from './reasoning-support.js';
import {modelEvidenceText} from './workshop-view.js';
import {summarizeReconciliation} from './reconciliation.js';
import {assignmentKey, assignmentMatches, assignmentRows, assignedEvidence, equivalent, isAssignedTask, sessionKey, validateTasks} from './assignments.js';

// Read-only projection. Reconciliation invokes validateReport and validates replay
// before any observation below is counted. This module never fetches or saves.
export const TEACHING_INSIGHTS_SCHEMA = 'sendero.teaching-insights.v1';
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sourceNames = {received:'Consultado en servidor', imported:'Archivo importado', unverified:'Disponible sin constancia de transporte'};
const sourceOf = record => ['server-read','server-observed'].includes(record.provenance.source) ? 'received'
  : record.provenance.source === 'manual-import' ? 'imported' : 'unverified';
const metric = (numerator, denominator, unit, condition) => ({numerator, denominator, unit, condition});
const ratio = m => m.denominator ? `${m.numerator}/${m.denominator}` : 'Sin observaciones';
const sortText = (a,b) => String(a).localeCompare(String(b), 'es');
const conditions = protocol => ({
  1:textoUI.interaccion1HistoricaSolucionAutomaticaTrasErrorLaUltima,
  2:textoUI.interaccion2SolucionAutomaticaTrasErrorCierreExplicitoY,
  3:textoUI.interaccion3PistaYSolucionSoloAlSolicitarlasUna,
  4:textoUI.interaccion4PaqueteAritmeticoFijoSolucionAutomaticaTrasError,
  6:textoUI.interaccion6ApoyoVisualPistaOrientacionEspecificaYSolucion,
  5:textoUI.interaccion5DosConstruccionesDistintasYUnaEleccionDe,
}[protocol] || 'Condiciones no reconocidas');

function catalogOf(state) {
  const diagnostics = [], raw = state.classroom?.tasks ?? [];
  if (!Array.isArray(raw) || raw.length > 100) return {tasks:[], diagnostics:[{status:'invalid-catalog', reason:textoUI.catalogoAusenteDeFormatoCompatibleOSuperiorA100}]};
  const grouped = new Map();
  raw.forEach((item,index) => {
    try {
      const task = validateTasks([item])[0];
      if (!isAssignedTask(task)) { diagnostics.push({index,status:'legacy',reason:textoUI.orientacionHistoricaSinDestinatariosNiVersionVerificable}); return; }
      const key = assignmentKey(task);
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push({task,index});
    } catch (error) { diagnostics.push({index,status:'invalid',reason:error.message}); }
  });
  const tasks = [];
  for (const [key, entries] of grouped) {
    if (entries.some(entry => !equivalent(entry.task,entries[0].task))) {
      diagnostics.push({key,status:'conflicting',reason:textoUI.laMismaTareaYVersionTienenContratosDiferentesNo});
    } else {
      tasks.push(entries[0].task);
      entries.slice(1).forEach(entry => diagnostics.push({index:entry.index,key,status:'duplicate',reason:textoUI.copiaEquivalenteDelContratoOmitidaDelDenominador}));
    }
  }
  tasks.sort((a,b) => sortText(a.classId,b.classId) || sortText(a.id,b.id) || a.version-b.version);
  return {tasks,diagnostics};
}

function questionMetrics(entries) {
  const evidence = entries.map(record => assignedEvidence(record.sourceRecord));
  return questionMetricTotals(evidence,entries.length);
}
function questionMetricTotals(evidence,closures) {
  const sum = key => evidence.reduce((n,e) => n + (e[key]||0), 0), n = sum('answered');
  return {kind:'questions', closures,
    answered:n,
    first:metric(sum('first'),n,textoUI.itemsRespondidos,textoUI.elPrimerIntentoFueCorrectoAquiTambienSeCuentan),
    firstWithoutHelp:metric(sum('independent'),n,textoUI.itemsRespondidos,textoUI.elPrimerEventoDelItemEsUnaRespuestaCorrecta),
    final:metric(sum('final'),n,textoUI.itemsRespondidos,textoUI.ultimaRespuestaRegistradaCorrectaNoImplicaDesempenoIndependiente),
    hints:metric(sum('hints'),n,textoUI.itemsRespondidos,textoUI.itemsConPistaRegistradaComoMaximoUnoPorItem),
    solutions:metric(sum('solutions'),n,textoUI.itemsRespondidos,textoUI.preguntasEnLasQueSeMostroLaSolucionEl),
    scaffolds:metric(sum('scaffolds'),n,textoUI.itemsRespondidos,textoUI.itemsConApoyoVisualSolicitadoNoAcreditaLecturaNi),
    feedbackItems:metric(sum('feedbackItems'),n,textoUI.itemsRespondidos,textoUI.itemsConOrientacionEspecificaSolicitadaDespuesDeUnError),
    feedbackRequests:metric(sum('feedbackRequests'),n,textoUI.solicitudesItemsRespondidos,textoUI.puedeHaberVariasSolicitudesPorItemNoEsUn),
    reflections:metric(sum('reflections'),n,textoUI.itemsRespondidos,textoUI.notaOpcionalPresenteSuContenidoNoRecibeCalificacionAutomatica),
  };
}
function itemMetrics(records) {
  const items = new Map(), recordBySource = new Map(records.map(r=>[r.sourceRecord,r]));
  for (const {sourceRecord:s} of records) s.questions.forEach((q,index) => {
    const itemId = q.itemId || q.id || `item-${index+1}`, key = `${index}/${itemId}`;
    if (!items.has(key)) items.set(key,{itemId,position:index+1,prompt:stimulus(q,s),observations:[]});
    items.get(key).observations.push({profile:s.profile,sessionId:s.id,question:q,record:recordBySource.get(s)});
  });
  return [...items.values()].map(({observations,...item}) => ({...item,observations,
    profileCount:new Set(observations.map(o => o.profile)).size,
    metrics:questionMetricTotals(observations.map(({question:q}) => ({answered:1,
      first:Number(q.attempts[0]===q.answer),independent:Number(q.events[0]?.type==='correct'),
      final:Number(q.attempts.at(-1)===q.answer),scaffolds:Number(q.events.some(e=>e.type==='scaffold')),feedbackItems:Number(q.events.some(e=>e.type==='feedback')),feedbackRequests:q.events.filter(e=>e.type==='feedback').length,hints:Number(q.hint),solutions:Number(!!q.solutionShown),reflections:Number(!!q.reflection?.trim()),
    })),observations.length),
  }));
}
function constructionMetrics(entries) {
  const evidence = entries.map(record => assignedEvidence(record.sourceRecord)), n = evidence.length;
  const part = key => ({
    first:metric(evidence.filter(e => e[key].first === true).length,n,'construcciones',textoUI.primeraComprobacionCorrectaPuedeExistirAyudaPrevia),
    firstWithoutHelp:metric(evidence.filter(e => e[key].firstWithoutHint).length,n,'construcciones',textoUI.primeraComprobacionCorrectaSinPistaPreviaEnEsaFase),
    final:metric(evidence.filter(e => e[key].final === true).length,n,'construcciones',textoUI.ultimaComprobacionCorrectaDeEstaConstruccion),
    hints:metric(evidence.filter(e => e[key].hint).length,n,'construcciones','Construcciones con pista registrada en su fase.'),
    checks:evidence.reduce((sum,e) => sum+e[key].checks,0),
  });
  return {kind:'construction',closures:n,initial:part('initial'),probe:part('probe'),
    explanation:{
      first:metric(evidence.filter(e => e.explanation.first === true).length,n,textoUI.fasesDeEleccionDeExplicacion,textoUI.laPrimeraOpcionQueEligioCoincideConLaExplicacion),
      final:metric(evidence.filter(e => e.explanation.final === true).length,n,textoUI.fasesDeEleccionDeExplicacion,textoUI.laUltimaOpcionElegidaCorrespondeALaConstruccionCambiar),
      hints:metric(evidence.filter(e => e.explanation.hint).length,n,textoUI.fasesDeEleccionDeExplicacion,textoUI.fasesDeExplicacionConPistaRegistrada),
      choices:evidence.reduce((sum,e) => sum+e.explanation.attempts,0),
    },
    notes:metric(evidence.reduce((sum,e) => sum+e.notes,0),n,'cierres de taller',textoUI.notaOpcionalPresenteNoSeInfiereCalidadDeArgumentacion),
  };
}
function evidenceGroups(records) {
  const groups = new Map();
  for (const record of records) {
    const protocol = record.sourceRecord.taskProtocol, source = sourceOf(record), key = `${protocol}/${source}`;
    if (!groups.has(key)) groups.set(key,{key,protocol,source,sourceLabel:sourceNames[source],condition:conditions(protocol),records:[]});
    groups.get(key).records.push(record);
  }
  return [...groups.values()].sort((a,b) => a.protocol-b.protocol || sortText(a.source,b.source)).map(group => ({
    ...group, profileCount:new Set(group.records.map(r => r.profile)).size,
    metrics:group.protocol === 5 ? constructionMetrics(group.records) : questionMetrics(group.records),
    items:group.protocol === 5 ? [] : itemMetrics(group.records),
  }));
}
function suggestions(groups) {
  const result = [];
  for (const group of groups) {
    const m = group.metrics, add = (code,text) => result.push({code,protocol:group.protocol,source:group.source,text});
    if (m.kind === 'questions') {
      if (m.first.numerator < m.first.denominator) add('inspect-first',textoUI.revisarLosItemsCuyaPrimeraRespuestaFueIncorrectaY);
      if (m.final.numerator > m.first.numerator) add('inspect-revision',textoUI.compararLaRespuestaInicialYLaFinalJuntoCon);
      if (m.hints.numerator || m.solutions.numerator || m.scaffolds.numerator || m.feedbackItems.numerator) add('inspect-support',textoUI.examinarQueApoyoPrecedioALaRespuestaYProponer);
      if (!m.reflections.numerator) add('optional-explanation',textoUI.noHayNotasOpcionalesEnEsteConjuntoUnaConversacion);
    } else {
      if (m.initial.first.numerator !== m.initial.final.numerator || m.probe.first.numerator !== m.probe.final.numerator || m.explanation.first.numerator !== m.explanation.final.numerator)
        add('inspect-construction-revision',textoUI.compararLosModelosComprobadosYLasEleccionesEnOrden);
      if (m.initial.final.numerator < m.initial.final.denominator || m.probe.final.numerator < m.probe.final.denominator || m.explanation.final.numerator < m.explanation.final.denominator)
        add('inspect-construction',textoUI.revisarPorSeparadoLaPrimeraConstruccionLaSegundaConstruccion);
      add('compare-two-stimuli',textoUI.contrastarAmbosEstimulosYSusModelosLaSegundaConstruccion);
    }
    if (!result.some(r => r.protocol === group.protocol && r.source === group.source))
      add('deepen-explanation',textoUI.lasRespuestasObservadasPermitenSolicitarUnaExplicacionOUna);
  }
  return result;
}

export function teachingInsights(state = {}) {
  const reconciliation = summarizeReconciliation({teacher:state.teacher,teacherConfirmations:state.teacherConfirmations},true);
  const catalog = catalogOf(state), records = reconciliation.records.filter(r => r.sourceRecord.assignment);
  const matchedKeys = new Set(), tasks = catalog.tasks.map(task => {
    const matched = records.filter(r => task.recipientProfileIds.includes(r.profile) && assignmentMatches(r.sourceRecord,task));
    matched.forEach(r => matchedKeys.add(r.key));
    const bySession = new Map(matched.map(r => [sessionKey(r.sourceRecord),r]));
    // Student perspective exposes all admissible attempts; transport is classified
    // by validated reconciliation provenance, never by assignmentRows.confirmed.
    const profiles = assignmentRows(task,matched.map(r => r.sourceRecord),{},'student').map(row => {
      const attempts = row.attempts.map(a => bySession.get(sessionKey(a.session))), counts = {received:0,imported:0,unverified:0};
      attempts.forEach(r => counts[sourceOf(r)]++);
      return {profile:row.profile,attempts,counts,status:counts.received ? 'received' : counts.imported ? 'imported' : counts.unverified ? 'unverified' : 'missing'};
    });
    const n = profiles.length, count = fn => profiles.filter(fn).length, groups = evidenceGroups(matched);
    return {key:assignmentKey(task),task,profiles,groups,suggestions:suggestions(groups),
      priorVersions:catalog.tasks.filter(t => t.classId === task.classId && t.id === task.id && t.version < task.version).map(t => t.version),
      coverage:{denominator:n,unit:textoUI.perfilesDestinatariosDeEstaVersionNoPersonasVerificadas,
        visible:count(p => p.attempts.length > 0),received:count(p => p.counts.received > 0),imported:count(p => p.counts.imported > 0),
        unverified:count(p => p.counts.unverified > 0),missing:count(p => p.attempts.length === 0),
        withoutDocumentedTransport:count(p => p.counts.received === 0 && p.counts.imported === 0),
        partition:Object.fromEntries(['received','imported','unverified','missing'].map(k => [k,count(p => p.status === k)])),
        closures:matched.length,
      },
    };
  });
  const unmatched = records.filter(r => !matchedKeys.has(r.key)).map(record => ({record,
    reason:catalog.tasks.some(t => assignmentKey(t) === assignmentKey(record.sourceRecord.assignment))
      ? textoUI.losDatosGuardadosDeLaTareaODeSu : textoUI.noHayUnContratoCompatibleEnElCatalogoDisponible,
  }));
  return {schema:TEACHING_INSIGHTS_SCHEMA,tasks,records,unmatched,catalogDiagnostics:catalog.diagnostics,
    reconciliation:{totals:reconciliation.totals,ledger:reconciliation.ledger,diagnostics:reconciliation.diagnostics},
    totals:{taskVersions:tasks.length,recipientMemberships:tasks.reduce((n,t) => n+t.coverage.denominator,0),
      assignedClosures:records.length,matchedClosures:matchedKeys.size,unmatchedClosures:unmatched.length,
      otherClosures:reconciliation.records.length-records.length},
    limits:[
      textoUI.laCoberturaUsaContratosYDestinatariosDelCatalogoDisponible,
      textoUI.recibidoSignificaQueElRegistroAparecioAlConsultarEl,
      textoUI.importadoYSinConstanciaDeTransporteSeMuestranAparte,
      textoUI.losResultadosCuentanPreguntasConstruccionesOFasesDeEleccion,
      textoUI.versionesVariantesProtocolosYProcedenciasSeConservanSeparadosNo,
      textoUI.losRegistrosNoTienenTiemposPorEventoElTiempo,
      textoUI.elCsvDePreguntasHistoricoNoIncluyeTalleresEsta,
    ]};
}

const labels = {scaffolds:'Con apoyo visual',feedbackItems:textoUI.conOrientacionEspecifica,feedbackRequests:textoUI.solicitudesDeOrientacion,first:textoUI.primeraRespuestaCorrecta,firstWithoutHelp:textoUI.primeraRespuestaCorrectaSinApoyoPrevio,final:'Acierto final',hints:'Con pista',solutions:textoUI.conSolucionMostrada,reflections:textoUI.respuestaConNotaDelEstudiante,notes:'Taller con nota de cierre'};
function metricsHTML(metrics) {
  return `<dl class="insights-metrics">${Object.entries(metrics).filter(([,m]) => m && typeof m === 'object' && 'denominator' in m).map(([name,m]) => `<div><dt>${esc(labels[name] || name)}</dt><dd><strong>${esc(ratio(m))}</strong> ${esc(m.unit)}</dd><dd class="micro">${esc(m.condition)}</dd></div>`).join('')}</dl>`;
}
// Identities depend on immutable task/attempt coordinates, never table positions.
const uiKey=(...parts)=>esc(JSON.stringify(parts));
const taskCoordinates=t=>[t.classId,t.id,t.version];
function attemptCoordinates(r){return [...taskCoordinates(r.sourceRecord.assignment),'profile',r.profile,'attempt',r.sourceRecord.id];}
function choiceText(q,s,value){return representation(s) && q.labels ? optionWording(q,value) : value;}
function questionEvidenceHTML(q,s,index,key){
  const names={correct:textoUI.respuestaCorrecta,wrong:textoUI.respuestaIncorrecta,hint:'Pista solicitada',solution:textoUI.solucionMostrada,scaffold:'Apoyo visual solicitado',feedback:textoUI.orientacionSolicitada};
  const events=Array.isArray(q.events)?q.events:(q.attempts||[]).map(value=>({type:value===q.answer?'correct':'wrong',value}));
  return `<details class="insights-question" data-insight-key="${uiKey(...key)}"><summary>${interpolarInterfaz(rotulosUI.item, `${index+1}`, `${esc(stimulus(q,s))}`)}</summary><p>Alternativas: ${q.options.map(v=>esc(choiceText(q,s,v))).join(' · ')}.</p><ol class="insights-event-sequence">${events.map((e,ei)=>{
    let diagram='';
    if(e.type==='scaffold'&&s.taskProtocol===6){
      try{diagram=reasoningScaffoldHTML(q,events.slice(0,ei+1));}
      catch{diagram=`<p>${rotulosUI.elDiagramaNoSePuedeReconstruirConEl}</p>`;}
    }
    return `<li>${esc(names[e.type]||e.type)}${e.value!==undefined?`: ${esc(choiceText(q,s,e.value))}`:''}${e.type==='feedback'?interpolarInterfaz(rotulosUI.eleccionComentada, `${esc(choiceText(q,s,e.correctedChoice))}`):''}${e.text?`<p class="insights-recorded-text">${esc(e.text)}</p>`:''}${diagram?`<details class="insights-recorded-support" data-insight-key="${uiKey(...key,'support',ei)}"><summary>${rotulosUI.verElApoyoVisualRegistrado}</summary><p class="micro">${rotulosUI.reconstruccionDelContenidoVersionadoSolicitadoEnEsteEvento}</p>${diagram}</details>`:''}</li>`;
  }).join('')}</ol>${!Array.isArray(q.events)?`<p>${rotulosUI.registroHistoricoSeConservaElOrdenDeRespuestas}</p>`:''}${q.reflection?`<p>Nota opcional: ${esc(q.reflection)}</p>`:''}</details>`;
}
function itemObservationsHTML(item,group,task){
  const all=[...item.observations].sort((a,b)=>String(b.record.sourceRecord.completedAt).localeCompare(String(a.record.sourceRecord.completedAt))||sortText(a.profile,b.profile)||sortText(a.sessionId,b.sessionId)),shown=all.slice(0,8);
  const key=[...taskCoordinates(task),'group',group.key,'item',item.position,item.itemId];
  return `<details class="insights-item-observations" data-insight-key="${uiKey(...key)}"><summary>${interpolarInterfaz(rotulosUI.verRespuestasPorPerfilEnEsteItemCierres, `${all.length}`)}</summary><p>${rotulosUI.estasRespuestasComponenElAgregadoAnteriorCadaCierre}</p>${all.length>8?`<p>${interpolarInterfaz(rotulosUI.seMuestranLas8ObservacionesMasRecientesDeEl, `${all.length}`)}</p>`:''}${shown.map(o=>`<section class="insights-item-observation"><h6>Perfil ${esc(o.profile)} · ${esc(o.record.sourceRecord.completedAt)}</h6><p class="micro">${interpolarInterfaz(rotulosUI.registroInteraccion, `${esc(o.sessionId)}`, `${esc(o.record.provenance.label)}`, `${o.record.sourceRecord.taskProtocol??1}`)}</p>${questionEvidenceHTML(o.question,o.record.sourceRecord,item.position-1,[...key,'profile',o.profile,'attempt',o.sessionId])}</section>`).join('')}</details>`;
}
function groupHTML(group,task) {
  const m=group.metrics;
  return `<section class="insights-condition"><h5>${interpolarInterfaz(rotulosUI.interaccion, `${esc(group.sourceLabel)}`, `${group.protocol}`)}</h5><p>${interpolarInterfaz(rotulosUI.sinCarreraNiAdaptacion, `${esc(group.condition)}`)}</p><p>${interpolarInterfaz(rotulosUI.cierresUnicosPerfilesDeEstaTareaYVersionLos, `${m.closures}`, `${group.profileCount}`)}</p>${m.kind==='questions'?`${metricsHTML(m)}<details data-insight-key="${uiKey(...taskCoordinates(task),'items',group.key)}"><summary>${rotulosUI.localizarLosItemsQueConvieneRevisar}</summary>${group.items.map(item=>`<section><h6>${interpolarInterfaz(rotulosUI.item, `${item.position}`, `${esc(item.prompt)}`)}</h6><p>${interpolarInterfaz(rotulosUI.perfilesRespuestasEnCierresDistintos, `${item.profileCount}`, `${item.metrics.answered}`)}</p>${metricsHTML(item.metrics)}${itemObservationsHTML(item,group,task)}</section>`).join('')}</details>`:`<h6>${rotulosUI.construccionInicial}</h6>${metricsHTML(m.initial)}<p>${m.initial.checks} comprobaciones, dentro de ${m.closures} construcciones.</p><h6>${rotulosUI.segundaConstruccion}</h6>${metricsHTML(m.probe)}<p>${m.probe.checks} comprobaciones, dentro de ${m.closures} construcciones.</p><h6>${rotulosUI.eleccionDeExplicacion}</h6>${metricsHTML(m.explanation)}<p>${interpolarInterfaz(rotulosUI.eleccionesCronologicasDentroDeFasesDeExplicacionLasRevisiones, `${m.explanation.choices}`, `${m.closures}`)}</p>${metricsHTML({notes:m.notes})}`}</section>`;
}

function profileAttemptHTML(r){
  const s=r.sourceRecord,w=s.taskProtocol===5?s.workshop:null;
  const eventNames={correct:textoUI.respuestaCorrecta,wrong:textoUI.respuestaIncorrecta,hint:'Pista solicitada',solution:textoUI.solucionMostrada,scaffold:'Apoyo visual solicitado',feedback:textoUI.orientacionSolicitada};
  const questions=!w?s.questions.map((q,i)=>questionEvidenceHTML(q,s,i,[...attemptCoordinates(r),'question',i])).join(''):'';
  const construction=w?['initial','probe'].map((key,i)=>`<section><h6>${i?rotulosUI.segundaConstruccion:rotulosUI.construccionInicial}</h6><p>${esc(w.content[key].prompt)}</p><p>Modelo inicial disponible: ${esc(modelEvidenceText(w.content[key],w.content[key].initial))}</p>${["values","sequence","tiles","paths"].filter(k=>Array.isArray(w.content[key][k])).map(k=>`<p>${esc(({values:textoUI.datosDelEstimulo,sequence:"Serie presentada",tiles:textoUI.fichasDisponibles,paths:"Caminos disponibles por etapa"})[k])}: ${esc(JSON.stringify(w.content[key][k]))}.</p>`).join("")}<p>Pista registrada en esta fase: ${w[key].hint?rotulosUI.si:'no'}.</p><ol>${w[key].checks.map((c,j)=>`<li>${interpolarInterfaz(rotulosUI.comprobacionLaCondicion, `${j+1}`, `${c.correct?'cumple':rotulosUI.noCumple}`, `${esc(modelEvidenceText(w.content[key],c.model))}`)}</li>`).join('')}</ol><p>Modelo final conservado: ${esc(modelEvidenceText(w.content[key],w[key].model))}</p></section>`).join('')+`<section><h6>${rotulosUI.alternativasDeExplicacionPresentadas}</h6><ol>${w.content.initial.reasons.map(reason=>`<li>${esc(reason)}</li>`).join("")}</ol><h6>${rotulosUI.explicacionesElegidasEnOrden}</h6><ol>${w.explanation.attempts.map(a=>`<li>${esc(w.content.initial.reasons[a])} (${a===w.content.initial.reason?'corresponde':rotulosUI.noCorresponde} al modelo previsto).</li>`).join('')}</ol><p>${interpolarInterfaz(rotulosUI.pistaEnExplicacion, `${w.explanation.hint?rotulosUI.si:'no'}`)}</p><p>Nota opcional: ${esc(w.note||'Sin nota registrada.')}</p></section>`:'';
  return `<details class="insights-attempt" data-insight-key="${uiKey(...attemptCoordinates(r))}"><summary>Intento · ${esc(s.completedAt)} · ${esc(r.provenance.label)}</summary><p class="micro">${interpolarInterfaz(rotulosUI.registroInteraccionInicioYCierreSonFechasDeclaradasNo, `${esc(s.id)}`, `${s.taskProtocol??1}`)}</p>${questions}${construction}${w?`<details data-insight-key="${uiKey(...attemptCoordinates(r),'events')}"><summary>${interpolarInterfaz(rotulosUI.secuenciaDeEventosRegistradosDelTaller, `${w.events.length}`)}</summary><ol>${w.events.map(e=>`<li>${esc(({change:textoUI.cambioDelModelo,check:textoUI.comprobacion,continue:'Cambio de fase',reason:textoUI.eleccionDeExplicacion,hint:'Pista solicitada',note:'Nota guardada'})[e.type]||e.type)} · ${esc(({build:textoUI.construccionInicial2,verify:textoUI.segundaConstruccion2,explain:textoUI.explicacion,review:textoUI.revision})[e.phase]||e.phase||textoUI.explicacion)}${e.type==='reason'?`: ${esc(w.content.initial.reasons[e.value])}`:''}${e.model?` · ${esc(modelEvidenceText(w.content[e.phase==='verify'?'probe':'initial'],e.model))}`:''}</li>`).join('')}</ol></details>`:''}<p class="micro">${rotulosUI.elOrdenDeEventosConservaLasAccionesRegistradas}</p></details>`;
}
function profileEvidenceHTML(p,task){
  if(!p.attempts.length)return `<p>${rotulosUI.sinCierreAdmisibleDisponibleParaEstePerfil}</p>`;
  const ordered=[...p.attempts].sort((a,b)=>String(b.sourceRecord.completedAt).localeCompare(String(a.sourceRecord.completedAt))||sortText(a.id,b.id)),shown=ordered.slice(0,8);
  return `<details class="insights-profile-evidence" data-insight-key="${uiKey(...taskCoordinates(task),'profile',p.profile)}"><summary>${interpolarInterfaz(rotulosUI.verTrayectoriaDelPerfil, `${esc(p.profile)}`, `${p.attempts.length}`, `${p.attempts.length===1?"cierre":"cierres"}`)}</summary>${ordered.length>8?`<p>${interpolarInterfaz(rotulosUI.seMuestranLos8CierresMasRecientesDeLa, `${ordered.length}`)}</p>`:''}${shown.map(profileAttemptHTML).join('')}</details>`;
}

export function teachingInsightsHTML(summary) {
  const statusNames = {...sourceNames,missing:'Sin cierre admisible disponible'};
  return `<section class="teaching-insights" data-insight-context="${uiKey(...[...new Set(summary.tasks.map(x=>x.task.classId))].sort())}" aria-label="${rotulosUI.seguimientoDocentePorTareaYVersion}"><h2>${rotulosUI.seguimientoParaDecidirQueRevisar}</h2><p>${interpolarInterfaz(rotulosUI.quienEntregoQueRevisarQueFaltaVersionesDeTareas, `${summary.totals.taskVersions}`, `${summary.totals.matchedClosures}`)}</p>${summary.tasks.length ? summary.tasks.map(item => {
    const c = item.coverage,t = item.task;
    return `<details class="insights-task" data-insight-key="${uiKey(...taskCoordinates(t))}"><summary><strong>${interpolarInterfaz(rotulosUI.version, `${esc(t.title)}`, `${t.version}`)}</strong><span>${c.visible}/${c.denominator} perfiles con cierre disponible</span></summary><h3>${interpolarInterfaz(rotulosUI.version, `${esc(t.title)}`, `${t.version}`)}</h3><p class="micro">${interpolarInterfaz(rotulosUI.aulaTareaParametros, `${esc(t.classId)}`, `${esc(t.id)}`, `${esc(t.contentId)}`, `${t.contentVersion}`, `${esc(JSON.stringify(t.parameters))}`, `${item.priorVersions.length ? ` Versiones previas conservadas por separado: ${item.priorVersions.join(', ')}.` : ''}`)}</p><h4>${rotulosUI.quienEntrego}</h4><p>${interpolarInterfaz(rotulosUI.perfilesTienenAlgunCierreAdmisibleServidorArchivoImportadoCierre, `${c.visible}`, `${c.denominator}`, `${c.received}`, `${c.denominator}`, `${c.imported}`, `${c.denominator}`, `${c.unverified}`, `${c.denominator}`)}</p><ul class="insights-profiles">${item.profiles.map(p => `<li><strong>Perfil ${esc(p.profile)}</strong><span>${esc(statusNames[p.status])}</span><small>${p.counts.received} ${p.counts.received===1?"cierre":"cierres"} en servidor · ${p.counts.imported} ${p.counts.imported===1?"importado":"importados"} · ${p.counts.unverified} sin constancia</small>${profileEvidenceHTML(p,t)}</li>`).join('')}</ul><h4>${rotulosUI.queRevisar}</h4>${item.groups.length ? `<details data-insight-key="${uiKey(...taskCoordinates(t),'results')}"><summary>Ver resultados con denominadores y condiciones (${c.closures} cierres)</summary>${item.groups.map(g=>groupHTML(g,t)).join('')}</details><ul>${item.suggestions.map(s => `<li><strong>${interpolarInterfaz(rotulosUI.interaccion2, `${esc(sourceNames[s.source])}`, `${s.protocol}`)}</strong> ${esc(s.text)}</li>`).join('')}</ul>` : `<p>${rotulosUI.noHayResultadosAdmisiblesParaInterpretarEstaVersion}</p>`}<h4>${rotulosUI.queFalta}</h4><p>${interpolarInterfaz(rotulosUI.perfilesSinCierreDisponibleSinConstanciaDeConsultaDel, `${c.missing}`, `${c.denominator}`, `${c.withoutDocumentedTransport}`, `${c.denominator}`)}</p></details>`;
  }).join('') : `<p>${rotulosUI.noHayUnCatalogoVersionadoAdmisibleNoSe}</p>`}<details><summary>${interpolarInterfaz(rotulosUI.cierresFueraDelCatalogoDisponible, `${summary.unmatched.length}`)}</summary><p>${rotulosUI.catalogoYDestinatariosNoVerificadosSeConservaSu}</p>${summary.unmatched.map(({record:r,reason}) => `<p>${interpolarInterfaz(rotulosUI.perfilVersionIntento, `${esc(r.profile)}`, `${esc(r.sourceRecord.assignment.title)}`, `${r.sourceRecord.assignment.version}`, `${esc(r.id)}`, `${esc(reason)}`, `${esc(r.provenance.label)}`)}</p>`).join('')}</details><details><summary>${rotulosUI.alcanceYReconciliacionDeLosDatos}</summary><p>${interpolarInterfaz(rotulosUI.entradasCierresCanonicosCopiasEquivalentesOmitidasConflictosInvalidosSin, `${summary.reconciliation.totals.inputEntries}`, `${summary.reconciliation.totals.canonicalEntries}`, `${summary.reconciliation.totals.duplicates}`, `${summary.reconciliation.totals.conflicting}`, `${summary.reconciliation.totals.invalid}`, `${summary.reconciliation.totals.incomplete}`)}</p><ul>${summary.limits.map(text => `<li>${esc(text)}</li>`).join('')}</ul>${summary.catalogDiagnostics.map(d => `<p>${esc(d.status)}: ${esc(d.reason)}</p>`).join('')}</details></section>`;
}

export const TEACHING_EVIDENCE_COLUMNS = Object.freeze(['schema','row_type','unit','class_id','profile','session_id','task_id','task_version','content_id','content_version','catalog_status','protocol','condition','provenance','provenance_at','started_at','completed_at','phase','item_id','sequence','stimulus','model','correct','choice','reason','note','active_ms','timing_condition','payload_json']);
function representation(s){return [3,6].includes(s.taskProtocol)&&['represent-fixed-pack','reasoning-fixed-pack','reasoning-supported-pack'].includes(s.assignment?.contentId);}
function stimulus(q,s) { return representation(s) ? questionText(q,'prompt') : `${q.a} ${s.trail === 'suma' ? '+' : s.trail === 'resta' ? '−' : s.trail === 'division' ? '÷' : '×'} ${q.b}`; }
export function teachingEvidenceRows(summary) {
  const matched = new Set(summary.tasks.flatMap(t => t.profiles.flatMap(p => p.attempts.map(r => r.key)))), rows = [];
  for (const r of summary.records) {
    const s = r.sourceRecord,a = s.assignment;
    const common = {schema:'sendero.teaching-evidence.csv.v1',class_id:a.classId,profile:s.profile,session_id:s.id,
      task_id:a.id,task_version:a.version,content_id:a.contentId,content_version:a.contentVersion,
      catalog_status:matched.has(r.key) ? 'matched-recipient-and-snapshot' : 'catalog-or-recipient-unverified',
      protocol:s.taskProtocol,condition:conditions(s.taskProtocol),provenance:r.provenance.source,provenance_at:r.provenance.at || '',
      started_at:s.startedAt,completed_at:s.completedAt,timing_condition:'Sin tiempos por evento; inicio y cierre declarados por el dispositivo.'};
    const push = (fields,payload) => rows.push({...common,...fields,payload_json:JSON.stringify(payload)});
    const {questions,workshop,...sessionMeta} = s;
    push({row_type:'session',unit:'closure',sequence:0},sessionMeta);
    if (s.taskProtocol === 5) {
      const w = workshop;
      push({row_type:'workshop-state',unit:'metadata'},{schema:w.schema,phase:w.phase});
      for (const [phase,key] of [['build','initial'],['verify','probe']]) {
        const m = w.content[key];
        push({row_type:'initial-model',unit:'stimulus',phase,stimulus:m.prompt,model:JSON.stringify(m.initial)}, {content:m});
      }
      w.events.forEach((event,index) => {
        const phase = event.type === 'reason' ? 'explain' : event.phase, m = w.content[phase === 'verify' ? 'probe' : 'initial'];
        push({row_type:'workshop-event',unit:event.type,phase,sequence:index+1,stimulus:m.prompt,
          model:event.model ? JSON.stringify(event.model) : '',correct:event.correct ?? '',choice:event.value ?? '',
          reason:event.type === 'reason' ? m.reasons[event.value] : ''},event);
      });
      for (const [phase,key] of [['build','initial'],['verify','probe']])
        push({row_type:'final-model',unit:'phase-state',phase,model:JSON.stringify(w[key].model)}, {model:w[key].model,hint:w[key].hint});
      push({row_type:'explanation-state',unit:'phase-state',phase:'explain'}, {hint:w.explanation.hint});
      push({row_type:'workshop-note',unit:'optional-note',phase:'review',note:w.note}, {note:w.note});
    } else questions.forEach((q,index) => {
      const {events,reflection,...questionMeta} = q, item = {item_id:q.itemId || q.id || `item-${index+1}`,phase:'question',sequence:index+1,stimulus:stimulus(q,s)};
      push({...item,row_type:'question',unit:'answered-item',active_ms:q.activeMs,
        timing_condition:q.timingProtocol === 1 ? interpolarInterfaz(textoUI.tiempoActivoDeclaradoInterrupcionNoHayTiemposPorEvento, `${q.timingInterrupted}`) : textoUI.tiempoAcumuladoConservadoSinProtocoloDePrimeraRespuestaNo},questionMeta);
      events.forEach((event,sequence) => push({...item,row_type:'question-event',unit:event.type,sequence:sequence+1,
        choice:event.value ?? event.correctedChoice ?? '',reason:event.type==='feedback' ? textoUI.eleccionComentada2+optionWording(q,event.correctedChoice)+textoUI.orientacion+feedbackWording(q,event.correctedChoice,event.text) : event.type==='scaffold' ? event.text : event.value === undefined ? '' : representation(s)?optionWording(q,event.value):event.value},event));
      if (reflection !== undefined) push({...item,row_type:'question-note',unit:'optional-note',note:reflection},{reflection});
    });
  }
  return rows;
}
// Quote every field and neutralise formula-leading strings, including spaces,
// tabs and BOM before = + - @. The original optional note survives losslessly
// inside payload_json (a JSON object), independently of its spreadsheet cell.
export function teachingCSVCell(value) {
  let text = String(value ?? '');
  if (/^(?:[\s\uFEFF\u200B]*[=+\-@]|[\t\r\n])/.test(text)) text = "'"+text;
  return '"'+text.replaceAll('"','""')+'"';
}
export function teachingEvidenceCSV(summary) {
  return [TEACHING_EVIDENCE_COLUMNS.map(teachingCSVCell).join(','),...teachingEvidenceRows(summary).map(row => TEACHING_EVIDENCE_COLUMNS.map(key => teachingCSVCell(row[key])).join(','))].join('\r\n');
}
