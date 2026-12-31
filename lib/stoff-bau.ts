import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { and, desc, eq, gt, gte, inArray, isNotNull, isNull, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { fachInfo, kiAuftrag, kiNutzung, kurs, material, pruefung, stoffBau, stoffThema, themaInfo } from "@/lib/db/schema";
import { faecherLesen, RESERVIERT } from "@/lib/inhalte";
import { auftragAnlegen, auftragAusfuehren, kostenMikro, materialTeile, VORLAGEN, type Vorlage } from "@/lib/ki-bau";
import { kurseDerLehrkraft, themaInfoSetzen, themaZuweisen } from "@/lib/kurse";
import { dateiLoeschenWennFrei, materialUebernehmen } from "@/lib/material";
import { kursBezug, protokollieren } from "@/lib/protokoll";
import type { AktuellerNutzer } from "@/lib/session";
import { dbThemaAnlegen, dbThemaLesen, dbThemaLoeschen, eigeneThemaIds, fachAnlegen, freierSlug, seiteEinstellungen, seiteLoeschen, slugAus } from "@/lib/stoff";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";
import { ersterNaechsterMonat, heuteInWien, wienZuDate } from "@/lib/zeit";
import { planVon, plusAnzeige } from "@/lib/plaene";
import { plusText } from "@/lib/plaene-katalog";
import { KRISEN_REGEL_KURZ } from "@/lib/ki-krise";
import { DATEN_REGEL, datenAttribut } from "@/lib/ki-sicher";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { istVoruebergehend, jobEinreihen, type JobKontext } from "@/lib/jobs";
import { vorpruefungAusfuehren } from "@/lib/vorpruefung";
import { schuelerKiEinwilligungGrund } from "@/lib/einwilligung";

type Inhalt = Anthropic.Beta.BetaContentBlockParam;

/**
 * „Stoff hochladen → die KI macht Themen daraus“ – für den allgemeinen Stoff (Admin) und für Lehrkräfte (eigene Themen):
 * 1. Die KI liest das Material (große Stapel in Runden), erkennt Fach (oder schlägt ein neues vor), ordnet es in Themen
 *    (bestehende oder neue), erkennt Datum, Prüfung und welche Datei zu welchem Thema gehört, und plant pro Thema die Seiten.
 * 2. Jede Seite baut der normale KI-Seitenbau (lib/ki-bau.ts), eine nach der anderen, als Entwurf.
 * 3. Jedes Thema wird einzeln freigegeben, verworfen oder mit einem Hinweis nochmal gebaut.
 * Etappe 4: auch Schüler laden in einer Gruppe hoch (stoff_bau.klasse_id, /gruppen/[id]/hochladen). Dann läuft vorher die
 * Vorprüfung (lib/vorpruefung.ts), die Themen gehören der Gruppe (thema_info.klasse_id) und nur deren Mitglieder sehen sie.
 * Selbst bauen (Schalter „selbst_bauen“, /hochladen, lib/selbst-bauen.ts): Schüler:innen bauen „nur für mich“ in einem Fach
 * (stoff_bau.privat → thema_info.privat) oder für eine eigene Lerngruppe. Dann gibt es keinen Freigabe-Klick: nach dem
 * Bauen gibt seitenBauen jedes fertige Thema gleich frei (autoFreigabe; Gruppe: plan.sofort).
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
/**
 * runden = wie viele Planungs-Runden schon fertig sind (nach einem Neustart geht es dort weiter).
 * sofort = Selbst bauen in einer Lerngruppe: fertige Themen gleich für die Gruppe freigeben (ohne Klick).
 */
export type Plan = { hinweis: string; themen: PlanThema[]; runden?: number; sofort?: boolean };

/** Eine Nachricht im Gespräch vor dem Bauen */
export type ChatNachricht = { von: "ki" | "ich"; text: string; fragen?: string[]; zeit: string };

/** Vorschlag der KI im Gespräch, aufbereitet für die Anzeige */
export type VorschlagAnzeige = {
  hinweis: string;
  wuensche: string;
  bereit: boolean;
  themen: { titel: string; beschreibung: string; fachName: string; fachNeu: boolean; neu: boolean; datum: string; seitenArten: string[]; dateiNamen: string[] }[];
};

export type StoffBauEintrag = {
  id: number;
  status: string;
  /** Etappe 4: Stapel in dieser Gruppe; Selbst bauen: privat = „nur für mich“ */
  klasseId: number | null;
  privat: boolean;
  fach: string | null;
  stufe: number | null;
  wofuer: string;
  fehler: string | null;
  erstelltAm: Date;
  dateien: number;
  kostenMikro: number;
  /** Gespräch vor dem Bauen (leer bei „Ohne Rückfragen gleich bauen“) */
  chat: ChatNachricht[];
  /** letzter Vorschlag der KI im Gespräch */
  vorschlag: VorschlagAnzeige | null;
  /** darf die Person noch antworten (höchstens CHAT_RUNDEN Antworten) */
  darfAntworten: boolean;
  plan: null | {
    hinweis: string;
    // Omit: sonst ergäbe PlanSeite[] & (PlanSeite & …)[] beim .map() nur PlanSeite
    themen: (Omit<PlanThema, "seiten"> & { fachName: string; pruefungText: string; dateiNamen: string[]; seiten: (PlanSeite & { status: string; titel: string; hinweis: string })[] })[];
  };
};

type Ergebnis = { ok: boolean; text: string };

/* ------------------------------ Grenzen und Kosten ------------------------------ */

export type StapelGrenzen = {
  maxDateien: number;
  dateienProRunde: number;
  maxThemen: number;
  maxSeiten: number;
  seitenArten: readonly Vorlage[];
  /** „Nochmal mit Hinweis“ erlaubt (Plus: stapel_nochmal) */
  nochmal: boolean;
  /** so viele Stapel pro Monat (Plan: stapel_pro_monat) */
  proMonat: number;
};

/** Seitenarten ohne Plus „Hochladen: Übungen und Probetests“ (stapel_mehr_seiten) */
const SEITEN_ARTEN_GRATIS = ["stoff", "lernkarten"] as const satisfies readonly Vorlage[];

/**
 * Alle Grenzen eines Stapels an einer Stelle – aus dem Plan der Person (Etappe 3, lib/plaene.ts): Dateien pro Stapel,
 * Seitenarten (Übungen und Probetest nur mit stapel_mehr_seiten), „Nochmal mit Hinweis“ (stapel_nochmal) und Stapel pro
 * Monat. Der Admin hat alles (planVon), höchstens 100 Dateien pro Stapel (mehr kann das Formular nicht).
 */
export async function stapelGrenzen(ich: AktuellerNutzer): Promise<StapelGrenzen> {
  const stand = await planVon(ich);
  return {
    maxDateien: Math.max(1, Math.min(100, stand.limits.stapel_max_dateien)),
    dateienProRunde: 12,
    maxThemen: 12,
    maxSeiten: 8,
    seitenArten: stand.flags.stapel_mehr_seiten ? SEITEN_ARTEN : SEITEN_ARTEN_GRATIS,
    nochmal: stand.flags.stapel_nochmal,
    proMonat: stand.limits.stapel_pro_monat,
  };
}

/** Stapel, die diese Person im laufenden Monat (Wiener Zeit) gestartet hat – ohne die, die mit einem Fehler endeten */
export async function stapelDiesenMonat(userId: string): Promise<number> {
  const monatsanfang = wienZuDate(`${heuteInWien().slice(0, 7)}-01T00:00`) ?? new Date();
  const [z] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(stoffBau)
    .where(and(eq(stoffBau.userId, userId), gte(stoffBau.erstelltAm, monatsanfang), sql`${stoffBau.status} <> 'fehler'`));
  return z?.n ?? 0;
}

/** Für die Seiten „Stoff hochladen“: Grenzen laut Plan, Stapel diesen Monat und welche Teile Plus sind (Abzeichen) */
export async function stapelAnzeige(ich: AktuellerNutzer) {
  const [g, schon, plus] = await Promise.all([stapelGrenzen(ich), stapelDiesenMonat(ich.id), plusAnzeige(ich)]);
  return {
    maxDateien: g.maxDateien,
    proMonat: g.proMonat,
    diesenMonat: schon,
    mehrSeiten: g.seitenArten.includes("uebungen"),
    nochmal: g.nochmal,
    plus: { mehrSeiten: plus.plus.stapel_mehr_seiten, nochmal: plus.plus.stapel_nochmal },
    plusTitel: plus.titel,
  };
}

/** Darf diese Person jetzt einen neuen Stapel starten? null = ja, sonst ein freundlicher Text (Plan: stapel_pro_monat) */
export async function stapelStartGrund(ich: AktuellerNutzer, g?: StapelGrenzen): Promise<string | null> {
  const grenzen = g ?? (await stapelGrenzen(ich));
  const schon = await stapelDiesenMonat(ich.id);
  if (schon < grenzen.proMonat) return null;
  return `Du hast diesen Monat schon ${schon} von ${grenzen.proMonat} Stapeln hochgeladen. Ab dem ${ersterNaechsterMonat()} geht es weiter – mit Plus sind es mehr (Konto → Mitgliedschaft).`;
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

/* ------------------------------ Gespräch-Schema ------------------------------ */

/** höchstens so viele Antworten der Person im Gespräch, danach nur noch bauen oder abbrechen */
const CHAT_RUNDEN = 12;

/** Antwort der KI im Gespräch: Nachricht, Rückfragen und der aktuelle Vorschlag (dasselbe Themen-Schema wie der Plan) */
const chatSchema = z.object({
  nachricht: z.string(),
  fragen: z.array(z.string()),
  themen: planSchema.shape.themen,
  hinweis: z.string(),
  /** true, wenn die KI ohne weitere Fragen gut bauen kann */
  bereit: z.boolean(),
  /** kurze Zusammenfassung, was die Person insgesamt will (geht in jeden Seitenauftrag) */
  wuensche: z.string(),
});

/** Nachsichtig lesen (wie planLesen) – auch für den gespeicherten Vorschlag */
const vorschlagSchemaLesen = z.object({
  themen: planLesen.shape.themen,
  hinweis: z.string().catch(""),
  wuensche: z.string().catch(""),
  bereit: z.boolean().catch(false),
});
const chatLesen = vorschlagSchemaLesen.extend({
  nachricht: z.string().catch(""),
  fragen: z.array(z.unknown()).catch([]),
});
type Vorschlag = z.infer<typeof vorschlagSchemaLesen>;

function vorschlagLesen(roh: unknown): Vorschlag | null {
  if (!roh || typeof roh !== "object") return null;
  const g = vorschlagSchemaLesen.safeParse(roh);
  return g.success ? g.data : null;
}

function chatNormal(roh: unknown): ChatNachricht[] {
  return (Array.isArray(roh) ? roh : [])
    .map((x) => (x && typeof x === "object" ? (x as Record<string, unknown>) : {}))
    .filter((x) => (x.von === "ki" || x.von === "ich") && typeof x.text === "string")
    .map((x) => ({
      von: x.von as "ki" | "ich",
      text: String(x.text),
      ...(Array.isArray(x.fragen) ? { fragen: x.fragen.filter((f): f is string => typeof f === "string") } : {}),
      zeit: typeof x.zeit === "string" ? x.zeit : "",
    }));
}

function chatSystemText(g: StapelGrenzen) {
  return `${systemText(g)}

Du klärst mit der Person, was sie bauen will. Gebaut wird erst, wenn sie „Jetzt bauen“ drückt – bis dahin sprichst du mit ihr.
- „nachricht“: kurz (2–5 Sätze), freundlich, per du. Beim ersten Mal: was du im Material siehst (Fach, Inhalte, Niveau,
  was unleserlich ist) und was du bauen würdest. Später: geh auf die Antwort ein und sag, was du am Vorschlag geändert hast.
- „fragen“: 0–4 konkrete Rückfragen, die das Ergebnis wirklich besser machen (z. B. Schwerpunkt, Niveau, welche Seiten,
  wie schwer der Probetest sein soll, ob etwas weggelassen werden soll). Keine Fragen, deren Antwort im Material oder in
  den Angaben steht. Leer, wenn alles klar ist.
- „themen“: dein aktueller Vorschlag – nach denselben Regeln wie oben. Nimm die Wünsche der Person auf.
- „hinweis“: was unklar oder unleserlich war (leer, wenn alles passt).
- „bereit“: true, wenn du ohne weitere Antworten gut bauen kannst.
- „wuensche“: alles, was die Person bisher gewünscht hat, kurz zusammengefasst (für die KI, die danach die Seiten baut,
  z. B. „mehr leichte Übungen, Probetest wie die Schularbeit, ohne Beweise“). Leer, wenn sie noch nichts gewünscht hat.
Antwortet die Person nicht auf alle Fragen, triff sinnvolle Annahmen und frag nicht dauernd nach.
Oft schreibt dir eine Schülerin oder ein Schüler (Selbst bauen, Lerngruppe). ${KRISEN_REGEL_KURZ} Dann gilt „nachricht“ dafür,
„fragen“ bleibt leer und der Vorschlag unverändert. Du bist eine KI und gibst nie vor, ein Mensch zu sein.`;
}

const SEITEN_ART_TEXT: Record<(typeof SEITEN_ARTEN)[number], string> = {
  stoff: "„stoff“ (Zusammenfassung zum Lernen)",
  uebungen: "„uebungen“ (Aufgaben mit Lösung)",
  lernkarten: "„lernkarten“ (Begriffe, Vokabeln, Formeln)",
  probetest: "„probetest“ (wie eine Schularbeit)",
};

/** Die erlaubten Seitenarten für den Prompt (Etappe 3: ohne Plus nur Stoff und Lernkarten) */
function seitenArtenText(g: StapelGrenzen) {
  return SEITEN_ARTEN.filter((a) => g.seitenArten.includes(a)).map((a) => SEITEN_ART_TEXT[a]).join(", ");
}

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
- Plane pro Thema die Seiten, die zum Material passen (höchstens ${g.maxSeiten}): ${seitenArtenText(g)}.
  ${g.seitenArten.includes("probetest") ? "Nicht jedes Thema braucht alles: Vokabeln eher Lernkarten, Mathematik eher Übungen und Probetest." : "Andere Seitenarten (Übungen, Probetest) gibt es hier nicht – plane nur diese. Vokabeln eher Lernkarten."}
- Umfangreicher Stoff wird auf mehrere „stoff“-Seiten verteilt, jede mit genau einem Unterthema (etwa 1.000 bis 1.500 Wörter Seite,
  z. B. „Was ist eine Mutation“, „Genmutationen“, „Chromosomenmutationen“). Ist das Material klein, reicht eine „stoff“-Seite.
  Jedes Konzept steht auf genau einer Seite (seiner Heimat-Seite). Die Unterthemen überschneiden sich nicht.
- Umfang: Er folgt dem Material und den Wünschen der Person, nicht dem Maximum. Ist das Material kurz (etwa eine Seite oder weniger), plane nur ein Thema mit einer kompakten „stoff“-Seite und höchstens die Seitenarten, die die Person ausdrücklich will oder die klar dazu passen – keine drei Seiten aus einer Seite Material. Nennt die Person Anzahlen („fünf Karten, drei Übungen“, „kompakt“), schreib sie wörtlich in den „schwerpunkt“ der Seite (z. B. „genau 5 Karten“), damit der Seitenbau sich daran hält. Was auf einer Seite steht, kommt auf den anderen Seiten nicht noch einmal ausführlich vor.
- „lernkarten“, „uebungen“ und „probetest“ gibt es höchstens je einmal pro Thema. Sie decken das ganze Thema ab und fragen den Stoff nur ab.
- Überschneiden sich zwei Themen großteils (z. B. „Mutationen“ und „Genmutationen“), mach daraus ein Thema mit mehreren „stoff“-Seiten.
  Prüf den Plan zum Schluss selbst: Kommt derselbe Inhalt in zwei Themen oder zwei Seiten vor, fasse sie zusammen oder trenne sie sauber.
- „schwerpunkt“: ein bis zwei Sätze, was genau auf die Seite soll (bei „stoff“: das Unterthema, mit „Unterthema: …“ beginnen; welcher Teil des Materials).
- „titel“ kurz, „beschreibung“ ein Satz. Deutsch, österreichische Schulbegriffe.
- „hinweis“: was unklar oder unleserlich war (leer, wenn alles passt).

${DATEN_REGEL}`;
}

/* ------------------------------ Hilfen ------------------------------ */

const zahlen = (x: unknown) => (Array.isArray(x) ? x : []).filter((v): v is number => typeof v === "number" && Number.isInteger(v));

/** Stapel einer Schülerin/eines Schülers: in einer Gruppe (Etappe 4) oder „nur für mich“ (Selbst bauen) */
function schuelerStapel(b: { klasseId: number | null; privat: boolean }) {
  return Boolean(b.klasseId) || b.privat;
}

/** Fertige Themen gleich freigeben (ohne Klick)? Selbst bauen: „nur für mich“ immer, in der Gruppe mit plan.sofort */
function autoFreigabe(b: { klasseId: number | null; privat: boolean }, plan: Plan) {
  return b.privat || (Boolean(b.klasseId) && plan.sofort === true);
}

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
    ...(p.sofort === true ? { sofort: true } : {}),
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
  // ohne eigene Prüfungen von Schüler:innen (nur_fuer) – die sieht nur die Person selbst
  if (ich.rolle === "admin") return db.select().from(pruefung).where(and(gte(pruefung.datum, heute), isNull(pruefung.nurFuer))).orderBy(pruefung.datum).limit(60);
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
  d: {
    fach: string | null;
    stufe: number | null;
    wofuer: string;
    pruefungId: number | null;
    hinweis: string;
    materialIds: number[];
    kursId?: number | null;
    /** true = ohne Rückfragen gleich planen und bauen (Teil 1); false = zuerst mit der KI klären (Status denkt → klaert) */
    gleich?: boolean;
    /** Etappe 4: Schüler-Upload in dieser Gruppe (die aufrufende Aktion prüft Recht und Schalter) */
    klasseId?: number | null;
    /** Selbst bauen „nur für mich“ (ohne Gruppe; Fach fest oder von der KI erkannt): Themen werden privat und gleich freigegeben */
    privat?: boolean;
    /** Selbst bauen in einer Gruppe: fertige Themen gleich für die Gruppe freigeben (plan.sofort) */
    sofort?: boolean;
  },
): Promise<number> {
  if (d.privat && d.klasseId) throw new NutzerFehler("Nur für mich oder für eine Lerngruppe – nicht beides.");
  // Kostenbremse: bei 100 % und „Uploads pausieren“ keine neuen Stapel (lib/kostenbremse.ts)
  const sperre = await (await import("@/lib/kostenbremse")).uploadSperre(ich);
  if (sperre) throw new NutzerFehler(sperre);
  // Etappe 3: Stapel pro Monat laut Plan (stapel_pro_monat)
  const zuViele = await stapelStartGrund(ich);
  if (zuViele) throw new NutzerFehler(zuViele);
  const gleich = d.gleich !== false;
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
      klasseId: d.klasseId ?? null,
      privat: Boolean(d.privat),
      // leerer Plan, der sich nur merkt: nach dem Bauen gleich für die Gruppe freigeben (planNormal behält „sofort“)
      plan: d.sofort && d.klasseId ? { hinweis: "", themen: [], sofort: true } : null,
      status: gleich ? "plant" : "denkt",
    })
    .returning({ id: stoffBau.id });
  if (gleich) await jobEinreihen("stoff_bau", { id: neu.id, ich }, { schluessel: `stoff_bau:${neu.id}`, userId: ich.id });
  else await klaerenEinreihen(neu.id, ich, 0);
  return neu.id;
}

/* ------------------------------ Klären (Gespräch vor dem Bauen) ------------------------------ */

/** Gesprächs-Aufruf als Job einreihen; eigener Schlüssel je Runde (der Job der letzten Runde kann noch „läuft“ sein) */
async function klaerenEinreihen(id: number, ich: AktuellerNutzer, runde: number) {
  await jobEinreihen("stoff_chat", { id, ich }, { schluessel: `stoff_chat:${id}:${runde}`, userId: ich.id });
}

/**
 * Schüler-Upload in einer Gruppe: Material, Hinweise und Antworten im Gespräch gehen an die KI – nur mit KI-Einwilligung
 * (lib/einwilligung.ts). Die Server-Aktionen prüfen das schon vorher (lib/schueler-upload.ts); hier nochmal im Job, falls
 * die Einwilligung inzwischen widerrufen wurde. Lehrkräfte/Admins: keine Prüfung (Rechtsgrundlage Unterricht).
 */
async function einwilligungImJob(b: typeof stoffBau.$inferSelect, ich: AktuellerNutzer) {
  if (!schuelerStapel(b)) return;
  const grund = await schuelerKiEinwilligungGrund(ich);
  if (grund) throw new NutzerFehler(grund);
}

/**
 * Job „stoff_chat“: Die KI liest das Material (die erste Runde voll, von weiteren Dateien nur die Titel), den bisherigen
 * Verlauf und ihren letzten Vorschlag und antwortet mit Nachricht, Rückfragen und neuem Vorschlag. Status denkt → klaert.
 */
export async function stapelKlaeren(id: number, ich: AktuellerNutzer, k?: JobKontext) {
  const [b] = await db.select().from(stoffBau).where(eq(stoffBau.id, id));
  if (!b || b.status !== "denkt") return;
  try {
    await einwilligungImJob(b, ich);
    // Etappe 4: Schüler-Upload – zuerst die Vorprüfung (einmal); abgelehnt → Stapel steht schon auf „fehler“
    if (await vorpruefungAusfuehren(b, ich)) return;
    const g = await stapelGrenzen(ich);
    const alle = zahlen(b.materialIds).slice(0, g.maxDateien);
    if (!alle.length) throw new NutzerFehler("Kein Material ausgewählt.");
    const ersteRunde = alle.slice(0, g.dateienProRunde);
    const rest = alle.slice(g.dateienProRunde);
    const kx = await rundeKontext(b, { hinweis: "", themen: [] }, ich);
    const hinweise: string[] = [];
    const teile = await materialTeile(ersteRunde, hinweise, { kennzeichnen: true });
    if (!teile.length) throw new NutzerFehler(hinweise.join(" ") || "Kein lesbares Material.");
    // Prompt-Caching: alles bis zum Ende des Materials bleibt in jeder Runde gleich
    const letzter = teile[teile.length - 1] as Inhalt & { cache_control?: { type: "ephemeral" } };
    letzter.cache_control = { type: "ephemeral" };
    const dateien = await db.select({ id: material.id, titel: material.titel }).from(material).where(inArray(material.id, alle));
    const titel = new Map(dateien.map((m) => [m.id, m.titel]));
    const liste = (x: number[]) => x.filter((m) => titel.has(m)).map((m) => `- ${m}: ${datenAttribut(titel.get(m) ?? "")}`).join("\n");
    const kopf = kopfText(
      b,
      kx,
      rest.length
        ? `Dateien, die unten beiliegen (material-id: Titel):\n${liste(ersteRunde)}\nWeitere Dateien – du siehst hier nur den Titel, beim Bauen wird auch ihr Inhalt gelesen (material-id: Titel):\n${liste(rest)}`
        : `Dateien (material-id: Titel):\n${liste(ersteRunde)}`,
    );

    const chat = chatNormal(b.chat);
    const antworten = chat.filter((n) => n.von === "ich").length;
    const alt = vorschlagLesen(b.vorschlag);
    const verlauf = chat.map((n) => (n.von === "ich" ? `Person: ${n.text}` : `KI: ${[n.text, ...(n.fragen ?? []).map((f) => `- ${f}`)].join("\n")}`)).join("\n\n");
    const schluss = [
      chat.length ? `Bisheriges Gespräch:\n${verlauf}` : "Das ist der Anfang des Gesprächs: Sag, was du im Material siehst und was du bauen würdest, und frag nach, was unklar ist.",
      alt ? `Dein letzter Vorschlag (JSON):\n${JSON.stringify({ themen: alt.themen, hinweis: alt.hinweis, wuensche: alt.wuensche })}` : "",
      antworten >= CHAT_RUNDEN ? "Das war die letzte Antwort der Person – stell keine Fragen mehr und mach einen fertigen Vorschlag." : "",
      "Antworte mit Nachricht, Rückfragen und deinem aktuellen Vorschlag.",
    ]
      .filter(Boolean)
      .join("\n\n");

    const roh = await kiFragen(b, ich, "stoff_chat", {
      system: chatSystemText(g),
      inhalt: [{ type: "text", text: kopf }, ...teile, { type: "text", text: schluss }],
      schema: chatSchema,
    });
    const gelesen = chatLesen.safeParse(roh ?? {});
    if (!gelesen.success || (!gelesen.data.nachricht.trim() && !gelesen.data.themen.length)) throw new NutzerFehler("Die KI hat nicht brauchbar geantwortet. Bitte nochmal versuchen.");
    const a = gelesen.data;
    const fragen = a.fragen.filter((f): f is string => typeof f === "string" && f.trim().length > 0).map((f) => f.trim().slice(0, 500)).slice(0, 6);
    const nachricht: ChatNachricht = { von: "ki", text: (a.nachricht.trim() || "Hier ist mein Vorschlag.").slice(0, 4000), ...(fragen.length ? { fragen } : {}), zeit: new Date().toISOString() };
    // ohne Themen bleibt der alte Vorschlag stehen
    const vorschlag: Vorschlag = a.themen.length
      ? { themen: a.themen.slice(0, g.maxThemen), hinweis: [a.hinweis.trim(), ...hinweise].filter(Boolean).join(" ").slice(0, 2000), wuensche: a.wuensche.trim().slice(0, 2000), bereit: a.bereit }
      : (alt ?? { themen: [], hinweis: a.hinweis.trim(), wuensche: a.wuensche.trim(), bereit: false });
    // nur, wenn inzwischen niemand abgebrochen hat
    await db
      .update(stoffBau)
      .set({ chat: [...chat, nachricht], vorschlag, status: "klaert", fehler: null })
      .where(and(eq(stoffBau.id, id), eq(stoffBau.status, "denkt")));
  } catch (err) {
    if (k && !k.letzterVersuch && istVoruebergehend(err)) throw err;
    const text = err instanceof Anthropic.APIError ? fehlerText(err, "stoff-bau", `Fehler der KI (${err.status ?? "?"}). Bitte später nochmal versuchen.`) : fehlerText(err, "stoff-bau");
    await klaerenAufgegeben(id, text);
    await protokollieren("warnung", "ki", `Stoff-Bau #${id}: Gespräch fehlgeschlagen: ${text}`.slice(0, 900), { id: ich.id, name: ich.benutzername });
  }
}

