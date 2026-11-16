"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { nutzerEntsperren, nutzerLoeschen, nutzerSperren, passwortZuruecksetzen, resetLinkSchicken, type Ergebnis } from "../aktionen";

type Props = { userId: string; name: string; gesperrt: boolean; istIch: boolean; hatEmail: boolean };

export default function NutzerAktionen({ userId, name, gesperrt, istIch, hatEmail }: Props) {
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
      <div className="reihe" style={{ gap: 6, flexWrap: "nowrap" }}>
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
