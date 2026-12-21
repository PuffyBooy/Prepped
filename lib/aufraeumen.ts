import "server-only";
import { prozessRolle } from "@/lib/job-einstellungen";
import { promises as fs } from "node:fs";
import { lt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  aufgabeAntwort,
  benutzernameVerlauf,
  besuch,
  demoWelt,
  einladung,
  erklaerVersuch,
  unklarMarkierung,
  hqAktionAnfrage,
  feedback,
  gruppenAnfrage,
  kalenderToken,
  kiAuftrag,
  kiNutzung,
  lernTag,
  loginFehlversuch,
  mailAusgang,
  meldung,
  schreibversuch,
  schulAnfrage,
  seitenaufruf,
  session,
  stoffBau,
  tutorChat,
  tutorFrage,
  umfrageAntwort,
  umfrageGezeigt,
  user,
  verification,
  weitergabe,
} from "@/lib/db/schema";
import { feedbackBildPfad } from "@/lib/feedback";
import { TEXT_MONATE as ERKLAER_TEXT_MONATE } from "@/lib/erklaer-zurueck-teile";
import { NICHT_NERVEN } from "@/lib/umfragen";
import { istVerschluesselt, verschluesseln } from "@/lib/geheim";
import { ANFRAGE_AUFBEWAHRUNG_MONATE } from "@/lib/anfragen";
import { chatAufbewahrungLesen } from "@/lib/einstellungen";
import { verwaisteAbgabeDateienLoeschen } from "@/lib/abgaben";
import { erinnerungenAufraeumen, erinnerungenVerschicken } from "@/lib/erinnerungen";
import { mailsAufraeumen, mailsVerschicken } from "@/lib/mail";
import { jobEinreihen, jobsAufraeumen } from "@/lib/jobs";
import { bedeutungStandLesen } from "@/lib/bedeutung";
import { teilUploadsAufraeumen } from "@/lib/teil-upload";
import { messwerteVerdichten } from "@/lib/messung";
import { fingerabdrueckeNachrechnen, verwaisteMaterialDateienLoeschen } from "@/lib/material";
import { backupDownloadAufraeumen } from "@/lib/system";
import { demoAufraeumen } from "@/lib/demo";
import { protokollAufraeumen } from "@/lib/protokoll";
import { alsSystem } from "@/lib/db/rls";
import { monatsberichtWennFaellig } from "@/lib/monatsbericht";
import { startphaseMailsWennFaellig } from "@/lib/plaene-mail";
import { inaktiveKontenWennFaellig } from "@/lib/inaktive-konten";
import { zahlungsdatenAufraeumen } from "@/lib/zahlung-stripe";

/**
 * Datensparsamkeit: löscht bzw. anonymisiert alte Daten.
 * - Tutor-Gespräche nach der eingestellten Frist (Admin → System → KI)
 * - Seitenaufrufe und Tutor-Fragen verlieren nach STATISTIK_TAGE den Personenbezug (userId → leer)
 * - abgelaufene Login-Sitzungen (mit IP-Adresse und Browser-Kennung) werden gelöscht
 * - Schul-Anfragen von der Startseite nach 12 Monaten
 * - Einladungen (mit der E-Mail-Adresse der eingeladenen Person) 30 Tage nach Ablauf
 * - verschickte Mails nach 30 Tagen, Protokoll nach 1 Jahr
 * - KI-Aufträge (Seitenbau) nach 30 Tagen, KI-Kosten pro Person nach 13 Monaten, Texte aus Schreibaufgaben nach 12 Monaten
 * - Feedback und Kontaktformular (samt Bild) 12 Monate nach dem Eingang, Fehler-Meldungen 12 Monate nach der Bearbeitung
 *   (nie bearbeitet: nach dem Eingang)
 * - frühere Benutzernamen, sobald die Reservierung (90 Tage) vorbei ist; abgelaufene Einmalcodes (Better Auth);
 *   abgelaufene Eltern-Links (Hash und Ablauf – die Eltern-Adresse bleibt als Nachweis)
 * - beantwortete Gruppen-Einladungen und eingelöste/abgelaufene Weitergabe-Links 30 Tage danach
 * - „Stoff hochladen“: Gespräch, Vorschlag und Vorprüfung 30 Tage nach dem Ende des Stapels leeren (der Stapel selbst bleibt)
 * - Lerntage (Dranbleiben) nach 14 Monaten
 * - „Gemeinsam lernen“: Lernräume samt Antworten 24 Stunden nach Ablauf (Raum gilt 24 h), Duell-Ergebnisse nach 30 Tagen
 * - „Unklar?“-Markierungen (unklar_markierung) nach 12 Monaten
 * - „Erklär's mir zurück“: eigener Text und Rückmeldung der KI nach 6 Monaten leeren (Abdeckung und Datum bleiben)
 * - Bezahlen für Plus (lib/zahlung-stripe.ts → zahlungsdatenAufraeumen): nie bezahlte Kassen nach 2 Tagen, Bitten an die
 *   Eltern 30 Tage nach Ablauf bzw. Zahlung, Stripe-Meldungen nach 90 Tagen, beendete Abos 3 Jahre nach dem Ende
 * - Antworten auf die kurzen Fragen (Aktives Feedback) nach 12 Monaten samt freiwilligem Text
 *   (wie das Feedback, in das er auch geht); „wann zuletzt gefragt“ (umfrage_gezeigt) 13 Monate nach dem letzten Fragen
 *   (außer „zweimal weggeklickt = dort aus“, das bleibt, bis das Konto gelöscht wird)
 * - inaktive Konten: nach 24 Monaten ohne Anmeldung Vorwarnung per Mail, frühestens 30 Tage nach dem Versand gelöscht
 *   (lib/inaktive-konten.ts – Schalter „inaktive_konten“, Notbremse INAKTIV_LOESCHEN=aus|warnen)
 * Läuft höchstens einmal pro Stunde, ausgelöst von normalen Seitenaufrufen.
 */
