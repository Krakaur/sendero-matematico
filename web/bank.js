import {optionWording} from './spanish-ui.js';
import {EXTRA_BANK} from "./bank-extra.js";
import { BANK, BANK_VERSION } from './bank-data.js';
import { BANK_05, BANK_05_VERSION, DIAGNOSIS_NAMES } from './bank-v05.js';
// C24: las versiones publicadas son inmutables. 0.3.0 y 0.4.0 quedan solo para validar
// informes anteriores; el juego libre usa la versión vigente.
export const BANK_ITEMS=[...BANK,...EXTRA_BANK,...BANK_05];
export const PLAY_ITEMS=BANK_05;
export const PLAY_VERSION=BANK_05_VERSION;
export {DIAGNOSIS_NAMES};
const byId = new Map(BANK_ITEMS.map(q => [q.id, q]));
const pools = new Map();
for(const q of PLAY_ITEMS) {const key=`${q.level}-${q.pool}`; if(!pools.has(key))pools.set(key,[]);pools.get(key).push(q);}
export const bankCount = PLAY_ITEMS.length;
export function bankQuestion(profile, level, transfer=false, rng=Math.random) {
  const pool=transfer?'transfer':'practice', key=`${level}-${pool}`;
  const history=profile.bankHistory??={};
  const used=history[key]??={seen:{},cycle:0};
  let eligible=pools.get(key).filter(q=>!used.seen[q.id]);
  if(!eligible.length){used.seen={};used.cycle++;eligible=pools.get(key);}
  const recent=history.recent??=[],families=history.families??=[],contexts=history.contexts??=[];
  const score=q=>(recent.includes(q.template)?0:8)+(contexts.includes(q.context)?0:4)+(families.includes(q.family)?0:2);
  const best=Math.max(...eligible.map(score));eligible=eligible.filter(q=>score(q)===best);
  const item=eligible[Math.floor(rng()*eligible.length)];used.seen[item.id]=true;
  history.recent=[...recent,item.template].slice(-8);history.families=[...families,item.family].slice(-2);
  history.contexts=[...contexts,item.context].slice(-4);
  const q=structuredClone(item);
  for(let i=q.options.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[q.options[i],q.options[j]]=[q.options[j],q.options[i]];}
  return {...q,bankId:q.id,bankVersion:q.contentVersion||BANK_VERSION,novel:used.cycle===0,cycle:used.cycle,attempts:[],hint:false,solutionShown:false,activeMs:0,done:false};
}
export function validBankQuestion(q){
  const original=byId.get(q.bankId);if(!original||q.bankVersion!==(original.contentVersion||BANK_VERSION))return false;
  for(const field of ['a','b','answer','level','prompt','explanation','solution','pool','dimension','template','family','labels','diagnosis'])if(JSON.stringify(original[field])!==JSON.stringify(q[field]))return false;
  return Array.isArray(q.options)&&q.options.length===4&&new Set(q.options).size===4&&q.options.every(n=>original.options.includes(n))&&q.attempts.every(n=>original.options.includes(n));
}
export const optionText = optionWording;
// C24: qué error produjo cada primera respuesta equivocada (solo contenido con diagnóstico).
export function reasoningErrors(sessions){
  const counts={};
  for(const q of sessions.flatMap(s=>s.questions)){
    const first=q.attempts?.[0];
    if(!q.bankId||first===undefined||first===q.answer||!q.diagnosis)continue;
    const code=q.diagnosis[String(first)];if(!code)continue;
    counts[code]=(counts[code]||0)+1;
  }
  return Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([code,count])=>({code,count,name:DIAGNOSIS_NAMES[code]||code}));
}
export function reasoningDimensions(sessions){
  const rows={};
  for(const q of sessions.flatMap(s=>s.questions)){
    if(!q.bankId||!q.attempts.length)continue;
    const independent=q.attempts.length===1&&q.attempts[0]===q.answer&&!q.hint;
    const keys=[q.dimension];if(q.pool==='transfer'&&q.novel)keys.push('Situaciones reservadas');
    for(const key of keys){const row=rows[key]??={total:0,independent:0};row.total++;if(independent)row.independent++;}
  }
  return rows;
}
