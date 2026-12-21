"use server";
/**
 * Server-Funktionen für den Admin-Bereich.
 * JEDE Funktion prüft zuerst mit adminPflicht(), dass wirklich der Admin sie aufruft.
 * Große Aktionen (Personen sperren/löschen/Rolle, Passwort, Als Nutzer ansehen, Zugangsdaten, Rechtliches, Backups …)
 * prüfen stattdessen grosseAktionPflicht() bzw. grosseAktionFehlt() – Pflicht-2FA, lib/grosse-aktion.ts.
 */
import { and, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { gueltigeStufe, MAX_STUFE } from "@/lib/stufen";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { einladung, klasse, material, pruefung, themaSichtbarkeit, user, wunsch, session } from "@/lib/db/schema";
import { ANFRAGE_STATUS, anfrageLoeschen, anfrageStatusSetzen } from "@/lib/anfragen";
import { datenAufraeumen } from "@/lib/aufraeumen";
import { betreiberSpeichern, KI_EU_WEG, type Betreiber } from "@/lib/rechtliches";
import { DATEI_MB, MAX_SEITEN, materialEinstellungenSpeichern, STT_MODELLE, STT_SPRACHEN, VERKLEINERN_VIDEO, VIDEO_MB } from "@/lib/material-einstellungen";
import { allesVerkleinern } from "@/lib/verkleinern";
import { EINGEFUEGT_MAX, EINGEFUEGT_MIN, materialAusText } from "@/lib/material";
import {
  bonusHeuteGeben,
  CHAT_AUFBEWAHRUNG_MAX,
  CHAT_AUFBEWAHRUNG_MIN,
  chatAufbewahrungSetzen,
  eigenesLimitSetzen,
  klassenCodeSetzen,
  tageslimitSetzen,
} from "@/lib/einstellungen";
import { faecherLesen, RESERVIERT } from "@/lib/inhalte";
import { dbThemaAnlegen, fachAnlegen, freierSlug, slugAus } from "@/lib/stoff";
import { heuteInWien } from "@/lib/zeit";
import { pruefungKlassenSetzen, pruefungSchema } from "@/lib/pruefungen";
import { einladungLoeschen, einladungWiderrufen } from "@/lib/einladungen";
import { einladungMitMail } from "@/lib/einladung-verschicken";
import { monatsberichtSchalten, monatsberichtSenden, vormonat } from "@/lib/monatsbericht";
import { EREIGNISSE, type Ereignis, mailBereit, mailEinstellungenSpeichern, mailErneut, mailKonfigSpeichern, mailSofort, seitenUrl } from "@/lib/mail";
import { mailTest, ROLLE_TEXT } from "@/lib/mail-vorlagen";
import { klassenBezug, protokollieren } from "@/lib/protokoll";
import { KONTEXT_MAX, KONTEXT_MIN, kiApiKey, kiEinstellungenSpeichern, tutorEinstellungenLesen, VERLAUF_MAX, VERLAUF_MIN, WEBSUCHE_PRO_TAG_MAX } from "@/lib/tutor";
import { darfKurs, klassenErlaubt, kursAnlegen, themaInfoSetzen } from "@/lib/kurse";
import { gleichnamigeKlasse, klasseOhneLehrkraftAnlegen, klasseStufeSetzen, stufeAusName } from "@/lib/klassen";
import { vorschlagAblehnen, vorschlagAnnehmen } from "@/lib/vorschlaege";
import { stapelGrenzen, stapelStartGrund, stoffBauAbbrechen, stoffBauAntworten, stoffBauBauen, stoffBauStarten, stoffBauThemaFreigeben, stoffBauThemaNochmal, stoffBauThemaVerwerfen, stoffBauUebernehmen, stoffBauVerwerfen } from "@/lib/stoff-bau";
import { istPlatzhalterEmail, lesbaresPasswort } from "@/lib/passwort";
import { adminPflicht, lehrkraftPflicht } from "@/lib/session";
import { grosseAktionFehlt, grosseAktionPflicht } from "@/lib/grosse-aktion";
import { jobAbbrechen, jobNochmal } from "@/lib/jobs";
import { einsichtAktiv } from "@/lib/hq/einsicht";
import { zweiFaktorZuruecksetzen } from "@/lib/zwei-faktor";
import { passkeysEntfernen } from "@/lib/passkeys";
import { bannerSpeichern } from "@/lib/banner";
import {
  backupAnfordern,
  backupAufhebenSpeichern,
  backupDownloadAnfordern,
  backupZielLesen,
  backupZielSpeichern,
  backupZielTestAnfordern,
  funktionstest,
  leistungMessen,
  DATEIEN_ARTEN,
  ZIEL_REGELN,
} from "@/lib/system";
import { erinnerungEinstellungenSpeichern, erinnerungenVerschicken } from "@/lib/erinnerungen";
import { bremse, warteText } from "@/lib/versuchsbremse";
import { pruefeAuswahl, pruefeFormular, pruefeText, pruefeTextOderNull, pruefeTexte, pruefeWahr, pruefeWahrOderNull, pruefeZahl, pruefeZahlOderNull } from "@/lib/eingaben";
import { fehlerText as sichererFehlerText, NutzerFehler } from "@/lib/fehler";
import { AUSDRUCK, dialogSprechen, istDialogModell, sprechen, STIMM_MODELLE, stimmEinstellungenLesen, stimmEinstellungenSpeichern, stimmenLaden, type Ausdruck, type Stimme } from "@/lib/stimme";
import { mp3Saeubern } from "@/lib/mp3";
import { nutzungDatenLoeschen } from "@/lib/nutzung-loeschen";

export type Ergebnis = { ok: boolean; text: string; passwort?: string; link?: string };

/** Große Aktion an einer anderen Person (Pflicht-2FA, lib/grosse-aktion.ts) – nie am eigenen Account */
async function nichtIchSelbst(userId: string) {
  const ich = await grosseAktionPflicht();
  if (ich.id === userId) throw new NutzerFehler("Das geht nicht mit deinem eigenen Account.");
  return ich;
}

/** Benutzername zu einer id (für das Protokoll) */
async function nameVon(userId: string) {
  const [u] = await db.select({ n: user.username }).from(user).where(eq(user.id, userId));
  return u?.n ?? userId;
}

const wer = (ich: { id: string; benutzername: string }) => ({ id: ich.id, name: ich.benutzername });

/** Nur Texte von NutzerFehler gehen an den Browser, alles andere ins Server-Log (lib/fehler.ts) */
function fehlerText(e: unknown) {
  return sichererFehlerText(e, "admin");
}

export async function nutzerSperren(userId: string): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  userId = pruefeText(userId, "userId");
  try {
    const ich = await nichtIchSelbst(userId);
    const name = await nameVon(userId);
    // banUser meldet den Nutzer auch sofort auf allen Geräten ab
    await auth.api.banUser({ body: { userId, banReason: "vom Admin gesperrt" }, headers: await headers() });
    await protokollieren("warnung", "konten", `${name} gesperrt`, wer(ich), { zielId: userId });
    revalidatePath("/admin/nutzer");
    return { ok: true, text: "Gesperrt." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

export async function nutzerEntsperren(userId: string): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  userId = pruefeText(userId, "userId");
  try {
    const ich = await grosseAktionPflicht();
    await protokollieren("info", "konten", `${await nameVon(userId)} entsperrt`, wer(ich), { zielId: userId });
    await auth.api.unbanUser({ body: { userId }, headers: await headers() });
    revalidatePath("/admin/nutzer");
    return { ok: true, text: "Entsperrt." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

export async function nutzerLoeschen(userId: string): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  userId = pruefeText(userId, "userId");
  try {
    const ich = await nichtIchSelbst(userId);
    await protokollieren("warnung", "konten", `${await nameVon(userId)} gelöscht`, wer(ich), { zielId: userId });
    // Seitenaufrufe und Tutor-Fragen bleiben (ohne Namen) für die Gesamtstatistik erhalten.
    await auth.api.removeUser({ body: { userId }, headers: await headers() });
    // Nutzungsanalyse (PostHog): Person samt Ereignissen dort löschen – wirft nie
    await nutzungDatenLoeschen(userId);
    revalidatePath("/admin/nutzer");
    return { ok: true, text: "Gelöscht." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

/** Rolle ändern: mitglied (Schüler), lehrkraft (darf Klassen und Abgaben verwalten) oder admin. */
export async function rolleSetzen(userId: string, rolle: string): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  userId = pruefeText(userId, "userId");
  rolle = pruefeText(rolle, "rolle");
  try {
    const ich = await nichtIchSelbst(userId);
    const r = z.enum(["mitglied", "lehrkraft", "admin"]).parse(rolle);
    await auth.api.setRole({ body: { userId, role: r }, headers: await headers() });
    await protokollieren("info", "konten", `Rolle von ${await nameVon(userId)} → ${ROLLE_TEXT[r] ?? r}`, wer(ich), { zielId: userId });
    revalidatePath("/admin/nutzer");
    return { ok: true, text: "Rolle geändert." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

export async function passwortZuruecksetzen(userId: string): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  userId = pruefeText(userId, "userId");
  try {
    const ich = await grosseAktionPflicht();
    const passwort = lesbaresPasswort();
    const h = await headers();
    await auth.api.setUserPassword({ body: { userId, newPassword: passwort }, headers: h });
    // alte Sessions beenden, damit sich wirklich nur noch mit dem neuen Passwort einloggen lässt
    await auth.api.revokeUserSessions({ body: { userId }, headers: h });
    await protokollieren("info", "konten", `Neues Passwort für ${await nameVon(userId)} vergeben`, wer(ich), { zielId: userId });
    return { ok: true, text: "Neues Passwort (nur jetzt sichtbar!):", passwort };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

/** Link zum Passwort-Setzen per Mail schicken (statt selbst ein Passwort weiterzugeben). */
export async function resetLinkSchicken(userId: string): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  userId = pruefeText(userId, "userId");
  try {
    const ich = await grosseAktionPflicht();
    const warten = bremse("passwortLink", ich.id);
    if (warten) return { ok: false, text: warteText(warten) };
    const [u] = await db.select({ email: user.email, n: user.username }).from(user).where(eq(user.id, userId));
    if (!u || istPlatzhalterEmail(u.email)) return { ok: false, text: "Diese Person hat noch keine E-Mail-Adresse." };
    if (!(await mailBereit())) return { ok: false, text: "Der E-Mail-Versand ist noch nicht eingerichtet (Admin → System → E-Mail)." };
    await auth.api.requestPasswordReset({ body: { email: u.email, redirectTo: "/passwort-neu" } });
    await protokollieren("info", "konten", `Link zum Passwort-Setzen an ${u.n} geschickt`, wer(ich), { zielId: userId });
    return { ok: true, text: `Link an ${u.email} geschickt.` };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

const codeSchema = z
  .string()
  .trim()
  .min(4, "Der Klassen-Code braucht mindestens 4 Zeichen.")
  .max(64, "Höchstens 64 Zeichen.");

export async function klassenCodeSpeichern(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const geprueft = codeSchema.safeParse(formular.get("klassenCode"));
  if (!geprueft.success) return { ok: false, text: geprueft.error.issues[0].message };
  await klassenCodeSetzen(geprueft.data);
  await protokollieren("info", "einstellungen", "Allgemeiner Klassen-Code geändert", wer(ich));
  revalidatePath("/admin", "layout");
  return { ok: true, text: "Klassen-Code gespeichert. Ab jetzt gilt nur noch der neue Code." };
}

export async function tageslimitSpeichern(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const geprueft = z.coerce.number().int().min(0).max(1000).safeParse(formular.get("tageslimit"));
  if (!geprueft.success) return { ok: false, text: "Bitte eine ganze Zahl von 0 bis 1000 eingeben." };
  await tageslimitSetzen(geprueft.data);
  await protokollieren("info", "einstellungen", `Tutor-Tageslimit → ${geprueft.data}`, wer(ich));
  revalidatePath("/admin", "layout");
  return { ok: true, text: `Tageslimit ist jetzt ${geprueft.data} Fragen pro Person.` };
}

/** Löschfrist der Tutor-Chats; alte Gespräche werden gleich danach gelöscht. */
export async function chatAufbewahrungSpeichern(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  await adminPflicht();
  const geprueft = z.coerce.number().int().min(CHAT_AUFBEWAHRUNG_MIN).max(CHAT_AUFBEWAHRUNG_MAX).safeParse(formular.get("chattage"));
  if (!geprueft.success) return { ok: false, text: `Bitte eine ganze Zahl von ${CHAT_AUFBEWAHRUNG_MIN} bis ${CHAT_AUFBEWAHRUNG_MAX} eingeben.` };
  await chatAufbewahrungSetzen(geprueft.data);
  await datenAufraeumen();
  revalidatePath("/admin", "layout");
  return { ok: true, text: `Tutor-Chats werden jetzt ${geprueft.data} Tage nach der letzten Nachricht gelöscht.` };
}

/** Eigenes Tutor-Tageslimit für eine Person (null = Klassen-Standard). */
export async function eigenesLimitSpeichern(userId: string, limit: number | null): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  userId = pruefeText(userId, "userId");
  limit = pruefeZahlOderNull(limit, "limit");
  await adminPflicht();
  const geprueft = z.number().int().min(0).max(1000).nullable().safeParse(limit);
  if (!geprueft.success) return { ok: false, text: "Bitte eine ganze Zahl von 0 bis 1000 eingeben." };
  await eigenesLimitSetzen(userId, geprueft.data);
  revalidatePath("/admin/nutzer");
  return { ok: true, text: geprueft.data === null ? "Gilt wieder der Klassen-Standard." : `Eigenes Limit: ${geprueft.data} Fragen pro Tag.` };
}

/** Extra-Fragen nur für heute (0 = Bonus von heute zurücknehmen). */
export async function bonusGeben(userId: string, anzahl: number): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  userId = pruefeText(userId, "userId");
  anzahl = pruefeZahl(anzahl, "anzahl");
  await adminPflicht();
  const geprueft = z.number().int().min(0).max(1000).safeParse(anzahl);
  if (!geprueft.success) return { ok: false, text: "Ungültige Anzahl." };
  const neu = await bonusHeuteGeben(userId, geprueft.data);
  revalidatePath("/admin/nutzer");
  return { ok: true, text: neu === 0 ? "Extra-Fragen für heute zurückgenommen." : `Heute ${neu} Extra-Fragen.` };
}

/** Schalter für ein Thema oder einen Bereich. true/false setzt ihn, null löscht ihn (dann gilt wieder die Datei). */
export async function themaSichtbarSetzen(themaId: string, sichtbar: boolean | null): Promise<void> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  themaId = pruefeText(themaId, "themaId");
  sichtbar = pruefeWahrOderNull(sichtbar, "sichtbar");
  await adminPflicht();
  // "fach/thema" oder "fach/thema/bereich"
  if (!/^[a-z0-9-]+\/[a-z0-9-]+(\/[a-z0-9-]+)?$/.test(themaId)) return;
  if (sichtbar === null) {
    await db.delete(themaSichtbarkeit).where(eq(themaSichtbarkeit.themaId, themaId));
  } else {
    await db
      .insert(themaSichtbarkeit)
      .values({ themaId, sichtbar })
      .onConflictDoUpdate({ target: themaSichtbarkeit.themaId, set: { sichtbar, aktualisiertAm: new Date() } });
  }
  revalidatePath("/", "layout");
}

/**
 * Prüfung anlegen oder ändern (Formular im Admin-Bereich).
 * Mit Feld "id" wird eine bestehende Prüfung geändert, sonst eine neue angelegt.
 */
export async function pruefungSpeichern(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const fach = String(formular.get("fach") ?? "");
  // Für welche Klassen (leer = alle mit dem Fach); nur echte, vorhandene Klassen
  const klassenIds = [...new Set(formular.getAll("klassen").map((x) => Number(x)))];
  if (klassenIds.some((x) => !Number.isSafeInteger(x) || x <= 0) || !(await klassenErlaubt(ich, klassenIds))) {
    return { ok: false, text: "Diese Klasse gibt es nicht." };
  }
  const geprueft = pruefungSchema.safeParse({
    art: formular.get("art"),
    titel: formular.get("titel"),
    datum: formular.get("datum"),
    themen: formular.getAll("themen").map(String),
    notiz: String(formular.get("notiz") ?? "").trim(),
  });
  if (!geprueft.success) {
    const feld = geprueft.error.issues[0]?.path[0];
    const texte: Record<string, string> = {
      art: "Bitte eine Art auswählen.",
      titel: "Bitte einen Titel eingeben (höchstens 80 Zeichen).",
      datum: "Bitte ein gültiges Datum wählen.",
      notiz: "Die Notiz ist zu lang (höchstens 500 Zeichen).",
    };
    return { ok: false, text: texte[String(feld)] ?? "Bitte prüfe deine Eingaben." };
  }
  // Fach und Themen müssen es wirklich geben
  const f = (await faecherLesen({ auchUnsichtbare: true })).find((x) => x.slug === fach);
  if (!f) return { ok: false, text: "Bitte ein Fach auswählen." };
  const erlaubt = new Set(f.themen.map((t) => t.slug));
  const themen = [...new Set(geprueft.data.themen)].filter((t) => erlaubt.has(t));
  const werte = { fach, art: geprueft.data.art, titel: geprueft.data.titel, datum: geprueft.data.datum, notiz: geprueft.data.notiz, themen };

  const id = Number.parseInt(String(formular.get("id") ?? ""), 10);
  let gespeichert: number;
  if (Number.isInteger(id) && id > 0) {
    // eigene Prüfungen von Schüler:innen (nur_fuer) fasst der Admin nicht an
    const geaendert = await db.update(pruefung).set(werte).where(and(eq(pruefung.id, id), isNull(pruefung.nurFuer))).returning({ id: pruefung.id });
    if (geaendert.length === 0) return { ok: false, text: "Diese Prüfung gibt es nicht mehr." };
    gespeichert = id;
  } else {
    [{ id: gespeichert }] = await db.insert(pruefung).values(werte).returning({ id: pruefung.id });
  }
  await pruefungKlassenSetzen(gespeichert, klassenIds);
  revalidatePath("/", "layout");
  const fuer = klassenIds.length ? ` für ${klassenIds.length === 1 ? "1 Klasse" : `${klassenIds.length} Klassen`}` : "";
  return { ok: true, text: `Gespeichert: ${werte.titel} (${f.name})${fuer} mit ${themen.length} ${themen.length === 1 ? "Thema" : "Themen"}.` };
}

/** Darf diese Person den Wunsch bearbeiten? Admin immer, Lehrkräfte die Wünsche ihrer Kurse. */
async function wunschPruefen(id: number) {
  const ich = await lehrkraftPflicht();
  if (!Number.isInteger(id) || id <= 0) return null;
  const [w] = await db.select({ kursId: wunsch.kursId }).from(wunsch).where(eq(wunsch.id, id));
  if (!w) return null;
  if (ich.rolle === "admin" || (w.kursId !== null && (await darfKurs(ich, w.kursId)))) return ich;
  return null;
}

function wuenscheNeuLaden() {
  revalidatePath("/wuensche");
  revalidatePath("/admin/wuensche");
  revalidatePath("/unterricht/rueckmeldungen");
}

/** Wunsch als erledigt markieren, optional mit kurzer Antwort („Ist jetzt bei Übungen drin“). Admin oder Lehrkraft des Kurses. */
export async function wunschErledigen(id: number, antwort: string): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  antwort = pruefeText(antwort, "antwort");
  if (!(await wunschPruefen(id))) return { ok: false, text: "Diesen Wunsch kannst du nicht bearbeiten." };
  const text = String(antwort ?? "").trim().slice(0, 300);
  await db.update(wunsch).set({ status: "erledigt", antwort: text, erledigtAm: new Date() }).where(eq(wunsch.id, id));
  wuenscheNeuLaden();
  return { ok: true, text: "Erledigt." };
}

export async function wunschWiederOeffnen(id: number): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  if (!(await wunschPruefen(id))) return { ok: false, text: "Diesen Wunsch kannst du nicht bearbeiten." };
  await db.update(wunsch).set({ status: "offen", erledigtAm: null }).where(eq(wunsch.id, id));
  wuenscheNeuLaden();
  return { ok: true, text: "Wieder offen." };
}

export async function wunschLoeschen(id: number): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  if (!(await wunschPruefen(id))) return { ok: false, text: "Diesen Wunsch kannst du nicht bearbeiten." };
  await db.delete(wunsch).where(eq(wunsch.id, id));
  wuenscheNeuLaden();
  return { ok: true, text: "Gelöscht." };
}

export async function pruefungLoeschen(id: number): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  await adminPflicht();
  if (!Number.isInteger(id) || id <= 0) return { ok: false, text: "Ungültige Prüfung." };
  await db.delete(pruefung).where(and(eq(pruefung.id, id), isNull(pruefung.nurFuer)));
  revalidatePath("/", "layout");
  return { ok: true, text: "Gelöscht." };
}

/* ---------- Anfragen von Schulen ---------- */

export async function anfrageStatusAendern(id: number, status: (typeof ANFRAGE_STATUS)[number]): Promise<void> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  status = pruefeAuswahl(status, ANFRAGE_STATUS, "status");
  const ich = await adminPflicht();
  if (!Number.isInteger(id) || !ANFRAGE_STATUS.includes(status)) return;
  await anfrageStatusSetzen(id, status);
  await protokollieren("info", "schulen", `Schulanfrage #${id}: Status „${status}“`, wer(ich));
  revalidatePath("/admin/anfragen");
}

export async function anfrageEntfernen(id: number): Promise<void> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  const ich = await adminPflicht();
  if (!Number.isInteger(id)) return;
  await anfrageLoeschen(id);
  await protokollieren("info", "schulen", `Schulanfrage #${id} gelöscht`, wer(ich));
  revalidatePath("/admin/anfragen");
}

/* ---------- Impressum & Datenschutz ---------- */

const kurz = (n: number) => z.string().trim().max(n);
const rechtlichesSchema = z.object({
  art: z.enum(["privat", "verein", "unternehmen", "schule"]),
  name: kurz(160),
  adresse: kurz(300),
  email: z.union([z.literal(""), z.string().trim().max(200).email()]),
  telefon: z.union([z.literal(""), z.string().trim().max(40).regex(/^[+0-9 ()/-]{5,40}$/)]),
  beschreibung: kurz(300),
  vertretung: kurz(200),
  gegenstand: kurz(300),
  zvr: z.union([z.literal(""), z.string().trim().regex(/^\d{9,10}$/)]),
  firmenbuch: z.union([z.literal(""), z.string().trim().regex(/^(FN\s?)?\d{1,6}\s?[a-z]$/i)]),
  firmenbuchgericht: kurz(120),
  uid: z.union([z.literal(""), z.string().trim().regex(/^ATU\d{8}$/i)]),
  aufsicht: kurz(200),
  kammer: kurz(200),
  schulkennzahl: z.union([z.literal(""), z.string().trim().regex(/^\d{6}$/)]),
  schulerhalter: kurz(200),
  blattlinie: kurz(600),
  dsb: kurz(300),
  hosting: kurz(300),
  kiRegion: z.enum(["", "eu"]),
});

export async function rechtlichesSpeichern(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const fehlt = await grosseAktionFehlt();
  if (fehlt) return { ok: false, text: fehlt };
  const ich = await adminPflicht();
  const felder = Object.keys(rechtlichesSchema.shape) as (keyof typeof rechtlichesSchema.shape)[];
  const geprueft = rechtlichesSchema.safeParse(Object.fromEntries(felder.map((f) => [f, String(formular.get(f) ?? (f === "art" ? "privat" : "")).trim()])));
  if (!geprueft.success) {
    const feld = geprueft.error.issues[0]?.path[0];
    const namen: Record<string, string> = {
      email: "die E-Mail-Adresse",
      telefon: "die Telefonnummer",
      zvr: "die ZVR-Zahl (9 oder 10 Ziffern)",
      firmenbuch: "die Firmenbuchnummer (z. B. FN 123456a)",
      uid: "die UID-Nummer (ATU und 8 Ziffern)",
      schulkennzahl: "die Schulkennzahl (6 Ziffern)",
    };
    return { ok: false, text: `Bitte prüfe ${namen[String(feld)] ?? "die Angaben"}.` };
  }
  // „KI über einen EU-Anbieter“ nur, wenn der Code wirklich einen EU-Weg hat (lib/rechtliches.ts KI_EU_WEG) – sonst nie „EU“ speichern
  const d = { ...geprueft.data, kiRegion: KI_EU_WEG ? geprueft.data.kiRegion : "" };
  await protokollieren("info", "einstellungen", "Impressum/Datenschutz-Angaben geändert", wer(ich));
  await betreiberSpeichern(Object.fromEntries(felder.map((f) => [f, d[f] || null])) as Betreiber);
  revalidatePath("/admin", "layout");
  revalidatePath("/impressum");
  revalidatePath("/datenschutz");
  return { ok: true, text: "Gespeichert. Impressum und Datenschutzerklärung zeigen jetzt diese Angaben." };
}

/* ---------- Einladungen ---------- */

const einladungSchema = z.object({
  rolle: z.enum(["lehrkraft", "mitglied"]),
  klasseId: z.coerce.number().int().min(0),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email("Die E-Mail-Adresse stimmt nicht.").max(200)]),
  notiz: z.string().trim().max(120, "Notiz: höchstens 120 Zeichen."),
  maxNutzungen: z.coerce.number().int().min(0, "Nutzungen: 0 bis 500.").max(500, "Nutzungen: 0 bis 500."),
  tage: z.coerce.number().int().min(1, "Gültigkeit: 1 bis 90 Tage.").max(90, "Gültigkeit: 1 bis 90 Tage."),
  code: z.string().trim().max(30, "Code: höchstens 24 Zeichen."),
});

