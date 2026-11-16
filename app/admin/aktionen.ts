"use server";
/**
 * Server-Funktionen für den Admin-Bereich.
 * JEDE Funktion prüft zuerst mit adminPflicht(), dass wirklich der Admin sie aufruft.
 */
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { pruefung, themaSichtbarkeit, wunsch } from "@/lib/db/schema";
import { ANFRAGE_STATUS, anfrageLoeschen, anfrageStatusSetzen } from "@/lib/anfragen";
import { datenAufraeumen } from "@/lib/aufraeumen";
import { betreiberSpeichern } from "@/lib/rechtliches";
import {
  bonusHeuteGeben,
  CHAT_AUFBEWAHRUNG_MAX,
  CHAT_AUFBEWAHRUNG_MIN,
  chatAufbewahrungSetzen,
  eigenesLimitSetzen,
  klassenCodeSetzen,
  tageslimitSetzen,
} from "@/lib/einstellungen";
import { faecherLesen } from "@/lib/inhalte";
import { pruefungSchema } from "@/lib/pruefungen";
import { einladungAnlegen, einladungLoeschen, einladungPfad, einladungWiderrufen } from "@/lib/einladungen";
import { EREIGNISSE, type Ereignis, mailEinstellungenLesen, mailEinstellungenSpeichern, mailSenden, seitenUrl } from "@/lib/mail";
import { lesbaresPasswort } from "@/lib/passwort";
import { adminPflicht } from "@/lib/session";

export type Ergebnis = { ok: boolean; text: string; passwort?: string };

async function nichtIchSelbst(userId: string) {
  const ich = await adminPflicht();
  if (ich.id === userId) throw new Error("Das geht nicht mit deinem eigenen Account.");
}

function fehlerText(e: unknown) {
  return e instanceof Error ? e.message : "Unbekannter Fehler";
}

