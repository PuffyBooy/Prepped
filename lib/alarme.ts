import "server-only";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { job } from "@/lib/db/schema";
import { lesen, schreiben } from "@/lib/einstellungen";
import { adminBenachrichtigen } from "@/lib/mail";
import { langsamStufe, letzteMinuten } from "@/lib/messung";
import { serverStatusLesen } from "@/lib/system";
import { workerZustand } from "@/lib/job-einstellungen";

/**
 * Alarme (Admin → Server → Überwachung): alle 5 Minuten vom Zeitplan geprüft. Wird eine Regel verletzt,
 * bekommt der Admin eine Mail (E-Mail-Ereignis „Server-Alarm“) – einmal, dann erst nach 24 Stunden wieder – und eine
 * Entwarnung, wenn alles wieder passt. Schwellen und Schalter stehen in der Datenbank (einstellung „alarm_konfig“).
 */

export type AlarmRegel = "platte" | "ram" | "fehlerquote" | "langsam" | "backup" | "wiederherstellung" | "server" | "jobs" | "worker";

export const ALARM_REGELN: Record<AlarmRegel, { name: string; hilfe: string; schwelle?: { name: string; standard: number; min: number; max: number; einheit: string } }> = {
  platte: { name: "Festplatte fast voll", hilfe: "Freier Platz unter der Schwelle", schwelle: { name: "frei unter", standard: 10, min: 2, max: 50, einheit: "%" } },
  ram: { name: "Arbeitsspeicher knapp", hilfe: "Freier Arbeitsspeicher 15 Minuten lang unter der Schwelle", schwelle: { name: "frei unter", standard: 5, min: 1, max: 50, einheit: "%" } },
  fehlerquote: { name: "Viele Fehler", hilfe: "Anteil der Anfragen mit Server-Fehler (5xx) in 15 Minuten, ab 20 Anfragen", schwelle: { name: "über", standard: 5, min: 1, max: 50, einheit: "%" } },
  langsam: { name: "Seite langsam", hilfe: "Mehr als 5 % der Anfragen in 15 Minuten langsamer als die Schwelle (mindestens 3 Stück, ab 20 Anfragen; Hochladen zählt nicht)", schwelle: { name: "über", standard: 3000, min: 500, max: 30000, einheit: "ms" } },
  backup: { name: "Backup zu alt", hilfe: "Letztes Backup älter als die Schwelle", schwelle: { name: "älter als", standard: 36, min: 12, max: 168, einheit: "Std." } },
  wiederherstellung: { name: "Wiederherstellungstest gescheitert", hilfe: "Der nächtliche Test der lückenlosen Sicherung hat nicht geklappt" },
  server: { name: "Server-Pflege meldet sich nicht", hilfe: "Kein Lebenszeichen vom automatischen Update (Backups, Zustand) seit 30 Minuten" },
  jobs: { name: "Hintergrund-Arbeit scheitert", hilfe: "Mehrere gescheiterte Jobs in der letzten Stunde", schwelle: { name: "mehr als", standard: 3, min: 1, max: 50, einheit: "Jobs" } },
  worker: { name: "Worker meldet sich nicht", hilfe: "Der Worker (Hintergrund-Arbeit, Zeitplan) hat seit 5 Minuten kein Lebenszeichen geschickt – prüft die Seite selbst" },
};

export type AlarmKonfig = Record<AlarmRegel, { an: boolean; schwelle: number }>;
/** weg: seit wann die Regel wieder passt – die Entwarnung kommt erst nach RUHE_MIN Minuten (kein Hin und Her an Mails) */
type Zustand = Partial<Record<AlarmRegel, { seit: string; gemeldet: string; text: string; weg?: string }>>;
const RUHE_MIN = 30;
/** nur Messwerte, die von Minute zu Minute schwanken, bekommen die Ruhezeit (Platte, Backup … melden sofort Entwarnung) */
const SCHWANKEND = new Set<AlarmRegel>(["langsam", "fehlerquote", "ram"]);

const KONFIG = "alarm_konfig";
const ZUSTAND = "alarm_zustand";

