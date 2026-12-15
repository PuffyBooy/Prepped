import "server-only";
/**
 * „Ganzes Beispiel durchrechnen“ (Schalter ganzes_beispiel) am Server: Darf die Person den Knopf sehen?
 * Nur mit Schalter, Tutor-Schalter, nicht beim „Als Nutzer ansehen“, nicht in der Demo, Schule erlaubt KI und
 * Kinderschutz (kiSperreStreng: unter 14 oder ohne Altersangabe erst mit Eltern-OK). Die Einwilligung zur KI prüft
 * erst die Aktion (dann kommt ein Hinweis mit Link zum Tutor).
 */
import { kiSperreStreng } from "@/lib/eltern";
import { schalterAn } from "@/lib/schalter";
import { kiFuerSchuleErlaubt } from "@/lib/schul-verwaltung";
import type { AktuellerNutzer } from "@/lib/session";

/** null = kein Knopf; sonst, ob „Jetzt du“ zu „Schritt für Schritt lösen“ führen darf */
export async function ganzesBeispielDaten(ich: AktuellerNutzer): Promise<{ schrittLoesen: boolean } | null> {
  if (ich.ansichtVon || ich.demo) return null;
  const [an, tutor] = await Promise.all([schalterAn("ganzes_beispiel", ich), schalterAn("ki_tutor", ich)]);
  if (!an || !tutor) return null;
  const [sperre, schule, schrittLoesen] = await Promise.all([
    kiSperreStreng(ich),
    ich.rolle === "admin" ? true : kiFuerSchuleErlaubt(ich.id),
    schalterAn("schritt_loesen", ich),
  ]);
  if (sperre || !schule) return null;
  return { schrittLoesen };
}
