"use client";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import Auswahl from "@/components/Auswahl";
import { challengeLoeschenAktion, challengeStartenAktion, type ChallengeErgebnis } from "@/app/gruppen/challenge-aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** Etappe 5: Knöpfe und Formular für Challenges auf der Gruppenseite (Server-Funktionen: app/gruppen/challenge-aktionen.ts) */

function Meldung({ ergebnis }: { ergebnis: ChallengeErgebnis | null }) {
  const m = useMeldung();
  if (!ergebnis) return null;
  return (
    <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status">
      {m(ergebnis.text)}
    </p>
  );
}

const vorschlagIn = (titel: string, text: (titel: string) => string) => (titel ? text(titel).slice(0, 80) : "");

/** „Challenge starten“: Probetest wählen, Titel (vorgeschlagen), Enddatum (Vorgabe in 7 Tagen) */
export function ChallengeStarten({
  klasseId,
  auswahl,
  vorgabe,
  min,
  max,
}: {
  klasseId: number;
  auswahl: { seiteId: number; titel: string; fachName: string }[];
  vorgabe: string;
  min: string;
  max: string;
}) {
  const t = TEXTE[useSprache()];
  const vorschlag = (titel: string) => vorschlagIn(titel, t.vorschlag);
  const [ergebnis, aktion, laeuft] = useActionState<ChallengeErgebnis | null, FormData>(challengeStartenAktion.bind(null, klasseId), null);
  const [seite, setSeite] = useState(auswahl[0] ? String(auswahl[0].seiteId) : "");
  const [titel, setTitel] = useState(vorschlag(auswahl[0]?.titel ?? ""));
  const [titelGeaendert, setTitelGeaendert] = useState(false);
  return (
    <details className="panel" id="challenge-starten">
      <summary style={{ cursor: "pointer", fontWeight: 700 }}>{t.starten}</summary>
      {auswahl.length === 0 ? (
        <p className="leise klein" style={{ marginTop: 12 }}>
          {t.keinProbetest}
        </p>
      ) : (
        <form action={aktion} className="stapel" style={{ gap: 10, marginTop: 12 }}>
          <div className="formular-raster">
            <div className="feld">
              <label htmlFor="ch-seite">{t.probetest}</label>
              <Auswahl
                className="eingabe"
                id="ch-seite"
                name="seite"
                value={seite}
                onChange={(e) => {
                  setSeite(e.target.value);
                  if (!titelGeaendert) setTitel(vorschlag(auswahl.find((p) => String(p.seiteId) === e.target.value)?.titel ?? ""));
                }}
              >
                {auswahl.map((p) => (
                  <option key={p.seiteId} value={p.seiteId}>
                    {p.fachName} · {p.titel}
                  </option>
                ))}
              </Auswahl>
            </div>
            <div className="feld">
              <label htmlFor="ch-titel">{t.titel}</label>
              <input
                className="eingabe"
                id="ch-titel"
                name="titel"
                maxLength={80}
                value={titel}
                onChange={(e) => {
                  setTitel(e.target.value);
                  setTitelGeaendert(true);
                }}
              />
            </div>
            <div className="feld">
              <label htmlFor="ch-bis">{t.laeuftBis}</label>
              <input className="eingabe" id="ch-bis" name="bis" type="date" defaultValue={vorgabe} min={min} max={max} required />
            </div>
          </div>
          <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
            {t.startenKnopf}
          </button>
          <Meldung ergebnis={ergebnis} />
        </form>
      )}
    </details>
  );
}

export function ChallengeLoeschen({ id, titel }: { id: number; titel: string }) {
  const t = TEXTE[useSprache()];
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<ChallengeErgebnis | null>(null);
  return (
    <>
      <button
        type="button"
        className="knopf geist klein warn-text"
        disabled={laeuft}
        aria-label={t.loeschenLabel(titel)}
        data-test="challenge-loeschen"
        onClick={() => {
          if (!window.confirm(t.loeschenFrage(titel))) return;
          starten(async () => {
            const e = await challengeLoeschenAktion(id);
            setErgebnis(e);
            router.refresh();
          });
        }}
      >
        {t.loeschen}
      </button>
      {ergebnis && !ergebnis.ok && <Meldung ergebnis={ergebnis} />}
    </>
  );
}
