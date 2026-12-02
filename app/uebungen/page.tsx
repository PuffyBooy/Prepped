import type { Metadata } from "next";
import Link from "next/link";
import ErklaerKnopf from "@/components/ErklaerKnopf";
import Ikon from "@/components/Ikon";
import LeerZustand from "@/components/LeerZustand";
import { faecherLesen } from "@/lib/inhalte";
import { zuletztGelernt } from "@/lib/start";
import { inhaltOptionen } from "@/lib/zugang";
import { nutzerPflicht } from "@/lib/session";
import { fehlerheftLesen, setsLesen } from "@/lib/uebungen";
import { datumMitZeit } from "@/lib/zeit";
import PlusAbzeichen from "@/components/PlusAbzeichen";
import { plusAnzeige } from "@/lib/plaene";

export const metadata: Metadata = { title: "Üben" };

const STATUS: Record<string, string> = { wartet: "wird gebaut …", laeuft: "wird gebaut …", fehler: "Fehler", fertig: "" };

/** Eigene Übungssets und das Fehlerheft. Nur die Person selbst sieht sie. */
export default async function UebungenSeite() {
  const ich = await nutzerPflicht();
  if (ich.ansichtVon) {
    return (
      <main className="seite" style={{ maxWidth: 560 }}>
        <LeerZustand ikon="schloss" text="Eigene Übungen sind privat – auch beim „Als Nutzer ansehen“ nicht sichtbar." />
      </main>
    );
  }
  const [sets, offen, faecher, plus] = await Promise.all([setsLesen(ich.id), fehlerheftLesen(ich.id), faecherLesen({ auchUnsichtbare: true }), plusAnzeige(ich)]);
  const fachName = (slug: string) => faecher.find((f) => f.slug === slug)?.name ?? slug;
  const zuletzt = await zuletztGelernt(ich.id, await faecherLesen(await inhaltOptionen(ich)), 6);

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker">Lernen</p>
        <h1>
          <span className="mark">Üben</span>
        </h1>
        <p className="lead">Lass dir aus deinem Stoff ein Übungsset bauen – so oft du willst, mit Prüfungsmodus. Was du falsch hattest, sammelt dein Fehlerheft.</p>
      </header>

      <div className="uebung-kacheln">
        <Link href="/uebungen/neu" className="uebung-kachel haupt">
          <span className="uebung-kachel-symbol" aria-hidden>
            <Ikon name="funken" />
          </span>
          <b>Neues Übungsset {plus.plus.ki_uebungen && <PlusAbzeichen titel={plus.titel} />}</b>
          <span>Thema wählen, Übungsarten, Schwierigkeit – die KI baut dir Aufgaben.</span>
        </Link>
        <Link href="/uebungen/matura" className="uebung-kachel">
          <span className="uebung-kachel-symbol" aria-hidden>
            <Ikon name="matura" />
          </span>
          <b>Matura-Training {plus.plus.matura && <PlusAbzeichen titel={plus.titel} />}</b>
          <span>Aufgaben wie bei der Matura – Mathe, Sprachen, Deutsch, Latein, mündlich.</span>
        </Link>
        <Link href="/uebungen/fehlerheft" className="uebung-kachel">
          <span className="uebung-kachel-symbol" aria-hidden>
            <Ikon name="stift" />
          </span>
          <b>Fehlerheft</b>
          <span>{offen.length ? `${offen.length} ${offen.length === 1 ? "Aufgabe" : "Aufgaben"} zum Wiederholen` : "Noch leer – gut so!"}</span>
        </Link>
      </div>

      <section className="panel stapel erklaer-kasten" aria-label="Erklär's mir">
        <div className="stapel" style={{ gap: 4 }}>
          <h2 className="reihe" style={{ margin: 0, gap: 10 }}>
            <span className="ikon-kachel" aria-hidden>
              <Ikon name="mikrofon" />
            </span>
            Erklär&apos;s mir
          </h2>
          <p className="leise" style={{ margin: 0 }}>
            Dreh den Spieß um: Du erklärst ein Thema, Mia aus deiner Klasse (die KI) versteht es noch nicht und fragt nach. Am Ende sagt sie dir, was gut
            war und was gefehlt hat. Wer erklären kann, hat&apos;s verstanden.
          </p>
        </div>
        {zuletzt.length === 0 ? (
          <p className="leise klein" style={{ margin: 0 }}>
            Öffne zuerst ein Thema unter <Link href="/faecher">Fächer</Link> – dort gibt es den Knopf auch.
          </p>
        ) : (
          <div className="reihe" style={{ gap: 8 }}>
            {zuletzt.map(({ thema, fach }) => (
              <ErklaerKnopf key={thema.id} fach={fach.slug} thema={thema.titel} className="start-chip erklaer-chip">
                {thema.titel}
              </ErklaerKnopf>
            ))}
          </div>
        )}
      </section>

      <section className="stapel" style={{ gap: 10 }}>
        <h2>Meine Übungssets</h2>
        {sets.length === 0 ? (
          <LeerZustand ikon="ziel" text="Noch keine Übungssets." knopf={{ href: "/uebungen/neu", text: "Übungsset bauen" }} />
        ) : (
          <ul className="wunsch-liste">
            {sets.map((s) => (
              <li key={s.id} className="wunsch">
                <div className="wunsch-kopf">
                  <span className="abzeichen grau">{fachName(s.fach)}</span>
                  <span className="leise klein mono">{datumMitZeit(s.aktualisiertAm)}</span>
                  {STATUS[s.status] && <span className={`abzeichen${s.status === "fehler" ? " warn" : ""}`}>{STATUS[s.status]}</span>}
                </div>
                <Link href={`/uebungen/${s.id}`} className="wunsch-text" style={{ fontWeight: 700 }}>
                  {s.titel}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
