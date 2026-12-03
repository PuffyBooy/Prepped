import Link from "next/link";
import Ikon, { type IkonName } from "@/components/Ikon";
import LosLegenAusblenden from "@/components/LosLegenAusblenden";
import { beispielkursAnlegenAktion } from "@/app/unterricht/beispiel-aktionen";
import { LOSLEGEN_HINWEIS, type LosStand } from "@/lib/loslegen";

type Knopf = { href: string; text: string; ikon: IkonName };
type Schritt = { titel: string; text: string; ergebnis: string; knoepfe: Knopf[] };

const schueler = (n: number) => (n === 1 ? "1 Schüler:in ist" : `${n} Schüler:innen sind`);
const seiten = (n: number) => (n === 1 ? "eine Lernseite" : `${n} Lernseiten`);

/** Die vier Schritte mit Ergebnis-Zeile und Zielen der Knöpfe (aus lib/loslegen.ts) */
export function losSchritte(s: LosStand): Schritt[] {
  const k = s.kurse[0];
  return [
    {
      titel: "Kurs anlegen",
      text: "Ein Kurs ist ein Fach in einer Klasse, z. B. „Mathematik 8a“.",
      ergebnis: s.kurse.length === 1 ? `${k.anzeige} ist angelegt.` : `${s.kurse.length} Kurse sind angelegt.`,
      knoepfe: [{ href: "/unterricht/kurs-neu", text: "Kurs anlegen", ikon: "plus" }],
    },
    {
      titel: "Schüler:innen einladen",
      text: "Du bekommst einen Code und einen Link für deinen Kurs.",
      ergebnis: k ? `${schueler(k.schueler)} in ${k.anzeige}.` : "",
      knoepfe: [{ href: k ? `/unterricht/kurs/${k.id}#schueler` : "/unterricht/einladungen", text: "Code erstellen", ikon: "einladungen" }],
    },
    {
      titel: "Erstes Thema und Lernseite bauen",
      text: "Lad dein Material hoch – die KI baut daraus eine Lernseite, du passt sie an.",
      ergebnis: s.thema ? `„${s.thema.titel}“ hat ${seiten(s.thema.seiten)}.` : "",
      knoepfe: [
        s.thema
          ? { href: `/unterricht/stoff/thema/${s.thema.id}`, text: "Lernseite bauen", ikon: "stoff" }
          : { href: "/unterricht/stoff", text: "Thema anlegen", ikon: "stoff" },
      ],
    },
    {
      titel: "Für den Kurs freigeben",
      text: "Erst dann sehen deine Schüler:innen die Seite.",
      ergebnis: s.freigabe ? `„${s.freigabe.titel}“ ist für ${s.freigabe.kurs} freigegeben.` : "",
      knoepfe: [{ href: k ? `/unterricht/kurs/${k.id}#stoff` : "/unterricht", text: "Stoff zuweisen", ikon: "pfeil" }],
    },
  ];
}

/**
 * Heute (Lehrkraft): Checkliste „So legst du los“ mit Fortschrittsbalken. Nur der aktuelle Schritt ist hervorgehoben
 * und hat den lime Knopf; erledigte Schritte zeigen ihr Ergebnis. Verschwindet, wenn alles erledigt ist.
 */
export default function LosLegen({ stand }: { stand: LosStand }) {
  const erledigt = 4 - stand.offen;
  return (
    <section className="heute-karte los-karte" aria-label="So legst du los" data-test="loslegen" data-erledigt={erledigt}>
      <div className="los-kopf">
        <h2>So legst du los</h2>
        <span className="los-rechts">
          <span className="los-stand">{erledigt} von 4 erledigt</span>
          <LosLegenAusblenden id={LOSLEGEN_HINWEIS} />
        </span>
      </div>
      <div className="los-balken" role="progressbar" aria-label="Fortschritt" aria-valuemin={0} aria-valuemax={4} aria-valuenow={erledigt}>
        <i style={{ width: `${Math.max((erledigt / 4) * 100, 3)}%` }} />
      </div>
      <ol className="los-liste">
        {losSchritte(stand).map((st, i) => {
          const fertig = stand.fertig[i];
          const jetzt = i === stand.jetzt;
          return (
            <li key={st.titel} className={`los-schritt${fertig ? " fertig" : ""}${jetzt ? " jetzt" : ""}`} data-schritt={i + 1} data-fertig={fertig ? "ja" : "nein"}>
              {fertig ? <span className="haken-box" aria-label="erledigt" /> : <span className="los-nr">{i + 1}</span>}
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
                        Beispielkurs ansehen
                      </Link>
                    ) : (
                      <form action={beispielkursAnlegenAktion}>
                        <button type="submit" className="knopf geist klein">
                          Beispielkurs ausprobieren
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
