"use server";
/**
 * Server-Funktionen für die Wunsch-Box. Jede prüft zuerst, wer eingeloggt ist.
 */
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { adminBenachrichtigen } from "@/lib/mail";
import { db } from "@/lib/db";
import { wunsch, wunschStimme } from "@/lib/db/schema";
import { nutzerPflicht } from "@/lib/session";
import { WUNSCH_MAX_PRO_TAG, wuenscheHeute, wunschSchema, zielPruefen } from "@/lib/wuensche";

export type WunschErgebnis = { ok: boolean; text: string };

function neuLaden() {
  revalidatePath("/wuensche");
  revalidatePath("/admin/wuensche");
}

/** Neuer Wunsch aus dem Formular (Felder "text" und "fuer"). */
export async function wunschAbschicken(_vorher: WunschErgebnis | null, formular: FormData): Promise<WunschErgebnis> {
  const ich = await nutzerPflicht();
  const geprueft = wunschSchema.safeParse({ text: formular.get("text") ?? "", fuer: formular.get("fuer") ?? "" });
  if (!geprueft.success) return { ok: false, text: geprueft.error.issues[0].message };
  const ziel = await zielPruefen(geprueft.data.fuer, ich.rolle === "admin");
  if (!ziel) return { ok: false, text: "Dieses Fach oder Thema gibt es nicht." };
  if ((await wuenscheHeute(ich.id)) >= WUNSCH_MAX_PRO_TAG) {
    return { ok: false, text: `Du hast heute schon ${WUNSCH_MAX_PRO_TAG} Wünsche geschickt. Morgen geht's wieder.` };
  }
  await db.transaction(async (tx) => {
    const [neu] = await tx
      .insert(wunsch)
      .values({ userId: ich.id, fach: ziel.fach, thema: ziel.thema, text: geprueft.data.text })
      .returning({ id: wunsch.id });
    // Der eigene Wunsch zählt als erste Stimme
    await tx.insert(wunschStimme).values({ wunschId: neu.id, userId: ich.id });
  });
  neuLaden();
  const wo = [ziel.fach, ziel.thema].filter(Boolean).join(" / ") || "allgemein";
  after(() =>
    adminBenachrichtigen("wunsch", `Neuer Wunsch von ${ich.benutzername}`, `${ich.benutzername} wünscht sich (${wo}):\n\n${geprueft.data.text}`, {
      text: "Wünsche ansehen",
      pfad: "/admin/wuensche",
    }),
  );
  return { ok: true, text: "Danke! Dein Wunsch ist angekommen." };
}

/** „Ich auch“ an- oder abschalten (nur bei offenen Wünschen anderer). */
export async function wunschStimmen(id: number, an: boolean): Promise<void> {
  const ich = await nutzerPflicht();
  if (!Number.isInteger(id) || id <= 0) return;
  const [w] = await db.select({ status: wunsch.status, userId: wunsch.userId }).from(wunsch).where(eq(wunsch.id, id));
  if (!w || w.status !== "offen" || w.userId === ich.id) return;
  if (an) {
    await db.insert(wunschStimme).values({ wunschId: id, userId: ich.id }).onConflictDoNothing();
  } else {
    await db.delete(wunschStimme).where(and(eq(wunschStimme.wunschId, id), eq(wunschStimme.userId, ich.id)));
  }
  neuLaden();
}

/** Eigenen, noch offenen Wunsch zurückziehen. */
export async function wunschZurueckziehen(id: number): Promise<void> {
  const ich = await nutzerPflicht();
  if (!Number.isInteger(id) || id <= 0) return;
  await db.delete(wunsch).where(and(eq(wunsch.id, id), eq(wunsch.userId, ich.id), eq(wunsch.status, "offen")));
  neuLaden();
}
