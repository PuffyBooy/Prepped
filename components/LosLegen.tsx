import Link from "next/link";
import Ikon, { type IkonName } from "@/components/Ikon";
import LosLegenAusblenden from "@/components/LosLegenAusblenden";
import { beispielkursAnlegenAktion } from "@/app/unterricht/beispiel-aktionen";
import { LOSLEGEN_HINWEIS, type LosStand } from "@/lib/loslegen";
import { LEHRKRAFT_TEXTE } from "@/components/lehrkraft-texte";
import type { Sprache } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";

type Knopf = { href: string; text: string; ikon: IkonName };
type Schritt = { titel: string; text: string; ergebnis: string; knoepfe: Knopf[] };

/** Die vier Schritte mit Ergebnis-Zeile und Zielen der Knöpfe (aus lib/loslegen.ts) */
export function losSchritte(s: LosStand, sprache: Sprache = "de"): Schritt[] {
  const t = LEHRKRAFT_TEXTE[sprache].losLegen;
  const k = s.kurse[0];
  return [
    {
      titel: t.kursTitel,
      text: t.kursText,
      ergebnis: s.kurse.length === 1 ? t.kursEiner(k.anzeige) : t.kurseViele(s.kurse.length),
      knoepfe: [{ href: "/unterricht/kurs-neu", text: t.kursKnopf, ikon: "plus" }],
    },
    {
      titel: t.einladenTitel,
      text: t.einladenText,
      ergebnis: k ? t.einladenErgebnis(k.schueler, k.anzeige) : "",
      knoepfe: [{ href: k ? `/unterricht/kurs/${k.id}#schueler` : "/unterricht/einladungen", text: t.einladenKnopf, ikon: "einladungen" }],
    },
    {
      titel: t.themaTitel,
      text: t.themaText,
      ergebnis: s.thema ? t.themaErgebnis(s.thema.titel, s.thema.seiten) : "",
      knoepfe: [
        s.thema
          ? { href: `/unterricht/stoff/thema/${s.thema.id}`, text: t.lernseiteBauen, ikon: "stoff" }
          : { href: "/unterricht/stoff", text: t.themaAnlegen, ikon: "stoff" },
      ],
    },
    {
      titel: t.freigebenTitel,
      text: t.freigebenText,
      ergebnis: s.freigabe ? t.freigebenErgebnis(s.freigabe.titel, s.freigabe.kurs) : "",
      knoepfe: [{ href: k ? `/unterricht/kurs/${k.id}#stoff` : "/unterricht", text: t.freigebenKnopf, ikon: "pfeil" }],
    },
  ];
}

/**
 * Heute (Lehrkraft): Checkliste „So legst du los“ mit Fortschrittsbalken. Nur der aktuelle Schritt ist hervorgehoben
 * und hat den lime Knopf; erledigte Schritte zeigen ihr Ergebnis. Verschwindet, wenn alles erledigt ist.
 */
export default async function LosLegen({ stand }: { stand: LosStand }) {
  const sprache = await spracheAktuell();
  const t = LEHRKRAFT_TEXTE[sprache].losLegen;
  const erledigt = 4 - stand.offen;
  return (
    <section className="heute-karte los-karte" aria-label={t.titel} data-test="loslegen" data-erledigt={erledigt}>
      <div className="los-kopf">
        <h2>{t.titel}</h2>
        <span className="los-rechts">
          <span className="los-stand">{t.stand(erledigt)}</span>
          <LosLegenAusblenden id={LOSLEGEN_HINWEIS} />
        </span>
      </div>
      <div className="los-balken" role="progressbar" aria-label={t.fortschritt} aria-valuemin={0} aria-valuemax={4} aria-valuenow={erledigt}>
        <i style={{ width: `${Math.max((erledigt / 4) * 100, 3)}%` }} />
      </div>
      <ol className="los-liste">
        {losSchritte(stand, sprache).map((st, i) => {
          const fertig = stand.fertig[i];
          const jetzt = i === stand.jetzt;
          return (
            <li key={st.titel} className={`los-schritt${fertig ? " fertig" : ""}${jetzt ? " jetzt" : ""}`} data-schritt={i + 1} data-fertig={fertig ? "ja" : "nein"}>
              {fertig ? <span className="haken-box" aria-label={t.erledigt} /> : <span className="los-nr">{i + 1}</span>}
              <div className="los-was">
                <b>{st.titel}</b>
                <span>{fertig ? st.ergebnis : st.text}</span>
              </div>
              {!fertig && (
                <div className="los-knoepfe">
                  {st.knoepfe.map((kn) => (
                    <Link key={kn.href} href={kn.href} className={jetzt ? "knopf lime klein" : "knopf geist klein"}>
                      {jetzt && <Ikon name={kn.ikon} groesse={15} />}
                      {kn.text}
                    </Link>
                  ))}
                  {i === 0 &&
                    jetzt &&
                    (stand.beispielKursId ? (
                      <Link href={`/unterricht/kurs/${stand.beispielKursId}`} className="knopf geist klein">
                        {t.beispielAnsehen}
                      </Link>
                    ) : (
                      <form action={beispielkursAnlegenAktion}>
                        <button type="submit" className="knopf geist klein">
                          {t.beispielAusprobieren}
                        </button>
                      </form>
                    ))}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
