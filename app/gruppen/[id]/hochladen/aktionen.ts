"use server";
/**
 * Etappe 4: Server-Funktionen für „Unterlagen hochladen“ in einer Gruppe (Schüler-Upload). Jede prüft am Server:
 * angemeldet, keine Demo, Schalter „schueler_upload“, Gruppe mit Recht „beitragen“ (lib/schueler-upload.ts) und dass
 * der Stapel der Person UND dieser Gruppe gehört. Die Gruppe kommt per .bind von der Seite – sie wird trotzdem geprüft.
 */
import { inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { EINGEFUEGT_MAX, EINGEFUEGT_MIN, materialAusText } from "@/lib/material";
import { material } from "@/lib/db/schema";
import { pruefeAuswahl, pruefeText, pruefeTextOderNull, pruefeWahr, pruefeZahl } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { protokollieren } from "@/lib/protokoll";
import { gruppenUploadGrund } from "@/lib/schueler-upload";
import { demoSperre, nutzerPflicht, type AktuellerNutzer } from "@/lib/session";
import {
  stapelGrenzen,
  stapelInGruppe,
  stapelStartGrund,
  stoffBauAbbrechen,
  stoffBauAntworten,
  stoffBauBauen,
  stoffBauStarten,
  stoffBauThemaFreigeben,
  stoffBauThemaNochmal,
  stoffBauThemaVerwerfen,
  stoffBauUebernehmen,
  stoffBauVerwerfen,
} from "@/lib/stoff-bau";
import { tutorEinstellungenLesen } from "@/lib/tutor";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { funktionPflicht } from "@/lib/funktion-pflicht";
import { gruppenSeitenNeuLaden } from "@/lib/gruppen-link";

type Ergebnis = { ok: boolean; text: string; id?: number };

const startSchema = z.object({
  wofuer: z.string().trim().max(120, "„Wofür“: höchstens 120 Zeichen."),
  hinweis: z.string().trim().max(1000, "Hinweis: höchstens 1000 Zeichen."),
  materialIds: z.array(z.number().int().positive()).max(500),
  /** eingefügter Stoff als Text (wird zu einer .txt-Datei, zählt wie eine Datei und geht durch dieselbe Vorprüfung) */
  text: z.string().max(EINGEFUEGT_MAX, `Text: höchstens ${EINGEFUEGT_MAX.toLocaleString("de-AT")} Zeichen.`).default(""),
  /** true = ohne Rückfragen gleich bauen; false = zuerst mit der KI klären */
  gleich: z.boolean().default(false),
});

/** Rahmen: angemeldet, keine Demo, Recht in der Gruppe (ki: auch Eltern-Zustimmung), Fehler als Text zurück */
async function sicher(klasseId: unknown, ort: string, opt: { ki?: boolean }, f: (ich: AktuellerNutzer, gruppe: number) => Promise<Ergebnis>): Promise<Ergebnis> {
  const gruppe = pruefeZahl(klasseId, "gruppe");
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  try {
    const grund = await gruppenUploadGrund(ich, gruppe, opt);
    if (grund) return { ok: false, text: grund };
    const r = await f(ich, gruppe);
    gruppenSeitenNeuLaden();
    return r;
  } catch (e) {
    return { ok: false, text: fehlerText(e, ort) };
  }
}

/** Stapel starten (Formular): eigene Dateien, Grenzen laut Plan, dann Vorprüfung + Klär-Chat im Hintergrund */
export async function gruppeStapelStartenAktion(klasseId: number, daten: unknown): Promise<Ergebnis> {
  await funktionPflicht("gruppen");
  return sicher(klasseId, "gruppe-hochladen", { ki: true }, async (ich, gruppe) => {
    const warten = bremse("stoffBau", ich.id);
    if (warten) return { ok: false, text: warteText(warten) };
    const g = startSchema.safeParse(daten);
    if (!g.success) return { ok: false, text: g.error.issues[0].message };
    const eingefuegt = g.data.text.trim();
    if (eingefuegt && eingefuegt.length < EINGEFUEGT_MIN) return { ok: false, text: `Der eingefügte Text ist zu kurz (mindestens ${EINGEFUEGT_MIN} Zeichen).` };
    if (!g.data.materialIds.length && !eingefuegt) return { ok: false, text: "Bitte zuerst Dateien hochladen oder Text einfügen." };
    if (!(await tutorEinstellungenLesen()).apiKeyVorhanden) return { ok: false, text: "Die KI ist gerade nicht eingerichtet. Bitte später nochmal versuchen." };
    const ids = [...new Set(g.data.materialIds)];
    const grenzen = await stapelGrenzen(ich);
    if (ids.length + (eingefuegt ? 1 : 0) > grenzen.maxDateien) return { ok: false, text: `Höchstens ${grenzen.maxDateien} Dateien auf einmal.` };
    // Etappe 3: Stapel pro Monat laut Plan der Person, die hochlädt
    const zuViele = await stapelStartGrund(ich, grenzen);
    if (zuViele) return { ok: false, text: zuViele };
    // nur eigene Dateien (gerade hier hochgeladen)
    const eigene = ids.length ? await db.select({ id: material.id, besitzerId: material.besitzerId }).from(material).where(inArray(material.id, ids)) : [];
    if (eigene.length !== ids.length || eigene.some((m) => m.besitzerId !== ich.id)) return { ok: false, text: "Diese Dateien gehören nicht dir." };
    // eingefügter Text → eigene .txt-Datei (ohne Thema), danach wie eine hochgeladene Datei samt Vorprüfung
    if (eingefuegt) ids.push(await materialAusText(ich, { text: eingefuegt, themaId: null }));
    const id = await stoffBauStarten(ich, {
      fach: null,
      stufe: null,
      wofuer: g.data.wofuer,
      pruefungId: null,
      hinweis: g.data.hinweis,
      materialIds: ids,
      kursId: null,
      gleich: g.data.gleich,
      klasseId: gruppe,
    });
    await protokollieren("info", "ki", `Stoff-Bau #${id} gestartet (Gruppe ${gruppe}, ${ids.length} Dateien)`, { id: ich.id, name: ich.benutzername });
    return {
      ok: true,
      text: g.data.gleich
        ? "Läuft. Die KI schaut sich deine Unterlagen an und baut – das dauert ein paar Minuten."
        : "Die KI schaut sich deine Unterlagen an und meldet sich unten mit einem Vorschlag und Rückfragen.",
      id,
    };
  });
}

/** Gespräch mit der KI vor dem Bauen: antworten, „Jetzt bauen“ oder abbrechen */
export async function gruppeStapelChatAktion(klasseId: number, id: number, was: "antworten" | "bauen" | "abbrechen", text?: string): Promise<Ergebnis> {
  await funktionPflicht("gruppen");
  id = pruefeZahl(id, "id");
  was = pruefeAuswahl(was, ["antworten", "bauen", "abbrechen"] as const, "was");
  const antwort = pruefeTextOderNull(text ?? null, "text", 2000) ?? "";
  return sicher(klasseId, "gruppe-hochladen", { ki: was !== "abbrechen" }, async (ich, gruppe) => {
    if (!(await stapelInGruppe(id, ich.id, gruppe))) return { ok: false, text: "Diesen Stapel gibt es nicht." };
    if (was !== "abbrechen") {
      const warten = bremse(was === "antworten" ? "stoffBauChat" : "stoffBau", ich.id);
      if (warten) return { ok: false, text: warteText(warten) };
    }
    return was === "antworten" ? stoffBauAntworten(ich, id, antwort) : was === "bauen" ? stoffBauBauen(ich, id) : stoffBauAbbrechen(ich, id);
  });
}

/** „Alle für die Gruppe freigeben“ bzw. „Alle übrigen verwerfen“ */
export async function gruppeStapelEntscheidenAktion(klasseId: number, id: number, uebernehmen: boolean): Promise<Ergebnis> {
  await funktionPflicht("gruppen");
  id = pruefeZahl(id, "id");
  uebernehmen = pruefeWahr(uebernehmen, "uebernehmen");
  return sicher(klasseId, "gruppe-hochladen", {}, async (ich, gruppe) => {
    if (!(await stapelInGruppe(id, ich.id, gruppe))) return { ok: false, text: "Diesen Stapel gibt es nicht." };
    return uebernehmen ? stoffBauUebernehmen(ich, id) : stoffBauVerwerfen(ich, id);
  });
}

/** Ein Thema: „Für die Gruppe freigeben“, verwerfen oder mit Hinweis nochmal bauen (Plus, wie bei Lehrkräften) */
export async function gruppeStapelThemaAktion(
  klasseId: number,
  id: number,
  themaId: string,
  was: "freigeben" | "verwerfen" | "nochmal",
  opt?: { kursId?: number | null; hinweis?: string },
): Promise<Ergebnis> {
  await funktionPflicht("gruppen");
  id = pruefeZahl(id, "id");
  themaId = pruefeText(themaId, "themaId", 200);
  was = pruefeAuswahl(was, ["freigeben", "verwerfen", "nochmal"] as const, "was");
  const hinweis = pruefeTextOderNull(opt?.hinweis ?? null, "hinweis", 1000) ?? "";
  return sicher(klasseId, "gruppe-hochladen", { ki: was === "nochmal" }, async (ich, gruppe) => {
    if (!(await stapelInGruppe(id, ich.id, gruppe))) return { ok: false, text: "Diesen Stapel gibt es nicht." };
    if (was === "nochmal") {
      const warten = bremse("stoffBau", ich.id);
      if (warten) return { ok: false, text: warteText(warten) };
    }
    const r =
      was === "freigeben"
        ? await stoffBauThemaFreigeben(ich, id, themaId)
        : was === "verwerfen"
          ? await stoffBauThemaVerwerfen(ich, id, themaId)
          : await stoffBauThemaNochmal(ich, id, themaId, hinweis);
    if (r.ok && was === "freigeben") revalidatePath("/", "layout");
    return r;
  });
}
