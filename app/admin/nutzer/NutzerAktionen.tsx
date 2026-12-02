"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import Ikon from "@/components/Ikon";
import { alsNutzerAnsehen, bestaetigungSchicken, emailAlsBestaetigt, nutzerEntsperren, nutzerLoeschen, nutzerSperren, passkeysEntfernenAktion, passwortZuruecksetzen, resetLinkSchicken, zweiFaktorZuruecksetzenAktion, type Ergebnis } from "../aktionen";
import { testerSchalten } from "../tester/aktionen";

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
      <summary aria-label={`Aktionen für ${name}`} title="Aktionen">
        <svg className="ikon" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
          <circle cx="5.5" cy="12" r="1.9" />
          <circle cx="12" cy="12" r="1.9" />
          <circle cx="18.5" cy="12" r="1.9" />
        </svg>
      </summary>
      <div className="la-menue-liste">
        <Link href={protokoll} data-protokoll-person={userId}>
          <Ikon name="uebersicht" />
          Protokoll zu dieser Person
        </Link>
        {!istAdmin && !gesperrt && (
          <button
            type="button"
            disabled={laeuft}
            title="Prepped so sehen wie diese Person – nur lesen, 30 Minuten, wird protokolliert"
            onClick={() => ausfuehren(() => alsNutzerAnsehen(userId), `Prepped als ${name} ansehen? Du kannst dabei nichts ändern. Zurück geht es über die Leiste oben.`)}
          >
            <Ikon name="konto" />
            Ansehen
          </button>
        )}
        {hatEmail && !bestaetigt && (
          <>
            <button type="button" disabled={laeuft} onClick={() => ausfuehren(() => bestaetigungSchicken(userId))} title="Mail mit Bestätigungs-Link nochmal schicken">
              <Ikon name="postfach" />
              Bestätigung schicken
            </button>
            <button type="button" disabled={laeuft} onClick={() => ausfuehren(() => emailAlsBestaetigt(userId), `E-Mail-Adresse von ${name} als bestätigt markieren? Nur, wenn du sicher weißt, dass sie stimmt.`)}>
              <Ikon name="haken" />
              E-Mail als bestätigt markieren
            </button>
          </>
        )}
        <hr />
        {hatEmail && (
          <button type="button" disabled={laeuft} onClick={() => ausfuehren(() => resetLinkSchicken(userId), `${name} einen Link zum Passwort-Festlegen schicken?`)}>
            <Ikon name="postfach" />
            Passwort-Link mailen
          </button>
        )}
        <button type="button" disabled={laeuft} onClick={() => ausfuehren(() => passwortZuruecksetzen(userId), `Neues Passwort für ${name} erzeugen? Das alte gilt dann nicht mehr.`)}>
          <Ikon name="stift" />
          Passwort erzeugen
        </button>
        {zweiFaktor && !istIch && (
          <button
            type="button"
            disabled={laeuft}
            title="Handy verloren und keine Ersatzcodes? Danach meldet sich die Person nur mit dem Passwort an und kann es neu einrichten."
            onClick={() => ausfuehren(() => zweiFaktorZuruecksetzenAktion(userId), `Zwei-Faktor-Anmeldung von ${name} ausschalten? Nur tun, wenn du sicher bist, dass es wirklich die Person ist (z. B. persönlich nachgefragt).`)}
          >
            <Ikon name="einstellungen" />
            Zwei-Faktor zurücksetzen
          </button>
        )}
        {passkeys > 0 && !istIch && (
          <button
            type="button"
            disabled={laeuft}
            title="Gerät verloren oder gestohlen? Entfernt alle Passkeys der Person. Danach meldet sie sich mit dem Passwort an und kann neue anlegen."
            onClick={() => ausfuehren(() => passkeysEntfernenAktion(userId), `Alle Passkeys von ${name} entfernen (${passkeys})? Nur tun, wenn du sicher bist, dass es wirklich die Person ist (z. B. persönlich nachgefragt).`)}
          >
            <Ikon name="einstellungen" />
            Passkeys entfernen
          </button>
        )}
        <button
          type="button"
          disabled={laeuft}
          aria-pressed={tester}
          title={tester ? "Ist Tester: sieht neue Funktionen zuerst. Klicken = aus der Tester-Gruppe nehmen" : "In die Tester-Gruppe aufnehmen (sieht Funktionen auf „Nur Tester“)"}
          onClick={() => ausfuehren(() => testerSchalten(userId, !tester))}
        >
          <Ikon name="funken" />
          Tester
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
                Entsperren
              </button>
            ) : (
              <button type="button" className="warn" disabled={laeuft} onClick={() => ausfuehren(() => nutzerSperren(userId), `${name} sperren?`)}>
                <Ikon name="warnung" />
                Sperren
              </button>
            )}
            <button type="button" className="warn" disabled={laeuft} onClick={() => ausfuehren(() => nutzerLoeschen(userId), `${name} wirklich LÖSCHEN? Das lässt sich nicht rückgängig machen.`)}>
              <Ikon name="warnung" />
              Löschen …
            </button>
          </>
        )}
        {ergebnis && (
          <span className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>
            {ergebnis.text} {ergebnis.passwort && <b className="mono" style={{ userSelect: "all" }}>{ergebnis.passwort}</b>}
          </span>
        )}
      </div>
    </details>
  );
}
