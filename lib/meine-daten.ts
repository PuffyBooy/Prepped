import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  abgabe,
  abgabeDatei,
  abgabeFrage,
  abgabeKommentar,
  aufgabenblatt,
  kiEinwilligung,
  klasse,
  klassenMitglied,
  lehrerFrage,
  meldung,
  mitschrift,
  protokoll,
  seitenaufruf,
  seitenAnsicht,
  verbTabelle,
  vokabelListe,
  vokabelStand,
  session,
  tutorChat,
  tutorFrage,
  tutorFreischaltung,
  tutorNachricht,
  user,
  wunsch,
  feedback,
  uebungsset,
  uebungsVersuch,
  fehlerheft,
  wunschStimme,
} from "@/lib/db/schema";
import { UPLOAD_ORDNER } from "@/lib/mitschriften";
import { feedbackBildPfad } from "@/lib/feedback";

/** Alles, was am Server über eine Person gespeichert ist (Art. 15 und 20 DSGVO). Passwort-Hashes sind nicht dabei. */
export async function meineDatenSammeln(userId: string) {
  const [konto] = await db
    .select({
      benutzername: user.username,
      email: user.email,
      emailBestaetigt: user.emailVerified,
      anzeigename: user.displayUsername,
      rolle: user.role,
      registriertAm: user.createdAt,
      letzterLogin: user.lastLoginAt,
      gesperrt: user.banned,
    })
    .from(user)
    .where(eq(user.id, userId));

  const chats = await db.select().from(tutorChat).where(eq(tutorChat.userId, userId));
  const nachrichten = chats.length
    ? await db.select().from(tutorNachricht).where(inArray(tutorNachricht.chatId, chats.map((c) => c.id)))
    : [];

  return {
    erstellt: new Date().toISOString(),
    hinweis: "Lernfortschritt, Lernkarten und Merkzettel liegen nur in deinem Browser und sind hier nicht enthalten.",
    konto,
    sitzungen: (await db.select().from(session).where(eq(session.userId, userId))).map((s) => ({
      erstellt: s.createdAt,
      laeuftAb: s.expiresAt,
      ipAdresse: s.ipAddress,
      browser: s.userAgent,
    })),
    kiEinwilligung: (await db.select().from(kiEinwilligung).where(eq(kiEinwilligung.userId, userId)))[0] ?? null,
    tutorFreischaltung: (await db.select().from(tutorFreischaltung).where(eq(tutorFreischaltung.userId, userId)))[0] ?? null,
    tutorChats: chats.map((c) => ({
      titel: c.titel,
      bereich: c.bereich,
      erstellt: c.erstelltAm,
      nachrichten: nachrichten
        .filter((n) => n.chatId === c.id)
        .map((n) => ({ rolle: n.rolle, text: n.text, mitFoto: n.mitFoto, zeit: n.erstelltAm })),
    })),
    tutorFragen: (await db.select().from(tutorFrage).where(eq(tutorFrage.userId, userId))).map((f) => ({
      tag: f.tag,
      bereich: f.themaId,
      inputTokens: f.inputTokens,
      outputTokens: f.outputTokens,
    })),
    seitenaufrufe: (await db.select().from(seitenaufruf).where(eq(seitenaufruf.userId, userId))).map((a) => ({
      bereich: a.themaId,
      zeit: a.erstelltAm,
    })),
    // Etappe 10: gewählte Ansicht pro Lernseite
    seitenAnsichten: (await db.select().from(seitenAnsicht).where(eq(seitenAnsicht.userId, userId))).map((a) => ({ seite: a.seiteId, ansicht: a.ansicht, geaendert: a.geaendertAm })),
    // Etappe 11: eigene Vokabellisten, Verb-Tabellen und der Lernstand (Leitner-Fach je Wort und Richtung)
    vokabellisten: (await db.select().from(vokabelListe).where(eq(vokabelListe.userId, userId))).map((l) => ({ thema: l.themaId, titel: l.titel, geteilt: l.geteilt, vokabeln: l.eintraege, erstellt: l.erstelltAm })),
    vokabelLernstand: (await db.select().from(vokabelStand).where(eq(vokabelStand.userId, userId))).map((s) => ({ liste: s.listeId, wort: s.eintragId, richtung: s.richtung, fach: s.fach, faellig: s.faelligAm, richtig: s.richtig, falsch: s.falsch })),
    verbTabellen: (await db.select().from(verbTabelle).where(eq(verbTabelle.userId, userId))).map((v) => ({ thema: v.themaId, verb: v.verb, bedeutung: v.bedeutung, zeiten: v.zeiten, erstellt: v.erstelltAm })),
    protokoll: (await db.select().from(protokoll).where(eq(protokoll.werId, userId))).map((p) => ({ zeit: p.zeit, bereich: p.bereich, text: p.text, ip: p.ip })),
    uebungssets: (await db.select().from(uebungsset).where(eq(uebungsset.userId, userId))).map((u) => ({
      titel: u.titel,
      fach: u.fach,
      themen: u.themen,
      erstellt: u.erstelltAm,
      bloecke: u.bloecke,
    })),
    uebungsVersuche: (await db.select().from(uebungsVersuch).where(eq(uebungsVersuch.userId, userId))).map((v) => ({ set: v.setId, richtig: v.richtig, gesamt: v.gesamt, note: v.note, wann: v.erstelltAm })),
    fehlerheft: (await db.select().from(fehlerheft).where(eq(fehlerheft.userId, userId))).map((f) => ({ titel: f.titel, frage: f.frage, deine: f.deine, loesung: f.loesung, wieOft: f.wieOft, erledigt: f.erledigt, wann: f.aktualisiertAm })),
    wuensche: await db.select().from(wunsch).where(eq(wunsch.userId, userId)),
    feedback: (await db.select().from(feedback).where(eq(feedback.userId, userId))).map((f) => ({ text: f.text, seite: f.seite, geraet: f.geraet, mitBild: Boolean(f.bild), status: f.status, antwort: f.antwort, wann: f.erstelltAm })),
    // Etappe 4: „Fehler melden“
    meldungen: (await db.select().from(meldung).where(eq(meldung.userId, userId))).map((m) => ({ grund: m.grund, text: m.text, seite: m.pfad, status: m.status, antwort: m.antwort, wann: m.erstelltAm })),
    wunschStimmen: await db.select().from(wunschStimme).where(eq(wunschStimme.userId, userId)),
    fragenAnLehrkraft: await db.select().from(lehrerFrage).where(eq(lehrerFrage.userId, userId)),
    klassen: await db
      .select({ klasse: klasse.name, schuljahr: klasse.schuljahr, rolle: klassenMitglied.rolle, seit: klassenMitglied.erstelltAm })
      .from(klassenMitglied)
      .innerJoin(klasse, eq(klasse.id, klassenMitglied.klasseId))
      .where(eq(klassenMitglied.userId, userId)),
    abgaben: await db
      .select({ blatt: aufgabenblatt.titel, beispiel: abgabe.beispiel, verspaetet: abgabe.verspaetet, erledigtAm: abgabe.erledigtAm })
      .from(abgabe)
      .innerJoin(aufgabenblatt, eq(aufgabenblatt.id, abgabe.blattId))
      .where(eq(abgabe.userId, userId)),
    abgabeFragen: await db
      .select({ blatt: aufgabenblatt.titel, beispiel: abgabeFrage.beispiel, text: abgabeFrage.text, beantwortet: abgabeFrage.beantwortet })
      .from(abgabeFrage)
      .innerJoin(aufgabenblatt, eq(aufgabenblatt.id, abgabeFrage.blattId))
      .where(eq(abgabeFrage.userId, userId)),
    abgabeDateien: await db
      .select({ blatt: aufgabenblatt.titel, dateiname: abgabeDatei.dateiname, groesse: abgabeDatei.groesse, hochgeladen: abgabeDatei.erstelltAm })
      .from(abgabeDatei)
      .innerJoin(aufgabenblatt, eq(aufgabenblatt.id, abgabeDatei.blattId))
      .where(eq(abgabeDatei.userId, userId)),
    abgabeKommentare: await db
      .select({ blatt: aufgabenblatt.titel, text: abgabeKommentar.text, aktualisiertAm: abgabeKommentar.aktualisiertAm })
      .from(abgabeKommentar)
      .innerJoin(aufgabenblatt, eq(aufgabenblatt.id, abgabeKommentar.blattId))
      .where(eq(abgabeKommentar.userId, userId)),
    mitschriften: (await db.select().from(mitschrift).where(eq(mitschrift.userId, userId))).map((m) => ({
      dateiname: m.dateiname,
      fach: m.fach,
      thema: m.thema,
      notiz: m.notiz,
      groesse: m.groesse,
      hochgeladen: m.erstelltAm,
    })),
  };
}

