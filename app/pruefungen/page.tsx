import type { Metadata } from "next";
import LeerZustand from "@/components/LeerZustand";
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
        <p className="kicker">Lernen</p>
        <h1>
          <span className="mark">Prüfungen</span>
        </h1>
        <p className="lead">Was wann drankommt.</p>
      </header>

      <section className="stapel">
        <h2>Kommende</h2>
        {kommend.length === 0 ? (
          <LeerZustand ikon="pruefungen" text="Gerade steht keine Prüfung an." knopf={{ href: "/faecher", text: "Zu den Fächern" }} />
        ) : (
          kommend.map((p, i) => <PruefungKarte key={p.id} p={p} mitFach hervor={i === 0} />)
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
