"use server";
import { headers } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { adminBenachrichtigen } from "@/lib/mail";
import { kontaktAnlegen, TEXT_MAX } from "@/lib/feedback";
import { nutzerLesen } from "@/lib/session";
import { bremse, ipAusHeadern } from "@/lib/versuchsbremse";
import { botPruefenFormular } from "@/lib/botschutz";
import { pruefeFormular } from "@/lib/eingaben";

export type KontaktErgebnis = { ok: boolean; text: string } | null;

const kontaktSchema = z.object({
  name: z.string().trim().min(2, "Bitte deinen Namen angeben.").max(120),
  email: z.string().trim().max(200).email("Bitte eine gültige E-Mail-Adresse angeben."),
  nachricht: z.string().trim().min(5, "Bitte schreib uns ein paar Worte.").max(TEXT_MAX, `Höchstens ${TEXT_MAX} Zeichen.`),
});

/**
 * Formular auf /kontakt. Landet im Admin unter Postfach → Feedback (Funktion „Kontaktformular“); die Antwort von dort geht
 * per Mail an die angegebene Adresse. Spam-Schutz wie bei der Schul-Anfrage: Honigtopf, Bot-Aufgabe, Bremse pro IP.
 */
export async function kontaktSenden(_vorher: KontaktErgebnis, formular: FormData): Promise<KontaktErgebnis> {
  pruefeFormular(formular);
  if (String(formular.get("webseite") ?? "").trim() !== "") return { ok: true, text: "Danke! Wir antworten per E-Mail." };
  const bot = botPruefenFormular(formular);
  if (bot) return { ok: false, text: bot };

  const geprueft = kontaktSchema.safeParse({ name: formular.get("name"), email: formular.get("email"), nachricht: formular.get("nachricht") });
  if (!geprueft.success) return { ok: false, text: geprueft.error.issues[0]?.message ?? "Bitte prüfe deine Angaben." };

  if (bremse("kontakt", ipAusHeadern(await headers()))) return { ok: false, text: "Zu viele Nachrichten in kurzer Zeit. Bitte versuch es später nochmal." };

  const k = geprueft.data;
  const nutzer = await nutzerLesen().catch(() => null);
  await kontaktAnlegen({ name: k.name, email: k.email, text: k.nachricht, userId: nutzer?.id ?? null });
  after(() =>
    adminBenachrichtigen(
      "kontakt",
      `Kontakt: ${k.name}`,
      `Von: ${k.name}\nE-Mail: ${k.email}\n\n${k.nachricht}\n\nAuf „Antworten“ drücken schreibt direkt an ${k.email}.`,
      { text: "Feedback ansehen", pfad: "/admin/feedback?funktion=kontakt" },
      k.email,
    ),
  );
  return { ok: true, text: "Danke! Deine Nachricht ist angekommen. Wir antworten per E-Mail." };
}
