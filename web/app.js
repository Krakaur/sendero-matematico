import {interpolarInterfaz} from './interfaz-html.js';
import {app as textoUI, appHTML as rotulosUI} from './interfaz-es-alumno.js';
import {spanishError} from './spanish-error.js';
import {markWording, questionText} from './spanish-ui.js';
import './game-orientation.js';
import {watchOfflineStatus} from './offline-status.js';
import {profileWriteDisposition,preserveProfileBranch} from './classroom-storage.js';
import {readCardInvitation} from './classroom.js';
import {chooserHTML,localCards} from './personal-card.js';
import {writeClassroomMutation} from './classroom-storage.js';
import {createAndroidDeliveryJournal} from './android-delivery-journal.js';
import {studentDeliverySummary,deliveryControlHTML,roundReviewHTML} from './student-delivery.js';
import {fitRaceStage,scheduleRaceFit} from './play-fit.js';
import {captureTeacherReading, refreshTeacherReading, restoreTeacherReading} from './teacher-reading-state.js';
import {bindBufferedReflection} from './buffered-reflection.js';
import {teachingInsights,teachingInsightsHTML,teachingEvidenceCSV} from './teaching-insights.js';
import {reasoningSupportEvent,reasoningScaffoldHTML,reasoningFeedbackHTML} from './reasoning-support.js';
import {artIcon} from './art.js';
import {rioHTML,bindRio,disposeRio,rioActive,queueAssignedRound} from './arcade-view.js';
import {aulaHTML, bindAula, initialTeacherTab, resetAulaView, rosterNameForRecord} from './aula-view.js';
import {mergeTeacherFiles} from './teacher-file-intake.js';
import {panelText} from './teacher-panel-es.js';
import {readJoinFragment,redeemJoinCode,normalizeJoinCode} from './join-code.js';
import {ROUND_REPORT_SCHEMA} from './classroom.js';
import {assignedWorkshopHTML,assignedWorkshopFinishedHTML,bindAssignedWorkshop} from './assigned-workshop-view.js';
import {sessionKey,isAssignedTask,isGameRoundTask,assignmentKey,assignmentMatches} from './assignments.js';
import {taskListHTML,taskFormHTML,taskFromForm,legacyTaskFromForm,assignmentReportHTML,bindTaskFields} from './assignment-view.js';
import {normalizeEnrollment,enrollmentFields,enrollmentFromForm,csvCell} from './enrollment.js';
import {reconciliationPanel,bindReconciliation} from './reconciliation-view.js';
import {summarizeReconciliation} from './reconciliation.js';
import {MULTIPLAYER_SCHEMA,mergeMultiplayer} from './multiplayer-records.js';
import {LIVE_RECORD} from './cloud-room-contract.js';
import {cloudTeacherReportHTML} from './cloud-room-view.js';
import {cloudProfileHTML,classroomRosterHTML,bindCloud} from './cloud-view.js';
import {calmSceneHTML,writtenAnswerHTML,workbenchHTML} from './practice-view.js';
import {workshopHTML,bindWorkshop,workshopProgressHTML} from './workshop-view.js';
import {missionHTML,bindMission,missionProgressHTML,missionTeacherHTML,missionReport} from './mission-packets-view.js';
import {newRace,raceStats,raceLevel,rivalEffort,competitionHTML,CHALLENGES} from "./race.js";
import {CIRCUITS} from './circuit.js';
import {learningReviewHTML,mathSupportHTML} from './learning-review.js';
import {basesPrompt,basesSpeech,basesExplanation,basesStageHTML} from './bases.js';
import {retoEntryHTML,retoHTML,bindReto,retoActive,disposeReto,retoRecoverPending,retoHistoryHTML} from './reto-view.js';
import {retoSendable} from './reto-run.js';
import {techContext,browserEnv,usageStart,usageEnd,usageOpen,usageAdd,usageSweep,useEvidence,validUsage,validateUseReport,USE_REPORT_SCHEMA} from './usage.js';
import {projectClock, questionCounts} from './practice-dose.js';
import {RiverMotion} from "./race-motion.js";
import {RiverAudio} from "./race-audio.js";
import {raceFinishHTML,finishSummary} from "./race-finish.js";
import {needsRaceStart,releaseRace,countdownNumber,COUNTDOWN_BEAT_MS,raceStartHTML} from "./race-start.js";
import {encryptBackup,decryptBackup,restoreSnapshot} from "./backup.js";
import {createPortable,loginPortable,uploadPortable,fetchPortable,revokePortable,portableAuth,storePortableAuth,PORTABLE_ENDPOINT} from './portable-account.js';
import {renderFluency} from "./results.js";
import {narrateLocally, narrate} from "./narration.js";
import {readInvitation, createClassroomSyncQueue, drainClassroom, applyExchange, applyDeliveryAttempt, deliveryStatus, classroomRequest, validateTasks} from "./classroom.js";
import {profileList, migrateLegacy, createProfile, loginProfile, updateProfile, profileKey, createOpenProfile, renameOpenProfile, LAST_ACTIVE} from "./profiles.js";
import {readGroupFragment, validGroupRequest, parseNames, seatLabel, ROSTER_SCHEMA} from "./groups.js";
import { fluency, interruptTiming } from "./fluency.js";
import { rememberPractice, practiceQuestion, practiceContext, racePracticeHistory } from "./practice.js";
import { bankQuestion, optionText, reasoningDimensions, reasoningErrors, bankCount } from "./bank.js";
import {
  VERSION,
  recordAttempt,
  recordSupport,
  recordReasoningSupport,
  recordSolution,
  newAssignedSession,
  advanceAssignedSession,
  requiresAssignedFinish,
  SCHEMA,
  TRAILS,
  uid,
  newSession,
  makeQuestion,
  adapt,
  summarize,
  dimensions,
  OPERATIONS,
} from "./core.js";
const $ = (s) => document.querySelector(s),
  main = $("#main");
let KEY = null, activeProfile = null;
const desktop = navigator.userAgent.includes("SenderoDesktop/1");
const android =
  navigator.userAgent.includes("SenderoAndroid/1") && !!window.SenderoAndroid;
const bundled = desktop || android;
const deviceDeliveries = createAndroidDeliveryJournal(android ? window.SenderoAndroid : null);
const journalMessage = textoUI.androidNoPudoConfirmarQueSeGuardaraTuEntrega;
function journalNotice(ok) {
  const alert = $('#storage-alert');
  if (!ok) { alert.hidden = false; alert.textContent = journalMessage; }
  else if (alert.textContent === journalMessage) { alert.hidden = true; alert.textContent = ''; }
}
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const fresh = () => ({
  profile: uid(),
  sessions: [],
  current: null,
  adaptive: {},
  teacher: [],
  sound: false,
  exportedAt: null,
});
let lastBranchKey=null, lastBranchText=null, portablePausedByLocal=false;
let cardSelected=false;
let state = fresh();
let storageOK = true;
let flushReflection = null;
let resumeRequired = false, portableSyncTimer = null, portableBusy = false, portableConflict = false, portableBaseRevision = null, localBaseline = null, localConflict = false, localConflictArchived = false, portableNotice = '', pendingFrontend = false;
try {
  const migrated = migrateLegacy(localStorage);
  const id = sessionStorage.getItem('sendero.active') || migrated?.id;
  const profilesHere = profileList(localStorage);
  activeProfile = profilesHere.find(p=>p.id===id) || null;
  // Sin pasos previos: se vuelve al último perfil abierto (sin contraseña) o se crea uno para jugar ya.
  if(!activeProfile){
    const last=profilesHere.find(p=>p.id===localStorage.getItem(LAST_ACTIVE)&&!p.password);
    if(last)activeProfile=last;
    else if(!profilesHere.length)activeProfile=createOpenProfile(localStorage,'Jugador','student',state);
  }
  if(activeProfile) {
    KEY=profileKey(activeProfile.id);
    localBaseline=localStorage.getItem(KEY);state=JSON.parse(localBaseline);
    if(!state || state.profile!==activeProfile.id || !Array.isArray(state.sessions))throw Error();
    sessionStorage.setItem('sendero.active',activeProfile.id);
    if(!activeProfile.password)localStorage.setItem(LAST_ACTIVE,activeProfile.id);
    portableBaseRevision=portableAuth(localStorage,activeProfile.id)?.revision??null;
  }
} catch { activeProfile=null;KEY=null;storageOK=false; }
resumeRequired = !!state.current && location.hash === '#jugar';
let timerStart = null,
  idleTimer = null,
  installPrompt = null;
