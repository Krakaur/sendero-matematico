import {researchNotice as textoUI, researchNoticeHTML as rotulosUI} from './interfaz-es-alumno.js';
// Aviso inicial con aceptación tradicional (C25): una casilla que marca una persona adulta y
// enlaces a los textos locales condiciones.txt y privacidad.txt. Aceptar no es consentimiento
// para investigación: esa autorización es aparte, por escrito y la custodia la escuela.
import {LEGAL_VERSION, CONDICIONES, PRIVACIDAD} from './legal-texts.js';
export const NOTICE_VERSION = LEGAL_VERSION + '.terms';
export const NOTICE_KEY = 'sendero.research-notice';
export const ACCEPTANCE = 'terms_accepted';
export function noticeAcknowledged(storage) {
  try { const value=JSON.parse(storage.getItem(NOTICE_KEY)); return value?.version===NOTICE_VERSION && value?.acknowledgement===ACCEPTANCE && value?.by==='adult'; }
  catch { return false; }
}
export function acknowledgeNotice(storage, at=new Date().toISOString()) {
  try { storage.setItem(NOTICE_KEY,JSON.stringify({version:NOTICE_VERSION,acknowledgement:ACCEPTANCE,by:'adult',at})); return true; }
  catch { return false; }
}
const TEXTS={condiciones:['Condiciones de uso',CONDICIONES,'./condiciones.txt'],privacidad:['Aviso de privacidad',PRIVACIDAD,'./privacidad.txt']};
export function mountResearchNotice(doc=document, getStorage=()=>localStorage) {
  if(doc.getElementById('research-notice'))return;
  const dialog=doc.createElement('dialog');
  dialog.id='research-notice';dialog.className='research-notice';
  dialog.setAttribute('aria-labelledby','research-notice-title');
  dialog.setAttribute('aria-describedby','research-notice-description');
  dialog.innerHTML=`<div data-notice-main><p class="research-eyebrow">${rotulosUI.antesDeJugar}</p><h2 id="research-notice-title">${rotulosUI.pideAUnaPersonaAdultaQueLeaEsto}</h2><div id="research-notice-description"><p>${rotulosUI.senderoEsGratisTuAvanceSeGuardaEn}</p><p>${rotulosUI.siTeUnesAlGrupoDeTuDocente}</p></div><label class="terms-check"><input type="checkbox" data-terms-check> <span>${rotulosUI.soyUnaPersonaAdultaMadrePadreTutorO} <a href="./condiciones.txt" target="_blank" rel="noopener" data-legal="condiciones">${rotulosUI.condicionesDeUso}</a> ${rotulosUI.yEl} <a href="./privacidad.txt" target="_blank" rel="noopener" data-legal="privacidad">${rotulosUI.avisoDePrivacidad}</a>.</span></label><div class="research-actions"><button type="button" class="primary" data-notice-close disabled>${rotulosUI.aceptarYJugar}</button></div><p class="research-note">${rotulosUI.responsableDrHansKrakaurFloranesAceptarNoAutoriza} <a href="./terminos.html" target="_blank" rel="noopener">${rotulosUI.explicacionDetallada}</a>.</p></div><div data-notice-reader hidden><h2 data-reader-title></h2><pre class="legal-text" data-reader-text tabindex="0"></pre><div class="research-actions"><button type="button" class="primary" data-reader-back>${rotulosUI.volver}</button><a data-reader-file href="#" target="_blank" rel="noopener">${rotulosUI.abrirElArchivoTxt}</a></div></div>`;
  doc.body.append(dialog);
  let storage;
  try{storage=getStorage();}catch{}
  const main=dialog.querySelector('[data-notice-main]'),reader=dialog.querySelector('[data-notice-reader]');
  const check=dialog.querySelector('[data-terms-check]'),accept=dialog.querySelector('[data-notice-close]');
  const sync=()=>{const done=noticeAcknowledged(storage);check.checked=check.checked||done;accept.disabled=!check.checked;accept.textContent=done?textoUI.cerrar:textoUI.aceptarYJugar;};
  const open=()=>{sync();if(!dialog.open)dialog.showModal();};
  check.addEventListener('change',sync);
  // Los textos se muestran dentro del juego: funciona sin conexión, en Android y en escritorio.
  dialog.querySelectorAll('[data-legal]').forEach(link=>link.addEventListener('click',event=>{
    event.preventDefault();
    const [title,text,file]=TEXTS[link.dataset.legal];
    dialog.querySelector('[data-reader-title]').textContent=title;
    dialog.querySelector('[data-reader-text]').textContent=text;
    dialog.querySelector('[data-reader-file]').href=file;
    main.hidden=true;reader.hidden=false;dialog.querySelector('[data-reader-text]').focus();
  }));
  dialog.querySelector('[data-reader-back]').addEventListener('click',()=>{reader.hidden=true;main.hidden=false;check.focus();});
  // Sin aceptación, Escape no cierra el aviso.
  dialog.addEventListener('cancel',event=>{if(!noticeAcknowledged(storage))event.preventDefault();});
  doc.querySelectorAll('[data-research-notice]').forEach(button=>button.addEventListener('click',open));
  accept.addEventListener('click',()=>{
    if(!check.checked)return;
    const persisted=noticeAcknowledged(storage)||acknowledgeNotice(storage);
    dialog.close();
    const status=doc.querySelector('[data-notice-status]');
    if(status)status.textContent=persisted?textoUI.condicionesAceptadasEnEsteNavegadorPuedesVolverA:textoUI.elNavegadorNoGuardoLaAceptacionElAviso;
  });
  if(!noticeAcknowledged(storage))open();
}
if(typeof document!=='undefined')mountResearchNotice();
