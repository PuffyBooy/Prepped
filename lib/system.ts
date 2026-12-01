import "server-only";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { kiNutzung, mailAusgang, protokoll, tutorFrage, user } from "@/lib/db/schema";
import { lesen, schreiben } from "@/lib/einstellungen";
import { faecherLesen } from "@/lib/inhalte";
import { kostenMikro } from "@/lib/ki-bau";
import { mailBereit, mailVerbindungTesten } from "@/lib/mail";
import { UPLOAD_ORDNER } from "@/lib/mitschriften";
import { pruefungenLesen } from "@/lib/pruefungen";
import { kiApiKey, tutorEinstellungenLesen } from "@/lib/tutor";

/**
 * Admin → System: Zustand der Seite (Datenbank, Mail, KI, Speicher, Takt, Server, Backups), Funktionstest,
 * Leistung und KI-Kosten. Was nur der Server selbst weiß (Version, Festplatte, Backups), meldet
 * scripts/server-pflege.sh alle 2 Minuten in die Datei .server-status.json im Upload-Ordner.
 */

const STATUS_DATEI = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, ".server-status.json");
const BACKUP_AUFTRAG = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, ".backup-auftrag");
const TAKT_SCHLUESSEL = "zeitplan_letzter_lauf";

/* ------------------------------ Takt ------------------------------ */

export async function taktMerken() {
  await schreiben(TAKT_SCHLUESSEL, new Date().toISOString());
}

export async function letzterTakt(): Promise<Date | null> {
  const w = await lesen(TAKT_SCHLUESSEL);
  return w ? new Date(w) : null;
}

/* ------------------------------ Server (vom Host) ------------------------------ */

export type ServerStatus = {
  zeit: string;
  commit: string;
  commitZeit: string;
  commitText: string;
  updateFehler: string;
  /** Neuer Stand wartet auf die Tests auf GitHub (art „wartet“) oder sie sind rot (art „rot“) – fehlt bei älteren Server-Ständen */
  updateWartet?: string;
  updateWartetArt?: string;
  backupAnzahl: number;
  backupLetztes: string;
  backupDbGroesse: number;
  backupUploadsGroesse: number;
  /** Kopien der hochgeladenen Dateien hier am Server und Platz aller Backups zusammen – fehlt bei älteren Server-Ständen */
  backupDateienAnzahl?: number;
  backupOrdnerGroesse?: number;
  backupFehler: string;
  platteGesamt: number;
  platteFrei: number;
  ramGesamt: number;
  ramFrei: number;
  swapGesamt: number;
  betriebszeit: string;
  /** Backup auf einen zweiten Server (scripts/backup-ziel.sh) – fehlt bei älteren Server-Ständen */
  zielSchluessel?: string;
  zielLetztes?: string;
  zielLetztesName?: string;
  zielAnzahl?: string;
  zielFehler?: string;
  zielLaeuft?: string;
  zielTest?: string;
  zielTestOk?: string;
  zielTestZeit?: string;
  zielFingerabdruck?: string;
  /** Updates (scripts/auto-update.sh, deploy.sh): Modus, neue Änderungen auf GitHub, letztes Ergebnis, vorige Version */
  updateModus?: string;
  updateNeu?: { hash: string; zeit: string; text: string }[];
  updateZeit?: string;
  updateOk?: string;
  updateText?: string;
  updateDauer?: string;
  version?: string;
  vorher?: string;
  vorherBild?: boolean;
  /** Testsystem (scripts/testsystem.sh) */
  testsystem?: {
    zustand: string;
    text: string;
    zeit: string;
    version: string;
    port: number;
    laeuft: boolean;
    adresse: string;
    /** Zweig, dem das Testsystem folgt (start-zweig), mit Commit und letztem Nachziehen – fehlt bei älteren Server-Ständen */
    zweig?: string;
    commit?: string;
    nachziehen?: string;
    /** baut = zieht gerade nach, fehler = letzter neuer Commit ließ sich nicht einspielen */
    nachziehenArt?: "ok" | "baut" | "fehler";
    /** Zweig, den „Test-Zweig ansehen“ nimmt (TEST_ZWEIG, sonst test bzw. test-sc) */
    standardZweig?: string;
  } | null;
  /** verschlüsselte Sicherung mit restic (scripts/backup-ziel.sh) */
  resticZeit?: string;
  resticFehler?: string;
  resticText?: string;
  resticPruefung?: string;
  resticLaeuft?: string;
  resticPasswort?: string;
  /** lückenlose Sicherung (scripts/sicherung.sh): letzte Läufe … */
  sicherung?: Partial<Record<"grund" | "test" | "zurueck", { ok: boolean; zeit: string; text: string }>> | null;
  /** … und Zustand: Archiv an?, Grundsicherungen (Unix-Sekunden), letzte Archiv-Datei */
  lueckenlos?: { archiv: boolean; grundAnzahl: number; aelteste: number | null; neueste: number | null; walZeit: number | null; walMb: number } | null;
  /** letzter Schlüsselwechsel (scripts/schluessel-wechseln.sh); seit = Unix-Sekunden, 0 = noch nie */
  schluessel?: { zeit: string; ok: string; text: string; seit: number } | null;
  /** Sicherheit des Servers selbst (scripts/haerten.sh): fail2ban = Liste der Sperren, „aus“ oder „fehlt“ */
  server?: { fail2ban: string; sshPasswort: "an" | "aus"; osUpdates: "an" | "aus"; firewall: "an" | "aus" } | null;
};