const riverAudio = new RiverAudio();
let reactionTimer = null;
let passSoundTimer = null;
let raceObservation = null;
let arrivalTimer = null;
let launchCountdown = null;
let launchFeedbackTimer = null;
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
function reducedMotion(){return !!state.reducedMotion||motionPreference.matches;}
function cancelLaunch(){
  if(!launchCountdown)return false;
  clearTimeout(launchCountdown.timer);launchCountdown=null;riverAudio.mute();return true;
}
function resetLaunch(){
  if(!cancelLaunch())return;
  render(false);
  $('#race-ready')?.focus({preventScroll:true});
  announce('Salida en pausa. Cuando quieras, vuelve a pulsar Empezar.');
}
function launchRace(){
  if(!needsRaceStart(state.current)||launchCountdown||document.hidden)return;
  if(state.sound)riverAudio.unlock();
  const id=state.current.id;
  const go=()=>{
    if(document.hidden||location.hash!=='#jugar'||state.current?.id!==id||!releaseRace(state.current))return;
    save();render();
    const scene=main.querySelector('.regatta');scene?.classList.add('regatta-launching');
    raceReact('start');riverAudio.play('start',state.sound,state.effectsVolume??.65);
    main.querySelector('.equation')?.focus({preventScroll:true});
    window.scrollTo(0,0);announce(textoUI.alRioRespondeElPrimerRetoParaAvanzar);
    clearTimeout(launchFeedbackTimer);
    launchFeedbackTimer=setTimeout(()=>scene?.classList.remove('regatta-launching'),1200);
  };
  if(reducedMotion()){go();return;}
  launchCountdown={id,started:performance.now(),timer:null,number:null};
  main.querySelector('.race-launch').classList.add('launch-counting');
  $('#launch-countdown').hidden=false;$('#race-ready').hidden=true;$('#launch-cancel').hidden=false;
  $('#launch-promise').textContent=textoUI.laCarreraEmpiezaAlTerminarLaCuenta;
  $('#launch-cancel').focus({preventScroll:true});
  const tick=()=>{
    const clock=launchCountdown;
    if(!clock||clock.id!==id)return;
    if(document.hidden||location.hash!=='#jugar'||state.current?.id!==id){resetLaunch();return;}
    const number=countdownNumber(performance.now()-clock.started);
    if(!number){launchCountdown=null;go();return;}
    if(number!==clock.number){
      clock.number=number;$('#launch-number').textContent=number;
      main.querySelectorAll('.launch-lights i').forEach((el,i)=>el.classList.toggle('is-lit',i<4-number));
      announce(String(number));riverAudio.play('countdown',state.sound,state.effectsVolume??.65);
    }
    clock.timer=setTimeout(tick,Math.max(10,COUNTDOWN_BEAT_MS-(performance.now()-clock.started)%COUNTDOWN_BEAT_MS));
  };
  tick();
}
// C24: música original para «Problemas para pensar»; sigue al botón de sonido general.
const musicOn=()=>!!state.sound&&state.music!==false;
function syncMusic() {
  riverAudio.music(musicOn() && !document.hidden && location.hash === '#jugar' && state.current?.trail === 'razonar' && state.current?.taskProtocol !== 5, state.musicVolume ?? .5);
}
function syncRaceAudio() {
  const rio = location.hash === '#rapido' && rioActive();
  riverAudio.river(!!state.sound && !document.hidden && (rio || !!state.current?.race && location.hash === '#jugar' && timerStart !== null), state.riverVolume ?? .2);
}
function rioContext() {
  return {
    getState: () => state, save, sync: () => syncClassroom(), reducedMotion, alias: activeProfile?.name || '', usage: usageHooks,
    sound: (event) => riverAudio.play(event, state.sound, state.effectsVolume ?? .65),
    river: (on) => riverAudio.river(!!on && !!state.sound && !document.hidden, state.riverVolume ?? .2),
    rerender: () => render(false),
  };
}
// C27 · Registro de uso: cada partida que empieza deja constancia, se termine o no, con su contexto técnico grueso.
function usageBegin(game, {trail, mode, level, ref}) {
  if (!activeProfile) return;
  state.usage = usageAdd(state.usage, usageStart({profile: state.profile, game, trail, mode, level: [1, 2, 3, 4].includes(level) ? level : null, version: VERSION, ref, context: techContext(browserEnv())}), state);
}
function usageClose(ref, status, detail = {}) {
  const open = usageOpen(state.usage, ref);
  if (open) usageEnd(open, {status, ...detail});
}
const usageHooks = {begin: usageBegin, close: usageClose};
const updateProjectClock = projectClock(VERSION);
const projectRoute = () => location.hash.slice(1).split('?')[0];
const sessionActive = (s) => (s?.questions || []).reduce((sum, q) => sum + (Number.isFinite(q?.activeMs) ? q.activeMs : 0), 0);
function usageCloseSession(s, status) {
  // Una carrera que nunca salió de la pantalla de preparación no es una partida: su registro se retira.
  if (status === 'abandonada' && needsRaceStart(s)) { state.usage = (state.usage || []).filter((u) => !(u.status === 'en-curso' && u.ref === s.id)); return; }
  if (s.taskProtocol === 5 && s.workshop) {
    const w = s.workshop;
    const checks = [...w.initial.checks, ...w.probe.checks];
    const replies = w.explanation.attempts;
    usageClose(s.id,status,{answered:Number(!!(checks.length || replies.length)),attempts:checks.length+replies.length,
      correct:checks.filter(c=>c.correct).length + replies.filter(r=>r===w.content.initial.reason).length, activeMs:null});
  } else usageClose(s.id, status, {...questionCounts(s.questions), activeMs: sessionActive(s)});
}
function useReport() {
  return {schema: USE_REPORT_SCHEMA, profile: state.profile, retos: useEvidence(state, 'retos').map(r => retoSendable(r, state.profile)).filter(r => r.profile === state.profile), usage: useEvidence(state, 'usage').filter(u => u.profile === state.profile && validUsage(u))};
}
function retoContext() {
  // La sincronización puede reemplazar el objeto de estado durante el reto: se pide el actual.
  return {
    getState: () => state, save, reducedMotion, version: VERSION, announce, rerender: () => render(false),
    profile: () => activeProfile?.id || null, usage: usageHooks, sync: () => syncClassroom(),
    sound: (event) => riverAudio.play(event, state.sound, state.effectsVolume ?? .65),
    narrate: (text, onEnd) => narrate(text, onEnd),
  };
}
function openAssignedTask(task) {
  if (isGameRoundTask(task)) { queueAssignedRound(task); if (location.hash === '#rapido') render(false); else location.hash = '#rapido'; return; }
  begin(task.trail, false, task);
}
function raceReact(event,detail) {
  const scene = main.querySelector('.regatta');
  if (!scene) return;
  clearTimeout(reactionTimer);
  scene.dataset.response = event;
  const messages = {correct:textoUI.buenImpulsoLuma,recover:textoUI.esoEsRetomamosElRumbo,error:'Respira, mira la pista y vuelve a remar',pass:detail||textoUI.adelantamiento,start:textoUI.alAguaCadaAciertoDaUnImpulso};
  scene.querySelector('#race-message').textContent = messages[event] || textoUI.cadaRespuestaTeLlevaMasLejos;
  reactionTimer = setTimeout(() => {
    delete scene.dataset.response;
    if (scene.isConnected) scene.querySelector('#race-message').textContent = textoUI.cadaRespuestaTeLlevaMasLejos;
  }, event==='pass'?2200:1600);
}
function raceSettings() {
  return `<details class="race-settings"><summary>${rotulosUI.sonidoYMovimiento}</summary><label>${rotulosUI.efectos}<input id="effect-volume" type="range" min="0" max="100" value="${Math.round((state.effectsVolume ?? .65)*100)}"></label><label>${rotulosUI.rio}<input id="river-volume" type="range" min="0" max="100" value="${Math.round((state.riverVolume ?? .2)*100)}"></label><button id="reduce-motion" class="soft-button" aria-pressed="${!!state.reducedMotion}">${rotulosUI.reducirMovimiento}</button><p>${rotulosUI.activaParaEscucharTambienPuedesJugarEnSilencio}</p></details>`;
}
function bindRaceSettings() {
  document.body.classList.toggle('reduced-motion', !!state.reducedMotion);
  for (const [id,key] of [['effect-volume','effectsVolume'],['river-volume','riverVolume']]) {
    document.getElementById(id)?.addEventListener('input', e => {
      state[key] = Math.max(0, Math.min(1, Number(e.target.value)/100)); save(); syncRaceAudio();
    });
  }
  document.getElementById('reduce-motion')?.addEventListener('click', e => {
    state.reducedMotion = !state.reducedMotion;
    e.currentTarget.setAttribute('aria-pressed', String(state.reducedMotion));
    document.body.classList.toggle('reduced-motion', state.reducedMotion); save();
    if(launchCountdown)resetLaunch();
    if($('#launch-promise'))$('#launch-promise').textContent=reducedMotion()?'Salida directa · movimiento reducido':textoUI.texto321AlRio;
  });
}
let raceMove = null;
let riverMotion=null,riverFrame=null,arrivalMotion=null;
function disposeMotion(){cancelAnimationFrame(riverFrame);riverFrame=null;riverMotion?.dispose();riverMotion=null;arrivalMotion=null;}
function drawRiver(){
 riverFrame=null;
 if(!riverMotion?.scene.isConnected)return;
 if(arrivalMotion){
   const elapsed=arrivalMotion.session.race.elapsedMs+performance.now()-arrivalMotion.at;
   riverMotion.draw(raceStats(arrivalMotion.session),elapsed,reducedMotion(),true);
 }else{
   if(!state.current?.race||location.hash!=='#jugar'||document.hidden)return;
   riverMotion.draw(raceStats(state.current,raceElapsed()),raceElapsed(),reducedMotion());
   if(timerStart===null)return;
 }
 riverFrame=requestAnimationFrame(drawRiver);
}
function raceElapsed(){return (state.current?.race?.elapsedMs||0)+(timerStart===null?0:Math.min(60000,Math.max(0,performance.now()-timerStart)));}
function updateRace(){
 if(!state.current?.race||document.hidden||location.hash!=='#jugar'){raceObservation=null;return;}
 const scene=main.querySelector('.regatta');
 if(!scene)return;
 scene.classList.toggle('regatta-paused',timerStart===null);
 const ms=raceElapsed(),r=raceStats(state.current,ms);
 if(riverMotion?.scene!==scene){disposeMotion();riverMotion=new RiverMotion(scene,r.progress);}
 if(riverFrame===null)drawRiver();
 r.rank=1+r.bots.filter(p=>p>riverMotion.position).length;
 scene.querySelectorAll('[data-racer]').forEach(el=>{const i=Number(el.dataset.racer);if(i)el.dataset.effort=rivalEffort(state.current.race,i,ms);});
 if(raceObservation?.scene===scene && r.rank<raceObservation.rank && riverMotion.velocity>0){
   const gained=raceObservation.rank-r.rank;
   const message=r.rank===1?textoUI.vasEnCabeza:interpolarInterfaz(textoUI.adelantas, `${gained===1?rotulosUI.unPuesto:gained+' puestos'}`);
   raceReact('pass',message);
   announce(message);
   clearTimeout(passSoundTimer);
   const id=state.current.id;
   passSoundTimer=setTimeout(()=>{if(state.current?.id===id && timerStart!==null && !document.hidden && location.hash==='#jugar')riverAudio.play('pass',state.sound,state.effectsVolume??.65);},240);
 }
 raceObservation={scene,rank:r.rank,progress:r.progress};
 if($('#race-position'))$('#race-position').textContent=r.rank+' / 4';
 if($('#race-clock'))$('#race-clock').textContent=(ms/1000).toFixed(1)+' s';
}
setInterval(updateRace,120);
function storageWarning() {
  const el = $("#storage-alert");
  el.hidden = false;
  el.textContent =
    textoUI.noSePudoGuardarEnEsteDispositivoExporta;
}
function keepLocalBranch() {
  const text=JSON.stringify(state);
  const saved=preserveProfileBranch(localStorage,activeProfile.id,text,lastBranchKey);
  lastBranchKey=saved.key;lastBranchText=text;
  return saved;
}
function reconcileProfile(saved, notify=false) {
  const result=profileWriteDisposition(localBaseline,JSON.stringify(state),saved);
  if(result==='unchanged')return localConflict?'blocked':'write';
  if(result==='same'||result==='adopt'){
    if(result==='adopt'){
      const incoming=JSON.parse(saved || 'null');
      if(!incoming || incoming.profile!==activeProfile.id || !Array.isArray(incoming.sessions) || !Array.isArray(incoming.teacher))throw Error('invalid_profile');
      state=incoming;
      resumeRequired=!!state.current;
    }
    if(localConflict){
      if(portablePausedByLocal)portableConflict=false;
      localConflict=false;portablePausedByLocal=false;localConflictArchived=false;
      const alert=$('#storage-alert');if(alert)alert.hidden=true;
    }
    localBaseline=saved;storageOK=true;
    if(result==='adopt' && !document.hidden)queueMicrotask(()=>render(false));
    return 'settled';
  }
  if(localConflict && localConflictArchived && lastBranchText===JSON.stringify(state))return 'blocked';
  const first=!localConflict;
  if(first){portablePausedByLocal=!portableConflict;localConflict=true;portableConflict=true;stopTimer(true);flushReflection?.();}
  storageOK=false;
  let created=false;
  try{created=keepLocalBranch().created;localConflictArchived=true;}catch{localConflictArchived=false;}
  if(first){
    const alert=$('#storage-alert');alert.hidden=false;
    alert.textContent=localConflictArchived?textoUI.laVersionDeEstaPestanaEstaGuardadaPor:textoUI.noSePudoGuardarUnaCopiaDelProgreso;
    if(notify && created)announce(textoUI.seConservaronLasDosVersionesDelProgreso);
    if(notify && !document.hidden)render(false);
  }
  return 'blocked';
}
function save() {
  if(!KEY || !activeProfile) return;
  if(!localConflict)updateProjectClock(state,projectRoute(),!document.hidden);
  try {
    const previous=localStorage.getItem(KEY),stored=JSON.parse(previous||'null');
    if(localBaseline!==null && (previous!==localBaseline || localConflict)){
      if(reconcileProfile(previous)!=='write')return;
    }
    if(stored?.multiplayerHistory)state.multiplayerHistory=mergeMultiplayer(state.multiplayerHistory||[],stored.multiplayerHistory);
    if (deviceDeliveries) {
      const restored = deviceDeliveries.recover(state);
      const written = deviceDeliveries.saveChanges(stored, state);
      journalNotice(restored && written);
    }
    const serialized=JSON.stringify(state);
    if(previous!==serialized){
      const latest=localStorage.getItem(KEY);
      if(latest!==previous && reconcileProfile(latest)!=='write')return;
      localStorage.setItem(KEY,serialized);localBaseline=serialized;schedulePortableSync();}
    storageOK = true;
  } catch {
    storageOK = false;
    if(!localConflict)storageWarning();
  }
}
function portableMessage(message) {
  portableNotice=message;
  const node=$('#portable-status');if(node)node.textContent=message;
}
function schedulePortableSync(delay=30000) {
  if(!activeProfile||!portableAuth(localStorage,activeProfile.id)||portableConflict||portableSyncTimer)return;
  portableSyncTimer=setTimeout(()=>{portableSyncTimer=null;syncPortable();},delay);
}
async function syncPortable() {
  if(portableBusy||portableConflict||!activeProfile||!navigator.onLine||!storageOK)return;
  const id=activeProfile.id,auth=portableAuth(localStorage,id);
  if(!auth)return;
  if(portableBaseRevision!==auth.revision){portableConflict=true;portableMessage(textoUI.otraPestanaConfirmoUnaRevisionDistintaSeDetuvoLa);return;}
  portableBusy=true;portableMessage('Guardado local; enviando copia cifrada…');
  try {
    const sentState=JSON.stringify(state);
    const hadPending=!!auth.pending;
    const next=await uploadPortable(activeProfile,state,auth,fetch,pending=>{
      const current=portableAuth(localStorage,id);
      if(current?.token!==auth.token||current.revision!==auth.revision)throw Error(textoUI.laCuentaCambioDuranteElGuardadoVuelveA);
      storePortableAuth(localStorage,id,{...current,pending});
    });
    const latest=portableAuth(localStorage,id);
    if(latest?.token===auth.token&&latest.revision===auth.revision){storePortableAuth(localStorage,id,next);if(activeProfile?.id===id)portableBaseRevision=next.revision;}
    else if(activeProfile?.id===id){portableConflict=true;portableMessage(textoUI.otraPestanaCambioLaCuentaDuranteElEnvioRevisa);return;}
    if(activeProfile?.id===id){if(hadPending||JSON.stringify(state)!==sentState){portableMessage(textoUI.unaCopiaQuedoConfirmadaLosCambiosPosterioresSiguenPendientes);schedulePortableSync(1000);}else portableMessage('Progreso confirmado en la nube: '+new Date(next.syncedAt).toLocaleString('es'));}
  }catch(error){
    if(activeProfile?.id===id){if(error.status===409)portableConflict=true;portableMessage(spanishError(error)+' El progreso local se conserva.');}
  }finally{portableBusy=false;}
}
window.addEventListener('online',()=>schedulePortableSync(1000));
// C27: un «Reto de la semana» que quedó a medias (página cerrada) se anota como abandonado.
if (storageOK && activeProfile) {
  if (deviceDeliveries) journalNotice(deviceDeliveries.recover(state));
  const lost = retoRecoverPending(state);
  if (lost) usageClose(lost.id, 'abandonada', {answered: lost.responses.length, attempts: lost.responses.length, correct: lost.score.correct, activeMs: lost.clockMs ?? lost.responses.reduce((sum, r) => sum + (r.ms || 0), 0), now: null});
  usageSweep(state.usage, [state.current?.id,state.workshop?.id,state.mission?.id]);
}
if (!storageOK) storageWarning();
else save();
if(!needsRaceStart(state.current))interruptTiming(state.current?.questions[state.current.index]);
function announce(text) {
  $("#announce").textContent = text;
}
function classroomSyncContext() {
  const link = state.classroom;
  if (!activeProfile || state.profile !== activeProfile.id || !link?.enabled) return null;
  return {profile: activeProfile.id, classId: link.classId, endpoint: link.endpoint, role: link.role, token: link.token,
    available: navigator.onLine && storageOK && !localConflict, retryAt: link.retryAt, serverRetryAt: link.serverRetryAt};
}
const classroomQueue = createClassroomSyncQueue(classroomSyncContext, runClassroomExchange, displayQueuedDeliveries);
function displayQueuedDeliveries() {
  for (const button of main.querySelectorAll('button[data-send-record]')) {
    const queued = classroomQueue.has(button.dataset.sendKind, button.dataset.sendRecord);
    if (queued && !button.dataset.queueLabel) {
      button.dataset.queueLabel = button.textContent;
      button.textContent = textoUI.enColaDeEnvio;
      button.disabled = true;
    } else if (!queued && button.dataset.queueLabel) {
      button.textContent = button.dataset.queueLabel;
      delete button.dataset.queueLabel;
      button.disabled = false;
    }
  }
}
function refreshDeliveryControls() {
  for (const container of main.querySelectorAll('[data-delivery-kind]')) {
    const {deliveryKind: kind, deliveryId: id} = container.dataset;
    const list = kind === 'retos' ? useEvidence(state, kind) : state[kind];
    const record = list?.find(item => item.id === id);
    if (record) container.outerHTML = deliveryControlHTML(state, kind, record);
  }
}
main.addEventListener('click', event => {
  const button = event.target.closest('button[data-send-record]');
  if (!button) return;
  if (!navigator.onLine) { announce(textoUI.sinConexionLaEntregaSiguePendienteEnEsteDispositivo); return; }
  syncClassroom({manual: true, target: {kind: button.dataset.sendKind, id: button.dataset.sendRecord}});
});
function classroomHTML(showTasks = true) {
  const link=state.classroom,teacherRole=activeProfile?.role==='teacher';
  const pending=link && !teacherRole ? studentDeliverySummary(state) : null;
  const pendingTotal=pending?Object.values(pending).reduce((total,count)=>total+count,0):0;
  return `<section class="panel"><h2>${teacherRole ? panelText.server : rotulosUI.compartirConMiDocente}</h2><p id="sync-progress" role="status"></p>${link?`<p>${interpolarInterfaz(rotulosUI.aulaVinculada, `${esc(new URL(link.endpoint).host)}`, `${teacherRole?(link.enabled?rotulosUI.consultaAutomaticaDeInformesHabilitada:rotulosUI.conexionPausadaNoSeConsultanInformesAutomaticamente):interpolarInterfaz(rotulosUI.elAulaAunNoHaConfirmadoEstasEntregasAventuras, `${pending.sessions}`, `${pending.retos}`, `${pending.rounds}`, `${pending.usage}`, `${pending.projects}`, `${pending.multiplayer}`)}`)}</p>${pending?roundReviewHTML(state):''}<p>${teacherRole?(link.lastSyncAt?rotulosUI.ultimaConsultaDelAula+esc(new Date(link.lastSyncAt).toLocaleString('es')):rotulosUI.todaviaSinConsultaConfirmadaDelAula):(link.lastReceipt?rotulosUI.ultimoAcuseDeEntrega+esc(new Date(link.lastReceipt).toLocaleString('es')):rotulosUI.todaviaSinAcuseDeEntregaGuardado)}</p><p role="status">${esc(link.error||'')}</p><div class="button-row"><button id="sync-now" class="primary" ${link.enabled?'':'disabled'}>${!link.enabled?rotulosUI.conexionPausada:pendingTotal?rotulosUI.enviar+pendingTotal+(pendingTotal===1?rotulosUI.registroPendiente:rotulosUI.registrosPendientes):rotulosUI.conectarAhora}</button>${!link.enabled?`<p>${rotulosUI.paraReanudarVuelveAVincularLaInvitacionDel}</p>`:''}<button id="unlink-class" class="secondary">${rotulosUI.desvincular}</button></div>`:`<p>${rotulosUI.importaUnaInvitacionEntregadaPorLaPersonaResponsable}</p>`}
  <details><summary>${link?rotulosUI.cambiarInvitacion:rotulosUI.vincularConUnAula}</summary>${teacherRole ? '<p>' + panelText.invitationHelp + '</p>' : `<p>${rotulosUI.laInvitacionContieneLaDireccionDelAulaY}</p><p>${rotulosUI.elAulaTambienRecibeElRegistroDeLas}</p>`}<label>${rotulosUI.archivoDeInvitacion}<input id="class-invite" type="file" accept=".json,application/json"></label><p id="class-status" role="status"></p></details>
  ${showTasks ? taskListHTML(state,teacherRole) : ''}
  ${showTasks && teacherRole && link ? taskFormHTML(state) : ''}<p class="micro">${rotulosUI.laConfirmacionRegistraRecepcionTecnicaNoQueEl}</p></section>`;
}
// Persist delivery metadata before presenting it or starting a report POST.
function persistClassroomMutation(id, snapshot, mutate) {
  const active = activeProfile?.id === id ? {state, baseline: localBaseline, conflict: localConflict} : null;
  try {
    const {candidate, serialized} = writeClassroomMutation(localStorage, profileKey(id), snapshot.classroom, mutate, active);
    if (active) {
      // Project controls keep a reference to the active profile while a classroom request is in flight.
      Object.assign(state,candidate);
      localBaseline = serialized;
      storageOK = true;
    }
    return candidate;
  } catch (error) {
    if (active && error.profileConflict) save(); // La ruta ordinaria conserva la rama en conflicto.
    if (active && !error.profileConflict && !localConflict && error.name === 'QuotaExceededError') {
      storageOK = false;
      storageWarning();
    }
    throw error;
  }
}
function syncClassroom(options = {}) {
  const current = classroomSyncContext();
  if (options.manual === true && (!current?.available || Date.now() < (current.serverRetryAt || 0)))
    announce(state.classroom?.error || textoUI.laEntregaSigueEnEsteDispositivoSeRequiereConexion);
  return classroomQueue.request(options);
}
async function runClassroomExchange(options) {
  const manual = options.manual;
  const id=state.profile,snapshot=structuredClone(state);
  try {
    let batches=0;
    const store=(part)=>{
      const applied=persistClassroomMutation(id,snapshot,current=>applyExchange(current,part));
      if(deviceDeliveries && snapshot.classroom.role==='student' && !deviceDeliveries.recordReceipts(applied,part) && activeProfile?.id===id)journalNotice(false);
      return applied;
    };
    const progress=(label)=>{
      if(activeProfile?.id!==id)return;
      const status=main.querySelector('#aula-sync-status,#sync-progress');
      if(status)status.textContent=label;
    };
    progress(textoUI.consultandoElAula);
    await drainClassroom(snapshot,fetch,{target:options.target,isolateRejected:manual,store,
      stillCurrent:()=>activeProfile?.id===id&&navigator.onLine,
      onAttempt:event=>persistClassroomMutation(id,snapshot,current=>applyDeliveryAttempt(current,event)),
      onPage:part=>{store(part);progress('Recibidos '+(++batches)+textoUI.lotesConsultandoElAula);},
      onBatch:part=>{store(part);progress('Enviados '+(++batches)+' lotes.');}});
  }catch(e){
    if(activeProfile?.id===id&&state.classroom?.enabled&&state.classroom.token===snapshot.classroom.token&&state.classroom.classId===snapshot.classroom.classId&&state.classroom.endpoint===snapshot.classroom.endpoint&&state.classroom.role===snapshot.classroom.role){
      if (!localConflict && !e.profileConflict) {
        try {
          persistClassroomMutation(id, snapshot, current => {
            const link = current.classroom;
            link.error = e.message; link.retryAt = Date.now() + (e.retryAfter || 60) * 1000;
            if ([429, 503].includes(e.status)) link.serverRetryAt = link.retryAt;
          });
        } catch { /* El vínculo o la copia local cambiaron mientras fallaba la red. */ }
      }
      const status=main.querySelector('#aula-sync-status,#sync-progress');if(status)status.textContent=spanishError(e);
      if (manual) announce(e.message);
    }
  }
  finally {if(activeProfile?.id===id&&['#docentes','#progreso','#aula'].includes(location.hash)&&!(location.hash==='#aula'&&main.contains(document.activeElement)&&document.activeElement.matches('input,textarea,select'))){if(main.querySelector('#class-task[data-task-dirty="true"]')){const notice=main.querySelector('#task-preview-status');if(notice)notice.textContent=textoUI.consultaDelAulaTerminadaTuBorradorSeConservaAl+(state.classroom?.error||'');}else if(location.hash==='#aula' && main.querySelector('.teaching-insights') && activeProfile?.role==='teacher') {
      const getContext=()=>JSON.stringify([activeProfile?.id,state.classroom?.classId,state.classroom?.endpoint,state.classroom?.role,location.hash]);
      refreshTeacherReading(main,{getContext,render:()=>render(false)});
    }else render(false);}
    if (activeProfile?.id === id) refreshDeliveryControls();

  }
}
function bindClassroom() {
  const taskPreview = bindTaskFields(main,{link:state.classroom,uid});
  $('#sync-now')?.addEventListener('click',()=>syncClassroom({manual:true}));
  $('#unlink-class')?.addEventListener('click',()=>{classroomQueue.clear();delete state.classroom;save();render(false);});
  $('#class-invite')?.addEventListener('change',async e=>{
    try {
      const file=e.target.files[0];if(!file||file.size>10000)throw Error(textoUI.invitacionDemasiadoGrande);
      const link=readInvitation(JSON.parse(await file.text()),activeProfile.role);
      if(!confirm(activeProfile.role === 'teacher' ? panelText.confirmLink(new URL(link.endpoint).origin) : interpolarInterfaz(textoUI.vincularEstePerfilConSeCompartiranLosInformesCompletos, `${new URL(link.endpoint).origin}`)))return;
      if(state.classroom?.endpoint!==link.endpoint||state.classroom?.token!==link.token)state.cloudRevision=0;
      classroomQueue.clear();state.classroom=link;save();render(false);syncClassroom();
    }catch(err){$('#class-status').textContent=spanishError(err);}
  });
  main.querySelectorAll('#class-task,#class-task-legacy').forEach(form=>form.addEventListener('submit',async e=>{
    e.preventDefault();const b=e.currentTarget.querySelector('button[type=submit],button:not([type])');b.disabled=true;
    const f=new FormData(e.currentTarget),id=state.profile,link=structuredClone(state.classroom);
    try {const tasks=validateTasks([...(link.tasks||[]),(e.currentTarget.id==='class-task-legacy'?legacyTaskFromForm(f,uid):taskPreview.taskForPublish(f,link))]);const result=await classroomRequest(link,'/tasks',{tasks,expectedRevision:link.taskRevision});if(state.profile===id&&state.classroom?.token===link.token){state.classroom.tasks=validateTasks(result.tasks);state.classroom.taskRevision=result.revision;save();render(false);}}
    catch(err){if(state.profile===id&&state.classroom?.token===link.token&&state.classroom?.classId===link.classId&&state.classroom?.endpoint===link.endpoint){state.classroom.error=err.message;save();const status=form.querySelector('#task-preview-status');if(status){taskPreview?.invalidate();const preview=form.querySelector('#task-preview');if(preview){preview.hidden=true;preview.innerHTML='';}status.textContent=textoUI.noSePublicoTuBorradorSigueAqui+err.message+' Revisa la vista previa antes de reintentar.';form.dataset.taskDirty='true';}else{let message=form.querySelector('[data-publish-error]');if(!message){message=document.createElement('p');message.dataset.publishError='true';message.setAttribute('role','status');form.append(message);}message.textContent=textoUI.noSePublicoElBorradorSeConserva+err.message;}}}
    finally{if(form.id==='class-task')b.disabled=!form.querySelector('#task-preview')||form.querySelector('#task-preview').hidden;else b.disabled=false;}
  }));
}
window.addEventListener('online',syncClassroom);
setInterval(()=>{if(!document.hidden)syncClassroom();},60000);
function portablePanel() {
  if(!activeProfile)return `<section class="panel"><h2>${rotulosUI.entrarConMiCodigo}</h2><p>${rotulosUI.recuperaTuCuentaEnEsteDispositivoYContinua}</p><form id="portable-login" class="profile-form"><label>${rotulosUI.codigoDeCuenta}<input name="code" autocomplete="off" required></label><label>${rotulosUI.contrasenaDeLaCuenta}<input name="password" type="password" autocomplete="current-password" required></label><button class="primary">${rotulosUI.recuperarProgreso}</button></form><p id="portable-status" role="status">${esc(portableNotice)}</p></section>`;
  const auth=portableAuth(localStorage,activeProfile.id);
  if(!auth)return `<section class="panel"><h2>${rotulosUI.guardarMiProgresoEnLaNube}</h2><p>${rotulosUI.creaUnaCuentaConCodigoYContrasenaLa}</p><form id="portable-create" class="profile-form"><label>${rotulosUI.contrasenaDeLaCuenta}<input name="password" type="password" minlength="10" maxlength="128" autocomplete="new-password" required></label><label>${rotulosUI.repetirContrasena}<input name="repeat" type="password" minlength="10" maxlength="128" autocomplete="new-password" required></label><button class="primary">${rotulosUI.crearCuentaYGuardarCopiaCifrada}</button></form><p id="portable-status" role="status">${esc(portableNotice)}</p></section>`;
  return `<section class="panel"><h2>${rotulosUI.miProgresoEnLaNube}</h2><p>${portableConflict?rotulosUI.seDetectoUnaVersionMasRecienteEnOtro:rotulosUI.tuCuentaEstaVinculadaElProgresoSeGuarda}</p><p id="portable-status" role="status">${portableNotice?esc(portableNotice):interpolarInterfaz(rotulosUI.ultimaConfirmacionEnLaNubeLosCambiosPosterioresPueden, `${esc(auth.syncedAt?new Date(auth.syncedAt).toLocaleString('es'):'sin confirmar')}`)}</p><p>${auth.code?`${rotulosUI.codigoParaEntrarEnOtroDispositivo}<strong class="account-code">${esc(auth.code)}</strong>`:rotulosUI.elCodigoAnteriorNoSeGuardoEnEste}</p><div class="button-row"><button id="portable-sync" class="secondary">${rotulosUI.sincronizarAhora}</button><button id="portable-load" class="soft-button">${rotulosUI.recuperarCopiaConfirmada}</button><button id="portable-unlink" class="soft-button">${rotulosUI.desvincularEsteDispositivo}</button></div><p class="micro">${rotulosUI.alRecuperarTuProgresoSeGuardaUnaCopia}</p></section>`;
}
function profilesScreen() {
  let profiles=[];try{profiles=profileList(localStorage);}catch{return `<section class="panel"><h1>${rotulosUI.noSePudoAbrirLaListaDePerfiles}</h1><p>${rotulosUI.noSePudieronLeerLosDatosGuardadosSe}</p></section>`;}
  return `<header class="page-head"><span class="eyebrow">${rotulosUI.unCuadernoParaCadaPersona}</span><h1>${rotulosUI.quienVaAUsarSendero}</h1><p>${rotulosUI.puedesJugarSinConexionYActivarUnaCuenta}</p></header>${portablePanel()}
  ${activeProfile?`<section class="panel"><h2>${interpolarInterfaz(rotulosUI.estasUsando, `${esc(activeProfile.name)}`)}</h2><div class="button-row"><a class="primary" href="${activeProfile.role === 'teacher' ? '#aula' : '#explorar'}">${rotulosUI.continuar}</a><button class="secondary" id="logout">${rotulosUI.cerrarSesion}</button></div><details><summary>${rotulosUI.miAliasYContrasenaDeEsteDispositivo}</summary><p>${rotulosUI.cambiarEstaContrasenaLocalNoCambiaLaContrasena}</p><form id="edit-profile" class="profile-form"><label>${rotulosUI.alias}<input name="alias" value="${esc(activeProfile.name)}" minlength="2" maxlength="24" required></label>${activeProfile.password?`<label>${rotulosUI.contrasenaLocalActual}<input name="previous" type="password" autocomplete="current-password" required></label>`:`<p>${rotulosUI.tuRegistroAnteriorEstaConservadoAnadeUnaContrasena}</p>`}<label>${rotulosUI.nuevaContrasenaLocal}<input name="password" type="password" autocomplete="new-password" minlength="6" maxlength="128" ${activeProfile.password?'':'required'}></label><button class="primary">${rotulosUI.guardarCambios}</button></form></details>${activeProfile.role==='student'?`<details open><summary>${rotulosUI.miEscuelaGradoGrupoYNumeroDeLista}</summary><form id="edit-enrollment" class="profile-form">${enrollmentFields(state.enrollment)}<p>${rotulosUI.losCambiosSeAplicanALasActividadesNuevas}</p><button class="primary">${rotulosUI.guardarDatosEscolares}</button></form></details>`:''}</section>`:''}
  ${profiles.length?`<section class="panel"><h2>${rotulosUI.entrarEnUnPerfil}</h2><form id="login-profile" class="profile-form"><label>${rotulosUI.perfil}<select name="profile">${profiles.map(p=>`<option value="${esc(p.id)}">${esc(p.name)} · ${p.role==='teacher'?'Docente':rotulosUI.estudiante}${p.password?'':rotulosUI.sinContrasena}</option>`).join('')}</select></label><label>${rotulosUI.contrasena}<input name="password" type="password" autocomplete="current-password" maxlength="128"></label><button class="primary">${rotulosUI.entrar}</button></form></section>`:''}
  ${profiles.length<8?`<section class="panel"><h2>${rotulosUI.crearUnPerfil}</h2><form id="create-profile" class="profile-form"><label>${rotulosUI.alias}<input name="alias" minlength="2" maxlength="24" autocomplete="nickname" placeholder="${rotulosUI.porEjemploColibri}" required></label><label>${rotulosUI.usareSenderoComo}<select name="role"><option value="student">${rotulosUI.estudiante}</option><option value="teacher">${rotulosUI.docenteOAcompanante}</option></select></label><label>${rotulosUI.contrasena}<input name="password" type="password" autocomplete="new-password" minlength="6" maxlength="128" required></label><label>${rotulosUI.repetirContrasena}<input name="repeat" type="password" autocomplete="new-password" minlength="6" maxlength="128" required></label>${enrollmentFields()}<button class="primary">${rotulosUI.crearYEntrar}</button></form></section>`:''}
  <section class="panel"><h2>${rotulosUI.copiaProtegidaYRecuperacion}</h2><p>${rotulosUI.conservaAventurasPartidaPendienteYAdaptacionLaContrasena}</p>${activeProfile?`<form id="backup-profile" class="profile-form"><label>${rotulosUI.contrasenaParaElRespaldo}<input name="password" type="password" minlength="10" maxlength="128" autocomplete="new-password" required></label><button class="primary">${rotulosUI.descargarCopiaProtegida}</button></form>`:''}<form id="restore-profile" class="profile-form"><label>${rotulosUI.archivoDeRespaldo}<input name="file" type="file" accept=".json,application/json" required></label><label>${rotulosUI.contrasenaDelRespaldo}<input name="password" type="password" minlength="10" maxlength="128" required></label><label>${rotulosUI.nuevaContrasenaDelPerfil}<input name="new-password" type="password" minlength="6" maxlength="128" autocomplete="new-password" required></label><button class="secondary">${rotulosUI.recuperarPerfil}</button></form><p class="micro">${rotulosUI.laCopiaEstaCifradaLosDatosActivosDel}</p></section>${cloudProfileHTML(activeProfile,state)}<p id="profile-message" role="status"></p><p class="micro">${rotulosUI.hastaOchoPerfilesPorInstalacionElAccesoLocal}</p>`;
}
function enterProfile(p,s,navigate=true) {
  stopTimer(true);save();
  if(KEY && !storageOK)throw Error(textoUI.noSePudoGuardarElPerfilAnteriorExporta);
  classroomQueue.clear();
  activeProfile=p;KEY=profileKey(p.id);state=s;portableConflict=false;localConflict=false;localConflictArchived=false;portableNotice='';localBaseline=localStorage.getItem(KEY);portableBaseRevision=portableAuth(localStorage,p.id)?.revision??null;resumeRequired=false;
  if (deviceDeliveries) journalNotice(deviceDeliveries.recover(state));
  if(!needsRaceStart(state.current))interruptTiming(state.current?.questions[state.current.index]);
  sessionStorage.setItem('sendero.active',p.id);
  if(p.password)localStorage.removeItem(LAST_ACTIVE);else localStorage.setItem(LAST_ACTIVE,p.id);
  if(!navigate)return;
  location.hash=p.role==='teacher'?'#aula':'#explorar';render();syncClassroom();
  if(portableAuth(localStorage,p.id))schedulePortableSync(1000);
}
function bindProfiles() {
  $('#portable-create')?.addEventListener('submit',async event=>{
    event.preventDefault();const form=event.currentTarget,button=form.querySelector('button'),values=new FormData(form);button.disabled=true;
    let generatedCode='';const id=activeProfile?.id;
    try{
      if(values.get('password')!==values.get('repeat'))throw Error(textoUI.lasContrasenasNoCoinciden);
      stopTimer(true);flushReflection?.();save();if(!storageOK)throw Error(textoUI.noSePudoConfirmarElGuardadoLocal);
      const result=await createPortable(activeProfile,state,values.get('password'),localStorage,fetch,code=>{generatedCode=code;if(activeProfile?.id===id&&form.isConnected)portableMessage(textoUI.codigoGenerado+code+textoUI.conservaloMientrasSeConfirmaLaCuenta);});
      if(activeProfile?.id!==id||!form.isConnected)return;
      portableBaseRevision=result.auth.revision;
      form.remove();portableMessage(textoUI.cuentaCreadaYCopiaConfirmadaTuCodigoEs+result.code+textoUI.guardaloConLaContrasenaFueraDeEsteDispositivoNo+(result.localSaved?'':textoUI.esteNavegadorNoPudoConservarLaCredencialUsaEl));
    }catch(error){if(activeProfile?.id===id&&form.isConnected)portableMessage(spanishError(error)+' El progreso local se conserva.'+(generatedCode?textoUI.codigoGenerado2+generatedCode+textoUI.siLaRespuestaDelServidorSePerdioPruebaRecuperarlo:''));button.disabled=false;}
  });
  $('#portable-login')?.addEventListener('submit',async event=>{
    event.preventDefault();const form=event.currentTarget,button=form.querySelector('button'),values=new FormData(form);button.disabled=true;
    try{
      if(activeProfile)throw Error(textoUI.cierraElPerfilActivoAntesDeRecuperarOtro);
      const {snapshot,auth}=await loginPortable(values.get('code'),values.get('password'));
      if(activeProfile||!form.isConnected)throw Error(textoUI.laPantallaCambioDuranteLaRecuperacionNoSe);
      const current=localStorage.getItem(profileKey(snapshot.profile.id));
      if(current&&!confirm(textoUI.yaExisteUnaCopiaDeEstePerfilEn))return;
      if(activeProfile||!form.isConnected)throw Error(textoUI.laPantallaCambioDuranteLaRecuperacionNoSe);
      const authKey=`sendero.portable.${snapshot.profile.id}`,priorAuth=localStorage.getItem(authKey);
      let p;
      try{p=await restoreSnapshot(localStorage,snapshot,values.get('password'),{beforeWrite:()=>{if(activeProfile||!form.isConnected)throw Error(textoUI.laPantallaCambioDuranteLaRecuperacionNoSe);},afterWrite:profile=>storePortableAuth(localStorage,profile.id,auth)});}
      catch(error){if(priorAuth===null)localStorage.removeItem(authKey);else localStorage.setItem(authKey,priorAuth);throw error;}
      portableConflict=false;
      enterProfile(p,snapshot.state);location.hash='#perfiles';render(false);portableMessage(textoUI.progresoRecuperadoDesdeLaNubeLaInvitacionDelAula);
    }catch(error){if(!activeProfile&&form.isConnected)portableMessage(spanishError(error)+textoUI.siSoloSeRecuperoUnaParteConservaEsteNavegador);}finally{button.disabled=false;}
  });
  $('#portable-sync')?.addEventListener('click',syncPortable);
  $('#portable-load')?.addEventListener('click',async()=>{
    if(!activeProfile)return;
    const id=activeProfile.id,key=profileKey(id),auth=portableAuth(localStorage,id);
    try{
      if(!auth)throw Error(textoUI.laCuentaYaNoEstaVinculadaEnEste);
      const result=await fetchPortable(auth);
      if(result.snapshot.profile.id!==id)throw Error(textoUI.laCuentaYElPerfilNoCorresponden);
      if(activeProfile?.id!==id||KEY!==key||portableAuth(localStorage,id)?.token!==auth.token)throw Error(textoUI.cambioElPerfilDuranteLaConsultaVuelveA);
      if(!confirm(textoUI.seConservaraUnaCopiaLocalAnteriorYSe))return;
      if(activeProfile?.id!==id||KEY!==key||portableAuth(localStorage,id)?.revision!==auth.revision)throw Error(textoUI.cambioElPerfilOSuCopiaDuranteLa);
      stopTimer(true);flushReflection?.();
      if(localConflict)keepLocalBranch();
      else{save();if(!storageOK)throw Error(textoUI.noSePudoConfirmarElGuardadoLocalConserva);}
      const previous=localStorage.getItem(key),authKey=`sendero.portable.${id}`,previousAuth=localStorage.getItem(authKey);
      localStorage.setItem(`sendero.restore.previous.${id}.${Date.now()}`,previous);
      try {
        localStorage.setItem(key,JSON.stringify(result.snapshot.state));
        storePortableAuth(localStorage,id,{...auth,revision:result.revision,syncedAt:new Date().toISOString(),pending:undefined});
      }catch(error){
        try{if(previous===null)localStorage.removeItem(key);else localStorage.setItem(key,previous);if(previousAuth===null)localStorage.removeItem(authKey);else localStorage.setItem(authKey,previousAuth);}catch{throw Error(textoUI.restauracionParcialConservaEsteNavegadorYRecuperaLa);}
        throw error;
      }
      state=result.snapshot.state;localBaseline=localStorage.getItem(key);localConflict=false;localConflictArchived=false;storageOK=true;portableBaseRevision=result.revision;resumeRequired=!!state.current;
      portableConflict=false;render(false);portableMessage(textoUI.copiaRemotaRecuperadaElEstadoAnteriorQuedoConservadoEn);
    }catch(error){if(activeProfile?.id===id)portableMessage(spanishError(error));}
  });
  $('#portable-unlink')?.addEventListener('click',async()=>{
    if(!activeProfile||!confirm(textoUI.seRevocaraElAccesoALaNubeDe))return;
    const id=activeProfile.id,auth=portableAuth(localStorage,id);
    try{await revokePortable(auth);if(activeProfile?.id!==id)return;localStorage.removeItem(`sendero.portable.${id}`);render(false);portableMessage('Dispositivo desvinculado. El progreso local permanece.');}
    catch(error){if(activeProfile?.id===id)portableMessage(textoUI.noSeConfirmoLaRevocacion+error.message+textoUI.vuelveAIntentarloCuandoHayaConexion);}
  });
  $('#edit-enrollment')?.addEventListener('submit',e=>{e.preventDefault();try{state.enrollment=enrollmentFromForm(new FormData(e.currentTarget));save();if(!storageOK)throw Error(textoUI.noSePudieronGuardarLosDatos);$('#profile-message').textContent=textoUI.datosEscolaresGuardadosLasActividadesAnterioresConservanSus;syncClassroom();}catch(error){$('#profile-message').textContent=spanishError(error);}});
  const role=$('#create-profile select[name=role]');role?.addEventListener('change',()=>{const fields=$('#create-profile .enrollment-fields');fields.hidden=role.value!=='student';fields.disabled=role.value!=='student';});
  $('#backup-profile')?.addEventListener('submit',async e=>{
    e.preventDefault();const form=e.currentTarget,b=form.querySelector('button');b.disabled=true;
    try {stopTimer(true);save();const copy=await encryptBackup(activeProfile,state,new FormData(form).get('password'));download(`sendero-respaldo-${profileCode()}.json`,JSON.stringify(copy),'application/json');form.reset();$('#profile-message').textContent=textoUI.copiaPreparadaConservaTambienSuContrasena;}
    catch(err){$('#profile-message').textContent=spanishError(err);}finally{b.disabled=false;}
  });
  $('#restore-profile')?.addEventListener('submit',async e=>{
    e.preventDefault();const form=e.currentTarget,b=form.querySelector('button');b.disabled=true;
    try {const f=new FormData(form),file=f.get('file');if(file.size>30*1024*1024)throw Error(textoUI.elRespaldoSupera30Mb);const copy=await decryptBackup(JSON.parse(await file.text()),f.get('password'));
      if(!confirm(interpolarInterfaz(textoUI.restaurarElPerfilSiYaExisteSeReemplazaraSu, `${copy.profile.name}`)))return;
      stopTimer(true);save();await restoreSnapshot(localStorage,copy,f.get('new-password'));classroomQueue.clear();activeProfile=null;KEY=null;state=fresh();portableNotice='';localBaseline=null;portableBaseRevision=null;sessionStorage.removeItem('sendero.active');localStorage.removeItem(LAST_ACTIVE);render(false);$('#profile-message').textContent=textoUI.perfilRecuperadoEntraConLaNuevaContrasena;
    }catch(err){$('#profile-message').textContent=spanishError(err);}finally{b.disabled=false;}
  });
  $('#logout')?.addEventListener('click',()=>{
    stopTimer(true);save();if(!storageOK)return;classroomQueue.clear();activeProfile=null;KEY=null;state=fresh();portableNotice='';localBaseline=null;portableBaseRevision=null;sessionStorage.removeItem('sendero.active');render(false);
  });
  for(const id of ['create-profile','login-profile','edit-profile']) {
    $('#'+id)?.addEventListener('submit',async e=>{
      e.preventDefault();const form=e.currentTarget,button=form.querySelector('button');button.disabled=true;
      const data=new FormData(form);
      try {
        if(id==='create-profile') {
          if(data.get('password')!==data.get('repeat'))throw Error(textoUI.lasContrasenasNoCoinciden);
          const s=fresh(),p=await createProfile(localStorage,data.get('alias'),data.get('password'),data.get('role'),s,data.get('role')==='student'?enrollmentFromForm(data):{});enterProfile(p,s);
        } else if(id==='login-profile') {
          const result=await loginProfile(localStorage,data.get('profile'),data.get('password'));cardSelected=true;enterProfile(result.profile,result.state);
        } else {
          activeProfile=await updateProfile(localStorage,activeProfile.id,data.get('alias'),data.get('previous')||'',data.get('password'));render(false);$('#profile-message').textContent='Cambios guardados.';
        }
      } catch(error) {$('#profile-message').textContent=spanishError(error);$('#profile-message').scrollIntoView({block:'nearest'});}
      finally {button.disabled=false;}
    });
  }
}
function fmtDate(d) {
  return new Date(d).toLocaleDateString("es", {
    day: "numeric",
    month: "short",
  });
}
function duration(ms) {
  return ms < 60000
    ? `${Math.round(ms / 1000)} s`
    : `${Math.round(ms / 60000)} min`;
}
function profileCode() {
  return state.profile.slice(0, 8).toUpperCase();
}
function levelName(level) {
  return [
    textoUI.primerosPasos,
    textoUI.unPocoMasLejos,
    "Nuevos caminos",
    textoUI.granExploracion,
  ][level - 1];
}
function statsHTML(s) {
  return `<div class="stats"><div class="stat"><strong>${s.sessions}</strong><span>${rotulosUI.aventurasCompletas}</span></div><div class="stat"><strong>${s.items}</strong><span>${rotulosUI.ejerciciosPracticados}</span></div><div class="stat"><strong>${s.accuracy === null ? "—" : s.accuracy + "%"}</strong><span>${rotulosUI.aciertosAlPrimerIntento}</span></div><div class="stat"><strong>${s.hints}</strong><span>${rotulosUI.ejerciciosConPista}</span></div></div>`;
}
function reasoningHTML(sessions) {
 const rows=Object.entries(reasoningDimensions(sessions));if(!rows.length)return "";
 return `<section class="panel dimensions"><h3>${rotulosUI.problemasParaPensar}</h3>${rows.map(([label,d])=>{const pct=Math.round(100*d.independent/d.total);return `<div class="dimension"><div class="dimension-title"><strong>${esc(label)}</strong><span>${interpolarInterfaz(rotulosUI.sinAyuda2, `${d.independent}`, `${d.total}`, `${pct}`)}</span></div><div class="dimension-bar ${pct<50?"amber":pct<80?"sage":"teal"}" role="meter" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div></div>`;}).join("")}${(()=>{const errors=reasoningErrors(sessions).slice(0,3);return errors.length?`<h4>${rotulosUI.erroresMasFrecuentesAlPrimerIntento}</h4><ul class="reasoning-errors">${errors.map(e=>`<li>${esc(e.name)} · ${e.count}</li>`).join('')}</ul>`:'';})()}<p>${rotulosUI.estosResultadosDescribenLasTareasPracticadasNoMiden}</p></section>`;
}
function fluencyHTML(sessions) { return renderFluency(sessions); }
function dimensionsHTML(sessions) {
  const d = dimensions(sessions);
  const rows = [
    [
      textoUI.precisionInicial,
      d.first,
      d.n,
      textoUI.primeraRespuestaCorrectaPuedeIncluirUnaPista,
      "performance",
    ],
    [
      textoUI.resolucionSinAyuda,
      d.independent,
      d.n,
      "Acierto al primer intento sin abrir la pista.",
      "performance",
    ],
    [
      "Uso de pistas",
      d.hints,
      d.n,
      "Apoyos consultados. Usarlos no es un fallo.",
      "support",
    ],
    [
      textoUI.correccionAlSegundoIntento,
      d.recovered,
      d.errors,
      textoUI.entreEjerciciosConErrorInicialPuedeIncluirLaSolucion,
      "recovery",
    ],
  ];
  return `<section class="panel dimensions"><span class="eyebrow">${rotulosUI.variasMiradasNingunaEtiqueta}</span><h3>${rotulosUI.mapaDeLaPractica}</h3><p class="micro">${rotulosUI.descripcionDeLoRealizadoSinPuntuacionGlobalNi}</p>${rows
    .map(([name, num, den, desc, type]) => {
      const pct = den ? Math.round((100 * num) / den) : 0;
      const color =
        type === "performance"
          ? pct < 50
            ? "amber"
            : pct < 80
              ? "sage"
              : "teal"
          : type === "support"
            ? "blue"
            : "purple";
      const band =
        type === "performance" && den
          ? pct < 50
            ? "0–49%"
            : pct < 80
              ? "50–79%"
              : "80–100%"
          : "Descriptivo";
      return `<div class="dimension"><div class="dimension-title"><strong>${name}</strong><span>${den ? `${num}/${den} · ${pct}%` : rotulosUI.sinObservaciones}</span></div><div class="dimension-bar ${color}" ${den ? `role="meter" aria-label="${name}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"` : ""}><span style="width:${pct}%"></span></div><p>${desc} <span class="range-label">${den ? band : ""}</span></p></div>`;
    })
    .join(
      "",
    )}<p class="micro">${rotulosUI.bandasDeColorDescriptivasSinValidacionComoUmbrales}</p></section>`;
}
// ---- Grupos abiertos: crear (docente) y elegir nombre (estudiante) ----
let groupRoster = null; // {key, status: 'loading'|'ready'|'error', data, message}
function pendingGroup() { try { return JSON.parse(localStorage.getItem('sendero.group') || 'null'); } catch { return null; } }
async function loadRoster(group) {
  const key = group.endpoint + '/' + group.joinId;
  groupRoster = {key, status: 'loading'};
  try {
    const r = await fetch(new URL('/groups/' + group.joinId, group.endpoint), {redirect: 'error', signal: AbortSignal.timeout(15000)});
    if (r.status === 404) throw Error(textoUI.esteEnlaceDeGrupoYaNoExistePide);
    if (!r.ok) throw Error(textoUI.elServidorDelGrupoNoRespondio);
    const data = await r.json();
    if (data.schema !== ROSTER_SCHEMA || !Array.isArray(data.seats)) throw Error(textoUI.respuestaDelGrupoNoValida);
    groupRoster = {key, status: 'ready', data};
  } catch (error) {
    groupRoster = {key, status: 'error', message: error.name === 'TimeoutError' || error instanceof TypeError ? textoUI.noHaySenalParaAbrirTuGrupoPuedesJugar : error.message};
  }
  if (location.hash === '#grupo') render(false);
}
function groupJoinHTML() {
  const group = pendingGroup();
  if (!group) return home();
  if (state.classroom?.enabled && groupRoster?.data?.classId === state.classroom.classId) { localStorage.removeItem('sendero.group'); return home(); }
  if (!groupRoster || groupRoster.key !== group.endpoint + '/' + group.joinId) { loadRoster(group); }
  const r = groupRoster;
  if (!r || r.status === 'loading') return `<section class="who"><h1>${rotulosUI.abriendoTuGrupo}</h1></section>`;
  if (r.status === 'error') return `<section class="who"><h1>${rotulosUI.noSePudoAbrirTuGrupo}</h1><p>${esc(r.message)}</p><div class="who-actions"><button class="primary" id="group-retry">${rotulosUI.intentarOtraVez}</button><a class="secondary" href="#explorar">${rotulosUI.jugarSinGrupo}</a></div></section>`;
  const seats = r.data.seats;
  // Sólo números: los nombres de la lista no viajan al servidor ni aparecen en el enlace.
  return `<section class="who"><span class="eyebrow">${esc(r.data.name)}</span><h1>${rotulosUI.cualEsTuNumeroDeLista}</h1><p>${rotulosUI.tocaTuNumero}</p><div class="who-grid who-numbers">${seats.map(x => `<button type="button" class="who-name" data-seat="${esc(x.id)}" ${x.taken ? 'disabled' : ''} aria-label="Número ${esc(x.list ?? x.name)}${x.taken ? rotulosUI.yaEntro : ''}"><span>${esc(x.list ?? x.name)}</span>${x.taken ? `<em>${rotulosUI.yaEntroEnFrase}</em>` : ''}</button>`).join('')}</div><p role="status" id="who-status"></p><a class="who-skip" href="#explorar">${rotulosUI.jugarSinGrupo}</a></section>
  <div class="who-confirm" id="who-confirm" hidden><div><p>${rotulosUI.tuNumeroEsEl}</p><h2 id="who-confirm-name"></h2><div class="who-actions"><button class="primary" id="who-yes">${rotulosUI.siEsElMio}</button><button class="secondary" id="who-no">${rotulosUI.no}</button></div></div></div>`;
}
function bindGroupJoin() {
  $('#group-retry')?.addEventListener('click', () => { groupRoster = null; render(false); });
  let chosen = null;
  main.querySelectorAll('[data-seat]').forEach(b => b.addEventListener('click', () => {
    chosen = groupRoster.data.seats.find(x => x.id === b.dataset.seat);
    $('#who-confirm-name').textContent = (chosen.list ?? chosen.name) + '?';
    $('#who-confirm').hidden = false; $('#who-yes').focus();
  }));
  $('#who-no')?.addEventListener('click', () => { $('#who-confirm').hidden = true; chosen = null; });
  $('#who-yes')?.addEventListener('click', async (e) => {
    const button = e.currentTarget, group = pendingGroup(), roster = groupRoster.data;
    button.disabled = true;
    try {
      // Cada estudiante usa su propio perfil abierto; no se mezcla con el de la docente ni con otro grupo.
      if (!activeProfile || activeProfile.role === 'teacher' || activeProfile.password || (state.classroom?.enabled && state.classroom.classId !== roster.classId)) {
        const fresh0 = fresh(), p = createOpenProfile(localStorage, seatAlias(chosen), 'student', fresh0);
        enterProfile(p, fresh0, false);
      }
      const r = await fetch(new URL('/groups/' + group.joinId + '/claim', group.endpoint), {redirect: 'error', method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({seat: chosen.id, profile: state.profile}), signal: AbortSignal.timeout(15000)});
      if (r.status === 409) { groupRoster = null; render(false); $('#who-status') && ($('#who-status').textContent = textoUI.eseNumeroYaLoEligioAlguienSiEs); return; }
      if (!r.ok) throw Error(textoUI.noSePudoEntrarIntentaOtraVez);
      const inv = await r.json();
      const link = readInvitation({schema: inv.schema, role: inv.role, classId: inv.classId, token: inv.token, endpoint: inv.endpoint || group.endpoint}, 'student');
      classroomQueue.clear();state.cloudRevision = 0; state.classroom = link; save();
      activeProfile = renameOpenProfile(localStorage, activeProfile.id, seatAlias(chosen)) || activeProfile;
      localStorage.removeItem('sendero.group'); groupRoster = null;
      announce(textoUI.listoEresElNumero + (chosen.list ?? '') + '.');
      location.hash = '#explorar'; syncClassroom();
    } catch (error) { button.disabled = false; $('#who-status').textContent = spanishError(error) || textoUI.noSePudoEntrar; $('#who-confirm').hidden = true; }
  });
}
const seatAlias = (seat) => Number.isInteger(seat?.list) ? seatLabel(seat.list) : String(seat?.name || textoUI.estudiante).slice(0, 24);
async function createGroup(name, studentsText, endpoint) {
  // Los nombres se quedan en este dispositivo (llave número → nombre); al servidor sólo viajan los números.
  const text = String(studentsText ?? '').trim(), count = /^\d{1,2}$/.test(text) ? Number(text) : null;
  const local = count === null ? parseNames(text) : [];
  const group = validGroupRequest({name, students: count === null ? local.map(({list}) => ({list})) : {count}});
  const origin = new URL(endpoint).origin;
  if (activeProfile?.role !== 'teacher' || activeProfile.password) {
    const existing = profileList(localStorage).find(p => p.role === 'teacher' && !p.password && !JSON.parse(localStorage.getItem(profileKey(p.id)) || '{}').classroom?.enabled);
    if (existing) { const r = await loginProfile(localStorage, existing.id, ''); enterProfile(r.profile, r.state, false); }
    else { const s0 = fresh(), p = createOpenProfile(localStorage, 'Docente', 'teacher', s0); enterProfile(p, s0, false); }
  }
  const r = await fetch(origin + '/groups', {redirect: 'error', method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(group), signal: AbortSignal.timeout(20000)}).catch(() => { throw Error(textoUI.noHayConexionCreaElGrupoCuandoHaya); });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(data.message || (r.status === 429 ? textoUI.hoySeCrearonMuchosGruposIntentaManana : textoUI.noSePudoCrearElGrupo));
  const link = readInvitation({...data.teacher, endpoint: data.teacher.endpoint || origin}, 'teacher');
  classroomQueue.clear();state.cloudRevision = 0; state.classroom = {...link, group: {joinId: data.joinId, name: data.name}};
  state.groupNames = Object.fromEntries(local.map((s) => [s.list, s.name])); save();
  await syncClassroom();
  location.hash = '#aula'; render(false);
}

