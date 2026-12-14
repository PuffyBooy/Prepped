import "server-only";
import { headers } from "next/headers";
import { and, eq, gt, sql } from "drizzle-orm";
import { generateAuthenticationOptions, verifyAuthenticationResponse, type AuthenticationResponseJSON } from "@simplewebauthn/server";
import { base64 } from "@better-auth/utils/base64";
import { auth, basisUrl } from "@/lib/auth";
import { db } from "@/lib/db";
import { passkey, session as sitzungTabelle, twoFactor, user } from "@/lib/db/schema";
import { NutzerFehler } from "@/lib/fehler";
import { protokollieren } from "@/lib/protokoll";
import { adminPflicht, type AktuellerNutzer } from "@/lib/session";

/**
 * Pflicht-2FA für große Admin-Aktionen (14.12.2026, Alex): Wer im Admin etwas Großes oder schwer Umkehrbares tut
 * (Personen löschen/Rolle ändern, Schalter umstellen, Schulen löschen, Exporte, Server/System, Inhalte für alle …),
 * muss Zwei-Faktor eingerichtet haben (App-Code ODER Passkey) und es kurz vorher frisch bestätigen.
 *
 * - Die Bestätigung gilt BESTAETIGT_MINUTEN lang für diese Sitzung (session.bestaetigt_am), danach wird neu gefragt.
 * - Ansehen geht immer – gesperrt sind nur die großen Aktionen. So kann sich niemand aus dem Admin aussperren.
 * - Notfall-Aus (z. B. Handy und Passkey verloren): Umgebungsvariable ADMIN_2FA_PFLICHT=aus am Server.
 *   Nur für die Browser-Tests (tests/e2e/lauf.sh): ADMIN_2FA_PFLICHT=nur-mit-faktor – dann gilt die Pflicht nur für
 *   Admins, die schon Zwei-Faktor haben (die Test-Admins der Grunddaten haben keinen, p166 richtet einen ein).
 * - App-Code: 5 falsche Codes → 15 Minuten Pause (dieselben Felder wie beim Login, two_factor.locked_until).
 *
 * Server: jede große Aktion ruft grosseAktionPflicht() statt adminPflicht() auf.
 * Browser: Knöpfe rufen die Aktion über useGrosseAktion() (components/GrosseAktion.tsx) – das fragt vorher nach dem Code.
 */

export const BESTAETIGT_MINUTEN = 10;
const FEHLER_MAX = 5;
const PAUSE_MINUTEN = 15;

type Modus = "an" | "aus" | "nur-mit-faktor";

/** an (Vorgabe) · aus (Notfall) · nur-mit-faktor (Tests) – nur über die Umgebung am Server setzbar */
export function pflichtModus(): Modus {
  const v = (process.env.ADMIN_2FA_PFLICHT ?? "").trim().toLowerCase();
  return v === "aus" ? "aus" : v === "nur-mit-faktor" ? "nur-mit-faktor" : "an";
}

/** Gilt die Pflicht für diese Person überhaupt? */
function pflichtFuer(eingerichtet: boolean) {
  const m = pflichtModus();
  return m === "an" || (m === "nur-mit-faktor" && eingerichtet);
}

/** Notfall-Aus (oder Testmodus): kein Hinweis „Zwei-Faktor fehlt“ im Admin */
export function pflichtAus() {
  return pflichtModus() !== "an";
}

/** Ein NutzerFehler: fehlerText() (lib/fehler.ts) zeigt den Text an, statt „Das hat nicht geklappt (Fehler-Nr. …)“ */
export class BestaetigungFehlt extends NutzerFehler {
  constructor() {
    super("Bitte bestätige diese Aktion zuerst mit deinem Zwei-Faktor-Code oder Passkey.");
    this.name = "BestaetigungFehlt";
  }
}

export type BestaetigungStand = {
  /** false = Pflicht abgeschaltet (Notfall-Aus) – dann nie fragen */
  pflicht: boolean;
  /** schon frisch bestätigt (noch gültig) */
  frisch: boolean;
  /** App-Code eingeschaltet */
  totp: boolean;
  /** Anzahl Passkeys */
  passkeys: number;
  /** bis wann die Bestätigung gilt (ISO) */
  bis: string | null;
};

async function sitzungId(): Promise<string | null> {
  const s = await auth.api.getSession({ headers: await headers() });
  return s?.session.id ?? null;
}

/** Hat die Person Zwei-Faktor (App-Code oder Passkey)? */
export async function faktorenVon(userId: string) {
  const [u] = await db
    .select({
      totp: user.twoFactorEnabled,
      passkeys: sql<number>`(select count(*)::int from ${passkey} where ${passkey.userId} = ${user.id})`,
    })
    .from(user)
    .where(eq(user.id, userId));
  const totp = Boolean(u?.totp);
  const passkeys = Number(u?.passkeys ?? 0);
  return { totp, passkeys, eingerichtet: totp || passkeys > 0 };
}