export async function serverStatusLesen(): Promise<ServerStatus | null> {
  try {
    return JSON.parse(await fs.readFile(STATUS_DATEI, "utf8")) as ServerStatus;
  } catch {
    return null;
  }
}

/* ------------------------------ Wie lange / wie oft aufheben (scripts/backup.sh) ------------------------------ */

const AUFHEBEN_DATEI = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, ".backup.conf");

/**
 * dateien: Kopien der hochgeladenen Dateien hier am Server. „auto“ = eine, keine, wenn die verschlüsselte Sicherung auf dem
 * zweiten Server läuft (die hat schon alle Dateien). Die Datenbank-Backups sind klein und bleiben dbTage lang.
 */
export type BackupAufheben = { dbTage: number; dateien: "auto" | "0" | "1" | "3" };
export const AUFHEBEN_STANDARD: BackupAufheben = { dbTage: 14, dateien: "auto" };
export const DATEIEN_ARTEN = ["auto", "0", "1", "3"] as const;

export async function backupAufhebenLesen(): Promise<BackupAufheben> {
  try {
    const text = await fs.readFile(AUFHEBEN_DATEI, "utf8");
    const w = (k: string) => new RegExp(`^${k}=(.*)$`, "m").exec(text)?.[1]?.trim() ?? "";
    const tage = Number(w("DB_TAGE"));
    const dateien = w("DATEIEN");
    return {
      dbTage: Number.isInteger(tage) && tage >= 1 && tage <= 365 ? tage : AUFHEBEN_STANDARD.dbTage,
      dateien: (DATEIEN_ARTEN as readonly string[]).includes(dateien) ? (dateien as BackupAufheben["dateien"]) : AUFHEBEN_STANDARD.dateien,
    };
  } catch {
    return { ...AUFHEBEN_STANDARD };
  }
}

export async function backupAufhebenSpeichern(a: BackupAufheben) {
  if (!Number.isInteger(a.dbTage) || a.dbTage < 1 || a.dbTage > 365 || !DATEIEN_ARTEN.includes(a.dateien)) throw new Error("ungültig");
  await fs.mkdir(UPLOAD_ORDNER, { recursive: true });
  await fs.writeFile(AUFHEBEN_DATEI + ".neu", `DB_TAGE=${a.dbTage}\nDATEIEN=${a.dateien}\n`, { mode: 0o600 });
  await fs.rename(AUFHEBEN_DATEI + ".neu", AUFHEBEN_DATEI);
}

export async function backupAnfordern() {
  await fs.mkdir(UPLOAD_ORDNER, { recursive: true });
  await fs.writeFile(BACKUP_AUFTRAG, new Date().toISOString());
}

export async function backupAngefordert(): Promise<Date | null> {
  try {
    return (await fs.stat(BACKUP_AUFTRAG)).mtime;
  } catch {
    return null;
  }
}

/* ------------------------------ Status ------------------------------ */

export type Ampel = "gut" | "warnung" | "fehler" | "aus";
export type Kachel = { name: string; ampel: Ampel; wert: string; hilfe: string };

