"use client";
import { useActionState, useState, useTransition } from "react";
import KopierKnopf from "../einladungen/KopierKnopf";
import { useGrosseAktion } from "@/components/GrosseAktion";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";
import { resticJetztAktion, resticPasswortAktion, zurueckAbbrechenAktion, zurueckAktion } from "./sicherung-aktionen";

type Ergebnis = { ok: boolean; text: string };

/** Datenbank auf einen Zeitpunkt zurücksetzen – mit Bestätigung, weil alles danach verloren geht */
export function ZurueckFormular({ frueheste, angefordert }: { frueheste: string | null; angefordert: { zeit: string } | null }) {
  // große Aktion: Pflicht-2FA (lib/grosse-aktion.ts)
  const bestaetigt = useGrosseAktion();
  const [e, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(async (v, f) => (await bestaetigt(() => zurueckAktion(v, f))) ?? v, null);
  const [abbrechen, setAbbrechen] = useState<Ergebnis | null>(null);
  const [laeuft2, starten] = useTransition();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  if (angefordert && !abbrechen) {
    return (
      <div className="stapel" style={{ gap: 8 }}>
        <p className="meldung klein">
          {t.angefordertZurueck1} <span className="mono">{angefordert.zeit}</span> {t.angefordertZurueck2}
        </p>
        <button type="button" className="knopf geist klein" style={{ justifySelf: "start" }} disabled={laeuft2} onClick={() => starten(async () => setAbbrechen(await zurueckAbbrechenAktion()))}>
          {t.dochNicht}
        </button>
      </div>
    );
  }
  return (
    <form action={aktion} className="stapel" style={{ gap: 10 }}>
      <div className="reihe" style={{ alignItems: "end" }}>
        <label className="stapel" style={{ gap: 4 }}>
          <span className="klein">{t.zeitpunkt}</span>
          <input className="eingabe" type="datetime-local" name="zeitpunkt" id="zurueck-zeit" required />
        </label>
        <label className="stapel" style={{ gap: 4 }}>
          <span className="klein">
            {t.bestaetigung1} <b>ZURÜCK</b>
            {t.bestaetigung2 && ` ${t.bestaetigung2}`}
          </span>
          <input className="eingabe" name="bestaetigung" id="zurueck-bestaetigung" autoComplete="off" required style={{ width: 140 }} />
        </label>
        <button className="knopf" type="submit" disabled={laeuft}>
          {t.zuruecksetzen}
        </button>
      </div>
      {frueheste && <p className="leise klein">{t.moeglichAb(frueheste)}</p>}
      {(e ?? abbrechen) && <p className={`meldung ${(e ?? abbrechen)!.ok ? "ok" : "fehler"} klein`}>{m((e ?? abbrechen)!.text)}</p>}
    </form>
  );
}

/** Verschlüsselte Sicherung: jetzt starten, Passwort zeigen */
export function ResticKnoepfe({ angefordert }: { angefordert: boolean }) {
  const [e, setE] = useState<Ergebnis | null>(null);
  const [pw, setPw] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  // Passwort zeigen = große Aktion: Pflicht-2FA (lib/grosse-aktion.ts)
  const bestaetigt = useGrosseAktion();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <div className="reihe">
        <button type="button" className="knopf geist" disabled={laeuft || angefordert} onClick={() => starten(async () => setE(await resticJetztAktion()))}>
          {angefordert ? t.istAngefordert : t.jetztSichern}
        </button>
        <button type="button" className="knopf geist" disabled={laeuft} onClick={() => starten(async () => {
              const r = await bestaetigt(() => resticPasswortAktion("Admin-Panel"));
              if (r) setPw(r);
            })}>
          {t.passwortAnzeigen}
        </button>
      </div>
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{m(e.text)}</p>}
      {pw &&
        (pw.ok ? (
          <div className="stapel" style={{ gap: 6 }}>
            <p className="reihe" style={{ alignItems: "center" }}>
              <span className="mono" id="restic-passwort">
                {pw.text}
              </span>
              <KopierKnopf text={pw.text} />
            </p>
            <p className="leise klein">{t.passwortHilfe}</p>
          </div>
        ) : (
          <p className="meldung fehler klein">{m(pw.text)}</p>
        ))}
    </div>
  );
}
