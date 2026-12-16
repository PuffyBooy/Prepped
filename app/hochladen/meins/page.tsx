import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { datumIn } from "@/app/[fach]/texte";
import { teilenStand } from "@/lib/klasse-teilen";
import { meinStoff, selbstBauenAn } from "@/lib/selbst-bauen";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import DemoHochladen from "../DemoHochladen";
import { TEXTE } from "../texte";
import LoeschenKnopf from "./LoeschenKnopf";
import { NichtMehrTeilenKnopf, TeilenKnopf } from "./TeilenKnopf";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaMeins, robots: { index: false } };
}

/**
 * Selbst bauen: „Mein Stoff“ (Menü Lernen) – alle Themen, die die Person selbst gebaut hat: „nur für dich“ (privat) und
 * in Lerngruppen. Die Fachseiten zeigen sie ohnehin (lib/zugang.ts), hier stehen sie gesammelt, neueste zuerst.
 */
export default async function MeinStoffSeite() {
  const ich = await nutzerPflicht();
  // Demo: Hochladen ist aus – dieselbe kurze Erklärung wie unter /hochladen statt 404
  if (ich.demo) return <DemoHochladen />;
  if (!(await selbstBauenAn(ich))) notFound();
  const [liste, sprache, teilen] = await Promise.all([meinStoff(ich), spracheAktuell(), teilenStand(ich)]);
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
                ) : m.klasse ? (
                  // Schalter „klasse_teilen“: selbst geteilt (zurückziehbar) oder vom Admin für die Klasse freigegeben
                  <span className="reihe" style={{ gap: 6 }}>
                    <span className="abzeichen grau" data-test={m.selbstGeteilt ? "mit-klasse-geteilt" : undefined}>
                      {m.selbstGeteilt ? t.geteilt(m.klasse) : t.freigegeben(m.klasse)}
                    </span>
                    {m.selbstGeteilt && teilen.art !== "aus" && <NichtMehrTeilenKnopf themaId={m.themaId} text={t.nichtMehrTeilen} frage={t.nichtMehrFrage} />}
                  </span>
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
              {!m.gruppe && !m.klasse && m.sichtbar && m.seiten > 0 && teilen.art === "an" && <TeilenKnopf
                  themaId={m.themaId}
                  klassen={teilen.klassen}
                  t={{ teilen: t.teilen, teilenTitel: t.teilenTitel, teilenText: t.teilenText, teilenKlasse: t.teilenKlasse, teilenHaken: t.teilenHaken, teilenOk: t.teilenOk, abbrechen: t.abbrechen }}
                />}
              {!m.gruppe && !m.klasse && m.sichtbar && m.seiten > 0 && (teilen.art === "unter14" || teilen.art === "keine_klasse") && (
                <p className="leise klein" data-test={teilen.art === "unter14" ? "teilen-unter14" : "teilen-keine-klasse"}>
                  {teilen.art === "unter14" ? t.unter14 : t.keineKlasse}
                </p>
              )}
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
