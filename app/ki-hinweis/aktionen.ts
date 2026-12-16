"use server";
/**
 * KI-Einwilligung außerhalb des Tutors geben (components/KiZustimmen.tsx: Assistent „Deine erste Seite“, Hochladen,
 * /ki-hinweis). Gespeichert wird dieselbe Einwilligung wie im Tutor (lib/einwilligung.ts kiEinwilligungErteilen).
 * Kinderschutz wie bei den strengen KI-Funktionen (lib/eltern.ts kiSperreStreng): ohne „mindestens 14“ bzw. ohne
 * Eltern-OK wird NICHT gespeichert – das Häkchen ersetzt die Zustimmung der Eltern nicht.
 */
import { kiEinwilligungErteilen } from "@/lib/einwilligung";
import { kiSperreStreng } from "@/lib/eltern";
import { nutzerPflicht } from "@/lib/session";

export async function kiHinweisZustimmen(): Promise<{ ok: boolean; text: string }> {
  const ich = await nutzerPflicht();
  if (ich.ansichtVon || ich.demo) return { ok: false, text: "Nur ansehen: Ändern geht hier nicht." };
  const sperre = await kiSperreStreng(ich);
  if (sperre) return { ok: false, text: sperre.text };
  await kiEinwilligungErteilen(ich.id);
  return { ok: true, text: "" };
}
