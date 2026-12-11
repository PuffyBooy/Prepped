import type { Metadata } from "next";
import Link from "next/link";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Ok, Pfeil } from "@/components/oeffentlich/Symbole";
import { demoAn } from "@/lib/oeffentlich";

export const metadata: Metadata = {
  title: { absolute: "Seite nicht gefunden · Prepped" },
  robots: { index: false },
};

/** 404 (Etappe 6, Vorlage fehler-404): „Hier gibt's nichts zum Abhaken.“ */
export default async function NichtGefunden() {
  const demo = await demoAn();
  return (
    <OeffentlicherRahmen seite="fehler-404" familie="f3">
      <section className="o-fehler">
        <div className="o-innen">
          <div>
            <span className="o-kicker">
              <i className="o-box o-leer">
                <svg viewBox="0 0 24 24">
                  <use href="#h" />
                </svg>
              </i>
              Fehler 404
            </span>
            <h1>
              {"Hier gibt's nichts zum "}
              <span className="o-mark">
                Abhaken.
                <MarkHaken />
              </span>
            </h1>
            <p className="o-lead">Diese Seite gibt es nicht oder nicht mehr.</p>
            <div className="o-aktionen">
              <Link className="o-knopf" href="/">
                {"Zur Startseite "}
                <Pfeil />
              </Link>
              <Link className="o-knopf o-geist" href="/schulen">
                Finde deine Schule
              </Link>
            </div>
          </div>
          <div className="o-buehne" aria-hidden="true">
            <div className="o-sticker o-check">
              <span className="o-klabel">Checkliste · Seite öffnen</span>
              <ul>
                <li className="o-fertig">
                  <Ok />
                  <span>Link angeklickt</span>
                </li>
                <li className="o-fertig">
                  <Ok />
                  <span>Prepped geladen</span>
                </li>
                <li className="o-nein">
                  <i className="o-box o-leer" />
                  <span>Seite gefunden</span>
                  <span className="o-x">fehlt</span>
                </li>
              </ul>
            </div>
            <div className="o-stempel404">
              <div>
                <small>Seite</small>
                <b>404</b>
                <small>nicht gefunden</small>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="o-innen o-wege" aria-labelledby="t-wege">
        <h2 id="t-wege">Vielleicht suchst du das:</h2>
        <div className="o-karten">
          {demo && (
            <Link className="o-weg" href="/demo">
              <b>
                {"Demo "}
                <span>→</span>
              </b>
              <span>Prepped ohne Login ausprobieren.</span>
            </Link>
          )}
          <Link className="o-weg" href="/so-funktionierts">
            <b>
              {"So funktioniert's "}
              <span>→</span>
            </b>
            <span>Vom Foto zur Lernseite in drei Schritten.</span>
          </Link>
          <Link className="o-weg" href="/hilfe">
            <b>
              {"Hilfe "}
              <span>→</span>
            </b>
            <span>Antworten auf die häufigsten Fragen.</span>
          </Link>
          <Link className="o-weg" href="/login">
            <b>
              {"Anmelden "}
              <span>→</span>
            </b>
            <span>Zurück zu deinem Stoff.</span>
          </Link>
        </div>
      </section>
    </OeffentlicherRahmen>
  );
}
