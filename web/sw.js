const VERSION = "0.33.4";
const CACHE = `sendero-${VERSION}-panel-docente-c29-r1-b5-textos-r2-caminos-r1`;
const FILES = [
  "./interfaz-es-comun.js", "./interfaz-html.js", "./interfaz-es-alumno.js", "./interfaz-es-juegos.js", "./interfaz-es-aula.js", "./interfaz-es-conjunto.js", "./interfaz-es-estudio.js", "./interfaz-es-paginas.js", "./interfaz-estatica.js",
  "./classroom-display.css", "./workshop-language.js", "./spanish-catalog.js", "./spanish-error.js", "./spanish-ui.js", "./spanish-scenes.js", "./assets/aula/naranja.webp",
  "./assets/aula/frijol.webp", "./assets/aula/mango.webp", "./assets/aula/lapiz.webp", "./assets/aula/huevo.webp", "./assets/aula/planta.webp", "./assets/aula/silla.webp", "./assets/aula/maceta.webp", "./assets/aula/cesta.webp", "./assets/aula/estuche.webp", "./assets/aula/gallina.webp",
  "./game-orientation.js",
  "./offline-status.js",
  "./teacher-pages.js", "./teacher-history.js", "./practice-dose.js", "./practice-dose-view.js",
  "./personal-card.js",
  "./investigacion.html",
  "./investigacion.js",
  "./android-delivery-journal.js",
  "./arcade.js",
  "./arcade-view.js", "./river-course.js",
  "./arcade.css",
  "./join-code.js",
  "./groups.js",
  "./aula-view.js", "./teacher-panel-es.js", "./teacher-file-intake.js", "./research-weekly.js",
  "./aula-metrics.js",
  "./aula.css",
  "./vendor/qrcode.mjs",
  "./mission-packets.js", "./mission-packets-view.js", "./mission-packets.css",
  "./teacher-reading-state.js",
  "./cloud-room-ui.js", "./cloud-room-contract.js", "./cloud-room-link.js", "./cloud-room-view.js",
  "./assigned-workshop.js", "./assigned-workshop-view.js", "./workshop-catalog.js", "./workshop-model-v1.js", "./reasoning-c8.js", "./reasoning-c9.js", "./reasoning-support.js", "./buffered-reflection.js", "./teaching-insights.js", "./teaching-insights.css", "./task-preview.js", "./teacher-c9.css",
  "./",
  "./index.html", "./docentes.html",
  "./style.css", "./research-notice.js", "./research-notice.css", "./terminos.html", "./legal-texts.js", "./condiciones.txt", "./privacidad.txt", "./research-export.js", "./bases.js", "./reto.js", "./reto-run.js", "./reto-view.js", "./reto.css", "./usage.js", "./reto-series.js", "./hojas.html", "./hojas.js", "./hojas.css",
  "./regatta.css", "./race-art.js", "./race-audio.js", "./music.js",
  "./race-finish.js",
  "./race-start.js", "./race-start.css",
  "./race-motion.js", "./race-world.css", "./circuit.js", "./circuit.css", "./play-fit.js", "./play-fit.css", "./project-fit.css", "./learning-review.js",
      "./juntos.html", "./together.css", "./together.js", "./room.js", "./room-link.js", "./vendor/peerjs-1.5.5.min.js",
  "./art.js", "./art.css", "./assets/luma-forest-c8.webp", "./assets/workshops-atlas-c8.webp",
  "./assets/forest-river-v1.png", "./assets/river-racers-v1.png",
  "./app.js", "./portable-account.js", "./workshop.js", "./practice-view.js", "./workshop-view.js", "./workshop.css",
  "./profiles.js", "./enrollment.js", "./cohorts.js", "./reconciliation.js", "./reconciliation-view.js", "./multiplayer-records.js", "./together-profiles.js", "./together-local.js",
  "./backup.js", "./race.js",
  "./classroom-storage.js", "./student-delivery.js", "./use-outbox.js", "./classroom.js", "./cloud.js", "./cloud-view.js",
  "./core.js", "./assignments.js", "./task-content.js", "./assignment-view.js",
  "./fluency.js",
  "./results.js",
  "./bank.js",
  "./bank-extra.js",
  "./narration.js",
  "./practice.js",
  "./bank-data.js",
  "./bank-v05.js",
  "./icon.svg",
  "./landscape.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./manifest.webmanifest",
  "./actualizar.html",
  "./update.js",
];
// C16 entry (docs/C16-ENTRADA.md). Every request is answered from ONE complete
// cache, so a page never mixes files of two versions and never waits for the
// network when its files are stored. A new version installs atomically in the
// background (Cache.addAll stores every file or none); open pages then reload
// into it only on a safe route (applyFrontendWhenSafe in app.js).
// Installation revalidates with the server ("no-cache"): unchanged files answer
// 304 and come from the HTTP cache instead of being downloaded again, and a
// stale HTTP copy is never stored without that check.
const ENTRY = "./index.html";
const versionOf = (name) => /^sendero-(\d+\.\d+\.\d+)-/.exec(name || "")?.[1] || VERSION;
// Caches of this app are written only by Cache.addAll, which is atomic: a cache
// holding its entry page holds the whole version.
async function complete(name) {
  if(!(await caches.has(name)))return false;
  const cache=await caches.open(name);
  if(name!==CACHE)return Boolean(await cache.match(ENTRY));
  const stored=new Set((await cache.keys()).map(request=>request.url));
  return FILES.every(file=>stored.has(new URL(file,self.registration.scope).href));
}
let serving = null, downloading = null, lastRetry = 0;
// This version when it is complete; otherwise the newest complete previous one.
const pick = () => serving || (serving = (async () => {
  if (await complete(CACHE)) return CACHE;
  const older = (await caches.keys()).filter((key) => key.startsWith("sendero-") && key !== CACHE).reverse();
  for (const key of older) if (await complete(key)) return key;
  return null;
})());
const download = () => downloading || (downloading = caches.open(CACHE)
  .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: "no-cache" }))))
  .finally(() => { downloading = null; }));
