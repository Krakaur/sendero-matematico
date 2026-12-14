import {interpolarInterfaz} from './interfaz-html.js';
import {taskPreview as textoUI, taskPreviewHTML as rotulosUI} from './interfaz-es-aula.js';
import {markWording, questionText, optionWording, feedbackWording} from './spanish-ui.js';
import {REASONING_SUPPORT_FAMILIES,reasoningScaffoldHTML,reasoningSupportEvent} from './reasoning-support.js';
import {validateTasks,equivalent,taskDescription} from './assignments.js';
import {assignedItems} from './task-content.js';
import {workshopContentV1} from './workshop-catalog.js';
import {workshopModelCorrect} from './assigned-workshop.js';
import {modelHTML,modelEvidenceText} from './workshop-view.js';
import {REASONING_C9_FAMILIES} from './reasoning-c9.js';

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const TASK_DATA_NOTICE=textoUI.alVincularUnAulaLasTareasAsignadasCompletasSe;

function taskObjective(t){
 if(t.contentId==='game-round')return textoUI.practicarOperacionesQueElGrupoYaConoceParaResponder;
 if(t.contentId==='reasoning-supported-pack')return REASONING_SUPPORT_FAMILIES.find(f=>f.id===t.parameters.family)?.description||textoUI.interpretarComoSeRelacionanLasCantidadesSeRegistraQue;
 if(t.contentId==='reasoning-fixed-pack'&&t.contentVersion===2)return REASONING_C9_FAMILIES.find(f=>f.id===t.parameters.family)?.description||'Interpretar y resolver las relaciones de este paquete.';
 if(t.contentId==='reasoning-fixed-pack')return t.parameters.family==='dos_pasos'?textoUI.relacionarGruposIgualesYRetiradaUnaEstrategiaEquivalenteEs:textoUI.reconocerLaCantidadPorGrupoQueFaltaNoEvalua;
 if(t.contentId==='represent-fixed-pack')return textoUI.elegirLaExpresionQueRepresentaLaSituacionDistinguiendoLa;
 if(t.contentId==='workshop-fixed-project')return textoUI.construirComprobarYRevisarUnaRelacionMatematicaElegirUna;
 return textoUI.practicarLosHechosYOperacionesFijadosEnEstePaquete;
}
function conditions(t){
 if(t.contentId==='game-round')return [textoUI.elEstudianteEligeEntreCuatroBoyasFijasCompiteCon,t.parameters.mode==='tiempo'?textoUI.laRondaDura60SegundosGanaQuienHayaRecorrido:textoUI.laMetaEstaA12PuntosElJuegoRegistra,textoUI.cadaAciertoSumaUnPuntoUnErrorRestaUn,textoUI.elNivelElegidoSeMantieneDuranteLaRondaEl,textoUI.cadaRondaCompletaGeneraUnRegistroConAciertosPrecision];
 const common=[textoUI.sinCarreraPuntuacionPorRapidezNiAdaptacionDuranteEsta,textoUI.sePuedeEntregarConErroresCerrarNoAcreditaDominio];
 if(t.contentId==='reasoning-supported-pack')return [...common,textoUI.interaccion6ApoyoVisualYOrientacionEspecificaDeUna,textoUI.pistaYSolucionTambienOptativasUnErrorNoMuestra,textoUI.seCuentanPorSeparadoLosAciertosAlPrimerIntento,textoUI.cuatroRespuestasConCierreExplicitoNotaOpcionalNivelComo];
 if(t.contentId==='workshop-fixed-project')return [...common,textoUI.dosConstruccionesComprobadasUnaFaseDeEleccionYRevision,textoUI.pistaPorFaseHasta20ComprobacionesPorConstruccionY];
 if(['represent-fixed-pack','reasoning-fixed-pack'].includes(t.contentId))return [...common,textoUI.pistasYSolucionesSoloAlSolicitarlasUnErrorNo,textoUI.despuesDeResponderTodosLosItemsElEstudianteDecide,textoUI.elNivelIndicaUnaBandaDelCatalogoNoDificultad];
 return [...common,textoUI.laSolucionPuedeMostrarseAutomaticamenteTrasUnErrorEstas,textoUI.cadaItemRequiereRespuestaElUltimoPermiteCorregirO];
}

