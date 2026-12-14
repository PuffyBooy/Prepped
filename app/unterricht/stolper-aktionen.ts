"use server";
/**
 * Ausbau interaktiv · „Kurz erklären lassen“ (Schalter „stolperstellen“): Die KI schreibt der Lehrkraft eine kurze
 * Erklärung einer Stolperstelle für die nächste Stunde. Nur Lehrkräfte des Kurses (Admin), nicht in der Demo.
 * Kosten: KI-Budget der Lehrkraft (budgetStand, Kostenbremse), Versuchsbremse und höchstens TAGES_GRENZE am Tag.
 * Die Stolperstelle rechnet der Server selbst nach (ab 5 Antworten) – der Browser schickt nur, welche Aufgabe.
 */
import { and, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { kiNutzung } from "@/lib/db/schema";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { FEHLERARTEN } from "@/lib/fehlerarten";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { fachNamen } from "@/lib/inhalte";
import { budgetStand } from "@/lib/ki-bau";
import { klaerAufruf } from "@/lib/ki-klaeren";
import { DATEN_REGEL, datenText } from "@/lib/ki-sicher";
import { darfKurs, kursLesen } from "@/lib/kurse";
import { demoGesperrt, lehrkraftPflicht } from "@/lib/session";
import { seiteLesen } from "@/lib/stoff";
import { aufgabeText, stolperstellenDerKurse } from "@/lib/stolperstellen";
import { bremse, warteText } from "@/lib/versuchsbremse";

/** Höchstens so viele Erklärungen je Lehrkraft und Tag */
const TAGES_GRENZE = 20;
const ZWECK = "stolperstelle";

const SYSTEM = `Du bist die KI von „Prepped“, einer Lernplattform für Schülerinnen und Schüler (Österreich, AHS/BHS). Du schreibst einer Lehrkraft eine kurze Erklärung zu einer Aufgabe, die viele in ihrem Kurs falsch hatten – zum Vorlesen oder an die Tafel in der nächsten Stunde.

So antwortest du:
- „erklaerung“: höchstens 900 Zeichen, Deutsch, österreichische Schulbegriffe, an die Klasse gerichtet (ihr-Form). Erst in einem Satz, was oft schiefgeht (der typische Fehler, falls angegeben), dann der richtige Weg in 2–4 kurzen Schritten, am Ende ein kleines Merke-Satz. Keine Namen, keine Prozentzahlen, kein Markdown außer Zeilenumbrüchen.
- „tipp“: ein Satz an die Lehrkraft, wie sie es in der Stunde kurz üben kann (z. B. eine ähnliche Aufgabe an der Tafel).

${DATEN_REGEL}`;

const antwortSchema = z.object({ erklaerung: z.string(), tipp: z.string() });

const eingabe = z.object({
  kursId: z.number().int().positive(),
  seiteId: z.number().int().positive(),
  blockId: z.string().min(1).max(60),
  nr: z.number().int().min(0).max(1000),
});

export type ErklaerErgebnis = { ok: true; erklaerung: string; tipp: string } | { ok: false; text: string };

export async function stolperErklaerenAktion(daten: unknown): Promise<ErklaerErgebnis> {
  await funktionPflicht("stolperstellen");
  const g = eingabe.safeParse(daten);
  if (!g.success) return { ok: false, text: "Diese Aufgabe gibt es nicht." };
  const { kursId, seiteId, blockId, nr } = g.data;
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  try {
    const ich = await lehrkraftPflicht();
    if (!(await darfKurs(ich, kursId))) throw new NutzerFehler("Dieser Kurs gehört nicht dir.");
    const warten = bremse("tutor", `stolper:${ich.id}`);
    if (warten) return { ok: false, text: warteText(warten) };
    const [heute] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(kiNutzung)
      .where(and(eq(kiNutzung.userId, ich.id), eq(kiNutzung.zweck, ZWECK), gte(kiNutzung.erstelltAm, sql`date_trunc('day', now() at time zone 'Europe/Vienna') at time zone 'Europe/Vienna'`)));
    if ((heute?.n ?? 0) >= TAGES_GRENZE) return { ok: false, text: `Für heute sind genug Erklärungen geschrieben (höchstens ${TAGES_GRENZE}). Morgen geht es wieder.` };
    const budget = await budgetStand(ich);
    if (!budget.aktiv) return { ok: false, text: budget.grund };
    const namen = await fachNamen();
    const k = await kursLesen(kursId, namen);
    if (!k) throw new NutzerFehler("Diesen Kurs gibt es nicht mehr.");
    const stelle = (await stolperstellenDerKurse([k])).find((s) => s.seiteId === seiteId && s.blockId === blockId && s.nr === nr);
    if (!stelle) return { ok: false, text: "Zu dieser Aufgabe gibt es (noch) zu wenige Antworten." };
    const seite = await seiteLesen(seiteId);
    const block = seite?.bloecke.find((b) => b.id === blockId);
    if (!seite || !block) return { ok: false, text: "Diese Aufgabe gibt es nicht mehr." };
    const tipp = Object.values(FEHLERARTEN).find((f) => f.name === stelle.meistens)?.tipp;
    const text = [
      `Fach: ${namen.get(k.fach) ?? k.fach}\nLernseite: ${datenText(seite.titel)}\nAufgabe ${stelle.aufgabe}`,
      `<aufgabe>\n${datenText(aufgabeText(block, nr))}\n</aufgabe>`,
      stelle.meistens ? `Häufigster Fehler (aus den Antworten erkannt): ${stelle.meistens}${tipp ? `\nTipp dazu aus Prepped: ${tipp}` : ""}` : "Ein typischer Fehler war aus den Antworten nicht eindeutig erkennbar.",
      "Schreib die kurze Erklärung für die nächste Stunde.",
    ].join("\n\n");
    const a = await klaerAufruf(ich, { system: SYSTEM, text, schema: antwortSchema, zweck: ZWECK });
    const erklaerung = a.erklaerung.trim().slice(0, 950);
    if (!erklaerung) return { ok: false, text: "Die KI hat keine Erklärung geschrieben. Bitte nochmal versuchen." };
    return { ok: true, erklaerung, tipp: a.tipp.trim().slice(0, 300) };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "stolperstelle") };
  }
}