const MB = 1024 * 1024;
export function groesse(bytes: number) {
  if (bytes >= 1024 * MB) return `${(bytes / 1024 / MB).toFixed(1).replace(".", ",")} GB`;
  return `${Math.max(0, Math.round(bytes / MB))} MB`;
}
function minutenHer(d: Date | string | null) {
  if (!d) return Infinity;
  return (Date.now() - new Date(d).getTime()) / 60_000;
}
function seitText(min: number) {
  if (!Number.isFinite(min)) return "nie";
  if (min < 2) return "gerade eben";
  if (min < 90) return `vor ${Math.round(min)} Min.`;
  if (min < 48 * 60) return `vor ${Math.round(min / 60)} Std.`;
  return `vor ${Math.round(min / 1440)} Tagen`;
}

export async function statusLesen(): Promise<{ kacheln: Kachel[]; server: ServerStatus | null }> {
  const kacheln: Kachel[] = [];
  const aufheben = await backupAufhebenLesen();

  // Datenbank
  const start = performance.now();
  try {
    const [g] = await db.execute<{ groesse: string }>(sql`select pg_database_size(current_database())::text as groesse`).then((r) => r.rows);
    const ms = Math.round(performance.now() - start);
    kacheln.push({ name: "Datenbank", ampel: ms < 200 ? "gut" : "warnung", wert: `${ms} ms`, hilfe: `Größe ${groesse(Number(g?.groesse ?? 0))}` });
  } catch (e) {
    kacheln.push({ name: "Datenbank", ampel: "fehler", wert: "nicht erreichbar", hilfe: e instanceof Error ? e.message : "" });
  }

  // E-Mail
  const bereit = await mailBereit();
  const [q] = await db
    .select({
      wartend: sql<number>`count(*) filter (where ${mailAusgang.gesendetAm} is null and ${mailAusgang.versuche} < 5)::int`,
      aufgegeben: sql<number>`count(*) filter (where ${mailAusgang.gesendetAm} is null and ${mailAusgang.versuche} >= 5 and ${mailAusgang.erstelltAm} > now() - interval '7 days')::int`,
      heute: sql<number>`count(*) filter (where ${mailAusgang.gesendetAm} > now() - interval '24 hours')::int`,
    })
    .from(mailAusgang);
  kacheln.push({
    name: "E-Mail",
    ampel: !bereit ? "aus" : q.aufgegeben > 0 ? "fehler" : q.wartend > 3 ? "warnung" : "gut",
    wert: !bereit ? "aus" : `${q.heute} in 24 Std.`,
    hilfe: !bereit ? "Admin → System → E-Mail" : `${q.wartend} wartend${q.aufgegeben ? `, ${q.aufgegeben} nicht zustellbar (7 Tage)` : ""}`,
  });

  // KI
  const ki = await tutorEinstellungenLesen();
  const [kf] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(protokoll)
    .where(and(eq(protokoll.bereich, "ki"), eq(protokoll.stufe, "warnung"), gte(protokoll.zeit, sql`now() - interval '24 hours'`)));
  kacheln.push({
    name: "KI",
    ampel: !ki.apiKeyVorhanden ? "aus" : kf.n > 0 ? "warnung" : "gut",
    wert: ki.apiKeyVorhanden ? "eingerichtet" : "aus",
    hilfe: ki.apiKeyVorhanden ? `${kf.n} Fehler in 24 Std. · Tutor ${ki.modell}` : "Admin → System → KI",
  });

  // Takt
  const takt = await letzterTakt();
  const tm = minutenHer(takt);
  kacheln.push({ name: "Takt (Erinnerungen)", ampel: tm < 12 ? "gut" : tm < 60 ? "warnung" : "fehler", wert: seitText(tm), hilfe: "läuft alle 5 Minuten im Server" });

  // Speicherplatz (Upload-Ordner = Docker-Volume auf der Festplatte des Servers)
  try {
    const p = await fs.statfs(UPLOAD_ORDNER).catch(() => fs.statfs(process.cwd()));
    const frei = p.bavail * p.bsize;
    const gesamt = p.blocks * p.bsize;
    const anteil = gesamt ? frei / gesamt : 1;
    kacheln.push({ name: "Speicherplatz", ampel: anteil > 0.2 ? "gut" : anteil > 0.08 ? "warnung" : "fehler", wert: `${groesse(frei)} frei`, hilfe: `von ${groesse(gesamt)}` });
  } catch {
    kacheln.push({ name: "Speicherplatz", ampel: "aus", wert: "unbekannt", hilfe: "" });
  }

  // Server und Backups (vom Host gemeldet)
  const server = await serverStatusLesen();
  const sm = minutenHer(server?.zeit ?? null);
  kacheln.push({
    name: "Server-Pflege",
    ampel: !server ? "aus" : sm < 15 ? (server.updateFehler ? "warnung" : "gut") : "fehler",
    wert: server ? seitText(sm) : "keine Meldung",
    hilfe: !server ? "Automatisches Update einrichten (README)" : server.updateFehler ? `Update fehlgeschlagen (${server.updateFehler})` : `Version ${server.commit}`,
  });
  const bm = minutenHer(server?.backupLetztes || null);
  // Wiederherstellungstest (lückenlose Sicherung): gescheitert = Warnung, auch wenn das Backup selbst klappt
  const test = server?.sicherung?.test;
  kacheln.push({
    name: "Backup",
    ampel: !server ? "aus" : server.backupFehler ? "fehler" : bm >= 72 * 60 ? "fehler" : bm >= 30 * 60 || (test && !test.ok) ? "warnung" : "gut",
    wert: server ? seitText(bm) : "unbekannt",
    hilfe: server
      ? server.backupFehler
        ? server.backupFehler.slice(0, 120)
        : test && !test.ok
          ? `Wiederherstellungstest: ${test.text}`.slice(0, 120)
          : `${server.backupAnzahl} Backups (${aufheben.dbTage} Tage)${test?.ok ? ", Wiederherstellung getestet" : ""}`
      : "",
  });

  return { kacheln, server };
}