export const STATISTIK_TAGE = 30;
/** Feedback/Kontaktformular und Fehler-Meldungen */
export const FEEDBACK_AUFBEWAHRUNG_MONATE = 12;
/** Aktives Feedback: Antworten auf die kurzen Fragen (lib/umfragen.ts) und „wann zuletzt gefragt“ */
/** 12 Monate: so steht es im HQ-Vertrag (aufbewahrungMonate), docs/hq-schnittstelle.md */
export const UMFRAGE_AUFBEWAHRUNG_MONATE = 12;
export const UMFRAGE_GEZEIGT_MONATE = 13;
/** Lerntage: die Serie schaut bis zu 400 Tage zurück (lib/dranbleiben.ts) – 14 Monate reichen sicher */
export const LERNTAG_AUFBEWAHRUNG_MONATE = 14;
/** Antworten je Aufgabe (aufgabe_antwort) bleiben so viele Tage nach dem letzten Versuch */
export const AUFGABE_ANTWORT_TAGE = 120;
/** „Unklar?“-Markierungen (lib/unklar.ts) bleiben so viele Monate */
export const UNKLAR_AUFBEWAHRUNG_MONATE = 12;
const ABSTAND_MS = 60 * 60 * 1000;
let zuletzt = 0;

/** Systemarbeit: läuft ohne RLS-Einschränkung (siehe lib/db/rls.ts), egal wer sie anstößt. */
export function datenAufraeumen() {
  return alsSystem(() => datenAufraeumenIntern());
}

/**
 * Ältere Zeilen, die noch im Klartext gespeichert sind (vor der Verschlüsselung), umstellen.
 * Läuft mit jedem Aufräumen; ist nichts mehr übrig, kostet es nur vier kurze Abfragen.
 */
export async function altlastenVerschluesseln() {
  const v1 = (spalte: unknown) => sql`${spalte} not like 'v1:%'`;
  let n = 0;
  for (const z of await db.select({ id: kalenderToken.userId, t: kalenderToken.token }).from(kalenderToken).where(v1(kalenderToken.token))) {
    if (!istVerschluesselt(z.t)) n += (await db.update(kalenderToken).set({ token: verschluesseln(z.t) }).where(sql`${kalenderToken.userId} = ${z.id} and ${v1(kalenderToken.token)}`).returning({ id: kalenderToken.userId })).length;
  }
  for (const z of await db.select({ id: einladung.id, t: einladung.token }).from(einladung).where(v1(einladung.token))) {
    n += (await db.update(einladung).set({ token: verschluesseln(z.t) }).where(sql`${einladung.id} = ${z.id} and ${v1(einladung.token)}`).returning({ id: einladung.id })).length;
  }
  for (const z of await db.select({ id: demoWelt.id, p: demoWelt.passwort }).from(demoWelt).where(v1(demoWelt.passwort))) {
    n += (await db.update(demoWelt).set({ passwort: verschluesseln(z.p) }).where(sql`${demoWelt.id} = ${z.id} and ${v1(demoWelt.passwort)}`).returning({ id: demoWelt.id })).length;
  }
  for (const z of await db.select({ id: mailAusgang.id, h: mailAusgang.html, t: mailAusgang.text }).from(mailAusgang).where(sql`${v1(mailAusgang.html)} or ${v1(mailAusgang.text)}`)) {
    const neu = { html: istVerschluesselt(z.h) ? z.h : verschluesseln(z.h), text: istVerschluesselt(z.t) ? z.t : verschluesseln(z.t) };
    n += (await db.update(mailAusgang).set(neu).where(sql`${mailAusgang.id} = ${z.id}`).returning({ id: mailAusgang.id })).length;
  }
  return n;
}