export async function alarmKonfigLesen(): Promise<AlarmKonfig> {
  let roh: Partial<AlarmKonfig> = {};
  try {
    roh = JSON.parse((await lesen(KONFIG)) ?? "{}");
  } catch {}
  return Object.fromEntries(
    (Object.keys(ALARM_REGELN) as AlarmRegel[]).map((r) => {
      const s = ALARM_REGELN[r].schwelle;
      const w = Number(roh[r]?.schwelle);
      return [r, { an: roh[r]?.an ?? true, schwelle: s ? (Number.isFinite(w) ? Math.min(s.max, Math.max(s.min, w)) : s.standard) : 0 }];
    }),
  ) as AlarmKonfig;
}

export async function alarmKonfigSpeichern(k: AlarmKonfig) {
  await schreiben(KONFIG, JSON.stringify(k));
}

export async function alarmZustandLesen(): Promise<Zustand> {
  try {
    return JSON.parse((await lesen(ZUSTAND)) ?? "{}") as Zustand;
  } catch {
    return {};
  }
}

const stundenHer = (iso?: string | null) => (iso ? (Date.now() - new Date(iso).getTime()) / 3_600_000 : Infinity);

/** Welche Regeln sind gerade verletzt? (Regel → Text) */
export async function alarmePruefen(k: AlarmKonfig): Promise<Partial<Record<AlarmRegel, string>>> {
  const aus: Partial<Record<AlarmRegel, string>> = {};
  const [m15, s, jobsFehler] = await Promise.all([
    letzteMinuten(15, k.langsam.schwelle),
    serverStatusLesen(),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(job)
      .where(and(eq(job.status, "fehler"), gte(job.fertigAm, new Date(Date.now() - 3_600_000)))),
  ]);
  if (k.platte.an && m15.platte !== null && m15.platte < k.platte.schwelle) aus.platte = `Nur noch ${Math.round(m15.platte)} % frei.`;
  if (k.ram.an && m15.ram !== null && m15.ram < k.ram.schwelle) aus.ram = `Nur noch ${Math.round(m15.ram)} % Arbeitsspeicher frei.`;
  if (m15.anzahl >= 20) {
    const quote = (m15.fehler / m15.anzahl) * 100;
    if (k.fehlerquote.an && quote > k.fehlerquote.schwelle) aus.fehlerquote = `${Math.round(quote)} % der Anfragen mit Fehler (${m15.fehler} von ${m15.anzahl}).`;
  }
  // echter Anteil langsamer Anfragen über 15 Minuten – eine einzelne lange Anfrage (oder eine kaum besuchte Seite) löst nichts aus
  if (k.langsam.an && m15.gezaehlt >= 20 && m15.langsam >= 3 && (m15.langsam / m15.gezaehlt) * 100 > 5) {
    const s = (langsamStufe(k.langsam.schwelle) / 1000).toString().replace(".", ",");
    aus.langsam = `${m15.langsam} von ${m15.gezaehlt} Anfragen (${Math.round((m15.langsam / m15.gezaehlt) * 100)} %) brauchten länger als ${s} s. Welche Seiten: Überwachung → „Langsamste Seiten“.`;
  }
  if (s) {
    if (k.backup.an && stundenHer(s.backupLetztes) > k.backup.schwelle) aus.backup = s.backupLetztes ? `Letztes Backup vor ${Math.round(stundenHer(s.backupLetztes))} Stunden.` : "Noch kein Backup.";
    if (k.wiederherstellung.an && s.sicherung?.test && !s.sicherung.test.ok) aus.wiederherstellung = s.sicherung.test.text;
    if (k.server.an && stundenHer(s.zeit) > 0.5) aus.server = `Letztes Lebenszeichen vor ${Math.round(stundenHer(s.zeit) * 60)} Minuten.`;
  }
  // nur auf der Seite (PREPPED_ROLLE=web) aussagekräftig – im Worker selbst ist er ja da
  const w = await workerZustand();
  if (k.worker.an && w.still) aus.worker = w.text;
  if (k.jobs.an && (jobsFehler[0]?.n ?? 0) > k.jobs.schwelle) aus.jobs = `${jobsFehler[0].n} gescheiterte Jobs in der letzten Stunde (Admin → Hintergrund).`;
  return aus;
}

