/*
 * „Schneller laden“ (nur mit Einwilligung im Cookie-Banner):
 * Schriften, Formel-Dateien, Symbole und Programmteile werden am Gerät gespeichert.
 * Seiten und Daten kommen immer frisch vom Server.
 */
const SPEICHER = "prepped-v2";
const DAUERHAFT = [/^\/_next\/static\//, /^\/fonts\//, /^\/katex\//, /^\/icon-\d+\.png$/, /^\/apple-touch-icon\.png$/, /^\/prepped-inhalt\.css$/];

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((k) => Promise.all(k.filter((n) => n.startsWith("prepped-") && n !== SPEICHER).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || !DAUERHAFT.some((r) => r.test(url.pathname))) return;
  e.respondWith(
    caches.open(SPEICHER).then(async (c) => {
      const da = await c.match(e.request);
      if (da) return da;
      const antwort = await fetch(e.request);
      if (antwort.ok) c.put(e.request, antwort.clone());
      return antwort;
    }),
  );
});
