import {profileList} from './profiles.js';

const animals=[['🐦','Colibrí'],['🐢','Tortuga'],['🦊','Zorro'],['🦋','Mariposa'],['🐟','Pez'],['🐇','Conejo'],['🦉','Búho'],['🦎','Lagartija'],['🐳','Ballena'],['🐸','Rana']];
const colors=[['azul','#dbeafe'],['rojo','#fee2e2'],['verde','#dcfce7'],['violeta','#ede9fe'],['naranja','#ffedd5'],['amarillo','#fef3c7']];
export function drawingCard(index) {
  if (!Number.isInteger(index)||index<0||index>=60) return '';
  const [icon,animal]=animals[index%animals.length], [color,bg]=colors[Math.floor(index/animals.length)];
  return `<span style="display:inline-block;border:2px solid currentColor;border-radius:.6em;padding:.3em .55em;background:${bg};color:#283443"><span aria-hidden="true">${icon}</span> ${animal} · ${color}</span>`;
}
export function localCards(storage) {
  return profileList(storage).filter(p=>p.role==='student').flatMap(p=>{
    try { const card=JSON.parse(storage.getItem('sendero.card.'+p.id));
      return card && drawingCard(card.drawing) ? [{profile:p,card}] : [];
    } catch {return [];}
  });
}
export function chooserHTML(storage,active,locked=false) {
  const cards=localCards(storage);
  if(!cards.length)return '';
  const buttons=cards.map(({profile,card})=>`<button type="button" class="secondary" data-choose-card="${encodeURIComponent(profile.id)}" aria-pressed="${!locked && active?.id===profile.id}">${drawingCard(card.drawing)} · Nº ${Number(card.list)}</button>`).join('');
  return `<section class="panel player-picker" aria-label="Tarjetas de este dispositivo"><h2>¿Quién va a jugar?</h2><p>Elige el dibujo de tu tarjeta.</p><div class="button-row">${buttons}<button class="soft-button" type="button" id="other-personal-card">Soy otro jugador</button></div><p role="status" id="personal-card-status"></p></section>`;
}
