"use client";
import { useRef, useState, useTransition } from "react";
import { altersFrageBeantworten, elternMailSchicken, elternZustimmungZuruecknehmen } from "@/app/konto/eltern-aktionen";
import type { ElternAnzeige } from "@/lib/eltern";
import { datumKurz, ZEITZONE } from "@/lib/zeit";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/anmelden-texte";
import { SPRACHEN } from "@/lib/sprache";

/** Darf die Person mit diesem Stand KI-Funktionen nutzen? */
export const elternFrei = (s: ElternAnzeige) => s.mind14 === true || Boolean(s.okAm);

/**
 * Etappe 4: „Bist du mindestens 14?“ und die Zustimmung der Eltern (lib/eltern.ts).
 * Im Konto (Bereich „Alter und Eltern“) und im Tutor, solange die KI gesperrt ist (`imTutor`: kürzer, ohne Ändern;
 * `frei` meldet, wenn die KI ab jetzt geht). Auch beim Hochladen (components/AlterFenster.tsx, ebenfalls `imTutor`;
 * `geaendert` meldet jeden neuen Stand, z. B. nach „Nein“, damit das Fenster seinen Text anpassen kann).
 */
export default function ElternBereich({
  start,
  imTutor = false,
  frei,
  geaendert,
}: {
  start: ElternAnzeige;
  imTutor?: boolean;
  frei?: () => void;
  geaendert?: (s: ElternAnzeige) => void;
}) {
  const sprache = useSprache();
  const t = TEXTE[sprache].eltern;
  const m = useMeldung();
  // datumKurz ist fest Deutsch – auf Englisch gleiches Format mit en-GB
  const datum = (d: Date | string) =>
    sprache === "de" ? datumKurz(d) : new Date(d).toLocaleDateString(SPRACHEN[sprache].intl, { timeZone: ZEITZONE, day: "numeric", month: "short", year: "numeric" });
  const [stand, setStand] = useState(start);
  const [aendern, setAendern] = useState(false);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();

  function ausfuehren(f: () => Promise<{ ok: boolean; text: string; stand?: ElternAnzeige }>) {
    starten(async () => {
      const r = await f();
      setMeldung({ ok: r.ok, text: r.text });
      if (r.stand) {
        setStand(r.stand);
        setAendern(false);
        geaendert?.(r.stand);
        if (elternFrei(r.stand)) frei?.();
      }
    });
  }

  const emailFeld = useRef<HTMLInputElement>(null);
  function senden() {
    const feld = emailFeld.current;
    if (!feld) return;
    if (!feld.reportValidity()) return;
    const email = feld.value;
    ausfuehren(() => elternMailSchicken(email));
  }

  const frage = stand.mind14 === null || aendern;

  return (
    <div className="stapel eltern-bereich" style={{ gap: 10 }} data-eltern={frage ? "frage" : stand.mind14 ? "ja" : stand.okAm ? "zugestimmt" : "ausstehend"}>
      {frage ? (
        <>
          <b>{t.frage}</b>
          <p className="leise klein">{t.erklaerung}</p>
          <div className="reihe" style={{ gap: 8 }}>
            <button type="button" className="knopf" id="alter-ja" disabled={laeuft} onClick={() => ausfuehren(() => altersFrageBeantworten(true))}>
              {t.ja}
            </button>
            <button type="button" className="knopf geist" id="alter-nein" disabled={laeuft} onClick={() => ausfuehren(() => altersFrageBeantworten(false))}>
              {t.nein}
            </button>
            {aendern && (
              <button type="button" className="link" onClick={() => setAendern(false)}>
                {t.abbrechen}
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          {!imTutor && (
            <p className="reihe" style={{ gap: 8 }}>
              <span>{t.angegeben(Boolean(stand.mind14))}</span>
              {/* „unter 14“ → „mindestens 14“ nicht per Klick: erst nach Eltern-Zustimmung oder durch den Admin (lib/eltern.ts mind14Setzen) */}
              {stand.mind14 === false && !stand.okAm ? null : (
                <button type="button" className="link klein" id="alter-aendern" onClick={() => setAendern(true)}>
                  {t.aendern}
                </button>
              )}
            </p>
          )}
          {!imTutor && stand.mind14 === false && !stand.okAm && (
            <p className="leise klein" id="alter-gesperrt">
              {t.aendernGesperrt}
            </p>
          )}
          {stand.mind14 === false &&
            (stand.okAm ? (
              <div className="stapel" style={{ gap: 6 }}>
                <p className="meldung ok klein" id="eltern-status">
                  {t.zugestimmt(datum(stand.okAm))}
                </p>
                {!imTutor && (
                  <button
                    type="button"
                    className="link klein"
                    style={{ justifySelf: "start" }}
                    disabled={laeuft}
                    onClick={() => {
                      if (confirm(t.zuruecknehmenFrage)) ausfuehren(elternZustimmungZuruecknehmen);
                    }}
                  >
                    {t.zuruecknehmen}
                  </button>
                )}
              </div>
            ) : (
              // kein <form>: der Bereich steht im Tutor innerhalb dessen Formular (verschachtelte Formulare sind ungültig)
              <div className="stapel" style={{ gap: 8 }}>
                <p className="klein" id="eltern-status">
                  {stand.angefragtAm
                    ? t.angefragt(datum(stand.angefragtAm), stand.elternEmail ?? null, Boolean(stand.linkOffen))
                    : t.nochNicht}
                </p>
                <div className="reihe" style={{ gap: 8 }}>
                  <input
                    className="eingabe"
                    style={{ maxWidth: 320 }}
                    name="elternEmail"
                    id="eltern-email"
                    ref={emailFeld}
                    type="email"
                    required
                    maxLength={200}
                    autoComplete="off"
                    defaultValue={stand.elternEmail ?? ""}
                    placeholder={t.platzhalter}
                    aria-label={t.emailLabel}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        senden();
                      }
                    }}
                  />
                  <button className="knopf" type="button" id="eltern-senden" disabled={laeuft} onClick={senden}>
                    {stand.angefragtAm ? t.erneut : t.mail}
                  </button>
                </div>
              </div>
            ))}
        </>
      )}
      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
          {m(meldung.text)}
        </p>
      )}
    </div>
  );
}
