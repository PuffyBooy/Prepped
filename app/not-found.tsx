import type { Metadata } from "next";
import Link from "next/link";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Ok, Pfeil } from "@/components/oeffentlich/Symbole";
import { demoAn } from "@/lib/oeffentlich";
import { link } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { HEUTE_TEXTE } from "./heute-texte";

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  return {
    title: { absolute: HEUTE_TEXTE[sprache].nichtGefunden.meta },
    robots: { index: false },
  };
}

/** 404 (Etappe 6, Vorlage fehler-404): „Hier gibt's nichts zum Abhaken.“ */
export default async function NichtGefunden() {
  const demo = await demoAn();
  const sprache = await spracheAktuell();
  const t = HEUTE_TEXTE[sprache].nichtGefunden;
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
              {t.kicker}
            </span>
            <h1>
              {t.titel}
              <span className="o-mark">
                {t.mark}
                <MarkHaken />
              </span>
            </h1>
            <p className="o-lead">{t.lead}</p>
            <div className="o-aktionen">
              <Link className="o-knopf" href={link(sprache, "/")}>
                {t.startseite}
                <Pfeil />
              </Link>
              <Link className="o-knopf o-geist" href="/schulen">
                {t.schule}
              </Link>
            </div>
          </div>
          <div className="o-buehne" aria-hidden="true">
            <div className="o-sticker o-check">
              <span className="o-klabel">{t.checkliste}</span>
              <ul>
                <li className="o-fertig">
                  <Ok />
                  <span>{t.angeklickt}</span>
                </li>
                <li className="o-fertig">
                  <Ok />
                  <span>{t.geladen}</span>
                </li>
                <li className="o-nein">
                  <i className="o-box o-leer" />
                  <span>{t.gefunden}</span>
                  <span className="o-x">{t.fehlt}</span>
                </li>
              </ul>
            </div>
            <div className="o-stempel404">
              <div>
                <small>{t.seite}</small>
                <b>404</b>
                <small>{t.nicht}</small>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="o-innen o-wege" aria-labelledby="t-wege">
        <h2 id="t-wege">{t.wege}</h2>
        <div className="o-karten">
          {demo && (
            <Link className="o-weg" href="/demo">
              <b>
                {t.demo}
                <span>→</span>
              </b>
              <span>{t.demoText}</span>
            </Link>
          )}
          <Link className="o-weg" href={link(sprache, "/so-funktionierts")}>
            <b>
              {t.so}
              <span>→</span>
            </b>
            <span>{t.soText}</span>
          </Link>
          <Link className="o-weg" href="/hilfe">
            <b>
              {t.hilfe}
              <span>→</span>
            </b>
            <span>{t.hilfeText}</span>
          </Link>
          <Link className="o-weg" href="/login">
            <b>
              {t.anmelden}
              <span>→</span>
            </b>
            <span>{t.anmeldenText}</span>
          </Link>
        </div>
      </section>
    </OeffentlicherRahmen>
  );
}
