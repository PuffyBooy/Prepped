import "server-only";
import { abosVonPersonBeenden } from "@/lib/zahlung-stripe";
import { promises as fs } from "node:fs";
import path from "node:path";
import { and, eq, inArray, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/lib/db";
import { nutzungDatenLoeschen } from "@/lib/nutzung-loeschen";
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
  account,
  passkey,
  twoFactor,
  kalenderToken,
  schule,
  schulMitglied,
  probeschularbeit,
  notenrechner,
  lernTag,
  dranbleiben,
  schreibversuch,
  erklaerVersuch,
  unklarMarkierung,
  aufgabeAntwort,
  challenge,
  challengeErgebnis,
  gruppenAnfrage,
  einladungWertung,
  einladeBelohnung,
  plusGuthaben,
  einloesung,
  einloeseCode,
  plan,
  planZuweisung,
  benutzernameVerlauf,
  mailAbmeldung,
  erinnerungVersand,
  kiNutzung,
  kiAuftrag,
  weitergabe,
  stoffBau,
  stoffVorschlag,
  kurs,
  kursLehrkraft,
  kursMitteilung,
  material,
  einladung,
  umfrageAntwort,
  umfrageGezeigt,
  blockierung,
  themaVoraussetzung,
  zahlungAbo,
  zahlungElternAnfrage,
} from "@/lib/db/schema";
import { meineBlockierten } from "@/lib/blockieren";
import { UPLOAD_ORDNER } from "@/lib/mitschriften";
import { feedbackBildPfad } from "@/lib/feedback";
import { eigeneSchuelerThemenLoeschen } from "@/lib/schueler-stoff-admin";

