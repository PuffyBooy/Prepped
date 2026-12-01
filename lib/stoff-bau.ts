import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { and, desc, eq, gt, gte, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { fachInfo, kiAuftrag, kiNutzung, kurs, material, pruefung, stoffBau, stoffThema } from "@/lib/db/schema";
import { faecherLesen, RESERVIERT } from "@/lib/inhalte";
import { auftragAnlegen, auftragAusfuehren, kostenMikro, materialTeile, VORLAGEN, type Vorlage } from "@/lib/ki-bau";
import { kurseDerLehrkraft, themaInfoSetzen, themaZuweisen } from "@/lib/kurse";
import { dateiLoeschenWennFrei, materialUebernehmen } from "@/lib/material";
import { protokollieren } from "@/lib/protokoll";
import type { AktuellerNutzer } from "@/lib/session";
import { dbThemaAnlegen, dbThemaLesen, dbThemaLoeschen, eigeneThemaIds, fachAnlegen, freierSlug, seiteEinstellungen, seiteLoeschen, slugAus } from "@/lib/stoff";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";
import { heuteInWien } from "@/lib/zeit";
import { DATEN_REGEL, datenAttribut } from "@/lib/ki-sicher";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { istVoruebergehend, jobEinreihen, type JobKontext } from "@/lib/jobs";

/**
 * „Stoff hochladen → die KI macht Themen daraus“ – für den allgemeinen Stoff (Admin) und für Lehrkräfte (eigene Themen):
 * 1. Die KI liest das Material (große Stapel in Runden), erkennt Fach (oder schlägt ein neues vor), ordnet es in Themen
 *    (bestehende oder neue), erkennt Datum, Prüfung und welche Datei zu welchem Thema gehört, und plant pro Thema die Seiten.
 * 2. Jede Seite baut der normale KI-Seitenbau (lib/ki-bau.ts), eine nach der anderen, als Entwurf.
 * 3. Jedes Thema wird einzeln freigegeben, verworfen oder mit einem Hinweis nochmal gebaut.
 */

const SEITEN_ARTEN = ["stoff", "uebungen", "lernkarten", "probetest"] as const satisfies readonly Vorlage[];

/* ------------------------------ Typen ------------------------------ */

export type PlanSeite = { vorlage: Vorlage; schwerpunkt: string; auftragId: number | null; seiteId: number | null; status?: string; titel?: string };
export type ThemaStatus = "entwurf" | "freigegeben" | "verworfen";
export type PlanThema = {
  themaId: string;
  titel: string;
  neu: boolean;
  fach: string;
  fachNeu?: boolean;
  datum: string;
  pruefungId: number | null;
  materialIds: number[];
  materialNeu: number[];
  status: ThemaStatus;
  kursId?: number | null;
  seiten: PlanSeite[];
};
/** runden = wie viele Planungs-Runden schon fertig sind (nach einem Neustart geht es dort weiter) */
export type Plan = { hinweis: string; themen: PlanThema[]; runden?: number };

export type StoffBauEintrag = {
  id: number;
  status: string;
  fach: string | null;
  stufe: number | null;
  wofuer: string;
  fehler: string | null;
  erstelltAm: Date;
  dateien: number;
  kostenMikro: number;
  plan: null | {
    hinweis: string;
    // Omit: sonst ergäbe PlanSeite[] & (PlanSeite & …)[] beim .map() nur PlanSeite
    themen: (Omit<PlanThema, "seiten"> & { fachName: string; pruefungText: string; dateiNamen: string[]; seiten: (PlanSeite & { status: string; titel: string; hinweis: string })[] })[];
  };
};

type Ergebnis = { ok: boolean; text: string };

/* ------------------------------ Grenzen und Kosten ------------------------------ */

export type StapelGrenzen = { maxDateien: number; dateienProRunde: number; maxThemen: number; maxSeiten: number; seitenArten: readonly Vorlage[] };

/** Alle Grenzen eines Stapels an einer Stelle (später je nach Paket/Freemium unterschiedlich) */
export function stapelGrenzen(ich: AktuellerNutzer): StapelGrenzen {
  void ich;
  return { maxDateien: 100, dateienProRunde: 12, maxThemen: 12, maxSeiten: 4, seitenArten: SEITEN_ARTEN };
}

/**
 * GROBE Schätzung der Kosten vor dem Start (Millionstel Dollar, von–bis). Annahmen: Fotos ≈ 1.600 Tokens, PDFs ≈ eine
 * Seite pro 80 KB mit je ≈ 2.500 Tokens, Text ≈ 1 Token pro 4 Byte; ein Plan-Aufruf über alles; pro Thema (≈ 3 Dateien)
 * 2–3 Seiten, die je ihr Material lesen und ≈ 15.000 Tokens schreiben. Preise des größten Modells.
 */
export function kostenSchaetzung(dateien: { groesse: number; typ: string }[]): { vonMikro: number; bisMikro: number } {
  if (!dateien.length) return { vonMikro: 0, bisMikro: 0 };
  const tokens = (d: { groesse: number; typ: string }) => {
    const typ = d.typ.toLowerCase();
    const g = Math.max(0, d.groesse || 0);
    if (typ.startsWith("image/")) return 1_600;
    if (typ === "application/pdf") return Math.min(100, Math.max(1, Math.round(g / 80_000))) * 2_500;
    if (typ.startsWith("video/") || typ.startsWith("audio/")) return 15_000;
    return Math.min(60_000, Math.max(500, Math.round(g / 4 / 3)));
  };
  const summe = dateien.reduce((n, d) => n + tokens(d), 0);
  const themen = Math.min(12, Math.max(1, Math.ceil(dateien.length / 3)));
  const preis = (ein: number, aus: number) => kostenMikro("claude-opus-5-5", { input_tokens: ein, output_tokens: aus });
  const plan = preis(summe + 6_000, 3_000);
  const proSeite = summe / themen + 12_000;
  const von = plan + preis(proSeite * themen * 2, 15_000 * themen * 2);
  const bis = plan * 1.5 + preis(proSeite * themen * 3, 25_000 * themen * 3);
  return { vonMikro: Math.round(von), bisMikro: Math.round(bis) };
}

/* ------------------------------ Plan-Schema ------------------------------ */

/** Was die KI liefern muss (Structured Output) */
const planSchema = z.object({
  themen: z.array(
    z.object({
      /** Ordnername eines der Fächer – leer, wenn ein neues Fach vorgeschlagen wird */
      fach: z.string(),
      /** Name eines neuen Fachs, wenn keins passt – sonst leer */
      fachNeu: z.string(),
      titel: z.string(),
      beschreibung: z.string(),
      /** Ordnername eines bestehenden Themas, wenn das Material dazu passt – sonst leer (neues Thema) */
      bestehend: z.string(),
      /** JJJJ-MM-TT, wenn das Material ein Datum nennt – sonst leer */
      datum: z.string(),
      /** id einer kommenden Prüfung, 0 = keine */
      pruefung: z.number().int(),
      /** material-ids der Dateien, die zu diesem Thema gehören */
      dateien: z.array(z.number().int()),
      seiten: z.array(z.object({ art: z.enum(SEITEN_ARTEN), schwerpunkt: z.string() })),
    }),
  ),
  hinweis: z.string(),
});

/** Nachsichtig lesen: fehlende Felder (alte Antworten, KI-Unsinn) bekommen Standardwerte, kaputte Seiten fallen weg */
const seiteSchemaLesen = z.object({ art: z.enum(SEITEN_ARTEN), schwerpunkt: z.string().catch("") });
const planLesen = z.object({
  themen: z
    .array(
      z.object({
        fach: z.string().catch(""),
        fachNeu: z.string().catch(""),
        titel: z.string().catch(""),
        beschreibung: z.string().catch(""),
        bestehend: z.string().catch(""),
        datum: z.string().catch(""),
        pruefung: z.number().catch(0),
        dateien: z.array(z.unknown()).catch([]),
        seiten: z.array(z.unknown()).catch([]),
      }),
    )
    .catch([]),
  hinweis: z.string().catch(""),
});
type KiThema = z.infer<typeof planLesen>["themen"][number];

function systemText(g: StapelGrenzen) {
  return `Du ordnest Unterrichtsmaterial für „Prepped“, eine Lernplattform für Schülerinnen und Schüler (Österreich, AHS/BHS).
Aus dem Material sollen Lernseiten werden. Deine Aufgabe ist nur der Plan, die Seiten baut danach ein anderer Schritt.

- Fasse das Material in sinnvolle Themen zusammen (so wie im Unterricht: ein Thema = ein zusammenhängender Stoffbereich, z. B. „Lineare Funktionen“).
  Lieber wenige, gut abgegrenzte Themen als viele kleine. Höchstens ${g.maxThemen}.
- Fach: Ist ein Fach fest vorgegeben, gehören alle Themen dorthin („fach“ = dessen Ordnername, „fachNeu“ leer).
  Sonst wähle pro Thema das passende Fach aus der Liste („fach“ = Ordnername). Passt wirklich keins, lass „fach“ leer und
  schreib in „fachNeu“ den Namen eines neuen Fachs (z. B. „Psychologie und Philosophie“). Ein Stapel darf mehrere Fächer enthalten.
- Passt Material zu einem bestehenden Thema (auch wenn es anders heißt), nimm dessen Ordnernamen genau wie in der Liste als „bestehend“
  (die Seiten kommen dann dazu). Sonst „bestehend“ leer lassen.
- „datum“: Nennt das Material, wann der Stoff dran war (z. B. „Stunde vom 10.11.“), dieses Datum als JJJJ-MM-TT, sonst leer.
- „pruefung“: Gehört das Thema zu einer der genannten kommenden Prüfungen, deren id, sonst 0.
- „dateien“: die material-ids der Dateien, die zu diesem Thema gehören (eine Datei darf zu mehreren Themen gehören).
  Jede Datei sollte zu mindestens einem Thema gehören.
- Plane pro Thema die Seiten, die zum Material passen (höchstens ${g.maxSeiten}): „stoff“ (Zusammenfassung zum Lernen),
  „uebungen“ (Aufgaben mit Lösung), „lernkarten“ (Begriffe, Vokabeln, Formeln), „probetest“ (wie eine Schularbeit).
  Nicht jedes Thema braucht alles: Vokabeln eher Lernkarten, Mathematik eher Übungen und Probetest.
- „schwerpunkt“: ein bis zwei Sätze, was genau auf die Seite soll (welcher Teil des Materials).
- „titel“ kurz, „beschreibung“ ein Satz. Deutsch, österreichische Schulbegriffe.
- „hinweis“: was unklar oder unleserlich war (leer, wenn alles passt).

${DATEN_REGEL}`;
}

/* ------------------------------ Hilfen ------------------------------ */

const zahlen = (x: unknown) => (Array.isArray(x) ? x : []).filter((v): v is number => typeof v === "number" && Number.isInteger(v));

/** Nur plausible Daten: JJJJ-MM-TT, höchstens 1 Jahr in der Zukunft, höchstens 2 Jahre alt – sonst heute */
export function datumPruefen(d: string, heute: string) {
  const m = /^\d{4}-\d{2}-\d{2}$/.exec(d.trim());
  if (!m) return heute;
  const t = Date.parse(`${m[0]}T00:00:00Z`);
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== m[0]) return heute;
  const h = Date.parse(`${heute}T00:00:00Z`);
  const tag = 86_400_000;
  if (t > h + 366 * tag || t < h - 2 * 366 * tag) return heute;
  return m[0];
}

