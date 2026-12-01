/*
 * „Schneller laden“ (nur mit Einwilligung im Cookie-Banner):
 * Schriften, Formel-Dateien, Symbole und Programmteile werden am Gerät gespeichert.
 * Seiten und Daten kommen immer frisch vom Server.
 *
 * Bis zum Umschalten (Etappe 0c) lief unter prepped.at Sacré Coeur mit demselben /sw.js und dem Speicher „prepped-v1“.
 * Wer dort „Schneller laden“ an hatte, bekommt beim nächsten Besuch diese Fassung (anderer Inhalt → der Browser
 * tauscht den Service Worker aus). Beim Aktivieren wird jeder andere Speicher geleert – auch der von Sacré Coeur
 * mit dessen Schriften, Formeln und Symbolen –, damit hier nichts Altes mehr ausgeliefert wird. Ohne Einwilligung
 * meldet CookieBanner.tsx den Service Worker ganz ab.
 */
const SPEICHER = "prepped-v3";
const DAUERHAFT = [/^\/_next\/static\//, /^\/fonts\//, /^\/katex\//, /^\/icon-\d+\.png$/, /^\/apple-touch-icon\.png$/, /^\/prepped-inhalt\.css$/];

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((k) => Promise.all(k.filter((n) => n !== SPEICHER).map((n) => caches.delete(n))))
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
