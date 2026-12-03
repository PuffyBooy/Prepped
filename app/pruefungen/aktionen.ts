"use server";
/**
 * Eigene Prüfungen von Schüler:innen (/pruefungen → „Prüfung eintragen“): anlegen, ändern, löschen.
 * Sie stehen in der Tabelle „pruefung“ mit nur_fuer = eigene id und sind nur für diese Person sichtbar (lib/pruefungen.ts).
 */
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { pruefung } from "@/lib/db/schema";
import { pruefeFormular, pruefeZahl } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { faecherLesen } from "@/lib/inhalte";
import { eigenePruefungenZaehlen, eigenePruefungLesen, pruefungSchema } from "@/lib/pruefungen";
import { demoSperre, nutzerPflicht } from "@/lib/session";
import { versuchErlaubt } from "@/lib/versuchsbremse";
import { inhaltOptionen } from "@/lib/zugang";

export type Ergebnis = { ok: boolean; text: string };

/** Höchstens so viele eigene Prüfungen pro Person */
const MAX_EIGENE = 200;

/** Datum wirklich gültig und in einem vernünftigen Rahmen (nicht 2019, nicht 2040) */
function datumOk(datum: string) {
  const t = Date.parse(`${datum}T00:00:00Z`);
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== datum) return false;
  const tage = (t - Date.now()) / 86_400_000;
  return tage > -400 && tage < 800;
}

async function ichAlsSchueler() {
  await funktionPflicht("pruefungen");
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ich, sperre: demo };
  if (ich.rolle !== "mitglied") return { ich, sperre: "Eigene Prüfungen gibt es nur für Schüler:innen." };
  return { ich, sperre: null };
}

/** Anlegen (ohne Feld id) oder ändern (mit id). Felder: fach, art, titel, datum, notiz, themen (mehrfach, optional) */
export async function eigenePruefungSpeichern(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  pruefeFormular(formular);
  const { ich, sperre } = await ichAlsSchueler();
  if (sperre) return { ok: false, text: sperre };
  let ziel: string;
  try {
    if (!versuchErlaubt(`eigene-pruefung:${ich.id}`, 40, 60)) return { ok: false, text: "Ganz schön viele Änderungen. Probier's in einer Stunde nochmal." };
    const g = pruefungSchema.safeParse({
      art: formular.get("art"),
      titel: formular.get("titel"),
      datum: formular.get("datum"),
      notiz: String(formular.get("notiz") ?? "").trim(),
      themen: [],
    });
    if (!g.success) {
      const feld = g.error.issues[0]?.path[0];
      const texte: Record<string, string> = {
        art: "Bitte eine Art auswählen.",
        titel: "Bitte einen Titel eingeben (höchstens 80 Zeichen).",
        datum: "Bitte ein Datum wählen.",
        notiz: "Die Notiz ist zu lang (höchstens 500 Zeichen).",
      };
      return { ok: false, text: texte[String(feld)] ?? "Bitte prüf deine Eingaben." };
    }
    if (!datumOk(g.data.datum)) return { ok: false, text: "Bitte ein gültiges Datum wählen." };
    // Nur Fächer und Themen, die die Person sieht (ohne Nachschlage-Themen)
    const f = (await faecherLesen(await inhaltOptionen(ich))).find((x) => x.slug === String(formular.get("fach") ?? ""));
    if (!f) return { ok: false, text: "Bitte ein Fach wählen." };
    const erlaubt = new Set(f.themen.filter((t) => t.sichtbar && !t.nachschlagen).map((t) => t.slug));
    const themen = [...new Set(formular.getAll("themen").filter((x): x is string => typeof x === "string" && erlaubt.has(x)))].slice(0, 30);
    const werte = { fach: f.slug, art: g.data.art, titel: g.data.titel, datum: g.data.datum, notiz: g.data.notiz, themen };

    const idRoh = String(formular.get("id") ?? "");
    if (idRoh) {
      const id = Number.parseInt(idRoh, 10);
      if (!Number.isSafeInteger(id) || id <= 0 || !(await eigenePruefungLesen(ich.id, id))) return { ok: false, text: "Diese Prüfung gibt es nicht mehr." };
      await db
        .update(pruefung)
        .set(werte)
        .where(and(eq(pruefung.id, id), eq(pruefung.nurFuer, ich.id)));
      ziel = `/pruefungen/${id}`;
    } else {
      if ((await eigenePruefungenZaehlen(ich.id)) >= MAX_EIGENE) return { ok: false, text: "Du hast schon sehr viele Prüfungen eingetragen. Lösch zuerst ein paar alte." };
      const [neu] = await db
        .insert(pruefung)
        .values({ ...werte, kursId: null, nurFuer: ich.id, erstelltVon: ich.id })
        .returning({ id: pruefung.id });
      ziel = `/pruefungen/${neu.id}`;
    }
  } catch (e) {
    return { ok: false, text: fehlerText(e, "pruefungen") };
  }
  revalidatePath("/", "layout");
  redirect(ziel);
}

/** Eigene Prüfung löschen (nur die eigene) */
export async function eigenePruefungLoeschen(id: number): Promise<Ergebnis> {
  id = pruefeZahl(id, "id");
  const { ich, sperre } = await ichAlsSchueler();
  if (sperre) return { ok: false, text: sperre };
  try {
    const weg = await db
      .delete(pruefung)
      .where(and(eq(pruefung.id, id), eq(pruefung.nurFuer, ich.id)))
      .returning({ id: pruefung.id });
    if (!weg.length) return { ok: false, text: "Diese Prüfung gibt es nicht mehr." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "pruefungen") };
  }
  revalidatePath("/", "layout");
  return { ok: true, text: "Gelöscht." };
}
