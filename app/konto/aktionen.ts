"use server";
import { demoGesperrt } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { COOKIE_PRAEFIX } from "@/lib/login-cookie";
import { user } from "@/lib/db/schema";
import { kalenderTokenLoeschen, kalenderTokenNeu } from "@/lib/kalender";
import { mailBereit, mailEinreihen, seitenUrl } from "@/lib/mail";
import { mailEmailGeaendert } from "@/lib/mail-vorlagen";
import { klarnameFehler } from "@/lib/namenspruefung";
import { protokollieren } from "@/lib/protokoll";
import { versuchErlaubt } from "@/lib/versuchsbremse";
import { kiEinwilligungErteilen, kiEinwilligungWiderrufen } from "@/lib/einwilligung";
import { elternAnzeige, kiSperre, type ElternAnzeige } from "@/lib/eltern";
import { abmeldungSetzen, ERINNERUNG_ARTEN, type ErinnerungArt } from "@/lib/erinnerungen";
import { dsKonto, dsVermerken } from "@/lib/hq/datenschutz";
import { kontoLoeschen } from "@/lib/meine-daten";
import { nutzerPflicht } from "@/lib/session";
import { passkeyAnzahl } from "@/lib/passkeys";
import { pruefeAuswahl, pruefeFormular, pruefeText, pruefeWahr } from "@/lib/eingaben";

/**
 * Einwilligung in den KI-Tutor geben (aus dem Tutor-Fenster heraus). Unter 14 ohne Eltern-OK (oder Altersfrage offen)
 * wird NICHT gespeichert: das Häkchen im Tutor ersetzt die Zustimmung der Eltern nicht (lib/eltern.ts kiSperre).
 */
export async function kiEinwilligen(): Promise<{ ok: true } | { ok: false; text: string; eltern: ElternAnzeige }> {
  const ich = await nutzerPflicht();
  const sperre = await kiSperre(ich);
  if (sperre) return { ok: false, text: sperre.text, eltern: await elternAnzeige(ich.id) };
  await kiEinwilligungErteilen(ich.id);
  return { ok: true };
}

/** Einwilligung widerrufen (Mein Konto). Danach fragt der Tutor wieder nach. */
export async function kiWiderrufen(): Promise<{ ok: true }> {
  const ich = await nutzerPflicht();
  await kiEinwilligungWiderrufen(ich.id);
  revalidatePath("/konto", "layout");
  return { ok: true };
}

/** Eigenes Konto endgültig löschen. Zur Sicherheit muss man den eigenen Benutzernamen eintippen. */
export async function kontoEndgueltigLoeschen(bestaetigung: string): Promise<{ ok: boolean; text: string }> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  bestaetigung = pruefeText(bestaetigung, "bestaetigung");
  const ich = await nutzerPflicht();
  if (ich.rolle === "admin") return { ok: false, text: "Das Admin-Konto kann sich nicht selbst löschen (sonst gäbe es keinen Admin mehr)." };
  if (bestaetigung.trim().toLowerCase() !== ich.benutzername.toLowerCase()) {
    return { ok: false, text: "Bitte tippe zur Bestätigung genau deinen Benutzernamen ein." };
  }
  const dsDaten = await dsKonto(ich.id);
  await kontoLoeschen(ich.id);
  await dsVermerken("loeschung", ich.id, dsDaten);
  // Login-Cookies entfernen (die Sitzung in der Datenbank ist mit dem Konto schon weg)
  const glas = await cookies();
  for (const c of glas.getAll()) if (c.name.replace(/^__Secure-/, "").startsWith(COOKIE_PRAEFIX + ".")) glas.delete(c.name);
  return { ok: true, text: "Dein Konto und deine Daten sind gelöscht." };
}

/**
 * E-Mail-Adresse eintragen oder ändern. Danach wird eine Bestätigungs-Mail geschickt;
 * bei einer Änderung bekommt die alte Adresse einen Hinweis.
 */
export async function emailSpeichern(_vorher: { ok: boolean; text: string } | null, formular: FormData): Promise<{ ok: boolean; text: string }> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await nutzerPflicht();
  if (!versuchErlaubt(`email-aendern:${ich.id}`, 5, 60)) return { ok: false, text: "Zu oft geändert. Bitte versuch es in einer Stunde nochmal." };
  const g = z.string().trim().toLowerCase().email("Bitte eine gültige E-Mail-Adresse angeben.").max(200).safeParse(formular.get("email"));
  if (!g.success) return { ok: false, text: g.error.issues[0].message };
  const neu = g.data;
  if (neu === ich.email) return { ok: true, text: "Das ist schon deine Adresse." };
  const [schonDa] = await db.select({ id: user.id }).from(user).where(eq(user.email, neu));
  if (schonDa) return { ok: false, text: "Diese E-Mail-Adresse gehört schon zu einem anderen Account." };
  const alt = ich.email;
  await db.update(user).set({ email: neu, emailVerified: false, updatedAt: new Date() }).where(eq(user.id, ich.id));
  await protokollieren("info", "konten", alt ? `${ich.benutzername} hat die E-Mail-Adresse geändert` : `${ich.benutzername} hat eine E-Mail-Adresse eingetragen`, {
    id: ich.id,
    name: ich.benutzername,
  });
  if (alt) await mailEinreihen(alt, mailEmailGeaendert(ich.benutzername, alt, neu), "email-geaendert");
  try {
    await auth.api.sendVerificationEmail({ body: { email: neu } });
  } catch (e) {
    console.error("[email-speichern] Bestätigung:", e);
  }
  revalidatePath("/", "layout");
  return { ok: true, text: (await mailBereit()) ? `Gespeichert. Wir haben dir eine Bestätigungs-Mail an ${neu} geschickt.` : "Gespeichert." };
}

