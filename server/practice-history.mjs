import {USAGE_MODES,USAGE_TRAILS} from '../web/usage.js';
import {CARD_PERIODS} from './personal-cards.mjs';

const stamp="strftime('%Y-%m-%dT%H:%M:%fZ',json_extract(u.body,'$.startedAt'))";
const field = name => "json_extract(u.body,'$."+name+"')";
const keys=['game','trail','mode','level'];
const measures=['activeMs','answered','attempts','correct'];
const columns=keys.map(k=>field(k)+' AS '+k).join(',');
const pageSize=40;
const validId=s=>typeof s==='string' && /^[a-zA-Z0-9-]{1,80}$/.test(s);
const date=s=> typeof s==='string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(s) && Number.isFinite(Date.parse(s));
const natural=s=>typeof s==='string' && /^(0|[1-9]\d*)$/.test(s) && Number.isSafeInteger(Number(s));
const normalized=s=>"strftime('%Y-%m-%dT%H:%M:%fZ',"+s+")";

export async function practiceHistory({first,all,require},room,params,details) {
  const seat=params.get('seat'), profile=params.get('profile');
  require(Boolean(seat)!==Boolean(profile) && validId(seat||profile),400,'student');
  const allowed=details?['seat','profile','game','trail','mode','level','through','before','seq']:['seat','profile'];
  require([...params.keys()].every(k=>allowed.includes(k)&&params.getAll(k).length===1),400,'parameters');
  const access=seat ? await first("SELECT id,label,profile FROM access WHERE room=? AND id=? AND role='student'",room,seat) : null;
  if(seat) require(access,404,'seat');
  // Each record is selected once even if a legacy seat and a card reference the same device.
  const spans=seat ? `SELECT d.profile,${normalized('d.linked_at')} lo,${normalized('d.until_at')} hi FROM ${CARD_PERIODS} d JOIN card_people p ON p.room=d.room AND p.person=d.person WHERE p.room=?1 AND p.seat=?2 AND d.valid=1
  UNION ALL SELECT a.profile,(SELECT ${normalized('MAX(released_at)')} FROM seat_links l WHERE l.room=a.room AND l.code=a.label),NULL FROM access a WHERE a.room=?1 AND a.id=?2 AND a.profile IS NOT NULL AND NOT EXISTS(SELECT 1 FROM card_people p WHERE p.room=a.room AND p.seat=a.id)
  UNION ALL SELECT l.profile,(SELECT ${normalized('MAX(k.released_at)')} FROM seat_links k WHERE k.room=l.room AND k.code=l.code AND k.seq<l.seq),${normalized('l.released_at')} FROM seat_links l JOIN access a ON a.room=l.room AND a.label=l.code WHERE a.room=?1 AND a.id=?2 AND l.reason='same_child'` : 'SELECT ?2,NULL,NULL';
  const through=details?Number(params.get('through')):(await first('SELECT IFNULL(MAX(seq),0) n FROM use_records WHERE room=?',room)).n;
  if(details) require(natural(params.get('through')),400,'through');
  const common=`WITH spans(profile,lo,hi) AS MATERIALIZED (${spans}) SELECT `;
  const filter=` FROM use_records u WHERE u.room=?1 AND u.kind='uso' AND u.profile IN (SELECT profile FROM spans) AND u.seq<=?3
    AND EXISTS(SELECT 1 FROM spans s WHERE s.profile=u.profile AND (s.lo IS NULL OR ${stamp}>=s.lo) AND (s.hi IS NULL OR ${stamp}<s.hi))`;
  const args=[room,seat||profile,through];
  if(!details){
    const sql=common+columns+",COUNT(*) AS count,SUM("+field('status')+"='terminada') AS finished,"+
      measures.map(k=>'COALESCE(SUM('+field(k)+'),0) AS '+k+',COUNT('+field(k)+') AS '+k+'N').join(',')+
      filter+' GROUP BY '+keys.map(field).join(',');
    const result=await all(sql,...args);
    const rows=result.map(r=>({...Object.fromEntries(keys.map(k=>[k,r[k]])),count:r.count,finished:r.finished,abandoned:r.count-r.finished,
      totals:Object.fromEntries(measures.map(k=>[k,r[k]])),measured:Object.fromEntries(measures.map(k=>[k,r[k+'N']]))}));
    return {through,asOf:new Date().toISOString(),rows};
  }
  const game=params.get('game'),trail=params.get('trail'),mode=params.get('mode'),level=params.get('level'),before=params.get('before'),seq=params.get('seq');
  require(Object.hasOwn(USAGE_MODES,game)&&USAGE_TRAILS.includes(trail)&&USAGE_MODES[game].includes(mode)&&/^[0-4]$/.test(level),400,'series');
  require((before===null&&seq===null)||(date(before)&&natural(seq)&&Number(seq)>0),400,'cursor');
  args.push(game,trail,mode,+level);
  const selectSeries=keys.slice(0,3).map((k,i)=>field(k)+'=?'+(i+4)).join(' AND ')+" AND IFNULL("+field('level')+",0)=?7";
  // Each linked period seeks its own index range. Only candidate sequence numbers enter the merge.
  // Joining the whole class first would sort unrelated pupils' events at every page boundary.
  let perSpan="SELECT u.seq FROM use_records u INDEXED BY practice_series_time WHERE u.room=?1 AND u.profile=s.profile AND u.kind='uso' AND u.seq<=?3 AND "+selectSeries+
    " AND "+stamp+">=COALESCE(s.lo,'0000') AND "+stamp+"<COALESCE(s.hi,'9999-12-31T23:59:59.999Z')";
  if(before){perSpan+=' AND ('+stamp+',u.seq)<(?8,?9)';args.push(before,+seq);}
  perSpan+=' ORDER BY '+stamp+' DESC,u.seq DESC LIMIT '+(pageSize+1);
  const head=`WITH spans(profile,lo,hi) AS MATERIALIZED (${spans}),hits(seq) AS MATERIALIZED
    (SELECT DISTINCT e.value FROM spans s,json_each((SELECT json_group_array(seq) FROM (${perSpan}))) e) `;
  const detail=head+"SELECT u.seq,u.id,"+stamp+" AS startedAt,"+['status',...measures].map(k=>field(k)+' AS '+k).join(',')+
    " FROM hits h JOIN use_records u ON u.seq=h.seq ORDER BY "+stamp+" DESC,u.seq DESC LIMIT "+(pageSize+1);
  const found=await all(detail,...args);
  const records=found.slice(0,pageSize),last=records.at(-1);
  return {through,records,next:found.length>pageSize?{before:last.startedAt,seq:last.seq}:null};
}