// Pure normalization: validation and clones only. No session, ID, clock, storage or network.
export function buildTaskPreview(task,previous=null){
 const normalized=validateTasks([task])[0];
 if(normalized.schema!=='sendero.assignment.v2')throw Error(textoUI.laVistaPreviaExigeUnaTareaVersionada);
 const old=previous?validateTasks([previous])[0]:null;
 if(old&&(old.schema!==normalized.schema||old.classId!==normalized.classId||old.id!==normalized.id||normalized.version!==old.version+1))throw Error(textoUI.laComparacionDebeCorresponderALaVersionAnterior);
 const workshop=normalized.contentId==='workshop-fixed-project'?workshopContentV1(normalized.parameters):null;
 let items=workshop?[]:assignedItems(normalized),variableChoices=false;
 if(!workshop&&items===null){
  if(normalized.contentId==='game-round'){
   const p=normalized.parameters;
   return {task:normalized,previous:old,description:taskDescription(normalized),objective:taskObjective(normalized),unit:p.mode==='tiempo'?textoUI.unaRondaDe60SegundosConOperacionesGeneradasDurante:textoUI.unaCarreraHasta12PuntosConOperacionesGeneradasDurante,conditions:conditions(normalized),items:p.table?Array.from({length:10},(_,i)=>({a:p.table,b:i+1,answer:p.table*(i+1),itemId:`fact-${i+1}`})):[],workshop:null,variableChoices:true,changes:old?['title','trail','contentId','contentVersion','parameters','completionRule','recipientProfileIds'].filter(k=>!equivalent(old[k],normalized[k])).map(field=>({field,before:structuredClone(old[field]),after:structuredClone(normalized[field])})):[]};
  }
  if(normalized.contentId!=='multiply-fixed-table')throw Error(textoUI.contenidoSinVistaPreviaCompatible);
  variableChoices=true;items=Array.from({length:8},(_,i)=>({a:normalized.parameters.table,b:i+1,answer:normalized.parameters.table*(i+1),itemId:`item-${i+1}`}));
 }
 const keys=['title','trail','contentId','contentVersion','parameters','completionRule','recipientProfileIds'];
 const changes=old?keys.filter(k=>!equivalent(old[k],normalized[k])).map(field=>({field,before:structuredClone(old[field]),after:structuredClone(normalized[field])})):[];
 return {task:normalized,previous:old,description:taskDescription(normalized),objective:taskObjective(normalized),unit:workshop?textoUI.unTallerDosConstruccionesYUnaFaseDeEleccion:interpolarInterfaz(textoUI.itemsConRespuestaLasRevisionesNoSonItemsAdicionales, `${normalized.completionRule.count}`),conditions:conditions(normalized),items:structuredClone(items),workshop,variableChoices,changes};
}

