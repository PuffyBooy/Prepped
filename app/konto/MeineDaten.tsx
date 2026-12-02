"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { kiWiderrufen, kontoEndgueltigLoeschen } from "./aktionen";

type Props = { kiErteiltAm: string | null; istAdmin: boolean; benutzername: string };

/** Datenschutz im Konto: KI-Einwilligung widerrufen, Daten herunterladen, Konto löschen. */
export default function MeineDaten({ kiErteiltAm, istAdmin, benutzername, nachKi }: Props & { nachKi?: React.ReactNode }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [eingabe, setEingabe] = useState("");

  return (
    <>
      <section className="panel sprung-ziel" id="ki">
        <h2>KI-Tutor</h2>
        {kiErteiltAm ? (
          <>
            <p>
              Du hast am {new Date(kiErteiltAm).toLocaleDateString("de-AT")} zugestimmt, dass deine Fragen an den KI-Anbieter geschickt werden.
            </p>
            <button
              type="button"
              className="knopf geist"
              disabled={laeuft}
              onClick={() =>
                starten(async () => {
                  await kiWiderrufen();
                  setMeldung({ ok: true, text: "Zustimmung widerrufen. Der Tutor fragt dich vor der nächsten Frage wieder." });
                  router.refresh();
                })
              }
              style={{ justifySelf: "start" }}
            >
              Zustimmung widerrufen
            </button>
          </>
        ) : (
          <p className="leise">Du hast dem KI-Tutor noch nicht zugestimmt. Er fragt dich, bevor du ihn das erste Mal benutzt.</p>
        )}
      </section>

      {nachKi}

      <section className="panel sprung-ziel" id="meine-daten">
        <h2>Meine Daten</h2>
        <p>Lade alles herunter, was am Server über dich gespeichert ist: Konto, Sitzungen, Tutor-Gespräche, Wünsche, Fragen, Mitschriften.</p>
        <a className="knopf geist" href="/api/konto/daten" download style={{ justifySelf: "start" }}>
          Meine Daten herunterladen
        </a>
      </section>

      <section className="panel sprung-ziel konto-gefahr" id="loeschen">
        <h2>Konto löschen</h2>
        {istAdmin ? (
          <p className="leise">Das Admin-Konto kann sich nicht selbst löschen.</p>
        ) : (
          <form
            className="stapel"
            onSubmit={(e) => {
              e.preventDefault();
              starten(async () => {
                const e2 = await kontoEndgueltigLoeschen(eingabe);
                setMeldung(e2);
                if (e2.ok) setTimeout(() => router.push("/login"), 1200);
              });
            }}
          >
            <p>
              Löscht dein Konto, deine Tutor-Gespräche, Wünsche, Fragen an die Lehrkraft und hochgeladenen Mitschriften <b>endgültig</b>. Das
              lässt sich nicht rückgängig machen. Tipp zur Bestätigung deinen Benutzernamen <b className="mono">{benutzername}</b> ein.
            </p>
            <div className="feld">
              <label htmlFor="loeschen-bestaetigung">Benutzername</label>
              <input id="loeschen-bestaetigung" className="eingabe" value={eingabe} onChange={(e) => setEingabe(e.target.value)} autoComplete="off" />
            </div>
            <button type="submit" className="knopf warn" disabled={laeuft || !eingabe.trim()} style={{ justifySelf: "start" }}>
              Konto endgültig löschen
            </button>
          </form>
        )}
      </section>

      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"}`} role="status">
          {meldung.text}
        </p>
      )}
    </>
  );
}