async function servedVersion() {
  // A browser may evict storage while a controller stays alive.
  serving=null;
  const name=await pick();
  return {type:"SENDER_VERSION",version:versionOf(name),cacheName:name};
}
async function announce() {
  const status=await servedVersion();
  for (const client of await self.clients.matchAll({ type: "window" }))client.postMessage(status);
}
async function prune() {
  const keep = await pick();
  for (const key of await caches.keys())
    if (key.startsWith("sendero-") && key !== keep && key !== CACHE) await caches.delete(key);
}
// While this version is incomplete (failed or interrupted download) the previous
// complete version keeps serving and the download is retried on later opens.
async function retry() {
  if (Date.now() - lastRetry < 30000) return;
  lastRetry = Date.now();
  try { await download(); } catch { return; }
  serving = null;
  await prune();
  await announce();
}
self.addEventListener("install", (event) =>
  event.waitUntil((async () => {
    try {
      await download();
    } catch (error) {
      serving = null;
      // First installation: fail, so the browser tries again on a later open.
      // Upgrade: take over with the previous complete version, which replaces a
      // network-first worker (0.19) that would otherwise keep mixing versions.
      if (!(await pick())) throw error;
      lastRetry = Date.now();
    }
    serving = null;
    await self.skipWaiting();
  })()),
);
self.addEventListener("activate", (event) =>
  event.waitUntil((async () => {
    serving = null;
    await prune();
    await self.clients.claim();
    // Never force navigation from the worker: only the page can confirm that
    // an in-memory answer, form or note has been saved safely.
    await announce();
  })()),
);
self.addEventListener("message", (event) => {
  if (event.data?.type !== "GET_VERSION") return;
  event.waitUntil((async () => {
    const status=await servedVersion();
    event.source?.postMessage(status);
    if (status.cacheName!==CACHE) await retry();
  })());
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const name = await pick();
    if (!name) return fetch(request);
    const cache = await caches.open(name), navigate = request.mode === "navigate";
    // Links such as ./juntos.html?sala=… open the stored page.
    const hit = await cache.match(request, { ignoreSearch: navigate });
    if (hit) {
      if (navigate && name !== CACHE) event.waitUntil(retry());
      return hit;
    }
    try {
      return await fetch(request);
    } catch {
      return (navigate && (await cache.match(ENTRY))) || Response.error();
    }
  })());
});
