"use server";
/**
 * Server-Funktionen für Admin → Personen → Tester & Schalter (Etappe 3c). Jede prüft zuerst adminPflicht().
 * Eigene Datei (nicht app/admin/aktionen.ts), damit die Seite für sich steht.
 */
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { pruefeText, pruefeWahr } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { nutzerSuchen, type NutzerTreffer } from "@/lib/nutzer-suche";
import { protokollieren } from "@/lib/protokoll";
import { SCHALTER, SCHALTER_LISTE, schalterSpeichern, schalterStand, STUFE_TEXT, STUFEN, testerSetzen, type SchalterStufe } from "@/lib/schalter";
import { NOTFALL_TEXT } from "./verlauf";
import { schuleZuId } from "@/lib/schulen";
import { adminPflicht } from "@/lib/session";
import { grosseAktionPflicht } from "@/lib/grosse-aktion";

export type Ergebnis = { ok: boolean; text: string };

const wer = (ich: { id: string; benutzername: string }) => ({ id: ich.id, name: ich.benutzername });

const schalterSchema = z.object({
  schluessel: z.enum(SCHALTER_LISTE as [string, ...string[]]),
  stufe: z.enum(STUFEN),
  schuleId: z.number().int().positive().nullable(),
});

/** Besondere Schritte bekommen einen eigenen Text (Protokoll und Meldung); sonst nur „vorher → nachher“ */
function schalterAenderung(vorher: SchalterStufe | undefined, neu: SchalterStufe): string | null {
  if (neu === "fertig") return vorher === "aus" ? "Wieder eingeschaltet" : "Dauerhaft freigegeben";
  if (vorher === "fertig" && neu === "aus") return NOTFALL_TEXT;
  if (vorher === "fertig") return "Zurück in den Test genommen";
  return null;
}

/** Stufe eines Feature-Schalters speichern (bei „Eine Schule“ mit Schule) */
export async function schalterSetzen(daten: unknown): Promise<Ergebnis> {
  try {
    // große Aktion: Pflicht-2FA (lib/grosse-aktion.ts)
    const ich = await grosseAktionPflicht();
    const d = schalterSchema.parse(daten);
    const schluessel = d.schluessel as keyof typeof SCHALTER;
    let schulName = "";
    if (d.stufe === "schule") {
      const s = d.schuleId ? await schuleZuId(d.schuleId) : null;
      if (!s) return { ok: false, text: "Bitte eine Schule wählen." };
      schulName = s.name;
    }
    const vorher = (await schalterStand()).find((s) => s.schluessel === schluessel)?.stufe;
    await schalterSpeichern(schluessel, d.stufe, d.stufe === "schule" ? d.schuleId : null, ich.id);
    const was = schalterAenderung(vorher, d.stufe);
    // ziel_id = Schlüssel des Schalters: so findet der „Verlauf“ auf der Admin-Seite die Einträge sicher
    await protokollieren(
      d.stufe === "aus" && vorher === "fertig" ? "warnung" : "info",
      "schalter",
      `Feature-Schalter „${SCHALTER[schluessel].name}“: ${was ? `${was} (` : ""}${vorher ? STUFE_TEXT[vorher] : "?"} → ${STUFE_TEXT[d.stufe]}${schulName ? ` (${schulName})` : ""}${was ? ")" : ""}`,
      wer(ich),
      { schuleId: d.stufe === "schule" ? d.schuleId : null, zielId: schluessel },
    );
    revalidatePath("/", "layout");
    return { ok: true, text: was ? `${was}.` : "Gespeichert." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}

/** Person in die Tester-Gruppe aufnehmen oder herausnehmen */
export async function testerSchalten(userId: string, tester: boolean): Promise<Ergebnis> {
  userId = pruefeText(userId, "userId", 100);
  tester = pruefeWahr(tester, "tester");
  try {
    // große Aktion: Pflicht-2FA (lib/grosse-aktion.ts)
    const ich = await grosseAktionPflicht();
    const [u] = await db.select({ username: user.username, demo: user.demoWelt }).from(user).where(eq(user.id, userId));
    if (!u) return { ok: false, text: "Diese Person gibt es nicht." };
    if (u.demo) return { ok: false, text: "Demo-Accounts können keine Tester sein." };
    await testerSetzen(userId, tester);
    await protokollieren("info", "schalter", tester ? `${u.username} ist jetzt Tester` : `${u.username} ist kein Tester mehr`, wer(ich), { zielId: userId });
    revalidatePath("/admin/tester");
    revalidatePath("/admin/nutzer");
    return { ok: true, text: tester ? `${u.username} ist jetzt Tester.` : `${u.username} ist kein Tester mehr.` };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}

/** Personensuche fürs Hinzufügen: Schüler, Lehrkräfte und Admins (Art wird ignoriert) */
export async function testerSuchen(q: string, _art: "schueler" | "lehrkraft", ohne: string[]): Promise<NutzerTreffer[]> {
  await adminPflicht();
  q = pruefeText(q, "q", 100);
  const weg = Array.isArray(ohne) ? ohne.filter((x): x is string => typeof x === "string").slice(0, 500) : [];
  const [s, l] = await Promise.all([nutzerSuchen(q, "schueler", weg, { mitEmail: true }), nutzerSuchen(q, "lehrkraft", weg, { mitEmail: true })]);
  return [...s, ...l].slice(0, 12);
}
