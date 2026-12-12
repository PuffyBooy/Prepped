import type { Metadata } from "next";
import Link from "next/link";
import { KorrekturAnzeige } from "@/components/bloecke/Lernhilfen";
import LeerZustand from "@/components/LeerZustand";
import { lehrkraftPflicht } from "@/lib/session";
import { texteFuerLehrkraft } from "@/lib/schreiben";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";
import { zeitText } from "../sprachtexte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].meta };
}

/** Texte aus Schreibaufgaben auf den eigenen Lernseiten – mit der Korrektur der KI */
export default async function TexteSeite() {
  const ich = await lehrkraftPflicht();
  const sprache = await spracheAktuell();
  const tx = TEXTE[sprache];
  const gruppen = await texteFuerLehrkraft(ich);
  const anzahl = gruppen.reduce((s, g) => s + g.aufgaben.reduce((t, a) => t + a.texte.length, 0), 0);
  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <Link href="/unterricht" className="knopf geist klein" style={{ justifySelf: "start" }}>
          {tx.zurueck}
        </Link>
        <h1>{tx.titel}</h1>
        <p className="lead">{tx.lead}</p>
      </header>
      {anzahl === 0 ? (
        <LeerZustand
          ikon="stift"
          titel={tx.leerTitel}
          text={tx.leerText}
          knopf={{ href: "/unterricht/stoff", text: tx.leerKnopf }}
        />
      ) : (
        gruppen.map((g) => (
          <section key={g.seiteId} className="panel stapel">
            <div className="reihe" style={{ justifyContent: "space-between" }}>
              <h2 style={{ fontSize: 20 }}>{g.seiteTitel}</h2>
              <Link href={`/unterricht/stoff/seite/${g.seiteId}`} className="knopf geist klein">
                {tx.seiteBearbeiten}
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
                          <b>{t.name}</b> · {zeitText(t.am, sprache)} ·{" "}
                          <span className="abzeichen grau">
                            {tx.punkte(t.punkte, t.maxPunkte)}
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