/** Alte Pläne (ohne die neuen Felder) mit Standardwerten auffüllen */
function planNormal(roh: unknown, b: { fach: string | null; pruefungId: number | null; status: string; kursId?: number | null; erstelltAm?: Date }): Plan | null {
  if (!roh || typeof roh !== "object") return null;
  const p = roh as Partial<Plan>;
  const standardStatus: ThemaStatus = b.status === "uebernommen" ? "freigegeben" : b.status === "verworfen" ? "verworfen" : "entwurf";
  return {
    hinweis: typeof p.hinweis === "string" ? p.hinweis : "",
    runden: typeof p.runden === "number" ? p.runden : undefined,
    themen: (Array.isArray(p.themen) ? p.themen : []).map((t) => ({
      themaId: String(t.themaId ?? ""),
      titel: String(t.titel ?? ""),
      neu: Boolean(t.neu),
      fach: typeof t.fach === "string" && t.fach ? t.fach : (b.fach ?? String(t.themaId ?? "").split("/")[0]),
      fachNeu: Boolean(t.fachNeu),
      datum: typeof t.datum === "string" ? t.datum : (b.erstelltAm ? heuteInWien(b.erstelltAm) : ""),
      pruefungId: typeof t.pruefungId === "number" ? t.pruefungId : t.pruefungId === null ? null : b.pruefungId,
      materialIds: zahlen(t.materialIds),
      materialNeu: zahlen(t.materialNeu),
      status: t.status === "freigegeben" || t.status === "verworfen" || t.status === "entwurf" ? t.status : standardStatus,
      kursId: typeof t.kursId === "number" ? t.kursId : (b.kursId ?? null),
      seiten: Array.isArray(t.seiten) ? t.seiten : [],
    })),
  };
}