function needsCardChoice() {
  return !cardSelected && activeProfile?.role==='student' && localCards(localStorage).length>1;
}
function joinPanel() {
  if (activeProfile?.role !== 'student') return '';
  const linked=state.classroom?.enabled;
  const cardMessage=linked && state.classroom.cardAccess ? `<p class="micro" role="status">${state.classroom.cardAccess.current?rotulosUI.elAulaRecibeLasPartidasIniciadasDuranteLos:rotulosUI.tuTarjetaPasoAOtroDispositivoAquiPuedes}</p>` : '';
  const sharing=linked ? `${cardMessage}<details class="join-details"><summary>${rotulosUI.queCompartoConMiDocente}</summary><form id="optional-sharing"><label><input type="checkbox" name="projects" ${state.classroom.includeProjects?'checked':''}> ${rotulosUI.compartirConMiDocenteLoQueHiceEn}</label><label><input type="checkbox" name="multiplayer" ${state.classroom.includeMultiplayer?'checked':''}> ${rotulosUI.compartirLasPartidasQueJugueEnJuntos}</label><button class="secondary">${rotulosUI.guardar}</button><span role="status" id="sharing-status"></span></form></details>` : '';
  let pending = null;
  try { pending = JSON.parse(sessionStorage.getItem('sendero.join') || 'null'); } catch {}
  const endpoint = linked ? state.classroom.endpoint : pending?.endpoint || PORTABLE_ENDPOINT;
  return `${sharing}<details class="join-details"${pending ? ' open' : ''}><summary>${linked ? rotulosUI.canjearMiTarjetaDeRegresoOCorregirMi : rotulosUI.tienesUnaTarjetaConCodigo}</summary><section class="join-panel${pending ? ' join-ready' : ''}" aria-labelledby="join-title"><div><h2 id="join-title">${rotulosUI.unirmeAMiGrupo}</h2><p>${interpolarInterfaz(rotulosUI.escribeElCodigoDeLaTarjetaQueTeDio, `${pending ? ' o confirma el que escaneaste' : ''}`)}</p></div><form id="join-form" class="join-form"><label>${rotulosUI.codigo}<input name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="9" placeholder="${rotulosUI.abcdEfgh}" value="${esc(pending?.code ? pending.code.slice(0,4)+'-'+pending.code.slice(4) : '')}" required></label><details${pending && new URL(endpoint).origin !== new URL(PORTABLE_ENDPOINT).origin ? ' open' : ''}><summary>${rotulosUI.servidorDelAula}</summary><label>${rotulosUI.direccion}<input name="endpoint" inputmode="url" value="${esc(endpoint)}" ${linked?'readonly':''}></label></details><label><input name="projects" type="checkbox" ${linked && state.classroom.includeProjects?'checked':''}> ${rotulosUI.compartirConMiDocenteLoQueHiceEn}</label><label><input name="multiplayer" type="checkbox" ${linked && state.classroom.includeMultiplayer?'checked':''}> ${rotulosUI.compartirLasPartidasQueJugueEnJuntos}</label><button class="primary">${rotulosUI.unirme}</button></form><p class="micro">${rotulosUI.alUnirteTusPartidasRondasDeRioRapido}</p><p role="status" id="join-status"></p></section></details>`;
}
function bindJoin() {
  main.querySelector('#optional-sharing')?.addEventListener('submit',event=>{
    event.preventDefault();const f=event.currentTarget.elements;
    state.classroom.includeProjects=f.projects.checked;state.classroom.includeMultiplayer=f.multiplayer.checked;save();
    main.querySelector('#sharing-status').textContent='Opciones guardadas.';syncClassroom();
  });
  for (const button of main.querySelectorAll('[data-choose-card]')) button.addEventListener('click',()=>{
    const chosen=localCards(localStorage).find(x=>x.profile.id===decodeURIComponent(button.dataset.chooseCard));
    if(!chosen)return;
    const p=chosen.profile;
    if(p.password && activeProfile?.id!==p.id){
      location.hash='#perfiles';render(false);
      const login=main.querySelector('#login-profile');if(login){login.elements.profile.value=p.id;login.elements.password.focus();}
      return;
    }
    cardSelected=true;
    if(activeProfile?.id===p.id){location.hash='#explorar';render(false);return;}
    enterProfile(p,JSON.parse(localStorage.getItem(profileKey(p.id))));
  });
  main.querySelector('#continue-local-guest')?.addEventListener('click',()=>{
    cardSelected=true;location.hash='#explorar';render(false);
  });
  main.querySelector('#other-personal-card')?.addEventListener('click',()=>{
    try {
      const s=fresh(),p=createOpenProfile(localStorage,'Jugador '+(profileList(localStorage).length+1),'student',s);
      cardSelected=true;enterProfile(p,s);
      const details=main.querySelector('.join-details');if(details){details.open=true;details.querySelector('[name=code]')?.focus();}
    }catch(error){const status=main.querySelector('#personal-card-status');if(status)status.textContent=spanishError(error);}
  });
  $('#join-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget, status = $('#join-status'), button = form.querySelector('button');
    const code = normalizeJoinCode(form.elements.code.value);
    if (!code) { status.textContent = textoUI.revisaElCodigoSon8LetrasYNumeros; return; }
    button.disabled = true; status.textContent = textoUI.uniendote;
    const profileId = state.profile;
    try {
      const invitation = await redeemJoinCode(form.elements.endpoint.value.trim(), code, fetch, profileId, state.classroom?.enabled ? state.classroom.classId : null);
      if (state.profile !== profileId) return;
      const link=readCardInvitation(state.classroom,state.personalCard,invitation);
      link.includeProjects=form.elements.projects.checked;link.includeMultiplayer=form.elements.multiplayer.checked;
      if(Number.isInteger(invitation.drawing) && invitation.person){
        state.personalCard={drawing:invitation.drawing,person:invitation.person,list:invitation.list};
        localStorage.setItem('sendero.card.'+state.profile,JSON.stringify(state.personalCard));
        cardSelected=true;
      }
      classroomQueue.clear();state.cloudRevision = 0; state.classroom = link; save();
      try { sessionStorage.removeItem('sendero.join'); } catch {}
      announce(textoUI.teUnisteATuGrupo);
      render(false); syncClassroom();
    } catch (error) { status.textContent = spanishError(error); button.disabled = false; }
  });
}
function practiceLevelHTML() {
  const trails = Object.entries(TRAILS).map(([id,t]) => `<option value="${id}">${t.name}</option>`).join('');
  const levels = [1,2,3,4].map(n => `<option value="${n}">Nivel ${n}</option>`).join('');
  return `<details class="panel" id="practice-choice"><summary>${rotulosUI.practicarUnNivelConcreto}</summary><p>${rotulosUI.eligeOchoRetosDelMismoNivelTuCamino}</p><label>${rotulosUI.camino} <select id="practice-trail">${trails}</select></label> <label>${rotulosUI.nivelDePractica} <select id="practice-level">${levels}</select></label> <button type="button" class="secondary" id="practice-level-start">${rotulosUI.empezarPractica}</button></details>`;
}
function home() {
  const cards=activeProfile?.role==='student'?chooserHTML(localStorage,activeProfile,needsCardChoice()):'';
  if(needsCardChoice()){
    const guest=activeProfile&&!state.personalCard;
    return cards+(guest?`<button type="button" class="primary" id="continue-local-guest">Continuar como ${esc(activeProfile.name)}</button>`:'');
  }
  const total = state.sessions.length;
  const joining = !!sessionStorage.getItem("sendero.join");
  return `${joining ? joinPanel() : ""}<section class="hero fade-in home-hero"><div class="hero-copy"><span class="eyebrow">${rotulosUI.senderoMatematico}</span><h1>${rotulosUI.queQuieresJugar}</h1><p>${rotulosUI.practicaCalculoYResuelveSituacionesConLumaCompite}</p><button class="primary" id="quick-start">${state.current ? rotulosUI.continuarMiAventura : "Comenzar aventura"} <span aria-hidden="true">↗</span></button><span class="micro">${rotulosUI.texto8RetosPorAventuraSinAnunciosTambienSin}</span></div><div class="hero-art"><img src="./assets/luma-forest-c8.webp" width="1056" height="704" fetchpriority="high" decoding="async" alt="${rotulosUI.lumaUnaZorraConBufandaDoradaDescubreUn}"><div class="art-label"><strong>${rotulosUI.tuProximaAventuraEstaAqui}</strong>${total ? `${total} ${total === 1 ? "sendero recorrido" : "senderos recorridos"}` : rotulosUI.todoComienzaConUnPequenoPaso}</div></div></section><section aria-labelledby="trails-title" class="home-paths"><div class="section-header"><h2 id="trails-title">${rotulosUI.eligeTuCamino}</h2><span class="micro">${rotulosUI.laDificultadCreceContigo}</span></div><div class="trail-grid">${Object.entries(
    TRAILS,
  )
    .map(
      ([id, t]) =>
        `<button class="trail" data-trail="${id}"><div class="trail-pic ${t.color}" aria-hidden="true">${artIcon(id)}<span class="trail-symbol">${t.symbol}</span></div><div class="trail-body"><div class="trail-top"><small>${t.short.toUpperCase()}</small><span aria-hidden="true">↗</span></div><h3>${t.name}</h3><p>${t.description}</p><div class="trail-footer"><span>${levelName(state.adaptive[id]?.level || 1)}</span><span>${rotulosUI.texto8Pasos}</span></div></div></button>`,
    )
    .join(
      "",
    )}</div>${practiceLevelHTML()}</section><section class="mode-picker" aria-label="${rotulosUI.formaDeJugar}"><div><span class="eyebrow">${rotulosUI.eligeTuExperiencia}</span><h2>${rotulosUI.carreraOExploracion}</h2></div><div class="mode-options"><button data-mode="race" class="mode-card ${(state.playMode||'race')==='race'?'selected':''}" aria-pressed="${(state.playMode||'race')==='race'}"><strong>${rotulosUI.carreraDelRio}</strong><span>${rotulosUI.tresRivalesVirtualesPuntosTuPropioReto}</span></button><button data-mode="calm" class="mode-card ${state.playMode==='calm'?'selected':''}" aria-pressed="${state.playMode==='calm'}"><strong>${rotulosUI.aMiRitmo}</strong><span>${rotulosUI.exploraSinCompetirTodasLasAyudas}</span></button></div><p class="micro">${rotulosUI.eligeComoJugarAntesDeEmpezarUnCamino}</p></section>${retoEntryHTML(state)}<section class="together-invitation panel"><div><span class="eyebrow">${rotulosUI.comparteElRecorrido}</span><h2>${rotulosUI.jugarConOtrasPersonas}</h2><p>${rotulosUI.deDosACuatroEnEstaPantallaO}</p></div><a class="primary" href="./juntos.html">Jugar juntos ↗</a></section><section class="rio-entry" aria-labelledby="rio-entry-title"><div class="rio-entry-art" aria-hidden="true"><span class="rio-entry-buoy b1">12</span><span class="rio-entry-buoy b2">7</span><span class="rio-entry-buoy b3">9</span></div><div class="rio-entry-copy"><h2 id="rio-entry-title">${rotulosUI.rioRapido}</h2><p>${rotulosUI.tocaLaBoyaConLaRespuestaCadaAcierto}</p></div><a class="rio-entry-go" href="#rapido">${rotulosUI.alAgua}</a></section><section class="art-workshop-link">${artIcon("razonar")}<div><h2>${rotulosUI.piensaConLasManos}</h2><p>${rotulosUI.construyeComparaYExplicaEnOchoTalleresDel}</p><a class="secondary" href="#taller">${rotulosUI.explorarLosTalleres}</a></div></section>${cards ? `<details class="player-switch"><summary>${rotulosUI.cambiarDeJugador}</summary>${cards}</details>` : ''}${joining ? "" : joinPanel()}${activeProfile?.role !== 'teacher' && !state.classroom?.enabled ? `<p class="teacher-entry"><a href="#aula">${rotulosUI.eresDocenteCreaTuGrupo}</a></p>` : ''}<div class="notice"><span class="notice-icon" aria-hidden="true">⌁</span><p><strong>${rotulosUI.tuAventuraTambienVaSinInternet}</strong>${rotulosUI.preparaElJuegoUnaVezYLlevaTus}</p></div><div class="download-strip"><p><strong>${rotulosUI.llevaSenderoContigo}</strong> ${rotulosUI.descargaElJuegoCompletoParaUsarloSinInternet}</p><div class="button-row"><a class="soft-button" href="https://raw.githubusercontent.com/Krakaur/sendero-matematico/main/descargas/Sendero-0.33.4-Android.apk" target="_blank" rel="noopener">${rotulosUI.descargarSendero0334ParaAndroid}</a><a class="soft-button" href="https://github.com/Krakaur/sendero-matematico/releases/download/v0.4.0/Sendero-Nativo-0.4.0.apk" target="_blank" rel="noopener">${rotulosUI.descargarSenderoNativo040ParaAndroid}</a><a class="soft-button" href="https://github.com/Krakaur/sendero-matematico/releases/download/v0.4.0/Sendero-0.4.0-Windows-x64.exe" target="_blank" rel="noopener">Windows ↓</a></div></div><p class="footer-note">Explorador ${profileCode()} · Progreso guardado en este dispositivo</p>`;
}
const reportFilters={days:'all',trail:'all'};
function progress() {
  const cutoff=reportFilters.days==='all'?0:Date.now()-Number(reportFilters.days)*86400000;
  const visibleWorkshops=state.sessions.filter(s=>s.taskProtocol===5&&Date.parse(s.completedAt)>=cutoff&&(reportFilters.trail==='all'||reportFilters.trail==='razonar'));
  const visibleSessions=state.sessions.filter(s=>s.taskProtocol!==5&&Date.parse(s.completedAt)>=cutoff&&(reportFilters.trail==='all'||s.trail===reportFilters.trail));
  const stats = summarize(visibleSessions);
  return `<header class="page-head fade-in"><span class="eyebrow">${rotulosUI.cadaIntentoEsUnPaso}</span><h1>${esc(activeProfile?.name || "Mi perfil")}<br>${rotulosUI.tuProgreso}</h1><p>${rotulosUI.aquiQuedanTusDescubrimientosLosPuntosDelJuego}</p></header><form id="result-filters" class="result-filters"><label>${rotulosUI.periodo}<select name="days"><option value="all" ${reportFilters.days==='all'?'selected':''}>${rotulosUI.todoElHistorial}</option><option value="7" ${reportFilters.days==='7'?'selected':''}>${rotulosUI.ultimos7Dias}</option><option value="30" ${reportFilters.days==='30'?'selected':''}>${rotulosUI.ultimos30Dias}</option></select></label><label>${rotulosUI.contenido}<select name="trail"><option value="all">${rotulosUI.todos}</option>${Object.entries(TRAILS).map(([id,t])=>`<option value="${id}" ${reportFilters.trail===id?'selected':''}>${t.short}</option>`).join('')}</select></label></form>${workshopProgressHTML((state.workshopHistory||[]).filter(s=>Date.parse(s.completedAt)>=cutoff&&(reportFilters.trail==='all'||reportFilters.trail==='razonar')))}${missionProgressHTML((state.missionHistory||[]).filter(s=>Date.parse(s.completedAt)>=cutoff&&(reportFilters.trail==='all'||reportFilters.trail==='razonar')))}<p class="micro">${interpolarInterfaz(rotulosUI.elResumenDeAventurasCorrespondeACalculoYBanco, `${visibleWorkshops.length}`)}</p>${statsHTML(stats)}${dimensionsHTML(visibleSessions)}${fluencyHTML(visibleSessions)}${reasoningHTML(visibleSessions)}${
    !visibleSessions.length
      ? `<section class="panel empty"><div class="empty-art" aria-hidden="true">❋</div><h2>${rotulosUI.aventurasDeCalculoYSituaciones}</h2><p>${rotulosUI.aquiApareceranLosResultadosDeEstasAventurasCuando}</p><a class="primary" href="#explorar">${rotulosUI.elegirUnCamino}</a></section>`
      : `<section class="panel"><h3>${rotulosUI.tusCaminos}</h3>${Object.entries(TRAILS)
          .map(([id, t]) => {
            const s = summarize(visibleSessions.filter((s) => s.trail === id));
            return `<div class="session-row"><div><strong>${t.name}</strong><p>${interpolarInterfaz(rotulosUI.ejerciciosConAyuda, `${s.items}`, `${s.hints}`)}</p></div><span class="pill">${levelName(state.adaptive[id]?.level || 1)}</span></div>`;
          })
          .join(
            "",
          )}</section><section class="panel"><h3>${rotulosUI.ultimasAventuras}</h3>${visibleSessions
          .slice(-10)
          .reverse()
          .map((s) => {
            const r = summarize([s]);
            return `<div class="session-row"><div><strong>${TRAILS[s.trail].short}</strong><p>${interpolarInterfaz(rotulosUI.deInteraccionEstimada, `${fmtDate(s.completedAt)}`, `${duration(r.activeMs)}`)}</p></div><span>${r.first}/8 al primer intento</span></div>`;
          })
          .join("")}</section>`
  }<div class="notice"><p><strong>${rotulosUI.tuProgresoTePertenece}</strong>${rotulosUI.exportaUnaCopiaParaTuDocenteOPara}</p></div><div class="button-row"><button class="primary" id="export-report" ${state.sessions.length ? "" : "disabled"}>${rotulosUI.guardarInformeCompleto}</button><a class="secondary" href="#docentes">${rotulosUI.verInformeDetallado}</a></div>`;
}
function levelTable(sessions) {
  let html = "";
  for (const [id, t] of Object.entries(TRAILS)) {
    for (let level = 1; level <= 4; level++) {
      const qs = sessions
        .filter((s) => s.trail === id)
        .flatMap((s) => s.questions)
        .filter((q) => q.level === level);
      if (!qs.length) continue;
      const first = qs.filter((q) => q.attempts[0] === q.answer).length;
      const noHelp = qs.filter(
        (q) => q.attempts[0] === q.answer && !q.hint,
      ).length;
      html += `<tr><td>${t.short}</td><td>${level}</td><td>${qs.length}</td><td>${first} (${Math.round((100 * first) / qs.length)}%)</td><td>${noHelp}</td><td>${qs.filter((q) => q.hint).length}</td></tr>`;
    }
  }
  return html
    ? `<div class="table-wrap"><table><caption class="sr-only">${rotulosUI.resultadosSeparadosPorContenidoYDificultad}</caption><thead><tr><th>${rotulosUI.contenido}</th><th>${rotulosUI.nivel}</th><th>${rotulosUI.ejercicios}</th><th>${rotulosUI.primerIntento}</th><th>${rotulosUI.sinAyuda}</th><th>${rotulosUI.conAyuda}</th></tr></thead><tbody>${html}</tbody></table></div>`
    : `<p>${rotulosUI.aunNoHayAventurasCompletasElInformeAparecera}</p>`;
}
function bindCloudReportLinks() {
  function focusReport() {
    if (!$('#cloud-participation-report')) main.querySelector('[data-aula-tab="resultados"]')?.click();
    const report = $('#cloud-participation-report');
    report?.focus({preventScroll:true});
    report?.scrollIntoView({block:'start'});
  }
  main.querySelectorAll('[data-cloud-report-link]').forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    focusReport();
  }));
  main.querySelectorAll('[data-cloud-report-page]').forEach(button => button.addEventListener('click', () => {
    cloudReportPage = Number(button.dataset.cloudReportPage);
    render(false);
    focusReport();
  }));
}

