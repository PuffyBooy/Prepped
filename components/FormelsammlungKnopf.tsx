import Ikon from "@/components/Ikon";
import { formelsammlungPdf } from "@/lib/formelsammlung";

/** Knopf „Formelsammlung“ – öffnet das offizielle PDF in einem neuen Tab (z. B. beim Üben im Prüfungsmodus) */
export default function FormelsammlungKnopf({ klein = true }: { klein?: boolean }) {
  return (
    <a className={`knopf geist${klein ? " klein" : ""} formel-knopf`} href={formelsammlungPdf()} target="_blank" rel="noopener" title="Offizielle Formelsammlung der Mathematik-Matura">
      <Ikon name="formel" groesse={16} />
      Formelsammlung
    </a>
  );
}
