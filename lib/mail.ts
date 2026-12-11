import "server-only";
import { and, desc, eq, isNull, lt, sql } from "drizzle-orm";
import { after } from "next/server";
import nodemailer, { type Transporter } from "nodemailer";
import { db } from "@/lib/db";
import { mailAusgang, user } from "@/lib/db/schema";
import { lesen, schreiben } from "@/lib/einstellungen";
import { entschluesseln, lesbar, verschluesseln } from "@/lib/geheim";
import { type MailInhalt, seiteEinsetzen } from "@/lib/mail-vorlagen";
import { protokollieren } from "@/lib/protokoll";
import { NutzerFehler } from "@/lib/fehler";
import { istSprache, STANDARD_SPRACHE, type Sprache } from "@/lib/sprache";

/**
 * E-Mails verschicken – eingerichtet komplett im Admin-Panel (Admin → System → E-Mail), wie im Campus-Projekt:
 * - Zugang zum Postfach (SMTP) liegt in der Datenbank, das Passwort verschlüsselt (lib/geheim.ts).
 * - Mails kommen zuerst in eine Warteschlange (Tabelle mail_ausgang) und werden gleich nach der Antwort an den
 *   Browser verschickt. Was nicht klappt, wird später erneut versucht (bis zu 5-mal: nach 5, 10, 20, 40 Minuten).
 * - Ein Fehler beim Versand bricht nie eine Registrierung o. Ä. ab; er landet im Protokoll.
 */

export type MailKonfig = {
  aktiv: boolean;
  host: string;
  port: number;
  verschluesselung: "starttls" | "ssl" | "keine";
  benutzer: string;
  absender: string;
  absenderName: string;
  antwortAn: string;
  /** Adresse der Seite für Links in Mails, z. B. https://prepped.at */
  adresse: string;
};

const STANDARD: MailKonfig = {
  aktiv: false,
  host: "smtp.world4you.com",
  port: 587,
  verschluesselung: "starttls",
  benutzer: "",
  absender: "",
  absenderName: "Prepped",
  antwortAn: "",
  adresse: "",
};

const SCHLUESSEL = { konfig: "mail_konfig", passwort: "mail_passwort" };
const MAX_VERSUCHE = 5;

/** Ersatz für Installationen, die den Zugang noch in der .env haben (wird beim ersten Speichern im Admin übernommen). */
function ausEnv(): Partial<MailKonfig> & { passwort?: string } {
  if (!process.env.SMTP_HOST) return {};
  return {
    aktiv: true,
    host: process.env.SMTP_HOST,
    port: Number.parseInt(process.env.SMTP_PORT || "587", 10),
    verschluesselung: process.env.SMTP_SECURE === "true" || process.env.SMTP_PORT === "465" ? "ssl" : "starttls",
    benutzer: process.env.SMTP_USER || "",
    absender: (process.env.MAIL_ABSENDER || process.env.SMTP_USER || "").replace(/^.*<([^>]+)>.*$/, "$1"),
    antwortAn: process.env.MAIL_ANTWORT_AN || "",
    passwort: process.env.SMTP_PASS || "",
  };
}

// kleiner Zwischenspeicher, damit nicht jede Mail die Einstellungen neu liest
let cache: { zeit: number; konfig: MailKonfig; passwort: string } | null = null;

export async function mailKonfigLesen(): Promise<MailKonfig & { passwortGesetzt: boolean }> {
  const { konfig, passwort } = await mitPasswort();
  return { ...konfig, passwortGesetzt: passwort !== "" };
}

async function mitPasswort(): Promise<{ konfig: MailKonfig; passwort: string }> {
  if (cache && Date.now() - cache.zeit < 30_000) return cache;
  const [roh, pw] = await Promise.all([lesen(SCHLUESSEL.konfig), lesen(SCHLUESSEL.passwort)]);
  let gespeichert: Partial<MailKonfig> = {};
  try {
    gespeichert = roh ? (JSON.parse(roh) as Partial<MailKonfig>) : {};
  } catch {}
  const env = roh ? {} : ausEnv();
  const konfig: MailKonfig = { ...STANDARD, ...env, ...gespeichert };
  if (!konfig.adresse) konfig.adresse = (process.env.BETTER_AUTH_URL || "").replace(/\/+$/, "");
  const passwort = entschluesseln(pw) ?? (roh ? "" : (env.passwort ?? ""));
  cache = { zeit: Date.now(), konfig, passwort };
  return cache;
}

