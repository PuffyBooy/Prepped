import Link from "next/link";
import PruefungKarte from "@/components/PruefungKarte";
import { faecherLesen } from "@/lib/inhalte";
import { ART_KURZ, aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { nutzerPflicht } from "@/lib/session";
import { datumKurz } from "@/lib/zeit";

/** Startseite nach dem Login: die nächsten Prüfungen und eine Kachel pro Fach. */
export default async function Startseite() {
  const nutzer = await nutzerPflicht();
  const optionen = { auchUnsichtbare: nutzer.rolle === "admin" };
  const [faecher, alle] = await Promise.all([faecherLesen(optionen), pruefungenLesen(optionen)]);
  const { kommend } = aufteilen(alle);

  return (
    <main className="seite">
      <header>
        <h1>Was lernen wir heute?</h1>
        <p className="lead">Die nächsten Prüfungen stehen oben, darunter alle Fächer.</p>
      </header>

      {kommend.length > 0 && (
        <section className="stapel">
          <div className="reihe" style={{ justifyContent: "space-between" }}>
            <h2>Nächste Prüfungen</h2>
            <Link href="/pruefungen" className="knopf geist klein">
              Alle Prüfungen
            </Link>
          </div>
          {kommend.slice(0, 3).map((p) => (
            <PruefungKarte key={p.id} p={p} mitFach />
          ))}
        </section>
      )}

      <section className="stapel">
        <h2>Fächer</h2>
        {faecher.length === 0 ? (
          <p className="panel leise">Hier gibt es noch keine Themen.</p>
        ) : (
          <div className="kacheln">
            {faecher.map((fach) => {
              const naechste = kommend.find((p) => p.fach === fach.slug);
              return (
                <Link key={fach.slug} href={`/${fach.slug}`} className="kachel">
                  <span className="symbol" aria-hidden>
                    {fach.symbol ?? fach.name.charAt(0)}
                  </span>
                  <h2>{fach.name}</h2>
                  <span className="leise klein">
                    {fach.themen.filter((t) => !t.nachschlagen).length} {fach.themen.filter((t) => !t.nachschlagen).length === 1 ? "Thema" : "Themen"}
                  </span>
                  {naechste && (
                    <span className="abzeichen">
                      {ART_KURZ[naechste.art]}: {datumKurz(naechste.datum)}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
