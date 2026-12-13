import {validateReport} from './core.js';
import {sessionKey} from './assignments.js';
import {validWorkshop} from './workshop.js';
import {validateMultiplayerReport} from './multiplayer-records.js';
import {validateRoundReport} from './arcade.js';
import {validateUseReport} from './usage.js';

const lanes = [
  {url:'/reports', cursor:'reportCursor', key:'sessions'},
  {url:'/multiplayer', cap:'multiplayer', cursor:'multiplayerCursor', key:'multiplayer'},
  {url:'/rounds', cap:'rounds-v1', cursor:'roundCursor', key:'rounds'},
  {url:'/use', cap:'use-v1', cursor:'useCursor', key:'use'},
  {url:'/projects', cap:'projects', cursor:'projectCursor', key:'projects'}
];
function unpack(lane,data,link) {
  const reports=data.reports;
  if (!Array.isArray(reports)) throw Error('Informes no válidos en '+lane.url);
  if (lane.key==='sessions') {
    const sessions=reports.flatMap(r=>validateReport(r).sessions);
    const confirmedAt=Number.isFinite(Date.parse(data.confirmedAt))?data.confirmedAt:new Date().toISOString();
    return {sessions,teacherConfirmations:Object.fromEntries(sessions.map(s=>[sessionKey(s),{classId:link.classId,profile:s.profile,confirmedAt,source:data.confirmationSource==='server-read'?'server-read':'client-observed-server-read'}]))};
  }
  if (lane.key==='multiplayer') return {multiplayer:reports.flatMap(r=>validateMultiplayerReport(r).multiplayer)};
  if (lane.key==='rounds') return {rounds:reports.flatMap(r=>validateRoundReport(r).rounds)};
  if (lane.key==='use') {
    const checked=reports.map(r=>validateUseReport(r));
    return {use:{retos:checked.flatMap(r=>r.retos),usage:checked.flatMap(r=>r.usage)}};
  }
  if (reports.some(r=>typeof r.profile!=='string'||!Array.isArray(r.projects)||!r.projects.every(validWorkshop))) throw Error('Proyectos no válidos.');
  return {projects:reports};
}
export async function readTeacherPages(link,caps,request,onPage) {
  const out={};
  for (const lane of lanes) {
    if (lane.cap && !caps.includes(lane.cap)) continue;
    const paged=caps.includes('paged-reports')||['use','multiplayer','rounds'].includes(lane.key);
    const retosOnly=lane.key==='use'&&caps.includes('practice-history-v1');
    const field=retosOnly?'useRetoCursor':lane.cursor;
    let cursor=link[field] ?? (retosOnly?link.useCursor:0) ?? 0;
    for (;;) {
      const data=await request(lane.url+(paged?'?after='+cursor:'')+(retosOnly?'&retos=1':''));
      const page=unpack(lane,data,link);
      if (paged) {
        if (!Number.isSafeInteger(data.cursor)||data.cursor<cursor||(data.more===true&&data.cursor===cursor)) throw Error('El cursor no avanzó en '+lane.url);
        page[field]=data.cursor;
      }
      if (onPage) {
        if (data.reports.length || (paged && data.cursor!==cursor)) await onPage(page,lane.key);
      } else {
        if (page.use) {
          const uses=out.use??={usage:[],retos:[]};
          uses.usage.push(...page.use.usage); uses.retos.push(...page.use.retos);
        } else (out[lane.key]??=[]).push(...page[lane.key]);
        if(page.teacherConfirmations)Object.assign(out.teacherConfirmations??={},page.teacherConfirmations);
        if(paged)out[field]=page[field];
      }
      if (!paged||data.more!==true) break;
      cursor=data.cursor;
    }
  }
  return out;
}