function solvedModel(m){
 let result;
 switch(m.kind){
  case 'balance':result={value:m.total-m.a};break;
  case 'sharing':result={baskets:Array(m.a).fill(m.total/m.a)};break;
  case 'array':result={rows:m.a,columns:m.b};break;
  case 'fraction':result={selected:Array.from({length:m.take},(_,i)=>i)};break;
  case 'measure':result={rows:m.b,columns:m.a,value:2*(m.a+m.b)};break;
  case 'data':result={selected:[0,1],value:m.values[1]-m.values[0]};break;
  case 'pattern':result={selected:[m.sequence.at(-1)+m.step,m.sequence.at(-1)+2*m.step]};break;
  case 'route':for(const a of m.paths[0])for(const b of m.paths[1])for(const c of m.paths[2])if(a+b+c===m.target&&!result)result={path:[a,b,c]};break;
 }
 return result&&workshopModelCorrect(m,result)?result:null;
}
function workshopStageHTML(m,title,showReasons){
 const answer=solvedModel(m);
 return `<article class="task-preview-item"><h5>${esc(title)}</h5><p>${esc(m.prompt)}</p><fieldset disabled class="project-model"><legend>${rotulosUI.modeloInicialYControlesDesactivadosEnEstaVista}</legend>${modelHTML(m,structuredClone(m.initial))}</fieldset>${showReasons?`<p>${rotulosUI.alternativasDeExplicacionEnSuOrdenFijo}</p><ol>${m.reasons.map(text=>`<li>${esc(text)}</li>`).join('')}</ol>`:''}<details class="task-preview-solution"><summary>${rotulosUI.verApoyoYSolucionDeReferenciaSoloDocente}</summary><p>Pista disponible: ${esc(m.hint)}</p><p>${answer?rotulosUI.unModeloQueCumpleLaCondicion+esc(modelEvidenceText(m,answer))+'.':rotulosUI.laCondicionDebeRevisarseEnElContenidoCongelado}</p>${showReasons?`<p>${interpolarInterfaz(rotulosUI.explicacionEditorialEsperada, `${esc(m.reasons[m.reason])}`)}</p>`:''}<p>${rotulosUI.puedeHaberMasDeUnaConstruccionValidaLa}</p></details></article>`;
}
function questionHTML(question,t,variable){
 const q={...question}; markWording(q);
 const support=t.contentId==='reasoning-supported-pack'?`<details class="task-preview-support"><summary>${rotulosUI.verApoyoVisualOptativoSoloDocente}</summary><p>${rotulosUI.seMuestraUnicamenteDespuesDeUnaSolicitudRegistrada}</p>${reasoningScaffoldHTML(q,[reasoningSupportEvent(q,[],'scaffold')])}</details>`:'';
 const symbol=t.trail==='suma'?'+':t.trail==='resta'?'−':t.trail==='division'?'÷':'×';
 const label=value=>optionWording(q,value);
 return `<li class="task-preview-item"><p><strong>${esc(questionText(q,'prompt')||`${q.a} ${symbol} ${q.b}`)}</strong></p>${variable?`<p class="micro">${rotulosUI.losFactoresSonFijosLasOpcionesYSu}</p>`:`<ol class="task-preview-choices">${q.options.map(value=>`<li>${esc(label(value))}</li>`).join('')}</ol>`}<details class="task-preview-solution"><summary>${rotulosUI.verRespuestaYApoyosSoloDocente}</summary><p>${interpolarInterfaz(rotulosUI.respuestaEsperada, `${esc(label(q.answer))}`)}</p>${q.hintText?`<p>Pista: ${esc(questionText(q,'hintText'))}</p>`:''}${q.explanation?`<p>${interpolarInterfaz(rotulosUI.explicacionEditorial, `${esc(questionText(q,'explanation'))}`)}</p>`:''}${q.solution?`<p>${interpolarInterfaz(rotulosUI.solucion, `${esc(questionText(q,'solution'))}`)}</p>`:''}${q.errorFeedback?`<p>${rotulosUI.retroalimentacionEditorialPorOpcion}</p><ol>${q.options.map(value=>`<li>${esc(label(value))}: ${esc(feedbackWording(q,value,q.errorFeedback[value])??textoUI.sinTextoEspecifico)}</li>`).join('')}</ol>`:''}</details>${support}</li>`;
}
function comparisonHTML(p){
 if(!p.previous)return `<p>${rotulosUI.seCrearaUnaTareaNuevaNoSeModifica}</p>`;
 const names={title:textoUI.titulo,trail:'Ruta',contentId:'Familia de contenido',contentVersion:textoUI.versionDelContenido,parameters:textoUI.parametros,completionRule:'Unidad y cierre',recipientProfileIds:'Destinatarios'};
 return `<details class="task-version-comparison"><summary>${interpolarInterfaz(rotulosUI.compararConLaVersionConservadaSinCambios, `${p.previous.version}`)}</summary><p>${interpolarInterfaz(rotulosUI.laVersionAnteriorPermaneceIntegraSePublicaraLaVersion, `${p.task.version}`)}</p>${p.changes.length?`<dl>${p.changes.map(c=>`<dt>${esc(names[c.field])}</dt><dd><p>Anterior: ${esc(JSON.stringify(c.before))}</p><p>Nueva: ${esc(JSON.stringify(c.after))}</p></dd>`).join('')}</dl>`:`<p>${rotulosUI.noCambianTituloContenidoCondicionesNiDestinatariosSolo}</p>`}</details>`;
}
export function taskPreviewHTML(preview){
 // Render only a freshly validated preview to avoid trusting caller-supplied descriptions/items.
 const p=buildTaskPreview(preview.task,preview.previous),t=p.task;
 return `<div class="task-preview-body"><h4>${interpolarInterfaz(rotulosUI.vistaPreviaDeVersion, `${esc(t.title)}`, `${t.version}`)}</h4><p>${esc(p.description)}</p><dl class="task-preview-facts"><dt>${rotulosUI.objetivo}</dt><dd>${esc(p.objective)}</dd><dt>${rotulosUI.unidad}</dt><dd>${esc(p.unit)}</dd><dt>${rotulosUI.contenido}</dt><dd>${esc(t.contentId)} @ ${t.contentVersion}</dd><dt>${rotulosUI.destinatarios}</dt><dd>${t.recipientProfileIds.map(p=>'Perfil '+esc(p)).join(', ')}</dd></dl><details><summary>${rotulosUI.condicionesDeLaPractica}</summary><ul>${p.conditions.map(text=>`<li>${esc(text)}</li>`).join('')}</ul></details><p class="assigned-data-notice">${esc(TASK_DATA_NOTICE)}</p>${comparisonHTML(p)}${p.workshop?workshopStageHTML(p.workshop.initial,rotulosUI.texto1ConstruccionInicialYEleccionDeExplicacion,true)+workshopStageHTML(p.workshop.probe,rotulosUI.texto2ConstruccionPosterior,false):`<p>${interpolarInterfaz(rotulosUI.itemsYAlternativasEnElOrdenQueDefineEl, `${p.variableChoices?rotulosUI.conLaExcepcionDeclaradaDeOpcionesVariables:''}`)}</p><ol class="task-preview-items">${p.items.map(q=>questionHTML(q,t,p.variableChoices)).join('')}</ol>`}<details class="task-preview-contract"><summary>${rotulosUI.verElContratoNormalizadoQueSePublicara}</summary><pre>${esc(JSON.stringify(t,null,2))}</pre></details><p class="micro">${rotulosUI.estaVistaPreviaNoCreaUnaPartidaNo}</p></div>`;
}