export async function nutzerSperren(userId: string): Promise<Ergebnis> {
  try {
    await nichtIchSelbst(userId);
    // banUser meldet den Nutzer auch sofort auf allen Geräten ab
    await auth.api.banUser({ body: { userId, banReason: "vom Admin gesperrt" }, headers: await headers() });
    revalidatePath("/admin/nutzer");
    return { ok: true, text: "Gesperrt." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

export async function nutzerEntsperren(userId: string): Promise<Ergebnis> {
  try {
    await adminPflicht();
    await auth.api.unbanUser({ body: { userId }, headers: await headers() });
    revalidatePath("/admin/nutzer");
    return { ok: true, text: "Entsperrt." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

export async function nutzerLoeschen(userId: string): Promise<Ergebnis> {
  try {
    await nichtIchSelbst(userId);
    // Seitenaufrufe und Tutor-Fragen bleiben (ohne Namen) für die Gesamtstatistik erhalten.
    await auth.api.removeUser({ body: { userId }, headers: await headers() });
    revalidatePath("/admin/nutzer");
    return { ok: true, text: "Gelöscht." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

/** Rolle ändern: mitglied (Schüler), lehrkraft (darf Klassen und Abgaben verwalten) oder admin. */
export async function rolleSetzen(userId: string, rolle: string): Promise<Ergebnis> {
  try {
    await nichtIchSelbst(userId);
    const r = z.enum(["mitglied", "lehrkraft", "admin"]).parse(rolle);
    await auth.api.setRole({ body: { userId, role: r }, headers: await headers() });
    revalidatePath("/admin/nutzer");
    return { ok: true, text: "Rolle geändert." };
  } catch (e) {
    return { ok: false, text: fehlerText(e) };
  }
}

export async function passwortZuruecksetzen(userId: string): Promise<Ergebnis> {
  try {
    await adminPflicht();
    const passwort = lesbaresPasswort();
    const h = await headers();
    await auth.api.setUserPassword({ body: { userId, newPassword: passwort }, headers: h });
    // alte Sessions beenden, damit sich wirklich nur noch mit dem neuen Passwort einloggen lässt
    await auth.api.revokeUserSessions({ body: { userId }, headers: h });
    return { ok: true, text: "Neues Passwort (nur jetzt sichtbar!):", passwort };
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
  await adminPflicht();
  const geprueft = codeSchema.safeParse(formular.get("klassenCode"));
  if (!geprueft.success) return { ok: false, text: geprueft.error.issues[0].message };
  await klassenCodeSetzen(geprueft.data);
  revalidatePath("/admin/einstellungen");
  return { ok: true, text: "Klassen-Code gespeichert. Ab jetzt gilt nur noch der neue Code." };
}

export async function tageslimitSpeichern(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  await adminPflicht();
  const geprueft = z.coerce.number().int().min(0).max(1000).safeParse(formular.get("tageslimit"));
  if (!geprueft.success) return { ok: false, text: "Bitte eine ganze Zahl von 0 bis 1000 eingeben." };
  await tageslimitSetzen(geprueft.data);
  revalidatePath("/admin/einstellungen");
  return { ok: true, text: `Tageslimit ist jetzt ${geprueft.data} Fragen pro Person.` };
}

/** Löschfrist der Tutor-Chats; alte Gespräche werden gleich danach gelöscht. */
export async function chatAufbewahrungSpeichern(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  await adminPflicht();
  const geprueft = z.coerce.number().int().min(CHAT_AUFBEWAHRUNG_MIN).max(CHAT_AUFBEWAHRUNG_MAX).safeParse(formular.get("chattage"));
  if (!geprueft.success) return { ok: false, text: `Bitte eine ganze Zahl von ${CHAT_AUFBEWAHRUNG_MIN} bis ${CHAT_AUFBEWAHRUNG_MAX} eingeben.` };
  await chatAufbewahrungSetzen(geprueft.data);
  await datenAufraeumen();
  revalidatePath("/admin/einstellungen");
  return { ok: true, text: `Tutor-Chats werden jetzt ${geprueft.data} Tage nach der letzten Nachricht gelöscht.` };
}

/** Eigenes Tutor-Tageslimit für eine Person (null = Klassen-Standard). */
export async function eigenesLimitSpeichern(userId: string, limit: number | null): Promise<Ergebnis> {
  await adminPflicht();
  const geprueft = z.number().int().min(0).max(1000).nullable().safeParse(limit);
  if (!geprueft.success) return { ok: false, text: "Bitte eine ganze Zahl von 0 bis 1000 eingeben." };
  await eigenesLimitSetzen(userId, geprueft.data);
  revalidatePath("/admin/nutzer");
  return { ok: true, text: geprueft.data === null ? "Gilt wieder der Klassen-Standard." : `Eigenes Limit: ${geprueft.data} Fragen pro Tag.` };
}

/** Extra-Fragen nur für heute (0 = Bonus von heute zurücknehmen). */
export async function bonusGeben(userId: string, anzahl: number): Promise<Ergebnis> {
  await adminPflicht();
  const geprueft = z.number().int().min(0).max(1000).safeParse(anzahl);
  if (!geprueft.success) return { ok: false, text: "Ungültige Anzahl." };
  const neu = await bonusHeuteGeben(userId, geprueft.data);
  revalidatePath("/admin/nutzer");
  return { ok: true, text: neu === 0 ? "Extra-Fragen für heute zurückgenommen." : `Heute ${neu} Extra-Fragen.` };
}

/** Schalter für ein Thema oder einen Bereich. true/false setzt ihn, null löscht ihn (dann gilt wieder die Datei). */
export async function themaSichtbarSetzen(themaId: string, sichtbar: boolean | null): Promise<void> {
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
  await adminPflicht();
  const fach = String(formular.get("fach") ?? "");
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
  if (Number.isInteger(id) && id > 0) {
    const geaendert = await db.update(pruefung).set(werte).where(eq(pruefung.id, id)).returning({ id: pruefung.id });
    if (geaendert.length === 0) return { ok: false, text: "Diese Prüfung gibt es nicht mehr." };
  } else {
    await db.insert(pruefung).values(werte);
  }
  revalidatePath("/", "layout");
  return { ok: true, text: `Gespeichert: ${werte.titel} (${f.name}) mit ${themen.length} ${themen.length === 1 ? "Thema" : "Themen"}.` };
}

/** Wunsch als erledigt markieren, optional mit kurzer Antwort („Ist jetzt bei Übungen drin“). */
export async function wunschErledigen(id: number, antwort: string): Promise<Ergebnis> {
  await adminPflicht();
  if (!Number.isInteger(id) || id <= 0) return { ok: false, text: "Ungültiger Wunsch." };
  const text = String(antwort ?? "").trim().slice(0, 300);
  await db.update(wunsch).set({ status: "erledigt", antwort: text, erledigtAm: new Date() }).where(eq(wunsch.id, id));
  revalidatePath("/wuensche");
  revalidatePath("/admin/wuensche");
  return { ok: true, text: "Erledigt." };
}

export async function wunschWiederOeffnen(id: number): Promise<Ergebnis> {
  await adminPflicht();
  if (!Number.isInteger(id) || id <= 0) return { ok: false, text: "Ungültiger Wunsch." };
  await db.update(wunsch).set({ status: "offen", erledigtAm: null }).where(eq(wunsch.id, id));
  revalidatePath("/wuensche");
  revalidatePath("/admin/wuensche");
  return { ok: true, text: "Wieder offen." };
}

export async function wunschLoeschen(id: number): Promise<Ergebnis> {
  await adminPflicht();
  if (!Number.isInteger(id) || id <= 0) return { ok: false, text: "Ungültiger Wunsch." };
  await db.delete(wunsch).where(eq(wunsch.id, id));
  revalidatePath("/wuensche");
  revalidatePath("/admin/wuensche");
  return { ok: true, text: "Gelöscht." };
}

export async function pruefungLoeschen(id: number): Promise<Ergebnis> {
  await adminPflicht();
  if (!Number.isInteger(id) || id <= 0) return { ok: false, text: "Ungültige Prüfung." };
  await db.delete(pruefung).where(eq(pruefung.id, id));
  revalidatePath("/", "layout");
  return { ok: true, text: "Gelöscht." };
}

/* ---------- Anfragen von Schulen ---------- */

export async function anfrageStatusAendern(id: number, status: (typeof ANFRAGE_STATUS)[number]): Promise<void> {
  await adminPflicht();
  if (!Number.isInteger(id) || !ANFRAGE_STATUS.includes(status)) return;
  await anfrageStatusSetzen(id, status);
  revalidatePath("/admin/anfragen");
}

export async function anfrageEntfernen(id: number): Promise<void> {
  await adminPflicht();
  if (!Number.isInteger(id)) return;
  await anfrageLoeschen(id);
  revalidatePath("/admin/anfragen");
}

/* ---------- Impressum & Datenschutz ---------- */

const rechtlichesSchema = z.object({
  name: z.string().trim().max(160),
  adresse: z.string().trim().max(300),
  email: z.union([z.literal(""), z.string().trim().max(200).email()]),
  beschreibung: z.string().trim().max(300),
  hosting: z.string().trim().max(300),
  kiRegion: z.enum(["", "eu"]),
});

export async function rechtlichesSpeichern(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  await adminPflicht();
  const geprueft = rechtlichesSchema.safeParse({
    name: formular.get("name") ?? "",
    adresse: formular.get("adresse") ?? "",
    email: String(formular.get("email") ?? "").trim(),
    beschreibung: formular.get("beschreibung") ?? "",
    hosting: formular.get("hosting") ?? "",
    kiRegion: formular.get("kiRegion") ?? "",
  });
  if (!geprueft.success) return { ok: false, text: "Bitte prüfe die Angaben (z. B. die E-Mail-Adresse)." };
  const d = geprueft.data;
  await betreiberSpeichern({
    name: d.name || null,
    adresse: d.adresse || null,
    email: d.email || null,
    beschreibung: d.beschreibung || null,
    hosting: d.hosting || null,
    kiRegion: d.kiRegion || null,
  });
  revalidatePath("/admin/einstellungen");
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
});

export type EinladungErgebnis = { ok: boolean; text: string; link?: string };

export async function einladungErstellen(_vorher: EinladungErgebnis | null, formular: FormData): Promise<EinladungErgebnis> {
  const ich = await adminPflicht();
  const g = einladungSchema.safeParse({
    rolle: formular.get("rolle"),
    klasseId: formular.get("klasseId") || 0,
    email: formular.get("email") ?? "",
    notiz: formular.get("notiz") ?? "",
    maxNutzungen: formular.get("maxNutzungen"),
    tage: formular.get("tage"),
  });
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const d = g.data;
  const e = await einladungAnlegen({
    rolle: d.rolle,
    klasseId: d.klasseId || null,
    email: d.email || null,
    notiz: d.notiz || (d.email ? d.email : ""),
    maxNutzungen: d.maxNutzungen,
    tage: d.tage,
    von: ich.id,
  });
  const link = seitenUrl(einladungPfad(e.token));
  revalidatePath("/admin/einladungen");

  if (!d.email) return { ok: true, text: "Link erstellt. Kopier ihn und schick ihn weiter:", link };
  const rolle = d.rolle === "lehrkraft" ? "Lehrkraft" : "Schüler:in";
  const m = await mailSenden({
    an: d.email,
    betreff: "Einladung zu Prepped",
    text: `Hallo!\n\n${ich.benutzername} lädt dich zu Prepped ein, als ${rolle}. Prepped ist eine Lernseite mit Stoff, Übungen, Probetests und einem KI-Tutor${d.rolle === "lehrkraft" ? "; als Lehrkraft legst du Klassen und Aufgabenblätter an und siehst, wer was gerechnet hat" : ""}.\n\nÜber den Knopf legst du dir einen Account an (nur mit Benutzername und Passwort, deine E-Mail-Adresse braucht dein Account nicht). Der Link gilt ${d.tage} Tage.`,
    knopf: { text: "Einladung annehmen", url: link },
  });
  return m.ok
    ? { ok: true, text: `Einladung an ${d.email} geschickt. Der Link zum Kopieren:`, link }
    : { ok: false, text: `Link erstellt, aber die Mail ging nicht raus (${m.fehler}). Schick den Link selbst:`, link };
}

export async function einladungWiderrufenAktion(id: number): Promise<Ergebnis> {
  await adminPflicht();
  await einladungWiderrufen(id);
  revalidatePath("/admin/einladungen");
  return { ok: true, text: "Widerrufen. Der Link geht nicht mehr." };
}

export async function einladungLoeschenAktion(id: number): Promise<Ergebnis> {
  await adminPflicht();
  await einladungLoeschen(id);
  revalidatePath("/admin/einladungen");
  return { ok: true, text: "Gelöscht." };
}

/* ---------- E-Mail ---------- */

export async function mailEinstellungenSpeichernAktion(_vorher: Ergebnis | null, formular: FormData): Promise<Ergebnis> {
  await adminPflicht();
  const empf = String(formular.get("empfaenger") ?? "").trim();
  if (empf && !z.string().email().safeParse(empf).success) return { ok: false, text: "Die E-Mail-Adresse stimmt nicht." };
  const ereignisse = Object.fromEntries((Object.keys(EREIGNISSE) as Ereignis[]).map((n) => [n, formular.get(n) === "ja"])) as Record<Ereignis, boolean>;
  await mailEinstellungenSpeichern({ empfaenger: empf, ereignisse });
  revalidatePath("/admin/einstellungen");
  return { ok: true, text: "Gespeichert." };
}

export async function testMailSenden(): Promise<Ergebnis> {
  const ich = await adminPflicht();
  const e = await mailEinstellungenLesen();
  if (!e.empfaenger) return { ok: false, text: "Trag zuerst oben ein, wer die Benachrichtigungen bekommt." };
  const m = await mailSenden({
    an: e.empfaenger,
    betreff: "[Prepped] Test-Mail",
    text: `Hallo ${ich.benutzername}!\n\nWenn du das liest, funktioniert der E-Mail-Versand von Prepped. 🎉`,
    knopf: { text: "Zu den Einstellungen", url: seitenUrl("/admin/einstellungen") },
  });
  return m.ok ? { ok: true, text: `Test-Mail an ${e.empfaenger} verschickt. Schau auch im Spam-Ordner nach.` } : { ok: false, text: `Versand fehlgeschlagen: ${m.fehler}` };
}
