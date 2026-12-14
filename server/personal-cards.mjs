import {newJoinCode, joinCodeHash, JOIN_TTL_MS} from '../web/join-code.js';
import {validProfileId} from '../web/groups.js';
import {researchEvidence} from './research-evidence.mjs';

export const CARD_PERIODS='card_membership_periods';
export async function cardAccess({all},id) {
  const rows=await all(`SELECT a.until_at AS retired,p.linked_at AS start,p.until_at AS end FROM ${CARD_PERIODS} a JOIN ${CARD_PERIODS} p ON p.room=a.room AND p.person=a.person AND p.profile=a.profile AND p.valid=1 AND p.linked_at<=a.linked_at WHERE a.device=? AND a.valid=1 ORDER BY p.linked_at`,id);
  return {current:!!rows.length && !rows[0].retired,periods:rows.map(r=>({start:r.start,end:r.end}))};
}
const epoch = '1970-01-01T00:00:00.000Z';
const utc = () => new Date().toISOString();

// Return only the latest valid device as current. The others retain individual validity intervals.
export async function personalRoster({all}, room) {
  const people = await all("SELECT p.seat,p.person,p.drawing,d.profile,d.linked_at,d.until_at,(SELECT body FROM enrollments e WHERE e.room=p.room AND e.profile=d.profile) AS enrollment FROM card_people p LEFT JOIN card_membership_periods d ON d.room=p.room AND d.person=p.person AND d.valid=1 WHERE p.room=? ORDER BY d.linked_at,d.device",room);
  const seats = new Map();
  for (const row of people) {
    if (!seats.has(row.seat)) seats.set(row.seat,{drawing:row.drawing,profile:null,previous:[],linkedAt:null});
    const s=seats.get(row.seat);
    if (row.profile && row.until_at) s.previous.push({profile:row.profile,reason:'same_child',linkedAt:row.linked_at,releasedAt:row.until_at});
    else if (row.profile) {s.profile=row.profile;s.linkedAt=row.linked_at;s.enrollment=row.enrollment?JSON.parse(row.enrollment):null;}
  }
  return seats;
}

export async function issueCard(ctx, room, id) {
  const {first,all,batch,stmt,require,token}=ctx;
  const seat=await first("SELECT id,label AS person,list_number AS list,profile FROM access WHERE room=? AND id=? AND role='student' AND label IS NOT NULL",room,id);
  require(seat,404,'seat');
  const existing=await first("SELECT drawing FROM card_people WHERE room=? AND seat=?",room,id);
  const taken=existing ? [] : await all("SELECT drawing FROM card_people WHERE room=?",room);
  const used=new Set(taken.map(r=>r.drawing));
  const drawing=existing?.drawing ?? Array.from({length:60},(_,i)=>(i+seat.list-1)%60).find(i=>!used.has(i));
  require(Number.isInteger(drawing),409,'class_limit');
  const device=crypto.randomUUID(),code=newJoinCode(),expires=Date.now()+JOIN_TTL_MS;
  const queries=[
    stmt("INSERT INTO card_people(room,person,seat,drawing) VALUES(?,?,?,?) ON CONFLICT(room,person) DO NOTHING",room,seat.person,id,drawing),
    stmt("DELETE FROM access WHERE room=? AND id IN (SELECT device FROM card_issues WHERE room=? AND person=?)",room,room,seat.person),
    stmt("INSERT INTO access(hash,id,room,role) VALUES(?,?,?,'student')",'pending:'+token().slice(0,32),device,room),
    stmt("INSERT INTO card_issues(room,person,device) VALUES(?,?,?) ON CONFLICT(room,person) DO UPDATE SET device=excluded.device",room,seat.person,device),
    stmt("INSERT INTO join_codes(hash,access_id,room,expires_at) VALUES(?,?,?,?)",await joinCodeHash(code),device,room,expires)
  ];
  if (seat.profile && !existing) queries.push(stmt("INSERT INTO card_devices(room,person,device,profile,linked_at) VALUES(?,?,?,?,?)",room,seat.person,id,seat.profile,epoch));
  await batch(queries);
  const confirmed=await first("SELECT drawing FROM card_people WHERE room=? AND seat=?",room,id);
  return {person:seat.person,list:seat.list,drawing:confirmed.drawing,code,expiresAt:new Date(expires).toISOString()};
}