/** Gesprächs-Aufruf endgültig fehlgeschlagen: mit Vorschlag zurück zu „klaert“ (man kann nochmal schreiben oder bauen), sonst Fehler */
export async function klaerenAufgegeben(id: number, text: string) {
  const [b] = await db.select({ status: stoffBau.status, vorschlag: stoffBau.vorschlag }).from(stoffBau).where(eq(stoffBau.id, id));
  if (!b || b.status !== "denkt") return;
  const weiter = Boolean(vorschlagLesen(b.vorschlag)?.themen.length);
  await db
    .update(stoffBau)
    .set(weiter ? { status: "klaert", fehler: text } : { status: "fehler", fehler: text, fertigAm: new Date() })
    .where(and(eq(stoffBau.id, id), eq(stoffBau.status, "denkt")));
}

/** Die Person antwortet im Gespräch → Nachricht anhängen, Status denkt, die KI antwortet (Job) */
export async function stoffBauAntworten(ich: AktuellerNutzer, id: number, text: string): Promise<Ergebnis> {
  const t = text.trim().slice(0, 2000);
  if (!t) return { ok: false, text: "Bitte schreib zuerst etwas." };
  const b = await bauLesen(id, ich.id);
  if (!b) return { ok: false, text: "Diesen Stapel gibt es nicht." };
  if (b.status === "denkt") return { ok: false, text: "Die KI denkt noch – bitte warten." };
  if (b.status !== "klaert") return { ok: false, text: "Das Gespräch ist schon vorbei." };
  const chat = chatNormal(b.chat);
  const runde = chat.filter((n) => n.von === "ich").length;
  if (runde >= CHAT_RUNDEN) return { ok: false, text: `Genug besprochen (höchstens ${CHAT_RUNDEN} Antworten) – jetzt bauen oder abbrechen.` };
  const neu = await db
    .update(stoffBau)
    .set({ chat: [...chat, { von: "ich", text: t, zeit: new Date().toISOString() } satisfies ChatNachricht], status: "denkt", fehler: null })
    .where(and(eq(stoffBau.id, id), eq(stoffBau.status, "klaert")))
    .returning({ id: stoffBau.id });
  if (!neu.length) return { ok: false, text: "Das Gespräch hat sich inzwischen geändert – bitte neu laden." };
  await klaerenEinreihen(id, ich, runde + 1);
  return { ok: true, text: "Gesendet. Die KI liest und denkt …" };
}

