import Ikon, { type IkonName } from "@/components/Ikon";

/**
 * Strich-Symbole für die Navigation (Leiste unten, Blätter am Handy, Aufklapp-Menüs) – dieselben Pfade wie
 * components/Ikon.tsx, mit der Klasse nav-symbol. Gleiche Strichstärke wie Suche, Glocke und Konto oben.
 */
export type SymbolName = IkonName;

export default function NavSymbol({ name, groesse = 22 }: { name: SymbolName; groesse?: number }) {
  return <Ikon name={name} groesse={groesse} className="nav-symbol" />;
}
