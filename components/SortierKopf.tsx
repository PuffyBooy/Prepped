import Link from "next/link";
import { sortierLink, type Richtung, type Sortierung } from "@/lib/sortierung";

type Props = {
  /** Spalte (Wert für ?sort=) */
  nach: string;
  aktuell: Sortierung;
  pfad: string;
  /** die übrigen Filter der Seite (bleiben beim Sortieren erhalten) */
  params: Record<string, string | undefined>;
  /** Richtung beim ersten Klick (Zahlen und Daten: ab, Text: auf) */
  erst?: Richtung;
  className?: string;
  children: React.ReactNode;
};

/**
 * Etappe 8: Spaltenkopf zum Sortieren per Klick (lib/sortierung.ts). Noch einmal klicken dreht die Richtung um.
 */
export default function SortierKopf({ nach, aktuell, pfad, params, erst = "auf", className, children }: Props) {
  const an = aktuell.nach === nach;
  const neu: Richtung = an ? (aktuell.richtung === "auf" ? "ab" : "auf") : erst;
  return (
    <th className={className} aria-sort={an ? (aktuell.richtung === "auf" ? "ascending" : "descending") : undefined} data-sort={nach}>
      <Link href={sortierLink(pfad, params, nach, neu)} scroll={false} style={{ color: "inherit", textDecoration: "none", whiteSpace: "nowrap" }}>
        {children}
        <span aria-hidden className={an ? undefined : "leise"}>
          {" "}
          {an ? (aktuell.richtung === "auf" ? "▲" : "▼") : "↕"}
        </span>
      </Link>
    </th>
  );
}
