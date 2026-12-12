import type { Metadata } from "next";
import Link from "next/link";
import Beitreten from "./Beitreten";
import LeerZustand from "@/components/LeerZustand";
import { fristVorbei, meineBlaetter } from "@/lib/abgaben";
import { klassenDesSchuelers } from "@/lib/klassen";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumZeit, TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].liste.meta };
}

/** Meine Aufgabenblätter aus allen Klassen, die nächste Frist zuerst. */
export default async function AbgabenSeite() {
  const ich = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].liste;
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
              {klasseName} · {blatt.frist ? t.bis(datumZeit(blatt.frist, sprache)) : t.ohneFrist}
            </span>
            <span className={`abzeichen ${stand.erfuellt ? "gruen" : "grau"}`}>
              {stand.erfuellt ? `✓ ${stand.erledigt}/${stand.gesamt}` : t.noetig(stand.erledigt, stand.noetig)}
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
          <span className="mark">{t.titel}</span>
        </h1>
        <p className="lead">{t.lead}</p>
        {klassen.length > 0 && <p className="leise klein">{t.deineKlassen(klassen.map((k) => k.name).join(", "))}</p>}
      </header>

      {klassen.length === 0 ? (
        <Beitreten gross titel={t.beitretenTitel} text={t.beitretenText} />
      ) : blaetter.length === 0 ? (
        <LeerZustand ikon="abgaben" titel={t.leerTitel} text={t.leerText} />
      ) : (
        <>
          {offen.length > 0 && (
            <section className="stapel">
              <h2>{t.offen}</h2>
              {liste(offen)}
            </section>
          )}
          {vorbei.length > 0 && (
            <section className="stapel">
              <h2>{t.vorbei}</h2>
              {liste(vorbei)}
            </section>
          )}
        </>
      )}

      {klassen.length > 0 && <Beitreten />}
    </main>
  );
}
