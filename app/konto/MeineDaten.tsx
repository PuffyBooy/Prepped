"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { kiWiderrufen, kontoEndgueltigLoeschen } from "./aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { SPRACHEN } from "@/lib/sprache";
import { TEXTE } from "./texte";

type Props = { kiErteiltAm: string | null; istAdmin: boolean; benutzername: string };

/** Datenschutz im Konto: KI-Einwilligung widerrufen, Daten herunterladen, Konto löschen. */
export default function MeineDaten({ kiErteiltAm, istAdmin, benutzername, nachKi }: Props & { nachKi?: React.ReactNode }) {
  const router = useRouter();
  const sprache = useSprache();
  const t = TEXTE[sprache].daten;
  const m = useMeldung();
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [eingabe, setEingabe] = useState("");

  return (
    <>
      <section className="panel sprung-ziel" id="ki">
        <h2>{t.ki}</h2>
        {kiErteiltAm ? (
          <>
            <p>{t.kiZugestimmt(new Date(kiErteiltAm).toLocaleDateString(SPRACHEN[sprache].intl))}</p>
            <button
              type="button"
              className="knopf geist"
              disabled={laeuft}
              onClick={() =>
                starten(async () => {
                  await kiWiderrufen();
                  setMeldung({ ok: true, text: t.widerrufen });
                  router.refresh();
                })
              }
              style={{ justifySelf: "start" }}
            >
              {t.widerrufenKnopf}
            </button>
          </>
        ) : (
          <p className="leise">{t.kiNicht}</p>
        )}
      </section>

      {nachKi}

      <section className="panel sprung-ziel" id="meine-daten">
        <h2>{t.meineDaten}</h2>
        <p>{t.meineDatenText}</p>
        <a className="knopf geist" href="/api/konto/daten" download style={{ justifySelf: "start" }}>
          {t.herunterladen}
        </a>
      </section>

      <section className="panel sprung-ziel konto-gefahr" id="loeschen">
        <h2>{t.loeschen}</h2>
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
              {t.loeschenText1}
              <b>{t.endgueltig}</b>
              {t.loeschenText2}
              <b className="mono">{benutzername}</b>
              {t.loeschenText3}
            </p>
            <div className="feld">
              <label htmlFor="loeschen-bestaetigung">{t.benutzername}</label>
              <input id="loeschen-bestaetigung" className="eingabe" value={eingabe} onChange={(e) => setEingabe(e.target.value)} autoComplete="off" />
            </div>
            <button type="submit" className="knopf warn" disabled={laeuft || !eingabe.trim()} style={{ justifySelf: "start" }}>
              {t.loeschenKnopf}
            </button>
          </form>
        )}
      </section>

      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"}`} role="status">
          {m(meldung.text)}
        </p>
      )}
    </>
  );
}