export type EinladungErgebnis = { ok: boolean; text: string; link?: string; code?: string };

export async function einladungErstellen(_vorher: EinladungErgebnis | null, formular: FormData): Promise<EinladungErgebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const g = einladungSchema.safeParse({
    rolle: formular.get("rolle"),
    klasseId: formular.get("klasseId") || 0,
    email: formular.get("email") ?? "",
    notiz: formular.get("notiz") ?? "",
    maxNutzungen: formular.get("maxNutzungen"),
    tage: formular.get("tage"),
    code: formular.get("code") ?? "",
  });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const d = g.data;
  // Einladung als Lehrkraft = große Aktion (Pflicht-2FA, lib/grosse-aktion.ts); als Schüler:in nicht
  if (d.rolle === "lehrkraft") {
    const fehlt = await grosseAktionFehlt();
    if (fehlt) return { ok: false, text: fehlt };
  }
  const [k] = d.klasseId ? await db.select({ name: klasse.name }).from(klasse).where(eq(klasse.id, d.klasseId)) : [];
  const e = await einladungMitMail(ich, { ...d, klasseId: d.klasseId || null, klasseName: k?.name ?? null });
  revalidatePath("/admin/einladungen");
  return e;
}

export async function einladungWiderrufenAktion(id: number): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  const ich = await adminPflicht();
  const [ein] = await db.select({ klasseId: einladung.klasseId }).from(einladung).where(eq(einladung.id, id));
  await einladungWiderrufen(id);
  await protokollieren("info", "einladungen", `Einladung #${id} widerrufen`, wer(ich), await klassenBezug(ein?.klasseId));
  revalidatePath("/admin/einladungen");
  return { ok: true, text: "Widerrufen. Der Link geht nicht mehr." };
}