export async function redeemPersonal(ctx, issue, profile, codeHash, endpoint) {
  const {first,batch,stmt,require,token,digest}=ctx;
  require(validProfileId(profile),400,'personal_profile');
  const taken=`EXISTS(SELECT 1 FROM ${CARD_PERIODS} d WHERE d.room=? AND d.profile=? AND d.valid=1 AND (d.person!=? OR d.until_at IS NULL)) OR EXISTS(SELECT 1 FROM access a WHERE a.room=? AND a.profile=? AND NOT EXISTS(SELECT 1 FROM ${CARD_PERIODS} d WHERE d.device=a.id) AND NOT EXISTS(SELECT 1 FROM card_people p WHERE p.seat=a.id))`;
  const ownership=[issue.room,profile,issue.person,issue.room,profile];
  require(!(await first('SELECT 1 WHERE '+taken,...ownership)),409,'profile_already_linked');
  const secret=token(),hash=await digest(secret),at=utc();
  // A competing reissue/canje must never close a valid device interval.
  const ok="EXISTS(SELECT 1 FROM card_issues i JOIN join_codes j ON j.access_id=i.device WHERE i.room=? AND i.device=? AND j.hash=? AND j.expires_at>?)";
  const condition=[issue.room,issue.device,codeHash,Date.now()];
  const res=await batch([
    stmt("UPDATE access SET hash=?,profile=? WHERE room=? AND id=? AND hash LIKE 'pending:%' AND "+ok+" AND NOT ("+taken+")",hash,profile,issue.room,issue.device,...condition,...ownership),
    stmt("INSERT INTO card_device_history(room,person,device,profile,linked_at,until_at,valid) SELECT room,person,device,profile,linked_at,until_at,valid FROM card_devices WHERE room=? AND profile=? AND valid=1 AND until_at IS NOT NULL AND EXISTS(SELECT 1 FROM access WHERE hash=?)",issue.room,profile,hash),
    stmt("UPDATE card_devices SET until_at=? WHERE room=? AND person=? AND until_at IS NULL AND valid=1 AND EXISTS(SELECT 1 FROM access WHERE hash=?)",at,issue.room,issue.person,hash),
    stmt("INSERT INTO card_devices(room,person,device,profile,linked_at) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM access WHERE hash=?) ON CONFLICT(room,profile) DO UPDATE SET person=excluded.person,device=excluded.device,linked_at=excluded.linked_at,until_at=NULL,valid=1 WHERE card_devices.valid=0 OR (card_devices.person=excluded.person AND card_devices.until_at IS NOT NULL) RETURNING device",issue.room,issue.person,issue.device,profile,at,hash),
    stmt("DELETE FROM card_issues WHERE device=? AND EXISTS(SELECT 1 FROM access WHERE hash=?)",issue.device,hash),
    stmt("DELETE FROM join_codes WHERE hash=? AND EXISTS(SELECT 1 FROM access WHERE hash=?)",codeHash,hash)
  ]);
  require(res[0].meta.changes===1 && res[3].results[0]?.device===issue.device,404,'join_code');
  return {schema:'sendero.invitation.v1',role:'student',classId:issue.room,token:secret,endpoint,cardAccess:await cardAccess(ctx,issue.device),person:issue.person,drawing:issue.drawing,list:issue.list};
}

export async function releaseCard(ctx,room,seat,reason) {
  const {batch,stmt}=ctx;
  const at=utc();
  // Wrong-person data is excluded even if uploaded before the correction.
  const updates=[
    stmt("DELETE FROM access WHERE id IN(SELECT device FROM card_issues WHERE room=? AND person=?)",room,seat.label),
    stmt("DELETE FROM card_issues WHERE room=? AND person=?",room,seat.label)
  ];
  if (reason!=='same_child') {
    // For a legacy seat the anchor doubles as its credential; preserve the numbered row.
    updates.push(stmt("DELETE FROM access WHERE id!=? AND id IN(SELECT device FROM card_devices WHERE room=? AND person=? AND until_at IS NULL AND valid=1)",seat.id,room,seat.label),
      stmt("UPDATE card_devices SET valid=0,until_at=? WHERE room=? AND person=? AND until_at IS NULL AND valid=1",at,room,seat.label),
      stmt("UPDATE research_studies SET revision=revision+1 WHERE room=?",room));
  }
  await batch(updates);
}

