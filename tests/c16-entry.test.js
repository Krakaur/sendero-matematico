import test from 'node:test';
import assert from 'node:assert/strict';
import {watchOfflineStatus} from '../web/offline-status.js';
import {boot,ok,fill,read,key,CACHE,VERSION,FILES,OLD} from './service-worker-fixture.mjs';
import vm from 'node:vm';
test('C16 install stores every file atomically, revalidating instead of reloading', async () => {
  const w = boot({ store: new Map(), net: ok('new') });
  await w.install();
  assert.equal(w.caches.store.get(CACHE).size, new Set(FILES.map(key)).size);
  assert(w.netLog.every((r) => r.cache === 'no-cache'), 'Unchanged files can answer 304 from the HTTP cache');
});

test('C16 serves stored files without touching the network (warm stalled open)', async () => {
  const store = new Map(); fill(store, CACHE, 'new');
  const w = boot({ store, net: () => new Promise(() => {}) });
  for (const f of ['./', './app.js', './core.js', './style.css']) assert.match(await (await w.fetch(f, f === './' ? 'navigate' : 'cors')).text(), /^new /);
  assert.match(await (await w.fetch('./juntos.html?sala=ABC', 'navigate')).text(), /^new .*juntos\.html$/);
  assert.equal(w.netLog.length, 0);
});

test('C16 a failed download keeps the whole previous version, then completes and announces', async () => {
  const store = new Map(); fill(store, OLD, 'old');
  let partial = true;
  const w = boot({ store, net: (url) => partial && !/(index\.html|app\.js|sw\.js|\.css)$|\/web\/$/.test(url) ? Promise.reject(new TypeError('refused')) : ok('new')(url) });
  await w.install(); await w.activate();
  assert.equal(w.caches.store.get(CACHE)?.size || 0, 0, 'Nothing of the new version is stored');
  for (const f of ['./', './index.html', './app.js', './core.js', './style.css']) assert.match(await (await w.fetch(f, 'cors')).text(), /^old /, `${f} comes from the previous version`);
  await w.message();
  assert.equal(w.posted.at(-1).type, 'SENDER_VERSION');
  assert.equal(w.posted.at(-1).version, '0.0.1', 'The worker reports the version it actually serves');
  partial = false; w.posted.length = 0;
  await w.message(); // within the retry pause: still old, no download
  assert.match(await (await w.fetch('./app.js', 'cors')).text(), /^old /);
  w.advance(60000);
  await w.fetch('./', 'navigate');
  assert.match(await (await w.fetch('./app.js', 'cors')).text(), /^new /);
  assert(!w.caches.store.has(OLD), 'Previous version removed once the new one is complete');
  assert(w.posted.some((m) => m.version === VERSION), 'Open pages learn about the new version');
});

test('C16 first installation fails cleanly when a file cannot be downloaded', async () => {
  const w = boot({ store: new Map(), net: (url) => url.endsWith('core.js') ? Promise.reject(new TypeError('x')) : ok('new')(url) });
  await assert.rejects(w.install());
});

test('C16 activation removes older versions only when the new one is complete', async () => {
  const store = new Map(); fill(store, OLD, 'old');
  const w = boot({ store, net: ok('new') });
  await w.install(); await w.activate();
  assert.deepEqual([...store.keys()], [CACHE]);
  assert(w.posted.some((m) => m.type === 'SENDER_VERSION' && m.version === VERSION));
});

test('C16 page reloads only into a newer complete version, on a safe moment, keeping typed text',async()=>{
  const app=read('app.js');
  const section=(begin,end)=>{const a=app.indexOf(begin),b=app.indexOf(end,a+begin.length);assert(a>=0 && b>a);return app.slice(a,b);};
  const safe=section('function applyFrontendWhenSafe()','document.addEventListener("visibilitychange"');
  const offline=section('async function offline()','window.addEventListener("storage"');
  const actions=[],listeners={},fields=[],badge={};
  const controller={postMessage:m=>assert.equal(m.type,'GET_VERSION')};
  let focused=false, retry=null;
  const workers={controller,ready:Promise.resolve(),addEventListener:(type,f)=>{listeners[type]=f;},
    register:async()=>({update:async()=>{}})};
  const ctx={bundled:false,navigator:{serviceWorker:workers},VERSION,watchOfflineStatus,$:()=>badge,
    pendingFrontend:false,portableBusy:false,localConflict:false,activeProfile:true,storageOK:true,
    document:{querySelector:()=>focused,querySelectorAll:()=>fields},location:{hash:'#explorar',reload:()=>actions.push('reload')},
    flushReflection:()=>actions.push('flush'),stopTimer:saveClock=>actions.push('stop:'+saveClock),save:()=>actions.push('save'),
    setInterval:f=>{retry=f;return 1;}};
  await vm.runInNewContext(safe+'\n'+offline+'\noffline()',ctx);
  const announce=(version,stored=true)=>listeners.message({source:controller,data:{type:'SENDER_VERSION',version,cacheName:stored?'sendero-'+version+'-copia':null}});
  const newer=(Number(VERSION.split('.')[0])+1)+'.0.0';
  await announce('0.0.1');await announce(VERSION);await announce(newer,false);
  assert.equal(ctx.pendingFrontend,false);assert.equal(retry,null);assert.deepEqual(actions,[]);
  ctx.location.hash='#jugar';await announce(newer);
  assert.equal(ctx.pendingFrontend,true);assert.equal(badge.textContent,'Lista sin conexión');assert.deepEqual(actions,[]);
  ctx.location.hash='#explorar';focused=true;retry();assert.deepEqual(actions,[]);
  focused=false;fields.push({type:'text',value:'nota a medio escribir',defaultValue:''});retry();
  assert.equal(fields[0].value,'nota a medio escribir');assert.deepEqual(actions,[]);
  fields[0].defaultValue=fields[0].value;
  ctx.portableBusy=true;retry();ctx.portableBusy=false;ctx.localConflict=true;retry();ctx.localConflict=false;
  assert.deepEqual(actions,[]);
  ctx.storageOK=false;retry();assert.deepEqual(actions,['flush','stop:true','save']);
  actions.length=0;ctx.storageOK=true;retry();assert.deepEqual(actions,['flush','stop:true','save','reload']);
});

test('C16 legacy update page opens the normal link without asking the player', () => {
  const update = read('update.js'), page = read('actualizar.html');
  assert(update.includes("location.replace('./'"));
  assert(!/addEventListener\('click'|register\(/.test(update));
  assert(!/Reintentar|<button/.test(page));
});
