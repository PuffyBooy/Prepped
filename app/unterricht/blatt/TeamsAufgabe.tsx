"use client";
import { useState } from "react";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/**
 * Aufgabenblatt in Microsoft Teams als Aufgabe einbinden: über den Teilen-Dialog von Teams („Share to Teams“) – dort
 * „Aufgabe erstellen“ wählen, Titel und Anleitung sind schon ausgefüllt – oder den Link selbst bei einer Aufgabe anhängen.
 * Wer den Link öffnet und nicht angemeldet ist, landet nach dem Login direkt wieder auf dem Blatt.
 */
export default function TeamsAufgabe({ link, titel, anleitung, frist }: { link: string; titel: string; anleitung: string; frist: string | null }) {
  const [kopiert, setKopiert] = useState(false);
  const t = TEXTE[useSprache()].teams;
  const teilen =
    "https://teams.microsoft.com/share?" +
    new URLSearchParams({ href: link, msgText: titel, assignTitle: titel, assignInstr: anleitung, preview: "true" }).toString();
  return (
    <section className="panel stapel teams-aufgabe" aria-label={t.titel}>
      <div className="reihe" style={{ gap: 10 }}>
        <span className="teams-symbol" aria-hidden>
          T
        </span>
        <h2 style={{ margin: 0 }}>{t.titel}</h2>
      </div>
      <p className="leise" style={{ margin: 0 }}>
        {t.text}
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
          {t.anlegen}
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
          {kopiert ? t.kopiert : t.linkKopieren}
        </button>
      </div>
      <input className="eingabe mono klein" readOnly value={link} aria-label={t.linkLabel} onFocus={(e) => e.currentTarget.select()} />
      <details className="aufklapp">
        <summary>{t.soGehts}</summary>
        <ol className="klein">
          <li>{t.schritt1}</li>
          <li>{t.schritt2}</li>
          <li>{t.schritt3(frist)}</li>
        </ol>
      </details>
    </section>
  );
}
