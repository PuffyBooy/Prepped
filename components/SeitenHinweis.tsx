import type { SeitenTourId } from "@/components/SeitenTour";
import SeitenHinweisZeile from "@/components/SeitenHinweisZeile";
import { nutzerPflicht } from "@/lib/session";
import { hinweisOffen } from "@/lib/start";

/**
 * Zeile „Neu hier? … Kurz zeigen ×“ oben auf einer Seite. Anders als <SeitenTour> poppt hier nichts auf: die Kurz-Tour
 * der Seite (components/SeitenTour.tsx) startet erst auf Klick. Nach × oder nach der Tour ist die Zeile für das Konto
 * weg (lib/start.ts hinweisOffen / app/tour/aktionen.ts hinweisGesehen – gespeichert am Server, nicht im Browser).
 *   <SeitenHinweis id="uebungen">Fang mit <b>Neues Übungsset</b> an …</SeitenHinweis>
 */
export default async function SeitenHinweis({ id, children }: { id: SeitenTourId; children: React.ReactNode }) {
  const ich = await nutzerPflicht();
  if (!(await hinweisOffen(ich, id))) return null;
  return <SeitenHinweisZeile id={id}>{children}</SeitenHinweisZeile>;
}
