"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/anmelden-texte";
import { sucheGemeldet, woerterZaehlen } from "@/lib/browser/nutzung";

export type SchulVorschlag = { id: number; slug: string; name: string; ort: string; plz: string; strasse?: string; schultyp: string; offiziell: boolean };

type Props = {
  /** Name des versteckten Felds mit der Schul-Id („“ = ohne Schule) */
  name?: string;
  /** id des Suchfelds (für ein <label htmlFor>) */
  id?: string;
  /** „Ohne Schule“ als eigene Wahl anbieten (Registrierung) */
  ohneSchule?: boolean;
  /** Schulen, die nicht angeboten werden (z. B. schon dabei) */
  ohne?: number[];
  /** wird bei jeder Wahl gemeldet (null = noch nichts oder ohne Schule) */
  onWahl?: (s: SchulVorschlag | null) => void;
  gesperrt?: boolean;
};

const OHNE = "ohne" as const;
type Wahl = SchulVorschlag | typeof OHNE | null;

const ort = (s: SchulVorschlag) => [s.strasse, [s.plz, s.ort].filter(Boolean).join(" ")].filter(Boolean).join(", ");

/**
 * Schule suchen und wählen (Name, Ort, PLZ, Adresse oder Schulkennzahl; Akzente und kleine Tippfehler egal): Vorschläge aus /api/schulen/suche, auswählen mit
 * Klick oder ↑ ↓ Enter. Die Wahl steht im versteckten Feld `name` (Schul-Id, leer = ohne Schule).
 */
