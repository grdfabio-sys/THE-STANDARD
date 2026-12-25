/* Uso offline. La pagina arriva prima dalla rete, così gli aggiornamenti si vedono
   subito; senza connessione si usa l'ultima copia salvata. */
const CACHE = "the-standard-v1";
const SHELL = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("the-standard-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function fetchAndStore(req, key) {
  const res = await fetch(req);
  if (res.ok) (await caches.open(CACHE)).put(key, res.clone());
  return res;
}
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.mode === "navigate") {
    e.respondWith(fetchAndStore(req, "./").catch(() => caches.match("./")));
  } else if (url.origin === location.origin || /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetchAndStore(req, req)));
  }
});
