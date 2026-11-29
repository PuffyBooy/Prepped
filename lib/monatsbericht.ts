import "server-only";
/**
 * Monatsbericht für den Admin: am Monatsersten eine Mail mit dem Vormonat – aktive Personen, neue Accounts und Kurse,
 * KI-Kosten nach Zweck, Probleme aus dem Protokoll, Mails, Backups. Ein- und ausschalten unter Admin → E-Mail.
 * Enthält nur Zahlen, keine Namen oder Inhalte von Schüler:innen.
 */
import { and, eq, gte, isNull, lt, sql, type AnyColumn } from "drizzle-orm";
import { db } from "@/lib/db";
import { kiNutzung, kurs, mailAusgang, podcast, protokoll, seitenaufruf, session, stoffSeite, tutorFrage, user } from "@/lib/db/schema";
import { lesen, schreiben } from "@/lib/einstellungen";
import { dollar, kostenMikro } from "@/lib/ki-bau";
import { mailBereit, mailEinreihen, mailEinstellungenLesen, seitenUrl } from "@/lib/mail";
import { mailBauen, ROLLE_TEXT, type MailInhalt } from "@/lib/mail-vorlagen";
import { serverStatusLesen, ZWECK_NAME } from "@/lib/system";
import { tutorEinstellungenLesen } from "@/lib/tutor";
import { ZEITZONE } from "@/lib/zeit";

const AN_SCHLUESSEL = "monatsbericht_aktiv";
const LETZTER_SCHLUESSEL = "monatsbericht_letzter_monat";
/** frühestens um diese Uhrzeit (Wien) am Monatsersten verschicken */
const AB_STUNDE = 7;

export async function monatsberichtAn() {
  return (await lesen(AN_SCHLUESSEL)) !== "nein";
}
export async function monatsberichtSchalten(an: boolean) {
  await schreiben(AN_SCHLUESSEL, an ? "ja" : "nein");
}
/** Für welchen Monat zuletzt verschickt ("YYYY-MM" oder null) */
export async function monatsberichtLetzter() {
  return lesen(LETZTER_SCHLUESSEL);
}

/** Jahr, Monat, Tag, Stunde in Wien */
function wien(jetzt = new Date()) {
  const t = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: ZEITZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
      .formatToParts(jetzt)
      .map((p) => [p.type, p.value]),
  );
  return { jahr: Number(t.year), monat: Number(t.month), tag: Number(t.day), stunde: Number(t.hour) };
}

/** Der Vormonat als "YYYY-MM" */
export function vormonat(jetzt = new Date()) {
  const { jahr, monat } = wien(jetzt);
  return monat === 1 ? `${jahr - 1}-12` : `${jahr}-${String(monat - 1).padStart(2, "0")}`;
}

export function monatName(monat: string) {
  const [j, m] = monat.split("-").map(Number);
  return new Date(Date.UTC(j, m - 1, 15)).toLocaleDateString("de-AT", { month: "long", year: "numeric", timeZone: "UTC" });
}

const zahl = (n: number) => n.toLocaleString("de-AT");

export type Bericht = {
  monat: string;
  personen: { gesamt: number; aktiv: number; neu: Record<string, number> };
  kurse: { gesamt: number; neu: number };
  inhalte: { seitenNeu: number; podcasts: number; aufrufe: number; tutorFragen: number };
  ki: { summe: number; vormonat: number; zwecke: { name: string; kosten: number; anfragen: number }[] };
  probleme: { fehler: number; warnungen: number; bereiche: { bereich: string; n: number }[] };
  mails: { gesendet: number; nichtZustellbar: number };
  backup: { ok: boolean; text: string };
};

