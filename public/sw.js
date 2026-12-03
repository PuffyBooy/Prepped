/*
 * Service Worker von Prepped. Zwei Teile, beide nur, wenn sie an sind (lib/app-dienst.ts meldet ihn an bzw. ab):
 *
 * 1. „Schneller laden“ (nur mit Einwilligung im Cookie-Banner, Speicher „prepped-v3“):
 *    Schriften, Formel-Dateien, Symbole und Programmteile werden am Gerät gespeichert.
 *
 * 2. „Prepped als App“ (Etappe 17, Schalter „app_installieren“, nur angemeldet, Speicher „prepped-seiten-v…“):
 *    Seite „Du bist offline“ (/offline.html) und die zuletzt geöffneten Lernseiten zum Lesen ohne Netz.
 *    Gespeichert wird eine Seite nur, wenn die Lernseite selbst darum bittet (components/OfflineMerken.tsx) –
 *    nie API (außer dem Inhalt der Lernseiten im Rahmen, /api/inhalt/), Admin, Konto, Anmelden & Co.
 *    Beim Abmelden löscht components/Abmelden.tsx den Speicher; landet eine Seite auf /login (abgemeldet, Sitzung
 *    abgelaufen), löscht ihn der Service Worker selbst.
 *
 * Welche Teile an sind, steht in der Adresse: /sw.js (nur Teil 1, wie bisher) oder /sw.js?dateien=0|1&seiten=1.
 * Eine andere Adresse bedeutet für den Browser einen neuen Service Worker: Beim Aktivieren wird jeder Speicher
 * geleert, der gerade nicht dazugehört – auch alte Fassungen (neue Version = neuer Name unten) und der von
 * Sacré Coeur, das bis zum Umschalten (Etappe 0c) unter prepped.at mit demselben /sw.js und „prepped-v1“ lief.
 *
 * Set-Cookie: Browser zeigen dem Service Worker diesen Kopf nie, und der Cache-Speicher gibt keine Cookies weiter.
 * Zur Sicherheit wird eine Antwort mit Set-Cookie trotzdem nie gespeichert.
 */