async function bauLesen(id: number, userId: string) {
  const [b] = await db.select().from(stoffBau).where(and(eq(stoffBau.id, id), eq(stoffBau.userId, userId)));
  return b ?? null;
}

/** Plan frisch lesen, ändern, speichern (der Job und die Person können gleichzeitig am Plan arbeiten) */
async function planAendern(id: number, aendern: (p: Plan, b: typeof stoffBau.$inferSelect) => void | Promise<void>, status?: string) {
  const [b] = await db.select().from(stoffBau).where(eq(stoffBau.id, id));
  const plan = b ? planNormal(b.plan, b) : null;
  if (!b || !plan) return null;
  await aendern(plan, b);
  await db
    .update(stoffBau)
    .set({ plan, ...(status ? { status } : {}), ...(status === "fertig" ? { fertigAm: new Date() } : {}) })
    .where(eq(stoffBau.id, id));
  return plan;
}

async function planSpeichern(id: number, plan: Plan, status?: string) {
  await db
    .update(stoffBau)
    .set({ plan, ...(status ? { status } : {}), ...(status === "fertig" ? { fertigAm: new Date() } : {}) })
    .where(eq(stoffBau.id, id));
}

async function letzteNutzungId() {
  const [z] = await db.select({ m: sql<number>`coalesce(max(${kiNutzung.id}), 0)::int` }).from(kiNutzung);
  return Number(z?.m ?? 0);
}

/** Kosten seit `vorher` (KI-Nutzung dieser Person) dem Stapel anrechnen */
async function kostenAnrechnen(id: number, userId: string, vorher: number) {
  const [z] = await db
    .select({ s: sql<string>`coalesce(sum(${kiNutzung.kostenMikro}), 0)` })
    .from(kiNutzung)
    .where(and(eq(kiNutzung.userId, userId), gt(kiNutzung.id, vorher)));
  const n = Number(z?.s ?? 0);
  if (n > 0) await db.update(stoffBau).set({ kostenMikro: sql`${stoffBau.kostenMikro} + ${n}` }).where(eq(stoffBau.id, id));
}

/** Kommende Prüfungen, die diese Person sieht (Admin alle, Lehrkraft die ihrer Kurse) */
async function kommendePruefungen(ich: AktuellerNutzer) {
  const heute = heuteInWien();
  if (ich.rolle === "admin") return db.select().from(pruefung).where(gte(pruefung.datum, heute)).orderBy(pruefung.datum).limit(60);
  const kursIds = (await kurseDerLehrkraft(ich)).map((k) => k.id);
  if (!kursIds.length) return [];
  return db.select().from(pruefung).where(and(gte(pruefung.datum, heute), inArray(pruefung.kursId, kursIds))).orderBy(pruefung.datum).limit(60);
}

/** Leeres Fach löschen, das dieser Stapel angelegt hat */
async function fachLoeschenWennLeer(slug: string) {
  const [t] = await db.select({ n: sql<number>`count(*)::int` }).from(stoffThema).where(eq(stoffThema.fach, slug));
  const [k] = await db.select({ n: sql<number>`count(*)::int` }).from(kurs).where(eq(kurs.fach, slug));
  const [p] = await db.select({ n: sql<number>`count(*)::int` }).from(pruefung).where(eq(pruefung.fach, slug));
  if ((t?.n ?? 0) + (k?.n ?? 0) + (p?.n ?? 0) === 0) await db.delete(fachInfo).where(eq(fachInfo.slug, slug));
}

/* ------------------------------ Starten ------------------------------ */

export async function stoffBauStarten(
  ich: AktuellerNutzer,
  d: { fach: string | null; stufe: number | null; wofuer: string; pruefungId: number | null; hinweis: string; materialIds: number[]; kursId?: number | null },
): Promise<number> {
  const [neu] = await db
    .insert(stoffBau)
    .values({
      userId: ich.id,
      fach: d.fach || null,
      stufe: d.stufe,
      wofuer: d.wofuer,
      pruefungId: d.pruefungId,
      hinweis: d.hinweis,
      materialIds: d.materialIds,
      kursId: d.kursId ?? null,
    })
    .returning({ id: stoffBau.id });
  await jobEinreihen("stoff_bau", { id: neu.id, ich }, { schluessel: `stoff_bau:${neu.id}`, userId: ich.id });
  return neu.id;
}

/* ------------------------------ Planen ------------------------------ */

type BekanntesThema = { id: string; fach: string; slug: string; titel: string };

export async function bauAusfuehren(id: number, ich: AktuellerNutzer, k?: JobKontext) {
  const [b] = await db.select().from(stoffBau).where(eq(stoffBau.id, id));
  if (!b || (b.status !== "plant" && b.status !== "baut")) return;
  try {
    // nach einem Neustart (oder „nochmal“): der Plan steht schon – nur die fehlenden Seiten bauen
    if (b.status === "baut" && b.plan && typeof b.plan === "object") return await seitenBauen(id, ich);
    const g = stapelGrenzen(ich);
    const ids = zahlen(b.materialIds).slice(0, g.maxDateien);
    const runden: number[][] = [];
    for (let i = 0; i < ids.length; i += g.dateienProRunde) runden.push(ids.slice(i, i + g.dateienProRunde));
    if (!runden.length) throw new NutzerFehler("Kein Material ausgewählt.");
    const plan: Plan = planNormal(b.plan, b) ?? { hinweis: "", themen: [], runden: 0 };
    for (let r = plan.runden ?? 0; r < runden.length; r++) {
      await rundePlanen(b, plan, ich, g, runden[r], r, runden.length);
      plan.runden = r + 1;
      await planSpeichern(id, plan);
    }
    // Dateien, die die KI keinem Thema zugeordnet hat
    const zugeordnet = new Set(plan.themen.flatMap((t) => t.materialIds));
    const ohne = ids.filter((x) => !zugeordnet.has(x));
    if (ohne.length && plan.themen.length) {
      const namen = await db.select({ titel: material.titel }).from(material).where(inArray(material.id, ohne));
      if (namen.length) plan.hinweis = [plan.hinweis, `Keinem Thema zugeordnet: ${namen.map((n) => `„${n.titel}“`).join(", ")}.`].filter(Boolean).join(" ");
    }
    if (!plan.themen.length) throw new NutzerFehler([plan.hinweis, "Die KI hat keinen brauchbaren Plan geliefert. Bitte nochmal versuchen."].filter(Boolean).join(" "));
    await planSpeichern(id, plan, "baut");
    await seitenBauen(id, ich);
  } catch (err) {
    // KI überlastet, Netz weg …: später nochmal (Status bleibt, die Warteschlange wiederholt; fertige Runden bleiben)
    if (k && !k.letzterVersuch && istVoruebergehend(err)) throw err;
    // Lehrkraft/Admin sehen nur NutzerFehler-Texte; alles andere steht mit Fehler-Nummer im Server-Log
    const text = err instanceof Anthropic.APIError ? fehlerText(err, "stoff-bau", `Fehler der KI (${err.status ?? "?"}). Bitte später nochmal versuchen.`) : fehlerText(err, "stoff-bau");
    await db.update(stoffBau).set({ status: "fehler", fehler: text, fertigAm: new Date() }).where(eq(stoffBau.id, id));
    await protokollieren("warnung", "ki", `Stoff-Bau #${id} fehlgeschlagen: ${text}`.slice(0, 900), { id: ich.id, name: ich.benutzername });
  }
}

