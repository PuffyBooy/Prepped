"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { alsNutzerAnsehen, bestaetigungSchicken, emailAlsBestaetigt, nutzerEntsperren, nutzerLoeschen, nutzerSperren, passkeysEntfernenAktion, passwortZuruecksetzen, resetLinkSchicken, zweiFaktorZuruecksetzenAktion, type Ergebnis } from "../aktionen";
import { testerSchalten } from "../tester/aktionen";

type Props = { userId: string; name: string; gesperrt: boolean; istIch: boolean; hatEmail: boolean; istAdmin: boolean; bestaetigt?: boolean; zweiFaktor?: boolean; passkeys?: number; tester?: boolean };

export default function NutzerAktionen({ userId, name, gesperrt, istIch, hatEmail, istAdmin, bestaetigt = true, zweiFaktor = false, passkeys = 0, tester = false }: Props) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);

  function ausfuehren(aktion: () => Promise<Ergebnis>, frage?: string) {
    if (frage && !window.confirm(frage)) return;
    starten(async () => {
      const e = await aktion();
      setErgebnis(e);
      router.refresh();
    });
  }

  return (
    <div className="stapel" style={{ gap: 6 }}>
      {hatEmail && !bestaetigt && (
        <div className="reihe" style={{ gap: 6, flexWrap: "nowrap" }}>
          <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => ausfuehren(() => bestaetigungSchicken(userId))} title="Mail mit Bestätigungs-Link nochmal schicken">
            ✉ Bestätigung schicken
          </button>
          <button
            type="button"
            className="knopf geist klein"
            disabled={laeuft}
            onClick={() => ausfuehren(() => emailAlsBestaetigt(userId), `E-Mail-Adresse von ${name} als bestätigt markieren? Nur, wenn du sicher weißt, dass sie stimmt.`)}
          >
            ✓ als bestätigt
          </button>
        </div>
      )}
      <div className="reihe" style={{ gap: 6, flexWrap: "nowrap" }}>
        {!istAdmin && !gesperrt && (
          <button
            type="button"
            className="knopf geist klein"
            disabled={laeuft}
            title="Prepped so sehen wie diese Person – nur lesen, 30 Minuten, wird protokolliert"
            onClick={() => ausfuehren(() => alsNutzerAnsehen(userId), `Prepped als ${name} ansehen? Du kannst dabei nichts ändern. Zurück geht es über die Leiste oben.`)}
          >
            👁 Ansehen
          </button>
        )}
        {hatEmail && (
          <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => ausfuehren(() => resetLinkSchicken(userId), `${name} einen Link zum Passwort-Festlegen schicken?`)}>
            Passwort-Link mailen
          </button>
        )}
        <button
          type="button"
          className="knopf geist klein"
          disabled={laeuft}
          onClick={() => ausfuehren(() => passwortZuruecksetzen(userId), `Neues Passwort für ${name} erzeugen? Das alte gilt dann nicht mehr.`)}
        >
          Passwort erzeugen
        </button>
        {zweiFaktor && !istIch && (
          <button
            type="button"
            className="knopf geist klein"
            disabled={laeuft}
            title="Handy verloren und keine Ersatzcodes? Danach meldet sich die Person nur mit dem Passwort an und kann es neu einrichten."
            onClick={() => ausfuehren(() => zweiFaktorZuruecksetzenAktion(userId), `Zwei-Faktor-Anmeldung von ${name} ausschalten? Nur tun, wenn du sicher bist, dass es wirklich die Person ist (z. B. persönlich nachgefragt).`)}
          >
            🔐 Zwei-Faktor zurücksetzen
          </button>
        )}
        {passkeys > 0 && !istIch && (
          <button
            type="button"
            className="knopf geist klein"
            disabled={laeuft}
            title="Gerät verloren oder gestohlen? Entfernt alle Passkeys der Person. Danach meldet sie sich mit dem Passwort an und kann neue anlegen."
            onClick={() => ausfuehren(() => passkeysEntfernenAktion(userId), `Alle Passkeys von ${name} entfernen (${passkeys})? Nur tun, wenn du sicher bist, dass es wirklich die Person ist (z. B. persönlich nachgefragt).`)}
          >
            🔑 Passkeys entfernen
          </button>
        )}
        <button
          type="button"
          className={`knopf klein ${tester ? "" : "geist"}`}
          disabled={laeuft}
          aria-pressed={tester}
          title={tester ? "Ist Tester: sieht neue Funktionen zuerst. Klicken = aus der Tester-Gruppe nehmen" : "In die Tester-Gruppe aufnehmen (sieht Funktionen auf „Nur Tester“)"}
          onClick={() => ausfuehren(() => testerSchalten(userId, !tester))}
        >
          🧪 Tester
        </button>
        {!istIch &&
          (gesperrt ? (
            <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => ausfuehren(() => nutzerEntsperren(userId))}>
              Entsperren
            </button>
          ) : (
            <button
              type="button"
              className="knopf warn klein"
              disabled={laeuft}
              onClick={() => ausfuehren(() => nutzerSperren(userId), `${name} sperren?`)}
            >
              Sperren
            </button>
          ))}
        {!istIch && (
          <button
            type="button"
            className="knopf warn klein"
            disabled={laeuft}
            onClick={() => ausfuehren(() => nutzerLoeschen(userId), `${name} wirklich LÖSCHEN? Das lässt sich nicht rückgängig machen.`)}
          >
            Löschen
          </button>
        )}
      </div>
      {ergebnis && (
        <span className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>
          {ergebnis.text} {ergebnis.passwort && <b className="mono" style={{ userSelect: "all" }}>{ergebnis.passwort}</b>}
        </span>
      )}
    </div>
  );
}