export function prozessInfo() {
  const m = process.memoryUsage();
  return {
    laufzeit: process.uptime(),
    ram: m.rss,
    heap: m.heapUsed,
    node: process.version,
    last: os.loadavg().map((x) => x.toFixed(2)).join(" · "),
    kerne: os.cpus().length,
  };
}

/* ------------------------------ Funktionstest ------------------------------ */

export type Pruefpunkt = { name: string; ok: boolean | null; text: string; ms: number };

async function messen(name: string, f: () => Promise<string | null>): Promise<Pruefpunkt> {
  const start = performance.now();
  try {
    const text = await f();
    return { name, ok: text === null ? null : true, text: text ?? "nicht eingerichtet", ms: Math.round(performance.now() - start) };
  } catch (e) {
    return { name, ok: false, text: e instanceof Error ? e.message.slice(0, 300) : String(e), ms: Math.round(performance.now() - start) };
  }
}

export async function funktionstest(): Promise<Pruefpunkt[]> {
  return Promise.all([
    messen("Datenbank", async () => {
      const [z] = await db.select({ n: sql<number>`count(*)::int` }).from(user);
      return `${z.n} Accounts`;
    }),
    messen("Migrationen", async () => {
      const journal = JSON.parse(await fs.readFile(path.join(process.cwd(), "drizzle", "meta", "_journal.json"), "utf8")) as { entries: unknown[] };
      const r = await db.execute<{ n: number }>(sql`select count(*)::int as n from drizzle.__drizzle_migrations`);
      const n = Number(r.rows[0]?.n ?? 0);
      if (n < journal.entries.length) throw new Error(`${journal.entries.length - n} Migration(en) fehlen – Server neu starten oder deploy.sh`);
      return `${n} von ${journal.entries.length} eingespielt`;
    }),
    messen("Upload-Ordner", async () => {
      const datei = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, `.test-${randomUUID()}`);
      await fs.mkdir(UPLOAD_ORDNER, { recursive: true });
      await fs.writeFile(datei, "ok");
      const gelesen = await fs.readFile(datei, "utf8");
      await fs.rm(datei, { force: true });
      if (gelesen !== "ok") throw new Error("Datei kam falsch zurück");
      return "schreiben und lesen geht";
    }),
    messen("Lerninhalte", async () => {
      const f = await faecherLesen({ auchUnsichtbare: true });
      return `${f.length} Fächer, ${f.reduce((s, x) => s + x.themen.length, 0)} Themen`;
    }),
    messen("E-Mail-Server", async () => {
      if (!(await mailBereit())) return null;
      await mailVerbindungTesten();
      return "Verbindung und Anmeldung klappen";
    }),
    messen("KI (Anthropic)", async () => {
      const e = await tutorEinstellungenLesen();
      if (!e.apiKeyVorhanden) return null;
      const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 0, timeout: 20_000 });
      await client.models.retrieve(e.modell);
      if (e.modellSeiten !== e.modell) await client.models.retrieve(e.modellSeiten);
      return `Schlüssel gültig · ${e.modell}${e.modellSeiten !== e.modell ? ` und ${e.modellSeiten}` : ""}`;
    }),
    messen("Takt", async () => {
      const t = minutenHer(await letzterTakt());
      if (t > 12) throw new Error(`letzter Lauf ${seitText(t)} – läuft der Server erst kurz?`);
      return `letzter Lauf ${seitText(t)}`;
    }),
    messen("Server-Pflege und Backup", async () => {
      const s = await serverStatusLesen();
      if (!s) return null;
      if (minutenHer(s.zeit) > 15) throw new Error(`letzte Meldung ${seitText(minutenHer(s.zeit))} – läuft das automatische Update?`);
      if (s.backupFehler) throw new Error(s.backupFehler);
      if (minutenHer(s.backupLetztes || null) > 30 * 60) throw new Error(`letztes Backup ${seitText(minutenHer(s.backupLetztes || null))}`);
      return `letztes Backup ${seitText(minutenHer(s.backupLetztes))}`;
    }),
    messen("Backup auf zweitem Server", async () => {
      const [s, z] = await Promise.all([serverStatusLesen(), backupZielLesen()]);
      if (!s || !z.aktiv) return null;
      if (s.zielFehler) throw new Error(s.zielFehler);
      if (minutenHer(s.zielLetztes || null) > 30 * 60) throw new Error(`letzte Übertragung ${seitText(minutenHer(s.zielLetztes || null))}`);
      return `letzte Übertragung ${seitText(minutenHer(s.zielLetztes!))} nach ${z.host}`;
    }),
  ]);
}