export async function einladungLoeschenAktion(id: number): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  const ich = await adminPflicht();
  const [ein] = await db.select({ klasseId: einladung.klasseId }).from(einladung).where(eq(einladung.id, id));
  await einladungLoeschen(id);
  await protokollieren("info", "einladungen", `Einladung #${id} gelöscht`, wer(ich), await klassenBezug(ein?.klasseId));
  revalidatePath("/admin/einladungen");
  return { ok: true, text: "Gelöscht." };
}

/* ---------- E-Mail ---------- */

const mailZugangSchema = z.object({
  aktiv: z.boolean(),
  host: z.string().trim().max(200),
  port: z.coerce.number().int().min(1, "Bitte einen gültigen Port angeben (meist 587).").max(65535, "Bitte einen gültigen Port angeben (meist 587)."),
  verschluesselung: z.enum(["starttls", "ssl", "keine"]),
  benutzer: z.string().trim().max(200),
  absender: z.union([z.literal(""), z.string().trim().email("Die Absender-Adresse stimmt nicht.").max(200)]),
  absenderName: z.string().trim().max(80),
  antwortAn: z.union([z.literal(""), z.string().trim().email("Die Antwort-Adresse stimmt nicht.").max(200)]),
  // nur https:// – über diese Adresse gehen Passwort- und Einladungslinks in E-Mails (http nur für den eigenen Rechner beim Testen)
  adresse: z.union([z.literal(""), z.string().trim().regex(/^(https:\/\/[^\s/]+|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/, "Die Adresse der Seite muss mit https:// beginnen, z. B. https://prepped.at")]),
});

/** SMTP-Zugang, Absender und Adresse der Seite (alles im Admin, nichts in der .env). Leeres Passwortfeld = unverändert. */
export async function mailZugangSpeichern(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const fehlt = await grosseAktionFehlt();
  if (fehlt) return { ok: false, text: fehlt };
  const ich = await adminPflicht();
  const g = mailZugangSchema.safeParse({
    aktiv: formular.get("aktiv") === "ja",
    host: formular.get("host") ?? "",
    port: formular.get("port") || 587,
    verschluesselung: formular.get("verschluesselung") ?? "starttls",
    benutzer: formular.get("benutzer") ?? "",
    absender: formular.get("absender") ?? "",
    absenderName: formular.get("absenderName") ?? "",
    antwortAn: formular.get("antwortAn") ?? "",
    adresse: String(formular.get("adresse") ?? "").replace(/\/+$/, ""),
  });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  if (g.data.aktiv && (!g.data.host || !g.data.absender)) return { ok: false, text: "Zum Einschalten bitte SMTP-Server und Absender-Adresse angeben." };
  const pw = String(formular.get("passwort") ?? "");
  const loeschen = formular.get("passwortLoeschen") === "ja";
  await mailKonfigSpeichern(g.data, loeschen ? "" : pw ? pw : null);
  await protokollieren("info", "einstellungen", `E-Mail-Zugang gespeichert (${g.data.aktiv ? "an" : "aus"}, ${g.data.host}, ${g.data.absender || "kein Absender"}${pw ? ", neues Passwort" : ""})`, wer(ich));
  revalidatePath("/admin", "layout");
  return { ok: true, text: g.data.aktiv ? "Gespeichert. Schick zum Prüfen eine Test-Mail." : "Gespeichert. Der Versand ist ausgeschaltet." };
}

export async function mailEinstellungenSpeichernAktion(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const empf = String(formular.get("empfaenger") ?? "").trim();
  if (empf && !z.string().email().safeParse(empf).success) return { ok: false, text: "Die E-Mail-Adresse stimmt nicht." };
  const ereignisse = Object.fromEntries((Object.keys(EREIGNISSE) as Ereignis[]).map((n) => [n, formular.get(n) === "ja"])) as Record<Ereignis, boolean>;
  await mailEinstellungenSpeichern({ empfaenger: empf, ereignisse });
  await protokollieren("info", "einstellungen", "Benachrichtigungen geändert", wer(ich));
  revalidatePath("/admin", "layout");
  return { ok: true, text: "Gespeichert." };
}

/** Test-Mail sofort (ohne Warteschlange), damit man die Fehlermeldung des Mailservers gleich sieht. */
export async function testMailSenden(an: string): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  an = pruefeText(an, "an");
  const ich = await adminPflicht();
  const ziel = an.trim();
  if (!z.string().email().safeParse(ziel).success) return { ok: false, text: "Bitte eine gültige E-Mail-Adresse für die Test-Mail angeben." };
  try {
    await mailSofort(ziel, mailTest(ich.benutzername, await seitenUrl("/admin/email")));
    await protokollieren("info", "mail", `Test-Mail an ${ziel} verschickt`, wer(ich));
    return { ok: true, text: `Test-Mail an ${ziel} verschickt. Schau auch im Spam-Ordner nach.` };
  } catch (e) {
    await protokollieren("warnung", "mail", `Test-Mail an ${ziel} fehlgeschlagen: ${fehlerText(e)}`, wer(ich));
    return { ok: false, text: `Versand fehlgeschlagen: ${fehlerText(e)}` };
  }
}