async function datenAufraeumenIntern() {
  await altlastenVerschluesseln();
  const chatTage = await chatAufbewahrungLesen();
  await db.delete(tutorChat).where(lt(tutorChat.aktualisiertAm, sql`now() - make_interval(days => ${chatTage})`));
  await db
    .update(seitenaufruf)
    .set({ userId: null })
    .where(sql`${seitenaufruf.userId} is not null and ${seitenaufruf.erstelltAm} < now() - make_interval(days => ${STATISTIK_TAGE})`);
  await db
    .update(tutorFrage)
    .set({ userId: null })
    .where(sql`${tutorFrage.userId} is not null and ${tutorFrage.erstelltAm} < now() - make_interval(days => ${STATISTIK_TAGE})`);
  await db.delete(session).where(lt(session.expiresAt, new Date()));
  await jobsAufraeumen();
  await messwerteVerdichten();
  // angefangene Uploads in Teilen, älter als 24 Stunden
  await teilUploadsAufraeumen();
  // Suche nach Bedeutung: geänderte Lernseiten nachrechnen (ohne Änderungen sofort fertig, das Modell wird dann nicht geladen)
  if ((await bedeutungStandLesen()).an) await jobEinreihen("bedeutung", {}, { schluessel: "bedeutung" }).catch(() => {});
  // falsche Passwörter: nur für die Sperre nötig (Minuten), danach weg
  await db.delete(loginFehlversuch).where(lt(loginFehlversuch.erstelltAm, sql`now() - interval '24 hours'`));
  await db.delete(schulAnfrage).where(lt(schulAnfrage.erstelltAm, sql`now() - make_interval(months => ${ANFRAGE_AUFBEWAHRUNG_MONATE})`));
  await db.delete(einladung).where(lt(einladung.gueltigBis, sql`now() - interval '30 days'`));
  await mailsAufraeumen();
  await verwaisteAbgabeDateienLoeschen();
  await verwaisteMaterialDateienLoeschen();
  // Mediathek: Fingerabdrücke älterer Dateien nachrechnen (damit doppelte Dateien gefunden werden)
  await fingerabdrueckeNachrechnen().catch((e) => console.warn("[mediathek] Fingerabdrücke:", e));
  await db.delete(kiAuftrag).where(lt(kiAuftrag.erstelltAm, sql`now() - interval '30 days'`));
  await db.delete(kiNutzung).where(lt(kiNutzung.erstelltAm, sql`now() - interval '13 months'`));
  await db.delete(besuch).where(lt(besuch.erstelltAm, sql`now() - interval '14 months'`));
  await db.delete(schreibversuch).where(lt(schreibversuch.erstelltAm, sql`now() - interval '12 months'`));
  // „Erklär's mir zurück“ (lib/erklaer-zurueck.ts): eigener Text und Rückmeldung (kann ihn zitieren) nach 6 Monaten weg,
  // Abdeckung und Datum bleiben (Verlauf, Wissenslandkarte)
  await db
    .update(erklaerVersuch)
    .set({ text: "", ergebnis: {} })
    .where(sql`${erklaerVersuch.erstelltAm} < now() - make_interval(months => ${ERKLAER_TEXT_MONATE}) and (${erklaerVersuch.text} <> '' or ${erklaerVersuch.ergebnis} <> '{}'::jsonb)`);
  await loeschfristenAnwenden();
  await protokollAufraeumen();
  await erinnerungenAufraeumen();
  await backupDownloadAufraeumen();
  await demoAufraeumen();
}