/* ------------------------------ Leistung ------------------------------ */

export async function leistungMessen() {
  const mal = async (name: string, f: () => Promise<unknown>) => {
    const start = performance.now();
    await f();
    return { name, ms: Math.round(performance.now() - start) };
  };
  const zeiten = [
    await mal("Datenbank: einfache Abfrage", () => db.execute(sql`select 1`)),
    await mal("Alle Fächer und Themen laden", () => faecherLesen({ auchUnsichtbare: true })),
    await mal("Prüfungen laden", () => pruefungenLesen({ auchUnsichtbare: true })),
    await mal("Nutzerliste zählen", () => db.select({ n: sql`count(*)` }).from(user)),
  ];
  const tabellen = (
    await db.execute<{ name: string; groesse: string; zeilen: string }>(sql`
      select relname as name, pg_total_relation_size(relid)::text as groesse, n_live_tup::text as zeilen
      from pg_stat_user_tables order by pg_total_relation_size(relid) desc limit 10`)
  ).rows.map((r) => ({ name: r.name, groesse: Number(r.groesse), zeilen: Number(r.zeilen) }));
  return { zeiten, tabellen };
}

/* ------------------------------ KI-Kosten ------------------------------ */

export const ZWECK_NAME: Record<string, string> = {
  seite_neu: "Seiten bauen",
  stoff_plan: "Stoff hochladen (Plan)",
  stoff_chat: "Stoff hochladen (Gespräch)",
  seite_aendern: "Seiten ändern",
  termine_import: "Termine einlesen",
  tutor: "Tutor",
  uebungsset: "Übungssets",
  uebungsset_mehr: "Übungssets (mehr Aufgaben)",
  podcast_skript: "Podcast (Skript)",
  podcast_stimme: "Podcast (Stimme)",
  hoerfassung_skript: "Hörfassung (Skript)",
  hoerfassung_stimme: "Hörfassung (Stimme)",
  websuche: "Websuche im Tutor",
  tutor_sprache: "Spracheingabe im Tutor",
  transkript: "Videos transkribieren",
  mitschrift: "Mitschriften abschreiben",
  mitschrift_stapel: "Mitschriften abschreiben (Stapel, halber Preis)",
  pdf_auszug: "Große PDFs aufbereiten",
  ki_pruefung: "Prüflauf (Admin)",
};