/** „Jetzt bauen“: den Vorschlag aus dem Gespräch umsetzen (ohne neuen Plan-Aufruf) und die Seiten bauen */
export async function stoffBauBauen(ich: AktuellerNutzer, id: number): Promise<Ergebnis> {
  const b = await bauLesen(id, ich.id);
  if (!b) return { ok: false, text: "Diesen Stapel gibt es nicht." };
  if (b.status === "denkt") return { ok: false, text: "Die KI denkt noch – bitte warten." };
  if (b.status !== "klaert") return { ok: false, text: "Wird schon gebaut oder ist erledigt." };
  if (!vorschlagLesen(b.vorschlag)?.themen.length) return { ok: false, text: "Es gibt noch keinen Vorschlag. Schreib der KI zuerst, was du willst." };
  const neu = await db
    .update(stoffBau)
    .set({ status: "plant", fehler: null })
    .where(and(eq(stoffBau.id, id), eq(stoffBau.status, "klaert")))
    .returning({ id: stoffBau.id });
  if (!neu.length) return { ok: false, text: "Wird schon gebaut." };
  await jobEinreihen("stoff_bau", { id, ich }, { schluessel: `stoff_bau:${id}`, userId: ich.id });
  return { ok: true, text: "Läuft. Die KI legt die Themen an und baut die Seiten – das dauert ein paar Minuten." };
}

