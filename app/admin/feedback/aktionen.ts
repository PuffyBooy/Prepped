"use server";
/**
 * Server-Funktionen für Admin → Postfach → Feedback (Etappe 3c, lib/feedback.ts). Jede prüft zuerst adminPflicht().
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { pruefeAuswahl, pruefeText, pruefeZahl } from "@/lib/eingaben";
import { fehlerText } from "@/lib/fehler";
import { ANTWORT_MAX, FEEDBACK_STATUS, feedbackAntworten, feedbackLoeschen, feedbackStatusSetzen, feedbackZuId, STATUS_TEXT } from "@/lib/feedback";
import { protokollieren } from "@/lib/protokoll";
import { adminPflicht } from "@/lib/session";

export type Ergebnis = { ok: boolean; text: string };

const wer = (ich: { id: string; benutzername: string }) => ({ id: ich.id, name: ich.benutzername });

function neuLaden() {
  revalidatePath("/admin/feedback");
  revalidatePath("/admin/postfach");
}

export async function feedbackStatusAktion(id: number, status: string): Promise<Ergebnis> {
  id = pruefeZahl(id, "id");
  const st = pruefeAuswahl(status, FEEDBACK_STATUS, "status");
  try {
    await adminPflicht();
    if (!(await feedbackZuId(id))) return { ok: false, text: "Dieses Feedback gibt es nicht mehr." };
    await feedbackStatusSetzen(id, st);
    neuLaden();
    return { ok: true, text: `Status: ${STATUS_TEXT[st]}.` };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}

const antwortSchema = z.string().trim().min(1, "Bitte eine Antwort schreiben.").max(ANTWORT_MAX);

/** Antwort speichern → Status „erledigt“, Mail (wenn echte Adresse) und Eintrag im Postfach der Person */
export async function feedbackAntwortAktion(id: number, antwort: string): Promise<Ergebnis> {
  id = pruefeZahl(id, "id");
  antwort = pruefeText(antwort, "antwort", ANTWORT_MAX + 100);
  try {
    const ich = await adminPflicht();
    const geprueft = antwortSchema.safeParse(antwort);
    if (!geprueft.success) return { ok: false, text: geprueft.error.issues[0]?.message ?? "Antwort ungültig." };
    const r = await feedbackAntworten(id, geprueft.data, ich.id);
    if (!r) return { ok: false, text: "Dieses Feedback gibt es nicht mehr." };
    await protokollieren("info", "feedback", `Feedback #${id} beantwortet${r.mail ? " (Mail verschickt)" : ""}`, wer(ich), { zielId: r.userId });
    neuLaden();
    return { ok: true, text: r.mail ? "Antwort gespeichert und per Mail verschickt." : "Antwort gespeichert (steht im Postfach der Person)." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}

export async function feedbackLoeschenAktion(id: number): Promise<Ergebnis> {
  id = pruefeZahl(id, "id");
  try {
    const ich = await adminPflicht();
    const f = await feedbackLoeschen(id);
    if (!f) return { ok: false, text: "Dieses Feedback gibt es nicht mehr." };
    await protokollieren("info", "feedback", `Feedback #${id} gelöscht`, wer(ich), { zielId: f.userId });
    neuLaden();
    return { ok: true, text: "Gelöscht." };
  } catch (e) {
    return { ok: false, text: fehlerText(e, "admin") };
  }
}
