"use client";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { meldungEntscheidenAktion, meldungWiederOeffnenAktion, type Ergebnis } from "./aktionen";
import { TEXTE } from "./texte";

/**
 * Pro Meldung: „Ausblenden“ (ein Klick: Seite bzw. Thema unsichtbar), „Erledigt“, „Ablehnen“ – optional mit Begründung,
 * die an die meldende Person geht. Bearbeitete Meldungen lassen sich wieder öffnen.
 */
export default function MeldungVerwalten({ id, status, person, hatEmail, ziel }: { id: number; status: string; person: boolean; hatEmail: boolean; ziel: "seite" | "thema" }) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [antwort, setAntwort] = useState("");
  const [offen, setOffen] = useState(false);
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const feldId = useId();

  const los = (f: () => Promise<Ergebnis>) =>
    starten(async () => {
      const e = await f();
      setErgebnis(e);
      if (e.ok) {
        setAntwort("");
        setOffen(false);
        router.refresh();
      }
    });
  const entscheiden = (was: "ausgeblendet" | "erledigt" | "abgelehnt") => los(() => meldungEntscheidenAktion(id, was, antwort));

  if (status !== "neu")
    return (
      <div className="reihe" style={{ gap: 8 }}>
        <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => los(() => meldungWiederOeffnenAktion(id))}>
          {t.wiederOeffnen}
        </button>
        {ergebnis && <span className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>{m(ergebnis.text)}</span>}
      </div>
    );

  return (
    <div className="stapel" style={{ gap: 8 }}>
      <div className="reihe" style={{ gap: 6, flexWrap: "wrap" }}>
        <button
          type="button"
          className="knopf warn klein"
          disabled={laeuft}
          data-aktion="ausblenden"
          title={ziel === "seite" ? t.seiteTitel : t.themaTitel}
          onClick={() => entscheiden("ausgeblendet")}
        >
          {ziel === "seite" ? t.seiteAusblenden : t.themaAusblenden}
        </button>
        <button type="button" className="knopf klein" disabled={laeuft} data-aktion="erledigt" onClick={() => entscheiden("erledigt")}>
          {t.erledigt}
        </button>
        <button type="button" className="knopf geist klein" disabled={laeuft} data-aktion="ablehnen" onClick={() => entscheiden("abgelehnt")}>
          {t.ablehnen}
        </button>
        {person && (
          <button type="button" className="knopf geist klein" aria-expanded={offen} aria-controls={feldId} disabled={laeuft} onClick={() => setOffen((o) => !o)}>
            {offen ? t.ohneBegruendung : t.plusBegruendung}
          </button>
        )}
      </div>
      {person && offen && (
        <div className="stapel" style={{ gap: 6 }}>
          <textarea
            id={feldId}
            className="eingabe"
            name="antwort"
            rows={3}
            maxLength={2000}
            value={antwort}
            onChange={(e) => setAntwort(e.target.value)}
            placeholder={t.begruendungPlatzhalter}
            aria-label={t.begruendungLabel}
          />
          <span className="leise klein">{hatEmail ? t.perMail : t.keineMail}</span>
        </div>
      )}
      {ergebnis && <span className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>{m(ergebnis.text)}</span>}
    </div>
  );
}