export async function bestaetigungNochmal(): Promise<{ ok: boolean; text: string }> {
  const demo = await demoGesperrt();
  if (demo) return { ok: false, text: demo };
  const ich = await nutzerPflicht();
  if (!ich.email) return { ok: false, text: "Trag zuerst eine E-Mail-Adresse ein." };
  if (!versuchErlaubt(`bestaetigung:${ich.id}`, 3, 60)) return { ok: false, text: "Schon mehrmals geschickt. Bitte warte eine Stunde und schau im Spam-Ordner nach." };
  if (!(await mailBereit())) return { ok: false, text: "Der E-Mail-Versand ist gerade nicht eingerichtet. Sag dem Admin Bescheid." };
  await auth.api.sendVerificationEmail({ body: { email: ich.email } });
  return { ok: true, text: `Mail an ${ich.email} ist unterwegs.` };
}

/** Erinnerungs-Mails ab- oder wieder anbestellen */
export async function erinnerungSetzen(art: string, an: boolean) {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  art = pruefeText(art, "art");
  an = pruefeWahr(an, "an");
  const ich = await nutzerPflicht();
  if (!Object.hasOwn(ERINNERUNG_ARTEN, art)) return;
  await abmeldungSetzen(ich.id, art as ErinnerungArt, !an);
  revalidatePath("/konto", "layout");
}

/** Kalender-Abo: neuen geheimen Link erstellen (der alte gilt dann nicht mehr) oder ausschalten */
export async function kalenderLinkNeu(): Promise<{ url: string }> {
  const ich = await nutzerPflicht();
  const token = await kalenderTokenNeu(ich.id);
  await protokollieren("info", "konten", "Kalender-Abo-Link erstellt", { id: ich.id, name: ich.benutzername });
  revalidatePath("/konto", "layout");
  return { url: await seitenUrl(`/api/kalender/${token}.ics`) };
}

export async function kalenderLinkAus(): Promise<void> {
  const ich = await nutzerPflicht();
  await kalenderTokenLoeschen(ich.id);
  revalidatePath("/konto", "layout");
}

const nameTeil = z
  .string()
  .trim()
  .min(1, "Bitte Vor- und Nachname eintragen.")
  .max(60, "Höchstens 60 Zeichen.")
  .regex(/^[\p{L}][\p{L}\p{M} .'-]*$/u, "Bitte nur Buchstaben (auch Bindestrich, Apostroph, Leerzeichen).");

/** Vor- und Nachname speichern */
export async function nameSpeichern(vorname: string, nachname: string): Promise<{ ok: boolean; text: string }> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  vorname = pruefeText(vorname, "vorname");
  nachname = pruefeText(nachname, "nachname");
  const ich = await nutzerPflicht();
  const v = nameTeil.safeParse(vorname);
  const n = nameTeil.safeParse(nachname);
  if (!v.success) return { ok: false, text: v.error.issues[0].message };
  if (!n.success) return { ok: false, text: n.error.issues[0].message };
  const klarFehler = klarnameFehler(v.data, n.data);
  if (klarFehler) return { ok: false, text: klarFehler };
  await db.update(user).set({ vorname: v.data, nachname: n.data, updatedAt: new Date() }).where(eq(user.id, ich.id));
  revalidatePath("/", "layout");
  return { ok: true, text: "Gespeichert." };
}

/**
 * Passkey angelegt oder entfernt → Eintrag ins Protokoll. Das Anlegen und Entfernen selbst macht der Browser über
 * authClient.passkey (Better Auth); danach ruft app/konto/Passkeys.tsx diese Funktion auf.
 */
export async function passkeyProtokoll(art: "angelegt" | "entfernt"): Promise<void> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  art = pruefeAuswahl(art, ["angelegt", "entfernt"] as const, "art");
  const ich = await nutzerPflicht();
  if (ich.demo || ich.ansichtVon) return;
  // nicht beliebig oft (das Protokoll soll nicht volllaufen)
  if (!versuchErlaubt(`passkey-protokoll:${ich.id}`, 20, 60)) return;
  // „angelegt“ nur, wenn wirklich gerade ein Passkey dazugekommen ist
  if (art === "angelegt" && (await passkeyAnzahl(ich.id, new Date(Date.now() - 5 * 60 * 1000))) === 0) return;
  await protokollieren("info", "konten", `${ich.benutzername}: Passkey ${art}`, { id: ich.id, name: ich.benutzername });
  revalidatePath("/konto", "layout");
}
