"use server";
/**
 * Selbst bauen (/hochladen, Schalter „selbst_bauen“): Server-Funktionen für Schüler:innen. Jede prüft am Server:
 * angemeldet, keine Demo, Schalter, „Als Nutzer ansehen“, Kostenbremse (lib/selbst-bauen.ts selbstUploadGrund) und dass der
 * Stapel der Person gehört – bei einem Stapel in einer Lerngruppe auch das Recht „beitragen“ dort.
 * Freigeben müssen weder Admin noch Lehrkraft: fertige Themen gibt lib/stoff-bau.ts gleich frei (autoFreigabe).
 */
import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { material, themaInfo } from "@/lib/db/schema";
import { eigenesThemaTeilen, geteiltesThemaZurueckziehen } from "@/lib/klasse-teilen";
import { schuelerStoffLoeschen } from "@/lib/schueler-stoff-admin";
import { pruefeAuswahl, pruefeText, pruefeTextOderNull, pruefeWahr, pruefeZahl } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { EINGEFUEGT_MAX, EINGEFUEGT_MIN, materialAusText } from "@/lib/material";
import { protokollieren } from "@/lib/protokoll";
import { hochladenZiele, PRUEFUNG_ARTEN, pruefungDatumOk, selbstPruefungAnlegen, selbstPruefungLoeschen, selbstUploadGrund } from "@/lib/selbst-bauen";
import { demoSperre, nutzerPflicht, type AktuellerNutzer } from "@/lib/session";
import {
  selbstStapelLesen,
  stapelGrenzen,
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

type Ergebnis = { ok: boolean; text: string; id?: number };

const startSchema = z.object({
  /** Ziel „nur für mich“: das Fach (leer: Lerngruppe gewählt oder – ohne Lerngruppe – die KI erkennt das Fach) */
  fach: z.string().trim().max(60).default(""),
  /** Ziel Lerngruppe */
  gruppeId: z.number().int().positive().nullable().default(null),
  wofuer: z.string().trim().max(120, "„Wofür“: höchstens 120 Zeichen."),
  hinweis: z.string().trim().max(1000, "Hinweis: höchstens 1000 Zeichen."),
  materialIds: z.array(z.number().int().positive()).max(500),
  text: z.string().max(EINGEFUEGT_MAX, `Text: höchstens ${EINGEFUEGT_MAX.toLocaleString("de-AT")} Zeichen.`).default(""),
  gleich: z.boolean().default(false),
  /** freiwillig: gleich eine eigene Prüfung anlegen (nur mit Fach) */
  pruefungNeu: z
    .object({ art: z.enum(PRUEFUNG_ARTEN), datum: z.string().max(10), zeit: z.string().max(5).default("") })
    .nullable()
    .default(null),
});

/** Rahmen: angemeldet, keine Demo, Sperren laut lib/selbst-bauen.ts, Fehler als Text zurück */
async function sicher(opt: { klasseId?: number | null; ki?: boolean }, f: (ich: AktuellerNutzer) => Promise<Ergebnis>): Promise<Ergebnis> {
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  try {
    const grund = await selbstUploadGrund(ich, opt);
    if (grund) return { ok: false, text: grund };
    const r = await f(ich);
    revalidatePath("/hochladen", "layout");
    return r;
  } catch (e) {
    return { ok: false, text: fehlerText(e, "selbst-bauen") };
  }
}

/** Stapel dieser Person lesen und – in einer Lerngruppe – das Recht dort prüfen */
async function mitStapel(id: number, opt: { ki?: boolean }, f: (ich: AktuellerNutzer) => Promise<Ergebnis>): Promise<Ergebnis> {
  const ich = await nutzerPflicht();
  const b = await selbstStapelLesen(id, ich.id);
  if (!b) return { ok: false, text: "Diesen Stapel gibt es nicht." };
  return sicher({ ...opt, klasseId: b.klasseId }, f);
}

/** Stapel starten: Fach (nur für mich) oder Lerngruppe, eigene Dateien, optional eigene Prüfung, dann läuft die KI */
export async function selbstStartenAktion(daten: unknown): Promise<Ergebnis> {
  const g = startSchema.safeParse(daten);
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const d = g.data;
  return sicher({ klasseId: d.gruppeId, ki: true }, async (ich) => {
    const warten = bremse("stoffBau", ich.id);
    if (warten) return { ok: false, text: warteText(warten) };
    const eingefuegt = d.text.trim();
    if (eingefuegt && eingefuegt.length < EINGEFUEGT_MIN) return { ok: false, text: `Der eingefügte Text ist zu kurz (mindestens ${EINGEFUEGT_MIN} Zeichen).` };
    if (!d.materialIds.length && !eingefuegt) return { ok: false, text: "Bitte zuerst Dateien hochladen oder Text einfügen." };
    // Ziel: genau eins – eine eigene Lerngruppe (selbstUploadGrund hat sie geprüft) oder ein Fach, das die Person sieht
    // Ohne Fach und ohne Lerngruppe: nur für mich, die KI erkennt das Fach selbst (aus den bestehenden Fächern)
    if (!d.gruppeId && d.fach && !(await hochladenZiele(ich)).faecher.some((f) => f.slug === d.fach)) return { ok: false, text: "Dieses Fach gibt es nicht." };
    if (d.pruefungNeu && (d.gruppeId || !d.fach)) return { ok: false, text: "Eine Prüfung geht nur mit einem Fach." };
    if (d.pruefungNeu && !pruefungDatumOk(d.pruefungNeu.datum)) return { ok: false, text: "Bitte ein gültiges Datum für die Prüfung wählen (ab heute)." };
    if (!(await tutorEinstellungenLesen()).apiKeyVorhanden) return { ok: false, text: "Die KI ist gerade nicht eingerichtet. Bitte später nochmal versuchen." };
    const ids = [...new Set(d.materialIds)];
    const grenzen = await stapelGrenzen(ich);
    if (ids.length + (eingefuegt ? 1 : 0) > grenzen.maxDateien) return { ok: false, text: `Höchstens ${grenzen.maxDateien} Dateien auf einmal.` };
    const zuViele = await stapelStartGrund(ich, grenzen);
    if (zuViele) return { ok: false, text: zuViele };
    const eigene = ids.length ? await db.select({ id: material.id, besitzerId: material.besitzerId }).from(material).where(inArray(material.id, ids)) : [];
    if (eigene.length !== ids.length || eigene.some((m) => m.besitzerId !== ich.id)) return { ok: false, text: "Diese Dateien gehören nicht dir." };
    if (eingefuegt) ids.push(await materialAusText(ich, { text: eingefuegt, themaId: null }));
    const pruefungId = d.pruefungNeu ? await selbstPruefungAnlegen(ich, { fach: d.fach, ...d.pruefungNeu, wofuer: d.wofuer }) : null;
    let id: number;
    try {
      id = await stoffBauStarten(ich, {
        fach: d.gruppeId ? null : d.fach,
        stufe: null,
        wofuer: d.wofuer,
        pruefungId,
        hinweis: d.hinweis,
        materialIds: ids,
        kursId: null,
        gleich: d.gleich,
        klasseId: d.gruppeId,
        privat: !d.gruppeId,
        sofort: Boolean(d.gruppeId),
      });
    } catch (e) {
      if (pruefungId) await selbstPruefungLoeschen(ich, pruefungId);
      throw e;
    }
    await protokollieren("info", "ki", `Stoff-Bau #${id} gestartet (selbst, ${d.gruppeId ? `Gruppe ${d.gruppeId}` : `nur für mich, ${d.fach || "Fach erkennt die KI"}`}, ${ids.length} Dateien${pruefungId ? `, Prüfung #${pruefungId}` : ""})`, {
      id: ich.id,
      name: ich.benutzername,
    });
    if (pruefungId) revalidatePath("/", "layout");
    return {
      ok: true,
      text: d.gleich
        ? "Läuft. Die KI schaut sich deine Unterlagen an und baut – das dauert ein paar Minuten. Fertige Seiten sind gleich da."
        : "Die KI schaut sich deine Unterlagen an und meldet sich unten mit einem Vorschlag und Rückfragen.",
      id,
    };
  });
}

