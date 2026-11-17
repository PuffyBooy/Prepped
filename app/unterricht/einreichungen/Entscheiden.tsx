"use client";
import Auswahl from "@/components/Auswahl";
import { useState, useTransition } from "react";
import { ablehnenAktion, annehmenAktion } from "./aktionen";

/** Annehmen (optional gleich einem Thema zuordnen) oder ablehnen, jeweils mit Nachricht an die Person */
export default function Entscheiden({ id, themen }: { id: number; themen: { id: string; name: string }[] }) {
  const [thema, setThema] = useState("");
  const [antwort, setAntwort] = useState("");
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <div className="reihe" style={{ gap: 8 }}>
        <a href={`/api/mitschriften/${id}`} className="knopf geist klein">
          ⬇ Herunterladen
        </a>
        <Auswahl className="eingabe klein-eingabe" style={{ flex: "0 1 260px" }} value={thema} onChange={(e) => setThema(e.target.value)} aria-label="Thema">
          <option value="">ins Material, ohne Thema</option>
          {themen.map((t) => (
            <option key={t.id} value={t.id}>
              ins Thema: {t.name}
            </option>
          ))}
        </Auswahl>
      </div>
      <input className="eingabe klein-eingabe" value={antwort} maxLength={500} onChange={(e) => setAntwort(e.target.value)} placeholder="Nachricht an die Person (optional), z. B. Danke, sehr übersichtlich!" />
      <div className="reihe" style={{ gap: 8 }}>
        <button type="button" className="knopf klein" disabled={laeuft} onClick={() => starten(async () => setMeldung(await annehmenAktion(id, thema, antwort)))}>
          ✓ Annehmen
        </button>
        <button type="button" className="knopf warn klein" disabled={laeuft} onClick={() => starten(async () => setMeldung(await ablehnenAktion(id, antwort)))}>
          Ablehnen
        </button>
        {meldung && <span className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`}>{meldung.text}</span>}
      </div>
    </div>
  );
}
