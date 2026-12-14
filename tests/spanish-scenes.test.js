import test from 'node:test';
import assert from 'node:assert/strict';
import {BANK_ITEMS, optionText, validBankQuestion} from '../web/bank.js';
import {markWording, questionText} from '../web/spanish-ui.js';
import {basesSpeech, basesDrawingHTML} from '../web/bases.js';

function item(id) {
  const q=structuredClone(BANK_ITEMS.find(row=>row.id===id));
  return {...q,bankId:id,bankVersion:q.contentVersion||'0.3.0',attempts:[]};
}

test('La pista de una salida de personas corresponde a lo que hicieron los equipos',()=>{
  const q=item('dos_pasos-7-L3-01');
  const original=q.hintText;
  markWording(q);
  assert.match(questionText(q,'hintText'),/personas de todos los equipos.*quienes se retiraron/);
  assert.equal(q.hintText,original);
  assert(validBankQuestion(q));
  for(const other of [{done:true},{hint:true},{attempts:[q.answer]}]){
    const old={...item(q.bankId),...other};
    markWording(old);
    assert.equal(questionText(old,'hintText'),original);
  }
});

test('Elegir una lancha conserva el resto y un reporte anterior conserva el texto que vio el alumno',()=>{
  const q=item('v05-residuo-3-L3-05');
  const historic={...q,wordingRevision:'es-MX-r21'};
  assert.match(questionText(historic,'explanation'),/Faltan 3 personas/);
  markWording(q);
  assert.match(questionText(q,'explanation'),/3 personas sin lugar/);
  assert(validBankQuestion(q));
  const frac=item('v05-fraccion-3-L4-02');
  const wrong=frac.options.find(n=>frac.labels[n]==='9/11');
  assert.equal(optionText(frac,wrong),'9/11');
  markWording(frac);
  assert.equal(optionText(frac,wrong),'9/11 (nueve onceavos)');
  assert.notEqual(frac.answer,wrong);
});

test('Nido permite contar de oído y ubicar el hueco en el mismo lugar que en la pantalla',()=>{
  const q={kind:'contar',level:1,a:3,b:0,answer:3};
  assert.equal((basesSpeech(q).match(/\. semilla/g)||[]).length,3);
  assert(basesDrawingHTML(q).includes(basesSpeech(q)));
  const sequence={kind:'antes',level:1,a:2,b:1,answer:1};
  assert(basesDrawingHTML(sequence).includes('espacio vacío, 2, 3, 4'));
});
