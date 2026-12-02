import BetaAbzeichen from "@/components/BetaAbzeichen";
import { istBeta, type SchalterSchluessel } from "@/lib/schalter";

/**
 * „Beta“-Abzeichen an einer Funktion hinter einem Feature-Schalter – aber nur, solange sie nicht „Dauerhaft für alle“ ist.
 * Nur in Server-Komponenten. In Browser-Komponenten: im nächsten Server-Teil `await istBeta("…")` fragen und als Wert weitergeben.
 */
export default async function SchalterBeta({ schalter, titel }: { schalter: SchalterSchluessel; titel?: string }) {
  if (!(await istBeta(schalter))) return null;
  return <BetaAbzeichen titel={titel} />;
}