const teacherSections = {
  grupo() {
    const legacy = classroomRosterHTML(state);
    return state.classroom?.role === 'teacher' && legacy ? `<details class="aula-card"><summary>${panelText.fileInvitations}</summary>${legacy}</details>` : '';
  },
  tareas() {
    const legacyTasks = state.classroom?.tasks?.some(task => !isAssignedTask(task));
    return (legacyTasks ? `<details class="aula-card"><summary>${panelText.taskRoutes}</summary>${taskListHTML(state, true)}</details>` : '')
      + `<section class="aula-card"><h2>${panelText.room}</h2><a class="secondary" href="./juntos.html">${panelText.joinRoom}</a></section>`;
  },
  intake() {
    return `<section class="aula-card"><h2>${panelText.received}</h2><p>${panelText.fileHelp}</p><label for="teacher-files">${panelText.fileLabel}</label><input id="teacher-files" type="file" multiple accept=".json,application/json"><p role="status" id="teacher-files-status"></p></section>`;
  },
  resultados() {
    const group = canonicalTeacherGroups();
    const sessions = group.flatMap(g => g.sessions);
    const insights = teachingInsights(state);
    const projects = (state.teacherProjects || []).map(r =>
      '<h3>' + esc(r.profile) + '</h3>' + workshopProgressHTML(r.projects)).join('');
    return `<details class="aula-card"><summary>${panelText.evidence}</summary>
      ${sessions.length ? `<div class="table-wrap"><table><thead><tr>${panelText.reportHeaders.map(h => '<th>' + h + '</th>').join('')}</tr></thead><tbody>${teacherRows()}</tbody></table></div>${importedProfiles()}<button type="button" class="secondary" id="received-csv">${panelText.exportReceived}</button>` : `<p>${panelText.noReports}</p>`}
      ${projects}${missionTeacherHTML(state.teacherMissions || [])}</details>
      ${teachingInsightsHTML(insights)}
      <button type="button" class="secondary" id="teaching-evidence-csv">${panelText.taskCsv}</button>
      <details class="aula-card"><summary>${panelText.taskEvidence}</summary>${assignmentReportHTML(state,true)}</details>
      ${storedCloudReportsHTML(true)}`;
  },
  ajustes() {
    return classroomHTML(false) + `<section class="aula-card"><h2>${panelText.data}</h2><div class="button-row"><a class="secondary" href="#perfiles">${panelText.backup}</a><a class="secondary" href="./terminos.html">${panelText.protect}</a><button type="button" class="soft-button danger" id="reset-data">${panelText.remove}</button></div></section>
      <details class="aula-card"><summary>${panelText.technical}</summary>${cloudBoundaryNotice(true)}${reconciliationPanel(state,true,reconciliationFor(true))}</details>`;
  },
};