/** Gespräch mit der KI vor dem Bauen: antworten, „Jetzt bauen“ oder abbrechen */
export async function selbstChatAktion(id: number, was: "antworten" | "bauen" | "abbrechen", text?: string): Promise<Ergebnis> {
  id = pruefeZahl(id, "id");
  was = pruefeAuswahl(was, ["antworten", "bauen", "abbrechen"] as const, "was");
  const antwort = pruefeTextOderNull(text ?? null, "text", 2000) ?? "";
  return mitStapel(id, { ki: was !== "abbrechen" }, async (ich) => {
    if (was !== "abbrechen") {
      const warten = bremse(was === "antworten" ? "stoffBauChat" : "stoffBau", ich.id);
      if (warten) return { ok: false, text: warteText(warten) };
    }
    return was === "antworten" ? stoffBauAntworten(ich, id, antwort) : was === "bauen" ? stoffBauBauen(ich, id) : stoffBauAbbrechen(ich, id);
  });
}

/** „Alle freigeben“ (falls die Auto-Freigabe etwas übrig ließ) bzw. „Alle übrigen verwerfen“ */
export async function selbstEntscheidenAktion(id: number, uebernehmen: boolean): Promise<Ergebnis> {
  id = pruefeZahl(id, "id");
  uebernehmen = pruefeWahr(uebernehmen, "uebernehmen");
  return mitStapel(id, {}, async (ich) => (uebernehmen ? stoffBauUebernehmen(ich, id) : stoffBauVerwerfen(ich, id)));
}

