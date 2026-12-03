/**
 * Service Worker an- und abmelden (public/sw.js) – nur im Browser.
 *
 * Zwei Teile:
 *   dateien – „Schneller laden“ aus dem Cookie-Banner (Einwilligung): Schriften und Programmteile am Gerät
 *   seiten  – „Prepped als App“ (Etappe 17, Schalter „app_installieren“, angemeldet, nicht beim „Als Nutzer ansehen“):
 *             Seite „Du bist offline“ und die zuletzt geöffneten Lernseiten zum Lesen ohne Netz
 * Ist keiner an, wird der Service Worker abgemeldet und sein Speicher gelöscht.
 */

/** Speicher der gespeicherten Seiten (public/sw.js SEITEN, alle Fassungen) */
const SEITEN_VORSILBE = "prepped-seiten-";

/** Gespeicherte Seiten löschen (Abmelden, Schalter aus, „Als Nutzer ansehen“) */
export async function appKopienLoeschen() {
  try {
    navigator.serviceWorker?.controller?.postMessage({ art: "vergessen" });
    if ("caches" in window) for (const k of await caches.keys()) if (k.startsWith(SEITEN_VORSILBE)) await caches.delete(k);
  } catch {}
}

/**
 * `dateien`: Einwilligung „Schneller laden“ (null = noch nicht gewählt), `seiten`: Offline-Speicher der App.
 * Noch nichts gewählt und keine App: nichts tun (wie vor Etappe 17).
 */
export async function dienstAnwenden(dateien: boolean | null, seiten: boolean) {
  if (!("serviceWorker" in navigator)) return;
  if (!seiten) await appKopienLoeschen();
  if (dateien === null && !seiten) return;
  try {
    // nur „Schneller laden“: dieselbe Adresse wie bisher, sonst tauscht jeder Browser seinen Service Worker aus
    if (seiten) await navigator.serviceWorker.register(`/sw.js?dateien=${dateien ? 1 : 0}&seiten=1`);
    else if (dateien) await navigator.serviceWorker.register("/sw.js");
    else {
      for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
      if ("caches" in window) for (const k of await caches.keys()) if (k.startsWith("prepped-")) await caches.delete(k);
    }
  } catch {}
}

/** Lernseite fürs Lesen ohne Netz merken (components/OfflineMerken.tsx) */
export async function seiteMerken(pfad: string) {
  if (!("serviceWorker" in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    (navigator.serviceWorker.controller ?? reg.active)?.postMessage({ art: "merken", pfad });
  } catch {}
}