export async function mailKonfigSpeichern(neu: MailKonfig, neuesPasswort: string | null) {
  await schreiben(SCHLUESSEL.konfig, JSON.stringify(neu));
  if (neuesPasswort !== null) await schreiben(SCHLUESSEL.passwort, neuesPasswort ? verschluesseln(neuesPasswort) : "");
  cache = null;
  transportCache = null;
}

export async function mailBereit() {
  const { konfig } = await mitPasswort();
  return konfig.aktiv && Boolean(konfig.host && konfig.absender);
}

/** Basis-Adresse der Seite für Links, z. B. https://prepped.at/einladung/… */
export async function seitenUrl(pfad = "") {
  const { konfig } = await mitPasswort();
  return (konfig.adresse || "http://localhost:3000").replace(/\/+$/, "") + pfad;
}

let transportCache: { schluessel: string; t: Transporter } | null = null;
function transport(k: MailKonfig, passwort: string) {
  const lokal = ["localhost", "127.0.0.1"].includes(k.host);
  const schluessel = JSON.stringify([k.host, k.port, k.verschluesselung, k.benutzer, passwort]);
  if (transportCache?.schluessel !== schluessel) {
    transportCache = {
      schluessel,
      t: nodemailer.createTransport({
        host: k.host,
        port: k.port,
        secure: k.verschluesselung === "ssl",
        requireTLS: k.verschluesselung === "starttls" && !lokal,
        ignoreTLS: k.verschluesselung === "keine",
        auth: k.benutzer || passwort ? { user: k.benutzer || k.absender, pass: passwort } : undefined,
        connectionTimeout: 15_000,
        greetingTimeout: 15_000,
        socketTimeout: 30_000,
      }),
    };
  }
  return transportCache.t;
}

function absenderZeile(k: MailKonfig) {
  return k.absenderName ? { name: k.absenderName, address: k.absender } : k.absender;
}

/** Mail sofort schicken (Test-Mail). Wirft bei Fehlern mit der Meldung des Mailservers. */
export async function mailSofort(an: string, inhalt: MailInhalt) {
  const { konfig, passwort } = await mitPasswort();
  if (!konfig.host || !konfig.absender) throw new NutzerFehler("Bitte zuerst SMTP-Server und Absender eintragen.");
  const m = seiteEinsetzen(inhalt, await seitenUrl());
  await transport(konfig, passwort).sendMail({
    from: absenderZeile(konfig),
    to: an,
    replyTo: konfig.antwortAn || undefined,
    subject: m.betreff,
    html: m.html,
    text: m.text,
  });
}

/**
 * Sprache des Empfängers (user.sprache, Mehrsprachigkeit Etappe 2), gesucht über die E-Mail-Adresse.
 * Ohne Account (Kontaktformular, Einladung an neue Adressen) oder bei Fehlern: Deutsch.
 */
async function empfaengerSprache(adresse: string): Promise<Sprache> {
  // Adressen stehen klein geschrieben in der Datenbank (wie in lib/konto-mails.ts)
  try {
    const [z] = await db
      .select({ sprache: user.sprache })
      .from(user)
      .where(eq(user.email, adresse.trim().toLowerCase()))
      .limit(1);
    const s = z?.sprache;
    return istSprache(s) ? s : STANDARD_SPRACHE;
  } catch {
    return STANDARD_SPRACHE;
  }
}

/**
 * Mail in die Warteschlange legen und gleich nach der Antwort verschicken.
 * Ohne eingeschalteten Versand passiert nichts (gibt false zurück).
 * Hat die Mail eine englische Fassung (inhalt.en), bekommt der Empfänger sie, wenn er Englisch gewählt hat.
 */
export async function mailEinreihen(an: string, inhalt: MailInhalt, art: string, antwortAn?: string): Promise<boolean> {
  try {
    if (!(await mailBereit()) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(an)) return false;
    const fassung = inhalt.en && (await empfaengerSprache(inhalt.spracheVon ?? an)) === "en" ? inhalt.en : inhalt;
    // Adresse der Seite für Impressum und Datenschutz in der Fußzeile einsetzen
    const m = seiteEinsetzen({ betreff: fassung.betreff, html: fassung.html, text: fassung.text }, await seitenUrl());
    // Demo-Accounts (…@demo.invalid) bekommen nie Mails
    if (an.toLowerCase().endsWith("@demo.invalid")) return false;
    // Inhalt verschlüsselt: Mails enthalten Links zum Passwort-Setzen, Einladungen und persönliche Nachrichten
    await db.insert(mailAusgang).values({ an, betreff: m.betreff, html: verschluesseln(m.html), text: verschluesseln(m.text), art, antwortAn: antwortAn ?? null });
    try {
      after(() => mailsVerschicken());
    } catch {
      void mailsVerschicken(); // außerhalb einer Anfrage
    }
    return true;
  } catch (e) {
    console.error("[mail] einreihen fehlgeschlagen:", e);
    return false;
  }
}

