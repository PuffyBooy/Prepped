import type { Metadata } from "next";
import PruefungKarte from "@/components/PruefungKarte";
import { aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { nutzerPflicht } from "@/lib/session";
import { inhaltOptionen } from "@/lib/zugang";

export const metadata: Metadata = { title: "Prüfungen" };

/** Alle Prüfungen aller Fächer: kommende (nächste zuerst) und frühere. */
export default async function PruefungenSeite() {
  const nutzer = await nutzerPflicht();
  const { kommend, frueher } = aufteilen(await pruefungenLesen(await inhaltOptionen(nutzer)));

  return (
    <main className="seite">
      <header>
        <h1>Prüfungen</h1>
        <p className="lead">Schularbeiten, Tests und Wiederholungen mit den Themen, die drankommen.</p>
      </header>

      <section className="stapel">
        <h2>Kommende</h2>
        {kommend.length === 0 ? (
          <p className="panel leise">Gerade steht keine Prüfung an.</p>
        ) : (
          kommend.map((p) => <PruefungKarte key={p.id} p={p} mitFach />)
        )}
      </section>

      {frueher.length > 0 && (
        <section className="stapel">
          <h2>Frühere</h2>
          {frueher.map((p) => (
            <PruefungKarte key={p.id} p={p} mitFach vorbei />
          ))}
        </section>
      )}
    </main>
  );
}
