"use client";
import Auswahl from "@/components/Auswahl";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { meinThemaNichtMehrTeilenAktion, meinThemaTeilenAktion } from "../aktionen";

type Texte = {
  teilen: string;
  teilenTitel: string;
  teilenText: string;
  teilenKlasse: string;
  teilenHaken: string;
  teilenOk: string;
  abbrechen: string;
};

/**
 * „Mein Stoff“ (Schalter „klasse_teilen“): Knopf „Mit meiner Klasse teilen“. Öffnet ein kleines Feld mit Erklärung,
 * Klassenwahl (nur bei mehreren Klassen) und dem Haken „auf eigene Verantwortung“ – erst dann geht „Jetzt teilen“.
 */
export function TeilenKnopf({ themaId, klassen, t }: { themaId: string; klassen: { id: number; name: string }[]; t: Texte }) {
  const router = useRouter();
  const [offen, setOffen] = useState(false);
  const [klasseId, setKlasseId] = useState(klassen[0]?.id ?? 0);
  const [haken, setHaken] = useState(false);
  const [laeuft, starten] = useTransition();
  const [fehler, setFehler] = useState("");
  const id = useId();

  if (!offen)
    return (
      <button type="button" className="knopf klein" style={{ justifySelf: "start" }} data-aktion="klasse-teilen" onClick={() => setOffen(true)}>
        {t.teilen}
      </button>
    );

  return (
    <div className="panel stapel" style={{ gap: 8, marginTop: 6 }} data-test="teilen-panel" role="group" aria-labelledby={`${id}-titel`}>
      <b id={`${id}-titel`}>{t.teilenTitel}</b>
      <p className="klein">{t.teilenText}</p>
      {klassen.length > 1 && (
        <label className="reihe klein" style={{ gap: 6 }}>
          {t.teilenKlasse}
          <Auswahl name="klasse" value={klasseId} onChange={(e) => setKlasseId(Number(e.target.value))}>
            {klassen.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </Auswahl>
        </label>
      )}
      <label className="klein" style={{ display: "flex", gap: 8, alignItems: "flex-start", cursor: "pointer" }}>
        <input type="checkbox" style={{ marginTop: 3, flex: "none" }} name="verantwortung" checked={haken} onChange={(e) => setHaken(e.target.checked)} />
        <span>{t.teilenHaken}</span>
      </label>
      <div className="reihe" style={{ gap: 8 }}>
        <button
          type="button"
          className="knopf klein"
          disabled={!haken || laeuft}
          data-aktion="klasse-teilen-ok"
          onClick={() =>
            starten(async () => {
              setFehler("");
              const r = await meinThemaTeilenAktion(themaId, klasseId, haken);
              if (r.ok) {
                setOffen(false);
                router.refresh();
              } else setFehler(r.text);
            })
          }
        >
          {t.teilenOk}
        </button>
        <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => setOffen(false)}>
          {t.abbrechen}
        </button>
      </div>
      {fehler && (
        <p className="meldung fehler klein" role="alert">
          {fehler}
        </p>
      )}
    </div>
  );
}

/** „Mein Stoff“: selbst geteiltes Thema wieder „nur für dich“ (Rückfrage) */
export function NichtMehrTeilenKnopf({ themaId, text, frage }: { themaId: string; text: string; frage: string }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [fehler, setFehler] = useState("");
  return (
    <span className="reihe" style={{ gap: 6 }}>
      <button
        type="button"
        className="knopf geist klein"
        disabled={laeuft}
        data-aktion="nicht-mehr-teilen"
        onClick={() => {
          if (!window.confirm(frage)) return;
          starten(async () => {
            const r = await meinThemaNichtMehrTeilenAktion(themaId);
            if (r.ok) router.refresh();
            else setFehler(r.text);
          });
        }}
      >
        {text}
      </button>
      {fehler && <span className="meldung fehler klein">{fehler}</span>}
    </span>
  );
}
