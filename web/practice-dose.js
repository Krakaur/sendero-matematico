import {browserEnv, techContext, usageAdd, usageEnd, usageOpen, usageStart} from './usage.js';
import {profilesOfSeat} from './groups.js';

export function questionCounts(questions = []) {
  let answered = 0, attempts = 0, correct = 0;
  for (const q of questions) {
    const values = q.attempts || [];
    if (values.length) answered++;
    attempts += values.length;
    correct += values.filter(value => value === q.answer).length;
  }
  return {answered, attempts, correct};
}

export function projectCounts(session, game) {
  let answered = 0, attempts = 0, correct = 0;
  for (const item of session.records) {
    const checks = [...(item.checks || []), ...(item.verification?.checks || [])];
    const replies = game === 'mision' ? item.attempts : item.reasonAttempts;
    if (checks.length || replies.length) answered++;
    attempts += checks.length + replies.length;
    correct += checks.filter(c => c.correct).length;
    if (game === 'mision') correct += replies.filter(a => a.category === 'correct').length;
    else if (replies.length && ['done','verify'].includes(item.phase)) correct++;
  }
  return {answered, attempts, correct};
}

// The visible project clock stops at route, profile, and application visibility changes.
// Its checkpoints travel in the pending record so pauses survive normal reloads.
export function projectClock(version) {
  let previous = null;
  return function checkpoint(state, route, visible, now = performance.now()) {
    if (previous?.profile === state.profile) {
      const open = usageOpen(state.usage, previous.ref);
      if (open) open.activeMs = Math.min(86400000, (open.activeMs || 0) + Math.max(0, Math.round(now - previous.now)));
    }
    previous = null;
    for (const [game, session] of [['taller',state.workshop],['mision',state.mission]]) {
      for (const open of state.usage || []) {
        if (open.game === game && open.status === 'en-curso' && open.ref !== session?.id)
          usageEnd(open,{status:'abandonada', now:null});
      }
      if (!session) continue;
      let open = usageOpen(state.usage,session.id);
      if (!open && !session.completedAt && route === game && visible) {
        open = usageStart({version, profile:state.profile, ref:session.id, game, trail:'razonar',
          mode:game === 'mision' ? 'paquetes' : session.focus, level:session.level,
          context:techContext(browserEnv()), now:session.startedAt});
        open.activeMs = 0;
        state.usage = usageAdd(state.usage,open,state);
      }
      if (!open) continue;
      Object.assign(open,projectCounts(session,game));
      if (session.completedAt) {
        if (game === 'mision' && state.classroom?.includeProjects && open.schema === 'sendero.uso.v2') {
          const {enrollment, ...mission} = session;
          open.mission = structuredClone(mission);
        }
        usageEnd(open,{status:'terminada', now:session.completedAt});
      }
      else if (route === game && visible) previous = {profile:state.profile,ref:session.id,now};
    }
  };
}

export const GAME_LABELS = {camino:'Caminos', rio:'Río rápido', reto:'Reto de la semana', taller:'Taller de las ideas', mision:'Preparar paquetes', juntos:'Jugar juntos'};
export const trailNames = {bases:'El nido de los números', suma:'Sumas', resta:'Restas', multi:'Multiplicaciones', division:'Divisiones', tablas20:'Tablas hasta 20', razonar:'Problemas para pensar'};
export const modes = {carrera:'Carrera', exploracion:'A mi ritmo', tarea:'Tarea asignada', tiempo:'Por tiempo', meta:'A la meta', solo:'Individual', colocacion:'Colocación',
  all:'Ocho proyectos', balance:'Puente en equilibrio', sharing:'Cosecha compartida', array:'Vivero', fraction:'Picnic', measure:'Jardín', data:'Observatorio', pattern:'Luces', route:'Expedición',
  nestCollection:'Huevos para el nido', repairSharing:'Las cestas de la huerta', otherPartition:'Dos maneras de guardar semillas',
  paquetes:'Misión', coop:'Cooperación', race:'Carrera'};
export function practiceLabel(u) {
  if (u.game === 'camino') return [trailNames[u.trail],modes[u.mode]].join(' · ');
  if (u.game === 'rio' || u.game === 'juntos') return [GAME_LABELS[u.game],trailNames[u.trail],modes[u.mode]].join(' · ');
  return [GAME_LABELS[u.game],modes[u.mode]].join(' · ');
}

export function summarizePracticeUsage(records) {
  const observed = new Set(), groups = new Map();
  for (const u of records) {
    if (!GAME_LABELS[u.game] || !['terminada','abandonada'].includes(u.status)) continue;
    const id = JSON.stringify([u.profile ?? u.person, u.id]);
    if (observed.has(id)) continue;
    observed.add(id);
    const key = JSON.stringify([u.game,u.trail,u.mode,u.level]);
    let row = groups.get(key);
    if (!row) {
      row = {game:u.game, trail:u.trail, mode:u.mode, level:u.level, finished:0, abandoned:0, count:0, records:[],
        totals:{activeMs:0,answered:0,attempts:0,correct:0}, measured:{activeMs:0,answered:0,attempts:0,correct:0}};
      groups.set(key,row);
    }
    row.count++;
    row.records.push(u);
    row[u.status === 'terminada' ? 'finished' : 'abandoned']++;
    for (const field of Object.keys(row.totals)) if (Number.isFinite(u[field])) {
      row.totals[field] += u[field];
      row.measured[field]++;
    }
  }
  return [...groups.values()].sort((a,b) => practiceLabel(a).localeCompare(practiceLabel(b),'es') || (a.level || 0) - (b.level || 0));
}

export function usesModels(u) {
  return u.game === 'taller' || u.game === 'mision' || (u.game === 'juntos' && u.trail === 'razonar');
}

export function roundRate(u) {
  const count = usesModels(u) ? u.answered : u.attempts;
  return Number.isFinite(count) && u.activeMs > 0 ? count * 60000 / u.activeMs : null;
}

export function practicePeople(state, displayName) {
  const people = [], assigned = new Set();
  for (const seat of state.classroom?.students || []) {
    const profiles = profilesOfSeat(seat);
    if (!profiles.length && !seat.code) continue;
    profiles.forEach(id => assigned.add(id));
    people.push({id:seat.code || seat.id || seat.profile, name:seat.code ? (state.groupNames?.[seat.list] || 'Nº ' + seat.list) : displayName(state,seat.profile), profiles, seat});
  }
  for (const u of state.teacherUsage || []) if (!assigned.has(u.profile)) {
    people.push({id:u.profile,name:displayName(state,u.profile),profiles:[u.profile]});
    assigned.add(u.profile);
  }
  return people;
}

export function belongsToPerson(person,u) {
  if (!person?.profiles.includes(u.profile)) return false;
  const seat = person.seat;
  if (!seat) return true;
  const spans = (seat.previous || []).filter(link=>link.reason === 'same_child' && link.profile === u.profile);
  if (seat.profile === u.profile) spans.push({linkedAt:seat.linkedAt});
  return spans.some(span=>(!span.linkedAt || Date.parse(u.startedAt)>=Date.parse(span.linkedAt)) &&
    (!span.releasedAt || Date.parse(u.startedAt)<Date.parse(span.releasedAt)));
}