export async function berichtDaten(monat: string): Promise<Bericht> {
  const start = sql`(${`${monat}-01`}::timestamp at time zone ${ZEITZONE})`;
  const ende = sql`((${`${monat}-01`}::timestamp + interval '1 month') at time zone ${ZEITZONE})`;
  const vorStart = sql`((${`${monat}-01`}::timestamp - interval '1 month') at time zone ${ZEITZONE})`;
  const imMonat = (spalte: AnyColumn) => sql`${spalte} >= ${start} and ${spalte} < ${ende}`;
  const n = sql<number>`count(*)::int`;

  const echt = isNull(user.demoWelt);
  const [[pg], neuNachRolle, [aktiv], [ku], [seiten], [pods], [aufrufe], tutor, kosten, [vorKosten], probleme, [mails], server, tutorModell] = await Promise.all([
    db.select({ n }).from(user).where(echt),
    db.select({ rolle: user.role, n }).from(user).where(and(echt, imMonat(user.createdAt))).groupBy(user.role),
    // aktiv: im Monat angemeldet oder mit einer Sitzung unterwegs
    db
      .select({ n: sql<number>`count(distinct ${user.id})::int` })
      .from(user)
      .leftJoin(session, eq(session.userId, user.id))
      .where(and(echt, sql`(${user.lastLoginAt} >= ${start} and ${user.lastLoginAt} < ${ende}) or (${session.updatedAt} >= ${start} and ${session.updatedAt} < ${ende})`)),
    db.select({ gesamt: n, neu: sql<number>`count(*) filter (where ${kurs.erstelltAm} >= ${start} and ${kurs.erstelltAm} < ${ende})::int` }).from(kurs).where(isNull(kurs.demoWelt)),
    db.select({ n }).from(stoffSeite).where(imMonat(stoffSeite.erstelltAm)),
    db.select({ n }).from(podcast).where(and(eq(podcast.status, "fertig"), imMonat(podcast.aktualisiertAm))),
    db.select({ n }).from(seitenaufruf).where(imMonat(seitenaufruf.erstelltAm)),
    db.select({ n, ein: sql<string>`coalesce(sum(${tutorFrage.inputTokens}), 0)::text`, aus: sql<string>`coalesce(sum(${tutorFrage.outputTokens}), 0)::text` }).from(tutorFrage).where(imMonat(tutorFrage.erstelltAm)),
    db.select({ zweck: kiNutzung.zweck, kosten: sql<string>`sum(${kiNutzung.kostenMikro})::text`, anfragen: n }).from(kiNutzung).where(imMonat(kiNutzung.erstelltAm)).groupBy(kiNutzung.zweck),
    db.select({ k: sql<string>`coalesce(sum(${kiNutzung.kostenMikro}), 0)::text` }).from(kiNutzung).where(and(gte(kiNutzung.erstelltAm, vorStart), lt(kiNutzung.erstelltAm, start))),
    db
      .select({ stufe: protokoll.stufe, bereich: protokoll.bereich, n })
      .from(protokoll)
      .where(and(sql`${protokoll.stufe} in ('warnung','fehler')`, imMonat(protokoll.zeit)))
      .groupBy(protokoll.stufe, protokoll.bereich),
    db
      .select({
        gesendet: sql<number>`count(*) filter (where ${mailAusgang.gesendetAm} is not null)::int`,
        aufgegeben: sql<number>`count(*) filter (where ${mailAusgang.gesendetAm} is null and ${mailAusgang.versuche} >= 5)::int`,
      })
      .from(mailAusgang)
      .where(imMonat(mailAusgang.erstelltAm)),
    serverStatusLesen(),
    tutorEinstellungenLesen().then((e) => e.modell),
  ]);

  const zwecke = kosten.map((z) => ({ name: ZWECK_NAME[z.zweck] ?? z.zweck, kosten: Number(z.kosten), anfragen: z.anfragen }));
  const t = tutor[0];
  // Tutor: Tokens pro Frage, Preis des eingestellten Modells (Schätzung wie unter System → KI-Kosten)
  if (t && t.n) zwecke.push({ name: "Tutor (geschätzt)", kosten: kostenMikro(tutorModell, { input_tokens: Number(t.ein), output_tokens: Number(t.aus) }), anfragen: t.n });
  zwecke.sort((a, b) => b.kosten - a.kosten);

  // Backup: letztes erfolgreiches innerhalb von 36 Stunden und kein Fehler
  let backup: Bericht["backup"];
  if (!server) backup = { ok: false, text: "Keine Meldung vom Server (läuft scripts/server-pflege.sh?)" };
  else if (server.backupFehler) backup = { ok: false, text: `Fehler: ${server.backupFehler}` };
  else {
    const alter = server.backupLetztes ? (Date.now() - new Date(server.backupLetztes).getTime()) / 3_600_000 : Infinity;
    const ziel = server.zielFehler ? ` · zweiter Server: Fehler (${server.zielFehler})` : server.zielLetztes ? " · zweiter Server: ok" : "";
    backup = Number.isFinite(alter) && alter < 36
      ? { ok: !server.zielFehler, text: `${server.backupAnzahl} Backups, das letzte vor ${Math.max(1, Math.round(alter))} Std.${ziel}` }
      : { ok: false, text: `Das letzte Backup ist zu alt (${server.backupLetztes || "keines"})${ziel}` };
  }

  const nach = (s: string) => probleme.filter((p) => p.stufe === s).reduce((x, p) => x + p.n, 0);
  const bereiche = new Map<string, number>();
  for (const p of probleme) bereiche.set(p.bereich, (bereiche.get(p.bereich) ?? 0) + p.n);

  return {
    monat,
    personen: { gesamt: pg.n, aktiv: aktiv.n, neu: Object.fromEntries(neuNachRolle.map((r) => [r.rolle, r.n])) },
    kurse: { gesamt: ku.gesamt, neu: ku.neu },
    inhalte: { seitenNeu: seiten.n, podcasts: pods.n, aufrufe: aufrufe.n, tutorFragen: t?.n ?? 0 },
    ki: { summe: zwecke.reduce((s, z) => s + z.kosten, 0), vormonat: Number(vorKosten.k), zwecke },
    probleme: { fehler: nach("fehler"), warnungen: nach("warnung"), bereiche: [...bereiche].map(([bereich, n]) => ({ bereich, n })).sort((a, b) => b.n - a.n).slice(0, 5) },
    mails: { gesendet: mails.gesendet, nichtZustellbar: mails.aufgegeben },
    backup,
  };
}

