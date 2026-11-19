"use client";
import { useState } from "react";

/**
 * Aufgabenblatt in Microsoft Teams als Aufgabe einbinden: über den Teilen-Dialog von Teams („Share to Teams“) – dort
 * „Aufgabe erstellen“ wählen, Titel und Anleitung sind schon ausgefüllt – oder den Link selbst bei einer Aufgabe anhängen.
 * Wer den Link öffnet und nicht angemeldet ist, landet nach dem Login direkt wieder auf dem Blatt.
 */
export default function TeamsAufgabe({ link, titel, anleitung, frist }: { link: string; titel: string; anleitung: string; frist: string | null }) {
  const [kopiert, setKopiert] = useState(false);
  const teilen =
    "https://teams.microsoft.com/share?" +
    new URLSearchParams({ href: link, msgText: titel, assignTitle: titel, assignInstr: anleitung, preview: "true" }).toString();
  return (
    <section className="panel stapel teams-aufgabe" aria-label="In Teams-Aufgaben einbinden">
      <div className="reihe" style={{ gap: 10 }}>
        <span className="teams-symbol" aria-hidden>
          T
        </span>
        <h2 style={{ margin: 0 }}>In Teams-Aufgaben einbinden</h2>
      </div>
      <p className="leise" style={{ margin: 0 }}>
        Die Schüler:innen öffnen das Blatt aus der Teams-Aufgabe, haken ab und laden Fotos hoch – alles landet hier. Wer noch nicht angemeldet ist,
        meldet sich einmal an und kommt direkt zum Blatt.
      </p>
      <div className="reihe" style={{ gap: 8 }}>
        <a
          className="knopf"
          href={teilen}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            // als kleines Fenster wie der offizielle Teilen-Knopf; ohne Pop-up einfach als neuer Tab
            const w = window.open(teilen, "teams-teilen", "width=720,height=640,noopener");
            if (w) e.preventDefault();
          }}
        >
          Als Teams-Aufgabe anlegen
        </a>
        <button
          type="button"
          className="knopf geist"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setKopiert(true);
              setTimeout(() => setKopiert(false), 2000);
            } catch {}
          }}
        >
          {kopiert ? "Kopiert ✓" : "Link kopieren"}
        </button>
      </div>
      <input className="eingabe mono klein" readOnly value={link} aria-label="Link zum Aufgabenblatt" onFocus={(e) => e.currentTarget.select()} />
      <details className="aufklapp">
        <summary>So geht&apos;s in Teams</summary>
        <ol className="klein">
          <li>
            <b>Als Teams-Aufgabe anlegen</b> klicken, mit dem Schulkonto anmelden, das Team wählen und <b>„Aufgabe erstellen“</b> auswählen. Titel,
            Anleitung und Link sind schon eingetragen – Frist und Punkte stellst du in Teams ein.
          </li>
          <li>
            Oder in Teams selbst: <b>Aufgaben → Erstellen → Aufgabe → Anfügen → Link</b>, den Link oben einfügen.
          </li>
          <li>
            {frist ? `Die Frist in Prepped (${frist}) gilt fürs Abhaken` : "In Prepped hat das Blatt keine Frist"} – stell in Teams am besten dieselbe ein.
            Bewerten und zurückgeben machst du wie gewohnt in Teams.
          </li>
        </ol>
      </details>
    </section>
  );
}
