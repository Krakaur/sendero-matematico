import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {watchOfflineStatus} from '../web/offline-status.js';
const read = name => readFileSync(new URL('../web/'+name,import.meta.url),'utf8');

test('The offline indicator checks the worker cache and the complete local module graph is cached',()=>{
  const worker=read('sw.js');
  const files=new Set([...worker.match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/"\.\/([^"]*)"/g)].map(m=>m[1]));
  for(const file of files) if(file) assert(existsSync(new URL('../web/'+file,import.meta.url)),file+' missing');
  const pending=['app.js','together.js','investigacion.js','hojas.js'];
  const visited=new Set();
  while(pending.length){
    const file=pending.pop();if(visited.has(file))continue;visited.add(file);
    assert(files.has(file),file+' unavailable offline');
    for(const dependency of read(file).matchAll(/(?:from\s*|import\s*)["']\.\/([^"']+)["']/g)) pending.push(dependency[1]);
  }
  for(const stylesheet of read('index.html').matchAll(/rel="stylesheet" href="\.\/([^"]+)"/g)) assert(files.has(stylesheet[1]),'Uncached stylesheet '+stylesheet[1]);
  for(const image of read('race-art.js').matchAll(/(?:src|href)="\.\/(assets\/[^"`]+)"/g))assert(files.has(image[1]),'Uncached illustration '+image[1]);
  for(const image of read('race-world.css').matchAll(/url\(['"]\.\/(assets\/[^'"]+)['"]\)/g))assert(files.has(image[1]),'Uncached sprite '+image[1]);
});

test('el Worker anuncia la caché que sirve tras instalación, precarga fallida, recuperación y pérdida de almacenamiento',async()=>{
  const root='https://escuela.example/sendero/',entry=new URL('./index.html',root).href;
  const listeners={},messages=[],snapshots=new Map();let online=false;
  const address=r=>new URL(typeof r==='string'?r:r.url,root).href;
  const cache=(name)=>{
    if(!snapshots.has(name))snapshots.set(name,new Map());
    const files=snapshots.get(name);
    return {keys:async()=>[...files.keys()].map(url=>({url})),match:async r=>files.get(address(r)),
      addAll:async requests=>{if(!online)throw Error('sin conexión');for(const r of requests)files.set(address(r),name);}};
  };
  const caches={has:async n=>snapshots.has(n),open:async n=>cache(n),keys:async()=>[...snapshots.keys()],delete:async n=>snapshots.delete(n)};
  const source={postMessage:m=>messages.push({...m})};
  const self={registration:{scope:root},location:{origin:new URL(root).origin},
    clients:{matchAll:async()=>[source],claim:async()=>{}},skipWaiting:async()=>{},
    addEventListener:(kind,listener)=>{listeners[kind]=listener;}};
  const harness={self,caches,URL,Request:class {constructor(path){this.url=address(path);}},
    fetch:async()=>{throw Error('fuera de red');},Response};
  runInNewContext(read('sw.js'),harness);
  async function dispatch(type,extra={}){
    const waits=[];let response;
    listeners[type]({...extra,waitUntil:p=>waits.push(p),respondWith:p=>{response=p;}});
    await Promise.all(waits);return response;
  }
  async function status(){await dispatch('message',{data:{type:'GET_VERSION'},source});return messages.at(-1);}
  const navigate=()=>dispatch('fetch',{request:{method:'GET',mode:'navigate',url:entry}});
  await assert.rejects(dispatch('install'),/sin conexión/);
  assert.equal((await status()).cacheName,null);
  const [target]=snapshots.keys(),previous='sendero-0.32.1-taller';
  snapshots.set(previous,new Map([[entry,previous]]));
  await dispatch('install');await dispatch('activate');
  assert.equal(messages.at(-1).cacheName,previous);
  assert.deepEqual(await status(),{type:'SENDER_VERSION',version:'0.32.1',cacheName:previous});
  assert.equal(await navigate(),previous);
  online=true;await dispatch('install');await dispatch('activate');
  const current=await status();assert.equal(current.cacheName,target);assert.equal(await navigate(),target);
  assert.equal(snapshots.get(target).get(address('./bases.js')),target);
  assert.equal(snapshots.get(target).get(address('./offline-status.js')),target);
  // Partial current cache must not be chosen merely because index.html remains.
  online=false;snapshots.get(target).delete(address('./bases.js'));
  snapshots.set(previous,new Map([[entry,previous]]));
  assert.equal((await status()).cacheName,previous);assert.equal(await navigate(),previous);
  snapshots.delete(previous);assert.equal((await status()).cacheName,null);
});

test('la página sólo acepta informe del controlador actual y comprende el anuncio anterior sin crear cachés',async()=>{
  const listeners={},sent=[],updates=[],href='https://escuela.example/sendero/progreso';
  const first={postMessage:m=>sent.push(m.type)},next={postMessage:m=>sent.push(m.type)};
  const workers={controller:first,addEventListener:(k,f)=>{listeners[k]=f;}};
  const storage={keys:async()=>['sendero-0.31.0-completa','sendero-0.32.1-vacia','sendero-0.32.1-previa'],
    match:async(url,{cacheName})=>url.href.endsWith('/sendero/index.html') && cacheName==='sendero-0.32.1-previa'};
  watchOfflineStatus(workers,v=>updates.push(v),{cacheStorage:storage,pageURL:href});
  assert.deepEqual(sent,['GET_VERSION']);assert.equal(updates.at(-1).ready,false);
  const emit=(source,version,extra={})=>listeners.message({source,data:{type:'SENDER_VERSION',version,...extra}});
  await emit(first,'0.32.1');assert.equal(updates.at(-1).ready,true);
  await emit(first,'0.30.0');assert.equal(updates.at(-1).ready,false);
  await emit(first,'0.32.1',{cacheName:null});assert.equal(updates.at(-1).ready,false);
  let release;storage.keys=()=>new Promise(resolve=>{release=resolve;});
  const delayed=emit(first,'0.32.1');workers.controller=next;listeners.controllerchange();
  await emit(next,'0.33.0',{cacheName:'sendero-0.33.0-version-nueva'});
  release(['sendero-0.32.1-previa']);await delayed;
  await emit(first,'0.32.1',{cacheName:null});
  assert.deepEqual(updates.at(-1),{ready:true,version:'0.33.0'});
});
