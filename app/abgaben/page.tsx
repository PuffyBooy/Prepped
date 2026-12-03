import type { Metadata } from "next";
import Link from "next/link";
import Beitreten from "./Beitreten";
import LeerZustand from "@/components/LeerZustand";
import { fristVorbei, meineBlaetter } from "@/lib/abgaben";
import { klassenDesSchuelers } from "@/lib/klassen";
import { nutzerPflicht } from "@/lib/session";
import { datumMitZeit } from "@/lib/zeit";

export const metadata: Metadata = { title: "Abgaben" };

/** Meine Aufgabenblätter aus allen Klassen, die nächste Frist zuerst. */
export default async function AbgabenSeite() {
  const ich = await nutzerPflicht();
  const [blaetter, klassen] = await Promise.all([meineBlaetter(ich.id), klassenDesSchuelers(ich.id)]);
  const offen = blaetter.filter((b) => !fristVorbei(b.blatt));
  const vorbei = blaetter.filter((b) => fristVorbei(b.blatt));

  const liste = (eintraege: typeof blaetter) => (
    <ul className="blatt-liste">
      {eintraege.map(({ blatt, klasseName, stand, bonus }) => (
        <li key={blatt.id}>
          <Link href={`/abgaben/${blatt.id}`} className="panel blatt-karte">
            <b>{blatt.titel}</b>
            <span className="leise klein">
              {klasseName} · {blatt.frist ? `bis ${datumMitZeit(blatt.frist)}` : "ohne Frist"}
            </span>
            <span className={`abzeichen ${stand.erfuellt ? "gruen" : "grau"}`}>
              {stand.erfuellt ? `✓ ${stand.erledigt}/${stand.gesamt}` : `${stand.erledigt}/${stand.noetig} nötig`}
            </span>
            {bonus.map((x) => (
              <span key={x} className="abzeichen gold">
                ★ {x}
              </span>
            ))}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <h1>
          <span className="mark">Abgaben</span>
        </h1>
        <p className="lead">Hak ab, was du gerechnet hast. Hängst du, stell eine Frage.</p>
        {klassen.length > 0 && <p className="leise klein">Deine Klassen: {klassen.map((k) => k.name).join(", ")}</p>}
      </header>

      {klassen.length === 0 ? (
        <Beitreten gross titel="Tritt deiner Klasse bei" text="Hier landen die Aufgabenblätter deiner Lehrkraft. Gib dafür ihren Klassen-Code ein." />
      ) : blaetter.length === 0 ? (
        <LeerZustand ikon="abgaben" titel="Gerade nichts abzugeben" text="Sobald deine Lehrkraft ein Aufgabenblatt austeilt, steht es hier." />
      ) : (
        <>
          {offen.length > 0 && (
            <section className="stapel">
              <h2>Offen</h2>
              {liste(offen)}
            </section>
          )}
          {vorbei.length > 0 && (
            <section className="stapel">
              <h2>Frist vorbei</h2>
              {liste(vorbei)}
            </section>
          )}
        </>
      )}

      {klassen.length > 0 && <Beitreten />}
    </main>
  );
}
