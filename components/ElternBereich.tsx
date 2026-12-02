"use client";
import { useRef, useState, useTransition } from "react";
import { altersFrageBeantworten, elternMailSchicken, elternZustimmungZuruecknehmen } from "@/app/konto/eltern-aktionen";
import type { ElternAnzeige } from "@/lib/eltern";
import { datumKurz } from "@/lib/zeit";

/** Darf die Person mit diesem Stand KI-Funktionen nutzen? */
export const elternFrei = (s: ElternAnzeige) => s.mind14 === true || Boolean(s.okAm);

/**
 * Etappe 4: „Bist du mindestens 14?“ und die Zustimmung der Eltern (lib/eltern.ts).
 * Im Konto (Bereich „Alter und Eltern“) und im Tutor, solange die KI gesperrt ist (`imTutor`: kürzer, ohne Ändern;
 * `frei` meldet, wenn die KI ab jetzt geht).
 */
export default function ElternBereich({ start, imTutor = false, frei }: { start: ElternAnzeige; imTutor?: boolean; frei?: () => void }) {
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
          <b>Bist du mindestens 14 Jahre alt?</b>
          <p className="leise klein">
            Unter 14 brauchen die KI-Funktionen (Tutor, Hochladen, KI-Übungen) laut Datenschutzrecht die Zustimmung deiner Eltern. Alles andere kannst du
            sofort nutzen. Wir speichern nur deine Antwort, kein Geburtsdatum.
          </p>
          <div className="reihe" style={{ gap: 8 }}>
            <button type="button" className="knopf" id="alter-ja" disabled={laeuft} onClick={() => ausfuehren(() => altersFrageBeantworten(true))}>
              Ja, mindestens 14
            </button>
            <button type="button" className="knopf geist" id="alter-nein" disabled={laeuft} onClick={() => ausfuehren(() => altersFrageBeantworten(false))}>
              Nein, jünger
            </button>
            {aendern && (
              <button type="button" className="link" onClick={() => setAendern(false)}>
                Abbrechen
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          {!imTutor && (
            <p className="reihe" style={{ gap: 8 }}>
              <span>Du hast angegeben: {stand.mind14 ? "mindestens 14 Jahre" : "unter 14 Jahre"}.</span>
              <button type="button" className="link klein" id="alter-aendern" onClick={() => setAendern(true)}>
                Ändern
              </button>
            </p>
          )}
          {stand.mind14 === false &&
            (stand.okAm ? (
              <div className="stapel" style={{ gap: 6 }}>
                <p className="meldung ok klein" id="eltern-status">
                  Deine Eltern haben am {datumKurz(stand.okAm)} zugestimmt. Du kannst die KI-Funktionen nutzen.
                </p>
                {!imTutor && (
                  <button
                    type="button"
                    className="link klein"
                    style={{ justifySelf: "start" }}
                    disabled={laeuft}
                    onClick={() => {
                      if (confirm("Zustimmung wirklich zurücknehmen? Danach sind die KI-Funktionen gesperrt, bis deine Eltern wieder zustimmen.")) ausfuehren(elternZustimmungZuruecknehmen);
                    }}
                  >
                    Zustimmung zurücknehmen
                  </button>
                )}
              </div>
            ) : (
              // kein <form>: der Bereich steht im Tutor innerhalb dessen Formular (verschachtelte Formulare sind ungültig)
              <div className="stapel" style={{ gap: 8 }}>
                <p className="klein" id="eltern-status">
                  {stand.angefragtAm
                    ? `Wir haben deinen Eltern am ${datumKurz(stand.angefragtAm)} eine Mail geschickt${stand.elternEmail ? ` (an ${stand.elternEmail})` : ""}. ${stand.linkOffen ? "Sobald sie zustimmen, kannst du die KI-Funktionen nutzen." : "Der Link darin ist abgelaufen – schick einfach eine neue Mail."}`
                    : "Für die KI-Funktionen brauchen wir die Zustimmung deiner Eltern. Trag ihre E-Mail-Adresse ein: Sie bekommen eine Mail mit einer kurzen Erklärung und einem Knopf zum Zustimmen."}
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
                    placeholder="eltern@beispiel.at"
                    aria-label="E-Mail deiner Eltern"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        senden();
                      }
                    }}
                  />
                  <button className="knopf" type="button" id="eltern-senden" disabled={laeuft} onClick={senden}>
                    {stand.angefragtAm ? "Erneut senden" : "Mail an meine Eltern"}
                  </button>
                </div>
              </div>
            ))}
        </>
      )}
      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
          {meldung.text}
        </p>
      )}
    </div>
  );
}