export function berichtMail(b: Bericht, url: string): MailInhalt {
  const name = monatName(b.monat);
  const neu = Object.entries(b.personen.neu).map(([r, n]) => `${n} ${ROLLE_TEXT[r] ?? r}`).join(", ") || "keine";
  const ki = b.ki.zwecke.length ? b.ki.zwecke.map((z) => `${z.name}: ${dollar(z.kosten)} (${zahl(z.anfragen)}×)`).join("\n") : "keine";
  const vergleich = b.ki.vormonat ? ` (Monat davor: ${dollar(b.ki.vormonat)})` : "";
  const sorgen = [
    !b.backup.ok && `Backup: ${b.backup.text}`,
    b.probleme.fehler > 0 && `${b.probleme.fehler} Fehler im Protokoll`,
    b.mails.nichtZustellbar > 0 && `${b.mails.nichtZustellbar} Mails nicht zustellbar`,
  ].filter(Boolean) as string[];
  return mailBauen({
    betreff: `[Prepped] Monatsbericht ${name}`,
    vorschau: `${b.personen.aktiv} aktiv, KI ${dollar(b.ki.summe)}${sorgen.length ? " – bitte kurz ansehen" : " – alles in Ordnung"}`,
    ueberzeile: "Admin · Monatsbericht",
    titel: `Monatsbericht ${name}`,
    absaetze: ["So lief Prepped im letzten Monat. Nur Zahlen – Details findest du im Admin-Bereich."],
    hinweis: sorgen.length ? [sorgen.join("\n"), "gefahr"] : ["Alles in Ordnung: Backups laufen, keine Fehler im Protokoll.", "erfolg"],
    fortschritt: b.personen.gesamt ? { wert: b.personen.aktiv, von: b.personen.gesamt, text: `${zahl(b.personen.aktiv)} von ${zahl(b.personen.gesamt)} Personen waren aktiv` } : undefined,
    fakten: [
      ["Aktive Personen", `${zahl(b.personen.aktiv)} von ${zahl(b.personen.gesamt)}`],
      ["Neue Accounts", neu],
      ["Neue Kurse", `${zahl(b.kurse.neu)} (insgesamt ${zahl(b.kurse.gesamt)})`],
      ["Neue Lernseiten", zahl(b.inhalte.seitenNeu)],
      ["Podcasts & Hörfassungen", zahl(b.inhalte.podcasts)],
      ["Seitenaufrufe", zahl(b.inhalte.aufrufe)],
      ["Fragen an den Tutor", zahl(b.inhalte.tutorFragen)],
      ["KI-Kosten", `${dollar(b.ki.summe)}${vergleich}`],
      ["davon", ki],
      ["Protokoll", `${zahl(b.probleme.fehler)} Fehler, ${zahl(b.probleme.warnungen)} Warnungen${b.probleme.bereiche.length ? ` (${b.probleme.bereiche.map((x) => `${x.bereich} ${x.n}`).join(", ")})` : ""}`],
      ["E-Mails", `${zahl(b.mails.gesendet)} verschickt${b.mails.nichtZustellbar ? `, ${b.mails.nichtZustellbar} nicht zustellbar` : ""}`],
      ["Backup", b.backup.text],
    ],
    knopf: ["Admin-Bereich öffnen", url],
    grund: "Diese Mail kommt jeden Monatsersten. Abschalten unter Admin → E-Mail → Monatsbericht.",
  });
}

