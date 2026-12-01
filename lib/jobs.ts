import "server-only";
import { after } from "next/server";
import { and, desc, eq, inArray, lt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { job } from "@/lib/db/schema";
import { NutzerFehler } from "@/lib/fehler";
import { alsNutzer, alsSystem } from "@/lib/db/rls";
import { jobEinstellungenLesen, jobZeitlimitMs, prozessRolle } from "@/lib/job-einstellungen";

/**
 * Warteschlange für Hintergrund-Arbeit, in der Datenbank (Tabelle job) statt im Speicher:
 * - übersteht Neustarts: ein laufender Job verlängert seine Sperre jede Minute; nach einem Absturz läuft sie aus
 *   und der Job startet wieder (höchstens max_versuche-mal)
 * - vorübergehende Fehler (KI überlastet, Netz weg, 429/5xx) → später nochmal (1 min, 5 min, 15 min)
 * - je Art höchstens n gleichzeitig (z. B. nur ein Transkript), insgesamt höchstens so viele wie im Admin eingestellt
 *   (lib/job-einstellungen.ts, auf dem Worker standardmäßig 1)
 * - Zeitlimit je Art (Admin): danach wird `JobKontext.signal` abgebrochen und der Job als Fehler markiert (ohne Wiederholung)
 * - Prioritäten: was eine Lehrkraft gerade abwartet (Seitenbau) vor dem, was nebenbei läuft (Podcast)
 * Abgearbeitet wird im Worker (PREPPED_ROLLE=worker): die Seite (PREPPED_ROLLE=web) reiht nur ein und weckt ihn mit
 * pg_notify('prepped_jobs'); zusätzlich alle 15 Sekunden über den Takt (instrumentation). Ohne Rolle wie früher alles im
 * selben Prozess: sofort nach dem Einreihen und über den Takt.
 * Die Arbeit selbst steht in lib/job-arbeit.ts.
 */

export type JobArt = "ki_seite" | "stoff_bau" | "stoff_chat" | "mitschrift_text" | "gleich_dazu" | "transkript" | "pdf_auszug" | "podcast" | "bedeutung" | "verkleinern";

export const JOB_ARTEN: Record<JobArt, { name: string; gleichzeitig: number; prioritaet: number; maxVersuche: number }> = {
  ki_seite: { name: "KI-Seitenbau", gleichzeitig: 2, prioritaet: 1, maxVersuche: 3 },
  stoff_bau: { name: "Stoff hochladen (KI macht Themen)", gleichzeitig: 1, prioritaet: 2, maxVersuche: 3 },
  // eigene Art: eine Antwort im Gespräch soll nicht warten, bis ein anderer Stapel fertig gebaut ist
  stoff_chat: { name: "Stoff hochladen (Gespräch mit der KI)", gleichzeitig: 2, prioritaet: 1, maxVersuche: 3 },
  mitschrift_text: { name: "Mitschrift abschreiben", gleichzeitig: 2, prioritaet: 2, maxVersuche: 3 },
  gleich_dazu: { name: "Lernkarten, Übungen, Hörfassung", gleichzeitig: 1, prioritaet: 3, maxVersuche: 3 },
  transkript: { name: "Video-Transkript", gleichzeitig: 1, prioritaet: 4, maxVersuche: 3 },
  pdf_auszug: { name: "PDF aufbereiten", gleichzeitig: 1, prioritaet: 4, maxVersuche: 3 },
  podcast: { name: "Podcast", gleichzeitig: 1, prioritaet: 5, maxVersuche: 3 },
  bedeutung: { name: "Suche nach Bedeutung (Index)", gleichzeitig: 1, prioritaet: 6, maxVersuche: 2 },
  verkleinern: { name: "Videos und Fotos verkleinern", gleichzeitig: 1, prioritaet: 7, maxVersuche: 2 },
};

/** so lange gilt eine Sperre; der laufende Job verlängert sie jede Minute */
const SPERRE_MS = 3 * 60_000;
const LEBENSZEICHEN_MS = 60_000;
/** Wartezeit vor dem 2., 3., … Versuch */
const PAUSEN_MS = [60_000, 5 * 60_000, 15 * 60_000];

/** Kanal, auf dem der Worker lauscht (instrumentation-node.ts) */
export const JOB_KANAL = "prepped_jobs";

/** `signal` bricht ab, wenn das Zeitlimit des Jobs erreicht ist – an Kindprozesse weiterreichen (execFile(…, { signal })) */
export type JobKontext = { id: number; versuch: number; letzterVersuch: boolean; signal: AbortSignal };
export type JobZeile = typeof job.$inferSelect;

export function istJobArt(x: string): x is JobArt {
  return x in JOB_ARTEN;
}

/**
 * Arbeit einreihen. Mit `schluessel` wird dieselbe Arbeit nicht doppelt eingereiht, solange sie wartet oder läuft
 * (dann kommt die vorhandene id zurück). Startet sofort, wenn Platz ist.
 */
export async function jobEinreihen(art: JobArt, daten: Record<string, unknown>, opt: { schluessel?: string; userId?: string | null; spaeterMs?: number } = {}) {
  const a = JOB_ARTEN[art];
  const [neu] = await db
    .insert(job)
    .values({
      art,
      daten,
      schluessel: opt.schluessel ?? null,
      prioritaet: a.prioritaet,
      maxVersuche: a.maxVersuche,
      userId: opt.userId ?? null,
      // erst später anfangen (z. B. Verkleinern: nicht gleichzeitig mit dem Transkript um die Rechenzeit streiten)
      ...(opt.spaeterMs ? { faelligAm: new Date(Date.now() + opt.spaeterMs) } : {}),
    })
    .onConflictDoNothing()
    .returning({ id: job.id });
  let id = neu?.id;
  if (!id && opt.schluessel) {
    const [da] = await db
      .select({ id: job.id })
      .from(job)
      .where(and(eq(job.schluessel, opt.schluessel), inArray(job.status, ["wartet", "laeuft"])));
    id = da?.id;
  }
  anstossen();
  return id ?? 0;
}

/**
 * Nach dem Antworten abarbeiten (in einer Anfrage), sonst gleich.
 * Auf der Seite (PREPPED_ROLLE=web) wird nichts abgearbeitet – nur der Worker geweckt.
 */
export function anstossen() {
  if (prozessRolle() === "web") {
    void db.execute(sql`select pg_notify(${JOB_KANAL}, '')`).catch((e) => console.warn("[jobs] Worker wecken fehlgeschlagen:", e));
    return;
  }
  try {
    after(() => jobsAbarbeiten());
  } catch {
    void jobsAbarbeiten();
  }
}

/* ------------------------------ Abarbeiten ------------------------------ */

type Arbeit = (daten: Record<string, unknown>, k: JobKontext) => Promise<void>;
let arbeiten: Partial<Record<JobArt, Arbeit>> | null = null;
async function arbeitFuer(art: JobArt): Promise<Arbeit | undefined> {
  // erst beim ersten Job laden (vermeidet Kreis-Importe: die Arbeit selbst reiht wieder Jobs ein)
  arbeiten ??= (await import("@/lib/job-arbeit")).JOB_ARBEIT;
  return arbeiten[art];
}

/** in diesem Prozess gerade laufend (gegen doppeltes Starten aus zwei gleichzeitigen Aufrufen) */
const hier = new Set<number>();
let laeuftGerade = false;

/** Wartende Jobs starten, so weit Platz ist. Wartet nicht, bis sie fertig sind. Auf der Seite (PREPPED_ROLLE=web): nichts. */
export async function jobsAbarbeiten(): Promise<number> {
  if (laeuftGerade || prozessRolle() === "web") return 0;
  laeuftGerade = true;
  let gestartet = 0;
  try {
    await abgestuerzteFreigeben();
    const GESAMT = (await jobEinstellungenLesen()).gesamt;
    const laufend = await db
      .select({ art: job.art, n: sql<number>`count(*)::int` })
      .from(job)
      .where(eq(job.status, "laeuft"))
      .groupBy(job.art);
    const proArt = new Map(laufend.map((z) => [z.art, z.n]));
    let gesamt = laufend.reduce((s, z) => s + z.n, 0);
    if (gesamt >= GESAMT) return 0;

    const kandidaten = await db
      .select()
      .from(job)
      .where(and(eq(job.status, "wartet"), sql`${job.faelligAm} <= now()`))
      .orderBy(job.prioritaet, job.id)
      .limit(25);
    for (const k of kandidaten) {
      if (gesamt >= GESAMT) break;
      if (!istJobArt(k.art)) continue;
      if ((proArt.get(k.art) ?? 0) >= JOB_ARTEN[k.art].gleichzeitig) continue;
      // atomar übernehmen – nur einer bekommt ihn
      const [z] = await db
        .update(job)
        .set({ status: "laeuft", versuche: sql`${job.versuche} + 1`, gestartetAm: new Date(), gesperrtBis: new Date(Date.now() + SPERRE_MS) })
        .where(and(eq(job.id, k.id), eq(job.status, "wartet")))
        .returning();
      if (!z) continue;
      proArt.set(k.art, (proArt.get(k.art) ?? 0) + 1);
      gesamt++;
      gestartet++;
      void ausfuehren(z);
    }
  } finally {
    laeuftGerade = false;
  }
  return gestartet;
}

/** Jobs, deren Sperre abgelaufen ist (Server abgestürzt/neu gestartet): nochmal oder aufgeben */
async function abgestuerzteFreigeben() {
  const alt = await db
    .select()
    .from(job)
    .where(and(eq(job.status, "laeuft"), lt(job.gesperrtBis, new Date())));
  for (const j of alt) {
    if (hier.has(j.id)) continue;
    if (j.versuche >= j.maxVersuche) {
      await db
        .update(job)
        .set({ status: "fehler", fehler: "Abgebrochen (Server neu gestartet) – zu oft versucht.", fertigAm: new Date(), gesperrtBis: null })
        .where(and(eq(job.id, j.id), eq(job.status, "laeuft")));
      await aufgegeben(j, "Abgebrochen (der Server wurde neu gestartet). Bitte nochmal versuchen.");
    } else {
      await db
        .update(job)
        .set({ status: "wartet", faelligAm: new Date(), gesperrtBis: null, fehler: "Server neu gestartet – läuft nochmal." })
        .where(and(eq(job.id, j.id), eq(job.status, "laeuft")));
    }
  }
}

async function ausfuehren(j: JobZeile) {
  hier.add(j.id);
  const lebenszeichen = setInterval(() => {
    void db
      .update(job)
      .set({ gesperrtBis: new Date(Date.now() + SPERRE_MS) })
      .where(and(eq(job.id, j.id), eq(job.status, "laeuft")))
      .catch(() => {});
  }, LEBENSZEICHEN_MS);
  lebenszeichen.unref?.();
  // Zeitlimit: Signal abbrechen (Kindprozesse enden) und nicht länger auf die Arbeit warten
  const limitMs = istJobArt(j.art) ? await jobZeitlimitMs(j.art) : 20 * 60_000;
  const steuerung = new AbortController();
  const zeitUm = `Zeitlimit überschritten (${Math.round(limitMs / 60_000)} min).`;
  const wecker = setTimeout(() => steuerung.abort(new Zeitlimit(zeitUm)), limitMs);
  wecker.unref?.();
  const abgelaufen = new Promise<never>((_, nein) => steuerung.signal.addEventListener("abort", () => nein(steuerung.signal.reason), { once: true }));
  const k: JobKontext = { id: j.id, versuch: j.versuche, letzterVersuch: j.versuche >= j.maxVersuche, signal: steuerung.signal };
  try {
    const arbeit = istJobArt(j.art) ? await arbeitFuer(j.art) : undefined;
    if (!arbeit) throw new NutzerFehler(`Unbekannte Art „${j.art}“.`);
    const daten = (j.daten ?? {}) as Record<string, unknown>;
    // Datenbank-Regeln (RLS): im Namen der Person, die den Auftrag gegeben hat – sonst als System.
    // Nicht den Kontext der Anfrage erben, die den Job zufällig startet (z. B. den Takt ohne Anmeldung).
    const ich = daten.ich as { id?: unknown; rolle?: unknown } | undefined;
    const lauf = () => arbeit(daten, k);
    await Promise.race([typeof ich?.id === "string" && typeof ich.rolle === "string" ? alsNutzer({ id: ich.id, rolle: ich.rolle }, lauf) : alsSystem(lauf), abgelaufen]);
    await db.update(job).set({ status: "fertig", fertigAm: new Date(), gesperrtBis: null, fehler: "" }).where(eq(job.id, j.id));
  } catch (err) {
    // Zeitlimit (auch wenn die Arbeit selbst zuerst mit einem AbortError scheitert): Fehler, nicht wiederholen
    if (steuerung.signal.aborted) {
      await db.update(job).set({ status: "fehler", fertigAm: new Date(), gesperrtBis: null, fehler: zeitUm }).where(eq(job.id, j.id));
      await aufgegeben(j, zeitUm);
      return;
    }
    // Arbeit wartet auf etwas Externes (z. B. KI-Stapel, lib/ki-stapel.ts): später wieder nachsehen, ohne einen Versuch zu verbrauchen
    if (err instanceof SpaeterNachsehen) {
      await db
        .update(job)
        .set({
          status: "wartet",
          versuche: sql`greatest(${job.versuche} - 1, 0)`,
          faelligAm: new Date(Date.now() + err.ms),
          gesperrtBis: null,
          fehler: err.message.slice(0, 500),
          daten: { ...((j.daten ?? {}) as Record<string, unknown>), ...err.datenNeu },
        })
        .where(eq(job.id, j.id));
      return;
    }
    const text = err instanceof Error ? err.message : String(err);
    const nochmal = !(err instanceof NutzerFehler) && !k.letzterVersuch && istVoruebergehend(err);
    if (nochmal) {
      const pause = PAUSEN_MS[Math.min(k.versuch - 1, PAUSEN_MS.length - 1)];
      await db
        .update(job)
        .set({ status: "wartet", faelligAm: new Date(Date.now() + pause), gesperrtBis: null, fehler: text.slice(0, 500) })
        .where(eq(job.id, j.id));
    } else {
      await db.update(job).set({ status: "fehler", fertigAm: new Date(), gesperrtBis: null, fehler: text.slice(0, 500) }).where(eq(job.id, j.id));
    }
  } finally {
    clearTimeout(wecker);
    clearInterval(lebenszeichen);
    hier.delete(j.id);
    // Platz frei → nächsten holen
    void jobsAbarbeiten();
  }
}

/** Ein Job ist endgültig gescheitert, ohne dass seine Arbeit es selbst vermerken konnte (Absturz) */
async function aufgegeben(j: JobZeile, text: string) {
  try {
    const m = await import("@/lib/job-arbeit");
    await alsSystem(() => m.jobAufgegeben(j, text));
  } catch {
    /* nichts mehr zu tun */
  }
}

/**
 * Lohnt sich ein neuer Versuch? KI überlastet/Rate-Limit (429, 5xx, 529), Verbindung weg, Zeitüberschreitung.
 * Fehler, die auch beim nächsten Mal kommen (falscher Key, kaputte Datei, Budget leer), nicht.
 */
export function istVoruebergehend(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { status?: unknown; name?: unknown; code?: unknown; message?: unknown; cause?: unknown };
  if (e instanceof NutzerFehler) return false;
  if (typeof e.status === "number") return e.status === 408 || e.status === 409 || e.status === 429 || e.status >= 500;
  const name = String(e.name ?? "");
  if (/APIConnection|Timeout|AbortError|Voruebergehend/i.test(name)) return true;
  const code = String(e.code ?? "");
  if (/ECONNRESET|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|ENOTFOUND|EPIPE|UND_ERR/i.test(code)) return true;
  if (/fetch failed|socket hang up|network/i.test(String(e.message ?? ""))) return true;
  return e.cause ? istVoruebergehend(e.cause) : false;
}

/** Wirft eine Arbeit, wenn ein Dienst gerade nicht kann (z. B. ElevenLabs 503) – der Job wird später wiederholt. */
export class VoruebergehenderFehler extends Error {
  constructor(text: string) {
    super(text);
    this.name = "VoruebergehenderFehler";
  }
}

/** Grund, mit dem `JobKontext.signal` beim Zeitlimit abbricht */
export class Zeitlimit extends Error {
  constructor(text: string) {
    super(text);
    this.name = "Zeitlimit";
  }
}

/**
 * Wirft eine Arbeit, die auf etwas Externes wartet (z. B. die KI arbeitet einen Stapel ab): Der Job kommt nach `ms` wieder
 * dran, ohne dass es als Fehlversuch zählt. `datenNeu` wird in die Daten des Jobs übernommen (z. B. die Nummer des Stapels).
 */
export class SpaeterNachsehen extends Error {
  constructor(
    text: string,
    public ms: number,
    public datenNeu: Record<string, unknown> = {},
  ) {
    super(text);
    this.name = "SpaeterNachsehen";
  }
}

/* ------------------------------ Admin ------------------------------ */

export async function jobUebersicht() {
  const [zaehler, liste] = await Promise.all([
    db
      .select({ art: job.art, status: job.status, n: sql<number>`count(*)::int` })
      .from(job)
      .where(sql`${job.erstelltAm} > now() - interval '30 days'`)
      .groupBy(job.art, job.status),
    db.select().from(job).orderBy(desc(job.id)).limit(100),
  ]);
  return { zaehler, liste, jetzt: Date.now() };
}

/** Admin: einen gescheiterten/abgebrochenen Job nochmal starten */
export async function jobNochmal(id: number) {
  const [j] = await db
    .update(job)
    .set({ status: "wartet", versuche: 0, faelligAm: new Date(), fehler: "", fertigAm: null })
    .where(and(eq(job.id, id), inArray(job.status, ["fehler", "abgebrochen"])))
    .returning();
  if (j) anstossen();
  return Boolean(j);
}

/** Admin: einen wartenden Job abbrechen (laufende lassen sich nicht anhalten) */
export async function jobAbbrechen(id: number) {
  const [j] = await db
    .update(job)
    .set({ status: "abgebrochen", fertigAm: new Date(), fehler: "Vom Admin abgebrochen." })
    .where(and(eq(job.id, id), eq(job.status, "wartet")))
    .returning();
  if (j) await aufgegeben(j, "Abgebrochen.");
  return Boolean(j);
}

/** Aufräumen (Zeitplan): erledigte nach 30 Tagen, gescheiterte nach 90 Tagen löschen */
export async function jobsAufraeumen() {
  await db.delete(job).where(sql`(${job.status} = 'fertig' and ${job.fertigAm} < now() - interval '30 days')
    or (${job.status} in ('fehler', 'abgebrochen') and ${job.fertigAm} < now() - interval '90 days')`);
}
