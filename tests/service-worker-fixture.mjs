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
function makeCaches(store, fetchAsset) {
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
        for (const r of requests) { const res = await fetchAsset(r); if (!res.ok) throw new TypeError('bad status'); fetched.push([key(r), res]); }
        for (const [k, v] of fetched) entries.set(k, v);
      },
      async keys() { return [...entries.keys()].map(url=>new Request(url)); },
    };
  };
  return { store, open, has: async (n) => store.has(n), keys: async () => [...store.keys()], delete: async (n) => store.delete(n) };
}
function boot({ store, net }) {
  const listeners = {}, posted = [], netLog = [];
  const fetchAsset = async request => {netLog.push({url:key(request),cache:request.cache});return net(key(request));};
  const caches = makeCaches(store, fetchAsset);
  let now=Date.now();
  class Clock extends Date {static now(){return now;}}
  class Req extends Request { constructor(input, init) { super(typeof input === 'string' ? new URL(input, BASE) : input, init); } }
  const client = { postMessage: (m) => posted.push(m) };
  const self = { registration:{scope:BASE}, location: new URL(BASE + 'sw.js'), addEventListener: (t, f) => (listeners[t] = f), skipWaiting: async () => {}, clients: { claim: async () => {}, matchAll: async () => [client] } };
  vm.runInNewContext(source, { self, caches, fetch:fetchAsset, Request: Req, Response, URL, console, setInterval, Date:Clock });
  const extendable = (extra = {}) => { const waits = []; return { ...extra, waitUntil: (p) => waits.push(p), done: () => Promise.all(waits).then(async () => { await new Promise((r) => setTimeout(r, 0)); await Promise.all(waits); }) }; };
  return {
    caches, posted, netLog, advance(ms){now+=ms;},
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


export {boot,ok,fill,read,key,CACHE,VERSION,FILES,OLD};
