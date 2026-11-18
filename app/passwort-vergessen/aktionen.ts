"use server";
import { eq, or } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { istPlatzhalterEmail } from "@/lib/passwort";
import { bremse, ipAusHeadern } from "@/lib/versuchsbremse";
import { botPruefenFormular } from "@/lib/botschutz";
import { pruefeFormular } from "@/lib/eingaben";

export type Status = { ok: boolean; text: string } | null;

/** Antwortet immer gleich, damit man nicht herausfinden kann, welche Accounts es gibt. */
export async function passwortVergessen(_vorher: Status, formular: FormData): Promise<Status> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  const bot = botPruefenFormular(formular);
  if (bot) return { ok: false, text: bot };
  const eingabe = String(formular.get("wer") ?? "").trim().toLowerCase();
  if (!eingabe) return { ok: false, text: "Bitte Benutzername oder E-Mail-Adresse eingeben." };
  // Benutzername oder E-Mail: höchstens 254 Zeichen, keine Leerzeichen
  if (eingabe.length > 254 || /\s/.test(eingabe)) return { ok: false, text: "Bitte einen gültigen Benutzernamen oder eine E-Mail-Adresse eingeben." };
  if (bremse("passwortVergessenIp", ipAusHeadern(await headers()))) {
    return { ok: false, text: "Zu viele Versuche. Bitte warte 15 Minuten." };
  }
  const [u] = await db
    .select({ email: user.email })
    .from(user)
    .where(or(eq(user.username, eingabe), eq(user.email, eingabe)));
  // pro Konto höchstens 3 Mails pro Stunde – die Antwort bleibt gleich, damit niemand erfährt, ob es das Konto gibt
  if (u && !istPlatzhalterEmail(u.email) && !bremse("passwortVergessenKonto", u.email)) {
    try {
      await auth.api.requestPasswordReset({ body: { email: u.email, redirectTo: "/passwort-neu" } });
    } catch (e) {
      console.error("[passwort-vergessen]", e);
    }
  }
  return {
    ok: true,
    text: "Wenn es diesen Account mit einer E-Mail-Adresse gibt, ist jetzt eine Mail mit einem Link unterwegs (1 Stunde gültig). Schau auch im Spam-Ordner nach.",
  };
}
