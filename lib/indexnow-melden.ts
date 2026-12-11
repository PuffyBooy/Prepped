import "server-only";
import { lesen, schreiben } from "@/lib/einstellungen";
import { anfrageBauen, grundGegenMelden, senden, zuMelden, type IndexnowStand } from "@/lib/indexnow";
import { demoAn } from "@/lib/oeffentlich";
import { sitemapEintraege } from "@/lib/sitemap-liste";

/**
 * IndexNow melden (lib/indexnow.ts), aufgerufen alle 5 Minuten aus dem Zeitplan (app/api/zeitplan/route.ts).
 * Nur einmal pro Version: Der Server aktualisiert sich nach jedem Merge; die Version ist SENTRY_RELEASE (Commit, vom
 * Dockerfile gesetzt). Was zuletzt gemeldet wurde, steht in der Einstellung „indexnow_stand“ (Tabelle einstellung).
 * Gemeldet werden nur neue/geänderte Adressen (Einzelheiten: zuMelden). Fehler werden nur geloggt; nach einem Fehler
 * frühestens nach einer Stunde der nächste Versuch.
 */
const SCHLUESSEL = "indexnow_stand";
const NEUER_VERSUCH_MS = 60 * 60_000;

/** in diesem Prozess schon erledigt (dann nicht bei jedem Takt die Datenbank fragen) */
let erledigt = false;
let letzterVersuch = 0;

export async function indexnowMeldenWennNeu(): Promise<void> {
  if (erledigt || Date.now() - letzterVersuch < NEUER_VERSUCH_MS) return;
  if (grundGegenMelden()) {
    erledigt = true;
    return;
  }
  letzterVersuch = Date.now();
  const release = process.env.SENTRY_RELEASE?.trim() || "unbekannt";
  let alt: IndexnowStand | null = null;
  try {
    alt = JSON.parse((await lesen(SCHLUESSEL)) ?? "null") as IndexnowStand | null;
  } catch {
    alt = null;
  }
  // ohne bekannte Version (kein Docker-Build) entscheidet allein der Vergleich der Adressen
  if (alt && alt.release === release && release !== "unbekannt") {
    erledigt = true;
    return;
  }
  const { urls, stand } = zuMelden(sitemapEintraege(await demoAn()), alt, release);
  if (urls.length > 0) {
    const r = await senden(anfrageBauen(urls));
    if (!r.ok) {
      console.warn(`[indexnow] Meldung fehlgeschlagen (${r.status || "kein Netz"}): ${r.text ?? ""}`);
      return;
    }
    console.log(`[indexnow] ${urls.length} Adresse(n) gemeldet (Release ${release.slice(0, 7)}, Status ${r.status})`);
  }
  await schreiben(SCHLUESSEL, JSON.stringify(stand));
  erledigt = true;
}