/** Stand für den Browser (Dialog) und die Hinweisleiste im Admin */
export async function bestaetigungStand(ich: Pick<AktuellerNutzer, "id">): Promise<BestaetigungStand> {
  const f = await faktorenVon(ich.id);
  const id = await sitzungId();
  let bis: Date | null = null;
  if (id) {
    const [z] = await db.select({ am: sitzungTabelle.bestaetigtAm }).from(sitzungTabelle).where(eq(sitzungTabelle.id, id));
    if (z?.am) bis = new Date(z.am.getTime() + BESTAETIGT_MINUTEN * 60_000);
  }
  const frisch = Boolean(bis && bis.getTime() > Date.now() && f.eingerichtet);
  return { pflicht: pflichtFuer(f.eingerichtet), frisch, totp: f.totp, passkeys: f.passkeys, bis: frisch && bis ? bis.toISOString() : null };
}

/** Ist diese Sitzung gerade frisch bestätigt? */
export async function frischBestaetigt(): Promise<boolean> {
  const id = await sitzungId();
  if (!id) return false;
  const grenze = new Date(Date.now() - BESTAETIGT_MINUTEN * 60_000);
  const [z] = await db
    .select({ id: sitzungTabelle.id })
    .from(sitzungTabelle)
    .where(and(eq(sitzungTabelle.id, id), gt(sitzungTabelle.bestaetigtAm, grenze)));
  return Boolean(z);
}

/**
 * Für jede große Admin-Aktion statt adminPflicht(): nur der Admin, und nur frisch mit Zwei-Faktor bestätigt.
 * Wirft BestaetigungFehlt – der Browser fragt aber vorher (useGrosseAktion), also sieht man das normal nie.
 */
export async function grosseAktionPflicht(): Promise<AktuellerNutzer> {
  const ich = await adminPflicht();
  const { eingerichtet } = await faktorenVon(ich.id);
  if (!pflichtFuer(eingerichtet)) return ich;
  if (!eingerichtet || !(await frischBestaetigt())) throw new BestaetigungFehlt();
  return ich;
}

/**
 * Für Downloads (GET-Routen, z. B. Protokoll-Export, Datenbank-Sicherung): darf dieser Admin gerade? Kein Weiterleiten,
 * kein Fehler – die Route antwortet bei false mit 403. Der Link im Browser fragt vorher über useGrosseAktion().
 */
export async function grosseAktionErlaubt(ich: Pick<AktuellerNutzer, "id">): Promise<boolean> {
  const { eingerichtet } = await faktorenVon(ich.id);
  if (!pflichtFuer(eingerichtet)) return true;
  return eingerichtet && (await frischBestaetigt());
}

/** Wie grosseAktionPflicht, aber als Text statt Fehler (für Aktionen, die { ok, text } zurückgeben). null = darf. */
export async function grosseAktionFehlt(): Promise<string | null> {
  try {
    await grosseAktionPflicht();
    return null;
  } catch (e) {
    if (e instanceof BestaetigungFehlt) return e.message;
    throw e;
  }
}

async function alsBestaetigtMerken(ich: AktuellerNutzer, wie: string) {
  const id = await sitzungId();
  if (!id) return false;
  await db.update(sitzungTabelle).set({ bestaetigtAm: new Date(), bestaetigungChallenge: null }).where(eq(sitzungTabelle.id, id));
  await protokollieren("info", "konten", `${ich.benutzername}: große Admin-Aktionen bestätigt (${wie}, ${BESTAETIGT_MINUTEN} Minuten)`, {
    id: ich.id,
    name: ich.benutzername,
  });
  return true;
}

export type BestaetigenErgebnis = { ok: true; bis: string } | { ok: false; text: string };

const bisText = () => new Date(Date.now() + BESTAETIGT_MINUTEN * 60_000).toISOString();

