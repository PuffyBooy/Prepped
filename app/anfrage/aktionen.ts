"use server";
import { headers } from "next/headers";
import { after } from "next/server";
import { adminBenachrichtigen } from "@/lib/mail";
import { anfrageErlaubt, anfrageSchema, anfrageSpeichern } from "@/lib/anfragen";

export type AnfrageErgebnis = { ok: boolean; text: string } | null;

/** Formular „Als Schule anfragen“ auf der öffentlichen Startseite. */
export async function anfrageSenden(_vorher: AnfrageErgebnis, formular: FormData): Promise<AnfrageErgebnis> {
  // Honigtopf: Dieses Feld ist für Menschen unsichtbar; Bots füllen es aus.
  if (String(formular.get("webseite") ?? "").trim() !== "") return { ok: true, text: "Danke! Wir melden uns." };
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

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unbekannt";
  if (!anfrageErlaubt(ip)) return { ok: false, text: "Zu viele Anfragen in kurzer Zeit. Bitte versuch es später nochmal." };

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
  return { ok: true, text: "Danke für deine Anfrage! Wir melden uns per E-Mail, meistens innerhalb weniger Tage." };
}