// The investigator receives only the explicitly approved game data. Actor names, notes, credentials,
// profile IDs, school details and exact timestamps stay out of the research payload.
const sources=['use','sessions','rounds','projects','multiplayer'];
const table={use:'use_records',sessions:'sessions',rounds:'rounds',projects:'projects',multiplayer:'multiplayer'};
export async function researchPage(ctx,hash,url) {
  const {require,all,first}=ctx;
  const study=await first("SELECT room,folio,revision FROM research_studies WHERE key_hash=?",hash);
  require(study,401,'unauthorized');
  const source=url.searchParams.get('source')||'use',after=Number(url.searchParams.get('after')||0);
  require(sources.includes(source)&&Number.isSafeInteger(after)&&after>=0,400,'cursor');
  const requestedRevision=url.searchParams.get('revision');
  require(requestedRevision===null||String(study.revision)===requestedRevision,409,'consent_changed');
  const date="julianday(coalesce(json_extract(r.body,'$.startedAt'),json_extract(r.body,'$.createdAt'),json_extract(r.body,'$.completedAt'),json_extract(r.body,'$.finishedAt')))";
  // Report the currently approved codes, including those without records. The same revision
  // constrains this query and the page of observations; exact permission instants stay private.
  const opening = source === 'use' && after === 0;
  const periods = opening ? await all(`SELECT g.person, date(g.valid_from) AS "from" FROM research_grants g
    JOIN research_studies s ON s.room=g.room WHERE s.key_hash=? AND s.revision=? ORDER BY g.person`,hash,study.revision) : null;
  const rows=await all(`SELECT r.seq,r.id AS record_id,r.profile,r.body,d.person,${source==='use'?'r.kind':"'' AS kind"} FROM ${table[source]} r JOIN ${CARD_PERIODS} d ON d.room=r.room AND d.profile=r.profile AND d.valid=1 JOIN research_grants g ON g.room=d.room AND g.person=d.person JOIN research_studies s ON s.room=g.room AND s.key_hash=? AND s.revision=? WHERE r.room=? AND r.seq>? AND ${date} >= julianday(d.linked_at) AND (d.until_at IS NULL OR ${date}<julianday(d.until_at)) AND ${date}>=julianday(g.valid_from) ORDER BY r.seq LIMIT 21`,hash,study.revision,study.room,after);
  const page=rows.slice(0,20), index=sources.indexOf(source);
  const next=rows.length>20?{source,after:page.at(-1).seq}:index+1<sources.length?{source:sources[index+1],after:0}:null;
  if(next)next.revision=study.revision;
  else require(await first("SELECT 1 FROM research_studies WHERE room=? AND key_hash=? AND revision=?",study.room,hash,study.revision),409,'consent_changed');
  return {schema:'sendero.research-channel.v1',study:study.folio,revision:study.revision,...(opening ? {periods,asOf:new Date().toISOString().slice(0,10)} : {}),rows:page.map(row=>researchEvidence(row,source)),next};
}

export async function studySettings(ctx,room,data) {
  const {first,all,batch,stmt,require,token,digest}=ctx;
  const previous=await first("SELECT folio,revision FROM research_studies WHERE room=?",room);
  const roster=await all("SELECT p.person,a.list_number AS list FROM card_people p JOIN access a ON a.id=p.seat WHERE p.room=?",room);
  if(data===null) {
    const grants=await all("SELECT a.list_number AS list FROM research_grants g JOIN card_people p ON p.room=g.room AND p.person=g.person JOIN access a ON a.id=p.seat WHERE g.room=? ORDER BY list",room);
    return {study:previous?.folio||'',lists:grants.map(g=>g.list),revision:previous?.revision??null};
  }
  require(typeof data.study==='string' && /^[\p{L}\p{N} _.-]{2,80}$/u.test(data.study) && Array.isArray(data.lists) && data.lists.length<=60 && data.lists.every(n=>Number.isInteger(n)&&roster.some(p=>p.list===n)) && (data.lists.length===0||data.attest===true),400,'study_or_card');
  require(!previous||previous.folio===data.study,409,'study_in_use');
  const people=[...new Set(data.lists.map(n=>roster.find(p=>p.list===n).person))],now=utc();
  const key=!previous || data.rotate===true ? token():null;
  require(!previous||data.revision===previous.revision,409,'consent_changed');
  const change=crypto.randomUUID(), queries=[], match="EXISTS(SELECT 1 FROM research_studies WHERE room=? AND change_id=?)";
  if(!previous)queries.push(stmt("INSERT INTO research_studies(room,folio,key_hash,revision,change_id) VALUES(?,?,?,1,?) ON CONFLICT(room) DO NOTHING",room,data.study,await digest(key),change));
  else queries.push(stmt("UPDATE research_studies SET revision=revision+1,key_hash=coalesce(?,key_hash),change_id=? WHERE room=? AND revision=?",key?await digest(key):null,change,room,previous.revision));
  queries.push(stmt("DELETE FROM research_grants WHERE room=? AND person NOT IN (SELECT value FROM json_each(?)) AND "+match,room,JSON.stringify(people),room,change));
  for(const person of people)queries.push(stmt("INSERT INTO research_grants(room,person,valid_from) SELECT ?,?,? WHERE "+match+" ON CONFLICT(room,person) DO NOTHING",room,person,now,room,change));
  const results=await batch(queries);
  require(results[0].meta.changes===1,409,'consent_changed');
  return {study:data.study,lists:[...new Set(data.lists)],revision:(previous?.revision||0)+1,...(key?{key}:{})};
}
