import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { user, verification } from "@/lib/db/schema";
import { mailEinreihen, seitenUrl } from "@/lib/mail";
import { mailEmailBestaetigen, mailPasswortGeaendert, mailPasswortVergessen, mailWillkommen, mailZugangAngelegt } from "@/lib/mail-vorlagen";
import { istPlatzhalterEmail } from "@/lib/passwort";
import { protokollieren } from "@/lib/protokoll";

/**
 * Mails rund um den Account (werden von Better Auth in lib/auth.ts aufgerufen).
 * Accounts ohne echte E-Mail (alte Platzhalter-Adressen) bekommen nichts.
 */

type Nutzer = { id: string; email: string; name: string; createdAt?: Date; username?: string | null };
const name = (u: Nutzer) => u.username || u.name;

/** Rolle für die passenden ersten Schritte in der Mail */
async function rolleVon(id: string) {
  const [z] = await db.select({ r: user.role }).from(user).where(eq(user.id, id));
  return z?.r ?? null;
}

export async function passwortVergessenMail(u: Nutzer, token: string) {
  if (istPlatzhalterEmail(u.email)) return;
  await mailEinreihen(u.email, mailPasswortVergessen(name(u), await seitenUrl(`/passwort-neu?token=${token}`)), "passwort-vergessen");
  await protokollieren("info", "konten", `„Passwort vergessen“-Link an ${name(u)} geschickt`, { id: u.id, name: name(u) });
}

export async function passwortGeaendertMail(u: Nutzer) {
  await protokollieren("info", "konten", `${name(u)} hat ein neues Passwort festgelegt`, { id: u.id, name: name(u) });
  if (istPlatzhalterEmail(u.email)) return;
  await mailEinreihen(u.email, mailPasswortGeaendert(name(u), await seitenUrl("/passwort-vergessen")), "passwort-geaendert");
}

/** Bestätigungslink. Direkt nach dem Registrieren als Willkommens-Mail, sonst als eigene Bestätigungs-Mail. */
export async function bestaetigungsMail(u: Nutzer, token: string) {
  if (istPlatzhalterEmail(u.email)) return;
  const link = await seitenUrl(`/email-bestaetigen?token=${encodeURIComponent(token)}`);
  const neu = u.createdAt && Date.now() - new Date(u.createdAt).getTime() < 5 * 60 * 1000;
  await mailEinreihen(
    u.email,
    neu ? mailWillkommen(name(u), await seitenUrl(), link, await rolleVon(u.id)) : mailEmailBestaetigen(name(u), link),
    neu ? "willkommen" : "email-bestaetigen",
  );
}

/**
 * Link zum Passwort-Festlegen für Accounts, die eine Lehrkraft oder der Admin anlegt (7 Tage gültig).
 * Speichert den Token so, wie Better Auth es für „Passwort vergessen“ tut – /passwort-neu kann ihn dann einlösen.
 */
export async function zugangsLink(userId: string, tage = 7) {
  const token = randomBytes(18).toString("base64url");
  await db.insert(verification).values({
    id: randomUUID(),
    // wie Better Auth mit verification.storeIdentifier = "hashed" (lib/auth.ts): nur der Hash steht in der Datenbank
    identifier: createHash("sha256").update(`reset-password:${token}`, "utf8").digest("base64url"),
    value: userId,
    expiresAt: new Date(Date.now() + tage * 24 * 60 * 60 * 1000),
  });
  return seitenUrl(`/passwort-neu?token=${token}&neu=1`);
}

/** Zugangs-Mail für einen neu angelegten Account. false = Mail nicht verschickt (Versand aus). */
export async function zugangMailSchicken(u: { id: string; email: string; benutzername: string }, von: string, klasse: string | null) {
  const link = await zugangsLink(u.id);
  return mailEinreihen(u.email, mailZugangAngelegt(u.benutzername, von, klasse, link, await rolleVon(u.id)), "zugang");
}