/** Eine Runde: ein Planungsaufruf für einen Teil des Materials, dann Themen, Material und Seiten-Aufträge anlegen */
async function rundePlanen(b: typeof stoffBau.$inferSelect, plan: Plan, ich: AktuellerNutzer, g: StapelGrenzen, ids: number[], runde: number, rundenGesamt: number) {
  const admin = ich.rolle === "admin";
  const heute = heuteInWien();
  const e = await tutorEinstellungenLesen();
  const faecher = await faecherLesen({ auchUnsichtbare: true, auchLeere: true });
  const fachName = new Map(faecher.map((f) => [f.slug, f.name]));
  const fest = b.fach && fachName.has(b.fach) ? b.fach : null;
  if (b.fach && !fest) throw new NutzerFehler("Dieses Fach gibt es nicht mehr.");

  // bestehende Themen: Admin alle (des Fachs), Lehrkraft nur ihre eigenen; dazu die Themen aus früheren Runden
  const eigene = admin ? null : await eigeneThemaIds(ich);
  const bekannt = new Map<string, BekanntesThema>();
  for (const f of faecher) {
    if (fest && f.slug !== fest) continue;
    for (const t of f.themen) if (!eigene || eigene.has(t.id)) bekannt.set(t.id, { id: t.id, fach: t.fach, slug: t.slug, titel: t.titel });
  }
  for (const t of plan.themen) {
    if (t.status === "verworfen" || (fest && t.fach !== fest)) continue;
    const [fach, slug] = t.themaId.split("/");
    bekannt.set(t.themaId, { id: t.themaId, fach, slug, titel: t.titel });
  }
  const pruefungen = await kommendePruefungen(ich);
  const pruefungNachId = new Map(pruefungen.map((p) => [p.id, p]));
  const [formPruefung] = b.pruefungId ? await db.select().from(pruefung).where(eq(pruefung.id, b.pruefungId)) : [];

  const hinweise: string[] = [];
  const teile = await materialTeile(ids, hinweise, { kennzeichnen: true });
  if (!teile.length) {
    if (rundenGesamt === 1) throw new NutzerFehler(hinweise.join(" ") || "Kein lesbares Material.");
    plan.hinweis = [plan.hinweis, ...hinweise].filter(Boolean).join(" ");
    return;
  }
  const dateien = await db.select().from(material).where(inArray(material.id, ids));
  const wer = admin ? "des Admins" : "der Lehrkraft";
  const themenListe = [...bekannt.values()];

  const kopf = [
    fest
      ? `Fach: ${fachName.get(fest)} (${fest}) – alle Themen in dieses Fach.`
      : `Fächer (Ordnername: Name):\n${faecher.map((f) => `- ${f.slug}: ${f.name}`).join("\n")}\nPasst keins, lass „fach“ leer und schlag in „fachNeu“ ein neues Fach vor.`,
    b.stufe ? `Für die ${b.stufe}. Klasse Gymnasium (AHS)` : "",
    b.wofuer ? `Wofür: ${b.wofuer}` : "",
    fest
      ? themenListe.length
        ? `Bestehende Themen (Ordnername: Titel):\n${themenListe.map((t) => `- ${t.slug}: ${datenAttribut(t.titel)}`).join("\n")}`
        : "Es gibt noch keine Themen in diesem Fach."
      : themenListe.length
        ? `Bestehende Themen (Fach/Ordnername: Titel):\n${themenListe.slice(0, 400).map((t) => `- ${t.id}: ${datenAttribut(t.titel)}`).join("\n")}`
        : "Es gibt noch keine passenden Themen.",
    `Heutiges Datum: ${heute}`,
    pruefungen.length
      ? `Kommende Prüfungen (id: Fach – Titel, Datum):\n${pruefungen.map((p) => `- ${p.id}: ${fachName.get(p.fach) ?? p.fach} – ${datenAttribut(p.titel)}, ${p.datum}`).join("\n")}`
      : "Keine kommenden Prüfungen bekannt („pruefung“ = 0).",
    formPruefung ? `Gewählte Prüfung: ${datenAttribut(formPruefung.titel)} (id ${formPruefung.id}) – gilt für alle Themen im Fach ${fachName.get(formPruefung.fach) ?? formPruefung.fach}.` : "",
    `Dateien (material-id: Titel):\n${dateien.map((m) => `- ${m.id}: ${datenAttribut(m.titel)}`).join("\n")}`,
    rundenGesamt > 1
      ? `Das ist Teil ${runde + 1} von ${rundenGesamt} des Materials. Themen aus früheren Teilen stehen oben bei den bestehenden Themen – nimm sie als „bestehend“, statt sie doppelt anzulegen.`
      : "",
    b.hinweis ? `Hinweis ${wer}: ${b.hinweis}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const vorher = await letzteNutzungId();
  const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 2, timeout: 10 * 60_000 });
  const antwort = await client.beta.messages
    .stream({
      model: e.modellSeiten,
      max_tokens: 16000,
      system: systemText(g),
      messages: [{ role: "user", content: [{ type: "text", text: kopf }, ...teile, { type: "text", text: "Ordne das Material in Themen und plane die Seiten." }] }],
      output_config: { effort: e.effortSeiten, format: zodOutputFormat(planSchema) },
    })
    .finalMessage();
  await db.insert(kiNutzung).values({
    userId: ich.id,
    zweck: "stoff_plan",
    modell: antwort.model,
    eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
    ausgabeTokens: antwort.usage.output_tokens,
    kostenMikro: kostenMikro(antwort.model, antwort.usage),
  });
  // Plan-Aufruf und ggf. das Abschreiben großer PDFs gehören zu diesem Stapel
  await kostenAnrechnen(b.id, ich.id, vorher);
  if (antwort.stop_reason === "refusal") throw new NutzerFehler("Die KI hat das Material abgelehnt.");
  let roh: unknown = null;
  try {
    roh = JSON.parse(antwort.content.map((x) => (x.type === "text" ? x.text : "")).join(""));
  } catch {
    roh = null;
  }
  const gelesen = planLesen.safeParse(roh ?? {});
  const kiThemen = gelesen.success ? gelesen.data.themen : [];
  plan.hinweis = [plan.hinweis, gelesen.success ? gelesen.data.hinweis.trim() : "", ...hinweise].filter(Boolean).join(" ");
  if (!kiThemen.length) {
    if (rundenGesamt === 1) throw new NutzerFehler("Die KI hat keinen brauchbaren Plan geliefert. Bitte nochmal versuchen.");
    plan.hinweis = [plan.hinweis, `Teil ${runde + 1}: kein brauchbarer Plan.`].join(" ");
    return;
  }

  // neue Fächer: Name → Slug (innerhalb des Stapels nur einmal anlegen)
  const fachSlugs = new Set([...faecher.map((f) => f.slug)]);
  const neueFaecher = new Map<string, string>();
  for (const t of plan.themen) if (t.fachNeu) neueFaecher.set((fachName.get(t.fach) ?? t.fach).toLowerCase(), t.fach);
  const nachName = new Map(faecher.map((f) => [f.name.trim().toLowerCase(), f.slug]));

  const fachFinden = async (t: KiThema): Promise<{ fach: string; neu: boolean } | null> => {
    if (fest) return { fach: fest, neu: false };
    const slug = t.fach.trim().toLowerCase();
    if (slug && fachName.has(slug)) return { fach: slug, neu: neueFaecher.has((fachName.get(slug) ?? "").toLowerCase()) };
    // „bestehend“ als „fach/thema“ verrät das Fach
    const best = bekannt.get(t.bestehend.trim());
    if (best) return { fach: best.fach, neu: false };
    const name = t.fachNeu.trim().slice(0, 60);
    if (!name) return null;
    const vorhanden = nachName.get(name.toLowerCase()) ?? neueFaecher.get(name.toLowerCase());
    if (vorhanden) return { fach: vorhanden, neu: neueFaecher.has(name.toLowerCase()) };
    const neuSlug = freierSlug(slugAus(name) === "seite" ? "fach" : slugAus(name), fachSlugs, RESERVIERT);
    await fachAnlegen(ich, neuSlug, name);
    fachSlugs.add(neuSlug);
    fachName.set(neuSlug, name);
    neueFaecher.set(name.toLowerCase(), neuSlug);
    return { fach: neuSlug, neu: true };
  };

  const themaFinden = (t: KiThema, fach: string): BekanntesThema | undefined => {
    const w = t.bestehend.trim();
    if (!w) return undefined;
    const direkt = bekannt.get(w) ?? bekannt.get(`${fach}/${w}`);
    if (direkt && direkt.fach === fach) return direkt;
    return undefined;
  };

  const erlaubteIds = new Set(ids);
  const belegtJeFach = new Map<string, Set<string>>();
  const belegt = async (fach: string) => {
    let s = belegtJeFach.get(fach);
    if (!s) {
      const z = await db.select({ slug: stoffThema.slug }).from(stoffThema).where(eq(stoffThema.fach, fach));
      s = new Set([...z.map((x) => x.slug), ...(faecher.find((f) => f.slug === fach)?.themen.map((x) => x.slug) ?? [])]);
      belegtJeFach.set(fach, s);
    }
    return s;
  };

  // welche Datei zu welchen Themen gehört (für das Material am Ende)
  const dateiThemen = new Map<number, PlanThema[]>();
  const einzigesThema = kiThemen.length === 1;

  for (const t of kiThemen) {
    const titel = t.titel.trim().slice(0, 120);
    const f = await fachFinden(t);
    if (!f) {
      plan.hinweis = [plan.hinweis, `Thema „${titel || "ohne Titel"}“: kein passendes Fach – übersprungen.`].join(" ").trim();
      continue;
    }
    const alt = themaFinden(t, f.fach);
    let pt = alt ? plan.themen.find((x) => x.themaId === alt.id && x.status === "entwurf") : undefined;
    if (!pt) {
      if (plan.themen.filter((x) => x.status !== "verworfen").length >= g.maxThemen) {
        plan.hinweis = [plan.hinweis, `Mehr als ${g.maxThemen} Themen – „${titel}“ wurde weggelassen.`].join(" ").trim();
        continue;
      }
      const datum = datumPruefen(t.datum, heute);
      let themaId: string;
      if (alt) {
        themaId = alt.id;
      } else {
        const frei = await belegt(f.fach);
        const slug = freierSlug(slugAus(titel || "thema"), frei);
        frei.add(slug);
        const neu = await dbThemaAnlegen(ich, f.fach, slug, { titel: titel || "Neues Thema", datum, beschreibung: t.beschreibung.trim().slice(0, 300) });
        // Entwurf: bis zur Freigabe für Schüler unsichtbar
        await db.update(stoffThema).set({ sichtbar: false }).where(eq(stoffThema.id, neu.id));
        themaId = `${f.fach}/${slug}`;
        bekannt.set(themaId, { id: themaId, fach: f.fach, slug, titel: titel || "Neues Thema" });
      }
      // Prüfung: die im Formular gewählte gilt für alle Themen ihres Fachs; sonst die der KI (wenn sie passt)
      const kiPruefung = pruefungNachId.get(Math.trunc(t.pruefung));
      const pruefungId = formPruefung && formPruefung.fach === f.fach ? formPruefung.id : kiPruefung && kiPruefung.fach === f.fach ? kiPruefung.id : null;
      pt = {
        themaId,
        titel: alt?.titel ?? (titel || "Neues Thema"),
        neu: !alt,
        fach: f.fach,
        fachNeu: f.neu,
        datum,
        pruefungId,
        materialIds: [],
        materialNeu: [],
        status: "entwurf",
        kursId: b.kursId ?? null,
        seiten: [],
      };
      plan.themen.push(pt);
    }
    // Dateien dieses Themas (unbekannte ids fallen weg)
    const meine = [...new Set(t.dateien.filter((x): x is number => typeof x === "number" && erlaubteIds.has(x)))];
    const fuerThema = meine.length ? meine : einzigesThema ? ids : [];
    for (const mid of fuerThema) {
      if (!pt.materialIds.includes(mid)) pt.materialIds.push(mid);
      dateiThemen.set(mid, [...(dateiThemen.get(mid) ?? []).filter((x) => x !== pt), pt]);
    }
    // Seiten (Aufträge), höchstens maxSeiten pro Thema
    for (const roheSeite of t.seiten) {
      if (pt.seiten.length >= g.maxSeiten) break;
      const s = seiteSchemaLesen.safeParse(roheSeite);
      if (!s.success || !g.seitenArten.includes(s.data.art)) continue;
      const auftrag = [s.data.schwerpunkt, b.wofuer ? `Der Stoff ist für: ${b.wofuer}.` : "", b.hinweis ? `Hinweis ${wer}: ${b.hinweis}` : ""].filter(Boolean).join("\n");
      const auftragId = await auftragAnlegen(ich, { art: "neu", themaId: pt.themaId, vorlage: s.data.art, auftrag, materialIds: meine.length ? meine : ids });
      pt.seiten.push({ vorlage: s.data.art, schwerpunkt: s.data.schwerpunkt, auftragId, seiteId: null });
    }
  }

  // Material den Themen zuordnen: ohne Thema → direkt; mehrere Themen oder schon vergeben → geteilter neuer Eintrag
  for (const m of dateien) {
    const themen = dateiThemen.get(m.id) ?? [];
    let frei = !m.themaId;
    for (const pt of themen) {
      if (m.themaId === pt.themaId) continue;
      if (frei) {
        await db.update(material).set({ themaId: pt.themaId }).where(eq(material.id, m.id));
        frei = false;
      } else {
        const neuId = await materialUebernehmen(ich, m, pt.themaId);
        pt.materialNeu.push(neuId);
      }
    }
  }
}

/* ------------------------------ Seiten bauen ------------------------------ */

const ENDSTATUS = new Set(["uebernommen", "fertig", "fehler", "verworfen"]);

function offeneSeite(plan: Plan) {
  for (const t of plan.themen) {
    if (t.status === "verworfen") continue;
    for (const s of t.seiten) if (s.auftragId && !s.seiteId && !ENDSTATUS.has(s.status ?? "")) return s;
  }
  return null;
}

function stapelStatus(plan: Plan) {
  return plan.themen.length && plan.themen.every((t) => t.status !== "entwurf") ? "erledigt" : "fertig";
}

/** Seiten bauen, eine nach der anderen; der Plan wird jedes Mal frisch gelesen (dazwischen kann „nochmal“ Seiten anfügen) */
async function seitenBauen(id: number, ich: AktuellerNutzer) {
  for (let i = 0; i < 200; i++) {
    const [b] = await db.select().from(stoffBau).where(eq(stoffBau.id, id));
    const plan = b ? planNormal(b.plan, b) : null;
    if (!b || !plan) return;
    const s = offeneSeite(plan);
    if (!s || !s.auftragId) break;
    const auftragId = s.auftragId;
    const vorher = await letzteNutzungId();
    await auftragAusfuehren(auftragId, ich);
    await kostenAnrechnen(id, ich.id, vorher);
    const [a] = await db.select({ seiteId: kiAuftrag.seiteId, status: kiAuftrag.status }).from(kiAuftrag).where(eq(kiAuftrag.id, auftragId));
    await planAendern(id, (p) => {
      for (const t of p.themen)
        for (const x of t.seiten)
          if (x.auftragId === auftragId) {
            x.seiteId = a?.seiteId ?? null;
            // unverändert „wartet/laeuft“ hieße: nichts passiert – dann als Fehler markieren, sonst Endlosschleife
            x.status = a && ENDSTATUS.has(a.status) ? a.status : "fehler";
          }
    });
  }
  const plan = await planAendern(id, () => {});
  if (!plan) return;
  const status = stapelStatus(plan);
  await db.update(stoffBau).set({ status, fertigAm: new Date() }).where(eq(stoffBau.id, id));
  const fach = [...new Set(plan.themen.map((t) => t.fach))].join(", ");
  await protokollieren("info", "ki", `Stoff-Bau #${id} (${fach}): ${plan.themen.length} Themen, ${plan.themen.reduce((n, t) => n + t.seiten.length, 0)} Seiten`, { id: ich.id, name: ich.benutzername });
}

/* ------------------------------ Liste ------------------------------ */

/** Die letzten Stapel mit dem Stand jeder Seite, Fach-Namen, Prüfung, Dateinamen und Kosten */
export async function stoffBauListe(userId: string): Promise<StoffBauEintrag[]> {
  const liste = await db.select().from(stoffBau).where(eq(stoffBau.userId, userId)).orderBy(desc(stoffBau.erstelltAm)).limit(10);
  const plaene = new Map(liste.map((b) => [b.id, planNormal(b.plan, b)]));
  const alle = [...plaene.values()].flatMap((p) => p?.themen ?? []);
  const auftragIds = alle.flatMap((t) => t.seiten.map((s) => s.auftragId).filter((x): x is number => Boolean(x)));
  const materialIds = [...new Set(alle.flatMap((t) => t.materialIds))];
  const pruefungIds = [...new Set(alle.map((t) => t.pruefungId).filter((x): x is number => Boolean(x)))];
  const [auftraege, dateien, pruefungen, faecher] = await Promise.all([
    auftragIds.length
      ? db.select({ id: kiAuftrag.id, status: kiAuftrag.status, seiteId: kiAuftrag.seiteId, ergebnis: kiAuftrag.ergebnis, fehler: kiAuftrag.fehler }).from(kiAuftrag).where(inArray(kiAuftrag.id, auftragIds))
      : [],
    materialIds.length ? db.select({ id: material.id, titel: material.titel, dateiname: material.dateiname }).from(material).where(inArray(material.id, materialIds)) : [],
    pruefungIds.length ? db.select({ id: pruefung.id, titel: pruefung.titel, datum: pruefung.datum }).from(pruefung).where(inArray(pruefung.id, pruefungIds)) : [],
    db.select({ slug: fachInfo.slug, name: fachInfo.name }).from(fachInfo),
  ]);
  const nachId = new Map(auftraege.map((a) => [a.id, a]));
  const dateiName = new Map(dateien.map((m) => [m.id, m.titel || m.dateiname]));
  const pruefungText = new Map(pruefungen.map((p) => [p.id, `${p.titel} (${p.datum.split("-").reverse().join(".")})`]));
  const fachName = new Map(faecher.map((f) => [f.slug, f.name]));
  const fachAnzeige = (slug: string) => fachName.get(slug) ?? slug.charAt(0).toUpperCase() + slug.slice(1);
  return liste.map((b) => {
    const plan = plaene.get(b.id) ?? null;
    return {
      id: b.id,
      status: b.status,
      fach: b.fach,
      stufe: b.stufe,
      wofuer: b.wofuer,
      fehler: b.fehler,
      erstelltAm: b.erstelltAm,
      dateien: zahlen(b.materialIds).length,
      kostenMikro: Number(b.kostenMikro ?? 0),
      plan: plan
        ? {
            hinweis: plan.hinweis,
            themen: plan.themen.map((t) => ({
              ...t,
              fachName: fachAnzeige(t.fach),
              pruefungText: t.pruefungId ? (pruefungText.get(t.pruefungId) ?? "") : "",
              dateiNamen: t.materialIds.map((x) => dateiName.get(x)).filter((x): x is string => Boolean(x)),
              seiten: t.seiten.map((s) => {
                const a = s.auftragId ? nachId.get(s.auftragId) : undefined;
                const erg = a?.ergebnis as { titel?: string; hinweis?: string } | null | undefined;
                return {
                  ...s,
                  status: a?.status ?? s.status ?? "wartet",
                  seiteId: a?.seiteId ?? s.seiteId,
                  titel: erg?.titel ?? VORLAGEN[s.vorlage]?.name ?? s.vorlage,
                  hinweis: erg?.hinweis ?? a?.fehler ?? "",
                };
              }),
            })),
          }
        : null,
    };
  });
}

/* ------------------------------ Entscheiden (je Thema) ------------------------------ */

async function themaZumEntscheiden(ich: AktuellerNutzer, bauId: number, themaId: string) {
  const b = await bauLesen(bauId, ich.id);
  const plan = b ? planNormal(b.plan, b) : null;
  if (!b || !plan) return { fehler: "Diesen Stapel gibt es nicht." } as const;
  if (b.status === "plant") return { fehler: "Die KI plant noch – bitte warten." } as const;
  const t = plan.themen.find((x) => x.themaId === themaId);
  if (!t) return { fehler: "Dieses Thema gehört nicht zu diesem Stapel." } as const;
  if (t.status !== "entwurf") return { fehler: t.status === "freigegeben" ? "Schon freigegeben." : "Schon verworfen." } as const;
  const ids = t.seiten.map((s) => s.auftragId).filter((x): x is number => Boolean(x));
  const laufend = ids.length
    ? await db.select({ id: kiAuftrag.id }).from(kiAuftrag).where(and(inArray(kiAuftrag.id, ids), inArray(kiAuftrag.status, ["wartet", "laeuft"])))
    : [];
  return { b, t, laufend: laufend.length > 0 } as const;
}

/** Status eines Themas im Plan setzen; sind alle entschieden (und nichts läuft), ist der Stapel erledigt */
async function themaStatusSetzen(bauId: number, themaId: string, status: ThemaStatus, extra: Partial<PlanThema> = {}) {
  let alle = false;
  const [b] = await db.select({ status: stoffBau.status }).from(stoffBau).where(eq(stoffBau.id, bauId));
  await planAendern(bauId, (p) => {
    const t = p.themen.find((x) => x.themaId === themaId);
    if (t) Object.assign(t, extra, { status });
    alle = stapelStatus(p) === "erledigt";
  });
  if (alle && b && b.status !== "baut" && b.status !== "plant") await db.update(stoffBau).set({ status: "erledigt" }).where(eq(stoffBau.id, bauId));
}

/**
 * Ein Thema freigeben.
 * Admin: Seiten sichtbar, neues Thema sichtbar + allgemein (gehört niemandem) mit Stufe und „wofür“, Prüfung verknüpfen.
 * Lehrkraft: Thema bleibt ihres, Seiten + Thema sichtbar, optional einem ihrer Kurse zuweisen; Prüfung nur aus ihren Kursen.
 */
export async function stoffBauThemaFreigeben(ich: AktuellerNutzer, bauId: number, themaId: string, opt: { kursId?: number | null } = {}): Promise<Ergebnis> {
  const r = await themaZumEntscheiden(ich, bauId, themaId);
  if ("fehler" in r) return { ok: false, text: r.fehler ?? "" };
  const { b, t, laufend } = r;
  if (laufend) return { ok: false, text: "Die Seiten dieses Themas werden noch gebaut – bitte warten." };
  const admin = ich.rolle === "admin";
  const [fach, slug] = t.themaId.split("/");

  // Lehrkraft: Kurs prüfen (nur eigene Kurse, passendes Fach)
  let kursId: number | null = null;
  let kursIds: number[] = [];
  if (!admin) {
    const kurse = await kurseDerLehrkraft(ich);
    kursIds = kurse.map((k) => k.id);
    kursId = opt.kursId !== undefined ? opt.kursId : (t.kursId ?? b.kursId ?? null);
    if (kursId) {
      const k = kurse.find((x) => x.id === kursId);
      if (!k) return { ok: false, text: "Diesen Kurs unterrichtest du nicht." };
      if (k.fach !== fach) {
        if (opt.kursId) return { ok: false, text: "Dieser Kurs passt nicht zum Fach des Themas." };
        kursId = null; // Standard-Kurs des Stapels passt nicht zu diesem Fach: dann ohne Kurs
      }
    }
  }

  const seitenIds = t.seiten.map((s) => s.seiteId).filter((x): x is number => Boolean(x));
  for (const sid of seitenIds) await seiteEinstellungen(sid, { sichtbar: true });
  if (t.neu) {
    const th = await dbThemaLesen(fach, slug);
    if (th) await db.update(stoffThema).set({ sichtbar: true }).where(eq(stoffThema.id, th.id));
    if (admin) await themaInfoSetzen(t.themaId, { besitzerId: null, stufe: b.stufe, wofuer: b.wofuer });
    else if (b.wofuer) await themaInfoSetzen(t.themaId, { wofuer: b.wofuer });
  } else if (b.wofuer) {
    await themaInfoSetzen(t.themaId, { wofuer: b.wofuer });
  }
  if (kursId) await themaZuweisen(kursId, t.themaId, true);

  // Prüfung verknüpfen (Admin: passt zum Fach; Lehrkraft: zusätzlich aus einem ihrer Kurse)
  if (t.pruefungId) {
    const [p] = await db.select().from(pruefung).where(eq(pruefung.id, t.pruefungId));
    if (p && p.fach === fach && (admin || (p.kursId !== null && kursIds.includes(p.kursId)))) {
      await db.update(pruefung).set({ themen: [...new Set([...p.themen, slug])] }).where(eq(pruefung.id, p.id));
    }
  }
  const auftragIds = t.seiten.map((s) => s.auftragId).filter((x): x is number => Boolean(x));
  if (auftragIds.length) await db.update(kiAuftrag).set({ status: "uebernommen" }).where(inArray(kiAuftrag.id, auftragIds));
  await themaStatusSetzen(bauId, themaId, "freigegeben", admin ? {} : { kursId });
  await protokollieren("info", "stoff", `Stoff-Bau #${bauId}: ${t.themaId} freigegeben (${seitenIds.length} Seiten)${admin && b.stufe ? `, Stufe ${b.stufe}` : ""}`, {
    id: ich.id,
    name: ich.benutzername,
  });
  return { ok: true, text: `Freigegeben – ${seitenIds.length} ${seitenIds.length === 1 ? "Seite ist" : "Seiten sind"} jetzt da.` };
}

/** Ein Thema verwerfen: gebaute Seiten löschen, neues Thema löschen, Material zurücksetzen, leeres neues Fach löschen */
export async function stoffBauThemaVerwerfen(ich: AktuellerNutzer, bauId: number, themaId: string): Promise<Ergebnis> {
  const r = await themaZumEntscheiden(ich, bauId, themaId);
  if ("fehler" in r) return { ok: false, text: r.fehler ?? "" };
  const { t, laufend } = r;
  if (laufend) return { ok: false, text: "Die Seiten dieses Themas werden noch gebaut – bitte warten." };
  await themaAufraeumen(t);
  await themaStatusSetzen(bauId, themaId, "verworfen");
  return { ok: true, text: "Verworfen." };
}

async function themaAufraeumen(t: PlanThema) {
  const [fach, slug] = t.themaId.split("/");
  for (const s of t.seiten) if (s.seiteId) await seiteLoeschen(s.seiteId);
  const auftragIds = t.seiten.map((s) => s.auftragId).filter((x): x is number => Boolean(x));
  if (auftragIds.length) await db.update(kiAuftrag).set({ status: "verworfen" }).where(inArray(kiAuftrag.id, auftragIds));
  // geteilte Einträge löschen (die Datei nur, wenn sie sonst niemand nutzt)
  if (t.materialNeu.length) {
    const neue = await db.select({ id: material.id, datei: material.datei }).from(material).where(inArray(material.id, t.materialNeu));
    if (neue.length) await db.delete(material).where(inArray(material.id, neue.map((m) => m.id)));
    for (const m of neue) if (m.datei) await dateiLoeschenWennFrei(m.datei);
  }
  // direkt zugeordnetes Material wieder ohne Thema
  if (t.materialIds.length) await db.update(material).set({ themaId: null }).where(and(inArray(material.id, t.materialIds), eq(material.themaId, t.themaId)));
  if (t.neu) {
    const th = await dbThemaLesen(fach, slug);
    if (th) await dbThemaLoeschen(th);
  }
  if (t.fachNeu) await fachLoeschenWennLeer(fach);
}

/** Ein Thema nochmal bauen lassen: Entwurfs-Seiten löschen, neue Aufträge mit Zusatzhinweis, Job einreihen */
export async function stoffBauThemaNochmal(ich: AktuellerNutzer, bauId: number, themaId: string, hinweis: string): Promise<Ergebnis> {
  const r = await themaZumEntscheiden(ich, bauId, themaId);
  if ("fehler" in r) return { ok: false, text: r.fehler ?? "" };
  const { b, t, laufend } = r;
  if (laufend) return { ok: false, text: "Die Seiten dieses Themas werden noch gebaut – bitte warten." };
  if (!t.seiten.length) return { ok: false, text: "Für dieses Thema sind keine Seiten geplant." };
  const zusatz = hinweis.trim().slice(0, 1000);
  const wer = ich.rolle === "admin" ? "des Admins" : "der Lehrkraft";
  const alleIds = zahlen(b.materialIds);
  const neueSeiten: PlanSeite[] = [];
  for (const s of t.seiten) {
    if (s.seiteId) await seiteLoeschen(s.seiteId);
    if (s.auftragId) await db.update(kiAuftrag).set({ status: "verworfen" }).where(eq(kiAuftrag.id, s.auftragId));
    const auftrag = [s.schwerpunkt, b.wofuer ? `Der Stoff ist für: ${b.wofuer}.` : "", b.hinweis ? `Hinweis ${wer}: ${b.hinweis}` : "", zusatz ? `Beim ersten Versuch passte etwas nicht. Bitte so: ${zusatz}` : ""]
      .filter(Boolean)
      .join("\n");
    const auftragId = await auftragAnlegen(ich, { art: "neu", themaId: t.themaId, vorlage: s.vorlage, auftrag, materialIds: t.materialIds.length ? t.materialIds : alleIds });
    neueSeiten.push({ vorlage: s.vorlage, schwerpunkt: s.schwerpunkt, auftragId, seiteId: null });
  }
  await planAendern(
    bauId,
    (p) => {
      const x = p.themen.find((y) => y.themaId === themaId);
      if (x) x.seiten = neueSeiten;
    },
    "baut",
  );
  await db.update(stoffBau).set({ fehler: null }).where(eq(stoffBau.id, bauId));
  await jobEinreihen("stoff_bau", { id: bauId, ich }, { schluessel: `stoff_bau:${bauId}`, userId: ich.id });
  return { ok: true, text: "Die KI baut die Seiten dieses Themas nochmal." };
}

/* ------------------------------ Alle auf einmal ------------------------------ */

async function alleEntscheiden(ich: AktuellerNutzer, id: number, freigeben: boolean): Promise<Ergebnis> {
  const b = await bauLesen(id, ich.id);
  if (!b) return { ok: false, text: "Diesen Stapel gibt es nicht." };
  if (b.status === "uebernommen" || b.status === "verworfen" || b.status === "erledigt") return { ok: false, text: "Schon erledigt." };
  if (b.status === "plant" || b.status === "baut") return { ok: false, text: "Läuft noch – bitte warten, bis es fertig ist." };
  const offen = (planNormal(b.plan, b)?.themen ?? []).filter((t) => t.status === "entwurf");
  if (!offen.length) {
    // fehlgeschlagener Stapel ohne (offene) Themen: nur noch wegräumen
    if (b.status === "fehler" && !freigeben) {
      await db.update(stoffBau).set({ status: "verworfen" }).where(eq(stoffBau.id, id));
      return { ok: true, text: "Verworfen." };
    }
    return { ok: false, text: "Schon erledigt." };
  }
  let n = 0;
  const fehler: string[] = [];
  for (const t of offen) {
    const r = freigeben ? await stoffBauThemaFreigeben(ich, id, t.themaId) : await stoffBauThemaVerwerfen(ich, id, t.themaId);
    if (r.ok) n++;
    else fehler.push(`„${t.titel}“: ${r.text}`);
  }
  const text = freigeben ? `${n} ${n === 1 ? "Thema" : "Themen"} freigegeben.` : `${n} ${n === 1 ? "Thema" : "Themen"} verworfen.`;
  return { ok: fehler.length === 0, text: [text, ...fehler].join(" ") };
}

/** „Alle freigeben“: alle noch offenen Entwürfe freigeben */
export async function stoffBauUebernehmen(ich: AktuellerNutzer, id: number): Promise<Ergebnis> {
  return alleEntscheiden(ich, id, true);
}

/** „Alle übrigen verwerfen“: alle noch offenen Entwürfe verwerfen */
export async function stoffBauVerwerfen(ich: AktuellerNutzer, id: number): Promise<Ergebnis> {
  return alleEntscheiden(ich, id, false);
}