const SPEICHER = "prepped-v3";
const SEITEN = "prepped-seiten-v1";
const OFFLINE = "/offline.html";
/** so viele Lernseiten (und Dateien im Rahmen) bleiben höchstens gespeichert – die ältesten fliegen raus */
const MAX_SEITEN = 30;
const MAX_INHALT = 300;
const DAUERHAFT = [/^\/_next\/static\//, /^\/fonts\//, /^\/katex\//, /^\/icon-\d+\.png$/, /^\/apple-touch-icon\.png$/, /^\/prepped-inhalt\.css$/];
/** Seiten, die nie offline gespeichert werden (zusätzlich zu allem unter /api/) */
const NIE = /^\/(admin|konto|login|registrieren|passwort-|email-bestaetigen|einladung|eltern|demo|baukasten|e|postfach|chats|tutor|profil|@)(\/|$)/;

const q = new URL(self.location.href).searchParams;
// ohne Angabe: Teil 1 wie bisher (ältere Anmeldungen mit „/sw.js“)
const DATEIEN = q.get("dateien") !== "0";
const APP = q.get("seiten") === "1";

/** die zuletzt geladenen Seiten, bis die Lernseite „merken“ schickt (nur im Speicher des Service Workers) */
const zuletzt = new Map();

self.addEventListener("install", (e) => {
  e.waitUntil(
    (APP ? caches.open(SEITEN).then((c) => c.add(new Request(OFFLINE, { cache: "reload" }))).catch(() => {}) : Promise.resolve()).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  const behalten = [DATEIEN && SPEICHER, APP && SEITEN].filter(Boolean);
  e.waitUntil(
    caches
      .keys()
      .then((k) => Promise.all(k.filter((n) => !behalten.includes(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (e) => {
  const d = e.data || {};
  if (d.art === "vergessen") {
    zuletzt.clear();
    e.waitUntil(caches.delete(SEITEN));
  } else if (d.art === "merken" && APP && typeof d.pfad === "string") e.waitUntil(merken(d.pfad).catch(() => {}));
});

self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const url = new URL(r.url);
  if (url.origin !== location.origin) return;
  if (APP && url.pathname.startsWith("/api/inhalt/")) return e.respondWith(inhaltHolen(r));
  if (APP && r.mode === "navigate" && !url.pathname.startsWith("/api/")) return e.respondWith(seiteHolen(r));
  if (!DAUERHAFT.some((m) => m.test(url.pathname))) return;
  // Programmteile und Schriften: mit Einwilligung im eigenen Speicher, sonst (nur App) bei den Seiten – ohne sie geht offline nichts
  const name = DATEIEN ? SPEICHER : APP ? SEITEN : null;
  if (name) e.respondWith(dauerhaft(name, r));
});

async function dauerhaft(name, r) {
  const c = await caches.open(name);
  const da = await c.match(r);
  if (da) return da;
  const antwort = await fetch(r);
  if (antwort.ok && !antwort.headers.has("set-cookie")) c.put(r, antwort.clone());
  return antwort;
}

/** Adresse ohne #… als Schlüssel */
function schluessel(adresse) {
  const u = new URL(adresse);
  return u.origin + u.pathname + u.search;
}

function pfadErlaubt(pfad) {
  return pfad.startsWith("/") && !pfad.startsWith("//") && !pfad.startsWith("/api/") && !NIE.test(pfad) && pfad !== OFFLINE;
}

/** Darf diese Antwort als Lernseite gespeichert werden? */
function merkbar(antwort) {
  return (
    antwort &&
    antwort.ok &&
    antwort.status === 200 &&
    antwort.type === "basic" &&
    !antwort.redirected &&
    !antwort.headers.has("set-cookie") &&
    (antwort.headers.get("content-type") || "").startsWith("text/html")
  );
}

/** Abgemeldet (Seite landet auf /login): gespeicherte Seiten weg, nur „Du bist offline“ bleibt */
async function kopienLoeschen() {
  zuletzt.clear();
  const c = await caches.open(SEITEN);
  for (const k of await c.keys()) if (new URL(k.url).pathname !== OFFLINE) await c.delete(k);
}

/** Seiten: immer frisch vom Server; ohne Netz die gespeicherte Lernseite oder „Du bist offline“ */
async function seiteHolen(r) {
  try {
    const antwort = await fetch(r);
    const ziel = new URL(antwort.url || r.url);
    if (antwort.redirected && ziel.pathname === "/login") await kopienLoeschen();
    else if (merkbar(antwort) && pfadErlaubt(ziel.pathname)) {
      zuletzt.set(schluessel(r.url), antwort.clone());
      // nur die letzten paar festhalten
      while (zuletzt.size > 4) zuletzt.delete(zuletzt.keys().next().value);
    }
    return antwort;
  } catch {
    const c = await caches.open(SEITEN);
    return (
      (await c.match(schluessel(r.url))) ||
      (await c.match(r.url, { ignoreSearch: true })) ||
      (await c.match(OFFLINE)) ||
      new Response("Du bist offline.", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } })
    );
  }
}

/** Inhalt der Lernseiten im Rahmen (/api/inhalt/…): frisch vom Server, ohne Netz aus dem Speicher */
async function inhaltHolen(r) {
  const c = await caches.open(SEITEN);
  try {
    const antwort = await fetch(r);
    if (antwort.ok && antwort.type === "basic" && !antwort.redirected && !antwort.headers.has("set-cookie")) {
      await c.delete(r.url);
      await c.put(r.url, antwort.clone());
      await kuerzen(c, (p) => p.startsWith("/api/inhalt/"), MAX_INHALT);
    }
    return antwort;
  } catch {
    return (await c.match(r.url)) || new Response("Du bist offline.", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
}

/** Eine Lernseite fürs Lesen ohne Netz speichern (samt CSS und Programmteilen, die sie braucht) */
async function merken(pfad) {
  const url = new URL(pfad, location.origin);
  if (url.origin !== location.origin || !pfadErlaubt(url.pathname)) return;
  const k = schluessel(url.href);
  let antwort = zuletzt.get(k);
  zuletzt.delete(k);
  if (!antwort) antwort = await fetch(url.href, { credentials: "same-origin", headers: { accept: "text/html", "x-prepped-offline": "1" } });
  if (!merkbar(antwort)) return;
  const c = await caches.open(SEITEN);
  const text = await antwort.clone().text();
  await c.delete(k);
  await c.put(k, antwort);
  await kuerzen(c, (p) => !p.startsWith("/api/") && !p.startsWith("/_next/") && p !== OFFLINE && !DAUERHAFT.some((m) => m.test(p)), MAX_SEITEN);
  // CSS und Programmteile der Seite (falls sie geladen wurden, bevor der Service Worker lief)
  const dateien = new Set([...text.matchAll(/\/_next\/static\/[^"'\s)\\]+\.(?:css|js|woff2)/g)].map((m) => m[0]));
  const ziel = DATEIEN ? await caches.open(SPEICHER) : c;
  for (const d of dateien) {
    if (await ziel.match(d)) continue;
    try {
      const a = await fetch(d);
      if (a.ok) await ziel.put(d, a);
    } catch {}
  }
}

/** Nur die neuesten `max` Einträge behalten, auf die `passt` zutrifft (Reihenfolge = Reihenfolge des Speicherns) */
async function kuerzen(c, passt, max) {
  const liste = (await c.keys()).filter((k) => passt(new URL(k.url).pathname));
  for (const k of liste.slice(0, Math.max(0, liste.length - max))) await c.delete(k);
}