/** Zeitplan (alle 5 Minuten): prüfen, neue Alarme melden, nach 24 h erinnern, Entwarnung schicken */
export async function alarmeAuswerten() {
  const k = await alarmKonfigLesen();
  const jetzt = await alarmePruefen(k);
  const alt = await alarmZustandLesen();
  const neu: Zustand = {};
  const melden: string[] = [];
  const entwarnung: string[] = [];
  for (const r of Object.keys(ALARM_REGELN) as AlarmRegel[]) {
    const text = jetzt[r];
    const vorher = alt[r];
    if (text) {
      const erneut = !vorher || stundenHer(vorher.gemeldet) >= 24;
      neu[r] = { seit: vorher?.seit ?? new Date().toISOString(), gemeldet: erneut ? new Date().toISOString() : vorher!.gemeldet, text };
      if (erneut) melden.push(`${ALARM_REGELN[r].name}: ${text}`);
    } else if (vorher) {
      // erst Entwarnung, wenn es RUHE_MIN Minuten lang passt; kommt es vorher zurück, gilt es als derselbe Alarm (keine neue Mail)
      const weg = vorher.weg ?? new Date().toISOString();
      if (!SCHWANKEND.has(r) || stundenHer(weg) * 60 >= RUHE_MIN) entwarnung.push(ALARM_REGELN[r].name);
      else neu[r] = { ...vorher, weg };
    }
  }
  await schreiben(ZUSTAND, JSON.stringify(neu));
  if (melden.length) await adminBenachrichtigen("alarm", `Alarm: ${melden.length === 1 ? melden[0].split(":")[0] : `${melden.length} Probleme`}`, melden.join("\n\n"), { text: "Zur Überwachung", pfad: "/admin/ueberwachung" });
  if (entwarnung.length) await adminBenachrichtigen("alarm", `Entwarnung: ${entwarnung.join(", ")}`, `Wieder in Ordnung: ${entwarnung.join(", ")}.`, { text: "Zur Überwachung", pfad: "/admin/ueberwachung" });
  return { aktiv: neu, gemeldet: melden.length, entwarnt: entwarnung.length };
}

/**
 * Seite (PREPPED_ROLLE=web), alle 5 Minuten: Meldet sich der Worker nicht mehr, läuft dort auch alarmeAuswerten nicht –
 * deshalb prüft die Seite diese eine Regel selbst und trägt sie in denselben Zustand ein (Mail einmal, nach 24 h wieder).
 * Meldet sich der Worker wieder, nimmt er (alarmeAuswerten) oder die Seite den Alarm zurück und schickt die Entwarnung.
 */
export async function workerWachen() {
  const [w, k, alt] = await Promise.all([workerZustand(), alarmKonfigLesen(), alarmZustandLesen()]);
  const vorher = alt.worker;
  if (w.still && k.worker.an) {
    const erneut = !vorher || stundenHer(vorher.gemeldet) >= 24;
    const jetzt = new Date().toISOString();
    await schreiben(ZUSTAND, JSON.stringify({ ...alt, worker: { seit: vorher?.seit ?? jetzt, gemeldet: erneut ? jetzt : vorher!.gemeldet, text: w.text } }));
    if (erneut)
      await adminBenachrichtigen(
        "alarm",
        `Alarm: ${ALARM_REGELN.worker.name}`,
        `${w.text}\n\nSolange er nicht läuft, bleiben Transkripte, PDF-Aufbereitung, KI-Seitenbau und Podcasts liegen, und der Zeitplan (Erinnerungen, Aufräumen, Alarme) steht. Auf dem Server nachsehen: docker compose logs --tail 50 worker – neu starten: docker compose up -d worker`,
        { text: "Zum Hintergrund", pfad: "/admin/jobs" },
      );
  } else if (vorher && !w.still) {
    const { worker: _weg, ...rest } = alt;
    void _weg;
    await schreiben(ZUSTAND, JSON.stringify(rest));
    await adminBenachrichtigen("alarm", `Entwarnung: ${ALARM_REGELN.worker.name}`, "Der Worker meldet sich wieder.", { text: "Zum Hintergrund", pfad: "/admin/jobs" });
  }
}