export async function mailErneutAktion(id: number): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  await adminPflicht();
  await mailErneut(id);
  revalidatePath("/admin", "layout");
  return { ok: true, text: "Nochmal versucht." };
}

/* ---------- KI ---------- */

const kiSchema = z.object({
  modell: z.string().trim().regex(/^[a-z0-9.\-]+$/, "Bitte ein gültiges Modell wählen.").max(80),
  maxTokens: z.coerce.number().int().min(200, "Antwortlänge: 200 bis 16000 Tokens.").max(16000, "Antwortlänge: 200 bis 16000 Tokens."),
  effort: z.enum(["low", "medium", "high"]),
  modellSeiten: z.string().trim().regex(/^[a-z0-9.\-]+$/, "Bitte ein gültiges Modell wählen.").max(80),
  budgetLehrkraft: z.coerce.number().min(0, "Budget: 0 bis 500 $.").max(500, "Budget: 0 bis 500 $."),
  budgetSchueler: z.coerce.number().min(0, "Budget pro Schüler:in: 0 bis 50 $.").max(50, "Budget pro Schüler:in: 0 bis 50 $."),
  effortSeiten: z.enum(["low", "medium", "high"]),
  modellTermine: z.string().trim().regex(/^[a-z0-9.\-]*$/, "Bitte ein gültiges Modell wählen.").max(80),
  kontextZeichen: z.coerce.number().int().min(KONTEXT_MIN).max(KONTEXT_MAX),
  verlauf: z.coerce.number().int().min(VERLAUF_MIN, `Verlauf: ${VERLAUF_MIN} bis ${VERLAUF_MAX} Nachrichten.`).max(VERLAUF_MAX, `Verlauf: ${VERLAUF_MIN} bis ${VERLAUF_MAX} Nachrichten.`),
  websuche: z.boolean(),
  websucheProTag: z.coerce.number().int().min(0, `Suchen pro Tag: 0 bis ${WEBSUCHE_PRO_TAG_MAX}.`).max(WEBSUCHE_PRO_TAG_MAX, `Suchen pro Tag: 0 bis ${WEBSUCHE_PRO_TAG_MAX}.`),
  stapel: z.boolean(),
  spracheingabe: z.boolean(),
  // Domains, eine pro Zeile oder mit Komma getrennt: nur Hostnamen (ohne https://, ohne Pfad)
  websucheSeiten: z
    .string()
    .max(2000)
    .transform((s) => [...new Set(s.split(/[\s,;]+/).map((x) => x.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "")).filter(Boolean))])
    .refine((l) => l.length <= 30 && l.every((d) => /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(d)), "Websuche: bitte nur Adressen wie de.wikipedia.org (höchstens 30)."),
});

/** KI-Zugang und Tutor-Modell (API-Key verschlüsselt in der Datenbank; leeres Feld = bleibt). */
export async function kiSpeichern(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const g = kiSchema.safeParse({
    modell: formular.get("modell"),
    maxTokens: formular.get("maxTokens"),
    effort: formular.get("effort"),
    modellSeiten: formular.get("modellSeiten"),
    budgetLehrkraft: String(formular.get("budgetLehrkraft") ?? "").replace(",", "."),
    budgetSchueler: String(formular.get("budgetSchueler") ?? "1").replace(",", "."),
    effortSeiten: formular.get("effortSeiten") ?? "medium",
    modellTermine: formular.get("modellTermine") ?? "",
    kontextZeichen: formular.get("kontextZeichen") ?? 160000,
    verlauf: formular.get("verlauf") ?? 12,
    websuche: formular.get("websuche") === "ja",
    websucheProTag: formular.get("websucheProTag") ?? 10,
    stapel: formular.get("stapel") === "ja",
    spracheingabe: formular.get("spracheingabe") === "ja",
    websucheSeiten: String(formular.get("websucheSeiten") ?? ""),
  });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const key = String(formular.get("apiKey") ?? "").trim();
  if (key && !/^sk-ant-[A-Za-z0-9_\-]{10,}$/.test(key)) return { ok: false, text: "Das sieht nicht wie ein Anthropic-API-Key aus (beginnt mit sk-ant-)." };
  const loeschen = formular.get("keyLoeschen") === "ja";
  // neuer oder gelöschter API-Key = große Aktion (Pflicht-2FA, lib/grosse-aktion.ts); Modell & Co. speichern sich ohne
  if (key || loeschen) {
    const fehlt = await grosseAktionFehlt();
    if (fehlt) return { ok: false, text: fehlt };
  }
  await kiEinstellungenSpeichern(g.data, loeschen ? "" : key ? key : null);
  await protokollieren("info", "ki", `KI-Einstellungen gespeichert (Tutor ${g.data.modell}, ${g.data.maxTokens} Tokens, ${g.data.effort}; Seitenbau ${g.data.modellSeiten}, ${g.data.budgetLehrkraft} $/Monat, Schüler ${g.data.budgetSchueler} $/Monat${key ? ", neuer API-Key" : ""}${loeschen ? ", Key gelöscht" : ""})`, wer(ich));
  revalidatePath("/admin", "layout");
  return { ok: true, text: "Gespeichert." };
}

/** Kurzer Test, ob Key und Modell funktionieren. */
export async function kiTesten(): Promise<Ergebnis> {
  const ich = await adminPflicht();
  const warten = bremse("kiTest", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  const e = await tutorEinstellungenLesen();
  if (!e.apiKeyVorhanden) return { ok: false, text: "Es ist noch kein API-Key eingetragen." };
  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({ apiKey: await kiApiKey() });
    const a = await client.messages.create({ model: e.modell, max_tokens: 30, messages: [{ role: "user", content: "Antworte nur mit: Hallo von Prepped!" }] });
    const text = a.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
    return { ok: true, text: `Funktioniert (${e.modell}): „${text}“` };
  } catch (err) {
    await protokollieren("warnung", "ki", `KI-Test fehlgeschlagen: ${fehlerText(err)}`, wer(ich));
    return { ok: false, text: `Fehlgeschlagen: ${fehlerText(err)}` };
  }
}

/* ---------- Stoff: wem gehört welches Thema ---------- */

export async function stoffBesitzerSetzen(themaIds: string[], besitzerId: string | null): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  themaIds = pruefeTexte(themaIds, "themaIds");
  besitzerId = pruefeTextOderNull(besitzerId, "besitzerId");
  const ich = await adminPflicht();
  const ids = themaIds.filter((t) => /^[a-z0-9-]+\/[a-z0-9-]+$/.test(t));
  if (besitzerId) {
    const [u] = await db.select({ rolle: user.role, n: user.username }).from(user).where(eq(user.id, besitzerId));
    if (!u || (u.rolle !== "lehrkraft" && u.rolle !== "admin")) return { ok: false, text: "Das ist keine Lehrkraft." };
  }
  for (const id of ids) await themaInfoSetzen(id, { besitzerId });
  await protokollieren("info", "stoff", `${ids.length === 1 ? ids[0] : `${ids.length} Themen`} → ${besitzerId ? `gehört jetzt ${await nameVon(besitzerId)}` : "niemandem zugeordnet"}`, wer(ich), { zielId: besitzerId });
  revalidatePath("/admin/stoff");
  revalidatePath("/", "layout");
  return { ok: true, text: "Gespeichert." };
}

export async function stoffFuerAlleSetzen(themaId: string, fuerAlle: boolean): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  themaId = pruefeText(themaId, "themaId");
  fuerAlle = pruefeWahr(fuerAlle, "fuerAlle");
  const fehlt = await grosseAktionFehlt();
  if (fehlt) return { ok: false, text: fehlt };
  const ich = await adminPflicht();
  if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(themaId)) return { ok: false, text: "Unbekannter Stoff." };
  await themaInfoSetzen(themaId, { fuerAlle });
  await protokollieren("info", "stoff", `${themaId} ${fuerAlle ? "für alle freigegeben" : "nicht mehr für alle"}`, wer(ich));
  revalidatePath("/admin/stoff");
  revalidatePath("/", "layout");
  return { ok: true, text: "Gespeichert." };
}

/* ---------- Stufen ---------- */

const stufeWert = gueltigeStufe;

