import "server-only";
import { schuelerKiEinwilligungGrund } from "@/lib/einwilligung";
import { kiSperreStreng } from "@/lib/eltern";
import { gruppeMitRechten } from "@/lib/gruppen";
import { uploadSperre } from "@/lib/kostenbremse";
import { MATERIAL_TYPEN } from "@/lib/material";
import { endung } from "@/lib/mitschriften";
import { schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Etappe 4: Schüler-Upload in einer Gruppe (/gruppen/[id]/hochladen, Schalter „schueler_upload“). Die eine Stelle, an der
 * geprüft wird, ob jemand in einer Gruppe hochladen und die KI daraus Stoff bauen lassen darf – für die Seite, die
 * Server-Aktionen und die Upload-Adressen (/api/material/hochladen und /api/material/teile mit ?gruppe=…).
 */

/** Darf die Person die Funktion überhaupt sehen? (Schalter, nicht in der Demo) */
export async function schuelerUploadAn(ich: AktuellerNutzer) {
  if (ich.demo) return false;
  return schalterAn("schueler_upload", ich);
}

/**
 * Darf diese Person in dieser Gruppe hochladen bzw. Stapel bearbeiten? null = ja, sonst ein freundlicher Text.
 * Prüft Schalter, Gruppe (nur art „gruppe“, Recht „beitragen“), „Als Nutzer ansehen“ und die Kostenbremse.
 * Mit ki = true zusätzlich die Eltern-Zustimmung (lib/eltern.ts kiSperreStreng: ohne „mindestens 14“ wie unter 14) und die KI-Einwilligung (Schüler:innen,
 * lib/einwilligung.ts) – vor allem, was die KI startet, und schon beim Hochladen selbst: die Dateien sind nur für die KI
 * da (Vorprüfung, Seitenbau), große PDFs gehen gleich danach an die KI (lib/material-nachher.ts → lib/pdf-auszug.ts).
 */
export async function gruppenUploadGrund(ich: AktuellerNutzer, klasseId: number, opt: { ki?: boolean } = {}): Promise<string | null> {
  if (!(await schuelerUploadAn(ich))) return "Hochladen in Gruppen ist noch nicht freigeschaltet.";
  if (ich.ansichtVon) return "Nur ansehen: Ändern geht hier nicht.";
  const z = await gruppeMitRechten(ich, klasseId);
  if (!z) return "Diese Gruppe gibt es nicht (mehr).";
  if (z.g.art !== "gruppe") return "Hochladen geht nur in Gruppen.";
  if (!z.rechte.beitragen) return "In dieser Gruppe kannst du nichts hochladen.";
  const sperre = await uploadSperre(ich);
  if (sperre) return sperre;
  if (opt.ki) {
    // Kinderschutz streng: ohne ausdrückliches „mindestens 14“ (mind14 null oder false) zählt die Person wie unter 14 –
    // die KI baut erst mit Zustimmung der Eltern (lib/eltern.ts kiSperreStreng, unabhängig vom Schalter eltern_zustimmung)
    const eltern = (await kiSperreStreng(ich))?.text ?? null;
    if (eltern) return eltern;
    const einwilligung = await schuelerKiEinwilligungGrund(ich);
    if (einwilligung) return einwilligung;
  }
  return null;
}

/** Was in Gruppen hochgeladen werden darf: alles wie beim Material, aber keine Videos (Kosten, Personen im Bild) */
export function gruppenDateiErlaubt(name: string) {
  const info = MATERIAL_TYPEN[endung(name)];
  return Boolean(info) && info.art !== "video";
}

/** ?gruppe=123 aus der Upload-Adresse (null = kein Gruppen-Upload, NaN-artiges = ungültig → 0) */
export function gruppeAusParam(wert: string | null): number | null {
  if (wert === null || wert === "") return null;
  return /^\d{1,9}$/.test(wert) ? Number(wert) : 0;
}