/** Alles, was am Server über eine Person gespeichert ist (Art. 15 und 20 DSGVO). Passwort-Hashes sind nicht dabei. */
export async function meineDatenSammeln(userId: string) {
  // andere Personen nur mit dem, was ohnehin sichtbar ist (Kurz-ID, Benutzername) – nie ihre interne id
  const einlader = alias(user, "einlader");
  const [konto] = await db
    .select({
      benutzername: user.username,
      anzeigename: user.displayUsername,
      vorname: user.vorname,
      nachname: user.nachname,
      email: user.email,
      emailBestaetigt: user.emailVerified,
      nummer: user.nummer,
      kurzId: user.kurzId,
      rolle: user.role,
      registriertAm: user.createdAt,
      letzterLogin: user.lastLoginAt,
      gesperrt: user.banned,
      benutzernameGeaendertAm: user.benutzernameGeaendertAm,
      avatar: user.avatar,
      bildFarbe: user.bildFarbe,
      profilRahmen: user.profilRahmen,
      lernenZeigen: user.lernenZeigen,
      klassenPulsAus: user.klassenPulsAus,
      baukastenModus: user.baukastenModus,
      schulform: user.schulform,
      tester: user.tester,
      zweiFaktorAktiv: user.twoFactorEnabled,
      hauptSchule: schule.name,
      einladeCode: user.einladeCode,
      eingeladenVon: sql<string | null>`case when ${einlader.id} is null then null else coalesce(${einlader.displayUsername}, ${einlader.username}, '') || ' (P-' || ${einlader.kurzId} || ')' end`,
      mind14: user.mind14,
      elternEmail: user.elternEmail,
      elternAngefragtAm: user.elternAngefragtAm,
      elternOkAm: user.elternOkAm,
      // Widerruf durch die Eltern über den Link in ihrer Mail (lib/eltern.ts) – nur das Datum, kein Token/Hash
      elternWiderrufenAm: user.elternWiderrufenAm,
    })
    .from(user)
    .leftJoin(schule, eq(schule.id, user.hauptSchuleId))
    .leftJoin(einlader, eq(einlader.id, user.eingeladenVon))
    .where(eq(user.id, userId));
  const empfaenger = alias(user, "empfaenger");
  const absender = alias(user, "absender");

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
    // Fehler-Training (lib/fehler-training.ts): Wiederholungsstufe, wann wieder fällig, richtig in Folge, zuletzt geübt
    fehlerheft: (await db.select().from(fehlerheft).where(eq(fehlerheft.userId, userId))).map((f) => ({
      titel: f.titel,
      frage: f.frage,
      deine: f.deine,
      loesung: f.loesung,
      fehlerart: f.fehlerart,
      tipps: f.tipps,
      wieOft: f.wieOft,
      erledigt: f.erledigt,
      stufe: f.stufe,
      faellig: f.faelligAm,
      richtigInFolge: f.richtigSerie,
      zuletztGeuebt: f.geuebtAm,
      erstellt: f.erstelltAm,
      wann: f.aktualisiertAm,
    })),
    wuensche: await db.select().from(wunsch).where(eq(wunsch.userId, userId)),
    feedback: (await db.select().from(feedback).where(eq(feedback.userId, userId))).map((f) => ({
      text: f.text,
      seite: f.seite,
      geraet: f.geraet,
      mitBild: Boolean(f.bild),
      kontaktName: f.kontaktName,
      kontaktEmail: f.kontaktEmail,
      status: f.status,
      antwort: f.antwort,
      beantwortetAm: f.beantwortetAm,
      wann: f.erstelltAm,
    })),
    // Aktives Feedback (lib/umfragen.ts): eigene Antworten auf die kurzen Fragen und wann zuletzt gefragt wurde
    umfrageAntworten: (await db.select().from(umfrageAntwort).where(eq(umfrageAntwort.userId, userId))).map((a) => ({
      stelle: a.stelle,
      wert: a.wert,
      gruende: a.gruende ? a.gruende.split(",") : [],
      text: a.text,
      bezug: a.bezug,
      fach: a.fach,
      seite: a.seite,
      rolle: a.rolle,
      wann: a.erstelltAm,
    })),
    umfrageGefragt: (await db.select().from(umfrageGezeigt).where(eq(umfrageGezeigt.userId, userId))).map((g) => ({
      stelle: g.stelle,
      zuletzt: g.zuletztAm,
      wieOft: g.anzahl,
      weggeklickt: g.wegAnzahl,
      weggeklicktAm: g.wegAm,
      beantwortetAm: g.beantwortetAm,
    })),
    // Etappe 4: „Fehler melden“
    // Kinderschutz: auch Meldungen zu Personen, Gruppen und Gruppeninhalten (art, was gemeldet wurde)
    meldungen: (await db.select().from(meldung).where(eq(meldung.userId, userId))).map((m) => ({
      art: m.art,
      grund: m.grund,
      text: m.text,
      gemeldet: m.objektText || undefined,
      seite: m.pfad,
      status: m.status,
      antwort: m.antwort,
      wann: m.erstelltAm,
      bearbeitetAm: m.bearbeitetAm,
    })),
    // Entscheidungen nach Meldungen über mich, die etwas entfernt haben (ohne die meldende Person – Rechte Dritter, Art. 15 Abs. 4)
    meldungenUeberMich: (
      await db
        .select({ art: meldung.art, gemeldet: meldung.objektText, antwort: meldung.antwort, entschieden: meldung.bearbeitetAm })
        .from(meldung)
        .where(and(eq(meldung.zielUserId, userId), eq(meldung.status, "ausgeblendet"), sql`${meldung.art} <> 'seite'`))
    ),
    // Kinderschutz (lib/blockieren.ts): wen ich blockiert habe
    blockiert: (await meineBlockierten(userId)).map((b) => ({ benutzername: b.benutzername, seit: b.seit })),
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
    // Anmeldung: nur, welche Wege es gibt – keine Passwort-Hashes, Tokens, Schlüssel oder Ersatzcodes
    anmeldewege: (await db.select().from(account).where(eq(account.userId, userId))).map((a) => ({ anbieter: a.providerId, mitKontoId: Boolean(a.accountId), mitPasswort: Boolean(a.password), erstellt: a.createdAt })),
    passkeys: (await db.select().from(passkey).where(eq(passkey.userId, userId))).map((p) => ({ name: p.name, geraetetyp: p.deviceType, gesichert: p.backedUp, erstellt: p.createdAt })),
    zweiFaktor: { aktiv: Boolean(konto?.zweiFaktorAktiv) || (await db.select({ id: twoFactor.id }).from(twoFactor).where(eq(twoFactor.userId, userId))).length > 0 },
    kalenderAbo: (await db.select({ erstellt: kalenderToken.erstelltAm, zuletztAbgerufen: kalenderToken.zuletztAbgerufen }).from(kalenderToken).where(eq(kalenderToken.userId, userId))).map((k) => ({ vorhanden: true, ...k }))[0] ?? { vorhanden: false },
    frueherBenutzernamen: (await db.select().from(benutzernameVerlauf).where(eq(benutzernameVerlauf.userId, userId))).map((v) => ({ name: v.name, reserviertBis: v.reserviertBis, geaendert: v.erstelltAm })),
    schulen: await db
      .select({ schule: schule.name, ort: schule.ort, rolle: schulMitglied.rolle, bestaetigtDurch: schulMitglied.bestaetigtDurch, bestaetigtAm: schulMitglied.bestaetigtAm, seit: schulMitglied.erstelltAm })
      .from(schulMitglied)
      .innerJoin(schule, eq(schule.id, schulMitglied.schuleId))
      .where(eq(schulMitglied.userId, userId)),
    // Etappe 14: Probeschularbeit, Notenrechner, Dranbleiben
    probeschularbeiten: (await db.select().from(probeschularbeit).where(eq(probeschularbeit.userId, userId))).map((p) => ({
      // „schularbeit“ oder „matura“ (Probe-Matura, lib/probe-matura.ts)
      art: p.art,
      maturaFach: p.maturaFach,
      fach: p.fach,
      minuten: p.minuten,
      notenschluessel: p.schluessel,
      status: p.status,
      gestartet: p.gestartetAm,
      abgegeben: p.abgegebenAm,
      punkte: p.punkte,
      maxPunkte: p.maxPunkte,
      note: p.note,
      dauerSek: p.dauerSek,
      ergebnis: p.ergebnis,
      erstellt: p.erstelltAm,
    })),
    notenrechner: (await db.select().from(notenrechner).where(eq(notenrechner.userId, userId))).map((n) => ({ fach: n.fach, noten: n.eintraege, gewichte: n.gewichte, ziel: n.ziel, notenschluessel: n.schluessel, geaendert: n.aktualisiertAm })),
    lernTage: (await db.select().from(lernTag).where(eq(lernTag.userId, userId))).map((t) => ({ tag: t.tag, aufgaben: t.aufgaben, sekunden: t.sekunden, zielErreicht: t.erreicht, letzteAktivitaet: t.letzteAktivitaet })),
    dranbleiben: (await db.select().from(dranbleiben).where(eq(dranbleiben.userId, userId))).map((d) => ({ zielArt: d.zielArt, zielMenge: d.zielMenge, lernplaene: d.lernplaene, geaendert: d.aktualisiertAm }))[0] ?? null,
    // „Erklär's mir zurück“ (lib/erklaer-zurueck.ts): eigene Erklärungen, Abdeckung und Rückmeldung der KI
    erklaerVersuche: (await db.select().from(erklaerVersuch).where(eq(erklaerVersuch.userId, userId))).map((v) => ({ thema: v.themaId, fach: v.fach, text: v.text, abdeckung: v.abdeckung, rueckmeldung: v.ergebnis, wann: v.erstelltAm })),
    // „Unklar?“ markieren (lib/unklar.ts): welche Bausteine als unklar markiert wurden
    unklarMarkierungen: (await db.select().from(unklarMarkierung).where(eq(unklarMarkierung.userId, userId))).map((u) => ({ seite: u.seiteId, baustein: u.blockId, wann: u.erstelltAm })),
    // Ausbau interaktiv (lib/aufgaben-antworten.ts): je Aufgabe nur richtig/falsch beim ersten Versuch und die Fehlerart
    aufgabenAntworten: (await db.select().from(aufgabeAntwort).where(eq(aufgabeAntwort.userId, userId))).map((a) => ({ quelle: a.quelle, baustein: a.blockId, nr: a.nr, thema: a.themaId, richtigBeimErstenVersuch: a.richtig, fehlerart: a.fehlerart, versuche: a.versuche, erstmals: a.erstelltAm, zuletzt: a.zuletztAm })),
    schreibversuche: (await db.select().from(schreibversuch).where(eq(schreibversuch.userId, userId))).map((v) => ({ quelle: v.quelle, text: v.text, korrektur: v.ergebnis, punkte: v.punkte, maxPunkte: v.maxPunkte, wann: v.erstelltAm })),
    // Gruppen: Challenges, Einladungen über den Benutzernamen, Weitergabe-Links
    challengeErgebnisse: await db
      .select({ challenge: challenge.titel, gruppe: klasse.name, bis: challenge.bis, punkte: challengeErgebnis.punkte, maxPunkte: challengeErgebnis.maxPunkte, versuche: challengeErgebnis.versuche, erledigt: challengeErgebnis.erledigtAm })
      .from(challengeErgebnis)
      .innerJoin(challenge, eq(challenge.id, challengeErgebnis.challengeId))
      .innerJoin(klasse, eq(klasse.id, challenge.klasseId))
      .where(eq(challengeErgebnis.userId, userId)),
    challengesAngelegt: await db
      .select({ titel: challenge.titel, gruppe: klasse.name, thema: challenge.themaId, bis: challenge.bis, erstellt: challenge.erstelltAm })
      .from(challenge)
      .innerJoin(klasse, eq(klasse.id, challenge.klasseId))
      .where(eq(challenge.erstelltVon, userId)),
    gruppenEinladungenErhalten: await db
      .select({ gruppe: klasse.name, von: sql<string | null>`coalesce(${absender.displayUsername}, ${absender.username})`, status: gruppenAnfrage.status, erstellt: gruppenAnfrage.erstelltAm, beantwortet: gruppenAnfrage.beantwortetAm })
      .from(gruppenAnfrage)
      .innerJoin(klasse, eq(klasse.id, gruppenAnfrage.klasseId))
      .leftJoin(absender, eq(absender.id, gruppenAnfrage.vonId))
      .where(eq(gruppenAnfrage.userId, userId)),
    gruppenEinladungenGesendet: await db
      .select({ gruppe: klasse.name, an: sql<string | null>`coalesce(${empfaenger.displayUsername}, ${empfaenger.username})`, status: gruppenAnfrage.status, erstellt: gruppenAnfrage.erstelltAm, beantwortet: gruppenAnfrage.beantwortetAm })
      .from(gruppenAnfrage)
      .innerJoin(klasse, eq(klasse.id, gruppenAnfrage.klasseId))
      .innerJoin(empfaenger, eq(empfaenger.id, gruppenAnfrage.userId))
      .where(eq(gruppenAnfrage.vonId, userId)),
    weitergaben: await db
      .select({
        gruppe: klasse.name,
        angelegtVonMir: sql<boolean>`${weitergabe.erstelltVon} = ${userId}`,
        eingeloestVonMir: sql<boolean>`${weitergabe.eingeloestVon} = ${userId}`,
        erstellt: weitergabe.erstelltAm,
        gueltigBis: weitergabe.gueltigBis,
        eingeloest: weitergabe.eingeloestAm,
      })
      .from(weitergabe)
      .innerJoin(klasse, eq(klasse.id, weitergabe.vonKlasseId))
      .where(or(eq(weitergabe.erstelltVon, userId), eq(weitergabe.eingeloestVon, userId))),
    // Einladungs-Programm, Pläne und Codes
    meineEinladung: (await db.select().from(einladungWertung).where(eq(einladungWertung.eingeladenerId, userId))).map((w) => ({ status: w.status, echtDabeiAm: w.echtAm, erstellt: w.erstelltAm }))[0] ?? null,
    vonMirEingeladen: (await db.select().from(einladungWertung).where(eq(einladungWertung.einladerId, userId))).map((w) => ({ status: w.status, echtDabeiAm: w.echtAm, gezaehltImMonat: w.gezaehltMonat, erstellt: w.erstelltAm })),
    einladeBelohnungen: (await db.select().from(einladeBelohnung).where(eq(einladeBelohnung.userId, userId))).map((b) => ({ stufe: b.stufe, erreicht: b.erreichtAm })),
    plusGuthaben: (await db.select().from(plusGuthaben).where(eq(plusGuthaben.userId, userId))).map((g) => ({ tage: g.tage, grund: g.grund, erstellt: g.erstelltAm, eingeloest: g.eingeloestAm })),
    eingeloesteCodes: await db
      .select({ code: einloeseCode.code, plan: plan.name, am: einloesung.am })
      .from(einloesung)
      .innerJoin(einloeseCode, eq(einloeseCode.id, einloesung.codeId))
      .innerJoin(plan, eq(plan.id, einloeseCode.planId))
      .where(eq(einloesung.userId, userId)),
    plaene: await db
      .select({ plan: plan.name, von: planZuweisung.von, bis: planZuweisung.bis, grund: planZuweisung.grund, notiz: planZuweisung.notiz, erstellt: planZuweisung.erstelltAm })
      .from(planZuweisung)
      .innerJoin(plan, eq(plan.id, planZuweisung.planId))
      .where(and(eq(planZuweisung.zielArt, "person"), eq(planZuweisung.zielId, userId))),
    // Bezahlen für Plus (Stripe): Abos und Bitten an die Eltern. Kartendaten hat Prepped nie (liegen bei Stripe);
    // Link-Tokens nur als Hash gespeichert und hier weggelassen. Rechnungen: im Stripe-Kundenportal.
    zahlungen: {
      abos: (await db.select().from(zahlungAbo).where(eq(zahlungAbo.userId, userId))).map((z) => ({
        plan: z.plan,
        status: z.doppeltAm ? "doppelt (beendet und erstattet)" : z.status,
        zahler: z.zahler,
        zahlerEmail: z.zahlerEmail,
        bezahltBis: z.bis,
        endetAmLaufzeitende: z.endetAmLaufzeitende,
        testmodus: z.testmodus,
        stripeKunde: z.stripeKunde,
        stripeAbo: z.stripeAbo,
        sofortBeginnenZugestimmt: z.sofortZustimmungAm,
        widerrufsverzichtBestaetigt: z.widerrufVerzichtAm,
        volljaehrigBestaetigt: z.volljaehrigAm,
        doppeltErkannt: z.doppeltAm,
        bestaetigungVerschickt: z.bestaetigtAm,
        erstellt: z.erstelltAm,
        geaendert: z.geaendertAm,
      })),
      bittenAnEltern: (await db.select().from(zahlungElternAnfrage).where(eq(zahlungElternAnfrage.userId, userId))).map((a) => ({
        email: a.email,
        plan: a.plan,
        stand: a.stand,
        gueltigBis: a.tokenBis,
        bezahlt: a.bezahltAm,
        erstellt: a.erstelltAm,
      })),
    },
    // Mails und Erinnerungen
    erinnerungenAbbestellt: (await db.select().from(mailAbmeldung).where(eq(mailAbmeldung.userId, userId))).map((m) => ({ art: m.art, seit: m.erstelltAm })),
    erinnerungenVerschickt: (await db.select().from(erinnerungVersand).where(eq(erinnerungVersand.userId, userId))).map((e) => ({ art: e.art, bezug: e.bezugId, stufe: e.stufe, gesendet: e.gesendetAm })),
    // KI: Kosten je Anfrage, Seitenbau-Aufträge und „Stoff hochladen“ (mit dem Gespräch vor dem Bauen)
    kiNutzung: (await db.select().from(kiNutzung).where(eq(kiNutzung.userId, userId))).map((k) => ({ zweck: k.zweck, modell: k.modell, eingabeTokens: k.eingabeTokens, ausgabeTokens: k.ausgabeTokens, kostenMikroDollar: k.kostenMikro, wann: k.erstelltAm })),
    kiAuftraege: (await db.select().from(kiAuftrag).where(eq(kiAuftrag.userId, userId))).map((a) => ({ art: a.art, thema: a.themaId, vorlage: a.vorlage, auftrag: a.auftrag, status: a.status, erstellt: a.erstelltAm, fertig: a.fertigAm })),
    stoffHochladen: (await db.select().from(stoffBau).where(eq(stoffBau.userId, userId))).map((b) => ({
      fach: b.fach,
      stufe: b.stufe,
      wofuer: b.wofuer,
      hinweis: b.hinweis,
      status: b.status,
      dateien: Array.isArray(b.materialIds) ? b.materialIds.length : 0,
      gespraech: b.chat,
      vorpruefung: b.vorpruefung,
      kostenMikroDollar: b.kostenMikro,
      erstellt: b.erstelltAm,
      fertig: b.fertigAm,
    })),
    stoffVorschlaege: (await db.select().from(stoffVorschlag).where(eq(stoffVorschlag.vonId, userId))).map((v) => ({ thema: v.themaId, text: v.text, status: v.status, antwort: v.antwort, erstellt: v.erstelltAm, erledigt: v.erledigtAm })),
    // Lehrkräfte: eigene Kurse, Mitteilungen, Material und Einladungslinks
    kurseAlsLehrkraft: await db
      .select({ fach: kurs.fach, name: kurs.name, erstellt: kurs.erstelltAm })
      .from(kursLehrkraft)
      .innerJoin(kurs, eq(kurs.id, kursLehrkraft.kursId))
      .where(eq(kursLehrkraft.userId, userId)),
    kursMitteilungen: (await db.select().from(kursMitteilung).where(eq(kursMitteilung.vonId, userId))).map((m) => ({ text: m.text, perMail: m.perMail, wann: m.erstelltAm })),
    // Wissenslandkarte: Voraussetzungen, die ich (als Lehrkraft) angelegt habe
    voraussetzungenAngelegt: (await db.select().from(themaVoraussetzung).where(eq(themaVoraussetzung.erstelltVon, userId))).map((v) => ({ thema: v.themaId, braucht: v.brauchtId, herkunft: v.herkunft, erstellt: v.erstelltAm })),
    material: await db.select({ titel: material.titel, art: material.art, thema: material.themaId, dateiname: material.dateiname, url: material.url, groesse: material.groesse, hochgeladen: material.erstelltAm }).from(material).where(eq(material.besitzerId, userId)),
    einladungslinks: (await db.select().from(einladung).where(eq(einladung.erstelltVon, userId))).map((e) => ({ rolle: e.rolle, email: e.email, notiz: e.notiz, nutzungen: e.nutzungen, maxNutzungen: e.maxNutzungen, gueltigBis: e.gueltigBis, widerrufen: e.widerrufen, erstellt: e.erstelltAm })),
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
 * Plan-Zuweisungen (ziel_id ohne Fremdschlüssel) und Gruppen-Einladungen, die die Person geschickt oder bekommen hat,
 * werden ausdrücklich gelöscht. Hochgeladene Abgabe-Dateien: die Zeilen gehen per „cascade“, die Dateien selbst
 * räumt verwaisteAbgabeDateienLoeschen() (lib/abgaben.ts) beim nächsten stündlichen Aufräumen weg.
 * Selbst bauen: eigene, noch private Lernseiten (thema_info.privat) werden gelöscht; freigegebene bleiben (Nutzungsbedingungen).
 * Seitenaufrufe und gezählte Tutor-Fragen bleiben nur ohne Personenbezug für die Statistik, ebenso Antworten auf die
 * kurzen Fragen (lib/umfragen.ts) – ohne Person und ohne freiwilligen Text (umfrage_gezeigt geht per „cascade“).
 */
export async function kontoLoeschen(userId: string) {
  // Bezahlen für Plus: laufende Stripe-Abos sofort beenden, sonst würde nach dem Löschen weiter abgebucht (wirft nie)
  await abosVonPersonBeenden(userId);
  // Selbst bauen: Lernseiten, die nur für diese Person gebaut und noch nicht freigegeben sind, gehen mit (sonst sähe sie niemand mehr)
  await eigeneSchuelerThemenLoeschen(userId);
  const dateien = await db.select({ datei: mitschrift.datei }).from(mitschrift).where(eq(mitschrift.userId, userId));
  const feedbackBilder = await db.select({ bild: feedback.bild }).from(feedback).where(eq(feedback.userId, userId));
  await db.transaction(async (tx) => {
    await tx.delete(mitschrift).where(eq(mitschrift.userId, userId));
    await tx.delete(lehrerFrage).where(eq(lehrerFrage.userId, userId));
    await tx.delete(wunsch).where(eq(wunsch.userId, userId));
    await tx.delete(feedback).where(eq(feedback.userId, userId));
    await tx.delete(planZuweisung).where(and(eq(planZuweisung.zielArt, "person"), eq(planZuweisung.zielId, userId)));
    await tx.delete(gruppenAnfrage).where(or(eq(gruppenAnfrage.userId, userId), eq(gruppenAnfrage.vonId, userId)));
    // Kinderschutz: Blockierlisten in beide Richtungen (ginge auch per „cascade“, hier ausdrücklich)
    await tx.delete(blockierung).where(or(eq(blockierung.userId, userId), eq(blockierung.blockiertId, userId)));
    // Meldungen über mich als Person: Name und Benutzername aus dem gespeicherten Ausschnitt (ziel_user_id → null per FK)
    await tx.update(meldung).set({ objektText: "(Konto gelöscht)" }).where(and(eq(meldung.zielUserId, userId), eq(meldung.art, "person")));
    await tx.update(seitenaufruf).set({ userId: null }).where(eq(seitenaufruf.userId, userId));
    await tx.update(tutorFrage).set({ userId: null }).where(eq(tutorFrage.userId, userId));
    await tx.update(umfrageAntwort).set({ userId: null, text: "", feedbackId: null }).where(eq(umfrageAntwort.userId, userId));
    await tx.delete(user).where(eq(user.id, userId));
  });
  for (const d of dateien) await fs.rm(path.join(UPLOAD_ORDNER, path.basename(d.datei)), { force: true });
  for (const f of feedbackBilder) {
    const b = f.bild ? feedbackBildPfad(f.bild) : null;
    if (b) await fs.rm(b.pfad, { force: true });
  }
  // Nutzungsanalyse (PostHog): Person samt Ereignissen dort löschen – wirft nie
  await nutzungDatenLoeschen(userId);
}
