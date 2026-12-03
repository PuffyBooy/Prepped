"use client";
/**
 * „Erste Schritte“ oben auf Heute (Schüler:innen): vier Schritte mit Häkchen und Fortschrittsbalken. Der nächste offene
 * Schritt hat einen Rahmen und den lime Knopf. Verschwindet, wenn alles erledigt ist; „Ausblenden“ merkt sich das Konto
 * (user.hinweise_gesehen „erste-schritte“). Der Stand kommt aus lib/erste-schritte.ts.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { hinweisGesehen } from "@/app/tour/aktionen";

export type SchrittName = "klasse" | "foto" | "uebung" | "pruefung";

export const SCHRITTE: { k: SchrittName; titel: string; text: string; knopf: string; href: string }[] = [
  { k: "klasse", titel: "Klasse beitreten", text: "Mit dem Code deiner Lehrkraft siehst du euren Stoff, Prüfungen und Abgaben.", knopf: "Code eingeben", href: "/gruppen/beitreten" },
  { k: "foto", titel: "Mitschrift hochladen", text: "Foto vom Heft oder ein PDF – daraus übst du später.", knopf: "Hochladen", href: "/mitschriften" },
  { k: "uebung", titel: "Erste Übung machen", text: "Die KI baut dir ein paar Fragen zu einem Thema.", knopf: "Übung starten", href: "/uebungen/neu" },
  { k: "pruefung", titel: "Prüfung eintragen", text: "Dann zählt Heute runter und der Tutor weiß, was drankommt.", knopf: "Eintragen", href: "/pruefungen/eintragen" },
];

export default function ErsteSchritte({ erledigt }: { erledigt: Record<SchrittName, boolean> }) {
  const router = useRouter();
  const [weg, setWeg] = useState(false);
  const [, starten] = useTransition();
  const fertig = SCHRITTE.filter((s) => erledigt[s.k]).length;
  if (weg || fertig === SCHRITTE.length) return null;
  const jetzt = SCHRITTE.find((s) => !erledigt[s.k]);
  return (
    <section className="heute-karte es-karte" aria-label="Erste Schritte" data-test="erste-schritte">
      <div className="es-kopf">
        <h2>Erste Schritte</h2>
        <span className="es-stand" data-test="es-stand">
          {fertig} von {SCHRITTE.length} erledigt
        </span>
      </div>
      <div className="es-fort" role="progressbar" aria-label="Fortschritt" aria-valuemin={0} aria-valuemax={SCHRITTE.length} aria-valuenow={fertig}>
        <i style={{ width: `${Math.max((fertig / SCHRITTE.length) * 100, 3)}%` }} />
      </div>
      <ol className="es-liste">
        {SCHRITTE.map((s) => {
          const f = erledigt[s.k];
          const j = s === jetzt;
          return (
            <li key={s.k} className={`es-schritt${f ? " fertig" : ""}${j ? " jetzt" : ""}`} data-test={`es-${s.k}`} data-erledigt={f ? "ja" : "nein"}>
              <span className="es-titel">
                <span className={f ? "haken-box" : "haken-box leer"} aria-hidden />
                <span>
                  {s.titel}
                  {f && <span className="sr-only"> (erledigt)</span>}
                </span>
              </span>
              {!f && <p>{s.text}</p>}
              {!f && (
                <Link href={s.href} className={`knopf ${j ? "lime" : "geist"} klein`}>
                  {s.knopf}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
      <div className="es-fuss">
        <button
          type="button"
          data-test="es-ausblenden"
          onClick={() => {
            setWeg(true);
            starten(async () => {
              await hinweisGesehen("erste-schritte").catch(() => {});
              router.refresh();
            });
          }}
        >
          Ausblenden
        </button>
      </div>
    </section>
  );
}