/**
 * Konto vollständig löschen (Art. 17 DSGVO): eigene Wünsche, Fragen und Mitschriften (samt Dateien) weg,
 * dann der Account selbst – Sitzungen, Chats, Stimmen, Klassen-Mitgliedschaften und Abgaben gehen per „cascade“ mit.
 * Seitenaufrufe und gezählte Tutor-Fragen bleiben nur ohne Personenbezug für die Statistik.
 */
export async function kontoLoeschen(userId: string) {
  const dateien = await db.select({ datei: mitschrift.datei }).from(mitschrift).where(eq(mitschrift.userId, userId));
  const feedbackBilder = await db.select({ bild: feedback.bild }).from(feedback).where(eq(feedback.userId, userId));
  await db.transaction(async (tx) => {
    await tx.delete(mitschrift).where(eq(mitschrift.userId, userId));
    await tx.delete(lehrerFrage).where(eq(lehrerFrage.userId, userId));
    await tx.delete(wunsch).where(eq(wunsch.userId, userId));
    await tx.delete(feedback).where(eq(feedback.userId, userId));
    await tx.update(seitenaufruf).set({ userId: null }).where(eq(seitenaufruf.userId, userId));
    await tx.update(tutorFrage).set({ userId: null }).where(eq(tutorFrage.userId, userId));
    await tx.delete(user).where(eq(user.id, userId));
  });
  for (const d of dateien) await fs.rm(path.join(UPLOAD_ORDNER, path.basename(d.datei)), { force: true });
  for (const f of feedbackBilder) {
    const b = f.bild ? feedbackBildPfad(f.bild) : null;
    if (b) await fs.rm(b.pfad, { force: true });
  }
}