/** Löschfristen für Feedback, Umfrage-Antworten, Meldungen, Benutzernamen-Verlauf, Einladungen, Weitergaben, Einmalcodes, KI-Stapel und Lerntage */
async function loeschfristenAnwenden() {
  // Feedback und Kontaktformular: erst die Zeilen, dann die Bilder (wie feedbackLoeschen in lib/feedback.ts)
  const altesFeedback = await db
    .delete(feedback)
    .where(lt(feedback.erstelltAm, sql`now() - make_interval(months => ${FEEDBACK_AUFBEWAHRUNG_MONATE})`))
    .returning({ bild: feedback.bild });
  for (const f of altesFeedback) {
    const b = f.bild ? feedbackBildPfad(f.bild) : null;
    if (b) await fs.rm(b.pfad, { force: true });
  }
  // Aktives Feedback: Antworten nach 24 Monaten, der freiwillige Text schon nach 12 (wie das Feedback); Fragen-Stand nach 13
  await db.delete(umfrageAntwort).where(lt(umfrageAntwort.erstelltAm, sql`now() - make_interval(months => ${UMFRAGE_AUFBEWAHRUNG_MONATE})`));
  await db
    .update(umfrageAntwort)
    .set({ text: "" })
    .where(sql`${umfrageAntwort.text} <> '' and ${umfrageAntwort.erstelltAm} < now() - make_interval(months => ${FEEDBACK_AUFBEWAHRUNG_MONATE})`);
  // „zweimal weggeklickt = dort für immer aus“ bleibt stehen (sonst käme die Frage nach 13 Monaten wieder)
  await db
    .delete(umfrageGezeigt)
    .where(sql`${umfrageGezeigt.zuletztAm} < now() - make_interval(months => ${UMFRAGE_GEZEIGT_MONATE}) and ${umfrageGezeigt.wegAnzahl} < ${NICHT_NERVEN.wegHoechstens}`);
  // Meldungen (auch zu Personen, Gruppen und Gruppeninhalten): 12 Monate nach der Entscheidung weg; offene bleiben, bis
  // der Admin entschieden hat (sonst verschwände eine nie bearbeitete Meldung über ein Kind still)
  await db
    .delete(meldung)
    .where(sql`${meldung.status} <> 'neu' and coalesce(${meldung.bearbeitetAm}, ${meldung.erstelltAm}) < now() - make_interval(months => ${FEEDBACK_AUFBEWAHRUNG_MONATE})`);
  // alter Name nicht mehr reserviert → /@alt leitet ohnehin nicht mehr weiter (lib/benutzername.ts prüft reserviert_bis)
  await db.delete(benutzernameVerlauf).where(lt(benutzernameVerlauf.reserviertBis, new Date()));
  // Gruppen-Einladungen: offene haben keinen Ablauf und bleiben; beantwortete/zurückgezogene 30 Tage danach weg
  await db.delete(gruppenAnfrage).where(sql`${gruppenAnfrage.status} <> 'offen' and coalesce(${gruppenAnfrage.beantwortetAm}, ${gruppenAnfrage.erstelltAm}) < now() - interval '30 days'`);
  // Weitergabe-Links: eingelöst oder abgelaufen, jeweils 30 Tage danach
  await db.delete(weitergabe).where(sql`coalesce(${weitergabe.eingeloestAm}, ${weitergabe.gueltigBis}) < now() - interval '30 days'`);
  // Better Auth: Einmalcodes (Mail bestätigen, Passwort zurücksetzen …) nach Ablauf
  await db.delete(verification).where(lt(verification.expiresAt, new Date()));
  // Eltern-Link abgelaufen: Hash und Ablauf weg (Adresse, Anfrage- und Zustimmungsdatum bleiben als Nachweis)
  await db
    .update(user)
    .set({ elternTokenHash: null, elternTokenBis: null })
    .where(sql`${user.elternTokenBis} is not null and ${user.elternTokenBis} < now()`);
  // „Stoff hochladen“: Gespräch, Vorschlag und Vorprüfung sind KI-Arbeitsdaten. Der Stapel selbst bleibt (Plan mit den
  // gebauten Seiten, Kosten fürs Monatslimit, Bezug aus meldung.stoff_bau_id). Die Vorprüfung bleibt, solange eine
  // Meldung auf den Stapel zeigt (Admin → Meldungen zeigt ihren Grund) – die Meldung selbst geht nach 12 Monaten.
  await db
    .update(stoffBau)
    .set({ chat: [], vorschlag: null })
    .where(
      sql`${stoffBau.status} in ('fertig', 'erledigt', 'uebernommen', 'verworfen', 'fehler') and coalesce(${stoffBau.fertigAm}, ${stoffBau.erstelltAm}) < now() - interval '30 days' and (${stoffBau.chat} <> '[]'::jsonb or ${stoffBau.vorschlag} is not null)`,
    );
  await db
    .update(stoffBau)
    .set({ vorpruefung: null })
    .where(
      sql`${stoffBau.status} in ('fertig', 'erledigt', 'uebernommen', 'verworfen', 'fehler') and coalesce(${stoffBau.fertigAm}, ${stoffBau.erstelltAm}) < now() - interval '30 days' and ${stoffBau.vorpruefung} is not null and not exists (select 1 from ${meldung} m where m.stoff_bau_id = ${stoffBau.id})`,
    );
  await db.delete(lernTag).where(sql`${lernTag.tag} < current_date - make_interval(months => ${LERNTAG_AUFBEWAHRUNG_MONATE})`);
  await zahlungsdatenAufraeumen();
  // Antworten je Aufgabe (lib/aufgaben-antworten.ts: Stolperstellen, „arbeiten gerade“) nach 120 Tagen
  await db.delete(aufgabeAntwort).where(sql`${aufgabeAntwort.zuletztAm} < now() - make_interval(days => ${AUFGABE_ANTWORT_TAGE})`);
  // „Unklar?“ markieren: Markierungen nach 12 Monaten
  await db.delete(unklarMarkierung).where(lt(unklarMarkierung.erstelltAm, sql`now() - make_interval(months => ${UNKLAR_AUFBEWAHRUNG_MONATE})`));
  // HQ-Schnittstelle: Schutz gegen Doppelausführung gilt nur kurz (docs/hq-schnittstelle.md). Notfall-Einsichten bleiben als Nachweis.
  await db.delete(hqAktionAnfrage).where(lt(hqAktionAnfrage.erstelltAm, sql`now() - interval '30 days'`));
  // Gemeinsam lernen: Lernräume samt Antworten 24 h nach Ablauf, eigene Duell-Ergebnisse nach 30 Tagen
  await (await import("@/lib/lernraum")).lernraeumeAufraeumen();
}

