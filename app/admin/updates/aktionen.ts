"use server";

import { revalidatePath } from "next/cache";
import { pruefeAuswahl } from "@/lib/eingaben";
import { protokollieren } from "@/lib/protokoll";
import { adminPflicht } from "@/lib/session";
import { serverStatusLesen } from "@/lib/system";
import { testsystemAnfordern, updateAnfordern, updateModusSpeichern, zurueckZurVorigenAnfordern, type UpdateModus } from "@/lib/updates";

type Ergebnis = { ok: boolean; text: string };
const wer = (ich: { id: string; benutzername: string }) => ({ id: ich.id, name: ich.benutzername });

export async function updateModusAktion(modus: UpdateModus): Promise<Ergebnis> {
  modus = pruefeAuswahl(modus, ["auto", "knopf"] as const, "modus");
  const ich = await adminPflicht();
  await updateModusSpeichern(modus);
  await protokollieren("info", "einstellungen", `Updates: ${modus === "auto" ? "automatisch" : "nur auf Knopfdruck"}`, wer(ich));
  revalidatePath("/admin/updates");
  return { ok: true, text: modus === "auto" ? "Neue Versionen kommen automatisch." : "Neue Versionen kommen nur, wenn du „Jetzt aktualisieren“ drückst." };
}

export async function updateJetztAktion(): Promise<Ergebnis> {
  const ich = await adminPflicht();
  const s = await serverStatusLesen();
  if (!s?.updateNeu?.length) return { ok: false, text: "Es gibt gerade keine neue Version." };
  await updateAnfordern();
  await protokollieren("info", "system", `Update angefordert (${s.updateNeu.length} Änderungen, neueste ${s.updateNeu[0].hash})`, wer(ich));
  revalidatePath("/admin/updates");
  return { ok: true, text: "Angefordert – der Server beginnt in den nächsten 2 Minuten. Die Seite bleibt dabei erreichbar." };
}

export async function zurueckZurVorigenAktion(): Promise<Ergebnis> {
  const ich = await adminPflicht();
  const s = await serverStatusLesen();
  if (!s?.vorherBild) return { ok: false, text: "Es gibt keine vorige Version (erst nach dem nächsten Update)." };
  await zurueckZurVorigenAnfordern();
  await protokollieren("warnung", "system", `Zurück zur vorigen Version angefordert (${s.vorher || "?"})`, wer(ich));
  revalidatePath("/admin/updates");
  return { ok: true, text: "Angefordert – in den nächsten 2 Minuten läuft wieder die vorige Version." };
}

export async function testsystemAktion(was: "start" | "start-neu" | "stopp"): Promise<Ergebnis> {
  was = pruefeAuswahl(was, ["start", "start-neu", "stopp"] as const, "was");
  const ich = await adminPflicht();
  await testsystemAnfordern(was);
  await protokollieren("info", "system", `Testsystem: ${was === "stopp" ? "löschen" : was === "start-neu" ? "mit neuer Version starten" : "starten"}`, wer(ich));
  revalidatePath("/admin/updates");
  return { ok: true, text: was === "stopp" ? "Wird gelöscht …" : "Wird vorbereitet – das dauert ein paar Minuten (neu bauen: 5–10)." };
}
