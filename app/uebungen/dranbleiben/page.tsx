import "../etappe14.css";
import type { Metadata } from "next";
import Link from "next/link";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import LeerZustand from "@/components/LeerZustand";
import TageszielRing from "@/components/TageszielRing";
import { dranbleibenStand, lernplaeneLesen } from "@/lib/dranbleiben";
import { ZIEL_ARTEN } from "@/lib/dranbleiben-rechnen";
import { aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { nutzerPflicht } from "@/lib/session";
import { heuteInWien } from "@/lib/zeit";
import { inhaltOptionen } from "@/lib/zugang";
import { LernplanAnlegen, LernplanAnsicht, ZielWahl } from "./DranbleibenTeile";

export const metadata: Metadata = { title: "Dranbleiben" };

const WOCHENTAG = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

/** Etappe 14: Tagesziel mit Ring, Serie mit Joker-Tag, Lernplan rückwärts ab einer Prüfung. */
export default async function DranbleibenSeite() {
  const ich = await nutzerPflicht();
  if (ich.ansichtVon) {
    return (
      <main className="seite" style={{ maxWidth: 560 }}>
        <LeerZustand ikon="schloss" text="Dranbleiben ist privat – auch beim „Als Nutzer ansehen“ nicht sichtbar." />
      </main>
    );
  }
  const [stand, plaene, pruefungen] = await Promise.all([dranbleibenStand(ich.id), lernplaeneLesen(ich.id), pruefungenLesen(await inhaltOptionen(ich))]);
  const heute = heuteInWien();
  const kommend = aufteilen(pruefungen).kommend.filter((p) => p.datum > heute && p.themen.length > 0);
  const ist = stand.ziel.art === "minuten" ? stand.heute.minuten : stand.heute.aufgaben;
  const einheit = ZIEL_ARTEN[stand.ziel.art].name;

  return (
    <main className="seite" style={{ maxWidth: 820 }}>
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker brotkrumen">
          <Link href="/uebungen">Üben</Link> <span aria-hidden>/</span> Dranbleiben
        </p>
        <h1>
          <span className="mark">Dranbleiben</span> <BetaAbzeichen />
        </h1>
        <p className="lead">Ein kleines Tagesziel, eine Serie, die mitzählt, und ein Lernplan bis zur Prüfung.</p>
      </header>

      <section className="sticker gerade tz-karte" data-test="tagesziel" aria-label="Tagesziel">
        <TageszielRing prozent={stand.prozent} ist={ist} ziel={stand.ziel.menge} art={stand.ziel.art} />
        <div className="tz-text">
          <span className="kicker">Heute</span>
          <b data-test="tagesziel-text">
            {stand.heute.erreicht
              ? `Tagesziel geschafft: ${ist} ${einheit}.`
              : `${ist} von ${stand.ziel.menge} ${einheit} – noch ${Math.max(0, stand.ziel.menge - ist)}.`}
          </b>
          <span className="leise klein">
            {stand.ziel.art === "minuten"
              ? "Zählt die Zeit, während du Übungen löst (Lernseiten, Übungssets, Fehlerheft, Probeschularbeit)."
              : "Zählt jede ausgewertete Aufgabe (Lernseiten, Übungssets, Fehlerheft, Probeschularbeit)."}
          </span>
          <ZielWahl art={stand.ziel.art} menge={stand.ziel.menge} />
        </div>
      </section>

      <section className="app-kachel" aria-label="Serie" data-test="serie">
        <div className="app-kachel-kopf">
          <h2>Serie</h2>
          <span className="leise klein">{stand.jokerFrei ? "Joker dieser Woche: noch frei" : "Joker dieser Woche: verbraucht"}</span>
        </div>
        <div className="reihe" style={{ gap: 18 }}>
          <span className="tz-zahl" data-test="serie-tage">
            {stand.serie}
          </span>
          <span>
            {stand.serie === 1 ? "Tag" : "Tage"} in Folge mit Tagesziel
            <br />
            <span className="leise klein">Einen verpassten Tag pro Woche rettet der Joker.</span>
          </span>
        </div>
        <div className="tz-serie" aria-label="Die letzten 7 Tage">
          {stand.woche.map((t) => (
            <i
              key={t.datum}
              className={`${t.an ? "an" : t.joker ? "joker" : ""}${t.heute ? " heute" : ""}`}
              title={`${t.datum}: ${t.an ? "geschafft" : t.joker ? "Joker" : t.heute ? "läuft noch" : "nicht geschafft"}`}
              data-tag={t.datum}
              data-stand={t.an ? "an" : t.joker ? "joker" : "aus"}
            >
              {t.joker && !t.an ? "❄" : WOCHENTAG[new Date(`${t.datum}T00:00:00Z`).getUTCDay()]}
            </i>
          ))}
        </div>
      </section>

      <section className="stapel" aria-label="Lernplan rückwärts">
        <h2>Lernplan bis zur Prüfung</h2>
        <p className="leise" style={{ margin: 0 }}>
          Wähle eine Prüfung: Prepped verteilt ihre Themen auf die Tage bis dahin. Der letzte Tag ist zum Wiederholen.
        </p>
        {kommend.length > 0 ? (
          <LernplanAnlegen pruefungen={kommend.map((p) => ({ id: p.id, text: `${p.fachName}: ${p.titel} (${p.datum.split("-").reverse().join(".")})`, hatPlan: plaene.some((x) => x.pruefungRef === p.id) }))} />
        ) : (
          <LeerZustand
            ikon="pruefungen"
            titel="Keine Prüfung mit Themen"
            text="Trag deine nächste Prüfung ein und wähl aus, was drankommt – dann gibt's hier einen Lernplan."
            knopf={{ href: "/pruefungen/eintragen", text: "Prüfung eintragen", ikon: "plus" }}
            neben={{ href: "/pruefungen", text: "Alle Prüfungen" }}
          />
        )}
        {plaene.map((plan) => (
          <LernplanAnsicht key={plan.pruefungRef} plan={plan} heute={heute} />
        ))}
      </section>
    </main>
  );
}
