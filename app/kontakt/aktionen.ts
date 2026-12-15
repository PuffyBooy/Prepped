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
import { istSprache, type Sprache } from "@/lib/sprache";
import { istThema, TEXTE, type Thema } from "./texte";

export type KontaktErgebnis = { ok: boolean; text: string } | null;

/** Prüfung mit Meldungen in der Sprache des Formulars (./texte.ts) */
function kontaktSchema(m: (typeof TEXTE)[Sprache]["meldungen"]) {
  return z.object({
    name: z.string().trim().min(2, m.name).max(120),
    email: z.string().trim().max(200).email(m.email),
    nachricht: z.string().trim().min(5, m.nachricht).max(TEXT_MAX, m.zuLang(TEXT_MAX)),
  });
}

/**
 * Formular auf /kontakt. Landet im Admin unter Postfach → Feedback (Funktion „Kontaktformular“); die Antwort von dort geht
 * per Mail an die angegebene Adresse. Spam-Schutz wie bei der Schul-Anfrage: Honigtopf, Bot-Aufgabe, Bremse pro IP.
 * sprache: Sprache der Seite (/kontakt oder /en/contact) für die Meldungen; vom Browser, darum geprüft.
 */
export async function kontaktSenden(_vorher: KontaktErgebnis, formular: FormData, sprache?: unknown): Promise<KontaktErgebnis> {
  pruefeFormular(formular);
  const m = TEXTE[istSprache(sprache) ? sprache : "de"].meldungen;
  if (String(formular.get("webseite") ?? "").trim() !== "") return { ok: true, text: m.danke };
  const bot = botPruefenFormular(formular);
  if (bot) return { ok: false, text: m.bot[bot] ?? bot };

  const geprueft = kontaktSchema(m).safeParse({ name: formular.get("name"), email: formular.get("email"), nachricht: formular.get("nachricht") });
  if (!geprueft.success) return { ok: false, text: geprueft.error.issues[0]?.message ?? m.pruefen };

  if (bremse("kontakt", ipAusHeadern(await headers()))) return { ok: false, text: m.zuViele };

  const k = geprueft.data;
  // Thema aus der Auswahl (unbekannt → allgemein); steht als erste Zeile im Text, damit es im Postfach sichtbar ist
  const roh = formular.get("thema");
  const thema: Thema = istThema(roh) ? roh : "allgemein";
  const themaName = TEXTE.de.formular.themen[thema];
  const text = thema === "allgemein" ? k.nachricht : `Thema: ${themaName}\n\n${k.nachricht}`;
  const nutzer = await nutzerLesen().catch(() => null);
  await kontaktAnlegen({ name: k.name, email: k.email, text, userId: nutzer?.id ?? null });
  after(() =>
    adminBenachrichtigen(
      "kontakt",
      thema === "allgemein" ? `Kontakt: ${k.name}` : `Kontakt (${themaName}): ${k.name}`,
      `Von: ${k.name}\nE-Mail: ${k.email}\n\n${text}\n\nAuf „Antworten“ drücken schreibt direkt an ${k.email}.`,
      { text: "Feedback ansehen", pfad: "/admin/feedback?funktion=kontakt" },
      k.email,
    ),
  );
  return { ok: true, text: m.angekommen };
}