/** Ein Thema: freigeben, verwerfen oder mit Hinweis nochmal bauen (Plus) */
export async function selbstThemaAktion(id: number, themaId: string, was: "freigeben" | "verwerfen" | "nochmal", opt?: { kursId?: number | null; hinweis?: string }): Promise<Ergebnis> {
  id = pruefeZahl(id, "id");
  themaId = pruefeText(themaId, "themaId", 200);
  was = pruefeAuswahl(was, ["freigeben", "verwerfen", "nochmal"] as const, "was");
  const hinweis = pruefeTextOderNull(opt?.hinweis ?? null, "hinweis", 1000) ?? "";
  return mitStapel(id, { ki: was === "nochmal" }, async (ich) => {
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

/**
 * „Mein Stoff“ → Löschen: eigenes Thema „nur für dich“ (thema_info.privat, besitzerId = ich) mit allen Seiten löschen.
 * Was der Admin schon für die Klasse oder alle freigegeben hat (privat = false), bleibt – so steht es in den Rechtstexten.
 */
export async function meinThemaLoeschenAktion(themaId: string): Promise<Ergebnis> {
  themaId = pruefeText(themaId, "themaId", 200);
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (ich.ansichtVon) return { ok: false, text: "Nur ansehen: Ändern geht hier nicht." };
  try {
    const [info] = await db
      .select({ besitzerId: themaInfo.besitzerId, privat: themaInfo.privat })
      .from(themaInfo)
      .where(eq(themaInfo.themaId, themaId));
    if (!info || !info.privat || info.besitzerId !== ich.id) return { ok: false, text: "Dieses Thema kannst du nicht löschen." };
    await schuelerStoffLoeschen([themaId]);
    await protokollieren("info", "stoff", `Selbst bauen: ${themaId} von der Besitzerin/dem Besitzer gelöscht`, { id: ich.id, name: ich.benutzername });
    revalidatePath("/", "layout");
    return { ok: true, text: "Gelöscht." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "mein-stoff-loeschen") };
  }
}

/**
 * „Mein Stoff“ → „Mit meiner Klasse teilen“ (Schalter „klasse_teilen“, lib/klasse-teilen.ts): eigenes Thema „nur für
 * dich“ selbst mit der eigenen Klasse teilen – ohne Freigabe, auf eigene Verantwortung (Haken muss gesetzt sein).
 */
export async function meinThemaTeilenAktion(themaId: string, klasseId: number, verantwortung: boolean): Promise<Ergebnis> {
  themaId = pruefeText(themaId, "themaId", 200);
  klasseId = pruefeZahl(klasseId, "klasseId");
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (ich.ansichtVon) return { ok: false, text: "Nur ansehen: Ändern geht hier nicht." };
  if (verantwortung !== true) return { ok: false, text: "Bitte bestätige zuerst, dass du die Seiten geprüft hast." };
  try {
    const grund = await eigenesThemaTeilen(ich, themaId, klasseId);
    if (grund) return { ok: false, text: grund };
    await protokollieren("info", "stoff", `Selbst bauen: ${themaId} selbst mit Klasse ${klasseId} geteilt (ohne Freigabe)`, { id: ich.id, name: ich.benutzername }, { zielId: ich.id });
    revalidatePath("/", "layout");
    return { ok: true, text: "Geteilt – deine Klasse sieht die Lernseiten jetzt." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "mein-stoff-teilen") };
  }
}

/** „Mein Stoff“ → „Nicht mehr teilen“: selbst geteiltes Thema wieder „nur für dich“ */
export async function meinThemaNichtMehrTeilenAktion(themaId: string): Promise<Ergebnis> {
  themaId = pruefeText(themaId, "themaId", 200);
  const ich = await nutzerPflicht();
  const demo = demoSperre(ich);
  if (demo) return { ok: false, text: demo };
  if (ich.ansichtVon) return { ok: false, text: "Nur ansehen: Ändern geht hier nicht." };
  try {
    if (!(await geteiltesThemaZurueckziehen(themaId, ich.id))) return { ok: false, text: "Dieses Thema hast du nicht selbst geteilt." };
    await protokollieren("info", "stoff", `Selbst bauen: ${themaId} nicht mehr mit der Klasse geteilt (von der Besitzerin/dem Besitzer)`, { id: ich.id, name: ich.benutzername }, { zielId: ich.id });
    revalidatePath("/", "layout");
    return { ok: true, text: "Nicht mehr geteilt." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "mein-stoff-nicht-teilen") };
  }
}
