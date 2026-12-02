"use server";
import { headers } from "next/headers";
import { after } from "next/server";
import { adminBenachrichtigen, mailEinreihen } from "@/lib/mail";
import { mailBauen, roh } from "@/lib/mail-vorlagen";
import { anfrageSchema, anfrageSpeichern } from "@/lib/anfragen";
import { bremse, ipAusHeadern } from "@/lib/versuchsbremse";
import { botPruefenFormular } from "@/lib/botschutz";
import { pruefeFormular } from "@/lib/eingaben";

export type AnfrageErgebnis = { ok: boolean; text: string } | null;

/** Formular „Als Schule anfragen“ auf der öffentlichen Startseite. */
export async function anfrageSenden(_vorher: AnfrageErgebnis, formular: FormData): Promise<AnfrageErgebnis> {
  // Eingaben am Server prüfen (Typ, Länge) – lib/eingaben.ts
  pruefeFormular(formular);
  // Honigtopf: Dieses Feld ist für Menschen unsichtbar; Bots füllen es aus (scheinbarer Erfolg, damit sie nicht weiterprobieren).
  if (String(formular.get("webseite") ?? "").trim() !== "") return { ok: true, text: "Danke! Wir melden uns." };
  const bot = botPruefenFormular(formular);
  if (bot) return { ok: false, text: bot };
  if (formular.get("datenschutz") !== "ja") return { ok: false, text: "Bitte bestätige den Hinweis zum Datenschutz." };

  const geprueft = anfrageSchema.safeParse({
    schule: formular.get("schule"),
    ort: formular.get("ort") ?? "",
    name: formular.get("name"),
    rolle: formular.get("rolle"),
    email: formular.get("email"),
    nachricht: formular.get("nachricht") ?? "",
  });
  if (!geprueft.success) return { ok: false, text: geprueft.error.issues[0]?.message ?? "Bitte prüfe deine Angaben." };

  // schickt eine Mail an den Admin: höchstens 3 pro IP und Stunde
  if (bremse("anfrage", ipAusHeadern(await headers()))) return { ok: false, text: "Zu viele Anfragen in kurzer Zeit. Bitte versuch es später nochmal." };

  await anfrageSpeichern(geprueft.data);
  const a = geprueft.data;
  after(() =>
    adminBenachrichtigen(
      "anfrage",
      `Neue Anfrage: ${a.schule}`,
      `Schule: ${a.schule}${a.ort ? `, ${a.ort}` : ""}\nVon: ${a.name} (${a.rolle})\nE-Mail: ${a.email}\n\n${a.nachricht || "(keine Nachricht)"}\n\nAuf „Antworten“ drücken schreibt direkt an ${a.email}.`,
      { text: "Anfragen ansehen", pfad: "/admin/anfragen" },
      a.email,
    ),
  );
  // Eingangsbestätigung an die anfragende Person
  after(() =>
    mailEinreihen(
      a.email,
      mailBauen({
        betreff: `Anfrage für ${a.schule} ist angekommen`,
        vorschau: "Wir melden uns in den nächsten Tagen.",
        ueberzeile: "Anfrage",
        titel: "Angekommen. Wir melden uns.",
        absaetze: [`Hallo ${roh(a.name)}, danke für die Anfrage. Wir sehen sie uns an und melden uns in den nächsten Tagen.`],
        fakten: [["Schule", `${a.schule}${a.ort ? `, ${a.ort}` : ""}`], ...(a.nachricht ? ([["Deine Nachricht", a.nachricht]] as [string, string][]) : [])],
        nachsatz: "Noch etwas vergessen? Antworte einfach auf diese Mail.",
      }),
      "anfrage-bestaetigung",
    ).then(() => undefined),
  );
  return { ok: true, text: "Danke! Du bekommst gleich eine Bestätigung per Mail. Wir melden uns in den nächsten Tagen." };
}