/** Mit dem 6-stelligen App-Code bestätigen – oder mit einem Ersatzcode (10 Zeichen) */
export async function mitCodeBestaetigen(codeRoh: string): Promise<BestaetigenErgebnis> {
  const ich = await adminPflicht();
  const code = String(codeRoh ?? "").replace(/[\s-]+/g, "");
  if (!code || code.length > 20) return { ok: false, text: "Bitte gib den Code ein." };
  const [tf] = await db.select().from(twoFactor).where(eq(twoFactor.userId, ich.id));
  if (!tf || !(await faktorenVon(ich.id)).totp) return { ok: false, text: "Du hast keine Authenticator-App eingerichtet. Nimm deinen Passkey." };
  if (tf.lockedUntil && tf.lockedUntil.getTime() > Date.now()) return { ok: false, text: `Zu viele falsche Codes. Bitte warte ${PAUSE_MINUTEN} Minuten.` };
  const h = await headers();
  let ok = false;
  try {
    if (/^\d{6}$/.test(code)) await auth.api.verifyTOTP({ body: { code }, headers: h });
    else await auth.api.verifyBackupCode({ body: { code }, headers: h });
    ok = true;
  } catch {
    ok = false;
  }
  if (!ok) {
    const [neu] = await db
      .update(twoFactor)
      .set({ failedVerificationCount: sql`coalesce(${twoFactor.failedVerificationCount}, 0) + 1` })
      .where(eq(twoFactor.id, tf.id))
      .returning({ n: twoFactor.failedVerificationCount });
    if ((neu?.n ?? 0) >= FEHLER_MAX) {
      await db.update(twoFactor).set({ lockedUntil: new Date(Date.now() + PAUSE_MINUTEN * 60_000) }).where(eq(twoFactor.id, tf.id));
      await protokollieren("warnung", "konten", `${ich.benutzername}: ${FEHLER_MAX} falsche Codes bei der Admin-Bestätigung – ${PAUSE_MINUTEN} Minuten Pause`, {
        id: ich.id,
        name: ich.benutzername,
      });
    }
    return { ok: false, text: "Der Code stimmt nicht. Nimm den aktuellen Code aus deiner Authenticator-App." };
  }
  await db.update(twoFactor).set({ failedVerificationCount: 0, lockedUntil: null }).where(eq(twoFactor.id, tf.id));
  if (!(await alsBestaetigtMerken(ich, /^\d{6}$/.test(code) ? "App-Code" : "Ersatzcode"))) return { ok: false, text: "Bitte melde dich neu an." };
  return { ok: true, bis: bisText() };
}

const rpId = () => new URL(basisUrl).hostname;

/** Passkey: Aufgabe (Challenge) für den Browser – nur mit den eigenen Passkeys */
export async function passkeyAufgabe() {
  const ich = await adminPflicht();
  const id = await sitzungId();
  const eigene = await db.select({ id: passkey.credentialID, transports: passkey.transports }).from(passkey).where(eq(passkey.userId, ich.id));
  if (!id || eigene.length === 0) return null;
  const optionen = await generateAuthenticationOptions({
    rpID: rpId(),
    userVerification: "required",
    allowCredentials: eigene.map((p) => ({
      id: p.id,
      transports: (p.transports?.split(",").filter(Boolean) ?? undefined) as AuthenticatorTransport[] | undefined,
    })),
  });
  await db.update(sitzungTabelle).set({ bestaetigungChallenge: optionen.challenge }).where(eq(sitzungTabelle.id, id));
  return optionen;
}

/** Passkey: Antwort des Browsers prüfen */
export async function mitPasskeyBestaetigen(antwort: AuthenticationResponseJSON): Promise<BestaetigenErgebnis> {
  const ich = await adminPflicht();
  const id = await sitzungId();
  if (!id || !antwort || typeof antwort !== "object" || typeof antwort.id !== "string") return { ok: false, text: "Das hat nicht geklappt. Bitte nochmal." };
  const [s] = await db.select({ c: sitzungTabelle.bestaetigungChallenge }).from(sitzungTabelle).where(eq(sitzungTabelle.id, id));
  // die Aufgabe gilt genau einmal
  await db.update(sitzungTabelle).set({ bestaetigungChallenge: null }).where(eq(sitzungTabelle.id, id));
  if (!s?.c) return { ok: false, text: "Die Anfrage ist abgelaufen. Bitte nochmal." };
  const [pk] = await db
    .select()
    .from(passkey)
    .where(and(eq(passkey.userId, ich.id), eq(passkey.credentialID, antwort.id)));
  if (!pk) return { ok: false, text: "Dieser Passkey gehört nicht zu deinem Konto." };
  try {
    const erg = await verifyAuthenticationResponse({
      response: antwort,
      expectedChallenge: s.c,
      expectedOrigin: new URL(basisUrl).origin,
      expectedRPID: rpId(),
      credential: { id: pk.credentialID, publicKey: base64.decode(pk.publicKey), counter: pk.counter, transports: pk.transports?.split(",") as AuthenticatorTransport[] | undefined },
      requireUserVerification: true,
    });
    if (!erg.verified) return { ok: false, text: "Der Passkey wurde nicht bestätigt." };
    await db.update(passkey).set({ counter: erg.authenticationInfo.newCounter }).where(eq(passkey.id, pk.id));
  } catch {
    return { ok: false, text: "Der Passkey wurde nicht bestätigt." };
  }
  if (!(await alsBestaetigtMerken(ich, "Passkey"))) return { ok: false, text: "Bitte melde dich neu an." };
  return { ok: true, bis: bisText() };
}
