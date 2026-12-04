import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { einstellung, tutorFreischaltung, user } from "@/lib/db/schema";
import { heuteInWien } from "@/lib/zeit";

/**
 * Einstellungen, die du im Admin-Bereich änderst. Sie liegen in der Datenbank,
 * damit man dafür nichts am Code oder an der .env ändern muss.
 */
const SCHLUESSEL = {
  klassenCode: "klassen_code",
  tutorTageslimit: "tutor_tageslimit",
  chatAufbewahrung: "chat_aufbewahrung_tage",
} as const;

export const STANDARD_TAGESLIMIT = 20;
/** Tutor-Gespräche werden nach so vielen Tagen ohne neue Nachricht gelöscht (im Admin änderbar). */
export const STANDARD_CHAT_AUFBEWAHRUNG = 90;
export const CHAT_AUFBEWAHRUNG_MIN = 1;
export const CHAT_AUFBEWAHRUNG_MAX = 365;

/** pro Anfrage (Seitenaufbau) je Schlüssel nur einmal nachschauen – Server-Funktionen und Routen lesen immer frisch */
export const lesen = cache(async (schluessel: string): Promise<string | null> => {
  const zeile = await db.query.einstellung.findFirst({ where: eq(einstellung.schluessel, schluessel) });
  return zeile?.wert ?? null;
});

export async function schreiben(schluessel: string, wert: string) {
  await db
    .insert(einstellung)
    .values({ schluessel, wert })
    .onConflictDoUpdate({ target: einstellung.schluessel, set: { wert, aktualisiertAm: new Date() } });
}

/** Der aktuelle Klassen-Code, oder null, wenn noch keiner festgelegt ist (dann ist Registrieren gesperrt). */
export async function klassenCodeLesen(): Promise<string | null> {
  const wert = await lesen(SCHLUESSEL.klassenCode);
  return wert && wert.trim() !== "" ? wert : null;
}

export async function klassenCodeSetzen(code: string) {
  await schreiben(SCHLUESSEL.klassenCode, code.trim());
}

/** Altes globales Tageslimit – gilt seit Etappe 3 nicht mehr (jetzt pro Plan unter Admin → Pläne), bleibt nur zum Anzeigen. */
export async function tageslimitLesen(): Promise<number> {
  const wert = await lesen(SCHLUESSEL.tutorTageslimit);
  const zahl = wert === null ? NaN : Number.parseInt(wert, 10);
  return Number.isFinite(zahl) && zahl >= 0 ? zahl : STANDARD_TAGESLIMIT;
}

export async function tageslimitSetzen(limit: number) {
  await schreiben(SCHLUESSEL.tutorTageslimit, String(limit));
}

/* ---------- Mehr Fragen für einzelne Personen ---------- */

export type Freischaltung = { eigenesLimit: number | null; bonusHeute: number };

/** Was für diese Person freigeschaltet ist (Bonus zählt nur am eingetragenen Tag). */
export async function freischaltungLesen(userId: string): Promise<Freischaltung> {
  const z = await db.query.tutorFreischaltung.findFirst({ where: eq(tutorFreischaltung.userId, userId) });
  return {
    eigenesLimit: z?.eigenesLimit ?? null,
    bonusHeute: z && z.bonusTag === heuteInWien() ? z.bonus : 0,
  };
}

/**
 * Das Tageslimit, das heute für diese Person gilt (Etappe 3): Grundlimit aus dem Plan (Admin → Pläne, Grenze
 * „tutor_fragen_tag“) – ein eigenes Limit vom Admin hat Vorrang –, plus Bonus für heute. Drosselt die Kostenbremse
 * (lib/kostenbremse.ts), höchstens deren Drossel-Limit. Das alte globale Tageslimit (tageslimitLesen) gilt nicht mehr.
 */
export async function tageslimitFuer(userId: string): Promise<number> {
  // dynamisch: lib/plaene.ts und lib/kostenbremse.ts lesen ihre Einstellungen über diese Datei
  const [{ grenze }, { bremseFuer }] = await Promise.all([import("@/lib/plaene"), import("@/lib/kostenbremse")]);
  const [z] = await db.select({ rolle: user.role }).from(user).where(eq(user.id, userId));
  const ich = { id: userId, rolle: z?.rolle ?? "mitglied" };
  const [planLimit, f, b] = await Promise.all([grenze(ich, "tutor_fragen_tag"), freischaltungLesen(userId), bremseFuer(userId, ich.rolle)]);
  const limit = (f.eigenesLimit ?? planLimit) + f.bonusHeute;
  return b.gedrosselt ? Math.min(limit, b.drosselFragen) : limit;
}

/** Eigenes Tageslimit setzen (null = wieder Klassen-Standard). */
export async function eigenesLimitSetzen(userId: string, limit: number | null) {
  await db
    .insert(tutorFreischaltung)
    .values({ userId, eigenesLimit: limit })
    .onConflictDoUpdate({ target: tutorFreischaltung.userId, set: { eigenesLimit: limit, aktualisiertAm: new Date() } });
}

/** Extra-Fragen nur für heute dazugeben (mehrmals drücken zählt zusammen). 0 = Bonus von heute zurücknehmen. */
export async function bonusHeuteGeben(userId: string, anzahl: number) {
  const heute = heuteInWien();
  const f = await freischaltungLesen(userId);
  const neu = anzahl === 0 ? 0 : Math.min(f.bonusHeute + anzahl, 1000);
  await db
    .insert(tutorFreischaltung)
    .values({ userId, bonus: neu, bonusTag: heute })
    .onConflictDoUpdate({ target: tutorFreischaltung.userId, set: { bonus: neu, bonusTag: heute, aktualisiertAm: new Date() } });
  return neu;
}

/* ---------- Löschfrist der Tutor-Chats ---------- */

export async function chatAufbewahrungLesen(): Promise<number> {
  const wert = await lesen(SCHLUESSEL.chatAufbewahrung);
  const zahl = wert === null ? NaN : Number.parseInt(wert, 10);
  return Number.isFinite(zahl) && zahl >= CHAT_AUFBEWAHRUNG_MIN && zahl <= CHAT_AUFBEWAHRUNG_MAX ? zahl : STANDARD_CHAT_AUFBEWAHRUNG;
}

export async function chatAufbewahrungSetzen(tage: number) {
  await schreiben(SCHLUESSEL.chatAufbewahrung, String(tage));
}
