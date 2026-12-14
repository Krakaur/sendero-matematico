import {hasHistory,storedHistory} from './teacher-history.js';
import {TRAILS} from './core.js';
import {GAME_LABELS, belongsToPerson, practiceLabel, practicePeople, roundRate, summarizePracticeUsage, usesModels} from './practice-dose.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const number = n => n.toLocaleString('es-MX',{maximumFractionDigits:2});
const unit = (row, field, scale = 1) => row.measured[field] ? number(row.totals[field] / scale) +
  (row.measured[field] < row.count ? ' (' + row.measured[field] + '/' + row.count + ' partidas)' : '') : 'Sin dato';

const dateTime = new Intl.DateTimeFormat('es-MX',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});
const formatted = v => Number.isFinite(v) ? number(v) : 'Sin dato';
const rowKey = row => [row.game,row.trail,row.mode,row.level ?? ''].join('/');
const roundTitle = row => practiceLabel(row) + (row.level ? ' · N' + row.level : '');

function practiceTotals(rows, groupBy, labelFor, caption) {
  const groups = new Map();
  for (const row of rows) {
    const key = row[groupBy];
    const total = groups.get(key) || {count:0, finished:0, abandoned:0, measured:0, activeMs:0};
    total.count += row.count;
    total.finished += row.finished;
    total.abandoned += row.abandoned;
    total.measured += row.measured.activeMs;
    total.activeMs += row.totals.activeMs;
    groups.set(key, total);
  }
  if (!groups.size) return '';
  const ordered = [...groups].sort(([a],[b])=>labelFor(a).localeCompare(labelFor(b),'es'));
  const body = ordered.map(([key,total])=>{
    const minutes = total.measured ? number(total.activeMs / 60000) : 'Sin dato';
    const coverage = total.measured && total.measured < total.count
      ? '<small>Tiempo medido en '+total.measured+' de '+total.count+' partidas</small>' : '';
    return '<tr data-dose-'+groupBy+'="'+esc(key)+'"><th scope="row">'+esc(labelFor(key))+'</th><td>'+minutes+coverage+
      '</td><td>'+total.finished+'</td><td>'+total.abandoned+'</td></tr>';
  }).join('');
  return '<table class="dose-totals"><caption>'+caption+'</caption><thead><tr><th scope="col">'+(groupBy==='game'?'Juego':'Camino')+
    '</th><th scope="col">Minutos activos</th><th scope="col">Terminadas</th><th scope="col">Sin terminar</th></tr></thead><tbody>'+body+'</tbody></table>';
}

function timeline(samples, unitLabel) {
  const points = samples.filter(p => Number.isFinite(p.time) && p.rate !== null);
  if (!points.length) return '<p>Para mostrar la gráfica del ritmo hacen falta la fecha, el número de respuestas y el tiempo activo.</p>';
  const first = points[0].time, last = points.at(-1).time, high = Math.max(1,...points.map(p=>p.rate));
  const x = t => first === last ? 264 : 56 + (t-first) / (last-first) * 422;
  const y = n => 126 - n / high * 100;
  let path = '', join = false;
  for (const p of samples) {
    if (p.rate === null || !Number.isFinite(p.time)) { join = false; continue; }
    path += (join ? ' L' : ' M') + x(p.time) + ' ' + y(p.rate);
    join = true;
  }
  const axis = [0,high/2,high].map(n=>'<line x1="52" x2="484" y1="'+y(n)+'" y2="'+y(n)+'"/><text x="48" y="'+(y(n)+4)+'" text-anchor="end">'+formatted(n)+'</text>').join('');
  const marks = points.map(p=>'<circle cx="'+x(p.time)+'" cy="'+y(p.rate)+'" r="4.5"><title>'+esc(dateTime.format(p.time))+' · '+formatted(p.rate)+' '+unitLabel+'</title></circle>').join('');
  return '<figure class="dose-timeline"><figcaption>'+unitLabel+'</figcaption><svg viewBox="0 0 500 145" role="img" aria-label="Ritmo de las partidas por fecha de inicio">'+axis+
    (points.length>1?'<path d="'+path+'"/>':'')+marks+'</svg><div class="dose-axis"><time>'+esc(dateTime.format(first))+'</time>'+(first!==last?'<time>'+esc(dateTime.format(last))+'</time>':'')+'</div></figure>';
}