function receivedSessionsCSV() {
  const rows = [panelText.csvHeaders];
  for (const group of canonicalTeacherGroups()) {
    for (const s of group.sessions) {
      const e = normalizeEnrollment(s.enrollment);
      const measured = s.questions.filter(q => Number.isFinite(q.activeMs) && q.activeMs >= 0);
      rows.push([e.school, e.grade, e.group, e.listNumber, rosterNameForRecord(state, s), s.profile, s.id,
        TRAILS[s.trail]?.short || s.trail, s.practiceLevel ?? '', new Date(s.completedAt).toLocaleString('es-MX'),
        s.questions.length, s.questions.filter(q => q.attempts[0] === q.answer).length,
        measured.length === s.questions.length && measured.length ? Math.round(measured.reduce((sum,q) => sum + q.activeMs, 0) / 1000) : '']);
    }
  }
  return '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n');
}

function bindTeacherSections() {
  $('#received-csv')?.addEventListener('click', () => download('sendero-partidas-recibidas.csv', receivedSessionsCSV(), 'text/csv;charset=utf-8'));
  $('#teaching-evidence-csv')?.addEventListener('click', () => download('sendero-evidencia-docente.csv',teachingEvidenceCSV(teachingInsights(state)), 'text/csv;charset=utf-8'));
  if (main.querySelector('[data-panel-view="ajustes"]')) bindReconciliation(main, state, true, download, reconciliationFor(true));
  bindCloudReportLinks();
  $('#teacher-files')?.addEventListener('change', async event => {
    const input = event.currentTarget, files = [...input.files];
    if (!files.length) return;
    const owner = activeProfile.id;
    const {token, endpoint, classId} = state.classroom || {};
    const isCurrent = () => input.isConnected && activeProfile?.id === owner
      && state.classroom?.token === token && state.classroom?.endpoint === endpoint && state.classroom?.classId === classId;
    input.disabled = true;
    try {
      if (files.length > 20 || files.reduce((n, file) => n + file.size, 0) > 20 * 1024 * 1024) throw Error(panelText.batchLimit);
      const prepared = [];
      for (const file of files) {
        if (file.size > 10 * 1024 * 1024) throw Error(file.name + ' · ' + panelText.sizeError);
        let report;
        try { report = JSON.parse(await file.text()); } catch { throw Error(file.name + ' · ' + panelText.readError); }
        prepared.push({name: file.name, report});
      }
      if (!isCurrent()) return;
      Object.assign(state, mergeTeacherFiles(state, prepared, new Date().toISOString()));
      save();
      render(false);
      const status = $('#teacher-files-status');
      if (status) status.textContent = storageOK && !localConflict ? panelText.receivedCount(files.length) : panelText.pending;
    } catch (error) {
      const status = $('#teacher-files-status');
      if (isCurrent() && status) status.textContent = spanishError(error);
    } finally {
      input.value = '';
      input.disabled = false;
    }
  });
}

