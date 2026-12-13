import { makeQuestion, arithmeticOptions, operate } from './core.js';
import { makeBasesQuestion } from './bases.js';
// Los repasos y la rotación de problemas del nivel elegido conservan su propia memoria.
export function practiceContext(profile, level) {
  if (!level) return profile;
  return profile.levelPractice ??= {};
}
export function racePracticeHistory(sessions, level) {
  return sessions.filter(s => (s.practiceLevel ?? null) === (level ?? null));
}
export function rememberPractice(profile,trail,q){
  if(trail==='razonar'||trail==='bases')return;
  const memory=profile.practiceMemory??={}, track=memory[trail]??={step:0,facts:{}};
  const step=++track.step,key=`${q.a}:${q.b}`,old=track.facts[key];
  const ok=q.attempts.length===1&&q.attempts[0]===q.answer&&!q.hint;
  const success=ok?Math.min(5,(old?.success??0)+1):0;
  track.facts[key]={a:q.a,b:q.b,level:q.level,success,due:step+(ok?[3,5,10,20,35,60][success]:2)};
}
export function practiceQuestion(profile,trail,level,rng=Math.random,previous=null){
  // C26: en «Bases» no hay repaso por hechos; se evita repetir el tipo de reto anterior.
  if(trail==='bases')return makeBasesQuestion(level,rng,previous?.kind);
  const q=makeQuestion(trail,level,rng),track=profile.practiceMemory?.[trail];
  if(!track||rng()>.65)return q;
  const due=Object.values(track.facts).filter(f=>f.level===level&&f.due<=track.step).sort((a,b)=>a.due-b.due)[0];
  if(!due)return q;
  q.a=due.a;q.b=due.b;q.answer=operate(trail,q.a,q.b);
  q.options=arithmeticOptions(trail,q.a,q.b,q.answer,rng);
  q.review=true;return q;
}