export async function kiKosten() {
  const tutorModell = (await tutorEinstellungenLesen()).modell;
  const seitenbau = await db
    .select({
      monat: sql<string>`to_char(${kiNutzung.erstelltAm} at time zone 'Europe/Vienna', 'YYYY-MM')`,
      zweck: kiNutzung.zweck,
      kosten: sql<string>`sum(${kiNutzung.kostenMikro})::text`,
      anfragen: sql<number>`count(*)::int`,
    })
    .from(kiNutzung)
    .where(gte(kiNutzung.erstelltAm, sql`date_trunc('month', now()) - interval '5 months'`))
    .groupBy(sql`1`, kiNutzung.zweck);
  // Tutor: Tokens werden pro Frage gezählt; Preis des aktuell eingestellten Modells (Schätzung)
  const tutor = await db
    .select({
      monat: sql<string>`to_char(${tutorFrage.erstelltAm} at time zone 'Europe/Vienna', 'YYYY-MM')`,
      ein: sql<string>`sum(${tutorFrage.inputTokens})::text`,
      aus: sql<string>`sum(${tutorFrage.outputTokens})::text`,
      anfragen: sql<number>`count(*)::int`,
    })
    .from(tutorFrage)
    .where(gte(tutorFrage.erstelltAm, sql`date_trunc('month', now()) - interval '5 months'`))
    .groupBy(sql`1`);

  const monate = new Map<string, Record<string, { kosten: number; anfragen: number }>>();
  const dazu = (monat: string, zweck: string, kosten: number, anfragen: number) => {
    const m = monate.get(monat) ?? {};
    const alt = m[zweck] ?? { kosten: 0, anfragen: 0 };
    m[zweck] = { kosten: alt.kosten + kosten, anfragen: alt.anfragen + anfragen };
    monate.set(monat, m);
  };
  for (const z of seitenbau) dazu(z.monat, z.zweck, Number(z.kosten), z.anfragen);
  for (const z of tutor) dazu(z.monat, "tutor", kostenMikro(tutorModell, { input_tokens: Number(z.ein), output_tokens: Number(z.aus) }), z.anfragen);

  const proPerson = await db
    .select({ name: sql<string>`coalesce(${user.username}, 'gelöscht')`, kosten: sql<string>`sum(${kiNutzung.kostenMikro})::text`, anfragen: sql<number>`count(*)::int` })
    .from(kiNutzung)
    .leftJoin(user, eq(user.id, kiNutzung.userId))
    .where(gte(kiNutzung.erstelltAm, sql`date_trunc('month', now() at time zone 'Europe/Vienna') at time zone 'Europe/Vienna'`))
    .groupBy(user.username)
    .orderBy(desc(sql`sum(${kiNutzung.kostenMikro})`))
    .limit(15);

  return {
    monate: [...monate.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([monat, z]) => ({ monat, zwecke: z, summe: Object.values(z).reduce((s, x) => s + x.kosten, 0) })),
    proPerson: proPerson.map((p) => ({ name: p.name, kosten: Number(p.kosten), anfragen: p.anfragen })),
    zweckName: ZWECK_NAME,
    tutorModell,
  };
}

/* ------------------------------ Backup herunterladen ------------------------------ */

const DOWNLOAD_ORDNER = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, ".backup-download");
const DOWNLOAD_AUFTRAG = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, ".backup-download-auftrag");

export async function backupDownloadAnfordern() {
  await fs.mkdir(UPLOAD_ORDNER, { recursive: true });
  await fs.writeFile(DOWNLOAD_AUFTRAG, new Date().toISOString());
}

/** Die bereitgelegte Datenbank-Sicherung (oder null) und ob gerade eine angefordert ist */
/** Name einer Datenbank-Sicherung: <installation>-<zeit>.dump (sacrelernen-…, bei COMPOSE_PROJECT_NAME z. B. prepped-…) */
const SICHERUNG_NAME = /^[a-z0-9][a-z0-9_-]*-\d{4}-\d{2}-\d{2}_\d{6}\.dump$/;

export async function backupDownloadStand() {
  const angefordert = await fs.stat(DOWNLOAD_AUFTRAG).then((s) => s.mtime).catch(() => null);
  try {
    const namen = (await fs.readdir(DOWNLOAD_ORDNER)).filter((n) => SICHERUNG_NAME.test(n));
    if (!namen.length) return { angefordert, datei: null };
    const name = namen.sort().at(-1)!;
    const info = await fs.stat(path.join(DOWNLOAD_ORDNER, name));
    return { angefordert, datei: { name, groesse: info.size, zeit: info.mtime } };
  } catch {
    return { angefordert, datei: null };
  }
}

