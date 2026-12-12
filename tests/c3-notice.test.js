import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {NOTICE_VERSION,NOTICE_KEY,ACCEPTANCE,noticeAcknowledged,acknowledgeNotice} from '../web/research-notice.js';
import {LEGAL_VERSION,CONDICIONES,PRIVACIDAD} from '../web/legal-texts.js';
const store=()=>{const data=new Map();return {data,getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};};
test('new browser shows the terms',()=>assert.equal(noticeAcknowledged(store()),false));
test('acceptance records an adult accepting the terms, never research consent',()=>{
  const s=store();assert.equal(acknowledgeNotice(s,'2026-12-11T00:00:00Z'),true);assert.equal(noticeAcknowledged(s),true);
  const saved=JSON.parse(s.getItem(NOTICE_KEY));
  assert.deepEqual(saved,{version:NOTICE_VERSION,acknowledgement:ACCEPTANCE,by:'adult',at:'2026-12-11T00:00:00Z'});
  assert(!('consent' in saved)&&!('research' in saved));
});
test('the previous information-only notice is shown again as terms',()=>{const s=store();s.setItem(NOTICE_KEY,JSON.stringify({version:'2026-10-22.1',acknowledgement:'information_acknowledged'}));assert.equal(noticeAcknowledged(s),false);});
test('malformed or consent-like stored value cannot hide the terms',()=>{const s=store();s.setItem(NOTICE_KEY,'{bad');assert.equal(noticeAcknowledged(s),false);s.setItem(NOTICE_KEY,JSON.stringify({version:NOTICE_VERSION,consent:true}));assert.equal(noticeAcknowledged(s),false);s.setItem(NOTICE_KEY,JSON.stringify({version:NOTICE_VERSION,acknowledgement:ACCEPTANCE}));assert.equal(noticeAcknowledged(s),false,'acceptance without the adult declaration');});
test('blocked storage remains usable without claiming persistence',()=>{const s={getItem(){throw Error('blocked');},setItem(){throw Error('quota');}};assert.equal(noticeAcknowledged(s),false);assert.equal(acknowledgeNotice(s),false);});
test('the in-game texts match the local .txt files and are cached offline',async()=>{
  assert.equal(await readFile(new URL('../web/condiciones.txt',import.meta.url),'utf8'),CONDICIONES);
  assert.equal(await readFile(new URL('../web/privacidad.txt',import.meta.url),'utf8'),PRIVACIDAD);
  assert.match(CONDICIONES,new RegExp('Versión '+LEGAL_VERSION));assert.match(PRIVACIDAD,new RegExp('Versión '+LEGAL_VERSION));
  const sw=await readFile(new URL('../web/sw.js',import.meta.url),'utf8');
  for(const f of ['./legal-texts.js','./condiciones.txt','./privacidad.txt','./research-export.js'])assert(sw.includes(`"${f}"`),f);
});
test('the privacy notice states that names do not travel and research is separate',()=>{
  assert.match(PRIVACIDAD,/nombres de las niñas y los niños no se envían al servidor/);
  assert.match(PRIVACIDAD,/Ningún dato se usa para investigación por el hecho de jugar/);
  assert.match(CONDICIONES,/no inscribe a nadie en una investigación/);
});
test('on short screens the notice is compact so the accept button fits a 360×629 phone',async()=>{
  const css=await readFile(new URL('../web/research-notice.css',import.meta.url),'utf8');
  const rule=css.match(/@media\(max-height:700px\)\{(.*)\}\n?$/m);
  assert(rule,'falta la regla para pantallas bajas');
  assert.match(rule[1],/\.research-notice\{max-height:94dvh;padding:16px/);
  assert(!/position:sticky/.test(css),'el botón no debe tapar la casilla');
});
