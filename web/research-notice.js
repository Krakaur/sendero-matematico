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
  dialog.innerHTML=`<div data-notice-main><p class="research-eyebrow">Antes de jugar</p><h2 id="research-notice-title">Pide a una persona adulta que lea esto contigo</h2><div id="research-notice-description"><p>Sendero es gratis. Tu avance se guarda en este dispositivo.</p><p>Si te unes al grupo de tu docente, Sendero envía al aula tu número de lista, un código de perfil y datos de tus actividades y del dispositivo. El aviso de privacidad explica qué se comparte. La lista de nombres se guarda en el dispositivo de tu docente. Jugar no te inscribe en una investigación.</p></div><label class="terms-check"><input type="checkbox" data-terms-check> <span>Soy una persona adulta (madre, padre, tutor o docente). Leí y acepto las <a href="./condiciones.txt" target="_blank" rel="noopener" data-legal="condiciones">condiciones de uso</a> y el <a href="./privacidad.txt" target="_blank" rel="noopener" data-legal="privacidad">aviso de privacidad</a>.</span></label><div class="research-actions"><button type="button" class="primary" data-notice-close disabled>Aceptar y jugar</button></div><p class="research-note">Responsable: Dr. Hans Krakaur Floranes. Aceptar no autoriza ningún estudio: eso se pide aparte y por escrito. <a href="./terminos.html" target="_blank" rel="noopener">Explicación detallada</a>.</p></div><div data-notice-reader hidden><h2 data-reader-title></h2><pre class="legal-text" data-reader-text tabindex="0"></pre><div class="research-actions"><button type="button" class="primary" data-reader-back>Volver</button><a data-reader-file href="#" target="_blank" rel="noopener">Abrir el archivo .txt</a></div></div>`;
  doc.body.append(dialog);
  let storage;
  try{storage=getStorage();}catch{}
  const main=dialog.querySelector('[data-notice-main]'),reader=dialog.querySelector('[data-notice-reader]');
  const check=dialog.querySelector('[data-terms-check]'),accept=dialog.querySelector('[data-notice-close]');
  const sync=()=>{const done=noticeAcknowledged(storage);check.checked=check.checked||done;accept.disabled=!check.checked;accept.textContent=done?'Cerrar':'Aceptar y jugar';};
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
    if(status)status.textContent=persisted?'Condiciones aceptadas en este navegador. Puedes volver a leerlas.':'El navegador no guardó la aceptación. El aviso volverá a aparecer; puedes seguir jugando.';
  });
  if(!noticeAcknowledged(storage))open();
}
if(typeof document!=='undefined')mountResearchNotice();
