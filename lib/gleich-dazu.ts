import "server-only";
import { auftragAusfuehren, auftragLesen, auftragStatus, budgetStand } from "@/lib/ki-bau";
import type { JobKontext } from "@/lib/jobs";
import { podcastBauen, podcastLesen, podcastVormerken } from "@/lib/podcast";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * „Gleich dazu erstellen“ beim KI-Seitenbau, als ein Job der Warteschlange: zuerst die Seite, dann Lernkarten/Übungen
 * aus demselben Material, danach Hörfassung und Podcast (ElevenLabs). Nach einem Neustart läuft der Job nochmal –
 * schon fertige Teile werden übersprungen.
 */
export async function gleichDazuAusfuehren(d: Record<string, unknown>, ich: AktuellerNutzer, k: JobKontext) {
  const id = Number(d.id);
  const themaId = String(d.themaId ?? "");
  const weitere = (Array.isArray(d.weitere) ? d.weitere : []).filter((x): x is number => typeof x === "number");
  // Lernkarten/Übungen aus demselben Material: Material eine Stunde zwischenspeichern, die Folgeaufträge lesen es billig
  const zwischenspeichern = weitere.length > 0;
  await auftragAusfuehren(id, ich, k, { zwischenspeichern });
  for (const w of weitere) {
    if ((await budgetStand(ich)).aktiv) await auftragAusfuehren(w, ich, undefined, { zwischenspeichern });
    else await auftragStatus(w, "verworfen");
  }
  // Hörfassung der neuen Seite (die Seite gibt es erst jetzt)
  const seiteId = (await auftragLesen(id))?.seiteId;
  if (d.hoer && seiteId && (await budgetStand(ich)).aktiv && !(await schonFertig(themaId, seiteId))) {
    await podcastVormerken(ich, themaId, seiteId);
    await podcastBauen(ich, themaId, seiteId);
  }
  if (d.podcast && (await budgetStand(ich)).aktiv) {
    await podcastVormerken(ich, themaId);
    await podcastBauen(ich, themaId);
  }
}

async function schonFertig(themaId: string, seiteId: number) {
  const p = await podcastLesen(themaId, seiteId);
  return p?.status === "fertig" && Boolean(p.datei);
}