export async function klasseStufeAendern(klasseId: number, stufe: number | null): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  klasseId = pruefeZahl(klasseId, "klasseId");
  stufe = pruefeZahlOderNull(stufe, "stufe");
  const ich = await adminPflicht();
  const s = stufeWert(stufe);
  if (s === undefined) return { ok: false, text: "Bitte 1. bis 8. Klasse wählen." };
  const [k] = await db.select({ name: klasse.name, schuleId: klasse.schuleId }).from(klasse).where(eq(klasse.id, klasseId));
  if (!k) return { ok: false, text: "Diese Klasse gibt es nicht mehr." };
  await klasseStufeSetzen(klasseId, s);
  await protokollieren("info", "klassen", `Klasse ${k.name}: Stufe ${s ?? "keine"}`, wer(ich), { schuleId: k.schuleId });
  revalidatePath("/", "layout");
  return { ok: true, text: "Gespeichert." };
}

/** Stufe (und „wofür“) für allgemeinen Stoff – auch für ein ganzes Fach auf einmal */
export async function stoffStufeSetzen(themaIds: string[], stufe: number | null): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  themaIds = pruefeTexte(themaIds, "themaIds");
  stufe = pruefeZahlOderNull(stufe, "stufe");
  const ich = await adminPflicht();
  const s = stufeWert(stufe);
  if (s === undefined) return { ok: false, text: "Bitte 1. bis 8. Klasse wählen." };
  const ids = themaIds.filter((t) => /^[a-z0-9-]+\/[a-z0-9-]+$/.test(t));
  for (const id of ids) await themaInfoSetzen(id, { stufe: s });
  await protokollieren("info", "stoff", `${ids.length === 1 ? ids[0] : `${ids.length} Themen`} → Stufe ${s ?? "keine"}`, wer(ich));
  revalidatePath("/", "layout");
  return { ok: true, text: "Gespeichert." };
}

/* ---------- Vorschläge von Lehrkräften ---------- */

export async function vorschlagEntscheiden(id: number, annehmen: boolean, antwort: string): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  annehmen = pruefeWahr(annehmen, "annehmen");
  antwort = pruefeText(antwort, "antwort");
  const ich = await adminPflicht();
  const r = annehmen ? await vorschlagAnnehmen(ich, id, antwort) : await vorschlagAblehnen(id, antwort);
  if (!r.ok) return r;
  await protokollieren("info", "stoff", `Vorschlag zu ${r.themaId} ${annehmen ? "angenommen und freigegeben" : "abgelehnt"}`, wer(ich), { zielId: r.vonId });
  revalidatePath("/", "layout");
  return { ok: true, text: annehmen ? "Übernommen – gilt jetzt für alle." : "Abgelehnt." };
}

/* ---------- Neues Fach (allgemein, ohne Thema) ---------- */

export async function fachNeuAktion(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(f);
  const ich = await adminPflicht();
  const name = String(f.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 40) return { ok: false, text: "Bitte einen Namen eingeben (2 bis 40 Zeichen)." };
  const faecher = await faecherLesen({ auchUnsichtbare: true, auchLeere: true });
  if (faecher.some((x) => x.name.toLowerCase() === name.toLowerCase())) return { ok: false, text: `Das Fach „${name}“ gibt es schon.` };
  let slug = slugAus(name);
  if (!slug || RESERVIERT.has(slug)) slug = `${slug || "fach"}-fach`;
  slug = freierSlug(slug, new Set(faecher.map((x) => x.slug)));
  await fachAnlegen(ich, slug, name);
  await protokollieren("info", "stoff", `Fach „${name}“ angelegt`, wer(ich));
  revalidatePath("/", "layout");
  return { ok: true, text: `„${name}“ ist angelegt.`, link: `/admin/faecher/${slug}` };
}

/* ---------- Anlegen im Admin („+ Neu“) ---------- */

/** Neues Thema als allgemeiner Stoff (gehört niemandem), gleich mit Klasse */
export async function themaNeuAktion(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(f);
  const ich = await adminPflicht();
  const fach = String(f.get("fach") ?? "");
  const titel = String(f.get("titel") ?? "").trim();
  const stufe = gueltigeStufe(Number(f.get("stufe")) || null);
  if (titel.length < 2 || titel.length > 120) return { ok: false, text: "Bitte einen Titel eingeben." };
  if (stufe === undefined) return { ok: false, text: "Bitte 1. bis 8. Klasse wählen." };
  const faecher = await faecherLesen({ auchUnsichtbare: true, auchLeere: true });
  const f0 = faecher.find((x) => x.slug === fach);
  if (!f0) return { ok: false, text: "Bitte ein Fach wählen." };
  const slug = freierSlug(slugAus(titel) || "thema", new Set(f0.themen.map((t) => t.slug)), RESERVIERT);
  await dbThemaAnlegen(ich, fach, slug, { titel, datum: heuteInWien(), beschreibung: "" });
  await themaInfoSetzen(`${fach}/${slug}`, { besitzerId: null, stufe });
  await protokollieren("info", "stoff", `Thema „${titel}“ in ${f0.name} angelegt`, wer(ich));
  revalidatePath("/", "layout");
  return { ok: true, text: `„${titel}“ ist angelegt.`, link: `/unterricht/stoff/thema/${fach}/${slug}` };
}

/** Neue Klasse – der Admin wird dabei nicht selbst Lehrkraft der Klasse */
export async function klasseNeuAktion(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(f);
  const ich = await adminPflicht();
  const name = String(f.get("name") ?? "").trim();
  const schuljahr = String(f.get("schuljahr") ?? "").trim().slice(0, 20);
  if (name.length < 1 || name.length > 40) return { ok: false, text: "Bitte einen Namen eingeben, z. B. 3a." };
  const da = await gleichnamigeKlasse(name, null);
  if (da) return { ok: true, text: `Die Klasse ${da.name} gibt es schon.`, link: `/admin/klassen/${da.id}` };
  const stufeEingabe = Number(f.get("stufe")) || null;
  const stufe = gueltigeStufe(stufeEingabe ?? stufeAusName(name));
  const id = await klasseOhneLehrkraftAnlegen(name, schuljahr, stufe ?? null);
  await protokollieren("info", "klassen", `Klasse ${name} angelegt`, wer(ich));
  revalidatePath("/", "layout");
  return { ok: true, text: `Klasse ${name} ist angelegt.`, link: `/admin/klassen/${id}` };
}

/** Neuer Kurs: Fach + Klasse + Lehrkraft (oder ohne) */
export async function kursNeuAktion(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(f);
  const ich = await adminPflicht();
  const fach = String(f.get("fach") ?? "");
  const klasseId = Number(f.get("klasse")) || 0;
  const lehrkraftId = String(f.get("lehrkraft") ?? "");
  const faecher = await faecherLesen({ auchUnsichtbare: true, auchLeere: true });
  if (!faecher.some((x) => x.slug === fach)) return { ok: false, text: "Bitte ein Fach wählen." };
  const [k] = await db.select({ id: klasse.id, name: klasse.name, schuleId: klasse.schuleId }).from(klasse).where(eq(klasse.id, klasseId));
  if (!k) return { ok: false, text: "Bitte eine Klasse wählen." };
  if (lehrkraftId) {
    const [u] = await db.select({ rolle: user.role }).from(user).where(eq(user.id, lehrkraftId));
    if (!u || (u.rolle !== "lehrkraft" && u.rolle !== "admin")) return { ok: false, text: "Das ist keine Lehrkraft." };
  }
  const id = await kursAnlegen(ich, { fach, name: "", klassenIds: [k.id], lehrkraftId: lehrkraftId || null, ohneLehrkraft: !lehrkraftId });
  await protokollieren("info", "klassen", `Kurs ${fach} ${k.name} angelegt`, wer(ich), { schuleId: k.schuleId, zielId: lehrkraftId || null });
  revalidatePath("/", "layout");
  return { ok: true, text: "Kurs ist angelegt.", link: `/admin/kurse/${id}` };
}

/* ---------- Stoff hochladen: KI baut Stoff ---------- */

const stoffBauSchema = z.object({
  // "" = die KI erkennt das Fach
  fach: z.string().regex(/^([a-z0-9][a-z0-9-]{0,40})?$/, "Dieses Fach gibt es nicht."),
  stufe: z.number().int().min(1).max(MAX_STUFE).nullable(),
  wofuer: z.string().trim().max(120, "„Wofür“: höchstens 120 Zeichen."),
  pruefungId: z.number().int().positive().nullable(),
  hinweis: z.string().trim().max(1000, "Hinweis: höchstens 1000 Zeichen."),
  materialIds: z.array(z.number().int().positive()).max(100, "Höchstens 100 Dateien auf einmal."),
  /** eingefügter Stoff als Text (wird zu einer .txt-Datei, zählt wie eine Datei) */
  text: z.string().max(EINGEFUEGT_MAX, `Text: höchstens ${EINGEFUEGT_MAX.toLocaleString("de-AT")} Zeichen.`).default(""),
  /** true = ohne Rückfragen gleich bauen; false = zuerst mit der KI klären */
  gleich: z.boolean().default(false),
});