function roundHistory(rows, chosen) {
  if (!rows.length) return '';
  const row = rows.find(r=>rowKey(r)===chosen) || rows[0];
  const isModel = usesModels(row);
  const unitLabel = isModel ? 'Retos trabajados por minuto activo' : 'Respuestas por minuto activo';
  const samples = row.records.map(u=>({u,rate:roundRate(u),time:Date.parse(u.startedAt)}))
    .sort((a,b)=>(Number.isFinite(a.time)?a.time:Infinity)-(Number.isFinite(b.time)?b.time:Infinity));
  const options = rows.map(r=>'<option value="'+esc(rowKey(r))+'"'+(r===row?' selected':'')+'>'+esc(roundTitle(r))+'</option>').join('');
  const records = samples.slice().reverse().map(({u,rate,time})=>'<tr><th scope="row">'+(Number.isFinite(time)?esc(dateTime.format(time)):'Sin fecha')+'</th><td>'+ (row.level ?? 'Sin dato')+
    '</td><td>'+(u.status==='terminada'?'Terminada':'Incompleta')+'</td><td>'+formatted(u.answered)+'</td><td>'+formatted(u.correct)+' / '+formatted(u.attempts)+
    '</td><td>'+formatted(Number.isFinite(u.activeMs)?u.activeMs/1000:null)+'</td><td>'+formatted(rate)+'</td></tr>').join('');
  return '<section class="dose-rounds"><h3>Ritmo por partida</h3><label>Juego, modalidad y nivel<select id="aula-practice-series">'+options+'</select></label>'+
    '<p class="micro">'+(isModel?'Cada reto trabajado cuenta una vez al responder o comprobar el modelo. Los intentos incluyen comprobaciones y explicaciones.':'Cada respuesta cuenta, incluidos los reintentos. El ritmo se calcula con los segundos activos de esa partida.')+
    (row.game==='reto'?' Consulta el informe del Reto de la semana para ver la precisión y el ritmo de la modalidad jugada.':'')+'</p>'+timeline(samples,unitLabel)+
    '<div class="dose-table" role="region" aria-label="Partidas por fecha" tabindex="0"><table><caption>'+esc(roundTitle(row))+' · '+samples.length+' de '+row.count+' partidas</caption><thead><tr><th>Inicio</th><th>Nivel</th><th>Estado</th><th>Retos trabajados</th><th>Aciertos / intentos</th><th>Segundos activos</th><th>'+unitLabel+'</th></tr></thead><tbody>'+records+'</tbody></table></div></section>';
}

export function practiceDoseHTML(state, selected, displayName, chosenSeries) {
  const people = practicePeople(state,displayName);
  const student = people.find(p=>p.id === selected) || people[0];
  const records = (state.teacherUsage || []).filter(u=>belongsToPerson(student,u));
  const served=hasHistory(state), cache=student && storedHistory(state,student.id);
  const rows = served ? (cache?.rows||[]).map(r=>({...r,records:rowKey(r)===cache.series?cache.records.map(u=>({...u,game:r.game,trail:r.trail,level:r.level})):[]})) : summarizePracticeUsage(records);
  let status='';
  if(served){
    const local=globalThis.navigator?.onLine===false?'Sin conexión. ':'';
    status='<div class="dose-service"><p id="dose-load-status" role="status">'+local+(cache?'Resumen completo del aula al '+esc(dateTime.format(Date.parse(cache.asOf)))+'. El detalle muestra la página '+cache.page+' conservada en este equipo.':'Aún no hay una copia del historial de esta tarjeta en este equipo.')+'</p><button class="soft-button" id="dose-server-refresh">Consultar el servidor</button></div>';
  }else status='<p class="micro">Fuente: partidas recibidas y conservadas en este equipo. Las cifras abarcan la copia disponible.</p>';
  const paging=served&&cache?'<div class="button-row"><button id="dose-newer" class="soft-button" '+(cache.page>1?'':'disabled')+'>Más recientes</button><button id="dose-older" class="soft-button" '+(cache.next?'':'disabled')+'>Más antiguas</button></div>':'';
  const peak = Math.max(1,...rows.map(row=>row.totals.activeMs));
  const select = people.length ? '<label>Estudiante<select id="aula-practice-person">'+people.map(p=>
    '<option value="'+esc(p.id)+'"'+(p.id===student.id?' selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></label>' : '';
  const byGame = practiceTotals(rows,'game',key=>GAME_LABELS[key] || key,'Práctica total por juego');
  const byTrail = practiceTotals(rows.filter(row=>row.game==='camino'),'trail',key=>TRAILS[key]?.name || key,'Práctica en cada camino');
  const overview = byGame + (byTrail ? '<details class="dose-trails"><summary>Ver cada camino</summary>'+byTrail+'</details>' : '');
  const content = rows.length ? '<ul class="dose-bars" aria-label="Tiempo registrado por juego y nivel">'+rows.map(row=>{
    const title=practiceLabel(row)+(row.level?' · N'+row.level:'');
    return '<li><span>'+esc(title)+'</span>'+(row.measured.activeMs?'<meter min="0" max="'+peak+'" value="'+row.totals.activeMs+'" aria-label="Tiempo en '+esc(title)+'"></meter>':'<span></span>')+
      '<strong>'+unit(row,'activeMs',60000)+(row.measured.activeMs?' min':'')+'</strong></li>';
  }).join('')+'</ul><div class="dose-games">'+rows.map(row=>'<article><h4>'+esc(practiceLabel(row))+'</h4><p>Nivel '+(row.level ?? 'sin registrar')+'</p><dl>'+
    [['Partidas terminadas',row.finished],['Dejadas a medias',row.abandoned],['Retos respondidos',unit(row,'answered')],['Intentos',unit(row,'attempts')],['Aciertos',unit(row,'correct')],['Minutos observados',unit(row,'activeMs',60000)]]
    .map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join('')+'</dl></article>').join('')+'</div>'
    : (served&&!cache?'':'<p>Todavía no se han recibido partidas de este estudiante.</p>');
  return '<section class="aula-card" id="aula-practice"><div class="aula-head"><div><h2>Práctica por estudiante</h2><p>Partidas recibidas en todos los perfiles vinculados a la misma tarjeta.</p></div>'+select+'</div>'+status+overview+roundHistory(rows,chosenSeries)+paging+content+
    '<p class="micro">Los intentos cuentan respuestas y comprobaciones de modelos. Los minutos corresponden al tiempo observado por cada juego. En talleres y misiones se mide mientras la actividad está visible. «Sin dato» indica que el registro carece de esa medida.</p></section>';
}
