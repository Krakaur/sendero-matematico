import {validate,project,stimulus} from './model.js';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const when=t=>t?new Intl.DateTimeFormat('es-MX',{timeZone:'America/Mazatlan',dateStyle:'short',timeStyle:'medium'}).format(new Date(t))+' UTC−7':'Sin cierre';
let data, selected='000101', view;
function detail(){
 const row=view.rows.find(r=>r.profile===selected); const device=view.perspective==='device';
 const intro=`<h2>Perfil ${esc(row.profile)} · evidencia disponible</h2><p class="subtle">${esc(view.task.id)}@${view.task.version} · ${device?'muestra local sintética, no disponible remotamente para el docente':'sólo informes con recepción técnica simulada'}</p>`;
 let content='';
 if(!row.attempts.length) content='<p>No hay evidencia visible desde esta fuente. No se puede inferir que el alumno no comenzó, abandonó o fracasó.</p><p class="recommend"><strong>Siguiente observación:</strong> comprobar con el alumno si existe trabajo local pendiente de envío, sin convertir la ausencia en una calificación de cero.</p>';
 else content='<div class="episodes">'+row.attempts.map(a=>{
  const e=a.evidence,ratio=n=>e.answered?`${n}/${e.answered}`:'Sin respuestas',receipt=data.receipts.find(r=>r.accepted.includes(a.id));
  const advice=e.firstTryCorrect<e.answered ? 'Pedir que explique cómo resolvió uno de los ítems que comenzó con error o ayuda. La alternativa incorrecta elegida no está registrada; no permite atribuir una causa conceptual.' : 'Solicitar una explicación o una representación diferente. Los aciertos observados no demuestran por sí solos transferencia o comprensión.';
  return `<article class="episode"><h3>Intento ${esc(a.id)}</h3><span class="status ${a.received?'received':'local'}">${a.received?'Informe recibido':a.completedAt?'Cierre local sin acuse':'Inicio local sin cierre'}</span><p>Ítems respondidos: <strong>${e.answered}/${view.task.completionRule.count}</strong> · aciertos a la primera, sin ayuda: <strong>${ratio(e.firstTryCorrect)}</strong> · acierto final: <strong>${ratio(e.finalCorrect)}</strong> · ayudas solicitadas: <strong>${e.supports}</strong></p><p class="subtle">Inicio (cliente): ${when(a.startedAt)}<br>Cierre (cliente): ${when(a.completedAt)}<br>Recepción (servidor simulado): ${receipt?when(receipt.receivedAt):'Sin acuse en esta muestra'}</p><details><summary>Ver secuencias de respuesta</summary><ol class="sequence">${a.events.map(e=>`<li>${esc(stimulus(view.task,e))} (${esc(e.itemId)}): ${e.actions.map(x=>({wrong:'error',support:'ayuda',correct:'acierto'}[x])).join(' → ')}</li>`).join('')}</ol></details><p class="recommend"><strong>Pregunta para observar:</strong> ${advice}</p></article>`;
 }).join('')+'</div>';
 $('detail').innerHTML=intro+content;
 document.querySelectorAll('[data-profile]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.profile===selected)));
}
function render(){
 view=project(data,$('task').value,1,$('perspective').value);
 const device=view.perspective==='device';
 $('source').className='source'+(device?' device':'');
 $('source').textContent=device?'Simulación de dispositivos: incluye episodios locales que el docente remoto todavía no conoce. No es una vista del servidor ni una sincronización real.':'Vista docente: sólo se muestran episodios con acuse simulado. «Sin informe recibido» significa falta de evidencia remota, no falta de trabajo. Corte sintético: 21/10/2026, 09:25 UTC−7.';
 $('summary').innerHTML=`<div class="card"><small>PERFILES CON INFORME</small><strong>${view.receivedProfiles} de ${view.denominator}</strong><span class="subtitle">${Math.round(100*view.receivedProfiles/view.denominator)}% de cobertura de recepción</span></div><div class="card"><small>INTENTOS RECIBIDOS</small><strong>${view.receivedAttempts}</strong><span class="subtitle">Sin duplicar reenvíos</span></div><div class="card"><small>CRITERIO DE FINALIZACIÓN</small><strong>${view.task.completionRule.count} ítems</strong><span class="subtitle">Responderlos, independientemente del acierto</span></div>`;
 $('context').textContent=`${view.task.id}@${view.task.version} · ruta multi · tabla del ${view.task.parameters.table} · ${view.denominator} destinatarios fijados al asignar`;
 $('rows').innerHTML=view.rows.map(r=>`<tr><td>${esc(r.profile)}</td><td><span class="status ${r.status==='Informe recibido'?'received':r.status.includes('local')?'local':''}">${r.status}</span></td><td>${r.receivedCount}</td><td><button type="button" data-profile="${r.profile}" aria-pressed="${r.profile===selected}">Ver evidencia de ${r.profile}</button></td></tr>`).join('');
 $('rows').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{selected=b.dataset.profile;detail();$('detail').focus({preventScroll:true});})); detail();
}
try {
 const response=await fetch('./fixture.json',{cache:'no-store'}); if(!response.ok)throw Error('No se pudo cargar el ejemplo');
 data=await response.json();validate(data);render();$('task').addEventListener('change',render);$('perspective').addEventListener('change',render);
} catch(error){$('source').textContent='No se puede interpretar el ejemplo: '+error.message;}