export async function stoffBauStartenAktion(daten: unknown): Promise<Ergebnis> {
  const ich = await adminPflicht();
  const warten = bremse("stoffBau", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  const g = stoffBauSchema.safeParse(daten);
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const eingefuegt = g.data.text.trim();
  if (eingefuegt && eingefuegt.length < EINGEFUEGT_MIN) return { ok: false, text: `Der eingefügte Text ist zu kurz (mindestens ${EINGEFUEGT_MIN} Zeichen).` };
  if (!g.data.materialIds.length && !eingefuegt) return { ok: false, text: "Bitte zuerst Dateien hochladen oder Text einfügen." };
  if (!(await tutorEinstellungenLesen()).apiKeyVorhanden) return { ok: false, text: "Die KI ist noch nicht eingerichtet (System → KI)." };
  const grenzen = await stapelGrenzen(ich);
  if (g.data.materialIds.length + (eingefuegt ? 1 : 0) > grenzen.maxDateien) return { ok: false, text: `Höchstens ${grenzen.maxDateien} Dateien auf einmal.` };
  // Etappe 3: Stapel pro Monat laut Plan
  const zuViele = await stapelStartGrund(ich, grenzen);
  if (zuViele) return { ok: false, text: zuViele };
  const fach = g.data.fach || null;
  if (fach) {
    const faecher = await faecherLesen({ auchUnsichtbare: true, auchLeere: true });
    if (!faecher.some((f) => f.slug === fach)) return { ok: false, text: "Dieses Fach gibt es nicht." };
  }
  const meine = g.data.materialIds.length ? await db.select({ id: material.id }).from(material).where(and(inArray(material.id, g.data.materialIds), eq(material.besitzerId, ich.id))) : [];
  if (meine.length !== new Set(g.data.materialIds).size) return { ok: false, text: "Einige Dateien gibt es nicht mehr. Bitte neu hochladen." };
  let wofuer = g.data.wofuer;
  if (g.data.pruefungId) {
    const [p] = await db.select().from(pruefung).where(and(eq(pruefung.id, g.data.pruefungId), isNull(pruefung.nurFuer)));
    if (!p || (fach && p.fach !== fach)) return { ok: false, text: "Diese Prüfung passt nicht zum Fach." };
    if (!wofuer) wofuer = p.titel;
  }
  // eingefügter Text → eigene .txt-Datei im Stapel (erst jetzt, wenn alle Prüfungen durch sind)
  const materialIds = eingefuegt ? [...g.data.materialIds, await materialAusText(ich, { text: eingefuegt, themaId: null })] : g.data.materialIds;
  const { stufe, pruefungId, hinweis, gleich } = g.data;
  const id = await stoffBauStarten(ich, { fach, stufe, wofuer, pruefungId, hinweis, materialIds, gleich });
  await protokollieren("info", "ki", `Stoff-Bau #${id} gestartet (${fach ?? "Fach erkennt die KI"}, ${materialIds.length} Dateien${eingefuegt ? ", davon 1 eingefügter Text" : ""})`, wer(ich));
  revalidatePath("/admin/hochladen");
  return {
    ok: true,
    text: g.data.gleich
      ? "Läuft. Die KI liest jetzt das Material – das dauert ein paar Minuten."
      : "Die KI liest jetzt das Material und meldet sich unten mit ihrem Vorschlag und Rückfragen.",
  };
}

/** Gespräch mit der KI vor dem Bauen: antworten, „Jetzt bauen“ oder abbrechen */
export async function stoffBauChatAktion(id: number, was: "antworten" | "bauen" | "abbrechen", text?: string): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  was = pruefeAuswahl(was, ["antworten", "bauen", "abbrechen"] as const, "was");
  const antwort = pruefeTextOderNull(text ?? null, "text", 2000) ?? "";
  const ich = await adminPflicht();
  if (was !== "abbrechen") {
    const warten = bremse(was === "antworten" ? "stoffBauChat" : "stoffBau", ich.id);
    if (warten) return { ok: false, text: warteText(warten) };
  }
  const r = was === "antworten" ? await stoffBauAntworten(ich, id, antwort) : was === "bauen" ? await stoffBauBauen(ich, id) : await stoffBauAbbrechen(ich, id);
  revalidatePath("/admin/hochladen");
  return r;
}

export async function stoffBauEntscheiden(id: number, uebernehmen: boolean): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  uebernehmen = pruefeWahr(uebernehmen, "uebernehmen");
  const ich = await adminPflicht();
  const r = uebernehmen ? await stoffBauUebernehmen(ich, id) : await stoffBauVerwerfen(ich, id);
  revalidatePath("/", "layout");
  return r;
}

/** Ein Thema eines Stapels: freigeben, verwerfen oder mit Hinweis nochmal bauen */
export async function stoffBauThemaAktion(
  id: number,
  themaId: string,
  was: "freigeben" | "verwerfen" | "nochmal",
  opt?: { kursId?: number | null; hinweis?: string },
): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  id = pruefeZahl(id, "id");
  themaId = pruefeText(themaId, "themaId", 200);
  was = pruefeAuswahl(was, ["freigeben", "verwerfen", "nochmal"] as const, "was");
  const hinweis = pruefeTextOderNull(opt?.hinweis ?? null, "hinweis", 1000) ?? "";
  const ich = await adminPflicht();
  if (was === "nochmal") {
    const warten = bremse("stoffBau", ich.id);
    if (warten) return { ok: false, text: warteText(warten) };
  }
  const r =
    was === "freigeben"
      ? await stoffBauThemaFreigeben(ich, id, themaId)
      : was === "verwerfen"
        ? await stoffBauThemaVerwerfen(ich, id, themaId)
        : await stoffBauThemaNochmal(ich, id, themaId, hinweis);
  revalidatePath("/", "layout");
  return r;
}

/* ---------- Erinnerungen ---------- */

export async function erinnerungenSpeichernAktion(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(f);
  const ich = await adminPflicht();
  const e = { pruefung: f.get("pruefung") === "ja", abgabe: f.get("abgabe") === "ja", lehrkraft: f.get("lehrkraft") === "ja", mitteilung: f.get("mitteilung") === "ja", plan: f.get("plan") === "ja" };
  await erinnerungEinstellungenSpeichern(e);
  await protokollieren("info", "mail", `Erinnerungen: Prüfungen ${e.pruefung ? "an" : "aus"}, Abgaben ${e.abgabe ? "an" : "aus"}, Lehrkräfte ${e.lehrkraft ? "an" : "aus"}`, wer(ich));
  revalidatePath("/admin", "layout");
  return { ok: true, text: "Gespeichert." };
}

/** Fällige Erinnerungen sofort verschicken (auch außerhalb von 7–20 Uhr) */
export async function erinnerungenJetztAktion(): Promise<Ergebnis> {
  await adminPflicht();
  const r = await erinnerungenVerschicken({ immer: true });
  const summe = r.schueler + r.abgaben + r.lehrkraefte + r.admin;
  return {
    ok: true,
    text: summe
      ? `Verschickt: ${r.schueler} Prüfungs- und ${r.abgaben} Abgabe-Erinnerungen an Schüler, ${r.lehrkraefte} an Lehrkräfte, ${r.admin} an dich.`
      : "Gerade ist nichts fällig (oder schon verschickt).",
  };
}

/* ---------- Monatsbericht ---------- */

export async function monatsberichtSpeichernAktion(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  pruefeFormular(f);
  const ich = await adminPflicht();
  const an = f.get("an") === "ja";
  await monatsberichtSchalten(an);
  await protokollieren("info", "mail", `Monatsbericht ${an ? "an" : "aus"}`, wer(ich));
  revalidatePath("/admin", "layout");
  return { ok: true, text: "Gespeichert." };
}

/** Bericht über den letzten Monat sofort an die Admin-Adresse schicken (zum Ansehen) */
export async function monatsberichtVorschauAktion(): Promise<Ergebnis> {
  const ich = await adminPflicht();
  const warten = bremse("monatsbericht", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  try {
    return await monatsberichtSenden(vormonat());
  } catch (e) {
    return { ok: false, text: sichererFehlerText(e, "monatsbericht") };
  }
}

/* ---------- Als Nutzer ansehen (nur lesen) ---------- */

export async function alsNutzerAnsehen(userId: string): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  userId = pruefeText(userId, "userId");
  const fehlt = await grosseAktionFehlt();
  if (fehlt) return { ok: false, text: fehlt };
  const ich = await adminPflicht();
  const [u] = await db.select({ name: user.username, rolle: user.role }).from(user).where(eq(user.id, userId));
  if (!u) return { ok: false, text: "Diese Person gibt es nicht." };
  if (u.rolle === "admin") return { ok: false, text: "Admins kann man nicht ansehen." };
  try {
    await auth.api.impersonateUser({ body: { userId }, headers: await headers() });
  } catch (e) {
    return { ok: false, text: `Geht nicht: ${fehlerText(e)}` };
  }
  // Hinweis für proxy.ts: solange gesetzt, wird alles abgelehnt, was etwas ändert
  (await cookies()).set("prepped_ansicht", "1", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 30 * 60 });
  // läuft für diese Person eine Notfall-Einsicht aus dem HQ (lib/hq/einsicht.ts)? Dann steht ihre Nummer im Protokoll
  const einsicht = await einsichtAktiv(userId);
  await protokollieren("warnung", "konten", `Admin sieht Prepped als ${u.name} an (nur lesen, 30 Minuten)${einsicht ? ` · Notfall-Einsicht #${einsicht.id} aus dem HQ` : ""}`, wer(ich), { zielId: userId });
  redirect("/");
}

/* ---------- Banner für alle ---------- */

export async function bannerSpeichernAktion(_v: Ergebnis | null, f: FormData): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(f);
  const ich = await adminPflicht();
  const text = String(f.get("text") ?? "").trim().slice(0, 300);
  const art = f.get("art") === "warnung" ? "warnung" : "info";
  const bis = String(f.get("bis") ?? "");
  await bannerSpeichern({ text, art, bis: /^\d{4}-\d{2}-\d{2}$/.test(bis) ? bis : null });
  await protokollieren("info", "einstellungen", text ? `Banner gesetzt: „${text}“` : "Banner entfernt", wer(ich));
  revalidatePath("/", "layout");
  return { ok: true, text: text ? "Banner ist sichtbar." : "Banner entfernt." };
}

/* ---------- System ---------- */

export async function funktionstestAktion() {
  const ich = await adminPflicht();
  const ergebnis = await funktionstest();
  const fehler = ergebnis.filter((p) => p.ok === false);
  await protokollieren(fehler.length ? "warnung" : "info", "system", `Funktionstest: ${fehler.length ? `${fehler.length} Fehler (${fehler.map((f) => f.name).join(", ")})` : "alles in Ordnung"}`, wer(ich));
  return ergebnis;
}

export async function leistungAktion() {
  await adminPflicht();
  return leistungMessen();
}

export async function backupAnfordernAktion(): Promise<Ergebnis> {
  const ich = await adminPflicht();
  await backupAnfordern();
  await protokollieren("info", "system", "Backup angefordert", wer(ich));
  revalidatePath("/admin/system");
  return { ok: true, text: "Angefordert. Der Server macht das Backup in den nächsten 2 Minuten (wenn das automatische Update eingerichtet ist)." };
}