/** Offene Mails verschicken (nach jeder neuen Mail und regelmäßig beim Aufräumen). */
export async function mailsVerschicken(max = 20) {
  if (!(await mailBereit())) return 0;
  const { konfig, passwort } = await mitPasswort();
  const offen = await db
    .select()
    .from(mailAusgang)
    .where(and(isNull(mailAusgang.gesendetAm), lt(mailAusgang.versuche, MAX_VERSUCHE), lt(mailAusgang.gesperrtBis, sql`now()`)))
    .orderBy(mailAusgang.erstelltAm)
    .limit(max);
  let gesendet = 0;
  for (const m of offen) {
    // sperren, damit eine gleichzeitige Anfrage dieselbe Mail nicht auch schickt
    const [frei] = await db
      .update(mailAusgang)
      .set({ gesperrtBis: sql`now() + interval '5 minutes'` })
      .where(and(eq(mailAusgang.id, m.id), isNull(mailAusgang.gesendetAm), lt(mailAusgang.gesperrtBis, sql`now()`)))
      .returning({ id: mailAusgang.id });
    if (!frei) continue;
    try {
      await transport(konfig, passwort).sendMail({
        from: absenderZeile(konfig),
        to: m.an,
        replyTo: m.antwortAn || konfig.antwortAn || undefined,
        subject: m.betreff,
        html: lesbar(m.html) ?? "",
        text: lesbar(m.text) ?? "",
      });
      await db.update(mailAusgang).set({ gesendetAm: new Date(), fehler: "" }).where(eq(mailAusgang.id, m.id));
      gesendet++;
    } catch (e) {
      const fehler = (e instanceof Error ? e.message : String(e)).slice(0, 500);
      const versuch = m.versuche + 1;
      await db
        .update(mailAusgang)
        .set({ versuche: versuch, fehler, gesperrtBis: sql`now() + make_interval(mins => ${5 * 2 ** m.versuche})` })
        .where(eq(mailAusgang.id, m.id));
      const letzter = versuch >= MAX_VERSUCHE;
      await protokollieren(
        letzter ? "fehler" : "warnung",
        "mail",
        `E-Mail „${m.betreff}“ an ${m.an} nicht verschickt${letzter ? " (aufgegeben nach 5 Versuchen)" : ` (Versuch ${versuch} von ${MAX_VERSUCHE})`}: ${fehler}`,
      );
    }
  }
  return gesendet;
}

export async function letzteMails(anzahl = 30) {
  return db.select().from(mailAusgang).orderBy(desc(mailAusgang.erstelltAm)).limit(anzahl);
}

/** Fehlgeschlagene Mail nochmal versuchen (Admin) */
export async function mailErneut(id: number) {
  await db.update(mailAusgang).set({ versuche: 0, gesperrtBis: sql`now()` }).where(and(eq(mailAusgang.id, id), isNull(mailAusgang.gesendetAm)));
  await mailsVerschicken();
}

export async function mailsAufraeumen() {
  await db.delete(mailAusgang).where(sql`${mailAusgang.erstelltAm} < now() - interval '30 days'`);
}

/* ---------- Benachrichtigungen an dich (Admin) ---------- */

