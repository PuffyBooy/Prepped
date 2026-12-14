import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { aufgabeAntwort } from "@/lib/db/schema";
import { fehlerDiagnose } from "@/lib/fehler-diagnose";
import { fehlerartErkennen } from "@/lib/fehlerarten";
import { schalterStufe } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import { quelleLesen, type Meldung } from "@/lib/uebungen";

/**
 * Ausbau interaktiv (Schalter „lehrer_live“ und „stolperstellen“): Antworten je Aufgabe merken – eine Zeile pro Person
 * und Aufgabe (aufgabe_antwort). Gespeichert wird nur, ob der ERSTE Versuch ohne viel Hilfe stimmte, welche Fehlerart
 * die Regeln ohne KI erkannt haben (lib/fehler-diagnose.ts) und wann zuletzt geübt wurde – kein Antworttext.
 * Nur Schüler:innen, nur solange einer der beiden Schalter nicht „aus“ ist (sonst wird gar nichts gesammelt).
 * Die Aufgabe selbst nimmt der Server aus der Quelle (quelleLesen prüft, ob die Person sie sehen darf).
 */

/** Diese Bausteine haben getippte Antworten – nur dort passen die Fehlerregeln (bei Quiz & Co. wäre „Tippfehler“ Unsinn) */
const GETIPPT = new Set(["rechnen", "lueckentext", "vokabeln", "aufgaben"]);

export async function sammelnAn(): Promise<boolean> {
  const [live, stolper] = await Promise.all([schalterStufe("lehrer_live"), schalterStufe("stolperstellen")]);
  return live !== "aus" || stolper !== "aus";
}

/** Fehlerart einer falschen Antwort (Schlüssel aus fehlerDiagnose, sonst aus fehlerartErkennen) – oder null */
export function fehlerartVon(typ: string, m: Pick<Meldung, "deine" | "loesung">): string | null {
  if (!GETIPPT.has(typ)) return null;
  const d = fehlerDiagnose({ deine: m.deine, richtig: m.loesung });
  if (d) return d.art;
  return fehlerartErkennen(typ, m.deine, m.loesung);
}

export async function antwortenMerken(ich: AktuellerNutzer, quelle: string, liste: Meldung[]) {
  if (ich.rolle !== "mitglied" || ich.ansichtVon || ich.demo || !liste.length) return;
  try {
    if (!(await sammelnAn())) return;
    const q = await quelleLesen(ich, quelle);
    if (!q) return;
    const typ = new Map(q.bloecke.map((b) => [b.id, b.typ]));
    const zeilen = new Map<string, typeof aufgabeAntwort.$inferInsert>();
    for (const m of liste) {
      // Varianten aus dem Anpassen-Modus (andere Zahlen) sind nicht die Aufgabe der Lehrkraft
      if (m.variante || !typ.has(m.blockId)) continue;
      const k = `${m.blockId}:${m.nr}`;
      if (zeilen.has(k)) continue;
      // richtig, aber nur mit viel Hilfe (2+ Tipps) zählt wie im Fehlerheft als „noch nicht allein geschafft“
      const richtig = m.richtig && (m.tipps ?? 0) < 2;
      zeilen.set(k, {
        userId: ich.id,
        quelle,
        blockId: m.blockId,
        nr: m.nr,
        themaId: q.themaId,
        fach: q.fach,
        richtig,
        fehlerart: richtig ? null : fehlerartVon(typ.get(m.blockId)!, m),
      });
    }
    if (!zeilen.size) return;
    await db
      .insert(aufgabeAntwort)
      .values([...zeilen.values()])
      .onConflictDoUpdate({
        target: [aufgabeAntwort.userId, aufgabeAntwort.quelle, aufgabeAntwort.blockId, aufgabeAntwort.nr],
        set: { versuche: sql`${aufgabeAntwort.versuche} + 1`, zuletztAm: new Date() },
      });
  } catch (e) {
    console.error("[aufgaben-antworten]", e);
  }
}
