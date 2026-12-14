"use client";
import { useState, type ReactNode } from "react";
import ElternBereich, { elternFrei } from "@/components/ElternBereich";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/anmelden-texte";
import type { ElternAnzeige } from "@/lib/eltern";

/**
 * „Bist du mindestens 14?“ beim Hochladen (/hochladen und /gruppen/[id]/hochladen), BEVOR die KI etwas baut.
 * Kinderschutz streng (lib/eltern.ts kiSperreStreng): Schüler:innen ohne ausdrückliches „mindestens 14“ zählen wie unter 14.
 *
 * `start` = Stand der Person, wenn die KI für sie gesperrt ist (sonst null → gleich `children`, also das Upload-Formular).
 * Frage und Eltern-Schritt kommen aus components/ElternBereich.tsx (dieselben Server-Aktionen wie im Konto und im Tutor):
 *   - noch nicht beantwortet → Frage; „Ja“ → Fenster weg, das Formular steht sofort da (kein Neuladen)
 *   - „Nein“ bzw. unter 14 ohne Eltern-OK → Eltern-Adresse eintragen / warten, mit dem Hinweis, was trotzdem geht
 * Die Upload-Adressen und Server-Aktionen prüfen dasselbe am Server (lib/selbst-bauen.ts, lib/schueler-upload.ts).
 */
export default function AlterFenster({ start, children }: { start: ElternAnzeige | null; children: ReactNode }) {
  const t = TEXTE[useSprache()].eltern;
  const [stand, setStand] = useState(start);
  const [frei, setFrei] = useState(!start || elternFrei(start));
  if (frei || !stand) return <>{children}</>;

  const frage = stand.mind14 === null;
  return (
    <section className="panel stapel alter-fenster" data-test="alter-fenster" data-alter={frage ? "frage" : "eltern"} aria-labelledby="alter-fenster-titel">
      <h2 id="alter-fenster-titel">{frage ? t.fensterFrageTitel : t.fensterElternTitel}</h2>
      <p className="klein">{frage ? t.fensterFrageText : t.fensterElternText}</p>
      <ElternBereich start={stand} imTutor frei={() => setFrei(true)} geaendert={setStand} />
    </section>
  );
}
