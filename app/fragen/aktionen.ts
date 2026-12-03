"use server";
/** Server-Funktionen für „Fragen für den Lehrer“. */
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { lehrerFrage } from "@/lib/db/schema";
import { FRAGEN_MAX_PRO_TAG, frageBesitzer, fragenAnlegen, fragenHeuteGestellt, fragenZielPruefen } from "@/lib/lehrerfragen";
import { darfKurs, kursFuerFach } from "@/lib/kurse";
import { nutzerPflicht } from "@/lib/session";
import { idAusText, pruefeFormular, pruefeText, pruefeWahr, pruefeZahl } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { gruppeMitRechten, gruppePruefen } from "@/lib/gruppen";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { gruppenSeitenNeuLaden } from "@/lib/gruppen-link";

export type FragenErgebnis = { ok: boolean; text: string };

const textSchema = z.string().trim().min(5, "Schreib bitte etwas mehr (mindestens 5 Zeichen).").max(1000, "Höchstens 1000 Zeichen.");

async function anlegen(fuer: string, rohText: unknown, gruppeRoh: unknown = null): Promise<FragenErgebnis> {
  const ich = await nutzerPflicht();
  // aus einer Gruppe/Klasse (/fragen?gruppe=…): nur deren Mitglieder sehen die Frage
  const klasseId = gruppeRoh ? idAusText(gruppeRoh) : null;
  if (gruppeRoh) {
    try {
      await gruppePruefen(ich, klasseId ?? 0, "beitragen");
    } catch (e) {
      return { ok: false, text: fehlerText(e, "fragen") };
    }
  }
  const t = textSchema.safeParse(rohText ?? "");
  if (!t.success) return { ok: false, text: t.error.issues[0].message };
  const ziel = await fragenZielPruefen(fuer, ich.rolle === "admin");
  if (!ziel) return { ok: false, text: "Dieses Fach oder Thema gibt es nicht." };
  // dieselbe offene Frage nicht doppelt auf die Liste
  const [schon] = await db
    .select({ id: lehrerFrage.id })
    .from(lehrerFrage)
    .where(and(eq(lehrerFrage.userId, ich.id), eq(lehrerFrage.status, "offen"), eq(lehrerFrage.text, t.data)));
  if (schon) return { ok: true, text: "Die Frage steht schon auf der Liste." };
  if ((await fragenHeuteGestellt(ich.id)) >= FRAGEN_MAX_PRO_TAG) {
    return { ok: false, text: `Du hast heute schon ${FRAGEN_MAX_PRO_TAG} Fragen gesammelt. Morgen geht's wieder.` };
  }
  // Schüler: Frage geht an den Kurs im Fach (dessen Lehrkräfte sehen sie unter Unterricht → Wünsche & Fragen)
  const kursId = ich.rolle === "mitglied" ? await kursFuerFach(ich.id, ziel.fach) : null;
  await fragenAnlegen(ich.id, ziel, t.data, kursId, klasseId);
  revalidatePath("/fragen");
  if (klasseId) gruppenSeitenNeuLaden();
  revalidatePath("/unterricht/rueckmeldungen");
  return { ok: true, text: "Gemerkt! Die Frage steht jetzt auf der Liste für den Lehrer." };
}

/** Aus dem Formular auf /fragen (Felder "fuer" und "text"). */
export async function lehrerFrageAbschicken(_vorher: FragenErgebnis | null, formular: FormData): Promise<FragenErgebnis> {
  await funktionPflicht("wuensche_fragen");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  return anlegen(String(formular.get("fuer") ?? ""), formular.get("text"), formular.get("gruppe"));
}

/** Aus dem Tutor-Chat: eine eigene Frage für den Lehrer merken. bereich = "fach/thema/bereich". */
export async function lehrerFrageAusChat(bereich: string, text: string): Promise<FragenErgebnis> {
  await funktionPflicht("wuensche_fragen");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  bereich = pruefeText(bereich, "bereich");
  text = pruefeText(text, "text");
  const m = /^([a-z0-9-]+)\/([a-z0-9-]+)\/[a-z0-9-]+$/.exec(bereich);
  return anlegen(m ? `${m[1]}/${m[2]}` : "", text.slice(0, 1000));
}

/** „Geklärt“ an/aus oder löschen: die Person, die gefragt hat, die Lehrkräfte des Kurses, der Gruppen-Admin und der Admin. */
async function darf(id: number) {
  const ich = await nutzerPflicht();
  if (!Number.isInteger(id) || id <= 0) return false;
  const f = await frageBesitzer(id);
  if (!f) return false;
  if (ich.rolle === "admin" || f.userId === ich.id) return true;
  if (f.klasseId !== null && (await gruppeMitRechten(ich, f.klasseId))?.rechte.mitgliederVerwalten) return true;
  return f.kursId !== null && (await darfKurs(ich, f.kursId));
}

export async function lehrerFrageGeklaert(id: number, geklaert: boolean) {
  await funktionPflicht("wuensche_fragen");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  geklaert = pruefeWahr(geklaert, "geklaert");
  if (!(await darf(id))) return;
  await db
    .update(lehrerFrage)
    .set(geklaert ? { status: "geklaert", geklaertAm: new Date() } : { status: "offen", geklaertAm: null })
    .where(eq(lehrerFrage.id, id));
  revalidatePath("/fragen");
  revalidatePath("/gruppen", "layout");
  revalidatePath("/unterricht/rueckmeldungen");
}

export async function lehrerFrageLoeschen(id: number) {
  await funktionPflicht("wuensche_fragen");
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  if (!(await darf(id))) return;
  await db.delete(lehrerFrage).where(eq(lehrerFrage.id, id));
  revalidatePath("/fragen");
  revalidatePath("/unterricht/rueckmeldungen");
}