export function backupDownloadPfad(name: string) {
  if (!SICHERUNG_NAME.test(name)) return null;
  return path.join(DOWNLOAD_ORDNER, name);
}

/** Bereitgelegte Sicherungen nach 24 Stunden löschen (sie enthalten alle Daten) */
export async function backupDownloadAufraeumen() {
  try {
    for (const n of await fs.readdir(DOWNLOAD_ORDNER)) {
      const p = path.join(DOWNLOAD_ORDNER, n);
      const info = await fs.stat(p);
      if (Date.now() - info.mtimeMs > 24 * 3_600_000) await fs.rm(p, { force: true });
    }
  } catch {}
}

/* ------------------------------ Backup auf einen zweiten Server (SSH) ------------------------------ */

const ZIEL_DATEI = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, ".backup-ziel.conf");
const ZIEL_TEST = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, ".backup-ziel-test");
const ZIEL_NEU = path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, ".backup-ziel-neu");

export type BackupZiel = { aktiv: boolean; host: string; port: number; nutzer: string; ordner: string; behalten: number; verschluesselt: boolean };
export const ZIEL_STANDARD: BackupZiel = { aktiv: false, host: "", port: 22, nutzer: "", ordner: "prepped-backups", behalten: 14, verschluesselt: true };

/** Dieselben Regeln prüft scripts/backup-ziel.sh noch einmal – die Werte landen dort in einem Befehl. */
export const ZIEL_REGELN = {
  host: /^[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$/,
  nutzer: /^[a-z_][a-z0-9_.-]{0,31}$/,
  ordner: /^[A-Za-z0-9._/~-]+$/,
};

export async function backupZielLesen(): Promise<BackupZiel> {
  try {
    const werte = Object.fromEntries(
      (await fs.readFile(ZIEL_DATEI, "utf8"))
        .split("\n")
        .map((z) => z.split("="))
        .filter((t) => t.length >= 2)
        .map(([k, ...v]) => [k.trim(), v.join("=").trim()]),
    );
    return {
      aktiv: werte.AKTIV === "1",
      host: werte.HOST ?? "",
      port: Number(werte.PORT) || 22,
      nutzer: werte.NUTZER ?? "",
      ordner: werte.ORDNER || ZIEL_STANDARD.ordner,
      behalten: Number(werte.BEHALTEN) || ZIEL_STANDARD.behalten,
      // fehlt bei älteren Einstellungen → an
      verschluesselt: werte.RESTIC !== "0",
    };
  } catch {
    return { ...ZIEL_STANDARD };
  }
}

export async function backupZielSpeichern(z: BackupZiel) {
  if (!ZIEL_REGELN.host.test(z.host) || !ZIEL_REGELN.nutzer.test(z.nutzer) || !ZIEL_REGELN.ordner.test(z.ordner)) throw new Error("ungültig");
  await fs.mkdir(UPLOAD_ORDNER, { recursive: true });
  const text = [`AKTIV=${z.aktiv ? 1 : 0}`, `HOST=${z.host}`, `PORT=${z.port}`, `NUTZER=${z.nutzer}`, `ORDNER=${z.ordner}`, `BEHALTEN=${z.behalten}`, `RESTIC=${z.verschluesselt ? 1 : 0}`, ""].join("\n");
  await fs.writeFile(ZIEL_DATEI + ".neu", text, { mode: 0o600 });
  await fs.rename(ZIEL_DATEI + ".neu", ZIEL_DATEI);
}

export async function backupZielTestAnfordern(neuKennenlernen = false) {
  await fs.mkdir(UPLOAD_ORDNER, { recursive: true });
  await fs.writeFile(neuKennenlernen ? ZIEL_NEU : ZIEL_TEST, new Date().toISOString());
}

export async function backupZielTestAngefordert(): Promise<Date | null> {
  for (const d of [ZIEL_TEST, ZIEL_NEU]) {
    const t = await fs.stat(d).then((s) => s.mtime).catch(() => null);
    if (t) return t;
  }
  return null;
}
