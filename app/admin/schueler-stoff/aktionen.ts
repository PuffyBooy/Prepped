"use server";
/**
 * Server-Funktionen für Admin → Inhalte → Von Schüler:innen (Selbst bauen, lib/schueler-stoff-admin.ts). Jede prüft
 * zuerst grosseAktionPflicht() (Admin + Pflicht-2FA, lib/grosse-aktion.ts – freigeben und löschen sind große Aktionen) und schreibt ins Protokoll (Bereich „Stoff“, mit der Schüler:in als ziel_id).
 * Ausnahme: „Zurückziehen“ von selbst mit der Klasse geteiltem Stoff (Schalter klasse_teilen, lib/klasse-teilen.ts) schützt
 * nur – dafür reicht adminPflicht().
 */
import { revalidatePath } from "next/cache";
import { pruefeText, pruefeTexte, pruefeZahl, pruefeZahlOderNull } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { klassenBezug, protokollieren } from "@/lib/protokoll";
import { besitzerDerThemen, schuelerStoffFuerAlle, schuelerStoffFuerKlasse, schuelerStoffLoeschen } from "@/lib/schueler-stoff-admin";
import { grosseAktionPflicht } from "@/lib/grosse-aktion";
import { geteiltesThemaZurueckziehen } from "@/lib/klasse-teilen";
import { adminPflicht } from "@/lib/session";

export type Ergebnis = { ok: boolean; text: string };

const wer = (ich: { id: string; benutzername: string }) => ({ id: ich.id, name: ich.benutzername });
const anzahl = (n: number) => (n === 1 ? "1 Thema" : `${n} Themen`);

function neuLaden() {
  revalidatePath("/admin/schueler-stoff");
  // Sichtbarkeit ändert sich: Fachseiten, Suche, Postfach überall neu lesen
  revalidatePath("/", "layout");
}

/** Für alle freigeben (allgemeiner Stoff, optional für eine Schulstufe) */
export async function fuerAlleAktion(themaIdsRoh: string[], stufeRoh: number | null): Promise<Ergebnis> {
  const themaIds = pruefeTexte(themaIdsRoh, "themaIds");
  const stufe = pruefeZahlOderNull(stufeRoh, "stufe");
  try {
    const ich = await grosseAktionPflicht();
    const person = await besitzerDerThemen(themaIds);
    const n = await schuelerStoffFuerAlle(themaIds, stufe && stufe > 0 && stufe < 14 ? stufe : null);
    if (!n) return { ok: false, text: "Diese Lernseiten sind schon freigegeben oder gelöscht." };
    await protokollieren("info", "stoff", `Schüler-Stoff für alle freigegeben: ${themaIds.join(", ")}${stufe ? ` (Stufe ${stufe})` : ""}`, wer(ich), { zielId: person });
    neuLaden();
    return { ok: true, text: `${anzahl(n)} für alle freigegeben${stufe ? ` (ab der ${stufe}. Stufe)` : ""}.` };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}

/** Für die offizielle Klasse der Person freigeben – die eigene Prüfung gilt dann für die ganze Klasse */
export async function fuerKlasseAktion(themaIdsRoh: string[], klasseIdRoh: number): Promise<Ergebnis> {
  const themaIds = pruefeTexte(themaIdsRoh, "themaIds");
  const klasseId = pruefeZahl(klasseIdRoh, "klasseId");
  try {
    const ich = await grosseAktionPflicht();
    const person = await besitzerDerThemen(themaIds);
    const r = await schuelerStoffFuerKlasse(themaIds, klasseId);
    if (!r) return { ok: false, text: "Die Person ist nicht (mehr) in dieser Klasse." };
    if (!r.themen) return { ok: false, text: "Diese Lernseiten sind schon freigegeben oder gelöscht." };
    await protokollieren(
      "info",
      "stoff",
      `Schüler-Stoff für Klasse ${klasseId} freigegeben: ${themaIds.join(", ")}${r.pruefungen ? ` (${r.pruefungen} Prüfung(en) jetzt für die Klasse)` : ""}`,
      wer(ich),
      await klassenBezug(klasseId, person),
    );
    neuLaden();
    return { ok: true, text: `${anzahl(r.themen)} für die Klasse freigegeben${r.pruefungen ? " – die Prüfung gilt jetzt für die ganze Klasse" : ""}.` };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}

/** Löschen (Themen mit allen Seiten; die eigene Prüfung der Person bleibt) */
export async function loeschenAktion(themaIdsRoh: string[]): Promise<Ergebnis> {
  const themaIds = pruefeTexte(themaIdsRoh, "themaIds");
  try {
    const ich = await grosseAktionPflicht();
    const person = await besitzerDerThemen(themaIds);
    const n = await schuelerStoffLoeschen(themaIds);
    if (!n) return { ok: false, text: "Diese Lernseiten gibt es nicht mehr." };
    await protokollieren("warnung", "stoff", `Schüler-Stoff gelöscht: ${themaIds.join(", ")}`, wer(ich), { zielId: person });
    neuLaden();
    return { ok: true, text: `${anzahl(n)} gelöscht.` };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}

/**
 * Selbst mit der Klasse geteiltes Thema zurückziehen (Schalter klasse_teilen): wieder nur für die Person sichtbar. Schützt
 * nur, deshalb ohne Pflicht-2FA. Danach steht das Thema wieder oben in der Liste – dort kann der Admin es löschen.
 */
export async function geteiltZurueckziehenAktion(themaIdRoh: string): Promise<Ergebnis> {
  const themaId = pruefeText(themaIdRoh, "themaId", 200);
  try {
    const ich = await adminPflicht();
    if (!(await geteiltesThemaZurueckziehen(themaId))) return { ok: false, text: "Dieses Thema ist nicht (mehr) mit der Klasse geteilt." };
    // erst danach: besitzerDerThemen liest nur private Themen
    const person = await besitzerDerThemen([themaId]);
    await protokollieren("info", "stoff", `Selbst geteilten Schüler-Stoff zurückgezogen: ${themaId}`, wer(ich), { zielId: person });
    neuLaden();
    return { ok: true, text: "Zurückgezogen – die Lernseiten sieht jetzt wieder nur die Person selbst." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}
