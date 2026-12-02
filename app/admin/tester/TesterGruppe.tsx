"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import NutzerSuche from "@/components/NutzerSuche";
import { testerSchalten, testerSuchen, type Ergebnis } from "./aktionen";

type Tester = { id: string; name: string; benutzername: string; nummer: number; rolle: string };

/** Liste der Tester mit „Entfernen“, darunter Suche zum Hinzufügen */
export default function TesterGruppe({ tester }: { tester: Tester[] }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);

  function schalten(id: string, an: boolean) {
    starten(async () => {
      const e = await testerSchalten(id, an);
      setErgebnis(e);
      router.refresh();
    });
  }

  return (
    <div className="stapel" style={{ gap: 12 }}>
      <NutzerSuche suchen={testerSuchen} art="schueler" ohne={tester.map((t) => t.id)} knopf="+ Tester" platzhalter="Person suchen: Name, Benutzername, E-Mail oder #Nummer" gesperrt={laeuft} onWaehle={(t) => schalten(t.id, true)} />
      {ergebnis && <span className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>{ergebnis.text}</span>}
      {tester.length === 0 ? (
        <p className="leise">Noch keine Tester.</p>
      ) : (
        <ul className="tester-liste">
          {tester.map((t) => (
            <li key={t.id} data-tester={t.benutzername}>
              <span>
                <b>{t.name}</b> <span className="mono leise klein">#{t.nummer}</span>
                <small className="leise">
                  {" "}
                  {t.benutzername} · {t.rolle}
                </small>
              </span>
              <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => schalten(t.id, false)}>
                Entfernen
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
