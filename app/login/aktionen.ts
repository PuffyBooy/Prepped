"use server";
import { APIError } from "better-auth/api";
import { eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import {
  anmeldenGesperrt,
  auth,
  fehlversuchMerken,
  fehlversucheLoeschen,
  nurBeiSacreCoeur,
  SPERRE_TEXT,
} from "@/lib/auth";
import { botPruefen } from "@/lib/botschutz";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { mindestensWarten } from "@/lib/intern";
import { istPlatzhalterEmail } from "@/lib/passwort";
import { bremse, ipAusHeadern, warteSekunden, warteText } from "@/lib/versuchsbremse";

/**
 * Anmelden mit einem 6-stelligen Code per Mail (statt Passwort). Zwei Schritte:
 *   1. codeSchicken(name)  – Code an die E-Mail-Adresse des Kontos (Benutzername oder E-Mail eingeben)
 *   2. codeAnmelden(name, code) – prüft den Code und meldet an (bei Zwei-Faktor danach noch der App-Code)
 *
 * Die Antwort von Schritt 1 ist für alle Namen gleich (auch gleich lang): Sie verrät nicht, ob es das Konto gibt
 * oder ob es eine E-Mail-Adresse hat. Codes gelten 10 Minuten, 3 Versuche pro Code (Better Auth, emailOTP in
 * lib/auth.ts). Falsche Codes zählen außerdem zur Login-Sperre wie falsche Passwörter (5 in 15 Minuten).
 */

/** Wartezeit zwischen zwei Codes für dasselbe Konto */
const NEU_SENDEN_SEKUNDEN = 45;
/** Mindestdauer von Schritt 1 (gleich lang, ob es das Konto gibt oder nicht) */
const SCHICKEN_MS = 700;

export type CodeSchickenAntwort = { ok: true; warten: number } | { ok: false; fehler: string } | { sacreCoeur: true };
export type CodeAnmeldenAntwort = { ok: true; zweiFaktor?: boolean } | { ok: false; fehler: string; neuerCode?: boolean };

function nameAus(roh: unknown) {
  return String(roh ?? "").trim().toLowerCase().slice(0, 200);
}

/** Konto zu Benutzername oder E-Mail (wie beim Passwort: mit @ die E-Mail, sonst der Benutzername) */
async function kontoZu(name: string) {
  const spalte = name.includes("@") ? user.email : user.username;
  const [u] = await db
    .select({ id: user.id, email: user.email, verifiziert: user.emailVerified, gesperrt: user.banned })
    .from(user)
    .where(sql`lower(${spalte}) = ${name}`)
    .limit(1);
  return u ?? null;
}

export async function codeSchicken(eingabe: { name: string; botAufgabe?: string; botLoesung?: string }): Promise<CodeSchickenAntwort> {
  const beginn = Date.now();
  const h = await headers();
  const name = nameAus(eingabe.name);
  if (name.length < 3) return { ok: false, fehler: "Bitte gib deinen Benutzernamen oder deine E-Mail-Adresse ein." };
  const bot = botPruefen({ aufgabe: eingabe.botAufgabe, loesung: eingabe.botLoesung });
  if (bot) return { ok: false, fehler: bot };
  const ip = ipAusHeadern(h);
  const wIp = bremse("anmeldeCodeIp", ip);
  if (wIp) return { ok: false, fehler: warteText(wIp) };
  if (await anmeldenGesperrt(name)) return { ok: false, fehler: SPERRE_TEXT };

  const konto = await kontoZu(name);
  if (!konto) {
    // Gibt es den Namen nur bei Sacré Coeur? Dann dorthin (wie beim Passwort, lib/auth.ts)
    if (await nurBeiSacreCoeur(name, h)) return { sacreCoeur: true };
    await mindestensWarten(beginn, SCHICKEN_MS);
    return { ok: true, warten: NEU_SENDEN_SEKUNDEN };
  }
  // Neu senden erst nach einer kurzen Pause; dazu höchstens 5 Codes pro Stunde und Konto
  const pause = warteSekunden(`anmeldeCodePause:${konto.id}`, 1, NEU_SENDEN_SEKUNDEN / 60);
  if (pause) return { ok: false, fehler: `Du kannst in ${pause} Sekunden einen neuen Code anfordern.` };
  const wKonto = bremse("anmeldeCodeKonto", konto.id);
  if (wKonto) return { ok: false, fehler: warteText(wKonto) };

  // Gesperrte Konten und Konten ohne echte E-Mail-Adresse bekommen nichts (die Antwort bleibt gleich)
  if (!konto.gesperrt && !istPlatzhalterEmail(konto.email)) {
    try {
      // verschickt die Mail über lib/konto-mails.ts (anmeldeCodeMail)
      await auth.api.sendVerificationOTP({ body: { email: konto.email, type: "sign-in" } });
    } catch (e) {
      console.error("[login] Code schicken:", e);
    }
  }
  await mindestensWarten(beginn, SCHICKEN_MS);
  return { ok: true, warten: NEU_SENDEN_SEKUNDEN };
}

export async function codeAnmelden(eingabe: { name: string; code: string }): Promise<CodeAnmeldenAntwort> {
  const h = await headers();
  const name = nameAus(eingabe.name);
  const code = String(eingabe.code ?? "").replace(/\s+/g, "");
  if (!/^\d{6}$/.test(code)) return { ok: false, fehler: "Bitte gib die 6 Ziffern aus der Mail ein." };
  const w = bremse("anmeldeCodePruefen", ipAusHeadern(h));
  if (w) return { ok: false, fehler: warteText(w) };
  if (await anmeldenGesperrt(name)) return { ok: false, fehler: SPERRE_TEXT };

  const konto = await kontoZu(name);
  const falsch = { ok: false as const, fehler: "Der Code stimmt nicht. Schau nochmal in die Mail." };
  if (!konto || istPlatzhalterEmail(konto.email)) {
    await fehlversuchMerken(name, "falsche Codes oder Passwörter");
    return falsch;
  }
  // Erst nur prüfen (zählt die Versuche, verbraucht den Code nicht) …
  try {
    await auth.api.checkVerificationOTP({ body: { email: konto.email, type: "sign-in", otp: code } });
  } catch (e) {
    const c = e instanceof APIError ? String((e.body as { code?: string } | undefined)?.code ?? "") : "";
    if (c === "OTP_EXPIRED") return { ok: false, fehler: "Der Code ist abgelaufen. Hol dir einfach einen neuen.", neuerCode: true };
    await fehlversuchMerken(name, "falsche Codes oder Passwörter");
    if (c === "TOO_MANY_ATTEMPTS") return { ok: false, fehler: "Zu oft falsch. Dieser Code gilt nicht mehr, hol dir einen neuen.", neuerCode: true };
    if (c !== "INVALID_OTP" && !(e instanceof APIError)) console.error("[login] Code prüfen:", e);
    return falsch;
  }
  // … dann ist die Adresse bewiesen. Better Auth würde bei unbestätigter Adresse sonst Passwort und Sitzungen des
  // Kontos löschen (Schutz gegen fremd angelegte Konten) – hier zeigt der Code, dass die Adresse der Person gehört.
  if (!konto.verifiziert) await db.update(user).set({ emailVerified: true }).where(eq(user.id, konto.id));
  try {
    // meldet an (Cookie über nextCookies); bei Zwei-Faktor stattdessen der Zwischenschritt (lib/auth.ts)
    const r = (await auth.api.signInEmailOTP({ body: { email: konto.email, otp: code }, headers: h })) as { twoFactorRedirect?: boolean } | null;
    await fehlversucheLoeschen(name);
    return { ok: true, zweiFaktor: Boolean(r && "twoFactorRedirect" in r && r.twoFactorRedirect) };
  } catch (e) {
    if (e instanceof APIError && e.status === "FORBIDDEN") return { ok: false, fehler: e.message || "Dein Account ist gesperrt." };
    console.error("[login] Code anmelden:", e);
    return falsch;
  }
}
