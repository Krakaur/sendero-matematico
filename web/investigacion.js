import {registrosAutorizados, serieNoDisponible, tituloForma, tituloRitmo, resumenPartidas, formaNivel, detalleForma, intervaloFechas, indicadorRitmo, segundos, datoParcial, investigacion as textoUI} from './interfaz-es-estudio.js';
import {weeklyRows, weeklyCSV, shiftDay} from './research-weekly.js';
import {spanishError} from './spanish-error.js';
import {summarizePracticeUsage, GAME_LABELS, trailNames, modes} from './practice-dose.js';
import {PORTABLE_ENDPOINT} from './portable-account.js';
import {validJoinEndpoint} from './join-code.js';

const form=document.querySelector('#research-login'),status=document.querySelector('#status'),panel=document.querySelector('#series'),download=document.querySelector('#research-download');
form.elements.endpoint.value=PORTABLE_ENDPOINT;
let generation=0, snapshot=null;
const weeks=document.querySelector('#semanas'), filters=document.querySelector('#intervalo');
const weeklyStatus=document.querySelector('#weekly-status'), weeklyResult=document.querySelector('#weekly-result');
async function fetchStudy(url,key) {
  let next={source:'use',after:0},study,revision,periods,asOf,rows=[];
  do {
    const page=new URL('/research/data',url);
    page.search=new URLSearchParams(next);
    const response=await fetch(page,{headers:{Authorization:'Bearer '+key},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw Error(response.status===409?textoUI.cambioLaAutorizacionConsultaDeNuevo:response.status===401?textoUI.laLlaveYaNoEsValida:serieNoDisponible(response.status));
    const data=await response.json();
    if(data.schema!=='sendero.research-channel.v1'||!Array.isArray(data.rows)||(revision!==undefined&&revision!==data.revision))throw Error(textoUI.laSerieNoCorrespondeALaMismaRevision);
    if (revision === undefined) {periods=data.periods; asOf=data.asOf;}
    study=data.study;revision=data.revision;rows.push(...data.rows);next=data.next;
  }while(next);
  return {schema:'sendero.research-channel.v1',study,revision,periods,asOf,rows};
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
  const header=table.createTHead().insertRow();for(const title of [textoUI.participante,textoUI.juego,textoUI.camino,textoUI.modalidad,textoUI.nivel,textoUI.terminadas,textoUI.abandonadas,textoUI.respuestas,textoUI.intentos,textoUI.aciertos,textoUI.minutosActivos,textoUI.sinTiempo]){const th=document.createElement('th');th.textContent=title;header.append(th);}
  const body=table.createTBody();
  for(const [person,records] of participants)for(const v of summarizePracticeUsage(records)){
    const row=body.insertRow(), metric=k=>v.measured[k]===0?'—':datoParcial(v.totals[k],v.measured[k]<v.count);
    for(const x of [person,GAME_LABELS[v.game] || textoUI.otroJuego,trailNames[v.trail] || (v.trail ? textoUI.otroCamino : textoUI.sinCamino),modes[v.mode] || textoUI.otraModalidad,v.level??'—',v.finished,v.abandoned,metric('answered'),metric('attempts'),metric('correct'),v.measured.activeMs?(v.totals.activeMs/60000).toFixed(2):'—',v.count-v.measured.activeMs])row.insertCell().textContent=x;
  }
}
function readingFilters() {
  return {person:filters.elements.person.value, from:filters.elements.from.value, to:filters.elements.to.value};
}
function line(parent, tag, text) {
  const el=document.createElement(tag);
  el.textContent=text; parent.append(el); return el;
}
function probeChart(series, rows) {
  const points=rows.filter(r=>r.inclusion==='incluida').sort((a,b)=>a.semana_forma-b.semana_forma);
  if(!points.length)return;
  const first=points[0].semana_forma, last=points.at(-1).semana_forma;
  const top=Math.max(1,...points.map(p=>Math.ceil(p.ritmo)));
  const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 480 126');
  svg.style.width='100%'; svg.style.maxWidth='32rem';
  svg.setAttribute('role','img');
  svg.setAttribute('aria-label',textoUI.ritmoPorSemanaDeLaFormaLosValores);
  function draw(tag,attrs,text) {
    const el=document.createElementNS(ns,tag);
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
    if(text!==undefined)el.textContent=text;
    svg.append(el);return el;
  }
  const x=week=>first===last?240:45+(week-first)*400/(last-first);
  const y=rate=>94-rate*72/top;
  for(const value of [0,top]){
    draw('line',{x1:40,x2:450,y1:y(value),y2:y(value),stroke:'#667'});
    draw('text',{x:30,y:y(value)+4,'text-anchor':'end','font-size':13},String(value));
  }
  let previous=null;
  for(const p of points) {
    if(previous && previous.semana_forma+1===p.semana_forma && shiftDay(previous.semana,7)===p.semana)draw('line',{x1:x(previous.semana_forma),x2:x(p.semana_forma),y1:y(previous.ritmo),y2:y(p.ritmo),stroke:'#165d66','stroke-width':2});
    const dot=draw('circle',{cx:x(p.semana_forma),cy:y(p.ritmo),r:4,fill:'#165d66'});
    const title=document.createElementNS(ns,'title');
    title.textContent=detalleForma(p.dia,p.semana_forma,p.ritmo);dot.append(title);
    previous=p;
  }
  draw('text',{x:x(first),y:117,'text-anchor':'middle','font-size':13},tituloForma(first));
  if(last!==first)draw('text',{x:x(last),y:117,'text-anchor':'middle','font-size':13},tituloForma(last));
  const figure=document.createElement('figure');
  line(figure,'figcaption',tituloRitmo(series));figure.append(svg);weeklyResult.append(figure);
}
function renderWeeks(data,options) {
  weeklyResult.replaceChildren();
  const rows=weeklyRows(data,options);
  if(!rows.length){weeklyStatus.textContent=textoUI.elIntervaloQuedaFueraDelPeriodoAutorizado;return rows;}
  weeklyStatus.textContent=textoUI.semanasDesdeElLunesUtcLaPrimeraY;
  const wrap=document.createElement('div'), table=document.createElement('table');wrap.className='table-scroll';
  const head=table.createTHead().insertRow();
  for(const label of [textoUI.periodoObservado,textoUI.registro,textoUI.juegoOForma,textoUI.tiempoActivo,textoUI.respondidos,textoUI.aciertos,textoUI.observacion])line(head,'th',label);
  const body=table.createTBody(), series=new Map();
  for(const r of rows) {
    const tr=body.insertRow();
    const coverage=(key,scale=1)=>r[key]===null?textoUI.sinDato:(r[key]/scale).toLocaleString('es-MX',{maximumFractionDigits:3})+(r['con_'+key]<r.partidas?' ('+r['con_'+key]+'/'+r.partidas+')':'');
    let cells;
    if(r.clase==='uso') {
      const title=[GAME_LABELS[r.juego]||r.juego,trailNames[r.camino]||r.camino,modes[r.modalidad]||r.modalidad,r.nivel==null?'':'N'+r.nivel].filter(Boolean).join(' · ');
      cells=[title,r.activos_ms===null?textoUI.sinDato:segundos(coverage('activos_ms',1000)),coverage('respondidos'),coverage('aciertos'),resumenPartidas(r.terminadas,r.abandonadas,coverage('intentos'))];
    } else if(r.clase==='sonda') {
      cells=[formaNivel(r.semana_forma,r.nivel),'—',r.respondidos_sonda??textoUI.sinDato,r.correctas_primera??textoUI.sinDato,
        [r.dia,r.estado_sonda,r.inclusion,r.ritmo==null?textoUI.sinRitmo:indicadorRitmo(r.ritmo),r.precision==null?textoUI.sinPrecision:(r.precision*100).toLocaleString('es-MX')+'%'].join(' · ')];
      const group=series.get(r.serie)||[];group.push(r);series.set(r.serie,group);
    }else cells=['—','—','—','—',''];
    for(const value of [intervaloFechas(r.inicio,r.fin),r.clase,...cells])tr.insertCell().textContent=value;
  }
  wrap.append(table);weeklyResult.append(wrap);
  for(const [key,points] of series)probeChart(key,points);
  return rows;
}
function clearStudy() {
  snapshot=null;panel.replaceChildren();weeklyResult.replaceChildren();weeklyStatus.textContent='';
  weeks.hidden=true;download.hidden=true;filters.elements.person.replaceChildren();
}
function setSnapshot(data, selected) {
  snapshot=data;render(data);download.hidden=false;
  const grants=data.periods;
  if(!Array.isArray(grants) || !grants.length)return;
  const person=filters.elements.person;
  for(const g of grants)person.add(new Option(g.person,g.person));
  const keep=selected && grants.some(g=>g.person===selected.person);
  if(keep)person.value=selected.person;
  const since=shiftDay(data.asOf,-55);
  filters.elements.from.value=keep?selected.from:(grants[0].from>since?grants[0].from:since);
  filters.elements.to.value=keep?selected.to:data.asOf;
  filters.elements.to.max=data.asOf;
  weeks.hidden=false;
  renderWeeks(data,readingFilters());
}
function saveFile(body,type,name) {
  const href=URL.createObjectURL(new Blob([body],{type})),a=document.createElement('a');
  a.href=href;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
}
async function load(format) {
  const seq=++generation, selected=format==='csv'?readingFilters():null;
  clearStudy();status.textContent=textoUI.consultandoAutorizacionesYRegistros;
  try {
    const endpoint=form.elements.endpoint.value.trim();
    if(!validJoinEndpoint(endpoint))throw Error(textoUI.revisaLaDireccionDelServidor);
    const data=await fetchStudy(endpoint,form.elements.key.value.trim());
    if(seq!==generation)return;
    setSnapshot(data,selected);status.textContent=registrosAutorizados(data.rows.length);
    if(format==='json')saveFile(JSON.stringify(data,null,2),'application/json','sendero-trayectorias.json');
    if(format==='csv') {
      const rows=weeklyRows(data,selected);
      if(!rows.length)throw Error(textoUI.noHayPeriodoAutorizadoParaEstaDescarga);
      saveFile('\uFEFF'+weeklyCSV(rows),'text/csv;charset=utf-8','sendero-semanas-'+selected.person+'.csv');
    }
  }catch(error){if(seq===generation){clearStudy();status.textContent=spanishError(error);}}
}
form.addEventListener('submit',e=>{e.preventDefault();load();});
download.addEventListener('click',()=>load('json'));
form.addEventListener('input',()=>{generation++;clearStudy();status.textContent='';});
filters.addEventListener('submit',e=>{
  e.preventDefault();if(!snapshot)return;
  try{renderWeeks(snapshot,readingFilters());}catch(error){weeklyResult.replaceChildren();weeklyStatus.textContent=spanishError(error);}
});
filters.addEventListener('input',()=>{weeklyResult.replaceChildren();weeklyStatus.textContent=textoUI.seleccionaVerSemanasParaAplicarElIntervalo;});
document.querySelector('#weekly-download').addEventListener('click',()=>{if(filters.reportValidity())load('csv');});