/** Bericht für einen Monat an die Admin-Adresse schicken. Gibt die Adresse zurück (oder einen Grund). */
export async function monatsberichtSenden(monat: string): Promise<{ ok: boolean; text: string }> {
  const e = await mailEinstellungenLesen();
  if (!e.empfaenger) return { ok: false, text: "Keine Adresse für Benachrichtigungen eingetragen (oben unter „Benachrichtigungen an dich“)." };
  if (!(await mailBereit())) return { ok: false, text: "E-Mail ist noch nicht eingerichtet." };
  const mail = berichtMail(await berichtDaten(monat), await seitenUrl("/admin"));
  await mailEinreihen(e.empfaenger, mail, "admin:monatsbericht");
  return { ok: true, text: `Monatsbericht ${monatName(monat)} an ${e.empfaenger} geschickt.` };
}

let laeuft = false;
/**
 * Vom Zeitplan stündlich aufgerufen: ab dem Monatsersten (7 Uhr Wien) einmal den Bericht über den Vormonat schicken.
 * Beim allerersten Mal wird nur der Stand gemerkt – der erste Bericht kommt am nächsten Monatsersten.
 */
export async function monatsberichtWennFaellig(jetzt = new Date()) {
  if (laeuft) return;
  laeuft = true;
  try {
    const monat = vormonat(jetzt);
    const letzter = await lesen(LETZTER_SCHLUESSEL);
    if (letzter === monat) return;
    if (letzter === null) return void (await schreiben(LETZTER_SCHLUESSEL, monat));
    const { tag, stunde } = wien(jetzt);
    if (tag === 1 && stunde < AB_STUNDE) return;
    if (!(await monatsberichtAn()) || !(await mailBereit()) || !(await mailEinstellungenLesen()).empfaenger) return;
    // zuerst merken, damit ein Fehler nicht jede Stunde eine neue Mail auslöst
    await schreiben(LETZTER_SCHLUESSEL, monat);
    await monatsberichtSenden(monat);
  } finally {
    laeuft = false;
  }
}
