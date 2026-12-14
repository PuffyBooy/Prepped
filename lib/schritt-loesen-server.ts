import "server-only";
/**
 * „Schritt für Schritt selbst lösen“ (Schalter „schritt_loesen“) am Server: Aufgabe aus einer Referenz laden und
 * prüfen, ob die KI für die Person gerade geht. Kein Speichern – der Rechenweg bleibt im Browser.
 */
import { zufallsGenerator } from "@/lib/bloecke";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { kiSperreStreng } from "@/lib/eltern";
import { auswerten, einsetzen, zahlText, zufallsWerte } from "@/lib/rechnen";
import { schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import { seiteLesen } from "@/lib/stoff";
import { tutorEinstellungenLesen } from "@/lib/tutor";
import { quelleLesen } from "@/lib/uebungen";
import type { SchrittReferenz } from "@/lib/schritt-loesen";

export type GeladeneAufgabe = {
  /** die Angabe, wie die Person sie sieht (bei Rechen-Aufgaben mit den Zahlen) */
  angabe: string;
  /** Musterlösung – bleibt am Server, geht nur an die KI */
  loesung: string | null;
  /** Endergebnis, wenn der Server es kennt (Rechen-Aufgaben) – fürs Filtern */
  ergebnis: string | null;
  /** Titel der Quelle („Thema · Bereich“ bzw. Set) */
  titel: string;
  themaId: string | null;
  /** zurück zur Lernseite bzw. zum Set */
  zurueck: string | null;
  /** die nächste Aufgabe desselben Bausteins, falls es eine gibt */
  naechste: SchrittReferenz | null;
};

/**
 * Aufgabe aus Lernseite oder Übungsset laden – nur, wenn die Person die Quelle sehen darf (quelleLesen prüft wie beim
 * Lesen der Seite). Bei Rechen-Aufgaben gelten die mitgeschickten Zahlen nur, wenn sie im erlaubten Bereich der
 * Variablen liegen (sonst die Zahlen der ersten Runde); das Ergebnis rechnet der Server selbst.
 */
export async function aufgabeLaden(ich: AktuellerNutzer, ref: SchrittReferenz): Promise<GeladeneAufgabe | null> {
  const q = await quelleLesen(ich, ref.quelle);
  const b = q?.bloecke.find((x) => x.id === ref.blockId);
  if (!q || !b) return null;
  const [art, idText] = ref.quelle.split(":");
  let zurueck: string | null = `/uebungen/${idText}`;
  if (art === "seite") {
    const s = await seiteLesen(Number(idText));
    zurueck = s ? `/${s.themaId}/${s.slug}` : null;
  }
  const basis = { titel: q.titel, themaId: q.themaId, zurueck };
  if (b.typ === "rechnen") {
    const a = b.aufgaben[ref.nr];
    if (!a) return null;
    const gesehen = ref.werte ?? {};
    const passt = a.variablen.every((v) => typeof gesehen[v.name] === "number" && Number.isFinite(gesehen[v.name]) && gesehen[v.name] >= v.min - 1e-9 && gesehen[v.name] <= v.max + 1e-9);
    const werte = passt ? Object.fromEntries(a.variablen.map((v) => [v.name, gesehen[v.name]])) : zufallsWerte(a.variablen, zufallsGenerator(`${b.id}:${ref.nr}:0`));
    let ergebnis: string | null = null;
    try {
      ergebnis = zahlText(auswerten(a.ergebnis, werte), a.stellen);
    } catch {}
    const mitEinheit = ergebnis === null ? "?" : `${ergebnis}${a.einheit ? ` ${a.einheit}` : ""}`;
    const n = b.aufgaben[ref.nr + 1];
    return {
      ...basis,
      angabe: einsetzen(a.frage, werte, a.stellen),
      loesung: `Ergebnis: ${mitEinheit}${a.loesung.trim() ? `\n${einsetzen(a.loesung, werte, a.stellen)}` : ""}`,
      ergebnis,
      // gleiche Zahlen wie auf der Lernseite in der ersten Runde
      naechste: n ? { quelle: ref.quelle, blockId: b.id, nr: ref.nr + 1, werte: zufallsWerte(n.variablen, zufallsGenerator(`${b.id}:${ref.nr + 1}:0`)) } : null,
    };
  }
  if (b.typ === "aufgaben") {
    const a = b.aufgaben[ref.nr];
    if (!a || !a.frage.trim()) return null;
    const n = b.aufgaben[ref.nr + 1];
    return {
      ...basis,
      angabe: a.frage,
      loesung: a.loesung.trim() || null,
      ergebnis: null,
      naechste: n?.frage.trim() ? { quelle: ref.quelle, blockId: b.id, nr: ref.nr + 1 } : null,
    };
  }
  return null;
}

export const EINWILLIGUNG_TEXT = "Damit die KI deine Schritte prüfen kann, stimme zuerst im Tutor dem Hinweis zur KI zu.";

/**
 * Warum die KI für diese Person gerade nicht geht – freundlicher Satz, sonst null. Reihenfolge wie bei
 * „Warum falsch?“ (app/uebungen/warum-falsch.ts): Tutor-Schalter, Einwilligung, Kinderschutz (kiSperreStreng), Key.
 * `art` sagt der Seite, ob sie zum Tutor (Einwilligung) oder zum Konto (Alter/Eltern) verlinken soll.
 */
export async function kiSperre(ich: AktuellerNutzer): Promise<{ text: string; art: "aus" | "einwilligung" | "eltern" | "key" | "ansicht" } | null> {
  if (ich.ansichtVon) return { text: "Beim „Als Nutzer ansehen“ geht das nicht.", art: "ansicht" };
  if (!(await schalterAn("ki_tutor", ich))) return { text: "Die KI ist gerade nicht verfügbar. Rechne trotzdem mit – vergleiche am Ende mit der Lösung.", art: "aus" };
  if (!(await kiEinwilligungLesen(ich.id)).erteilt) return { text: EINWILLIGUNG_TEXT, art: "einwilligung" };
  const eltern = await kiSperreStreng(ich);
  if (eltern) return { text: eltern.text, art: "eltern" };
  if (!(await tutorEinstellungenLesen()).apiKeyVorhanden) return { text: "Die KI ist noch nicht eingerichtet.", art: "key" };
  return null;
}