const aufhebenSchema = z.object({
  dbTage: z.coerce.number().int().min(1, "Mindestens 1 Tag").max(365, "Höchstens 365 Tage"),
  dateien: z.enum(DATEIEN_ARTEN, "Bitte eine Auswahl treffen"),
});
const DATEIEN_TEXT = { auto: "automatisch", "0": "keine Kopie", "1": "eine Kopie", "3": "drei Kopien" } as const;

/** Wie lange Datenbank-Backups und wie viele Kopien der Dateien hier am Server bleiben (scripts/backup.sh) */
export async function backupAufhebenAktion(_v: Ergebnis | null, fd: FormData): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(fd);
  const fehlt = await grosseAktionFehlt();
  if (fehlt) return { ok: false, text: fehlt };
  const ich = await adminPflicht();
  const p = aufhebenSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { ok: false, text: p.error.issues[0].message };
  await backupAufhebenSpeichern(p.data);
  await protokollieren("info", "system", `Backups aufheben: Datenbank ${p.data.dbTage} Tage, Dateien ${DATEIEN_TEXT[p.data.dateien]}`, wer(ich));
  revalidatePath("/admin/system");
  return { ok: true, text: "Gespeichert. Gilt ab dem nächsten Backup (heute Nacht oder mit „Backup jetzt machen“)." };
}

/* ---------- E-Mail-Bestätigung (Admin) ---------- */

/** Bestätigungs-Mail für eine Person nochmal schicken */
export async function bestaetigungSchicken(userId: string): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  userId = pruefeText(userId, "userId");
  const ich = await adminPflicht();
  const [u] = await db.select({ email: user.email, name: user.username }).from(user).where(eq(user.id, userId));
  if (!u || istPlatzhalterEmail(u.email)) return { ok: false, text: "Diese Person hat keine E-Mail-Adresse." };
  if (!(await mailBereit())) return { ok: false, text: "E-Mail ist nicht eingerichtet (Admin → System → E-Mail)." };
  await auth.api.sendVerificationEmail({ body: { email: u.email } });
  await protokollieren("info", "konten", `Bestätigungs-Mail an ${u.name} geschickt`, wer(ich), { zielId: userId });
  return { ok: true, text: `Mail an ${u.email} ist unterwegs.` };
}

/** E-Mail-Adresse von Hand als bestätigt markieren (z. B. wenn die Lehrkraft die Adresse kennt) */
export async function emailAlsBestaetigt(userId: string): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  userId = pruefeText(userId, "userId");
  const ich = await adminPflicht();
  const [u] = await db.update(user).set({ emailVerified: true }).where(eq(user.id, userId)).returning({ name: user.username });
  if (!u) return { ok: false, text: "Diese Person gibt es nicht." };
  await protokollieren("info", "konten", `E-Mail von ${u.name} von Hand als bestätigt markiert`, wer(ich), { zielId: userId });
  revalidatePath("/admin/nutzer");
  return { ok: true, text: "Als bestätigt markiert." };
}

export async function backupDownloadAktion(): Promise<Ergebnis> {
  const fehlt = await grosseAktionFehlt();
  if (fehlt) return { ok: false, text: fehlt };
  const ich = await adminPflicht();
  await backupDownloadAnfordern();
  await protokollieren("info", "system", "Datenbank-Sicherung zum Herunterladen angefordert", wer(ich));
  revalidatePath("/admin/system");
  return { ok: true, text: "Angefordert. In 2–3 Minuten erscheint hier der Download (Seite neu laden)." };
}

/* ---------- Backup auf einen zweiten Server (SSH) ---------- */

const zielSchema = z.object({
  host: z
    .string()
    .trim()
    .toLowerCase()
    .regex(ZIEL_REGELN.host, "Adresse: nur Name (server.example.at) oder IP (203.0.113.5), ohne https:// und ohne Leerzeichen."),
  port: z.coerce.number().int().min(1, "Port 1–65535").max(65535, "Port 1–65535"),
  nutzer: z.string().trim().regex(ZIEL_REGELN.nutzer, "Benutzername: kleine Buchstaben, Ziffern, _ . - (z. B. ubuntu)."),
  ordner: z
    .string()
    .trim()
    .regex(ZIEL_REGELN.ordner, "Ordner: nur Buchstaben, Ziffern und . _ / ~ - (ohne Leerzeichen und Umlaute).")
    .refine((o) => !o.split("/").includes(".."), "Ordner: ohne „..“"),
  behalten: z.coerce.number().int().min(1, "Mindestens 1 Backup behalten").max(365, "Höchstens 365"),
});

export async function backupZielSpeichernAktion(_v: Ergebnis | null, fd: FormData): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(fd);
  const fehlt = await grosseAktionFehlt();
  if (fehlt) return { ok: false, text: fehlt };
  const ich = await adminPflicht();
  const p = zielSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { ok: false, text: p.error.issues[0].message };
  const aktiv = fd.get("aktiv") === "ja";
  const verschluesselt = fd.get("verschluesselt") === "ja";
  const vorher = await backupZielLesen();
  await backupZielSpeichern({ ...p.data, aktiv, verschluesselt });
  const neu = vorher.host !== p.data.host || vorher.port !== p.data.port || vorher.nutzer !== p.data.nutzer || vorher.ordner !== p.data.ordner;
  if (aktiv) await backupZielTestAnfordern();
  await protokollieren("info", "system", `Backup-Ziel ${aktiv ? "eingeschaltet" : "ausgeschaltet"}: ${p.data.nutzer}@${p.data.host}:${p.data.ordner}`, wer(ich));
  revalidatePath("/admin/system");
  return {
    ok: true,
    text: aktiv
      ? `Gespeichert. In 2–3 Minuten steht unten, ob die Verbindung klappt${neu ? " – danach wird gleich das neueste Backup übertragen" : ""}.`
      : "Gespeichert (ausgeschaltet).",
  };
}

export async function backupZielTestAktion(neuKennenlernen: boolean): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  neuKennenlernen = pruefeWahr(neuKennenlernen, "neuKennenlernen");
  // einen neuen Zielserver „kennenlernen“ (Schlüssel vertrauen) ist eine große Aktion (lib/grosse-aktion.ts)
  if (neuKennenlernen) {
    const fehlt = await grosseAktionFehlt();
    if (fehlt) return { ok: false, text: fehlt };
  }
  const ich = await adminPflicht();
  const z = await backupZielLesen();
  if (!z.aktiv) return { ok: false, text: "Erst einschalten und speichern." };
  await backupZielTestAnfordern(neuKennenlernen);
  await protokollieren(neuKennenlernen ? "warnung" : "info", "system", neuKennenlernen ? `Backup-Zielserver ${z.host} neu kennengelernt` : "Backup-Ziel: Verbindungstest angefordert", wer(ich));
  revalidatePath("/admin/system");
  return { ok: true, text: "Angefordert – das Ergebnis steht in 2–3 Minuten hier (Seite neu laden)." };
}

/* ---------- Podcasts (Sprachausgabe mit ElevenLabs) ---------- */

const STIMM_ID = /^[A-Za-z0-9]{8,64}$/;
const stimmeSchema = z.object({
  aktiv: z.boolean(),
  modell: z.enum(STIMM_MODELLE.map((m) => m.id) as [string, ...string[]]),
  stimmeA: z.union([z.literal(""), z.string().regex(STIMM_ID, "Bitte eine Stimme auswählen.")]),
  stimmeAName: z.string().trim().max(80),
  stimmeB: z.union([z.literal(""), z.string().regex(STIMM_ID, "Bitte eine Stimme auswählen.")]),
  stimmeBName: z.string().trim().max(80),
  preisProTausend: z.coerce.number().min(0, "Preis: 0 bis 5 $.").max(5, "Preis: 0 bis 5 $."),
  ausdruck: z.enum(Object.keys(AUSDRUCK) as [Ausdruck, ...Ausdruck[]]),
});

/** Podcasts: ElevenLabs-Key (verschlüsselt; leeres Feld = bleibt), Stimmen, Modell, Preis */
export async function stimmeSpeichern(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const g = stimmeSchema.safeParse({
    aktiv: formular.get("aktiv") === "ja",
    modell: formular.get("modell"),
    stimmeA: formular.get("stimmeA") ?? "",
    stimmeAName: formular.get("stimmeAName") ?? "",
    stimmeB: formular.get("stimmeB") ?? "",
    stimmeBName: formular.get("stimmeBName") ?? "",
    preisProTausend: String(formular.get("preisProTausend") ?? "0.2").replace(",", "."),
    ausdruck: formular.get("ausdruck") ?? "natuerlich",
  });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const key = String(formular.get("apiKey") ?? "").trim();
  if (key && !/^[A-Za-z0-9_\-]{20,120}$/.test(key)) return { ok: false, text: "Das sieht nicht wie ein ElevenLabs-API-Key aus." };
  const loeschen = formular.get("keyLoeschen") === "ja";
  // neuer oder gelöschter API-Key = große Aktion (Pflicht-2FA, lib/grosse-aktion.ts)
  if (key || loeschen) {
    const fehlt = await grosseAktionFehlt();
    if (fehlt) return { ok: false, text: fehlt };
  }
  if (g.data.aktiv && (!g.data.stimmeA || !g.data.stimmeB)) return { ok: false, text: "Zum Einschalten bitte beide Stimmen auswählen." };
  await stimmEinstellungenSpeichern(g.data, loeschen ? "" : key ? key : null);
  await protokollieren("info", "ki", `Podcast-Einstellungen gespeichert (${g.data.aktiv ? "an" : "aus"}, ${g.data.modell}${key ? ", neuer Key" : ""}${loeschen ? ", Key gelöscht" : ""})`, wer(ich));
  revalidatePath("/admin", "layout");
  return { ok: true, text: "Gespeichert." };
}

/** Probe-Gespräch mit den gewählten (noch nicht gespeicherten) Stimmen – zum Vergleichen, kostet ein paar Cent */
const PROBE = [
  { s: "A", t: "[warmly] Hallo! Heute geht's um Brüche – und keine Sorge, das ist leichter, als es klingt." },
  { s: "B", t: "[curious] Echt? Ich verwechsle immer Zähler und Nenner …" },
  { s: "A", t: "[laughs] Das geht vielen so. Merk dir einfach: Der Nenner nennt, in wie viele Teile du teilst." },
] as const;

