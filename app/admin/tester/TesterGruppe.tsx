"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import NutzerSuche from "@/components/NutzerSuche";
import { testerSchalten, testerSuchen, type Ergebnis } from "./aktionen";
import { useGrosseAktion } from "@/components/GrosseAktion";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type Tester = { id: string; name: string; benutzername: string; nummer: number; rolle: string };

/** Liste der Tester mit „Entfernen“, darunter Suche zum Hinzufügen */
export default function TesterGruppe({ tester }: { tester: Tester[] }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  // Tester setzen = große Aktion: Pflicht-2FA (lib/grosse-aktion.ts)
  const bestaetigt = useGrosseAktion();
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const tx = TEXTE[useSprache()];
  const m = useMeldung();

  function schalten(id: string, an: boolean) {
    starten(async () => {
      const e = await bestaetigt(() => testerSchalten(id, an));
      if (!e) return;
      setErgebnis(e);
      router.refresh();
    });
  }

  return (
    <div className="stapel" style={{ gap: 12 }}>
      <NutzerSuche suchen={testerSuchen} art="schueler" ohne={tester.map((t) => t.id)} knopf={tx.plusTester} platzhalter={tx.personSuchen} gesperrt={laeuft} onWaehle={(t) => schalten(t.id, true)} />
      {ergebnis && <span className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>{m(ergebnis.text)}</span>}
      {tester.length === 0 ? (
        <p className="leise">{tx.keineTester}</p>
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
                {tx.entfernen}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
