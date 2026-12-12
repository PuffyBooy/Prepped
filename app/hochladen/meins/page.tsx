import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { datumIn } from "@/app/[fach]/texte";
import { meinStoff, selbstBauenAn } from "@/lib/selbst-bauen";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "../texte";
import LoeschenKnopf from "./LoeschenKnopf";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaMeins, robots: { index: false } };
}

/**
 * Selbst bauen: „Mein Stoff“ (Menü Lernen) – alle Themen, die die Person selbst gebaut hat: „nur für dich“ (privat) und
 * in Lerngruppen. Die Fachseiten zeigen sie ohnehin (lib/zugang.ts), hier stehen sie gesammelt, neueste zuerst.
 */
export default async function MeinStoffSeite() {
  const ich = await nutzerPflicht();
  if (!(await selbstBauenAn(ich))) notFound();
  const [liste, sprache] = await Promise.all([meinStoff(ich), spracheAktuell()]);
  const t = TEXTE[sprache];

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <span className="tag">{t.kicker}</span>
        <h1>{t.metaMeins}</h1>
        <p className="lead">{t.meinsLead}</p>
        <Link href="/hochladen" className="knopf klein" style={{ justifySelf: "start" }}>
          {t.neuBauen}
        </Link>
      </header>
      {liste.length === 0 ? (
        <p className="panel leise" data-test="mein-stoff-leer">
          {t.leer}
        </p>
      ) : (
        <ul className="stapel" style={{ gap: 10, listStyle: "none", padding: 0, margin: 0 }} data-test="mein-stoff-liste">
          {liste.map((m) => (
            <li key={m.themaId} className="panel stapel" style={{ gap: 4 }} data-thema={m.themaId}>
              <div className="reihe" style={{ gap: 8, justifyContent: "space-between" }}>
                {m.sichtbar && m.seiten > 0 ? (
                  <Link href={`/${m.themaId}`}>
                    <b>{m.titel}</b>
                  </Link>
                ) : (
                  <b>{m.titel}</b>
                )}
                {m.gruppe ? (
                  <Link href={m.gruppe.href} className="abzeichen grau">
                    {t.inGruppe(m.gruppe.name)}
                  </Link>
                ) : (
                  <span className="reihe" style={{ gap: 6 }}>
                    <span className="abzeichen lime">{t.nurFuerDich}</span>
                    <LoeschenKnopf themaId={m.themaId} text={t.loeschen} frage={t.loeschenFrage} />
                  </span>
                )}
              </div>
              <p className="leise klein">
                {m.fachName} · {m.sichtbar && m.seiten > 0 ? t.seiten(m.seiten) : t.entwurfKurz}
                {m.wofuer ? ` · ${t.fuer(m.wofuer)}` : ""}
              </p>
              {m.pruefung && (
                <p className="klein">
                  <Link href={`/pruefungen/${m.pruefung.id}`}>{t.pruefung(m.pruefung.titel, datumIn(sprache, m.pruefung.datum))}</Link>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