export async function stimmeProbe(d: { modell: string; ausdruck: string; stimmeA: string; stimmeB: string }): Promise<{ ok: boolean; text: string; audio?: string }> {
  const ich = await adminPflicht();
  const g = z
    .object({ modell: stimmeSchema.shape.modell, ausdruck: stimmeSchema.shape.ausdruck, stimmeA: z.string().regex(STIMM_ID), stimmeB: z.string().regex(STIMM_ID) })
    .safeParse(d);
  if (!g.success) return { ok: false, text: "Bitte zuerst beide Stimmen auswählen." };
  if (!(await stimmEinstellungenLesen()).keyVorhanden) return { ok: false, text: "Bitte zuerst den ElevenLabs-Key speichern." };
  const warten = bremse("stimmprobe", ich.id);
  if (warten) return { ok: false, text: warteText(warten) };
  try {
    const ueber = { modell: g.data.modell, ausdruck: g.data.ausdruck };
    const stimme = (s: "A" | "B") => (s === "A" ? g.data.stimmeA : g.data.stimmeB);
    let mp3: Buffer;
    if (istDialogModell(g.data.modell)) {
      mp3 = (await dialogSprechen(PROBE.map((z) => ({ text: z.t, stimme: stimme(z.s) })), [], ueber)).mp3;
    } else {
      // ältere Modelle kennen keine Audio-Tags – Zeile für Zeile, ohne Tags
      const teile: Buffer[] = [];
      for (const z of PROBE) teile.push(mp3Saeubern(await sprechen(z.t.replace(/\[[^\]]*\]\s*/g, ""), stimme(z.s), "", "", ueber)).daten);
      mp3 = Buffer.concat(teile);
    }
    return { ok: true, text: "So klingt es.", audio: `data:audio/mpeg;base64,${mp3.toString("base64")}` };
  } catch (e) {
    return { ok: false, text: e instanceof NutzerFehler ? e.message : sichererFehlerText(e, "stimmprobe") };
  }
}

/** Stimmen aus dem ElevenLabs-Konto laden (mit dem eingegebenen oder dem gespeicherten Key) */
export async function stimmenAbrufen(probeKey: string): Promise<{ ok: boolean; text: string; stimmen?: Stimme[] }> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  probeKey = pruefeText(probeKey, "probeKey", 200).trim();
  await adminPflicht();
  if (probeKey && !/^[A-Za-z0-9_\-]{20,120}$/.test(probeKey)) return { ok: false, text: "Das sieht nicht wie ein ElevenLabs-API-Key aus." };
  try {
    const stimmen = await stimmenLaden(probeKey || undefined);
    return { ok: true, text: `${stimmen.length} Stimmen gefunden.`, stimmen };
  } catch (e) {
    return { ok: false, text: e instanceof Error && /Key|antwortet/.test(e.message) ? e.message : sichererFehlerText(e, "stimmen") };
  }
}

/* ------------------------------ Material & Videos ------------------------------ */

const materialKonfigSchema = z.object({
  videoMaxMb: z.coerce.number().int("Bitte eine ganze Zahl (MB).").min(VIDEO_MB.min, `Videos: mindestens ${VIDEO_MB.min} MB.`).max(VIDEO_MB.max, `Videos: höchstens ${VIDEO_MB.max} MB.`),
  mbSchueler: z.coerce.number().int("Bitte eine ganze Zahl (MB).").min(DATEI_MB.min, `Dateien (Schüler): mindestens ${DATEI_MB.min} MB.`).max(DATEI_MB.max, `Dateien (Schüler): höchstens ${DATEI_MB.max} MB.`),
  mbLehrkraft: z.coerce.number().int("Bitte eine ganze Zahl (MB).").min(DATEI_MB.min, `Dateien (Lehrkräfte): mindestens ${DATEI_MB.min} MB.`).max(DATEI_MB.max, `Dateien (Lehrkräfte): höchstens ${DATEI_MB.max} MB.`),
  transkript: z.boolean(),
  sprache: z.enum(STT_SPRACHEN.map((s) => s.id) as [string, ...string[]]),
  modell: z.enum(STT_MODELLE.map((m) => m.id) as [string, ...string[]]),
  preisProStunde: z.coerce.number().min(0, "Preis ungültig.").max(20, "Preis ungültig."),
  verkleinernVideo: z.enum(VERKLEINERN_VIDEO, "Bitte eine Auswahl für Videos treffen."),
  verkleinernBilder: z.boolean(),
  verkleinernPdf: z.boolean(),
  maxSeiten: z.coerce.number().int("Bitte eine ganze Zahl (Seiten).").min(MAX_SEITEN.min, `Seiten: mindestens ${MAX_SEITEN.min}.`).max(MAX_SEITEN.max, `Seiten: höchstens ${MAX_SEITEN.max}.`),
});

/** Admin → System → Material & Videos: Video-Grenze und automatische Transkription */
export async function materialKonfigSpeichern(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  pruefeFormular(formular);
  const ich = await adminPflicht();
  const g = materialKonfigSchema.safeParse({
    videoMaxMb: formular.get("videoMaxMb"),
    mbSchueler: formular.get("mbSchueler") ?? DATEI_MB.schueler,
    mbLehrkraft: formular.get("mbLehrkraft") ?? DATEI_MB.lehrkraft,
    transkript: formular.get("transkript") === "ja",
    sprache: formular.get("sprache"),
    modell: formular.get("modell"),
    preisProStunde: String(formular.get("preisProStunde") ?? "0.2").replace(",", "."),
    verkleinernVideo: formular.get("verkleinernVideo") ?? "720",
    verkleinernBilder: formular.get("verkleinernBilder") === "ja",
    verkleinernPdf: formular.get("verkleinernPdf") === "ja",
    maxSeiten: formular.get("maxSeiten") ?? MAX_SEITEN.standard,
  });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  await materialEinstellungenSpeichern(g.data);
  await protokollieren("info", "einstellungen", `Material & Videos: Videos bis ${g.data.videoMaxMb} MB, Dateien bis ${g.data.mbSchueler} MB (Schüler) / ${g.data.mbLehrkraft} MB (Lehrkräfte), Transkription ${g.data.transkript ? `an (${g.data.sprache}, ${g.data.modell})` : "aus"}, Videos verkleinern ${g.data.verkleinernVideo === "aus" ? "aus" : `auf ${g.data.verkleinernVideo}p`}, Fotos verkleinern ${g.data.verkleinernBilder ? "an" : "aus"}, PDFs verkleinern ${g.data.verkleinernPdf ? "an" : "aus"}`, wer(ich));
  revalidatePath("/admin", "layout");
  return { ok: true, text: "Gespeichert." };
}

/** Admin → Material & Videos: alles, was noch nicht verkleinert ist, jetzt verkleinern (im Hintergrund, eins nach dem anderen) */
export async function allesVerkleinernAktion(): Promise<Ergebnis> {
  const ich = await adminPflicht();
  const n = await allesVerkleinern();
  await protokollieren("info", "einstellungen", `Mediathek: ${n} Dateien zum Verkleinern eingereiht`, wer(ich));
  revalidatePath("/admin/material");
  return {
    ok: true,
    text: n
      ? `${n} ${n === 1 ? "Datei wird" : "Dateien werden"} im Hintergrund verkleinert – eine nach der anderen. Den Stand siehst du in der Mediathek.`
      : "Es gibt nichts mehr zu verkleinern.",
  };
}

/** Admin → Server → Hintergrund: gescheiterten Job nochmal starten */
export async function jobNochmalAktion(id: number): Promise<Ergebnis> {
  id = pruefeZahl(id, "id");
  const ich = await adminPflicht();
  if (!(await jobNochmal(id))) return { ok: false, text: "Dieser Job lässt sich nicht nochmal starten." };
  await protokollieren("info", "system", `Hintergrund-Job #${id} nochmal gestartet`, wer(ich));
  revalidatePath("/admin/jobs");
  return { ok: true, text: "Wird nochmal versucht." };
}

/** Admin → Server → Hintergrund: wartenden Job abbrechen */
export async function jobAbbrechenAktion(id: number): Promise<Ergebnis> {
  id = pruefeZahl(id, "id");
  const ich = await adminPflicht();
  if (!(await jobAbbrechen(id))) return { ok: false, text: "Nur wartende Jobs lassen sich abbrechen." };
  await protokollieren("info", "system", `Hintergrund-Job #${id} abgebrochen`, wer(ich));
  revalidatePath("/admin/jobs");
  return { ok: true, text: "Abgebrochen." };
}

/** Admin → Personen: Zwei-Faktor-Anmeldung einer Person ausschalten (Handy verloren, keine Ersatzcodes) */
export async function zweiFaktorZuruecksetzenAktion(userId: string): Promise<Ergebnis> {
  userId = pruefeText(userId, "userId");
  try {
    const ich = await nichtIchSelbst(userId);
    const name = await nameVon(userId);
    await zweiFaktorZuruecksetzen(userId);
    // alle Sitzungen beenden – wer den Account gerade benutzt, muss sich neu anmelden
    await db.delete(session).where(eq(session.userId, userId));
    await protokollieren("warnung", "konten", `${name}: Zwei-Faktor-Anmeldung vom Admin zurückgesetzt`, wer(ich), { zielId: userId });
    revalidatePath("/admin/nutzer");
    return { ok: true, text: "Zurückgesetzt. Die Person meldet sich jetzt nur mit dem Passwort an und kann es neu einrichten." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

/** Admin → Personen: alle Passkeys einer Person entfernen (Gerät verloren oder gestohlen) */
export async function passkeysEntfernenAktion(userId: string): Promise<Ergebnis> {
  userId = pruefeText(userId, "userId");
  try {
    const ich = await nichtIchSelbst(userId);
    const name = await nameVon(userId);
    const anzahl = await passkeysEntfernen(userId);
    // alle Sitzungen beenden – wer mit dem verlorenen Gerät angemeldet ist, fliegt raus
    await db.delete(session).where(eq(session.userId, userId));
    await protokollieren("warnung", "konten", `${name}: alle Passkeys vom Admin entfernt (${anzahl})`, wer(ich), { zielId: userId });
    revalidatePath("/admin/nutzer");
    return { ok: true, text: anzahl ? `${anzahl === 1 ? "1 Passkey" : `${anzahl} Passkeys`} entfernt. Die Person meldet sich jetzt mit dem Passwort an.` : "Die Person hatte keine Passkeys." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}
