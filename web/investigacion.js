import {spanishError} from './spanish-error.js';
import {summarizePracticeUsage, GAME_LABELS, trailNames, modes} from './practice-dose.js';
import {PORTABLE_ENDPOINT} from './portable-account.js';
import {validJoinEndpoint} from './join-code.js';

const form=document.querySelector('#research-login'),status=document.querySelector('#status'),panel=document.querySelector('#series'),download=document.querySelector('#research-download');
form.elements.endpoint.value=PORTABLE_ENDPOINT;
let generation=0;
async function fetchStudy(url,key) {
  let next={source:'use',after:0},study,revision,rows=[];
  do {
    const page=new URL('/research/data',url);
    page.search=new URLSearchParams(next);
    const response=await fetch(page,{headers:{Authorization:'Bearer '+key},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw Error(response.status===409?'Cambió la autorización. Consulta de nuevo.':response.status===401?'La llave ya no es válida.':'No se pudo obtener la serie ('+response.status+').');
    const data=await response.json();
    if(data.schema!=='sendero.research-channel.v1'||!Array.isArray(data.rows)||(revision!==undefined&&revision!==data.revision))throw Error('La serie no corresponde a la misma revisión.');
    study=data.study;revision=data.revision;rows.push(...data.rows);next=data.next;
  }while(next);
  return {schema:'sendero.research-channel.v1',study,revision,rows};
}
function render(data) {
  const participants=new Map();
  for(const {person,kind,record} of data.rows)if(kind==='uso'){
    if(!participants.has(person))participants.set(person,[]);
    participants.get(person).push({...record,person});
  }
  panel.replaceChildren();
  const heading=document.createElement('h2');heading.textContent=data.study;panel.append(heading);
  const wrap=document.createElement('div'),table=document.createElement('table');wrap.className='table-scroll';wrap.append(table);panel.append(wrap);
  const header=table.createTHead().insertRow();for(const title of ['Participante','Juego','Camino','Modalidad','Nivel','Terminadas','Abandonadas','Respuestas','Intentos','Aciertos','Minutos activos','Sin tiempo']){const th=document.createElement('th');th.textContent=title;header.append(th);}
  const body=table.createTBody();
  for(const [person,records] of participants)for(const v of summarizePracticeUsage(records)){
    const row=body.insertRow(), metric=k=>v.measured[k]===0?'—':v.totals[k]+(v.measured[k]<v.count?' (parcial)':'');
    for(const x of [person,GAME_LABELS[v.game] || "Otro juego",trailNames[v.trail] || (v.trail ? "Otro camino" : "Sin camino"),modes[v.mode] || "Otra modalidad",v.level??'—',v.finished,v.abandoned,metric('answered'),metric('attempts'),metric('correct'),v.measured.activeMs?(v.totals.activeMs/60000).toFixed(2):'—',v.count-v.measured.activeMs])row.insertCell().textContent=x;
  }
}
async function load(exporting) {
  const seq=++generation;
  panel.replaceChildren();download.hidden=true;status.textContent='Consultando autorizaciones y registros…';
  try {
    const endpoint=form.elements.endpoint.value.trim();
    if(!validJoinEndpoint(endpoint))throw Error('Revisa la dirección del servidor.');
    const data=await fetchStudy(endpoint,form.elements.key.value.trim());
    if(seq!==generation)return;
    render(data);status.textContent=`Registros autorizados: ${data.rows.length}.`;download.hidden=false;
    if(exporting){
      const href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');
      a.href=href;a.download='sendero-trayectorias.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
    }
  }catch(error){if(seq===generation)status.textContent=spanishError(error);}
}
form.addEventListener('submit',e=>{e.preventDefault();load(false);});
download.addEventListener('click',()=>load(true));
form.addEventListener('input',()=>{generation++;panel.replaceChildren();download.hidden=true;status.textContent='';});
