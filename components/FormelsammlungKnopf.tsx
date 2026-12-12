import Ikon from "@/components/Ikon";
import { formelsammlungPdf } from "@/lib/formelsammlung";
import { spracheAktuell } from "@/lib/sprache-server";

const TEXTE = {
  de: { titel: "Offizielle Formelsammlung der Mathematik-Matura", knopf: "Formelsammlung" },
  en: { titel: "Official formula booklet for the Maths Matura", knopf: "Formula booklet" },
};

/** Knopf „Formelsammlung“ – öffnet das offizielle PDF in einem neuen Tab (z. B. beim Üben im Prüfungsmodus) */
export default async function FormelsammlungKnopf({ klein = true }: { klein?: boolean }) {
  const t = TEXTE[await spracheAktuell()];
  return (
    <a className={`knopf geist${klein ? " klein" : ""} formel-knopf`} href={formelsammlungPdf()} target="_blank" rel="noopener" title={t.titel}>
      <Ikon name="formel" groesse={16} />
      {t.knopf}
    </a>
  );
}