export default function SchulWahl({ name = "schuleId", id, ohneSchule = false, ohne = [], onWahl, gesperrt }: Props) {
  const t = TEXTE[useSprache()].schulWahl;
  const eigeneId = useId();
  const feldId = id ?? `${eigeneId}-feld`;
  const liste = `${eigeneId}-liste`;
  const [q, setQ] = useState("");
  const [treffer, setTreffer] = useState<SchulVorschlag[]>([]);
  const [offen, setOffen] = useState(false);
  const [markiert, setMarkiert] = useState(0);
  const [sucht, setSucht] = useState(false);
  const [fehler, setFehler] = useState(false);
  const [wahl, setWahl] = useState<Wahl>(null);
  const feld = useRef<HTMLInputElement>(null);
  const ohneText = ohne.join(",");

  useEffect(() => {
    const t = q.trim();
    // Nutzungsmessung: geänderte Suche – die vorige zählt nicht mehr
    sucheGemeldet("schulsuche", 0, null);
    if (t.length < 2) return;
    const abbruch = new AbortController();
    const zeit = setTimeout(async () => {
      try {
        const r = await fetch(`/api/schulen/suche?q=${encodeURIComponent(t)}`, { signal: abbruch.signal });
        if (!r.ok) throw new Error(String(r.status));
        const d = (await r.json()) as { schulen: SchulVorschlag[] };
        const weg = new Set(ohneText ? ohneText.split(",").map(Number) : []);
        setTreffer(d.schulen.filter((s) => !weg.has(s.id)));
        setFehler(false);
        // nur die Zahl der Wörter, nie der Suchtext; gezählt wird erst nach einer Pause
        sucheGemeldet("schulsuche", woerterZaehlen(t), d.schulen.length);
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        setTreffer([]);
        setFehler(true);
      }
      setMarkiert(0);
      setSucht(false);
    }, 220);
    return () => {
      clearTimeout(zeit);
      abbruch.abort();
    };
  }, [q, ohneText]);

  // Optionen: Treffer, dazu am Ende „Ohne Schule“
  const optionen: (SchulVorschlag | typeof OHNE)[] = [...treffer, ...(ohneSchule ? [OHNE] : [])];
  const zuKurz = q.trim().length < 2;
  const listeOffen = offen && !zuKurz;

  function waehle(w: SchulVorschlag | typeof OHNE) {
    setWahl(w);
    setQ("");
    setTreffer([]);
    setOffen(false);
    onWahl?.(w === OHNE ? null : w);
  }

  function aendern() {
    setWahl(null);
    onWahl?.(null);
    setTimeout(() => feld.current?.focus(), 0);
  }

  const wert = wahl && wahl !== OHNE ? String(wahl.id) : "";
  return (
    <div className="schulwahl">
      <input type="hidden" name={name} value={wert} />
      {wahl ? (
        <div className="schulwahl-gewaehlt" role="status">
          {wahl === OHNE ? (
            <span>
              <b>{t.ohneSchule}</b>
              <small>{t.spaeterKonto}</small>
            </span>
          ) : (
            <span>
              <b>{wahl.name}</b>
              <small>{[ort(wahl), wahl.schultyp].filter(Boolean).join(" · ")}</small>
            </span>
          )}
          <button type="button" className="knopf geist klein" onClick={aendern} disabled={gesperrt}>
            {t.aendern}
          </button>
        </div>
      ) : (
        <>
          <div className="nutzer-suche">
            <input
              ref={feld}
              id={feldId}
              className="eingabe"
              type="search"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={listeOffen}
              aria-controls={liste}
              aria-activedescendant={listeOffen && optionen[markiert] ? `${liste}-${markiert}` : undefined}
              placeholder={t.platzhalter}
              autoComplete="off"
              enterKeyHint="search"
              maxLength={100}
              value={q}
              disabled={gesperrt}
              onChange={(e) => {
                setQ(e.target.value);
                setOffen(true);
                // bis die Antwort da ist „Sucht …“ zeigen, nicht „Keine Schule gefunden“
                if (e.target.value.trim().length >= 2) setSucht(true);
              }}
              onFocus={() => setOffen(true)}
              onBlur={() => setTimeout(() => setOffen(false), 150)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setOffen(true);
                  setMarkiert((m) => Math.min(m + 1, optionen.length - 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setMarkiert((m) => Math.max(m - 1, 0));
                } else if (e.key === "Enter" && listeOffen && optionen[markiert]) {
                  // nicht das Formular abschicken, sondern wählen
                  e.preventDefault();
                  waehle(optionen[markiert]);
                } else if (e.key === "Escape") setOffen(false);
              }}
            />
            {listeOffen && (
              <ul className="nutzer-treffer" id={liste} role="listbox" aria-label={t.gefunden}>
                {sucht && (
                  <li className="leise klein" role="presentation">
                    {t.sucht}
                  </li>
                )}
                {!sucht && fehler && (
                  <li className="leise klein" role="presentation">
                    {t.sucheFehler}
                  </li>
                )}
                {!sucht && !fehler && treffer.length === 0 && (
                  <li className="leise klein" role="presentation">
                    {t.keine}
                  </li>
                )}
                {optionen.map((s, i) => (
                  <li
                    key={s === OHNE ? "ohne" : s.id}
                    id={`${liste}-${i}`}
                    role="option"
                    aria-selected={i === markiert}
                    className={i === markiert ? "an" : undefined}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      waehle(s);
                    }}
                    // nur echte Mausbewegung markiert – eine Liste, die unter einer ruhenden Maus aufgeht, darf die Tastaturwahl nicht verstellen
                    onMouseMove={() => setMarkiert(i)}
                  >
                    {s === OHNE ? (
                      <span>
                        <b>{t.ohneSchule}</b>
                        <small>{t.spaeter}</small>
                      </span>
                    ) : (
                      <span>
                        <b>{s.name}</b>
                        <small>{[ort(s), s.schultyp].filter(Boolean).join(" · ")}</small>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {ohneSchule && (
            <button type="button" className="knopf geist klein schulwahl-ohne" onClick={() => waehle(OHNE)} disabled={gesperrt}>
              {t.ohneWeiter}
            </button>
          )}
        </>
      )}
    </div>
  );
}
