"use client";
import Auswahl from "@/components/Auswahl";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { fuerAlleAktion, fuerKlasseAktion, loeschenAktion, type Ergebnis } from "./aktionen";
import { useGrosseAktion } from "@/components/GrosseAktion";

type Klasse = { id: number; name: string; stufe: number | null; mitFach: boolean };

/**
 * Pro Upload einer Schülerin/eines Schülers: „Für alle freigeben“, „Für die Klasse freigeben“ (offizielle Klasse der
 * Person – bei mehreren wählbar), „Löschen“. Die Klasse bestimmt auch die Stufe für „Für alle“.
 */
export default function SchuelerStoffKnoepfe({ themaIds, klassen, mitPruefung }: { themaIds: string[]; klassen: Klasse[]; mitPruefung: boolean }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  // freigeben und löschen = große Aktionen: Pflicht-2FA (lib/grosse-aktion.ts)
  const bestaetigt = useGrosseAktion();
  const [klasseId, setKlasseId] = useState(klassen[0]?.id ?? 0);
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const wahlId = useId();
  const k = klassen.find((x) => x.id === klasseId);

  const los = (f: () => Promise<Ergebnis>) =>
    starten(async () => {
      const e = await bestaetigt(f);
      if (!e) return;
      setErgebnis(e);
      if (e.ok) router.refresh();
    });

  return (
    <div className="stapel" style={{ gap: 8 }}>
      {klassen.length > 1 && (
        <label className="reihe klein" style={{ gap: 6 }} htmlFor={wahlId}>
          Klasse:
          <Auswahl id={wahlId} className="eingabe" style={{ padding: "5px 8px", width: "auto" }} value={String(klasseId)} onChange={(e) => setKlasseId(Number(e.target.value))}>
            {klassen.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
                {x.mitFach ? "" : " (kein Kurs in diesem Fach)"}
              </option>
            ))}
          </Auswahl>
        </label>
      )}
      <div className="reihe" style={{ gap: 6, flexWrap: "wrap" }}>
        <button
          type="button"
          className="knopf klein"
          disabled={laeuft}
          data-aktion="fuer-alle"
          title={k?.stufe ? `Allgemeiner Stoff für die ${k.stufe}. Stufe (spätere Stufen zum Wiederholen)` : "Allgemeiner Stoff für alle Stufen"}
          onClick={() => {
            if (
              window.confirm(
                `Für alle freigeben${k?.stufe ? ` (${k.stufe}. Stufe)` : ""}? Die Seiten gehören dann niemandem mehr (allgemeiner Stoff).\n\nNur, wenn die Person ausdrücklich zugestimmt hat (Nutzungsbedingungen „Deine Inhalte“).`,
              )
            )
              los(() => fuerAlleAktion(themaIds, k?.stufe ?? null));
          }}
        >
          Für alle freigeben
        </button>
        {k && (
          <button
            type="button"
            className="knopf klein"
            disabled={laeuft}
            data-aktion="fuer-klasse"
            title={mitPruefung ? "Die Klasse sieht die Seiten, die Prüfung gilt für die ganze Klasse" : "Die Klasse sieht die Seiten"}
            onClick={() => {
              // Nutzungsbedingungen „Deine Inhalte“: Freigabe nur mit ausdrücklicher Zustimmung der Person
              if (window.confirm(`Für die Klasse ${k.name} freigeben?\n\nNur, wenn die Person ausdrücklich zugestimmt hat (Nutzungsbedingungen „Deine Inhalte“).`))
                los(() => fuerKlasseAktion(themaIds, k.id));
            }}
          >
            Für die Klasse {k.name} freigeben
          </button>
        )}
        <button
          type="button"
          className="knopf warn klein"
          disabled={laeuft}
          data-aktion="loeschen"
          onClick={() => {
            if (window.confirm("Diese Lernseiten wirklich löschen? Das geht nicht rückgängig.")) los(() => loeschenAktion(themaIds));
          }}
        >
          Löschen
        </button>
      </div>
      {ergebnis && (
        <span className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status">
          {ergebnis.text}
        </span>
      )}
    </div>
  );
}