function teacher() {
  return `<header class="page-head fade-in"><span class="eyebrow">${rotulosUI.observarParaAcompanar}</span><h1>${rotulosUI.unaMirada}<br>${rotulosUI.aCadaPaso}</h1><p>${rotulosUI.informesLocalesParaOrientarLaPracticaPerfilesLocales}</p></header><section class="panel"><h3>${interpolarInterfaz(rotulosUI.practicaDelPerfilActivo, `${profileCode()}`)}</h3><p>${interpolarInterfaz(rotulosUI.perfilActivoCadaEstudianteTieneSuPropioAccesoLocal, `${esc(activeProfile?.name || "")}`)}</p>${statsHTML(summarize(state.sessions))}${levelTable(state.sessions)}<div class="button-row"><button id="export-report" class="primary" ${state.sessions.length ? "" : "disabled"}>Exportar informe JSON ↓</button><button id="export-csv" title="${rotulosUI.soloPreguntasLosTalleresAsignadosSeConservanEn}" class="secondary" ${state.sessions.length ? "" : "disabled"}>Detalle CSV ↓</button></div><p class="micro">${state.exportedAt ? interpolarInterfaz(rotulosUI.ultimaExportacionExportarNoConfirmaRecepcionPorElDocente, `${fmtDate(state.exportedAt)}`) : rotulosUI.sinExportacionesRegistradas} Solo se exportan aventuras completas.</p></section>${dimensionsHTML(state.sessions)}${fluencyHTML(state.sessions)}${reasoningHTML(state.sessions)}<section class="panel"><h3>${rotulosUI.intercambiarEvidenciasDeProyectos}</h3><p>${rotulosUI.estosArchivosContienenConstruccionesRevisionesYNotasOpcionales}</p><button id="export-projects" class="secondary" ${state.workshopHistory?.length?'':'disabled'}>${rotulosUI.descargarMisProyectos}</button></section><section class="panel"><h3>${rotulosUI.intercambiarEvidenciasDeMisiones}</h3><p>${rotulosUI.cadaArchivoConservaLasRespuestasLaMesaDe}</p><button id="export-missions" class="secondary" ${state.missionHistory?.length?'':'disabled'}>${rotulosUI.descargarMisMisiones}</button></section><section class="panel"><h3>${rotulosUI.comoInterpretarLosResultados}</h3><details open><summary>${rotulosUI.condicionesDePracticaNoDiagnostico}</summary><p>${rotulosUI.cadaTareaAsignadaMantieneElMismoContenidoY}</p><p>El informe indica qué apoyos se ofrecieron. Para comparar resultados, elige tareas con las mismas condiciones de apoyo. En la práctica libre hay cuatro niveles de cantidades. Tres respuestas consecutivas correctas al primer intento y sin ayuda suben un nivel; dos ejercicios consecutivos con error o ayuda lo reducen. En carrera se conserva el nivel durante ocho retos: siete u ocho aciertos iniciales sin ayuda suben un nivel para la siguiente; cuatro o menos lo reducen. Los rivales ajustan su ritmo a tiempos previos del mismo contenido y nivel. El tiempo no decide el nivel matemático. Son reglas iniciales transparentes, todavía sin validación educativa.</p></details><details><summary>${rotulosUI.queSignificanLosIndicadores}</summary><p>${rotulosUI.primerIntentoLaPrimeraRespuestaCoincideConEl}</p></details><details><summary>${rotulosUI.comparacionesYEvaluacionFormal}</summary><p>${rotulosUI.comparaPorContenidoYDificultadUnPorcentajeGlobal}</p></details><details><summary>${rotulosUI.privacidadYConservacion}</summary><p>${rotulosUI.puedesUsarUnAliasNoNecesitasNombreCompleto}</p></details></section>`;
}
let reportReconciliationCache=new Map();
let cloudReportPage=0;
function reconciliationFor(teacher) {
  if(!reportReconciliationCache.has(teacher))reportReconciliationCache.set(teacher,summarizeReconciliation(state,teacher));
  return reportReconciliationCache.get(teacher);
}
function cloudBoundaryNotice(teacher){
  const summary=reconciliationFor(teacher),count=summary.outsideLegacy.count;
  return `<p class="micro">${interpolarInterfaz(rotulosUI.elTableroHistoricoExaminaEntradasEntradasDePartidasDe, `${summary.totals.inputEntries}`, `${count}`)}<a href="#cloud-participation-report" data-cloud-report-link>${rotulosUI.consultarSuPanelIndependiente}</a>.</p>`;
}
function storedCloudReportsHTML(teacher){
  const records=(teacher?state.teacherMultiplayer||[]:state.multiplayerHistory||[]).filter(r=>r?.schema===LIVE_RECORD&&(teacher||r.profile===state.profile)).sort((a,b)=>String(b.completedAt).localeCompare(String(a.completedAt))||String(a.id).localeCompare(String(b.id)));
  const size=20,pages=Math.max(1,Math.ceil(records.length/size));cloudReportPage=Math.max(0,Math.min(cloudReportPage,pages-1));
  const page=records.slice(cloudReportPage*size,(cloudReportPage+1)*size);
  return `<section class="panel" id="cloud-participation-report" tabindex="-1"><h2>${rotulosUI.partidasDeAulaCondicionConServidor}</h2><p>${records.length} participaciones disponibles en este dispositivo. Cada registro corresponde a un perfil, no a una sala ni a una persona verificada.</p><p>${rotulosUI.estasCopiasPuedenProcederDeArchivosOSincronizaciones} <a href="./juntos.html">${rotulosUI.abrirLaSalaVinculadaParaConsultarElServidor}</a>.</p><p>${rotulosUI.estaCondicionExigeCorregirParaAvanzarYEmplea}</p>${page.length?cloudTeacherReportHTML(page.map(record=>({record})),{source:'imported'}):`<p>${rotulosUI.noHayCopiasDePartidasDeAulaDisponibles}</p>`}${pages>1?`<nav class="button-row" aria-label="${rotulosUI.paginasDeLosRegistrosDeParticipacionDelAula}"><button class="secondary" data-cloud-report-page="${cloudReportPage-1}" ${cloudReportPage===0?'disabled':''}>${rotulosUI.anteriores}</button><span>${interpolarInterfaz(rotulosUI.paginaDeHastaParticipacionesPorPagina, `${cloudReportPage+1}`, `${pages}`, `${size}`)}</span><button class="secondary" data-cloud-report-page="${cloudReportPage+1}" ${cloudReportPage===pages-1?'disabled':''}>${rotulosUI.siguientes}</button></nav>`:''}</section>`;
}
function canonicalTeacherGroups() {
  const groups=new Map();
  for(const r of reconciliationFor(true).allRecords.filter(r=>r.kind==='session'&&r.sourceRecord.taskProtocol!==5)) {
    const s = r.sourceRecord, e = normalizeEnrollment(s.enrollment);
    const enrollment = [e.school, e.grade, e.group, e.listNumber == null ? '' : 'Nº ' + e.listNumber].filter(Boolean).join(' · ');
    const name = rosterNameForRecord(state, s);
    const key = JSON.stringify([r.dimensions.student, enrollment, name]);
    if (!groups.has(key)) groups.set(key, {label: [enrollment, name].filter(Boolean).join(' · ') || r.labels.student, sessions: []});
    groups.get(key).sessions.push(r.sourceRecord);
  }
  return [...groups.values()];
}
function teacherRows() {
  return canonicalTeacherGroups().map(({label,sessions:ss})=>`<tr><td>${esc(label)}</td><td>${[...new Set(ss.map(s=>TRAILS[s.trail]?.short||'Sin clasificar'))].map(esc).join(', ')}</td><td>${ss.length}</td><td>${ss.reduce((n,s)=>n+s.questions.length,0)}</td><td>${fmtDate(ss.map(s=>s.completedAt).sort().at(-1))}</td></tr>`).join('');
}
function importedProfiles() {
  return canonicalTeacherGroups().map(({label,sessions})=>`<details><summary>${interpolarInterfaz(rotulosUI.partidasIndividualesValidasYUnicas, `${esc(label)}`, `${sessions.length}`)}</summary><p>${rotulosUI.detalleSoloDePreguntasDeEstasPartidasLos}</p>${dimensionsHTML(sessions)}${fluencyHTML(sessions)}${reasoningHTML(sessions)}${levelTable(sessions)}</details>`).join('');
}
function about() {
  return `<header class="page-head fade-in"><span class="eyebrow">${rotulosUI.matematicasQueVanContigo}</span><h1>${rotulosUI.unPequenoJuego}<br>${rotulosUI.muchosCaminos}</h1><p>${rotulosUI.senderoEsUnRecursoGratuitoDePracticaMatematica}</p></header><section class="panel"><h3>${rotulosUI.llevaloContigo}</h3><p id="offline-explanation">${bundled ? rotulosUI.estaEdicionIncluyeTodosLosRecursosDelJuego : rotulosUI.abreEstaPaginaConInternetYEsperaEl}</p><div class="button-row"><button class="primary" id="install">Instalar o preparar ↗</button><button class="secondary" id="persist">${rotulosUI.protegerAlmacenamientoLocal}</button></div><p id="install-status" class="micro" role="status"></p><p>${rotulosUI.enAndroidMenuDelNavegadorInstalarAplicacionO}</p><p><a href="https://github.com/Krakaur/sendero-matematico/releases/latest" target="_blank" rel="noopener">${rotulosUI.descargasParaAndroidYWindows}</a></p></section><section class="panel"><h3>${rotulosUI.paraFamiliasYDocentes}</h3><p>${rotulosUI.siAunEstaAprendiendoALeerUnaPersona}</p><p>${rotulosUI.elProgresoSeGuardaPrimeroEnEsteDispositivo} <a href="./terminos.html">${rotulosUI.consultaLasCondicionesElTratamientoDeDatosY}</a>.</p></section><section class="panel"><h3>${rotulosUI.hojasParaImprimir}</h3><p>${rotulosUI.practicaEnPapelDeElNidoDeLos}</p><p><a href="./hojas.html">${rotulosUI.abrirLasHojasParaImprimir}</a></p></section><section class="panel"><h3>${rotulosUI.unaInvitacionAColaborar}</h3><p><a href="./docentes.html" target="_blank" rel="noopener">${rotulosUI.guiaBreveParaFamiliasYDocentes}</a></p><p>${rotulosUI.responsableDrHansKrakaurFloranesProyectoAunSin}</p><p><a href="https://github.com/Krakaur/sendero-matematico" target="_blank" rel="noopener">${rotulosUI.codigoDocumentacionYContactoEnGithub}</a></p><p class="micro">${interpolarInterfaz(rotulosUI.versionPrototipoEducativoNoEsUnInstrumentoDiagnosticoValidado, `${VERSION}`)}</p></section><section class="panel"><h3>${rotulosUI.datosYAlojamiento}</h3><p>Las respuestas de la aventura individual permanecen en este dispositivo salvo exportación manual, activación explícita de la cuenta recuperable o vinculación con un servidor docente. La cuenta personal almacena una copia cifrada en Cloudflare D1; los informes docentes vinculados al aula tienen un tratamiento distinto. Si eliges una sala por enlace, los retos, respuestas y tiempos de esa partida se comparten con sus participantes. Para conectar los dispositivos se usan servicios externos (PeerJS y STUN). Los demás participantes no ven tu perfil escolar ni tu historial. En la sala de cuatro de un aula, Cloudflare conserva el estado compartido y los registros docentes. El docente ve el código de perfil y las respuestas; los compañeros ven alias, conexión y avance, y el lugar final si la carrera tiene clasificación. No reciben errores, pistas ni tiempos individuales. GitHub Pages aloja la versión web y puede registrar datos técnicos de acceso, como la dirección IP. No incorporamos analítica ni rastreadores.</p><details><summary>${rotulosUI.borrarLosDatosDeEsteDispositivo}</summary><p>${rotulosUI.estaAccionEliminaAventurasDificultadAdaptativaEInformes}</p><div class="button-row"><button class="soft-button danger" id="reset-data">${rotulosUI.borrarDatosLocales}</button></div></details></section>`;
}
function stopTimer(interrupted = false) {
  if (interrupted && !needsRaceStart(state.current)) interruptTiming(state.current?.questions[state.current.index]);
  if (timerStart !== null && state.current) {
    if(state.current.race)state.current.race.elapsedMs= Math.min(86400000,raceElapsed());
    const q = state.current.questions[state.current.index];
    if (performance.now() - timerStart >= 60000) interruptTiming(q);
    if (q && !q.done)
      q.activeMs += Math.min(
        60000,
        Math.max(0, performance.now() - timerStart),
      );
  }
  timerStart = null;
  clearTimeout(idleTimer);
  // Measuring a response must not restart the river between questions.
  if (interrupted || location.hash !== '#jugar') syncRaceAudio();
}
function startTimer() {
  if(resumeRequired||localConflict)return;
  if(state.current?.taskProtocol===5)return;
  if(!activeProfile) return;
  if(needsRaceStart(state.current))return;
  if (document.hidden || !state.current || location.hash !== "#jugar") return;
  const q = state.current.questions[state.current.index];
  if (q?.done) return;
  if (timerStart === null) { timerStart = performance.now(); syncRaceAudio(); }
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    stopTimer(true);
    save();
  }, 60000);
}
function game() {
  const s = state.current;
  if (!s) {
    location.hash = "#explorar";
    return "";
  }
  if(s.taskProtocol===5)return assignedWorkshopHTML(s);
  const q = s.questions[s.index],
    t = TRAILS[s.trail], count=s.assignment?s.questions.length:8;
  if(needsRaceStart(s))return raceStartHTML(s,esc,activeProfile.name,t.short,state.sound,reducedMotion());
  if (!q.bankId&&q.attempts.some((n) => n !== q.answer)) q.solutionShown = true;
  if(q.bankId){ markWording(q); return reasoningGame(s,q); }
  const answered = s.questions.slice(0, s.index + 1).filter(x => x.attempts.length);
  const initial = answered.filter(x => x.attempts[0] === x.answer).length;
  const f = fluency(answered.filter(x => x.level === q.level));
  const moved = raceMove?.id === s.id && raceMove.index === s.index;
  const from = moved ? s.index - 1 : s.index;
  raceMove = null;
  const heading = s.assignment ? interpolarInterfaz(textoUI.version, `${s.assignment.title}`, `${s.assignmentVersion}`) : s.race ? textoUI.laCopaDelRio : t.name;
  let markup=`<section class="game-shell arcade ${s.race?'regatta-game':''}"><div class="game-top"><div><strong>${esc(heading)}</strong><small>${t.short} · Nivel ${q.level}</small></div><button id="pause" class="soft-button">${rotulosUI.pausar}</button></div>
    <div class="race-hud"><div><span>${rotulosUI.recorrido}</span><strong>${s.index}<small> / ${count}</small></strong></div><div><span>${rotulosUI.aciertoInicial}</span><strong>${answered.length ? Math.round(100 * initial / answered.length) + '<small>%</small>' : '—'}</strong></div>${s.trail==='bases'?'':`<div title="${rotulosUI.aciertosALaPrimeraPorMinutoDeRespuesta}"><span>Aciertos/min · N${q.level}</span><strong>${f.n ? f.rate.toFixed(1) : '—'}</strong></div>`}</div>
    ${s.race?competitionHTML(s,esc,activeProfile.name):calmSceneHTML(s.trail,s.index,count)}
    <div class="question-card"><div class="question-meta"><span>${interpolarInterfaz(rotulosUI.reto, `${s.index + 1}`, `${count}`)}</span><span>${levelName(q.level)}</span></div>${q.kind?`<h1 class="equation bases-prompt" tabindex="-1">${basesPrompt(q)}</h1>${basesStageHTML(q)}`:`<h1 class="equation ${q.solutionShown ? 'sr-only' : ''}" tabindex="-1" aria-label="${q.a} ${OPERATIONS[s.trail]?.word||'por'} ${q.b}, ¿cuánto es?">${q.a} ${t.symbol} ${q.b} <span class="unknown">= ?</span></h1>`}${q.solutionShown ? solutionHTML(s, q) : ''}
    ${q.responseMode==='write'?writtenAnswerHTML(q):`<div class="answers">${q.options.map(n => `<button class="answer ${(q.solutionShown||q.done) && n === q.answer ? 'correct' : ''} ${q.attempts.includes(n)&&n!==q.answer ? 'wrong' : ''}" data-answer="${n}" ${q.done||q.attempts.includes(n) ? 'disabled' : ''} aria-label="Respuesta ${n}">${n}</button>`).join('')}</div>`}
    <div class="feedback ${q.solutionShown ? 'error' : ''}" role="status" id="feedback">${q.solutionShown ? (q.responseMode==='write'?rotulosUI.revisaLaSolucionYEscribeElResultado:rotulosUI.miraLaSolucionYTocaLaRespuestaDestacada) : moved ? rotulosUI.bienTuSiguienteRetoYaEstaAqui : q.responseMode==='write'?rotulosUI.escribeElResultadoPuedesUsarElModeloSi:rotulosUI.tocaUnaRespuestaParaAvanzar}</div>${q.hint ? (q.responseMode==='write'?workbenchHTML(s.trail,q):hintHTML(s,q)) : ''}<div class="game-controls"><span>${s.race?interpolarInterfaz(rotulosUI.puntosAciertosSeguidos, `${raceStats(s).points}`, `${raceStats(s).streak}`):rotulosUI.sinLimiteDeTiempo}</span><button id="hint" class="soft-button" ${q.hint||q.done ? 'disabled' : ''}>${q.hint ? 'Pista abierta' : rotulosUI.unaPista}</button></div></div>
    ${s.assignment&&q.attempts.length&&(!q.done||requiresAssignedFinish(s))?`<button id="assigned-next" class="primary">${requiresAssignedFinish(s)?rotulosUI.terminarTarea:rotulosUI.continuarConElSiguienteReto}</button>`:''}
    <p class="game-note">${interpolarInterfaz(rotulosUI.rapidezDelNivelActualMedidosTuPrecisionYTus, `${f.n}`, `${f.n === 1 ? 'ejercicio' : 'ejercicios'}`)}</p></section>`;
  if(s.assignment){
    markup=markup.replace(/<div title="Aciertos iniciales[\s\S]*?<\/div>/,'');
    markup=markup.replace(/<p class="game-note">[\s\S]*?<\/p>/,`<p class="game-note">${interpolarInterfaz(rotulosUI.tareaAsignadaRespuestasSinLimiteDeTiempoNiAdaptacion, `${count}`)}</p>`);
    markup=markup.replace(textoUI.miraLaSolucionYTocaLaRespuestaDestacada,requiresAssignedFinish(s)?textoUI.puedesCorregirOTerminarLaTareaElErrorInicial:textoUI.puedesCorregirConLaRespuestaDestacadaOContinuarEl);
    if(requiresAssignedFinish(s)&&q.done)markup=markup.replace(/<div class="feedback[^"]*" role="status" id="feedback">[\s\S]*?<\/div>/,`<div class="feedback" role="status" id="feedback">${interpolarInterfaz(rotulosUI.cuandoEstesListoPulsaTerminarTarea, `${q.solutionShown?rotulosUI.respuestaCorregidaElErrorInicialSeConserva:rotulosUI.respuestaRegistrada}`)}</div>`);
  }
  return markup;
}
function raceHTML(from, to) {
  return `<div class="river-scene" role="img" aria-label="Luma ha recorrido ${to} de 8 tramos del río"><svg class="river-world" viewBox="0 0 800 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="800" height="200" fill="#c5ece8"/><circle cx="674" cy="38" r="24" fill="#ffe7a2"/><path d="M0 87 100 15 198 89 327 26 442 90 578 20 680 85 800 10V170H0" fill="#92c3af"/><path d="M0 110Q130 60 260 104T520 94T800 78V200H0" fill="#4d957c"/><path d="M0 115Q170 97 370 116T800 108V200H0" fill="#68c8d6"/><path d="M0 126Q180 109 370 128T800 120" fill="none" stroke="#b5f1eb" stroke-width="5"/><g fill="#246b58"><path d="m32 109 22-70 23 70zm80-7 18-57 20 57zm428 4 22-67 21 67zm171 5 24-79 24 79z"/></g><g stroke="#b5f1eb" stroke-width="3" stroke-linecap="round"><path d="M25 164h45m75 16h42m53-34h66m81 27h42m96-30h61m29 40h38m75-20h59"/></g><path d="M0 194Q160 169 290 197T570 189T800 188V200H0" fill="#e6d5a1"/></svg><div class="river-track"><div class="race-boat" style="--from:${from / 8 * 100}%;--to:${to / 8 * 100}%"><svg viewBox="0 0 100 90" aria-hidden="true"><ellipse cx="49" cy="79" rx="43" ry="6" fill="#277e8c" opacity=".3"/><path d="m29 49 1-33 15 10 23-11 4 35-19 14z" fill="#dd8242"/><path d="m34 47 16-7 17 6-15 14z" fill="#fff1cf"/><path d="m33 25 7 6-6 4zm31 0-7 6 7 4z" fill="#663d36"/><circle cx="42" cy="39" r="3" fill="#193e3c"/><circle cx="61" cy="39" r="3" fill="#193e3c"/><path d="m47 48 5 5 5-5" fill="#193e3c"/><path d="m10 60 78-2-18 21H30z" fill="#e6ad46"/><path d="M15 63h65" stroke="#fff0a9" stroke-width="5"/><path d="m69 44 17 29" stroke="#614938" stroke-width="5" stroke-linecap="round"/></svg></div><div class="finish-flag" aria-hidden="true">⚑<span>${rotulosUI.meta}</span></div></div><div class="river-milestones" aria-hidden="true">${Array.from({length:8},(_,i)=>`<i class="${i < to ? 'passed' : ''}"></i>`).join('')}</div></div>`;
}
function reasoningGame(s,q) {
 const count=s.assignment?s.questions.length:8,assigned=!!s.assignment;
 const nextLabel=requiresAssignedFinish(s)?textoUI.terminarTarea:s.index===count-1?'Ver mis descubrimientos':textoUI.siguientePaso;
 return `<style>/* C6: explanation is a separate reading/writing step, not an inline control. */
.question-card.reasoning > label {
  display: grid;
  gap: 8px;
  margin: 20px 0 0;
  min-width: 0;
  text-align: left;
  font-weight: 700;
  line-height: 1.5;
}
.reasoning #reasoning-reflection {
  display: block;
  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  min-height: 120px;
  padding: 12px 14px;
  border: 2px solid #82aa91;
  border-radius: 14px;
  background: #fff;
  color: #173e35;
  font: inherit;
  font-size: 1rem;
  font-weight: 400;
  line-height: 1.5;
  resize: vertical;
}
.reasoning #reasoning-reflection::placeholder {
  color: #5a6b61;
  opacity: 1;
}
.reasoning #reasoning-reflection:focus-visible {
  outline: 3px solid #986626;
  outline-offset: 3px;
}
.reasoning > #show-reasoning-solution {
  display: block;
  max-width: 100%;
  min-height: 48px;
  margin: 12px 0 0;
  white-space: normal;
  line-height: 1.4;
}
.reasoning > label + .micro {
  margin-top: 8px;
  text-align: left;
  line-height: 1.5;
}
.reasoning .game-controls {
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 20px;
}
.reasoning .game-controls > button {
  min-height: 48px;
  max-width: 100%;
  white-space: normal;
  line-height: 1.4;
}
@media (max-width: 520px) {
  .reasoning .game-controls > button {
    flex: 1 1 10rem;
  }
  .reasoning > #show-reasoning-solution {
    width: 100%;
  }
}
</style><section class="game-shell"><div class="game-top"><div><strong>${assigned?esc(s.assignment.title):rotulosUI.problemasParaPensar}</strong><small>${interpolarInterfaz(rotulosUI.retoDe, `${s.index+1}`, `${count}`, `${assigned?rotulosUI.tareaV+s.assignmentVersion:''}`)}</small></div><div class="reasoning-top-actions"><button id="music-toggle" class="soft-button" aria-pressed="${musicOn()}" aria-label="${musicOn()?rotulosUI.apagarLaMusica:rotulosUI.encenderLaMusica}">♫<span class="music-label"> ${rotulosUI.musica}</span></button><button id="pause" class="soft-button">${rotulosUI.pausar}</button></div></div><div class="progress-track" role="progressbar" aria-label="${rotulosUI.avance}" aria-valuemin="0" aria-valuemax="${count}" aria-valuenow="${s.index}"><div class="progress-fill" style="width:${s.index/count*100}%"></div></div><div class="question-card reasoning"><div class="reasoning-prompt"><h1 class="word-problem" tabindex="-1">${esc(questionText(q, 'prompt'))}</h1><button class="soft-button listen-button" data-listen-reasoning aria-label="${rotulosUI.escucharElProblemaYSusOpciones}">🔊</button></div>${q.solutionShown||(q.done&&![3,6].includes(s.taskProtocol))?solutionHTML(s,q):''}<div class="answers ${q.labels?'word-answers':''}">${q.options.map(n=>`<button class="answer ${(q.done||q.solutionShown)&&n===q.answer?'correct':''}" data-answer="${n}" ${q.done||q.attempts.includes(n)?'disabled':''}>${esc(optionText(q,n))}</button>`).join('')}</div><div id="feedback" class="feedback" role="status">${q.done?rotulosUI.laEleccionEsCorrecta:q.solutionShown?rotulosUI.observaLaSolucionPuedesCorregirTuRespuesta:q.attempts.length?rotulosUI.vuelveALeerQueTePreguntanSiLo:rotulosUI.piensaQueTePreguntaLaSituacion}</div>${q.hint?hintHTML(s,q):''}${s.taskProtocol===6?`<div class="reasoning-support-actions">${reasoningSupportEvent(q,q.events,'scaffold')?`<button data-reasoning-support="scaffold" class="secondary">${rotulosUI.solicitarApoyoVisual}</button>`:''}${reasoningSupportEvent(q,q.events,'feedback')?`<button data-reasoning-support="feedback" class="secondary">${rotulosUI.revisarEstaEleccion}</button>`:''}</div>${reasoningScaffoldHTML(q,q.events)}${reasoningFeedbackHTML(q,q.events)}`:''}${q.attempts.length&&!q.done&&!q.solutionShown?`<button id="show-reasoning-solution" class="soft-button">${rotulosUI.verComoSeResuelve}</button>`:''}${assigned?`<label>${rotulosUI.comoLoPensasteOpcional}<textarea id="reasoning-reflection" maxlength="600" rows="2" placeholder="${rotulosUI.explicaLaRelacionQueElegisteNoEscribasNombres}">${esc(q.reflection||'')}</textarea></label><p class="micro">${rotulosUI.tuDocentePodraLeerTuExplicacionNoSe}</p>`:''}<div class="game-controls">${!q.done?`<button id="hint" class="soft-button" ${q.hint?'disabled':''}>${rotulosUI.unaPistaTitulo}</button>`:''}${q.done||(assigned&&q.attempts.length)?`<button id="${assigned?'assigned-next':'next'}" class="primary">${nextLabel} →</button>`:''}</div><p class="micro reasoning-paper">${rotulosUI.puedesDibujarEnPapelYExplicarComoLo}</p></div></section>`;
}
function hintHTML(s, q) {
  if(q.bankId)return `<aside class="hint-box"><p>${esc(questionText(q, 'hintText'))}</p></aside>`;
  return mathSupportHTML(s.trail,q);
}

function solutionHTML(s, q) {
  if(q.bankId)return `<section class="solution-callout" tabindex="-1" aria-label="${rotulosUI.solucionDelEjercicio}"><strong>¡${esc(questionText(q, 'solution'))}!</strong><p>${esc(questionText(q, 'explanation'))}</p><p>${q.done ? rotulosUI.yaPuedesContinuar : rotulosUI.eligeLaRespuestaParaPracticarla}</p></section>`;
  if(q.kind)return `<section class="solution-callout" tabindex="-1" aria-label="${rotulosUI.solucionDelEjercicio}"><span>${rotulosUI.descubramosLaRespuesta}</span><strong>¡${q.answer}!</strong><p>${basesExplanation(q)}</p><p class="solution-action">${q.done ? rotulosUI.yaPuedesContinuar : rotulosUI.tocaLaRespuestaDestacadaParaSeguir}</p></section>`;
  const explanation =
    s.trail === "suma"
      ? `Al juntar ${q.a} y ${q.b}, obtienes ${q.answer}.`
      : s.trail === "resta"
        ? `Si a ${q.a} le quitas ${q.b}, quedan ${q.answer}.`
        : s.trail === "division"
          ? interpolarInterfaz(textoUI.siRepartesEnACadaGrupoLeComprueba, `${q.a}`, `${q.b}`, `${q.b === 1 ? textoUI.grupo : "grupos iguales"}`, `${q.answer === 1 ? "toca" : "tocan"}`, `${q.answer}`, `${q.b}`, `${q.answer}`, `${q.a}`)
          : `${q.a} grupos de ${q.b} contienen ${q.answer} en total.`;
  return `<section class="solution-callout" tabindex="-1" aria-label="${rotulosUI.solucionDelEjercicio}"><span>${rotulosUI.descubramosLaRespuesta}</span><strong>¡${q.a} ${TRAILS[s.trail].symbol} ${q.b} = ${q.answer}!</strong><p>${explanation}</p><p class="solution-action">${s.completedAt ? rotulosUI.esteRetoYaQuedoRegistradoRevisaLaSolucion : requiresAssignedFinish(s) ? (q.done ? rotulosUI.cuandoQuierasPulsaTerminarTarea : rotulosUI.puedesCorregirOTerminarLaTareaSinCorregir) : q.done ? rotulosUI.yaPuedesContinuar : interpolarInterfaz(rotulosUI.ahoraElParaComprobarlo, `${q.responseMode==='write'?'escribe':'toca'}`, `${q.answer}`)}</p></section>`;
}
function finished() {
  const s = state.sessions.at(-1);
  if (!s) return home();
  if(s.taskProtocol===5)return assignedWorkshopFinishedHTML(s,storageOK&&KEY&&activeProfile);
  const r = summarize([s]);
  if(s.race)return raceFinishHTML(s,esc,activeProfile.name,s.practiceLevel||state.adaptive[s.trail]?.level||s.race.level,TRAILS[s.trail].short,learningReviewHTML(s)+statsHTML(r)+fluencyHTML([s]));
  return `<section class="celebration fade-in"><span class="eyebrow">${rotulosUI.aventuraCompletada}</span>${s.race?competitionHTML(s,esc,activeProfile.name):s.trail !== "razonar" ? (s.assignment?`<div class="medal" aria-hidden="true">${s.questions.length}</div>`:raceHTML(7,8)) : '<div class="medal" aria-hidden="true">❋</div>'}<h1>${s.trail !== "razonar" ? rotulosUI.llegasteALaMeta : rotulosUI.tuSenderoFlorece}</h1><p>${interpolarInterfaz(rotulosUI.completasteEjerciciosAquiEstanTusResultados, `${esc(activeProfile?.name||textoUI.estudiante)}`, `${s.questions.length}`)}</p>${s.race?`<div class="race-award"><strong>${interpolarInterfaz(rotulosUI.lugarPuntos, `${raceStats(s).rank}`, `${raceStats(s).points}`)}</strong><p>${interpolarInterfaz(rotulosUI.aciertosSeguidosComoMejorRachaTuProximaCarreraEmpieza, `${raceStats(s).best}`, `${state.adaptive[s.trail]?.level||1}`)}</p><small>${rotulosUI.puntosDeJuego10PorRetoCompletado5}</small></div>`:""}${s.assignment?`<section class="panel"><h2>${interpolarInterfaz(rotulosUI.version, `${esc(s.assignment.title)}`, `${s.assignmentVersion}`)}</h2><p>${interpolarInterfaz(rotulosUI.respuestasRegistradasCompletarNoExigeAcertarlasTodasEnTu, `${s.questions.length}`, `${storageOK && KEY && activeProfile?rotulosUI.elResultadoQuedoGuardadoEnEsteDispositivo:rotulosUI.noPudimosComprobarSiSeGuardoElResultado}`)}</p>${![3,6].includes(s.taskProtocol)&&s.questions.at(-1).attempts.at(-1)!==s.questions.at(-1).answer?solutionHTML(s,s.questions.at(-1)):''}${deliveryControlHTML(state,'sessions',s)}<a href="#progreso" class="secondary">${rotulosUI.revisarLaTareaYSuRecepcion}</a></section>`:''}${learningReviewHTML(s)}${statsHTML(r)}${s.trail !== "razonar" && s.trail !== "bases" ? fluencyHTML([s]) : ""}<div class="panel"><h3>${rotulosUI.unaSemillaMasParaTuCamino}</h3><p>${interpolarInterfaz(rotulosUI.llevasLasPistasYLosNuevosIntentosTambienTe, `${state.sessions.length}`, `${state.sessions.length === 1 ? "aventura completa" : "aventuras completas"}`)}</p></div><div class="button-row"><button class="primary" id="play-again" data-trail="${s.trail}">${s.assignment?rotulosUI.practicaLibre:rotulosUI.otraAventura}</button><a class="secondary" href="#progreso">${rotulosUI.verMiProgreso}</a></div><a class="micro" href="#explorar">${rotulosUI.explorarOtroCamino}</a></section>`;
}
let panelOwner = null;
function render(persistState = true) {
  document.documentElement.style.scrollBehavior = (location.hash === '#taller' || location.hash === '#jugar') ? 'auto' : '';
  // Una ronda de Río rápido en curso no se reconstruye por una sincronización o un evento ajeno.
  if (location.hash === '#rapido' && rioActive()) return;
  if (location.hash === '#reto' && retoActive()) return;
  flushReflection?.();flushReflection=null;
  reportReconciliationCache.clear();
  cancelLaunch();
  clearTimeout(arrivalTimer);
  globalThis.speechSynthesis?.cancel();
  stopTimer();
  // Older versions saved a solved arithmetic item before the extra Next tap.
  // Adaptation already happened at answer time; only advance, exactly once.
  if (location.hash === '#jugar' && state.current) {
    const pending = state.current.questions[state.current.index];
    if (pending?.done && !pending.bankId && !requiresAssignedFinish(state.current)) { next(); return; }
  }
  if (persistState) save();
  if (location.hash.startsWith('#g=')) {
    const group = readGroupFragment(location.hash, PORTABLE_ENDPOINT);
    if (group) try { localStorage.setItem('sendero.group', JSON.stringify(group)); } catch {}
    history.replaceState(null, '', location.pathname + location.search + (group ? '#grupo' : '#explorar'));
  }
  if (location.hash.startsWith('#unirse=')) {
    const join = readJoinFragment(location.hash);
    if (join) try { sessionStorage.setItem('sendero.join', JSON.stringify(join)); } catch {}
    history.replaceState(null, '', location.pathname + location.search + '#explorar');
  }
  document.querySelector('[data-nav="aula"]')?.toggleAttribute('hidden', activeProfile?.role !== 'teacher');
  const isTeacher = activeProfile?.role === 'teacher';
  document.querySelector('[data-nav="docentes"]')?.toggleAttribute('hidden', true);
  if (isTeacher && (!location.hash || location.hash === '#docentes')) {
    history.replaceState(null, '', location.pathname + location.search + '#aula');
  }
  if (activeProfile && !isTeacher && location.hash === '#aula') {
    history.replaceState(null, '', location.pathname + location.search + '#progreso');
  }
  if (panelOwner !== (isTeacher ? activeProfile.id : null)) {
    panelOwner = isTeacher ? activeProfile.id : null;
    resetAulaView(isTeacher ? initialTeacherTab(state) : 'grupo');
  }
  const requestedRoute = location.hash.slice(1) || "explorar";
  const route = needsCardChoice() && !['perfiles','acerca'].includes(requestedRoute) ? 'explorar' : activeProfile || requestedRoute === 'acerca' ? requestedRoute : 'perfiles';
  document.body.classList.toggle('reasoning-playing',route==='jugar'&&state.current?.trail==='razonar');
  syncMusic();
  document.body.classList.toggle('project-playing',route==='taller'||route==='mision'||route==='jugar'&&state.current?.taskProtocol===5);
  $('#profile-switch').textContent = activeProfile ? activeProfile.name + ' · Cambiar' : textoUI.entrarCrearPerfil;
  $('#profile-switch').setAttribute('aria-label', activeProfile ? 'Perfil activo: '+activeProfile.name+'. Cambiar perfil' : textoUI.entrarOCrearPerfil);
  document.body.classList.toggle('arcade-playing', route === 'jugar' && !!state.current && state.current.trail !== 'razonar');
  if (route !== 'rapido') disposeRio();
  if (route !== 'reto') disposeReto();
  document.body.classList.toggle('rio-playing', route === 'rapido');
  document.body.classList.toggle('regatta-results',route==='logro' && !!state.sessions.at(-1)?.race);
  document.body.classList.toggle('race-preparing',route==='jugar' && needsRaceStart(state.current));
  document.body.classList.toggle('calm-playing',route==='jugar' && !!state.current && !state.current.race && state.current.trail!=='razonar' && state.current.taskProtocol!==5);
  document.body.classList.toggle('regatta-playing',route==='jugar' && !!state.current?.race && !needsRaceStart(state.current) && state.current.trail!=='razonar');
  const content = (
    {
      perfiles: profilesScreen,
      explorar: home,
      progreso: progress,
      docentes: teacher,
      acerca: about,
      jugar: game,
      taller: () => workshopHTML(state),
      mision: () => missionHTML(state),
      logro: finished,
      rapido: () => rioHTML(state),
      reto: () => retoHTML(state),
      grupo: groupJoinHTML,
      aula: () => aulaHTML(state, isTeacher, teacherSections),
    }[route] || home
  )();
  main.querySelector('.resume-overlay')?.remove();
  for(const node of main.children)node.inert=false;
  const weeklyReading = route === 'aula' ? captureTeacherReading(main.querySelector('#aula-reto-series'), route) : null;
  const previousScene = main.querySelector('.regatta');
  if (route === 'jugar' && state.current?.race && previousScene?.dataset.raceId === state.current.id) {
    // Keep the live scene in the document: reparenting it would restart CSS
    // animation and cancel the player's transition on every answer.
    const updated = document.createElement('template');
    updated.innerHTML = content;
    for (const selector of ['.game-top','.race-hud','.question-card','.game-note']) {
      main.querySelector(selector).replaceWith(updated.content.querySelector(selector));
    }
  } else {disposeMotion();main.innerHTML = content;}
  if (weeklyReading) restoreTeacherReading(main.querySelector('#aula-reto-series'), weeklyReading, route);
  if(route==='jugar'){fitRaceStage();scheduleRaceFit();}
  document.body.classList.toggle('project-active',!!main.querySelector('.project-game'));
  if(route==='rapido')bindRio(main,state,rioContext());
  if(route==='reto')bindReto(main,retoContext());
  if(route==='progreso'){const retos=retoHistoryHTML(state);if(retos)main.insertAdjacentHTML('beforeend',retos);
    $('#export-use')?.addEventListener('click',()=>{const report=useReport();try{validateUseReport(report);download('sendero-retos-y-uso.json',JSON.stringify(report,null,2),'application/json');}catch(error){announce('No se pudo preparar el archivo: '+error.message);}});}
  if (route === 'progreso' && activeProfile?.role === 'student' && state.classroom) {
    const deliveries = (state.sessions || []).filter(s => s.assignment?.classId === state.classroom.classId);
    if (deliveries.length) main.insertAdjacentHTML('beforeend', `<section class="panel"><h2>${rotulosUI.entregaDeMisTareas}</h2>` +
      deliveries.slice().reverse().map(s => '<div><strong>' + esc(s.assignment.title) + textoUI.version2 +
        esc(s.assignmentVersion) + '</strong>' + deliveryControlHTML(state, 'sessions', s) + '</div>').join('') + '</section>');
  }
  if(route==='progreso'&&(state.rounds||[]).length){
    const names={suma:'Sumas',resta:'Restas',multi:textoUI.multiplicacion,division:textoUI.division,tablas20:'Tablas ampliadas'};
    const recent=state.rounds.filter(Boolean).slice(-6).reverse();
    main.insertAdjacentHTML('beforeend',`<section class="panel rio-history"><h2>${rotulosUI.rioRapido}</h2><p>${rotulosUI.tusUltimasRondasElLugarDependeDelRitmo}</p>${recent.map(r=>`<div class="session-row"><div><strong>${esc(names[r.trail]||r.trail)} · ${r.kind==='tiempo'?'60 s':'meta de '+r.target}</strong><p>${esc(new Date(r.completedAt).toLocaleString('es-MX'))} · ${Number.isInteger(r.result?.solved)?r.result.solved+' aciertos':rotulosUI.resultadoEnRevision}${r.assignment?rotulosUI.tarea:''}</p></div><span class="pill">${Number.isInteger(r.result?.rank)?r.result.rank+'º':'—'}</span>${r.assignment?deliveryControlHTML(state,'rounds',r):''}</div>`).join('')}<button class="secondary" id="export-rounds">${rotulosUI.exportarRondasJson}</button></section>`);
    $('#export-rounds').addEventListener('click',()=>download('sendero-rondas.json',JSON.stringify({schema:ROUND_REPORT_SCHEMA,profile:state.profile,rounds:useEvidence(state,'rounds')},null,2),'application/json'));
  }
  if(route==='grupo')bindGroupJoin();
  if(route==='aula')bindAula(main,state,{createGroup,getState:()=>state,save,rerender:()=>render(false),request:(path,body)=>classroomRequest(state.classroom,path,body),sync:()=>syncClassroom({manual:true}),bindTasks:()=>bindClassroom(),download});
  if(route==='explorar'&&activeProfile?.role==='student')bindJoin();
  if(route==='jugar'&&state.current&&(resumeRequired||localConflict)){
    const overlay=document.createElement('section');overlay.className='resume-overlay panel';
    overlay.innerHTML=localConflict?`<h2>${rotulosUI.partidaDetenidaPorConflicto}</h2><p>${interpolarInterfaz(rotulosUI.cierraLasOtrasPestanasYRevisaTuProgresoAntes, `${localConflictArchived?rotulosUI.seGuardoUnaRamaLocalSeparada:rotulosUI.noSePudoGuardarUnaRamaSeparadaConserva}`)}</p><a class="primary" href="#perfiles">${rotulosUI.revisarCopias}</a>`:`<h2>${rotulosUI.partidaEnPausa}</h2><p>${rotulosUI.tuAvanceEstaConservadoElTiempoDelReto}</p><button id="resume-game" class="primary">${rotulosUI.continuarPartida}</button>`;
    main.prepend(overlay);main.dataset.resumePending='true';
    const pausedContent=[...main.children].filter(node=>node!==overlay);pausedContent.forEach(node=>node.inert=true);
    overlay.querySelector('button')?.addEventListener('click',()=>{resumeRequired=false;pausedContent.forEach(node=>node.inert=false);overlay.remove();delete main.dataset.resumePending;startTimer();main.querySelector('.equation,[data-answer]')?.focus({preventScroll:true});});
    overlay.querySelector('button,a')?.focus({preventScroll:true});
    requestAnimationFrame(()=>{if(overlay.isConnected&&overlay.getBoundingClientRect().top<0)overlay.scrollIntoView({block:'start'});});
  }else delete main.dataset.resumePending;
  document.querySelectorAll("[data-nav]").forEach((a) => {
    const active = a.dataset.nav === route;
    a.classList.toggle("active", active);
    if (active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  main
    .querySelector("#quick-start")
    ?.addEventListener("click", () =>
      state.current ? goGame() : begin("suma"),
    );
  main
    .querySelectorAll("[data-trail]")
    .forEach((b) => b.addEventListener("click", () => begin(b.dataset.trail,false,null,b.id === 'play-again' ? state.sessions.at(-1)?.practiceLevel : null)));
  main.querySelector('#practice-level-start')?.addEventListener('click', () => {
    const trail = main.querySelector('#practice-trail').value;
    const level = Number(main.querySelector('#practice-level').value);
    if (Object.hasOwn(TRAILS,trail) && [1,2,3,4].includes(level)) begin(trail,false,null,level);
  });
  main.querySelector("#pause")?.addEventListener("click", () => {
    stopTimer(true);
    save();
    location.hash = "#explorar";
  });
  // Toques repetidos (C25, hallazgo EMI-01): en pantalla táctil «detail» no cuenta los toques, y
  // el segundo o tercer toque caía en el reto siguiente como error no cometido. Se ignoran los
  // toques y clics durante 350 ms tras mostrar los botones, y la ráfaga de toques en el mismo
  // lugar (menos de 600 ms entre uno y otro). El teclado no se limita.
  const answersShownAt = performance.now();
  main
    .querySelectorAll("[data-answer]")
    .forEach((b) =>
      b.addEventListener("click", (e) => {
        if (e.detail >= 2) return;
        if (e.pointerType) {
          // El navegador puede fundir toques seguidos en un gesto sin «click»; por eso la ráfaga
          // se mide con los «pointerdown», que llegan siempre.
          const [prev, cur] = tapHistory;
          const repeated = prev && cur && cur.t - prev.t < 600 && Math.hypot(cur.x - prev.x, cur.y - prev.y) < 40;
          if (repeated || performance.now() - answersShownAt < 350) return;
        }
        answer(Number(b.dataset.answer));
      }),
    );
  main.querySelector("#assigned-next")?.addEventListener("click",next);
  main.querySelector("#hint")?.addEventListener("click", () => {
    stopTimer();
    recordSupport(state.current.questions[state.current.index]);
    save();
    render();
    announce(textoUI.ayudaAbierta + (main.querySelector(".hint-box p,.arithmetic-workbench p")?.textContent||''));
  });
  main.querySelector('#written-answer')?.addEventListener('submit',e=>{e.preventDefault();const n=Number(new FormData(e.currentTarget).get('result'));answer(n);});
  main.querySelectorAll('[data-explore]').forEach(b=>b.addEventListener('click',()=>{const q=state.current.questions[state.current.index];q.exploreCount=Math.max(0,Math.min(state.current.trail==='resta'?q.a:state.current.trail==='division'?q.a:Math.max(20,q.b),(q.exploreCount||0)+Number(b.dataset.explore)));save();render(false);main.querySelector(`[data-explore="${b.dataset.explore}"]`)?.focus({preventScroll:true});}));
  flushReflection=bindBufferedReflection(main.querySelector('#reasoning-reflection'),state.current?.questions?.[state.current.index],()=>{save();return storageOK;});
  for(const type of ['scaffold','feedback'])main.querySelector('[data-reasoning-support="'+type+'"]')?.addEventListener('click',()=>{const q=state.current.questions[state.current.index];stopTimer();if(recordReasoningSupport(q,type)){save();if(storageOK){render(false);announce(type==='scaffold'?'Apoyo visual solicitado.':textoUI.orientacionDeLaEleccionSolicitada);}else{q.events.pop();announce('No se pudo guardar la solicitud de apoyo. Conserva una copia antes de salir.');}}});
  main.querySelector('#show-reasoning-solution')?.addEventListener('click',()=>{const q=state.current.questions[state.current.index];recordSolution(q);if(![3,6].includes(q.supportProtocol))q.hint=true;save();render(false);main.querySelector('.solution-callout')?.focus();});
  main.querySelector("#next")?.addEventListener("click", next);
  $('#race-ready')?.addEventListener('click',launchRace);
  $('#circuit-select')?.addEventListener('change',e=>{if(needsRaceStart(state.current)&&Object.hasOwn(CIRCUITS,e.target.value)){state.current.race.circuit=e.target.value;state.raceCircuit=e.target.value;save();}});
  main.querySelectorAll('[data-challenge]').forEach(button=>button.addEventListener('click',()=>{
    if(!needsRaceStart(state.current)||launchCountdown||!Object.hasOwn(CHALLENGES,button.dataset.challenge))return;
    const old=state.current.race;
    state.raceChallenge=button.dataset.challenge;
    state.current.race={...newRace(racePracticeHistory(state.sessions,state.current.practiceLevel),state.current.trail,old.level,old.seed,state.raceChallenge),circuit:old.circuit||'bosque',launch:'ready'};
    save();render(false);main.querySelector(`[data-challenge="${state.raceChallenge}"]`)?.focus({preventScroll:true});
  }));
  $('#launch-cancel')?.addEventListener('click',event=>{
    // The cancel action occupies the start button's place. A double activation
    // must not immediately cancel the countdown it just started; Escape is immediate.
    if(event.detail>1 || (launchCountdown && performance.now()-launchCountdown.started<300))return;
    resetLaunch();
  });
  $('#launch-sound')?.addEventListener('click',()=>$('#sound').click());
  if($('#launch-settings-slot')) {
    $('#launch-settings-slot').innerHTML=raceSettings();
    $('#launch-settings-slot details').open=true;
  }
  main.querySelector("#export-report")?.addEventListener("click", exportReport);
  main.querySelector("#export-csv")?.addEventListener("click", exportCSV);
  if(main.querySelector("#export-csv")){main.querySelector("#export-csv").textContent="Exportar preguntas CSV";main.querySelector("#export-csv").insertAdjacentHTML("afterend",`<p class="micro">${rotulosUI.esteCsvContienePreguntasParaConservarLosModelos}</p>`);}
  main.querySelector('#export-projects')?.addEventListener('click',()=>download('sendero-proyectos.json',JSON.stringify({schema:'sendero.workshop-report.v1',profile:state.profile,projects:state.workshopHistory||[]},null,2),'application/json'));
  main.querySelector('#export-missions')?.addEventListener('click',()=>download('sendero-misiones.json',missionReport(state),'application/json'));
  main.querySelector("#install")?.addEventListener("click", install);
  main.querySelector("#persist")?.addEventListener("click", persist);
  main.querySelector("#reset-data")?.addEventListener("click", () => {
    if (
      confirm(
        textoUI.borrarLasAventurasEInformesDeEstePerfil,
      )
    ) {
      state = {...fresh(),profile:activeProfile.id};
      save();
      render();
    }
  });
  if (route === 'aula') bindTeacherSections();
  if (route === 'progreso' && activeProfile?.role === 'student') {
    main.insertAdjacentHTML('afterbegin', classroomHTML(false) + classroomRosterHTML(state));
    bindClassroom();
  }
  if(['explorar','progreso'].includes(route)&&activeProfile?.role==='student'&&state.classroom?.tasks?.length){main.insertAdjacentHTML('afterbegin','<section class="panel">'+taskListHTML(state,false)+'</section>');main.firstElementChild.querySelectorAll('[data-trail]').forEach(b=>b.addEventListener('click',()=>begin(b.dataset.trail)));}
  main.querySelectorAll('[data-assignment]').forEach(b=>b.addEventListener('click',()=>{const task=state.classroom.tasks.find(t=>isAssignedTask(t)&&t.id===b.dataset.assignment&&t.version===Number(b.dataset.version));if(task)openAssignedTask(task);}));
  if(route==='jugar' && state.current && state.current.taskProtocol!==5 && !needsRaceStart(state.current)) {
    if(state.current.trail!=='razonar')main.querySelector('.game-controls')?.insertAdjacentHTML('beforeend',`<button id="read-problem" class="soft-button">${rotulosUI.escuchar}</button>`);
    main.querySelector('[data-listen-reasoning]')?.addEventListener('click',()=>{
      const q=state.current.questions[state.current.index];
      const text=`${questionText(q, 'prompt')} Opciones: ${q.options.map(n=>optionText(q,n)).join('; ')}.`;
      if(!narrate(text))$('#feedback').textContent=textoUI.esteDispositivoNoTieneUnaVozEnEspanol;
    });
    $('#music-toggle')?.addEventListener('click',e=>{
      if(!state.sound){state.sound=true;state.music=true;}else state.music=state.music===false;
      save();e.currentTarget.setAttribute('aria-pressed',String(musicOn()));e.currentTarget.setAttribute('aria-label',musicOn()?textoUI.apagarLaMusica:textoUI.encenderLaMusica);
      $('#sound').setAttribute('aria-pressed',String(state.sound));$('#sound').setAttribute('aria-label',state.sound?textoUI.desactivarSonidos:textoUI.activarSonidos);
      syncMusic();
    });
    if (state.current.race) main.querySelector('.question-card').insertAdjacentHTML('beforeend', raceSettings());
    $('#read-problem')?.addEventListener('click',()=>{
      const q=state.current.questions[state.current.index];stopTimer(true);save();
      const text=q.bankId?questionText(q, 'prompt'):q.kind?basesSpeech(q):interpolarInterfaz(textoUI.cuantoEs, `${q.a}`, `${OPERATIONS[state.current.trail]?.word||'por'}`, `${q.b}`);
      if(!narrateLocally(text,()=>startTimer())) {announce(textoUI.esteDispositivoNoTieneUnaVozEnEspanolPara);$('#feedback').textContent=textoUI.esteDispositivoNoTieneUnaVozEnEspanolParaLeerSinConexion;startTimer();}
    });
  }
  $('#result-filters')?.addEventListener('change',e=>{const form=e.currentTarget;reportFilters.days=form.elements.days.value;reportFilters.trail=form.elements.trail.value;render(false);});
  main.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{state.playMode=b.dataset.mode;save();render(false);}));
  $('#sound').setAttribute('aria-pressed',String(state.sound));
  $('#sound').setAttribute('aria-label',state.sound?textoUI.desactivarSonidos:textoUI.activarSonidos);
  if (['docentes', 'progreso'].includes(route) && activeProfile) {
    const teacher = false;
    const fullTaskReport=`<p class="micro">${rotulosUI.seguimientoDeTareasHistorialCompletoPorTareaVersion}</p>`+assignmentReportHTML(state,teacher);
    main.insertAdjacentHTML('beforeend', fullTaskReport + cloudBoundaryNotice(false) + reconciliationPanel(state, false, reconciliationFor(false)) + storedCloudReportsHTML(false));
    bindCloudReportLinks();
    main.insertAdjacentHTML('beforeend',`<section class="panel"><h2>${rotulosUI.informeDeParticipacionesMultijugador}</h2><p>${rotulosUI.seConservanSeparadasDeLaPracticaIndividualNo}</p><button id="export-multiplayer" class="secondary" ${(state.multiplayerHistory||[]).length?'':'disabled'}>${rotulosUI.descargarMisParticipacionesJson}</button><p id="multiplayer-import-status" role="status"></p></section>`);
    bindReconciliation(main,state,teacher,download,reconciliationFor(teacher));
    $('#export-multiplayer').addEventListener('click',()=>download('sendero-multijugador.json',JSON.stringify({schema:MULTIPLAYER_SCHEMA,profile:state.profile,multiplayer:state.multiplayerHistory||[]},null,2),'application/json'));
  }
  if(route==='jugar'&&state.current?.taskProtocol===5)bindAssignedWorkshop(main,state.current,{save,render:()=>render(false),finish:()=>{const session=state.current;advanceAssignedSession(session);usageCloseSession(session,'terminada');state.sessions.push(session);state.current=null;save();syncClassroom();location.hash='#logro';}});
  if(route==='taller')bindWorkshop(main,state,{save,render:()=>render(false),bank:()=>begin('razonar',true),download});
  if(route==='mision')bindMission(main,state,{save,render:()=>render(false),download,sound:tone});
  const cloudProfileId=activeProfile?.id;
  bindCloud(main,activeProfile,state,{save,render:()=>render(false),enter:enterProfile,download,sync:syncClassroom,isCurrent:()=>activeProfile?.id===cloudProfileId});
  displayQueuedDeliveries();
  bindProfiles();
  bindRaceSettings();
  startTimer();
  updateRace();
}
function goGame() {
  if (location.hash === "#jugar") render();
  else location.hash = "#jugar";
}
function begin(trail,bankOnly=false,task=null,practiceLevel=null) {
  resumeRequired=false;
  if(task&&!isAssignedTask(task))throw Error(textoUI.tareaNoCompatible);
  if(!activeProfile){location.hash="#perfiles";return;}
  if (state.current) {
    const sameTask=task?assignmentMatches(state.current,task):!state.current.assignment && (state.current.practiceLevel ?? null) === (practiceLevel ?? null);
    if (state.current.trail === trail && sameTask) {
      goGame();
      return;
    }
    if (
      !needsRaceStart(state.current) && !confirm(
        textoUI.tienesUnaAventuraEnPausaDejarlaYEmpezar,
      )
    )
      return;
  }
  if (state.current) usageCloseSession(state.current, 'abandonada');
  const practice = practiceContext(state,practiceLevel);
  const a = practiceLevel ? {level:practiceLevel,streak:0,support:0} : state.adaptive[trail] || { level: 1, streak: 0, support: 0 };
  state.current = task?newAssignedSession(task,state.profile):trail === "razonar" ? {id:uid(),profile:state.profile,trail,level:a.level,version:VERSION,startedAt:new Date().toISOString(),completedAt:null,index:0,questions:[bankQuestion(practice,a.level)]} : newSession(trail, a.level, state.profile);
  if (practiceLevel) state.current.practiceLevel = practiceLevel;
  if(!task&&trail !== "razonar"){state.current.questions[0]=practiceQuestion(practice,trail,a.level);if(state.playMode==='calm'&&trail!=='bases'){state.current.responseMode='write';state.current.questions[0].responseMode='write';}}
  if(state.current.taskProtocol!==5)state.current.adaptation = { ...a };
  state.current.enrollment=normalizeEnrollment(state.enrollment);
  if(!task&&trail!=="razonar"&&trail!=="bases"&&(state.playMode||"race")==="race")state.current.race={...newRace(racePracticeHistory(state.sessions,practiceLevel),trail,a.level,undefined,state.raceChallenge),circuit:state.raceCircuit||'bosque',launch:'ready'};
  usageBegin(state.current.taskProtocol === 5 ? 'taller' : 'camino', {trail, mode: task ? 'tarea' : state.current.race ? 'carrera' : 'exploracion', level: state.current.level, ref: state.current.id});
  save();
  goGame();
}
let tapHistory = [null, null];
if (typeof document !== 'undefined') document.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  tapHistory = [tapHistory[1], {x: e.clientX, y: e.clientY, t: performance.now()}];
}, true);
function answer(n) {
  const s = state.current;
  if (!s || s.taskProtocol===5 || needsRaceStart(s)) return;
  const q = s.questions[s.index];
  if(q.done||q.attempts.includes(n)||(!q.options.includes(n)&&q.responseMode!=='write')||!Number.isInteger(n)||n<0||n>2500||(q.attempts.length>=19&&n!==q.answer))return;
  stopTimer();
  recordAttempt(q, n);
  if(q.bankId&&n!==q.answer&&!q.solutionRequested)q.solutionShown=false;
  if (n === q.answer) {
    q.done = true;
    if(!s.race&&!s.assignment&&!s.practiceLevel)s.adaptation = adapt(s.adaptation, q);
    if (s.index !== 7 || q.bankId) tone(q.attempts.length > 1 ? 'recover' : 'correct');
  } else tone(false);
  if (s.race) raceReact(n === q.answer ? q.attempts.length > 1 ? 'recover' : 'correct' : 'error');
  if(s.assignment&&s.taskProtocol===1&&s.index===7&&!q.done){next();return;}
  if (q.done && !q.bankId && !requiresAssignedFinish(s)) {
    announce(q.kind?interpolarInterfaz(textoUI.correcto, `${basesExplanation(q)}`):interpolarInterfaz(textoUI.correctoEs, `${q.a}`, `${TRAILS[s.trail].symbol}`, `${q.b}`, `${q.answer}`));
    next();
    return;
  }
  save();
  render();
  if (q.done) {
    $("#assigned-next,#next")?.focus({preventScroll:true});
    announce(
      q.bankId ? ([3,6].includes(s.taskProtocol)?textoUI.correctoPuedesContinuarOExplicarTuEleccion:`Correcto. ${questionText(q, 'solution')}. ${questionText(q, 'explanation')}`) : q.kind ? `Correcto. ${basesExplanation(q)}` : `Correcto. ${q.a} ${TRAILS[s.trail].symbol} ${q.b} es ${q.answer}.`,
    );
  } else {
    $(".solution-callout")?.focus({preventScroll:true});
    // C27: en pantallas bajas (teléfono apaisado), la solución empujaba fuera de la vista el control
    // con el que se sigue: el botón Comprobar o la respuesta destacada.
    const follow = main.querySelector('#written-answer') || main.querySelector('.answer.correct');
    if (follow) { const box = follow.getBoundingClientRect(); if (box.bottom > innerHeight || box.top < 0) follow.scrollIntoView({block:'nearest'}); }
    announce(
      q.bankId ? (q.solutionShown?interpolarInterfaz(textoUI.miraLaSolucion, `${questionText(q, 'solution')}`, `${questionText(q, 'explanation')}`):textoUI.revisaQuePideLaSituacionPuedesPedirUnaPista) : interpolarInterfaz(textoUI.miraLaSolucion2, `${q.kind?basesExplanation(q):`${q.a} ${TRAILS[s.trail].symbol} ${q.b} es ${q.answer}.`}`, `${requiresAssignedFinish(s)?rotulosUI.puedesCorregirOPulsarTerminarTareaSinCorregir:`Ahora toca ${q.answer}.`}`),
    );
  }
}
function showRaceArrival(session) {
  const scene=main.querySelector('.regatta');
  const reduced=state.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches||document.hidden;
  const complete=()=>{
    if(location.hash!=='#logro'||state.sessions.at(-1)?.id!==session.id)return;
    riverAudio.play(finishSummary(session).standings.find(entry => entry.player)?.place === 1 ? 'victory' : 'finish',state.sound,state.effectsVolume??.65);
    render();
    $('#finish-title')?.focus({preventScroll:true});
    window.scrollTo(0,0);
    announce(interpolarInterfaz(textoUI.llegasteALaMetaPosicionDeCuatroPuedesVolver, `${raceStats(session).rank}`));
  };
  // Persist completion and its route before the optional animation, so reloading
  // cannot repeat the last answer or record another session.
  history.replaceState(null,'','#logro');
  if(!scene||reduced){complete();return;}
  clearTimeout(reactionTimer);clearTimeout(passSoundTimer);
  scene.classList.add('regatta-arriving');
  scene.dataset.response='finish';
  arrivalMotion={session,at:performance.now()};
  if(riverFrame===null)drawRiver();
  scene.querySelector('#race-message').textContent=textoUI.ochoRetosCompletados;
  scene.querySelector('#race-position').textContent=raceStats(session).rank+' / 4';
  scene.querySelector('#race-clock').textContent=(session.race.elapsedMs/1000).toFixed(1)+' s';
  main.querySelector('.question-card').innerHTML=`<div class="arrival-message"><span aria-hidden="true">✦</span><h1>${rotulosUI.metaExclamacion}</h1><p>${rotulosUI.tuAventuraEstaGuardada}</p></div>`;
  $('#pause').disabled=true;
  riverAudio.play('correct',state.sound,state.effectsVolume??.65);
  arrivalTimer=setTimeout(complete,650);
}
function next() {
  const s = state.current;
  if (!s || s.taskProtocol===5 || (!s.questions[s.index].done && !(s.assignment&&s.questions[s.index].attempts.length))) return;
  if(s.assignment){
    stopTimer();
    if(advanceAssignedSession(s)){
      usageCloseSession(s,'terminada');
      state.sessions.push(s);state.current=null;save();syncClassroom();location.hash='#logro';
    }else{save();render();main.querySelector('.word-problem,.equation,.solution-callout')?.focus({preventScroll:true});}
    return;
  }
  const practice = practiceContext(state,s.practiceLevel);
  rememberPractice(practice,s.trail,s.questions[s.index]);
  if (s.index === 7) {
    s.completedAt = new Date().toISOString();
    usageCloseSession(s, 'terminada');
    state.sessions.push(s);
    if (!s.practiceLevel) {
      if(s.race)s.adaptation={level:raceLevel(s),streak:0,support:0};
      state.adaptive[s.trail] = { ...s.adaptation };
    }
    state.current = null;
    riverAudio.river(false);
    save();
    syncClassroom();
    if(s.race)showRaceArrival(s);
    else {location.hash = "#logro";riverAudio.play('finish',state.sound,state.effectsVolume ?? .65);}
    return;
  }
  s.index++;
  if (s.trail !== 'razonar') raceMove = {id:s.id, index:s.index};
  s.questions[s.index] = s.trail === "razonar" ? bankQuestion(practice,s.adaptation.level,s.index === 7) : practiceQuestion(practice,s.trail, s.race?s.race.level:s.adaptation.level,Math.random,s.questions[s.index-1]);
  if(s.responseMode==='write')s.questions[s.index].responseMode='write';
  save();
  render();
  main.querySelector(".equation, .word-problem")?.setAttribute("tabindex", "-1");
  main.querySelector(".equation, .word-problem")?.focus({preventScroll:true});
  // C25 (hallazgo F3): en pantallas bajas, el reto nuevo conservaba el desplazamiento del anterior
  // y el enunciado y 🔊 quedaban fuera de la vista.
  // C26: lo mismo ocurría en los caminos con opciones después de abrir una pista o la solución.
  const problem = main.querySelector(".word-problem, .equation");
  if (problem && problem.getBoundingClientRect().top < 0) main.querySelector(".game-shell,.word-problem")?.scrollIntoView({block:"start"});
}
function download(name, text, type) {
  if (android) {
    window.SenderoAndroid.saveFile(name, text, type);
    return;
  }
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function exportReport() {
  if (!state.sessions.length) return;
  const at = new Date().toISOString();
  download(
    `sendero-${profileCode()}-${at.slice(0, 10)}.json`,
    JSON.stringify(
      {
        schema: SCHEMA,
        version: VERSION,
        profile: state.profile,
        exportedAt: at,
        sessions: state.sessions,
      },
      null,
      2,
    ),
    "application/json",
  );
  if (!android) state.exportedAt = at;
  save();
  render();
  announce(
    textoUI.informePreparadoParaGuardarEntregaloATuDocentePor,
  );
}
function exportCSV() {
  const rows = [
    [
      "escuela", "grado", "grupo", "numero_lista",
      "perfil",
      "sesion",
      "contenido",
      "nivel",
      "inicio_declarado_dispositivo",
      "fin_declarado_dispositivo",
      "a",
      "b",
      "respuesta_correcta",
      "intentos",
      "primer_intento_correcto",
      "pista",
      "solucion_mostrada",
      "interaccion_ms_estimados",
      "version", "actividad", "banco", "dimension", "reserva", "nueva", "enunciado", "explicacion", "respuesta_texto", "protocolo_tiempo", "primera_respuesta_ms", "tiempo_interrumpido", "tarea_id", "tarea_version", "aula_tarea", "protocolo_evidencia", "secuencia_respuesta_apoyo", "explicacion_propia_opcional", "intentos_etiquetas",
    ],
  ];
  for (const s of state.sessions)
    for (const q of s.questions)
      rows.push([
        s.enrollment?.school??"",s.enrollment?.grade??"",s.enrollment?.group??"",s.enrollment?.listNumber??"",
        s.profile,
        s.id,
        s.trail,
        q.level,
        s.startedAt,
        s.completedAt,
        q.a,
        q.b,
        q.answer,
        q.attempts.join("|"),
        q.attempts[0] === q.answer,
        q.hint,
        q.solutionShown ?? "no registrado",
        Math.round(q.activeMs),
        s.version, q.bankId??"", q.bankVersion??"", q.dimension??"", q.pool??"", q.novel??"", q.prompt??"", q.explanation??"", optionText(q,q.answer), q.timingProtocol??"", q.firstResponseMs??"", q.timingInterrupted??"", s.assignmentId??"", s.assignmentVersion??"", s.assignment?.classId??"", s.taskProtocol??"", q.events?JSON.stringify(q.events):"no registrado", q.reflection??"", JSON.stringify(q.attempts.map(n=>optionText(q,n))),
      ]);
  download(
    `sendero-${profileCode()}.csv`,
    "\uFEFF" +
      rows
        .map((row) =>
          row.map(csvCell).join(","),
        )
        .join("\r\n"),
    "text/csv;charset=utf-8",
  );
}
function tone(correct) {
  riverAudio.play(typeof correct === 'string' ? correct : correct ? 'correct' : 'error',state.sound,state.effectsVolume ?? .65);
}
$("#sound").setAttribute("aria-pressed", String(state.sound));
$("#sound").setAttribute(
  "aria-label",
  state.sound ? textoUI.desactivarSonidos : textoUI.activarSonidos,
);
$("#sound").addEventListener("click", () => {
  state.sound = !state.sound;
  if (!state.sound) riverAudio.mute();
  $("#sound").setAttribute("aria-pressed", String(state.sound));
  $("#sound").setAttribute(
    "aria-label",
    state.sound ? textoUI.desactivarSonidos : textoUI.activarSonidos,
  );
  save();
  tone(true);
  syncRaceAudio();
  syncMusic();
  if($('#launch-sound')){
    $('#launch-sound').textContent=state.sound?'♪ Sonido activado':'♪ Activar sonidos';
    $('#launch-sound').setAttribute('aria-pressed',String(state.sound));
  }
});
window.addEventListener("hashchange", () => {
  flushReflection?.();
  if(location.hash !== "#jugar") stopTimer(true);
  render();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
  if(pendingFrontend)applyFrontendWhenSafe();
});
function applyFrontendWhenSafe() {
  if(!pendingFrontend||portableBusy||localConflict||!['','#explorar','#logro','#acerca'].includes(location.hash))return;
  if(document.activeElement?.closest?.('form')||document.querySelector('form:focus-within'))return;
  // Text typed in any form (login included) stays on screen until it is used.
  if([...document.querySelectorAll('form input,form textarea')].some(f=>!f.readOnly&&!f.disabled&&!['hidden','checkbox','radio','range','submit','button','file'].includes(f.type)&&f.value!==f.defaultValue))return;
  if(activeProfile){flushReflection?.();stopTimer(true);save();}
  if(storageOK)location.reload();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    resetLaunch();
    stopTimer(true);
    save();
  } else {
    if (activeProfile) updateProjectClock(state,projectRoute(),true);
    startTimer();
  }
  syncMusic();
});
window.addEventListener("pagehide", () => {
  resetLaunch();
  stopTimer(true);
  save();
});
document.addEventListener("pointerdown", () => {
  if (state.current && location.hash === "#jugar") startTimer();
});
document.addEventListener("keydown", () => {
  if (state.current && location.hash === "#jugar") startTimer();
});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&launchCountdown){event.preventDefault();resetLaunch();}});
motionPreference.addEventListener('change',()=>{
  if(launchCountdown)resetLaunch();
  if($('#launch-promise'))$('#launch-promise').textContent=reducedMotion()?'Salida directa · movimiento reducido':textoUI.texto321AlRio;
});
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installPrompt = e;
});
async function install() {
  if (installPrompt) {
    await installPrompt.prompt();
    installPrompt = null;
  } else
    $("#install-status").textContent = bundled
      ? interpolarInterfaz(textoUI.yaEstasUsandoLaEdicionDe, `${android ? "Android" : "Windows"}`)
      : textoUI.usaElMenuDeChromeOEdgeInstalar;
}
async function persist() {
  if (bundled) {
    $("#install-status").textContent =
      textoUI.estaAplicacionGuardaElProgresoEnSusDatos;
    return;
  }
  try {
    const granted = await navigator.storage?.persist?.();
    $("#install-status").textContent = granted
      ? textoUI.elNavegadorConcedioAlmacenamientoPersistenteConservaTambienCopias
      : textoUI.elNavegadorNoConcedioPersistenciaElJuegoPuede;
  } catch {
    $("#install-status").textContent =
      textoUI.noSePudoSolicitarAlmacenamientoPersistenteConservaCopias;
  }
}
async function offline() {
  const badge = $("#offline-badge");
  if (bundled) {
    badge.textContent = textoUI.incluidaSinConexion;
    return;
  }
  if (!("serviceWorker" in navigator)) {
    badge.textContent = textoUI.sinModoSinConexion;
    return;
  }
  // Only a NEWER complete version stored by the worker reloads the page; a page
  // fetched from the network by an older worker never reloads into older files.
  const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
  let safeTimer = null;
  const checkVersion=watchOfflineStatus(navigator.serviceWorker,({ready,version})=>{
    badge.textContent=ready?textoUI.listaSinConexion:textoUI.preparacionPendiente;
    if(ready && newer(version,VERSION)){
      pendingFrontend=true;applyFrontendWhenSafe();
      if(!safeTimer)safeTimer=setInterval(applyFrontendWhenSafe,3000);
    }
  });
  try {
    const registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
    registration.update().catch(()=>{});
    await navigator.serviceWorker.ready;
  } catch { /* A previous controller can keep serving even if registration failed. */ }
  checkVersion();
}
window.addEventListener("storage", (event) => {
  if(!KEY || event.key!==KEY || !event.newValue)return;
  try{
    const latest=localStorage.getItem(KEY);
    // A queued event may arrive after the profile has already advanced again.
    if(latest!==event.newValue || latest===localBaseline)return;
    if(!localConflict && latest!==JSON.stringify(state)){
      if(timerStart!==null)stopTimer(true);
      flushReflection?.();
    }
    reconcileProfile(latest,true);
  }catch{storageOK=false;storageWarning();}

});
render();
offline();
syncClassroom();

if (android) {
  document.documentElement.classList.add("android-app");
  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href^='https://github.com/']");
    if (!link) return;
    event.preventDefault();
    window.SenderoAndroid.openExternal(link.href);
  });
  window.addEventListener("sendero-export-result", (event) => {
    if (event.detail === true) {
      state.exportedAt = new Date().toISOString();
      save();
      render(false);
      announce(
        textoUI.elArchivoQuedoGuardadoParaEntregarloComparteloConTu,
      );
    }
  });
  window.addEventListener("sendero-pause", () => {
    stopTimer();
    save();
  });
  window.SenderoAndroid.ready();
}
