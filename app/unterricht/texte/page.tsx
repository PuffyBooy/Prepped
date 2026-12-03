import type { Metadata } from "next";
import Link from "next/link";
import { KorrekturAnzeige } from "@/components/bloecke/Lernhilfen";
import LeerZustand from "@/components/LeerZustand";
import { lehrkraftPflicht } from "@/lib/session";
import { texteFuerLehrkraft } from "@/lib/schreiben";
import { datumMitZeit } from "@/lib/zeit";

export const metadata: Metadata = { title: "Texte" };

/** Texte aus Schreibaufgaben auf den eigenen Lernseiten – mit der Korrektur der KI */
export default async function TexteSeite() {
  const ich = await lehrkraftPflicht();
  const gruppen = await texteFuerLehrkraft(ich);
  const anzahl = gruppen.reduce((s, g) => s + g.aufgaben.reduce((t, a) => t + a.texte.length, 0), 0);
  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <Link href="/unterricht" className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← Unterricht
        </Link>
        <h1>Texte</h1>
        <p className="lead">Was deine Schüler:innen bei Schreibaufgaben geschrieben haben – mit der Korrektur der KI. Die Punkte sind ein Vorschlag, keine Note.</p>
      </header>
      {anzahl === 0 ? (
        <LeerZustand
          ikon="stift"
          titel="Noch keine Texte"
          text="Hier landen Schreibaufgaben deiner Schüler:innen samt KI-Korrektur. Dafür braucht eine Lernseite den Baustein „Schreibaufgabe“."
          knopf={{ href: "/unterricht/stoff", text: "Schreibaufgabe einbauen" }}
        />
      ) : (
        gruppen.map((g) => (
          <section key={g.seiteId} className="panel stapel">
            <div className="reihe" style={{ justifyContent: "space-between" }}>
              <h2 style={{ fontSize: 20 }}>{g.seiteTitel}</h2>
              <Link href={`/unterricht/stoff/seite/${g.seiteId}`} className="knopf geist klein">
                Seite bearbeiten
              </Link>
            </div>
            {g.aufgaben.map((a) => (
              <div key={a.blockId} className="stapel" style={{ gap: 8 }}>
                <h3>{a.titel}</h3>
                <ul className="wunsch-liste">
                  {a.texte.map((t) => (
                    <li key={t.id} className="wunsch">
                      <details>
                        <summary>
                          <b>{t.name}</b> · {datumMitZeit(t.am)} ·{" "}
                          <span className="abzeichen grau">
                            {t.punkte}/{t.maxPunkte} Punkte
                          </span>
                        </summary>
                        <div className="stapel" style={{ gap: 10, marginTop: 10 }}>
                          <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{t.text}</p>
                          <KorrekturAnzeige k={t.korrektur} />
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))
      )}
    </main>
  );
}
