"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import Ikon from "@/components/Ikon";
import { alsNutzerAnsehen, bestaetigungSchicken, emailAlsBestaetigt, nutzerEntsperren, nutzerLoeschen, nutzerSperren, passkeysEntfernenAktion, passwortZuruecksetzen, resetLinkSchicken, zweiFaktorZuruecksetzenAktion, type Ergebnis } from "../aktionen";
import { testerSchalten } from "../tester/aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type Props = {
  userId: string;
  name: string;
  gesperrt: boolean;
  istIch: boolean;
  hatEmail: boolean;
  istAdmin: boolean;
  bestaetigt?: boolean;
  zweiFaktor?: boolean;
  passkeys?: number;
  tester?: boolean;
  /** Link „Protokoll zu dieser Person“ */
  protokoll: string;
  /** weitere Einträge (Tutor-Limit) */
  children?: React.ReactNode;
};

/**
 * Zeilenmenü „⋯“ der Personen-Liste (Etappe 6.3): alle Aktionen einer Person, Gefährliches (Sperren, Löschen) rot und unten.
 * Ein <details>, das bei Klick daneben oder Escape zugeht; nach einer Aktion bleibt es offen, damit das Ergebnis
 * (z. B. ein erzeugtes Passwort) sichtbar bleibt.
 */
export default function NutzerAktionen({ userId, name, gesperrt, istIch, hatEmail, istAdmin, bestaetigt = true, zweiFaktor = false, passkeys = 0, tester = false, protokoll, children }: Props) {
  const router = useRouter();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const weg = (e: Event) => {
      const d = ref.current;
      if (!d?.open) return;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !d.contains(e.target as Node)) {
        d.open = false;
        if (e instanceof KeyboardEvent) d.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", weg);
    document.addEventListener("keydown", weg);
    return () => {
      document.removeEventListener("pointerdown", weg);
      document.removeEventListener("keydown", weg);
    };
  }, []);

  function ausfuehren(aktion: () => Promise<Ergebnis>, frage?: string) {
    if (frage && !window.confirm(frage)) return;
    starten(async () => {
      const e = await aktion();
      setErgebnis(e);
      router.refresh();
    });
  }

  return (
    <details className="la-menue" ref={ref}>
      <summary aria-label={t.aktionenFuer(name)} title={t.aktionen}>
        <svg className="ikon" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
          <circle cx="5.5" cy="12" r="1.9" />
          <circle cx="12" cy="12" r="1.9" />
          <circle cx="18.5" cy="12" r="1.9" />
        </svg>
      </summary>
      <div className="la-menue-liste">
        <Link href={protokoll} data-protokoll-person={userId}>
          <Ikon name="uebersicht" />
          {t.protokoll}
        </Link>
        {!istAdmin && !gesperrt && (
          <button
            type="button"
            disabled={laeuft}
            title={t.ansehenTitel}
            onClick={() => ausfuehren(() => alsNutzerAnsehen(userId), t.ansehenFrage(name))}
          >
            <Ikon name="konto" />
            {t.ansehen}
          </button>
        )}
        {hatEmail && !bestaetigt && (
          <>
            <button type="button" disabled={laeuft} onClick={() => ausfuehren(() => bestaetigungSchicken(userId))} title={t.bestaetigungTitel}>
              <Ikon name="postfach" />
              {t.bestaetigungSchicken}
            </button>
            <button type="button" disabled={laeuft} onClick={() => ausfuehren(() => emailAlsBestaetigt(userId), t.alsBestaetigtFrage(name))}>
              <Ikon name="haken" />
              {t.alsBestaetigt}
            </button>
          </>
        )}
        <hr />
        {hatEmail && (
          <button type="button" disabled={laeuft} onClick={() => ausfuehren(() => resetLinkSchicken(userId), t.resetFrage(name))}>
            <Ikon name="postfach" />
            {t.resetLink}
          </button>
        )}
        <button type="button" disabled={laeuft} onClick={() => ausfuehren(() => passwortZuruecksetzen(userId), t.passwortFrage(name))}>
          <Ikon name="stift" />
          {t.passwort}
        </button>
        {zweiFaktor && !istIch && (
          <button
            type="button"
            disabled={laeuft}
            title={t.zweiFaktorTitel}
            onClick={() => ausfuehren(() => zweiFaktorZuruecksetzenAktion(userId), t.zweiFaktorFrage(name))}
          >
            <Ikon name="einstellungen" />
            {t.zweiFaktor}
          </button>
        )}
        {passkeys > 0 && !istIch && (
          <button
            type="button"
            disabled={laeuft}
            title={t.passkeysTitel}
            onClick={() => ausfuehren(() => passkeysEntfernenAktion(userId), t.passkeysFrage(name, passkeys))}
          >
            <Ikon name="einstellungen" />
            {t.passkeys}
          </button>
        )}
        <button
          type="button"
          disabled={laeuft}
          aria-pressed={tester}
          title={tester ? t.testerAn : t.testerAus}
          onClick={() => ausfuehren(() => testerSchalten(userId, !tester))}
        >
          <Ikon name="funken" />
          {t.testerKnopf}
        </button>
        {children && (
          <>
            <hr />
            {children}
          </>
        )}
        {!istIch && (
          <>
            <hr />
            {gesperrt ? (
              <button type="button" disabled={laeuft} onClick={() => ausfuehren(() => nutzerEntsperren(userId))}>
                <Ikon name="haken" />
                {t.entsperren}
              </button>
            ) : (
              <button type="button" className="warn" disabled={laeuft} onClick={() => ausfuehren(() => nutzerSperren(userId), t.sperrenFrage(name))}>
                <Ikon name="warnung" />
                {t.sperren}
              </button>
            )}
            <button type="button" className="warn" disabled={laeuft} onClick={() => ausfuehren(() => nutzerLoeschen(userId), t.loeschenFrage(name))}>
              <Ikon name="warnung" />
              {t.loeschen}
            </button>
          </>
        )}
        {ergebnis && (
          <span className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>
            {m(ergebnis.text)} {ergebnis.passwort && <b className="mono" style={{ userSelect: "all" }}>{ergebnis.passwort}</b>}
          </span>
        )}
      </div>
    </details>
  );
}