/** „Abbrechen“ im Gespräch: nichts wurde angelegt, der Stapel ist verworfen */
export async function stoffBauAbbrechen(ich: AktuellerNutzer, id: number): Promise<Ergebnis> {
  const b = await bauLesen(id, ich.id);
  if (!b) return { ok: false, text: "Diesen Stapel gibt es nicht." };
  if (b.status !== "klaert" && b.status !== "denkt") return { ok: false, text: "Das geht nur, solange ihr noch redet." };
  const neu = await db
    .update(stoffBau)
    .set({ status: "verworfen", fertigAm: new Date() })
    .where(and(eq(stoffBau.id, id), inArray(stoffBau.status, ["klaert", "denkt"])))
    .returning({ id: stoffBau.id });
  if (!neu.length) return { ok: false, text: "Wird schon gebaut." };
  return { ok: true, text: "Abgebrochen." };
}

/* ------------------------------ Planen ------------------------------ */

type BekanntesThema = { id: string; fach: string; slug: string; titel: string };

export async function bauAusfuehren(id: number, ich: AktuellerNutzer, k?: JobKontext) {
  const [b] = await db.select().from(stoffBau).where(eq(stoffBau.id, id));
  if (!b || (b.status !== "plant" && b.status !== "baut")) return;
  try {
    await einwilligungImJob(b, ich);
    // Etappe 4: Schüler-Upload ohne Gespräch – zuerst die Vorprüfung (einmal); abgelehnt → Stapel steht schon auf „fehler“
    if (b.status === "plant" && (await vorpruefungAusfuehren(b, ich))) return;
    // nach einem Neustart (oder „nochmal“): der Plan steht schon – nur die fehlenden Seiten bauen
    if (b.status === "baut" && b.plan && typeof b.plan === "object") return await seitenBauen(id, ich);
    const g = await stapelGrenzen(ich);
    const ids = zahlen(b.materialIds).slice(0, g.maxDateien);
    const runden: number[][] = [];
    for (let i = 0; i < ids.length; i += g.dateienProRunde) runden.push(ids.slice(i, i + g.dateienProRunde));
    if (!runden.length) throw new NutzerFehler("Kein Material ausgewählt.");
    const plan: Plan = planNormal(b.plan, b) ?? { hinweis: "", themen: [], runden: 0 };
    const vorschlag = vorschlagLesen(b.vorschlag);
    for (let r = plan.runden ?? 0; r < runden.length; r++) {
      // aus dem Gespräch: der Vorschlag ist die erste Runde (ohne neuen Plan-Aufruf); weitere Runden planen wie bisher, mit den Wünschen
      if (r === 0 && vorschlag?.themen.length) await vorschlagUmsetzen(b, plan, ich, g, ids, vorschlag);
      else await rundePlanen(b, plan, ich, g, runden[r], r, runden.length);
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

/** Was eine Runde (Plan-Aufruf oder Gespräch) und das Umsetzen eines Vorschlags über Fächer, Themen und Prüfungen wissen müssen */
type RundeKontext = {
  admin: boolean;
  wer: string;
  heute: string;
  faecher: Awaited<ReturnType<typeof faecherLesen>>;
  fachName: Map<string, string>;
  fest: string | null;
  bekannt: Map<string, BekanntesThema>;
  pruefungen: (typeof pruefung.$inferSelect)[];
  pruefungNachId: Map<number, typeof pruefung.$inferSelect>;
  formPruefung: typeof pruefung.$inferSelect | undefined;
};

async function rundeKontext(b: typeof stoffBau.$inferSelect, plan: Plan, ich: AktuellerNutzer): Promise<RundeKontext> {
  // Etappe 4: Schüler-Upload in einer Gruppe – auch für den Admin wie eine Person in der Gruppe (ebenso Selbst bauen)
  const gruppe = b.klasseId ?? null;
  const schueler = schuelerStapel(b);
  const admin = ich.rolle === "admin" && !schueler;
  // Selbst bauen „nur für mich“ ohne Fach: die KI wählt nur unter den Fächern, die die Person selbst sieht
  const faecher = await faecherLesen(
    b.privat && !b.fach ? { ...(await (await import("@/lib/zugang")).inhaltOptionen(ich)), auchLeere: true } : { auchUnsichtbare: true, auchLeere: true },
  );
  const fachName = new Map(faecher.map((f) => [f.slug, f.name]));
  const fest = b.fach && fachName.has(b.fach) ? b.fach : null;
  if (b.fach && !fest) throw new NutzerFehler("Dieses Fach gibt es nicht mehr.");

  // bestehende Themen: Admin alle (des Fachs), Lehrkraft nur ihre eigenen, Gruppe nur die eigenen dieser Gruppe,
  // Selbst bauen nur die eigenen privaten; dazu die Themen aus früheren Runden
  const eigene = admin
    ? null
    : gruppe
      ? await eigeneGruppenThemaIds(ich, gruppe)
      : b.privat
        ? await eigenePrivatThemaIds(ich)
        : await eigeneThemaIds(ich);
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
  const pruefungen = schueler ? [] : await kommendePruefungen(ich);
  // Selbst bauen: die eigene Prüfung (nur_fuer = die Person), die /hochladen gleich mit angelegt hat
  const [formPruefung] = !b.pruefungId
    ? []
    : b.privat
      ? await db.select().from(pruefung).where(and(eq(pruefung.id, b.pruefungId), eq(pruefung.nurFuer, ich.id)))
      : !gruppe
        ? await db.select().from(pruefung).where(and(eq(pruefung.id, b.pruefungId), isNull(pruefung.nurFuer)))
        : [];
  return {
    admin,
    wer: werText(ich, b),
    heute: heuteInWien(),
    faecher,
    fachName,
    fest,
    bekannt,
    pruefungen,
    pruefungNachId: new Map(pruefungen.map((p) => [p.id, p])),
    formPruefung,
  };
}

/** „des Admins“, „der Lehrkraft“ oder (Schüler-Upload in einer Gruppe) „der Person“ – für Prompts und Aufträge */
function werText(ich: AktuellerNutzer, b: { klasseId: number | null; privat: boolean }) {
  if (schuelerStapel(b)) return "der Person";
  return ich.rolle === "admin" ? "des Admins" : "der Lehrkraft";
}

/** Themen dieser Person in dieser Gruppe (Schüler-Upload): nur dazu darf neues Material „dazukommen“ */
async function eigeneGruppenThemaIds(ich: AktuellerNutzer, klasseId: number): Promise<Set<string>> {
  const z = await db
    .select({ id: themaInfo.themaId })
    .from(themaInfo)
    .where(and(eq(themaInfo.besitzerId, ich.id), eq(themaInfo.klasseId, klasseId)));
  return new Set(z.map((x) => x.id));
}

/** Eigene private Themen dieser Person (Selbst bauen): nur dazu darf neues Material „dazukommen“ */
async function eigenePrivatThemaIds(ich: AktuellerNutzer): Promise<Set<string>> {
  const z = await db
    .select({ id: themaInfo.themaId })
    .from(themaInfo)
    .where(and(eq(themaInfo.besitzerId, ich.id), eq(themaInfo.privat, true)));
  return new Set(z.map((x) => x.id));
}

/** Der Kopf der Anfrage: Fächer, bestehende Themen, Datum, Prüfungen, Dateien, Hinweis (gleich für Plan-Aufruf und Gespräch) */
function kopfText(b: typeof stoffBau.$inferSelect, k: RundeKontext, dateienText: string, extra: string[] = []) {
  const { fest, fachName, faecher } = k;
  const themenListe = [...k.bekannt.values()];
  return [
    fest
      ? `Fach: ${fachName.get(fest)} (${fest}) – alle Themen in dieses Fach.`
      : schuelerStapel(b)
        ? // Schüler-Upload und Selbst bauen: keine neuen Fächer (ein Fach gilt für die ganze Plattform) – immer das am besten passende wählen
          `Fächer (Ordnername: Name):\n${faecher.map((f) => `- ${f.slug}: ${f.name}`).join("\n")}\nWähle immer das am besten passende Fach aus dieser Liste, „fachNeu“ bleibt leer.`
        : `Fächer (Ordnername: Name):\n${faecher.map((f) => `- ${f.slug}: ${f.name}`).join("\n")}\nPasst keins, lass „fach“ leer und schlag in „fachNeu“ ein neues Fach vor.`,
    b.stufe ? `Für die ${b.stufe}. Klasse Gymnasium (AHS)` : "",
    b.klasseId ? "Das Material hat eine Schülerin oder ein Schüler hochgeladen. Die Seiten sind zum Lernen für ihre Lerngruppe." : "",
    b.privat ? "Das Material hat eine Schülerin oder ein Schüler hochgeladen. Die Seiten sind zum Lernen für sie oder ihn selbst." : "",
    b.wofuer ? `Wofür: ${b.wofuer}` : "",
    fest
      ? themenListe.length
        ? `Bestehende Themen (Ordnername: Titel):\n${themenListe.map((t) => `- ${t.slug}: ${datenAttribut(t.titel)}`).join("\n")}`
        : "Es gibt noch keine Themen in diesem Fach."
      : themenListe.length
        ? `Bestehende Themen (Fach/Ordnername: Titel):\n${themenListe.slice(0, 400).map((t) => `- ${t.id}: ${datenAttribut(t.titel)}`).join("\n")}`
        : "Es gibt noch keine passenden Themen.",
    `Heutiges Datum: ${k.heute}`,
    k.pruefungen.length
      ? `Kommende Prüfungen (id: Fach – Titel, Datum):\n${k.pruefungen.map((p) => `- ${p.id}: ${fachName.get(p.fach) ?? p.fach} – ${datenAttribut(p.titel)}, ${p.datum}`).join("\n")}`
      : "Keine kommenden Prüfungen bekannt („pruefung“ = 0).",
    k.formPruefung
      ? `Gewählte Prüfung: ${datenAttribut(k.formPruefung.titel)} (id ${k.formPruefung.id}) – gilt für alle Themen im Fach ${fachName.get(k.formPruefung.fach) ?? k.formPruefung.fach}.`
      : "",
    dateienText,
    ...extra,
    b.hinweis ? `Hinweis ${k.wer}: ${b.hinweis}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Text für jeden Seiten-Auftrag: Schwerpunkt, wofür, Hinweis aus dem Formular, Wünsche aus dem Gespräch, ggf. Zusatz */
/**
 * Wer macht was auf den Seiten eines Themas: Jede Seite kennt die anderen und erklärt nichts, was dort steht (keine Doppelungen).
 * Lernkarten, Übungen und Probetest fragen den Stoff nur ab.
 */
export function geschwisterText(geplant: { art: string; schwerpunkt: string }[], i: number): string {
  const ich = geplant[i];
  const andere = geplant.filter((_, j) => j !== i);
  if (!andere.length) return "";
  const liste = andere.map((x) => `- ${x.art}: ${x.schwerpunkt || "ganzes Thema"}`).join("\n");
  const regel =
    ich.art === "stoff"
      ? "Diese Seite erklärt nur ihr eigenes Unterthema vollständig. Was zu einer anderen Seite gehört, erklärst du hier nicht noch einmal; höchstens ein Satz mit Verweis („mehr dazu auf der Seite …“)."
      : "Diese Seite fragt den Stoff des Themas nur ab (Karten, Aufgaben, Test). Erkläre ihn nicht noch einmal ausführlich, außer in der Lösung in einem Satz.";
  return `Weitere Seiten desselben Themas (werden extra gebaut):\n${liste}\n${regel}`;
}

function auftragText(b: typeof stoffBau.$inferSelect, wer: string, schwerpunkt: string, zusatz = "") {
  const wuensche = vorschlagLesen(b.vorschlag)?.wuensche ?? "";
  return [
    schwerpunkt,
    b.wofuer ? `Der Stoff ist für: ${b.wofuer}.` : "",
    b.hinweis ? `Hinweis ${wer}: ${b.hinweis}` : "",
    wuensche ? `Wünsche ${wer} (aus dem Gespräch mit der KI vor dem Bauen): ${wuensche}` : "",
    b.hinweis || wuensche ? "Mengenangaben und Wünsche zum Umfang (z. B. „kompakt“, „fünf Karten“, „wenige Übungen“) gelten genau; ohne Angabe richtet sich der Umfang nach dem Material, nicht nach dem Maximum." : "",
    zusatz,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Ein Aufruf der KI mit Structured Output; zählt die Nutzung und rechnet sie dem Stapel an. Gibt das gelesene JSON zurück (oder null). */
async function kiFragen(
  b: typeof stoffBau.$inferSelect,
  ich: AktuellerNutzer,
  zweck: string,
  a: { system: string; inhalt: Inhalt[]; schema: z.ZodType },
): Promise<unknown> {
  const e = await tutorEinstellungenLesen();
  const vorher = await letzteNutzungId();
  const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 2, timeout: 10 * 60_000 });
  const antwort = await client.beta.messages
    .stream({
      model: e.modellSeiten,
      max_tokens: 16000,
      system: a.system,
      messages: [{ role: "user", content: a.inhalt }],
      output_config: { effort: e.effortSeiten, format: zodOutputFormat(a.schema) },
    })
    .finalMessage();
  await db.insert(kiNutzung).values({
    userId: ich.id,
    zweck,
    modell: antwort.model,
    eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
    ausgabeTokens: antwort.usage.output_tokens,
    kostenMikro: kostenMikro(antwort.model, antwort.usage),
  });
  // der Aufruf und ggf. das Abschreiben großer PDFs gehören zu diesem Stapel
  await kostenAnrechnen(b.id, ich.id, vorher);
  if (antwort.stop_reason === "refusal") throw new NutzerFehler("Die KI hat das Material abgelehnt.");
  try {
    return JSON.parse(antwort.content.map((x) => (x.type === "text" ? x.text : "")).join(""));
  } catch {
    return null;
  }
}

/** Eine Runde: ein Planungsaufruf für einen Teil des Materials, dann Themen, Material und Seiten-Aufträge anlegen */
async function rundePlanen(b: typeof stoffBau.$inferSelect, plan: Plan, ich: AktuellerNutzer, g: StapelGrenzen, ids: number[], runde: number, rundenGesamt: number) {
  const k = await rundeKontext(b, plan, ich);
  const hinweise: string[] = [];
  const teile = await materialTeile(ids, hinweise, { kennzeichnen: true });
  if (!teile.length) {
    if (rundenGesamt === 1) throw new NutzerFehler(hinweise.join(" ") || "Kein lesbares Material.");
    plan.hinweis = [plan.hinweis, ...hinweise].filter(Boolean).join(" ");
    return;
  }
  const dateien = await db.select().from(material).where(inArray(material.id, ids));
  const wuensche = vorschlagLesen(b.vorschlag)?.wuensche ?? "";
  const kopf = kopfText(b, k, `Dateien (material-id: Titel):\n${dateien.map((m) => `- ${m.id}: ${datenAttribut(m.titel)}`).join("\n")}`, [
    rundenGesamt > 1
      ? `Das ist Teil ${runde + 1} von ${rundenGesamt} des Materials. Themen aus früheren Teilen stehen oben bei den bestehenden Themen – nimm sie als „bestehend“, statt sie doppelt anzulegen.`
      : "",
    wuensche ? `Wünsche ${k.wer} (aus dem Gespräch vor dem Bauen): ${wuensche}` : "",
  ]);

  const roh = await kiFragen(b, ich, "stoff_plan", {
    system: systemText(g),
    inhalt: [{ type: "text", text: kopf }, ...teile, { type: "text", text: "Ordne das Material in Themen und plane die Seiten." }],
    schema: planSchema,
  });
  const gelesen = planLesen.safeParse(roh ?? {});
  const kiThemen = gelesen.success ? gelesen.data.themen : [];
  plan.hinweis = [plan.hinweis, gelesen.success ? gelesen.data.hinweis.trim() : "", ...hinweise].filter(Boolean).join(" ");
  if (!kiThemen.length) {
    if (rundenGesamt === 1) throw new NutzerFehler("Die KI hat keinen brauchbaren Plan geliefert. Bitte nochmal versuchen.");
    plan.hinweis = [plan.hinweis, `Teil ${runde + 1}: kein brauchbarer Plan.`].join(" ");
    return;
  }
  await themenUmsetzen(b, plan, ich, g, k, ids, kiThemen);
}

/** Vorschlag aus dem Gespräch umsetzen: wie eine Plan-Runde, nur ohne KI-Aufruf. Er darf alle Dateien des Stapels nennen. */
async function vorschlagUmsetzen(b: typeof stoffBau.$inferSelect, plan: Plan, ich: AktuellerNutzer, g: StapelGrenzen, ids: number[], v: Vorschlag) {
  const k = await rundeKontext(b, plan, ich);
  plan.hinweis = [plan.hinweis, v.hinweis.trim()].filter(Boolean).join(" ");
  await themenUmsetzen(b, plan, ich, g, k, ids, v.themen);
}

/**
 * Themen der KI umsetzen – gemeinsam für den Plan-Aufruf (Teil 1) und den Vorschlag aus dem Gespräch:
 * Fächer finden oder anlegen, Themen anlegen (als unsichtbarer Entwurf) oder bestehende nehmen, Material zuordnen,
 * pro Thema die Seiten-Aufträge anlegen. `ids` = Dateien, die die Themen nennen dürfen.
 */
async function themenUmsetzen(b: typeof stoffBau.$inferSelect, plan: Plan, ich: AktuellerNutzer, g: StapelGrenzen, k: RundeKontext, ids: number[], kiThemen: KiThema[]) {
  const { faecher, fachName, fest, bekannt, heute, pruefungNachId, formPruefung } = k;
  const dateien = await db.select().from(material).where(inArray(material.id, ids));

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
    // Schüler-Upload: kein neues Fach für die ganze Plattform anlegen
    if (schuelerStapel(b)) return null;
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
        // Etappe 4: Schüler-Upload – das Thema gehört gleich der Gruppe (auch als Entwurf; wird mit der Gruppe gelöscht)
        if (b.klasseId) await themaInfoSetzen(themaId, { klasseId: b.klasseId });
        // Selbst bauen: privat schon als Entwurf (gehört der Person, sonst sieht es niemand außer dem Admin)
        if (b.privat) await themaInfoSetzen(themaId, { besitzerId: ich.id, privat: true });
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
    // Seiten (Aufträge), höchstens maxSeiten pro Thema; Lernkarten, Übungen und Probetest nur einmal pro Thema
    const geplant: { art: (typeof SEITEN_ARTEN)[number]; schwerpunkt: string }[] = [];
    for (const roheSeite of t.seiten) {
      if (geplant.length >= g.maxSeiten) break;
      const s = seiteSchemaLesen.safeParse(roheSeite);
      if (!s.success || !g.seitenArten.includes(s.data.art)) continue;
      if (s.data.art !== "stoff" && geplant.some((x) => x.art === s.data.art)) continue;
      geplant.push({ art: s.data.art, schwerpunkt: s.data.schwerpunkt });
    }
    for (const [i, s] of geplant.entries()) {
      const auftrag = auftragText(b, k.wer, s.schwerpunkt, geschwisterText(geplant, i));
      const auftragId = await auftragAnlegen(ich, { art: "neu", themaId: pt.themaId, vorlage: s.art, auftrag, materialIds: meine.length ? meine : ids });
      pt.seiten.push({ vorlage: s.art, schwerpunkt: s.schwerpunkt, auftragId, seiteId: null });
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
  // Selbst bauen: ohne Freigabe-Klick – jedes fertige Thema gleich freigeben (ohne gebaute Seite bleibt es Entwurf)
  const [b] = await db.select({ klasseId: stoffBau.klasseId, privat: stoffBau.privat }).from(stoffBau).where(eq(stoffBau.id, id));
  if (b && autoFreigabe(b, plan)) {
    for (const t of plan.themen) if (t.status === "entwurf") await stoffBauThemaFreigeben(ich, id, t.themaId);
  }
}

/* ------------------------------ Liste ------------------------------ */

/** Die letzten Stapel mit dem Stand jeder Seite, Fach-Namen, Prüfung, Dateinamen und Kosten */
export async function stoffBauListe(userId: string, opt: { klasseId?: number; selbst?: boolean } = {}): Promise<StoffBauEintrag[]> {
  // Etappe 4: mit klasseId nur die Stapel dieser Gruppe, sonst nur die ohne Gruppe (Admin/Lehrkraft).
  // Selbst bauen (/hochladen): die eigenen „nur für mich“ und die in Gruppen
  const filter = opt.selbst
    ? or(eq(stoffBau.privat, true), isNotNull(stoffBau.klasseId))
    : opt.klasseId
      ? eq(stoffBau.klasseId, opt.klasseId)
      : and(isNull(stoffBau.klasseId), eq(stoffBau.privat, false));
  const liste = await db
    .select()
    .from(stoffBau)
    .where(and(eq(stoffBau.userId, userId), filter))
    .orderBy(desc(stoffBau.erstelltAm))
    .limit(10);
  const plaene = new Map(liste.map((b) => [b.id, planNormal(b.plan, b)]));
  const alle = [...plaene.values()].flatMap((p) => p?.themen ?? []);
  const auftragIds = alle.flatMap((t) => t.seiten.map((s) => s.auftragId).filter((x): x is number => Boolean(x)));
  // Vorschlag nur im Gespräch zeigen (danach steht alles im Plan)
  const vorschlaege = new Map(liste.map((b) => [b.id, b.status === "denkt" || b.status === "klaert" ? vorschlagLesen(b.vorschlag) : null]));
  const materialIds = [...new Set([...alle.flatMap((t) => t.materialIds), ...[...vorschlaege.values()].flatMap((v) => (v?.themen ?? []).flatMap((t) => zahlen(t.dateien)))])];
  const pruefungIds = [...new Set(alle.map((t) => t.pruefungId).filter((x): x is number => Boolean(x)))];
  const [auftraege, dateien, pruefungen, faecher] = await Promise.all([
    auftragIds.length
      ? db.select({ id: kiAuftrag.id, status: kiAuftrag.status, seiteId: kiAuftrag.seiteId, ergebnis: kiAuftrag.ergebnis, fehler: kiAuftrag.fehler }).from(kiAuftrag).where(inArray(kiAuftrag.id, auftragIds))
      : [],
    materialIds.length ? db.select({ id: material.id, titel: material.titel, dateiname: material.dateiname }).from(material).where(inArray(material.id, materialIds)) : [],
    // dazu die eigenen Prüfungen der Person (Selbst bauen) – fremde eigene Prüfungen nie
    pruefungIds.length
      ? db
          .select({ id: pruefung.id, titel: pruefung.titel, datum: pruefung.datum })
          .from(pruefung)
          .where(and(inArray(pruefung.id, pruefungIds), or(isNull(pruefung.nurFuer), eq(pruefung.nurFuer, userId))))
      : [],
    db.select({ slug: fachInfo.slug, name: fachInfo.name }).from(fachInfo),
  ]);
  const nachId = new Map(auftraege.map((a) => [a.id, a]));
  const dateiName = new Map(dateien.map((m) => [m.id, m.titel || m.dateiname]));
  const pruefungText = new Map(pruefungen.map((p) => [p.id, `${p.titel} (${p.datum.split("-").reverse().join(".")})`]));
  const fachName = new Map(faecher.map((f) => [f.slug, f.name]));
  const fachAnzeige = (slug: string) => fachName.get(slug) ?? slug.charAt(0).toUpperCase() + slug.slice(1);
  const heute = heuteInWien();
  const vorschlagAnzeige = (b: (typeof liste)[number], v: Vorschlag | null): VorschlagAnzeige | null =>
    v && {
      hinweis: v.hinweis,
      wuensche: v.wuensche,
      bereit: v.bereit,
      themen: v.themen.map((t) => {
        const slug = (b.fach || t.fach.trim().toLowerCase() || t.bestehend.trim().split("/")[0] || "").toLowerCase();
        const fachNeu = !b.fach && !fachName.has(slug) && Boolean(t.fachNeu.trim());
        const datum = t.datum.trim() && datumPruefen(t.datum, heute) === t.datum.trim() ? t.datum.trim() : "";
        return {
          titel: t.titel.trim() || "Neues Thema",
          beschreibung: t.beschreibung.trim(),
          fachName: fachNeu ? `neues Fach: ${t.fachNeu.trim()}` : slug ? fachAnzeige(slug) : "Fach unklar",
          fachNeu,
          neu: !t.bestehend.trim(),
          datum,
          seitenArten: t.seiten
            .map((x) => seiteSchemaLesen.safeParse(x))
            .filter((x) => x.success)
            .map((x) => VORLAGEN[x.data.art]?.name ?? x.data.art),
          dateiNamen: zahlen(t.dateien)
            .map((x) => dateiName.get(x))
            .filter((x): x is string => Boolean(x)),
        };
      }),
    };
  return liste.map((b) => {
    const plan = plaene.get(b.id) ?? null;
    const chat = chatNormal(b.chat);
    return {
      id: b.id,
      status: b.status,
      klasseId: b.klasseId,
      privat: b.privat,
      fach: b.fach,
      stufe: b.stufe,
      wofuer: b.wofuer,
      fehler: b.fehler,
      erstelltAm: b.erstelltAm,
      dateien: zahlen(b.materialIds).length,
      kostenMikro: Number(b.kostenMikro ?? 0),
      chat,
      vorschlag: vorschlagAnzeige(b, vorschlaege.get(b.id) ?? null),
      darfAntworten: b.status === "klaert" && chat.filter((n) => n.von === "ich").length < CHAT_RUNDEN,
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
 * Gruppe (Etappe 4, Schüler-Upload): „Für die Gruppe freigeben“ – Seiten + Thema sichtbar, das Thema gehört der Person, die
 * hochgeladen hat, und der Gruppe (thema_info.klasse_id); nur deren Mitglieder sehen es (lib/zugang.ts). Kein Kurs, keine Prüfung.
 * Immer: thema_info.ki = true (von der KI erstellt).
 */
export async function stoffBauThemaFreigeben(ich: AktuellerNutzer, bauId: number, themaId: string, opt: { kursId?: number | null } = {}): Promise<Ergebnis> {
  const r = await themaZumEntscheiden(ich, bauId, themaId);
  if ("fehler" in r) return { ok: false, text: r.fehler ?? "" };
  const { b, t, laufend } = r;
  if (laufend) return { ok: false, text: "Die Seiten dieses Themas werden noch gebaut – bitte warten." };
  if (b.klasseId) return gruppenThemaFreigeben(ich, b, t);
  if (b.privat) return privatThemaFreigeben(ich, b, t);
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
    if (admin) await themaInfoSetzen(t.themaId, { besitzerId: null, stufe: b.stufe, wofuer: b.wofuer, ki: true });
    else await themaInfoSetzen(t.themaId, { ...(b.wofuer ? { wofuer: b.wofuer } : {}), ki: true });
  } else {
    await themaInfoSetzen(t.themaId, { ...(b.wofuer ? { wofuer: b.wofuer } : {}), ki: true });
  }
  if (kursId) await themaZuweisen(kursId, t.themaId, true);

  // Prüfung verknüpfen (Admin: passt zum Fach; Lehrkraft: zusätzlich aus einem ihrer Kurse)
  if (t.pruefungId) {
    const [p] = await db.select().from(pruefung).where(eq(pruefung.id, t.pruefungId));
    if (p && p.nurFuer === null && p.fach === fach && (admin || (p.kursId !== null && kursIds.includes(p.kursId)))) {
      await db.update(pruefung).set({ themen: [...new Set([...p.themen, slug])] }).where(eq(pruefung.id, p.id));
    }
  }
  const auftragIds = t.seiten.map((s) => s.auftragId).filter((x): x is number => Boolean(x));
  if (auftragIds.length) await db.update(kiAuftrag).set({ status: "uebernommen" }).where(inArray(kiAuftrag.id, auftragIds));
  await themaStatusSetzen(bauId, themaId, "freigegeben", admin ? {} : { kursId });
  await protokollieren("info", "stoff", `Stoff-Bau #${bauId}: ${t.themaId} freigegeben (${seitenIds.length} Seiten)${admin && b.stufe ? `, Stufe ${b.stufe}` : ""}`, {
    id: ich.id,
    name: ich.benutzername,
  }, kursId ? await kursBezug(kursId) : undefined);
  return { ok: true, text: `Freigegeben – ${seitenIds.length} ${seitenIds.length === 1 ? "Seite ist" : "Seiten sind"} jetzt da.` };
}

/** Etappe 4: Thema eines Schüler-Uploads für die Gruppe freigeben (siehe stoffBauThemaFreigeben) */
async function gruppenThemaFreigeben(ich: AktuellerNutzer, b: typeof stoffBau.$inferSelect, t: PlanThema): Promise<Ergebnis> {
  const [fach, slug] = t.themaId.split("/");
  const seitenIds = t.seiten.map((s) => s.seiteId).filter((x): x is number => Boolean(x));
  if (!seitenIds.length) return { ok: false, text: "Für dieses Thema wurde keine Seite gebaut – verwerfen oder nochmal bauen." };
  for (const sid of seitenIds) await seiteEinstellungen(sid, { sichtbar: true });
  const th = await dbThemaLesen(fach, slug);
  if (th && !th.sichtbar) await db.update(stoffThema).set({ sichtbar: true }).where(eq(stoffThema.id, th.id));
  await themaInfoSetzen(t.themaId, { besitzerId: ich.id, klasseId: b.klasseId, ki: true, fuerAlle: false, stufe: null, ...(b.wofuer ? { wofuer: b.wofuer } : {}) });
  const auftragIds = t.seiten.map((s) => s.auftragId).filter((x): x is number => Boolean(x));
  if (auftragIds.length) await db.update(kiAuftrag).set({ status: "uebernommen" }).where(inArray(kiAuftrag.id, auftragIds));
  await themaStatusSetzen(b.id, t.themaId, "freigegeben");
  await protokollieren("info", "stoff", `Stoff-Bau #${b.id}: ${t.themaId} für die Gruppe ${b.klasseId} freigegeben (${seitenIds.length} Seiten)`, {
    id: ich.id,
    name: ich.benutzername,
  });
  return { ok: true, text: `Für die Gruppe freigegeben – ${seitenIds.length} ${seitenIds.length === 1 ? "Seite ist" : "Seiten sind"} jetzt da.` };
}

/**
 * Selbst bauen „nur für mich“: Thema freigeben – Seiten + Thema sichtbar, das Thema bleibt privat (thema_info.privat) und
 * gehört der Person; sehen dürfen es nur sie, der Admin und ihre Lehrkräfte im Fach (lib/zugang.ts). Die eigene Prüfung
 * aus dem Formular (nur_fuer = die Person, gleiches Fach) bekommt das Thema dazu. Kein Kurs, keine Stufe.
 */
async function privatThemaFreigeben(ich: AktuellerNutzer, b: typeof stoffBau.$inferSelect, t: PlanThema): Promise<Ergebnis> {
  const [fach, slug] = t.themaId.split("/");
  const seitenIds = t.seiten.map((s) => s.seiteId).filter((x): x is number => Boolean(x));
  if (!seitenIds.length) return { ok: false, text: "Für dieses Thema wurde keine Seite gebaut – verwerfen oder nochmal bauen." };
  for (const sid of seitenIds) await seiteEinstellungen(sid, { sichtbar: true });
  const th = await dbThemaLesen(fach, slug);
  if (th && !th.sichtbar) await db.update(stoffThema).set({ sichtbar: true }).where(eq(stoffThema.id, th.id));
  await themaInfoSetzen(t.themaId, { besitzerId: ich.id, privat: true, klasseId: null, ki: true, fuerAlle: false, stufe: null, ...(b.wofuer ? { wofuer: b.wofuer } : {}) });
  if (b.pruefungId) {
    const [p] = await db.select().from(pruefung).where(and(eq(pruefung.id, b.pruefungId), eq(pruefung.nurFuer, ich.id)));
    if (p && p.fach === fach && !p.themen.includes(slug)) await db.update(pruefung).set({ themen: [...p.themen, slug] }).where(eq(pruefung.id, p.id));
  }
  const auftragIds = t.seiten.map((s) => s.auftragId).filter((x): x is number => Boolean(x));
  if (auftragIds.length) await db.update(kiAuftrag).set({ status: "uebernommen" }).where(inArray(kiAuftrag.id, auftragIds));
  await themaStatusSetzen(b.id, t.themaId, "freigegeben");
  await protokollieren("info", "stoff", `Stoff-Bau #${b.id}: ${t.themaId} selbst gebaut, nur für die Person freigegeben (${seitenIds.length} Seiten)`, {
    id: ich.id,
    name: ich.benutzername,
  });
  return { ok: true, text: `Fertig – ${seitenIds.length} ${seitenIds.length === 1 ? "Seite ist" : "Seiten sind"} jetzt für dich da.` };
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
  // Etappe 3: „Nochmal mit Hinweis“ ist Plus (stapel_nochmal)
  if (!(await stapelGrenzen(ich)).nochmal) return { ok: false, text: plusText("stapel_nochmal") };
  if (laufend) return { ok: false, text: "Die Seiten dieses Themas werden noch gebaut – bitte warten." };
  if (!t.seiten.length) return { ok: false, text: "Für dieses Thema sind keine Seiten geplant." };
  const zusatz = hinweis.trim().slice(0, 1000);
  const wer = werText(ich, b);
  const alleIds = zahlen(b.materialIds);
  const neueSeiten: PlanSeite[] = [];
  for (const s of t.seiten) {
    if (s.seiteId) await seiteLoeschen(s.seiteId);
    if (s.auftragId) await db.update(kiAuftrag).set({ status: "verworfen" }).where(eq(kiAuftrag.id, s.auftragId));
    const auftrag = auftragText(b, wer, s.schwerpunkt, zusatz ? `Beim ersten Versuch passte etwas nicht. Bitte so: ${zusatz}` : "");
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

/* ------------------------------ Gruppen (Etappe 4) ------------------------------ */

/** Gehört dieser Stapel dieser Person UND dieser Gruppe? (Server-Aktionen unter /gruppen/[id]/hochladen) */
export async function stapelInGruppe(id: number, userId: string, klasseId: number) {
  const [b] = await db
    .select({ id: stoffBau.id })
    .from(stoffBau)
    .where(and(eq(stoffBau.id, id), eq(stoffBau.userId, userId), eq(stoffBau.klasseId, klasseId)));
  return Boolean(b);
}

/**
 * Darf diese Seite in der Vorschau der Gruppe gezeigt werden? Nur Seiten, die die KI für diese Person gebaut hat, in
 * einem Thema dieser Gruppe (auch Entwürfe – dafür ist die Vorschau da).
 */
export async function seiteInEigenemStapel(seiteId: number, userId: string, klasseId: number) {
  const [a] = await db
    .select({ id: kiAuftrag.id })
    .from(kiAuftrag)
    .innerJoin(themaInfo, eq(themaInfo.themaId, kiAuftrag.themaId))
    .where(and(eq(kiAuftrag.seiteId, seiteId), eq(kiAuftrag.userId, userId), eq(themaInfo.klasseId, klasseId)))
    .limit(1);
  return Boolean(a);
}

/* ------------------------------ Selbst bauen ------------------------------ */

/** Selbst bauen (/hochladen): Stapel dieser Person – „nur für mich“ (privat) oder in einer Gruppe (klasseId zurück) */
export async function selbstStapelLesen(id: number, userId: string) {
  const [b] = await db
    .select({ id: stoffBau.id, klasseId: stoffBau.klasseId, privat: stoffBau.privat })
    .from(stoffBau)
    .where(and(eq(stoffBau.id, id), eq(stoffBau.userId, userId)));
  return b && (b.privat || b.klasseId) ? b : null;
}

/**
 * Vorschau unter /hochladen: nur Seiten, die die KI für diese Person gebaut hat, in einem Thema, das ihr gehört und privat
 * oder Stoff einer Gruppe ist (auch Entwürfe).
 */
export async function seiteInSelbstStapel(seiteId: number, userId: string) {
  const [a] = await db
    .select({ id: kiAuftrag.id })
    .from(kiAuftrag)
    .innerJoin(themaInfo, eq(themaInfo.themaId, kiAuftrag.themaId))
    .where(
      and(eq(kiAuftrag.seiteId, seiteId), eq(kiAuftrag.userId, userId), or(eq(themaInfo.privat, true), isNotNull(themaInfo.klasseId))),
    )
    .limit(1);
  return Boolean(a);
}
