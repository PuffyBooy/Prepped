"use server";
/**
 * Server-Funktionen für Admin → Postfach → Meldungen (Etappe 4, lib/meldungen.ts). Jede prüft zuerst adminPflicht()
 * und schreibt ins Protokoll (Bereich „Meldungen“, mit der meldenden Person als ziel_id).
 */
import { revalidatePath } from "next/cache";
import { pruefeAuswahl, pruefeText, pruefeZahl } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { ANTWORT_MAX, meldungEntscheiden, meldungInhaltAusblenden, meldungInhaltEntfernen, meldungWiederOeffnen, meldungZuId } from "@/lib/meldungen";
import { klassenBezug, protokollieren } from "@/lib/protokoll";
import { adminPflicht } from "@/lib/session";
import { webbildErsetzen, webbildSperren } from "@/lib/freie-bilder";

export type Ergebnis = { ok: boolean; text: string };

const ENTSCHEIDUNGEN = ["ausgeblendet", "erledigt", "abgelehnt"] as const;

const wer = (ich: { id: string; benutzername: string }) => ({ id: ich.id, name: ich.benutzername });

function neuLaden(alles = false) {
  revalidatePath("/admin/meldungen");
  revalidatePath("/admin/postfach");
  // ausgeblendete Seite: überall neu lesen (Themenlisten, Suche, Lernseite)
  if (alles) revalidatePath("/", "layout");
}

/**
 * Entscheidung zu einer Meldung:
 *   ausgeblendet – Seite unsichtbar (ohne Seite: das Thema), Meldung erledigt
 *   erledigt     – korrigiert (oder nichts mehr zu tun)
 *   abgelehnt    – Seite bleibt so
 * Begründung (freiwillig) geht an die meldende Person: Postfach, mit Begründung auch per Mail.
 */
export async function meldungEntscheidenAktion(id: number, entscheidung: string, antwort: string): Promise<Ergebnis> {
  id = pruefeZahl(id, "id");
  const st = pruefeAuswahl(entscheidung, ENTSCHEIDUNGEN, "entscheidung");
  antwort = pruefeText(antwort, "antwort", ANTWORT_MAX + 100);
  try {
    const ich = await adminPflicht();
    const m = await meldungZuId(id);
    if (!m) return { ok: false, text: "Diese Meldung gibt es nicht mehr." };
    let was = "";
    const kontakt = m.art !== "seite";
    if (st === "ausgeblendet" && kontakt) {
      // Kinderschutz: Gruppeninhalt entfernen (Personen und Gruppen: der Admin handelt auf deren Seite)
      was = (await meldungInhaltEntfernen(m)) || `${m.art} als entfernt vermerkt`;
    } else if (st === "ausgeblendet") {
      const art = await meldungInhaltAusblenden(m);
      was = art === "seite" ? `Seite #${m.seiteId} (${m.themaId}) ausgeblendet` : `Thema ${m.themaId} ausgeblendet`;
    }
    const r = await meldungEntscheiden(id, st, antwort, ich.id);
    if (!r) return { ok: false, text: "Diese Meldung gibt es nicht mehr." };
    const begruendung = antwort.trim() ? " mit Begründung" : "";
    await protokollieren(
      st === "ausgeblendet" ? "warnung" : "info",
      "meldungen",
      `Meldung #${id}: ${st}${begruendung}${was ? ` – ${was}` : ""}${r.mail ? " (Mail verschickt)" : ""}${r.mailBetroffen ? " (Mail an die betroffene Person)" : ""}`,
      wer(ich),
      await klassenBezug(r.klasseId, r.userId),
    );
    neuLaden(st === "ausgeblendet");
    const an = r.userId ? (r.mail ? " Die Person bekommt Bescheid (Postfach und Mail)." : " Die Person sieht es in ihrem Postfach.") : "";
    const betroffen = kontakt && st === "ausgeblendet" && m.zielUserId ? " Die betroffene Person bekommt die Begründung." : "";
    const text =
      st === "ausgeblendet" ? (kontakt ? "Entfernt." : `${was.startsWith("Seite") ? "Seite" : "Thema"} ausgeblendet.`) : st === "erledigt" ? "Erledigt." : "Abgelehnt.";
    return { ok: true, text: text + an + betroffen };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}

/** Wieder auf „neu“ – macht eine ausgeblendete Seite nicht wieder sichtbar (das geht im Baukasten) */
export async function meldungWiederOeffnenAktion(id: number): Promise<Ergebnis> {
  id = pruefeZahl(id, "id");
  try {
    const ich = await adminPflicht();
    const m = await meldungZuId(id);
    if (!m) return { ok: false, text: "Diese Meldung gibt es nicht mehr." };
    await meldungWiederOeffnen(id);
    await protokollieren("info", "meldungen", `Meldung #${id} wieder geöffnet`, wer(ich), await klassenBezug(m.klasseId, m.userId));
    neuLaden();
    return { ok: true, text: "Wieder offen." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}

/** Schalter freie_bilder: gemeldetes Bild aus dem Internet entfernen (überall weg, Datei gelöscht) */
export async function webbildEntfernenAktion(materialId: number): Promise<Ergebnis> {
  materialId = pruefeZahl(materialId, "materialId");
  try {
    const ich = await adminPflicht();
    if (!(await webbildSperren(materialId, "vom Admin entfernt"))) return { ok: false, text: "Das ist kein Bild aus dem Internet." };
    await protokollieren("warnung", "meldungen", `Webbild #${materialId} entfernt`, wer(ich));
    neuLaden(true);
    return { ok: true, text: "Bild entfernt." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}

/** Schalter freie_bilder: anderes freies Bild zum selben Suchbegriff suchen und an Ort und Stelle tauschen */
export async function webbildErsetzenAktion(materialId: number): Promise<Ergebnis> {
  materialId = pruefeZahl(materialId, "materialId");
  try {
    const ich = await adminPflicht();
    const r = await webbildErsetzen(ich, materialId);
    if (r.ok) {
      await protokollieren("info", "meldungen", `Webbild #${materialId} ersetzt: ${r.text}`.slice(0, 900), wer(ich));
      neuLaden(true);
    }
    return r;
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}
