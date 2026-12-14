import {spanishError} from './spanish-error.js';
import {practiceLabel} from './practice-dose.js';

export const practiceSeriesKey = row => [row.game,row.trail,row.mode,row.level ?? ''].join('/');
export const hasHistory = s => s.classroom?.enabled && s.classroom?.role==='teacher' && s.classroom.capabilities?.includes('practice-history-v1');
export function storedHistory(s,person) {
  return (s.classroom?.practiceViews || []).find(v=>v.person===person && v.classId===s.classroom.classId && v.endpoint===s.classroom.endpoint);
}
const fields=['activeMs','answered','attempts','correct'];
const numeric=n=>Number.isSafeInteger(n)&&n>=0;
function validSummary(data) {
  return numeric(data?.through)&&Array.isArray(data.rows)&&Number.isFinite(Date.parse(data.asOf))&&data.rows.every(r=>
    typeof r.game==='string' && typeof r.mode==='string' && typeof r.trail==='string' && numeric(r.count) && numeric(r.finished) && numeric(r.abandoned)
    && r.finished+r.abandoned===r.count && fields.every(f=>numeric(r.totals?.[f])&&numeric(r.measured?.[f])&&r.measured[f]<=r.count));
}
function validPage(data,cut) {
  return data?.through===cut && Array.isArray(data.records)&&data.records.length<=40 && data.records.every(r=>numeric(r.seq)&&Number.isFinite(Date.parse(r.startedAt))&&
    ['terminada','abandonada'].includes(r.status)&&fields.every(f=>r[f]===null||numeric(r[f]))) && (data.next===null||numeric(data.next?.seq)&&Number.isFinite(Date.parse(data.next.before)));
}
export function bindTeacherHistory(root,view,ctx) {
  const target=root.querySelector('#aula-practice');
  const person=root.querySelector('#aula-practice-person')?.value;
  const state=ctx.getState();
  if(!hasHistory(state)||!target||!person)return;
  const link=state.classroom, seat=(link.students||[]).find(s=>(s.code||s.id||s.profile)===person);
  const account=[state.profile,link.classId,link.endpoint,link.token,person].join('|');
  const current=()=>ctx.getState(), saved=storedHistory(state,person);
  const selected=root.querySelector('#aula-practice-series')?.value || view.practiceSeries || '';
  const key=account+'|'+selected;
  const outer=()=>{const s=current(),l=s.classroom;return s.profile===state.profile&&l?.token===link.token&&l.classId===link.classId&&l.endpoint===link.endpoint&&root.querySelector('#aula-practice-person')?.value===person;};
  const message=text=>{const el=root.querySelector('#dose-load-status');if(el)el.textContent=text;};
  async function load(action) {
    if(globalThis.navigator?.onLine===false){message('Sin conexión. Se muestran los últimos datos guardados en este dispositivo.');return;}
    if(view.historyPending?.key===key)return;
    const job={key};view.historyPending=job;view.historyAttempted=key;
    message('Consultando la trayectoria en el aula…');
    const params=new URLSearchParams(seat?{seat:seat.id}:{profile:person});
    try {
      let summary=saved;
      if(!summary||action==='refresh') {
        summary=await ctx.request('/practice/summary?'+params,null);
        if(!validSummary(summary))throw Error('El aula devolvió un resumen de práctica inválido.');
      }
      const rows=summary.rows.slice().sort((a,b)=>practiceLabel(a).localeCompare(practiceLabel(b),'es')||(a.level||0)-(b.level||0));
      const row=rows.find(r=>practiceSeriesKey(r)===selected)||rows[0],series=row?practiceSeriesKey(row):null;
      let records=[],next=null,page=1,stack=[];
      if(row) {
        for(const f of ['game','trail','mode'])params.set(f,row[f]);
        params.set('level',row.level ?? 0);params.set('through',summary.through);
        if(action==='older' || action==='newer'){
          stack=(saved.stack||[]).slice();
          if(action==='older'){if(!saved.next)return;stack.push(saved.next);}
          else stack.pop();
          const cursor=stack.at(-1);
          if(cursor){params.set('before',cursor.before);params.set('seq',cursor.seq);}
          page=stack.length+1;
        }
        const data=await ctx.request('/practice/history?'+params,null);
        if(!validPage(data,summary.through))throw Error('El aula devolvió una página de práctica inválida.');
        records=data.records;next=data.next;
      }
      if(!outer()||view.historyPending!==job)return;
      const s=current(), result={person,classId:link.classId,endpoint:link.endpoint,asOf:summary.asOf,through:summary.through,rows,series,records,next,page,stack};
      s.classroom.practiceViews=[result,...(s.classroom.practiceViews||[]).filter(v=>v.person!==person)].slice(0,3);
      view.practiceSeries=series;view.historyAttempted=account+'|'+(series||'');ctx.save();
      ctx.rerender();
    }catch(e){if(outer()&&view.historyPending===job)message('Consulta interrumpida. '+spanishError(e)+' Puedes volver a intentarlo o consultar la copia guardada en este dispositivo.');}
    finally{if(view.historyPending===job)view.historyPending=null;}
  }
  root.querySelector('#dose-server-refresh')?.addEventListener('click',()=>load('refresh'));
  root.querySelector('#dose-older')?.addEventListener('click',()=>load('older'));
  root.querySelector('#dose-newer')?.addEventListener('click',()=>load('newer'));
  if(view.historyAttempted!==key && (!saved || selected && selected!==saved.series || view.historyRefresh)){
    const action=view.historyRefresh?'refresh':'select';view.historyRefresh=false;void load(action);
  }
}