export const EREIGNISSE = {
  registrierung: { schluessel: "mail_bei_registrierung", name: "Neue Registrierung", hilfe: "Jemand legt sich selbst einen Account an (mit Code oder Einladung)." },
  anfrage: { schluessel: "mail_bei_anfrage", name: "Neue Schul-Anfrage", hilfe: "Jemand füllt auf der Startseite „Als Schule anfragen“ aus." },
  kontakt: { schluessel: "mail_bei_kontakt", name: "Neue Kontakt-Nachricht", hilfe: "Jemand schreibt über das Formular auf /kontakt (landet auch unter Postfach → Feedback)." },
  einladung: { schluessel: "mail_bei_einladung", name: "Einladung angenommen", hilfe: "Eine eingeladene Lehrkraft oder ein Schüler hat sich registriert." },
  wunsch: { schluessel: "mail_bei_wunsch", name: "Neuer Stoff-Wunsch", hilfe: "Jemand wünscht sich neuen Stoff." },
  mitschrift: { schluessel: "mail_bei_mitschrift", name: "Neue Mitschrift", hilfe: "Jemand lädt eine Mitschrift hoch." },
  termine: { schluessel: "mail_bei_termine", name: "Stoff fehlt vor einer Prüfung", hilfe: "14 und 7 Tage vor einer Prüfung, wenn noch kein Stoff oder keine Seiten dazu da sind." },
  alarm: { schluessel: "mail_bei_alarm", name: "Server-Alarm", hilfe: "Festplatte fast voll, viele Fehler, Backup zu alt … (Regeln unter Admin → Überwachung)" },
} as const;
export type Ereignis = keyof typeof EREIGNISSE;
const STANDARD_AN: Ereignis[] = ["registrierung", "anfrage", "kontakt", "einladung", "termine", "alarm"];
const EMPFAENGER_SCHLUESSEL = "mail_admin_empfaenger";

export type MailEinstellungen = { empfaenger: string; ereignisse: Record<Ereignis, boolean> };

export async function mailEinstellungenLesen(): Promise<MailEinstellungen> {
  const namen = Object.keys(EREIGNISSE) as Ereignis[];
  const [empf, ...werte] = await Promise.all([lesen(EMPFAENGER_SCHLUESSEL), ...namen.map((n) => lesen(EREIGNISSE[n].schluessel))]);
  return {
    empfaenger: empf?.trim() || process.env.MAIL_ADMIN?.trim() || "",
    ereignisse: Object.fromEntries(namen.map((n, i) => [n, werte[i] === null ? STANDARD_AN.includes(n) : werte[i] === "ja"])) as Record<Ereignis, boolean>,
  };
}

export async function mailEinstellungenSpeichern(e: MailEinstellungen) {
  await schreiben(EMPFAENGER_SCHLUESSEL, e.empfaenger.trim());
  for (const n of Object.keys(EREIGNISSE) as Ereignis[]) await schreiben(EREIGNISSE[n].schluessel, e.ereignisse[n] ? "ja" : "nein");
}

/** Benachrichtigung an den Admin, wenn für dieses Ereignis eingeschaltet. Fehler werden nur geloggt. */
export async function adminBenachrichtigen(ereignis: Ereignis, betreff: string, text: string, link?: { text: string; pfad: string }, antwortAn?: string) {
  try {
    const e = await mailEinstellungenLesen();
    if (!e.empfaenger || !e.ereignisse[ereignis]) return;
    const { mailBauen, roh } = await import("@/lib/mail-vorlagen");
    const teile = text.split(/\n{2,}/).map(roh);
    // Alarm: der erste Absatz steht oben als Hinweis (rot bzw. bei Entwarnung grün)
    const alarm = ereignis === "alarm" && teile.length > 0;
    await mailEinreihen(
      e.empfaenger,
      mailBauen({
        betreff: `[Prepped] ${betreff}`,
        vorschau: teile[0]?.slice(0, 120),
        ueberzeile: `Admin · ${EREIGNISSE[ereignis].name}`,
        titel: betreff,
        hinweis: alarm ? [teile[0], betreff.startsWith("Entwarnung") ? "erfolg" : "gefahr", "puls"] : undefined,
        hinweisOben: alarm,
        absaetze: alarm ? teile.slice(1) : teile,
        knopf: link ? [link.text, await seitenUrl(link.pfad)] : undefined,
        linkZeigen: false,
        grund: "Benachrichtigung an den Admin. Abschalten unter Admin → E-Mail → Benachrichtigungen an dich.",
      }),
      `admin:${ereignis}`,
      antwortAn,
    );
  } catch (err) {
    console.error("[mail] Benachrichtigung fehlgeschlagen:", err);
  }
}

/** Funktionstest: Verbindung und Anmeldung beim Mailserver prüfen, ohne eine Mail zu schicken */
export async function mailVerbindungTesten() {
  const { konfig, passwort } = await mitPasswort();
  if (!konfig.host || !konfig.absender) throw new NutzerFehler("Kein Mailserver eingetragen.");
  await transport(konfig, passwort).verify();
}
