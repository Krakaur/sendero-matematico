import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
// C16 entry: the worker answers from one complete cache, installs atomically and
// keeps the previous complete version when a download fails. The real sw.js runs
// in a VM with an in-memory Cache API; no browser or network is involved.
const read = (file) => fs.readFileSync(new URL('../web/' + file, import.meta.url), 'utf8');
const source = read('sw.js');
const ORIGIN = 'https://sendero.test', BASE = ORIGIN + '/web/';
const CACHE_TEMPLATE = source.match(/const CACHE = `([^`]+)`/)[1];
const VERSION = source.match(/const VERSION = "([^"]+)"/)[1];
const CACHE = CACHE_TEMPLATE.replace('${VERSION}', VERSION);
const FILES = vm.runInNewContext(source.match(/const FILES = (\[[\s\S]*?\]);/)[1]);
const key = (input) => { const u = new URL(typeof input === 'string' ? input : input.url, BASE); return u.href; };
function makeCaches(store = new Map()) {
  const open = async (name) => {
    if (!store.has(name)) store.set(name, new Map());
    const entries = store.get(name);
    return {
      async match(request, options = {}) {
        const wanted = new URL(key(request)); if (options.ignoreSearch) wanted.search = '';
        for (const [k, v] of entries) { const u = new URL(k); if (options.ignoreSearch) u.search = ''; if (u.href === wanted.href) return v.clone(); }
        return undefined;
      },
      async addAll(requests) { // atomic, like the Cache API
        const fetched = [];
        for (const r of requests) { const res = await globalThis.__net(r); if (!res.ok) throw new TypeError('bad status'); fetched.push([key(r), res]); }
        for (const [k, v] of fetched) entries.set(k, v);
      },
      async keys() { return [...entries.keys()]; },
    };
  };
  return { store, open, has: async (n) => store.has(n), keys: async () => [...store.keys()], delete: async (n) => store.delete(n) };
}
function boot({ store, net }) {
  const listeners = {}, posted = [], netLog = [];
  const caches = makeCaches(store);
  globalThis.__net = async (request) => { netLog.push({ url: key(request), cache: request.cache }); return net(key(request)); };
  class Req extends Request { constructor(input, init) { super(typeof input === 'string' ? new URL(input, BASE) : input, init); } }
  const client = { postMessage: (m) => posted.push(m) };
  const self = { location: new URL(BASE + 'sw.js'), addEventListener: (t, f) => (listeners[t] = f), skipWaiting: async () => {}, clients: { claim: async () => {}, matchAll: async () => [client] } };
  vm.runInNewContext(source, { self, caches, fetch: (r) => globalThis.__net(r), Request: Req, Response, URL, console, setInterval, Date });
  const extendable = (extra = {}) => { const waits = []; return { ...extra, waitUntil: (p) => waits.push(p), done: () => Promise.all(waits).then(async () => { await new Promise((r) => setTimeout(r, 0)); await Promise.all(waits); }) }; };
  return {
    caches, posted, netLog,
    async install() { const e = extendable(); listeners.install(e); await e.done(); },
    async activate() { const e = extendable(); listeners.activate(e); await e.done(); },
    async message() { const e = extendable({ data: { type: 'GET_VERSION' }, source: client }); listeners.message(e); await e.done(); },
    async fetch(path, mode = 'no-cors') {
      let response; const request = { method: 'GET', url: new URL(path, BASE).href, mode };
      const e = extendable({ request, respondWith: (p) => { response = p; } });
      listeners.fetch(e); const r = await response; await e.done(); return r;
    },
  };
}
const ok = (tag) => (url) => new Response(`${tag} ${url}`, { status: 200 });
const fill = (store, name, tag) => store.set(name, new Map(FILES.map((f) => [key(f), new Response(`${tag} ${key(f)}`)])));
const OLD = 'sendero-0.0.1-previous';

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
  const realNow = Date.now; Date.now = () => realNow() + 60000;
  try { await w.fetch('./', 'navigate'); } finally { Date.now = realNow; }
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

test('C16 page reloads only into a newer version, on a safe moment, keeping typed text', () => {
  const app = read('app.js');
  const offline = app.slice(app.indexOf('async function offline()'), app.indexOf('window.addEventListener("storage"'));
  assert(offline.includes('newer(event.data.version, VERSION)'), 'An older worker serving a newer page never forces a reload');
  assert(!/event\.data\.version !== VERSION\)\{pendingFrontend/.test(offline));
  const safe = app.slice(app.indexOf('function applyFrontendWhenSafe()'), app.indexOf('document.addEventListener("visibilitychange"'));
  assert(safe.includes("['','#explorar','#logro','#acerca']"), 'Safe routes unchanged');
  assert(safe.includes('form:focus-within') && safe.includes('f.value!==f.defaultValue'), 'Focused or typed forms are preserved');
  assert(safe.indexOf('save()') < safe.indexOf('location.reload()'));
});

test('C16 legacy update page opens the normal link without asking the player', () => {
  const update = read('update.js'), page = read('actualizar.html');
  assert(update.includes("location.replace('./'"));
  assert(!/addEventListener\('click'|register\(/.test(update));
  assert(!/Reintentar|<button/.test(page));
});
