"use server";

import { revalidatePath } from "next/cache";
import { pruefeAuswahl } from "@/lib/eingaben";
import { protokollieren } from "@/lib/protokoll";
import { grosseAktionFehlt } from "@/lib/grosse-aktion";
import { adminPflicht } from "@/lib/session";
import { serverStatusLesen } from "@/lib/system";
import {
  testsystemAnfordern,
  updateAnfordern,
  updateModusSpeichern,
  zurueckZurVorigenAnfordern,
  type TestsystemAuftrag,
  type UpdateModus,
} from "@/lib/updates";

type Ergebnis = { ok: boolean; text: string };

// Alles hier ist eine große Aktion (Server-Version, Testsystem): Pflicht-2FA, lib/grosse-aktion.ts
const wer = (ich: { id: string; benutzername: string }) => ({ id: ich.id, name: ich.benutzername });

export async function updateModusAktion(modus: UpdateModus): Promise<Ergebnis> {
  modus = pruefeAuswahl(modus, ["auto", "knopf"] as const, "modus");
  const fehlt = await grosseAktionFehlt();
  if (fehlt) return { ok: false, text: fehlt };
  const ich = await adminPflicht();
  await updateModusSpeichern(modus);
  await protokollieren("info", "einstellungen", `Updates: ${modus === "auto" ? "automatisch" : "nur auf Knopfdruck"}`, wer(ich));
  revalidatePath("/admin/updates");
  return { ok: true, text: modus === "auto" ? "Neue Versionen kommen automatisch." : "Neue Versionen kommen nur, wenn du „Jetzt aktualisieren“ drückst." };
}

export async function updateJetztAktion(): Promise<Ergebnis> {
  const fehlt = await grosseAktionFehlt();
  if (fehlt) return { ok: false, text: fehlt };
  const ich = await adminPflicht();
  const s = await serverStatusLesen();
  if (!s?.updateNeu?.length) return { ok: false, text: "Es gibt gerade keine neue Version." };
  await updateAnfordern();
  await protokollieren("info", "system", `Update angefordert (${s.updateNeu.length} Änderungen, neueste ${s.updateNeu[0].hash})`, wer(ich));
  revalidatePath("/admin/updates");
  return { ok: true, text: "Angefordert – der Server beginnt in den nächsten 2 Minuten. Die Seite bleibt dabei erreichbar." };
}

export async function zurueckZurVorigenAktion(): Promise<Ergebnis> {
  const fehlt = await grosseAktionFehlt();
  if (fehlt) return { ok: false, text: fehlt };
  const ich = await adminPflicht();
  const s = await serverStatusLesen();
  if (!s?.vorherBild) return { ok: false, text: "Es gibt keine vorige Version (erst nach dem nächsten Update)." };
  await zurueckZurVorigenAnfordern();
  await protokollieren("warnung", "system", `Zurück zur vorigen Version angefordert (${s.vorher || "?"})`, wer(ich));
  revalidatePath("/admin/updates");
  return { ok: true, text: "Angefordert – in den nächsten 2 Minuten läuft wieder die vorige Version." };
}

const TEST_WAS: Record<TestsystemAuftrag, string> = {
  start: "starten",
  "start-neu": "mit neuer Version starten",
  "start-zweig": "mit Test-Zweig starten",
  stopp: "löschen",
};

export async function testsystemAktion(was: TestsystemAuftrag): Promise<Ergebnis> {
  was = pruefeAuswahl(was, ["start", "start-neu", "start-zweig", "stopp"] as const, "was");
  const fehlt = await grosseAktionFehlt();
  if (fehlt) return { ok: false, text: fehlt };
  const ich = await adminPflicht();
  await testsystemAnfordern(was);
  await protokollieren("info", "system", `Testsystem: ${TEST_WAS[was]}`, wer(ich));
  revalidatePath("/admin/updates");
  return {
    ok: true,
    text:
      was === "stopp"
        ? "Wird gelöscht …"
        : was === "start-zweig"
          ? "Wird vorbereitet – bauen dauert auf dem Server ca. 10–15 Minuten."
          : "Wird vorbereitet – das dauert ein paar Minuten (neu bauen: 5–10).",
  };
}
