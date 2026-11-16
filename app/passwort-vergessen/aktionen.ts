"use server";
import { eq, or } from "drizzle-orm";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { istPlatzhalterEmail } from "@/lib/passwort";
import { ipAusHeadern, versuchErlaubt } from "@/lib/versuchsbremse";

export type Status = { ok: boolean; text: string } | null;

/** Antwortet immer gleich, damit man nicht herausfinden kann, welche Accounts es gibt. */
export async function passwortVergessen(_vorher: Status, formular: FormData): Promise<Status> {
  const eingabe = String(formular.get("wer") ?? "").trim().toLowerCase();
  if (!eingabe) return { ok: false, text: "Bitte Benutzername oder E-Mail-Adresse eingeben." };
  if (!versuchErlaubt(`pw-vergessen:${ipAusHeadern(await headers())}`, 5, 15)) {
    return { ok: false, text: "Zu viele Versuche. Bitte warte 15 Minuten." };
  }
  const [u] = await db
    .select({ email: user.email })
    .from(user)
    .where(or(eq(user.username, eingabe), eq(user.email, eingabe)));
  if (u && !istPlatzhalterEmail(u.email)) {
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
