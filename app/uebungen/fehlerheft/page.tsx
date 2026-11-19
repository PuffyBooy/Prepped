import SeitenTour from "@/components/SeitenTour";
import { hinweisOffen } from "@/lib/start";
import type { Metadata } from "next";
import Link from "next/link";
import Md from "@/components/bloecke/Md";
import { nutzerPflicht } from "@/lib/session";
import { fehlerheftLesen } from "@/lib/uebungen";
import { datumMitZeit } from "@/lib/zeit";
import { FehlerLoeschen, FehlerUeben } from "./FehlerTeile";

export const metadata: Metadata = { title: "Fehlerheft" };

/** Alles, was man bei Übungen falsch hatte – zum gezielten Wiederholen. */
export default async function FehlerheftSeite() {
  const ich = await nutzerPflicht();
  if (ich.ansichtVon) {
    return (
      <main className="seite" style={{ maxWidth: 560 }}>
        <p className="panel">🔒 Das Fehlerheft ist privat – auch beim „Als Nutzer ansehen“ nicht sichtbar.</p>
      </main>
    );
  }
  const [offen, erledigt] = await Promise.all([fehlerheftLesen(ich.id), fehlerheftLesen(ich.id, true)]);
  const gruppen = new Map<string, typeof offen>();
  for (const f of offen) gruppen.set(f.titel || "Sonstiges", [...(gruppen.get(f.titel || "Sonstiges") ?? []), f]);
  const ueben = offen.filter((f) => f.block).slice(0, 40);

  return (
    <main className="seite" style={{ maxWidth: 820 }}>
      <Link href="/uebungen" className="knopf geist klein" style={{ justifySelf: "start" }}>
        ← Üben
      </Link>
      <header className="stapel" style={{ gap: 6 }}>
        <h1>Fehlerheft</h1>
        <p className="lead">Hier landet alles, was du bei Übungen falsch hattest. Übe es nochmal – was du dann richtig hast, ist erledigt.</p>
      </header>

      {offen.length === 0 ? (
        <p className="panel leise">Nichts offen. 🎉 Falsche Antworten aus Übungen und Übungssets landen automatisch hier.</p>
      ) : (
        <>
          <FehlerUeben eintraege={ueben.map((f) => ({ id: f.id, block: f.block!, titel: f.titel }))} />
          {[...gruppen.entries()].map(([titel, liste]) => (
            <section key={titel} className="stapel" style={{ gap: 10 }}>
              <h2 style={{ fontSize: 20 }}>{titel}</h2>
              <ul className="wunsch-liste">
                {liste.map((f) => (
                  <li key={f.id} className="wunsch fehler-eintrag">
                    <div className="wunsch-kopf">
                      <span className="leise klein mono">{datumMitZeit(f.aktualisiertAm)}</span>
                      {f.wieOft > 1 && <span className="abzeichen warn">{f.wieOft}× falsch</span>}
                    </div>
                    <Md text={f.frage} />
                    <div className="fehler-vergleich klein">
                      <span>
                        Deine Antwort: <b className="fehler-falsch">{f.deine || "–"}</b>
                      </span>
                      <span>
                        Richtig: <b className="fehler-richtig">{f.loesung || "–"}</b>
                      </span>
                    </div>
                    <FehlerLoeschen id={f.id} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}

      {erledigt.length > 0 && (
        <details className="panel">
          <summary>Erledigt ({erledigt.length})</summary>
          <ul className="klein" style={{ paddingLeft: 18 }}>
            {erledigt.map((f) => (
              <li key={f.id}>
                {f.titel ? `${f.titel}: ` : ""}
                {f.frage.slice(0, 140)}
              </li>
            ))}
          </ul>
        </details>
      )}
      {(await hinweisOffen(ich, "fehlerheft")) && <SeitenTour id="fehlerheft" />}
    </main>
  );
}