let mailZuletzt = 0;
let erinnerungZuletzt = 0;

/**
 * Regelmäßige Arbeiten: wartende Mails (alle 5 Min.), Erinnerungen (alle 15 Min.), Aufräumen (stündlich).
 * Wird von einem Takt im Server angestoßen (instrumentation.ts → /api/zeitplan) und zusätzlich von Seitenaufrufen.
 * Fehler stören die Seite nicht. Auf der Seite mit eigenem Worker (PREPPED_ROLLE=web) macht das der Worker.
 */
export function aufraeumenWennFaellig() {
  if (prozessRolle() === "web") return;
  const jetzt = Date.now();
  if (jetzt - erinnerungZuletzt > 15 * 60 * 1000) {
    erinnerungZuletzt = jetzt;
    erinnerungenVerschicken().catch((e) => console.warn("[erinnerungen] fehlgeschlagen:", e));
  }
  // wartende Mails (Wiederholungen) alle 5 Minuten anstoßen
  if (jetzt - mailZuletzt > 5 * 60 * 1000) {
    mailZuletzt = jetzt;
    mailsVerschicken().catch((e) => console.warn("[mail] Wiederholung fehlgeschlagen:", e));
  }
  if (jetzt - zuletzt < ABSTAND_MS) return;
  zuletzt = jetzt;
  datenAufraeumen().catch((e) => console.warn("[aufraeumen] fehlgeschlagen:", e));
  alsSystem(() => monatsberichtWennFaellig()).catch((e) => console.warn("[monatsbericht] fehlgeschlagen:", e));
  // Etappe 3: Vorankündigung „Startphase endet“ (einmal pro Person, lib/plaene-mail.ts)
  startphaseMailsWennFaellig().catch((e) => console.warn("[startphase-mail] fehlgeschlagen:", e));
  // Löschfrist für inaktive Konten (Vorwarnung, dann Löschen; wirft nie)
  void inaktiveKontenWennFaellig();
}
